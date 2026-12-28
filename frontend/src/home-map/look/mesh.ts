// Shapes for the 3D view's furniture, walls and floors, ported from the app's
// `HomeLookMesh.swift` so a sofa here is the sofa on the iPhone. Every piece is
// made at the size the map gives it, so a leg stays round and a seam stays
// thin however wide the thing is. A shape is points with normals, triangles,
// and how a material lies on it (`laid`): one repeat is one meter, whatever
// the shape.
//
// The app works its light out at a shape's points and so cuts flat sides
// small; nothing here does, so a flat side is two triangles. Nothing here
// knows of three.js.

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

/** A turn and a move: `r` the turn's three columns one after another, `t` the
 * move. */
export interface LookPose {
  r: readonly number[];
  t: V3;
}

export const LOOK_STILL: LookPose = { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };

export const lookMove = (x: number, y: number, z: number): LookPose => ({ r: LOOK_STILL.r, t: [x, y, z] });

/** Turned round x, then y, then z, and moved: the turn is x's times y's times
 * z's, as the app's is. */
export function lookPose(x: number, y: number, z: number, turn: V3 = [0, 0, 0]): LookPose {
  const [a, b, c] = turn;
  if (a === 0 && b === 0 && c === 0) return lookMove(x, y, z);
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return {
    r: [cb * cc, ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, -cb * sc, ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, sb, -sa * cb, ca * cb],
    t: [x, y, z],
  };
}

/** `b` first, then `a`. */
export function lookBoth(a: LookPose, b: LookPose): LookPose {
  const r: number[] = [];
  for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) r.push(a.r[row]! * b.r[col * 3]! + a.r[row + 3]! * b.r[col * 3 + 1]! + a.r[row + 6]! * b.r[col * 3 + 2]!);
  return { r, t: lookAt(a, b.t) };
}

/** A point where `pose` puts it. */
export function lookAt({ r, t }: LookPose, [x, y, z]: V3): V3 {
  return [r[0]! * x + r[3]! * y + r[6]! * z + t[0], r[1]! * x + r[4]! * y + r[7]! * z + t[1], r[2]! * x + r[5]! * y + r[8]! * z + t[2]];
}

/** A shape, in meters: three numbers a point in `p` and `n`, two in `uv`. */
export class LookMesh {
  p: number[] = [];
  n: number[] = [];
  uv: number[] = [];
  i: number[] = [];

  get count(): number {
    return this.p.length / 3;
  }

  point(x: number, y: number, z: number, nx = 0, ny = 0, nz = 0): void {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.i.push(a, b, c, a, c, d);
  }

  /** The shape moved and turned. */
  placed(pose: LookPose): LookMesh {
    if (pose === LOOK_STILL) return this;
    const next = new LookMesh();
    const { r, t } = pose;
    const [a, b, c, d, e, f, g, h, i] = r as [number, number, number, number, number, number, number, number, number];
    const turns = r !== LOOK_STILL.r;
    for (let k = 0; k < this.p.length; k += 3) {
      const [x, y, z] = [this.p[k]!, this.p[k + 1]!, this.p[k + 2]!];
      if (turns) next.p.push(a * x + d * y + g * z + t[0], b * x + e * y + h * z + t[1], c * x + f * y + i * z + t[2]);
      else next.p.push(x + t[0], y + t[1], z + t[2]);
      if (turns) {
        const [nx, ny, nz] = [this.n[k]!, this.n[k + 1]!, this.n[k + 2]!];
        next.n.push(a * nx + d * ny + g * nz, b * nx + e * ny + h * nz, c * nx + f * ny + i * nz);
      }
    }
    if (!turns) next.n = this.n;
    next.uv = this.uv;
    next.i = this.i;
    return next;
  }

