import { describe, it, expect, beforeEach, afterEach, assert } from "vitest";
import { EditorSelection } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { cursorCharLeft, cursorCharRight, undo } from "@codemirror/commands";
import { syntaxTree } from "@codemirror/language";
import { mountSilkdown } from "../support/editor.js";

describe("inline reveal — bold (StrongEmphasis)", () => {
  let view: EditorView | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("renders the bold word and hides the ** markers when the cursor is on a different line", () => {
    view = mountSilkdown("hello\n**world**\ndone");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text, "the styled content should still be visible").toContain("world");
    expect(text, "the markers should be hidden when the cursor is off-line").not.toContain("**");
  });

  it("reveals the ** markers in the source when the cursor moves onto the bold line", () => {
    view = mountSilkdown("hello\n**world**\ndone");
    const insideBold = "hello\n**w".length;
    view.dispatch({ selection: { anchor: insideBold } });
    expect(view.dom.textContent).toContain("**world**");
  });

  it("tags the revealed ** markers with the .sd-mark class so they can be styled muted", () => {
    view = mountSilkdown("**hello**");
    view.dispatch({ selection: { anchor: 4 } });
    expect(view.dom.querySelectorAll(".sd-mark").length).toBe(2);
  });

  it("does not emit any .sd-mark for ** when the cursor is off the bold line (markers hidden)", () => {
    view = mountSilkdown("**hello**\nplain");
    view.dispatch({ selection: { anchor: "**hello**\n".length } });
    expect(view.dom.querySelector(".sd-mark")).toBeNull();
  });

  it("steps the cursor through the revealed ** characters one by one (not as a single atomic span)", () => {
    view = mountSilkdown("abc**bold**def");
    view.dispatch({ selection: { anchor: 6 } });
    expect(view.state.selection.main.head, "starting position").toBe(6);

    cursorCharRight(view);
    expect(view.state.selection.main.head, "ArrowRight should advance one character").toBe(7);

    cursorCharLeft(view);
    expect(view.state.selection.main.head, "ArrowLeft should step back one character").toBe(6);
  });
});

describe("inline reveal — italic (Emphasis)", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("hides the * markers when the cursor is off the italic line", () => {
    view = mountSilkdown("plain\n*italic*\nplain");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text).toContain("italic");
    expect(text, "* markers should be hidden off-line").not.toContain("*italic*");
  });

  it("reveals the *italic* source when the cursor moves onto the italic line", () => {
    view = mountSilkdown("plain\n*italic*\nplain");
    view.dispatch({ selection: { anchor: "plain\n*it".length } });
    expect(view.dom.textContent).toContain("*italic*");
  });
});

describe("inline reveal — strikethrough", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("hides the ~~ markers when the cursor is off the strikethrough line", () => {
    view = mountSilkdown("plain\n~~gone~~\nplain");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text).toContain("gone");
    expect(text).not.toContain("~~");
  });

  it("reveals the ~~gone~~ source when the cursor moves onto the strikethrough line", () => {
    view = mountSilkdown("plain\n~~gone~~\nplain");
    view.dispatch({ selection: { anchor: "plain\n~~g".length } });
    expect(view.dom.textContent).toContain("~~gone~~");
  });

  it("applies the .sd-strike class to strikethrough spans", () => {
    view = mountSilkdown("plain\n~~gone~~\nplain");
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector(".sd-strike")).not.toBeNull();
  });
});

describe("inline reveal — inline code", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("hides the backticks when the cursor is off the inline-code line", () => {
    view = mountSilkdown("plain\n`code`\nplain");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text).toContain("code");
    expect(text).not.toContain("`code`");
  });

  it("reveals the `code` source when the cursor moves onto the inline-code line", () => {
    view = mountSilkdown("plain\n`code`\nplain");
    view.dispatch({ selection: { anchor: "plain\n`c".length } });
    expect(view.dom.textContent).toContain("`code`");
  });

  it("applies the .sd-code class to inline code spans", () => {
    view = mountSilkdown("plain\n`code`\nplain");
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector(".sd-code")).not.toBeNull();
  });
});

