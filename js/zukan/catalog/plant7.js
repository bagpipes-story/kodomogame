// catalog/plant7.js — しょくぶつの ずかん画: かだん・にわの はな（v0.27.1 で 足した 8種）。部品は plant.js。
// バラ・カーネーション・キク・テッポウユリ・マリーゴールド・スズラン・ヒヤシンス・サルビア。
// どれも ねもとから 花までの 1かぶ（1本）。花を 大きく 見せる ため、くきは 実物より みじかめ（plant3.js と 同じ）。
// 花の 色は いちばん よく 見る 色（バラ＝赤、カーネーション＝ピンク、キク＝きいろ、マリーゴールド＝オレンジ、ヒヤシンス＝ピンク、サルビア＝赤）

import { PI, shape, stroke, disc, within, trace, rgrad, lgrad, seeded, snake } from '../draw.js';
import { TAU, place, tiltPts, leaf, stalk, petalPts, soilShadow } from './plant.js';

// ---------- この ファイルの 部品（plant3.js と 同じ 作り） ----------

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

// いくつかの 形を 1つの パスで ぬって ふちを つける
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

// おびの ような ほそながい は。芯の 点と はば。まんなかに うすい すじ
function blade(ctx, pts, widths, fill, edge, vein = 'rgba(235,245,225,0.5)', n = 30) {
  const S = snake(pts, widths, n);
  const [x0, y0] = S.up[n >> 1];
  const [x1, y1] = S.down[n >> 1];
  shape(ctx, S.outline, Array.isArray(fill) ? lgrad(ctx, x0, y0, x1, y1, fill) : fill, edge, 0.5);
  if (vein) stroke(ctx, S.c.slice(1, n - 2), vein, 0.6);
  return S;
}

// 形を わに ならべる。mk(i) = つけね (0,0) → 先 (len,0) の 点の ならび。むこう（上）から 手前の じゅんに 返す
function ringOf(cx, cy, n, mk, { rot = 0, squash = 1, tilt = 0, r0 = 0, jit = null } = {}) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU + (jit ? jit(i) : 0);
    const pts = tiltPts(place(mk(i), cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, a), cx, cy, squash, tilt);
    list.push({ i, a, pts, depth: Math.sin(a) });
  }
  return squash < 1 ? list.sort((p, q) => p.depth - q.depth) : list;
}

const along = (p, a, d) => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d];

// はの え（くきから はの つけねへ）
function petiole(ctx, a, b, w = 1.6, dark = '#3f7030', light = '#86b25c') {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.8];
  stroke(ctx, [a, m, b], dark, w);
  stroke(ctx, [a, m, b], light, w * 0.55);
}

// ---------- バラ ----------
// 花: たくさんの 花びらが うずを まいて かさなる（外の 花びらは ふちが 外へ まくれて あかるい。内へ いくほど 小さく しまる）。
// ななめ上から 見るので、内の わほど すこし 上へ ずらす。くきには かぎの ような とげ。はは 5まいで 1くみ（先に 1まい・左右に 2対）
// 花びら 1まい: 中心から 見て a0〜a1 に ひろがる 弓形。外の ふちは まんなかが いちばん 外へ ふくらむ
function rosePetal(cx, cy, a0, a1, r0, r1, sq, q) {
  const out = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const e = Math.sin((PI * i) / n) ** 0.55;
    const r = r0 * 0.7 + (r1 - r0 * 0.7) * (0.12 + 0.88 * e) * (1 + (q() - 0.5) * 0.06);
    const p = [cx + Math.cos(a) * r, cy + Math.sin(a) * r * sq];
    if (i === 0 || i === n) p.push(1);
    out.push(p);
  }
  const rim = out.slice(1, n).map(([x, y]) => [x, y]);
  for (let i = n - 1; i >= 1; i--) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * r0 * 0.62, cy + Math.sin(a) * r0 * 0.62 * sq]);
  }
  return { out, rim };
}
function roseBloom(ctx, cx, cy, R, seed) {
  const q = seeded(seed);
  const SQ = 0.84;
  const edge = '#6a0a14';
  // わ: [外の 半径, 内の 半径, まい数, はじめの むき, 上への ずれ]
  const rings = [
    [1, 0.62, 5, -0.5, 0],
    [0.8, 0.5, 5, 0.2, 1.4],
    [0.62, 0.38, 4, -0.2, 2.6],
    [0.46, 0.26, 4, 0.55, 3.6],
    [0.32, 0.14, 3, 0.1, 4.4],
  ];
  rings.forEach(([ro, ri, n, rot, up], k) => {
    const y0 = cy - up * (R / 26);
    const list = [];
    for (let i = 0; i < n; i++) {
      const mid = rot + (i / n) * TAU + (q() - 0.5) * 0.16;
      const span = (TAU / n) * (0.68 + q() * 0.08);
      list.push({ mid, P: rosePetal(cx, y0, mid - span, mid + span, R * ri, R * ro * (0.96 + q() * 0.08), SQ, q) });
    }
    // むこう（上）の 花びらから 先に。手前（下）は あとから かさねる
    list.sort((a, b) => Math.sin(a.mid) - Math.sin(b.mid));
    for (const { P } of list) {
      shape(ctx, P.out, rgrad(ctx, cx, y0, R * ro * 1.02, ['#7c0e1a', '#9c1420', '#cf2434', '#ea4450']), edge, 0.5);
      // ふちが 外へ まくれた ところ（あかるい おび）。外の わほど はっきり
      within(ctx, P.out, () => stroke(ctx, P.rim, k < 2 ? 'rgba(255,150,160,0.7)' : 'rgba(255,130,140,0.5)', R * (k < 2 ? 0.1 : 0.07)));
    }
  });
  // まんなかの かたく まいた ところ（うずの 線）
  const y1 = cy - 5 * (R / 26);
  disc(ctx, cx, y1, R * 0.15, '#a8141f', edge, 0.4);
  const sp = [];
  for (let i = 0; i <= 16; i++) {
    const a = 0.6 + i * 0.52;
    const r = R * 0.13 * (1 - i / 19);
    sp.push([cx + Math.cos(a) * r, y1 + Math.sin(a) * r * SQ]);
  }
  stroke(ctx, sp, 'rgba(90,6,14,0.85)', 0.5);
}
// 5まいで 1くみの は。root = えの つけね（くき）、ang = むき、L = ぜんたいの 長さ
function roseLeaf(ctx, root, ang, L, flip = 1, far = false) {
  const fill = far ? ['#4a8a3a', '#3f7a34', '#356a2e'] : ['#6aa848', '#4a8e3a', '#34722e'];
  const tip = along(root, ang, L * 0.62);
  petiole(ctx, root, tip, 1.5, '#3a6a2c', '#7aa650');
  const o = { teeth: 8, depth: 0.14, pos: 0.44, fill, edge: '#264e22', veins: 5, vein: 'rgba(214,236,180,0.55)' };
  // 左右の 2対（つけねに 近い 対は 小さい）
  for (const [t, len, w] of [[0.3, 0.3, 0.19], [0.62, 0.36, 0.22]]) {
    const p = along(root, ang, L * t * 0.98);
    for (const sg of [-1, 1]) leaf(ctx, p[0], p[1], ang + sg * flip * 1.05, L * len, L * w, o);
  }
  // 先の 1まい（いちばん 大きい）
  leaf(ctx, tip[0], tip[1], ang, L * 0.42, L * 0.26, o);
  // つや
  stroke(ctx, [along(tip, ang - 0.25, L * 0.1), along(tip, ang - 0.12, L * 0.28)], 'rgba(255,255,255,0.28)', 1.1);
}
const roseFlower = {
  group: 'gardenRose', level: 1, similar: ['camellia', 'carnation'],
  box: [-46, -66, 46, 58],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -22, 24, G + 2, 3);
    const stemFill = ['#8fbc62', '#5c8e44'];
    const stemEdge = '#345c2a';
    // むこうの は
    roseLeaf(ctx, [1, 26], PI + 0.12, 38, 1, true);
    // わきの えだと つぼみ
    const side = stalk(ctx, [[2, 16], [12, 6], [22, -8], [26, -18]], [2.6, 2.3, 2, 1.9], stemFill, stemEdge, 0.45, 20);
    void side;
    // くき（下の ほうは 赤みが ある）
    const S = stalk(ctx, [[2, G], [3, 30], [1, 6], [0, -12]], [4.2, 3.8, 3.5, 3.3], stemFill, stemEdge, 0.5, 30);
    // とげ（かぎの ように 下へ まがる。先は 赤い）
    for (const [i, sg, s] of [[4, 1, 1.1], [9, -1, 1], [14, 1, 0.9], [19, -1, 0.95], [23, 1, 0.8]]) {
      const [x, y] = (sg > 0 ? S.down : S.up)[i];
      const d = -sg; // 外むき
      shape(ctx, [[x, y - 2 * s, 1], [x + d * 2.6 * s, y - 0.2], [x + d * 5.2 * s, y + 2.6 * s, 1], [x + d * 2 * s, y + 1.6 * s], [x, y + 2.2 * s, 1]],
        lgrad(ctx, x, 0, x + d * 5.2 * s, 0, ['#8a9a50', '#b4543c', '#a8302a']), '#5a2420', 0.35);
    }
    for (const [x, y, d] of [[13, 5.5, 1], [21, -6, -1]]) {
      shape(ctx, [[x, y - 1.4, 1], [x + d * 3.4, y + 1.6, 1], [x, y + 1.6, 1]], '#b04a36', '#5a2420', 0.3);
    }
    // 手前の は 2くみ
    roseLeaf(ctx, [3, 30], -0.12, 42, 1);
    roseLeaf(ctx, [0.5, 6], PI + 0.3, 40, -1);
    // つぼみ（先の とがった 赤い つぼみを 長い がくが つつむ）
    const bx = 26, by = -18;
    shape(ctx, [[bx - 3.4, by + 0.6], [bx - 4.4, by - 6], [bx - 2.2, by - 13], [bx + 0.6, by - 17.5, 1], [bx + 3, by - 12], [bx + 4.4, by - 5], [bx + 3.2, by + 0.6]],
      lgrad(ctx, bx - 4, 0, bx + 4, 0, ['#e03a48', '#b81c2a']), '#6a0a14', 0.45);
    stroke(ctx, [[bx - 0.6, by - 2], [bx + 0.8, by - 9], [bx + 0.4, by - 16]], 'rgba(100,8,18,0.6)', 0.45);
    for (const [dx, tipx, tipy] of [[-3.6, -6.4, -15.5], [0.2, 2.2, -21], [3.6, 7, -13.5]]) {
      shape(ctx, [[bx + dx - 1.7, by + 1, 1], [bx + (dx + tipx) / 2 - 1.6, by - 6], [bx + tipx, by + tipy, 1], [bx + (dx + tipx) / 2 + 1.5, by - 5], [bx + dx + 1.7, by + 1, 1]], '#5a9440', '#2a5424', 0.35);
    }
    shape(ctx, [[bx - 3.6, by + 0.4], [bx - 2.6, by + 3.6], [bx, by + 4.6], [bx + 2.6, by + 3.6], [bx + 3.6, by + 0.4]], '#5a9440', '#2a5424', 0.4);

    // ---- 花
    const cx = -1, cy = -36, R = 27;
    // がく（花の 下から のぞく みどりの 片）と 花の つけねの ふくらみ
    for (const [a, l] of [[2.1, 0.92], [1.57, 0.98], [1.04, 0.9], [2.6, 0.8], [0.5, 0.82]]) {
      const base = [cx + Math.cos(a) * R * 0.2, cy + R * 0.62];
      const tip = [cx + Math.cos(a) * R * l, cy + R * 0.62 + Math.sin(a) * R * 0.42];
      const nx = Math.sin(a) * 2.6, ny = -Math.cos(a) * 2.6;
      shape(ctx, [[base[0] - nx, base[1] - ny, 1], [(base[0] + tip[0]) / 2 - nx, (base[1] + tip[1]) / 2 - ny], [tip[0], tip[1], 1], [(base[0] + tip[0]) / 2 + nx, (base[1] + tip[1]) / 2 + ny], [base[0] + nx, base[1] + ny, 1]], '#5a9440', '#2a5424', 0.4);
    }
    shape(ctx, [[cx - 4.6, cy + R * 0.6], [cx - 4, cy + R * 0.82], [cx + 1, cy + R * 0.92], [cx + 4.6, cy + R * 0.82], [cx + 5, cy + R * 0.6]], lgrad(ctx, cx - 5, 0, cx + 5, 0, ['#7ab552', '#4f8a3a']), '#2a5424', 0.45);
    roseBloom(ctx, cx, cy, R, 7);
  },
};

