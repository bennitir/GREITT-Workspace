export function previewRlsEnabled() {
  return process.env.VERCEL_ENV === "preview" && process.env.GLOGGT_PREVIEW_RLS_ENABLED === "true";
}
