#ifndef AST_H
#define AST_H

/* Forward declaration for Semantic Analysis / Codegen symbol binding */
struct Symbol;

typedef enum {
    TYPE_UNKNOWN = 0,
    TYPE_INT,
    TYPE_FLOAT,
    TYPE_BOOL,
    TYPE_VOID
} DataType;

typedef enum {
    OP_ADD = 0,
    OP_SUB,
    OP_MUL,
    OP_DIV,
    OP_MOD,
    OP_LT,
    OP_GT,
    OP_LE,
    OP_GE,
    OP_EQ,
    OP_NE,
    OP_AND,
    OP_OR,
    OP_NOT,
    OP_NEG
} OpKind;

typedef enum {
    AST_PROGRAM = 0,
    AST_BLOCK,
    AST_VAR_DECL,
    AST_ASSIGN,
    AST_IF,
    AST_WHILE,
    AST_PRINT,
    AST_BINOP,
    AST_UNOP,
    AST_INT_LIT,
    AST_FLOAT_LIT,
    AST_BOOL_LIT,
    AST_ID
} ASTNodeKind;

struct ASTNode;

typedef struct {
    struct ASTNode *stmts;
} ProgramNode;

typedef struct {
    struct ASTNode *stmts;
} BlockNode;

typedef struct {
    DataType decl_type;
    char *name;
    struct ASTNode *init; /* NULL if uninitialized */
    struct Symbol *sym;   /* Bound during semantic analysis */
} DeclarationNode;

typedef struct {
    char *name;
    struct ASTNode *value;
    struct Symbol *sym;   /* Bound during semantic analysis */
} AssignNode;

typedef struct {
    struct ASTNode *cond;
    struct ASTNode *then_branch;
    struct ASTNode *else_branch; /* NULL if no else */
} IfNode;

typedef struct {
    struct ASTNode *cond;
    struct ASTNode *body;
} WhileNode;

typedef struct {
    struct ASTNode *expr;
} PrintNode;

typedef struct {
    OpKind op;
    struct ASTNode *left;
    struct ASTNode *right;
} BinaryOpNode;

typedef struct {
    OpKind op;
    struct ASTNode *operand;
} UnaryOpNode;

typedef struct {
    char *name;
    struct Symbol *sym;   /* Bound during semantic analysis */
} IdentifierNode;

typedef struct ASTNode {
    ASTNodeKind kind;
    int line;
    DataType eval_type;      /* Populated during semantic analysis */
    struct ASTNode *next;    /* Sibling link for statement lists */

    union {
        ProgramNode program;
        BlockNode block;
        DeclarationNode var_decl;
        AssignNode assign;
        IfNode if_stmt;
        WhileNode while_stmt;
        PrintNode print_stmt;
        BinaryOpNode binop;
        UnaryOpNode unop;
        struct { int value; } int_lit;
        struct { double value; } float_lit;
        struct { int value; } bool_lit;
        IdentifierNode id;
    } data;
} ASTNode;

/* Statement list helper */
ASTNode *ast_append(ASTNode *list, ASTNode *item);

/* Node constructors */
ASTNode *ast_new_program(ASTNode *stmts, int line);
ASTNode *ast_new_block(ASTNode *stmts, int line);
ASTNode *ast_new_var_decl(DataType type, char *name, ASTNode *init, int line);
ASTNode *ast_new_assign(char *name, ASTNode *value, int line);
ASTNode *ast_new_if(ASTNode *cond, ASTNode *then_branch, ASTNode *else_branch, int line);
ASTNode *ast_new_while(ASTNode *cond, ASTNode *body, int line);
ASTNode *ast_new_print(ASTNode *expr, int line);
ASTNode *ast_new_binop(OpKind op, ASTNode *left, ASTNode *right, int line);
ASTNode *ast_new_unop(OpKind op, ASTNode *operand, int line);
ASTNode *ast_new_int_lit(int value, int line);
ASTNode *ast_new_float_lit(double value, int line);
ASTNode *ast_new_bool_lit(int value, int line);
ASTNode *ast_new_id(char *name, int line);

/* Printing, cleanup, and string helpers */
void ast_print(const ASTNode *node, int indent);
void ast_free(ASTNode *node);
const char *datatype_name(DataType type);
const char *opkind_name(OpKind op);

#endif /* AST_H */
