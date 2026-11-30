"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { LogoMark } from "@/components/site/LogoMark";
import styles from "./Testimonials.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const pad = (n: number) => String(n).padStart(2, "0");
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** How the cards either side of centre recede. */
const depth = { scale: 0.1, blur: 6, fade: 0.4, travel: 0.9, ease: "expo.out" };

/**
 * Looping quote carousel. A single float position drives every card, so buttons,
 * arrow keys, drag and swipe all share one motion. Neighbours shrink, blur and fade.
 */
export function Testimonials() {
  const items = site.testimonials.items;
  const total = items.length;
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pos = useRef({ v: 0 });
  const tween = useRef<gsap.core.Tween | null>(null);
  const [active, setActive] = useState(0);

  // place every card from the current float position
  const render = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-card]");
    const step = (cards[0]?.offsetWidth ?? 0) + parseFloat(getComputedStyle(el).columnGap || "24");
    cards.forEach((card, i) => {
      // shortest signed distance around the loop
      let d = mod(i - pos.current.v, total);
      if (d > total / 2) d -= total;
      const a = Math.min(Math.abs(d), 1.6);
      card.style.transform = `translate3d(${d * step}px, 0, 0) scale(${1 - Math.min(a, 1) * depth.scale})`;
      card.style.filter = a > 0.02 ? `blur(${a * depth.blur}px)` : "";
      card.style.opacity = String(1 - Math.min(a, 1.5) * depth.fade);
      card.style.zIndex = String(10 - Math.round(a * 4));
    });
    const now = mod(Math.round(pos.current.v), total);
    setActive((prev) => (prev === now ? prev : now));
  }, [total]);

  const go = useCallback((target: number) => {
    tween.current?.kill();
    tween.current = gsap.to(pos.current, {
      v: target,
      duration: prefersReducedMotion() ? 0 : depth.travel,
      ease: depth.ease,
      onUpdate: render,
    });
  }, [render]);
  const step = (dir: number) => go(Math.round(pos.current.v) + dir);
  const dragged = useRef(false);

  // clicking a side card brings it to the centre (but not at the end of a drag)
  const bringForward = (i: number) => {
    if (dragged.current) return;
    let d = mod(i - pos.current.v, total);
    if (d > total / 2) d -= total;
    if (Math.abs(d) > 0.5) go(Math.round(pos.current.v + d));
  };

  // layout + resize
  useEffect(() => {
    render();
    const ro = new ResizeObserver(render);
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, [render]);

  // drag and swipe
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let startX = 0, startV = 0, lastX = 0, lastT = 0, vel = 0, dragging = false, width = 1;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      tween.current?.kill();
      startX = lastX = e.clientX;
      lastT = performance.now();
      startV = pos.current.v;
      dragged.current = false;
      width = (el.querySelector<HTMLElement>("[data-card]")?.offsetWidth ?? 400) * 0.9;
      el.dataset.dragging = "";
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      vel = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX;
      lastT = now;
      // capture only once it's a real drag, so a plain click still reaches the card under it
      if (!dragged.current && Math.abs(e.clientX - startX) > 6) {
        dragged.current = true;
        el.setPointerCapture(e.pointerId);
      }
      pos.current.v = startV - (e.clientX - startX) / width;
      render();
    };
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      delete el.dataset.dragging;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      // a quick flick carries to the next card
      const fling = gsap.utils.clamp(-1, 1, -vel * 0.8);
      go(Math.round(pos.current.v + fling));
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [go, render]);

  // entrance
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const intro = el.querySelectorAll("[data-intro]");
      const mark = el.querySelector(`.${styles.mark}`);
      gsap.set(intro, { opacity: 0, y: 28, filter: "blur(10px)" });
      gsap.set(mark, { scale: 0.85, opacity: 0 });
      ScrollTrigger.create({
        trigger: el,
        start: "top 70%",
        once: true,
        onEnter: () => {
          gsap.to(intro, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, stagger: 0.1, ease: "power3.out", clearProps: "filter" });
          gsap.to(mark, { scale: 1, opacity: 1, duration: 2, ease: "expo.out" });
        },
      });
      gsap.to(mark, { rotate: 40, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  };

  return (
    <section ref={root} id="testimonials" className={styles.section} aria-labelledby="testimonials-title">
      <LogoMark className={styles.mark} />

      <header className={styles.head}>
        <p className={`${styles.label} type-mono`} data-intro>{site.testimonials.label}</p>
        <h2 id="testimonials-title" className={`${styles.heading} type-display`} data-intro>
          {site.testimonials.heading}
        </h2>
      </header>

      <div
        className={styles.carousel}
        role="region"
        aria-roledescription="carousel"
        aria-label="Patient reviews"
        tabIndex={0}
        onKeyDown={onKey}
        data-intro
      >
        <div ref={stage} className={styles.stage}>
          {items.map((t, i) => (
            <figure
              key={t.name}
              data-card
              className={styles.card}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${total}`}
              aria-hidden={i !== active}
              onClick={() => bringForward(i)}
            >
              <p className={styles.stars} aria-label={`Rated ${t.rating} out of 5`}>
                {Array.from({ length: 5 }, (_, k) => (
                  <span key={k} aria-hidden="true" data-on={k < t.rating || undefined}>★</span>
                ))}
              </p>
              <blockquote className={styles.quote}>
                <p>{t.quote}</p>
              </blockquote>
              <figcaption className={styles.person}>
                <span className={styles.avatar} aria-hidden="true">{t.name.charAt(0)}</span>
                <span>
                  <span className={styles.name}>{t.name}</span>
                  <span className={`${styles.detail} type-mono`}>{t.detail} · {site.testimonials.source}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className={styles.controls}>
          <button type="button" className={styles.nav} onClick={() => step(-1)} aria-label="Previous review">←</button>
          <p className={`${styles.count} type-mono`} aria-live="polite">
            {pad(active + 1)} / {pad(total)}
          </p>
          <button type="button" className={styles.nav} onClick={() => step(1)} aria-label="Next review">→</button>
        </div>
      </div>
    </section>
  );
}
