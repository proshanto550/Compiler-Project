import { X } from 'lucide-react';

function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto text-sm text-slate-700 dark:text-slate-300 space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
}

export function DocsModal({ onClose }) {
  return (
    <ModalShell title="Custom Mini Language Reference" onClose={onClose}>
      <div>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Data Types & Keywords</h3>
        <p className="font-mono text-xs bg-slate-100 dark:bg-slate-800 p-2.5 rounded-md">
          Types: int, float, bool &nbsp;|&nbsp; Control: if, else, while &nbsp;|&nbsp; I/O: print(expr); &nbsp;|&nbsp;
          Booleans: true, false
        </p>
      </div>
      <div>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Operators</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>
            <strong>Arithmetic:</strong> <code>+ - * / %</code> and unary <code>-</code>
          </li>
          <li>
            <strong>Relational:</strong> <code>&lt; &gt; &lt;= &gt;= == !=</code>
          </li>
          <li>
            <strong>Logical:</strong> <code>&amp;&amp; || !</code>
          </li>
          <li>
            <strong>Strict Typing:</strong> No implicit conversions between <code>int</code>, <code>float</code>, and{' '}
            <code>bool</code>. <code>if</code> and <code>while</code> conditions must be <code>bool</code>.
          </li>
        </ul>
      </div>
      <div>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Comments & Scoping</h3>
        <p>
          Supports <code>// single-line</code> and <code>/* multi-line */</code> comments. Nested <code>{'{ ... }'}</code>{' '}
          blocks introduce inner lexical scopes with variable shadowing support.
        </p>
      </div>
    </ModalShell>
  );
}

export function AboutModal({ onClose }) {
  return (
    <ModalShell title="About Mini Compiler IDE" onClose={onClose}>
      <p>
        <strong>Mini Compiler</strong> is a web-based IDE built around a custom C, Flex, and Bison compiler front-end.
        Every compilation request is executed by the actual native compiler binary on the backend—no results are
        simulated.
      </p>
      <div>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Compilation Pipeline</h3>
        <p className="font-mono text-xs bg-slate-100 dark:bg-slate-800 p-2.5 rounded-md">
          Source Code → Flex Lexer → Bison Parser → AST → Symbol Table & Semantic Analyzer → TAC Generator
        </p>
      </div>
      <div>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Tech Stack</h3>
        <p>React, Vite, Tailwind CSS, Monaco Editor, Node.js, Express, C, Flex, and GNU Bison.</p>
      </div>
    </ModalShell>
  );
}
