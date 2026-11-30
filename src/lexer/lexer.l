%{
/*
 * Lexical Analyzer for the Mini Programming Language
 * Target tool: Flex 2.5.4 + MinGW GCC on Windows 11
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef USE_BISON
#include "parser.tab.h"
#ifndef T_EOF
#define T_EOF 0
#endif
#else
#include "tokens.h"
YYSTYPE yylval;
#endif

int token_line = 1;
int token_col = 1;
int yycolumn = 1;
int lexical_error_count = 0;

static int comment_start_line = 1;

/* Portable string duplication helper */
static char *lex_strdup(const char *src) {
    size_t len = strlen(src);
    char *copy = (char *)malloc(len + 1);
    if (!copy) {
        fprintf(stderr, "Fatal Error: out of memory in lexer.\n");
        exit(EXIT_FAILURE);
    }
    memcpy(copy, src, len + 1);
    return copy;
}

static void report_lexical_error(int line, int col, const char *lexeme, const char *msg) {
    lexical_error_count++;
    fprintf(stderr, "Lexical Error [line %d, col %d]: %s ('%s')\n",
            line, col, msg, lexeme);
}

void lexer_reset_state(void) {
    yylineno = 1;
    yycolumn = 1;
    token_line = 1;
    token_col = 1;
    lexical_error_count = 0;
    comment_start_line = 1;
}

/* Update token start line/column and advance column counter on every match */
#ifdef USE_BISON
#define YY_USER_ACTION                                      \
    do {                                                    \
        int i;                                              \
        token_line = yylineno;                              \
        token_col = yycolumn;                               \
        yylloc.first_line = token_line;                     \
        yylloc.first_column = token_col;                    \
        for (i = 0; i < yyleng; i++) {                      \
            if (yytext[i] == '\n') {                        \
                yycolumn = 1;                               \
            } else if (yytext[i] != '\r') {                 \
                yycolumn++;                                 \
            }                                               \
        }                                                   \
        yylloc.last_line = yylineno;                        \
        yylloc.last_column = yycolumn;                      \
    } while (0);
#else
#define YY_USER_ACTION                                      \
    do {                                                    \
        int i;                                              \
        token_line = yylineno;                              \
        token_col = yycolumn;                               \
        for (i = 0; i < yyleng; i++) {                      \
            if (yytext[i] == '\n') {                        \
                yycolumn = 1;                               \
            } else if (yytext[i] != '\r') {                 \
                yycolumn++;                                 \
            }                                               \
        }                                                   \
    } while (0);
#endif
%}

%option noyywrap
%option yylineno

/* Exclusive start condition for block comments */
%x COMMENT

DIGIT       [0-9]
ALPHA       [A-Za-z_]
ALNUM       [A-Za-z0-9_]
ID          {ALPHA}{ALNUM}*
INT_LIT     {DIGIT}+
FLOAT_LIT   {DIGIT}+"."{DIGIT}+
WS          [ \t\r\n]+

%%

    /* ---------- Whitespace & Single-Line Comments (discarded) ---------- */
{WS}                    { /* Ignore spaces, tabs, CR, LF; yylineno tracks LF */ }
"//".*                  { /* Ignore single-line comment up to end of line */ }

    /* ---------- Block Comments (discarded, supports multi-line) ---------- */
"/*"                    { comment_start_line = token_line; BEGIN(COMMENT); }
<COMMENT>"*/"           { BEGIN(INITIAL); }
<COMMENT>[^*\n]+        { /* Consume comment body */ }
<COMMENT>"*"            { /* Consume lone '*' inside comment */ }
<COMMENT>\n             { /* Consume newline; yylineno increments automatically */ }
<COMMENT><<EOF>>        {
                            lexical_error_count++;
                            fprintf(stderr,
                                    "Lexical Error [line %d]: Unterminated block comment\n",
                                    comment_start_line);
                            BEGIN(INITIAL);
                            return T_EOF;
                        }

    /* ---------- Keywords (must precede general identifier rule) ---------- */
