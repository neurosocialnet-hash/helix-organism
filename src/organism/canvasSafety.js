export const finite = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export const positive = (value, fallback = 1) => Math.max(0.0001, finite(value, fallback));

export function linearGradient(ctx, x0, y0, x1, y1) {
  return ctx.createLinearGradient(finite(x0), finite(y0), finite(x1), finite(y1));
}

export function radialGradient(ctx, x0, y0, r0, x1, y1, r1) {
  const inner = Math.max(0, finite(r0));
  const outer = Math.max(inner + 0.0001, finite(r1, inner + 1));
  return ctx.createRadialGradient(finite(x0), finite(y0), inner, finite(x1), finite(y1), outer);
}

export function finiteRect(canvas) {
  const r = canvas?.getBoundingClientRect?.();
  if (!r) return null;
  const width = finite(r.width), height = finite(r.height);
  if (width < 2 || height < 2) return null;
  return { width, height, left: finite(r.left), top: finite(r.top) };
}
