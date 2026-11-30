#include <stdio.h>
#include <stdlib.h>
#include "tokens.h"

/*
 * Standalone driver for Phase 2 lexical verification.
 * Reads from a file path passed via argv[1], or from stdin if omitted.
 * Prints each recognized token with line/column, lexeme, and semantic value.
 */
int main(int argc, char *argv[]) {
    FILE *input = stdin;

    if (argc > 2) {
        fprintf(stderr, "Usage: %s [source_file.mini]\n", argv[0]);
        return EXIT_FAILURE;
    }

    if (argc == 2) {
        input = fopen(argv[1], "rb");
        if (!input) {
            fprintf(stderr, "Error: Could not open input file '%s'.\n", argv[1]);
            return EXIT_FAILURE;
        }
    }

    yyin = input;
    lexer_reset_state();

    int tok;
    while ((tok = yylex()) != T_EOF) {
        switch (tok) {
            case T_ID:
                printf("LINE %-3d COL %-3d %-12s lexeme=\"%s\" value=%s\n",
                       token_line, token_col, token_name(tok), yytext, yylval.sval);
                free(yylval.sval);
                yylval.sval = NULL;
                break;

            case T_INT_LIT:
                printf("LINE %-3d COL %-3d %-12s lexeme=\"%s\" value=%d\n",
                       token_line, token_col, token_name(tok), yytext, yylval.ival);
                break;

            case T_FLOAT_LIT:
                printf("LINE %-3d COL %-3d %-12s lexeme=\"%s\" value=%g\n",
                       token_line, token_col, token_name(tok), yytext, yylval.fval);
                break;

            case T_TRUE:
            case T_FALSE:
                printf("LINE %-3d COL %-3d %-12s lexeme=\"%s\" value=%s\n",
                       token_line, token_col, token_name(tok), yytext,
                       yylval.bval ? "true" : "false");
                break;

            default:
                printf("LINE %-3d COL %-3d %-12s lexeme=\"%s\"\n",
                       token_line, token_col, token_name(tok), yytext);
                break;
        }
    }

    if (argc == 2) {
        fclose(input);
    }

    if (lexical_error_count > 0) {
        fprintf(stderr, "Lexical analysis completed with %d error(s).\n",
                lexical_error_count);
        return EXIT_FAILURE;
    }

    return EXIT_SUCCESS;
}