"int"                   { return T_INT; }
"float"                 { return T_FLOAT; }
"bool"                  { return T_BOOL; }
"if"                    { return T_IF; }
"else"                  { return T_ELSE; }
"while"                 { return T_WHILE; }
"print"                 { return T_PRINT; }
"true"                  { yylval.bval = 1; return T_TRUE; }
"false"                 { yylval.bval = 0; return T_FALSE; }

    /* ---------- Malformed Identifiers & Numeric Literals (longest match) ---------- */
{DIGIT}+("."{DIGIT}+)?{ALPHA}{ALNUM}* {
                            report_lexical_error(token_line, token_col, yytext,
                                                 "Invalid identifier (cannot start with a digit)");
                        }
{DIGIT}+"."{DIGIT}+("."{DIGIT}+)+ {
                            report_lexical_error(token_line, token_col, yytext,
                                                 "Malformed floating-point literal (multiple decimal points)");
                        }
{DIGIT}+"."             {
                            report_lexical_error(token_line, token_col, yytext,
                                                 "Malformed floating-point literal (missing fractional digits)");
                        }
"."{DIGIT}+             {
                            report_lexical_error(token_line, token_col, yytext,
                                                 "Malformed floating-point literal (missing integer part)");
                        }

    /* ---------- Identifiers & Literals ---------- */
{ID}                    { yylval.sval = lex_strdup(yytext); return T_ID; }
{FLOAT_LIT}             { yylval.fval = strtod(yytext, NULL); return T_FLOAT_LIT; }
{INT_LIT}               { yylval.ival = (int)strtol(yytext, NULL, 10); return T_INT_LIT; }

    /* ---------- Multi-character Operators (must precede single-char ops) ---------- */
"<="                    { return T_LE; }
">="                    { return T_GE; }
"=="                    { return T_EQ; }
"!="                    { return T_NE; }
"&&"                    { return T_AND; }
"||"                    { return T_OR; }

    /* ---------- Single-character Operators ---------- */
"="                     { return T_ASSIGN; }
"+"                     { return T_PLUS; }
"-"                     { return T_MINUS; }
"*"                     { return T_MUL; }
"/"                     { return T_DIV; }
"%"                     { return T_MOD; }
"<"                     { return T_LT; }
">"                     { return T_GT; }
"!"                     { return T_NOT; }

    /* ---------- Delimiters ---------- */
"{"                     { return T_LBRACE; }
"}"                     { return T_RBRACE; }
"("                     { return T_LPAREN; }
")"                     { return T_RPAREN; }
";"                     { return T_SEMICOLON; }

    /* ---------- Catch-all for Invalid Characters / Unsupported Symbols ---------- */
.                       {
                            report_lexical_error(token_line, token_col, yytext,
                                                 "Invalid character or unsupported symbol");
                        }

%%

const char *token_name(int token) {
    switch (token) {
        case T_EOF:       return "T_EOF";
        case T_INT:       return "T_INT";
        case T_FLOAT:     return "T_FLOAT";
        case T_BOOL:      return "T_BOOL";
        case T_IF:        return "T_IF";
        case T_ELSE:      return "T_ELSE";
        case T_WHILE:     return "T_WHILE";
        case T_PRINT:     return "T_PRINT";
        case T_TRUE:      return "T_TRUE";
        case T_FALSE:     return "T_FALSE";
        case T_ID:        return "T_ID";
        case T_INT_LIT:   return "T_INT_LIT";
        case T_FLOAT_LIT: return "T_FLOAT_LIT";
        case T_ASSIGN:    return "T_ASSIGN";
        case T_PLUS:      return "T_PLUS";
        case T_MINUS:     return "T_MINUS";
        case T_MUL:       return "T_MUL";
        case T_DIV:       return "T_DIV";
        case T_MOD:       return "T_MOD";
        case T_LT:        return "T_LT";
        case T_GT:        return "T_GT";
        case T_LE:        return "T_LE";
        case T_GE:        return "T_GE";
        case T_EQ:        return "T_EQ";
        case T_NE:        return "T_NE";
        case T_AND:       return "T_AND";
        case T_OR:        return "T_OR";
        case T_NOT:       return "T_NOT";
        case T_LBRACE:    return "T_LBRACE";
        case T_RBRACE:    return "T_RBRACE";
        case T_LPAREN:    return "T_LPAREN";
        case T_RPAREN:    return "T_RPAREN";
        case T_SEMICOLON: return "T_SEMICOLON";
        default:          return "UNKNOWN";
    }
}
