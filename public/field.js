// Three radial kernels, exactly as in the original Python model.
// Scatter from nonzero cells into a padded plane, then fold the margins.
const rings = [[1, 5 / 12, 2 / 3], [1 / 12, 1], [1]];
export class Field {
  constructor(n, r = 13) {
    this.n = n;
    this.r = r;
    this.width = n + 2 * r;
    this.cells = new Float32Array(n * n);
    this.memory = new Float32Array(n * n);
    this.potential = new Float32Array(this.width ** 2 * 3);
    this.fold = Int32Array.from(
      { length: this.width },
      (_, i) => ((i - r + n) % n) + r,
    );
    const offsets = [],
      weights = [];
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y) / r;
        if (d >= 1) continue;
        offsets.push(3 * (x + y * this.width));
        for (const b of rings) {
          const a = d * b.length;
          weights.push(
            b[Math.floor(a)] * Math.exp(-0.5 * (((a % 1) - 0.5) / 0.15) ** 2),
          );
        }
      }
    for (let j = 0; j < 3; j++) {
      let sum = 0;
      for (let i = j; i < weights.length; i += 3) sum += weights[i];
      for (let i = j; i < weights.length; i += 3) weights[i] /= sum;
    }
    this.w = Float32Array.from(weights);
    this.offset = Int32Array.from(offsets);
    this.setGrowth(1);
  }
  setGrowth(scale) {
    this.growth = [0.156, 0.193, 0.342].map((m, k) =>
      Float32Array.from({ length: 65538 }, (_, i) =>
        Math.exp(
          -0.5 * ((i / 65536 - m) / ([0.0118, 0.049, 0.0891][k] * scale)) ** 2,
        ),
      ),
    );
  }
  step() {
    const {
      n,
      r,
      width: s,
      cells: a,
      offset,
      w,
      potential: p,
      fold,
      growth: [g, h, l],
    } = this;
    p.fill(0);
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++) {
        let v = a[i];
        if (!v) continue;
        const base = ((y + r) * s + x + r) * 3;
        for (let j = 0, k = 0; j < offset.length; j++, k += 3) {
          let u = base + offset[j];
          p[u] += w[k] * v;
          p[u + 1] += w[k + 1] * v;
          p[u + 2] += w[k + 2] * v;
        }
      }
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        if (x === r && y >= r && y < r + n) x += n;
        let from = 3 * (y * s + x),
          to = 3 * (fold[y] * s + fold[x]);
        p[to] += p[from];
        p[to + 1] += p[from + 1];
        p[to + 2] += p[from + 2];
      }
    let mass = 0;
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0, j = 3 * ((y + r) * s + r); x < n; x++, i++, j += 3) {
        const f =
          g[Math.round(p[j] * 65536)] +
          h[Math.round(p[j + 1] * 65536)] +
          l[Math.round(p[j + 2] * 65536)];
        a[i] = Math.max(0, Math.min(1, a[i] + 0.1 * ((2 * f) / 3 - 1)));
        mass += a[i];
        this.memory[i] = Math.max(this.memory[i] * 0.95, a[i]);
      }
    return mass;
  }
  // Clone a patch from the supplied 350² state, rotating the field itself.
  stamp(source, cx, cy, angle, sx = 95, sy = 119) {
    const a = Math.cos(angle),
      b = Math.sin(angle),
      n = this.n;
    for (let y = -16; y <= 16; y++)
      for (let x = -16; x <= 16; x++) {
        const u = Math.round(sx + x * a + y * b),
          v = Math.round(sy + y * a - x * b);
        const i = ((cy + y + n) % n) * n + ((cx + x + n) % n);
        this.cells[i] = Math.max(this.cells[i], source[v * 350 + u] / 255);
      }
  }
}
export function initial(mode, source) {
  const random = mode === "random",
    f = new Field(
      mode === "original" ? 350 : random ? 144 : 160,
      random ? 10 : 13,
    );
  if (mode === "original")
    f.cells.set(Float32Array.from(source, (x) => x / 255));
  else if (random)
    for (let i = 0; i < f.cells.length; i++) f.cells[i] = Math.random();
  else {
    const seeds =
      mode === "meeting"
        ? [
            [52, 54, 3],
            [110, 100, 1],
          ]
        : [
            [35, 39, 1],
            [116, 30, 2],
            [77, 78, 3],
            [30, 119, 0],
            [123, 125, 3],
          ];
    for (let [x, y, t] of seeds) f.stamp(source, x, y, (t * Math.PI) / 2);
  }
  return f;
}
