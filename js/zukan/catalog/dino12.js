// catalog/dino12.js — きょうりゅうの ずかん画（v0.59.0）: 有名な 2種（スピノサウルス・トリケラトプス）を はじめから 描きなおした（ティラノサウルスは dino13.js）。
// 前の 絵は 2種とも「よわそう・小さい・部品を はりつけた」と 見えた。直しの つみかさねでは 変わらない ので、組み方から かえた:
// - りんかくは 種類ごとに 1本の 線で 決める（型を 使いまわすと、かげが ほかの 種類と 同じに なる）
// - まるみは「りんかくを ふくらませた 高さの 地図」から 計算する（relief）。きんにく・ほねの でっぱり・しわも 高さに 足す ので、
//   光と かげが どこでも 同じ 左上の 光で そろい、手前の あしが 体に とけこむ（だえんの 光を ばらばらに のせると ゴムの 人形に 見えた）
// - ぬりは 小さな うろこ 1まいずつ。明るさは こまかく かわる ので 段が 見えず、もようの さかいも うろこで ぎざぎざに なる
// - 線は 細く（先は きえる）、立体は 光と かげで 見せる。関節を はっきり まげて、うごいて いる しゅんかんに する（同じ 太さの 線と まっすぐな 柱の あしは おもちゃに 見えた）
// - 計算は 絵ごとに 1回だけ（おぼえて おく）。つぎからは 同じ 色の うろこを まとめて ぬる だけ
// 写真は ない ので、比は 組み立てた 骨格の 数字（種類ごとに 書いた）から 決めた

import { PI, ell, shape, stroke, lgrad, rgrad, seeded, bbox, resample, blob, chain } from '../draw.js';
import { groundShadow } from './dino.js';

// ====================== 部品（この ファイルだけ） ======================

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// a → b で 0 → 1 に なめらかに かわる
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
// 折れ線の 表 [[x, y], …]（x の じゅん）から x の ところの 値
function look(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const p = table[i - 1];
    const q = table[i];
    if (x <= q[0]) return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0] || 1);
  }
  return table[table.length - 1][1];
}
function hash(i, j, seed) {
  const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
// ばらばらだけど なめらかな 数（0〜1）。もようの さかいを ふぞろいに する
function noise(x, y, seed = 0) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = ramp(x - i, 0, 1);
  const v = ramp(y - j, 0, 1);
  return (hash(i, j, seed) * (1 - u) + hash(i + 1, j, seed) * u) * (1 - v) + (hash(i, j + 1, seed) * (1 - u) + hash(i + 1, j + 1, seed) * u) * v;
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
    const m = Math.max(1, Math.min(per, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.1))); // もう こまかい ところは 分けない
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
// 点が りんかくの 中か を すぐ こたえる（こまかい ますの 表を 先に ぬって おく。1点ずつ りんかくを 1周 しらべると、うろこの 数だけ おそく なる）
function insider(P, g = 0.28) {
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
// 折れ線までの きょり（＋は すすむ むきの 右がわ）と、線の どのあたりか（0〜1）
function toLine(P, x, y) {
  let best = Infinity;
  let sgn = 1;
  let at = 0;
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
      at = (i + t) / (P.length - 1);
    }
  }
  return [Math.sqrt(best) * sgn, at];
}

// 高さの 地図。りんかくの 中を「まくを ふくらませた」形に し（ポアソンの 式を といて 平方根）、そこへ
// bumps = [x, y, よこ, たて, かたむき(度), 高さ]（きんにく・ほね。− で くぼみ）、
// lines = [点の 列, はば, 高さ]（−は しわ・みぞ、＋は すじ）、
// laps = [点の 列, 高さ, うしろの はば]（すすむ むきの 右がわが 手前に かさなる だん。ももが おなかの 前に ある ところ など）を 足す
// core = ほんとうに ふくらむ ところの りんかく（ほ・ひれは 入れない）: その 外は うすい まくの まま。soft = まくから からだへ うつる ところの なだらかさ
function heightMap(P, { g = 0.95, bumps = [], lines = [], laps = [], flat = 1, core = null, soft = 0 }) {
  const [bx0, by0, bx1, by1] = bbox(P);
  const [x0, y0] = [bx0 - 2 * g, by0 - 2 * g];
  const nx = Math.ceil((bx1 - x0) / g) + 3;
  const ny = Math.ceil((by1 - y0) / g) + 3;
  const u = new Float32Array(nx * ny);
  const cut = (Q) => {
    const rows = [];
    const cross = spans(Q, y0, g, ny);
    for (let j = 1; j < ny - 1; j++) {
      const xs = cross[j];
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const [a, b] = [Math.ceil((xs[k] - x0) / g), Math.floor((xs[k + 1] - x0) / g)];
        if (b >= a) rows.push([j, a, b]);
      }
    }
    return rows;
  };
  const all = cut(P);
  const rows = core ? cut(core) : all;
  const room = new Uint8Array(nx * ny);
  for (const [j, a, b] of all) room.fill(1, j * nx + a, j * nx + b + 1);
  const src = 2 * g * g;
  for (let it = 0; it < 64; it++) {
    for (const [j, a, b] of rows) {
      for (let i = a; i <= b; i++) {
        const q = j * nx + i;
        u[q] += 1.86 * ((u[q - 1] + u[q + 1] + u[q - nx] + u[q + nx] + src) / 4 - u[q]);
      }
    }
  }
  const h = new Float32Array(nx * ny);
  const ao = new Float32Array(nx * ny);
  for (let q = 0; q < h.length; q++) h[q] = (Math.sqrt(Math.max(0, u[q]) + soft * soft) - soft) * flat;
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
      const [dx, dy] = [x - cx, y - cy];
      const d = ((dx * c + dy * s) / rx) ** 2 + ((dy * c - dx * s) / ry) ** 2;
      if (d < 1) { h[q] += amp * (1 - d) ** 2; if (amp < 0) ao[q] += (-amp * (1 - d) ** 2) * 0.16; }
    });
  }
  for (const [pts, w, amp] of lines) {
    const L = dense(pts, false, 3);
    const [a, b, c, d] = bbox(L);
    area(a - w * 2.4, b - w * 2.4, c + w * 2.4, d + w * 2.4, (q, x, y) => {
      const [t, at] = toLine(L, x, y);
      const f = Math.exp(-((t / w) ** 2)) * Math.min(1, 0.25 + 3 * Math.min(at, 1 - at)); // 両はしは きえる
      h[q] += amp * f;
      if (amp < 0) ao[q] += -amp * f * 0.42;
    });
  }
  for (const [pts, amp, wide] of laps) {
    const L = dense(pts, false, 3);
    const [a, b, c, d] = bbox(L);
    const m = Math.max(wide, 5) * 1.8;
    area(a - m, b - m, c + m, d + m, (q, x, y) => {
      const [t, at] = toLine(L, x, y);
      const f = ramp(Math.min(at, 1 - at), 0, 0.22);
      h[q] += amp * f * ramp(t, -0.9, 0.9) * Math.exp(-Math.max(0, t) / wide);
      if (t < 0.6) ao[q] += amp * f * 0.13 * Math.exp(-Math.abs(t - 0.3) / 2.6); // 手前の ものが うしろに おとす かげ
    });
  }
  const bi = (m, x, y) => {
    const fx = clamp((x - x0) / g, 0, nx - 1.01);
    const fy = clamp((y - y0) / g, 0, ny - 1.01);
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const a = fx - i;
    const b = fy - j;
    const q = j * nx + i;
    return (m[q] * (1 - a) + m[q + 1] * a) * (1 - b) + (m[q + nx] * (1 - a) + m[q + nx + 1] * a) * b;
  };
  return { h: (x, y) => bi(h, x, y), ao: (x, y) => bi(ao, x, y) };
}

