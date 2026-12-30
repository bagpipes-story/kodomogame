// catalog/deep14.js — しんかいの ずかん画（v0.58.0 で 足した 10種の うち 2種: ソデイカ・クマサカガイ）。
// きまりは catalog/deep.js の 先頭。
// - 写真で 体の 比を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに ある。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（むきも しせいも 自分で 決めた）

import {
  PI, ell, shape, stroke, disc, within, lgrad, rgrad, seeded, resample, snake,
} from '../draw.js';

// ---------- 部品（2つの 種類で 使う） ----------
const RAD = PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mixNum = (a, b, t) => a + (b - a) * t;
const mixPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t); // 2つの 色 [r, g, b] の あいだ
const css = (c, al = 1) => `rgba(${c.map((v) => Math.round(clamp(v, 0, 255))).join(',')},${al})`;
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
// 色の ものさし: stops = [[0, 色], …, [1, 色]] の t の ところの 色
function ramp(stops, t) {
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [a, b] = [stops[i], stops[i + 1]];
  return mix3(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0])));
}
const norm3 = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((q) => q / l);
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const LIGHT = norm3([-0.5, -0.62, 0.62]); // 光は 左上の 手前から（ほかの 絵と 同じ）

// 形の 計算は なんど 描いても 同じなので、1かいめに 計算して おぼえて おく（ずかんは 同じ 絵を 小さい 絵・影・詳細で なんども 描く）
const kept = {};
const once = (key, make) => (kept[key] ??= make());

