// Wires every CopyButton on the page: copy `data-copy`, swap the icon (data-state="copied"), change the
// label for a moment and say what happened in the polite live region the button names.
const RESET_MS = 2500;

export function wireCopyButtons(root: ParentNode = document): void {
  for (const btn of root.querySelectorAll<HTMLButtonElement>("button[data-copy]")) {
    const label = btn.querySelector<HTMLElement>("[data-copy-text]");
    let timer: number | undefined;
    btn.addEventListener("click", async () => {
      const live = document.querySelector<HTMLElement>(btn.dataset.copyStatusFor ?? "");
      let ok = true;
      try {
        await navigator.clipboard.writeText(btn.dataset.copy ?? "");
      } catch {
        ok = false;
      }
      if (live) {
        live.textContent = ok
          ? (btn.dataset.copyMessage ?? "Copied.")
          : "Could not copy. Select the text on the page and copy it yourself.";
      }
      if (label) label.textContent = ok ? (btn.dataset.copiedLabel ?? "Copied") : "Copy failed";
      btn.dataset.state = ok ? "copied" : "failed";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        delete btn.dataset.state;
        if (label) label.textContent = btn.dataset.copyLabel ?? "";
      }, RESET_MS);
    });
  }
}