// 光を あてた うろこの はだ。outline = りんかくの 点、o.skin(x, y) = その 場所の はだの 色 [r, g, b]。
// o.cell = うろこの 大きさ、o.fine = [[x, y, 半径, 大きさ], …]（顔など こまかく する ところ）、o.dark = [[x, y, rx, ry, かたむき, こさ], …]（ほかの ものが おとす かげ）、
// o.fade = [[x, y, 半径], …]（つけね。ここへ むかって すきとおる）、o.lit = 光の つよさ、o.wet = つや。返り値は 描く しごと
const RELIEF = new Map();
function relief(key, outline, o) {
  if (RELIEF.has(key)) return RELIEF.get(key);
  const P = dense(outline);
  const H = heightMap(P, o);
  const within = insider(P);
  const rnd = seeded(o.seed ?? 7);
  // うろこの 場所（1まい 8つの 数）と 色の 番号。1まいずつ 配列を 作ると ごみ集めで はじめの 1回が おそく なる ので、大きな 列に ならべて おく
  let box = new Float32Array(1 << 15);
  let tint = new Uint32Array(1 << 12);
  let count = 0;
  const scale = new Float64Array(8);
  const { cell = 1.08, fine = [], dark = [], lit = 1, wet = 0.1, relief: deep = 0.85, shade = [34, 30, 40], grain = 0.1, fade = [] } = o;
  const [x0, y0, x1, y1] = bbox(P);
  // ほかの ものが おとす かげ（かたむいた だえん）は 先に 三角関数を すませて おく
  const cast = dark.map(([cx, cy, rx, ry, deg, a]) => ({ cx, cy, a, u: Math.cos((deg * PI) / 180) / rx, v: Math.sin((deg * PI) / 180) / rx, p: -Math.sin((deg * PI) / 180) / ry, q: Math.cos((deg * PI) / 180) / ry }));
  const e = 0.9;
  // うろこ 1まい: 場所 (x, y) の かたむきから 明るさを 出し、色ごとの 箱へ 入れる（何千まいも ある ので、ここは 小さな 配列を 作らない）
  const put = (x, y, s) => {
    const gx = ((H.h(x + e, y) - H.h(x - e, y)) / (2 * e)) * deep;
    const gy = ((H.h(x, y + e) - H.h(x, y - e)) / (2 * e)) * deep;
    const len = Math.hypot(gx, gy, 1);
    const t = s * ((fade.length ? 0.72 : 0.62) + rnd() * 0.12); // ひしがたの うろこ。すこし 大きめに して すきまを 出さない
    scale[0] = x - t; scale[2] = scale[6] = x; scale[4] = x + t;
    scale[1] = scale[5] = y; scale[3] = y - t * 1.6; scale[7] = y + t * 1.6;
    // ふちの うろこは 先を 内がわへ ちぢめて おく（描く ときに 切りぬくと、うろこの 数だけ おそく なる）
    if (!within(x, y)) return;
    for (let i = 0; i < 8; i += 2) {
      for (let n = 0; n < 5 && !within(scale[i], scale[i + 1]); n++) {
        scale[i] += (x - scale[i]) * 0.35;
        scale[i + 1] += (y - scale[i + 1]) * 0.35;
      }
    }
    const key1 = clamp((gx * 0.42 + gy * 0.68 + 0.6) / len); // 左上の 光
    const bounce = clamp((-gy * 0.8 + 0.1) / len) * 0.26; // じめんの 照りかえし
    let f = (0.36 + 0.86 * key1 + bounce) * lit * (1 - Math.min(0.62, H.ao(x, y)));
    for (const c of cast) {
      const m = (x - c.cx) * c.u + (y - c.cy) * c.v;
      const n = (x - c.cx) * c.p + (y - c.cy) * c.q;
      const d = m * m + n * n;
      if (d < 1) f *= 1 - c.a * (1 - d) ** 1.5;
    }
    f *= 1 + (rnd() - 0.5) * grain * 2;
    const shine = wet * clamp((gx * 0.3 + gy * 0.5 + 0.81) / len) ** 18 * 255;
    // 体に とけこむ つけね: だんだん すきとおらせる（つけねに 線も 段も 出さない）
    let alpha = 1;
    for (const [fx, fy, r] of fade) alpha = Math.min(alpha, ramp(Math.hypot(x - fx, y - fy), r * 0.35, r));
    if (alpha < 0.04) return;
    const base = o.skin(x, y);
    let q = Math.min(10, Math.ceil(alpha * 10));
    for (let j = 0; j < 3; j++) {
      // くらい ところは 青みへ、明るい ところは すこし あたたかく（黒を まぜる だけだと よごれて 見える）
      const v = f < 1 ? shade[j] * 0.55 * (1 - f) + base[j] * f : base[j] + (255 - base[j]) * (f - 1) * 0.55 + shine * (1 - j * 0.05);
      q = q * 64 + Math.min(31, Math.round(clamp(v, 0, 255) / 8));
    }
    if (count === tint.length) {
      const [b, c] = [box, tint];
      (box = new Float32Array(b.length * 2)).set(b);
      (tint = new Uint32Array(c.length * 2)).set(c);
    }
    box.set(scale, count * 8);
    tint[count++] = q;
  };
  const lay = (s, use) => {
    const cross = spans(P, y0 - s, s * 0.84, Math.ceil((y1 - y0 + 2 * s) / (s * 0.84)));
    for (let r = 0; r < cross.length; r++) {
      const [y, xs] = [y0 - s + r * s * 0.84, cross[r]];
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let i = Math.floor((xs[k] - x0) / s) - 1; x0 + i * s < xs[k + 1] + s; i++) {
          const x = x0 + (i + (r % 2) / 2 + (rnd() - 0.5) * 0.36) * s;
          const yy = y + (rnd() - 0.5) * 0.3 * s;
          if (use(x, yy)) put(x, yy, s);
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
    ctx.save();
    ctx.beginPath();
    poly(ctx, P);
    // うろこの すきまから 白い 紙が 見えない ように 下ぬり。つけねを とかす ものは、そこへ むかって すきとおる 下ぬりに する
    const bed = o.under ?? '#6a5c44';
    if (!fade.length) ctx.fillStyle = bed;
    else if (o.bed) ctx.fillStyle = lgrad(ctx, ...o.bed, [bed, `${bed}00`]);
    else ctx.fillStyle = rgrad(ctx, fade[0][0], fade[0][1], fade[0][2] * 1.3, [`${bed}00`, `${bed}00`, bed]);
    ctx.fill();
    for (const [c, list] of paint) {
      ctx.beginPath();
      for (const n of list) {
        const i = n * 8;
        ctx.moveTo(box[i], box[i + 1]);
        ctx.lineTo(box[i + 2], box[i + 3]);
        ctx.lineTo(box[i + 4], box[i + 5]);
        ctx.lineTo(box[i + 6], box[i + 7]);
        ctx.closePath();
      }
      ctx.fillStyle = c;
      ctx.fill();
    }
    ctx.restore();
  };
  work.P = P;
  work.H = H;
  RELIEF.set(key, work);
  return work;
}

// ふちの 線: 光の 当たる 左上は 細く うすく、かげの 右下は 太く こい（どこも 同じ 太さだと シールに 見える）。
// gaps = [[x, y, 半径], …] の ところでは 細く なって きえる（つけねに 線を 出さない）
function ink(ctx, P, color, w0 = 0.3, w1 = 0.85, gaps = [], closed = true) {
  const n = P.length;
  let turn = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) turn += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  const sg = Math.sign(turn) || 1;
  const [a, b] = [[], []];
  for (let i = 0; i < n; i++) {
    const [p, q] = closed ? [P[(i + n - 1) % n], P[(i + 1) % n]] : [P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(dy / l) * sg, (-dx / l) * sg]; // 外むき
    let w = w0 + (w1 - w0) * ramp(nx * 0.45 + ny * 0.8, -0.5, 0.8);
    for (const [gx, gy, r] of gaps) w *= ramp(Math.hypot(P[i][0] - gx, P[i][1] - gy), r * 0.55, r);
    a.push([P[i][0] + nx * w * 0.5, P[i][1] + ny * w * 0.5]);
    b.push([P[i][0] - nx * w * 0.5, P[i][1] - ny * w * 0.5]);
  }
  // 太さが 0 の ところで 切って、のこりを 1本ずつの 細い 帯に する
  ctx.fillStyle = color;
  ctx.beginPath();
  const on = a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) > 0.03);
  const m = closed ? n : n - 1;
  for (let i = 0; i < m;) {
    let e = i;
    while (e < m && e - i < 40 && (on[e % n] || on[(e + 1) % n])) e++;
    if (e === i) { i++; continue; }
    const at = Array.from({ length: e - i + 1 }, (_, k) => (i + k) % n);
    poly(ctx, at.map((k) => a[k]).concat(at.reverse().map((k) => b[k])));
    i = e;
  }
  ctx.fill();
}
// 両はしが 細く きえる 線（しわ・口の 線・もようの すじ）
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
// 歯: つけね base から tip へ、うしろへ すこし そる。根もとは はぐきの 色、先は 白い
function tooth(ctx, [bx, by], [tx, ty], w, back = 0.5, tone = ['#a88f62', '#e6d8b2', '#f8f2dc']) {
  const [dx, dy] = [tx - bx, ty - by];
  const l = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / l, dy / l];
  const [px, py] = [uy, -ux]; // よこ
  const s = Math.sign(px) || 1; // うしろ（右）が わ
  const at = (u, v) => [bx + ux * l * u + px * s * v, by + uy * l * u + py * s * v];
  const pts = [at(-0.1, -w / 2), at(0.45, -w * 0.46 + back * 0.12 * w), [...at(1, back * w), 1], at(0.5, w * 0.42 + back * 0.2 * w), at(-0.1, w / 2)];
  shape(ctx, pts, lgrad(ctx, bx, by, tx, ty, tone), 'rgba(70,48,24,0.75)', 0.22);
  stroke(ctx, [at(0.12, -w * 0.16), at(0.7, back * w * 0.35)], 'rgba(255,255,250,0.75)', w * 0.2);
}
// つめ: つけねから 先へ まがる 角の つめ。pts = 芯の 線、w = つけねの はば
function talon(ctx, pts, w, tone, edge = 'rgba(24,18,12,0.85)', ew = 0.3) {
  const c = resample(pts, 14);
  const [a, b] = [[], []];
  c.forEach((p, i) => {
    const [q, r] = [c[Math.max(0, i - 1)], c[Math.min(13, i + 1)]];
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
    const z = (w / 2) * (1 - (i / 13) ** 1.6);
    a.push([p[0] - ((r[1] - q[1]) / l) * z, p[1] + ((r[0] - q[0]) / l) * z]);
    b.push([p[0] + ((r[1] - q[1]) / l) * z, p[1] - ((r[0] - q[0]) / l) * z]);
  });
  const P = a.concat(b.reverse());
  ctx.beginPath();
  poly(ctx, P);
  ctx.fillStyle = lgrad(ctx, ...c[0], ...c[13], tone);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = ew;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const up = b[2][1] < a[2][1] ? b.slice().reverse() : a;
  stroke(ctx, up.slice(1, 9).map((p, i) => [p[0] * 0.7 + c[i + 1][0] * 0.3, p[1] * 0.7 + c[i + 1][1] * 0.3]), 'rgba(255,250,236,0.4)', w * 0.13);
}


