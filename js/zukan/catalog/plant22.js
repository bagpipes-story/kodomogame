// catalog/plant22.js — しょくぶつの ずかん画: やさいと サトウキビ（v0.47.0 で 足す 5種）。部品は plant.js、作り方は plant17.js・plant18.js と 同じ。
// いま いる 120種と かげでも 色でも まちがわない ように、種類ごとに「りんかくの 主役」を 1つ きめて ある:
//   ソラマメ ＝ 上を むく ふとくて なめらかな さや（まめの ふくらみ 3〜4つ）と、黒い もんの ある 白い 大きな 花
//   アスパラガス ＝ 4本だけの ふとい くき。先は うろこが かさなって とがる（ツクシは 細くて、わに なる はかまと まるい あたま）
//   カブ ＝ たてより よこが 広い 白い たま、1本だけの しっぽの ような ね、切れこみの ない スプーンの は
//   ゴボウ ＝ 絵の 高さの 半分より ながい、とても 細い 茶色の ね と、あいだを あけた ハートの は
//   サトウキビ ＝ 赤むらさきの ふとい くき 3本と、中まで つまった 大きな 切り口
// 写真は 5種とも 見くらべられなかった（さがした サイトに つながらないか、ことわられた）。文の しりょう（大学や 県の しりょうの
// ソラマメの 四角い くき・小葉の 数・さやの むき・まめの はしに ある へそ、サトウキビの ふしの ならび・ふしの あいだの 長さ、アスパラガスの うろこの ような は）と
// 調べた メモの 比率だけで 決めて いる。

import { PI, trace, shape, within, rgrad, lgrad, seeded, ell, resample } from '../draw.js';
import { TAU, place, soilShadow } from './plant.js';

// ---------- 5種で 使う 部品 ----------

const clamp = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c, a = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')},${a})`;
const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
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
  ctx.fillStyle = fill;
  ctx.fill();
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

// たくさんの 小さな 点 [x, y, 半径] を 1つの パスで
function speck(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
  ctx.fillStyle = color;
  ctx.fill();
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
  const H = c.map((_, i) => h(i / n)); // 太さは はじめに 1回だけ 計算する（点ごとに 計算すると おそい）
  const L = c.map((p, i) => [p[0] + N[i][0] * H[i], p[1] + N[i][1] * H[i]]);
  const R = c.map((p, i) => [p[0] - N[i][0] * H[i], p[1] - N[i][1] * H[i]]);
  return { c, N, L, R, h, H, n, out: [...L, ...R.slice().reverse()], at: (t, v) => {
    const x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, k = lerp(H[i], H[i + 1], f) * v;
    return [lerp(c[i][0], c[i + 1][0], f) + lerp(N[i][0], N[i + 1][0], f) * k, lerp(c[i][1], c[i + 1][1], f) + lerp(N[i][1], N[i + 1][1], f) * k];
  } };
}

// さきへ ほそく なる すじ（脈・ひげ・糸）
const taper = (pts, w0, w1 = 0.06, n = 6) => band(pts, [w0 / 2, w1 / 2], n).out;

// まるい 立体の つつ（さや・くき・ね）。たてに nv 本の 帯に 分け、帯ごとに 面の むきから 光の あたりぐあいを 計算して、長さの むきの グラデーションで ぬる。
// 太さ half が ふくらんだり くびれたり すると、その ふくらみにも 光と かげが つく（1色の 光の すじを のせる だけだと、さやが ピーマンや ソーセージの ような つるつるの つつに 見える）
// step = 色の だんを 何点おきに おくか（t → はい/いいえ の 式でも よい。はいの ところと 5点おきに おく）
// tone(t, v, k) → [r, g, b]。t = 長さの むき、v = 1（左の ふち）〜 -1（右の ふち）、k = 光の あたりぐあい（-1〜1）
const LIGHT = [-0.46, -0.62, 0.636]; // 光は 左上の 手前から
function solid(ctx, pts, half, tone, { n = 24, nv = 11, step = 2, edge = null, edgeW = 0.4 } = {}) {
  const B = band(pts, half, n);
  let len = 0;
  for (let i = 1; i <= n; i++) len += Math.hypot(B.c[i][0] - B.c[i - 1][0], B.c[i][1] - B.c[i - 1][1]);
  if (edge) lines(ctx, [B.L, B.R], edge, edgeW * 2); // はしには 線を 引かない（つなぎめに わが 出て タケに 見える）
  const { H } = B;
  const slope = B.c.map((_, i) => ((H[Math.min(n, i + 1)] - H[Math.max(0, i - 1)]) / (len * (Math.min(n, i + 1) - Math.max(0, i - 1)))) * n);
  const mids = [];
  for (let i = 0; i <= n; i++) if (typeof step === 'function' ? step(i / n) || i % 5 === 0 : i % step === 0) mids.push(i);
  if (mids[mids.length - 1] !== n) mids.push(n);
  for (let j = 0; j < nv; j++) {
    // ふちに ちかい 帯ほど 細く（まるみの かげが なめらかに なる）
    const v0 = Math.sin((1 - (2 * j) / nv) * PI / 2), v1 = Math.sin((1 - (2 * (j + 1)) / nv) * PI / 2), v = (v0 + v1) / 2;
    const e = j < nv - 1 ? 0.06 : 0; // となりの 帯の 下へ すこし もぐらせる（さかいめに 白い すきまを 出さない）
    const row = (u) => B.c.map((p, i) => [p[0] + B.N[i][0] * H[i] * u, p[1] + B.N[i][1] * H[i] * u]);
    const a = row(v0), c = row(v);
    const b = row(Math.max(-1, v1 - e));
    const p0 = c[0], p1 = c[n];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l2 = dx * dx + dy * dy || 1;
    const g = ctx.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
    let last = 0;
    for (const i of mids) {
      const m = c[i], N = B.N[i], z = Math.sqrt(1 - v * v), s = slope[i];
      const q = Math.hypot(1, s);
      const nx = N[0] * v + N[1] * s, ny = N[1] * v - N[0] * s; // すすむ むき = (-N[1], N[0])。先へ ほそく なる ところは 先の ほうを むく
      const k = (nx * LIGHT[0] + ny * LIGHT[1] + z * LIGHT[2]) / q;
      last = i === 0 ? 0 : i === n ? 1 : Math.min(1, Math.max(last, ((m[0] - p0[0]) * dx + (m[1] - p0[1]) * dy) / l2));
      g.addColorStop(last, rgb(tone(i / n, v, k)));
    }
    polys(ctx, [[...a, ...b.reverse()]], g);
  }
  return B;
}
// 光の あたりぐあい k から、くらい → あかるい 色の だんへ
const lit = (stops, k, gain = 1) => ramp(stops, 0.5 + (k - 0.45) * 0.9 * gain);

// は 1まい（やわらかい 面）。mid = つけね → 先の まんなかの 線、half(t) = 半分の はば、l・r = 左右の はばの わりあい（せまい ほうが むこうへ かたむく）。
// まんなかを さかいに かた ほうを あかるく、脈の あいだを 1つずつ ふくらませる。pal = [光, ふつう, かげ, こい かげ]。bald = つけねの 脈の うすい ところ、
// small = 小さく 見える は（点を へらして はやく 描く）
function blade(ctx, mid, half, { l = 1, r = 1, pal, seed = 1, ribs = 5, wave = 0.05, waves = 3, dim = 0, edge = '#2f5a26', edgeW = 0.36, vein = [226, 240, 190], rise = 0.16, midW = 0.9, midA = 0.8, bald = 0.1, shine = 0.16, small = false } = {}) {
  const q = seeded(seed * 37 + 5); // いちばん 先の 脈は 描かない（左右が つながって、はの 先に わが 見えた）
  const ph = [q() * 6, q() * 6];
  const n = small ? 11 : 26;
  const B = band(mid, half, n);
  const S = (t, v) => B.at(t, v * (v > 0 ? l : r) * (1 + wave * Math.abs(v) * (Math.sin(t * waves * TAU + ph[v > 0 ? 0 : 1]) + 0.5 * Math.sin(t * waves * 2.3 * TAU + ph[v > 0 ? 1 : 0]))));
  const m = small ? 14 : 30, h = m >> 1;
  const L = span(m, (t) => S(1 - (1 - t) ** 1.3, 1)), R = span(m, (t) => S(1 - (1 - t) ** 1.3, -1)), M = span(m, (t) => S(1 - (1 - t) ** 1.3, 0));
  const out = [...L, ...R.slice().reverse()];
  const w = L[h][0] + L[h][1] * 1.2 < R[h][0] + R[h][1] * 1.2 ? 1 : -1; // 光の あたる がわ
  const tone = pal.map((c) => mix(c, [28, 58, 44], dim));
  lines(ctx, [out], edge, edgeW * 2);
  polys(ctx, [out], rgb(tone[1]));
  for (const sg of [1, -1]) {
    const side = sg > 0 ? L : R, on = sg === w;
    const [a, b] = [M[h], side[h]];
    polys(ctx, [[...M, ...side.slice().reverse()]], lgrad(ctx, a[0], a[1], b[0], b[1], (on ? [0.5, 0.16, 0.36] : [0.84, 0.56, 0.62]).map((k) => rgb(ramp(tone, k)))));
    const rows = [];
    for (let i = 0; i <= ribs; i++) {
      const t0 = bald + ((i + (sg > 0 ? 0.35 : 0) + q() * 0.25) / (ribs + 0.6)) * (0.9 - bald);
      rows.push([0, 0.3, 0.6, 0.84, 0.97].map((f) => S(Math.min(0.985, t0 + rise * (f * 0.45 + f * f * 0.55) * (1 - t0 * 0.55)), sg * f)));
    }
    rows.forEach((v, i) => { // 脈の あいだの ふくらみ
      const nx = rows[i + 1] ?? [M[m], M[m], M[m], M[m], M[m]];
      const [p, f] = [v[2], nx[2]];
      const flip = p[0] + p[1] * 1.2 > f[0] + f[1] * 1.2;
      const [g0, g1] = flip ? [f, p] : [p, f];
      if (small && !on) polys(ctx, [[...v, ...nx.slice().reverse()]], rgb(i % 2 ? tone[3] : [240, 250, 214], 0.09)); // 小さい はの くらい がわは 1色で たりる（はやく 描く）
      else polys(ctx, [[...v, ...nx.slice().reverse()]], lgrad(ctx, g0[0], g0[1], g1[0], g1[1], [rgb(tone[3], 0.06), rgb([240, 250, 214], on ? 0.24 : 0.13), rgb(tone[3], on ? 0.16 : 0.26)]));
    });
    const twigs = [];
    rows.forEach((v, i) => { const nx = rows[i + 1]; if (nx) for (const f of [1, 2, 3]) twigs.push([mix(v[f], v[f + 1], q() * 0.6), mix(mix(v[f], nx[f], 0.5), nx[f + 1], 0.12), mix(nx[f], nx[Math.min(4, f + 1)], q() * 0.4)]); });
    if (!small) lines(ctx, twigs, rgb(vein, 0.2), 0.18);
    if (!small) polys(ctx, rows.slice(0, ribs).map((v) => taper(v.map(([x, y]) => [x + 0.25, y + 0.32]), 0.42, 0.08, 6)), rgb(tone[3], 0.35));
    if (small) lines(ctx, rows.slice(0, ribs), rgb(vein, on ? 0.6 : 0.46), 0.26);
    else polys(ctx, rows.slice(0, ribs).map((v) => taper(v, 0.44, 0.08, 6)), rgb(vein, on ? 0.6 : 0.46));
  }
  if (shine) {
    const c = S(0.52, 0.5 * w), z = B.h(0.52);
    within(ctx, out, () => glow(ctx, c[0], c[1], z * 0.9, z * 0.7, [244, 250, 236], shine));
  }
  // まんなかの 脈: つけねでは うすく とけこみ、とちゅうから 見える（はしまで あかるい 1本だと つのに 見える）
  const ms = span(14, (t) => S(0.02 + t * 0.95, 0));
  const [m0, m1] = [M[0], M[m]];
  polys(ctx, [taper(ms.map(([x, y]) => [x + 0.35, y + 0.4]), midW * 1.1, 0.12, 14)], rgb(tone[3], 0.35));
  polys(ctx, [taper(ms, midW, 0.12, 14)], lgrad(ctx, m0[0], m0[1], m1[0], m1[1], [0.15, 0.7, 1, 0.95, 0.8].map((k) => rgb(vein, k * midA))));
  return { S, out };
}

// 土の 線（ほった ように 見せる）。まんなかは あつく、両はしへ うすく きえ、下の ふちは でこぼこに くずれる
// （同じ あつさで はしが 切れると うかんだ 板に、細い 2本の 線だけだと ひげや うでに 見えた）。x0・x1 = 両はし、deep = まんなかの あつさ。
// firm = まんなかが 大きな たまで かくれる とき、その 半分の はば: たまの きわまで 同じ こさの 土を つづける（まんなかから うすく すると、両がわに うすい よごれが 2つ のこった だけに 見えた）
function softSoil(ctx, x0, x1, y, deep, seed = 1, firm = 0) {
  const q = seeded(seed * 91), ph = q() * 6, hump = (t) => Math.sin(PI * t) ** 0.7;
  const top = span(30, (t, i) => [lerp(x0, x1, t), y - 1.2 * hump(t) + Math.sin(i * 1.7 + ph) * 0.4 + (q() - 0.5) * 0.7]);
  const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, c = [140, 110, 80];
  within(ctx, [...top, [x1, y + deep * 2], [x0, y + deep * 2]], () => {
    for (const [dx, k, h, a] of [[0, 1, 1.5, 0.55], [0, 0.6, 1.3, 0.45], [-0.45, 0.5, 0.9, 0.5], [0.45, 0.5, 1, 0.5]]) glow(ctx, cx + rx * dx, y - 0.6, rx * k, deep * h, c, a);
  });
  if (firm) { // 地面の 線: たまの きわが いちばん こく あつく、外へ すこしずつ 細く うすく なる
    const low = span(34, (t, i) => { const d = Math.abs(t * 2 - 1), h = clamp((1 - d) / (1 - firm / rx)); return [lerp(x0, x1, t), y + 0.2 + (deep * 0.74 * h ** 0.7 + (Math.sin(i * 2.3 + ph) * 0.5 + (q() - 0.5) * 0.9) * h)]; });
    const fx = (firm / rx) * 0.5;
    const g = ctx.createLinearGradient(x0, y, x1, y);
    for (const [t, a] of [[0, 0], [(0.5 - fx) * 0.35, 0.4], [0.5 - fx, 0.52], [0.5 + fx, 0.52], [1 - (0.5 - fx) * 0.35, 0.4], [1, 0]]) g.addColorStop(t, rgb([150, 119, 86], a));
    shape(ctx, [...top, ...low.reverse()], g);
    lines(ctx, [top.slice(2, 29)], (() => { const e = ctx.createLinearGradient(x0, y, x1, y); for (const [t, a] of [[0.06, 0], [0.3, 0.42], [0.7, 0.42], [0.94, 0]]) e.addColorStop(t, rgb([104, 78, 54], a)); return e; })(), 0.5, true);
    for (const sg of [-1, 1]) { // たまの きわに おちる かげと、大きめの つちくれ
      glow(ctx, cx + sg * firm, y + 1.4, 6, 3.4, [84, 62, 44], 0.5);
      for (let i = 0; i < 6; i++) {
        const u = (i + q()) / 6, r = lerp(1.45, 0.7, u) * (0.8 + q() * 0.4), x = cx + sg * (firm + 1.5 + u * (rx - firm) * 0.72), k = mix([152, 122, 90], [186, 158, 124], q());
        const p = ell(x, y + 0.4 + q() * deep * 0.42 * (1 - u), r * 1.25, r * 0.85, 8, q() * 3).map(([a, b]) => [a + (q() - 0.5) * r * 0.3, b + (q() - 0.5) * r * 0.3]);
        shape(ctx, p, lgrad(ctx, x - r, y - r, x + r, y + r + 1.5, [rgb(mix(k, [226, 206, 176], 0.4)), rgb(k), rgb(mix(k, [70, 50, 34], 0.25))]), 'rgba(84,62,42,0.4)', 0.16);
      }
    }
  }
  // つちくれ: まんなかほど 多く、下へ いくほど 小さく まばらに
  for (let i = 0; i < 100; i++) {
    const t = clamp(0.5 + (q() + q() - 1) * 0.44), d = q() ** 1.4, r = (0.35 + q() * q() * 1.25) * (1 - 0.45 * d), yy = lerp(y - 0.9, y + deep * 1.35, d) * hump(t) + y * (1 - hump(t));
    shape(ctx, ell(lerp(x0, x1, t), yy, r * 1.25, r * 0.85, 7, q() * 3), rgb(mix([122, 95, 68], [186, 160, 128], q()), (0.9 - 0.45 * d) * Math.min(1, hump(t) * 1.3)), 'rgba(84,62,42,0.3)', 0.14);
  }
}

