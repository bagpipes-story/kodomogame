// catalog/plant15.js — しょくぶつの ずかん画: つるの 実（ゴーヤ・メロン・ヒョウタン・キウイ）と レモン（v0.45.0 で 足す 分）。部品は plant.js、作り方は plant12.js と 同じ。
// 「みどりの つるに 実」「えだに まるい 実」は かげが そろって しまうので、りんかくだけでも 分かれる ように、つぎの ものを かならず 外へ 出す:
//   ゴーヤ ＝ 両はしの とがった 実の ふちから とびだす いぼと、ふかく 切れこんだ は（キュウリは ほそい 棒と かどばった は）
//   メロン ＝ まるい 実の 上の T字の え と、たてに のびる つる（スイカは じめんを はう）
//   ヒョウタン ＝ つよい くびれ
//   キウイ ＝ 1つずつ べつの えで さがる たまごがたの 実と、手前の 切った 実（ないと ジャガイモに 見える）
//   レモン ＝ さきの でっぱりと、えだの とげ（ミカン・カキは ひらたい まる）
// 写真は 見なおしの ときも 見くらべられなかったので（サイトに つながらないか ことわられた）、5種とも 文の 資料（実の たて・よこの 比、はの 切れこみ、花の えの 長さ、
// 実の さける むき、種の ならび、はの 脈の 出かたと えの 長さ）だけで 決めた。

import { PI, shape, stroke, disc, within, rgrad, lgrad, seeded, ell, resample, trace } from '../draw.js';
import { TAU, place, tiltPts, stalk, soilShadow } from './plant.js';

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

