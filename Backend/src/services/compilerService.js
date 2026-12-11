const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { resolveCompilerPath } = require('../compiler/compilerResolver');

const DEFAULT_TIMEOUT_MS = Number(process.env.COMPILE_TIMEOUT_MS) || 5000;
const MAX_BUFFER_BYTES = 1024 * 1024;

function parseDiagnostics(stderrText, tempFilePath) {
  const lexicalErrors = [];
  const syntaxErrors = [];
  const semanticErrors = [];
  const otherMessages = [];

  const sanitized = (stderrText || '').split(tempFilePath).join('source.mini');
  const lines = sanitized
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    let match;

    if ((match = line.match(/^Lexical Error \[line (\d+)(?:, col (\d+))?\]:\s*(.+)$/))) {
      lexicalErrors.push({
        line: Number(match[1]),
        col: match[2] ? Number(match[2]) : null,
        message: match[3],
        raw: line
      });
    } else if ((match = line.match(/^Syntax Error \[line (\d+)(?:, col (\d+))?\]:\s*(.+)$/))) {
      syntaxErrors.push({
        line: Number(match[1]),
        col: match[2] ? Number(match[2]) : null,
        message: match[3],
        raw: line
      });
    } else if ((match = line.match(/^Semantic Error at line (\d+):\s*(.+)$/))) {
      semanticErrors.push({
        line: Number(match[1]),
        col: null,
        message: match[2],
        raw: line
      });
    } else {
      otherMessages.push(line);
    }
  }

  return { lexicalErrors, syntaxErrors, semanticErrors, otherMessages, sanitized };
}

function runCompilerBinary(compilerPath, filePath) {
  return new Promise((resolve) => {
    const startNs = process.hrtime.bigint();
    execFile(
      compilerPath,
      [filePath],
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
      return {
        success: false,
        compilationOutput: 'Compilation timed out.',
        lexicalErrors: [],
        syntaxErrors: [],
        semanticErrors: [],
        tac: '',
        executionTime: result.executionTime
      };
    }

    const { lexicalErrors, syntaxErrors, semanticErrors, sanitized } = parseDiagnostics(
      result.stderr,
      tempFilePath
    );

    const totalErrors = lexicalErrors.length + syntaxErrors.length + semanticErrors.length;
    const success = result.exitCode === 0 && totalErrors === 0;
    const tac = success ? result.stdout.replace(/\r\n/g, '\n').trimEnd() : '';

    const compilationOutput = success
      ? 'Compilation succeeded (0 errors). Three Address Code generated.'
      : sanitized || 'Compilation failed.';

    return {
      success,
      compilationOutput,
      lexicalErrors,
      syntaxErrors,
      semanticErrors,
      tac,
      executionTime: result.executionTime
    };
  } finally {
    await fs.unlink(tempFilePath).catch(() => {});
  }
}

module.exports = { compileSource };
