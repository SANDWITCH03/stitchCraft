// Small 2D helpers for drafting pattern pieces. All units are centimetres,
// x to the right, y downwards (like paper on a table).

export const pt = (x, y) => ({ x, y });

export function quad(a, c, b, n = 14) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push(pt(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y));
  }
  return out;
}

export function cubic(a, c1, c2, b, n = 18) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
    out.push(pt(k0 * a.x + k1 * c1.x + k2 * c2.x + k3 * b.x, k0 * a.y + k1 * c1.y + k2 * c2.y + k3 * b.y));
  }
  return out;
}

// An edge is { id, sa, pts: [start, ..., end] }. A piece's outline is its edges in order;
// each edge starts where the previous one ended.
export function edge(id, sa, start, rest) {
  return { id, sa, pts: [start, ...rest] };
}

export function outline(edges) {
  const pts = [];
  edges.forEach((e) => e.pts.slice(0, -1).forEach((p) => pts.push(p)));
  return pts;
}

export function length(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return s;
}

export function area(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

export function bbox(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  pts.forEach((p) => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

// Cutting line: push every edge outwards by its own seam allowance and join
// neighbouring edges where their offset lines meet.
export function cutLine(edges) {
  const segs = [];
  edges.forEach((e) => {
    for (let i = 1; i < e.pts.length; i++) {
      const a = e.pts[i - 1], b = e.pts[i];
      if (Math.hypot(b.x - a.x, b.y - a.y) > 1e-6) segs.push({ a, b, sa: e.sa });
    }
  });
  const sign = outSign(edges);
  const lines = segs.map(({ a, b, sa }) => {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    const nx = (sign * dy) / L, ny = (-sign * dx) / L;
    return { a: pt(a.x + nx * sa, a.y + ny * sa), b: pt(b.x + nx * sa, b.y + ny * sa), d: pt(dx / L, dy / L) };
  });
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const p = lines[(i - 1 + lines.length) % lines.length], q = lines[i];
    const cross = p.d.x * q.d.y - p.d.y * q.d.x;
    if (Math.abs(cross) < 0.05) { out.push(q.a); continue; }
    const t = ((q.a.x - p.a.x) * q.d.y - (q.a.y - p.a.y) * q.d.x) / cross;
    const hit = pt(p.a.x + p.d.x * t, p.a.y + p.d.y * t);
    // keep sharp corners from shooting out too far
    if (Math.hypot(hit.x - q.a.x, hit.y - q.a.y) > 4) out.push(p.b, q.a); else out.push(hit);
  }
  return out;
}

export const r1 = (v) => Math.round(v * 10) / 10;
export const r05 = (v) => Math.round(v * 2) / 2;

// Where a polyline crosses a vertical (x = v) or horizontal (y = v) line.
function along(pts, v, key, other) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1][key], b = pts[i][key];
    if ((v - a) * (v - b) <= 0 && a !== b) {
      const t = (v - a) / (b - a);
      return pts[i - 1][other] + (pts[i][other] - pts[i - 1][other]) * t;
    }
  }
  return null;
}
export const yAtX = (pts, x) => along(pts, x, 'x', 'y');
export const xAtY = (pts, y) => along(pts, y, 'y', 'x');

// +1 or -1: which side of an edge's direction is outside the piece.
export function outSign(edges) {
  return area(outline(edges)) > 0 ? 1 : -1;
}
// Outward unit normal of the segment a -> b.
export function normalOut(edges, a, b) {
  const sg = outSign(edges), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
  return pt((sg * dy) / L, (-sg * dx) / L);
}
