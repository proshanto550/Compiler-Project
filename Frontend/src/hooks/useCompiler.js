import { useState, useCallback } from 'react';
import { compileCode } from '../services/api';

const INITIAL_PHASES = {
  lexical: 'Pending',
  syntax: 'Pending',
  ast: 'Pending',
  symbolTable: 'Pending',
  semantic: 'Pending',
  tac: 'Pending'
};

const INITIAL_RESULT = {
  success: null,
  tokens: [],
  ast: null,
  astNodeCount: 0,
  symbolTable: [],
  semanticChecks: [],
  errors: {
    lexical: [],
    syntax: [],
    semantic: []
  },
  tac: '',
  tacLineCount: 0,
  phases: INITIAL_PHASES,
  console: [],
  executionTime: null
};

export function useCompiler() {
  const [result, setResult] = useState(INITIAL_RESULT);
  const [isCompiling, setIsCompiling] = useState(false);

  const compile = useCallback(async (sourceCode) => {
    setIsCompiling(true);
    setResult((prev) => ({
      ...prev,
      phases: {
        lexical: 'Running',
        syntax: 'Running',
        ast: 'Running',
        symbolTable: 'Running',
        semantic: 'Running',
        tac: 'Running'
      }
    }));

    try {
      const data = await compileCode(sourceCode);
      const normalized = {
        success: Boolean(data.success),
        tokens: Array.isArray(data.tokens) ? data.tokens : [],
        ast: data.ast || null,
        astNodeCount: typeof data.astNodeCount === 'number' ? data.astNodeCount : 0,
        symbolTable: Array.isArray(data.symbolTable) ? data.symbolTable : [],
        semanticChecks: Array.isArray(data.semanticChecks) ? data.semanticChecks : [],
        errors: {
          lexical: Array.isArray(data.errors?.lexical) ? data.errors.lexical : [],
          syntax: Array.isArray(data.errors?.syntax) ? data.errors.syntax : [],
          semantic: Array.isArray(data.errors?.semantic) ? data.errors.semantic : []
        },
        tac: data.tac || '',
        tacLineCount: typeof data.tacLineCount === 'number' ? data.tacLineCount : 0,
        phases: data.phases || INITIAL_PHASES,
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
