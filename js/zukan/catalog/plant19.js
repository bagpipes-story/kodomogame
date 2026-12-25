// catalog/plant19.js — しょくぶつの ずかん画: 木の 実（イチジク・ザクロ）と つるの 実（アケビ・カラスウリ・フウセンカズラ）（v0.46.0 で 足す 分）。部品は plant.js、作り方は plant12.js・plant15.js と 同じ。
// 「えだや つるに まるい 実」は かげが そろって しまうので、りんかくだけでも 分かれる ように、つぎの ものを かならず 外へ 出す:
//   イチジク ＝ はの つけねに 1つずつ つく しずく形の 実と、まるく ふかく 分かれた 大きな は（ナスは へたが あり、ブドウは ふさ）
//   ザクロ ＝ 実の 先の かんむりと、ほそながい 小さな は（リンゴ・カキには ない）
//   アケビ ＝ えだの えから 2つ さがる ふくらんだ さやと、5まいに 分かれた は
//   カラスウリ ＝ 糸の ような つるから べつべつの 高さに さがる たまごと、まきひげ（キウイは ふとい 木の えだ）
//   フウセンカズラ ＝ ながい えの 先の、3つの かどの ある ふくろと、こまかい は（ホオズキは くきに そって さがり、先が とがる）
// 写真は 見くらべられなかったので（サイトに つながらない）、5種とも 文の 資料（植物誌・図鑑の 大きさ・比率・形の 書き方）だけで 決めた（v0.46.0 の 見なおしと、名前を かくして 見て もらった あとの 直しも 同じ）。

import { PI, shape, stroke, disc, within, rgrad, lgrad, vgrad, seeded, ell, resample, trace, snake } from '../draw.js';
import { TAU, place, stalk } from './plant.js';

// ---------- 5種で 使う 部品 ----------

