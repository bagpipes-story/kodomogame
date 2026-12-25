// catalog/plant2.js — しょくぶつの ずかん画: のはらの くさばな（v0.27.0）。部品は plant.js。
// 見本: セイヨウタンポポ（ねもとから 花までの 1かぶ。花は 横すこし 上から 見て、花の 下の そりかえる ところを 見せる）

import { PI, shape, stroke, disc, oval, within, rgrad, lgrad, seeded, ell, resample } from '../draw.js';
import { TAU, place, tiltPts, stalk, petals, petalPts, leaf, soilShadow } from './plant.js';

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

// ---------- 共通の 小さな 道具 ----------
const along = (p, a, l) => [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l];

// ほそながい は（イネの なかま）。つけねから ang の むきへ のび、先ほど おもさで たれる（droop）
function blade(ctx, x, y, ang, len, w, droop, { fill = ['#86b35a', '#5e9440'], edge = '#35602a', mid = 'rgba(232,244,206,0.75)', midW = 0.5, n = 20 } = {}) {
  const pts = [];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    pts.push([x + Math.cos(ang) * len * t, y + Math.sin(ang) * len * t + droop * len * t * t]);
  }
  const S = stalk(ctx, pts, [w * 0.6, w, w * 0.92, w * 0.62, 0.4], fill, edge, 0.4, n);
  if (mid) stroke(ctx, S.c.slice(0, n - 1), mid, midW);
  return S;
}

// ---------- シロツメクサ（クローバー） ----------
// じめんを はう くきの ふしから、ながい えの 先に 3まいの は・しろい たまの 花が 立つ
function cloverLeaflet(len, w) {
  const h = w / 2;
  return [[0, 0, 1], [len * 0.22, -h * 0.5], [len * 0.55, -h * 0.98], [len * 0.86, -h * 0.82], [len * 0.99, -h * 0.3], [len * 0.97, 0],
    [len * 0.99, h * 0.3], [len * 0.86, h * 0.82], [len * 0.55, h * 0.98], [len * 0.22, h * 0.5]];
}
function cloverLeaf(ctx, x, y, rot, size, squash, seed) {
  const q = seeded(seed);
  const parts = [];
  for (let k = -1; k <= 1; k++) parts.push(rot + k * (TAU / 3) * (0.94 + q() * 0.08) + (q() - 0.5) * 0.08);
  parts.sort((a, b) => Math.sin(a) - Math.sin(b));
  for (const a of parts) {
    const len = size * (0.94 + q() * 0.12);
    const w = size * (0.9 + q() * 0.1);
    const T = (pts) => tiltPts(place(pts, x, y, a), x, y, squash);
    const out = T(cloverLeaflet(len, w));
    shape(ctx, out, rgrad(ctx, x, y, size * 1.1, ['#86bd5a', '#62a444', '#4f8f3a']), '#2f5a26', 0.5);
    within(ctx, out, () => {
      // しろい V の もよう
      stroke(ctx, T([[len * 0.26, -w * 0.4], [len * 0.46, -w * 0.17], [len * 0.58, 0], [len * 0.46, w * 0.17], [len * 0.26, w * 0.4]]), 'rgba(206,232,186,0.85)', size * 0.11); // うすい みどりの ふとい おび（白い ほそい 線だと 矢じるしの 記号に 見えた）
      stroke(ctx, T([[0, 0], [len * 0.95, 0]]), 'rgba(40,90,30,0.4)', 0.4);
    });
  }
}
// 花の たま: 小さな しろい 花が 中心から 外へ むいて あつまる。下の 花は かれて ちゃいろく たれる
function cloverHead(ctx, x, y, R, seed) {
  const q = seeded(seed);
  disc(ctx, x, y, R * 0.62, '#e6ecd6');
  const ringOf = (n, r, len, w) => {
    const list = [];
    for (let i = 0; i < n; i++) list.push((i / n) * TAU + q() * 0.22);
    list.sort((a, b) => Math.sin(a) - Math.sin(b));
    for (const a0 of list) {
      const low = Math.sin(a0) > 0.5 && r > R * 0.4;
      const a = low ? a0 + (PI / 2 - (a0 % TAU)) * 0.3 : a0;
      const l = len * (0.9 + q() * 0.2);
      const pts = place(petalPts(l, w, { pos: 0.55, base: 0.4 }), x + Math.cos(a0) * r, y + Math.sin(a0) * r, a);
      shape(ctx, pts, low ? '#dcbba0' : '#fcfcf4', low ? 'rgba(140,100,80,0.8)' : 'rgba(128,142,110,0.8)', 0.32);
    }
  };
  ringOf(22, R * 0.5, R * 0.56, R * 0.27);
  ringOf(15, R * 0.27, R * 0.5, R * 0.27);
  ringOf(8, R * 0.06, R * 0.38, R * 0.26);
}

