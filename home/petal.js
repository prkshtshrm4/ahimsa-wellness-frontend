// One lotus petal, base at 0,0 and tip at 0,-length. Shared by the opening lotus and the star lotus.
const SEGMENTS = [
  [[0, 0], [-0.3, -0.1], [-0.6, -0.36], [-0.52, -0.6]],
  [[-0.52, -0.6], [-0.44, -0.8], [-0.13, -0.88], [0, -1]],
];

export function petalPath(width, length) {
  const p = ([x, y]) => `${(x * width).toFixed(1)} ${(y * length).toFixed(1)}`;
  const m = ([x, y]) => p([-x, y]);
  const [a, b] = SEGMENTS;
  return `M0 0C${p(a[1])} ${p(a[2])} ${p(a[3])}C${p(b[1])} ${p(b[2])} ${p(b[3])}C${m(b[2])} ${m(b[1])} ${m(b[0])}C${m(a[2])} ${m(a[1])} 0 0Z`;
}

const bezier = (s, t) => [0, 1].map((k) =>
  (1 - t) ** 3 * s[0][k] + 3 * (1 - t) ** 2 * t * s[1][k] + 3 * (1 - t) * t * t * s[2][k] + t ** 3 * s[3][k]);

/** Points along the outline of a petal, turned by `angle` degrees. */
export function petalPoints(width, length, angle, count) {
  const a = (angle * Math.PI) / 180;
  return Array.from({ length: count }, (_, i) => {
    const u = (i / count) * 2;
    const right = u >= 1;
    const v = (right ? 2 - u : u) * 2;
    const [x, y] = bezier(SEGMENTS[v < 1 ? 0 : 1], v < 1 ? v : Math.min(1, v - 1));
    const px = (right ? -x : x) * width;
    const py = y * length;
    return [px * Math.cos(a) - py * Math.sin(a), px * Math.sin(a) + py * Math.cos(a)];
  });
}