  /** The shape with its material laid on: each triangle takes it from the
   * side it faces most, at its real size. */
  laid(): LookMesh {
    const next = new LookMesh();
    const made = new Int32Array(this.count * 3).fill(-1);
    const { p, n, i } = this;
    for (let k = 0; k < i.length; k += 3) {
      const [a, b, c] = [i[k]! * 3, i[k + 1]! * 3, i[k + 2]! * 3];
      const nx = Math.abs(n[a]! + n[b]! + n[c]!), ny = Math.abs(n[a + 1]! + n[b + 1]! + n[c + 1]!), nz = Math.abs(n[a + 2]! + n[b + 2]! + n[c + 2]!);
      const side = ny >= nx && ny >= nz ? 1 : nx > nz ? 0 : 2;
      for (const at of [a, b, c]) {
        let now = made[at + side]!;
        if (now < 0) {
          now = made[at + side] = next.count;
          const [x, y, z] = [p[at]!, p[at + 1]!, p[at + 2]!];
          next.point(x, y, z, n[at]!, n[at + 1]!, n[at + 2]!);
          if (side === 1) next.uv.push(x, z);
          else if (side === 0) next.uv.push(z, y);
          else next.uv.push(x, y);
        }
        next.i.push(now);
      }
    }
    return next;
  }

  /** The shape with points in one place made one, and its normals worked out
   * from its triangles: soft all over. */
  smooth(): LookMesh {
    const next = new LookMesh();
    const at = new Map<number, number>();
    const map = new Int32Array(this.count);
    const { p, i } = this;
    for (let k = 0; k < map.length; k++) {
      const [x, y, z] = [p[k * 3]!, p[k * 3 + 1]!, p[k * 3 + 2]!];
      // A fifth of a millimeter, up to 20 m from the middle.
      const key = ((Math.round(x * 5000) + 100_000) * 200_000 + Math.round(y * 5000) + 100_000) * 200_000 + Math.round(z * 5000) + 100_000;
      let known = at.get(key);
      if (known === undefined) {
        at.set(key, (known = next.count));
        next.point(x, y, z);
      }
      map[k] = known;
    }
    const { p: q, n } = next;
    for (let k = 0; k < i.length; k += 3) {
      const [a, b, c] = [map[i[k]!]!, map[i[k + 1]!]!, map[i[k + 2]!]!];
      if (a === b || b === c || a === c) continue;
      const ux = q[b * 3]! - q[a * 3]!, uy = q[b * 3 + 1]! - q[a * 3 + 1]!, uz = q[b * 3 + 2]! - q[a * 3 + 2]!;
      const vx = q[c * 3]! - q[a * 3]!, vy = q[c * 3 + 1]! - q[a * 3 + 1]!, vz = q[c * 3 + 2]! - q[a * 3 + 2]!;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const one of [a, b, c]) {
        n[one * 3]! += nx;
        n[one * 3 + 1]! += ny;
        n[one * 3 + 2]! += nz;
      }
      next.i.push(a, b, c);
    }
    for (let k = 0; k < n.length; k += 3) {
      const l = Math.hypot(n[k]!, n[k + 1]!, n[k + 2]!);
      if (l > 1e-12) for (let j = 0; j < 3; j++) n[k + j]! /= l;
      else [n[k], n[k + 1], n[k + 2]] = [0, 1, 0];
    }
    return next;
  }

  add(other: LookMesh): void {
    const start = this.count;
    for (const v of other.p) this.p.push(v);
    for (const v of other.n) this.n.push(v);
    for (const v of other.uv) this.uv.push(v);
    for (const v of other.i) this.i.push(v + start);
  }
}

// ── the kit ──────────────────────────────────────────────────────────────

