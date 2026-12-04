import { z } from "zod";

import { validateLiveCredentials } from "@/lib/auth/validation";
import { localDemoAllowed, localDemoToken, setLocalDemoToken } from "@/lib/local-demo-session";
import { changeLocalAccountPassword } from "@/lib/local-demo-store";

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!(await localDemoAllowed())) return reply(null, 404);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply(null, 403);
  const input = z
    .object({
      currentPassword: z.string().max(128),
      password: z.string().max(128),
      confirmation: z.string().max(128),
    })
    .strict()
    .safeParse(await request.json().catch(() => null));
  if (!input.success) return reply({ message: "Check your password entries." }, 400);
  const errors = validateLiveCredentials({ email: "", ...input.data }, "password");
  if (!input.data.currentPassword) errors.currentPassword = "Enter your current password.";
  if (Object.keys(errors).length) return reply({ errors }, 400);
  try {
    const session = await changeLocalAccountPassword(
      await localDemoToken(),
      input.data.currentPassword,
      input.data.password,
    );
    if (!session)
      return reply(
        {
          message: "Couldn’t change your password. Check your current password or try again later.",
        },
        409,
      );
    await setLocalDemoToken(session);
    return reply({ saved: true });
  } catch {
    return reply(
      { message: "Password change could not be confirmed. Try signing in with your new password." },
      503,
    );
  }
}
