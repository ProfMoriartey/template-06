"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { site, type ProcessStep } from "@/content/site";
import { gsap, ScrollTrigger, motion, prefersReducedMotion } from "@/lib/gsap";
import { getLenis } from "@/components/motion/SmoothScroll";
import { SplitChars } from "@/components/motion/SplitChars";
import { Media } from "@/components/site/Media";
import styles from "./Process.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Scroll budget, in viewport heights. The section pins for the sum of these.
 * lead: big title holds · morph: title shrinks to the corner · hold: first step settles
 * slide: each further step · tail: rest before unpinning
 */
const timing = { lead: 0.3, morph: 0.8, reveal: 0.4, hold: 0.45, slide: 1.1, tail: 0.25 };
const snap = { pull: 0.7, min: 0.45, max: 1.1 };
const parallax = 18; // % the media pans against the slide

type Mode = "pinned" | "stacked";

export function Process() {
  const [mode, setMode] = useState<Mode>("stacked");

  useIsoLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 900px) and (min-height: 560px)");
    const pick = () => setMode(mq.matches && !prefersReducedMotion() ? "pinned" : "stacked");
    pick();
    mq.addEventListener("change", pick);
    return () => mq.removeEventListener("change", pick);
  }, []);

  const steps = site.process.steps as readonly ProcessStep[];
  return mode === "pinned" ? <Pinned steps={steps} /> : <Stacked steps={steps} />;
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function StepCopy({ step, index, total, className }: { step: ProcessStep; index: number; total: number; className?: string }) {
  return (
    <div className={`${styles.copy} ${className ?? ""}`} data-step={index}>
      <p className={`${styles.label} type-mono`}>
        <SplitChars text={`[ ${step.label} ]`} />
        <span className="sr-only">, step {index + 1} of {total}</span>
      </p>
      <div className={styles.text}>
        <h3 className={styles.stepTitle} data-piece>{step.title}</h3>
        <p className={styles.stepBody} data-piece>{step.body}</p>
        <ul className={styles.tags} data-piece-group>
          {step.tags.map((t) => <li key={t} data-tag>{t}</li>)}
        </ul>
      </div>
    </div>
  );
}

function Counter({ index, total }: { index: number; total: number }) {
  return (
    <p className={`${styles.counter} type-display`} aria-hidden="true">
      <span className={styles.odo}>
        <span className={styles.odoReel} style={{ transform: `translateY(${-index}em)` }}>
          {Array.from({ length: total }, (_, i) => <span key={i}>{i + 1}</span>)}
        </span>
      </span>
      <span>—</span>
      <span>{total}</span>
    </p>
  );
}

const q = <T extends Element = HTMLElement>(root: Element | null | undefined, sel: string) =>
  root ? Array.from(root.querySelectorAll<T>(sel)) : [];

/** Animate one step's copy in: label letters roll up, then title, body, tags sharpen out of blur. */
function copyIn(tl: gsap.core.Timeline, el: Element | null, at: number, dir = 1) {
  if (!el) return;
  tl.fromTo(q(el, ".char"), { yPercent: motion.letter.travel * dir }, {
    yPercent: 0, duration: motion.letter.duration, stagger: motion.letter.stagger, ease: motion.letter.ease,
  }, at);
  tl.fromTo(q(el, "[data-piece]"), { opacity: 0, y: motion.piece.rise * dir, filter: `blur(${motion.piece.blur}px)` }, {
    opacity: 1, y: 0, filter: "blur(0px)", duration: motion.piece.duration, stagger: 0.08, ease: motion.piece.ease, clearProps: "filter",
  }, at + motion.step);
  tl.fromTo(q(el, "[data-tag]"), { opacity: 0, y: 12 * dir, filter: `blur(${motion.piece.blur}px)` }, {
    opacity: 1, y: 0, filter: "blur(0px)", duration: motion.piece.duration, stagger: motion.tagStagger, ease: motion.piece.ease, clearProps: "filter",
  }, at + motion.step * 2);
}

/** Animate one step's copy out, leaving in the scroll direction. */
function copyOut(tl: gsap.core.Timeline, el: Element | null, at: number, dir = 1) {
  if (!el) return;
  tl.to(q(el, ".char"), { yPercent: -motion.letter.travel * dir, duration: motion.letterOut.duration, stagger: motion.letterOut.stagger, ease: motion.letterOut.ease }, at);
  tl.to(q(el, "[data-piece], [data-tag]"), { opacity: 0, y: -motion.piece.rise * dir, filter: `blur(${motion.piece.blur}px)`, duration: motion.pieceOut.duration, ease: motion.pieceOut.ease }, at);
}

/* ------------------------------------------------------------------ */
/* Desktop: pinned, horizontal, scroll-scrubbed                        */
/* ------------------------------------------------------------------ */

