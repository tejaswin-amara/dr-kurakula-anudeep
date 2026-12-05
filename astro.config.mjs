import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://dr-kurakula-anudeep.tejaswinamara.workers.dev",
  output: "static",
  vite: { plugins: [tailwindcss()] },
  trailingSlash: "ignore",
  // No Markdown code blocks on this site; Shiki's inline styles would conflict with the CSP.
  markdown: { syntaxHighlight: false },
  // Hash-based CSP in a <meta> tag on every page: no 'unsafe-inline' for scripts or styles.
  // public/_headers keeps the directives a meta tag cannot carry (frame-ancestors).
  security: {
    csp: true,
  },
});
