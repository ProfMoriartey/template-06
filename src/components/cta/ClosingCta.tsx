"use client";

import { Fragment, useEffect, useLayoutEffect, useRef } from "react";
import { site } from "@/content/site";
import { gsap, ScrollTrigger, motion, prefersReducedMotion } from "@/lib/gsap";
import { Media } from "@/components/site/Media";
import { LogoMark } from "@/components/site/LogoMark";
import { Magnetic } from "@/components/motion/Magnetic";
import styles from "./ClosingCta.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const pad = (n: number) => String(n).padStart(2, "0");

/** Scroll shape of the panel: inset and rounded on arrival, curved at the bottom as it leaves. */
const frame = { inset: 5, radius: 28 }; // %, px. Curve depth lives in the CSS (--curve-depth).

/** Splits the heading into masked letters, swapping {mark} for the clinic symbol. */
function Heading({ text }: { text: string }) {
  const plain = text.replace("{mark}", "o");
  const words = text.split(" ");
  return (
    <>
      <span className="sr-only">{plain}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <Fragment key={w}>
            <span className={styles.word}>
              {word.split(/(\{mark\})/).filter(Boolean).map((part, p) =>
                part === "{mark}" ? (
                  <span key={p} className="char-mask">
                    <span className={`char ${styles.markChar}`}><LogoMark className={styles.mark} /></span>
                  </span>
                ) : (
                  [...part].map((ch, i) => (
                    <span key={`${p}-${i}`} className="char-mask"><span className="char">{ch}</span></span>
                  ))
                ),
              )}
            </span>
            {w < words.length - 1 && " "}
          </Fragment>
        ))}
      </span>
    </>
  );
}

export function ClosingCta() {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const cta = site.cta;
  const tel = `tel:${site.contact.phone.replace(/\s/g, "")}`;

  useIsoLayoutEffect(() => {
    const el = root.current, p = panel.current, m = media.current;
    if (!el || !p || !m || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // arrive: the inset rounded panel opens out to full bleed
      gsap.fromTo(p,
        { clipPath: `inset(${frame.inset}% ${frame.inset}% ${frame.inset}% ${frame.inset}% round ${frame.radius}px)` },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top top", scrub: 0.6 } },
      );
      // the scene drifts slower than the page
      gsap.fromTo(m, { yPercent: -8 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      // leave: the bottom edge curves away as the footer comes up
      gsap.fromTo(p, { "--curve": 0 }, { "--curve": 1, ease: "none", scrollTrigger: { trigger: el, start: "bottom bottom", end: "bottom 35%", scrub: 0.6 } });

      // copy
      const chars = el.querySelectorAll(`.${styles.heading} .char`);
      const pieces = el.querySelectorAll("[data-piece]");
      gsap.set(chars, { yPercent: motion.letter.travel });
      gsap.set(pieces, { opacity: 0, y: motion.piece.rise, filter: `blur(${motion.piece.blur}px)` });
      ScrollTrigger.create({
        trigger: el,
        start: "top 45%",
        once: true,
        onEnter: () => {
          gsap.timeline()
            .to(chars, { yPercent: 0, duration: 1.1, stagger: 0.025, ease: "expo.out" }, 0)
            .to(pieces, { opacity: 1, y: 0, filter: "blur(0px)", duration: motion.piece.duration, stagger: 0.08, ease: motion.piece.ease, clearProps: "filter" }, 0.35);
        },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="contact" className={styles.section} aria-labelledby="cta-title" data-header="dark">
      <div ref={panel} className={styles.panel}>
        <div ref={media} className={styles.media}><Media media={cta.media} /></div>
        <div className={styles.scrim} aria-hidden="true" />

        <div className={styles.content}>
          <p className={`${styles.label} type-mono`} data-piece>{cta.label}</p>
          <h2 id="cta-title" className={`${styles.heading} type-display`}>
            <Heading text={cta.heading} />
          </h2>

          <div className={styles.lower}>
            <p className={styles.body} data-piece>{cta.body}</p>

            <ol className={styles.steps}>
              {cta.steps.map((s, i) => (
                <li key={s.title} data-piece>
                  <span className={`${styles.stepN} type-mono`}>{pad(i + 1)}</span>
                  <span className={styles.stepTitle}>{s.title}</span>
                  <span className={styles.stepText}>{s.text}</span>
                </li>
              ))}
            </ol>

            <div className={styles.actions} data-piece>
              <Magnetic>
                <a className={styles.primary} href={site.booking.href} rel="noopener">
                  <span>{site.booking.label}</span>
                  <span className={styles.arrow} aria-hidden="true">→</span>
                </a>
              </Magnetic>
              <a className={styles.secondary} href={tel}>
                <span className="type-mono">Or call</span> {site.contact.phone}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
