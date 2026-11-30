%{
/*
 * Syntax Analyzer (Parser) for the Mini Programming Language
 * Target tool: GNU Bison 2.4.1 + Flex 2.5.4 + MinGW GCC on Windows 11
 */

#include <stdio.h>
#include <stdlib.h>
#include "ast.h"

int yylex(void);
void yyerror(const char *s);

extern int token_line;
extern int token_col;
extern char *yytext;

ASTNode *ast_root = NULL;
int syntax_error_count = 0;
%}

%locations

%union {
    int ival;
    double fval;
    int bval;
    char *sval;
    struct ASTNode *node;
    int dtype;
}

/* Keywords */
%token T_INT T_FLOAT T_BOOL
%token T_IF T_ELSE T_WHILE T_PRINT
%token <bval> T_TRUE T_FALSE

/* Identifiers & Literals */
%token <sval> T_ID
%token <ival> T_INT_LIT
%token <fval> T_FLOAT_LIT

/* Operators & Delimiters */
%token T_ASSIGN
%token T_PLUS T_MINUS T_MUL T_DIV T_MOD
%token T_LT T_GT T_LE T_GE T_EQ T_NE
%token T_AND T_OR T_NOT
%token T_LBRACE T_RBRACE T_LPAREN T_RPAREN T_SEMICOLON

/* Non-terminal types */
%type <node> program stmt_list stmt block
%type <node> var_decl assign_stmt if_stmt while_stmt print_stmt expr
%type <dtype> type_spec

/*
 * Operator Precedence & Associativity (lowest to highest)
 * Resolves expression ambiguity and dangling-else shift/reduce conflict.
 */
%nonassoc LOWER_THAN_ELSE
%nonassoc T_ELSE

%left T_OR
%left T_AND
%left T_EQ T_NE
%left T_LT T_GT T_LE T_GE
%left T_PLUS T_MINUS
%left T_MUL T_DIV T_MOD
%right T_NOT UMINUS

/* Free discarded heap values on syntax error recovery */
%destructor { free($$); } T_ID
%destructor { ast_free($$); } stmt_list stmt block var_decl assign_stmt if_stmt while_stmt print_stmt expr

%%

program
    : stmt_list
      {
          ast_root = ast_new_program($1, 1);
          $$ = ast_root;
      }
    ;

stmt_list
    : /* empty */
      {
          $$ = NULL;
      }
    | stmt_list stmt
      {
          $$ = ast_append($1, $2);
      }
    ;

stmt
    : var_decl
      {
          $$ = $1;
      }
    | assign_stmt
      {
          $$ = $1;
      }
    | if_stmt
      {
          $$ = $1;
      }
    | while_stmt
      {
          $$ = $1;
      }
    | print_stmt
      {
          $$ = $1;
      }
    | block
      {
          $$ = $1;
      }
    | error T_SEMICOLON
      {
          yyerrok;
          $$ = NULL;
      }
    ;

block
    : T_LBRACE stmt_list T_RBRACE
      {
          $$ = ast_new_block($2, @1.first_line);
      }
    ;

type_spec
    : T_INT   { $$ = TYPE_INT; }
    | T_FLOAT { $$ = TYPE_FLOAT; }
    | T_BOOL  { $$ = TYPE_BOOL; }
    ;

var_decl
    : type_spec T_ID T_SEMICOLON
      {
          $$ = ast_new_var_decl((DataType)$1, $2, NULL, @1.first_line);
      }
    | type_spec T_ID T_ASSIGN expr T_SEMICOLON
      {
          $$ = ast_new_var_decl((DataType)$1, $2, $4, @1.first_line);
      }
    ;

assign_stmt
    : T_ID T_ASSIGN expr T_SEMICOLON
      {
          $$ = ast_new_assign($1, $3, @1.first_line);
      }
    ;

if_stmt
    : T_IF T_LPAREN expr T_RPAREN stmt %prec LOWER_THAN_ELSE
      {
          $$ = ast_new_if($3, $5, NULL, @1.first_line);
      }
    | T_IF T_LPAREN expr T_RPAREN stmt T_ELSE stmt
      {
          $$ = ast_new_if($3, $5, $7, @1.first_line);
      }
    ;

while_stmt
    : T_WHILE T_LPAREN expr T_RPAREN stmt
      {
          $$ = ast_new_while($3, $5, @1.first_line);
      }
    ;

print_stmt
    : T_PRINT T_LPAREN expr T_RPAREN T_SEMICOLON
      {
          $$ = ast_new_print($3, @1.first_line);
      }
    ;

expr
    : expr T_OR expr
      {
          $$ = ast_new_binop(OP_OR, $1, $3, @2.first_line);
      }
    | expr T_AND expr
      {
          $$ = ast_new_binop(OP_AND, $1, $3, @2.first_line);
      }
    | expr T_EQ expr
      {
          $$ = ast_new_binop(OP_EQ, $1, $3, @2.first_line);
      }
    | expr T_NE expr
      {
          $$ = ast_new_binop(OP_NE, $1, $3, @2.first_line);
      }
    | expr T_LT expr
      {
          $$ = ast_new_binop(OP_LT, $1, $3, @2.first_line);
      }
    | expr T_GT expr
      {
          $$ = ast_new_binop(OP_GT, $1, $3, @2.first_line);
      }
    | expr T_LE expr
      {
          $$ = ast_new_binop(OP_LE, $1, $3, @2.first_line);
      }
    | expr T_GE expr
      {
          $$ = ast_new_binop(OP_GE, $1, $3, @2.first_line);
      }
    | expr T_PLUS expr
      {
          $$ = ast_new_binop(OP_ADD, $1, $3, @2.first_line);
      }
    | expr T_MINUS expr
      {
          $$ = ast_new_binop(OP_SUB, $1, $3, @2.first_line);
      }
    | expr T_MUL expr
      {
          $$ = ast_new_binop(OP_MUL, $1, $3, @2.first_line);
      }
    | expr T_DIV expr
      {
          $$ = ast_new_binop(OP_DIV, $1, $3, @2.first_line);
      }
    | expr T_MOD expr
      {
          $$ = ast_new_binop(OP_MOD, $1, $3, @2.first_line);
      }
    | T_NOT expr
      {
          $$ = ast_new_unop(OP_NOT, $2, @1.first_line);
      }
    | T_MINUS expr %prec UMINUS
      {
          $$ = ast_new_unop(OP_NEG, $2, @1.first_line);
      }
    | T_LPAREN expr T_RPAREN
      {
          $$ = $2;
      }
    | T_INT_LIT
      {
          $$ = ast_new_int_lit($1, @1.first_line);
      }
    | T_FLOAT_LIT
      {
          $$ = ast_new_float_lit($1, @1.first_line);
      }
    | T_TRUE
      {
          $$ = ast_new_bool_lit(1, @1.first_line);
      }
    | T_FALSE
      {
          $$ = ast_new_bool_lit(0, @1.first_line);
      }
    | T_ID
      {
          $$ = ast_new_id($1, @1.first_line);
      }
    ;

%%

void yyerror(const char *s) {
    syntax_error_count++;
    const char *near = (yytext && yytext[0] != '\0') ? yytext : "<EOF>";
    fprintf(stderr, "Syntax Error [line %d, col %d]: %s near '%s'\n",
            token_line, token_col, s, near);
}
