// catalog/sea27.js — うみの ずかん画（v0.57.0 で 足す 分）: クロメバル・イサキ・クエ・キンギョハナダイ。きまりは catalog/sea.js の 先頭。
// - 4種とも 描く 前に 写真で 体の 比を はかった（文だけで 描くと ずんぐりした べつの 魚に なる ため）。比は 種類ごとの コメントに のこす。写真は なぞらず、アプリにも 入れない
// - 点は どれも「よこむき・口さきが x = 0・からだの じくが y = 0」で 決め、さいごに かたむきと 場所を まとめて かける（比を 写真と くらべやすい）
// - からだと 尾は 1本の りんかくで ぬる。せびれ・しりびれは からだの うしろから 出し、つけねで からだの 色へ ぼかす（べつの 形を のせると シールに 見えた）

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, resample, snake,
} from '../draw.js';
import { edgeY } from './sea.js';

// ---------- 部品 ----------

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// よこむきで 決めた 点を、せぼねの まがり（bend）→ かたむき deg（プラスで 頭が 上）→ 場所 の じゅんに うつす
function pose({ deg = 0, x: ox = 0, y: oy = 0, bend = () => 0, cx = 0 } = {}) {
  const c = Math.cos((deg * PI) / 180);
  const n = Math.sin((deg * PI) / 180);
  const at = (p) => {
    const [x, y] = [p[0] - cx, p[1] + bend(p[0])];
    return [x * c - y * n + ox, x * n + y * c + oy, ...(p[2] ? [1] : [])];
  };
  const all = (list) => list.map(at);
  all.at = at;
  return all;
}

// せなかの 線と おなかの 線から からだの 座標を 作る。at(x, v) = v が 0（せなか）〜1（おなか）の 点、line(v) = 頭から 尾への 線
function frame(top, bot, put) {
  const T = resample(top, 80);
  const B = resample(bot, 80);
  // うろこ 1まいごとに 線の 上を さがすと おそいので、x を 0.5 ごとに 区切った 表を 先に 作る
  const [x0, x1] = [Math.max(T[0][0], B[0][0]), Math.min(T[79][0], B[79][0])];
  const n = Math.ceil((x1 - x0) * 2);
  const table = [T, B].map((L) => Float64Array.from({ length: n + 2 }, (_, i) => edgeY(L, Math.min(x1, x0 + i / 2))));
  const ys = (x) => {
    const u = clamp(x - x0, 0, x1 - x0) * 2;
    const i = Math.floor(u);
    return table.map((L) => L[i] + (L[i + 1] - L[i]) * (u - i));
  };
  const at = (x, v) => {
    const [a, b] = ys(x);
    return put.at([x, a + (b - a) * v]);
  };
  const line = (v, x0, x1, n = 24) => Array.from({ length: n }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    return at(x, typeof v === 'function' ? v(x) : v);
  });
  // りんかくは 3つに 1つの 点で 足りる（なめらかに つなぐので 形は かわらず、ふちの かげを かさねて 描くのが 速い）
  const thin = (L) => L.filter((_, i) => i % 3 === 0 || i === 79).map(put.at);
  return { at, ys, line, T, B, top: thin(T), bot: thin(B) };
}

// 線の 上の x0〜x1 を n 点に（ひれの つけねを からだの ふちに そわせる）。dy = からだの 中へ しずめる 量
const along = (line, x0, x1, n, dy = 0) => Array.from({ length: n }, (_, i) => {
  const x = x0 + ((x1 - x0) * i) / (n - 1);
  return [x, edgeY(line, x) + dy];
});

// ぼんやりした 光や かげの 線（ふちを ぼかす。だんが 見えない ように こまかく かさねる）
function glow(ctx, line, w, rgb, alpha, n = Math.max(6, Math.ceil(alpha * 24))) {
  for (let k = 1; k <= n; k++) stroke(ctx, line, `rgba(${rgb},${(alpha / n).toFixed(4)})`, (w * k) / n);
}

// 顔の しわ・えらの 線: 両はしが 細く きえる ぼんやりした 線（glow は はしが まるく 切れて、きずに 見えた）
function crease(ctx, line, w, rgb, alpha, n = 8) {
  const L = resample(line, 24);
  const W = L.map((_, i) => Math.sin((PI * (i + 0.6)) / 24.2) ** 0.7);
  for (let k = 1; k <= n; k++) shape(ctx, snake(L, W.map((v) => (v * w * k) / n), 24).outline, `rgba(${rgb},${(alpha / n).toFixed(4)})`, null);
}

// ふちへ むかって くらく なる まるみ（1だんの こさを 0.03 までに する。1だんが こいと ふちに 平行な 線が 見える）
function softEdge(ctx, pts, wide, dark, rgb = '0,0,0', n = Math.ceil(dark * 34)) {
  within(ctx, pts, () => {
    for (let i = 1; i <= n; i++) shape(ctx, pts, null, `rgba(${rgb},${(dark / n).toFixed(4)})`, (wide * 2 * i) / n);
  });
}

// ふちの 線: 太さが 少しずつ かわる 1本の 線。両はしは 細く きえる（どこも 同じ 太さだと 切りぬいた シールに 見える）
function rim(ctx, line, w, color, ends = 0.25) {
  const L = resample(line, 60);
  const W = L.map((_, i) => w * (0.82 + 0.18 * Math.sin(i * 0.31)) * Math.min(1, ends + Math.min(i, 59 - i) / 9));
  shape(ctx, snake(L, W, 60).outline, color, null);
}

// ぼかした だ円（光・かげ・もよう）
function haze(ctx, x, y, rx, ry, rgb, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${alpha})`, `rgba(${rgb},${alpha * 0.72})`, `rgba(${rgb},${alpha * 0.25})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// やわらかい すじの ひれ。base・tip は 同じ むきに ならべる。つけねには 線を 引かず、からだの 色（root）を ひれの 中へ ぼかす ＝ からだから 生えて 見える。
// すじは 先で 2つに 分かれる（写真の どの 魚も そう）。bow = すじの まがり、seam = 前の ふちに 線を 引かない（とげの ひれと ひと続きに する）、saw = ふちの 小さな でこぼこ、open = つけねの どこから 色を つけるか（むなびれ 用）
function rayFin(ctx, base, tip, { fill, root = null, rootW = 6, n = 14, ray = 'rgba(0,0,0,0.3)', rayW = 0.45, light = null, edge = null, edgeW = 0.55, bow = 0, saw = 0.24, rimW = 0, rimRgb = '0,0,0', rimA = 0.4, open = 0, seam = false }) {
  const B = resample(base, n);
  const T = resample(tip, n);
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(T[i]);
    if (i < n - 1) out.push(mix(mix(T[i], T[i + 1], 0.5), mix(B[i], B[i + 1], 0.5), (saw * 1.4) / Math.max(4, Math.hypot(T[i][0] - B[i][0], T[i][1] - B[i][1]))));
  }
  const pts = [...B, ...out.slice().reverse()];
  shape(ctx, pts, fill, null);
  within(ctx, pts, () => {
    if (rimW) glow(ctx, T, rimW * 2, rimRgb, rimA, 14);
    if (root) glow(ctx, B, rootW * 2, root, 0.95, 16);
    for (let i = 0; i < n; i++) {
      const m = mix(B[i], T[i], 0.55);
      const mid = [m[0] - (T[i][1] - B[i][1]) * bow, m[1] + (T[i][0] - B[i][0]) * bow];
      const a = mix(B[i], mid, 0.12 + open);
      if (light && i < n - 1) {
        const m2 = mix(mid, mix(B[i + 1], T[i + 1], 0.55), 0.5);
        stroke(ctx, [mix(a, m2, 0.35), m2, mix(T[i], T[i + 1], 0.5)], light, rayW * 1.7);
      }
      const f = mix(mid, T[i], 0.3);
      stroke(ctx, [a, mid, f], ray, rayW);
      for (const d of [-1, 1]) stroke(ctx, [f, mix(T[i], T[clamp(i + d, 0, n - 1)], 0.24)], ray, rayW * 0.72);
    }
  });
  if (edge) stroke(ctx, [...(seam ? [] : [mix(B[0], T[0], open)]), ...out, mix(B[n - 1], T[n - 1], open)], edge, edgeW);
  return pts;
}

// とげの ある ひれ。とげは 1本ずつ 先が とがり、まくは とげの すぐ うしろで 深く へこんで、つぎの とげの 前を のぼる（写真の 形。まん中で へこませると のこぎりの 歯に 見えた）
function spinyFin(ctx, base, tips, { fill, root = null, rootW = 6, spine, spineW = 1.1, notch = 0.4, edge, edgeW = 0.5, light = null, lean = 0.02, rimRgb = null, rimA = 0.4, rimW = 4, over = null }) {
  const n = tips.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const [b, t] = [base[i], tips[i]];
    out.push([t[0], t[1], 1]);
    if (i < n - 1) {
      out.push(mix(mix(t, b, notch), mix(tips[i + 1], base[i + 1], notch), 0.2));
      out.push(mix(mix(t, b, notch * 0.72), mix(tips[i + 1], base[i + 1], notch * 0.62), 0.66));
    }
  }
  const end = base[base.length - 1];
  const pts = [...base, ...(base.length > n ? [mix(end, tips[n - 1], 0.12)] : []), ...out.slice().reverse()];
  shape(ctx, pts, fill, null);
  within(ctx, pts, () => {
    if (rimRgb) glow(ctx, out, rimW * 2, rimRgb, rimA, 12);
    over?.();
    if (root) glow(ctx, base, rootW * 2, root, 0.95, 16);
    if (light) for (let i = 0; i < n - 1; i++) stroke(ctx, [mix(mix(base[i], tips[i], 0.25), mix(base[i + 1], tips[i + 1], 0.25), 0.4), mix(mix(base[i], tips[i], 0.7), mix(base[i + 1], tips[i + 1], 0.7), 0.4)], light, 0.9);
  });
  stroke(ctx, out, edge, edgeW);
  for (let i = 0; i < n; i++) {
    const [b, t] = [mix(base[i], tips[i], 0.1), tips[i]];
    const d = [(t[1] - b[1]) * lean, -(t[0] - b[0]) * lean];
    shape(ctx, snake([b, [(b[0] + t[0]) / 2 - d[0], (b[1] + t[1]) / 2 - d[1]], t], [spineW * 0.7, spineW, 0.12], 14).outline, spine, null);
  }
  return pts;
}

// 点が 多角形の 中に あるか。うろこは 1まいずつ これで えらぶ（くりぬいて 描くより 速く、はしの うろこも 切れない）
function inside(poly, [x, y]) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[ax, ay], [bx, by]] = [poly[i], poly[j]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) ok = !ok;
  }
  return ok;
}

// うろこの 位置は なんど 描いても 同じなので、1かいめに 計算して おぼえて おく（たねの 番号ごと）
const placed = new Map();
const once = (key, make) => {
  if (!placed.has(key)) placed.set(key, make());
  return placed.get(key);
};

