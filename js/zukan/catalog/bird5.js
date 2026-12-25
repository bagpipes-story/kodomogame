// catalog/bird5.js — とりの ずかん画 その4（v0.22.0）: あしの 長い とり・水べを 歩く とり 12種。
// ゴイサギ・アマサギ・コサギ・チュウサギ・ダイサギ・トキ・ハシビロコウ・タンチョウ・オオフラミンゴ・セイタカシギ・コチドリ・ヤンバルクイナ。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。作り方は bird2.js の アオサギ（あしの 長い とり）と スズメ・カルガモ（地面に 立つ 小さな とり）に ならう:
//   かげ → あし（すね → かかとの ふし → ふしょ。かかとは うしろへ むく）→ しっぽ → からだ（blob・patch・volume・ふち）→ つばさ（foldedWing）→ かざり羽 → くちばし・目
// 白い サギ 4種は ひと目で 見分けられる ように、くちばしの 色と 長さ・くびの 形・あしと ゆびの 色・かざり羽を はっきり 変えて ある

import {
  ell, shape, stroke, disc, within, lgrad, seeded, furFlow, volume, blob,
} from '../draw.js';
import {
  feather, tiles, patch, tube, bars, foldedWing, tailFan, beak, shank, perchFoot, groundFoot, webFoot, perch, shadowAt, birdEye,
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

// 白い サギの 色（つばさの 羽 1まいずつに うすい あおはいいろの ふち。白い カードの 上でも 形が 見える ように）
const EGRET_EDGE = '#66707e';
const EGRET_WING = {
  prim: '#e9edf2', primFringe: 'rgba(140,154,172,0.6)',
  sec: '#eef1f5', secFringe: 'rgba(140,154,172,0.55)',
  tert: '#f4f6f9', tertFringe: 'rgba(150,164,182,0.65)',
  great: '#f7f9fb', greatFringe: 'rgba(156,168,186,0.6)',
  median: '#fafbfc', medianFringe: 'rgba(160,172,190,0.55)',
  lesser: '#fcfcfd', lesserLine: 'rgba(130,144,164,0.3)',
  edge: 'rgba(96,110,130,0.6)',
};

// 白い サギの からだ（4種で 同じ 組み方。数字だけ 種類ごと）。
// o.parts = blob の 部品、o.legs = あし（むこう → てまえの じゅん）、o.tail / o.wing = しっぽ・つばさの 位置、
// o.paint(body) = 色を 足す ところ（アマサギの オレンジ）、o.plumes(W) = かざり羽。返り値 = からだの りんかく
function egret(ctx, o) {
  const body = blob(o.parts, { k: o.k ?? 4, step: 0.9 });
  shadowAt(ctx, o.shadow[0], o.shadow[1], o.shadow[2], 2.4);
  for (const L of o.legs) longLeg(ctx, L.hip, L.heel, L.foot, o.legW, L.col, o.legEdge, L);
  tailFan(ctx, o.tail[0], o.tail[1], o.tail[2], 4.4, 3, '#eef1f5', 'rgba(96,110,130,0.6)', { fan: 0.08, tip: 0.6 });
  const [bx, by] = o.center;
  shape(ctx, body, lgrad(ctx, bx - 30, by - 50, bx + 14, by + 20, ['#ffffff', '#f6f8fa', '#dde4ec']), null);
  // おなかの 下と ももの あおみの かげ（白い からだの まるみ）
  patch(ctx, body, [[bx - 20, by + 5], [bx - 4, by + 9], [bx + 16, by + 12], [bx + 30, by + 20], [bx + 6, by + 24], [bx - 14, by + 18]], 'rgba(132,150,178,0.3)', 3);
  if (o.paint) o.paint(body);
  within(ctx, body, () => furFlow(ctx, [[bx - 20, by - 2], [bx + 10, by + 6], [bx + 22, by + 18], [bx - 8, by + 18]], 50, 2.8, 0.5, 'rgba(120,136,160,0.32)', o.seed, 0.28));
  volume(ctx, body, { dark: 0.13, wide: 3.6, light: 0.04 });
  shape(ctx, body, null, EGRET_EDGE, 0.55);
  const W = foldedWing(ctx, o.wing[0], o.wing[1], o.wing[2], o.wingColors ?? EGRET_WING, { nPrim: 4, nSec: 4, primProj: 0.16, seed: o.seed + 1, scaleStep: o.wing[2] * 0.25 });
  if (o.plumes) o.plumes(W);
  return body;
}

// サギの 目と 目の 前の はだ（目先）。きいろい 目
function egretFace(ctx, body, ex, ey, r, bx, lore, iris = '#f2d848') {
  patch(ctx, body, [[bx - 0.4, ey - 1.6], [ex + 0.2, ey - 1.5], [ex + 0.4, ey + 1.5], [bx - 0.4, ey + 1.9]], lore, 0.3);
  birdEye(ctx, ex, ey, r, { iris, pupil: 0.5 });
}

// ---------- ダイサギ（ふゆ。浅い 水べに 立つ） ----------
// 資料の 数字: 全長 約90cm（アオサギと 同じ くらい）。くびは からだより 長く、S字の とちゅうが かくっと おれる。
// くちばしは あたまの 1.5ばいの 短剣形、あたまは 平たく 細い。あしは からだの ふかさの 1.8ばい。
// 口の 線（口角）が 目の うしろまで のびる（チュウサギとの いちばんの ちがい。きせつで かわらない）。
// ふゆ: くちばしは きいろ、かざり羽は ない。あしも ゆびも くろ。目は きいろ
const GREAT_PARTS = [
  { e: [-24, -70, 7.6, 4.5] },
  ...neckParts([[-21, -67, 3.5], [-17, -52, 3.3], [-12.4, -38, 3.5], [-23.6, -26, 4], [-22.6, -14, 5.2], [-11, -4, 7.8]]),
  { e: [8, 1, 26, 13.6, 0.36] },
  { c: [20, 5, 8.6, 38, 16, 3] },
  { e: [8, 12.6, 6, 6] },
];
const greatEgret = {
  group: 'heron', level: 2, similar: ['intermediateEgret', 'littleEgret', 'greyHeron'],
  box: [-56, -77, 45, 79],
  draw(ctx) {
    const leg = '#26282c';
    const body = egret(ctx, {
      parts: GREAT_PARTS, center: [8, 1], seed: 2501,
      shadow: [10, 75, 27],
      legW: 2.7, legEdge: '#0e0f12',
      legs: [
        { hip: [15, 11], heel: [21.6, 41.6], foot: [20.6, 72.4], col: '#1c1e22' },
        { hip: [6, 11], heel: [11, 41], foot: [6, 72.4], col: leg },
      ],
      tail: [[32, 12], 0.56, 13],
      wing: [[-9, -2], [37, 17.6], 15.4],
    });
    const b = dagger(ctx, -30.6, -69.6, 23.6, 5.4, lgrad(ctx, -40, -73, -40, -68, ['#c9a23a', '#f4cf4a']), '#eec544', '#6a5418', { drop: 2.6, gape: [[-30.6, -69], [-25, -68.6], [-20.6, -68.2]] });
    void b;
    egretFace(ctx, body, -26.4, -70.6, 1.4, -30.6, '#d6d06a');
  },
};

// ---------- チュウサギ（なつの おわり。しめった 草地に 立つ） ----------
// 資料の 数字: 全長 約68cm。あたまは 小さく まるい。くちばしは みじかく あたまの 1.0〜1.1ばい。
// くびは ダイサギより みじかく、なめらかな S字（かくっと おれない）。あしは からだの ふかさの 1.5ばい。
// 口の 線は 目の 下で おわる。なつの おわり〜ふゆは くちばしが きいろで 先だけ くろい。あしも ゆびも くろ
const INTER_PARTS = [
  { e: [-24.4, -47, 7, 5.9] },
  ...neckParts([[-21.6, -43.6, 3.7], [-18.4, -33, 3.8], [-21, -21, 4.4], [-18, -11, 5.8], [-11, -4, 8]]),
  { e: [8, 2, 27, 14.6, 0.36] },
  { c: [20, 6, 9, 38, 17, 3] },
  { e: [8, 14, 6, 6] },
];
const intermediateEgret = {
  group: 'heron', level: 3, similar: ['greatEgret', 'littleEgret', 'cattleEgret'],
  box: [-48, -56, 45, 70],
  draw(ctx) {
    const body = egret(ctx, {
      parts: INTER_PARTS, center: [8, 2], seed: 2511,
      shadow: [10, 66.4, 27],
      legW: 2.8, legEdge: '#0e0f12',
      legs: [
        { hip: [15, 12], heel: [21, 36.6], foot: [21.6, 63.4], col: '#1c1e22' },
        { hip: [6, 12], heel: [10.6, 36], foot: [6, 63.4], col: '#26282c' },
      ],
      tail: [[32, 13], 0.56, 13],
      wing: [[-9, -1], [37, 18.6], 16],
    });
    dagger(ctx, -30.4, -46.6, 14.6, 5, lgrad(ctx, -36, -50, -36, -45, ['#d2aa3c', '#f6d24c']), '#f0c846', '#6a5418', { drop: 1.6, tip: [0.62, '#26221c'], gape: [[-30.4, -46], [-27.4, -45.6]] });
    egretFace(ctx, body, -26.6, -47.8, 1.5, -30.4, '#d6d06a');
  },
};

// ---------- コサギ（なつ。浅い 水べで 片足を 上げる） ----------
// 資料の 数字: 全長 約61cm（白い サギで いちばん 小さく ほっそり）。くびは からだと 同じ くらいで きれいな S字。
// くちばしは 細く まっすぐで あたまの 1.3ばい、1年じゅう くろ。あしは からだの ふかさの 1.5ばいで くろく、ゆびだけ きいろ（きいろい くつした）。
// なつ: あたまの うしろに 2本の 長い かざり羽、むねに 細い 羽、せなかの かざり羽は 先が 上へ まく。目の 前の はだは きいろ、目は きいろ
const LITTLE_PARTS = [
  { e: [-24, -50.6, 6.6, 5] },
  ...neckParts([[-21.4, -47.4, 3.2], [-16.4, -36, 3.2], [-21.8, -23, 3.8], [-19.6, -12, 5.2], [-11, -4, 7.4]]),
  { e: [8, 2, 25, 13, 0.36] },
  { c: [20, 6, 8.4, 37, 16.4, 3] },
  { e: [8, 13, 5.6, 5.6] },
];
const littleEgret = {
  group: 'heron', level: 2, similar: ['intermediateEgret', 'greatEgret', 'cattleEgret'],
  box: [-50, -58, 50, 70],
  draw(ctx) {
    const yellow = '#f2d21e';
    const body = egret(ctx, {
      parts: LITTLE_PARTS, center: [8, 2], seed: 2521,
      shadow: [10, 66.6, 24],
      legW: 2.6, legEdge: '#0e0f12',
      legs: [
        { hip: [13, 11.6], heel: [17.6, 36], foot: [14, 63.4], col: '#1c1e22', toe: yellow, toeEdge: '#7a6410', size: 12 },
        // てまえの 足は 上げる（きいろい ゆびが よく 見える）
        { hip: [5, 11.6], heel: [12.4, 30], foot: [-2, 45.4], col: '#26282c', toe: yellow, toeEdge: '#7a6410', size: 12, rings: 6 },
      ],
      tail: [[31, 12.6], 0.56, 12],
      wing: [[-9, -1], [36, 17.6], 15],
      plumes() {
        // せなかの かざり羽（先が 上へ まく）
        for (let k = 0; k < 6; k++) {
          tube(ctx, [[2 + k * 3, -9 + k * 1.6], [22 + k * 2.4, 5 + k * 1.2], [37 + k * 1.2, 14.6 + k * 0.5], [42.6 + k * 0.5, 13.4 - k * 0.3], [44.4 + k * 0.3, 10.6 - k * 0.5]], 0.6, '#ffffff', 'rgba(96,110,130,0.75)', 0.3);
        }
      },
    });
    // むねの 細い かざり羽
    within(ctx, body, () => {
      for (let k = 0; k < 7; k++) stroke(ctx, [[-17 + k * 1.5, -7 + k * 0.6], [-15 + k * 1.6, 3 + k * 0.5], [-11.6 + k * 1.6, 12 + k * 0.3]], 'rgba(120,136,160,0.5)', 0.4);
    });
    // あたまの うしろの 2本の 長い かざり羽（くびの うしろに そって たれる）
    tube(ctx, [[-19, -52.6], [-12.6, -50], [-9.6, -43], [-10.6, -34]], 0.8, '#ffffff', 'rgba(96,110,130,0.8)', 0.3);
    tube(ctx, [[-19, -51.6], [-14, -48], [-12.4, -41], [-14, -33.6]], 0.8, '#ffffff', 'rgba(96,110,130,0.8)', 0.3);
    dagger(ctx, -30, -50.4, 17.6, 4.2, lgrad(ctx, -36, -53, -36, -49, ['#3a3a3c', '#161618']), '#222224', '#08080a', { drop: 1.9, gape: [[-30, -49.9], [-27.4, -49.6]] });
    egretFace(ctx, body, -26.4, -51.4, 1.4, -30, '#e6d44a');
  },
};

// ---------- アマサギ（なつ。草地に 立つ） ----------
// 資料の 数字: 全長 46〜56cm（白い サギで いちばん ずんぐり）。あたまは まるく、くちばしの 下に あごの ふくらみ。
// くびは みじかく 太い（ちぢめて いる ことが 多い）。くちばしは みじかく 太く あたまの 0.9〜1.0ばい。あしは からだの ふかさの 1.2ばい。
// なつ: あたま・くび・むねの 上・せなかの かざり羽が オレンジがかった きいろ（亜麻色）。つばさ・おなかは 白。
// くちばしは オレンジがかった きいろ、目は きいろ、あしは くろっぽい ちゃいろ
const CATTLE_PARTS = [
  { e: [-22, -27.6, 8.4, 7.2] },
  { e: [-26.2, -23.4, 4.2, 3] },
  ...neckParts([[-18, -21.6, 4.5], [-15.6, -14, 5.2], [-16.4, -8, 6.6], [-11, -3, 9]]),
  { e: [7, 3, 25, 15.6, 0.32] },
  { c: [19, 7, 9.4, 36, 17, 3.2] },
  { e: [8, 15, 6.4, 6] },
];
const cattleEgret = {
  group: 'heron', level: 3, similar: ['littleEgret', 'intermediateEgret', 'nightHeron'],
  box: [-46, -38, 44, 58],
  draw(ctx) {
    const orange = '#e9a34c';
    const body = egret(ctx, {
      parts: CATTLE_PARTS, center: [7, 3], seed: 2531,
      shadow: [6, 54, 26],
      legW: 3, legEdge: '#1a140e',
      legs: [
        { hip: [13, 14], heel: [18.6, 31.6], foot: [17.6, 51], col: '#33291f', size: 10, rings: 6 },
        { hip: [6, 14], heel: [8.6, 31], foot: [-2, 51], col: '#43372a', size: 10, rings: 6 },
      ],
      tail: [[31, 13.6], 0.56, 12],
      wing: [[-8, 0], [36, 19], 16],
      paint(b) {
        // あたま・くび・むねの オレンジ。むねの 下へ むかって 羽の すじで 白に とける（かたい さかいを 作らない）
        patch(ctx, b, [[-34, -36], [-12, -37], [-9, -24], [-7, -13], [-10, -5], [-17, -1], [-24, -5], [-27, -14], [-30, -22]], orange, 2.4);
        patch(ctx, b, [[-25, -7], [-9, -8], [-8, 1], [-13, 6], [-21, 5]], 'rgba(240,186,112,0.5)', 4);
        patch(ctx, b, [[-22, 1], [-10, 0], [-10, 8], [-18, 10]], 'rgba(246,208,150,0.4)', 4);
        within(ctx, b, () => {
          furFlow(ctx, [[-27, -10], [-7, -12], [-6, 6], [-12, 12], [-22, 9]], 90, 4.4, (x, y) => 1.2 + (x + 16) * 0.02, 'rgba(228,150,58,0.5)', 2532, 0.45);
          furFlow(ctx, [[-30, -34], [-14, -36], [-8, -14], [-14, -4], [-26, -8]], 60, 2.4, 1.3, 'rgba(176,104,30,0.38)', 2533, 0.28);
        });
      },
      plumes() {
        // せなかの オレンジの かざり羽（つばさの 上に たれる）
        for (let k = 0; k < 7; k++) {
          const a = [-5 + k * 2.6, -10 + k * 1.3];
          feather(ctx, a, [a[0] + 17 + k * 1.3, a[1] + 14 + k * 0.5], 2.6, k % 2 ? '#eeb060' : orange, 'rgba(140,84,24,0.6)', { tip: 0.2, base: 0.5, bend: -1.2 });
        }
      },
    });
    dagger(ctx, -29.4, -26.8, 13, 5.8, lgrad(ctx, -34, -30, -34, -25, ['#e09a28', '#f6c244']), '#f0b638', '#7a5210', { drop: 1.8, gape: [[-29.4, -26.1], [-26.6, -25.6]] });
    egretFace(ctx, body, -24.8, -28.8, 1.7, -29.4, '#e8cc4a');
  },
};

// ---------- ゴイサギ（おとな。えだに とまって まるく なる） ----------
// 資料の 数字: 全長 58〜65cm。ずんぐりして、あたまは 大きく（からだの 3ぶんの1）、くびは ちぢめて 見えない。
// くちばしは 太く あたまと 同じ 長さ。あしは みじかい（からだの ふかさと 同じ くらい）。しっぽは みじかい。
// 色: あたまの てっぺん〜うなじ・せなかは みどりの つやの ある くろ。おでこに 細い 白。つばさ・こし・しっぽは はいいろ。
// かお・のど・むね・おなかは 白。あたまの うしろから 2〜3本の 白い ひもの ような 羽。くちばしは くろ、目は あか、あしは きいろ
const NIGHT_PARTS = [
  { e: [-17, -17, 11.6, 9.8] },
  { c: [-13, -10, 10.4, -3, -1, 13.6] },
  { e: [5, 4, 24, 16.4, 0.5] },
  { c: [16, 11, 9.6, 33, 25, 3.6] },
  { e: [2, 20, 7, 5.6] },
];
const nightHeron = {
  group: 'heron', level: 3, similar: ['greyHeron', 'cattleEgret', 'cormorant'],
  box: [-50, -30, 46, 44],
  draw(ctx) {
    const edge = '#4a4e56';
    const body = blob(NIGHT_PARTS, { k: 5, step: 0.9 });
    perch(ctx, -46, 37, 44, 35, 4.6, 3.8, 2541);
    shank(ctx, [7, 21], [8, 32], 3.4, 2.8, '#c8a830', '#6a5210', { rings: 4 });
    perchFoot(ctx, 8, 32, 9, '#c8a830', '#6a5210', { back: false });
    shank(ctx, [0, 21], [0.6, 32.4], 3.6, 3, '#e8c83a', '#7a5e10', { rings: 4 });
    tailFan(ctx, [30, 23], 0.72, 12, 4.8, 3, '#8e969e', 'rgba(50,54,62,0.6)', { fan: 0.08, tip: 0.6 });
    shape(ctx, body, lgrad(ctx, -24, -20, 14, 26, ['#fcfcfa', '#eef0f1', '#d2d7dc']), null);
    // わき・くびの よこの うすい はいいろ
    patch(ctx, body, [[-8, -8], [4, -6], [14, 8], [26, 22], [10, 22], [-2, 10]], 'rgba(150,158,170,0.45)', 3);
    // あたまの てっぺん〜うなじ〜せなか（みどりの つやの くろ）。おでこは 白く のこす
    const cap = [[-23.8, -21.6], [-22.6, -25.4], [-17, -28], [-8, -25], [-2, -17], [6, -12], [18, -2], [28, 12], [22, 12], [10, 0], [-2, -8], [-9, -14.6], [-14, -19.6], [-20, -21.6]];
    patch(ctx, body, cap, '#1c2628', 0.8);
    within(ctx, body, () => {
      stroke(ctx, [[-22, -24], [-12, -25], [-3, -18], [8, -9], [20, 3]], 'rgba(70,130,120,0.4)', 2.2);
      furFlow(ctx, [[-20, -8], [-6, -6], [4, 12], [-4, 20], [-16, 8]], 50, 2.6, 1.2, 'rgba(130,138,150,0.32)', 2542, 0.28);
    });
    volume(ctx, body, { dark: 0.12, wide: 4, light: 0.06 });
    shape(ctx, body, null, edge, 0.5);
    foldedWing(ctx, [-9, 4], [33, 26], 17, {
      prim: '#727a84', primFringe: 'rgba(170,178,188,0.6)',
      sec: '#7c848e', secFringe: 'rgba(176,184,194,0.6)',
      tert: '#8a929c', tertFringe: 'rgba(196,202,210,0.8)',
      great: '#939ba5', greatFringe: 'rgba(204,210,218,0.8)',
      median: '#99a1ab', medianFringe: 'rgba(208,214,222,0.8)',
      lesser: '#99a1ab', lesserLine: 'rgba(60,66,76,0.35)',
      edge: 'rgba(40,44,52,0.55)',
    }, { nPrim: 3, nSec: 4, primProj: 0.12, seed: 2543 });
    // あたまの うしろの 白い ひもの ような 羽（せなかへ たれる）
    tube(ctx, [[-8, -23.6], [2, -17], [12, -6], [18, 3]], 0.9, '#ffffff', 'rgba(70,78,90,0.8)', 0.3);
    tube(ctx, [[-8, -22.6], [0, -14.6], [8, -4], [12, 5]], 0.9, '#ffffff', 'rgba(70,78,90,0.8)', 0.3);
    // くちばし（太い 短剣形。くろ）、目の 前の はだ（あおはいいろ）、あかい 目
    dagger(ctx, -27, -16.4, 20, 7.4, lgrad(ctx, -36, -20, -36, -14, ['#3a3c40', '#17181a']), '#26272a', '#08080a', { drop: 2.4, gape: [[-27, -15.4], [-23.6, -15]] });
    patch(ctx, body, [[-27.4, -19.4], [-22.6, -19], [-22.4, -15.4], [-27.4, -14.6]], '#5a6878', 0.3);
    birdEye(ctx, -21.4, -18, 2.2, { iris: '#d2201a', pupil: 0.5 });
    perchFoot(ctx, 0.6, 32.4, 9.6, '#e8c83a', '#7a5e10');
  },
};

// ---------- トキ（ふゆの 羽。たんぼに 立つ） ----------
// 資料の 数字: 全長 約75cm。からだは ふっくら、くびは 中くらい（からだの 0.6）で ゆるい S字。うなじに たれる 長い 羽（かんむり羽）。
// くちばしは 長く、ぜんたいが ゆるく 下へ まがる（あたまの 2ばい）。あしは みじかめ（からだの ふかさと 同じ くらい）。
// 色: 白い からだに うすい ももいろ（とき色）。かざきり羽と しっぽが いちばん こい。かおは おでこから 目の うしろまで あかい はだ。
// くちばしは くろで 先が あか。目は きいろ、あしは あか
const IBIS_PARTS = [
  { e: [-25, -37, 7.2, 6] },
  ...neckParts([[-22, -33, 4.4], [-22, -22, 4.7], [-18, -11, 6.4], [-11, -3, 8.6]]),
  { e: [7, 3, 26, 15.6, 0.3] },
  { c: [20, 7, 9.4, 37, 17, 3.2] },
  { e: [8, 15, 6.4, 6] },
];
const ibis = {
  group: 'ibis', level: 2, similar: ['littleEgret', 'crane', 'flamingo'],
  box: [-60, -46, 46, 60],
  draw(ctx) {
    const edge = '#8a6e68';
    const red = '#d8412f';
    const body = blob(IBIS_PARTS, { k: 4, step: 0.9 });
    shadowAt(ctx, 10, 56, 27, 2.4);
    longLeg(ctx, [14, 14], [20, 32.6], [20.6, 53], 3, '#bc3626', '#6e1a12', { size: 11, rings: 6 });
    longLeg(ctx, [6, 14], [10.4, 32], [5.6, 53], 3, red, '#7a1e16', { size: 11, rings: 6 });
    tailFan(ctx, [32, 14], 0.56, 13, 4.6, 3, '#f4b6a2', 'rgba(150,90,76,0.6)', { fan: 0.08, tip: 0.6 });
    shape(ctx, body, lgrad(ctx, -24, -44, 20, 22, ['#fffcfa', '#fdf1ec', '#f0d8ce']), null);
    patch(ctx, body, [[-12, 8], [4, 12], [22, 15], [36, 22], [12, 26], [-8, 20]], 'rgba(214,150,132,0.3)', 3);
    within(ctx, body, () => furFlow(ctx, [[-14, 0], [16, 8], [28, 20], [-2, 20]], 50, 2.8, 0.5, 'rgba(190,130,112,0.3)', 2551, 0.28));
    volume(ctx, body, { dark: 0.12, wide: 3.6, light: 0.04 });
    shape(ctx, body, null, edge, 0.55);
    // つばさ: かざきり羽が とき色（こい ももいろ）
    foldedWing(ctx, [-8, 0], [37, 19], 16, {
      prim: '#f2a892', primFringe: 'rgba(170,96,80,0.5)',
      sec: '#f6baa6', secFringe: 'rgba(176,104,88,0.5)',
      tert: '#fad8cc', tertFringe: 'rgba(186,124,108,0.55)',
      great: '#fde9e2', greatFringe: 'rgba(190,136,120,0.5)',
      median: '#fef2ee', medianFringe: 'rgba(194,146,132,0.45)',
      lesser: '#fff8f5', lesserLine: 'rgba(170,120,106,0.3)',
      edge: 'rgba(140,88,76,0.55)',
    }, { nPrim: 4, nSec: 4, primProj: 0.14, seed: 2552 });
    // うなじの 長い 羽（細い 羽が 1本ずつ、長さを 変えて くびの うしろへ たれる）
    const lens = [13.6, 8.6, 15, 9.6, 12.4, 7.4, 10.6];
    for (let k = lens.length - 1; k >= 0; k--) {
      const a = [-20.8 + k * 0.5, -41 + k * 1.15];
      const ang = 1.06 - k * 0.035 + (k % 2 ? 0.12 : -0.06);
      feather(ctx, a, [a[0] + Math.cos(ang) * lens[k], a[1] + Math.sin(ang) * lens[k]], 1.5, '#fff6f2', 'rgba(140,96,86,0.75)', { tip: 0.15, base: 0.6, bend: -0.9 });
    }
    // かお（あかい はだ）: おでこ → 目の うしろへ 細く のび、下は くちばしの ねもと・あごまで（まるい 玉に しない）
    patch(ctx, body, [[-32, -39.2], [-28.8, -41.4], [-24.8, -41], [-21.8, -39], [-21, -36.8], [-23.6, -35.6], [-26.4, -33.6], [-29.6, -32.4], [-32.2, -33.8]], red, 0.25);
    // くちばし（ほそく、ぜんたいが ゆるく 下へ まがる。くろ、先は あか）
    curvedBill(ctx, [[-31.4, -36.2], [-36.6, -35.4], [-42, -33.4], [-47, -30], [-51.4, -25.4], [-54.8, -19.8], [-56.6, -15]], 3, 1.1, '#2c2a2a', '#1c1a1a', '#0a0808', { tip: [0.84, '#d23a2a'] });
    birdEye(ctx, -26.4, -37.8, 1.3, { iris: '#f2e08a', pupil: 0.5 });
  },
};

// ---------- ハシビロコウ（しっちに じっと 立つ） ----------
// 資料の 数字: 高さ 110〜140cm。あたまと くちばしが とても 大きい（からだの 3ぶんの1）。くちばしは 19〜24cmで、あたまと 同じ くらい ふかく はばが ある。
// くびは 太く 中くらいで まっすぐ 立つ。あしは 長く（からだの ふかさの 1.3ばい）、ゆびが とても 長い。しっぽは みじかい。
// 色: ぜんたいに あおみの ある はいいろ。おおい羽は まんなかが すこし こい。かざきり羽は こい スレート色、おなかは うすい。
// あたまの うしろに 小さな かんむり羽。くちばしは うすい きいろがかった 角の 色に はいいろの まだら、上に 1本の うね、先は かぎ。目は うすい きいろ、あしは くろっぽい はいいろ
const SHOE_PARTS = [
  { e: [-12, -45, 12.4, 10.8] },
  ...neckParts([[-9, -38, 8.6], [-7, -25, 8], [-3, -11, 10.6]]),
  { e: [9, 8, 25, 16.6, 0.86] },
  { c: [18, 18, 10, 30, 37, 4] },
  { e: [11, 27, 7.4, 7] },
];
const shoebill = {
  group: 'shoebill', level: 2, similar: ['pelican', 'greyHeron', 'crane', 'dodo'],
  box: [-60, -58, 40, 78],
  draw(ctx) {
    const edge = '#3e4852';
    const legC = '#4c5158';
    const body = blob(SHOE_PARTS, { k: 4.5, step: 0.9 });
    shadowAt(ctx, 10, 74.6, 28, 2.6);
    longLeg(ctx, [19, 30], [23, 51], [20.6, 71], 3.4, '#3c4046', '#1a1c20', { size: 15, rings: 7 });
    longLeg(ctx, [11, 31], [15, 51], [10.6, 71], 3.4, legC, '#1a1c20', { size: 16, rings: 7 });
    tailFan(ctx, [27, 34], 1.05, 12, 5, 3, '#5a6672', 'rgba(30,38,46,0.6)', { fan: 0.08, tip: 0.6 });
    shape(ctx, body, lgrad(ctx, -24, -50, 24, 30, ['#a9b6c2', '#8c9aa8', '#6e7c8a']), null);
    // おなかは うすい はいいろ
    patch(ctx, body, [[-12, -4], [-2, 4], [4, 18], [10, 30], [0, 30], [-8, 16], [-13, 4]], 'rgba(196,206,216,0.55)', 3);
    within(ctx, body, () => {
      // むね・くびの やわらかい 羽の すじ
      furFlow(ctx, [[-16, -34], [-2, -36], [8, -12], [12, 10], [2, 28], [-10, 12], [-14, -10]], 120, 3, (x, y) => 1.25 + (x + 4) * 0.012, 'rgba(60,72,86,0.28)', 2561, 0.3);
      furFlow(ctx, [[-22, -52], [-4, -54], [0, -38], [-18, -38]], 40, 2, 0.5, 'rgba(50,60,72,0.3)', 2562, 0.26);
    });
    volume(ctx, body, { dark: 0.12, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.5);
    foldedWing(ctx, [-1, -6], [30, 38], 17.6, {
      prim: '#48525c', primFringe: 'rgba(130,142,154,0.5)',
      sec: '#525c68', secFringe: 'rgba(140,152,164,0.55)',
      tert: '#687482', tertFringe: 'rgba(176,188,200,0.7)',
      great: '#74808e', greatFringe: 'rgba(186,198,210,0.7)',
      median: '#7c8896', medianFringe: 'rgba(190,202,214,0.7)',
      lesser: '#84909e', lesserLine: 'rgba(40,50,62,0.4)',
      edge: 'rgba(30,38,48,0.55)',
    }, { nPrim: 4, nSec: 4, primProj: 0.14, seed: 2563 });
    // あたまの うしろの 小さな かんむり羽
    for (let k = 0; k < 3; k++) feather(ctx, [-4 + k * 0.5, -50.6 + k * 1.6], [2.4 + k * 0.6, -55 + k * 2.8], 1.8, '#8c9aa8', 'rgba(40,50,62,0.7)', { tip: 0.3, base: 0.6 });
    // くちばし（くつの 形。上の ふちは おでこから 先へ まっすぐ 下がり、先に かぎ。下の くちばしが ふくらむ。口の 線は まっすぐ）
    const horn = lgrad(ctx, -40, -55, -40, -28, ['#eadfba', '#d4c498', '#b2a27a']);
    const upper = [[-20, -54.6], [-30, -52.8], [-41, -48.8], [-50.6, -43.4], [-55, -39], [-56.2, -34, 1], [-53, -36.6], [-44, -38.4], [-32, -39.6], [-20, -40]];
    const lower = [[-20, -40], [-32, -39.6], [-44, -38.4], [-53, -36.6], [-52.4, -33.4], [-46.6, -29.8], [-37, -27.6], [-27.6, -28.4], [-20, -32]];
    beak(ctx, upper, lower, horn, '#c6b68c', '#4a4232');
    within(ctx, upper, () => {
      const r = seeded(2564);
      for (let k = 0; k < 9; k++) {
        const x = -26 - r() * 24;
        const y = -50 + r() * 9;
        shape(ctx, ell(x, y, 1.6 + r() * 2, 1 + r() * 1.2, 10), 'rgba(96,98,96,0.26)', null);
      }
      // 上の うね（まんなかの すじ）
      stroke(ctx, [[-21, -49.6], [-33, -47.4], [-45, -42.4], [-53.6, -36.4]], 'rgba(90,80,56,0.5)', 0.7);
      stroke(ctx, [[-21, -50.6], [-33, -48.6], [-45, -43.8], [-54, -37.8]], 'rgba(255,250,230,0.5)', 0.6);
    });
    within(ctx, lower, () => {
      const r = seeded(2565);
      for (let k = 0; k < 5; k++) shape(ctx, ell(-26 - r() * 22, -35.6 + r() * 5, 1.6 + r() * 1.6, 1 + r(), 10), 'rgba(96,98,96,0.24)', null);
    });
    // 先の かぎ（つめ）
    shape(ctx, [[-53.4, -40.6], [-55.2, -38.6], [-56.2, -34, 1], [-53, -36.6]], '#8a7c5a', '#4a4232', 0.35);
    shape(ctx, [[-25, -48.6], [-23.4, -48.2], [-23.8, -47.2], [-25.4, -47.6]], 'rgba(40,34,22,0.75)', null);
    // 目（うすい きいろ。おだやかに）
    birdEye(ctx, -13.6, -46.6, 2.6, { iris: '#e8dc9a', pupil: 0.46 });
  },
};

// ---------- タンチョウ（しつげんに 立つ） ----------
// 資料の 数字: 全長 約140cm。あたまは 小さく、くびは からだと 同じ くらい 長く ほぼ まっすぐ。くちばしは あたまの 1.5ばいで まっすぐ。
// あしは とても 長い（からだの ふかさの 2ばい）。ほんとうの しっぽは みじかく 白い。
// 色: あたまの てっぺんは あかい はだ。おでこ・目の 前・のど・くびは くろ。目の うしろから うなじへ 白い 帯。からだは まっ白。
// 次列・三列かざきりが くろく、長く たれて しっぽを おおう（おしりが くろく 見える）。くちばしは オリーブがかった きいろの 角の 色、あしは くろっぽい
const CRANE_PARTS = [
  { e: [-23, -67, 6.6, 5] },
  ...neckParts([[-20.6, -63.6, 3.6], [-18.6, -48, 3.7], [-20.6, -32, 4.2], [-20, -17, 5.4], [-11, -5, 8]]),
  { e: [8, 1, 27, 15, 0.28] },
  { c: [20, 5, 9.4, 36, 13, 4] },
  { e: [8, 13, 6.4, 6.4] },
];
const crane = {
  group: 'crane', level: 1, similar: ['greyHeron', 'greatEgret', 'flamingo'],
  box: [-50, -76, 50, 84],
  draw(ctx) {
    const black = '#1c1d21';
    const body = egret(ctx, {
      parts: CRANE_PARTS, center: [8, 1], seed: 2571,
      shadow: [7, 80.6, 28],
      legW: 3, legEdge: '#0e0f12',
      legs: [
        { hip: [14, 12], heel: [21, 45], foot: [19, 77.4], col: '#232529', size: 12 },
        { hip: [6, 12], heel: [9.6, 44.6], foot: [-1, 77.4], col: '#30333a', size: 12 },
      ],
      tail: [[31, 11], 0.5, 11],
      wing: [[-9, -2], [34, 14], 16],
      wingColors: { ...EGRET_WING, sec: black, secFringe: 'rgba(90,96,110,0.6)', tert: black, tertFringe: 'rgba(90,96,110,0.7)' },
      paint(b) {
        // くび（くろ）: おでこ・目の 前・のど〜くびの 下まで。くびの つけねは 白
        patch(ctx, b, [[-30.6, -69.6], [-25.6, -71.4], [-21.4, -69], [-19.6, -64], [-13.6, -58], [-13, -40], [-14, -26], [-13.6, -15], [-18, -11.6], [-27, -17], [-27, -34], [-25, -50], [-26, -60], [-30, -63]], black, 0.6);
        // 目の うしろ → うなじの 白い 帯
        patch(ctx, b, [[-23.4, -69.4], [-18, -71.6], [-14.6, -66], [-13.4, -54], [-13.4, -42], [-16.4, -41], [-17.4, -52], [-18.6, -61.6], [-22.6, -65.6]], '#fbfbfa', 0.5);
        // あたまの てっぺん（あかい はだ）
        patch(ctx, b, [[-29, -70], [-25.6, -73], [-20, -72.6], [-17.6, -70.6], [-21.6, -70], [-26, -69.6]], '#d6281e', 0.3);
      },
      plumes() {
        // たれる くろい 三列かざきり（しっぽを おおう）
        for (let k = 5; k >= 0; k--) {
          const a = [14 + k * 2.2, -7 + k * 2.2];
          feather(ctx, a, [a[0] + 24 - k * 0.6, a[1] + 26 + k * 1.2], 6, k % 2 ? '#25272c' : black, 'rgba(8,8,10,0.8)', { tip: 0.6, base: 0.7, bend: -3.4, fringe: 'rgba(96,104,120,0.5)', fringeW: 0.4 });
        }
      },
    });
    dagger(ctx, -29, -66.6, 17.6, 4.6, lgrad(ctx, -36, -69, -36, -65, ['#9a9462', '#c4bc84']), '#b4ac78', '#4a4630', { drop: 1.8, gape: [[-29, -66], [-26.6, -65.8]] });
    birdEye(ctx, -24.6, -68, 1.4, { iris: '#4a3018', pupil: 0.55 });
  },
};

// ---------- オオフラミンゴ（1本あしで 立つ） ----------
// 資料の 数字: せの 高さ 120〜150cm（フラミンゴで いちばん 大きい）。からだは 小さな たまご形。くびは あしと 同じ くらい 長く 大きな S字。
// あしは とても 長い（からだの ふかさの 2ばい より 長い）。くちばしは あたまの 1.3ばいで、とちゅうで 下へ おれる。
// 色: 白っぽい うすい ももいろ（ベニイロフラミンゴより ずっと うすい）。おおい羽が あか〜こい ももいろで、たたんだ つばさに 帯の ように 見える。
// かざきり羽は くろ（ほとんど かくれる）。くちばしは ももいろで 先だけ くろ。あしは ぜんぶ ももいろ。目は うすい きいろ。前の 3本の ゆびに 水かき
const FLAM_PARTS = [
  { e: [-31, -57.6, 6.4, 5.2] },
  ...neckParts([[-27.6, -59.6, 3], [-21.6, -63.6, 2.8], [-15.4, -58.4, 2.8], [-15.4, -45, 3], [-21.4, -31, 3.4], [-20, -17, 4.4], [-11, -5, 7]]),
  { e: [7, 0, 23, 13.4, 0.2] },
  { c: [19, 3, 8.4, 33, 10, 3.4] },
  { e: [7, 11, 5.4, 5.4] },
];
const flamingo = {
  group: 'flamingo', level: 1, similar: ['crane', 'ibis', 'greatEgret'],
  box: [-52, -68, 38, 90],
  draw(ctx) {
    const edge = '#b07880';
    const pink = '#f4a2ac';
    const pinkE = '#a8505e';
    const body = blob(FLAM_PARTS, { k: 4, step: 0.9 });
    shadowAt(ctx, 6, 87, 20, 2.2);
    // むこうの あしは たたむ（かかとが うしろへ つき出て、足先は おなかの 下）
    shank(ctx, [12, 9], [26, 25], 3.6, 2.4, '#e08c98', pinkE, { rings: 0 });
    disc(ctx, 26.4, 25.6, 1.9, '#e08c98', pinkE, 0.35);
    shank(ctx, [25.6, 26], [8, 21.6], 2.3, 2, '#e08c98', pinkE, { rings: 5 });
    shape(ctx, [[8.6, 20.2], [3.6, 21.4], [1, 24.6], [4.6, 24.6], [8.6, 23]], '#e08c98', pinkE, 0.3);
    // てまえの あし（まっすぐ 立つ。水かきの 足）
    longLeg(ctx, [7, 10], [9.6, 47], [8, 84], 2.4, pink, pinkE, { web: true, size: 12, rings: 12, tibia: 1.5 });
    tailFan(ctx, [30, 8], 0.4, 11, 4.2, 3, '#f8c8cc', 'rgba(160,90,100,0.6)', { fan: 0.08, tip: 0.6 });
    shape(ctx, body, lgrad(ctx, -24, -60, 20, 16, ['#fffafa', '#fdeff0', '#f5d6da']), null);
    patch(ctx, body, [[-12, 4], [4, 8], [20, 10], [32, 14], [10, 18], [-8, 14]], 'rgba(226,150,160,0.32)', 3);
    within(ctx, body, () => furFlow(ctx, [[-14, -2], [14, 4], [24, 14], [-2, 14]], 40, 2.6, 0.4, 'rgba(206,130,142,0.3)', 2581, 0.28));
    volume(ctx, body, { dark: 0.12, wide: 3.2, light: 0.04 });
    shape(ctx, body, null, edge, 0.55);
    // つばさ: おおい羽が あか〜こい ももいろ、かざきり羽は くろ
    foldedWing(ctx, [-9, -3], [34, 12.6], 13.6, {
      prim: '#2a2226', primFringe: 'rgba(110,90,96,0.5)',
      sec: '#342a2e', secFringe: 'rgba(120,96,102,0.5)',
      tert: '#fbd9dc', tertFringe: 'rgba(190,110,122,0.6)',
      great: '#f6a8b0', greatFringe: 'rgba(200,90,106,0.6)',
      median: '#ee7e8c', medianFringe: 'rgba(196,70,90,0.6)',
      lesser: '#f08c98', lesserLine: 'rgba(170,60,80,0.4)',
      edge: 'rgba(150,70,86,0.55)',
    }, { nPrim: 3, nSec: 3, primProj: 0.14, seed: 2582 });
    // くちばし（ももいろ。とちゅうで 下へ おれ、先だけ くろ）
    const upper = [[-36, -61.4], [-41, -61.8], [-45.6, -59.8], [-48.8, -55.2], [-49.8, -49.6], [-48.6, -45.6, 1], [-47, -50.2], [-44.6, -54.2], [-41, -56.4], [-36.2, -57.6]];
    const lower = [[-36.2, -57.6], [-41, -56.4], [-44.6, -54.2], [-47, -50.2], [-48.6, -45.6, 1], [-45.2, -46], [-41.8, -48.8], [-38.4, -52.2], [-35.8, -54.6]];
    beak(ctx, upper, lower, '#f6aeb6', '#f09aa6', '#8a4450');
    for (const part of [upper, lower]) {
      within(ctx, part, () => shape(ctx, [[-54, -51.8], [-45.4, -52.8], [-43, -49], [-42.4, -43], [-54, -43]], '#231d1f', null));
      shape(ctx, part, null, '#5a2a34', 0.35);
    }
    stroke(ctx, [[-36.2, -57.6], [-41, -56.4], [-44.6, -54.2], [-47, -50.2], [-48.4, -46]], '#5a2a34', 0.3);
    birdEye(ctx, -32, -59, 1.3, { iris: '#f0e098', pupil: 0.45 });
  },
};

// ---------- セイタカシギ（オス。浅い 水に 立つ） ----------
// 資料の 数字: 全長 約37cm。あたまは 小さく、くびは ほっそり（からだの 半分）。くちばしは はりの ように 細く まっすぐで あたまの 1.5ばい。
// あしは とても 長い（からだの ふかさの 1.5〜2ばい）。しっぽは みじかく、つばさの 先が しっぽを こえる。
// 色: せなか・つばさは くろ（オスは みどりの つや）。なつの オスは あたまの てっぺん〜くびの うしろも くろ。のこりは 白。
// くちばしは くろ、目は あか、あしは ピンク。うしろの ゆびは ない
const STILT_PARTS = [
  { e: [-19, -21, 5.6, 5] },
  ...neckParts([[-17.4, -17.6, 3.1], [-14.4, -9.6, 3.6], [-9, -3, 5.4]]),
  { e: [4, 0, 19, 9.6, 0.14] },
  { c: [14, 0, 6, 29, 4, 2.4] },
  { e: [4.6, 7.6, 4, 4] },
];
const sandpiper = {
  group: 'stilt', level: 3, similar: ['plover', 'littleEgret', 'tern'],
  box: [-42, -28, 40, 56],
  draw(ctx) {
    const pink = '#f08ea4';
    const pinkE = '#a04a62';
    const black = '#1d1f23';
    const body = blob(STILT_PARTS, { k: 3.5, step: 0.8 });
    // あし（ピンク。むこうは 半歩 うしろ。かかとの ふしは うしろ）
    longLeg(ctx, [8, 8], [14.6, 27], [13, 49.6], 1.9, '#dc7c92', pinkE, { size: 8, rings: 8, hallux: false, tibia: 1.4 });
    longLeg(ctx, [3.6, 8], [7.6, 28], [1, 49.6], 1.9, pink, pinkE, { size: 8.6, rings: 8, hallux: false, tibia: 1.4 });
    water(ctx, 4, 50.6, 34, 3.6);
    tailFan(ctx, [24, 3], 0.2, 9, 3.4, 3, '#dfe3e8', 'rgba(80,90,104,0.6)', { fan: 0.08, tip: 0.6 });
    shape(ctx, body, lgrad(ctx, -20, -24, 10, 10, ['#ffffff', '#f5f7f9', '#dbe2ea']), null);
    patch(ctx, body, [[-8, 3], [6, 5], [20, 5], [26, 8], [6, 11], [-6, 9]], 'rgba(132,150,178,0.32)', 2.4);
    // あたまの てっぺん〜くびの うしろ・せなかの くろ
    patch(ctx, body, [[-23.6, -24], [-19, -27], [-14, -23.6], [-12.4, -15], [-9, -8], [-4, -6], [-9, -3.6], [-13.6, -9], [-16, -17.6], [-18.6, -22.4], [-23, -22.6]], black, 0.4);
    patch(ctx, body, [[-9, -5], [0, -10.6], [14, -8.6], [28, 0], [30, 5], [14, 0], [0, -1], [-8, -1]], black, 0.6);
    volume(ctx, body, { dark: 0.12, wide: 2.8, light: 0.04 });
    shape(ctx, body, null, '#5a6470', 0.5);
    foldedWing(ctx, [-8, -1], [36, 7], 9.6, {
      prim: '#17181b', primFringe: 'rgba(90,110,110,0.5)',
      sec: '#1b1d20', secFringe: 'rgba(90,120,116,0.5)',
      tert: '#202428', tertFringe: 'rgba(96,130,124,0.6)',
      great: '#22262a', greatFringe: 'rgba(100,136,128,0.6)',
      median: '#24282c', medianFringe: 'rgba(100,136,128,0.6)',
      lesser: '#24282c', lesserLine: 'rgba(110,146,138,0.45)',
      edge: 'rgba(6,8,10,0.7)',
    }, { nPrim: 4, nSec: 3, primProj: 0.3, seed: 2591 });
    dagger(ctx, -24, -20.8, 16.6, 1.9, '#1a1a1c', '#1a1a1c', '#060608', { drop: 0.5, nostril: false });
    birdEye(ctx, -20.6, -22, 1.4, { iris: '#c41c1c', pupil: 0.5 });
  },
};

// ---------- コチドリ（なつ。じゃりの 上に 立つ） ----------
// 資料の 数字: 全長 約16cm。あたまは まるく 大きめ（からだの 3ぶんの1）、目が 大きい。くちばしは みじかい（あたまの 半分）。
// あしは 中くらい（からだの ふかさの 半分〜3ぶんの2）。しっぽは からだの 3ぶんの1、つばさの 先は しっぽの 先と 同じ くらい。うしろの ゆびは ない。
// 色: おでこは 白、その 上に くろい 帯。あたまの てっぺん〜うなじ・せなかは 砂色。くちばしの ねもとから 目を とおる くろい 帯。
// 目の まわりに はっきりした きいろい わ。のどから くびを 1しゅうする 白い えり、その 下に くろい むねの 帯。おなかは 白。くちばしは くろ、あしは きいろっぽい はだ色
const PLOVER_PARTS = [
  { e: [-17, -12, 9.4, 8.8] },
  { e: [-8, 3, 12.4, 11.6] },
  { e: [3, 2, 20, 12.4, 0.12] },
  { c: [12, 1, 8.6, 27, 6, 3.6] },
  { e: [2.4, 11.6, 5, 4] },
];
const plover = {
  group: 'plover', level: 3, similar: ['sandpiper', 'sparrow', 'wagtail'],
  box: [-36, -24, 42, 32],
  draw(ctx) {
    const sand = '#a68c68';
    const black = '#1e1b18';
    const legC = '#d8b272';
    const legE = '#6e4e22';
    const body = blob(PLOVER_PARTS, { k: 5, step: 0.8 });
    shadowAt(ctx, 2, 28.6, 26, 2);
    // じゃり（小石）
    for (const [x, y, rx, ry, c] of [[-24, 28.4, 3.4, 1.6, '#b9b2a6'], [-13, 29.4, 2.4, 1.3, '#a39c90'], [16, 29, 3, 1.5, '#b0a99c'], [27, 28.6, 2.2, 1.2, '#c2bbae'], [-31, 29.2, 1.8, 1, '#a8a195']]) shape(ctx, ell(x, y, rx, ry, 12), c, 'rgba(70,64,56,0.5)', 0.3);
    shank(ctx, [7, 12], [8, 26], 2.3, 1.9, '#c09a5e', legE, { rings: 5 });
    groundFoot(ctx, 8, 26.6, 7, '#c09a5e', legE, { hallux: false, w: 1.5 });
    shank(ctx, [1, 12.6], [0.4, 26], 2.4, 2, legC, legE, { rings: 5 });
    groundFoot(ctx, 0.4, 26.6, 7.6, legC, legE, { hallux: false, w: 1.6 });
    tailFan(ctx, [23, 5.4], 0.22, 15, 4, 4, '#7a664a', 'rgba(50,38,24,0.6)', { fan: 0.07, tip: 0.6, colors: ['#74603e', '#7a664a', '#8a7454', '#f2efe8'] });
    shape(ctx, body, lgrad(ctx, -20, -14, 10, 14, ['#ffffff', '#f4f2ee', '#dcd8d0']), null);
    // あたまの てっぺん〜うなじ・せなか（砂色）
    patch(ctx, body, [[-21.6, -18.6], [-16, -21.6], [-9.6, -18.6], [-7.6, -12.6], [-9.6, -9], [-13.6, -13.4], [-20.6, -16.4]], sand, 0.6);
    patch(ctx, body, [[-10, -7.6], [0, -11.6], [16, -8], [30, 2], [30, 9], [12, 4], [-2, 2.6], [-9.6, -1]], sand, 1);
    // むねの くろい 帯（くびを 1しゅうする）
    patch(ctx, body, [[-10.6, -9], [-7.4, -8.6], [-6.6, -4], [-10, 2.6], [-15.6, 7], [-21.6, 5.6], [-21, 1.6], [-15.6, 0.6], [-11.6, -3.6]], black, 0.4);
    // おでこの くろい 帯・目を とおる くろい 帯
    patch(ctx, body, [[-25.4, -15], [-22, -19.6], [-17.6, -21.2], [-16.6, -19], [-20.6, -17.6], [-23.6, -13.8]], black, 0.3);
    patch(ctx, body, [[-26.4, -13.2], [-21, -14.8], [-14, -13.6], [-10.4, -10.4], [-12.6, -8.4], [-17, -9.4], [-21, -10.6], [-26, -10.8]], black, 0.4);
    within(ctx, body, () => furFlow(ctx, [[-22, -2], [-6, 4], [12, 8], [8, 14], [-12, 13]], 50, 2.2, 0.6, 'rgba(150,144,132,0.3)', 2601, 0.26));
    volume(ctx, body, { dark: 0.11, wide: 3, light: 0.06 });
    shape(ctx, body, null, '#5c5040', 0.5);
    foldedWing(ctx, [-8, 0.6], [29, 8.6], 11, {
      prim: '#4e4030', primFringe: 'rgba(170,150,116,0.6)',
      sec: '#6e5c42', secFringe: 'rgba(196,176,140,0.7)',
      tert: '#8e7856', tertFringe: 'rgba(214,196,160,0.85)',
      great: '#9a8460', greatFringe: 'rgba(220,202,168,0.85)',
      median: '#a28a66', medianFringe: 'rgba(222,206,172,0.85)',
      lesser: sand, lesserLine: 'rgba(70,54,34,0.4)',
      edge: 'rgba(50,38,24,0.55)',
    }, { nPrim: 4, nSec: 3, primProj: 0.24, seed: 2602 });
    dagger(ctx, -25.8, -11.8, 7.4, 2.8, '#211d1a', '#2a2622', '#0a0808', { drop: 0.6, nostril: false });
    birdEye(ctx, -19, -12.6, 1.8, { iris: '#1a120c', ring: { color: '#f4d21c', w: 0.75, edge: 'rgba(120,96,10,0.8)' } });
  },
};

// ---------- ヤンバルクイナ（もりの 地面に 立つ） ----------
// 資料の 数字: 全長 約30cm。ニワトリの ように がっしり。くびは みじかい。くちばしは 太く あたまと 同じ 長さ。
// あしは 太く 長い（からだの ふかさと 同じ くらい）。しっぽは ほとんど 見えず、つばさも みじかい（とべない）。
// 色: あたまの てっぺん・うなじ・せなか・つばさは くらい オリーブがかった ちゃいろ。かおと のどは くろく、目の うしろから くびの よこへ 白い 線。
// むね〜おなか・わきは くろと 白の こまかい よこじま。くちばしは あかで 先が 白っぽい。あしは あかくて 太い。目は あか
const RAIL_PARTS = [
  { e: [-21, -15, 8.4, 7.4] },
  ...neckParts([[-18, -11, 6.2], [-13, -4, 8.4], [-8, 0, 11]]),
  { e: [5, 2, 22, 14.6, 0.06] },
  { c: [18, 0, 10.4, 27.6, 2.4, 6.6] },
  { e: [5, 14, 7.4, 6] },
];
const okinawaRail = {
  group: 'rail', level: 3, similar: ['coot', 'chicken', 'ptarmigan'],
  box: [-46, -25, 38, 46],
  draw(ctx) {
    const red = '#e0422c';
    const redE = '#7a1c10';
    const olive = '#6a5c34';
    const body = blob(RAIL_PARTS, { k: 4.5, step: 0.9 });
    shadowAt(ctx, 4, 42.4, 28, 2.2);
    // あし（あかくて 太い。むこうは 半歩 うしろ）
    longLeg(ctx, [10, 15], [16, 26], [14, 39.6], 3.3, '#c2361f', redE, { size: 11, rings: 4, tibia: 1.5 });
    longLeg(ctx, [3, 15], [7.6, 27], [1.6, 39.6], 3.4, red, redE, { size: 11.6, rings: 4, tibia: 1.5 });
    shape(ctx, body, lgrad(ctx, -20, -22, 20, 16, ['#7c6c40', olive, '#544826']), null);
    // むね〜おなか・わき（くろに 白の こまかい よこじま）
    const under = [[-25, -7], [-12, -5.6], [2, 1.6], [20, 5], [34, 9], [24, 20], [0, 22], [-16, 14], [-25, 3]];
    patch(ctx, body, under, '#24221e', 1);
    within(ctx, body, () => bars(ctx, under, -8, 23, 1.35, 'rgba(244,242,236,0.95)', 0.45, 2611, { slope: 0.1, wave: 0.22, seg: 4.4, x0: -28, x1: 36 }));
    // かおと のど（くろ）、目の うしろ → くびの よこの 白い 線
    patch(ctx, body, [[-29.6, -17], [-25, -19.4], [-18.4, -18.4], [-14, -14.4], [-12, -8], [-14, -3], [-20, -3.6], [-26, -7.6], [-29.6, -12]], '#1d1b19', 0.5);
    patch(ctx, body, [[-18.6, -16.2], [-14.4, -14.4], [-11, -9], [-9, -2.4], [-11.4, -1.4], [-13.6, -7], [-16, -11.6], [-19, -14.2]], '#f6f4ee', 0.4);
    within(ctx, body, () => furFlow(ctx, [[-22, -22], [-10, -18], [10, -12], [26, -6], [26, 0], [0, -4], [-14, -12]], 70, 2.4, 0.3, 'rgba(40,32,14,0.3)', 2612, 0.28));
    volume(ctx, body, { dark: 0.13, wide: 4, light: 0.08 });
    shape(ctx, body, null, '#342c16', 0.5);
    foldedWing(ctx, [-6, 1.6], [25, 8.6], 12.6, {
      prim: '#4a3e22', primFringe: 'rgba(130,114,70,0.6)',
      sec: '#54462a', secFringe: 'rgba(136,120,76,0.6)',
      tert: '#5e502e', tertFringe: 'rgba(146,130,84,0.7)',
      great: '#655632', greatFringe: 'rgba(150,134,88,0.7)',
      median: '#6a5c34', medianFringe: 'rgba(154,138,92,0.7)',
      lesser: olive, lesserLine: 'rgba(40,32,14,0.4)',
      edge: 'rgba(36,28,12,0.55)',
    }, { nPrim: 3, nSec: 3, primProj: 0.14, seed: 2613 });
    // くちばし（太い。あか、先は 白っぽい）
    dagger(ctx, -28.6, -14.2, 14.6, 5.6, lgrad(ctx, -34, -17, -34, -13, ['#c4301e', '#ea4c34']), '#d83c28', '#6a160c', { drop: 1.6, tip: [0.74, '#f0dcc6'], gape: [[-28.6, -13.6], [-26.4, -13.4]] });
    birdEye(ctx, -22.2, -15.6, 1.7, { iris: '#d2281c', pupil: 0.5 });
  },
};

export const SPECIES = {
  nightHeron,
  cattleEgret,
  littleEgret,
  intermediateEgret,
  greatEgret,
  ibis,
  shoebill,
  crane,
  flamingo,
  sandpiper,
  plover,
  okinawaRail,
};

export const MARK_POINTS = {
  nightHeron: [[4, -10], [-21.4, -18], [8, -6], [-10, -6]],
  cattleEgret: [[-19, -32], [-37, -25.8], [-15, -13], [16, 8]],
  littleEgret: [[-8, 47], [-40, -49.4], [-12, -42], [10, 0]],
  intermediateEgret: [[-41.6, -45.2], [-28, -44.6], [-21.6, -51.6], [8, 63]],
  greatEgret: [[-18, -34], [-44, -68], [-22.4, -68.4], [8, 72]],
  ibis: [[-27.6, -37], [-49, -28], [20, 10], [-14, -33]],
  shoebill: [[-40, -42], [4, 2], [0, -53], [4, 72]],
  crane: [[-23.6, -71.4], [-21, -40], [34, 16], [2, 2]],
  flamingo: [[-6, 3], [-46, -52], [0, -8], [9, 60]],
  sandpiper: [[5, 38], [10, -5], [-34, -20.4], [-20.6, -22]],
  plover: [[-19, -12.6], [-15, 3], [-21.6, -18.6], [10, -5]],
  okinawaRail: [[-36, -13.4], [-14, -9], [8, 12], [26, 2]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
