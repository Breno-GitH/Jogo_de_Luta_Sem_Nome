export function drawGoldenSpiral(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  r: number,
) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  for (let layer = 0; layer < 3; layer++) {
    c.strokeStyle = ["#fff1bd", "#e5b752", "#aa792e"][layer];
    c.lineWidth = layer ? 1 : 2;
    c.globalAlpha = 0.85 - layer * 0.18;
    c.beginPath();
    for (let j = 0; j < 70; j++) {
      const a = j * 0.24 + t * 0.16 + layer * 2.1,
        d = (r * j) / 70,
        px = Math.cos(a) * d,
        py = Math.sin(a) * d * 0.62;
      j ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
  }
  for (let j = 0; j < 5; j++) {
    const a = t * 0.17 + j * 1.25,
      rr = r * (0.55 + (j % 3) * 0.15);
    c.fillStyle = j % 2 ? "#d6b66d" : "#fff0b7";
    c.fillRect(
      Math.round(Math.cos(a) * rr),
      Math.round(Math.sin(a) * rr * 0.62),
      2,
      2,
    );
  }
  c.restore();
}
export function drawSpinHole(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  ground = false,
) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(1, ground ? 0.35 : 1);
  c.fillStyle = "#110e20";
  c.strokeStyle = "#8d6caa";
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 0, 17, 26, 0, 0, 7);
  c.fill();
  c.stroke();
  for (let k = 0; k < 5; k++) {
    c.strokeStyle = k % 2 ? "#e0c7ed" : "#c5a862";
    c.lineWidth = k === 0 ? 2 : 1;
    c.globalAlpha = 0.85 - k * 0.1;
    c.beginPath();
    for (let j = 0; j < 32; j++) {
      const a = j * 0.22 + t * 0.12 + k,
        d = 4 + j * 0.57,
        px = Math.cos(a) * d * 0.75,
        py = Math.sin(a) * d;
      j ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
  }
  c.strokeStyle = "#d1e5ee";
  c.lineWidth = 1;
  c.globalAlpha = 0.8;
  for (let k = 0; k < 4; k++) {
    c.beginPath();
    c.moveTo(-20 - k * 3, -19 + k * 10);
    c.lineTo(-24, -13 + k * 10);
    c.lineTo(-20 - k * 3, -7 + k * 10);
    c.stroke();
  }
  c.restore();
}