// たくさんの 線を 1つの パスで（1本ずつ stroke すると おそい）。cap = 'butt' は はしを まるく しない（数百本の ときに はやい）
function lines(ctx, segs, color, w, cap = 'round') {
  ctx.beginPath();
  for (const seg of segs) {
    ctx.moveTo(seg[0][0], seg[0][1]);
    for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i][0], seg[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = cap;
  ctx.lineJoin = cap === 'butt' ? 'bevel' : 'round';
  ctx.stroke();
}

// なめらかに まがる 線を まとめて（脈・糸）
function curves(ctx, segs, color, w) {
  ctx.beginPath();
  for (const seg of segs) trace(ctx, seg, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// たくさんの 小さな まるを 1つの パスで
function dotsOf(ctx, list, fill) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

// たくさんの 小さな 形を 1つの パスで
function multi(ctx, polys, fill, edge = null, w = 0.3) {
  if (!polys.length) return;
  ctx.beginPath();
  for (const p of polys) trace(ctx, p, true);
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

// ぼんやり した 光・色の だまり（たてと よこの 大きさを かえられる）。rgb = '255,255,255'
function glow(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.62})`, `rgba(${rgb},${a * 0.2})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// ふちへ むかう ぼかし（まるみの かげ・下の てりかえし）。中心を 左上へ ずらすと 右下の ふちだけに つく
function edgeShade(ctx, x, y, rx, ry, rgb, a, from = 0.6, to = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx * to, [`rgba(${rgb},0)`, `rgba(${rgb},${a * 0.14})`, `rgba(${rgb},${a * 0.45})`, `rgba(${rgb},${a})`], 0, 0, rx * from);
  ctx.fillRect(-rx * 1.5, -rx * 1.5, rx * 3, rx * 3);
  ctx.restore();
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const xy = (p) => [p[0], p[1]];
const mixPt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const pol = (th, r, c) => [Math.cos(th) * r, Math.sin(th) * r, ...(c ? [1] : [])];
const rgb = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
// 色の ならび（[r, g, b] を くらい → あかるい）を 0〜1 で なめらかに よむ
function ramp(stops, t) {
  const x = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mix3(stops[i], stops[i + 1], x - i);
}
// 太さなどの 表（同じ 間かく）を かどの ない 曲線で よむ
function smooth(list, t) {
  const n = list.length - 1;
  const x = clamp(t) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const f = x - i;
  const g = (k) => list[Math.max(0, Math.min(n, k))];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
}

// ---- まるい 実 ----
// まがった 芯（axis）の まわりを まわした 形。prof = 長さに そった 太さの 表（0〜1）、W = いちばん 太い 所の はば。
// at(u, v): u = つけね(0)→先(1)、v = -1〜1（見えて いる がわの 左の ふち→右の ふち）→ [x, y, 手前への 高さ]。
// しま・点・脈を この at で 描くと、実の まるみに そって まがり、ふちで つぶれる（平らな シールに 見えない）
// round = [つけね, 先] の まるく とじる ところの 長さ（わりあい。表だけで 0 に すると 先が かどに なる）
function solid(axis, W, prof, wob = null, round = [0.03, 0.12]) {
  const cap = (u) => {
    const d = u < round[0] ? 1 - u / round[0] : u > 1 - round[1] ? 1 - (1 - u) / round[1] : 0;
    return Math.sqrt(Math.max(0, 1 - d * d));
  };
  const N = 48;
  const c = resample(axis, N + 1);
  const nor = c.map((_, i) => {
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(N, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const at = (u, v) => {
    const x = clamp(u) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const f = x - i;
    const lon = v * PI * 0.5;
    const r = (W / 2) * Math.max(0, smooth(prof, u)) * cap(clamp(u)) * (wob ? wob(u, lon) : 1);
    const [n0, n1] = [lerp(nor[i][0], nor[i + 1][0], f), lerp(nor[i][1], nor[i + 1][1], f)];
    const [px, py] = mixPt(c[i], c[i + 1], f);
    return [px - n0 * r * Math.sin(lon), py - n1 * r * Math.sin(lon), r * Math.cos(lon)];
  };
  const us = Array.from({ length: 23 }, (_, i) => 0.5 - 0.5 * Math.cos((i / 22) * PI));
  const side = (v) => us.slice(1, -1).map((u) => at(u, v).slice(0, 2));
  const out = [at(0, 0).slice(0, 2), at(0.004, -1).slice(0, 2), ...side(-1), at(1, 0).slice(0, 2), ...side(1).reverse(), at(0.004, 1).slice(0, 2)];
  return { at, out, c };
}

// 実の 面を ぬる。たての 帯に 分けて、面の むき（光との 角度）で 色を きめる。1つの まるい グラデーションでは、しずく形の くびや
// まがった 実の かげが ずれて、平らな 紙に 見えた。tone(u, v, k) = 色（k = あかるさ -1〜1）
const LIGHT = [-0.46, -0.62, 0.636]; // 光は 左上の 手前から
function paintSolid(ctx, S, tone, edge, { nu = 13, nv = 18, edgeW = 0.45 } = {}) {
  const us = Array.from({ length: nu + 1 }, (_, i) => 0.5 - 0.5 * Math.cos((i / nu) * PI));
  const P = Array.from({ length: nv + 1 }, (_, j) => us.map((u) => S.at(u, -1 + (2 * j) / nv)));
  const C = P.map((row, j) => row.map((p, i) => {
    const [a, b] = [row[Math.max(0, i - 1)], row[Math.min(nu, i + 1)]];
    const [c, d] = [P[Math.max(0, j - 1)][i], P[Math.min(nv, j + 1)][i]];
    const s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const t = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    let n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
    if (n[2] < 0) n = n.map((v) => -v);
    const l = Math.hypot(...n) || 1;
    return tone(us[i], -1 + (2 * j) / nv, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l);
  }));
  shape(ctx, S.out, rgb(C[nv >> 1][nu >> 1]), edge, edgeW * 2);
  within(ctx, S.out, () => {
    for (let j = 0; j < nv; j++) {
      const [a, b] = [P[j], P[j + 1]];
      // となりの 帯の 下へ すこし もぐらせる（さかいめに すきまを 出さない）
      ctx.beginPath();
      a.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      for (let i = nu; i >= 0; i--) {
        const l = Math.hypot(b[i][0] - a[i][0], b[i][1] - a[i][1]) || 1;
        ctx.lineTo(b[i][0] + ((b[i][0] - a[i][0]) / l) * 0.5, b[i][1] + ((b[i][1] - a[i][1]) / l) * 0.5);
      }
      ctx.closePath();
      const [m0, m1] = [mixPt(a[0], b[0], 0.5), mixPt(a[nu], b[nu], 0.5)];
      const g = ctx.createLinearGradient(m0[0], m0[1], m1[0], m1[1]);
      us.forEach((u, i) => g.addColorStop(u, rgb(mix3(C[j][i], C[j + 1][i], 0.5))));
      ctx.fillStyle = g;
      ctx.fill();
    }
  });
}

// ---- くき・えだ ----
// くき・つるに そった 光と かげ（上がわ・左がわを あかるく）。S = stalk の 結果
function roundStem(ctx, S, light = 'rgba(236,248,190,0.3)', shade = 'rgba(22,48,14,0.2)') {
  const n = S.up.length;
  const m = n >> 1;
  const flip = S.up[m][0] * 0.5 + S.up[m][1] > S.down[m][0] * 0.5 + S.down[m][1];
  const at = (i, f) => (flip ? mixPt(S.down[i], S.up[i], f) : mixPt(S.up[i], S.down[i], f));
  for (const [f0, f1, c] of [[0.06, 0.42, light], [0.12, 0.28, light], [0.64, 0.99, shade], [0.82, 0.99, shade]]) {
    const band = [];
    for (let i = 1; i < n - 1; i++) band.push(at(i, f0));
    for (let i = n - 2; i > 0; i--) band.push(at(i, f1));
    shape(ctx, band, c);
  }
}

// みどりの つる・え（まるみ つき）
const VINE = ['#b4d27c', '#7dab4c', '#547f35'];
const VINE_EDGE = '#2f5524';
function vine(ctx, pts, w, { fill = VINE, edge = VINE_EDGE, n = 36, edgeW = 0.42, light, shade } = {}) {
  const S = stalk(ctx, pts, w, fill, edge, edgeW, n);
  roundStem(ctx, S, light, shade);
  return S;
}

// えだの ねもとの 切り口（まるい はしの ままだと くだや 棒に 見える）
function cutEnd(ctx, S, [face, ring], edge) {
  const [a, b] = [S.up[0], S.down[0]];
  const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const l = Math.hypot(S.c[0][0] - S.c[2][0], S.c[0][1] - S.c[2][1]) || 1;
  const [cx, cy] = [S.c[0][0] + ((S.c[0][0] - S.c[2][0]) / l) * r * 0.42, S.c[0][1] + ((S.c[0][1] - S.c[2][1]) / l) * r * 0.42];
  shape(ctx, ell(cx, cy, r * 1.04, r * 0.56, 14, t), face, edge, 0.45);
  shape(ctx, ell(cx, cy, r * 0.62, r * 0.32, 10, t), null, ring, 0.4);
  disc(ctx, cx, cy, r * 0.13, ring);
}

// 木の えだ（かわの すじと、小さな 皮目）。ふしの こぶは w（太さ）を ところどころ 太く して 出す
function bough(ctx, pts, w, { fill, edge, marks = 'rgba(232,220,200,0.5)', grain = 'rgba(24,14,8,0.28)', wood = null, seed = 1, n = 44 }) {
  const q = seeded(seed);
  const S = stalk(ctx, pts, w, fill, edge, 0.5, n);
  roundStem(ctx, S, 'rgba(240,226,204,0.17)', 'rgba(20,12,8,0.17)');
  const at = (i, f) => mixPt(S.up[i], S.down[i], f);
  const [cut, bark] = [[], []];
  for (let i = 2; i < n - 3; i++) {
    if (q() < 0.6) { const [p, r] = [at(i, 0.16 + q() * 0.62), 0.24 + q() * 0.26]; cut.push([p[0], p[1], r]); }
    if (q() < 0.4) { const f = 0.3 + q() * 0.55; bark.push([at(i, f), at(i + 1, f + 0.03), at(Math.min(n - 1, i + 3), f + 0.02)]); }
  }
  lines(ctx, bark, grain, 0.42);
  dotsOf(ctx, cut, marks);
  if (wood) cutEnd(ctx, S, wood, edge);
  return S;
}

// ---- は ----
// ほそながい は（ザクロ・アケビ・フウセンカズラ）。spine = まんなかの 線（つけね → 先）、w = はば、up・down = 線の 左右の はばの わりあい（かたほうを せまく すると 横を むいた は）。
// teeth・depth = かたがわの 歯の 数と ふかさ、pos = いちばん ひろい 所、fat・slim = つけねがわ・先がわの ほそり、notch = 先の くぼみ（アケビ）、gloss = つや
function blade(ctx, spine, w, { teeth = 0, depth = 0.1, pos = 0.45, fat = 0.8, slim = 1.05, up = 1, down = 1, notch = 0, tone, dark = '18,44,20', edge, edgeW = 0.42, vein, veinW = 0.36, veins = 6, gloss = 0.2, shine = 0, seed = 1 }) {
  const q = seeded(seed * 977 + 13);
  const N = w < 13 ? 16 : 28;
  const c = resample(spine, N + 1);
  const nor = c.map((_, i) => {
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(N, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const [f1, f2] = [q() * 6, q() * 6];
  const prof = (t, sg) => (t < pos ? Math.sin(((t / pos) * PI) / 2) ** fat : Math.sin((((1 - t) / (1 - pos)) * PI) / 2) ** slim) * (1 + 0.025 * Math.sin(t * 12 + (sg > 0 ? f1 : f2)));
  const at = (t, v) => {
    const x = clamp(t) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const h = -v * (w / 2) * prof(clamp(t), v) * (v < 0 ? up : down);
    const p = mixPt(c[i], c[i + 1], x - i);
    return [p[0] + nor[i][0] * h, p[1] + nor[i][1] * h];
  };
  const side = (sg) => {
    const out = [];
    if (teeth) {
      for (let k = 0; k < teeth; k++) {
        const t0 = 0.12 + ((k + (q() - 0.5) * 0.3) / teeth) * 0.78;
        const d = depth * (0.7 + q() * 0.6);
        // 歯は 先の ほうへ かたむき、外がわが まるく ふくらむ（まっすぐ つなぐと のこぎりに 見える）
        out.push([...at(t0, sg * (1 - d)), 1], at(t0 + 0.42 / teeth, sg * (1 - d * 0.1)), [...at(t0 + 0.74 / teeth, sg * (1 + d * 0.2)), 1]);
      }
      return out;
    }
    const m = w < 13 ? 9 : 13;
    for (let i = 1; i < m; i++) out.push(at(i / m, sg));
    return out;
  };
  const tip = notch ? [at(0.985, -0.9), [...at(1 - notch, 0), 1], at(0.985, 0.9)] : [[...at(1, 0), 1]];
  const out = [[...at(0, 0), 1], at(0.03, -1), ...side(-1), ...tip, ...side(1).reverse(), at(0.03, 1)];
  const [l0, r0] = [at(0.45, -1), at(0.45, 1)];
  const lit = l0[0] * 0.55 + l0[1] * 0.83 <= r0[0] * 0.55 + r0[1] * 0.83 ? -1 : 1; // 左上を むいた がわ
  const [p0, p1] = lit < 0 ? [l0, r0] : [r0, l0];
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], tone), edge, edgeW);
  // 中の かげと 脈は ふちの 手前で とめる（1まいずつ 切りぬくと おそい）
  const rim = teeth ? 1 - depth * 0.95 : 0.94;
  const end = 1 - notch;
  const half = [];
  for (let i = 0; i <= 9; i++) half.push(at((i / 9) * end, 0));
  for (let i = 9; i >= 0; i--) half.push(at((i / 9) * end, -lit * rim));
  shape(ctx, half, `rgba(${dark},0.17)`);
  const [vs, puff] = [[], []];
  for (let i = 0; i <= veins; i++) for (const sg of [-1, 1]) {
    const t = 0.07 + (i / (veins + 0.6)) * 0.78 + (q() - 0.5) * 0.03;
    vs.push([at(t, 0), at(t + 0.05, sg * 0.3), at(t + 0.11, sg * 0.64), at(Math.min(end, t + 0.18), sg * (rim - 0.06))]);
    if (sg === lit) puff.push([at(t + 0.05, lit * 0.14), at(t + 0.13, lit * 0.52), at(t + 0.2, lit * 0.8), at(t + 0.21, lit * 0.6), at(t + 0.14, lit * 0.16)]);
  }
  if (w > 9) multi(ctx, puff, `rgba(240,250,222,${gloss})`);
  // つや: 光の がわの はんぶんに、はに そった ほそながい ぼんやりした 光（ザクロの かたい は）
  if (shine) {
    const band = [];
    for (let i = 2; i <= 8; i++) band.push(at(i / 10, lit * 0.3));
    for (let i = 8; i >= 2; i--) band.push(at(i / 10, lit * 0.74));
    shape(ctx, band, `rgba(250,255,240,${shine})`);
    shape(ctx, band.slice(2, 12), `rgba(250,255,240,${shine * 0.8})`);
  }
  if (w > 9) lines(ctx, vs.map((l) => l.slice(0, 3).map(([x, y]) => [x + 0.3, y + 0.4])), `rgba(${dark},0.16)`, Math.min(1, w / 24), 'butt');
  lines(ctx, vs, vein, veinW, 'butt');
  const mid = [0, 0.3, 0.6, 0.95].map((t) => at(t * end, 0));
  stroke(ctx, mid.slice(0, 3).map(([x, y]) => [x + 0.3, y + 0.4]), `rgba(${dark},0.26)`, Math.min(1.1, w * 0.07));
  stroke(ctx, mid, vein, Math.min(0.8, w * 0.05));
  return { out, at };
}

// 先へ いくほど ほそく なる 脈 1本
function taper(seg, w0, w1) {
  const n = seg.length - 1;
  const row = (sg) => seg.map((p, i) => {
    const [a, b] = [seg[Math.max(0, i - 1)], seg[Math.min(n, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (sg * lerp(w0, w1, (i / n) ** 0.8)) / 2;
    return [p[0] - ((b[1] - a[1]) / l) * h, p[1] + ((b[0] - a[0]) / l) * h];
  });
  return [...row(1), ...row(-1).reverse()];
}

// てのひらの 形の は（イチジク・カラスウリ）。(x, y) = えの つく 所、ang = まんなかの 先の むき、R = 大きさ。
// half(q, sg) = 半分の りんかく（先 → つけね。えの つく所 = (0,0)、先 = (1,0)）、mains = [[むき, 長さ, えだ脈の ならび], …]、
// up・down = 左右の はば（かたほうを せまく すると 横を むいた は）、bend = 先の そり、veinA・veinL = えだ脈の むきと 長さ、blush = 色の むら [[u, v, 大きさ, 色, こさ], …]
function wideLeaf(ctx, x, y, ang, R, { half, mains, up = 1, down = 1, bend = 0, tone, edge = '#28501f', edgeW = 0.45, vein = '232,244,196', dark = '16,46,18', light = '238,250,206', seed = 1, subW = 0.42, mainW = 1.4, puff = 0.11, blush = null, veinA = 0.84, veinL = 0.42 }) {
  const q = seeded(seed);
  const T = (list) => place(list.map((p) => [p[0], p[1] * (p[1] < 0 ? up : down) + bend * p[0] * Math.abs(p[0]), ...(p[2] ? [1] : [])]), x, y, ang, R);
  const pts = T([...half(q, -1).reverse(), ...half(q, 1).slice(1), [0.03, 0, 1]]);
  const n = T([[0.45, 0], [0.45, -1]]);
  const lit = (n[1][0] - n[0][0]) * -0.55 + (n[1][1] - n[0][1]) * -0.83 >= 0 ? -1 : 1; // 左上を むいた がわ
  const [a, b] = T([[0.4, 0.66 * lit], [0.4, -0.66 * lit]]);
  shape(ctx, pts, lgrad(ctx, a[0], a[1], b[0], b[1], tone), edge, edgeW);
  const [M, V, F] = [[], [], []];
  for (const [t, len, fs] of mains) for (const s of t ? [-1, 1] : [1]) {
    const th = t * s + (t ? (q() - 0.5) * 0.06 : 0);
    const l = len * (0.96 + q() * 0.06);
    const on = (f) => pol(th + th * 0.05 * f, l * f);
    M.push(T([0, 0.25, 0.5, 0.75, 1].map(on)));
    for (const sg of [-1, 1]) {
      let last = null;
      for (const f0 of fs) {
        const f = f0 + (q() - 0.5) * 0.05 + (sg > 0 ? 0.03 : 0);
        const [px, py] = on(f);
        const u = th + sg * (veinA - f * 0.16);
        const m = l * (veinL - f * 0.22) * (0.92 + q() * 0.16);
        const seg = [0, 0.34, 0.68, 1].map((k) => { const v = u + sg * (0.1 - 0.32 * k); return [px + Math.cos(v) * m * k, py + Math.sin(v) * m * k]; });
        V.push(T(seg));
        // えだ脈と えだ脈を つなぐ ほそい 脈
        if (last) for (const k of [1, 2]) F.push(T([last[k], mixPt(mixPt(last[k], seg[k], 0.5), on(f), -0.06), seg[k]]));
        last = seg;
      }
    }
  }
  within(ctx, pts, () => {
    if (blush) for (const [u, v, r, c, al] of blush) { const [p] = T([[u, v]]); glow(ctx, p[0], p[1], r * R, r * R, c, al); }
    // まんなかの 脈で すこし おれて いる: かげの がわの はんぶんを くらく
    shape(ctx, T([[0, 0], [0.3, 0], [0.7, 0], [1.02, 0], [0.86, -0.86 * lit], [0.2, -0.96 * lit], [-0.46, -0.6 * lit]]), `rgba(${dark},0.13)`);
    // 脈の 右下は かげ、左上は 光（脈と 脈の あいだが ふくらんで 見える）
    const k = R / 40;
    const soft = (list, d, w, c, al) => multi(ctx, list.map((l) => taper(l.map(([u, v]) => [u + d * k, v + d * 1.1 * k]), w * k, 0.5 * k)), `rgba(${c},${al})`);
    soft(V, 0.95, 2.6, dark, puff * 0.9);
    soft(V, -1.1, 2.6, light, puff);
    soft(M, 1, 3.4, dark, 0.2);
    soft(M, -1.2, 3.2, light, 0.17);
    lines(ctx, F, `rgba(${vein},0.3)`, subW * 0.55, 'butt');
    curves(ctx, V, `rgba(${vein},0.62)`, subW);
    // えの つく所の すぐ 先は 脈を うすく はじめる（えと 1本の 白い 棒に つながって 見えない ように）
    multi(ctx, M.map((l) => taper(l, mainW, subW * 0.8)), `rgba(${vein},0.9)`);
  });
  return pts;
}

// まきひげ 1本。まがりぐあいを すこしずつ 強く しながら 前へ すすめて 作る（まっすぐな 線に わを つぎたすと はりがねに 見える。plant12.js の ブドウと 同じ）
function tendril(ctx, x, y, ang, { lead = 12, loops = 2.5, r = 3, turn = 1, w = 1.2, tone = ['#4c6a26', '#a9c464'] }) {
  const total = lead * 1.6 + loops * TAU * r * 0.86;
  const n = Math.round(18 + loops * 15);
  const ds = total / n;
  const pts = [[0, 0]];
  let [px, py, th] = [0, 0, -0.35 * turn];
  for (let i = 1; i <= n; i++) {
    const k = clamp((i * ds - lead * 0.3) / (lead * 1.3));
    const e = k * k * (3 - 2 * k);
    th += ((e * ds) / (r * (1 - 0.45 * (i / n)))) * turn;
    px += (Math.cos(th) + 0.42 * e) * ds;
    py += Math.sin(th) * ds;
    pts.push([px, py]);
  }
  const l = place(pts, x, y, ang);
  stroke(ctx, l, tone[0], w);
  stroke(ctx, l, tone[1], w * 0.55);
}

// ---------- イチジク ----------
// えだは ふとく、1ふしに は 1まいと 実 1つ。実は はの えの すぐ 上（つけね）から 出て ななめ 外を むく。ねもとの 実から じゅんに じゅくす。
// み: 長さ ÷ はば = 1.25。えの がわが ほそい くびで、先が まるく ふくらむ しずく形。先に 小さな くち。つやの ない 皮に うすい たての すじ。
//   白い 光を つよく すると でんきゅうや タマネギに、くびに みどりの へたを つけると ナスに 見えるので、どちらも しない。
// は: 3〜5つに ふかく 分かれ、分かれた 先が まるい（カエデと ブドウは とがる）。つけねが すこし くびれ、太い 白っぽい 脈が とおる

// 分かれた 1つ 1つの はば（つけねから 先へ）: つけねが くびれ、先の ほうが ひろく まるい
const FIG_LOBE = [[0.4, 0.105], [0.52, 0.145], [0.65, 0.205], [0.77, 0.235], [0.88, 0.215], [0.955, 0.14], [0.995, 0.055]];
const figHalf = (lobes, cut, ear = 0.46) => (q, sg) => {
  const out = [];
  lobes.forEach(([th0, len, wide], i) => {
    const th = sg * (th0 + (i ? (q() - 0.5) * 0.08 : 0));
    const [c, s] = [Math.cos(th), Math.sin(th)];
    const [w1, w2] = [q() * 6, q() * 6];
    const edge = (h) => FIG_LOBE.map(([r, w], k) => {
      const wave = 1 + 0.06 * Math.sin(k * 2.4 + (h > 0 ? w1 : w2)); // ふちは ゆるく なみうつ
      const y = h * sg * w * wide * wave;
      return [c * r * len - s * y, s * r * len + c * y];
    });
    if (i) out.push(...edge(-1));
    out.push(pol(th, len * 1.005), ...edge(1).reverse());
    const next = lobes[i + 1];
    if (next) out.push(pol(sg * lerp(th0, next[0], 0.5), cut * (0.92 + q() * 0.16) * Math.min(1, next[1] + 0.2)));
  });
  // つけねは ハートの 形に くぼむ
  const last = lobes[lobes.length - 1];
  out.push(pol(sg * (last[0] + (ear < 0.4 ? 0.82 : 0.55)), last[1] * ear), pol(sg * 2.75, 0.17));
  return out;
};
const FIG_LEAF = {
  half: figHalf([[0, 1, 1.02], [0.93, 0.9, 1], [1.86, 0.62, 1]], 0.37),
  mains: [[0, 0.95, [0.3, 0.46, 0.62, 0.78]], [0.93, 0.85, [0.3, 0.47, 0.64, 0.8]], [1.86, 0.57, [0.42, 0.66]]],
};
const FIG_LEAF3 = { // 3つに 分かれた は（はばを ひろく）
  half: figHalf([[0, 1, 1.12], [1.12, 0.84, 1.14]], 0.4, 0.34),
  mains: [[0, 0.95, [0.26, 0.42, 0.58, 0.76]], [1.12, 0.79, [0.28, 0.46, 0.64, 0.8]]],
};
// はの うら（しろっぽい みどりで、脈が もり上がって 見える）
const FIG_BACK = ['#b3c98c', '#8dab6c', '#6d8f56']; // うすく しすぎると 色の ぬけた はに 見えた
const FIG_TONE = [['#86ab66', '#5d8a4c', '#41703e'], ['#79a05c', '#527f46', '#396638'], ['#9aba70', '#6d9854', '#4b7a43']];

const FIG_PROF = [0.115, 0.13, 0.19, 0.32, 0.52, 0.72, 0.88, 0.98, 1, 0.94, 0.8, 0.6]; // くびは 2まいめの 実（FIG_WHOLE）と おなじ ほそさ
const FIG_SKIN = { // [くらい → あかるい] を くび・まんなか・先の 3か所
  ripe: [[[70, 78, 34], [116, 118, 58], [156, 148, 88], [186, 174, 118]], [[64, 24, 42], [104, 42, 58], [142, 70, 80], [180, 118, 114]], [[52, 18, 38], [88, 32, 54], [122, 52, 70], [160, 92, 98]]],
  half: [[[72, 92, 38], [116, 140, 62], [156, 176, 92], [190, 202, 126]], [[84, 60, 46], [130, 100, 66], [164, 136, 88], [196, 172, 122]], [[82, 38, 48], [122, 62, 66], [154, 92, 86], [186, 134, 116]]],
  green: [[[70, 98, 38], [112, 144, 62], [150, 180, 90], [188, 208, 126]], [[74, 104, 42], [116, 150, 64], [154, 184, 94], [194, 214, 134]], [[78, 104, 44], [120, 150, 66], [156, 184, 94], [192, 210, 130]]],
};

// 実 1つ。(x, y) = えだに つく 所、ang = 先の むき。返す: at（しるしの 場所を きめる ため）
// o.half = 色づきの とちゅう（0 = じゅくした 赤むらさき、1 = まだ みどりが のこる）、o.prof・o.off = 太さの 表と、えの ぶんの 長さ（2まいめは えまで 1つづき）
function figFruit(ctx, x, y, ang, L, W, kind, seed, bow = 0.05, { half = 0, prof = FIG_PROF, off = 0, round } = {}) {
  const q = seeded(seed);
  const axis = place([[0, 0], [L * 0.33, -bow * L * 0.7], [L * 0.66, -bow * L * 0.4], [L, bow * L]], x, y, ang);
  const ribs = Array.from({ length: 9 }, (_, i) => -0.92 + (i / 8) * 1.84 + (q() - 0.5) * 0.15);
  const reach = ribs.map(() => 0.4 + q() * 0.5); // すじの 長さ（くびから どこまで）。ぜんぶ 先まで とおすと 赤い タマネギに 見えた
  const [p1, p2] = [q() * 6, q() * 6];
  // たての うねは ごく あさく。1つずつ ふくらみ方を かえる
  const S = solid(axis, W, prof, (u, lon) => 1 + 0.014 * Math.sin(lon * 6.5 + p1) * Math.sin(PI * u) + 0.018 * Math.sin(u * 7 + p2 + lon), round);
  const [T0, T1, T2] = FIG_SKIN[kind];
  paintSolid(ctx, S, (u, v, k) => {
    const s = clamp((u - off) / (1 - off)) + 0.05 * Math.sin(v * 9 + p1) * clamp((u - off) * 8); // 色の さかいめを ふぞろいに
    const mixK = (c, i, t) => (half ? mix3(c, ramp(FIG_SKIN.half[i], t), half) : c);
    const pal = (t) => (s < 0.42 ? mix3(ramp(T0, t), mixK(ramp(T1, t), 1, t), clamp((s - 0.06) / 0.36)) : mix3(mixK(ramp(T1, t), 1, t), mixK(ramp(T2, t), 2, t), clamp((s - 0.42) / 0.5)));
    return pal(0.16 + 0.72 * Math.max(0, k) + 0.08 * (1 - Math.abs(v)));
  }, kind === 'ripe' ? '#3c1424' : '#3f5624', { edgeW: 0.42, ...(off ? {} : { nu: 11, nv: 14 }) });
  const back = kind === 'ripe' ? '46,12,34' : '52,74,24';
  const glint = kind === 'ripe' ? '236,196,186' : '240,250,204';
  within(ctx, S.out, () => {
    // うすい たての すじ（くびから 先の くちへ あつまる）
    const line = (v, d) => { const end = reach[ribs.indexOf(v)] * (0.95 - off); return Array.from({ length: 19 }, (_, i) => S.at(0.05 + off * 0.9 + (i / 18) * end, v + d + 0.035 * Math.sin(i * 0.5 + v * 9))); };
    // 色の むら（先の ほうに 多い。大きさ・こさを ばらばらに）: 皮が うすくて やわらかい イチジクらしさ
    for (let i = 0; i < (off ? 16 : 7); i++) {
      const p = S.at(0.36 + off + q() * (0.6 - off), -0.85 + q() * 1.7);
      glow(ctx, p[0], p[1], W * (0.07 + q() * 0.12), W * (0.06 + q() * 0.09), kind === 'ripe' ? (i % 3 ? '58,18,46' : '196,120,92') : i % 3 ? '92,122,46' : '226,232,160', 0.13 + q() * 0.12);
    }
    multi(ctx, ribs.map((v) => taper(line(v, 0).filter((_, i) => i % 3 === 0), W * 0.026, 0.05)), `rgba(${back},0.15)`);
    // はじまりを ずらして 重ね、くびの ほうへ だんだん きえる ように する
    for (const k of off ? [0, 1, 2, 3] : [0]) {
      const a = off ? 0.3 : 1;
      lines(ctx, ribs.map((v) => line(v, 0).slice(k)), `rgba(${back},${0.2 * a})`, 0.3, 'butt');
      lines(ctx, ribs.slice(0, 7).map((v) => line(v, -0.055).slice(k)), `rgba(${glint},${0.1 * a})`, 0.5, 'butt');
    }
    // 皮の 小さな 白っぽい 点（よこに ながい）と、うすい こな
    const fleck = [];
    for (let i = 0; i < 60; i++) {
      const p = S.at(0.16 + off + q() * (0.74 - off), -0.9 + q() * 1.8);
      fleck.push([p[0], p[1], 0.12 + q() * 0.17]);
    }
    dotsOf(ctx, fleck, `rgba(${glint},0.6)`);
    const g = S.at(0.6, ang > -PI / 2 && ang < PI / 2 ? -0.42 : 0.42);
    glow(ctx, g[0], g[1], W * 0.34, W * 0.3, glint, kind === 'ripe' ? 0.26 : 0.2);
  });
  // 先の 小さな くち（こまかい うろこが あつまった まるい ところ。すこし こちらへ むく）
  // （まるい わと 黒い 点に すると 目玉や ボタンに 見えたので、皮と にた 色の ちいさな うろこを 5まい よせる）
  const e = S.at(0.965, 0.06);
  const [ea, es] = [ang + bow * 2, W * 0.05];
  within(ctx, S.out, () => glow(ctx, e[0], e[1], W * 0.11, W * 0.13, back, 0.4)); // 実の 外へ もらすと、白い 紙に しみが つく
  const scales = [-1.5, -0.8, 0, 0.8, 1.5].map((v) => [[-0.7, v * 0.5], [0.1, v * 0.8 - 0.42], [0.9 - Math.abs(v) * 0.2, v * 0.55, 1], [0.1, v * 0.8 + 0.42]]);
  multi(ctx, scales.map((l) => place(l.map(([a, b, c]) => [a * 0.7, b, ...(c ? [1] : [])]), e[0], e[1], ea, es)), kind === 'ripe' ? (off ? '#76384a' : '#8e4a50') : '#a3a862', `rgba(${back},${off ? 0.42 : 0.7})`, W * 0.006); // 大きい 絵では うすく（こい 線だと 歯の ある 口に 見えた）
  return S;
}

const FIG_BARK = { fill: ['#b9ab92', '#93836c', '#67594a'], edge: '#3a2f24', marks: 'rgba(240,232,214,0.62)' };
const FIG_BOUGH = [[-7, 80], [-4, 56], [0.4, 38], [-3.4, 16], [-1.6, -1], [2, -17], [1, -32], [3.4, -46], [3.8, -54]];

// えだの 先の め: ゆるく まがった とがり。ねもとを ちゃいろがかった かわ（うろこ）が ななめに つつむ
// （まっすぐな みどりの 円すいを 茶色い えだに のせると、色えんぴつの 先に 見えた）
function figBud(ctx, x, y) {
  shape(ctx, [[x - 2.7, y + 3], [x - 3.3, y - 2], [x - 2.4, y - 7], [x + 1.6, y - 12], [x + 5.4, y - 14.6, 1], [x + 4.4, y - 9], [x + 3.4, y - 3.6], [x + 2.7, y + 3]], lgrad(ctx, x - 3, y - 6, x + 4, y - 4, ['#c9d790', '#98b35e', '#688840']), '#3f5a28', 0.42);
  lines(ctx, [[[x - 0.4, y - 4], [x + 1.2, y - 8.6], [x + 4.4, y - 13.2]]], 'rgba(52,80,30,0.5)', 0.4);
  shape(ctx, [[x - 2.7, y + 3], [x - 3.5, y - 1.6], [x - 2.9, y - 5.4], [x - 1.6, y - 8, 1], [x + 0.6, y - 4.4], [x + 2.7, y - 0.4], [x + 3, y + 3]], lgrad(ctx, x - 3, y, x + 3, y, ['#bfae78', '#a08a58', '#77603c']), '#54452a', 0.38);
}

const figTree = {
  group: 'mulberry', level: 2, similar: ['grapeVine', 'fatsia', 'eggplant', 'papaya', 'avocado'],
  box: [-92, -82, 88, 88],
  draw(ctx) {
    const lf = (node, base, ang, R, kind, tone, seed, o = {}) => {
      const m = mixPt(node, base, 0.5);
      vine(ctx, [node, [m[0], m[1] + 1.6 + (o.sag ?? 0)], base], [3.8, 2.7, 2.4], { n: 14, fill: ['#c4d08e', '#98ab62', '#6c8244'], edge: '#46562a' });
      wideLeaf(ctx, base[0], base[1], ang, R, { ...kind, tone: FIG_TONE[tone], edge: '#2c4f2a', vein: '232,238,196', mainW: 1.9, subW: 0.46, puff: 0.13, veinA: 0.98, veinL: 0.41, seed, ...o });
    };
    // は 4まい（えは えだの 下に かくす ように 先に 描く）。実の まわりを あけて、かげでも しずく形が 見える ように する。
    // 大きさ・分かれる 数・むきを 1まいずつ かえる（同じ はを 四すみに おくと、はんこを おした ように 見えた）
    lf([1, -30], [42, -42], -0.3, 42, FIG_LEAF, 2, 3, { up: 0.86, down: 0.9 });
    lf([-2.4, 13], [-40, 40], PI - 0.42, 51, FIG_LEAF, 0, 5, { up: 0.88, down: 0.84 }); // いちばん 大きな は
    lf([0, 42], [38, 64], 0.12, 46, FIG_LEAF, 1, 4, { up: 0.72, down: 0.52, tone: FIG_BACK, edge: '#5a7a48', vein: '246,248,222', dark: '60,84,44', bend: -0.1, mainW: 2.2 }); // ななめに たおれて、うらが 見える は
    lf([3, -46], [-22, -52], PI + 0.36, 39, FIG_LEAF3, 1, 6, { up: 0.92, down: 0.84 }); // 3つに 分かれた は
    // 実（1ふしに 1つ。はの えの すぐ 上から 出る。左右 かわりばんこ）。みじかく 太い みどりの えの 先に くびの ほそい 実が つく
    // （くびを ふとい まま えだで 切ると、実を みきに はりつけた ように 見えた）
    const hang = (node, ang, l, w, ...fruit) => {
      const e = [node[0] + Math.cos(ang) * l, node[1] + Math.sin(ang) * l];
      figFruit(ctx, e[0], e[1], ang, ...fruit);
      vine(ctx, [node, mixPt(node, e, 0.5), [e[0] + Math.cos(ang), e[1] + Math.sin(ang)]], [w * 1.3, w, w * 1.04], { n: 10, fill: ['#c4d08e', '#98ab62', '#6c8244'], edge: '#46562a' });
      // えと 実の さかいめの わ（ほうの あと）。うろこを 外へ ひらかせると ちょうネクタイに 見えたので、ほそい わだけに する
      shape(ctx, place([[-0.8, -w * 0.56], [0.1, -w * 0.62], [0.9, -w * 0.54], [1.3, 0], [0.9, w * 0.54], [0.1, w * 0.62], [-0.8, w * 0.56], [-0.3, 0]], e[0], e[1], ang), '#a3a45e', '#54582c', 0.32);
    };
    hang([1, 38], -0.62, 9.6, 4, 42, 33.5, 'ripe', 12);
    hang([-3, 8], PI + 0.42, 9, 3.7, 36, 28, 'ripe', 13, -0.05, { half: 0.24 });
    // みどりの 実は 小さめに して、右上の はの さきとの あいだに 白を のこす（ふれて いると、かげで 1つの かたまりに 見えた）
    hang([2, -31], -1.02, 7, 2.8, 20.5, 15.4, 'green', 15);
    figBud(ctx, 3.9, -54);
    const B = bough(ctx, FIG_BOUGH, [10.8, 9.6, 10.2, 8.6, 9, 7.2, 7.4, 5.4], { ...FIG_BARK, wood: ['#dccdaa', '#a8916c'], seed: 21 });
    // ふしを ぐるりと まわる 線（はの つけねの かわが おちた あと）
    for (const i of [8, 15, 21, 28, 35, 40]) curves(ctx, [[B.up[i], mixPt(mixPt(B.up[i], B.down[i], 0.5), B.c[i - 2], 0.5), B.down[i]]], 'rgba(58,44,30,0.55)', 0.5);
  },
};

// 2まいめ: まるごとの 実と、たてに 切った 実。切り口は そとから、うすい 皮 → 白い かべ → 赤い つぶつぶ（ちいさな 花）→ まんなかの 小さな すきま。
// 花は かべから すきまへ むかって びっしり はえる。赤を べたで ぬると きずや 口に、点だけを ならべると イチゴに 見えるので、
// 「ほそながい しずく（花）が 外から 内へ 何だんも かさなる」ように 描き、そとは うすい ピンク、内ほど こい 赤に する
// えから 先まで 1つづきの 太さの 表（はじめの 1わりが え。えと 実を べつべつに 描いて 重ねると、びんの ふたに 見えた）
const FIG_WHOLE = [0.105, 0.1, 0.13, 0.215, 0.335, 0.47, 0.605, 0.725, 0.825, 0.9, 0.955, 0.99, 1, 0.99, 0.96, 0.9, 0.8];
const FIG_ROOM = [0.2, 0.36, 0.54, 0.71, 0.85, 0.94, 0.99, 1, 0.97, 0.89, 0.74];
function figCut(ctx, x, y, L, W, seed) {
  const q = seeded(seed);
  const S = solid([[x + 0.8, y], [x + 0.2, y + L * 0.12], [x + 0.6, y + L * 0.5], [x - 0.8, y + L]], W, FIG_WHOLE, (u, lon) => 1 + 0.02 * Math.sin(u * 6 + lon * 2 + 1) * clamp(u * 4 - 0.4), [0.004, 0.26]);
  const C = [x, y + L * 0.64];
  // 皮: 上（えの がわ）は みどり、下は 赤むらさき。右下に 切り口の むこうの 皮の あつみ
  const skin = (cols) => vgrad(ctx, y, y + L, cols);
  shape(ctx, S.out.map(([a, b]) => [a + 0.9 * clamp((b - y - L * 0.14) / 14), b + clamp((b - y - L * 0.14) / 14)]), skin(['#7c7a40', '#7a6a40', '#66343c', '#5e2238', '#561c34', '#4e1830']), '#3c1420', 0.5);
  shape(ctx, S.out, skin(['#a3a058', '#98864e', '#884a4a', '#7c3248', '#742c46', '#6a2640']), 'rgba(74,26,44,0.6)', 0.3);
  // 白い かべ: 皮の うちがわ ぜんぶ。上は えの 切り口まで ひらいて いる（皮を 上に まわすと ふたに 見えた）
  const inset = (sg) => Array.from({ length: 25 }, (_, i) => { const u = (i / 24) * 0.985; const e = S.at(u, sg); const m = S.at(u, 0); const l = Math.hypot(e[0] - m[0], e[1] - m[1]) || 1; const k = Math.max(0, 1 - 1.15 / l); return [m[0] + (e[0] - m[0]) * k, m[1] + (e[1] - m[1]) * k - 0.9 * clamp((u - 0.9) * 10)]; });
  const wall = [...inset(-1), ...inset(1).reverse()].map((p, i) => (i === 0 || i === 49 ? [p[0], p[1] - 0.15, 1] : p));
  shape(ctx, wall, vgrad(ctx, y, y + L, ['#dfe0a8', '#edebc4', '#faf3dc', '#fbf4e2', '#f9f1dc', '#f3ecc8']));
  curves(ctx, [inset(-1), inset(1)], 'rgba(170,176,96,0.5)', 0.6); // 皮の すぐ 内がわは うすい きみどり
  // えの 切り口から 下る すじ
  curves(ctx, [-0.3, 0.05, 0.4].map((v) => [0.01, 0.08, 0.16, 0.24].map((u) => S.at(u, v * (1 - u)))), 'rgba(176,170,104,0.45)', 0.4);
  // 部屋（花の はえて いる ところ）。かべとの さかいは うすい ピンクで ぼかす
  const R = solid([[x + 0.4, y + L * 0.235], [x + 0.5, y + L * 0.6], [x - 0.6, y + L * 0.935]], W * 0.84, FIG_ROOM, null, [0.05, 0.24]);
  const room = resample([...R.out, R.out[0]], 90);
  const rim = room.map(([a, b]) => [Math.atan2(b - C[1], a - C[0]), Math.hypot(a - C[0], b - C[1])]).sort((m, n) => m[0] - n[0]);
  const rad = (th) => {
    const t = Math.atan2(Math.sin(th), Math.cos(th));
    let i = 0;
    while (i < rim.length - 1 && rim[i][0] < t) i++;
    return rim[i][1];
  };
  const grow = (k) => room.slice(0, -1).filter((_, i) => i % 3 === 0).map(([a, b]) => { const l = Math.hypot(a - C[0], b - C[1]); return [C[0] + ((a - C[0]) * (l + k)) / l, C[1] + ((b - C[1]) * (l + k)) / l]; });
  within(ctx, wall, () => { for (const k of [2.7, 2.1, 1.5, 0.9]) shape(ctx, grow(k), 'rgba(240,184,164,0.2)'); });
  shape(ctx, grow(0), rgrad(ctx, C[0], C[1], L * 0.44, ['#5e1220', '#8e2234', '#b84452', '#d87a78', '#f0b8a6']));
  // 花 1つ = ほそながい しずく。外の だんから 内の だんへ かさねる
  const tone = [['#f2c4b0', '#eab0a2', '#f6d2bc'], ['#e29a92', '#d8827e', '#eeb0a2'], ['#d06a6c', '#c4545c', '#e08a84'], ['#b83e4c', '#a82e40', '#cc5a60'], ['#9c2438', '#8a1a2e', '#b83a4a']];
  tone.forEach((cols, row) => {
    const k0 = 1.01 - row * 0.155;
    const lists = [[], [], []];
    const n = 64 - row * 9;
    for (let i = 0; i < n; i++) {
      const th = ((i + (q() - 0.5) * 0.9) / n) * TAU;
      const r = rad(th);
      const k = k0 + (q() - 0.5) * 0.1;
      const l = r * (0.2 + q() * 0.1);
      const w = (0.62 + q() * 0.5) * (L / 62);
      const a = th + PI + (q() - 0.5) * 0.7;
      lists[Math.floor(q() * 3)].push(place([[0, -w * 0.4], [l * 0.5, -w * 0.62], [l * 0.85, -w * 0.95], [l, 0], [l * 0.85, w * 0.95], [l * 0.5, w * 0.62], [0, w * 0.4]], C[0] + Math.cos(th) * r * k, C[1] + Math.sin(th) * r * k, a));
    }
    lists.forEach((l, i) => multi(ctx, l, cols[i], row < 2 ? 'rgba(170,70,70,0.4)' : 'rgba(80,8,24,0.42)', 0.2));
  });
  // クリームいろの 小さな たね（花の 先）と ぬれた つや
  const [grain, wet] = [[], []];
  // たねは 1つずつ はなす（かさなると なぐりがきの かたまりに 見えた）
  const put = [];
  for (let i = 0; i < 700 && put.length < 118; i++) {
    const th = q() * TAU;
    const r = rad(th) * (0.24 + q() * 0.6);
    const p = [C[0] + Math.cos(th) * r, C[1] + Math.sin(th) * r];
    if (put.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 2.25)) continue;
    put.push(p);
    const s = 0.5 + q() * 0.32;
    grain.push(ell(p[0], p[1], s * 1.15, s * 0.8, 8, th + q()));
    if (q() < 0.5) wet.push([p[0] - 0.24, p[1] - 0.24, 0.17]);
  }
  multi(ctx, grain, '#f0d49a', 'rgba(130,50,40,0.75)', 0.25);
  dotsOf(ctx, wet, 'rgba(255,255,255,0.8)');
  // まんなかの すきま（ふちに 花の 先が かかる ふぞろいな 形）
  const gap = Array.from({ length: 15 }, (_, i) => { const th = (i / 15) * TAU; const r = rad(th) * (0.09 + 0.05 * q()); return [C[0] + Math.cos(th) * r, C[1] - 1 + Math.sin(th) * r * 1.5]; });
  shape(ctx, gap, rgrad(ctx, C[0], C[1] - 1, 5, ['#5a1020', '#7c1c2e']));
  // 先の くち: 皮の 下の はしの、部屋へ つづく ほそい すきま。小さな うろこが 内へ むいて ふさぐ。皮と 白い かべに とけこませる
  // （ピンクの 三角を 何まいも かさねると、べつの かけらや つめが はさまった ように 見えた）
  const e = S.at(1, 0);
  const [ex, ey] = [e[0], e[1]];
  within(ctx, S.out, () => {
    shape(ctx, [[ex - 2.3, ey + 0.6, 1], [ex - 1.2, ey - 1.6], [ex - 0.5, ey - 5.6], [ex + 0.7, ey - 5.6], [ex + 1.3, ey - 1.6], [ex + 2.3, ey + 0.6, 1]], vgrad(ctx, ey - 5.6, ey + 0.6, ['rgba(216,140,124,0)', '#d79a86', '#8a4650']));
    lines(ctx, [[[ex - 1.5, ey - 1.1], [ex - 0.2, ey - 2.3]], [[ex + 1.6, ey - 1.2], [ex + 0.2, ey - 2.7]], [[ex - 0.9, ey - 2.7], [ex + 0.1, ey - 3.9]]], 'rgba(120,58,56,0.55)', 0.4);
  });
}

// えの 切り口（すこし 上から 見える だ円。まん中に すじ）
function figStemEnd(ctx, x, y, w) {
  shape(ctx, ell(x, y, w * 1.07, w * 0.36, 14), '#cfc98e', '#6a6238', 0.32);
  // わを 描くと びんの 口に 見えたので、中まで つまった 切り口に する（ふちに そって くだの 点が ならぶ）
  dotsOf(ctx, Array.from({ length: 9 }, (_, i) => [x + Math.cos(i * 0.7) * w * 0.62, y + Math.sin(i * 0.7) * w * 0.2, w * 0.05]), 'rgba(110,100,52,0.55)');
}

function figInside(ctx) {
  shape(ctx, ell(-29, 33.6, 23, 3, 26), 'rgba(70,58,44,0.13)');
  shape(ctx, ell(30, 34.4, 23, 2.8, 26), 'rgba(70,58,44,0.13)');
  // まるごとの 実: えから 先まで 1つづきの 形と 色（みどり → オリーブ → 赤むらさき）
  const S = figFruit(ctx, -27.4, -34, PI / 2 + 0.03, 67.4, 50, 'ripe', 12, 0.035, { prof: FIG_WHOLE, off: 0.1, round: [0.004, 0.26] });
  const [a, b] = [S.at(0.03, -1), S.at(0.03, 1)];
  figStemEnd(ctx, (a[0] + b[0]) / 2, -33.8, Math.abs(a[0] - b[0]) / 2);
  figCut(ctx, 30, -34.4, 69, 51, 31);
}

// ---------- ザクロ ----------
// 赤い まるい 実は リンゴ・カキと かげが そろうので、先に のこった かんむり（がくの つつ）を、2つの 実とも りんかくの 外へ はっきり つき出す。
// み: すこし かどばった まる。かたい 皮は 赤〜だいだいで、きいろい むらと こまかい ざらつき。つやは よわく（リンゴの ような 光を 入れない）。
// さけめ: かんむりの 近くから 上へ、枝分かれした ぎざぎざの 形で 大きく あく。よこに 1本の さけめに 2れつの つぶだと 歯の ある 口に 見えるので、
//   うすい まくで 3つの へやに 分け、つぶは 大きさも むきも ふぞろいに つめる。きいろっぽい あつい 皮を ふちに ぐるりと 見せる
// は: 長さは 実の はばの 3ぶんの 1 くらい。ほそながくて つやが あり、みじかい えだに 数まいずつ あつまる

// 実の りんかく（はんけい 1。うすく 6つの かどが ある。axis = かんむりの むき。かんむりの つけねは すこし もり上がる）
const pomeRim = (axis, seed, t) => {
  const q = seeded(seed);
  const [a, b] = [q() * 6, q() * 6];
  const d = Math.atan2(Math.sin(t - axis), Math.cos(t - axis));
  return pol(t, 1 + 0.013 * Math.cos(6 * t + a) + 0.009 * Math.sin(3 * t + b) + 0.02 * Math.exp(-((d / 0.26) ** 2)) - 0.035 * Math.exp(-(((Math.abs(d) - PI) / 0.4) ** 2)));
};
const pomeOutline = (axis, seed) => Array.from({ length: 48 }, (_, i) => pomeRim(axis, seed, (i / 48) * TAU));

// 皮を ぬる（赤い 地 → きいろい むら → ざらつき → まるみ）。gap = かんむりが 生える ところの 角度の はんぶん（ふちの 線を 引かない）
function pomeSkin(ctx, x, y, R, axis, seed, warm, gap) {
  const q = seeded(seed);
  const out = place(pomeOutline(axis, seed), x, y, 0, R);
  shape(ctx, out, rgrad(ctx, x - R * 0.38, y - R * 0.42, R * 1.62, ['#ee8358', '#de5a3e', '#cb3c32', '#a82628', '#74141e']));
  within(ctx, out, () => {
    // きいろっぽい むら（えの まわりと、日の あたらない がわ。大きさ・こさを ふぞろいに）
    const [sx, sy] = pol(axis + PI, R * 0.86);
    glow(ctx, x + sx, y + sy, R * 0.75, R * 0.6, '236,186,96', warm);
    for (let i = 0; i < 9; i++) { const [u, v] = pol(q() * TAU, R * Math.sqrt(q()) * 0.92); glow(ctx, x + u, y + v, R * (0.16 + q() * 0.24), R * (0.12 + q() * 0.2), i % 3 ? '240,176,96' : '150,20,34', 0.2 + q() * 0.2); }
    // かどと かどの あいだの ひらたい 面（たての うすい かげ）
    const pole = pol(axis, R * 0.95);
    for (const k of [-0.62, -0.2, 0.26, 0.66]) {
      const [u, v] = pol(axis + PI / 2, R * k * 1.5);
      const m = [x + u, y + v];
      const seg = [[x - pole[0], y - pole[1]], m, [x + pole[0], y + pole[1]]];
      for (const w of [0.2, 0.11]) stroke(ctx, seg, 'rgba(96,10,20,0.045)', R * w);
      stroke(ctx, seg.map(([a, b]) => [a - R * 0.09, b - R * 0.07]), 'rgba(255,214,160,0.055)', R * 0.13);
    }
    // ざらつき（こまかい 点と、ちゃいろの しみ）
    const [pale, deep, rust] = [[], [], []];
    for (let i = 0; i < 190; i++) {
      const [u, v] = pol(q() * TAU, R * Math.sqrt(q()) * 0.97);
      (i % 2 ? pale : deep).push([x + u, y + v, 0.14 + q() * 0.22]);
      if (i % 9 === 0) rust.push(place(ell(0, 0, 0.5 + q() * 0.9, 0.3 + q() * 0.4, 8), x + u, y + v, q() * 3));
    }
    dotsOf(ctx, pale, 'rgba(255,222,170,0.5)');
    dotsOf(ctx, deep, 'rgba(110,16,20,0.4)');
    multi(ctx, rust, 'rgba(142,84,40,0.34)');
    edgeShade(ctx, x - R * 0.1, y - R * 0.12, R, R, '70,4,20', 0.5, 0.52, 1.14);
    edgeShade(ctx, x - R * 0.13, y - R * 0.17, R, R, '255,170,130', 0.34, 0.99, 1.2);
    // かわらしい よわい つや（ひろく ぼんやり）
    glow(ctx, x - R * 0.4, y - R * 0.44, R * 0.46, R * 0.38, '255,232,204', 0.34);
  });
  // ふちの 線: かんむりの ところを あけて 1本で（つつの 下を 線が よこぎると、べつの ものを さした ように 見えた）
  const arc = Array.from({ length: 61 }, (_, i) => place([pomeRim(axis, seed, axis + gap + (i / 60) * (TAU - 2 * gap))], x, y, 0, R)[0]);
  stroke(ctx, arc, '#621018', 0.55);
}

// かんむり（がくの つつ と 先の とがった 片）。実の 皮が もり上がって そのまま つつに なり、片まで 1つの りんかくで つづく。
// （つつと 片を べつべつに 描いて 重ねると、つけねに まっすぐな さかいめが 出て、はりつけた ように 見えた）
// 点は [実の 先からの 高さ, よこ]（つつの はば = 1）。手前の 片 3まいと、左右の 片 2まい。むこうの 1まいは CROWN_BACK
// 片は つつより ずっと みじかい、はばの ひろい 三角（つつ 20〜35mm に 片 10〜12mm）。ほそ長く ひらかせると タコの 足・魚の おびれに 見えた
// かんむり ぜんたいの 高さは 実の さしわたしの 4ぶんの 1 くらい（CROWN_LOW で ちぢめる）。はんぶん ちかく あると、とっくりの くびや ダイコンに 見えた
const CROWN_LOW = 0.62;
const CROWN_RIM = [
  [0.52, -0.51], [0.74, -0.58], [1.07, -0.72, 1], [0.95, -0.5], [0.78, -0.37, 1],
  [0.96, -0.36], [1.17, -0.27, 1], [1.02, -0.13], [0.83, -0.05, 1],
  [1.02, -0.02], [1.2, 0.09, 1], [1.02, 0.18], [0.82, 0.25, 1],
  [0.96, 0.3], [1.11, 0.4, 1], [0.94, 0.45], [0.78, 0.45, 1],
  [0.92, 0.56], [1.03, 0.73, 1], [0.74, 0.6], [0.52, 0.51],
];
const CROWN_BACK = [[0.6, 0.02], [0.96, 0.08], [1.1, 0.26, 1], [0.96, 0.4], [0.6, 0.42]];
const CROWN_TONE = ['176,46,42', '206,74,48', '230,120,66', '244,166,98']; // つけね（実の 赤）→ 片の 先
// ザクロの 実 1つ（皮 と かんむり）。w = つつの はば、open = 片の ひらき（1 より 小さいと すぼむ）、gap = つつの つけねの 角度の はんぶん、flip = かんむりの 左右を うらがえす、seed = 片の 長さ・ひらきの ちがい
function pome(ctx, x, y, R, axis, skinSeed, warm, w, gap, flip, seed, open = 1) {
  const q = seeded(seed);
  const [ox, oy] = place([[R, 0]], x, y, axis)[0];
  const T = (list) => place(list.map((p) => [p[0] * CROWN_LOW, p[1] * flip * (1 + (open - 1) * clamp((p[0] - 0.4) / 0.5)), ...(p[2] ? [1] : [])]), ox, oy, axis, w);
  // 実の りんかくの 上の 点を、かんむりの 座標で
  const foot = (d) => { const [a, b] = pomeRim(axis, skinSeed, axis + d * flip); const [c, s] = [Math.cos(axis), Math.sin(axis)]; return [((a * c + b * s - 1) * R) / (w * CROWN_LOW), ((b * c - a * s) * R * flip) / w]; };
  const rim = CROWN_RIM.map(([a, b, c]) => (c && a > 0.8 ? [a + (q() - 0.5) * 0.09, b + (q() - 0.5) * 0.07, 1] : [a, b, ...(c ? [1] : [])]));
  const edge = [foot(-gap), [0.04, -0.56], [0.22, -0.5], ...rim, [0.22, 0.5], [0.04, 0.56], foot(gap)]; // まるい 実と つつの さかいに はっきり 角を 見せる（なだらかに つなぐと びんの かたに 見えた）
  const body = [[...edge[0], 1], ...edge.slice(1, -1), [...edge[edge.length - 1], 1], [-0.75, 0.6, 1], [-0.75, -0.6, 1]];
  const line = '#5e1418';
  shape(ctx, T(body), '#a83228'); // つつの 下地（皮の ぼかしの 下に 白い 紙を 見せない）
  pomeSkin(ctx, x, y, R, axis, skinSeed, warm, gap);
  // むこうの 片と 口の おく（手前の 片の すきまから のぞく）
  const [b0, b1] = T([[0.6, 0], [1.4, 0]]);
  shape(ctx, T(CROWN_BACK), lgrad(ctx, b0[0], b0[1], b1[0], b1[1], ['#6e2416', '#a04a28', '#cc8248']), line, 0.42);
  shape(ctx, T([[0.5, -0.44], [0.84, -0.42], [0.94, -0.1], [0.93, 0.2], [0.84, 0.42], [0.5, 0.44]]), '#5c2016');
  lines(ctx, Array.from({ length: 12 }, () => { const v = (q() - 0.5) * 0.74; return T([[0.7, v], [0.9 + q() * 0.13, v * 1.05]]); }), '#cf9a4c', 0.4); // かれた おしべ
  within(ctx, T(body), () => {
    // 実の 赤から つつの 色へ、まるく ぼかす（まっすぐ ぼかすと、つけねの 角に さかいめが 出た）
    const whole = T(body);
    const c = T([[0.36, 0]])[0];
    shape(ctx, whole, rgrad(ctx, c[0], c[1], w * 0.96, [1, 0.96, 0.75, 0.42, 0.14, 0].map((a) => `rgba(${CROWN_TONE[0]},${a})`), c[0], c[1], w * 0.36));
    const [g0, g1] = T([[0, 0], [1.2, 0]]);
    const run = ctx.createLinearGradient(g0[0], g0[1], g1[0], g1[1]);
    [[0.08, 0, 0], [0.3, 0, 0.9], [0.5, 1, 1], [0.74, 2, 1], [1, 3, 1]].forEach(([t, k, a]) => run.addColorStop(t, `rgba(${CROWN_TONE[k]},${a})`));
    shape(ctx, whole, run);
    // つつの まるみ。はじまりを ずらして なんども 重ね、さかいめを 作らない
    const [m0, m1] = T([[0, -0.6], [0, 0.6]]);
    const lit = m0[0] * 0.55 + m0[1] * 0.83 < m1[0] * 0.55 + m1[1] * 0.83 ? [m0, m1] : [m1, m0];
    const side = lgrad(ctx, ...lit[0], ...lit[1], ['rgba(255,214,160,0.09)', 'rgba(255,214,160,0.02)', 'rgba(70,4,16,0)', 'rgba(70,4,16,0.05)', 'rgba(70,4,16,0.1)']);
    for (const s of [-0.1, -0.04, 0.02, 0.09, 0.16]) shape(ctx, T([[s + 0.24, -0.98, 1], [s + 0.16, -0.56], [s + 0.02, -0.3], [s, 0], [s + 0.02, 0.3], [s + 0.16, 0.56], [s + 0.24, 0.98, 1], [0.98, 0.98, 1], [1.32, 0.4, 1], [1.32, -0.4, 1], [0.98, -0.98, 1]]), side);
    // つつの たての すじ（実の 上から 片の 先まで つづく）
    curves(ctx, [-0.34, -0.1, 0.16, 0.36].map((v) => T([[-0.12, v * 1.5], [0.2, v * 1.05], [0.5, v * 1.1], [0.72, v * 1.15]])), 'rgba(110,20,16,0.2)', 0.55);
    // 片 1まいずつの かげの がわ と、まんなかの すじ
    for (const i of [2, 6, 10, 14, 18]) {
      const [a, tip, b] = [rim[Math.max(0, i - 2)], rim[i], rim[i + 2]];
      const m = [(a[0] + b[0]) / 2 - 0.05, (a[1] + b[1]) / 2];
      const dark = lit[0] === m0 ? b : a;
      shape(ctx, T([[...tip.slice(0, 2), 1], mixPt(tip, m, 0.5), [...m, 1], [dark[0], dark[1], 1]]), 'rgba(110,16,14,0.16)');
      stroke(ctx, T([m, mixPt(m, tip, 0.45), mixPt(m, tip, 0.84)]), 'rgba(255,226,176,0.42)', 0.5);
    }
  });
  // 片と 片の あいだの みぞ
  for (const i of [4, 8, 12, 16]) stroke(ctx, T([rim[i], [rim[i][0] - 0.12, rim[i][1] * 0.96]]), 'rgba(94,20,24,0.5)', 0.42);
  stroke(ctx, T([foot(-gap - 0.05), ...edge, foot(gap + 0.05)]), line, 0.52);
}

// さけめ（はんけい 1 の 実の 中の 点）。かんむりの 近くから えの ほうへ ながく さけ、ふちの ところどころに 小さな ひびが 入る。[x, y, 角]
// （つのを 同じ 長さで 3〜4本 出すと、紙を ほしの 形に 切りぬいた ように 見えた）
const SPLIT = [[0.74, 0.66, 1], [0.6, 0.44], [0.55, 0.26], [0.57, 0.1], [0.49, -0.04], [0.5, -0.16], [0.54, -0.29, 1], [0.35, -0.35], [0.21, -0.5], [0.04, -0.57], [-0.14, -0.62], [-0.4, -0.82, 1], [-0.37, -0.6], [-0.46, -0.46], [-0.52, -0.3], [-0.62, -0.19, 1], [-0.54, -0.04], [-0.55, 0.1], [-0.48, 0.24], [-0.46, 0.38], [-0.31, 0.42], [-0.13, 0.55], [0.08, 0.54], [0.2, 0.62], [0.36, 0.59], [0.52, 0.61]];
// その 内がわ（つぶが 見える ところ。皮の あつみの ぶん 小さい）
const HOLE = [[0.54, 0.51], [0.47, 0.3], [0.41, 0.1], [0.34, -0.13], [0.22, -0.31], [0.07, -0.44], [-0.1, -0.49], [-0.25, -0.5], [-0.33, -0.35], [-0.42, -0.17], [-0.42, 0.05], [-0.32, 0.23], [-0.18, 0.33], [0.0, 0.42], [0.2, 0.46], [0.38, 0.5]];
// へやの さかいの まく（3本が まんなかの 近くで あう。まっすぐ 十字に すると まどわくに 見えるので、まげて 長さを かえる）
// 先は 皮の あつみの 中まで のばし、つけねを ひろげて つなぐ（とちゅうで 切ると ほねの 棒に 見えた）
const WALLS = [[[0.04, 0.02], [0.02, -0.14], [-0.08, -0.26], [-0.13, -0.56]], [[0.04, 0.02], [-0.1, 0.12], [-0.22, 0.12], [-0.45, 0.24]], [[0.04, 0.02], [0.18, 0.06], [0.3, 0.18], [0.53, 0.25]]];

const inPoly = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < P[i][0] + ((y - P[i][1]) * (P[j][0] - P[i][0])) / (P[j][1] - P[i][1])) c = !c;
  return c;
};
const nearLine = (L, x, y) => Math.min(...L.slice(1).map((b, i) => {
  const a = L[i];
  const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
  const t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey));
  return Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t);
}));

// つぶの ならび: ふぞろいに まいた 点の なわばり（ボロノイ図）を 1つぶの 形に する。まるい 玉を ならべると イクラに 見えるが、
// ザクロの つぶは おしあって かどばる。いつも 同じ なので 1回だけ 計算する
let arils = null;
function makeArils() {
  const q = seeded(77);
  const seeds = [];
  const walls = WALLS.map((l) => resample(l, 9));
  for (let r = -7; r <= 7; r++) for (let c = -7; c <= 7; c++) {
    const x = (c + (r % 2 ? 0.5 : 0) + (q() - 0.5) * 0.44) * 0.148;
    const y = (r + (q() - 0.5) * 0.44) * 0.134;
    if (inPoly(HOLE, x * 0.985, y * 0.985) && walls.every((w) => nearLine(w, x, y) > 0.042 && Math.hypot(w[8][0] - x, w[8][1] - y) > 0.15)) seeds.push([x, y]);
  }
  return seeds.map(([x, y], i) => {
    let cell = ell(x, y, 0.13, 0.12, 10);
    seeds.forEach(([u, v], j) => {
      if (i === j || Math.hypot(u - x, v - y) > 0.36) return;
      const [mx, my, nx, ny] = [(x + u) / 2, (y + v) / 2, u - x, v - y];
      const side = (p) => (p[0] - mx) * nx + (p[1] - my) * ny;
      const out = [];
      cell.forEach((p, k) => {
        const o = cell[(k + 1) % cell.length];
        const [a, b] = [side(p), side(o)];
        if (a <= 0) out.push(p);
        if ((a < 0 && b > 0) || (a > 0 && b < 0)) out.push(mixPt(p, o, a / (a - b)));
      });
      cell = out;
    });
    // 角を まるめて（辺の 4ぶんの 1 と 4ぶんの 3 の 点を つなぐ）すこし ちぢめる
    const soft = cell.flatMap((p, k) => { const o = cell[(k + 1) % cell.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) < 0.02 ? [mixPt(p, o, 0.5)] : [mixPt(p, o, 0.27), mixPt(p, o, 0.73)]; });
    return { x, y, pts: soft.map(([a, b]) => [x + (a - x) * 0.95, y + (b - y) * 0.95]), k: q(), a: q() * PI };
  });
}

function pomeSplit(ctx, x, y, R) {
  arils ??= makeArils();
  const T = (list) => place(list, x, y, 0, R);
  const q = seeded(5);
  const outer = T(SPLIT);
  const hole = T(HOLE);
  const move = (l, dx, dy) => l.map(([a, b, c]) => [a + dx, b + dy, ...(c ? [1] : [])]);
  // さけめの 角から 皮の 上へ のびる ほそい ひび（角で ぴたりと とまると、紙を 切りぬいた 形に 見えた）
  for (const l of [[[-0.52, -0.2], [-0.66, -0.25], [-0.71, -0.22], [-0.8, -0.27]], [[0.48, -0.27], [0.62, -0.37], [0.67, -0.36], [0.76, -0.47]]]) {
    const c = T(resample(l, 7));
    multi(ctx, [taper(c, R * 0.05, 0.2)], '#6a141a');
    multi(ctx, [taper(c.slice(0, 5).map(([a, b]) => [a + 0.2, b + 0.25]), R * 0.022, 0.1)], '#d8a860');
  }
  // めくれた 皮: 実の 上へ おちる かげ → そりかえった 赤い ふち → 皮の あつみ
  for (const [d, a] of [[1.9, 0.16], [1.1, 0.24]]) shape(ctx, move(outer, d * 0.8, d), `rgba(64,4,16,${a})`, `rgba(64,4,16,${a})`, 2.2);
  shape(ctx, outer, '#d9573c', '#7c1820', 2.7);
  shape(ctx, outer, '#d9573c', '#e8714e', 1.9);
  shape(ctx, move(outer, 0.3, 0.35), null, 'rgba(120,16,24,0.35)', 0.8);
  // 皮の あつみ: 左上の かべは かげ、右下の かべは 光が あたって あかるい（どこも 同じ 色だと 平らな シールに 見えた）
  shape(ctx, outer, lgrad(ctx, x - R * 0.5, y - R * 0.55, x + R * 0.48, y + R * 0.55, ['#a8763c', '#cf9f58', '#efcf8c', '#fdeebc', '#fff4cc']), '#9a3a22', 0.35);
  within(ctx, outer, () => {
    shape(ctx, move(outer, 0.7, 0.9), null, 'rgba(120,60,26,0.2)', R * 0.07);
    lines(ctx, resample([...HOLE, HOLE[0]], 70).map(([a, b]) => { const l = 0.03 + q() * 0.06; return T([[a, b], [a * (1 + l), b * (1 + l)]]); }), 'rgba(176,112,50,0.3)', 0.35, 'butt');
  });
  shape(ctx, hole, '#4a0412', 'rgba(150,80,40,0.6)', 0.45);
  // つぶ: ふちの つぶは 右下では 皮の 上へ すこし もり上がる。光は 左上から 入り、右下へ ぬける（右下が あかるい）。おくの しろっぽい たねが すける
  const grain = ({ x: u, y: v, pts, k, a }) => {
    const [px, py] = T([[u, v]])[0];
    const r = R * 0.085;
    const cols = k < 0.34 ? ['#ff8a80', '#ee3348', '#b80e2c', '#7a0420'] : k < 0.7 ? ['#ff7a78', '#e02440', '#a60a28', '#6c041c'] : ['#ffa294', '#f2485a', '#c41834', '#860824'];
    shape(ctx, T(pts), rgrad(ctx, px + r * 0.34, py + r * 0.4, r * 1.6, cols), 'rgba(84,2,20,0.8)', 0.32);
    shape(ctx, ell(px + r * 0.1, py + r * 0.14, r * 0.38, r * 0.22, 9, a), 'rgba(255,206,186,0.26)');
  };
  for (const o of arils) grain(o);
  // 下と 右の いくつかは 皮の きり口へ こぼれかかる（つぶが まどわくの 中に きちんと おさまると、まどや 口に 見えた）
  for (const [u, v, i, k] of [[0.06, 0.475, 9, 0.6], [0.34, 0.555, 20, 0.8], [0.43, -0.02, 26, 0.5]]) {
    const o = arils[i % arils.length];
    const pts = o.pts.map(([a, b]) => [u + (a - o.x) * 1.04, v + (b - o.y) * 1.04]);
    shape(ctx, T(pts.map(([a, b]) => [a + 0.02, b + 0.03])), 'rgba(110,40,16,0.3)');
    grain({ ...o, x: u, y: v, pts, k });
    shape(ctx, place(ell(0, 0, R * 0.021, R * 0.0095, 8, -0.8), ...T([[u - 0.03, v - 0.034]])[0]), 'rgba(255,250,246,0.88)');
  }
  // へやを 分ける うすい まく。皮の ふちに つながる ところほど ひろい
  const band = (list, k, flare = 0.085) => {
    const n = list.length - 1;
    const row = (sg) => list.map((p, i) => {
      const [a, b] = [list[Math.max(0, i - 1)], list[Math.min(n, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const h = sg * R * (0.017 + flare * (i / n) ** 5) * k;
      return [p[0] - ((b[1] - a[1]) / l) * h, p[1] + ((b[0] - a[0]) / l) * h];
    });
    return [...row(1), ...row(-1).reverse()];
  };
  const walls = WALLS.map((l) => T(resample(l, 12)));
  within(ctx, outer, () => {
    multi(ctx, walls.map((l) => band(move(l, 0.5, 0.7).slice(0, 10), 1.5, 0)), 'rgba(60,4,14,0.4)');
    walls.forEach((l, i) => {
      const [a, b] = [l[0], l[11]];
      const cols = i < 2 ? ['#f0cf8e', '#e8c484', i ? '#d8ab66' : '#b98848'] : ['#f0cf8e', '#f6dc9e', '#fbe8b2'];
      const B = band(l, 1);
      shape(ctx, B, lgrad(ctx, a[0], a[1], b[0], b[1], cols));
      for (const half of [B.slice(0, 9), B.slice(-9)]) stroke(ctx, half, 'rgba(150,84,40,0.6)', 0.28); // よこの 線だけ（先は 皮へ とけこむ）
    });
  });
  // まくに くっつく つぶの いくつかは まくの 上へ はみ出す（まくの 両はしが まっすぐ そろうと 棒に 見えた）
  const flat = WALLS.map((l) => resample(l, 9));
  for (const o of arils) if (o.k > 0.45 && flat.some((w) => nearLine(w.slice(0, 6), o.x, o.y) < 0.085)) grain({ ...o, pts: o.pts.map(([a, b]) => [o.x + (a - o.x) * 0.93, o.y + (b - o.y) * 0.93]) });
  // ぬれた 光（つぶの 左上に 1つずつ。大きさを かえ、小さい つぶには つけない）
  multi(ctx, arils.filter((o) => o.k > 0.18).map(({ x: u, y: v, k, a }) => { const [px, py] = T([[u - 0.03, v - 0.034]])[0]; return ell(px, py, R * (0.013 + k * 0.012), R * 0.0095, 8, a * 0.3 - 0.9); }), 'rgba(255,250,246,0.88)');
  // 左上の 皮の 下は くらい（つぶが おくに ある ことが 分かる）
  const shade = resample([[0.36, -0.2], [0.2, -0.38], [0.04, -0.52], [-0.12, -0.58], [-0.3, -0.58], [-0.4, -0.38], [-0.49, -0.18], [-0.48, 0.06], [-0.4, 0.26]], 30);
  within(ctx, outer, () => { for (const [w, a, k] of [[12, 0.07, 6], [10.2, 0.08, 5], [8.4, 0.08, 5], [6.8, 0.09, 4], [5.2, 0.1, 3], [3.8, 0.11, 3], [2.5, 0.12, 2], [1.3, 0.16, 1]]) stroke(ctx, T(shade.slice(6 - k, 24 + k)), `rgba(44,0,12,${a})`, w); });
}

const POME_LEAF = { pos: 0.52, fat: 0.62, slim: 0.72, veins: 6, edge: '#1f4a22', vein: 'rgba(206,230,166,0.42)', gloss: 0.08, shine: 0.2 };
const POME_TONE = [['#7cb152', '#4a8a3a', '#2f6a30'], ['#6aa24a', '#3f7c36', '#28602c'], ['#9cc25e', '#68a044', '#458238']];

const pomegranate = {
  group: 'loosestrife', level: 2, similar: ['appleTree', 'persimmon', 'figTree'],
  box: [-85, -77, 83, 66],
  draw(ctx) {
    // は 1まい: [つけね x, y, むき, 長さ, はば, 色, そり, 右左の はば]
    const lf = (x, y, ang, l, w, tone, seed, bend = 0.1, o = {}) => {
      const p = (k, d) => [x + Math.cos(ang) * l * k - Math.sin(ang) * l * d, y + Math.sin(ang) * l * k + Math.cos(ang) * l * d];
      stroke(ctx, [[x, y], p(0.12, 0)], '#6e3420', 1.5);
      stroke(ctx, [[x, y], p(0.12, 0)], '#c07a4c', 0.8);
      blade(ctx, [p(0.09, 0), p(0.4, bend * 0.5), p(0.72, bend), p(1, bend * 1.1)], w, { ...POME_LEAF, tone: POME_TONE[tone], seed, ...o });
    };
    const bark = { fill: ['#b9a58c', '#8f7862', '#5f4c3e'], edge: '#33261c' };
    const twig = (pts, w, seed) => bough(ctx, pts, w, { ...bark, seed, n: 18 });
    // うしろの は（みじかい えだの 先に 数まいずつ あつまる）
    lf(-49, -53, -2.0, 25, 8.4, 1, 1, 0.08);
    lf(-49, -53, -1.1, 27, 9, 0, 2, -0.1);
    lf(-14, -45, -2.15, 26, 8.8, 2, 3, 0.1);
    lf(-14, -45, -1.35, 28, 9.4, 0, 4, 0.08);
    lf(-13, -45, -0.6, 24, 8.4, 1, 5, -0.12, { up: 0.7 });
    lf(27, -38, -1.75, 28, 9.2, 0, 6, -0.08);
    lf(28, -38, -0.95, 29, 9.6, 2, 7, 0.1);
    lf(54, -27, -1.2, 27, 9, 1, 8, 0.12);
    lf(56, -26, -0.35, 26, 8.8, 0, 9, 0.12);
    lf(55, -25, 0.5, 25, 8.4, 2, 10, 0.1, { down: 0.72 });
    // 実の え（えだに かくれる ように 先に）
    twig([[-52, -52], [-55, -42], [-54, -30]], [3.2, 2.4, 3.6], 31);
    twig([[10, -42], [14, -32], [13, -20]], [4, 3, 4.6], 32);
    // 小さい ほうの 実: まだ われて いない。かんむりは まよこから 見える
    pome(ctx, -54, -10, 21, 1.86, 41, 0.7, 12.6, 0.37, -1, 43, 0.78);
    // 大きい 実: かんむりは 右下へ。さけめを 手前に 見せる
    pome(ctx, 14, 16, 36, 0.8, 42, 0.62, 20, 0.325, 1, 44, 0.9);
    pomeSplit(ctx, 11.5, 14, 37);
    // えだ（左上から ゆるく しなう）
    bough(ctx, [[-81, -61], [-64, -57], [-48, -53], [-30, -49], [-12, -45], [10, -42], [30, -37], [46, -31], [57, -25]], [6.6, 5.8, 6.4, 5, 5.6, 4.8, 4.2, 3.2, 2], { ...bark, wood: ['#dcc8a2', '#a48a64'], seed: 33 });
    // えだの 手前の は（実に すこし かかる 1まいだけ）
    lf(-30, -49, 0.95, 24, 8.4, 0, 11, -0.12);
    lf(-29, -49, 1.9, 21, 7.6, 2, 12, 0.1, { up: 0.74 });
  },
};

// ---------- アケビ ----------
// 細長い うすむらさきの 実は、よこに むけたり 中を 赤く したり すると 口・ソーセージ・イモムシに 見えるので、
//   太い え 1本から 2つ、まっすぐ 下へ つるす。1つは たてに 1すじ 大きく われて、あつい 皮の へりが 左右へ めくれる。
//   もう 1つは われはじめ（ほそい すきまから 白い 中みが のぞく）。色は つやの ない うすむらさきに 白い こな（ナスの こい むらさきと 光を つけない）
// 中み: あつい 皮の うちがわに しずんで つまった、白く すきとおる やわらかい ところ。たくさんの 黒っぽい たねが ぼんやり すける（くっきりした 黒い つぶに すると ドラゴンフルーツに 見えた）
// は: ながい えの 先から 5まいの 小さな はが、てのひらの ように 出る。1まいごとに みじかい えが あり、先が すこし くぼむ
// つる: まきひげは ない。つるが 自分で ほかの えだに まきつく

const AKEBI = [[98, 70, 100], [138, 106, 140], [174, 142, 172], [202, 176, 198], [230, 212, 222]];
// 皮の こな・しみ・点
function akebiSkin(ctx, out, at, seed, n) {
  const q = seeded(seed);
  within(ctx, out, () => {
    for (let i = 0; i < 9; i++) { const p = at(q(), -0.8 + q() * 1.6); glow(ctx, p[0], p[1], 3 + q() * 4, 4 + q() * 6, i % 2 ? '240,232,240' : '116,84,120', 0.2); }
    const [brown, pale] = [[], []];
    for (let i = 0; i < n; i++) { const p = at(0.04 + q() * 0.92, -0.96 + q() * 1.92); (i % 3 ? brown : pale).push(ell(p[0], p[1], 0.16 + q() * 0.32, 0.14 + q() * 0.16, 6, q() * 3)); }
    multi(ctx, brown, 'rgba(110,72,70,0.5)');
    multi(ctx, pale, 'rgba(246,238,242,0.55)');
  });
}

// えの つけねの 茶みどりと、皮の うすい 茶いろの むら（こい むらさき 1色だと ナスや サツマイモに 見えた）
const akebiTone = (f) => (u, v, k) => mix3(ramp(AKEBI, 0.16 + 0.8 * Math.max(0, k)), mix3([176, 164, 112], [190, 158, 132], clamp(u * 4)), 0.5 * clamp(1 - u * 5) + 0.16 * (0.5 + 0.5 * Math.sin(u * 9 + v * 4 + f)));

// もう 1つの 実: われはじめた ところ。まっすぐな すじの まんなかが ほそく あいて 白い 中みが のぞく（ぜんぶ とじて いると ナスに 見えた）
function akebiShut(ctx, x, y, ang, L, W, seed) {
  const q = seeded(seed);
  const p1 = q() * 6;
  const S = solid(place([[0, 0], [L * 0.3, W * 0.1], [L * 0.65, W * 0.06], [L, -W * 0.2]], x, y, ang), W, [0.46, 0.7, 0.87, 0.96, 1, 1, 0.98, 0.93, 0.85, 0.74, 0.6], (u, lon) => 1 + 0.022 * Math.sin(u * 8 + p1 + lon) + 0.014 * Math.sin(u * 17 + lon * 2), [0.06, 0.14]);
  paintSolid(ctx, S, akebiTone(1), '#6a5068', { nu: 10, nv: 13, edgeW: 0.42 });
  akebiSkin(ctx, S.out, S.at, seed + 1, 70);
  const seam = (u) => -0.04 + 0.05 * Math.sin(u * 5);
  const line = Array.from({ length: 14 }, (_, i) => S.at(0.05 + i * 0.071, seam(0.05 + i * 0.071)).slice(0, 2));
  curves(ctx, [line], 'rgba(92,62,92,0.6)', 0.5);
  const slit = (g) => {
    const row = (sg) => Array.from({ length: 9 }, (_, i) => { const u = 0.26 + (i / 8) * 0.6; return S.at(u, seam(u) + sg * g * Math.sin((i / 8) * PI) ** 0.8).slice(0, 2); });
    return [...row(-1), ...row(1).reverse().slice(1, -1)];
  };
  shape(ctx, slit(0.38), lgrad(ctx, ...xy(S.at(0.5, -0.31)), ...xy(S.at(0.5, 0.23)), ['#eddcd8', '#fff8ec', '#f3e4dc', '#dcc6d0']), 'rgba(112,82,104,0.7)', 0.32); // あつい 皮の きり口
  shape(ctx, slit(0.25), lgrad(ctx, ...xy(S.at(0.5, -0.29)), ...xy(S.at(0.5, 0.21)), ['#b7a4ae', '#ece6e2', '#ffffff', '#f6f3ee']), 'rgba(120,92,112,0.6)', 0.28);
  // すきまの おくにも たねが うすく すける
  const pip = [[0.4, 0.0], [0.49, -0.1], [0.52, 0.09], [0.6, -0.02], [0.66, -0.13], [0.73, 0.05], [0.77, -0.06]].map(([u, v]) => [...xy(S.at(u, seam(u) + v)), ang + (q() - 0.5) * 0.6]);
  for (const [m, a] of [[1.5, 0.12], [1, 0.24]]) multi(ctx, pip.map(([a0, b0, t]) => ell(a0, b0, 1.1 * m, 0.55 * m, 9, t)), `rgba(84,68,72,${a})`);
  return S;
}

// ひらいた 実。点は「えの つけね = (0,0)、下が +y、長さ 62」の 大きさで 書く。
// 実は 1つの ふくらんだ さや。そこに たての われめが 1すじ 入り、あつい 皮の ふちが 左右へ めくれて 中みが 見える。
// 皮を 2まいの ほそながい 板に 分けて 下まで はなすと、はねの ある むしや まゆ、むいた バナナに 見えたので、下の はしは まるく とじ、
// われめの つづきを みじかい すじで 見せる（白い 三角の きれこみは、はさみで 切った あとに 見えた）
// 左右は そろえない（きっちり 同じ アーモンドの 形に あけると、目や たてに 見えた）
const LIP_L = [[0.9, 4, 1], [-4.2, 9], [-10.6, 17], [-14, 28], [-14.4, 39], [-10.6, 49.6], [-3.6, 56.8], [2, 58.4, 1]];
const LIP_R = [[6.4, 8], [12, 15], [16.4, 26], [17, 38], [13.4, 48.6], [7, 56]];
// 皮の 見える はばは 左右・上下で かえる（どこも 同じ はばだと、きちんと 切りぬいた まどに 見えた）
const GAPE_L = [[0.8, 9, 1], [-3.2, 12.6], [-7.4, 19], [-9.7, 27], [-9.2, 36], [-6.6, 45], [-2.4, 51], [1.8, 54.2, 1]];
const GAPE_R = [[3.6, 12.4], [6.6, 18.4], [9.8, 25.4], [12.5, 34], [12.2, 42], [8, 49.4]];
const back = (l) => l.slice().reverse();
// 中みに すける たねの 場所（ひらいた 所の 中に ふぞろいに まく。いつも 同じ なので 1回だけ 計算する）
const CAVE_RING = resample([...GAPE_L.map(xy), ...back(GAPE_R), xy(GAPE_L[0])], 40);
let akebiSeeds = null;
function makeAkebiSeeds() {
  const q = seeded(22);
  const put = [];
  for (let i = 0; i < 1500 && put.length < 84; i++) {
    const [x, y] = [-9.5 + q() * 21.5, 11 + q() * 42];
    if (put.some((p) => Math.hypot(p.x - x, (p.y - y) * 0.72) < 2.35)) continue;
    if (!inPoly(CAVE_RING, x, y) || nearLine(CAVE_RING, x, y) < 1.4) continue;
    // deep = すける こさ。上は 白い ところが あつく、下ほど すけて 見える
    put.push({ x, y, e: 1.25 + q() * 0.45, f: 0.66 + q() * 0.2, t: PI / 2 + (x - 1) * 0.04 + (q() - 0.5) * 0.7, deep: 0.5 * q() + 0.5 * clamp((y - 14) / 34) });
  }
  // まんなかは たねを まばらに して、白い 中みの ふくらみを 見せる（すみまで 同じ こさで ならぶと ドラゴンフルーツに 見えた）
  const thin = seeded(5);
  return put.filter((p) => thin() > 0.86 - 0.86 * Math.hypot((p.x + 0.6) / 8, (p.y - 29) / 16));
}
function akebiOpen(ctx, x, y, ang, k, seed) {
  const T = (l) => place(l, x, y, ang, k);
  const P = ([a, b]) => T([[a, b]])[0];
  const body = solid(T([[0, 0], [-1.4, 20], [-0.6, 42], [2, 63]]), 38.6 * k, [0.32, 0.58, 0.79, 0.92, 0.985, 1, 0.985, 0.93, 0.83, 0.7, 0.55], (u, lon) => 1 + 0.02 * Math.sin(u * 7 + 2 + lon * 2) + 0.012 * Math.sin(u * 15 + lon), [0.05, 0.16]);
  paintSolid(ctx, body, akebiTone(3), '#6a5068', { nu: 9, nv: 14, edgeW: 0.45 });
  akebiSkin(ctx, body.out, body.at, seed + 3, 110);
  // めくれた あつい 皮: そとがわは 実と 同じ うすむらさきで まるく もり上がり、うちがわの きり口は クリームいろ
  const lip = [...LIP_L, ...back(LIP_R)];
  const rim = T(lip);
  const cave = T([...GAPE_L, ...back(GAPE_R)]);
  within(ctx, body.out, () => { for (const d of [0.6, 1.4]) shape(ctx, rim.map(([a, b, c]) => [a + d * k, b + d * 1.2 * k, ...(c ? [1] : [])]), 'rgba(70,42,76,0.15)'); });
  shape(ctx, rim, lgrad(ctx, ...P([-14, 26]), ...P([17, 38]), ['#e6d6e4', '#cdb4cc', '#c4a8c4', '#d8c2d6', '#b698b6']), 'rgba(100,72,100,0.8)', 0.42);
  const cut = T(lip.map(([a, b, c], i) => { const [cx, cy] = [1.1, 30.5]; const m = i && i !== 7 ? 0.905 : 0.955; return [cx + (a - cx) * m, cy + (b - cy) * m, ...(c ? [1] : [])]; }));
  shape(ctx, cut, lgrad(ctx, ...P([-13, 26]), ...P([15, 36]), ['#eadbd6', '#f8efe2', '#fffaf0', '#fbf2e4', '#eddfd8']), 'rgba(150,120,142,0.5)', 0.28);
  // 中み: 皮の うちがわ いっぱいに つまった、白く すきとおる ぬれた ゼリーの ような ところ。りんかくの 線を 引いて ほそながい 1つの ものに すると、
  // さやの 中の まゆや イモムシに 見えたので、線は 引かず、まわりを ふちの かげで しずませて 皮へ とけこませる
  shape(ctx, cave, rgrad(ctx, ...P([-1.6, 24]), 34 * k, ['#ffffff', '#fdfcf6', '#f6f3ea', '#e6e0dc', '#c9bcc3']), 'rgba(120,92,114,0.75)', 0.4);
  within(ctx, cave, () => {
    // たねは 白い 中みの おくに びっしり あり、ぼんやり すける: 1つぶを 大きく うすい → 小さく こい の 3かい かさねて ふちを ぼかす。
    // ならびは ふぞろいに（たてや よこに そろうと ふしの ある むしに、くっきり 黒いと ドラゴンフルーツに 見えた）
    akebiSeeds ??= makeAkebiSeeds();
    const halo = [[], [], [], []];
    for (const { x: a, y: b, e, f, t, deep } of akebiSeeds) {
      const [cx, cy] = P([a, b]);
      const drop = (m) => place([[-e, 0], [-e * 0.4, -f * 0.85], [e * 0.45, -f], [e, 0], [e * 0.45, f], [-e * 0.4, f * 0.85]], cx, cy, ang + t, m * k);
      [[0, 1.5], [0.3, 1.24], [0.42, 1], [0.66, 0.7]].forEach(([from, m], i) => { if (deep >= from) halo[i].push(drop(m)); });
    }
    multi(ctx, halo[0], 'rgba(124,110,112,0.1)');
    multi(ctx, halo[1], 'rgba(98,84,88,0.13)');
    multi(ctx, halo[2], 'rgba(74,58,60,0.24)');
    multi(ctx, halo[3], 'rgba(50,36,38,0.4)');
    // たねの 上に かぶさる 白い すきとおった まく: たてに ゆるく ふくらむ（ところどころ あつくて たねが かすむ）
    for (const [a, b, rx, ry, al] of [[-1.6, 21, 6, 12, 0.6], [2.6, 34, 4.4, 15, 0.42], [-4.6, 39, 3.4, 9, 0.36], [7, 26, 2.6, 8, 0.4], [6.6, 44, 3, 6, 0.3]]) glow(ctx, ...P([a, b]), rx * k, ry * k, '255,255,255', al);
    // 右下の てりかえし と、ふちの かげ（左上の 皮の 下ほど こい。中みが おくに しずんで 見える）
    for (const [w, al] of [[7, 0.07], [4.8, 0.09], [2.8, 0.12], [1.3, 0.18]]) stroke(ctx, cave.map(([a, b, c]) => [a + 0.5 * k, b + 0.7 * k, ...(c ? [1] : [])]), `rgba(84,60,88,${al})`, w * k);
    for (const [w, al] of [[8, 0.08], [5, 0.1], [2.6, 0.14]]) stroke(ctx, T([[5, 11.4], [0.9, 8.4], [-3.6, 13], [-7.6, 21], [-9.4, 31], [-8.4, 40]]), `rgba(70,46,76,${al})`, w * k);
    // ぬれた 光（ほそく とぎれた すじ。まるい 光を ならべると たまごに 見える）
    multi(ctx, [[[-3.4, 17.6], [-5.6, 21.6], [-6.8, 25.6]], [[-7.2, 28.6], [-7.5, 31], [-7.4, 33]], [[2.4, 14.6], [4.6, 17.6], [6, 20.4]], [[8.4, 30], [8.8, 33.6], [8.6, 37]]].map((l) => taper(resample(T(l), 7), 0.7 * k, 0.1)), 'rgba(255,255,255,0.75)');
  });
  // めくれた ふちの まるみ（とぎれた 光）と、上下へ つづく われめの すじ
  curves(ctx, [T([[-9.6, 16.6], [-12.6, 24.6], [-13.3, 32]]), T([[12.6, 17], [15.4, 25], [15.9, 32]])], 'rgba(255,250,255,0.55)', 0.7 * k);
  multi(ctx, [taper(resample(T([[1.3, 57.6], [2, 60], [2.1, 62.4]]), 6), 0.95, 0.25), taper(resample(T([[0.9, 4.2], [0.5, 2.2], [0, 0.6]]), 6), 0.8, 0.3)], 'rgba(76,48,78,0.8)');
}


const AKEBI_TONE = [['#a5cb6e', '#74a950', '#4d863e'], ['#93bd62', '#649a48', '#427838'], ['#b7d482', '#88b65c', '#5c9146']];
// 5まいの は。(x, y) = えの 先（5まいの つけね）、ang = まんなかの 1まいの むき、L = いちばん 長い 1まいの 長さ
function akebiLeaf(ctx, node, x, y, ang, L, tone, seed, o = {}) {
  const q = seeded(seed);
  const m = mixPt(node, [x, y], 0.5);
  const sag = o.sag ?? 0.1;
  const pet = [node, [m[0] - (y - node[1]) * sag, m[1] + (x - node[0]) * sag], [x, y]];
  stroke(ctx, pet, '#4f6a34', 1.9);
  stroke(ctx, pet, '#a9c078', 1.05);
  const list = [[-2.15, 0.7], [2.2, 0.72], [-1.12, 0.92], [1.1, 0.9], [0, 1]];
  list.forEach(([d, k], i) => {
    const a = ang + d * (o.fan ?? 1) + (q() - 0.5) * 0.16;
    const l = L * k * (0.95 + q() * 0.1);
    const w = l * (0.46 + q() * 0.05);
    const b = (q() - 0.5) * 0.16;
    const p = (t, h) => [x + Math.cos(a) * l * t - Math.sin(a) * l * h, y + Math.sin(a) * l * t + Math.cos(a) * l * h];
    stroke(ctx, [[x, y], p(0.17, 0)], '#4f6a34', 1.3);
    stroke(ctx, [[x, y], p(0.17, 0)], '#a9c078', 0.7);
    const side = q() < 0.5 ? { up: 1, down: 0.84 + q() * 0.12 } : { up: 0.84 + q() * 0.12, down: 1 };
    blade(ctx, [p(0.13, 0), p(0.42, b * 0.5), p(0.72, b), p(1, b * 1.2)], w, { pos: 0.56, fat: 0.72, slim: 0.6, notch: 0.035, veins: 5, tone: AKEBI_TONE[(tone + (i === 1 ? 1 : 0)) % 3], edge: '#33602c', vein: 'rgba(222,238,184,0.44)', gloss: 0.12, seed: seed * 7 + i, ...side });
  });
  disc(ctx, x, y, 1.1, '#8fae62', '#4f6a34', 0.35);
}

// ほそい つる 1本（右の 切り口 → えだに まきつく → 左の 先）。いくつかの 線に 分けて 描くと、短い 棒を えだに のせた ように
// 見えたので、1本の 曲線を 作って から「えだの むこう」と「手前」の ところだけを 描きわける。
// ctrl = [[x, y, 太さ, 手前か(1/-1)], …]。返す: draw(from, to) は その あいだを ぬる（はしに ふちの 線を 引かない）
function rope(ctx, ctrl) {
  const c = [];
  for (let i = 0; i < ctrl.length - 1; i++) for (let k = 0; k < 7; k++) {
    const g = (j) => ctrl[Math.max(0, Math.min(ctrl.length - 1, i + j))];
    const t = k / 7;
    const f = (m) => 0.5 * (2 * g(0)[m] + (g(1)[m] - g(-1)[m]) * t + (2 * g(-1)[m] - 5 * g(0)[m] + 4 * g(1)[m] - g(2)[m]) * t * t + (3 * g(0)[m] - g(-1)[m] - 3 * g(1)[m] + g(2)[m]) * t ** 3);
    c.push({ x: f(0), y: f(1), w: lerp(g(0)[2], g(1)[2], t), z: lerp(g(0)[3], g(1)[3], t) });
  }
  const n = c.length;
  c.forEach((p, i) => {
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(n - 1, i + 1)]];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.n = [-(b.y - a.y) / l, (b.x - a.x) / l];
    p.lit = p.n[0] * -0.5 + p.n[1] * -0.86; // 左上の 光が どちらの ふちに あたるか（まがっても なめらかに かわる）
  });
  const at = (p, v) => [p.x + p.n[0] * p.w * 0.5 * v, p.y + p.n[1] * p.w * 0.5 * v];
  const draw = (i0, i1) => {
    const l = c.slice(Math.max(0, i0), Math.min(n, i1 + 1));
    const band = (v0, v1) => [...l.map((p) => at(p, v0(p))), ...l.slice().reverse().map((p) => at(p, v1(p)))].map((p, i, a) => (i === 0 || i === a.length - 1 || i === l.length - 1 || i === l.length ? [...p, 1] : p));
    shape(ctx, band(() => -1, () => 1), '#94694a');
    shape(ctx, band((p) => -p.lit * 0.95, (p) => -p.lit * 0.95 + (p.lit > 0 ? 0.75 : -0.75)), 'rgba(52,28,14,0.42)');
    shape(ctx, band((p) => p.lit * 0.75, (p) => p.lit * 0.75 - (p.lit > 0 ? 0.6 : -0.6)), 'rgba(232,196,156,0.5)');
    curves(ctx, [l.map((p) => at(p, 0.1)), l.filter((_, i) => i % 9 < 6).map((p) => at(p, p.lit * 0.1 - 0.3))], 'rgba(60,34,18,0.22)', 0.3);
    for (const v of [-1, 1]) curves(ctx, [l.map((p) => at(p, v))], '#38231a', 0.42);
  };
  return { c, draw, end: { up: [at(c[0], -1)], down: [at(c[0], 1)], c: [[c[0].x, c[0].y], [c[1].x, c[1].y], [c[2].x, c[2].y]] } };
}

// えだの まわりを まわる ところの 点。axis = えだの 芯（右 → 左）、phi0〜phi1 = まわる 角度、A = 芯からの はなれ
function coilPts(axis, phi0, phi1, A, w0, w1) {
  const n = Math.round((phi1 - phi0) / (PI / 6));
  const c = resample(axis, n + 1);
  return c.map(([x, y], i) => {
    const phi = lerp(phi0, phi1, i / n);
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(n, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = A * Math.sin(phi) * lerp(1, 0.86, i / n);
    // 右 → 左へ すすむので、(b-a) の 右手が 上
    return [x - ((b[1] - a[1]) / l) * h, y + ((b[0] - a[0]) / l) * h, lerp(w0, w1, i / n), Math.cos(phi)];
  });
}

const akebiVine = {
  group: 'akebia', level: 2, similar: ['eggplant', 'figTree', 'cacao'],
  box: [-94, -88, 96, 60],
  draw(ctx) {
    const branch = [[-6, -44], [-26, -42], [-46, -42.5], [-66, -39], [-88, -35]];
    // つる（はの えの 出る ふしは すこし ふとい）: 右から きて、えだの 下から 手前へ 出て 3回 まわり、先は えだを はなれて 上へ のびる
    const coil = coilPts([[-18, -42], [-34, -42.2], [-48, -42.3], [-62, -40], [-76, -37.4]], -PI / 2, PI * 4.5, 4.7, 3.5, 2.1);
    const V = rope(ctx, [[91, -46, 4.6, 1], [72, -39, 4.7, 1], [60, -36.4, 4.5, 1], [52, -35.4, 4.5, 1], [48.4, -35.2, 5.9, 1], [45, -35.4, 4.5, 1], [38, -36.2, 4.4, 1], [31, -36.9, 4.5, 1], [28, -37.1, 5.8, 1], [25, -37.3, 4.4, 1], [16, -38, 4.3, 1], [6, -38.2, 4.2, 1], [-1, -37.6, 4.2, 1], [-5, -37, 4.2, 1], [-8, -36.6, 5.3, 1], [-11, -36.5, 4, 1], [-14.6, -36.8, 3.7, 1], ...coil, [-78.6, -42.4, 2.1, 1], [-81.4, -45.4, 2, 1], [-83.6, -50, 1.8, 1], [-84.4, -56, 1.6, 1], [-83, -63, 1.35, 1], [-86, -71, 1, 1], [-91, -74, 0.8, 1]]);
    const near = (x, y) => { const p = V.c.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)); return [p.x, p.y]; }; // つるの まんなかの 点（はの えは ここから 出して つるの 下に かくす）
    // むこうの は
    akebiLeaf(ctx, near(-31, -47), -38, -60, -1.75, 30, 1, 11, { sag: -0.1 });
    akebiLeaf(ctx, near(28, -37), 34, -57.5, -1.35, 32, 0, 12);
    akebiLeaf(ctx, near(-8, -36), -56, -6, 2.55, 34, 0, 13, { sag: -0.22 });
    akebiLeaf(ctx, near(48, -36), 62, -9, 0.75, 35, 2, 14, { sag: 0.16 });
    // 太い え 1本から 2つの 実が さがる（枝分かれを 先に 描き、え の 下に かくす）
    const st = { fill: ['#c3b48e', '#99865e', '#6c5c40'], edge: '#463a28' };
    // （まっすぐ 同じ 太さの ふたまたに すると くだに 見えたので、べつの 高さから 分かれ、ゆるく しなって 実の 前で ふくらむ）
    vine(ctx, [[4.4, -27], [8.6, -23.6], [14.8, -20], [18.8, -14], [19.8, -6]], [3.6, 2.7, 2.6, 3, 5], { n: 18, ...st });
    vine(ctx, [[1.6, -37], [4, -31], [2.6, -24.6], [-3.6, -18.4], [-8.6, -13], [-10.4, -5]], [4.4, 3.3, 3.5, 2.8, 3.2, 5.6], { n: 24, ...st });
    akebiShut(ctx, 19.6, -8, PI / 2 - 0.2, 50, 22.5, 21);
    akebiOpen(ctx, -10.8, -7.4, 0.07, 1, 22);
    // かれえだに まきつく つる: 1本を ぜんぶ 描き（むこうがわ）→ えだ → 手前の ところだけ もう いちど なぞる
    V.draw(0, V.c.length);
    const dead = snake(branch.slice().reverse(), [7, 6.4, 6, 5, 2.6], 44);
    for (const p of V.c.filter((p, i) => i % 3 === 0 && p.z < 0)) disc(ctx, p.x, p.y, p.w * 0.5, 'rgba(40,22,10,0.13)'); // えだの きわで つるが すこし くらく なる
    bough(ctx, branch.slice().reverse(), [7, 6.4, 6, 5, 2.6], { fill: ['#d0c6b2', '#a89c88', '#776c5c'], edge: '#4a4034', marks: 'rgba(250,244,230,0.5)', wood: ['#e6dabc', '#ae9a78'], seed: 25 });
    const fronts = [];
    V.c.forEach((p, i) => { if (p.z >= -0.12) { const l = fronts[fronts.length - 1]; if (l && l[1] === i - 1) l[1] = i; else fronts.push([i, i]); } });
    within(ctx, dead.outline, () => fronts.forEach(([a, b], k) => curves(ctx, [V.c.slice(k ? a : 28, b + 1).map((p) => [p.x + 1.2, p.y + 1])], 'rgba(40,24,12,0.3)', 2.8)));
    for (const [a, b] of fronts) V.draw(a, b);
    cutEnd(ctx, V.end, ['#dcc096', '#a07a50'], '#38231a');
  },
};

// ---------- カラスウリ ----------
// 糸の ように ほそい つるに、つるつるの 朱色の たまごが べつべつの 高さで さがる。
// カキの 4まいの へた・キウイの 毛と ふとい えだ・トマトの ほしの へたは どれも ない ので、実の 上は ほそい えが つく だけ、下に 小さな かれた 先だけを 描く。
// は: 実と 同じ くらいの 大きさの、あさく 3〜5つに 分かれた つやの ない は（秋なので 1まいは きいろい）。つけねから まきひげ

const CROW_ENV = [[0, 1.04], [0.14, 0.97], [0.32, 0.81], [0.5, 0.72], [0.72, 0.84], [0.88, 0.9], [1.08, 0.8], [1.34, 0.7], [1.6, 0.75], [1.9, 0.78], [2.25, 0.74], [2.55, 0.66], [2.78, 0.5], [2.98, 0.22]];
const envAt = (list, x) => {
  let i = 0;
  while (i < list.length - 2 && list[i + 1][0] < x) i++;
  const [[a, u], [b, v]] = [list[i], list[i + 1]];
  return lerp(u, v, clamp((x - a) / (b - a)));
};
// ふちは こまかい あさい 歯（とがらせすぎると キュウリの はに なる）
const crowHalfOf = (env, bite = 0.955) => (q, sg) => {
  const out = [];
  for (let k = 0; k <= 17; k++) {
    const th = k ? ((k + (q() - 0.5) * 0.36) / 17) * 2.95 : 0;
    const no = th - 0.09;
    if (k) out.push(pol(sg * no, envAt(env, no) * (bite - q() * 0.03)));
    out.push(pol(sg * th, envAt(env, th) * (1.0 + q() * 0.03), k === 0 || k % 3 === 0));
  }
  return out;
};
const CROW_LEAF = { half: crowHalfOf(CROW_ENV, 0.985), mains: [[0, 0.95, [0.32, 0.5, 0.7]], [0.84, 0.88, [0.36, 0.58]], [1.72, 0.76, [0.38, 0.62]]], edge: '#4a6a34', vein: '226,234,186', dark: '30,50,16', mainW: 1.25, subW: 0.38, veinA: 0.92, veinL: 0.44, puff: 0.12 };
const CROW_TONE = [['#a3bd6c', '#7d9d50', '#5c7e3e'], ['#8fae60', '#6b8f49', '#4c723a'], ['#e6d684', '#cdb657', '#a8893c']];

const CROW_RED = [[112, 20, 12], [170, 36, 18], [214, 60, 26], [238, 96, 44], [250, 146, 88], [255, 190, 142]];
const CROW_PROF = [0.84, 0.94, 0.99, 1, 0.97, 0.91, 0.83]; // りょうはしは だ円の まるみで とじる（たいらに 切ると たるに 見えた）
// 実 1つ。(x, y) = えの つく 所、lean = かたむき
// o = { ripe: えの まわりの オレンジの こさ, hx・hy・hs: 光の だまりの 場所と 大きさ, sag: 下ぶくれ }
function crowFruit(ctx, x, y, lean, L, W, seed, { ripe = 0.34, hx = 0.38, hy = 0.3, hs = 1, prof = CROW_PROF, bow = 0.03 } = {}) {
  const q = seeded(seed);
  const p1 = q() * 6;
  const S = solid(place([[0, 0], [L * 0.34, W * bow * 0.7], [L * 0.68, 0], [L, -W * bow]], x, y, PI / 2 + lean), W, prof, (u, lon) => 1 + 0.012 * Math.sin(u * 5 + p1 + lon), [0.46, 0.5]);
  paintSolid(ctx, S, (u, v, k) => mix3(ramp(CROW_RED, 0.1 + 0.78 * Math.max(0, k)), [248, 172, 66], ripe * clamp(1 - u * (1.8 + 2.8 * (1 - ripe)))), '#7a1c0c', { edgeW: 0.42, nv: 20 });
  within(ctx, S.out, () => {
    // つるつるの 皮: まどの ような 白い 四角では なく、ひろく ぼんやりした 光と 下の てりかえし
    const g = S.at(hy, hx);
    glow(ctx, g[0], g[1], W * 0.25 * hs, L * 0.2 * hs, '255,226,196', 0.4);
    glow(ctx, g[0] - W * 0.03, g[1] - L * 0.03, W * 0.1 * hs, L * 0.11 * hs, '255,248,236', 0.2);
    // 右下の てりかえしは ひろく うすい オレンジ（白い 点に すると プラスチックに 見えた）
    const c = S.at(0.5, 0);
    edgeShade(ctx, c[0] - W * 0.12, c[1] - L * 0.07, W * 0.56, L * 0.53, '255,132,66', 0.34, 0.76, 1.12);
    const top = S.at(0.02, 0);
    glow(ctx, top[0], top[1], W * 0.2, W * 0.13, '96,60,16', 0.45);
    // すじは えの まわりの みじかい きいろい ぼかしだけ。下まで とおる しまに すると、ちょうちん・かざりの たまご・カボチャに 見えた
    multi(ctx, [-0.74, -0.46, -0.2, 0.1, 0.36, 0.62].map((v0) => { const v = v0 + (q() - 0.5) * 0.14; const e = 0.2 + q() * 0.2; return taper([0.03, 0.1, e * 0.6, e].map((u) => S.at(u, v).slice(0, 2)), 1.9, 0.2); }), `rgba(255,196,104,${0.2 + ripe * 0.35})`);
    // 皮の こまかい 点と、すれた あと（つるつるの つくりものに 見えない ように）
    const spot = [];
    for (let i = 0; i < 46; i++) { const p = S.at(0.06 + q() * 0.9, -0.92 + q() * 1.84); spot.push([p[0], p[1], 0.12 + q() * 0.16]); }
    dotsOf(ctx, spot, 'rgba(255,214,150,0.5)');
    for (let i = 0; i < 4; i++) { const p = S.at(0.3 + q() * 0.6, -0.7 + q() * 1.5); glow(ctx, p[0], p[1], 2 + q() * 2.4, 2.6 + q() * 3, i % 2 ? '196,44,16' : '255,150,70', 0.16); }
  });
  // 下の かれた 先（花の あと）
  const t = S.at(1, 0);
  // （くっきりした 小さな くぎに すると、あとから さした ように 見えたので、皮の 先が 茶いろに しなびて そのまま とがる ように する）
  within(ctx, S.out, () => glow(ctx, t[0], t[1], W * 0.17, W * 0.13, '92,44,14', 0.7));
  shape(ctx, place([[-0.7, -1.7], [0.2, -0.95], [1.2, -0.5], [2, 0.1, 1], [1.1, 0.55], [0.2, 0.95], [-0.7, 1.7], [-1.1, 0]], t[0], t[1], PI / 2 + lean), '#7c4a22');
  return S;
}

const CROW_VINE = { fill: ['#c8cc8a', '#98a45a', '#6a7a3c'], edge: '#46542a', edgeW: 0.34 };
const crowThread = (ctx, pts, w = 1.7, n = 40) => vine(ctx, pts, [w, w * 1.12, w * 0.94, w * 1.06, w * 0.9], { ...CROW_VINE, n });
const crowCurl = { w: 1.25, tone: ['#5c6e30', '#b6c072'] };

const crowGourd = {
  group: 'fieldGourd', level: 2, similar: ['persimmon', 'kiwifruit', 'calabash'],
  box: [-99, -96, 117, 61],
  draw(ctx) {
    // つる（糸の ように ほそい）は 左上から 右下へ ななめに おりて、先で はねあがる。よこ 1本の 線に 実を ならべると かざりの ひもに
    // 見えたので、実の 高さを 大きく かえ、実と 実の あいだに 大きな はを はさむ。ア〜エ = ふし（は・まきひげ・実の えは みな ふしから 出る）
    const V = [[-93, -52], [-84, -63], [-72, -66], [-60, -61], [-47, -51], [-33, -44], [-18, -42], [-3, -43], [11, -41], [24, -34], [35, -23], [47, -12], [60, -6], [72, -6.4], [83, -10], [91, -9.6]]; // 右の はしは きいろい はの 下を とおり、そのまま まきひげに なる（はに かさねると、えと つるが もつれて 見えた）
    const [A, B, C, D, E] = [V[3], V[5], V[8], V[12], V[14]]; // ふし
    // はの えは はの くぼみ（脈の あつまる 所）から ふしまで。先に 描いて、もとを つるの 下に かくす
    const lf = (node, base, ang, R, tone, seed, o = {}) => {
      const m = mixPt(node, base, 0.5);
      const bend = o.sag ?? 0.12;
      wideLeaf(ctx, base[0], base[1], ang, R, { ...CROW_LEAF, tone: CROW_TONE[tone], seed, ...o });
      vine(ctx, [node, [m[0] + (base[1] - node[1]) * bend, m[1] - (base[0] - node[0]) * bend], base], [2.1, 1.6, 1.5], { ...CROW_VINE, n: 16 });
    };
    lf(C, [22, -57], -1.18, 35, 0, 41, { up: 0.96, down: 0.86, bend: 0.08, sag: 0.14 });
    lf(B, [-24, -22], 1.5, 38, 1, 42, { up: 0.86, down: 0.96, bend: -0.1, sag: -0.14 });
    lf(E, [87, -35], -1.0, 27, 2, 43, { up: 0.74, down: 0.94, bend: 0.14, edge: '#8a7030', vein: '250,240,190', dark: '96,66,16', blush: [[0.8, 0.3, 0.4, '150,100,40', 0.35], [0.5, -0.6, 0.35, '142,150,60', 0.4], [0.1, 0.6, 0.3, '150,104,44', 0.3]] });
    // まきひげ（ふしの 中から 出し、はや 実から はなして 白い ところへ のばす）
    tendril(ctx, -90, -56, 2.0, { lead: 11, loops: 2.6, r: 3.3, turn: -1, ...crowCurl }); // つるの 先
    tendril(ctx, A[0], A[1], -1.0, { lead: 16, loops: 3.4, r: 3.8, turn: 1, ...crowCurl });
    tendril(ctx, D[0], D[1], -1.75, { lead: 14, loops: 2.8, r: 3.4, turn: 1, ...crowCurl });
    tendril(ctx, 90.4, -9.7, 0.62, { lead: 9, loops: 2.2, r: 3.1, turn: -1, ...crowCurl });
    // 実の え（1つずつ べつの ふしから）
    const hang = (pts) => vine(ctx, pts, [1.7, 1.3, 1.5, 2.6], { ...CROW_VINE, n: 16 });
    hang([A, [-65, -52], [-70, -44], [-69, -34]]);
    hang([C, [15, -31], [22, -22], [22.4, -10]]);
    hang([D, [57, 2], [61, 9], [61, 19]]);
    // 実は 形も 光も 1つずつ ちがえる（同じ 実を 3つ ならべると、はんこや プラスチックの たまごに 見えた）
    crowFruit(ctx, -69, -35, 0.1, 46, 30, 51, { ripe: 0.3, hx: 0.42, hy: 0.32 });
    crowFruit(ctx, 22.4, -11, -0.06, 47, 33.5, 52, { ripe: 0.2, hx: 0.3, hy: 0.27, hs: 1.2, prof: [0.8, 0.91, 0.98, 1, 0.99, 0.94, 0.86] });
    crowFruit(ctx, 61, 18, -0.2, 42, 26, 53, { ripe: 0.62, hx: 0.5, hy: 0.36, hs: 0.78, prof: [0.78, 0.9, 0.98, 1, 0.98, 0.92, 0.84], bow: 0.07 });
    crowThread(ctx, V, 1.9, 84);
    for (const [x, y] of [A, B, C, D, E]) shape(ctx, ell(x, y, 1.7, 1.35, 10), '#a9b26a', '#5a6a34', 0.3); // ふしの ふくらみ
  },
};

// 2まいめ: 夏の 夜に さいた 白い 花。5まいの 花びらの ふちが ほそい 糸に 分かれ、先で まるまりながら レースの ように ひろがる。
// 糸を まっすぐ 同じ 長さで ならべると 雪の けっしょうや クモに、まるく そろえると しきものに 見えるので、
// 糸は 花びらの ふちから 枝分かれさせ、長さ・まがり・先の まき方を ばらばらに する。
// 白い 糸が 白い 紙に 出ると、かげだけの しみに 見えたので、糸の 先まで かならず こい みどりの はの 中に おさめる（inside で たしかめ、はみ出す 糸は みじかく する）
function laceThreads(x, y, ang, len, w, q, depth, out) {
  const n = 10;
  const pts = [[x, y]];
  const turn = (q() < 0.5 ? -1 : 1) * (0.4 + q() * 1.1);
  const curl = (0.8 + q() * 2.4) * (q() < 0.72 ? Math.sign(turn) : -Math.sign(turn)); // 先だけ つよく まがる
  const fork = [depth === 2 ? 2 + Math.floor(q() * 2) : 3, depth === 2 ? 5 : q() < 0.4 ? 6 : 0];
  let a = ang;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    a += (turn * 0.5) / n + (curl * t ** 4) / 2.6;
    const d = (len / n) * (1 - 0.35 * t ** 3);
    x += Math.cos(a) * d;
    y += Math.sin(a) * d;
    pts.push([x, y]);
    if (depth > 0 && fork.includes(i)) laceThreads(x, y, a + (q() < 0.5 ? -1 : 1) * (0.36 + q() * 0.4), len * (0.46 + q() * 0.26), w * 0.55, q, depth - 1, out);
  }
  out.push({ pts, w, depth });
}

// 花の 形（花びら 5まいと 糸）。糸の ための 計算が 多く、いつも 同じ なので 1回だけ
let bloom = null;
function makeBloom(cx, cy, r, seed, leafPts) {
  const q = seeded(seed);
  const near = leafPts.filter((_, i) => i % 2 === 0);
  const inside = (l) => [3, 6, 8, 10].every((i) => inPoly(near, ...l.pts[i]) && nearLine(near, ...l.pts[i]) > 4.6);
  return Array.from({ length: 5 }, (_, i) => {
    const a = -PI / 2 + 0.12 + (i / 5) * TAU + (q() - 0.5) * 0.22;
    const l = r * [1.02, 0.9, 1.1, 0.96, 1.06][i];
    const w = l * [0.74, 0.62, 0.7, 0.78, 0.6][i];
    const lean = [0.1, -0.12, 0.06, -0.07, 0.14][i];
    const pow = [1.15, 1.4, 1.25, 1.1, 1.3][i];
    // つけねは ほそく、先が ひろい（同じ だ円を 5まい ならべると 平らに 見えた）
    const prof = (u) => 0.2 + 0.8 * Math.sin(clamp(u / 0.7) * (PI / 2)) ** pow - 0.46 * clamp((u - 0.7) / 0.3) ** 2;
    const at = (u, v) => { const [px, py] = place([[l * u, (w / 2) * prof(u) * v + lean * l * u * u]], 0, 0, a)[0]; return [cx + px, cy + py * 0.92]; };
    // ふちの 点（f = -1 かたがわの なかほど → 0 先 → 1 はんたいがわ）
    const rim = (f) => { const e = Math.abs(f); return e < 0.42 ? at(1.02 - 0.07 * (e / 0.42) ** 2, (f / 0.42) * 0.72) : at(lerp(0.95, 0.44, (e - 0.42) / 0.58), Math.sign(f) * lerp(0.72, 1, clamp((e - 0.42) / 0.2))); };
    const n = 11;
    const threads = [];
    for (let k = 0; k < n; k++) {
      const f = -1 + (2 * (k + (q() - 0.5) * 0.4)) / (n - 1);
      const p = rim(Math.max(-1, Math.min(1, f)));
      const c = at(0.55, 0);
      const dir = Math.atan2(p[1] - c[1], p[0] - c[0]);
      const goal = Math.atan2(Math.sin(a + lean + f * 0.95), Math.cos(a + lean + f * 0.95));
      const d = goal + Math.atan2(Math.sin(dir - goal), Math.cos(dir - goal)) * 0.35 + (q() - 0.5) * 0.24;
      const root = [p[0] - Math.cos(d) * 1.4, p[1] - Math.sin(d) * 1.4]; // もとは 花びらの 下に かくす
      let len = r * (1.0 + q() * 0.55) * (1 - 0.14 * Math.abs(f));
      const s = 1 + Math.floor(q() * 1e6);
      let list;
      for (let go = 0; go < 12; go++, len *= 0.9) {
        list = [];
        laceThreads(root[0], root[1], d, len, 2.5, seeded(s + go), 2, list);
        if (list.every(inside)) break;
      }
      threads.push(...list.filter(inside));
    }
    const side = (sg) => [0.08, 0.2, 0.32, 0.45].map((u) => at(u, sg));
    const top = Array.from({ length: 17 }, (_, k) => rim(-0.96 + k * 0.12));
    return { at, threads, pts: [at(0, -0.7), ...side(-1), ...top, ...side(1).reverse(), at(0, 0.7)] };
  });
}

function crowBloom(ctx, cx, cy, r, seed, leafPts) {
  bloom ??= makeBloom(cx, cy, r, seed, leafPts);
  const all = bloom.flatMap((b) => b.threads);
  // 糸の かげ → 糸 → 花びら の じゅん。糸の もとは 花びらの ふちの 下から、ふとく はじまって すぐ ほそく なる（ふちが そのまま ほどける）
  lines(ctx, all.filter((l) => l.depth).map(({ pts }) => pts.map(([a, b]) => [a + 0.35, b + 0.5])), 'rgba(8,30,18,0.42)', 0.7, 'butt');
  lines(ctx, all.filter((l) => !l.depth).map((l) => l.pts), '#dfe9da', 0.34);
  lines(ctx, all.filter((l) => l.depth === 1).map((l) => l.pts), '#f1f6ec', 0.46);
  multi(ctx, all.filter((l) => l.depth === 2).flatMap(({ pts }) => [taper(pts.slice(0, 5), 2.6, 0.9), taper(pts.slice(3), 0.95, 0.36)]), '#fdfefa');
  const order = [1, 4, 2, 0, 3]; // かさなる じゅん
  for (const i of order) {
    const { pts, at } = bloom[i];
    // となりの 花びらへ おちる かげ（5まいが 数えられる ように）。糸の 上には かけない
    for (const [d, a] of [[2.4, 0.12], [1.5, 0.16], [0.8, 0.22]]) within(ctx, pts.map(([a, b]) => [a + d * 0.4, b + d * 0.5]), () => {
      for (const j of order.slice(0, order.indexOf(i))) shape(ctx, bloom[j].pts, `rgba(70,104,72,${a})`);
    });
    const [m, t] = [at(0.04, 0), at(1, 0)];
    shape(ctx, pts, lgrad(ctx, m[0], m[1], t[0], t[1], ['#b4c69c', '#d8e4c8', '#eef5e6', '#f8fbf3', '#f6faf1']));
    const half = (sg) => [at(0, sg * 0.7), ...[0.08, 0.2, 0.32, 0.45].map((u) => at(u, sg)), at(0.58, sg), at(0.7, sg * 0.97)];
    curves(ctx, [half(-1), half(1)], 'rgba(84,118,80,0.85)', 0.45);
    curves(ctx, [pts.slice(5, 22)], 'rgba(104,136,98,0.28)', 0.32); // 花びらの 先の ふち（うすく。糸に まぎれず 5まいが 数えられる）
    within(ctx, pts, () => {
      // 右下を むいた がわは うすい みどりの かげ
      const lit = at(0.5, 1)[0] * 0.55 + at(0.5, 1)[1] * 0.83 < at(0.5, -1)[0] * 0.55 + at(0.5, -1)[1] * 0.83 ? 1 : -1;
      shape(ctx, [at(0, 0), at(0.4, -lit * 0.24), at(0.8, -lit * 0.4), at(0.9, -lit * 1.2), at(0.4, -lit * 1.2)], lgrad(ctx, ...at(0.3, 0), ...at(1, 0), ['rgba(110,140,102,0.24)', 'rgba(120,150,112,0.13)', 'rgba(120,150,112,0)']));
      curves(ctx, [-0.62, -0.3, 0, 0.32, 0.64].map((v) => [at(0.1, v * 0.6), at(0.4, v), at(0.76, v * 1.02)]), 'rgba(130,156,116,0.5)', 0.3);
    });
  }
  // まんなか: 小さな くち（うす黄みどり）と、よりそった おしべ
  shape(ctx, ell(cx, cy, r * 0.17, r * 0.155, 14), rgrad(ctx, cx, cy, r * 0.18, ['#8fa04e', '#c3cf86', '#eef2d2']), 'rgba(130,150,90,0.7)', 0.3);
  for (const [dx, dy, a] of [[-0.05, -0.03, 0.3], [0.055, -0.02, -0.4], [0.0, 0.05, 1.5]]) shape(ctx, ell(cx + dx * r, cy + dy * r, r * 0.075, r * 0.045, 9, a), '#f4e6a0', '#b49a48', 0.26);
}

// 花の うしろの 大きな は: 下が ひろい（下の 糸の 先まで みどりの 上に のせる ため、よこの 分かれめを 前へ 大きく する）
const NIGHT_SMALL = [[0, 1], [0.16, 0.93], [0.36, 0.83], [0.55, 0.81], [0.82, 0.94], [0.98, 0.91], [1.2, 0.78], [1.42, 0.75], [1.72, 0.82], [1.95, 0.77], [2.25, 0.68], [2.55, 0.6], [2.78, 0.44], [2.98, 0.2]]; // 夏の わかい は
const NIGHT_ENV = [[0, 1], [0.16, 0.93], [0.36, 0.81], [0.52, 0.81], [0.8, 0.99], [0.96, 0.93], [1.16, 0.75], [1.36, 0.72], [1.68, 0.83], [1.95, 0.72], [2.25, 0.6], [2.55, 0.5], [2.78, 0.36], [2.98, 0.18]];
function crowNight(ctx) {
  const dark = ['#4f8450', '#33663c', '#1f4a2e'];
  const lf = (node, base, ang, R, tone, seed, o = {}) => {
    crowThread(ctx, [node, mixPt(node, base, 0.5), base], 2, 12);
    return wideLeaf(ctx, base[0], base[1], ang, R, { ...CROW_LEAF, half: crowHalfOf(o.env ?? NIGHT_SMALL), tone, edge: '#173a22', vein: '170,204,150', dark: '8,30,18', mainW: 1.5, seed, ...o });
  };
  const V = [[-84, -45], [-70, -53], [-44, -51], [-16, -54], [8, -58], [30, -53], [56, -51], [72, -56], [86, -58], [96, -66]];
  const [N1, N2] = [V[3], V[6]];
  // うしろの は: 花の うしろに いちばん 大きな 1まい、右上に もう 1まい
  lf(N2, [64, -41], 0.35, 33, ['#5d9058', '#3f7446', '#285636'], 62, { up: 0.94, down: 0.8 });
  tendril(ctx, 78, -57.4, -1.9, { lead: 11, loops: 2.6, r: 3.1, turn: -1, ...crowCurl });
  const big = lf(N1, [-15, -37], PI / 2 + 0.05, 85, dark, 61, { env: NIGHT_ENV, mains: [[0, 0.95, [0.32, 0.5, 0.7]], [0.84, 0.92, [0.36, 0.58]], [1.72, 0.7, [0.38, 0.62]]], up: 0.95, down: 0.95 });
  crowThread(ctx, [N1, [-18, -46], [-15, -35.4]], 2, 10); // えは はの くぼみの 上に 見える（あとから 描く）
  // つぼみ: 長い つつの 先が ふくらみ、糸に なる 花びらが 中に おりたたまれて いる
  const [bx, by] = [68, 1];
  vine(ctx, [N2, [62, -36], [65, -16], [bx, by + 2]], [1.7, 1.7, 2.2, 3.6], { n: 24, fill: ['#e2eab8', '#bccc88', '#8ea45c'], edge: '#5a7038' });
  const B = solid([[bx, by], [bx + 0.8, by + 12], [bx + 0.2, by + 27]], 9.4, [0.38, 0.56, 0.76, 0.92, 1, 0.98, 0.86, 0.66, 0.4], null, [0.05, 0.1]);
  paintSolid(ctx, B, (u, v, k) => ramp([[142, 158, 106], [190, 202, 152], [226, 234, 200], [248, 250, 234]], 0.2 + 0.8 * Math.max(0, k)), '#7a8c56', { nu: 8, nv: 10, edgeW: 0.36 });
  within(ctx, B.out, () => curves(ctx, [-0.6, -0.2, 0.2, 0.6].map((v) => [0.05, 0.3, 0.6, 0.95].map((u) => B.at(u, v + u * 0.3))), 'rgba(120,140,84,0.6)', 0.4));
  multi(ctx, [-0.8, 0, 0.8].map((v) => { const p = B.at(0.08, v); return place([[0, -1], [6.4, -0.7], [8.4, 0, 1], [6.4, 0.7], [0, 1]], p[0], p[1], PI / 2 - v * 0.24); }), '#a8bc72', '#5a7038', 0.28);
  // 花の つつ（つるの ふしから 花の うしろへ）
  vine(ctx, [N1, [-7, -49], [-3, -38], [-5, -24], [-13, -8]], [2, 2.1, 2.7, 3.6, 5], { n: 24, fill: ['#e6eebe', '#c2d08e', '#94a860'], edge: '#5a7038' });
  crowThread(ctx, V, 2, 60);
  tendril(ctx, -76, -49.6, 1.8, { lead: 12, loops: 2.8, r: 3.3, turn: 1, ...crowCurl });
  crowBloom(ctx, -14, -5, 20.5, 71, big);
}

// ---------- フウセンカズラ ----------
// 紙の ふくろの 実は ホオズキと 同じ なかまに 見えやすいので、色（うすい きみどり）・形（先が とがらず、はばと 高さが ほぼ おなじ まるい ふうせん）・
// つき方（つるから ながい えで はなれて さがる）・は（ほそく 9まいに 分かれる）を ぜんぶ ちがえる。
// ふくろ: 3つの へやが 合わさって できて いるので、すじ（ぬいめ）が 3本。中は からっぽで 光が すける。
//   つやの 白い 光を 入れたり、かげの がわを くらく すると ライム・グアバ・ゴムの ふうせんに 見える
// は: 3つに 分かれた その 1つずつが また 3つに 分かれる。ふちは あらく ふかい ぎざぎざ
// まきひげ: 花の えの とちゅうから 2本ずつ 出て、うずまきに まく

// ---- 2まいめ（かわいた ふくろ）の 部品 ----
// 立体（まるに ちかい 三角の ふうせん）を 作って むきを かえる。脈は かどから ななめに 出る うすい 脈だけに する
// 形は まるに ちかく する（下を ひろく たいらに すると、おりたたんだ キャベツの はや、はの めに 見えた）
const POD_R = [0, 0.34, 0.63, 0.83, 0.95, 1, 0.995, 0.935, 0.8, 0.58, 0.31, 0];
const POD_Y = [0, 0.03, 0.11, 0.235, 0.385, 0.545, 0.7, 0.835, 0.93, 0.98, 0.998, 1];
// 色 = [かげ → 光]。紙 1まいの うすさなので、右下（むこうの 光が すける がわ）も くらく しない
const POD_DRY = { ramp: [[176, 140, 86], [206, 174, 118], [230, 205, 156], [245, 229, 191], [254, 248, 226]], edge: '#96753f', dark: '132,96,44' };
// 面の 点 at(t, a): t = えの つけね(0)→下の まんなか(1)、a = まわりの 角度（0 = 正面）。ridge = かどの 角度（のこりの 2本は ±120°）、
// lobe = 3つの へやの ふくらみの つよさ、pitch = 下の めんを こちらへ むける 角度、roll = 画面の 中の かたむき
function podShape(x, y, w, h, { pitch, roll, ridge, seed, lobe = 0.03, prof = [POD_R, POD_Y] }) {
  const q = seeded(seed);
  const f = Array.from({ length: 5 }, () => q() * TAU);
  const [cp, sp, cr, sr] = [Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const at = (t, a) => {
    const c3 = Math.cos(3 * (a - ridge));
    const keel = Math.max(0, c3) ** 22; // かどは ほそく つまんだ ように 立つ
    const [m, s] = [smooth(prof[0], t), Math.sin(PI * clamp(t))];
    const dent = 0.022 * Math.sin(a * 2 + t * 5 + f[0]) + 0.014 * Math.sin(a * 5 - t * 8 + f[1]) + 0.009 * Math.sin(a * 9 + t * 13 + f[2]); // 紙の やわらかい でこぼこ
    const r = (w / 2) * m * (0.98 + lobe * c3 + (0.02 * keel + dent * 0.8) * s);
    const v = h * (smooth(prof[1], t) + 0.012 * c3 * m * clamp((t - 0.35) / 0.4) + 0.01 * Math.sin(a * 4 + f[3]) * s);
    const [X, Z] = [r * Math.sin(a), r * Math.cos(a)];
    const Y = v * cp - Z * sp;
    return [x + X * cr - Y * sr, y + X * sr + Y * cr, v * sp + Z * cp];
  };
  // こちらを むいた 面か（となりの 点との まわり方で 見る）
  const seen = (t, a) => { const [p, b, c] = [at(t, a), at(t, a + 0.02), at(t + 0.01, a)]; return (b[0] - p[0]) * (c[1] - p[1]) - (b[1] - p[1]) * (c[0] - p[0]) > 0; };
  return { at, seen, ridges: [ridge, ridge + 2.0944, ridge - 2.0944] };
}
// りんかく: まんなかから 見て、いちばん 外の 点を つなぐ
function podRim({ at }, nt = 18, na = 60) {
  const pts = [];
  for (let i = 0; i <= nt; i++) for (let j = 0; j < na; j++) pts.push(at(i / nt, (TAU * j) / na));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const n = 40;
  const far = Array(n).fill(null);
  for (const [px, py] of pts) {
    const r = Math.hypot(px - c[0], py - c[1]);
    const k = Math.floor(((Math.atan2(py - c[1], px - c[0]) + PI) / TAU) * n) % n;
    if (!far[k] || r > far[k][2]) far[k] = [px, py, r];
  }
  return { rim: far.filter(Boolean).map(xy), c };
}
// 面を 小さな 四角に 分け、光との 角度で ぬる。同じ あかるさの 四角は 1つの パスに まとめる（1まいずつ ぬると おそい）
function podFaces({ at }, nt, na) {
  const P = Array.from({ length: nt + 1 }, (_, i) => Array.from({ length: na + 1 }, (_, j) => at(i / nt, (TAU * j) / na)));
  const by = new Map();
  for (let i = 0; i < nt; i++) for (let j = 0; j < na; j++) {
    const [p, b, c, d] = [P[i][j], P[i][j + 1], P[i + 1][j], P[i + 1][j + 1]];
    const u = [b[0] + d[0] - p[0] - c[0], b[1] + d[1] - p[1] - c[1], b[2] + d[2] - p[2] - c[2]];
    const v = [c[0] + d[0] - p[0] - b[0], c[1] + d[1] - p[1] - b[1], c[2] + d[2] - p[2] - b[2]];
    let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (N[2] <= 0) continue; // むこうを むいた 面
    const l = Math.hypot(...N) || 1;
    N = N.map((e) => e / l);
    const k = N[0] * LIGHT[0] + N[1] * LIGHT[1] + N[2] * LIGHT[2];
    const thru = Math.max(0, N[0] * 0.62 + N[1] * 0.5); // 右下: むこうから すけて くる 光
    const tone = Math.round((0.26 + 0.6 * Math.max(0, k) + 0.4 * thru) * 40);
    // となりと すこし かさねる（さかいめに すきまを 出さない）
    const [mx, my] = [(p[0] + b[0] + c[0] + d[0]) / 4, (p[1] + b[1] + c[1] + d[1]) / 4];
    const quad = [p, b, d, c].map(([ex, ey]) => [ex + Math.sign(ex - mx) * 0.16, ey + Math.sign(ey - my) * 0.16]);
    if (by.has(tone)) by.get(tone).push(quad); else by.set(tone, [quad]);
  }
  return [...by];
}
function podPaint(ctx, faces, tone) {
  for (const [k, quads] of faces) {
    ctx.beginPath();
    for (const w of quads) {
      ctx.moveTo(w[0][0], w[0][1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(w[i][0], w[i][1]);
      ctx.closePath();
    }
    ctx.fillStyle = rgb(ramp(tone.ramp, k / 40));
    ctx.fill();
  }
}
// かどから 両がわへ 出る うすい 脈（side）と、その あいだを つなぐ 細い あみ（net）。あみは こいと メロンに、ないと 皮の かたい くだものに 見えたので、ごく うすく
function podVeins({ at, seen, ridges }, seed, rows = 7) {
  const q = seeded(seed);
  const [side, net] = [[], []];
  const add = (list, seg) => { let run = []; for (const [t, a] of [...seg, null].map((e) => e ?? [])) { if (t !== undefined && seen(t, a)) run.push(at(t, a).slice(0, 2)); else { if (run.length > 2) list.push(run); run = []; } } };
  for (const r of ridges) for (const sg of [-1, 1]) {
    let last = null;
    for (let i = 0; i < rows; i++) {
      const t0 = 0.08 + (i / rows) * 0.84 + (q() - 0.5) * 0.05;
      const rise = 0.06 + q() * 0.07;
      const main = [0, 0.18, 0.36, 0.54, 0.72, 0.9, 1.1].map((k) => [clamp(t0 + rise * Math.sin(k * 1.6) + (q() - 0.5) * 0.02), r + sg * k]);
      add(side, main);
      // となりの 脈へ つながる 細い 脈（出る 所・まがり方を ばらばらに）
      if (last) for (let j = 1; j < 6; j++) {
        const [p, e, k] = [mixPt(last[j], last[j + 1], q()), mixPt(main[j], main[j + 1], q()), (q() - 0.5) * 0.16];
        const on = (u, m) => [lerp(p[0], e[0], u) + m * 0.25, lerp(p[1], e[1], u) + m];
        const d = q() < 0.5 ? 1 : -1;
        add(net, [on(0, 0), on(0.25, k * 0.8), on(0.5, k), on(0.75, k * 0.7), on(1, 0)]);
        if (q() < 0.7) add(net, [on(0.5, k), on(0.56, k + d * 0.07), on(0.52, k + d * 0.14), on(0.42, k + d * 0.2)]);
      }
      last = main;
    }
  }
  return { side, net };
}
// ふくろの かど: 紙の へやと へやが あわさる、やわらかい くぼみ（ぼんやりした かげ → ほそい 線 → 光）。3本が 下の 先で あう。
// 白い 線で くっきり 引くと はの まんなかの 脈に 見えた
function podSeams(ctx, { at, seen, ridges }, tone, w) {
  for (const a of ridges) {
    const [near, far] = [[[]], [[]]];
    for (let i = 0; i <= 26; i++) {
      const t = 0.02 + (i / 26) * 0.97;
      const p = xy(at(t, a));
      const [on, off] = seen(Math.min(0.98, t), a) ? [near, far] : [far, near];
      on[on.length - 1].push(p);
      if (off[off.length - 1].length) off.push([]);
    }
    for (const l of far) if (l.length > 2) stroke(ctx, l, `rgba(${tone.dark},0.2)`, 1.1); // むこうの かどが うすく すける
    for (const l of near) if (l.length > 2) {
      for (const [k, al] of [[0.2, 0.07], [0.12, 0.09], [0.055, 0.13]]) stroke(ctx, l.map(([px, py]) => [px + w * 0.012, py]), `rgba(${tone.dark},${al})`, w * k);
      stroke(ctx, l.map(([px, py]) => [px - 0.62, py - 0.2]), 'rgba(255,255,240,0.6)', 0.6);
      stroke(ctx, l, `rgba(${tone.dark},0.72)`, 0.42);
    }
  }
}
// ふくろ 1つの 形（面・りんかく・脈）は いつも 同じなので、はじめて 描く ときに 1回だけ 計算して とって おく（毎回 計算すると おそい）
const podKept = new Map();
function podForm(x, y, w, h, pose, { nt = 15, na = 34, rows = 7 } = {}) {
  if (!podKept.has(pose.seed)) {
    const S = podShape(x, y, w, h, pose);
    podKept.set(pose.seed, { ...S, rim: podRim(S, nt * 2, na * 2).rim, faces: podFaces(S, nt, na), veins: podVeins(S, pose.seed + 7, rows) });
  }
  return podKept.get(pose.seed);
}
// ---- 1まいめ: つるに さがる みどりの ふうせん ----
// 前の 絵は 右下を くらくした まるい 形だったので、洋ナシや グアバ（中まで つまった 実）に 見えた。「うすい 紙に 空気が 入って いる」と 見せる ために:
//   ・3つの ふくらみが すじで 合わさる 形を 立体で 作り、すじの ところで 面の むきを きゅうに 変える（1つの まるい 玉に しない）
//   ・まんなかほど うすく 明るく、ふちほど みどりが こい（紙を ななめに 見る ほど 光が 通りにくい）。かげの がわを くらく しない
//   ・むこうの かべの すじ・脈、中の わかい たね、うしろの はや つるが すけて 見える
//   ・見る むきと としを 1つずつ 変える（すじが よこ・正面・ななめ下から・わかい 実・きいろく なりはじめた 実）

// 形の 表: たて（0 = えの つけね → 1 = 下の 先）に そった [まんなかからの はば, 高さ]。へやの まんなか（かたが えの つけねより すこし 上がる）と、すじ
// 下を すぼめすぎると ハートや 青い ホオズキに 見えたので、下の ほうまで ふくらませ、先は ごく 小さく とめる
const BAG_LOBE = [[0, 0.02], [0.19, -0.012], [0.335, 0.008], [0.438, 0.076], [0.5, 0.18], [0.526, 0.305], [0.517, 0.442], [0.479, 0.582], [0.413, 0.712], [0.318, 0.822], [0.2, 0.908], [0.076, 0.962], [0.016, 0.995]];
const BAG_SEAM = [[0, 0.02], [0.145, 0.028], [0.268, 0.062], [0.36, 0.134], [0.418, 0.24], [0.443, 0.36], [0.44, 0.495], [0.411, 0.621], [0.354, 0.741], [0.273, 0.841], [0.17, 0.913], [0.068, 0.963], [0.016, 0.995]];
const third = TAU / 3;
// どの ふくらみの 中か: -1（すじ）→ 0（へやの まんなか）→ 1（つぎの すじ）
const inLobe = (a) => (((a % third) + third) % third) / (third / 2) - 1;
// まるい へやが 3つ 合わさった 断面（円の 弧）。0 = すじ、1 = へやの まんなか
const puff = (b) => { const f = (g) => 0.34 * Math.cos(g) + Math.sqrt(1 - 0.1156 * Math.sin(g) ** 2); const e = f(PI / 3); return (f((b * PI) / 3) - e) / (1.34 - e); };

// at(t, a) = ふくろの 面の 点（画面の x, y と 手前への 高さ）。pitch = 下の 先を こちらへ むける 角度、yaw = じくの まわりの むき（0 = すじが 正面）、roll = 画面の 中の かたむき、full = すじの くぼみを あさく する
function bagShape(x, y, w, h, { pitch, yaw, roll, seed, full = 0 }) {
  const q = seeded(seed);
  const f = Array.from({ length: 6 }, () => q() * TAU);
  const [cp, sp, cr, sr] = [Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const col = (list, k) => list.map((p) => p[k]);
  const T = [col(BAG_LOBE, 0), col(BAG_LOBE, 1), col(BAG_SEAM, 0), col(BAG_SEAM, 1)];
  const size = [1 + (q() - 0.5) * 0.07, 1 + (q() - 0.5) * 0.07, 1 + (q() - 0.5) * 0.07]; // 3つの へやの 大きさを すこし 変える
  const spin = (X, Y, Z) => {
    const v = Y * cp - Z * sp;
    return [x + X * cr - v * sr, y + X * sr + v * cr, Y * sp + Z * cp];
  };
  const at = (t, a) => {
    const g = lerp(puff(inLobe(a)), 1, full);
    const s = Math.sin(PI * clamp(t));
    const dent = (0.02 * Math.sin(a * 2 + t * 4 + f[0]) + 0.013 * Math.sin(a * 5 - t * 7 + f[1]) + 0.007 * Math.sin(a * 11 + t * 12 + f[2])) * s * g; // 紙の やわらかい でこぼこ（すじは しっかり して いるので うごかさない）
    const r = w * lerp(smooth(T[2], t), smooth(T[0], t) * lerp(1, size[Math.floor((((a % TAU) + TAU) % TAU) / third) % 3], s), g) * (1 + dent);
    const v = h * lerp(smooth(T[3], t), smooth(T[1], t), g);
    return spin(r * Math.sin(a + yaw), v, r * Math.cos(a + yaw));
  };
  return { at, core: (t, k = 0, a = 0) => spin(w * k * Math.sin(a + yaw), h * t, w * k * Math.cos(a + yaw)) };
}

// 面・りんかく・すじ・脈を 1回だけ 計算して とって おく（毎回 計算すると おそい）
const bagKept = new Map();
function bagForm(x, y, w, h, pose) {
  const kept = bagKept.get(pose.seed);
  if (kept) return kept;
  const S = bagShape(x, y, w, h, pose);
  const { at } = S;
  const [nt, na] = w < 40 ? [13, 30] : [17, 42]; // 小さい 実は あらい あみめで たりる（はやい）。 na は 3で わりきれる 数（あみめの さかいを すじに そろえ、折れめを くっきり 出す）
  const P = Array.from({ length: nt + 1 }, (_, i) => Array.from({ length: na + 1 }, (_, j) => at(i / nt, (TAU * j) / na)));
  const by = new Map();
  const face = Array.from({ length: nt }, () => []);
  for (let i = 0; i < nt; i++) for (let j = 0; j < na; j++) {
    const [p, b, c, d] = [P[i][j], P[i][j + 1], P[i + 1][j], P[i + 1][j + 1]];
    const u = [b[0] + d[0] - p[0] - c[0], b[1] + d[1] - p[1] - c[1], b[2] + d[2] - p[2] - c[2]];
    const v = [c[0] + d[0] - p[0] - b[0], c[1] + d[1] - p[1] - b[1], c[2] + d[2] - p[2] - b[2]];
    const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...N) || 1;
    const [nx, ny, nz] = N.map((e) => e / l);
    face[i][j] = nz;
    if (nz <= 0) continue;
    const front = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]); // 手前の 紙に あたる 光
    const back = Math.max(0, nz * LIGHT[2] - nx * LIGHT[0] - ny * LIGHT[1]); // むこうの 紙の 内がわに あたって すけて くる 光（左上から 入り、右下が 明るい）
    const thick = (1 - nz) ** 2.2; // 紙を ななめに 見る ほど みどりが こい
    // 光と あつみを 先に まるめてから 色に する（色の ほうを まるめると、赤・緑・青が べつべつに ずれて つぎはぎに 見えた）
    const key = bagColor(Math.round((front + back) * 11) / 22, Math.round(thick * 9) / 9, pose).map(Math.round).join(',');
    const [mx, my] = [(p[0] + b[0] + c[0] + d[0]) / 4, (p[1] + b[1] + c[1] + d[1]) / 4];
    const quad = [p, b, d, c].map(([ex, ey]) => [ex + Math.sign(ex - mx) * 0.16, ey + Math.sign(ey - my) * 0.16]); // となりと かさねて すきまを 出さない
    if (by.has(key)) by.get(key).push(quad); else by.set(key, [quad]);
  }
  const nzAt = (t, a) => face[Math.min(nt - 1, Math.floor(clamp(t) * nt))][Math.floor(((((a % TAU) + TAU) % TAU) / TAU) * na) % na];
  // 線を 手前の かべと むこうの かべに 分ける
  const split = (list) => {
    const out = { near: [], far: [] };
    for (const seg of list) {
      let [run, side] = [[], null];
      const end = () => { if (run.length > 1) out[side].push(run); };
      for (const [t, a] of seg) {
        const s = nzAt(t, a) > 0 ? 'near' : 'far';
        const p = xy(at(t, a));
        if (s !== side) { if (side) { run.push(p); end(); } run = []; side = s; }
        run.push(p);
      }
      end();
    }
    return out;
  };
  // りんかく: まんなかから 見て いちばん 外の 点
  const pts = [];
  for (let i = 0; i <= 60; i++) for (let j = 0; j < 144; j++) pts.push(at(i / 60, (TAU * j) / 144));
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  const c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const n = 60;
  const farP = Array(n).fill(null);
  for (const [px, py] of pts) {
    const r = Math.hypot(px - c[0], py - c[1]);
    const k = Math.floor(((Math.atan2(py - c[1], px - c[0]) + PI) / TAU) * n) % n;
    if (!farP[k] || r > farP[k][2]) farP[k] = [px, py, r];
  }
  let rim = farP.filter(Boolean).map(xy);
  // 下から 見た まるい りんかくは、点の ばらつきが かどに 見えるので ならす（よこから 見た ものは 下の 先が きえるので しない）
  if (pose.full) for (let k = 0; k < 3; k++) rim = rim.map((p, i) => mixPt(p, mixPt(rim[(i + rim.length - 1) % rim.length], rim[(i + 1) % rim.length], 0.5), 0.5));
  const seams = split([0, 1, 2].map((k) => Array.from({ length: 41 }, (_, i) => [0.015 + (i / 40) * 0.975, k * third + 0.001])));
  seams.near = seams.near.filter((l) => l.length > 9); // うしろの すじの 上の はしだけが 見えると、えの つけねに よこ線が うく
  const [main, twig, fine] = bagNet(pose.seed + 5).map(split);
  const pucker = split(bagPucker(pose.seed + 9, pose.full)).near;
  // へやの まんなかの ひかり: 左上に よせた ひろい やわらかい 光。よこを むいた へやほど ほそい
  const shine = [0, 1, 2].map((k) => {
    const a = (k + 0.5) * third;
    const n = Math.cos(a + pose.yaw);
    const p = at(0.36, a - 0.22 * Math.cos(pose.pitch));
    return [p[0], p[1] - h * 0.03, w * (0.07 + 0.2 * n), h * 0.27, n];
  }).filter((e) => e[4] > 0.05 && !pose.full);
  // 右下の ふちの すぐ 内がわ: むこうから まわって くる 光の ほそい すじ
  const back = [];
  for (const [px, py] of rim) { const [dx, dy] = [px - c[0], py - c[1]]; const l = Math.hypot(dx, dy); const e = (w * 0.032) / l; if (dx / l + dy / l > 0.35) back.push([px - dx * e, py - dy * e]); }
  const kin = { ...S, rim, c, faces: [...by], seams, main, twig, fine, pucker, shine, back };
  bagKept.set(pose.seed, kin);
  return kin;
}
// あかるさ k と 紙の こさ thick → 色。いちばん くらい 所でも きみどりの まま
function bagColor(k, thick, { young = 0, old = 0 }) {
  const thin = ramp([[186, 214, 124], [214, 234, 158], [236, 246, 192], [248, 252, 220], [253, 254, 238]], (k - 0.12) * 1.55);
  const deep = ramp([[118, 166, 60], [142, 190, 80], [166, 208, 104]], k * 1.4);
  const c = mix3(thin, deep, clamp(thick * 1.25));
  if (old) return mix3(c, mix3([254, 246, 206], [224, 200, 116], clamp(thick * 1.1)), old);
  return young ? mix3(c, [150, 196, 92], young) : c;
}
// 脈: すじから ななめ上へ えだの ように 出て、とちゅうで 分かれ、となりと ゆるく つながる。へやの まんなかへ いくほど うすく きえる
// （よこ線を そろえて ならべると 布や ひびわれた ガラスに、6かくの あみに すると メロンに 見えた）
function bagNet(seed) {
  const q = seeded(seed);
  const [main, twig, fine] = [[], [], []];
  for (let k = 0; k < 3; k++) for (const sg of [1, -1]) {
    let last = null;
    for (let i = 0; i < 7; i++) {
      const t0 = 0.17 + (i / 7) * 0.76 + (q() - 0.5) * 0.06;
      const [rise, wave, far] = [0.07 + q() * 0.07, q() * 6, 0.72 + q() * 0.3];
      const row = Array.from({ length: 9 }, (_, n) => { const u = (n / 8) * far; return [clamp(t0 - rise * Math.sin(u * 1.75) + 0.009 * Math.sin(u * 8 + wave)), k * third + sg * u]; });
      main.push(row.slice(0, 5));
      twig.push(row.slice(4));
      // 分かれめから 上へ のびる 小えだ
      for (const j of [2 + Math.floor(q() * 2), 5]) {
        const [t, a] = row[j];
        const up = 0.05 + q() * 0.05;
        twig.push([[t, a], [t - up * 0.5, a + sg * 0.05], [t - up, a + sg * (0.13 + q() * 0.1)]]);
      }
      if (last) for (let j = 1; j < 8; j += 1 + (q() < 0.45)) {
        const [p, e] = [mixPt(last[j], last[Math.min(8, j + 1)], q()), mixPt(row[j], row[Math.min(8, j + 1)], q())];
        const b = (q() - 0.5) * 0.13;
        const on = (u) => [lerp(p[0], e[0], u), lerp(p[1], e[1], u) + b * Math.sin(u * PI)];
        fine.push([0, 0.25, 0.5, 0.75, 1].map(on));
        if (q() < 0.55) { const m = on(0.5); const d = (q() < 0.5 ? -1 : 1) * 0.1; fine.push([m, [m[0] + 0.012, m[1] + d * 0.5], [m[0] + (q() - 0.3) * 0.05, m[1] + d]]); }
      }
      last = row;
    }
  }
  return [main, twig, fine];
}
// すじの わきの 小さな しわ（紙を ぬいあわせた ところが つれる）
function bagPucker(seed, full) {
  const q = seeded(seed);
  const out = [];
  for (let k = 0; k < 3; k++) for (const sg of [1, -1]) for (let i = 0; i < 9; i++) {
    const t = 0.1 + (i / 9) * 0.8 + (q() - 0.5) * 0.05;
    const l = 0.12 + q() * 0.17;
    out.push([[t, k * third + sg * 0.02], [t + 0.008, k * third + sg * l * 0.5], [t + 0.024, k * third + sg * l]]);
  }
  // えの つけねと 下の 先に あつまる しわ
  for (let i = 0; i < 15; i++) {
    const a = ((i + q() * 0.7) / 15) * TAU;
    out.push([[0.1, a], [0.15, a + (q() - 0.5) * 0.08], [0.2 + q() * 0.07, a + (q() - 0.5) * 0.16]]);
    if (i % 2 && !full) out.push([[0.97, a], [0.93, a + (q() - 0.5) * 0.08], [0.88 - q() * 0.04, a + (q() - 0.5) * 0.16]]);
  }
  return out;
}

// 線の 色: みどりの 実と、すじから きいろく（むぎわら色に）なりはじめた 実
const BAG_GREEN = { line: '92,142,40', seam: '#7aa446', edge: '#7ba04a' };
const BAG_LATE = { line: '150,132,50', seam: '#b8954a', edge: '#aa9c50' };
// ふくろ 1つ。(x, y) = えの つく 所。seeds = [たかさ, じくからの はなれ, むき, こさ]（へやに 1つずつ、じくの そば。まんまるを 1つだけ こく おくと 目玉に 見えた）、behind = うしろに ある はの りんかく（すけて 見える）、
// hang = えの さいごの 点。上から すこし 見おろす 実は、えが 手前の ふちを こえて くぼみに はいり、小さな がくが つく（つけねを かくすと はりつけた ように 見えた）
function bag(ctx, x, y, w, h, pose, { seeds = [], behind = null, hang = null, tone = BAG_GREEN } = {}) {
  const S = bagForm(x, y, w, h, pose);
  const { rim } = S;
  shape(ctx, rim, pose.old ? '#efe9b8' : '#e4f1ba', tone.edge, 0.62);
  const ink = (a) => `rgba(${tone.line},${a})`;
  within(ctx, rim, () => {
    for (const [key, quads] of S.faces) {
      ctx.beginPath();
      for (const e of quads) {
        ctx.moveTo(e[0][0], e[0][1]);
        for (let i = 1; i < 4; i++) ctx.lineTo(e[i][0], e[i][1]);
        ctx.closePath();
      }
      ctx.fillStyle = `rgb(${key})`;
      ctx.fill();
    }
    for (const [gx, gy, rx, ry, n] of S.shine) glow(ctx, gx, gy, rx, ry, '255,255,244', (0.3 + 0.45 * n) * (pose.young ? 0.5 : 1));
    if (behind) for (const wd of [0, 2.2]) multi(ctx, behind, 'rgba(74,128,44,0.2)', wd ? 'rgba(74,128,44,0.1)' : null, wd);
    // むこうの かべ: あみと すじが ぼんやり
    lines(ctx, S.main.far, ink(0.1), 0.5, 'butt');
    for (const [wd, a] of [[w * 0.06, 0.11], [w * 0.02, 0.2]]) lines(ctx, S.seams.far, ink(pose.full ? a * 0.45 : a), wd);
    // 中の わかい たね（かべ ごしの やわらかい かげ。はい色に すると くさった しみに 見えた）
    for (const [t, k, a, al] of seeds) {
      const [sx, sy] = S.core(t, k, a);
      const r = w * 0.108;
      ctx.fillStyle = rgrad(ctx, sx, sy, r, [[0.46, 0], [0.42, 1], [0.28, 2], [0.1, 3], [0, 4]].map(([e, i]) => `rgba(${66 + i * 9},${116 + i * 9},${32 + i * 7},${e * al})`));
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    // 手前の かべ
    curves(ctx, S.main.near, ink(0.5), 0.3);
    lines(ctx, S.twig.near, ink(0.32), 0.24, 'butt');
    lines(ctx, S.fine.near, ink(0.24), 0.2, 'butt');
    lines(ctx, S.pucker.map((l) => l.map(([a, b]) => [a + 0.1, b + 0.45])), 'rgba(255,255,236,0.42)', 0.5);
    lines(ctx, S.pucker, ink(0.34), 0.42);
    // すじの りょうわきの 浅い 谷 → 光 → ほそい すじ
    for (const [wd, a] of [[0.14, 0.07], [0.085, 0.09], [0.045, 0.11]]) lines(ctx, S.seams.near, ink(a), w * wd);
    lines(ctx, S.seams.near.map((l) => l.map(([a, b]) => [a - 0.55, b - 0.1])), 'rgba(255,255,236,0.85)', 0.75);
    lines(ctx, S.seams.near, tone.seam, 0.62);
    stroke(ctx, S.back, 'rgba(254,255,214,0.55)', w * 0.022);
  });
  shape(ctx, rim, null, tone.edge, 0.34);
  if (!hang) return;
  const [ax, ay] = S.core(0.035);
  const k = 0.55 + w / 100;
  shape(ctx, ell(ax, ay + 0.3, 3.4 * k, 1.5 * k, 12), ink(0.26)); // くぼみ
  for (const [d, l] of [[-1.3, 2.9], [1.25, 3.1], [-0.45, 2.4], [0.5, 2.2]]) shape(ctx, place([[0, -0.55], [l * 0.5, -0.8], [l, 0, 1], [l * 0.5, 0.8], [0, 0.55]].map(([u, v, e]) => [u * k, v * k, ...(e ? [1] : [])]), ax, ay, PI / 2 + d), '#b4d27a', '#6a8c3e', 0.24);
  balloonThread(ctx, [...hang, [lerp(hang[hang.length - 1][0], ax, 0.8), lerp(hang[hang.length - 1][1], ay, 0.55)], [ax, ay + 0.2]], 1.05, 18);
}

const BALLOON_STEM = { fill: ['#d3e4a0', '#a2c468', '#729848'], edge: '#4c6e32', edgeW: 0.32 };
const balloonThread = (ctx, pts, w = 1.5, n = 24) => vine(ctx, pts, [w * 1.15, w, w * 0.92, w], { ...BALLOON_STEM, n });

// ほそい 小さな は 1まいの 半分（つけね → 先）。ふかく きれこむが、きれこみの そこは まるく、かどの 先も すこし まるめる（とがらせると ヒイラギに 見えた）
const LACE_SIDE = [[[0.1, 0.045], [0.2, 0.15], [0.31, 0.25], [0.385, 0.262], [0.4, 0.2], [0.42, 0.115], [0.52, 0.155], [0.61, 0.198], [0.665, 0.186], [0.68, 0.085], [0.77, 0.1], [0.85, 0.085], [0.93, 0.03]],
  [[0.1, 0.055], [0.22, 0.18], [0.36, 0.268], [0.435, 0.258], [0.45, 0.17], [0.48, 0.115], [0.6, 0.155], [0.715, 0.155], [0.77, 0.07], [0.9, 0.04]]];
const LACE_VEIN = [[[0.16, 0.3, 0.38], [0.4, 0.55, 0.64], [0.63, 0.75, 0.82]], [[0.18, 0.33, 0.43], [0.45, 0.62, 0.74]]];
const LACE_TONE = [['#b9dc8a', '#8dbf62', '#68a24a'], ['#a9d07a', '#7cb056', '#5a9442'], ['#cbe69e', '#a3cd74', '#7cb054']];
function leaflet(ctx, x, y, ang, len, tone, kind, bow, slim = 1, fold = 1) { // fold = かげの がわの 半分の はば（まんなかの 脈で おれて、うすく 見える）
  const bend = ([u, v, k]) => [u * len, (v * slim + bow * Math.sin(u * PI * 0.5) * u) * len, ...(k ? [1] : [])];
  const put = (list) => place(list.map(bend), x, y, ang);
  const side = LACE_SIDE[kind];
  const half = (sg, k = 1) => side.map(([u, v]) => [u - 0.02 * (1 - k), v * sg * k]);
  const lit = Math.cos(ang) > 0 ? -1 : 1; // 上を むいた 半分が あかるい
  const [a, b] = put([[0.35, 0.24 * lit], [0.45, -0.24 * lit]]);
  const out = put([[0, 0, 1], ...half(lit), [1, 0, 1], ...half(-lit, fold).reverse()]);
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], LACE_TONE[tone]), '#4d8038', 0.32);
  shape(ctx, put([[0, 0, 1], ...half(-lit, 0.94 * fold), [0.98, 0, 1]]), fold < 1 ? 'rgba(40,92,34,0.24)' : 'rgba(40,92,34,0.13)');
  const vs = LACE_VEIN[kind].flatMap(([u0, u1, u2]) => [-1, 1].map((sg) => put([[u0, 0], [u1, sg * 0.09 * (sg === lit ? 1 : fold)], [u2, sg * 0.19 * (1.25 - u0) * (sg === lit ? 1 : fold)]])));
  lines(ctx, vs, 'rgba(238,248,206,0.72)', 0.26, 'butt');
  lines(ctx, [put([[0, 0], [0.3, 0], [0.6, 0], [0.93, 0]])], 'rgba(238,248,206,0.9)', 0.42);
  return out;
}
// は 1まい: 3つに 分かれ、また 3つに 分かれる（ぜんぶで 9まい）。squash = ななめから 見た ときの つぶれ
function balloonLeaf(ctx, stem, ang, L, tone, seed, { spread = 1, droop = 0 } = {}) {
  const q = seeded(seed);
  const [x, y] = stem[stem.length - 1];
  balloonThread(ctx, stem, 1.3, 14);
  const todo = [];
  for (const [d, reach, s] of [[-0.92, 0.2, 0.74], [0.95, 0.19, 0.78], [0, 0.36, 1]]) {
    const a = ang + d * spread + (q() - 0.5) * 0.12 + droop * Math.abs(d);
    const m = [x + Math.cos(a) * L * reach, y + Math.sin(a) * L * reach];
    const end = [m[0] + Math.cos(a) * L * s * 0.09, m[1] + Math.sin(a) * L * s * 0.09];
    const mid = [lerp(x, m[0], 0.5) + (q() - 0.5) * 0.8, lerp(y, m[1], 0.5) + (q() - 0.5) * 0.8];
    stroke(ctx, [[x, y], mid, m, end], '#4c6e32', 1.05);
    stroke(ctx, [[x, y], mid, m, end], '#b2d080', 0.58);
    for (const [e, l, k] of [[-0.9, 0.37, 1], [0.92, 0.38, 1], [0, 0.62, 0]]) {
      const f = k ? 0 : L * s * 0.075; // まんなかの 1まいは みじかい えの 先（つけねが 1点に あつまると 1まいの はに 見えた）
      todo.push([m[0] + Math.cos(a) * f, m[1] + Math.sin(a) * f, a + e * (0.92 + q() * 0.2) + (q() - 0.5) * 0.1, L * l * s * (0.94 + q() * 0.13), (tone + (q() < 0.34 ? 1 : 0)) % 3, k, (q() - 0.5) * 0.24, 0.8 + q() * 0.14, q() < 0.3 ? 0.5 : 1]);
    }
  }
  return todo.map((e) => leaflet(ctx, ...e));
}

// 花: 白い 花びら 4まい（上の 2まいが すこし 大きい）。まんなかの まわりに きいろい うろこ。まるい きいろの 玉を おくと めだまやきに 見えた
function balloonBloom(ctx, x, y, r, ang) {
  for (const [d, l, w] of [[2.3, 0.84, 0.74], [0.86, 0.92, 0.66], [-0.62, 1.1, 0.84], [-2.48, 1.02, 0.92]]) {
    const pts = place([[0, -0.08], [0.4, -0.42 * w], [0.8, -0.5 * w], [1.02, -0.2 * w], [1, 0.16 * w], [0.82, 0.48 * w], [0.4, 0.44 * w], [0, 0.08]], x, y, ang + d, r * l);
    shape(ctx, pts, rgrad(ctx, x, y, r * 1.08, ['#d6e6a6', '#f4f8e4', '#ffffff', '#f7f9ef']), '#7f976a', 0.4);
  }
  for (const [d, k] of [[-0.62, 1], [-2.42, 1], [0.8, 0.72], [2.35, 0.72]]) {
    const [px, py] = place([[0.3, 0]], x, y, ang + d, r)[0];
    shape(ctx, ell(px, py, r * 0.19 * k, r * 0.12 * k, 8, ang + d + PI / 2), '#f3cc34', '#b08c1c', 0.2);
  }
  disc(ctx, x, y, r * 0.13, '#b9d47a', '#7f9a48', 0.2);
}
const balloonBud = (ctx, x, y, r) => shape(ctx, ell(x, y, r, r * 1.1, 12), rgrad(ctx, x - r * 0.3, y - r * 0.4, r * 1.6, ['#f4fae0', '#cfe2a4', '#9cbd68']), '#64883e', 0.3);

// えの 分かれめの まきひげ: まっすぐ 出て、先が うずまきに まるまる（電話の コードの ように のばすと かたく 見えた）
function whorl(ctx, x, y, ang, len, r, turn, turns = 1.6) {
  const [px, py] = [Math.cos(ang), Math.sin(ang)];
  const pts = [0, 0.2, 0.42, 0.66, 0.86].map((u) => { const o = 6 * u * (1 - u) ** 2 * turn; return [x + px * len * u + py * o, y + py * len * u - px * o]; }); // うずへ なめらかに つなぐ
  const [cx, cy] = [x + px * len - py * r * turn, y + py * len + px * r * turn]; // うずの まんなか
  const n = Math.round(turns * 13);
  for (let i = 0; i <= n; i++) {
    const a = ang - (PI / 2) * turn + turn * (i / n) * turns * TAU;
    const k = r * (1 - 0.72 * (i / n) ** 0.85);
    pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]);
  }
  stroke(ctx, pts, '#55762e', 1.05);
  stroke(ctx, pts, '#b6d07c', 0.55);
}

