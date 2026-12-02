# Symbol Table & Semantic Analysis Specification

## 1. Lexical Scoping & Shadowing Policy

- **Scope Stack:** The symbol table maintains a stack of `Scope` frames (`level 0` = top-level program, `level 1+` = nested `{ ... }` blocks, `if`/`else` branches, and `while` bodies).
- **Redeclaration:** Declaring two variables with the same identifier in the **same scope** is a semantic error.
- **Outer Scope Access:** An inner block can read and assign variables declared in any enclosing outer scope.
- **Shadowing:** Declaring an identifier in an inner scope that already exists in an outer scope **shadows** the outer variable for the duration of the inner scope (even with a different type). Once the inner scope exits, the outer variable is visible again.
- **Scope Lifetime:** Variables declared inside a block, `if`, or `while` are **not** accessible after that block exits.

---

## 2. Type-Checking Policy (Strict Typing)

To avoid hidden implicit coercions, all type checks are **strict**:

| Construct / Operator | Operand / Input Types | Result Type |
| :--- | :--- | :--- |
| Literals (`10`, `3.14`, `true`) | — | `int`, `float`, `bool` |
| Arithmetic (`+`, `-`, `*`, `/`) | `(int, int)` or `(float, float)` | Same as operands |
| Modulo (`%`) | `(int, int)` | `int` |
| Unary negation (`-x`) | `int` or `float` | Same as operand |
| Relational (`<`, `>`, `<=`, `>=`) | `(int, int)` or `(float, float)` | `bool` |
| Equality (`==`, `!=`) | `(T, T)` where `T` is `int`, `float`, or `bool` | `bool` |
| Logical binary (`&&`, `\|\|`) | `(bool, bool)` | `bool` |
| Logical NOT (`!x`) | `bool` | `bool` |
| Declaration / Assignment | RHS type must equal LHS variable type | — |
| `if (cond)` / `while (cond)` | `cond` must be `bool` | — |
| `print(expr)` | Any valid `int`, `float`, or `bool` | — |

---

## 3. Error Management & Cascading Suppression

- Every error reports `Semantic Error at line <L>: <message>`.
- When an expression fails type checking or references an undeclared variable, its `eval_type` is set to `TYPE_UNKNOWN`. Parent expressions propagate `TYPE_UNKNOWN` silently to prevent duplicate cascading errors.
- If `semantic_analyze()` returns `> 0` errors, `minic.exe` aborts with `EXIT_FAILURE` and does not proceed to code generation.
