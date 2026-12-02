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

function Invoke-MiniC([string[]]$arguments) {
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

$validTests = @(
    "tests\valid\sem_valid_program.mini",
    "tests\valid\sem_nested_scope.mini"
)

foreach ($rel in $validTests) {
    $res = Invoke-MiniC @("""$(Join-Path $Root $rel)""")
    if ($res.ExitCode -eq 0 -and $res.StdErr -eq "") {
        Write-Host "[PASS] $rel" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] $rel (exit=$($res.ExitCode))" -ForegroundColor Red
        Write-Host $res.StdErr
        $failed++
    }
}

$errorTests = @(
    @{ Name = "sem_undeclared";      Input = "tests\semantic_errors\sem_undeclared.mini";      Expected = "tests\expected\sem_undeclared.err" },
    @{ Name = "sem_redeclaration";   Input = "tests\semantic_errors\sem_redeclaration.mini";   Expected = "tests\expected\sem_redeclaration.err" },
    @{ Name = "sem_scope_violation"; Input = "tests\semantic_errors\sem_scope_violation.mini"; Expected = "tests\expected\sem_scope_violation.err" },
    @{ Name = "sem_invalid_assign";  Input = "tests\semantic_errors\sem_invalid_assign.mini";  Expected = "tests\expected\sem_invalid_assign.err" },
    @{ Name = "sem_invalid_arith";   Input = "tests\semantic_errors\sem_invalid_arith.mini";   Expected = "tests\expected\sem_invalid_arith.err" },
    @{ Name = "sem_invalid_logical"; Input = "tests\semantic_errors\sem_invalid_logical.mini"; Expected = "tests\expected\sem_invalid_logical.err" },
    @{ Name = "sem_invalid_cond";    Input = "tests\semantic_errors\sem_invalid_cond.mini";    Expected = "tests\expected\sem_invalid_cond.err" }
)

foreach ($t in $errorTests) {
    $res = Invoke-MiniC @("""$(Join-Path $Root $t.Input)""")
    $expectedErr = Normalize-Text (Get-Content -Raw (Join-Path $Root $t.Expected))
    if ($res.ExitCode -ne 0 -and $res.StdErr -eq $expectedErr) {
        Write-Host "[PASS] $($t.Name)" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] $($t.Name) (exit=$($res.ExitCode))" -ForegroundColor Red
        Write-Host "  Expected:`n$expectedErr"
        Write-Host "  Actual:`n$($res.StdErr)"
        $failed++
    }
}

Write-Host "`nSemantic Test Summary: $passed passed, $failed failed."
if ($failed -gt 0) { exit 1 }
exit 0
