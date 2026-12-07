// catalog/bird9.js — とりの ずかん画 その8（v0.22.2）: あしの 長い とり・走る とり 8種。
// コウノトリ・ナベヅル・ホオジロカンムリヅル・クロツラヘラサギ・ショウジョウトキ・タゲリ・エミュー・ヘビクイワシ。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。OKを もらった bird5.js（タンチョウ・トキ・コチドリ）と bird6.js（ヒクイドリ）の 作り方を もとに、数字と 色を 変えて 組んだ:
//   かげ → あし（すね → かかとの ふし → ふしょ。かかとは うしろへ むく）→ しっぽ → からだ（blob・patch・volume・ふち）→ つばさ（foldedWing）→ かざり羽 → くちばし・目

import {
  ell, shape, stroke, disc, within, lgrad, limb, seeded, resample, sprinkle, furFlow, volume, snake, blob,
} from '../draw.js';
import {
  frame, feather, patch, tube, foldedWing, tailFan, beak, shank, groundFoot, shadowAt, birdEye,
} from './bird.js';

// ---------- 部品（この ファイルだけ） ----------

// くびの 芯（[x, y, 太さ] の 列）を blob の つつに する。太さを 1つずつ 変えるので、くびが 同じ 太さの くだに ならない
function neckParts(spine) {
  const out = [];
  for (let i = 0; i < spine.length - 1; i++) {
    const a = spine[i];
    const b = spine[i + 1];
    out.push({ c: [a[0], a[1], a[2], b[0], b[1], b[2]], k: 1.6 });
  }
  return out;
}

// 長い あし 1本（アオサギと 同じ 組み方）: すね（hip → heel）→ かかとの ふし → ふしょ（heel → foot）→ ゆび。
// w = ふしょの 太さ。toe = ゆびの 色（コサギは きいろ）。web = true で 水かきの 足（フラミンゴ）
function longLeg(ctx, hip, heel, foot, w, col, edge, { toe = col, toeEdge = edge, size = 11, rings = 9, web = false, toes = true, tibia = 1.55, hallux = true } = {}) {
  shank(ctx, hip, heel, w * tibia, w, col, edge, { rings: 0 });
  disc(ctx, heel[0] + 0.2, heel[1] + 0.8, w * 0.78, col, edge, 0.35);
  shank(ctx, [heel[0], heel[1] + 1.4], foot, w * 1.03, w * 0.9, col, edge, { rings });
  if (!toes) return;
  if (web) webFoot(ctx, foot[0], foot[1] + 0.6, size, toe, toeEdge);
  else groundFoot(ctx, foot[0], foot[1] + 0.6, size, toe, toeEdge, { w: w * 0.74, hallux });
}

// まっすぐな 短剣形の くちばし（サギ・ツル）。(bx, by) = ねもとの まんなか、len = 長さ、depth = ねもとの ふかさ、drop = 先が 下がる 量。
// tip = [どこから（0〜1）, 色] で 先だけ 色を かえる（チュウサギの くろい 先）。合わせめの 線は まっすぐ（口は とじる）
function dagger(ctx, bx, by, len, depth, colU, colL, edge, { drop = len * 0.1, tip = null, gape = null, nostril = true } = {}) {
  const tx = bx - len;
  const ty = by + drop;
  const h = depth / 2;
  const mid = (t, off) => [bx - len * t, by + drop * t + off];
  const upper = [[bx, by - h], mid(0.45, -h * 0.6), [tx, ty, 1], mid(0.45, h * 0.14), [bx, by + h * 0.22]];
  const lower = [[bx, by + h * 0.22], mid(0.45, h * 0.14), [tx, ty, 1], mid(0.45, h * 0.62), [bx, by + h]];
  beak(ctx, upper, lower, colU, colL, edge, { nostril: nostril ? [bx - len * 0.2, by - h * 0.28, Math.max(0.9, len * 0.06), 0.4] : null, gape });
  if (tip) {
    const x = bx - len * tip[0];
    for (const part of [upper, lower]) {
      within(ctx, part, () => shape(ctx, [[x, by - depth], [tx - 2, by - depth], [tx - 2, by + depth * 2], [x - 0.6, by + depth * 2]], tip[1], null));
      shape(ctx, part, null, edge, 0.35);
    }
  }
  return { tx, ty };
}

// 下へ まがる 長い くちばし（トキ）。line = まんなかの 線（口の 合わせめ。ねもと → 先）、w0 → w1 = 太さ。上と 下の くちばしを 分けて ぬる。
// tip = [どこから（0〜1）, 色] で 先だけ 色を かえる
function curvedBill(ctx, line, w0, w1, colU, colL, edge, { tip = null } = {}) {
  const n = line.length;
  const up = [];
  const dn = [];
  for (let i = 0; i < n; i++) {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // 進む むき（左下へ）の 右手がわ ＝ 上
    const nx = (b[1] - a[1]) / l;
    const ny = -(b[0] - a[0]) / l;
    const w = (w0 + ((w1 - w0) * i) / (n - 1)) / 2;
    up.push([line[i][0] + nx * w, line[i][1] + ny * w]);
    dn.push([line[i][0] - nx * w * 0.8, line[i][1] - ny * w * 0.8]);
  }
  const upper = [...up, ...line.slice().reverse()];
  const lower = [...line, ...dn.slice().reverse()];
  shape(ctx, lower, colL, edge, 0.35);
  shape(ctx, upper, colU, edge, 0.35);
  if (tip) {
    const k = Math.floor((n - 1) * tip[0]);
    shape(ctx, [...up.slice(k), ...dn.slice(k).reverse()], tip[1], edge, 0.35);
    stroke(ctx, line.slice(k), edge, 0.3);
  }
}

// 浅い 水（セイタカシギの あしもと）
const water = (ctx, x, y, rx, ry) => {
  shape(ctx, ell(x, y, rx, ry, 30), 'rgba(132,176,204,0.3)', null);
  stroke(ctx, [[x - rx * 0.7, y - ry * 0.2], [x - rx * 0.2, y - ry * 0.5], [x + rx * 0.3, y - ry * 0.3]], 'rgba(255,255,255,0.7)', 0.5);
};


// うろこの ある 太い あし（エミュー。bird6.js の ヒクイドリと 同じ）
function scaledLeg(ctx, a, b, wa, wb, fill, edge, rings = 8) {
  limb(ctx, a, b, wa, wb, fill, edge, 0.45);
  const f = frame(a, b);
  for (let k = 1; k < rings; k++) {
    const u = (f.L * k) / rings;
    const w = (wa + ((wb - wa) * k) / rings) * 0.46;
    stroke(ctx, [f.at(u, -w), f.at(u + 0.6, 0), f.at(u, w)], 'rgba(40,30,24,0.32)', 0.32);
  }
  stroke(ctx, [f.at(0, -wa * 0.2), f.at(f.L, -wb * 0.2)], 'rgba(255,255,255,0.28)', Math.max(0.6, wb * 0.22), false);
}

// 白い とりの 色（つばさの 羽 1まいずつに うすい あおはいいろの ふち。白い カードの 上でも 形が 見える ように）
const WHITE_WING = {
  prim: '#e9edf2', primFringe: 'rgba(140,154,172,0.6)',
  sec: '#eef1f5', secFringe: 'rgba(140,154,172,0.55)',
  tert: '#f4f6f9', tertFringe: 'rgba(150,164,182,0.65)',
  great: '#f7f9fb', greatFringe: 'rgba(156,168,186,0.6)',
  median: '#fafbfc', medianFringe: 'rgba(160,172,190,0.55)',
  lesser: '#fcfcfd', lesserLine: 'rgba(130,144,164,0.3)',
  edge: 'rgba(96,110,130,0.6)',
};
const WHITE = { base: ['#ffffff', '#f6f8fa', '#dde4ec'], shade: 'rgba(132,150,178,0.3)', fur: 'rgba(120,136,160,0.32)', edge: '#66707e', tail: '#eef1f5', tailEdge: 'rgba(96,110,130,0.6)' };

