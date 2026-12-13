const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { resolveCompilerPath } = require('../compiler/compilerResolver');

const DEFAULT_TIMEOUT_MS = Number(process.env.COMPILE_TIMEOUT_MS) || 5000;
const MAX_BUFFER_BYTES = 1024 * 1024;

function parseDiagnostics(stderrText, tempFilePath) {
  const lexical = [];
  const syntax = [];
  const semantic = [];

  const sanitized = (stderrText || '').split(tempFilePath).join('source.mini');
  const lines = sanitized
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    let match;
    if ((match = line.match(/^Lexical Error \[line (\d+)(?:, col (\d+))?\]:\s*(.+)$/))) {
      lexical.push({
        type: 'Lexical Error',
        line: Number(match[1]),
        col: match[2] ? Number(match[2]) : null,
        message: match[3],
        raw: line
      });
    } else if ((match = line.match(/^Syntax Error \[line (\d+)(?:, col (\d+))?\]:\s*(.+)$/))) {
      syntax.push({
        type: 'Syntax Error',
        line: Number(match[1]),
        col: match[2] ? Number(match[2]) : null,
        message: match[3],
        raw: line
      });
    } else if ((match = line.match(/^Semantic Error at line (\d+):\s*(.+)$/))) {
      semantic.push({
        type: 'Semantic Error',
        line: Number(match[1]),
        col: null,
        message: match[2],
        raw: line
      });
    }
  }

  return { lexical, syntax, semantic };
}

function parseAstLines(astLines) {
  if (!astLines.length) return null;
  const root = { label: astLines[0].trim(), children: [] };
  const stack = [{ indent: 0, node: root }];

  for (let i = 1; i < astLines.length; i++) {
    const raw = astLines[i];
    if (!raw.trim()) continue;
    const indent = raw.match(/^ */)[0].length;
    const node = { label: raw.trim(), children: [] };

    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }
    stack[stack.length - 1].node.children.push(node);
    stack.push({ indent, node });
  }
  return root;
}

function countAstNodes(node) {
  if (!node) return 0;
  let count = 1;
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      count += countAstNodes(child);
    }
  }
  return count;
}

function parseStdoutSections(stdoutText) {
  const lines = (stdoutText || '').replace(/\r\n/g, '\n').split('\n');
  const tokens = [];
  const astLines = [];
  const symbolTable = [];
  const tacLines = [];

  let section = 'none';

  for (const line of lines) {
    if (line === '=== Tokens ===') {
      section = 'tokens';
      continue;
    }
    if (line === 'ProgramNode') {
      section = 'ast';
      astLines.push(line);
      continue;
    }
    if (line === '=== Symbol Table ===') {
      section = 'symbols';
      continue;
    }

    if (section === 'tokens') {
      const m = line.match(/^LINE\s+(\d+)\s+COL\s+(\d+)\s+(\S+)\s+lexeme="(.*)"$/);
      if (m) {
        tokens.push({
          line: Number(m[1]),
          col: Number(m[2]),
          type: m[3],
          lexeme: m[4]
        });
      }
    } else if (section === 'ast') {
      astLines.push(line);
    } else if (section === 'symbols') {
      if (line.startsWith('Name ') || line.startsWith('---')) {
        continue;
      }
      const m = line.trim().match(/^(\S+)\s+(\S+)\s+(\d+)\s+(\d+)\s+(\d+)$/);
      if (m) {
        symbolTable.push({
          name: m[1],
          type: m[2],
          scopeLevel: Number(m[3]),
          scopeId: Number(m[4]),
          line: Number(m[5])
        });
      } else if (line.trim() !== '') {
        section = 'tac';
        tacLines.push(line);
      }
    } else if (section === 'tac') {
      if (line.trim() !== '') {
        tacLines.push(line);
      }
    }
  }

  const ast = parseAstLines(astLines);
  return {
    tokens,
    ast,
    astNodeCount: countAstNodes(ast),
    symbolTable,
    tac: tacLines.join('\n').trimEnd()
  };
}

function buildPhases({ errors, ast, symbolTable, tac, success, timedOut }) {
  if (timedOut) {
    return {
      lexical: 'Failed',
      syntax: 'Pending',
      ast: 'Pending',
      symbolTable: 'Pending',
      semantic: 'Pending',
      tac: 'Pending'
    };
  }

  const lexFailed = errors.lexical.length > 0;
  const synFailed = errors.syntax.length > 0;
  const semFailed = errors.semantic.length > 0;

  return {
    lexical: lexFailed ? 'Failed' : 'Completed',
    syntax: lexFailed ? 'Pending' : synFailed ? 'Failed' : 'Completed',
    ast: lexFailed || synFailed ? 'Pending' : ast ? 'Completed' : 'Failed',
    symbolTable: lexFailed || synFailed ? 'Pending' : symbolTable ? 'Completed' : 'Failed',
    semantic: lexFailed || synFailed ? 'Pending' : semFailed ? 'Failed' : 'Completed',
    tac: success && tac !== null ? 'Completed' : lexFailed || synFailed || semFailed ? 'Pending' : 'Failed'
  };
}

function buildSemanticChecks(semanticRan, semanticErrors) {
  if (!semanticRan) {
    return [];
  }
  const hasMsg = (pattern) => semanticErrors.some((e) => pattern.test(e.message));
  return [
    {
      name: 'Undeclared variable & scope checks',
      passed: !hasMsg(/not declared/i)
    },
    {
      name: 'Redeclaration in same scope',
      passed: !hasMsg(/already declared/i)
    },
    {
      name: 'Assignment & initialization type compatibility',
      passed: !hasMsg(/cannot (assign|initialize)/i)
    },
    {
      name: 'Arithmetic, relational & logical expression types',
      passed: !hasMsg(/(operand|type mismatch for)/i)
    },
    {
      name: 'Control-flow condition boolean checks (if / while)',
      passed: !hasMsg(/invalid condition/i)
    }
  ];
}