const whiteClover = {
  group: 'fieldLegume', level: 1, similar: ['strawberry'],
  box: [-67, -49, 70, 42],
  draw(ctx) {
    const G = 30;
    soilShadow(ctx, -62, 62, G + 4, 3.2);
    const rnd = seeded(52);
    // ふしから 出る ね
    const roots = [];
    for (const nx of [-42, -12, 20, 46]) {
      for (let k = 0; k < 4; k++) {
        const dx = (rnd() - 0.5) * 6;
        roots.push([[nx + dx * 0.3, G + 1], [nx + dx, G + 5 + rnd() * 5]]);
      }
    }
    lines(ctx, roots, 'rgba(150,118,80,0.85)', 0.45);
    const stemFill = ['#b4cf88', '#8cae60'];
    const pet = (pts) => stalk(ctx, pts, [1.5, 1.2, 1.1], stemFill, '#55783a', 0.4, 16);
    // は: [えの つけね, とちゅう, はの まんなか, むき, 大きさ, つぶれ]
    const leaves = [
      [[-42, G - 1], [-51, 10], [-50, -12], -1.75, 15, 0.82],
      [[-40, G - 1], [-33, 18], [-30, 5], -1.2, 12, 0.8],
      [[-12, G - 1], [-2, 12], [4, -7], -1.35, 15.5, 0.84],
      [[46, G - 1], [53, 12], [53, -9], -1.3, 15, 0.82],
      [[44, G - 1], [38, 20], [37, 9], -1.9, 11.5, 0.8],
    ];
    for (const [a, b, c] of leaves) pet([a, b, c]);
    pet([[-12, G - 1], [-19, 2], [-18, -24]]);
    pet([[20, G - 1], [27, 6], [28, -15]]);
    // じめんを はう くき
    stalk(ctx, [[-62, G + 1], [-42, G - 0.5], [-12, G + 1], [20, G - 0.5], [46, G + 0.5], [62, G - 2]], [1.8, 2.5, 2.5, 2.5, 2.3, 1.4], ['#bcd492', '#90b064'], '#55783a', 0.45, 40);
    leaves.forEach(([, , c, rot, size, sq], i) => cloverLeaf(ctx, c[0], c[1], rot, size, sq, 520 + i));
    cloverHead(ctx, -18, -34, 12, 5);
    cloverHead(ctx, 28, -24, 11, 6);
  },
};

// ---------- ツクシ（スギナ） ----------
// ツクシ: うすい ちゃいろの くき・ふしの はかま（先が こげちゃの 歯）・ふでの ような あたま（六角の もよう）
function tsukushi(ctx, x0, y0, H, ang, { w = 5, hl = 19, hw = 9.6, young = false } = {}) {
  const P = (pts) => place(pts, x0, y0, ang);
  const top = H - hl * 0.85;
  const [l, r] = P([[-w / 2, -top / 2], [w / 2, -top / 2]]);
  shape(ctx, P([[-w / 2, 0, 1], [-w * 0.46, -top, 1], [w * 0.46, -top, 1], [w / 2, 0, 1]]), lgrad(ctx, l[0], l[1], r[0], r[1], ['#f2e0bc', '#e2c79a', '#cfae80']), '#8a6a48', 0.45);
  for (const f of young ? [0.34, 0.64, 0.88] : [0.2, 0.47, 0.74]) {
    const y = -top * f;
    const b = w / 2 + 0.3;
    const t = w / 2 + 2;
    const hh = 4.6;
    const th = 3.6;
    shape(ctx, P([[-b, y, 1], [-t, y - hh, 1], [t, y - hh, 1], [b, y, 1]]), '#d6b684', '#8a6a48', 0.4);
    const teeth = [[-t, y - hh, 1]];
    for (let k = 0; k < 4; k++) {
      const xa = -t + ((k + 0.5) / 4) * 2 * t;
      const xb = -t + ((k + 1) / 4) * 2 * t;
      teeth.push([xa + (xa / t) * 0.7, y - hh - th, 1]);
      teeth.push([xb, y - hh + (k < 3 ? 0.7 : 0), 1]);
    }
    shape(ctx, P(teeth), '#5e4028', '#3e2818', 0.3);
  }
  const cy = -(H - hl / 2);
  const hy = hl / 2;
  const hx = hw / 2;
  const head = P([[0, cy - hy], [hx * 0.62, cy - hy * 0.72], [hx, cy - hy * 0.1], [hx * 0.9, cy + hy * 0.6], [hx * 0.4, cy + hy * 0.97], [0, cy + hy],
    [-hx * 0.4, cy + hy * 0.97], [-hx * 0.9, cy + hy * 0.6], [-hx, cy - hy * 0.1], [-hx * 0.62, cy - hy * 0.72]]);
  const [h0, h1] = P([[-hx, cy], [hx, cy]]);
  shape(ctx, head, lgrad(ctx, h0[0], h0[1], h1[0], h1[1], young ? ['#b9a070', '#8f7448'] : ['#d2b27c', '#a88450']), '#5e4028', 0.5);
  within(ctx, head, () => {
    ctx.beginPath();
    let row = 0;
    for (let yy = cy - hy + 1.7; yy < cy + hy; yy += 2.5, row++) {
      for (let xx = -hx - (row % 2 ? 1.35 : 0); xx <= hx + 1; xx += 2.7) {
        const [px, py] = P([[xx, yy]])[0];
        ctx.moveTo(px + 1.08, py);
        ctx.arc(px, py, 1.08, 0, TAU);
      }
    }
    ctx.fillStyle = young ? '#a48a5a' : '#e4cb9a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(86,58,34,0.8)';
    ctx.lineWidth = 0.35;
    ctx.stroke();
  });
}
// スギナ: みどりの くきの ふしごとに、ほそい えだが わに なって つく（下〜まんなかが 長く、上ほど みじかい）
function sugina(ctx, x0, y0, H, ang, seed) {
  const P = (pts) => place(pts, x0, y0, ang);
  const q = seeded(seed);
  const n = 9;
  const segs = [];
  const ticks = [];
  for (let i = 0; i < n; i++) {
    const y = -9 - (i / n) * (H - 16);
    const L = (7 + 15 * Math.sin((PI * (i + 1.2)) / (n + 1.6))) * (0.92 + q() * 0.16);
    for (const sg of [-1, 1]) {
      for (const [e, f] of [[0.12, 1], [0.38, 0.97], [0.66, 0.88], [0.98, 0.7]]) {
        const len = L * f * (0.9 + q() * 0.2);
        const a = sg > 0 ? -e : -PI + e;
        const m = [Math.cos(a) * len * 0.55, y + Math.sin(a) * len * 0.5];
        const end = [Math.cos(a - sg * 0.22) * len, y + Math.sin(a - sg * 0.22) * len];
        segs.push(P([[sg * 0.8, y], m]), P([m, end]));
      }
    }
    segs.push(P([[0, y], [-1.5 + q() * 3, y - L * 0.26]]));
    ticks.push(P([[-1.5, y], [1.5, y]]));
    for (const dx of [-1, 0, 1]) ticks.push(P([[dx, y], [dx * 1.3, y - 1.8]]));
  }
  // てっぺんの みじかい えだ
  for (const [dx, dy] of [[-3, -5], [3, -5.5], [-1.6, -7], [1.8, -7]]) segs.push(P([[0, -H + 7], [dx, -H + 7 + dy]]));
  lines(ctx, segs, '#5c9a3c', 0.95);
  const [l, r] = P([[-1.3, -H / 2], [1.3, -H / 2]]);
  shape(ctx, P([[-1.3, 0, 1], [-1.1, -H + 8], [0, -H, 1], [1.1, -H + 8], [1.3, 0, 1]]), lgrad(ctx, l[0], l[1], r[0], r[1], ['#8cc060', '#5c9a3c']), '#356428', 0.4);
  lines(ctx, ticks, 'rgba(36,66,28,0.85)', 0.4);
}

