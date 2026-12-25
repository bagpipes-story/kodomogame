// catalog/plant6.js — しょくぶつの ずかん画: のはらの くさばな（v0.27.1 で 足した 7種）。部品は plant.js。
// 描き方は plant2.js と 同じ（ねもとから 花までの 1かぶ。花・実は 大きく、くきを みじかく）。
// スミレ・レンゲソウ・カラスノエンドウ・ツユクサ・オオバコ・ドクダミ・オオオナモミ

import { PI, shape, stroke, disc, within, rgrad, lgrad, seeded } from '../draw.js';
import { TAU, place, tiltPts, stalk, petals, petalPts, leaf, soilShadow } from './plant.js';

// ---------- 共通の 小さな 道具 ----------
// たくさんの みじかい 線を 1つの パスで 描く（1本ずつ stroke すると おそい）
function lines(ctx, segs, color, w) {
  ctx.beginPath();
  for (const [a, b] of segs) {
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}
// たくさんの 小さな 玉を 1つの パスで
function dots(ctx, list, r, fill, edge = null, ew = 0.25) {
  ctx.beginPath();
  for (const [x, y, rr] of list) {
    const q = rr ?? r;
    ctx.moveTo(x + q, y);
    ctx.arc(x, y, q, 0, TAU);
  }
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = ew;
    ctx.stroke();
  }
}
const along = (p, a, l) => [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l];

// ハートがたの は（つけね (0,0) → 先 (len,0)。つけねの 左右が まるく はりだし、先は とがる）
function heartPts(len, w) {
  const up = [[-len * 0.1, -w * 0.14], [-len * 0.15, -w * 0.31], [-len * 0.05, -w * 0.45], [len * 0.15, -w * 0.5], [len * 0.4, -w * 0.41], [len * 0.64, -w * 0.25], [len * 0.84, -w * 0.1]];
  return [[0, 0, 1], ...up, [len, 0, 1], ...up.map(([x, y]) => [x, -y]).reverse()];
}