// ---------- カーネーション ----------
// 花びらの ふちが こまかく ぎざぎざ（のこぎりの は）。花びらは おうぎ形で たくさん かさなり、ふわっと まるく ひらく。
// 花の 下に ほそながい みどりの つつ（がく。つけねに 小さな うろこの 片）。くきは ほそく、ふしが ふくらみ、
// ふしから 白っぽい あおみどりの ほそい はが 2まいずつ 出る
function fringedPetal(len, w, seed) {
  const q = seeded(seed);
  const h = w / 2;
  const up = [[0, -h * 0.1], [len * 0.4, -h * 0.5], [len * 0.74, -h * 0.98]];
  // 先の ふち: ゆるい 弓なりの 上に ぎざぎざ 9つ
  const teeth = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const v = -1 + (2 * i) / n;
    const arc = len * (0.84 + 0.16 * Math.cos((v * PI) / 2.2));
    teeth.push([arc * (0.985 + q() * 0.03), v * h * 0.98, 1]);
    if (i < n) {
      const v2 = v + 1 / n;
      const arc2 = len * (0.84 + 0.16 * Math.cos((v2 * PI) / 2.2));
      teeth.push([arc2 * (0.9 + q() * 0.025), v2 * h * 0.98, 1]);
    }
  }
  const down = up.map(([x, y]) => [x, -y]).reverse();
  return [...up, ...teeth, ...down];
}
function carnationBloom(ctx, cx, cy, R, seed) {
  const q = seeded(seed);
  const edge = 'rgba(168,36,84,0.9)';
  // 外 → 内の わ（内ほど 上へ ずらして まるい 山に する）: [長さ, はば, まい数, むき, つぶれ, 上への ずれ]
  const rings = [
    [1, 0.78, 9, 0.2, 0.62, 0],
    [0.86, 0.7, 8, 0.55, 0.6, 3],
    [0.7, 0.62, 7, 0.1, 0.6, 6],
    [0.54, 0.52, 6, 0.6, 0.62, 8.6],
    [0.38, 0.42, 5, 0.3, 0.66, 10.6],
  ];
  const veins = [];
  rings.forEach(([l, w, n, rot, sq, up], k) => {
    const y0 = cy - up * (R / 24);
    const ring = ringOf(cx, y0, n, (i) => fringedPetal(R * l * (0.94 + q() * 0.12), R * w, seed * 31 + k * 7 + i), { rot, squash: sq, r0: R * 0.04, jit: () => (q() - 0.5) * 0.14 });
    const fill = rgrad(ctx, cx, y0, R * l * 1.02, ['#d8386e', '#e8528a', '#f47aa6', '#fbb0cc']);
    for (const p of ring) {
      shape(ctx, p.pts, fill, edge, 0.45);
      for (const v of [-0.3, 0, 0.3]) veins.push(tiltPts(place([[R * l * 0.3, v * R * w * 0.12], [R * l * 0.74, v * R * w * 0.46]], cx, y0, p.a), cx, y0, sq));
    }
  });
  lines(ctx, veins, 'rgba(190,50,100,0.28)', 0.4);
}
// ふしから 出る ほそい は（つけねで くきを だく。先は 外へ そる）
function pinkLeaf(ctx, x, y, sg, len, droop, far = false) {
  const pts = [[x, y], [x + sg * len * 0.34, y - len * 0.3], [x + sg * len * 0.7, y - len * (0.44 - droop * 0.3)], [x + sg * len, y - len * (0.42 - droop)]];
  return blade(ctx, pts, [3.4, 4, 3.4, 2.2, 0.6], far ? ['#84a898', '#6c9484'] : ['#b4d0c2', '#8cb4a2', '#74a090'], '#44705e', 'rgba(240,250,244,0.55)', 22);
}
const carnation = {
  group: 'pink', level: 1, similar: ['roseFlower', 'wildThistle', 'cockscomb'],
  box: [-36, -67, 33, 57],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -18, 20, G + 2, 2.8);
    const stemFill = ['#b0cfbc', '#7fa892'];
    const stemEdge = '#3f6a58';
    // むこうの は
    pinkLeaf(ctx, 1, 30, 1, 30, 0.1, true);
    pinkLeaf(ctx, 0, 8, -1, 26, 0.16, true);
    // わきの えだと つぼみ
    stalk(ctx, [[1, 8], [10, -2], [19, -18], [22, -28]], [2.2, 2, 1.8, 1.7], stemFill, stemEdge, 0.4, 20);
    // くき（ほそい。ふしが ふくらむ）
    stalk(ctx, [[1, G], [2, 30], [0, 8], [-2, -12]], [3, 2.8, 2.6, 2.6], stemFill, stemEdge, 0.45, 26);
    for (const [x, y, r] of [[1.9, 30, 2.5], [0, 8, 2.4], [10.2, -2.4, 1.8]]) {
      shape(ctx, [[x - r, y - 1.6], [x - r * 1.12, y], [x - r, y + 1.6], [x + r, y + 1.6], [x + r * 1.12, y], [x + r, y - 1.6]], lgrad(ctx, x - r, 0, x + r, 0, stemFill), stemEdge, 0.4);
    }
    // 手前の は（ふしごとに 2まい）
    pinkLeaf(ctx, 1.4, 30, -1, 34, 0.12);
    pinkLeaf(ctx, 2.4, 30.4, 1, 26, 0.3);
    pinkLeaf(ctx, 0.4, 8, 1, 22, 0.05);
    pinkLeaf(ctx, -0.6, 8.4, -1, 30, 0.2);
    pinkLeaf(ctx, 10.4, -2.4, 1, 18, 0.2);
    // つぼみ（みどりの つつの 先に ピンクが のぞく）
    const bx = 22, by = -28;
    shape(ctx, [[bx - 2.2, by - 12], [bx - 0.6, by - 16.4], [bx + 1.4, by - 17, 1], [bx + 2.6, by - 15.6], [bx + 3.2, by - 12]], '#ee6a98', 'rgba(168,36,84,0.9)', 0.4);
    shape(ctx, [[bx - 2.2, by + 0.6], [bx - 3.4, by - 5], [bx - 3.2, by - 11], [bx - 2, by - 14, 1], [bx - 0.4, by - 11.6, 1], [bx + 1, by - 14.6, 1], [bx + 2.2, by - 11.8, 1], [bx + 3.6, by - 13.4, 1], [bx + 4.2, by - 10], [bx + 4, by - 4], [bx + 2.6, by + 0.6]],
      lgrad(ctx, bx - 3.4, 0, bx + 4.2, 0, ['#a6cab0', '#6f9c84']), stemEdge, 0.4);
    shape(ctx, [[bx - 3.4, by - 4.6, 1], [bx - 2.4, by + 0.8], [bx + 0.4, by - 1.6, 1], [bx + 2.8, by + 0.8], [bx + 4.2, by - 4.4, 1], [bx + 2.6, by - 1.2], [bx + 0.4, by - 3.2], [bx - 1.6, by - 1.2]], '#84ae94', stemEdge, 0.35);

    // ---- 花
    const cx = -3, cy = -40, R = 25;
    // がくの つつ（ほそながい。たての すじ。先は 5つの とがり＝花びらに かくれる）と、つけねの うろこの 片
    const tube = [[-2.6, -11.4], [-6.2, -18], [-7.6, -27], [-8.4, -36], [3, -36], [3.2, -27], [2.6, -18], [0, -11.4]];
    shape(ctx, tube, lgrad(ctx, -8, 0, 3, 0, ['#b2d2ba', '#86b296', '#5f8f76']), stemEdge, 0.45);
    lines(ctx, [[[-4.6, -14], [-5.4, -34]], [[-2.4, -13], [-2.6, -34]], [[-0.2, -14], [0.6, -34]]], 'rgba(60,100,84,0.4)', 0.4);
    shape(ctx, [[-6, -17.6, 1], [-4.8, -11.6], [-2.6, -15, 1], [-1.2, -11], [1.2, -15, 1], [1.6, -11.6], [2.8, -17.2, 1], [1.6, -13.4], [-2.4, -12.4], [-5, -13.6]], '#7ca88c', stemEdge, 0.35);
    carnationBloom(ctx, cx, cy, R, 3);
  },
};

