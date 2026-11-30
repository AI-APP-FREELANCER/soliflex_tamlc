import type { FocusEvent } from "react";

/**
 * Attach as onFocus on a form field inside a scrollable modal. Mobile browsers
 * only auto-scroll a focused field into view when it sits directly in the page
 * flow - inside a modal's own `overflow-y-auto` container (see Modal.tsx) that
 * doesn't happen, so the on-screen keyboard can cover the field the user is
 * typing into. The timeout waits for the keyboard's resize to finish before
 * scrolling, since doing it immediately on focus races the viewport shrinking.
 */
export function scrollFieldIntoView(e: FocusEvent<HTMLElement>) {
  const target = e.currentTarget;
  setTimeout(() => {
    target.scrollIntoView({ block: "center", behavior: "smooth" });
  }, 300);
}
