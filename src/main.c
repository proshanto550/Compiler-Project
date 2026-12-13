#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "ast.h"
#include "symbol_table.h"
#include "semantic.h"
#include "codegen.h"

/* Token helpers exported by lexer.l */
extern FILE *yyin;
extern int yyleng;
extern char *yytext;
extern int token_line;
extern int token_col;
extern int lexical_error_count;
extern int syntax_error_count;
extern ASTNode *ast_root;

int yylex(void);
int yyparse(void);
void yyrestart(FILE *input_file);
void lexer_reset_state(void);
const char *token_name(int token);

/* YYSTYPE is declared in parser.tab.h */
#include "parser.tab.h"

static void print_help(const char *prog) {
    printf("Mini Language Compiler (Flex + Bison + C)\n");
    printf("Usage:\n");
    printf("  %s [options] [source_file.mini]\n\n", prog);
    printf("Options:\n");
    printf("  --help          Show this help message and exit\n");
    printf("  --tokens        Print lexical token stream\n");
    printf("  --ast           Print Abstract Syntax Tree (AST)\n");
    printf("  --symbols       Print Symbol Table (alias: --sym)\n");
    printf("  --tac           Print Three Address Code (default when compilation succeeds)\n");
    printf("  --no-tac        Suppress TAC output\n");
    printf("  -o <file>       Write TAC output to <file> instead of stdout\n");
}

static int dump_tokens(FILE *input) {
    yyrestart(input);
    lexer_reset_state();

    printf("=== Tokens ===\n");
    int tok;
    while ((tok = yylex()) != 0) {
        if (tok == T_ID) {
            printf("LINE %-3d COL %-3d %-12s lexeme=\"%s\"\n",
                   token_line, token_col, token_name(tok), yytext);
            free(yylval.sval);
            yylval.sval = NULL;
        } else {
            printf("LINE %-3d COL %-3d %-12s lexeme=\"%s\"\n",
                   token_line, token_col, token_name(tok), yytext);
        }
    }
    return lexical_error_count;
}

int main(int argc, char *argv[]) {
    const char *input_path = NULL;
    const char *output_path = NULL;
    int show_tokens = 0;
    int print_ast = 0;
    int print_sym = 0;
    int emit_tac = 1;

    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--help") == 0 || strcmp(argv[i], "-h") == 0) {
            print_help(argv[0]);
            return EXIT_SUCCESS;
        } else if (strcmp(argv[i], "--tokens") == 0) {
            show_tokens = 1;
        } else if (strcmp(argv[i], "--ast") == 0) {
            print_ast = 1;
        } else if (strcmp(argv[i], "--symbols") == 0 || strcmp(argv[i], "--sym") == 0) {
            print_sym = 1;
        } else if (strcmp(argv[i], "--tac") == 0) {
            emit_tac = 1;
        } else if (strcmp(argv[i], "--no-tac") == 0) {
            emit_tac = 0;
        } else if (strcmp(argv[i], "-o") == 0) {
            if (i + 1 >= argc) {
                fprintf(stderr, "Error: '-o' requires an output file path.\n");
                return EXIT_FAILURE;
            }
            output_path = argv[++i];
        } else if (argv[i][0] == '-') {
            fprintf(stderr, "Error: Unknown option '%s'. Use --help for usage.\n", argv[i]);
            return EXIT_FAILURE;
        } else if (!input_path) {
            input_path = argv[i];
        } else {
            fprintf(stderr, "Error: Unexpected extra argument '%s'. Use --help for usage.\n", argv[i]);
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

    if (show_tokens) {
        if (!input_path) {
            fprintf(stderr, "Error: --tokens requires a source file path.\n");
            return EXIT_FAILURE;
        }
        dump_tokens(input);
        rewind(input);
    }

    yyrestart(input);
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

    if (print_ast) {
        ast_print(ast_root, 0);
    }

    SymbolTable *st = symtab_create();
    int semantic_errors = semantic_analyze(ast_root, st);

    if (print_sym) {
        symtab_print(st);
    }

    if (semantic_errors > 0) {
        fprintf(stderr, "Compilation failed (%d semantic error(s)).\n", semantic_errors);
        symtab_destroy(st);
        ast_free(ast_root);
        ast_root = NULL;
        return EXIT_FAILURE;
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
