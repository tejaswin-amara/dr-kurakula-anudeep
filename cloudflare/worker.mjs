// Cloudflare development mirror (ADR 0013). Serves dist/ through the ASSETS binding and keeps the mirror
// out of search results; every page already names the Vercel origin as canonical. The admin is not served here.

const SECURITY = {
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

const NO_ADMIN = /^\/(admin|_admin|api)(\/|$)/;

const withSecurity = (response) => {
  const out = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY)) out.headers.set(name, value);
  return out;
};

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/robots.txt") {
      return withSecurity(
        new Response("User-agent: *\nDisallow: /\n", {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        }),
      );
    }
    if (NO_ADMIN.test(pathname)) return withSecurity(new Response("Not found", { status: 404 }));
    return withSecurity(await env.ASSETS.fetch(request));
  },
};
