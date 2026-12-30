// zukan/relief.js — 光の あたる はだを 描く 部品（v0.59.0 の ティラノサウルスの ものを、v0.60.0 で ここへ まとめた）
// りんかくを ふくらませて 高さの 地図を 作り、きんにく・しわ・ほねを 高さに 足して、左上の 光と かげを 計算する。
// 1しゅるいずつ 部品を 書くと 400行ずつ ふえ、光の むきも そろわなく なる ので、恐竜の 新しい 絵は これを 使う。
// 使いかた: const skin = relief('なまえ', りんかくの 点, { skin: (x, y, r) => [赤, 緑, 青], bumps, lines, laps, … }); skin(ctx); ink(ctx, skin.P, …)
// 計算は なまえごとに 1回だけ（おぼえて おく）。だから なまえは ほかの 絵と かさならない ように する
import { PI, bbox, resample, seeded, lgrad } from './draw.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// a → b で 0 → 1 に なめらかに かわる
export const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// 色を まぜて to に 書く（うろこ 1まいごとに 新しい 配列を 作ると、ごみ集めで はじめの 1回が おそく なる）
export function mix(a, b, t, to) {
  for (let i = 0; i < 3; i++) to[i] = a[i] + (b[i] - a[i]) * t;
  return to;
}
export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
// 折れ線の 表 [[x, y], …]（x の じゅん）から x の ところの 値
export function look(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [p, q] = [table[i - 1], table[i]];
    if (x <= q[0]) return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0] || 1);
  }
  return table[table.length - 1][1];
}
// ばらばらだけど なめらかな 数（0〜1）。何万回も よぶ ので、数の 表を 1回だけ 作って くりかえし 使う
const GRAIN = (() => { const r = seeded(91); return Float32Array.from({ length: 4096 }, () => r()); })();
export function noise(x, y) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  let u = x - i;
  let v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const a = (j & 63) * 64;
  const b = ((j + 1) & 63) * 64;
  const p = i & 63;
  const q = (i + 1) & 63;
  return (GRAIN[a + p] * (1 - u) + GRAIN[a + q] * u) * (1 - v) + (GRAIN[b + p] * (1 - u) + GRAIN[b + q] * u) * v;
}
// 点の 列を まわして 大きさを かえて おく（あたまを べつの ものさしで 組んで、からだの 場所へ）。deg は ＋で 左の 先が 上がる
export const place = (pts, [ox, oy], [tx, ty], s, deg) => {
  const [c, d] = [Math.cos((deg * PI) / 180) * s, Math.sin((deg * PI) / 180) * s];
  return pts.map((p) => [tx + (p[0] - ox) * c - (p[1] - oy) * d, ty + (p[0] - ox) * d + (p[1] - oy) * c, ...p.slice(2)]);
};
// draw.js の trace と 同じ 曲線を こまかい 点の 列に（高さの 計算と ふちの 線が、ぬりの 形と ぴったり 合う ように）
export function dense(pts, closed = true, per = 6) {
  const n = pts.length;
  const tan = pts.map((p, i) => {
    if (p[2]) return [0, 0];
    const [a, b] = closed ? [pts[(i + n - 1) % n], pts[(i + 1) % n]] : [pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]];
    return [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6];
  });
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p, q, s, e] = [pts[i], pts[(i + 1) % n], tan[i], tan[(i + 1) % n]];
    const m = Math.max(1, Math.min(per, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.9)));
    for (let k = 0; k < m; k++) {
      const [t, u] = [k / m, 1 - k / m];
      const f = (j) => u * u * u * p[j] + 3 * u * u * t * (p[j] + s[j]) + 3 * u * t * t * (q[j] - e[j]) + t * t * t * q[j];
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1].slice(0, 2));
  return out;
}
export const poly = (ctx, pts) => { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };
// よこ 1れつ（y0 から dy ずつ n れつ）ごとに、りんかくと まじわる x を 左から ならべる。2つずつ くみに すると 内がわの 区間
function spans(P, y0, dy, n) {
  const rows = Array.from({ length: n }, () => []);
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[i][1] < P[j][1] ? [P[i], P[j]] : [P[j], P[i]];
    const last = Math.min(n - 1, Math.ceil((b[1] - y0) / dy) - 1);
    for (let r = Math.max(0, Math.ceil((a[1] - y0) / dy)); r <= last; r++) rows[r].push(a[0] + ((y0 + r * dy - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
  }
  for (const xs of rows) xs.sort((a, b) => a - b);
  return rows;
}
// 点が りんかくの 中か を すぐ こたえる 表
function insider(P, g = 0.25) {
  const [x0, y0, x1, y1] = bbox(P);
  const nx = Math.ceil((x1 - x0) / g) + 2;
  const ny = Math.ceil((y1 - y0) / g) + 2;
  const map = new Uint8Array(nx * ny);
  spans(P, y0 + g / 2, g, ny).forEach((xs, j) => {
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const [a, b] = [Math.ceil((xs[k] - x0) / g), Math.floor((xs[k + 1] - x0) / g)];
      if (b > a) map.fill(1, j * nx + a, j * nx + b);
    }
  });
  return (x, y) => x > x0 && y > y0 && x < x1 && y < y1 && map[Math.floor((y - y0) / g) * nx + Math.floor((x - x0) / g)] === 1;
}
// 折れ線までの きょり（＋は すすむ むきの 右がわ）を 返し、線の どのあたりか（0〜1）を along に おく
let along = 0;
function toLine(P, x, y) {
  let best = Infinity;
  let sgn = 1;
  for (let i = 0; i < P.length - 1; i++) {
    const ax = P[i][0];
    const ay = P[i][1];
    const ex = P[i + 1][0] - ax;
    const ey = P[i + 1][1] - ay;
    const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1));
    const dx = x - ax - ex * t;
    const dy = y - ay - ey * t;
    const d = dx * dx + dy * dy;
    if (d < best) {
      best = d;
      sgn = ex * dy - ey * dx >= 0 ? 1 : -1;
      along = (i + t) / (P.length - 1);
    }
  }
  return Math.sqrt(best) * sgn;
}
// うすい まくを ふくらませた 高さ（ポアソンの 式）。あらい ますで といてから こまかい ますへ うつす（はじめから こまかいと 何倍も かかる）
function inflate(P, x0, y0, g, nx, ny) {
  const G = g * 2;
  const [mx, my] = [Math.ceil(nx / 2) + 2, Math.ceil(ny / 2) + 2];
  const u = new Float32Array(mx * my);
  const rows = [];
  spans(P, y0, G, my).forEach((xs, j) => {
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const [a, b] = [Math.ceil((xs[k] - x0) / G), Math.floor((xs[k + 1] - x0) / G)];
      if (b >= a && j) rows.push([j, a, b]);
    }
  });
  const src = 2 * G * G;
  for (let it = 0; it < 56; it++) {
    for (const [j, a, b] of rows) {
      for (let q = j * mx + a; q <= j * mx + b; q++) u[q] += 1.84 * ((u[q - 1] + u[q + 1] + u[q - mx] + u[q + mx] + src) / 4 - u[q]);
    }
  }
  return (i, j) => {
    const [a, b] = [(i & 1) / 2, (j & 1) / 2];
    const q = (j >> 1) * mx + (i >> 1);
    return Math.sqrt(Math.max(0, (u[q] * (1 - a) + u[q + 1] * a) * (1 - b) + (u[q + mx] * (1 - a) + u[q + mx + 1] * a) * b));
  };
}

