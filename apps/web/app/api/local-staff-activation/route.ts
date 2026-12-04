import { z } from "zod";

import { localDemoAllowed, localDemoToken, setLocalDemoToken } from "@/lib/local-demo-session";
import { activateLocalStaff } from "@/lib/local-demo-store";

function reply(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function POST(request: Request) {
  if (!(await localDemoAllowed())) return reply(null, 404);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply(null, 403);
  const input = z
    .object({ token: z.string().regex(/^[a-f0-9]{64}$/) })
    .strict()
    .safeParse(await request.json().catch(() => null));
  if (!input.success) return reply({ message: "This activation link is invalid." }, 400);
  try {
    const result = await activateLocalStaff(input.data.token, await localDemoToken());
    if (!result?.token)
      return reply(
        {
          message:
            "This link has expired, was already used, or was replaced. Ask your restaurant owner for new access.",
        },
        409,
      );
    await setLocalDemoToken(result.token);
    return reply({
      username: result.username,
      password: result.password,
      name: result.name,
      destination: result.destination,
    });
  } catch {
    return reply(
      {
        message:
          "Activation could not be confirmed. Try signing in, or ask your owner to reset access.",
      },
      503,
    );
  }
}