const horsetail = {
  group: 'horsetail', level: 1, similar: ['foxtail', 'royalFern', 'cattail', 'asparagusSpear'],
  box: [-47, -55, 59, 55],
  draw(ctx) {
    const G = 40;
    soilShadow(ctx, -44, 50, G + 1, 3);
    // ちかけい（つちの 中の くき）: ツクシと スギナは ここで つながって いる
    const rnd = seeded(33);
    const roots = [];
    for (const nx of [-34, -14, 3, 33]) for (let k = 0; k < 3; k++) roots.push([[nx + (rnd() - 0.5) * 3, G + 8], [nx + (rnd() - 0.5) * 8, G + 11 + rnd() * 3]]);
    lines(ctx, roots, 'rgba(90,64,44,0.85)', 0.45);
    stalk(ctx, [[-45, G + 8], [-20, G + 6.5], [6, G + 8], [32, G + 6.5], [55, G + 8]], [1.8, 2.6, 2.6, 2.6, 1.8], ['#6a4c36', '#40291c'], '#2a1a10', 0.4, 30);
    tsukushi(ctx, -34, G + 7, 52, -0.05, { young: true, hl: 16, hw: 8, w: 4.4 });
    tsukushi(ctx, -14, G + 7, 90, 0.03);
    tsukushi(ctx, 3, G + 7, 68, 0.05, { hl: 18, hw: 9 });
    sugina(ctx, 33, G + 7, 98, 0.02, 4);
  },
};

