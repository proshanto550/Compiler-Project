const express = require('express');
const cors = require('cors');
const compileRoutes = require('./routes/compileRoutes');

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    }
  })
);

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', compiler: 'Flex + Bison + C' });
});

app.use('/api', compileRoutes);

app.use((err, _req, res, _next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      compilationOutput: 'Request payload too large.',
      lexicalErrors: [],
      syntaxErrors: [],
      semanticErrors: [],
      tac: '',
      executionTime: 0
    });
  }
  return res.status(500).json({
    success: false,
    compilationOutput: 'Server error.',
    lexicalErrors: [],
    syntaxErrors: [],
    semanticErrors: [],
    tac: '',
    executionTime: 0
  });
});

module.exports = app;
