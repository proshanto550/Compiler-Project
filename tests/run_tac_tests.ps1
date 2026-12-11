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

$tacTests = @(
    @{ Name = "tac_arith_precedence"; Input = "tests\valid\tac_arith_precedence.mini"; Expected = "tests\expected\tac_arith_precedence.tac" },
    @{ Name = "tac_rel_logical";      Input = "tests\valid\tac_rel_logical.mini";      Expected = "tests\expected\tac_rel_logical.tac" },
    @{ Name = "tac_if_else";          Input = "tests\valid\tac_if_else.mini";          Expected = "tests\expected\tac_if_else.tac" },
    @{ Name = "tac_while_nested";     Input = "tests\valid\tac_while_nested.mini";     Expected = "tests\expected\tac_while_nested.tac" },
    @{ Name = "tac_print_unparen";    Input = "tests\valid\tac_print_unparen.mini";    Expected = "tests\expected\tac_print_unparen.tac" }
)

foreach ($t in $tacTests) {
    $res = Invoke-MiniC @("""$(Join-Path $Root $t.Input)""")
    $expectedTac = Normalize-Text (Get-Content -Raw (Join-Path $Root $t.Expected))
    if ($res.ExitCode -eq 0 -and $res.StdErr -eq "" -and $res.StdOut -eq $expectedTac) {
        Write-Host "[PASS] $($t.Name)" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] $($t.Name) (exit=$($res.ExitCode))" -ForegroundColor Red
        Write-Host "  Expected:`n$expectedTac"
        Write-Host "  Actual:`n$($res.StdOut)"
        $failed++
    }
}

# Verify -o output file generation on examples\basic.mini
$tmpTac = [System.IO.Path]::GetTempFileName()
try {
    $res = Invoke-MiniC @("-o", """$tmpTac""", """$(Join-Path $Root 'examples\basic.mini')""")
    $fileContent = Normalize-Text (Get-Content -Raw $tmpTac)
    $expectedBasic = Normalize-Text @"
a = 5
b = 10
t1 = b * 2
t2 = a + t1
c = t2
print c
"@
    if ($res.ExitCode -eq 0 -and $fileContent -eq $expectedBasic) {
        Write-Host "[PASS] examples_basic_file_output" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] examples_basic_file_output" -ForegroundColor Red
        $failed++
    }
} finally {
    Remove-Item -Force $tmpTac -ErrorAction SilentlyContinue
}

# Verify NO TAC is emitted when semantic errors exist
$errRes = Invoke-MiniC @("""$(Join-Path $Root 'tests\semantic_errors\sem_undeclared.mini')""")
if ($errRes.ExitCode -ne 0 -and $errRes.StdOut -eq "") {
    Write-Host "[PASS] no_tac_on_semantic_error" -ForegroundColor Green
    $passed++
} else {
    Write-Host "[FAIL] no_tac_on_semantic_error" -ForegroundColor Red
    $failed++
}

Write-Host "`nTAC Test Summary: $passed passed, $failed failed."
if ($failed -gt 0) { exit 1 }
exit 0
