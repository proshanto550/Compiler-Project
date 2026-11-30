# Windows-compatible Makefile (invoke with: mingw32-make)
SHELL   := cmd.exe
CC      := gcc
FLEX    := flex
CFLAGS  := -std=gnu99 -Wall -Wextra -Isrc/lexer
LEX_FLAGS := -std=gnu99 -Wall -Wextra -Wno-unused-function -Wno-unused-label -Isrc/lexer

BUILD_DIR := build
LEX_SRC   := src/lexer/lexer.l
LEX_GEN   := $(BUILD_DIR)/lex.yy.c
LEX_OBJ   := $(BUILD_DIR)/lex.yy.o
DRV_SRC   := src/lexer/lexer_main.c
TARGET    := $(BUILD_DIR)/lexer_test.exe

.PHONY: all clean test

all: $(TARGET)

$(BUILD_DIR):
	@if not exist "$(BUILD_DIR)" mkdir "$(BUILD_DIR)"

$(LEX_GEN): $(LEX_SRC) src/lexer/tokens.h | $(BUILD_DIR)
	cd $(BUILD_DIR) && $(FLEX) ../$(LEX_SRC)

$(LEX_OBJ): $(LEX_GEN)
	$(CC) $(LEX_FLAGS) -c $(LEX_GEN) -o $(LEX_OBJ)

$(TARGET): $(LEX_OBJ) $(DRV_SRC) src/lexer/tokens.h
	$(CC) $(CFLAGS) $(DRV_SRC) $(LEX_OBJ) -o $(TARGET)

test: $(TARGET)
	powershell -NoProfile -ExecutionPolicy Bypass -File tests/run_lexer_tests.ps1

clean:
	@if exist "$(BUILD_DIR)" rmdir /s /q "$(BUILD_DIR)"
