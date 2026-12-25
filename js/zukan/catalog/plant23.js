// catalog/plant23.js — しょくぶつの ずかん画: くだもの（パパイヤ・マンゴー・アボカド・ビワ）と クルミ（v0.47.0 で 足した 5種）。部品は plant.js、作り方は plant19.js と 同じ。
// 「えだに まるい 実」は かげが そろって しまうので、りんかくだけでも 分かれる ように、つぎの ものを かならず 外へ 出す:
//   パパイヤ ＝ まっすぐな みきの 上に、かたまって ふくらむ 実と、ながい えの 先で ひらく てのひらの は（木 ぜんたいを 描く 例外の 1つ）
//   マンゴー ＝ ながい はだかの えの 先に 1つずつ さがる、まがった ながい 実（モモは えだの すぐ 下に まるい 実）
//   アボカド ＝ しずく形の 実と、手前に はなして おいた 大きな 切り口
//   クルミ ＝ さがる ふさと はねの ような は、手前の しわしわの から（クリには いがが ある）
//   ビワ ＝ くびの ほそい 実の ふさと、ぎざぎざの とても ながい は（カキ・ミカンは 1つずつ）
// 写真は 見くらべられなかったので（サイトに つながらない）、5種とも 文の 資料（植物誌・図鑑の 大きさ・比率・形の 書き方。クルミの からは「しわが あり あつい。合わせめは もり上がり、先は するどい」）だけで 決めた。

import { PI, shape, stroke, disc, within, rgrad, lgrad, vgrad, seeded, ell, resample, trace } from '../draw.js';
import { TAU, place, stalk, soilShadow } from './plant.js';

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
function solid(axis, W, prof, wob = null, round = [0.03, 0.12], M = 22) {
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
  const us = Array.from({ length: M + 1 }, (_, i) => 0.5 - 0.5 * Math.cos((i / M) * PI));
  const side = (v) => us.slice(1, -1).map((u) => at(u, v).slice(0, 2));
  const out = [at(0, 0).slice(0, 2), at(0.004, -1).slice(0, 2), ...side(-1), [...at(1, 0).slice(0, 2), ...(prof[prof.length - 1] < 0.2 ? [1] : [])], ...side(1).reverse(), at(0.004, 1).slice(0, 2)];
  return { at, out, c };
}

