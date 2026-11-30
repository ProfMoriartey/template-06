"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { ScrollTrigger } from "@/lib/gsap";
import { getLenis } from "@/components/motion/SmoothScroll";
import { LogoMark } from "./LogoMark";
import styles from "./Header.module.css";

/**
 * Fixed header. Hides while scrolling down, returns on scroll up,
 * and switches to light text over any section marked data-header="dark".
 */
export function Header() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const triggers: ScrollTrigger[] = [];

    const watchDark = () => {
      triggers.splice(0).forEach((t) => t.kill());
      document.querySelectorAll<HTMLElement>('[data-header="dark"]').forEach((section) => {
        triggers.push(ScrollTrigger.create({
          trigger: section,
          start: () => `top ${el.offsetHeight / 2}`,
          end: () => `bottom ${el.offsetHeight / 2}`,
          onToggle: (self) => el.toggleAttribute("data-dark", self.isActive),
        }));
      });
    };
    // sections may swap layout after mount (the process section does), so re-scan on refresh
    watchDark();
    const mo = new MutationObserver(() => { watchDark(); ScrollTrigger.refresh(); });
    mo.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: false });

    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const down = y > lastY && y > 120;
      el.toggleAttribute("data-hidden", down);
      el.toggleAttribute("data-scrolled", y > 20);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      mo.disconnect();
      triggers.forEach((t) => t.kill());
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const jump = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const lenis = getLenis();
    if (!href.startsWith("#") || !lenis) return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target as HTMLElement, { duration: 1.4 });
  };

  return (
    <header ref={ref} className={styles.header}>
      <a className={styles.brand} href="#top" onClick={(e) => jump(e, "#top")}>
        <LogoMark className={styles.mark} />
        <span className={styles.brandText}>
          <span>{site.name}</span>
          <span className={styles.tagline}>{site.tagline}</span>
        </span>
      </a>
      <nav aria-label="Main" className={styles.nav}>
        <ul>
          {site.nav.map((n) => (
            <li key={n.href}>
              <a href={n.href} onClick={(e) => jump(e, n.href)}>
                <span data-text={n.label}>{n.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <a className={styles.cta} href={site.primaryCta.href} onClick={(e) => jump(e, site.primaryCta.href)}>
        {site.primaryCta.label}
      </a>
    </header>
  );
}
