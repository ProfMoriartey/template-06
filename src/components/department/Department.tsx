"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { site, type Service } from "@/content/site";
import { gsap, ScrollTrigger, motion, prefersReducedMotion } from "@/lib/gsap";
import { pageEnter } from "@/lib/transition";
import { SplitChars } from "@/components/motion/SplitChars";
import { Media } from "@/components/site/Media";
import styles from "./Department.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const pad = (n: number) => String(n).padStart(2, "0");

/** A department page: name, summary and booking, image, what's offered, the visit, and the other departments. */
export function Department({ slug }: { slug: string }) {
  const list = site.services.list as readonly Service[];
  const index = list.findIndex((s) => s.key === slug);
  const service = list[index];
  const others = list.filter((s) => s.key !== slug);
  const root = useRef<HTMLElement>(null);
  const tel = `tel:${site.contact.phone.replace(/\s/g, "")}`;

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const chars = el.querySelectorAll(`.${styles.title} .char`);
      const intro = el.querySelectorAll("[data-intro]");
      const frame = el.querySelector(`.${styles.frame}`);
      const inner = el.querySelector(`.${styles.frameInner}`);
      gsap.set(chars, { yPercent: motion.letter.travel });
      gsap.set(intro, { opacity: 0, y: motion.piece.rise, filter: `blur(${motion.piece.blur}px)` });
      gsap.set(frame, { clipPath: "inset(12% 6% 0% 6% round 18px)" });

      pageEnter().then(() => {
        gsap.timeline()
          .to(chars, { yPercent: 0, duration: 1.2, stagger: 0.03, ease: "expo.out" }, 0)
          .to(intro, { opacity: 1, y: 0, filter: "blur(0px)", duration: motion.piece.duration, stagger: 0.07, ease: motion.piece.ease, clearProps: "filter" }, 0.3)
          .to(frame, { clipPath: "inset(0% 0% 0% 0% round 10px)", duration: 1.4, ease: "expo.inOut" }, 0.2);
      });

      // the image drifts inside its frame as it scrolls past
      gsap.fromTo(inner, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true } });

      // later blocks rise in as they arrive
      el.querySelectorAll<HTMLElement>("[data-reveal]").forEach((block) => {
        const items = block.querySelectorAll("[data-reveal-item]");
        gsap.set(items, { opacity: 0, y: 28 });
        ScrollTrigger.create({
          trigger: block,
          start: "top 80%",
          once: true,
          onEnter: () => gsap.to(items, { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, ease: "expo.out" }),
        });
      });
    }, el);
    return () => ctx.revert();
  }, [slug]);

  if (!service) return null;

  return (
    <article ref={root} className={styles.page} aria-labelledby="dept-title">
      <header className={styles.top}>
        <nav aria-label="Breadcrumb" className={`${styles.crumbs} type-mono`} data-intro>
          <a href="/#services" data-transition-label="Services">Services</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{pad(index + 1)} of {pad(list.length)}</span>
        </nav>

        <h1 id="dept-title" className={`${styles.title} type-display`}>
          <SplitChars text={service.name} />
        </h1>

        <div className={styles.lead}>
          <p className={styles.summary} data-intro>{service.summary}</p>
          <div className={styles.actions} data-intro>
            <a className={styles.book} href={`${site.booking.href}?service=${service.key}`} rel="noopener">
              <span>{service.cta.label}</span>
              <span aria-hidden="true">→</span>
            </a>
            <a className={styles.call} href={tel}>
              <span className="type-mono">Or call</span> {site.contact.phone}
            </a>
          </div>
        </div>
      </header>

      <div className={styles.frame}>
        <div className={styles.frameInner}><Media media={service.media} priority /></div>
      </div>

      <section className={styles.block} aria-labelledby="offer-title" data-reveal>
        <h2 id="offer-title" className={`${styles.blockLabel} type-mono`}>What we offer</h2>
        <ul className={styles.offer}>
          {service.items.map((item, i) => (
            <li key={item} data-reveal-item>
              <span className={`${styles.n} type-mono`}>{pad(i + 1)}</span>
              <span className={styles.offerName}>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="visit-title" data-reveal>
        <h2 id="visit-title" className={`${styles.blockLabel} type-mono`}>Your visit</h2>
        <ol className={styles.visit}>
          {site.process.steps.map((step, i) => (
            <li key={step.key} data-reveal-item>
              <span className={`${styles.n} type-mono`}>{pad(i + 1)} · {step.label}</span>
              <span className={styles.visitTitle}>{step.title}</span>
            </li>
          ))}
        </ol>
        <a className={styles.more} href="/#process" data-transition-label="Your visit">
          How a visit works <span aria-hidden="true">↗</span>
        </a>
      </section>

      <section className={styles.block} aria-labelledby="others-title" data-reveal>
        <h2 id="others-title" className={`${styles.blockLabel} type-mono`}>Other departments</h2>
        <ul className={styles.others}>
          {others.map((o) => (
            <li key={o.key} data-reveal-item>
              <a href={`/services/${o.key}`} data-transition-label={o.name} className={styles.otherLink}>
                <span className={styles.otherName}>{o.name}</span>
                <span className={styles.otherItems}>{o.items.slice(0, 3).join(" · ")}</span>
                <span className={styles.arrow} aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
