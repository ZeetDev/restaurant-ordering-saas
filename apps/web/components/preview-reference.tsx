import { previewReference } from "@/lib/preview-reference";

export function PreviewReference({ id }: { id: string | undefined }) {
  return <span title={id}>{id ? previewReference(id) : ""}</span>;
}

export function FullPreviewReference({ id }: { id: string | undefined }) {
  if (!id || previewReference(id) === id) return null;
  return (
    <details className="mt-2 text-body-small text-muted-foreground">
      <summary className="min-h-11 cursor-pointer content-center rounded-full px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Full reference
      </summary>
      <p className="wrap-anywhere select-all">{id}</p>
    </details>
  );
}