// すべすべの 実の 面を ぬる。ふちの かげの 色から、光の あたる 所へ むかって すこしずつ 小さい 形を かさねる（形は 面の at で 作るので、
// くびや まがりに そう）。たての 帯に 分けて ぬると、大きな 画面で カカオや カボチャの みぞの ような すじに 見えた。
// tone(u, k) = 色（u = つけね→先、k = あかるさ 0〜1）。lean = 色の さかいめの かたむき（日の あたる がわを 先まで そめる）
function paintRound(ctx, S, tone, edge, { layers = 16, edgeW = 0.4, reach = 0.55, focus = 0.5, stops = 6, lean = 0 } = {}) {
  const [a, b] = [S.at(0, 0), S.at(1, 0)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const xF = focus * (0.6 * d[1] - 0.8 * d[0]); // 光は 左上（-0.6, -0.8）。xF・uF = いちばん あかるい 所
  const uF = 0.5 - 0.2 * (0.6 * d[0] + 0.8 * d[1]);
  const n = [-d[1] * lean * l, d[0] * lean * l];
  const skin = (k) => {
    const g = ctx.createLinearGradient(a[0] - n[0], a[1] - n[1], b[0] + n[0], b[1] + n[1]);
    for (let i = 0; i <= stops; i++) g.addColorStop(i / stops, rgb(tone(i / stops, k)));
    return g;
  };
  // ふちの すぐ 内がわが いちばん くらく、ふちは てりかえしで すこし あかるい
  const glowOf = (s) => (s < 0.1 ? lerp(0.3, 0.2, s / 0.1) : 0.2 + 0.8 * Math.sin(((s - 0.1) / 0.9) * PI * 0.5) ** 1.1);
  shape(ctx, S.out, skin(glowOf(0)), edge, edgeW * 1.15);
  const M = layers > 14 ? 13 : 9;
  for (let j = 1; j <= layers; j++) {
    const s = (j / layers) * 0.94;
    const p = lerp(14, 2.4, s);
    const pts = [];
    for (const sg of [-1, 1]) for (let i = 0; i <= M; i++) {
      const w = 0.5 - 0.5 * Math.cos(((sg < 0 ? i : M - i) / M) * PI);
      const e = Math.sqrt(Math.max(0, 1 - Math.abs(2 * w - 1) ** p));
      const far = sg * xF > 0 ? 1 + 0.5 * Math.abs(xF) : 1; // 光の がわは ふちまで あかるい
      const x = Math.max(-1, Math.min(1, (xF + (sg * far - xF) * (1 - s) * e)));
      if ((i === 0 || i === M) && sg > 0) continue;
      const q = S.at(uF + (w - uF) * (1 - reach * s), (Math.asin(x) * 2) / PI);
      pts.push([q[0], q[1]]);
    }
    shape(ctx, pts, skin(glowOf(s)));
  }
}

// ふさの 中で かさなる 実の かげ: 先に 描いた 実（before）の 上にだけ、これから 描く 形を すこし 大きく・右下へ ずらして うすく おとす
function dropShade(ctx, before, out, rgbStr, a = 0.2) {
  const [cx, cy] = [out.reduce((t, p) => t + p[0], 0) / out.length, out.reduce((t, p) => t + p[1], 0) / out.length];
  ctx.save();
  ctx.beginPath();
  const r = Math.max(...out.map((p) => Math.hypot(p[0] - cx, p[1] - cy))) * 1.15;
  before.filter((o) => o.some((p) => Math.hypot(p[0] - cx, p[1] - cy) < r)).forEach((o) => trace(ctx, o, true)); // とどかない 形まで 切りぬきに 入れると おそい
  ctx.clip();
  for (const [k, d] of [[1.09, 0.8], [1.03, 0.5]]) shape(ctx, out.map(([x, y]) => [cx + (x - cx) * k + d, cy + (y - cy) * k + d]), `rgba(${rgbStr},${a})`);
  ctx.restore();
}

// アボカドの 実の 面を ぬる。たての 帯に 分けて、面の むき（光との 角度）で 色を きめる（帯の さかいめは 皮の つぶで かくれる）。
// tone(u, v, k) = 色（k = あかるさ -1〜1）
const LIGHT = [-0.46, -0.62, 0.636]; // 光は 左上の 手前から
function paintSolid(ctx, S, tone, edge, { nu = 13, nv = 18, edgeW = 0.45 } = {}) {
  const us = Array.from({ length: nu + 1 }, (_, i) => 0.5 - 0.5 * Math.cos((i / nu) * PI));
  const P = Array.from({ length: nv + 1 }, (_, j) => us.map((u) => S.at(u, -1 + (2 * j) / nv)));
  const C = P.map((row, j) => row.map((_, i) => {
    const [a, b] = [P[j][Math.max(0, i - 1)], P[j][Math.min(nu, i + 1)]];
    const [c, d] = [P[Math.max(0, j - 1)][i], P[Math.min(nv, j + 1)][i]];
    const s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const t = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    let n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
    if (n[2] < 0) n = n.map((v) => -v);
    const l = Math.hypot(...n) || 1;
    return tone(us[i], -1 + (2 * j) / nv, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l);
  }));
  // 下地は 長さに そった 色に して おく（帯が とどかない はしの まるみに、べつの 色が のぞかない ように）
  const [g0, g1] = [S.at(0, 0), S.at(1, 0)];
  const under = ctx.createLinearGradient(g0[0], g0[1], g1[0], g1[1]);
  us.forEach((u, i) => under.addColorStop(u, rgb(C[nv >> 1][i])));
  shape(ctx, S.out, under, edge, edgeW * 2);
  // 帯は りんかくの 中に おさまるので、切りぬかない（切りぬくと、小さな 実が たくさん ある 絵が おそい）
  for (let j = 0; j < nv; j++) {
    const [a, b] = [P[j], P[j + 1]];
    const lap = j < nv - 1 ? 0.5 : 0;
    // となりの 帯の 下へ すこし もぐらせる（さかいめに すきまを 出さない）
    ctx.beginPath();
    a.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    for (let i = nu; i >= 0; i--) {
      const l = Math.hypot(b[i][0] - a[i][0], b[i][1] - a[i][1]) || 1;
      ctx.lineTo(b[i][0] + ((b[i][0] - a[i][0]) / l) * lap, b[i][1] + ((b[i][1] - a[i][1]) / l) * lap);
    }
    ctx.closePath();
    const [m0, m1] = [mixPt(a[0], b[0], 0.5), mixPt(a[nu], b[nu], 0.5)];
    const g = ctx.createLinearGradient(m0[0], m0[1], m1[0], m1[1]);
    us.forEach((u, i) => g.addColorStop(u, rgb(mix3(C[j][i], C[j + 1][i], 0.5))));
    ctx.fillStyle = g;
    ctx.fill();
  }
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

// ---- は 1まい ----
// spine = まんなかの 線（つけね → 先）、w = はば、up・down = 線の 左右の はばの わりあい（かたほうを せまく すると 横を むいた は）、
// teeth・depth・from = かたがわの 歯の 数・ふかさ・はじまる 所、pos = いちばん ひろい 所、fat・slim = つけねがわ・先がわの ほそり、
// tone = [光の がわ, ふつう, かげの がわ]、rib = 脈の あいだの ふくらみの つよさ（ビワは 大きく）、ang = 脈の かたむき、shine = つや、wave = ふちの うねり
function blade(ctx, spine, w, { teeth = 0, depth = 0.1, from = 0.08, pos = 0.45, fat = 0.8, slim = 1.05, up = 1, down = 1, tone, dark = '16,44,20', light = '240,250,214', edge, edgeW = 0.45, vein, veinW = 0.38, midW = 0.9, veins = 7, rib = 0.16, ang = 1, shine = 0, wave = 0.025, seed = 1 }) {
  const q = seeded(seed * 977 + 13);
  const N = 28;
  const c = resample(spine, N + 1);
  const nor = c.map((_, i) => {
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(N, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const [f1, f2] = [q() * 6, q() * 6];
  const prof = (t, sg) => (t < pos ? Math.sin(((t / pos) * PI) / 2) ** fat : Math.sin((((1 - t) / (1 - pos)) * PI) / 2) ** slim) * (1 + wave * Math.sin(t * 13 + (sg > 0 ? f1 : f2)));
  // t = つけね→先、v = -1〜1（左右の ふち）
  const at = (t, v) => {
    const x = clamp(t) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const h = -v * (w / 2) * prof(clamp(t), v) * (v < 0 ? up : down);
    const p = mixPt(c[i], c[i + 1], x - i);
    const n = mixPt(nor[i], nor[i + 1], x - i);
    return [p[0] + n[0] * h, p[1] + n[1] * h];
  };
  const side = (sg) => {
    const out = [];
    if (!teeth) {
      for (let i = 1; i < 15; i++) out.push(at(i / 15, sg));
      return out;
    }
    for (let t = 0.06; t < from - 0.01; t += 0.07) out.push(at(t, sg));
    for (let k = 0; k < teeth; k++) {
      const t0 = from + ((k + (q() - 0.5) * 0.35) / teeth) * (0.95 - from);
      const d = depth * (0.7 + q() * 0.6);
      const g = (0.95 - from) / teeth;
      // 歯は 先の ほうへ かたむき、外がわが まるく ふくらむ（まっすぐ つなぐと のこぎりに 見える）
      out.push([...at(t0, sg * (1 - d)), 1], at(t0 + 0.5 * g, sg * (1 - d * 0.1)), [...at(t0 + 0.86 * g, sg * (1 + d * 0.3)), 1]);
    }
    return out;
  };
  const out = [[...at(0, 0), 1], at(0.025, -1), ...side(-1), [...at(1, 0), 1], ...side(1).reverse(), at(0.025, 1)];
  const [l0, r0] = [at(0.45, -1), at(0.45, 1)];
  const lit = l0[0] * 0.55 + l0[1] * 0.83 <= r0[0] * 0.55 + r0[1] * 0.83 ? -1 : 1; // 左上を むいた がわ
  const [p0, p1] = lit < 0 ? [l0, r0] : [r0, l0];
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], tone), edge, edgeW);
  const rim = teeth ? 1 - depth : 0.95; // 中の かげと 脈は ふちの 手前で とめる（1まいずつ 切りぬくと おそい）
  const strip = (v0, v1, t0, t1, n = 10) => [...Array.from({ length: n + 1 }, (_, i) => at(lerp(t0, t1, i / n), v0)), ...Array.from({ length: n + 1 }, (_, i) => at(lerp(t1, t0, i / n), v1))];
  shape(ctx, strip(0, -lit * rim, 0, 1), `rgba(${dark},0.18)`); // まんなかで すこし おれて、かげの がわが くらい
  const [vs, puffs, dips] = [[], [], []];
  const d = 0.82 / (veins + 0.5);
  const run = (t, sg, k) => [[0, 0.02], [0.05, 0.3], [0.11, 0.64], [0.19, rim - 0.04]].map(([a, v]) => at(Math.min(0.955, t + (a + k) * ang), sg * v));
  for (let i = 0; i <= veins; i++) for (const sg of [-1, 1]) {
    const t = 0.06 + i * d + (q() - 0.5) * d * 0.22 + (sg > 0 ? d * 0.2 : 0);
    vs.push(run(t, sg, 0));
    // 脈の あいだの ふくらみ: 光の がわは 明るい 山、脈の きわは くらい 谷
    const band = (k0, k1) => [...run(t, sg, k0), ...run(t, sg, k1).reverse()];
    puffs.push(band((d * 0.62) / ang, (d * 0.92) / ang));
    dips.push(band((d * 0.04) / ang, (d * 0.3) / ang));
  }
  if (w > 15) multi(ctx, dips, `rgba(${dark},${rib * 0.8})`);
  multi(ctx, puffs, `rgba(${light},${rib})`);
  if (shine) for (const [v0, v1, t0, t1, a] of [[0.2, 0.78, 0.14, 0.86, 0.55], [0.32, 0.64, 0.24, 0.7, 0.6]]) shape(ctx, strip(lit * v0, lit * v1, t0, t1), `rgba(250,255,240,${shine * a})`);
  curves(ctx, vs, vein, veinW);
  // まんなかの 脈: つけねの ところは うすく はじめる（えと 1本の 白い 棒に つながると 角に 見えた）
  const mid = (t0, wide, dx) => {
    const g = (sg) => Array.from({ length: 15 }, (_, i) => {
      const t = lerp(t0, 0.96, i / 14);
      const h = sg * midW * wide * (0.75 * (1 - t) ** 0.8 + 0.1) * clamp((t - t0) / 0.16 + 0.12);
      const p = at(t, 0);
      const m = Math.round(t * N);
      return [p[0] + nor[m][0] * h + dx, p[1] + nor[m][1] * h + dx * 1.2];
    });
    return [...g(1), ...g(-1).reverse()];
  };
  multi(ctx, [mid(0.02, 1.3, 0.4)], `rgba(${dark},0.34)`);
  multi(ctx, [mid(0.05, 1, 0)], vein);
  return { out, at };
}

// はの え（先に 描いて、えだの 中に つけねを かくす）。先は ほそくして はの 下へ すこし もぐらせる（まるい はしが 見えると、棒の 先に はを はった ように 見えた）。
// into = はの まんなかの 線の つぎの 点。えの 先を その むきへ まげて、まんなかの 脈の 太さまで ほそくする（えの むきの まま のばすと、はの 下から くいの ように はみ出した）
function leafStalk(ctx, from, to, w, sag = 0, { into = null, ...o } = {}) {
  const m = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag];
  const [a, b] = into ? [to, into] : [m, to];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const k = into ? 1.3 : w * 1.1;
  const end = [to[0] + ((b[0] - a[0]) / l) * k, to[1] + ((b[1] - a[1]) / l) * k];
  return vine(ctx, [from, m, to, end], into ? [w * 1.35, w * 1.05, w * 0.62, w * 0.24] : [w * 1.35, w, w * 0.8, w * 0.42], { n: into ? 12 : 9, edgeW: 0.36, ...o });
}

// おいた ものの 下の うすい かげ
const underShadow = (ctx, x, y, rx, ry) => { for (const [k, a] of [[1, 0.07], [0.8, 0.08]]) shape(ctx, ell(x, y, rx * k, ry * k, 26), `rgba(70,58,44,${a})`); };

// 実の 左上を むいた がわの 点（光を おく 所）。u = つけね→先、v = まんなかからの はなれ
const litPt = (S, u, v) => { const [a, b] = [S.at(u, v), S.at(u, -v)]; return a[0] * 0.6 + a[1] * 0.8 < b[0] * 0.6 + b[1] * 0.8 ? a : b; };

// ---------- パパイヤ ----------
// 木 ぜんたいを 描く（みきの 上に かたまる 実と、てのひらの はの かさが、この しょくぶつ そのもの）。
// ヤシノキと 分ける ため、みきは まっすぐ・ふとく（高さの 4わり くらい）、はは はねでは なく てのひら、えは ながく まっすぐで あいだに 白を のこす。
// 実は 大きく して、かげでも みきの 両がわへ ふくらんで 見える ように する。古い（下の）実から 黄色く じゅくす

// は 1まい。c = えの つく所、ang = まんなかの 先の むき、R = 長さ、wide = よこの つぶれ、skew = よこの かたむき（たれた は）。
// 7つに ふかく 分かれ、1つ 1つが また きれこんで、どの 先も とがる（イチジクは 先が まるい）
const PAPA_LOBES = [[-2.55, 0.5], [-1.72, 0.76], [-0.84, 0.95], [0, 1], [0.84, 0.95], [1.72, 0.76], [2.55, 0.5]];
function papayaLeaf(ctx, c, ang, R, wide, skew, tone, seed, o = {}) {
  const q = seeded(seed * 31 + 5);
  const droop = o.droop ?? 0.2; // 先ほど おもさで たれる（たいらな ままだと、もみじを はった ように 見えた）
  const T = (list) => place(list.map((p) => [p[0] + p[1] * skew, p[1] * wide, ...(p[2] ? [1] : [])]), c[0], c[1], ang, R).map((p, i) => [p[0], p[1] + droop * R * Math.hypot(list[i][0], list[i][1] * wide) ** 2, ...(p[2] ? [1] : [])]);
  const [pts, mains, subs, folds] = [[], [], [], []];
  PAPA_LOBES.forEach(([th0, l0], i) => {
    const th = th0 + (q() - 0.5) * 0.14;
    const len = l0 * (0.93 + q() * 0.13);
    const [cs, sn] = [Math.cos(th), Math.sin(th)];
    const bow = (q() - 0.5) * 0.16; // 分かれた はは 1つずつ すこし まがる
    const on = (r, w) => { const y = w * len + bow * r * r * len; return [cs * r * len - sn * y, sn * r * len + cs * y]; };
    const half = (sg) => {
      const [a, b] = [0.62 + (q() - 0.5) * 0.08, 0.83 + (q() - 0.5) * 0.05];
      const [wa, wb] = [0.3 * (0.86 + q() * 0.28), 0.185 * (0.8 + q() * 0.36)];
      subs.push([on(a - 0.24, 0), on(a - 0.1, sg * wa * 0.5), on(a - 0.01, sg * wa * 0.92)], [on(b - 0.18, 0), on(b - 0.07, sg * wb * 0.5), on(b - 0.01, sg * wb * 0.9)]);
      return [on(0.36, sg * 0.105), on(0.47, sg * 0.15), [...on(a, sg * wa), 1], [...on(a - 0.015, sg * 0.125), 1], on(a + 0.08, sg * 0.12), [...on(b, sg * wb), 1], [...on(b - 0.01, sg * 0.075), 1]];
    };
    const [lo, hi] = [half(-1), half(1)];
    pts.push(...lo, [...on(1, 0), 1], ...hi.slice().reverse());
    const next = PAPA_LOBES[i + 1];
    pts.push([...pol((th0 + (next ? next[0] : PI * 2 - 2.55)) / 2, next ? 0.25 + q() * 0.05 : 0.05), 1]);
    mains.push([on(0.03, 0), on(0.35, 0), on(0.7, 0), on(0.97, 0)]);
    folds.push([[0, 0, 1], on(0.36, 0), on(0.7, 0), [...on(0.98, 0), 1], ...hi.slice().reverse().map((p) => mixPt(p, on(0.6, 0), 0.05))]);
  });
  const out = T(pts);
  const [a, b] = T([[-0.2, -0.8], [0.5, 0.8]]);
  const flip = (b[0] - a[0]) * 0.5 + (b[1] - a[1]) * 0.8 < 0;
  shape(ctx, out, lgrad(ctx, ...(flip ? [...b, ...a] : [...a, ...b]), tone), o.edge ?? '#274f24', 0.42);
  // 分かれた は 1つずつ、まんなかの 脈で おれて かたがわが くらい
  multi(ctx, folds.map(T), `rgba(${o.dark ?? '14,46,18'},0.17)`);
  const vein = o.vein ?? '226,240,180';
  curves(ctx, subs.map(T), `rgba(${vein},0.55)`, 0.3);
  multi(ctx, mains.map((l) => taper(T(l), 0.85, 0.2)), `rgba(${vein},0.75)`);
}
const PAPA_GREEN = [['#86b457', '#558c41', '#356a31'], ['#74a64d', '#477f3a', '#2d5d2c'], ['#9cc463', '#68994a', '#43773a'], ['#5f9444', '#3f7336', '#2a552a']];

// 実の 太さ（えの がわが ほそく、下が ふくらむ なし形。先は ちょこんと とがる）
const PAPA_PROF = [0.2, 0.36, 0.55, 0.72, 0.86, 0.96, 1, 1, 0.97, 0.93, 0.88];
const PAPA_SKIN = { // くらい → あかるい
  young: [[42, 78, 30], [76, 118, 46], [118, 158, 70], [166, 196, 112]],
  green: [[58, 88, 30], [100, 134, 44], [146, 174, 66], [194, 210, 112]],
  turn: [[122, 98, 16], [186, 158, 30], [226, 204, 64], [246, 234, 132]],
  ripe: [[168, 84, 10], [226, 136, 20], [248, 178, 46], [255, 220, 120]],
};
function papayaFruit(ctx, x, y, ang, L, W, kind, seed, bow = 0.04, { big = false, round = [0.02, 0.3] } = {}) {
  const q = seeded(seed);
  const p1 = q() * 6;
  const S = solid(place([[0, 0], [L * 0.33, -bow * L * 0.6], [L * 0.66, -bow * L * 0.5], [L, bow * L * 0.6]], x, y, ang), W, PAPA_PROF, (u, lon) => 1 + (0.012 * Math.sin(lon * 5 + p1) + (big ? 0.05 * Math.sin(lon) : 0)) * Math.sin(PI * u), round); // 大きい 絵は かたほうを ふくらませる（左右 おなじだと 花びんに 見えた）
  const [neck, body] = { young: ['young', 'young'], green: ['young', 'green'], turn: ['green', 'turn'], ripe: ['turn', 'ripe'] }[kind];
  // 色は 先から 上へ むかって じゅくす。さかいめを つくらず、ゆっくり まぜる
  paintRound(ctx, S, (u, k) => {
    const t = 0.1 + 0.78 * k;
    return mix3(ramp(PAPA_SKIN[neck], t), ramp(PAPA_SKIN[body], t), clamp((u - 0.1) / 0.5));
  }, { young: '#2f4d1e', green: '#4a5c1e', turn: '#7a5f14', ripe: '#94560e' }[kind], { edgeW: 0.42, layers: big ? 34 : 8, stops: kind === 'young' ? 1 : 4 });
  const g = litPt(S, 0.55, 0.34);
  glow(ctx, g[0], g[1], W * 0.28, W * 0.4, '255,253,232', 0.34); // すべすべの 皮の やわらかい 光
  // 先の 花の おちた あと（小さな こげ茶の ぽっち）と、皮の かすれた しみ。何も ないと、ひもで つるした 風船に 見えた
  const [e, e2] = [S.at(big ? 0.985 : 0.955, 0.04), S.at(0.8, 0.04)];
  const a = Math.atan2(e[1] - e2[1], e[0] - e2[0]);
  const r = W * (big ? 0.035 : 0.042);
  if (big) { // 大きい 絵は 皮に できた ひらたい かさぶた（ふちどりの ある 小さな 形を おくと、さした くいに 見えた）
    const [t0, k] = [a + PI / 2, W * 0.05];
    within(ctx, S.out, () => glow(ctx, e[0], e[1], k * 2.8, k * 1.6, '122,74,12', 0.55));
    shape(ctx, ell(e[0], e[1], k * 1.15, k * 0.42, 14, t0).map(([px, py], i) => [px + Math.sin(i * 2.3) * k * 0.07, py + Math.cos(i * 1.7) * k * 0.06]), 'rgba(116,78,30,0.8)'); // まわりに しわの 線を 出すと、まつげの ある 目に 見えた
    shape(ctx, ell(e[0] + k * 0.2, e[1] + k * 0.04, k * 0.62, k * 0.2, 10, t0), 'rgba(78,50,18,0.5)');
  } else shape(ctx, ell(e[0], e[1], r * 1.7, r * 1.5, 10), 'rgba(92,66,14,0.22)');
  if (!big) shape(ctx, place([[-0.9, -0.9], [0.1, -1.05], [1.15, -0.3, 1], [0.9, 0.5], [0, 1.05], [-0.9, 0.7]], e[0], e[1], a, r), '#755426', 'rgba(56,38,14,0.6)', 0.2);
  if (!big) {
    const scuff = Array.from({ length: 5 }, () => { const [u, v] = [0.3 + q() * 0.45, -0.7 + q() * 1.5]; const l = 0.05 + q() * 0.08; return [S.at(u, v), S.at(u + l / 2, v + 0.02), S.at(u + l, v - 0.01)].map((p) => [p[0], p[1]]); });
    lines(ctx, scuff, 'rgba(96,74,24,0.2)', 0.4, 'butt'); // まるい はしの 線だと 実 10こで 5ミリびょう ほど おそく なる
    dotsOf(ctx, Array.from({ length: 12 }, () => { const p = S.at(0.2 + q() * 0.7, -0.85 + q() * 1.7); return [p[0], p[1], 0.14 + q() * 0.16]; }), 'rgba(84,66,22,0.35)');
  }
  if (big) {
    const [spot, speck] = [[], []];
    for (let i = 0; i < 46; i++) { const p = S.at(0.12 + q() * 0.8, -0.92 + q() * 1.84); (i % 6 ? speck : spot).push([p[0], p[1], 0.16 + q() * 0.22]); }
    dotsOf(ctx, speck, 'rgba(255,244,196,0.6)');
    dotsOf(ctx, spot, 'rgba(146,92,20,0.45)');
  }
  return S;
}

const PAPA_GROUND = 92; // じめんの 高さ。みきが みじかいと、実ばかりの ずんぐりした 木（パイナップル）に 見えた
const papaya = {
  group: 'papaya', level: 2, similar: ['coconutPalm', 'cacao', 'figTree'],
  box: [-83, -79, 83, 95.5],
  draw(ctx) {
    soilShadow(ctx, -24, 24, PAPA_GROUND, 2.4);
    // は: [みきから 出る 所, えの 先, はの むき, 長さ, よこの つぶれ, かたむき, 色]。えは まっすぐ ながく、かさの ほねの ように ひろがる
    const PET = { fill: ['#d6e2a4', '#a9c274', '#7d9a4e'], edge: '#5a7436', light: 'rgba(250,252,214,0.35)' };
    const lf = ([x0, y0], [x1, y1], ang, R, wide, skew, tone, seed, sag = 1.2, o = {}) => {
      leafStalk(ctx, [x0, y0], [x1, y1], 1.75, -sag, PET);
      papayaLeaf(ctx, [x1, y1], ang, R, wide, skew, PAPA_GREEN[tone], seed, o);
    };
    // むこうの は（さきに）
    papayaLeaf(ctx, [-15, -61], -2.0, 21, 0.8, 0.2, PAPA_GREEN[3], 1);
    papayaLeaf(ctx, [17, -60], -1.0, 21, 0.78, -0.2, PAPA_GREEN[3], 2);
    lf([-2, -26], [-43, -53], -2.75, 27, 0.72, 0.3, 1, 3);
    lf([2, -26], [44, -52], -0.36, 28, 0.7, -0.3, 1, 4);
    lf([-3, -23], [-54, -25], 2.82, 28, 0.62, -0.3, 0, 5, 2.6);
    lf([3, -23], [55, -23], 0.3, 27, 0.64, 0.3, 0, 6, 2.6);
    lf([-3, -20], [-47, -3], 2.3, 24, 0.6, -0.25, 2, 7, 3.4, { droop: 0.1 });
    lf([3, -20], [49, 0], 0.8, 23.5, 0.62, 0.2, 2, 8, 3.4, { droop: 0.1 });
    // 実の えは、みきより 先に 描いて つけねを みきの 中へ かくす（上に のせると、先の まるい 棒が ういて 見えた）
    const FSTALK = { n: 7, fill: ['#c6d58e', '#94ad5c', '#6c8442'], edge: '#4d6230', edgeW: 0.32 };
    const FRUITS = [
      [-8, 1, 1.98, 27, 16.5, 'turn', 1, -0.05], [8.4, 0, 1.12, 27.4, 16.6, 'ripe', 2, 0.05],
      [0.4, 3, 1.52, 27, 16.4, 'ripe', 3, 0.02],
      [-9, -9, 2.42, 24, 14.6, 'green', 4, -0.05], [9, -10, 0.7, 24.6, 14.6, 'turn', 5, 0.05],
      [-4.4, -6, 1.8, 23, 14, 'turn', 6, -0.03], [4.6, -7, 1.3, 23, 14, 'green', 7, 0.03],
      [-7.6, -19, 2.5, 17, 10.6, 'young', 8, -0.04], [7.6, -19.6, 0.62, 17, 10.4, 'green', 9, 0.04],
      [0, -17, 1.6, 17, 10.6, 'young', 10, 0],
    ];
    const hold = ([x, y, ang]) => vine(ctx, [[x * 0.1, y - 3.6], [x * 0.6, y - 2.2], [x + Math.cos(ang) * 1.4, y + Math.sin(ang) * 1.4]], [2.4, 2.1, 2.6], FSTALK);
    FRUITS.filter(([x]) => Math.abs(x) > 6).forEach(hold);
    papayaTrunk(ctx);
    // てっぺん: おりたたまれた わかい はが かさなって 立ち上がる（みきの 先だけを 見せると、ナイフの はの ように 見えた）
    const bud = (spine, w, seed, tone) => blade(ctx, spine, w, { pos: 0.34, fat: 0.55, slim: 1.15, veins: 4, ang: 0.8, rib: 0.14, wave: 0.07, tone: PAPA_GREEN[tone], edge: '#3a6430', edgeW: 0.38, vein: 'rgba(232,244,190,0.75)', veinW: 0.3, midW: 0.9, up: seed % 2 ? 0.7 : 1, seed });
    bud([[-2.2, -20], [-5.4, -30], [-10.6, -39]], 5.6, 1, 0);
    bud([[2.2, -20], [5.6, -30], [11, -38]], 5.4, 2, 1);
    bud([[-1, -19], [-2, -33], [-5, -47]], 6, 3, 2);
    bud([[1.4, -19], [2.4, -32], [6, -45]], 5.8, 4, 0);
    FRUITS.filter(([x, y]) => Math.abs(x) <= 6 && y > -10).forEach(hold); // 正面の 実の えは みきの 手前。つけねは 上の 実で かくれる（いちばん 上の 実は はの えの つけねが かくす）
    // 手前の はの えは みきの 前を とおる。つけねは あとから 描く 実の うしろに かくれる
    leafStalk(ctx, [-3.4, -14], [-15, -61], 2.2, 1, PET);
    leafStalk(ctx, [3.4, -14], [17, -60], 2.2, 1, PET);
    lf([-2.8, -13], [-26, -38], -3.0, 21, 0.62, -0.25, 0, 9, 0.6);
    lf([2.8, -13], [27, -36], -0.1, 20, 0.64, 0.25, 2, 10, 0.6);
    lf([0, -13], [3, -45], -1.3, 17, 0.8, 0.1, 2, 11, 0);
    // 実: 下の だんから じゅんに。上の 実の 先が 下の 実の くびに かさなる
    for (const [x, y, ang, L, W, kind, s, b] of FRUITS) papayaFruit(ctx, x, y, ang, L, W, kind, s, b);
  },
};

// みき: まっすぐ 1本。はの おちた あとは 1つずつ とじた よこ長の 半月（上は ゆるい 山、下が まるい。中が うすく、下の ふちだけ くらい）。
// 上の まんなかを へこませると ハートや キノコに 見えた。
// すきまなく たがいちがいに ならべると うろこ・へびの 皮に 見えたので、あいだに 皮を のこし、大きさ・かたむき・こさを かえる。下（古い）ほど つぶれて よこの すじに なる
function papayaTrunk(ctx) {
  const q = seeded(12);
  const [y0, y1] = [PAPA_GROUND - 0.4, -31];
  const half = (y) => 5 * Math.sqrt(1 - clamp((-18 - y) / 13.2) ** 2.2) + 1.9 * clamp((y + 36) / 128) + 3.4 * clamp((y - PAPA_GROUND + 10.6) / 10.4) ** 2;
  const at = (y, v) => [Math.sin((v * PI) / 2) * half(y) + 0.5 * Math.sin(y * 0.07), y];
  const us = Array.from({ length: 27 }, (_, i) => lerp(y0, y1, (i / 26) ** 0.8));
  const out = [...us.map((y) => at(y, -1)), ...us.slice().reverse().map((y) => at(y, 1))].map((p, i) => (i === 0 || i === 53 ? [...p, 1] : p));
  shape(ctx, out, lgrad(ctx, -8, 20, 8, 22, ['#c3bb9c', '#cfc8ac', '#b0a78c', '#8b8168', '#685e4a']), '#4a4232', 0.45);
  within(ctx, out, () => {
    // 上の ほうは まだ みどり
    ctx.fillStyle = vgrad(ctx, -38, 40, ['rgba(160,190,98,0.96)', 'rgba(140,170,84,0.75)', 'rgba(120,150,70,0.2)', 'rgba(120,150,70,0)']);
    ctx.fillRect(-12, -38, 24, 78);
    // 皮の たての こまかい すじ
    lines(ctx, Array.from({ length: 80 }, () => { const [y, v] = [20 + q() * 70, -0.95 + q() * 1.9]; return [at(y, v), at(y + 1.5 + q() * 3.5, v + (q() - 0.5) * 0.05)]; }), 'rgba(84,72,52,0.3)', 0.3);
    lines(ctx, Array.from({ length: 40 }, () => { const [y, v] = [20 + q() * 70, -0.9 + q() * 1.4]; return [at(y, v), at(y + 1.5 + q() * 3, v)]; }), 'rgba(244,238,214,0.35)', 0.35);
    const [rim, face, low, vein] = [[], [], [], []];
    let k = 0;
    for (let y = PAPA_GROUND - 6.6; y > 20; y -= 6.6 + q() * 1.9) {
      k++;
      const old = clamp((y - 22) / 62);
      const v0 = [-0.5, 0.34, -0.12, 0.62, -0.72][k % 5] + (q() - 0.5) * 0.16;
      for (const v1 of [v0, v0 + (v0 > 0 ? -0.92 : 0.94) + (q() - 0.5) * 0.14]) {
        const h = lerp(2.3, 1.15, old) * (0.84 + q() * 0.34);
        const w = lerp(0.38, 0.5, old) * (0.84 + q() * 0.34);
        const yy = y + (v1 === v0 ? 0 : 3.1) + (q() - 0.5) * 1.8 + (k === 7 && v1 === v0 ? 1.9 : k === 8 && v1 !== v0 ? -0.8 : 0); // 実の すぐ 下の 2つが くっついて、かさねて はった 札に 見えたので はなす
        const [t, low1] = [(q() - 0.5) * 0.7, (q() - 0.5) * 0.3]; // かたむきと、いちばん 下の よりかた（1つずつ かえる）
        const g = (a, b, m = 1) => at(yy + (b * h + a * t) * m, v1 + a * w * m);
        const moon = (m) => [[...g(-1.04, -0.5, m), 1], g(-0.5, -0.82, m), g(0, -0.92, m), g(0.5, -0.8, m), [...g(1.04, -0.46, m), 1], g(0.74, 0.32, m), g(0.3 + low1, 0.86, m), g(-0.3 + low1, 0.88, m), g(-0.76, 0.3, m)];
        rim.push(moon(1.14));
        face.push(moon(0.88));
        low.push([g(-1.04, -0.3), g(-0.72, 0.44), g(low1, 1.04), g(0.72, 0.44), g(1.04, -0.28)]);
        // 中の 小さな 点（はの すじの あと）。2〜3つだと 目と 口に 見えるので、5つを ふちに そわせて うすく
        for (const [a, b] of [[-0.62, -0.16], [-0.32, 0.22], [0.02, 0.36], [0.36, 0.2], [0.64, -0.14]]) { const p = g(a, b); vein.push([p[0], p[1], 0.17]); }
      }
    }
    multi(ctx, rim, 'rgba(78,66,46,0.62)');
    multi(ctx, face, '#bdb394'); // 白っぽいと、あとから はった 札に 見えた
    curves(ctx, low, 'rgba(58,46,30,0.8)', 0.5);
    dotsOf(ctx, vein, 'rgba(110,94,66,0.45)');
    // まるみの かげ（あとの 上にも かかる）
    ctx.fillStyle = lgrad(ctx, -8, 20, 8.4, 21, ['rgba(60,48,30,0.16)', 'rgba(60,48,30,0)', 'rgba(60,48,30,0)', 'rgba(60,48,30,0.2)', 'rgba(50,40,26,0.5)']);
    ctx.fillRect(-14, -40, 28, 136);
  });
  // じめんの きわの みじかい ね
  const root = Array.from({ length: 26 }, () => { const v = q() * 2 - 1; const x = v * 9.6; return [[x, PAPA_GROUND - 2 + q()], [x + v * 1.4, PAPA_GROUND - 0.2 + (1 - v * v) * 0.8], [x + v * 3.4, PAPA_GROUND + 0.4 + (1 - v * v) * 1.2]]; });
  lines(ctx, root, '#7d7258', 0.6);
}

// 2まいめ: まるごとの 実と、たてに 切った 実。よこに ねかせて 切ると 舟や 口に 見えたので、えを 上に して たてる。
// 切り口は そとから うすい 皮 → 赤みの ある オレンジの 身 → まんなかの ながい うつろ。たねは かべに ならんで つき、ぬれて 光る 黒い つぶ
function papayaCut(ctx, x, y, L, W) {
  const q = seeded(77);
  const axis = place([[0, 0], [L * 0.33, 0.8], [L * 0.66, 0.4], [L, -1]], x, y, PI / 2 - 0.05);
  const S = solid(axis, W, PAPA_PROF, (u, lon) => 1 + 0.012 * Math.sin(u * 7 + lon * 3), [0.02, 0.32]);
  const C = S.at(0.56, 0);
  const inset = (k, dy = 0) => S.out.map(([a, b]) => { const l = Math.hypot(a - C[0], b - C[1]) || 1; return [a + ((C[0] - a) / l) * k, b + ((C[1] - b) / l) * k + dy]; });
  // 皮: 右下に 切り口の むこうの まるみが すこし 見える
  shape(ctx, S.out.map(([a, b]) => [a + 1.8 * clamp((b - y - L * 0.1) / 14), b + 1.5 * clamp((b - y - L * 0.2) / 20)]), lgrad(ctx, x, y, x + 8, y + L, ['#b5b048', '#dea52c', '#d9851e', '#b8640f']), '#8a500e', 0.5);
  shape(ctx, S.out, vgrad(ctx, y, y + L, ['#c6c45c', '#f2c546', '#f5ab30', '#ee9826']), 'rgba(140,84,14,0.75)', 0.35);
  // 身: 皮の きわは うすい 黄、うちへ いくほど こい サーモンオレンジ
  const flesh = inset(1.1, -0.2);
  shape(ctx, flesh, rgrad(ctx, C[0], C[1], L * 0.6, ['#ee6a2c', '#f27a35', '#f68c42', '#f99e52', '#fbb365', '#fdcb84']));
  const cave = solid([S.at(0.2, 0).slice(0, 2), S.at(0.5, 0.03).slice(0, 2), S.at(0.9, 0).slice(0, 2)], W * 0.56, [0.16, 0.4, 0.62, 0.82, 0.95, 1, 0.96, 0.82, 0.55], (u, lon) => 1 + 0.05 * Math.sin(u * 19 + lon * 2) + 0.03 * Math.sin(u * 37), [0.03, 0.2]);
  within(ctx, flesh, () => {
    // 身の すじ（皮から うつろへ むかう ごく うすい せんい）と、みずみずしい むら
    const fib = [];
    for (let i = 0; i < 190; i++) {
      const u = 0.06 + q() * 0.9;
      const v = q() < 0.5 ? -1 : 1;
      const [a, b] = [S.at(u, v), cave.at(clamp((u - 0.18) / 0.74), v)];
      const k = q() * 0.6;
      fib.push([mixPt(a, b, k), mixPt(a, b, k + 0.16 + q() * 0.2)]);
    }
    lines(ctx, fib.filter((_, i) => i % 2), 'rgba(255,224,170,0.2)', 0.4, 'butt');
    lines(ctx, fib.filter((_, i) => i % 2 === 0), 'rgba(206,74,26,0.1)', 0.4, 'butt');
    glow(ctx, C[0] - W * 0.33, C[1] - L * 0.05, W * 0.12, L * 0.24, '255,246,220', 0.4);
    // うつろの ふちの やわらかい かべ
    const lip = (k) => cave.out.map(([a, b]) => { const m = cave.at(0.5, 0); const l = Math.hypot(a - m[0], b - m[1]) || 1; return [a + ((a - m[0]) / l) * k, b + ((b - m[1]) / l) * k]; });
    for (const [k, c] of [[2.6, 'rgba(226,84,34,0.25)'], [1.6, 'rgba(252,196,130,0.5)'], [0.7, 'rgba(255,216,158,0.75)']]) shape(ctx, lip(k), c);
    shape(ctx, cave.out, rgrad(ctx, C[0], C[1] + L * 0.04, L * 0.38, ['#a8441a', '#bf5522', '#d9702f', '#ee9a55']), 'rgba(150,60,22,0.6)', 0.4);
  });
  // たね: うつろの かべに たてに 5れつ ならんで つく（切り口からは 左・おく・右の 3れつが 見える）。れつの あいだには かべの 身が のぞく。
  // うつろ いちめんに 同じ 黒い 玉を つめると、キャビアや ビーズに 見えた。1つずつ 大きさ・こさを かえ、すきとおった まくの はい色の ふちを つける
  const row = (v, a, w) => Array.from({ length: 15 }, (_, i) => { const u = 0.06 + i * 0.063; return cave.at(u, v + a * Math.sin(i * 0.9 + v * 5) + w); });
  const wall = [-0.33, 0.39];
  for (const v of wall) {
    const band = (w) => [...row(v, 0.05, -w), ...row(v, 0.05, w).reverse()].map((p) => [p[0], p[1]]);
    shape(ctx, band(0.13), 'rgba(238,146,84,0.5)');
    shape(ctx, band(0.05), 'rgba(255,196,136,0.6)');
  }
  const seeds = [];
  for (let i = 0; i < 4200 && seeds.length < 176; i++) {
    const c = [-0.76, 0.03, 0.8][i % 3];
    const u = 0.05 + q() * 0.92;
    const v = c + (q() - 0.5) * (i % 3 === 1 ? 0.56 : 0.72);
    if (Math.abs(v) > 1) continue;
    const [px, py] = cave.at(u, v * 0.95);
    const r = 1.25 + q() * 0.72;
    if (seeds.some((s) => Math.hypot(s[0] - px, s[1] - py) < (s[2] + r) * 0.72)) continue;
    seeds.push([px, py, r, q() * PI, Math.abs(v), q()]);
  }
  seeds.sort((a, b) => a[4] - b[4]); // まんなか（おく）を 先に
  // たねを かべに つなぐ しろっぽい いと
  lines(ctx, seeds.filter((_, i) => i % 2).map(([a, b, r, t]) => { const h = t * 2; return [[a, b], [a + Math.cos(h) * r * 1.9, b + Math.sin(h) * r * 1.6]]; }), 'rgba(255,226,186,0.75)', 0.45);
  const oval = (list, dx, dy, kx, ky) => list.map(([a, b, r, t]) => ell(a + dx * r, b + dy * r, r * kx, r * ky, 10, t));
  const dark = seeds.filter((s) => s[5] < 0.72);
  const pale = seeds.filter((s) => s[5] >= 0.72);
  multi(ctx, oval(seeds, 0.22, 0.3, 1.2, 0.98), 'rgba(112,34,8,0.5)');
  multi(ctx, oval(seeds, 0, 0, 1.2, 0.95), '#7c756c', 'rgba(52,42,34,0.8)', 0.28); // すきとおった まく
  multi(ctx, oval(dark, 0.02, 0.03, 1.0, 0.77), '#211d1a');
  multi(ctx, oval(pale, 0.02, 0.03, 1.0, 0.77), '#3f3a34');
  multi(ctx, oval(seeds, -0.18, -0.2, 0.6, 0.4), 'rgba(124,118,108,0.5)');
  multi(ctx, oval(seeds.filter((s) => s[5] > 0.45), -0.34, -0.4, 0.24, 0.12), 'rgba(246,246,240,0.62)');
  return S;
}
// えの つけねの のこり: かれた みじかい くき。ふちが そろわず、中は うろに しない（輪に すると 花びんの 口に 見えた）
function papayaStub(ctx, x, y, w) {
  glow(ctx, x + 0.3, y + 0.6, w * 1.5, w * 0.7, '66,62,20', 0.6);
  const out = [[x - w * 0.8, y + w * 0.16], [x - w * 0.6, y - w * 0.3], [x - w * 0.52, y - w * 0.66], [x - w * 0.3, y - w * 0.8], [x - w * 0.02, y - w * 0.74], [x + w * 0.22, y - w * 1.02], [x + w * 0.5, y - w * 0.98], [x + w * 0.62, y - w * 0.6], [x + w * 0.64, y - w * 0.28], [x + w * 0.86, y + w * 0.14], [x + w * 0.3, y + w * 0.36], [x - w * 0.3, y + w * 0.36]];
  shape(ctx, out, lgrad(ctx, x - w, y, x + w, y, ['#b7ad68', '#8f8748', '#5c5428']), '#4a4420', 0.4);
  shape(ctx, [[x - w * 0.46, y - w * 0.64], [x - w * 0.28, y - w * 0.74], [x, y - w * 0.68], [x + w * 0.24, y - w * 0.94], [x + w * 0.48, y - w * 0.9], [x + w * 0.5, y - w * 0.66], [x + w * 0.1, y - w * 0.5], [x - w * 0.3, y - w * 0.5]], '#6f5a34');
  lines(ctx, [[-0.4, -0.45], [-0.14, -0.42], [0.16, -0.5], [0.4, -0.42]].map(([a, b], i) => [[x + w * a, y + w * b], [x + w * a * 1.15, y + w * (0.08 + (i % 2) * 0.12)]]), 'rgba(60,54,22,0.65)', 0.4);
}
function papayaInside(ctx) {
  underShadow(ctx, -31, 41.4, 24, 3);
  underShadow(ctx, 33, 41.6, 25, 3);
  const S = papayaFruit(ctx, -27, -41, PI / 2 + 0.06, 83, 47, 'ripe', 5, 0.03, { big: true, round: [0.035, 0.32] });
  const t = S.at(0.004, 0);
  papayaStub(ctx, t[0], t[1] + 1, 3.6);
  papayaCut(ctx, 31, -41, 83, 49);
}

// ---------- マンゴー ----------
// モモ・リンゴと 分ける ところ: はばより ずっと ながい（1.5ばい）、まがって 先が かたほうに よる、みぞも 上の くぼみも ない、
// えだから はなれて、はだかの ながい え（花の ふさの じくの のこり）の 先に 1つずつ さがる。
// 色は 上の かた（日の あたる ほう）の 赤から、下の 黄色へ。さかいめの 線を つくらず、だいだいを とおって ゆっくり かわる
const MANGO_SKIN = [ // 赤 → だいだい → こがね（それぞれ くらい → あかるい）
  [[126, 16, 26], [176, 30, 36], [210, 58, 48], [236, 118, 92]],
  [[178, 62, 18], [222, 104, 30], [242, 146, 52], [253, 194, 110]],
  [[218, 134, 22], [240, 172, 40], [250, 204, 74], [255, 230, 138]],
];
const MANGO_PROF = [0.78, 0.86, 0.92, 0.97, 1, 1, 0.975, 0.93, 0.885, 0.85];
// (x, y) = えの つく所、ang = 先の むき、bow = まがり（＋で 先が よる むきが かわる）、sun = 赤い ところの ひろさ
function mangoFruit(ctx, x, y, ang, L, W, bow, sun, seed, big = false, lean = 1) {
  const q = seeded(seed);
  const S = solid(place(Array.from({ length: 9 }, (_, i) => [(L * i) / 8, -bow * L * (Math.sin((i / 8) * PI * 0.94) - (i / 8) ** 3 * 0.5)]), x, y, ang), W, MANGO_PROF,
    (u, lon) => 1 + 0.008 * Math.sin(u * 8 + lon * 3), [0.2, 0.3]);
  // 下の 3ぶんの1は こがね色の 面に する（だいだいで とめると、ならべた とき 赤い 実に しか 見えなかった）
  paintRound(ctx, S, (u, k) => {
    const t = 0.1 + 0.76 * k;
    const m = clamp((u - sun) / 0.5) * 2;
    return m < 1 ? mix3(ramp(MANGO_SKIN[0], t), ramp(MANGO_SKIN[1], t), m) : mix3(ramp(MANGO_SKIN[1], t), ramp(MANGO_SKIN[2], t), m - 1);
  }, '#8a3a16', { edgeW: 0.42, layers: big ? 34 : 24, stops: 10, lean: 0.16 * lean });
  within(ctx, S.out, () => {
    // 皮の ごく 小さな うすい 点（えの ほうに 多い）
    const [a, b] = [[], []];
    for (let i = 0; i < (big ? 150 : 90); i++) {
      const p = S.at(0.04 + q() ** 1.2 * 0.88, -0.94 + q() * 1.88);
      (i % 4 ? a : b).push([p[0], p[1], W * (0.0045 + q() * 0.0045)]);
    }
    dotsOf(ctx, a, big ? 'rgba(255,214,160,0.42)' : 'rgba(255,226,170,0.6)');
    dotsOf(ctx, b, 'rgba(120,44,16,0.3)');
    // すべすべの つや（ひろく うすい 光と、その 中の すこし つよい 光）
    const g = litPt(S, 0.34, 0.42);
    glow(ctx, g[0], g[1], W * 0.3, W * 0.4, '255,240,226', 0.44);
    glow(ctx, g[0] - W * 0.03, g[1] - W * 0.05, W * 0.12, W * 0.17, '255,252,246', 0.42);
  });
  // えの つけね: 実の 手前の 面に つく。まわりに 小さな やわらかい かげだけ（リンゴの ような くぼみは ない）
  const j = S.at(0.05, 0);
  glow(ctx, j[0] + W * 0.02, j[1] + W * 0.02, W * 0.13, W * 0.075, '96,16,18', 0.62);
  return S;
}

// ながい はだかの え。花が おちた あとの みじかい えだが ところどころに のこる
// えの 先は、実の 面に つく ところで すこし ひろがって まるく おわる（かくばった はしの ままだと、上に おいた 棒に 見えた）
function mangoStem(ctx, pts, w, seed, { twigs = [5, 9, 12, 16], top = 1.25 } = {}) {
  const q = seeded(seed);
  const c = resample(pts, 21);
  const TONE = { fill: ['#c3b878', '#97904e', '#6d6434'], edge: '#4c4322', light: 'rgba(250,240,190,0.3)', shade: 'rgba(60,34,14,0.22)' };
  twigs.forEach((i, k) => {
    const sg = k % 2 ? 1 : -1;
    const l = 3 + q() * 3.4;
    const [a, b] = [c[i], c[i + 1]];
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]) - sg * (0.75 + q() * 0.4);
    vine(ctx, [a, [a[0] + Math.cos(t) * l * 0.5, a[1] + Math.sin(t) * l * 0.5], [a[0] + Math.cos(t + sg * 0.2) * l, a[1] + Math.sin(t + sg * 0.2) * l]], [w * 0.62, w * 0.42, w * 0.34], { n: 7, edgeW: 0.32, ...TONE });
  });
  const S = vine(ctx, pts, [w * top, w, w * 0.92, w * 0.95, w * 1.45], { n: 40, edgeW: 0.4, ...TONE });
  const [e, b] = [c[20], c[18]];
  const t = Math.atan2(e[1] - b[1], e[0] - b[0]);
  const foot = (x, y) => [e[0] + Math.cos(t) * x * w - Math.sin(t) * y * w, e[1] + Math.sin(t) * x * w + Math.cos(t) * y * w];
  const rim = [[-0.2, -0.76], [0.14, -0.86], [0.42, -0.6], [0.56, 0], [0.42, 0.6], [0.14, 0.86], [-0.2, 0.76]].map(([x, y]) => foot(x, y));
  const [p0, p1] = [foot(0, 0.86), foot(0, -0.86)];
  shape(ctx, rim, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], ['#b5ab6a', '#968d4e', '#655c30']));
  curves(ctx, [rim], '#4c4322', 0.4);
  return S;
}

