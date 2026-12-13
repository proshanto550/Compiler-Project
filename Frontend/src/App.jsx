import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { EditorPane } from './components/EditorPane';
import { OutputPanel } from './components/OutputPanel';
import { InfoPanel } from './components/InfoPanel';
import { DocsModal, AboutModal } from './components/Modals';
import { SAMPLE_PROGRAMS } from './data/examples';
import { useCompiler } from './hooks/useCompiler';
import { formatMiniCode } from './utils/formatMiniCode';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [fontSize, setFontSize] = useState(14);
  const [selectedExampleId, setSelectedExampleId] = useState(SAMPLE_PROGRAMS[0].id);
  const [fileName, setFileName] = useState(SAMPLE_PROGRAMS[0].fileName);
  const [code, setCode] = useState(SAMPLE_PROGRAMS[0].code);
  const [activePhase, setActivePhase] = useState('tac');
  const [suppTab, setSuppTab] = useState('console');
  const [showDocs, setShowDocs] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const { result, isCompiling, compile, clearOutput } = useCompiler();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  function handleSelectExample(id) {
    const example = SAMPLE_PROGRAMS.find((ex) => ex.id === id);
    if (!example) return;
    setSelectedExampleId(example.id);
    setFileName(example.fileName);
    setCode(example.code);
    clearOutput();
    setActivePhase('tac');
    setSuppTab('console');
  }

  function handleFormat() {
    setCode((prev) => formatMiniCode(prev));
  }

  function handleClearEditor() {
    setCode('');
    setSelectedExampleId('');
    setFileName('untitled.mini');
  }

  async function handleCompile() {
    const data = await compile(code);
    if (!data) {
      setSuppTab('console');
      return;
    }
    if (data.success) {
      setActivePhase('tac');
      setSuppTab('console');
    } else if (data.errors.lexical.length > 0) {
      setActivePhase('lexical');
      setSuppTab('errors');
    } else if (data.errors.syntax.length > 0) {
      setActivePhase('syntax');
      setSuppTab('errors');
    } else if (data.errors.semantic.length > 0) {
      setActivePhase('semantic');
      setSuppTab('errors');
    } else {
      setSuppTab('console');
    }
  }

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenDocs={() => setShowDocs(true)}
        onOpenAbout={() => setShowAbout(true)}
      />

      <main className="flex-1 min-h-0 p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        <EditorPane
          code={code}
          onChange={setCode}
          fileName={fileName}
          theme={theme}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          examples={SAMPLE_PROGRAMS}
          selectedExampleId={selectedExampleId}
          onSelectExample={handleSelectExample}
          onCompile={handleCompile}
          onFormat={handleFormat}
          onClearEditor={handleClearEditor}
          isCompiling={isCompiling}
        />

        <OutputPanel
          activePhase={activePhase}
          onSelectPhase={setActivePhase}
          suppTab={suppTab}
          onSelectSuppTab={setSuppTab}
          result={result}
          isCompiling={isCompiling}
          onClearOutput={clearOutput}
        />
      </main>

      <InfoPanel sourceCode={code} result={result} isCompiling={isCompiling} />

      {showDocs && <DocsModal onClose={() => setShowDocs(false)} />}
      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
    </div>
  );
}
