"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import styles from "./Faq.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** FAQPage structured data so search results can show the answers directly. */
const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: site.faq.items.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
}).replace(/</g, "\\u003c");

/**
 * Practical questions in a frosted accordion. One answer open at a time.
 * The heading column stays in view on desktop.
 */
export function Faq() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(0);
  const items = site.faq.items;

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const intro = el.querySelectorAll("[data-intro]");
      const rows = el.querySelectorAll(`.${styles.item}`);
      gsap.set(intro, { opacity: 0, y: 24, filter: "blur(10px)" });
      gsap.set(rows, { opacity: 0, y: 32 });
      ScrollTrigger.create({
        trigger: el,
        start: "top 70%",
        once: true,
        onEnter: () => {
          gsap.timeline()
            .to(intro, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, stagger: 0.08, ease: "power3.out", clearProps: "filter" }, 0)
            .to(rows, { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, ease: "expo.out" }, 0.15);
        },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  // answers change the page height; let pinned sections re-measure once the row settles
  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 750);
    return () => clearTimeout(t);
  }, [open]);

  return (
    <section ref={root} id="faq" className={styles.section} aria-labelledby="faq-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <span className={styles.glowA} aria-hidden="true" />
      <span className={styles.glowB} aria-hidden="true" />

      <div className={styles.aside}>
        <div className={styles.sticky}>
          <p className={`${styles.label} type-mono`} data-intro>{site.faq.label}</p>
          <h2 id="faq-title" className={`${styles.heading} type-display`} data-intro>{site.faq.heading}</h2>
          <p className={styles.help} data-intro>{site.faq.help}</p>
          <div className={styles.contact} data-intro>
            <a className={styles.phone} href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>{site.contact.phone}</a>
            <p className="type-mono">
              {site.hours.map((h) => `${h.days} ${h.time}`).join(" · ")}
            </p>
          </div>
        </div>
      </div>

      <ul className={styles.list}>
        {items.map((f, i) => {
          const isOpen = open === i;
          const id = `faq-${i}`;
          return (
            <li key={f.q} className={styles.item} data-open={isOpen || undefined}>
              <h3 className={styles.qWrap}>
                <button
                  type="button"
                  id={`${id}-q`}
                  className={styles.q}
                  aria-expanded={isOpen}
                  aria-controls={`${id}-a`}
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  <span>{f.q}</span>
                  <span className={styles.icon} aria-hidden="true" />
                </button>
              </h3>
              <div id={`${id}-a`} role="region" aria-labelledby={`${id}-q`} className={styles.a} inert={!isOpen}>
                <div className={styles.aInner}>
                  <p>{f.a}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