// 光の 地図。りんかくを ふくらませた 高さに
// bumps = [x, y, よこ, たて, かたむき(度), 高さ]（きんにく・ほね。− で くぼみ）、
// lines = [点の 列, はば, 高さ]（−は しわ・みぞ、＋は すじ）、
// laps = [点の 列, 高さ, うしろの はば]（すすむ むきの 右がわが 手前に かさなる だん）、
// rough = (x, y) → こまかい でこぼこ を 足し（plump = いちばん 高い ところ。大きな どうは まんなかが たいらで ふちだけ まわりこむ）、左上の 光で 明るさを 出す。
// かげ: その 点から 光の ほうへ たどって、もっと 高い ところが あれば くらく する
const LIGHT = [-0.5, -0.74, 0.46];
function lightMap(P, { g = 0.7, bumps = [], lines = [], laps = [], plump = 12, rough = null, deep = 1.15, cast = 1 }) {
  const [bx0, by0, bx1, by1] = bbox(P);
  const [x0, y0] = [bx0 - 3 * g, by0 - 3 * g];
  const nx = Math.ceil((bx1 - x0) / g) + 4;
  const ny = Math.ceil((by1 - y0) / g) + 4;
  const room = new Uint8Array(nx * ny);
  const rows = [];
  spans(P, y0, g, ny).forEach((xs, j) => {
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const [a, b] = [Math.ceil((xs[k] - x0) / g), Math.floor((xs[k + 1] - x0) / g)];
      if (b >= a) { rows.push([j, a, b]); room.fill(1, j * nx + a, j * nx + b + 1); }
    }
  });
  const h = new Float32Array(nx * ny);
  const ao = new Float32Array(nx * ny);
  const up = inflate(P, x0, y0, g, nx, ny);
  for (const [j, a, b] of rows) for (let i = a; i <= b; i++) h[j * nx + i] = plump * Math.tanh(up(i, j) / plump) + (rough ? rough(x0 + i * g, y0 + j * g) : 0);
  const area = (ax0, ay0, ax1, ay1, fn) => {
    const [i0, i1] = [Math.max(0, Math.floor((ax0 - x0) / g)), Math.min(nx - 1, Math.ceil((ax1 - x0) / g))];
    for (let j = Math.max(0, Math.floor((ay0 - y0) / g)); j <= Math.min(ny - 1, Math.ceil((ay1 - y0) / g)); j++) {
      for (let i = i0; i <= i1; i++) if (room[j * nx + i]) fn(j * nx + i, x0 + i * g, y0 + j * g);
    }
  };
  for (const [cx, cy, rx, ry, deg, amp] of bumps) {
    const [c, s] = [Math.cos((deg * PI) / 180), Math.sin((deg * PI) / 180)];
    const r = Math.max(rx, ry);
    area(cx - r, cy - r, cx + r, cy + r, (q, x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const d = ((dx * c + dy * s) / rx) ** 2 + ((dy * c - dx * s) / ry) ** 2;
      if (d < 1) { h[q] += amp * (1 - d) ** 2; if (amp < 0) ao[q] += -amp * (1 - d) ** 2 * 0.14; }
    });
  }
  for (const [pts, w, amp] of lines) {
    const L = dense(pts, false, 3);
    const [a, b, c, d] = bbox(L);
    area(a - w * 2, b - w * 2, c + w * 2, d + w * 2, (q, x, y) => {
      const t = toLine(L, x, y);
      const at = along;
      const f = Math.exp(-((t / w) ** 2)) * Math.min(1, 0.2 + 3 * Math.min(at, 1 - at)); // 両はしは きえる
      h[q] += amp * f;
      if (amp < 0) ao[q] += -amp * f * 0.34;
    });
  }
  for (const [pts, amp, wide] of laps) {
    const L = dense(pts, false, 3);
    const [a, b, c, d] = bbox(L);
    const m = Math.max(wide, 5) * 1.8;
    area(a - m, b - m, c + m, d + m, (q, x, y) => {
      const t = toLine(L, x, y);
      const at = along;
      const f = ramp(Math.min(at, 1 - at), 0, 0.24);
      h[q] += amp * f * ramp(t, -0.8, 0.9) * Math.exp(-Math.max(0, t) / wide);
      if (t < 0.6) ao[q] += amp * f * 0.11 * Math.exp(-Math.abs(t - 0.3) / 2.4);
    });
  }
  const f = new Float32Array(nx * ny);
  const wet = new Float32Array(nx * ny);
  const flatLen = Math.hypot(LIGHT[0], LIGHT[1]);
  const march = [1.2, 2.2, 3.4, 5, 7, 9.6, 12.8].map((d) => [Math.round((LIGHT[0] / flatLen) * (d / g)) + Math.round((LIGHT[1] / flatLen) * (d / g)) * nx, d]);
  for (const [j, a, b] of rows) {
    for (let i = a; i <= b; i++) {
      const q = j * nx + i;
      const gx = ((h[q + 1] - h[q - 1]) / (2 * g)) * deep;
      const gy = ((h[q + nx] - h[q - nx]) / (2 * g)) * deep;
      const len = Math.sqrt(gx * gx + gy * gy + 1);
      const key = (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / len;
      let hide = 0;
      for (const [o, d] of march) {
        const z = h[q + o];
        if (z > 0) hide = Math.max(hide, (z - h[q] - d * 0.5) / (0.7 + d * 0.16));
      }
      const open = 1 - clamp(hide) * 0.72 * cast;
      const bounce = clamp((-gy * 0.8 + 0.12) / len) * 0.2; // じめんの 照りかえし
      f[q] = (0.2 + 1.26 * Math.max(0, key * 0.9 + 0.1) * open + bounce) * (1 - Math.min(0.62, ao[q]));
      wet[q] = Math.max(0, (gx * 0.32 + gy * 0.46 + 0.83) / len) ** 22 * open;
    }
  }
  // ふちの 外は 0 の ままだと ふちの うろこが 黒く なる ので、となりの 明るさを うつす
  for (const [j, a, b] of rows) for (const [q, e] of [[j * nx + a - 1, j * nx + a], [j * nx + b + 1, j * nx + b]]) if (!f[q]) f[q] = f[e];
  for (const [j, a, b] of rows) for (let q = j * nx + a - 1; q <= j * nx + b + 1; q++) { if (!f[q - nx]) f[q - nx] = f[q]; if (!f[q + nx]) f[q + nx] = f[q]; }
  return (m, x, y) => {
    const map = m ? wet : f;
    const fx = clamp((x - x0) / g, 0, nx - 1.01);
    const fy = clamp((y - y0) / g, 0, ny - 1.01);
    const a = fx - Math.floor(fx);
    const b = fy - Math.floor(fy);
    const q = Math.floor(fy) * nx + Math.floor(fx);
    return (map[q] * (1 - a) + map[q + 1] * a) * (1 - b) + (map[q + nx] * (1 - a) + map[q + nx + 1] * a) * b;
  };
}

