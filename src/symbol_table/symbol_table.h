#ifndef SYMBOL_TABLE_H
#define SYMBOL_TABLE_H

#include "ast.h"

typedef struct Symbol {
    char *name;             /* Source identifier name */
    char *tac_name;         /* Unique name for TAC (handles shadowing) */
    DataType type;          /* TYPE_INT, TYPE_FLOAT, or TYPE_BOOL */
    int scope_level;        /* 0 = global/top-level, 1+ = nested blocks */
    int scope_id;           /* Unique ID of the owning scope instance */
    int decl_line;          /* Source line number of declaration */
    struct Symbol *next;    /* Next symbol in the same scope */
    struct Symbol *archive_next; /* Owned list for safe lifetime & cleanup */
} Symbol;

typedef struct Scope {
    int level;
    int id;
    Symbol *symbols;
    struct Scope *parent;
} Scope;

typedef struct SymbolTable {
    Scope *current;         /* Top of active lexical scope stack */
    Symbol *archive_head;   /* All symbols ever created (kept for AST/TAC) */
    Symbol *archive_tail;
    int next_scope_id;
    int next_sym_id;
} SymbolTable;

/* Lifecycle */
SymbolTable *symtab_create(void);
void symtab_destroy(SymbolTable *st);

/* Scope management */
void symtab_enter_scope(SymbolTable *st);
void symtab_exit_scope(SymbolTable *st);

/* Symbol operations */
Symbol *symtab_insert(SymbolTable *st, const char *name, DataType type, int line);
Symbol *symtab_lookup_current(const SymbolTable *st, const char *name);
Symbol *symtab_lookup(const SymbolTable *st, const char *name);

/* Debug / inspection */
void symtab_print(const SymbolTable *st);

#endif /* SYMBOL_TABLE_H */