const MANGO_LEAF = { pos: 0.44, fat: 0.86, slim: 0.92, veins: 13, ang: 0.62, rib: 0.13, shine: 0.3, wave: 0.045, edge: '#173a20', vein: 'rgba(214,230,150,0.62)', veinW: 0.32, midW: 1.25 };
const MANGO_TONE = [['#6fa250', '#357038', '#1d4a2a'], ['#5b9046', '#2c6233', '#183f25'], ['#8db75c', '#4c8640', '#2b5c31']];
const mango = {
  group: 'sumac', level: 1, similar: ['peachTree', 'appleTree'],
  box: [-82, -90, 84, 75],
  draw(ctx) {
    const N = [0, -54];
    const lf = (base, spine, w, tone, seed, o = {}) => {
      leafStalk(ctx, base, spine[0], 1.9, 0, { into: spine[1], fill: ['#b9c678', '#849a4c', '#5b7036'], edge: '#3c4d22' });
      blade(ctx, spine, w, { ...MANGO_LEAF, tone: MANGO_TONE[tone], seed, ...o });
    };
    // えだの 先に わに なって つく、実より ながい は（おくから）
    lf([-2, -60], [[-6, -66], [-24, -76], [-44, -76], [-62, -64]], 14, 1, 1, { down: 0.82 });
    lf([1, -59], [[4, -66], [14, -78], [30, -85], [50, -83]], 13.5, 1, 2, { up: 0.84 });
    lf([-1, -56], [[-8, -59], [-32, -62], [-58, -50], [-77, -24]], 16.5, 0, 3);
    lf([2, -56], [[9, -60], [34, -69], [60, -62], [80, -40]], 16.5, 0, 4);
    lf([-1, -53], [[-7, -51], [-28, -44], [-47, -22], [-53, 7]], 15, 2, 5, { up: 0.86 });
    lf([2, -53], [[9, -53], [32, -48], [54, -30], [66, -3]], 16, 2, 6, { down: 0.8 });
    // えの つけねは えだの 中から 出し、先は 実の かたの 手前の 面で おわる（実の むこうへ かくすと、かたが 切れて 見えた）
    // サクランボの ように 2本の えを 同じ 所から ひらくと、サクランボや 2つ ぞろいの まめに 見えた。花の ふさの じくは 1本で、とちゅうから わかれて、ちがう 高さに さがる
    const [A, B] = [[-24, -5], [18, 17]];
    mangoFruit(ctx, B[0], B[1], PI / 2 - 0.16, 54, 35, -0.135, 0.12, 8, false, 0.4);
    
    mangoFruit(ctx, A[0], A[1], PI / 2 + 0.2, 56, 36, 0.14, 0.17, 3);
    mangoStem(ctx, [[2.6, -38], [-6, -33], [-15, -24], [-21, -14], [A[0] - 0.6, A[1] + 2.7]], 1.9, 4);
    mangoStem(ctx, [[0, -56], [2.4, -40], [6.4, -22], [13, -4], [B[0], B[1] + 2.6]], 2.4, 5, { top: 1.5 });
    const G = bough(ctx, [[-13, -88], [-7, -76], [-2.4, -65], [N[0], N[1] - 1], [0.5, -50.6]], [6, 5.2, 4.9, 4.4, 1.6], { fill: ['#b3a47c', '#857652', '#5c5036'], edge: '#372e1c', marks: 'rgba(236,226,196,0.55)', wood: ['#dccda4', '#a48c60'], seed: 9, n: 30 });
    curves(ctx, [8, 14, 19, 23].map((i) => [G.up[i], mixPt(G.c[i], G.c[i + 2], 0.7), G.down[i]]), 'rgba(52,42,24,0.6)', 0.45); // はの おちた あとの ふし
  },
};


