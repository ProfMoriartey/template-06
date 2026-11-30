"use client";

import Lenis from "lenis";
import { useEffect, type ReactNode } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

let current: Lenis | null = null;

/** The active smooth-scroll instance, or null (reduced motion, or not mounted yet). Read it in handlers, not during render. */
export const getLenis = () => current;

/**
 * Smooth scrolling driven by GSAP's ticker, so Lenis and ScrollTrigger
 * read the same scroll position on the same frame.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const instance = new Lenis({ lerp: 0.1, wheelMultiplier: 1, autoRaf: false }); // in-page links are handled by PageTransitions
    const tick = (time: number) => instance.raf(time * 1000);

    instance.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    current = instance;

    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      if (current === instance) current = null;
    };
  }, []);

  return <>{children}</>;
}
