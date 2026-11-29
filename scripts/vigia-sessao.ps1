# vigia-sessao.ps1 - mantém o Claude Code trabalhando na fila da Seção 9 do PROMPT-MESTRE até a hora de parada.
# Uso:  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\vigia-sessao.ps1 -Ate "22:15"
# Teste: powershell -NoProfile -ExecutionPolicy Bypass -File scripts\vigia-sessao.ps1 -Ate "22:15" -MinutosTeste 2
# Não usa --dangerously-skip-permissions: o modo "auto" configurado decide as permissões.
param(
    [Parameter(Mandatory = $true)][string]$Ate,
    [int]$MinutosTeste = 0,
    [string]$ClaudeExe = 'claude'
)

$ErrorActionPreference = 'Continue'
$raiz = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$pasta_logs = Join-Path $raiz 'relatorios\logs'
$arquivo_parar = Join-Path $raiz 'relatorios\VIGIA-PARAR.txt'
New-Item -ItemType Directory -Force -Path $pasta_logs | Out-Null
$log = Join-Path $pasta_logs ("vigia-" + (Get-Date -Format 'yyyyMMdd') + '.log')

function Write-Vigia([string]$texto) {
    $linha = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $texto
    Write-Host $linha
    Add-Content -Path $log -Value $linha -Encoding UTF8
}

function Invoke-Claude([string]$mensagem, [string]$rotulo) {
    Write-Vigia "[$rotulo] chamando claude -c -p (modo auto)"
    Set-Location $raiz
    $saida = & $ClaudeExe -c -p $mensagem --permission-mode auto 2>&1 | Out-String
    $codigo = $LASTEXITCODE
    $ultimas = ($saida -split "`r?`n" | Where-Object { $_.Trim() -ne '' } | Select-Object -Last 20) -join "`n"
    Add-Content -Path $log -Value $ultimas -Encoding UTF8
    Write-Vigia "[$rotulo] saída de código $codigo"
    return $codigo
}

$msg_fila = 'Continue a fila da Seção 9 do PROMPT-MESTRE de onde parou. Aplique a AUTORIZAÇÃO PERMANENTE: não pergunte, decida e registre no PAINEL; item travado = 1 linha e próximo. Trabalhe até 25 minutos e termine com o PAINEL atualizado.'
$msg_parada = 'PARADA SEGURA: não comece nada novo. Atualize PAINEL-DIARIO.md, ESTADO-GERAL.md e HANDOFF-CHAT.md com o estado REAL (conferido nos arquivos e no banco), confirme que nenhum processo ficou rodando e termine.'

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
$rodada = 0
# Exceção do Dr. (decisão de 28/11): o vigia é isento do teto de claude -p do CLAUDE.md e tem teto próprio de 16 rodadas por noite.
$teto_noite = 16
while ((Get-Date) -lt $limite) {
    if (Test-Path $arquivo_parar) {
        Write-Vigia 'Arquivo relatorios\VIGIA-PARAR.txt encontrado: parando novas rodadas.'
        break
    }
    if ($rodada -ge $teto_noite) {
        Write-Vigia "Teto próprio do vigia atingido ($teto_noite rodadas): parando novas rodadas."
        break
    }
    $rodada++
    $codigo = Invoke-Claude $msg_fila "rodada $rodada"
    if ($codigo -ne 0) {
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

Write-Vigia 'Última chamada: parada segura.'
$codigo_final = Invoke-Claude $msg_parada 'parada-segura'
Write-Vigia "Vigia encerrado (rodadas: $rodada, código final: $codigo_final)."
exit 0