// はねの ように 小さな はが ならぶ は（マメの なかま）。(x, y) = つけね、ang = むき、pairs = 小さな はの 対の 数。
// terminal = 先に 1まい つく（レンゲソウ）、tendril = 先が まきひげに なる（カラスノエンドウ）。返す: じくの 先の 点
function pinnate(ctx, x, y, ang, len, pairs, ll, lw, { fill = '#6aa84a', edge = '#2f5a26', rachis = '#5c8a3e', terminal = true, notch = 0, droop = 0, seed = 1, start = 0.24, spread = 1.05 } = {}) {
  const q = seeded(seed);
  const pt = (t) => {
    const d = droop * len * t * t;
    return [x + Math.cos(ang) * len * t - Math.sin(ang) * d, y + Math.sin(ang) * len * t + Math.cos(ang) * d];
  };
  const dirAt = (t) => {
    const a = pt(Math.max(0, t - 0.03));
    const b = pt(Math.min(1, t + 0.03));
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  stroke(ctx, [pt(0), pt(0.35), pt(0.7), pt(1)], rachis, 0.75);
  const mids = [];
  const steps = terminal ? pairs : pairs - 1;
  for (let i = 0; i < pairs; i++) {
    const t = start + (1 - start) * (i / Math.max(1, steps)) * (terminal ? 0.92 : 1);
    const p = pt(t);
    const d = dirAt(t);
    for (const sg of [-1, 1]) {
      const a = d + sg * (spread + (q() - 0.5) * 0.22);
      const L = ll * (0.86 + q() * 0.24) * (1 - 0.18 * (i / pairs));
      shape(ctx, place(petalPts(L, lw * (0.9 + q() * 0.2), { pos: 0.56, base: 0.34, notch }), p[0], p[1], a), fill, edge, 0.3);
      mids.push([along(p, a, L * 0.1), along(p, a, L * 0.84)]);
    }
  }
  if (terminal) {
    const p = pt(1);
    const d = dirAt(1);
    shape(ctx, place(petalPts(ll * 0.95, lw, { pos: 0.56, base: 0.34, notch }), p[0], p[1], d), fill, edge, 0.3);
    mids.push([along(p, d, ll * 0.1), along(p, d, ll * 0.8)]);
  }
  lines(ctx, mids, 'rgba(226,242,196,0.6)', 0.28);
  return { tip: pt(1), dir: dirAt(1) };
}

// ---------- スミレ ----------
// 花（正面）: 上 2まい・よこ 2まい（つけねに 白い 毛）・下 1まい（白い つけねに こい すじ）。rot = かたむき
const V_EDGE = 'rgba(52,22,110,0.8)';
function violetFront(ctx, x, y, r, rot) {
  const pet = (len, w, a, fill) => {
    const pts = place(petalPts(len, w, { pos: 0.62, base: 0.36 }), x, y, rot + a);
    shape(ctx, pts, fill, V_EDGE, 0.4);
    return pts;
  };
  const purple = rgrad(ctx, x, y, r * 1.05, ['#9a72dc', '#7446c4', '#5a2ca6', '#4c2292']);
  pet(r * 0.98, r * 0.72, -PI / 2 - 0.44, purple);
  pet(r * 0.98, r * 0.72, -PI / 2 + 0.44, purple);
  pet(r * 0.96, r * 0.62, PI - 0.3, purple);
  pet(r * 0.96, r * 0.62, 0.3, purple);
  const low = pet(r * 1.06, r * 0.98, PI / 2, rgrad(ctx, x, y, r * 1.06, ['#ffffff', '#efe6fb', '#8a5ed2', '#5a2ca6']));
  within(ctx, low, () => {
    const veins = [];
    for (const g of [-0.42, -0.22, 0, 0.22, 0.42]) veins.push([along([x, y], rot + PI / 2 + g, r * 0.1), along([x, y], rot + PI / 2 + g * 1.25, r * (0.74 - Math.abs(g) * 0.4))]);
    lines(ctx, veins, 'rgba(48,16,110,0.8)', 0.45);
  });
  // よこの 花びらの つけねの 白い 毛
  const beard = [];
  for (const sg of [-1, 1]) for (let k = 0; k < 5; k++) beard.push([along([x, y], rot + (sg > 0 ? 0.3 : PI - 0.3) + (k - 2) * 0.16, r * 0.1), along([x, y], rot + (sg > 0 ? 0.3 : PI - 0.3) + (k - 2) * 0.2, r * 0.3)]);
  lines(ctx, beard, 'rgba(255,255,255,0.95)', 0.5);
  // まんなか（めしべの 先。オレンジの 小さな 玉 1つ）
  disc(ctx, x, y + r * 0.02, r * 0.085, '#e8a02a', 'rgba(140,80,10,0.7)', 0.25);
}
// 花（横）: dir = 1 で 右むき。うしろへ つきでる しっぽ（きょ）を 見せる。返す: えの つく 点
function violetSide(ctx, x, y, r, dir, tilt = 0) {
  const k = r / 10;
  const T = (pts) => place(pts, x, y, tilt * dir, k * dir, k);
  // きょ（うしろへ のびる ふくろ）
  const sp = T([[1.5, 0.6], [-4, 0.5], [-9, -0.4], [-13, -1.8]]);
  stalk(ctx, sp, [4.2 * k, 4.2 * k, 3.6 * k, 2.8 * k], ['#c3aee8', '#8d6acc'], V_EDGE, 0.4, 14);
  // 花びら: 上（うしろへ そる）→ よこ → 下（すじ）
  const pet = (len, w, a, fill) => {
    const pts = T(place(petalPts(len, w, { pos: 0.62, base: 0.4 }), 0, 0, a));
    shape(ctx, pts, fill, V_EDGE, 0.4);
    return pts;
  };
  const [cx, cy] = T([[0, 0]])[0];
  const purple = rgrad(ctx, cx, cy, r * 1.05, ['#9a72dc', '#7446c4', '#5a2ca6', '#4c2292']);
  pet(9.6, 5.4, -1.72, purple);
  pet(9.4, 4.4, -0.42, purple);
  const low = pet(10.6, 6.2, 0.52, rgrad(ctx, cx, cy, r * 1.06, ['#f4eefc', '#cdb8ee', '#7a4cc8', '#5a2ca6']));
  within(ctx, low, () => {
    const veins = [];
    for (const g of [-0.2, 0, 0.2]) veins.push([T([[1, 0.5]])[0], T(place([[7.4, 0]], 0, 0, 0.52 + g))[0]]);
    lines(ctx, veins, 'rgba(48,16,110,0.75)', 0.4);
  });
  // がく（みどりの 小さな は）
  shape(ctx, T([[0.5, -1.2, 1], [-3.6, -4.2], [-5.4, -3.2], [-2, -0.6, 1]]), '#5f9c42', '#2f5a26', 0.35);
  shape(ctx, T([[0.5, 1.4, 1], [-3.2, 4], [-5, 3.2], [-2, 1, 1]]), '#5f9c42', '#2f5a26', 0.35);
  return T([[-1.6, -2.2]])[0];
}

const violet = {
  group: 'fieldViolet', level: 2, similar: ['pansy', 'speedwell', 'japaneseIris', 'cyclamen'],
  box: [-52, -52, 54, 50],
  draw(ctx) {
    const G = 44;
    soilShadow(ctx, -30, 32, G + 2, 3);
    const rnd = seeded(77);
    const stemFill = ['#b7cf8c', '#8eae62'];
    // は: ながい え（上の ほうに うすい つばさ）の 先に、ほそながい へらの 形の は
    const leaves = [[-2.62, 22, 31, 10], [-2.2, 26, 33, 10.5], [-1.86, 18, 30, 10], [-1.2, 17, 29, 9.6], [-0.86, 25, 33, 10.5], [-0.46, 21, 31, 10], [-2.95, 14, 26, 9], [-0.14, 13, 26, 9]];
    const drawLeaf = ([a, sl, bl, bw], i) => {
      const bend = (a < -PI / 2 ? -1 : 1) * (0.1 + rnd() * 0.08);
      const base = [(i % 3 - 1) * 1.2, G];
      const mid = along(base, a - bend * 0.6, sl * 0.55);
      const end = along(base, a, sl);
      stalk(ctx, [base, mid, end], [1.5, 1.6, 2.6], stemFill, '#4c7434', 0.35, 12);
      leaf(ctx, end[0], end[1], a + bend, bl, bw, {
        pos: 0.26, tip: 0, round: 0.62, veins: 5, bend: bend * 0.35,
        fill: i % 2 ? ['#7ab552', '#5a9a40', '#417a32'] : ['#6aa84a', '#4f8f3a', '#3c7230'], edge: '#2f5a26',
      });
    };
    leaves.slice(6).forEach((L, i) => drawLeaf(L, i + 6));
    leaves.slice(0, 6).forEach(drawLeaf);
    // 花の え（ほそく、先で まがって 花が よこを むく）と 花
    const fStem = (pts) => stalk(ctx, pts, [1.3, 1.2, 1.1, 1], ['#c9b8a0', '#a08a6c'], '#6a5438', 0.35, 20);
    // 1) 左: 横むき（左を むく。きょが 右へ つきでる）
    const a1 = [-33, -22];
    const j1 = violetSideAnchor(a1, 14, -1, 0.1);
    fStem([[-1, G], [-8, 14], [-17, -24], [-24, -35], j1]);
    violetSide(ctx, a1[0], a1[1], 14, -1, 0.1);
    // 2) まんなか: 正面
    fStem([[0, G], [2, 10], [3, -20], [4, -33]]);
    violetFront(ctx, 4, -34, 15, 0.06);
    // 3) 右: 横むき（右を むく）
    const a3 = [38, -8];
    const j3 = violetSideAnchor(a3, 12.5, 1, 0.16);
    fStem([[1, G], [9, 18], [20, -10], [28, -20], j3]);
    violetSide(ctx, a3[0], a3[1], 12.5, 1, 0.16);
  },
};
// 横むきの 花の、えが つく 点（violetSide と 同じ 計算。えを 花より 先に 描く ため）
function violetSideAnchor([x, y], r, dir, tilt) {
  const k = r / 10;
  return place([[-1.6, -2.2]], x, y, tilt * dir, k * dir, k)[0];
}

// ---------- レンゲソウ（ゲンゲ） ----------
// 花の わ: ちょうの 形の 小さな 花が 7〜10こ、えの 先から 車の わの ように 外へ むく。
// 旗（上の 花びら）は こい べにむらさき、つばさと 舟（下の 花びら）は うすい ピンク〜白
function vetchWheel(ctx, cx, cy, n, L, seed) {
  const q = seeded(seed);
  const SQ = 0.6;
  const list = [];
  for (let i = 0; i < n; i++) list.push((i / n) * TAU + 0.2 + (q() - 0.5) * 0.18);
  list.sort((a, b) => Math.sin(a) - Math.sin(b));
  for (const a of list) {
    const T = (pts) => tiltPts(place(pts, cx, cy, a), cx, cy, SQ);
    const l = L * (0.92 + q() * 0.16);
    // がく（こい みどり〜むらさきの つつ）
    shape(ctx, T([[1, -1.3], [l * 0.26, -1.7], [l * 0.32, 0], [l * 0.26, 1.7], [1, 1.3]]), '#6a7a4a', '#3a4a2a', 0.3);
    // 旗（こい べにむらさき。つけねの 近くで 上へ 立つ）: 画面で 上に なる がわへ おこす
    const up = Math.cos(a) >= 0 ? -1 : 1;
    const ban = T(place(petalPts(l * 0.56, l * 0.46, { pos: 0.6, base: 0.4, notch: 0.1 }), l * 0.24, 0, up * 0.95));
    shape(ctx, ban, lgrad(ctx, cx, cy - L, cx, cy + L * 0.6, ['#dc5aae', '#b83490']), 'rgba(120,20,90,0.8)', 0.3);
    // 舟・つばさ（白〜うすい ピンク。外へ 長く のびて、先だけ べに色）
    const keel = T(place(petalPts(l * 0.8, l * 0.32, { pos: 0.62, base: 0.5 }), l * 0.22, 0.3, 0.06));
    shape(ctx, keel, '#fdeef6', 'rgba(170,70,130,0.75)', 0.3);
    within(ctx, keel, () => shape(ctx, T(place(petalPts(l * 0.4, l * 0.4, { pos: 0.5, base: 0.9 }), l * 0.72, 0.3, 0.06)), 'rgba(214,80,160,0.8)'));
  }
  disc(ctx, cx, cy, 1.6, '#6a7a4a');
}

const milkVetch = {
  group: 'fieldLegume', level: 2, similar: ['whiteClover', 'vetch', 'sensitivePlant', 'henbitDeadnettle'],
  box: [-60, -50, 62, 42],
  draw(ctx) {
    const G = 34;
    soilShadow(ctx, -52, 52, G + 4, 3.4);
    const stemFill = ['#b9cf84', '#8fae5c'];
    const leafO = { fill: '#6fae4c', edge: '#2f5a26', rachis: '#5c8a3e' };
    // じめんを はって から 立ち上がる くき（左右へ）
    stalk(ctx, [[0, G], [-14, G + 2], [-30, G - 1], [-42, G - 8]], [2.2, 2, 1.8, 1.2], stemFill, '#55783a', 0.4, 24);
    stalk(ctx, [[0, G], [13, G + 2], [28, G - 1], [41, G - 7]], [2.2, 2, 1.8, 1.2], stemFill, '#55783a', 0.4, 24);
    // は（小さな はが 4〜5対 ＋ 先に 1まい）
    pinnate(ctx, -42, G - 8, -2.6, 18, 4, 6, 4, { ...leafO, seed: 1 });
    pinnate(ctx, -30, G - 1, -2.05, 22, 5, 6.2, 4.2, { ...leafO, seed: 2, droop: -0.08 });
    pinnate(ctx, -14, G + 1, -1.25, 20, 5, 6, 4.2, { ...leafO, seed: 3, droop: 0.1 });
    pinnate(ctx, 13, G + 1, -1.95, 20, 5, 6, 4.2, { ...leafO, seed: 4, droop: -0.1 });
    pinnate(ctx, 28, G - 1, -1.1, 22, 5, 6.2, 4.2, { ...leafO, seed: 5, droop: 0.08 });
    pinnate(ctx, 41, G - 7, -0.55, 18, 4, 6, 4, { ...leafO, seed: 6 });
    pinnate(ctx, -3, G, -2.8, 24, 5, 6.2, 4.2, { ...leafO, seed: 7, droop: 0.12 });
    pinnate(ctx, 3, G, -0.36, 24, 5, 6.2, 4.2, { ...leafO, seed: 8, droop: -0.12 });
    // 花の え（ながく まっすぐ）と 花の わ
    const fs = (pts) => stalk(ctx, pts, [1.9, 1.7, 1.5], stemFill, '#55783a', 0.4, 18);
    fs([[-22, G], [-33, 10], [-35, -14]]);
    fs([[0, G], [2, 4], [1, -24]]);
    fs([[22, G], [34, 12], [37, -8]]);
    vetchWheel(ctx, -35, -17, 8, 22, 11);
    vetchWheel(ctx, 1, -28, 9, 24, 12);
    vetchWheel(ctx, 37, -11, 8, 21.5, 13);
  },
};

// ---------- カラスノエンドウ ----------
// ちょうの 形の 花（横むき）。(x, y) = つけね、ang = むき、s = 大きさ（花の 長さ）、flip = 旗を 立てる がわ
function peaFlower(ctx, x, y, ang, s, flip = 1) {
  const k = s / 12;
  const T = (pts) => place(pts, x, y, ang, k, k * flip);
  // 旗（大きな 上の 花びら。あかむらさき）
  shape(ctx, T([[3, -0.4], [4.4, -5.6], [7.6, -9], [10.6, -8.8, 1], [11.6, -9.6], [13.4, -6.4], [12.4, -3], [9, -0.8], [5, 0.3]]),
    lgrad(ctx, x, y - s, x, y + s * 0.4, ['#d665b4', '#bb3f98']), 'rgba(110,20,84,0.8)', 0.35);
  lines(ctx, [[T([[5, -1]])[0], T([[10.6, -7]])[0]], [T([[5.4, -0.6]])[0], T([[12, -5]])[0]]], 'rgba(120,24,96,0.55)', 0.3);
  // つばさ（こい むらさき）と 舟
  shape(ctx, T(place(petalPts(9.4, 4.6, { pos: 0.62, base: 0.4 }), 3.2, 0.5, 0.12)), '#8b2a84', 'rgba(70,14,70,0.8)', 0.35);
  // がく（みどりの つつ。先が とがって わかれる）
  shape(ctx, T([[0, -1.3], [3.4, -1.8], [5.4, -2.6, 1], [4.4, -0.4], [5.6, 1, 1], [4, 1.2], [5, 2.6, 1], [3, 1.8], [0, 1.3]]), '#6f9a4a', '#35602a', 0.3);
}
// まきひげ（先が くるくる まく）。p = はじまり、a = むき、len = まっすぐな ところ、dir = まく むき
function tendril(p, a, len, dir, turns = 1.6, r0 = 3) {
  const pts = [p, along(p, a, len * 0.5)];
  const c0 = along(along(p, a, len), a + (dir * PI) / 2, r0);
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ang = a - (dir * PI) / 2 + dir * t * turns * TAU;
    pts.push(along(c0, ang, r0 * (1 - t * 0.72)));
  }
  return pts;
}