// ---------- ソラマメ ----------
// 四角い くきの 下の ほうに 上を むく ふとい さや、上の ほうに 黒い もんの ある 白い 花。
// トウガラシ・オクラ・バナナに 見えない ため: さやは つるつるで 先が まるく、まめ 3〜4つ ぶんの ふくらみを 光と かげで はっきり 出す（すじも けも ない）。
// カラスノエンドウに 見えない ため: は の 先に まきひげを つけず、小葉は 大きく まるい 白っぽい みどり。エダマメに 見えない ため: さやを たばに せず、1〜2本ずつ 上へ 立てる。
// さやは ゆびの ように ふとく（長さは 太さの 4ばい くらい。本物より すこし ふとめ）、ふくらみは あさく なだらかに する（細くて ふかく くびれると、エダマメや エンドウに 見えた）。
// 花の もんが 目に 見えない ため: 花は よこから 見て、手前の 花びらの もんを 1つだけ はっきり 見せ、高さ・大きさ・ひらきかた・むきを 3つとも かえる
// （正面から 2つ、または 同じ 高さに 左右 1つずつ ならべると、パンダや ウシの かおに 見え、同じ 花を 右だけに 3つ 重ねると はんこに 見えた）。
// すじの ある うしろの 花びらを 大きく 見せて、まず 花だと 分かる ように する。

const BEAN_POD = [[44, 92, 36], [84, 142, 54], [134, 186, 80], [206, 232, 142]];
const BEAN_LEAF = [[196, 218, 184], [148, 186, 150], [100, 146, 114], [64, 106, 84]];

// さや 1本。(x, y) = くきに つく 所、ang = 上（0）からの かたむき（度）、l = 長さ、w = 半分の 太さ、bend = まがり、beans = まめの 数、sg = 光の こまかい ちがい
// 先の くちばしは さやの りんかくの つづきに する（べつの 三角を のせると、はりつけた とんがりぼうしに 見えた）
// big = 大きく 見せる とき: 帯を 細かく して（あらいと スイカや キュウリの しまに 見えた）、線を 細く、ふくらみの 光と かげを つよく する
function beanPod(ctx, [x, y, ang, l, w, bend, beans, seed], dim = 0, big = false) {
  const q = seeded(seed * 47 + 5);
  const a = ((ang - 90) * PI) / 180;
  const P = (pts) => place(pts, x, y, a);
  const k0 = 0.2, k1 = 0.86; // まめの はいって いる ところ
  const bump = (t) => (t < k0 - 0.06 || t > k1 + 0.05 ? 0 : Math.cos(((t - k0) / (k1 - k0)) * (beans - 1) * TAU));
  const K = (l + 3.4) / l; // くちばしを ふくめた 長さ。はかる ときの t は さやの 長さが 1
  const half = (z) => {
    const t = Math.min(1, z * K), beak = 0.18 * clamp((z * K - 0.8) * 12) * (1 - clamp((z * K - 0.9) / (K - 0.9)) ** 1.3 * 0.92);
    const body = t < 0.17 ? 0.2 + 0.72 * Math.sin((t / 0.17) * PI * 0.5) ** 1.5 : t < 0.7 ? 0.92 + 0.08 * Math.sin(((t - 0.17) / 0.53) * PI) : 0.92 * (1 - ((t - 0.7) / 0.3) ** 3);
    return w * (Math.hypot(body, beak) + 0.045 * bump(t) * clamp((t - 0.1) * 8) * clamp((0.95 - t) * 8)) + 0.1;
  };
  const pts = P([[1.5, 0], [l * 0.33, bend * 0.3], [l * 0.66, bend * 0.42], [l * 0.9, bend * 0.1], [l + 0.8, -bend * 0.25], [l + 3.4, -bend * 0.6]]);
  const tone = (z, v, k) => {
    const t = z * K;
    const c = lit(BEAN_POD, k + (big ? 0.12 : 0.07) * bump(t) * (1 - v * v) + 0.03);
    return mix(mix(mix(c, [214, 222, 140], 0.3 * clamp((t - 0.9) * 9)), [122, 112, 58], 0.75 * clamp((t - 1.02) * 14)), [30, 66, 40], dim);
  };
  const B = solid(ctx, pts, half, tone, { n: 40, nv: big ? 25 : 11, step: big ? 2 : 4, edge: '#2f5c28', edgeW: big ? 0.2 : 0.42 });
  const at = (t, v) => B.at(t / K, v);
  // ぬいめ（かた ほうの ふちに そった うすい すじ）
  const s = bend < 0 ? 1 : -1;
  lines(ctx, [span(18, (t) => at(0.06 + t * 0.9, s * 0.8))], 'rgba(40,84,34,0.55)', big ? 0.2 : 0.34, true);
  lines(ctx, [span(18, (t) => at(0.06 + t * 0.9, s * 0.7))], 'rgba(216,238,160,0.4)', big ? 0.2 : 0.28, true);
  // つや: 光の あたる がわに そって 1本。ふくらみの 上で 広がり、あいだで 細く うすく なる。つよい 光は 1つか 2つの ふくらみにだけ
  // （ふくらみ ぜんぶに 白い だ円を 同じ ように のせると、おもちゃや 白い ビーズの ならびに 見えた）
  const m = B.N[20], w1 = m[0] + m[1] * 0.6 < 0 ? 1 : -1;
  within(ctx, B.out, () => {
    for (const [k, al] of [[1, 0.13], [0.68, 0.15], [0.38, 0.16]]) {
      const edge = (sg) => span(26, (t) => { const u = lerp(0.1, 0.93, t); return at(u, w1 * (0.42 + sg * k * (0.17 + 0.12 * bump(u)) * Math.sin(PI * clamp(t * 0.94 + 0.03)) ** 0.6)); });
      polys(ctx, [[...edge(1), ...edge(-1).reverse()]], `rgba(244,252,214,${al})`);
    }
    const star = seed % beans, two = seed % 2 ? (star + 2) % beans : -1;
    for (let i = 0; i < beans; i++) {
      const t = k0 + ((k1 - k0) * i) / (beans - 1);
      if (i === star || i === two) {
        const [x0, y0] = at(t - 0.03, 0), [x1, y1] = at(t + 0.03, 0), d = Math.atan2(y1 - y0, x1 - x0), e = i === star ? 1 : 0.62, [hx, hy] = at(t + (q() - 0.5) * 0.04, w1 * 0.45);
        for (const [k, al] of [[1, 0.2], [0.72, 0.25], [0.42, 0.42]]) shape(ctx, ell(hx, hy, w * 0.52 * e * k, w * 0.15 * e * k, 12, d), `rgba(255,255,250,${al * e})`);
      }
      if (i < beans - 1 && !big) { // 大きく すると 帯の はしが 見えて、いもむしの ふしに 見えた
        const u = t + (k1 - k0) / (beans - 1) / 2;
        const g = (o) => span(6, (f) => at(u + o + 0.012 * (1 - (f * 2 - 1) ** 2), f * 1.9 - 0.95));
        polys(ctx, [[...g(-0.045), ...g(0.045).reverse()], [...g(-0.024), ...g(0.024).reverse()]], 'rgba(38,84,34,0.07)');
      }
    }
  });
  // つけねの がくの なごり: 小さな みどりの さじ形の は が さやの くびを つつむ
  const c = P([[-0.9, -1.2], [0.5, -1.9], [2.2, -2.25], [4.2, -2.4, 1], [2.9, -1.05], [4.8, 0.1, 1], [2.8, 1.1], [3.7, 2.1, 1], [2, 1.95], [0.5, 1.8], [-0.9, 1.2]]);
  shape(ctx, c, lgrad(ctx, c[1][0], c[1][1], c[9][0], c[9][1], ['#c6d896', '#8fae62', '#64863f']), '#41622e', big ? 0.18 : 0.3);
  return B;
}

// 花。(x, y) = くきに つく 所、dir = 1 で 右むき・-1 で 左むき、ang = 上への かたむき（度）、s = 長さ
// うしろに 立つ 大きな 花びら（こい むらさきの すじ）、手前に 2まいの つばさ（まんなかに 黒い もん）
// view: 0 = よこから、1 = ななめ 前から（うしろの 花びらが ひろく 見え、つばさは みじかく 見える）
function beanFlower(ctx, [x, y, dir, ang, s, seed, open = 1, view = 0]) {
  const q = seeded(seed * 19 + 3);
  const a = (-ang * PI) / 180;
  const c = Math.cos(a), sn = Math.sin(a);
  const P = (pts) => pts.map((p) => { const u = p[0] * s, v = p[1] * s; const o = [x + dir * (u * c - v * sn), y + u * sn + v * c]; if (p[2]) o.push(1); return o; });
  const j = () => (q() - 0.5) * 0.06;
  const white = (p, from, to, list) => { const [[ax, ay], [bx, by]] = P([from, to]); shape(ctx, P(p), lgrad(ctx, ax, ay, bx, by, list), '#8d8a86', 0.36); };
  // 旗の 花びら: 立ちあがって 先が すこし うしろへ そる。右と 左の 半分が まんなかで おれる
  const F = ([u, v]) => [0.6 + (u - 0.66) * (1 + 0.42 * view * clamp(-v * 1.6)) - 0.02 * view, v * (1 - 0.04 * view)];
  const sh = 1 - open; // ひくく ひらいた 花は 先の かども まるく おとす（高さだけ ちぢめると、上の ふちが 四角く なった）
  const flag = [[0.2, -0.05], [0.29, -0.34], [0.33 + j(), -0.66 + sh * 0.3], [0.45, -0.9 * open], [0.62 + j(), -1.01 * open + j()], [0.8 - sh * 0.1, -0.95 * open - sh * 0.1], [0.95 - sh * 0.1, -0.93 * open + j() + sh * 0.2], [1.08 - sh * 0.2, -0.76 * open + sh * 0.35], [1.08 + j() - sh * 0.15, -0.5 + sh * 0.6], [0.94, -0.26], [0.72, -0.06], [0.4, 0.04]].map(F);
  white(flag, [0.35, -0.9], [0.9, -0.1], ['#ffffff', '#fbfaf6', '#efece4', '#d9d6cb']);
  within(ctx, P(flag), () => {
    polys(ctx, [P([[0.36, 0], [0.6, -0.5], [0.82, -0.96 * open], [1.12, -0.96], [1.12, 0]].map(F))], 'rgba(150,150,142,0.16)');
    lines(ctx, [P([[0.4, -0.08], [0.62, -0.5], [0.8, -0.93 * open]].map(F))], 'rgba(120,112,116,0.55)', 0.3, true);
    // こい むらさきの すじ: つけねから 先へ ひろがり、先の 手前で きえる
    polys(ctx, [[0.4, -0.72], [0.47, -0.8], [0.56, -0.84], [0.66, -0.82], [0.76, -0.78], [0.84, -0.7], [0.92, -0.6], [0.96, -0.46], [0.9, -0.34]].map(([u, v], i) => taper(P([[0.36, -0.06], [lerp(0.38, u, 0.5) + (i - 4) * 0.012, v * 0.52 - 0.04], [u, v * open * (0.88 + q() * 0.2)]].map(F)), 0.62, 0.1, 6)), 'rgba(84,44,72,0.8)');
    const [g] = P([[0.4, -0.06]]);
    glow(ctx, g[0], g[1], s * 0.3, s * 0.24, [96, 60, 84], 0.45);
  });
  const W = ([u, v]) => [0.27 + (u - 0.34) * (1 - 0.14 * view), v * (1 + 0.06 * view)]; // つばさ。ななめ 前からだと みじかく 見える
  // むこうの つばさは 細く のぞく だけ（ひろく 見せると、黒い もんに かぶさる まぶたに 見えた）。ななめ 前からだと 先が 外へ ひらく。
  // もんを ぼんやり 見せると よごれに 見えたので 描かない
  const far = [[0.4, -0.08], [0.66, lerp(-0.2, -0.27, view)], [1.0, lerp(-0.235, -0.34, view)], [1.24, lerp(-0.16, -0.27, view)], [lerp(1.34, 1.4, view), -0.02], [1.24, 0.16], [0.6, 0.12]];
  white(far.map(W), [0.5, -0.26], [1.1, 0.14], ['#fbfaf6', '#f0ede6', '#dad7cd']);
  // 手前の つばさ
  const wing = [[0.32, -0.02], [0.52, -0.13 + j()], [0.78, -0.17 + j() * 0.6], [1.04, -0.13], [1.24 + j(), 0.03], [1.27, 0.22 + j()], [1.12, 0.36], [0.86, 0.34 + j()], [0.56, 0.2], [0.34, 0.06]].map(W);
  white(wing, [0.5, -0.2], [0.85, 0.36], ['#ffffff', '#ffffff', '#f2f0ea', '#d6d3c9']);
  within(ctx, P(wing), () => {
    // 黒い もん: 花びらの まんなかに、かどの ない ななめの しずくの 形。まわりに 白い ところを のこす（花びらの ふちで 切れると、あいた 黒い 口に 見えた）。
    // 大きさ・ひらたさ・むきは 花ごとに すこし かえる。つやは つけない（目玉に 見える）
    const m0 = W([0.845, 0.09]), big = (0.94 + q() * 0.12) * (1 - 0.08 * view), flat = 0.92 + q() * 0.18, tilt = 0.1 + q() * 0.16;
    const [m] = P([m0]);
    glow(ctx, m[0], m[1], s * 0.31, s * 0.22, [84, 44, 72], 0.34);
    // すじ: もんから 花びらの ふちへ うすく ひろがる（まるい もんだけだと 目に 見える。花びらの もようだと 分かる ように）
    lines(ctx, [-0.2, -0.1, 0.01, 0.12, 0.22].map((v) => P([[0.9, 0.09 + v * 0.5], [1.06, 0.1 + v * 0.95], [1.2, 0.12 + v * 1.25]].map(W))), 'rgba(110,80,100,0.3)', 0.2, true);
    const drop = (k) => P(Array.from({ length: 22 }, (_, i) => {
      const b = (i / 22) * TAU, u = Math.cos(b), z = k + 0.03 * Math.sin(i * 1.7 + seed), e = (u < 0 ? 0.27 : 0.215) * u * z * big, f = 0.132 * Math.sin(b) * (1 + 0.24 * u) * z * big * flat;
      return [m0[0] + e * Math.cos(tilt) - f * Math.sin(tilt), m0[1] + e * Math.sin(tilt) + f * Math.cos(tilt)];
    }));
    // もんの 花の つけね がわは くっきり おわらせず、だんだん うすく して こい すじに つなげる（ぐるりと 同じ ふちの 黒い 丸は、白い わの ある ひとみに 見えた）
    const [i0, i1] = P([[m0[0] - 0.27 * big, m0[1] - 0.03], [m0[0] + 0.2 * big, m0[1] + 0.03]]);
    const fade = (c, a) => lgrad(ctx, i0[0], i0[1], i1[0], i1[1], [0, 0.42, 0.86, 1, 1, 1, 1].map((k) => rgb(c, a * k)));
    polys(ctx, [[-0.045, 0.012, 0.09, 0.62], [0, 0.05, 0.115, 0.8], [0.04, 0.095, 0.145, 0.66]].map(([v0, v1, v2, w]) => taper(P([[m0[0] + 0.02, v2], [m0[0] - 0.2, v1 + 0.012], [m0[0] - 0.36, (v0 + v1) / 2 + 0.01], [0.27, v0 * 0.7 + 0.015]]), w * (s / 24) * 1.5, 0.12, 10)), 'rgba(62,32,54,0.82)');
    for (const [k, c, a] of [[1.15, [66, 34, 58], 0.16], [1.08, [56, 28, 50], 0.3], [1.03, [46, 24, 42], 0.5]]) shape(ctx, drop(k), fade(c, a));
    shape(ctx, drop(1), fade([28, 18, 26], 1));
  });
  beanCalyx(ctx, P, j);
}

