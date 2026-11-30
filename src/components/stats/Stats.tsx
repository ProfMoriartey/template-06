"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { site } from "@/content/site";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import styles from "./Stats.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Each reel holds 0–9 twice, so a digit spins one full turn before landing on its value. */
const REEL = Array.from({ length: 20 }, (_, i) => i % 10);
const STEP = 100 / REEL.length; // yPercent per row
const finalShift = (d: number) => -(10 + d) * STEP;

const roll = { duration: 2.1, stagger: 0.1, itemStagger: 0.14, ease: "power4.inOut" };

/**
 * A number whose digits roll like an odometer. Anything that isn't a digit
 * (commas, words, symbols) stays still. The HTML ships showing the final value.
 */
function Odometer({ value }: { value: string }) {
  return (
    <span className={styles.odometer}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className={styles.chars}>
        {[...value].map((ch, i) =>
          /\d/.test(ch) ? (
            <span key={i} className={styles.digit}>
              <span className={styles.reel} data-digit={ch} style={{ transform: `translateY(${finalShift(Number(ch))}%)` }}>
                {REEL.map((n, k) => <span key={k}>{n}</span>)}
              </span>
            </span>
          ) : (
            <span key={i} className={ch === " " ? styles.space : styles.static}>{ch === " " ? " " : ch}</span>
          ),
        )}
      </span>
    </span>
  );
}

export function Stats() {
  const root = useRef<HTMLElement>(null);
  const items = site.stats.items;

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const cells = gsap.utils.toArray<HTMLElement>(`.${styles.item}`, el);
      const rules = el.querySelectorAll(`.${styles.rule}`);
      const captions = el.querySelectorAll(`.${styles.caption}, [data-intro]`);
      const reels = el.querySelectorAll<HTMLElement>(`.${styles.reel}`);

      // the HTML ships showing the final value; wind every reel back to 0 before it rolls
      reels.forEach((r) => (r.style.transform = ""));
      gsap.set(reels, { y: 0, yPercent: 0 });
      gsap.set(rules, { scaleX: 0 });
      gsap.set(captions, { opacity: 0, y: 16, filter: "blur(8px)" });

      ScrollTrigger.create({
        trigger: el,
        start: "top 78%",
        once: true,
        onEnter: () => {
          const tl = gsap.timeline();
          tl.to(rules, { scaleX: 1, duration: 1.2, stagger: roll.itemStagger, ease: "expo.inOut" }, 0);
          tl.to(captions, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.08, ease: "power3.out", clearProps: "filter" }, 0.3);
          cells.forEach((cell, c) => {
            cell.querySelectorAll<HTMLElement>(`.${styles.reel}`).forEach((reel, d) => {
              tl.to(reel, {
                yPercent: finalShift(Number(reel.dataset.digit)),
                duration: roll.duration,
                ease: roll.ease,
              }, 0.15 + c * roll.itemStagger + d * roll.stagger);
            });
          });
        },
      });
    }, el);
    return () => {
      ctx.revert();
      // leave the final values showing if this section is hidden or remounted
      el.querySelectorAll<HTMLElement>(`.${styles.reel}`).forEach((r) => {
        r.style.transform = `translateY(${finalShift(Number(r.dataset.digit))}%)`;
      });
    };
  }, []);

  return (
    <section ref={root} className={styles.stats} aria-labelledby="stats-title">
      <div className={styles.head}>
        <h2 id="stats-title" className="type-mono" data-intro>{site.stats.label}</h2>
        <p className="type-mono" data-intro>{site.stats.footnote}</p>
      </div>
      <dl className={styles.grid}>
        {items.map((s) => (
          <div key={s.caption} className={styles.item}>
            <span className={styles.rule} aria-hidden="true" />
            <dt className={styles.caption}>{s.caption}</dt>
            <dd className={`${styles.value} type-display`}>
              <Odometer value={s.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
