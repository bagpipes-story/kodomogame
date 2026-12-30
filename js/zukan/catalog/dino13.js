// catalog/dino13.js — きょうりゅうの ずかん画（v0.59.0）: ティラノサウルスを はじめから 描きなおした。
// まえの 絵は 数は 合って いたが、はの 長さが そろい、顔が おだやかで、足が まるく、プラスチックの おもちゃに 見えた。かえた ところ:
// - 「かりの すがた」: からだを ひくく 水平に して あたまを 前へ つき出し、口を 大きく あけ、大またで ふみこむ
// - 光は 高さの 地図から 計算し、出っぱりが うしろに おとす かげも 地図の 上を 光の ほうへ たどって 出す（まゆの 下・あごの 下・ももの うしろが くらく なり、おもさが 出る）
// - しわ・すじ・こまかい でこぼこも 高さに 足す。色だけで 描いた しわは はだの 上に うかんで 見えた
// - もようの さかいは うろこ 1まいずつの ばらつきで くずす（なめらかな さかいは はりつけた 紙に 見えた）
// 計算は 1回だけ（おぼえて おく）。つぎからは 同じ 色の うろこを まとめて ぬる だけ

import { PI, ell, shape, lgrad, seeded, bbox, resample, blob, chain } from '../draw.js';
import { groundShadow } from './dino.js';

