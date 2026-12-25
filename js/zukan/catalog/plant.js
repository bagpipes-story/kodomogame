// catalog/plant.js — しょくぶつの ずかん画（v0.27.0。別冊05 §3）。ずかんだけの なかま（つみきが ない。§5.1）。
// なまえあての かんたん〜おとなと その ずかんで 使う（かんたん＝level 1、ふつう・むずかしい＝level 2 まで、おとな＝ぜんぶ）。
// この ファイルは なかま（GROUPS）・タブ（ORDERS）と、しょくぶつを 描く 共通の 部品（は・くき・花びら）。
// 絵は plant2.js（のはらの くさばな）、plant3.js（かだん・にわの はな）、plant4.js（き）、plant5.js（はたけ・たんぼ）。
// v0.27.1 で 足した 30種は plant6.js（のはら）、plant7.js（かだん・にわ）、plant8.js（き）、plant9.js（はたけ・たんぼ）。
// v0.43.0 で 足した 20種は plant10.js（ふしぎな しょくぶつ）、plant11.js（のはら・かだん・にわ）、plant12.js（くだもの）、plant13.js（はたけ・たんぼ）。
// v0.45.0 で 足した 20種は plant14.js（やさい）、plant15.js（つるの 実と レモン）、plant16.js（木の 実・バオバブ・モウセンゴケ）、plant17.js（花）。
// v0.46.0 で 足した 20種は plant18.js（はたけ・たんぼ）、plant19.js（木の 実と つるの 実）、plant20.js（木・のはら）、plant21.js（花と ふしぎな しょくぶつ）。
// v0.47.0 で 足した 20種は plant22.js（やさい）、plant23.js（くだものと クルミ）、plant24.js（木と 水辺の ふしぎな しょくぶつ）、plant25.js（花）。
// きまり（ほかの なかまと 同じ ＋ しょくぶつ だけの こと）:
// - かわいさより「その種類だと 見分けられる」こと。見分けポイント（i18n/zukan/plant.js の marks）を 先に 決めて その とおりに 描く
// - 図鑑の 標本画の ように 描く。くさは ねもとから 花までの 1かぶ（はえて いる すがた）、きは 花・は・実の ついた えだ 1本
//   （木 ぜんたいの すがたは どの 木も にて しまうので 描かない。木の 形が 名物の バオバブ・ヤシノキ・モミノキ・ヤナギ・マングローブ・パパイヤと、みきに じかに 実が つく カカオだけは べつ）。背景は 白の まま（空・土の けしきは 描かない。ねもとに うすい かげ だけ）
// - 花は 見分けポイントが 見える むきに（タンポポ・ヒマワリ・サクラは 正面〜ななめ、チューリップ・ヒガンバナは 横から）。
//   花びらの 数・形（先が われる／まるい／とがる）、はの 形（ぎざぎざ・きれこみ・つきかた）、実の 形を 実物どおりに
// - は・花びら・くきは つけねで かならず つながる（うかせない）。はや 花びらは 1まいずつ 形・大きさ・むきを すこし かえる（はんこの ように ならべない）
// - 色は 実物の 色。花の 色が いろいろ ある 種類は いちばん よく 見る 色に する（チューリップ＝赤、アサガオ＝青むらさき、アジサイ＝青）
// - ctx.rotate は 使わない（テストの にせキャンバスは 点の 位置で はこを はかる）。むきは place() で 点を まわして きめる

import { PI, shape, stroke, within, lgrad, snake } from '../draw.js';

