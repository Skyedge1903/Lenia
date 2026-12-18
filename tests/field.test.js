import test from "node:test";
import assert from "node:assert/strict";
import { Field } from "../public/field.js";

test("Direct reference convolution, including wrapped corners", () => {
  const n = 36,
    f = new Field(n),
    a = Float64Array.from({ length: n * n }, (_, i) => ((i * 437) % 101) / 300);
  f.cells.set(a);
  f.step();
  for (const y of [0, 1, 16, 34, 35])
    for (const x of [0, 1, 13, 34, 35]) {
      let delta = 0;
      for (const [b, mu, sigma] of [
        [[1, 5 / 12, 2 / 3], 0.156, 0.0118],
        [[1 / 12, 1], 0.193, 0.049],
        [[1], 0.342, 0.0891],
      ]) {
        let sum = 0,
          u = 0;
        for (let j = -13; j <= 13; j++)
          for (let i = -13; i <= 13; i++) {
            let d = (Math.hypot(i, j) / 13) * b.length;
            if (d >= b.length) continue;
            let k =
              b[Math.floor(d)] * Math.exp(-0.5 * (((d % 1) - 0.5) / 0.15) ** 2);
            sum += k;
            u += k * a[((y + j + n) % n) * n + ((x + i + n) % n)];
          }
        delta += 2 * Math.exp(-0.5 * ((u / sum - mu) / sigma) ** 2) - 1;
      }
      let expected = Math.max(0, Math.min(1, a[y * n + x] + (0.1 * delta) / 3));
      assert.ok(Math.abs(f.cells[y * n + x] - expected) < 0.00005);
    }
});
test("Empty field stays empty", () => assert.equal(new Field(64).step(), 0));
