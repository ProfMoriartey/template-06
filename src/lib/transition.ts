"use client";

import { introDone } from "./intro";

/**
 * Shared state between the page transition and the pages it reveals.
 * Pages call pageEnter() before playing their entrance, so the entrance starts
 * as the new page is uncovered, not hidden behind the overlay.
 */
let covering = false;
const waiting: Array<() => void> = [];

export const setCovering = (on: boolean) => {
  covering = on;
  if (!on) waiting.splice(0).forEach((resolve) => resolve());
};

const whenUncovered = () => (covering ? new Promise<void>((r) => waiting.push(r)) : Promise.resolve());

/** Resolves once the preloader has finished and no page transition is covering the screen. */
export const pageEnter = () => introDone().then(whenUncovered);

/**
 * Next keeps recently visited pages mounted but hidden, so the same id can exist twice.
 * Always resolve in-page targets against what is actually on screen.
 */
export const findVisible = (selector: string): HTMLElement | null => {
  if (!selector || selector === "#") return null;
  try {
    return (
      Array.from(document.querySelectorAll<HTMLElement>(selector)).find((el) => el.getClientRects().length > 0) ?? null
    );
  } catch {
    return null;
  }
};