// GROUPS = タブの 中の 見出し（科。同じ 科が 2つの タブに 分かれる ときは key を 分ける）、ORDERS = タブ（見つかる 場所）
export const GROUPS = [
  'fieldAster', 'fieldLegume', 'horsetail', 'mustard', 'plantain', 'fieldAmaryllis', 'fieldGrass',
  'lily', 'gardenBindweed', 'gardenAster', 'violet', 'gardenAmaryllis', 'hydrangea', 'balsam',
  'rose', 'camellia', 'ginkgo', 'maple', 'pine', 'beech',
  'cropRose', 'nightshade', 'cropGrass', 'cropBindweed',
  // v0.27.1 で 足した 見出し
  'fieldViolet', 'dayflower', 'dokudami',
  'gardenRose', 'pink', 'asparagus', 'sage',
  'azalea', 'treeLegume', 'olive', 'cypress', 'bamboo', 'persimmon',
  'gourd', 'carrot', 'cropMustard', 'lotus',
  // v0.43.0 で 足した 見出し
  'droseraceae', 'pitcher', 'rafflesia', 'cactus', 'wonderLegume',
  'mallow', 'gardenNightshade', 'iris', 'citrus', 'grape', 'banana', 'pineapple', 'cropLegume', 'onion',
  // v0.45.0
  'primrose', 'spurge', 'bellflower', 'fieldSage', 'arum', 'cropMallow', 'actinidia', 'wonderMallow',
  // v0.46.0
  'cropArum', 'cropCactus', 'mulberry', 'loosestrife', 'akebia', 'palm', 'aralia', 'osmunda', 'cattail',
  'fieldGourd', 'gardenOrchid', 'soapberry', 'mirabilis', 'wonderArum', 'asphodel', 'pickerelweed',
  // v0.47.0
  'cropAsparagus', 'papaya', 'cropAster', 'sumac', 'walnut', 'madder', 'laurel', 'willow', 'gardenLegume',
  'borage', 'amaranth', 'gentianFamily', 'wonderWaterLily', 'greenAlga', 'stiltMangrove', 'birdOfParadise',
];
export const ORDERS = [
  { key: 'field', groups: ['fieldAster', 'fieldLegume', 'horsetail', 'mustard', 'plantain', 'fieldAmaryllis', 'fieldGrass', 'fieldViolet', 'dayflower', 'dokudami', 'fieldSage', 'arum', 'osmunda', 'cattail', 'fieldGourd', 'gentianFamily'] },
  { key: 'garden', groups: ['lily', 'gardenBindweed', 'gardenAster', 'violet', 'gardenAmaryllis', 'hydrangea', 'balsam', 'gardenRose', 'pink', 'asparagus', 'sage', 'mallow', 'gardenNightshade', 'iris', 'primrose', 'spurge', 'bellflower', 'gardenOrchid', 'soapberry', 'mirabilis', 'gardenLegume', 'borage', 'amaranth'] },
  { key: 'tree', groups: ['rose', 'camellia', 'ginkgo', 'maple', 'pine', 'beech', 'azalea', 'treeLegume', 'olive', 'cypress', 'bamboo', 'persimmon', 'citrus', 'mulberry', 'loosestrife', 'akebia', 'palm', 'aralia', 'sumac', 'walnut', 'madder', 'laurel', 'willow'] },
  { key: 'crop', groups: ['cropRose', 'nightshade', 'cropGrass', 'cropBindweed', 'gourd', 'carrot', 'cropMustard', 'lotus', 'grape', 'banana', 'pineapple', 'cropLegume', 'onion', 'cropMallow', 'actinidia', 'cropArum', 'cropCactus', 'cropAsparagus', 'papaya', 'cropAster'] },
  { key: 'wonder', groups: ['droseraceae', 'pitcher', 'rafflesia', 'cactus', 'wonderLegume', 'wonderMallow', 'wonderArum', 'asphodel', 'pickerelweed', 'wonderWaterLily', 'greenAlga', 'stiltMangrove', 'birdOfParadise'] },
];

export const SPECIES = {};

// ---------- しょくぶつを 描く 部品 ----------

export const TAU = PI * 2;

// 点の ならびを (x, y) に おき、ang だけ まわす（s = 大きさ、sy = たての 大きさ）。角の しるし（3つめ）は のこす
export function place(pts, x, y, ang = 0, s = 1, sy = s) {
  const c = Math.cos(ang);
  const sn = Math.sin(ang);
  return pts.map((p) => {
    const px = p[0] * s;
    const py = p[1] * sy;
    const q = [x + px * c - py * sn, y + px * sn + py * c];
    if (p.length > 2) q.push(p[2]);
    return q;
  });
}