// ---------- ナズナ（ペンペングサ） ----------
// み: さんかく（ハート）の ひらたい み。ほそい えの 先に つき、くきの まわりへ つきでる
function pursePod(s) {
  return [[0, 0, 1], [2.4 * s, -1.3 * s], [5.8 * s, -3.9 * s], [7.3 * s, -2.9 * s], [6.3 * s, 0, 1], [7.3 * s, 2.9 * s], [5.8 * s, 3.9 * s], [2.4 * s, 1.3 * s]];
}
function podsAlong(ctx, c, t0, t1, n, len0, len1, s0, s1, seed) {
  const q = seeded(seed);
  const ped = [];
  const pods = [];
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1);
    const p = c[Math.round((t0 + (t1 - t0) * f) * (c.length - 1))];
    const sg = k % 2 ? 1 : -1;
    const e = 0.42 + q() * 0.3;
    const a = sg > 0 ? -e : PI + e;
    const len = (len0 + (len1 - len0) * f) * (0.88 + q() * 0.24);
    const end = along(p, a, len);
    ped.push([p, end]);
    pods.push([end, a - sg * (0.25 + q() * 0.2), s0 + (s1 - s0) * f]);
  }
  lines(ctx, ped, '#5d8a3c', 0.6);
  for (const [end, a, s] of pods) {
    shape(ctx, place(pursePod(s), end[0], end[1], a), '#93c260', '#3f6e2c', 0.4);
    stroke(ctx, place([[0.6 * s, 0], [6.3 * s, 0]], end[0], end[1], a), 'rgba(50,96,40,0.6)', 0.35);
  }
}
// くきの 先の 小さな しろい 花（4まい）と つぼみ
function purseFlowers(ctx, x, y, n, r, seed) {
  const q = seeded(seed);
  for (let k = 0; k < 5; k++) disc(ctx, x + (q() - 0.5) * r * 1.4, y - r * 0.5 - q() * r, r * 0.4, '#a9cc74', '#4f7a34', 0.3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + q();
    const fx = x + Math.cos(a) * r * 1.2;
    const fy = y + Math.sin(a) * r * 0.85;
    petals(ctx, fx, fy, 4, r, r * 0.82, { rot: q() * 1.5, fill: '#ffffff', edge: 'rgba(110,132,100,0.9)', edgeW: 0.3, opts: { pos: 0.6, base: 0.3 } });
    disc(ctx, fx, fy, r * 0.26, '#d6d658');
  }
}

const shepherdsPurse = {
  group: 'mustard', level: 3, similar: ['speedwell', 'rapeBlossom'],
  box: [-36, -58, 39, 55],
  draw(ctx) {
    const G = 40;
    soilShadow(ctx, -34, 34, G + 5, 3.8);
    const rnd = seeded(18);
    // ねもとの は（ロゼット。ふかい きれこみ）
    const leaves = [];
    for (let i = 0; i < 9; i++) leaves.push({ a: (i / 9) * TAU + 0.2 + (rnd() - 0.5) * 0.3, len: 30 + rnd() * 8, w: 11.5 + rnd() * 3, seed: 700 + i });
    leaves.sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    const drawLeaf = (L) => {
      const pts = tiltPts(place(dandelionLeaf(L.len, L.w, L.seed), 0, G, L.a), 0, G, 0.42);
      shape(ctx, pts, Math.sin(L.a) < 0 ? '#4f8a3a' : lgrad(ctx, 0, G - 10, 0, G + 14, ['#78b04e', '#5a9a40']), '#2f5a26', 0.45);
      stroke(ctx, tiltPts(place([[2, 0], [L.len * 0.5, 0], [L.len * 0.95, 0]], 0, G, L.a), 0, G, 0.42), 'rgba(226,240,196,0.7)', 0.6);
    };
    for (const L of leaves) if (Math.sin(L.a) < 0.15) drawLeaf(L);
    const stemFill = ['#a9c878', '#7fa652'];
    const B = stalk(ctx, [[-1, 12], [10, -2], [21, -14], [27, -26]], [2, 1.8, 1.4, 1], stemFill, '#48703a', 0.4, 24);
    const S = stalk(ctx, [[0, G], [-2, 14], [1, -22], [3, -45]], [3.2, 2.7, 2.1, 1.4], stemFill, '#48703a', 0.45, 40);
    // くきの は（小さく ほそい。つけねが くきを だく）
    leaf(ctx, -1.8, 27, -2.3, 17, 5, { veins: 0, pos: 0.35 });
    leaf(ctx, -0.2, 13, -0.15, 13, 4, { veins: 0, pos: 0.35 });
    podsAlong(ctx, B.c, 0.3, 0.88, 6, 12, 6, 1.45, 0.9, 8);
    podsAlong(ctx, S.c, 0.36, 0.92, 12, 16, 7, 1.75, 1.0, 7);
    purseFlowers(ctx, 27.5, -30, 5, 3.4, 10);
    purseFlowers(ctx, 3, -49, 6, 4.2, 9);
    for (const L of leaves) if (Math.sin(L.a) >= 0.15) drawLeaf(L);
  },
};