// ---------- キク ----------
// 大きな きいろい 花: ほそながい 花びらが とても たくさん、なんだんにも かさなる（まんなかの まるい ところは 見えない）。
// 花びらは 先が まるく、内がわの だんほど みじかく 内へ まく。はは ふかく きれこみ、きれこみの 先が まるい ぎざぎざ（キクの は）
function kikuLeafPts(len) {
  const k = len / 40;
  const half = [[0, 0, 1], [3, -1.6], [7, -2.2], [8.4, -7.6], [11.6, -9.4], [14.2, -7.4], [15, -4.6, 1], [17.4, -9.6], [20.4, -13.4], [24, -13.6], [25.6, -10.2], [25, -6, 1],
    [28, -9.4], [31.4, -10.4], [33.6, -8], [33.2, -4.6, 1], [36, -5.4], [38.6, -3.6], [40, 0]];
  const up = half.map(([x, y, c]) => (c ? [x * k, y * k, 1] : [x * k, y * k]));
  const down = half.slice(1, -1).reverse().map(([x, y, c]) => (c ? [x * k, -y * k * 0.94, 1] : [x * k, -y * k * 0.94]));
  return [...up, ...down];
}
function kikuLeaf(ctx, from, at, ang, len, flip = 1, far = false) {
  petiole(ctx, from, at, 1.8, '#3a6a2c', '#7aa650');
  const P = (pts) => place(pts, at[0], at[1], ang, 1, flip);
  const out = P(kikuLeafPts(len));
  const [[ax, ay], [bx, by]] = P([[len * 0.5, -len * 0.3], [len * 0.5, len * 0.3]]);
  shape(ctx, out, far ? '#4a8438' : lgrad(ctx, ax, ay, bx, by, ['#78b050', '#58963e', '#417a34']), '#2a5424', 0.5);
  const k = len / 40;
  const v = [[[1, 0], [20, 0.4], [38, 0]]];
  for (const sg of [-1, 1]) v.push([[6, 0], [11, sg * 7]], [[14, 0], [21.5, sg * 11]], [[24, 0], [31, sg * 8.4]]);
  within(ctx, out, () => lines(ctx, v.map((s) => P(s.map(([x, y]) => [x * k, y * k]))), 'rgba(222,240,196,0.6)', 0.5));
}
function kikuBloom(ctx, cx, cy, R, sq, tilt, seed, layers = 6) {
  const q = seeded(seed);
  const edge = 'rgba(160,110,0,0.75)';
  // 外 → 内: だんごとに 長さを みじかく、色を すこし こく、上へ ずらす（まるい 山）
  for (let k = 0; k < layers; k++) {
    const f = k / (layers - 1);
    const len = R * (1 - 0.72 * f);
    const n = Math.round(30 - 16 * f);
    const up = R * 0.22 * f;
    const c0 = [cx + Math.sin(tilt) * up, cy - Math.cos(tilt) * up];
    const col = ['#fbe04a', '#f9d632', '#f6ca20', '#f2bc12', '#eeae0a', '#e6a008'][Math.min(5, Math.round(f * 5))];
    const lens = Array.from({ length: n }, () => len * (0.9 + q() * 0.16));
    const ring = ringOf(c0[0], c0[1], n, (i) => petalPts(lens[i], R * 0.17, { pos: 0.66, base: 0.5 }), { rot: k * 0.37, squash: sq, tilt, r0: R * 0.04, jit: () => (q() - 0.5) * 0.1 });
    multi(ctx, ring.map((p) => p.pts), col, edge, 0.35);
  }
  // どまんなか: まだ ひらかない みじかい 花びら（みどりがかった きいろ）
  const up = R * 0.24;
  const c1 = [cx + Math.sin(tilt) * up, cy - Math.cos(tilt) * up];
  multi(ctx, ringOf(c1[0], c1[1], 9, () => petalPts(R * 0.17, R * 0.12, { pos: 0.6, base: 0.5 }), { rot: 0.2, squash: sq, tilt }).map((p) => p.pts), '#dcc02a', edge, 0.3);
}
const chrysanthemum = {
  group: 'gardenAster', level: 2, similar: ['sunflower', 'marigold', 'dandelion'],
  box: [-48, -66, 46, 58],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -22, 24, G + 2, 3);
    const stemFill = ['#9cc272', '#62904a'];
    const stemEdge = '#34602c';
    // むこうの は
    kikuLeaf(ctx, [2, 36], [9, 33], -0.3, 30, 1, true);
    // わきの えだ（小さい 花と つぼみ）
    stalk(ctx, [[1, 16], [12, 6], [22, -8], [25, -16]], [3, 2.6, 2.3, 2.2], stemFill, stemEdge, 0.45, 20);
    stalk(ctx, [[0, 24], [-12, 14], [-24, 6], [-30, -2]], [2.8, 2.4, 2.1, 2], stemFill, stemEdge, 0.45, 20);
    // くき
    stalk(ctx, [[1, G], [2, 30], [0, 6], [-4, -14]], [5, 4.6, 4.2, 4], stemFill, stemEdge, 0.5, 28);
    // 手前の は
    kikuLeaf(ctx, [1, 40], [-6, 38], PI + 0.28, 34, -1);
    kikuLeaf(ctx, [1, 22], [8, 20], 0.14, 34, 1);
    kikuLeaf(ctx, [-12, 14], [-16, 18], PI - 0.9, 22, -1);
    kikuLeaf(ctx, [0, 4], [-6, 1], PI + 0.5, 26, -1);
    // つぼみ（左の えだ。みどりの うろこに つつまれ、先に きいろが のぞく）
    const bx = -31, by = -5;
    shape(ctx, [[bx - 3.6, by - 3], [bx - 2, by - 7.4], [bx + 1, by - 8.2], [bx + 4, by - 6.6], [bx + 5, by - 2.6]], '#f2c41c', 'rgba(160,110,0,0.75)', 0.35);
    shape(ctx, [[bx - 2, by + 4.4], [bx - 5.4, by + 1], [bx - 5.6, by - 3], [bx - 3, by - 5, 1], [bx - 0.6, by - 3.6], [bx + 1.4, by - 5.8, 1], [bx + 3.6, by - 3.6], [bx + 5.6, by - 4.6, 1], [bx + 6.8, by - 1], [bx + 5.6, by + 2.4], [bx + 2.6, by + 4.6]],
      lgrad(ctx, bx - 5, 0, bx + 6, 0, ['#86bc5a', '#5a9440']), '#2a5424', 0.4);
    lines(ctx, [[[bx - 2.4, by + 2.4], [bx - 3, by - 3]], [[bx + 0.6, by + 3], [bx + 0.6, by - 3.6]], [[bx + 3.6, by + 2.4], [bx + 4.2, by - 3]]], 'rgba(40,80,34,0.4)', 0.35);
    // 小さい 花（右の えだ。ななめ 横から: 下に みどりの うけ）
    const sx = 26, sy = -24;
    shape(ctx, [[sx - 6.4, sy + 1.6], [sx - 5, sy + 7], [sx - 1.4, sy + 9.4], [sx + 1.6, sy + 9.2], [sx + 5.4, sy + 6.4], [sx + 6.6, sy + 1.4]], lgrad(ctx, sx - 6, 0, sx + 6, 0, ['#86bc5a', '#4f8a3a']), '#2a5424', 0.45);
    kikuBloom(ctx, sx, sy, 15, 0.56, 0.12, 21, 5);

    // ---- 大きな 花（ななめ 上から）
    kikuBloom(ctx, -6, -36, 28, 0.86, -0.1, 11, 6);
  },
};