const balloonVine = {
  group: 'soapberry', level: 2, similar: ['chineseLantern', 'pitcherPlant', 'balloonFlower'],
  box: [-103, -92, 102, 86],
  draw(ctx) {
    const V = [[-8, 80], [-10.6, 64], [-5, 48], [1.6, 34], [-1, 18], [-7, 4], [-4, -12], [3, -26], [3, -42], [-3, -54], [-1, -64], [6, -69]];
    const line = resample(V, 140);
    const on = (y) => line.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a));
    // ささえの ほそい ぼう
    stalk(ctx, [[-4.6, 81], [-3.6, 20], [-1.4, -30], [0.4, -84]], [1.9, 1.8, 1.7, 1.5], ['#eadcba', '#c2a878'], '#85714a', 0.32, 20);
    // えだ 1本: ふし → 分かれめ K（すこし ふとい）。まきひげ・花・つぼみは みな K から 出る。まきひげは のびぐあいを 1本ずつ 変える（同じ うずを ならべると はんこに 見えた）
    const spray = (pts, curls, flowers, buds = []) => {
      const K = pts[pts.length - 1];
      for (const [a, len, r, turn, n] of curls) whorl(ctx, K[0], K[1], a, len, r, turn, n);
      for (const [c, wd] of [['#4c6e32', 0.9], ['#acca74', 0.48]]) curves(ctx, [...flowers, ...buds].map(([x, y]) => [K, [(K[0] + x) / 2 + 0.8, (K[1] + y) / 2], [x, y]]), c, wd);
      balloonThread(ctx, pts, 1.25, 28);
      disc(ctx, K[0], K[1], 1, '#9cc062', '#4c6e32', 0.3);
      for (const [x, y, r] of buds) balloonBud(ctx, x, y, r);
      for (const [x, y, r, a] of flowers) balloonBloom(ctx, x, y, r, a);
    };
    balloonLeaf(ctx, [on(-48), [-11, -58], [-20, -61]], PI + 0.08, 49, 0, 81);
    balloonLeaf(ctx, [on(-8), [5, -13], [14, -11]], 0.2, 50, 1, 82); // みぎうえの ふくろには かさねない（すけた はの さきが しみに 見えた）
    balloonLeaf(ctx, [on(60), [0, 56], [8, 57]], 0.34, 40, 2, 83);
    const [K1, K2, K3, K4] = [[-59, -37], [57, -70], [55, 29], [-59, 31]];
    spray([on(-20), [-14, -33], [-36, -42], K1], [[3.5, 18, 4.2, 1, 1.8], [0.85, 12, 3.6, 1, 0.75]], [[-66, -49.5, 4.9, 0.1]], [[-57.5, -48.5, 1.7]]);
    spray([on(-36), [18, -58], [36, -71], K2], [[-0.4, 15, 4.4, -1, 1.7], [2.4, 14, 4.4, -1, 0.75]], [[51, -82, 4.8, -0.2]], [[60, -81, 1.7]]);
    // 下から 見た 実は、えが むこうがわに つくので、さきに 描いて ふくろに かくす
    balloonThread(ctx, [K3, [64, 28.5], [71, 33], [74, 44]], 1.05, 14);
    spray([on(38), [12, 30], [32, 25], K3], [[-0.55, 17, 3.6, 1, 2.1], [2.5, 12, 3.4, -1, 1]], [], [[49, 18, 1.6], [54, 16.5, 1.3]]);
    spray([on(26), [-20, 20], [-42, 23], K4], [[-2.9, 12, 3.6, 1, 0.8], [1.7, 9, 2, 1, 0.8]], [[-50, 17, 4.7, 0.25]], [[-57.5, 19, 1.6]]);
    bag(ctx, -79, -27, 46, 46, { pitch: -0.2, yaw: third / 2 + 0.3, roll: 0.06, seed: 91 }, { hang: [K1, [-69, -39], [-76, -35]], seeds: [[0.57, 0.15, 0.5 * third, 0.6], [0.45, 0.13, 1.5 * third, 0.85], [0.62, 0.08, 2.5 * third, 0.35]] });
    bag(ctx, 76, -58, 47, 46, { pitch: -0.18, yaw: 0.2, roll: -0.07, seed: 92 }, { hang: [K2, [67, -72], [74, -67]], seeds: [[0.46, 0.12, 0.5 * third, 0.9], [0.55, 0.13, 2.5 * third, 0.5]] });
    bag(ctx, 75, 56, 45, 44, { pitch: 1.2, yaw: 0.4, roll: -0.12, full: 0.38, seed: 93 }, { seeds: [[0.5, 0.17, 0.5 * third, 0.6]] }); // 3つの すじが 正面なので、たねを 2つ すかすと かおに 見えた
    bag(ctx, -80, 42, 38, 38, { pitch: -0.22, yaw: -0.36, roll: 0.09, seed: 95, old: 0.62 }, { hang: [K4, [-70, 30], [-78, 34]], tone: BAG_LATE, seeds: [[0.5, 0.12, 0.5 * third, 0.55], [0.58, 0.12, 2.5 * third, 1]] });
    bag(ctx, -47, 45, 19, 22, { pitch: -0.2, yaw: 0.6, roll: -0.08, seed: 94, young: 0.25 }, { hang: [K4, [-52, 33], [-48, 39]] });
    // つる。先は ほそく なって まきひげに かわる
    // その まきひげが ぼうに まきついて からだを ささえる（ぼうの うしろを 通る 半分は 描かない）
    const hold = Array.from({ length: 4 }, (_, i) => [[2, -72.2 - i * 2.7], [0.9, -71.7 - i * 2.7], [-0.6, -72 - i * 2.7], [-1.7, -73.1 - i * 2.7]]);
    for (const [c, wd] of [['#55762e', 1.05], ['#b6d07c', 0.55]]) curves(ctx, [[[5, -68], [6.6, -70.4], [4.6, -72.6], [2, -72.2]], ...hold], c, wd);
    whorl(ctx, -1.6, -81.2, -2.75, 7, 2.6, 1, 1.3);
    const S = vine(ctx, V, [2.5, 2.4, 2.3, 2.2, 1.9, 1], { ...BALLOON_STEM, n: 84 });
    cutEnd(ctx, S, ['#e6efc0', '#8fae5c'], '#46682e');
  },
};

