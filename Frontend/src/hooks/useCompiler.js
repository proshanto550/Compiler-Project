import { useState, useCallback } from 'react';
import { compileCode } from '../services/api';

const INITIAL_RESULT = {
  success: null,
  compilationOutput: '',
  lexicalErrors: [],
  syntaxErrors: [],
  semanticErrors: [],
  tac: '',
  executionTime: null
};

export function useCompiler() {
  const [result, setResult] = useState(INITIAL_RESULT);
  const [isCompiling, setIsCompiling] = useState(false);
  const [networkError, setNetworkError] = useState('');

  const compile = useCallback(async (sourceCode) => {
    setIsCompiling(true);
    setNetworkError('');
    try {
      const data = await compileCode(sourceCode);
      setResult({
        success: Boolean(data.success),
        compilationOutput: data.compilationOutput || '',
        lexicalErrors: Array.isArray(data.lexicalErrors) ? data.lexicalErrors : [],
        syntaxErrors: Array.isArray(data.syntaxErrors) ? data.syntaxErrors : [],
        semanticErrors: Array.isArray(data.semanticErrors) ? data.semanticErrors : [],
        tac: data.tac || '',
        executionTime: typeof data.executionTime === 'number' ? data.executionTime : null
      });
      return data;
    } catch (err) {
      setNetworkError(err.message || 'Failed to connect to compiler backend.');
      setResult({
        success: false,
        compilationOutput: err.message || 'Failed to connect to compiler backend.',
        lexicalErrors: [],
        syntaxErrors: [],
        semanticErrors: [],
        tac: '',
        executionTime: null
      });
      return null;
    } finally {
      setIsCompiling(false);
    }
  }, []);

  const clearOutput = useCallback(() => {
    setNetworkError('');
    setResult(INITIAL_RESULT);
  }, []);

  return { result, isCompiling, networkError, compile, clearOutput };
}
