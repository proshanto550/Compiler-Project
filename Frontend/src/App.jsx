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
  const [activeTab, setActiveTab] = useState('compilation');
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
    setActiveTab('compilation');
  }

  function handleCodeChange(newCode) {
    setCode(newCode);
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
      setActiveTab('compilation');
      return;
    }
    if (data.success) {
      setActiveTab('tac');
    } else if (data.lexicalErrors?.length > 0) {
      setActiveTab('lexical');
    } else if (data.syntaxErrors?.length > 0) {
      setActiveTab('syntax');
    } else if (data.semanticErrors?.length > 0) {
      setActiveTab('semantic');
    } else {
      setActiveTab('compilation');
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
          onChange={handleCodeChange}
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
          activeTab={activeTab}
          onSelectTab={setActiveTab}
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
