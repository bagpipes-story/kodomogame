// catalog/plant2.js — しょくぶつの ずかん画: のはらの くさばな（v0.27.0）。部品は plant.js。
// 見本: セイヨウタンポポ（ねもとから 花までの 1かぶ。花は 横すこし 上から 見て、花の 下の そりかえる ところを 見せる）

import { PI, shape, stroke, disc, rgrad, lgrad, seeded, ell } from '../draw.js';
import { TAU, place, tiltPts, stalk, petals, soilShadow } from './plant.js';

// たくさんの みじかい 線を 1つの パスで 描く（わたげの 毛を 1本ずつ stroke すると おそい）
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

// ---------- セイヨウタンポポ ----------
// は: ふかい きれこみ。でっぱりは さんかくで、先が つけねの ほう（うしろ）を むく。先の でっぱりが いちばん 大きい
function dandelionLeaf(len, w, seed) {
  const r = seeded(seed);
  const side = (sg) => {
    const out = [];
    const lobes = 5;
    for (let k = 0; k < lobes; k++) {
      const t0 = 0.12 + (k / lobes) * 0.62 + (r() - 0.5) * 0.03;
      const h = (w / 2) * (0.5 + 0.5 * (k / (lobes - 1))) * (0.82 + r() * 0.3);
      out.push([len * t0, sg * w * 0.06, 1]);
      out.push([len * (t0 - 0.015), sg * h, 1]);
      out.push([len * (t0 + 0.105), sg * w * 0.13]);
    }
    out.push([len * 0.76, sg * w * 0.09, 1]);
    out.push([len * 0.79, sg * w * 0.5, 1]);
    out.push([len * 0.93, sg * w * 0.2]);
    return out;
  };
  return [[0, 0, 1], ...side(-1), [len, 0, 1], ...side(1).reverse()];
}

