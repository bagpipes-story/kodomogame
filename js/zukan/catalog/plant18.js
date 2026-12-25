// catalog/plant18.js — しょくぶつの ずかん画: はたけ・たんぼ（v0.46.0 で 足した 5種）。部品は plant.js、作り方は plant14.js・plant17.js と 同じ。
// いま いる 100種と かげでも 色でも まちがわない ように、種類ごとに「りんかくの 主役」を 1つ きめて ある:
//   コムギ ＝ まっすぐ 立つ ほそながい ほと、上へ ひらく のぎ（イネは たれる、エノコログサは やわらかい ブラシ、ススキは ふさ）
//   サトイモ ＝ 先を 下に たらした とても 大きな ハートの はと、土の 中の けむくじゃらの まるい いも
//   ワタ ＝ からの 星から もりあがる 4〜5つの しろい ふさ
//   トウガラシ ＝ ふたまたに わかれる ひくい かぶの 上に、1本ずつ 立つ 赤い つめ
//   ドラゴンフルーツ ＝ 角の ある ながい くきに つく、ひらひらの 立った たまご形の 実
// 写真は 5種とも 見くらべられなかった（さがした サイトに つながらないか、ことわられた）。文の しりょう（テキサスと ニュージーランドの
// 植物誌の コムギの ほ・のぎの 長さ、サトイモの いもの わと こいもの つきかた、ワタの 実の へやの 数と そりかえる から、
// タカノツメの 実の むきと 長さ、ドラゴンフルーツの くきの 角と とげ）と 調べた メモの 比率だけで 決めて いる。

import { PI, trace, shape, within, rgrad, lgrad, seeded, ell, resample } from '../draw.js';
import { TAU, place, soilShadow } from './plant.js';

// ---------- 5種で 使う 部品 ----------

const clamp = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c, a = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')},${a})`;
// 色の だん（stops）から t（0〜1）の 色
function ramp(stops, t) {
  const x = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mix(stops[i], stops[i + 1], x - i);
}

