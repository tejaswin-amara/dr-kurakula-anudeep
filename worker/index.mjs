// Legacy Cloudflare Worker entry, kept until the Vercel site is live (ADR 0009, Phase 5b). The admin
// logic now lives in server/admin/handler.ts; this file only routes: admin paths to it, every other URL
// to the static assets. Deleted with wrangler.jsonc once the redirect-only Worker takes over.
import { handleAdmin } from "../server/admin/handler.ts";

export async function handle(request, env, fetchImpl) {
  const limitLogin = env.LOGIN_LIMITER
    ? async (req) =>
        (await env.LOGIN_LIMITER.limit({ key: req.headers.get("CF-Connecting-IP") ?? "unknown" }))
          .success
          ? "ok"
          : "limited"
    : undefined;
  return (await handleAdmin(request, env, { fetchImpl, limitLogin })) ?? env.ASSETS.fetch(request);
}

export default { fetch: (request, env) => handle(request, env, fetch) };
