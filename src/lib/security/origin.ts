export function hasTrustedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const allowedOrigins = new Set([new URL(request.url).origin]);
  for (const configuredUrl of [process.env.APP_URL, process.env.NEXTAUTH_URL]) {
    if (!configuredUrl?.trim()) continue;
    try {
      allowedOrigins.add(new URL(configuredUrl).origin);
    } catch {
      // Invalid deployment URLs are ignored; request URL remains the fallback.
    }
  }
  return allowedOrigins.has(origin);
}
