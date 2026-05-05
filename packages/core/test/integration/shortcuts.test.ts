import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView, runScopeHandlers } from "@codemirror/view";
import { undo } from "@codemirror/commands";
import { silkdown } from "../../src/index.js";

function mount(doc: string): EditorView {
  return new EditorView({
    state: EditorState.create({ doc, extensions: [silkdown()] }),
    parent: document.body,
  });
}

function press(view: EditorView, key: string, modifier: "Ctrl" | "Meta" = "Ctrl"): void {
  const init: KeyboardEventInit = {
    key,
    bubbles: true,
    cancelable: true,
    ctrlKey: modifier === "Ctrl",
    metaKey: modifier === "Meta",
  };
  const ev = new KeyboardEvent("keydown", init);
  runScopeHandlers(view, ev, "editor");
}

describe("Mod-B (StrongEmphasis toggle)", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("wraps the current selection in ** markers when the selection is non-empty plain text", () => {
    view = mount("hello");
    view.dispatch({ selection: EditorSelection.range(0, 5) });
    press(view, "b");
    expect(view.state.doc.toString()).toBe("**hello**");
  });

  it("unwraps the surrounding **bold** span when the cursor is inside it (no explicit selection)", () => {
    view = mount("**hello**");
    view.dispatch({ selection: EditorSelection.cursor(4) });
    press(view, "b");
    expect(view.state.doc.toString()).toBe("hello");
  });

  it("expands to the surrounding word and wraps it when the cursor sits inside a plain word", () => {
    view = mount("hello world");
    view.dispatch({ selection: EditorSelection.cursor(7) });
    press(view, "b");
    expect(view.state.doc.toString()).toBe("hello **world**");
  });

  it("inserts paired markers and centers the cursor between them when invoked on whitespace", () => {
    view = mount("hello  world");
    view.dispatch({ selection: EditorSelection.cursor(6) });
    press(view, "b");
    expect(view.state.doc.toString(), "doc should contain empty paired markers").toBe(
      "hello **** world",
    );
    expect(
      view.state.selection.main.head,
      "cursor should land between the two pairs of markers (offset 8 = after the opening **)",
    ).toBe(8);
  });

  it("does not modify the doc when the editor is read-only", () => {
    view = new EditorView({
      state: EditorState.create({
        doc: "hello",
        extensions: [silkdown(), EditorState.readOnly.of(true)],
      }),
      parent: document.body,
    });
    view.dispatch({ selection: EditorSelection.range(0, 5) });
    press(view, "b");
    expect(view.state.doc.toString()).toBe("hello");
  });

  it("forms its own undo step so undo restores the pre-wrap text in a single hop", () => {
    view = mount("hello");
    view.dispatch({ selection: EditorSelection.range(0, 5) });
    press(view, "b");
    expect(view.state.doc.toString(), "Mod-B should produce **hello**").toBe("**hello**");
    undo(view);
    expect(view.state.doc.toString(), "undo should restore the original 'hello'").toBe("hello");
  });
});

describe("Mod-I (Emphasis toggle)", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("wraps the current selection in single * markers", () => {
    view = mount("hello");
    view.dispatch({ selection: EditorSelection.range(0, 5) });
    press(view, "i");
    expect(view.state.doc.toString()).toBe("*hello*");
  });

  it("unwraps the surrounding *italic* span when the cursor is inside it", () => {
    view = mount("*hello*");
    view.dispatch({ selection: EditorSelection.cursor(3) });
    press(view, "i");
    expect(view.state.doc.toString()).toBe("hello");
  });
});

describe("Mod-` (InlineCode toggle)", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("wraps the current selection in backticks", () => {
    view = mount("code");
    view.dispatch({ selection: EditorSelection.range(0, 4) });
    press(view, "`");
    expect(view.state.doc.toString()).toBe("`code`");
  });

  it("unwraps the surrounding `code` span when the cursor is inside it", () => {
    view = mount("`code`");
    view.dispatch({ selection: EditorSelection.cursor(3) });
    press(view, "`");
    expect(view.state.doc.toString()).toBe("code");
  });
});
