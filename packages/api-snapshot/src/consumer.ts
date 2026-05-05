/** Public-API gate: dropping any named export here makes `tsc --noEmit` fail in CI. */
import {
  silkdown,
  silkdownPlugin,
  markdownKeymap,
  baseTheme,
  defaultUrlPolicy,
  safeUrl,
  type SilkdownOptions,
  type SilkdownPluginOptions,
  type UrlPolicy,
} from "@silkdown/core";
import { SilkdownEditor, type SilkdownEditorProps, type SilkdownHandle } from "@silkdown/react";

// Pin the value identity of each public export. Using `typeof` keeps the
// reference structural so we only verify the symbol exists, not its exact
// (and intentionally inferred) signature.
const _silkdown: typeof silkdown = silkdown;
const _silkdownPlugin: typeof silkdownPlugin = silkdownPlugin;
const _markdownKeymap: typeof markdownKeymap = markdownKeymap;
const _baseTheme: typeof baseTheme = baseTheme;
const _defaultUrlPolicy: UrlPolicy = defaultUrlPolicy;
const _safeUrl: typeof safeUrl = safeUrl;
const _SilkdownEditor: typeof SilkdownEditor = SilkdownEditor;

// Pin each exported type by declaring a binding annotated with it.
declare const _options: SilkdownOptions;
declare const _pluginOptions: SilkdownPluginOptions;
declare const _urlPolicy: UrlPolicy;
declare const _editorProps: SilkdownEditorProps;
declare const _editorHandle: SilkdownHandle;

// Re-export so noUnusedLocals stays quiet.
export {
  _silkdown,
  _silkdownPlugin,
  _markdownKeymap,
  _baseTheme,
  _defaultUrlPolicy,
  _safeUrl,
  _SilkdownEditor,
  _options,
  _pluginOptions,
  _urlPolicy,
  _editorProps,
  _editorHandle,
};
