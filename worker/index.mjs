// Cloudflare Worker for /admin. Only /admin and /api/admin/* reach this code (see run_worker_first in
// wrangler.jsonc); every other URL is served straight from the static assets.
import { handleApi, MAX_BODY } from "../scripts/admin/core.mjs";
import { loginHtml, messagePage, panelHtml } from "../scripts/admin/pages.mjs";
import {
  COOKIE,
  checkPassword,
  clearCookie,
  makeSession,
  readCookie,
  sessionCookie,
  sessionValid,
} from "./auth.mjs";
import { createGithubStore } from "./github.mjs";

const csp =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const baseHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  // Not "no-referrer": with that policy browsers send "Origin: null" on the login form POST, which the
  // origin check below would reject.
  "Referrer-Policy": "same-origin",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": csp,
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  // Cloudflare's _headers file does not apply to responses the Worker makes, so these are set here.
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const LOGIN_MAX = 4096;

/** Reads at most `max` bytes of the body, whatever the headers claim. Returns null when over. */
async function boundedText(request, max) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  return new TextDecoder().decode(all);
}
// Browsers send Sec-Fetch-Site; when present, a write must come from this very origin.
const crossSite = (request) => {
  const site = request.headers.get("sec-fetch-site");
  return site !== null && site !== "same-origin";
};
const html = (body, status = 200, extra = {}) =>
  new Response(body, {
    status,
    headers: { ...baseHeaders, "Content-Type": "text/html; charset=utf-8", ...extra },
  });
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...baseHeaders, "Content-Type": "application/json; charset=utf-8" },
  });

const configured = (env) =>
  Boolean(env.ADMIN_PASSWORD_HASH && env.SESSION_SECRET && env.GITHUB_TOKEN) &&
  /^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPO ?? "") &&
  /^[\w./-]+$/.test(env.GITHUB_BRANCH ?? "main");

async function login(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (env.LOGIN_LIMITER && !(await env.LOGIN_LIMITER.limit({ key: ip })).success)
    return html(loginHtml("Too many attempts. Wait a minute and try again."), 429);
  const text = await boundedText(request, LOGIN_MAX);
  if (text === null) return html(loginHtml("Request too large."), 413);
  const password = new URLSearchParams(text).get("password");
  if (typeof password !== "string" || !(await checkPassword(password, env.ADMIN_PASSWORD_HASH)))
    return html(loginHtml("Wrong password."), 401);
  return new Response(null, {
    status: 303,
    headers: {
      ...baseHeaders,
      Location: "/admin",
      "Set-Cookie": sessionCookie(await makeSession(env.SESSION_SECRET)),
    },
  });
}

export async function handle(request, env, fetchImpl) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const isAdmin = path === "/admin";
  const isApi = path.startsWith("/api/admin/");
  if (!isAdmin && !isApi) return env.ASSETS.fetch(request);

  if (!configured(env)) {
    return isApi
      ? json({ error: "Admin is not set up yet" }, 503)
      : html(
          messagePage(
            "Admin is not set up",
            "The password, session secret and GitHub token have not been added to this Worker yet. See docs/ADMIN.md.",
          ),
          503,
        );
  }
  const authed = await sessionValid(
    env.SESSION_SECRET,
    readCookie(request.headers.get("cookie"), COOKIE),
  );

  if (isAdmin) {
    if (request.method !== "GET" && request.method !== "HEAD")
      return json({ error: "Method not allowed" }, 405);
    return authed ? html(panelHtml()) : html(loginHtml());
  }

  if (path === "/api/admin/login") {
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (request.headers.get("origin") !== url.origin || crossSite(request))
      return json({ error: "Bad origin" }, 403);
    return login(request, env);
  }
  if (!authed) return json({ error: "Not signed in" }, 401);
  if (
    request.method !== "GET" &&
    (request.headers.get("origin") !== url.origin || crossSite(request))
  )
    return json({ error: "Bad origin" }, 403);

  if (path === "/api/admin/logout") {
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    return new Response(null, {
      status: 204,
      headers: { ...baseHeaders, "Set-Cookie": clearCookie },
    });
  }

  let bodyText = "";
  if (request.method === "PUT" || request.method === "POST") {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY)
      return json({ error: "Request too large" }, 413);
    bodyText = await request.text();
    if (bodyText.length > MAX_BODY) return json({ error: "Request too large" }, 413);
  }
  const [status, body] = await handleApi({
    method: request.method,
    route: path.slice("/api/admin".length),
    query: url.searchParams,
    bodyText,
    store: createGithubStore(env, fetchImpl),
  });
  if (path === "/api/admin/tree" && status === 200) body.mode = "hosted";
  return json(body, status);
}

export default { fetch: (request, env) => handle(request, env, fetch) };
