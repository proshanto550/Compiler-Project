import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Terminal,
  Copy,
  Check,
  Download,
  Eraser,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  Clock,
  Loader2
} from 'lucide-react';

const PHASE_TABS = [
  { id: 'lexical', num: 1, label: 'Lexical' },
  { id: 'syntax', num: 2, label: 'Syntax' },
  { id: 'ast', num: 3, label: 'AST' },
  { id: 'symbolTable', num: 4, label: 'Symbol Table' },
  { id: 'semantic', num: 5, label: 'Semantic' },
  { id: 'tac', num: 6, label: 'TAC' }
];

function StatusDot({ status }) {
  if (status === 'Completed') {
    return <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Completed" />;
  }
  if (status === 'Failed') {
    return <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" title="Failed" />;
  }
  if (status === 'Running') {
    return <Loader2 className="w-3 h-3 text-amber-500 animate-spin shrink-0" title="Running" />;
  }
  return <span className="w-2 h-2 rounded-full bg-slate-400/50 shrink-0" title="Pending" />;
}

function PhaseStatusPill({ status }) {
  const styles = {
    Completed: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    Failed: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    Running: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    Pending: 'bg-slate-500/15 text-slate-600 dark:text-slate-400'
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${styles[status] || styles.Pending}`}>
      {status}
    </span>
  );
}

function ErrorGroup({ title, badgeClass, errors }) {
  if (!errors.length) return null;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${badgeClass}`}>{title}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{errors.length}</span>
      </div>
      <ul className="space-y-1">
        {errors.map((err, idx) => (
          <li
            key={`${title}-${err.line}-${idx}`}
            className="rounded-md border border-rose-500/30 bg-rose-500/5 dark:bg-rose-950/25 px-2.5 py-1.5 flex items-start gap-2 text-xs"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="font-mono font-semibold text-rose-600 dark:text-rose-400 mr-2">
                Line {err.line}
                {err.col ? `, Col ${err.col}` : ''}
              </span>
              <span className="text-slate-700 dark:text-slate-200 break-words">{err.message}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AstTreeNode({ node, expandSignal, depth = 0 }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children && node.children.length > 0;

  const [lastSignal, setLastSignal] = useState(expandSignal);
  if (expandSignal !== lastSignal) {
    setLastSignal(expandSignal);
    if (expandSignal !== 0) {
      setExpanded(expandSignal > 0);
    }
  }

  return (
    <div className="select-text">
      <div
        className="flex items-center gap-1.5 py-0.5 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800/70"
        style={{ paddingLeft: `${depth * 16 + 4}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            aria-label={expanded ? 'Collapse node' : 'Expand node'}
          >
            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        ) : (
          <span className="w-3.5 inline-block" />
        )}
        <span className="font-mono text-xs text-indigo-600 dark:text-indigo-300">{node.label}</span>
      </div>
      {hasChildren &&
        expanded &&
        node.children.map((child, idx) => (
          <AstTreeNode
            key={`${depth}-${idx}-${child.label}`}
            node={child}
            expandSignal={expandSignal}
            depth={depth + 1}
          />
        ))}
    </div>
  );
}

function renderTacLine(line) {
  if (/^L\d+:$/.test(line)) {
    return <span className="text-amber-500 dark:text-amber-400 font-semibold">{line}</span>;
  }
  if (line.startsWith('ifFalse ')) {
    return <span className="text-purple-600 dark:text-purple-400">{line}</span>;
  }
  if (line.startsWith('goto ')) {
    return <span className="text-sky-600 dark:text-sky-400">{line}</span>;
  }
  if (line.startsWith('print ')) {
    return <span className="text-emerald-600 dark:text-emerald-400">{line}</span>;
  }
  return <span className="text-slate-800 dark:text-slate-100">{line}</span>;
}

export function OutputPanel({
  activePhase,
  onSelectPhase,
  suppTab,
  onSelectSuppTab,
  result,
  isCompiling,
  onClearOutput
}) {
  const [copied, setCopied] = useState(false);
  const [expandSignal, setExpandSignal] = useState(0);

  const totalErrors =
    result.errors.lexical.length + result.errors.syntax.length + result.errors.semantic.length;

  function getPhaseCount(id) {
    if (result.success === null) return null;
    if (id === 'lexical') return result.tokens.length;
    if (id === 'syntax') return result.errors.syntax.length;
    if (id === 'ast') return result.astNodeCount;
    if (id === 'symbolTable') return result.symbolTable.length;
    if (id === 'semantic') return result.errors.semantic.length;
    if (id === 'tac') return result.tacLineCount;
    return null;
  }

  async function handleCopyTac() {
    if (!result.tac) return;
    await navigator.clipboard.writeText(result.tac);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function handleDownloadTac() {
    if (!result.tac) return;
    const blob = new Blob([result.tac + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'output.tac';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="flex flex-col h-full min-h-[360px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
      {/* Header & actions */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-indigo-500" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Compiler Phases
          </span>
          {result.success === true && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3 h-3" />
              Success
            </span>
          )}
          {result.success === false && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <XCircle className="w-3 h-3" />
              Failed
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyTac}
            disabled={!result.tac}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy TAC'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTac}
            disabled={!result.tac}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download TAC</span>
          </button>

          <button
            type="button"
            onClick={onClearOutput}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Clear Output</span>
          </button>
        </div>
      </div>

      {/* Six Numbered Phase Tabs */}
      <div className="px-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto bg-slate-50/50 dark:bg-slate-950/30">
        {PHASE_TABS.map((tab) => {
          const isActive = activePhase === tab.id;
          const status = result.phases[tab.id] || 'Pending';
          const count = getPhaseCount(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectPhase(tab.id)}
              className={`px-2.5 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
                isActive
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-500/5'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <StatusDot status={status} />
              <span>
                {tab.num}. {tab.label}
              </span>
              {count !== null && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-slate-500/15 text-slate-600 dark:text-slate-300">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Phase Viewport */}
      <div className="flex-1 min-h-0 p-4 overflow-auto text-xs sm:text-sm">
        {isCompiling ? (
          <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400 font-mono">
            Running Flex → Bison → AST → Symbol Table → Semantic → TAC...
          </div>
        ) : activePhase === 'lexical' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Technology: <strong className="text-slate-700 dark:text-slate-200">Flex</strong> &nbsp;|&nbsp; Total
                Tokens: <strong className="text-slate-700 dark:text-slate-200">{result.tokens.length}</strong>
              </span>
              <PhaseStatusPill status={result.phases.lexical} />
            </div>

            {result.errors.lexical.length > 0 && (
              <ErrorGroup
                title="Lexical Errors"
                badgeClass="bg-amber-500/15 text-amber-600 dark:text-amber-400"
                errors={result.errors.lexical}
              />
            )}

            {result.tokens.length === 0 ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                Compile a program to inspect the Flex token stream.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Token Type</th>
                      <th className="px-3 py-2 font-semibold">Lexeme</th>
                      <th className="px-3 py-2 font-semibold">Line</th>
                      <th className="px-3 py-2 font-semibold">Column</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {result.tokens.map((tok, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-1.5 text-indigo-600 dark:text-indigo-400">{tok.type}</td>
                        <td className="px-3 py-1.5 text-slate-800 dark:text-slate-100">{tok.lexeme}</td>
                        <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{tok.line}</td>
                        <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{tok.col}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activePhase === 'syntax' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Technology: <strong className="text-slate-700 dark:text-slate-200">GNU Bison (LALR(1))</strong>
              </span>
              <PhaseStatusPill status={result.phases.syntax} />
            </div>

            {result.phases.syntax === 'Pending' ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
                <Clock className="w-6 h-6 opacity-60" />
                <span>
                  {result.errors.lexical.length > 0
                    ? 'Syntax analysis halted because lexical errors were found.'
                    : 'Compile a program to validate syntax against the CFG.'}
                </span>
              </div>
            ) : result.errors.syntax.length > 0 ? (
              <ErrorGroup
                title="Syntax Errors"
                badgeClass="bg-rose-500/15 text-rose-600 dark:text-rose-400"
                errors={result.errors.syntax}
              />
            ) : (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Syntax analysis succeeded (0 syntax errors).
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Token stream validated against the custom language CFG with operator precedence and
                    dangling-else rules.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : activePhase === 'ast' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total AST Nodes: <strong className="text-slate-700 dark:text-slate-200">{result.astNodeCount}</strong>
              </span>
              <PhaseStatusPill status={result.phases.ast} />
            </div>

            {!result.ast ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                {result.success === false
                  ? 'AST was not constructed because lexical or syntax analysis failed.'
                  : 'Compile a valid program to inspect its Abstract Syntax Tree.'}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setExpandSignal((s) => (s > 0 ? s + 1 : 1))}
                    className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandSignal((s) => (s < 0 ? s - 1 : -1))}
                    className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Collapse All
                  </button>
                </div>
                <AstTreeNode node={result.ast} expandSignal={expandSignal} />
              </div>
            )}
          </div>
        ) : activePhase === 'symbolTable' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Declared Symbols:{' '}
                <strong className="text-slate-700 dark:text-slate-200">{result.symbolTable.length}</strong>
              </span>
              <PhaseStatusPill status={result.phases.symbolTable} />
            </div>

            {result.phases.symbolTable === 'Pending' ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                Symbol table is unavailable until lexical and syntax analysis succeed.
              </div>
            ) : result.symbolTable.length === 0 ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                No variables declared in this program.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Variable Name</th>
                      <th className="px-3 py-2 font-semibold">Data Type</th>
                      <th className="px-3 py-2 font-semibold">Scope</th>
                      <th className="px-3 py-2 font-semibold">Declaration Line</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {result.symbolTable.map((sym, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-1.5 text-slate-800 dark:text-slate-100 font-medium">{sym.name}</td>
                        <td className="px-3 py-1.5 text-emerald-600 dark:text-emerald-400">{sym.type}</td>
                        <td className="px-3 py-1.5 text-slate-600 dark:text-slate-300">
                          {sym.scopeLevel === 0 ? 'Global (0)' : `Block (level ${sym.scopeLevel}, id ${sym.scopeId})`}
                        </td>
                        <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{sym.line}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activePhase === 'semantic' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Semantic Errors:{' '}
                <strong className="text-slate-700 dark:text-slate-200">{result.errors.semantic.length}</strong>
              </span>
              <PhaseStatusPill status={result.phases.semantic} />
            </div>

            {result.phases.semantic === 'Pending' ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                Semantic analysis runs after syntax analysis and AST construction succeed.
              </div>
            ) : (
              <>
                {result.semanticChecks.length > 0 && (
                  <ul className="space-y-1.5">
                    {result.semanticChecks.map((chk, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs"
                      >
                        <span className="text-slate-700 dark:text-slate-200">{chk.name}</span>
                        {chk.passed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Passed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                            <XCircle className="w-3.5 h-3.5" />
                            Failed
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {result.errors.semantic.length > 0 && (
                  <ErrorGroup
                    title="Semantic Errors"
                    badgeClass="bg-purple-500/15 text-purple-600 dark:text-purple-400"
                    errors={result.errors.semantic}
                  />
                )}
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                TAC Instructions: <strong className="text-slate-700 dark:text-slate-200">{result.tacLineCount}</strong>
              </span>
              <PhaseStatusPill status={result.phases.tac} />
            </div>

            {result.tac ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 font-mono text-xs sm:text-sm overflow-x-auto">
                {result.tac.split('\n').map((line, idx) => (
                  <div key={idx} className="flex gap-4 leading-6">
                    <span className="w-7 text-right select-none text-slate-400 dark:text-slate-600">{idx + 1}</span>
                    <span className="whitespace-pre">{renderTacLine(line)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                {result.success === false
                  ? 'TAC generation is blocked until all compilation errors are resolved.'
                  : 'Compile a valid program to generate Three Address Code.'}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Supplementary Global Errors & Console */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex flex-col max-h-48">
        <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectSuppTab('errors')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              suppTab === 'errors'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <span>Errors</span>
            {totalErrors > 0 && (
              <span className="px-1.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                {totalErrors}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSuppTab('console')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              suppTab === 'console'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Console
          </button>
        </div>

        <div className="p-3 overflow-auto text-xs space-y-2">
          {suppTab === 'errors' ? (
            result.success === null ? (
              <p className="text-slate-500 dark:text-slate-400">No compilation run yet.</p>
            ) : totalErrors === 0 && result.success ? (
              <p className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                No lexical, syntax, or semantic errors.
              </p>
            ) : (
              <div className="space-y-2.5">
                <ErrorGroup
                  title="Lexical Errors"
                  badgeClass="bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  errors={result.errors.lexical}
                />
                <ErrorGroup
                  title="Syntax Errors"
                  badgeClass="bg-rose-500/15 text-rose-600 dark:text-rose-400"
                  errors={result.errors.syntax}
                />
                <ErrorGroup
                  title="Semantic Errors"
                  badgeClass="bg-purple-500/15 text-purple-600 dark:text-purple-400"
                  errors={result.errors.semantic}
                />
              </div>
            )
          ) : result.console.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400 font-mono">
              Compiler pipeline logs will appear here.
            </p>
          ) : (
            <div className="space-y-1 font-mono">
              {result.console.map((entry, idx) => {
                const color =
                  entry.level === 'SUCCESS'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : entry.level === 'ERROR'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-sky-600 dark:text-sky-400';
                return (
                  <div key={idx}>
                    <span className={`font-semibold mr-2 ${color}`}>[{entry.level}]</span>
                    <span className="text-slate-700 dark:text-slate-200">{entry.message}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
