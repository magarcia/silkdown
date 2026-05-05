import { useCallback, useRef, useState } from "react";
import { SilkdownEditor, type SilkdownHandle } from "@silkdown/react";
import seed from "./seed.md?raw";

type Theme = "light" | "dark" | "custom";
const THEMES: Theme[] = ["light", "dark", "custom"];

type Mode = "controlled" | "ref";
const REF_RESET_DOC = "# Reset doc\n\nReplaced via the imperative `ref.setValue` call.\n";

export function App() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mode, setMode] = useState<Mode>("controlled");

  const cycleTheme = useCallback(
    () => setTheme((t) => THEMES[(THEMES.indexOf(t) + 1) % THEMES.length] ?? "light"),
    [],
  );
  const toggleMode = useCallback(
    () => setMode((m) => (m === "controlled" ? "ref" : "controlled")),
    [],
  );

  return (
    <div className={`app theme-${theme}`}>
      <header className="toolbar">
        <div className="toolbar-inner">
          <h1>Silkdown</h1>
          <div className="actions">
            <button type="button" onClick={cycleTheme}>
              Theme: {theme}
            </button>
            <button type="button" onClick={toggleMode} aria-pressed={mode === "ref"}>
              Mode: {mode}
            </button>
          </div>
        </div>
      </header>

      <main className="page">{mode === "controlled" ? <ControlledDemo /> : <RefDemo />}</main>
    </div>
  );
}

function ControlledDemo() {
  const [value, setValue] = useState<string>(seed);
  const [showSource, setShowSource] = useState(false);

  const reset = useCallback(() => setValue(seed), []);
  const clear = useCallback(() => setValue(""), []);

  return (
    <>
      <section className="mode-actions" aria-label="Controlled-mode actions">
        <button type="button" onClick={reset}>
          Reset
        </button>
        <button type="button" onClick={clear}>
          Clear
        </button>
        <button type="button" onClick={() => setShowSource((s) => !s)} aria-pressed={showSource}>
          {showSource ? "Hide source" : "Show source"}
        </button>
      </section>

      <article className="document">
        <SilkdownEditor value={value} onChange={setValue} className="editor-host" />
      </article>

      {showSource && (
        <aside className="source-panel">
          <header className="source-header">Source</header>
          <pre className="source">{value}</pre>
        </aside>
      )}
    </>
  );
}

function RefDemo() {
  const editorRef = useRef<SilkdownHandle | null>(null);
  const [lastRead, setLastRead] = useState<string | null>(null);

  const readSource = useCallback(() => {
    const next = editorRef.current?.getValue() ?? "";
    setLastRead(next);
  }, []);

  const replaceDoc = useCallback(() => {
    editorRef.current?.setValue(REF_RESET_DOC);
  }, []);

  return (
    <>
      <section className="mode-actions" aria-label="Ref-imperative actions">
        <button type="button" onClick={readSource}>
          Read source
        </button>
        <button type="button" onClick={replaceDoc}>
          Replace with reset doc
        </button>
      </section>

      <article className="document">
        <SilkdownEditor ref={editorRef} value={seed} className="editor-host" />
      </article>

      {lastRead !== null && (
        <aside className="source-panel">
          <header className="source-header">Last ref.getValue()</header>
          <pre className="source">{lastRead}</pre>
        </aside>
      )}
    </>
  );
}