// なめらかな 線を まとめて 1つの パスで（はの 脈。lines の ままだと かくかく まがって 見える）
function curves(ctx, segs, color, w) {
  ctx.beginPath();
  for (const seg of segs) trace(ctx, seg, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// 線に そった、両はしが すっと 消える ほそい 形（脈の よこの 光・かげ）。
// おなじ 太さの 線で ひくと はしが 四角く 切れて、はに テープを はった ように 見えた。dx・dy = ずらす 量、w = いちばん 太い ところ
const sliver = (seg, dx, dy, w) => {
  const n = seg.length - 1;
  const row = (sg) => seg.slice(1, n).map((_, k) => {
    const i = k + 1;
    const [a, b] = [seg[i - 1], seg[i + 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (w / 2) * sg;
    return [seg[i][0] + dx - ((b[1] - a[1]) / l) * h, seg[i][1] + dy + ((b[0] - a[0]) / l) * h];
  });
  return [[seg[0][0], seg[0][1], 1], ...row(1), [seg[n][0] + dx * 0.3, seg[n][1] + dy * 0.3, 1], ...row(-1).reverse()];
};

// まっすぐな 辺の 小さな 多角形を 1つの パスで（あみの 目 など、数百こ ある もの）
function facets(ctx, polys, fill) {
  ctx.beginPath();
  for (const p of polys) {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

// ぼんやり した 光・色の だまり。rgb = '255,255,255'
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

// ふちに そった かげを 左上へ ずらして かさねる（くびれや でっぱりの ある 実の まるみ。within の 中で 使う）。k = 大きさ。
// 1回が うすすぎると 計算の まるめで 色が ずれ、こすぎると 地図の 等高線の ような わが 見える
function rimShade(ctx, out, k, dark, a, wide = 1.8) {
  const moved = out.map(([x, y]) => [x - 2.6 * k, y - 2.8 * k]);
  for (let i = 0; i < 12; i++) shape(ctx, moved, null, `rgba(${dark},${a})`, (2 + i * wide) * k);
}

const lerp = (a, b, t) => a + (b - a) * t;
const mixPt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const pol = (th, r, c) => [Math.cos(th) * r, Math.sin(th) * r, ...(c ? [1] : [])];
// 表 [[x, 値], …] を なめらかに よむ
function table(list, x) {
  let i = 0;
  while (i < list.length - 2 && list[i + 1][0] < x) i++;
  const [[a, u], [b, v]] = [list[i], list[i + 1]];
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u + (v - u) * t;
}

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

// 切り口（ななめに 切った 白っぽい だ円。まるい はしの ままだと くだや 棒に 見える）。end = 0 で はじめの はし、1 で おわりの はし
function cutEnd(ctx, S, [face, ring], edge, end = 0) {
  const n = S.c.length;
  const [i, j] = end ? [n - 1, n - 3] : [0, 2];
  const [a, b] = [S.up[i], S.down[i]];
  const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const l = Math.hypot(S.c[i][0] - S.c[j][0], S.c[i][1] - S.c[j][1]) || 1;
  const [cx, cy] = [S.c[i][0] + ((S.c[i][0] - S.c[j][0]) / l) * r * 0.42, S.c[i][1] + ((S.c[i][1] - S.c[j][1]) / l) * r * 0.42];
  shape(ctx, ell(cx, cy, r * 1.04, r * 0.56, 14, t), face, edge, 0.4);
  shape(ctx, ell(cx, cy, r * 0.6, r * 0.3, 10, t), null, ring, 0.35);
}

// みどりの つる・え（まるみ つき）
const VINE = ['#b4d27c', '#7dab4c', '#547f35'];
const VINE_EDGE = '#2f5524';
function vine(ctx, pts, w, { fill = VINE, edge = VINE_EDGE, n = 36, edgeW = 0.42, round = true } = {}) {
  const S = stalk(ctx, pts, w, fill, edge, edgeW, n);
  if (round) roundStem(ctx, S);
  return S;
}

// つるの みじかい 毛（ふちから 外へ）
function hairs(ctx, S, len, color, seed, step = 1, w = 0.26) {
  const q = seeded(seed);
  const segs = [];
  for (let i = 1; i < S.c.length - 1; i += step) {
    for (const e of [S.up, S.down]) {
      const d = Math.hypot(e[i][0] - S.c[i][0], e[i][1] - S.c[i][1]) || 1;
      const l = len * (0.5 + q() * 0.8);
      segs.push([e[i], [e[i][0] + ((e[i][0] - S.c[i][0]) / d) * l + (q() - 0.5) * 0.7, e[i][1] + ((e[i][1] - S.c[i][1]) / d) * l + (q() - 0.5) * 0.7]]);
    }
  }
  lines(ctx, segs, color, w, 'butt');
}

// まきひげ 1本（ゴーヤ・メロンは 分かれない、ヒョウタンは ふたまた）。まがりぐあいを すこしずつ 強く しながら 前へ すすめて 作る
// （まっすぐな 線に わを つぎたすと はりがねに 見える。plant12.js の ブドウと 同じ）
function tendril(ctx, x, y, ang, { lead = 12, loops = 2.5, r = 3, turn = 1, w = 1.2, tone = ['#4c6a26', '#a9c464'] }) {
  const total = lead * 1.6 + loops * TAU * r * 0.86;
  const n = Math.round(18 + loops * 15);
  const ds = total / n;
  const pts = [[0, 0]];
  let [px, py, th] = [0, 0, -0.35 * turn];
  for (let i = 1; i <= n; i++) {
    const k = Math.max(0, Math.min(1, (i * ds - lead * 0.3) / (lead * 1.3)));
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

// ---- は ----
// 半分の りんかく（先 → つけね。sg = どちらがわ）を 作る 関数を わたす。はの 点は「えの つく 所 = (0,0)、先 = (1,0)」の 大きさ 1 で 書く。

// ふかく 切れこむ は（ゴーヤ）。lobes = [むき, 長さ, はばの はんぶん, 歯の 数]、cut = 切れこみの 底の はんけい
const lobed = (lobes, cut) => (q, sg) => {
  const out = [];
  // 裂片の かたがわ: つけねは くびれ、まんなかが ひろく、先は とがる。歯は 先へ かたむいた 大きな もの
  const side = ([th, len, w, teeth], s, r0) => {
    const pts = [];
    const at = (u, h) => {
      const [c, sn] = [Math.cos(sg * th), Math.sin(sg * th)];
      const r = r0 + (len - r0) * u;
      const d = h * w * s * sg;
      return [c * r - sn * d, sn * r + c * d];
    };
    const prof = (u) => (u < 0.46 ? 0.36 + 0.64 * Math.sin((u / 0.46) * (PI / 2)) ** 1.5 : Math.cos(((u - 0.46) / 0.54) * (PI / 2)) ** 1.25);
    pts.push(at(0.1, 0.36));
    for (let k = 0; k < teeth; k++) {
      const u0 = 0.28 + (k / teeth) * 0.52 + (q() - 0.5) * 0.05;
      const u1 = u0 + 0.3 / teeth + 0.02;
      pts.push([...at(u0, prof(u0) * (0.76 + q() * 0.08)), 1], at((u0 + u1) / 2, prof(u1) * 0.99), [...at(u1 + 0.03, prof(u1) * (1.06 + q() * 0.16)), 1]);
    }
    // 歯の ない 先: ゆるく くぼんで とがる（まっすぐ つなぐと たこの 形に なる）
    pts.push(at(0.84, prof(0.84) * 0.82), at(0.93, prof(0.93) * 0.7));
    return pts;
  };
  lobes.forEach((L, i) => {
    const l = [L[0] + (q() - 0.5) * 0.09, L[1] * (0.94 + q() * 0.12), L[2] * (0.92 + q() * 0.16), L[3]];
    const r0 = cut * 0.9;
    if (i) out.push(...side(l, -1, r0));
    out.push(pol(sg * l[0], l[1], 1), ...side(l, 1, r0).reverse());
    const next = lobes[i + 1];
    if (next) out.push(pol(sg * lerp(l[0], next[0], 0.52), cut * (0.86 + q() * 0.2) * (0.6 + 0.4 * next[1])));
  });
  return out;
};

// まるっこい は（メロン・ヒョウタン・キウイ）。env = むきごとの はんけい、teeth = かたがわの 歯の 数、depth = 歯の ふかさ
const roundish = (env, teeth, depth, end = 2.85, sharp = true) => (q, sg) => {
  const out = [];
  for (let k = 0; k <= teeth; k++) {
    const th = ((k + (k ? (q() - 0.5) * 0.34 : 0)) / teeth) * end;
    const d = depth * (0.6 + q() * 0.8) * (1 - 0.5 * (k / teeth));
    const r = table(env, th);
    if (k) out.push(pol(sg * (th - (end / teeth) * 0.55), table(env, th - (end / teeth) * 0.55) * (1 - d), sharp));
    out.push(pol(sg * th, r * (1 + (sharp ? d * 0.5 : d * 0.3)), k === 0));
  }
  return out;
};

// ふかく 切れこむ はの 脈（ゴーヤ）: [むき, 長さ, えだ脈の ならび]
const palmVeins = (list) => () => {
  const main = [];
  const sub = [];
  for (const [t, l, fs] of list) {
    for (const s of t ? [-1, 1] : [1]) {
      const th = t * s;
      const at = (f) => pol(th + th * 0.05 * f, l * f);
      main.push([0, 0.35, 0.7, 1].map(at));
      for (const f of fs) for (const sg of [-1, 1]) {
        const [a, b] = at(f + (sg > 0 ? 0.05 : 0));
        const u = th + sg * (0.78 - f * 0.16);
        const m = l * (0.46 - f * 0.32);
        // はの 先の ほうへ ゆるく まがる
        sub.push([0, 0.36, 0.7, 1].map((k2) => { const v = u + sg * (0.1 - 0.3 * k2); return [a + Math.cos(v) * m * k2, b + Math.sin(v) * m * k2]; }));
      }
    }
  }
  return { main, sub, thin: [] };
};

// ひろい はの 脈（メロン・ヒョウタン・キウイ）。えだ脈は みじかく とめずに、ふちか となりの 脈に とどくまで のばす
// （とちゅうで とめると、ふとい 脈の まわりにだけ 鳥の はねや 魚の ほねが ついて いる ように 見え、ふちの がわが がらんと あいた）。
// すすむ: 点から dir(x, y) の むきへ すこしずつ。done(x, y) で とまる
function creep(x, y, dir, done, ds = 0.05) {
  const out = [[x, y]];
  for (let i = 0; i < 34; i++) {
    const a = dir(x, y);
    x += Math.cos(a) * ds;
    y += Math.sin(a) * ds;
    out.push([x, y]);
    if (done(x, y)) break;
  }
  return out;
}
const thinOut = (l, n = 4) => Array.from({ length: n }, (_, i) => l[Math.round((i / (n - 1)) * (l.length - 1))]);
// となりあう えだ脈 a・b の あいだを よこに つなぐ ほそい 脈（すこし たわむ）
function rungs(a, b, q, list, out) {
  for (const f of list) {
    const u = Math.min(1, Math.max(0, f + (q() - 0.5) * 0.12));
    const p = a[Math.round(u * (a.length - 1))];
    const m = b[Math.round(Math.min(1, u * 0.96 + (q() - 0.4) * 0.1) * (b.length - 1))];
    const d = (q() - 0.5) * 0.3;
    out.push([p, [(p[0] + m[0]) / 2 - (m[1] - p[1]) * d, (p[1] + m[1]) / 2 + (m[0] - p[0]) * d], m]);
  }
}

// てのひら形（メロン・ヒョウタン）。env = はの はんけいの 表、mains = [むき, えだ脈の はじまる ところ] を まんなか → うしろの じゅんに
const webVeins = (env, mains) => (q) => {
  const rad = (th) => table(env, Math.abs(th));
  const M = [];
  for (const [t, fs] of mains) for (const sg of t ? [-1, 1] : [1]) {
    const th = t * sg + (t ? (q() - 0.5) * 0.12 : 0);
    M.push({ th, l: rad(th) * 0.97, fs, sway: (q() - 0.5) * 0.1 + t * sg * 0.05 });
  }
  M.sort((a, b) => a.th - b.th);
  const on = (m, f) => pol(m.th + m.sway * f * f, m.l * f);
  const sub = [];
  const thin = [];
  const side = (m, sg, o) => { // m から sg の がわへ。o = となりの ふとい 脈（ない ときは はの うしろの ふち）
    const lim = o ? Math.abs(o.th - m.th) / 2 : 0.5;
    const wedge = (o && o.wedge) || [];
    const made = [];
    // 外の ほうから 先に のばす。内がわの 脈は まがって いって、先に ひいた 脈に つながる
    for (const f0 of [...m.fs].reverse()) {
      const f = f0 + (q() - 0.5) * 0.09;
      const [x, y] = on(m, f);
      const beta = 0.86 + (q() - 0.5) * 0.18;
      const l = creep(x, y, (a, b) => {
        const k = Math.min(1, Math.abs(Math.atan2(b, a) - m.th) / lim);
        return m.th + sg * (beta - 0.42 * k * k - (o ? 0 : 0.1 * k));
      }, (a, b) => Math.hypot(a, b) > rad(Math.atan2(b, a)) * 0.965 || Math.abs(Math.atan2(b, a) - m.th) > lim * 1.25 || [...made, ...wedge].some((w) => w.some((p) => (p[0] - a) ** 2 + (p[1] - b) ** 2 < 0.0013)));
      made.push(l);
      sub.push(thinOut(l));
    }
    for (let i = 0; i + 1 < made.length; i++) rungs(made[i], made[i + 1], q, i % 2 ? [0.3, 0.62] : [0.45], thin);
    return made;
  };
  M.forEach((m, i) => {
    side(m, -1, i ? { th: M[i - 1].th, wedge: M[i - 1].right } : null);
    m.right = side(m, 1, M[i + 1] ?? null);
  });
  return { main: M.map((m) => [0, 0.25, 0.5, 0.75, 1].map((f) => on(m, f))), sub, thin };
};

// はねの ように ならぶ 脈（キウイ）。list = [まんなかの 脈の どこから, 出る むき]。ほぼ 平行に ならび、先の ほうへ まがりながら ふちの 歯に とどく
const penniVeins = (env, list) => (q) => {
  const main = [[[0, 0], [0.25, 0.004], [0.5, 0], [0.75, -0.004], [0.985, 0]]];
  const sub = [];
  const thin = [];
  for (const sg of [-1, 1]) {
    let last = null;
    for (const [t, u] of list) {
      const x = t + (sg > 0 ? 0.035 : 0) + (q() - 0.5) * 0.02;
      const a = u + (q() - 0.5) * 0.08;
      const out = (px, py) => Math.hypot(px, py) > table(env, Math.abs(Math.atan2(py, px))) * 0.975;
      const l = creep(x, 0, (px, py) => sg * (a - 0.75 * Math.abs(py) ** 1.3), out, 0.03);
      sub.push(thinOut(l, 5));
      // ふちの ちかくで 1かいだけ 分かれる
      const [fx, fy] = l[Math.round((l.length - 1) * (0.62 + q() * 0.12))];
      if (l.length > 8) sub.push(thinOut(creep(fx, fy, () => sg * (a + 0.16), out, 0.03), 3));
      if (last) rungs(last, l, q, [0.16, 0.38, 0.58, 0.78], thin);
      last = l;
    }
  }
  return { main, sub, thin };
};

// 先へ いくほど ほそく なる 脈 1本（1つの 形。みじかい 太い 線を 重ねると、3ぶんの 1の ところで 太さが 段に なって、つぎ木の 棒に 見えた）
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

// は 1まい。up・down = まんなかの 脈の 左右の はば（かたほうを せまく すると 横を むいた は）、bend = 先の そり、
// curls = [[ふちの どこから, どこまで（0〜1）, おりかえしの 大きさ], …]（ふちが 内がわへ めくれて うらが 見える）、tears = [[ふちの どこ, ふかさ], …]（さけめ）
function vineLeaf(ctx, x, y, ang, R, { half, veins, up = 1, down = 1, bend = 0, tone, edge = '#28501f', edgeW = 0.45, vein = '232,244,196', dark = '16,46,18', light = '238,250,206', seed = 1, subW = 0.4, mainW = subW * 3.4, puff = 0.11, veinA = 1, back = tone, curls = [], tears = [] }) {
  const q = seeded(seed);
  const T = (list) => place(list.map((p) => [p[0], p[1] * (p[1] < 0 ? up : down) + bend * p[0] * p[0], ...(p[2] ? [1] : [])]), x, y, ang, R);
  let pts = T([...half(q, -1).reverse(), ...half(q, 1).slice(1), [0.015, 0, 1]]);
  const n = T([[0.45, 0], [0.45, -1]]);
  const lit = (n[1][0] - n[0][0]) * -0.55 + (n[1][1] - n[0][1]) * -0.83 >= 0 ? -1 : 1; // 左上を むいた がわ
  // めくれた ふち: りんかくの ひとつづきを、はしと はしを むすぶ 線で おりかえす
  const flaps = [];
  const N = pts.length;
  const cutAt = [];
  for (const [f0, f1, k] of curls) {
    const [i, j] = [Math.round(f0 * N), Math.round(f1 * N)];
    const [a, b] = [pts[i], pts[j]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const far = pts.slice(i, j + 1).map((p, m, li) => {
      const [dx, dy] = [p[0] - a[0], p[1] - a[1]];
      const [t, h] = [dx * ux + dy * uy, dy * ux - dx * uy];
      return { fold: [a[0] + ux * t - uy * h * 0.3, a[1] + uy * t + ux * h * 0.3], tip: [a[0] + ux * t + uy * h * k, a[1] + uy * t - ux * h * k], end: m === 0 || m === li.length - 1 };
    });
    const crease = far.filter((_, m) => m % 2 === 0 || m === far.length - 1).map((p) => p.fold);
    flaps.push({ shape: [[...a.slice(0, 2), 1], ...far.slice(1, -1).map((p) => p.tip), [...b.slice(0, 2), 1], ...crease.slice(1, -1).reverse()], a, b, k });
    cutAt.push([i, j, crease]);
  }
  for (const [i, j, crease] of cutAt.sort((a, b) => b[0] - a[0])) pts = [...pts.slice(0, i), ...crease, ...pts.slice(j + 1)];
  for (const [f, d] of tears) {
    const i = Math.round(f * pts.length);
    const [p, o] = [pts[i], pts[i + 1]];
    const m = mixPt(p, T([[0.25, 0]])[0], d);
    pts = [...pts.slice(0, i), [p[0], p[1], 1], mixPt(p, m, 0.55), [m[0], m[1], 1], mixPt(m, o, 0.5), [o[0], o[1], 1], ...pts.slice(i + 2)];
  }
  const [a, b] = T([[0.45, 0.62 * lit], [0.45, -0.62 * lit]]);
  shape(ctx, pts, lgrad(ctx, a[0], a[1], b[0], b[1], tone), edge, edgeW);
  const V = veins(q);
  const [M, S, F] = [V.main.map(T), V.sub.map(T), V.thin.map(T)];
  within(ctx, pts, () => {
    // まんなかの 脈で すこし おれて いる: かげの がわの はんぶんを くらく
    const fold = T([[0, 0], [0.3, 0], [0.7, 0], [1.05, 0], [0.9, -0.9 * lit], [0.2, -1.05 * lit], [-0.5, -0.6 * lit]]);
    shape(ctx, fold, `rgba(${dark},0.13)`);
    // 脈の 右下は かげ、左上は 光（脈と 脈の あいだが ふくらんで 見える）。脈に そって 先へ ほそく きえる 形を うすく かさねる
    // （こくて みじかい 形だと すきとおった かけらを はった ように、おなじ 太さの 帯だと はしが 切れて テープに 見えた）
    const k = R / 40;
    const soft = (list, d, w, c, al) => facets(ctx, list.map((l) => taper(l.map(([u, v]) => [u + d * k, v + d * 1.1 * k]), w * k, 0.5 * k)), `rgba(${c},${al})`);
    soft(S, 0.95, 2.6, dark, puff * 0.9);
    if (R > 26) soft(S, -1.1, 2.6, light, puff * 0.9); // 小さい はでは 見えないので はぶく（はやく する）
    soft(M, 0.9, 3, dark, 0.19);
    soft(M, -1.1, 3, light, 0.17);
    if (R > 12) lines(ctx, F, `rgba(${vein},${0.34 * veinA})`, subW * 0.55, 'butt');
    curves(ctx, S, `rgba(${vein},${0.6 * veinA})`, subW);
    facets(ctx, M.map((l) => taper(l, mainW, subW * 0.8)), `rgba(${vein},${0.9 * veinA})`);
  });
  for (const f of flaps) {
    within(ctx, pts, () => shape(ctx, f.shape.map(([u, v]) => [u + 0.5, v + 0.7]), `rgba(${dark},0.25)`));
    const [m0, m1] = [mixPt(f.a, f.b, 0.5), f.shape[Math.round(f.shape.length * 0.33)]];
    shape(ctx, f.shape, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], back), edge, edgeW);
  }
  return pts;
}

// え（はの つけね・花の え。両はしが つるに とけこむ ように、もとを すこし 太く）
const petiole = (ctx, pts, w = 1.7, o = {}) => vine(ctx, pts, [w * 1.35, w, w * 0.92, w], { n: 16, edgeW: 0.36, ...o });

// 5まいの 花びらの 花（ウリの なかま・レモン いがい）。花びらは 1まいずつ 長さ・はば・むきを かえ、つけねを こく。
// squash・tilt = ななめから 見た つぶれ、wide = はば、crimp = ふちの ちぢれ、gap = 花びらの あいだ
function bloom(ctx, cx, cy, r, { rot = 0, squash = 1, tilt = 0, wide = 0.9, crimp = 0.03, pos = 0.62, base = 0.3, tones, edge, vein, dark, seed = 1, nv = 5, notch = 0.05, cast = null, fork = false }) {
  const q = seeded(seed);
  const list = [];
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * TAU + (q() - 0.5) * 0.14;
    const l = r * (0.93 + q() * 0.13);
    const w = l * wide * (0.92 + q() * 0.16);
    const lean = (q() - 0.5) * 0.12;
    const T = (pts) => tiltPts(place(pts, cx, cy, a), cx, cy, squash, tilt);
    const prof = (u) => (u < pos ? base + (1 - base) * Math.sin((u / pos) * (PI / 2)) ** 1.15 : Math.cos(((u - pos) / (1.06 - pos)) * (PI / 2)) ** 0.62);
    const at = (u, v) => [l * u, (w / 2) * prof(u) * v + lean * l * u * u];
    const sideOf = (sg) => [0.08, 0.2, 0.34, 0.48, 0.6, 0.71, 0.81, 0.89, 0.95].map((u) => at(u, sg * (1 + (q() - 0.5) * crimp * (u > 0.3 ? 2.6 : 0.6))));
    const top = [-0.5, -0.24, 0, 0.26, 0.5].map((v, k) => { const [, m] = at(0.95, v * 2 * 0.62); return [l * (1.01 - Math.abs(v) * 0.08 + (q() - 0.5) * crimp * 2 - (k === 2 ? notch : 0)), m]; });
    const pts = T([[0, -w * base * 0.3], ...sideOf(-1), ...top, ...sideOf(1).reverse(), [0, w * base * 0.3]]);
    const fan = [];
    const pleat = [];
    for (let k = 0; k < nv; k++) {
      const v = nv === 1 ? 0 : (k / (nv - 1)) * 1.5 - 0.75;
      fan.push(T([at(0.1, v * 0.5), at(0.4, v * 0.86), at(0.66, v), at(0.86 - Math.abs(v) * 0.08 - q() * 0.08, v * 1.05)]));
      if (fork) for (const s of [-1, 1]) fan.push(T([at(0.3 + q() * 0.2, v * 0.84), at(0.6, v + s * 0.12), at(0.76 + q() * 0.12, v + s * 0.24)]));
      pleat.push(T([at(0.3, v * 0.8 + 0.14), at(0.55, v + 0.15), at(0.85, v * 1.02 + 0.13), at(0.7, v + 0.05)]));
    }
    list.push({ pts, fan, pleat, depth: Math.sin(a), a, tip: T([[l, lean * l]])[0] });
  }
  // むこうの 花びらから。さいごの 1まいが さいしょの 1まいに かぶさる
  list.sort((m, n) => m.depth - n.depth);
  for (const [i, p] of list.entries()) {
    // かさなりの かげ（白い 花は 白い カードに とけるので、下の 花びらへ おちる かげで 1まいずつ わける）
    if (cast) for (const o of list.slice(0, i)) within(ctx, o.pts, () => { for (let w = 1; w <= 5; w++) shape(ctx, p.pts, null, cast, r * 0.09 * w); });
    shape(ctx, p.pts, lgrad(ctx, cx, cy, p.tip[0], p.tip[1], tones), edge, 0.36);
    within(ctx, p.pts, () => {
      multi(ctx, p.pleat, `rgba(${dark},0.13)`);
      curves(ctx, p.fan, vein, 0.32);
      glow(ctx, cx, cy, r * 0.42, r * 0.42 * Math.max(0.5, squash), dark, 0.3);
    });
  }
  return list;
}

// ---------- ゴーヤ（ツルレイシ） ----------
// つるは 上を よこぎり、実は ほそい えで まっすぐ さがる（キュウリの 絵は ぼうに のぼる たての つる なので、おき方から ちがえる）。
// み: 長さは はばの 3.5ばい くらいの ふとい つむ形で、両はしが とがる。いぼは まるい こぶ。たてに ならぶ 大きな こぶの 列と、あいだを うめる 小さな つぶ。
//   いぼを 1つずつ はなれた まるい 玉に すると、名前なしの テストで ブドウ・トウモロコシ・イモムシに 見えた → たてに ながい こぶを つなげて「でこぼこの うね」に し、
//   白い 光を おさえる（文の 資料でも、いぼは たてに つづく うねの 上に ならぶ）。
//   同じ 大きさの とがった うろこを ならべると ワニ・まつぼっくり、四角く そろえると 手りゅうだんに 見えるので、大きさ・間・形を ふぞろいに し、まんなかほど 大きく する。
// は: 5〜7つに 半分より ふかく 切れこみ、裂片の つけねが くびれる。まきひげは 分かれない。
// 花: ほそい ながい えに 1つずつ。えの とちゅうに 小さな まるい 苞が 1まい つく（ウリの なかまで この 花だけ）

const GOYA_LEAF = {
  half: lobed([[0, 1, 0.2, 3], [0.82, 0.9, 0.18, 3], [1.66, 0.7, 0.15, 2], [2.5, 0.45, 0.13, 1]], 0.3),
  veins: palmVeins([[0, 0.97, [0.4, 0.58, 0.76]], [0.82, 0.86, [0.42, 0.6, 0.78]], [1.66, 0.65, [0.46, 0.7]], [2.5, 0.4, [0.6]]]),
  edge: '#33611f', subW: 0.34,
};
const GOYA_TONE = [['#a9d468', '#79b148', '#548b38'], ['#8fc058', '#659d40', '#467a32'], ['#c2e080', '#90c258', '#649c42']];

// いぼの 色: [地の みぞ（明 → 暗）, [こぶの 光・まんなか・かげ] × 4（光の がわ・正面・かげの がわ・いちばん かげの ふち）, ふち]
const GOYA_GREEN = { ground: ['#66a843', '#498a38', '#32692c', '#245224'], bump: [['#bfe088', '#7cb84e', '#4f9239'], ['#a2d070', '#5c9f40', '#377a2e'], ['#76ae52', '#438438', '#275e28'], ['#5f9846', '#367232', '#1f5023']], edge: '#1c4a1e', drop: 'rgba(12,44,14,0.3)' };
const GOYA_RIPE = { ground: ['#f7b63a', '#ee9422', '#d97416', '#b95a10'], bump: [['#ffd578', '#fbb038', '#ec901f'], ['#ffc860', '#f59f2a', '#df7c17'], ['#f6b14a', '#e6871f', '#c46611'], ['#e89e3c', '#d27619', '#af580e']], edge: '#a04c0c', drop: 'rgba(186,70,4,0.42)' };

// はしの ほそい つむ形の はば（t = えの がわ → 先）
const goyaProf = (t) => table([[0, 0.12], [0.04, 0.26], [0.1, 0.5], [0.2, 0.78], [0.32, 0.95], [0.46, 1], [0.6, 0.95], [0.74, 0.76], [0.85, 0.5], [0.93, 0.27], [1, 0.07]], t);

// 実の おもての 点。axis = えの がわ → 先の 芯、W = はば。f(t, phi, h) = [x, y, こちらを むく ぐあい]（phi = 0 が 正面、h = おもてから 出る 高さ）
function spindle(axis, W, prof) {
  const N = 40;
  const c = resample(axis, N + 1);
  const f = (t, phi, h = 0) => {
    const x = Math.max(0, Math.min(1, t)) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const [px, py] = mixPt(c[i], c[i + 1], x - i);
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(N, i + 2)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const r = ((W / 2) * prof(t) + h) * Math.sin(phi);
    return [px - ((b[1] - a[1]) / l) * r, py + ((b[0] - a[0]) / l) * r, Math.cos(phi), Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  return f;
}

// 芯を ちょうど len の 長さに そろえる（さけた 実の 上の 部分が、1まいめの 実と 同じ 形・同じ こぶの ならびに なる ように）
function fitLen(axis, len) {
  const c = resample(axis, 80);
  const step = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]);
  const x = Math.min(78.99, len / step);
  const i = Math.floor(x);
  return [...c.slice(0, i + 1), mixPt(c[i], c[i + 1], x - i)];
}

// 実 1つ。split = さけた 実の かたがわ（{ upTo: どこまで 描くか, keep: 見える 点か（見えない こぶは 描かない） }。さけ目から 下は 皮 1まい ぶんなので ほそく する）
function goyaFruit(ctx, axis, W, seed, tone, split = null) {
  const q = seeded(seed);
  const upTo = split?.upTo ?? 1;
  const f = spindle(axis, W, split ? (t) => goyaProf(t) * (1 - 0.42 * Math.max(0, Math.min(1, (t - 0.42) / 0.26))) : goyaProf);
  const len = axis.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - axis[i - 1][0], p[1] - axis[i - 1][1]) : 0), 0);
  const side = (sg) => Array.from({ length: 21 }, (_, i) => f((i / 20) * upTo, (sg * PI) / 2).slice(0, 2));
  // phi の + は 芯の 進む むきの 左がわ（下へ さがる 実では 右）では なく 画面で はかる: f(…, -PI/2) と くらべて 左上の がわを さがす
  const [L, R] = [side(1), side(-1)];
  const litSg = L[10][0] < R[10][0] ? 1 : -1;
  const body = [...L, ...R.reverse()];
  const [a, b] = [f(0.3, (litSg * PI) / 2), f(0.3, (-litSg * PI) / 2)];
  // こぶの ならび
  const list = [];
  const put = (t, phi, ra, rb, h) => {
    if (t > upTo + 0.01) return;
    const c = Math.cos(phi);
    if (c < -0.32) return;
    list.push({ t, phi, ra, rb, h, c });
  };
  const rows = 10;
  for (let k = 0; k < rows; k++) {
    const phi0 = ((k + 0.32) / rows) * TAU;
    const big = k % 2 === 0;
    let t = 0.055 + q() * 0.04;
    while (t < 0.965) {
      const g = goyaProf(t);
      const s = W * (big ? 0.118 : 0.08) * (0.42 + 0.62 * g) * (0.78 + q() * 0.46);
      const long = big ? 1.25 + q() * 1.15 : 1.1 + q() * 0.9;
      put(t, phi0 + (q() - 0.5) * 0.2 + 0.1 * Math.sin(t * 7 + k), s * long, s, s * 1.15);
      t += (s * long * (big ? 1.3 + q() * 0.35 : 1.5 + q() * 0.6)) / len; // うねの 上の こぶは すこし かさねて つなげる
    }
  }
  // あいだを うめる 小さな つぶ
  // （ならびは 黄金比で ずらす。きめうちの 乱数を そのまま 2つ 使うと、かたまりと すきまが できる）
  for (let i = 0; i < 300; i++) {
    const t = 0.03 + ((i + 0.5) / 300) * 0.94;
    const g = goyaProf(t);
    const s = W * (0.026 + q() * 0.034) * (0.5 + 0.6 * g);
    const phi = (i * 2.39996 + q() * 0.5) % TAU;
    if (q() < g + 0.15) put(t, phi, s * (1 + q() * 0.4), s, s * 0.6);
  }
  // 小さい つぶ → 大きい こぶ、ふち → 正面の じゅん
  list.sort((m, n) => (m.ra > W * 0.06 ? 1 : 0) - (n.ra > W * 0.06 ? 1 : 0) || m.c - n.c);
  const out = [];
  for (const { t, phi, ra: ra0, rb, h, c } of list) {
    let ra = ra0;
    const p = f(t, phi, h * 0.5);
    const seen = !split || split.keep(p);
    // ふちの こぶは 横から 見て いるので、まるく 外へ でっぱる（ひらたい だ円を かさねると うろこに 見える）
    const rim = Math.max(0, 0.55 - Math.abs(c)) / 0.55;
    const wide = rb * Math.max(0.62, c);
    ra *= 1 - 0.26 * rim;
    // 小さな つぶは まるで たりる（数が おおいので、曲線の 形に すると おそい）
    if (ra0 <= W * 0.06) {
      if (seen) out.push({ p, r: rb, s: Math.sin(phi) * litSg, c, big: false });
      continue;
    }
    const n = 7;
    const k0 = q() * TAU;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const u = k0 + (i / n) * TAU;
      const j = 0.84 + q() * 0.3;
      pts.push([Math.cos(u) * ra * j, Math.sin(u) * wide * j]);
    }
    if (seen) out.push({ t, p, pts: place(pts, p[0], p[1], p[3]), r: Math.max(ra, wide), s: Math.sin(phi) * litSg, c, big: true });
  }
  // ふちの 線: こぶの 形ごと すこし 太らせて 先に 描く → いぼが りんかくを やぶって 見える
  shape(ctx, body, tone.edge, tone.edge, 0.9);
  const outer = out.filter((o) => o.c < 0.6);
  multi(ctx, outer.filter((o) => o.big).map((o) => o.pts), tone.edge, tone.edge, 0.9);
  dotsOf(ctx, outer.filter((o) => !o.big).map((o) => [o.p[0], o.p[1], o.r + 0.45]), tone.edge);
  shape(ctx, body, lgrad(ctx, a[0], a[1], b[0], b[1], tone.ground));
  // こぶの 列の 下の うね（こぶは うねの 上に ならび、根もとで つながって いる。うねが ないと あわや しずくを はりつけた ように 見える）
  const ridge = [[], [], []];
  for (let k = 0; k < rows; k++) {
    const phi0 = ((k + 0.32) / rows) * TAU;
    if (Math.cos(phi0) < 0.1) continue;
    const w = k % 2 ? 0.15 : 0.28;
    const at = (t, d) => f(t, phi0 + 0.1 * Math.sin(t * 7 + k) + d * (0.8 + 0.3 * Math.sin(t * 23 + k * 2))).slice(0, 2);
    const ts = Array.from({ length: 13 }, (_, i) => 0.04 + (i / 12) * 0.92 * upTo);
    const s = Math.sin(phi0) * litSg;
    ridge[s > 0.3 ? 0 : s > -0.4 ? 1 : 2].push([...ts.map((t) => at(t, -w)), ...ts.reverse().map((t) => at(t, w))]);
  }
  ctx.globalAlpha = 0.95;
  ridge.forEach((l, g) => multi(ctx, l, tone.bump[g][1]));
  ctx.globalAlpha = 1;
  // 小さな つぶは 光・かげの 4つに まとめて ぬる
  const small = [[], [], [], []];
  const tips = [[], [], [], []];
  for (const o of out) {
    if (o.big) continue;
    const g = o.s > 0.25 ? 0 : o.s > -0.4 ? 1 : o.s > -0.8 ? 2 : 3;
    small[g].push([o.p[0], o.p[1], o.r]);
    tips[g].push([o.p[0] - o.r * 0.24, o.p[1] - o.r * 0.24, o.r * 0.36]);
  }
  small.forEach((s, g) => { dotsOf(ctx, s, tone.bump[g][1]); ctx.globalAlpha = 0.6; dotsOf(ctx, tips[g], tone.bump[g][0]); ctx.globalAlpha = 1; }); // 光が つよいと 水の しずくに 見える
  // 根もとの かげは まとめて さきに みぞへ おとす（こぶと 同じ 形を ずらす。まるで かくと、たてに ながい こぶの 両がわに よごれの ような わが 出た）
  multi(ctx, out.filter((o) => o.big && o.c > 0.4 && o.s > -0.6 && o.t < 0.9).map((o) => o.pts.map(([u, v]) => [u + o.r * 0.2, v + o.r * 0.24])), tone.drop);
  // 大きな こぶ（1つずつ 左上に 光、右下に かげ）
  for (const o of out) {
    if (!o.big) continue;
    const g = o.s > 0.3 ? 0 : o.s > -0.35 ? 1 : o.s > -0.8 ? 2 : 3;
    const [x, y] = o.p;
    // 光は こぶの まんなかより すこし 左上から はじまり、ふちは 地の 色に とける（つよい 白い 点を のせると 水の しずくに 見える）
    shape(ctx, o.pts, rgrad(ctx, x - o.r * 0.22, y - o.r * 0.32, o.r * 1.32, tone.bump[g]));
  }
  return f;
}

// 花（きいろい 5まい。花びらは はなれて 見える）と、とちゅうに まるい 苞の つく ほそい ながい え
function goyaFlower(ctx, stem, bractAt, r, seed) {
  const S = petiole(ctx, stem, 1.15, { round: false, edgeW: 0.34 });
  const [bx, by] = S.c[bractAt];
  // 苞: えを かかえる 小さな まるい は
  const leafy = (list) => place(list, bx - 0.4, by, -0.25, 6);
  shape(ctx, leafy([[0, 0, 1], [-0.12, -0.3], [0.12, -0.56], [0.5, -0.56], [0.84, -0.3], [1.06, 0.04, 1], [0.8, 0.32], [0.42, 0.5], [0.06, 0.44], [-0.1, 0.22]]), lgrad(ctx, bx, by - 3, bx + 5, by + 3, ['#bfe084', '#74aa46']), '#33611f', 0.34);
  lines(ctx, [[[0, 0], [0.5, -0.02], [0.96, 0.03]], [[0.1, 0], [0.34, -0.24], [0.5, -0.42]], [[0.1, 0], [0.4, 0.22], [0.56, 0.36]]].map(leafy), 'rgba(236,248,204,0.8)', 0.3);
  const [x, y] = S.c[S.c.length - 1];
  bloom(ctx, x, y, r, {
    rot: -PI / 2 + 0.12, squash: 0.94, tilt: 0.3, wide: 0.74, crimp: 0.035, pos: 0.6, base: 0.34, seed, notch: 0.07,
    tones: ['#f2a81c', '#f9cf30', '#fbdc4a', '#fce66e'], edge: '#b07c08', vein: 'rgba(196,128,6,0.5)', dark: '186,96,0',
  });
  // まんなか: おしべの オレンジの かたまり
  const q = seeded(seed + 1);
  for (let i = 0; i < 6; i++) disc(ctx, x + Math.cos(i * 1.05) * r * 0.13, y + Math.sin(i * 1.05) * r * 0.12, r * (0.09 + q() * 0.03), i % 2 ? '#f09a18' : '#e2820e', '#a85c06', 0.25);
  disc(ctx, x, y, r * 0.08, '#c8d85a', '#7a8a20', 0.25);
}

// つる・は・花（1まいめと 2まいめで 同じ）。ripe = 実が じゅくした ところ
function goyaVine(ctx, fruits) {
  const lf = (node, base, ang, R, tone, seed, o = {}) => {
    const m = mixPt(node, base, 0.5);
    petiole(ctx, [node, [m[0] + (base[1] - node[1]) * 0.12, m[1] - (base[0] - node[0]) * 0.12], base], 1.5);
    vineLeaf(ctx, base[0], base[1], ang, R, { ...GOYA_LEAF, tone: GOYA_TONE[tone], seed, ...o });
  };
  // うしろの は
  lf([22, -39], [31, -47], -0.42, 33, 1, 21, { up: 0.86 });
  lf([-14, -44], [-24, -53], -2.72, 32, 1, 22, { down: 0.9 });
  // まきひげは はの 切れこみに かさねない（すきまから のぞくと イモムシに 見え、かげの 絵で 切れこみが うまる）
  tendril(ctx, -12, -44, -1.15, { lead: 13, loops: 2.3, r: 2.5, turn: 1, w: 1.1 });
  tendril(ctx, 68, -24, 0.1, { lead: 8, loops: 2.2, r: 2.3, turn: -1, w: 1 });
  fruits();
  // つる
  const S = vine(ctx, [[-82, -27], [-64, -33], [-46, -36], [-30, -41], [-14, -44], [4, -42], [22, -39], [42, -35], [56, -30], [69, -23]], [3.2, 3, 3.5, 2.8, 3.4, 2.7, 3.2, 2.5, 2.6, 1.2], { n: 48 });
  hairs(ctx, S, 0.8, 'rgba(70,110,50,0.6)', 23, 2);
  cutEnd(ctx, S, ['#e2eebc', '#9cbc64'], VINE_EDGE);
  // 手前の は（左。実の 高さまで さがる）と 花
  lf([-46, -36], [-54, -24], 2.05, 37, 0, 24, { down: 0.92 });
  lf([57, -29.6], [65, -39], -0.62, 20, 2, 25, { down: 0.84 });
  goyaFlower(ctx, [[42, -35], [49, -22], [56, -6], [61, 8], [60, 19]], 5, 11, 26);
}

const goyaStalk = (ctx, pts) => vine(ctx, pts, [2, 1.6, 1.9, 2.6], { n: 14, fill: ['#a8cc6c', '#6c9c42', '#4a7830'] });

const bitterMelon = {
  group: 'gourd', level: 2, similar: ['cucumber', 'bellPepper', 'calabash'],
  box: [-87, -80, 90, 64],
  draw(ctx) {
    goyaVine(ctx, () => {
      goyaStalk(ctx, [[25, -38.5], [31, -30], [31, -20], [29, -13]]);
      goyaFruit(ctx, [[29, -14], [28, 6], [30, 26], [34, 42]], 17.5, 31, GOYA_GREEN);
      goyaStalk(ctx, [[-14, -44], [-9, -34], [-10, -24], [-12, -16]]);
      goyaFruit(ctx, [[-12, -17], [-14, 10], [-13, 38], [-8, 62]], 24, 32, GOYA_GREEN);
    });
  },
};

// ---- 2まいめ: じゅくして さけた 実 ----
// 先の ほうから 3つに さけて、中の うすい きいろの かべと、赤い ゼリーの ような 皮に つつまれた 種が 見える。
// 皮 3まいを ほそく 大きく ひろげると、名前なしの テストで「タコや イカの あし・あいた 口・むいた バナナ・エビ」に 見えた →
//   つむ形の りんかくを のこし（こぶの ある 皮が 左右に ひろい まま）、まえの さけ目を たてに ながく あけて、種を たてに ならべる。はしだけが すこし そる。
// ぜんぶ オレンジだと ゴーヤと 気づきにくいので、小さい 実は まだ みどりの ままに する（1まいめと 同じ）。
// きずに 見えない ように、赤は 種の つぶだけに つけ（中の かべは きいろ）、しずくや ぬれた 線は 描かない

// さけた 皮 1まい（うちがわを こちらに 見せる 帯）。うらの いぼが 両がわの ふちから のぞく
function goyaValve(ctx, spine, widths, seed, shadeFrom, bare = null) {
  const q = seeded(seed);
  const S = stalk(ctx, spine, widths, '#e9962a', '#a04c0c', 0.5, 30);
  const knobs = [];
  // （同じ 大きさの 玉を ならべると レースの ふちかざりに 見えるので、大きさと 間を ばらばらに。bare = さけ目の がわ。そこは すこしだけ）
  for (const e of [S.up, S.down]) {
    for (let i = 7; i < 29; i += 1 + Math.floor(q() * 2.4)) {
      const w = Math.hypot(S.up[i][0] - S.down[i][0], S.up[i][1] - S.down[i][1]);
      if (S[bare] === e && q() < 0.55) continue;
      const r = (0.6 + q() * q() * 2.3) * Math.min(1, w / 9);
      const p = mixPt(e[i], S.c[i], 0.02 + (r * 1.5) / w); // はんぶん いじょう 皮に うめる（まるく 出すと タコの 吸ばんに 見えた）
      knobs.push([p[0], p[1], r + 0.7]);
    }
  }
  dotsOf(ctx, knobs.map(([x, y, r]) => [x, y, r + 0.42]), '#a04c0c');
  dotsOf(ctx, knobs, '#ee9a28');
  dotsOf(ctx, knobs.map(([x, y, r]) => [x - r * 0.2, y - r * 0.24, r * 0.5]), '#f6b248');
  // うちがわ（やわらかい うすい きいろ。ふちは 皮の 色が すける）
  const inner = [];
  for (let i = 0; i < 28; i++) inner.push(mixPt(S.up[i], S.c[i], 0.1 + q() * 0.05));
  inner.push(S.c[28]);
  for (let i = 27; i >= 0; i--) inner.push(mixPt(S.down[i], S.c[i], 0.1 + q() * 0.05));
  const [a, b] = [S.up[15], S.down[15]];
  shape(ctx, inner, lgrad(ctx, a[0], a[1], b[0], b[1], ['#f8bf58', '#ffe7a8', '#fff0c0', '#fbcf74', '#f0a840']), 'rgba(190,100,20,0.55)', 0.3);
  within(ctx, inner, () => {
    // たての ごく うすい すじと、つけねの がわの かげ
    const g = [];
    for (const v of [0.3, 0.5, 0.68]) g.push([3, 9, 15, 21, 26].map((i) => mixPt(S.up[i], S.down[i], v + (q() - 0.5) * 0.06)));
    lines(ctx, g, 'rgba(226,150,50,0.4)', 0.5, 'butt');
    glow(ctx, shadeFrom[0], shadeFrom[1], shadeFrom[2], shadeFrom[2], '150,66,6', 0.7);
  });
  return S;
}

// 赤い つぶ（種を つつむ やわらかい 皮。ひらたい だ円で、おもてに ゆるい しわ）
function goyaSeed(ctx, x, y, ang, s, seed) {
  const q = seeded(seed);
  const base = [[-1, 0.02], [-0.78, -0.5], [-0.3, -0.7], [0.2, -0.66], [0.72, -0.48], [1.02, -0.08], [0.86, 0.42], [0.34, 0.66], [-0.24, 0.68], [-0.76, 0.46]];
  const pts = place(base.map(([a, b]) => [a * (0.94 + q() * 0.14), b * (0.92 + q() * 0.18)]), x, y, ang, s);
  shape(ctx, pts.map(([a, b]) => [a + s * 0.12, b + s * 0.2]), 'rgba(150,70,10,0.35)');
  shape(ctx, pts, rgrad(ctx, x - s * 0.3, y - s * 0.36, s * 1.6, ['#f2604a', '#d92c2a', '#b81822', '#8a0f1c']), '#7a0e18', 0.36);
  within(ctx, pts, () => {
    lines(ctx, [[[-0.5, 0.1], [-0.1, 0.3], [0.4, 0.22]], [[0.1, -0.36], [0.5, -0.2], [0.72, 0.1]]].map((l) => place(l, x, y, ang, s)), 'rgba(110,6,18,0.45)', s * 0.13);
    glow(ctx, x - s * 0.3, y - s * 0.32, s * 0.42, s * 0.24, '255,224,206', 0.85);
    glow(ctx, x + s * 0.3, y + s * 0.4, s * 0.4, s * 0.2, '255,130,100', 0.4);
  });
}

function goyaRipe(ctx) {
  goyaVine(ctx, () => {
    goyaStalk(ctx, [[25, -38.5], [31, -30], [31, -20], [29, -13]]);
    goyaFruit(ctx, [[29, -14], [28, 6], [30, 26], [34, 42]], 17.5, 31, GOYA_GREEN);
    goyaStalk(ctx, [[-14, -44], [-9, -34], [-10, -24], [-12, -16]]);
    // むこうの 皮 1まい（うちがわが 見える）と、種の 2れつ。種は かべに ついて いるので、さけ目の ふちへ すこし もぐらせる
    goyaValve(ctx, [[-14, 6], [-13, 20], [-11.6, 36], [-10.4, 50], [-8.4, 62.6]], [12, 21, 25, 18, 3], 41, [-14, 8, 12]);
    SEEDS_RIPE.forEach(([x, y, a, s], i) => goyaSeed(ctx, x, y, a, s, 51 + i));
    // 左右の 皮: 上の 3わりは 1まいめと 同じ つむ形、そこから 下が さけ目の 左右へ わかれる。
    // 左は みじかく 外へ まき、右は 長く さがる（左右を そろえて すその ように ひろげると ロケットの はねに 見えた）。
    // 左を 上で おわらせる ので、いちばん 下の 種が 左の よこから 見え、しるしの 線が 皮を またがない
    const top = [-14, 4, 1];
    const left = [top, [-15.8, 13], [-18.6, 22.6], [-23, 32], [-29, 38.6], [-35.4, 40.8, 1]];
    const right = [top, [-11, 13], [-7, 23], [-3.8, 34], [-0.6, 45], [5.6, 56, 1]];
    const half = (len, axis, keep) => goyaFruit(ctx, fitLen(axis, len), 24, 32, GOYA_RIPE, { upTo: 0.95, keep });
    within(ctx, [[-60, -30, 1], [-13.6, -30, 1], ...left, [-60, 40, 1]], () => half(68, [[-12, -17], [-13.8, 4], [-16.8, 16], [-22, 27], [-29, 35.4], [-38, 38.6], [-46, 36]], ([x, y]) => x < -10 - y * 0.12 && y < 47));
    within(ctx, [[40, -30, 1], [-14, -30, 1], ...right, [14, 70, 1], [40, 70, 1]], () => half(81, [[-12, -17], [-13.8, 4], [-10.8, 17], [-5, 29], [-0.6, 40], [4.6, 50], [12, 58]], ([x, y]) => x > -18 + Math.max(0, y) * 0.16 && x < 13));
    // さけ目の ふち: うすい きいろの 皮の あつみ（下へ いくほど ひろく めくれる）
    for (const l of [left, right]) {
      const c = resample(l, 24);
      stalk(ctx, c, [0.4, 2.3, 3.3, 3.5, 0.8], '#a04c0c', null, 0, 24);
      stalk(ctx, c, [0.2, 1.6, 2.6, 2.8, 0.4], ['#fff0c0', '#fbd68a', '#f2b254'], null, 0, 24);
    }
  });
}
// じゅくした 実の 種 [x, y, むき, 大きさ]。右と 左を たがいちがいに、むきと 大きさを ばらばらに
const SEEDS_RIPE = [[-13.6, 15.6, 1.5, 3.4], [-16.6, 23, 1.75, 4.1], [-9.8, 27, 1.2, 4], [-17.2, 33, 1.4, 4.6], [-7.6, 37.4, 1.05, 4.6], [-15.6, 43, 1.9, 4.4], [-6.6, 47.2, 1.5, 4.1], [-13, 52.6, 1.2, 4.2]];

// ---------- メロン（あみめの ある メロン） ----------
// 温室の ように たてに のびる つる。よこの みじかい えだ（先に は 1まい）から ふとい えで まっすぐ さがるので、上が T字に なる。
// まるい 実だけだと かげが スイカと 同じに なる。T字の まわりは あけて、はは 左と 上と 右はしに よける。
// み: ほぼ まんまる（たて 14.5 × よこ 13.9 の はかった 例）。うすい 灰みどりの 皮に、もりあがった 白っぽい あみめ（皮の ひびが ふさがった あと）。
//   あみは 六角形を きれいに ならべると 毛糸玉や サッカーボール、えだ分かれする 線だと キャベツの 脈に 見える →
//   玉の おもてに ふぞろいな 点を まいて、いちばん ちかい 点ごとの なわばり（ボロノイ図）を あみの 目に する。大きさは ばらばらで、かならず とじた 目に なる。
//   線を ひくのでは なく、白っぽい 地に「目」（みどりの 皮）を すこし 小さく して ぬる（何百本も 線を ひくより ずっと はやく、線の 太さも しぜんに かわる）

const MELON_ENV = [[0, 1], [0.32, 0.93], [0.55, 0.88], [0.86, 0.95], [1.15, 0.84], [1.42, 0.78], [1.68, 0.8], [2, 0.7], [2.4, 0.6], [2.7, 0.46], [2.9, 0.32]];
const MELON_LEAF = {
  half: roundish(MELON_ENV, 17, 0.055, 2.86, false),
  veins: webVeins(MELON_ENV, [[0, [0.22, 0.42, 0.6, 0.77]], [0.84, [0.26, 0.48, 0.7]], [1.66, [0.34, 0.62]], [2.42, [0.44]]]),
  edge: '#37602c', subW: 0.4, vein: '226,240,190', puff: 0.1,
};
const MELON_TONE = [['#a6c878', '#76a352', '#527f3e'], ['#8db566', '#629149', '#456f38'], ['#bcd688', '#8cb35e', '#649148']];

// 玉の おもての あみの 目（いつも 同じ なので 1回だけ 計算する）。目 = 玉の 上の 点の ならび
let melonNet = null;
function makeNet(count, seed) {
  const q = seeded(seed);
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mixV = (a, b, t) => a.map((c, i) => lerp(c, b[i], t));
  const gap = Math.sqrt((4 * PI) / count);
  // 点: らせんに まいてから ばらばらに ずらす。えの まわり（z = 1）と おしりは 目を こまかく、まんなかは ところどころ 点を ぬいて 大きな 目に する
  // （どこも 同じ こまかさだと、もようの ついた まるい 板や 毛糸玉に 見えた）
  const pts = [];
  for (let i = 0; i < count; i++) {
    const z0 = 1 - ((i + 0.5) / count) * 2;
    const z = 0.42 * z0 + 0.58 * Math.sin((z0 * PI) / 2);
    if (Math.abs(z) < 0.72 && q() < 0.17) continue;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - z * z);
    pts.push(unit([Math.cos(a) * r + (q() - 0.5) * gap * 0.95, Math.sin(a) * r + (q() - 0.5) * gap * 0.95, z + (q() - 0.5) * gap * 0.7]));
  }
  // 線の よれ（場所で きまる ずれ なので、となりの 線との つなぎめは はなれない）
  const wob = (v) => unit([v[0] + 0.02 * Math.sin(v[1] * 31 + v[2] * 17), v[1] + 0.02 * Math.sin(v[2] * 29 + v[0] * 19), v[2] + 0.02 * Math.sin(v[0] * 37 + v[1] * 23)]);
  const cells = [];
  pts.forEach((p, i) => {
    const u = unit(cross(p, Math.abs(p[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const v = cross(p, u);
    let poly = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => ({ a: a * gap, b: b * gap, j: -1 }));
    pts.forEach((o, j) => {
      if (j === i || dot(p, o) < Math.cos(gap * 4)) return;
      const d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
      const [k0, ka, kb] = [dot(p, d), dot(u, d), dot(v, d)];
      const f = (m) => k0 + m.a * ka + m.b * kb;
      const next = [];
      poly.forEach((m, k) => { // m.j = m から つぎの かどへの 辺を 作った あいて
        const w = poly[(k + 1) % poly.length];
        const [fm, fw] = [f(m), f(w)];
        const t = fm / (fm - fw);
        const x = { a: lerp(m.a, w.a, t), b: lerp(m.b, w.b, t) };
        if (fm >= 0) next.push(m);
        if (fm >= 0 && fw < 0) next.push({ ...x, j });
        else if (fm < 0 && fw >= 0) next.push({ ...x, j: m.j });
      });
      poly = next;
    });
    // 目を ふちから 内がわへ ちぢめる。ちぢめる 量は 場所で きまる なみ なので、線の 太さが つながりながら かわる
    const at = (a, b) => [0, 1, 2].map((c) => p[c] + a * u[c] + b * v[c]);
    const [ca, cb] = [0, 1].map((c) => poly.reduce((t, m) => t + (c ? m.b : m.a), 0) / poly.length);
    const rim = [];
    poly.forEach((m, k) => { // かどを おとして 丸みを つける（曲線に すると 数が おおくて おそい）
      const w = poly[(k + 1) % poly.length];
      for (const t of Math.hypot(w.a - m.a, w.b - m.b) < gap * 0.3 ? [0.5] : [0.24, 0.76]) rim.push([lerp(m.a, w.a, t), lerp(m.b, w.b, t)]);
    });
    const cell = rim.map(([a, b]) => {
      const e = unit(at(a, b));
      const wide = gap * (0.115 + 0.03 * Math.sin(e[1] * 23 + e[0] * 11 + e[2] * 17) + 0.15 * Math.max(0, Math.sin(e[0] * 5 + e[1] * 4 + Math.sin(e[2] * 6) * 1.4)) ** 6);
      const l = Math.hypot(a - ca, b - cb) || 1;
      const f = Math.max(0.25, 1 - wide / l);
      return wob(unit(at(ca + (a - ca) * f, cb + (b - cb) * f)));
    });
    // とちゅうで とまった 細い ひび（目の 中へ のびる みじかい えだ）。どの 目も きれいに とじて いると、タイルや てまりに 見えた
    if (q() < 0.42) {
      const n = cell.length;
      const k = Math.floor(q() * n);
      const [a, b, far] = [cell[k], cell[(k + 1) % n], cell[(k + Math.floor(n / 2)) % n]];
      const t = 0.42 + q() * 0.3;
      cell.spur = [mixV(a, b, 0.2), mixV(mixV(a, b, 0.5), mixV(far, b, 0.2), t), mixV(a, b, 0.62)];
    }
    cells.push(cell);
  });
  return cells;
}

// 実の おもて。(cx, cy) 中心、R = よこの はんけい、ry = たて、pitch = 上を こちらへ たおす かくど、turn = よこに まわす かくど
// hidden(x, y) = 手前の ものに かくれて 見えない ところ（描かずに すませる）
// lump = りんかくの ゆがみ（まんまるだと ボールに 見えた。えの がわの かたを すこし ほそく、下を どっしり。切り口に あわせる ときは 0）
function melonRind(ctx, cx, cy, R, ry, pitch, turn = 0, hidden = null, lump = 0) {
  melonNet ??= makeNet(620, 71);
  const [sp, cp, st, ct] = [Math.sin(pitch), Math.cos(pitch), Math.sin(turn), Math.cos(turn)];
  const bend = (y) => 1 + lump * (y - 0.6 * y * y);
  const P = ([a, b, c]) => {
    const [x, z] = [a * ct + b * st, b * ct - a * st];
    const y = z * sp - c * cp;
    return [cx + x * R * bend(y) + lump * R * 0.5 * y * y, cy + y * ry, z * cp + c * sp];
  };
  const body = ell(cx, cy, R, ry, 30).map(([x, y]) => { const v = (y - cy) / ry; return [cx + (x - cx) * bend(v) + lump * R * 0.5 * v * v, y]; });
  shape(ctx, body, rgrad(ctx, cx - R * 0.36, cy - ry * 0.4, R * 1.5, ['#faf5e0', '#ece6cb', '#dfd8b8', '#c9c29e'], cx, cy), '#55693c', 0.55);
  within(ctx, body, () => {
    const cells = [];
    const spurs = [];
    const lips = [[], []];
    for (const c of melonNet) {
      const l = c.map(P);
      const z = l.reduce((t, p) => t + p[2], 0) / l.length;
      if (z < 0.04 || hidden?.(l[0][0], l[0][1])) continue;
      const d = 0.35 + 0.35 * z;
      cells.push(l);
      if (c.spur && z > 0.2) spurs.push(c.spur.map(P));
      lips[0].push(l.map(([x, y]) => [x + d, y + d * 1.2])); // あみの 右下の ふちの 光（光は 目の 右下の かべに あたる）
      lips[1].push(l.map(([x, y]) => [x + d * 0.5, y + d * 0.62]));
    }
    facets(ctx, lips[0], 'rgba(255,254,242,0.85)');
    facets(ctx, cells, '#6b8049'); // 左上の あみの ふちが 皮に おとす かげ
    facets(ctx, lips[1], rgrad(ctx, cx - R * 0.38, cy - ry * 0.42, R * 1.55, ['#cbdba0', '#b2c684', '#9ab46e', '#7c9a5a', '#5f7d48'], cx, cy));
    facets(ctx, spurs.map((l) => l.map(([x, y]) => [x - 0.2, y - 0.25])), 'rgba(84,104,54,0.7)');
    facets(ctx, spurs, '#e4ddc0');
    // あみも 皮も いっしょに くらく する（あみだけ 白い ままだと 玉が たいらに 見えた）
    edgeShade(ctx, cx - R * 0.26, cy - ry * 0.28, R, ry, '36,52,20', 0.7, 0.34, 1.42);
    edgeShade(ctx, cx - R * 0.08, cy - ry * 0.12, R, ry, '222,232,180', 0.36, 1, 1.16);
    glow(ctx, cx - R * 0.4, cy - ry * 0.44, R * 0.5, ry * 0.42, '255,255,240', 0.42);
  });
  return P([0, 0, 1]);
}

// 上の T字の たて（ふとい え）。つけねは 実の 上で ひろがり、ゆるい まるい 線で 皮に つく（先を そのまま おわらせると、とがった やじりの ように 見えた）。
// 上の はしは、あとから かく よこの えだに かくれて 1つに つながる
function melonStalk(ctx, from, to, seed) {
  const mid = mixPt(from, to, 0.5);
  const foot = [];
  for (let i = 0; i <= 8; i++) foot.push([to[0] + 6 - i * 1.5, to[1] + 1.5 * Math.sin((i / 8) * PI) - 0.7]);
  let S = null;
  within(ctx, [[to[0] - 9, from[1] - 6, 1], [to[0] + 9, from[1] - 6, 1], [to[0] + 9, to[1] - 0.7, 1], ...foot, [to[0] - 9, to[1] - 0.7, 1]], () => {
    S = vine(ctx, [from, [from[0] + 0.6, mid[1]], to, [to[0] + 0.3, to[1] + 5]], [4.4, 3.6, 3.6, 4.6, 7.4, 8], { n: 22, fill: ['#b6cb80', '#86a656', '#5c7d3a'], edge: '#3f5a28' });
    const g = [];
    for (const f of [0.18, 0.36, 0.56, 0.76]) g.push([1, 6, 11, 16, 21].map((i) => mixPt(S.up[i], S.down[i], f)));
    curves(ctx, g, 'rgba(60,84,34,0.45)', 0.4);
  });
  const w = 3.7;
  stroke(ctx, foot.filter(([x]) => Math.abs(x - to[0] - 0.1) < w), '#3f5a28', 0.42);
  S.c.length = S.up.length = S.down.length = 15; // 毛は 実の 上に 出さない
  hairs(ctx, S, 0.7, 'rgba(110,130,70,0.6)', seed, 2);
}

const MELON_FLOWER = { tones: ['#eda31a', '#f7c92e', '#fbd94a', '#fce36a'], edge: '#ab7808', vein: 'rgba(196,128,6,0.5)', dark: '180,96,0' };

function melonFlower(ctx, x, y, r, seed) {
  bloom(ctx, x, y, r, { rot: -1.3, squash: 0.92, tilt: 0.2, wide: 0.96, crimp: 0.03, base: 0.42, seed, nv: 4, ...MELON_FLOWER });
  // まんなかは くぼんで いて、おくに きみどりの めしべの 先が 3つ（まるい 玉を 置くと ボタンに 見えた）
  glow(ctx, x, y, r * 0.3, r * 0.28, '150,74,0', 0.75);
  const lobe = [[0.02, -0.05], [0.12, -0.09], [0.2, -0.05], [0.2, 0.05], [0.12, 0.09], [0.02, 0.05]];
  for (const a of [-2.3, 0.1, 1.9]) shape(ctx, place(lobe, x, y, a, r), '#c9cf5c', '#7d7c1c', 0.24);
}

const muskmelon = {
  group: 'gourd', level: 1, similar: ['watermelon', 'pumpkin', 'cabbage'],
  box: [-92, -90, 82, 70],
  draw(ctx) {
    const lf = (node, base, ang, R, tone, seed, o = {}) => {
      const m = mixPt(node, base, 0.55);
      const P = petiole(ctx, [node, [m[0] + (base[1] - node[1]) * 0.14, m[1] - (base[0] - node[0]) * 0.14], base], 2.1);
      hairs(ctx, P, 0.7, 'rgba(90,120,60,0.55)', seed + 40);
      vineLeaf(ctx, base[0], base[1], ang, R, { ...MELON_LEAF, tone: MELON_TONE[tone], seed, ...o });
    };
    tendril(ctx, -31, -48, -2.5, { lead: 10, loops: 2.4, r: 2.6, turn: 1, w: 1.15 });
    // み → え → よこの えだの じゅん（えを えだの 上に のせると、くぎで とめた せんたくばさみに 見えた）。
    // えだは みの おもさで すこし たわみ、えの つく 所は ふしに なって ふくらむ
    const top = melonRind(ctx, 17, 24.6, 31.8, 34.4, 0.3, 0, null, 0.075);
    glow(ctx, top[0], top[1] + 0.6, 6.4, 3.2, '70,92,40', 0.7);
    melonStalk(ctx, [16, -29], [top[0], top[1] + 0.4], 88);
    vine(ctx, [[-29, -27], [-8, -30.4], [16, -30], [38, -35]], [3.6, 3.1, 3, 3.3, 5, 3.2, 2.4], { n: 36 });
    glow(ctx, 16, -27.6, 3.4, 1.6, '50,80,30', 0.4);
    // ひだりの 2まいは たての つるより さきに かく（あとから のせると、えの まるい はしが つるに うった くいに 見えた）
    lf([-31, -10], [-57, -26], -2.62, 30, 1, 85, { down: 0.92 });
    lf([-30.6, 33], [-61, 22], 2.62, 32, 0, 86, { up: 0.94 });
    // たての つる（ふしで すこし おれまがる）
    const S = vine(ctx, [[-26, 66], [-27, 44], [-31, 24], [-28, 6], [-32, -10], [-29, -28], [-32, -46], [-29, -60], [-35, -73]], [5, 4.4, 5, 4, 4.8, 3.9, 4.3, 3.2, 1.8], { n: 54 });
    hairs(ctx, S, 1, 'rgba(90,120,60,0.6)', 84);
    cutEnd(ctx, S, ['#e2eebc', '#9cbc64'], VINE_EDGE);
    // はの えは ながく、つるから はなれて ひらく（みじかい えだと、大きな はが つるに はりついた ように 見えた）
    lf([-30, -58], [-10, -69], -0.42, 25, 2, 82, { up: 0.92 });
    // 花（よこの えだの はの わきから。くきの 下の はしに よせると、かげの 絵で くきと くっついて かたまりに なった）
    petiole(ctx, [[37, -34.8], [33, -42], [25.4, -50.4]], 1.5);
    melonFlower(ctx, 23.6, -53.4, 8.5, 83);
    vineLeaf(ctx, -35, -72, -2.3, 10, { ...MELON_LEAF, tone: MELON_TONE[2], seed: 81, down: 0.6, subW: 0.25 });
    lf([36, -34.6], [47, -40], -0.3, 31, 0, 87, { up: 0.9 });
  },
};

// ---- 2まいめ: たてに 半分に 切った ところ ----
// 上の T字は のこす（1まいめと 同じ メロンだと わかる ように）。むこうに もう 半分（あみめの がわ）。
// 種は まんなかの くぼみだけに あつめる（かじつに ちらすと スイカ）。くぼみは 手前の ふちに かげを つけて へこませる
function melonCut(ctx) {
  const q = seeded(91);
  soilShadow(ctx, -66, 74, 47.6, 4);
  // もう 半分（うしろ。あみめの おもて）
  const [cx, cy, R, H] = [-24, 6, 41, 42];
  const behind = (x, y) => Math.hypot((x - cx) / R, (y - cy) / H) < 0.9;
  melonRind(ctx, 35, 8, 38, 38.6, 0.1, 2.2, behind);
  // 皮の おもて（切り口の むこうに すこし 見える。みじかい 線を ふちに ならべると まつげに 見えたので、あみめの 玉を そのまま ずらして のぞかせる）
  melonRind(ctx, cx + 5, cy, R * 0.99, H * 0.995, 0.1, 0.6, behind);
  melonStalk(ctx, [cx + 1, cy - H - 17], [cx + 0.6, cy - H + 1.6], 92);
  const T = vine(ctx, [[cx - 19, cy - H - 15.4], [cx, cy - H - 17.6], [cx + 21, cy - H - 19.6]], [3.6, 4, 3.4], { n: 20 });
  cutEnd(ctx, T, ['#e2eebc', '#9cbc64'], VINE_EDGE);
  cutEnd(ctx, T, ['#e2eebc', '#9cbc64'], VINE_EDGE, 1);
  // 切り口: 皮（みどりの ほそい わ）→ うすみどりの かじつ → 中へ いくほど きいろっぽく
  const ring = (k, wob = 0.004) => ell(cx, cy, R * k, H * k, 34).map(([x, y]) => [cx + (x - cx) * (1 + (q() - 0.5) * wob * 2), cy + (y - cy) * (1 + (q() - 0.5) * wob * 2)]);
  shape(ctx, ring(1), '#d8d2ac', '#6b7a48', 0.5);
  shape(ctx, ring(0.977), '#7fa354');
  const flesh = ring(0.95, 0.006);
  shape(ctx, flesh, rgrad(ctx, cx, cy, R * 0.98, ['#f2efb0', '#eaeda8', '#d9e99e', '#c3dd8a', '#a6cb70', '#8bb75a'], cx, cy, R * 0.3));
  within(ctx, flesh, () => {
    // みずみずしい むらと、そとへ むかう ごく うすい すじ
    const ray = [];
    for (let i = 0; i < 70; i++) {
      const a = q() * TAU;
      const [r0, r1] = [0.5 + q() * 0.2, 0.76 + q() * 0.16];
      ray.push(sliver([0, 0.4, 0.8, 1].map((t) => [cx + Math.cos(a + 0.02 * t) * R * lerp(r0, r1, t), cy + Math.sin(a + 0.02 * t) * H * lerp(r0, r1, t)]), 0, 0, 1.4));
    }
    facets(ctx, ray, 'rgba(255,255,226,0.13)');
    for (let i = 0; i < 9; i++) { const a = q() * TAU; glow(ctx, cx + Math.cos(a) * R * 0.7, cy + Math.sin(a) * H * 0.72, 6 + q() * 6, 5 + q() * 5, i % 2 ? '255,255,232' : '150,192,96', 0.2); }
    glow(ctx, cx - R * 0.5, cy - H * 0.56, R * 0.42, H * 0.34, '255,255,244', 0.4);
  });
  // まんなかの くぼみ（たてに ながい。上下は まるく。とがらせると ネコの 目や 口に 見えた）。かじつとの さかいは くっきり させず、きいろく とける
  const hollow = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    const k = 1 + 0.03 * Math.sin(a * 5 + 1) + (q() - 0.5) * 0.05;
    const c = Math.cos(a);
    hollow.push([cx + Math.sign(c) * Math.abs(c) ** 0.86 * R * 0.41 * k, cy + 1 + Math.sin(a) * H * 0.65 * k]);
  }
  for (const [w, al] of [[8.4, 0.14], [6.4, 0.16], [4.4, 0.2], [2.6, 0.26], [1.2, 0.3]]) shape(ctx, hollow, null, `rgba(250,226,138,${al})`, w);
  shape(ctx, hollow, rgrad(ctx, cx, cy + 2, H * 0.72, ['#eec078', '#eab765', '#f0c878', '#f6dc98', '#f9e8ac']));
  // 種: たての 4れつ。1れつの 中では 屋根の かわらの ように かさなり、とがった はしが まんなかを むく（1つずつ はなして ちらすと、さらに ならべた シールに 見えた）
  const COLS = [-0.29, -0.125, 0.13, 0.295];
  const rows = COLS.map((col, r) => {
    const sg = Math.sign(col);
    const inner = Math.abs(col) < 0.2;
    const n = inner ? 17 : 14;
    const list = [];
    for (let i = 0; i < n; i++) {
      const v = ((i + 0.5 + (q() - 0.5) * 0.5) / n) * 2 - 1;
      const x = cx + (col * Math.sqrt(1 - v * v * 0.8) + (q() - 0.5) * 0.045) * R + 0.8 * Math.sin(v * 5 + r * 2);
      list.push({ x, y: cy + 1 + v * H * (inner ? 0.57 : 0.47), a: (sg > 0 ? -0.3 : PI + 0.3) + sg * v * 0.95 + (q() - 0.5) * 0.7, l: 5.4 + q() * 1.5, fat: 0.92 + q() * 0.2, k: q() });
    }
    return list;
  });
  const drop = (d) => place([[0, 0, 1], [0.3, -0.2], [0.66, -0.25], [0.94, -0.14], [1, 0.02], [0.92, 0.17], [0.62, 0.25], [0.28, 0.19]].map(([u, v, c]) => [u, v * d.fat, ...(c ? [1] : [])]), d.x - Math.cos(d.a) * d.l * 0.5, d.y - Math.sin(d.a) * d.l * 0.5, d.a, d.l);
  // わたの すじ: 両はしが ほそい 帯。れつに そって たてに ながれる
  const strand = (x0, y0, len, w, bow) => sliver([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [x0 + bow * Math.sin(t * PI) + (q() - 0.5) * 1.1, y0 + len * t]), 0, 0, w);
  within(ctx, hollow, () => {
    // くぼみの かげ（左上の かべ）と、れつの 下の かげ
    glow(ctx, cx - R * 0.24, cy - H * 0.34, R * 0.3, H * 0.44, '176,104,30', 0.3);
    for (const l of rows) for (const w of [7, 4.6]) stroke(ctx, l.map((d) => [d.x + 0.6, d.y + 0.8]), 'rgba(176,104,34,0.16)', w);
    const under = [];
    for (let i = 0; i < 16; i++) under.push(strand(cx + (q() - 0.5) * R * 0.66, cy - H * (0.52 - q() * 0.5), H * (0.4 + q() * 0.3), 1.2 + q() * 1.6, (q() - 0.5) * 4));
    multi(ctx, under, 'rgba(255,240,188,0.5)');
  });
  const n = Math.max(...rows.map((l) => l.length));
  const tone = ['#e8d094', '#f1dfac', '#f7eac0'];
  for (let i = 0; i < n; i++) { // 上から じゅんに かさねる（4れつ いっしょに ぬって はやく）
    const now = rows.map((l) => l[i]).filter(Boolean);
    const p = now.map(drop);
    multi(ctx, p.map((o) => o.map(([x, y, c]) => [x + 0.4, y + 0.7, ...(c ? [1] : [])])), 'rgba(130,78,20,0.36)');
    now.forEach((d, m) => shape(ctx, p[m], tone[Math.floor(d.k * 3)], '#b48f50', 0.3));
    // 光は 3つに 1つだけ
    const shine = p.filter((_, m) => now[m].k > 0.66).map((o) => [mixPt(o[1], o[3], 0.1), o[2], mixPt(o[3], o[2], 0.2)].map((m, h) => mixPt(m, o[6], 0.28 + h * 0.02)));
    if (shine.length) lines(ctx, shine, 'rgba(255,255,250,0.85)', 0.5);
  }
  within(ctx, hollow, () => {
    // ぬれた わた: 種の とがった はしから まんなかへ のびる 糸と、たての すきとおった すじ（種を すこし かくす）
    const thread = [];
    for (const [r, l] of rows.entries()) for (const d of l) if (d.k < 0.6) {
      const e = [d.x - Math.cos(d.a) * d.l * 0.42, d.y - Math.sin(d.a) * d.l * 0.42];
      const to = r === 0 || r === 3 ? cx + (COLS[r] * 0.42) * R : cx;
      thread.push([e, [(e[0] + to) / 2, e[1] + 1.6], [to + (q() - 0.5), e[1] + 5 + q() * 2]]);
    }
    curves(ctx, thread, 'rgba(255,238,180,0.75)', 0.6);
    const over = [[], []];
    for (const [i, x] of [-0.36, -0.21, -0.2, -0.03, 0.02, 0.05, 0.21, 0.22, 0.37].entries()) for (const h of [0, 1]) {
      const y0 = -0.56 + h * 0.5 + q() * 0.14;
      over[(i + h) % 2].push(strand(cx + x * R * (Math.abs(x) > 0.3 ? 0.86 : 1), cy + y0 * H, H * (0.42 + q() * 0.22), 1.6 + q() * 1.8, x * 5));
    }
    multi(ctx, over[0], 'rgba(246,238,172,0.55)');
    multi(ctx, over[1], 'rgba(250,206,130,0.5)');
    // ふちの がわは かじつの 色に とける
    for (const [w, al] of [[5, 0.16], [3.2, 0.2], [1.6, 0.26]]) shape(ctx, hollow, null, `rgba(249,232,160,${al})`, w);
    // ぬれた 光（すこしだけ）
    for (const [x, y, l] of [[-0.05, -0.3, 6], [0.22, 0.12, 5], [-0.2, 0.2, 5]]) stroke(ctx, [[cx + x * R, cy + y * H], [cx + x * R + 0.5, cy + y * H + l * 0.5], [cx + x * R + 0.2, cy + y * H + l]], 'rgba(255,255,244,0.6)', 0.6);
  });
}

// ---------- ヒョウタン ----------
// み: 上の ふくらみ 1・くびれ 0.5・下の ふくらみ 1.5（くびれが よわいと ナシに 見える）。皮は つるつるで、いぼ・すじ・あみめは ない。
// は: 大きくて まるっこく、切れこみは ごく あさい。まきひげは ふたまた。花は しろい（ほかの ウリの なかまは きいろ）。
// 花は かならず めばな: 花びらの すぐ うしろに ちいさな くびれた 実が ついて いる。それが 見える ように、花を ななめに たおす

// 上の ふくらみは えの 下の みじかい 首から まるく ふくらむ（えから まっすぐ ひろがる 三角だと、名前なしの テストで ナシ・でんきゅうに 見えた）
const GOURD = [[0, 0.1], [0.03, 0.125], [0.06, 0.18], [0.09, 0.3], [0.13, 0.47], [0.18, 0.6], [0.235, 0.655], [0.29, 0.635], [0.34, 0.55], [0.39, 0.415], [0.43, 0.32], [0.465, 0.285], [0.5, 0.31], [0.54, 0.41], [0.59, 0.6], [0.64, 0.8], [0.69, 0.93], [0.745, 1], [0.8, 0.99], [0.855, 0.915], [0.905, 0.79], [0.945, 0.64], [0.975, 0.45], [0.993, 0.24], [1, 0.06]];

// 実の りんかく。axis = えの がわ → 先、W = 下の ふくらみの はば。返す: { out, f }（f は spindle の 点）
function gourdShape(axis, W, from = 0) {
  const f = spindle(axis, W, (t) => table(GOURD, t));
  const ts = GOURD.map(([t]) => t).filter((t) => t >= from);
  const at = (t, sg) => f(t, (sg * PI) / 2).slice(0, 2);
  return { f, out: [...ts.map((t) => at(t, 1)), ...ts.slice().reverse().map((t) => at(t, -1))] };
}

// まるみ（2つの ふくらみと くびれが 1つの りんかくなので、まるい ぼかし 1つでは つかない）。
// たての おび（phi の はんい）を 光の がわから すこしずつ こい 色で ぬり かさねる。うすい 色を 何十回も かさねると、
// 計算の まるめで 茶いろが 緑っぽく ずれ、等高線の ような わも 出た。stops = [光, …, かげ]（'#rrggbb'）
function gourdBody(ctx, G, W, stops, edge, dark, light, n = 30) {
  const { out, f } = G;
  const L = f(0.5, PI / 2)[0] < f(0.5, -PI / 2)[0] ? 1 : -1; // 画面の 左がわ
  const rgb = stops.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const tone = (u) => {
    const x = Math.max(0, Math.min(0.9999, u)) * (rgb.length - 1);
    const i = Math.floor(x);
    return `rgb(${[0, 1, 2].map((c) => Math.round(lerp(rgb[i][c], rgb[i + 1][c], x - i))).join(',')})`;
  };
  shape(ctx, out, tone(0), edge, 0.55);
  const ts = GOURD.map(([t]) => t);
  const lit = 0.62; // いちばん あかるい むき（左より）
  within(ctx, out, () => {
    for (const [end, m, deep] of [[-PI / 2, n, 1], [PI / 2, n >> 2, 0.34]]) {
      const row = (i) => (i < m ? ts.map((t) => f(t, lerp(lit, end, i / m) * L).slice(0, 2)) : ts.map((t) => f(t, end * L, W * 0.02).slice(0, 2)));
      // おびは 1つ さきまで かさねる（ぴったり ならべると つぎめに すじが 出る）
      for (let i = 1; i < m; i++) shape(ctx, [...row(i), ...row(Math.min(m, i + 2)).reverse()], tone((deep * i) / m));
    }
    // ふくらみごとの 右下の かげと、くびれの 上がわ（上の ふくらみの 下）の かげ
    for (const [t, ph, rx, ry, al] of [[0.93, -0.55, 0.56, 0.27, 0.46], [0.4, -0.5, 0.36, 0.2, 0.36]]) {
      const p = f(t, ph * L);
      glow(ctx, p[0], p[1], W * rx, W * ry, dark, al);
    }
    // 下の ふちに そった ほそい てりかえし
    for (const [t0, t1, w] of [[0.8, 0.955, 0.1], [0.28, 0.36, 0.06]]) {
      const arc = [0, 0.25, 0.5, 0.75, 1].map((u) => f(lerp(t0, t1, u), -1.34 * L).slice(0, 2));
      for (const m of [1, 0.75, 0.5, 0.25]) stroke(ctx, arc, `rgba(${light},0.075)`, W * w * m);
    }
  });
  shape(ctx, out, null, edge, 0.5);
  return L;
}

function gourdFruit(ctx, axis, W, seed) {
  const G = gourdShape(axis, W);
  const { f, out } = G;
  const q = seeded(seed);
  // はより しろっぽく きいろっぽい 皮
  const L = gourdBody(ctx, G, W, ['#dcedb4', '#bfdb92', '#9bc26c', '#719c49', '#4c7834'], '#3f6630', '58,100,34', '246,250,206', W > 40 ? 26 : W > 20 ? 18 : 9);
  within(ctx, out, () => {
    // うすい まだら（大きさ・こさを ばらばらに。こいと しまや よごれに 見える）
    for (let i = 0; i < W * 0.5; i++) {
      const p = f(0.08 + q() * 0.88, (q() - 0.5) * 2.6);
      const s = W * (0.03 + q() * q() * 0.15);
      glow(ctx, p[0], p[1], s, s * (0.6 + q() * 0.9), i % 3 ? '252,252,222' : '132,164,74', 0.14 + q() * 0.22);
    }
    // わかい 実の 皮の 白っぽい ふ: 大小の かたまりが たてに ながれて まだらに なる
    // （つぶの そろった 点を まくと ナシに、むじだと ふうせんに、ふちまで 大きく のせると ガラスの てりかえしに 見えた）
    const fl = [[], []];
    const m = W > 20 ? 60 : 12;
    for (let i = 0; i < m; i++) {
      const [t, ph] = [0.1 + ((i + 0.5) / m) * 0.86 + (q() - 0.5) * 0.04, Math.sin(i * 2.39996 + q()) * 1.2];
      if (Math.sin(t * 13 + ph * 3.1 + seed) < -0.3) continue;
      const s = 0.008 + q() * q() * 0.02;
      const k = q() * 6;
      const flow = (q() - 0.5) * 1.2;
      fl[i % 2].push(Array.from({ length: 9 }, (_, j) => { const u = k + (j / 9) * TAU; const r = 0.82 + q() * 0.36; const dt = Math.sin(u) * s * r * 1.1; return f(t + dt, ph + Math.cos(u) * s * 2.6 * r + dt * flow * 4).slice(0, 2); }));
    }
    multi(ctx, fl[0], 'rgba(240,250,212,0.2)');
    multi(ctx, fl[1], 'rgba(240,250,212,0.3)');
    // つやは ぼんやりした 光だけ（ふちに そった 三日月を のせると ガラスや ビニールに 見えた）。上と 下で 大きさ・形・ばしょを かえる
    for (const [t, ph, rx, ry, al] of [[0.71, 0.62, 0.27, 0.2, 0.62], [0.69, 0.66, 0.12, 0.09, 0.34], [0.2, 0.5, 0.13, 0.17, 0.5]]) {
      const p = f(t, ph * L);
      glow(ctx, p[0], p[1], W * rx, W * ry, '255,255,240', al);
    }
    // 先の 花の あと
    const e = f(0.985, 0.1);
    glow(ctx, e[0], e[1], W * 0.08, W * 0.04, '110,100,50', 0.8);
  });
  return G;
}

const GOURD_ENV = [[0, 1], [0.24, 0.93], [0.5, 0.88], [0.85, 0.9], [1.15, 0.82], [1.45, 0.79], [1.8, 0.75], [2.2, 0.68], [2.55, 0.58], [2.8, 0.42], [2.95, 0.3]];
const GOURD_LEAF = {
  half: roundish(GOURD_ENV, 21, 0.028, 2.9, false),
  veins: webVeins(GOURD_ENV, [[0, [0.2, 0.37, 0.54, 0.7, 0.84]], [0.86, [0.25, 0.46, 0.68]], [1.7, [0.32, 0.6]], [2.45, [0.42]]]),
  edge: '#46693a', subW: 0.42, vein: '232,242,204', puff: 0.1,
};
const GOURD_TONE = [['#b2cf86', '#84ac5c', '#5d8a47'], ['#98ba70', '#6f9a50', '#507a40'], ['#c4db98', '#98bd6c', '#6f9950']];

// めばな: ながい え → ちいさな くびれた 実 → がく → しろい 花びら。ang = 花の むく むき（えの つづきの むき）
function gourdBloom(ctx, stem, L, r, seed) {
  const S = petiole(ctx, stem, 1.8, { fill: ['#c0d890', '#93b562', '#688c42'] });
  hairs(ctx, S, 0.6, 'rgba(100,130,70,0.6)', seed);
  const n = S.c.length;
  const e = S.c[n - 1];
  const ang = Math.atan2(e[1] - S.c[n - 3][1], e[0] - S.c[n - 3][0]);
  const to = (d, side = 0) => [e[0] + Math.cos(ang) * d - Math.sin(ang) * side, e[1] + Math.sin(ang) * d + Math.cos(ang) * side];
  // 花は 実の 先より まえ（かさねると 下の ふくらみが かくれて、実に 花を はりつけた ように 見えた）。あいだは ほそい つつ（がくの もと）で つなぐ
  const c = to(L * 1.46);
  stalk(ctx, [to(L * 0.94), to(L * 1.12), c], [r * 0.2, r * 0.17, r * 0.42], ['#c0d890', '#7fa354'], '#4a6c34', 0.35, 8);
  gourdFruit(ctx, [to(-1.5), to(L * 0.5), to(L)], L * 0.5, seed + 1);
  // がく（ほそい 5まい。花びらの うしろから 先が のぞく）
  const sep = [];
  for (let i = 0; i < 5; i++) {
    const a = ang + PI + (i - 2) * 0.62;
    sep.push(place([[0, -1, 1], [r * 0.3, -0.9], [r * 0.52, 0, 1], [r * 0.3, 0.9], [0, 1, 1]], c[0], c[1], a));
  }
  multi(ctx, sep, '#8fb260', '#4a6c34', 0.35);
  bloom(ctx, c[0], c[1], r, {
    rot: 0.5, squash: 0.62, tilt: ang - PI / 2, wide: 0.92, crimp: 0.05, pos: 0.62, base: 0.3, seed: seed + 3, nv: 3, notch: 0.05, fork: true,
    tones: ['#c3cfab', '#e3ead3', '#f8faf2', '#ffffff', '#f3f6ea'], edge: '#86936f', vein: 'rgba(142,158,118,0.36)', dark: '124,146,98', cast: 'rgba(120,142,92,0.14)',
  });
  // まんなか: みじかい 1本の めしべの 先が 3つに われる（はなして 3つ 置くと 小石に 見えた）
  const at = (d, s) => [c[0] + Math.cos(ang - PI / 2) * s * r + Math.cos(ang) * d * r, c[1] + Math.sin(ang - PI / 2) * s * r + Math.sin(ang) * d * r];
  glow(ctx, c[0], c[1], r * 0.26, r * 0.2, '112,136,74', 0.5);
  stalk(ctx, [at(0.02, 0), at(-0.1, 0)], [r * 0.15, r * 0.13], ['#e6ecb4', '#b4c274'], '#6f7c3a', 0.28, 8);
  const lobe = [[-0.04, 0], [-0.1, 0.07], [-0.08, 0.16], [0, 0.185], [0.06, 0.13], [0.05, 0.04]];
  const tip3 = [[-1.35, 0.9], [1.3, 0.96], [0, 1.02]].map(([t, k]) => place(lobe, ...at(-0.13, 0), ang + t - PI / 2, r * k));
  multi(ctx, tip3, '#7c7634', '#7c7634', 0.5); // ふちは 3つ まとめて（1つずつ ふちどると べつべつの 玉に 見える）
  multi(ctx, tip3, rgrad(ctx, ...at(-0.14, 0), r * 0.22, ['#c9c06c', '#f0eab0', '#d2ca7c']));
}

const calabash = {
  group: 'gourd', level: 2, similar: ['cucumber', 'pitcherPlant', 'bitterMelon'],
  box: [-89, -86, 90, 64],
  draw(ctx) {
    const lf = (node, base, ang, R, tone, seed, o = {}) => {
      const m = mixPt(node, base, 0.5);
      const P = petiole(ctx, [node, [m[0] + (base[1] - node[1]) * 0.14, m[1] - (base[0] - node[0]) * 0.14], base], 2.2);
      hairs(ctx, P, 0.6, 'rgba(100,130,70,0.55)', seed + 30);
      vineLeaf(ctx, base[0], base[1], ang, R, { ...GOURD_LEAF, tone: GOURD_TONE[tone], seed, ...o });
    };
    lf([-20, -44], [-28, -51], -2.55, 36, 1, 101, { down: 0.88 });
    lf([14, -44], [20, -53], -0.5, 38, 0, 102, { up: 0.74, down: 0.84, bend: 0.1 }); // 1まいは ななめから 見た はに する（3まいとも まるいと はんこに 見えた）
    // ふたまたの まきひげ（つるの 先）
    const fork = [[79, -28], [82, -23], [82, -16]];
    stroke(ctx, fork, '#4c6a26', 1.4);
    stroke(ctx, fork, '#a9c464', 0.8);
    tendril(ctx, 82, -16, 1.9, { lead: 7, loops: 2, r: 2.4, turn: -1, w: 1.1 });
    tendril(ctx, 82, -16, 1.15, { lead: 4, loops: 1.6, r: 1.9, turn: -1, w: 1 });
    // え と 実（えは みに ちかいほど 太い）
    vine(ctx, [[33, -40], [38, -30], [37, -20], [36, -12]], [2.4, 2, 2.2, 3.2], { n: 14 });
    gourdFruit(ctx, [[36, -13], [37.8, 4], [37.4, 18], [34.4, 33]], 26, 111);
    // わかい 実（大小の ちがう 実が つるに ならぶ → 1つだけの まるい 物や ゆきだるまに 見えない）
    vine(ctx, [[60, -33], [66, -27], [67, -20], [66.4, -14.6]], [1.9, 1.5, 1.6, 2.2], { n: 12 });
    gourdFruit(ctx, [[66.4, -15.2], [67.6, -7], [66.8, -0.5], [65.2, 6.4]], 12.2, 114);
    vine(ctx, [[-20, -44], [-12, -36], [-12, -28], [-13, -20]], [3, 2.6, 2.8, 4], { n: 14 });
    gourdFruit(ctx, [[-13, -21], [-16.4, 6], [-15, 34], [-9.4, 61.6]], 45, 112);
    gourdBloom(ctx, [[-52, -36], [-56.6, -31], [-58, -25], [-59.4, -20]], 28, 18.5, 113);
    // つる
    const S = vine(ctx, [[-84, -30], [-68, -33], [-52, -36], [-36, -41], [-20, -44], [-2, -45.6], [14, -44], [34, -40], [54, -34], [68, -31], [79, -28]], [4, 3.6, 4.4, 3.5, 4.4, 3.4, 4.2, 3.2, 3.4, 2.2, 1.4], { n: 54 });
    hairs(ctx, S, 0.9, 'rgba(100,130,70,0.6)', 103);
    cutEnd(ctx, S, ['#e2eebc', '#9cbc64'], VINE_EDGE);
    lf([54, -34], [62, -42], -0.75, 24, 2, 104, { down: 0.82 });
  },
};

// ---- 2まいめ: かわかして いれものに した ひょうたん ----
// 1まいめと 同じ 形（GOURD）で、色と 皮（かたい ちゃいろ・こい まだら）が かわる。左が かわいた 実、右が せんと 赤い ひもを つけた いれもの
const DRY = [['#f0d6a0', '#dfb878', '#cb9c58', '#ab7a3a', '#855a28'], '#6a4620', '112,66,22', '255,226,168'];

// かわいた 皮の しみ（大小の まだら。はしが いりくみ、ところどころで つながる）。こまかい 点や みじかい 線を まくと ジャガイモ・木の 板に 見えた
function dryStains(ctx, { f, out }, W, L, q, n) {
  within(ctx, out, () => {
    for (let i = 0; i < n; i++) {
      const p = f(0.08 + q() * 0.9, (q() - 0.5) * 2.8);
      const s = W * (0.05 + q() * 0.13);
      glow(ctx, p[0], p[1], s, s * (0.6 + q() * 0.9), i % 3 ? '146,92,38' : '252,234,190', 0.2 + q() * 0.16);
    }
    const spots = [[], []];
    for (let i = 0; i < n * 1.4; i++) {
      const [t, ph] = [0.12 + ((i + 0.5) / (n * 1.4)) * 0.8, Math.sin(i * 2.39996 + q()) * 1.4];
      if (Math.sin(t * 11 + ph * 2.4) < -0.2) continue;
      const s = 0.01 + q() * q() * 0.04;
      spots[i % 2].push(Array.from({ length: 10 }, (_, j) => { const u = (j / 10) * TAU; const r = 0.8 + q() * 0.4; return f(t + Math.sin(u) * s * r, ph + Math.cos(u) * s * 3.4 * r).slice(0, 2); }));
    }
    multi(ctx, spots[0], 'rgba(128,78,30,0.12)');
    multi(ctx, spots[1], 'rgba(120,68,24,0.15)');
    // つやは ひくく（つよく みがくと やきものの つぼに 見えた）
    for (const [t, ph, w] of [[0.69, 0.7, 0.2], [0.21, 0.6, 0.12]]) {
      const p = f(t, ph * L);
      glow(ctx, p[0], p[1], W * w, W * w * 1.4, '255,250,228', 0.5);
    }
  });
}

// 大きく 1つ、かわかした だけの 実（かれた つる・は・まきひげが ついた まま）。
// せんと ひもの ひょうたんを 大きく すると、名前なしの テストで「とっくり・つぼ・くすりの びん」と いわれた → つるに なった 実の ほうを 大きく して、
// 「しょくぶつの 実が いれものに なる」と 読める ように ならべる（いれものは 小さく、よこに。あいだに 中から 出した 種）
const DRY_ENV = [[0, 0.94], [0.3, 0.86], [0.55, 0.92], [0.85, 0.84], [1.15, 0.9], [1.5, 0.76], [1.9, 0.78], [2.3, 0.6], [2.6, 0.58], [2.95, 0.28]];
const STRAW = ['#dcc092', '#b08c58', '#7c5a32'];
function driedGourd(ctx) {
  const q = seeded(127);
  const W = 56;
  const G = gourdShape([[-1, -42], [-5.4, -14], [-5.6, 20], [-1, 59.4]], W);
  const dry = { fill: STRAW, edge: '#5a3a1a', round: false };
  tendril(ctx, -21, -58.4, 2.2, { lead: 7, loops: 2.2, r: 2.5, turn: -1, w: 1.1, tone: ['#6e4f2a', '#c9a570'] });
  // かれた は（ちぢれて たれる。ふちが めくれ、ところどころ さけて いる）。つるの 切り口に かさねると はが ういて 見えたので、えを ながく して よこへ はなす。
  // 脈は はの 色に ちかい こい ちゃいろ（白っぽい 脈は レントゲンの ほねに 見えた）
  vine(ctx, [[13, -57], [22, -54], [33, -57], [42, -52]], [2.2, 1.7, 1.5, 1.4], { ...dry, n: 18 });
  vineLeaf(ctx, 42, -52, 0.62, 31, { ...GOURD_LEAF, half: roundish(DRY_ENV, 17, 0.05, 2.9, false), veins: webVeins(DRY_ENV, [[0, [0.24, 0.45, 0.65, 0.82]], [0.86, [0.3, 0.56]], [1.7, [0.36, 0.64]], [2.45, [0.45]]]), up: 0.66, down: 0.8, bend: 0.2, tone: ['#d9b06c', '#b98d4e', '#8f6635'], back: ['#c79c5e', '#e6c78e'], edge: '#5e3e1c', vein: '104,66,28', veinA: 0.8, mainW: 1.1, dark: '70,38,10', light: '250,226,170', seed: 105, puff: 0.12, curls: [[0.2, 0.31, 0.8], [0.62, 0.7, 0.9]], tears: [[0.42, 0.3], [0.8, 0.24]] });
  // え → つる（え の もとの ふしごと 切った もの）
  const S = vine(ctx, [[4, -57], [3.6, -51], [0.4, -46], [-1, -41]], [3.6, 3, 3.4, 5.6], { ...dry, n: 16 });
  const V = vine(ctx, [[-28, -55], [-14, -59.4], [4, -57.6], [14, -57.4], [23, -61]], [3.4, 3, 4, 3.4, 2.7], { ...dry, n: 32 });
  for (const s of [S, V]) lines(ctx, [0.3, 0.6].map((v) => [0.08, 0.36, 0.64, 0.92].map((u) => { const i = Math.round(u * (s.c.length - 1)); return mixPt(s.up[i], s.down[i], v); })), 'rgba(84,54,22,0.5)', 0.4);
  cutEnd(ctx, V, ['#ecd6ac', '#a98452'], '#5a3a1a');
  cutEnd(ctx, V, ['#ecd6ac', '#a98452'], '#5a3a1a', 1);
  dryStains(ctx, G, W, gourdBody(ctx, G, W, ...DRY, 40), q, 26);
}

// 中から 出した 種（ひらたくて ほそながく、えの がわが とがり、先は 四角ばる。ふちに そった すじ）
function gourdSeeds(ctx) {
  for (const [x, y, a, s] of [[27.4, 55.8, 0.3, 4.7], [35.4, 59.4, -0.35, 4.6], [25.6, 61.2, 0.02, 4.4]]) {
    const T = (l) => place(l, x, y, a, s);
    const pts = T([[-1, 0], [-0.78, -0.2], [-0.1, -0.33], [0.7, -0.38], [0.97, -0.3], [0.94, 0], [0.97, 0.3], [0.7, 0.38], [-0.1, 0.33], [-0.78, 0.2]]);
    shape(ctx, pts.map(([u, v]) => [u + 0.4, v + 0.6]), 'rgba(90,60,30,0.25)');
    shape(ctx, pts, lgrad(ctx, x, y - 2, x, y + 2, ['#f0dcae', '#d0aa70']), '#6e4a22', 0.35);
    lines(ctx, [-0.24, 0.24].map((v) => T([[-0.66, v * 0.4], [0, v * 0.8], [0.76, v * 0.9]])), 'rgba(110,70,30,0.6)', 0.3);
  }
}

// いれものに した ひょうたん（自分の 座標で 大きく 描いて、gourdUse で ちぢめて おく）
function gourdBottle(ctx) {
  const q = seeded(121);
  const W = 60;
  const G = gourdShape([[1, -52], [0, 4], [0, 60]], W, 0.03);
  const { f } = G;
  // せん（木。上が すこし 太い）。上の めんと 同じ だ円の 左右の はしから 下へ つなぐ（べつの 線で とじると ふちが 二重に なった）
  const lid = ell(1, -62.2, 5.6, 1.7, 20);
  shape(ctx, [[-4.6, -62.2, 1], [-4.4, -57], [-3.6, -50, 1], [5.4, -50, 1], [6.3, -57], [6.6, -62.2, 1]], lgrad(ctx, -5, 0, 7, 0, ['#ecd0a0', '#cda063', '#8f6334']), '#5a3a1a', 0.5);
  lines(ctx, [[[-1.6, -51], [-2.2, -61]], [[1.4, -51], [1.6, -60.6]], [[3.8, -51], [4.4, -61]]], 'rgba(96,60,24,0.4)', 0.5);
  shape(ctx, lid, '#ecd2a2', '#5a3a1a', 0.5);
  stroke(ctx, ell(1.2, -62.1, 2.8, 0.7, 12), 'rgba(140,96,50,0.5)', 0.3);
  // からだ
  dryStains(ctx, G, W, gourdBody(ctx, G, W, ...DRY, 30), q, 20);
  // 口の ふち（切った ところ）
  shape(ctx, ell(1, -49.4, 6.3, 1.9, 16), '#d9b070', '#6a4620', 0.45);
  shape(ctx, [[-3.6, -52], [-3.5, -49.6], [1, -48.6], [5.3, -49.6], [5.5, -52]], lgrad(ctx, -5, 0, 7, 0, ['#e6c690', '#cda063', '#8f6334']));
  // 赤い ひも: くびれに 2まわり、まえで 結んで、2本の はし（ちょう結びの わは くびれの りんかくを かくすので つけない）
  const waist = f(0.485, 0)[1];
  const hw = Math.abs(f(0.485, PI / 2)[0] - f(0.485, 0)[0]);
  const cord = (pts, w = 2.7, w1 = w) => {
    const S = stalk(ctx, pts, [w1, w, w1], ['#ea5244', '#c8242a', '#94141f'], '#6a0f18', 0.4, Math.max(12, Math.round(pts.length * 6)));
    // より糸の ななめの すじ
    const tw = [];
    for (let i = 1; i < S.c.length - 1; i++) tw.push([mixPt(S.up[i], S.down[i], 0.12), mixPt(S.up[Math.min(S.c.length - 1, i + 1)], S.down[Math.min(S.c.length - 1, i + 1)], 0.88)]);
    lines(ctx, tw, 'rgba(90,8,18,0.5)', 0.4, 'butt');
    return S;
  };
  // まわした ひもは からだの りんかくで きる（むこうへ まわって かくれる）。まるい はしを 出すと、ひもを のせた だけの ソーセージに 見えた
  const ts = [0.36, 0.42, 0.46, 0.5, 0.54, 0.6];
  const edge = (sg, h) => ts.map((t) => f(t, (sg * PI) / 2, h).slice(0, 2));
  glow(ctx, 1, waist + 6, hw, 3, '80,34,8', 0.4);
  within(ctx, [...edge(1, 0.55), ...edge(-1, 0.55).reverse()], () => {
    for (const dy of [-0.4, 2.4]) cord([[-hw - 4, waist + dy - 2.6], [-hw, waist + dy - 1.5], [-hw * 0.5, waist + dy + 0.7], [0, waist + dy + 1.3], [hw * 0.5, waist + dy + 0.7], [hw, waist + dy - 1.5], [hw + 4, waist + dy - 2.6]]);
    for (const sg of [1, -1]) glow(ctx, sg * hw, waist, 3.4, 5, '70,4,12', 0.55); // むこうへ まわる ところは くらい
  });
  for (const sg of [1, -1]) stroke(ctx, [0.46, 0.475, 0.49, 0.504].map((t) => f(t, (sg * PI) / 2, 0.5).slice(0, 2)), '#6a0f18', 0.45);
  // 2本の はしは むすびめの 下から 出る。むすびめは 2まわりの ひもを まとめて しめる みじかい ひと巻き（まるい 玉に すると ボタンに 見えた）
  const k = [2.4, waist + 2.7];
  cord([[k[0] + 0.6, k[1] + 0.6], [7.4, k[1] + 7], [10.8, k[1] + 18], [8.6, k[1] + 30]], 2.5);
  cord([[k[0] - 0.4, k[1] + 0.8], [1.6, k[1] + 9], [-3.4, k[1] + 18], [-4, k[1] + 27]], 2.5);
  cord([[k[0] + 2, k[1] - 5.2], [k[0] + 0.9, k[1] - 1.8], [k[0] - 0.4, k[1] + 1.4], [k[0] - 0.7, k[1] + 3.6]], 3.9, 2.9);
  // ひもの はしの ふさ
  for (const [x, y, d] of [[8.6, k[1] + 30, -0.06], [-4, k[1] + 27, 0.05]]) {
    const T = (list) => place(list, x, y, PI / 2 + d);
    shape(ctx, T([[-1, -1.7], [1.4, -2], [8, -2.9], [8.4, -1.2], [8, 0.2], [8.6, 1.4], [7.8, 2.8], [1.4, 2], [-1, 1.7]]), '#c8242a', '#6a0f18', 0.35);
    lines(ctx, [-1.6, -0.6, 0.5, 1.5].map((v) => T([[1.6, v * 0.8], [7.8, v * 1.4]])), 'rgba(250,150,130,0.55)', 0.35);
    lines(ctx, [T([[1.2, -2], [1.6, 0], [1.2, 2]])], '#7a1018', 0.7);
  }
}

function gourdUse(ctx) {
  soilShadow(ctx, -28, 78, 58.8, 3.6);
  driedGourd(ctx);
  ctx.save();
  ctx.translate(55, 22.6);
  ctx.scale(0.6, 0.6);
  gourdBottle(ctx);
  ctx.restore();
  gourdSeeds(ctx);
}

// ---------- キウイ（キウイフルーツ） ----------
// たなの 木の つるから、実が 1つずつ べつの えで ならんで さがる。はは 上だけ（実を かくさない）。まきひげは ない（つるが 自分で まきつく）。
// み: たまごがた（たて 1.4 × よこ 1）。みどりがかった ちゃいろで、みじかい 毛が びっしり。先に くろっぽく かれた がくの あと。
//   毛が りんかくから 出て いないと ジャガイモに 見える。手前に 切った 実を かならず 1つ 置く（大きさは ほかの 実と 同じ）。
// 切り口: うすい ちゃいろの 皮 → すきとおった みどり → まんなかの クリームいろの しん。しんの まわりに くろい たねの わ。
//   わを まんまるに きれいに ならべると 目や まとに 見えるので、だ円に し、たねの 大きさ・むき・間を ばらつかせ、白い すじを しんから そとへ とおす

const KIWI_ENV = [[0, 1.02], [0.1, 0.96], [0.3, 0.96], [0.6, 0.89], [0.9, 0.75], [1.2, 0.62], [1.5, 0.52], [1.85, 0.42], [2.2, 0.32], [2.6, 0.21], [2.9, 0.12]];
const KIWI_LEAF = {
  // まるい はの 先は みじかく とがる。ふちに はりの ような こまかい 歯。つけねは ハート形
  half: roundish(KIWI_ENV, 30, 0.014, 2.8, true),
  // はねの ように ならぶ よこの 脈（ウリの てのひら形とは ちがう）
  veins: penniVeins(KIWI_ENV, [[0.015, 1.85], [0.05, 1.38], [0.17, 1.2], [0.31, 1.12], [0.45, 1.04], [0.6, 0.96], [0.75, 0.88]]),
  edge: '#2c4f28', subW: 0.46, vein: '214,230,172', puff: 0.12, dark: '12,40,20',
};
const KIWI_TONE = [['#8bb060', '#578a44', '#336334'], ['#749e52', '#49783c', '#2c562e'], ['#a6c476', '#75a250', '#4c7e3c']];

// 実 1つ。(x, y) = えの つく 所、roll = かたむき。1つずつ べつの 形に する（同じ たるの 形を 3つ ならべると ちょうちんや おもりに 見えた）:
// egg = たまごの とがりぐあい（大きいほど えの がわが ひろく、先が ほそい）、full = よこの ふくらみ、face = 先を こちらへ むける 量（0 = 先は りんかくの 上）、
// lit = 光の 場所、green = みどりがかる 強さ
function kiwiFruit(ctx, x0, y0, W, H, roll, seed, { egg = 0.15, full = 0.9, face = 0, lit = [-0.38, -0.42], green = 0.3 } = {}) {
  const q = seeded(seed);
  const [x, y] = place([[0, H]], x0, y0, roll)[0];
  const [w1, w2, w3] = [q(), q(), q()];
  const half = (sg) => Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * PI;
    const u = Math.sin(a) ** full * (1 + egg * Math.cos(a)) / (1 + egg * egg * 0.5);
    return [sg * u * (1 + 0.016 * Math.sin(a * 3 + w1 * 6 + sg) + 0.01 * Math.sin(a * 5 + w2 * 6)), -Math.cos(a) + 0.012 * Math.sin(a * 2 + w3 * 6) * sg];
  });
  const pts = place([...half(1), ...half(-1).slice(1, -1).reverse()].map(([a, b]) => [a * W, b * H]), x, y, roll);
  // 点（u, v = -1〜1）と、そこの 毛の むき（まんなかから 外へ、すこし 下へ ねる）
  const at = (u, v) => place([[u * W, v * H]], x, y, roll)[0];
  // りんかくから 出る 毛（やわらかい ふち）
  const outer = [[], []];
  const C = resample([...pts, pts[0]], 190);
  C.forEach(([px, py], i) => {
    for (let k = 0; k < 2; k++) {
      const a = Math.atan2(py - y, px - x) + 0.35 * (px > x ? 1 : -1) + (q() - 0.5) * 0.8;
      const l = W * (0.03 + q() * 0.06);
      outer[(i + k) % 2].push([[px - Math.cos(a) * 0.6, py - Math.sin(a) * 0.6], [px + Math.cos(a) * l, py + Math.sin(a) * l]]);
    }
  });
  lines(ctx, outer[0], '#7d5f33', 0.27, 'butt');
  lines(ctx, outer[1], '#ad8c58', 0.24, 'butt');
  shape(ctx, pts, rgrad(ctx, ...at(...lit), H * 1.75, ['#c0a066', '#a3834a', '#866736', '#664b25', '#4a351a'], ...at(0, 0)), '#54391a', 0.35);
  // 先の くぼみの 場所
  const tv = face ? 1 - face : 0.97;
  within(ctx, pts, () => {
    // 地の みどりが すける ところと、色むら
    glow(ctx, ...at(0.1 - lit[0], -0.4), W * 0.9, H * 0.6, '128,138,60', green);
    for (let i = 0; i < 6; i++) glow(ctx, ...at((q() - 0.5) * 1.5, (q() - 0.5) * 1.6), W * (0.2 + q() * 0.24), H * (0.12 + q() * 0.16), i % 2 ? '90,62,26' : '196,164,104', 0.24);
    // みじかい 毛（こい・ふつう・あかるい の 3つ。光の がわに あかるい 毛）
    const h = [[], [], []];
    for (let i = 0; i < 860; i++) {
      const r = Math.sqrt((i + 0.5) / 860);
      const t = i * 2.39996;
      const [u, v] = [r * Math.cos(t), r * Math.sin(t)];
      const p = at(u, v);
      const a = roll + Math.atan2(v * 0.8 + 0.75, u * 1.1) + (q() - 0.5) * 0.9;
      const l = W * (0.045 + q() * 0.06);
      h[(u - lit[0] - 0.38) * 0.5 + v * 0.6 < q() * 1.3 - 0.75 ? 2 : q() < 0.5 ? 0 : 1].push([p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]]);
    }
    lines(ctx, h[0], 'rgba(70,46,18,0.42)', 0.27, 'butt');
    lines(ctx, h[1], 'rgba(158,124,70,0.65)', 0.27, 'butt');
    lines(ctx, h[2], 'rgba(222,194,138,0.62)', 0.27, 'butt');
    glow(ctx, ...at(...lit), W * (0.42 + w1 * 0.3), H * (0.3 + w2 * 0.24), '246,226,174', 0.28 + w3 * 0.14);
    edgeShade(ctx, x - W * 0.12, y - H * 0.1, W, H, '40,22,6', 0.5, 0.58, 1.18);
    // えの つけねの くぼみと、先の あさい くぼみ
    glow(ctx, ...at(0, -0.97), W * 0.3, W * 0.13, '40,24,8', 0.6);
    glow(ctx, ...at(0, tv), W * 0.42, W * (face ? 0.3 : 0.24), '34,20,8', 0.62);
  });
  // 先に のこった かれた がくと めしべ: 小さく ちぢれた ふぞろいな 先が 4〜5本（1まいの 板に すると びんの ふたに、
  // 長く とがらせると つめの ある 足に、黒く すると けものの はなさきや コウモリに 見えた → みじかく、皮と 同じ なかまの ちゃいろに）
  const tip = at(0, face ? tv : 0.985);
  const n = (face ? 6 : 4) + Math.round(q()); // こちらを むく 先は、ぐるりと 1しゅう（かたよると とまった 虫に 見える）
  const spread = face ? TAU : 2.5;
  const bits = [];
  for (let i = 0; i < n; i++) {
    const a = roll + PI / 2 + ((i + 0.5) / n - 0.5) * spread + (q() - 0.5) * 0.4;
    const l = W * (0.1 + q() * 0.07) * (face ? 1.25 : 1.05);
    const c = (q() - 0.5) * 0.7;
    bits.push(place([[-0.2, -0.2], [0.3, -0.24 + c * 0.2], [0.7, -0.14 + c * 0.6], [1, c, 1], [0.62, 0.12 + c * 0.6], [0.3, 0.22 + c * 0.2], [-0.2, 0.2]], tip[0], tip[1], a, l));
  }
  multi(ctx, bits, face ? '#94703f' : '#7a5832', '#46301a', face ? 0.22 : 0.28);
  const styles = Array.from({ length: 6 }, () => {
    const a = roll + PI / 2 + (q() - 0.5) * spread * 0.8;
    const l = W * (0.1 + q() * 0.13);
    return [tip, [tip[0] + Math.cos(a) * l * 0.6, tip[1] + Math.sin(a) * l * 0.6], [tip[0] + Math.cos(a + 0.7 * (q() - 0.5)) * l, tip[1] + Math.sin(a + 0.7 * (q() - 0.5)) * l]];
  });
  lines(ctx, styles, '#a8875a', 0.3);
  dotsOf(ctx, [[tip[0], tip[1], W * 0.035]], '#3a2612');
}

