"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out" });
}

export { gsap, ScrollTrigger };

/** Shared motion values, kept in one place so every section feels the same. */
export const motion = {
  letter: { travel: 135, duration: 0.8, stagger: 0.008, ease: "power3.out" },
  letterOut: { duration: 0.38, stagger: 0.004, ease: "power2.in" },
  piece: { blur: 12, rise: 24, duration: 0.9, ease: "power3.out" },
  pieceOut: { duration: 0.5, ease: "power2.in" },
  step: 0.22,
  tagStagger: 0.05,
} as const;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
