# Mini Programming Language Compiler — Presentation Slides

---

## Slide 1: Title
**Design and Implementation of a Mini Programming Language Compiler using Flex and Bison**
- Course: Compiler Construction Lab
- Platform: Windows 11 Home (C, Flex 2.5.4, GNU Bison 2.4.1, MinGW GCC 6.3.0)

---

## Slide 2: Project Introduction
- A terminal-based compiler front-end for an instructor-defined custom language (`.mini`).
- **Not** a C/C++/Java compiler; outputs **Three Address Code (TAC)** rather than machine code.
- Built modularly in C with automated Windows build (`build.bat`, `Makefile`) and 38 automated tests.

---

## Slide 3: Objectives
- Tokenize source code accurately with line/column diagnostics.
- Parse programs with an unambiguous LALR(1) grammar.
- Construct a clean, leak-free Abstract Syntax Tree (AST).
- Enforce lexical scoping and strict static type checking.
- Emit linear Three Address Code (TAC) only when compilation succeeds.

---

## Slide 4: Language Specification
- **Types:** `int`, `float`, `bool`
- **Keywords:** `int`, `float`, `bool`, `if`, `else`, `while`, `print`, `true`, `false`
- **Operators:** `+ - * / %` (unary `-`), `< > <= >= == !=`, `&& || !`, `=`
- **Constructs:** Declarations, assignments, `if`, `if-else`, `while`, `print(expr);`, nested `{ ... }` blocks
- **Comments:** `//` single-line and `/* ... */` multi-line

---

## Slide 5: Compiler Architecture
```text
Source (.mini) -> Flex Lexer -> Bison Parser -> AST -> Semantic Analyzer <-> Symbol Table -> TAC Generator -> TAC
```
- Single executable: `build\compiler.exe`
- Diagnostic flags: `--tokens`, `--ast`, `--symbols`, `--tac`, `-o <file>`, `--help`

---

## Slide 6: Lexical Analysis (`lexer.l`)
- Keywords matched before identifiers (`{ALPHA}{ALNUM}*`).
- Multi-character operators (`<=`, `>=`, `==`, `!=`, `&&`, `||`) precede single-character ones.
- Exclusive `%x COMMENT` state handles multi-line `/* ... */` and detects unterminated comments at `<<EOF>>`.
- Reports invalid characters (`@`, `$`, `&`, `|`), digit-prefixed IDs (`123abc`), and malformed floats (`3.14.15`).

---

## Slide 7: Syntax Analysis (`parser.y`)
- Precedence (low → high): `||` → `&&` → `== !=` → `< > <= >=` → `+ -` → `* / %` → `!` / unary `-`.
- **Dangling Else:** `%nonassoc LOWER_THAN_ELSE` < `%nonassoc T_ELSE` binds `else` to the nearest `if` (**0 Bison conflicts**).
- **Error Recovery:** `error T_SEMICOLON` with `yyerrok` and `%destructor` cleanup.

---

## Slide 8: Abstract Syntax Tree (`ast.h / ast.c`)
- Tagged-union `ASTNode` with typed structs (`DeclarationNode`, `AssignNode`, `IfNode`, `WhileNode`, `PrintNode`, `BinaryOpNode`, `UnaryOpNode`, `BlockNode`, `ProgramNode`).
- Strips parentheses and semicolons; preserves line numbers and expression hierarchy.
- `ast_print()` visualizes tree depth; `ast_free()` recursively frees all memory.

---

## Slide 9: Symbol Table & Semantic Analysis
- **Symbol Table:** Scope stack (`level 0` top-level, `level 1+` nested blocks); supports inner-scope shadowing while rejecting same-scope redeclaration.
- **Semantic Analyzer:** Strict type checking (no silent `int`/`float`/`bool` coercions), undeclared variable checks, `bool` condition checks for `if`/`while`, and `TYPE_UNKNOWN` cascading error suppression.

---

## Slide 10: TAC Generation (`codegen.h / codegen.c`)
- Generates `t1, t2, ...` temporaries and `L1, L2, ...` labels (reset per compilation).
- Top-level variables use clean names (`a`); inner-scope variables use `tac_name` (`j_s1`).
- Emits `ifFalse cond goto L`, `goto L`, `L:`, `print val`, and binary/unary 3-address operations.

---

## Slide 11: Testing & Error Handling
- **38 / 38 automated tests passing** across 5 suites:
  - Lexer (6), Parser/AST (8), Semantic (9), TAC (6), Integration/Robustness (9).
- Verified empty files, 250-statement files, missing files, invalid CLI flags, and error blocking of TAC.

---

## Slide 12: Live Demonstration
```powershell
.\build\compiler.exe examples\basic.mini
.\build\compiler.exe --ast --symbols --tac examples\basic.mini
.\build\compiler.exe tests\semantic_errors\sem_undeclared.mini
```

---

## Slide 13: Challenges & Solutions
- **Windows `bison` PATH:** Added `C:\GnuWin32\bin` fallback in `build.bat`.
- **Flex 2.5.4 `-o` quirk:** Run `flex` inside `build/` without `-o`.
- **`mingw32-make` vs Git `sh.exe`:** Forced `SHELL := cmd.exe` in `Makefile`.
- **Dangling symbol pointers:** Archived `Symbol` entries in `SymbolTable` for safe AST/TAC access after scope exit.

---

## Slide 14: Conclusion
- Complete, modular C compiler front-end for a custom language using Flex & Bison.
- Clean separation of Lexer, Parser, AST, Symbol Table, Semantic Analyzer, and TAC Codegen.
- Fully tested and reproducible on Windows 11.
