// Original vector stencils. The same three material layers are used by the editor and exported site.
const { cos, sin, PI } = Math,
  TAU = 2 * PI;
const num = (n) => +n.toFixed(2);
const trace = (steps, point, closed = false) =>
  Array.from({ length: steps + 1 }, (_, j) => {
    const [x, y] = point(j / steps);
    return (j ? 'L' : 'M') + num(x) + ' ' + num(y);
  }).join(' ') + (closed ? 'Z' : '');
const oval = (cx, cy, rx, ry, angle) =>
  `<ellipse cx="${num(cx)}" cy="${num(cy)}" rx="${num(rx)}" ry="${num(ry)}" transform="rotate(${num(angle)} ${num(cx)} ${num(cy)})"/>`;
const path = (d) => `<path d="${d}"/>`;
function stroke(key, i) {
  const t = i / 32,
    b = t - 0.5,
    a = t * TAU;
  switch (key) {
    case 'orbit':
      return oval(
        160 + b * 88,
        146 - b * 47,
        86 - 7 * cos(PI * b),
        47 + 9 * sin(PI * t),
        -36 + t * 8,
      );
    case 'pleat':
      return path(
        trace(7, (u) => [
          43 + u * 225 + b * 17,
          77 + t * 129 + (Math.round(u * 7) % 2 ? -24 : 21) + sin(PI * u + t) * 18,
        ]),
      );
    case 'swell':
      return path(
        trace(44, (u) => [
          28 + u * 260,
          100 +
            t * 118 -
            70 * Math.exp(-((u - 0.53 + b * 0.31) ** 2) / 0.051) +
            23 * sin(6 * u + t * 2),
        ]),
      );
    case 'prism':
      return path(
        trace(
          3,
          (u) => [
            159 + cos(u * TAU - 1.57) * 88 + b * 70,
            137 + sin(u * TAU - 1.57) * 88 - b * 38,
          ],
          true,
        ),
      );
    case 'halo':
      return oval(
        158 + cos(a) * 15,
        141 + sin(a) * 17,
        24 + t * 91,
        26 + t * 62,
        -20 + 12 * cos(a),
      );
    case 'frond': {
      const x = 88 + t * 133,
        y = 213 - 145 * t,
        w = sin(t * PI) * 71 + 8;
      return path(
        `M${num(x - w)} ${num(y - 19 - w * 0.2)} Q${num(x - w * 0.82)} ${num(y + 12)} ${num(x)} ${num(y)} Q${num(x + w * 0.6)} ${num(y + 15)} ${num(x + w)} ${num(y - w * 0.21)}`,
      );
    }
    case 'knot':
      return path(
        trace(
          68,
          (u) => [
            160 + 86 * sin(TAU * u * 2 + 0.3 + t * 0.85) + b * 22,
            142 + 58 * sin(TAU * u * 3 + t * 0.7) - b * 25,
          ],
          true,
        ),
      );
    case 'arch':
      return path(
        trace(32, (u) => [
          160 + cos(PI * u) * (98 - 44 * t) + b * 42,
          170 + 33 * b - sin(PI * u) * (94 - 39 * t) + u * 11,
        ]),
      );
    case 'fan': {
      const h = -2.75 + t * 2.43;
      return path(
        trace(18, (u) => [
          153 + cos(h + u * 0.15) * (u * 145 + 5),
          208 + sin(h + u * 0.15) * (u * 145 + 5),
        ]),
      );
    }
    case 'loom':
      return path(
        trace(44, (u) => [
          37 + u * 244,
          99 + t * 99 + sin(u * TAU * 1.5 + t * PI) * 24 + 11 * sin(t * TAU + u * PI),
        ]),
      );
    case 'dune':
      return path(
        trace(52, (u) => [
          28 + u * 264,
          131 +
            78 * t -
            64 *
              Math.exp(-10 * (u - 0.49 - 0.22 * t) ** 2) *
              (1 + 0.44 * sin(u * PI * 3 + t * 2)),
        ]),
      );
    case 'reel':
      return path(
        trace(88, (u) => {
          const z = u * TAU * 1.56 + t * 0.84,
            r = 9 + 82 * u + 12 * t;
          return [157 + r * cos(z), 143 + r * sin(z) * 0.86];
        }),
      );
    case 'aperture':
      return path(
        trace(18, (u) => {
          const r = 33 + 65 * u,
            h = a + 0.76 * u;
          return [158 + r * cos(h), 141 + r * sin(h)];
        }),
      );
    case 'ripple':
      return path(
        trace(
          64,
          (u) => {
            const h = TAU * u,
              r = 19 + 87 * t + 8 * sin(h * 3 + t * 2);
            return [161 + cos(h) * r, 148 + sin(h) * r * 0.52 - b * 31];
          },
          true,
        ),
      );
    case 'helix': {
      const y = 41 + t * 200,
        x = 68 * cos(a * 1.5 + 0.55),
        h = 24 * sin(a * 1.5 + 0.55);
      return path(
        `M${num(154 - x)} ${num(y - h)} Q160 ${num(y + 16)} ${num(165 + x)} ${num(y + h)}`,
      );
    }
    case 'vault':
      return path(
        trace(32, (u) => [
          63 + t * 129 + u * 65,
          197 - t * 71 - sin(PI * u) * (78 - 11 * t) + u * 29,
        ]),
      );
    case 'coil':
      return oval(
        70 + t * 174,
        164 - 43 * t,
        38 + 9 * sin(a * 0.64),
        63 + 12 * sin(t * PI),
        17 + 8 * sin(a),
      );
    case 'sail':
      return path(
        trace(32, (u) => [
          89 + t * 127 + 34 * sin(PI * u + t * 2),
          55 + u * 152 - 18 * sin(PI * t) * u + 22 * b * cos(u * PI),
        ]),
      );
    case 'petal':
      return path(
        trace(
          40,
          (u) => {
            const h = u * TAU,
              r = 38 + 30 * (1 - cos(h));
            const x = r * cos(h) + 47,
              y = 31 * sin(h);
            return [159 + x * cos(a) - y * sin(a), 139 + (x * sin(a) + y * cos(a)) * 0.8];
          },
          true,
        ),
      );
    case 'facet':
      return path(
        trace(
          6,
          (u) => {
            const k = Math.round(u * 6),
              r = k % 2 ? 61 : 78,
              h = (k * PI) / 3 + 0.1 + t * 0.54;
            return [157 + cos(h) * r + b * 41, 138 + sin(h) * r * 0.76 - b * 86];
          },
          true,
        ),
      );
    default:
      throw Error('Unknown vector plate.');
  }
}
const cache = new Map();
export function material(key, layer) {
  if (![0, 1, 2].includes(layer)) throw Error('Choose material 1–3.');
  const id = key + ':' + layer;
  if (!cache.has(id))
    cache.set(
      id,
      Array.from({ length: 11 }, (_, j) => stroke(key, layer * 11 + j)).join(''),
    );
  return cache.get(id);
}
export function plate(key) {
  return (
    `<svg class="plate" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 280" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">` +
    [0, 1, 2]
      .map(
        (l) =>
          `<g class="mat mat-${l}" stroke-width="${[1.35, 1.65, 1.95][l]}">${material(key, l)}</g>`,
      )
      .join('') +
    '</svg>'
  );
}