// あしの 長い とりの からだ（bird5.js の 白い サギと 同じ 組み方。色は o.col で 種類ごと）。
// o.parts = blob の 部品、o.legs = あし（むこう → てまえの じゅん）、o.tail / o.wing = しっぽ・つばさの 位置、
// o.under(ctx) = からだより 先に 描く もの、o.paint(body) = 色を 足す ところ、o.plumes(W) = かざり羽。返り値 = からだの りんかく
function wader(ctx, o) {
  const c = o.col ?? WHITE;
  const body = blob(o.parts, { k: o.k ?? 4, step: 0.9 });
  shadowAt(ctx, o.shadow[0], o.shadow[1], o.shadow[2], 2.4);
  for (const L of o.legs) longLeg(ctx, L.hip, L.heel, L.foot, o.legW, L.col, o.legEdge, L);
  if (o.water) water(ctx, ...o.water);
  if (o.tail) tailFan(ctx, o.tail[0], o.tail[1], o.tail[2], 4.4, 3, c.tail, c.tailEdge, { fan: 0.08, tip: 0.6 });
  if (o.under) o.under();
  const [bx, by] = o.center;
  shape(ctx, body, lgrad(ctx, bx - 30, by - 50, bx + 14, by + 20, c.base), null);
  // おなかの 下と ももの かげ（からだの まるみ）
  patch(ctx, body, [[bx - 20, by + 5], [bx - 4, by + 9], [bx + 16, by + 12], [bx + 30, by + 20], [bx + 6, by + 24], [bx - 14, by + 18]], c.shade, 3);
  if (o.paint) o.paint(body);
  within(ctx, body, () => furFlow(ctx, [[bx - 20, by - 2], [bx + 10, by + 6], [bx + 22, by + 18], [bx - 8, by + 18]], 50, 2.8, 0.5, c.fur, o.seed, 0.28));
  volume(ctx, body, { dark: 0.13, wide: 3.6, light: 0.04 });
  shape(ctx, body, null, c.edge, 0.55);
  const W = foldedWing(ctx, o.wing[0], o.wing[1], o.wing[2], o.wingColors ?? WHITE_WING, { nPrim: 4, nSec: 4, primProj: o.primProj ?? 0.16, seed: o.seed + 1, scaleStep: o.wing[2] * 0.25 });
  if (o.plumes) o.plumes(W);
  return body;
}

// ---------- コウノトリ（たんぼに 立つ） ----------
// 資料の 数字: 全長 112cm。くちばしは あたまの 1.5ばいで 太く まっすぐ、先が とがる。くびは からだの 半分 くらい。
// あしは とても 長い（からだの ふかさの 1.2ばい）。しっぽは みじかく つばさに かくれる。
// 色: からだは まっ白。かざきり羽が くろく、たたむと からだの うしろ 3ぶんの1が くろく 見える（タンチョウの ように たれず、まっすぐ うしろへ のびる）。
// くちばしは くろ、目の まわりは あかい はだ、目は うすい きいろがかった 白、あしは あか。
// タンチョウとの ちがい: あたまは 白くて あかい てっぺんが ない・くびが 白くて みじかく 太い・太い くろい くちばし・あかい あし
const STORK_PARTS = [
  { e: [-23, -50, 7.4, 6] },
  ...neckParts([[-20.4, -46, 4.8], [-18.6, -34, 5], [-20.4, -22, 5.6], [-18, -12, 7], [-11, -4, 8.8]]),
  { e: [8, 1, 27, 15, 0.3] },
  { c: [20, 5, 9.4, 37, 14, 3.6] },
  { e: [8, 13, 6.4, 6.4] },
];
const stork = {
  group: 'stork', level: 2, similar: ['crane', 'greatEgret', 'spoonbill'],
  box: [-54, -58, 52, 76],
  draw(ctx) {
    const black = '#1b1c20';
    const red = '#d8412f';
    const body = wader(ctx, {
      parts: STORK_PARTS, center: [8, 1], seed: 2901,
      shadow: [8, 72.4, 28],
      legW: 3.1, legEdge: '#7a1e16',
      legs: [
        { hip: [14, 12], heel: [20.4, 40.6], foot: [19.6, 69], col: '#bc3626', size: 11, rings: 8 },
        { hip: [6, 12], heel: [9.6, 40], foot: [3, 69], col: red, size: 11.6, rings: 8 },
      ],
      tail: [[31, 11], 0.5, 11],
      wing: [[-9, -2], [44, 17], 16.6],
      wingColors: { ...WHITE_WING, prim: black, primFringe: 'rgba(120,126,140,0.5)', sec: black, secFringe: 'rgba(170,176,188,0.7)', tert: black, tertFringe: 'rgba(170,176,188,0.75)' },
      plumes() {
        // くろい かざきり羽（まっすぐ うしろへ。ふちは ぎんいろ）
        for (let k = 4; k >= 0; k--) {
          const a = [13 + k * 2.2, -8 + k * 2.6];
          feather(ctx, a, [a[0] + 32 - k * 1.4, a[1] + 21 + k * 0.6], 5.4, k % 2 ? '#24262b' : black, 'rgba(8,8,10,0.8)', { tip: 0.5, base: 0.7, bend: -1.2, fringe: 'rgba(176,182,194,0.6)', fringeW: 0.45 });
        }
      },
    });
    // 目の まわりの あかい はだ（目の 前から 目の うしろまで）
    patch(ctx, body, [[-30.4, -51.6], [-27, -53.6], [-23.4, -53], [-21.6, -50.6], [-23.4, -48.4], [-27, -48], [-30.4, -48.8]], '#d83a2c', 0.3);
    dagger(ctx, -29.8, -49.4, 20.6, 6.6, lgrad(ctx, -40, -53, -40, -47, ['#3a3a3e', '#151517']), '#232326', '#08080a', { drop: 1.4, gape: [[-29.8, -48.6], [-27.4, -48.4]] });
    birdEye(ctx, -25.4, -50.8, 1.5, { iris: '#f2eed6', pupil: 0.48 });
  },
};

