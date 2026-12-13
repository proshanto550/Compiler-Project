export function InfoPanel({ sourceCode, result, isCompiling }) {
  const totalLines = sourceCode === '' ? 0 : sourceCode.replace(/\r\n/g, '\n').split('\n').length;
  const totalErrors =
    result.errors.lexical.length + result.errors.syntax.length + result.errors.semantic.length;

  let statusText = 'Ready';
  let statusColor = 'text-slate-600 dark:text-slate-300';
  if (isCompiling) {
    statusText = 'Compiling...';
    statusColor = 'text-amber-500';
  } else if (result.success === true) {
    statusText = 'Success';
    statusColor = 'text-emerald-600 dark:text-emerald-400';
  } else if (result.success === false) {
    statusText = 'Failed';
    statusColor = 'text-rose-600 dark:text-rose-400';
  }

  return (
    <footer className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 px-4 py-2 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <span>
          <strong className="text-slate-700 dark:text-slate-200 font-medium">Compiler:</strong> Flex + Bison + C
        </span>
        <span>
          <strong className="text-slate-700 dark:text-slate-200 font-medium">Language:</strong> Custom Mini Language
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono">
        <span>
          Status: <strong className={statusColor}>{statusText}</strong>
        </span>
        <span>
          Lines: <strong className="text-slate-700 dark:text-slate-200">{totalLines}</strong>
        </span>
        <span>
          Errors: <strong className="text-slate-700 dark:text-slate-200">{totalErrors}</strong>
        </span>
        <span>
          Duration:{' '}
          <strong className="text-slate-700 dark:text-slate-200">
            {result.executionTime !== null ? `${result.executionTime} ms` : '—'}
          </strong>
        </span>
      </div>
    </footer>
  );
}
