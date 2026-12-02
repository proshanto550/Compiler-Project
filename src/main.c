#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "ast.h"
#include "symbol_table.h"
#include "semantic.h"
#include "codegen.h"

extern FILE *yyin;
extern int lexical_error_count;
extern int syntax_error_count;
extern ASTNode *ast_root;

int yyparse(void);
void lexer_reset_state(void);

static void print_usage(const char *prog) {
    fprintf(stderr, "Usage: %s [--ast] [--sym] [--no-tac] [-o <out.tac>] [source_file.mini]\n", prog);
}

int main(int argc, char *argv[]) {
    const char *input_path = NULL;
    const char *output_path = NULL;
    int print_ast = 0;
    int print_sym = 0;
    int emit_tac = 1;

    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--ast") == 0) {
            print_ast = 1;
        } else if (strcmp(argv[i], "--sym") == 0) {
            print_sym = 1;
        } else if (strcmp(argv[i], "--no-tac") == 0) {
            emit_tac = 0;
        } else if (strcmp(argv[i], "-o") == 0) {
            if (i + 1 >= argc) {
                print_usage(argv[0]);
                return EXIT_FAILURE;
            }
            output_path = argv[++i];
        } else if (!input_path) {
            input_path = argv[i];
        } else {
            print_usage(argv[0]);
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
        fprintf(stderr, "Compilation failed (%d lexical error(s), %d syntax error(s)).\n",
                lexical_error_count, syntax_error_count);
        ast_free(ast_root);
        ast_root = NULL;
        return EXIT_FAILURE;
    }

    SymbolTable *st = symtab_create();
    int semantic_errors = semantic_analyze(ast_root, st);

    if (semantic_errors > 0) {
        fprintf(stderr, "Compilation failed (%d semantic error(s)).\n", semantic_errors);
        symtab_destroy(st);
        ast_free(ast_root);
        ast_root = NULL;
        return EXIT_FAILURE;
    }

    if (print_ast) {
        ast_print(ast_root, 0);
    }
    if (print_sym) {
        symtab_print(st);
    }

    if (emit_tac) {
        FILE *out = stdout;
        if (output_path) {
            out = fopen(output_path, "wb");
            if (!out) {
                fprintf(stderr, "Error: Could not open output file '%s'.\n", output_path);
                symtab_destroy(st);
                ast_free(ast_root);
                ast_root = NULL;
                return EXIT_FAILURE;
            }
        }
        codegen_generate(ast_root, out);
        if (output_path) {
            fclose(out);
        }
    }

    symtab_destroy(st);
    ast_free(ast_root);
    ast_root = NULL;
    return EXIT_SUCCESS;
}
