# vigia-sessao.ps1 - mantém o Claude Code trabalhando na fila da Seção 9 do PROMPT-MESTRE até a hora de parada.
# Uso:  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\vigia-sessao.ps1 -Ate "22:15"
# Teste: powershell -NoProfile -ExecutionPolicy Bypass -File scripts\vigia-sessao.ps1 -Ate "22:15" -MaxRodadas 1
# Não usa --dangerously-skip-permissions: o modo "auto" configurado decide as permissões.
# Travas: 2 rodadas seguidas com menos de 20 s = rodada vazia (espera 30 min e tenta de novo, até a hora de parada; registra em HANDOFF-CHAT.md);
# limite de uso na saída = para e registra o horário de liberação; 3 falhas seguidas = para.
param(
    [Parameter(Mandatory = $true)][string]$Ate,
    [int]$MinutosTeste = 0,
    [int]$MaxRodadas = 0,
    [string]$ClaudeExe = 'claude'
)

$ErrorActionPreference = 'Continue'
$raiz = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$pasta_logs = Join-Path $raiz 'relatorios\logs'
$arquivo_parar = Join-Path $raiz 'relatorios\VIGIA-PARAR.txt'
New-Item -ItemType Directory -Force -Path $pasta_logs | Out-Null
$log = Join-Path $pasta_logs ("vigia-" + (Get-Date -Format 'yyyyMMdd') + '.log')
$handoff = Join-Path $raiz 'relatorios\HANDOFF-CHAT.md'

function Write-Vigia([string]$texto) {
    $linha = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $texto
    Write-Host $linha
    Add-Content -Path $log -Value $linha -Encoding UTF8
}

function Write-Handoff([string]$texto) {
    $linha = (Get-Date -Format 'yyyy-MM-dd HH:mm') + ' VIGIA: ' + $texto
    Add-Content -Path $handoff -Value $linha -Encoding UTF8
    Write-Vigia "HANDOFF: $texto"
}

# Devolve a linha que informa o horário de liberação do limite, ou $null se não houver limite.
# Só a mensagem oficial de limite (linha que começa com ela, ou erro rate_limit_error). Texto livre
# com "reinicia", "limite" ou "resets" (ex.: o HANDOFF ou uma resposta comum) NÃO conta (ordem 27/12/2026).
$padrao_limite = '(?im)^\W*(claude\s+)?((5-hour|weekly|usage)\s+)?limit reached|^\W*usage limit reached|your limit will reset|"type"\s*:\s*"rate_limit_error"'
function Get-LimiteUso([string]$texto) {
    if (-not $texto -or $texto -notmatch $padrao_limite) { return $null }
    $linha = ($texto -split "`r?`n" | Where-Object { $_ -match $padrao_limite } | Select-Object -First 1)
    if (-not $linha) { $linha = 'horário não informado na saída' }
    return $linha.Trim()
}

# Roda uma rodada, grava a resposta INTEIRA no log e devolve código, saída e duração.
function Invoke-Claude([string]$mensagem, [string]$rotulo, [bool]$continuar = $true) {
    # continuar = $true usa a sessão anterior (-c); $false abre sessão nova (rodada de recuperação).
    $modo = if ($continuar) { '-c' } else { 'sessao nova' }
    Write-Vigia "[$rotulo] chamando claude $modo -p (modo auto)"
    Set-Location $raiz
    $inicio = Get-Date
    # Ordem 43F: saída em JSON para medir tokens e custo; a saída bruta continua sendo usada na detecção de limite.
    if ($continuar) {
        $saida = & $ClaudeExe -c -p $mensagem --output-format json --permission-mode auto 2>&1 | Out-String
    } else {
        $saida = & $ClaudeExe -p $mensagem --output-format json --permission-mode auto 2>&1 | Out-String
    }
    $codigo = $LASTEXITCODE
    $duracao = ((Get-Date) - $inicio).TotalSeconds
    $texto = Grava-Consumo $rotulo $saida $duracao $codigo
    Add-Content -Path $log -Value "----- resposta [$rotulo] (código $codigo, $([int]$duracao) s) -----" -Encoding UTF8
    Add-Content -Path $log -Value $texto.TrimEnd() -Encoding UTF8
    Write-Vigia "[$rotulo] saída de código $codigo em $([int]$duracao) s"
    return [pscustomobject]@{ Codigo = $codigo; Saida = $saida; Duracao = $duracao }
}

