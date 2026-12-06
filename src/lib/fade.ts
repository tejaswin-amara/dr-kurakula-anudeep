// A same-document view transition for changes that would otherwise jump: the theme switch (an abrupt
// light-to-dark flash) and the publication filter. The caller names the classes that select the CSS for it
// (global.css: `vt-fade` is a plain cross-fade, `vt-filtering` names the paper rows so they glide).
//
// Those two callers are small inline scripts that must stay free of imports (the inline-script budget and
// the startup path), so they do not import this file. They ask by event instead: `fadeOr(change, ...classes)`
// (in theme.ts and publications.astro) dispatches `crossfade`, and motion.ts, which every page already
// loads, answers it here. If nothing answers (the module has not arrived yet, or the browser has no view
// transitions) the event is not cancelled and the caller runs the plain change.
//
// One rule from the interruptibility review (docs/APPLE_MOTION_REVIEW.md, section 3): a transition must never
// lock the page. While one plays, the browser paints a snapshot and a press lands on <html>, not on the
// control under the finger, so the second click of a quick pair was lost. A press on the snapshot therefore
// ends the transition at once (the page jumps to its finished state, which is already in the DOM) and is then
// handed to the control that was under the pointer.
let running: ViewTransition | undefined;
let armed = false;

function arm(): void {
  if (armed) return;
  armed = true;
  addEventListener(
    "pointerdown",
    (e) => {
      const transition = running;
      if (!transition || e.target !== document.documentElement) return;
      const { clientX, clientY } = e;
      transition.skipTransition();
      const hand = () => {
        document
          .elementFromPoint(clientX, clientY)
          ?.closest<HTMLElement>("button, a[href], summary")
          ?.click();
      };
      transition.finished.then(hand, hand);
    },
    true,
  );
}

/** Runs `change` inside a view transition that carries `classes` on <html>, or plainly where there is none. */
function crossFade(change: () => void, ...classes: string[]): void {
  if (!document.startViewTransition) {
    change();
    return;
  }
  arm();
  const root = document.documentElement;
  running?.skipTransition(); // a newer change replaces the one in flight; its DOM update has already run
  root.classList.add(...classes);
  const transition = document.startViewTransition(change);
  running = transition;
  const done = () => {
    if (running !== transition) return;
    running = undefined;
    root.classList.remove(...classes);
  };
  transition.finished.then(done, done);
}

/** Answers the `crossfade` event: takes the change over when the browser can run it as a transition. */
export function answerCrossFades(): void {
  addEventListener("crossfade", (e) => {
    if (!document.startViewTransition || !(e instanceof CustomEvent) || !e.cancelable) return;
    const { change, classes } = e.detail as { change: () => void; classes: string[] };
    e.preventDefault();
    crossFade(change, ...classes);
  });
}