// がく: みじかくて 細い つつ。先は 長さの ちがう 5つの とがった は（ふとい つつに すると、電球の 口金に 見えた）
function beanCalyx(ctx, P, j) {
  const cal = P([[-0.02, -0.035], [0.07, -0.085], [0.2, -0.105], [0.35, -0.155 + j() * 0.4, 1], [0.265, -0.05], [0.33 + j(), -0.02, 1], [0.26, 0.03], [0.37 + j(), 0.11, 1], [0.2, 0.1], [0.07, 0.08], [-0.02, 0.035]]);
  shape(ctx, cal, lgrad(ctx, cal[2][0], cal[2][1], cal[8][0], cal[8][1], ['#cfe0a4', '#9cbf76', '#6d9450']), '#47693a', 0.3);
}

// まだ ひらかない つぼみ: 旗の 花びらが つばさを つつんで いる
function beanBud(ctx, [x, y, dir, ang, s, seed]) {
  const q = seeded(seed * 29 + 1);
  const a = (-ang * PI) / 180, c = Math.cos(a), sn = Math.sin(a);
  const P = (pts) => pts.map((p) => { const u = p[0] * s, v = p[1] * s; const o = [x + dir * (u * c - v * sn), y + u * sn + v * c]; if (p[2]) o.push(1); return o; });
  const p = P([[0.18, 0], [0.32, -0.16], [0.58, -0.23], [0.84, -0.2], [1.02, -0.06], [0.98, 0.06], [0.76, 0.12], [0.44, 0.13], [0.22, 0.07]]);
  shape(ctx, p, lgrad(ctx, p[2][0], p[2][1], p[6][0], p[6][1], ['#ffffff', '#f6f4ec', '#d6d6c4']), '#8d8a86', 0.34);
  within(ctx, p, () => {
    polys(ctx, [-0.14, -0.08, -0.02].map((v) => taper(P([[0.24, 0], [0.5, v], [0.8 + q() * 0.08, v * 0.9 + 0.01]]), 0.5, 0.1, 6)), 'rgba(84,44,72,0.6)');
    lines(ctx, [P([[0.3, 0.05], [0.62, 0.05], [0.96, 0.01]])], 'rgba(110,104,100,0.7)', 0.3, true);
  });
  beanCalyx(ctx, P, () => (q() - 0.5) * 0.06);
}

// は 1まい（小葉は 4まい か 6まい。2まいずつ むきあう）。先は みじかい とげで おわる（まきひげは ない）
// pts = くき → 先、sets = [[ところ t, 上の 小葉の 長さ, 下の 小葉の 長さ, ひらき], …]
function beanLeaf(ctx, pts, sets, { seed = 1, dim = 0, wide = 0.66, tilt = [1, 0.9] } = {}) {
  const q = seeded(seed * 83 + 1);
  const B = band(pts, (t) => 0.95 - 0.5 * t, 16);
  const back = [], front = [];
  sets.forEach(([t, lu, ld, open], i) => {
    const [x, y] = B.at(t, 0), [bx, by] = B.at(Math.min(1, t + 0.05), 0), [cx, cy] = B.at(t - 0.05, 0);
    const d = Math.atan2(by - cy, bx - cx);
    const flip = Math.cos(d) < 0 ? -1 : 1;
    [[lu, -1], [ld, 1]].forEach(([l, sg]) => {
      if (!l) return;
      const a = d + sg * flip * (open + (q() - 0.5) * 0.16);
      const bend = (q() - 0.5) * 0.24 + sg * flip * 0.1;
      const mid = [[x, y], [x + Math.cos(a) * l * 0.34, y + Math.sin(a) * l * 0.34], [x + Math.cos(a + bend) * l * 0.7, y + Math.sin(a + bend) * l * 0.7], [x + Math.cos(a + bend * 1.5) * l, y + Math.sin(a + bend * 1.5) * l]];
      (sg < 0 ? back : front).push([mid, l, seed * 7 + i * 2 + (sg > 0 ? 1 : 0), sg]);
    });
  });
  const draw = ([mid, l, sd, sg]) => {
    const w = l * wide * (0.92 + q() * 0.16) / 2;
    blade(ctx, mid, (t) => w * Math.sin(PI * clamp(t) ** 1.06) ** 0.52 * (0.62 + 0.38 * clamp(t * 2.4)) + 0.3 * (1 - t) + 0.02, {
      l: tilt[sg > 0 ? 0 : 1], r: tilt[sg > 0 ? 1 : 0], pal: BEAN_LEAF, seed: sd, ribs: 3 + (sd % 2), wave: 0.025, waves: 1.6, dim: dim + (sg < 0 ? 0.06 : 0), edge: '#476f54', edgeW: 0.34, vein: [226, 238, 214], rise: 0.2, midW: 0.72, midA: 0.75, shine: 0, small: true,
    });
    const e = mid[3], f = mid[2], g = Math.atan2(e[1] - f[1], e[0] - f[0]);
    lines(ctx, [[e, [e[0] + Math.cos(g) * 0.9, e[1] + Math.sin(g) * 0.9]]], '#476f54', 0.3);
  };
  back.forEach(draw);
  solid(ctx, pts, (t) => 0.95 - 0.5 * t, (t, v, k) => mix(lit([[78, 120, 70], [122, 160, 96], [168, 198, 132], [214, 230, 180]], k), [40, 80, 60], dim), { n: 12, nv: 7, edge: '#476f4a', edgeW: 0.3 });
  { // 先の みじかい とげ（2まいの 小葉の あいだから 出る）
    const e = B.c[16], f = B.c[14], g = Math.atan2(e[1] - f[1], e[0] - f[0]);
    polys(ctx, [taper([e, [e[0] + Math.cos(g) * 1.6, e[1] + Math.sin(g) * 1.6], [e[0] + Math.cos(g) * 4.6, e[1] + Math.sin(g) * 4.6]], 1, 0.2, 4)], '#6f9a62');
  }
  front.forEach(draw);
}

const BEAN_AXIS = [[1.5, 63], [0.4, 30], [-1.2, -6], [0.9, -50], [-0.6, -101]];
// 四角い くき: 左の 面は あかるく 右の 面は くらい。かどの すじを 光らせる
function beanStem(ctx) {
  const B = band(BEAN_AXIS, (t) => 3 - 1.9 * t, 30);
  const strip = (v0, v1) => [...span(20, (t) => B.at(t, v0)), ...span(20, (t) => B.at(1 - t, v1))];
  const left = B.at(0.5, 1)[0] < B.at(0.5, -1)[0] ? 1 : -1;
  lines(ctx, [B.L, B.R], '#476a36', 0.84);
  polys(ctx, [B.out], lgrad(ctx, 0, 62, 0, -102, ['#a3b36c', '#a4c274', '#afcf82']));
  polys(ctx, [strip(-0.2 * left, -left)], lgrad(ctx, 0, 62, 0, -86, ['#73873f', '#6f9648', '#7ea858']));
  polys(ctx, [strip(left, 0.62 * left)], 'rgba(238,246,200,0.4)');
  polys(ctx, [strip(-0.1 * left, -0.32 * left)], 'rgba(232,244,190,0.75)');
  polys(ctx, [strip(-0.82 * left, -left)], 'rgba(56,86,40,0.35)');
  return B;
}

// はは 1ふしに 1まいずつ 左右 たがいちがいに つき、さやと 花は その はの つけねから 出る（同じ 高さに 向かいあわせると しょくだいの ように 見えた）。
// [くき → 先 の 線, 小葉の ならび, その ほか]。下から じゅんに
const BEAN_LEAVES = [
  [[[1, 57], [17, 54], [38, 49], [58, 50]], [[0.7, 13, 12, 0.86], [0.97, 23, 19, 0.42]], { seed: 3 }],
  [[[0, 40], [-14, 32], [-35, 28], [-52, 34]], [[0.6, 17, 19, 0.98], [0.97, 25, 23, 0.44]], { seed: 2, dim: 0.03 }],
  [[[0, 12], [16, 1], [40, -6], [62, 0]], [[0.52, 15, 16, 0.98], [0.76, 19, 18, 0.92], [0.97, 22, 21, 0.42]], { seed: 1, dim: 0.05 }], // 6まい
  [[[-0.6, -6], [-12, -21], [-30, -31], [-46, -30]], [[0.62, 18, 16, 1.02], [0.97, 24, 20, 0.5]], { seed: 6, dim: 0.03, tilt: [0.7, 1], wide: 0.64 }], // すこし むこうへ かたむく
  [[[-0.2, -58], [-11, -68], [-25, -74], [-39, -73]], [[0.62, 14, 13, 1], [0.97, 20, 17, 0.44]], { seed: 5, dim: 0.02 }],
  [[[0, -84], [7, -95], [20, -101]], [[0.6, 12, 12, 1], [0.97, 17, 16, 0.44]], { seed: 8, wide: 0.54 }],
];
// さや [さやの はじまる x, y, 上からの かたむき, 長さ, 半分の 太さ, まがり, まめの 数, たね]。1つの はの わきに 1本か 2本。くきとの あいだに みじかい えを 見せる（じかに つけると はりつけた ように 見えた）
const BEAN_PODS = [
  [8.4, 51, 60, 46, 7.2, -5, 3, 1],
  [7.4, 40, 25, 45, 7.4, -5, 4, 2],
  [-8, 28.5, -34, 52, 7.8, 6.4, 4, 3],
  [7.4, 1.5, 43, 33, 6.5, -4, 3, 5],
  [-6.6, -18, -27, 32, 6.1, 3.4, 3, 4],
];
// 花 [つけねの x, y, むき, 上への かたむき, 長さ, たね, ひらき, 見る むき]。右の 2つは 大きさと かたむきを かえ、いちばん 上の 1つは 左を むく（高さが ちがうので、2つの 目に ならない）
const BEAN_FLOWERS = [
  [2.6, -39, 1, -10, 26.5, 1, 0.98, 0.1],
  [2.2, -67, 1, 20, 22.5, 4, 0.78, 0],
  [-1.6, -90, -1, 33, 24, 2, 0.95, 0.6],
];
// つぼみ（黒い もんを 見せない）
const BEAN_BUDS = [[-2.2, -46, -1, 20, 22, 3], [-1.8, -55, -1, 46, 16, 2], [1.2, -96, 1, 62, 13, 1]];

const broadBean = {
  group: 'cropLegume', level: 2, similar: ['edamame', 'okra', 'vetch'],
  box: [-78, -120, 84, 68],
  draw(ctx) {
    soilShadow(ctx, -20, 22, 63.4, 2.8);
    // はの え・花の え・さやの えは くきより 先に 描いて、つけねを くきの 中へ かくす（上に のせると ささった ピンに 見える）
    for (const l of BEAN_LEAVES) beanLeaf(ctx, ...l);
    for (const [x, y, dir, ang, s] of [...BEAN_FLOWERS, ...BEAN_BUDS]) {
      const a = (-ang * PI) / 180, pts = [[0, y + 3], [x, y + 0.4], [x + dir * Math.cos(a) * s * 0.1, y + Math.sin(a) * s * 0.1]];
      lines(ctx, [pts], '#47693a', 1.5, true);
      lines(ctx, [pts], '#9cbf76', 0.9, true);
    }
    for (const [x, y, ang] of BEAN_PODS) {
      const a = ((ang - 90) * PI) / 180;
      solid(ctx, [[0, y + 8.5], [x * 0.3, y + 6.6], [x - Math.cos(a) * 2.4, y - Math.sin(a) * 2.4], [x + Math.cos(a) * 2, y + Math.sin(a) * 2]], [1.15, 1.35], (t, v, k) => lit(BEAN_POD, k), { n: 8, nv: 7, edge: '#345f2a', edgeW: 0.32 });
    }
    beanStem(ctx);
    beanLeaf(ctx, [[-0.6, -93], [-2.4, -101], [-5, -107]], [[0.7, 13, 12, 0.4]], { seed: 9, wide: 0.42 });
    for (const p of BEAN_PODS) beanPod(ctx, p);
    for (const f of BEAN_BUDS) beanBud(ctx, f);
    for (const f of BEAN_FLOWERS) beanFlower(ctx, f);
  },
};

const BEAN = [[110, 142, 72], [154, 186, 102], [192, 216, 136], [226, 240, 184]];

// まめ 1つ。(x, y) = まんなか、ang = へその ある はし → 反対の はし の むき、r = 長さの 半分。
// まるい 玉では なく、ひらたい おやゆびの つめの 形（まるく 描くと グリーンピースに 見えた）。
// へそ（黒い 1本の すじ）は 太い ほうの はしに ある。ながい ふちの まんなかに 描くと とじた 目に、まめが 1つ目の かおに 見えた
function bigBean(ctx, x, y, ang, r, seed, flip = 1) {
  const q = seeded(seed * 13 + 1);
  const at = (u, v) => place([[u * r, v * r * flip]], x, y, ang)[0];
  const RIM = [[-0.9, -0.34], [-0.72, -0.6], [-0.36, -0.73], [0.08, -0.75], [0.52, -0.66], [0.84, -0.42], [0.99, -0.06], [0.93, 0.3], [0.68, 0.56], [0.3, 0.66], [-0.1, 0.64], [-0.48, 0.63], [-0.78, 0.52], [-0.94, 0.26], [-0.96, -0.04]].map(([u, v]) => [u + (q() - 0.5) * 0.03, v + (q() - 0.5) * 0.02]);
  const p = RIM.map(([u, v]) => at(u, v));
  const inner = (k, dx = 0, dy = 0) => RIM.map(([u, v]) => { const [a, b] = at(u * k, v * k); return [a + dx, b + dy]; });
  shape(ctx, p, lgrad(ctx, x - r * 0.6, y - r * 0.7, x + r * 0.55, y + r * 0.75, [rgb(BEAN[3]), rgb(BEAN[2]), rgb(BEAN[1]), rgb(BEAN[0])]), '#6b8644', 0.42);
  // ひらたい 面: ふちの まるみだけ かげに なり、まんなかは ほぼ 平ら
  for (const [k, a] of [[0.9, 0.2], [0.82, 0.24], [0.74, 0.26]]) shape(ctx, inner(k, -r * 0.03, -r * 0.05), `rgba(214,232,164,${a})`);
  within(ctx, p, () => {
    glow(ctx, x - r * 0.1, y - r * 0.3, r * 0.5, r * 0.22, [255, 255, 246], 0.7);
    glow(ctx, x + r * 0.26, y + r * 0.3, r * 0.55, r * 0.24, [150, 180, 98], 0.32);
    const [hx, hy] = at(-0.86, 0);
    glow(ctx, hx, hy, r * 0.34, r * 0.34, [236, 238, 190], 0.6); // へその まわりは すこし 白っぽい
  });
  // へそ: 太い はしの ふちに そって まわりこむ
  const h = span(12, (t) => { const v = lerp(-0.43, 0.36, t); return at(-0.935 + 0.42 * Math.abs(v + 0.02) ** 2.2, v); });
  polys(ctx, [band(h, (t) => r * 0.052 * Math.sin(PI * clamp(0.05 + t * 0.9)) ** 0.5, 12).out], '#2b2521');
  return { p, at };
}

// ---------- カブ ----------
// 白い たまと、スプーンの 形の は。ダイコン・タマネギと 並びが 同じ（は・たま・土の 線）なので、形の ちがいを ぜんぶ はっきり させる:
//   たまは よこ 10 に たて 8 の ひらたい まる（ダイコンは 長い つつ）、かたの みどりも 茶色い かわも なし、
//   ねは しっぽの ような 1本だけ（タマネギは ひげの たば）、はは 切れこみが なく 先が まるい（ダイコンは ふかく 切れこむ、タマネギは つつ）
// 電球・たまごに 見えない ため: てっぺんを くぼませて はの えを そこから 出し、たまから ねへは きゅうに 細く する