// 2まいめ: かわいて うすちゃいろに なった ふくろ。手前の へやの 紙が まるごと とれて、中の つくり（まんなかの すじから 出る うすい しきりと、
// そこに ついた たね）が 見える ところ。3つの へやが それぞれ ふくらむ、うすい 紙の ふうせんに 見せる。
// たねの もようが 名物なので、ふくろの 中の たねを まるい わくの 中に 大きく して 見せる。ふくろの 中・そばに おちた たね（ぜんぶで 3つ）は みな おなじ 大きさ
// （わくなしで 大きい たねと 小さい たねを ならべると、大きさが ばらばらの ボールや おもちゃに 見えた。とれた 紙を よこに おくと かれはや ふね、とりに 見えた）。
// 黒い つやつやの 玉に すると オリーブに 見えるので つやを けし、ハートの むきも 1つずつ かえる
// ハートは たねの まるい 面に はりついて いる（ふちに よるほど つぶれる）。[px, py] = ハートの まんなかが どちらへ よるか、rot = ハートの かたむき
function heartSeed(ctx, x, y, R, [px, py], rot, seed, heartOn = true) {
  const q = seeded(seed);
  const out = Array.from({ length: 26 }, (_, i) => pol((i / 26) * TAU, R * (1 + 0.012 * Math.sin((i / 26) * TAU * 3 + seed) + 0.012 * Math.sin((i / 26) * TAU * 2 + seed * 2))).map((v, k) => v + (k ? y : x)));
  shape(ctx, out, rgrad(ctx, x - R * 0.36, y - R * 0.42, R * 1.66, ['#5c5651', '#443f3b', '#322e2b', '#211e1c', '#161413']), '#0c0b0a', 0.4);
  const [sx, cx, sy, cy] = [Math.sin(px), Math.cos(px), Math.sin(py), Math.cos(py)];
  // 面の 点（ハートの 中の 座標 → 玉の 上 → 画面）
  const on = (u, v) => {
    const l = Math.hypot(u, v);
    const k = l ? Math.sin(l) / l : 1;
    const [a, b, c] = [u * k, v * k, Math.cos(l)];
    const [b2, c2] = [b * cy + c * sy, c * cy - b * sy];
    return [x + (a * cx + c2 * sx) * R, y + b2 * R];
  };
  const half = [[0, -0.3], [0.1, -0.47], [0.27, -0.56], [0.45, -0.52], [0.57, -0.36], [0.57, -0.14], [0.46, 0.1], [0.28, 0.33], [0.1, 0.52]];
  const heart = [[0, -0.3, 1], ...half.slice(1), [0, 0.6, 1], ...half.slice(1).reverse().map(([a, b]) => [-a, b])];
  const wob = heart.map((_, i) => 1 + 0.018 * Math.sin(i * 0.9 + seed) + 0.012 * Math.sin(i * 1.7 + seed * 2)); // 型ぬきの ような きっちりした ハートだと おもちゃに 見えた
  const T = (k) => heart.map(([a0, b0, c], i) => {
    const [a, b] = [a0 * wob[i], b0 * wob[i]];
    const [u, v] = place([[a * k, b * k]], 0, 0, rot)[0]; return [...on(u, v), ...(c ? [1] : [])]; });
  within(ctx, out, () => {
    // つやけしの 皮の こまかい ざらつき
    const dust = [];
    for (let i = 0; i < 110; i++) { const [a, b] = pol(q() * TAU, R * Math.sqrt(q()) * 0.96); dust.push([x + a, y + b, 0.12 + q() * 0.16]); }
    dotsOf(ctx, dust, 'rgba(210,200,190,0.16)');
    edgeShade(ctx, x - R * 0.12, y - R * 0.16, R, R, '176,164,150', 0.34, 0.98, 1.2);
    if (!heartOn) return;
    shape(ctx, T(1.1), 'rgba(0,0,0,0.4)');
    const [h0, h1] = [on(...place([[0, -0.5]], 0, 0, rot)[0]), on(...place([[0, 0.5]], 0, 0, rot)[0])];
    shape(ctx, T(1), rgrad(ctx, h0[0] - R * 0.1, h0[1], R * 1.3, ['#fffefa', '#f8f4e8', '#e6decb']), '#b9ae98', 0.3);
    // こなを ふいた ような つやの ない 白
    const chalk = [];
    for (let i = 0; i < 60; i++) { const [a, b] = pol(q() * TAU, 0.6 * Math.sqrt(q())); const p = on(a, b); chalk.push([p[0], p[1], (0.05 + q() * 0.1) * (R / 11)]); }
    within(ctx, T(0.96), () => dotsOf(ctx, chalk, 'rgba(150,136,112,0.34)'));
    glow(ctx, x - R * 0.42, y - R * 0.5, R * 0.4, R * 0.3, '236,230,222', 0.14);
  });
}

