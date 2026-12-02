"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { json, jsonParseLinter } from "@codemirror/lang-json";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { forEachDiagnostic, linter, lintGutter } from "@codemirror/lint";
import { EditorView, type ViewUpdate } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { indentationMarkers } from "@replit/codemirror-indentation-markers";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";

const editorTheme = EditorView.theme({
  "&": {
    color: "var(--md-sys-color-on-surface)",
    backgroundColor: "var(--md-sys-color-surface-container-lowest)",
  },
  "&.cm-focused": { outline: "1px solid var(--md-sys-color-primary)", outlineOffset: "-1px" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.6" },
  ".cm-content": { paddingBlock: "12px", caretColor: "var(--md-sys-color-primary)" },
  ".cm-line": { paddingInline: "12px" },
  ".cm-gutters": {
    backgroundColor: "var(--md-sys-color-surface-container-low)",
    borderColor: "var(--md-sys-color-outline-variant)",
    color: "var(--md-sys-color-on-surface-variant)",
  },
  ".cm-activeLine, .cm-activeLineGutter": {
    backgroundColor: "var(--md-sys-color-surface-container)",
  },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": {
    backgroundColor: "var(--md-sys-color-secondary-container) !important",
    color: "var(--md-sys-color-on-secondary-container)",
  },
  ".cm-tooltip, .cm-panel": {
    backgroundColor: "var(--md-sys-color-surface-container-high)",
    color: "var(--md-sys-color-on-surface)",
    borderColor: "var(--md-sys-color-outline-variant)",
  },
  ".cm-placeholder": { color: "var(--md-sys-color-on-surface-variant)" },
  ".cm-cursor": { borderLeftColor: "var(--md-sys-color-primary)" },
});

const lintJson = jsonParseLinter();
const inlineMarkersOnly = { tooltipFilter: () => [] };
const jsonExtensions = [
  json(),
  linter((view) => (view.state.doc.toString().trim() ? lintJson(view) : []), inlineMarkersOnly),
  lintGutter(inlineMarkersOnly),
  EditorView.lineWrapping,
  indentUnit.of("  "),
  indentationMarkers({
    highlightActiveBlock: false,
    colors: {
      light: "var(--md-sys-color-outline-variant)",
      dark: "var(--md-sys-color-outline-variant)",
    },
  }),
  syntaxHighlighting(
    HighlightStyle.define([
      { tag: tags.propertyName, color: "var(--md-sys-color-primary)" },
      { tag: tags.string, color: "var(--md-sys-color-tertiary)" },
      { tag: [tags.number, tags.bool, tags.null], color: "var(--md-sys-color-secondary)" },
    ]),
  ),
];
const basicSetup = { autocompletion: false, highlightSelectionMatches: false };

