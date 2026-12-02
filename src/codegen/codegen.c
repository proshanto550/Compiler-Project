#include "codegen.h"
#include "symbol_table.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    FILE *out;
    int temp_counter;
    int label_counter;
} CodegenContext;

static char *cg_strdup(const char *src) {
    size_t len = strlen(src);
    char *copy = (char *)malloc(len + 1);
    if (!copy) {
        fprintf(stderr, "Fatal Error: out of memory in code generator.\n");
        exit(EXIT_FAILURE);
    }
    memcpy(copy, src, len + 1);
    return copy;
}

static char *new_temp(CodegenContext *ctx) {
    char buf[32];
    snprintf(buf, sizeof(buf), "t%d", ++ctx->temp_counter);
    return cg_strdup(buf);
}

static char *new_label(CodegenContext *ctx) {
    char buf[32];
    snprintf(buf, sizeof(buf), "L%d", ++ctx->label_counter);
    return cg_strdup(buf);
}

static const char *resolve_var_name(const Symbol *sym, const char *fallback) {
    if (!sym) {
        return fallback;
    }
    /* Keep top-level names clean (e.g., 'a'); mangle inner/shadowed names */
    if (sym->scope_level == 0) {
        return sym->name;
    }
    return sym->tac_name;
}

static char *gen_expr(CodegenContext *ctx, const ASTNode *node);
static void gen_stmt_list(CodegenContext *ctx, const ASTNode *node);

static char *gen_expr(CodegenContext *ctx, const ASTNode *node) {
    if (!node) {
        return cg_strdup("");
    }

    char buf[64];
    switch (node->kind) {
        case AST_INT_LIT:
            snprintf(buf, sizeof(buf), "%d", node->data.int_lit.value);
            return cg_strdup(buf);

        case AST_FLOAT_LIT:
            snprintf(buf, sizeof(buf), "%g", node->data.float_lit.value);
            return cg_strdup(buf);

        case AST_BOOL_LIT:
            return cg_strdup(node->data.bool_lit.value ? "true" : "false");

        case AST_ID:
            return cg_strdup(resolve_var_name(node->data.id.sym, node->data.id.name));

        case AST_UNOP: {
            char *operand = gen_expr(ctx, node->data.unop.operand);
            char *temp = new_temp(ctx);
            fprintf(ctx->out, "%s = %s%s\n",
                    temp, opkind_name(node->data.unop.op), operand);
            free(operand);
            return temp;
        }

        case AST_BINOP: {
            char *left = gen_expr(ctx, node->data.binop.left);
            char *right = gen_expr(ctx, node->data.binop.right);
            char *temp = new_temp(ctx);
            fprintf(ctx->out, "%s = %s %s %s\n",
                    temp, left, opkind_name(node->data.binop.op), right);
            free(left);
            free(right);
            return temp;
        }

        default:
            return cg_strdup("");
    }
}

static void gen_single_stmt(CodegenContext *ctx, const ASTNode *stmt) {
    if (!stmt) {
        return;
    }

    switch (stmt->kind) {
        case AST_PROGRAM:
            gen_stmt_list(ctx, stmt->data.program.stmts);
            break;

        case AST_BLOCK:
            gen_stmt_list(ctx, stmt->data.block.stmts);
            break;

        case AST_VAR_DECL:
            if (stmt->data.var_decl.init) {
                char *rhs = gen_expr(ctx, stmt->data.var_decl.init);
                const char *lhs = resolve_var_name(stmt->data.var_decl.sym,
                                                   stmt->data.var_decl.name);
                fprintf(ctx->out, "%s = %s\n", lhs, rhs);
                free(rhs);
            }
            break;

        case AST_ASSIGN: {
            char *rhs = gen_expr(ctx, stmt->data.assign.value);
            const char *lhs = resolve_var_name(stmt->data.assign.sym,
                                               stmt->data.assign.name);
            fprintf(ctx->out, "%s = %s\n", lhs, rhs);
            free(rhs);
            break;
        }

        case AST_PRINT: {
            char *val = gen_expr(ctx, stmt->data.print_stmt.expr);
            fprintf(ctx->out, "print %s\n", val);
            free(val);
            break;
        }

        case AST_IF: {
            char *cond = gen_expr(ctx, stmt->data.if_stmt.cond);
            if (stmt->data.if_stmt.else_branch) {
                char *l_else = new_label(ctx);
                char *l_end = new_label(ctx);
                fprintf(ctx->out, "ifFalse %s goto %s\n", cond, l_else);
                gen_single_stmt(ctx, stmt->data.if_stmt.then_branch);
                fprintf(ctx->out, "goto %s\n", l_end);
                fprintf(ctx->out, "%s:\n", l_else);
                gen_single_stmt(ctx, stmt->data.if_stmt.else_branch);
                fprintf(ctx->out, "%s:\n", l_end);
                free(l_else);
                free(l_end);
            } else {
                char *l_end = new_label(ctx);
                fprintf(ctx->out, "ifFalse %s goto %s\n", cond, l_end);
                gen_single_stmt(ctx, stmt->data.if_stmt.then_branch);
                fprintf(ctx->out, "%s:\n", l_end);
                free(l_end);
            }
            free(cond);
            break;
        }

        case AST_WHILE: {
            char *l_start = new_label(ctx);
            char *l_end = new_label(ctx);
            fprintf(ctx->out, "%s:\n", l_start);
            char *cond = gen_expr(ctx, stmt->data.while_stmt.cond);
            fprintf(ctx->out, "ifFalse %s goto %s\n", cond, l_end);
            gen_single_stmt(ctx, stmt->data.while_stmt.body);
            fprintf(ctx->out, "goto %s\n", l_start);
            fprintf(ctx->out, "%s:\n", l_end);
            free(cond);
            free(l_start);
            free(l_end);
            break;
        }

        default:
            break;
    }
}

static void gen_stmt_list(CodegenContext *ctx, const ASTNode *node) {
    for (const ASTNode *curr = node; curr != NULL; curr = curr->next) {
        gen_single_stmt(ctx, curr);
    }
}

void codegen_generate(const ASTNode *root, FILE *out) {
    if (!root || !out) {
        return;
    }
    CodegenContext ctx;
    ctx.out = out;
    ctx.temp_counter = 0;
    ctx.label_counter = 0;
    gen_single_stmt(&ctx, root);
}
