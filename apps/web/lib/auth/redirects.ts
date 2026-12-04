const destinations = new Set([
  "/admin",
  "/workspace",
  "/workspace/team",
  "/onboarding",
  "/reset-password",
]);

/** Auth redirects never accept arbitrary URLs, restaurant IDs, roles, or preview overrides. */
export function safeAuthDestination(input: unknown, fallback = "/admin") {
  if (
    typeof input !== "string" ||
    !input.startsWith("/") ||
    input.startsWith("//") ||
    /[\\\r\n\t]/.test(input)
  )
    return fallback;
  try {
    const target = new URL(input, "https://auth.invalid");
    if (target.origin !== "https://auth.invalid" || !destinations.has(target.pathname))
      return fallback;
    if (target.pathname === "/workspace") return "/admin";
    if (target.pathname === "/workspace/team") return "/admin#team";
    if (target.pathname !== "/onboarding") return target.pathname;
    const step = target.searchParams.get("step");
    return step && ["restaurant", "menu", "tables", "team", "review"].includes(step)
      ? `/onboarding?step=${step}`
      : "/onboarding";
  } catch {
    return fallback;
  }
}

export function isProtectedAppPath(pathname: string) {
  return [
    "/account",
    "/workspace",
    "/onboarding",
    "/reset-password",
    "/admin",
    "/floor-staff",
    "/cashier",
    "/kitchen",
  ].some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function isPreviewOnlyPath(pathname: string) {
  return ["/demo", "/design-system", "/qr-preview", "/r"].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function isDedicatedPreviewPath(pathname: string) {
  return ["/floor-staff", "/cashier", "/kitchen"].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}
