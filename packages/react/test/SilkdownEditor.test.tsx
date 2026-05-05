import { describe, it, expect, beforeEach, afterEach, vi, assert } from "vitest";
import { createRef } from "react";
import { render, cleanup, waitFor } from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import { SilkdownEditor, type SilkdownHandle } from "../src/index.js";

describe("<SilkdownEditor> mounting", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the controlled `value` as visible text inside the editor host", () => {
    const { container } = render(<SilkdownEditor value="# Hello" />);
    expect(container.textContent).toContain("Hello");
  });
});

describe("<SilkdownEditor> imperative ref handle", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("exposes getValue() returning the current source string", () => {
    const ref = createRef<SilkdownHandle>();
    render(<SilkdownEditor ref={ref} value="abc" />);
    expect(ref.current?.getValue()).toBe("abc");
  });

  it("replaces the entire doc when setValue() is called with a new string", () => {
    const ref = createRef<SilkdownHandle>();
    render(<SilkdownEditor ref={ref} value="abc" />);
    ref.current?.setValue("xyz");
    expect(ref.current?.getValue()).toBe("xyz");
  });

  it("exposes the underlying EditorView via the `view` getter on the handle", () => {
    const ref = createRef<SilkdownHandle>();
    render(<SilkdownEditor ref={ref} value="abc" />);
    expect(
      ref.current?.view,
      "view getter should expose the live EditorView once mounted",
    ).not.toBeNull();
  });
});

describe("<SilkdownEditor> view stability across rerenders", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("preserves the same EditorView instance when only the `value` prop changes", () => {
    const ref = createRef<SilkdownHandle>();
    const { rerender } = render(<SilkdownEditor ref={ref} value="first" />);
    const initialView = ref.current?.view;
    assert(initialView, "view should be available after the first render");

    rerender(<SilkdownEditor ref={ref} value="second" />);

    expect(
      ref.current?.view,
      "rerendering with a new `value` must NOT recreate the EditorView — that would wipe cursor/undo/scroll state",
    ).toBe(initialView);
    expect(ref.current?.getValue(), "doc should sync to the new prop value").toBe("second");
  });

  it("preserves the same EditorView when `onChange` identity changes (callback held in a ref)", () => {
    const ref = createRef<SilkdownHandle>();
    const { rerender } = render(
      <SilkdownEditor ref={ref} value="same" onChange={() => {}} className="a" />,
    );
    const initialView = ref.current?.view;

    rerender(
      <SilkdownEditor
        ref={ref}
        value="same"
        onChange={() => {
          // a different function identity must NOT trigger a remount
        }}
        className="b"
      />,
    );

    expect(ref.current?.view).toBe(initialView);
  });

  it("preserves the same EditorView when `options` changes (compartment reconfigure, not remount)", async () => {
    const ref = createRef<SilkdownHandle>();
    const { container, rerender } = render(
      <SilkdownEditor
        ref={ref}
        value="[link](https://example.com)"
        options={{ disable: ["Link"] }}
      />,
    );
    const initialView = ref.current?.view;
    expect(
      container.querySelector(".sd-link"),
      "Link decoration should be disabled by `disable: ['Link']`",
    ).toBeNull();

    rerender(<SilkdownEditor ref={ref} value="[link](https://example.com)" options={{}} />);

    await waitFor(() => {
      expect(
        container.querySelector(".sd-link"),
        "removing `disable` should re-enable Link decoration",
      ).not.toBeNull();
    });
    expect(
      ref.current?.view,
      "options change should reconfigure the silkdown compartment, not remount",
    ).toBe(initialView);
  });

  it("preserves the same EditorView when `extensions` changes (compartment reconfigure, not remount)", async () => {
    const ref = createRef<SilkdownHandle>();
    const first = EditorView.editorAttributes.of({ "data-extra": "one" });
    const second = EditorView.editorAttributes.of({ "data-extra": "two" });
    const { container, rerender } = render(
      <SilkdownEditor ref={ref} value="abc" extensions={[first]} />,
    );
    const initialView = ref.current?.view;

    await waitFor(() => {
      expect(container.querySelector(".cm-editor")?.getAttribute("data-extra")).toBe("one");
    });

    rerender(<SilkdownEditor ref={ref} value="abc" extensions={[second]} />);

    await waitFor(() => {
      expect(container.querySelector(".cm-editor")?.getAttribute("data-extra")).toBe("two");
    });
    expect(
      ref.current?.view,
      "extensions change should reconfigure the extra-extensions compartment, not remount",
    ).toBe(initialView);
  });
});

