import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://dr-kurakula-anudeep.vercel.app",
  output: "static",
  // `npm run dev:api` serves api/ on 4322; DEV_API=1 npm run dev proxies /api to it (dev only).
  vite: {
    plugins: [tailwindcss()],
    server: process.env.DEV_API ? { proxy: { "/api": "http://127.0.0.1:4322" } } : undefined,
  },
  trailingSlash: "ignore",
  // No Markdown code blocks on this site; Shiki's inline styles would conflict with the CSP.
  markdown: { syntaxHighlight: false },
  // Hash-based CSP in a <meta> tag on every page: no 'unsafe-inline' for scripts or styles.
  // public/_headers keeps the directives a meta tag cannot carry (frame-ancestors).
  security: {
    csp: true,
  },
});