// ---------- テッポウユリ ----------
// まっすぐな くきに ほそながい はが ぐるりと たくさん つく。先に 白い ラッパ形の 花が よこむきに さく
// （長い つつ → 口で 6まいの 花びらが ひらき、先が そりかえる。のどは うすい みどり。きいろい やくと 長い めしべが のぞく）
// 花 1つ: (x, y) = つけね、ang = むき（口の ほう）、L = 長さ。口は ななめ 前から 見た だ円
function lilyTrumpet(ctx, x, y, ang, L, flip, seed) {
  const q = seeded(seed);
  const P = (pts) => place(pts, x, y, ang, 1, flip);
  const edge = 'rgba(112,128,104,0.9)';
  const k = L / 34; // 口と 花びらを 大きく（前は 花が 小さく、はの ほうが 目立った）
  const mc = P([[L * 0.8, 0]])[0]; // 口の 中心
  const SQ = 0.56;
  const tilt = ang + PI / 2;
  // 口の まわりの 花びら 6まい（外 3まいは ほそめ・内 3まいは ひろめ。先は とがって そりかえる）
  const ring = ringOf(mc[0], mc[1], 6, (i) => petalPts((i % 2 ? 15.5 : 14) * k * (0.95 + q() * 0.1), (i % 2 ? 12.5 : 10) * k, { pos: 0.5, tip: 1, base: 0.8 }), { rot: 0.26, squash: SQ, tilt, r0: 7.4 * k });
  // むこうがわ（つつより うしろ）の 花びら
  const far = ring.filter((p) => Math.cos(p.a) > 0.2);
  const near = ring.filter((p) => Math.cos(p.a) <= 0.2);
  const petalFill = rgrad(ctx, mc[0], mc[1], 24 * k, ['#f4f6e6', '#ffffff', '#f2f3ea']);
  for (const p of far) shape(ctx, p.pts, '#eceee2', edge, 0.45);
  // つつ（つけねは みどり、口へ むかって 白く ひろがる）
  const tube = P([[0, -1.8 * k], [L * 0.26, -2.6 * k], [L * 0.48, -4.2 * k], [L * 0.66, -7 * k], [L * 0.8, -10 * k], [L * 0.8, 10 * k], [L * 0.66, 7 * k], [L * 0.48, 4.2 * k], [L * 0.26, 2.6 * k], [0, 1.8 * k]]);
  const [g0, g1] = P([[0, 0], [L * 0.6, 0]]);
  shape(ctx, tube, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['#b4d08c', '#dfe9c6', '#fbfbf4']), edge, 0.45);
  within(ctx, tube, () => {
    // つつの かげ（下がわ）と たての すじ
    stroke(ctx, P([[L * 0.1, 2.2 * k], [L * 0.5, 4.2 * k], [L * 0.78, 9.6 * k]]), 'rgba(150,164,140,0.35)', 2.4 * k);
    lines(ctx, [P([[L * 0.1, 0], [L * 0.5, -0.6 * k], [L * 0.78, -2 * k]]), P([[L * 0.2, -1.4 * k], [L * 0.56, -3 * k], [L * 0.78, -7 * k]])], 'rgba(140,156,130,0.4)', 0.4);
  });
  // 手前の 花びら
  for (const p of near) shape(ctx, p.pts, petalFill, edge, 0.45);
  // 花びらの まんなかの すじと、先の そりかえり（先の てまえに かげの 線）
  const mids = [];
  const curls = [];
  for (const p of ring) {
    const T = (pts) => tiltPts(place(pts, mc[0] + Math.cos(p.a) * 7.4 * k, mc[1] + Math.sin(p.a) * 7.4 * k, p.a), mc[0], mc[1], SQ, tilt);
    mids.push(T([[1 * k, 0], [10 * k, 0]]));
    curls.push(T([[10.6 * k, -2.6 * k], [11.6 * k, 0], [10.6 * k, 2.6 * k]]));
  }
  lines(ctx, mids, 'rgba(150,166,136,0.5)', 0.4);
  for (const c of curls) stroke(ctx, c, 'rgba(120,136,112,0.6)', 0.5);
  // のど（口の 中。うすい みどりの かげ）
  const throat = [];
  for (let i = 0; i < 20; i++) throat.push([mc[0] + Math.cos((i / 20) * TAU) * 7.6 * k, mc[1] + Math.sin((i / 20) * TAU) * 7.6 * k]);
  shape(ctx, tiltPts(throat, mc[0], mc[1], SQ, tilt), rgrad(ctx, mc[0], mc[1], 8 * k, ['#9cb86e', '#c4d69c', '#e6eed2']), 'rgba(120,140,100,0.7)', 0.4);
  // おしべ 6本（きいろい やく）と 長い めしべ（先が 3つに ふくらむ）
  const out = ang; // 口の 外へ むかう むき
  const fil = [];
  const anth = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4;
    const b = tiltPts([[mc[0] + Math.cos(a) * 3.4 * k, mc[1] + Math.sin(a) * 3.4 * k]], mc[0], mc[1], SQ, tilt)[0];
    const tip = along(b, out + (q() - 0.5) * 0.5, (4.6 + q() * 1.6) * k);
    fil.push([b, tip]);
    anth.push(tip);
  }
  lines(ctx, fil, 'rgba(170,190,130,0.95)', 0.7);
  for (const [ax, ay] of anth) shape(ctx, place([[-1.7 * k, 0], [0, -0.95 * k], [1.7 * k, 0], [0, 0.95 * k]], ax, ay, out + 1.2), '#e8a018', '#a06a08', 0.3);
  const st = along(mc, out + flip * 0.16, 9.6 * k);
  stroke(ctx, [mc, st], '#a8c47c', 1);
  disc(ctx, st[0], st[1], 1.25 * k, '#8aa85c', '#5a7838', 0.3);
}
const easterLily = {
  group: 'lily', level: 2, similar: ['tulip', 'narcissus', 'skunkCabbage'],
  box: [-66, -66, 62, 58],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -20, 22, G + 2, 3);
    const rnd = seeded(31);
    const top = [0, -22];
    // は（ほそながい。くきの まわりに たくさん）: むこうの は → くき → 手前の は
    const leaves = [];
    for (let i = 0; i < 14; i++) {
      const y = 44 - i * 4.4;
      const sg = i % 2 ? 1 : -1;
      leaves.push({ y, sg, far: i % 4 >= 2, len: 32 - i * 0.6 + rnd() * 4, up: 0.5 + rnd() * 0.3 + (i > 10 ? 0.2 : 0) });
    }
    const drawLeaf = (L) => {
      const ang = L.sg > 0 ? -L.up : PI + L.up;
      leaf(ctx, L.sg * 1.2, L.y, ang, L.len * (L.far ? 0.82 : 1), 5.6, { pos: 0.34, veins: 0, bend: L.sg * 0.1 * (L.far ? 1 : 1.4), flip: 1,
        fill: L.far ? ['#4f8a3e', '#447c38'] : ['#7ab552', '#5a9a40', '#417a32'], edge: '#2a5424', vein: 'rgba(226,242,196,0.6)' });
    };
    for (const L of leaves) if (L.far) drawLeaf(L);
    stalk(ctx, [[0.6, G], [1, 20], [0.4, -8], top], [4.6, 4.2, 3.8, 3.4], ['#9cc872', '#5f9044'], '#34602c', 0.5, 28);
    for (const L of leaves) if (!L.far) drawLeaf(L);
    // つぼみ（上むき。みどりがかった 白の 長い つぼみ）
    const BA = -PI / 2 - 0.12;
    const bud = place([[0, -1.8], [9, -3], [20, -4.8], [29, -4.6], [35, -1.8], [36, 0], [35, 1.8], [29, 4.6], [20, 4.8], [9, 3], [0, 1.8]], 0.4, -23, BA);
    const [b0, b1] = place([[0, 0], [36, 0]], 0.4, -23, BA);
    shape(ctx, bud, lgrad(ctx, b0[0], b0[1], b1[0], b1[1], ['#a8c880', '#d4e2b4', '#eef2dc']), 'rgba(100,124,88,0.9)', 0.45);
    lines(ctx, [place([[3, 0], [33, 0]], 0.4, -23, BA), place([[9, -1.8], [31, -2.6]], 0.4, -23, BA)], 'rgba(120,146,100,0.5)', 0.4);
    // 花 2つ（右むき・左むき。すこし 下を むく）
    lilyTrumpet(ctx, 1.6, -22, -0.1, 46, 1, 5);
    lilyTrumpet(ctx, -1.2, -21, PI + 0.05, 50, -1, 9);
    // 花の つけねを かくす 小さな は
    leaf(ctx, 0, -19, -PI / 2 + 0.9, 12, 4, { pos: 0.4, veins: 0, fill: ['#7ab552', '#5a9a40'], edge: '#2a5424' });
  },
};

