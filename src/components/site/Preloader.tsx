"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { finishIntro } from "@/lib/intro";
import styles from "./Preloader.module.css";

const timing = { min: 0.9, max: 1.6 }; // seconds on screen
const DOTS = 48;
const SEEN_KEY = "vidakai:intro-seen";

/**
 * Ring of dots that fills with a 000–100 counter, then opens like a ripple.
 * Shown once per browser session, never longer than 1.6s, skipped for reduced motion.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current;
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === "1"; } catch {}
    if (!el || seen || prefersReducedMotion()) {
      finishIntro();
      setGone(true);
      return;
    }
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch {}

    const dots = el.querySelectorAll<SVGCircleElement>("circle");
    const num = el.querySelector<HTMLElement>("[data-count]");
    const state = { p: 0 };
    let loaded = document.readyState === "complete";
    const onLoad = () => (loaded = true);
    window.addEventListener("load", onLoad);

    const render = () => {
      const lit = Math.round(state.p * DOTS);
      dots.forEach((d, i) => d.toggleAttribute("data-on", i < lit));
      if (num) num.textContent = String(Math.round(state.p * 100)).padStart(3, "0");
    };

    const tl = gsap.timeline({ onUpdate: render });
    tl.to(state, { p: 0.82, duration: timing.min, ease: "power2.out" });
    tl.call(() => {
      // hold here until the page has loaded, but never past the max
      if (!loaded) {
        tl.pause();
        const go = () => tl.resume();
        window.addEventListener("load", go, { once: true });
        gsap.delayedCall(timing.max - timing.min, go);
      }
    });
    tl.to(state, { p: 1, duration: 0.35, ease: "power1.inOut" });
    tl.to(el.querySelector(`.${styles.ring}`), { scale: 1.6, opacity: 0, duration: 0.7, ease: "expo.in" }, "+=0.05");
    tl.to(el, { clipPath: "circle(0% at 50% 42%)", duration: 0.8, ease: "expo.inOut" }, "<0.25");
    tl.call(finishIntro, [], "<0.35");
    tl.call(() => setGone(true));

    return () => {
      tl.kill();
      window.removeEventListener("load", onLoad);
      finishIntro();
    };
  }, []);

  if (gone) return null;

  return (
    <>
    {/* without JavaScript nothing would ever remove the overlay */}
    <noscript><style>{`.${styles.preloader}{display:none!important}`}</style></noscript>
    <div ref={root} className={styles.preloader} aria-hidden="true">
      <svg className={styles.ring} viewBox="-60 -60 120 120">
        {Array.from({ length: DOTS }, (_, i) => {
          const a = (i / DOTS) * Math.PI * 2 - Math.PI / 2;
          return <circle key={i} cx={Math.cos(a) * 50} cy={Math.sin(a) * 50} r="2.2" />;
        })}
      </svg>
      <p className={`${styles.count} type-mono`}>
        <span>{site.preloader.word}</span>
        <span data-count>000</span>
      </p>
    </div>
    </>
  );
}