// 光を あてた うろこの はだ。outline = りんかくの 点、o.skin(x, y, r) = その 場所の はだの 色 [r, g, b]（r = その うろこの ばらつき 0〜1）。
// o.cell = うろこの 大きさ、o.fine = [[x, y, 半径, 大きさ], …]（顔など こまかく する ところ）、o.dark = [[x, y, rx, ry, かたむき, こさ], …]（ほかの ものが おとす かげ）、
// o.fade = [x, y, 半径]（つけね。ここへ むかって すきとおる）、o.lit = 光の つよさ、o.wet = つや。返り値は 描く しごと
const SUN = [255, 240, 206];
const DONE = new Map();
export function relief(key, outline, o) {
  if (DONE.has(key)) return DONE.get(key);
  const P = dense(outline);
  const lightAt = lightMap(P, o);
  const within = insider(P);
  const rnd = seeded(o.seed ?? 7);
  // うろこの 場所（1まい 8つの 数）と 色の 番号。1まいずつ 配列を 作ると ごみ集めで はじめの 1回が おそく なる ので、大きな 列に ならべて おく
  let box = new Float32Array(1 << 15);
  let tint = new Uint32Array(1 << 12);
  let count = 0;
  const v8 = new Float64Array(8);
  const { cell = 0.9, fine = [], dark = [], lit = 1, wet = 0.1, shade = [34, 24, 24], grain = 0.06, fade = null } = o;
  const [x0, y0, x1, y1] = bbox(P);
  const shadows = dark.map(([cx, cy, rx, ry, deg, a]) => ({ cx, cy, a, u: Math.cos((deg * PI) / 180) / rx, v: Math.sin((deg * PI) / 180) / rx, p: -Math.sin((deg * PI) / 180) / ry, q: Math.cos((deg * PI) / 180) / ry }));
  const put = (x, y, s) => {
    if (!within(x, y)) return;
    const t = s * (0.74 + rnd() * 0.12);
    v8[0] = x - t * 1.15; v8[2] = v8[6] = x; v8[4] = x + t * 1.15;
    v8[1] = v8[5] = y; v8[3] = y - t * 1.3; v8[7] = y + t * 1.3;
    // ふちの うろこは 先を 内がわへ ちぢめて おく（描く ときに 切りぬくと、うろこの 数だけ おそく なる）
    for (let i = 0; i < 8; i += 2) {
      for (let n = 0; n < 5 && !within(v8[i], v8[i + 1]); n++) {
        v8[i] += (x - v8[i]) * 0.35;
        v8[i + 1] += (y - v8[i + 1]) * 0.35;
      }
    }
    let f = lightAt(0, x, y) * lit;
    for (const c of shadows) {
      const m = (x - c.cx) * c.u + (y - c.cy) * c.v;
      const n = (x - c.cx) * c.p + (y - c.cy) * c.q;
      const d = m * m + n * n;
      if (d < 1) f *= 1 - c.a * (1 - d) ** 1.5;
    }
    f = Math.min(f, 1.22);
    const r = rnd();
    f *= 1 + (rnd() - 0.5) * grain * 2;
    const shine = wet * lightAt(1, x, y) * 255;
    const alpha = fade ? ramp(Math.hypot(x - fade[0], y - fade[1]), fade[2] * 0.35, fade[2]) : 1;
    if (alpha < 0.04) return;
    const base = o.skin(x, y, r);
    let q = Math.min(10, Math.ceil(alpha * 10));
    for (let j = 0; j < 3; j++) {
      // くらい ところは むらさきがかった こげ茶へ、明るい ところは あたたかく（黒と 白を まぜる だけだと よごれて 見える）
      const v = f < 1 ? shade[j] * 0.6 * (1 - f) + base[j] * f * (1 - (1 - f) * j * 0.13) : base[j] * (1 + (f - 1) * 0.8) + (SUN[j] - base[j]) * (f - 1) * 0.24;
      q = q * 64 + Math.min(31, Math.round(clamp(v + shine * (1 - j * 0.2), 0, 255) / 8));
    }
    if (count === tint.length) {
      const [b, c] = [box, tint];
      (box = new Float32Array(b.length * 2)).set(b);
      (tint = new Uint32Array(c.length * 2)).set(c);
    }
    box.set(v8, count * 8);
    tint[count++] = q;
  };
  const lay = (s, use) => {
    const dy = s * 0.84;
    const cross = spans(P, y0 - s, dy, Math.ceil((y1 - y0 + 2 * s) / dy));
    for (let r = 0; r < cross.length; r++) {
      const xs = cross[r];
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let i = Math.floor((xs[k] - x0) / s) - 1; x0 + i * s < xs[k + 1] + s; i++) {
          const x = x0 + (i + (r % 2) / 2 + (rnd() - 0.5) * 0.44) * s;
          const y = y0 - s + r * dy + (rnd() - 0.5) * 0.46 * s;
          if (use(x, y)) put(x, y, s);
        }
      }
    }
  };
  const inFine = (x, y) => fine.find(([fx, fy, r]) => (x - fx) ** 2 + (y - fy) ** 2 < r * r);
  lay(cell, (x, y) => !fine.length || !inFine(x, y));
  for (const f of fine) lay(f[3], (x, y) => inFine(x, y) === f);
  // 同じ 色の うろこを あつめる（色の 番号 → うろこの 番号の 列）
  const bins = new Map();
  for (let i = 0; i < count; i++) {
    const list = bins.get(tint[i]);
    if (list) list.push(i);
    else bins.set(tint[i], [i]);
  }
  const paint = [...bins].map(([q, list]) => {
    const [r, g, b] = [4096, 64, 1].map((d) => (Math.floor(q / d) % 64) * 8);
    return [`rgba(${r},${g},${b},${Math.floor(q / 262144) / 10})`, list];
  });
  const work = (ctx) => {
    ctx.beginPath();
    poly(ctx, P);
    // うろこの すきまから 白い 紙が 見えない ように 下ぬり。つけねを とかす ものは そこへ むかって すきとおる 下ぬりに する
    const bed = o.under ?? '#5a4a34';
    ctx.fillStyle = fade ? lgrad(ctx, ...o.bed, [`${bed}00`, bed]) : bed;
    ctx.fill();
    for (const [c, list] of paint) {
      ctx.beginPath();
      for (const n of list) {
        const i = n * 8;
        ctx.moveTo(box[i], box[i + 1]);
        ctx.lineTo(box[i + 2], box[i + 3]);
        ctx.lineTo(box[i + 4], box[i + 5]);
        ctx.lineTo(box[i + 6], box[i + 7]); // ぬる だけ なので とじない（何千まいも あるので、よぶ 数を へらす）
      }
      ctx.fillStyle = c;
      ctx.fill();
    }
  };
  work.P = P;
  DONE.set(key, work);
  return work;
}

