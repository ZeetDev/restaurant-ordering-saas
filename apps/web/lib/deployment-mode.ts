/** Preview is a separate, explicit deployment. Production never defaults to demo operations. */
export const previewMode = process.env.NEXT_PUBLIC_APP_MODE === "preview";
