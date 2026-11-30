@echo off
setlocal enabledelayedexpansion

REM ============================================================================
REM Windows 11 Build Script for Mini Language Compiler
REM Phase 3: Builds both build\lexer_test.exe and build\parser_test.exe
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

where bison >nul 2>nul
if errorlevel 1 (
    echo [ERROR] bison not found in PATH or C:\GnuWin32\bin.
    exit /b 1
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

echo [1/6] Generating parser with Bison...
pushd "%BUILD_DIR%"
bison -d -v ..\src\parser\parser.y
if errorlevel 1 (
    popd
    echo [ERROR] Bison generation failed.
    exit /b 1
)

echo [2/6] Generating lexical analyzer with Flex...
flex ..\src\lexer\lexer.l
if errorlevel 1 (
    popd
    echo [ERROR] Flex generation failed.
    exit /b 1
)
popd

echo [3/6] Compiling standalone lexer (lexer_test.exe)...
gcc -std=gnu99 -Wall -Wextra -Wno-unused-function -Wno-unused-label -I"%ROOT_DIR%\src\lexer" -c "%BUILD_DIR%\lex.yy.c" -o "%BUILD_DIR%\lex_standalone.o"
if errorlevel 1 exit /b 1
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\lexer" "%ROOT_DIR%\src\lexer\lexer_main.c" "%BUILD_DIR%\lex_standalone.o" -o "%BUILD_DIR%\lexer_test.exe"
if errorlevel 1 exit /b 1

echo [4/6] Compiling Bison-integrated lexer...
gcc -std=gnu99 -DUSE_BISON -Wall -Wextra -Wno-unused-function -Wno-unused-label -I"%BUILD_DIR%" -I"%ROOT_DIR%\src\lexer" -c "%BUILD_DIR%\lex.yy.c" -o "%BUILD_DIR%\lex_bison.o"
if errorlevel 1 exit /b 1

echo [5/6] Compiling AST and Bison parser...
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\ast" -c "%ROOT_DIR%\src\ast\ast.c" -o "%BUILD_DIR%\ast.o"
if errorlevel 1 exit /b 1
gcc -std=gnu99 -Wall -Wextra -I"%BUILD_DIR%" -I"%ROOT_DIR%\src\ast" -c "%BUILD_DIR%\parser.tab.c" -o "%BUILD_DIR%\parser.tab.o"
if errorlevel 1 exit /b 1

echo [6/6] Linking parser_test.exe...
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\ast" "%ROOT_DIR%\src\parser\parser_main.c" "%BUILD_DIR%\ast.o" "%BUILD_DIR%\parser.tab.o" "%BUILD_DIR%\lex_bison.o" -o "%BUILD_DIR%\parser_test.exe"
if errorlevel 1 exit /b 1

echo [SUCCESS] Built "%BUILD_DIR%\lexer_test.exe" and "%BUILD_DIR%\parser_test.exe"

if /I "%~1"=="test" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tests\run_lexer_tests.ps1"
    if errorlevel 1 exit /b 1
    powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tests\run_parser_tests.ps1"
    exit /b !ERRORLEVEL!
)

exit /b 0
