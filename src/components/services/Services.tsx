"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { site, type Service } from "@/content/site";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { Media } from "@/components/site/Media";
import styles from "./Services.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Department rows.
 * Desktop: hovering a row bolds it, dims the rest, slides in a pill of its services,
 * and glides a preview panel beside it that cross-fades through a blur.
 * Everywhere: the row is a button that opens a short summary, the full list and a booking link.
 */
export function Services() {
  const list = site.services.list as readonly Service[];
  const total = list.length;
  const root = useRef<HTMLElement>(null);
  const rows = useRef<HTMLUListElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [hovering, setHovering] = useState(false);

  // keep the preview panel level with the active row
  const sync = useCallback((instant = false) => {
    const ul = rows.current, p = panel.current;
    const row = ul?.children[active] as HTMLElement | undefined;
    if (!ul || !p || !row || !p.offsetParent) return;
    const y = gsap.utils.clamp(0, Math.max(0, ul.offsetHeight - p.offsetHeight), row.offsetTop + row.offsetHeight / 2 - p.offsetHeight / 2);
    gsap.to(p, { y, duration: instant || prefersReducedMotion() ? 0 : 0.9, ease: "expo.out", overwrite: "auto" });
  }, [active]);

  useEffect(() => { sync(); }, [sync, open]);

  useEffect(() => {
    const ul = rows.current;
    if (!ul) return;
    // keep the panel level while rows grow. Cheap: one transform, at most once a frame.
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => sync(true));
    });
    ro.observe(ul);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [sync]);

  // Pinned sections further down need to re-measure when the page gets taller, but only
  // once the row has finished opening. Refreshing on every frame of the transition
  // re-measured the whole page 40+ times per click and made opening rows stutter.
  const onDetailSettled = (e: React.TransitionEvent) => {
    if (e.target === e.currentTarget && e.propertyName === "grid-template-rows") ScrollTrigger.refresh();
  };

  // entrance: names rise out of their masks, rules draw across
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const names = el.querySelectorAll(`.${styles.nameInner}`);
      const lines = el.querySelectorAll(`.${styles.rule}`);
      const intro = el.querySelectorAll("[data-intro]");
      gsap.set(names, { yPercent: 110 });
      gsap.set(lines, { scaleX: 0 });
      gsap.set(intro, { opacity: 0, y: 24, filter: "blur(10px)" });
      ScrollTrigger.create({
        trigger: el,
        start: "top 72%",
        once: true,
        onEnter: () => {
          gsap.timeline()
            .to(intro, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.08, ease: "power3.out", clearProps: "filter" }, 0)
            .to(lines, { scaleX: 1, duration: 1.2, stagger: 0.07, ease: "expo.inOut" }, 0.1)
            .to(names, { yPercent: 0, duration: 1, stagger: 0.07, ease: "expo.out" }, 0.25);
        },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  const toggle = (i: number) => setOpen((o) => (o === i ? null : i));

  return (
    <section ref={root} id="services" className={styles.services} aria-labelledby="services-title">
      <header className={styles.head}>
        <h2 id="services-title" className={`${styles.label} type-mono`} data-intro>
          {site.services.label} <span aria-hidden="true">({pad(total)})</span>
        </h2>
        <p className={styles.statement} data-intro>{site.services.statement}</p>
        <p className={`${styles.note} type-mono`} data-intro>{site.services.note}</p>
      </header>

      <div className={styles.body}>
        <ul
          ref={rows}
          className={styles.rows}
          data-hovering={hovering || undefined}
          onPointerLeave={() => setHovering(false)}
        >
          {list.map((s, i) => {
            const isOpen = open === i;
            return (
              <li
                key={s.key}
                className={styles.row}
                data-active={i === active || undefined}
                data-open={isOpen || undefined}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  setActive(i);
                  setHovering(true);
                }}
              >
                <h3 className={styles.rowHead}>
                  <button
                    type="button"
                    className={styles.trigger}
                    aria-expanded={isOpen}
                    aria-controls={`svc-${s.key}`}
                    id={`svc-${s.key}-btn`}
                    onClick={() => { setActive(i); toggle(i); }}
                    onFocus={() => setActive(i)}
                  >
                    <span className={styles.index} aria-hidden="true">{pad(i + 1)}</span>
                    <span className={styles.name}>
                      <span className={styles.nameInner}>{s.name}</span>
                    </span>
                    <span className={styles.pill} aria-hidden="true">
                      <span className={styles.pillTrack}>
                        {[...s.items, ...s.items].map((t, k) => <span key={k}>{t}</span>)}
                      </span>
                    </span>
                    <span className={styles.icon} aria-hidden="true" />
                  </button>
                </h3>

                <div
                  id={`svc-${s.key}`}
                  role="region"
                  aria-labelledby={`svc-${s.key}-btn`}
                  className={styles.detail}
                  inert={!isOpen}
                  onTransitionEnd={onDetailSettled}
                >
                  <div className={styles.detailInner}>
                    <div className={styles.detailMedia}><Media media={s.media} /></div>
                    <p className={styles.summary}>{s.summary}</p>
                    <ul className={styles.items}>
                      {s.items.map((t) => <li key={t}>{t}</li>)}
                    </ul>
                    <div className={styles.links}>
                      <a className={styles.cta} href={s.cta.href}>
                        <span>{s.cta.label}</span>
                        <span aria-hidden="true">→</span>
                      </a>
                      <a className={styles.more} href={`/services/${s.key}`} data-transition-label={s.name}>
                        About {s.name.toLowerCase()} <span aria-hidden="true">↗</span>
                      </a>
                    </div>
                  </div>
                </div>
                <span className={styles.rule} aria-hidden="true" />
              </li>
            );
          })}
        </ul>

        <aside className={styles.preview} aria-hidden="true">
          <div ref={panel} className={styles.panel}>
            <div className={styles.frames}>
              {list.map((s, i) => (
                <div key={s.key} className={styles.frame} data-on={i === active || undefined}>
                  <Media media={s.media} />
                </div>
              ))}
            </div>
            <p className={`${styles.caption} type-mono`}>
              <span>{pad(active + 1)} / {pad(total)}</span>
              <span>{list[active].name}</span>
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
