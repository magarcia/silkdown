import { describe, it, expect } from "vitest";
import { EditorSelection, Text } from "@codemirror/state";
import { selectionTouchesLineRange } from "../../src/util/selection.js";

const doc = (s: string) => Text.of(s.split("\n"));

describe("selectionTouchesLineRange — single cursor", () => {
  it("returns true when the cursor is on the only line of a single-line node", () => {
    //                012345678901234567
    const text = "hello **world** done";
    const d = doc(text);
    const cursorOnLine1 = EditorSelection.single(0);
    expect(selectionTouchesLineRange(d, cursorOnLine1, 6, 15)).toBe(true);
  });

  it("returns false when the cursor sits on a different line from the node", () => {
    const text = "line one\nline two **bold**\nline three";
    const d = doc(text);
    // node "**bold**" is on line 2 at offsets 18..26
    const cursorOnLine1 = EditorSelection.single(0);
    expect(selectionTouchesLineRange(d, cursorOnLine1, 18, 26)).toBe(false);
  });

  it("returns false when the node's exclusive `to` lands at the start of the next line and the cursor is on that next line", () => {
    const text = "# H\nbody";
    const d = doc(text);
    // ATX heading covers offsets 0..3 (the "# H"), but node.to may be 4
    // (start of "body" line). The cursor on line 2 should NOT count as
    // touching the heading line — otherwise headings would stay revealed
    // any time the cursor sat on the line right below them.
    const cursorOnLine2 = EditorSelection.single(text.indexOf("body"));
    expect(selectionTouchesLineRange(d, cursorOnLine2, 0, 4)).toBe(false);
  });
});

describe("selectionTouchesLineRange — multi-line nodes", () => {
  // fenced code spans lines 2..4 (offsets 7..21)
  const text = "before\n```js\ncode\n```\nafter";
  const d = doc(text);
  const fenceFrom = 7;
  const fenceTo = 21;

  it("returns true when the cursor is on the body line of a multi-line node", () => {
    const cursorOnBodyLine = EditorSelection.single(text.indexOf("code"));
    expect(selectionTouchesLineRange(d, cursorOnBodyLine, fenceFrom, fenceTo)).toBe(true);
  });

  it("returns false when the cursor is on a line outside the multi-line node", () => {
    const cursorOnLine1 = EditorSelection.single(0);
    expect(selectionTouchesLineRange(d, cursorOnLine1, fenceFrom, fenceTo)).toBe(false);
  });
});

describe("selectionTouchesLineRange — multi-cursor", () => {
  // node "**bold**" is on line 2 at offsets 4..12
  const text = "a\nb **bold**\nc";
  const d = doc(text);
  const nodeFrom = 4;
  const nodeTo = 12;

  it("returns false when no cursor in the multi-selection lands on the node's line", () => {
    const cursorsOnLines1And3 = EditorSelection.create([
      EditorSelection.cursor(0), // line 1
      EditorSelection.cursor(text.lastIndexOf("c")), // line 3
    ]);
    expect(selectionTouchesLineRange(d, cursorsOnLines1And3, nodeFrom, nodeTo)).toBe(false);
  });

  it("returns true when at least one cursor in the multi-selection lands on the node's line", () => {
    const cursorsOnLines1And2 = EditorSelection.create([
      EditorSelection.cursor(0), // line 1
      EditorSelection.cursor(text.indexOf("bold")), // line 2 — on the node
    ]);
    expect(selectionTouchesLineRange(d, cursorsOnLines1And2, nodeFrom, nodeTo)).toBe(true);
  });
});

describe("selectionTouchesLineRange — selection ranges", () => {
  it("returns true when a line-spanning selection covers the node's lines", () => {
    const text = "a\nb\n**bold**\nd";
    const d = doc(text);
    // node "**bold**" is on line 3 at offsets 4..12
    const spanning = EditorSelection.create([EditorSelection.range(0, text.length)]);
    expect(selectionTouchesLineRange(d, spanning, 4, 12)).toBe(true);
  });
});

describe("selectionTouchesLineRange — zero-width node range", () => {
  // Empty range at offset 4 on line 1 of "line one\nline two".
  const text = "line one\nline two";
  const d = doc(text);
  const emptyOnLine1 = 4;

  it("returns true for an empty range when the cursor is on the same line", () => {
    const cursorOnLine1 = EditorSelection.single(0);
    expect(selectionTouchesLineRange(d, cursorOnLine1, emptyOnLine1, emptyOnLine1)).toBe(true);
  });

  it("returns false for an empty range when the cursor is on a different line", () => {
    const cursorOnLine2 = EditorSelection.single(text.indexOf("two"));
    expect(selectionTouchesLineRange(d, cursorOnLine2, emptyOnLine1, emptyOnLine1)).toBe(false);
  });
});
