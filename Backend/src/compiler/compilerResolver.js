const fs = require('fs');
const path = require('path');

/**
 * Resolves the native compiler binary path across Windows local dev
 * and Linux/Docker (Render) environments without hardcoding user paths.
 */
function resolveCompilerPath() {
  const configured = process.env.COMPILER_PATH && process.env.COMPILER_PATH.trim();
  if (configured) {
    const resolved = path.resolve(configured);
    if (fs.existsSync(resolved)) {
      return resolved;
    }
    throw new Error('Configured compiler binary was not found.');
  }

  const isWin = process.platform === 'win32';
  const candidates = isWin
    ? [
        path.resolve(__dirname, '../../../build/compiler.exe'),
        path.resolve(__dirname, '../../bin/compiler.exe')
      ]
    : [
        path.resolve(__dirname, '../../bin/compiler'),
        path.resolve(__dirname, '../../../build/compiler')
      ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error('Compiler binary not found. Build the C/Flex/Bison compiler first.');
}

module.exports = { resolveCompilerPath };