// ---------- オオイヌノフグリ ----------
// は: まるっこく、ふちに あらい まるい ぎざぎざ
function speedwellLeaf(len, w) {
  // たまご形の りんかくに、まるい 山が 4つ ならぶ ぎざぎざ（谷だけ とがらせ、山は まるく）
  const prof = (t) => Math.sin(PI * t ** 0.72) ** 0.62;
  const side = (sg) => {
    const out = [];
    for (let i = 1; i < 20; i++) {
      const t = 0.06 + (i / 20) * 0.9;
      const ph = (t - 0.06) / 0.9 * 4; // 山 4つ
      const valley = Math.abs(ph - Math.round(ph)) < 0.026 && ph > 0.5 && ph < 3.6;
      const h = (w / 2) * prof(t) * (0.88 + 0.13 * Math.abs(Math.sin(PI * ph)));
      out.push(valley ? [len * t, sg * h, 1] : [len * t, sg * h]);
    }
    return out;
  };
  return [[0, 0, 1], ...side(-1), [len, 0], ...side(1).reverse()];
}
// 花（正面）: 4まい。上が いちばん 大きく、下は 小さく うすい。こい あおの すじ、まんなかは しろ、おしべ 2本
function veronica(ctx, x, y, r, rot) {
  for (let k = 0; k < 4; k++) leaf(ctx, x, y, rot + PI / 4 + k * (PI / 2), r * 0.84, r * 0.32, { veins: 0, vein: null, fill: '#6fa44a', edge: '#2f5a26', edgeW: 0.35 });
  const lenOf = (i) => r * [1, 0.95, 0.8, 0.95][i];
  const wOf = (i) => r * [1.22, 1.04, 0.68, 1.04][i];
  petals(ctx, x, y, 4, lenOf, wOf, {
    rot: rot - PI / 2,
    fill: (i) => (i === 2 ? rgrad(ctx, x, y, r, ['#ffffff', '#e2eefc', '#bcd8f7', '#a6caf2']) : rgrad(ctx, x, y, r, ['#ffffff', '#c8dff9', '#5f9cea', '#4384dc'])),
    edge: 'rgba(44,84,170,0.75)', edgeW: 0.4, opts: { pos: 0.58, base: 0.55 },
  });
  const veins = [];
  for (let i = 0; i < 4; i++) {
    const a = rot - PI / 2 + (i * PI) / 2;
    const spread = wOf(i) / r;
    for (const g of i === 2 ? [-0.2, 0, 0.2] : [-0.36, -0.18, 0, 0.18, 0.36]) {
      const aa = a + g * spread;
      veins.push([along([x, y], aa, r * 0.2), along([x, y], aa, lenOf(i) * (0.86 - Math.abs(g) * 0.5))]);
    }
  }
  lines(ctx, veins, 'rgba(36,58,160,0.7)', 0.42);
  disc(ctx, x, y, r * 0.19, '#ffffff');
  disc(ctx, x, y, r * 0.07, '#c8d66a');
  for (const sg of [-1, 1]) {
    const [tip] = place([[sg * r * 0.42, -r * 0.2]], x, y, rot);
    stroke(ctx, [[x, y], tip], 'rgba(252,252,255,0.95)', 0.5);
    disc(ctx, tip[0], tip[1], r * 0.042, '#6a72b8'); // 小さく うすく（こい 玉が 2つ ならぶと 目に 見えて、花が 顔に なる）
  }
  stroke(ctx, [[x, y], place([[0, r * 0.26]], x, y, rot)[0]], 'rgba(252,252,255,0.95)', 0.6);
}

const speedwell = {
  group: 'plantain', level: 3, similar: ['pansy', 'shepherdsPurse', 'nemophila'],
  box: [-65, -35, 64, 41],
  draw(ctx) {
    const G = 27;
    soilShadow(ctx, -60, 60, G + 6, 3.6);
    const rnd = seeded(63);
    const stemFill = ['#c2c890', '#98a868'];
    const hairs = [];
    const swLeaf = (x, y, a, len, w, far) => {
      const T = (pts) => tiltPts(place(pts, x, y, a), x, y, 0.82);
      const out = T(speedwellLeaf(len, w));
      const c = T([[len * 0.5, 0]])[0];
      out.forEach((p, i) => {
        if (p.length > 2 || i % 3) return; // 毛は まばらに、山の ところだけ（谷に 出すと とげに 見える）
        const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
        hairs.push([p, [p[0] + ((p[0] - c[0]) / d) * 0.9, p[1] + ((p[1] - c[1]) / d) * 0.9]]);
      });
      shape(ctx, out, far ? '#5e9644' : rgrad(ctx, x, y, len, ['#88bd5e', '#5f9c42']), '#2f5a26', 0.45);
      within(ctx, out, () => {
        stroke(ctx, T([[0, 0], [len * 0.95, 0]]), 'rgba(226,242,196,0.65)', 0.5);
        for (const t of [0.2, 0.42, 0.62]) for (const sg of [-1, 1]) stroke(ctx, T([[len * t, 0], [len * (t + 0.17), sg * w * 0.32]]), 'rgba(226,242,196,0.5)', 0.35);
      });
    };
    const nodes = [-54, -34, -12, 10, 30, 50].map((x) => ({ x, y: G + (x === 50 ? -3 : 0), a: 0.35 + (rnd() - 0.5) * 0.5, len: 14 + rnd() * 2, w: 11.5 + rnd() * 2 }));
    for (const N of nodes) swLeaf(N.x, N.y, -PI / 2 + N.a, N.len, N.w, true);
    // 花の え（はの つけねから 立ち上がる）: [ふしの x, 花の x, y, 大きさ, むき]
    const flowers = [[-34, -38, -15, 13, 0.15], [-12, 0, -19, 14, -0.1], [30, 37, -13, 13, 0.25]];
    for (const [nx, x, y] of flowers) stalk(ctx, [[nx, G - 1], [(nx + x) / 2 + 2, (G + y) / 2 + 4], [x, y + 2]], [1.2, 1, 0.9], stemFill, '#5d7040', 0.35, 14);
    stalk(ctx, [[50, G - 4], [55, 8], [57, -3]], [1.1, 0.9, 0.8], stemFill, '#5d7040', 0.35, 12);
    stalk(ctx, [[-62, G - 2], [-40, G + 1], [-14, G - 1], [12, G + 2], [38, G - 1], [60, G - 7]], [1.6, 2, 2, 2, 1.8, 1.2], stemFill, '#5d7040', 0.4, 40);
    for (const N of nodes) swLeaf(N.x + 1, N.y, PI / 2 - N.a, N.len * 0.96, N.w, false);
    lines(ctx, hairs, 'rgba(96,128,70,0.6)', 0.22);
    // つぼみ（みどりの がくから あおい 先が のぞく）
    shape(ctx, [[55.2, -4], [55.6, -9.5], [57.4, -12.4], [59.2, -9.5], [59.4, -4]], '#5f9cea', 'rgba(44,84,170,0.75)', 0.4);
    for (const a of [-2.0, -1.57, -1.14]) leaf(ctx, 57.2, -2.4, a, 7, 2.8, { veins: 0, vein: null, fill: '#6fa44a', edge: '#2f5a26', edgeW: 0.35 });
    for (const [, x, y, r, rot] of flowers) veronica(ctx, x, y, r, rot);
  },
};