// 2まいめ: まるごとの 実と、かたがわの 身を さいころに 切って うらがえした ところ。
// うらがえすと 皮が 下で 山の 形に もちあがり、上の さいころは 外へ ひらいて あいだが あく。
// 皮の 面（山）を 立体で 作り、その 面から まっすぐ 立つ 四角い 柱を おくから じゅんに 描く（平らな 四角を ならべると レゴや トウモロコシに 見える）
function mangoDice(ctx, cx, cy, A, B) {
  const q = seeded(29);
  const el = 0.82; // 見おろす 角度
  const [ce, se] = [Math.cos(el), Math.sin(el)];
  const rise = 12.5;
  const [tc, ts] = [Math.cos(-0.2), Math.sin(-0.2)]; // すこし ななめに おく
  const skinZ = (x, y) => rise * Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2);
  const proj = ([x, y, z]) => { const [u, v] = [x * tc - y * ts, x * ts + y * tc]; return [cx + u, cy + v * se - z * ce]; };
  // 点を だ円の 中に おさめる（ふちの さいころは まるく けずれる）
  const fit = (x, y, k = 0.95) => { const r = Math.hypot(x / A, y / B); return r > k ? [(x * k) / r, (y * k) / r] : [x, y]; };
  const rimPts = Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * TAU; return [Math.cos(t) * A, Math.sin(t) * B, 0]; });
  underShadow(ctx, cx + 1, cy + B * se * 0.86, A * 1.02, 4.4);
  // 皮（下がわの うつわ）: 赤い ふちが ぐるりと 見える
  const bowl = rimPts.map(([x, y]) => { const [px, py] = proj([x, y, 0]); return [px, py + 8.4 * clamp((y / B + 0.5) / 1.5) ** 0.8]; }); // 赤い 皮を ひろく 見せる（ほそいと、パイナップルや チーズを のせた おさらに 見えた）
  shape(ctx, bowl, lgrad(ctx, cx - A, cy, cx + A, cy + 6, ['#b3222c', '#d2432f', '#e67a34', '#f0a63e', '#e08c30']), '#7e2c18', 0.5);
  dotsOf(ctx, Array.from({ length: 46 }, () => { const t = 0.12 + q() * (PI - 0.24); const [px, py] = proj([Math.cos(t) * A * 0.97, Math.sin(t) * B, 0]); return [px, py + 1 + q() * 6.4 * Math.sin(t), 0.18 + q() * 0.16]; }), 'rgba(255,224,170,0.6)');
  shape(ctx, rimPts.map(proj), '#f3a63a', 'rgba(150,64,20,0.6)', 0.4);
  shape(ctx, rimPts.map(([x, y]) => proj([x * 0.97, y * 0.97, 0])), rgrad(ctx, cx, cy - 6, A, ['#e08a1e', '#ea9a28', '#f6b844']));
  // さいころ
  const [nx, ny] = [6, 5];
  const cells = [];
  const X = Array.from({ length: nx + 1 }, (_, i) => -A + (2 * A * i) / nx + (i && i < nx ? (q() - 0.5) * 1.2 : 0));
  const Y = Array.from({ length: ny + 1 }, (_, i) => -B + (2 * B * i) / ny + (i && i < ny ? (q() - 0.5) * 1.1 : 0));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const [mx, my] = [(X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2];
    if (Math.hypot(mx / A, my / B) > 0.97) continue;
    const g = 0.55;
    const base = [[X[i] + g, Y[j] + g], [X[i + 1] - g, Y[j] + g], [X[i + 1] - g, Y[j + 1] - g], [X[i] + g, Y[j + 1] - g]].map(([x, y]) => fit(x, y));
    const r = Math.hypot(mx / A, my / B);
    const h = (14.6 - 4.4 * r * r) * (0.93 + q() * 0.14);
    // 面に まっすぐな むき（山の ふちほど 外へ たおれる）
    let n = [(2 * rise * mx) / (A * A) * 1.02, (2 * rise * my) / (B * B) * 1.1, 1];
    const l = Math.hypot(...n);
    n = n.map((v) => v / l);
    const foot = base.map(([x, y]) => [x, y, skinZ(x, y) * 0.9]);
    const c0 = [mx, my, skinZ(mx, my) * 0.9];
    const top = foot.map((p) => p.map((v, k) => c0[k] + (v - c0[k]) * 1.04 + n[k] * h));
    cells.push({ foot: foot.map(proj), top: top.map(proj), d: (mx * ts + my * tc), n, r });
  }
  cells.sort((a, b) => a.d - b.d);
  // かどを すこし まるく した 多角形（切った くだものの やわらかさ）
  const soft = (P, k = 0.16) => P.flatMap((p, i) => { const [a, b] = [P[(i + P.length - 1) % P.length], P[(i + 1) % P.length]]; return [mixPt(p, a, k), mixPt(p, b, k)]; });
  for (const { foot, top, n } of cells) {
    const all = [0, 1, 2, 3].map((k) => [foot[k], foot[(k + 1) % 4], top[(k + 1) % 4], top[k]]);
    const area = (P) => P.reduce((s, p, i) => { const r = P[(i + 1) % P.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0);
    // 見えて いる 横の 面だけ（むきで あかるさを かえる: 左は あかるく、右と 手前は こい）
    [[0, [201, 104, 14], [228, 140, 26]], [1, [206, 106, 12], [238, 150, 30]], [2, [226, 132, 20], [250, 176, 48]], [3, [240, 160, 38], [254, 198, 78]]].forEach(([k, lo, hi]) => {
      const F = all[k];
      if (area(F) < 0.4) return;
      const [a, b] = [mixPt(F[0], F[1], 0.5), mixPt(F[2], F[3], 0.5)];
      shape(ctx, F.map((p) => [...p, 1]), lgrad(ctx, a[0], a[1], b[0], b[1], [rgb(lo), rgb(mix3(lo, hi, 0.7)), rgb(hi)]), 'rgba(170,84,10,0.5)', 0.35);
    });
    const T = soft(top);
    const lit = clamp(0.5 - n[0] * 0.75 - n[1] * 0.35 + (q() - 0.5) * 0.12);
    const [p0, p1] = [top[0], top[2]];
    shape(ctx, T, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], [rgb(mix3([250, 180, 50], [255, 216, 112], lit)), rgb(mix3([242, 156, 30], [252, 190, 66], lit))]), 'rgba(196,112,16,0.6)', 0.35);
    // ぬれた 光と、くだものの すじ
    const at = (u, v) => mixPt(mixPt(top[0], top[1], u), mixPt(top[3], top[2], u), v);
    lines(ctx, Array.from({ length: 3 }, () => { const [u, v] = [0.15 + q() * 0.6, 0.2 + q() * 0.6]; return [at(u, v), at(u + 0.16 + q() * 0.12, v + 0.04)]; }), 'rgba(226,140,24,0.4)', 0.3);
    const s = [0.16 + q() * 0.14, 0.18 + q() * 0.14];
    shape(ctx, [at(s[0], s[1]), at(s[0] + 0.32, s[1] - 0.02), at(s[0] + 0.3, s[1] + 0.12), at(s[0] + 0.04, s[1] + 0.2)], `rgba(255,255,240,${0.24 + q() * 0.24})`);
  }
}
function mangoCut(ctx) {
  underShadow(ctx, -34, 27.6, 22, 3);
  mangoFruit(ctx, -31, -45, PI / 2 + 0.16, 72, 46, 0.14, 0.17, 3, true);
  mangoStem(ctx, [[-26.6, -56], [-28.6, -50], [-31.2, -41.4]], 2.6, 4, { twigs: [4] });
  mangoDice(ctx, 30, 11, 35, 25);
}