// うろこ: からだの 線に そって area の 中に ならべる（よぶ がわで からだの 形に くりぬいて おく）。1まいずつ こさを 3だんに ばらつかせ、ところどころ 消す（同じ 弧を しきつめると れんがの かべや あみに 見えた）
function scaleRows(ctx, area, at, { x0, x1, rows, size, rgb, a = 0.3, light = null, width = 0.35, seed = 1, drop = 0.1, v0 = 0, v1 = 1 }) {
  const bins = once(seed, () => {
    const rnd = seeded(seed);
    const list = [[], [], []];
    for (let j = 0; j < rows; j++) {
      const v = v0 + ((v1 - v0) * (j + 0.5)) / rows;
      for (let x = x0 + (j % 2 ? size / 2 : 0); x < x1; x += size) {
        if (rnd() < drop) continue;
        const p = at(x + (rnd() - 0.5) * size * 0.12, v);
        if (!inside(area, p)) continue;
        const q = at(x + 1, v);
        const o = at(x, v);
        list[Math.floor(rnd() * 3)].push([p[0], p[1], Math.atan2(q[1] - o[1], q[0] - o[0])]);
      }
    }
    return list;
  });
  const pass = (list, r, half, back, style, w) => {
    ctx.beginPath();
    for (const [x, y, d] of list) {
      const [cx, cy] = [x - Math.cos(d) * back, y - Math.sin(d) * back];
      ctx.moveTo(cx + r * Math.cos(d - half), cy + r * Math.sin(d - half));
      ctx.arc(cx, cy, r, d - half, d + half);
    }
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  bins.forEach((b, i) => {
    if (light) pass(b, size * 0.5, 0.8, size * 0.22, `rgba(${light},${(0.25 + i * 0.2).toFixed(2)})`, width * 1.4);
    pass(b, size * 0.56, 1.1, 0, `rgba(${rgb},${(a * (0.55 + i * 0.225)).toFixed(3)})`, width);
  });
}

const OCT = Array.from({ length: 8 }, (_, k) => [1.03 * Math.cos((k * PI) / 4 + 0.39), 1.03 * Math.sin((k * PI) / 4 + 0.39)]);
// うろこ 1まいずつの 色で できた もよう。amount(x, v) = 0〜1 の こさ。ふちが うろこの 大きさで ざらざらに なり、ぬった だ円よりも はだに なじむ（写真 01・11）
function scaleTone(ctx, area, at, { x0, x1, rows, size, rgb, a, amount, seed = 1, v0 = 0.01, v1 = 0.99, spread = 0.35, rx = 0.62, ry = 0.56 }) {
  const bins = once(seed, () => {
    const rnd = seeded(seed);
    const list = [[], [], [], []];
    for (let j = 0; j < rows; j++) {
      const v = v0 + ((v1 - v0) * (j + 0.5)) / rows;
      for (let x = x0 + (j % 2 ? size / 2 : 0); x < x1; x += size) {
        const k = amount(x, v);
        const m = k + (rnd() - 0.5) * spread;
        if (k < 0.03 || m < 0.14) continue;
        const p = at(x, v);
        if (!inside(area, p)) continue;
        const q = at(x + 1, v);
        list[Math.min(3, Math.floor(m * 4))].push([p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0])]);
      }
    }
    return list;
  });
  bins.forEach((b, i) => {
    ctx.beginPath();
    for (const [x, y, d] of b) { // 小さいので 8角形で 足りる（だ円だと 1000まいで おそい）
      const [c, n] = [Math.cos(d) * size, Math.sin(d) * size];
      for (let k = 0; k < 8; k++) ctx[k ? 'lineTo' : 'moveTo'](x + OCT[k][0] * rx * c - OCT[k][1] * ry * n, y + OCT[k][0] * rx * n + OCT[k][1] * ry * c);
      ctx.closePath();
    }
    ctx.fillStyle = `rgba(${rgb},${(a * (i + 0.8) / 3.8).toFixed(3)})`;
    ctx.fill();
  });
}

// ぼんやりした まだら（[x, v, よこ, たて（v の はば）, こさ] の かさなり）を こさの 関数に
const clouds = (list) => (x, v) => {
  let m = 0;
  for (const [cx, cv, rx, rv, k] of list) {
    const d = ((x - cx) / rx) ** 2 + ((v - cv) / rv) ** 2;
    if (d < 1) m = Math.max(m, k * (1 - d) ** 0.7);
  }
  return m;
};

