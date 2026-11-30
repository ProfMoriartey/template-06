import { site } from "@/content/site";
import { LogoMark } from "./LogoMark";
import styles from "./Contact.module.css";

/** Closing contact block and footer. Placeholder for the full CTA section. */
export function Contact() {
  const year = 2026;
  return (
    <footer id="contact" className={styles.contact}>
      <div className={styles.top}>
        <h2 className={`${styles.heading} type-display`}>{site.contact.heading}</h2>
        <p className={styles.body}>{site.contact.body}</p>
        <a className={styles.cta} href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>
          Call {site.contact.phone}
        </a>
      </div>
      <div className={styles.grid}>
        <div>
          <p className={`type-mono ${styles.label}`}>Visit</p>
          <p>{site.contact.address}</p>
        </div>
        <div>
          <p className={`type-mono ${styles.label}`}>Hours</p>
          {site.hours.map((h) => <p key={h.days}>{h.days} {h.time}</p>)}
          <p>{site.walkIns}</p>
        </div>
        <div>
          <p className={`type-mono ${styles.label}`}>Write</p>
          <p>{site.contact.email}</p>
        </div>
      </div>
      <div className={styles.base}>
        <LogoMark className={styles.mark} />
        <span className="type-mono">© {year} {site.name}</span>
      </div>
    </footer>
  );
}
