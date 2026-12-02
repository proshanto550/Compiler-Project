#ifndef SEMANTIC_H
#define SEMANTIC_H

#include "ast.h"
#include "symbol_table.h"

/*
 * Performs semantic analysis (scope resolution & strict type checking)
 * over the AST, populating ASTNode::eval_type and Symbol bindings.
 *
 * Returns the number of semantic errors detected (0 means success).
 */
int semantic_analyze(ASTNode *root, SymbolTable *st);

#endif /* SEMANTIC_H */