// たくさんの 線を 1つの パスで（1本ずつ stroke すると おそい）。soft = なめらかに つなぐ
function lines(ctx, segs, color, w, soft = false) {
  if (!segs.length) return;
  ctx.beginPath();
  for (const s of segs) {
    if (soft) trace(ctx, s, false);
    else {
      ctx.moveTo(s[0][0], s[0][1]);
      for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
    }
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// たくさんの 小さな 形を 1つの パスで ぬる
function polys(ctx, list, fill, edge = null, w = 0.3) {
  if (!list.length) return;
  ctx.beginPath();
  for (const p of list) {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

// ぼんやり した 光・かげ（たてと よこの 大きさを かえられる）。c = [r, g, b]
function glow(ctx, x, y, rx, ry, c, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [1, 0.62, 0.2, 0].map((k) => rgb(c, a * k)));
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// 芯の 点ごとの 左の むき（法線）
function normals(c) {
  const n = c.length - 1;
  return c.map((_, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
  });
}

// 芯の 点と 太さ（t → 半分の 太さ）から 帯の りんかくを 作る。c = 芯、N = 法線、L・R = 左右の ふち、out = りんかく
function band(pts, half, n = 20) {
  const c = resample(pts, n + 1);
  const N = normals(c);
  const h = typeof half === 'function' ? half : (t) => half[0] + (half[half.length - 1] - half[0]) * t;
  const L = c.map((p, i) => [p[0] + N[i][0] * h(i / n), p[1] + N[i][1] * h(i / n)]);
  const R = c.map((p, i) => [p[0] - N[i][0] * h(i / n), p[1] - N[i][1] * h(i / n)]);
  return { c, N, L, R, h, n, out: [...L, ...R.slice().reverse()], at: (t, v) => {
    const x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, k = h(clamp(t)) * v;
    return [lerp(c[i][0], c[i + 1][0], f) + lerp(N[i][0], N[i + 1][0], f) * k, lerp(c[i][1], c[i + 1][1], f) + lerp(N[i][1], N[i + 1][1], f) * k];
  } };
}

// さきへ ほそく なる すじ（脈・のぎ・ひげ）
const taper = (pts, w0, w1 = 0.06, n = 6) => band(pts, [w0 / 2, w1 / 2], n).out;

// まるい くき: 左から 光、右の ふちに てりかえし。tone = [光, ふつう, かげ]。よこに 切って 4本の 帯に 分ける（まがっても 光が ついて いく）
function pipe(ctx, pts, half, tone, edge, { n = 20, edgeW = 0.4 } = {}) {
  const B = band(pts, half, n);
  // どちらの ふちが 光（左上）の がわか
  const m = B.N[n >> 1];
  const s = m[0] + m[1] * 0.6 < 0 ? 1 : -1;
  lines(ctx, [B.L, B.R], edge, edgeW * 2); // はしには 線を 引かない（つなぎめに わが 出て タケに 見える）
  const strip = (v0, v1) => {
    const a = [], b = [];
    for (let i = 0; i <= n; i++) { a.push(B.at(i / n, v0 * s)); b.push(B.at(i / n, v1 * s)); }
    return [...a, ...b.reverse()];
  };
  polys(ctx, [strip(1, -1)], rgb(tone[1]));
  polys(ctx, [strip(-0.15, -1)], rgb(tone[2], 0.45));
  polys(ctx, [strip(-0.5, -0.95)], rgb(tone[2], 0.6));
  polys(ctx, [strip(0.86, 0.1)], rgb(tone[0], 0.55));
  polys(ctx, [strip(0.7, 0.34)], rgb(tone[0], 0.7));
  return B;
}

// ---------- コムギ ----------
// まっすぐな わらの くきに、小穂（しょうすい）が 左右 たがいちがいに かさなる ほが 立つ。
// イネ・エノコログサ・ススキに 見えない ため: ほは 5本だけ、どれも ほぼ まっすぐ 上。あいだに 白い すきま。のぎは 下で みじかく 上で ながく、
// ほより ながく しない（オオムギは のぎが ほより ずっと ながい）。ほは 実物（たかさの 11ぶんの 1）より 大きく、絵の 4ぶんの 1 に した。
// やに 見えない ため: 小穂は 1つずつ 2つの つぶで ふくらませ、先を ばらばらに する。
// 松かさ・パイナップルに 見えない ため: ほの はばは 長さの 4ぶんの 1 より ほそく（しりょうでは 長さ 8センチに はば 1センチ あまり）。
// ひろい つつみを うろこの ように かさねず、ほそながい つぶを 上へ むけて、小穂の あいだに かげの すきまを あける
// ふでや トウモロコシに 見えない ため: のぎを てっぺんに あつめず、下の 小穂からも 左右へ 出す。のぎは 1本ずつ つぶの 先に つなぐ

const GRAIN = [[255, 236, 168], [240, 200, 104], [214, 160, 62], [166, 112, 36]];
// つぶ（小花）1つの かたち: ほそながい 米つぶがたで、先が とがって のぎに つづく（はばを ひろくすると 松かさの うろこに 見えた）
const FLORET = [[0, -0.3], [0.16, -0.72], [0.4, -1], [0.66, -0.78], [0.88, -0.26], [1, 0], [0.88, 0.24], [0.66, 0.7], [0.4, 0.92], [0.16, 0.7], [0, 0.3]];

// ほ。じくの 左右 たがいちがいに 小穂が つき、2れつの ジグザグの あみめに なる。1つの 小穂は 2つの つぶが ならび、下の 小穂の うしろから 出る。
// （3つの つぶを おうぎに ひらくと 4〜5れつの ふとい ほに なって、小さな 松かさに 見えた）
// turn = true は よこから 見た ほ（まんなかにも つぶの れつが 見える。ぜんぶ 同じ 面を むけると はんこに 見える）
function wheatEar(ctx, x, y, len, seed, { wide = 1, lean = 0, n = 17, turn = false, tint = 0 } = {}) {
  const q = seeded(seed * 97 + 5);
  const up = -PI / 2 + lean;
  const [ux, uy] = [Math.cos(up), Math.sin(up)];
  const spot = (t) => [x + ux * len * t, y + uy * len * t];
  const list = [], awns = [];
  for (let i = 0; i <= n; i++) {
    const top = i === n;
    const t = (i / n) * 0.84;
    const sg = top ? 0 : i % 2 ? 1 : -1;
    const plump = (0.72 + 0.28 * Math.sin(clamp(t / 0.3) * PI * 0.5)) * (1 - 0.2 * clamp((t - 0.55) / 0.35)); // ねもとと 先の 小穂は すこし 小さい
    const s = (7.4 + q() * 0.9) * plump, w = s * (0.178 + q() * 0.024) * wide;
    const a = up + sg * (0.27 + (q() - 0.5) * 0.08 - t * 0.07);
    const [bx, by] = spot(t);
    const k = { sg, top, x: bx - uy * sg * 0.85 * wide, y: by + ux * sg * 0.85 * wide };
    const j = () => (q() - 0.5) * 0.08;
    // つぶ: [じくから, かたむき, 長さ, 半分の はば, 色]。おく → 手前の じゅん
    k.florets = top
      ? [[0.4, -0.26 + j(), s * 0.88, w, 0.02], [0.4, 0.26 + j(), s * 0.88, w, 0.18], [0.2, j(), s, w * 1.05, 0]]
      : turn
        ? [[0.4, sg * 0.24 + j(), s * 0.96, w, sg > 0 ? 0.16 : 0], [0, -sg * 0.24 + j(), s * 0.94, w * 1.08, 0.04]]
        : [[0.3, sg * 0.2 + j(), s * (0.94 + q() * 0.08), w * 0.95, 0.12], [0, -sg * 0.05 + j(), s * (0.96 + q() * 0.1), w * 1.26, -0.02]];
    for (const f of k.florets) f[1] += a;
    list.push(k);
    // のぎ: どれも つぶの 先から 出る。はじめは つぶの むきに のび、だんだん 上へ 立つ（つぶと べつの むきに はじめると、ささった 毛に 見えた）
    const m = top ? 3 : i % 5 ? 1 : 2; // 多く 長く すると オオムギに 見え、となりの ほとも からまる
    for (let h = 0; h < m; h++) {
      const [d0, fa, fl] = k.florets[h];
      const l = lerp(6, 16, clamp(t / 0.84) ** 0.9) * (0.8 + q() * 0.34);
      const e = up + (top ? (h - 1) * 0.13 : sg * (lerp(0.24, 0.12, t) - h * 0.16)) + (q() - 0.5) * 0.07;
      const P = (d) => [k.x + Math.cos(fa) * (d0 + d), k.y + Math.sin(fa) * (d0 + d)];
      const p0 = P(fl * 0.74), p1 = P(fl * 1.06);
      awns.push(taper([p0, p1, [p1[0] + Math.cos(e) * l * 0.5, p1[1] + Math.sin(e) * l * 0.5], [p1[0] + Math.cos(e) * l + ux * l * 0.02, p1[1] + Math.sin(e) * l]], 1.05, 0.2, 9));
    }
  }
  polys(ctx, awns, '#d6a441', 'rgba(140,94,26,0.6)', 0.16);
  // じく（小穂の すきまから 見える くらい ところ）
  polys(ctx, [band([spot(-0.02), spot(0.45), spot(0.88)], (v) => 0.6 + 0.7 * Math.sin(clamp(v * 1.1) * PI) ** 0.6, 14).out], '#a87430');
  // 小穂: 上から 下へ（下の 小穂が 上の つけねを かくす）
  for (const k of list.slice().reverse()) {
    const lit = (k.sg <= 0 ? 0.08 : -0.07) - tint; // 左の 小穂は 光の がわ
    const floret = ([dx, at, l, ww, tone]) => {
      const o = [k.x + Math.cos(at) * dx, k.y + Math.sin(at) * dx];
      const p = place(FLORET.map(([u, v]) => [u * l, v * ww]), ...o, at);
      const [e0, e1] = [p[2], p[8]];
      const [g0, g1] = e0[0] + e0[1] < e1[0] + e1[1] ? [e0, e1] : [e1, e0];
      shape(ctx, p, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], [0.06, 0.4, 0.92].map((c) => rgb(ramp(GRAIN, c + tone - lit)))), 'rgba(116,72,18,0.9)', 0.28);
      return (u, v) => place([[u * l, v * ww]], ...o, at)[0];
    };
    const g = k.florets.map(floret).pop();
    lines(ctx, [[g(0.12, -0.1), g(0.45, -0.22), g(0.86, -0.04)]], 'rgba(255,246,206,0.75)', 0.28);
    lines(ctx, [[g(0.14, 0.4), g(0.45, 0.46), g(0.76, 0.2)]], 'rgba(140,92,26,0.4)', 0.18);
    // つけねの みじかい つつみ（えい）
    const [, a, l, w] = k.florets[k.florets.length - 1];
    floret([-0.4, a + (k.sg || 1) * 0.16, l * 0.44, w * 0.8, 0.12]);
  }
}

// ほそながい は（コムギ）。うすい みどりから わらの 色へ かれて いく。先は ながく ほそく きえる。
// まんなかで V字に おれて いるので、かた ほうの 半分が くらい（1色の おびに すると リボンに 見える）
const WHEAT_LEAF = [[176, 182, 92], [200, 190, 104], [224, 196, 118], [206, 160, 84]];
function wheatLeaf(ctx, pts, w, { dry = 0.5, far = false, dark = 1 } = {}) {
  const n = 28;
  const B = band(pts, (t) => (w / 2) * (0.42 + 0.58 * Math.sin(clamp(t / 0.34) * PI * 0.5)) * (1 - clamp((t - 0.34) / 0.66) ** 1.5) + 0.05, n);
  const [a, b] = [B.c[0], B.c[n]];
  const col = (d) => [0, 0.35, 0.7, 1].map((t) => rgb(mix(ramp(WHEAT_LEAF, clamp(t * 0.7 + dry * 0.5)), [104, 74, 26], d + (far ? 0.16 : 0))));
  shape(ctx, B.out, lgrad(ctx, a[0], a[1], b[0], b[1], col(0)), 'rgba(122,92,34,0.85)', 0.24);
  const rows = (v, t1 = 0.97) => Array.from({ length: 15 }, (_, i) => B.at((i / 14) * t1, v));
  polys(ctx, [[...rows(0, 1), ...rows(dark * 0.98, 1).reverse()]], 'rgba(116,84,24,0.26)');
  lines(ctx, [rows(-0.5, 0.8), rows(0.5, 0.8)], 'rgba(120,92,36,0.3)', 0.14);
  lines(ctx, [rows(0, 0.86)], 'rgba(255,248,212,0.7)', 0.26);
}

const STRAW = [[250, 228, 160], [222, 186, 104], [160, 116, 48]];
// [ねもとの x, ほの つけねの x, y, ほの 長さ, ふし の ところ, ほの はば, ほの かたむき, 小穂の かず, よこむきか, 色の こさ]。
// くきは まっすぐ かたく 立つ。ねもとで すこし ひらき、上は まっすぐ 上へ（大きく ひらくと 花びんに さした おうぎに 見えた）
const WHEAT = [
  [-8.6, -29.5, -8.5, 35.5, [0.36, 0.68], 0.94, -0.05, 15, false, 0.03],
  [8.4, 29, -17.5, 37, [0.32, 0.64], 1, 0.04, 17, false, -0.02],
  [-4.4, -14.8, -27, 36.5, [0.3, 0.6], 1, -0.025, 16, true, 0.05],
  [4.2, 14.4, -35.5, 37, [0.38, 0.68], 0.98, 0.03, 17, false, 0.02],
  [0, -0.4, -45, 39, [0.28, 0.57], 1.04, 0.005, 17, false, -0.03],
];
// は: [どの くき, ふし の ところ, さやの 先からの うごき…, はば, かれぐあい, 光と はんたいの がわ]
const WHEAT_LEAVES = [
  [2, 0.6, [[-2.5, -9], [-6, -17], [-12, -20], [-18, -15]], 2.8, 0.4, -1],
  [3, 0.68, [[2.5, -8], [5, -16], [6, -23]], 2.5, 0.3, 1],
  [0, 0.68, [[-6, -5], [-12, -5], [-17, 0]], 2.4, 0.7, -1],
  [1, 0.64, [[6, -7], [12, -9], [18, -5]], 2.6, 0.6, 1],
  [4, 0.57, [[3, -9], [7, -16], [9, -25]], 2.7, 0.2, 1],
  [0, 0.36, [[-8, -7], [-19, -9], [-29, -3], [-34, 7]], 3.3, 0.8, -1],
  [1, 0.32, [[8, -7], [19, -11], [31, -7], [38, 3]], 3.4, 0.6, 1],
  [4, 0.28, [[-3, -10], [-8, -20], [-10, -30]], 3, 0.1, -1],
  [3, 0.38, [[4.3, -8.5], [8.9, -13.9], [14, -14]], 3, 0.4, 1], // みぎの くきの てまえで おわらせる（うしろを とおすと、先が ほから 生えた は に 見えた）
];

const wheat = {
  group: 'cropGrass', level: 2, similar: ['rice', 'foxtail', 'pampasGrass'],
  box: [-60, -100, 61, 53],
  draw(ctx) {
    const G = 48;
    soilShadow(ctx, -30, 32, G + 1.4, 2.8);
    const stem = ([x0, x1, y1]) => [[x0, G - 0.6], [lerp(x0, x1, 0.4), lerp(G, y1, 0.32)], [lerp(x0, x1, 0.76), lerp(G, y1, 0.65)], [lerp(x0, x1, 0.95), lerp(G, y1, 0.88)], [x1, y1 - 3]];
    const HALF = [1.15, 0.76];
    // おくの は（ねもとから）
    wheatLeaf(ctx, [[-3, 47], [-10, 34], [-22, 28], [-34, 33], [-43, 45]], 3.4, { dry: 1, far: true, dark: -1 });
    wheatLeaf(ctx, [[3, 47], [11, 33], [23, 26], [35, 30], [45, 42]], 3.4, { dry: 0.9, far: true });
    const S = WHEAT.map((s) => {
      const B = pipe(ctx, stem(s), HALF, STRAW, '#8a6426', { n: 26, edgeW: 0.24 });
      // ふし: すこし ふくらんだ、わらより すこし くらい ところ。線で かこむと タケの ふしに 見えるので、上下を ぼかす
      for (const t of s[4]) {
        const d = 1.1 / 60, ts = [-1, -0.5, 0, 0.5, 1];
        const row = (sg) => ts.map((f) => B.at(t + f * d, sg * (1.02 + 0.2 * (1 - f * f))));
        const [a, b] = [B.at(t - d, 0), B.at(t + d, 0)];
        polys(ctx, [[...row(1), ...row(-1).reverse()]], lgrad(ctx, a[0], a[1], b[0], b[1], [0, 0.32, 0.42, 0.28, 0].map((k) => rgb([166, 118, 52], k))));
      }
      return B;
    });
    // さや（ふしから 上の くきを つつむ）→ その 先から は が はなれる
    for (const [k, t, d, w, dry, dark] of WHEAT_LEAVES) {
      const B = S[k], t1 = t + 0.15;
      const [x, y] = B.at(t1, 0);
      const [bx, by] = B.at(t1 - 0.05, 0);
      wheatLeaf(ctx, [[bx, by], [x, y], ...d.map(([u, v]) => [x + u, y + v])], w, { dry, dark });
      const row = (v) => Array.from({ length: 7 }, (_, i) => B.at(t + 0.012 + (i / 6) * (t1 - t), v));
      const [a, b] = [B.at(t, 0), [x, y]];
// 下の はしは わらの 色へ とけこませ、線は 左右の ふちだけ（はしに 線が あると タケの ふしに 見える）
      const dryC = mix(STRAW[1], ramp(WHEAT_LEAF, dry * 0.6), 0.5);
      polys(ctx, [[...row(-1.16), ...row(1.16).reverse()]], lgrad(ctx, a[0], a[1], b[0], b[1], [rgb(dryC, 0), rgb(dryC, 0.7), rgb(ramp(WHEAT_LEAF, dry * 0.6)), rgb(ramp(WHEAT_LEAF, dry * 0.6))]));
      lines(ctx, [row(-1.16).slice(2), row(1.16).slice(2)], 'rgba(128,96,36,0.7)', 0.2);
      polys(ctx, [[...row(0.2), ...row(1.1).reverse()]], 'rgba(120,86,28,0.28)');
      lines(ctx, [row(-0.5)], 'rgba(255,246,206,0.6)', 0.4);
    }
    // ねもと: かれた さやと みじかい わらが かさなって 1つの かぶに なる。どれも 下の 1か所から 出て、かげに とけこむ
    const q = seeded(31);
    for (let i = 0; i < 15; i++) {
      const f = ((i * 7) % 15) / 7 - 1; // -1〜1 を ばらばらの じゅんに（となりと かさなり方が かわる）
      const x0 = f * 9.4, l = (10 + q() * 12) * (1 - Math.abs(f) * 0.35), lean = f * 0.42 + (q() - 0.5) * 0.3, w = 2 + q() * 1.1;
      const y0 = G + 1.8 - f * f * 1.4, x1 = x0 + Math.sin(lean) * l, y1 = y0 - Math.cos(lean) * l, t = q();
      const B = band([[x0, y0], [lerp(x0, x1, 0.45) - lean, lerp(y0, y1, 0.5)], [x1 + lean * 1.6, y1]], (u) => (w / 2) * Math.min(1, 0.45 + u * 3) * (1 - u ** 2 * 0.96), 9);
      shape(ctx, B.out, lgrad(ctx, x0, y0, x1, y1, [rgb([134, 96, 46]), rgb(ramp(GRAIN, 0.55 + t * 0.2)), rgb(ramp(WHEAT_LEAF, 0.4 + t * 0.6)), rgb(ramp(WHEAT_LEAF, t))]), 'rgba(128,90,34,0.7)', 0.2);
      lines(ctx, [[B.at(0.12, -0.2), B.at(0.45, -0.2), B.at(0.85, -0.2)]], 'rgba(255,240,196,0.45)', 0.24);
    }
    glow(ctx, 0, G + 1.4, 13, 2.6, [112, 88, 58], 0.5);
    WHEAT.forEach(([, x, y, len, , wide, lean, n, turn, tint], k) => wheatEar(ctx, x, y, len, k + 1, { wide, lean, n, turn, tint }));
  },
};

// ---------- サトイモ ----------
// 土の 上に 高く のびた えの 先で、先を 下に たらした 大きな ハートの はが こちらを むく。土の 中は まるい おやいもに こいもが じかに つく。
// ハスに 見えない ため: はは まるい 円ばんでは なく、上に ふかい きれこみ・下に とがった 先。えは きれこみの すこし うちがわ（うら）に つく。
// サツマイモ・ジャガイモに 見えない ため: つるも ひもも 描かず、いもは わの ような よこじまと けの ある ちゃいろに する。
// ココナッツに 見えない ため: 3つの くぼみを 作らず、こいもの 先に うすい ピンクの めを つける

// はの かたがわの りんかく [まんなかの 線に そった 所（0 = えの つく 所、1 = 先）, はば]
// きれこみの そこは えの つく 所より ずっと 外に ある（はの うらに えが つく。きれこみが えまで とどくと クワズイモに 見える）
const TARO_EDGE = [[-0.24, 0.0, 1], [-0.27, 0.035], [-0.38, 0.11], [-0.455, 0.22], [-0.44, 0.35], [-0.31, 0.455], [-0.1, 0.515], [0.13, 0.5], [0.36, 0.42], [0.57, 0.3], [0.76, 0.165], [0.9, 0.06]];
const TARO_TOP = { lit: [[164, 206, 130], [116, 174, 94], [84, 146, 76]], dim: [[92, 150, 80], [66, 124, 68], [44, 98, 56]] };

// mid = えの つく 所 → 先、wl・wr = 左右の はばの わりあい（せまい ほうが むこうへ かたむく）、
// split = 左右の 半分の あかるさの ちがい（1まいずつ かえる。同じだと おり紙の 型に 見える）、lobes = 左右の うしろの ふくらみの 長さ
function taroLeaf(ctx, mid, { wl = 1, wr = 1, seed = 1, dim = 0, lit = 1, split = 1, lobes = [1, 1] } = {}) {
  const q = seeded(seed * 61 + 7);
  const n = 20;
  const c = resample(mid, n + 1);
  const N = normals(c);
  let T = 0;
  for (let i = 1; i <= n; i++) T += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
  const d0 = [(c[1][0] - c[0][0]) / (T / n), (c[1][1] - c[0][1]) / (T / n)];
  const ph = [q() * 6, q() * 6];
  // (u, v) → 画面。v < 0 = すすむ むきの 左（下へ たれた はでは 画面の 右）
  const M = (u, v) => {
    const k = v < 0 ? wr : wl;
    const w = -v * T * k * (1 + 0.035 * Math.sin(u * 9 + ph[v < 0 ? 0 : 1]));
    const sag = v * v * T * 0.16; // ふちが すこし たれる
    if (u < -0.24) u = -0.24 + (u + 0.24) * lobes[v < 0 ? 1 : 0]; // きれこみの そこ（-0.24）から うしろだけ（そこも うごかすと 左右で くいちがって かどが 出る）
    if (u <= 0) return [c[0][0] + d0[0] * u * T + N[0][0] * w, c[0][1] + d0[1] * u * T + N[0][1] * w + sag];
    const x = Math.min(1, u) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
    return [lerp(c[i][0], c[i + 1][0], f) + lerp(N[i][0], N[i + 1][0], f) * w, lerp(c[i][1], c[i + 1][1], f) + lerp(N[i][1], N[i + 1][1], f) * w + sag];
  };
  const side = (sg) => TARO_EDGE.map(([u, v, k]) => (k ? [...M(u, v * sg), 1] : M(u, v * sg)));
  const tip = [...M(1, 0), 1];
  const out = [...side(1), tip, ...side(-1).reverse()];
  const edgeV = (u) => {
    let i = 6;
    while (i < TARO_EDGE.length - 1 && TARO_EDGE[i + 1][0] < u) i++;
    const a = TARO_EDGE[i], b = TARO_EDGE[i + 1] ?? [1, 0];
    return lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0])));
  };
  shape(ctx, out, '#6aa060', '#2f5f38', 0.7);
  within(ctx, out, () => {
    const veins = [], twigs = [], main = [];
    for (const sg of [1, -1]) {
      // まんなかの 線を さかいに、かた ほうが あかるく かた ほうが くらい
      const on = sg === lit;
      const tone = TARO_TOP[on ? 'lit' : 'dim'].map((k, i) => mix(mix(TARO_TOP[on ? 'dim' : 'lit'][i], k, 0.5 + split * 0.5), [30, 70, 44], dim));
      const [a, b] = [M(0.2, 0), M(0.1, 0.5 * sg)];
      const half = [M(-0.5, 0), ...[[-0.5, 0.36], [-0.44, 0.44], [-0.3, 0.54], [0, 0.56], [0.3, 0.5], [0.6, 0.34], [0.9, 0.12], [1.05, 0.03]].map(([u, v]) => M(u, v * sg)), M(1.05, 0), ...[1, 0.75, 0.5, 0.25, 0].map((u) => M(u, 0))];
      polys(ctx, [half], lgrad(ctx, a[0], a[1], b[0], b[1], (on ? [1, 0, 0.6] : [2, 1, 0.4]).map((k) => rgb(ramp(tone, k / 2)))));
      // わきの 脈: うしろの ふくらみへ 1本、あとは まんなかの 線から 先へ まがって 出る
      const rows = [[[0, 0], [-0.09, 0.07], [-0.2, 0.15], [-0.31, 0.245], [-0.38, 0.33]]];
      const m = 6;
      for (let i = 0; i < m; i++) {
        const t0 = i ? 0.05 + (i / m) * 0.74 + (q() - 0.5) * 0.04 : 0;
        const u1 = i ? t0 + 0.2 * (1 - t0 * 0.6) + q() * 0.03 : 0.02;
        const e = edgeV(u1) * 0.95;
        rows.push([0, 0.3, 0.6, 0.85, 1].map((f) => [t0 + (u1 - t0) * (f * 0.45 + f * f * 0.55) - (i ? 0 : 0.05 * Math.sin(f * PI)), e * f]));
      }
      // 脈の あいだの 面が 1つずつ ふくらむ
      const P = rows.map((r) => r.map(([u, v]) => M(u, v * sg)));
      const over = (i) => { const [u, v] = rows[i][4]; return i ? M(u + 0.03, v * sg * 1.14) : M(-0.5, 0.36 * sg); }; // 面は ふちの 外まで（とちゅうで 切ると かどが 見える）
      const light = on ? [226, 242, 206] : [160, 204, 146], dark = on ? [58, 112, 66] : [24, 66, 44];
      for (let i = 0; i < P.length; i++) {
        const far = P[i + 1] ?? [M(1, 0), M(1.02, 0.02 * sg), M(1.04, 0.1 * sg)];
        const [p, f] = [P[i][3], far[Math.min(3, far.length - 1)]];
        const flip = p[0] + p[1] * 1.2 > f[0] + f[1] * 1.2;
        const [s, e] = flip ? [f, p] : [p, f];
        polys(ctx, [[...P[i], over(i), ...(P[i + 1] ? [over(i + 1)] : []), ...far.slice().reverse()]], lgrad(ctx, s[0], s[1], e[0], e[1], [rgb(dark, 0.1), rgb(light, 0.26), rgb(light, 0.06), rgb(dark, 0.3)]));
      }
      P.forEach((r, i) => {
        veins.push(taper(r, i < 2 ? 0.8 : 0.6, 0.1, 8)); // 太く 白く すると、つやつやの クワズイモの はに 見える
        // 脈から ふちへ 1〜2本 わかれる
        const [u, v] = rows[i][2], w = rows[i][3];
        twigs.push([M(u, v * sg), M((u + w[0]) / 2 + 0.05, w[1] * sg * 0.98), M(w[0] + 0.1, Math.min(edgeV(w[0] + 0.1), w[1] + 0.07) * sg * (i ? 0.97 : 1))]);
        if (i === 0) twigs.push([M(...((z) => [z[0], z[1] * sg])(rows[0][1])), M(-0.13, 0.24 * sg), M(-0.13, 0.4 * sg), M(-0.1, 0.48 * sg)], [M(-0.2, 0.15 * sg), M(-0.27, 0.13 * sg), M(-0.33, 0.14 * sg)]);
        const nx = rows[i + 1];
        if (nx) for (const k of [1, 2, 3]) { const f = (k + q() * 0.4 - 0.2); const lo = Math.floor(f), g = f - lo; const A = mix(rows[i][lo], rows[i][lo + 1], g), Z = mix(nx[lo], nx[lo + 1], g); twigs.push([M(A[0], A[1] * sg), M((A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2 * sg + 0.012 * sg), M(Z[0], Z[1] * sg)]); }
      });
      if (sg < 0) main.push(taper([0, 0.2, 0.4, 0.6, 0.8, 0.985].map((u) => M(u, 0)), 1.25, 0.16, 12));
    }
    lines(ctx, twigs, 'rgba(206,230,176,0.28)', 0.22);
    polys(ctx, veins.map((l) => l.map(([x, y]) => [x + 0.35, y + 0.45])), 'rgba(24,64,40,0.28)');
    polys(ctx, veins, 'rgba(190,218,154,0.56)');
    polys(ctx, main.map((l) => l.map(([x, y]) => [x + 0.5, y + 0.4])), 'rgba(24,64,40,0.35)');
    polys(ctx, main, '#b2d08c');
    // ろうの ような 白っぽい つやけしの 光（水を はじく はの しるし）
    const g = M(0.12, 0.26 * lit);
    glow(ctx, g[0], g[1], T * 0.3, T * 0.24, [236, 246, 240], 0.3);
    trace(ctx, out);
    ctx.strokeStyle = 'rgba(220,238,200,0.3)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  });
  shape(ctx, out, null, '#2f5f38', 0.42);
  // えの つく 所: うすい 点から 脈が ひろがる（ハスの ような まんなかでは なく、きれこみの すぐ 下）
  const o = M(0, 0);
  shape(ctx, ell(o[0], o[1], 1.5, 1.2, 10), '#d6e6b0', 'rgba(70,110,60,0.35)', 0.2);
  return { M, T };
}

// はの 上の 水の 玉: まわりより 下の ほうが あかるく（レンズの ように 光が あつまる）、下に かげ
function waterBead(ctx, x, y, r) {
  shape(ctx, ell(x + r * 0.22, y + r * 0.55, r * 1.02, r * 0.82, 14), 'rgba(20,56,36,0.4)');
  const p = ell(x, y, r, r * 0.9, 18);
  shape(ctx, p, lgrad(ctx, x - r * 0.5, y - r, x + r * 0.4, y + r, ['rgba(112,164,150,0.96)', 'rgba(186,220,214,0.96)', 'rgba(244,252,250,0.98)']), 'rgba(44,92,84,0.9)', 0.32);
  shape(ctx, ell(x - r * 0.36, y - r * 0.38, r * 0.3, r * 0.2, 10, -0.6), 'rgba(255,255,255,0.98)');
}

const TUBER = [[206, 164, 118], [170, 124, 80], [126, 84, 50], [84, 52, 32]];
// いも 1つ。ang = めの むき、a = めの むきの 半分の 長さ、b = よこの 半分の はば。わは めの むきと 直角に まわる
function taroTuber(ctx, cx, cy, a, b, ang, seed, { rings = 6, bud = 1, neck = 0, sprout = 0 } = {}) {
  const q = seeded(seed * 43 + 9);
  const ph = q() * 6;
  const wob = (t) => 1 + 0.03 * Math.sin(t * 3 + ph) + 0.022 * Math.sin(t * 7 + ph * 2);
  const at = (u, v) => place([[u * a, v * b]], cx, cy, ang)[0];
  // neck = 0 は おやいも（つけねが ふとい）、neck が 大きいほど つけねが くびれた しずくの 形（こいも。おやいもの めから 出て ふとるので、つなぎめは 細い）
  const wide = (u) => Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.3)) * (neck ? 1 - neck * clamp((0.35 - u) / 1.35) ** 1.3 : 1 - 0.12 * u);
  const out = [];
  for (let i = 0; i < 30; i++) {
    const t = (i / 30) * TAU, u = Math.cos(t);
    out.push(at(u * wob(t), (Math.sin(t) < 0 ? -1 : 1) * wide(u) * wob(t + 2)));
  }
  // わ: ふとさも あいだも ふぞろいで、ところどころ とぎれる（そろえると なわや ハチの 巣に 見える）。めに ちかい ほど つまる
  const hairs = [], pale = [], ringD = [], ringL = [];
  for (let i = 0; i < rings; i++) {
    const f0 = i / (rings - 1);
    const u = -0.74 + (1 - (1 - f0) ** 1.35) * 1.5 + (q() - 0.5) * 0.09;
    const w = wide(u) * 0.99;
    const bow = 0.12 + 0.07 * q(), tilt = (q() - 0.5) * 0.07; // まるみに そって わが ふくらむ
    const f = (v, d = 0) => at(u + d - bow * (1 - v * v) + tilt * v + 0.014 * Math.sin(v * 7 + i * 2.3), v * w);
    const gap = q() < 0.55 ? (q() - 0.5) * 1.3 : 9; // とぎれる ところ
    for (const [v0, v1] of gap < 9 ? [[-1, gap - 0.08], [gap + 0.1, 1]] : [[-1, 1]]) {
      const m = Math.max(3, Math.round((v1 - v0) * 5));
      const e = [], g = [];
      for (let k = 0; k <= m; k++) {
        const v = lerp(v0, v1, k / m), h = (0.2 + 0.32 * q()) * (gap < 9 && (k === 0 || k === m) ? 0.4 : 1) / a;
        e.push(f(v, -h * 0.5));
        g.push(f(v, h * 0.5));
      }
      ringD.push([...e, ...g.slice().reverse()]);
      ringL.push(e.map((p, k) => { const z = f(lerp(v0, v1, k / m), -0.55 / a); return z; }));
    }
    const hn = Math.round(8 + b);
    for (let k = 0; k < hn; k++) { // わから めの ほうへ はえる ぼさぼさの け
      const v = -1.02 + ((k + q() * 0.9) / hn) * 2.04;
      const l = (1 + q() * 2.6) / a;
      const p0 = f(v), lean = (q() - 0.5) * 0.18 + v * 0.1;
      const p1 = at(u - bow * (1 - v * v) + tilt * v + l, v * w * 1.03 + lean);
      (q() < 0.3 ? pale : hairs).push([p0, [(p0[0] + p1[0]) / 2 + (q() - 0.5) * 0.6, (p0[1] + p1[1]) / 2 + (q() - 0.5) * 0.6], p1]);
    }
  }
  const [x0, y0] = [cx - Math.max(a, b) * 0.4, cy - Math.max(a, b) * 0.45];
  shape(ctx, out, rgrad(ctx, x0, y0, Math.max(a, b) * 1.75, TUBER.map((c) => rgb(c))), '#4e2f1c', 0.5);
  lines(ctx, ringL, 'rgba(232,198,152,0.4)', 0.4, true);
  polys(ctx, ringD, 'rgba(70,42,24,0.78)');
  lines(ctx, hairs, 'rgba(70,42,22,0.75)', 0.26);
  lines(ctx, pale, 'rgba(224,186,136,0.7)', 0.24);
  if (bud) { // うすい ピンクの め
    const l = a * 0.36 * bud, w = b * 0.42 * bud;
    const root = at(0.88, 0);
    if (sprout) { // のびはじめた みどりの め（これから はに なる）
      const [c, z] = [root[0], root[1]];
      const tip = [c + Math.cos(ang) * a * 0.3 + (Math.cos(ang) > 0 ? 0.6 : -0.6), z - sprout];
      const B = band([[c, z], [c + Math.cos(ang) * a * 0.24, z + Math.sin(ang) * a * 0.24], tip], (t) => w * 0.62 * (1 - t ** 1.6) + 0.05, 12);
      shape(ctx, B.out, lgrad(ctx, c, z, tip[0], tip[1], ['#e6d2b4', '#c4d894', '#86b45c']), '#5c7a44', 0.3);
      lines(ctx, [[B.at(0.15, 0.1), B.at(0.5, 0.15), B.at(0.85, 0)]], 'rgba(90,130,60,0.5)', 0.24, true);
    }
    // めは いもの はだから つづいて とがる（ふちを くっきり かこむと、はりつけた 鼻に 見えて いもが 虫や どうぶつに なった）
    const p = place([[-l * 0.7, -w * 0.96], [l * 0.1, -w * 0.88], [l * 0.75, -w * 0.52], [l * 1.2, 0], [l * 0.75, w * 0.52], [l * 0.1, w * 0.88], [-l * 0.7, w * 0.96]], root[0], root[1], ang);
    const fade = (list) => lgrad(ctx, ...place([[-l * 0.6, 0]], root[0], root[1], ang)[0], p[3][0], p[3][1], list);
    ctx.beginPath();
    trace(ctx, p, false);
    ctx.fillStyle = fade(['rgba(148,104,63,0)', 'rgba(170,122,84,0.85)', 'rgba(206,164,130,1)', 'rgba(232,204,176,1)']);
    ctx.fill();
    ctx.strokeStyle = fade(['rgba(84,50,30,0)', 'rgba(84,50,30,0.2)', 'rgba(98,60,38,0.55)', 'rgba(98,60,38,0.75)']);
    ctx.lineWidth = 0.34;
    ctx.stroke();
  }
  return { at };
}

