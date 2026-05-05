import { describe, it, expect, beforeEach, afterEach, assert } from "vitest";
import { EditorView } from "@codemirror/view";
import { mountSilkdown } from "../support/editor.js";

describe("autolink (angle-bracketed)", () => {
  let view: EditorView | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("renders <https://...> as a clickable .sd-link with the URL hidden behind the brackets when off-line", () => {
    view = mountSilkdown("plain\n<https://example.com>\nplain");
    view.dispatch({ selection: { anchor: 0 } });

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, ".sd-link should be rendered for an off-line autolink");
    expect(link.getAttribute("data-href")).toBe("https://example.com");

    const text = view.dom.textContent ?? "";
    expect(text, "the leading angle bracket should be hidden").not.toContain("<https");
    expect(text, "the trailing angle bracket should be hidden").not.toContain(">\n");
  });

  it("reveals the angle brackets as muted .sd-mark spans when the cursor is on the autolink line", () => {
    view = mountSilkdown("<https://example.com>");
    view.dispatch({ selection: { anchor: 5 } });
    expect(view.dom.textContent).toContain("<https://example.com>");
    expect(view.dom.querySelector(".sd-mark")).not.toBeNull();
  });

  it("does not render a .sd-link for an autolink with a javascript: URL (URL policy rejection)", () => {
    view = mountSilkdown("<javascript:alert(1)>");
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector(".sd-link")).toBeNull();
  });

  it("renders a bare https:// URL in prose as a clickable .sd-link with no extra markers around it", () => {
    view = mountSilkdown("Visit https://example.com please.\nplain");
    view.dispatch({ selection: { anchor: "Visit https://example.com please.\n".length } });

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, "a bare URL should render as .sd-link");
    expect(link.getAttribute("data-href")).toBe("https://example.com");
    expect(link.textContent, "label should equal the URL itself for a bare URL").toBe(
      "https://example.com",
    );
  });
});

describe("reference-style links", () => {
  let view: EditorView | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("resolves a full-form [text][label] reference to its [label]: url definition", () => {
    view = mountSilkdown("See [GitHub][gh] for source.\n\n[gh]: https://github.com");
    view.dispatch({ selection: { anchor: 0 } });

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, "[GitHub][gh] should resolve to a .sd-link");
    expect(link.getAttribute("data-href"), "data-href should come from the [gh] definition").toBe(
      "https://github.com",
    );
    expect(link.textContent, "label should be the [text] portion, not the [gh] key").toBe("GitHub");
  });

  it("resolves a shortcut [label] reference (single-bracket form) to its [label]: url definition", () => {
    view = mountSilkdown("Open [docs] for the API.\n\n[docs]: https://example.com/docs");
    view.dispatch({ selection: { anchor: 0 } });

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, "[docs] should resolve to a .sd-link");
    expect(link.getAttribute("data-href")).toBe("https://example.com/docs");
    expect(link.textContent).toBe("docs");
  });

  it("normalizes label case (CommonMark) so [GH] resolves to a [gh]: definition", () => {
    view = mountSilkdown("See [GH] please.\n\n[gh]: https://github.com");
    view.dispatch({ selection: { anchor: 0 } });

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    expect(link?.getAttribute("data-href")).toBe("https://github.com");
  });

  it("collapses internal whitespace in labels (CommonMark) so [foo bar] resolves to [foo   bar]", () => {
    view = mountSilkdown("See [GitHub][foo bar] please.\n\n[foo   bar]: https://github.com");
    view.dispatch({ selection: { anchor: 0 } });

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, "whitespace-normalized labels should still resolve");
    expect(link.getAttribute("data-href")).toBe("https://github.com");
    expect(link.textContent).toBe("GitHub");
  });

  it("does not render a .sd-link for an unresolved reference (no matching definition)", () => {
    view = mountSilkdown("dangling [missing] here.\n\n[unrelated]: https://example.com");
    view.dispatch({ selection: { anchor: 0 } });
    expect(view.dom.querySelector(".sd-link")).toBeNull();
  });

  it("hides the [label]: url definition line entirely when the cursor is off it", () => {
    view = mountSilkdown("See [docs] please.\n\n[docs]: https://example.com");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text, "the '[docs]:' source should be hidden off-line").not.toContain("[docs]:");
    expect(text, "the URL portion of the definition should be hidden off-line").not.toContain(
      "https://example.com",
    );
  });

  it("reveals the [label]: url source when the cursor is on the definition line", () => {
    const doc = "See [docs] please.\n\n[docs]: https://example.com";
    view = mountSilkdown(doc);
    const refLineStart = doc.lastIndexOf("[docs]:");
    view.dispatch({ selection: { anchor: refLineStart + 2 } });
    expect(view.dom.textContent).toContain("[docs]: https://example.com");
  });
});

describe("link click handler (Mod+click opens in new tab)", () => {
  let view: EditorView | null = null;
  let opened: Array<{ url: string; target: string; features: string }>;
  let originalOpen: typeof window.open;

  beforeEach(() => {
    document.body.innerHTML = "";
    opened = [];
    originalOpen = window.open;
    window.open = ((url?: string | URL, target?: string, features?: string) => {
      opened.push({
        url: String(url ?? ""),
        target: target ?? "",
        features: features ?? "",
      });
      return null;
    }) as typeof window.open;
  });

  afterEach(() => {
    view?.destroy();
    view = null;
    window.open = originalOpen;
  });

  it("opens the link's data-href in a new tab with noopener,noreferrer on Meta+click", () => {
    view = mountSilkdown("hello\n[Anthropic](https://anthropic.com)\nworld");
    view.dispatch({ selection: { anchor: 0 } });

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, ".sd-link should be present for an off-line link");

    link.dispatchEvent(new MouseEvent("click", { bubbles: true, metaKey: true }));

    expect(opened).toEqual([
      { url: "https://anthropic.com", target: "_blank", features: "noopener,noreferrer" },
    ]);
  });

  it("does not call window.open on a plain (no-modifier) click — the click is reserved for cursor positioning", () => {
    view = mountSilkdown("hello\n[Anthropic](https://anthropic.com)\nworld");
    view.dispatch({ selection: { anchor: 0 } });

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, ".sd-link should be present");
    link.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(opened, "no plain click should reach window.open").toEqual([]);
  });

  it("ignores Mod+click when the click does not land on a [data-href] element", () => {
    view = mountSilkdown("hello\n[Anthropic](https://anthropic.com)\nworld");
    view.dispatch({ selection: { anchor: 0 } });

    const cmContent = view.dom.querySelector<HTMLElement>(".cm-content");
    assert(cmContent, ".cm-content should exist on a mounted EditorView");
    cmContent.dispatchEvent(new MouseEvent("click", { bubbles: true, metaKey: true }));

    expect(opened, "clicks outside a [data-href] element should not trigger window.open").toEqual(
      [],
    );
  });
});