// ななめから 見た 花（まるい 面を たおす）: (cx, cy) を 中心に たてを squash ばいに つぶし、tilt だけ まわす
export function tiltPts(pts, cx, cy, squash = 1, tilt = 0) {
  const c = Math.cos(tilt);
  const sn = Math.sin(tilt);
  return pts.map((p) => {
    const dx = p[0] - cx;
    const dy = (p[1] - cy) * squash;
    const q = [cx + dx * c - dy * sn, cy + dx * sn + dy * c];
    if (p.length > 2) q.push(p[2]);
    return q;
  });
}

// はの 形（つけね (0,0) → 先 (len, bend*len)。w = いちばん ひろい はば）。
// pos = いちばん ひろい 所（0〜1）、teeth = かたがわの ぎざぎざの 数（0 = なし）、depth = ぎざぎざの ふかさ、
// tip = 1 で 先を とがらせる、heart = つけねの ハートの くぼみ（0〜0.3）、bend = はの そり
// 返す: { outline, mid（まんなかの 線）, at(t, v)（t = つけね→先、v = -1〜1 で はの 中の 点） }
export function leafPts(len, w, { pos = 0.42, teeth = 0, depth = 0.1, tip = 1, heart = 0, bend = 0, n = 12, round = 1 } = {}) {
  const prof = (t) => {
    const a = t < pos ? t / pos : (1 - t) / (1 - pos);
    return Math.sin((Math.max(0, Math.min(1, a)) * PI) / 2) ** (t < pos ? 0.75 * round : 1.1 * round);
  };
  const yMid = (t) => bend * len * t * t;
  const half = (t) => (w / 2) * prof(t);
  const side = (sg) => {
    const out = [];
    if (teeth > 0) {
      for (let k = 0; k < teeth; k++) {
        const t0 = 0.08 + (k / teeth) * 0.88;
        const t1 = t0 + (0.55 / teeth) * 0.88;
        out.push([len * t0, yMid(t0) + sg * half(t0) * (1 - depth), 1]);
        out.push([len * (t1 + 0.012), yMid(t1) + sg * half(t1), 1]);
      }
    } else {
      for (let i = 1; i < n; i++) {
        const t = i / n;
        out.push([len * t, yMid(t) + sg * half(t)]);
      }
    }
    return out;
  };
  const up = side(-1);
  const down = side(1).reverse();
  const base = heart > 0
    ? [[-heart * len * 0.6, -w * 0.3], [len * 0.02, 0, 1], [-heart * len * 0.6, w * 0.3]]
    : [[0, 0, 1]];
  const tipPt = tip ? [len, yMid(1), 1] : [len, yMid(1)];
  // じゅん: つけね（下がわ）→ 上がわ → 先 → 下がわ
  const outline = heart > 0 ? [base[1], base[0], ...up, tipPt, ...down, base[2]] : [base[0], ...up, tipPt, ...down];
  const mid = [];
  for (let i = 0; i <= 8; i++) mid.push([len * (i / 8), yMid(i / 8)]);
  return { outline, mid, at: (t, v) => [len * t, yMid(t) + v * half(t)] };
}

// はを 1まい 描く。(x, y) = つけね、ang = むき。fill = [あかるい, ふつう, くらい]（はの はばの 方向に かわる）
// veins = よこの 脈の 対の 数。返す: { out（りんかく）, tip, at(t, v) }
export function leaf(ctx, x, y, ang, len, w, o = {}) {
  const { fill = ['#7ab552', '#5a9a40', '#417a32'], edge = '#2f5a26', vein = 'rgba(226,242,196,0.6)', veins = 5, veinW = 0.55, edgeW = 0.5, flip = 1 } = o;
  const L = leafPts(len, w, o);
  const P = (pts) => place(pts, x, y, ang, 1, flip);
  const out = P(L.outline);
  const [[ax, ay], [bx, by]] = P([[len * 0.5, -w * 0.5], [len * 0.5, w * 0.5]]);
  shape(ctx, out, Array.isArray(fill) ? lgrad(ctx, ax, ay, bx, by, fill) : fill, edge, edgeW);
  if (vein) {
    within(ctx, out, () => {
      stroke(ctx, P(L.mid), vein, veinW);
      for (let i = 1; i <= veins; i++) {
        const t = (i / (veins + 1)) * 0.84 + 0.04;
        for (const sg of [-1, 1]) stroke(ctx, P([L.at(t, 0), L.at(t + 0.09, sg * 0.5), L.at(Math.min(0.98, t + 0.2), sg * 0.96)]), vein, veinW * 0.6);
      }
    });
  }
  return { out, tip: P([[len, L.mid[8][1]]])[0], at: (t, v) => P([L.at(t, v)])[0] };
}

