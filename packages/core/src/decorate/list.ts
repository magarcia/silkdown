import { Decoration } from "@codemirror/view";
import type { EditorSelection, Range, Text } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";
import { children } from "../util/tree.js";
import { TaskCheckboxWidget } from "../widgets/task.js";
import { pushAtomicRange } from "./shared.js";

const ITEM_LINE = Decoration.line({ class: "sd-list-item" });

export function decorateListItem(
  ranges: Range<Decoration>[],
  atomicRanges: Range<Decoration>[],
  node: SyntaxNode,
  doc: Text,
  _sel: EditorSelection,
): void {
  const startLine = doc.lineAt(node.from);
  ranges.push(ITEM_LINE.range(startLine.from));

  // GFM task shape: ListItem > Task > TaskMarker covers the literal "[ ]" / "[x]".
  for (const child of children(node)) {
    if (child.name !== "Task") continue;
    for (const inner of children(child)) {
      if (inner.name !== "TaskMarker") continue;
      const text = doc.sliceString(inner.from, inner.to);
      const checked = text.toLowerCase().includes("x");
      pushAtomicRange(
        ranges,
        atomicRanges,
        Decoration.replace({
          widget: new TaskCheckboxWidget(checked, inner.from, inner.to),
        }),
        inner.from,
        inner.to,
      );
    }
  }
}
