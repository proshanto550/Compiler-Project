const { compileSource } = require('../services/compilerService');

const MAX_SOURCE_BYTES = Number(process.env.MAX_SOURCE_BYTES) || 65536;

function errorResponse(message) {
  return {
    success: false,
    tokens: [],
    ast: null,
    astNodeCount: 0,
    symbolTable: [],
    semanticChecks: [],
    errors: { lexical: [], syntax: [], semantic: [] },
    tac: '',
    tacLineCount: 0,
    phases: {
      lexical: 'Pending',
      syntax: 'Pending',
      ast: 'Pending',
      symbolTable: 'Pending',
      semantic: 'Pending',
      tac: 'Pending'
    },
    console: [{ level: 'ERROR', message }],
    executionTime: 0
  };
}

async function handleCompile(req, res) {
  try {
    const { sourceCode } = req.body || {};

    if (typeof sourceCode !== 'string') {
      return res.status(400).json(errorResponse('Invalid request: "sourceCode" must be a string.'));
    }

    if (Buffer.byteLength(sourceCode, 'utf8') > MAX_SOURCE_BYTES) {
      return res
        .status(413)
        .json(errorResponse(`Source code exceeds maximum allowed size (${MAX_SOURCE_BYTES} bytes).`));
    }

    const result = await compileSource(sourceCode);
    return res.status(200).json(result);
  } catch (err) {
    console.error('Compile error:', err.message);
    return res.status(500).json(errorResponse('Internal compiler service error.'));
  }
}

module.exports = { handleCompile };