// くき・えだ・つる（芯の 点と 太さから）。fill = 色 か [左がわ, 右がわ] の グラデーション。返す: snake の 結果（c = 芯の 点）
export function stalk(ctx, pts, widths, fill = '#6a9a48', edge = '#3a6230', edgeW = 0.45, n = 32) {
  const S = snake(pts, widths, n);
  let style = fill;
  if (Array.isArray(fill)) {
    const [x0, y0] = S.up[n >> 1];
    const [x1, y1] = S.down[n >> 1];
    style = lgrad(ctx, x0, y0, x1, y1, fill);
  }
  shape(ctx, S.outline, style, edge, edgeW);
  return S;
}

// 花びらの 形（つけね (0,0) → 先 (len,0)）。pos = いちばん ひろい 所、notch = 先の われめの ふかさ（0〜0.3。サクラ）、
// tip = 1 で 先を とがらせる、base = つけねの はば（w に たいする わりあい）
export function petalPts(len, w, { pos = 0.62, notch = 0, tip = 0, base = 0.16 } = {}) {
  const h = w / 2;
  const up = [[0, -h * base], [len * pos * 0.45, -h * 0.72], [len * pos, -h], [len * (pos + (1 - pos) * 0.62), -h * 0.74]];
  const end = notch > 0
    ? [[len * 0.985, -h * 0.26], [len * (1 - notch), 0, 1], [len * 0.985, h * 0.26]]
    : tip ? [[len, 0, 1]] : [[len * 0.99, -h * 0.22], [len, 0], [len * 0.99, h * 0.22]];
  const down = up.map(([x, y]) => [x, -y]).reverse();
  return [...up, ...end, ...down];
}

// 花びらを わに ならべて 描く。n = まい数、len・w = 花びらの 長さ・はば（数 か (i) => 数）、rot = 1まいめの むき、
// squash・tilt = ななめから 見た つぶれと かたむき、r0 = 中心から つけね までの きょり、
// fill = 色 か (i, pts, a) => 色、jitter = むきの ばらつき（seed つき）。むこうがわ（上）から 手前の じゅんに 描く。
// 返す: 花びらごとの 点の ならび
export function petals(ctx, cx, cy, n, len, w, { rot = 0, squash = 1, tilt = 0, r0 = 0, fill = '#fff', edge = null, edgeW = 0.4, opts = {}, jitter = 0, rnd = null, vein = null } = {}) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU + (rnd && jitter ? (rnd() - 0.5) * jitter : 0);
    const l = typeof len === 'function' ? len(i) : len;
    const ww = typeof w === 'function' ? w(i) : w;
    const local = place(petalPts(l, ww, opts), cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, a);
    const pts = tiltPts(local, cx, cy, squash, tilt);
    const mid = tiltPts(place([[l * 0.12, 0], [l * 0.8, 0]], cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, a), cx, cy, squash, tilt);
    list.push({ i, a, pts, mid, depth: Math.sin(a) * squash });
  }
  // squash < 1 の とき、上（むこう）の 花びらを 先に
  const order = squash < 1 ? list.slice().sort((p, q) => p.depth - q.depth) : list;
  for (const p of order) {
    shape(ctx, p.pts, typeof fill === 'function' ? fill(p.i, p.pts, p.a) : fill, edge, edgeW);
    if (vein) stroke(ctx, p.mid, vein, 0.35);
  }
  return list.map((p) => p.pts);
}

// ねもとの うすい かげ（じめんに はえて いる ことを しめす。土は 描かない）
export function soilShadow(ctx, x0, x1, y, h = 2.2) {
  const pts = [];
  const cx = (x0 + x1) / 2;
  const rx = (x1 - x0) / 2;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    pts.push([cx + Math.cos(a) * rx, y + Math.sin(a) * h]);
  }
  shape(ctx, pts, 'rgba(70,58,44,0.13)');
}