// ---------- マリーゴールド ----------
// ひくく しげる。花は ちぢれた オレンジの 花びらが ぎっしり かさなった まるい たま（つけねは 赤茶色）。
// 花の 下に ふくらんだ みどりの つつ（たての すじ）。はは こまかく わかれ、ほそい 片の ふちが ぎざぎざ
function ruffledPetal(len, w, seed) {
  // v0.27.2: ふちは とがった ぎざぎざでは なく、まるい なみ（ちぢれ）。なみの 数・ふかさを 花びらごとに かえる
  const q = seeded(seed);
  const h = w / 2;
  const up = [[0, -h * 0.14], [len * 0.38, -h * 0.56], [len * 0.7, -h * 0.98]];
  const rim = [];
  const n = 3 + Math.floor(q() * 2);
  for (let i = 0; i <= n; i++) {
    const v = -1 + (2 * i) / n;
    const arc = len * (0.88 + 0.12 * Math.cos((v * PI) / 2.2));
    rim.push([arc * (0.97 + q() * 0.06), v * h * 0.96]);
    if (i < n) rim.push([len * (0.87 + 0.1 * Math.cos(((v + 1 / n) * PI) / 2.2)) * (0.93 + q() * 0.04), (v + 1 / n) * h * 0.96]);
  }
  return [...up, ...rim, ...up.map(([x, y]) => [x, -y]).reverse()];
}
function marigoldHead(ctx, cx, cy, R, seed) {
  const q = seeded(seed);
  const edge = 'rgba(176,84,10,0.7)';
  // 花の 下の つつ（みどりの 片が くっついた ほそながい つつ。先に 小さな とがり、たての すじ。つけねの くきは すこし ふとい）
  // v0.27.2: 前は みじかく ひらたい おわんで、花が カップケーキの ように 見えた
  const tb = cy + R * 0.26;
  const X = (u) => cx + u * R;
  const Y = (v) => tb + v * R;
  const tube = [[X(-0.3), Y(0), 1], [X(-0.33), Y(0.3)], [X(-0.3), Y(0.62)], [X(-0.2), Y(0.84)], [X(-0.1), Y(0.92)], [X(0.1), Y(0.92)], [X(0.2), Y(0.84)], [X(0.3), Y(0.62)], [X(0.33), Y(0.3)], [X(0.3), Y(0), 1]];
  shape(ctx, tube, lgrad(ctx, X(-0.33), 0, X(0.33), 0, ['#8ec062', '#62a046', '#3f7632']), '#2a5424', 0.45);
  lines(ctx, [-0.2, -0.07, 0.07, 0.2].map((u) => [[X(u), Y(0.06)], [X(u * 0.8), Y(0.8)]]), 'rgba(36,74,30,0.5)', 0.4);
  // 花びら: 外の わ（下へ たれる）→ 内の わ（上へ つみあがって まるい 山に なる）。
  // 1まいごとに 長さ・むき・はばを ばらつかせ、つけねを こく・ふちを あかるく ぬる（わごとに 同じ 色の おびに しない）
  // [長さ, はば, まい数, むき, つぶれ, 上への ずれ]
  const rings = [
    [1, 0.62, 13, 0.1, 0.5, -0.06],
    [0.9, 0.6, 12, 0.36, 0.54, 0.08],
    [0.76, 0.56, 11, 0.2, 0.58, 0.22],
    [0.62, 0.52, 9, 0.5, 0.62, 0.34],
    [0.47, 0.46, 8, 0.3, 0.68, 0.45],
    [0.32, 0.4, 6, 0.1, 0.74, 0.54],
    [0.18, 0.3, 4, 0.6, 0.8, 0.6],
  ];
  rings.forEach(([l, w, n, rot, sq, up], k) => {
    const y0 = cy - up * R;
    const lens = [];
    const creases = [];
    const ring = ringOf(cx, y0, n, (i) => {
      lens[i] = R * l * (0.86 + q() * 0.24);
      return ruffledPetal(lens[i], R * w * (0.88 + q() * 0.26), seed * 17 + k * 5 + i);
    }, { rot, squash: sq, r0: R * 0.02, jit: () => (q() - 0.5) * 0.34 });
    for (const p of ring) {
      const L = lens[p.i];
      const tx = cx + Math.cos(p.a) * L;
      const ty = y0 + Math.sin(p.a) * L * sq;
      shape(ctx, p.pts, lgrad(ctx, cx, y0, tx, ty, ['#a83c0a', '#d2560c', '#ea7410', '#f58a14', '#fba42a']), edge, 0.35);
      // 花びらの まんなかの あさい しわ（わごとに まとめて 1回で ひく）
      creases.push([[cx + (tx - cx) * 0.35, y0 + (ty - y0) * 0.35], [cx + (tx - cx) * 0.8, y0 + (ty - y0) * 0.8]]);
    }
    lines(ctx, creases, 'rgba(190,96,12,0.35)', 0.35);
  });
}
// こまかく わかれた は（まんなかの じくの 左右に ほそい 片が ならぶ）
function pinnateLeaf(ctx, root, ang, L, pairs, flip = 1, far = false) {
  // v0.27.2: 片を ほそく・多く・先むきに、色を こく（前は 片が 大きく まばらで、シダや ナナカマドの はに 見えた）
  const fill = far ? '#2f6a34' : '#3f8a3e'; // 片が 多いので 1色で ぬる（片ごとに グラデーションを 作ると おそい）
  const tip = along(root, ang, L * 0.76);
  stroke(ctx, [root, along(root, ang + flip * 0.06, L * 0.4), tip], '#3a6a2c', 1.3);
  stroke(ctx, [root, along(root, ang + flip * 0.06, L * 0.4), tip], '#7aa650', 0.7);
  const o = { teeth: 5, depth: 0.2, pos: 0.45, veins: 0, fill, edge: '#1f4a22', edgeW: 0.35, vein: 'rgba(206,232,180,0.45)', veinW: 0.35 };
  for (let k = 0; k < pairs; k++) {
    const t = 0.2 + (k / pairs) * 0.8;
    const p = along(root, ang, L * 0.76 * t);
    const len = L * (0.3 - 0.035 * Math.abs(k - (pairs - 1) / 2));
    for (const sg of [-1, 1]) leaf(ctx, p[0], p[1], ang + sg * (0.82 - k * 0.05), len * (0.94 + ((k * 7 + (sg > 0 ? 3 : 0)) % 5) * 0.03), L * 0.07, o);
  }
  leaf(ctx, tip[0], tip[1], ang, L * 0.3, L * 0.075, o);
}
const marigold = {
  group: 'gardenAster', level: 2, similar: ['chrysanthemum', 'sunflower'],
  box: [-50, -56, 50, 56],
  draw(ctx) {
    const G = 50;
    soilShadow(ctx, -26, 28, G + 2, 3);
    const stemFill = ['#9cc272', '#62904a'];
    const stemEdge = '#34602c';
    // むこうの は
    pinnateLeaf(ctx, [-2, 30], PI + 0.5, 38, 6, 1, true);
    pinnateLeaf(ctx, [3, 18], -0.75, 36, 6, 1, true);
    pinnateLeaf(ctx, [-6, 6], PI + 0.95, 30, 5, 1, true);
    // えだ（左の 花・右の 花・つぼみ）
    stalk(ctx, [[0, 26], [-8, 12], [-15, -2], [-18, -10]], [3.4, 3, 2.8, 3], stemFill, stemEdge, 0.45, 22);
    stalk(ctx, [[1, 34], [12, 20], [19, 6], [21, -3]], [3.2, 2.9, 2.7, 2.9], stemFill, stemEdge, 0.45, 22);
    stalk(ctx, [[-3, 16], [2, 4], [3, -8], [2, -14]], [2.4, 2.1, 1.9, 1.9], stemFill, stemEdge, 0.4, 18);
    stalk(ctx, [[0, G], [1, 40], [0, 26]], [4.6, 4.4, 4], stemFill, stemEdge, 0.5, 14);
    // 手前の は
    pinnateLeaf(ctx, [1, 44], 0.12, 44, 7, 1);
    pinnateLeaf(ctx, [0, 40], PI - 0.08, 46, 7, -1);
    pinnateLeaf(ctx, [-9, 12], PI + 0.3, 36, 6, -1);
    pinnateLeaf(ctx, [14, 18], -0.2, 36, 6, 1);
    // つぼみ（みどりの つつの 先に オレンジが のぞく）
    const bx = 2, by = -14;
    shape(ctx, [[bx - 2.6, by - 8], [bx - 1, by - 11.4], [bx + 1.4, by - 11.8], [bx + 3, by - 8]], '#f08a18', 'rgba(150,62,8,0.85)', 0.35);
    shape(ctx, [[bx - 1.4, by + 0.8], [bx - 3.6, by - 3], [bx - 3.4, by - 7.4], [bx - 2, by - 9, 1], [bx - 0.6, by - 7.6], [bx + 0.4, by - 9.4, 1], [bx + 1.6, by - 7.6], [bx + 3, by - 8.8, 1], [bx + 4, by - 6.6], [bx + 4, by - 2.6], [bx + 1.8, by + 0.8]],
      lgrad(ctx, bx - 3.6, 0, bx + 4, 0, ['#8ec062', '#4f8a3a']), '#2a5424', 0.4);
    lines(ctx, [[[bx - 1.4, by - 0.6], [bx - 1.8, by - 7]], [[bx + 0.6, by - 0.4], [bx + 0.6, by - 7.4]], [[bx + 2.4, by - 0.8], [bx + 2.8, by - 6.8]]], 'rgba(36,74,30,0.45)', 0.35);
    // 花 2つ
    marigoldHead(ctx, 21, -22, 20, 5);
    marigoldHead(ctx, -18, -30, 22, 3);
  },
};

