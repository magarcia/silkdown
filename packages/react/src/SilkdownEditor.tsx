import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Annotation, Compartment, EditorState, type Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { silkdown, type SilkdownOptions } from "@silkdown/core";

/**
 * Tags adapter-dispatched value-prop syncs so the updateListener skips them;
 * otherwise a controlled parent's `value` would echo back through `onChange`.
 */
const PROP_SYNC = Annotation.define<true>();

export interface SilkdownHandle {
  /** Returns the current source string. */
  getValue: () => string;
  /** Replaces the entire document. */
  setValue: (value: string) => void;
  /** The underlying EditorView. May be null until mounted. */
  view: EditorView | null;
}

export interface SilkdownEditorProps {
  /** Controlled source string. */
  value: string;
  /** Fired on every doc change. */
  onChange?: (value: string) => void;
  /** Extra CodeMirror extensions appended after silkdown(). */
  extensions?: readonly Extension[];
  /** Options forwarded to silkdown(). */
  options?: SilkdownOptions;
  /** Class applied to the host div. */
  className?: string;
  /** Style applied to the host div. */
  style?: React.CSSProperties;
}

export const SilkdownEditor = forwardRef<SilkdownHandle, SilkdownEditorProps>(
  function SilkdownEditor(props, ref) {
    const { value, onChange, extensions, options, className, style } = props;

    const hostRef = useRef<HTMLDivElement | null>(null);
    const viewRef = useRef<EditorView | null>(null);
    const silkdownCompartmentRef = useRef(new Compartment());
    const extensionsCompartmentRef = useRef(new Compartment());

    // Keep the latest callback in a ref so we don't recreate the editor.
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    useEffect(() => {
      // hostRef is attached synchronously by React before effects fire.
      const host = hostRef.current!;

      const updateListener = EditorView.updateListener.of((u) => {
        if (!u.docChanged) return;
        if (u.transactions.some((tr) => tr.annotation(PROP_SYNC))) return;
        onChangeRef.current?.(u.state.doc.toString());
      });

      const view = new EditorView({
        state: EditorState.create({
          doc: value,
          extensions: [
            silkdownCompartmentRef.current.of(silkdown(options)),
            updateListener,
            extensionsCompartmentRef.current.of(extensions ?? []),
          ],
        }),
        parent: host,
      });

      viewRef.current = view;

      return () => {
        view.destroy();
        viewRef.current = null;
      };
      // Mount once. `value`, `options`, and `extensions` are synced separately.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const current = view.state.doc.toString();
      if (current === value) return;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
        annotations: PROP_SYNC.of(true),
      });
      // Note: the `!view` guard here is reachable post-unmount when a parent
      // bumps `value` after the consumer ref has already torn down. The
      // setValue branch covers the same path through the imperative handle.
    }, [value]);

    useEffect(() => {
      // The mount effect runs before reconfigure effects in React's effect order,
      // so viewRef.current is always set by the time these fire. Optional chaining
      // collapses the type narrowing without leaving an unreachable branch.
      viewRef.current?.dispatch({
        effects: silkdownCompartmentRef.current.reconfigure(silkdown(options)),
      });
    }, [options]);

    useEffect(() => {
      viewRef.current?.dispatch({
        effects: extensionsCompartmentRef.current.reconfigure(extensions ?? []),
      });
    }, [extensions]);

    useImperativeHandle(
      ref,
      () => ({
        getValue: () => viewRef.current?.state.doc.toString() ?? "",
        setValue: (next: string) => {
          const view = viewRef.current;
          if (!view) return;
          const current = view.state.doc.toString();
          if (current === next) return;
          view.dispatch({ changes: { from: 0, to: current.length, insert: next } });
        },
        get view() {
          return viewRef.current;
        },
      }),
      [],
    );

    return <div ref={hostRef} className={className} style={style} />;
  },
);