// ---------- アボカド ----------
// 子どもが 知って いるのは 切った すがた なので、えだの 実と いっしょに、大きな 切り口を 手前に はなして おく（かげでも しずくの 形が 1つで 読める）。
// み: えの がわが ほそく、下が ひろい しずく。まんなかに くびれを つけると ヒョウタン・電球に 見えるので、ほそりは 1ぽうに だけ。
// 皮: こい みどりで、ひくい まるい つぶが びっしり（ゴーヤの いぼより ずっと 小さく）。木の 上では みどりの まま（黒く なるのは とった あと）
const AVO_PROF = [0.27, 0.42, 0.54, 0.65, 0.77, 0.88, 0.96, 1, 1, 0.985, 0.96];
const AVO_SKIN = [[18, 40, 18], [36, 68, 28], [62, 100, 40], [104, 142, 62], [150, 182, 92]];
const avoBody = (x, y, ang, L, W, bow = 0.03) => solid(place([[0, 0], [L * 0.33, -bow * L], [L * 0.66, -bow * L * 0.7], [L, bow * L * 0.6]], x, y, ang), W, AVO_PROF, (u, lon) => 1 + 0.008 * Math.sin(u * 9 + lon * 3), [0.075, 0.34]); // えの がわの かたも まるく とじる（みじかく とじると、上を 切りおとした ように 見えた）

// 皮の つぶ: 1つずつ 左上に 光、右下に かげ。ふちへ いくほど つぶれて つまる
function pebbles(ctx, S, W, n, seed, rimOnly = false) {
  const q = seeded(seed);
  const [lo, hi, glint] = [[], [], []];
  for (let i = 0; i < n; i++) {
    const u = 0.02 + ((i + 0.5) / n) * 0.97;
    const lon = ((i * 2.39996 + (q() - 0.5) * 0.35) % TAU) - PI; // むこうがわの 点は とばす
    const v = lon / (PI / 2);
    const p = S.at(u, v);
    const f = Math.cos(lon);
    if (f < 0.1 || (rimOnly && v > -0.55 && u < 0.8)) continue; // rimOnly = 切り口に かくれる ところは 描かない
    const r = W * (0.02 + q() * 0.012);
    const e = (dx, dy, k) => [p[0] + dx * r, p[1] + dy * r, r * k * (0.45 + 0.55 * f), r * k];
    lo.push(e(0.42, 0.5, 1.05));
    hi.push(e(-0.18, -0.22, 0.85));
    if (q() < 0.6) glint.push([p[0] - r * 0.4, p[1] - r * 0.45, r * 0.26]);
  }
  // 点の 多い 形で まとめて ぬると おそい（1つの 実で 10ミリびょう いじょう）ので、だ円の まま ぬる
  for (const [list, c] of [[lo, 'rgba(8,24,8,0.42)'], [hi, 'rgba(142,178,84,0.3)']]) {
    ctx.beginPath();
    for (const [a, b, rx, ry] of list) {
      ctx.moveTo(a + rx, b);
      ctx.ellipse(a, b, rx, ry, 0, 0, TAU);
    }
    ctx.fillStyle = c;
    ctx.fill();
  }
  dotsOf(ctx, glint, 'rgba(226,240,190,0.42)');
}
function avoFruit(ctx, x, y, ang, L, W, seed) {
  const S = avoBody(x, y, ang, L, W, seed % 2 ? 0.03 : -0.03);
  paintSolid(ctx, S, (u, v, k) => ramp(AVO_SKIN, 0.12 + 0.62 * Math.max(0, k) + 0.08 * (1 - Math.abs(v))), '#14290f', { nu: 9, nv: 16 });
  within(ctx, S.out, () => {
    pebbles(ctx, S, W, 580, seed);
    const g = litPt(S, 0.5, 0.42);
    glow(ctx, g[0], g[1], W * 0.26, W * 0.36, '236,246,206', 0.3);
    const r = litPt(S, 0.82, -0.6);
    glow(ctx, r[0], r[1], W * 0.16, W * 0.2, '196,216,150', 0.14);
  });
  return S;
}

// 切り口: うすい こい みどりの 皮 → きみどり → 黄色。下の ひろい 所に 大きな まるい たね
function avoCut(ctx, x, y, ang, L, W) {
  const q = seeded(3);
  underShadow(ctx, x + 1, y + L * 0.985, W * 0.52, 3.4);
  // 切り口の むこうがわの 皮（右下に まるみが 見える）。つぶつぶも ある
  const back = avoBody(x + 2.6, y + 2, ang, L, W, 0.02);
  paintSolid(ctx, back, (u, v, k) => ramp(AVO_SKIN, 0.1 + 0.5 * Math.max(0, k)), '#14290f', { nu: 9, nv: 10 });
  within(ctx, back.out, () => pebbles(ctx, back, W, 700, 9, true));
  const S = avoBody(x, y, ang, L, W, 0.02);
  const us = Array.from({ length: 21 }, (_, i) => 0.5 - 0.5 * Math.cos((i / 20) * PI));
  // k = ふちから どれだけ 内がわか（1 = ふち）。下の ひろい 所へ むかって すぼまる
  const ring = (k) => { const g = (sg) => us.map((u) => { const w = 0.6 + (u - 0.6) * k; return mixPt(S.at(w, 0), S.at(w, sg), 1 - (1 - k) * 0.95); }); const [a, b] = [g(-1), g(1)]; return [...a, ...b.reverse().slice(1, -1)]; };
  const inset = (d) => { const C = S.at(0.6, 0); return ring(1).map(([a, b]) => { const l = Math.hypot(a - C[0], b - C[1]) || 1; return [a + ((C[0] - a) / l) * d, b + ((C[1] - b) / l) * d]; }); };
  shape(ctx, ring(1), '#2f5522', '#1a3312', 0.4);
  // 皮の すぐ 内がわが いちばん みどり。うちへ いくほど 黄色く（さかいめの 線を つくらない ように こまかく かさねる）
  const tones = [[104, 152, 42], [136, 178, 58], [166, 198, 78], [194, 214, 100], [216, 224, 122], [232, 230, 140], [242, 234, 154], [247, 238, 166]];
  for (let i = 0; i <= 22; i++) shape(ctx, inset(1 + i * W * 0.012), rgb(ramp(tones, (i / 22) ** 0.8)));
  const face = inset(1);
  within(ctx, face, () => {
    // 身の なめらかな つや（バターの ような）と、ほそい すじ
    glow(ctx, S.at(0.34, 0.5)[0], S.at(0.34, 0.5)[1], W * 0.2, L * 0.2, '255,255,232', 0.45);
    const fib = Array.from({ length: 22 }, () => { const [u, v] = [0.08 + q() * 0.2, -0.6 + q() * 1.2]; return [S.at(u, v * 0.8), S.at(u + 0.06, v * 0.8), S.at(u + 0.11, v * 0.78)]; });
    curves(ctx, fib.map((l) => l.map((p) => [p[0], p[1]])), 'rgba(176,180,78,0.15)', 0.35);
  });
  // たね
  const c = S.at(0.645, 0);
  const R = W * 0.285;
  const stone = ell(c[0], c[1], R, R * 1.07, 30, 0.1).map(([a, b], i) => { const w = 1 + 0.012 * Math.sin(i * 0.9 + 1); return [c[0] + (a - c[0]) * w, c[1] + (b - c[1]) * w]; });
  // たねの まわりの くぼみ（左上に かげ、右下の ふちに 光）
  for (const [k, a] of [[1.14, 0.1], [1.09, 0.14], [1.045, 0.24]]) shape(ctx, stone.map(([a0, b]) => [c[0] + (a0 - c[0]) * k, c[1] + (b - c[1]) * k]), `rgba(150,136,40,${a})`);
  shape(ctx, stone, rgrad(ctx, c[0] - R * 0.36, c[1] - R * 0.42, R * 1.6, ['#d9a56c', '#b97c46', '#955a2e', '#6c3c1e', '#4c2814']), '#43220f', 0.5);
  within(ctx, stone, () => {
    // うすい かわ（たねの 皮）の むらと すじ
    const patch = Array.from({ length: 6 }, (_, i) => { const t = q() * TAU; const d = R * (0.3 + q() * 0.6); return Array.from({ length: 7 }, (_, j) => { const h = (j / 7) * TAU; const r = R * (0.14 + q() * 0.16); return [c[0] + Math.cos(t) * d + Math.cos(h) * r * (1 + (i % 2)), c[1] + Math.sin(t) * d + Math.sin(h) * r]; }); });
    multi(ctx, patch.slice(0, 3), 'rgba(92,50,22,0.16)');
    multi(ctx, patch.slice(3), 'rgba(236,190,136,0.07)');
    const vein = Array.from({ length: 9 }, () => { let t = -PI / 2 + (q() - 0.5) * 2.6; let p = [c[0] + (q() - 0.5) * R * 1.4, c[1] + R * (0.3 + q() * 0.6)]; const l = [p]; for (let i = 0; i < 5; i++) { t += (q() - 0.5) * 0.7; p = [p[0] + Math.cos(t) * R * 0.24, p[1] + Math.sin(t) * R * 0.24]; l.push(p); } return l; });
    curves(ctx, vein, 'rgba(80,42,18,0.3)', 0.4);
    glow(ctx, c[0] - R * 0.38, c[1] - R * 0.44, R * 0.34, R * 0.28, '255,238,212', 0.5);
    edgeShade(ctx, c[0] - R * 0.16, c[1] - R * 0.18, R * 1.1, R * 1.14, '44,20,8', 0.5, 0.62, 1.12);
    glow(ctx, c[0] + R * 0.56, c[1] + R * 0.66, R * 0.42, R * 0.24, '236,190,130', 0.14);
  });
  return S;
}

const AVO_LEAF = { pos: 0.47, fat: 0.78, slim: 0.86, veins: 7, ang: 1.05, rib: 0.15, shine: 0.2, wave: 0.035, edge: '#1b3f1f', vein: 'rgba(222,236,170,0.72)', veinW: 0.42, midW: 1.15 };
const AVO_TONE = [['#7cb050', '#45803c', '#285a2c'], ['#68a048', '#387236', '#204d28'], ['#97bf62', '#5f9544', '#3b6f34'], ['#c3d6b0', '#a3bf94', '#7fa277']];
const avocado = {
  group: 'laurel', level: 1, similar: ['kiwifruit', 'figTree'],
  box: [-80, -84, 80, 74],
  draw(ctx) {
    const TWIG = { fill: ['#c4cf86', '#8fa35a', '#63793c'], edge: '#41522a' };
    const lf = (base, spine, w, tone, seed, o = {}) => {
      leafStalk(ctx, base, spine[0], 2, 0, { into: spine[1], ...TWIG });
      blade(ctx, spine, w, { ...AVO_LEAF, tone: AVO_TONE[tone], seed, ...o });
    };
    // は（おくから）
    lf([-10, -56], [[-13, -62], [-22, -74], [-38, -82], [-56, -83]], 19, 1, 1, { down: 0.8 });
    lf([14, -61], [[12, -65], [8, -72], [-2, -80], [-14, -84]], 13, 3, 2, { up: 0.8, vein: 'rgba(246,250,226,0.85)', dark: '60,92,60', edge: '#54794e', shine: 0 }); // うらの 見える は（うすい 青みどり）
    lf([34, -68], [[38, -70], [50, -76], [64, -72], [78, -60]], 20, 1, 3);
    lf([-11, -54], [[-18, -57], [-38, -64], [-60, -56], [-78, -38]], 23, 0, 4);
    lf([24, -64], [[29, -61], [43, -58], [56, -47], [63, -28]], 21, 2, 5, { up: 0.9 });
    // 実: えは えだの 中から 出て、実の つけねで すこし ふとく なる
    const hang = (from, x, y, ang, L, W, seed) => {
      const e = [x + Math.cos(ang) * 1.2, y + Math.sin(ang) * 1.2];
      vine(ctx, [from, [lerp(from[0], x, 0.3), lerp(from[1], y, 0.45)], [lerp(from[0], x, 0.85), lerp(from[1], y, 0.8)], e], [3, 2.5, 2.7, 4.6], { n: 20, ...TWIG });
      avoFruit(ctx, x, y, ang, L, W, seed); // えの 先は 実の 中に かくす（上に のせると、さした くぎに 見えた）
    };
    hang([6, -59], 8, -34, PI / 2 + 0.03, 50, 34, 2);
    hang([-8, -55], -29, -29, PI / 2 + 0.16, 52, 35, 1);
    lf([-11, -53], [[-17, -51], [-38, -48], [-56, -30], [-64, -4]], 20, 2, 6, { up: 0.86 });
    const G = bough(ctx, [[66, -86], [46, -73], [22, -63], [2, -57], [-12, -54]], [6.4, 5.6, 5.2, 4.8, 3.4], { fill: ['#b3b07c', '#86865a', '#5b5c3a'], edge: '#35371f', marks: 'rgba(238,236,206,0.5)', wood: ['#dfd6ac', '#a89c68'], seed: 14, n: 40 });
    curves(ctx, [12, 19, 27, 34].map((i) => [G.up[i], mixPt(G.c[i], G.c[i + 2], 0.6), G.down[i]]), 'rgba(48,50,26,0.55)', 0.42);
    // えだ先の 小さな め
    shape(ctx, [[-11, -56, 1], [-15, -57], [-20, -55.6, 1], [-15.6, -53], [-11, -52.6, 1]], '#a5b566', '#4a5a28', 0.35);
    avoCut(ctx, 47, 2, PI / 2 + 0.05, 66, 46);
  },
};

// ---------- クルミ（オニグルミ） ----------
// 緑の ふさ だけでは 子どもに 名前が わからないので、中の かたい からを 1つ 手前に 大きく おく（この からだけは 実より 大きく 描く）。
// は: 11まいの 小さな はが はねの ように ならぶ 1まいの ながい は を 2つ。小さな はは 大きく・少なめに して、1まいずつ 読める ように（フジは 小さい はが こまかく ならぶ）。
// み: つやの ない きみどりで、ねばる こまかい 茶色の 毛が ある。先に ちいさな とがり。つやを 入れると ライムや ブドウに 見える
const KURUMI_TONE = [['#8dbb58', '#5f9643', '#437a38'], ['#7aab4e', '#4f863c', '#376b33'], ['#a6cb68', '#76a54c', '#54863e']];
function walnutLeaf(ctx, spine, len, w, seed, inner) { // inner = まがりの 内がわ（-1 / 1）。はの 先が よりあって 1つの かたまりに なるので、ほそく みじかく して すきまを のこす
  const q = seeded(seed);
  const c = resample(spine, 41);
  const dir = (i) => { const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(40, i + 1)]]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const list = [];
  for (let k = 0; k < 5; k++) for (const sg of [-1, 1]) {
    const i = Math.round(8 + k * 6.5 + (sg > 0 ? 1 : 0) + (q() - 0.5) * 0.8);
    const l = len * [0.84, 0.97, 1, 0.98, 0.9][k] * (0.95 + q() * 0.1) * (sg === inner ? 0.93 : 1);
    list.push({ p: c[i], a: dir(i) + sg * (1.12 - k * 0.1 + (sg === inner ? 0.12 + k * 0.05 : 0) + (q() - 0.5) * 0.1), l, sg, k });
  }
  list.sort((a, b) => a.k - b.k);
  const one = (p, a, l, wide, sg, s) => {
    // 小さな はも おもさで すこし たれる。つけねは じくに じかに つく（えは ない）
    const e = (t, o) => [p[0] + Math.cos(a) * l * t - Math.sin(a) * o, p[1] + Math.sin(a) * l * t + Math.cos(a) * o + 0.09 * l * t * t];
    const bow = -sg * l * 0.05;
    blade(ctx, [e(0, 0), e(0.33, bow), e(0.68, bow), e(1, 0)], wide, { teeth: 9, depth: 0.055, from: 0.14, pos: 0.4, fat: 0.62, slim: 0.92, veins: 5, ang: 0.8, rib: 0.14, tone: KURUMI_TONE[s % 3], edge: '#2c5525', edgeW: 0.4, vein: 'rgba(228,240,184,0.66)', veinW: 0.3, midW: 0.8, wave: 0.03, up: s % 4 === 1 ? 0.82 : 1, down: s % 4 === 3 ? 0.8 : 1, seed: s + seed * 7 });
  };
  one(c[40], dir(39) + 0.06, len * 1.02, w * 1.06, 1, 1);
  list.forEach(({ p, a, l, sg }, i) => one(p, a, l, w * (0.92 + q() * 0.14) * (sg === inner ? 0.72 : 1), sg, i));
  vine(ctx, spine, [3.6, 2.4, 2, 1.7, 1.2], { n: 44, edgeW: 0.36, fill: ['#cfd890', '#a3b160', '#77873f'], edge: '#4f5e28' });
}

