#include "ast.h"
#include <stdio.h>
#include <stdlib.h>

static ASTNode *alloc_node(ASTNodeKind kind, int line) {
    ASTNode *node = (ASTNode *)calloc(1, sizeof(ASTNode));
    if (!node) {
        fprintf(stderr, "Fatal Error: out of memory allocating ASTNode.\n");
        exit(EXIT_FAILURE);
    }
    node->kind = kind;
    node->line = line;
    node->eval_type = TYPE_UNKNOWN;
    node->next = NULL;
    return node;
}

ASTNode *ast_append(ASTNode *list, ASTNode *item) {
    if (!item) {
        return list;
    }
    if (!list) {
        return item;
    }
    ASTNode *curr = list;
    while (curr->next) {
        curr = curr->next;
    }
    curr->next = item;
    return list;
}

ASTNode *ast_new_program(ASTNode *stmts, int line) {
    ASTNode *node = alloc_node(AST_PROGRAM, line);
    node->data.program.stmts = stmts;
    return node;
}

ASTNode *ast_new_block(ASTNode *stmts, int line) {
    ASTNode *node = alloc_node(AST_BLOCK, line);
    node->data.block.stmts = stmts;
    return node;
}

ASTNode *ast_new_var_decl(DataType type, char *name, ASTNode *init, int line) {
    ASTNode *node = alloc_node(AST_VAR_DECL, line);
    node->data.var_decl.decl_type = type;
    node->data.var_decl.name = name;
    node->data.var_decl.init = init;
    return node;
}

ASTNode *ast_new_assign(char *name, ASTNode *value, int line) {
    ASTNode *node = alloc_node(AST_ASSIGN, line);
    node->data.assign.name = name;
    node->data.assign.value = value;
    return node;
}

ASTNode *ast_new_if(ASTNode *cond, ASTNode *then_branch, ASTNode *else_branch, int line) {
    ASTNode *node = alloc_node(AST_IF, line);
    node->data.if_stmt.cond = cond;
    node->data.if_stmt.then_branch = then_branch;
    node->data.if_stmt.else_branch = else_branch;
    return node;
}

ASTNode *ast_new_while(ASTNode *cond, ASTNode *body, int line) {
    ASTNode *node = alloc_node(AST_WHILE, line);
    node->data.while_stmt.cond = cond;
    node->data.while_stmt.body = body;
    return node;
}

ASTNode *ast_new_print(ASTNode *expr, int line) {
    ASTNode *node = alloc_node(AST_PRINT, line);
    node->data.print_stmt.expr = expr;
    return node;
}

ASTNode *ast_new_binop(OpKind op, ASTNode *left, ASTNode *right, int line) {
    ASTNode *node = alloc_node(AST_BINOP, line);
    node->data.binop.op = op;
    node->data.binop.left = left;
    node->data.binop.right = right;
    return node;
}

ASTNode *ast_new_unop(OpKind op, ASTNode *operand, int line) {
    ASTNode *node = alloc_node(AST_UNOP, line);
    node->data.unop.op = op;
    node->data.unop.operand = operand;
    return node;
}

ASTNode *ast_new_int_lit(int value, int line) {
    ASTNode *node = alloc_node(AST_INT_LIT, line);
    node->data.int_lit.value = value;
    return node;
}

ASTNode *ast_new_float_lit(double value, int line) {
    ASTNode *node = alloc_node(AST_FLOAT_LIT, line);
    node->data.float_lit.value = value;
    return node;
}

ASTNode *ast_new_bool_lit(int value, int line) {
    ASTNode *node = alloc_node(AST_BOOL_LIT, line);
    node->data.bool_lit.value = value ? 1 : 0;
    return node;
}

ASTNode *ast_new_id(char *name, int line) {
    ASTNode *node = alloc_node(AST_ID, line);
    node->data.id.name = name;
    return node;
}

const char *datatype_name(DataType type) {
    switch (type) {
        case TYPE_INT:     return "int";
        case TYPE_FLOAT:   return "float";
        case TYPE_BOOL:    return "bool";
        case TYPE_VOID:    return "void";
        default:           return "unknown";
    }
}

const char *opkind_name(OpKind op) {
    switch (op) {
        case OP_ADD: return "+";
        case OP_SUB: return "-";
        case OP_MUL: return "*";
        case OP_DIV: return "/";
        case OP_MOD: return "%";
        case OP_LT:  return "<";
        case OP_GT:  return ">";
        case OP_LE:  return "<=";
        case OP_GE:  return ">=";
        case OP_EQ:  return "==";
        case OP_NE:  return "!=";
        case OP_AND: return "&&";
        case OP_OR:  return "||";
        case OP_NOT: return "!";
        case OP_NEG: return "-";
        default:     return "?";
    }
}

