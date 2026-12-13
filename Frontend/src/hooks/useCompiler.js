import { useState, useCallback } from 'react';
import { compileCode } from '../services/api';

const INITIAL_RESULT = {
  success: null,
  tokens: [],
  ast: null,
  symbolTable: [],
  errors: {
    lexical: [],
    syntax: [],
    semantic: []
  },
  tac: '',
  console: [],
  executionTime: null
};

export function useCompiler() {
  const [result, setResult] = useState(INITIAL_RESULT);
  const [isCompiling, setIsCompiling] = useState(false);

  const compile = useCallback(async (sourceCode) => {
    setIsCompiling(true);
    try {
      const data = await compileCode(sourceCode);
      const normalized = {
        success: Boolean(data.success),
        tokens: Array.isArray(data.tokens) ? data.tokens : [],
        ast: data.ast || null,
        symbolTable: Array.isArray(data.symbolTable) ? data.symbolTable : [],
        errors: {
          lexical: Array.isArray(data.errors?.lexical) ? data.errors.lexical : [],
          syntax: Array.isArray(data.errors?.syntax) ? data.errors.syntax : [],
          semantic: Array.isArray(data.errors?.semantic) ? data.errors.semantic : []
        },
        tac: data.tac || '',
        console: Array.isArray(data.console) ? data.console : [],
        executionTime: typeof data.executionTime === 'number' ? data.executionTime : null
      };
      setResult(normalized);
      return normalized;
    } catch (err) {
      const failed = {
        ...INITIAL_RESULT,
        success: false,
        console: [{ level: 'ERROR', message: err.message || 'Failed to connect to compiler backend.' }]
      };
      setResult(failed);
      return failed;
    } finally {
      setIsCompiling(false);
    }
  }, []);

  const clearOutput = useCallback(() => {
    setResult(INITIAL_RESULT);
  }, []);

  return { result, isCompiling, compile, clearOutput };
}