// ====================== 部品（この ファイルだけ） ======================

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// a → b で 0 → 1 に なめらかに かわる
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// 色を まぜて to に 書く（うろこ 1まいごとに 新しい 配列を 作ると、ごみ集めで はじめの 1回が おそく なる）
function mix(a, b, t, to) {
  for (let i = 0; i < 3; i++) to[i] = a[i] + (b[i] - a[i]) * t;
  return to;
}
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
// 折れ線の 表 [[x, y], …]（x の じゅん）から x の ところの 値
function look(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [p, q] = [table[i - 1], table[i]];
    if (x <= q[0]) return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0] || 1);
  }
  return table[table.length - 1][1];
}
// ばらばらだけど なめらかな 数（0〜1）。何万回も よぶ ので、数の 表を 1回だけ 作って くりかえし 使う
const GRAIN = (() => { const r = seeded(91); return Float32Array.from({ length: 4096 }, () => r()); })();
function noise(x, y) {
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
const place = (pts, [ox, oy], [tx, ty], s, deg) => {
  const [c, d] = [Math.cos((deg * PI) / 180) * s, Math.sin((deg * PI) / 180) * s];
  return pts.map((p) => [tx + (p[0] - ox) * c - (p[1] - oy) * d, ty + (p[0] - ox) * d + (p[1] - oy) * c, ...p.slice(2)]);
};
// draw.js の trace と 同じ 曲線を こまかい 点の 列に（高さの 計算と ふちの 線が、ぬりの 形と ぴったり 合う ように）
function dense(pts, closed = true, per = 6) {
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
const poly = (ctx, pts) => { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };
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
function relief(key, outline, o) {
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
function ink(ctx, P, color, w0, w1, gap = null) {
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
function taper(ctx, pts, color, w, tail = 0.15) {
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
function spike(ctx, pts, w, tone, { edge = 'rgba(24,18,12,0.85)', ew = 0.28, fat = 1.6, glow = 0.42 } = {}) {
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

// ====================== ティラノサウルス ======================
// 資料の 数字（組み立てた 骨格 2体）: 全長 12.3m・あたま 1.4m・ももの ほね 1.32m・すね 1.15m・足の こう 0.67m・うで（手まで）1.0m・どうの 深さ 2m。
// 1m ≒ 20 で 組む: もも 28・すね 25・こう 16・うで 21（つめまで）・どう 41。あたまは 見る 人の ほうへ すこし むけて 手前に ある ので 1.35倍の 38。
// うでは「とても ちいさな うで」が 見わける しるし なので、手前に あっても 大きく しない。小さくても 見える ように、むねの 線より 前に 手を 出して 白い 地に おく。
// しっぽは 6m あるが、おくへ ながれて 先が 上がる 形に して おさめた（まよこに のばすと からだが 小さく なる）。
// 手前の 足は ふみこんだ ところ、むこうの 足は うしろへ けって つまさきで 立つ。つまさき から つまさき まで 4m（大またの かり）。
// むこうの 足も ゆびは 3本 べつべつに 見せ、大きさは 手前の 9わり（まるめると クマの 足に 見えた）
const REX = (() => {
  const hd = (pts) => place(pts, [34, 3], [-57.4, -21.6], 0.96, 8);
  const jaw = (pts) => hd(place(pts, [34, 3], [34, 3], 1, -38));
  // あたま（40 の 長さで 組む）: はなさきは 切りたち、はなの 上は でこぼこの ほねの すじ、目の 前と うしろに つのの ような こぶ、うしろは はばの ひろい 箱
  const upper = [[1, 0.8], [-0.2, -2.6], [-0.2, -6.4], [1.4, -9.6], [4.4, -11.6], [7, -11.9], [8.6, -12.9], [10.6, -12.7], [11.8, -13.6], [13.6, -13.7], [15.2, -14.9], [17.6, -14.4], [20.2, -15.2], [21.6, -16.1], [23.4, -16.9], [25.4, -17], [27.4, -16.8], [29.4, -17.4], [31.6, -17.8], [33.6, -17.5], [35.6, -16.9], [38, -16.6]];
  const lip = [[30.4, 4.4], [27, 1.6], [22.6, 1.5], [18, 2.9], [13.6, 4], [9.4, 3.6], [5.6, 2], [2.8, 1.4]]; // 口の はし → はなさき
  const chin = [[33, 14.2], [30, 14.8], [27, 14.2], [23, 12.4], [18, 11.3], [12, 10.6], [7.4, 10.8], [4.2, 10.4], [2.2, 8.4], [1.6, 5.4], [2.8, 3.4]];
  const gum = [[7, 3.8], [12, 5], [18, 5.2], [24, 4.4], [28.4, 4.6]];
  const outline = [
    ...hd(upper),
    [-46, -37.7], [-40, -35.5], [-33, -34.4], [-26, -34.3], [-17, -34.8], [-8, -35.2], [3, -36], [14, -36], [25, -33.8], [37, -30], [50, -26.6], [63, -25], [75, -26], [86, -29.8], [95.4, -36], [104, -45.4, 1],
    [98.6, -34.4], [90, -25.4], [79, -18.4], [67, -13.4], [56, -9.6], [46.6, -5.6], [39, -0.4],
    [32.4, 4.6], [25.4, 8.8], [18.6, 11.8], [14.2, 14.4], [12.4, 17.6], [9.6, 21.2], [7.4, 24.2], [7.6, 27.2], [6, 30], [2.4, 33.4], [-0.4, 36.8], [-1.8, 40.4], [-2.4, 43.8], [-5, 45.4],
    [-10, 45], [-15.4, 45.7], [-20.4, 45], [-24.6, 45.8], [-27.6, 44.4], [-26.8, 42.2], [-23.2, 41], [-19.8, 40.6], [-15.6, 38], [-11.4, 34.6], [-7.6, 31], [-5.4, 27.4], [-5.2, 24], [-9, 19.6], [-15, 15.4], [-19.8, 11.2], [-20.8, 7.4],
    [-24.4, 8.8], [-30, 8.6], [-35.6, 5.8], [-40.4, 0.8], [-44.2, -4], [-47.8, -8],
    ...jaw(chin), ...jaw(gum), ...hd(lip),
  ];
  const nearArm = blob([...chain([[-36.9, 0.6, 3.1], [-35, 7, 2.2]], 1.4), ...chain([[-35.1, 7.1, 2.1], [-40.2, 10.2, 1.4]], 1),
    ...chain([[-40.2, 10.2, 1.35], [-42.8, 11, 1.05], [-44.4, 12.4, 0.9]], 0.5), ...chain([[-40.2, 10.5, 1.3], [-41, 12.8, 0.98], [-41.3, 14.4, 0.82]], 0.5)], { step: 0.5 });
  const farArm = blob([...chain([[-43.6, -4.4, 2.8], [-45.8, 0.6, 1.9], [-49.8, 1.8, 1.3]], 1),
    ...chain([[-49.8, 1.8, 1.2], [-52.2, 2.4, 0.95], [-53.7, 3.5, 0.8]], 0.5), ...chain([[-49.8, 2, 1.15], [-50.8, 4, 0.88], [-51.2, 5.4, 0.75]], 0.5)], { step: 0.5 });
  const farLeg = blob([...chain([[20, -6, 14], [23, 10, 9.4], [32, 18.6, 6.4], [42.4, 24.6, 3.8], [46.4, 31.6, 3.2], [50, 39, 3]], 2.4),
    ...chain([[50, 39.6, 2.9], [46, 40.8, 2.3], [41, 41.6, 1.9], [35.8, 42.6, 2.1], [31.4, 43.2, 1.6]], 0.9)], { step: 0.8 });
  const farToe2 = blob(chain([[47.4, 37.6, 2.4], [42.6, 38, 1.7], [39, 39, 1.9], [35.6, 39.6, 1.35]], 0.8), { step: 0.6 });
  const farToe4 = blob(chain([[49.6, 40.4, 2.5], [48, 43, 2.1], [45.4, 44.4, 2.2], [42.6, 45.2, 1.6], [40.2, 45.7, 1.5]], 0.8), { step: 0.6 });
  const toe2 = blob(chain([[-9, 36, 2.6], [-14.4, 36.4, 2], [-18, 37.8, 2.2], [-21.6, 38.6, 1.6]], 0.9), { step: 0.6 });
  const toe4 = blob(chain([[-5, 39.6, 2.9], [-6.6, 43.2, 2.4], [-9.6, 45, 2.6], [-13, 46.2, 1.9], [-15.8, 46.9, 1.9]], 0.9), { step: 0.6 });
  return { hd, jaw, outline, nearArm, farArm, farLeg, farToe2, farToe4, toe2, toe4 };
})();
const TOP = [[-91, -33], [-69, -40], [-52, -41], [-37, -38.4], [-18, -35], [14, -36], [37, -30], [63, -25], [86, -29.8], [104, -45]];
const LOW = [[-91, -11], [-63, -7], [-52, -9], [-42, 1], [-30, 7], [0, 12], [39, 0], [56, -9.6], [79, -18.4], [98, -34], [104, -44]];
const [DARK, MID, WARM, PALE, BAND, THIGH, SHANK] = ['#37291c', '#71543a', '#b0885a', '#d6c49c', '#1f1712', '#b38a5c', '#5f4a34'].map(hex);
const [TINT, LEG] = [[0, 0, 0], [0, 0, 0]];
function rexSkin(x, y, r) {
  const top = look(TOP, x);
  const v = (y - top) / Math.max(5, look(LOW, x) - top);
  const n = noise(x / 6 + 9, y / 5);
  const face = 1 - ramp(x, -62, -49); // 顔は もようを うすく 明るめに（目と 口が おびに まぎれない ように）
  const w = v + (n - 0.5) * 0.26 + (r - 0.5) * 0.06 + face * 0.13;
  const c = w < 0.3 ? mix(DARK, MID, clamp(w / 0.3), TINT) : w < 0.6 ? mix(MID, WARM, (w - 0.3) / 0.3, TINT) : mix(WARM, PALE, ramp(w, 0.6, 0.92), TINT);
  // 下あごの 上がわ（くちびるの きわ）と つけねは わきと 同じ 茶色に。ぜんぶ 白いと あごだけ べつの ものに 見える
  const jy = 3 + ((x + 57.4) * 0.5 + (y + 21.6) * 0.866) / 0.96;
  if (x < -48 && jy > 2.4) mix(c, WARM, 0.8 * (1 - ramp(jy + (n - 0.5) * 3, 6.4, 10)) * (1 - ramp(x, -58, -48)), c);
  // もも から 下は おなかの 色に しない（あしは わきと 同じ 色で、足さきへ こく）
  const leg = ramp(x, y > 8 ? -44 : -21, y > 8 ? -38 : -15) * (1 - ramp(x, 40, 52)) * ramp(y + n * 10, -8, 18);
  mix(c, mix(THIGH, SHANK, ramp(y + n * 8, 12, 40), LEG), leg * 0.94, c);
  // せなかから わきへ ながれる ふぞろいな おび。からだの まるみに そって 下ほど 前へ まがり、とちゅうで きれる
  const u = x + (y - top) * 0.3 + noise(x / 11, y / 9 + 20) * 12;
  const b = noise(u / 5.4 + 30, y / 26) + (noise(x / 2.2, y / 2.2) - 0.5) * 0.24 + (r - 0.5) * 0.1;
  const band = ramp(b, 0.5, 0.62) * (1 - ramp(v + (n - 0.5) * 0.5, 0.4, 0.86));
  return mix(c, BAND, band * (0.8 - 0.66 * face), c);
}
// こまかい でこぼこ: 大きな うねり ＋ うろこの つぶ。首と わきは たての しわが よる
const rexRough = (x, y) => (noise(x / 3.4, y / 2.8) - 0.5) * 0.55 + (noise(x / 2 + 7, y / 2) - 0.5) * 0.22;
// 歯: [あたまの ものさしでの 場所 x, 出て いる 長さ, はば, うしろへの たおれ]。長さも 間も ふぞろいに（ぬけた あとに はえかけの 短い 歯が まざる。そろえると くしに 見える）
const UPPER = [[3, 1.7, 1.2, 0.3], [4.7, 2.4, 1.4, 0.5], [6.7, 3.6, 1.8, 0.9], [9.2, 5.6, 2.3, 1.5], [11.6, 2.2, 1.7, 0.6], [13.8, 5.9, 2.5, 1.9], [16.6, 4.6, 2.2, 1.7], [18.7, 1.5, 1.5, 0.5], [20.8, 3.7, 1.9, 1.5], [23.2, 2.4, 1.6, 1.1], [25.2, 1.5, 1.3, 0.8], [26.9, 0.9, 1.1, 0.5]];
const LOWER = [[3.8, 1.9, 1.2, 0.3], [5.7, 3.3, 1.7, 0.7], [8.2, 4.7, 2.1, 1.1], [10.7, 2, 1.6, 0.5], [13, 4, 2, 1.2], [15.6, 3.1, 1.9, 1.1], [17.8, 1.3, 1.4, 0.4], [20, 2.4, 1.6, 1], [22.4, 1.5, 1.3, 0.7]];
const LIP = [[1.4, 1], [2.8, 1.4], [5.6, 2], [9.4, 3.6], [13.6, 4], [18, 2.9], [22.6, 1.5], [27, 1.6]];
const GUM = [[2.8, 3.4], [7, 3.8], [12, 5], [18, 5.2], [24, 4.4]];
function rexMouth(ctx) {
  const { hd, jaw } = REX;
  const IVORY = ['#6f4a2c', '#c9ac74', '#ecdfba', '#f7f0da'];
  const DIM = ['#4b3324', '#8a7350', '#a8946c'];
  const one = (put, y0, dir, tone, o) => ([x, l, w, back]) => {
    const y = look(y0, x) - dir * 1.4;
    spike(ctx, put([[x, y], [x - 0.1, y + dir * (l + 1.4) * 0.5], [x + back, y + dir * (l + 1.4)]]), w, tone, { edge: 'rgba(58,36,18,0.8)', ew: 0.22, fat: 2.3, glow: 0.7, ...o });
  };
  // 口の おく: ほおの まくと のど。まえの ふちは へこみ、そこから 先は むこうの 白が 見える
  shape(ctx, [...hd([[17, 1.6], [23, 0], [31, 1]]), ...jaw([[30, 6], [23, 6], [16.4, 6.4]]), ...hd([[21, 11.4], [20.2, 7]])], lgrad(ctx, ...hd([[17, 6]])[0], ...hd([[30, 7]])[0], ['#8c4238', '#5c2420', '#240d0c']), 'rgba(36,12,10,0.8)', 0.3);
  for (const t of [0, 0.4, 0.8]) taper(ctx, [hd([[20.6 + t * 6, 2]])[0], hd([[22.4 + t * 6, 8 - t * 2]])[0], jaw([[20 + t * 6, 5.6]])[0]], 'rgba(214,120,100,0.34)', 0.55);
  // むこうがわの はぐきと 歯（すこし ずれて くらい）
  shape(ctx, hd([[3.6, 0.4], [6, 2.9], [10, 4.4], [14, 4.8], [18.4, 3.8], [22, 2.4], [22, 0], [4, -1]]), '#54241f', null);
  [[4.6, 1.6, 1.2, 0.3], [7.8, 3, 1.6, 0.8], [11.4, 3.6, 1.8, 1.2], [15.2, 3.4, 1.7, 1.2], [18.4, 2.4, 1.5, 0.9]].forEach(one(hd, LIP, 1, DIM));
  shape(ctx, jaw([[4.4, 5], [5, 2.6], [9, 2.4], [14, 3.4], [20, 3.6], [25, 3], [25, 7], [8, 7]]), '#6d302a', 'rgba(50,18,14,0.7)', 0.25);
  [[4.8, 1.4, 1.1, 0.2], [7, 2.6, 1.5, 0.5], [9.8, 2.2, 1.5, 0.6], [12, 2.6, 1.5, 0.8]].forEach(one(jaw, GUM.map(([x, y]) => [x, y - 1.2]), -1, DIM));
  // した: 下あごの 中に ねて、中ほどが もり上がる
  shape(ctx, jaw([[6.6, 5], [7.4, 3], [10.4, 1.7], [15, 1.1], [20, 0.9], [25, 1.4], [27, 4], [24, 7], [9, 7]]), lgrad(ctx, ...jaw([[14, 1]])[0], ...jaw([[14, 6]])[0], ['#c98a7c', '#a2594f', '#5b2823']), 'rgba(70,28,22,0.75)', 0.28);
  taper(ctx, jaw([[8.4, 3.2], [12, 2.4], [18, 2], [23, 2.4]]), 'rgba(255,222,208,0.5)', 0.7);
  LOWER.forEach(one(jaw, GUM, -1, IVORY));
  UPPER.forEach(one(hd, LIP, 1, IVORY));
}
// 目: ほねの まゆの 下に おさまる。小さく、まゆは 前へ さがる（きびしい 顔に なる。大きい 目・まるい まゆは かわいく 見える）
function rexEye(ctx) {
  const at = (pts) => REX.hd(pts);
  shape(ctx, at([[24.8, -10.7], [26, -12.3], [28.2, -12.7], [29.6, -11.5], [28.4, -10], [26.4, -9.8]]), 'rgba(22,14,9,0.86)', null);
  const [[x, y]] = at([[27, -11.1]]);
  shape(ctx, ell(x, y, 1.2, 1.08, 18), lgrad(ctx, x - 1, y - 1, x + 1, y + 1, ['#8a4f12', '#e09a2c']), '#120b06', 0.22);
  shape(ctx, ell(x - 0.32, y, 0.48, 0.78, 14), '#0a0604', null);
  shape(ctx, ell(x - 0.6, y - 0.4, 0.2, 0.18, 8), 'rgba(255,255,255,0.95)', null);
  // まゆの ほねの ふち: まっすぐ 前へ さがって、ひとみの 上を かくす
  taper(ctx, at([[22.8, -9.6], [25.2, -11.3], [28, -12.2], [31, -12.4]]), '#160e08', 0.8);
  taper(ctx, at([[25, -9.4], [27, -9], [29.2, -10]]), 'rgba(206,172,124,0.4)', 0.36);
  taper(ctx, at([[24, -8.2], [26.8, -7.4], [30, -8.8]]), 'rgba(24,15,9,0.5)', 0.45);
  taper(ctx, at([[30.2, -11.4], [32, -10.6], [33, -8.8]]), 'rgba(24,15,9,0.5)', 0.45);
}
export const tyrannosaurus = {
  group: 'tyranno', level: 1, similar: ['giganotosaurus', 'allosaurus', 'yutyrannus'],
  box: [-92, -47, 106, 51],
  draw(ctx) {
    const { hd, jaw, outline, nearArm, farArm, farLeg, farToe2, farToe4, toe2, toe4 } = REX;
    const edge = '#20170f';
    const nail = ['#5d5040', '#2e261d', '#15110d'];
    groundShadow(ctx, -30, 58, 45.6);
    const leg = (x, y, r) => mix(THIGH, SHANK, ramp(y + r * 6, 6, 36), TINT);
    spike(ctx, [[36.2, 39.2], [32.6, 39.2], [29.5, 41.9]], 2.6, nail);
    const f2 = relief('rexFarToe2', farToe2, { g: 0.9, cell: 0.95, skin: leg, lit: 0.56, under: '#2c2218', seed: 12, rough: rexRough });
    f2(ctx);
    ink(ctx, f2.P, edge, 0.18, 0.45);
    spike(ctx, [[32.6, 42.8], [27.8, 42.3], [23.4, 45.7]], 3.3, nail);
    const far = relief('rexFarLeg', farLeg, { g: 1, cell: 1.25, skin: leg, lit: 0.64, under: '#2c2218', seed: 3, rough: rexRough, bumps: [[28, 14, 11, 6, 40, 2], [43, 24, 3.4, 3, 0, 0.8]], lines: [[[[38, 24], [43, 30], [47, 38]], 1, -0.7]], dark: [[18, 4, 22, 17, 0, 0.66]] });
    far(ctx);
    ink(ctx, far.P, edge, 0.18, 0.5);
    spike(ctx, [[41.2, 45.4], [37.4, 45], [34, 47.8]], 2.9, nail);
    const f4 = relief('rexFarToe4', farToe4, { g: 0.9, cell: 0.95, skin: leg, lit: 0.74, under: '#2c2218', seed: 13, rough: rexRough, fade: [50.4, 38.6, 4.8], bed: [50.4, 39.4, 48.6, 42.8] });
    f4(ctx);
    ink(ctx, f4.P, edge, 0.2, 0.5, [50.4, 38.6, 6.4]);
    for (const p of [[[-53.4, 3.2], [-55.2, 4], [-56, 6.2]], [[-51.1, 5.1], [-51.8, 6.7], [-51.5, 8.5]]]) spike(ctx, p, 1.55, nail);
    const fa = relief('rexFarArm', farArm, { cell: 0.7, skin: () => [112, 86, 58], lit: 0.72, seed: 4, rough: rexRough });
    fa(ctx);
    ink(ctx, fa.P, edge, 0.18, 0.42);
    // むこうがわの まゆの こぶ（あたまを すこし こちらへ むけて いる しるし）。ひくく、はだの 色で 描く（高くて こい 色だと 小さな 耳に 見えた）
    shape(ctx, hd([[17.4, -13], [20, -16], [22.4, -17.2], [25.4, -17.6], [28.4, -17.4], [30, -15]]), '#5b432e', edge, 0.2);
    rexMouth(ctx);
    spike(ctx, [[-20.8, 38], [-25, 38], [-28.6, 41.2]], 3.1, nail);
    const t2 = relief('rexToe2', toe2, { cell: 0.85, skin: leg, lit: 0.84, seed: 8, rough: rexRough });
    t2(ctx);
    ink(ctx, t2.P, edge, 0.2, 0.5);
    spike(ctx, [[-25.8, 43.4], [-31, 42.6], [-35.8, 46.2]], 4, nail);
    const at = ([p], ...r) => [...p, ...r];
    const H = (x, y) => hd([[x, y]]);
    const J = (x, y) => jaw([[x, y]]);
    const body = relief('rexBody', outline, {
      g: 0.76, cell: 1, skin: rexSkin, seed: 5, fine: [[-73.4, -23, 23, 0.66]], under: '#4d3c29', lit: 1.08, rough: rexRough,
      bumps: [
        [0, -5, 29, 15, -42, 8], [21, -1, 21, 8, -38, 3.4], [-13.6, 9, 7, 5, 50, 2.6], [22, -20, 19, 8, 10, 2.4], // もも・ひざ・こし
        [3, 15, 12, 5.6, 58, 2.8], [-4, 33, 8, 2.4, -42, 1], [0.6, 28, 4, 3.4, 0, 1], // ふくらはぎ・足の こう・かかと
        [-29, -13, 18, 7, -56, 3.6], [-39, -2, 9, 9, 0, 1.8], // かたの ほね・むね
        [-44, -33, 16, 6, 34, 3.4], [-48, -15.6, 12, 5, 50, 2.6], // くびの うしろの きんにく・のどの よこ
        [-18, -6, 13, 12, 0, 1.4], [58, -18, 32, 6, 4, 2.6], // おなか・しっぽの きんにく
        at(H(34, -5), 6, 11, 0, 3.6), at(J(28, 9.6), 8, 4.6, -24, 4), // あごを しめる きんにく・下あご
        at(H(17, -7), 5.4, 3.4, 0, -2.4), at(H(11, -1), 11, 4, 0, 1.5), at(H(30, -5), 4, 3, 40, 1.4), // 目の 前の くぼみ・上あご・ほおの ほね
        at(H(23.2, -14.8), 4, 2.6, -30, 2.8), at(H(30.6, -15.6), 4.6, 3, 0, 3), at(H(27.4, -11), 3.8, 2.6, 0, -2), // まゆの こぶ・目の くぼみ
        ...[[4.6, -10.4], [8.6, -11.8], [12, -12.6], [15.8, -13.4], [19.6, -13.8]].map(([x, y]) => at(H(x, y), 2, 1.3, 0, 1.1)), // はなの 上の ほねの すじ
      ],
      lines: [
        [[[30, -27], [27, -14], [18, 0], [8, 10]], 2, -1.8], [[[42, -14], [36, -5], [26, 5]], 1.8, -1.2], [[[-11, 13], [-4, 17], [-1, 25]], 1.3, -0.9], [[[-16, 36.6], [-9, 34], [-3, 29.6]], 0.9, -0.5],
        [[[-51.6, -35], [-46, -26], [-43.4, -13]], 1.4, -1.5], [[[-42, -39], [-36, -29], [-31, -22]], 1.6, -1],
        ...[-28, -23.6, -19].map((x, i) => [[[x + 4, -22 + i], [x + 2, -11], [x - 0.6, -3], [x, 4]], 1.4, -0.6]), // ろっこつ
        ...[[-37, 0.4], [-32, 2.8], [-27, 4], [-22.4, 4]].map(([x, y]) => [[[x - 2, y - 3.4], [x, y], [x + 0.6, y + 3]], 0.8, -0.45]), // おなかの ほね
        [[[42, -18], [56, -17.6], [72, -20.4], [88, -27.4]], 1.5, -1],
        [hd([[38.4, -14], [37.4, -7], [38.4, 0], [36, 6]]), 1.4, -1.2], // あたまの うしろの はし（くびとの さかい）
        [hd([[25.6, -8.4], [27, -4], [25.4, -0.4]]), 1, -0.8], [hd([[5, -3.6], [11, -4.4], [15, -3]]), 0.9, -0.6],
      ],
      laps: [[[[-18, 5.6], [-19, -3], [-15, -15], [-5, -27]], 8, 10], [hd([[33, -12], [29.6, -12.4], [26.4, -11.8], [23.4, -10], [21.4, -7.6]]), 2.4, 2.6]],
      dark: [[-52, -11, 9, 13, -40, 0.36], [-20.4, -4, 5, 15, 14, 0.4], [18, 14, 9, 9, 0, 0.3], [52, -9, 26, 7, -14, 0.22]],
    });
    body(ctx);
    ink(ctx, body.P, edge, 0.18, 0.52);
    // くちびるの 線・はなの あな・耳の あな
    taper(ctx, hd([[2.4, -0.8], [6, 0.2], [10, 1.8], [14, 2], [18.4, 0.8], [23, -0.6], [27.6, -0.2], [31, 2.6], [31.6, 6]]), 'rgba(24,15,9,0.7)', 0.42);
    taper(ctx, jaw([[3.6, 5.6], [8, 6], [14, 7], [20, 7.2], [26, 6.4]]), 'rgba(50,34,20,0.5)', 0.4);
    shape(ctx, hd([[2.2, -6.6], [2.7, -8.3], [4.6, -8.7], [5, -7.7], [3.6, -7], [3, -6]]), '#140e09', null);
    taper(ctx, hd([[2, -9], [4.2, -9.9], [6, -8.8], [5.4, -7]]), 'rgba(196,160,112,0.4)', 0.5);
    // 顔の こまかい しわ: 目の 前の くぼみ・はなの よこ・口の はし。くびと わきの たるみ
    for (const [q, a, w] of [
      [[[9, -4.6], [12.4, -6], [17, -6.4], [21, -5]], 0.3, 0.4], [[[7.2, -8.2], [9, -6.8], [9.6, -5]], 0.32, 0.36], [[[12.4, -10], [15.6, -9.2], [19.4, -9.6]], 0.26, 0.36],
      [[[4, -4.4], [5, -3], [5, -1.4]], 0.3, 0.34], [[[8.6, -2.6], [9.2, -1.2], [8.8, 0.4]], 0.26, 0.32], [[[13, -2.4], [13.6, -0.8], [13.2, 0.8]], 0.26, 0.32], [[[17.6, -3], [18, -1.6], [17.6, -0.2]], 0.26, 0.32], [[[22.2, -4], [22.4, -2.6], [22, -1.6]], 0.26, 0.32],
      [[[32.6, 0.6], [33.8, 3.4], [33.4, 7]], 0.4, 0.4], [[[34, -2], [35.4, 1.6], [35, 5]], 0.28, 0.4],
    ]) taper(ctx, hd(q), `rgba(22,14,8,${a})`, w);
    for (const [q, a] of [[[[-46.6, -9.4], [-44.2, -11.6], [-42.4, -15]], 0.34], [[[-44, -5.8], [-41.4, -8.2], [-39.6, -12]], 0.32], [[[-41.8, -2.6], [-39.6, -5], [-38.2, -8.4]], 0.28], [[[-21, 7], [-17, 5], [-12.6, 5.6]], 0.3]]) taper(ctx, q, `rgba(26,17,10,${a})`, 0.45);
    rexEye(ctx);
    spike(ctx, [[-14.8, 46.4], [-19.2, 45.8], [-23.2, 49]], 3.5, nail);
    const t4 = relief('rexToe4', toe4, { cell: 0.85, skin: leg, seed: 9, lit: 1.05, rough: rexRough, fade: [-4.4, 37.6, 5], bed: [-4, 38.4, -6, 42] });
    t4(ctx);
    ink(ctx, t4.P, edge, 0.24, 0.6, [-4.4, 37.6, 6.5]);
    // ゆびと 足の こうの よこの うろこ（1まいずつ 上から かぶさる）
    for (const [a, b, n, h] of [[[-23.6, 42.8], [-12.4, 38], 7, 1.5], [[-13.6, 45], [-6, 41], 6, 1.6], [[-8.4, 35.4], [-4, 30], 5, 2]]) {
      for (let i = 0; i < n; i++) {
        const [x, y] = [a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1)];
        taper(ctx, [[x - 0.5, y - h * 0.5], [x + 0.7, y], [x + 1.1, y + h * 0.7]], 'rgba(20,13,8,0.42)', 0.34);
      }
    }
    for (const p of [[[-44.1, 12.1], [-45.9, 13], [-46.7, 15.4]], [[-41.2, 14.1], [-41.9, 15.8], [-41.5, 17.9]]]) spike(ctx, p, 1.7, nail);
    const na = relief('rexNearArm', nearArm, { cell: 0.66, skin: (x, y, r) => mix([142, 108, 72], [176, 146, 104], ramp(y + r * 3, 2, 11), TINT), seed: 6, lit: 1.08, rough: rexRough, fade: [-37.2, -0.6, 5.2], bed: [-37.2, 0.4, -36.4, 4], bumps: [[-36.2, 3.6, 3.6, 1.8, 66, 0.8]] });
    na(ctx);
    ink(ctx, na.P, edge, 0.22, 0.52, [-37.2, -0.6, 6]);
  },
};

export const SPECIES = { tyrannosaurus };
// 3つめの 数は 番号を 出す がわ（1 = 右、-1 = 左）。線が 目・歯・うでの つめを よこぎらない がわに した
export const MARK_POINTS = { tyrannosaurus: [[-77, -30.2, -1], [-35.8, 6.6, -1], [3, 0, 1]] };
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