// 切った 実（よこの 輪切り）。切り口を ほぼ 正面に むけ、うしろに ちゃいろの 皮が すこし 見える
function kiwiCut(ctx, x, y, R, seed) {
  const q = seeded(seed);
  const [rx, ry] = [R * 0.97, R];
  const body = ell(x + R * 0.2, y - R * 0.015, rx, ry * 0.98, 30);
  const hair = [];
  resample([...body, body[0]], 170).forEach(([px, py]) => {
    const a = Math.atan2(py - y, px - x) + (q() - 0.5) * 0.9;
    const l = R * (0.025 + q() * 0.05);
    hair.push([[px - Math.cos(a) * 0.5, py - Math.sin(a) * 0.5], [px + Math.cos(a) * l, py + Math.sin(a) * l]]);
  });
  lines(ctx, hair, '#8f7040', 0.27, 'butt');
  shape(ctx, body, lgrad(ctx, x, y - R, x + R * 1.2, y + R * 0.6, ['#b08e54', '#866736', '#54391a']), '#54391a', 0.4);
  const skinHair = [];
  for (let i = 0; i < 150; i++) {
    const a = -1.3 + q() * 2.7;
    const k = 1.0 + q() * 0.17;
    const p = [x + Math.cos(a) * rx * k + R * 0.02, y + Math.sin(a) * ry * Math.min(1, k)];
    skinHair.push([p, [p[0] + R * (0.03 + q() * 0.05), p[1] + (q() - 0.3) * R * 0.05]]);
  }
  within(ctx, body, () => lines(ctx, skinHair, 'rgba(214,184,124,0.5)', 0.27, 'butt'));
  // 皮の 切り口 → 果肉（そとが こい みどり、中ほど あかるい）
  // （点ごとに ばらばらに ずらすと、ふちに まっすぐな 角が できる。ゆるい なみで すこしだけ ゆがませる）
  const wob = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU; return 1 + 0.007 * Math.sin(2 * a + 0.8) + 0.005 * Math.sin(3 * a + 2); });
  const disk = (k, w = 1) => ell(x, y, rx * k * w, ry * k, 30).map(([a, b], i) => [x + (a - x) * wob[i], y + (b - y) * wob[i]]);
  shape(ctx, disk(1), '#8a6c3c', '#5a3e1c', 0.45);
  const flesh = disk(0.945);
  shape(ctx, flesh, rgrad(ctx, x, y, R * 0.96, ['#e0ec98', '#c2dc62', '#a5cc42', '#8bbb30', '#6fa024', '#537f1c'], x, y, R * 0.2), 'rgba(70,100,20,0.6)', 0.3);
  // むきごとの しんの はし・外の はし（しんは だ円）
  const pt = (a, k) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  const core = (a) => 0.27 * (1 + 0.12 * Math.cos(2 * a + 0.5)) + 0.012 * Math.sin(a * 7);
  within(ctx, flesh, () => {
    // しんから そとへ のびる 白い すじ（長さ・はばを ばらばらに。先は ほそく きえる）
    const ray = [[], []];
    const dim = [];
    const n = 34;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (q() - 0.5) * 0.07;
      const r1 = 0.68 + q() * 0.22;
      const h = 0.028 + q() * 0.024;
      const m = (core(a) + r1) * 0.5;
      ray[i % 2].push([pt(a - h * 2, core(a) * 0.9), pt(a - h * 0.6, m), [...pt(a + (q() - 0.5) * 0.03, r1), 1], pt(a + h * 0.6, m), pt(a + h * 2, core(a) * 0.9)]);
      const b = a + PI / n;
      dim.push([pt(b - 0.03, 0.42), pt(b - 0.045, 0.66), [...pt(b, 0.9), 1], pt(b + 0.045, 0.66), pt(b + 0.03, 0.42)]);
    }
    multi(ctx, dim, 'rgba(70,116,16,0.26)');
    multi(ctx, ray[0], 'rgba(244,250,206,0.5)');
    multi(ctx, ray[1], 'rgba(244,250,206,0.34)');
    // ぬれて すきとおる ところ
    glow(ctx, x - R * 0.42, y - R * 0.5, R * 0.42, R * 0.3, '250,255,226', 0.42);
    glow(ctx, x + R * 0.46, y + R * 0.46, R * 0.4, R * 0.34, '206,236,110', 0.34);
  });
  // しん（クリームいろ。ふちは そとへ とけこむ）
  const heart = (k) => Array.from({ length: 22 }, (_, i) => pt((i / 22) * TAU, core((i / 22) * TAU) * k));
  shape(ctx, heart(1.12), 'rgba(238,244,190,0.55)');
  shape(ctx, heart(0.98), rgrad(ctx, x - R * 0.06, y - R * 0.06, R * 0.32, ['#fdfaea', '#f8f4d8', '#eeeebc']));
  // たね: しずく形（とがった はしが しんを むく）。1〜2れつが すこし ずれて ならぶ
  const seeds = [];
  const shine = [];
  const veil = [];
  const n = 38;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (q() - 0.5) * 0.09;
    const r = core(a) + 0.115 + (i % 2 ? 0.075 : 0) + (q() - 0.5) * 0.05;
    const l = R * (0.08 + q() * 0.052);
    const [px, py] = pt(a, r);
    const tl = (q() - 0.5) * 0.7;
    const T = (list) => place(list, px, py, a + tl, l);
    veil.push(T([[-0.8, 0], [0, -0.62], [0.85, 0], [0, 0.62]]));
    seeds.push(T([[-0.62, 0, 1], [-0.1, -0.3], [0.32, -0.32], [0.56, 0], [0.32, 0.32], [-0.1, 0.3]]));
    // ぬれた 光は 3つに 1つだけ、みじかく よわく（ぜんぶに まるい 点を つけると 目玉や オタマジャクシに 見えた）
    if (q() < 0.34) shine.push(T([[-0.02, -0.14], [0.26, -0.17]]));
  }
  multi(ctx, veil, 'rgba(214,234,140,0.5)');
  multi(ctx, seeds, '#1d1712', 'rgba(60,50,20,0.6)', 0.18);
  lines(ctx, shine, 'rgba(255,255,255,0.42)', 0.2);
}

