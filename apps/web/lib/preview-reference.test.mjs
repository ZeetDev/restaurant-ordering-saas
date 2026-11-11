import assert from "node:assert/strict";
import test from "node:test";

import { previewReference, previewReferenceSearch } from "./preview-reference.ts";

const token = "A5B75C7B9A7594A0C979597FA534C0951";
const order = "R-99489602-31d0-4543-aa2a-40ca6e6a57f3";

test("guest and staff derive stable short labels without changing resource identities", () => {
  assert.equal(previewReference(token), "A-5B75C7B9A7");
  assert.equal(previewReference(`PREVIEW-${token}`), "C-5B75C7B9A7");
  assert.equal(previewReference(order), "R-99489602F3");
  for (const id of [token, `PREVIEW-${token}`, order]) {
    const search = previewReferenceSearch(id).toLowerCase();
    assert.ok(search.includes(id.toLowerCase()));
    assert.ok(search.includes(previewReference(id).toLowerCase()));
    assert.equal(id.includes(previewReference(id)), false);
  }
});

test("existing references and arbitrary identifiers are preserved", () => {
  for (const id of ["A104", "R-204", "M-83432a72168f-001", "bill:V-00124", "", "not-a-uuid"])
    assert.equal(previewReference(id), id);
});