// 実: つやは ない。まるみは 左上の ひろい 黄みどりの 光・右下の かげ・下の ふちの てりかえしで 出す（ふちどりを こくすると 平らな 円に 見えた）。
// ひろい たまごがたで、先は なめらかに ほそって 小さな とがりに なる（とげを あとから つけない）。えの がわには さび色の 毛の むら
const KURUMI_SKIN = [[74, 84, 34], [98, 110, 44], [152, 160, 76], [195, 200, 120], [212, 214, 142]];
// だ円の おしりから、先で すっと ほそって とがる たまごがた
const KURUMI_PROF = Array.from({ length: 41 }, (_, i) => {
  const u = i / 40;
  if (u < 0.46) return Math.sqrt(1 - ((0.46 - u) / 0.46) ** 2);
  const t = (u - 0.46) / 0.54;
  return ((1 - Math.min(1, t / 0.92) ** 2.1) ** 2.4 + (0.24 * ((1 - t) / 0.3) ** 0.9 * clamp(t * 2)) ** 4) ** 0.25;
});
const walnutBody = (x, y, ang, L, W, seed) => solid(place([[0, 0], [L * 0.5, Math.sin(seed * 2.3) * 0.7], [L, 0]], x, y, ang), W, KURUMI_PROF, (u, lon) => 1 + 0.018 * Math.sin(u * 6 + lon * 2 + seed), [0.001, 0.001]);
function walnutFruit(ctx, x, y, ang, L, W, seed) {
  const q = seeded(seed * 5 + 2);
  const S = walnutBody(x, y, ang, L, W, seed);
  const C = S.at(0.5, 0);
  // ふちの 外へ すこし 出る 毛
  lines(ctx, Array.from({ length: 44 }, (_, i) => { const p = S.at(0.05 + ((i >> 1) / 22) * 0.86, i % 2 ? 1 : -1); const l = Math.hypot(p[0] - C[0], p[1] - C[1]) || 1; const h = 0.5 + q() * 0.6; return [[p[0], p[1]], [p[0] + ((p[0] - C[0]) / l) * h, p[1] + ((p[1] - C[1]) / l) * h + 0.15]]; }), 'rgba(140,122,70,0.6)', 0.26, 'butt');
  const tint = (q() - 0.5) * 16; // 1つずつ すこし ちがう 緑
  // ほぼ 玉 なので、光の 中心を 左上へ ずらした 円の グラデーションで ぬる。右下に くらい かげ、いちばん ふちに てりかえし
  const tones = [0.98, 0.9, 0.78, 0.62, 0.44, 0.26, 0.14, 0.24].map((k) => rgb(ramp(KURUMI_SKIN, k).map((v, i) => v + tint * [1, 0.6, 0.2][i])));
  shape(ctx, S.out, rgrad(ctx, C[0] - W * 0.2, C[1] - W * 0.24, W * 0.63, tones, C[0] - W * 0.02, C[1] - W * 0.02), '#5d672e', 0.36);
  // えの がわの さび色と、先の こい とがり（切りぬいて ぼかすと おそいので、面に そった 形を じくの むきの グラデーションで ぬる）
  const part = (u0, u1) => { const us = Array.from({ length: 9 }, (_, i) => lerp(u0, u1, i / 8)); const row = (v) => us.map((u) => S.at(u, v).slice(0, 2)); return [...row(-0.98), ...row(0.98).reverse()]; };
  const along = (u0, u1, stops) => { const [p, r] = [S.at(u0, 0), S.at(u1, 0)]; return lgrad(ctx, p[0], p[1], r[0], r[1], stops); };
  shape(ctx, part(0.004, 0.46), along(0, 0.46, ['rgba(146,94,44,0.52)', 'rgba(150,100,48,0.24)', 'rgba(150,100,48,0)']));
  shape(ctx, part(0.8, 0.998), along(0.8, 1, ['rgba(110,86,40,0)', 'rgba(104,78,36,0.4)', 'rgba(62,42,20,0.95)']));
  const [hair, dot, lightDot, rust] = [[], [], [], []];
  for (let i = 0; i < 84; i++) {
    const p = S.at(0.04 + q() * 0.88, -0.95 + q() * 1.9);
    if (i % 3 === 0) hair.push([[p[0], p[1]], [p[0] + (q() - 0.5) * 1.2, p[1] + 0.5 + q() * 0.5]]);
    else (i % 3 === 1 ? dot : lightDot).push([p[0], p[1], 0.13 + q() * 0.15]);
  }
  for (let i = 0; i < 30; i++) { const p = S.at(0.03 + q() ** 2 * 0.5, -0.95 + q() * 1.9); rust.push([p[0], p[1], 0.16 + q() * 0.24]); }
  lines(ctx, hair, 'rgba(118,88,42,0.38)', 0.24, 'butt');
  dotsOf(ctx, dot, 'rgba(110,80,36,0.38)');
  dotsOf(ctx, rust, 'rgba(158,98,42,0.4)');
  dotsOf(ctx, lightDot, 'rgba(240,238,190,0.45)');
}

// ---- 中の かたい から ----
// 下が まるく ひろく、先は 1つの するどい とがりで おわる。しわは「面に きざまれた みぞ」として 描く: 1本ずつ ほそい くらい 線（太さが かわる）＋
// 右下どなりの 山の かどに あたる 光＋左上どなりの 山が おちる やわらかい かげ。ぼかした 帯だけで しわを つけると、みがいた 木目や タマネギに 見えた。
// みぞは まがり、えだ分かれし、とぎれる（まっすぐ ならべると しまに なる）。りんかくも みぞの ところで でこぼこに する
const NUT_PROF = [0.8, 0.92, 0.975, 1, 0.995, 0.975, 0.93, 0.85, 0.7, 0.4, 0.03];
const NUT_SKIN = [[70, 42, 22], [112, 72, 38], [156, 108, 62], [192, 144, 90], [216, 174, 120]];
const NUT_SEAM = 0.44; // 合わせめの 場所（すこし 右）
const nutBody = (x, y, ang, L, W, seed) => solid(place([[0, 0], [L * 0.5, 0.2], [L, 0]], x, y, ang), W, NUT_PROF, (u, lon) => {
  const sg = lon < 0 ? 0 : 4;
  const f = Math.sin(clamp(u * 1.06) * PI) ** 0.7;
  const n = Math.sin(u * 23 + sg + seed) + 0.8 * Math.sin(u * 37 + sg * 2.1 + seed * 3) + 0.55 * Math.sin(u * 61 + sg * 1.3);
  return 1 + 0.016 * n * f * Math.abs(Math.sin(lon)) ** 6;
}, [0.24, 0.005], 60);
function walnutShell(ctx, x, y, ang, L, W, seed, fine = true) {
  const q = seeded(seed * 13 + 1);
  const S = nutBody(x, y, ang, L, W, seed);
  paintRound(ctx, S, (u, k) => mix3(ramp(NUT_SKIN, 0.06 + 0.82 * k), [96, 58, 30], 0.3 * clamp((u - 0.8) / 0.2) + 0.25 * clamp(1 - u / 0.12)), '#3a2412', { edgeW: 0.5, layers: fine ? 15 : 8, stops: 4 });
  // みぞ: [たて（0 = 下 → 1 = 先）, 横（-1.5〜1.5。見えて いる めん）] の 線を 作る
  const paths = [];
  const near = (lon) => Math.abs(lon - NUT_SEAM) < 0.13;
  const add = (u0, lon0, u1, lon1, amp, w) => {
    const n = Math.max(5, Math.round(Math.abs(u1 - u0) * 16));
    const [a, b, c] = [q() * 6, q() * 6, 9 + q() * 8];
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      const lon = lerp(lon0, lon1, t) + amp * (Math.sin(t * c * 0.6 + a) + 0.55 * Math.sin(t * c * 1.7 + b) + (q() - 0.5) * 0.5) * Math.min(1, t * 5);
      return [lerp(u0, u1, t), Math.max(-1.5, Math.min(1.5, lon))];
    }).filter((p) => !near(p[1]));
    if (pts.length > 3) paths.push({ pts, w });
    return pts;
  };
  for (const lon of [-1.32, -1.06, -0.78, -0.5, -0.22, 0.08, 0.76, 1.04, 1.3]) {
    const [u0, u1] = [0.02 + q() * 0.12, 0.8 + q() * 0.14];
    const l0 = lon + (q() - 0.5) * 0.12;
    if (q() < 0.55) { // とちゅうで とぎれる
      const m = 0.38 + q() * 0.26;
      add(u0, l0, m, l0 + (q() - 0.5) * 0.14, 0.06, 1);
      add(m + 0.05, l0 + 0.09 * (q() < 0.5 ? -1 : 1), u1, lon * 0.94, 0.05, 0.85);
    } else add(u0, l0, u1, lon * 0.94, 0.065, 1.1);
    // えだ分かれ: となりの みぞへ ながれこむ
    for (let k = 0; k < 2; k++) { const u = 0.1 + q() * 0.55; const sg = q() < 0.5 ? -1 : 1; add(u, l0, u + 0.13 + q() * 0.14, l0 + sg * (0.16 + q() * 0.12), 0.03, 0.6); }
  }
  // よこの みじかい しわ
  for (let i = 0; i < (fine ? 22 : 12); i++) { const u = 0.08 + q() * 0.74; const lon = -1.35 + q() * 2.7; add(u, lon, u + (q() - 0.4) * 0.07, lon + 0.12 + q() * 0.12, 0.02, 0.45); }
  const P = (u, lon) => { const p = S.at(u, lon / (PI / 2)); return [p[0], p[1]]; };
  // 線の 左右へ（横の かくど で）ずらした 帯。ふちの ほうほど ほそく なる
  const strip = (pts, k0, k1) => {
    const n = pts.length - 1;
    const side = (k) => pts.map(([u, lon], i) => { const t = i / n; return P(u, lon + k * (0.25 + 0.75 * Math.sin(PI * clamp(0.08 + t * 0.9))) * (0.8 + 0.4 * Math.sin(i * 1.9 + lon * 7))); });
    return [...side(k0), ...side(k1).reverse()];
  };
  const make = (k0, k1) => paths.map(({ pts, w }) => strip(pts, k0 * w, k1 * w));
  // みぞは どれも 面の 中に おさまるので、切りぬかない（おそい）。小さい 絵では ぼかしの 1だんを はぶく
  {
    if (fine) multi(ctx, make(-0.15, 0.02), 'rgba(74,42,18,0.2)');
    multi(ctx, make(-0.095, 0.02), `rgba(66,36,14,${fine ? 0.26 : 0.3})`);
    if (fine) multi(ctx, make(0.02, 0.095), 'rgba(240,206,156,0.34)');
    multi(ctx, make(0.024, 0.054), 'rgba(252,226,182,0.5)');
    multi(ctx, make(-0.02, 0.02), fine ? '#523117' : '#5a371b'); // ふとくて 黒いと 木の 皮に 見えた。1まいめは 小さくて 線が つまる ぶん、すこし うすい 色に
    // 小さな あな: くらい そこと、右下の ふちの 光
    const pit = [];
    for (let i = 0; i < (fine ? 34 : 18); i++) { const [u, lon] = [0.06 + q() * 0.8, -1.3 + q() * 2.6]; if (!near(lon)) pit.push([...P(u, lon), W * (0.006 + q() * 0.008), W * (0.01 + q() * 0.012)]); }
    multi(ctx, pit.map(([a, b, rx, ry]) => ell(a + W * 0.005, b + W * 0.006, rx * 1.2, ry * 1.1, 8)), 'rgba(246,214,166,0.5)');
    multi(ctx, pit.map(([a, b, rx, ry]) => ell(a, b, rx, ry, 8)), 'rgba(58,32,12,0.85)');
    // 合わせめ: 下から 先まで とおる、もり上がった 2本の うね。まんなかに ほそい みぞ
    const seam = Array.from({ length: 19 }, (_, i) => [0.01 + i * 0.0545, NUT_SEAM + 0.01 * Math.sin(i * 1.1) + 0.009 * Math.sin(i * 2.9)]);
    const band = (k0, k1) => { const row = (k) => seam.map(([u, lon]) => P(u, lon + k)); return [...row(k0), ...row(k1).reverse()]; };
    shape(ctx, band(-0.13, 0.17), 'rgba(58,32,14,0.42)');
    shape(ctx, band(0.1, 0.2), 'rgba(50,27,11,0.4)');
    shape(ctx, band(-0.095, 0.1), '#9c6b39');
    shape(ctx, band(-0.08, -0.045), '#cda068');
    shape(ctx, band(0.022, 0.05), '#bd8d54');
    shape(ctx, band(-0.024, 0.006), '#4a2a12');
  }
  return S;
}

const walnut = {
  group: 'walnut', level: 2, similar: ['chestnut', 'kiwifruit'],
  box: [-110, -94, 112, 70],
  draw(ctx) {
    // 小さな は 1まいは 実の 2ばい ちかく。左右の はは 横へ ながく 弓なりに のびる（みじかいと ナナカマドの はに 見えた）
    walnutLeaf(ctx, [[-6, -52], [-34, -62], [-62, -54], [-85, -31]], 40, 13.6, 3, -1);
    walnutLeaf(ctx, [[-1, -53], [28, -64], [58, -57], [83, -35]], 40, 13.6, 5, 1);
    // ふさ: ふとい じく 1本に、みじかい えで ぎっしり つく（7つ）
    const AX = [[-5, -52], [-8, -38], [-9, -22], [-8, -4], [-6, 14], [-5, 20]];
    const c = resample(AX, 41);
    const PED = { fill: ['#b9b474', '#8f8a4c', '#655f30'], edge: '#463f1e' };
    // [じくの どこ, 実の つけね, むき, 長さ, はば, たね]
    const FRUITS = [
      [8, [-12, -38], PI - 0.2, 24.4, 20.6, 1], [10, [-3.6, -36], 0.24, 26, 22.4, 2],
      [21, [-12.8, -13], PI - 0.3, 25.6, 21.8, 3], [23, [-3.4, -8], 0.34, 24.8, 21.2, 4],
      [32, [-10.8, 6.6], PI - 0.66, 25.6, 22.2, 5], [40, [-4.6, 19], 1.3, 25, 21.2, 6],
      [10, [-4.8, -19.6], PI / 2 + 0.24, 24, 21.4, 7], // さいごの 1つは 手前（じくを かくして、ぎっしり つまった ふさに する）
    ];
    const outs = [];
    const neck = ([i, p, a]) => vine(ctx, [c[i], mixPt(c[i], p, 0.5), [p[0] + Math.cos(a) * 1.6, p[1] + Math.sin(a) * 1.6]], [3.6, 3.4, 4.6], { n: 6, edgeW: 0.34, ...PED });
    const put = (list) => {
      for (const [, p, a, L, W, sd] of list) {
        const { out } = walnutBody(p[0], p[1], a, L, W, sd);
        dropShade(ctx, outs, out, '44,50,14', 0.27);
        outs.push(out);
        walnutFruit(ctx, p[0], p[1], a, L, W, sd);
      }
    };
    FRUITS.forEach(neck); // えの つけねは じくの 中へ かくす
    put(FRUITS.slice(0, 4));
    const V = vine(ctx, AX, [4.4, 3.8, 3.4, 3.2, 3, 2.4], { n: 50, edgeW: 0.42, ...PED });
    outs.push([...V.up, ...V.down.slice().reverse()]);
    put(FRUITS.slice(4));
    const G = bough(ctx, [[8, -92], [3, -80], [-1.4, -67], [-3.6, -50]], [7.4, 6.6, 6.6, 5.4], { fill: ['#b7a78c', '#8a7860', '#5f5040'], edge: '#372b20', marks: 'rgba(236,224,202,0.6)', wood: ['#e0cfaa', '#a88e64'], seed: 17, n: 28 });
    curves(ctx, [9, 17, 22].map((i) => [G.up[i], mixPt(G.c[i], G.c[i + 2], 0.7), G.down[i]]), 'rgba(52,38,26,0.6)', 0.45);
    // えだ先の 毛の ある め
    shape(ctx, [[-6.6, -52, 1], [-7.4, -48.4], [-4.8, -44.4, 1], [-1.6, -47.6], [-0.8, -52, 1]], '#a08a5e', '#4c3c24', 0.4);
    underShadow(ctx, 60, 65.4, 23, 3.2);
    walnutShell(ctx, 58, 66.6, -PI / 2 + 0.1, 52, 44, 2, false);
  },
};