// ====================== トリケラトプス ======================
// 資料の 数字: 全長 8.5m・あたま（えりかざりまで）2.5m（全長の 1/3.4）・えりかざりの はば 2m・目の 上の つの 1m いじょう・はなの つの 0.3m・こしの 高さ 2.7m・どうの 深さ 1.7m・しっぽ 2.7m。1m ≒ 21 で 組む:
// どう 39・おなかの 下の あし 24・まえあしの いちばん 細い ところ 14・うしろの すね 16（骨格の 0.5〜0.6m に 肉を つけた。ほねの 太さの ままだと 足くびが くびれた おもちゃに 見えた）・しっぽ 55。あたまは 手前に ある ので 1m = 25、えりかざりの はばは 2.4m ぶん（いちばんの 見どころ なので 骨格より 2わり 広い たてに した）。
// いまにも つっこむ ところ: あたまを さげて つのを 前へ むけ、むこうの まえあしを ふみだし、むこうの うしろあしで ける。
// あたまは 手前へ 55度 むけて 20度 さげる（えりかざりの 左右 りょうほうが 見える）。むきを かえた 形を 目分量で 描くと、つのの つけねや えりかざりが ずれて「はりつけた 耳」に 見える ので、
// ほねの 場所を 立体の 数字（m。まえ・うえ・手前がわ）で 決めて、計算で 紙に うつす（TRI.at）
const TRI = (() => {
  const [yaw, dip] = [(55 * PI) / 180, (20 * PI) / 180];
  const at = ([x, y, z = 0, c]) => {
    const [u, v] = [x * Math.cos(dip) + y * Math.sin(dip), y * Math.cos(dip) - x * Math.sin(dip)];
    const near = u * Math.sin(yaw) + z * Math.cos(yaw); // 手前ほど すこし 大きい
    const k = 25 * (1 + near * 0.07);
    const q = [-47.6 + (-u * Math.cos(yaw) + z * Math.sin(yaw)) * k, 0.6 - v * k];
    return c ? [...q, 1] : q;
  };
  const map = (l) => l.map(at);
  // えりかざりの ふち（手前の 下の かど → てっぺん → むこう）。口の 線に たいして 40度 うしろへ たおれる。
  // ふちの ほねは ひくい 三角（高さ 10cm くらい）が 20こ くらい、ひろい がわで ふちに つく: 大きさ・間・とがる 場所を ばらばらに する
  // （同じ 半円を ならべると レースの かざりに 見える）
  const half = [[-0.1, -0.6, 0.62], [-0.32, -0.46, 0.92], [-0.58, -0.12, 1.14], [-0.86, 0.28, 1.2], [-1.12, 0.7, 1.08], [-1.32, 1.04, 0.78], [-1.43, 1.23, 0.4]];
  const rim = dense(map([...half, [-1.45, 1.28, 0], ...half.slice().reverse().map(([x, y, z]) => [x, y, -z])]), false, 12);
  const rnd = seeded(77);
  const frill = [];
  const wide = Array.from({ length: 21 }, () => 0.62 + rnd() * 0.86);
  const sum = wide.reduce((a, b) => a + b, 0);
  let run = 0;
  wide.forEach((w, k) => {
    const f = (t) => rim[Math.min(rim.length - 1, Math.round((t / sum) * (rim.length - 1)))];
    const [a, b] = [f(run), f(run + w)];
    run += w;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (0.7 + rnd() * 1.5) * (0.6 + w * 0.4) * ramp(Math.min(k + 0.6, 21 - k), 0, 4);
    const top = 0.36 + rnd() * 0.3;
    const up = (t, z) => [a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / l) * h * z, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * h * z];
    frill.push(a, up(top * 0.4, 0.62), up(top, 1), up(top + (1 - top) * 0.66, 0.6));
  });
  const face = [
    // はなさきは みじかめ・口は あまり 下へ たらさない（長く たれると ウマの 顔に なり、まえあしにも 重なる）
    [1.4, -0.9, 0, 1], [1.54, -0.62, 0], [1.5, -0.32, -0.02], [1.34, -0.05, -0.06], [1.12, 0.06, -0.12], [0.86, 0.1, -0.2], [0.62, 0.13, -0.3], [0.44, 0.24, -0.47], [0.28, 0.42, -0.55], [0.06, 0.54, -0.48],
    [-0.16, 0.6, -0.1], [-0.28, 0.6, 0.24], [-0.28, 0.4, 0.48], [-0.24, 0.08, 0.58], [-0.18, -0.26, 0.62], [-0.12, -0.56, 0.68], [-0.06, -0.86, 0.76, 1], [0.06, -0.7, 0.56], [0.24, -0.76, 0.42], [0.48, -0.84, 0.32], [0.72, -0.88, 0.2], [0.94, -0.92, 0.1], [1.12, -0.92, 0.02], [1.28, -0.74, 0, 1],
  ];
  // つの: 芯の 線と 太さ。目の 上から 太く 立ち上がって 前へ まがる
  const horn = (z) => ({ core: map([[0.1, 0.16, z * 0.86], [0.17, 0.56, z], [0.35, 0.96, z * 1.26], [0.64, 1.3, z * 1.5], [1.02, 1.56, z * 1.62], [1.36, 1.68, z * 1.56]]), w: [13, 10.6, 8.6, 6.6, 4.2, 0.4] });
  const nose = { core: map([[0.88, -0.1, 0], [1, 0.22, 0], [1.2, 0.5, 0], [1.5, 0.68, 0]]), w: [11.4, 8.4, 5, 0.4] };
  const body = [
    // まえあしは すこし うしろへ ふんばり、うしろあしは うしろへ けり、しっぽは まっすぐ のばす（いまにも とび出す ちから）
    [-36, -4], [-26, -11.4], [-14, -16.4], [-2, -18.8], [10, -20.6], [21, -21], [31, -19.4], [40, -14.4], [49, -7.4], [59, -1.6], [70, 2.6], [81, 5], [90, 5.6], [99.4, 4.8, 1],
    [97, 7], [87, 9.6], [76, 10.8], [65, 10.8], [56, 10.8], [50, 12], [46.4, 15], [43.8, 19.4], [41.4, 23.6], [40.2, 27.4], [40.8, 31.2], [41, 35.2], [40.8, 39.2], [41.4, 42.8], [40.6, 45.2],
    [33, 45.6], [24.4, 45.2], [22.8, 43], [23.6, 39.6], [25.2, 36], [24.6, 32.2], [20, 28.8], [14.6, 25.6], [11.2, 22.8], [8.4, 21.2],
    [3, 21.9], [-1.6, 21.7], [-4.4, 23.2], [-6.4, 26.6], [-8.6, 30.2], [-9.6, 34], [-8.8, 38], [-8.4, 41.8], [-9, 45],
    [-15.6, 45.5], [-24, 45], [-25.2, 42.8], [-24.2, 39], [-23.2, 34.8], [-23, 30.6], [-25.2, 25.6], [-31, 19], [-38, 10], [-40, 2],
  ];
  const farF = blob([...chain([[-34, 8, 9], [-32, 22, 6.6], [-40, 32, 5], [-44, 40, 4.8]], 2.6), { c: [-48, 42, 2.9, -41.6, 42, 2.9], k: 2 }], { step: 0.8 });
  const farH = blob([...chain([[36, 0, 14], [46, 16, 9.4], [55.6, 28, 6], [60, 38.8, 5]], 3), { c: [55.4, 42, 2.9, 62, 42, 2.9], k: 2 }], { step: 0.8 });
  const beak = map([[1.36, 0.1, -0.1], [1.18, -0.14, 0.08], [1.08, -0.38, 0.14], [0.94, -0.56, 0.16], [0.9, -0.76, 0.14], [0.84, -1.1, 0.12]]); // くちばしの さかい
  return { at, map, rim, beak, frill, face: map(face), horn, nose, body, farF, farH };
})();
const TRI_TOP = [[-60, -4], [-36, -4], [-14, -16.4], [10, -20.6], [31, -19.4], [49, -7.4], [70, 2.6], [97, 6]];
const TRI_LOW = [[-60, 18], [-16, 22], [12, 22], [45, 16], [55, 11], [76, 10.8], [97, 9]];
const TRI_SKIN = ['#3a3226', '#765f3c', '#b2955f', '#ead6a4'].map(hex);
function triSkin(x, y) {
  const top = look(TRI_TOP, x);
  const v = (y - top) / Math.max(4, look(TRI_LOW, x) - top);
  const w = clamp(v + (noise(x / 8, y / 7, 41) - 0.5) * 0.26);
  let c = w < 0.3 ? mix(TRI_SKIN[0], TRI_SKIN[1], w / 0.3) : w < 0.72 ? mix(TRI_SKIN[1], TRI_SKIN[2], (w - 0.3) / 0.42) : mix(TRI_SKIN[2], TRI_SKIN[3], ramp(w, 0.74, 0.96));
  // あしは わきと 同じ 色（おなかの うすい 色が 横じまに ならない ように、あしの 上では 使わない）。
  // おなかの うすい 色は 下の ふちの 細い 帯だけに し、あしへは 長く ぼかす（みじかく 切ると ぬりのこしの 四角に 見える）
  const leg = Math.max(1 - ramp(x, -15, 2), ramp(x, 2, 18) * (1 - ramp(x, 44, 52)));
  c = mix(c, mix(hex('#9a8257'), hex('#665539'), ramp(y, 12, 42)), leg * ramp(y, -8, 10) * 0.92);
  const spot = ramp(noise((x + (y - top) * 0.2) / 5.4 + noise(x / 4, y / 4, 43) * 1.1, y / 9, 42), 0.52, 0.66) * (1 - ramp(v, 0.5, 0.95));
  return mix(c, [48, 38, 28], spot * 0.68);
}
// つのの はだ: つけねは はだの 色、とちゅうは ふるい ほねの 色、先は くろっぽい
function drawHorn(ctx, key, { core, w }, { lit = 1, fade = [], edge, gaps = [], foot = [132, 110, 78] } = {}) {
  const c = resample(core, 22);
  const joints = c.map((p, i) => [...p, look(w.map((v, k) => [k / (w.length - 1), v]), i / 21) / 2]);
  const R = relief(key, blob(chain(joints, 0.2), { step: 0.5, k: 0.2 }), {
    cell: 0.86, lit, fade, seed: 51, grain: 0.05, wet: 0.2,
    skin: (x, y) => {
      const [far, t] = toLine(c, x, y);
      const base = t < 0.2 ? mix(foot, [206, 186, 142], t / 0.2) : t < 0.62 ? mix([206, 186, 142], [236, 224, 190], (t - 0.2) / 0.42) : mix([236, 224, 190], [70, 56, 42], ramp(t, 0.62, 0.98));
      return mix(base, [112, 90, 60], ramp(noise(t * 34, far * 0.5, 52), 0.6, 0.85) * 0.34 * (1 - t));
    },
  });
  R(ctx);
  ink(ctx, R.P, edge, 0.22, 0.6, gaps);
}
// ひづめ（あしの 先の つめ）。[まんなかの x, はば, 高さ]。上は はだに とけこませ、ふちの 線は 下だけ（まるい つめに ぐるりと 線を つけると 人形の 足に 見える）
function hoofs(ctx, y, list, lit = 1) {
  for (const [x, w, h] of list) {
    const pts = [[x - w * 0.52, y + 0.1], [x - w * 0.5, y - h * 0.56], [x - w * 0.22, y - h * 0.94], [x + w * 0.2, y - h], [x + w * 0.46, y - h * 0.6], [x + w * 0.5, y + 0.1]];
    shape(ctx, pts, lgrad(ctx, x, y - h, x, y, [`rgba(120,104,78,${0.25 * lit})`, `rgba(96,82,62,${0.95 * lit})`, 'rgba(46,39,31,1)']), null);
    taper(ctx, [[x + w * 0.5, y - h * 0.62], [x + w * 0.56, y - h * 0.2], [x + w * 0.5, y + 0.1]], 'rgba(24,18,12,0.75)', 0.5);
    taper(ctx, [[x - w * 0.42, y - h * 0.5], [x - w * 0.14, y - h * 0.8], [x + w * 0.2, y - h * 0.82]], `rgba(240,226,192,${0.3 * lit})`, 0.4);
  }
}
export const triceratops = {
  group: 'cerato', level: 1, similar: ['styracosaurus', 'protoceratops', 'pentaceratops'],
  box: [-88.5, -44, 100.5, 48],
  draw(ctx) {
    const { at, map, frill, face, horn, nose, body, farF, farH } = TRI;
    const edge = '#2b2218';
    groundShadow(ctx, -48, 56, 45.2);
    for (const [k, l] of [['triFarF', farF], ['triFarH', farH]]) {
      const R = relief(k, l, { cell: 1.36, lit: k === 'triFarH' ? 0.86 : 0.74, grain: 0.05, under: '#3a3227', skin: (x, y) => mix([128, 109, 76], [84, 71, 50], ramp(y, 16, 42)), seed: 61, dark: k === 'triFarH' ? [[34, 6, 20, 20, 0, 0.6]] : [[-38, 14, 16, 14, 0, 0.6]] });
      R(ctx);
      ink(ctx, R.P, edge, 0.2, 0.55);
    }
    hoofs(ctx, 44.8, [[-48.4, 4, 2.4], [-44.2, 3.8, 2.8], [-40.8, 2.6, 2], [55.2, 3.8, 2.4], [59.4, 4.2, 2.8], [63, 2.6, 2]], 0.7);
    const B = relief('triBody', body, {
      cell: 1.3, skin: triSkin, seed: 62, under: '#6c5f4a', lit: 1.2, grain: 0.055,
      bumps: [
        [-20, 2, 15, 10, -60, 5], [-11, 19, 6, 5, -40, 2.6], [-19, 22, 9, 5, 70, 2], // かた・ひじ・二のうで
        [27, 0, 21, 15, -56, 6.5], [18, 20, 7, 6, -40, 3], [35, 17, 14, 6, -56, 2.4], // もも・ひざ・うしろの きんにく
        [-1, 2, 15, 15, 0, 2.6], [58, 4, 26, 6, 14, 2], [-17, 41, 7, 4, 0, 1.2], [32, 41, 8, 4, 0, 1.2],
      ],
      lines: [
        [[[-8, -12], [-6, -2], [-8, 9], [-9, 18]], 2, -1.8], [[[-24, 25], [-18, 27.4], [-11, 25.6]], 1.2, -0.6], [[[-22.4, 36.6], [-16, 38], [-10.2, 37]], 0.9, -0.6], [[[-21.4, 33.6], [-16, 34.6]], 0.8, -0.35],
        [[[45, -6], [44, 4], [38, 16]], 2, -1.4], [[[19, 25.4], [26, 28.4], [33, 27]], 1.3, -0.7], [[[26, 37], [32, 38.4], [39.6, 37]], 0.9, -0.6], [[[27, 33.6], [33, 34.6]], 0.8, -0.35],
        ...[-3, 2, 6.6].map((x, i) => [[[x + 2, -12 + i], [x, -2], [x - 1, 11]], 1.4, -0.55]), [[[48, -1], [58, 4], [72, 7], [86, 8]], 1.5, -0.8],
      ],
      laps: [[[[11.6, 20], [9.8, 9], [12, -4], [20, -15]], 5.4, 8]],
      dark: [[-28, 10, 18, 26, 0, 0.72], [4, 17, 10, 6, 0, 0.2], [56, 10, 16, 5, 10, 0.2]], // あたまの うしろは かげに して、明るい 顔を うき出させる
    });
    B(ctx);
    ink(ctx, B.P, edge, 0.24, 0.7);
    hoofs(ctx, 45.4, [[-22.6, 4.6, 2.9], [-17.4, 5, 3.5], [-12.6, 3.6, 2.6], [25.2, 4.4, 2.8], [30.4, 5.2, 3.5], [35.6, 4.2, 3], [39.2, 2.4, 2]]);
    // ゆびの さかい（まるい 柱に つめを ならべた だけだと ゾウの おもちゃに 見える）
    for (const [x, d] of [[-20, -0.6], [-14.8, 0.4], [27.6, -0.8], [33.2, 0], [37.4, 0.6]]) taper(ctx, [[x - d, 38], [x - d * 0.3, 40.4], [x, 43]], 'rgba(36,26,14,0.45)', 0.7);
    // えりかざり: ひろい たて。まんなかは くぼみ、ふちは あつい。つけねは かおと 同じ 色、ふちへ むかって れんが色
    const root = at([-0.3, 0.3, 0]);
    const near = TRI.rim.filter((_, i) => i % 7 === 0 || i === TRI.rim.length - 1); // うろこ 1まいごとに はかる ので 点を へらす（はじめの 1回を はやく）
    const F = relief('triFrill', frill, {
      cell: 1.22, seed: 63, flat: 0.34, lit: 1.1, under: '#8d6a4a', grain: 0.055,
      skin: (x, y) => {
        const e = toLine(near, x, y)[0]; // ふちからの きょり（− が 中）
        const d = Math.hypot((x - root[0]) / 1.05, y - root[1]) + (noise(x / 5, y / 5, 64) - 0.5) * 6;
        const a = Math.atan2(y - root[1], x - root[0]);
        // すじは つけねから ふちまで 1本に つなぐ（とちゅうで とじた くらい まるは えりかざりの あなに 見える）
        const ray = ramp(noise(a * 4.4 + 5.3, 0.5, 71), 0.46, 0.62);
        const c = mix([146, 124, 88], mix([186, 94, 48], [120, 58, 40], ray), ramp(d, 8, 19));
        return mix(c, [214, 194, 148], ramp(e, -2.6, -0.4) * 0.8);
      },
      lines: [[TRI.rim.filter((_, i) => i % 12 === 0).map(([x, y]) => [root[0] + (x - root[0]) * 0.84, root[1] + (y - root[1]) * 0.84]), 2.2, -0.9], [map([[-0.5, 0.6, 0], [-1, 0.96, 0], [-1.4, 1.22, 0]]), 2.4, 1.6]],
      bumps: [[...at([-0.8, 0.4, 0.66]), 11, 14, 0, -1], [...at([-0.85, 0.55, -0.6]), 9, 13, 0, -2.2]],
      dark: [[root[0], root[1] + 4, 24, 26, 0, 0.5]],
    });
    F(ctx);
    ink(ctx, F.P, edge, 0.26, 0.7);
    const K = relief('triFace', face, {
      cell: 1.02, seed: 65, lit: 1.14, under: '#5d4f3a', grain: 0.055,
      skin: (x, y) => {
        const t = clamp((y + 16) / 36) + (noise(x / 5, y / 5, 67) - 0.5) * 0.24;
        const c = t < 0.4 ? mix([84, 70, 48], [142, 121, 84], t / 0.4) : mix([142, 121, 84], [222, 204, 160], ramp(t, 0.4, 1));
        const beak = ramp(toLine(TRI.beak, x, y)[0] + (noise(x / 2, y / 2, 68) - 0.5) * 1.6, -0.6, 1.2); // くちばしは つのと 同じ かたい かわ
        return mix(mix(c, [70, 56, 38], ramp(noise(x / 5 + 3, y / 6, 69), 0.52, 0.7) * 0.5 * (1 - ramp(t, 0.4, 0.75))), mix([170, 150, 112], [66, 54, 40], ramp(y + (noise(x / 3, y / 5, 70) - 0.5) * 8, 12, 27)), beak * 0.9);
      },
      bumps: [
        [...at([0.16, 0.12, 0.4]), 7, 6, 0, 3], [...at([-0.08, -0.4, 0.6]), 6, 9, 10, 3], // まゆ・ほおの でっぱり
        [...at([0.7, -0.18, 0.26]), 9, 6, 20, 2.4], [...at([0.3, 0.13, 0.42]), 5.4, 2, 10, 1.8], [...at([0.12, 0.2, -0.3]), 7, 6, 0, 2.4], [...at([1.08, -0.28, 0.12]), 4.4, 3.6, 20, -2], [...at([0.42, -0.1, 0.36]), 4, 5, 0, -1.8],
        [...at([0.56, -0.7, 0.3]), 10, 4.4, -14, 2], // 下あご
      ],
      lines: [
        [map([[1.34, -0.66, 0.02], [1.02, -0.53, 0.12], [0.68, -0.48, 0.28]]), 0.9, -1.4], [map([[0.3, -0.2, 0.42], [0.16, -0.38, 0.52], [0.16, -0.64, 0.54]]), 1.6, -1.8], [map([[0.04, -0.14, 0.54], [-0.02, -0.44, 0.64], [-0.06, -0.78, 0.72]]), 2.4, 1.8], // 口・ほおの くぼみ・ほおの ほね
        [map([[1, 0.1, 0], [0.8, 0.14, 0], [0.5, 0.24, 0], [0.24, 0.4, 0]]), 2.4, 1.6], [map([[0.34, 0.04, 0.4], [0.62, 0, 0.32], [0.9, -0.06, 0.24]]), 1.4, -0.9], // はなすじ・目の 前の みぞ
        [TRI.beak.slice(1, 5), 0.7, -0.7],
      ],
      bed: [-52, 0, -42, 0],
      fade: [[...at([-0.3, 0.62, 0.3]), 9], [...at([-0.28, 0.3, 0.56]), 9], [...at([-0.24, 0, 0.62]), 8], [...at([-0.2, -0.3, 0.68]), 6]],
    });
    K(ctx);
    ink(ctx, K.P, edge, 0.26, 0.75, [[...at([0.18, 0.5, -0.5]), 9.5], [...at([1, 0.08, -0.15]), 6.8], [...at([-0.24, 0.6, 0.1]), 11], [...at([-0.28, 0.3, 0.54]), 11], [...at([-0.22, 0, 0.6]), 10], [...at([-0.18, -0.3, 0.66]), 8]]);
    taper(ctx, map([[1.32, -0.7, 0], [1.18, -0.57, 0.05], [0.98, -0.54, 0.13], [0.78, -0.5, 0.22], [0.56, -0.5, 0.32]]), 'rgba(34,22,12,0.85)', 0.7);
    // 目の 下と ほおの しわ（顔が のっぺりした お面に 見えない ように）
    for (const [q, a] of [[[[0.36, -0.14, 0.4], [0.24, -0.2, 0.45], [0.1, -0.14, 0.52]], 0.4], [[[0.42, -0.2, 0.38], [0.26, -0.3, 0.45], [0.1, -0.26, 0.54]], 0.28], [[[0.56, -0.3, 0.33], [0.5, -0.5, 0.36], [0.52, -0.7, 0.34]], 0.3], [[[0.44, -0.34, 0.38], [0.38, -0.52, 0.42], [0.4, -0.7, 0.4]], 0.24], [[[0.8, 0.02, 0.2], [0.76, -0.12, 0.26], [0.82, -0.26, 0.26]], 0.24]]) taper(ctx, map(q), `rgba(40,28,14,${a})`, 0.5);
    shape(ctx, map([[1.2, -0.25, 0.1], [1.11, -0.18, 0.12], [1, -0.23, 0.14], [1.04, -0.31, 0.14], [1.14, -0.33, 0.12]]), 'rgba(28,18,10,0.85)', null);
    drawHorn(ctx, 'triHornFar', horn(-0.32), { lit: 0.95, foot: [120, 102, 72], edge, fade: [[...horn(-0.32).core[0], 15]], gaps: [[...horn(-0.32).core[0], 13.6]] });
    drawHorn(ctx, 'triNose', nose, { edge, foot: [186, 166, 122], fade: [[...nose.core[0], 11]], gaps: [[...nose.core[0], 10]] });
    drawHorn(ctx, 'triHornNear', horn(0.32), { edge, fade: [[...horn(0.32).core[0], 15]], gaps: [[...horn(0.32).core[0], 13.6]] });
    triEye(ctx, at([0.24, 0, 0.42]));
  },
};
function triEye(ctx, [x, y]) {
  shape(ctx, ell(x, y, 2.35, 1.8, 16), 'rgba(30,20,12,0.85)', null);
  shape(ctx, ell(x - 0.1, y + 0.15, 1.55, 1.35, 16), '#8a5418', '#140e08', 0.24);
  shape(ctx, ell(x - 0.3, y + 0.15, 0.85, 1.05, 14), '#0d0906', null);
  shape(ctx, ell(x - 0.65, y - 0.25, 0.3, 0.26, 8), 'rgba(255,255,255,0.9)', null);
  // まゆの ほねは まえへ さげて 目に かぶせる（にらむ 目）
  taper(ctx, [[x - 3.6, y + 0.7], [x - 1.4, y - 0.9], [x + 1.4, y - 1.8], [x + 3.8, y - 1.5]], '#241a0f', 1.3);
  taper(ctx, [[x - 3.4, y - 0.9], [x - 1, y - 2.3], [x + 1.8, y - 3], [x + 4, y - 2.6]], 'rgba(244,228,190,0.24)', 0.8);
  taper(ctx, [[x - 2.7, y + 1.6], [x, y + 2.4], [x + 2.9, y + 1.2]], 'rgba(40,28,16,0.5)', 0.45);
}

