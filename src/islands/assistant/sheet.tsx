// The Ask sheet: a native <dialog> opened with showModal(), which traps focus, makes the page behind it
// inert and closes on Escape. Loaded on intent (hover, focus or click of an Ask button), never earlier.
import { createRoot, type Root } from "react-dom/client";
import Assistant from "./Assistant";

let dialog: HTMLDialogElement | undefined;
let root: Root | undefined;
let opener: HTMLElement | null = null;

function build(): HTMLDialogElement {
  const el = document.createElement("dialog");
  el.className = "ask-sheet";
  el.setAttribute("aria-labelledby", "ask-sheet-title");
  const head = document.createElement("div");
  head.className = "ask-sheet-head";
  const title = document.createElement("h2");
  title.id = "ask-sheet-title";
  title.textContent = "Ask about the research";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "ask-btn";
  close.textContent = "Close";
  close.addEventListener("click", () => el.close());
  head.append(title, close);
  const body = document.createElement("div");
  body.className = "ask-sheet-body";
  el.append(head, body);
  // A click on the backdrop (the dialog element itself) closes the sheet.
  el.addEventListener("click", (e) => {
    if (e.target === el) el.close();
  });
  el.addEventListener("close", () => {
    document.documentElement.classList.remove("ask-open");
    opener?.focus();
  });
  document.body.append(el);
  root = createRoot(body);
  root.render(<Assistant headingId="ask-sheet-title" autoFocus />);
  return el;
}

/** Opens the sheet; the conversation is kept in memory while the page stays open. */
export function openSheet(from: HTMLElement | null) {
  opener = from;
  dialog ??= build();
  if (!dialog.open) dialog.showModal();
  document.documentElement.classList.add("ask-open");
  dialog.querySelector<HTMLTextAreaElement>("textarea")?.focus();
}