const vetch = {
  group: 'fieldLegume', level: 3, similar: ['milkVetch', 'sensitivePlant', 'edamame', 'broadBean', 'sweetPea'],
  box: [-55, -66, 45, 52],
  draw(ctx) {
    const G = 45;
    soilShadow(ctx, -22, 14, G + 2, 2.6);
    const stemFill = ['#b4cc80', '#88a858'];
    const leafO = { fill: '#6aa84a', edge: '#2f5a26', rachis: '#5c8a3e', terminal: false, notch: 0.1, spread: 0.92 };
    // くき（かどばって、ふしごとに すこし おれる）
    const nodes = [[-6, G], [-9, 24], [-3, 4], [-8, -16], [-2, -34], [-6, -48]];
    // は: ふしから 左右 こうごに。先は えだわかれした まきひげ
    const leafAt = (i, a, len, seed, droop) => {
      const [x, y] = nodes[i];
      const R = pinnate(ctx, x, y, a, len, 6, 10, 3.2, { ...leafO, seed, droop });
      const dir = Math.cos(a) > 0 ? 1 : -1;
      stroke(ctx, tendril(R.tip, R.dir, 7, dir), '#5c8a3e', 0.55);
      stroke(ctx, tendril(R.tip, R.dir - dir * 0.7, 5, -dir, 1.3, 2.4), '#5c8a3e', 0.5);
      stroke(ctx, tendril(R.tip, R.dir + dir * 0.6, 4.4, dir, 1.2, 2.2), '#5c8a3e', 0.45);
    };
    leafAt(1, -2.86, 36, 21, 0.1);
    leafAt(2, -0.3, 38, 22, -0.08);
    leafAt(3, -2.9, 36, 23, 0.06);
    leafAt(4, -0.36, 36, 24, -0.1);
    leafAt(5, -2.95, 26, 25, 0.12);
    // さや: 右下に みどりの わかい さや、左下に くろく じゅくした さや
    const pod = (x, y, a, L, W, fill, edge, bumpC) => {
      const S = stalk(ctx, [[x, y], along([x, y], a, L * 0.5), along([x, y], a + 0.06, L)], [1.4, W, W * 0.94, 1.2], fill, edge, 0.4, 20);
      const bumps = [];
      for (let i = 4; i < 17; i += 2) bumps.push([[S.up[i][0] * 0.62 + S.down[i][0] * 0.38, S.up[i][1] * 0.62 + S.down[i][1] * 0.38], [S.up[i + 1][0] * 0.5 + S.down[i + 1][0] * 0.5, S.up[i + 1][1] * 0.5 + S.down[i + 1][1] * 0.5]]);
      lines(ctx, bumps, bumpC, 1.3);
      const tip = along([x, y], a + 0.06, L);
      stroke(ctx, [tip, along(tip, a - 0.5, 2.6)], edge, 0.5);
    };
    pod(-8, 23, -0.2, 34, 5.4, ['#9cc468', '#6f9c48'], '#3d6a2c', 'rgba(60,110,44,0.35)');
    pod(-9, 25, 2.62, 32, 5.2, ['#3a3430', '#15110f'], '#0a0807', 'rgba(110,100,92,0.45)');
    stalk(ctx, nodes, [2.4, 2.2, 2, 1.8, 1.5, 1.1], stemFill, '#55783a', 0.4, 36);
    // 花（はの つけねに 1〜2こ。えは ほとんど ない）
    peaFlower(ctx, -3, 3, -0.86, 17, 1);
    peaFlower(ctx, -3, 5, -0.2, 15, 1);
    peaFlower(ctx, -8, -17, -2.28, 17, -1);
    peaFlower(ctx, -2, -35, -0.8, 14, 1);
  },
};

