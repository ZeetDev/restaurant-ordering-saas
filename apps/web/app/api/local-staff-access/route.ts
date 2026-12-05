import { z } from "zod";

import { localDemoAllowed, localDemoToken } from "@/lib/local-demo-session";
import {
  createLocalStaffAccess,
  localDemoIdentity,
  localStaffCredentials,
  rememberLocalStaffPanel,
} from "@/lib/local-demo-store";
import { managedStaffInputSchema } from "@/lib/staff-credentials";

import { staffPanels } from "@/data/static/admin-staff";

const requestSchema = z.union([
  managedStaffInputSchema,
  z.object({ action: z.literal("remember"), panel: z.enum(staffPanels) }).strict(),
  z.object({ action: z.literal("credentials"), id: z.string().min(1).max(100) }).strict(),
]);

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!(await localDemoAllowed())) return reply(null, 404);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply(null, 403);
  const token = await localDemoToken();
  if (!token) return reply(null, 401);
  const input = requestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success)
    return reply({ message: "Check the person’s name, email and panel access." }, 400);
  try {
    if (input.data.action === "credentials") {
      if (localDemoIdentity(token)?.role !== "owner")
        return reply({ message: "Only the restaurant owner can view staff passwords." }, 403);
      return reply(localStaffCredentials(token, input.data.id) ?? null);
    }
    if (input.data.action === "remember") {
      rememberLocalStaffPanel(token, input.data.panel);
      return reply({ saved: true });
    }
    return reply(await createLocalStaffAccess(token, input.data));
  } catch (cause) {
    if (cause instanceof Error && "code" in cause)
      return reply({ message: "Couldn’t save staff access. Try again." }, 503);
    return reply(
      { message: cause instanceof Error ? cause.message : "Couldn’t save staff access." },
      409,
    );
  }
}