const TURNIP_LEAF = [[158, 200, 98], [104, 162, 70], [66, 124, 52], [36, 84, 40]];
const TURNIP_UNDER = [[190, 214, 146], [150, 186, 112], [112, 156, 84], [72, 116, 60]];
const TURNIP_STALK = [[86, 134, 62], [146, 184, 100], [196, 220, 150], [234, 244, 204]];

// は 1まい。[ねもと → 先 の 線、はばの 半分、左右の わりあい、たね、くらさ、うらがわか]。えが 3わり、のこりが さじの 形
function turnipLeaf(ctx, pts, w, { l = 1, r = 1, seed = 1, dim = 0, under = false, stalkW = 1.5 } = {}) {
  const c = resample(pts, 41);
  const cut = 13;
  const st = c.slice(0, cut + 9);
  // は: えの 上で 細く はじまり、先の ほうが いちばん 広くて まるい
  blade(ctx, c.slice(cut - 2).filter((_, i, a) => i % 3 === 0 || i === a.length - 1), (t) => w * (0.1 + 0.9 * Math.sin(PI * 0.5 * clamp(t / 0.66)) ** 1.5) * Math.sqrt(1 - clamp((t - 0.6) / 0.4) ** 2.2) + 0.05, {
    l, r, seed, dim, pal: under ? TURNIP_UNDER : TURNIP_LEAF, ribs: 4, wave: 0.075, waves: 2.2 + (seed % 3) * 0.5, edge: '#35602c', vein: [232, 242, 206], rise: 0.27, midW: 1.5, midA: 0.85, bald: 0.12,
  });
  solid(ctx, st.filter((_, i) => i % 3 === 0), (t) => stalkW * (1.15 - 0.62 * t) * (1 - clamp((t - 0.72) / 0.28) ** 2), (t, v, k) => mix(lit(TURNIP_STALK, k), [40, 80, 46], dim * 0.7), { n: 12, nv: 7 });
  const B = band(st.filter((_, i) => i % 3 === 0), (t) => stalkW * (1.15 - 0.62 * t) * (1 - clamp((t - 0.72) / 0.28) ** 2), 12);
  lines(ctx, [B.L.slice(0, 9), B.R.slice(0, 9)], 'rgba(70,112,50,0.75)', 0.3);
}

const turnip = {
  group: 'cropMustard', level: 1, similar: ['radish', 'onion'],
  box: [-72, -96, 72, 70],
  draw(ctx) {
    const G = 13; // 土の 線。たまの 3ぶんの 2 が 上に 出る
    softSoil(ctx, -65, 65, G, 6, 2, 27);
    // うしろの は
    turnipLeaf(ctx, [[-3, -14], [-7, -34], [-18, -64], [-31, -93]], 9.6, { seed: 2, dim: 0.16, r: 0.82 });
    turnipLeaf(ctx, [[3, -14], [9, -34], [22, -62], [38, -90]], 9.8, { seed: 3, dim: 0.12, l: 0.86 });
    turnipLeaf(ctx, [[0, -14], [1, -36], [4, -66], [3, -98]], 11, { seed: 1, dim: 0.06, l: 0.94 });
    turnipLeaf(ctx, [[-4, -14], [-16, -28], [-39, -37], [-60, -30], [-70, -14]], 9.4, { seed: 5, dim: 0.02, r: 0.74 });
    turnipLeaf(ctx, [[4, -14], [17, -31], [38, -40], [58, -35], [70, -19]], 9.2, { seed: 6, dim: 0.02, l: 0.72, under: true });
    // 手前の は。ねもとは たまの くぼみの 中に かくれる（上に のせると、えの 切り口が 四角く 見えて ささった ように なる）
    turnipLeaf(ctx, [[-1.6, -13], [-9, -33], [-31, -56], [-60, -69]], 10.6, { seed: 7, l: 0.92, stalkW: 1.8 });
    turnipLeaf(ctx, [[1.8, -13], [9, -34], [28, -56], [57, -72]], 10.6, { seed: 8, r: 0.9, stalkW: 1.8 });
    turnipLeaf(ctx, [[0, -13], [-1, -26], [-5, -42], [-9, -60]], 7.6, { seed: 9, l: 0.95, stalkW: 1.6 });
    // たまと ね（1つの りんかく。つなぎめを 作らない）
    const right = [[0, -17.6], [4, -18.4], [8.6, -20], [15, -19.8], [23.4, -15.6], [29.8, -7], [31.4, 2], [28.4, 11], [20.6, 18.4], [11, 22.8], [5.4, 25], [2.9, 27.8]];
    const left = [[-2.7, 27.8], [-5.2, 25.2], [-11.4, 23], [-21.2, 18.2], [-29, 10.4], [-31.6, 1.4], [-29.6, -7.6], [-23, -16], [-14.6, -20], [-8.4, -19.8], [-4, -18.4]];
    const tail = band([[0.1, 30], [0.9, 37], [-0.6, 46], [1.4, 55], [4.4, 63], [4.8, 68]], (t) => 2.3 * (1 - t) ** 1.2 + 0.2, 18);
    const hair = [[0.3, -1, 13, 5], [0.42, 1, 12, 6], [0.62, -1, 9, 5], [0.7, 1, 7, 4]].map(([t, sg, a, b]) => {
      const [x, y] = tail.at(t, 0);
      return taper([[x, y], [x + sg * a * 0.4, y + b * 0.3], [x + sg * a * 0.75, y + b * 0.9], [x + sg * a, y + b]], 0.5, 0.1, 8);
    });
    polys(ctx, hair, '#c9c6b8', 'rgba(130,126,112,0.7)', 0.16);
    // band の 左右: 下へ すすむので R が 画面の 左。りんかくが ねじれない ように 画面の 右 → 左 の じゅんに たどる
    const outline = [...right, ...tail.L.filter((_, i) => i % 2 === 0), ...tail.R.slice().reverse().filter((_, i) => i % 2 === 0), ...left];
    // りんかくの 線は 光の あたる 左上で ほとんど きえ、右下で こく 太く（ぐるりと 同じ 太さの 青い 線だと、せとものや ふうせんに 見えた）
    const [ea, eb] = [[-24, -20], [22, 22]];
    lines(ctx, [[...outline, outline[0]]], lgrad(ctx, ea[0], ea[1], eb[0], eb[1], ['rgba(150,148,132,0.85)', 'rgba(146,144,130,0.9)', 'rgba(126,124,110,0.95)', 'rgba(104,102,90,1)']), 0.34, true);
    lines(ctx, [[...right.slice(6), ...tail.L.filter((_, i) => i % 2 === 0 && i < 10)]], 'rgba(116,114,100,0.8)', 0.6, true);
    shape(ctx, outline, rgrad(ctx, -11, -8, 49, ['#ffffff', '#ffffff', '#fbfbf7', '#ebece4', '#cfd1c4', '#b2b4a5']));
    within(ctx, outline, () => {
      glow(ctx, 15, 20, 25, 11, [132, 136, 116], 0.36);
      for (const [w, al] of [[5, 0.1], [3.4, 0.13], [2, 0.16]]) lines(ctx, [right.slice(5, 11).map(([u, v]) => [u * 0.93, v * 0.93 - 0.2])], `rgba(253,253,246,${al})`, w, true); // 右下の ふちに そった てりかえし
      glow(ctx, -20, 19, 15, 8, [150, 154, 134], 0.2);
      glow(ctx, 27, -4, 9, 14, [150, 154, 134], 0.16);
      // はの つけねの くぼみ
      glow(ctx, 0, -18, 13, 5, [122, 144, 108], 0.75);
      // はだ: ねの ちかくだけに、まるみに そった ごく うすい 長い すじ（みじかい 線を ちらすと ひっかききずに、たての すじを 入れると ニンニクに 見えた）と、小さな あな 3つ
      for (const [y0, y1, x0, x1, al] of [[18.4, 21.4, -17, 7, 0.2], [20.6, 23.6, -9, 13, 0.24], [23.4, 25.6, -6.4, 5.4, 0.28]]) lines(ctx, [span(8, (t) => [lerp(x0, x1, t), lerp(y0, y1, Math.sin(PI * lerp(0.12, 0.88, t)))])], `rgba(140,138,118,${al})`, 0.3, true);
      speck(ctx, [[-12.4, 13.6, 0.34], [9.6, 17.2, 0.3], [17.8, 7.4, 0.28]], 'rgba(132,128,106,0.5)');
      // ねの 右がわの かげと、よこの しわ
      polys(ctx, [tail.out], lgrad(ctx, 0, 29, 0, 40, ['rgba(244,244,238,0)', 'rgba(244,244,238,0.92)']));
      polys(ctx, [[...span(14, (t) => tail.at(t, 0.1)), ...span(14, (t) => tail.at(1 - t, 1.1))]], lgrad(ctx, 0, 29, 0, 38, ['rgba(130,138,140,0)', 'rgba(130,138,140,0.42)']));
      lines(ctx, Array.from({ length: 9 }, (_, i) => [tail.at(0.05 + i * 0.09, -0.7), tail.at(0.065 + i * 0.09, 0.4)]), 'rgba(110,116,116,0.5)', 0.22);
    });
  },
};

// ---------- ゴボウ ----------
// 土の 線から 下に、細くて まっすぐな ねが 1本、とても 長く のびる。上は 大きな ハートの は。
// ニンジンに 見えない ため: 上から 下まで ほとんど 同じ 細さで（長さは 太さの 15ばい くらい。本物は 30ばい）、色は 土の 茶色。
// ぼう・えだに 見えない ため: はの えが ねの てっぺんに あつまって つながり、先は 糸に なって きえ、よこの しわと ひげの ねが つく。
// サトイモに 見えない ため: はは くすんだ みどりで ふちが なみうち、えは きれこみの そこに つく（はは 上を むいて ひろがる。先を 下に たらさない）。いもは ない

const DOCK_LEAF = [[164, 190, 130], [112, 150, 92], [74, 114, 70], [42, 76, 50]];
const DOCK_UNDER = [[208, 220, 188], [176, 194, 156], [142, 166, 128], [100, 128, 92]]; // うらは 白っぽい けで おおわれる
const DOCK_STALK = [[84, 112, 66], [132, 162, 96], [180, 202, 138], [218, 228, 176]];
// はの かたがわの りんかく [まんなかの 線に そった 所（0 = えの つく 所、1 = 先）, はば]
// たまごの 形の ハート: ふかい きれこみ・まるい 2つの うしろの まるみ・下から 3ぶんの 1 で いちばん 広い・先は みじかくて まるい（先を ながく とがらせると サトイモに、
// ふちを まっすぐに すると たてに 見えた）
const DOCK_EDGE = [[0, 0], [-0.08, 0.03], [-0.18, 0.09], [-0.235, 0.19], [-0.205, 0.305], [-0.1, 0.395], [0.05, 0.435], [0.21, 0.43], [0.38, 0.4], [0.54, 0.348], [0.69, 0.275], [0.81, 0.196], [0.905, 0.118], [0.97, 0.05], [1, 0]];

// mid = えの つく 所 → 先、wl・wr = 左右の はばの わりあい（せまい ほうが むこうへ かたむく）
function dockLeaf(ctx, mid, { wl = 1, wr = 1, seed = 1, dim = 0, under = false } = {}) {
  const q = seeded(seed * 67 + 3);
  const n = 20;
  const c = resample(mid, n + 1), N = normals(c);
  let T = 0;
  for (let i = 1; i <= n; i++) T += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
  const d0 = [((c[1][0] - c[0][0]) * n) / T, ((c[1][1] - c[0][1]) * n) / T];
  const M = (u, v) => { // v > 0 = すすむ むきの 左
    const w = v * T * (v > 0 ? wl : wr);
    if (u <= 0) return [c[0][0] + d0[0] * u * T + N[0][0] * w, c[0][1] + d0[1] * u * T + N[0][1] * w];
    const x = Math.min(1, u) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
    return [lerp(c[i][0], c[i + 1][0], f) + lerp(N[i][0], N[i + 1][0], f) * w, lerp(c[i][1], c[i + 1][1], f) + lerp(N[i][1], N[i + 1][1], f) * w];
  };
  // ふち: 大きな なみと 小さな なみを まぜる（きれいな ハートの ままだと トランプの しるしに 見える）
  const edge = (sg) => {
    const p0 = q() * 6, p1 = q() * 6;
    return resample(DOCK_EDGE.map(([u, v]) => [u, v]), 44).map(([u, v], i) => {
      const k = Math.min(1, i / 7, (43 - i) / 6), z = 1 + k * (0.034 * Math.sin(i * 0.62 + p0) + 0.03 * Math.sin(i * 1.3 + p1));
      return M(0.25 + (u - 0.25) * (u < 0.25 ? z : 1), v * z * sg);
    });
  };
  const L = edge(1), R = edge(-1);
  const out = [...L, ...R.slice(0, -1).reverse()];
  const tone = (under ? DOCK_UNDER : DOCK_LEAF).map((k) => mix(k, [36, 62, 48], dim));
  const line = under ? '#6f7f62' : '#3a5a38';
  lines(ctx, [[...out, out[0]]], line, 0.8);
  polys(ctx, [out], rgb(tone[1]));
  const vein = under ? [228, 232, 212] : [188, 206, 156];
  const on = L[20][0] + L[20][1] * 1.2 < R[20][0] + R[20][1] * 1.2 ? 1 : -1;
  within(ctx, out, () => {
    const veins = [], shade = [], twigs = [], net = [];
    for (const sg of [1, -1]) {
      const [a, b] = [M(0.3, 0), M(0.15, 0.5 * sg)];
      const half = [M(-0.3, 0), M(-0.3, 0.6 * sg), M(0.5, 0.62 * sg), M(1.05, 0.3 * sg), M(1.05, 0), ...span(8, (t) => M(1 - t, 0))];
      polys(ctx, [half], lgrad(ctx, a[0], a[1], b[0], b[1], (sg === on ? [1.1, 0.3, 1] : [2.1, 1.5, 1.9]).map((k) => rgb(ramp(tone, k / 3)))));
      // 脈: えの つく 所から うしろの まるみへ 2本、あとは まんなかの 線から
      const rows = [
        [[0, 0], [-0.05, 0.07], [-0.1, 0.16], [-0.13, 0.24], [-0.12, 0.33]],
        [[0.01, 0], [0.04, 0.12], [0.1, 0.25], [0.17, 0.33], [0.24, 0.41]],
      ];
      for (let i = 0; i < 3; i++) {
        const t0 = 0.17 + i * 0.2 + (sg > 0 ? 0.05 : 0) + q() * 0.04, e = [0.35, 0.25, 0.14][i], up = 0.27 - i * 0.04;
        rows.push([0, 0.3, 0.6, 0.85, 1].map((f) => [t0 + up * (f * 0.45 + f * f * 0.55), e * f]));
      }
      const P = rows.map((r) => r.map(([u, v]) => M(u, v * sg)));
      P.forEach((r, i) => {
        const far = P[i + 1] ?? [M(1, 0), M(1, 0.02 * sg), M(1, 0.05 * sg), M(1.02, 0.1 * sg), M(1.02, 0.12 * sg)];
        const [p, f] = [r[2], far[2]];
        const flip = p[0] + p[1] * 1.2 > f[0] + f[1] * 1.2;
        const [s, e] = flip ? [f, p] : [p, f];
        polys(ctx, [[...r, M(rows[i][4][0] + 0.02, rows[i][4][1] * 1.2 * sg), ...(rows[i + 1] ? [M(rows[i + 1][4][0] + 0.02, rows[i + 1][4][1] * 1.2 * sg)] : []), ...far.slice().reverse()]],
          lgrad(ctx, s[0], s[1], e[0], e[1], [rgb(tone[3], 0.05), rgb([240, 246, 218], sg === on ? 0.17 : 0.11), rgb([240, 246, 218], 0.03), rgb(tone[3], sg === on ? 0.15 : 0.2)]));
        shade.push(taper(r.map(([x, y]) => [x + 0.3, y + 0.4]), i < 2 ? 0.85 : 0.6, 0.1, 8));
        veins.push(taper(r, i < 2 ? 0.6 : 0.46, 0.08, 8));
        { // ふちの 手前で ふたまたに わかれる
          const [f, g] = [rows[i][2], rows[i][4]], z = [lerp(f[0], g[0], 0.55) + (i ? 0.16 : -0.09), lerp(f[1], g[1], 0.78)];
          const b = [[...f], [lerp(f[0], z[0], 0.5) + 0.012, lerp(f[1], z[1], 0.56)], z].map(([u, v]) => M(u, v * sg));
          veins.push(taper(b, 0.4, 0.06, 5));
          shade.push(taper(b.map(([x, y]) => [x + 0.25, y + 0.35]), 0.5, 0.06, 5));
        }
        // こまかい あみめ
        const nx = rows[i + 1];
        const w = rows[i][3];
        twigs.push([M(rows[i][1][0], rows[i][1][1] * sg), M(lerp(rows[i][1][0], w[0], 0.5) + 0.05, lerp(rows[i][1][1], w[1], 0.55) * sg), M(w[0] + 0.09, w[1] * 1.02 * sg)]);
        if (nx) for (const k of [0.8, 1.6, 2.4, 3.2]) {
          const z = Math.min(3.8, k + q() * 0.4 - 0.2), lo = Math.floor(z), g = z - lo;
          const A = mix(rows[i][lo], rows[i][lo + 1], g), Z = mix(nx[lo], nx[lo + 1], g);
          net.push([M(A[0], A[1] * sg), M((A[0] + Z[0]) / 2 + (q() - 0.5) * 0.03, ((A[1] + Z[1]) / 2 + 0.014) * sg), M(Z[0], Z[1] * sg)]);
        }
      });
    }
    // ちりめんの ような 小さな でこぼこ（つやの ない はだ。脈だけを ならべると サトイモの はに 見えた）
    const hill = [], dip = [];
    for (let i = 0; i < 80; i++) {
      const u = -0.12 + q() * 0.98, v = (q() * 2 - 1) * 0.4 * (1 - Math.max(0, u) ** 1.5 * 0.9), [x, y] = M(u, v), r = T * (0.014 + q() * 0.02), d = q() * 3;
      hill.push(ell(x - r * 0.3, y - r * 0.35, r, r * 0.7, 7, d));
      dip.push(ell(x + r * 0.45, y + r * 0.5, r, r * 0.62, 7, d));
    }
    polys(ctx, dip, rgb(tone[3], 0.09));
    polys(ctx, hill, rgb([232, 240, 206], 0.1));
    lines(ctx, net, rgb(vein, 0.3), 0.18);
    lines(ctx, twigs, rgb(vein, 0.36), 0.24);
    polys(ctx, shade, rgb(tone[3], 0.26));
    polys(ctx, veins, rgb(vein, 0.5));
    const m = span(12, (t) => M(t * 0.97, 0));
    polys(ctx, [taper(m.map(([x, y]) => [x + 0.5, y + 0.4]), 1.5, 0.16, 12)], rgb(tone[3], 0.45));
    polys(ctx, [taper(m, 1.05, 0.14, 12)], rgb(vein, 0.78));
    const g = M(0.2, 0.26 * on);
    glow(ctx, g[0], g[1], T * 0.36, T * 0.28, [246, 248, 238], 0.17);
  });
  return M;
}

