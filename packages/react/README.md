# @silkdown/react

React wrapper for [`@silkdown/core`](../core). One controlled component plus an imperative ref.

## Install

```bash
pnpm add @silkdown/react @silkdown/core react react-dom \
  @codemirror/state @codemirror/view
```

`react`, `react-dom`, `@silkdown/core`, `@codemirror/state`, and `@codemirror/view` are peer dependencies.

## Controlled usage

```tsx
import { useState } from "react";
import { SilkdownEditor } from "@silkdown/react";
import "@silkdown/core/theme.css";

export function Editor() {
  const [value, setValue] = useState("# Hello\n\n**world**");
  return <SilkdownEditor value={value} onChange={setValue} />;
}
```

`value` prop changes are diffed into the editor without recreating it. Cursor position, selection, and undo history survive across React re-renders. `onChange` fires on every doc change with the current source string.

## Imperative ref

For uncontrolled or hybrid usage, attach a ref and read or write the document directly:

```tsx
import { useRef } from "react";
import { SilkdownEditor, type SilkdownHandle } from "@silkdown/react";
import "@silkdown/core/theme.css";

export function Editor() {
  const ref = useRef<SilkdownHandle>(null);

  return (
    <>
      <SilkdownEditor ref={ref} value="# Start typing" />
      <button onClick={() => console.log(ref.current?.getValue())}>Log document</button>
      <button onClick={() => ref.current?.setValue("# Reset")}>Reset</button>
    </>
  );
}
```

The handle exposes:

| Member            | Purpose                                                        |
| ----------------- | -------------------------------------------------------------- |
| `getValue()`      | Returns the current source string.                             |
| `setValue(value)` | Replaces the entire document. No-op if the value is unchanged. |
| `view`            | The underlying `EditorView`. `null` until mounted.             |

## Props

| Prop         | Type                      | Description                                                             |
| ------------ | ------------------------- | ----------------------------------------------------------------------- |
| `value`      | `string`                  | Controlled source. Required.                                            |
| `onChange`   | `(value: string) => void` | Fired on every doc change.                                              |
| `extensions` | `readonly Extension[]`    | Extra CodeMirror extensions appended after `silkdown()`.                |
| `options`    | `SilkdownOptions`         | Forwarded to `silkdown()` (URL policy, disabled nodes, code languages). |
| `className`  | `string`                  | Class applied to the host `<div>`.                                      |
| `style`      | `React.CSSProperties`     | Inline style on the host `<div>`.                                       |

## SSR

The editor mounts in `useEffect`, so it is safe to use inside Next.js client components, Remix client routes, and similar SSR frameworks. The component renders an empty host `<div>` on the server; the CodeMirror view attaches on the client after hydration.

## Customizing

Pass options through to `silkdown()`:

```tsx
import { SilkdownEditor } from "@silkdown/react";
import { javascript, python } from "@codemirror/language-data";

<SilkdownEditor
  value={value}
  onChange={setValue}
  options={{
    codeLanguages: [javascript, python],
    urlPolicy: (url) => (url.startsWith("https://") ? url : null),
  }}
/>;
```

See [`@silkdown/core`'s README](../core/README.md) for the full list of options, the keymap, and the theme variables.
