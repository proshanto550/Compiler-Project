# Three Address Code (TAC) Intermediate Representation

## 1. Temporaries & Labels

- **Temporaries (`t1`, `t2`, ...):** Generated sequentially by `new_temp()` for every intermediate unary or binary expression result. Counters reset to `0` at the start of each `codegen_generate()` call.
- **Labels (`L1`, `L2`, ...):** Generated sequentially by `new_label()` for control-flow branch targets (`if`, `if-else`, `while`). Counters reset to `0` per compilation.
- **Scoped Variables:** Top-level (`scope_level == 0`) variables use their source identifier (`a`, `b`, `c`). Variables declared in inner blocks (`scope_level > 0`) use their unique `tac_name` (`j_s1`) so shadowed identifiers never collide in flat TAC.

---

## 2. Instruction Forms

| Construct | Generated TAC Pattern |
| :--- | :--- |
| Assignment | `x = y` or `x = t1` |
| Binary expression | `t1 = a op b` (`+ - * / % < > <= >= == != && \|\|`) |
| Unary expression | `t1 = !a` or `t1 = -a` |
| Print statement | `print x` |
| `if (cond) S` | `<cond -> t1>` / `ifFalse t1 goto L1` / `<S>` / `L1:` |
| `if (cond) S1 else S2` | `<cond -> t1>` / `ifFalse t1 goto L1` / `<S1>` / `goto L2` / `L1:` / `<S2>` / `L2:` |
| `while (cond) S` | `L1:` / `<cond -> t1>` / `ifFalse t1 goto L2` / `<S>` / `goto L1` / `L2:` |
