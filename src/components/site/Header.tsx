"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/content/site";
import { ScrollTrigger } from "@/lib/gsap";
import { LogoMark } from "./LogoMark";
import { MobileMenu } from "./MobileMenu";
import styles from "./Header.module.css";

/**
 * Fixed header. Hides while scrolling down, returns on scroll up,
 * and switches to light text over any section marked data-header="dark".
 * Links are plain anchors; PageTransitions handles in-page scrolling and page changes.
 */
export function Header() {
  const ref = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // the full nav shows from this width up, so the menu has nothing to do there
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => { if (mq.matches) setMenuOpen(false); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const triggers: ScrollTrigger[] = [];
    const visible = (n: Element) => n.getClientRects().length > 0;

    const watchDark = () => {
      triggers.splice(0).forEach((t) => t.kill());
      el.removeAttribute("data-dark");
      // only sections on the page in view; earlier pages stay mounted but hidden
      document.querySelectorAll<HTMLElement>('[data-header="dark"]').forEach((section) => {
        if (!visible(section)) return;
        triggers.push(ScrollTrigger.create({
          trigger: section,
          start: () => `top ${el.offsetHeight / 2}`,
          end: () => `bottom ${el.offsetHeight / 2}`,
          onToggle: (self) => el.toggleAttribute("data-dark", self.isActive),
        }));
      });
    };
    // sections can swap layout after mount (the process section does), so re-scan when they do
    watchDark();
    const main = Array.from(document.querySelectorAll("main")).find(visible);
    const mo = new MutationObserver(() => { watchDark(); ScrollTrigger.refresh(); });
    if (main) mo.observe(main, { childList: true });

    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      el.toggleAttribute("data-hidden", y > lastY && y > 120);
      el.toggleAttribute("data-scrolled", y > 20);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      mo.disconnect();
      triggers.forEach((t) => t.kill());
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  return (
    <>
    <header ref={ref} className={styles.header} data-site-header="" data-menu={menuOpen || undefined}>
      <a className={styles.brand} href="/#top" data-transition-label={site.name}>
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
              <a href={n.href}>
                <span data-text={n.label}>{n.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <a className={styles.cta} href={site.primaryCta.href}>
        {site.primaryCta.label}
      </a>
      <button
        ref={menuButton}
        type="button"
        className={styles.menuButton}
        aria-expanded={menuOpen}
        aria-controls="mobile-menu"
        onClick={() => setMenuOpen((o) => !o)}
      >
        <span className="type-mono">{menuOpen ? "Close" : "Menu"}</span>
        <span className={styles.burger} aria-hidden="true"><span /><span /></span>
      </button>
    </header>
    <MobileMenu open={menuOpen} onClose={closeMenu} button={menuButton} />
    </>
  );
}