# Medição (ordem 43F): uma linha por rodada em relatorios/logs/consumo-AAAAMMDD.csv, com tokens e custo informados pelo próprio claude.
# Devolve o texto da resposta (campo result) para o log; se o JSON não vier, devolve a saída bruta.
function Grava-Consumo([string]$rotulo, [string]$bruta, [double]$duracao, [int]$codigo) {
    $texto = $bruta
    $tokensEntrada = ''; $tokensSaida = ''; $custo = ''
    try {
        $json = $bruta | ConvertFrom-Json -ErrorAction Stop
        if ($null -ne $json.result) { $texto = [string]$json.result }
        if ($null -ne $json.usage) { $tokensEntrada = [string]$json.usage.input_tokens; $tokensSaida = [string]$json.usage.output_tokens }
        if ($null -ne $json.total_cost_usd) { $custo = [string]$json.total_cost_usd }
    } catch {
        $custo = 'json-indisponivel'
    }
    $csv = Join-Path $raiz ("relatorios/logs/consumo-" + (Get-Date -Format 'yyyyMMdd') + ".csv")
    New-Item -ItemType Directory -Force -Path (Split-Path $csv) | Out-Null
    if (-not (Test-Path $csv)) {
        Add-Content -Path $csv -Value 'data_hora,rotulo,codigo,duracao_s,tokens_entrada,tokens_saida,custo_usd' -Encoding UTF8
    }
    Add-Content -Path $csv -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ",$rotulo,$codigo,$([int]$duracao),$tokensEntrada,$tokensSaida,$custo") -Encoding UTF8
    return $texto
}

# Pedido fixo de todas as rodadas (exigido pelo Dr.; não alterar sem ordem dele).
$msg_fila = 'Leia relatorios/ORDENS-DO-DR.md e a fila da secao 9 do relatorios/PROMPT-MESTRE.md. Execute a proxima tarefa pendente ate o fim. Se nao houver tarefa, escreva o motivo em relatorios/HANDOFF-CHAT.md.'
# Sessão nova (rodada de recuperação, ordem do Dr. 20/12 18:25/18:30): quando 2 rodadas seguidas duram menos de 20 s, a próxima roda sem -c.
$msg_inicio_sessao = 'Sessão nova: o vigia reiniciou o contexto porque as rodadas anteriores encerraram cedo. Antes de tudo, leia relatorios/ORDENS-DO-DR.md inteiro e as últimas 60 linhas de relatorios/HANDOFF-CHAT.md. Depois siga o pedido abaixo.'
$msg_parada = 'PARADA SEGURA: não comece nada novo. Atualize PAINEL-DIARIO.md, ESTADO-GERAL.md e HANDOFF-CHAT.md com o estado REAL (conferido nos arquivos e no banco), confirme que nenhum processo ficou rodando e termine. NUNCA crie relatorios/VIGIA-PARAR.txt: esse arquivo é só do Dr.'

$agora = Get-Date
if ($MinutosTeste -gt 0) {
    $fim = $agora.AddMinutes($MinutosTeste)
    $limite = $fim
    Write-Vigia "MODO TESTE: $MinutosTeste min (ignora -Ate)"
} else {
    try {
        $hora = [datetime]::ParseExact($Ate, 'HH:mm', [Globalization.CultureInfo]::InvariantCulture)
    } catch {
        Write-Error 'Use -Ate "HH:mm" (ex.: "22:15").'
        exit 2
    }
    $fim = Get-Date -Hour $hora.Hour -Minute $hora.Minute -Second 0 -Millisecond 0
    if ($fim -le $agora) { $fim = $fim.AddDays(1) }
    $limite = $fim.AddMinutes(-15)
    Write-Vigia "Parada informada: $($fim.ToString('dd/MM HH:mm')). Novas rodadas até $($limite.ToString('dd/MM HH:mm'))."
}