/** A box with round edges. */
export function lookBox(w: number, h: number, d: number, round = 0.015): LookMesh {
  const r = Math.max(0.0005, Math.min(round, w / 2.01, h / 2.01, d / 2.01));
  const steps = r > 0.035 ? 4 : r > 0.013 ? 2 : 1;
  const corner = Array.from({ length: steps + 1 }, (_, k) => Math.tan((k / steps) * (Math.PI / 4)));
  /** One edge's points: where, and how far round. */
  const stops = (length: number): V2[] => {
    const half = length / 2 - r;
    return [...[...corner].reverse().map((lean): V2 => [-half, -lean]), ...corner.map((lean): V2 => [half, lean])];
  };
  const across = [stops(w), stops(h), stops(d)];
  const half = [w / 2 - r, h / 2 - r, d / 2 - r];
  const mesh = new LookMesh();
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3;
    const [us, vs] = [across[u]!, across[v]!];
    for (const side of [-1, 1]) {
      const start = mesh.count;
      for (const a of us) for (const b of vs) {
        const lean = [0, 0, 0], at = [0, 0, 0];
        lean[axis] = side;
        lean[u] = a[1];
        lean[v] = b[1];
        at[axis] = side * half[axis]!;
        at[u] = a[0];
        at[v] = b[0];
        const l = Math.hypot(lean[0]!, lean[1]!, lean[2]!);
        const [x, y, z] = [lean[0]! / l, lean[1]! / l, lean[2]! / l];
        mesh.point(at[0]! + x * r, at[1]! + y * r, at[2]! + z * r, x, y, z);
      }
      const rows = vs.length;
      for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < rows - 1; j++) {
        const p = start + i * rows + j;
        if (side > 0) mesh.quad(p, p + rows, p + rows + 1, p + 1);
        else mesh.quad(p, p + 1, p + rows + 1, p + rows);
      }
    }
  }
  return mesh.laid();
}

/** A shape turned round y: `line` is its outline from the foot up, as (how
 * far out, how high). */
export function lookTurned(line: readonly V2[], sides = 28): LookMesh {
  const mesh = new LookMesh();
  line.forEach(([out, high], i) => {
    const before = line[Math.max(i - 1, 0)]!, after = line[Math.min(i + 1, line.length - 1)]!;
    const wx = after[0] - before[0], wy = after[1] - before[1], l = Math.hypot(wx, wy);
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * 2 * Math.PI, c = Math.cos(a), k = Math.sin(a);
      if (l > 1e-9) mesh.point(c * out, high, k * out, (c * wy) / l, -wx / l, (k * wy) / l);
      else mesh.point(c * out, high, k * out, 0, wx > 0 ? -1 : 1, 0);
    }
  });
  for (let i = 0; i < line.length - 1; i++) for (let s = 0; s < sides; s++) {
    const p = i * (sides + 1) + s;
    mesh.quad(p, p + sides + 1, p + sides + 2, p + 1);
  }
  return mesh.laid();
}

/** A round post, `top` and `foot` its radii, with its ends shut. */
export function lookPost(top: number, h: number, foot = top, sides = 20): LookMesh {
  const mesh = lookTurned([[foot, -h / 2], [top, h / 2]], sides);
  for (const [r, y, up] of [[top, h / 2, 1], [foot, -h / 2, -1]] as const) {
    const cap = new LookMesh();
    cap.point(0, y, 0, 0, up, 0);
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * 2 * Math.PI;
      cap.point(Math.cos(a) * r, y, Math.sin(a) * r, 0, up, 0);
    }
    for (let s = 1; s <= sides; s++) cap.i.push(0, ...(up > 0 ? [s + 1, s] : [s, s + 1]));
    mesh.add(cap.laid());
  }
  return mesh;
}

export function lookBall(r: number, sides = 18): LookMesh {
  const rows = Math.max(6, Math.floor((sides * 2) / 3));
  return lookTurned(Array.from({ length: rows + 1 }, (_, i): V2 => {
    const a = (i / rows) * Math.PI - Math.PI / 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  }), sides);
}

/** A flat rectangle from `corner` along `u` and `v`, facing u cross v. */
export function lookFace(corner: V3, u: V3, v: V3): LookMesh {
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const;
  const l = Math.hypot(...n) || 1;
  const mesh = new LookMesh();
  for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
    mesh.point(corner[0] + u[0] * a + v[0] * b, corner[1] + u[1] * a + v[1] * b, corner[2] + u[2] * a + v[2] * b, n[0] / l, n[1] / l, n[2] / l);
  }
  mesh.quad(0, 1, 2, 3);
  return mesh.laid();
}

