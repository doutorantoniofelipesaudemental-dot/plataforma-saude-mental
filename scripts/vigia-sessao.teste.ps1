# Teste simulado da detecção de limite do vigia-sessao.ps1 (sem chamar o Claude).
# Carrega só o padrão e a função Get-LimiteUso do próprio script (via AST), sem rodar o laço.
$ErrorActionPreference = 'Stop'
$arquivo = Join-Path $PSScriptRoot 'vigia-sessao.ps1'
$ast = [System.Management.Automation.Language.Parser]::ParseFile($arquivo, [ref]$null, [ref]$null)
$trechos = $ast.FindAll({ param($n) ($n -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq 'Get-LimiteUso') -or
    ($n -is [System.Management.Automation.Language.AssignmentStatementAst] -and $n.Left.Extent.Text -eq '$padrao_limite') }, $false)
foreach ($t in $trechos) { Invoke-Expression $t.Extent.Text }

$falhas = 0
function Confere([string]$nome, $obtido, [bool]$esperaLimite) {
    $achou = [bool]$obtido
    if ($achou -eq $esperaLimite) { Write-Host "PASS  $nome" }
    else { Write-Host "FAIL  $nome (obtido: '$obtido')"; $script:falhas++ }
}

# Falsos: texto comum que citava as palavras antigas (causava alarme falso).
Confere 'falso: HANDOFF com "reinicia" e "limite"' (Get-LimiteUso "Sessão reinicia o contexto; limite de rodadas do vigia.") $false
Confere 'falso: resposta com "resets at" em texto livre' (Get-LimiteUso "O cache resets at midnight, nada de limite.") $false
Confere 'falso: "rate limit" no meio de frase' (Get-LimiteUso "Documentei o rate limit da API do LinkedIn no relatório.") $false
Confere 'falso: texto vazio' (Get-LimiteUso "") $false

# Verdadeiros: mensagem oficial de limite de uso.
Confere 'verdadeiro: usage limit reached com horário' (Get-LimiteUso "Claude usage limit reached.`nYour limit will reset at 3pm (America/Bahia).") $true
Confere 'verdadeiro: 5-hour limit reached' (Get-LimiteUso "5-hour limit reached ∙ resets 3pm") $true
Confere 'verdadeiro: erro rate_limit_error' (Get-LimiteUso '{"type":"error","error":{"type":"rate_limit_error","message":"..."}}') $true

if ($falhas -eq 0) { Write-Host "TESTE OK: 7 casos (4 falsos, 3 verdadeiros)" } else { Write-Host "TESTE COM $falhas FALHA(S)"; exit 1 }