const kiwifruit = {
  group: 'actinidia', level: 1, similar: ['potato', 'mandarin', 'crowGourd', 'avocado', 'walnut'],
  box: [-90, -94, 96, 62],
  draw(ctx) {
    soilShadow(ctx, 38, 88, 56.6, 3);
    const pet = { fill: ['#c9a878', '#a4764e', '#7a5236'], edge: '#4e301c', edgeW: 0.36 };
    const lf = (node, base, ang, R, tone, seed, o = {}) => {
      const m = mixPt(node, base, 0.5);
      const P = petiole(ctx, [node, [m[0] + (base[1] - node[1]) * 0.12, m[1] - (base[0] - node[0]) * 0.12], base], 1.9, pet);
      hairs(ctx, P, 0.9, 'rgba(140,80,50,0.6)', seed + 20); // あかちゃいろの 毛
      vineLeaf(ctx, base[0], base[1], ang, R, { ...KIWI_LEAF, tone: KIWI_TONE[tone], seed, ...o });
    };
    // は（つるの 上がわ。1まいごとに むき・ねじれを かえる）
    lf([40, -30], [51, -38], -0.42, 41, 1, 131, { up: 0.92, down: 0.76 });
    lf([-36, -34], [-46, -41], -2.62, 38, 0, 132, { up: 0.8, down: 0.94 });
    lf([-1, -31], [2.4, -50.5], -1.72, 41, 2, 133, { down: 0.88 }); // えだから もちあげて、赤ちゃいろの えを 見せる（えだの 上に じかに 立って いる ように 見えた）
    // みの え（1つずつ べつ）
    const stem = (pts) => { const S = vine(ctx, pts, [2.6, 1.9, 2, 2.8], { n: 14, fill: ['#b08a58', '#86603a', '#5f4024'], edge: '#3f2812' }); hairs(ctx, S, 0.6, 'rgba(110,76,40,0.6)', 7); };
    // 長さも まがりも 3本 べつべつ。まんなかと 右は ほとんど くっつく
    stem([[-61, -33], [-64, -27], [-62, -20], [-57.6, -14]]);
    stem([[-13, -31], [-9, -23], [-15, -14], [-14.6, -3.4]]);
    stem([[23, -31], [20, -26], [15.4, -21.4]]);
    kiwiFruit(ctx, 15, -22, 15.9, 19.6, -0.2, 142, { egg: 0.07, full: 0.88, face: 0.3, lit: [-0.3, -0.5], green: 0.42 });
    kiwiFruit(ctx, -57.4, -14.6, 16.8, 22.6, 0.12, 141, { egg: 0.13, full: 0.88, lit: [-0.42, -0.4], green: 0.34 });
    kiwiFruit(ctx, -14.6, -4, 14.8, 24.8, 0.05, 144, { egg: 0.13, full: 0.86, lit: [-0.44, -0.26], green: 0.2 });
    // つる（木に なった ちゃいろの つる。ところどころ ふしで ふくらむ）
    const V = stalk(ctx, [[-84, -30], [-70, -32], [-56, -33.6], [-36, -34.4], [-18, -31.4], [4, -31.4], [24, -31], [40, -30.4], [60, -28.6], [76, -30], [82, -32]], [7, 6.2, 7, 5.6, 6.4, 5.2, 6, 4.6, 4.8, 3.2, 2.2], ['#b6926c', '#7e5a3c', '#5a3c26'], '#38220f', 0.5, 56);
    roundStem(ctx, V, 'rgba(240,216,180,0.17)', 'rgba(26,14,6,0.18)');
    const q = seeded(134);
    const bark = [];
    const pits = [];
    for (let i = 3; i < 52; i += 2) {
      const f = 0.2 + q() * 0.6;
      bark.push([0, 1, 3].map((k) => mixPt(V.up[i + k], V.down[i + k], f + k * 0.03)));
      const p = mixPt(V.up[i], V.down[i], 0.15 + q() * 0.6);
      if (q() < 0.8) pits.push([p[0], p[1], 0.26 + q() * 0.26]);
    }
    lines(ctx, bark, 'rgba(48,26,10,0.45)', 0.5);
    dotsOf(ctx, pits, 'rgba(236,212,176,0.55)');
    cutEnd(ctx, V, ['#dcc29a', '#a07c52'], '#38220f');
    // 手前の 切った 実（じめんに 置く）
    kiwiCut(ctx, 60, 38.6, 18, 151);
  },
};