function buildConsoleLogs({ errors, tokens, ast, symbolTable, tac, success, timedOut, executionTime }) {
  const logs = [{ level: 'INFO', message: 'Compilation started.' }];

  if (timedOut) {
    logs.push({ level: 'ERROR', message: 'Compilation timed out.' });
    return logs;
  }

  if (errors.lexical.length > 0) {
    logs.push({
      level: 'ERROR',
      message: `Lexical analysis failed with ${errors.lexical.length} error(s).`
    });
  } else {
    logs.push({
      level: 'INFO',
      message: `Lexical analysis completed (${tokens.length} token(s)).`
    });
  }

  if (errors.syntax.length > 0) {
    logs.push({
      level: 'ERROR',
      message: `Syntax analysis failed with ${errors.syntax.length} error(s).`
    });
    return logs;
  }

  if (errors.lexical.length > 0) {
    logs.push({ level: 'ERROR', message: 'Compilation halted due to lexical errors.' });
    return logs;
  }

  logs.push({ level: 'INFO', message: 'Syntax analysis completed.' });
  if (ast) {
    logs.push({ level: 'INFO', message: 'AST constructed.' });
  }

  logs.push({
    level: 'INFO',
    message: `Symbol table updated (${symbolTable.length} symbol(s)).`
  });

  if (errors.semantic.length > 0) {
    logs.push({
      level: 'ERROR',
      message: `Semantic analysis failed with ${errors.semantic.length} error(s).`
    });
    return logs;
  }

  logs.push({ level: 'INFO', message: 'Semantic analysis completed.' });

  if (success) {
    const tacCount = tac ? tac.split('\n').length : 0;
    logs.push({
      level: 'INFO',
      message: `TAC generated (${tacCount} instruction(s)).`
    });
    logs.push({
      level: 'SUCCESS',
      message: `Compilation completed in ${executionTime} ms.`
    });
  }

  return logs;
}

function runCompilerBinary(compilerPath, filePath) {
  return new Promise((resolve) => {
    const startNs = process.hrtime.bigint();
    execFile(
      compilerPath,
      ['--tokens', '--ast', '--symbols', '--tac', filePath],
      {
        timeout: DEFAULT_TIMEOUT_MS,
        maxBuffer: MAX_BUFFER_BYTES,
        windowsHide: true
      },
      (error, stdout, stderr) => {
        const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
        const timedOut = Boolean(error && error.killed);
        const exitCode = error
          ? typeof error.code === 'number'
            ? error.code
            : 1
          : 0;

        resolve({
          exitCode,
          timedOut,
          stdout: stdout || '',
          stderr: stderr || '',
          executionTime: Math.round(elapsedMs * 100) / 100
        });
      }
    );
  });
}

async function compileSource(sourceCode) {
  const compilerPath = resolveCompilerPath();
  const tempFileName = `mini_${crypto.randomUUID()}.mini`;
  const tempFilePath = path.join(os.tmpdir(), tempFileName);

  try {
    await fs.writeFile(tempFilePath, sourceCode, 'utf8');
    const result = await runCompilerBinary(compilerPath, tempFilePath);

    if (result.timedOut) {
      const emptyErrors = { lexical: [], syntax: [], semantic: [] };
      return {
        success: false,
        tokens: [],
        ast: null,
        astNodeCount: 0,
        symbolTable: [],
        semanticChecks: [],
        errors: emptyErrors,
        tac: '',
        tacLineCount: 0,
        phases: buildPhases({ errors: emptyErrors, ast: null, symbolTable: [], tac: '', success: false, timedOut: true }),
        console: buildConsoleLogs({
          errors: emptyErrors,
          tokens: [],
          ast: null,
          symbolTable: [],
          tac: '',
          success: false,
          timedOut: true,
          executionTime: result.executionTime
        }),
        executionTime: result.executionTime
      };
    }

    const errors = parseDiagnostics(result.stderr, tempFilePath);
    const { tokens, ast, astNodeCount, symbolTable, tac } = parseStdoutSections(result.stdout);

    const parseSucceeded = errors.lexical.length === 0 && errors.syntax.length === 0;
    const totalErrors = errors.lexical.length + errors.syntax.length + errors.semantic.length;
    const success = result.exitCode === 0 && totalErrors === 0;

    const finalAst = parseSucceeded ? ast : null;
    const finalAstCount = parseSucceeded ? astNodeCount : 0;
    const finalSymbols = parseSucceeded ? symbolTable : [];
    const finalTac = success ? tac : '';
    const tacLineCount = finalTac ? finalTac.split('\n').length : 0;

    return {
      success,
      tokens,
      ast: finalAst,
      astNodeCount: finalAstCount,
      symbolTable: finalSymbols,
      semanticChecks: buildSemanticChecks(parseSucceeded, errors.semantic),
      errors,
      tac: finalTac,
      tacLineCount,
      phases: buildPhases({
        errors,
        ast: finalAst,
        symbolTable: finalSymbols,
        tac: finalTac,
        success,
        timedOut: false
      }),
      console: buildConsoleLogs({
        errors,
        tokens,
        ast: finalAst,
        symbolTable: finalSymbols,
        tac: finalTac,
        success,
        timedOut: false,
        executionTime: result.executionTime
      }),
      executionTime: result.executionTime
    };
  } finally {
    await fs.unlink(tempFilePath).catch(() => {});
  }
}

module.exports = { compileSource };