// 点・短い 線・形は、同じ 色を 1回で まとめて ぬる（数が 多いので、1つずつ ぬると おそい）
// とても 小さい 点は、円では なく 同じ 広さの 6かくけいで ぬる（見た目は 同じで はやい）
const HEX = steps(0, 5, 5).map((i) => [Math.cos((i / 3) * PI) * 1.1, Math.sin((i / 3) * PI) * 1.1]);
function dotsAt(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    if (r < 0.3) {
      ctx.moveTo(x + HEX[0][0] * r, y + HEX[0][1] * r);
      for (let i = 1; i < 6; i++) ctx.lineTo(x + HEX[i][0] * r, y + HEX[i][1] * r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, PI * 2);
    }
  }
  ctx.fillStyle = color;
  ctx.fill();
}
function linesAt(ctx, list, color, width, cap = 'round') {
  ctx.beginPath();
  for (const l of list) l.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
function fillPoly(ctx, pts, color) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.fillStyle = color;
  ctx.fill();
}
// 点の ならびの i ばんめ（とちゅうも なめらかに）
function pick(list, i) {
  const k = clamp(i, 0, list.length - 1.001);
  return mixPt(list[Math.floor(k)], list[Math.floor(k) + 1], k - Math.floor(k));
}
// ふちの ない やわらかい 光・かげ
function haze(ctx, x, y, r, rgb, a) {
  ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.55})`, `rgba(${rgb},${a * 0.16})`, `rgba(${rgb},0)`]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// 2本の 線 A・B の あいだを こまかい 帯（n だん）で ぬる。だんを 20くらいに すると、さかいが 見えない。
// thin = 帯 2まいぶんだけ ぬる（すけない 色の とき。つぎの 帯が 上から かさなるので すきまは 出ず、広い 面を なんども ぬらなくて すむ）
function bands(ctx, A, B, n, tint, thin = false) {
  let near = A;
  for (let k = 0; k < n; k++) {
    const p = thin ? near : A.map((a, i) => mixPt(a, B[i], k / n));
    if (thin) near = A.map((a, i) => mixPt(a, B[i], (k + 1) / n));
    const end = !thin || k > n - 3 ? B : A.map((a, i) => mixPt(a, B[i], (k + 2) / n));
    fillPoly(ctx, [...p, ...end.slice().reverse()], tint((k + 0.5) / n));
  }
}

// ---------- ソデイカ ----------

// ソデイカ（ななめ 上から。あたまが 左下・どうの 先が 右上）: 1メートルにも なる、あつい 肉の 大きな イカ。
// おとなの よい 写真は 手に 入らなかった。うで・まく・目・ひれの つきかたは 子どもの イカの 写真（01・02・09・12）で はかり、おとなの 形は 資料の 数字に あわせた。
// 比（どうの 長さ = 1）: ひれの はしから はしまで 09で 1.1・資料で 1.0 くらい → 絵は 1.0（むこうがわ 0.46・手前 0.54）、
//   ひれの かどは 先から 0.25〜0.55 → 0.5、どうの はば 09で 0.5（子ども）→ おとなは ほそく 0.42、
//   あたまの はば（目を ふくむ）÷ どうの はば 09で 0.9 → おとなは 0.8、目の さしわたし ÷ どうの はば 0.26 → 0.25、
//   いちばん 長い 3ばんめの うで（どうの 長さ = 1）: 子どもは 0.9・おとなは みじかい → 0.62、つけねの 太さ ÷ うでの 長さ 0.15。
//   まくの はば ÷ うでの まんなかの 太さ: 01・09・12で 2〜3 → 2.6（せまいと カニの はさみに 見えた）、すじは 1本の うでに 18本
// - しるしの ひれは、どうの 前の ふちから すぐ はじまり、先まで つづく 1つの 大きな ひしがた。かどを はっきり 出して、
//   たまごがたの ひれの アオリイカ・先だけの ひれの ダイオウイカと 影だけで 分ける
// - ひれは あつい 肉。どうとの さかいには 線を 引かず、かげの うつりかわりだけで つなぐ（線を 引くと はりつけた 紙に 見える）
// - 3ばんめの うでは ゆるい S字で、先を すこし 外へ むける（2本とも 内へ まげると はさみに 見えた）。芯は 先まで つづけ、きゅうばんを ならべる。
//   まくは うでの ふちの うすい かわ: 半分 すけて、ふちが ゆるく なみうち、すじは 平行（01・02・09・12）
// - ながい うで 2本は 3ばんめと 4ばんめの あいだから 出し、まくの むこうに すかして あたまから つづいて いるのを 見せる
// - 色の つぶは 小さく うすく。1メートルの 体では 点に しか 見えず、とおくからは むらの ない 赤に 見える
const DS = { ox: -26, oy: 25, c: Math.cos(29 * RAD), s: Math.sin(29 * RAD) };
// 体に そった 場所（u = どうの 前の ふち 0、＋が うでの がわ・−が 先。v = はば。＋が 手前＝右下）を 紙の 上の 点に
const ds = (u, v) => [DS.ox - u * DS.c + v * DS.s, DS.oy + u * DS.s + v * DS.c];
const dsAll = (list) => list.map(([u, v, k]) => (k ? [...ds(u, v), 1] : ds(u, v)));
const DS_RED = [[0, [84, 18, 22]], [0.22, [124, 24, 26]], [0.45, [176, 36, 32]], [0.68, [212, 58, 46]], [0.86, [232, 98, 78]], [1, [246, 146, 120]]];
const DS_EDGE = 'rgba(82,16,22,0.95)';
// どうの はんぶんの はば（前の ふち → 先）。前は 太い つつ、うしろは 円すいに ほそく なって ひれと いっしょに なる
const DS_W = [[1, 18.6], [-3, 20], [-10, 20.9], [-20, 21.2], [-32, 20.4], [-44, 18.4], [-56, 15.4], [-68, 11.6], [-80, 7.4], [-90, 4.2], [-96, 1.9], [-99.6, 0]];
// ひれの ふち（前の つけね → かど → 先）。手前と むこうで すこし ちがう 形（およいで いる ところ。鏡の ように 同じだと 作りものに 見える）
const DS_FIN = {
  near: [[0.6, 18.8], [-4, 24], [-12, 31.4], [-23, 41.6], [-34, 49.6], [-42, 53.6], [-48.4, 54.4], [-54.6, 51.4], [-62.4, 42], [-73, 29], [-83, 18.8], [-90, 12], [-95.6, 7], [-99.6, 3.4], [-101.6, 0]],
  far: [[0.6, -18.8], [-5, -23.4], [-15, -29.8], [-28, -37.4], [-40, -43.6], [-48, -46.6], [-54, -46.8], [-59, -44], [-67, -35.4], [-77, -24.6], [-87, -14.6], [-94, -8.2], [-99, -3.8], [-101.6, 0]],
};
// うで: s = 芯（つけね → 先）、w = 太さ、web = うすい まくの はば（うちがわ in = -1 / 1 の がわ）
const DS_ARMS = [
  { s: [[13, 3], [26, 4.6], [38, 9], [50, 8.4]], w: [7, 6.6, 4.6, 0.6], dim: 1 }, // 4ばんめ（おなかがわ。おくに すこし 見える）
  { s: [[13, -4], [27, -6.4], [40, -5], [51, -9]], w: [7, 6.6, 4.6, 0.6], dim: 1 },
  { s: [[11, -8], [18, -17.4], [26, -26], [36, -32.4], [46, -34.6], [55.4, -34.4], [64, -38.8]], w: [9.4, 9.2, 8.2, 6.8, 5, 3, 0.6], web: 18.5, side: 1 },
  { s: [[11, 8.6], [17.4, 18.6], [25, 28], [34.6, 35.2], [45.6, 37.8], [55, 36.8], [64, 41]], w: [9.8, 9.6, 8.6, 7.2, 5.2, 3.2, 0.6], web: 19.5, side: -1 },
  { s: [[12, -5.4], [22, -9.6], [32, -12], [41, -10.6], [48, -5.4]], w: [8.6, 8, 6.4, 4, 0.6] },
  { s: [[12, 5.6], [22, 10.4], [33, 13.4], [43, 13.6], [51, 18]], w: [9, 8.6, 6.8, 4.2, 0.6] },
  { s: [[11, -2.4], [21, -3], [31, -1.8], [39, 1.8]], w: [8, 7.4, 5, 0.6] },
  { s: [[11, 2.6], [21, 4.4], [30, 4.8], [39, 2.2], [45, -2.4]], w: [8.2, 7.6, 5.8, 3.4, 0.6] },
];
// うで 1本を まるく ぬる: 帯を 光の がわから かげの がわへ 重ねる
function dsLimb(ctx, S, { dim = 0, lift = 0, n: fine = 13 } = {}) {
  const m = Math.floor(S.c.length / 2);
  const [a, b] = [S.up[m], S.down[m]];
  const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  const nv = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; // up → down の むき
  shape(ctx, S.outline, css(ramp(DS_RED, 0.3)));
  const half = (l) => l.filter((_, i) => i % 2 === 0 || i === l.length - 1); // 帯の 点は 半分で たりる（ふちの 線は ぜんぶの 点で 引く）
  bands(ctx, half(S.up), half(S.down), fine, (t) => {
    const q = t * 2 - 1;
    const n = [nv[0] * q, nv[1] * q, Math.sqrt(1 - q * q)];
    return css(ramp(DS_RED, 0.24 + 0.52 * dot(n, LIGHT) - dim * 0.16 + lift));
  }, true);
}

const diamondSquid = {
  group: 'squid', level: 2, similar: ['giantSquid', 'colossalSquid', 'fireflySquid'],
  box: [-112, -44, 65, 96],
  draw(ctx) {
    const rnd = seeded(5814);
    const N = 42;
    const arms = once('arms', () => DS_ARMS.map((d) => ({ ...d, A: snake(dsAll(d.s), d.w, 40) })));
    const K = ds(13, 0); // うでの つけね: ここの 近くでは 線を 出さない（あたまと 1つに つながる）
    const line = (r0 = 5, r1 = 15) => rgrad(ctx, ...K, r1, ['rgba(82,16,22,0)', DS_EDGE], ...K, r0);

    // ---- ながい うで（しょくわん）2本: 3ばんめと 4ばんめの うでの あいだから 出る。おなじ 太さの えの 先の 4ぶんの1だけ すこし 太く、先は まるい（01） ----
    // さいごに かさねる まくが うすく すけるので、あたまから つづいて いるのが 見える（まくの 下から 急に 出ると、ういて 見えた）
    for (const [l, v] of [[[[12, -7], [26, -14.4], [40, -19], [52, -20], [62, -21], [71, -25], [78.4, -29.8]], 1], [[[12, 7.4], [26, 17], [40, 23.4], [52, 25.2], [63, 25.4], [73, 29], [82, 33]], -1]]) {
      const S = once(`long${v}`, () => snake(dsAll(l), [3.6, 3.2, 3, 2.9, 2.9, 2.9, 2.9, 3.1, 3.7, 4.2, 4.2, 3.7, 2.4], 52));
      dsLimb(ctx, S, { lift: 0.16, n: 8 });
      const e = v > 0 ? S.down : S.up;
      dotsAt(ctx, steps(38, 50, 24).map((i, k) => [...mixPt(pick(S.c, i), pick(e, i), [0.72, 0.1, 0.42][k % 3] - 0.12), 0.34]), 'rgba(255,230,216,0.92)'); // こんぼうの きゅうばん
      stroke(ctx, S.outline, DS_EDGE, 0.45);
    }

    // ---- 8本の うで ----
    const webShape = ({ A, web: wide, side }) => {
      // うすい まく: うでの うちがわ（きゅうばんの がわ）の ふちから はえた「うでの ふちの かわ」。先まで つづき、
      // ふちは ゆるく なみうつ。20本の ほそい すじが 支える（01・02・09・12）。芯より ずっと うすい 色に して、つばさでは なく うでに 見せる
      const E = side > 0 ? A.up : A.down; // うでは 左へ のびるので、芯の「右がわ」が 紙の 上
      const O = side > 0 ? A.down : A.up;
      const from = 5;
      const root = [];
      const rim = [];
      for (let i = from; i < 40; i++) {
        const t = (i - from) / (39 - from);
        const h = wide * Math.min(1, t * 4.5) ** 0.6 * (1 - t ** 2.6) ** 0.9;
        const lean = 0.32 * (1 - t);
        const l = Math.hypot(E[i][0] - O[i][0], E[i][1] - O[i][1]) || 1;
        const n = [(E[i][0] - O[i][0]) / l, (E[i][1] - O[i][1]) / l];
        const j = Math.min(39, i + 1);
        const k = Math.hypot(A.c[j][0] - A.c[j - 1][0], A.c[j][1] - A.c[j - 1][1]) || 1;
        const d = [(A.c[j][0] - A.c[j - 1][0]) / k, (A.c[j][1] - A.c[j - 1][1]) / k];
        root.push(mixPt(A.c[i], E[i], 0.5));
        rim.push([E[i][0] + (n[0] + d[0] * lean) * h, E[i][1] + (n[1] + d[1] * lean) * h]);
      }
      // うでの まがりの うちがわは 点が つまるので、ならして なめらかな ふちに してから、ゆるい なみを つける
      for (let k = 0; k < 14; k++) for (let i = 1; i < rim.length - 1; i++) rim[i] = mixPt(rim[i], mixPt(rim[i - 1], rim[i + 1], 0.5), 0.6);
      const at = (list, t) => pick(list, t * (root.length - 1));
      const fold = (t) => Math.sin(t * 17 + side) + 0.5 * Math.sin(t * 29 + 2 + side * 2);
      const even = resample(rim, rim.length - 1);
      const top = steps(0, 1, 110).map((t) => mixPt(at(root, t), at(even, t), 1 + 0.055 * fold(t) * Math.min(1, t * 6)));
      const foot = steps(0, 1, 110).map((t) => at(root, t));
      return { top, foot, fold };
    };
    const web = (arm) => {
      const { side } = arm;
      const { top, foot, fold } = once(`web${side}`, () => webShape(arm));
      fillPoly(ctx, [...foot, ...top.slice().reverse()], 'rgba(249,190,182,0.5)');
      bands(ctx, foot, top, 14, (t) => `rgba(206,70,62,${0.05 * (1 - t * 0.8)})`);
      // ひだの 明るい ところと くらい ところ（ふちが ゆれて いるので、うでから ふちへ むかって 出る）
      for (let i = 0; i < 110; i += 2) { const f = fold((i + 1) / 110 + 0.05); fillPoly(ctx, [foot[i], foot[i + 2], top[i + 2], top[i + 1], top[i]], f > 0 ? `rgba(255,240,234,${f * 0.17})` : `rgba(176,52,54,${-f * 0.1})`); }
      // すじは うでの つけねで 太く、ふちへ 行くほど ほそい（09）
      const ribs = steps(1, 19, 18).map((k) => {
        const i = Math.round((k / 20) * 110);
        const mid = [0, 0.3, 0.65, 0.98].map((t) => mixPt(foot[i], top[Math.min(110, i + 2)], t));
        const l = Math.hypot(mid[3][0] - mid[0][0], mid[3][1] - mid[0][1]) || 1;
        const n = [-(mid[3][1] - mid[0][1]) / l, (mid[3][0] - mid[0][0]) / l];
        const bow = (q, t, w) => [q[0] + n[0] * (w + side * 0.9 * Math.sin(PI * t)), q[1] + n[1] * (w + side * 0.9 * Math.sin(PI * t))];
        const w = [0.52, 0.34, 0.24, 0.14];
        return [...mid.map((q, m) => bow(q, m / 3, w[m])), ...mid.map((q, m) => bow(q, m / 3, -w[m])).reverse()];
      });
      ctx.beginPath();
      for (const r of ribs) { r.forEach(([x, y], m) => ctx[m ? 'lineTo' : 'moveTo'](x, y)); ctx.closePath(); }
      ctx.fillStyle = 'rgba(172,50,52,0.55)';
      ctx.fill();
      const spots = [];
      for (let k = 0; k < 150; k++) { const i = 3 + Math.floor(rnd() * 100); spots.push([...mixPt(foot[i], top[i], 0.2 + rnd() * 0.76), 0.14 + rnd() * 0.12]); }
      dotsAt(ctx, spots, 'rgba(150,28,34,0.5)');
      stroke(ctx, top.filter((_, i) => i % 2 === 0), 'rgba(168,52,54,0.7)', 0.42);
    };
    // うでの きゅうばん: まくの つけねに そって 先まで ならぶ（まくが 主役に 見えない ように、芯が うでだと わかる 目じるし。02・09）
    const cups = ({ A, side }) => {
      const [E, O] = side > 0 ? [A.up, A.down] : [A.down, A.up];
      const list = steps(0, 1, 23).map((t, k) => { const i = 6.5 + 31.5 * t; return [...mixPt(pick(E, i), pick(O, i), k % 2 ? 0.34 : 0.14), 0.82 - 0.5 * t]; });
      dotsAt(ctx, list.map(([x, y, r]) => [x + 0.12, y + 0.16, r + 0.24]), 'rgba(92,14,22,0.55)');
      dotsAt(ctx, list, 'rgba(255,218,204,0.95)');
      dotsAt(ctx, list.map(([x, y, r]) => [x + 0.06, y + 0.08, r * 0.46]), 'rgba(168,62,58,0.75)');
    };
    for (const a of arms) {
      if (a.web) web(a);
      dsLimb(ctx, a.A, { dim: a.dim, n: a.dim ? 9 : 13 });
      const pt = [];
      for (let k = 0; k < 100; k++) { const i = 3 + Math.floor(rnd() * 32); pt.push([...mixPt(a.A.up[i], a.A.down[i], 0.08 + rnd() * 0.84), 0.12 + rnd() * rnd() * 0.16]); }
      dotsAt(ctx, pt, 'rgba(84,12,20,0.36)');
      if (a.web) cups(a);
      stroke(ctx, [...a.A.up, a.A.outline[41], ...a.A.down.slice().reverse()], line(), 0.6);
    }

    // ---- あたま: どうより ほそく、みじかい。目の ところで 左右へ ふくらむ。どうの 前の ふちの 中へ 入る ----
    const headSide = (sd) => [[-6, 14.4], [0, 14.4], [4, 15.6], [8, 16.4], [12, 15.6], [16, 12.6], [20, 9]].map(([u, v]) => [u, v * sd]);
    const head = dsAll([...headSide(-1), [22, 0], ...headSide(1).reverse()]);
    // まるみは どうと 同じ 光。前の ほうは うすく して うでへ とけこませる（はっきり 終わらせると、うでの 上に まるい 布を のせた ように 見えた）
    const skinAt = (q) => ramp(DS_RED, 0.26 + 0.54 * dot([DS.s * q, DS.c * q, Math.sqrt(1 - q * q)], LIGHT));
    const across = (al) => lgrad(ctx, ...ds(6, -17), ...ds(6, 17), steps(-0.96, 0.96, 7).map((q) => css(skinAt(q), al)));
    for (let k = 0; k < 9; k++) {
      const u = 8 + k * 1.3;
      fillPoly(ctx, dsAll([[-6, -14.4], [0, -14.4], [4, -15.6], [Math.min(8, u), -16.2], [u, -15 + k * 0.7], [u + 2.6, -7 + k * 0.4], [u + 3, 0], [u + 2.6, 7 - k * 0.4], [u, 15 - k * 0.7], [Math.min(8, u), 16.2], [4, 15.6], [0, 14.4], [-6, 14.4]]), across(0.34));
    }
    within(ctx, head, () => {
      const pt = [];
      for (let k = 0; k < 180; k++) pt.push([...ds(-4 + rnd() * 23, (rnd() + rnd() - 1) * 14.6), 0.13 + rnd() * rnd() * 0.18]);
      dotsAt(ctx, pt, 'rgba(84,12,20,0.36)');
    });

    // ---- 目: あたまの よこに 大きく つく（09・12）。にぶい 銀いろの まくに くろい ひとみ。むこうは ふちだけ 見える ----
    const eye = (u, v, r, sq, near) => {
      const E = ell(...ds(u, v), r, r * sq, 26, -29 * RAD);
      const c = ds(u, v);
      const o = Math.sign(v);
      shape(ctx, E, lgrad(ctx, ...ds(u, v - o * r), ...ds(u, v + o * r), ['#6e2426', '#85483f', '#a08a80', '#6b6068']), null);
      const q = ds(u + 0.3, v + o * (near ? 0.6 : 1.5));
      within(ctx, E, () => {
        shape(ctx, ell(...q, r * 0.7, r * sq * 0.74, 22, -29 * RAD), '#15101a', 'rgba(60,40,44,0.7)', 0.5);
        haze(ctx, c[0], c[1] - r * sq, r * 1.1, '70,10,18', 0.6); // まぶたの かげ
      });
      // ふちの 線は 外がわ ほど こく（まるごと ふちどると、はめこんだ 玉に 見える）
      stroke(ctx, E, lgrad(ctx, ...ds(u, v - o * r), ...ds(u, v + o * r), ['rgba(82,16,22,0.35)', 'rgba(82,16,22,0.9)', DS_EDGE]), 0.7);
      disc(ctx, q[0] - (near ? 1 : 0.7), q[1] - (near ? 1 : 0.1), near ? 0.6 : 0.4, 'rgba(255,255,255,0.88)');
    };
    const headLine = lgrad(ctx, ...ds(8, 0), ...ds(20, 0), [DS_EDGE, 'rgba(82,16,22,0.8)', 'rgba(82,16,22,0)']);
    for (const sd of [-1, 1]) stroke(ctx, dsAll(headSide(sd)), headLine, 0.65);
    eye(8, -14.4, 5.4, 0.5, false);
    eye(8, 12.8, 5.6, 0.82, true);

    // ---- ひれ: どうの はしから はしまで。つけねから ふちへ 15だんで 色を かえる ----
    // 先は 左右を 1本の 線で つないでから 分ける（べつべつに ひくと、先に かどが 出た）
    const rimAll = once('fin', () => resample(dsAll([...DS_FIN.near, ...DS_FIN.far.slice(0, -1).reverse()]), N * 4));
    const tail = ds(DS_FIN.near[DS_FIN.near.length - 1][0], 0);
    const mid = rimAll.reduce((b, q, i) => (Math.hypot(q[0] - tail[0], q[1] - tail[1]) < Math.hypot(rimAll[b][0] - tail[0], rimAll[b][1] - tail[1]) ? i : b), 0);
    for (const sd of [-1, 1]) {
      const [edge, root] = once(`fin${sd}`, () => [resample(sd > 0 ? rimAll.slice(0, mid + 1) : rimAll.slice(mid).reverse(), N), resample(dsAll(DS_W.map(([u, w]) => [u, w * 0.8 * sd])), N)]);
      const F = [...root, ...edge.slice().reverse()];
      const tone = sd > 0 ? [0.36, 0.62] : [0.6, 0.76];
      fillPoly(ctx, F, css(ramp(DS_RED, tone[1])));
      bands(ctx, root, edge, 15, (t) => css(ramp(DS_RED, mixNum(tone[0], tone[1], t ** 0.7) + 0.05 * Math.sin(t * 5))), true);
      within(ctx, F, () => {
        // ゆるい 波（あつい ひれが うねって およぐ）: 明るい ところと くらい ところを ふちに そって おく
        for (const [u, v, r, rgb, a] of sd > 0
          ? [[-30, 36, 24, '255,170,140', 0.3], [-52, 44, 17, '255,190,160', 0.32], [-70, 26, 20, '92,10,20', 0.24], [-12, 26, 13, '92,10,20', 0.24]]
          : [[-34, -34, 22, '255,190,160', 0.36], [-56, -40, 15, '92,10,20', 0.2], [-74, -20, 17, '255,180,150', 0.22], [-14, -25, 12, '92,10,20', 0.18]]) haze(ctx, ...ds(u, v), r, rgb, a);
        // ふちは うすくて すこし すける
        for (const [w, a] of [[5, 0.14], [3, 0.19], [1.4, 0.24]]) stroke(ctx, edge, `rgba(255,190,170,${a})`, w);
      });
      // 肉の すじ: つけねから ふちへ おうぎの ように（うすく。こいと 魚の ひれに 見える）
      for (const [color, d] of [['rgba(104,14,24,0.13)', 0], ['rgba(255,176,150,0.13)', 0.5]]) {
        linesAt(ctx, steps(1, N - 4, 66).map((i) => { const k = i + d + rnd() * 0.5; const p = (t) => mixPt(pick(root, k), pick(edge, k + 1 * t), t); const [t0, t1] = [0.16 + rnd() * 0.4, 0.62 + rnd() * 0.34]; return [p(t0), p(t1)]; }), color, 0.45, 'butt');
      }
      const pt = [[], []];
      for (let k = 0; k < 400; k++) {
        const i = Math.floor(rnd() * (N - 3));
        pt[k % 3 ? 0 : 1].push([...mixPt(root[i], edge[i], 0.1 + 0.88 * rnd() ** 0.8), 0.12 + rnd() * 0.13]);
      }
      dotsAt(ctx, [...pt[0], ...pt[1]], 'rgba(92,10,20,0.34)');
    }
    stroke(ctx, rimAll.filter((_, i) => i % 2 === 0 || i > rimAll.length - 2), DS_EDGE, 0.7);

    // ---- どう: ふとい つつ。はば方向に 22だんで まるく ぬる（ひれとの さかいは 線なしで、かげだけで つなぐ） ----
    const at = (s) => resample(dsAll(DS_W.map(([u, w]) => [u - (1 - s * s) * -2.4 * clamp(1 + u / 8), w * s])), N);
    const lim = 1;
    const rows = once('body', () => steps(-lim, lim, 22).map(at));
    const collar = steps(-1, 1, 16).map((s) => ds(1 + 2.6 * (1 - s * s) + 1.4 * Math.exp(-((s / 0.25) ** 2)), 18.6 * s));
    const body = [...rows[0], ...rows[22].slice().reverse(), ...collar.slice().reverse()];
    within(ctx, head, () => { for (let k = 0; k < 8; k++) stroke(ctx, collar, 'rgba(60,6,16,0.09)', 1.5 + k * 1.1); }); // どうの ふちが あたまに おとす かげ
    rows.forEach((l, i) => {
      if (!i) return;
      const q = mixNum(-lim, lim, (i - 0.5) / 22);
      const n = [DS.s * q, DS.c * q, Math.sqrt(1 - q * q)];
      // ふちの 帯は ひれの つけねの 色へ よせて、さかいを 見せない。1まいずつ となりへ ぬり重ねる（帯だけ ならべると すきまの 線が 出た）
      const own = 0.26 + 0.58 * dot(n, LIGHT);
      const c = css(ramp(DS_RED, mixNum(q > 0 ? 0.37 : 0.6, own, clamp((1 - Math.abs(q)) * 4.5) ** 0.8)));
      fillPoly(ctx, [...rows[i - 1], ...rows[Math.min(22, i + 1)].slice().reverse(), ...collar.slice(Math.round(((i - 1) / 22) * 16), Math.round((Math.min(22, i + 1) / 22) * 16) + 1).reverse()], c);
    });
    ctx.save(); // はみださない ように するのは、ここから 下の ぼかした 光と かげだけ（切りぬきながら 帯を ぬると おそい）
    ctx.beginPath();
    body.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
    ctx.clip();
    // せなかの まんなかは すこし 茶いろがかる
    for (const [u, r, a] of [[-16, 17, 0.2], [-38, 20, 0.24], [-60, 15, 0.22], [-78, 9, 0.18]]) haze(ctx, ...ds(u, -1.5), r, '104,40,22', a);
    // 色の つぶ: せなかの まんなかほど こむ（09・12・13）。1メートルの 体では 点に しか 見えないので、小さく うすく（大きいと いちごに 見えた）
    const pt = [[], [], []];
    for (let k = 0; k < 760; k++) {
      const u = 2 - rnd() * 100;
      const w = DS_W.find(([x], i) => i === DS_W.length - 1 || DS_W[i + 1][0] <= u)[1];
      const s = (rnd() + rnd() - 1) * 0.95;
      const r = rnd();
      pt[r < 0.7 ? 0 : r < 0.9 ? 1 : 2].push([...ds(u, s * w), r < 0.9 ? 0.12 + rnd() * 0.15 : 0.14 + rnd() * 0.12]);
    }
    dotsAt(ctx, [...pt[0], ...pt[1]], 'rgba(80,8,18,0.36)');
    dotsAt(ctx, pt[2], 'rgba(255,196,170,0.24)');
    // ぬれた つや（うすい ぎんいろがかった ももいろ）
    for (let k = 0; k < 9; k++) {
      const g = once(`shine${k}`, () => snake(dsAll([[-5, -9.6], [-26, -10.6], [-48, -8.6], [-66, -5.4]]), [0.3, 1 + k * 0.7, 1.4 + k * 0.7, 1 + k * 0.6, 0.3], 24));
      shape(ctx, g.outline, 'rgba(255,226,216,0.036)');
    }
    ctx.restore();
    // どうの 前の ふち: あつい 肉の へり
    stroke(ctx, collar.map(([x, y]) => [x + DS.c * 1.1, y - DS.s * 1.1]), 'rgba(255,176,152,0.4)', 0.8);
    stroke(ctx, collar, DS_EDGE, 0.75);
  },
};

// ---------- ソデイカの 2まいめ（たまごの つつ） ----------
// 写真 05で はかった 比: 太さ 1に たいして 見た目の 長さ 6 くらい（絵は 6.7）、S字に まがり、はしは まるく とじる（02つの はしが こちらを むくと まるい うちわの ように 見える）。
// 04・07: すきとおった ゼリーの つつの まわりを、たまごの つぶが 2れつずつ 組に なって ぐるぐる まく。ふちは つぶが かさなって こく 見える。
// - 立体の つつとして 計算し、つぶを らせんに ならべる。ふちへ 行くほど しぜんに つまって まるく 見える（平らに 点を ならべると、あみの くつしたに 見える）
// - むこうがわの 列は うすい 線だけ。おくが すけて 見え、点の 数も へる（ぜんぶ 点で 描くと おそい）
// - ヒカリボヤ（まっすぐ・とげとげ・大きな あな）と まちがえない ように: なめらかに まがる S字で、あなは 描かない
const EGG_R = 16.5;
const EGG_LINE = [[-56, -37, 32], [-62, -31, 20], [-67, -18, 9], [-65, 0, 2], [-52, 15, -2], [-31, 21, -2], [-7, 15, 0], [16, 2, 0], [38, -6, 1], [58, -3, 5], [70, 9, 13], [71, 22, 24], [68, 29, 37]];
// 立体の 線を こまかく する（よこ・たて と おくゆきを べつべつに なめらかに して 組みなおす）。むきの わ（法線）も いっしょに はこぶ
function eggFrame(n) {
  const at = (t) => {
    const k = clamp(t) * (EGG_LINE.length - 1);
    const i = Math.min(EGG_LINE.length - 2, Math.floor(k));
    const g = k - i;
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => EGG_LINE[clamp(i + d, 0, EGG_LINE.length - 1)]);
    return p1.map((_, j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * g + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * g * g + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * g * g * g));
  };
  const raw = steps(0, 1, 160).map(at);
  const len = [0];
  for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(...raw[i].map((q, j) => q - raw[i - 1][j])));
  const total = len[160];
  const c = steps(0, total, n).map((d) => { let i = 1; while (i < 160 && len[i] < d) i++; return mix3(raw[i - 1], raw[i], clamp((d - len[i - 1]) / (len[i] - len[i - 1]))); });
  let a = [0, 0, 1];
  const frames = c.map((q, i) => {
    const t = norm3(c[Math.min(n, i + 1)].map((v, j) => v - c[Math.max(0, i - 1)][j]));
    const d = dot(a, t);
    a = norm3(a.map((v, j) => v - t[j] * d));
    return { c: q, t, a, b: [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]] };
  });
  return { frames, total, n };
}
const eggTube = {
  box: [-87, -57, 91, 49],
  draw(ctx) {
    const rnd = seeded(77);
    const { frames, total, n } = eggFrame(120);
    const cap = (EGG_R * PI) / 2;
    // d = つつに そった 長さ（0〜total の 外は まるい はし）、w = まわりの 角度。返すのは [x, y, 手前むきの つよさ]
    const at = (d, w) => {
      const over = d < 0 ? d : d > total ? d - total : 0;
      const th = over / EGG_R;
      const k = (clamp(d, 0, total) / total) * n;
      const i = Math.min(n - 1, Math.floor(k));
      const g = k - i;
      const [F, G] = [frames[i], frames[i + 1]];
      const [cw, sw, ct, st] = [Math.cos(w), Math.sin(w), Math.cos(th), Math.sin(th)];
      const nv = [0, 1, 2].map((j) => ((F.a[j] + (G.a[j] - F.a[j]) * g) * cw + (F.b[j] + (G.b[j] - F.b[j]) * g) * sw) * ct + F.t[j] * st);
      return [F.c[0] + (G.c[0] - F.c[0]) * g + nv[0] * EGG_R, F.c[1] + (G.c[1] - F.c[1]) * g + nv[1] * EGG_R, nv[2]];
    };
    // ゼリーの つつ: つぶより ひとまわり 大きい すきとおった へり。芯の 線を 太さを かえて 重ねると、まんなかほど すけて ふちが こく 見える
    const spine = frames.map((f) => f.c.slice(0, 2));
    const jelly = (w, color, dx = 0, dy = 0, i0 = 0, i1 = n) => stroke(ctx, spine.slice(i0, i1 + 1).map(([x, y]) => [x + dx, y + dy]), color, w);
    // いちばん 外は 線で 切らず、うすい ももいろが ゆっくり 白へ きえる（ゼリーなので。線で かこうと ビニールの つつに 見えた）
    for (let k = 0; k < 8; k++) jelly((EGG_R + 3.3 - k * 0.25) * 2, `rgba(226,160,192,${0.075 + k * 0.014})`);
    for (let k = 0; k < 4; k++) jelly((EGG_R + 1.5 - k * 0.24) * 2, `rgba(249,226,237,${0.28 + k * 0.18})`);
    for (let k = 0; k < 11; k++) jelly((EGG_R + 0.6 - k * 1.38) * 2, css(mix3([244, 206, 224], [254, 247, 250], Math.sqrt(k / 10))));
    // たまごの 列
    const PITCH = 3.6;
    const back = [];
    const dots = [[], [], []];
    const turns = (total + cap * 2) / PITCH;
    for (let m = 0; m < 2; m++) {
      let w = m * 0.07;
      while (w < turns * PI * 2) {
        const d = -cap + (w / (PI * 2)) * PITCH + m * 1.3;
        const over = d < 0 ? -d : d > total ? d - total : 0;
        const ring = Math.max(0.12, Math.cos(over / EGG_R));
        // 列は ゆるく なみうつ（まっすぐに そろえると、ばねや くつしたに 見えた）
        const q = at(d + 0.3 * Math.sin(w * 0.37 + 2 * Math.sin(w * 0.11)) + (rnd() - 0.5) * 0.45, w);
        const front = q[2] > -0.08;
        if (front && rnd() > 0.03) dots[q[2] > 0.6 ? 0 : q[2] > 0.25 ? 1 : 2].push([q[0], q[1], (0.44 + rnd() * 0.14) * (0.88 + 0.16 * Math.max(0, q[2]))]);
        else if (!front && m === 0) back.push([q[0], q[1], 0.42]);
        w += ((front ? 1.85 : 3) / (EGG_R * ring)) * (0.88 + rnd() * 0.24);
      }
    }
    dotsAt(ctx, back, 'rgba(214,126,168,0.42)');
    dotsAt(ctx, dots[2], 'rgba(150,30,86,0.72)');
    dotsAt(ctx, dots[1], 'rgba(178,40,102,0.8)');
    dotsAt(ctx, dots[0], 'rgba(212,78,136,0.8)');
    // ゼリーの つや: 光の がわに ほそく とぎれとぎれ
    for (const [i0, i1, w] of [[12, 44, 5], [60, 92, 4.4], [98, 106, 3]]) for (let k = 0; k < 7; k++) jelly(w * (1 - k * 0.13), 'rgba(255,255,255,0.09)', -EGG_R * 0.34, -EGG_R * 0.52, i0 + k, i1 - k);
  },
};

// ---------- クマサカガイ ----------

// クマサカガイ（ななめ 上から）: 白っぽい ひくい 円すいの からに、ほかの 貝がらや 小石を じぶんで くっつけて いる 貝。
// 写真で はかった 比（からの はば = 1）: 高さ 04で 0.53・資料で 0.67 → 絵は 0.58、まき 1まわりで 1.55ばい（04の 上から 見た ところ 1.53〜1.58）、
//   いちばん 下の まきの 長い 貝は 01で 9こ・11で 14こ → 絵は 見える はんいに 9こ、長さ 0.28〜0.38（写真 0.3〜0.4）で その 6わりが 外へ つき出る、
//   ふちの なみは 1まわりに 17こ、上の まきの 二枚貝は くぼみを 上に むけて ならぶ（01・10・11）
// - 上の まきの ふちは 下の まきより すこし はりだし、よこ顔は 左右とも 段に なって おりる（02・04）。ふちは 1本の つづいた うず巻き。
//   まきの さかいを 1本の まっすぐな 円すいに のせると、ぼうしに 紙の ひだを はった ように 見えた。口は うしろに かくす
// - 円すいと くっつけた ものは 立体の 位置で 決めて、ななめから 見た 形に うつす。まわりの 貝が 1つずつ ちがう むき・長さに 見え、
//   「からに ついて いる」ことが わかる（平らに 放射状に ならべると、花か 太陽の マークに なる）
// - 手前の まんなかは 何も つけずに あけて、はだかの からの 面と なみうつ ふちを 見せる
// - オキナエビスガイ（高い 円すい・だいだいの もよう・ももいろの あし）と 分ける ため、ひくく 白く、もようも あしも 描かない
const CR = { R: 63, H: 70, W: 1.55, end: -100 * RAD, waves: 17 };
const CR_BONE = [[0, [112, 88, 74]], [0.2, [158, 134, 116]], [0.42, [206, 186, 166]], [0.62, [236, 222, 204]], [0.82, [251, 244, 232]], [1, [255, 253, 248]]];
const CR_EDGE = '#6a5344';
// 上から 見る 角度 el・よこの かたむき roll で、立体の 点 [よこ, 手前, 高さ] を [紙の x, 紙の y, 手前の 近さ] に
function crCam(el, roll, ox, oy) {
  const [ce, se, cr, sr] = [Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(roll * RAD), Math.sin(roll * RAD)];
  const turn = ([x, y, h]) => { const [X, H] = [x * cr - h * sr, x * sr + h * cr]; return [X, y * se - H * ce, y * ce + H * se]; };
  return { turn, at: (p) => { const q = turn(p); return [q[0] + ox, q[1] + oy, q[2]]; } };
}
// からの 面: n = まき数（0 = 口、-1 = その 1まわり 前）、v = 0 上の ぬいめ 〜 1 はりだした ふち
function crShell(n, v) {
  const a = CR.end + n * PI * 2;
  const s = CR.W ** n;
  const up = s / CR.W;
  // ふちは 1つずつ 大きさの ちがう なみ。なみは 面の 上の ななめの しわに つづく（02・04）
  const ph = n * CR.waves + v * 0.5;
  const amp = 0.85 + 0.35 * Math.sin(ph * 2.4) + 0.2 * Math.sin(ph * 1.1);
  const wave = Math.sin(ph * PI * 2) * 0.85 + 0.25 * Math.sin(ph * PI * 4 + 1);
  // 上の まきの ふちの 下から はじまり、すこし ふくらんで、自分の ふちで また はりだす（02・04 の よこ顔は 段に なって おりる）
  const r = CR.R * (mixNum(up * 0.82, s * 0.97, v ** 0.96) + s * (0.012 * Math.sin(v * PI) + 0.05 * v ** 5 + 0.03 * amp * wave * v ** 2.4));
  const h = -CR.H * (mixNum(up * 1.0, s, v ** 1.06) + s * 0.03 * amp * wave * v ** 4);
  return [r * Math.cos(a), r * Math.sin(a), h];
}
const sub3 = (a, b) => a.map((v, i) => v - b[i]);
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// 点の あつまりの いちばん 外の りんかく（凸包）
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = (list) => {
    const out = [];
    for (const c of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(c);
    }
    return out.slice(0, -1);
  };
  return [...side(p), ...side(p.reverse())];
}

const CR_TURN = steps(1, 10, 9).map((i) => [Math.cos((i / 5) * PI), Math.sin((i / 5) * PI)]); // 輪の 10この 点の むき
// くっつけた まきがい 1つ。A → B（立体の 点。A = ほそい 先、B = 口の がわ）、w = いちばん 太い ところの 半径。
// まき 1つずつを 輪 3つの 立体の「たる」として おくから 重ねる（こちらを むいた 貝は しぜんに みじかく 見える）
// kind: 'auger' 先まで ほそ長い / 'spire' 口の 先に くだ（すいかん）が のびる
function crTurret(ctx, cam, A, B, w, { kind = 'auger', tint = [0, 0, 0], cords = 2, count = 8, band = false, beads = false } = {}) {
  const [a, b] = [cam.at(A), cam.at(B)];
  const L = Math.hypot(...sub3(b, a));
  const flat = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
  const u = [(b[0] - a[0]) / flat, (b[1] - a[1]) / flat];
  const nv = [-u[1], u[0]];
  const lean = (b[2] - a[2]) / L; // ＋なら 口の がわが 手前
  const body = kind === 'spire' ? 0.74 : 1;
  const rad = (t) => (t <= body ? w * (0.12 + 0.88 * (t / body) ** 0.9) : w * mixNum(0.62, 0.2, ((t - body) / (1 - body)) ** 0.6));
  // まきは 口へ むかって 大きく なる
  const cuts = steps(0, 1, count).map((k) => body * k * (0.5 + 0.5 * k));
  const slant = kind === 'spire' ? 0.14 : 0.24; // ぬいめは ななめ（まっすぐ 輪に すると、ねじや ばねに 見えた）
  const unit = CR_TURN.map(([c, s]) => [nv[0] * c + u[0] * (s * lean + slant * c), nv[1] * c + u[1] * (s * lean + slant * c)]); // 半径 1の 輪（どの まきも 同じ 形なので 1回だけ 計算する）
  const ring = (t, r) => { const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return unit.map((q) => [x + q[0] * r, y + q[1] * r]); };
  const sideLight = dot([nv[0], nv[1], 0], LIGHT); // ＋なら nv の がわが 明るい
  const color = (k, dim = 0) => css(ramp(CR_BONE, k - dim).map((c, i) => c + tint[i]));
  const fillAcross = (c, r, dim) => lgrad(ctx, c[0] - nv[0] * r, c[1] - nv[1] * r, c[0] + nv[0] * r, c[1] + nv[1] * r, steps(-0.95, 0.95, 6).map((q) => color(0.5 + 0.42 * (sideLight * q + 0.62 * Math.sqrt(1 - q * q)), dim)));
  const parts = cuts.slice(1).map((t1, i) => ({ t0: cuts[i], t1 }));
  if (body < 1) parts.push({ t0: body - 0.02, t1: 1, canal: true });
  if (lean < 0) parts.reverse();
  for (const { t0, t1, canal } of parts) {
    const tm = (t0 + t1) / 2;
    const [r0, r1] = [rad(t0), rad(t1)];
    const c = [a[0] + (b[0] - a[0]) * tm, a[1] + (b[1] - a[1]) * tm];
    // くだは 根もとから くぼみながら 細くなる（三角に すると えんぴつの 先に 見えた）
    const wall = (sd) => [[0, 0.93], [0.08, 0.86], [0.18, 0.7], [0.3, 0.5], [0.48, 0.34], [0.68, 0.24], [0.88, 0.17], [1, 0.08]].map(([k, q]) => { const t = mixNum(t0, 1, k); const h = sd * q * w + k * k * w * 0.16; return [a[0] + (b[0] - a[0]) * t + nv[0] * h, a[1] + (b[1] - a[1]) * t + nv[1] * h]; });
    const pts = canal ? [...wall(-1), ...wall(1).reverse()] : hull([...ring(t0, r0 * 1.0), ...ring(t0 + (t1 - t0) * 0.66, r1 * 1.03), ...ring(t1, r1 * 0.93), ...(t1 > 0.99 ? ring(1.03, w * 0.7) : [])]);
    fillPoly(ctx, pts, fillAcross(c, r1, canal ? 0.04 : 0));
    linesAt(ctx, [canal ? pts : [...pts, pts[0]]], css([112, 88, 72], 0.8), 0.32); // くだの つけねには 線を 引かない
    if (canal) continue;
    // うず巻きの 細い すじ（02・11 の 貝は どれも 横すじが 目だつ）
    const cord = [];
    for (let k = 1; k <= cords; k++) {
      const t = mixNum(t0, t1, k / (cords + 0.6));
      const r = mixNum(r0, r1, (t - t0) / (t1 - t0)) * 1.0;
      const cc = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const s = lean < 0 ? -1 : 1;
      cord.push(steps(-0.92, 0.92, 6).map((q) => { const k = Math.sqrt(1 - q * q) * Math.abs(lean) * s + q * slant; return [cc[0] + (nv[0] * q + u[0] * k) * r, cc[1] + (nv[1] * q + u[1] * k) * r]; }));
    }
    linesAt(ctx, cord, band && t1 > 0.3 ? 'rgba(176,108,62,0.6)' : 'rgba(120,92,72,0.36)', band ? 0.5 : 0.32);
    if (beads) dotsAt(ctx, cord.flatMap((l) => l.map(([x, y]) => [x - 0.12, y - 0.3, 0.13 + r1 * 0.055])), 'rgba(255,252,244,0.85)'); // つぶつぶの ある 貝
  }
  if (kind === 'auger' && lean <= 0.12) shape(ctx, ell(a[0] + (b[0] - a[0]) * 0.975 + nv[0] * w * 0.3, a[1] + (b[1] - a[1]) * 0.975 + nv[1] * w * 0.3, w * 0.34, w * 0.5, 14, Math.atan2(u[1], u[0]) - 0.3), 'rgba(140,106,84,0.75)', 'rgba(112,88,72,0.7)', 0.3);
  if (kind === 'auger' && lean > 0.12) { // 口が こちらを むく: まるい ふちの 中の くらい あな
    shape(ctx, ring(1, w * 0.62).map(([x, y]) => [x + u[0] * 0.2, y + u[1] * 0.2]), lgrad(ctx, b[0] - w, b[1] - w, b[0] + w, b[1] + w, ['#7c5c49', '#a98a72', '#d8c2aa']), 'rgba(112,88,72,0.7)', 0.3);
  }
  if (kind === 'spire') { // 口（ほそ長い あな）
    const c = [a[0] + (b[0] - a[0]) * (body + 0.03) - nv[0] * w * 0.12 * Math.sign(sideLight || 1), a[1] + (b[1] - a[1]) * (body + 0.03) - nv[1] * w * 0.12 * Math.sign(sideLight || 1)];
    shape(ctx, ell(c[0], c[1], flat * 0.1 + w * 0.06, w * 0.2, 16, Math.atan2(u[1], u[0])), 'rgba(126,92,72,0.75)', 'rgba(90,66,52,0.8)', 0.35);
  }
}
// 面の 上の 場所（n, v）の むき: 外へ・まきに そって・面から はなれる むき
function crFrame(n, v) {
  const p = crShell(n, v);
  const e = 0.012;
  const out = norm3(sub3(crShell(n, Math.min(1, v + 0.1)), crShell(n, v - 0.1)));
  const along = norm3(sub3(crShell(n + e, v * 0.6), crShell(n - e, v * 0.6)));
  let up = norm3(cross3(out, along));
  if (up[2] < 0) up = up.map((q) => -q);
  return { p, out, along, up };
}
const add3 = (p, ...list) => list.reduce((q, [d, k]) => q.map((v, i) => v + d[i] * k), p);
// 面に ねかせた 平らな もの（二枚貝の かたほう・小石）の りんかく: local = [[よこ, 外へ], …]
const crDecal = (cam, F, tilt, local, lift = 0) => {
  const o = norm3(add3(F.out, [[0, 0, 1], tilt])); // ふちの がわを すこし もち上げる
  const up = norm3(cross3(F.along, o)).map((q) => q * (cross3(F.along, o)[2] < 0 ? -1 : 1));
  return local.map(([x, y]) => cam.at(add3(F.p, [F.along, x], [o, y], [up, lift])).slice(0, 2));
};
// くっついた ところの かげ（右下に うすく 重ねる）
const crShade = (ctx, pts, d) => { for (let k = 1; k <= 4; k++) fillPoly(ctx, pts.map(([x, y]) => [x + d * k * 0.45, y + d * k * 0.6]), 'rgba(92,64,48,0.09)'); };
const CLAM = [[0, -1], [0.3, -0.94], [0.66, -0.62], [0.92, -0.12], [0.94, 0.36], [0.68, 0.78], [0.26, 0.98], [-0.2, 0.98], [-0.64, 0.8], [-0.92, 0.4], [-0.94, -0.08], [-0.7, -0.58], [-0.32, -0.93]];
// 二枚貝の かたほう（くぼみを 上に）: あつみの ある ふち → 中の くぼみ（光の がわが かげ）
function crClam(ctx, cam, F, size, { wide = 1, turn = 0, tilt = 0.2, tint = [0, 0, 0], far = 0 } = {}) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const loc = (k, dy = 0) => CLAM.map(([x, y]) => { const [X, Y] = [x * wide * size * k, (y + dy) * size * k]; return [X * c - Y * s, X * s + Y * c]; });
  const rim = crDecal(cam, F, tilt, loc(1), size * 0.3);
  const [x0, y0, x1, y1] = [Math.min(...rim.map((q) => q[0])), Math.min(...rim.map((q) => q[1])), Math.max(...rim.map((q) => q[0])), Math.max(...rim.map((q) => q[1]))];
  const col = (k) => css(ramp(CR_BONE, k).map((v, i) => v + tint[i]));
  const under = hull([...crDecal(cam, F, tilt, loc(0.7), -size * 0.1), ...rim]);
  if (!far) crShade(ctx, under, size * 0.14);
  shape(ctx, under, col(0.44), css([106, 83, 68], 0.85), 0.4); // 下の ふくらみ
  shape(ctx, rim, col(0.98), css([106, 83, 68], 0.8), 0.42);
  const inner = crDecal(cam, F, tilt, loc(0.86, 0.02), size * 0.26);
  shape(ctx, inner, lgrad(ctx, x0, y0, x1, y1, [col(0.4), col(0.6), col(0.84), col(0.97)]), css([140, 112, 92], 0.5), 0.3);
  within(ctx, inner, () => {
    for (let k = 0; k < 2; k++) stroke(ctx, crDecal(cam, F, tilt, loc(0.74 - k * 0.2, 0.08), size * 0.2), 'rgba(150,118,96,0.13)', 0.35); // そだった あとの わ
  });
}
// 小石: まるみの ある ふぞろいな かたまり
function crPebble(ctx, cam, F, rx, ry, turn, base, seed, shade = true) {
  const rnd = seeded(seed);
  const [c, s, p1, p2] = [Math.cos(turn), Math.sin(turn), rnd() * 6, rnd() * 6];
  const loc = (k) => steps(0, PI * 2, 14).slice(1).map((a) => { const g = k * (1 + 0.1 * Math.sin(a * 2 + p1) + 0.06 * Math.sin(a * 3 + p2)); const [X, Y] = [Math.cos(a) * rx * g, Math.sin(a) * ry * g]; return [X * c - Y * s, X * s + Y * c]; });
  const m = Math.min(rx, ry);
  const pts = hull([...crDecal(cam, F, 0.1, loc(0.9), 0), ...crDecal(cam, F, 0.1, loc(1), m * 0.5), ...crDecal(cam, F, 0.1, loc(0.8), m * 0.95)]);
  const top = crDecal(cam, F, 0.1, [[0, 0]], m)[0];
  if (shade) crShade(ctx, pts, m * 0.18);
  shape(ctx, pts, rgrad(ctx, top[0] - m * 0.4, top[1] - m * 0.3, Math.max(rx, ry) * 1.5, [css(mix3(base, [255, 250, 240], 0.5)), css(mix3(base, [255, 250, 240], 0.12)), css(mix3(base, [60, 44, 36], 0.4))]), 'rgba(62,48,42,0.85)', 0.42);
  within(ctx, pts, () => {
    const dots = Array.from({ length: 34 }, () => [top[0] + (rnd() - 0.5) * rx * 2.2, top[1] + (rnd() - 0.4) * ry * 2, 0.12 + rnd() * 0.16]);
    dotsAt(ctx, dots.slice(0, 15), 'rgba(70,54,46,0.32)');
    dotsAt(ctx, dots.slice(15), 'rgba(255,248,236,0.35)');
  });
}

// くっつけた もの [角度（度。0 = 右、90 = 手前、180 = 左）, まき（0 = いちばん 下）, v, しゅるい, 大きさ, くわしく]
// ながい 貝は いちばん 下の まきの ふちから、ひとつの 平らな わに なって 出る（01・02・11）。角度・長さ・あいだは わざと そろえない
const crTurn = (deg, w) => w - 1 + (deg * RAD - CR.end) / (PI * 2);
const CR_LOAD = [
  [-19, 0, 0.92, 'auger', 34, { w: 3.9, sway: -0.04, out: true }],
  [207, 0, 0.92, 'auger', 35, { w: 4, sway: -0.12, tint: [-4, -14, -26] }],
  [-1, 0, 0.9, 'spire', 39, { w: 5.4, sway: -0.02, beads: true }],
  [187, 0, 0.9, 'spire', 39, { w: 5.6, sway: 0.08 }],
  [18, 0, 0.86, 'auger', 45, { w: 4.7, sway: -0.1, tint: [-10, -22, -34] }],
  [168, 0, 0.88, 'auger', 46, { w: 4.7, sway: 0.1, out: true, band: true }],
  [147, 0, 0.88, 'spire', 40, { w: 6, sway: 0.12, beads: true, tint: [2, -4, -12] }],
  [38, 0, 0.92, 'clam', 9, { wide: 0.8, turn: 0.2, tilt: 0.6, far: 2 }],
  [128, 0, 0.92, 'auger', 37, { w: 4.4, sway: -0.2, out: true }],
  [57, 0, 0.9, 'spire', 38, { w: 5.4, sway: 0.12 }],
  [157, 0, 0.46, 'pebble', 6.2, { ry: 0.7, turn: 0.4, base: [168, 148, 130], seed: 3 }],
  [22, 0, 0.44, 'pebble', 5.2, { ry: 0.8, turn: 1, base: [182, 156, 134], seed: 8 }],
  // 2ばんめの まき: 二枚貝の くぼみを 上に
  [160, -1, 0.6, 'clam', 6, { wide: 0.9, turn: 0.2, tint: [2, -4, -8] }],
  [118, -1, 0.62, 'clam', 6, { wide: 1, turn: -0.3 }],
  [71, -1, 0.68, 'auger', 19, { w: 2.6, sway: 0.1, out: true }],
  [38, -1, 0.6, 'clam', 6, { wide: 0.86, turn: 0.3, tint: [2, -10, -16] }],
  [6, -1, 0.58, 'pebble', 3.8, { ry: 0.8, turn: 1, base: [160, 144, 132], seed: 5 }],
  // その 上
  [158, -2, 0.6, 'clam', 3.8, { wide: 0.9 }],
  [118, -2, 0.62, 'pebble', 3, { ry: 0.8, turn: 0.5, base: [172, 150, 130], seed: 6 }],
  [76, -2, 0.6, 'clam', 4, { wide: 1, turn: 0.4 }],
  [28, -2, 0.6, 'clam', 3.7, { wide: 0.9, turn: -0.2, tint: [2, -8, -14] }],
  [146, -3, 0.6, 'clam', 2.5, {}],
  [85, -3, 0.6, 'pebble', 2, { ry: 0.8, turn: 0, base: [176, 156, 138], seed: 9 }],
  [30, -3, 0.6, 'clam', 2.4, {}],
].map(([deg, w, ...q]) => [crTurn(deg, w), ...q]);

const crPlace = ([n, v, kind, size, o]) => {
  const F = crFrame(n, v);
  if (kind === 'auger' || kind === 'spire') {
    const flat = norm3(add3([F.p[0], F.p[1], 0], [F.along, (o.sway ?? 0) * CR.R])); // 外へ。1つずつ すこし よこへ ふる
    const d = norm3([flat[0], flat[1], -0.4]);
    const lift = o.w * 0.6;
    const [q0, q1] = [add3(F.p, [d, -size * 0.36], [F.up, lift + size * 0.03]), add3(F.p, [d, size * 0.64], [F.up, lift])];
    return { F, ends: o.out ? [q1, q0] : [q0, q1] }; // out = ほそい 先が 外
  }
  return { F: o.far ? { ...F, p: add3(F.p, [norm3([F.p[0], F.p[1], -10]), o.far]) } : F };
};
function crDraw(ctx, cam, item) {
  const [, , kind, size, o] = item;
  const { F, ends } = once(`load${item[0]}`, () => crPlace(item));
  if (ends) crTurret(ctx, cam, ends[0], ends[1], o.w, { ...o, kind });
  else if (kind === 'clam') crClam(ctx, cam, F, size, o);
  else crPebble(ctx, cam, F, size, size * o.ry, o.turn, o.base, o.seed);
}

const CR_CAM = crCam(29, -1.5, 8, -58);
const crFacing = (n) => Math.sin(CR.end + n * PI * 2); // ＋ = 手前
const crIsBack = ([n]) => crFacing(n) < -0.1;
// からの まき 1つずつの 面・ふち・すじ（下の まきから 上へ）
function crWhorls() {
  const rnd = seeded(58);
  const list = [];
  for (let w = 0; w > -8; w--) {
    const big = w === 0;
    const us = steps(w - 1, w, big ? 102 : w > -2 ? 76 : w > -4 ? 56 : 17);
    const vs = steps(0, 1, big ? 7 : w > -3 ? 4 : w > -5 ? 3 : 2);
    const seen = (i) => crFacing((us[i] + us[i + 1]) / 2) > -0.8; // うらがわは 計算しない
    const grid = us.map((n) => vs.map((v) => CR_CAM.at(crShell(n, v))));
    const faces = [];
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; seen(i) && j < vs.length - 1; j++) {
      const p = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
      const [a, b, c, d] = p;
      const n = norm3(cross3(sub3(d, b), sub3(c, a)));
      if (n[2] < 0) continue;
      const t = 0.22 + 0.7 * dot(n, LIGHT) - 0.24 * Math.max(0, 1 - ((j + 0.5) / (vs.length - 1)) * 3); // 上の ふちの すぐ 下は かげに 入る
      const [mx, my] = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
      const q = p.map(([x, y]) => { const [dx, dy] = [x - mx, y - my]; const k = 1 + 0.4 / (Math.abs(dx) + Math.abs(dy) + 0.2); return [mx + dx * k, my + dy * k]; });
      faces.push({ z: a[2] + c[2], rim: n[2] < 0.3, p, q, color: css(ramp(CR_BONE, t)) });
    }
    if (!faces.length) continue;
    faces.sort((a, b) => a.z - b.z);
    const rim = us.map((n) => CR_CAM.at(crShell(n, 1)));
    const on = (i) => i >= 0 && seen(Math.min(i, us.length - 2));
    const edge = rim.map(([x, y], i) => [x, y, on(i - 1)]).filter((_, i) => on(i));
    const lines = [];
    for (let i = 0; i < (big ? 70 : 32); i++) {
      const n = w - 1 + (i + rnd()) / (big ? 70 : 32);
      if (crFacing(n) < 0.05) continue;
      const [v0, v1] = [rnd() * 0.4, 0.55 + rnd() * 0.42];
      lines.push(steps(v0, v1, 4).map((v) => CR_CAM.at(crShell(n - v * 0.03, v))));
    }
    list.push({ w, big, faces, low: hull(faces.flatMap((f) => f.p)), edge, lines, front: rim.filter((_, i) => crFacing(us[i]) > -0.1) });
  }
  return list;
}

const carrierShell = {
  group: 'snail', level: 2, similar: ['slitShell', 'scalyFoot', 'carrierCrab'],
  box: [-78, -59, 80, 30],
  draw(ctx) {
    CR_LOAD.filter(crIsBack).forEach((it) => crDraw(ctx, CR_CAM, it));
    // 下の まきから 上へ: 上の まきの ふちが 下の まきに かぶさる
    for (const { w, big, faces, low, edge, lines, front } of once('whorls', crWhorls)) {
      if (!big) { // すぐ 下の まきに おちる かげ
        for (let k = 0; k < 9; k++) fillPoly(ctx, low.map(([x, y]) => [x + (0.4 + k * 0.18) * CR.W ** w, y + 0.5 + k * 0.44 * CR.W ** w]), `rgba(96,68,52,${0.072 - k * 0.004})`);
      }
      // りんかくの 線（ふちに ちかい 面だけ すこし 外まで ぬって おいて、上から 面を ぬる）
      ctx.beginPath();
      for (const { p, rim: near } of faces) if (near) { ctx.moveTo(p[3][0], p[3][1]); for (const [x, y] of p) ctx.lineTo(x, y); }
      for (const [x, y, pen] of edge) ctx[pen ? 'lineTo' : 'moveTo'](x, y); // ふちの なみは 1本の 線で（面を 1まいずつ ふちどると おそい）
      ctx.strokeStyle = CR_EDGE;
      ctx.lineWidth = big ? 1.05 : 0.8;
      ctx.lineJoin = 'round';
      ctx.stroke();
      for (const { q, color } of faces) {
        ctx.beginPath();
        ctx.moveTo(q[0][0], q[0][1]);
        for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]);
        ctx.fillStyle = color;
        ctx.fill();
      }
      // こまかい すじ: ななめの 成長線
      linesAt(ctx, lines, 'rgba(146,116,94,0.2)', 0.35);
      stroke(ctx, front.map(([x, y]) => [x, y - 0.75]), 'rgba(255,253,246,0.7)', 0.8 * CR.W ** (w * 0.5));
      stroke(ctx, front.map(([x, y]) => [x, y + 0.1]), CR_EDGE, big ? 0.42 : 0.32); // ふちの 線が 面の かさなりで とぎれない ように、上から もう 1回
      if (w === -7) { // てっぺんの まるい つぶ
        const [x, y] = CR_CAM.at([0, 0, -CR.H * CR.W ** -7.4]);
        shape(ctx, ell(x, y - 0.5, 1.7, 1.4, 14), rgrad(ctx, x - 0.6, y - 0.6, 2.6, ['#fffdf6', '#f1e6d6', '#d3bda7']), 'rgba(106,83,68,0.6)', 0.35);
      }
      // この まきの 上の もの
      CR_LOAD.filter((it) => !crIsBack(it) && it[0] > w - 1 && it[0] <= w).forEach((it) => crDraw(ctx, CR_CAM, it));
    }
  },
};

// ---------- クマサカガイの 2まいめ（うらがわ） ----------
// 写真 03・04で はかった 比（はば = 1）: 口は はばの 0.58・0.55、口の 下の ふちは へその くぼみから 三日月の ように ふちへ のびる。
// 面は ひらたく つるつるで、うすい 成長線は みんな 口の ふちと 同じ 三日月の 形（まえの 口の あと）→ 口の ふちを まわしながら 小さく して 引く
// 口は あな: 外の ふちは からの ふちの すぐ 内がわ（はばの 0.02〜0.04 だけ あける。03）を なめらかに まわる
// 表がわに ついた 貝の 先が、ふちの まわりから のぞく。左右は 表と ぎゃく（うらから 見て いる）
const CB = { R: 60, x: -7, y: 4 };
// ふち: 口の はしの となり（上）から 左 → 下 → 右 → 上（口の はし）へ だんだん 大きく なる [角度, 半径]
const CB_RIM = [[-92, 0.63], [-130, 0.665], [-180, 0.72], [-225, 0.79], [-270, 0.87], [-315, 0.96], [-350, 1.0], [-385, 0.97], [-415, 0.86], [-436, 0.74], [-448, 0.67]];
function cbRim(k, waves = 1) {
  const q = clamp(k) * (CB_RIM.length - 1);
  const i = Math.min(CB_RIM.length - 2, Math.floor(q));
  const g = q - i;
  const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => CB_RIM[clamp(i + d, 0, CB_RIM.length - 1)]);
  const [deg, r] = [0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * g + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * g * g + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * g * g * g));
  const ph = -deg / 360 * CR.waves;
  const amp = (0.8 + 0.4 * Math.sin(ph * 2.4)) * clamp((1 - k) * 5, 0.25, 1);
  const f = r * (1 + waves * 0.026 * amp * (Math.sin(ph * PI * 2) + 0.3 * Math.sin(ph * PI * 4 + 1)));
  return [CB.x + Math.cos(deg * RAD) * f * CB.R, CB.y - Math.sin(-deg * RAD) * f * CB.R];
}
// 口の 下の ふち（へそ → ふち。半径 = 1 の ものさし）
const CB_LIP = [[0.01, -0.1], [-0.02, 0.06], [0.02, 0.24], [0.13, 0.385], [0.3, 0.475], [0.5, 0.48], [0.69, 0.42], [0.84, 0.3], [0.925, 0.15]];
const cbPt = ([x, y]) => [CB.x + x * CB.R, CB.y + y * CB.R];
// ふちから のぞく もの [角度（度）, しゅるい, 大きさ, くわしく]。sway = よこへの かたむき、show = ふちの 外へ 出る わりあい（のこりは ふちの 下）。
// 角度・長さ・あいだを わざと そろえず、2つ 3つずつ かたまって さわりあう（01・03・11。おなじ あいだで まっすぐ 外へ ならべると、とけいの めもりや 太陽に 見えた）
const CB_LOAD = [
  [-101, 'auger', 27, { w: 3.6, sway: 0.75, show: 0.6 }], [-112, 'spire', 40, { w: 5.8, sway: -0.3, beads: true }],
  [-150, 'pebble', 9.5, { ry: 0.7, turn: 1.9, base: [172, 152, 134], seed: 3 }], [-163, 'auger', 45, { w: 4.8, sway: -0.42, show: 0.58, tint: [-4, -14, -26] }], [-171, 'spire', 25, { w: 4.4, sway: 0.5, show: 0.5 }],
  [-214, 'shell', 8.6, {}], [-229, 'auger', 47, { w: 4.8, sway: 0.34, out: true, band: true, show: 0.6 }], [-236, 'spire', 33, { w: 5.6, sway: -0.5, tint: [2, -4, -12] }],
  [-273, 'spire', 45, { w: 6.4, sway: 0.22, beads: true, show: 0.56 }], [-287, 'auger', 29, { w: 4, sway: -0.55, out: true, show: 0.66 }], [-301, 'shell', 10.6, {}],
  [-338, 'auger', 47, { w: 5, sway: 0.62, tint: [-10, -22, -34], show: 0.55 }], [-349, 'auger', 30, { w: 3.6, sway: -0.2, out: true }],
  [-387, 'pebble', 6.4, { ry: 0.8, turn: 0.4, base: [184, 160, 138], seed: 8 }], [-398, 'spire', 42, { w: 6, sway: -0.35 }], [-424, 'auger', 24, { w: 3.6, sway: 0.9, out: true, show: 0.7 }], [-433, 'auger', 45, { w: 4.6, sway: 0.24, out: true, show: 0.56 }],
];
const carrierUnder = {
  box: [-77, -63, 72, 83],
  draw(ctx) {
    const flat = { at: (p) => p }; // ま上から 見る（奥ゆきは そのまま）
    const rnd = seeded(303);
    for (const [deg, kind, size, o] of CB_LOAD) {
      let i = 0; // その 角度の ふちの 半径
      while (i < CB_RIM.length - 2 && CB_RIM[i + 1][0] > deg) i++;
      const r = mixNum(CB_RIM[i][1], CB_RIM[i + 1][1], (CB_RIM[i][0] - deg) / (CB_RIM[i][0] - CB_RIM[i + 1][0])) * CB.R;
      const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
      const { sway = 0, show = 0.62 } = o;
      const d = norm3([c - s * sway, s + c * sway, 0]);
      const P = [CB.x + c * r, CB.y + s * r, 0];
      if (kind === 'auger' || kind === 'spire') {
        const [q0, q1] = [add3(P, [d, size * (show - 0.98)]), add3(P, [d, size * show], [[0, 0, 1], size * 0.12])];
        const ends = o.out ? [q1, q0] : [q0, q1];
        crTurret(ctx, flat, ends[0], ends[1], o.w, { ...o, kind });
      } else {
        const F = { p: add3(P, [d, size * 0.45]), out: d, along: [-d[1], d[0], 0], up: [0, 0, 1] };
        if (kind === 'pebble') crPebble(ctx, flat, F, size, size * o.ry, o.turn, o.base, o.seed, false);
        else cbCockle(ctx, F, size);
      }
    }
    const rim = steps(0, 1, 190).map((k) => cbRim(k));
    const [x0, y0, x1, y1] = [-60, -50, 60, 66];
    fillPoly(ctx, rim, lgrad(ctx, x0, y0, x1, y1, ['#fffdf8', '#fbf4e8', '#f3e8d8', '#e6d6c2']));
    const lip = CB_LIP.map(cbPt);
    within(ctx, rim, () => {
      // あさい くぼみ: ふちは 明るく もり上がり、へその ほうへ すこし くらい
      for (const [x, y, q, a] of [[-0.12, 0.16, 0.62, 0.2], [0.02, 0.02, 0.36, 0.26], [-0.2, -0.2, 0.4, 0.12]]) haze(ctx, ...cbPt([x, y]), q * CB.R, '158,126,100', a);
      const soft = [...rim, rim[0]].filter((_, i) => i % 2 === 0);
      for (let k = 0; k < 5; k++) linesAt(ctx, [soft], 'rgba(255,254,248,0.26)', 8 - k * 1.4);
      // 成長線: 口の ふちを まわして 小さく した 三日月。つるつるの 面なので 14本だけ、へその 近くで うすく 見えて 外へ きえる（03。多いと 木目や かみの けに 見えた）
      const grow = [];
      for (let i = 0; i < 14; i++) {
        const turn = 10 + i * 19 + rnd() * 9;
        const k = CR.W ** (-turn / 360) * 1.14;
        const [c, s] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
        const l = resample(CB_LIP.map(([x, y]) => cbPt([(x * c - y * s) * k, (x * s + y * c) * k])), 26);
        grow.push(l.slice(2 + Math.floor(rnd() * 4), 25 - Math.floor(rnd() * 5)));
      }
      linesAt(ctx, grow, rgrad(ctx, ...cbPt([0, 0]), 0.8 * CB.R, ['rgba(146,112,86,0.36)', 'rgba(146,112,86,0.22)', 'rgba(146,112,86,0.1)', 'rgba(146,112,86,0.02)']), 0.4);
    });
    // 口: あなの 中へ かべが まわりこむ。いちばん こい かげは 口の 下の ふち（へその がわ → 下）の すぐ 下で、上の うすい ふちへ むかって 明るく なる（03）。
    // まんなかを 明るく・まわりを ぐるりと くらく すると、つるつるの 玉が のって いる ように 見えた
    const outer = steps(0.605, 0.985, 60).map((k) => { const p = cbRim(k, 0); return [CB.x + (p[0] - CB.x) * 0.955, CB.y + (p[1] - CB.y) * 0.955]; });
    const inner = [[0.06, -0.5], [0.075, -0.36], [0.045, -0.2]].map(cbPt);
    const under = resample(lip, 40);
    const mouth = [...inner, ...under, ...outer.slice(4)];
    shape(ctx, mouth, lgrad(ctx, ...cbPt([0.12, 0.42]), ...cbPt([0.62, -0.62]), ['#cbb39d', '#dfcdb9', '#efe3d4', '#f8f1e6', '#fdf9f1']), null);
    within(ctx, mouth, () => {
      const deep = cbPt([0.5, -0.12]);
      const crescent = under.filter((_, i) => i % 2 === 0 || i === 39);
      for (let k = 0; k < 26; k++) { // 三日月の かげ（外の だんほど うすく して、さかいを 見せない）
        const q = ((k + 1) / 26) ** 1.15;
        const m = crescent.length - 1;
        fillPoly(ctx, [...crescent, ...crescent.map((p, i) => mixPt(p, deep, q * (0.015 + 0.56 * Math.sin(PI * (i / m) ** 0.86)))).reverse()], `rgba(96,62,42,${0.052 - k * 0.0014})`);
      }
      // おくへ まわりこむ かべの すじ: 上の ふちに そって まわり、下の ふちの 下へ もぐる
      const walls = [[[0.1, -0.52], [0.46, -0.5], [0.74, -0.26], [0.77, 0.08], [0.64, 0.46]], [[0.1, -0.37], [0.38, -0.33], [0.57, -0.13], [0.57, 0.14], [0.4, 0.5]], [[0.08, -0.22], [0.27, -0.17], [0.39, -0.01], [0.37, 0.18], [0.21, 0.45]]].map((l) => resample(l.map(cbPt), 24));
      const sink = lgrad(ctx, ...cbPt([0.2, -0.5]), ...cbPt([0.4, 0.36]), ['rgba(130,98,76,0.05)', 'rgba(130,98,76,0.26)', 'rgba(84,58,44,0.3)']);
      linesAt(ctx, walls, sink, 0.55);
      for (const [i, w] of walls.entries()) for (let k = 0; k < 5; k++) stroke(ctx, w.map(([x, y]) => [x - 1 - k * 0.5, y + 0.4 + k * 0.2]), lgrad(ctx, ...cbPt([0.2, -0.5]), ...cbPt([0.4, 0.36]), ['rgba(120,90,70,0)', `rgba(110,80,60,${0.035 - i * 0.004})`]), 1.4 + k * 1.3);
    });
    // 口の ふち: 下は あつみの ある 明るい へり（先へ 行くほど ほそく なって 外の ふちに きえる）、上と 右は うすい 1本の 線
    shape(ctx, snake(under.map(([x, y]) => [x - 0.2, y + 0.7]), [0.4, 1.8, 2.3, 2.3, 2, 1.5, 0.9, 0.2], 40).outline, '#fffaf0');
    stroke(ctx, under, 'rgba(96,70,54,0.8)', 0.5);
    stroke(ctx, [under[39], ...outer.slice(4, -1)], 'rgba(120,92,74,0.6)', 0.45);
    stroke(ctx, [outer[59], ...inner, under[0]], lgrad(ctx, ...outer[59], ...under[0], ['rgba(120,92,74,0.45)', 'rgba(120,92,74,0.2)', 'rgba(110,82,64,0.6)']), 0.45); // へその 上は なだらかに つづくので 線を うすく
    // へその くぼみ
    shape(ctx, [[-0.02, -0.17], [-0.075, -0.06], [-0.085, 0.07], [-0.05, 0.17], [-0.03, 0.05], [-0.005, -0.06]].map(cbPt), 'rgba(110,78,58,0.6)', 'rgba(106,83,68,0.4)', 0.3);
    linesAt(ctx, [[...rim, rim[0]]], CR_EDGE, 0.75);
  },
};
// 二枚貝の 外がわ（ほそい すじの ある おうぎ形。まるい ふちが 外）
function cbCockle(ctx, F, size) {
  const at = (x, y) => add3(F.p, [F.along, x * size], [F.out, y * size]).slice(0, 2);
  const rim = steps(-1.25, 1.25, 16).map((a) => at(Math.sin(a) * 0.95, 0.05 + Math.cos(a) * 0.95));
  const pts = [at(0, -0.95), ...rim];
  const c = at(0, 0.1);
  shape(ctx, pts, rgrad(ctx, c[0] - size * 0.3, c[1] - size * 0.35, size * 1.4, ['#fffaf0', '#f0dcc6', '#cda98a']), 'rgba(106,83,68,0.85)', 0.45);
  linesAt(ctx, rim.slice(1, 16).map((q) => [mixPt(at(0, -0.9), q, 0.25), mixPt(at(0, -0.9), q, 0.97)]), 'rgba(142,104,78,0.45)', 0.4);
}

export const SPECIES = { diamondSquid, carrierShell };
export const MARK_POINTS = {
  carrierShell: [[-7.5, -18.4], [-46, -4.6, -1], [4.4, -48.6, 1], [2, 15]],
  diamondSquid: [[18, 40, 1], [4, 6], [-66, 14.6, -1], [-50, 66]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

diamondSquid.alt = { ...eggTube, marks: [] };
carrierShell.alt = { ...carrierUnder, marks: [[0, 42, -38, 1], [1, -49, 51, -1], [3, -49, 21.5, -1]] };
