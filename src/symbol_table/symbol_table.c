#include "symbol_table.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static char *sym_strdup(const char *src) {
    size_t len = strlen(src);
    char *copy = (char *)malloc(len + 1);
    if (!copy) {
        fprintf(stderr, "Fatal Error: out of memory in symbol table.\n");
        exit(EXIT_FAILURE);
    }
    memcpy(copy, src, len + 1);
    return copy;
}

SymbolTable *symtab_create(void) {
    SymbolTable *st = (SymbolTable *)calloc(1, sizeof(SymbolTable));
    if (!st) {
        fprintf(stderr, "Fatal Error: out of memory creating symbol table.\n");
        exit(EXIT_FAILURE);
    }
    /* Enter global/top-level scope (level 0) */
    symtab_enter_scope(st);
    return st;
}

void symtab_destroy(SymbolTable *st) {
    if (!st) {
        return;
    }
    /* Pop any remaining active scopes */
    while (st->current) {
        symtab_exit_scope(st);
    }
    /* Free all archived Symbol entries */
    Symbol *sym = st->archive_head;
    while (sym) {
        Symbol *next = sym->archive_next;
        free(sym->name);
        free(sym->tac_name);
        free(sym);
        sym = next;
    }
    free(st);
}

void symtab_enter_scope(SymbolTable *st) {
    if (!st) {
        return;
    }
    Scope *scope = (Scope *)calloc(1, sizeof(Scope));
    if (!scope) {
        fprintf(stderr, "Fatal Error: out of memory entering scope.\n");
        exit(EXIT_FAILURE);
    }
    scope->level = st->current ? (st->current->level + 1) : 0;
    scope->id = st->next_scope_id++;
    scope->symbols = NULL;
    scope->parent = st->current;
    st->current = scope;
}

void symtab_exit_scope(SymbolTable *st) {
    if (!st || !st->current) {
        return;
    }
    Scope *popped = st->current;
    st->current = popped->parent;
    /* Symbols remain in st->archive_head so AST/TAC pointers stay valid */
    free(popped);
}

Symbol *symtab_lookup_current(const SymbolTable *st, const char *name) {
    if (!st || !st->current || !name) {
        return NULL;
    }
    for (Symbol *s = st->current->symbols; s != NULL; s = s->next) {
        if (strcmp(s->name, name) == 0) {
            return s;
        }
    }
    return NULL;
}

Symbol *symtab_lookup(const SymbolTable *st, const char *name) {
    if (!st || !name) {
        return NULL;
    }
    for (Scope *sc = st->current; sc != NULL; sc = sc->parent) {
        for (Symbol *s = sc->symbols; s != NULL; s = s->next) {
            if (strcmp(s->name, name) == 0) {
                return s;
            }
        }
    }
    return NULL;
}

Symbol *symtab_insert(SymbolTable *st, const char *name, DataType type, int line) {
    if (!st || !st->current || !name) {
        return NULL;
    }
    /* Reject duplicate declaration in the same scope */
    if (symtab_lookup_current(st, name) != NULL) {
        return NULL;
    }

    Symbol *sym = (Symbol *)calloc(1, sizeof(Symbol));
    if (!sym) {
        fprintf(stderr, "Fatal Error: out of memory inserting symbol.\n");
        exit(EXIT_FAILURE);
    }

    sym->name = sym_strdup(name);
    /* Generate a unique TAC-safe name (e.g., x_s0, x_s1) */
    size_t tac_len = strlen(name) + 32;
    sym->tac_name = (char *)malloc(tac_len);
    if (!sym->tac_name) {
        fprintf(stderr, "Fatal Error: out of memory creating TAC name.\n");
        exit(EXIT_FAILURE);
    }
    snprintf(sym->tac_name, tac_len, "%s_s%d", name, st->current->id);

    sym->type = type;
    sym->scope_level = st->current->level;
    sym->scope_id = st->current->id;
    sym->decl_line = line;

    sym->next = st->current->symbols;
    st->current->symbols = sym;

    /* Append to archive for ordered inspection and cleanup */
    sym->archive_next = NULL;
    if (!st->archive_head) {
        st->archive_head = sym;
        st->archive_tail = sym;
    } else {
        st->archive_tail->archive_next = sym;
        st->archive_tail = sym;
    }

    st->next_sym_id++;
    return sym;
}

void symtab_print(const SymbolTable *st) {
    if (!st) {
        return;
    }
    printf("=== Symbol Table ===\n");
    printf("%-16s %-8s %-6s %-8s %-6s\n", "Name", "Type", "Scope", "ScopeID", "Line");
    printf("--------------------------------------------------\n");
    for (Symbol *s = st->archive_head; s != NULL; s = s->archive_next) {
        printf("%-16s %-8s %-6d %-8d %-6d\n",
               s->name, datatype_name(s->type), s->scope_level, s->scope_id, s->decl_line);
    }
}
