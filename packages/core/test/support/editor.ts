import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { silkdown } from "../../src/index.js";

export function mountSilkdown(doc: string): EditorView {
  return new EditorView({
    state: EditorState.create({ doc, extensions: [silkdown()] }),
    parent: document.body,
  });
}
