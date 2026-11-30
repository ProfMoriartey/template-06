/**
 * The clinic's symbol, drawn once into an offscreen canvas.
 * Red channel = tone (0 deep → 1 light), alpha = coverage.
 * Replace drawMark() to give each client their own symbol.
 */
export function drawMark(size = 512): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const r = size / 2;
  ctx.translate(r, r);

  const petal = (count: number, len: number, width: number, offset: number, base: number, tip: number, tipAlpha = 1) => {
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate(offset + (i / count) * Math.PI * 2);
      const g = ctx.createLinearGradient(0, -len * 0.15, 0, -len);
      g.addColorStop(0, tone(base));
      g.addColorStop(0.75, tone(tip));
      g.addColorStop(1, tone(tip, tipAlpha));
      ctx.fillStyle = g;
      ctx.beginPath();
      // a pointed petal: two quadratic curves from the centre to the tip
      ctx.moveTo(0, -len * 0.12);
      ctx.quadraticCurveTo(width, -len * 0.55, 0, -len);
      ctx.quadraticCurveTo(-width, -len * 0.55, 0, -len * 0.12);
      ctx.fill();
      ctx.restore();
    }
  };

  // three rings of slim petals, darker toward the centre so the dither has depth
  petal(12, r * 0.98, r * 0.2, 0, 0.55, 0.95, 0.55);
  petal(12, r * 0.74, r * 0.19, Math.PI / 12, 0.3, 0.7, 0.8);
  petal(8, r * 0.48, r * 0.18, Math.PI / 8, 0.08, 0.42);

  // core with a quiet cross: the one clinical cue in the symbol
  ctx.fillStyle = tone(0.05);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = tone(0.9);
  const a = r * 0.12, b = r * 0.036;
  ctx.fillRect(-b, -a, b * 2, a * 2);
  ctx.fillRect(-a, -b, a * 2, b * 2);
  return c;
}

const tone = (t: number, a = 1) => `rgba(${Math.round(Math.min(1, Math.max(0, t)) * 255)},0,0,${a})`;

/** Ordered 4×4 Bayer threshold, 0..1 */
export const bayer4 = (x: number, y: number) => {
  const m = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  return (m[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
};
