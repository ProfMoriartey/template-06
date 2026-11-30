"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { gsap, motion, prefersReducedMotion } from "@/lib/gsap";
import { pageEnter } from "@/lib/transition";
import { SplitChars } from "@/components/motion/SplitChars";
import { Media } from "@/components/site/Media";
import { RippleField } from "./RippleField";
import styles from "./Hero.module.css";

const drift = { x: 14, y: 10, hoverScale: 1.04 };

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const [gpu, setGpu] = useState<boolean | null>(null);
  const onReady = useCallback((ok: boolean) => setGpu(ok), []);

  // intro: wordmark letters rise, then the copy and the card settle in
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const chars = el.querySelectorAll(`.${styles.wordmark} .char`);
      const pieces = el.querySelectorAll("[data-intro]");
      if (prefersReducedMotion()) return;
      gsap.set(chars, { yPercent: motion.letter.travel });
      gsap.set(pieces, { opacity: 0, y: 24, filter: "blur(10px)" });
      pageEnter().then(() => {
        gsap.timeline()
          .to(chars, { yPercent: 0, duration: 1.1, stagger: 0.035, ease: "expo.out" }, 0)
          .to(pieces, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.08, ease: "power3.out", clearProps: "filter" }, 0.25);
      });
    }, el);
    return () => ctx.revert();
  }, []);

  // the media card leans toward the cursor on desktop and drifts with scroll on touch
  useEffect(() => {
    const el = root.current, c = card.current;
    if (!el || !c || prefersReducedMotion()) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (hover: hover)", () => {
      const toX = gsap.quickTo(c, "x", { duration: 1.4, ease: "power3.out" });
      const toY = gsap.quickTo(c, "y", { duration: 1.4, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
        toX(nx * drift.x);
        toY(ny * drift.y);
      };
      const leave = () => { toX(0); toY(0); };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
    });
    mm.add("(max-width: 767px), (hover: none)", () => {
      gsap.to(c, { yPercent: -12, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
    });
    return () => mm.revert();
  }, []);

  const hover = (on: boolean) => {
    if (!card.current || prefersReducedMotion()) return;
    gsap.to(card.current.firstElementChild, { scale: on ? drift.hoverScale : 1, duration: on ? 0.6 : 0.8, ease: "expo.out", overwrite: "auto" });
  };

  return (
    <section ref={root} className={styles.hero} id="top" aria-labelledby="hero-title" data-gpu={gpu === null ? undefined : String(gpu)}>
      <RippleField target={root} slot={slot} className={styles.canvas} onReady={onReady} />

      <div className={styles.layout}>
        <aside className={`${styles.facts} type-mono`} data-intro>
          <p>{site.established}<br />{site.city}</p>
          <p>{site.coordinates}</p>
          <dl>
            {site.hours.map((h) => (
              <div key={h.days}><dt>{h.days}</dt><dd>{h.time}</dd></div>
            ))}
          </dl>
          <p>{site.walkIns}</p>
        </aside>

        <div className={styles.stage}>
          <div ref={slot} className={styles.slot} aria-hidden="true" />
          <figure
            ref={card}
            className={styles.card}
            data-intro
            onPointerEnter={() => hover(true)}
            onPointerLeave={() => hover(false)}
          >
            <div className={styles.cardInner}>
              <Media media={site.hero.card.media} priority drift />
              <figcaption className={`${styles.cardBar} type-mono`}>
                <span>{site.hero.card.label}</span>
                <span aria-hidden="true">●</span>
              </figcaption>
            </div>
          </figure>
        </div>

        <div className={styles.copy}>
          <p className={`${styles.eyebrow} type-mono`} data-intro>
            <span className={styles.dot} aria-hidden="true" />
            {site.hero.eyebrow} · {site.hours[0].time}
          </p>
          <h1 id="hero-title" className={styles.headline} data-intro>{site.hero.headline}</h1>
          <p className={styles.body} data-intro>{site.hero.body}</p>
          <a className={styles.cta} href={site.hero.cta.href} data-intro>
            <span>{site.hero.cta.label}</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>

      <p className={`${styles.wordmark} type-display`} aria-hidden="true">
        <SplitChars text={site.name} />
      </p>
    </section>
  );
}
