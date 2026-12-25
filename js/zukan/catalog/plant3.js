// catalog/plant3.js — しょくぶつの ずかん画: かだん・にわの はな（v0.27.0）。部品は plant.js。
// チューリップ・アサガオ・ヒマワリ・コスモス・パンジー・スイセン・アジサイ・ホウセンカ。
// どれも ねもとから 花までの 1かぶ（アジサイは 花の ついた えだ）。花を 大きく 見せる ため、くきは 実物より みじかめ。
// 花の 色は いちばん よく 見る 色（チューリップ＝赤、アサガオ＝青むらさき、コスモス＝ピンク、パンジー＝むらさきと きいろ、アジサイ＝青）

import { PI, shape, stroke, disc, within, trace, rgrad, lgrad, seeded, snake } from '../draw.js';
import { TAU, place, tiltPts, leaf, stalk, petalPts, soilShadow } from './plant.js';

// ---------- この ファイルの 部品 ----------

// たくさんの みじかい 線を 1つの パスで 描く（1本ずつ stroke すると おそい）
function lines(ctx, segs, color, w) {
  ctx.beginPath();
  for (const seg of segs) {
    ctx.moveTo(seg[0][0], seg[0][1]);
    for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i][0], seg[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// たくさんの 小さな まるを 1つの パスで ぬる
function spots(ctx, list, r, color) {
  ctx.beginPath();
  for (const [x, y, rr] of list) {
    const q = rr ?? r;
    ctx.moveTo(x + q, y);
    ctx.arc(x, y, q, 0, TAU);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// いくつかの 形を 1つの パスで ぬって ふちを つける（アジサイの 小さな 花など）
function multi(ctx, polys, fill, edge = null, w = 0.4) {
  ctx.beginPath();
  for (const p of polys) trace(ctx, p, true);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

// おびの ような ほそながい は（チューリップ・スイセン）。芯の 点と はば。まんなかに うすい すじ
function blade(ctx, pts, widths, fill, edge, vein = 'rgba(235,245,225,0.5)', n = 30) {
  const S = snake(pts, widths, n);
  const [x0, y0] = S.up[n >> 1];
  const [x1, y1] = S.down[n >> 1];
  shape(ctx, S.outline, Array.isArray(fill) ? lgrad(ctx, x0, y0, x1, y1, fill) : fill, edge, 0.5);
  if (vein) stroke(ctx, S.c.slice(1, n - 2), vein, 0.6);
  return S;
}

// 形を わに ならべる（花びらの 形を 自分で きめる とき）。mk(i) = つけね (0,0) → 先 (len,0) の 点の ならび。
// squash・tilt = ななめから 見た つぶれ。むこう（上）から 手前の じゅんに 返す
function ringOf(cx, cy, n, mk, { rot = 0, squash = 1, tilt = 0, r0 = 0, jit = null } = {}) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU + (jit ? jit(i) : 0);
    const pts = tiltPts(place(mk(i), cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, a), cx, cy, squash, tilt);
    list.push({ i, a, pts, depth: Math.sin(a) });
  }
  return squash < 1 ? list.sort((p, q) => p.depth - q.depth) : list;
}

// ---------- チューリップ ----------
// 横から 見た コップ形の 花（花びら 6まい: 外 3まい・内 3まい。横からは 手前の 3まいと むこうの 先が 見える）。
// くきは まっすぐ 1本。はは はばが ひろく 長く、ふちが なみうち、くきの ねもとを だく。はの 色は 白っぽい みどり
const tulip = {
  group: 'lily', level: 1, similar: ['narcissus', 'cyclamen'],
  box: [-42, -66, 42, 58],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -26, 26, G + 2, 3);
    const leafFill = ['#a9c8a0', '#86ae84', '#6a9670'];
    const leafEdge = '#44704e';
    // むこうの は（ほそめ・こい 色）
    blade(ctx, [[1, G], [4, 30], [9, 6], [17, -12], [24, -20]], [9, 13, 13, 9, 4, 0.8], ['#7fa67e', '#5f8c68'], leafEdge);
    // くき
    stalk(ctx, [[0, G], [1.2, 24], [0.6, 0], [0, -18]], [4.4, 4, 3.8, 3.6], ['#b4d290', '#7fa860'], '#4a7038', 0.5);
    // 手前の は 2まい（左は 大きく そとへ そる。右は 先が たれる）
    const L1 = blade(ctx, [[-1, G], [-7, 34], [-17, 12], [-27, -6], [-37, -16]], [10, 17, 19, 15, 8, 1], leafFill, leafEdge);
    const L2 = blade(ctx, [[1.5, G], [9, 36], [21, 20], [31, 12], [38, 14]], [10, 16, 17, 12, 6, 1], leafFill, leafEdge);
    // はの ふちの なみ（うすい かげ）
    for (const S of [L1, L2]) {
      for (const k of [8, 13, 18]) stroke(ctx, [S.up[k], [(S.up[k][0] * 2 + S.c[k + 1][0]) / 3, (S.up[k][1] * 2 + S.c[k + 1][1]) / 3]], 'rgba(60,100,70,0.3)', 0.6);
    }
    // 花: つけね (0,-18)、高さ 44。むこうの 花びらの 先 → 左右 → まんなか の じゅん
    const red = (x0, x1) => lgrad(ctx, x0, 0, x1, 0, ['#f0584a', '#e23a2c', '#bf2420']);
    const edge = '#8a1616';
    const by = -17;
    // むこうの 内がわの 花びら（先だけ 見える。こい 赤）
    shape(ctx, [[-9, -40], [-6, -56], [-1.5, -63.5], [2, -56], [3, -40]], '#b8201e', edge, 0.45);
    shape(ctx, [[1, -40], [4, -55], [7.5, -62], [10.5, -55], [11, -40]], '#b0201c', edge, 0.45);
    // 左の 花びら
    const left = [[-1, by], [-9, by - 2.5], [-15.5, by - 11], [-17.5, by - 23], [-15.5, by - 35], [-11, by - 43.5], [-8.2, by - 46.5], [-6, by - 40], [-4, by - 24], [-1, by - 8]];
    shape(ctx, left, red(-18, -2), edge, 0.5);
    // 右の 花びら
    const right = [[1, by], [9.5, by - 2.5], [16, by - 11], [18.5, by - 23], [17, by - 34], [13.5, by - 42], [11, by - 44.5], [8, by - 38], [5, by - 24], [1.5, by - 8]];
    shape(ctx, right, lgrad(ctx, 2, 0, 19, 0, ['#d93026', '#c42820', '#a81c1a']), edge, 0.5);
    // まんなかの 花びら（手前。いちばん あかるい）
    const mid = [[0, by + 0.6], [-6, by - 3], [-10.6, by - 14], [-11.4, by - 27], [-8, by - 39], [-2.6, by - 46], [0.4, by - 47.6], [3.6, by - 45.4], [8.6, by - 38], [11.4, by - 26], [10.4, by - 13], [6, by - 3]];
    shape(ctx, mid, lgrad(ctx, -12, 0, 12, 0, ['#f46a58', '#ea4636', '#cc2a22']), edge, 0.55);
    // 花びらの たての すじ（まんなかは うすく あかるい、ふちへ こい）
    within(ctx, mid, () => {
      stroke(ctx, [[0, by - 2], [0.3, by - 24], [0.4, by - 46]], 'rgba(255,190,170,0.5)', 1.6);
      lines(ctx, [[[-4.5, by - 6], [-6.4, by - 24], [-4.6, by - 40]], [[4.5, by - 6], [6.6, by - 24], [5, by - 39]], [[-8, by - 12], [-9, by - 26]], [[8, by - 12], [9, by - 26]]], 'rgba(140,20,20,0.28)', 0.45);
    });
    within(ctx, left, () => lines(ctx, [[[-8, by - 6], [-13.6, by - 22], [-11.6, by - 40]], [[-11, by - 8], [-15.6, by - 24]]], 'rgba(120,16,16,0.3)', 0.45));
    within(ctx, right, () => lines(ctx, [[[8, by - 6], [14, by - 22], [12.4, by - 38]], [[12, by - 9], [16.4, by - 24]]], 'rgba(100,12,12,0.3)', 0.45));
    // 花の つけね（くきと つながる ところ。うすい みどり）
    shape(ctx, [[-3.2, by - 1.4], [0, by + 1.4], [3.2, by - 1.4], [1.6, by - 3.4], [-1.6, by - 3.4]], 'rgba(170,200,120,0.85)', null);
  },
};

// ---------- アサガオ ----------
// ぼうに まきつく つる（上から 見て 左まき＝手前では 左下から 右上へ のぼる）。花は ラッパ形で、正面から 見ると まるく、
// 白い すじが 5本 ほしの 形に 入る（曜）。はは 3つに わかれる（まんなかが 長い）
function gloryLeafPts(len) {
  const k = len / 40;
  const half = [[2, 0, 1], [-5, -6], [-4, -13], [3, -17.5], [11, -19.5], [15.5, -18.5, 1], [17, -11], [20, -8.4], [27, -9.6], [34, -6], [40, 0, 1]];
  const up = half.map(([x, y, c]) => (c ? [x * k, y * k, 1] : [x * k, y * k]));
  const down = half.slice(1, -1).reverse().map(([x, y, c]) => (c ? [x * k, -y * k, 1] : [x * k, -y * k]));
  return [...up, ...down];
}
function gloryLeaf(ctx, from, at, ang, len, flip = 1, far = false) {
  // は の え（つるから はの つけねへ）
  stroke(ctx, [from, [(from[0] + at[0]) / 2, (from[1] + at[1]) / 2 - 1.5], at], '#4f7a36', 1.5);
  stroke(ctx, [from, [(from[0] + at[0]) / 2, (from[1] + at[1]) / 2 - 1.5], at], '#7aa650', 0.8);
  const P = (pts) => place(pts, at[0], at[1], ang, 1, flip);
  const out = P(gloryLeafPts(len));
  const [[ax, ay], [bx, by]] = P([[len * 0.4, -len * 0.45], [len * 0.4, len * 0.45]]);
  shape(ctx, out, far ? '#4c8a3c' : lgrad(ctx, ax, ay, bx, by, ['#7dba54', '#5c9e42', '#45833a']), '#2f5a26', 0.5);
  const k = len / 40;
  within(ctx, out, () => {
    stroke(ctx, P([[1 * k, 0], [20 * k, 0], [39 * k, 0]]), 'rgba(226,242,196,0.65)', 0.7);
    lines(ctx, [P([[3 * k, 0], [8 * k, -10 * k], [14 * k, -17 * k]]), P([[3 * k, 0], [8 * k, 10 * k], [14 * k, 17 * k]]),
      P([[14 * k, 0], [20 * k, -5 * k], [26 * k, -8 * k]]), P([[14 * k, 0], [20 * k, 5 * k], [26 * k, 8 * k]]),
      P([[24 * k, 0], [29 * k, -4 * k], [33 * k, -5.6 * k]]), P([[24 * k, 0], [29 * k, 4 * k], [33 * k, 5.6 * k]])], 'rgba(226,242,196,0.5)', 0.45);
  });
}
const morningGlory = {
  group: 'gardenBindweed', level: 1, similar: ['sweetPotato', 'balloonFlower', 'fourOClock', 'nemophila', 'gentian'],
  box: [-48, -72, 48, 60],
  draw(ctx) {
    const G = 56;
    soilShadow(ctx, -18, 18, G + 1, 2.6);
    const vineD = '#4f7a36';
    const vineL = '#86b058';
    // つるの らせん: y が 上がる ごとに ぼうの まわりを まわる。むこうがわの 半分を 先に 描く
    const turns = [];
    for (let y = G - 2; y > -64; y -= 13) turns.push(y);
    const back = turns.map((y) => [[3.4, y - 6.5], [0, y - 9.6], [-3.4, y - 13]]);
    lines(ctx, back, '#3f6a30', 2);
    // ぼう（竹の 色）
    stalk(ctx, [[0, G + 1], [0, 0], [0, -69]], [2.6, 2.5, 2.3], ['#d8c998', '#b3a06a'], '#7e6c40', 0.45, 12);
    lines(ctx, [[[-1.2, 30], [1.2, 30]], [[-1.2, -4], [1.2, -4]], [[-1.1, -38], [1.1, -38]]], 'rgba(110,92,50,0.7)', 0.5);
    // 手前の つる（左下 → 右上）
    const front = turns.map((y) => [[-3.4, y], [-1.6, y - 2.2], [1.6, y - 4.4], [3.4, y - 6.5]]);
    lines(ctx, front, vineD, 2.3);
    lines(ctx, front, vineL, 1.2);
    // つるの 先（ぼうの 上で くるりと まく）
    stroke(ctx, [[-3.4, -61], [-1, -64], [2.6, -66.5], [5, -69.4], [3.6, -71.4]], vineD, 1.6);
    stroke(ctx, [[-3.4, -61], [-1, -64], [2.6, -66.5], [5, -69.4], [3.6, -71.4]], vineL, 0.8);

    // は（花の うしろに なる ものから）
    gloryLeaf(ctx, [-3, -57], [-11, -61], PI + 0.12, 22, 1, true);
    gloryLeaf(ctx, [-3, 5], [-13, 9], PI - 0.42, 30, -1);
    gloryLeaf(ctx, [3, -9], [14, -8], 0.3, 31);
    gloryLeaf(ctx, [-3, 31], [-13, 37], PI - 0.2, 28, 1);
    gloryLeaf(ctx, [3, 38], [13, 42], 0.22, 27, -1);

    // ---- つぼみ（右。ねじれた ほそい つぼみ）
    stroke(ctx, [[3, 24], [8, 25], [11, 22]], vineD, 1.5);
    stroke(ctx, [[3, 24], [8, 25], [11, 22]], vineL, 0.8);
    const bud = place([[0, -1.8], [5, -3.2], [11, -3], [17, -1.6], [21, 0, 1], [17, 1.6], [11, 3], [5, 3.2], [0, 1.8]], 11, 22, -0.95);
    shape(ctx, bud, lgrad(ctx, 11, 22, 24, 6, ['#e9ecfa', '#aab0ee', '#6a6ad6']), '#4a48a8', 0.45);
    within(ctx, bud, () => lines(ctx, [[-2, 0], [2.5, 0], [7, 0], [11.5, 0]].map(([x]) => place([[x, 3.4], [x + 5, 0], [x + 8, -3.4]], 11, 22, -0.95)), 'rgba(60,56,160,0.55)', 0.45));
    multi(ctx, [-0.5, 0, 0.5].map((d) => place([[-1, -1.2 + d * 2.2], [3, -1.6 + d * 3.4], [8, d * 5.2, 1], [3, 1 + d * 3.4], [-1, 1.2 + d * 2.2]], 11, 22, -0.95)), '#5c9e42', '#2f5a26', 0.35);

    // ---- 横むきの 花（右上）: ほそい つつが 先で ラッパの ように ひらく
    const sx = 6, sy = -40; // がくの つけね
    stroke(ctx, [[3, -34], [5, -37], [sx, sy]], vineD, 1.6);
    stroke(ctx, [[3, -34], [5, -37], [sx, sy]], vineL, 0.9);
    const rimC = [29, -58];
    const ang = Math.atan2(rimC[1] - sy, rimC[0] - sx); // 花の じく
    const axis = (d, v) => [sx + Math.cos(ang) * d - Math.sin(ang) * v, sy + Math.sin(ang) * d + Math.cos(ang) * v];
    const L = Math.hypot(rimC[0] - sx, rimC[1] - sy);
    const rimPts = (r, sq, n = 20) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        out.push(axis(L + Math.cos(a) * r * sq, Math.sin(a) * r));
      }
      return out;
    };
    // ふちの むこうがわ（花の 内がわが 見える）
    const rim = rimPts(17.5, 0.42);
    // つつ（白っぽい）→ ラッパ（青むらさき）
    const cone = [axis(0, -1.5), axis(L * 0.35, -2.6), axis(L * 0.68, -6.5), axis(L * 0.93, -17.5), axis(L + 4, -15), axis(L + 7.2, 0), axis(L + 4, 15), axis(L * 0.93, 17.5), axis(L * 0.68, 6.5), axis(L * 0.35, 2.6), axis(0, 1.5)];
    const [c0x, c0y] = axis(0, 0);
    const [c1x, c1y] = axis(L, 0);
    shape(ctx, cone, lgrad(ctx, c0x, c0y, c1x, c1y, ['#f4f2fb', '#e6e4f8', '#9a9ae6', '#5a58cc']), '#3f3c9c', 0.5);
    // つつの 外がわの 白い すじ（曜の うら）
    within(ctx, cone, () => lines(ctx, [[axis(4, 0), axis(L * 0.6, 0), axis(L + 6, 0)], [axis(4, -1), axis(L * 0.6, -3.4), axis(L, -12)], [axis(4, 1), axis(L * 0.6, 3.4), axis(L, 12)]], 'rgba(255,255,255,0.55)', 1.1));
    // ひらいた 口（だ円。内がわは うすい 色 → のどは 白）
    shape(ctx, rim, rgrad(ctx, c1x, c1y, 17, ['#ffffff', '#e4e2f8', '#7a7adc', '#5452c8']), '#3f3c9c', 0.5);
    within(ctx, rim, () => {
      const rays = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + 0.4;
        rays.push([axis(L, 0), axis(L + Math.cos(a) * 17 * 0.42, Math.sin(a) * 17)]);
      }
      lines(ctx, rays, 'rgba(255,255,255,0.8)', 1.5);
    });
    // がく（みどりの とがった 片が つつの ねもとを つつむ）
    multi(ctx, [-0.9, -0.3, 0.3, 0.9].map((d) => [axis(-1, d * 1.6 - 0.9), axis(5, d * 3.4 - 1.1), axis(11.5, d * 4.6, 1), axis(5, d * 3.4 + 1.1), axis(-1, d * 1.6 + 0.9)]), '#5c9e42', '#2f5a26', 0.35);

    // ---- 正面の 花（左）: まるい 花。5本の 白い すじが ほしの 形、まんなか（のど）は 白い
    const fx = -25, fy = -31, R = 20.5;
    stroke(ctx, [[-3, -22], [-8, -25], [-14, -28]], vineD, 1.6);
    const face = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      // 5つの ゆるい でっぱり（すじの 先が すこし へこむ）
      const r = R * (1 - 0.035 * Math.cos(5 * (a - 0.25)) + 0.012 * Math.sin(3 * a));
      face.push([fx + Math.cos(a) * r, fy + Math.sin(a) * r]);
    }
    shape(ctx, face, rgrad(ctx, fx, fy, R, ['#ffffff', '#f3f1fc', '#a9a8ec', '#6462d4', '#4e4cc4', '#4644b8']), '#34328e', 0.55);
    within(ctx, face, () => {
      // 曜（白い すじ）: まんなかで ほそく、とちゅうで ふとく、ふちで また ほそい
      const rays = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + 0.25;
        rays.push(place([[2, 0, 1], [R * 0.4, -1.5], [R * 0.72, -1.25], [R * 1.02, -0.3], [R * 1.02, 0.3], [R * 0.72, 1.25], [R * 0.4, 1.5]], fx, fy, a));
      }
      multi(ctx, rays, 'rgba(255,255,255,0.82)');
      // 花びらの しわ（ふちへ むかう うすい 線）
      const folds = [];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU + 0.09;
        folds.push([[fx + Math.cos(a) * R * 0.5, fy + Math.sin(a) * R * 0.5], [fx + Math.cos(a) * R * 0.97, fy + Math.sin(a) * R * 0.97]]);
      }
      lines(ctx, folds, 'rgba(40,36,140,0.16)', 0.4);
    });
    // のどの おく（うすい きいろ）と しべ
    disc(ctx, fx, fy, 2.6, rgrad(ctx, fx, fy, 2.6, ['#f4ecb4', '#f8f6e4', 'rgba(255,255,255,0)']));
    spots(ctx, [[fx - 0.6, fy - 0.3], [fx + 0.7, fy + 0.2], [fx, fy + 0.8]], 0.5, '#e8dca0');
  },
};

