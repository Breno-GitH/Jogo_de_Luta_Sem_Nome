let patch: HTMLCanvasElement | undefined;
/** Refract the actual current arena, leaving no persistent texture or camera-edge artifacts. */
export function drawYutaSpatialFold(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  p: number,
  t: number,
  facing = 1,
) {
  if (!patch) {
    patch = document.createElement("canvas");
    patch.width = 160;
    patch.height = 144;
  }
  const source = patch.getContext("2d")!,
    m = c.getTransform(),
    sx = Math.max(0, Math.round(m.a * x + m.e)),
    sy = Math.max(0, Math.round(m.d * y + m.f)),
    sw = Math.min(c.canvas.width - sx, Math.ceil(w * Math.abs(m.a))),
    sh = Math.min(c.canvas.height - sy, Math.ceil(h * Math.abs(m.d)));
  if (sw <= 0 || sh <= 0) return;
  source.clearRect(0, 0, 160, 144);
  source.drawImage(c.canvas, sx, sy, sw, sh, 0, 0, 160, 144);
  c.save();
  c.translate(x, y);
  c.globalAlpha = 0.8 * p;
  for (let i = 0; i < 8; i++) {
    const warp = Math.sin(i * 0.9 + t * 0.14) * 16 * p * facing;
    c.drawImage(
      patch,
      0,
      i * 18,
      160,
      18,
      warp,
      (i * h) / 8,
      w - warp * 0.4,
      h / 8 + 1,
    );
  }
  c.strokeStyle = `rgba(204,236,255,${0.5 * p})`;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(w * 0.16, 0);
  c.lineTo(w * 0.58, h * 0.28);
  c.lineTo(w * 0.4, h * 0.56);
  c.lineTo(w * 0.86, h);
  c.stroke();
  c.restore();
}