// ---------- レモン ----------
// み: たて 1.4 × よこ 1 の つむ形で、先が 乳首の ように でっぱる（でっぱりは 長さの 8ぶんの 1）。えの がわも ほそい くび。
//   カキ・ミカン・モモ・リンゴは えだに まるい 実が 2つなので、2つとも まよこから 見せて でっぱりを りんかくに 出し、むきを ちがえて ハの字に さげる。
//   先の でっぱりを 大きく して 横へ まげると、名前なしの テストで セイヨウナシや マンゴーの りんかくに 見えた → 芯は ほぼ まっすぐ、でっぱりは みじかく ほそく、両はしへ そろって ほそくなる だ円に。
//   色は つめたい きいろ（オレンジに よせると ミカンに なる）。ひょうめんに 小さな くぼみ。
// えだ: はの つけねに みどりの とげ。実や はに かさねず、白い ところへ 出す。
// 花: ほそながい 5まいの 花びら。うちがわは 白、そとがわは うすむらさき。すこし 下から 見た むきに して、手前の 花びらの そとがわと つぼみで むらさきを 見せる

// りんかく（t, はば）。えの がわは みじかい くび、先は なめらかに へこんで（かどを 作らない）、先の まるい とがりに なる
const LEMON = [[0, 0.08], [0.008, 0.17], [0.025, 0.225], [0.055, 0.3], [0.09, 0.43], [0.13, 0.575], [0.19, 0.745], [0.27, 0.895], [0.36, 0.98], [0.45, 1], [0.54, 0.98], [0.62, 0.925], [0.7, 0.825], [0.765, 0.69], [0.815, 0.535], [0.848, 0.4], [0.872, 0.3], [0.897, 0.245], [0.925, 0.218], [0.955, 0.186], [0.978, 0.13], [0.993, 0.06], [1, 0.02]];