const TARO_STALK = [[214, 230, 172], [152, 190, 112], [92, 138, 74]];

const taro = {
  group: 'cropArum', level: 2, similar: ['sweetPotato', 'potato', 'lotus', 'burdock'],
  box: [-67, -83, 67, 72],
  draw(ctx) {
    const G = 20;
    const q = seeded(77);
    // ねっこ（おやいもの 下から 出る ほそい しろっぽい ね。くねらせて 下と 横へ のばす。まっすぐ 出すと 虫の あしに 見える）
    // (x, y) から a の むきへ 出て、だんだん 下へ たれる。k = くねり
    const root = (x, y, a, l, k, ph) => {
      const pts = [[x, y]];
      for (let i = 1, d = a; i <= 14; i++) {
        const t = i / 14;
        d += (PI / 2 - d) * 0.05 + Math.cos(t * 9 + ph) * k * 0.16;
        const [px, py] = pts[i - 1];
        pts.push([px + (Math.cos(d) * l) / 14, py + (Math.sin(d) * l) / 14]);
      }
      return taper(pts, 0.8, 0.14, 14);
    };
    polys(ctx, Array.from({ length: 24 }, (_, i) => {
      const a = lerp(0.25, PI - 0.25, i / 23) + (q() - 0.5) * 0.14;
      return root(Math.cos(a) * 13, 41 + Math.sin(a) * 9, a, 13 + q() * 10 + 5 * Math.abs(Math.cos(a)), 0.6 + q() * 0.9, q() * 6);
    }), '#e2d3b6', 'rgba(150,120,86,0.75)', 0.16);
    // こいもは どれも ねもとの 細い しずくの 形で、おやいもの 下の ほうから 出て、めを ななめ 上に むける（めは はに なる ために 上へ のびる）。
    // よこや 下へ 1つずつ つき出した まるい いもは、まるい どうたいと みじかい あし（カメ・けもの・いもむし）に 見えた。
    // すきまなく よせあい、大きさと 高さは ばらばらに する。うしろの ものから 描く
    const KOIMO = { neck: 0.45 };
    taroTuber(ctx, 14.4, 32, 10, 6.4, -1.12, 2, { ...KOIMO, rings: 5, bud: 0.6 });
    taroTuber(ctx, -19.4, 36.4, 13.6, 8.6, -2.42, 3, { ...KOIMO, rings: 6, bud: 0.6, sprout: 7 });
    taroTuber(ctx, 32.6, 39.6, 7.4, 5.2, -0.72, 6, { ...KOIMO, rings: 4, bud: 0.6 }); // まごいも（こいもに つく）
    taroTuber(ctx, 20.6, 43, 14, 9.4, -0.56, 4, { ...KOIMO, rings: 6, bud: 0.6 });
    // おやいもは くきの ねもとを のせて から（さいごに）描く

    // 土の 線（うすく。ほった ように 見せる）
    const top = Array.from({ length: 15 }, (_, i) => [-64 + i * (128 / 14), G + Math.sin(i * 1.7) * 0.7 + Math.sin(i * 0.8 + 1) * 0.5]);
    shape(ctx, [...top, ...top.slice().reverse().map(([x, y], i) => [x, y + 2.2 + Math.sin(i * 2.1) * 0.6])], 'rgba(150,120,90,0.42)');

    // え: ねもとで たがいに つつみあう。先は はの うらの きれこみの きわへ つく
    const petiole = (pts, w0, w1, dim = 0) => pipe(ctx, pts, [w0, w1], TARO_STALK.map((c) => mix(c, [60, 90, 56], dim)), '#4d7240', { n: 26, edgeW: 0.36 });
    petiole([[-1, G + 7], [-1.6, 2], [-1.4, -30], [-0.8, -56], [0.4, -66]], 2.3, 1.1, 0.2);
    taroLeaf(ctx, [[0.6, -65], [0.4, -49], [-2.6, -34]], { wl: 0.78, wr: 0.6, seed: 3, dim: 0.12, split: 0.5, lobes: [1.1, 0.78] }); // となりの はと はなす（かげで 1つの かたまりに なる）
    petiole([[4, G + 7], [9, 8], [25, -3], [46, -5], [49.6, 1]], 2.3, 1.1, 0.12);
    taroLeaf(ctx, [[49, 0], [53.5, 8], [61, 17.5]], { wl: 1, wr: 0.62, seed: 4, dim: 0.08 });
    // まだ まいて いる わかい は
    petiole([[1, G + 7], [2.4, 6], [5.4, -10]], 1.9, 1.2);
    { const B = band([[5, -8], [7.6, -20], [12, -34]], (t) => 2.7 * Math.sin(PI * clamp(0.16 + t * 0.84)) ** 0.8 + 0.05, 16);
      shape(ctx, B.out, lgrad(ctx, 3, -20, 11, -18, ['#cfe4a2', '#a5cb7a', '#6fa256']), '#46753c', 0.4);
      const e = Array.from({ length: 9 }, (_, i) => B.at(0.04 + (i / 8) * 0.9, 0.62 - (i / 8) * 0.8));
      lines(ctx, [e], 'rgba(56,100,50,0.8)', 0.4, true);
      lines(ctx, [e.map(([x, y]) => [x - 0.5, y - 0.1])], 'rgba(236,248,206,0.8)', 0.35, true); }
    petiole([[3, G + 7.6], [6, 0], [17, -28], [30, -57], [34, -62], [35.4, -56]], 2.7, 1.3);
    taroLeaf(ctx, [[35, -57], [39, -34], [47.5, -12]], { wl: 0.92, wr: 1, seed: 2, split: 0.25, lobes: [0.92, 1.06] });
    petiole([[-2.4, G + 7.8], [-6, 2], [-19, -24], [-35, -46], [-39, -49], [-39.4, -44]], 2.8, 1.3);
    const A = taroLeaf(ctx, [[-39.4, -45], [-43, -23], [-52, 0]], { wl: 1, wr: 0.94, seed: 1 });
    // ねもとの さや（えの 下が ひろがって だきあう）
    for (const [x0, x1, y1, w, k] of [[-3.4, -7.4, 0, 6.4, 0.1], [4.2, 8, 2, 6, 0.5], [0.2, 1.2, 6, 5.4, 0.3]]) {
      const B = band([[x0 * 1.15, G + 8], [lerp(x0, x1, 0.45), (G + y1) / 2 + 2], [x1, y1]], (t) => (w / 2) * (0.74 + 0.26 * clamp(t * 4)) * (1 - t ** 1.7 * 0.9), 12);
      shape(ctx, B.out, lgrad(ctx, B.L[4][0], B.L[4][1], B.R[4][0], B.R[4][1], [rgb([226, 226, 178]), rgb(mix([176, 204, 128], [120, 160, 90], k)), rgb([108, 146, 82])]), '#5c7a44', 0.38);
      lines(ctx, [-0.5, 0, 0.5].map((v) => [B.at(0.05, v), B.at(0.45, v), B.at(0.85, v)]), 'rgba(84,120,62,0.4)', 0.24);
    }
    // おやいも: くきの ねもとは いもの てっぺんの 中へ かくれる。上の け が くきに かかる
    glow(ctx, 0, G + 1, 7, 4, [214, 150, 140], 0.4);
    taroTuber(ctx, 0, 38.5, 16, 15.2, -PI / 2, 8, { rings: 8, bud: 0 });
    lines(ctx, Array.from({ length: 13 }, (_, i) => [[-7 + i * 1.15, G + 5.6 - Math.sin((i / 12) * PI) * 2], [-7.4 + i * 1.22, G + 1 + q() * 2 - Math.sin((i / 12) * PI) * 1.6]]), 'rgba(78,46,24,0.85)', 0.34);
    // 手前の こいも（おやいもの ひくい ところに じかに つく。つけねに かげを おとす）
    glow(ctx, -7, 50, 13, 9, [44, 24, 12], 0.55);
    taroTuber(ctx, -13.2, 48.8, 12.4, 8.6, -2.56, 5, { ...KOIMO, rings: 6, bud: 0.45 });
    glow(ctx, 3.4, 51, 10, 9, [44, 24, 12], 0.55);
    taroTuber(ctx, 4.6, 51, 10, 7.4, -1.3, 1, { ...KOIMO, rings: 5, bud: 0.6 });
    for (const [u, v, r] of [[0.34, 0.19, 3.1], [0.05, 0.31, 2.1], [0.55, 0.06, 1.7]]) waterBead(ctx, ...A.M(u, v), r);
  },
};

