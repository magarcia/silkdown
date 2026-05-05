#!/usr/bin/env bash
# PostToolUse hook for both Claude Code and Codex CLI.
#
# Reads the JSON event from stdin, extracts edited file paths, then runs
# oxfmt + oxlint on whichever subset they understand. Always exits 0 —
# blocking the agent here would surface noise that `pnpm verify` already
# catches authoritatively.
#
# Wired from:
#   .claude/settings.json   (matcher: Edit|Write|MultiEdit|NotebookEdit)
#   .codex/hooks.json       (matcher: apply_patch)

set -u

if ! command -v jq >/dev/null 2>&1; then
  exit 0
fi

INPUT="$(cat)"

paths=()

# Claude Code: Edit / Write / MultiEdit / NotebookEdit
fp=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // empty' 2>/dev/null)
[ -n "$fp" ] && paths+=("$fp")

# MultiEdit ships an array of edits; the file path is still .tool_input.file_path,
# already captured above.

# Codex apply_patch: parse `*** Update File:` / `*** Add File:` / `*** Move to:`
patch=$(printf '%s' "$INPUT" | jq -r '.tool_input.command // empty' 2>/dev/null)
if [ -n "$patch" ]; then
  while IFS= read -r line; do
    [ -n "$line" ] && paths+=("$line")
  done < <(printf '%s' "$patch" | grep -E '^\*\*\* (Update File|Add File|Move to): ' | sed -E 's/^\*\*\* [^:]+: //')
fi

[ ${#paths[@]} -eq 0 ] && exit 0

PROJECT_DIR="${CLAUDE_PROJECT_DIR:-${CODEX_PROJECT_DIR:-$PWD}}"
cd "$PROJECT_DIR" || exit 0

formattable=()
lintable=()
for p in "${paths[@]}"; do
  case "$p" in
    /*) abs="$p" ;;
    *)  abs="$PROJECT_DIR/$p" ;;
  esac
  [ -f "$abs" ] || continue

  # oxfmt handles a broader set; oxlint only JS/TS.
  case "$p" in
    *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs|*.json|*.jsonc|*.css|*.md|*.yaml|*.yml|*.html)
      formattable+=("$abs") ;;
  esac
  case "$p" in
    *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs)
      lintable+=("$abs") ;;
  esac
done

if [ ${#formattable[@]} -gt 0 ]; then
  pnpm exec oxfmt --write "${formattable[@]}" >/dev/null 2>&1 || true
fi
if [ ${#lintable[@]} -gt 0 ]; then
  pnpm exec oxlint --quiet --fix "${lintable[@]}" >/dev/null 2>&1 || true
fi

exit 0
