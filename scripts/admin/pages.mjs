// HTML for the admin pages. Plain markup with no inline script or style, so the strict CSP holds.
const head = (title) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${title}</title>
  <link rel="stylesheet" href="/_admin/app.css">
</head>
<body>
`;

export const panelHtml = () =>
  `${head("Site admin")}  <header class="bar">
    <h1>Site admin</h1>
    <label class="pick">File <select id="file"></select></label>
    <button type="button" id="new-file">New page</button>
    <button type="button" id="upload-btn">Upload image</button>
    <input type="file" id="upload" accept="image/png,image/jpeg,image/webp" hidden>
    <div class="actions">
      <button type="button" id="mode-form" aria-pressed="true">Form</button>
      <button type="button" id="mode-raw" aria-pressed="false">Raw JSON</button>
      <button type="button" id="save" class="primary" disabled>Save</button>
      <button type="button" id="delete" class="danger" hidden>Delete</button>
      <button type="button" id="logout" hidden>Sign out</button>
    </div>
  </header>
  <p id="status" role="status" aria-live="polite"></p>
  <ul id="errors" class="errors" aria-label="Problems found"></ul>
  <main id="editor"></main>
  <script src="/_admin/app.js"></script>
</body>
</html>
`;

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** `message` is shown above the form (a fixed string chosen by the server, never user input). */
export const loginHtml = (message = "") =>
  `${head("Sign in")}  <main class="login">
    <h1>Site admin</h1>
    ${message ? `<p class="errors" role="alert">${escapeHtml(message)}</p>` : ""}
    <form method="post" action="/api/admin/login">
      <div class="field">
        <label for="pw">Password</label>
        <input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
      </div>
      <button type="submit" class="primary">Sign in</button>
    </form>
  </main>
</body>
</html>
`;

export const messagePage = (title, text) =>
  `${head(title)}  <main class="login">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(text)}</p>
  </main>
</body>
</html>
`;