// ---------- ツユクサ ----------
// は（ささの 形。たての すじが 平行に とおる）
function dayLeaf(ctx, x, y, a, len, w, bend = 0) {
  const L = leaf(ctx, x, y, a, len, w, { pos: 0.34, veins: 0, vein: null, bend, fill: ['#7dba56', '#5c9e42', '#447e34'], edge: '#2f5a26' });
  within(ctx, L.out, () => {
    const v = [];
    for (const g of [-0.62, -0.3, 0, 0.3, 0.62]) v.push([L.at(0.03, g * 0.8), L.at(0.32, g), L.at(0.66, g), L.at(0.97, g * 0.5)]);
    for (const s of v) stroke(ctx, s, 'rgba(226,242,196,0.6)', 0.4);
  });
  return L;
}
// 花: 2つに おれた ふねの 形の みどりの は（ほう）から 出る。上に あおい 花びら 2まい（ネズミの 耳の よう）、
// 下に 小さな 白い 花びら、まんなかに きいろい おしべ（みじかい 3本）と 長く まがった おしべ
function dayFlower(ctx, x, y, s, ang, flip = 1) {
  const k = s / 10;
  const T = (pts) => place(pts, x, y, ang, k * flip, k);
  // あおい 花びら（うしろ）
  const pet = (a, len, w) => {
    const pts = T(place(petalPts(len, w, { pos: 0.66, base: 0.14 }), 0.4, -7.4, a));
    const c = T([[0.4, -7.4]])[0];
    shape(ctx, pts, rgrad(ctx, c[0], c[1], len * k, ['#9cc0fb', '#3f7ff0', '#2a62da', '#2050c4']), 'rgba(22,52,150,0.8)', 0.4);
    return pts;
  };
  pet(-PI / 2 - 0.66, 12.4, 12.6);
  pet(-PI / 2 + 0.58, 12, 12.2);
  // 長い おしべ 2本と めしべ（下へ まがって つきでる）
  const fil = [[[0.6, -8], [4.6, -9.4], [8.6, -6.6], [9.6, -3.6]], [[0.6, -8], [5.6, -11], [10.4, -9], [11.8, -6]], [[0.6, -8], [3.8, -8.4], [7, -4.6], [7.2, -1.4]]];
  for (const f of fil) stroke(ctx, T(f), 'rgba(236,240,250,0.98)', 0.62);
  for (const f of fil) stroke(ctx, T(f), 'rgba(120,140,200,0.55)', 0.22);
  const an = T([[9.6, -3.4], [11.8, -5.8]]);
  for (const p of an) disc(ctx, p[0], p[1], 0.9 * k, '#b88a3a', 'rgba(90,60,20,0.7)', 0.25);
  // ふねの 形の ほう（2つに おれて 花を つつむ）
  const boat = T([[-8.6, -1.4], [-7.4, -5.6], [-3.4, -8.2], [2.4, -8.4], [7.4, -6.2], [10.4, -2.6, 1], [6, 1.2], [0, 2.6], [-5.6, 1.6]]);
  const c0 = T([[-6, -8], [6, 3]]);
  shape(ctx, boat, lgrad(ctx, c0[0][0], c0[0][1], c0[1][0], c0[1][1], ['#86c05c', '#5e9e44', '#44803a']), '#2f5a26', 0.45);
  within(ctx, boat, () => {
    for (const g of [0.22, 0.44, 0.66, 0.86]) stroke(ctx, T([[-8.2 + g * 2, -1 - g * 1.2], [-4 + g * 2, -7.6 + g * 6.6], [3 + g, -7.8 + g * 7.4], [10.2, -2.6]]), 'rgba(226,242,196,0.5)', 0.35);
  });
  // 小さな 白い 花びら（下）
  shape(ctx, T(place(petalPts(5.6, 3.4, { pos: 0.6, base: 0.3, tip: 1 }), 1.2, -7.6, 0.5)), '#ffffff', 'rgba(150,160,190,0.8)', 0.3);
  // きいろい おしべ（みじかい 3本。先が X の 形の きいろい かざり）: 三角に かためて 1つの きいろい かたまりに
  const st = T([[0.2, -13.4], [-1.9, -11], [2.3, -10.8], [0.6, -9]]);
  for (let i = 0; i < 3; i++) stroke(ctx, [T([[0.5, -8]])[0], st[i]], 'rgba(236,240,250,0.95)', 0.5);
  dots(ctx, st.slice(0, 3).map(([px, py]) => [px, py, 1.55 * k]), 1, '#f6cf1e', 'rgba(170,120,0,0.75)', 0.3);
  disc(ctx, st[3][0], st[3][1], 1.05 * k, '#eab516', 'rgba(150,100,0,0.7)', 0.25);
}