// みぞの ある 長い え。ねもとは 赤むらさきを おびる
function dockStalk(ctx, pts, w0, w1, dim = 0) {
  const half = (t) => (lerp(w0, w1, clamp(t * 1.15)) / 2) * (1 + 0.5 * (1 - clamp(t / 0.16)) ** 2);
  const B = solid(ctx, pts, half, (t, v, k) => {
    // まんなかの みぞ: みぞの 左の かべは かげ、右の かべは 光
    const g = Math.exp(-(((v - 0.12) / 0.2) ** 2)) * -0.34 + Math.exp(-(((v + 0.24) / 0.2) ** 2)) * 0.2;
    const c = lit(DOCK_STALK, k + g);
    return mix(mix(c, mix([150, 84, 84], c, 0.35), (1 - clamp(t / 0.42)) * 0.75), [44, 66, 48], dim);
  }, { n: 22, nv: 11, edge: '#50663e', edgeW: 0.36 });
  return B;
}

const ROOT = [[70, 44, 26], [116, 78, 46], [158, 114, 72], [202, 164, 118]];

const burdock = {
  group: 'cropAster', level: 2, similar: ['carrot', 'taro'],
  box: [-68, -95, 70, 109],
  draw(ctx) {
    const G = 0;
    const q = seeded(9);
    // 土は はっきり 描く（うすい 1本の 線だと 見おとして、ねが 木の みきや ぼうに 見えた）。下へ こぼれる つちくれで「ここから 下は 土の 中」と 分かる ように する。
    // 土の 中を ひろく ぬると、かげの 絵で うえきばちの ような かたまりに なるので 描かない
    softSoil(ctx, -62, 62, G + 2, 7.6, 6);
    // ね: まっすぐで、先だけ すこし ゆれて 糸に なる
    const spine = [[0, -1.5], [0.4, 16], [-0.4, 38], [0.3, 62], [-0.3, 82], [0.8, 95], [3.2, 107]];
    const half = (t) => (3.3 + 0.5 * (1 - clamp(t / 0.06)) ** 1.5) * (1 - 0.46 * clamp(t) ** 1.5) * (1 - clamp((t - 0.62) / 0.38) ** 1.7 * 0.97) * (1 + 0.03 * Math.sin(t * 31) + 0.02 * Math.sin(t * 53 + 1)) + 0.12;
    const axis = band(spine, half, 60);
    // ひげの ね（まばらに。たくさん ならべると 魚の ほねや ムカデに 見える）
    polys(ctx, [[0.2, 1, 8], [0.31, -1, 11], [0.44, 1, 6], [0.52, -1, 7], [0.63, 1, 10], [0.72, -1, 8], [0.8, 1, 6], [0.87, -1, 5]].map(([t, sg, l]) => {
      const [x, y] = axis.at(t, 0);
      return taper([[x, y], [x + sg * l * 0.45, y + l * 0.16], [x + sg * l * 0.8, y + l * (0.35 + q() * 0.3)], [x + sg * l, y + l * (0.6 + q() * 0.5)]], 0.5, 0.12, 8);
    }), '#a98558', 'rgba(92,62,36,0.7)', 0.14);
    // は: 5まいを あいだを あけて ひろげる（かさねると かげで 1つの かたまりに なり、ハートの 形が 分からない）。左右で 高さと むきを かえる。
    // えの ねもとは ねの てっぺんの 中に かくれる
    dockStalk(ctx, [[0.2, 1.6], [0.4, -12], [1.4, -34], [-0.4, -57]], 2.6, 1.6, 0.1);
    dockLeaf(ctx, [[-0.4, -56.4], [0.4, -73], [4, -92]], { wl: 1, wr: 0.94, seed: 3, dim: 0.09 });
    dockStalk(ctx, [[1.4, 1.6], [6, -7], [19, -14.6], [38, -15]], 2.7, 1.6, 0.06);
    dockLeaf(ctx, [[37.4, -15.2], [51, -17], [67, -13]], { wl: 0.7, wr: 0.9, seed: 6, under: true });
    dockStalk(ctx, [[-1.4, 1.6], [-6, -8], [-19, -13.4], [-38, -10.8]], 2.7, 1.6);
    dockLeaf(ctx, [[-37.4, -11], [-51, -13.6], [-65.6, -9]], { wl: 0.74, wr: 0.6, seed: 2, dim: 0.04 });
    dockStalk(ctx, [[0.8, 1.6], [4, -13], [14, -32], [32, -44.5]], 3, 1.8);
    dockLeaf(ctx, [[31.6, -44.2], [46.4, -53.6], [63, -61]], { wl: 1, wr: 1.02, seed: 5 });
    dockStalk(ctx, [[-0.9, 1.6], [-4, -11], [-13.6, -28], [-30, -38.7]], 3, 1.8);
    dockLeaf(ctx, [[-29.6, -38.4], [-44.6, -49], [-60, -61]], { wl: 0.98, wr: 0.94, seed: 8 });
    // ね
    const B = solid(ctx, spine, half, (t, v, k) => lit(ROOT, k + 0.05 * Math.sin(t * 140 + v * 2) + 0.05 * Math.sin(t * 87 + 1 - v * 3)), { n: 72, nv: 11, step: 1, edge: '#4a2e1a', edgeW: 0.42 });
    // ねの てっぺん: かれた えの なごりが ぎざぎざに 立ち、えの ねもとを だく
    polys(ctx, [[-2.9, -1.9, 1.8], [-1.5, -3.6, 1.5], [0.3, -2.1, 2.2], [1.7, -3.1, 1.3], [2.8, -1.4, 1.9]].map(([x, y, w]) => [[x - w * 0.5, 2.6], [x - w * 0.5, 0.2], [x - w * 0.1, y], [x + w * 0.5, 0.4], [x + w * 0.5, 2.6]]), '#9c7046', 'rgba(82,54,32,0.75)', 0.2);
    polys(ctx, [B.out.slice(1, 5).concat(span(6, (t) => B.at(0.045, 1 - t * 2)).slice(1), B.out.slice(-5, -1))], lgrad(ctx, -4, 0, 4, 0, ['rgba(176,128,82,1)', 'rgba(150,106,66,1)', 'rgba(92,60,36,1)']));
    // よこの しわ: 1本ずつ 長さ・こさ・かたむきを かえ、まるみに そって 下へ ふくらむ（そろえると ミミズの わに 見える）
    const deep = [], thin = [], pale = [];
    for (let i = 0; i < 84; i++) {
      const t = 0.012 + (i / 84) * 0.87 + (q() - 0.5) * 0.008, a = -1 + q() * 1.1, b = Math.min(1, a + 0.35 + q() * 1.15), k = (q() - 0.5) * 0.006;
      const seg = span(5, (f) => { const v = lerp(a, b, f); return B.at(t + k * f + 0.0075 * (1 - v * v), v * 0.97); });
      (q() < 0.3 ? deep : thin).push(seg);
      if (q() < 0.5) pale.push(seg.map(([x, y]) => [x, y + 0.42]));
    }
    lines(ctx, pale, 'rgba(232,200,152,0.4)', 0.26);
    lines(ctx, thin, 'rgba(66,40,22,0.5)', 0.24);
    lines(ctx, deep, 'rgba(56,32,18,0.72)', 0.34);
  },
};

// ---------- サトウキビ ----------
// 赤むらさきの ふとい くき 3本、上だけに ひろがる ながい は、手前に 切った くき 2本。
// タケに 見えない ため: ふしの あいだを みじかい たるの 形に ふくらませ、赤むらさきに し、ふしの 下に 白い こなの わ、切り口は 中まで つまる。わきの 小枝は 描かない。
// ソーセージに 見えない ため: ふしに はの おちた あと・ねの つぶつぶ・めを 1つずつ つける。トウモロコシに 見えない ため: 実も てっぺんの ほも 描かず、下の ほうには はを つけない

const CANE = [[52, 16, 38], [102, 32, 64], [152, 56, 92], [204, 122, 140]]; // 赤むらさき
const CANE_G = [[78, 88, 34], [138, 146, 60], [190, 192, 94], [228, 226, 146]]; // 日の あたらない ところの きみどり
const CANE_WAX = [[116, 96, 108], [168, 150, 158], [212, 200, 204], [240, 234, 234]]; // ふしの 下の 白い こな
const CANE_ROOT = [[104, 82, 42], [160, 134, 74], [204, 182, 112], [234, 220, 164]]; // ねの 出る ところ（ふしの すぐ 上）

// くき 1本。pts = ねもと → 上、w = 半分の 太さ、cuts = ふしの ところ（t の ならび）、green = きみどりの わりあい、buds = めを 描くか
function cane(ctx, pts, w, cuts, { seed = 1, green = 0.3, dim = 0, n = 66, nv = 9, cap = 0 } = {}) {
  const q = seeded(seed * 41 + 3);
  const tints = cuts.map(() => (q() - 0.5) * 0.3);
  const where = (t) => { let i = 0; while (i < cuts.length - 1 && cuts[i + 1] <= t) i++; const a = cuts[i], b = cuts[i + 1] ?? cuts[i] + 0.16; return [i, clamp((t - a) / (b - a)), b - a]; };
  // ふしの あいだは ごく ゆるい たるの 形で、ふしは わに なって はり出す（ふしで くびれると、つながった ソーセージに 見えた）
  const half = (t) => { const [, f] = where(t); return w * (0.94 + 0.07 * Math.sin(PI * f) ** 0.7 + 0.12 * (Math.exp(-((f / 0.07) ** 2)) + Math.exp(-(((1 - f) / 0.035) ** 2)))) * (1 - 0.1 * t); };
  const tone = (t, v, k) => {
    const [i, f] = where(t);
    const g = clamp(green + tints[i] + 0.34 * Math.sin(v * 1.6 + i * 1.9) * 0.7 + 0.3 * (0.5 - f) + 0.08 * Math.sin(v * 9 + i * 2.1));
    let c = mix(lit(CANE, k), lit(CANE_G, k), g * g * (3 - 2 * g));
    const root = clamp((0.17 - f) / 0.04), wax = clamp((f - 0.78) / 0.12) * (f > 0.975 ? 0.3 : 1);
    if (root > 0) c = mix(c, lit(CANE_ROOT, k), root * 0.82);
    if (wax > 0) c = mix(c, lit(CANE_WAX, k), wax * 0.8);
    return mix(c, [40, 26, 34], dim);
  };
  const B = solid(ctx, pts, half, tone, { n, nv, step: (t) => { const f = where(t)[1]; return f < 0.2 || f > 0.76; }, edge: '#3f1826', edgeW: 0.42 });
  if (cap) { // むこうの はしの まるみ。くきの はしの 色を そのまま のばし、外がわの ふちだけに 線を 引く（べつの だ円を おくと つぎめが 見えた）
    const [N, h] = [B.N[0], B.H[0]];
    const E = (v) => [B.c[0][0] + N[0] * h * v + N[1] * cap * Math.sqrt(1 - v * v), B.c[0][1] + N[1] * h * v - N[0] * cap * Math.sqrt(1 - v * v)];
    lines(ctx, [span(20, (t) => E(1 - t * 2))], '#3f1826', 0.84);
    for (let j = 0; j < nv; j++) {
      const v0 = Math.sin((1 - (2 * j) / nv) * PI / 2), v1 = Math.sin((1 - (2 * (j + 1)) / nv) * PI / 2), v = (v0 + v1) / 2, e = j < nv - 1 ? 0.06 : 0;
      const k = N[0] * v * LIGHT[0] + N[1] * v * LIGHT[1] + Math.sqrt(1 - v * v) * LIGHT[2];
      const p = (u) => [B.at(0.004, u), E(u)], [a, b] = p(v), c = tone(0, v, k);
      polys(ctx, [[...p(v0), ...p(Math.max(-1, v1 - e)).reverse()]], lgrad(ctx, a[0], a[1], b[0], b[1], [rgb(c), rgb(mix(c, [40, 12, 28], 0.34))]));
    }
  }
  const row = (t, bow, v0 = -1, v1 = 1) => span(8, (f) => { const v = lerp(v0, v1, f); return B.at(t + bow * (1 - v * v), v); });
  const scars = [], rims = [], pores = [], grow = [], fine = [];
  cuts.forEach((t, i) => {
    if (t <= 0.004 || t >= 0.99) return;
    const bow = -0.0042 * (100 / 84) * 0.9;
    scars.push([...row(t - 0.006, bow), ...row(t + 0.004, bow).reverse()]); // はの おちた あと: うすい 茶色の ほそい でっぱり
    rims.push(row(t - 0.007, bow));
    const d = (cuts[i + 1] ?? t + 0.14) - t;
    grow.push(row(t + d * 0.17, bow, -0.96, 0.96));
    for (const [a, m] of [[0.055, 9], [0.115, 8]]) for (let k = 0; k < m; k++) { const v = -0.86 + ((k + 0.3 + q() * 0.4) / m) * 1.72; pores.push([...B.at(t + d * a + bow * (1 - v * v), v), 0.2 + q() * 0.12]); }
    for (let k = 0; k < 7; k++) { const v = -0.8 + q() * 1.6, a = 0.24 + q() * 0.3; fine.push([B.at(t + d * a, v), B.at(t + d * (a + 0.12 + q() * 0.22), v)]); }
  });
  lines(ctx, fine, 'rgba(255,226,206,0.2)', 0.24);
  lines(ctx, grow, 'rgba(96,60,40,0.42)', 0.26);
  polys(ctx, scars, '#c9a878', 'rgba(78,44,34,0.85)', 0.24);
  lines(ctx, rims, 'rgba(52,22,30,0.6)', 0.4);
  speck(ctx, pores, 'rgba(110,70,40,0.75)');
  return B;
}

