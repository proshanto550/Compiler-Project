# Compiler Architecture & Final Requirement Audit

## 1. Pipeline & Data Flow

```text
  [.mini source / stdin]
            │
            ▼
  ┌───────────────────┐   tokens + yylval + token_line/col + yylloc
  │  Flex Lexer       │──────────────────────────────────────────────► (Lexical errors)
  │  (lexer.l)        │
  └───────────────────┘
            │ token stream via yylex()
            ▼
  ┌───────────────────┐   bottom-up semantic actions + %locations
  │  Bison Parser     │──────────────────────────────────────────────► (Syntax errors)
  │  (parser.y)       │
  └───────────────────┘
            │ constructs ASTNode *ast_root
            ▼
  ┌───────────────────┐
  │  AST              │  ProgramNode, BlockNode, DeclarationNode,
  │  (ast.h / ast.c)  │  AssignNode, IfNode, WhileNode, PrintNode,
  └───────────────────┘  BinaryOpNode, UnaryOpNode, Literals, Id
            │ traversed by
            ▼
  ┌───────────────────────────┐   enter/exit/insert/lookup   ┌───────────────────┐
  │  Semantic Analyzer        │◄────────────────────────────►│  Symbol Table     │
  │  (semantic.h / .c)        │                              │  (symbol_table.*) │
  └───────────────────────────┘                              └───────────────────┘
            │ validated & annotated AST (eval_type + Symbol *sym)
            │ (aborts if lexical + syntax + semantic errors > 0)
            ▼
  ┌───────────────────┐
  │  TAC Generator    │  new_temp() -> t1..tn, new_label() -> L1..Ln
  │  (codegen.h / .c) │
  └───────────────────┘
            │
            ▼
  [Three Address Code (stdout or -o <file>)]
```

---

## 2. Final Project Requirement Compliance Audit

| Requirement | Implementation Location | Verification Method | Status |
| :--- | :--- | :--- | :--- |
| Custom mini language only (no C/C++/Java, no machine code) | `src/lexer/lexer.l`, `src/parser/parser.y`, `src/codegen/codegen.c` | Automated & manual runs | **Complete** |
| Data types (`int`, `float`, `bool`) & keywords (`if`, `else`, `while`, `print`, `true`, `false`) | `src/lexer/lexer.l`, `src/parser/parser.y` | `run_lexer_tests.ps1`, `run_parser_tests.ps1` | **Complete** |
| Operators (`+ - * / %`, `< > <= >= == !=`, `&& \|\| !`) & delimiters (`{ } ( ) ;`) | `src/lexer/lexer.l`, `src/parser/parser.y` | `lex_literals_ops.mini`, `tac_rel_logical.mini` | **Complete** |
| Comment stripping (`//`, `/* */`) & line tracking | `src/lexer/lexer.l` (`%x COMMENT`, `yylineno`) | `lex_comments_whitespace.mini`, `lex_unterminated_comment.mini` | **Complete** |
| Unambiguous Bison grammar, precedence, dangling-`else` | `src/parser/parser.y` (`0` conflicts) | `bison -d -v`, `parse_dangling_else.mini` | **Complete** |
| Syntax error detection & `error ;` recovery | `src/parser/parser.y` (`yyerror`, `yyerrok`) | `tests/syntax_errors/*.mini` | **Complete** |
| Modular AST with visualization & recursive cleanup | `src/ast/ast.h`, `src/ast/ast.c` | `ast_structure.mini`, `--ast` | **Complete** |
| Scoped Symbol Table & shadowing support | `src/symbol_table/symbol_table.h`, `.c` | `sem_nested_scope.mini`, `sem_scope_violation.mini` | **Complete** |
| Semantic Analyzer (undeclared, redecl, scope, types, conditions) | `src/semantic/semantic.h`, `.c` | `tests/run_semantic_tests.ps1` (9/9) | **Complete** |
| Three Address Code (TAC) generation | `src/codegen/codegen.h`, `src/codegen/codegen.c` | `tests/run_tac_tests.ps1` (6/6) | **Complete** |
| Single integrated executable (`compiler.exe`) + CLI flags | `src/main.c` | `tests/run_integration_tests.ps1` (9/9) | **Complete** |
| Windows 11 `Makefile` & `build.bat` | `Makefile`, `build.bat` | `.\build.bat test` & `mingw32-make test` (38/38) | **Complete** |

### Honest Notes / Known Limitations
1. `--tokens` in `compiler.exe` requires a file path argument (`compiler.exe --tokens file.mini`) because `stdin` cannot be portably rewound before `yyparse()`. Standalone `lexer_test.exe` supports piped `stdin` directly.
2. `build.bat` includes a fallback check for `C:\GnuWin32\bin\bison.exe` when `bison` is not already on `PATH`; `Makefile` uses plain tool names (`flex`, `bison`, `gcc`).