// ---------- ワタ ----------
// 実が はじけて、へや ごとの わた（4〜5つの ふさ）が もりあがる。うしろと 下に、かわいて そりかえった からが 星の ように ひらく。
// わたげの たま・雲・ひつじに 見えない ため: ふさを 1つずつ はなし、まんなかへ むかう せんいの ながれと、ふさの あいだの ふかい かげを 描く。
// 白い バラに 見えない ため: うずに まかず、ふちは けば立たせる。白い 紙に きえない ように、あたたかい 灰色の かげと、うしろに から か は を 置く

// から 1まいの かたがわの りんかく [長さの むき, はば]
const HUSK_EDGE = [[0, 0.24], [0.2, 0.42], [0.45, 0.52], [0.68, 0.44], [0.86, 0.22]];
const HUSK_TONE = [[206, 160, 108], [164, 112, 66], [116, 74, 42], [74, 46, 28]];

// てのひらに 分かれた は。(x, y) = えの つく 所、ang = まんなかの むき、n = 3 か 5、squash = よこの つぶれ（ななめから 見た とき）
function cottonLeaf(ctx, x, y, ang, len, { n = 3, squash = 1, seed = 1, dim = 0, shear = 0 } = {}) {
  const q = seeded(seed * 53 + 11);
  const spec = (n === 3 ? [[-0.98, 0.78], [0, 1], [0.98, 0.78]] : [[-1.55, 0.7], [-0.78, 0.88], [0, 1], [0.78, 0.88], [1.55, 0.7]])
    .map(([a, l]) => [a + (q() - 0.5) * 0.1, l * (0.95 + q() * 0.1)]);
  const at = (a, d) => place([[Math.cos(a) * d * len, Math.sin(a) * d * len * squash + Math.cos(a) * d * len * shear]], x, y, ang)[0];
  const pre = n === 3 ? 0.5 : 0.52; // きれこみは はんぶん くらい
  // 切れこみの そこ（はしの 2つは つけねの まるい みみ）
  const first = spec[0][0], last = spec[n - 1][0];
  const dips = [];
  for (let i = 0; i < n - 1; i++) dips.push([(spec[i][0] + spec[i + 1][0]) / 2, pre * (0.94 + q() * 0.12)]);
  const out = [];
  const ear = (sg, e) => (n === 3 ? [[e + sg * 0.62, 0.52], [e + sg * 1.0, 0.36], [e + sg * 1.4, 0.2]] : [[e + sg * 0.5, 0.36], [e + sg * 0.85, 0.25], [e + sg * 1.15, 0.14]]);
  const earA = n === 3 ? [0.62, 0.52] : [0.5, 0.38];
  for (const [a, d] of ear(-1, first).reverse()) out.push(at(a, d));
  spec.forEach(([a, l], i) => {
    const la = i ? dips[i - 1] : [first - earA[0], earA[1]], ra = i < n - 1 ? dips[i] : [last + earA[0], earA[1]];
    // さけめの 間の は: ふとい さんかくで、かたが すこし はる。ふちに ぎざぎざは ない
    out.push(at(lerp(a, la[0], 0.62), lerp(l, la[1], 0.64)), at(lerp(a, la[0], 0.24), lerp(l, la[1], 0.28)));
    out.push([...at(a, l), 1]);
    out.push(at(lerp(a, ra[0], 0.24), lerp(l, ra[1], 0.28)), at(lerp(a, ra[0], 0.62), lerp(l, ra[1], 0.64)));
    if (i < n - 1) out.push(at(...dips[i]));
  });
  for (const [a, d] of ear(1, last)) out.push(at(a, d));
  out.push([...at(0, 0.03), 1]);
  const GREEN = [[158, 196, 104], [108, 160, 76], [74, 126, 58], [48, 92, 44]].map((c) => mix(c, [36, 66, 40], dim));
  const [a0, b0] = [at(first, 0.8), at(last, 0.8)];
  const [g0, g1] = a0[0] + a0[1] < b0[0] + b0[1] ? [a0, b0] : [b0, a0];
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], [0.18, 0.45, 0.72].map((k) => rgb(ramp(GREEN, k)))), '#33592c', 0.5);
  within(ctx, out, () => {
    const veins = [], fine = [];
    spec.forEach(([a, l], i) => {
      const prev = i ? dips[i - 1] : [first - 1, 0.85], next = i < n - 1 ? dips[i] : [last + 1, 0.85];
      const o = at(0, 0), tip = at(a, l);
      // 1つの わかれめごとに、まんなかの 脈で おれて かた がわが くらい
      const [m0, m1] = [at(prev[0], prev[1] * 0.9), at(next[0], next[1] * 0.9)];
      const shadeNext = m0[0] + m0[1] < m1[0] + m1[1];
      const [dk, lt] = shadeNext ? [next, prev] : [prev, next];
      const tri = (z) => [o, at(z[0], z[1] * 1.0), at(lerp(a, z[0], 0.9), l * 0.95), tip];
      const mid = at(a, l * 0.5);
      const [d1, l1] = [at(lerp(a, dk[0], 0.8), 0.55), at(lerp(a, lt[0], 0.8), 0.55)];
      polys(ctx, [tri(dk)], lgrad(ctx, mid[0], mid[1], d1[0], d1[1], ['rgba(24,58,30,0.4)', 'rgba(24,58,30,0.16)', 'rgba(24,58,30,0)']));
      polys(ctx, [tri(lt)], lgrad(ctx, mid[0], mid[1], l1[0], l1[1], ['rgba(220,240,170,0.08)', 'rgba(220,240,170,0.24)', 'rgba(220,240,170,0)']));
      veins.push(taper([o, at(a + 0.02, l * 0.5), at(a, l * 0.96)], 1.05, 0.12, 8));
      for (let k = 0; k < 4; k++) for (const sg of [-1, 1]) {
        const t = 0.3 + k * 0.16 + (sg > 0 ? 0.07 : 0) + q() * 0.03;
        const w = 0.34 * (1.1 - t) + 0.08;
        fine.push(taper([at(a, l * t), at(a + sg * w * 0.6, l * (t + 0.09)), at(a + sg * w * 1.05, l * (t + 0.13))], 0.5, 0.08, 4));
      }
    });
    polys(ctx, veins.map((v) => v.map(([u, w]) => [u + 0.3, w + 0.4])), 'rgba(24,58,30,0.35)');
    polys(ctx, fine, 'rgba(206,226,158,0.62)');
    polys(ctx, veins, 'rgba(216,232,170,0.92)');
  });
  shape(ctx, out, null, '#33592c', 0.36);
}

// わたの ふさ 1つ。a = 外への むき、l = 長さ、w = はば。
// なめらかな 花びらに 見えない ように、小さな もこもこ（玉）を いくつも あつめた りんかくに し、中も 玉ごとに 光と かげを つける
function cottonLock(ctx, cx, cy, a, l, w, seed) {
  const q = seeded(seed * 31 + 3);
  const at = (u, v) => place([[u * l, v * w]], cx, cy, a)[0];
  const s = Math.min(l, w), flip = q() < 0.5 ? -1 : 1;
  // [長さの むき, はばの むき, 大きさ]
  // 大きい もこを 2つと 小さい もこを 4つ。同じ 大きさの 小さい 玉を ならべると ポップコーンや カリフラワーに 見えた
  const puffs = [[0.2, 0.02, 0.27], [0.5, -0.2, 0.36], [0.4, 0.28, 0.25], [0.78, 0.18, 0.36], [0.84, -0.32, 0.22], [1.04, -0.06, 0.24], [0.6, 0.42, 0.2]]
    .map(([u, v, r]) => [...at(u + (q() - 0.5) * 0.12, v * flip + (q() - 0.5) * 0.1), r * s * (0.9 + q() * 0.22)]);
  const c = at(0.56, 0);
  const ph = q() * 6;
  const out = [];
  const m = 40;
  for (let i = 0; i < m; i++) { // まんなかから 見て いちばん 外の 玉の ふち
    const t = (i / m) * TAU, dx = Math.cos(t), dy = Math.sin(t);
    let d = s * 0.3;
    for (const [x, y, r] of puffs) {
      const ex = x - c[0], ey = y - c[1], b = ex * dx + ey * dy, h = r * r - (ex * ex + ey * ey - b * b);
      if (h > 0) d = Math.max(d, b + Math.sqrt(h));
    }
    d *= 1 + 0.02 * Math.sin(t * 11 + ph);
    out.push([c[0] + dx * d, c[1] + dy * d]);
  }
  const R = Math.max(l, w) * 0.62;
  // となりの ふさへ おちる かげ
  shape(ctx, out.map(([x, y]) => [x - Math.cos(a) * 1.5, y - Math.sin(a) * 1.5 + 0.2]), 'rgba(104,82,58,0.4)'); // まんなかの ほうへ（外へ 出すと 紙に かげが おちて シールに 見える）
  // けば（ふちから 出る ごく みじかい せんい。長く 白く すると、からの 上に 糸くずが のって 見える）
  const fuzz = [], fuzz2 = [];
  for (let i = 0; i < m * 4; i++) {
    const p = out[i >> 2], d = Math.atan2(p[1] - c[1], p[0] - c[0]) + (q() - 0.5) * 2;
    const g = 0.5 + q() * 0.9, k = (q() - 0.5) * 1.2;
    const o = [p[0] + (q() - 0.5) * 1.4, p[1] + (q() - 0.5) * 1.4];
    (q() < 0.55 ? fuzz : fuzz2).push([o, [o[0] + Math.cos(d) * g * 0.55, o[1] + Math.sin(d) * g * 0.55], [o[0] + Math.cos(d + k) * g, o[1] + Math.sin(d + k) * g]]);
  }
  lines(ctx, fuzz, 'rgba(182,166,142,0.6)', 0.13);
  shape(ctx, out, rgrad(ctx, c[0] - R * 0.4, c[1] - R * 0.5, R * 1.7, ['#ffffff', '#fdfaf3', '#efe7d8', '#d2c6b0', '#ab9b82']), 'rgba(160,142,116,0.5)', 0.24);
  lines(ctx, fuzz2, 'rgba(206,194,174,0.6)', 0.14);
  within(ctx, out, () => {
    for (const [x, y, r] of puffs) {
      glow(ctx, x + r * 0.4, y + r * 0.66, r * 0.95, r * 0.66, [150, 128, 98], 0.32);
      glow(ctx, x - r * 0.16, y - r * 0.2, r * 0.9, r * 0.8, [255, 255, 255], 0.95);
    }
    // せんい: みじかく ふぞろいに からむ。まんなかから 外へ そろえて のばすと 花びらの すじに 見え、玉の まわりを まわすと ポップコーンに 見えた
    const f1 = [], f2 = [];
    for (let i = 0; i < 24; i++) {
      const [x, y, r] = puffs[i % 7], t = q() * TAU, d = r * q() * 0.8, h = a + (q() - 0.5) * 2.2, g = r * (0.3 + q() * 0.4), k = (q() - 0.5) * 1.4;
      const o = [x + Math.cos(t) * d, y + Math.sin(t) * d], m = [o[0] + Math.cos(h) * g, o[1] + Math.sin(h) * g];
      (i % 3 ? f1 : f2).push([o, m, [m[0] + Math.cos(h + k) * g, m[1] + Math.sin(h + k) * g]]);
    }
    lines(ctx, f1, 'rgba(150,130,102,0.3)', 0.14, true);
    lines(ctx, f2, 'rgba(255,255,255,0.8)', 0.22, true);
  });
}

