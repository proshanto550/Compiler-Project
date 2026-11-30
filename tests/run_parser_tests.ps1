$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Exe  = Join-Path $Root "build\parser_test.exe"

if (-not (Test-Path $Exe)) {
    Write-Error "Missing $Exe. Run build.bat first."
    exit 1
}

$passed = 0
$failed = 0

function Normalize-Text([string]$text) {
    if ($null -eq $text) { return "" }
    return ($text -replace "`r`n", "`n")
}

function Invoke-Parser([string[]]$arguments) {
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

# 1. Valid parse tests
$validFiles = @(
    "tests\valid\parse_all_constructs.mini",
    "tests\valid\parse_dangling_else.mini"
)

foreach ($rel in $validFiles) {
    $full = Join-Path $Root $rel
    $res = Invoke-Parser @("--ast", """$full""")
    if ($res.ExitCode -eq 0 -and $res.StdErr -eq "" -and $res.StdOut -match "Program") {
        Write-Host "[PASS] $rel" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] $rel (exit=$($res.ExitCode))" -ForegroundColor Red
        Write-Host $res.StdErr
        $failed++
    }
}

# 2. Verify dangling-else AST structure (Else belongs to inner If at line 4, not outer If at line 3)
$danglingRes = Invoke-Parser @("--ast", """$(Join-Path $Root 'tests\valid\parse_dangling_else.mini')""")
if ($danglingRes.ExitCode -eq 0 -and $danglingRes.StdOut -match "(?s)IfNode \(line 3\).*IfNode \(line 4\).*Else:") {
    Write-Host "[PASS] dangling_else_ast_binding" -ForegroundColor Green
    $passed++
} else {
    Write-Host "[FAIL] dangling_else_ast_binding" -ForegroundColor Red
    Write-Host $danglingRes.StdOut
    $failed++
}

# 2b. Verify exact AST dump against expected output
$astRes = Invoke-Parser @("--ast", """$(Join-Path $Root 'tests\valid\ast_structure.mini')""")
$astExpected = Normalize-Text (Get-Content -Raw (Join-Path $Root 'tests\expected\ast_structure.out'))
if ($astRes.ExitCode -eq 0 -and $astRes.StdErr -eq "" -and $astRes.StdOut.TrimEnd("`n", "`r") -eq $astExpected.TrimEnd("`n", "`r")) {
    Write-Host "[PASS] ast_structure_exact_match" -ForegroundColor Green
    $passed++
} else {
    Write-Host "[FAIL] ast_structure_exact_match" -ForegroundColor Red
    $failed++
}

# 3. Invalid syntax tests (must fail with non-zero exit and Syntax Error)
$errorFiles = @(
    "tests\syntax_errors\err_missing_semicolon.mini",
    "tests\syntax_errors\err_missing_parens.mini",
    "tests\syntax_errors\err_missing_braces.mini",
    "tests\syntax_errors\err_invalid_stmt.mini"
)

foreach ($rel in $errorFiles) {
    $full = Join-Path $Root $rel
    $res = Invoke-Parser @("""$full""")
    if ($res.ExitCode -ne 0 -and $res.StdErr -match "Syntax Error \[line \d+, col \d+\]") {
        Write-Host "[PASS] $rel" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] $rel (exit=$($res.ExitCode))" -ForegroundColor Red
        Write-Host "  StdOut: $($res.StdOut)"
        Write-Host "  StdErr: $($res.StdErr)"
        $failed++
    }
}

Write-Host "`nParser Test Summary: $passed passed, $failed failed."
if ($failed -gt 0) { exit 1 }
exit 0
