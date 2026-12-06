// Theme toggle. The page follows the system (live) until the visitor presses the button; a press flips the
// theme that is showing and stores that choice. A choice that equals the system setting (pressed back, or the
// system changed to match) is cleared, so the page follows the system again. A tiny inline script in <head> (BaseLayout) applies a
// stored choice before the first paint, so this file only handles presses, the system changing, the button state and storage.
// Storage can throw (private modes, blocked cookies): the press still works for the open page then.
// The switch cross-fades instead of flashing: motion.ts answers the `crossfade` event with a view transition
// (fade.ts). Nothing answers in an automated browser or before motion.ts has loaded: the plain change runs.

type Theme = "light" | "dark";

const THEME_KEY = "theme";
const isTheme = (v: unknown): v is Theme => v === "light" || v === "dark";

const systemDark = () => matchMedia("(prefers-color-scheme: dark)");
const systemTheme = (): Theme => (systemDark().matches ? "dark" : "light");

/** The theme showing now: the stored choice on <html data-theme>, else the system setting. */
function effectiveTheme(): Theme {
  const set = document.documentElement.dataset.theme;
  return isTheme(set) ? set : systemTheme();
}

/** theme-color metas: one per scheme (data-scheme). `theme` pins the matching one; null gives them back to the system. */
function pinMetas(theme: Theme | null): void {
  for (const m of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"][data-scheme]',
  ))
    m.media =
      theme === null
        ? `(prefers-color-scheme: ${m.dataset.scheme})`
        : m.dataset.scheme === theme
          ? "all"
          : "not all";
}

/** Show `theme` as a stored choice, or (null) hand the page back to the system setting. */
function apply(theme: Theme | null): void {
  if (theme === null) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  pinMetas(theme);
}

const store = (theme: Theme | null): void => {
  try {
    if (theme === null) localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // storage blocked: the choice holds until the page is left
  }
};

/** A stored choice that equals the system setting is no choice: drop it so the page follows the system. */
function reconcile(): void {
  const set = document.documentElement.dataset.theme;
  if (isTheme(set) && set === systemTheme()) {
    apply(null);
    store(null);
  }
}

/** A cancelable request to run `change` as a cross-fade; dispatchEvent returns false when it was taken. */
const fadeRequest = (change: () => void, ...classes: string[]) =>
  new CustomEvent("crossfade", { cancelable: true, detail: { change, classes } });

export function initThemeToggle(): void {
  const button = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  if (!button) return;
  const sync = () => button.setAttribute("aria-pressed", String(effectiveTheme() === "dark"));

  button.addEventListener("click", () => {
    const next: Theme = effectiveTheme() === "dark" ? "light" : "dark";
    // Pressing toward the system setting is not a choice: the page follows the system again.
    const choice = next === systemTheme() ? null : next;
    document.documentElement.dataset.themeFlip = ""; // lets the new icon turn in (theme-toggle.css)
    const change = () => {
      apply(choice);
      sync(); // after the change: under a transition it lands a frame later
    };
    const taken = !navigator.webdriver && !dispatchEvent(fadeRequest(change, "vt-fade"));
    if (!taken) change();
    store(choice);
  });

  // The system setting changed: a stored choice that now equals it is dropped; either way the state follows.
  systemDark().addEventListener("change", () => {
    reconcile();
    sync();
  });
  // Another tab made or cleared a choice
  addEventListener("storage", (e) => {
    if (e.key !== THEME_KEY && e.key !== null) return;
    apply(isTheme(e.newValue) ? e.newValue : null);
    reconcile();
    sync();
  });
  reconcile(); // a choice stored while the system differed may equal it by now
  sync();
}