export function MenuJsonEditor({
  id,
  value,
  importErrors,
  onChange,
}: {
  id: string;
  value: string;
  importErrors: readonly string[];
  onChange: (value: string) => void;
}) {
  const editor = useRef<ReactCodeMirrorRef>(null);
  const errorList = useRef<HTMLUListElement>(null);
  const fileRead = useRef(0);
  const [syntaxErrors, setSyntaxErrors] = useState<string[]>([]);
  const [fileError, setFileError] = useState("");
  const [dismissedErrors, setDismissedErrors] = useState("");
  const { feedback } = useHaptics();
  const visibleSyntaxErrors = value.trim() ? syntaxErrors : [];
  const errors = [...new Set([fileError, ...visibleSyntaxErrors, ...importErrors].filter(Boolean))];
  const errorKey = JSON.stringify(errors);
  const showTooltip = !!errors.length && errorKey !== dismissedErrors;
  const invalid = importErrors.length > 0 || visibleSyntaxErrors.length > 0;
  const description = errors.length ? `${id}-errors` : "";
  const extensions = useMemo(
    () => [
      ...jsonExtensions,
      EditorView.contentAttributes.of({
        "aria-label": "Menu JSON",
        "aria-describedby": description,
        "aria-invalid": invalid ? "true" : "false",
        autocapitalize: "off",
        autocorrect: "off",
        spellcheck: "false",
      }),
    ],
    [description, invalid],
  );

  const updateStatus = useCallback(({ state }: ViewUpdate) => {
    const messages: string[] = [];
    forEachDiagnostic(state, (diagnostic, from) => {
      messages.push(`Line ${state.doc.lineAt(from).number}. ${diagnostic.message}`);
    });
    setSyntaxErrors((current) =>
      current.length === messages.length && current.every((message, i) => message === messages[i])
        ? current
        : messages,
    );
  }, []);

  const changeSource = useCallback(
    (next: string) => {
      setFileError("");
      onChange(next);
    },
    [onChange],
  );

  async function loadFile(files: FileList) {
    const attempt = ++fileRead.current;
    const file = files[0];
    const view = editor.current?.view;
    if (!file || !view) return;
    if (files.length !== 1 || !(/\.json$/i.test(file.name) || file.type === "application/json")) {
      setFileError("Drop or paste one JSON file at a time.");
      feedback("error");
      return;
    }

    const original = view.state.doc;
    const isCurrent = () => attempt === fileRead.current && editor.current?.view === view;
    setFileError("");
    try {
      const text = await file.text();
      if (!isCurrent()) return;
      if (!text.trim()) {
        setFileError("This JSON file is empty.");
        feedback("error");
        return;
      }
      if (view.state.doc !== original) {
        setFileError(
          "The editor changed while the file was loading. Drop or paste the file again.",
        );
        return;
      }
      view.dispatch({
        changes: { from: 0, to: original.length, insert: text },
        selection: { anchor: 0 },
        scrollIntoView: true,
        userEvent: "input.paste",
      });
      view.focus();
      feedback("success");
    } catch {
      if (!isCurrent()) return;
      setFileError("Couldn’t read this file. Try dropping it again or paste its JSON text.");
      feedback("error");
    }
  }

  return (
    <>
      <div
        className="relative min-h-0 min-w-0 flex-1 overflow-hidden"
        onDragOverCapture={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDropCapture={(event) => {
          if (!event.dataTransfer.files.length) return;
          event.preventDefault();
          event.stopPropagation();
          void loadFile(event.dataTransfer.files);
        }}
        onPasteCapture={(event) => {
          if (!event.clipboardData.files.length) return;
          event.preventDefault();
          event.stopPropagation();
          void loadFile(event.clipboardData.files);
        }}
      >
        <CodeMirror
          ref={editor}
          height="100%"
          className="h-full"
          theme={editorTheme}
          basicSetup={basicSetup}
          indentWithTab={false}
          autoFocus
          extensions={extensions}
          value={value}
          placeholder="Drop a JSON file or paste your menu JSON here"
          onChange={changeSource}
          onUpdate={updateStatus}
        />
        {errors.length > 0 && (
          <div className="absolute inset-e-4 bottom-4 z-10">
            <Tooltip
              open={showTooltip}
              onOpenChange={(next) => setDismissedErrors(next ? "" : errorKey)}
            >
              <TooltipTrigger
                closeOnClick={false}
                onKeyDown={(event) => {
                  const list = errorList.current;
                  if (!showTooltip || !list || list.scrollHeight <= list.clientHeight) return;
                  if (event.key !== "PageUp" && event.key !== "PageDown") return;
                  event.preventDefault();
                  list.scrollTop +=
                    event.key === "PageDown" ? list.clientHeight : -list.clientHeight;
                }}
                onClick={() => {
                  setDismissedErrors(showTooltip ? errorKey : "");
                  feedback("tap");
                }}
                render={
                  <Button type="button" variant="tonal" size="icon" aria-label="Editor errors" />
                }
              >
                <Icon name="error" />
              </TooltipTrigger>
              <TooltipContent align="end" className="items-start">
                <Icon name="error" aria-hidden="true" />
                <ul
                  ref={errorList}
                  className="max-h-[min(40dvh,var(--available-height,40dvh))] min-w-0 space-y-1 overflow-y-auto overscroll-contain wrap-anywhere"
                >
                  {errors.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
      <Typography id={`${id}-errors`} role="status" className="sr-only">
        {errors.join(" ")}
      </Typography>
    </>
  );
}
