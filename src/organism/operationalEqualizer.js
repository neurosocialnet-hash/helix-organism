import { linearGradient, radialGradient } from "./canvasSafety.js";
const clamp7 = (value) => Math.max(0, Math.min(7, Number(value) || 0));

export class OperationalEqualizer {
  constructor(canvas, signal, label = "PROCESS", options = {}) {
    this.canvas = canvas;
    this.signal = signal;
    this.label = label;
    this.options = { sensitivity: 1, jagged: false, radialSpikeGradient: false, ...options };
    this.phase = Math.random() * Math.PI * 2;
    this.animate();
  }

  animate(time = 0) {
    requestAnimationFrame((next) => this.animate(next));
    if (!this.canvas?.isConnected || this.canvas.offsetParent === null) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const width = Math.floor(rect.width * dpr), height = Math.floor(rect.height * dpr);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width; this.canvas.height = height;
    }
    const ctx = this.canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width, h = rect.height, cx = w / 2, cy = h / 2;
    const raw = this.signal() || {};
    const level = clamp7(raw.level);
    const radius = Math.min(w, h) * 0.27;
    ctx.clearRect(0, 0, w, h);
    const glow = radialGradient(ctx,cx, cy, radius * .2, cx, cy, radius * 1.7);
    glow.addColorStop(0, "rgba(255,75,216,.14)"); glow.addColorStop(.55, "rgba(0,229,255,.07)"); glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    const points = [];
    ctx.beginPath();
    for (let i = 0; i < 128; i += 1) {
      const angle = i / 128 * Math.PI * 2;
      const fast = Math.sin(time * .021 + i * 2.91 + this.phase);
      const medium = Math.sin(time * .0097 - i * 1.37 + this.phase * .7);
      const impulse = Math.pow(Math.abs(Math.sin(time * .014 + i * 4.73)), 5);
      const noise = this.options.jagged ? (.32 * Math.abs(fast) + .28 * Math.abs(medium) + .72 * impulse) : Math.abs((fast + medium) * .5);
      const spike = 3 + level * 2.4 * this.options.sensitivity * (.32 + noise);
      const r = radius + spike;
      const x = cx + Math.cos(angle) * r, y = cy + Math.sin(angle) * r;
      points.push({ angle, x, y, r });
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(0,64,92,.12)"; ctx.fill();
    if (this.options.radialSpikeGradient) {
      points.forEach((point, index) => {
        const baseRadius = radius * .98;
        const bx = cx + Math.cos(point.angle) * baseRadius, by = cy + Math.sin(point.angle) * baseRadius;
        const gradient = linearGradient(ctx,bx, by, point.x, point.y);
        gradient.addColorStop(0, "#007dff"); gradient.addColorStop(.42, "#00e5ff"); gradient.addColorStop(.72, "#ffe45c"); gradient.addColorStop(1, "#ff304f");
        ctx.strokeStyle = gradient; ctx.globalAlpha = .5 + ((index % 4) / 10); ctx.lineWidth = index % 3 === 0 ? 1.8 : 1.05;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(point.x, point.y); ctx.stroke();
      });
      ctx.globalAlpha = 1; ctx.strokeStyle = "rgba(255,62,80,.58)"; ctx.lineWidth = 1; ctx.shadowColor = "#ff304f"; ctx.shadowBlur = 8; ctx.stroke(); ctx.shadowBlur = 0;
    } else {
      const gradient = linearGradient(ctx,cx - radius, cy, cx + radius, cy);
      gradient.addColorStop(0, "#00e5ff"); gradient.addColorStop(.5, level > 4.5 ? "#ffe45c" : "#7b7cff"); gradient.addColorStop(1, level > 5.8 ? "#ff5577" : "#ff4bd8");
      ctx.strokeStyle = gradient; ctx.lineWidth = 1.4; ctx.shadowColor = level > 5 ? "#ff5577" : "#00e5ff"; ctx.shadowBlur = 12; ctx.stroke(); ctx.shadowBlur = 0;
    }
    ctx.fillStyle = "rgba(2,9,15,.82)"; ctx.beginPath(); ctx.arc(cx, cy, radius * .82, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d8faff"; ctx.textAlign = "center"; ctx.font = "700 18px monospace"; ctx.fillText(level.toFixed(1), cx, cy + 2);
    ctx.fillStyle = "rgba(126,198,208,.62)"; ctx.font = "700 7px Arial"; ctx.fillText(`${this.label} · SCALE 0–7`, cx, cy + 19);
  }
}
