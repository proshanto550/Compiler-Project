import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Terminal,
  Copy,
  Check,
  Download,
  Eraser,
  AlertTriangle
} from 'lucide-react';

const TABS = [
  { id: 'compilation', label: 'Compilation' },
  { id: 'lexical', label: 'Lexical Errors' },
  { id: 'syntax', label: 'Syntax Errors' },
  { id: 'semantic', label: 'Semantic Errors' },
  { id: 'tac', label: 'Three Address Code (TAC)' }
];

function ErrorList({ errors, emptyLabel }) {
  if (!errors.length) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center py-10 text-slate-500 dark:text-slate-400">
        <CheckCircle2 className="w-7 h-7 text-emerald-500 mb-2 opacity-80" />
        <p className="text-sm font-medium">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {errors.map((err, idx) => (
        <li
          key={`${err.line}-${idx}`}
          className="rounded-lg border border-rose-500/30 bg-rose-500/5 dark:bg-rose-950/25 px-3 py-2.5 flex items-start gap-2.5"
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
  );
}

export function OutputPanel({
  activeTab,
  onSelectTab,
  result,
  isCompiling,
  onClearOutput
}) {
  const [copied, setCopied] = useState(false);

  const badgeCounts = {
    lexical: result.lexicalErrors.length,
    syntax: result.syntaxErrors.length,
    semantic: result.semanticErrors.length
  };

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
            Output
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

      {/* Tabs */}
      <div className="px-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto bg-slate-50/50 dark:bg-slate-950/30">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const count = badgeCounts[tab.id];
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
              {typeof count === 'number' && count > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 p-4 overflow-auto font-mono text-xs sm:text-sm">
        {isCompiling ? (
          <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
            Running Flex → Bison → Semantic Analyzer → TAC Generator...
          </div>
        ) : activeTab === 'compilation' ? (
          result.success === null ? (
            <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400 font-sans text-sm">
              Click <strong className="mx-1 text-slate-700 dark:text-slate-200">Compile</strong> (or press{' '}
              <kbd className="mx-1 px-1.5 py-0.5 text-xs rounded bg-slate-200 dark:bg-slate-800">Ctrl+Enter</kbd>) to
              compile your code.
            </div>
          ) : (
            <pre
              className={`whitespace-pre-wrap break-words leading-relaxed ${
                result.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {result.compilationOutput}
            </pre>
          )
        ) : activeTab === 'lexical' ? (
          <ErrorList errors={result.lexicalErrors} emptyLabel="No lexical errors detected." />
        ) : activeTab === 'syntax' ? (
          <ErrorList errors={result.syntaxErrors} emptyLabel="No syntax errors detected." />
        ) : activeTab === 'semantic' ? (
          <ErrorList errors={result.semanticErrors} emptyLabel="No semantic errors detected." />
        ) : result.tac ? (
          <pre className="whitespace-pre text-slate-800 dark:text-slate-100 leading-relaxed">{result.tac}</pre>
        ) : (
          <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400 font-sans text-sm">
            {result.success === false
              ? 'TAC generation is blocked until all compilation errors are resolved.'
              : 'No Three Address Code generated yet.'}
          </div>
        )}
      </div>
    </section>
  );
}