function lemonFruit(ctx, axis, W, seed) {
  const q = seeded(seed);
  const f = spindle(axis, W, (t) => table(LEMON, t));
  const side = (sg) => LEMON.map(([t]) => { const g = 1 + (q() - 0.5) * 0.008; const [p, m] = [f(t, (sg * PI) / 2), f(t, 0)]; return mixPt(m, p, g); });
  const out = [...side(1), ...side(-1).reverse()];
  const k = W / 46;
  const mid = f(0.44, 0);
  shape(ctx, out, rgrad(ctx, mid[0] - W * 0.24, mid[1] - W * 0.3, W * 1.05, ['#fff8b4', '#fff07a', '#fde850', '#f8df3a', '#ecd02a'], mid[0], mid[1]), '#a88414', 0.5);
  within(ctx, out, () => {
    // えの がわと 先は、すこし みどりが のこる
    for (const [t, r, a] of [[0.03, 0.26, 0.4], [0.97, 0.18, 0.3]]) { const p = f(t, 0); glow(ctx, p[0], p[1], W * r, W * r, '158,176,40', a); }
    rimShade(ctx, out, k, '214,128,0', 0.028, 3.1);
    // でっぱりの つけねの くびれ（右下に かげ、左上に 光）
    const n = f(0.87, 0);
    glow(ctx, n[0] + W * 0.05, n[1] + W * 0.02, W * 0.16, W * 0.1, '170,122,0', 0.22);
    // くびの あさい みぞ（がくの 下から）と、先の 小さな めしべの あと
    const furrow = [-1.05, -0.6, -0.1, 0.42, 0.95].map((v) => [0.02, 0.06, 0.1, 0.14 + q() * 0.04].map((t) => f(t, v * (1 + t)).slice(0, 2)));
    multi(ctx, furrow.map((l) => sliver(l, 0, 0, W * 0.024)), 'rgba(150,130,10,0.5)');
    multi(ctx, furrow.map((l) => sliver(l, W * 0.018, 0, W * 0.02)), 'rgba(255,252,190,0.55)');
    const scar = f(0.99, 0.1);
    dotsOf(ctx, [[scar[0], scar[1], W * 0.016]], 'rgba(96,72,20,0.8)');
    // 皮の くぼみ（ほぼ 同じ 間かくで ずらす。ふちほど つまる）
    const [pit, lip] = [[], []];
    for (let i = 0; i < 1300; i++) {
      const p = f(0.02 + ((i + 0.5) / 1300) * 0.96, i * 2.39996 + (q() - 0.5) * 0.2);
      if (p[2] < 0.12) continue;
      const r = k * (0.19 + q() * 0.17) * (0.55 + 0.45 * p[2]);
      pit.push([p[0], p[1], r]);
      lip.push([p[0] + r * 0.8, p[1] + r * 0.9, r * 0.85]);
    }
    dotsOf(ctx, lip, 'rgba(255,253,206,0.6)');
    dotsOf(ctx, pit, 'rgba(186,140,8,0.4)');
    // つや（左上に ぼんやり。まんなかだけ すこし つよく）
    const g = [mid[0] - W * 0.2, mid[1] - W * 0.26];
    glow(ctx, g[0], g[1], W * 0.27, W * 0.31, '255,255,238', 0.6);
    glow(ctx, g[0] - W * 0.02, g[1] - W * 0.03, W * 0.13, W * 0.17, '255,255,252', 0.42);
  });
  // がく: くびに のる 小さな みどりの 5つの 先
  const [c, d] = [f(0.012, 0), f(0.1, 0)];
  const a = Math.atan2(d[1] - c[1], d[0] - c[0]);
  const cal = [];
  [-1.45, -0.8, 0, 0.75, 1.4].forEach((v, i, l) => {
    const len = W * (0.078 + 0.03 * Math.cos(v)) * (0.9 + q() * 0.2);
    cal.push([Math.cos(v) * len, Math.sin(v) * len * 1.05, 1]);
    if (i < 4) cal.push(pol((v + l[i + 1]) / 2, W * 0.06));
  });
  shape(ctx, place([[-W * 0.03, -W * 0.06], ...cal, [-W * 0.03, W * 0.06]], c[0], c[1], a), lgrad(ctx, c[0] - 4, c[1] - 3, c[0] + 4, c[1] + 4, ['#a9c462', '#7c9f46', '#557732']), '#35491a', 0.4);
  return f;
}