// ---------- ヒマワリ ----------
// 大きな 花（あたま）: まんなかは ちゃいろの 小さな 花の あつまり（たねが できる ところ。うずまきに ならぶ）、
// まわりを きいろい 花びらが 2だんで かこむ。うしろに みどりの 片。くきは ふとく、毛が ある。はは ハート形で 大きい
// ヒマワリの は: ハート形（つけねが まるく くぼみ、先が とがる）。ふちは あさい ぎざぎざ
function heartLeaf(ctx, x, y, ang, len, w, flip, fill) {
  const h = w / 2;
  const prof = (t) => (t < 0.3 ? Math.sin((t / 0.3) * (PI / 2)) ** 0.5 : Math.cos(((t - 0.3) / 0.7) * (PI / 2)) ** 0.85);
  const side = (sg) => {
    const out = [[-len * 0.1, sg * h * 0.34], [-len * 0.09, sg * h * 0.7], [len * 0.02, sg * h * 0.92]];
    const N = 11;
    for (let k = 0; k < N; k++) {
      const t0 = 0.1 + (k / N) * 0.84;
      const t1 = t0 + 0.05;
      out.push([len * t0, sg * h * prof(t0) * 0.94, 1]);
      out.push([len * t1, sg * h * prof(t1) * 1.02, 1]);
    }
    return out;
  };
  const P = (pts) => place(pts, x, y, ang, 1, flip);
  const out = P([[len * 0.05, 0, 1], ...side(-1), [len, 0, 1], ...side(1).reverse()]);
  const [[ax, ay], [bx, by]] = P([[len * 0.4, -h], [len * 0.4, h]]);
  shape(ctx, out, lgrad(ctx, ax, ay, bx, by, fill), '#2a5424', 0.5);
  within(ctx, out, () => {
    stroke(ctx, P([[len * 0.05, 0], [len * 0.5, 0], [len * 0.98, 0]]), 'rgba(214,236,180,0.6)', 0.8);
    const v = [];
    for (const sg of [-1, 1]) {
      // つけねから 3本の 太い 脈が 手のひらの ように 出る ＋ 先の ほうの 脈
      v.push(P([[len * 0.06, 0], [len * 0.12, sg * h * 0.5], [len * 0.2, sg * h * 0.9]]));
      v.push(P([[len * 0.08, 0], [len * 0.3, sg * h * 0.42], [len * 0.5, sg * h * 0.74]]));
      v.push(P([[len * 0.4, 0], [len * 0.55, sg * h * 0.28], [len * 0.7, sg * h * 0.46]]));
      v.push(P([[len * 0.62, 0], [len * 0.73, sg * h * 0.16], [len * 0.84, sg * h * 0.26]]));
    }
    lines(ctx, v, 'rgba(214,236,180,0.45)', 0.5);
  });
}
const sunflower = {
  group: 'gardenAster', level: 1, similar: ['cosmos', 'dandelion'],
  box: [-50, -70, 50, 62],
  draw(ctx) {
    const G = 58;
    soilShadow(ctx, -24, 24, G + 1, 3);
    const rnd = seeded(77);
    const green = ['#74b04c', '#559640', '#3f7c34'];
    const petiole = (a, b) => {
      stroke(ctx, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1.2], b], '#3f7030', 2.6);
      stroke(ctx, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1.2], b], '#8fbc62', 1.5);
    };
    // むこうの は
    petiole([3, 47], [-5, 47]);
    heartLeaf(ctx, -5, 47, PI - 0.28, 26, 23, 1, ['#5a9a40', '#4a8a3a', '#3a7430']);
    // くき（ふとい。毛が ある）
    const S = stalk(ctx, [[4, G], [5, 30], [3, 6], [-1, -10]], [7, 6.4, 5.8, 5.4], ['#a9cc7c', '#6f9e50'], '#3f6a30', 0.55, 28);
    const hair = [];
    for (let i = 2; i < 27; i++) {
      for (const [side, sg] of [[S.up, -1], [S.down, 1]]) {
        const [x, y] = side[i];
        if (rnd() < 0.85) hair.push([[x, y], [x + sg * (1.3 + rnd() * 0.9), y - 0.9 - rnd() * 0.8]]);
      }
    }
    lines(ctx, hair, 'rgba(70,110,50,0.75)', 0.3);
    lines(ctx, [S.c.slice(2, 26).map(([x, y]) => [x - 1.4, y])], 'rgba(235,250,205,0.4)', 0.9);
    // 手前の は 3まい
    petiole([5, 36], [14, 37]);
    heartLeaf(ctx, 14, 37, 0.42, 32, 28, 1, green);
    petiole([2, 20], [-9, 18]);
    heartLeaf(ctx, -9, 18, PI - 0.3, 36, 32, -1, green);
    petiole([4, 8], [14, 3]);
    heartLeaf(ctx, 14, 3, 0.16, 34, 30, 1, green);

    // ---- 花（正面 すこし 左むき: よこに すこし つぶす）
    const cx = -4, cy = -36, R = 17.5;
    const SQ = 0.93, TL = PI / 2;
    const T = (pts) => tiltPts(pts, cx, cy, SQ, TL);
    // うしろの みどりの 片（花びらの あいだから 先が のぞく）
    multi(ctx, ringOf(cx, cy, 17, () => petalPts(31.5, 9, { pos: 0.6, tip: 1, base: 0.5 }), { rot: 0.5, squash: SQ, tilt: TL }).map((p) => p.pts), '#5a9a40', '#2a5424', 0.4);
    // 花びら 2だん（外 → 内。先が とがる。長さと むきを すこしずつ かえる）
    const ray = (n, len, w, rot, seed) => {
      const q = seeded(seed);
      const lens = Array.from({ length: n }, () => len * (0.93 + q() * 0.12));
      return ringOf(cx, cy, n, (i) => petalPts(lens[i], w, { pos: 0.5, tip: 1, base: 0.42 }), { rot, squash: SQ, tilt: TL, r0: R * 0.78, jit: () => (q() - 0.5) * 0.07 });
    };
    for (const p of ray(19, 17.5, 7.6, 0.12, 5)) shape(ctx, p.pts, '#f0b61a', 'rgba(150,96,0,0.7)', 0.4);
    for (const p of ray(19, 16.5, 7.4, 0.12 + TAU / 38, 9)) {
      shape(ctx, p.pts, lgrad(ctx, cx, cy - 30, cx, cy + 30, ['#fbd838', '#f6c822']), 'rgba(150,96,0,0.7)', 0.4);
    }
    // 花びらの まんなかの すじ
    const rib = [];
    for (let i = 0; i < 19; i++) {
      const a = 0.12 + TAU / 38 + (i / 19) * TAU;
      rib.push(T([[cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95], [cx + Math.cos(a) * R * 1.55, cy + Math.sin(a) * R * 1.55]]));
    }
    lines(ctx, rib, 'rgba(190,130,0,0.4)', 0.4);
    // まんなか（ちゃいろ）: ふちは あかるい オレンジ茶、内へ こい 茶、どまんなかは すこし みどり茶
    const discPts = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      discPts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
    }
    shape(ctx, T(discPts), rgrad(ctx, cx - 1, cy - 1, R, ['#6a5a2a', '#4a2c14', '#3c2210', '#6a3c16', '#8a5220']), '#3a2008', 0.5);
    // うずまきに ならぶ つぶ（外がわは ひらいた 小さな 花で あかるい）
    const dark = [], lite = [], gold = [];
    for (let k = 4; k < 330; k++) {
      const r = R * 0.985 * Math.sqrt(k / 330);
      const a = k * 2.39996;
      const p = T([[cx + Math.cos(a) * r, cy + Math.sin(a) * r]])[0];
      const f = r / R;
      if (f > 0.8) gold.push([p[0], p[1], 0.62]);
      else if (f > 0.34) (k % 3 ? dark : lite).push([p[0], p[1], 0.5]);
      else lite.push([p[0], p[1], 0.42]);
    }
    spots(ctx, dark, 0.5, 'rgba(34,18,8,0.75)');
    spots(ctx, lite, 0.5, 'rgba(150,100,44,0.7)');
    spots(ctx, gold, 0.6, '#d8962c');
  },
};

