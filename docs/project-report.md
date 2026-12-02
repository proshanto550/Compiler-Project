# Design and Implementation of a Mini Programming Language Compiler using Flex and Bison

**Project Report**

---

## 1. Introduction
This project implements a complete, terminal-based compiler front-end for an instructor-defined custom mini programming language (`.mini`) written in **C** using **Flex** and **GNU Bison** on Windows 11. Rather than compiling an existing language or emitting hardware-specific assembly, the compiler translates valid `.mini` source programs into linear **Three Address Code (TAC)** after full lexical, syntactic, and semantic validation.

---

## 2. Objectives
1. Build a Flex-based lexical analyzer that recognizes all language tokens, discards comments/whitespace, and reports line- and column-accurate lexical errors.
2. Design an unambiguous Bison context-free grammar supporting expressions, control flow, nested blocks, operator precedence, dangling-`else` resolution, and syntax error recovery.
3. Construct a modular Abstract Syntax Tree (AST) with visualization (`--ast`) and recursive memory cleanup.
4. Implement a lexically scoped Symbol Table and strict Semantic Analyzer to catch undeclared variables, redeclarations, scope violations, and type mismatches.
5. Generate readable Three Address Code (TAC) with unique temporaries (`t1`, `t2`, ...) and labels (`L1`, `L2`, ...), ensuring no TAC is emitted when compilation errors exist.

---

## 3. Language Specification
- **Data Types:** `int`, `float`, `bool`
- **Keywords:** `int`, `float`, `bool`, `if`, `else`, `while`, `print`, `true`, `false`
- **Identifiers:** `[A-Za-z_][A-Za-z0-9_]*`
- **Literals:** Integer (`10`, `250`, `0`), Floating-point (`3.14`, `0.5`, `10.0`), Boolean (`true`, `false`)
- **Operators:**
  - Arithmetic: `+`, `-`, `*`, `/`, `%`, unary `-`
  - Relational: `<`, `>`, `<=`, `>=`, `==`, `!=`
  - Logical: `&&`, `||`, `!`
  - Assignment: `=`
- **Delimiters:** `{`, `}`, `(`, `)`, `;`
- **Comments & Whitespace:** `// ...` single-line comments, `/* ... */` multi-line block comments, and `[ \t\r\n]+` whitespace are discarded.

---

## 4. Compiler Architecture
The compiler follows a classic modular front-end pipeline orchestrated by `src/main.c`:

```text
  Source (.mini)
        │
        ▼
  [1. Flex Lexer]      (src/lexer/lexer.l)
        │  tokens + yylval + yylloc
        ▼
  [2. Bison Parser]    (src/parser/parser.y)
        │  builds bottom-up
        ▼
  [3. AST]             (src/ast/ast.h, ast.c)
        │  traversed by
        ▼
  [4. Semantic Analyzer] ◄──► [5. Symbol Table]
   (src/semantic/*)            (src/symbol_table/*)
        │  validated AST (0 errors)
        ▼
  [6. TAC Generator]   (src/codegen/codegen.h, codegen.c)
        │
        ▼
  Three Address Code (stdout / -o <file>)
```

---

## 5. Lexer Design (`src/lexer/lexer.l`)
- **Token Definitions:** Keywords (`T_INT`..`T_FALSE`) precede `{ID}` (`T_ID`) so Flex's longest-match and rule-order rules never misclassify keywords as identifiers or identifier prefixes (`integer`) as keywords. Multi-character operators (`<=`, `>=`, `==`, `!=`, `&&`, `||`) precede single-character operators (`<`, `>`, `=`, `!`).
- **Comments & Line Tracking:** `%option yylineno` and `YY_USER_ACTION` maintain `token_line`, `token_col`, and `yylloc`. An exclusive start condition `%x COMMENT` consumes `/* ... */` blocks and reports `Unterminated block comment` on `<<EOF>>` with the opening line number.
- **Lexical Error Detection:** Explicit longest-match error rules catch digit-prefixed identifiers (`123abc`) and malformed floats (`3.14.15`, `10.`, `.5`), while `.` catches unsupported symbols (`@`, `$`, `#`, `?`, `~`, `&`, `|`).

