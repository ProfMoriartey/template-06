"use client";

import { useEffect, useState } from "react";

/**
 * The clinic's local time, ticking each minute. Renders a placeholder on the server
 * so the static HTML never shows the build machine's time.
 */
export function LocalClock({ city, timeZone, className }: { city: string; timeZone: string; className?: string }) {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
    const tick = () => setNow(fmt.format(new Date()));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 15_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [timeZone]);

  return (
    <span className={className}>
      {city} <time suppressHydrationWarning>{now ?? "--:--"}</time>
    </span>
  );
}