// ---------- コスモス ----------
// ピンクの 花びら 8まい（先が 3つに ぎざぎざ。たての ほそい すじ）、まんなかは きいろ。くきは ほそく えだわかれ する。
// はは いとの ように ほそく わかれる（鳥の はねの よう）
function cosmosPetal(len, w) {
  const h = w / 2;
  return [[0, -h * 0.2], [len * 0.35, -h * 0.62], [len * 0.72, -h], [len * 0.89, -h * 0.94], [len * 0.955, -h * 0.64, 1], [len * 0.905, -h * 0.36, 1],
    [len, 0, 1], [len * 0.905, h * 0.36, 1], [len * 0.955, h * 0.64, 1], [len * 0.89, h * 0.94], [len * 0.72, h], [len * 0.35, h * 0.62], [0, h * 0.2]];
}
function cosmosFlower(ctx, x, y, r, rot, sq, tilt, seed) {
  const q = seeded(seed);
  const lens = Array.from({ length: 8 }, () => r * (0.94 + q() * 0.1));
  const ring = ringOf(x, y, 8, (i) => cosmosPetal(lens[i], r * 0.66), { rot, squash: sq, tilt, r0: r * 0.08, jit: () => (q() - 0.5) * 0.08 });
  const fill = rgrad(ctx, x, y, r * 1.05, ['#d94a8a', '#ea6ea4', '#f290ba', '#f7b2d0']);
  const veinSegs = [];
  for (const p of ring) {
    shape(ctx, p.pts, fill, 'rgba(176,52,110,0.85)', 0.45);
    for (const v of [-0.26, 0, 0.26]) veinSegs.push(tiltPts(place([[r * 0.22, v * r * 0.18], [r * 0.6, v * r * 0.5], [r * 0.86, v * r * 0.56]], x, y, p.a), x, y, sq, tilt));
  }
  lines(ctx, veinSegs, 'rgba(190,60,120,0.4)', 0.4);
  // まんなか（きいろい 小さな 花の あつまり）
  const core = [];
  for (let i = 0; i < 20; i++) core.push([x + Math.cos((i / 20) * TAU) * r * 0.2, y + Math.sin((i / 20) * TAU) * r * 0.2]);
  shape(ctx, tiltPts(core, x, y, sq, tilt), rgrad(ctx, x, y, r * 0.2, ['#f8d848', '#f2b81e', '#d8920e']), '#a8700a', 0.4);
  const d = [];
  for (let k = 0; k < 16; k++) {
    const a = k * 2.4;
    const rr = r * 0.17 * Math.sqrt((k + 1) / 16);
    d.push(tiltPts([[x + Math.cos(a) * rr, y + Math.sin(a) * rr]], x, y, sq, tilt)[0]);
  }
  spots(ctx, d, 0.5, 'rgba(160,96,10,0.75)');
}
// いとの ような は: まんなかの じくから 左右に ほそい 片が 出て、片も また わかれる
function featherLeaf(x, y, ang, len, seed) {
  const q = seeded(seed);
  const segs = [[[0, 0], [len * 0.5, (q() - 0.5) * 1.2], [len, 0]]];
  for (let k = 1; k <= 4; k++) {
    const t = k / 5 + (q() - 0.5) * 0.04;
    for (const sg of [-1, 1]) {
      const l = len * (0.44 - k * 0.055) * (0.85 + q() * 0.3);
      const a = sg * (0.5 + q() * 0.18);
      const bx = len * t, ex = bx + Math.cos(a) * l, ey = Math.sin(a) * l;
      segs.push([[bx, 0], [ex, ey]]);
      // 片の とちゅうから もう 1本
      const mx = bx + Math.cos(a) * l * 0.5, my = Math.sin(a) * l * 0.5;
      segs.push([[mx, my], [mx + l * 0.5, my + sg * l * 0.06]]);
      if (k < 3) segs.push([[bx + Math.cos(a) * l * 0.25, Math.sin(a) * l * 0.25], [bx + Math.cos(a) * l * 0.25 + l * 0.1, Math.sin(a) * l * 0.25 + sg * l * 0.36]]);
    }
  }
  return segs.map((s) => place(s, x, y, ang));
}
const cosmos = {
  group: 'gardenAster', level: 2, similar: ['sunflower'],
  box: [-47, -62, 49, 60],
  draw(ctx) {
    const G = 56;
    soilShadow(ctx, -18, 18, G + 1, 2.6);
    const stemF = ['#9cc474', '#6a9a4c'];
    const stemE = '#3f6a30';
    // は（いとの よう）: くきの ふしに 2まいずつ むかいあう
    const fs = [
      ...featherLeaf(-1, 44, PI + 0.32, 30, 11), ...featherLeaf(-1, 44, -0.3, 31, 12),
      ...featherLeaf(-2.4, 27, PI + 0.1, 27, 13), ...featherLeaf(-2, 27, 0.32, 22, 14),
      ...featherLeaf(-6, 8, PI + 0.42, 18, 15), ...featherLeaf(13, 4, 0.5, 22, 16), ...featherLeaf(12, 4, -1.0, 15, 17),
      ...featherLeaf(-19, 6, PI - 0.5, 13, 18),
    ];
    lines(ctx, fs, '#356a2c', 1.15);
    lines(ctx, fs, '#72ac50', 0.55);
    // くき（ほそい。とちゅうで えだわかれ）
    stalk(ctx, [[-2.4, 27], [8, 10], [19, -8], [25, -20]], [1.9, 1.7, 1.5, 1.3], stemF, stemE, 0.4, 20);
    stalk(ctx, [[-5, 12], [-16, 7], [-27, 5], [-33, 1]], [1.5, 1.3, 1.2, 1.1], stemF, stemE, 0.4, 16);
    stalk(ctx, [[0, G], [-2, 30], [-6, 8], [-13, -12], [-18, -24]], [2.6, 2.3, 2, 1.7, 1.5], stemF, stemE, 0.45, 26);
    // つぼみ（まるい。みどりの 片に つつまれ、先に ピンクが のぞく）
    disc(ctx, -35.5, -1.5, 4.4, rgrad(ctx, -36.5, -3, 5, ['#f4a2c6', '#e678ac']), '#a83a70', 0.4);
    multi(ctx, [-0.9, -0.3, 0.3, 0.9].map((d) => place([[-1, d * 2.6 - 1.2], [4, d * 4.6 - 1.5], [8.4, d * 3.2, 1], [4, d * 4.6 + 1.5], [-1, d * 2.6 + 1.2]], -32.4, 0.4, PI + 0.55)), '#62a046', '#2f5a26', 0.35);
    // ななめむきの 花（右。うらの みどりの 片が 下に のぞく）
    multi(ctx, [-0.8, -0.27, 0.27, 0.8].map((d) => place([[0, d * 2 - 1], [5, d * 6 - 1.3], [9.5, d * 7.4, 1], [5, d * 6 + 1.3], [0, d * 2 + 1]], 25.4, -21, -1.25)), '#62a046', '#2f5a26', 0.35);
    cosmosFlower(ctx, 27, -29, 19.5, 0.2, 0.56, 0.3, 21);
    // 正面の 花（左）
    cosmosFlower(ctx, -20, -34, 23, -0.15, 1, 0, 22);
  },
};