---

## 6. Parser Design (`src/parser/parser.y`)

### 6.1 Context-Free Grammar (CFG)
```bnf
<program>     ::= <stmt_list>
<stmt_list>   ::= ε | <stmt_list> <stmt>
<stmt>        ::= <var_decl> | <assign_stmt> | <if_stmt> | <while_stmt>
                | <print_stmt> | <block> | error ";"
<block>       ::= "{" <stmt_list> "}"
<type_spec>   ::= "int" | "float" | "bool"
<var_decl>    ::= <type_spec> T_ID ";" | <type_spec> T_ID "=" <expr> ";"
<assign_stmt> ::= T_ID "=" <expr> ";"
<if_stmt>     ::= "if" "(" <expr> ")" <stmt>
                | "if" "(" <expr> ")" <stmt> "else" <stmt>
<while_stmt>  ::= "while" "(" <expr> ")" <stmt>
<print_stmt>  ::= "print" "(" <expr> ")" ";"
```

### 6.2 Operator Precedence & Associativity (Lowest to Highest)
| Level | Operators | Associativity |
| :---: | :--- | :--- |
| 1 | `\|\|` | Left |
| 2 | `&&` | Left |
| 3 | `==` `!=` | Left |
| 4 | `<` `>` `<=` `>=` | Left |
| 5 | `+` `-` | Left |
| 6 | `*` `/` `%` | Left |
| 7 | `!` `-` (unary) | Right |

### 6.3 Dangling-Else & Error Recovery
- `%nonassoc LOWER_THAN_ELSE` and `%nonassoc T_ELSE` resolve the `if`/`else` shift/reduce conflict so `else` always binds to the nearest unmatched `if`, yielding **0 shift/reduce and 0 reduce/reduce conflicts**.
- `stmt : error T_SEMICOLON { yyerrok; $$ = NULL; }` synchronizes on `;` after syntax errors, and `%destructor` frees discarded `T_ID` strings and `ASTNode *` subtrees.

---

## 7. Abstract Syntax Tree (`src/ast/ast.h`, `src/ast/ast.c`)
Every node uses a tagged union `ASTNode` containing `kind`, `line`, `eval_type`, `next`, and typed payloads (`ProgramNode`, `BlockNode`, `DeclarationNode`, `AssignNode`, `IfNode`, `WhileNode`, `PrintNode`, `BinaryOpNode`, `UnaryOpNode`, `IdentifierNode`, and literals). Parentheses and semicolons are omitted; hierarchy directly encodes precedence.

Example AST (`compiler.exe --ast` on `int a = 1 + 2 * 3;`):
```text
ProgramNode
  DeclarationNode(int a, line 1)
    Init:
      BinaryOpNode('+', line 1)
        IntLit(1)
        BinaryOpNode('*', line 1)
          IntLit(2)
          IntLit(3)
```
`ast_free()` recursively frees all child subtrees, sibling statements, and heap-allocated identifier strings.

---

## 8. Semantic Analysis (`src/semantic/semantic.h`, `src/semantic/semantic.c`)
The semantic analyzer performs a depth-first traversal over the AST with **strict type checking** (no silent implicit conversions):
- **Declarations & Assignments:** Rejects same-scope redeclaration; checks initializer/RHS type equals declared/lookup type.
- **Arithmetic (`+ - * /`):** Requires matching `int` or `float` operands; `%` requires `(int, int)`; unary `-` requires `int` or `float`.
- **Relational (`< > <= >=`):** Requires matching `int` or `float` operands; yields `bool`.
- **Equality (`== !=`):** Requires matching operand types (`int`, `float`, or `bool`); yields `bool`.
- **Logical (`&& || !`):** Requires `bool` operands; yields `bool`.
- **Conditions (`if`, `while`):** Requires `bool` condition expressions.
- **Cascading Suppression:** Failed subexpressions evaluate to `TYPE_UNKNOWN`, which propagates silently so one root error does not trigger duplicate parent errors.