describe("<SilkdownEditor> onChange semantics", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("fires onChange exactly once with the new doc string when an input transaction lands", () => {
    const onChange = vi.fn();
    const ref = createRef<SilkdownHandle>();
    render(<SilkdownEditor ref={ref} value="abc" onChange={onChange} />);

    ref.current?.view?.dispatch({
      changes: { from: 3, insert: "d" },
      userEvent: "input",
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith("abcd");
  });

  it("calls the latest onChange (held in a ref) without recreating the view when the prop identity changes", () => {
    const first = vi.fn();
    const second = vi.fn();
    const ref = createRef<SilkdownHandle>();
    const { rerender } = render(<SilkdownEditor ref={ref} value="a" onChange={first} />);
    const initialView = ref.current?.view;

    rerender(<SilkdownEditor ref={ref} value="a" onChange={second} />);
    expect(ref.current?.view, "view should not have remounted").toBe(initialView);

    ref.current?.view?.dispatch({
      changes: { from: 1, insert: "b" },
      userEvent: "input",
    });

    expect(first, "the stale callback must NOT be invoked").not.toHaveBeenCalled();
    expect(second, "only the latest callback should fire").toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenLastCalledWith("ab");
  });

  // External `value` prop sync is tagged with a PROP_SYNC annotation that the
  // updateListener skips, so a parent passing `value` does not feed back through
  // `onChange` and risk a controlled-component loop.
  it("does not fire onChange when the parent passes a new `value` prop (PROP_SYNC annotation)", () => {
    const onChange = vi.fn();
    const { rerender } = render(<SilkdownEditor value="one" onChange={onChange} />);
    onChange.mockClear();

    rerender(<SilkdownEditor value="two" onChange={onChange} />);

    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not fire onChange when the rerender's `value` prop is unchanged (no transaction dispatched)", () => {
    const onChange = vi.fn();
    const { rerender } = render(<SilkdownEditor value="same" onChange={onChange} />);
    onChange.mockClear();

    rerender(<SilkdownEditor value="same" onChange={onChange} />);

    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("<SilkdownEditor> no-op short-circuits", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("does not dispatch when ref.setValue() is called with the doc's current value", () => {
    const onChange = vi.fn();
    const ref = createRef<SilkdownHandle>();
    render(<SilkdownEditor ref={ref} value="same" onChange={onChange} />);
    onChange.mockClear();

    ref.current?.setValue("same");

    expect(onChange, "no transaction should fire when next === current").not.toHaveBeenCalled();
    expect(ref.current?.getValue()).toBe("same");
  });

  it("does not dispatch when the value prop catches up to a value the imperative handle already set", () => {
    const onChange = vi.fn();
    const ref = createRef<SilkdownHandle>();
    const { rerender } = render(<SilkdownEditor ref={ref} value="one" onChange={onChange} />);

    // Imperative jump to the next value before the parent rerenders. When the
    // prop catches up, the doc-vs-value compare should short-circuit the
    // dispatch (no second transaction, no extra onChange).
    ref.current?.setValue("two");
    onChange.mockClear();

    rerender(<SilkdownEditor ref={ref} value="two" onChange={onChange} />);

    expect(onChange).not.toHaveBeenCalled();
    expect(ref.current?.getValue()).toBe("two");
  });

  // Capturing the imperative handle inside an inner ref lets us keep using
  // it after React detaches its own ref on unmount. The handle's setValue
  // and getValue must not throw and must not dispatch into a dead view.
  it("does not throw or dispatch when handle methods are called after the component unmounts", () => {
    const onChange = vi.fn();
    let captured: SilkdownHandle | null = null;
    const captureRef = (h: SilkdownHandle | null) => {
      if (h) captured = h;
    };
    const { unmount } = render(
      <SilkdownEditor ref={captureRef} value="initial" onChange={onChange} />,
    );
    assert(captured, "captureRef should have stored the handle on first commit");
    expect((captured as SilkdownHandle).getValue()).toBe("initial");

    unmount();

    expect(
      () => (captured as SilkdownHandle).setValue("after"),
      "setValue after unmount should swallow the call instead of throwing",
    ).not.toThrow();
    expect(
      (captured as SilkdownHandle).getValue(),
      "getValue after unmount should return '' (no live doc)",
    ).toBe("");
    expect(
      (captured as SilkdownHandle).view,
      "view should be null after unmount (cleanup nulls viewRef)",
    ).toBeNull();
    expect(onChange, "no onChange should fire after unmount").not.toHaveBeenCalled();
  });
});