const dayflower = {
  group: 'dayflower', level: 2, similar: ['speedwell'],
  box: [-76, -46, 56, 46],
  draw(ctx) {
    const G = 36;
    soilShadow(ctx, -60, 30, G + 3, 3.2);
    const stemFill = ['#b9d488', '#8cb25c'];
    const rnd = seeded(5);
    // くき（じめんを はって ふしから ねを 出し、先が 立ち上がる）。ふしが ふくらむ
    const main = [[-60, G - 1], [-40, G + 1], [-20, G - 1], [-2, G - 3], [14, 20], [24, 2], [30, -12]];
    const br = [[-20, G - 1], [-26, 18], [-36, 2], [-40, -8]];
    // むこうの は
    dayLeaf(ctx, -40, G, -1.9, 27, 9, -0.1);
    dayLeaf(ctx, 14, 20, -2.5, 28, 9.4, -0.08);
    dayLeaf(ctx, -36, 2, -0.5, 24, 8.4, 0.1);
    const roots = [];
    for (const x of [-40, -20]) for (let k = 0; k < 3; k++) roots.push([[x + k - 1, G + 1], [x + (k - 1) * 3 + (rnd() - 0.5), G + 6 + rnd() * 2]]);
    lines(ctx, roots, 'rgba(150,120,90,0.8)', 0.45);
    stalk(ctx, br, [2.4, 2.2, 2, 1.8], stemFill, '#4c7434', 0.4, 20);
    stalk(ctx, main, [2.6, 2.8, 2.8, 2.8, 2.6, 2.3, 2], stemFill, '#4c7434', 0.4, 40);
    // ふし（は の さやが くきを つつむ）
    for (const [x, y] of [[-40, G + 1], [-20, G - 1], [-2, G - 3], [14, 20], [24, 2], [-26, 18]]) stroke(ctx, [[x - 1.6, y - 1.4], [x + 1.4, y + 1.6]], 'rgba(60,100,44,0.7)', 0.6);
    // 手前の は
    dayLeaf(ctx, -58, G - 1, -2.3, 22, 8, -0.1);
    dayLeaf(ctx, -2, G - 3, -0.5, 30, 10, 0.12);
    dayLeaf(ctx, 24, 2, -0.2, 30, 9.6, 0.1);
    dayLeaf(ctx, -26, 18, -2.75, 24, 8.4, -0.1);
    dayLeaf(ctx, 30, -12, -2.2, 22, 8, -0.06);
    // 花（えだの 先）
    dayFlower(ctx, 34, -15, 15, 0.1, 1);
    dayFlower(ctx, -41, -11, 13.6, -0.12, -1);
  },
};

