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
function Get-LimiteUso([string]$texto) {
    if ($texto -notmatch '(?i)limite de uso|usage limit|limit reached|rate limit|reinicia|resets? (at|em)') { return $null }
    $linha = ($texto -split "`r?`n" | Where-Object { $_ -match '(?i)limite|usage limit|limit|reinicia|resets?' } | Select-Object -First 1)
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
    if ($continuar) {
        $saida = & $ClaudeExe -c -p $mensagem --permission-mode auto 2>&1 | Out-String
    } else {
        $saida = & $ClaudeExe -p $mensagem --permission-mode auto 2>&1 | Out-String
    }
    $codigo = $LASTEXITCODE
    $duracao = ((Get-Date) - $inicio).TotalSeconds
    Add-Content -Path $log -Value "----- resposta [$rotulo] (código $codigo, $([int]$duracao) s) -----" -Encoding UTF8
    Add-Content -Path $log -Value $saida.TrimEnd() -Encoding UTF8
    Write-Vigia "[$rotulo] saída de código $codigo em $([int]$duracao) s"
    return [pscustomobject]@{ Codigo = $codigo; Saida = $saida; Duracao = $duracao }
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
$rodadas_vazias = 0
$sessao_nova_tentada = $false
$continuar_proxima = $true
$rodada = 0
$chamar_parada = $true
# Exceção do Dr. (decisão de 28/11): o vigia é isento do teto de claude -p do CLAUDE.md. Teto por hora (ordem de 21/12 07:12): 8 rodadas com trabalho por hora.
$limite_hora = 8
$rodadas_trabalho = @()
while ((Get-Date) -lt $limite) {
    if (Test-Path $arquivo_parar) {
        Write-Vigia 'Arquivo relatorios\VIGIA-PARAR.txt encontrado: parando novas rodadas.'
        break
    }
    # Ordem do Dr. (21/12 07:12): limite por hora, no maximo 8 rodadas COM trabalho por hora. Rodadas curtas e esperas nao contam.
    # Ao atingir o limite, espera ate a rodada mais antiga sair da janela de 1 h; so encerra no horario -Ate ou com VIGIA-PARAR.txt.
    $janela = @($rodadas_trabalho | Where-Object { $_ -gt (Get-Date).AddHours(-1) })
    $rodadas_trabalho = $janela
    if ($janela.Count -ge $limite_hora) {
        $libera = ($janela | Sort-Object | Select-Object -First 1).AddHours(1)
        if ($libera -gt $limite) { $libera = $limite }
        Write-Vigia "Limite por hora atingido ($limite_hora rodadas com trabalho): aguardando ate $($libera.ToString('HH:mm:ss'))."
        Start-Sleep -Seconds ([int][Math]::Max(1, ($libera - (Get-Date)).TotalSeconds))
        continue
    }
    if ($MaxRodadas -gt 0 -and $rodada -ge $MaxRodadas) { Write-Vigia "Teste: $MaxRodadas rodada(s) executada(s); parando."; break }
    $rodada++
    $pedido = if ($continuar_proxima) { $msg_fila } else { $msg_inicio_sessao + ' ' + $msg_fila }
    $r = Invoke-Claude $pedido "rodada $rodada" $continuar_proxima
    if ($r.Duracao -ge 20) { $rodadas_trabalho += (Get-Date) }

    $liberacao = Get-LimiteUso $r.Saida
    if ($liberacao) {
        Write-Handoff "limite de uso detectado na rodada $rodada. Libera: $liberacao. Vigia parado; retomar após o horário."
        $chamar_parada = $false
        break
    }

    if ($r.Duracao -lt 20) { $rodadas_vazias++ } else { $rodadas_vazias = 0 }
    if ($r.Duracao -ge 20) {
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
        # Só depois da sessão nova também vazia: espera 30 min. Rodadas de espera não contam no teto de 16.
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
