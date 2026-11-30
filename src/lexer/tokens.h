#ifndef TOKENS_H
#define TOKENS_H

#include <stdio.h>

/*
 * Standalone token definitions for Phase 2 (Lexical Analysis).
 * Values start at 258 so they never conflict with EOF (0) or ASCII chars.
 * In Phase 3, Bison's generated "parser.tab.h" will provide the exact same
 * token names and YYSTYPE union.
 */
typedef enum {
    T_EOF = 0,

    /* Keywords */
    T_INT = 258,
    T_FLOAT,
    T_BOOL,
    T_IF,
    T_ELSE,
    T_WHILE,
    T_PRINT,
    T_TRUE,
    T_FALSE,

    /* Identifiers & Literals */
    T_ID,
    T_INT_LIT,
    T_FLOAT_LIT,

    /* Assignment & Arithmetic Operators */
    T_ASSIGN,
    T_PLUS,
    T_MINUS,
    T_MUL,
    T_DIV,
    T_MOD,

    /* Relational Operators */
    T_LT,
    T_GT,
    T_LE,
    T_GE,
    T_EQ,
    T_NE,

    /* Logical Operators */
    T_AND,
    T_OR,
    T_NOT,

    /* Delimiters */
    T_LBRACE,
    T_RBRACE,
    T_LPAREN,
    T_RPAREN,
    T_SEMICOLON
} TokenType;

/* Semantic value union matching future Bison %union */
#ifndef YYSTYPE_IS_DECLARED
#define YYSTYPE_IS_DECLARED 1
typedef union YYSTYPE {
    int ival;
    double fval;
    int bval;
    char *sval;
} YYSTYPE;
#endif

extern YYSTYPE yylval;
extern int yylineno;
extern char *yytext;
extern FILE *yyin;

/* Tracked location & error state exported by lexer.l */
extern int token_line;
extern int token_col;
extern int lexical_error_count;

int yylex(void);
void lexer_reset_state(void);
const char *token_name(int token);

#endif /* TOKENS_H */