/** An even, gentle unevenness, about -1 to 1. */
const wave = (x: number, y: number) => Math.sin(x * 7.1 + y * 3.3) * 0.5 + Math.sin(x * 13.7 - y * 9.1 + 1.7) * 0.3 + Math.sin(y * 17.3 + x * 5.9) * 0.2;

/** A pillow or a cushion: full in the middle and thin at the seam. `full` is
 * how thin the seam is, 0 a slab to 1 a point; `n` how many parts each way it
 * is made of. */
export function lookPuff(w: number, h: number, d: number, { full = 0.5, fold = 0.006, across: n = 12 } = {}): LookMesh {
  const side = n > 10 ? 3 : 2;
  const mesh = new LookMesh();
  const add = (grid: (i: number, j: number) => V3, columns: number, rows: number, flip: boolean) => {
    const start = mesh.count;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) mesh.point(...grid(i, j));
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      const p = start + j * (columns + 1) + i;
      if (flip) mesh.quad(p, p + 1, p + columns + 2, p + columns + 1);
      else mesh.quad(p, p + columns + 1, p + columns + 2, p + 1);
    }
  };
  const share = (i: number, count: number) => (i / count) * 2 - 1;
  for (const y of [1, -1]) add((i, j) => [share(i, n), y, share(j, n)], n, n, y < 0);
  for (const z of [1, -1]) add((i, j) => [share(i, n), share(j, side), z], n, side, z > 0);
  for (const x of [1, -1]) add((i, j) => [x, share(j, side), share(i, n)], n, side, x < 0);
  const { p } = mesh;
  for (let k = 0; k < p.length; k += 3) {
    const [x, y, z] = [p[k]!, p[k + 1]!, p[k + 2]!];
    const open = Math.sqrt(Math.max(0, (1 - x ** 4) * (1 - z ** 4)));
    p[k] = ((x * w) / 2) * (1 - 0.05 * z * z);
    p[k + 1] = ((y * h) / 2) * (1 - full + full * open) + wave(x * 0.9, z * 0.9) * fold * open * (y < 0 ? -1 : 1);
    p[k + 2] = ((z * d) / 2) * (1 - 0.05 * x * x);
  }
  return mesh.smooth().laid();
}

/** Bedding on a mattress `w` wide and `l` long, hanging `drop` over its sides,
 * and over its foot (+z) when `foot`. */
export function lookDrape(w: number, l: number, drop: number, { foot = true, swell = 0.012 } = {}): LookMesh {
  const wide = w + drop * 2, long = l + (foot ? drop : 0), across = 46, along = Math.max(10, Math.floor(long / 0.045));
  const round = 0.05, quarter = (round * Math.PI) / 2;
  /** Along the top, then round the edge, then down. */
  const bend = (s: number, half: number): V2 => {
    const over = Math.abs(s) - half + round;
    if (over <= 0) return [s, 0];
    const a = Math.min(over, quarter) / round;
    const out = half - round + Math.sin(a) * round + (over > quarter ? 0.012 * (1 + Math.sin(over * 30)) : 0);
    return [s < 0 ? -out : out, -(1 - Math.cos(a)) * round - Math.max(0, over - quarter)];
  };
  const mesh = new LookMesh();
  for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) {
    const s = (i / across - 0.5) * wide, t = (j / along - 0.5) * long + (foot ? drop / 2 : 0);
    const [x, a] = bend(s, w / 2);
    const [z, b] = t > 0 ? bend(t, l / 2) : [t, 0];
    const n = wave(s * 0.55, t * 0.62);
    mesh.point(x + (a < -0.06 ? wave(t * 0.8, a) * 0.012 : 0), Math.min(a, b) + n * swell * (a < -0.05 ? 0.2 : 1), z);
  }
  for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
    const p = j * (across + 1) + i;
    mesh.quad(p, p + across + 1, p + across + 2, p + 1);
  }
  return mesh.smooth().laid();
}