// はじけた 実。up = わたの もりあがる むき（からは その 反対へ ずれて 見える）、R = 大きさ、n = へやの 数、grow = からの 1まいごとの [長さ, はば] の わりあいと むきの ずれ
function cottonBoll(ctx, x, y, R, { n = 5, up = -PI / 2, rot = 0, seed = 1, lean = 0.3, side = false, grow = {} } = {}) {
  const q = seeded(seed * 19 + 2);
  const hx = x - Math.cos(up) * R * lean, hy = y - Math.sin(up) * R * lean; // からの まんなか
  // から: かわいた うすい 木の 板。うちがわは うすい 茶で くぼみ、ふちは あつくて こく、先が そりかえる（まんなかに すじを 引くと かれはに 見える）
  // side = よこから 見た 実: からの つけねが 1か所に あつまる ところと、えとの つなぎめが 見える
  const root = side ? [x - Math.cos(up) * R * 0.92, y - Math.sin(up) * R * 0.92] : [hx, hy];
  const seg = side
    ? [[-1.32, 1.5], [1.2, 1.62], [-0.62, 1.3], [0.56, 1.22]].map(([d, l]) => [up + d, l])
    : Array.from({ length: n }, (_, i) => { const a = rot + ((i + 0.5) / n) * TAU + (q() - 0.5) * 0.26; return [a, 1.66 - Math.cos(a - up) * 0.2]; });
  // から 1まいの 形（らんすうは ここで ぜんぶ つかう。描く じゅんを かえても 形は かわらない）
  const valves = seg.map(([a0, l0], i) => {
    const [ml, mw, turn = 0] = grow[i] ?? [1, 1];
    const a = a0 + turn;
    const L = R * l0 * (0.93 + q() * 0.14) * ml, w = R * (0.46 + q() * 0.14) * mw;
    const sway = (q() < 0.5 ? -1 : 1) * w * (0.34 + q() * 0.3);
    const bend = side && i > 1 ? Math.sign(a - up) * Math.abs(sway) : sway; // わたを だく 2まいは 先が 左右 そとへ そる
    const at = (u, v) => [L * u, v * w + bend * (u ** 3 + 1.1 * Math.max(0, u - 0.76) * 4 * u)]; // 先だけ きゅうに そる
    const row = (us, k, d) => us.map(([u, v]) => at(u, v * k + d));
    const outer = place([...row(HUSK_EDGE, -1, 0), [...at(1, 0.06), 1], ...row(HUSK_EDGE, 1, 0).reverse()], ...root, a);
    const [e0, e1] = [outer[2], outer[8]];
    const flip = e0[0] + e0[1] > e1[0] + e1[1];
    return { a, at, row, outer, flip, g: flip ? [...e1, ...e0] : [...e0, ...e1] };
  });
  const [open, clasp] = side ? [valves.slice(0, 2), valves.slice(2)] : [valves, []];
  for (const { a, at, row, outer, flip, g } of open) {
    shape(ctx, outer, lgrad(ctx, ...g, [0.36, 0.6, 0.78].map((k) => rgb(ramp(HUSK_TONE, k)))), '#4a2e1a', 0.42);
    // くぼんだ うちがわ: 光の がわ（左上）の ふちの すぐ 内が かげに なり、はんたいが あかるい
    const thick = flip ? 0.05 : -0.05;
    const inner = place([...row(HUSK_EDGE, -0.74, thick), at(0.93, 0.03), ...row(HUSK_EDGE, 0.74, thick).reverse()], ...root, a);
    shape(ctx, inner, lgrad(ctx, ...g, [[124, 82, 48], [170, 120, 74], [214, 172, 120], [226, 190, 142]].map((c) => rgb(c))), 'rgba(84,52,28,0.55)', 0.24);
    lines(ctx, [-0.26, -0.08, 0.12, 0.3].map((v, k) => place([at(0.3, v), at(0.55, v * 1.05), at(0.72 + (k % 2) * 0.08, v * 0.7)], ...root, a)), 'rgba(110,70,38,0.32)', 0.2, true);
    // そりかえった 先は うらがわ（こい 茶）が 見える
    shape(ctx, place([at(0.8, -0.24), at(0.9, 0.02), at(0.84, 0.24), [...at(1, 0.06), 1]], ...root, a), 'rgba(92,56,32,0.8)');
    const lit = place(row(HUSK_EDGE.slice(1), flip ? 1 : -1, 0), ...root, a);
    lines(ctx, [lit.map(([u, v]) => [u + 0.3, v + 0.3])], 'rgba(236,204,158,0.6)', 0.3, true);
  }
  shape(ctx, ell(lerp(hx, x, 0.7), lerp(hy, y, 0.7), R * 0.6, R * 0.6, 14), '#7d6448');
  // ふさ: むこう（上）から 手前へ
  const locks = Array.from({ length: n }, (_, i) => rot + (i / n) * TAU + (q() - 0.5) * 0.3).sort((a, b) => Math.sin(a) - Math.sin(b));
  locks.forEach((a, i) => {
    // 上（up）の ふさほど 大きく もりあがる。大きさは ふぞろいに（そろえると 5まいの 花びらに 見える）
    const big = 1 + 0.2 * Math.cos(a - up) + (q() - 0.5) * 0.24;
    const l = R * 1.16 * big, w = R * (n === 4 ? 1.24 : 1.1) * big;
    cottonLock(ctx, x - Math.cos(a) * R * 0.1, y - Math.sin(a) * R * 0.1, a, l, w, seed * 7 + i);
  });
  if (side) {
    // えとの つなぎめ（小さい だい）→ 手前の 2まいの から。わたの 下を 前から だくので、わたが からの 中から もりあがって 見える
    // （からを ぜんぶ わたの うしろに 置くと、わたが からの よこに はりついて 見えた）
    const [dx, dy] = [Math.cos(up), Math.sin(up)];
    shape(ctx, ell(root[0] - dx * 0.4, root[1] - dy * 0.4, R * 0.14, R * 0.15, 14, up), lgrad(ctx, root[0] - 1.4, root[1] - 1.4, root[0] + 1.6, root[1] + 1.6, ['#b98a58', '#8a5c38', '#5c3a22']), '#4a2e1a', 0.4);
    // からが わたに おとす かげ: うすい そうを すこしずつ ずらして かさねる（こい そうを 3まいだと、だんだんの おびに 見えた）
    for (let k = 2.6; k > 0.3; k -= 0.4) polys(ctx, clasp.map(({ outer }) => outer.map(([u, v]) => [u + dx * k, v + dy * k])), 'rgba(116,78,48,0.085)');
    for (const { a, at, row, outer, flip, g } of clasp) { // そとがわ（まるく ふくらむ。たてに ほそい すじ）
      shape(ctx, outer, lgrad(ctx, ...g, [0, 0.16, 0.36, 0.62].map((k) => rgb(ramp(HUSK_TONE, k)))), '#4a2e1a', 0.42);
      lines(ctx, [-0.3, -0.12, 0.08, 0.26].map((v, k) => place([at(0.1, v * 0.7), at(0.45, v * 1.2), at(0.78 + (k % 2) * 0.06, v * 0.6)], ...root, a)), 'rgba(84,50,26,0.4)', 0.22, true);
      const lit = place(row(HUSK_EDGE.slice(1), flip ? 0.86 : -0.86, 0), ...root, a);
      lines(ctx, [lit], 'rgba(238,208,164,0.6)', 0.34, true);
    }
  }
  // まんなか: ふさが あつまる ところの かげ
  glow(ctx, x + 0.3, y + 0.5, R * 0.3, R * 0.2, [104, 80, 56], 0.24);
}

// まだ とじた みどりの 実: まるい たまごの 形で、先だけ ちょこんと とがる。えは まうえの 下から 入り、ふちが さけた つつみが 下の 3ぶんの 1だけを だく。
// つつみで おおうと アザミの つぼみに 見えるので、まるい 実の はだを 大きく 見せる
function greenBoll(ctx, x, y, R, ang) {
  const P = (pts) => place(pts, x, y, ang);
  const root = P([[-R * 1.04, 0]])[0];
  const bract = (a, L, W, tone, seed, k = 5) => { // k = さけた ゆびの 数（はばの ある さんかく）
    const q = seeded(seed * 41);
    const pts = [[0, -0.08], [0.2, -0.5]];
    for (let i = 0; i < k; i++) {
      const f = (i / (k - 1)) * 2 - 1, d = (0.92 + q() * 0.16) * (1 - 0.12 * f * f);
      if (i) { const g = f - 1 / (k - 1); pts.push([Math.cos(g * 0.9) * 0.6, Math.sin(g * 0.9) * 0.68]); }
      pts.push([Math.cos(f * 0.92) * d, Math.sin(f * 0.92) * d * 1.05, 1]);
    }
    pts.push([0.2, 0.5], [0, 0.08]);
    const w = place(pts.map((p) => (p[2] ? [p[0] * L, p[1] * W, 1] : [p[0] * L, p[1] * W])), root[0], root[1], ang + a);
    const [e0, e1] = [w[1], w[w.length - 2]];
    shape(ctx, w, lgrad(ctx, e0[0], e0[1], e1[0], e1[1], tone), '#33592c', 0.36);
    lines(ctx, Array.from({ length: k }, (_, i) => { const f = ((i / (k - 1)) * 2 - 1) * 0.92; return place([[L * 0.1, f * W * 0.14], [Math.cos(f) * L * 0.5, Math.sin(f) * W * 0.55], [Math.cos(f) * L * 0.84, Math.sin(f) * W * 0.88]], root[0], root[1], ang + a); }), 'rgba(214,232,168,0.5)', 0.26, true);
  };
  bract(-0.95, R * 1.2, R * 0.8, ['#8db65e', '#66964a', '#4a7836'], 3);
  bract(0.95, R * 1.2, R * 0.8, ['#6d9a4a', '#4d7e3a', '#3c682f'], 4);
  const body = P(Array.from({ length: 36 }, (_, i) => {
    const t = (i / 36) * TAU, d = t > PI ? t - TAU : t, u = Math.cos(t);
    return [u * R * 1.04 + Math.exp(-((d / 0.17) ** 2)) * R * 0.2, Math.sin(t) * R * 0.95 * (1 - 0.07 * u)];
  }));
  shape(ctx, body, rgrad(ctx, x - R * 0.42, y - R * 0.46, R * 1.75, ['#e4f1b6', '#bcdb86', '#86b75c', '#588b43', '#3f7034']), '#33592c', 0.45);
  within(ctx, body, () => {
    const seam = [-0.66, 0.02, 0.62].map((v) => P([-0.98, -0.5, 0, 0.5, 0.86, 1.1].map((u) => [u * R, v * R * Math.sqrt(Math.max(0, 1 - (u / 1.1) ** 2))])));
    lines(ctx, seam, 'rgba(56,100,44,0.38)', 0.6, true);
    lines(ctx, seam.map((l) => l.map(([u, v]) => [u + 0.6, v + 0.3])), 'rgba(232,246,190,0.4)', 0.4, true);
    glow(ctx, x - R * 0.38, y - R * 0.42, R * 0.42, R * 0.32, [255, 255, 238], 0.6);
    glow(ctx, x + R * 0.5, y + R * 0.62, R * 0.4, R * 0.3, [190, 220, 130], 0.3);
  });
  // 手前の 2まいは 実の 下の ほうだけ（左右に ひとしく）
  bract(0.42, R * 0.74, R * 0.6, ['#86b25a', '#66964a', '#477a38'], 5, 3);
  bract(-0.4, R * 0.76, R * 0.62, ['#a8cd72', '#7fae58', '#5a8c48'], 6, 3);
}

const BARK = [[196, 172, 118], [150, 116, 76], [98, 66, 46]];

const cottonPlant = {
  group: 'cropMallow', level: 2, similar: ['okra', 'hibiscus'],
  box: [-66, -84, 72, 64],
  draw(ctx) {
    const G = 60;
    soilShadow(ctx, -20, 22, G + 1, 2.8);
    const twig = (pts, w0, w1, green = 0) => pipe(ctx, pts, [w0, w1], BARK.map((c, i) => mix(c, [[190, 210, 130], [134, 164, 88], [84, 118, 60]][i], green)), '#5c4028', { n: 18, edgeW: 0.32 });
    // え → 枝 → みきの じゅんに 描いて、つけねを つぎの ものの 中に かくす
    twig([[0, 2], [8, -1], [13, 0]], 0.8, 0.6, 0.9);
    twig([[0, -26], [-8, -33], [-15, -36]], 0.8, 0.6, 0.9);
    twig([[0, 34], [-12, 31], [-26, 29]], 1, 0.7, 0.8);
    twig([[0, 40], [10, 37], [18, 37]], 1, 0.7, 0.8);
    twig([[0, 12], [-12, 9.5], [-24, 6.4], [-32, 2.5]], 1.3, 1, 0.3);
    twig([[0, -8], [12, -12], [26, -20], [32, -25]], 1.3, 1, 0.3);
    twig([[0, 25], [14, 26], [30, 28.6], [42, 27.4], [46.8, 20]], 1.2, 0.95, 0.5); // 実の まうえの 下から 入る
    // おくの は（わたの うしろに 来て、白い わたを うきたたせる）
    cottonLeaf(ctx, -14, -35.5, -2.75, 21, { seed: 6, dim: 0.14, squash: 0.8 });
    shape(ctx, ell(0.6, G + 0.6, 3.5, 1.2, 16), '#7a5636', '#5c4028', 0.5); // ねもとは まるく（まっすぐ 切ると 棒に 見える）
    pipe(ctx, [[0.5, G + 0.8], [-1, 40], [1.2, 16], [-0.6, -10], [0.6, -32], [-1, -48]], (t) => lerp(2.3, 1.15, t) + 1.15 * Math.exp(-t * 26), BARK, '#5c4028', { n: 30, edgeW: 0.32 });
    cottonLeaf(ctx, 12, -1, 0.3, 14.5, { seed: 8, dim: 0.1, squash: 0.8 });
    cottonLeaf(ctx, -25, 29, 2.5, 33, { n: 5, seed: 1 });
    cottonLeaf(ctx, 17, 37, 0.42, 31, { seed: 2 });
    greenBoll(ctx, 50.4, 10.6, 10.4, -1.2);
    cottonBoll(ctx, -4, -56.6, 15.2, { n: 5, up: -PI / 2, rot: -1.45, seed: 1, lean: 0.34, grow: { 0: [0.76, 1], 1: [0.86, 1] } });
    cottonBoll(ctx, -41.4, -9.5, 14.6, { n: 4, up: -2.2, rot: -0.7, seed: 2, side: true, grow: { 2: [1, 0.86], 3: [1, 0.86] } });
    cottonBoll(ctx, 40, -33, 15.2, { n: 5, up: -1.2, rot: -0.75, seed: 3, lean: 0.3, grow: { 0: [1.24, 1.12], 3: [1.16, 1.06, -0.42] } });
  },
};

// ---------- トウガラシ ----------
// ひくくて よこに ひろい かぶ（くきが なんども ふたまたに わかれる）の 上に、ほそい つめの ような 実が 1本ずつ 上を むいて 立つ（タカノツメ）。
// ほのお・花たばに 見えない ため: 実の つけねを 1か所に あつめず、1本ずつ はなし、むき・長さ・まがりを かえる。
// ニンジン・ゆびに 見えない ため: まんなかから 先へ なめらかに ほそく し、先を とがらせ、下に 小さな へたと えを はっきり つける

