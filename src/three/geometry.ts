import { BufferGeometry, Float32BufferAttribute } from 'three';

export type V2 = [number, number];

/** Mirror a right-hand half outline (top-centre → bottom-centre, both on x = 0) into a full outline. */
export function mirror(right: V2[]): V2[] {
  return [...right, ...right.slice(1, -1).reverse().map(([x, y]) => [-x, y] as V2)];
}

export function flipX(outline: V2[]): V2[] {
  return outline.map(([x, y]) => [-x, y] as V2);
}

function inside(x: number, y: number, poly: V2[]) {
  let result = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) result = !result;
  }
  return result;
}

function closest(x: number, y: number, poly: V2[]) {
  let best = { x, y, d: Infinity };
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [ax, ay] = poly[j];
    const [bx, by] = poly[i];
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len));
    const px = ax + t * dx;
    const py = ay + t * dy;
    const d = Math.hypot(x - px, y - py);
    if (d < best.d) best = { x: px, y: py, d };
  }
  return best;
}

export type PillowOptions = {
  /** Half-thickness at the centre of the panel. */
  thickness: number;
  /** Grid spacing; smaller is smoother and heavier. */
  resolution?: number;
  /** How far in from the seam the panel reaches full thickness. */
  edge?: number;
  /** Amplitude of vertical drape folds, growing towards the hem. */
  drape?: number;
  drapeFrequency?: number;
  seed?: number;
};

const cache = new Map<string, BufferGeometry>();

/**
 * Builds a closed, softly padded panel from any 2D outline: a subdivided grid clipped to the
 * outline, with front and back sheets that meet at the seam. Because the grid has interior
 * vertices it can carry drape folds and a rounded edge profile, which an extruded shape can't.
 */
export function pillow(key: string, outline: V2[], options: PillowOptions) {
  const cached = cache.get(key);
  if (cached) return cached;

  const { thickness, resolution = 0.022, edge = 0.12, drape = 0, drapeFrequency = 9, seed = 0 } = options;
  const xs = outline.map((p) => p[0]);
  const ys = outline.map((p) => p[1]);
  const minX = Math.min(...xs) - resolution;
  const maxX = Math.max(...xs) + resolution;
  const minY = Math.min(...ys) - resolution;
  const maxY = Math.max(...ys) + resolution;
  const nx = Math.ceil((maxX - minX) / resolution) + 1;
  const ny = Math.ceil((maxY - minY) / resolution) + 1;
  const height = maxY - minY;

  const count = nx * ny;
  const front = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const back = new Float32Array(count * 3);
  const isInside = new Uint8Array(count);

  for (let j = 0; j < ny; j += 1) {
    for (let i = 0; i < nx; i += 1) {
      const k = j * nx + i;
      let x = minX + i * resolution;
      let y = minY + j * resolution;
      let depth = 0;
      if (inside(x, y, outline)) {
        isInside[k] = 1;
        const c = closest(x, y, outline);
        const t = Math.min(c.d / edge, 1);
        depth = thickness * Math.sqrt(1 - (1 - t) * (1 - t));
      } else {
        const c = closest(x, y, outline);
        x = c.x;
        y = c.y;
      }
      const fall = (maxY - y) / height;
      const fold = drape * fall * (Math.sin(x * drapeFrequency + seed) + 0.45 * Math.sin(x * drapeFrequency * 2.3 + seed * 1.7));
      front.set([x, y, fold + depth], k * 3);
      back.set([x, y, fold - depth], k * 3);
      uv.set([x, y], k * 2);
    }
  }

  const indices: number[] = [];
  for (let j = 0; j < ny - 1; j += 1) {
    for (let i = 0; i < nx - 1; i += 1) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      if (isInside[a] || isInside[b] || isInside[d]) {
        indices.push(a, b, d);
        indices.push(a + count, d + count, b + count);
      }
      if (isInside[a] || isInside[d] || isInside[c]) {
        indices.push(a, d, c);
        indices.push(a + count, c + count, d + count);
      }
    }
  }

  const positions = new Float32Array(count * 6);
  positions.set(front, 0);
  positions.set(back, count * 3);
  const uvs = new Float32Array(count * 4);
  uvs.set(uv, 0);
  uvs.set(uv, count * 2);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  cache.set(key, geometry);
  return geometry;
}

/** Rounded rectangle outline centred on the origin. */
export function roundedRect(width: number, height: number, radius: number, steps = 5): V2[] {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w, h);
  const points: V2[] = [];
  const corners: [number, number, number][] = [
    [w - r, h - r, 0],
    [-w + r, h - r, Math.PI / 2],
    [-w + r, -h + r, Math.PI],
    [w - r, -h + r, (Math.PI * 3) / 2],
  ];
  for (const [cx, cy, start] of corners) {
    for (let s = 0; s <= steps; s += 1) {
      const a = start + (s / steps) * (Math.PI / 2);
      points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return points;
}