describe("inline reveal — nested emphasis", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("hides every * marker for ***bold italic*** when the cursor is off the line", () => {
    view = mountSilkdown("plain\n***bold italic***\nplain");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text, "the styled phrase should still be visible").toContain("bold italic");
    expect(text, "no * markers should leak through").not.toContain("*");
  });

  it("applies both .sd-strong and .sd-em classes to ***bold italic*** off-line", () => {
    view = mountSilkdown("plain\n***bold italic***\nplain");
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector(".sd-strong"), "missing .sd-strong").not.toBeNull();
    expect(view.dom.querySelector(".sd-em"), "missing .sd-em").not.toBeNull();
  });

  it("hides both the > marker and the **bold** markers when bold lives inside a blockquote", () => {
    view = mountSilkdown("plain\n> a **bold** word inside a quote\nplain");
    view.dispatch({ selection: { anchor: 0 } });

    expect(view.dom.querySelector(".sd-strong")).not.toBeNull();
    const text = view.dom.textContent ?? "";
    expect(text, "the bold markers should be hidden along with the > marker").not.toContain(
      "**bold**",
    );
    expect(text, "the bold word should remain visible").toContain("bold");
  });
});

describe("multi-cursor reveal", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("reveals the ** markers on each line that hosts a cursor when multi-cursor is active", () => {
    const doc = "**a**\nplain\n**b**\nplain";
    view = mountSilkdown(doc);
    const cursorOnLine1 = doc.indexOf("a");
    const cursorOnLine3 = doc.indexOf("b");
    view.dispatch({
      selection: EditorSelection.create([
        EditorSelection.cursor(cursorOnLine1),
        EditorSelection.cursor(cursorOnLine3),
      ]),
    });

    const text = view.dom.textContent ?? "";
    expect(text, "first bold span should be revealed").toContain("**a**");
    expect(text, "second bold span should be revealed").toContain("**b**");
  });

  it("hides every ** when the sole cursor sits on an unrelated middle line", () => {
    const doc = "**a**\nplain\n**b**\nplain";
    view = mountSilkdown(doc);
    const cursorOnMiddleLine = "**a**\npl".length;
    view.dispatch({ selection: { anchor: cursorOnMiddleLine } });

    const text = view.dom.textContent ?? "";
    expect(text, "first bold's markers should be hidden").not.toContain("**a**");
    expect(text, "second bold's markers should be hidden").not.toContain("**b**");
    // The bold text content is still rendered, just unmarkered.
    expect(text).toContain("a");
    expect(text).toContain("b");
  });
});

describe("undo with silkdown alone (no basicSetup)", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("undoes a manually-dispatched Cmd+B-style wrap in one hop because silkdown bundles its own history extension", () => {
    view = mountSilkdown("hello");
    view.dispatch({
      changes: [
        { from: 0, insert: "**" },
        { from: 5, insert: "**" },
      ],
      selection: EditorSelection.range(2, 7),
      userEvent: "format.silkdown",
    });
    expect(view.state.doc.toString(), "after wrap").toBe("**hello**");

    undo(view);
    expect(view.state.doc.toString(), "after undo").toBe("hello");
  });
});

describe("list rendering", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("applies .sd-list-item line class to every line of a bullet list", () => {
    view = mountSilkdown("- one\n- two\n");
    expect(view.dom.querySelectorAll(".sd-list-item").length).toBeGreaterThanOrEqual(2);
  });

  it("renders [ ] / [x] task markers as <input type=checkbox> widgets reflecting the source state", () => {
    view = mountSilkdown("- [ ] open\n- [x] done\n");
    const checkboxes = view.dom.querySelectorAll<HTMLInputElement>(".sd-task-checkbox");

    expect(checkboxes.length, "expected one checkbox per task line").toBe(2);
    expect(checkboxes[0]?.checked, "first task is '[ ]' — should be unchecked").toBe(false);
    expect(checkboxes[1]?.checked, "second task is '[x]' — should be checked").toBe(true);
  });

  it("flips the source text from '- [ ] task' to '- [x] task' when the checkbox is clicked", () => {
    view = mountSilkdown("- [ ] task\n");
    const cb = view.dom.querySelector<HTMLInputElement>(".sd-task-checkbox");
    assert(cb, "task list should have rendered a checkbox widget");

    cb.click();

    expect(view.state.doc.toString()).toBe("- [x] task\n");
  });
});