const CHILI = {
  red: { tone: [[250, 128, 92], [222, 40, 32], [150, 12, 22]], edge: '#7c0c14', back: 'rgba(255,140,104,0.5)' },
  green: { tone: [[206, 236, 134], [112, 172, 62], [54, 112, 42]], edge: '#2c5a24', back: 'rgba(206,238,150,0.5)' },
};
// 実 1本。(x, y) = へたの ところ、ang = 上（-90ど）からの かたむき（度）、l = 長さ、bend = まがり、
// shine = つや [どちらより（-1〜1）, はじまり, おわり, こさ]（1本ずつ かえる。ない 実も ある）
function chiliFruit(ctx, x, y, ang, l, w, bend, kind = 'red', shine = [0.5, 0.12, 0.6, 0.75]) {
  const C = CHILI[kind];
  const a = ((ang - 90) * PI) / 180;
  const P = (pts) => place(pts, x, y, a);
  // つけねは へたの 中に おさまる 細さから ふくらむ（ふといままだと へたの 下から 赤い かどが とび出す）
  const prof = (t) => (w / 2) * (t < 0.16 ? 0.5 + 0.5 * Math.sin((t / 0.16) * PI * 0.5) : 1 - ((t - 0.16) / 0.84) ** 1.6) + 0.1;
  const B = band(P([[-0.4, 0], [l * 0.35, bend * 0.02], [l * 0.7, bend * 0.3], [l * 0.88, bend * 0.64], [l, bend]]), prof, 24); // 先の ほうで つめの ように まがる
  const m = B.N[11], s = m[0] + m[1] * 0.5 < 0 ? 1 : -1; // 光の あたる ふち
  const strip = (v0, v1, t0, t1) => {
    const u = [], d = [];
    for (let i = 0; i <= 16; i++) { const t = lerp(t0, t1, i / 16), k = Math.sin((i / 16) * PI) ** 0.5; const c = (v0 + v1) / 2; u.push(B.at(t, (c + (v0 - c) * k) * s)); d.push(B.at(t, (c + (v1 - c) * k) * s)); }
    return [...u, ...d.reverse()];
  };
  const [e0, e1] = [B.at(0.3, s), B.at(0.3, -s)];
  shape(ctx, B.out, lgrad(ctx, e0[0], e0[1], e1[0], e1[1], [rgb(mix(C.tone[0], C.tone[1], 0.35)), rgb(C.tone[1]), rgb(mix(C.tone[1], C.tone[2], 0.55)), rgb(C.tone[2])]), C.edge, 0.42);
  polys(ctx, [strip(-0.7, -0.93, 0.1, 0.72)], C.back); // 右の ふちの てりかえし
  polys(ctx, [strip(0.82, 0.24, 0.08, 0.86)], rgb(C.tone[0], 0.4));
  const [v, t0, t1, k] = shine;
  if (k) polys(ctx, [strip(v + 0.12, v - 0.1, t0, t1)], `rgba(255,255,255,${k})`);
  // へた: 実の 下を つつむ 小さな おわん（実より すこし 広い）。ふちは なみうつ
  const cup = P([[-2.8, -0.75], [-1.6, -w * 0.3], [0.2, -w * 0.49], [1.6, -w * 0.52], [1.1, -w * 0.26], [1.9, -w * 0.04], [1.2, w * 0.22], [1.5, w * 0.52], [0.2, w * 0.49], [-1.6, w * 0.3], [-2.8, 0.75]]);
  shape(ctx, cup, lgrad(ctx, cup[2][0], cup[2][1], cup[8][0], cup[8][1], ['#bcdc88', '#86b65a', '#659a48', '#44733a']), '#2f5a26', 0.32);
}

// くきの ぜんぶを いちどに 描く: ふちの 線を ぜんぶ → ぬりを ぜんぶ → かげ → 光。わかれめに 線や つぎめが 出ず、1本の くきから わかれて 見える。
// list = [点, 半分の 太さ（t → 数）]、col(k, a) = 上下の グラデーション（k = 0 光、1 ふつう、2 かげ）
function stemTree(ctx, list, col, edge) {
  const G = list.map(([pts, half, n = 16]) => {
    const B = band(pts, half, n), m = B.N[n >> 1], s = m[0] + m[1] * 0.6 < 0 ? 1 : -1;
    // かげと 光の すじは、つけねで 0から ひろがる（とちゅうから 出た はしが 見えない）
    const strip = (v0, v1) => {
      const u = [], d = [], c = (v0 + v1) / 2;
      for (let i = 0; i <= n; i++) { const t = i / n, k = clamp((t - 0.06) * 5); u.push(B.at(t, (c + (v0 - c) * k) * s)); d.push(B.at(t, (c + (v1 - c) * k) * s)); }
      return [...u, ...d.reverse()];
    };
    return { B, strip };
  });
  lines(ctx, G.flatMap(({ B }) => [B.L, B.R]), edge, 0.66);
  polys(ctx, G.map(({ B }) => B.out), col(1, 1));
  polys(ctx, G.map(({ strip }) => strip(-0.1, -0.98)), col(2, 0.5));
  polys(ctx, G.map(({ strip }) => strip(-0.5, -0.92)), col(2, 0.5));
  polys(ctx, G.map(({ strip }) => strip(0.88, 0.2)), col(0, 0.6));
}

// 1まいの は（たまご形で 先が とがる。ふちは なめらか）。pts = つけね → 先の まんなかの 線、up・down = 左右の はばの わりあい（せまい ほうが むこうへ かたむく）、
// under = うすい 色の うらがわが 見える は。つけねは くさびの ように 細く なって えに つづく
const CHILI_LEAF = [[164, 202, 104], [114, 166, 76], [76, 132, 58], [48, 98, 46]];
// うらがわは おもてより すこし うすい だけ（白っぽく すると、すきとおった は・いんさつの かすれに 見えた）。2まいだけ、どちらも えだの うしろに
const CHILI_UNDER = [[176, 206, 122], [138, 178, 92], [100, 146, 70], [66, 108, 50]];
function plainLeaf(ctx, pts, w, { up = 1, down = 1, seed = 1, dim = 0, ribs = 4, under = false } = {}) {
  const q = seeded(seed * 37 + 5);
  const ph = q() * 6;
  const B = band(pts, (t) => Math.max(0.42 * (1 - t), (w / 2) * Math.sin(PI * clamp(t) ** 0.78) * (0.55 + 0.45 * clamp(t * 4.5))), 24);
  const S = (t, v) => B.at(t, v * lerp(1, v > 0 ? up : down, clamp(t * 6)) * (1 + 0.05 * Math.sin(t * 9 + ph) * Math.abs(v)));
  const ts = Array.from({ length: 17 }, (_, i) => i / 16);
  const L = ts.map((t) => S(t, 1)), R = ts.map((t) => S(t, -1)), M = ts.map((t) => S(t, 0));
  const lit = L[7][0] + L[7][1] * 1.2 < R[7][0] + R[7][1] * 1.2 ? 1 : -1;
  const tone = (under ? CHILI_UNDER : CHILI_LEAF).map((c) => mix(c, [30, 60, 40], dim));
  // りんかくの 線は つけねの はしを とじない（えと つながって 見える）
  polys(ctx, [[...L, ...R.slice().reverse()]], rgb(tone[1]));
  lines(ctx, [[...L, ...R.slice().reverse()]], '#2f5a26', 0.62);
  for (const sg of [1, -1]) {
    const side = sg > 0 ? L : R, on = sg === lit;
    const [a, b] = [M[7], side[7]];
    polys(ctx, [[...M, ...side.slice().reverse()]], lgrad(ctx, a[0], a[1], b[0], b[1], (on ? [0.5, 0.22, 0.34] : [0.8, 0.6, 0.52]).map((k) => rgb(ramp(tone, k)))));
    const veins = [];
    let prev = null;
    for (let i = 0; i < ribs; i++) {
      const t0 = 0.13 + (i + (sg > 0 ? 0.3 : 0) + q() * 0.25) / ribs * 0.72;
      const v = [0, 0.35, 0.7, 0.94].map((f) => S(Math.min(0.98, t0 + (0.1 * f + 0.09 * f * f)), sg * f));
      if (prev) { // 脈の あいだの ふくらみ
        const [p, n] = [prev[2], v[2]];
        const [g0, g1] = p[0] + p[1] < n[0] + n[1] ? [p, n] : [n, p];
        polys(ctx, [[...prev, ...v.slice().reverse()]], lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['rgba(236,250,190,0)', `rgba(236,250,190,${on ? 0.2 : 0.1})`, 'rgba(24,56,28,0.13)']));
      }
      veins.push(taper(v, 0.36, 0.08, 5));
      prev = v;
    }
    polys(ctx, veins, under ? 'rgba(206,226,158,0.4)' : on ? 'rgba(222,240,176,0.42)' : 'rgba(196,224,150,0.34)');
  }
  // まんなかの 脈: つけねでは えと 同じ 色に とけこみ、とちゅうから うすく 見える（はしまで あかるいと つのに 見える）
  const mid = band(ts.slice(1).map((t) => S(t * 0.97, 0)), (t) => 0.2 + 0.18 * Math.sin(clamp(t * 1.6) * PI) - 0.15 * t, 12).out;
  const [m0, m1] = [M[0], M[16]];
  // うらがわの 脈は もりあがる（下に かげ）
  if (under) polys(ctx, [band(ts.slice(3).map((t) => S(t * 0.97, 0)), (t) => 0.55 - 0.4 * t, 12).out.map(([x, y]) => [x + 0.3, y + 0.35])], 'rgba(44,84,36,0.45)');
  polys(ctx, [mid], lgrad(ctx, m0[0], m0[1], m1[0], m1[1], [0, 0.2, 0.7, 0.75, 0.6].map((k) => rgb([208, 230, 160], k))));
}

// 下を むいて さく 小さな 花。上に みどりの がく、先の とがった 5まいの 花びらが かさの ように 下へ ひらき、
// その 中から 青みの ある 灰色の ほそい おしべが たれる。open = まるい 口の 見え方（小さい ほど まよこから 見る）、turn = かたむき
function chiliFlower(ctx, x, y, r, turn, seed, open = 0.4) {
  const q = seeded(seed * 29);
  const P = (pts) => place(pts, x, y, turn); // (0,0) = がくの ところ
  const petal = (a) => {
    const l = r * (0.95 + q() * 0.14), [c, z] = [Math.cos(a), Math.sin(a)];
    const at = (d, e) => [c * d * l - z * e * r, (0.62 * d ** 1.25 - 0.1 * d ** 3) * r + (z * d * l + c * e * r) * open];
    const e = 0.36;
    return { z, pts: P([at(0.1, -0.14), at(0.42, -e), at(0.76, -e * 0.66), [...at(1.06, 0), 1], at(0.76, e * 0.66), at(0.42, e), at(0.1, 0.14)]), mid: P([at(0.25, 0), at(0.6, 0), at(0.95, 0)]) };
  };
  const list = [0.98, 2.2, 3.36, 4.75, 6.1].map((a) => petal(a + (q() - 0.5) * 0.16)).sort((a, b) => a.z - b.z);
  const draw = (p) => {
    const near = p.z > 0.2; // 手前の 花びらは そとがわ（すこし かげ）、むこうは うちがわ
    const [a, b] = [p.mid[0], p.mid[2]];
    shape(ctx, p.pts, lgrad(ctx, a[0], a[1], b[0], b[1], near ? ['#dfe8c4', '#f7f8f0', '#ffffff'] : ['#d3dbc2', '#eef0e8', '#fbfbf8']), '#7f8a70', 0.36);
    lines(ctx, [p.mid], 'rgba(140,152,124,0.45)', 0.22);
  };
  list.filter((p) => p.z <= 0.2).forEach(draw);
  // めしべと おしべ（まんなかに あつまって 下へ たれる）
  shape(ctx, P([[-0.22, r * 0.5], [0.22, r * 0.5], [0.2, r * 1.12], [-0.2, r * 1.12]]), '#dfe8b4', 'rgba(110,130,80,0.8)', 0.16);
  for (const [u, k] of [[-0.19, 0], [0.2, 0.02], [-0.1, 0.09], [0.11, 0.1], [0, 0.13]]) {
    const p = P(ell(u * r, r * (0.68 + k), r * 0.075, r * 0.2, 10, -u * 0.9));
    shape(ctx, p, '#8390aa', '#4f5a74', 0.2);
  }
  list.filter((p) => p.z > 0.2).forEach(draw);
  shape(ctx, P([[-r * 0.09, -r * 0.16], [r * 0.09, -r * 0.16], [r * 0.2, r * 0.08], [r * 0.16, r * 0.2], [0, r * 0.17], [-r * 0.16, r * 0.2], [-r * 0.2, r * 0.08]]), '#86b45a', '#3c6a30', 0.28);
}