static void print_indent(int indent) {
    for (int i = 0; i < indent; i++) {
        printf("  ");
    }
}

void ast_print(const ASTNode *node, int indent) {
    while (node) {
        print_indent(indent);
        switch (node->kind) {
            case AST_PROGRAM:
                printf("ProgramNode\n");
                ast_print(node->data.program.stmts, indent + 1);
                break;

            case AST_BLOCK:
                printf("BlockNode (line %d)\n", node->line);
                ast_print(node->data.block.stmts, indent + 1);
                break;

            case AST_VAR_DECL:
                printf("DeclarationNode(%s %s, line %d)\n",
                       datatype_name(node->data.var_decl.decl_type),
                       node->data.var_decl.name,
                       node->line);
                if (node->data.var_decl.init) {
                    print_indent(indent + 1);
                    printf("Init:\n");
                    ast_print(node->data.var_decl.init, indent + 2);
                }
                break;

            case AST_ASSIGN:
                printf("AssignNode(%s, line %d)\n",
                       node->data.assign.name,
                       node->line);
                print_indent(indent + 1);
                printf("Value:\n");
                ast_print(node->data.assign.value, indent + 2);
                break;

            case AST_IF:
                printf("IfNode (line %d)\n", node->line);
                print_indent(indent + 1);
                printf("Cond:\n");
                ast_print(node->data.if_stmt.cond, indent + 2);
                print_indent(indent + 1);
                printf("Then:\n");
                ast_print(node->data.if_stmt.then_branch, indent + 2);
                if (node->data.if_stmt.else_branch) {
                    print_indent(indent + 1);
                    printf("Else:\n");
                    ast_print(node->data.if_stmt.else_branch, indent + 2);
                }
                break;

            case AST_WHILE:
                printf("WhileNode (line %d)\n", node->line);
                print_indent(indent + 1);
                printf("Cond:\n");
                ast_print(node->data.while_stmt.cond, indent + 2);
                print_indent(indent + 1);
                printf("Body:\n");
                ast_print(node->data.while_stmt.body, indent + 2);
                break;

            case AST_PRINT:
                printf("PrintNode (line %d)\n", node->line);
                ast_print(node->data.print_stmt.expr, indent + 1);
                break;

            case AST_BINOP:
                printf("BinaryOpNode('%s', line %d)\n",
                       opkind_name(node->data.binop.op),
                       node->line);
                ast_print(node->data.binop.left, indent + 1);
                ast_print(node->data.binop.right, indent + 1);
                break;

            case AST_UNOP:
                printf("UnaryOpNode('%s', line %d)\n",
                       opkind_name(node->data.unop.op),
                       node->line);
                ast_print(node->data.unop.operand, indent + 1);
                break;

            case AST_INT_LIT:
                printf("IntLit(%d)\n", node->data.int_lit.value);
                break;

            case AST_FLOAT_LIT:
                printf("FloatLit(%g)\n", node->data.float_lit.value);
                break;

            case AST_BOOL_LIT:
                printf("BoolLit(%s)\n", node->data.bool_lit.value ? "true" : "false");
                break;

            case AST_ID:
                printf("Id(%s)\n", node->data.id.name);
                break;
        }
        node = node->next;
    }
}

void ast_free(ASTNode *node) {
    while (node) {
        ASTNode *next = node->next;
        switch (node->kind) {
            case AST_PROGRAM:
                ast_free(node->data.program.stmts);
                break;
            case AST_BLOCK:
                ast_free(node->data.block.stmts);
                break;
            case AST_VAR_DECL:
                free(node->data.var_decl.name);
                ast_free(node->data.var_decl.init);
                break;
            case AST_ASSIGN:
                free(node->data.assign.name);
                ast_free(node->data.assign.value);
                break;
            case AST_IF:
                ast_free(node->data.if_stmt.cond);
                ast_free(node->data.if_stmt.then_branch);
                ast_free(node->data.if_stmt.else_branch);
                break;
            case AST_WHILE:
                ast_free(node->data.while_stmt.cond);
                ast_free(node->data.while_stmt.body);
                break;
            case AST_PRINT:
                ast_free(node->data.print_stmt.expr);
                break;
            case AST_BINOP:
                ast_free(node->data.binop.left);
                ast_free(node->data.binop.right);
                break;
            case AST_UNOP:
                ast_free(node->data.unop.operand);
                break;
            case AST_ID:
                free(node->data.id.name);
                break;
            case AST_INT_LIT:
            case AST_FLOAT_LIT:
            case AST_BOOL_LIT:
                break;
        }
        free(node);
        node = next;
    }
}
