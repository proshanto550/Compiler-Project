# Windows-compatible Makefile (invoke with: mingw32-make)
SHELL   := cmd.exe
CC      := gcc
FLEX    := flex
BISON   := bison

CFLAGS     := -std=gnu99 -Wall -Wextra
LEX_FLAGS  := -std=gnu99 -Wall -Wextra -Wno-unused-function -Wno-unused-label

BUILD_DIR  := build
LEX_SRC    := src/lexer/lexer.l
PAR_SRC    := src/parser/parser.y
AST_SRC    := src/ast/ast.c
SYM_SRC    := src/symbol_table/symbol_table.c
SEM_SRC    := src/semantic/semantic.c
CG_SRC     := src/codegen/codegen.c

LEX_GEN    := $(BUILD_DIR)/lex.yy.c
PAR_GEN_C  := $(BUILD_DIR)/parser.tab.c
PAR_GEN_H  := $(BUILD_DIR)/parser.tab.h

LEX_TARGET  := $(BUILD_DIR)/lexer_test.exe
PAR_TARGET  := $(BUILD_DIR)/parser_test.exe
MAIN_TARGET := $(BUILD_DIR)/compiler.exe

.PHONY: all clean test

all: $(LEX_TARGET) $(PAR_TARGET) $(MAIN_TARGET)

$(BUILD_DIR):
	@if not exist "$(BUILD_DIR)" mkdir "$(BUILD_DIR)"

$(PAR_GEN_C) $(PAR_GEN_H): $(PAR_SRC) src/ast/ast.h | $(BUILD_DIR)
	cd $(BUILD_DIR) && $(BISON) -d -v ../$(PAR_SRC)

$(LEX_GEN): $(LEX_SRC) | $(BUILD_DIR)
	cd $(BUILD_DIR) && $(FLEX) ../$(LEX_SRC)

$(BUILD_DIR)/lex_standalone.o: $(LEX_GEN) src/lexer/tokens.h
	$(CC) $(LEX_FLAGS) -Isrc/lexer -c $(LEX_GEN) -o $@

$(LEX_TARGET): $(BUILD_DIR)/lex_standalone.o src/lexer/lexer_main.c src/lexer/tokens.h
	$(CC) $(CFLAGS) -Isrc/lexer src/lexer/lexer_main.c $(BUILD_DIR)/lex_standalone.o -o $@

$(BUILD_DIR)/lex_bison.o: $(LEX_GEN) $(PAR_GEN_H)
	$(CC) $(LEX_FLAGS) -DUSE_BISON -I$(BUILD_DIR) -Isrc/lexer -c $(LEX_GEN) -o $@

$(BUILD_DIR)/ast.o: $(AST_SRC) src/ast/ast.h | $(BUILD_DIR)
	$(CC) $(CFLAGS) -Isrc/ast -c $(AST_SRC) -o $@

$(BUILD_DIR)/parser.tab.o: $(PAR_GEN_C) src/ast/ast.h
	$(CC) $(CFLAGS) -I$(BUILD_DIR) -Isrc/ast -c $(PAR_GEN_C) -o $@

$(PAR_TARGET): $(BUILD_DIR)/ast.o $(BUILD_DIR)/parser.tab.o $(BUILD_DIR)/lex_bison.o src/parser/parser_main.c
	$(CC) $(CFLAGS) -Isrc/ast src/parser/parser_main.c $(BUILD_DIR)/ast.o $(BUILD_DIR)/parser.tab.o $(BUILD_DIR)/lex_bison.o -o $@

$(BUILD_DIR)/symbol_table.o: $(SYM_SRC) src/symbol_table/symbol_table.h src/ast/ast.h | $(BUILD_DIR)
	$(CC) $(CFLAGS) -Isrc/ast -Isrc/symbol_table -c $(SYM_SRC) -o $@

$(BUILD_DIR)/semantic.o: $(SEM_SRC) src/semantic/semantic.h src/symbol_table/symbol_table.h src/ast/ast.h | $(BUILD_DIR)
	$(CC) $(CFLAGS) -Isrc/ast -Isrc/symbol_table -Isrc/semantic -c $(SEM_SRC) -o $@

$(BUILD_DIR)/codegen.o: $(CG_SRC) src/codegen/codegen.h src/symbol_table/symbol_table.h src/ast/ast.h | $(BUILD_DIR)
	$(CC) $(CFLAGS) -Isrc/ast -Isrc/symbol_table -Isrc/codegen -c $(CG_SRC) -o $@

$(MAIN_TARGET): $(BUILD_DIR)/ast.o $(BUILD_DIR)/parser.tab.o $(BUILD_DIR)/lex_bison.o $(BUILD_DIR)/symbol_table.o $(BUILD_DIR)/semantic.o $(BUILD_DIR)/codegen.o src/main.c $(PAR_GEN_H)
	$(CC) $(CFLAGS) -I$(BUILD_DIR) -Isrc/ast -Isrc/symbol_table -Isrc/semantic -Isrc/codegen src/main.c $(BUILD_DIR)/ast.o $(BUILD_DIR)/parser.tab.o $(BUILD_DIR)/lex_bison.o $(BUILD_DIR)/symbol_table.o $(BUILD_DIR)/semantic.o $(BUILD_DIR)/codegen.o -o $@

test: $(LEX_TARGET) $(PAR_TARGET) $(MAIN_TARGET)
	powershell -NoProfile -ExecutionPolicy Bypass -File tests/run_lexer_tests.ps1
	powershell -NoProfile -ExecutionPolicy Bypass -File tests/run_parser_tests.ps1
	powershell -NoProfile -ExecutionPolicy Bypass -File tests/run_semantic_tests.ps1
	powershell -NoProfile -ExecutionPolicy Bypass -File tests/run_tac_tests.ps1
	powershell -NoProfile -ExecutionPolicy Bypass -File tests/run_integration_tests.ps1

clean:
	@if exist "$(BUILD_DIR)" rmdir /s /q "$(BUILD_DIR)"