// ふしに つく め（はの つけねだった ところ。左右 たがいちがい）
function caneBud(ctx, B, t, sg, s) {
  const [x, y] = B.at(t + 0.004, sg * 0.62), [a, b] = B.at(t + 0.03, sg * 0.62);
  const d = Math.atan2(b - y, a - x);
  const p = place([[0, -0.75], [0.7, -0.95], [1.6, -0.6], [2.4, 0, 1], [1.6, 0.6], [0.7, 0.95], [0, 0.75]], x, y, d, s);
  shape(ctx, p, lgrad(ctx, p[1][0], p[1][1], p[5][0], p[5][1], ['#e4d49a', '#b98a60']), '#5a2c2c', 0.26);
}

// 長い おびの は。まんなかに 白い 太い 脈。V字に おれて いるので かた ほうが くらい
const CANE_LEAF = [[182, 212, 116], [122, 168, 76], [80, 130, 58], [46, 92, 46]];
// base = つけねの はば（さやの はばに あわせる）、fold = 小さな まるみで きゅうに まがり、そこから 先が うらを 見せる ところ（t。0 = まがらない）。まがり角では すこし 細く なる
const CANE_UNDER = [[206, 224, 164], [164, 194, 122], [122, 158, 92], [80, 118, 66]];
function strap(ctx, pts, w, { dim = 0, dark = 1, seed = 1, base = 1.6, fold = 0 } = {}) {
  const n = fold ? 84 : 48;
  const B = band(pts, (t) => (w / 2) * (fold ? 1 - 0.3 * Math.exp(-(((t - fold) / 0.045) ** 2)) : 1) * (1 + (base - 1) * (1 - clamp(t / 0.16)) ** 1.6) * (1 - clamp((t - 0.4) / 0.6) ** 1.6) * (1 + 0.05 * Math.sin(t * 17 + seed)) + 0.06, n);
  const tone = CANE_LEAF.map((c) => mix(c, [28, 62, 44], dim));
  const [a, b] = [B.c[0], B.c[n]];
  const rows = (v, t1 = 1, t0 = 0, m = 40) => span(m, (t) => B.at(t0 + t * (t1 - t0), v));
  const long = (list) => lgrad(ctx, a[0], a[1], b[0], b[1], list.map((k) => rgb(ramp(tone, k))));
  lines(ctx, [B.out], '#36602f', 0.62);
  polys(ctx, [B.out], long([0.5, 0.26, 0.18, 0.34, 0.46]));
  polys(ctx, [[...rows(0), ...rows(dark).reverse()]], long([0.76, 0.48, 0.4, 0.54, 0.66]));
  polys(ctx, [[...rows(dark * 0.55), ...rows(dark).reverse()]], rgb(tone[3], 0.2));
  lines(ctx, [-0.75, -0.5, -0.28, 0.28, 0.5, 0.75].map((v) => rows(v, 0.9, 0.03, 26)), rgb(tone[3], 0.24), 0.15);
  lines(ctx, [rows(-dark * 0.62, 0.86, 0.05, 26)], rgb([246, 252, 216], 0.24), 0.4);
  polys(ctx, [B.out], lgrad(ctx, a[0], a[1], ...B.at(0.2, 0), ['rgba(166,188,108,0.95)', 'rgba(150,182,98,0.5)', 'rgba(140,176,90,0)'])); // つけねは さやの 色から はじまる
  if (fold) { // まがり角から 先は、ひねれて 白っぽい うらを ななめに 見せて いく。さかいめに 線は 引かない（線と 角で かくと、おった 紙テープに 見えた）
    const U = CANE_UNDER.map((c) => mix(c, [28, 62, 44], dim)), [fx, fy] = B.at(fold, 0);
    const under = (d) => polys(ctx, [[...rows(dark, 1, fold - 0.035 + d), ...rows(-dark, 1, fold + 0.05 + d).reverse()]], lgrad(ctx, fx, fy, b[0], b[1], [0.52, 0.62, 0.5].map((k) => rgb(ramp(U, k), 0.6))));
    under(0);
    under(0.012);
    polys(ctx, [[...rows(0, 1, fold + 0.01), ...rows(dark, 1, fold - 0.01).reverse()]], rgb(U[3], 0.26));
  }
  polys(ctx, [taper(rows(0, 0.95), w * 0.24, 0.14, 40)], rgb(tone[3], 0.4));
  polys(ctx, [taper(rows(0, 0.94).map(([x, y]) => [x - 0.15, y - 0.15]), w * 0.15, 0.1, 40)], lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(214,228,170,0.6)', 'rgba(244,248,222,0.96)', 'rgba(244,248,222,0.9)', 'rgba(226,236,190,0.7)']));
  return B;
}

// 切り口: 中まで つまった 白い みに、せんいの つぶ。(x, y) = まんなか、a = くきの むき、rx = よこから 見た うすさ、ry = 半分の 太さ
function caneFace(ctx, x, y, a, rx, ry, seed) {
  const q = seeded(seed * 77);
  const E = (r, k = 26) => place(ell(0, 0, rx * r, ry * r, k), x, y, a);
  shape(ctx, E(1.02), '#7b2c44', '#3f1826', 0.5); // かわ
  shape(ctx, E(0.93), '#c9c27c'); // かわの うちがわの きみどり
  const P = E(0.885);
  shape(ctx, P, rgrad(ctx, x - ry * 0.35, y - ry * 0.4, ry * 1.6, ['#fffef6', '#fbf7e2', '#f0e9c4', '#dfd49c']));
  within(ctx, P, () => {
    // せんい: ふちに ちかいほど こまかく つまる。大きな つぶは サラミの あぶらに 見えたので、細かく する。わに ならべると 丸太の 年輪に 見えるので ばらばらに
    const dots = [[], []];
    for (let i = 0; i < 120; i++) {
      const r = 0.86 * Math.sqrt((i + 0.5) / 120) ** 0.86, t = i * 2.39996 + (q() - 0.5) * 0.5;
      const [px, py] = place([[Math.cos(t) * r * rx, Math.sin(t) * r * ry]], x, y, a)[0];
      dots[q() < 0.5 ? 0 : 1].push([px, py, lerp(0.26, 0.17, r) * (0.8 + q() * 0.4)]);
    }
    speck(ctx, dots[0], 'rgba(186,164,104,0.45)');
    speck(ctx, dots[1], 'rgba(178,154,92,0.68)');
    glow(ctx, x + ry * 0.35, y + ry * 0.5, ry * 0.8, ry * 0.5, [204, 186, 120], 0.28);
    // しるで ぬれた 光
    glow(ctx, x - ry * 0.22, y - ry * 0.42, ry * 0.5, ry * 0.26, [255, 255, 255], 0.9);
  });
}

// 上の ほうの さやと は。はの つけねの さやが くきを だき、内がわの さやが 外がわの さやの 口から 出る（つつを かさねた つくり）。
// axis・w0・w1 = さやの 芯と 半分の 太さ、leaves = 下（外がわ）から じゅんに { t: さやの 口の 所, sg: はの 出る がわ（1 = 左）, w: はば, pts: 口から 先の 点, … }。
// 上の はから 描き、は → その さや の じゅんに する。はの つけねは さやの 中に かくれる（上に のせると テープで はった ように 見えた）
const SHEATH = [[70, 104, 52], [118, 150, 76], [170, 196, 112], [214, 228, 160]];
function caneCrown(ctx, axis, w0, w1, leaves, dim = 0) {
  const A = band(axis, [w0, w1], 24);
  const list = leaves.map((o, i) => ({ ...o, from: i ? leaves[i - 1].t - 0.12 : 0 }));
  for (const { t, sg, w, pts, from, ...o } of list.reverse()) {
    const h = lerp(w0, w1, t);
    strap(ctx, [A.at(t - 0.16, sg * 0.1), A.at(t, sg * 0.24), ...pts], w, { base: Math.max(1.15, (h * 1.5) / w), ...o });
    const sub = span(6, (f) => A.at(lerp(from, t, f), 0));
    const B = solid(ctx, sub, (f) => lerp(w0, w1, lerp(from, t, f)) * (1 + 0.05 * f), (f, v, k) => mix(mix(lit(SHEATH, k), [150, 96, 96], from ? 0 : (1 - f) * 0.3), [34, 60, 44], dim), { n: 12, nv: 9, edge: '#4a6a36', edgeW: 0.36 });
    lines(ctx, [-0.62, -0.3, 0, 0.3, 0.62].map((v) => span(6, (f) => B.at(0.04 + f * 0.92, v))), 'rgba(70,104,50,0.3)', 0.2);
    // さやの 口: はの がわが 高く、まるみに そって まがる。うすい 色の えり
    const lip = (d, e = 0) => span(10, (f) => { const v = 1 - f * 2; return A.at(t + 0.035 * v * sg + d - 0.03 * (1 - v * v) + e, v * 1.06); });
    polys(ctx, [[...lip(-0.03), ...lip(0.02).reverse()]], rgb(mix([206, 218, 158], [34, 60, 44], dim)));
    lines(ctx, [lip(0.02)], 'rgba(74,92,44,0.9)', 0.36, true);
    lines(ctx, [lip(-0.035)], 'rgba(96,116,60,0.35)', 0.24, true);
    if (!from) lines(ctx, [span(8, (f) => A.at(0.03 * (1 - (f * 2 - 1) ** 2), f * 2 - 1))], 'rgba(96,84,48,0.8)', 0.4);
  }
}

const sugarcane = {
  group: 'cropGrass', level: 2, similar: ['bambooShoot', 'corn'],
  box: [-83, -115, 87, 78],
  draw(ctx) {
    soilShadow(ctx, -40, 42, 58, 4);
    // たかさ 3メートルの 草なので、くきを ながく、はの たばを その ぶん ひくく する（はの たばの ほうが 高いと、ずんぐりして 見えた）
    const cuts = [0, 0.1, 0.215, 0.35, 0.5, 0.645, 0.78, 0.9]; // ふしの あいだは ねもとと 上が みじかい
    const CANES = [
      { pts: [[1, 57], [1.6, 16], [0.2, -12], [0.1, -35]], w: 5.5, seed: 2, dim: 0.14, green: 0.36, shift: 0.03 },
      { pts: [[-8, 58], [-13, 20], [-17, -8], [-22.2, -29]], w: 6, seed: 5, dim: 0, green: 0.24, shift: -0.02 },
      { pts: [[9.6, 59], [14.6, 21], [18, -7], [23.2, -27]], w: 6, seed: 9, dim: 0, green: 0.3, shift: 0.012 },
    ];
    for (const c of CANES) {
      const cs = cuts.map((t, i) => (i ? t + c.shift + 0.014 * Math.sin(i * 2.7 + c.seed) : 0));
      const B = cane(ctx, c.pts, c.w, cs, c);
      cs.forEach((t, i) => { if (i > 0 && i < 7 && (i + c.seed) % 2) caneBud(ctx, B, t, i % 4 < 2 ? 1 : -1, 1.15); });
    }
    // さやと は（上だけ）。本物は はばの 25ばいも 長い おびなので、細くて 長い まま 上で しなって 先を たらす（みじかく 広い はを ならべると リュウケツジュや ヤシに 見えた）。
    // 1まいずつ ちがう ところで まがる: ほぼ まっすぐ 立つ・とちゅうで きゅうに まがって うらを 見せる・長く たれる・よこから 見て 細い。左右の くきで まい数も 高さも かえる
    caneCrown(ctx, [[0, -30.7], [0.6, -48.8], [2.6, -72.9]], 6.1, 1.9, [
      { t: 0.42, sg: 1, w: 4.3, seed: 4, dark: -1, dim: 0.16, pts: [[-6, -69.4], [-15, -91.8], [-31, -101.2], [-45, -91.8], [-51, -71.1]] },
      { t: 0.62, sg: -1, w: 4.4, seed: 5, dim: 0.12, pts: [[9, -83.2], [20, -102.1], [36, -107.3], [51, -95.2], [58, -76.3]] },
      { t: 0.8, sg: 1, w: 4, seed: 8, dark: -1, dim: 0.08, pts: [[0, -88.3], [-5, -103], [-12, -115]] },
      { t: 0.97, sg: -1, w: 3.8, seed: 9, dim: 0.06, fold: 0.5, pts: [[6.4, -90.9], [10.4, -103], [14.2, -109.3], [19.8, -111.9], [25.6, -109.5], [29.4, -102.1], [32.4, -88.3], [33.6, -69.4]] },
    ], 0.08);
    caneCrown(ctx, [[-20.8, -24.4], [-26, -39.3], [-36, -62.5]], 6.6, 1.9, [
      { t: 0.26, sg: 1, w: 4.4, seed: 2, dark: -1, dim: 0.03, pts: [[-34, -50.5], [-48, -61.7], [-63, -56.5], [-74, -38.5], [-80, -14.4], [-81, -0.6]] },
      { t: 0.5, sg: -1, w: 4.2, seed: 6, dim: 0.1, pts: [[-29, -66], [-25, -83.2], [-27, -100.4]] },
      { t: 0.72, sg: 1, w: 4.4, seed: 1, dark: -1, fold: 0.48, pts: [[-42, -72.9], [-51, -88.3], [-53.6, -92], [-56.8, -93.7], [-60, -92.5], [-62.6, -88.9], [-70.6, -72], [-77, -50.5]] },
      { t: 0.95, sg: 1, w: 3.8, seed: 11, dark: -1, pts: [[-41, -79.7], [-47, -95.2], [-60, -105.5], [-74, -104.7]] },
    ]);
    caneCrown(ctx, [[21.4, -22.6], [27.4, -37.6], [38, -57.4]], 6.6, 2, [
      { t: 0.3, sg: -1, w: 4.4, seed: 2.5, dim: 0.04, pts: [[34, -44.5], [44, -47.1], [52, -35], [55, -16.1], [54, 1.1]] },
      { t: 0.62, sg: -1, w: 4.5, seed: 1.5, pts: [[43, -64.3], [58, -81.5], [73, -79.7], [81, -60.8], [84, -35], [83, -14.4]] },
      { t: 0.94, sg: 1, w: 3, seed: 3.5, dark: -1, dim: 0.05, pts: [[45, -74.6], [55, -93.5], [70, -108.1]] },
    ]);
    // 手前の 切った くき 2本。むこうの はしは まるく（まっすぐ 切ると 積み木に 見える）
    glow(ctx, -30, 68, 38, 5, [70, 54, 46], 0.4);
    glow(ctx, 34, 73, 40, 5, [70, 54, 46], 0.4);
    // 切り口に ちかい ところは 手前へ まがる（切り口が 正面 ちかくを むくと、中まで つまって いるのが 小さくても 見える）
    const A = cane(ctx, [[14, 49], [-16, 54], [-40, 58.6], [-57, 62.6]], 9.3, [-0.06, 0.26, 0.64, 1.02], { seed: 3, green: 0.4, n: 50, nv: 14, cap: 2.4 });
    caneBud(ctx, A, 0.64, 0.55, 1.5);
    caneFace(ctx, -58, 62.9, 0.24 + PI, 7.2, 8.2, 1);
    const C = cane(ctx, [[-9, 62.6], [22, 63.6], [44, 65], [60, 66.8]], 9.3, [-0.14, 0.22, 0.62, 1.04], { seed: 7, green: 0.44, n: 50, nv: 14, cap: 2.4 });
    caneBud(ctx, C, 0.22, -0.45, 1.5);
    caneFace(ctx, 61, 67, 0.12, 7.2, 8.2, 2);
  },
};

// ---------- アスパラガス ----------
// 土から まっすぐ 出る ふとい くき 4本（長さは 太さの 10ばい くらい）。先は うろこの ような はが かさなって とがる。
// ツクシに 見えない ため: ふしを かこむ わ（はかま）を 描かず、三角の はを 1まいずつ らせんに つける。先は まるい ふでさきに しない。色は あざやかな みどり。
// えんぴつ・ふで に 見えない ため: 先と くきの さかいに 線や だんを 作らず、うろこが だんだん まばらに なって くきへ つづく

const SPEAR = [[54, 96, 38], [98, 148, 58], [150, 192, 88], [206, 228, 142]];
const PURPLE = [118, 82, 118];

// くきに ぴったり つく うろこの は 1まい。d = 上の むき、l・w = 長さ と はば、side = まるみの どちらがわか（1 = 左、-1 = 右。右ほど くらい）
// くきと 同じ みどりから はじめて、先だけ むらさきを おびる（ぜんぶ べつの 色に すると、はりつけた つめや とげに 見えた）
// tight = 先に かさなる うろこ。くきに 1まいずつ つく うろこ（tight でない）は 下の ふちに 線を 引かず、くきの 色へ とけこませる
// （ぐるりと 線で かこむと、はりつけた ギターの ピックや つめに 見えた）
function spearScale(ctx, x, y, d, l, w, side, q, tight) {
  const j = (q() - 0.5) * 0.12, pu = 0.2 + q() * 0.3;
  const P = (pts) => place(pts, x, y, d);
  const p = P([[-0.04 * l, -w * 0.46], [l * 0.22, -w * 0.53], [l * 0.55, -w * (0.38 + j)], [l * 0.82, -w * 0.15], [l, 0, 1], [l * 0.82, w * 0.15], [l * 0.55, w * (0.38 - j)], [l * 0.22, w * 0.53], [-0.04 * l, w * 0.46]]);
  const e = 0.6 + side * 0.26 + (q() - 0.5) * 0.1;
  const [a, b] = [p[1], p[7]];
  if (side > -0.35) polys(ctx, [tight ? p.map(([u, v]) => [u + 0.5, v + 0.25]) : p.slice(2, 8).map(([u, v]) => [u + 0.34, v + 0.1])], `rgba(40,66,28,${tight ? 0.26 : 0.2})`); // となりへ おちる かげ（右の ふちでは 紙に おちて しまうので つけない）
  if (tight) shape(ctx, p, lgrad(ctx, a[0], a[1], b[0], b[1], [rgb(ramp(SPEAR, e + 0.14)), rgb(ramp(SPEAR, e)), rgb(ramp(SPEAR, e - 0.24))]), 'rgba(52,82,36,0.8)', 0.3);
  else {
    const [r0, r1] = P([[-0.04 * l, 0], [l * 0.62, 0]]), c = mix(ramp(SPEAR, e + 0.02), [214, 212, 170], 0.3); // うすい 紙の ような 色
    shape(ctx, p, lgrad(ctx, r0[0], r0[1], r1[0], r1[1], [rgb(c, 0), rgb(c, 0.4), rgb(c, 0.85), rgb(c, 0.95)]));
    const s0 = P([[l * 0.2, -w * 0.53]])[0], s1 = P([[l, 0]])[0];
    lines(ctx, [[p[1], p[2], p[3], p[4]], [p[4], p[5], p[6], p[7]]], lgrad(ctx, s0[0], s0[1], s1[0], s1[1], ['rgba(64,96,44,0)', 'rgba(64,92,44,0.7)', 'rgba(74,72,52,0.85)', 'rgba(84,58,74,0.9)']), 0.34);
  }
  const [t0, t1] = P([[l * 0.12, 0], [l * 0.96, 0]]);
  shape(ctx, p, lgrad(ctx, t0[0], t0[1], t1[0], t1[1], [rgb(PURPLE, 0), rgb(PURPLE, pu * 0.5), rgb(PURPLE, pu + 0.25), rgb(PURPLE, pu + 0.4)]));
  lines(ctx, [P([[l * (tight ? 0.02 : 0.32), -w * 0.41], [l * (tight ? 0.3 : 0.45), -w * 0.4], [l * 0.66, -w * 0.24]])], `rgba(248,254,214,${tight ? 0.55 : 0.4})`, 0.26);
  lines(ctx, [-0.18, 0.02, 0.2].map((v) => P([[l * 0.06, v * w], [l * 0.42, v * w * 0.9], [l * 0.78, v * w * 0.4]])), 'rgba(60,92,40,0.26)', 0.2);
}

// くき 1本。(x, y) = 土の ところ、h = 高さ、w = 半分の 太さ、lean = 先の ずれ、bow = まんなかの ふくらみ
function spear(ctx, x, y, h, w, lean, bow, seed) {
  const q = seeded(seed * 59 + 7);
  const bud = Math.min(0.74, (w * 5.6) / h); // 先の とがる ところの 長さ（太さの 3ばい くらい）
  const pts = [[x, y + 3], [x + bow * 0.7 + lean * 0.1, y - h * 0.3], [x + bow + lean * 0.42, y - h * 0.62], [x + lean, y - h]]; // まっすぐでも 1本ずつ すこし しなる（じょうぎの ように まっすぐだと、えんぴつや ロケットに 見えた）
  const half = (t) => { const b = clamp((t - (1 - bud)) / bud); return w * (1.08 - 0.1 * clamp(t / 0.5) + 0.02 * Math.sin(t * 9 + seed)) * (b < 0.25 ? 1 + 0.06 * Math.sin((b / 0.25) * PI * 0.5) : 1.06 * (1 - ((b - 0.25) / 0.75) ** 1.6)) + 0.08; };
  const tone = (t, v, k) => {
    const c = lit(SPEAR, k); // たての すじは つけない（面が いくつも ある えんぴつに 見えた）
    return mix(c, mix([226, 226, 190], [168, 150, 170], 0.25), (1 - clamp((t * h) / 15)) * 0.62); // 土に ちかい ところは 白っぽい
  };
  const B = solid(ctx, pts, half, tone, { n: 40, nv: 23, step: 5, edge: '#3f6a30', edgeW: 0.4 });
  const up = (t) => { const a = B.at(Math.max(0, t - 0.02), 0), b = B.at(Math.min(1, t + 0.02), 0); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  // うろこは らせんに（137.5度ずつ まわる）。下は まばら、先へ いくほど つまって かさなる
  const list = [];
  let t = (seed % 3) * 0.03 + 9 / h, a = seed * 1.3;
  while (t < 0.95) {
    const b = clamp((t - (1 - bud)) / bud);
    list.push({ t, v: Math.sin(a), z: Math.cos(a), b });
    a += 2.39996;
    const gap = t < 1 - bud ? lerp(w * 1.7, w * 0.6, clamp((t - (1 - bud * 1.9)) / (bud * 0.9)) ** 1.4) : lerp(w * 0.3, w * 0.12, b);
    t += gap / h;
  }
  // 下の うろこが 上の うろこの つけねを つつむので、上から 下へ 描く
  for (const { t: u, v, z, b } of list.reverse()) {
    if (z < -0.3) continue;
    const near = clamp((u - (1 - bud * 1.5)) / (bud * 0.5)); // くきの うろこ → 先の うろこへ だんだん 変わる
    const [px, py] = B.at(u, v * lerp(0.74, 0.84, near));
    const r = half(u);
    const l = lerp(w * 1.35, lerp(w * 1.9, w * 1.1, b), near), ww = lerp(w * 1.02, Math.max(w * 0.42, r * 1.25), near) * (0.5 + 0.5 * Math.max(0, z));
    const g = up(u);
    // ふちの うろこは 先が すこし 外へ 出る（ぴったり 中へ よせると、かげの 絵が けずった えんぴつに 見えた）
    spearScale(ctx, px, py, g + v * lerp(-0.1, lerp(-0.03, 0.12, b), near), l * (near > 0.5 ? 0.9 + q() * 0.2 : 0.86 + q() * 0.54), ww * (near > 0.5 ? 1 : 0.9 + q() * 0.46), v, q, near > 0.5);
  }
  // いちばん 先の 1まい
  const [tx, ty] = B.at(0.93, 0);
  spearScale(ctx, tx, ty, up(0.93), w * 1.15, w * 0.5, 0.1, q, true);
  return B;
}

// 土（ねもとを かくして「土から 出た」と 分かる ように、ひくく でこぼこに）
function crumbs(ctx, x0, x1, y, seed, front) {
  const q = seeded(seed * 23);
  const top = span(30, (t) => { const e = Math.min(1, Math.min(t, 1 - t) * 5) ** 0.7; return [lerp(x0, x1, t), y + 1.4 - (front ? 1.6 : 4) * e - q() * 1.8 * e]; });
  const low = span(16, (t) => { const e = Math.sin(t * PI) ** 0.35; return [lerp(x1, x0, t), y + 1.4 + e * (1.8 + q() * 1.6)]; });
  shape(ctx, [...top, ...low], lgrad(ctx, 0, y - 4, 0, y + 5, front ? ['#b59c80', '#a58b6e', '#c4b196'] : ['#a98f74', '#94795c', '#b49c80']));
  // つちくれ。はしへ いくほど まばらに ちらす（はしが とがった 1つの 形だと おさらや はっぱに 見える）
  for (let i = 0; i < 64; i++) {
    const t = -0.05 + q() * 1.1, e = Math.min(1, Math.max(0.15, Math.min(t, 1 - t) * 6)), x = lerp(x0, x1, t), yy = y + 1.4 + (q() - 0.55) * 4.4 * e, r = 0.45 + q() * q() * 1.7;
    const c = mix([126, 100, 74], [186, 162, 132], q());
    shape(ctx, ell(x, yy, r * 1.25, r * 0.85, 7, q() * 3), lgrad(ctx, x - r, yy - r, x + r, yy + r, [rgb(mix(c, [230, 214, 190], 0.45)), rgb(c)]), 'rgba(84,62,42,0.45)', 0.18);
  }
}

const asparagusSpear = {
  group: 'cropAsparagus', level: 1, similar: ['horsetail', 'bambooShoot'],
  box: [-62, -72, 62, 62],
  draw(ctx) {
    const G = 53;
    crumbs(ctx, -58, 58, G, 1, false);
    // 太さ・しなり・間を 1本ずつ かえ、まんなかの 2本は ねもとを よせる（同じ 間で まっすぐ ならべると、さくや 塔に 見えた）
    spear(ctx, -34, G, 80, 5.2, -9, -2.6, 2);
    spear(ctx, 12.6, G, 100, 5.7, 11, 1.6, 4);
    spear(ctx, -5, G, 122, 6.5, -3.4, 3.2, 1);
    spear(ctx, 40, G, 36, 5.8, 2.4, 0.4, 3);
    crumbs(ctx, -56, 56, G + 1.4, 2, true);
  },
};

export const SPECIES = { broadBean, asparagusSpear, turnip, burdock, sugarcane };
// 印の 点: 見分けポイント（i18n/zukan/plant.js の marks）と 同じ じゅん。絵の 外がわの ふちに 置き、よこへ 出る 線が ほかの ところを かくさない ように する。null は 2まいめだけに 見える もの
export const MARK_POINTS = {
  broadBean: [[48.8, 27], [30.4, -70.6], [-73, 28], null],
  asparagusSpear: [[23, 9], [-13, -44.6], [-41, 7.5], null],
  turnip: [[-31, 1], [1.6, 39.5], [56.4, -71.4]],
  burdock: [[-3.2, 44], [3.2, 57], [62, -60]],
  sugarcane: [[-16, 27], [67.8, 67.6], [-81, -14.4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵 ----------

// 2まいめ: むこうに ひらいて いない ふとい さや、手前に かたがわの かわを とった さやを まうえから 見た ところ。白い ふわふわの わたに まめが 3つ しずむ。
// ふねに 見えない ため（いちど 見えた）: はしが 上へ そる 形・立った ふち・ながい くちばしを やめ、まうえから 見て、本物の ように まんなかが 上へ まがった 弓の 形に、はしは まるくする。
// となりに 1まいめと 同じ さや（beanPod）を まるごと 置くと、ふかふかの ところが「さやの なか」だと すぐ 分かる。
// かおの ならびに 見えない ため: まめは さやに ななめに ねかせ、へそは さやの ぬいめ（上の ふち）がわの はしに 置く。むき・間・大きさは 1つずつ かえる。
// わたは ちぎれた 綿を のせず、かわの 内がわから じかに 生える（ふちへ いくほど うすく なって かわに つながる）
broadBean.alt = {
  box: [-82, -58, 83, 59],
  draw(ctx) {
    const q = seeded(31);
    // むこうの さや。1まいめの さやを そのまま 大きく する（同じ しょくぶつの 同じ さやだと 分かる ように）
    for (const [x, y] of [[-30, -17], [-6, -22], [18, -28], [42, -32]]) glow(ctx, x, y, 30, 7, [70, 62, 48], 0.2);
    ctx.save();
    ctx.translate(-66, -18);
    ctx.scale(2.6, 2.6);
    solid(ctx, [[-4.4, 3.4], [-2.4, 1.4], [0, 0.2], [4, -0.6]], [0.9, 1.3], (t, v, k) => lit(BEAN_POD, k), { n: 8, nv: 7, edge: '#345f2a', edgeW: 0.18 });
    beanPod(ctx, [0, 0, 79, 53, 5.9, -6.4, 4, 3], 0, true);
    ctx.restore();
    // 手前の さや
    const AX = [[-66, 27], [-36, 13.5], [0, 6], [34, 6.4], [63, 13]];
    const spots = [[0.215, 0.0, 0.95, 14.6, 1], [0.505, -0.03, 0.62, 15.8, -1], [0.79, 0.0, 0.84, 14, 1]];
    for (const [x, y] of [[-46, 34], [-20, 28], [6, 26], [30, 27], [50, 29]]) glow(ctx, x, y, 28, 6.4, [70, 62, 48], 0.2);
    const prof = (t) => (1 - Math.abs(2 * clamp(t) - 1) ** 3.4) ** 0.56;
    const wave = (t) => Math.cos(((t - 0.215) / 0.2875) * TAU) * clamp(t * 9 - 0.6) * clamp((0.96 - t) * 9);
    const B = band(AX, (t) => 18.6 * prof(t) * (1 + 0.04 * wave(t)) + 0.2, 60);
    const up = B.at(0.5, 1)[1] < B.at(0.5, -1)[1] ? 1 : -1; // v = 1 が 画面の 上がわ
    const S = (t, v) => B.at(t, v * up);
    // ふちから inn だけ 内がわの 形（はしも まるく つづく）
    const area = (inn, lo = -1, hi = 1) => { const f = (t) => clamp(1 - inn / B.h(t)), e = inn / 150; return [...span(44, (t) => { const u = lerp(e, 1 - e, t); return S(u, lo * f(u)); }), ...span(44, (t) => { const u = lerp(1 - e, e, t); return S(u, hi * f(u)); })].filter((_, i) => i % 2 === 0); };
    // え（先に 描いて かくす）
    solid(ctx, [[-77, 39], [-73, 34], [-68, 29], [-61, 25]], [2.2, 3.4], (t, v, k) => lit(BEAN_POD, k), { n: 8, nv: 9, edge: '#345f2a', edgeW: 0.4 });
    // あつい かわの 切り口: まわり ぜんぶに 同じ くらいの はばで 見える。下の ふちだけ そとがわの こい みどりが のぞく。
    // くちばしは ふちの りんかくの つづきに して、むこうの さやと 同じ ように みどりから オリーブ色へ すこしずつ かえる（べつの かぎを ふちの うしろに 置くと、つぎめが 見えた）。ながいと ふねの へさきに 見えるので みじかく
    const beak = band([[58, 11.7], [64.6, 13.5], [69.6, 16.6], [73.4, 21.6]], (t) => 0.55 + 7.2 * (1 - t) ** 2.1, 16);
    const [bu, bd] = beak.at(0.5, 1)[1] < beak.at(0.5, -1)[1] ? [beak.L, beak.R] : [beak.R, beak.L];
    const edgeOf = (v) => span(24, (t) => S(0.0004 + t ** 1.9 * 0.95, v)); // えの がわの はしは まるいので 点を こまかく
    const rim = [...edgeOf(-1), ...bd.slice(3), ...bu.slice(3).reverse(), ...edgeOf(1).reverse()];
    const skin = rim.map(([x, y]) => { const k = 1 - 0.75 * clamp((x - 60) / 9); return [x + 0.5 * k, y + 1.5 * k]; });
    const olive = (c, a) => lgrad(ctx, 63, 13, 73, 21, [0, 0.3, 0.75, 1, 1].map((k) => rgb(c, a * k)));
    shape(ctx, skin, '#4d8636', '#2f5c28', 0.7);
    shape(ctx, skin, olive([96, 92, 46], 1));
    shape(ctx, rim, lgrad(ctx, -4, -14, 4, 28, ['#b9d982', '#a9d070', '#94c05e']), '#3d6d30', 0.55);
    within(ctx, rim, () => {
      shape(ctx, rim, olive([138, 134, 70], 1));
      polys(ctx, [[...span(12, (t) => beak.at(0.2 + t * 0.8, 0)), ...bd.slice(3).reverse()]], olive([70, 66, 32], 0.4)); // 下がわは かげ
    });
    lines(ctx, [area(1.1)], 'rgba(232,246,190,0.75)', 0.9, true);
    // わたの ベッド
    const bed = area(2.3);
    shape(ctx, bed, lgrad(ctx, -4, -12, 4, 26, ['#e9eedd', '#fbfcf8', '#ffffff', '#f1f3e8']), 'rgba(206,222,172,0.95)', 1);
    // ふわふわの わた: ふちの ぼんやりした まるい もこを かさねる。もこの 下がわに うすい あたたかい はい色の かげ、上に 白い 光
    // （みじかい 線の 毛を ちらすと、ひっかいた 大理石や しもに 見えた。毛は くぼみの ふちに まがった 細いのを 少しだけ）
    const puff = (x, y, r, k = 1) => {
      glow(ctx, x + r * 0.26, y + r * 0.4, r * 1.02, r * 0.84, [184, 176, 154], 0.42 * k);
      glow(ctx, x - r * 0.06, y - r * 0.08, r * 0.98, r * 0.82, [255, 255, 253], 1);
    };
    within(ctx, bed, () => { // 奥（上）から 手前へ じゅんに
      Array.from({ length: 78 }, (_, i) => [...S(0.03 + ((i * 0.618) % 1) * 0.94, -0.8 + q() * 1.6), 6.5 * (0.6 + q() * 0.8)]).sort((g, h) => g[1] - h[1]).forEach(([x, y, r]) => puff(x, y, r, 0.8 + q() * 0.4));
      polys(ctx, [area(2.3, 0.86, 1)], 'rgba(120,134,92,0.16)'); // 上の ふちの かわが 落とす かげ
      for (const [t, v, , r] of spots) { const [x, y] = S(t, v); glow(ctx, x + 0.6, y + 0.8, r * 1.5, r * 1.28, [132, 134, 106], 0.8); }
    });
    // まめ
    const beans = spots.map(([t, v, a, r, f], i) => { const [x, y] = S(t, v); bigBean(ctx, x, y, a, r, i + 1, f); return { x, y, r, a, f }; });
    // まめの まわりは わたが あつい: 下の ふちに もこもこと もりあがって かぶさり、まめが クッションに しずんで 見える
    for (const { x, y, r, a, f } of beans) {
      const d0 = Math.atan2(Math.cos(a) / 0.7, Math.sin(a)); // まめの りんかくで 画面の いちばん 下に くる 所
      const lip = (d, k) => place([[Math.cos(d0 + d) * 0.96 * r * k, Math.sin(d0 + d) * 0.68 * r * k]], x, y, a)[0];
      // もこを つぶの ように ならべると しんじゅの くびかざりに 見えたので、1つに つながった なみうつ もりあがりに して、その 上へ ぼんやりした もこを 重ねる
      const ph = q() * 6, wob = (d) => 0.13 + 0.05 * Math.sin(d * 4.3 + ph) + 0.035 * Math.sin(d * 8.7 + ph * 2);
      const cover = (k) => [...span(20, (t) => lip(lerp(-1.5, 1.5, t), 1.06 + 0.12 * Math.cos(lerp(-1.5, 1.5, t)) ** 0.5)), ...span(34, (t) => { const d = lerp(1.5, -1.5, t); return lip(d, 1.055 - (0.02 + wob(d)) * Math.max(0, Math.cos(d)) ** 0.8 - k * Math.cos(d)); })];
      for (const [k, al] of [[0.05, 0.1], [0.032, 0.14], [0.016, 0.2]]) polys(ctx, [cover(k)], `rgba(86,108,58,${al})`);
      polys(ctx, [cover(0)], '#faf9f3');
      const row = Array.from({ length: 24 }, (_, i) => { const d = lerp(-1.45, 1.45, (i + q()) / 24), e = Math.max(0, Math.cos(d)); return [...lip(d, 1.07 - 0.1 * e * q()), r * (0.11 + 0.11 * e + q() * 0.06)]; }).sort((g, h) => g[1] - h[1]);
      for (const [u, v, w] of row) puff(u, v, w * 1.2, 0.6);
      // くぼみの ふちから まめの 上へ のる、まがった 細い 毛（少しだけ）
      const hair = Array.from({ length: 11 }, (_, i) => {
        const d = lerp(-1.3, 1.3, (i + q()) / 11), [u, v] = lip(d, 1 - 0.1 * Math.cos(d)), l = 1.8 + q() * 1.8, c = (q() - 0.5) * 1.5;
        let g = Math.atan2(y - v, x - u) + (q() - 0.5) * 1.7, X = u, Y = v;
        return span(5, (t, k) => { if (k) { g += c / 5; X += (Math.cos(g) * l) / 5; Y += (Math.sin(g) * l) / 5; } return [X, Y]; });
      });
      lines(ctx, hair, 'rgba(255,255,252,0.75)', 0.15, true);
    }
    // こぼれた まめ 1つ
    glow(ctx, 40, 54, 18, 4.2, [70, 62, 48], 0.5);
    bigBean(ctx, 39, 46, 0.5, 14.8, 6, -1);
  },
  marks: [[3, 54, 8.4]],
};

// 2まいめ: とらずに おいて 大きく なった すがた。ほそい 糸の ような えだが ふわふわに しげり、まるい 赤い 実が さがる。
// シダ・ディルに 見えない ため: はりを えだの 両がわに 1れつに ならべず、ふしごとの 小さな たば（4〜8本。いろいろな むき）に して、たばと たばの あいだに 白い すきまを のこす。
// くきは 高さも かたむきも ちがい、わきの えだは 上へ いくほど みじかく、先は 細く なって おじぎする（同じ 太さで 先が まるい はねが 3本 ならぶと シダに 見えた）。
// クリスマスツリーに 見えない ため（いちど そう 見えた）: 上が とがって 下が 広い 三角に せず、下の 3ぶんの 1 は くきだけに して、上で ふんすいの ように 左右へ ひろげる
// （畑でも、地面に ちかい わきえだは 切り、親の くきの ねもとから 出る わかい くきを とる）。1まいめと 同じ 土から 同じ わかい くきを 2本 出して、アスパラガスが 育った すがただと 分かる ように する。
// 実は 小さく、つやを おさえ、ふしから 出る えに 1つか 2つずつ つけ、いくつかに はりを 1〜2本だけ かける（大きくて ぴかぴかの 玉を まばらに さげると、かざりに 見えた）
asparagusSpear.alt = {
  box: [-78, -92, 80, 68],
  draw(ctx) {
    const q = seeded(21);
    // 小さく した 1まいめの 部品（わかい くき・土・三角の は）
    const small = (x, y, k, f) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); f(); ctx.restore(); };
    small(0, 62, 0.62, () => crumbs(ctx, -56, 56, 0, 1, false));
    const back = [], mid = [], front = [], thick = [], thin = [], stems = [], nodes = [];
    // 糸の えだの たば
    const tuft = (x, y, d, l, to) => {
      const m = 6 + Math.floor(q() * 4), w = 1.7 + q() * 0.9;
      for (let i = 0; i < m; i++) { const a = d + (i / (m - 1) - 0.5) * w + (q() - 0.5) * 0.34, r = l * (0.62 + q() * 0.6); to.push([[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r]]); }
    };
    // ふしの ある えだ 1本。d = 出る むき、bend = まがり。返す: ふしの ならび [x, y, むき]
    const limbs = (x, y, d, l, bend, step) => { const m = Math.max(2, Math.round(l / step)), p = [[x, y, d]]; for (let i = 0; i < m; i++) { d += bend / m + (q() - 0.5) * 0.16; x += (Math.cos(d) * l) / m; y += (Math.sin(d) * l) / m; p.push([x, y, d]); } return p; };
    const STEMS = [ // 芯・ねもとの 太さ・えだの 数・いちばん 長い えだ・えだの はじまる ところ
      { p: [[1, 63], [3, 30], [1, -6], [5, -42], [15, -68]], w: 1.9, m: 13, L: 24, from: 0.42, far: true },
      { p: [[-3.4, 63], [-10, 34], [-24, 4], [-45, -20], [-66, -24]], w: 2, m: 14, L: 21, from: 0.42 },
      { p: [[4, 63], [12, 34], [28, 6], [49, -12], [69, -10]], w: 1.9, m: 13, L: 19, from: 0.42 },
      { p: [[-1.4, 63], [-4, 26], [-13, -16], [-28, -56], [-50, -82]], w: 2.5, m: 17, L: 27, from: 0.38 },
      { p: [[2.2, 63], [7, 26], [17, -14], [32, -50], [51, -72]], w: 2.3, m: 16, L: 25, from: 0.4 },
    ];
    STEMS.forEach(({ p, w, m, L, from, far }, s) => {
      const B = band(p, (t) => (w / 2) * (1 - 0.88 * t) + 0.09, 30);
      stems.push(B);
      for (let i = 0; i < m; i++) {
        const u = i / (m - 1), t = from + u * (0.985 - from), sg = i % 2 ? 1 : -1;
        const a = B.at(t, 0), e = B.at(Math.min(1, t + 0.02), 0), o = B.at(t - 0.02, 0), dir = Math.atan2(e[1] - o[1], e[0] - o[0]);
        const l = (4 + L * (1 - u) ** 0.85 * (0.62 + 0.38 * clamp(u * 7))) * (0.66 + q() * 0.6);
        const br = limbs(a[0], a[1], dir + sg * lerp(1.15, 0.6, u) + (q() - 0.5) * 0.3, l, -sg * 0.25 + (Math.cos(dir + sg) > 0 ? 0.35 : -0.35), 5.2);
        thick.push(br);
        const to = far ? back : q() < 0.45 ? mid : front;
        br.slice(1).forEach(([x, y, d], j) => {
          const last = j === br.length - 2;
          tuft(x, y, d, last ? 6 : 5.1, to);
          if (!far) nodes.push({ x, y, u, s, out: (j + 1) / (br.length - 1), sg });
          if (last || l < 9) return;
          for (const g of j % 2 ? [1] : [-1, 1]) {
            if (q() < 0.18) continue;
            const tw = limbs(x, y, d + g * (0.75 + q() * 0.4), (l * 0.34 * (1.15 - j / br.length) + 2.5) * (0.7 + q() * 0.6), g * 0.2, 5);
            thin.push(tw);
            for (const [c, f, h] of tw.slice(1)) tuft(c, f, h, 4.1 + q() * 1.4, q() < 0.25 ? back : to);
          }
        });
      }
    });
    lines(ctx, back, '#a6cf86', 0.2);
    lines(ctx, thin, '#7fb05f', 0.27);
    polys(ctx, stems.map((B) => B.out), '#7fae58', '#456f36', 0.44);
    lines(ctx, thick, '#639446', 0.46);
    lines(ctx, mid, '#74ab56', 0.23);
    stems.forEach((B) => polys(ctx, [[...span(12, (t) => B.at(t, 0.7)), ...span(12, (t) => B.at(1 - t, 0.1))]], 'rgba(220,238,170,0.7)'));
    // 赤い 実: [ちかい ふしの x, y, 数]。みじかい えで ふしから さがる。手前の はりより あとに 描く（はりを ぜんぶ かぶせると、みどりが まざって にごった）
    lines(ctx, front, '#4f8a3c', 0.24);
    const BERRIES = [[-64, -16, 2], [-50, -8, 2], [-36, 6, 2], [-24, -14, 1], [-52, -62, 1], [-40, -48, 2], [-18, -46, 1], [-30, 12, 1], [6, -26, 1], [16, 4, 2], [24, -28, 2], [44, -50, 1], [34, 12, 2], [52, 2, 2], [66, -4, 1], [4, -58, 1], [38, -26, 1]];
    const cover = [];
    BERRIES.forEach(([ax, ay, m], k) => {
      const near = nodes.slice().sort((g, h) => Math.hypot(g.x - ax, g.y - ay) - Math.hypot(h.x - ax, h.y - ay)), at = [];
      for (const z of near) { if (at.length < m && at.every((o) => Math.hypot(o.x - z.x, o.y - z.y) > 6.4)) at.push(z); if (at.length === m) break; }
      at.forEach((z, i) => {
        const r = 2.12 * (0.8 + q() * 0.4), side = (q() - 0.5) * 4, bx = z.x + side, by = z.y + r + 2.2 + q() * 1.8, dark = q();
        lines(ctx, [[[z.x, z.y], [z.x + side * 0.7, z.y + 0.9], [bx, by - r * 0.9]]], '#4f7a34', 0.46, true);
        const p = ell(bx, by, r, r * 1.02, 16);
        shape(ctx, p, rgrad(ctx, bx - r * 0.35, by - r * 0.4, r * 1.75, [[255, 128, 96], [222, 50, 32], [172, 20, 22], [116, 10, 16]].map((c) => rgb(mix(c, dark < 0.3 ? [238, 96, 30] : [120, 8, 18], Math.abs(dark - 0.3) * 0.4)))), '#6e0c10', 0.26);
        glow(ctx, bx - r * 0.34, by - r * 0.4, r * 0.5, r * 0.4, [255, 226, 210], 0.34);
        shape(ctx, ell(bx, by - r * 0.95, r * 0.34, r * 0.17, 8), '#5d8a3e');
        if ((k + i) % 4 === 0) tuft(bx + (q() - 0.5) * r * 2.4, by + r * 0.9, -PI / 2 + (q() - 0.5), 4.2, cover); // はりに すこし かくれる 実
      });
    });
    lines(ctx, cover.filter((_, i) => i % 4 === 0), '#4f8a3c', 0.24);
    // くきの 下の ほうに のこる 三角の は（1まいめの くきと 同じ もの）
    [[1, 0.12, 0.3], [1, 0.3, -0.4], [2, 0.16, -0.3], [2, 0.33, 0.4], [3, 0.1, -0.2], [3, 0.24, 0.5], [3, 0.36, -0.3], [4, 0.19, 0.4], [4, 0.31, -0.4]].forEach(([i, t, v]) => {
      const [x, y] = stems[i].at(t, v), [u, w] = stems[i].at(t + 0.03, v);
      small(x, y, 0.42, () => spearScale(ctx, 0, 0, Math.atan2(w - y, u - x), 8.4, 6.4, v, q, false));
    });
    small(-19, 62, 0.4, () => spear(ctx, 0, 0, 80, 6.2, -7, -2, 2));
    small(20.5, 62, 0.4, () => spear(ctx, 0, 0, 58, 5.8, 4, 1, 4));
    small(0, 62.6, 0.62, () => crumbs(ctx, -54, 54, 0, 2, true));
  },
  marks: [[3, -64, -15.6]],
};