function Pinned({ steps }: { steps: readonly ProcessStep[] }) {
  const root = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const chrome = useRef<HTMLDivElement>(null);
  const rule = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const total = steps.length;

  useIsoLayoutEffect(() => {
    const el = root.current, pinEl = pin.current, trackEl = track.current, titleEl = title.current;
    if (!el || !pinEl || !trackEl || !titleEl) return;

    const ctx = gsap.context(() => {
      const copies = q(pinEl, `.${styles.overlay} [data-step]`);
      const medias = q(trackEl, "[data-media]");
      const setX = gsap.quickSetter(trackEl, "x", "px");
      const setMedia = medias.map((m) => gsap.quickSetter(m, "xPercent"));

      // everything hidden until the title has shrunk
      gsap.set(q(pinEl, `.${styles.overlay} .char`), { yPercent: motion.letter.travel });
      gsap.set(q(pinEl, `.${styles.overlay} [data-piece], .${styles.overlay} [data-tag]`), { opacity: 0 });
      gsap.set(chrome.current, { opacity: 0 });
      gsap.set(rule.current, { scaleX: 0 });
      gsap.set(q(titleEl, ".char"), { yPercent: motion.letter.travel });

      // title letters rise as the section arrives
      ScrollTrigger.create({
        trigger: el, start: "top 70%", once: true,
        onEnter: () => gsap.to(q(titleEl, ".char"), { yPercent: 0, duration: 1, stagger: 0.03, ease: "expo.out" }),
      });

      // big title → corner. Measured once per refresh.
      const morph = { big: 1 };
      let scaleFrom = 1, yFrom = 0;
      const measureTitle = () => {
        const w = titleEl.offsetWidth || 1;
        scaleFrom = Math.min((window.innerWidth * 0.86) / w, 9);
        yFrom = window.innerHeight * 0.06;
      };
      const applyTitle = () => {
        const s = 1 + (scaleFrom - 1) * morph.big;
        titleEl.style.transform = `translate3d(0, ${yFrom * morph.big}px, 0) scale(${s})`;
      };
      measureTitle();
      applyTitle();

      // copy state machine, driven from the scrubbed timeline
      let current = 0;
      let revealed = false;
      let running: gsap.core.Timeline | null = null;

      const showChrome = (on: boolean) => {
        revealed = on;
        running?.kill();
        const tl = (running = gsap.timeline());
        if (on) {
          tl.to(chrome.current, { opacity: 1, duration: 0.6, ease: "power2.out" }, 0);
          copyIn(tl, copies[current], motion.step);
        } else {
          tl.to(chrome.current, { opacity: 0, duration: 0.4, ease: "power2.in" }, 0);
          copyOut(tl, copies[current], 0, -1);
        }
      };

      const goTo = (next: number) => {
        if (next === current) return;
        const dir = next > current ? 1 : -1;
        const prev = current;
        current = next;
        setActive(next);
        if (!revealed) return;
        running?.kill();
        const tl = (running = gsap.timeline());
        // hide every other step instantly-ish in case a fast scroll skipped one
        copies.forEach((c, i) => { if (i !== prev && i !== next) gsap.set(q(c, ".char"), { yPercent: motion.letter.travel }); });
        copyOut(tl, copies[prev], 0, dir);
        copyIn(tl, copies[next], 0.42, dir);
      };

      // soft "pull" toward each step so slides linger, then glide
      const pull = (p: number) => {
        const f = Math.floor(p), t = p - f;
        return f + t - (snap.pull / (2 * Math.PI)) * Math.sin(2 * Math.PI * t);
      };

      const ruleTo = gsap.quickTo(rule.current, "scaleX", { duration: 1.2, ease: "expo.out" });
      let tl: gsap.core.Timeline | null = null;

      const marks = { morphStart: 0, morphEnd: 0, reveal: 0, slideStart: 0, slideEnd: 0 };
      const pos = { v: 0 };

      const update = () => {
        if (!tl) return;
        const t = tl.time();
        const eased = pull(pos.v);
        const idx = Math.round(eased);
        const shouldReveal = t >= marks.reveal - 0.001;
        if (shouldReveal !== revealed) showChrome(shouldReveal);
        goTo(idx);
        setX(-eased * pinEl.clientWidth);
        setMedia.forEach((set, i) => set(-gsap.utils.clamp(-1, 1, i - eased) * parallax));
        ruleTo(revealed ? (eased + 1) / total : 0);
        applyTitle();
      };

      tl = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: update,
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => `+=${Math.round((tl?.duration() ?? 1) * window.innerHeight)}`,
          pin: pinEl,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefresh: () => { measureTitle(); update(); },
        },
      });
      tl.to({}, { duration: timing.lead });
      marks.morphStart = tl.duration();
      tl.to(morph, { big: 0, duration: timing.morph, ease: "power2.inOut" });
      marks.morphEnd = tl.duration();
      marks.reveal = marks.morphStart + timing.morph * timing.reveal;
      tl.to({}, { duration: timing.hold });
      marks.slideStart = tl.duration();
      tl.to(pos, { v: total - 1, duration: (total - 1) * timing.slide });
      marks.slideEnd = tl.duration();
      tl.to({}, { duration: timing.tail });

      // when scrolling stops between steps, settle on the nearest one
      const settle = () => {
        if (!tl) return;
        const st = tl.scrollTrigger;
        if (!st?.isActive) return;
        const t = st.progress * tl.duration();
        if (t <= marks.slideStart + 0.001 || t >= marks.slideEnd - 0.001) return;
        const raw = (t - marks.slideStart) / timing.slide;
        const nearest = Math.round(raw);
        const off = Math.abs(nearest - raw);
        if (off < 0.004) return;
        const y = st.start + ((marks.slideStart + nearest * timing.slide) / tl.duration()) * (st.end - st.start);
        const duration = gsap.utils.clamp(snap.min, snap.max, off * 2.2);
        const l = getLenis();
        if (l) l.scrollTo(y, { duration, easing: (x: number) => 1 - (1 - x) ** 3 });
        else window.scrollTo({ top: y, behavior: "smooth" });
      };
      ScrollTrigger.addEventListener("scrollEnd", settle);
      ScrollTrigger.refresh();
      update();
      return () => ScrollTrigger.removeEventListener("scrollEnd", settle);
    }, el);

    return () => ctx.revert();
  }, [total]);

  return (
    <section ref={root} id="process" className={styles.process} aria-labelledby="process-title" data-header="dark">
      <div ref={pin} className={styles.pin}>
        <div ref={track} className={styles.track}>
          {steps.map((s, i) => (
            <div className={styles.slide} key={s.key} aria-hidden={i !== active}>
              <div className={styles.mediaWrap} data-media>
                <Media media={s.media} />
              </div>
              <div className={styles.scrim} />
            </div>
          ))}
        </div>

        <h2 ref={title} id="process-title" className={`${styles.title} type-display`}>
          <SplitChars text={site.process.title} />
        </h2>

        <div ref={chrome} className={styles.chrome}>
          <Counter index={active} total={total} />
        </div>

        <div className={styles.overlay}>
          <div className={styles.ruleTrack}><span ref={rule} className={styles.rule} /></div>
          <ol className={styles.stack}>
            {steps.map((s, i) => (
              <li key={s.key} className={styles.stackItem} aria-current={i === active ? "step" : undefined} aria-hidden={i !== active}>
                <StepCopy step={s} index={i} total={total} />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Phones and reduced motion: stacked sticky slides                   */
/* ------------------------------------------------------------------ */

const exit = { scale: 0.92, opacity: 0.35, blur: 10 };

function Stacked({ steps }: { steps: readonly ProcessStep[] }) {
  const root = useRef<HTMLElement>(null);
  const total = steps.length;

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const slides = q(el, `.${styles.sSlide}`);
      const head = el.querySelector(`.${styles.sHead}`);
      gsap.set(q(head, ".char"), { yPercent: motion.letter.travel });
      ScrollTrigger.create({
        trigger: el, start: "top 75%", once: true,
        onEnter: () => gsap.to(q(head, ".char"), { yPercent: 0, duration: 1, stagger: 0.03, ease: "expo.out" }),
      });

      slides.forEach((slide, i) => {
        const copy = slide.querySelector("[data-step]");
        gsap.set(q(copy, ".char"), { yPercent: motion.letter.travel });
        gsap.set(q(copy, "[data-piece], [data-tag]"), { opacity: 0 });
        ScrollTrigger.create({
          trigger: slide, start: "top 55%", once: true,
          onEnter: () => copyIn(gsap.timeline(), copy, 0),
        });
        const next = slides[i + 1];
        const inner = slide.querySelector(`.${styles.sInner}`);
        if (!next || !inner) return;
        gsap.fromTo(inner, { scale: 1, opacity: 1, filter: "blur(0px)" }, {
          scale: exit.scale, opacity: exit.opacity, filter: `blur(${exit.blur}px)`, ease: "power1.in",
          scrollTrigger: { trigger: next, start: "top bottom", end: "top top", scrub: 0.6 },
        });
      });
    }, el);
    return () => ctx.revert();
  }, [total]);

  return (
    <section ref={root} id="process" className={styles.stacked} aria-labelledby="process-title" data-header="dark">
      <h2 id="process-title" className={`${styles.sHead} type-display`}>
        <SplitChars text={site.process.title} />
      </h2>
      <ol className={styles.sList}>
        {steps.map((s, i) => (
          <li key={s.key} className={styles.sSlide}>
            <div className={styles.sInner}>
              <div className={styles.mediaWrap}><Media media={s.media} /></div>
              <div className={styles.scrim} />
              <div className={styles.sTop}>
                <span className="type-display">{site.process.title}</span>
                <span className="type-display" aria-hidden="true">{i + 1} — {total}</span>
              </div>
              <div className={styles.sBottom}>
                <span className={styles.sRule} style={{ transform: `scaleX(${(i + 1) / total})` }} />
                <StepCopy step={s} index={i} total={total} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