// ---------- オオバコ ----------
// は（じめんの 面で）: え ＋ はばの ひろい たまごがた。たての すじ 5本が つけねから 先へ ゆみなりに とおる
function plantainLeaf(ctx, a, p, L, W, G, far, seed) {
  const q = seeded(seed);
  const SQ = 0.5;
  const T = (pts) => tiltPts(place(pts, 0, G, a), 0, G, SQ);
  const h = (t) => (W / 2) * Math.sin(PI * t ** 0.62) ** 0.72;
  const side = (sg) => {
    const o = [];
    for (let i = 1; i <= 11; i++) {
      const t = i / 12;
      o.push([p + L * t, sg * h(t) * (1 + (q() - 0.5) * 0.07)]);
    }
    return o;
  };
  const out = T([[0, -2], [p * 0.6, -2.2], [p, -2.8], ...side(-1), [p + L, 0], ...side(1).reverse(), [p, 2.8], [p * 0.6, 2.2], [0, 2]]);
  const c = T([[p + L * 0.4, 0]])[0];
  shape(ctx, out, far ? lgrad(ctx, 0, G - 26, 0, G, ['#4f8a3c', '#5c9a44']) : rgrad(ctx, c[0], c[1] - 3, L * 0.8, ['#8cc262', '#68a84a', '#4f8f3c']), '#2f5a26', 0.5);
  within(ctx, out, () => {
    for (const g of [-0.74, -0.4, 0, 0.4, 0.74]) {
      const v = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        v.push([p * 0.5 + (p * 0.5 + L * 0.97) * t, g * h(Math.min(0.97, Math.max(0.03, t * 0.97))) * (t < 0.12 ? t / 0.12 : 1)]);
      }
      stroke(ctx, T(v), far ? 'rgba(206,230,180,0.4)' : 'rgba(226,242,196,0.62)', g === 0 ? 0.6 : 0.42);
    }
  });
}
// ほ（ほそながい つつ。小さな 花が びっしり。とちゅうに 白っぽい おしべが 出る）
function plantainSpike(ctx, pts, seed) {
  const q = seeded(seed);
  const n = 44;
  stalk(ctx, pts, [2, 1.9, 1.8, 1.7], ['#b4cc80', '#88a858'], '#55783a', 0.4, 20);
  const S = stalk(ctx, pts.slice(1), [1.8, 4.4, 4.8, 4.4, 2.2], ['#a8c070', '#748f48'], '#4a6a34', 0.4, n);
  const beads = [];
  const fuzz = [];
  const tips = [];
  for (let i = 9; i < n - 1; i++) {
    const u = S.up[i], d = S.down[i];
    for (const f of [0.22, 0.5, 0.78]) beads.push([u[0] + (d[0] - u[0]) * (f + (i % 2) * 0.1), u[1] + (d[1] - u[1]) * (f + (i % 2) * 0.1)]);
    // まんなか あたりは 花が さいて いて、おしべが よこへ つきでる
    if (i > 17 && i < 32) {
      for (const [a, b] of [[u, d], [d, u]]) {
        const len = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
        const o = [a[0] + ((a[0] - b[0]) / len) * (1.6 + q() * 1.6), a[1] + ((a[1] - b[1]) / len) * (1.6 + q() * 1.6) - 0.6 + q()];
        fuzz.push([a, o]);
        tips.push(o);
      }
    }
  }
  dots(ctx, beads, 0.62, 'rgba(60,90,40,0.55)');
  lines(ctx, fuzz, 'rgba(150,140,160,0.8)', 0.3);
  dots(ctx, tips, 0.62, '#cdb9e2', 'rgba(110,90,140,0.7)', 0.2);
}

const plantainWeed = {
  group: 'plantain', level: 2, similar: ['shepherdsPurse'],
  box: [-47, -62, 47, 50],
  draw(ctx) {
    const G = 30;
    soilShadow(ctx, -44, 44, G + 4, 4);
    const rnd = seeded(31);
    const leaves = [];
    const N = 8;
    for (let i = 0; i < N; i++) leaves.push({ a: (i / N) * TAU + 0.36 + (rnd() - 0.5) * 0.25, p: 11 + rnd() * 4, L: 30 + rnd() * 5, W: 23 + rnd() * 4, seed: 40 + i });
    leaves.sort((m, n2) => Math.sin(m.a) - Math.sin(n2.a));
    // かぶの まんなか（はの えが あつまる ところ。えの あいだに 白い すきまを 作らない）
    shape(ctx, [[-13, G], [-9, G - 5], [0, G - 6.5], [9, G - 5], [13, G], [9, G + 5], [0, G + 6.5], [-9, G + 5]], '#4f8a3c');
    for (const L of leaves) if (Math.sin(L.a) < 0.1) plantainLeaf(ctx, L.a, L.p, L.L, L.W, G, true, L.seed);
    plantainSpike(ctx, [[-2, G], [-9, 4], [-17, -30], [-20, -56]], 1);
    plantainSpike(ctx, [[0, G], [2, 0], [3, -34], [2, -58]], 2);
    plantainSpike(ctx, [[2, G], [11, 6], [22, -22], [27, -44]], 3);
    for (const L of leaves) if (Math.sin(L.a) >= 0.1) plantainLeaf(ctx, L.a, L.p, L.L, L.W, G, false, L.seed);
  },
};

