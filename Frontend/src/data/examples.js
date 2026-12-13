export const SAMPLE_PROGRAMS = [
  {
    id: 'basic-arithmetic',
    name: 'Basic Variable Declaration & Arithmetic',
    description: 'Variable declarations, assignments, arithmetic precedence, and print statement.',
    category: 'Valid',
    fileName: 'basic.mini',
    code: `// Basic variable declarations & arithmetic precedence
int a;
int b;
int c;
a = 5;
b = 10;
c = a + b * 2;
print c;`
  },
  {
    id: 'if-else',
    name: 'If-Else Statement',
    description: 'Relational expressions, boolean conditions, if-else blocks, and print statements.',
    category: 'Valid',
    fileName: 'if_else.mini',
    code: `// Conditional branching with relational & logical operators
int score = 78;
bool passed = false;

if (score >= 60 && score <= 100) {
    passed = true;
    print score;
} else {
    passed = false;
    print 0;
}`
  },
  {
    id: 'while-loop',
    name: 'While Loop',
    description: 'Variable initialization, relational condition, variable update, and print.',
    category: 'Valid',
    fileName: 'while_loop.mini',
    code: `// Sum numbers from 1 to 5 using a while loop
int i = 1;
int sum = 0;

while (i <= 5) {
    sum = sum + i;
    i = i + 1;
}

print sum;`
  },
  {
    id: 'nested-scope',
    name: 'Nested Blocks & Scope',
    description: 'Nested blocks, inner local variables, and lexical scope shadowing.',
    category: 'Valid',
    fileName: 'nested_scope.mini',
    code: `// Lexical scoping and inner-block variable shadowing
int x = 10;
bool active = true;

if (active) {
    int y = x + 5;
    {
        float x = 2.5;
        print x;
    }
    x = y + 1;
    print x;
}

print x;`
  },
  {
    id: 'logical-expressions',
    name: 'Logical Expressions',
    description: 'Logical AND (&&), OR (||), NOT (!), boolean expressions, and conditionals.',
    category: 'Valid',
    fileName: 'logical.mini',
    code: `// Logical AND, OR, NOT with boolean expressions
bool a = true;
bool b = false;
bool result = (a && !b) || false;

if (result && !b) {
    print 1;
} else {
    print 0;
}`
  },
  {
    id: 'official-sample',
    name: 'Official Complete Sample Program',
    description: 'Official sample program with declarations, while loop, if-else, and print.',
    category: 'Valid',
    fileName: 'sample_program.mini',
    code: `int n = 5;
int sum = 0;
float avg = 0.0;
bool done = false;

while (n > 0) {
    if (n % 2 == 0) {
        sum = sum + n * 2;
    } else {
        sum = sum + n;
    }
    n = n - 1;
}

done = (sum > 10) && !done;
if (done) {
    print(sum);
} else {
    print(avg);
}`
  },
  {
    id: 'lexical-error',
    name: 'Lexical Error Example',
    description: 'Includes an unsupported character (@) caught by the Flex lexer.',
    category: 'Invalid',
    fileName: 'lexical_error.mini',
    code: `// Intentional lexical error
int x = 10;
int y = 20 @ 5;
print x;`
  },
  {
    id: 'syntax-error',
    name: 'Syntax Error Example',
    description: 'Missing semicolon caught by the Bison parser.',
    category: 'Invalid',
    fileName: 'syntax_error.mini',
    code: `// Intentional syntax error (missing semicolon)
int a = 10
int b = 20;
print b;`
  },
  {
    id: 'undeclared-variable',
    name: 'Undeclared Variable Example',
    description: 'Uses an undeclared variable caught by semantic analysis.',
    category: 'Invalid',
    fileName: 'sem_undeclared.mini',
    code: `// Intentional undeclared variable error
int a = 5;
b = a + 1;
print missingVar;`
  },
  {
    id: 'redeclaration-error',
    name: 'Redeclaration Example',
    description: 'Duplicate variable declaration in the same scope.',
    category: 'Invalid',
    fileName: 'sem_redeclaration.mini',
    code: `// Intentional redeclaration in the same scope
int count = 10;
int count = 20;
print count;`
  },
  {
    id: 'type-mismatch-error',
    name: 'Type Mismatch Example',
    description: 'Assigning a boolean value to an integer variable.',
    category: 'Invalid',
    fileName: 'sem_type_mismatch.mini',
    code: `// Intentional type mismatch error
int value = 10;
value = true;
print value;`
  }
];
