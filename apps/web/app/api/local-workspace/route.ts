import { localDemoAllowed, localDemoToken } from "@/lib/local-demo-session";
import { applyLocalWorkspaceCommand, localWorkspace } from "@/lib/local-demo-store";
import type { PreviewCommand } from "@/lib/restaurant-preview-model";

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET() {
  if (!(await localDemoAllowed())) return reply(null, 404);
  const workspace = localWorkspace(await localDemoToken());
  return workspace ? reply(workspace) : reply(null, 401);
}

export async function POST(request: Request) {
  if (!(await localDemoAllowed())) return reply(null, 404);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply(null, 403);
  const token = await localDemoToken();
  if (!token) return reply(null, 401);
  const input = (await request.json().catch(() => null)) as {
    id?: string;
    scope?: string;
    command?: PreviewCommand;
  } | null;
  if (
    typeof input?.id !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(input.id) ||
    typeof input.scope !== "string" ||
    typeof input.command?.type !== "string"
  )
    return reply(null, 400);
  try {
    const workspace = applyLocalWorkspaceCommand(token, input.scope, input.id, input.command);
    return workspace ? reply(workspace) : reply(null, 401);
  } catch (error) {
    if (error instanceof Error && "code" in error)
      return reply({ message: "Couldn’t write the local demo file." }, 503);
    return reply(
      { message: error instanceof Error ? error.message : "The change couldn’t be saved." },
      409,
    );
  }
}
