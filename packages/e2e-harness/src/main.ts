import { EditorState } from "@codemirror/state";
import { EditorView, basicSetup } from "codemirror";
import { forceParsing } from "@codemirror/language";
import { silkdown } from "@silkdown/core";
import type { SilkdownHarness } from "./types.js";
import "@silkdown/core/theme.css";

const initial = "# Hello\n\nA paragraph with **bold** and *italic*.";

const view = new EditorView({
  state: EditorState.create({
    doc: initial,
    extensions: [basicSetup, silkdown()],
  }),
  parent: document.getElementById("editor")!,
});

const harness: SilkdownHarness = {
  view,
  getValue: () => view.state.doc.toString(),
  setValue: (next) => {
    const len = view.state.doc.length;
    view.dispatch({ changes: { from: 0, to: len, insert: next } });
    // Force a synchronous parse so tests can assert decorations immediately.
    forceParsing(view, view.state.doc.length, 5000);
  },
  setCursor: (offset) => {
    view.dispatch({ selection: { anchor: offset } });
    view.focus();
  },
  ready: true,
};

window.__silkdown = harness;

forceParsing(view, view.state.doc.length, 5000);
