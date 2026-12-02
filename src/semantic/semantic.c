#include "semantic.h"
#include <stdarg.h>
#include <stdio.h>

typedef struct {
    SymbolTable *st;
    int error_count;
} SemanticContext;

static void semantic_error(SemanticContext *ctx, int line, const char *fmt, ...) {
    ctx->error_count++;
    fprintf(stderr, "Semantic Error at line %d: ", line);
    va_list args;
    va_start(args, fmt);
    vfprintf(stderr, fmt, args);
    va_end(args);
    fprintf(stderr, "\n");
}

static int is_numeric(DataType t) {
    return t == TYPE_INT || t == TYPE_FLOAT;
}

static DataType check_expr(SemanticContext *ctx, ASTNode *node);
static void check_stmt_list(SemanticContext *ctx, ASTNode *node);

static void check_scoped_branch(SemanticContext *ctx, ASTNode *branch) {
    if (!branch) {
        return;
    }
    if (branch->kind == AST_BLOCK) {
        /* AST_BLOCK manages its own scope */
        check_stmt_list(ctx, branch);
    } else {
        /* Single-statement if/while body also gets its own lexical scope */
        symtab_enter_scope(ctx->st);
        ASTNode *saved_next = branch->next;
        branch->next = NULL;
        check_stmt_list(ctx, branch);
        branch->next = saved_next;
        symtab_exit_scope(ctx->st);
    }
}

static DataType check_binop(SemanticContext *ctx, ASTNode *node) {
    OpKind op = node->data.binop.op;
    DataType lt = check_expr(ctx, node->data.binop.left);
    DataType rt = check_expr(ctx, node->data.binop.right);

    /* Suppress cascading errors if either side already failed */
    if (lt == TYPE_UNKNOWN || rt == TYPE_UNKNOWN) {
        node->eval_type = TYPE_UNKNOWN;
        return TYPE_UNKNOWN;
    }

    switch (op) {
        case OP_ADD:
        case OP_SUB:
        case OP_MUL:
        case OP_DIV:
            if (!is_numeric(lt) || !is_numeric(rt)) {
                semantic_error(ctx, node->line,
                               "Invalid operand types for arithmetic operator '%s': got %s and %s (expected numeric).",
                               opkind_name(op), datatype_name(lt), datatype_name(rt));
                node->eval_type = TYPE_UNKNOWN;
                return TYPE_UNKNOWN;
            }
            if (lt != rt) {
                semantic_error(ctx, node->line,
                               "Type mismatch for arithmetic operator '%s': cannot mix %s and %s without explicit conversion.",
                               opkind_name(op), datatype_name(lt), datatype_name(rt));
                node->eval_type = TYPE_UNKNOWN;
                return TYPE_UNKNOWN;
            }
            node->eval_type = lt;
            return lt;

        case OP_MOD:
            if (lt != TYPE_INT || rt != TYPE_INT) {
                semantic_error(ctx, node->line,
                               "Invalid operand types for modulo operator '%%': expected int and int, got %s and %s.",
                               datatype_name(lt), datatype_name(rt));
                node->eval_type = TYPE_UNKNOWN;
                return TYPE_UNKNOWN;
            }
            node->eval_type = TYPE_INT;
            return TYPE_INT;

        case OP_LT:
        case OP_GT:
        case OP_LE:
        case OP_GE:
            if (!is_numeric(lt) || !is_numeric(rt)) {
                semantic_error(ctx, node->line,
                               "Invalid operand types for relational operator '%s': expected numeric, got %s and %s.",
                               opkind_name(op), datatype_name(lt), datatype_name(rt));
                node->eval_type = TYPE_UNKNOWN;
                return TYPE_UNKNOWN;
            }
            if (lt != rt) {
                semantic_error(ctx, node->line,
                               "Type mismatch for relational operator '%s': cannot compare %s and %s.",
                               opkind_name(op), datatype_name(lt), datatype_name(rt));
                node->eval_type = TYPE_UNKNOWN;
                return TYPE_UNKNOWN;
            }
            node->eval_type = TYPE_BOOL;
            return TYPE_BOOL;

        case OP_EQ:
        case OP_NE:
            if (lt != rt) {
                semantic_error(ctx, node->line,
                               "Type mismatch for equality operator '%s': cannot compare %s and %s.",
                               opkind_name(op), datatype_name(lt), datatype_name(rt));
                node->eval_type = TYPE_UNKNOWN;
                return TYPE_UNKNOWN;
            }
            node->eval_type = TYPE_BOOL;
            return TYPE_BOOL;

        case OP_AND:
        case OP_OR:
            if (lt != TYPE_BOOL || rt != TYPE_BOOL) {
                semantic_error(ctx, node->line,
                               "Invalid operand types for logical operator '%s': expected bool and bool, got %s and %s.",
                               opkind_name(op), datatype_name(lt), datatype_name(rt));
                node->eval_type = TYPE_UNKNOWN;
                return TYPE_UNKNOWN;
            }
            node->eval_type = TYPE_BOOL;
            return TYPE_BOOL;

        default:
            node->eval_type = TYPE_UNKNOWN;
            return TYPE_UNKNOWN;
    }
}

