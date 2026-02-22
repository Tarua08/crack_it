import Editor from '@monaco-editor/react';
import { useApp } from '@/contexts/AppContext';

/**
 * Monaco Editor wrapper with sensible defaults for the coding workspace.
 *
 * Props:
 *  - language  (string)  — language id (python, javascript, java, cpp, etc.)
 *  - value     (string)  — current editor content
 *  - onChange  (fn)      — called with the new value on every edit
 *  - theme     (string)  — optional override; defaults to dark/light from AppContext
 *  - height    (string)  — CSS height, defaults to "100%"
 *  - readOnly  (bool)    — if true the editor is read-only
 */

// Map our language IDs to Monaco language identifiers
const LANGUAGE_MAP = {
  python: 'python',
  javascript: 'javascript',
  typescript: 'typescript',
  java: 'java',
  cpp: 'cpp',
  go: 'go',
  rust: 'rust',
  c: 'c',
};

export default function CodeEditor({
  language = 'python',
  value = '',
  onChange,
  theme: themeProp,
  height = '100%',
  readOnly = false,
}) {
  const { isDark } = useApp();

  const monacoLanguage = LANGUAGE_MAP[language] || language;
  const monacoTheme = themeProp || (isDark ? 'vs-dark' : 'vs');

  const editorOptions = {
    minimap: { enabled: false },
    fontSize: 14,
    fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
    fontLigatures: true,
    tabSize: 4,
    insertSpaces: true,
    wordWrap: 'on',
    lineNumbers: 'on',
    renderLineHighlight: 'line',
    scrollBeyondLastLine: false,
    automaticLayout: true,
    padding: { top: 12, bottom: 12 },
    suggestOnTriggerCharacters: true,
    quickSuggestions: true,
    scrollbar: {
      verticalScrollbarSize: 8,
      horizontalScrollbarSize: 8,
    },
    overviewRulerBorder: false,
    hideCursorInOverviewRuler: true,
    readOnly,
  };

  return (
    <Editor
      height={height}
      language={monacoLanguage}
      theme={monacoTheme}
      value={value}
      onChange={(val) => onChange?.(val || '')}
      options={editorOptions}
      loading={
        <div className="flex items-center justify-center h-full bg-surface-900 dark:bg-surface-950">
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-8 h-8">
              <div className="absolute inset-0 rounded-full border-3 border-surface-700" />
              <div className="absolute inset-0 rounded-full border-3 border-primary-500 border-t-transparent animate-spin" />
            </div>
            <p className="text-xs text-surface-500 font-mono">Loading editor...</p>
          </div>
        </div>
      }
    />
  );
}