const dandelion = {
  group: 'fieldAster', level: 1, similar: ['sunflower', 'cosmos'],
  box: [-60, -64, 60, 62],
  draw(ctx) {
    const G = 40; // ねもと（じめん）
    soilShadow(ctx, -48, 48, G + 4, 4);
    const rnd = seeded(27);
    // ロゼット（じめんに ひろがる は）: ななめ上から 見て だ円に ならべる。むこうの はから 先に
    const leaves = [];
    const N = 10;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU + 0.28 + (rnd() - 0.5) * 0.3;
      leaves.push({ a, len: 46 + rnd() * 9, w: 18 + rnd() * 4, seed: 300 + i });
    }
    leaves.sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    const drawLeaf = (L) => {
      const pts = tiltPts(place(dandelionLeaf(L.len, L.w, L.seed), 0, G, L.a), 0, G, 0.42);
      const far = Math.sin(L.a) < 0;
      shape(ctx, pts, far ? '#4f8a3a' : lgrad(ctx, 0, G - 14, 0, G + 16, ['#74b04c', '#5a9a40']), '#2f5a26', 0.5);
      const mid = tiltPts(place([[2, 0], [L.len * 0.5, 0], [L.len * 0.96, 0]], 0, G, L.a), 0, G, 0.42);
      stroke(ctx, mid, 'rgba(226,240,196,0.7)', 0.8);
    };
    for (const L of leaves) if (Math.sin(L.a) < 0.15) drawLeaf(L);

    // くき（中は からっぽの やわらかい くき。うすい みどり〜すこし 赤み）
    const stemFill = ['#c2cf94', '#9cb06a'];
    const S1 = stalk(ctx, [[-3, G], [-8, 22], [-15, 2], [-17, -8]], [3.6, 3.2, 3, 2.9], stemFill, '#6d7f45', 0.45);
    const S2 = stalk(ctx, [[4, G], [10, 18], [21, -8], [26, -22]], [3.6, 3.2, 3, 2.8], stemFill, '#6d7f45', 0.45);
    for (const L of leaves) if (Math.sin(L.a) >= 0.15) drawLeaf(L);

    // ---- 花（横 すこし 上から）: みどりの ところ（総苞）の 外がわの 片が 下へ そりかえる ＝ セイヨウタンポポの しるし
    const fx = -17, fy = -24, K = 1.42;
    // そりかえる 片（下むきに まがる ほそい は）
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4; // -1〜1
      const bx = fx + u * 5.6 * K;
      const by = fy + (8.6 - Math.abs(u) * 1.2) * K;
      const tip = [bx + (u * 4.2 + (rnd() - 0.5)) * K, by + (6.2 - Math.abs(u) * 1.6 + rnd()) * K];
      shape(ctx, [[bx - 0.9 * K, by, 1], [bx + (u * 2.6 - 1) * K, by + 3.2 * K], tip, [bx + (u * 2.6 + 1.1) * K, by + 2.6 * K], [bx + 0.9 * K, by, 1]], '#5a9440', '#2f5a26', 0.4);
    }
    // 総苞（花を ささえる みどりの つぼ）
    shape(ctx, [[-6.4, 1], [-6.2, 6], [-3.4, 10.2], [0, 11], [3.4, 10.2], [6.2, 6], [6.4, 1]].map(([x, y]) => [fx + x * K, fy + y * K]),
      lgrad(ctx, fx - 6 * K, 0, fx + 6 * K, 0, ['#7ab552', '#4f8a3a']), '#2f5a26', 0.5);
    for (const u of [-0.6, -0.2, 0.2, 0.6]) stroke(ctx, [[fx + u * 6 * K, fy + 2 * K], [fx + u * 4.6 * K, fy + 9.6 * K]], 'rgba(40,80,34,0.45)', 0.4);
    // 花びら（したの 形の 小さな 花が たくさん）: 外 → 内の 4だん。内の だんほど すこし 上へ（まんなかが もりあがる）
    const ring = (n, len, w, rot, col, seedK, up) => petals(ctx, fx, fy - up, n, (i) => len * (0.9 + ((i * 7919 + seedK) % 13) / 60), w, {
      rot, squash: 0.46, tilt: -0.06, r0: 1.4, fill: col, edge: 'rgba(168,118,0,0.6)', edgeW: 0.35, opts: { pos: 0.78, base: 0.3 },
    });
    ring(32, 22, 4.6, 0.05, '#f8d524', 3, 0);
    ring(26, 17, 4.2, 0.2, '#f6cb14', 5, 1.2);
    ring(18, 11.5, 3.6, 0.1, '#f2bb0c', 7, 2.2);
    ring(11, 6.2, 2.8, 0.3, '#eaa608', 9, 3);

    // ---- わたげ（まるい たま）
    const wx = 27, wy = -41, R = 21;
    disc(ctx, wx, wy, R, rgrad(ctx, wx - 4, wy - 5, R * 1.2, ['rgba(255,255,255,0.96)', 'rgba(232,236,238,0.9)', 'rgba(206,212,216,0.85)']), 'rgba(150,156,160,0.55)', 0.4);
    const hairs = [];
    const caps = [];
    const seeds = [];
    const q = seeded(91);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU + q() * 0.1;
      const rr = R * (0.55 + q() * 0.36);
      const c = Math.cos(a), s = Math.sin(a);
      hairs.push([[wx + c * 4, wy + s * 4], [wx + c * rr, wy + s * rr]]);
      seeds.push([[wx + c * 2.8, wy + s * 2.8], [wx + c * 5.8, wy + s * 5.8]]);
      for (const d of [-0.5, -0.17, 0.17, 0.5]) caps.push([[wx + c * rr, wy + s * rr], [wx + Math.cos(a + d) * (rr + 3.6), wy + Math.sin(a + d) * (rr + 3.6)]]);
    }
    lines(ctx, hairs, 'rgba(150,150,146,0.55)', 0.28);
    lines(ctx, caps, 'rgba(160,164,166,0.6)', 0.24);
    lines(ctx, seeds, 'rgba(122,92,56,0.85)', 0.7);
    disc(ctx, wx, wy, 3, '#c9c9a2', 'rgba(110,104,70,0.6)', 0.3);
    void S1; void S2; void ell; void PI;
  },
};

export const SPECIES = {
  dandelion,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  dandelion: [[-17, -25], [-17, -6], [-38, 40], [27, -41]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
