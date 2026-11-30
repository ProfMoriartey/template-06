/** Small vector version of the clinic symbol for the header and footer. Keep in step with hero/mark.ts. */
export function LogoMark({ className }: { className?: string }) {
  const outer = Array.from({ length: 12 }, (_, i) => i * 30);
  const inner = Array.from({ length: 8 }, (_, i) => i * 45 + 22.5);
  return (
    <svg className={className} viewBox="-50 -50 100 100" aria-hidden="true">
      {outer.map((a) => (
        <path key={`o${a}`} d="M0 -6 Q10 -27 0 -49 Q-10 -27 0 -6Z" transform={`rotate(${a})`} fill="currentColor" opacity="0.5" />
      ))}
      {inner.map((a) => (
        <path key={`i${a}`} d="M0 -5 Q9 -15 0 -25 Q-9 -15 0 -5Z" transform={`rotate(${a})`} fill="currentColor" opacity="0.85" />
      ))}
      <circle r="9" fill="currentColor" />
      <path d="M-1.6 -5.4h3.2v3.8h3.8v3.2h-3.8v3.8h-3.2v-3.8h-3.8v-3.2h3.8z" fill="var(--paper)" />
    </svg>
  );
}