// ---------- ヒガンバナ ----------
// 花 1つ: ほそい 花びら 6まいが 外へ ひらいて つよく そりかえる。おしべ 6本と めしべが 長く つきでて 上へ そる。
// C = 花の ふさの 中心、phi = 花の むき、s = 大きさ（手前・むこうを むく 花は みじかく 見える）
function higanFlower(ctx, C, phi, s, seed) {
  const q = seeded(seed);
  const m = along(C, phi, 8 * s);
  stroke(ctx, [C, m], '#6a9a48', 1.8);
  for (const b0 of [-1.25, -0.76, -0.27, 0.27, 0.76, 1.25]) {
    const b = b0 + (q() - 0.5) * 0.14;
    const sg = b < 0 ? -1 : 1;
    const p1 = along(m, phi + b * 0.5, 12 * s);
    const p2 = along(p1, phi + b * 0.95 + sg * 0.3, 9 * s);
    const p3 = along(p2, phi + b + sg * 0.95, 7 * s);
    const p4 = along(p3, phi + b + sg * 1.6, 5 * s);
    const S = stalk(ctx, [m, p1, p2, p3, p4], [1.2, 2.7, 2.2, 2.6, 1.7, 0.6], ['#f04040', '#c8161e'], '#8e1018', 0.35, 14);
    stroke(ctx, S.c.slice(1, 12), 'rgba(255,156,146,0.55)', 0.4);
  }
  for (let j = 0; j < 7; j++) {
    const a = phi + (j - 3) * 0.1 + (q() - 0.5) * 0.04;
    const L = (j === 3 ? 41 : 34 + q() * 4) * s;
    const end = [m[0] + Math.cos(a) * L * 0.95, m[1] + Math.sin(a) * L * 0.95 - 14 * s];
    stroke(ctx, [m, [m[0] + Math.cos(a) * L * 0.35, m[1] + Math.sin(a) * L * 0.35 + 1.5 * s], [m[0] + Math.cos(a) * L * 0.72, m[1] + Math.sin(a) * L * 0.72 - 3 * s], end], '#d6222c', 0.6);
    if (j === 3) disc(ctx, end[0], end[1], 0.6, '#a01420');
    else oval(ctx, end[0], end[1], 1.4, 0.8, '#b8721e', '#6e3a12', 0.25, -0.6);
  }
}

const spiderLily = {
  group: 'fieldAmaryllis', level: 2, similar: ['narcissus'],
  box: [-49, -67, 49, 58],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -24, 18, G + 2, 2.8);
    const stemFill = ['#93c266', '#5f9440'];
    // つぼみの くき（みじかい）
    stalk(ctx, [[-8, G], [-15, 38], [-22, 24]], [3.2, 2.9, 2.6], stemFill, '#365f28', 0.45, 16);
    for (const a of [-2.25, -1.95, -1.62, -1.3, -1.0]) {
      const pts = place([[0, -1.1], [4, -2.1], [9, -1.6], [13.5, 0, 1], [9, 1.6], [4, 2.1], [0, 1.1]], -22, 24, a);
      shape(ctx, pts, lgrad(ctx, -22, 24, -22 + Math.cos(a) * 13, 24 + Math.sin(a) * 13, ['#7aa650', '#d83034', '#e03a3a']), '#8e1018', 0.35);
    }
    shape(ctx, [[-25, 24.6, 1], [-22, 19], [-19, 24.6, 1], [-22, 26.4]], '#c9b68a', '#8a7446', 0.35);
    // 花の くき（はは ない）
    stalk(ctx, [[1, G], [-1, 22], [0, -14]], [4.2, 3.8, 3.3], stemFill, '#365f28', 0.5, 24);
    const C = [0, -16];
    const D = PI / 180;
    [[270, 0.6], [232, 0.92], [308, 0.92], [190, 1], [350, 1], [150, 0.72], [32, 0.72]].forEach(([deg, s], i) => higanFlower(ctx, C, deg * D, s, 40 + i));
    disc(ctx, C[0], C[1], 2.4, '#6a9a48', '#365f28', 0.4);
  },
};

