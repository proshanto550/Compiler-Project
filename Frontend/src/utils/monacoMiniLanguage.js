let registered = false;

export function registerMiniLanguage(monaco) {
  if (registered) {
    return;
  }
  registered = true;

  monaco.languages.register({ id: 'mini' });

  monaco.languages.setLanguageConfiguration('mini', {
    comments: {
      lineComment: '//',
      blockComment: ['/*', '*/']
    },
    brackets: [
      ['{', '}'],
      ['(', ')']
    ],
    autoClosingPairs: [
      { open: '{', close: '}' },
      { open: '(', close: ')' }
    ],
    surroundingPairs: [
      { open: '{', close: '}' },
      { open: '(', close: ')' }
    ]
  });

  monaco.languages.setMonarchTokensProvider('mini', {
    keywords: ['int', 'float', 'bool', 'if', 'else', 'while', 'print'],
    booleans: ['true', 'false'],
    operators: ['<=', '>=', '==', '!=', '&&', '||', '+', '-', '*', '/', '%', '<', '>', '!', '='],
    symbols: /[=><!~?:&|+\-*\/%]+/,

    tokenizer: {
      root: [
        [/[ \t\r\n]+/, 'white'],
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],

        [/\d+\.\d+/, 'number.float'],
        [/\d+/, 'number'],

        [
          /[A-Za-z_][A-Za-z0-9_]*/,
          {
            cases: {
              '@keywords': 'keyword',
              '@booleans': 'constant.language',
              '@default': 'identifier'
            }
          }
        ],

        [/[{}()]/, '@brackets'],
        [/;/, 'delimiter'],
        [
          /@symbols/,
          {
            cases: {
              '@operators': 'operator',
              '@default': ''
            }
          }
        ]
      ],
      comment: [
        [/[^/*]+/, 'comment'],
        [/\*\//, 'comment', '@pop'],
        [/[/*]/, 'comment']
      ]
    }
  });

  monaco.languages.registerCompletionItemProvider('mini', {
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };

      const suggestions = [
        ...['int', 'float', 'bool', 'if', 'else', 'while', 'print', 'true', 'false'].map((kw) => ({
          label: kw,
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: kw,
          range
        })),
        {
          label: 'if-else',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'if (${1:condition}) {\n    ${2}\n} else {\n    ${3}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'If-Else block',
          range
        },
        {
          label: 'while-loop',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'while (${1:condition}) {\n    ${2}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'While loop block',
          range
        },
        {
          label: 'print-stmt',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'print(${1:expr});',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Print expression',
          range
        }
      ];

      return { suggestions };
    }
  });
}