static DataType check_unop(SemanticContext *ctx, ASTNode *node) {
    OpKind op = node->data.unop.op;
    DataType ot = check_expr(ctx, node->data.unop.operand);

    if (ot == TYPE_UNKNOWN) {
        node->eval_type = TYPE_UNKNOWN;
        return TYPE_UNKNOWN;
    }

    if (op == OP_NOT) {
        if (ot != TYPE_BOOL) {
            semantic_error(ctx, node->line,
                           "Invalid operand type for logical operator '!': expected bool, got %s.",
                           datatype_name(ot));
            node->eval_type = TYPE_UNKNOWN;
            return TYPE_UNKNOWN;
        }
        node->eval_type = TYPE_BOOL;
        return TYPE_BOOL;
    }

    if (op == OP_NEG) {
        if (!is_numeric(ot)) {
            semantic_error(ctx, node->line,
                           "Invalid operand type for unary '-': expected numeric (int or float), got %s.",
                           datatype_name(ot));
            node->eval_type = TYPE_UNKNOWN;
            return TYPE_UNKNOWN;
        }
        node->eval_type = ot;
        return ot;
    }

    node->eval_type = TYPE_UNKNOWN;
    return TYPE_UNKNOWN;
}

static DataType check_expr(SemanticContext *ctx, ASTNode *node) {
    if (!node) {
        return TYPE_UNKNOWN;
    }

    switch (node->kind) {
        case AST_INT_LIT:
            node->eval_type = TYPE_INT;
            return TYPE_INT;

        case AST_FLOAT_LIT:
            node->eval_type = TYPE_FLOAT;
            return TYPE_FLOAT;

        case AST_BOOL_LIT:
            node->eval_type = TYPE_BOOL;
            return TYPE_BOOL;

        case AST_ID: {
            Symbol *sym = symtab_lookup(ctx->st, node->data.id.name);
            if (!sym) {
                semantic_error(ctx, node->line,
                               "Variable '%s' is not declared.",
                               node->data.id.name);
                node->eval_type = TYPE_UNKNOWN;
                return TYPE_UNKNOWN;
            }
            node->data.id.sym = sym;
            node->eval_type = sym->type;
            return sym->type;
        }

        case AST_BINOP:
            return check_binop(ctx, node);

        case AST_UNOP:
            return check_unop(ctx, node);

        default:
            node->eval_type = TYPE_UNKNOWN;
            return TYPE_UNKNOWN;
    }
}

static void check_stmt_list(SemanticContext *ctx, ASTNode *node) {
    for (ASTNode *curr = node; curr != NULL; curr = curr->next) {
        switch (curr->kind) {
            case AST_PROGRAM:
                check_stmt_list(ctx, curr->data.program.stmts);
                break;

            case AST_BLOCK:
                symtab_enter_scope(ctx->st);
                check_stmt_list(ctx, curr->data.block.stmts);
                symtab_exit_scope(ctx->st);
                break;

            case AST_VAR_DECL: {
                const char *name = curr->data.var_decl.name;
                DataType decl_type = curr->data.var_decl.decl_type;

                /* Check initializer expression before inserting so self-reference (int x = x;) is caught */
                DataType init_type = TYPE_UNKNOWN;
                if (curr->data.var_decl.init) {
                    init_type = check_expr(ctx, curr->data.var_decl.init);
                }

                Symbol *existing = symtab_lookup_current(ctx->st, name);
                if (existing) {
                    semantic_error(ctx, curr->line,
                                   "Variable '%s' is already declared in this scope (previous declaration at line %d).",
                                   name, existing->decl_line);
                } else {
                    Symbol *inserted = symtab_insert(ctx->st, name, decl_type, curr->line);
                    curr->data.var_decl.sym = inserted;
                }

                if (curr->data.var_decl.init && init_type != TYPE_UNKNOWN && init_type != decl_type) {
                    semantic_error(ctx, curr->line,
                                   "Type mismatch: cannot initialize %s variable '%s' with %s expression.",
                                   datatype_name(decl_type), name, datatype_name(init_type));
                }
                break;
            }

            case AST_ASSIGN: {
                const char *name = curr->data.assign.name;
                DataType val_type = check_expr(ctx, curr->data.assign.value);
                Symbol *sym = symtab_lookup(ctx->st, name);
                if (!sym) {
                    semantic_error(ctx, curr->line,
                                   "Variable '%s' is not declared.",
                                   name);
                } else {
                    curr->data.assign.sym = sym;
                    if (val_type != TYPE_UNKNOWN && val_type != sym->type) {
                        semantic_error(ctx, curr->line,
                                       "Cannot assign %s expression to %s variable '%s'.",
                                       datatype_name(val_type), datatype_name(sym->type), name);
                    }
                }
                break;
            }

            case AST_IF: {
                DataType cond_type = check_expr(ctx, curr->data.if_stmt.cond);
                if (cond_type != TYPE_UNKNOWN && cond_type != TYPE_BOOL) {
                    semantic_error(ctx, curr->line,
                                   "Invalid condition in 'if' statement: expected bool, got %s.",
                                   datatype_name(cond_type));
                }
                check_scoped_branch(ctx, curr->data.if_stmt.then_branch);
                if (curr->data.if_stmt.else_branch) {
                    check_scoped_branch(ctx, curr->data.if_stmt.else_branch);
                }
                break;
            }

            case AST_WHILE: {
                DataType cond_type = check_expr(ctx, curr->data.while_stmt.cond);
                if (cond_type != TYPE_UNKNOWN && cond_type != TYPE_BOOL) {
                    semantic_error(ctx, curr->line,
                                   "Invalid condition in 'while' loop: expected bool, got %s.",
                                   datatype_name(cond_type));
                }
                check_scoped_branch(ctx, curr->data.while_stmt.body);
                break;
            }

            case AST_PRINT:
                check_expr(ctx, curr->data.print_stmt.expr);
                break;

            default:
                break;
        }
    }
}

int semantic_analyze(ASTNode *root, SymbolTable *st) {
    if (!root || !st) {
        return 0;
    }
    SemanticContext ctx;
    ctx.st = st;
    ctx.error_count = 0;
    check_stmt_list(&ctx, root);
    return ctx.error_count;
}