// ---------- スズラン ----------
// はばの ひろい は 2まい（たての すじ。つけねで だきあう）と、弓なりに まがる 花の くき 1本。
// しろい すずの 形の 小さな 花が かたがわに たれて ならぶ（ふちが 6つに 小さく そりかえる。先の ほうは つぼみ）
function bellFlower(ctx, x, y, w, h, tiltA) {
  const P = (pts) => place(pts, x, y, tiltA);
  const out = P([[0, 0], [-w * 0.3, h * 0.08], [-w * 0.5, h * 0.42], [-w * 0.52, h * 0.78], [-w * 0.66, h * 0.98, 1], [-w * 0.34, h * 0.88], [-w * 0.2, h * 1.04, 1], [0, h * 0.9],
    [w * 0.2, h * 1.04, 1], [w * 0.34, h * 0.88], [w * 0.66, h * 0.98, 1], [w * 0.52, h * 0.78], [w * 0.5, h * 0.42], [w * 0.3, h * 0.08]]);
  const [[ax, ay], [bx, by]] = P([[-w * 0.5, 0], [w * 0.6, 0]]);
  shape(ctx, out, lgrad(ctx, ax, ay, bx, by, ['#ffffff', '#fbfcf6', '#dfe6d6']), 'rgba(108,128,104,0.95)', 0.45);
  // まるみの かげと ふちの そりかえり
  stroke(ctx, P([[w * 0.2, h * 0.2], [w * 0.3, h * 0.5], [w * 0.28, h * 0.74]]), 'rgba(150,168,146,0.45)', w * 0.1);
  stroke(ctx, P([[-w * 0.46, h * 0.8], [0, h * 0.74], [w * 0.46, h * 0.8]]), 'rgba(130,150,126,0.5)', 0.4);
}
const lilyOfValley = {
  group: 'asparagus', level: 2, similar: ['hyacinth', 'narcissus', 'mothOrchid'],
  box: [-52, -58, 50, 56],
  draw(ctx) {
    const G = 50;
    soilShadow(ctx, -20, 22, G + 2, 3);
    const veinsOf = (L, list, col) => lines(ctx, list.map((v) => [0.04, 0.2, 0.4, 0.6, 0.8, 0.96].map((t) => L.at(t, v))), col, 0.45);
    const o = { pos: 0.5, veins: 0, edge: '#2a5424', vein: 'rgba(214,236,180,0.7)', veinW: 0.8, round: 0.9 };
    // 左の は（むこうがわ。すこし こい）
    const L1 = leaf(ctx, -2, G - 1, -PI / 2 - 0.52, 86, 34, { ...o, bend: -0.1, fill: ['#4a8a3a', '#5a9a40', '#6aa84a'] });
    veinsOf(L1, [-0.78, -0.56, -0.32, 0.32, 0.56, 0.78], 'rgba(30,70,28,0.28)');
    // 右の は（手前。花の うしろに なる）
    const L2 = leaf(ctx, 2, G - 1, -PI / 2 + 0.4, 96, 40, { ...o, bend: 0.08, fill: ['#84bc58', '#62a444', '#4a8c3a'] });
    veinsOf(L2, [-0.8, -0.6, -0.4, -0.2, 0.2, 0.4, 0.6, 0.8], 'rgba(30,70,28,0.26)');
    // つけねを つつむ うすい さや（小さく）
    shape(ctx, [[-4.4, G], [-5.2, G - 6], [-3, G - 12], [0.4, G - 14.6, 1], [3.8, G - 11], [5.4, G - 5], [4.4, G]], lgrad(ctx, -5, 0, 5, 0, ['#d4d8b8', '#aab48c']), '#6a7a50', 0.4);
    lines(ctx, [[[-2, G - 2], [-1.8, G - 10]], [[1.6, G - 2], [1.6, G - 11]]], 'rgba(90,104,66,0.4)', 0.35);
    // 花の くき（ねもとから 立ち、右へ 弓なり）
    const N = 44;
    const S = stalk(ctx, [[0.6, G - 10], [-1.4, 14], [-1, -14], [5, -36], [17, -50], [32, -54], [44, -48]], [2.4, 2.3, 2.1, 1.8, 1.5, 1.2, 0.8], ['#b4d88a', '#7cae54'], '#3a6a30', 0.4, N);
    // すずの 花: くきの 上を 先へ むかって 8つ ＋ 先の つぼみ 2つ。みじかい えで 下へ たれる（大きく 描く: 見分けポイント）
    const bells = [[0.36, 13.4], [0.45, 13], [0.535, 12.4], [0.615, 11.6], [0.69, 10.6], [0.76, 9.6], [0.825, 8.4], [0.88, 7.2]];
    bells.forEach(([t, w], i) => {
      const [x, y] = S.c[Math.round(t * (N - 1))];
      const dx = (i % 2 ? 2 : -1.4) + (i < 3 ? 3.4 - i : 0);
      const len = 6 - i * 0.36 + (i % 2) * 1.6;
      const bx = x + dx, by = y + len;
      stroke(ctx, [[x, y], [x + dx * 0.3, y + len * 0.55], [bx, by]], '#6a9a4a', 0.8);
      bellFlower(ctx, bx, by, w, w * 0.92, (i % 2 ? -0.16 : 0.12));
    });
    // つぼみ（先。小さな しろい たま）
    for (const [t, r] of [[0.93, 2.3], [0.975, 1.8]]) {
      const [x, y] = S.c[Math.round(t * (N - 1))];
      stroke(ctx, [[x, y], [x + 0.6, y + 2.8]], '#6a9a4a', 0.6);
      shape(ctx, [[x + 0.6 - r, y + 2.8 + r * 0.6], [x + 0.6, y + 2.8 - r * 0.2], [x + 0.6 + r, y + 2.8 + r * 0.6], [x + 0.6, y + 2.8 + r * 2]], '#f4f8ea', 'rgba(108,128,104,0.95)', 0.4);
    }
  },
};