// ---------- ナベヅル（かりとった たんぼに 立つ） ----------
// 資料の 数字: 全長 約100cm（ツルの なかでは 小さい）。くびは からだの 3ぶんの2。くちばしは あたまより すこし 長い。
// あしは 長い（からだの ふかさの 1.2ばい）。内がわの つばさの 羽が たれて しっぽを おおう。
// 色: からだは はいいろがかった くろ。あたまと くびの 上 半分は 白。おでこは くろく、その うしろの てっぺんに 小さな あか。
// くちばしは にぶい きいろがかった オリーブ、目は あかオレンジ、あしは くろっぽい
const HOODED_PARTS = [
  { e: [-23, -60, 6.6, 5] },
  ...neckParts([[-20.6, -56.6, 3.7], [-18.8, -43, 3.9], [-20.6, -29, 4.4], [-20, -16, 5.6], [-11, -5, 8]]),
  { e: [8, 1, 27, 15, 0.28] },
  { c: [20, 5, 9.4, 36, 13, 4] },
  { e: [8, 13, 6.4, 6.4] },
];
const SLATE = { base: ['#787d86', '#5c6068', '#3e4148'], shade: 'rgba(16,18,24,0.3)', fur: 'rgba(20,22,28,0.3)', edge: '#22242a', tail: '#3a3d44', tailEdge: 'rgba(10,10,14,0.7)' };
const hoodedCrane = {
  group: 'crane', level: 3, similar: ['crane', 'greyHeron', 'crownedCrane'],
  box: [-48, -68, 50, 80],
  draw(ctx) {
    const dark = '#33363d';
    const body = wader(ctx, {
      parts: HOODED_PARTS, center: [8, 1], seed: 2911, col: SLATE,
      shadow: [7, 76.4, 28],
      legW: 3, legEdge: '#0e0f12',
      legs: [
        { hip: [14, 12], heel: [20.6, 42], foot: [19, 73], col: '#232529', size: 12 },
        { hip: [6, 12], heel: [9.6, 41.6], foot: [0, 73], col: '#30333a', size: 12 },
      ],
      tail: [[31, 11], 0.5, 11],
      wing: [[-9, -2], [34, 14], 16],
      wingColors: {
        prim: '#25272c', primFringe: 'rgba(110,116,128,0.5)',
        sec: '#2e3036', secFringe: 'rgba(120,126,138,0.55)',
        tert: '#3c3f46', tertFringe: 'rgba(140,146,158,0.6)',
        great: '#52565e', greatFringe: 'rgba(160,166,178,0.6)',
        median: '#5a5e66', medianFringe: 'rgba(166,172,184,0.6)',
        lesser: '#60646c', lesserLine: 'rgba(20,22,28,0.4)',
        edge: 'rgba(12,12,16,0.6)',
      },
      paint(b) {
        // あたまと くびの 上 半分（白）。下の さかいは 羽で ぼかす
        patch(ctx, b, [[-34, -68], [-10, -68], [-10, -38], [-15, -34], [-19, -36.4], [-23, -33], [-30, -38]], '#f7f7f5', 3);
        // おでこ・目の 前（くろ）と てっぺんの 小さな あか
        patch(ctx, b, [[-30, -61], [-27.6, -64], [-24.6, -65], [-24, -62], [-25.6, -59.6], [-29.6, -58.4]], '#1b1c20', 0.3);
        patch(ctx, b, [[-24.8, -65.2], [-21.4, -65.4], [-19.2, -63.8], [-21.4, -63], [-24.4, -63.4]], '#d6281e', 0.25);
      },
      plumes() {
        // たれる 三列かざきり（しっぽを おおう）
        for (let k = 5; k >= 0; k--) {
          const a = [14 + k * 2.2, -7 + k * 2.2];
          feather(ctx, a, [a[0] + 23 - k * 0.6, a[1] + 24 + k * 1.2], 6, k % 2 ? '#3e4148' : dark, 'rgba(8,8,10,0.8)', { tip: 0.6, base: 0.7, bend: -3.2, fringe: 'rgba(130,136,150,0.5)', fringeW: 0.4 });
        }
      },
    });
    dagger(ctx, -29, -59.6, 15.4, 4.6, lgrad(ctx, -36, -62, -36, -58, ['#8e8a58', '#bcb67c']), '#aaa46e', '#4a4630', { drop: 1.6, gape: [[-29, -59], [-26.8, -58.8]] });
    birdEye(ctx, -24.2, -60.6, 1.4, { iris: '#dc5e1c', pupil: 0.5 });
    void body;
  },
};

// ---------- ホオジロカンムリヅル（そうげんに 立つ） ----------
// 資料の 数字: 高さ 約100cm。くちばしは みじかい（あたまより みじかい）。くびは 長い。あしは 長い（からだの ふかさと 同じ くらい）。
// かんむりは あたまと 同じ 高さの まるい おうぎ形（かたい 細い 羽が たくさん）。
// 色: かんむりは きんいろ。おでこと てっぺんは ビロードの ような くろ。ほおは 白い はだで 上が あかい。のどから あかい にくだれ。
// くびは うすい はいいろで 先の とがった 長い 羽。からだは こい はいいろ。つばさは ほとんど 白く、きんいろの かざり羽、くり色の 次列かざきり、くろい 初列かざきり。しっぽは くろ。
// くちばしは はいいろがかった くろ、目は うすい あおはいいろ、あしは くろ
const CROWNED_PARTS = [
  { e: [-22, -58, 6.4, 5.6] },
  ...neckParts([[-19.8, -54, 3.6], [-18.4, -42, 3.8], [-20, -29, 4.4], [-19.4, -16, 5.8], [-11, -5, 8]]),
  { e: [8, 1, 26, 15, 0.3] },
  { c: [20, 5, 9.4, 35, 14, 4] },
  { e: [8, 13, 6.4, 6.4] },
];
const crownedCrane = {
  group: 'crane', level: 2, similar: ['crane', 'hoodedCrane', 'peacock'],
  box: [-44, -80, 48, 76],
  draw(ctx) {
    const gold = '#dcb44a';
    const body = wader(ctx, {
      parts: CROWNED_PARTS, center: [8, 1], seed: 2921,
      col: { base: ['#8a939e', '#66707c', '#48505c'], shade: 'rgba(16,20,28,0.3)', fur: 'rgba(20,24,32,0.3)', edge: '#2a3038', tail: '#1c1c20', tailEdge: 'rgba(6,6,8,0.8)' },
      shadow: [7, 72.4, 27],
      legW: 3, legEdge: '#0e0f12',
      legs: [
        { hip: [14, 12], heel: [20, 40.6], foot: [18.6, 69], col: '#232529', size: 12 },
        { hip: [6, 12], heel: [9.6, 40], foot: [1, 69], col: '#30333a', size: 12 },
      ],
      tail: [[31, 11], 0.5, 12],
      wing: [[-9, -2], [35, 15], 16],
      wingColors: { ...WHITE_WING, prim: '#1c1c20', primFringe: 'rgba(100,100,110,0.5)', sec: '#7c3a22', secFringe: 'rgba(190,120,80,0.6)', tert: '#e2c264', tertFringe: 'rgba(150,110,30,0.6)' },
      under() {
        // かんむり（かたい 細い きんいろの 羽が おうぎ形に ひらく。ねもとは あたまの うしろ上）
        const r = seeded(2923);
        const ox = -18.8;
        const oy = -61.4;
        ctx.beginPath();
        const tips = [];
        for (let k = 0; k < 46; k++) {
          const a = -2.75 + (k / 45) * 2.5 + (r() - 0.5) * 0.05;
          const l = 14.4 + r() * 2.2;
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + Math.cos(a) * l, oy + Math.sin(a) * l);
          tips.push([ox + Math.cos(a) * l, oy + Math.sin(a) * l]);
        }
        ctx.strokeStyle = gold;
        ctx.lineWidth = 0.42;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.beginPath();
        for (let k = 0; k < 46; k += 2) {
          const a = -2.75 + (k / 45) * 2.5;
          ctx.moveTo(ox + Math.cos(a) * 5, oy + Math.sin(a) * 5);
          ctx.lineTo(ox + Math.cos(a) * 13, oy + Math.sin(a) * 13);
        }
        ctx.strokeStyle = 'rgba(150,110,30,0.5)';
        ctx.lineWidth = 0.3;
        ctx.stroke();
        for (const [x, y] of tips) disc(ctx, x, y, 0.42, '#a8822c');
      },
      paint(b) {
        // あたまと くび（うすい はいいろ）
        patch(ctx, b, [[-34, -66], [-8, -66], [-9, -16], [-12, -8], [-21, -7], [-29, -16]], '#bfc6ce', 2);
        // おでこと てっぺん（ビロードの くろ）
        patch(ctx, b, [[-28.6, -58.4], [-27, -62.6], [-22, -64], [-17, -62.6], [-15.6, -60], [-19.6, -60.8], [-24, -60.6], [-27.6, -57.2]], '#17171a', 0.3);
        // ほお（白い はだ。上は あか）
        patch(ctx, b, [[-23.6, -60.4], [-18.4, -60.6], [-15.8, -57.4], [-17.2, -53.6], [-21.6, -52.8], [-24.2, -56]], '#fbfbfa', 0.2);
        patch(ctx, b, [[-23.6, -60.6], [-18.4, -60.8], [-16.6, -58.8], [-22.8, -58.2]], '#d8281e', 0.2);
        within(ctx, b, () => {
          stroke(ctx, [[-24.2, -56], [-21.6, -52.8], [-17.2, -53.6], [-15.8, -57.4]], 'rgba(90,96,106,0.6)', 0.3);
          // くびの 長い 羽の すじ
          furFlow(ctx, [[-25, -50], [-14, -50], [-9, -14], [-22, -8], [-28, -18]], 70, 4, 1.45, 'rgba(110,118,130,0.4)', 2924, 0.3);
        });
      },
      plumes() {
        // きんいろの かざり羽（つばさの うしろに たれる）
        for (let k = 4; k >= 0; k--) {
          const a = [15 + k * 2.2, -7 + k * 2.4];
          feather(ctx, a, [a[0] + 21 - k * 0.6, a[1] + 20 + k * 1.2], 4.4, k % 2 ? '#e8cc74' : gold, 'rgba(120,88,20,0.75)', { tip: 0.3, base: 0.7, bend: -2.6, fringe: 'rgba(250,236,170,0.6)', fringeW: 0.4 });
        }
      },
    });
    // くびの つけねに たれる とがった 羽
    for (let k = 0; k < 7; k++) {
      const a = [-22 + k * 2, -14 + k * 0.5];
      feather(ctx, a, [a[0] + 2.4 + k * 0.5, a[1] + 13 + (k % 2) * 2.4], 2.3, k % 2 ? '#c8ced6' : '#b6bdc6', 'rgba(70,78,90,0.6)', { tip: 0.1, base: 0.7 });
    }
    // のどの あかい にくだれ
    shape(ctx, [[-25.6, -53.2], [-26.8, -48.4], [-24.8, -45.2], [-22.6, -48.2], [-22.8, -52.8]], '#d8281e', '#7a1414', 0.4);
    stroke(ctx, [[-25, -51.6], [-25.4, -48]], 'rgba(255,190,190,0.45)', 0.7);
    dagger(ctx, -27.8, -57.4, 9.6, 4.6, '#3c3e44', '#4a4c52', '#141416', { drop: 1, gape: [[-27.8, -56.8], [-25.8, -56.6]] });
    birdEye(ctx, -24.6, -58.6, 1.3, { iris: '#c8d6e0', pupil: 0.5 });
    void body;
  },
};