// 下の かどを まるく した 形（よこから 見る 2まいめ用。もとの 形だと 下が たいらな 台に 見えた）
const POD_ROUND = [[0, 0.34, 0.63, 0.83, 0.95, 1, 0.97, 0.87, 0.7, 0.49, 0.26, 0], [0, 0.03, 0.11, 0.235, 0.385, 0.54, 0.685, 0.81, 0.905, 0.965, 0.993, 1]];
const SEED_R = 5.6;
const LENS = { x: 61, y: -8, r: 34 };
function balloonOpen(ctx) {
  const T = POD_DRY;
  shape(ctx, ell(-30, 40.4, 27, 2.8, 26), 'rgba(70,58,44,0.11)');
  // かれた え
  vine(ctx, [[-46, -47], [-39, -42], [-33, -36], [-31.4, -24]], [1.7, 1.5, 1.6, 2.2], { n: 18, fill: ['#e6d09c', '#bf9f68', '#917144'], edge: '#7a5c32' });
  tendril(ctx, -39, -42, -0.5, { lead: 8, loops: 2.4, r: 2.8, turn: 1, w: 1.15, tone: ['#917144', '#dcbd82'] });
  const S = podForm(-31, -26, 62, 64, { pitch: 0.24, roll: 0.02, ridge: 0.2, seed: 95, lobe: 0.03, prof: POD_ROUND }, { nt: 20, na: 48, rows: 5 });
  const { at, ridges, rim } = S;
  const [a0, a1] = [ridges[0] - 0.84, ridges[0] + 0.72]; // ひらいた へや（しきり → しきり）
  shape(ctx, rim, rgb(T.ramp[2]), T.edge, 0.48);
  // まんなかの すじ（しきりが あつまる 所）
  const mid = (t) => mixPt(at(0.05, 0), at(0.93, ridges[0]), t);
  const ts = [0.1, 0.15, 0.23, 0.33, 0.45, 0.57, 0.68, 0.78, 0.86, 0.92, 0.95];
  // ひらいた ふちは うすい 紙が ふぞろいに やぶれた 線（上は まるく つながる）
  const edge = (a, sd) => { const q = seeded(sd); return ts.map((t, i) => [...xy(at(t, i ? ridges[0] + (a - ridges[0]) * Math.min(1, 0.55 + i * 0.16) * (i > 8 ? 1 - (i - 8) * 0.2 : 1) + (i < ts.length - 1 ? (q() - 0.5) * 0.09 : 0) : ridges[0])), ...(q() < 0.35 ? [1] : [])]); };
  // 紙の やぶれめ: 点と 点の あいだに こまかい ぎざぎざを 入れる（なめらかな 線だと 木を ほった ふちに 見えた）
  const torn = (E, sd) => { const q = seeded(sd); return E.flatMap((p, i) => (i && i < E.length - 1 ? [p, ...[0.3, 0.62].map((t) => { const m = mixPt(p, E[i + 1], t + (q() - 0.5) * 0.2); return [m[0] + (q() - 0.5) * 1.3, m[1], ...(q() < 0.6 ? [1] : [])]; })] : [p])); };
  const [L, R] = [edge(a0, 3), edge(a1, 4)];
  const [tornL, tornR] = [torn(L, 6), torn(R, 7)];
  const hole = [...tornL, ...tornR.slice().reverse()];
  const [sx, sy] = mid(0.48);
  const pt = [sx + 5.4, sy + 5];
  within(ctx, rim, () => {
    podPaint(ctx, S.faces, T);
    // 紙の うすさ: 右下の ふちだけ ほそく かげ、むこうの 光が すけて ふちは あかるい
    edgeShade(ctx, -33, 3, 33, 34, '150,108,48', 0.36, 0.7, 1.16);
    curves(ctx, S.veins.side.map((l) => l.filter((_, i) => i % 2 === 0 || i === l.length - 1)), `rgba(${T.dark},0.34)`, 0.28);
    lines(ctx, S.veins.net, `rgba(${T.dark},0.36)`, 0.2, 'butt');
    // かわいた 紙の しわ（かげの すじと、その 左上の 光）。木の からに 見えない ように
    const folds = [[[0.3, -1.75], [0.4, -1.62], [0.5, -1.66]], [[0.66, -1.5], [0.72, -1.3], [0.8, -1.22]], [[0.42, 1.36], [0.53, 1.28], [0.62, 1.32]]].map((l) => l.map(([t, a]) => xy(at(t, a))));
    multi(ctx, folds.map((l) => taper(resample(l, 8), 0.4, 1.7)), `rgba(${T.dark},0.24)`);
    multi(ctx, folds.map((l) => taper(resample(l.map(([a, b]) => [a - 0.6, b - 0.4]), 8), 0.7, 0.1)), 'rgba(255,253,240,0.5)');
    podSeams(ctx, { ...S, ridges: ridges.slice(1) }, T, 44);
    glow(ctx, -53, -6, 9, 17, '255,253,238', 0.6);
    glow(ctx, -4.6, 12, 6, 15, '255,250,228', 0.55);
    // 中: いちばん おくの 紙（光が すけて あかるい）→ しきり 2まい（まんなかの すじから 左右の ふちへ）
    shape(ctx, hole, lgrad(ctx, -50, -14, -12, 34, ['#d9bb84', '#ecd8ab', '#fbf1d3']));
    const M = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(mid);
    within(ctx, hole, () => {
      for (const [E, c, sg] of [[L, ['#fdf5dc', '#f3e4bf', '#d9be8a'], -1], [R, ['#cdaf76', '#e6cf9e', '#faf0d2'], 1]]) {
        const [p0, p1] = sg < 0 ? [E[5], M[3]] : [M[3], E[5]];
        const wall = [...M, ...E.slice().reverse()];
        shape(ctx, wall, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], c));
        const vs = [1, 2, 3, 4, 5, 6].map((i) => { const [p, e] = [mid(0.1 + i * 0.125), E[Math.min(9, i + 2)]]; return [p, mixPt(mixPt(p, e, 0.4), [p[0], p[1] - 4], 0.4), mixPt(p, e, 0.75), xy(e)]; });
        curves(ctx, vs, 'rgba(146,108,54,0.34)', 0.28);
        const g = mixPt(mid(0.62), E[7], 0.55);
        glow(ctx, g[0], g[1], 9, 16, '255,252,234', 0.6);
      }
      for (const [k, a] of [[7, 0.07], [4.4, 0.09], [2.2, 0.13]]) stroke(ctx, [...hole, hole[0]].map(([a2, b2]) => [a2 + 0.7, b2 + 0.9]), `rgba(110,76,30,${a})`, k); // 紙の ふちが 中へ おとす かげ
      curves(ctx, [M.map(([a, b]) => [a + 0.6, b])], 'rgba(110,78,34,0.42)', 1.1);
      curves(ctx, [M], 'rgba(253,244,214,0.85)', 0.7);
      // まんなかの すじに みじかい えで ついた たね
      shape(ctx, ell(pt[0] + 1.4, pt[1] + 1.8, SEED_R, SEED_R, 18), 'rgba(96,66,26,0.22)');
      stroke(ctx, [[sx, sy - 1.6], [sx + 1.8, sy - 0.6], [sx + 3.6, sy + 2]], '#8a6a38', 1.5);
      stroke(ctx, [[sx, sy - 1.6], [sx + 1.8, sy - 0.6], [sx + 3.6, sy + 2]], '#f0dcab', 0.8);
      heartSeed(ctx, pt[0], pt[1], SEED_R, [0.05, 0.04], 0.12, 4);
    });
  });
  // やぶれた ふち: うすい 紙が すこし 外へ そって、白く 光る
  for (const [E, sg] of [[tornL, -1], [tornR, 1]]) {
    multi(ctx, [[...E, ...E.map(([a, b], i) => [a + sg * (0.4 + 1.2 * Math.sin(i * 0.9 + sg) ** 2), b + 0.2]).reverse()]], '#fffaea', 'rgba(140,104,52,0.7)', 0.22);
  }
  shape(ctx, rim, null, T.edge, 0.28);
  // そばに おちた たね 2つ（ふくろの 中の たねと おなじ 大きさ）。1つは うらがわ
  for (const [x, y] of [[14, 40.4], [30, 41.2]]) shape(ctx, ell(x + 1, y, SEED_R * 1.08, 1.3, 16), 'rgba(70,58,44,0.16)');
  heartSeed(ctx, 14, 35, SEED_R, [-0.34, -0.12], -0.42, 5);
  heartSeed(ctx, 30, 35.8, SEED_R * 0.97, [0, 0], 0, 9, false);
  // 大きく した ところ: ふくろの 中の たねを かこむ 小さな わと、大きな わ
  const ring = '#8f98a6';
  const small = SEED_R + 2.4;
  const lens = ell(LENS.x, LENS.y, LENS.r, LENS.r, 56);
  lines(ctx, [[[pt[0] + 1.6, pt[1] - small + 0.2], [LENS.x - 25, LENS.y - 23]], [[pt[0] + 1.6, pt[1] + small - 0.2], [LENS.x - 24.4, LENS.y + 23.6]]], ring, 0.6);
  shape(ctx, ell(pt[0], pt[1], small, small, 26), null, '#5f6875', 0.8);
  shape(ctx, lens, lgrad(ctx, LENS.x - 24, LENS.y - 24, LENS.x + 24, LENS.y + 24, ['#e3cb98', '#f1e0b8', '#fbf2d8']));
  within(ctx, lens, () => {
    // うしろの しきり（まんなかの すじと 脈）も いっしょに 大きく
    const [x, y] = [LENS.x, LENS.y];
    const rib = [[x - 17, y - 38], [x - 18.6, y - 14], [x - 18, y + 12], [x - 19.4, y + 38]];
    shape(ctx, [[x - 40, y - 40, 1], ...rib, [x - 40, y + 40, 1]], lgrad(ctx, x - 36, y, x - 18, y, ['#fbf1d4', '#dcc28e']));
    curves(ctx, [[[x - 18, y - 16], [x - 26, y - 24], [x - 36, y - 26]], [[x - 18.4, y + 4], [x - 27, y - 2], [x - 38, y - 3]], [[x - 18.6, y + 22], [x - 27, y + 17], [x - 36, y + 17]], [[x - 17.6, y - 24], [x - 2, y - 28], [x + 16, y - 36]], [[x - 18, y + 20], [x, y + 25], [x + 20, y + 23], [x + 34, y + 14]], [[x + 2, y + 25], [x + 8, y + 31], [x + 10, y + 38]], [[x + 14, y - 33], [x + 24, y - 20], [x + 36, y - 16]]], 'rgba(146,108,54,0.36)', 0.5);
    // みじかい え（すじの 中から 出て、たねの うしろへ）
    for (const [c, w] of [['#8a6a38', 4.4], ['#efdaa6', 3.2]]) stroke(ctx, [[x - 17, y - 17.6], [x - 13, y - 15.4], [x - 8, y - 9]], c, w);
    curves(ctx, [rib.map(([a, b]) => [a + 1.1, b])], 'rgba(110,78,34,0.32)', 2.6);
    curves(ctx, [rib], '#fbf0cf', 1.8);
    for (const [d, a] of [[3.4, 0.1], [2, 0.14]]) shape(ctx, ell(x + 2 + d, y + 1 + d * 1.2, 21.4, 21.4, 30), `rgba(96,66,26,${a})`);
    heartSeed(ctx, x + 2, y + 1, 21, [0.05, 0.04], 0.12, 4);
    edgeShade(ctx, x, y, LENS.r, LENS.r, '90,72,44', 0.16, 0.86, 1.02);
  });
  shape(ctx, lens, null, ring, 1.3);
}

export const SPECIES = { figTree, pomegranate, akebiVine, crowGourd, balloonVine };
export const MARK_POINTS = {
  figTree: [[45.4, 15], [-82, 60], [-41, -5], null],
  pomegranate: [[25, 22], [53, 45], [29, 6], [66, -41]],
  akebiVine: [[-30.4, 27], [-12, 43.5], [82, 2], [-82, -46]],
  crowGourd: [[-83, -12], [61.6, 15], [104.4, -4.6], null],
  balloonVine: [[-90, -10], [73.2, -78.4], [-50, 19.6], null],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
figTree.alt = {
  box: [-56, -39, 60, 39],
  draw: figInside,
  marks: [[3, 45, 12]],
};
crowGourd.alt = {
  box: [-87, -86, 102, 52],
  draw: crowNight,
  marks: [[3, -48, 6]],
};
balloonVine.alt = {
  box: [-66, -52, 97, 45],
  draw: balloonOpen,
  marks: [[3, 72, -12]],
};
