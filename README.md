# Mini Programming Language Compiler

A terminal-based compiler front-end for a custom mini programming language, built in **C** with **Flex**, **Bison**, and **MinGW GCC** on Windows 11. It executes the full pipeline from source code to **Three Address Code (TAC)**:

```text
Source (.mini) -> Flex Lexer -> Bison Parser -> AST -> Symbol Table & Semantic Analyzer -> TAC Generator
```

## Features
- **Data Types:** `int`, `float`, `bool` (strict type checking, no silent implicit conversions)
- **Control Flow & Scoping:** `if`, `if-else` (nearest-`if` dangling-else resolution), `while`, nested `{ ... }` blocks with lexical scoping and inner-scope shadowing
- **Operators:** Arithmetic (`+ - * / %`, unary `-`), Relational (`< > <= >= == !=`), Logical (`&& || !`)
- **I/O & Comments:** `print(expr);`, single-line `//`, and multi-line `/* ... */` comments
- **Output:** Linear Three Address Code (TAC) with `t1, t2, ...` temporaries and `L1, L2, ...` labels

## Prerequisites (Windows 11)
- `gcc` (MinGW GCC)
- `flex`
- `bison`
- `mingw32-make` (optional; `build.bat` works without Make)

## Build & Test

Using `build.bat`:
```powershell
.\build.bat          # Builds build\compiler.exe, build\lexer_test.exe, build\parser_test.exe
.\build.bat test     # Runs all automated test suites (Lexer, Parser/AST, Semantic, TAC, Integration)
.\build.bat clean    # Cleans build\
```

Using `mingw32-make`:
```powershell
mingw32-make
mingw32-make test
mingw32-make clean
```

## CLI Usage

```powershell
.\build\compiler.exe --help
.\build\compiler.exe examples\sample_program.mini
.\build\compiler.exe -o build\out.tac examples\basic.mini
.\build\compiler.exe --tokens --ast --symbols --tac examples\basic.mini
```

## Documentation
- [Grammar & Precedence](docs/grammar.md)
- [Symbol Table & Semantics](docs/semantics.md)
- [Three Address Code (TAC)](docs/tac.md)
