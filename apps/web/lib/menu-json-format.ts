import { applyEdits, format } from "jsonc-parser";

export function formatMenuJson(source: string) {
  try {
    JSON.parse(source);
  } catch {
    return source;
  }
  const edits = format(source, undefined, { insertSpaces: true, tabSize: 2, eol: "\n" });
  return edits.length ? applyEdits(source, edits) : source;
}