// ---------- ドクダミ ----------
// は（ハートがた。こい みどりで ふちが 赤むらさきを おびる）
function dokuLeaf(ctx, x, y, a, len, w, flip = 1) {
  const out = place(heartPts(len, w), x, y, a, 1, flip);
  const [p0, p1] = place([[len * 0.4, -w * 0.5], [len * 0.4, w * 0.5]], x, y, a, 1, flip);
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], ['#5c9a4c', '#44803e', '#356a36']), '#5a2c3c', 0.5);
  within(ctx, out, () => {
    ctx.beginPath();
    ctx.moveTo(out[0][0], out[0][1]);
    for (const p of out) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(150,48,74,0.42)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    const v = [];
    for (const [g, l] of [[0, 0.95], [0.42, 0.7], [-0.42, 0.7], [0.95, 0.46], [-0.95, 0.46]]) v.push([[x, y], place([[Math.cos(g) * len * l, Math.sin(g) * len * l]], x, y, a, 1, flip)[0]]);
    lines(ctx, v, 'rgba(214,236,190,0.6)', 0.45);
  });
}
// 花: 白い 4まい（花びらに 見える は。大きさは ふぞろい）が 十字に ひらき、まんなかから きいろい ほが 立つ
function dokuFlower(ctx, x, y, s, rot, seed) {
  // v0.27.1 見なおし: 白い 4まい（ほう）が 小さく、まんなかの ほの ほうが 大きく 見えた → 4まいを 大きく、ほを みじかく ほそく
  const lens = [1.66, 1.36, 1.78, 1.26].map((v) => v * s);
  const ws = [1.14, 1.0, 1.22, 0.92].map((v) => v * s);
  petals(ctx, x, y, 4, (i) => lens[(i + seed) % 4], (i) => ws[(i + seed) % 4], {
    rot, squash: 0.74, tilt: 0, r0: s * 0.06,
    fill: rgrad(ctx, x, y, s * 1.2, ['#f2f4e6', '#ffffff', '#ffffff', '#eef1ea']), edge: 'rgba(128,142,120,0.9)', edgeW: 0.45,
    opts: { pos: 0.56, base: 0.3 }, vein: 'rgba(170,186,160,0.6)',
  });
  // ほ（うすい きいろの つつ。小さな 花の つぶ）
  const S = stalk(ctx, [[x, y + s * 0.1], [x + s * 0.03, y - s * 0.5], [x + s * 0.08, y - s * 1.08]], [s * 0.32, s * 0.36, s * 0.3, s * 0.16], ['#f6eea6', '#d8c658'], 'rgba(128,112,30,0.85)', 0.4, 20);
  const beads = [];
  for (let i = 2; i < 19; i++) for (const f of [0.26, 0.56, 0.82]) beads.push([S.up[i][0] + (S.down[i][0] - S.up[i][0]) * (f + (i % 2) * 0.1), S.up[i][1] + (S.down[i][1] - S.up[i][1]) * (f + (i % 2) * 0.1)]);
  dots(ctx, beads, s * 0.05, 'rgba(150,128,30,0.6)');
}

const dokudami = {
  group: 'dokudami', level: 3, similar: ['whiteClover', 'skunkCabbage'],
  box: [-52, -58, 52, 50],
  draw(ctx) {
    const G = 44;
    soilShadow(ctx, -26, 26, G + 2, 3);
    const stemFill = ['#c08a86', '#94585c'];
    const st = (pts, w) => stalk(ctx, pts, w, stemFill, '#5a2c3c', 0.4, 28);
    const pet = (from, to) => stroke(ctx, [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 1.2], to], '#94585c', 1.3);
    const A = [[-5, G], [-10, 22], [-6, 0], [-13, -20], [-12, -32]];
    const B = [[4, G], [10, 24], [7, 6], [17, -10], [22, -18]];
    // むこうの は
    pet([-10, 22], [-22, 14]); dokuLeaf(ctx, -22, 14, -2.7, 24, 23);
    pet([7, 6], [0, -2]); dokuLeaf(ctx, 0, -2, -1.9, 20, 19);
    st(A, [2.6, 2.4, 2.2, 2, 1.8]);
    st(B, [2.6, 2.4, 2.2, 2, 1.8]);
    // えだ（右の くきから 出る 花の え）
    st([[17, -10], [28, -14], [35, -24]], [1.6, 1.5, 1.4]);
    // 手前の は（ふしから こうごに）
    pet([10, 24], [22, 20]); dokuLeaf(ctx, 22, 20, -0.3, 26, 25);
    pet([-6, 0], [-18, -4]); dokuLeaf(ctx, -18, -4, -2.95, 27, 26);
    pet([17, -10], [28, -2]); dokuLeaf(ctx, 28, -2, 0.1, 22, 21);
    pet([-13, -20], [-3, -24]); dokuLeaf(ctx, -3, -24, -0.6, 17, 16);
    pet([-10, 22], [-2, 26]); dokuLeaf(ctx, -2, 26, 0.5, 18, 17);
    // 花
    dokuFlower(ctx, -12, -37, 12.5, 0.5, 0);
    dokuFlower(ctx, 23, -22, 10.5, 0.2, 1);
    dokuFlower(ctx, 37, -28, 9.6, 0.9, 2);
  },
};

