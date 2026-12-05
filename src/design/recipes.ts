// Shared variants (ADR 0007). Astro components and React islands import these, so a static button and an
// island button render the same classes. Classes must stay literal strings so Tailwind can find them.
import { cva, type VariantProps } from "class-variance-authority";

export const button = cva(
  [
    "inline-flex items-center justify-center gap-2 rounded-control font-sans font-medium",
    "no-underline select-none whitespace-nowrap",
    "transition-[background-color,color,box-shadow,scale] duration-150 ease-out",
    "disabled:cursor-not-allowed disabled:opacity-50",
  ],
  {
    variants: {
      intent: {
        primary: "bg-signal text-paper hover:bg-ink",
        secondary: "bg-paper text-ink shadow-border hover:shadow-border-hover",
        quiet: "text-signal hover:bg-signal-soft",
      },
      size: {
        md: "min-h-11 px-4 text-ui",
        sm: "min-h-9 px-3 text-caption",
      },
      // Scale on press gives tactile feedback; `static` turns it off where motion would distract.
      static: {
        true: "",
        false: "active:not-disabled:scale-[0.96]",
      },
    },
    defaultVariants: { intent: "primary", size: "md", static: false },
  },
);
export type ButtonVariants = VariantProps<typeof button>;

export const badge = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-caption font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-surface text-ink shadow-border",
        signal: "bg-signal-soft text-ink",
        award: "bg-surface text-battery shadow-border",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);
export type BadgeVariants = VariantProps<typeof badge>;

export const card = cva("rounded-card bg-paper p-6 shadow-border", {
  variants: {
    interactive: {
      true: "transition-[box-shadow] duration-150 ease-out hover:shadow-border-hover",
      false: "",
    },
  },
  defaultVariants: { interactive: false },
});

/** Inline text link: signal colour, thin underline that strengthens on hover. */
export const textLink =
  "text-signal underline decoration-1 underline-offset-[0.18em] decoration-signal/40 transition-[text-decoration-color] duration-150 ease-out hover:decoration-signal";
