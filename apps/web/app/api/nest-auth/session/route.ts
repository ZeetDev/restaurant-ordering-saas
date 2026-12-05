import { getNestAuthConfig } from "@/lib/auth/config";
import { endNestSession, lookupNestSession, nestPrivateHeaders } from "@/lib/auth/nest-session";
import { nestAuthMode } from "@/lib/deployment-mode";

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: nestPrivateHeaders });
}

async function sessionRequest(request: Request, logout: boolean) {
  if (!nestAuthMode) return reply(null, 404);
  try {
    if (request.headers.get("origin") !== getNestAuthConfig().appUrl) return reply(null, 403);
    if (logout) return reply({ revoked: await endNestSession() });
    const user = await lookupNestSession();
    return user ? reply({ user }) : reply(null, 401);
  } catch {
    return reply(null, 503);
  }
}

export function POST(request: Request) {
  return sessionRequest(request, false);
}

export function DELETE(request: Request) {
  return sessionRequest(request, true);
}