// ---------- パンジー ----------
// ひくい くさ。花びら 5まい（上の 2まいは むらさき、よこの 2まいと 下の 1まいは きいろ）。よこと 下の 花びらに
// まんなかから ひろがる こい もよう（人の かおの ように 見える）。はは たまご形で ふちが ゆるい ぎざぎざ
function pansyFlower(ctx, x, y, r, rot, sq, tilt, seed) {
  const q = seeded(seed);
  const T = (pts) => tiltPts(pts, x, y, sq, tilt);
  const pet = (a, len, w, o) => T(place(petalPts(len, w, o), x, y, rot + a));
  const edgeP = '#33165e';
  const edgeY = 'rgba(150,100,0,0.85)';
  const purple = rgrad(ctx, x, y, r * 1.05, ['#3a1670', '#56289a', '#6e3eb6', '#8656c8']);
  const yellow = rgrad(ctx, x, y, r * 1.05, ['#f6b818', '#f8cf30', '#fbe05a']);
  // 上の 2まい（うしろ）
  const up1 = pet(-PI / 2 - 0.5, r * 0.98, r * 1.2, { pos: 0.62, base: 0.3 });
  const up2 = pet(-PI / 2 + 0.52, r * 0.96, r * 1.18, { pos: 0.62, base: 0.3 });
  shape(ctx, up1, purple, edgeP, 0.5);
  shape(ctx, up2, purple, edgeP, 0.5);
  const fine = [];
  for (const a0 of [-PI / 2 - 0.5, -PI / 2 + 0.52]) for (const d of [-0.34, -0.12, 0.12, 0.34]) fine.push(T(place([[r * 0.3, 0], [r * 0.82, 0]], x, y, rot + a0 + d)));
  lines(ctx, fine, 'rgba(30,10,70,0.35)', 0.45);
  // よこの 2まい と 下の 1まい（きいろ）。こい もようは 花びらの 中に だけ
  const blotch = (a, len, w, pts, k) => {
    within(ctx, pts, () => {
      shape(ctx, T(place(petalPts(len * k, w * 0.7, { pos: 0.72, base: 0.5 }), x, y, rot + a)), '#3c1448', null);
      const rays = [];
      for (let i = 0; i < 9; i++) {
        const d = (i / 8 - 0.5) * 1.15 * (w / (len * 1.3));
        rays.push(T(place([[len * 0.2, 0], [len * (k + 0.1 + q() * 0.14), 0]], x, y, rot + a + d)));
      }
      lines(ctx, rays, '#3c1448', 0.9);
    });
  };
  const sideL = pet(PI - 0.3, r * 0.95, r * 1.08, { pos: 0.6, base: 0.3 });
  const sideR = pet(0.3, r * 0.95, r * 1.08, { pos: 0.6, base: 0.3 });
  shape(ctx, sideL, yellow, edgeY, 0.5);
  blotch(PI - 0.3, r * 0.95, r * 1.08, sideL, 0.56);
  shape(ctx, sideR, yellow, edgeY, 0.5);
  blotch(0.3, r * 0.95, r * 1.08, sideR, 0.56);
  const low = pet(PI / 2, r * 0.94, r * 1.56, { pos: 0.58, base: 0.26 });
  shape(ctx, low, yellow, edgeY, 0.5);
  blotch(PI / 2, r * 0.94, r * 1.56, low, 0.6);
  // まんなかの 小さな きいろい 目 と 白い ふち
  const [ex, ey] = T([[x, y + r * 0.04]])[0];
  multi(ctx, [T(place([[-r * 0.13, -r * 0.03], [-r * 0.03, -r * 0.1], [0, 0], [-r * 0.03, r * 0.1]], x, y, rot)), T(place([[r * 0.13, -r * 0.03], [r * 0.03, -r * 0.1], [0, 0], [r * 0.03, r * 0.1]], x, y, rot))], 'rgba(255,255,255,0.9)');
  disc(ctx, ex, ey, r * 0.085, '#f29a12', '#8a4a06', 0.35);
}
const pansy = {
  group: 'violet', level: 2, similar: ['speedwell', 'nemophila'],
  box: [-45, -36, 45, 50],
  draw(ctx) {
    const G = 37;
    soilShadow(ctx, -34, 34, G + 1.5, 3);
    const lo = { pos: 0.5, teeth: 6, depth: 0.07, tip: 0, veins: 4, fill: ['#6cae4c', '#4f9440', '#3b7a34'], edge: '#285226', vein: 'rgba(214,236,180,0.5)' };
    const far = { ...lo, fill: ['#4f9440', '#44863a', '#356e30'] };
    // むこうの は
    leaf(ctx, -5, G - 6, PI + 0.5, 30, 15, far);
    leaf(ctx, 5, G - 6, -0.55, 31, 15, { ...far, flip: -1 });
    leaf(ctx, 0, G - 8, -PI / 2 + 0.12, 22, 13, far);
    // くき（みじかい。花の うしろへ つながる）
    const sF = ['#a4cc7c', '#6f9e50'];
    stalk(ctx, [[-2, G], [-7, 22], [-15, 6], [-19, -6]], [2.6, 2.3, 2, 1.8], sF, '#3f6a30', 0.45, 16);
    stalk(ctx, [[2, G], [9, 24], [18, 10], [22, 0]], [2.6, 2.3, 2, 1.8], sF, '#3f6a30', 0.45, 16);
    // 手前の は
    leaf(ctx, -4, G - 2, PI + 0.14, 38, 17, lo);
    leaf(ctx, 4, G - 2, -0.12, 38, 17, { ...lo, flip: -1 });
    leaf(ctx, -3, G - 1, PI - 0.5, 20, 12, lo);
    leaf(ctx, 3, G, 0.55, 19, 12, lo);
    leaf(ctx, 0, G, PI / 2 - 0.9, 8, 7, lo);
    // 花 2つ（右は すこし ななめ）
    pansyFlower(ctx, 23, -7, 18.5, 0.14, 0.9, 0.5, 31);
    pansyFlower(ctx, -19, -13, 21.5, -0.08, 1, 0, 32);
  },
};

