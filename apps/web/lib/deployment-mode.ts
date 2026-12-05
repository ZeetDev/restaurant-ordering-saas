/** Local development uses disk-backed fixtures. Hosted builds require an explicit preview opt-in. */
const appMode = process.env.NEXT_PUBLIC_APP_MODE;
export const localDemoMode =
  process.env.NODE_ENV === "development" && (!appMode || appMode === "local");
export const previewMode = localDemoMode || appMode === "preview";
export const nestAuthMode = !previewMode && process.env.AUTH_PROVIDER === "nest";
export const localDemoCookieName = "table-service-local-session";
