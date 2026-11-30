"use client";

/**
 * One-shot signal between the preloader and the hero.
 * The hero waits on introDone(); the preloader calls finishIntro() as it leaves.
 */
let resolve: () => void = () => {};
let done = false;
const promise: Promise<void> | null = typeof window === "undefined" ? null : new Promise<void>((r) => (resolve = r));

export const finishIntro = () => {
  if (done) return;
  done = true;
  resolve();
};

export const introDone = () => promise ?? Promise.resolve();
