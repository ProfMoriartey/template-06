"use client";

import { useEffect, useRef } from "react";
import type { Media as MediaT } from "@/content/site";
import styles from "./Media.module.css";

/**
 * Renders a content media slot. "scene" is a built-in animated gradient so the
 * template looks finished before a client supplies photos or footage.
 */
export function Media({ media, className, priority }: { media: MediaT; className?: string; priority?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    // play only while on screen, never with sound
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  if (media.type === "image") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={`${styles.fill} ${className ?? ""}`} src={media.src} alt={media.alt} loading={priority ? "eager" : "lazy"} />;
  }
  if (media.type === "video") {
    return (
      <video
        ref={videoRef}
        className={`${styles.fill} ${className ?? ""}`}
        src={media.src}
        poster={media.poster}
        aria-label={media.label}
        muted
        loop
        playsInline
        preload="metadata"
      />
    );
  }
  return (
    <div className={`${styles.fill} ${styles.scene} ${className ?? ""}`} style={{ "--h": media.hue } as React.CSSProperties} aria-hidden="true">
      <span className={styles.blobA} />
      <span className={styles.blobB} />
      <span className={styles.blobC} />
      <span className={styles.grain} />
    </div>
  );
}