// ---------- オオオナモミ（ヒッツキムシ） ----------
// は: はばの ひろい 三角〜ハートがた。あさく 3つに わかれ、ふちに あらい ぎざぎざ。ざらざら
function cockleLeaf(ctx, x, y, a, len, w, seed, flip = 1) {
  const q = seeded(seed);
  const tab = [[0, 0.62], [0.1, 0.86], [0.24, 1], [0.36, 0.92], [0.46, 0.74], [0.56, 0.72], [0.7, 0.56], [0.85, 0.3], [1, 0]];
  const f = (t) => {
    for (let i = 1; i < tab.length; i++) if (t <= tab[i][0]) return tab[i - 1][1] + ((tab[i][1] - tab[i - 1][1]) * (t - tab[i - 1][0])) / (tab[i][0] - tab[i - 1][0]);
    return 0;
  };
  const side = (sg) => {
    const o = [];
    const N = 22;
    for (let i = 0; i < N; i++) {
      const t = 0.01 + (i / N) * 0.96;
      const tooth = i % 2 ? 1 : 0.9 - q() * 0.05;
      o.push([len * t, sg * (w / 2) * f(t) * tooth, 1]);
    }
    return o;
  };
  const out = place([[0, 0, 1], [-len * 0.1, -w * 0.16], [-len * 0.1, -w * 0.27], ...side(-1), [len, 0, 1], ...side(1).reverse(), [-len * 0.1, w * 0.27], [-len * 0.1, w * 0.16]], x, y, a, 1, flip);
  const [p0, p1] = place([[len * 0.4, -w * 0.5], [len * 0.4, w * 0.5]], x, y, a, 1, flip);
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], ['#84b858', '#629c44', '#4a8238']), '#2f5a26', 0.5);
  within(ctx, out, () => {
    const P = (u, v) => place([[len * u, w * v]], x, y, a, 1, flip)[0];
    // つけねから 3本の 太い 脈（まんなかと 左右の でっぱりへ）＋ えだ
    for (const s of [[P(0, 0), P(0.5, 0), P(0.97, 0)], [P(0, 0), P(0.14, -0.2), P(0.3, -0.42)], [P(0, 0), P(0.14, 0.2), P(0.3, 0.42)]]) stroke(ctx, s, 'rgba(226,242,196,0.75)', 0.7);
    const v = [];
    for (const t of [0.3, 0.46, 0.62, 0.78]) for (const sg of [-1, 1]) v.push([P(t, 0), P(t + 0.16, sg * 0.36 * f(t + 0.16))]);
    lines(ctx, v, 'rgba(226,242,196,0.55)', 0.4);
  });
}
// み（いが）: だえんで、かぎの ように 先が まがった とげに おおわれる。先に 2本の 太い つの
function bur(ctx, x, y, a, L, W, seed) {
  const q = seeded(seed);
  const T = (pts) => place(pts, x, y, a);
  const body = [];
  for (let i = 0; i < 20; i++) {
    const t = (i / 20) * TAU;
    body.push([L * 0.5 + Math.cos(t) * L * 0.5, Math.sin(t) * W * 0.5 * (1 - 0.1 * Math.cos(t))]);
  }
  // とげ: からだの 上（うちがわ）と ふちから、中心から 外へ。先が かぎに まがる
  const mk = (px, py, len) => {
    const dx = px - L * 0.5, dy = (py * L) / W;
    const dir = Math.atan2(dy, dx) + (q() - 0.5) * 0.5;
    const tip = along([px, py], dir, len);
    const hook = along(tip, dir + (q() < 0.5 ? 1 : -1) * 2.0, len * 0.42);
    return [T([[px, py], tip]), T([tip, hook])];
  };
  const back = [];
  const front = [];
  for (let i = 0; i < 26; i++) {
    const t = (i / 26) * TAU + q() * 0.1;
    if (Math.cos(t) > 0.9) continue; // 先の 2本の つのの ところには とげを 出さない（つのが かくれる）
    const s = mk(L * 0.5 + Math.cos(t) * L * 0.47, Math.sin(t) * W * 0.47, 3.4 + q() * 1.2);
    back.push(...s);
  }
  for (let i = 0; i < 24; i++) {
    const t = q() * TAU;
    const r = 0.12 + Math.sqrt(q()) * 0.3;
    const s = mk(L * 0.5 + Math.cos(t) * L * r, Math.sin(t) * W * r, 2.4 + q() * 0.9);
    front.push(...s);
  }
  // 先の つの（2本。内がわへ まがる）
  for (const sg of [-1, 1]) shape(ctx, T([[L * 0.88, sg * W * 0.14], [L * 1.06, sg * W * 0.27], [L * 1.26, sg * W * 0.12, 1], [L * 1.06, sg * W * 0.05], [L * 0.9, -sg * W * 0.02]]), '#9a8a42', '#3e3418', 0.45);
  lines(ctx, back, '#5c4e22', 0.55);
  const c = T([[L * 0.38, -W * 0.14]])[0];
  shape(ctx, T(body), rgrad(ctx, c[0], c[1], L * 0.75, ['#cfc674', '#a89c4c', '#84722e', '#6a5a24']), '#3e3418', 0.5);
  lines(ctx, front, '#4a3e1a', 0.5);
  lines(ctx, front.filter((_, i) => i % 2 === 0).map(([p]) => [p, [p[0] + 0.01, p[1] + 0.01]]), 'rgba(226,218,150,0.55)', 0.8);
}

const cocklebur = {
  group: 'fieldAster', level: 2, similar: ['chestnut', 'wildThistle'],
  box: [-64, -58, 64, 56],
  draw(ctx) {
    const stemFill = ['#b0c078', '#86985a'];
    const st = (pts, w, n = 24) => stalk(ctx, pts, w, stemFill, '#4c5c34', 0.45, n);
    const main = [[4, 54], [0, 30], [2, 6], [-4, -18], [-2, -34]];
    // むこうの は（ながい えの 先）
    st([[2, 6], [-14, 0], [-26, -8]], [1.6, 1.5, 1.4], 14);
    cockleLeaf(ctx, -26, -8, -2.5, 36, 36, 1);
    st([[-4, -18], [8, -30], [16, -36]], [1.5, 1.4, 1.3], 14);
    cockleLeaf(ctx, 16, -36, -0.7, 26, 26, 2);
    // くき（ざらざらで、こい むらさきの 点が ある）
    const S = st(main, [4.4, 4, 3.6, 3, 2.4], 36);
    const spots = [];
    const q = seeded(8);
    for (let i = 2; i < 34; i++) spots.push([S.up[i][0] + (S.down[i][0] - S.up[i][0]) * (0.2 + q() * 0.6), S.up[i][1] + (S.down[i][1] - S.up[i][1]) * (0.2 + q() * 0.6), 0.3 + q() * 0.25]);
    dots(ctx, spots, 0.4, 'rgba(90,40,70,0.6)');
    // 手前の は
    st([[0, 30], [18, 26], [30, 22]], [1.8, 1.6, 1.5], 14);
    cockleLeaf(ctx, 30, 22, 0.25, 34, 36, 3);
    st([[0, 30], [-16, 34], [-28, 32]], [1.8, 1.6, 1.5], 14);
    cockleLeaf(ctx, -28, 32, 2.75, 32, 34, 4, -1);
    cockleLeaf(ctx, -2, -34, -1.75, 22, 22, 5);
    // み（はの つけねに かたまって つく）: 大きく
    bur(ctx, 5, 2, -0.5, 21, 13, 11);
    bur(ctx, 6, 10, 0.3, 22, 13.5, 12);
    bur(ctx, -1, 6, -2.5, 20, 12.5, 13);
    bur(ctx, -3, -16, -2.9, 18, 11.5, 14);
    bur(ctx, 0, -14, -0.9, 19, 12, 15);
    bur(ctx, 2, 14, 1.3, 19, 12, 16);
  },
};

export const SPECIES = {
  violet,
  milkVetch,
  vetch,
  dayflower,
  plantainWeed,
  dokudami,
  cocklebur,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  violet: [[4, -34], [-22, -22], [32, 28]],
  milkVetch: [[1, -28], [-50, -17], [-40, 14]],
  vetch: [[3, -8], [-44, 10], [-36, 36]],
  dayflower: [[25, -36], [35, -33], [36, -19], [20, 26]],
  plantainWeed: [[-30, 30], [28, 36], [3, -40]],
  dokudami: [[-20, -38], [-11, -50], [34, 16]],
  cocklebur: [[18, 8], [26, 14], [44, 26]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
