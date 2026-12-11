export const SAMPLE_PROGRAMS = [
  {
    id: 'basic-arithmetic',
    name: 'Basic Variable Declaration & Arithmetic',
    fileName: 'basic.mini',
    code: `// Basic variable declarations & arithmetic precedence
int a;
int b;
int c;
a = 5;
b = 10;
c = a + b * 2;
print(c);`
  },
  {
    id: 'if-else',
    name: 'If-Else Statement',
    fileName: 'if_else.mini',
    code: `// Conditional branching with relational & logical operators
int score = 78;
bool passed = false;

if (score >= 60 && score <= 100) {
    passed = true;
    print(score);
} else {
    passed = false;
    print(0);
}`
  },
  {
    id: 'while-loop',
    name: 'While Loop',
    fileName: 'while_loop.mini',
    code: `// Sum numbers from 1 to 5 using a while loop
int i = 1;
int sum = 0;

while (i <= 5) {
    sum = sum + i;
    i = i + 1;
}

print(sum);`
  },
  {
    id: 'nested-scope',
    name: 'Nested Block & Scope Example',
    fileName: 'nested_scope.mini',
    code: `// Lexical scoping and inner-block variable shadowing
int x = 10;
bool active = true;

if (active) {
    int y = x + 5;
    {
        float x = 2.5;
        print(x);
    }
    x = y + 1;
    print(x);
}

print(x);`
  },
  {
    id: 'semantic-error',
    name: 'Semantic Error Example',
    fileName: 'semantic_error.mini',
    code: `// Intentional semantic errors (redeclaration, undeclared, type mismatch)
int count = 10;
int count = 20;

missingVar = count + 5;
count = true;

if (count) {
    print(count);
}`
  }
];