// つやの ある は 1まい。spine = まんなかの 線（つけね → 先）、up・down = 左右の はば（横を むいた はは かたがわを 0.65 くらいに。
// それより せまくしたり、先で 芯を つよく まげたり すると、はさみで 切った 半分の はに 見えた）。
// turned = せまい がわが おりかえって うすい うらがわが 見える は。ふちに ごく ひくい まるい 歯
function lemonLeaf(ctx, node, spine, w, { tone, up = 1, down = 1, seed, turned = false }) {
  const q = seeded(seed);
  const N = 40;
  const c = resample(spine, N + 1);
  const prof = (t) => (t < 0.44 ? Math.sin(((t / 0.44) * PI) / 2) ** 0.82 : Math.sin((((1 - t) / 0.56) * PI) / 2) ** (0.86 + 0.5 * Math.max(0, t - 0.8)));
  const at = (t, v) => {
    const x = Math.max(0, Math.min(1, t)) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const [p, m] = [mixPt(c[i], c[i + 1], x - i), [c[Math.max(0, i - 1)], c[Math.min(N, i + 2)]]];
    const l = Math.hypot(m[1][0] - m[0][0], m[1][1] - m[0][1]) || 1;
    const h = -v * (w / 2) * prof(Math.max(0, Math.min(1, t))) * (v < 0 ? up : down);
    return [p[0] + ((m[1][1] - m[0][1]) / l) * h, p[1] - ((m[1][0] - m[0][0]) / l) * h];
  };
  // え: つばさは ほとんど なく、はとの つなぎめに ふし
  const b = at(0, 0);
  const S = stalk(ctx, [node, mixPt(mixPt(node, b, 0.5), at(0.05, 0), 0.04), b], [2, 1.7, 2.1], ['#a8c468', '#6f9640'], '#33521f', 0.35, 10);
  lines(ctx, [[S.up[9], S.down[9]]], '#33521f', 0.4);
  const side = (sg) => {
    const o = [];
    for (let i = 0; i < 13; i++) {
      const t = 0.06 + ((i + (q() - 0.5) * 0.3) / 13) * 0.88;
      o.push(at(t, sg * 0.992), at(t + 0.04, sg * 1.016));
    }
    return o;
  };
  const out = [[...b, 1], at(0.03, -1), ...side(-1), [...at(1, 0), 1], ...side(1).reverse(), at(0.03, 1)];
  const [m0, m1] = [at(0.45, -1), at(0.45, 1)];
  const lit = m0[0] * 0.55 + m0[1] * 0.83 < m1[0] * 0.55 + m1[1] * 0.83 ? -1 : 1;
  const [p0, p1] = lit < 0 ? [m0, m1] : [m1, m0];
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], tone), '#1c4420', 0.5);
  const half = [];
  for (let i = 0; i <= 10; i++) half.push(at(i / 10, 0));
  for (let i = 10; i >= 0; i--) half.push(at(i / 10, -lit * 0.96));
  shape(ctx, half, 'rgba(10,40,18,0.18)');
  if (turned) { // おりかえった せまい がわ: うすい みどりの うら
    const sg = up < down ? -1 : 1;
    const back = [];
    for (let i = 0; i <= 10; i++) back.push(at(i / 10, 0));
    for (let i = 10; i >= 0; i--) back.push(at(i / 10, sg * 0.97));
    const [e0, e1] = [at(0.45, 0), at(0.45, sg)];
    shape(ctx, back, lgrad(ctx, e0[0], e0[1], e1[0], e1[1], ['#86ac62', '#b4d08a', '#c9de9f']));
  }
  const vs = [];
  const puff = [];
  const sh = [];
  for (let i = 0; i < 8; i++) {
    const t = 0.06 + i * 0.105 + (q() - 0.5) * 0.02;
    for (const sg of [-1, 1]) {
      vs.push([at(t, 0), at(t + 0.05, sg * 0.32), at(t + 0.1, sg * 0.64), at(t + 0.17, sg * 0.92)]);
      if (i < 7) sh.push(sliver([at(t + 0.015, 0), at(t + 0.065, sg * 0.32), at(t + 0.115, sg * 0.62), at(t + 0.17, sg * 0.84)], 0, 0, 1.3));
      // 革の ような つや: 脈と 脈の あいだの ふくらみに 光（あかるい がわを つよく）
      if (sg === lit || i % 2) puff.push([at(t + 0.04, sg * 0.16), at(t + 0.11, sg * 0.54), at(t + 0.17, sg * 0.8), at(t + 0.17, sg * 0.56), at(t + 0.12, sg * 0.18)]);
    }
  }
  multi(ctx, puff, 'rgba(236,250,216,0.24)');
  facets(ctx, sh, 'rgba(10,40,18,0.24)');
  curves(ctx, vs, 'rgba(200,226,160,0.62)', 0.34);
  const mid = [0, 0.2, 0.4, 0.6, 0.8, 0.97].map((t) => at(t, 0));
  multi(ctx, [sliver(mid, 0.5, 0.6, 1.5)], 'rgba(10,40,18,0.32)');
  stroke(ctx, mid, 'rgba(212,232,164,0.9)', 0.85);
  // ひろい つや
  stalk(ctx, [at(0.16, lit * 0.42), at(0.4, lit * 0.52), at(0.7, lit * 0.44)], [0.2, w * 0.09, 0.2], 'rgba(255,255,244,0.17)', null, 0, 14);
}