$falhas_seguidas = 0
$sem_tarefa_seguidas = 0
# Estado das ordens: muda quando ORDENS-DO-DR.md ou qualquer arquivo de PARA-O-DR/ é alterado.
$arquivo_ordens = Join-Path $raiz 'relatorios\ORDENS-DO-DR.md'
$pasta_para_dr = Join-Path $raiz 'PARA-O-DR'
function Get-EstadoOrdens {
    $ult_para = $null
    if (Test-Path $pasta_para_dr) {
        $ult_para = (Get-ChildItem -Path $pasta_para_dr -Recurse -File -ErrorAction SilentlyContinue | Measure-Object -Property LastWriteTimeUtc -Maximum).Maximum
    }
    $ult_ordens = if (Test-Path $arquivo_ordens) { (Get-Item $arquivo_ordens).LastWriteTimeUtc } else { $null }
    return "$ult_ordens|$ult_para"
}
$rodadas_vazias = 0
$sessao_nova_tentada = $false
$continuar_proxima = $true
$rodada = 0
$chamar_parada = $true
# Teto por hora (ordem do Dr. 21/12/2026 07:12, substitui o teto fixo de 16 por noite): no máximo 8 rodadas com trabalho por hora.
# Rodadas curtas (< 20 s) e esperas não contam; ao atingir o teto, o vigia espera até a rodada mais antiga sair da janela de 1 h.
# O vigia só encerra no horário -Ate, com VIGIA-PARAR.txt ou com 3 falhas seguidas.
$teto_hora = 8
$rodadas_com_trabalho = @()
while ((Get-Date) -lt $limite) {
    if (Test-Path $arquivo_parar) {
        Write-Vigia 'Arquivo relatorios\VIGIA-PARAR.txt encontrado: parando novas rodadas.'
        break
    }
    if ($MaxRodadas -gt 0 -and $rodada -ge $MaxRodadas) {
        Write-Vigia "Limite de teste ($MaxRodadas rodadas) atingido: parando novas rodadas."
        break
    }
    $rodadas_com_trabalho = @($rodadas_com_trabalho | Where-Object { $_ -ge (Get-Date).AddHours(-1) })
    if ($rodadas_com_trabalho.Count -ge $teto_hora) {
        $liberacao_hora = $rodadas_com_trabalho[0].AddHours(1)
        Write-Vigia "Teto de $teto_hora rodadas com trabalho na última hora: aguardando até $($liberacao_hora.ToString('HH:mm'))."
        $espera_hora = [int]($liberacao_hora - (Get-Date)).TotalSeconds + 5
        if ($espera_hora -gt 0) { Start-Sleep -Seconds ([Math]::Min($espera_hora, 1800)) }
        continue
    }
    $rodada++
    $pedido = if ($continuar_proxima) { $msg_fila } else { $msg_inicio_sessao + ' ' + $msg_fila }
    $tam_handoff_antes = if (Test-Path $handoff) { (Get-Item $handoff).Length } else { 0 }
    $r = Invoke-Claude $pedido "rodada $rodada" $continuar_proxima

    $liberacao = Get-LimiteUso $r.Saida
    if ($liberacao) {
        # Ordem do Dr. 23/12/2026 21:20 (cascata, item A): pausa, anota a hora de liberação e retoma sozinho.
        # Sem horário legível na mensagem, espera 30 min. Após o limite, a próxima rodada abre sessão nova.
        $rodada--
        $agora_lim = Get-Date
        $alvo = $null
        if ($liberacao -match '(\d{1,2}):(\d{2})') {
            $alvo = Get-Date -Hour ([int]$Matches[1]) -Minute ([int]$Matches[2]) -Second 0 -Millisecond 0
            if ($alvo -le $agora_lim) { $alvo = $alvo.AddDays(1) }
            $alvo = $alvo.AddMinutes(2)
        } else {
            $alvo = $agora_lim.AddMinutes(30)
        }
        Write-Handoff "limite de uso detectado na rodada $($rodada + 1). Libera: $liberacao. Vigia pausado até $($alvo.ToString('HH:mm')) e retoma sozinho (NIVEL DA CASCATA: limite do Claude)."
        $continuar_proxima = $false
        $rodadas_vazias = 0
        $sessao_nova_tentada = $false
        if ($alvo -gt $limite) { $alvo = $limite }
        $espera_lim = [int]($alvo - $agora_lim).TotalSeconds
        if ($espera_lim -gt 0) { Start-Sleep -Seconds $espera_lim }
        continue
    }

    # Ordem do Dr. (01/01/2027, ordem 43A): sessão limpa por tarefa. Tarefa concluída ("FIM DE TAREFA" na
    # resposta ou no HANDOFF gravado nesta rodada) ou rodada "SEM TAREFA EXECUTAVEL" = próxima rodada em sessão
    # nova (sem -c). -c fica só para continuar a mesma tarefa.
    $handoff_novo = ''
    if (Test-Path $handoff) {
        $fs_h = [System.IO.File]::Open($handoff, 'Open', 'Read', 'ReadWrite')
        try {
            [void]$fs_h.Seek($tam_handoff_antes, 'Begin')
            $sr_h = New-Object System.IO.StreamReader($fs_h, [System.Text.Encoding]::UTF8)
            $handoff_novo = $sr_h.ReadToEnd()
        } finally { $fs_h.Close() }
    }
    $nova_sessao = [bool](($r.Saida + $handoff_novo) -match '(?i)FIM DE TAREFA|SEM TAREFA EXECUT(?:A|\u00C1)VEL')
    if ($nova_sessao) {
        Write-Vigia 'Tarefa encerrada ou sem tarefa nesta rodada: próxima rodada em sessão nova (43A).'
        $continuar_proxima = $false
    }

    # Ordem do Dr. (31/12/2026, ordem 35A): 2 rodadas seguidas "SEM TAREFA EXECUTAVEL" = pausa de 120 min
    # ou até ORDENS-DO-DR.md / PARA-O-DR/ mudarem (o que vier antes). Não grava no HANDOFF (evita repetição).
    if ($r.Saida -match '(?i)SEM TAREFA EXECUT(?:A|\u00C1)VEL') { $sem_tarefa_seguidas++ } else { $sem_tarefa_seguidas = 0 }
    if ($sem_tarefa_seguidas -ge 2) {
        $estado_ordens = Get-EstadoOrdens
        $fim_pausa = (Get-Date).AddMinutes(120)
        if ($fim_pausa -gt $limite) { $fim_pausa = $limite }
        Write-Vigia "2 rodadas seguidas sem tarefa: pausa até $($fim_pausa.ToString('HH:mm')) ou até ORDENS/PARA-O-DR mudarem."
        while ((Get-Date) -lt $fim_pausa -and -not (Test-Path $arquivo_parar) -and (Get-EstadoOrdens) -eq $estado_ordens) {
            Start-Sleep -Seconds 60
        }
        $sem_tarefa_seguidas = 0
        continue
    }
    if ($r.Duracao -lt 20) { $rodadas_vazias++ } else { $rodadas_vazias = 0 ; $rodadas_com_trabalho += (Get-Date) }
    if ($r.Duracao -ge 20 -and -not $nova_sessao) {
        $sessao_nova_tentada = $false
        $continuar_proxima = $true
    }
    if ($rodadas_vazias -ge 2 -and -not $sessao_nova_tentada) {
        # Ordem do Dr. (20/12 18:25): a próxima rodada abre sessão nova (sem -c) antes de qualquer espera.
        Write-Vigia "2 rodadas seguidas abaixo de 20 s (última rodada $rodada, $([int]$r.Duracao) s): próxima rodada em sessão nova."
        $sessao_nova_tentada = $true
        $continuar_proxima = $false
        $rodadas_vazias = 0
        continue
    }
    if ($rodadas_vazias -ge 2) {
        # Só depois da sessão nova também vazia: espera 30 min. Rodadas de espera não contam no teto por hora.
        Write-Handoff "2 rodadas seguidas abaixo de 20 s, também em sessão nova (última rodada $rodada, $([int]$r.Duracao) s). Aguardando 30 min e tentando de novo até $($limite.ToString('HH:mm'))."
        $rodadas_vazias = 0
        $sessao_nova_tentada = $false
        $continuar_proxima = $true
        $rodada--
        Start-Sleep -Seconds 1800
        continue
    }

    if ($r.Codigo -ne 0) {
        $falhas_seguidas++
        if ($falhas_seguidas -ge 3) {
            Write-Vigia '3 falhas seguidas: parada de segurança antecipada.'
            break
        }
    } else {
        $falhas_seguidas = 0
    }
    Start-Sleep -Seconds 20
}

if ($chamar_parada) {
    Write-Vigia 'Última chamada: parada segura.'
    $codigo_final = (Invoke-Claude $msg_parada 'parada-segura').Codigo
} else {
    $codigo_final = 'sem chamada (parada por trava)'
}
Write-Vigia "Vigia encerrado (rodadas: $rodada, código final: $codigo_final)."
exit 0
