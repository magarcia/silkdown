import { describe, it, expect, assert } from "vitest";
import { EditorState } from "@codemirror/state";
import { syntaxTree } from "@codemirror/language";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import type { SyntaxNode } from "@lezer/common";
import { children, firstChildNamed, lastChildNamed } from "../../src/util/tree.js";

function parseMarkdown(doc: string): SyntaxNode {
  const state = EditorState.create({
    doc,
    extensions: [markdown({ base: markdownLanguage })],
  });
  return syntaxTree(state).topNode;
}

function findNode(root: SyntaxNode, name: string): SyntaxNode | null {
  let found: SyntaxNode | null = null;
  root.cursor().iterate((node) => {
    if (found) return false;
    if (node.name === name) {
      found = node.node;
      return false;
    }
  });
  return found;
}

describe("children", () => {
  it("yields the direct children of a parsed node, each as a typed SyntaxNode", () => {
    const top = parseMarkdown("- one\n- two\n");
    const list = findNode(top, "BulletList");
    assert(list, "fixture should parse to a BulletList — Lezer grammar regression?");

    const yielded = Array.from(children(list));

    expect(
      yielded.length,
      "BulletList of '- one\\n- two' should expose at least one child",
    ).toBeGreaterThan(0);
    expect(
      yielded.every((c) => typeof c.name === "string"),
      "every yielded child should be a SyntaxNode with a string `name`",
    ).toBe(true);
  });
});

describe("firstChildNamed", () => {
  it("returns the first child whose name matches the requested kind", () => {
    const top = parseMarkdown("# Hello\n");
    const heading = findNode(top, "ATXHeading1");
    assert(heading, "fixture should parse '# Hello' to an ATXHeading1");

    const mark = firstChildNamed(heading, "HeaderMark");

    expect(mark, "ATXHeading1 should have a HeaderMark child").not.toBeNull();
    expect(mark?.name).toBe("HeaderMark");
  });

  it("returns null when the parent has no child with the requested name", () => {
    const top = parseMarkdown("# Hello\n");
    const heading = findNode(top, "ATXHeading1");
    assert(heading, "fixture should parse '# Hello' to an ATXHeading1");

    expect(firstChildNamed(heading, "DoesNotExist")).toBeNull();
  });
});

describe("lastChildNamed", () => {
  it("returns the trailing CodeMark of a fence (distinct from the leading one) when both exist", () => {
    const top = parseMarkdown("```\nbody\n```");
    const fence = findNode(top, "FencedCode");
    assert(fence, "fixture should parse to a FencedCode node");

    const first = firstChildNamed(fence, "CodeMark");
    const last = lastChildNamed(fence, "CodeMark");

    assert(first, "fence should have an opening CodeMark");
    assert(last, "fence should have a closing CodeMark");
    expect(
      last.from,
      "the closing CodeMark must come strictly after the opening one — fence.ts relies on this to hide each fence line independently",
    ).toBeGreaterThan(first.from);
  });

  it("returns null when the parent has no child with the requested name", () => {
    const top = parseMarkdown("# H\n");
    const heading = findNode(top, "ATXHeading1");
    assert(heading, "fixture should parse '# H' to an ATXHeading1");

    expect(lastChildNamed(heading, "DoesNotExist")).toBeNull();
  });
});
