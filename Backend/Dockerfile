FROM node:20-bookworm-slim

# Install C, Flex, and Bison to build the native Linux compiler binary
RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc flex bison && \
    rm -rf /var/lib/apt/lists/*

# Build the existing C/Flex/Bison compiler from repo root src/
WORKDIR /compiler-build
COPY src /compiler-build/src

RUN mkdir -p /app/bin /compiler-build/out && \
    cd /compiler-build/out && \
    bison -d ../src/parser/parser.y && \
    flex ../src/lexer/lexer.l && \
    gcc -std=gnu99 -Wall -Wextra -I../src/ast -c ../src/ast/ast.c -o ast.o && \
    gcc -std=gnu99 -Wall -Wextra -I. -I../src/ast -c parser.tab.c -o parser.tab.o && \
    gcc -std=gnu99 -Wall -Wextra -Wno-unused-function -Wno-unused-label -DUSE_BISON -I. -I../src/lexer -c lex.yy.c -o lex_bison.o && \
    gcc -std=gnu99 -Wall -Wextra -I../src/ast -I../src/symbol_table -c ../src/symbol_table/symbol_table.c -o symbol_table.o && \
    gcc -std=gnu99 -Wall -Wextra -I../src/ast -I../src/symbol_table -I../src/semantic -c ../src/semantic/semantic.c -o semantic.o && \
    gcc -std=gnu99 -Wall -Wextra -I../src/ast -I../src/symbol_table -I../src/codegen -c ../src/codegen/codegen.c -o codegen.o && \
    gcc -std=gnu99 -Wall -Wextra -I. -I../src/ast -I../src/symbol_table -I../src/semantic -I../src/codegen ../src/main.c ast.o parser.tab.o lex_bison.o symbol_table.o semantic.o codegen.o -o /app/bin/compiler && \
    rm -rf /compiler-build

# Install Backend Node.js dependencies
WORKDIR /app
COPY Backend/package*.json ./
RUN npm ci --omit=dev
COPY Backend/src ./src

ENV NODE_ENV=production
ENV PORT=5000
EXPOSE 5000

CMD ["node", "src/server.js"]