describe("link rendering", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("hides the URL portion and renders the label as a clickable .sd-link when the cursor is off the line", () => {
    view = mountSilkdown("hello\n[Anthropic](https://anthropic.com)\nworld");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text, "label should be visible").toContain("Anthropic");
    expect(text, "URL should be hidden off-line").not.toContain("https://anthropic.com");

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, ".sd-link should be present for an off-line link");
    expect(link.getAttribute("data-href")).toBe("https://anthropic.com");
  });

  it("reveals the (URL) source in place when the cursor is on the link line", () => {
    view = mountSilkdown("[Anthropic](https://anthropic.com)");
    view.dispatch({ selection: { anchor: 5 } });
    expect(view.dom.textContent).toContain("(https://anthropic.com)");
  });

  it("does not render a .sd-link for a javascript: URL (URL policy rejection)", () => {
    view = mountSilkdown("[bad](javascript:alert(1))\n");
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector(".sd-link")).toBeNull();
  });
});

describe("image rendering", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("renders an <img> widget with the URL and alt text when the cursor is off the image line", () => {
    view = mountSilkdown("plain\n![logo](https://example.com/logo.png)\nplain");
    view.dispatch({ selection: { anchor: 0 } });

    const img = view.dom.querySelector<HTMLImageElement>("img.sd-image-widget");
    assert(img, "image widget should be present off-line");
    expect(img.alt, "alt should mirror the markdown alt text").toBe("logo");
    expect(img.src, "src should be the policy-accepted URL").toBe("https://example.com/logo.png");
  });

  it("does not render an <img> widget for a javascript: URL (URL policy rejection)", () => {
    view = mountSilkdown("plain\n![x](javascript:alert(1))\nplain");
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector("img.sd-image-widget")).toBeNull();
  });
});

describe("horizontal rule rendering", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("replaces the --- source with a .sd-hr-rendered placeholder when the cursor is off the line", () => {
    view = mountSilkdown("text\n\n---\n\ntext");
    view.dispatch({ selection: { anchor: 0 } });

    const hr = view.dom.querySelector(".sd-hr-rendered");
    assert(hr, ".sd-hr-rendered should be rendered when the cursor is off the rule line");
    expect(
      hr.textContent ?? "",
      "the placeholder element should not contain the literal --- source",
    ).not.toContain("-");
  });

  it("reveals the --- source and removes the placeholder when the cursor is on the rule line", () => {
    view = mountSilkdown("text\n\n---\n\ntext");
    view.dispatch({ selection: { anchor: "text\n\n--".length } });

    expect(view.dom.textContent, "source markers should be visible on the active line").toContain(
      "---",
    );
    expect(
      view.dom.querySelector(".sd-hr-rendered"),
      ".sd-hr-rendered placeholder should not coexist with the revealed source",
    ).toBeNull();
  });
});

describe("blockquote reveal", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("hides the > marker when the cursor is off the blockquote line", () => {
    view = mountSilkdown("plain\n> quoted\nplain");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text).toContain("quoted");
    // Strip the word "quoted" itself from the comparison so we can assert the
    // > marker doesn't leak through anywhere else in the visible content.
    expect(
      text.replace(/quoted/g, ""),
      "no > marker should remain when the cursor is off-line",
    ).not.toContain(">");
  });

  it("reveals the > marker in the source when the cursor moves onto the blockquote line", () => {
    view = mountSilkdown("plain\n> quoted\nplain");
    view.dispatch({ selection: { anchor: "plain\n> q".length } });
    expect(view.dom.textContent).toContain("> quoted");
  });

  it("applies the .sd-blockquote line class to the blockquote line", () => {
    view = mountSilkdown("plain\n> quoted\nplain");
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector(".sd-blockquote")).not.toBeNull();
  });
});

