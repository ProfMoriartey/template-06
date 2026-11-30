import { site } from "@/content/site";
import { LogoMark } from "./LogoMark";
import { LocalClock } from "./LocalClock";
import styles from "./Footer.module.css";

/** Address, hours and contact details, the menu, and the clinic's local time. */
export function Footer() {
  const tel = `tel:${site.contact.phone.replace(/\s/g, "")}`;
  return (
    <footer className={styles.footer}>
      <div className={styles.grid}>
        <div className={styles.brand}>
          <LogoMark className={styles.mark} />
          <p className={styles.name}>{site.name}</p>
          <p className={styles.tagline}>{site.tagline}</p>
        </div>

        <div>
          <p className={`type-mono ${styles.label}`}>Visit</p>
          <p>{site.contact.address}</p>
          <p className={styles.muted}>{site.coordinates}</p>
        </div>

        <div>
          <p className={`type-mono ${styles.label}`}>Hours</p>
          {site.hours.map((h) => (
            <p key={h.days} className={styles.row}><span>{h.days}</span><span>{h.time}</span></p>
          ))}
          <p className={styles.muted}>{site.walkIns}</p>
        </div>

        <div>
          <p className={`type-mono ${styles.label}`}>Contact</p>
          <p><a className={styles.link} href={tel}>{site.contact.phone}</a></p>
          <p><a className={styles.link} href={`mailto:${site.contact.email}`}>{site.contact.email}</a></p>
        </div>

        <nav aria-label="Footer">
          <p className={`type-mono ${styles.label}`}>Menu</p>
          <ul className={styles.menu}>
            {site.nav.map((n) => <li key={n.href}><a className={styles.link} href={n.href}>{n.label}</a></li>)}
          </ul>
        </nav>
      </div>

      <div className={styles.base}>
        <span className="type-mono">© 2026 {site.name}</span>
        <LocalClock city={site.city} timeZone={site.timezone} className={`type-mono ${styles.clock}`} />
        <a className={`type-mono ${styles.link}`} href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
