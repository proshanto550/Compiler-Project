@echo off
setlocal enabledelayedexpansion

REM ============================================================================
REM Windows 11 Build Script for Mini Language Compiler (Phase 2: Lexer)
REM Uses Flex 2.5.4 + MinGW GCC 6.3.0 (and adds C:\GnuWin32\bin if needed)
REM ============================================================================

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"
set "BUILD_DIR=%ROOT_DIR%\build"

if /I "%~1"=="clean" (
    if exist "%BUILD_DIR%" rmdir /s /q "%BUILD_DIR%"
    echo Cleaned build directory.
    exit /b 0
)

REM Ensure GnuWin32 bin (bison/m4) is available if not already on PATH
where bison >nul 2>nul
if errorlevel 1 (
    if exist "C:\GnuWin32\bin\bison.exe" (
        set "PATH=C:\GnuWin32\bin;%PATH%"
    )
)

where flex >nul 2>nul
if errorlevel 1 (
    echo [ERROR] flex not found in PATH.
    exit /b 1
)

where gcc >nul 2>nul
if errorlevel 1 (
    echo [ERROR] gcc not found in PATH.
    exit /b 1
)

if not exist "%BUILD_DIR%" mkdir "%BUILD_DIR%"

echo [1/3] Generating lexical analyzer with Flex...
pushd "%BUILD_DIR%"
flex ..\src\lexer\lexer.l
if errorlevel 1 (
    popd
    echo [ERROR] Flex generation failed.
    exit /b 1
)
popd

echo [2/3] Compiling generated lexer...
gcc -std=gnu99 -Wall -Wextra -Wno-unused-function -Wno-unused-label -I"%ROOT_DIR%\src\lexer" -c "%BUILD_DIR%\lex.yy.c" -o "%BUILD_DIR%\lex.yy.o"
if errorlevel 1 (
    echo [ERROR] Failed to compile lex.yy.c.
    exit /b 1
)

echo [3/3] Compiling standalone lexer test driver...
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\lexer" "%ROOT_DIR%\src\lexer\lexer_main.c" "%BUILD_DIR%\lex.yy.o" -o "%BUILD_DIR%\lexer_test.exe"
if errorlevel 1 (
    echo [ERROR] Failed to link lexer_test.exe.
    exit /b 1
)

echo [SUCCESS] Built "%BUILD_DIR%\lexer_test.exe"

if /I "%~1"=="test" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tests\run_lexer_tests.ps1"
    exit /b !ERRORLEVEL!
)

exit /b 0
