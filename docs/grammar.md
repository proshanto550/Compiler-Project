# Formal Grammar & Operator Precedence Specification

## 1. Context-Free Grammar (CFG)

```bnf
<program>     ::= <stmt_list>

<stmt_list>   ::= ε
                | <stmt_list> <stmt>

<stmt>        ::= <var_decl>
                | <assign_stmt>
                | <if_stmt>
                | <while_stmt>
                | <print_stmt>
                | <block>
                | error ";"

<block>       ::= "{" <stmt_list> "}"

<type_spec>   ::= "int" | "float" | "bool"

<var_decl>    ::= <type_spec> T_ID ";"
                | <type_spec> T_ID "=" <expr> ";"

<assign_stmt> ::= T_ID "=" <expr> ";"

<if_stmt>     ::= "if" "(" <expr> ")" <stmt>
                | "if" "(" <expr> ")" <stmt> "else" <stmt>

<while_stmt>  ::= "while" "(" <expr> ")" <stmt>

<print_stmt>  ::= "print" "(" <expr> ")" ";"

<expr>        ::= <expr> "||" <expr>
                | <expr> "&&" <expr>
                | <expr> "==" <expr> | <expr> "!=" <expr>
                | <expr> "<"  <expr> | <expr> ">"  <expr>
                | <expr> "<=" <expr> | <expr> ">=" <expr>
                | <expr> "+"  <expr> | <expr> "-"  <expr>
                | <expr> "*"  <expr> | <expr> "/"  <expr> | <expr> "%" <expr>
                | "!" <expr>
                | "-" <expr>
                | "(" <expr> ")"
                | T_INT_LIT
                | T_FLOAT_LIT
                | "true"
                | "false"
                | T_ID
```

---

## 2. Operator Precedence and Associativity

Listed from **lowest** to **highest** precedence:

| Level | Operators | Associativity | Category |
| :---: | :--- | :--- | :--- |
| 1 | `\|\|` | Left | Logical OR |
| 2 | `&&` | Left | Logical AND |
| 3 | `==` `!=` | Left | Equality |
| 4 | `<` `>` `<=` `>=` | Left | Relational |
| 5 | `+` `-` | Left | Additive |
| 6 | `*` `/` `%` | Left | Multiplicative |
| 7 | `!` `-` (unary) | Right | Unary prefix |
| 8 | `( expr )` | — | Parenthesized grouping |

---

## 3. Dangling-Else Resolution

In `if (c1) if (c2) s1 else s2`, the `else` could syntactically attach to either `if`.
Bison resolves this using precedence declarations:

```yacc
%nonassoc LOWER_THAN_ELSE
%nonassoc T_ELSE
```

The `if` rule without `else` is tagged with `%prec LOWER_THAN_ELSE`. When Bison sees `T_ELSE` as lookahead after the inner `stmt`, shifting `T_ELSE` has higher precedence than reducing `if (c2) s1`, so `else` always binds to the **nearest unmatched `if`**, yielding **0 shift/reduce and 0 reduce/reduce conflicts**.

---

## 4. Error Recovery Strategy

- `yyerror()` reports `Syntax Error [line <L>, col <C>]: ... near '<lexeme>'` and increments `syntax_error_count`.
- The rule `stmt : error T_SEMICOLON { yyerrok; $$ = NULL; }` discards tokens until the next `;`, clears the error state (`yyerrok`), and resumes parsing subsequent statements.
- `main` rejects compilation (`EXIT_FAILURE`) whenever `lexical_error_count > 0` or `syntax_error_count > 0`.