// ---------- エノコログサ（ネコジャラシ） ----------
// ほ: みどりの つぶ（小穂）が びっしり ついた つつに、長い 毛が ブラシの ように はえる。先へ すこし たれる
function foxtailSpike(ctx, spine, seed) {
  const q = seeded(seed);
  const n = 34;
  const c = resample(spine, n);
  const back = [];
  const front = [];
  const cells = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const ta = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const f = Math.sin(PI * (0.1 + 0.86 * (i / (n - 1)))) ** 0.6;
    const hw = 4.9 * f; // つぶの つつを 太く、毛を みじかく こまかく（前は ほそい しんに 長い 毛で、はねや シダの はに 見えた）
    for (const sg of [-1, 1]) {
      const base = [c[i][0] - Math.sin(ta) * sg * hw * 0.7, c[i][1] + Math.cos(ta) * sg * hw * 0.7];
      for (let k = 0; k < 3; k++) back.push([base, along(base, ta + sg * (0.3 + q() * 0.55), (3.6 + q() * 2.8) * (0.6 + 0.4 * f))]);
      cells.push([c[i][0] - Math.sin(ta) * sg * hw * 0.55, c[i][1] + Math.cos(ta) * sg * hw * 0.55]);
    }
    cells.push(c[i]);
    if (i % 2) front.push([c[i], along(c[i], ta + (q() - 0.5) * 0.9, 3.4 + q() * 2.2)]);
    if (i === n - 1) for (const g of [-0.5, -0.25, 0, 0.25, 0.5]) back.push([c[i], along(c[i], ta + g, 4.4 + q() * 2.4)]);
  }
  lines(ctx, back, '#8aab4a', 0.32);
  stalk(ctx, spine, [3.4, 9.6, 10.4, 9.8, 8, 3.8], ['#b4cf70', '#8fb04e'], '#5d7f35', 0.4, 26);
  ctx.beginPath();
  for (const [x, y] of cells) {
    ctx.moveTo(x + 1.45, y);
    ctx.arc(x, y, 1.45, 0, TAU);
  }
  ctx.fillStyle = '#c8de8e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(84,118,48,0.7)';
  ctx.lineWidth = 0.3;
  ctx.stroke();
  lines(ctx, front, 'rgba(112,146,58,0.85)', 0.3);
}

const foxtail = {
  group: 'fieldGrass', level: 2, similar: ['pampasGrass', 'rice', 'wheat', 'cattail'],
  box: [-52, -68, 65, 57],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -18, 24, G + 2, 2.6);
    const stemFill = ['#b9cf84', '#8fae5c'];
    const stem = (pts) => stalk(ctx, pts, [2, 1.8, 1.5, 1.2], stemFill, '#55783a', 0.4, 30);
    // ねもとの は
    blade(ctx, -1, G, -2.6, 36, 3.6, 0.34);
    blade(ctx, 2, G, -0.45, 38, 3.8, 0.3);
    // くきと は（3本）
    blade(ctx, -17, -6, -0.9, 32, 3.4, 0.36);
    stem([[-2, G], [-9, 22], [-18, -10], [-22, -26]]);
    blade(ctx, -9, 22, -2.5, 42, 3.8, 0.28);
    blade(ctx, 6, -10, -2.35, 28, 3.2, 0.34);
    stem([[1, G], [3, 16], [7, -18], [8, -30]]);
    blade(ctx, 3, 16, -0.7, 42, 3.8, 0.28);
    stem([[3, G], [15, 26], [28, 4], [33, -6]]);
    blade(ctx, 15, 26, -0.3, 38, 3.6, 0.28);
    foxtailSpike(ctx, [[-22, -26], [-25, -40], [-31, -51], [-40, -56]], 1);
    foxtailSpike(ctx, [[8, -30], [10, -44], [15, -54], [23, -58]], 2);
    foxtailSpike(ctx, [[33, -6], [38, -19], [45, -27], [53, -29]], 3);
  },
};

