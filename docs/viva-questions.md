# Viva Preparation Guide (Q&A)

## Part A: Core Compiler Concepts

### 1. What is a compiler?
A compiler is a program that translates source code written in a high-level programming language into an equivalent target representation (such as Three Address Code, bytecode, or machine code) while detecting and reporting lexical, syntactic, and semantic errors.

### 2. What is lexical analysis?
Lexical analysis is the first phase of a compiler. It reads the raw character stream from the source file, groups characters into meaningful lexemes, discards whitespace and comments, and produces a stream of tokens for the parser.

### 3. What is Flex?
Flex (Fast Lexical Analyzer Generator) is a tool that takes regular-expression rules in a `.l` file (`lexer.l`) and generates a C scanner (`lex.yy.c`) implementing `yylex()`.

### 4. What is Bison?
Bison is an LALR(1) parser generator that takes a Context-Free Grammar in a `.y` file (`parser.y`) and generates a C shift-reduce parser (`parser.tab.c` and `parser.tab.h`) implementing `yyparse()`.

### 5. What is a CFG (Context-Free Grammar)?
A Context-Free Grammar is a formal 4-tuple $(V, \Sigma, R, S)$ of non-terminals, terminals (tokens), production rules, and a start symbol that defines the valid syntactic structure of a language.

### 6. What is an AST (Abstract Syntax Tree)?
An AST is a hierarchical tree representation of the program's syntactic structure that omits punctuation like semicolons and parentheses while preserving operator precedence, nesting, and source line numbers.

### 7. What is a symbol table?
A symbol table is a data structure used by the compiler to record identifier metadata—such as name, data type, scope level, and declaration line—so declarations and usages can be resolved accurately.

### 8. What is semantic analysis?
Semantic analysis checks that a syntactically valid AST obeys the language's static rules, including variable declaration before use, no duplicate declarations in the same scope, and type compatibility.

### 9. What is scope?
Scope defines the region of a program where a declared identifier is visible and valid. In this compiler, top-level statements live in scope `level 0`, and each `{ ... }` block, `if`/`else` branch, and `while` body creates a nested child scope.

### 10. What is type checking?
Type checking verifies that operators, assignments, and control-flow conditions receive operands of compatible types. This project uses strict type checking with no silent implicit conversions.

### 11. What is intermediate code?
Intermediate code is a machine-independent representation between the front-end (AST) and a potential back-end, making analysis, optimization, and code generation modular.

### 12. What is Three Address Code (TAC)?
TAC is a linear sequence of simple instructions where each instruction has at most one operator and at most three operands (e.g., `t1 = b * 2`, `ifFalse t1 goto L1`).

### 13. What are temporary variables and labels?
- **Temporary variables (`t1`, `t2`, ...)** hold intermediate subexpression results when breaking nested expressions into 3-address steps.
- **Labels (`L1`, `L2`, ...)** mark instruction positions used as targets for conditional (`ifFalse ... goto L`) and unconditional (`goto L`) jumps in `if`, `if-else`, and `while`.

### 14. How does the compiler handle errors?
- **Lexical errors** report line, column, and invalid lexeme in `lexer.l`.
- **Syntax errors** report line, column, and offending token via `yyerror()`, recover at `;` using `error T_SEMICOLON`, and free discarded nodes via `%destructor`.
- **Semantic errors** report line and clear explanation while suppressing cascading `TYPE_UNKNOWN` errors.
- `main.c` aborts with `EXIT_FAILURE` and suppresses TAC whenever any error count is non-zero.

### 15. How do all compiler phases communicate?
`parser.y` generates `parser.tab.h`, which `lexer.l` includes to share token IDs and `YYSTYPE yylval`. `yyparse()` calls `yylex()` and builds `ASTNode *ast_root`. `main.c` passes `ast_root` to `semantic_analyze(ast_root, st)`, which populates `eval_type` and `Symbol *` bindings, and finally passes `ast_root` to `codegen_generate(ast_root, out)`.

---

## Part B: Implementation-Specific Questions

### 16. How did you resolve the dangling-else problem in `parser.y`?
Using `%nonassoc LOWER_THAN_ELSE` before `%nonassoc T_ELSE` and tagging the `if`-without-`else` rule with `%prec LOWER_THAN_ELSE`. This forces Bison to shift `T_ELSE` so `else` binds to the nearest unmatched `if` with **0 conflicts**.

### 17. How do you prevent shadowed variables from colliding in TAC?
In `symbol_table.c`, each `Symbol` stores a unique `tac_name` (`<name>_s<scope_id>`). In `codegen.c`, top-level variables (`scope_level == 0`) emit their clean name, while inner-block variables (`scope_level > 0`) emit `sym->tac_name`.

### 18. Why does `SymbolTable` archive symbols instead of freeing them on `symtab_exit_scope()`?
Popping a `Scope` removes it from the active lookup chain so out-of-scope access is caught, while archiving `Symbol` entries until `symtab_destroy()` keeps `ASTNode` `sym` pointers valid for `codegen_generate()` and `--symbols`.