describe("heading reveal (ATX)", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("hides the leading # marker when the cursor is off the heading line, leaving just the heading text", () => {
    view = mountSilkdown("# Hello\nworld");
    view.dispatch({ selection: { anchor: "# Hello\n".length } });

    const text = view.dom.textContent ?? "";
    expect(text).toContain("Hello");
    expect(
      text.trimStart().startsWith("Hello"),
      "after trimming whitespace, visible text should start with 'Hello' (no leading '#')",
    ).toBe(true);
  });

  it("reveals the # source when the cursor moves onto the heading line", () => {
    view = mountSilkdown("# Hello\nworld");
    view.dispatch({ selection: { anchor: 2 } }); // inside "Hello"
    expect(view.dom.textContent).toContain("# Hello");
  });

  it("applies the .sd-h1 line class to a level-1 heading line", () => {
    view = mountSilkdown("# Hello\nworld");
    view.dispatch({ selection: { anchor: "# Hello\n".length } });
    expect(view.dom.querySelector(".sd-h1")).not.toBeNull();
  });
});

describe("fenced code parsing", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("parses a ```js fence into a FencedCode tree node containing CodeInfo and CodeText children", () => {
    const doc = "before\n```js\nconst x = 1;\nconsole.log(x);\n```\nafter";
    view = mountSilkdown(doc);
    view.dispatch({ selection: { anchor: 0 } });

    // oxlint-disable-next-line no-base-to-string -- Lezer Tree has a useful custom toString
    const tree = syntaxTree(view.state).toString();
    expect(tree, "missing FencedCode node").toContain("FencedCode");
    expect(tree, "missing CodeInfo node").toContain("CodeInfo");
    expect(tree, "missing CodeText node").toContain("CodeText");
  });

  it("parses a ```python fence into a FencedCode tree node with a CodeInfo child", () => {
    const doc = "intro\n```python\ndef f(x):\n    return x + 1\n```\nend";
    view = mountSilkdown(doc);
    view.dispatch({ selection: { anchor: 0 } });

    // oxlint-disable-next-line no-base-to-string -- Lezer Tree has a useful custom toString
    const tree = syntaxTree(view.state).toString();
    expect(tree).toContain("FencedCode");
    expect(tree).toContain("CodeInfo");
  });
});

describe("fenced code rendering", () => {
  let view: EditorView | null = null;
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("renders the JS fence body in source form (not as a widget) when the cursor is off-block", () => {
    const doc = "before\n```js\nconst x = 1;\nconsole.log(x);\n```\nafter";
    view = mountSilkdown(doc);
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text).toContain("const x = 1;");
    expect(text).toContain("console.log(x);");
  });

  it("renders the Python fence body in source form when the cursor is off-block", () => {
    const doc = "intro\n```python\ndef f(x):\n    return x + 1\n```\nend";
    view = mountSilkdown(doc);
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text).toContain("def f(x):");
    expect(text).toContain("return x + 1");
  });

  it("reveals the ```js opening backticks in source when the cursor sits on the opening fence line", () => {
    const doc = "before\n```js\nconst x = 1;\n```\nafter";
    view = mountSilkdown(doc);
    view.dispatch({ selection: { anchor: "before\n```js".length } });
    expect(view.dom.textContent).toContain("```js");
  });

  it("hides every fence marker (```) and keeps the body visible when the cursor is off-block", () => {
    const doc = "before\n```js\nconst x = 1;\n```\nafter";
    view = mountSilkdown(doc);
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text, "fence markers should be hidden off-block").not.toContain("```");
    expect(text, "fence body should still render").toContain("const x = 1;");
  });

  it("applies .sd-code-block to every line in the fence (open, body, close)", () => {
    const doc = "before\n```js\nconst x = 1;\nconsole.log(x);\n```\nafter";
    view = mountSilkdown(doc);
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelectorAll(".sd-code-block").length).toBeGreaterThanOrEqual(2);
  });

  // The CodeMirror highlight tokens (`tok-keyword`, `tok-string`, ...) come
  // from `@codemirror/lang-markdown`'s lazy mount of the matched code parser
  // via `@codemirror/language-data`. Empirically this does not resolve under
  // happy-dom in vitest: even after `LanguageDescription.load()` resolves and
  // a re-parse is forced, the FencedCode subtree stays as a single `CodeText`
  // token and no `tok-*` classes appear in the DOM. The Playwright E2E layer
  // is the right place to assert visible token highlighting in a real browser.
  it.todo("applies highlight token classes (tok-*) to JS code body when off-block — E2E only");
  it.todo("applies highlight token classes (tok-*) to Python code body when off-block — E2E only");
});