// ---------- クロツラヘラサギ（なつ。ひがたの 浅い 水に 立つ） ----------
// 資料の 数字: 全長 74〜82cm。くちばしは あたまの 2.5ばいで 平たく、先が しゃもじの 形に 広がる。くびは 中くらい。あしは 長い（からだの ふかさと 同じ くらい）。
// 色: からだは まっ白。なつは あたまの うしろに きいろっぽい たれる かんむり羽、むねに きいろい 帯。
// くちばしは くろく、かおの くろい はだが 目の まわりまで つづく（ヘラサギは 目が くろの 外）。目は あかっぽい、あしは くろ。
// くちばしは 平たいので、しゃもじの 形が 見える ように すこし 上から 見た 形で 描く
const SPOON_PARTS = [
  { e: [-25, -37, 7, 5.9] },
  ...neckParts([[-22, -33, 4.2], [-21.8, -22, 4.5], [-18, -11, 6.2], [-11, -3, 8.4]]),
  { e: [7, 3, 26, 15.2, 0.3] },
  { c: [20, 7, 9.4, 37, 17, 3.2] },
  { e: [8, 15, 6.4, 6] },
];
const spoonbill = {
  group: 'ibis', level: 3, similar: ['ibis', 'littleEgret', 'stork'],
  box: [-70, -46, 46, 64],
  draw(ctx) {
    const black = '#1c1c1f';
    const body = wader(ctx, {
      parts: SPOON_PARTS, center: [7, 3], seed: 2931,
      shadow: [8, 59.6, 28],
      legW: 2.9, legEdge: '#0a0a0c',
      legs: [
        { hip: [14, 14], heel: [20, 34.6], foot: [20, 57], col: '#1b1c20', size: 11, rings: 7 },
        { hip: [6, 14], heel: [10, 34], foot: [4, 57], col: '#2a2c31', size: 11.6, rings: 7 },
      ],
      water: [8, 58.4, 36, 3.6],
      tail: [[32, 14], 0.56, 13],
      wing: [[-8, 0], [37, 19], 16],
      paint(b) {
        // むねの きいろい 帯
        patch(ctx, b, [[-22.6, -13], [-11, -15], [-7, -6], [-10, 1], [-18, 2], [-23, -5]], 'rgba(238,204,92,0.75)', 3);
      },
    });
    // あたまの うしろの きいろっぽい かんむり羽（細い 羽が 長さを 変えて たれる）
    const lens = [15, 10, 16.4, 11, 13.6, 8.6, 12];
    for (let k = lens.length - 1; k >= 0; k--) {
      const a = [-20.8 + k * 0.5, -41 + k * 1.15];
      const ang = 1.0 - k * 0.035 + (k % 2 ? 0.12 : -0.06);
      feather(ctx, a, [a[0] + Math.cos(ang) * lens[k], a[1] + Math.sin(ang) * lens[k]], 1.6, k % 2 ? '#f6e6a0' : '#eed67c', 'rgba(140,110,40,0.75)', { tip: 0.15, base: 0.6, bend: -0.9 });
    }
    // かお（くろい はだ。目の まわりまで）
    patch(ctx, body, [[-32, -39], [-28.6, -41.2], [-24.6, -40.8], [-22.2, -38.2], [-23, -35.4], [-26.4, -33.6], [-29.6, -32.6], [-32.2, -34]], black, 0.25);
    // くちばし（平たく 長い。先が しゃもじの 形）
    const f = frame([-31.2, -36.4], [-66, -22.6]);
    const prof = [[0, 2.5], [0.12, 1.9], [0.4, 1.6], [0.62, 1.7], [0.76, 2.8], [0.87, 4.3], [0.95, 4.2], [1, 2.6]];
    const bill = [...prof.map(([t, h]) => f.at(f.L * t, -h)), f.at(f.L * 1.025, 0), ...prof.slice().reverse().map(([t, h]) => f.at(f.L * t, h * 0.9))];
    shape(ctx, bill, lgrad(ctx, -50, -36, -46, -24, ['#3e3e42', '#1a1a1d', '#101012']), '#060608', 0.4);
    within(ctx, bill, () => {
      // ねもとの よこの しわ・上の ひかり・しゃもじの ふち
      for (let k = 1; k < 9; k++) stroke(ctx, [f.at(f.L * (0.04 + k * 0.06), -2.6), f.at(f.L * (0.05 + k * 0.06), 2.6)], 'rgba(120,120,128,0.4)', 0.3, false);
      stroke(ctx, [f.at(f.L * 0.04, -1), f.at(f.L * 0.6, -0.8), f.at(f.L * 0.86, -2.6)], 'rgba(200,200,210,0.3)', 0.7);
      shape(ctx, ell(f.at(f.L * 0.89, 0)[0], f.at(f.L * 0.89, 0)[1], 3.2, 2.4, 14), 'rgba(90,90,98,0.35)', null);
    });
    birdEye(ctx, -26.4, -37.8, 1.3, { iris: '#b23a26', pupil: 0.5, rim: 'rgba(236,226,206,0.7)' });
  },
};

