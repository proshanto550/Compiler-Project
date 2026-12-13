import Editor from '@monaco-editor/react';
import {
  Play,
  Loader2,
  Trash2,
  Wand2,
  FileCode2,
  Minus,
  Plus
} from 'lucide-react';
import { registerMiniLanguage } from '../utils/monacoMiniLanguage';

export function EditorPane({
  code,
  onChange,
  fileName,
  theme,
  fontSize,
  onFontSizeChange,
  examples,
  selectedExampleId,
  onSelectExample,
  onCompile,
  onFormat,
  onClearEditor,
  isCompiling
}) {
  function handleBeforeMount(monaco) {
    registerMiniLanguage(monaco);
  }

  function handleMount(editor, monaco) {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      onCompile();
    });
  }

  return (
    <section className="flex flex-col h-full min-h-[340px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
      {/* Toolbar */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="w-4 h-4 text-indigo-500 shrink-0" />
          <span className="text-xs font-mono font-medium text-slate-700 dark:text-slate-200 truncate">
            {fileName}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Example selector */}
          <select
            aria-label="Load Example"
            value={selectedExampleId}
            onChange={(e) => onSelectExample(e.target.value)}
            className="h-8 px-2.5 rounded-md text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 max-w-[220px]"
          >
            <option value="" disabled>
              Load Example...
            </option>
            <optgroup label="Valid Programs">
              {examples
                .filter((ex) => ex.category === 'Valid')
                .map((ex) => (
                  <option key={ex.id} value={ex.id} title={ex.description}>
                    {ex.name}
                  </option>
                ))}
            </optgroup>
            <optgroup label="Invalid Programs">
              {examples
                .filter((ex) => ex.category === 'Invalid')
                .map((ex) => (
                  <option key={ex.id} value={ex.id} title={ex.description}>
                    {ex.name}
                  </option>
                ))}
            </optgroup>
          </select>

          {/* Font size controls */}
          <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 h-8">
            <button
              type="button"
              onClick={() => onFontSizeChange(Math.max(11, fontSize - 1))}
              title="Decrease font size"
              className="px-2 h-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-l-md transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 select-none">
              {fontSize}px
            </span>
            <button
              type="button"
              onClick={() => onFontSizeChange(Math.min(24, fontSize + 1))}
              title="Increase font size"
              className="px-2 h-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-r-md transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onFormat}
            title="Format indentation"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Format</span>
          </button>

          <button
            type="button"
            onClick={onClearEditor}
            title="Clear editor"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Clear</span>
          </button>

          <button
            type="button"
            onClick={onCompile}
            disabled={isCompiling}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white shadow-sm transition-colors"
          >
            {isCompiling ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Compiling...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Compile</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="flex-1 min-h-[280px]">
        <Editor
          height="100%"
          language="mini"
          theme={theme === 'dark' ? 'vs-dark' : 'light'}
          value={code}
          onChange={(val) => onChange(val ?? '')}
          beforeMount={handleBeforeMount}
          onMount={handleMount}
          options={{
            fontSize,
            fontFamily: '"JetBrains Mono", Consolas, monospace',
            minimap: { enabled: false },
            lineNumbers: 'on',
            renderLineHighlight: 'all',
            matchBrackets: 'always',
            autoIndent: 'full',
            tabSize: 4,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 12, bottom: 12 }
          }}
        />
      </div>
    </section>
  );
}