const CHILI_STEM = [[196, 220, 138], [126, 170, 82], [78, 120, 56]];
// えだ: 1本の くきが 右と 左で ちがう 高さで ふたまたに わかれ、先で また わかれる。
// ねもとから 実まで ながい えだを おうぎに ならべると ろうそく立て（しょく台）に 見えた
const CHILI_BRANCH = [
  [[0, 47], [-3.4, 36], [-14, 25.6], [-22, 14], [-35, 8], [-49, 2]], [[0.2, 50], [0.8, 38], [2.6, 25], [6.4, 12], [5.4, 1]],
  [[-9.6, 30], [-13, 20], [-18.6, 8], [-17, -4]], [[0.8, 46], [6, 37], [18, 29], [27, 17], [40, 12], [52, 3]], [[16.4, 30.2], [19.6, 20], [25, 9], [23.4, -3]],
];
// 実: [x, y（へた）, かたむき, 長さ, まがり, 色, はば, つや, え（えだの 中から へたまで。みじかい）]。
// わかれめに 1〜2本ずつ。高さ・むき・長さは ふぞろいに
const CHILIES = [
  [-60, -5.6, -44, 24, -4.4, 'green', 5.2, [0.42, 0.14, 0.5, 0.5], [[-47, 3], [-53, -0.6]]],
  [-49.4, -15, -17, 32, 5.4, 'red', 6.2, [0.5, 0.1, 0.62, 0.72], [[-41, 5.6], [-46, -3]]],
  [-35, -5.4, -11, 25, -5, 'red', 5.4, [0.4, 0.3, 0.55, 0.5], [[-28, 11], [-33, 4]]],
  [-25.6, -21.6, -9, 34, 5, 'red', 6.2, [0.55, 0.16, 0.44, 0.7], [[-17.6, 0], [-22.4, -8]]],
  [-14, -15.4, 6, 23, -4.2, 'green', 5, [0, 0, 0, 0], [[-17, -2], [-15.6, -7]]],
  [-1.6, -20, -3, 34, -5.4, 'red', 6.4, [0.48, 0.08, 0.7, 0.7], [[5.4, 6], [1.6, -5]]],
  [10.4, -7.4, 12, 23, -3.4, 'red', 5.6, [0, 0, 0, 0], [[5.4, 4], [7.4, -2]]],
  [20, -24.6, -2, 26, -4.8, 'red', 5.8, [0.5, 0.2, 0.5, 0.6], [[23.6, 0], [21.6, -11]]],
  [31, -12.6, 15, 25, -4.4, 'green', 5.4, [0.46, 0.1, 0.4, 0.55], [[23.6, 2], [28, -5]]],
  [43.4, -13, 15, 35, 5.6, 'red', 6.4, [0.5, 0.34, 0.72, 0.62], [[38, 13], [41.6, 0]]],
  [53, -6.6, 30, 24, -4.4, 'red', 5.2, [0.44, 0.12, 0.36, 0.55], [[46, 8], [50, 1]]],
  [59.6, -4, 52, 24.4, 4.8, 'red', 5.8, [0.5, 0.14, 0.6, 0.66], [[50, 4.6], [54.6, 0]]],
];
// は: [えの つけね（えだの 中）, はの つけね, とちゅう, 先, はば, 左右の わりあい, うらがわか]。左右を そっくりに しない。
// まんなかの 線は きゅうに まげない（はばの ある は では、内がわの ふちが 重なって 虫くいの ような かけに なる）。えだの わかれめを は で つつむ（はだかの えだだけが ならばない ように）
const CHILI_LEAVES_BACK = [
  [[-33, 9], [-38, 0], [-41.6, -6], [-42, -17], 8, 1, 0.75], [[2.6, 26], [-4.4, 17], [-8.6, 7], [-7.6, -7], 12.6, 0.8, 1],
  [[23, 12], [27.6, 4], [35, -2], [38, -12], 9, 1, 0.8], [[5, 14], [10, 8.6], [14.6, 1], [15.6, -10], 8.6, 0.8, 1],
  [[-41, 6], [-47, 9.4], [-57, 11], [-69, 19], 12, 0.75, 1, true], [[45, 9], [51, 8.6], [61, 8.6], [73, 15.6], 12.6, 1, 0.75],
  [[21, 26], [26, 25.4], [36, 25], [46, 32], 12.4, 1, 0.8, true],
];
const CHILI_LEAVES = [
  [[3.4, 21.6], [5.2, 21.8], [7.8, 26.6], [9, 34.8], 8.6, 0.8, 1], [[-6.6, 32], [-8.2, 32.4], [-9.7, 36.4], [-9.4, 43.6], 7.6, 1, 0.8],
  [[-30, 10], [-35, 13.6], [-44, 19.6], [-53, 33], 15, 1, 0.86], [[33, 14], [40, 15.6], [50, 20.4], [58, 33.6], 15.6, 0.8, 1],
  [[-12, 26], [-17, 27.4], [-23, 34], [-25, 47], 13, 0.7, 1], [[12, 33], [16, 35.4], [21.6, 41], [22, 53], 12.4, 1, 0.84],
  [[-19, 10], [-22, 8.6], [-27.6, 11], [-33.6, 21], 11, 0.8, 1], [[-17, 9], [-13, 7.4], [-7, 11.2], [-1.8, 20.6], 11.6, 1, 0.9],
  [[24.4, 10], [21.6, 9], [16.6, 13], [11.8, 22.6], 11.6, 0.9, 1], [[30, 15.6], [31.6, 17], [34.4, 21.4], [36, 29.4], 8.6, 0.7, 1],
];

const chiliPepper = {
  group: 'nightshade', level: 2, similar: ['bellPepper', 'okra'],
  box: [-80, -58, 80, 62],
  draw(ctx) {
    const G = 58;
    soilShadow(ctx, -26, 28, G + 1, 2.8);
    // ねもとは 木の ような 茶色、上へ いくほど みどり（つぎめを 作らず 1つの グラデーションで）
    const WOOD = [[206, 184, 136], [158, 130, 86], [106, 80, 52]];
    const col = (k, a) => lgrad(ctx, 0, G, 0, 18, [1, 0.75, 0.35, 0.1, 0].map((v) => rgb(mix(CHILI_STEM[k], WOOD[k], v), a)));
    const bud = (t) => 0.15 + 0.85 * clamp(t * 7); // えだの つけねは 細く はじめて 太い えだの 中に かくす（はしの かどが はみ出さない）
    const stalkOf = ([p0, p1, p2]) => [[p0, [lerp(p0[0], p1[0], 0.5) + (p1[1] - p0[1]) * 0.08, lerp(p0[1], p1[1], 0.5) - 0.5], p1, [lerp(p1[0], p2[0], 0.2), lerp(p1[1], p2[1], 0.2)]], (t) => (0.62 - 0.12 * t) * bud(t), 10];
    const backs = CHILI_LEAVES_BACK, fronts = CHILI_LEAVES;
    // 花の え（えだの 下がわから 出て、先で うつむく）
    const FLOWERS = [[[-31, 11], [-38, 22], [-40.6, 33], [-39.6, 40], 9.2, 0.12, 0.42], [[37, 13], [44.4, 23], [46, 34], [44, 41], 9.4, 0.2, 0.36], [[-6, 31], [-9, 36], [-11.6, 42], [-11.4, 46], 8, 0.3, 0.16]];
    shape(ctx, ell(0.4, G + 0.4, 3.3, 1.1, 14), '#8a7048', '#5e5430', 0.5);
    const tree = [
      [[[0.4, G + 0.8], [-0.3, 52], [0.1, 45], [0.6, 37]], (t) => (2.3 - 0.4 * t + 0.8 * Math.exp(-t * 10)) * (0.3 + 0.7 * clamp((1 - t) * 2.6)), 20],
      ...CHILI_BRANCH.map((p, i) => [p, (t) => lerp([1.75, 1.6, 1.15, 1.75, 1.15][i], 0.72, t) * bud(t * 1.6) * (0.2 + 0.8 * clamp((1 - t) * 14)), 24]),
      // 実の え: えだの 中から はじまり、へたの 下で すこし 太る
      ...CHILIES.map(([x, y, ang, , , , , , pts]) => {
        const a = ((ang + 90) * PI) / 180;
        return [[...pts, [x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4], [x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8]], (t) => (0.72 + 0.2 * clamp((t - 0.7) * 4)) * bud(t * 1.4), 12];
      }),
      ...FLOWERS.map(([a, b, c, d]) => [[a, b, c, d], (t) => (0.62 - 0.16 * t) * bud(t), 14]),
      ...fronts.map(stalkOf),
    ];
    // おくの はは くきの うしろ（えの つけねも くきの うしろに かくれる）
    stemTree(ctx, backs.map(stalkOf), col, '#466a32');
    backs.forEach(([, p1, p2, p3, w, up, down, under], i) => plainLeaf(ctx, [p1, p2, p3], w, { up, down, under, seed: i + 20, dim: under ? 0.05 : 0.16 }));
    stemTree(ctx, tree, col, '#466a32');
    fronts.forEach(([, p1, p2, p3, w, up, down, under], i) => plainLeaf(ctx, [p1, p2, p3], w, { up, down, under, seed: i + 1, dim: i % 3 === 2 ? 0.08 : 0 }));
    // むこうの 実から
    CHILIES.slice().sort((a, b) => a[1] - b[1]).forEach(([x, y, ang, l, bend, kind, w, shine]) => chiliFruit(ctx, x, y, ang, l, w, bend, kind, shine));
    FLOWERS.forEach(([, , , [x, y], r, turn, open], i) => chiliFlower(ctx, x, y, r, turn, i + 1, open));
  },
};

// ---------- ドラゴンフルーツ ----------
// 3つの ひらたい つばさ（かど）が ある ながい くきが、1つの かぶから 何本も のびる。その 先に、ひらひらの 立った こい ピンクの 実が じかに つく。
// キンシャチに 見えない ため: くきは ほそながく、とげは 小さい。パイナップルに 見えない ため: 実の 上に はの かんむりは なく、
// ひらひらは 1まいずつ はなれて 外へ そりかえる。キウイに 見えない ため: きった 面は 白く、たねは 面 ぜんたいに ちらばる（わに ならべない）。
// ほのおの おもちゃ・アーティチョークに 見えない ため: ひらひらの あいだに つるつるの ピンクの はだを 見せ、先だけ みどりに する

const CACTUS = [[190, 214, 128], [122, 168, 82], [72, 122, 62], [42, 84, 48]];
// くき 1本。pts = ねもと → 先、w = はば、ridge = てまえの かどが どこに 見えるか（-1〜1。t の かんすう）、tip = 先を まるく とじる、
// foot = ねもとを 細く まるく して、木の ような 茶色に する
function wingStem(ctx, pts, w, { ridge = () => 0.1, seed = 1, dim = 0, tip = true, pitch = 13, foot = false, joints = [], step = 4 } = {}) {
  const q = seeded(seed * 47 + 3);
  const c0 = resample(pts, 9);
  let len = 0;
  for (let i = 1; i < 9; i++) len += Math.hypot(c0[i][0] - c0[i - 1][0], c0[i][1] - c0[i - 1][1]);
  const k = Math.max(3, Math.round(len / pitch)); // とげの つく くぼみの 数
  const n = k * 6;
  const cap = (t) => (tip ? Math.sqrt(1 - clamp((t * len - len + w * 0.75) / (w * 0.75)) ** 2.4) * 0.97 + 0.03 : 1);
  const B = band(pts, (t) => (w / 2) * (0.86 + 0.14 * Math.sin(clamp(t * 4) * PI * 0.5)) * cap(t) * joints.reduce((v, j) => v * (1 - 0.34 * Math.exp(-((((t - j) * len) / 2.6) ** 2))), 1) * (foot ? (0.72 + 0.28 * Math.sin(clamp(t / 0.22) * PI * 0.5) + 0.2 * Math.exp(-t * 60)) * (0.5 + 0.5 * Math.sqrt(1 - (1 - clamp(t / 0.014)) ** 2)) : 1), n);
  // かどは なみうつ: くぼみ（とげの ところ）と くぼみの あいだが ふくらむ
  const ph = [0, 0.5, 0.25];
  // とげの ところは ちいさな 切れこみ、その あいだは ながく ゆるい 弓なり（つけねの がわで 広く、先へ ゆっくり せまい）。
  // ふかい まるみを 同じ 大きさで ならべると、イモムシの ふし・しっぽに 見えた
  const wave = (t, j) => { const f = (t * k + ph[j]) % 1; return 0.75 + 0.25 * Math.sin(f ** 0.72 * PI) ** 0.6; };
  const ts = Array.from({ length: n + 1 }, (_, i) => i / n);
  const L = ts.map((t) => B.at(t, wave(t, 0))), R = ts.map((t) => B.at(t, -wave(t, 1)));
  const M = ts.map((t) => B.at(t, ridge(t) + 0.16 * (wave(t, 2) - 0.9)));
  const tone = CACTUS.map((c) => mix(c, [30, 58, 36], dim));
  const out = [...L, ...R.slice().reverse()];
  shape(ctx, out, rgb(tone[1]), '#3a4a26', 0.9);
  // 面ごとに むきが ちがう: ほそい 帯を すこしずつ すすめ、その 場所の むきで あかるさを きめる（まがった くきでも 光は 左上から）。
  // ながい 帯に 切ると、まがりかどで 色の だんが 出て、紙を おった くき・つぎめの ある プラスチックに 見えた
  for (const [E, sg] of [[L, 1], [R, -1]]) for (let i = 0; i < n; i += step) { // step = 1つの 帯の 長さ（きゅうに まがる くきは みじかく）
    const m = Math.min(n, i + (step >> 1)), N = B.N[m];
    const face = clamp(0.5 + 0.5 * sg * (N[0] * -0.62 + N[1] * -0.78)); // 1 = 光の がわ
    const a = M[m], C = B.c[m], b = [C[0] + N[0] * sg * w * 0.45, C[1] + N[1] * sg * w * 0.45]; // 光の はばは くびれや なみうつ ふちに あわせず いつも 同じ（あわせると、くびれに よこの すじが 出る）
    const base = 0.72 - face * 0.52;
    // となりの 帯へ 1点 かさねる（さかいに 線を 引くと イモムシの ふしに 見えた）
    polys(ctx, [[...M.slice(i, i + step + 2), ...E.slice(i, i + step + 2).reverse()]], lgrad(ctx, a[0], a[1], b[0], b[1], [base - 0.02, base + 0.24, base + 0.16, base - 0.06, base - 0.14].map((v) => rgb(ramp(tone, v)))));
  }
  if (foot) { // ふるい くきの ねもとは 木の ように 茶色く かたく なる
    const m = Math.round(n * 0.3), a = B.c[0], b = B.c[m];
    polys(ctx, [[...L.slice(0, m + 1), ...R.slice(0, m + 1).reverse()]], lgrad(ctx, a[0], a[1], b[0], b[1], [0.92, 0.8, 0.5, 0.2, 0].map((k) => rgb([138, 106, 70], k))));
    lines(ctx, [-0.5, -0.15, 0.55].map((v) => [0.02, 0.06, 0.1, 0.15].map((t) => B.at(t, v + t))), 'rgba(84,60,36,0.45)', 0.35, true);
  }
  // かどの ふち: かたい うす茶の すじ
  lines(ctx, [L, R], 'rgba(146,122,70,0.95)', 0.55, false);
  lines(ctx, [M.map(([x, y]) => [x + 0.5, y + 0.4])], rgb(ramp(tone, 0.95), 0.5), 0.7);
  lines(ctx, [M], rgb(mix(tone[0], [236, 244, 190], 0.4)), 0.6);
  // とげの つく 小さな 灰色の 点と、みじかい とげ
  const pads = [], th = [];
  for (const [E, j, sg] of [[L, 0, 1], [R, 1, -1], [M, 2, 0]]) for (let i = 0; i <= k; i++) {
    const t = (i - ph[j]) / k;
    if (t < 0.02 || t > 0.97) continue;
    const m = Math.round(t * n), p = E[m], N = B.N[m];
    pads.push(ell(p[0], p[1], 0.75, 0.6, 8));
    const a0 = sg ? Math.atan2(N[1] * sg, N[0] * sg) : -PI / 2 - 0.5;
    for (let h = 0; h < 3; h++) { const a = a0 + (h - 1) * 0.6 + (q() - 0.5) * 0.3, l = 1.5 + q() * 0.8; th.push(taper([p, [p[0] + Math.cos(a) * l * 0.5, p[1] + Math.sin(a) * l * 0.5], [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]], 0.42, 0.1, 2)); }
  }
  polys(ctx, th, '#6a5230');
  polys(ctx, pads, '#d8ccb0', 'rgba(110,96,70,0.8)', 0.16);
  return out;
}