// ふちの 線: 光の 当たる 左上は 細く、かげの 右下は 太く（どこも 同じ 太さだと シールに 見える）。gap = [x, y, 半径] の ところでは 細く なって きえる（つけね）
export function ink(ctx, P, color, w0, w1, gap = null) {
  const n = P.length;
  let turn = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) turn += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  const sg = Math.sign(turn) || 1;
  const [a, b] = [[], []];
  for (let i = 0; i < n; i++) {
    const [p, q] = [P[(i + n - 1) % n], P[(i + 1) % n]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [ux, uy] = [((q[1] - p[1]) / l) * sg, (-(q[0] - p[0]) / l) * sg]; // 外むき
    let w = w0 + (w1 - w0) * ramp(ux * 0.45 + uy * 0.8, -0.5, 0.8);
    if (gap) w *= ramp(Math.hypot(P[i][0] - gap[0], P[i][1] - gap[1]), gap[2] * 0.55, gap[2]);
    a.push([P[i][0] + ux * w * 0.5, P[i][1] + uy * w * 0.5]);
    b.push([P[i][0] - ux * w * 0.5, P[i][1] - uy * w * 0.5]);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  const on = a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) > 0.03);
  for (let i = 0; i < n;) {
    let e = i;
    while (e < n && e - i < 40 && (on[e % n] || on[(e + 1) % n])) e++;
    if (e === i) { i++; continue; }
    const at = Array.from({ length: e - i + 1 }, (_, k) => (i + k) % n);
    poly(ctx, at.map((k) => a[k]).concat(at.reverse().map((k) => b[k])));
    i = e;
  }
  ctx.fill();
}
// 両はしが 細く きえる 線（しわ・口の 線）
export function taper(ctx, pts, color, w, tail = 0.15) {
  const L = dense(pts, false, 5);
  const n = L.length;
  const [a, b] = [[], []];
  for (let i = 0; i < n; i++) {
    const [p, q] = [L[Math.max(0, i - 1)], L[Math.min(n - 1, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const t = i / (n - 1);
    const z = (w / 2) * Math.min(1, tail + 3.2 * Math.min(t, 1 - t));
    a.push([L[i][0] - ((q[1] - p[1]) / l) * z, L[i][1] + ((q[0] - p[0]) / l) * z]);
    b.push([L[i][0] + ((q[1] - p[1]) / l) * z, L[i][1] - ((q[0] - p[0]) / l) * z]);
  }
  ctx.beginPath();
  poly(ctx, a.concat(b.reverse()));
  ctx.fillStyle = color;
  ctx.fill();
}
// 芯の 線に そって 細く なる 角ばった もの（は・つめ）。fat = どこまで 太い まま か（は は バナナの ように 中ほどまで 太い）
export function spike(ctx, pts, w, tone, { edge = 'rgba(24,18,12,0.85)', ew = 0.28, fat = 1.6, glow = 0.42 } = {}) {
  const N = 13;
  const c = resample(pts, N);
  const [a, b] = [[], []];
  c.forEach((p, i) => {
    const [q, r] = [c[Math.max(0, i - 1)], c[Math.min(N - 1, i + 1)]];
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
    const z = (w / 2) * (1 - (i / (N - 1)) ** fat);
    a.push([p[0] - ((r[1] - q[1]) / l) * z, p[1] + ((r[0] - q[0]) / l) * z]);
    b.push([p[0] + ((r[1] - q[1]) / l) * z, p[1] - ((r[0] - q[0]) / l) * z]);
  });
  ctx.beginPath();
  poly(ctx, a.concat(b.slice().reverse()));
  ctx.fillStyle = lgrad(ctx, ...c[0], ...c[N - 1], tone);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = ew;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // 右下の がわに かげ、左上に ほそい 光（ひらたい 三角に 見せない）
  const [lo, hi] = a[3][0] + a[3][1] > b[3][0] + b[3][1] ? [a, b] : [b, a];
  const inn = (s, k) => s.slice(0, N - 1).map((p, i) => [p[0] * k + c[i][0] * (1 - k), p[1] * k + c[i][1] * (1 - k)]);
  ctx.beginPath();
  poly(ctx, [...inn(lo, 0.96), c[N - 1], ...inn(lo, 0.1).reverse()]);
  ctx.fillStyle = 'rgba(48,30,14,0.26)';
  ctx.fill();
  taper(ctx, inn(hi, 0.5).slice(1, 10), `rgba(255,252,240,${glow})`, w * 0.17);
}