// ---------- ヒヤシンス ----------
// ふとい くきに ピンクの 小さな 花が つつの 形に びっしり。花は 6まいの 花びらが ほしの 形に ひらき、先が そりかえる（まんなかに こい すじ）。
// はは ふとく あつく、つやが あり、みぞが ある。ねもとに きゅうこん（むらさきがかった ちゃいろの うすい かわ）
const hyacinth = {
  group: 'asparagus', level: 2, similar: ['lilyOfValley', 'tulip', 'lavender', 'waterHyacinth'],
  box: [-42, -64, 42, 58],
  draw(ctx) {
    const G = 50;
    soilShadow(ctx, -22, 22, G + 3, 3);
    const rnd = seeded(63);
    const lf = ['#7cbc56', '#5aa040', '#3f8234'];
    const le = '#285422';
    const strap = (pts, w, far) => {
      const S = blade(ctx, pts, w, far ? ['#4f9040', '#3f7c34'] : lf, le, null, 30);
      // みぞ（まんなかの こい 線）と つや（かたがわの あかるい 線）
      stroke(ctx, S.c.slice(2, 26), 'rgba(30,80,30,0.35)', 1);
      stroke(ctx, S.c.slice(3, 24).map(([x, y], i) => [x + (S.up[i + 3][0] - x) * 0.55, y + (S.up[i + 3][1] - y) * 0.55]), 'rgba(236,252,210,0.5)', 0.9);
      return S;
    };
    // むこうの は
    strap([[-3, G - 8], [-12, 20], [-20, -4], [-24, -20]], [9, 10, 9, 6, 2], true);
    strap([[3, G - 8], [10, 16], [16, -10], [18, -26]], [9, 10, 9, 6, 2], true);
    // きゅうこんの あたま（土から 出た ところ）
    const bulb = [[-15, G + 2], [-15.6, G - 5], [-11, G - 11], [-5, G - 14], [0, G - 15], [5, G - 14], [11, G - 11], [15.6, G - 5], [15, G + 2]];
    shape(ctx, bulb, lgrad(ctx, -15, 0, 15, 0, ['#b48a9c', '#8e6078', '#6a4258']), '#4a2c3c', 0.5);
    within(ctx, bulb, () => lines(ctx, [-11, -6.4, -2, 2.6, 7, 11.4].map((x) => [[x, G + 2], [x * 0.78, G - 6], [x * 0.3, G - 14]]), 'rgba(70,40,56,0.4)', 0.45));
    // 花の くき（ふとく みずみずしい）
    stalk(ctx, [[0, G - 12], [0.6, 16], [0, -8]], [7.4, 6.8, 6.2], ['#c4e09a', '#8ab860'], '#3f6a30', 0.5, 14);
    // 手前の は
    strap([[-5, G - 9], [-18, 26], [-30, 8], [-38, -2]], [10, 11.4, 10, 7, 2.4]);
    strap([[5, G - 9], [17, 26], [30, 6], [38, -6]], [10, 11.4, 10, 7, 2.4]);
    strap([[-1, G - 10], [-7, 24], [-9, 6], [-8, -4]], [10, 11, 9.4, 6.4, 2.2]);

    // ---- 花の ほ（つつ形。上は すこし ほそい）: はば 32、y = -60〜2
    const top = -55, bot = 0;
    const halfW = (y) => 15.5 * Math.sin(PI * (0.16 + 0.78 * ((y - top) / (bot - top)))) ** 0.5;
    // 下地（花の あいだから 見える こい ピンクと くき）
    const core = [];
    for (let i = 0; i <= 12; i++) { const y = top + ((bot - top) * i) / 12; core.push([-halfW(y) * 0.82, y]); }
    for (let i = 12; i >= 0; i--) { const y = top + ((bot - top) * i) / 12; core.push([halfW(y) * 0.82, y]); }
    shape(ctx, core, '#c44a80', null);
    // ほしの 形の 花: はしの れつ（よこむき＝ほそく つぶれる）→ まんなかの れつ（正面）
    const star = (x, y, r, rot, sq, tilt) => ringOf(x, y, 6, () => petalPts(r, r * 0.5, { pos: 0.46, tip: 1, base: 0.7 }), { rot, squash: sq, tilt, r0: r * 0.12 }).map((p) => p.pts);
    const flowers = [];
    for (let row = 0; row < 9; row++) {
      const y = top + 5 + row * 6.3;
      const hw = halfW(y);
      const cols = row % 2 ? [-1, -0.34, 0.34, 1] : [-0.76, 0, 0.76];
      for (const u of cols) {
        const edgeish = Math.abs(u) > 0.7;
        flowers.push({ x: u * hw * 0.98 + (rnd() - 0.5) * 1.2, y: y + (rnd() - 0.5) * 1.6 + Math.abs(u) * 1.2, r: (edgeish ? 6.6 : 7.4) * (0.94 + rnd() * 0.12), rot: rnd() * 1, sq: edgeish ? 0.56 : 0.92, tilt: edgeish ? PI / 2 + u * 0.25 : (rnd() - 0.5) * 0.5, z: -Math.abs(u), tone: Math.floor(rnd() * 3) });
      }
    }
    flowers.sort((a, b) => a.z - b.z);
    const tones = ['#f4a6c8', '#f08cb8', '#f7b8d4'];
    const mids = [];
    const eyes = [];
    // かさなりの じゅんを まもる ため、奥（はし）→ 手前（まんなか）の 2だんに 分けて まとめて ぬる
    for (const zPass of [0, 1]) {
      for (let tone = 0; tone < 3; tone++) {
        const polys = [];
        for (const f of flowers) {
          if ((Math.abs(f.z) > 0.5 ? 0 : 1) !== zPass || f.tone !== tone) continue;
          polys.push(...star(f.x, f.y, f.r, f.rot, f.sq, f.tilt));
        }
        if (polys.length) multi(ctx, polys, tones[tone], 'rgba(176,52,110,0.85)', 0.35);
      }
    }
    for (const f of flowers) {
      for (let i = 0; i < 6; i++) {
        const a = f.rot + (i / 6) * TAU;
        mids.push(tiltPts([[f.x + Math.cos(a) * f.r * 0.2, f.y + Math.sin(a) * f.r * 0.2], [f.x + Math.cos(a) * f.r * 0.86, f.y + Math.sin(a) * f.r * 0.86]], f.x, f.y, f.sq, f.tilt));
      }
      eyes.push([f.x, f.y, f.r * 0.13]);
    }
    lines(ctx, mids, 'rgba(200,60,120,0.55)', 0.4);
    spots(ctx, eyes, 0.9, '#b83a74');
    // 先の つぼみ（まだ ひらかない。みどりがかった ピンク）
    const buds = [[-4.4, top + 1, -1.9], [0, top - 2.6, -PI / 2], [4.4, top + 1, -1.2], [-1.6, top + 2.4, -1.7], [2.4, top + 2.6, -1.4]];
    multi(ctx, buds.map(([x, y, a]) => place([[0, -1.3], [3, -1.9], [5.6, -1], [6.4, 0], [5.6, 1], [3, 1.9], [0, 1.3]], x, y, a)), '#e69ab8', 'rgba(150,60,100,0.85)', 0.35);
  },
};