// 目: こうさいに うちから そとへの 色、上は まぶたの かげで くらい。光は 小さく 1つ（白い わで かこむと まんがの 目に なる）
function fishEye(ctx, x, y, r, { iris, pr = 0.6, socket = '0,0,0', socketA = 0.3, ring = 'rgba(0,0,0,0.65)', ringW = 0.1, look = 0 }) {
  for (let i = 1; i <= 10; i++) disc(ctx, x, y, r * (1 + i * 0.035), `rgba(${socket},${(socketA / 10).toFixed(4)})`);
  disc(ctx, x, y, r, rgrad(ctx, x, y + r * 0.15, r, iris, x, y + r * 0.15, r * pr * 0.8), ring, r * ringW);
  within(ctx, ell(x, y, r, r, 18), () => {
    ctx.fillStyle = vgrad(ctx, y - r, y + r, ['rgba(0,0,0,0.42)', 'rgba(0,0,0,0.05)', 'rgba(255,255,255,0.14)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    disc(ctx, x + look * r, y, r * pr, rgrad(ctx, x, y + r * 0.3, r * pr * 1.3, ['#1d2026', '#07080a', '#050506']));
  });
  disc(ctx, x - r * 0.26, y - r * 0.3, r * 0.14, 'rgba(255,255,255,0.88)');
}

// ---------- クロメバル ----------
// はかった 写真: 01（真横・りんかく）・11（せびれを 立てた すがた・まだら）・04（黒い からだと 黒い ひれの 色）・03（ほおの きん色）。07〜09 の だいだい色の 魚は 色を 使わない。
// 全長を 1 として、からだの 高さ 0.32、頭 0.295、目の まんなか 0.125・さしわたし 0.08〜0.09（頭の 3わり。せなかの ふちに ほとんど つく）、
// せびれ 0.30〜0.79（とげ 13本 0.30〜0.60、いちばん 長い とげ 0.115、うしろの まるい ところ 0.13）、しりびれ 0.56〜0.76、尾の つけね 0.09、尾の 高さ 0.19・うしろは ほぼ まっすぐ。
// 口は 45〜50度の ななめで、とじても 下あごの 先が 前に のこる。海の 中では 頭を 上に むけて うく ので、そこに ねそべる カサゴと すがたを 分けた
const RF_TOP = [[5, -8.8], [9, -11.6], [15, -15.6], [23.6, -19.8], [34, -23.8], [44, -27], [56, -29.3], [70, -29.2], [86, -26.4], [101, -21.4], [115, -14.6], [126, -8], [134, -3.6], [141, -1.4], [147, -1.2]];
const RF_BOT = [[0.4, -5.4], [2.6, -0.4], [7.6, 5.2], [14.6, 10.4], [26, 16.6], [39, 21.6], [54, 24.4], [72, 25.2], [91, 24.8], [103, 23], [116, 19.6], [128, 16], [137, 14.2], [147, 14]];
const RF_TAIL = [[153, -3.2], [161, -8.4], [169.2, -13.4, 1], [170.2, -7], [170, 1], [170, 9], [169.4, 15], [168, 20.4, 1], [160, 17.6], [153, 15.2]];

const blackRockfish = {
  group: 'scorpionfish', level: 2, similar: ['scorpionfish', 'blackSeabream', 'japaneseSeaperch'],
  box: [-83, -54, 88, 47],
  draw(ctx) {
    const put = pose({ deg: 13, cx: 85, bend: (x) => -5 * ((x - 80) / 85) ** 2 });
    const F = frame(RF_TOP, RF_BOT, put);
    const tail = put(RF_TAIL);
    const mouth = put([[0.6, -7.2], [2, -7.9], [3.4, -6.6, 1]]);
    const body = [...F.top, ...tail, ...F.bot.slice().reverse(), ...mouth];
    const edge = 'rgba(22,19,14,0.9)';
    const spine = '#4a4030';

    // むこうがわの はらびれ
    rayFin(ctx, put([[60, 22], [68, 23]]), put([[75, 42], [79.6, 41], [81, 37], [80, 32]]), { fill: '#25211b', root: '70,64,52', rootW: 3, n: 7, ray: 'rgba(120,108,84,0.5)', edge, edgeW: 0.4 });
    // せびれの うしろの まるい ところ（とげの ところより 先に 描いて、さかいめの くぼみを 見せる）
    const sb = along(RF_TOP, 102, 134, 16, 2.4);
    const st = [[111, -35.4], [116, -38.8], [120, -39.6], [125, -39], [132, -35], [137.4, -28.4], [140, -21], [139.8, -13.6], [137, -6.4]];
    rayFin(ctx, put(sb), put(st), { seam: true, fill: lgrad(ctx, ...put.at([112, -14]), ...put.at([128, -42]), ['#4d4534', '#3a3429', '#25221d', '#1c1a17']), root: '48,43,32', rootW: 5, n: 14, ray: 'rgba(12,10,8,0.6)', rayW: 0.5, light: 'rgba(168,150,112,0.22)', edge, edgeW: 0.5, bow: -0.03 });
    // とげ 13本
    const hs = [6, 11.6, 17.4, 19.8, 20.4, 19.8, 18.6, 17, 15, 13, 11.4, 10.6, 12];
    const db = along(RF_TOP, 50, 102, 13, 2);
    const dt = db.map(([x, y], i) => [x + 5.4 + i * 0.36, y - 2 - hs[i]]);
    spinyFin(ctx, put(db), put(dt), { fill: lgrad(ctx, ...put.at([70, -28]), ...put.at([76, -50]), ['rgba(74,66,48,0.96)', 'rgba(64,56,42,0.94)', 'rgba(44,38,30,0.94)']), root: '50,45,34', rootW: 4, spine, spineW: 1.25, notch: 0.42, edge, edgeW: 0.45, light: 'rgba(176,156,112,0.2)' });
    // しりびれ（みじかい とげ 3本と まるい ふち）
    rayFin(ctx, put(along(RF_BOT, 96, 129, 14, -2.4)), put([[102, 31.4], [105.4, 36.4], [110, 39], [117, 39.2], [124.6, 36.8], [130.4, 32], [133.6, 26.4], [133.4, 20.4]]), { fill: lgrad(ctx, ...put.at([110, 20]), ...put.at([118, 41]), ['#5b5240', '#3a3329', '#1f1c18']), root: '112,103,80', rootW: 4, n: 13, ray: 'rgba(10,8,6,0.55)', rayW: 0.5, light: 'rgba(170,152,116,0.24)', edge, edgeW: 0.5 });
    for (const [b, t, w] of [[[95.6, 23], [99.4, 29.4], 1.2], [[98.4, 22.6], [103, 34.6], 1.5], [[101.6, 22.4], [107.4, 36.6], 1.3]]) shape(ctx, snake(put([b, t]), [w, w * 0.8, 0.15], 10).outline, spine, edge, 0.3);

    // からだ: せなかは 黒っぽい オリーブ、わきは きん色が かった ちゃいろ、おなかは くすんだ ぎん色
    shape(ctx, body, lgrad(ctx, ...put.at([70, -30]), ...put.at([70, 26]), ['#29261d', '#353024', '#454031', '#5c543d', '#776c4d', '#8d8264', '#9c9379', '#a49d88']), null);
    within(ctx, body, () => {
      // 尾は つけねから 黒く なる
      ctx.fillStyle = lgrad(ctx, ...put.at([124, 6]), ...put.at([163, 6]), ['rgba(34,30,24,0)', 'rgba(34,30,24,0.3)', 'rgba(32,28,23,0.78)', 'rgba(32,28,23,0.95)', 'rgba(30,27,23,1)']);
      ctx.fillRect(-90, -90, 180, 180);
      // 肩と ほおの にぶい きん色
      haze(ctx, ...put.at([60, -8]), 30, 13, '206,168,66', 0.55);
      haze(ctx, ...put.at([36, -4]), 13, 11, '176,150,80', 0.34);
    });
    // うろこは えらぶたの うしろから（顔の うろこは 見えないほど こまかい）
    const trunk = put([[30, -34], [38, -22], [46.6, -14.4], [51.6, -4.4], [49.6, 2.6], [44.6, 11], [36, 17.6], [30, 30], [150, 30], [150, -34]]);
    const tone = { x0: 38, x1: 150, rows: 27, size: 2.5 };
    // ぼんやりした こい まだら: せなかから 下がる 5つ。形も 長さも ちがい、うろこの 大きさで ふちが くずれる
    const dark = clouds([[56, 0.1, 13, 0.3, 0.8], [62, 0.34, 9, 0.22, 0.6], [84, 0.16, 13, 0.36, 0.95], [81, 0.46, 9, 0.24, 0.72], [89, 0.66, 6, 0.14, 0.4], [107, 0.2, 11, 0.46, 0.95], [103, 0.56, 8, 0.28, 0.8], [112, 0.74, 6, 0.2, 0.5], [126, 0.3, 8, 0.5, 0.85], [124, 0.72, 6, 0.22, 0.55], [140, 0.5, 8, 0.8, 0.7], [70, 0.62, 6, 0.12, 0.35], [47, 0.42, 6, 0.14, 0.35]]);
    within(ctx, body, () => {
      for (const [x, v, rx, ry, k] of [[57, 0.14, 15, 13, 0.4], [84, 0.24, 15, 17, 0.5], [106, 0.36, 13, 17, 0.5], [126, 0.45, 10, 12, 0.45]]) haze(ctx, ...F.at(x, v), rx, ry, '24,20,14', k);
      scaleTone(ctx, trunk, F.at, { ...tone, rgb: '26,21,14', a: 0.8, amount: (x, v) => dark(x, v) * clamp((x - 40) / 14), seed: 2701, spread: 0.5 });
      scaleTone(ctx, trunk, F.at, { ...tone, x1: 134, rgb: '226,196,116', a: 0.42, amount: (x, v) => clamp(1 - Math.abs(v - 0.46) * 2.6) * clamp((134 - x) / 50) * (1 - dark(x, v)) * 0.8, seed: 2702, spread: 0.7, rx: 0.42, ry: 0.4 });
      scaleRows(ctx, trunk, F.at, { ...tone, x1: 143, rgb: '18,15,9', a: 0.42, light: null, width: 0.34, seed: 2703, drop: 0.14, v0: 0.02, v1: 0.98 });
    });
    within(ctx, body, () => {
      // 側線（せなかに そって 走る 1本）
      stroke(ctx, F.line((x) => 0.2 + 0.0026 * Math.max(0, x - 60), 48, 146, 40), 'rgba(16,13,8,0.34)', 0.7);
      // 尾の すじ
      for (let i = 0; i < 15; i++) {
        const t = i / 14;
        stroke(ctx, put([[143 + 5 * Math.abs(Math.sin(i * 2.3)), 1 + 11 * t], [157, -4 + 20 * t], [169.6, -11.6 + 30 * t]]), i % 2 ? 'rgba(150,134,104,0.34)' : 'rgba(6,5,4,0.6)', 0.5);
      }
    });
    softEdge(ctx, body, 9, 0.42, '14,11,6');

    // 顔: とげも ひらひらも ない なめらかな 頭
    const P = put;
    within(ctx, body, () => {
      // 頭の 上は くらい
      glow(ctx, F.line(0, 6, 60), 11, '22,19,13', 0.4);
      // 下あご
      haze(ctx, ...P.at([13, 9]), 12, 7, '168,152,118', 0.35);
      // ほおから えらぶたの 骨（前えらぶた）
      crease(ctx, P([[29, -8], [32.4, -1], [31, 7], [24, 11.6]]), 2.6, '20,16,8', 0.5);
      crease(ctx, P([[27.6, -7.4], [30.8, -1], [29.6, 6], [23.6, 10.2]]), 1, '228,210,160', 0.4, 4);
      for (const l of [[[29.6, -11], [38, -12.4], [46, -11.4]], [[33.4, -5], [40, -5.4], [47, -4.4]]]) crease(ctx, P(l), 1.4, '28,22,12', 0.32, 4);
      // えらぶたの うしろの ふち: 上に 小さな とがり
      const gill = P([[40, -17.4], [47.6, -14.4, 1], [48.6, -9.4], [52.4, -4.4, 1], [50, 2.6], [45, 11], [36, 17.6], [27, 17.4]]);
      crease(ctx, gill, 5, '12,9,5', 0.62, 12);
      crease(ctx, P([[46.2, -13.6], [47, -9], [50.6, -4.2], [48.4, 2.4], [43.6, 10], [35.6, 16]]), 1, '226,208,160', 0.5, 4);
    });
    // 口: 上あごの 骨は うしろほど 広い へら形。下あごの 先が 前へ 出る
    const maxilla = P([[4.6, -7.6], [8, -4.8], [12.4, -0.2], [16.4, 4.4], [15.8, 7.8], [12.8, 8.4], [9, 4], [5, -1.6], [3, -5.4]]);
    shape(ctx, maxilla, lgrad(ctx, ...P.at([4, -7]), ...P.at([15, 7]), ['#4c4533', '#7d7255', '#8f8468']), null);
    within(ctx, body, () => {
      crease(ctx, P([[5.4, -7.4], [9, -4.2], [13.4, 0.6], [17, 4.8]]), 1.6, '18,14,8', 0.6);
      crease(ctx, P([[16.8, 4.2], [16.8, 7], [14.6, 8.8]]), 1.2, '18,14,8', 0.6);
      crease(ctx, P([[6, -5.4], [10, -1.2], [14.6, 4.2]]), 1, '236,222,180', 0.4, 4);
    });
    shape(ctx, snake(P([[2.4, -6.2], [4.4, -2.6], [8.4, 3.4], [13, 8.2]]), [0.7, 1.1, 1, 0.3], 20).outline, 'rgba(14,10,6,0.95)', null);
    // はなの あな
    for (const [x, y, r] of [[11.4, -9.6, 0.7], [13.2, -11, 0.5]]) disc(ctx, ...P.at([x, y]), r, 'rgba(12,9,5,0.8)');

    // ふち。ひれの つけねの ところは 線を 引かない
    const cut = (L, a, b) => put(L.filter(([x]) => x >= a && x <= b));
    for (const [L, a, b] of [[F.T, 0, 52], [F.T, 132, 147], [F.B, 0, 58], [F.B, 66, 96], [F.B, 128, 147]]) rim(ctx, cut(L, a, b), 0.85, edge, 0.4);
    stroke(ctx, [F.top[F.top.length - 1], ...tail, F.bot[F.bot.length - 1]], edge, 0.55);
    stroke(ctx, [F.top[1], F.top[0], ...mouth.slice().reverse(), F.bot[0], F.bot[1]], edge, 0.8);

    // 手前の はらびれ
    rayFin(ctx, put([[53, 21.4], [63, 22.4]]), put([[69.6, 47], [75, 46.6], [77.4, 42.4], [77, 36], [74.4, 29.6]]), { fill: lgrad(ctx, ...put.at([57, 22]), ...put.at([74, 46]), ['rgba(134,124,98,0)', 'rgba(108,98,74,0.96)', '#564c39', '#3d362a', '#2c2720', '#24201b', '#1e1b17']), n: 8, ray: 'rgba(12,10,7,0.55)', rayW: 0.5, light: 'rgba(170,152,116,0.3)', edge, edgeW: 0.5, open: 0.14 });
    // むなびれ: 広い おうぎ。からだの 半分ちかくまで とどき、すきとおって まだらが すける
    glow(ctx, put([[58, 15], [70, 21], [86, 20]]), 6, '16,12,6', 0.22);
    rayFin(ctx, put([[51.4, 1.6], [52.2, 7], [50.4, 12.4]]), put([[76, -8.4], [84, -4.6], [88.6, 1], [89, 7.4], [85.4, 13.6], [78, 18], [68, 19.8], [60, 18.6]]), { fill: lgrad(ctx, ...put.at([51, 6]), ...put.at([88, 5]), ['rgba(134,116,72,0.05)', 'rgba(132,112,66,0.8)', 'rgba(104,86,50,0.86)', 'rgba(58,48,32,0.9)']), n: 16, ray: 'rgba(24,18,8,0.6)', rayW: 0.55, light: 'rgba(222,196,128,0.32)', edge: 'rgba(26,20,10,0.75)', edgeW: 0.45, open: 0.1, bow: 0.03 });
    glow(ctx, put([[50.6, 2.4], [51.6, 7], [50, 12]]), 3, '24,18,8', 0.4, 8);

    const [ex, ey] = put.at([21.4, -8.6]);
    within(ctx, body, () => fishEye(ctx, ex, ey, 8.1, { iris: ['#dcc47c', '#c0a354', '#84713c', '#453b24'], pr: 0.7, socket: '14,11,6', socketA: 0.5, ring: 'rgba(12,10,6,0.9)' })); // 目の まわりの かげを 頭の そとへ 出さない
  },
};

// ---------- イサキ ----------
// はかった 写真: 03（市場の 大きな おとな。横から）・12（ひれを ひらいた 横から）・04（ものさしの 上）。全長を 1 として、からだの 高さ 0.25（03）〜0.30（12）→ 0.27、
// 頭 0.22〜0.28 → 0.245、目の まんなか 0.09〜0.12・さしわたし 0.045（03）〜0.08（12）→ 0.062、せびれ 0.29〜0.76 の ひと続き・高さ 0.055、
// むなびれの 長さ 0.20、しりびれ 0.58〜0.68（2本めの とげが 太く 白い）、尾の つけね 0.07、尾の 高さ 0.21・うしろの ふちは 0.05 だけ くぼむ（スズキの ように 深くは 切れこまない）。
// せなかは いちばん 高い ところが 前の 3わりで、おなかより まるい。わきの 茶色は べたぬりでは なく、うろこ 1まいに 1つの 点が 列に なって だんだん うすくなる
const CG_TOP = [[1.8, -3.4], [5.4, -7.8], [10.6, -12.6], [17, -17], [24.4, -20.8], [33, -23.8], [43, -26], [54, -27.2], [66, -27], [80, -25.2], [95, -21.2], [110, -15.6], [123, -10.8], [134, -7.6], [144, -6.2], [151, -6.4]];
const CG_BOT = [[0.2, 1.8], [2.8, 5.8], [8.6, 10.6], [17.4, 14.8], [29, 17.8], [43, 21], [58, 22.6], [76, 22.6], [94, 20.8], [108, 18], [122, 13.8], [135, 9.6], [145, 7.4], [151, 7.2]];
const CG_TAIL = [[158, -9.8], [167, -14.6], [178.6, -20, 1], [174.6, -12], [171.4, -5], [170.4, 0.6], [171.6, 6.6], [175, 13.2], [179.6, 20.6, 1], [167, 15.2], [158, 10.6]];

function gruntHead(ctx, put, body, F, { yellow, lip, young }) {
  const P = put;
  within(ctx, body, () => {
    haze(ctx, ...P.at([22, -4]), 25, 16, yellow, young ? 0.5 : 0.62);
    haze(ctx, ...P.at([16, 11]), 15, 7, '246,242,226', 0.5);
    glow(ctx, F.line(0, 4, 48), 10, '0,0,0', young ? 0.06 : 0.16);
    // 前えらぶたの かどと、えらぶたの うしろの ふち
    crease(ctx, P([[29.4, -9], [32, -1], [30.6, 7.4], [23.4, 12]]), 2.6, '74,56,34', 0.42);
    crease(ctx, P([[28, -8], [30.4, -1], [29, 6.6], [22.8, 10.6]]), 1, '255,252,234', 0.55, 4);
    crease(ctx, P([[40.6, -14], [44.6, -7], [45.2, 0], [42.4, 8], [35, 15.4], [25, 16.4]]), 4, '64,48,32', 0.52, 12);
    crease(ctx, P([[39.6, -13], [43.2, -7], [43.6, 0], [41, 7.4], [34, 14.2], [25, 15]]), 1.3, '255,252,240', 0.75, 4);
  });
  // 口: 小さく、くちびるは あつめ。ほとんど 水平で、はしは 目の 前まで
  within(ctx, body, () => {
    crease(ctx, P([[3, -5], [7, -2.8], [11, 1.8], [11.4, 5]]), 1.5, '80,56,30', 0.36);
    shape(ctx, snake(P([[0.8, -1.8], [4, -1], [7.4, 0.5], [10, 2.7]]), [2.2, 2.6, 2.2, 0.6], 20).outline, lip, null);
    shape(ctx, snake(P([[0.2, 2], [3.8, 2.7], [7, 3.6], [9.6, 4.3]]), [1.8, 2, 1.6, 0.4], 20).outline, lip, null);
    crease(ctx, P([[2, -1.8], [5, -0.6], [8.2, 1.6]]), 0.9, '255,246,214', 0.5, 4);
    shape(ctx, snake(P([[-0.4, 0.6], [3.4, 1], [6.8, 1.8], [10, 2.9]]), [0.4, 0.7, 0.6, 0.15], 20).outline, 'rgba(52,30,18,0.92)', null);
    crease(ctx, P([[2, 5], [5.4, 6.4], [9.4, 7]]), 1, '90,66,40', 0.24, 4);
  });
  for (const [x, y, r] of [[8, -7, 0.55], [9.8, -8.2, 0.42]]) disc(ctx, ...P.at([x, y]), r, 'rgba(50,34,20,0.8)');
}

function chickenGruntAdult(ctx, put) {
  const F = frame(CG_TOP, CG_BOT, put);
  const body = [...F.top, ...put(CG_TAIL), ...F.bot.slice().reverse(), put.at([0, -0.4])];
  const edge = 'rgba(66,50,38,0.85)';
  const g = (a, b, stops) => lgrad(ctx, ...put.at(a), ...put.at(b), stops);

  // むこうがわの はらびれ
  rayFin(ctx, put([[56, 20], [63, 21]]), put([[73, 38.4], [77, 36.4], [77, 31], [74, 27]]), { fill: '#d9c480', root: '226,220,200', rootW: 3, n: 7, ray: 'rgba(130,98,30,0.5)', edge: 'rgba(140,112,50,0.7)', edgeW: 0.4 });
  // せびれ: とげ 14本と やわらかい すじが、くぼまずに ひと続き。つけねは くらく、ふちは きいろ
  const sb = along(CG_TOP, 104, 136, 17, 1.8);
  const hs = [5.2, 6.6, 7.4, 7.8, 7.8, 7.4, 6.8, 5.6, 3.6];
  const st = sb.filter((_, i) => i % 2 === 0).map(([x, y], i) => [x + 5.4 + i * 0.1, y - 1.8 - hs[i]]);
  const dorsal = g([80, -26], [84, -37], ['#8a7038', '#a98533', '#c69a34', '#d0a43a']);
  const softFill = g([118, -14], [123, -24], ['#7d6638', '#9a7c38', '#c0983a']);
  rayFin(ctx, put(sb), put(st), { seam: true, fill: softFill, root: '106,84,58', rootW: 2.6, n: 15, ray: 'rgba(74,50,14,0.5)', rayW: 0.42, light: 'rgba(255,232,150,0.28)', edge, edgeW: 0.42, saw: 0.16 });
  const hd = [4.4, 7.4, 9.8, 11, 11.2, 10.8, 10.2, 9.6, 9, 8.4, 7.9, 7.5, 7.2, 7.2];
  const db = along(CG_TOP, 51, 106, 14, 1.8);
  const dt = db.map(([x, y], i) => [x + 5 + i * 0.1, y - 1.8 - hd[i]]);
  spinyFin(ctx, put(db), put(dt), { fill: dorsal, root: '110,86,60', rootW: 2.8, spine: '#8a6a2c', spineW: 1, notch: 0.2, edge, edgeW: 0.4, light: 'rgba(255,230,140,0.3)' });
  // しりびれ: 2本めの とげが いちばん 太く 白い
  rayFin(ctx, put(along(CG_BOT, 106, 124, 12, -2)), put([[112.4, 32], [116, 34], [121, 33.6], [126, 30.4], [129, 25.6], [129, 19]]), { fill: g([114, 17], [121, 34], ['#d9c89a', '#c9a24a', '#a87e30', '#8a672c']), root: '222,214,196', rootW: 3.4, n: 11, ray: 'rgba(76,52,18,0.5)', rayW: 0.42, light: 'rgba(255,236,170,0.35)', edge, edgeW: 0.42 });
  for (const [b, t, w] of [[[103.6, 17.4], [106.6, 22.4], 1], [[106, 16.8], [113, 33.4], 1.9]]) shape(ctx, snake(put([b, t]), [w, w * 0.85, 0.2], 10).outline, '#f3ead0', 'rgba(120,96,56,0.8)', 0.35);

  // からだ: せなかは むらさきがかった ちゃいろ、わきから 下は ぎん色の 白
  shape(ctx, body, g([70, -26], [70, 23], ['#4f3b30', '#5f493b', '#7c6452', '#a08c7a', '#c4b7a9', '#ded7cd', '#efebe4', '#f4f1ea', '#e6e0d4']), null);
  within(ctx, body, () => {
    // 尾は くろい ちゃいろ
    ctx.fillStyle = g([136, 0], [170, 0], ['rgba(58,42,42,0)', 'rgba(58,42,42,0.28)', 'rgba(50,36,38,0.76)', 'rgba(44,32,35,0.96)', 'rgba(42,31,34,1)']);
    ctx.fillRect(-100, -80, 200, 160);
    // おなかから 尾への あたたかい うす色
    haze(ctx, ...put.at([110, 12]), 34, 7, '232,214,176', 0.4);
  });
  // うろこの 点の 列: 上ほど こく、下ほど 小さく うすい
  const trunk = put([[16, -30], [25, -19], [38, -14.4], [41.4, -12], [44.8, -7], [45.4, 0], [42.6, 8], [35.4, 15.2], [28, 27], [156, 27], [156, -30]]);
  const row = { x0: 22, x1: 150, rows: 31, size: 2.15 };
  within(ctx, body, () => {
    scaleTone(ctx, trunk, F.at, { ...row, rgb: '84,58,42', a: 0.74, amount: (x, v) => clamp(1.12 - v * 1.4) * clamp((x - 20) / 26) * clamp((152 - x) / 20), seed: 2711, spread: 0.16, rx: 0.42, ry: 0.27 });
    scaleRows(ctx, trunk, F.at, { ...row, rgb: '74,52,36', a: 0.3, light: null, width: 0.26, seed: 2712, drop: 0.12, v0: 0.02, v1: 0.98 });
    // わかい ころの しまの なごり: 肩から うしろへ うすい 線が 2本だけ
    for (const [v, a, b, k] of [[0.17, 58, 124, 0.3], [0.33, 60, 140, 0.34]]) crease(ctx, F.line((x) => v + 0.04 * Math.sin(x * 0.03), a, b, 30), 2, '244,232,212', k, 8);
    // ぬれた ぎん色の てり
    haze(ctx, ...F.at(78, 0.5), 36, 5.6, '255,255,255', 0.3);
    stroke(ctx, F.line((x) => 0.27 + 0.0017 * Math.max(0, x - 50), 46, 148, 40), 'rgba(82,60,44,0.3)', 0.55);
    for (let i = 0; i < 17; i++) {
      const t = i / 16;
      stroke(ctx, put([[148 + 6 * Math.abs(Math.sin(i * 2.3)), -5 + 10.6 * t], [160, -8.8 + 18.4 * t], [172 + 6 * Math.abs(t - 0.5) * 2, -16 + 32.6 * t]]), i % 2 ? 'rgba(168,146,140,0.32)' : 'rgba(14,8,10,0.55)', 0.45);
    }
  });
  softEdge(ctx, body, 8, 0.26);
  gruntHead(ctx, put, body, F, { yellow: '190,152,34', lip: 'rgba(226,204,160,0.85)' });

  const cut = (L, a, b) => put(L.filter(([x]) => x >= a && x <= b));
  for (const [L, a, b] of [[F.T, 0, 53], [F.T, 134, 151], [F.B, 0, 52], [F.B, 62, 105], [F.B, 122, 151]]) rim(ctx, cut(L, a, b), 0.75, edge, 0.4);
  stroke(ctx, [F.top[F.top.length - 1], ...put(CG_TAIL), F.bot[F.bot.length - 1]], 'rgba(30,20,22,0.85)', 0.55);
  stroke(ctx, [F.top[1], F.top[0], put.at([0, -0.4]), F.bot[0], F.bot[1]], edge, 0.7);

  // 手前の はらびれ: きいろに 白い ふち
  rayFin(ctx, put([[50, 19.6], [58, 20.4]]), put([[66, 43.4], [70.4, 41.6], [72.4, 37], [72, 30.6], [69, 25]]), { fill: g([54, 20], [70, 42], ['rgba(236,226,190,0)', 'rgba(236,224,176,0.96)', '#e9d27a', '#e6c848', '#e6c848', '#ecd77c', '#f1e6b4']), n: 8, ray: 'rgba(140,104,20,0.55)', rayW: 0.45, light: 'rgba(255,255,240,0.6)', edge: 'rgba(130,100,40,0.8)', edgeW: 0.45, open: 0.12 });
  // むなびれ: 先の とがった あざやかな きいろ
  glow(ctx, put([[52, 8], [66, 9], [80, 4.4]]), 4, '60,44,20', 0.2);
  rayFin(ctx, put([[47.6, -0.4], [48.4, 3.4], [47.2, 7.6]]), put([[72, -6.6], [85.4, -6.6], [80, -1.4], [73, 3], [66, 6.8], [58, 9.6], [52.6, 10.2]]), { fill: g([48, 4], [80, -5], ['rgba(206,164,46,0.55)', 'rgba(226,186,48,0.92)', 'rgba(236,200,60,0.94)', 'rgba(222,182,44,0.92)']), n: 14, ray: 'rgba(126,88,10,0.5)', rayW: 0.42, light: 'rgba(255,246,176,0.45)', edge: 'rgba(120,86,18,0.8)', edgeW: 0.45, open: 0.08, bow: 0.03 });
  glow(ctx, put([[47.4, 0], [48, 3.6], [46.8, 7.4]]), 2.4, '96,66,20', 0.42, 8);

  const [ex, ey] = put.at([18.4, -6.2]);
  fishEye(ctx, ex, ey, 5.5, { iris: ['#f2ead0', '#e0cf98', '#b59a54', '#7d6530'], pr: 0.62, socket: '70,52,28', socketA: 0.45, ring: 'rgba(48,34,18,0.85)' });
  crease(ctx, put([[12.8, -8.4], [15, -11.2], [18.6, -12.3], [22, -11.2], [24.4, -8.2]]), 2.6, '236,200,40', 0.95, 6); // 目の 上の きいろ
}

const chickenGrunt = {
  group: 'perch', level: 3, similar: ['japaneseSeaperch', 'blackSeabream', 'blackRockfish'],
  box: [-92, -41, 92, 44],
  draw(ctx) {
    chickenGruntAdult(ctx, pose({ deg: 3, cx: 90, y: 0, bend: (x) => -5 * ((x - 70) / 100) ** 2 }));
  },
};

// 2まいめ（ウリボウ）。はかった 写真: 01（手の 上の 1ぴき）・14・11（海の 中の 色）。全長を 1 として、からだの 高さ 0.245、頭 0.235、目の まんなか 0.092・さしわたし 0.074（おとなより 大きい）、
// 尾の つけね 0.085。こい おびは 3本（せなかの ふち・からだの 高さの 0.12〜0.25・目の 上から 尾の つけねへ 0.31〜0.43）で、あいだの 白い すじは おびの 半分の 太さ。おびから 下は ぎん色だけ
// 1ぴきだと 細長くて 小さく 見えるので、むれで くらす ようすを 2ひきで 見せる
const CY_TOP = [[2.6, -3], [6, -6.6], [11, -10.8], [17.6, -14.6], [26, -18], [36, -20.8], [48, -22.6], [62, -23], [78, -21.6], [94, -18.4], [110, -14], [124, -10], [136, -7.6], [146, -7], [152, -7.2]];
const CY_BOT = [[0.6, 1.8], [3.4, 5.6], [9, 9.8], [18, 14], [29, 17.4], [43, 19.8], [58, 20.6], [75, 20.2], [93, 18], [109, 14.8], [123, 11.6], [136, 8.6], [146, 7.2], [152, 7.2]];
const CY_TAIL = [[158, -9.8], [167, -13.8], [178.6, -18.4, 1], [173, -10.6], [169.8, -4.4], [169, 0.4], [170, 5.6], [173.8, 12], [179.4, 18.8, 1], [167, 14.2], [158, 10.2]];

function uribou(ctx, put, seed) {
  const F = frame(CY_TOP, CY_BOT, put);
  const body = [...F.top, ...put(CY_TAIL), ...F.bot.slice().reverse(), put.at([0.4, -0.4])];
  const edge = 'rgba(70,62,52,0.8)';
  const g = (a, b, stops) => lgrad(ctx, ...put.at(a), ...put.at(b), stops);
  rayFin(ctx, put([[55, 18], [61, 18.6]]), put([[70, 34], [73.4, 32], [73, 27.6], [70, 24]]), { fill: '#e6d79c', root: '232,232,226', rootW: 3, n: 6, ray: 'rgba(130,104,40,0.45)', edge: 'rgba(140,116,60,0.65)', edgeW: 0.4 });
  // せびれ: ふちが きいろい（14）。ひくく ひと続き
  const hd = [3.6, 6.2, 8.4, 9.4, 9.6, 9.2, 8.8, 8.4, 7.9, 7.4, 7, 6.8, 6.6, 6.6];
  const sb = along(CY_TOP, 106, 138, 15, 1.6);
  rayFin(ctx, put(sb), put(sb.filter((_, i) => i % 2 === 0).map(([x, y], i) => [x + 5 + i * 0.1, y - 1.6 - [4.8, 6, 6.8, 7, 6.8, 6.2, 4.8, 2.8][i]])), { seam: true, fill: g([120, -12], [124, -20], ['#b9a566', '#dcbf52', '#e9c93e']), root: '104,88,66', rootW: 2, n: 14, ray: 'rgba(96,72,20,0.42)', rayW: 0.4, light: 'rgba(255,246,190,0.35)', edge: 'rgba(120,92,30,0.75)', edgeW: 0.4, saw: 0.14 });
  const db = along(CY_TOP, 53, 108, 14, 1.6);
  spinyFin(ctx, put(db), put(db.map(([x, y], i) => [x + 5 + i * 0.1, y - 1.6 - hd[i]])), { fill: g([80, -22], [84, -32], ['#b9a566', '#dcbf52', '#ecca3a']), root: '104,88,66', rootW: 2, spine: '#a58430', spineW: 0.95, notch: 0.2, edge: 'rgba(120,92,30,0.75)', edgeW: 0.4, light: 'rgba(255,246,190,0.4)' });
  rayFin(ctx, put(along(CY_BOT, 107, 125, 11, -1.8)), put([[112.6, 27], [116, 29], [121, 28.4], [126, 25.4], [129, 21], [128.6, 15.6]]), { fill: g([114, 14], [120, 29], ['#ece4c4', '#e0c668', '#cfae4c']), root: '232,232,226', rootW: 3, n: 10, ray: 'rgba(110,84,30,0.45)', rayW: 0.4, light: 'rgba(255,250,214,0.5)', edge: 'rgba(120,96,46,0.7)', edgeW: 0.4 });
  shape(ctx, snake(put([[106, 13.6], [113, 28]]), [1.5, 1.3, 0.2], 10).outline, '#f6efda', 'rgba(130,108,64,0.7)', 0.3);

  shape(ctx, body, g([70, -23], [70, 21], ['#d8d2c0', '#e8e8e2', '#eef1f0', '#f0f3f3', '#f7f8f7', '#f1f3f2', '#dfe3e3']), null);
  within(ctx, body, () => {
    ctx.fillStyle = g([140, 0], [172, 0], ['rgba(92,86,80,0)', 'rgba(88,82,77,0.45)', 'rgba(78,73,69,0.86)', 'rgba(62,58,56,0.96)']);
    ctx.fillRect(-100, -80, 200, 160);
    haze(ctx, ...F.at(80, 0.68), 60, 5, '176,206,224', 0.34); // おなかの ぎん色に うつる 青
  });
  // こい おび。ふちは うろこ 1まい分ずつ ゆれ、せなかの おびほど 黒く、下の おびほど ちゃいろ（01）
  const r = seeded(seed);
  const bands = [
    [[[24, -0.02], [60, -0.02], [100, -0.02], [138, 0]], [3, 2.2, 2.2, 1.6], '62,54,44'],
    [[[22, 0.1], [40, 0.155], [70, 0.185], [104, 0.2], [126, 0.19], [139, 0.12]], [1.4, 5.6, 7.4, 6.6, 4.4, 0.6], '66,56,46'],
    [[[25, 0.27], [40, 0.33], [70, 0.375], [104, 0.41], [128, 0.45], [143, 0.5], [153, 0.52]], [1.4, 5.2, 6.5, 6, 5, 4.4, 0.8], '96,68,34'],
  ];
  within(ctx, body, () => {
    for (const [pts, ws, rgb] of bands) {
      const C = resample(pts.map(([x, v]) => F.at(x, v)), 90);
      const W = resample(ws.map((w, i) => [i, w]), 90).map(([, w], i) => (w + (r() - 0.5) * 0.7) * (i < 6 ? 0.4 + i * 0.1 : 1));
      const S = snake(C, W, 90).outline;
      shape(ctx, S, `rgba(${rgb},0.9)`, `rgba(${rgb},0.35)`, 0.7);
      within(ctx, S, () => glow(ctx, C.slice(10, 76), 2, '190,160,110', 0.22, 6));
    }
    haze(ctx, ...put.at([18, -9]), 20, 10, '214,180,40', 0.6); // 頭の 上は きいろ
  });
  const trunk = put([[20, -28], [28, -17], [38, -13], [42.6, -6], [43, 1], [40, 8.6], [33.6, 14.6], [28, 27], [156, 27], [156, -30]]);
  within(ctx, body, () => {
    scaleRows(ctx, trunk, F.at, { x0: 26, x1: 150, rows: 27, size: 2.15, rgb: '74,78,80', a: 0.3, light: null, width: 0.26, seed: seed + 1, drop: 0.14, v0: 0.02, v1: 0.98 });
    haze(ctx, ...F.at(74, 0.56), 40, 3.6, '255,255,255', 0.6);
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      stroke(ctx, put([[150 + 5 * Math.abs(Math.sin(i * 2.3)), -5.4 + 11 * t], [161, -8.8 + 18 * t], [172 + 6 * Math.abs(t - 0.5) * 2, -15 + 30.6 * t]]), i % 2 ? 'rgba(232,228,216,0.4)' : 'rgba(44,40,38,0.4)', 0.42);
    }
  });
  softEdge(ctx, body, 7, 0.24, '50,52,56');
  gruntHead(ctx, put, body, F, { yellow: '222,196,70', lip: 'rgba(238,226,190,0.9)', young: true });
  const cut = (L, a, b) => put(L.filter(([x]) => x >= a && x <= b));
  for (const [L, a, b] of [[F.T, 0, 55], [F.T, 136, 152], [F.B, 0, 51], [F.B, 60, 106], [F.B, 124, 152]]) rim(ctx, cut(L, a, b), 0.72, edge, 0.4);
  stroke(ctx, [F.top[F.top.length - 1], ...put(CY_TAIL), F.bot[F.bot.length - 1]], 'rgba(56,50,46,0.8)', 0.5);
  stroke(ctx, [F.top[1], F.top[0], put.at([0.4, -0.4]), F.bot[0], F.bot[1]], edge, 0.65);
  rayFin(ctx, put([[49, 17.6], [57, 18.4]]), put([[63.6, 38], [67.6, 36.6], [69.4, 32.4], [68.6, 27], [65.6, 22.4]]), { fill: g([53, 18], [67, 38], ['rgba(240,236,214,0)', 'rgba(240,232,196,0.96)', '#eedd90', '#ecd257', '#ecd257', '#f0de8c', '#f4ebc4']), n: 8, ray: 'rgba(150,116,30,0.5)', rayW: 0.42, light: 'rgba(255,255,240,0.6)', edge: 'rgba(140,110,50,0.75)', edgeW: 0.42, open: 0.12 });
  rayFin(ctx, put([[45.6, 1], [46.4, 4.4], [45.4, 7.8]]), put([[66, -0.6], [77, 0.6], [72, 4.2], [65, 7.8], [57, 10.2], [51, 10.4]]), { fill: g([46, 4], [76, 1], ['rgba(224,190,74,0.4)', 'rgba(236,206,84,0.72)', 'rgba(242,218,110,0.7)']), n: 12, ray: 'rgba(140,104,20,0.42)', rayW: 0.38, light: 'rgba(255,250,200,0.45)', edge: 'rgba(140,108,30,0.7)', edgeW: 0.42, open: 0.08, bow: 0.03 });
  const [ex, ey] = put.at([17.8, -3.8]);
  fishEye(ctx, ex, ey, 6.4, { iris: ['#fbf9ec', '#eee9d2', '#cfc69a', '#9d9058'], pr: 0.6, socket: '90,78,44', socketA: 0.4, ring: 'rgba(60,48,26,0.8)' });
  crease(ctx, put([[11.6, -6.6], [13.8, -9.8], [17.8, -11], [21.6, -9.8], [24.2, -6.4]]), 2.6, '240,208,40', 0.95, 6);
}

const youngGrunts = {
  box: [-95, -68, 92, 64],
  draw(ctx) {
    ctx.save();
    ctx.translate(18, -39.5);
    ctx.scale(0.8, 0.8);
    uribou(ctx, pose({ deg: 2, cx: 90, bend: (x) => 4 * ((x - 70) / 100) ** 2 }), 2741);
    ctx.restore();
    ctx.save();
    ctx.translate(-3, 26);
    uribou(ctx, pose({ deg: 5, cx: 90, bend: (x) => -5 * ((x - 70) / 100) ** 2 }), 2721);
    ctx.restore();
  },
};

// ---------- クエ ----------
// はかった 写真: 04（白い 台・ひれの 形）・09（もようの ならび）・07 と 08（海の 中の 大きな おとな。からだの 厚み と しま）・13（大きな 頭の 形）。全長を 1 として、
// からだの 高さ 0.25（04）〜0.30（08）→ 0.285、頭 0.32（えらぶたの とがった 先まで）、目の まんなか 0.09〜0.10・さしわたし 0.04（大きく なるほど 小さい）、口は 0.11 まで さけて 目の うしろの ふちの 下に とどく、
// せびれ 0.29〜0.74（とげ 11本・高さ 0.08、うしろの まるい ところ 0.61 から・高さ 0.11）、尾の つけね 0.11、尾の 高さ 0.25〜0.29 の まるい おうぎ、むなびれ 0.18 の まるい おうぎ。
// うすい しまは まえほど 下の はしが 頭の ほうへ ながれ（07・09）、うしろほど たて。1本ずつ 太さも まがりも ちがい、あいだに とぎれた つぶが ちらばる。ふちは うろこの 大きさで ざらざらに くずす
const KG_TOP = [[2.6, 1], [7, -4.4], [13, -10], [21, -15.6], [30, -20.4], [41, -24.6], [53, -27.2], [67, -28.2], [84, -27.2], [100, -24], [116, -19], [128, -14.4], [138, -11.2], [147, -10], [153, -10.6]];
const KG_BOT = [[-0.2, 4.4], [1.6, 9], [8, 13.8], [18, 18.2], [29, 21.2], [42, 23.2], [58, 23.8], [76, 23], [94, 20.8], [109, 17.6], [122, 13.8], [134, 10.8], [145, 9.6], [153, 10.4]];
const KG_TAIL = [[160, -14], [167.6, -19], [173.4, -21], [177, -17], [180, -8.4], [180.8, 0.6], [179.8, 9.4], [176.6, 17.6], [172.6, 21.6], [166.6, 19.6], [160, 15]];
// うすい しま [[x, v], …], [太さ, …]
const KG_PALE = [
  [[[71, -0.03], [67, 0.08], [61, 0.17], [54, 0.21]], [7, 6.4, 5, 2.6]],
  [[[91, -0.03], [88, 0.1], [83, 0.22], [76, 0.28], [68, 0.26]], [7.6, 7, 5.6, 4.4, 2.4]],
  [[[110, -0.03], [107.6, 0.14], [105, 0.32], [100, 0.5], [96, 0.7]], [6.4, 8, 6.6, 6.4, 3]],
  [[[125, -0.03], [123, 0.2], [119, 0.42], [115, 0.66], [113.4, 0.88]], [5, 6.4, 4.6, 5, 2.6]],
  [[[137, 0], [135.6, 0.32], [132.6, 0.66], [131.6, 0.97]], [4, 5.6, 4.6, 4]],
  [[[148, 0], [146.4, 0.36], [147.4, 0.7], [147, 1]], [3, 3.8, 2.8, 3]],
  [[[80, 0.44], [74, 0.5], [70, 0.6]], [3, 5, 2.4]],
  [[[93, 0.35], [89, 0.38]], [2.6, 3.4]],
  [[[99, 0.2], [96, 0.23]], [2.6, 2]],
  [[[91, 0.56], [86.6, 0.6]], [3.2, 4]],
  [[[114, 0.28], [111.6, 0.4]], [3, 2.2]],
  [[[108.4, 0.62], [104.6, 0.76]], [3.6, 2]],
  [[[128, 0.44], [125, 0.66], [122.6, 0.86]], [2, 3.4, 1.8]],
  [[[141, 0.5], [139.6, 0.78]], [2.2, 3]],
  [[[80, 0.74], [77, 0.8]], [3, 2]],
  [[[64, 0.4], [60.4, 0.46]], [2.6, 3]],
];

const longtoothGrouper = {
  group: 'perch', level: 3, similar: ['barredKnifejaw', 'kobudai', 'japaneseSeaperch'],
  box: [-93, -45, 93, 45],
  draw(ctx) {
    const put = pose({ deg: 2, cx: 90, bend: (x) => -3 * ((x - 70) / 100) ** 2 });
    const P = put;
    const F = frame(KG_TOP, KG_BOT, put);
    const tail = P(KG_TAIL);
    const mouth = P([[0.4, 2.6], [2, 3, 1]]);
    const body = [...F.top, ...tail, ...F.bot.slice().reverse(), ...mouth];
    const edge = 'rgba(32,24,15,0.88)';
    const g = (a, b, stops) => lgrad(ctx, ...put.at(a), ...put.at(b), stops);

    // むこうがわの はらびれ
    rayFin(ctx, P([[60, 21], [68, 22]]), P([[78, 38], [82, 35.6], [82.6, 31], [79.6, 27]]), { fill: '#5e4d33', root: '120,102,74', rootW: 3, n: 7, ray: 'rgba(30,20,8,0.5)', edge, edgeW: 0.4 });
    // せびれの うしろの まるい ところ・しりびれ: つけねは からだと 同じ こげちゃ、ふちは きいろっぽい（04）
    const finStops = ['#4a3b27', '#50402a', '#5f4b2d', '#87703a'];
    const web = { ray: 'rgba(34,24,10,0.55)', rayW: 0.55, light: 'rgba(222,190,110,0.24)', edge, edgeW: 0.5, saw: 0.1 };
    rayFin(ctx, P(along(KG_TOP, 107, 136, 17, 2.4)), P([[115, -34], [120.6, -37.4], [127, -38.4], [134.6, -35.4], [140.8, -29.6], [144, -22.6], [143.2, -16.4], [139.6, -12.6]]), { ...web, seam: true, fill: g([118, -18], [128, -38], finStops), root: '78,62,42', rootW: 4.4, n: 16 });
    // とげ 11本。とげの 先の まくだけ だいだいがかる
    const hs = [6.6, 11.6, 14.4, 14.8, 14, 13, 12, 11, 10.2, 9.8, 10.4];
    const db = along(KG_TOP, 53, 107, 11, 2.2);
    const dt = db.map(([x, y], i) => [x + 5.4 + i * 0.3, y - 2.2 - hs[i]]);
    spinyFin(ctx, P(db), P(dt), { fill: g([76, -28], [80, -43], ['#4c3c28', '#54432c', '#66502d']), root: '78,62,42', rootW: 3.6, spine: '#4c3a22', spineW: 1.5, notch: 0.34, edge, edgeW: 0.45, light: 'rgba(214,182,116,0.24)', rimRgb: '176,124,48', rimA: 0.5, rimW: 3.4 });
    rayFin(ctx, P(along(KG_BOT, 104, 127, 14, -2.4)), P([[110, 29], [114.6, 34.6], [121, 37], [128.6, 35.8], [134.6, 31.4], [137.6, 25], [136, 18.4]]), { ...web, fill: g([116, 15], [126, 37], finStops), root: '142,122,90', rootW: 4.4, n: 13 });
    for (const [b, t, w] of [[[101.6, 18.8], [105, 24], 1.2], [[104.4, 18], [110.6, 29.4], 1.7]]) shape(ctx, snake(P([b, t]), [w, w * 0.85, 0.2], 10).outline, '#6a5434', edge, 0.35);

    // からだ: こげちゃ。おなかは すこし うすい
    shape(ctx, body, g([70, -28], [70, 24], ['#3a2d1e', '#433523', '#4c3c28', '#54432d', '#5e4b33', '#725d41', '#927d5e', '#a08c6d']), null);
    within(ctx, body, () => {
      haze(ctx, ...P.at([74, -8]), 44, 14, '128,100,62', 0.16);
      ctx.fillStyle = g([146, 0], [181, 0], ['rgba(70,54,34,0)', 'rgba(72,56,34,0.6)', 'rgba(82,64,36,0.92)', 'rgba(104,82,42,1)', 'rgba(138,112,56,1)']);
      ctx.fillRect(-100, -80, 200, 160);
    });
    const trunk = P([[36, -33], [44, -21], [51.4, -15], [56.6, -6.4], [52.6, 3], [47, 12], [38, 19.4], [32, 28], [157, 28], [157, -33]]);
    const row = { x0: 40, x1: 156, rows: 30, size: 2 };
    // しまの こさ = しまの 芯からの 遠さ。はじめに 芯を こまかい 点に して おく（v の はばは からだの 高さで x と そろえる）
    const pts = [];
    const cores = KG_PALE.map(([line, ws], k) => {
      const n = Math.max(6, Math.round(line.length * 6));
      const W = resample(ws.map((w, i) => [i * 10, w]), n);
      // くねくね: 芯を 左右に ゆらし、太さも かえる（まっすぐ だと イシダイの しまに 見える）
      const L = resample(line.map(([x, v]) => [x, v * 50]), n).map(([x, y], i) => [x + (n > 14 ? 1.5 : 0.5) * Math.sin(y * 0.42 + k * 2.1), y, (W[i][1] / 2) * (0.9 + 0.24 * Math.sin(y * 0.8 + k * 1.3))]);
      pts.push(...L);
      return L;
    });
    const pale = (x, v) => {
      let m = 0;
      for (const [px, py, w] of pts) {
        if (Math.abs(x - px) > 6) continue; // 遠い 芯は とばす（ぜんぶ はかると おそい）
        const d = Math.hypot(x - px, v * 50 - py) / w;
        if (d < 1.3) m = Math.max(m, clamp((1.3 - d) / 0.5));
      }
      return m;
    };
    within(ctx, body, () => {
      scaleTone(ctx, trunk, F.at, { ...row, rgb: '38,27,16', a: 0.4, amount: (x, v) => clamp(1.1 - v * 1.1) * (0.5 + 0.3 * Math.sin(x * 0.21 + v * 9)), seed: 2752, spread: 0.7, rx: 0.5, ry: 0.7 });
      for (const L of cores) shape(ctx, snake(L.map(([x, y]) => F.at(x, y / 50)), L.map(([, , w]) => w * 1.3), 30).outline, 'rgba(190,170,134,0.6)', null);
      scaleTone(ctx, trunk, F.at, { ...row, rgb: '196,177,141', a: 0.92, amount: pale, seed: 2751, spread: 0.8, rx: 0.6, ry: 0.94 });
      scaleRows(ctx, trunk, F.at, { ...row, rgb: '30,20,10', a: 0.3, width: 0.26, seed: 2753, drop: 0.16, v0: 0.02, v1: 0.98 });
      stroke(ctx, F.line((x) => 0.24 + 0.0024 * Math.max(0, x - 60), 56, 150, 40), 'rgba(28,19,9,0.36)', 0.7);
      for (let i = 0; i < 17; i++) {
        const t = i / 16;
        stroke(ctx, P([[150 + 5 * Math.abs(Math.sin(i * 2.3)), -9 + 18.6 * t], [163, -14 + 29 * t], [178 - 7 * Math.abs(t - 0.5) ** 2 * 4, -19.4 + 39.6 * t]]), i % 2 ? 'rgba(214,180,102,0.3)' : 'rgba(30,20,8,0.5)', 0.5);
      }
    });
    softEdge(ctx, body, 10, 0.4);

    // 顔の うすい すじ: 目から うしろ下へ ながれる（03・07）。おとななので からだの しまより うすく。これも うろこの つぶで くずす（ぬった 線だと きずに 見えた）
    const facePts = [];
    for (const [l, ws] of [
      [[[23.6, -5], [31, -2.4], [38.6, 3]], [1.4, 2.6, 2]], [[[25, -9.4], [33, -10], [42, -7.6]], [1, 2, 1.4]],
      [[[25.6, 3], [29.4, 5]], [2.4, 2]], [[[42.4, -2.6], [48, 0], [51, 2.4]], [2, 2.8, 2]], [[[43, 7], [46.6, 9]], [3, 2]],
      [[[27, 12.4], [32.6, 15], [38, 17.4]], [1.6, 2.2, 1.4]], [[[33, -18], [40, -17], [47, -13]], [1.4, 3, 2.4]],
    ]) {
      const L = resample(l, 10);
      L.forEach(([x, y], i) => facePts.push([x, y, ws[Math.round((i / 9) * (ws.length - 1))] / 2]));
    }
    const facePale = (x, v) => {
      const [a, b] = F.ys(x);
      const y = a + (b - a) * v;
      let m = 0;
      for (const [px, py, w] of facePts) if (Math.abs(x - px) < 3) m = Math.max(m, clamp((1.4 - Math.hypot(x - px, y - py) / w) / 0.8));
      return m;
    };
    within(ctx, body, () => scaleTone(ctx, body, F.at, { x0: 21, x1: 55, rows: 42, size: 1.25, rgb: '196,177,141', a: 0.42, amount: facePale, seed: 2754, spread: 0.6, rx: 0.8, ry: 0.8 }));
    within(ctx, body, () => {
      glow(ctx, F.line(0, 6, 70), 12, '0,0,0', 0.24);
      // 前えらぶたと、うしろへ とがる えらぶた
      crease(ctx, P([[36.4, -14.6], [40.4, -6], [40.6, 3.4], [37, 11.4], [29.4, 16]]), 3, '22,14,6', 0.55);
      crease(ctx, P([[35.2, -13.6], [38.8, -6], [39, 3], [35.6, 10.4]]), 1, '222,200,158', 0.36, 4);
      const gill = P([[43, -19.6], [51, -15, 1], [57, -6.4, 1], [53, 3], [47.4, 12], [38.4, 19.2], [28.4, 20.4]]);
      crease(ctx, gill, 5.4, '16,10,4', 0.66, 12);
      crease(ctx, P([[45, -17.4], [50, -14], [55.2, -6.4], [51.4, 2.4], [46, 11], [37.6, 17.8]]), 1.1, '226,204,160', 0.42, 4);
    });
    // 口: 大きく さけ、下あごが 前へ 出る。上あごの 骨は うしろで 広い へらに なる
    within(ctx, body, () => {
      shape(ctx, P([[0.2, 3.6], [6, 8], [13, 12.4], [20.4, 16.2], [20.6, 19], [10, 16], [2, 11], [-1, 6]]), g([4, 6], [10, 16], ['#a08a68', '#84704f', '#66533a']), null);
      const maxilla = P([[2.2, 0.8], [7, 1.8], [13, 5.2], [19.6, 9], [23.4, 12.2], [23.4, 16], [20.4, 17.2], [14, 13.4], [7.4, 9], [2, 4.6]]);
      shape(ctx, maxilla, g([10, 3], [6, 9], ['#6c573c', '#8a7352', '#9b8462']), null);
      crease(ctx, P([[4, 0.6], [9, 2], [15, 5.6], [21.6, 9.4], [24.4, 12.6]]), 2, '20,12,5', 0.66);
      crease(ctx, P([[24.2, 12], [24.2, 15.8], [21, 17.8]]), 1.5, '20,12,5', 0.66);
      crease(ctx, P([[5, 2.6], [11, 5.4], [18.6, 9.8], [21.8, 13]]), 1.1, '230,208,166', 0.4, 4);
      shape(ctx, snake(P([[0.4, 3], [5.6, 7.4], [12.4, 12], [20, 16.6]]), [0.5, 0.95, 0.85, 0.25], 24).outline, 'rgba(20,11,5,0.95)', null);
      crease(ctx, P([[1.4, 6.4], [7, 11], [14.6, 15.4]]), 1.4, '226,202,160', 0.42, 5);
      crease(ctx, P([[3, 11.4], [10, 15.4], [19, 18.8]]), 1.6, '24,15,7', 0.4, 5);
    });
    for (const [x, y, q] of [[9.4, -4.4, 0.8], [11.4, -6, 0.55]]) disc(ctx, ...P.at([x, y]), q, 'rgba(18,11,5,0.85)');

    const cut = (L, a, b) => put(L.filter(([x]) => x >= a && x <= b));
    for (const [L, a, b] of [[F.T, 0, 55], [F.T, 134, 153], [F.B, 0, 58], [F.B, 66, 104], [F.B, 126, 153]]) rim(ctx, cut(L, a, b), 0.95, edge, 0.4);
    stroke(ctx, [F.top[F.top.length - 1], ...tail, F.bot[F.bot.length - 1]], edge, 0.6);
    stroke(ctx, [F.top[1], F.top[0], ...mouth.slice().reverse(), F.bot[0], F.bot[1]], edge, 0.9);

    rayFin(ctx, P([[53, 20.4], [63, 21.4]]), P([[69, 43.4], [75, 43.4], [79, 39], [79.6, 33], [76.4, 27]]), { ...web, fill: g([57, 20], [74, 43], ['rgba(110,92,62,0)', 'rgba(104,86,56,0.96)', '#66532f', '#5e4b2e', '#5f4c2d', '#6c5732', '#8a7038']), n: 8, light: 'rgba(222,196,130,0.34)', open: 0.12 });
    glow(ctx, P([[60, 16], [70, 22], [82, 20]]), 5, '18,11,4', 0.24);
    rayFin(ctx, P([[54.6, 0.6], [56, 6], [54.4, 11.6]]), P([[72, -7], [79.6, -6.2], [85.4, -1.6], [87.6, 5], [86, 12], [80.6, 17.6], [73, 20.6], [64, 20.4]]), { fill: g([55, 6], [87, 5], ['rgba(110,90,58,0.25)', 'rgba(112,90,56,0.93)', 'rgba(120,97,58,0.95)', 'rgba(150,122,66,0.95)']), n: 17, ray: 'rgba(34,23,9,0.6)', rayW: 0.55, light: 'rgba(230,200,132,0.32)', edge: 'rgba(36,25,12,0.8)', edgeW: 0.5, open: 0.08, bow: 0.03, saw: 0.2 });
    glow(ctx, P([[53.8, 1.4], [55.2, 6], [53.8, 11.2]]), 3, '20,12,5', 0.42, 8);

    const [ex, ey] = put.at([18.8, -7.6]);
    fishEye(ctx, ex, ey, 3.9, { iris: ['#dcb04c', '#c0923a', '#8c6a2c', '#4a381c'], pr: 0.56, socket: '20,12,5', socketA: 0.5, ring: 'rgba(16,10,4,0.9)', ringW: 0.13 });
  },
};

// ---------- キンギョハナダイ ----------
// はかった 写真: メス 03（横むきの むれ。左下・まん中の 1ぴき）・09（色と せびれの とげ・目の わ）、オス 04（横から）・01（長い とげ）・07（日本の オスに 近い 色）・09（むなびれの 赤い もん）。
// 口さきから 尾の くぼみまでを 1 として、メス: からだの 高さ 0.33〜0.35、頭 0.27、目の まんなか 0.11・さしわたし 0.075、せびれ 0.23〜0.74、3本めの とげは うしろの ひれの 2ばいの 高さ、尾の 先は くぼみから 0.25 のびる・尾の 高さ 0.42。
// オス: からだの 高さ 0.31、目 0.05（からだが 大きい 分 小さく 見える）、3本めの とげは 糸の ように 0.45 のびて うしろへ なびく、尾の 先の 糸は 0.37（上）と 0.31（下）。
// 2ひきは 同じ 種類なので、おでこの まるみ・目から むなびれへの すじ・ひれの つきかたを そろえ、色と 糸の 長さだけを かえた
const GF = {
  top: [[1, 0.6], [2.8, -4.3], [7.4, -10.1], [14, -14.7], [22, -18.3], [32, -21], [44, -22.5], [57, -22.1], [70, -19.5], [83, -15.1], [94, -10.5], [102, -7.5], [109, -7.1]],
  bot: [[0.8, 4.5], [3.4, 8.4], [9, 13.2], [17, 17.4], [27, 20.8], [39, 22.7], [52, 22.7], [65, 20.8], [78, 16.8], [90, 11.8], [100, 8.2], [109, 7.1]],
  tail: [[116, -9.2], [126, -14.8], [138, -20.8], [150, -25.4], [164, -28, 1], [151.4, -21.4], [141, -14.4], [133.6, -6.8], [130.8, 0.4], [132.6, 8], [139.6, 16.4], [149.6, 24], [162.6, 31.6, 1], [148.4, 28], [136, 22.2], [125, 15.4], [116, 9.4]],
  dorsal: [6, 11, 13, 11.8, 11, 10.6, 10.8, 11.2, 11.6, 12],
  lean: [2, 3, 6.4, 5, 5, 5, 5, 5, 5.4, 5.8],
  soft: [[80.6, -29.6], [87, -28.4], [94, -25], [100.4, -20], [104, -14.8], [103, -9.6]],
  eye: [14.4, -2.6, 4.9],
};
const GM = {
  top: [[1, 0.8], [2.6, -4], [7, -9.2], [13.6, -13.4], [22, -16.6], [32, -18.8], [44, -20], [57, -19.8], [70, -17.8], [83, -14.4], [94, -10.8], [102, -8.6], [109, -8]],
  bot: [[0.8, 4.4], [3.6, 7.6], [9.6, 11.4], [18, 15], [28, 18], [40, 20], [53, 20.2], [66, 18.6], [79, 15.2], [91, 11.4], [101, 8.8], [109, 8]],
  tail: [[116, -10.4], [126, -16.8], [138, -23.4], [151, -28.6], [165, -31.8], [179, -32.6, 1], [165, -30], [152, -25.4], [141, -17.6], [133.8, -8], [131, 0.4], [133, 9], [140.4, 18.4], [151, 25.6], [161, 28.6], [171, 28.6, 1], [161, 30.6], [149, 29.4], [136, 24.6], [125, 17.4], [116, 10.8]],
  dorsal: [5.4, 11, 14, 12, 11.2, 11, 11.2, 11.6, 12, 12.6],
  lean: [2, 3.4, 5, 5.4, 5.6, 5.8, 6, 6, 6.2, 6.4],
  soft: [[81.2, -30], [89, -29], [97, -26.2], [105, -21.6], [110, -16.8], [105, -10.6]],
  eye: [13.4, -2.8, 3.8],
};

function hanadai(ctx, put, male) {
  const O = male ? GM : GF;
  const P = put;
  const F = frame(O.top, O.bot, put);
  const tail = P(O.tail);
  const front = P([[0, 2.6]]);
  const body = [...F.top, ...tail, ...F.bot.slice().reverse(), ...front];
  const g = (a, b, stops) => lgrad(ctx, ...put.at(a), ...put.at(b), stops);
  const edge = male ? 'rgba(112,18,44,0.85)' : 'rgba(158,66,8,0.82)';
  const ray = male ? 'rgba(104,10,48,0.42)' : 'rgba(170,74,0,0.4)';
  const root = male ? '196,62,84' : '240,128,40';

  // むこうがわの はらびれ
  if (male) rayFin(ctx, P([[40, 17.6], [47, 18.4]]), P([[66, 36.4], [71, 34.6], [70, 30.4], [64, 25]]), { fill: '#c04468', root: '214,120,140', rootW: 3, n: 7, ray, edge, edgeW: 0.4 });
  else rayFin(ctx, P([[41, 19], [48, 19.6]]), P([[62, 34.6], [66, 32.4], [65.4, 28.4], [61, 24]]), { fill: '#eec13c', root: '244,176,60', rootW: 3, n: 7, ray: 'rgba(170,110,0,0.4)', edge: 'rgba(168,104,10,0.7)', edgeW: 0.4 });
  // せびれ: ひくく 長い 1まい。うしろは まるく 高い
  const fillD = male ? g([64, -18], [70, -34], ['#c23a54', '#b52a50', '#9c2456', '#7c2858']) : g([64, -20], [70, -34], ['#f08428', '#f3922a', '#f6a82c', '#f4bc34']);
  const fin = { ray, rayW: 0.42, light: male ? 'rgba(255,186,170,0.28)' : 'rgba(255,240,170,0.4)', edge, edgeW: 0.42, saw: 0.12 };
  rayFin(ctx, P(along(O.top, 73, 97, 14, 1.8)), P(O.soft), { ...fin, seam: true, fill: fillD, root, rootW: 3, n: 14 });
  const db = along(O.top, 30, 75, 10, 1.8);
  const dt = db.map(([x, y], i) => [x + O.lean[i], y - 1.8 - O.dorsal[i]]);
  spinyFin(ctx, P(db), P(dt), { fill: fillD, root, rootW: 3, spine: male ? '#a3264a' : '#d8761a', spineW: 0.95, notch: 0.12, edge, edgeW: 0.4, light: fin.light });
  // 3本めの とげ: メスは ひれの 2ばいの 高さの 細い つの、オスは 糸の ように のびて うしろへ なびく
  const horn = male
    ? [[45, -34], [54, -43], [67, -49.4], [82, -53], [98, -54.6]]
    : [[43.4, -32.6], [45.4, -38.6], [48.8, -43.6], [52.4, -46.4]];
  shape(ctx, snake(P([[db[2][0], db[2][1]], ...horn]), male ? [2.6, 2.4, 1.7, 1.2, 0.8, 0.2] : [2.8, 3.2, 2.2, 1.4, 0.3], 40).outline, male ? g([40, -22], [98, -54], ['#b32c4c', '#c23a50', '#d4584e', '#dc7a50']) : g([42, -26], [52, -46], ['#f08a2a', '#f4a62e', '#f4c03c']), edge, 0.32);
  // しりびれ
  if (male) rayFin(ctx, P(along(O.bot, 66, 88, 12, -1.8)), P([[78, 26.6], [86, 28.6], [95, 28], [104, 25.6], [100, 20], [94, 13.4]]), { ...fin, fill: g([76, 16], [94, 28], ['#cf6f7e', '#b34768', '#8d3f70']), root: '206,126,140', rootW: 3.4, n: 12 });
  else rayFin(ctx, P(along(O.bot, 66, 87, 12, -1.8)), P([[74.6, 27.4], [81, 30], [89, 29.2], [95.4, 25.6], [96.6, 20], [93, 13]]), { ...fin, ray: 'rgba(170,110,0,0.4)', fill: g([76, 16], [90, 29], ['#f6b13a', '#f5c43a', '#f0cf42']), root: '246,170,60', rootW: 3.4, n: 12 });

  // からだ
  shape(ctx, body, male
    ? g([60, -20], [60, 20], ['#a5264c', '#b83250', '#c44a5a', '#cf6a70', '#d3868c', '#cf97a6', '#c49ab4', '#b489ab'])
    : g([60, -21], [60, 22], ['#ea6c18', '#f0781c', '#f3842a', '#f5903a', '#f79c40', '#f9ac44', '#fbbc4c', '#f8b84a']), null);
  const trunk = P([[18, -26], [27, -15.4], [33.4, -9.4], [36, -1], [34, 8], [27, 16], [22, 26], [118, 26], [118, -26]]);
  const row = { x0: 20, x1: 110, rows: 25, size: 1.95 };
  within(ctx, body, () => {
    if (male) {
      // 頭と 尾は あかむらさき、わきは うろこの 1まいずつに きいろの 点（01・04）
      haze(ctx, ...P.at([10, -2]), 30, 22, '196,52,72', 0.6);
      ctx.fillStyle = g([88, 0], [178, 0], ['rgba(188,44,72,0)', 'rgba(188,44,72,0.75)', 'rgba(186,42,70,0.95)', 'rgba(190,48,68,1)', 'rgba(208,74,66,1)', 'rgba(222,112,70,1)']);
      ctx.fillRect(-120, -90, 240, 180);
      haze(ctx, ...P.at([18, 11]), 22, 8, '222,160,196', 0.62);
      scaleTone(ctx, trunk, F.at, { ...row, rgb: '248,204,84', a: 0.92, amount: (x, v) => clamp(1.25 - Math.abs(v - 0.5) * 2.7) * clamp((x - 26) / 20) * clamp((112 - x) / 26), seed: 2761, spread: 0.3, rx: 0.36, ry: 0.32 });
      scaleRows(ctx, trunk, F.at, { ...row, rgb: '120,18,52', a: 0.4, width: 0.27, seed: 2762, drop: 0.1, v0: 0.02, v1: 0.98 });
    } else {
      // ほおから のどは きいろ、わきは うろこの ふちが ももいろ（09）。尾は 先へ むかって きいろ
      haze(ctx, ...P.at([17, 13]), 24, 9, '252,204,60', 0.85);
      haze(ctx, ...P.at([62, -4]), 36, 13, '244,118,74', 0.5);
      ctx.fillStyle = g([98, 0], [162, 0], ['rgba(246,150,36,0)', 'rgba(247,160,36,0.65)', 'rgba(248,178,38,0.95)', 'rgba(248,200,48,1)', 'rgba(246,214,60,1)']);
      ctx.fillRect(-120, -90, 240, 180);
      scaleTone(ctx, trunk, F.at, { ...row, rgb: '255,196,90', a: 0.5, amount: (x, v) => clamp(1.1 - Math.abs(v - 0.46) * 2.4) * clamp((x - 24) / 20) * clamp((112 - x) / 24), seed: 2763, spread: 0.4, rx: 0.36, ry: 0.32 });
      scaleRows(ctx, trunk, F.at, { ...row, rgb: '196,52,40', a: 0.4, width: 0.27, seed: 2764, drop: 0.1, v0: 0.02, v1: 0.96 });
    }
    // 尾の すじ: 2つの 先へ むかって ひろがる
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const u = Math.abs(t - 0.5) * 2;
      const up = t < 0.5 ? -1 : 1;
      stroke(ctx, P([[106 + 4 * Math.abs(Math.sin(i * 2.3)), -5.6 + 11.6 * t], [120, up * (1 + 11.4 * u)], [131 + 9 * u, up * (1.4 + 18.4 * u)], [132 + 26 * u * u, up * (2 + 26 * u)]]), i % 2 ? fin.light : ray, 0.42);
    }
    // えらぶた
    crease(ctx, P([[25, -9], [28, -2], [27, 6], [21, 12]]), 2, male ? '110,16,44' : '176,70,10', 0.36);
    crease(ctx, P([[31, -12.4], [35.4, -5.4], [36, 1.4], [33.6, 8.6], [27, 15.4], [19, 16.6]]), 3.4, male ? '96,10,40' : '168,62,6', 0.5, 12);
    crease(ctx, P([[30, -11.4], [34, -5], [34.4, 1.2], [32, 7.8], [26, 14]]), 1, '255,250,230', 0.4, 4);
  });
  softEdge(ctx, body, 6.5, 0.24, male ? '80,0,40' : '150,40,0');

  // 目の したから むなびれの つけねへの すじ
  const [x0, y0] = O.eye;
  within(ctx, body, () => {
    const band = [[x0 + 2.4, y0 + 3.8], [23, 5.2], [30, 6.6], [37.4, 7.4]];
    const up = band.map(([x, y]) => [x + 0.6, y - 2.8]);
    if (male) {
      for (const k of [1.5, 1.15, 0.8]) shape(ctx, snake(P(band), [1.2, 2.6, 3.2, 0.8].map((w) => w * k), 24).outline, 'rgba(236,96,44,0.42)', null);
      crease(ctx, P(band.map(([x, y]) => [x, y + 2.8])), 2, '188,120,206', 0.6, 5);
    } else {
      crease(ctx, P(up), 3.2, '226,66,24', 0.75, 6);
      for (const k of [1.3, 1, 0.7]) shape(ctx, snake(P(band), [1.2, 2.8, 2.7, 0.5].map((w) => w * k), 24).outline, 'rgba(136,84,222,0.6)', null);
      crease(ctx, P(band.map(([x, y]) => [x, y + 0.2])), 1, '196,164,255', 0.6, 4);
    }
    // 口: 小さく、すこし 上むき
    crease(ctx, P([[2.4, -1.4], [5.4, 1.4], [8.4, 5], [8.2, 7]]), 1.3, male ? '110,14,40' : '170,60,0', 0.3);
    shape(ctx, snake(P([[-0.2, 2.8], [3, 3.6], [5.8, 4.7], [8, 5.9]]), [0.4, 0.75, 0.65, 0.15], 20).outline, male ? 'rgba(86,8,34,0.9)' : 'rgba(136,42,4,0.9)', null);
    crease(ctx, P([[1.6, 6.4], [4.4, 8.2], [8, 9.6]]), 1, male ? '110,14,40' : '176,76,0', 0.35, 4);
  });
  for (const [x, y, q] of [[6.4, -5.6, 0.5], [7.8, -6.8, 0.38]]) disc(ctx, ...P.at([x, y]), q, male ? 'rgba(80,6,30,0.75)' : 'rgba(134,44,0,0.75)');

  const cut = (L, a, b) => put(L.filter(([x]) => x >= a && x <= b));
  for (const [L, a, b] of [[F.T, 0, 32], [F.T, 96, 109], [F.B, 0, 36], [F.B, 45, 67], [F.B, 86, 109]]) rim(ctx, cut(L, a, b), 0.72, edge, 0.4);
  stroke(ctx, [F.top[F.top.length - 1], ...tail, F.bot[F.bot.length - 1]], edge, 0.48);
  stroke(ctx, [F.top[1], F.top[0], ...front, F.bot[0], F.bot[1]], edge, 0.65);

  // 手前の はらびれ・むなびれ
  if (male) {
    rayFin(ctx, P([[34.6, 17], [42.6, 18]]), P([[62, 42.6], [68, 41.6], [69.4, 37.4], [66, 31.6], [58, 24]]), { ...fin, fill: g([38, 17], [66, 41], ['rgba(200,70,96,0)', 'rgba(200,64,90,0.96)', '#c23658', '#b92c5a', '#a93470', '#8a48a6', '#7a56c4']), n: 9, open: 0.12 });
    rayFin(ctx, P([[36.6, 4.4], [37.4, 7.6], [36.4, 11]]), P([[55, -1.6], [62.6, 0], [65.6, 4.6], [65, 9.8], [60.6, 14.2], [53, 16.4], [46, 16]]), { ...fin, fill: g([37, 7], [65, 6], ['rgba(238,120,90,0.5)', 'rgba(250,214,200,0.5)', 'rgba(250,220,214,0.46)']), n: 14, ray: 'rgba(120,30,60,0.42)', edge: 'rgba(130,40,70,0.65)', open: 0.08 });
    // 先の ほうの こい あかむらさきの もん
    for (let k = 1; k <= 8; k++) shape(ctx, ell(...P.at([57.6, 4.6]), 5.4 * (0.62 + k * 0.05), 3.6 * (0.62 + k * 0.05), 18, 0.5), 'rgba(176,16,74,0.24)', null);
  } else {
    rayFin(ctx, P([[35, 18.2], [43, 19.2]]), P([[56, 39.6], [61, 38.4], [62.8, 34.4], [61, 29.4], [56, 24.4]]), { ...fin, ray: 'rgba(170,110,0,0.42)', fill: g([39, 19], [58, 39], ['rgba(250,190,70,0)', 'rgba(248,190,64,0.96)', '#f6c640', '#f4d044', '#f2d84c', '#f0dc58']), n: 8, edge: 'rgba(170,108,10,0.8)', open: 0.12 });
    rayFin(ctx, P([[37, 3.4], [38, 7.2], [36.8, 11.2]]), P([[55, -4], [62, -2.4], [65.4, 2.4], [65.4, 8], [61.4, 13], [54, 15.8], [46.4, 15.8]]), { ...fin, ray: 'rgba(176,104,0,0.42)', fill: g([37, 7], [65, 5], ['rgba(250,170,50,0.5)', 'rgba(250,196,56,0.86)', 'rgba(247,212,72,0.84)']), n: 14, edge: 'rgba(172,104,10,0.78)', open: 0.08, bow: 0.02 });
  }

  const [ex, ey] = put.at([x0, y0]);
  const er = O.eye[2];
  within(ctx, body, () => fishEye(ctx, ex, ey, er, male
    ? { iris: ['#f0b070', '#d8806a', '#b4506a', '#8a2c50'], pr: 0.6, socket: '90,10,36', socketA: 0.4, ring: 'rgba(70,6,30,0.85)' }
    : { iris: ['#f2b860', '#c98cb8', '#8f62dc', '#6a42c8'], pr: 0.56, socket: '150,50,10', socketA: 0.3, ring: 'rgba(74,34,132,0.85)' }));
}