// ---------- ショウジョウトキ（ひがたの どろに 立つ） ----------
// 資料の 数字: 全長 56〜61cm。くちばしは あたまの 2.5ばいで 細く、ぜんたいが ゆるく 下へ まがる。くびは 中くらい。あしは からだの ふかさの 0.8ばい。
// 色: くび・つばさ・しっぽまで ぜんしんが あざやかな あか（しょうじょう色）。外がわの 初列かざきり 4まいの 先だけ くろく、たたむと つばさの 先が 小さく くろい。
// くちばしは ももいろがかった あか〜ちゃいろ、かおの はだは ももいろがかった あか、目は くろっぽい、あしは ももいろがかった あか。
// フラミンゴとの ちがい: くびと あしが ずっと みじかく、くちばしが 細い
const SCARLET_PARTS = [
  { e: [-25, -37, 7, 5.9] },
  ...neckParts([[-22, -33, 4.3], [-21.8, -22, 4.6], [-18, -11, 6.4], [-11, -3, 8.6]]),
  { e: [7, 3, 26, 15.6, 0.3] },
  { c: [20, 7, 9.4, 37, 17, 3.2] },
  { e: [8, 15, 6.4, 6] },
];
const scarletIbis = {
  group: 'ibis', level: 2, similar: ['ibis', 'flamingo', 'spoonbill'],
  box: [-60, -46, 46, 56],
  draw(ctx) {
    const legC = '#ea7460';
    const legE = '#8a2c20';
    const body = wader(ctx, {
      parts: SCARLET_PARTS, center: [7, 3], seed: 2941,
      col: { base: ['#f8644a', '#ea3c28', '#c4261a'], shade: 'rgba(110,8,8,0.34)', fur: 'rgba(120,14,10,0.4)', edge: '#7a1810', tail: '#d8301e', tailEdge: 'rgba(110,16,10,0.7)' },
      shadow: [9, 51.6, 27],
      legW: 3, legEdge: legE,
      legs: [
        { hip: [14, 14], heel: [20, 31], foot: [20.6, 48.6], col: '#d0604e', size: 11, rings: 5 },
        { hip: [6, 14], heel: [10.4, 30.6], foot: [5, 48.6], col: legC, size: 11.6, rings: 5 },
      ],
      tail: [[32, 14], 0.56, 13],
      wing: [[-8, 0], [38, 19.6], 16],
      primProj: 0.2,
      // 羽 1まいずつ あかるい あかの ふち（べたの あかい かたまりに しない）。初列かざきりは くろ
      wingColors: {
        prim: '#1c181a', primFringe: 'rgba(110,100,104,0.5)',
        sec: '#cc2a1c', secFringe: 'rgba(255,140,110,0.6)',
        tert: '#d83220', tertFringe: 'rgba(255,150,120,0.65)',
        great: '#e23c26', greatFringe: 'rgba(255,160,130,0.65)',
        median: '#e8442c', medianFringe: 'rgba(255,170,140,0.65)',
        lesser: '#ee4c32', lesserLine: 'rgba(120,16,10,0.45)',
        edge: 'rgba(110,14,8,0.6)',
      },
      paint(b) {
        // むね・くびの あかるい ところと、羽の すじ
        patch(ctx, b, [[-28, -40], [-18, -42], [-12, -20], [-6, -6], [-14, 4], [-22, -6], [-25, -22]], 'rgba(255,124,92,0.4)', 3);
        within(ctx, b, () => furFlow(ctx, [[-27, -34], [-16, -36], [-6, -8], [6, 10], [-10, 18], [-22, 2]], 110, 3.2, (x, y) => 1.3 - (y + 10) * 0.012, 'rgba(130,16,10,0.36)', 2943, 0.3));
      },
    });
    // かお（ももいろがかった あかい はだ）
    patch(ctx, body, [[-32, -39], [-28.8, -41], [-25.4, -40.4], [-24.4, -37.6], [-26.4, -34.6], [-29.6, -33.2], [-32.2, -34.4]], '#f08a76', 0.3);
    curvedBill(ctx, [[-31.4, -36.2], [-36.6, -35.4], [-42, -33.4], [-47, -30], [-51.4, -25.4], [-54.8, -19.8], [-56.6, -15]], 3, 1.1, '#e0a08c', '#c8846e', '#6a3428');
    birdEye(ctx, -27, -37.8, 1.3, { iris: '#241410', pupil: 0.55, rim: 'rgba(60,10,6,0.9)' });
  },
};