// ---------- ススキ ----------
// ほ: まんなかの じくから ほそい えだが たくさん 出て、ぜんぶ かたほう（右）へ なびく。えだには しろっぽい 毛
function plume(ctx, axis, L, seed) {
  const q = seeded(seed);
  const n = 15;
  const c = resample(axis, n);
  const hairs = [];
  const branches = [];
  for (let i = 1; i < n; i++) {
    const p = c[i];
    const a0 = Math.atan2(c[i][1] - c[i - 1][1], c[i][0] - c[i - 1][0]);
    const Lb = L * (0.8 + q() * 0.3) * (1 - 0.3 * (i / n));
    const sweep = -0.42 + q() * 0.3 + (i % 2 ? 0.12 : -0.1);
    const p1 = along(p, a0 + (sweep - a0) * 0.55, Lb * 0.35);
    const p2 = along(p1, sweep + 0.05, Lb * 0.38);
    const p3 = along(p2, sweep + 0.4 + q() * 0.25, Lb * 0.3);
    branches.push([p, p1, p2, p3]);
  }
  stalk(ctx, axis, [1.7, 1.4, 1, 0.6], '#cdbb8c', 'rgba(130,104,64,0.7)', 0.3, 16);
  for (const pts of branches) {
    const S = stalk(ctx, pts, [1.3, 2.3, 2, 0.6], ['#eadbb4', '#cdb686'], 'rgba(136,108,66,0.6)', 0.3, 12);
    for (let k = 1; k < 12; k++) {
      for (const u of [S.up[k], S.down[k]]) hairs.push([u, [u[0] + (u[0] - S.c[k][0]) * 1.7 + 0.9, u[1] + (u[1] - S.c[k][1]) * 1.7 - 0.2]]);
    }
  }
  lines(ctx, hairs, 'rgba(170,144,98,0.6)', 0.28);
}

// ススキの は: [まうえから の かたむき, 長さ]。ねもとは 立ち、先へ いくほど 外へ たおれて 弓なりに たれる
const SUSUKI_LEAVES = [[-1, 76], [-0.82, 92], [-0.66, 80], [-0.5, 100], [-0.36, 88], [-0.22, 104], [-0.1, 92], [0.08, 100], [0.2, 94], [0.34, 86], [0.48, 102], [0.62, 84], [0.8, 92], [0.98, 74]];
function susukiLeaf(i, G) {
  const [d, len] = SUSUKI_LEAVES[i];
  const sg = d < 0 ? -1 : 1;
  const pts = [[(i - 6.5) * 0.8, G]];
  const turn = 1.0 + Math.abs(d) * 0.9;
  for (let k = 1; k <= 8; k++) {
    const t = (k - 0.5) / 8;
    const a = -PI / 2 + d * 0.55 + sg * turn * t ** 1.7;
    const q = pts[pts.length - 1];
    pts.push([q[0] + (Math.cos(a) * len) / 8, q[1] + (Math.sin(a) * len) / 8]);
  }
  return pts;
}

const pampasGrass = {
  group: 'fieldGrass', level: 2, similar: ['foxtail', 'rice', 'cattail'],
  box: [-77, -70, 77, 61],
  draw(ctx) {
    const G = 54;
    soilShadow(ctx, -20, 24, G + 2, 3);
    const leafOf = (i) => {
      const S = stalk(ctx, susukiLeaf(i, G), [2.6, 3.8, 4, 3.8, 3.2, 2, 0.2], ['#88b45c', '#5c8e3e'], '#35602a', 0.4, 30);
      stroke(ctx, S.c.slice(0, 26), 'rgba(246,250,238,0.96)', 0.95);
    };
    for (let i = 0; i < 14; i += 2) leafOf(i);
    const culm = (pts) => stalk(ctx, pts, [2.5, 2.1, 1.7], ['#d8d19a', '#b4aa70'], '#7c7444', 0.4, 20);
    culm([[-3, G], [-10, 10], [-16, -24]]);
    culm([[1, G], [6, 6], [10, -30]]);
    culm([[4, G], [18, 14], [30, -10]]);
    for (let i = 1; i < 14; i += 2) leafOf(i);
    plume(ctx, [[-16, -24], [-15, -42], [-9, -56], [0, -62]], 24, 1);
    plume(ctx, [[10, -30], [13, -46], [21, -57], [30, -61]], 24, 2);
    plume(ctx, [[30, -10], [34, -26], [41, -37], [50, -41]], 22, 3);
  },
};

export const SPECIES = {
  dandelion,
  whiteClover,
  horsetail,
  shepherdsPurse,
  speedwell,
  spiderLily,
  foxtail,
  pampasGrass,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  dandelion: [[-17, -25], [-17, -6], [-38, 40], [27, -41]],
  whiteClover: [[-18, -34], [6, -13], [-27, 30]],
  horsetail: [[-13, -34], [-14, 10], [45, -12]],
  shepherdsPurse: [[-14, -8], [3, -57], [-20, 46]],
  speedwell: [[-38, -23], [0, -19], [10, 34]],
  spiderLily: [[-16, -22], [-36, -32], [0, 20]],
  foxtail: [[12, -47], [46, -27], [22, 8]],
  pampasGrass: [[26, -55], [0, 42], [-37, 15]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
