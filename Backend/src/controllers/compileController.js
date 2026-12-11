const { compileSource } = require('../services/compilerService');

const MAX_SOURCE_BYTES = Number(process.env.MAX_SOURCE_BYTES) || 65536;

async function handleCompile(req, res) {
  try {
    const { sourceCode } = req.body || {};

    if (typeof sourceCode !== 'string') {
      return res.status(400).json({
        success: false,
        compilationOutput: 'Invalid request: "sourceCode" must be a string.',
        lexicalErrors: [],
        syntaxErrors: [],
        semanticErrors: [],
        tac: '',
        executionTime: 0
      });
    }

    if (Buffer.byteLength(sourceCode, 'utf8') > MAX_SOURCE_BYTES) {
      return res.status(413).json({
        success: false,
        compilationOutput: `Source code exceeds maximum allowed size (${MAX_SOURCE_BYTES} bytes).`,
        lexicalErrors: [],
        syntaxErrors: [],
        semanticErrors: [],
        tac: '',
        executionTime: 0
      });
    }

    const result = await compileSource(sourceCode);
    return res.status(200).json(result);
  } catch (err) {
    console.error('Compile error:', err.message);
    return res.status(500).json({
      success: false,
      compilationOutput: 'Internal compiler service error.',
      lexicalErrors: [],
      syntaxErrors: [],
      semanticErrors: [],
      tac: '',
      executionTime: 0
    });
  }
}

module.exports = { handleCompile };