// ---------- タゲリ（ふゆの たんぼに 立つ） ----------
// 資料の 数字: 全長 32cm。あたまは まるく、くちばしは みじかい（あたまの 半分）。うしろ上へ のびる 細長い かんむり羽は あたまの 1.5ばい。あしは 中くらい。
// 色: あたまの てっぺんと かんむり羽は くろ。かおは 白く、目を とおる 線と 目の 下に くろい もよう。むねに はばの 広い くろい 帯。
// せなかと つばさは みどりに ひかる くろ、かたに むらさきの つや。おなかは 白。おしりの 下は オレンジがかった ちゃいろ。しっぽは 白くて 先に くろい 帯。
// くちばしは くろ、目は くろっぽい、あしは にぶい ももいろがかった あか
const LAPWING_PARTS = [
  { e: [-18, -13, 8.2, 7.8] },
  { e: [-8, 3, 12.8, 12] },
  { e: [3, 2, 21, 12.6, 0.1] },
  { c: [12, 1, 8.6, 28, 5, 3.8] },
  { e: [2.4, 12, 5, 4] },
];
const lapwing = {
  group: 'plover', level: 3, similar: ['plover', 'sandpiper', 'coot'],
  box: [-36, -36, 46, 36],
  draw(ctx) {
    const black = '#1b1c1c';
    const green = '#2e6c52';
    const legC = '#c87a6c';
    const legE = '#6a3028';
    const body = blob(LAPWING_PARTS, { k: 5, step: 0.8 });
    shadowAt(ctx, 3, 32.6, 28, 2);
    // かりとった いねの かぶ
    for (const [x, h] of [[-27, 5], [-21, 4], [20, 5], [27, 4], [33, 4.6]]) {
      stroke(ctx, [[x, 32.6], [x - 0.8, 32.6 - h]], '#b8a468', 0.7, false);
      stroke(ctx, [[x + 1.4, 32.6], [x + 2, 32.8 - h * 0.8]], '#a08c54', 0.6, false);
    }
    shank(ctx, [7, 12], [8.4, 30], 2.3, 1.9, '#b06a5e', legE, { rings: 6 });
    groundFoot(ctx, 8.4, 30.6, 7.4, '#b06a5e', legE, { w: 1.5 });
    shank(ctx, [1, 12.6], [0, 30], 2.4, 2, legC, legE, { rings: 6 });
    groundFoot(ctx, 0, 30.6, 8, legC, legE, { w: 1.6 });
    // しっぽ（白くて 先に くろい 帯）
    tailFan(ctx, [23, 4.4], 0.16, 17, 4.4, 4, '#f4f3ee', 'rgba(40,40,40,0.6)', { fan: 0.07, tip: 0.7, bands: [[0.56, 0.93, black], [0.93, 1.1, '#f4f3ee']] });
    shape(ctx, body, lgrad(ctx, -20, -14, 10, 14, ['#ffffff', '#f4f3ef', '#dcdad2']), null);
    // おしりの 下（オレンジがかった ちゃいろ）
    patch(ctx, body, [[13, 7], [22, 5.6], [31, 6], [30, 10], [18, 12]], '#d98236', 1.4);
    // せなか（みどりに ひかる くろ）
    patch(ctx, body, [[-11, -8], [0, -12], [16, -9], [31, 1], [31, 7], [12, 3], [-2, 2], [-10, -1]], green, 1);
    // あたまの てっぺん〜うなじ（くろ）
    patch(ctx, body, [[-25.4, -15.6], [-22, -20.4], [-16, -21.6], [-11, -18.6], [-9.6, -12], [-10.6, -8], [-13.6, -13.6], [-18, -16.8], [-23, -15.4]], black, 0.4);
    // かおの くろい もよう（目を とおる 線・目の 下）
    patch(ctx, body, [[-25.6, -12.6], [-21, -13.6], [-15.6, -12.6], [-12.6, -10.4], [-16, -10.8], [-21, -11.4], [-25.4, -11]], black, 0.3);
    patch(ctx, body, [[-22, -9.6], [-18, -9.2], [-15.4, -6.6], [-18.6, -5.6], [-22, -7.4]], black, 0.5);
    // むねの はばの 広い くろい 帯
    patch(ctx, body, [[-13.6, -8.2], [-8, -7.4], [-4.4, -1], [-6.6, 7], [-13, 11.6], [-20.6, 9], [-22.6, 2], [-20.6, -4], [-16.6, -6.6]], black, 0.5);
    within(ctx, body, () => {
      stroke(ctx, [[-8, -7], [6, -9.6], [20, -5]], 'rgba(120,220,170,0.28)', 2.4);
      furFlow(ctx, [[-4, 4], [14, 6], [12, 13], [-8, 13]], 40, 2.2, 0.5, 'rgba(150,146,134,0.3)', 2951, 0.26);
    });
    volume(ctx, body, { dark: 0.11, wide: 3, light: 0.06 });
    shape(ctx, body, null, '#3c4440', 0.5);
    // つばさ（みどりの つや。かたは むらさき）
    foldedWing(ctx, [-8, 0.6], [29, 6.6], 11.6, {
      prim: '#141a18', primFringe: 'rgba(90,120,110,0.5)',
      sec: '#1e3c30', secFringe: 'rgba(110,190,150,0.5)',
      tert: '#2a5a44', tertFringe: 'rgba(130,210,170,0.6)',
      great: '#2f6a50', greatFringe: 'rgba(140,220,180,0.6)',
      median: '#357658', medianFringe: 'rgba(150,226,186,0.6)',
      lesser: '#4c3e70', lesserLine: 'rgba(28,18,48,0.4)',
      edge: 'rgba(10,26,20,0.6)',
    }, { nPrim: 3, nSec: 3, primProj: 0.16, seed: 2952 });
    // かんむり羽（うしろ上へ のびる 細長い 羽。先へ ほそく）
    tube(ctx, [[-13.6, -19], [-6, -20.4], [1, -24], [6.4, -30]], 1.1, black, null);
    stroke(ctx, [[1, -24], [6.4, -30], [8.6, -33.6]], black, 0.6);
    stroke(ctx, [[-13, -18.2], [-6, -19], [0, -21.6], [4.6, -26]], black, 0.6);
    dagger(ctx, -25.8, -12.6, 6.8, 2.6, '#1d1c1b', '#272523', '#0a0808', { drop: 0.5, nostril: false });
    birdEye(ctx, -19.4, -13, 1.7, { iris: '#1a120c', rim: 'rgba(230,226,216,0.5)' });
  },
};

