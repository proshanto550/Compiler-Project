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
  ChevronDown
} from 'lucide-react';

const TABS = [
  { id: 'errors', label: 'Errors' },
  { id: 'tokens', label: 'Tokens' },
  { id: 'ast', label: 'Abstract Syntax Tree (AST)' },
  { id: 'symbols', label: 'Symbol Table' },
  { id: 'tac', label: 'Three Address Code (TAC)' },
  { id: 'console', label: 'Console' }
];

function ErrorGroup({ title, badgeClass, errors }) {
  if (!errors.length) return null;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${badgeClass}`}>{title}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{errors.length}</span>
      </div>
      <ul className="space-y-1.5">
        {errors.map((err, idx) => (
          <li
            key={`${title}-${err.line}-${idx}`}
            className="rounded-lg border border-rose-500/30 bg-rose-500/5 dark:bg-rose-950/25 px-3 py-2 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div className="min-w-0 text-xs sm:text-sm">
              <div className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                Line {err.line}
                {err.col ? `, Col ${err.col}` : ''}
              </div>
              <p className="text-slate-700 dark:text-slate-200 mt-0.5 break-words">{err.message}</p>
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

  // Sync with Expand All / Collapse All button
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

export function OutputPanel({ activeTab, onSelectTab, result, isCompiling, onClearOutput }) {
  const [copied, setCopied] = useState(false);
  const [expandSignal, setExpandSignal] = useState(0);

  const totalErrors =
    result.errors.lexical.length + result.errors.syntax.length + result.errors.semantic.length;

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
    <section className="flex flex-col h-full min-h-[340px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
      {/* Header & actions */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-indigo-500" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Compiler Output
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

      {/* 6 Main Tabs */}
      <div className="px-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto bg-slate-50/50 dark:bg-slate-950/30">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
                isActive
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === 'errors' && totalErrors > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  {totalErrors}
                </span>
              )}
              {tab.id === 'tokens' && result.tokens.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-slate-500/15 text-slate-600 dark:text-slate-300">
                  {result.tokens.length}
                </span>
              )}
              {tab.id === 'symbols' && result.symbolTable.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-slate-500/15 text-slate-600 dark:text-slate-300">
                  {result.symbolTable.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 p-4 overflow-auto text-xs sm:text-sm">
        {isCompiling ? (
          <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400 font-mono">
            Running Flex → Bison → AST → Semantic Analyzer → TAC Generator...
          </div>
        ) : activeTab === 'errors' ? (
          result.success === null ? (
            <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
              Click <strong className="mx-1 text-slate-700 dark:text-slate-200">Compile</strong> to inspect errors.
            </div>
          ) : totalErrors === 0 && result.success ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
              <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                No compilation errors detected.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Lexical, syntax, and semantic analysis all succeeded.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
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
        ) : activeTab === 'tokens' ? (
          result.tokens.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
              No tokens to display.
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
          )
        ) : activeTab === 'ast' ? (
          !result.ast ? (
            <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
              {result.success === false
                ? 'AST is unavailable because parsing or semantic analysis failed.'
                : 'Compile a valid program to view its Abstract Syntax Tree.'}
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
          )
        ) : activeTab === 'symbols' ? (
          result.symbolTable.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
              {result.success === false
                ? 'Symbol table is unavailable due to compilation errors.'
                : 'No symbol table entries to display.'}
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
          )
        ) : activeTab === 'tac' ? (
          result.tac ? (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 font-mono text-xs sm:text-sm overflow-x-auto">
              {result.tac.split('\n').map((line, idx) => (
                <div key={idx} className="flex gap-4 leading-6">
                  <span className="w-7 text-right select-none text-slate-400 dark:text-slate-600">{idx + 1}</span>
                  <span className="whitespace-pre">{renderTacLine(line)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
              {result.success === false
                ? 'TAC generation is blocked until all compilation errors are resolved.'
                : 'No Three Address Code generated yet.'}
            </div>
          )
        ) : result.console.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
            Compiler phase logs will appear here after compilation.
          </div>
        ) : (
          <div className="space-y-1.5 font-mono text-xs">
            {result.console.map((entry, idx) => {
              const color =
                entry.level === 'SUCCESS'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : entry.level === 'ERROR'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-sky-600 dark:text-sky-400';
              return (
                <div key={idx} className="leading-relaxed">
                  <span className={`font-semibold mr-2 ${color}`}>[{entry.level}]</span>
                  <span className="text-slate-700 dark:text-slate-200">{entry.message}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
