import { initial } from "./field.js";
let field, source, generation, scale;
onmessage = ({ data: d }) => {
  if (d.source) source = d.source;
  if (d.mode) {
    field = initial(d.mode, source);
    generation = 0;
    scale = 1;
  }
  if (scale !== d.scale) {
    scale = d.scale;
    field.setGrowth(scale);
  }
  if (d.point) {
    const { x, y, angle } = d.point;
    field.stamp(
      source,
      Math.round(x * field.n),
      Math.round(y * field.n),
      angle,
    );
  }
  if (d.advance) {
    field.step();
    generation++;
  }
  const pixels = new Uint8Array(field.cells.length * 2);
  let mass = 0;
  for (let i = 0; i < field.cells.length; i++) {
    const v = field.cells[i];
    mass += v;
    pixels[2 * i] = Math.round(255 * v);
    pixels[2 * i + 1] = Math.round(255 * field.memory[i]);
  }
  postMessage({ generation, mass, n: field.n, pixels }, [pixels.buffer]);
};
