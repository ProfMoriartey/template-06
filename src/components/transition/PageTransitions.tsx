"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { findVisible, setCovering } from "@/lib/transition";
import { getLenis } from "@/components/motion/SmoothScroll";
import { LogoMark } from "@/components/site/LogoMark";
import styles from "./PageTransitions.module.css";

const timing = { cover: 0.8, reveal: 1, rings: 1.2, maxWait: 4000 };
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Distance from (x, y) to the farthest screen corner: the radius that covers everything. */
const reach = (x: number, y: number) =>
  Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 8;

/**
 * Water-ripple page transitions for every ordinary <a> in the app.
 *
 * - Another page: the screen floods from the click point with rings and the clinic symbol,
 *   the route changes underneath, then a hole opens from the centre to reveal it.
 * - Same page, with a hash: a smooth scroll to the visible target.
 * - New tabs, downloads, other sites and modified clicks are left to the browser.
 */
export function PageTransitions({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const overlay = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const arrived = useRef<(() => void) | null>(null);
  const busy = useRef(false);

  // the route has rendered
  useEffect(() => {
    arrived.current?.();
    arrived.current = null;
  }, [pathname]);

  useEffect(() => {
    const el = overlay.current;
    if (!el) return;
    const rings = Array.from(el.querySelectorAll<HTMLElement>(`.${styles.ring}`));
    const center = el.querySelector<HTMLElement>(`.${styles.center}`);

    const scrollToTarget = (hash: string, smooth: boolean) => {
      const target = findVisible(hash);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(target ?? 0, { immediate: !smooth, force: true, duration: 1.4 });
      else window.scrollTo({ top: target ? target.getBoundingClientRect().top + scrollY : 0, behavior: smooth ? "smooth" : "auto" });
    };

    const ripple = (x: number, y: number, r: number) =>
      gsap.fromTo(rings,
        { left: x, top: y, scale: 0, opacity: 0.9 },
        { scale: (r * 2) / 100, opacity: 0, duration: timing.rings, stagger: 0.14, ease: "power2.out" });

    const cover = (x: number, y: number, text: string) => {
      if (label.current) label.current.textContent = text;
      el.dataset.active = "";
      const r = reach(x, y);
      if (prefersReducedMotion()) {
        return gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 }).then();
      }
      const state = { r: 0 };
      const tl = gsap.timeline();
      tl.to(state, {
        r,
        duration: timing.cover,
        ease: "power3.inOut",
        onUpdate: () => { el.style.clipPath = `circle(${state.r}px at ${x}px ${y}px)`; },
      }, 0);
      tl.add(ripple(x, y, r), 0);
      tl.fromTo(center, { opacity: 0, scale: 0.7, rotate: -40 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.9, ease: "expo.out" }, 0.35);
      return tl.then();
    };

    const reveal = () => {
      const x = innerWidth / 2, y = innerHeight / 2;
      const r = reach(x, y);
      const done = () => {
        delete el.dataset.active;
        gsap.set(el, { clearProps: "clipPath,opacity,maskImage,webkitMaskImage" });
      };
      if (prefersReducedMotion()) {
        return gsap.to(el, { opacity: 0, duration: 0.3, onComplete: done }).then();
      }
      el.style.clipPath = "none";
      const state = { h: 0 };
      const tl = gsap.timeline({ onComplete: done });
      tl.to(center, { opacity: 0, scale: 1.15, duration: 0.35, ease: "power2.in" }, 0);
      tl.to(state, {
        h: r,
        duration: timing.reveal,
        ease: "power3.inOut",
        onUpdate: () => {
          const m = `radial-gradient(circle at 50% 50%, transparent ${state.h}px, #000 ${state.h + 1.5}px)`;
          el.style.maskImage = m;
          el.style.webkitMaskImage = m;
        },
      }, 0.1);
      tl.add(ripple(x, y, r), 0.1);
      return tl.then();
    };

    const go = async (url: URL, x: number, y: number, text: string) => {
      busy.current = true;
      setCovering(true);
      try {
        await cover(x, y, text);
        const landed = new Promise<void>((r) => (arrived.current = r));
        router.push(url.pathname + url.search + url.hash, { scroll: false });
        await Promise.race([landed, wait(timing.maxWait)]);
        await frame();
        await frame();
        // place the new page while it's still covered
        scrollToTarget(url.hash, false);
        ScrollTrigger.refresh();
        if (url.hash) scrollToTarget(url.hash, false); // pin spacers may have moved it
        document.querySelector("[data-site-header]")?.removeAttribute("data-hidden");
      } finally {
        setCovering(false);
        await reveal();
        findVisible("main")?.focus({ preventScroll: true });
        busy.current = false;
      }
    };

    const internalLink = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return null;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return null;
      return { a, url };
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const hit = internalLink(e);
      if (!hit) return;
      const { a, url } = hit;
      e.preventDefault();
      if (busy.current) return;
      if (url.pathname === location.pathname) {
        scrollToTarget(url.hash, true);
        // keep keyboard users with the content (skip link, in-page menus)
        findVisible(url.hash)?.focus({ preventScroll: true });
        return;
      }
      // keyboard activation has no pointer position: start from the centre
      const fromPointer = e.detail > 0;
      const text = a.dataset.transitionLabel ?? a.textContent?.replace(/[→↑←]/g, "").trim().slice(0, 40) ?? "";
      go(url, fromPointer ? e.clientX : innerWidth / 2, fromPointer ? e.clientY : innerHeight / 2, text);
    };

    // warm the next page while the pointer is on its way
    const onOver = (e: PointerEvent) => {
      const hit = internalLink(e);
      if (hit && hit.url.pathname !== location.pathname) router.prefetch(hit.url.pathname);
    };

    document.addEventListener("click", onClick);
    document.addEventListener("pointerover", onOver, { passive: true });
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerover", onOver);
    };
  }, [router]);

  return (
    <>
      {children}
      <div ref={overlay} className={styles.overlay} aria-hidden="true">
        {[0, 1, 2].map((i) => <span key={i} className={styles.ring} />)}
        <div className={styles.center}>
          <LogoMark className={styles.mark} />
          <p ref={label} className={`${styles.label} type-mono`} />
        </div>
      </div>
    </>
  );
}
