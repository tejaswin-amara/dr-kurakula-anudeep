// Loaded on every page, but tiny and React-free: asks the health endpoint once per session and, only when
// the assistant is on, reveals the Ask buttons. The panel's code (React, ~the whole island) loads on
// intent: hover or focus prefetches it, a click mounts it.
import { assistantEnabled } from "./assistant/protocol";

const buttons = document.querySelectorAll<HTMLButtonElement>("[data-ask-open]");
let loading: Promise<typeof import("./assistant/sheet")> | undefined;
const load = () => {
  loading ??= import("./assistant/sheet");
  return loading;
};

if (buttons.length > 0) {
  assistantEnabled().then((enabled) => {
    if (!enabled) return;
    for (const button of buttons) {
      button.hidden = false;
      button.addEventListener("pointerenter", load, { once: true });
      button.addEventListener("focus", load, { once: true });
      button.addEventListener("click", async () => (await load()).openSheet(button));
    }
  });
}
