import type { EditorView } from "@codemirror/view";

export interface SilkdownHarness {
  view: EditorView;
  getValue: () => string;
  setValue: (next: string) => void;
  setCursor: (offset: number) => void;
  ready: true;
}