// ---------- エミュー（立つ。真横・左むき） ----------
// もと: ヒクイドリ（bird6.js）の くび（snake）・毛の ような 羽の コート・太い あし。かぶとと にくだれを なくし、くびを 長く 細く、羽を はいいろがかった ちゃいろに した。
// 資料の 数字: 高さ 150〜190cm。あたまは 小さく、くびは 長い（高さの 3ぶんの1）。どうは ほし草の 山の ように 大きく まるい。
// あしは 長く 太い（見える 長さは からだの ふかさと 同じ くらい）。つばさも しっぽも 見えない。
// 色: はいいろがかった ちゃいろの 毛の ような 羽が、せなかの まんなかで 左右に 分かれて たれる。
// あたまと くびの 上は くろい 毛の ような 羽が まばらで、あおっぽい はだが 見える。くちばしは こい はいいろで みじかく はばが 広く 平たい。
// 目は あかっぽい ちゃいろ。あしは はいいろで、大きな ゆびが 3本。ヒクイドリとの ちがい: かぶとが ない・ちゃいろい からだ・くびが 細く 長い
// この 絵: からだの 長さ 98・ふかさ 60（1.6ばい。こしの 上が いちばん 高く、おしりは 羽が たれる）、くびの 長さ 60、見える あし 46
const EMU_TOP = [[-24, -3], [-20, -16], [-8, -24.6], [10, -28], [30, -30], [48, -29], [62, -22.6], [71, -9], [74.6, 7], [72, 20]];
const EMU_LOW = [[64, 26], [47, 23.6], [28, 21.6], [10, 19.6], [-7, 15], [-20, 7]];
const emu = {
  group: 'emu', level: 1, similar: ['cassowary', 'kiwi', 'crane'],
  box: [-52, -86, 80, 78],
  draw(ctx) {
    const legF = '#8e8a84';
    const legD = '#726e68';
    const legE = '#3a3632';
    const claw = '#1e1a16';
    // あし 1本: ふしょ → その 上に すね、3本の 太い ゆび（つめは みじかい）
    const leg = (hip, heel, foot, col, k) => {
      scaledLeg(ctx, heel, foot, 12.4 * k, 9.6 * k, col, legE, 8);
      scaledLeg(ctx, hip, heel, 17 * k, 13.4 * k, col, legE, 4);
      stroke(ctx, [[heel[0] - 5.4 * k, heel[1] + 3], [heel[0] - 1, heel[1] + 5.6 * k], [heel[0] + 4.6 * k, heel[1] + 4.6]], 'rgba(40,30,24,0.4)', 0.45);
      const [fx, fy] = foot;
      limb(ctx, [fx + 1, fy + 1.6], [fx + 10 * k, fy + 4.6], 6 * k, 3.6 * k, col, legE, 0.4);
      shape(ctx, [[fx + 10 * k, fy + 3.2], [fx + 13.6 * k, fy + 5.2], [fx + 9.6 * k, fy + 6]], claw, null);
      limb(ctx, [fx, fy + 1.4], [fx - 19 * k, fy + 4.6], 8 * k, 4.6 * k, col, legE, 0.45);
      shape(ctx, [[fx - 18.4 * k, fy + 2.8], [fx - 23.6 * k, fy + 5.2], [fx - 18.4 * k, fy + 6.4]], claw, null);
      limb(ctx, [fx + 1, fy + 2.4], [fx - 9 * k, fy + 5.6], 6.6 * k, 4 * k, col, legE, 0.4);
      shape(ctx, [[fx - 8.6 * k, fy + 4], [fx - 13 * k, fy + 6.6], [fx - 8.8 * k, fy + 7.2]], claw, null);
    };
    shadowAt(ctx, 22, 73.4, 46, 2.8);
    leg([42, 19], [47, 44], [49, 66], legD, 0.9); // むこう（うしろへ）
    leg([24, 19], [20, 44], [11, 66], legF, 1); // てまえ（前へ ふみ出す）
    // くび（長く 細い。あおっぽい はだに くろい 毛が まばら）。あたまは 小さく、かぶとは ない
    const N = snake([[-13, -13], [-20.6, -31], [-24.4, -48], [-25, -62], [-26.4, -71]], [29, 16, 10.4, 8.4, 8], 44);
    const head = [[-20.7, -69.6], [-20.7, -76.3], [-25.5, -80.9], [-32, -80.4], [-36.3, -76.3], [-35.6, -70.8], [-31.3, -67.7]];
    const neck = [...N.down, ...head, ...N.up.slice().reverse()];
    shape(ctx, neck, lgrad(ctx, -34, -78, -12, -16, ['#8fb0c8', '#7896b2', '#5c6e84']), null);
    within(ctx, neck, () => {
      // くびの よこの あかるい あお
      stroke(ctx, [[-28, -66], [-27.6, -54], [-25, -42]], 'rgba(150,200,232,0.6)', 4);
      // くびの 下は からだの 羽の 色へ
      shape(ctx, [[-34, -28], [-8, -38], [2, -8], [-28, -2]], 'rgba(116,104,90,0.8)', 'rgba(116,104,90,0.35)', 5);
      // くろい 毛の ような 羽（あたまの 上と うなじは こく、のどは まばら）
      stroke(ctx, [[-33, -80.4], [-25, -80], [-20.4, -73], [-19.4, -58], [-16, -44], [-8, -30]], 'rgba(30,28,28,0.5)', 5);
      furFlow(ctx, [[-35, -76], [-26, -81], [-19, -74], [-17, -50], [-12, -30], [-20, -30], [-22, -50], [-24, -68]], 150, 3.6, 1.35, 'rgba(22,20,20,0.75)', 2961, 0.36, 0.5);
      furFlow(ctx, [[-33, -70], [-24, -70], [-22, -40], [-28, -30], [-32, -46]], 46, 3, 1.5, 'rgba(22,20,20,0.5)', 2962, 0.3, 0.5);
      furFlow(ctx, [[-34, -32], [-8, -40], [2, -10], [-28, -4]], 80, 5, 1.2, 'rgba(60,52,44,0.5)', 2963, 0.4);
    });
    volume(ctx, neck, { dark: 0.14, wide: 2.6 });
    shape(ctx, neck, null, '#2e3640', 0.5);
    // からだ（はいいろがかった ちゃいろの 毛の ような 羽の コート）。せなかは なめらか、下の ふちは 羽の 先が たれて ゆるく ぎざぎざ
    const r = seeded(2964);
    const low = resample(EMU_LOW, 30);
    const hang = [];
    low.forEach(([x, y], i) => {
      hang.push([x, y]);
      if (i < low.length - 1) {
        const L = 4.4 + r() * 4.6;
        const a = 1.2 + (r() - 0.5) * 0.3 - (x < 0 ? 0.25 : 0);
        hang.push([x - 1.4 + Math.cos(a) * L, y + Math.sin(a) * L, 1]);
      }
    });
    const coat = [...EMU_TOP, ...hang];
    shape(ctx, coat, lgrad(ctx, 0, -34, 30, 30, ['#a89a84', '#847662', '#564c40']), null);
    within(ctx, coat, () => {
      // 羽の ながれ: せなかの 分けめから 下へ たれる。あかるい すじと くらい すじ
      const flow = (y) => 0.5 + Math.min(1, Math.max(0, (y + 32) / 44)) * 0.95;
      for (const [n, col, w] of [[200, 'rgba(214,202,178,0.42)', 0.5], [150, 'rgba(50,42,34,0.45)', 0.6]]) {
        ctx.beginPath();
        for (let k = 0; k < n; k++) {
          const x = -26 + r() * 100;
          const y = -32 + r() * 60;
          const l = 9 + r() * 9;
          const a0 = flow(y) + (r() - 0.5) * 0.2;
          const a1 = flow(y + l * 0.6) + 0.12;
          const mx = x + Math.cos(a0) * l * 0.5;
          const my = y + Math.sin(a0) * l * 0.5;
          ctx.moveTo(x, y);
          ctx.bezierCurveTo(mx, my, mx, my, mx + Math.cos(a1) * l * 0.5, my + Math.sin(a1) * l * 0.5);
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      // せなかの 分けめ（羽が 左右に 分かれる ところは あかるい）
      stroke(ctx, [[-14, -18], [8, -24], [30, -26.4], [48, -25], [62, -17], [69, -4]], 'rgba(226,214,190,0.4)', 3);
      stroke(ctx, [[-12, -15.6], [8, -21.4], [30, -23.6], [48, -22], [60, -14.6]], 'rgba(60,50,40,0.3)', 0.6);
    });
    volume(ctx, coat, { dark: 0.16, wide: 4.4, light: 0.06 });
    stroke(ctx, EMU_TOP, '#3a3228', 0.5);
    ctx.beginPath();
    for (let i = 0; i + 2 < hang.length; i += 2) {
      ctx.moveTo(hang[i][0], hang[i][1]);
      ctx.lineTo(hang[i + 1][0], hang[i + 1][1]);
      ctx.lineTo(hang[i + 2][0], hang[i + 2][1]);
    }
    ctx.strokeStyle = '#3a3228';
    ctx.lineWidth = 0.45;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // くちばし（みじかく はばが 広く 平たい。こい はいいろ）
    beak(ctx,
      [[-35.1, -77.3], [-41.1, -75.8], [-48.3, -72.7, 1], [-41.6, -72.5], [-35.4, -72.7]],
      [[-35.4, -72.7], [-41.6, -72.5], [-47.1, -72.2, 1], [-41.1, -70.1], [-35.1, -69.8]],
      '#3e3e40', '#4c4c4e', '#141416', { nostril: [-39.9, -74.9, 1.3, 0.5], shine: [[-36.8, -76.3], [-42.8, -74.4]], gape: [[-35.4, -72.7], [-32, -72.2]] });
    birdEye(ctx, -29.1, -75.4, 2.3, { iris: '#9a4a24', pupil: 0.5 });
  },
};

// ---------- ヘビクイワシ（そうげんを 歩く。真横・左むき） ----------
// 資料の 数字: 高さ 約120cm。ワシの ような あたまと からだに、ツルの ような あし（見える 長さは からだの ふかさの 1.5ばい）。
// しっぽは 長く、まんなかの 2まいが つばさの 先を 大きく こえる。くちばしは みじかい かぎ形（あたまの 半分）。ゆびは みじかい。
// 色: あたま・くび・せなか・むねは うすい はいいろ〜白っぽい。かざきり羽は くろ。ももの 羽は くろ（半ズボンの よう）。
// あたまの うしろから、先の くろい 長い 羽が つき出る。しっぽは はいいろで、くろい 帯と 白い 先。
// 目の まわりから ほおは オレンジの はだ。くちばしは うすい あおはいいろで ねもとが きいろっぽい。目は ちゃいろ。あしは ももいろがかった はだ色
const SECRETARY_PARTS = [
  { e: [-22, -30, 8.2, 6.8] },
  ...neckParts([[-19, -26, 5.4], [-16.4, -16, 6.4], [-11, -6, 8.6]]),
  { e: [6, 0, 25, 13.6, 0.2] },
  { c: [18, 3, 9, 33, 9, 4.4] },
  { e: [6, 10, 7, 5] },
];
const secretarybird = {
  group: 'secretarybird', level: 2, similar: ['crane', 'goshawk', 'stork'],
  box: [-42, -44, 82, 78],
  draw(ctx) {
    const black = '#1c1c20';
    const grey = '#c6ccd2';
    const legC = '#e6b0a0';
    const legE = '#8a5448';
    // あし 1本: くろい 羽の もも（半ズボン）→ かかとの ふし → 長い ふしょ → みじかい ゆび
    const leg = (hip, heel, foot, col, dark) => {
      shank(ctx, [heel[0], heel[1] - 2], foot, 3.1, 2.7, col, legE, { rings: 12 });
      disc(ctx, heel[0] + 0.2, heel[1] - 1.4, 2.3, col, legE, 0.35);
      const f = frame(hip, heel);
      const shorts = [f.at(-2, -6), f.at(f.L * 0.5, -5.4), f.at(f.L * 0.84, -3), f.at(f.L * 0.95, -2.6, 1), f.at(f.L * 0.9, 0), f.at(f.L * 0.97, 2.4, 1), f.at(f.L * 0.84, 3.4), f.at(f.L * 0.5, 6), f.at(-2, 6.6)];
      shape(ctx, shorts.map((p, i) => (i === 3 || i === 5 ? [p[0], p[1], 1] : p)), dark, '#08080a', 0.45);
      within(ctx, shorts, () => furFlow(ctx, shorts, 40, 4, f.ang, 'rgba(110,116,130,0.4)', 2975, 0.3));
      groundFoot(ctx, foot[0], foot[1] + 0.6, 7.6, col, legE, { w: 2.1 });
    };
    const body = blob(SECRETARY_PARTS, { k: 4, step: 0.9 });
    shadowAt(ctx, 10, 74.4, 34, 2.4);
    // むこうの あしは うしろ、てまえの あしを 前へ ふみ出す（かかとは うしろへ むく）
    leg([13, 9], [23, 33], [26, 71], '#cc9a8c', '#141417');
    // しっぽ: はいいろ、くろい 帯、白い 先。まんなかの 2まいが とくに 長い
    const band = [[0.62, 0.86, black], [0.86, 1.1, '#f6f6f3']];
    tailFan(ctx, [30, 7], 0.3, 31, 5.6, 3, '#aab0b8', 'rgba(40,44,52,0.6)', { fan: 0.12, tip: 0.7, bands: band });
    tailFan(ctx, [30, 6], 0.16, 50, 5.4, 2, '#b6bcc4', 'rgba(40,44,52,0.6)', { fan: 0.03, tip: 0.7, bands: [[0.76, 0.92, black], [0.92, 1.1, '#f6f6f3']] });
    leg([5, 9], [7.6, 34], [-7, 71], legC, black);
    // あたまの うしろの 長い 羽（先が くろく 広い）。あたまより 先に 描いて、ねもとを あたまの 羽で かくす
    const quills = [[-0.2, 12], [0.02, 16], [0.2, 13], [0.38, 18], [0.56, 14], [0.74, 17], [0.94, 12]];
    quills.forEach(([a, l], k) => {
      const s = [-16.4 + k * 0.3, -32.6 + k * 1.2];
      feather(ctx, s, [s[0] + Math.cos(a) * l, s[1] + Math.sin(a) * l], 2.2, '#aeb4bc', 'rgba(20,20,24,0.7)', { tip: 0.8, base: 0.3, tipCol: black, tipLen: 0.42 });
    });
    shape(ctx, body, lgrad(ctx, -24, -36, 20, 14, ['#eceef0', '#d2d6da', '#b0b6be']), null);
    // おなかの 下（くろ。ももへ つづく）
    patch(ctx, body, [[-2, 6], [14, 5], [26, 8], [18, 14], [2, 15]], black, 1.6);
    within(ctx, body, () => {
      furFlow(ctx, [[-24, -34], [-14, -36], [-6, -10], [6, 4], [-8, 10], [-18, -6]], 80, 2.8, 1.2, 'rgba(110,118,130,0.34)', 2971, 0.28);
      stroke(ctx, [[-10, 2], [4, 6], [16, 7]], 'rgba(120,130,146,0.3)', 3);
    });
    volume(ctx, body, { dark: 0.13, wide: 3.6, light: 0.05 });
    shape(ctx, body, null, '#4e545e', 0.55);
    // つばさ: おおい羽は うすい はいいろ、かざきり羽は くろ
    foldedWing(ctx, [-8, -2], [36, 11], 15, {
      prim: black, primFringe: 'rgba(110,116,128,0.5)',
      sec: '#222226', secFringe: 'rgba(120,126,138,0.5)',
      tert: '#9aa1aa', tertFringe: 'rgba(220,224,230,0.8)',
      great: '#b4bac2', greatFringe: 'rgba(232,236,240,0.85)',
      median: '#c0c6cc', medianFringe: 'rgba(236,240,244,0.85)',
      lesser: grey, lesserLine: 'rgba(70,78,90,0.4)',
      edge: 'rgba(40,44,52,0.55)',
    }, { nPrim: 4, nSec: 4, primProj: 0.2, seed: 2972 });
    // かお（目の まわりから ほお・くちばしの ねもとまで オレンジの はだ）
    patch(ctx, body, [[-30.2, -33], [-26.6, -35.4], [-21.4, -34.6], [-18.6, -31.4], [-20, -27.6], [-25, -26.6], [-30, -28.4]], '#f08c2a', 0.3);
    // くちばし（みじかい かぎ形。うすい あおはいいろ、ねもとは きいろっぽい）
    const upper = [[-29.6, -33.6], [-33, -33.2], [-36, -31.4], [-37.4, -28.4], [-36.8, -25.2, 1], [-35, -27.6], [-32.6, -28.8], [-29.8, -28.8]];
    beak(ctx, upper, [[-29.8, -28.8], [-32.6, -28.6], [-34.8, -27.4], [-34.2, -26], [-31.6, -25.8], [-29.8, -26.4]], lgrad(ctx, -30, -32, -37, -28, ['#c4d0dc', '#8e9aa8', '#4a525e']), '#8a96a4', '#22262c', { shine: [[-32, -32.6], [-35.4, -30.6]] });
    within(ctx, upper, () => shape(ctx, [[-28, -35], [-32, -35], [-33, -31.6], [-32.2, -27.6], [-28, -27.6]], '#f0c84a', null));
    shape(ctx, upper, null, '#22262c', 0.35);
    shape(ctx, [[-31.6, -32], [-30.8, -31.7], [-31, -31], [-31.8, -31.2]], 'rgba(60,40,10,0.8)', null);
    // 目（ちゃいろ。上に まゆの ひさし）
    birdEye(ctx, -24.8, -31.4, 1.8, { iris: '#6a4020', pupil: 0.52 });
    stroke(ctx, [[-27.6, -33.2], [-24.6, -34], [-21.6, -33]], '#5a606a', 0.8);
  },
};

export const SPECIES = {
  stork,
  hoodedCrane,
  crownedCrane,
  spoonbill,
  scarletIbis,
  lapwing,
  emu,
  secretarybird,
};

export const MARK_POINTS = {
  stork: [[-42, -48.6], [-23.6, -52.4], [5, 56], [28, 6]],
  hoodedCrane: [[-19, -48], [4, 2], [-22, -64.6], [-27.4, -62]],
  crownedCrane: [[-18, -72], [-19.6, -56.4], [-24.8, -48], [2, -4]],
  spoonbill: [[-60, -25], [-28.6, -37], [-14, -30], [6, 46]],
  scarletIbis: [[2, 8], [-48, -29], [36, 19], [7, 40]],
  lapwing: [[2, -25], [10, -5], [-14, 3], [24, 8.4]],
  emu: [[34, -4], [-25, -52], [14, 60], [-27, -80]],
  secretarybird: [[8, 52], [-2, -30], [-26, -30.4], [10, 22]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
