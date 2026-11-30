#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "ast.h"

extern FILE *yyin;
extern int lexical_error_count;
extern int syntax_error_count;
extern ASTNode *ast_root;

int yyparse(void);
void lexer_reset_state(void);

int main(int argc, char *argv[]) {
    const char *input_path = NULL;
    int print_ast = 0;

    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--ast") == 0) {
            print_ast = 1;
        } else if (!input_path) {
            input_path = argv[i];
        } else {
            fprintf(stderr, "Usage: %s [--ast] [source_file.mini]\n", argv[0]);
            return EXIT_FAILURE;
        }
    }

    FILE *input = stdin;
    if (input_path) {
        input = fopen(input_path, "rb");
        if (!input) {
            fprintf(stderr, "Error: Could not open input file '%s'.\n", input_path);
            return EXIT_FAILURE;
        }
    }

    yyin = input;
    lexer_reset_state();
    ast_root = NULL;
    syntax_error_count = 0;

    int parse_status = yyparse();

    if (input_path) {
        fclose(input);
    }

    if (parse_status != 0 || lexical_error_count > 0 || syntax_error_count > 0) {
        fprintf(stderr, "Parsing failed (%d lexical error(s), %d syntax error(s)).\n",
                lexical_error_count, syntax_error_count);
        ast_free(ast_root);
        ast_root = NULL;
        return EXIT_FAILURE;
    }

    if (print_ast) {
        ast_print(ast_root, 0);
    } else {
        printf("Syntax analysis succeeded.\n");
    }

    ast_free(ast_root);
    ast_root = NULL;
    return EXIT_SUCCESS;
}