// 2まいめ: まるごとの からと、合わせめで わった はんぶん。
// はんぶんを まっすぐ 立てて、すべすべの みを 2つ ならべると、歯・足・ずきんを かぶった 顔に 見えた。そこで
//  ・はんぶんは よこに ねかせて、まるごとの からの 手前に おく（外がわの しわしわが 下に のぞくので、同じ ものを わったと 分かる）
//  ・みの まんなかの すきまは ほそい うすかわの しきりだけに して、くらい さけめを 見せない
//  ・みは くねった 谷で いくつもの もり上がりに 分け、うすい 茶色の 皮を のこす（くるみらしさ。色は 黄みの クリームで、ピンクや 灰色に しない）
// （オニグルミの 中の 写真は 見られなかった。からが あつい こと、しきりが ある こと、2つの やまの ことは 文の 資料から）
const HALF_W = 60;
const HALF_L = 71;
// みの 形（よこ・たて。たては つけね 0 → 先 71）。2つの やまは 上で つながる。ふちは きれこみで でこぼこ、左右で 形を かえる
const KERNEL = [[0.3, 30], [0.8, 23], [1, 16], [2.2, 10.8], [6.8, 8.2], [12, 10], [14.6, 13], [18.4, 13.4], [21, 17], [20.4, 21.4], [23.2, 25], [23.6, 30.4], [21.2, 34.2], [21.6, 38.6], [18.8, 42.6], [15, 44], [13.4, 48.6], [9.4, 52], [4.6, 53.4], [1.2, 51.4],
  [-3, 53.6], [-8.6, 52.4], [-11, 48.4], [-15.4, 46.8], [-18, 42.4], [-17.6, 38.8], [-21, 35.6], [-22.6, 30], [-20.8, 25.6], [-21.2, 20.6], [-18.4, 16.4], [-14.6, 15.6], [-12.4, 11], [-8, 8.4], [-3, 10], [-1, 16], [-0.5, 23]];
// みの 谷: ふちの きれこみから まんなかへ くねって 入り、とちゅうで えだ分かれして きえる。[ふかさ, 点...]
const FOLDS = [
  [1, [21.6, 21.2], [17.4, 21.6], [14.4, 19], [11, 21.6], [7.6, 20.4]], [0.8, [14.4, 19], [12.6, 15.6], [9.4, 14.6]],
  [1, [21.8, 34.4], [18, 32.4], [15.6, 28.4], [11.6, 28.8], [8, 26.6], [5.4, 28.4]], [0.75, [15.6, 28.4], [17.6, 25.8]],
  [1, [15.4, 44.4], [13.8, 40.4], [10.2, 39], [8.2, 35.2], [4.8, 34.8]],
  [0.8, [9.6, 47], [6.2, 45.8], [4.8, 42]],
  [1, [1.1, 52.4], [0.6, 48], [1.4, 43.6], [0.2, 38], [0.5, 32]],
  [1, [-21.6, 25.4], [-17.2, 25.8], [-14.2, 23], [-10.6, 24.8], [-7, 22.6]], [0.75, [-14.2, 23], [-13.4, 19.4], [-10.2, 17.4]], [0.7, [-4.4, 16.4], [-7, 14.2]],
  [1, [-18.4, 38.6], [-14.8, 36], [-13, 32.4], [-9, 32.8], [-5, 30]], [0.75, [-14.8, 36], [-17.4, 32.6]],
  [1, [-11.8, 48.4], [-10.6, 44], [-7.2, 42.6], [-6.4, 38.6], [-3.4, 37.6]], [0.7, [-5.6, 49.6], [-4, 46.4]],
];
const KERNEL_TONE = [[108, 62, 24], [166, 110, 52], [206, 154, 88], [228, 190, 128], [240, 215, 162], [247, 230, 190]]; // いちばん 明るい 色を 白く しすぎると、しめった パンの きじに 見えた
// みの 面は、谷と ふちからの きょりで 高さを 決め、光の あたりぐあいを たての 帯の 色に する（手で ぼかしを おくと、谷が 浅く 歯に 見えた）。
// 計算は さいしょの 1回だけ
let kernelBands = null;
function kernelShade(ang) {
  if (kernelBands) return kernelBands;
  const seg = (list, n) => { const c = resample(list, n); return c.slice(1).map((p, i) => [c[i][0], c[i][1], p[0], p[1]]); };
  const far = (x, y, [ax, ay, bx, by]) => { const [dx, dy] = [bx - ax, by - ay]; const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
  const rim = seg([...KERNEL, KERNEL[0]], 110);
  const folds = FOLDS.map(([deep, ...p]) => { const c = seg(p, 12); return c.map((g, i) => [g, deep * (1 - 0.55 * (i / c.length) ** 2)]); }).flat();
  const [nx, ny] = [52, 30];
  const [x0, x1, y0, y1] = [-24, 25, 7, 55];
  const X = (i) => x0 + ((x1 - x0) * i) / nx;
  const Y = (j) => y0 + ((y1 - y0) * j) / ny;
  const dome = (d, r) => { const t = Math.min(1, d / r); return 1 - (1 - t) ** 2.4; }; // ふちで 坂が きゅうに なりすぎると、帯の だんが ぎざぎざに 見える
  const H = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: ny + 1 }, (_, j) => {
    const [x, y] = [X(i), Y(j)];
    let [r, f] = [99, 0];
    for (const g of rim) r = Math.min(r, far(x, y, g));
    for (const [g, deep] of folds) f = Math.max(f, deep * (1 - dome(far(x, y, g), 4.2)));
    // かわいた 木の実の 小じわ: 谷と おなじ むきに ながれ、ところどころで きえる するどい みぞ（まるい もり上がり だけだと、パンの きじや のうみそに 見えた）
    const crease = (1 - Math.abs(Math.sin(y * 0.78 + 1.5 * Math.sin(x * 0.33 + 0.6) + 0.8 * Math.sin(x * 0.71 + y * 0.18)))) ** 2 * clamp(0.62 + 0.75 * Math.sin(x * 0.47 + y * 0.29 + 1.2) * Math.sin(y * 0.36 - x * 0.2));
    return [4.2 * dome(r, 6.5) - 2.7 * f - 0.95 * crease * Math.min(1, r / 3) + 0.2 * Math.sin(x * 0.62 + 1.6 * Math.sin(y * 0.31)) * Math.sin(y * 0.55 + x * 0.2), f];
  }));
  // 光（左上の 手前）を、ねかせた からの むきに なおす
  const [c, s] = [Math.cos(ang), Math.sin(ang)];
  const lt = [LIGHT[0] * -s + LIGHT[1] * c, LIGHT[0] * c + LIGHT[1] * s];
  const [hx, hy] = [(x1 - x0) / nx, (y1 - y0) / ny];
  const bands = H.map((row, i) => row.map(([, f], j) => {
    const gx = (H[Math.min(nx, i + 1)][j][0] - H[Math.max(0, i - 1)][j][0]) / (2 * hx);
    const gy = (H[i][Math.min(ny, j + 1)][0] - H[i][Math.max(0, j - 1)][0]) / (2 * hy);
    const k = (-gx * lt[0] - gy * lt[1] + LIGHT[2]) / Math.hypot(gx, gy, 1);
    return ramp(KERNEL_TONE, 0.14 + 0.86 * k - 0.36 * f * f);
  }));
  // となりの 帯との あいだの 色も 作って、帯を ほそく する（大きく 見ても だんが 目だたない）
  const fine = Array.from({ length: nx * 2 + 1 }, (_, i) => bands[i >> 1].map((c, j) => rgb(i % 2 ? mix3(c, bands[(i >> 1) + 1][j], 0.5) : c)));
  // 帯は みの りんかくの 中だけに みじかく 切る（はみ出した 分を ぬる 時間を はぶく）
  const span = fine.map((_, i) => { const ys = rim.filter((g) => Math.abs(g[0] - X(i / 2)) < 1.6).map((g) => g[1]); return ys.length ? [Math.min(...ys) - 1.5, Math.max(...ys) + 1.5] : null; });
  kernelBands = { span, bands: fine, X: (i) => X(i / 2), y0, y1, ny, hx: hx / 2 };
  return kernelBands;
}

function walnutHalf(ctx, x, y, ang) {
  const q = seeded(8);
  const [L, W] = [HALF_L, HALF_W];
  const T = (list) => place(list.map(([v, t, c]) => [t / L, v / L, ...(c ? [1] : [])]), x, y, ang, L); // (よこ, たて) → 画面
  const S = nutBody(x, y, ang, L, W, 2);
  // 外がわ: 下の ほうへ ふくらむ、しわしわの から（わんの ように ねて いる）
  const us = Array.from({ length: 25 }, (_, i) => 0.5 - 0.5 * Math.cos((i / 24) * PI));
  const belly = (u, k) => { const p = S.at(u, 1); const g = 10.5 * Math.sin(PI * clamp(u) ** 0.86) ** 0.8 * (1 - u ** 5) * k * (1 + 0.07 * Math.sin(u * 31 + 1) * k); return [p[0] - Math.sin(ang) * g, p[1] + Math.cos(ang) * g]; };
  const cup = [...us.map((u) => belly(u, 1)), ...us.slice(1, -1).reverse().map((u) => { const p = S.at(u, 0.2); return [p[0], p[1]]; })];
  const [m0, m1] = [belly(0.45, -0.1), belly(0.45, 1)];
  shape(ctx, cup, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['#a87546', '#8f6036', '#6c4322', '#4a2b13']), '#33200f', 0.55);
  within(ctx, cup, () => {
    const groove = [];
    for (const [k, w] of [[0.2, 0.09], [0.5, 0.12], [0.8, 0.09]]) { // みぞは つけねから 先へ むかって ながれ、とちゅうで とぎれる（よこに ならべると まつげに 見えた）
      for (let u = 0.04 + q() * 0.08; u < 0.9;) {
        const n = 3 + Math.floor(q() * 3);
        groove.push(Array.from({ length: n + 1 }, (_, i) => belly(u + i * 0.05, k + (q() - 0.5) * 2 * w)));
        u += n * 0.05 + 0.02 + q() * 0.05;
      }
    }
    const cut = (h, d) => groove.map((g) => { const c = resample(g, 9); return [...c.map(([a, b], i) => [a + d, b + d - h * Math.sin((PI * i) / 8) * (0.7 + 0.5 * Math.sin(i * 2.3 + a))]), ...c.slice(1, -1).reverse().map(([a, b], i) => [a + d, b + d + h * Math.sin((PI * (i + 1)) / 8)])]; });
    multi(ctx, cut(0.95, -0.35), 'rgba(58,32,12,0.28)');
    multi(ctx, cut(0.6, 0.5), 'rgba(224,180,124,0.5)');
    multi(ctx, cut(0.5, 0), '#38200d');
  });
  // 切り口: あつくて かたい。外の 皮は こい 茶、中は うすい 茶
  const [c0, c1] = [S.at(0.5, -1), S.at(0.5, 1)];
  shape(ctx, S.out, lgrad(ctx, c0[0], c0[1], c1[0], c1[1], ['#dfba86', '#d0a56e', '#bd8e58', '#aa7a48']), '#4a2d16', 0.6);
  within(ctx, S.out, () => {
    for (const [w, al] of [[3.8, 0.24], [1.6, 0.38]]) shape(ctx, S.out, null, `rgba(92,54,24,${al})`, w);
    const nick = []; // 外の みぞが 切り口へ すこし きれこむ
    for (const sg of [-1, 1]) for (let i = 0; i < 9; i++) {
      const u = 0.08 + i * 0.092 + (q() - 0.5) * 0.04;
      const [a, b, c] = [S.at(u - 0.016, sg), S.at(u + (q() - 0.5) * 0.02, sg * (0.78 + q() * 0.08)), S.at(u + 0.016, sg)];
      nick.push([[a[0], a[1]], [b[0], b[1], 1], [c[0], c[1]]]);
    }
    multi(ctx, nick, 'rgba(70,40,18,0.6)');
  });
  // からの 切り口の あらい きめ（へやから 外へ むかう みじかい すじ）。すべすべだと パンの 耳に 見えた
  const mid = S.at(0.4, 0);
  lines(ctx, Array.from({ length: 130 }, () => { const p = S.at(0.03 + q() * 0.92, (q() < 0.5 ? -1 : 1) * (0.56 + q() * 0.4)); const l = Math.hypot(p[0] - mid[0], p[1] - mid[1]); const h = 0.8 + q() * 1.8; return [[p[0], p[1]], [p[0] - ((p[0] - mid[0]) / l) * h, p[1] - ((p[1] - mid[1]) / l) * h]]; }), 'rgba(98,58,26,0.24)', 0.35, 'butt');
  // へや: みの まわりに ほそい すきまだけを のこす（ひろい くらがりだと、みが ずきんの 中の 顔に 見えた）
  const room = T([[0.6, 8.6], [5, 6.2], [11, 6.6], [17, 9.8], [22, 15.4], [25, 23], [25.2, 31], [23, 39], [18.6, 45.8], [12, 52], [5, 55.8], [0.4, 57.2], [-5, 56.2], [-11.4, 53], [-17.6, 47.6], [-21.8, 40.6], [-24.4, 32], [-23.8, 22.6], [-20.4, 14.4], [-15, 9.2], [-9.4, 6.6], [-3.6, 6.8]].map(([v, t]) => [v * 0.965, 31 + (t - 31) * 0.965]));
  shape(ctx, room.map(([a, b]) => [a + 0.5, b + 0.7]), 'rgba(252,226,178,0.65)');
  const [r0, r1] = T([[-20, 40], [20, 20]]);
  shape(ctx, room, lgrad(ctx, r0[0], r0[1], r1[0], r1[1], ['#4a2c14', '#66401f', '#80542c']), '#3e2410', 0.5);
  // しきり: からの かべから つづく うすい いた。2つの やまの あいだの すきまを うめる（つけねに 線を 引くと くちばしに 見えたので、かべと つなげる）
  shape(ctx, T([[-3.4, 7.6], [-1.6, 12], [-0.9, 24], [0, 33, 1], [1.2, 24], [2, 12], [4, 7.4]]), '#6b431f');
  shape(ctx, T([[-4, 5.6], [-2.2, 8.6], [-1.1, 12], [-0.6, 24], [0, 32, 1], [0.8, 24], [1.4, 12], [2.6, 8.4], [4.6, 5.4]]), '#c49a62');
  // み
  const K = T(KERNEL);
  shape(ctx, K.map(([a, b]) => [a + 0.7, b + 0.9]), 'rgba(40,20,6,0.5)');
  const { span, bands, X, y0, y1, ny, hx } = kernelShade(ang);
  shape(ctx, K, '#dcb679', '#7c5226', 0.55);
  within(ctx, K, () => {
    bands.forEach((row, i) => {
      if (!span[i]) return;
      const [t0, t1] = span[i];
      const [a, b] = T([[X(i), y0], [X(i), y1]]);
      const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      row.forEach((c, j) => g.addColorStop(j / ny, c));
      ctx.fillStyle = g;
      ctx.beginPath();
      T([[X(i) - hx * 0.5, t0], [X(i) - hx * 0.5, t1], [X(i) + hx * 0.8, t1], [X(i) + hx * 0.8, t0]]).forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.fill();
    });
    for (const [w, al] of [[2, 0.3], [1.1, 0.4]]) shape(ctx, K, null, `rgba(190,136,72,${al})`, w); // ふちに のこる 帯の だんを かくす
    // 谷の そこの ほそい 線と、うすい 皮の すじ（くるみの みの しるし）
    curves(ctx, FOLDS.map(([, ...p]) => T(p)), 'rgba(110,66,26,0.5)', 0.42);
    const vein = Array.from({ length: 40 }, () => { const sg = q() < 0.5 ? -1 : 1; const [v, t] = [sg * (4 + q() * 14), 13 + q() * 34]; const [dv, dt] = [sg * (1.4 + q() * 2), (q() - 0.4) * 3]; return T([[v, t], [v + dv, t + dt + 0.5], [v + dv * 2, t + dt * 1.6]]); });
    curves(ctx, vein, 'rgba(176,118,56,0.36)', 0.3);
    // うす茶の 皮の すじ: ふちから まんなかへ、谷に そって ほそく ながれる（むきを ばらばらに すると、ひっかき傷に 見えた）
    const skin = [];
    for (let i = 0; i < 44; i++) {
      const sg = q() < 0.5 ? -1 : 1;
      let [v, t] = [sg * (19 - q() * 11), 13 + q() * 33];
      let th = (q() - 0.5) * 0.9;
      const pts = [[v, t]];
      for (let k = 0; k < 4; k++) { th += (q() - 0.5) * 0.9; v -= sg * Math.cos(th) * 1.2; t += Math.sin(th) * 1.2; pts.push([v, t]); }
      skin.push(T(pts));
    }
    curves(ctx, skin, 'rgba(150,94,40,0.5)', 0.22);
  });
}
function walnutInside(ctx) {
  underShadow(ctx, -35, 34.6, 26, 3.2);
  underShadow(ctx, 29, 38.4, 28, 3.2);
  walnutShell(ctx, -36, 36, -PI / 2 - 0.02, 74, 63, 2);
  walnutHalf(ctx, -4, 11.4, -0.42);
}

