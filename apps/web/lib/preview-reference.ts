/** A readable preview label, never a replacement for a resource's full identity. */
export function previewReference(id: string) {
  const token = /^(?:PREVIEW-)?A([a-f0-9]{32})$/i.exec(id);
  if (token)
    return `${id.startsWith("PREVIEW-") ? "C" : "A"}-${token[1]!.slice(0, 10).toUpperCase()}`;
  const order = /^R-([a-f0-9]{8})-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-([a-f0-9]{12})$/i.exec(id);
  if (order) return `R-${order[1]!.toUpperCase()}${order[2]!.slice(-2).toUpperCase()}`;
  return id;
}

/** Both the displayed label and the full reference work in existing searches. */
export function previewReferenceSearch(id: string) {
  return `${id} ${previewReference(id)}`;
}
