<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Customer ordering UI

Before planning, designing, reviewing, or changing any customer ordering screen, read
`CUSTOMER_ORDERING_UI.md` in full. Treat it as the required design and implementation
contract for that surface. Re-read it at the start of every new customer ordering task,
even when the prompt does not mention the file.

This requirement applies to Codex, Cursor, Claude, and any other coding agent working in
this repository. `CLAUDE.md` imports this file, and Cursor and Codex load `AGENTS.md`
directly.