/** A curtain gathered into folds, hanging from y 0 down `h`, facing z. */
export function lookCurtain(w: number, h: number, seed: number): LookMesh {
  const across = Math.max(16, Math.floor(w / 0.0085)), down = 7;
  const mesh = new LookMesh();
  for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) {
    const x = (i / across - 0.5) * w, loose = 0.75 + (0.35 * j) / down;
    mesh.point(x, (-j / down) * h, Math.sin(x * 62 + seed) * 0.03 * loose + Math.sin(x * 21 + seed * 2) * 0.012);
  }
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const p = j * (across + 1) + i;
    mesh.quad(p, p + across + 1, p + across + 2, p + 1);
  }
  return mesh.smooth().laid();
}

/** A ring lying flat. */
export function lookRing(r: number, thick: number, sides = 32): LookMesh {
  const mesh = new LookMesh();
  const round = 8;
  for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * 2 * Math.PI;
    for (let j = 0; j <= round; j++) {
      const b = (j / round) * 2 * Math.PI, n: V3 = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
      mesh.point(Math.cos(a) * r + n[0] * thick, n[1] * thick, Math.sin(a) * r + n[2] * thick, ...n);
    }
  }
  for (let i = 0; i < sides; i++) for (let j = 0; j < round; j++) {
    const p = i * (round + 1) + j;
    mesh.quad(p, p + 1, p + round + 2, p + round + 1);
  }
  return mesh.laid();
}

/** A closed line round the middle at height `y`, `w` wide and `d` deep with
 * corners of radius `r` (half the depth and more makes an oval). */
export function lookLoop(w: number, d: number, r: number, y: number, z = 0): V3[] {
  const turn = 6, side = 4;
  r = Math.max(0.001, Math.min(r, w / 2 - 0.0005, d / 2 - 0.0005));
  const x = w / 2 - r, s = d / 2 - r;
  const corners: V2[] = [[x, s], [-x, s], [-x, -s], [x, -s]];
  const line: V3[] = [];
  corners.forEach((c, i) => {
    for (let k = 0; k <= turn; k++) {
      const a = ((i + k / turn) * Math.PI) / 2;
      line.push([c[0] + Math.cos(a) * r, y, c[1] + Math.sin(a) * r + z]);
    }
    const last = line[line.length - 1]!, b = corners[(i + 1) % 4]!, a = ((i + 1) * Math.PI) / 2;
    const [nx, nz] = [b[0] + Math.cos(a) * r, b[1] + Math.sin(a) * r + z];
    for (let k = 1; k < side; k++) line.push([last[0] + ((nx - last[0]) * k) / side, y, last[2] + ((nz - last[2]) * k) / side]);
  });
  return line;
}

/** An oval, `long` deeper at its front than at its back. */
export function lookOval(w: number, d: number, y: number, z = 0, long = 0): V3[] {
  return Array.from({ length: 40 }, (_, i): V3 => {
    const a = (i / 40) * 2 * Math.PI, front = Math.sin(a) > 0 ? 1 + long : 1 - long;
    return [(Math.cos(a) * w) / 2, y, ((Math.sin(a) * d) / 2) * front + z];
  });
}

/** A skin over `rings`, each a closed line with as many points as the next,
 * from the outside foot up; `shut` closes the last with a flat end. */
export function lookSkin(rings: readonly (readonly V3[])[], shut = true): LookMesh {
  const mesh = new LookMesh();
  const n = rings[0]?.length ?? 0;
  if (n === 0 || rings.some((ring) => ring.length !== n)) return mesh;
  for (const ring of rings) for (const p of ring) mesh.point(...p);
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const p = i * n + k, q = i * n + ((k + 1) % n);
    mesh.quad(p, p + n, q + n, q);
  }
  if (shut) {
    const last = rings[rings.length - 1]!, at = mesh.count, start = (rings.length - 1) * n;
    const sum = last.reduce<[number, number, number]>((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]);
    mesh.point(sum[0] / n, sum[1] / n, sum[2] / n);
    for (let k = 0; k < n; k++) mesh.i.push(at, start + ((k + 1) % n), start + k);
  }
  return mesh.smooth().laid();
}