// ---------- スイセン（ニホンズイセン） ----------
// 1本の くきの 先に 花が いくつか よこむきに さく。白い 花びら 6まい（先が とがる）と、まんなかの きいろい カップ。
// 花の つけねに うすい かわの ような つつみ。はは ほそながく ひらたい おび形で、先は まるい。青みの ある みどり
function narcissusFlower(ctx, from, x, y, r, rot, sq, tilt, seed) {
  // 花の うしろの つつ（うすい みどり）と え
  const mx = (from[0] + x) / 2 + (y - from[1]) * 0.12;
  const my = (from[1] + y) / 2 - (x - from[0]) * 0.12;
  stroke(ctx, [from, [mx, my], [x, y]], '#55803e', 2.6);
  stroke(ctx, [from, [mx, my], [x, y]], '#b4d090', 1.6);
  const q = seeded(seed);
  const white = rgrad(ctx, x, y, r * 1.05, ['#f2efd8', '#fbfaf0', '#ffffff']);
  const edge = 'rgba(128,128,96,0.9)';
  // 外の 3まい → 内の 3まい（60ど ずらす）
  for (const [off, k] of [[0, 1], [TAU / 6, 0.96]]) {
    const ring = ringOf(x, y, 3, () => petalPts(r * k * (0.96 + q() * 0.08), r * 0.8, { pos: 0.5, tip: 1, base: 0.4 }), { rot: rot + off, squash: sq, tilt });
    const mids = [];
    for (const p of ring) {
      shape(ctx, p.pts, white, edge, 0.5);
      mids.push(tiltPts(place([[r * 0.3, 0], [r * 0.86, 0]], x, y, p.a), x, y, sq, tilt));
    }
    lines(ctx, mids, 'rgba(150,150,110,0.5)', 0.4);
  }
  // きいろい カップ（副花冠）: 外の ふち → 内がわ（こい）→ おく
  const el = (rr) => {
    const out = [];
    for (let i = 0; i < 18; i++) out.push([x + Math.cos((i / 18) * TAU) * rr, y + Math.sin((i / 18) * TAU) * rr]);
    return tiltPts(out, x, y, sq, tilt);
  };
  shape(ctx, el(r * 0.36), rgrad(ctx, x, y, r * 0.36, ['#e09a0c', '#f2b81a', '#f8cc30']), '#a06e06', 0.5);
  shape(ctx, el(r * 0.22), '#d48a08', 'rgba(140,90,0,0.6)', 0.3);
  spots(ctx, el(r * 0.09).filter((_, i) => i % 6 === 0), r * 0.045, '#f8e27a');
}
const narcissus = {
  group: 'gardenAmaryllis', level: 2, similar: ['tulip', 'spiderLily', 'japaneseIris'],
  box: [-46, -60, 46, 56],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -22, 22, G + 1, 2.8);
    const lf = ['#a4cab6', '#7eac98', '#5f9280'];
    const lfFar = ['#82ae9a', '#628e7e'];
    const le = '#356a5a';
    // むこうの は
    blade(ctx, [[-2, G], [-6, 24], [-11, -6], [-15, -30]], [5.8, 6.6, 6.6, 6.2, 5.4], lfFar, le);
    blade(ctx, [[3, G], [8, 26], [15, 0], [22, -20]], [5.8, 6.6, 6.6, 6.2, 5.4], lfFar, le);
    // 花の くき
    stalk(ctx, [[0, G], [1.4, 24], [2, -4], [1, -25]], [4.4, 4, 3.6, 3.2], ['#a8cc84', '#6f9e58'], '#3f6a3a', 0.5, 24);
    // 手前の は
    blade(ctx, [[-3, G], [-11, 32], [-24, 12], [-36, 2], [-43, 4]], [5.8, 6.8, 7, 6.4, 5.8, 5.2], lf, le);
    blade(ctx, [[2.6, G], [10, 34], [22, 20], [35, 13], [42, 17]], [5.8, 6.8, 7, 6.4, 5.8, 5.2], lf, le);
    blade(ctx, [[0, G], [-3, 38], [-5, 22], [-4, 10]], [5.6, 6.2, 6.2, 5.8, 5.2], lf, le);
    // 花（うしろの ものから）。どれも くきの 先から みじかい えで 出て、よこを むく
    const top = [1, -26];
    narcissusFlower(ctx, top, 21, -7, 15, 0.4, 0.66, 0.5, 41);
    narcissusFlower(ctx, top, 27, -37, 16, 0.1, 0.82, PI / 2 - 0.15, 42);
    narcissusFlower(ctx, top, -26, -29, 16.5, 0.5, 0.86, PI / 2 + 0.1, 43);
    // つけねの うすい かわ（つぼみを つつんで いた もの）
    shape(ctx, [[-1.8, -22], [-3.6, -29], [-7, -37], [-3.4, -31], [0, -27], [3.6, -23]], 'rgba(216,198,150,0.92)', '#9a8450', 0.4);
    narcissusFlower(ctx, top, 0, -42, 16, 0.26, 0.97, 0, 44);
  },
};

