import { z } from "zod";

import { getNestAuthConfig } from "./config";

export const nestLinkToken = z.string().regex(/^[a-zA-Z0-9_-]{43}$/);
export const nestAccessToken = z
  .string()
  .max(2048)
  .regex(/^[\w-]+\.[\w-]+\.[\w-]+$/);
const nestUser = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(100),
  email: z.email().max(254),
  emailVerified: z.boolean(),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});
export type NestUser = z.infer<typeof nestUser>;

export class NestAuthError extends Error {
  readonly status: number;
  readonly reason?: "unverified" | "suspended";

  constructor(status: number, reason?: "unverified" | "suspended") {
    super("Account service request failed.");
    this.status = status;
    this.reason = reason;
  }
}

type NestRequestOptions = {
  body?: object;
  method?: "GET" | "POST" | "PUT" | "PATCH";
  bearer?: string;
  cookie?: string;
};

export function nestRequest(path: string, options: NestRequestOptions = {}) {
  return request(path, options, /^\/auth\//);
}

export function nestBusinessRequest(
  path: string,
  options: Omit<NestRequestOptions, "cookie"> & { bearer: string },
) {
  return request(path, options, /^\/(?:business-onboarding\/|businesses(?:\/|$))/);
}

function request(path: string, options: NestRequestOptions, allowedPath: RegExp) {
  const { apiUrl, appUrl } = getNestAuthConfig();
  const url = new URL(path, apiUrl);
  if (url.origin !== apiUrl || !allowedPath.test(url.pathname)) throw new NestAuthError(502);
  return fetch(url, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    body: options.body ? JSON.stringify(options.body) : undefined,
    headers: {
      Accept: "application/json",
      Origin: appUrl,
      ...(options.body && { "Content-Type": "application/json" }),
      ...(options.bearer && { Authorization: "Bearer " + options.bearer }),
      ...(options.cookie && { Cookie: options.cookie }),
    },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
    redirect: "manual",
  });
}

export async function expectNestStatus(response: Response, expected: number) {
  if (response.status === expected) return;
  if (response.status >= 200 && response.status < 400) throw new NestAuthError(502);
  const body = response.status === 403 ? await response.json().catch(() => null) : null;
  const message = typeof body?.message === "string" ? body.message : body?.message?.message;
  const reason =
    message === "Email not verified"
      ? "unverified"
      : message === "Account suspended"
        ? "suspended"
        : undefined;
  throw new NestAuthError(response.status, reason);
}

export async function readNestJson<T>(response: Response, schema: z.ZodType<T>) {
  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new NestAuthError(502);
  return parsed.data;
}

export async function readNestRegistration(response: Response) {
  await expectNestStatus(response, 201);
  return readNestJson(response, nestUser);
}

export async function getNestUser(bearer: string) {
  const response = await nestRequest("/auth/me", { bearer });
  await expectNestStatus(response, 200);
  const user = await readNestJson(response, nestUser);
  if (!user.emailVerified || user.status !== "ACTIVE") throw new NestAuthError(401);
  return user;
}

export function readNestCookie(response: Response, name: "refresh_token" | "oauth_state") {
  for (const header of response.headers.getSetCookie()) {
    const [pair, ...attributes] = header.split(";").map((part) => part.trim());
    if (!pair?.startsWith(name + "=")) continue;
    const value = pair.slice(name.length + 1);
    const maxAge = attributes.find((part) => /^max-age=\d+$/i.test(part));
    const seconds = maxAge ? Number(maxAge.split("=")[1]) : 0;
    if (
      nestLinkToken.safeParse(value).success &&
      Number.isSafeInteger(seconds) &&
      seconds > 0 &&
      attributes.some((part) => /^httponly$/i.test(part))
    )
      return { value, expiresAt: Date.now() + seconds * 1000 };
  }
  throw new NestAuthError(502);
}

const tokenResponse = z.object({
  accessToken: nestAccessToken,
  expiresIn: z.number().int().positive(),
  user: nestUser,
});

export async function readNestTokens(response: Response) {
  await expectNestStatus(response, 200);
  const refresh = readNestCookie(response, "refresh_token");
  const result = await readNestJson(response, tokenResponse);
  return { access: result.accessToken, refresh, userId: result.user.id };
}

export async function verifyNestTokens(tokens: Awaited<ReturnType<typeof readNestTokens>>) {
  const user = await getNestUser(tokens.access);
  if (user.id !== tokens.userId) throw new NestAuthError(502);
  return user;
}