// ====================== スピノサウルス ======================
// 資料の 数字（2014年・2020年の 論文の 復元）: 全長 14〜15m・あたま 1.6〜1.75m（ほそながい）・どうの 深さ 1.6m・ほの ほね いちばん 長い ところで 1.65m・
// しっぽは 全長の 55〜60%で、うすく 高い ひれが ほとんど ぜんぶに つき、先は とがる・うしろあしは とても みじかい（ももの ほね 0.85m）。
// 1m ≒ 15 で 組む: どう 26・ほ 35（ほねの 長さ だけなら 25 だが、いちばんの 見分けポイント なので 高めに した）・もも 17・あたま 35（顔の 力が 見える ように 大きめ）・しっぽ 130（こしから 先まで、まがりに そって。全長の 57%）。
// しっぽは 先を 上へ しならせて よこの 長さを おさえた。ほ・からだ・しっぽの ひれは 1本の りんかくで、ふくらむのは からだ（core）だけ:
// べつの 部品に して かさねると、ほが「はりつけた 半円」・しっぽが「さした うちわ」に 見えた
const SPINO = (() => {
  const hd = (pts) => place(pts, [29, -2], [-64, -17.6], 1.17, 0);
  const jaw = (pts) => hd(place(pts, [26, 4], [26, 4], 1, -16));
  // あたま（30 の 長さで 組む）: はなさきが まるく ふくらみ、その うしろで くびれる。はなの あなは まんなかより うしろ、目の まえに 低い とさか
  const upper = [[0.5, -0.4], [0.2, -2.3], [1.2, -3.9], [3.4, -4.7], [6, -4.7], [8.6, -4.9], [11.6, -5.6], [14.4, -6.5], [16.4, -8], [18, -9], [19.4, -8.7], [21.6, -8.9], [24, -8.6], [27, -7.9], [30, -7]];
  // 口の はし → はなさき。口の はしは あごの ちょうつがいへ むかって さげる（あげると わらって 見える）
  const lip = [[25.4, 4], [22.4, 2.5], [18.6, 1.9], [15, 2.2], [12, 1.9], [8.8, 0.4], [6.8, -0.7], [4.6, 0.9], [2, 1]];
  const chin = [[27, 10], [22, 10], [16.6, 9], [11, 7.9], [7.4, 7.1], [4.6, 6.8], [2.4, 5.8], [1.5, 4.4], [2.1, 3], [3.6, 2.6]];
  const gum = [[6, 3], [10, 3.2], [14, 3.1], [18, 3.3], [22, 3.7]];
  // くびは あたまと 同じ くらい 長く 見せ（ほは かたより うしろから）、せなかまで 1本の なだらかな S（とちゅうに こぶが あると つぎめに 見える）
  const nape = [[-57.6, -21], [-52, -18], [-46, -15.2], [-40, -13.1], [-36, -12]];
  const back = [[-33, -11.2], [-24, -9.8], [-15, -9.4], [0, -8.8], [12, -7], [24, -3.6], [36, 0], [50, 2.4], [62, 3], [74, 0.8], [83.6, -4.6], [91.4, -13], [97.4, -22], [102, -31], [105.6, -39.6, 1]];
  const under = [[103, -31], [98.4, -22], [92, -12], [85, -2.6], [76, 5.8], [64, 9], [50, 9.8], [38, 9.4]];
  const rest = [
    [29, 10.8], [21.4, 13], [13.8, 15.6], [8, 18.4], [4.8, 21.4], [3.2, 24.4], [2.6, 27], [2.8, 29.4], [1, 32], [-2.8, 34.8], [-5.6, 37.8], [-6.4, 40.8], [-8, 43],
    [-14, 43.4], [-20, 43.4], [-24.8, 43], [-25.8, 41], [-22, 39.2], [-18, 37.6], [-14.4, 35.6], [-11, 32.6], [-7.8, 29.2], [-7.2, 26.6], [-8.6, 23.8], [-12, 21], [-16.4, 18.8], [-20, 16.8],
    [-25, 17], [-32, 15.4], [-38.8, 11.8], [-44, 6.8], [-48.4, 1.4], [-53, -3], [-58, -5.4],
    ...jaw(chin), ...jaw(gum), ...hd(lip),
  ];
  const core = [...hd(upper), ...nape, ...back, ...under, ...rest];
  // ほ: ほねを 16本 おうぎの ように ならべ、さきを なみうつ まくで つなぐ。かたから ゆるく 立ちあがり、上は 広く、こしの うしろまで つづく（まんまるに すると 半円の 板を さした ように 見える）
  const tall = [[-36, 0.6], [-33.4, 2.4], [-29.4, 7.4], [-25.4, 15], [-21.4, 22.6], [-17, 28.4], [-11, 32.8], [-6, 34.6], [2, 34.8], [9, 33.4], [15, 30], [20, 25.4], [24.6, 20.6], [29, 16.4], [34, 13]];
  const spines = Array.from({ length: 16 }, (_, i) => {
    const x = -33 + i * 3.98;
    const y = look(back, x);
    const h = look(tall, x);
    const lean = ((x + 8) * 0.14 + Math.sin(i * 2.3) * 0.5) * Math.min(1, h / 26);
    return [[x - lean * 0.12, y + 3], [x + lean * 0.12, y - h * 0.3], [x + lean * 0.5, y - h * 0.66], [x + lean, y - h - Math.sin(i * 1.7) * 0.55]];
  });
  const sail = [];
  spines.forEach(([, , , q], i) => {
    if (i) { const o = spines[i - 1][3]; sail.push([(o[0] + q[0]) / 2, (o[1] + q[1]) / 2 + 0.35 + 0.45 * hash(i, 3, 5)]); }
    sail.push([q[0], q[1] - 0.3]);
  });
  // しっぽの ひれは ずっと 高い まま、さいごの 4ぶんの1だけで ほそく なる（とちゅうから ほそく すると ふつうの とがった しっぽに 見える）
  const fin = [[33.4, -14], [38.8, -11.8], [46, -11], [56, -11.6], [66, -14], [75, -18.6], [83, -24.8], [90, -31.4], [96.4, -37.4], [101.8, -42], [105.6, -44.8], [107.8, -44.8]];
  const keel = [[107.4, -41.6], [106.2, -34.4], [103.2, -23.8], [97.6, -12.4], [89, -2.8], [78.6, 5.8], [68, 11.4], [56, 13.2], [46, 12.2], [37, 10.4]];
  const outline = [...hd(upper), ...nape, ...sail, ...fin, ...keel, ...rest];
  // しっぽの ほねから 上（と 下）へ のびる ほそい ほね。うしろへ かたむき、1本ずつ すこし ちがう
  const c = [resample(back.slice(6), 30), resample(fin, 34), resample(under.slice().reverse(), 24), resample(keel.slice().reverse(), 26)];
  const rays = [
    ...Array.from({ length: 26 }, (_, i) => { const [a, b] = [c[0][i + 2], c[1][i + 5]]; return [a, [(a[0] + b[0]) / 2 - 0.3, (a[1] + b[1]) / 2], b]; }),
    ...Array.from({ length: 16 }, (_, i) => [c[2][i + 4], c[3][i + 7]]),
  ];
  const nearArm = blob([...chain([[-37.4, 1, 7.6], [-31.4, 14, 5]], 2), ...chain([[-31.4, 14.4, 4.9], [-37.4, 20, 4.7], [-44, 23.4, 3.1]], 1.6),
    ...chain([[-43.6, 23, 3], [-48, 22.6, 2.4], [-50, 23, 2]], 0.8), ...chain([[-44, 24, 2.7], [-48, 28, 1.8], [-50, 30.8, 1.4]], 0.8), ...chain([[-43.2, 24.6, 2.6], [-44.6, 29.6, 1.7], [-45.2, 32.6, 1.35]], 0.8)], { step: 0.7 });
  const farArm = blob([...chain([[-43, 1, 6], [-51.4, 9.6, 4.2], [-60.4, 11, 2.8]], 1.6),
    ...chain([[-60.4, 10.8, 2.6], [-64, 10.2, 2], [-65.8, 10.6, 1.7]], 0.8), ...chain([[-60.4, 11.4, 2.3], [-64.8, 14.2, 1.55], [-66.8, 16.6, 1.2]], 0.8), ...chain([[-60, 12, 2.2], [-62, 16.4, 1.45], [-62.8, 19.2, 1.15]], 0.8)], { step: 0.7 });
  // むこうの 足も 手前と 同じ 長さの ゆびを 3本 ひらく（みじかいと つめの ついた かたまりに 見える）
  const farLeg = blob([...chain([[6, 4, 10], [8, 16, 7], [15, 22.6, 5.2], [22.4, 29.6, 3], [25, 39.4, 2.5]], 2.4),
    ...chain([[24.6, 38.2, 2.3], [16.6, 36.3, 1.7], [9.2, 36.9, 1.3]], 0.6), ...chain([[25, 39.6, 2.3], [17.6, 40.4, 1.7], [8.4, 41.2, 1.4]], 0.6), ...chain([[25.4, 40, 2.4], [21.4, 43.6, 1.7], [15, 44.9, 1.3]], 0.6)], { step: 0.8 });
  const toe2 = blob(chain([[-11, 35.4, 2.4], [-16, 36.4, 1.9], [-20.6, 37.4, 1.5]], 1), { step: 0.6 });
  const toe4 = blob(chain([[-9, 39.4, 2.4], [-11.4, 42.4, 2.1], [-15.6, 44, 1.7], [-17.6, 44.4, 1.5]], 1), { step: 0.6 });
  return { hd, jaw, back, tall, core, outline, spines, rays, nearArm, farArm, farLeg, toe2, toe4 };
})();
const SPINO_TOP = [[-99, -24], [-65, -26], [-58, -21.4], [-52, -18.2], [-46, -15.4], [-40, -13.3], [-33, -11.2], [-24, -9.8], [-15, -9.4], [0, -8.8], [12, -7], [24, -3.6], [36, 0], [50, 2.4], [62, 3], [74, 0.8], [84, -4.2], [92, -12], [98, -21], [102, -31], [106, -41]];
const SPINO_LOW = [[-99, 1], [-74, -1], [-64, -3], [-56, -4], [-49, 1], [-44, 7], [-38, 12], [-24, 17], [10, 14], [30, 10], [50, 9.8], [64, 9], [76, 5.8], [86, -0.6], [93.4, -9], [99, -19], [103, -30], [107, -41]];
const SPINO_SKIN = ['#2f3d42', '#566a6c', '#a19d82', '#eadfc0'].map(hex);
function spinoSkin(x, y) {
  const top = look(SPINO_TOP, x);
  const n = noise(x / 6, y / 5, 81);
  // せなかの 線より 上は ほ・ひれ。さかいは ぼかす（きれいな 線で 分けると はりつけたように 見える）
  const up = top - y + (n - 0.5) * 5 - 6 * (1 - ramp(x, -37, -32)); // くびには ほの 色を 出さない
  if (up > 5) return finSkin(x, y, up);
  const low = look(SPINO_LOW, x);
  const v = (y - top) / Math.max(3, low - top);
  const w = clamp(v + (n - 0.5) * 0.26);
  let c = w < 0.32 ? mix(SPINO_SKIN[0], SPINO_SKIN[1], w / 0.32) : w < 0.62 ? mix(SPINO_SKIN[1], SPINO_SKIN[2], (w - 0.32) / 0.3) : mix(SPINO_SKIN[2], SPINO_SKIN[3], ramp(w, 0.62, 0.92));
  const leg = ramp(x, y > 14 ? -40 : -19, y > 14 ? -36 : -14) * (1 - ramp(x, 22, 30)) * ramp(y, 0, 13);
  c = mix(c, mix(hex('#7f887d'), hex('#4f5955'), ramp(y, 14, 38)), leg * 0.92);
  const band = ramp(noise((x + (y - top) * 0.25 + noise(x / 7, y / 6, 83) * 8) / 5, y / 18, 82), 0.48, 0.62) * (1 - ramp(v, 0.35, 0.9)) * (x > -66 ? 1 : 0.45);
  c = mix(c, [32, 40, 44], band * 0.7);
  if (x < -64) c = mix(c, [84, 92, 88], ramp(noise(x / 2.8, y / 2.2, 85), 0.46, 0.7) * 0.5); // あごにも まだら（白い 板に 見えない ように）
  if (x > 34 && y > low) c = mix(c, [122, 104, 78], ramp(y - low, 0, 3) * 0.7); // しっぽの 下の ひれ
  return up > -1 ? mix(c, finSkin(x, y, 5), ramp(up, -1, 5)) : c;
}
// ほと しっぽの ひれ。up = せなかからの 高さ。下は せなかと 同じ 色で つながり、上へ 黄土色 → れんが色。もようは ほねに そって たてに きれぎれ
function finSkin(x, y, up) {
  const tall = x < 34 ? look(SPINO.tall, x) : look([[34, 13], [42, 11.6], [56, 14], [74, 18], [88, 20], [100, 12]], x);
  const u = clamp(up / Math.max(14, tall) + (noise(x / 6, y / 7, 91) - 0.5) * 0.3);
  const c = u < 0.26 ? mix([62, 76, 78], [160, 122, 78], ramp(u, 0.04, 0.26)) : u < 0.6 ? mix([160, 122, 78], [186, 92, 50], (u - 0.26) / 0.34) : mix([186, 92, 50], [128, 50, 36], ramp(u, 0.6, 1));
  const spot = ramp(noise((x - (x + 14) * up * 0.004) / 4.4 + noise(x / 5, y / 6, 93) * 1.5, y / 13, 92), 0.5, 0.63);
  return mix(c, [44, 40, 42], spot * 0.72 * ramp(up, 3, 9));
}
// 円すいの まっすぐな 歯（スピノサウルスの なかまは うしろへ そらない）: [場所, 長さ, 先の ずれ]。
// 数を へらして 間も 長さも ばらばらに し、上と 下を たがいちがいに かみあわせる（同じ 長さで ならべると 白い くしに 見える）
const SPINO_UP = [[2.3, 2.5, 0.2], [4.6, 4.5, -0.3], [9.7, 2, 0.2], [12.4, 4.4, 0.1], [16.4, 3, 0.4], [20.2, 1.7, 0.3]];
const SPINO_DN = [[2.9, 3, -0.3], [6.6, 4.4, 0.2], [10.8, 2.2, 0.3], [14.6, 3.2, 0], [18.6, 1.8, 0.2]];
function spinoMouth(ctx) {
  const { hd, jaw } = SPINO;
  const lipAt = (x) => look([[2, 1], [4.6, 0.9], [6.8, -0.7], [8.8, 0.4], [12, 1.9], [15, 2.2], [18.6, 1.9], [22.4, 2.5]], x);
  const gumAt = (x) => look([[1.8, 2.6], [6, 3], [14, 3.1], [18, 3.3], [22, 3.7]], x);
  // 口の おくは くらく（歯が うき出て するどく 見える）。まえの ふちは へこんで、そこから 先は むこうの 白が 見える
  shape(ctx, [...hd([[8.6, -0.4], [16, 1], [26, 3.4]]), ...jaw([[24, 5], [16, 5], [7.4, 4.6], [10.6, 2.4]]), ...hd([[11.8, 3.4]])], lgrad(ctx, ...hd([[9, 3]])[0], ...hd([[23, 3]])[0], ['#7c3f38', '#512421', '#260f0f']), 'rgba(40,16,12,0.7)', 0.28);
  shape(ctx, jaw([[8, 4.6], [9.4, 2.7], [12.8, 1.9], [17, 2], [21.6, 2.7], [21.6, 5.4], [9, 5.6]]), lgrad(ctx, ...jaw([[12, 1.6]])[0], ...jaw([[12, 5]])[0], ['#a9675c', '#6d3a34']), 'rgba(60,24,20,0.7)', 0.26);
  const bone = ['#8c6c48', '#d8c496', '#f3ead0'];
  const row = (to, base, list, d) => {
    for (const [x, l, k] of list) tooth(ctx, to([[x, base(x)]])[0], to([[x + k, base(x) + d * (0.5 + l)]])[0], 1.05 + l * 0.2, 0.1, bone);
    // はぐき: 歯の 根もとで もりあがり、歯の 間は くちびるに かくれる
    for (const [x, l] of list) {
      const w = 0.6 + l * 0.12;
      shape(ctx, to([[x - w, base(x - w) - d * 0.5], [x - w * 0.6, base(x) + d * 0.5], [x, base(x) + d * 0.72], [x + w * 0.6, base(x) + d * 0.5], [x + w, base(x + w) - d * 0.5]]), '#80504a', 'rgba(60,28,22,0.45)', 0.14);
    }
  };
  row(hd, lipAt, SPINO_UP, 1);
  row(jaw, gumAt, SPINO_DN, -1);
}
export const spinosaurus = {
  group: 'spino', level: 1, similar: ['baryonyx', 'tyrannosaurus', 'dimetrodon'],
  box: [-99, -46.5, 109, 48],
  draw(ctx) {
    const { hd, jaw, core, outline, spines, rays, nearArm, farArm, farLeg, toe2, toe4 } = SPINO;
    const at = (p, ...r) => [...hd([p])[0], ...r];
    const edge = '#23231e';
    const nail = ['#75684e', '#3f3628', '#1f1a13'];
    groundShadow(ctx, -28, 30, 43.2);
    for (const p of [[[9.6, 36.8], [6.6, 37], [4.2, 38.8]], [[8.8, 41.1], [6, 41.3], [3.6, 43.2]], [[15.4, 44.8], [12.8, 45], [10.6, 46.6]]]) talon(ctx, p, 2.1, nail);
    for (const p of [[[-65.2, 10.2], [-70.6, 9.4], [-75.2, 14.6]], [[-66.6, 16.2], [-68.8, 18.6], [-69.2, 22]], [[-62.8, 18.8], [-64, 21.4], [-63.4, 24.4]]]) talon(ctx, p, p[2][0] < -72 ? 3.8 : 2.3, nail);
    talon(ctx, [[-20.2, 37.4], [-23.2, 37.8], [-25.6, 39.6]], 2.3, nail);
    for (const [k, l] of [['spFarLeg', farLeg], ['spFarArm', farArm], ['spToe2', toe2]]) {
      const R = relief(k, l, { cell: 1, lit: k === 'spToe2' ? 0.86 : 0.76, seed: 94, grain: 0.05, under: '#30352f', skin: (x, y) => (k === 'spFarLeg' ? mix([112, 119, 108], [76, 84, 78], ramp(y, 14, 38)) : [104, 110, 98]), dark: k === 'spFarLeg' ? [[2, 12, 16, 13, 0, 0.6]] : [] });
      R(ctx);
      ink(ctx, R.P, edge, 0.2, 0.5);
    }
    spinoMouth(ctx);
    talon(ctx, [[-24.6, 41.2], [-28.2, 41.2], [-31, 43.4]], 2.9, nail);
    const B = relief('spBody', outline, {
      core, soft: 1.4, cell: 1.04, skin: spinoSkin, seed: 95, lit: 1.14, grain: 0.055, under: '#5a4c40', fine: [[...hd([[13, 0]])[0], 20, 0.72]],
      bumps: [
        [-6, 6, 17, 10, -42, 4.6], [7, 8, 14, 6, -40, 2.4], [-13.6, 15, 5, 4.4, 30, 2], [-1, 19.6, 7.6, 4, 62, 2], // もも・ひざ・ふくらはぎ
        [-31, 0, 13, 7, -50, 3.4], [-41, 4, 7, 8, 0, 2.4], [-52, -13, 12, 5, 28, 2.6], [-52, -7, 9, 3.6, 38, 1.8], // かた・むね・くび
        [-22, 3, 12, 10, 0, 1.4], [42, 5, 26, 4, 3, 1.4],
        at([25.4, 0], 4.6, 8, 6, 2.6), at([14, -2], 5, 2.2, 0, -1.4), at([18, -7.2], 3, 2.2, 0, 1.6), at([3, -2.4], 4, 3, 0, 1.4), at([21, -7.4], 3.6, 1.7, 8, 1.8), at([20.6, -4.4], 3, 2, 0, -1.2), at([18, 9], 9, 3, 14, 1.4),
      ],
      lines: [
        [[[12, -5], [8, 5], [0, 14]], 1.8, -1.2], [[[24, 2], [18, 9], [10, 14]], 1.5, -0.9], [[[-56, -18.4], [-49.6, -12], [-44, -4]], 1.5, -0.9],
        ...[-29, -24.6, -20].map((x, i) => [[[x + 3, -4 + i], [x + 1, 3], [x - 0.6, 11]], 1.3, -0.5]), [[[28, 4], [46, 6.2], [64, 6], [80, 1], [92, -10]], 1.2, -0.7],
        [hd([[28.6, -5], [29.6, 0], [28.4, 6]]), 1.3, -1],
        ...spines.map((q) => [q, 0.9, 0.62]), // ほの ほねの すじ
      ],
      laps: [[[[-17.6, 13.4], [-18, 6], [-14, -2], [-7, -9]], 4, 7]],
      dark: [[-34, 12, 11, 8, 0, 0.34], [-58, -6, 9, 6, 20, 0.3], [30, 8, 22, 5, 0, 0.2]],
    });
    B(ctx);
    ink(ctx, B.P, edge, 0.22, 0.62);
    // まくを すかして 見える ほね
    for (const q of spines) taper(ctx, q, 'rgba(236,200,148,0.34)', 0.6, 0.05);
    for (const l of rays) taper(ctx, l, 'rgba(232,206,158,0.36)', 0.5, 0.05);
    taper(ctx, jaw([[9, 6.2], [15, 6.8], [21, 7]]), 'rgba(60,48,32,0.28)', 0.4);
    // くちびるの 上の 小さな あな（ワニと 同じ しんけいの あな。長い 線を ひくと 口が わらって 見える）
    for (const [x, y] of [[2, -1], [3.8, -1.7], [5.7, -2.3], [8.2, -1.6], [10.4, -0.5], [13, 0.3], [15.8, 0.4]]) shape(ctx, ell(...hd([[x, y]])[0], 0.36, 0.28, 8), 'rgba(24,28,28,0.6)', null);
    taper(ctx, hd([[24.6, 3.4], [26.2, 4.8], [26.6, 6.6]]), 'rgba(40,26,14,0.6)', 0.5);
    shape(ctx, hd([[12, -4], [13, -4.8], [14.2, -4.5], [13.4, -3.6]]), '#1a150e', null);
    spinoEye(ctx, hd([[20.8, -5.6]])[0]);
    talon(ctx, [[-17.2, 44.2], [-20.2, 44.4], [-22.4, 46.2]], 2.6, nail);
    const T = relief('spToe4', toe4, { cell: 0.8, seed: 97, skin: () => [104, 111, 98], fade: [[-8, 38, 5]] });
    T(ctx);
    ink(ctx, T.P, edge, 0.25, 0.6, [[-8, 38, 6.5]]);
    // 手: みじかく ふとい おやゆびに とくべつに 大きい かぎづめ、あとの 2本は ほそい
    for (const [p, w] of [[[[-49.4, 22.6], [-56, 21.4], [-61, 28]], 4.5], [[[-49.8, 30.4], [-52, 33.2], [-52.2, 37]], 2.7], [[[-45.1, 32.2], [-46.4, 35], [-45.8, 38.6]], 2.6]]) talon(ctx, p, w, nail);
    const A = relief('spNearArm', nearArm, { cell: 0.85, seed: 96, lit: 1.1, grain: 0.055, skin: (x, y) => mix([112, 121, 110], [178, 170, 140], ramp(y, 2, 24)), fade: [[-37.8, -3.6, 10]], bumps: [[-36, 6, 8, 4, 66, 2], [-36, 18.6, 6.4, 3.4, -35, 1.6]], lines: [[[[-37, 13], [-33.6, 15.4], [-31, 19]], 1, -0.7]] });
    A(ctx);
    ink(ctx, A.P, edge, 0.22, 0.6, [[-37.8, -3.6, 11.6]]);
  },
};
function spinoEye(ctx, [x, y]) {
  shape(ctx, ell(x, y, 1.7, 1.3, 16), 'rgba(24,20,12,0.85)', null);
  shape(ctx, ell(x, y + 0.1, 1.1, 0.98, 16), '#a47a24', '#140e08', 0.2);
  shape(ctx, ell(x - 0.1, y + 0.1, 0.5, 0.8, 14), '#0d0906', null);
  shape(ctx, ell(x - 0.45, y - 0.25, 0.21, 0.19, 8), 'rgba(255,255,255,0.9)', null);
  // まゆの ほねは まえへ さげて 目に かぶせる（まるい 目は やさしく 見える）
  taper(ctx, [[x - 2.9, y + 0.3], [x - 1, y - 0.75], [x + 1.1, y - 1.3], [x + 3, y - 1.1]], '#1c1810', 1);
}

export const SPECIES = { spinosaurus, triceratops };
// 3つめの 数は 番号を 出す がわ（1 = 右、-1 = 左）。線が 目・歯・うでの つめを よこぎらない がわに した
export const MARK_POINTS = {
  spinosaurus: [[-2, -30, 1], [-88.4, -20.4, -1], [68, -7, 1], [-2, 21, 1]],
  triceratops: [[-65.6, -19, -1], [-63.6, 3.8, -1], [-22, -26, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