// とげ 1本（みどりで 先が ちゃいろ。まっすぐ かたい）
function lemonThorn(ctx, x, y, ang, len) {
  const T = (l) => place(l, x, y, ang, len);
  const [a, b] = T([[0, 0], [1, 0]]);
  // ねもとは すこし ひろがって 皮から はえる
  shape(ctx, T([[-0.03, -0.16], [0.08, -0.125], [0.22, -0.09], [0.55, -0.055], [1, 0, 1], [0.55, 0.055], [0.22, 0.092], [0.08, 0.13], [-0.03, 0.17]]), lgrad(ctx, a[0], a[1], b[0], b[1], ['#8fb050', '#86a44c', '#a48a46', '#7a4a24']), '#3d4a1e', 0.36);
  stroke(ctx, T([[0.06, -0.045], [0.7, -0.018]]), 'rgba(240,250,200,0.6)', 0.36);
}

// つぼみ（ほそながい たまご形。あわせめが 2本、そとがわは むらさき）
function lemonBud(ctx, from, x, y, ang, l) {
  stalk(ctx, [from, mixPt(from, [x, y], 0.5), [x, y]], [1.5, 1.4, 1.9], ['#a8c468', '#6f9640'], '#33521f', 0.35, 10);
  const T = (p) => place(p, x, y, ang, l);
  const out = T([[0, -0.17], [0.2, -0.27], [0.5, -0.3], [0.78, -0.24], [0.96, -0.1], [1, 0.02], [0.93, 0.14], [0.74, 0.27], [0.46, 0.3], [0.18, 0.26], [0, 0.17]]);
  const [a, b] = T([[0.4, -0.3], [0.5, 0.3]]).sort((m, n) => m[0] + m[1] - n[0] - n[1]);
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], ['#ead2ee', '#c99cd2', '#a673b4', '#835596']), '#533064', 0.4);
  within(ctx, out, () => {
    lines(ctx, [T([[0.02, -0.06], [0.45, -0.12], [0.98, 0.02]]), T([[0.04, 0.14], [0.5, 0.12], [0.96, 0.04]])], 'rgba(84,46,102,0.6)', 0.4);
    const p = T([[0.95, 0]])[0];
    glow(ctx, p[0], p[1], l * 0.34, l * 0.3, '252,240,250', 0.6);
    const g = mixPt(a, T([[0.45, 0]])[0], 0.4);
    glow(ctx, g[0], g[1], l * 0.24, l * 0.16, '255,246,255', 0.55);
  });
  shape(ctx, T([[-0.06, -0.12], [0.06, -0.2], [0.17, -0.17, 1], [0.13, -0.05], [0.2, 0.02, 1], [0.12, 0.08], [0.15, 0.19, 1], [0.04, 0.2], [-0.06, 0.12]]), '#86a84c', '#33521f', 0.32);
}

// ひらいた 花。(x, y) = 花の もと、ang = 花の むく むき、s = 花びらの 長さ
function lemonBloom(ctx, from, x, y, ang, s, seed) {
  const q = seeded(seed);
  stalk(ctx, [from, mixPt(from, [x, y], 0.5), [x, y]], [1.6, 1.5, 2.2], ['#a8c468', '#6f9640'], '#33521f', 0.35, 10);
  // L(前へ, よこへ): 花の むきを たてに した 点
  const L = (list) => place(list, x, y, ang, s);
  // 花びら 1まい: 芯の 線と はば。白い うちがわを いちばん 広く 見せ、purple = 'up' か 'down' の がわだけ そりかえって うすむらさきの そとがわが 見える
  // （ぜんぶ むらさきに すると ランや ユリに 見え、白い 花だと わからない。白だけだと カードに とけるので、うすい はいむらさきの かげと こい めの ふち）
  const petal = (spine, w, purple = null) => {
    const S = stalk(ctx, L(spine), w.map((v) => v * s), '#ffffff', '#7f7190', 0.42, 20);
    const [a, b] = [S.c[0], S.c[19]];
    within(ctx, S.outline, () => {
      shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], ['#c9bfd2', '#ece7f0', '#ffffff', '#ffffff', '#ebe4f0']));
      const rows = [0.24, 0.42, 0.6, 0.78].map((f) => [2, 7, 12, 16 + Math.round(q() * 2)].map((i) => mixPt(S.up[i], S.down[i], f)));
      curves(ctx, rows, 'rgba(150,136,168,0.34)', 0.28);
      // 右下の ふちの かげ
      const low = S.up[10][1] + S.up[10][0] * 0.5 > S.down[10][1] + S.down[10][0] * 0.5 ? S.up : S.down;
      for (const m of [0.16, 0.1, 0.05]) stroke(ctx, low, 'rgba(150,134,176,0.16)', s * m);
      if (purple) {
        const E = S[purple];
        const O = S[purple === 'up' ? 'down' : 'up'];
        const cut = S.c.map((c, i) => mixPt(E[i], O[i], 0.1 + 0.3 * Math.sin((i / 19) * PI) ** 0.8));
        shape(ctx, [...E, ...cut.reverse()], lgrad(ctx, a[0], a[1], b[0], b[1], ['#8e5c9e', '#a878b8', '#c8a0d2', '#dfc4e6']), 'rgba(116,76,138,0.7)', 0.3);
      }
    });
    return S;
  };
  // むこうの 2まい
  petal([[0.02, 0.04], [0.5, 0.2], [0.88, 0.4], [1.1, 0.68]], [0.2, 0.44, 0.48, 0.14]);
  petal([[0.02, -0.04], [0.56, -0.14], [0.98, -0.32], [1.2, -0.58]], [0.2, 0.44, 0.46, 0.14]);
  // よこの 2まい（ひらいて 先が そりかえる）
  petal([[0, 0.05], [0.24, 0.46], [0.27, 0.88], [0.06, 1.2]], [0.22, 0.46, 0.46, 0.14], 'down');
  petal([[0, -0.05], [0.24, -0.46], [0.22, -0.88], [-0.04, -1.16]], [0.22, 0.46, 0.46, 0.14], 'up');
  // おしべ: 白い 糸が つつの ように あつまり、先に 小さな きいろい やく。糸の あいだに すきまを あけ、たかさを ばらばらに
  // （白い かたまりに きいろい 点を そろえて のせると トウモロコシに 見えた）
  const fil = [];
  const tips = [];
  for (let i = 0; i < 13; i++) {
    const v = (i / 12) * 2 - 1;
    const h = 0.5 + 0.16 * Math.sqrt(1 - v * v) + (i % 2 ? 0.07 : -0.05) + (q() - 0.5) * 0.1;
    const [m, t] = L([[0.3, v * 0.2], [h, v * 0.31 + (q() - 0.5) * 0.05]]);
    fil.push([L([[0.04, v * 0.12]])[0], m, t]);
    tips.push(place([[-0.05, -0.022], [0.03, -0.028], [0.055, 0], [0.03, 0.028], [-0.05, 0.022]], t[0], t[1], ang + v * 0.5 + (q() - 0.5) * 0.7, s));
  }
  shape(ctx, L([[0, -0.13], [0.3, -0.21], [0.44, -0.23], [0.5, 0], [0.44, 0.23], [0.3, 0.21], [0, 0.13]]), 'rgba(150,140,166,0.8)');
  curves(ctx, fil, 'rgba(104,92,122,0.75)', 0.78);
  curves(ctx, fil, '#ffffff', 0.46);
  multi(ctx, tips, '#f2c224', '#94690a', 0.3);
  // 手前の 1まい（こちらへ たおれて さがる。がくの よこへ よけて、5まいめだと かぞえられる 長さに）
  petal([[0.05, 0.02], [0.06, 0.2], [-0.12, 0.44], [-0.46, 0.6]], [0.24, 0.46, 0.46, 0.14], 'down');
  shape(ctx, L([[-0.17, -0.12], [-0.02, -0.2], [0.09, -0.22, 1], [0.02, -0.08], [0.08, 0, 1], [0.0, 0.08], [0.02, 0.15, 1], [-0.08, 0.15], [-0.17, 0.12]]), '#86a84c', '#33521f', 0.35);
}

const LEMON_TONE = [['#7db45a', '#46853c', '#235a2c'], ['#64a04c', '#357236', '#1c4c28'], ['#a4cc6c', '#6ba64a', '#3f7c38']];

const lemon = {
  group: 'citrus', level: 1, similar: ['mandarin', 'persimmon'],
  box: [-98, -91, 100, 44],
  draw(ctx) {
    const lf = (node, spine, w, tone, seed, o = {}) => lemonLeaf(ctx, node, spine, w, { tone: LEMON_TONE[tone], seed, ...o });
    // は（たがいちがいに つく。実より すこし 長い くらい）
    lf([66, -51], [[73, -54], [82, -43], [88, -30], [92, -11]], 22, 1, 161, { up: 0.86 });
    lf([40, -48], [[43, -55.4], [51, -65], [61, -74.6], [77, -84]], 23.5, 0, 162);
    lf([14, -45.4], [[13, -53], [12.4, -64], [14, -76], [19.4, -88]], 21, 2, 163, { down: 0.68, turned: true });
    lf([-18, -39], [[-20, -47], [-23, -59], [-24.6, -71], [-23, -85]], 20, 1, 164, { up: 0.92 });
    lf([-52, -26], [[-60, -25], [-72, -15], [-82.6, -1], [-89.6, 19]], 24.5, 0, 165);
    // とげ（はの えの すぐ よこ。むき・長さを かえ、白い ところへ つき出す。はの ない ところに 2本 むかいあわせに すると、えだを つらぬく 1本の はりに 見えた）
    lemonThorn(ctx, 70, -51.8, -0.98, 19.5);
    lemonThorn(ctx, 17.6, -46.5, -0.78, 15);
    lemonThorn(ctx, -14, -40, -1.12, 14);
    // みの え
    const green = ['#b3cc70', '#7fa348', '#557a34'];
    vine(ctx, [[-22, -38], [-26, -32], [-28, -27]], [3, 2.8, 3.4], { n: 10, fill: green });
    vine(ctx, [[40, -48], [42, -42], [44, -37]], [3, 2.8, 3.4], { n: 10, fill: green });
    // 花と つぼみ（えだの 先の ふし。えだより 先に かく: あとから のせると、えの まるい はしが 見えて マッチぼうを おいた ように 見えた）
    lemonBud(ctx, [-60, -25], -76, -32, -2.9, 15);
    lemonBud(ctx, [-60, -25], -72, -42, -2.45, 10.5);
    lemonBloom(ctx, [-52, -26], -53, -48, -1.75, 15.5, 167);
    // えの 出る ふし: 小さな うろこの ような はが、えの もとを つつむ（下の はんぶんは えだに かくれる）
    for (const [x, y, a, l] of [[-53.1, -26.6, -1.95, 2.9], [-50.6, -27, -1.15, 2.5], [-60.4, -25.4, -1.95, 3.3]]) shape(ctx, place([[-0.2, -0.42], [0.45, -0.38], [1, 0], [0.45, 0.38], [-0.2, 0.42]], x, y, a, l), lgrad(ctx, x - 1, y, x + 1, y, ['#a8c468', '#789c46']), '#33521f', 0.3);
    // えだ
    const S = vine(ctx, [[96, -60], [82, -56], [66, -51], [52, -50], [40, -48], [20, -46], [2, -44], [-10, -41], [-22, -38], [-38, -32], [-52, -26], [-60, -25]], [6.4, 5.6, 6, 5, 5.4, 4.4, 4.8, 3.9, 4.4, 3.2, 3.2, 2], { n: 56, fill: ['#b0c474', '#7c9a4c', '#546f34'], edge: '#334a20' });
    cutEnd(ctx, S, ['#e8e6c0', '#a9ac74'], '#334a20');
    const q = seeded(166);
    lines(ctx, Array.from({ length: 22 }, (_, i) => { const k = 2 + Math.floor((i / 22) * 50); const f0 = 0.25 + q() * 0.5; return [mixPt(S.up[k], S.down[k], f0), mixPt(S.up[k + 2], S.down[k + 2], f0 + 0.03)]; }), 'rgba(60,80,34,0.4)', 0.4);
    // み 2つ（むきを ちがえて さげる）
    lemonFruit(ctx, [[-28, -27], [-33.4, -5], [-39, 16], [-45, 38]], 45, 171);
    lemonFruit(ctx, [[44, -37], [47.6, -16], [52, 5], [57, 27]], 43.5, 172);
  },
};

export const SPECIES = { bitterMelon, muskmelon, calabash, kiwifruit, lemon };
export const MARK_POINTS = {
  bitterMelon: [[-27, 30], [-70.6, 7.4], [69, 18.6], null],
  muskmelon: [[49, 24], [24, 41], [-86, 30], null],
  calabash: [[40.2, 9.6], [-36.2, 40], [-83.4, 19], [-65, -4]],
  kiwifruit: [[69, 29], [67, 41.5], [-74, 12], [-74, -62]],
  lemon: [[-46.8, 35.4], [69.6, -2], [-84, -38], [80.2, -67]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ。のこりの しるし も 見える） ----------
// つる・は・花・はこは 1まいめと 同じ（実だけが かわった ことが わかる ように）
bitterMelon.alt = {
  box: bitterMelon.box,
  draw: goyaRipe,
  marks: [[3, -15.8, 52.4]],
};
muskmelon.alt = {
  box: [-74, -60, 80, 56],
  draw: melonCut,
  marks: [[0, 73, 8], [3, -36, 14]],
};
calabash.alt = {
  box: [-36, -66, 78, 65],
  draw: gourdUse,
  marks: [[0, -13, 4]],
};