const PITAYA = { body: [[255, 150, 190], [236, 62, 134], [204, 26, 104], [142, 10, 74]], edge: '#8a0a48' };
// ひらひら 1まい（つつみの なごり）。at0 = つけね、dir = むき、L = 長さ、w = はんぶんの はば、bend = 先の そり、g = つけね → 先の 色。
// skin = からだの 上に 出る もの: つけねを すきとおらせて はだと とけあわせ、線も 先の ほうへ だんだん こくする
// （つけねに ふちや 色の だんが あると、紙の はたを はった ように 見える）
function flap(ctx, at0, dir, L, w, bend, g, edge, skin = false, hold = null) {
  const nx = -Math.sin(dir), ny = Math.cos(dir);
  const at = (d, e) => [at0[0] + Math.cos(dir) * d + nx * e, at0[1] + Math.sin(dir) * d + ny * e];
  const back = skin ? L * 0.42 : 2;
  const tip = [...at(L, bend * 1.5), 1];
  const side = [at(-back, -w * 1.02), at(-back * 0.3, -w * 1.04), at(L * 0.34, -w * 0.84 + bend * 0.1), at(L * 0.7, -w * 0.4 + bend * 0.55), tip, at(L * 0.7, w * 0.4 + bend * 0.55), at(L * 0.34, w * 0.84 + bend * 0.1), at(-back * 0.3, w * 1.04), at(-back, w * 1.02)];
  // つけねの かどが からだの 外へ 出る ときは、中へ 引きよせる（hold）
  if (hold) for (const i of [0, 1, 7, 8]) side[i] = hold(side[i]);
  const o = at(-back, 0);
  const fade = (list, k = 1) => lgrad(ctx, o[0], o[1], tip[0], tip[1], list.map((c, i) => rgb(c, k * (skin ? clamp((i / (list.length - 1) - 0.1) * 2.9) : 1))));
  const wide = Array.from({ length: 9 }, (_, i) => ramp(g, skin ? clamp((i / 8 - 0.28) / 0.72) : i / 8)); // すきとおる ところは はだの 色の まま
  shape(ctx, side.map((p, i) => (i === 0 || i === 8 ? [p[0], p[1], 1] : p)), fade(wide));
  const mid = [at(0, 0), at(L * 0.5, bend * 0.25), at(L * 0.94, bend * 1.3)];
  // 光と はんたいの 半分は すこし くらい（まんなかで うすく おれて いる）
  const lo = side[2][0] + side[2][1] * 1.2 > side[6][0] + side[6][1] * 1.2 ? [side[2], side[3]] : [side[6], side[5]];
  const D = Array(6).fill([96, 14, 56]);
  polys(ctx, [[mid[0], mid[1], tip, lo[1], lo[0]]], lgrad(ctx, o[0], o[1], tip[0], tip[1], [0, 0, 0.1, 0.18, 0.18, 0.12].map((k) => rgb(D[0], k))));
  lines(ctx, [side], lgrad(ctx, o[0], o[1], tip[0], tip[1], (skin ? [0, 0, 0.05, 0.4, 0.85, 1] : [1, 1, 1, 1, 1, 1]).map((k) => rgb(edge, 0.8 * k))), 0.36, true);
  lines(ctx, [mid], lgrad(ctx, o[0], o[1], tip[0], tip[1], [0, 0, 0.1, 0.4, 0.45, 0.4].map((k) => rgb([255, 226, 232], k))), 0.3, true);
}
const FLAP_RIM = [[206, 30, 112], [222, 62, 134], [226, 150, 126], [160, 188, 92], [104, 158, 70], [84, 134, 58]];
const FLAP_FRONT = [[232, 56, 130], [240, 84, 146], [246, 130, 152], [226, 190, 126], [150, 188, 88], [100, 154, 66], [84, 136, 58]];
const FLAP_EDGE = [122, 22, 62];

// 実。(x, y) = くきの かどに つく つけね、ang = くきから はなれる むき、a = 長さの 半分、b = はばの 半分、
// nudge = ひらひらの 番号ごとの [よこへ ずらす りょう, かげの こさの わりあい]
function pitaya(ctx, x0, y0, a, b, ang, seed, spin = 0, nudge = {}) {
  const q = seeded(seed * 59 + 13);
  const x = x0 + Math.cos(ang) * a * 0.97, y = y0 + Math.sin(ang) * a * 0.97;
  const P = (u, v) => place([[u, v]], x, y, ang)[0];
  const wide = (u) => b * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.2)) * (1 + 0.05 * u);
  const out = [];
  for (let i = 0; i < 32; i++) { const t = (i / 32) * TAU, u = Math.cos(t); out.push(P(u * a, Math.sign(Math.sin(t)) * wide(u))); }
  // ひらひらは らせんに ならぶ（つぎの 1まいは 137.5ど まわった ところ）。u = くきの がわ（-1）→ 先（1）、th = まわりの どこか。
  // くきの ちかくは みじかく ひろく 実に ぴったり つき、先へ いくほど 長く 立ちあがって 外へ そる
  const N = 27, list = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), u = -0.86 + 1.78 * t ** 1.12 + (q() - 0.5) * 0.05, th = i * 2.39996 + spin + (q() - 0.5) * 0.2;
    const [sn, cs] = [Math.sin(th), Math.cos(th)], k = Math.sqrt(1 - u * u);
    const vary = 0.78 + q() * 0.44, fat = 0.84 + q() * 0.32, curl = (q() - 0.5) * 0.5;
    if (cs < -0.45) continue; // むこうがわは 見えない
    // 実の めんに そう むき（先へ）と、めんから 立つ むきを まぜて、画面に うつす
    const nl = Math.hypot(u / a, k / b), tl = Math.hypot(k * a, u * b), up = lerp(0.34, 0.95, t);
    const du = ((k * a) / tl) * Math.cos(up) + (u / a / nl) * Math.sin(up) + 0.25;
    const dv = (((-u * b) / tl) * Math.cos(up) + (k / b / nl) * Math.sin(up)) * sn;
    const l = clamp(Math.hypot(du, dv));
    list.push({
      z: cs, u, p: P(u * a * 0.95, sn * wide(u) * (cs > 0.05 ? 0.84 : 0.9) + (nudge[i]?.[0] ?? 0)), dark: 0.3 * (nudge[i]?.[1] ?? 1), dir: ang + Math.atan2(dv, du),
      L: lerp(6.4, 13.6, t ** 0.8) * vary * Math.max(0.62, l), w: lerp(5, 3.9, t) * fat * (0.56 + 0.44 * Math.abs(cs)),
      bend: (Math.sign(sn) * 0.3 * Math.abs(sn) + curl * 0.4), // 先は 外へ そりかえる（下へ そろえると 松かさ・つぼみに 見えた）
    });
  }
  const hold = (p) => {
    const [c, z] = [Math.cos(ang), Math.sin(ang)];
    const u = ((p[0] - x) * c + (p[1] - y) * z) / a, v = (-(p[0] - x) * z + (p[1] - y) * c) / b;
    const r = Math.hypot(u, v);
    return r > 0.9 ? [x + ((p[0] - x) * 0.9) / r, y + ((p[1] - y) * 0.9) / r] : p;
  };
  // むこうがわの ものは からだの うしろ
  for (const f of list.filter((e) => e.z <= 0.05)) flap(ctx, f.p, f.dir, f.L * 1.08, Math.max(3, f.w), f.bend * f.L, FLAP_RIM, FLAP_EDGE, false, hold);
  shape(ctx, out, rgrad(ctx, x - b * 0.42, y - b * 0.5, a * 1.6, PITAYA.body.map((c) => rgb(c))), PITAYA.edge, 0.5);
  within(ctx, out, () => {
    glow(ctx, x + b * 0.55, y + a * 0.5, b * 0.7, a * 0.5, [120, 4, 66], 0.35);
    glow(ctx, x - b * 0.42, y - b * 0.55, b * 0.42, b * 0.6, [255, 226, 236], 0.6);
  });
  // てまえの ひらひら: 先の ほうから つけねの ほうへ かさねる（くきの がわの 先が、つぎの つけねに かぶさる）
  for (const { p: o, dir, L, w, bend: k, dark } of list.filter((e) => e.z > 0.05).sort((e, f) => f.u - e.u)) {
    const bend = k * L, c = [Math.cos(dir), Math.sin(dir)];
    // かげは 立ちあがった 先の 下だけ
    const sh = [[L * 0.3, -w * 0.6], [L * 0.7, -w * 0.4 + bend * 0.5], [L * 0.98, bend * 1.4], [L * 0.7, w * 0.4 + bend * 0.5], [L * 0.3, w * 0.6]].map(([d, e]) => [o[0] + c[0] * d - c[1] * e + 0.9, o[1] + c[1] * d + c[0] * e + 1.5]);
    // からだの 外へ 出る ときだけ 切りぬく（切りぬきは おそい。hold は 外の 点だけを うごかす）
    if (sh.some((p) => hold(p) !== p)) within(ctx, out, () => shape(ctx, sh, rgb([104, 2, 56], dark)));
    else shape(ctx, sh, rgb([104, 2, 56], dark));
    flap(ctx, o, dir, L, w, bend, FLAP_FRONT, FLAP_EDGE, true, hold);
  }
}

// たてに きった 半分（切り口を こちらへ）
function pitayaHalf(ctx, x, y, a, b, ang, seed) {
  const q = seeded(seed * 67 + 1);
  const oval = (k, d = 0, m = 34) => place(Array.from({ length: m }, (_, i) => { const t = (i / m) * TAU, u = Math.cos(t), w = 1 + 0.012 * Math.sin(t * 5 + 1); return [u * (a - d) * k * w, Math.sign(Math.sin(t)) * (b - d) * k * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.2)) * w]; }), x, y, ang);
  const out = oval(1);
  // かわの ひらひら（切り口の まわりから 見える）
  // 左右 同じ くらいの かずに する（かた がわだけに ならべると ハリネズミの かお、ぐるりと ならべると ヒマワリに 見えた）
  const S = [[2.25, 8.4], [1.6, 10], [1.0, 11.5], [0.46, 13], [0.02, 12], [-0.42, 13.4], [-0.95, 11], [-1.55, 10.4], [-2.2, 8.6]];
  for (const [t, L0] of S) {
    const u = Math.cos(t), v = Math.sin(t), L = L0 * (0.9 + q() * 0.2);
    const dir = ang + Math.atan2(v * 0.9, u * 0.8 + 0.75) + (q() - 0.5) * 0.2;
    flap(ctx, place([[u * a * 0.92, v * b * 0.92]], x, y, ang)[0], dir, L, (Math.abs(t) > 2.4 ? 2.8 : 4.4) * (0.84 + q() * 0.3), Math.sign(v || 1) * L * (0.06 + q() * 0.2), FLAP_RIM, FLAP_EDGE);
  }
  shape(ctx, out, '#d6247c', '#8a0a48', 0.5);
  shape(ctx, oval(1, 1.3), '#f07cae');
  const white = oval(1, 2.3);
  shape(ctx, white, rgrad(ctx, x - b * 0.3, y - b * 0.4, a * 1.35, ['#ffffff', '#fdfdfb', '#f3f2ee', '#dfdcd8']), 'rgba(226,120,164,0.8)', 0.4);
  // たね: 面 ぜんたいに ふぞろいに（ちかすぎる ところには 置かない）。わにも 列にも しない
  const seeds = [], deep = [], pos = [];
  for (let i = 0; i < 900 && pos.length < 150; i++) {
    const t = q() * TAU, d = Math.sqrt(q()), u = Math.cos(t) * d * (a - 3.8), v = Math.sin(t) * d * (b - 3.8);
    if (pos.some((p) => (p[0] - u) ** 2 + (p[1] - v) ** 2 < 4.4)) continue;
    pos.push([u, v]);
  }
  pos.forEach(([u, v], i) => {
    const p = place([[u, v]], x, y, ang)[0], s = 0.5 + q() * 0.22;
    (i % 5 === 0 ? deep : seeds).push(ell(p[0], p[1], s * 1.3, s * 0.82, 7, q() * PI));
  });
  polys(ctx, deep, 'rgba(120,116,120,0.55)'); // 白い 実の すこし おくに ある たね
  polys(ctx, seeds, '#1d1a1c');
  within(ctx, white, () => glow(ctx, x - b * 0.4, y - b * 0.5, b * 0.7, b * 0.5, [255, 255, 255], 0.35));
}

const dragonFruit = {
  group: 'cropCactus', level: 2, similar: ['barrelCactus', 'pineapple', 'kiwifruit'],
  box: [-80, -71, 78, 69],
  draw(ctx) {
    soilShadow(ctx, 14, 60, 64.5, 2.4);
    soilShadow(ctx, -28, 8, 66.6, 2);
    // くきは 1つの かぶから 何本も 立ち、ほとんど まっすぐ のびて、先だけ すこし たれる。
    // 1本の くきを 大きく 弓なりに すると、くびを のばした ヘビ・竜や、街灯に 見えた。
    // 実は 左を 上むき、右を 下むきに（どちらも くきの 先に つく。左右とも 下へ さげると はかり・ちょうちんに 見えた）
    // ほかの 木に つかまる ほそい ね（気根）は 描かない（1本だけ 出すと しっぽ・線の かきまちがいに 見えた）
    wingStem(ctx, [[-9, 46], [-24, 34], [-36, 20], [-46, 2]], 11, { ridge: (t) => -0.25 + t * 0.3, seed: 5, dim: 0.12 });
    wingStem(ctx, [[-9, 32], [4, 20], [13, 4], [17, -16]], 10.5, { ridge: (t) => 0.3 - t * 0.4, seed: 6, dim: 0.02 });
    const left = wingStem(ctx, [[-10, 16], [-21, 4], [-32, -10], [-41, -28]], 12, { ridge: (t) => 0.25 - t * 0.4, seed: 3, dim: 0.03, joints: [0.4] });
    const right = wingStem(ctx, [[-10, -8], [2, -30], [18, -46], [35, -50], [48, -38]], 12.5, { ridge: (t) => 0.3 - t * 0.6, seed: 2, joints: [0.4], step: 1 });
    wingStem(ctx, [[-8, 66.6], [-9, 44], [-12, 22], [-10, -6], [-12, -36], [-8, -69]], 14, { ridge: (t) => 0.3 - 0.5 * t, seed: 1, foot: true, joints: [0.56] });
    // 実の つけねが くきに おとす かげ（ないと、実が くきの 先に のせて あるだけに 見える）
    for (const [stem, x, y] of [[right, 46.6, -40.6], [left, -37, -23]]) polys(ctx, [stem], rgrad(ctx, x, y, 12, [0.75, 0.42, 0.12, 0].map((k) => rgb([22, 44, 26], k))));
    pitaya(ctx, 47.6, -41, 19.4, 14, 1.3, 2, 0.6, { 5: [-3.6, 0.5] }); // 上の まんなかの 1まいは みぎへ よせ、かげも うすく（左右の 2まいと そろうと、くちばしの ある かおに 見えた）
    pitaya(ctx, -39.4, -26, 19.4, 14, -2.3, 1, 2.2);
    pitayaHalf(ctx, 32, 44.4, 19.4, 14.2, -1.78, 3);
  },
};

export const SPECIES = { wheat, taro, cottonPlant, chiliPepper, dragonFruit };

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  wheat: [[-35, -29], [37.4, -62.4], [32.8, -40]],
  taro: [[59, -48], [31, 47.6], [-24, 45], [-54, -30]],
  cottonPlant: [[-59, -20], [67, -27.6], [-49, 49], [60, 11]],
  chiliPepper: [[-54, -30], [80, -15.6], [-76.4, -18.4], [-46, 43]],
  dragonFruit: [[-76, -44.6], [43, 48], [-42.6, 14]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