---

## 9. Symbol Table (`src/symbol_table/symbol_table.h`, `src/symbol_table/symbol_table.c`)
- **Structure:** A stack of `Scope` frames (`level 0` = top-level, `level 1+` = blocks, `if`/`else` branches, `while` bodies).
- **Operations:** `symtab_create`, `symtab_destroy`, `symtab_enter_scope`, `symtab_exit_scope`, `symtab_insert`, `symtab_lookup_current`, `symtab_lookup`, `symtab_print`.
- **Shadowing & Lifetime:** Inner scopes may shadow outer variables (even with different types). Popped scopes are removed from the active lookup chain so block-local variables cannot be accessed outside their block, while `Symbol` entries remain in an archive list so `ASTNode` pointers stay valid through TAC generation.

---

## 10. Intermediate Code Generation (`src/codegen/codegen.h`, `src/codegen/codegen.c`)
`codegen_generate()` walks the validated AST using resetting `temp_counter` (`t1`, `t2`, ...) and `label_counter` (`L1`, `L2`, ...):
- Top-level variables emit clean names (`a`, `b`, `c`); inner-scope variables (`scope_level > 0`) emit `sym->tac_name` (`j_s1`) to prevent collisions.
- Example (`examples/basic.mini`):
  ```text
  a = 5
  b = 10
  t1 = b * 2
  t2 = a + t1
  c = t2
  print c
  ```
- `while` loop pattern: `L1:` → evaluate condition → `ifFalse t1 goto L2` → body → `goto L1` → `L2:`.

---

## 11. Challenges and Solutions
1. **Bison `PATH` on Windows 11:** `bison.exe` (`2.4.1`) and `m4.exe` were in `C:\GnuWin32\bin` outside `PATH`. Solved with a fallback check in `build.bat`.
2. **Flex `2.5.4` `-o` Flag Quirk:** `flex -o lex.yy.c` fails on Flex `2.5.4`. Solved by invoking `flex` inside `build/` without `-o`.
3. **MinGW `mingw32-make` Shell Detection:** Git's `sh.exe` on `PATH` broke `cmd`-style Makefile rules. Solved by setting `SHELL := cmd.exe` in `Makefile`.
4. **C99 `fileno` Warning in `lex.yy.c`:** Solved by compiling with `-std=gnu99` and isolating Flex unused-helper warnings.

---

## 12. Testing & Results
All automated tests were executed on Windows 11 via both `.\build.bat test` and `mingw32-make test`:

| Test Suite | Script | Cases | Passed | Failed |
| :--- | :--- | :---: | :---: | :---: |
| Lexer | `tests/run_lexer_tests.ps1` | 6 | 6 | 0 |
| Parser & AST | `tests/run_parser_tests.ps1` | 8 | 8 | 0 |
| Semantic | `tests/run_semantic_tests.ps1` | 9 | 9 | 0 |
| TAC | `tests/run_tac_tests.ps1` | 6 | 6 | 0 |
| Integration & Robustness | `tests/run_integration_tests.ps1` | 9 | 9 | 0 |
| **Total** | | **38** | **38** | **0** |

---

## 13. Conclusion
The custom mini-language compiler front-end successfully integrates Flex, Bison, a modular AST, a lexically scoped Symbol Table, a strict Semantic Analyzer, and a Three Address Code generator into a single Windows-native executable (`compiler.exe`) verified by 38 automated tests.

---

## 14. References
1. A. V. Aho, M. S. Lam, R. Sethi, and J. D. Ullman, *Compilers: Principles, Techniques, and Tools* (2nd ed.), Addison-Wesley.
2. J. Levine, *flex & bison*, O'Reilly Media.
3. GNU Bison Manual (Version 2.4.1) and Flex Manual (Version 2.5.4).
