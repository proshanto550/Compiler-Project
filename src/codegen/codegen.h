#ifndef CODEGEN_H
#define CODEGEN_H

#include <stdio.h>
#include "ast.h"

/*
 * Generates Three Address Code (TAC) from a semantically validated AST
 * and writes the resulting instructions to the given output stream.
 */
void codegen_generate(const ASTNode *root, FILE *out);

#endif /* CODEGEN_H */
