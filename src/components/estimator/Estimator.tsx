"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { site } from "@/content/site";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import styles from "./Estimator.module.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
type Range = readonly [number, number];

const add = (a: Range, b: Range): Range => [a[0] + b[0], a[1] + b[1]];
const times = (a: Range, n: number): Range => [a[0] * n, a[1] * n];

/** A money range that counts to its new value whenever it changes. */
function Amount({ value, format, className }: { value: Range; format: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef({ lo: value[0], hi: value[1] });
  const text = (lo: number, hi: number) =>
    Math.round(lo) === Math.round(hi) ? format(lo) : `${format(lo)}–${format(hi)}`;

  // runs before paint: put back the number on screen, then count from it to the new value
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = text(shown.current.lo, shown.current.hi);
    const tween = gsap.to(shown.current, {
      lo: value[0],
      hi: value[1],
      duration: prefersReducedMotion() ? 0 : 0.7,
      ease: "power3.out",
      onUpdate: () => { el.textContent = text(shown.current.lo, shown.current.hi); },
    });
    return () => { tween.kill(); };
  }, [value[0], value[1]]);

  return <span ref={ref} className={className}>{text(value[0], value[1])}</span>;
}

/**
 * Price guide: visit type, number of visits, optional tests, self-pay or insured.
 * Outputs an itemised estimate slip with a live total and a booking link for the choice.
 */
export function Estimator() {
  const e = site.estimator;
  const root = useRef<HTMLElement>(null);
  const [visit, setVisit] = useState<string>(e.visits[0].key);
  const [count, setCount] = useState(1);
  const [extras, setExtras] = useState<string[]>([]);
  const [insured, setInsured] = useState(false);

  const money = useMemo(
    () => new Intl.NumberFormat(e.locale, { style: "currency", currency: e.currency, maximumFractionDigits: 0 }),
    [e.locale, e.currency],
  );
  const format = (n: number) => money.format(Math.round(n));

  const chosen = e.visits.find((v) => v.key === visit) ?? e.visits[0];
  const lines = [
    { key: "visit", label: `${chosen.name}${count > 1 ? ` × ${count}` : ""}`, value: times(chosen.price as Range, count) },
    ...e.extras.filter((x) => extras.includes(x.key)).map((x) => ({ key: x.key, label: x.name, value: x.price as Range })),
  ];
  const total = lines.reduce<Range>((sum, l) => add(sum, l.value), [0, 0]);
  const youPay: Range = insured ? times(total, e.insurance.share) : total;

  const bookHref = `${site.booking.href}?service=${encodeURIComponent(visit)}${extras.length ? `&tests=${extras.join(",")}` : ""}`;

  const toggleExtra = (key: string) =>
    setExtras((xs) => (xs.includes(key) ? xs.filter((x) => x !== key) : [...xs, key]));

  // entrance
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const intro = el.querySelectorAll("[data-intro]");
      const slip = el.querySelector(`.${styles.slip}`);
      gsap.set(intro, { opacity: 0, y: 24, filter: "blur(10px)" });
      gsap.set(slip, { opacity: 0, y: 60, rotate: 2 });
      ScrollTrigger.create({
        trigger: el,
        start: "top 70%",
        once: true,
        onEnter: () => {
          gsap.timeline()
            .to(intro, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.07, ease: "power3.out", clearProps: "filter" }, 0)
            .to(slip, { opacity: 1, y: 0, rotate: 0, duration: 1.2, ease: "expo.out" }, 0.2);
        },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="costs" className={styles.section} aria-labelledby="estimator-title">
      <header className={styles.head}>
        <p className={`${styles.label} type-mono`} data-intro>{e.label}</p>
        <h2 id="estimator-title" className={`${styles.heading} type-display`} data-intro>{e.heading}</h2>
        <p className={styles.intro} data-intro>{e.intro}</p>
      </header>

      <div className={styles.body}>
        <form className={styles.form} onSubmit={(ev) => ev.preventDefault()}>
          <fieldset className={styles.group} data-intro>
            <legend className="type-mono">1 · Type of visit</legend>
            <div className={styles.options}>
              {e.visits.map((v) => (
                <label key={v.key} className={styles.option}>
                  <input type="radio" name="visit" value={v.key} checked={visit === v.key} onChange={() => setVisit(v.key)} />
                  <span>{v.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className={styles.group} data-intro>
            <label htmlFor="visit-count" className={`${styles.rangeLabel} type-mono`}>
              <span>2 · Number of visits</span>
              <output htmlFor="visit-count" className={styles.rangeValue}>{count}</output>
            </label>
            <input
              id="visit-count"
              className={styles.range}
              type="range"
              min={1}
              max={e.maxVisits}
              step={1}
              value={count}
              onChange={(ev) => setCount(Number(ev.target.value))}
              style={{ "--fill": `${((count - 1) / (e.maxVisits - 1)) * 100}%` } as React.CSSProperties}
            />
            <div className={`${styles.ticks} type-mono`} aria-hidden="true"><span>1</span><span>{e.maxVisits}</span></div>
          </div>

          <fieldset className={styles.group} data-intro>
            <legend className="type-mono">3 · Tests (optional)</legend>
            <div className={styles.options}>
              {e.extras.map((x) => (
                <label key={x.key} className={`${styles.option} ${styles.check}`}>
                  <input type="checkbox" value={x.key} checked={extras.includes(x.key)} onChange={() => toggleExtra(x.key)} />
                  <span>{x.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.group} data-intro>
            <legend className="type-mono">4 · How are you paying?</legend>
            <div className={styles.segmented}>
              <label>
                <input type="radio" name="pay" checked={!insured} onChange={() => setInsured(false)} />
                <span>Self-pay</span>
              </label>
              <label>
                <input type="radio" name="pay" checked={insured} onChange={() => setInsured(true)} />
                <span>With insurance</span>
              </label>
              <span className={styles.thumb} data-right={insured || undefined} aria-hidden="true" />
            </div>
          </fieldset>
        </form>

        <aside className={styles.slip} aria-labelledby="slip-title">
          <div className={styles.slipHead}>
            <p id="slip-title" className="type-mono">Estimate</p>
            <p className="type-mono">{site.name}</p>
          </div>

          <ul className={styles.lines}>
            {lines.map((l) => (
              <li key={l.key}>
                <span>{l.label}</span>
                <span className={styles.leader} aria-hidden="true" />
                <Amount value={l.value} format={format} />
              </li>
            ))}
          </ul>

          <div className={styles.total} aria-live="polite">
            <p className="type-mono">{insured ? "Total before insurance" : "Estimated total"}</p>
            <Amount value={total} format={format} className={insured ? styles.totalMuted : styles.totalValue} />
            {insured && (
              <div className={styles.share}>
                <p className="type-mono">You pay about</p>
                <Amount value={youPay} format={format} className={styles.totalValue} />
              </div>
            )}
          </div>

          <p className={styles.note}>{insured ? e.insurance.note : e.footnote}</p>

          <a className={styles.book} href={bookHref} rel="noopener">
            <span>Book this visit</span>
            <span aria-hidden="true">→</span>
          </a>
        </aside>
      </div>
    </section>
  );
}
