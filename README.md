# Design and Implementation of a Mini Programming Language Compiler using Flex and Bison

A terminal-based compiler front-end for an instructor-defined custom mini programming language, built in **C** using **Flex**, **Bison**, and **MinGW GCC** on Windows 11. It processes custom `.mini` source programs through lexical analysis, syntax analysis, AST construction, symbol table & semantic analysis, and outputs **Three Address Code (TAC)**.

> **Note:** This project implements a mini compiler for a custom language using Flex and Bison. It is not a C, C++, or Java compiler and does not emit machine code or assembly.

---

## Objectives
- Tokenize the custom language with accurate line/column tracking and comment/whitespace stripping.
- Parse programs using an unambiguous LALR(1) Bison grammar with proper operator precedence and dangling-`else` resolution.
- Construct and manage a clean, leak-free Abstract Syntax Tree (AST).
- Enforce lexical scoping, inner-scope shadowing, and strict static type checking via a scoped symbol table.
- Generate linear Three Address Code (TAC) with unique temporaries (`t1`, `t2`, ...) and labels (`L1`, `L2`, ...), blocking TAC generation whenever any compilation error occurs.

---

## Features & Supported Language Constructs
- **Data Types:** `int`, `float`, `bool`
- **Keywords:** `int`, `float`, `bool`, `if`, `else`, `while`, `print`, `true`, `false`
- **Statements:** Variable declarations (with or without initializer), assignments, `if`, `if-else`, `while` loops, `print(expr);`, nested `{ ... }` blocks
- **Operators:**
  - Arithmetic: `+`, `-`, `*`, `/`, `%`, unary `-`
  - Relational: `<`, `>`, `<=`, `>=`, `==`, `!=`
  - Logical: `&&`, `||`, `!`
- **Comments & Whitespace:** Single-line (`// ...`) and multi-line (`/* ... */`) comments discarded; spaces, tabs, `\r`, and `\n` ignored with line tracking.
- **Diagnostics:** `--tokens`, `--ast`, `--symbols` (`--sym`), `--tac`, `--no-tac`, `-o <file>`, `--help`.

---

## Technologies Used
- **C (`-std=gnu99`)**
- **Flex (`2.5.4`)** — Lexical Analyzer
- **GNU Bison (`2.4.1`)** — LALR(1) Syntax Analyzer
- **MinGW GCC (`6.3.0`)** — C Compiler
- **GNU Make (`3.82.90` via `mingw32-make`) & Windows Batch (`build.bat`)**
- **PowerShell (`5.1`)** — Automated test runner scripts
- **Git (`2.50.0`)** — Version control

---

## Project Directory Structure

```text
Compiler Project/
├── src/
│   ├── lexer/
│   │   ├── lexer.l              # Flex specification
│   │   ├── tokens.h             # Standalone token definitions (Phase 2)
│   │   └── lexer_main.c         # Standalone lexer driver
│   ├── parser/
│   │   ├── parser.y             # Bison grammar & AST actions
│   │   └── parser_main.c        # Standalone parser/AST driver
│   ├── ast/
│   │   ├── ast.h / ast.c        # AST node structs, printer, recursive free
│   │   └── ...
│   ├── symbol_table/
│   │   └── symbol_table.h / .c  # Scoped symbol table stack
│   ├── semantic/
│   │   └── semantic.h / .c      # Scope & strict type checker
│   ├── codegen/
│   │   └── codegen.h / .c       # Three Address Code (TAC) generator
│   └── main.c                   # Integrated compiler.exe driver
├── examples/
│   ├── basic.mini
│   └── sample_program.mini
├── tests/
│   ├── valid/                   # Valid .mini programs
│   ├── lexical_errors/          # Invalid character / comment tests
│   ├── syntax_errors/           # Missing ; / () / {} and bad stmt tests
│   ├── semantic_errors/         # Undeclared / redeclared / type error tests
│   ├── expected/                # Expected .out / .err / .tac outputs
│   └── run_*_tests.ps1          # Automated test runners
├── docs/
│   ├── architecture.md          # Architecture diagram & compliance audit
│   ├── grammar.md               # Formal CFG, precedence, error recovery
│   ├── semantics.md             # Scope & strict type rules
│   ├── tac.md                   # TAC instruction format
│   ├── project-report.md        # 14-chapter university project report
│   ├── presentation.md          # 14-slide defense presentation
│   └── viva-questions.md        # Viva Q&A guide
├── build/                       # Generated build artifacts (gitignored)
├── .gitignore
├── Makefile
├── build.bat
└── README.md
```