// ---------- サルビア ----------
// 四角い くきに、たまごがたで ふちが ぎざぎざの はが 2まいずつ むかいあう。上に まっかな 花の ほ:
// 花は 長い 赤い つつ。それを つつむ がくも 赤い（花が おちた あとも 赤い がくが のこる）。花は だんに なって つく
// 花 1つ。(x, y) = つけね、ang = むき、s = 大きさ、open = 花びら（つつ）が 出て いるか、flip = 上下
function salviaFlower(ctx, x, y, ang, s, open, flip) {
  const P = (pts) => place(pts, x, y, ang, s, s * flip);
  const edge = '#7a0e0e';
  if (open) {
    // 花びらの つつ（先は 上が かぶと形に のび、下は みじかい）
    const tube = P([[5, -1.5], [13, -2], [19, -2.9], [24.6, -4, 1], [26.4, -1.8], [23.6, 0.6], [24.4, 2.8, 1], [21, 2.7], [13, 1.9], [5, 1.5]]);
    const [a, b] = P([[14, -3], [14, 3]]);
    shape(ctx, tube, lgrad(ctx, a[0], a[1], b[0], b[1], ['#f8503a', '#ea2c1e', '#c41a14']), edge, 0.4);
    stroke(ctx, P([[23.4, 0.4], [20.6, 0.2]]), 'rgba(110,10,10,0.7)', 0.35);
  }
  // がく（つりがね形。先が 3つに とがる。たての すじ）
  const cal = P([[0, -1.3], [3, -2.9], [7.4, -3.9], [10.4, -5.2, 1], [9.4, -1.6], [10.6, 0.4, 1], [9.2, 1.8], [10, 4.4, 1], [7, 3.5], [3, 2.7], [0, 1.3]]);
  const [c, d] = P([[5, -4], [5, 4]]);
  shape(ctx, cal, lgrad(ctx, c[0], c[1], d[0], d[1], ['#e2382a', '#cc2018', '#a81410']), edge, 0.4);
  lines(ctx, [P([[1.4, -0.9], [8.6, -2.6]]), P([[1.4, 0.7], [8.4, 1.4]])], 'rgba(100,8,8,0.5)', 0.3);
}
const salvia = {
  group: 'sage', level: 3, similar: ['lavender', 'balsam'],
  box: [-40, -66, 40, 58],
  draw(ctx) {
    const G = 52;
    soilShadow(ctx, -18, 20, G + 2, 2.8);
    const o = (far) => ({ teeth: 8, depth: 0.13, pos: 0.4, veins: 5, fill: far ? ['#4a8438', '#3f7632'] : ['#7ab552', '#5a9a40', '#417a32'], edge: '#2a5424' });
    const pair = (y, len, a, far = false) => {
      for (const sg of [-1, 1]) {
        const root = [sg * 1.4, y];
        const at = along(root, sg > 0 ? -a : PI + a, len * 0.22);
        petiole(ctx, root, at, 1.5);
        leaf(ctx, at[0], at[1], sg > 0 ? -a + 0.12 : PI + a - 0.12, len, len * 0.6, { ...o(far), flip: sg });
      }
    };
    // むこうの は（十字に つくので、1対おきに 手前・むこう）
    pair(31, 20, 0.95, true);
    // くき（四角い: かどの 線が 見える）
    const S = stalk(ctx, [[0.4, G], [0.8, 28], [0.2, 4], [0, -58]], [4, 3.6, 3, 1.6], ['#a4cc7a', '#6a9c4e'], '#34602c', 0.45, 36);
    stroke(ctx, S.c.slice(1, 16), 'rgba(40,90,36,0.45)', 0.4);
    // 花の ほの くきは 赤みが ある
    stroke(ctx, S.c.slice(17, 35), 'rgba(196,40,30,0.75)', 1.6);
    // 手前の は 2対
    pair(41, 30, 0.18);
    pair(20, 34, 0.42);
    // 花の だん（下 → 上へ 小さく）。下の だんは 花が おちて 赤い がく だけ、上は つぼみ
    const whorls = [[6, 1, 0], [-4, 1, 1], [-14, 0.98, 1], [-23.6, 0.92, 1], [-32.4, 0.84, 1], [-40.4, 0.74, 1], [-47.4, 0.62, 0.5], [-53, 0.5, 0], [-57.4, 0.4, 0]];
    const rq = seeded(19);
    whorls.forEach(([y, s, open], i) => {
      // むこうの 花（上むき ぎみ・小さめ）→ 左右の 花。むきと 大きさを 1つずつ すこし かえる（はんこの ように そろえない）
      const mk = (sg, a, sc, op) => salviaFlower(ctx, sg * 0.6, y + (rq() - 0.5) * 1.6, sg > 0 ? -(a + (rq() - 0.5) * 0.3) : PI + a + (rq() - 0.5) * 0.3, sc * (0.9 + rq() * 0.2), op, sg);
      if (i > 0 && i < 7) for (const sg of [-1, 1]) mk(sg, 1.02, s * 0.72, open === 1 && i % 2 === 0);
      // いちばん 下の だん（がく だけ）は 上むきに（まよこに ひらくと ちょうネクタイの 形に 見えた）
      for (const sg of [-1, 1]) mk(sg, i === 0 ? 0.8 : 0.3 + (i % 2) * 0.12, i === 0 ? s * 0.86 : s, open === 1 || (open === 0.5 && sg > 0));
      // だんの つけねの 小さな 赤い は（ほう）
      shape(ctx, [[-2.4 * s, y + 1], [0, y - 2.6 * s, 1], [2.4 * s, y + 1], [0, y + 2.2 * s]], '#c82a1e', '#7a0e0e', 0.3);
    });
    // てっぺんの つぼみ
    shape(ctx, [[-1.6, -59], [0, -64.4, 1], [1.6, -59], [0, -57.6]], '#d8301f', '#7a0e0e', 0.3);
  },
};

export const SPECIES = {
  roseFlower,
  carnation,
  chrysanthemum,
  easterLily,
  marigold,
  lilyOfValley,
  hyacinth,
  salvia,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  roseFlower: [[-1, -40], [5, 24], [28, 26]],
  carnation: [[-22, -46], [-2.6, -22], [-22, 16]],
  chrysanthemum: [[-22, -44], [6, -36], [24, 20]],
  easterLily: [[-30, -24], [-42, -40], [-18, 20]],
  marigold: [[-18, -34], [-18, -14], [30, 40]],
  lilyOfValley: [[10, -32], [24, -42], [-20, 0]],
  hyacinth: [[0, -30], [-12, -40], [-28, 14]],
  salvia: [[18, -19], [7, -7], [20, 37]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