const seaGoldie = {
  group: 'perch', level: 2, similar: ['clownfish', 'seabream', 'fireGoby'],
  box: [-84, -50, 86, 40],
  draw(ctx) {
    hanadai(ctx, pose({ deg: 4, cx: 82, bend: (x) => -4 * ((x - 60) / 80) ** 2 }), false);
  },
};

const maleGoldie = {
  box: [-90, -54, 97, 44],
  draw(ctx) {
    hanadai(ctx, pose({ deg: 6, cx: 88, y: 2, bend: (x) => -3 * ((x - 60) / 80) ** 2 }), true);
  },
};

export const SPECIES = { blackRockfish, chickenGrunt, longtoothGrouper, seaGoldie };
// 見分けポイントの 印の 場所（marks の じゅんに 1つずつ、描いた ところの 上。3つめの 数は 番号を 出す がわ: 右 1・左 -1）。線が 目や 顔を よこぎらない がわに 出す
export const MARK_POINTS = {
  blackRockfish: [[-62, -33, -1], [38, 10, 1], [-76, -18, -1], [10, -33, 1]],
  chickenGrunt: [[-28, 32, -1], [16, -2, 1], [-8, -31, 1], [79, 2, 1]],
  longtoothGrouper: [[13, -5, 1], [-80, 6, -1], [87, 0, 1], [-19, -36, -1]],
  seaGoldie: [[-6, -8, 1], [-51, 3, 1], [68, -23, 1], [-30, 30, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵。marks は [見分けポイントの 番号（0から）, x, y, 出す がわ]。
// ウリボウは せなかが まだ しまもようなので「せなかは ちゃいろ」は 出さない
chickenGrunt.alt = { ...youngGrunts, marks: [[0, -35, 53, -1], [2, -10, -3, 1], [3, 73, 29, 1]] };
// オスは オレンジいろでは なく、顔の すじも だいだい、ひれも きいろく ないので、尾の 形だけ
seaGoldie.alt = { ...maleGoldie, marks: [[2, 54, -17, 1]] };
