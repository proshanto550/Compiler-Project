$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Exe  = Join-Path $Root "build\lexer_test.exe"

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

function Invoke-Lexer([string]$filePath) {
    $tmpOut = [System.IO.Path]::GetTempFileName()
    $tmpErr = [System.IO.Path]::GetTempFileName()
    try {
        $proc = Start-Process -FilePath $Exe -ArgumentList @("""$filePath""") `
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

$validTests = @(
    @{ Name = "lex_keywords_ids";        Input = "tests\valid\lex_keywords_ids.mini";        Expected = "tests\expected\lex_keywords_ids.out" },
    @{ Name = "lex_literals_ops";        Input = "tests\valid\lex_literals_ops.mini";        Expected = "tests\expected\lex_literals_ops.out" },
    @{ Name = "lex_comments_whitespace"; Input = "tests\valid\lex_comments_whitespace.mini"; Expected = "tests\expected\lex_comments_whitespace.out" }
)

foreach ($t in $validTests) {
    $res = Invoke-Lexer (Join-Path $Root $t.Input)
    $expectedOut = Normalize-Text (Get-Content -Raw (Join-Path $Root $t.Expected))

    if ($res.ExitCode -eq 0 -and $res.StdErr -eq "" -and $res.StdOut -eq $expectedOut) {
        Write-Host "[PASS] $($t.Name)" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] $($t.Name) (exit=$($res.ExitCode))" -ForegroundColor Red
        if ($res.StdErr -ne "") { Write-Host "  Unexpected stderr:`n$($res.StdErr)" }
        if ($res.StdOut -ne $expectedOut) { Write-Host "  Stdout mismatch." }
        $failed++
    }
}

$errorTests = @(
    @{ Name = "lex_invalid_chars";        Input = "tests\lexical_errors\lex_invalid_chars.mini";        Expected = "tests\expected\lex_invalid_chars.err" },
    @{ Name = "lex_unterminated_comment"; Input = "tests\lexical_errors\lex_unterminated_comment.mini"; Expected = "tests\expected\lex_unterminated_comment.err" }
)

foreach ($t in $errorTests) {
    $res = Invoke-Lexer (Join-Path $Root $t.Input)
    $expectedErr = Normalize-Text (Get-Content -Raw (Join-Path $Root $t.Expected))

    if ($res.ExitCode -ne 0 -and $res.StdErr -eq $expectedErr) {
        Write-Host "[PASS] $($t.Name)" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] $($t.Name) (exit=$($res.ExitCode))" -ForegroundColor Red
        Write-Host "  Expected stderr:`n$expectedErr"
        Write-Host "  Actual stderr:`n$($res.StdErr)"
        $failed++
    }
}

# Stdin test
$stdinOut = ("int x = 7;" | & $Exe) -join "`n"
$stdinExit = $LASTEXITCODE
$expectedStdin = Normalize-Text @"
LINE 1   COL 1   T_INT        lexeme="int"
LINE 1   COL 5   T_ID         lexeme="x" value=x
LINE 1   COL 7   T_ASSIGN     lexeme="="
LINE 1   COL 9   T_INT_LIT    lexeme="7" value=7
LINE 1   COL 10  T_SEMICOLON  lexeme=";"
"@
if ($stdinExit -eq 0 -and (Normalize-Text $stdinOut) -eq $expectedStdin) {
    Write-Host "[PASS] stdin_input" -ForegroundColor Green
    $passed++
} else {
    Write-Host "[FAIL] stdin_input (exit=$stdinExit)" -ForegroundColor Red
    $failed++
}

Write-Host "`nSummary: $passed passed, $failed failed."
if ($failed -gt 0) { exit 1 }
exit 0
