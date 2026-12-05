// The /ask page: the same panel, mounted in the page instead of a sheet.
import { createRoot } from "react-dom/client";
import Assistant from "./Assistant";

export function mountPage(target: HTMLElement) {
  createRoot(target).render(<Assistant headingId="ask-title" />);
}
