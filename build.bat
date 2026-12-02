@echo off
setlocal enabledelayedexpansion

REM ============================================================================
REM Windows 11 Build Script for Mini Language Compiler
REM Phase 7: Builds lexer_test.exe, parser_test.exe, and compiler.exe
REM ============================================================================

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"
set "BUILD_DIR=%ROOT_DIR%\build"

if /I "%~1"=="clean" (
    if exist "%BUILD_DIR%" rmdir /s /q "%BUILD_DIR%"
    echo Cleaned build directory.
    exit /b 0
)

where bison >nul 2>nul
if errorlevel 1 (
    if exist "C:\GnuWin32\bin\bison.exe" (
        set "PATH=C:\GnuWin32\bin;%PATH%"
    )
)

where bison >nul 2>nul
if errorlevel 1 (
    echo [ERROR] bison not found in PATH. Please install Bison or add it to PATH.
    exit /b 1
)
where flex >nul 2>nul
if errorlevel 1 (
    echo [ERROR] flex not found in PATH. Please install Flex or add it to PATH.
    exit /b 1
)
where gcc >nul 2>nul
if errorlevel 1 (
    echo [ERROR] gcc not found in PATH. Please install MinGW GCC or add it to PATH.
    exit /b 1
)

if not exist "%BUILD_DIR%" mkdir "%BUILD_DIR%"

echo [1/8] Generating parser with Bison...
pushd "%BUILD_DIR%"
bison -d -v ..\src\parser\parser.y
if errorlevel 1 (
    popd
    echo [ERROR] Bison generation failed.
    exit /b 1
)

echo [2/8] Generating lexical analyzer with Flex...
flex ..\src\lexer\lexer.l
if errorlevel 1 (
    popd
    echo [ERROR] Flex generation failed.
    exit /b 1
)
popd

echo [3/8] Compiling standalone lexer (lexer_test.exe)...
gcc -std=gnu99 -Wall -Wextra -Wno-unused-function -Wno-unused-label -I"%ROOT_DIR%\src\lexer" -c "%BUILD_DIR%\lex.yy.c" -o "%BUILD_DIR%\lex_standalone.o"
if errorlevel 1 exit /b 1
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\lexer" "%ROOT_DIR%\src\lexer\lexer_main.c" "%BUILD_DIR%\lex_standalone.o" -o "%BUILD_DIR%\lexer_test.exe"
if errorlevel 1 exit /b 1

echo [4/8] Compiling Bison-integrated lexer and parser...
gcc -std=gnu99 -DUSE_BISON -Wall -Wextra -Wno-unused-function -Wno-unused-label -I"%BUILD_DIR%" -I"%ROOT_DIR%\src\lexer" -c "%BUILD_DIR%\lex.yy.c" -o "%BUILD_DIR%\lex_bison.o"
if errorlevel 1 exit /b 1
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\ast" -c "%ROOT_DIR%\src\ast\ast.c" -o "%BUILD_DIR%\ast.o"
if errorlevel 1 exit /b 1
gcc -std=gnu99 -Wall -Wextra -I"%BUILD_DIR%" -I"%ROOT_DIR%\src\ast" -c "%BUILD_DIR%\parser.tab.c" -o "%BUILD_DIR%\parser.tab.o"
if errorlevel 1 exit /b 1

echo [5/8] Linking parser_test.exe...
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\ast" "%ROOT_DIR%\src\parser\parser_main.c" "%BUILD_DIR%\ast.o" "%BUILD_DIR%\parser.tab.o" "%BUILD_DIR%\lex_bison.o" -o "%BUILD_DIR%\parser_test.exe"
if errorlevel 1 exit /b 1

echo [6/8] Compiling symbol table and semantic analyzer...
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\ast" -I"%ROOT_DIR%\src\symbol_table" -c "%ROOT_DIR%\src\symbol_table\symbol_table.c" -o "%BUILD_DIR%\symbol_table.o"
if errorlevel 1 exit /b 1
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\ast" -I"%ROOT_DIR%\src\symbol_table" -I"%ROOT_DIR%\src\semantic" -c "%ROOT_DIR%\src\semantic\semantic.c" -o "%BUILD_DIR%\semantic.o"
if errorlevel 1 exit /b 1

echo [7/8] Compiling TAC code generator...
gcc -std=gnu99 -Wall -Wextra -I"%ROOT_DIR%\src\ast" -I"%ROOT_DIR%\src\symbol_table" -I"%ROOT_DIR%\src\codegen" -c "%ROOT_DIR%\src\codegen\codegen.c" -o "%BUILD_DIR%\codegen.o"
if errorlevel 1 exit /b 1

echo [8/8] Linking compiler.exe...
gcc -std=gnu99 -Wall -Wextra -I"%BUILD_DIR%" -I"%ROOT_DIR%\src\ast" -I"%ROOT_DIR%\src\symbol_table" -I"%ROOT_DIR%\src\semantic" -I"%ROOT_DIR%\src\codegen" "%ROOT_DIR%\src\main.c" "%BUILD_DIR%\ast.o" "%BUILD_DIR%\parser.tab.o" "%BUILD_DIR%\lex_bison.o" "%BUILD_DIR%\symbol_table.o" "%BUILD_DIR%\semantic.o" "%BUILD_DIR%\codegen.o" -o "%BUILD_DIR%\compiler.exe"
if errorlevel 1 exit /b 1

echo [SUCCESS] Built lexer_test.exe, parser_test.exe, and compiler.exe

if /I "%~1"=="test" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tests\run_lexer_tests.ps1"
    if errorlevel 1 exit /b 1
    powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tests\run_parser_tests.ps1"
    if errorlevel 1 exit /b 1
    powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tests\run_semantic_tests.ps1"
    if errorlevel 1 exit /b 1
    powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tests\run_tac_tests.ps1"
    if errorlevel 1 exit /b 1
    powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT_DIR%\tests\run_integration_tests.ps1"
    exit /b !ERRORLEVEL!
)

exit /b 0
