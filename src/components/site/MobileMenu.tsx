"use client";

import { useEffect, useRef, type RefObject } from "react";
import { site } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { getLenis } from "@/components/motion/SmoothScroll";
import { LocalClock } from "./LocalClock";
import styles from "./MobileMenu.module.css";

const timing = { open: 0.8, close: 0.6 };

/** Radius that covers the screen from (x, y). */
const reach = (x: number, y: number) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 8;

const lockScroll = (on: boolean) => {
  const lenis = getLenis();
  if (on) lenis?.stop();
  else lenis?.start();
  document.documentElement.style.overflow = on ? "hidden" : "";
};

/**
 * Full-screen menu for small screens. Opens as a ripple from the menu button,
 * traps focus while open, closes on Escape, and leaves navigation to PageTransitions.
 */
export function MobileMenu({
  open,
  onClose,
  button,
}: {
  open: boolean;
  onClose: () => void;
  button: RefObject<HTMLButtonElement | null>;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // open / close animation
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    if (first.current) { first.current = false; if (!open) return; }

    const b = button.current?.getBoundingClientRect();
    const x = b ? b.left + b.width / 2 : innerWidth - 40;
    const y = b ? b.top + b.height / 2 : 36;
    const r = reach(x, y);
    const lines = el.querySelectorAll("[data-line]");
    const pieces = el.querySelectorAll("[data-piece]");
    const reduce = prefersReducedMotion();
    const state = { r: open ? 0 : r };
    const clip = () => { el.style.clipPath = `circle(${state.r}px at ${x}px ${y}px)`; };

    gsap.killTweensOf([state, lines, pieces, el]);
    if (open) {
      if (!reduce) clip(); // start fully closed before it becomes visible
      el.dataset.open = "";
      lockScroll(true);
      if (reduce) {
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      } else {
        gsap.set(lines, { yPercent: 110 });
        gsap.set(pieces, { opacity: 0, y: 16 });
        const tl = gsap.timeline();
        tl.to(state, { r, duration: timing.open, ease: "power3.inOut", onUpdate: clip }, 0)
          .to(lines, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: "expo.out" }, 0.28)
          .to(pieces, { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, ease: "power3.out" }, 0.45);
      }
      // move focus into the menu once it's on screen
      const f = setTimeout(() => el.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }), reduce ? 0 : 250);
      return () => clearTimeout(f);
    }

    lockScroll(false);
    const done = () => {
      delete el.dataset.open;
      gsap.set(el, { clearProps: "clipPath,opacity" });
    };
    if (reduce) {
      gsap.to(el, { opacity: 0, duration: 0.2, onComplete: done });
    } else {
      gsap.timeline({ onComplete: done })
        .to(lines, { yPercent: -110, duration: 0.35, stagger: 0.03, ease: "power2.in" }, 0)
        .to(pieces, { opacity: 0, duration: 0.25 }, 0)
        .to(state, { r: 0, duration: timing.close, ease: "power3.inOut", onUpdate: clip }, 0.1);
    }
  }, [open, button]);

  // Escape closes; Tab stays inside the menu and its button
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); button.current?.focus(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const focusables = [
        button.current,
        ...panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
      ].filter(Boolean) as HTMLElement[];
      const i = focusables.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? focusables.length - 1 : i - 1) : (i === focusables.length - 1 ? 0 : i + 1);
      e.preventDefault();
      focusables[next]?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, button]);

  // never leave the page locked if this unmounts while open
  useEffect(() => () => lockScroll(false), []);

  // Close before PageTransitions handles the click, so scrolling is unlocked first.
  const onLink = () => {
    lockScroll(false);
    onClose();
  };
  const tel = `tel:${site.contact.phone.replace(/\s/g, "")}`;

  return (
    <div
      ref={panel}
      id="mobile-menu"
      className={styles.panel}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      inert={!open}
    >
      <div className={styles.inner}>
        <nav aria-label="Main">
          <ul className={styles.main}>
            {site.nav.map((n, i) => (
              <li key={n.href} className={styles.mask}>
                <a href={n.href} onClick={onLink} data-line className={styles.big}>
                  <span className={`${styles.n} type-mono`}>{String(i + 1).padStart(2, "0")}</span>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.lower}>
          <nav aria-label="Departments" data-piece>
            <p className={`${styles.label} type-mono`}>Departments</p>
            <ul className={styles.depts}>
              {site.services.list.map((s) => (
                <li key={s.key}>
                  <a href={`/services/${s.key}`} onClick={onLink} data-transition-label={s.name}>{s.name}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.contact} data-piece>
            <p className={`${styles.label} type-mono`}>Contact</p>
            <a className={styles.phone} href={tel}>{site.contact.phone}</a>
            {site.hours.map((h) => (
              <p key={h.days} className={styles.hours}><span>{h.days}</span><span>{h.time}</span></p>
            ))}
            <LocalClock city={site.city} timeZone={site.timezone} className={`${styles.clock} type-mono`} />
          </div>

          <a className={styles.book} href={site.primaryCta.href} onClick={onLink} data-piece>
            <span>{site.primaryCta.label}</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </div>
  );
}