---

## Windows 11 Prerequisites & Build Instructions

Ensure `gcc`, `flex`, and `bison` (and optionally `mingw32-make`) are installed and accessible on your `PATH` (Note: `build.bat` automatically checks `C:\GnuWin32\bin` as a fallback if `bison` is not on `PATH`).

### Build & Run Tests
```powershell
# Using build.bat
.\build.bat          # Builds build\compiler.exe, build\lexer_test.exe, build\parser_test.exe
.\build.bat test     # Runs all 38 automated tests across 5 suites
.\build.bat clean    # Removes build\

# Or using mingw32-make
mingw32-make
mingw32-make test
mingw32-make clean
```

---

## Compilation & Execution Instructions

```powershell
.\build\compiler.exe --help
.\build\compiler.exe examples\basic.mini
.\build\compiler.exe -o build\out.tac examples\sample_program.mini
.\build\compiler.exe --tokens --ast --symbols --tac examples\basic.mini
```

### Sample Input (`examples/basic.mini`)
```c
int a;
int b;
int c;
a = 5;
b = 10;
c = a + b * 2;
print(c);
```

### Sample TAC Output
```text
a = 5
b = 10
t1 = b * 2
t2 = a + t1
c = t2
print c
```

### Error-Handling Examples
```text
Lexical Error [line 2, col 5]: Invalid identifier (cannot start with a digit) ('123abc')
Syntax Error [line 2, col 1]: syntax error near 'int'
Semantic Error at line 2: Variable 'b' is not declared.
```
Whenever any lexical, syntax, or semantic error occurs, `compiler.exe` prints diagnostics to `stderr`, suppresses TAC output, and exits with status `1`.

---

## Team Information
- **Project Type:** Individual University Compiler Construction Lab Project
- **Author:** CSE Undergraduate Student (Windows 11 Home)

---

## Web-Based Compiler IDE (`Frontend/` & `Backend/`)

In addition to the terminal CLI, the project includes a full-stack web IDE powered by **React + Vite + Tailwind CSS + Monaco Editor** and **Node.js + Express** executing the real C/Flex/Bison compiler binary.

### Local Web IDE Setup

1. **Ensure the C/Flex/Bison compiler is built:**
   ```powershell
   .\build.bat
   ```
2. **Start the Backend (`Backend/`):**
   ```powershell
   cd Backend
   copy .env.example .env
   npm install
   npm start
   ```
   Backend runs at `http://localhost:5000` (`GET /api/health`, `POST /api/compile`).
3. **Start the Frontend (`Frontend/`):**
   ```powershell
   cd Frontend
   copy .env.example .env
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

### Environment Variables

| Service | Variable | Example / Description |
| :--- | :--- | :--- |
| Backend | `PORT` | `5000` |
| Backend | `CORS_ORIGIN` | `http://localhost:5173` (or your Netlify URL) |
| Backend | `COMPILER_PATH` | Optional override path to compiler binary |
| Backend | `COMPILE_TIMEOUT_MS` | `5000` |
| Backend | `MAX_SOURCE_BYTES` | `65536` |
| Frontend | `VITE_API_BASE_URL` | `http://localhost:5000` (or your Render URL) |

### Deployment

- **Backend on Render (Docker):**
  1. Connect this repository to Render using `render.yaml` (or create a Web Service with **Runtime: Docker**, **Docker Context: `.`**, **Dockerfile Path: `Backend/Dockerfile`**).
  2. `Backend/Dockerfile` installs `gcc`, `flex`, and `bison` on Linux, compiles `src/` into `/app/bin/compiler`, and runs `node src/server.js`.
  3. Set `CORS_ORIGIN` in Render to your deployed Netlify URL.
- **Frontend on Netlify:**
  1. Connect this repository to Netlify with **Base directory: `Frontend`**, **Build command: `npm run build`**, **Publish directory: `dist`** (configured in `Frontend/netlify.toml`).
  2. Set `VITE_API_BASE_URL` in Netlify environment variables to your deployed Render backend URL.

