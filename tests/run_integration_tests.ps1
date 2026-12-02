$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Exe  = Join-Path $Root "build\compiler.exe"

if (-not (Test-Path $Exe)) {
    Write-Error "Missing $Exe. Run build.bat first."
    exit 1
}

$passed = 0
$failed = 0

function Normalize-Text([string]$text) {
    if ($null -eq $text) { return "" }
    return ($text -replace "`r`n", "`n").TrimEnd("`n", "`r")
}

function Invoke-Compiler([string[]]$arguments) {
    $tmpOut = [System.IO.Path]::GetTempFileName()
    $tmpErr = [System.IO.Path]::GetTempFileName()
    try {
        $proc = Start-Process -FilePath $Exe -ArgumentList $arguments `
            -NoNewWindow -Wait -PassThru `
            -RedirectStandardOutput $tmpOut -RedirectStandardError $tmpErr
        return @{
            ExitCode = $proc.ExitCode
            StdOut   = Normalize-Text (Get-Content -Raw $tmpOut)
            StdErr   = Normalize-Text (Get-Content -Raw $tmpErr)
        }
    } finally {
        Remove-Item -Force $tmpOut, $tmpErr -ErrorAction SilentlyContinue
    }
}

# 1. --help flag
$res = Invoke-Compiler @("--help")
if ($res.ExitCode -eq 0 -and $res.StdOut -match "Usage:" -and $res.StdOut -match "--tokens") {
    Write-Host "[PASS] cli_help" -ForegroundColor Green; $passed++
} else {
    Write-Host "[FAIL] cli_help" -ForegroundColor Red; $failed++
}

# 2. Complete sample program
$res = Invoke-Compiler @("""$(Join-Path $Root 'examples\sample_program.mini')""")
if ($res.ExitCode -eq 0 -and $res.StdErr -eq "" -and $res.StdOut -match "ifFalse" -and $res.StdOut -match "print sum") {
    Write-Host "[PASS] sample_program_full_pipeline" -ForegroundColor Green; $passed++
} else {
    Write-Host "[FAIL] sample_program_full_pipeline" -ForegroundColor Red; $failed++
}

# 3. Combined diagnostic flags (--tokens --ast --symbols --tac)
$res = Invoke-Compiler @("--tokens", "--ast", "--symbols", "--tac", """$(Join-Path $Root 'examples\basic.mini')""")
if ($res.ExitCode -eq 0 -and $res.StdOut -match "=== Tokens ===" -and $res.StdOut -match "ProgramNode" -and $res.StdOut -match "=== Symbol Table ===" -and $res.StdOut -match "t1 = b \* 2") {
    Write-Host "[PASS] diagnostic_flags_pipeline" -ForegroundColor Green; $passed++
} else {
    Write-Host "[FAIL] diagnostic_flags_pipeline" -ForegroundColor Red; $failed++
}

# 4. Empty source file
$res = Invoke-Compiler @("""$(Join-Path $Root 'tests\valid\empty.mini')""")
if ($res.ExitCode -eq 0 -and $res.StdErr -eq "" -and $res.StdOut -eq "") {
    Write-Host "[PASS] empty_source_file" -ForegroundColor Green; $passed++
} else {
    Write-Host "[FAIL] empty_source_file (exit=$($res.ExitCode))" -ForegroundColor Red; $failed++
}

# 5. Large source file (250 statements)
$largeFile = [System.IO.Path]::GetTempFileName()
try {
    $lines = @("int sum = 0;")
    for ($i = 1; $i -le 248; $i++) {
        $lines += "sum = sum + $i;"
    }
    $lines += "print(sum);"
    Set-Content -Path $largeFile -Value ($lines -join "`n") -Encoding Ascii
    $res = Invoke-Compiler @("""$largeFile""")
    if ($res.ExitCode -eq 0 -and $res.StdErr -eq "" -and $res.StdOut -match "t248 = sum \+ 248" -and $res.StdOut -match "print sum") {
        Write-Host "[PASS] large_source_file_250_stmts" -ForegroundColor Green; $passed++
    } else {
        Write-Host "[FAIL] large_source_file_250_stmts (exit=$($res.ExitCode))" -ForegroundColor Red; $failed++
    }
} finally {
    Remove-Item -Force $largeFile -ErrorAction SilentlyContinue
}

# 6. Missing input file
$res = Invoke-Compiler @("""$(Join-Path $Root 'tests\nonexistent_file.mini')""")
if ($res.ExitCode -ne 0 -and $res.StdOut -eq "" -and $res.StdErr -match "Could not open input file") {
    Write-Host "[PASS] missing_input_file" -ForegroundColor Green; $passed++
} else {
    Write-Host "[FAIL] missing_input_file" -ForegroundColor Red; $failed++
}

# 7. Invalid CLI flag
$res = Invoke-Compiler @("--bad-flag")
if ($res.ExitCode -ne 0 -and $res.StdErr -match "Unknown option") {
    Write-Host "[PASS] invalid_cli_flag" -ForegroundColor Green; $passed++
} else {
    Write-Host "[FAIL] invalid_cli_flag" -ForegroundColor Red; $failed++
}

# 8. Lexical error blocks TAC output
$res = Invoke-Compiler @("""$(Join-Path $Root 'tests\lexical_errors\lex_invalid_chars.mini')""")
if ($res.ExitCode -ne 0 -and $res.StdOut -eq "" -and $res.StdErr -match "Lexical Error") {
    Write-Host "[PASS] lexical_error_blocks_tac" -ForegroundColor Green; $passed++
} else {
    Write-Host "[FAIL] lexical_error_blocks_tac" -ForegroundColor Red; $failed++
}

# 9. Repeated compiler execution (10 runs)
$repeatOk = $true
for ($r = 1; $r -le 10; $r++) {
    $res = Invoke-Compiler @("""$(Join-Path $Root 'examples\basic.mini')""")
    if ($res.ExitCode -ne 0 -or $res.StdOut -notmatch "c = t2") {
        $repeatOk = $false
        break
    }
}
if ($repeatOk) {
    Write-Host "[PASS] repeated_execution_10x" -ForegroundColor Green; $passed++
} else {
    Write-Host "[FAIL] repeated_execution_10x" -ForegroundColor Red; $failed++
}

Write-Host "`nIntegration & Robustness Summary: $passed passed, $failed failed."
if ($failed -gt 0) { exit 1 }
exit 0