// ---------- アジサイ ----------
// えだの 先に、4まいの 花びら（ほんとうは がく）を もつ 小さな 花が あつまって まるい たまに なる。色は 青〜青むらさき。
// はは 大きく、2まいずつ むかいあって つき、ふちが ぎざぎざ。つやが ある
const hydrangea = {
  group: 'hydrangea', level: 1, similar: ['camellia'],
  box: [-50, -56, 52, 58],
  draw(ctx) {
    const rnd = seeded(63);
    const lo = { pos: 0.42, teeth: 13, depth: 0.08, veins: 6, fill: ['#66aa4a', '#468a3a', '#2f6e2e'], edge: '#1f4e22', vein: 'rgba(206,232,176,0.55)', veinW: 0.7 };
    // 下の はの 対
    leaf(ctx, 1, 36, PI - 0.5, 31, 20, { ...lo, fill: ['#52963e', '#3e7e34', '#2c642a'] });
    leaf(ctx, 5, 36, 0.5, 32, 21, { ...lo, fill: ['#52963e', '#3e7e34', '#2c642a'], flip: -1 });
    // えだ
    stalk(ctx, [[4, 57], [3.4, 36], [2, 14], [1, 2]], [5, 4.6, 4.2, 4], ['#a2bc74', '#72904e'], '#46623a', 0.5, 20);
    // 上の はの 対（花の すぐ 下。大きい）
    const L1 = leaf(ctx, -1, 15, PI - 0.2, 46, 28, lo);
    const L2 = leaf(ctx, 5, 15, 0.18, 45, 28, { ...lo, flip: -1 });
    // はの つや（上がわの 面に うすい ひかり）
    stroke(ctx, [L1.at(0.25, -0.5), L1.at(0.5, -0.56), L1.at(0.75, -0.46)], 'rgba(255,255,255,0.22)', 2.4);
    stroke(ctx, [L2.at(0.25, 0.5), L2.at(0.5, 0.56), L2.at(0.75, 0.46)], 'rgba(255,255,255,0.22)', 2.4);
    // 花の たま: 下地（こい 青）→ 小さな 花を 上から 下へ かさねる
    const cx = 0, cy = -21, rx = 39, ry = 30;
    const dome = [];
    for (let i = 0; i < 30; i++) dome.push([cx + Math.cos((i / 30) * TAU) * (rx - 3), cy + Math.sin((i / 30) * TAU) * (ry - 3)]);
    shape(ctx, dome, '#4860b8', null);
    const tones = [['#8fa8f0', '#6f8ae2'], ['#7d96ea', '#5f7ad8'], ['#8a88ea', '#6c68d6'], ['#9cb8f4', '#7a9ae8'], ['#7486e2', '#5868cc']];
    const fl = [];
    const step = 9.6;
    let row = 0;
    for (let y = cy - ry + 3; y <= cy + ry - 2; y += step * 0.84, row++) {
      for (let x = cx - rx + (row % 2 ? step / 2 : 0); x <= cx + rx; x += step) {
        const px = x + (rnd() - 0.5) * 3.4;
        const py = y + (rnd() - 0.5) * 3;
        if (((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 > 0.92) continue;
        fl.push([px, py, 6.2 + rnd() * 1.4, rnd() * TAU, Math.floor(rnd() * tones.length)]);
      }
    }
    fl.sort((a, b) => a[1] - b[1]);
    const centers = [];
    for (const [x, y, r, rot, tone] of fl) {
      const [c0, c1] = tones[tone];
      // 右下の 花は すこし こい（たまの まるみ）
      const shade = (x - cx) / rx + (y - cy) / ry > 0.55;
      const sep = [];
      for (let i = 0; i < 4; i++) sep.push(place(petalPts(r * (0.94 + ((i * 5 + tone) % 3) * 0.05), r * 1.08, { pos: 0.56, base: 0.3 }), x, y, rot + (i / 4) * TAU));
      multi(ctx, sep, shade ? c1 : lgrad(ctx, x - r, y - r, x + r, y + r, [c0, c1]), 'rgba(44,56,150,0.7)', 0.4);
      centers.push([x, y, 1]);
    }
    spots(ctx, centers, 1, '#eef2fc');
    spots(ctx, centers.map(([x, y]) => [x, y, 0.42]), 0.42, '#4a5cb8');
  },
};

// ---------- ホウセンカ ----------
// まっすぐな ふとい くき（水っぽく、赤みが さす）。ほそながい ぎざぎざの はが ぐるりと つき、その つけねに 赤い 花が
// 下むきに さく。花の うしろに ほそく まがった しっぽ（距）。実は 毛の ある ふくらんだ つむ形で、じゅくすと はじける
function balsamFlower(ctx, x, y, sg, seed, k = 1.15) {
  // (x, y) = くきの つけね、sg = 1 で 右むき。みじかい えの 先に 花が さがる
  const q = seeded(seed);
  const P = (pts) => pts.map(([px, py, c]) => (c ? [x + sg * px * k, y + py * k, 1] : [x + sg * px * k, y + py * k]));
  stroke(ctx, P([[0, 0], [4, 2.4], [7.4, 4.6]]), '#8a5a4a', 1);
  // しっぽ（距）: 花の うしろ（くきがわ）から 下へ のびて、先が くるりと まがる
  const spur = P([[8.6, 7], [5.6, 9.6], [3.6, 13.4], [3.8, 17.4], [6.2, 19.4], [8.2, 18]]);
  stroke(ctx, spur, '#96203a', 2.2);
  stroke(ctx, spur, '#ee7a90', 1.1);
  // がくの ふくろ（しっぽへ つづく）
  shape(ctx, P([[7, 4], [11.6, 3.8], [13, 8], [10.4, 10.8], [7.6, 9.4]]), '#de4860', '#8e1a30', 0.4);
  const red = rgrad(ctx, x + sg * 13 * k, y + 8 * k, 13 * k, ['#f9a2ae', '#ee4c64', '#d42444']);
  const e = '#8e1a30';
  // 上の 花びら（ずきん）
  shape(ctx, P([[9.4, 4.6], [10.6, 0.2], [14.8, -1.4], [18.4, 1.2], [17.4, 5.2], [13, 6.4]]), red, e, 0.45);
  // よこの 大きな 花びら（先が 2つに わかれる）: うしろ → 手前
  const pB = P([[11.4, 5.6], [17.6, 4], [22.6 + q(), 5.4], [24.4, 9], [22.2, 10.4, 1], [23.2, 13.2], [19.6, 15], [16, 12.4], [13, 10.6]]);
  shape(ctx, pB, red, e, 0.45);
  const pF = P([[10.6, 7.6], [15, 8.4], [19, 11.6], [20.4, 15.6], [18, 17.2, 1], [17.4, 20.4 + q()], [13, 20.6], [10.4, 16.4], [9.6, 11]]);
  shape(ctx, pF, red, e, 0.45);
  // 花びらの すじ と のどの 白っぽい ところ
  lines(ctx, [P([[12, 9.6], [15.4, 13], [16.4, 18]]), P([[13, 8], [18, 8.4], [22, 9.4]]), P([[12.4, 9], [13.4, 14], [12.8, 18.6]])], 'rgba(150,20,50,0.4)', 0.4);
  shape(ctx, P([[10.8, 6.6], [13.6, 7], [13.4, 9.8], [10.8, 9.6]]), 'rgba(255,240,236,0.9)', null);
}
function balsamPod(ctx, x, y, sg, len, seed) {
  // 毛の ある つむ形の 実。まんなかが ふくらみ、先が とがる。みじかい えで さがる
  const q = seeded(seed);
  const k = len / 15;
  const P = (pts) => pts.map(([px, py, c]) => (c ? [x + sg * px * k, y + py * k, 1] : [x + sg * px * k, y + py * k]));
  stroke(ctx, P([[0, 0], [2.6, 1.6], [4.6, 4]]), '#6a8a48', 1);
  const pod = P([[4.2, 3.6], [8.2, 5.4], [10.6, 10.4], [9.8, 15.6], [7.4, 19.6, 1], [4.6, 15.6], [3, 10], [3.2, 5.4]]);
  shape(ctx, pod, lgrad(ctx, x + sg * 3 * k, y, x + sg * 11 * k, y, sg > 0 ? ['#c4e294', '#86b25e'] : ['#86b25e', '#c4e294']), '#4a7038', 0.5);
  within(ctx, pod, () => lines(ctx, [P([[5.4, 4.6], [7.2, 10.6], [7.2, 19]]), P([[4.2, 5.6], [4.8, 11], [6.2, 16.6]])], 'rgba(60,100,44,0.45)', 0.45));
  const hairs = [];
  for (let i = 0; i < 9; i++) {
    const t = 0.08 + (i / 9) * 0.8 + q() * 0.04;
    const bulge = Math.sin(t * PI);
    const py = 4 + t * 15;
    hairs.push(P([[9 + bulge * 1.7 - t * 1.2, py], [10.4 + bulge * 1.7 - t * 1.2, py - 0.8]]));
    hairs.push(P([[3.4 - bulge * 0.4 + t * 1.6, py], [2 - bulge * 0.4 + t * 1.6, py - 0.8]]));
  }
  lines(ctx, hairs, 'rgba(80,112,62,0.85)', 0.32);
}
const balsam = {
  group: 'balsam', level: 3, similar: ['morningGlory'],
  box: [-44, -66, 44, 60],
  draw(ctx) {
    const G = 56;
    soilShadow(ctx, -20, 20, G + 1, 2.8);
    const lo = { pos: 0.45, teeth: 10, depth: 0.14, veins: 5, fill: ['#74b452', '#559a42', '#3f8036'], edge: '#285426', vein: 'rgba(214,236,180,0.5)' };
    const far = { ...lo, fill: ['#559a42', '#4a8c3c', '#3a7632'] };
    // ふし: [y, むき, はの 長さ, はの かたむき]
    const nodes = [[44, -1, 30, 0.12], [37, 1, 33, 0.08], [28, -1, 36, -0.12], [19, 1, 38, -0.2], [9, -1, 38, -0.26], [-1, 1, 37, -0.32], [-11, -1, 35, -0.38], [-21, 1, 33, -0.44], [-31, -1, 30, -0.52], [-40, 1, 27, -0.6]];
    const xAt = (y) => 0.6 * Math.sin((y - G) / 30);
    const lf = (y, sg, len, tiltA, o) => leaf(ctx, xAt(y) + sg * 2, y, sg > 0 ? tiltA : PI - tiltA, len, len * 0.25, { ...o, flip: sg > 0 ? 1 : -1, bend: 0.06 });
    // むこうへ 出る は（くきの うしろ。みじかく 見える）
    for (const [y, sg, len] of nodes.filter((_, i) => i % 3 === 1)) lf(y + 4, -sg, len * 0.6, -0.5, far);
    // くき
    const S = stalk(ctx, [[0, G], [xAt(30), 30], [xAt(0), 0], [xAt(-30), -30], [0, -50]], [7.4, 6.8, 6, 5, 3.6], ['#cfe4a6', '#9cc272'], '#56803e', 0.5, 36);
    within(ctx, S.outline, () => {
      // 赤みの すじ と ふしの いろ
      stroke(ctx, S.c.map(([x, y]) => [x + 1.4, y]), 'rgba(214,90,100,0.35)', 1.6);
      lines(ctx, nodes.map(([y]) => [[-5, y + 1], [5, y + 1]]), 'rgba(196,70,86,0.5)', 1.1);
    });
    // は（下から 上へ。上の はが 下の 花に かぶらない ように 花は あとで）
    for (const [y, sg, len, a] of nodes) lf(y, sg, len, a, lo);
    // てっぺんの わかい は
    leaf(ctx, 0, -50, -PI / 2 - 0.45, 20, 6, { ...lo, flip: -1 });
    leaf(ctx, 0, -50, -PI / 2 + 0.5, 19, 6, lo);
    leaf(ctx, 0, -51, -PI / 2 + 0.04, 14, 5, lo);
    // 実（下の ほうの ふし）と 花（まんなか〜上の ふし）
    balsamPod(ctx, xAt(28) - 2.4, 29.5, -1, 18.5, 6);
    balsamPod(ctx, xAt(19) + 2.4, 20.5, 1, 17.5, 5);
    balsamFlower(ctx, xAt(9) - 2.4, 10.5, -1, 8);
    balsamFlower(ctx, xAt(-1) + 2.2, 0.5, 1, 9);
    balsamFlower(ctx, xAt(-11) - 2.2, -9.5, -1, 10);
    balsamFlower(ctx, xAt(-21) + 2, -19.5, 1, 11);
  },
};

export const SPECIES = {
  tulip,
  morningGlory,
  sunflower,
  cosmos,
  pansy,
  narcissus,
  hydrangea,
  balsam,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  tulip: [[0, -42], [1, 6], [-22, 8]],
  morningGlory: [[26, -52], [-25, -19], [28, -4], [2, 16]],
  sunflower: [[-4, -36], [-26, -50], [4, 26], [28, 8]],
  cosmos: [[-35, -41], [-20, -34], [-24, 38]],
  pansy: [[-33, -26], [-19, -6], [0, 34]],
  narcissus: [[-33, -37], [0, -42], [-30, 7]],
  hydrangea: [[-20, -36], [12, -14], [-30, 20]],
  balsam: [[21, 14], [7, 20], [-11, 43], [-27, -22]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