// ---------- ビワ ----------
// カキ・ミカンと 分ける ため、色は うすい 黄色みの オレンジ、つやを 入れず、1つずつ くびの ほそい しずく形に して、6つを 1ふさに する（1つの まるい 実に しない）。
// えと 反対の はしに、とじた がくの あとの 小さな 黒っぽい 星（みどりの へたは ない。カキは えの がわに 大きな へた）。
// は: 実の 2〜3ばいの ながさ。さきの ほうが ひろく、脈が ふかく しずんで あいだが 洗たく板の ように もり上がる。ふちの 歯は 先の 3ぶんの2だけ
const BIWA_PROF = [0.34, 0.41, 0.56, 0.73, 0.87, 0.96, 1, 1, 0.985, 0.96];
const BIWA_SKIN = [[196, 114, 24], [230, 150, 40], [246, 180, 70], [252, 206, 112], [255, 226, 156]];
function loquatBody(x, y, ang, L, W, seed) {
  const p1 = seeded(seed)() * 6;
  return solid(place([[0, 0], [L * 0.33, -0.02 * L], [L * 0.66, -0.01 * L], [L, 0.02 * L]], x, y, ang), W, BIWA_PROF, (u, lon) => 1 + 0.012 * Math.sin(u * 6 + lon * 2 + p1), [0.09, 0.36]);
}
function loquatFruit(ctx, x, y, ang, L, W, seed, star = [0.9, 0.05]) {
  const q = seeded(seed * 7 + 1);
  const S = loquatBody(x, y, ang, L, W, seed);
  const C = S.at(0.55, 0);
  // ふちの 外へ 出る 白っぽい うぶげ（白い 紙の 上でも 見える ように、根もとは 実の 色に ちかく する）
  const rim = (n, h0, h1) => Array.from({ length: n }, (_, i) => { const p = S.at(0.03 + ((i >> 1) / (n / 2)) * 0.96, i % 2 ? 1 : -1); const a = Math.atan2(p[1] - C[1], p[0] - C[0]) + (q() - 0.5) * 0.45; const h = h0 + q() * h1; return [[p[0], p[1]], [p[0] + Math.cos(a) * h, p[1] + Math.sin(a) * h]]; });
  lines(ctx, rim(150, 0.5, 0.5), 'rgba(226,184,112,0.8)', 0.26, 'butt'); // ながく すると ヒヨコや ぬいぐるみに 見えた
  paintRound(ctx, S, (u, k) => ramp(BIWA_SKIN, 0.2 + 0.62 * k - 0.12 * clamp(1 - u / 0.18)), '#b87a26', { edgeW: 0.38, layers: 13, stops: 4 });
  // 面の うぶげ: ふちへ いくほど 白っぽく かさなる（まんなかは すける）。ごく みじかい 毛と うすい そばかす
  const [down, soft, spot] = [[], [], []];
  for (let i = 0; i < 190; i++) {
    const v = (q() < 0.5 ? -1 : 1) * (1 - q() ** 1.6);
    const u = 0.05 + q() * 0.9;
    const [p, r] = [S.at(u, v * 0.96), S.at(Math.min(1, u + 0.04 + q() * 0.02), v * 0.96)];
    (i % 2 ? down : soft).push([[p[0], p[1]], [r[0] + (q() - 0.5) * 0.4, r[1] + (q() - 0.5) * 0.4]]);
  }
  for (let i = 0; i < 9; i++) { const p = S.at(0.3 + q() * 0.6, -0.8 + q() * 1.6); spot.push([p[0], p[1], 0.16 + q() * 0.2]); }
  lines(ctx, down, 'rgba(255,248,224,0.6)', 0.24, 'butt');
  lines(ctx, soft, 'rgba(255,240,204,0.4)', 0.3, 'butt');
  dotsOf(ctx, spot, 'rgba(158,92,30,0.4)');
  const g = litPt(S, 0.6, 0.4);
  glow(ctx, g[0], g[1], W * 0.3, W * 0.34, '255,250,228', 0.42); // つやでは なく、うぶげの ひろい 光
  // えと 反対の はし: くぼみの 中に、とじた がく（みじかい 5まい）。
  // 同じ 星を 1つずつ おくと、はりつけた シールや ヒトデに 見えたので、むき・長さを 1まいずつ かえる。よこむきの 実では はしに よせて、目に 見えない ように する
  const e = S.at(star[0], star[1]);
  const flat = 0.36 + 0.6 * clamp((1 - star[0]) * 5); // はしに ちかいほど よこから 見えて つぶれる
  const r = W * (0.13 + q() * 0.025);
  const rot = q() * TAU;
  const T = (list) => place(list.map(([a, b]) => [a * flat, b]), e[0], e[1], ang, r);
  within(ctx, S.out, () => {
    // 5つの 先が 読める 小さな 星に する。まわりに くらい 円を しくと、ひとみに 見えた
    glow(ctx, e[0], e[1], r * (1 + flat), r * (1 + flat), '176,98,24', 0.5);
    // 1まいずつの ほそい 花びらに すると 花の シールに 見えたので、つけねの ひろい 三角が くぼみの まわりで つながる 形に する
    const tip = Array.from({ length: 5 }, (_, i) => [rot + (i / 5) * TAU + (q() - 0.5) * 0.3, 0.84 + q() * 0.26]);
    const star5 = (k, waist) => T(tip.flatMap(([t, m], i) => { const u = tip[(i + 1) % 5][0] + (i === 4 ? TAU : 0); return [[...pol(t, m * k), 1], pol(t + (u - t) * 0.26, waist * 1.12 * k), pol((t + u) / 2, waist * k), pol(t + (u - t) * 0.74, waist * 1.12 * k)]; }));
    shape(ctx, star5(1.16, 0.6), 'rgba(140,72,16,0.36)');
    shape(ctx, star5(0.96, 0.5), '#7f5630');
    lines(ctx, tip.map(([t, m]) => T([pol(t, 0.3), pol(t, m * 0.8)])), 'rgba(66,38,14,0.5)', 0.24);
    shape(ctx, T(ell(0, 0, 0.3, 0.32, 9)), '#3f2612');
  });
  return S;
}

const BIWA_LEAF = { teeth: 13, depth: 0.1, from: 0.34, pos: 0.62, fat: 0.92, slim: 0.82, veins: 13, ang: 0.62, rib: 0.3, wave: 0.02, edge: '#1c3d22', vein: 'rgba(216,230,168,0.74)', veinW: 0.42, midW: 1.35 };
const BIWA_TONE = [['#7fa956', '#457a3c', '#28552d'], ['#6b9a4c', '#386a35', '#204927'], ['#93b864', '#588a45', '#386634']];
const loquat = {
  group: 'rose', level: 2, similar: ['persimmon', 'mandarin', 'peachTree'],
  box: [-85, -87, 89, 80],
  draw(ctx) {
    const N = [14, -22];
    const WOOL = { fill: ['#cdb88c', '#a48c60', '#766040'], edge: '#4e3d26', light: 'rgba(252,240,206,0.35)' };
    const lf = (spine, w, tone, seed, o = {}) => {
      leafStalk(ctx, [lerp(N[0], spine[0][0], 0.2), lerp(N[1], spine[0][1], 0.2)], spine[0], 3, 0, { into: spine[1], ...WOOL });
      blade(ctx, spine, w, { ...BIWA_LEAF, tone: BIWA_TONE[tone], seed, ...o });
    };
    // は: えだの 先に わに あつまる（おくから）。1まいは たおれて、毛の はえた うすい 色の うらが 見える
    lf([[19, -29], [38, -48], [58, -70], [72, -82]], 18, 1, 1, { up: 0.78, tone: ['#d3d8a8', '#b3bb84', '#8f9a62'], dark: '74,76,36', light: '255,252,226', edge: '#5f6a38', vein: 'rgba(250,248,218,0.9)' });
    lf([[14, -32], [12, -52], [6, -70], [-6, -85]], 22, 1, 2, { up: 0.9 });
    lf([[7, -29], [-10, -49], [-28, -68], [-46, -82]], 22.5, 2, 3);
    lf([[22, -25], [42, -36], [66, -38], [88, -28]], 21, 2, 4, { down: 0.86 });
    lf([[4, -26], [-20, -40], [-52, -47], [-83, -38]], 23, 0, 5);
    lf([[5, -21], [-18, -26], [-46, -18], [-70, 8]], 21, 2, 6, { up: 0.86 });
    // ふさ: 茶色い 毛の ある ふとい じくから、みじかい えが 出て 1つずつ つく
    // じくは ほそく なりながら、いちばん 下の 実の えに そのまま つづく（とちゅうで とめると、おれた つぎめに 見えた）。
    // 実は おなじ 間かくに ならべると 花輪に 見えたので、2つずつ よせて かさね、大きさも かえる
    const AX = resample([N, [8, -13.6], [2, 3], [-1.6, 20], [0.4, 34], [3.4, 46]], 31);
    const stub = (i, [x, y], ang) => vine(ctx, [AX[i], [lerp(AX[i][0], x, 0.55), lerp(AX[i][1], y, 0.55) + 0.3], [x + Math.cos(ang) * 1.6, y + Math.sin(ang) * 1.6]], [3.8, 3.3, 3.4], { n: 10, edgeW: 0.36, ...WOOL });
    const list = [
      [10, [-6.4, -1], PI + 0.02, 33.4, 26, 1, [0.965, -0.2]], [12, [8.6, 5], 0.42, 36.6, 29, 2, [0.9, 0.2]],
      [17, [-9.4, 15], PI - 0.4, 37, 29.4, 3, [0.955, -0.28]], [22, [8, 25], 0.98, 33, 26, 4, [0.88, 0.12]],
      [25, [-7.6, 32], PI - 1.02, 35, 27.6, 5, [0.9, -0.1]], [30, [2.4, 44], 1.62, 32.4, 25.4, 6, [0.8, 0.12]],
    ];
    // えの つけねは じくの 中へ、じくの つけねは えだの 中へ かくす（だから え → じく → えだ → 実の じゅん）
    list.slice(0, 5).forEach(([i, p, ang]) => stub(i, p, ang));
    const end = list[5];
    vine(ctx, [...AX.filter((_, i) => i % 3 === 0), [end[1][0] + Math.cos(end[2]) * 4, end[1][1] + Math.sin(end[2]) * 4]], [5.6, 4.8, 4.3, 4, 4], { n: 44, edgeW: 0.42, ...WOOL });
    // 茶色い 毛（じくと えの ふちに みじかく）
    const wq = seeded(4);
    lines(ctx, Array.from({ length: 90 }, () => { const i = 2 + wq() * 26; const p = mixPt(AX[i | 0], AX[(i | 0) + 1], wq()); const sg = wq() < 0.5 ? -1 : 1; const x = p[0] + sg * (1.7 + wq() * 0.5); return [[x, p[1]], [x + sg * (0.5 + wq() * 0.6), p[1] + 0.5]]; }), 'rgba(120,92,56,0.6)', 0.26, 'butt');
    // えだ（右下から）。先の まるい はしは 面の むきが かわって 切り口の ように 白く なるので、先へ むかって くらく して まるめる
    const G = bough(ctx, [[82, 26], [62, 14], [40, -5], [26, -17.6], N], [8.6, 7.6, 7.4, 7, 5], { fill: ['#b9a78a', '#8b775c', '#5e4d3a'], edge: '#382c1e', marks: 'rgba(238,226,202,0.55)', wood: ['#e2d0aa', '#aa9064'], seed: 6, n: 44 });
    const row = (f) => G.up.map((p, i) => mixPt(p, G.down[i], f)).slice(-7);
    shape(ctx, [...row(0.05), [N[0] - 1.9, N[1] - 0.4], ...row(0.95).reverse()], lgrad(ctx, G.c[37][0], G.c[37][1], N[0], N[1], ['rgba(92,74,54,0)', 'rgba(92,74,54,0.4)', 'rgba(84,66,48,0.72)']));
    curves(ctx, [10, 17, 23, 29, 35].map((i) => [G.up[i], mixPt(G.c[i], G.c[i - 2], 0.7), G.down[i]]), 'rgba(56,42,26,0.6)', 0.5); // はの おちた あとの ふし
    const outs = [];
    list.forEach(([, p, ang, L, W, seed, star], i) => {
      const S = loquatBody(p[0], p[1], ang, L, W, seed);
      if (i) dropShade(ctx, outs, S.out, '140,70,8', 0.24);
      outs.push(S.out);
      loquatFruit(ctx, p[0], p[1], ang, L, W, seed, star);
    });
  },
};

export const SPECIES = { papaya, mango, avocado, walnut, loquat };
export const MARK_POINTS = {
  papaya: [[21, 19], [-75, -17], [-7, 50], null],
  mango: [[-43, 30], [33, 39], [-73, -30], null],
  avocado: [[60, 46], [53, 17], [-51, 5], [17, -22]],
  walnut: [[-31, 14], [-106, -31], [79, 42], null],
  loquat: [[-42, 18], [-70, -48], [34, 41], [81, -40]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
papaya.alt = {
  box: [-58, -44, 60, 45],
  draw: papayaInside,
  marks: [[3, 41, 12]],
};
mango.alt = {
  box: [-60, -57, 69, 43],
  draw: mangoCut,
  marks: [[1, -48, -17], [3, 52, 0]],
};
walnut.alt = {
  box: [-70, -41, 64, 42],
  draw: walnutInside,
  marks: [[2, -65, 6], [3, 44, -3]],
};
