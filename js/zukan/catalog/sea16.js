// catalog/sea16.js — うみの ずかん画（v0.53.0 で 足した 160種の うち 5種）。部品は sea.js・draw.js。きまりは sea.js の 先頭と 同じ。
// ダンゴウオ・シノノメサカタザメ・シビレエイ・ニシキテグリ・キンチャクガニ。
// 5種とも 写真は 開けなかったので、つくりは 文の 資料（ひれの かず・からだの 比・もようの 説明）だけで きめた。
// かげの 形が ほかの 絵と わかれる ように 見る むきを きめた（丸・ななめ上・ななめに ねかせた 円・4つの ひれ・ひろげた 2本の うで）

import {
  PI, sym, ell, trace, shape, stroke, disc, oval, within,
  vgrad, hgrad, lgrad, rgrad, seeded, bbox, resample,
} from '../draw.js';
import { mirrorY, snake } from './sea.js';

// ---------- 部品 ----------

const mixPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// つけねに 線を 引かない ひれ。つけねの 色を からだと 同じに して、そのまま からだから 生えて 見える ように する
// （つけねまで ふちどると、べつの うちわを はった ように 見えた）。base・tip は 同じ むきに ならべる。bow = すじの まがり
function softFin(ctx, base, tip, { tone, edge, n = 12, ray = 'rgba(0,0,0,0.25)', rayW = 0.45, light = 'rgba(255,255,255,0.22)', width = 0.55, bow = 0, over = null, fade = null }) {
  const B = resample(base, n);
  const T = resample(tip, n);
  const pts = [...B, ...T.slice().reverse()];
  const c = mixPt(B[0], B[n - 1], 0.5);
  const r = Math.max(...T.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
  shape(ctx, pts, rgrad(ctx, c[0], c[1], r, tone), null);
  within(ctx, pts, () => {
    over?.(ctx, B, T);
    for (let i = 0; i < n; i++) {
      const b0 = fade ? mixPt(B[i], T[i], fade[1] * 0.7) : B[i]; // からだに かさなる ひれは すじも とちゅうから
      const m = mixPt(B[i], T[i], 0.55);
      const dx = T[i][0] - B[i][0];
      const dy = T[i][1] - B[i][1];
      const mid = [m[0] - dy * bow, m[1] + dx * bow];
      if (i < n - 1) {
        // すじと すじの あいだの うすい まくに 光を ひとすじ
        const m2 = mixPt(mid, mixPt(B[i + 1], T[i + 1], 0.55), 0.5);
        stroke(ctx, [fade ? mixPt(b0, m2, 0.3) : mixPt(B[i], B[i + 1], 0.5), m2, mixPt(T[i], T[i + 1], 0.5)], light, rayW * 1.4);
      }
      stroke(ctx, [b0, mid, T[i]], ray, rayW);
    }
  });
  // fade = からだの 上に かさなる ひれ: ふちの 線も つけねへ むかって きえる（[きえる 所, 出る 所] の わりあい）
  stroke(ctx, [B[0], ...T, B[n - 1]], fade ? rgrad(ctx, c[0], c[1], r * fade[1], [`rgba(${edge},0)`, `rgba(${edge},1)`], c[0], c[1], r * fade[0]) : edge, width);
  return pts;
}

// ぬれた はだの やわらかい 光（ふちが ぼける だ円）。形の 中だけに 描く
function sheen(ctx, x, y, r, sy, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, sy);
  ctx.fillStyle = rgrad(ctx, 0, 0, r, [`rgba(255,255,255,${alpha})`, `rgba(255,255,255,${alpha * 0.45})`, 'rgba(255,255,255,0)']);
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

// ふちへ むかって くらく なる まるみ。こまかい 18だんで ぼかす（だんが 少ないと ふちに 平行な 線が 見えた）
function softEdge(ctx, pts, wide, dark, n = 18, rgb = '0,0,0') {
  within(ctx, pts, () => {
    for (let i = 1; i <= n; i++) shape(ctx, pts, null, `rgba(${rgb},${dark / n})`, (wide * 2 * i) / n);
  });
}

// 大きさ・形の ふぞろいな まだら 1つ
function patch(ctx, x, y, r, color, rnd, n = 8, flat = 1) {
  const pts = [];
  const a0 = rnd() * PI;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * PI * 2;
    const k = r * (0.72 + rnd() * 0.5);
    pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k * flat]);
  }
  shape(ctx, pts, color, null);
}

// ---------- ダンゴウオ ----------
// 2〜3センチの まるい 魚。はだは つるつる（こぶが ある コンペイトウとは ちがう）。おなかの きゅうばんで 石に くっつく。
// 真横だと ただの 丸に なるので すこし 前から 見て、せびれ・おびれ・むなびれを 丸の りんかくから 出した。
// よこを 向いた つやつやの 玉に ひれを ならべると、台に のった 金魚の おもちゃに 見えた。それで
// (1) 顔を こちらへ 向けて 両目と 口を 顔の 中に そろえる (2) はだに ふぞろいな むらを 入れ、光は 小さく する
// (3) ひれは からだと 同じ 赤から はじめて 先だけ すけさせる (4) 石は でこぼこの 岩の かけらに して、おなかを ぴったり つける
// 目: まっ黒で 大きな 目は ぬいぐるみの ボタンに 見えたので、ひとみの まわりに くらい 虹彩を 見せる
// （虹彩を ひろく あかるく すると、フクロウや まんがの 目に 見えた）。虹彩の はばを ぐるりと 同じに すると やはり ボタンに なるので、
// ひとみは すこし 前と 上に よせ、金色の ふちは 下の うしろだけに 出す。上は まぶたの ように はだが かぶさる。look ＝ ひとみの よこの むき
function lumpEye(ctx, x, y, rx, ry, C, look = 0) {
  for (let i = 1; i <= 14; i++) oval(ctx, x + 0.2, y + ry * 0.12, rx * (0.98 + i * 0.03), ry * (0.98 + i * 0.03), `rgba(${C.skin},0.03)`);
  oval(ctx, x, y, rx, ry, vgrad(ctx, y - ry, y + ry, [C.dark, C.dark, C.iris, C.pale]), `rgba(${C.skin},0.8)`, 0.4);
  const ball = ell(x, y, rx, ry, 24);
  within(ctx, ball, () => {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2;
      stroke(ctx, [[x + Math.cos(a) * rx * 0.66, y + Math.sin(a) * ry * 0.66], [x + Math.cos(a + 0.05) * rx * 0.96, y + Math.sin(a + 0.05) * ry * 0.96]], i % 3 ? `rgba(${C.ray},0.16)` : 'rgba(40,14,6,0.4)', 0.4, false);
    }
    const [px, py] = [x + rx * look, y - ry * 0.1];
    for (let i = 1; i <= 5; i++) stroke(ctx, Array.from({ length: 9 }, (_, q) => { // 金色の ふち: まんなかが こく、両はしは きえる
      const a = 0.62 + (q / 8 - 0.5) * (2.9 - i * 0.44);
      return [px + Math.cos(a) * rx * 0.71, py + Math.sin(a) * ry * 0.71];
    }), `rgba(${C.ray},0.17)`, rx * 0.09);
    shape(ctx, ell(px, py, rx * 0.7, ry * 0.69, 16).map(([a, b]) => [a - (a < px ? rx * 0.05 : 0), b]), '#110909', null);
    oval(ctx, px + rx * 0.1, py + ry * 0.36, rx * 0.34, ry * 0.16, 'rgba(150,104,84,0.2)');
    for (let i = 1; i <= 7; i++) stroke(ctx, [[x - rx * 1.02, y - ry * 0.12], [x - rx * 0.64, y - ry * 0.78], [x, y - ry * 1.02], [x + rx * 0.68, y - ry * 0.84], [x + rx * 1.02, y - ry * 0.3]], `rgba(${C.skin},0.12)`, i * rx * 0.08);
    oval(ctx, px - rx * 0.24, py - ry * 0.26, rx * 0.12, ry * 0.09, 'rgba(255,255,255,0.78)');
  });
}
// 口: 両目の まんなかの 下に ある 小さな まるい 口。ちいさく もりあがった 口もとの 先が すこし 上むきに あく
// （目の 下に まっすぐな 線を 1本 引くと、むっとした 人の 顔に 見えた。くちびるを べつの 色で ふちどると 人の くちびるに、
// 口の はしを 上げ下げすると わらった 顔・ないた 顔に なるので、上も 下も まるい ちいさな あなに して、くちびるは はだに 近い 色に する）
function lumpMouth(ctx, x, y, rgb, lip, k = 1) {
  const L = (list) => list.map(([a, b]) => [x + a * k, y + b * k]);
  for (let i = 1; i <= 14; i++) oval(ctx, x, y - 0.4 * k, 0.56 * i * k, 0.4 * i * k, `rgba(${lip},0.036)`); // 口もとの もりあがり
  for (let i = 1; i <= 10; i++) oval(ctx, x + 0.3 * k, y + 5 * k, 0.56 * i * k, 0.17 * i * k, `rgba(${rgb},0.025)`); // あごの 下の かげ
  const gape = L([[-3.7, -0.3], [-2.7, -1.2], [-1.1, -1.6], [0.9, -1.6], [2.7, -1.15], [3.9, -0.3], [2.9, 0.95], [1.2, 1.6], [-0.9, 1.6], [-2.8, 0.9]]);
  shape(ctx, gape, vgrad(ctx, y - 1.8 * k, y + 1.6 * k, [`rgba(${rgb},1)`, `rgba(${rgb},0.95)`, `rgba(${rgb},0.72)`]), null);
  for (let i = 1; i <= 4; i++) { // くちびるの あつみ: はだより すこし あかるい だけ
    stroke(ctx, L([[-4.3, -0.7], [-3, -1.9], [-1.2, -2.4], [1, -2.4], [3.1, -1.85], [4.5, -0.7]]), `rgba(${lip},0.09)`, i * 0.42 * k);
    stroke(ctx, L([[-4, 0.9], [-2.4, 2.1], [0.1, 2.6], [2.5, 2.15], [4.3, 0.9]]), `rgba(${lip},0.12)`, i * 0.42 * k);
  }
  stroke(ctx, L([[-3, 3], [0.1, 3.8], [3.2, 3]]), `rgba(${rgb},0.1)`, 0.5 * k); // くちびるの 下の くぼみ。こく すると 人形の くちびるに 見えた
}
// はだの むら: 1つの まだらを すこしずつ 小さく かさねて ふちを ぼかす（はっきりした 丸を ちらすと 水玉の おもちゃに 見えた）
function cloud(ctx, x, y, r, rgb, al, rnd, flat = 0.8) {
  const form = Array.from({ length: 9 }, (_, i) => [Math.cos((i / 9) * PI * 2) * (0.6 + rnd() * 0.7), Math.sin((i / 9) * PI * 2) * (0.6 + rnd() * 0.7) * flat]);
  for (let i = 0; i < 9; i++) shape(ctx, form.map(([a, b]) => [x + a * r * (1.35 - i * 0.12), y + b * r * (1.35 - i * 0.12)]), `rgba(${rgb},${al / 9})`, null);
}
// からだの ふち。1本の つづいた 線で かき、ひれの つけねの 所（skip）では ほそく する。4つめが 1 の 所（しっぽの つけね）だけは
// 先を とがらせて きえる（つけねごとに 線を 切ると、みじかい 黒い 切れはしが のこり、ひれも はりつけた ように 見えた）
function openEdge(ctx, pts, skip, edge, width) {
  const n = 160;
  const all = resample([...pts, pts[0]], n).slice(0, -1);
  const wide = (q) => Math.min(...skip.map(([x, y, r, open]) => {
    const t = Math.max(0, Math.min(1, (Math.hypot(q[0] - x, q[1] - y) - r * (open ? 1 : 0.7)) / (r * 0.8)));
    return open ? t : 0.42 + 0.58 * t;
  }));
  const cutAt = all.findIndex((q) => wide(q) === 0); // きれめから かきはじめる
  const L = [...all.slice(cutAt), ...all.slice(0, cutAt)].filter((q) => wide(q) > 0);
  shape(ctx, snake(L, L.map((q) => Math.max(0.02, wide(q) * width)), L.length).outline, edge, null);
}
// おなかの きゅうばん（はらびれが 変わった もの）。あつみの ある にくの わで、岩に ぴったり つく。上の はんぶんは おなかに かくれる。
// ふちを ギザギザや なみなみに すると えりかざりや しきものに 見えたので、ふちは なめらかな 1本の 線に して、内がわの 浅い くぼみだけで 分ける
function sucker(ctx, x, y, rx, ry, C, slope = 0) {
  const at = (a, k) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k + Math.cos(a) * slope];
  const N = 15;
  const rim = Array.from({ length: N * 4 }, (_, i) => at((i / (N * 4)) * PI * 2, 1 + 0.012 * Math.sin((i / (N * 4)) * PI * 10)));
  shape(ctx, rim, vgrad(ctx, y - ry, y + ry, [C.deep, C.mid, C.light, C.mid]), C.edge, 0.55);
  within(ctx, rim, () => {
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * PI * 2;
      for (let q = 1; q <= 4; q++) stroke(ctx, [at(a, 0.7), at(a, 1.02)], `rgba(${C.shade},0.045)`, q * 0.45, false);
    }
    for (let i = 1; i <= 10; i++) shape(ctx, ell(x, y - ry * 0.45, rx * (0.72 + i * 0.03), ry * (0.6 + i * 0.05)), `rgba(${C.shade},0.07)`); // おなかの かげ
    stroke(ctx, Array.from({ length: 16 }, (_, i) => at(0.35 + (i / 15) * (PI - 0.7), 0.9)), 'rgba(255,255,255,0.35)', 0.7);
  });
}

// 点は しっぽの つけねから はじめる（かおの 前から はじめると、線の はじまりと おわりが ほおで 小さく おれて 見えた）
const DANGO = [[58, -4.6], [58.4, 6], [53, 8.6], [46.6, 13], [38.6, 20.6], [27, 28.6], [12, 34], [-6, 36], [-22, 34.8], [-35, 29.4], [-44.4, 21], [-49.4, 12.4], [-51.5, 4], [-51.5, -4], [-49.8, -12], [-45.4, -21.2], [-37.4, -30.4], [-25.6, -37.4], [-10, -40.6], [6, -39.4], [20, -34.8], [31.4, -27], [40, -17.6], [46.4, -9.8], [53, -5.8]];
const dangoLumpsucker = {
  group: 'lumpsucker', level: 2, similar: ['puffer', 'porcupinefish', 'frogfish'],
  box: [-60, -52, 74, 50],
  draw(ctx) {
    const edge = '#7c1c18';
    // つけねから なかほどまで からだと 同じ 赤。先だけ うすい まくに なる
    const fin = { tone: ['#b8342e', '#cf4c40', '#dc6e5e', '#eaa090', '#f2c0b2'], edge: 'rgba(150,48,40,0.85)', width: 0.45, ray: 'rgba(140,36,30,0.34)', rayW: 0.42, light: 'rgba(255,220,208,0.24)' };
    // 岩の はし: 左の 下から 右の 上へ のぼる でこぼこの 岩。魚の 下だけに 小さく おくと かざりの 台に 見えたので、
    // 右へ ながく つづけ、上に 赤い 海そうを はやす（ダンゴウオは 海そうの はえた 岩に つく）
    const weed = (x, y, h, seed) => {
      const r = seeded(seed);
      const twig = (p, a, l, w, d) => {
        const q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l];
        shape(ctx, snake([p, mixPt(p, q, 0.5).map((v) => v + (r() - 0.5) * 0.6), q], [w, w * 0.8, w * 0.6], 8).outline, d ? '#a8535a' : '#8f434c', null);
        if (d < 3) for (const s of d ? [-0.5, 0.46] : [-0.42, 0.06, 0.5]) twig(q, a + s + (r() - 0.5) * 0.3, l * (0.66 + r() * 0.2), w * 0.7, d + 1);
      };
      twig([x, y], -PI / 2 + (r() - 0.5) * 0.3, h, 1.5, 0);
    };
    const stone = [[-40, 47.4], [-39, 44.4], [-33, 42.8], [-27, 38.8], [-19, 37], [-9, 36.8], [2, 36.2], [13, 37.6], [21, 40.6], [29, 40], [37, 41.8], [46, 40.2], [55, 40.8], [62, 43.6], [66, 46.6], [60, 48.6], [46, 47.8], [30, 49], [12, 47.8], [-6, 49], [-24, 48]];
    weed(52, 42, 3.6, 5306);
    weed(61.6, 45, 2.9, 5308);
    shape(ctx, stone, vgrad(ctx, 36, 50, ['#dcd6cb', '#c9c2b5', '#aaa294']), 'rgba(104,96,84,0.75)', 0.5);
    within(ctx, stone, () => {
      const r = seeded(5301);
      for (const [x, y, q] of [[-32, 44.6, 5], [16, 43.6, 5], [38, 45, 6], [54, 43, 5], [-14, 47, 5]]) cloud(ctx, x, y, q, '206,132,138', 0.5, r, 0.5);
      for (let i = 0; i < 46; i++) patch(ctx, -40 + r() * 104, 38 + r() * 10, 0.5 + r() * 1.5, r() < 0.55 ? 'rgba(84,76,64,0.2)' : 'rgba(255,252,244,0.4)', r, 7, 0.55);
      for (const L of [[[-30, 41.4], [-26.6, 44], [-28, 47]], [[21, 40.6], [24, 43.6], [22, 47]], [[45, 40.6], [43, 44], [45, 47]]]) stroke(ctx, L, 'rgba(84,76,64,0.4)', 0.45);
      for (let i = 1; i <= 8; i++) shape(ctx, ell(-5, 39.4, 20 + i * 1.3, 3 + i * 0.5), 'rgba(70,34,28,0.06)'); // からだの 下の かげ
    });
    // むこうの むなびれ（ほおの 下から 前へ 出て、岩に ふれる）
    softFin(ctx, [[-43, 17], [-36, 24], [-26, 30]], [[-46.4, 21], [-49.6, 26], [-50, 32], [-46.6, 37.4], [-40.6, 41], [-32.6, 41.6], [-26, 37.6]], { ...fin, tone: ['#a52c28', '#bb443a', '#cc7264', '#e0a295'], n: 10 });
    // 2ばんめの せびれ・しりびれ（小さく ひくく、うしろへ ねる。うしろで むかいあう）
    softFin(ctx, [[24, -30], [34, -22], [43.6, -11.4]], [[31, -35.4], [38, -36], [44.6, -32], [48.8, -25.6], [49.8, -18], [47.6, -11]], { ...fin, n: 11, bow: -0.05 });
    softFin(ctx, [[26, 27.6], [35, 21.6], [44, 13.4]], [[33, 33], [39.6, 32.6], [45.4, 28.6], [49, 22.4], [48.4, 13.6]], { ...fin, n: 10, bow: 0.05 });
    // おびれの 下じき（上に かさねる ひれは つけねが すけるので、うしろの 白が 見えない ように）
    const tail = (o) => softFin(ctx, [[51, -5.2], [50.4, 0.8], [51, 7.8]], [[59.6, -8.6], [66, -9.6], [70.8, -5.6], [72.2, 0.8], [70.6, 7.4], [65.6, 11.8], [59.4, 11.2]], { ...fin, n: 11, ...o });
    tail({ tone: ['#a82a28', '#b8362f', '#d0584a', '#e79684', '#f2c0b2'] });
    // 1ばんめの せびれ（せなかの まえより。みじかく まるい ほ）
    softFin(ctx, [[-17, -37.4], [-3, -38.4], [12, -35.4]], [[-13, -45], [-7, -49], [0.6, -49.4], [7.6, -46.4], [12.6, -40.4]], { ...fin, n: 10 });
    sucker(ctx, -5, 35.6, 18, 5, { deep: '#b8584a', mid: '#e6a493', light: '#f3cabb', edge: 'rgba(146,62,50,0.75)', shade: '96,20,16' }, 0.4);
    // からだ: まるい ボール。サンゴの ような あか
    shape(ctx, DANGO, rgrad(ctx, -16, -16, 76, ['#ea6a56', '#e25a4a', '#d4473b', '#bd352f', '#a22826']), null);
    within(ctx, DANGO, () => {
      ctx.fillStyle = vgrad(ctx, 4, 36, ['rgba(255,196,176,0)', 'rgba(255,196,176,0.46)']); // おなかは すこし うすい
      ctx.fillRect(-54, 4, 114, 33);
      const r = seeded(5302);
      for (const [x, y, q] of [[-34, -26, 6], [-10, -34, 9], [16, -28, 8], [2, -14, 7], [27, -14, 8], [12, 4, 6], [35, -3, 6], [30, 14, 6], [-20, 24, 6], [48, 2, 4]]) cloud(ctx, x + r() * 4, y + r() * 4, q, '140,22,22', 0.34, r, 0.75);
      for (const [x, y, q] of [[-22, -28, 5], [6, -26, 6], [22, -4, 6], [2, 2, 5], [40, 6, 4], [-30, 12, 5], [22, 22, 6]]) cloud(ctx, x + r() * 4, y + r() * 4, q, '255,196,172', 0.36, r, 0.75);
      for (let i = 0; i < 190; i++) disc(ctx, -50 + r() * 106, -40 + r() * 74, 0.18 + r() * 0.34, r() < 0.55 ? 'rgba(120,16,16,0.32)' : 'rgba(255,220,204,0.42)');
    });
    softEdge(ctx, DANGO, 14, 0.4, 18, '104,8,16');
    within(ctx, DANGO, () => {
      // ぬれた つや: 小さく とぎれさせる（大きな 1つの 光は ガラスの 玉に 見えた）
      sheen(ctx, -14, -32, 11, 0.36, 0.3);
      sheen(ctx, 8, -30.6, 7, 0.36, 0.2);
      sheen(ctx, -37, -20, 5, 0.8, 0.16);
      // 顔の まんなかの 高まり（はなすじ）は あかるく、両目の あいだから 口へ
      for (let i = 1; i <= 8; i++) oval(ctx, -39.6, -1, 1.1 * i, 1.7 * i, 'rgba(255,170,146,0.035)');
    });
    openEdge(ctx, DANGO, [[-2.5, -40, 13], [35, -22, 13.4], [36.6, 21, 11.6], [57, 1, 7, 1]], edge, 0.66);
    // おびれ: 小さな うちわ。ねもとは からだの 色から はじまる
    tail({ tone: ['rgba(168,42,40,0)', '#b8362f', '#d0584a', '#e79684', '#f2c0b2'], edge: '150,48,40', fade: [0.24, 0.5] });
    // むこうの 目は 顔の りんかくの 内がわに おさめる（外へ はみだすと、はりつけた 目玉に 見えた）。小さく ほそく
    const C = { skin: '96,12,12', dark: '#4a1610', iris: '#7e2c18', pale: '#a84a26', ray: '236,164,92' };
    lumpEye(ctx, -46.4, -10, 2.7, 4.7, C, -0.1);
    lumpEye(ctx, -25.4, -11, 6.1, 6.2, C, -0.06);
    lumpMouth(ctx, -38.8, 5, '84,14,14', '248,150,126', 0.94);
    // はなの あな: 口の 上の 左右に 1つずつ（くっつけて ならべると 人の はなに 見えたので はなす）
    oval(ctx, -34.8, -3, 0.6, 0.45, 'rgba(100,14,12,0.6)');
    oval(ctx, -42.4, -2.8, 0.45, 0.42, 'rgba(100,14,12,0.55)');
    // えらの あな: むなびれの つけねの 上の みじかい さけめ（ほおと からだの さかいが わかる）
    for (let i = 1; i <= 6; i++) stroke(ctx, [[-3.4, -4.6], [-6, -1], [-6.4, 4]], 'rgba(96,12,12,0.05)', i * 1.1);
    stroke(ctx, [[-3.6, -4], [-5.8, -0.8], [-6.2, 3]], 'rgba(96,12,12,0.4)', 0.5);
    // 手前の むなびれ: つけねは ほおの うしろから のどの 下まで ながく、うちわは うしろと 下へ ひろがって 岩に かかる
    // つけねは にくの もりあがり: 前がわに 光、うしろに やわらかい かげ（すじだけ はじまると からだに とけて 見えた）
    for (let i = 1; i <= 8; i++) {
      stroke(ctx, [[-3, 5], [-8.4, 15], [-16, 26]], 'rgba(96,12,12,0.02)', i * 1.3);
      stroke(ctx, [[-7, 8], [-13, 15.6], [-19.6, 24]], 'rgba(255,180,156,0.022)', i * 0.9);
    }
    within(ctx, DANGO, () => { for (let i = 1; i <= 8; i++) stroke(ctx, [[10, 0], [19.6, 4.8], [24, 13], [22.6, 22.6], [16, 30.4]], 'rgba(96,12,12,0.035)', i * 0.9); });
    softFin(ctx, [[-4, 5], [-11, 15], [-20, 27.6]], [[9, 0.6], [18.6, 5], [23, 13], [21.6, 22], [15.4, 29.6], [6.6, 34.6], [-3.6, 37.4], [-13.6, 36.6], [-20.6, 32.4]], { ...fin, tone: ['rgba(208,66,54,0)', 'rgba(208,70,56,0.08)', 'rgba(210,76,62,0.5)', 'rgba(222,106,90,0.9)', 'rgba(242,178,162,0.9)'], edge: '140,40,34', fade: [0.3, 0.7], n: 17 });
  },
};

// 2まいめ: 赤ちゃん（数ミリ）。あたまの てっぺんに 白い わ（天使の わ。大きく なると きえる）。
// からだは みどりがかった ちゃいろ: 赤ちゃいろの 玉に まっ白な わを のせると、ドーナツの さとうや かざりに 見えた。
// わは はだの もようなので、太さを ふぞろいに、ふちを ぼかし、ところどころ 地の 色を のぞかせ、からだにも 小さな 白い 点を ちらす。
// 台は ひらひらの 海そう（まっすぐな みどりの 葉は りくの 草に 見えた）
const BABY = [[38, -6.6], [38.4, 2], [33.6, 3.8], [27.6, 7.8], [19.4, 15.8], [8, 24.4], [-7, 29.8], [-22, 30], [-34.6, 25.4], [-43, 17.6], [-47, 9], [-47.8, 1], [-46.6, -8], [-42.8, -19], [-35, -29.4], [-23, -35.6], [-8, -36.4], [5.4, -32], [15.4, -24.2], [22.6, -15.8], [28.4, -9.8], [34, -7.4]];
const dangoAlt = {
  box: [-59, -46, 58, 46],
  draw(ctx) {
    const edge = '#33361a';
    const fin = { tone: ['#5c6230', '#7c8248', '#a8ab7c', '#d2d3b4', '#e6e6d2'], edge: 'rgba(84,88,48,0.85)', width: 0.42, ray: 'rgba(70,74,34,0.36)', rayW: 0.36, light: 'rgba(255,255,240,0.28)' };
    // アマモ（海の 草）: うすい おびの ような ながい 葉。1まいの 上に きゅうばんで つき、うしろから もう 1まいが のびて 同じ むきに なびく
    // （2まいを ばつの 字に 交わらせると、ひもや 台に 見えた。とがった みじかい 葉は りくの 草に、ちゃいろの おびは 木や たべものに 見えた）
    const blades = [
      [[[-6, 35.6], [6, 35.4], [18, 34.2], [34, 32.8], [49, 34], [60, 37.6]], [0.8, 2.2, 3, 3.2, 2.6, 0.7], ['#7d9c5a', '#93b26c', '#86a562', '#789656']],
      [[[-60, 41.4], [-48, 36.8], [-30, 34], [-8, 34.6], [14, 38.4], [36, 42.4], [58, 43.2]], [1, 3.6, 5.6, 6, 5.8, 4.4, 1.4], ['#98b86e', '#abc981', '#8dae62', '#9dbd70', '#82a25a']],
    ];
    for (const [c, w, tone] of blades) {
      const o = snake(c, w, 34);
      shape(ctx, o.outline, hgrad(ctx, -57, 55, tone), '#5d7a3c', 0.4);
      within(ctx, o.outline, () => {
        for (const k of [-2, -1, 0, 1, 2]) stroke(ctx, o.c.map(([x, y]) => [x, y + k]), 'rgba(60,88,34,0.24)', 0.28);
        for (let i = 1; i <= 8; i++) shape(ctx, ell(-11, 33.4, 17 + i, 2.2 + i * 0.35), 'rgba(20,36,8,0.05)');
      });
    }
    softFin(ctx, [[-39, 17], [-33, 23], [-24, 27]], [[-41.6, 20.6], [-44.4, 25], [-44.4, 30.4], [-40.6, 34], [-34, 35.2], [-25, 32.6]], { ...fin, tone: ['#525828', '#767c44', '#b4b68e'], n: 9 });
    const tail = (o) => softFin(ctx, [[32.6, -6.6], [32, -2], [32.4, 3]], [[40.4, -10], [46, -11], [50.6, -7.4], [52.2, -1.6], [50.6, 4.6], [46, 7.8], [40, 6.4]], { ...fin, n: 10, ...o });
    tail({ tone: ['#4c5226', '#5c6230', '#969a68', '#d2d3b4', '#e6e6d2'] });
    softFin(ctx, [[10, -28], [18, -20.6], [25, -12.4]], [[17, -31.4], [22.6, -31.6], [27.4, -27.2], [29.6, -20.6], [28, -12.6]], { ...fin, n: 9 });
    softFin(ctx, [[12, 20.6], [20, 14.4], [27, 8]], [[19, 25], [24.4, 24.8], [28.8, 20.8], [30.4, 15], [29.4, 8.6]], { ...fin, n: 9 });
    softFin(ctx, [[-11, -34.4], [-3, -33.6], [7, -30]], [[-7, -41], [-1.8, -44], [3.6, -42.4], [7.8, -37], [8, -31.6]], { ...fin, n: 8 });
    sucker(ctx, -8.6, 29.8, 14.6, 4.4, { deep: '#7a7440', mid: '#c9c094', light: '#e2dcba', edge: 'rgba(92,86,44,0.8)', shade: '40,40,14' }, 0.7);
    shape(ctx, BABY, rgrad(ctx, -16, -12, 66, ['#a8a256', '#949048', '#7c7c3a', '#62652e', '#4c5226']), null);
    within(ctx, BABY, () => {
      ctx.fillStyle = vgrad(ctx, 4, 30, ['rgba(232,222,170,0)', 'rgba(232,222,170,0.4)']);
      ctx.fillRect(-52, 4, 104, 28);
      const r = seeded(5303);
      for (const [x, y, q] of [[10, -20, 7], [2, -6, 6], [22, -4, 6], [10, 8, 6], [-4, 18, 6], [-32, 20, 5], [-38, -20, 4], [26, 6, 4]]) cloud(ctx, x + r() * 3, y + r() * 3, q, '52,44,18', 0.4, r);
      for (const [x, y, q] of [[14, -10, 5], [-2, 4, 5], [18, 10, 4], [-22, 20, 5]]) cloud(ctx, x + r() * 3, y + r() * 3, q, '214,208,140', 0.36, r);
      for (let i = 0; i < 150; i++) disc(ctx, -46 + r() * 82, -34 + r() * 62, 0.18 + r() * 0.4, r() < 0.6 ? 'rgba(40,36,12,0.34)' : 'rgba(240,236,190,0.4)');
      // からだにも 白い 小さな 点（わと 同じ はだの 白。大きさも あいだも ふぞろい）
      for (const [x, y, q] of [[10.6, -13, 1.1], [18, -9.4, 0.8], [6, -2, 0.7], [15, 1, 1], [25, -3.2, 0.8], [4.6, -20, 0.8], [-44, -14, 0.7], [21.6, 6.4, 0.7]]) patch(ctx, x, y, q, 'rgba(246,245,228,0.75)', r, 7, 0.85);
    });
    softEdge(ctx, BABY, 13, 0.36, 18, '26,26,6');
    within(ctx, BABY, () => {
      sheen(ctx, 10, -24, 7, 0.5, 0.2);
      const r = seeded(5305);
      // わは 1本の 線で かくと はちまき・ふたの ふち・かんむりに 見えた。それで 小さな 白い まだらが よりあつまって わに なる ように する:
      // 太さも こさも ふぞろい、ふちは つぶつぶに ほどけ、あたまの まるみに そって むこうへ いくほど 細く うすく なる
      const ringAt = (a, k) => {
        const [x, y] = [Math.cos(a) * (18.6 + k), Math.sin(a) * (10 + k * 0.8)];
        return [-21.6 + x, -20.4 + y - x * 0.06 + (x * x) / 150];
      };
      const [p1, p2] = [r() * 6, r() * 6];
      const wide = (a) => (1.25 + 0.6 * Math.sin(a)) * (0.8 + 0.3 * Math.sin(a * 3 + p1) + 0.24 * Math.sin(a * 7 + p2)); // 線の はんぶんの 太さ
      for (let i = 0; i < 80; i++) { // ふちに ほどける うすい つぶ
        const a = r() * PI * 2;
        const [x, y] = ringAt(a, (r() - 0.5) * 4.4 * wide(a));
        patch(ctx, x, y, 0.35 + r() * 0.5, 'rgba(228,228,196,0.5)', r, 6, 0.8);
      }
      for (let i = 0; i < 100; i++) { // わの 本体
        const a = (i / 100) * PI * 2;
        const [x, y] = ringAt(a, (r() - 0.5) * 0.9);
        patch(ctx, x, y, wide(a) * (0.95 + r() * 0.4), `rgba(238,238,214,${0.62 + 0.22 * Math.sin(a)})`, r, 7, 0.8);
      }
      for (let i = 0; i < 34; i++) { // 地の 色が のぞく
        const a = r() * PI * 2;
        const [x, y] = ringAt(a, (r() - 0.5) * 2.6 * wide(a));
        patch(ctx, x, y, 0.28 + r() * 0.36, 'rgba(126,124,66,0.5)', r, 6);
      }
    });
    openEdge(ctx, BABY, [[-1, -34.4, 9.6], [19, -19.4, 10.4], [20.6, 13.4, 9.4], [37.4, -2.4, 5.6, 1]], edge, 0.6);
    tail({ tone: ['rgba(76,82,38,0)', '#5c6230', '#969a68', '#d2d3b4', '#e6e6d2'], edge: '84,88,48', fade: [0.2, 0.5] });
    const C = { skin: '34,34,10', dark: '#34260e', iris: '#6a4c1e', pale: '#94702e', ray: '226,192,112' };
    lumpEye(ctx, -42.6, 0.4, 3.1, 5.8, C, -0.1);
    lumpEye(ctx, -19.4, 1.2, 7.3, 7.5, C, -0.06);
    lumpMouth(ctx, -34.6, 13, '40,34,10', '196,192,118', 0.9);
    oval(ctx, -30.4, 5.6, 0.55, 0.42, 'rgba(40,34,10,0.55)');
    oval(ctx, -38, 5.8, 0.42, 0.4, 'rgba(40,34,10,0.5)');
    for (let i = 1; i <= 8; i++) {
      stroke(ctx, [[2, 9.6], [-3.2, 16.4], [-10, 24]], 'rgba(34,34,10,0.018)', i * 1.1);
      stroke(ctx, [[-1.4, 11], [-6.6, 16.8], [-12.8, 22.6]], 'rgba(226,220,150,0.02)', i * 0.8);
    }
    within(ctx, BABY, () => { for (let i = 1; i <= 8; i++) stroke(ctx, [[11, 6.4], [17, 11], [19, 18], [15.4, 25]], 'rgba(34,34,10,0.035)', i * 0.8); });
    softFin(ctx, [[1, 9.6], [-5, 16.4], [-13, 25]], [[10, 7], [16, 11.4], [18, 18], [14.6, 24.6], [8, 29], [0, 31], [-8, 30.6], [-13.4, 28]], { ...fin, tone: ['rgba(122,122,58,0)', 'rgba(122,126,64,0.1)', 'rgba(126,130,70,0.55)', 'rgba(176,178,132,0.88)', 'rgba(222,222,194,0.88)'], edge: '74,78,36', fade: [0.3, 0.7], n: 14 });
  },
  marks: [[0, 14, -4], [1, -6, 33.2], [2, -39.2, 13]],
};

// ---------- シノノメサカタザメ ----------
// 前は エイ（ひらたい スコップの ような あたま・つばさの むなびれ）、うしろは サメ（高い せびれ 2つ・三日月の おびれ）。
// 前の 絵は りんかくを 部品ごとに 描いて かさねたので、あたまが くびで つながった 玉、むなびれが ネズミの 耳に 見えた。
// そこで からだを 1つの 立体の 面（全長 ＝ 100 の わりあい）で 持ち、見る 角度だけ かえて 2まいを 描く。
// 面の むきと 左上の 光から 色を きめるので、ひれも せびれも 肉の もりあがりとして からだから 生えて 見える。
// x ＝ はなさき 0 → おの 先 100、y ＝ よこ（＋ ＝ 手前）、z ＝ 上。
// わりあい: あたまの はば 0.22・むなびれの はば 0.46・かたの 高さ 0.16・せびれ 0.13 と 0.1・おびれ 0.2
const RH_K = 1.7; // 全長 100 を 画面の 170 に
// からだの はば（半分）。あたまの うしろも あたまと 同じ はばの ままに する（ほそく すると くびに 見えた）。
// 90 より うしろは まうえから 見た おびれの あつみ。胴から なめらかに うすく する（べつの 棒を のせると つぎめが 見えた）
const RH_W = [[0, 0], [0.12, 1.9], [0.5, 3.8], [1.2, 5.7], [2.3, 7.5], [3.8, 8.9], [5.8, 10], [8.4, 10.9], [11, 11.1], [13.6, 10.7], [16.4, 9.7], [20, 9.7], [26, 10.2], [32, 9.9], [38, 9], [44, 7.7], [52, 6.3], [60, 5.1], [68, 4], [76, 3], [83, 2.1], [88, 1.5], [92, 1.15], [96, 0.85], [99, 0.5], [100, 0.16]];
const RH_T = [[0, 0.3], [0.5, 1.4], [2, 2.6], [5, 3.6], [9, 4.5], [13, 5.8], [18, 8.4], [24, 11.4], [30, 12.9], [36, 12.8], [42, 11.4], [50, 9], [60, 6.7], [70, 5], [80, 3.6], [87, 2.4], [92, 1.4], [100, 1.2]];
const RH_B = [[0, 0.3], [0.5, 1], [2, 1.5], [8, 1.7], [20, 2.4], [32, 3], [50, 3.2], [66, 3], [80, 2.2], [87, 1.2], [92, 0.4], [100, 0.3]];
// 表の あいだを なめらかに つなぐ（まっすぐ つなぐと、面の むきが 表の 点ごとに かわって だんだんの しまが 見えた）
const lerpT = (tab, x) => {
  const n = tab.length;
  if (x <= tab[0][0]) return tab[0][1];
  if (x >= tab[n - 1][0]) return tab[n - 1][1];
  let i = 1;
  while (x > tab[i][0]) i++;
  const slope = (j) => {
    const [a, b] = [tab[Math.max(0, j - 1)], tab[Math.min(n - 1, j + 1)]];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  const [p, q] = [tab[i - 1], tab[i]];
  const h = q[0] - p[0];
  const t = (x - p[0]) / h;
  const [t2, t3] = [t * t, t * t * t];
  return p[1] * (2 * t3 - 3 * t2 + 1) + slope(i - 1) * h * (t3 - 2 * t2 + t) + q[1] * (3 * t2 - 2 * t3) + slope(i) * h * (t3 - t2);
};
const RH_EYE = [8.8, 1.08]; // 目の ばしょ（前から、わきへの 角度）。ふちに のせると 玉の ように とびだして 見えた
const rhTop = (x, y) => { // せなかの 高さ。はばの 外では 下へ おとす（ひれの 面と なめらかに まぜる ため）
  const u = Math.abs(y) / (lerpT(RH_W, x) || 0.01);
  if (u >= 1) return -(u - 1) * 40;
  const flat = Math.max(0, Math.min(1, (19 - x) / 9)); // あたまは うえが たいら（丸い 屋根だと 玉に 見えた）
  const z = lerpT(RH_T, x) * (1 - u ** (2.1 + 1.1 * flat)) ** (0.62 - 0.08 * flat);
  if (x > 16) return z;
  const near = Math.exp(-(((x - 8) / 4.4) ** 2));
  // 両目の あいだは すこし くぼみ、目の まわりは もりあがる
  return z + near * (0.75 * Math.exp(-(((Math.abs(y) - 8.4) / 2) ** 2)) - 0.7 * Math.exp(-((y / 4) ** 2)));
};
const rhMax = (a, b, k) => { // 2つの 面の かどの ない つなぎ
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.max(a, b) + (h * h * k) / 4;
};
// ひれの 前の ふち・うしろの ふち（つけね → 先）。よこの ひれは [x, y]、立つ ひれは [x, z]。
// むなびれの 前の ふちは からだに ほぼ 直角。あたまとの あいだに ふかい 角が できる
const RH_PEC = { y0: 9.8, lead: [[21, 7.2], [18.6, 9.9], [19.4, 11.6], [22, 15], [25, 18.8], [27.8, 21.8], [30, 22.9], [31.8, 22.5]], trail: [[34.2, 7], [37, 9.4], [38.2, 10.8], [36.6, 12.8], [34.9, 15.6], [34, 18.6], [33.2, 21.1], [31.8, 22.5]], t: 1.9, z: 1.2, r: 13 };
const RH_PEL = { y0: 7.6, lead: [[45.8, 5.2], [44.7, 7.7], [46, 9.4], [48, 11.5], [50.2, 12.5], [51.8, 12.4]], trail: [[50.4, 4.6], [53, 6.4], [55, 7], [54.3, 8.8], [53.2, 11.4], [51.8, 12.4]], t: 1.1, z: 0, r: 6 };
const RH_D1 = { lead: [[36.8, 12.5], [39.6, 13.9], [42.6, 17.2], [46, 21.2], [49.2, 23.8], [51.8, 24.6]], trail: [[50, 8.9], [51, 10.8], [49.9, 13.4], [49.7, 17], [50.4, 21.2], [51.8, 24.6]], t: 1.35 };
const RH_D2 = { lead: [[59.8, 6.6], [62.4, 8.1], [65, 11.1], [68, 14.6], [70.8, 16.7], [73, 17.2]], trail: [[71, 4.8], [72, 6.5], [71, 8.5], [70.8, 11.2], [71.4, 14.4], [73, 17.2]], t: 1.05 };
const RH_CU = { lead: [[79, 2.4], [82.4, 3.6], [86, 6.2], [90.4, 9.9], [95, 13.6], [98.4, 15.8], [100, 16]], trail: [[90.4, 0.2], [91, 1.8], [92.2, 4], [94.2, 7.2], [96.9, 11], [99.2, 14], [100, 16]], t: 0.9 };
const RH_CL = { lead: [[79, -1.4], [82.4, -2.9], [85.6, -5.4], [88.8, -8.4], [91.8, -10.9], [93.6, -11.4]], trail: [[90.4, 0.2], [90.2, -1.4], [90.4, -3.6], [91.2, -6.6], [92.6, -9.4], [93.6, -11.4]], t: 0.8 };

// 見る 角度ごとに 面を 1回だけ 計算して おぼえて おく（ならべて 描く ときに 重く しない ため）
const rhCache = new Map();
function guitarfishForm({ yaw, elev, ox, oy, swing, near, droop = [2.6, 2.6] }) {
  const key = `${yaw},${elev}`;
  if (rhCache.has(key)) return rhCache.get(key);
  // せぼねの まがり: 前は まっすぐ、しっぽほど 大きく ふる。すこしずつ むきを かえて たどるので、長さは かわらない
  const bone = [[0, 0, 0]];
  for (let x = 1; x <= 104; x++) {
    const h = swing(x);
    const [a, b] = bone[x - 1];
    bone.push([a + Math.cos(h), b + Math.sin(h), h]);
  }
  const spine = (x) => {
    const q = Math.max(0, Math.min(102.9, x));
    const i = Math.floor(q);
    const [p, r] = [bone[i], bone[i + 1]];
    const f = q - i;
    return [p[0] + (r[0] - p[0]) * f + Math.min(0, x), p[1] + (r[1] - p[1]) * f, p[2] + (r[2] - p[2]) * f];
  };
  const W = (x, y, z) => { // からだの 中の 位置 → 立体の 位置
    const [a, b, h] = spine(x);
    return [a - Math.sin(h) * y, b + Math.cos(h) * y, z];
  };
  const [ca, sa, se, ce] = [Math.cos(yaw), Math.sin(yaw), Math.sin(elev), Math.cos(elev)];
  const V = ([x, y, z]) => { // 目から 見た むき（右・下・手前）
    const v = -x * sa + y * ca;
    return [x * ca + y * sa, v * se - z * ce, v * ce + z * se];
  };
  const P = (w) => { // 画面へ。near ＝ 手前ほど すこし 大きい
    const [a, b, d] = V([w[0] - 40, w[1], w[2]]);
    const g = RH_K * (1 + near * d);
    return [ox + a * g, oy + b * g];
  };
  // 点の あみ → 画面の 位置と 明るさ。flip ＝ おもての むき
  const mesh = (G, flip = 1) => {
    const n = G.length;
    const m = G[0].length;
    const N = G.map((row, i) => row.map((_, j) => {
      const a = G[Math.max(0, i - 1)][j];
      const b = G[Math.min(n - 1, i + 1)][j];
      const c = G[i][Math.max(0, j - 1)];
      const d = G[i][Math.min(m - 1, j + 1)];
      const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      const q = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = (Math.hypot(...q) || 1) * flip;
      return V([q[0] / l, q[1] / l, q[2] / l]);
    }));
    return { G, N, S: G.map((row) => row.map(P)), n, m };
  };
  const top = elev > 1.5;
  // からだ。むなびれ・はらびれの つけねでは、わきの 面を ひれの 高さまで もちあげて つなぐ
  // （ひれだけを 上に のせると、つけねに 四角い さかいが 見えた）
  const lift = (F, c, y, x) => {
    const sink = 5 * Math.max(0, 1 - 6 * c * (1 - c)) * Math.max(0, Math.min(1, (lerpT(RH_W, x) + 0.6 - y) / 1.2));
    return F.z - sink + F.t * (3.4 * Math.sqrt(c) * (1 - c)) ** 0.8;
  };
  const back = (x, y) => {
    let z = rhTop(x, y);
    for (const F of [RH_PEC, RH_PEL]) {
      const [x0, x1] = [F.lead[1][0] - 0.6, F.trail[1][0]];
      if (x > x0 && x < x1) z = rhMax(z, lift(F, (x - x0) / (x1 - x0), Math.abs(y), x), 3.4);
    }
    return z;
  };
  // ななめの 絵の からだは おびれの 中で おわる（おびれより 先に 出ると、切れはしが 見えた）
  const end = top ? 100 : 89.4;
  const xs = [0, 0.1, 0.22, 0.4, 0.65, 0.95, 1.3, 1.7, 2.15, 2.65, 3.2, 3.8, 4.5, 5.3];
  while (xs[xs.length - 1] < end) xs.push(Math.min(end, xs[xs.length - 1] + 1.25));
  const M = 30;
  const body = { hide: 'rim', ...mesh(xs.map((x) => Array.from({ length: M + 1 }, (_, j) => {
    const a = (-1 + (2 * j) / M) * 2.05;
    const w = lerpT(RH_W, x);
    const y = w * Math.sin(a);
    return W(x, y, Math.abs(a) < PI / 2 ? back(x, y) : lerpT(RH_B, x) * Math.cos(a));
  }))) }; // hide ＝ むこうを むいた うらは ぬらない（はなさきの ふちに 暗い 三角が ならんだ）
  // よこの ひれ
  const wing = (F, sd, dr, n, m) => {
    const [L, T] = [resample(F.lead, n), resample(F.trail, n)];
    return mesh(L.map((l, i) => Array.from({ length: m + 1 }, (_, j) => {
      const c = 0.5 - 0.5 * Math.cos((PI * j) / m); // ふちの ちかくを こまかく
      const [x, y] = mixPt(l, T[i], c);
      const out = Math.max(0, (y - F.y0) / F.r);
      const thin = 1 - 0.75 * Math.min(1, out); // 先ほど うすい
      const fz = lift(F, c, y, x) - dr * out ** 1.4 - F.t * (1 - thin) * (3.4 * Math.sqrt(c) * (1 - c)) ** 0.8;
      // むこうの ひれの つけねは せなかの うしろ。せなかの 面と まぜると、つけねに 段が 見えた
      return W(x, y * sd, sd < 0 && !top ? fz : rhMax(rhTop(x, y), fz, 3.4));
    })), -sd);
  };
  // 立つ ひれの 手前の 面。つけねは せなかの 面へ ひろげて とけこませる
  const blade = (F, foot, n = 14, m = 13) => {
    const [L, T] = [resample(F.lead, n), resample(F.trail, n)];
    return mesh(L.map((l, i) => Array.from({ length: m + 1 }, (_, j) => {
      const c = 0.5 - 0.5 * Math.cos((PI * j) / m);
      const [x, z] = mixPt(l, T[i], c);
      const s = i / (n - 1);
      let y = F.t * (1 - s * 0.7) * (3 * Math.sqrt(c) * (1 - c)) ** 0.9;
      let h = z;
      if (foot) {
        const t = lerpT(RH_T, x);
        y += 1.7 * Math.sin(PI * c) * Math.exp(-Math.max(0, z - t) / 1.3);
        h = Math.max(z, rhTop(x, y));
      } else y = Math.max(y, lerpT(RH_W, x) * Math.sqrt(Math.max(0, 1 - (z / 3) ** 2)));
      return W(x, y, h);
    })), F === RH_CL ? -1 : 1); // したの ひれは 下むきに たどるので うらおもてが ぎゃく
  };
  const form = {
    W, P, V, body, xs, mesh, memo: {},
    pec: { 1: wing(RH_PEC, 1, droop[0], 16, 14), '-1': wing(RH_PEC, -1, droop[1], 16, 14) },
    pel: { 1: wing(RH_PEL, 1, 0.8, 11, 10), '-1': wing(RH_PEL, -1, 0.8, 11, 10) },
    d1: blade(RH_D1, true), d2: blade(RH_D2, true), cu: blade(RH_CU, false), cl: blade(RH_CL, false),
  };
  // りんかく: 輪切りごとに いちばん 外の 点（[x, y, からだの 中の 前うしろ]）
  const side = (dir) => xs.map((x, i) => {
    const s0 = P(W(x - 0.5, 0, 0));
    const s1 = P(W(x + 0.5, 0, 0));
    const [nx, ny] = [-(s1[1] - s0[1]), s1[0] - s0[0]];
    return [...body.S[i].reduce((b, q) => ((q[0] - b[0]) * nx + (q[1] - b[1]) * ny) * dir > 0 ? q : b), x];
  });
  // はなさきは 前へ ふくらんだ 弓なりなので、むきを すこしずつ まわして いちばん 外の 点を ひろう
  const front = body.S.slice(0, 24).flat();
  const [f0, f1] = [P(W(0, 0, 0)), P(W(8, 0, 0))];
  const axis = Math.atan2(f1[1] - f0[1], f1[0] - f0[0]);
  const bow = [];
  for (let i = 0; i <= 22; i++) {
    const t = axis - PI / 2 - (PI * i) / 22;
    const [cx, cy] = [Math.cos(t), Math.sin(t)];
    const q = front.reduce((m, p) => (p[0] * cx + p[1] * cy > m[0] * cx + m[1] * cy ? p : m));
    const z = bow[bow.length - 1];
    if (!z || Math.hypot(q[0] - z[0], q[1] - z[1]) > 0.9) bow.push(q);
  }
  const clear = (list, q) => list.filter((p) => p[2] > 6 && (p[0] - q[0]) * Math.cos(axis) + (p[1] - q[1]) * Math.sin(axis) > 0.9);
  const [far, close] = [clear(side(-1), bow[0]), clear(side(1), bow[bow.length - 1])];
  form.outline = [...far.slice().reverse(), ...bow, ...close].map(([x, y]) => [x, y]);
  // 線を 引く ところだけの りんかく。ひれの つけねには 引かない（引くと 板を はりつけた ように 見えた）
  const cut = (list, a, b) => list.filter((p) => p[2] >= a && p[2] <= b).map(([x, y]) => [x, y]);
  const tailEnd = top ? 100 : 81.6;
  const parts = [[37.2, 45.6], [54.2, tailEnd]];
  form.rims = top
    ? [[...cut(far, 0, 20).reverse(), ...bow, ...cut(close, 0, 20)], cut(far, ...parts[0]), cut(close, ...parts[0]), [...cut(far, ...parts[1]), ...cut(close, ...parts[1]).reverse()]]
    : [[...cut(far, 0, tailEnd).reverse(), ...bow, ...cut(close, 0, 20)], cut(close, ...parts[0]), cut(close, ...parts[1])];
  form.bow = [...cut(far, 0, 13).reverse(), ...bow, ...cut(close, 0, 13)];
  form.edge = (F, sd, up) => {
    const dr = F === RH_PEC ? droop[sd > 0 ? 0 : 1] : 0.8;
    const f = ([x, q]) => P(up ? W(x, 0, q) : W(x, q * sd, F.z - dr * Math.max(0, (q - F.y0) / F.r) ** 1.4));
    return [resample(F.lead, 30).map(f), resample(F.trail, 30).reverse().map(f)];
  };
  // おびれは 上と 下を 1つの 三日月の りんかくに する（べつべつに かこむと、つけねに つぎめが 見えた）
  const [ul, ut] = form.edge(RH_CU, 1, true);
  const [ll, lt] = form.edge(RH_CL, 1, true);
  form.fork = [...ul, ...ut.slice(1), ...lt.slice().reverse().slice(1), ...ll.slice().reverse().slice(1)];
  rhCache.set(key, form);
  return form;
}

// かげは 青みの ある 灰色、光の あたる ところは すこし あたたかい 灰色（1つの 灰色だけだと 石や ゴムに 見えた）
const RH_SKIN = [[50, 57, 66], [88, 97, 106], [129, 139, 146], [178, 181, 177], [222, 221, 211]];
const RH_EDGE = '#353c44';
const rhShade = (n, extra, al = 1) => { // 面の むき → 色。光は 左上の 手前から。下むきの 面には 水の てりかえしが すこし もどる
  const l = n[0] * -0.42 + n[1] * -0.56 + n[2] * 0.714;
  const v = Math.max(0, Math.min(3.999, 0.86 + 1.95 * Math.max(-0.2, l) + 0.22 * Math.max(0, n[2]) + 0.35 * Math.max(0, n[1] - 0.45) + extra));
  const i = Math.floor(v);
  const [a, b] = [RH_SKIN[i], RH_SKIN[i + 1]];
  return `rgba(${a.map((c, k) => Math.round(c + (b[k] - c) * (v - i))).join(',')},${al.toFixed(3)})`;
};
// 面を おくから 手前へ、帯ごとに ぬる。帯の 中は 点ごとの 明るさを 1つの グラデーションに して
// （ます目を 1つずつ ぬると、かくかくの モザイクに 見えて おそかった）。となりへ すこし かさねて つぎめの 白い 線を 出さない。
// 帯の 形と 色は 1回だけ 計算して 面に おぼえて おく。melt ＝ 点ごとの こさ（つけねを すかして からだへ とかす）
function rhStrips({ S, N, n, m, lap = 0.35, hide = false }, tint, back, melt) {
  const out = [];
  for (let a = 0; a < n - 1; a++) {
    const i = back ? n - 2 - a : a;
    const [e, f] = back ? [i + 1, i] : [i, i + 1]; // e ＝ さきに ぬった がわ
    let [j0, j1] = [0, m - 1];
    const seen = (j) => Math.max(N[e][j][2], N[f][j][2]) > (hide === 'rim' ? 0.1 : -0.1);
    while (hide && j0 < m - 2 && !seen(j0 + 1)) j0++;
    while (hide && j1 > j0 + 1 && !seen(j1 - 1)) j1--;
    const mid = (j) => mixPt(S[e][j], S[f][j], 0.5);
    const [p, q] = [mid(j0), mid(j1)];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const l2 = dx * dx + dy * dy;
    if (l2 < 0.0004) continue;
    const stops = [];
    const pts = [];
    let last = 0;
    for (let j = j0; j <= j1; j++) {
      const c = mid(j);
      last = Math.max(last, Math.min(1, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / l2));
      stops.push([last, rhShade([0, 1, 2].map((k) => (N[e][j][k] + N[f][j][k]) / 2), tint(i, j), melt ? melt(i, j) : 1)]);
      pts.push(S[f][j]);
    }
    for (let j = j1; j >= j0; j--) {
      const [x, y] = S[e][j];
      const [u, v] = [x - S[f][j][0], y - S[f][j][1]];
      const l = Math.hypot(u, v) || 1;
      const over = melt && melt(i, j) < 0.99 ? 0.1 : lap; // すけた ところを 広く かさねると しまに なる
      pts.push([x + (u / l) * over, y + (v / l) * over]);
    }
    out.push({ p, q, stops, pts });
  }
  return out;
}
function rhPaint(ctx, B, tint, back = false, melt = null) {
  B.strips ??= rhStrips(B, tint, back, melt);
  for (const { p, q, stops, pts } of B.strips) {
    const g = ctx.createLinearGradient(p[0], p[1], q[0], q[1]);
    for (const [t, c] of stops) g.addColorStop(t, c);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  }
}
// ひれは 帯を つけね → 先の むきに とる（前後の むきだと、ひれの 前の ふちに のこぎりの ような 段が 見えた）
const rhTurn = (B) => {
  const t = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  return { S: t(B.S), N: t(B.N), n: B.m, m: B.n };
};
// はだの 色の むら（大きい 波を まぜた だけの、ふちの ない うすい まだら）
const rhMot = (x, y) => 0.13 * Math.sin(x * 0.55 + 1.3 * Math.sin(y * 0.6)) * Math.sin(y * 0.8 + 0.4 * x) + 0.06 * Math.sin(x * 0.9 - y * 0.9);

function drawGuitarfish(ctx, view) {
  const F = guitarfishForm(view);
  const { body, xs, P, W, V } = F;
  const top = view.elev > 1.5;
  let rnd = seeded(5310);
  // おき場所さがしや 面の 計算は 1回だけ。乱数は べつの たねで はじめる（2回めに とばしても、あとの 絵が かわらない ため）
  const once = (key, make) => {
    if (!F.memo[key]) {
      const keep = rnd;
      rnd = seeded(5320 + Object.keys(F.memo).length * 7);
      F.memo[key] = make();
      rnd = keep;
    }
    return F.memo[key];
  };
  // りんかくの 線: 光の あたる 左上は ほそく、かげの 右下は ふとく（同じ ふとさの 黒い 線だと シールに 見えた）。
  // ふとさの 同じ ところを まとめて 引く
  const ink = (key, pts) => {
    for (const [w, run] of once(`ink${key}`, () => {
      const R = resample(pts, Math.max(12, Math.round(pts.length * 1.5)));
      let turn = 0;
      R.forEach((p, i) => { const q = R[(i + 1) % R.length]; turn += p[0] * q[1] - q[0] * p[1]; });
      const s = turn > 0 ? 1 : -1;
      const list = [];
      for (let i = 0; i < R.length - 1; i++) {
        const [u, v] = [R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]];
        const l = Math.hypot(u, v) || 1;
        const dark = 0.5 + 0.5 * ((v / l) * s * 0.55 - (u / l) * s * 0.835);
        const end = Math.min(1, (Math.min(i, R.length - 2 - i) + 1.5) / 4); // はしは ほそく きえる
        // とがった 先では ほそく する（ふとい ままだと 先に 玉が ついた ように 見えた）
        let tip = 1;
        for (let d = -3; d <= 3; d++) {
          const [a, b, c] = [R[i + d - 1], R[i + d], R[i + d + 1]];
          if (!a || !c) continue;
          const [e, f, g, h] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
          if (e * g + f * h < 0.72 * Math.hypot(e, f) * Math.hypot(g, h)) tip = 0.6;
        }
        const w = Math.round((0.34 + 0.38 * dark) * tip * (0.45 + 0.55 * end) * 14) / 14;
        const z = list[list.length - 1];
        if (z && z[0] === w) z[1].push(R[i + 1]);
        else list.push([w, [R[i], R[i + 1]]]);
      }
      return list;
    })) stroke(ctx, run, RH_EDGE, w, false);
  };
  // ----- 面の 上の 位置（もようを 面に そって つぶす ため） -----
  const onBody = (x, a) => {
    const y = lerpT(RH_W, x) * Math.sin(a);
    return W(x, y, rhTop(x, y));
  };
  const onMesh = (B) => (u, v) => {
    const [a, b] = [Math.max(0, Math.min(B.n - 1.001, u * (B.n - 1))), Math.max(0, Math.min(B.m - 1.001, v * (B.m - 1)))];
    const [i, j] = [Math.floor(a), Math.floor(b)];
    return [0, 1, 2].map((k) => (B.G[i][j][k] * (1 - a + i) + B.G[i + 1][j][k] * (a - i)) * (1 - b + j) + (B.G[i][j + 1][k] * (1 - a + i) + B.G[i + 1][j + 1][k] * (a - i)) * (b - j));
  };
  const frame = (at, u, v, du, dv, flip = 1) => { // その 場所の 2つの むき（長さ 1）と おもての むき
    const [a, b, c, d] = [at(u - du, v), at(u + du, v), at(u, v - dv), at(u, v + dv)];
    const [e, f] = [[0, 1, 2].map((k) => b[k] - a[k]), [0, 1, 2].map((k) => d[k] - c[k])];
    const [le, lf] = [Math.hypot(...e) || 1, Math.hypot(...f) || 1];
    const [p, q] = [e.map((t) => t / le), f.map((t) => t / lf)];
    const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const ln = (Math.hypot(...n) || 1) * flip;
    return { o: at(u, v), e: p, f: q, n: n.map((t) => t / ln) };
  };
  const put = (K, x, y, z = 0) => P([0, 1, 2].map((k) => K.o[k] + K.e[k] * x + K.f[k] * y + K.n[k] * z));
  const bodyAt = (x, a) => frame(onBody, x, a, 0.2, 0.03);
  const facing = (K) => V(K.n)[2];
  // いくつもの 形を 1回で ぬる（1つずつ ぬると おそい）
  const many = (list, color) => {
    ctx.beginPath();
    for (const p of list) trace(ctx, p, true);
    ctx.fillStyle = color;
    ctx.fill();
  };
  // 白い 点: ふちが すこし ふぞろいな 丸を、面に そって おく。外がわに うすい わを かさねて ふちを ぼかす
  const spot = (K, r) => {
    const [a0, long] = [rnd() * 6, 0.95 + rnd() * 0.35];
    const q = Array.from({ length: 8 }, () => 0.84 + rnd() * 0.32);
    return [1.14, 1, 0.8].map((s) => q.map((t, i) => {
      const a = a0 + (i / 8) * PI * 2;
      return put(K, Math.cos(a) * r * t * s * long, Math.sin(a) * r * t * s);
    }));
  };
  const dotAll = (list) => {
    many(list.map((p) => p[0]), 'rgba(210,215,211,0.3)');
    many(list.map((p) => p[1]), 'rgba(226,230,225,0.8)');
    many(list.map((p) => p[2]), 'rgba(236,238,232,0.6)');
  };
  // ふちの ぼけた しみ。形は 1つに きめて 大きさだけ かえて かさねる
  const smear = (key, K, r, rgb, al, stretch = 1, rough = 0.5) => {
    const list = once(key, () => {
      const form = Array.from({ length: 11 }, (_, i) => {
        const q = 1 - rough / 2 + rnd() * rough;
        return [Math.cos((i / 11) * PI * 2) * q * stretch, Math.sin((i / 11) * PI * 2) * q];
      });
      return Array.from({ length: 7 }, (_, i) => form.map(([a, b]) => put(K, a * r * (1.42 - i * 0.14), b * r * (1.42 - i * 0.14))));
    });
    for (const p of list) shape(ctx, p, `rgba(${rgb},${al})`, null);
  };
  const scatter = (key, at, flip, count, r0, gap, ok) => dotAll(once(key, () => { // ひれの 点。ふちの 線を かじらない
    const chord = (u) => Math.hypot(...[0, 1, 2].map((k) => at(u, 0)[k] - at(u, 1)[k]));
    const done = [];
    const list = [];
    for (let i = 0; i < 320 && done.length < count; i++) {
      const [u, v] = [0.12 + rnd() * 0.68, 0.1 + rnd() * 0.78];
      const K = frame(at, u, v, 0.03, 0.04, flip);
      const r = r0 * (0.5 + rnd() ** 1.6 * 1.05);
      if (!ok(u, v) || done.some((o) => Math.hypot(o[0] - K.o[0], o[1] - K.o[1], o[2] - K.o[2]) < gap * (0.6 + r / r0 / 2))) continue;
      const c = 0.5 - 0.5 * Math.cos(PI * v);
      if (chord(u) * Math.min(c, 1 - c) < r + 1 || facing(K) < 0.12) continue;
      done.push(K.o);
      list.push(spot(K, r));
    }
    return list;
  }));
  // ひれの 先と うしろの ふちの うすい ところ（内がわから ぼかして あかるく する）
  const fringe = (all, edge, al = 0.15) => within(ctx, all, () => {
    [3.8, 2.8, 1.9, 1.1].forEach((w, i) => stroke(ctx, edge.slice(4 - i, i - 4), `rgba(216,217,207,${al})`, w, false));
  });
  const smooth = (t) => { const s = Math.max(0, Math.min(1, t)); return s * s * (3 - 2 * s); };
  // ----- よこの ひれ -----
  const wingEdge = (name, sd) => once(`e${name}${sd}`, () => {
    const [L, T] = F.edge(name === 'pec' ? RH_PEC : RH_PEL, sd, false);
    return { all: [...L, ...T.slice(1)], pale: [...L.slice(16), ...T.slice(1, -4)] };
  });
  const under = (name, sd) => shape(ctx, wingEdge(name, sd).all, sd > 0 && !top ? '#787f84' : '#8f9494', null); // すかした つけねの うしろに 白が 出ない ため
  const wing = (name, sd) => {
    const B = F[name][sd];
    const { all, pale } = wingEdge(name, sd);
    const e = B.n - 1;
    within(ctx, all, () => {
      // つけねは 肩の かげで すこし くらく、先へ うすく あかるい
      const shade = sd > 0 ? 0.42 : 0.12;
      rhPaint(ctx, F.memo[`${name}${sd}t`] ??= rhTurn(B), (j, i) => {
        const [x, y] = B.G[i][j];
        const s = i / e;
        return rhMot(x, y) + 0.3 * s * s - shade * Math.exp(-(((s - 0.24) / 0.2) ** 2));
      }, false, (j, i) => smooth((i / e) / (name === 'pec' ? 0.24 : 0.34)));
    });
    fringe(all, pale);
    ink(name + sd, all.slice(name === 'pec' ? 5 : 6, name === 'pec' ? -6 : -7));
    if (name === 'pec') scatter(name + sd, onMesh(B), -sd, 24, 0.6, 2.5, (u) => u > 0.27);
    else scatter(name + sd, onMesh(B), -sd, 7, 0.44, 1.7, (u) => u > 0.4);
  };
  // まうえから 見た 立つ ひれ: せなかの まんなかの ほそながい しずく。上の ふちが 光り、下がわは かげ
  const leaf = (D) => {
    const [x0, x1] = [D.lead[0][0], D.lead[D.lead.length - 1][0]];
    const at = (t, v) => {
      const w = D.t * 1.15 * (t < 0.34 ? Math.sin((t / 0.34) * PI * 0.5) ** 0.9 : 1 - ((t - 0.34) / 0.66) ** 1.6 * 0.84);
      return P(W(x0 + (x1 - x0) * t, v * w, 0));
    };
    const ts = Array.from({ length: 15 }, (_, i) => i / 14);
    const drop = (v) => [...ts.map((t) => at(t, -v)), ...ts.slice().reverse().map((t) => at(t, v))];
    for (let i = 6; i > 0; i--) shape(ctx, drop(1 + i * 0.22).map(([x, y]) => [x + 0.7, y + 0.9]), 'rgba(30,35,42,0.075)', null);
    const [a, b] = [at(0, 0), at(1, 0)];
    const fade = (c, k) => lgrad(ctx, a[0], a[1], b[0], b[1], [`rgba(${c},0)`, `rgba(${c},${k * 0.8})`, `rgba(${c},${k})`, `rgba(${c},${k})`, `rgba(${c},${k})`]); // 前は せなかから すこしずつ 立ちあがる
    shape(ctx, drop(1), fade('88,95,102', 1), fade('53,60,68', 0.9), 0.4);
    shape(ctx, [...ts.map((t) => at(t, -0.9)), ...ts.slice().reverse().map((t) => at(t, 0.05))], fade('150,154,153', 1), null);
    shape(ctx, [...ts.map((t) => at(t, -0.62)), ...ts.slice().reverse().map((t) => at(t, -0.1))], fade('190,192,186', 0.8), null);
  };
  // ----- 立つ ひれ -----
  const sail = (name) => {
    const D = name === 'd1' ? RH_D1 : RH_D2;
    if (top) { leaf(D); return; }
    const B = F[name];
    const { all, pale } = once(`e${name}`, () => {
      const [L, T] = F.edge(D, 1, true);
      return { all: [...L, ...T.slice(1)], pale: T.slice(0, -4) };
    });
    // ひれが せなかに おとす かげ（光は 左上の 前から なので うしろの 手前がわへ のびる）
    smear(`s${name}`, bodyAt(D.lead[0][0] + 11, 0.4), name === 'd1' ? 2.3 : 1.6, '24,32,44', 0.022, 2.1, 0.1);
    const tint = (j, i) => 0.18 + 0.22 * (i / (B.n - 1)) + 0.22 * smooth((j / (B.m - 1) - 0.7) / 0.3);
    const root = (j, i) => smooth((i / (B.n - 1)) / 0.2);
    rhPaint(ctx, F.memo[`${name}t`] ??= rhTurn(B), tint, false, root);
    fringe(all, pale, 0.09);
    ink(name, all.slice(4, -3));
    scatter(name, onMesh(B), 1, name === 'd1' ? 10 : 8, 0.44, 1.8, (u) => u > 0.2);
  };
  const fork = () => {
    within(ctx, F.fork, () => {
      for (const name of ['cl', 'cu']) {
        const B = F[name];
        const e = B.n - 1;
        // おびれは おの 肉から すこしずつ うすく なる
        rhPaint(ctx, F.memo[`${name}t`] ??= rhTurn(B), (j, i) => 0.12 + 0.2 * (i / e) + 0.2 * smooth((j / (B.m - 1) - 0.7) / 0.3), false, (j, i) => smooth((i / e + 0.03) / 0.36));
      }
    });
    fringe(F.fork, F.fork.slice(24, -24), 0.09);
    ink('fork', F.fork.slice(4, -4));
    scatter('cu', onMesh(F.cu), 1, 15, 0.38, 1.6, (u) => u > 0.12);
    scatter('cl', onMesh(F.cl), -1, 9, 0.36, 1.6, (u) => u > 0.16);
  };
  // ----- とげの ならぶ もりあがり -----
  // はだと 同じ 色の ひくい 尾根を 面として もりあげ（光の がわが あかるく、うらが かげに なる）、
  // その 背から 大きさ・あいだ・かたむきの ちがう とげを うしろへ ねかせて 生やす。
  // 線に よこ棒だと ぬいめや チャックに、同じ とげを ならべると のこぎりの 歯に 見えた
  const ridge = (key, path, wide, high, thorns, size) => {
    const N = 15;
    const { R, ts } = once(`p${key}`, () => ({ R: resample(path, N), ts: Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((PI * i) / (N - 1))) }));
    const at = (t) => {
      const q = Math.max(0, Math.min(N - 1.001, t * (N - 1)));
      const i = Math.floor(q);
      return mixPt(R[i], R[i + 1], q - i);
    };
    const fat = (t) => Math.sin(PI * Math.max(0, Math.min(1, t))) ** 0.75; // 両はしは ほそく ひくく なって はだへ きえる
    const tall = (t) => high * (top ? 0.72 : 1) * fat(t) * (1 + 0.16 * Math.sin(t * thorns * 5.1 + wide * 9));
    const made = once(`r${key}`, () => {
      const K = ts.map((t) => bodyAt(...at(t)));
      if (facing(K[N >> 1]) < 0.12) return null;
      const G = R.map((_, i) => Array.from({ length: 10 }, (__, j) => {
        const v = -1 + j / 4.5;
        const h = tall(ts[i]) * (0.5 + 0.5 * Math.cos(PI * v)) ** 0.85 + 0.02;
        const w = wide * (0.12 + 0.88 * fat(ts[i]));
        return [0, 1, 2].map((k) => K[i].o[k] + K[i].f[k] * v * w + K[i].n[k] * h);
      }));
      const foot = (c, d) => [...G.map((r) => P(r[c])), ...G.map((r) => P(r[9 - c])).reverse()].map(([x, y]) => [x + d, y + d * 1.3]);
      // とげ 1本ずつの 形
      const horns = [];
      let t = 0.09 + rnd() * 0.05;
      for (let i = 0; i < thorns; i++) {
        const h = size * (0.5 + 0.5 * Math.sin(PI * t)) * (0.55 + rnd() * 0.75);
        const [x, a] = at(t);
        const Q = bodyAt(x, a);
        const d = onBody(...at(Math.min(1, t + 0.04)));
        const l = Math.hypot(d[0] - Q.o[0], d[1] - Q.o[1], d[2] - Q.o[2]) || 1;
        Q.e = [0, 1, 2].map((k) => (d[k] - Q.o[k]) / l);
        const z = tall(t) * 0.62;
        const [lean, tilt] = [(top ? 0.5 : 0.92) * (0.8 + rnd() * 0.4), (rnd() - 0.5) * 0.5]; // まうえからは 高さが ほとんど 見えない
        const tip = put(Q, h * (0.85 + rnd() * 0.45), tilt * h, z + h * lean);
        const [f0, l1, l2, b1, b2, r2, r1] = [[-1.25, 0], [-0.6, -0.8], [0.35, -0.85], [1.05, -0.35], [1.05, 0.35], [0.35, 0.85], [-0.6, 0.8]].map(([p, q]) => put(Q, p * h, q * h, z));
        const b0 = mixPt(b1, b2, 0.5);
        const [nib, blunt] = [mixPt(tip, f0, 0.16), mixPt(tip, b0, 0.24)]; // さきは まるく すりへって いる
        const crown = mixPt(mixPt(nib, blunt, 0.5), tip, 0.75);
        const [near1, near2] = top ? [r1, r2] : [r1, b2];
        const hull = top ? [f0, l1, mixPt(l1, tip, 0.55), nib, crown, blunt, mixPt(r2, tip, 0.4), r2, r1] : [f0, l1, mixPt(l1, tip, 0.55), nib, crown, blunt, mixPt(b0, tip, 0.36), b2, r2, r1];
        const keel = mixPt(mixPt(f0, near1, 0.62), tip, 0.42);
        horns.push({ hull, drop: hull.map(([p, q]) => [p + 0.5, q + 0.65]), dark: [mixPt(f0, near1, 0.75), keel, mixPt(nib, blunt, 0.55), blunt, mixPt(near2, tip, 0.36), near2, r2], a: mixPt(f0, b0, 0.5), b: tip });
        t += ((0.84 / thorns) * (0.62 + rnd() * 0.76));
        if (t > 0.94) break;
      }
      return { B: { ...rhTurn(F.mesh(G)), lap: 0.12, hide: true }, shades: [foot(1, 0.95), foot(2, 0.8), foot(3, 0.7)], horns, crest: G.slice(2, -2).map((r) => P(r[4])) };
    });
    if (!made) return;
    for (const p of made.shades) shape(ctx, p, 'rgba(26,31,39,0.08)', null);
    rhPaint(ctx, made.B, () => (top ? 0 : 0.25), false, (j, i) => smooth(Math.min(j, 9 - j) / 2.4) * smooth(Math.min(i + 0.5, N - 1.5 - i) / 3));
    if (path[1][1] < 0 && !top) stroke(ctx, made.crest, 'rgba(53,60,68,0.75)', 0.3);
    many(made.horns.map((h) => h.drop), 'rgba(28,33,41,0.34)');
    for (const { hull, dark, a, b } of made.horns) {
      shape(ctx, hull, lgrad(ctx, a[0], a[1], b[0], b[1], ['#979da0', '#c3c5c1', '#e6e5da']), null);
      shape(ctx, dark, 'rgba(52,60,70,0.7)', null);
      if (path[1][1] < 0 && !top) stroke(ctx, hull.slice(2, 6), RH_EDGE, 0.24); // むこうの とげは りんかくに 出るので ほそい 線で とじる
    }
  };
  // ----- 目と 水を すう あな -----
  const face = (sd) => {
    const K = bodyAt(13.2, sd * 0.98);
    if (facing(K) > 0) { // 水を すう あな。目の すぐ うしろに ななめに あく
      const hole = [[-1.35, 0.1], [-0.3, -0.62], [1, -0.42], [1.4, 0.1], [0.2, 0.6]];
      for (let i = 5; i > 0; i--) shape(ctx, hole.map(([x, y]) => put(K, x * (0.8 + i * 0.13), y * (0.8 + i * 0.2) * sd)), 'rgba(26,31,38,0.14)', null);
      shape(ctx, hole.map(([x, y]) => put(K, x * 0.82, (y * 0.72 + 0.05) * sd)), '#1d2127', null);
    }
    const E = bodyAt(RH_EYE[0], sd * RH_EYE[1]);
    const oval16 = (rx, ry, dx = 0, dy = 0, z = 0.45) => Array.from({ length: 16 }, (_, i) => put(E, dx + Math.cos((i / 16) * PI * 2) * rx, (dy + Math.sin((i / 16) * PI * 2) * ry) * sd, z));
    if (facing(E) < 0.12) { // むこうの 目は まゆの もりあがりの うしろに 半分 かくれる
      const [x, y] = put(E, 0, 0, 0.45);
      disc(ctx, x + 1.2, y + 1.5, 1.8, '#8a9195', RH_EDGE, 0.36);
      disc(ctx, x + 0.9, y + 0.9, 0.8, '#23272c');
      return;
    }
    for (let i = 5; i > 0; i--) shape(ctx, oval16(1.35 + i * 0.16, 1 + i * 0.15), 'rgba(26,31,39,0.1)', null); // 目の くぼみ
    const ball = oval16(1.32, 1);
    shape(ctx, ball, '#8d8468', '#1f2328', 0.4);
    within(ctx, ball, () => {
      shape(ctx, oval16(0.98, 0.72, 0.05, 0.02), '#0c0e11', null);
      for (const w of [0.55, 0.32]) stroke(ctx, [[-1.5, -0.1], [-0.8, -0.78], [0, -0.98], [0.8, -0.78], [1.5, -0.1]].map(([x, y]) => put(E, x, y * sd, 0.45)), 'rgba(12,14,18,0.45)', w * 2); // 上まぶたの かげ
    });
    // 上まぶたの ひだ（まゆの もりあがりへ つづく）
    stroke(ctx, [[-1.75, 0.15], [-0.95, -0.88], [0, -1.16], [0.95, -0.9], [1.75, 0.1]].map(([x, y]) => put(E, x, y * sd, 0.5)), 'rgba(196,198,192,0.45)', 0.45);
    const c = put(E, -0.4, -0.18 * sd, 0.45);
    disc(ctx, c[0], c[1], 0.3, 'rgba(255,255,255,0.9)');
  };

  // ----- 描く 順: むこうの ひれ → お → からだ → 手前の ひれ → せなかの もの -----
  if (!top) {
    // むこうの はらびれは せなかの うしろに かくれる（出すと ふちの 小さな きずに 見えた）
    under('pec', -1);
    wing('pec', -1);
    shape(ctx, F.fork, '#737b82', null);
    for (const D of [RH_D1, RH_D2]) shape(ctx, F.edge(D, 1, true).flat(), '#6b747c', null); // かげ絵に したとき、すかした つけねが 白く ぬけない ため
    face(-1);
  } else for (const name of ['pel', 'pec']) under(name, -1);
  for (const name of ['pel', 'pec']) under(name, 1);
  shape(ctx, F.outline, '#878d91', null);
  within(ctx, F.outline, () => {
    stroke(ctx, F.bow, '#b9bab3', 8); // はなさきは 面の 帯が ふちまで とどかない ところが あるので、下に ふちの 色を しく
    rhPaint(ctx, body, (i, j) => {
      const [x, y] = [xs[i], (j / 30 - 0.5) * 20];
      const low = Math.min(1, Math.max(0, Math.abs(j - 15) - 10) / 3); // わきの 下は おなかの 白さが まわりこむ
      const ridgeLight = 0.2 * Math.exp(-(((j - 13.4) / 3) ** 2)); // せなかの 広い やわらかな 光
      return rhMot(x, y) + ridgeLight + (x < 4 ? 0.5 * (1 - x / 4) : 0) + low * (x < 16 ? 1.3 : Math.max(0.6, 1.3 - (x - 16) / 10));
    }, true, top ? null : (i) => smooth((90.5 - xs[i]) / 8)); // おの 先は おびれへ とけこむ
    // はなさきの ふちは うすくて 白っぽい
    for (const [w, al] of [[6.4, 0.1], [4.6, 0.12], [3, 0.2], [1.7, 0.3]]) stroke(ctx, F.bow, `rgba(214,214,204,${al})`, w);
    // さめはだの つぶ: 面に そって ちいさく（りんかくの ちかくほど つまって 見える）
    for (const [key, color, w] of [['grainD', 'rgba(30,36,44,0.15)', 0.26], ['grainL', 'rgba(236,237,228,0.2)', 0.24]]) {
      const dots = once(key, () => Array.from({ length: 380 }, () => {
        const [x, a] = [1 + rnd() * 84, (rnd() * 2 - 1) * 1.45];
        return [P(onBody(x, a)), P(onBody(x + 0.12 + rnd() * 0.08, a))];
      }));
      ctx.beginPath();
      for (const [p, q] of dots) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  });
  if (!top) fork();
  F.rims.forEach((r, i) => ink(`rim${i}`, r));
  for (const name of ['pel', 'pec']) { if (top) wing(name, -1); wing(name, 1); }
  // 両目の あいだの くろい なみ形の おび。とぎれや 太い 細いを まぜる（同じ 線を 3本 ならべると 文字に 見えた）
  const bars = once('bars', () => {
    const make = (x0, a0, a1, w0, wave, phase) => [1.5, 1.2, 0.95, 0.66].map((s) => {
      const n = 15;
      const [up, down] = [[], []];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = a0 + (a1 - a0) * t;
        const x = x0 + wave * Math.sin(phase + a * 12) + 0.12 * Math.sin(phase * 3 + a * 27);
        const w = w0 * Math.sin(PI * t) ** 0.55 * (0.86 + 0.24 * Math.sin(phase * 2 + a * 21)) * s + (s - 1) * 0.12;
        up.push(P(onBody(x - w, a)));
        down.push(P(onBody(x + w, a)));
      }
      return [...up, ...down.reverse()];
    });
    return [
      make(5.8, -0.5, 0.1, 0.5, 0.36, 0.6), make(6.2, 0.2, 0.5, 0.42, 0.3, 0.2),
      make(8.7, -0.58, -0.2, 0.44, 0.3, 2.1), make(9, -0.12, 0.56, 0.58, 0.42, 1.2),
      make(11.9, -0.46, 0.3, 0.54, 0.4, 3.6),
      make(14.4, -0.1, 0.32, 0.34, 0.28, 1),
    ];
  });
  for (let k = 0; k < 4; k++) many(bars.map((b) => b[k]), 'rgba(36,41,48,0.23)');
  // むなびれの つけねの 上の くろい しみと、それを かこむ ちいさな 白い 点
  for (const sd of [-1, 1]) {
    const K = bodyAt(20.9, sd * 0.98);
    if (facing(K) < 0.05) continue;
    smear(`blot${sd}`, K, 1.4, '26,30,37', 0.165, 1.2, 0.34);
    dotAll(once(`halo${sd}`, () => Array.from({ length: 9 }, (_, i) => {
      const [t, r] = [(i / 9) * PI * 2 + rnd() * 0.4, 2.35 + rnd() * 0.4];
      const [u, v] = [Math.cos(t) * r * 1.1, Math.sin(t) * r];
      const y = K.f.map((f, k) => K.o[k] + K.e[k] * u + f * v);
      return spot({ ...K, o: y }, 0.24 + rnd() * 0.16);
    })));
  }
  // からだの 白い 点: せなかの まんなかと あたまには すくなく、わきばらは 大きく、おは ちいさく こまかい
  dotAll(once('body', () => {
    const done = [];
    const list = [];
    for (let i = 0; i < 2600 && done.length < 112; i++) {
      const x = 4 + rnd() * (top ? 88 : 80);
      const a = (rnd() * 2 - 1) * 1.4;
      if (x < 17 ? rnd() > 0.13 || Math.abs(a) > 0.66 : Math.abs(a) < (x < 38 ? 0.62 : x < 74 ? 0.42 : 0.1)) continue;
      if (x > 16 && x < 26 && Math.abs(Math.abs(a) - 0.98) < 0.44) continue; // くろい しみの まわり
      if (((x > 36 && x < 53) || (x > 58 && x < 74)) && Math.abs(a) < 0.72) continue; // せびれの つけね
      if (x > 21 && x < 34 && Math.abs(a) < 1.12) continue; // とげの 尾根の ところ
      const K = bodyAt(x, a);
      const w = lerpT(RH_W, x);
      const big = x < 17 ? 0.42 : x < 56 ? 0.72 : 0.72 - ((x - 56) / 36) * 0.4;
      const r = big * (0.55 + rnd() ** 1.5 * 0.7);
      const gap = (x < 56 ? 2.7 : 2.7 - ((x - 56) / 36) * 1.2) * (0.65 + r / big / 2);
      if (facing(K) < 0.16 || w * (1 - Math.abs(Math.sin(a))) < 0.1 + r * 0.5 || done.some((o) => Math.hypot(o[0] - K.o[0], o[1] - K.o[1], o[2] - K.o[2]) < gap)) continue;
      done.push(K.o);
      list.push(spot(K, Math.min(r, w * 0.2)));
    }
    return list;
  }));
  const brow = (sd) => ridge(`b${sd}`, [[5.2, 0.7], [7, 0.8], [9.2, 0.82], [11.8, 0.76], [14.8, 0.6]].map(([x, a]) => [x, a * sd]), 1.15, 0.95, sd < 0 && !top ? 5 : 6, sd < 0 && !top ? 0.52 : 0.66);
  const shoulder = (sd) => {
    const k = sd < 0 && !top ? 0.72 : 1; // むこうの とげは せなかの ふちに ならぶので ひくく する
    ridge(`i${sd}`, [[20.6, 0.44], [25, 0.5], [29.4, 0.5], [34, 0.42]].map(([x, a]) => [x, a * sd]), 1.35, 1.1, 5, 1.04 * k);
    ridge(`o${sd}`, [[24, 0.86], [27.4, 0.9], [31.6, 0.85]].map(([x, a]) => [x, a * sd]), 1.15, 0.9, 4, 0.9 * k);
  };
  brow(-1);
  if (top) face(-1);
  shoulder(-1);
  ridge('mid', [[16.4, 0], [23, 0], [30, 0], [37, 0]], 1.5, 1.3, 9, 1.22);
  shoulder(1);
  face(1);
  brow(1);
  ridge('small', [[52.6, 0], [56, 0], [60, 0]], 0.8, 0.45, 4, 0.52);
  sail('d2');
  sail('d1');
  if (top) { // おびれの 上の ふち: おの 肉から すこしずつ とがって、左上が 光る
    const ts = Array.from({ length: 12 }, (_, i) => 80 + (i / 11) * 19.4);
    const w = (x) => lerpT(RH_W, x);
    const [a, b] = [P(W(80, 0, 0)), P(W(99.4, 0, 0))];
    const run = (u, v) => [...ts.map((x) => P(W(x, w(x) * u, 0))), ...ts.slice().reverse().map((x) => P(W(x, w(x) * v, 0)))];
    shape(ctx, run(0, 0.72), lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(56,63,71,0)', 'rgba(56,63,71,0.55)', 'rgba(56,63,71,0.6)']), null);
    shape(ctx, run(-0.6, 0), lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(196,198,191,0)', 'rgba(196,198,191,0.75)', 'rgba(196,198,191,0.8)']), null);
  }
}

const bowmouthGuitarfish = {
  group: 'shark', level: 3, similar: ['sawfish', 'whaleshark'],
  box: [-64, -51, 91, 38],
  draw(ctx) {
    drawGuitarfish(ctx, { yaw: 0.62, elev: 0.77, ox: 0, oy: 0, near: 0.003, droop: [5.2, -2.8], swing: (x) => { const t = Math.max(0, x - 34) / 66; return -0.17 * Math.sin(Math.min(1, t * 1.7) * PI) + 0.7 * t * t; } });
  },
};
const bowmouthAlt = {
  box: [-71, -42, 104, 42],
  draw(ctx) {
    drawGuitarfish(ctx, { yaw: 0, elev: PI / 2, ox: 0, oy: 0, near: 0, swing: (x) => 0.25 * Math.sin((Math.max(0, x - 38) / 62) * PI * 1.3) });
  },
  marks: [[0, -61, 0], [1, -18.7, 0.6], [2, 12, 0.6], [3, -19.2, -24.4]],
};

// ---------- シビレエイ ----------
// おぼんの ような まるい からだ（はばが 長さより すこし 大きい）に、みじかく ふとい しっぽ。しっぽは 全長の 4わり。
// 先は 大きな まるい おびれ、つけねの うしろに せびれが 1つ（2つ ある なかまと ちがう）。はだは やわらかく とげも うろこも ない。
// アカエイと 同じ よこむきだと まぎれるので、あたまを 左上・しっぽを 右下に して、しっぽを ゆるく まげる。
// 上から 見ると 立った ひれは 線に なるので、せびれと おびれは すこし たおれた ところを 描く。
// u ＝ はなさきから 尾へ、v ＝ からだの まんなかからの よこ。まがった 芯に そって 画面へ うつす
const RAY_SPINE = (() => {
  const out = [];
  let x = -76;
  let y = -37;
  for (let u = 0; u <= 176; u += 2) {
    out.push([x, y, 0]);
    const t = Math.max(0, Math.min(1, (u - 84) / 76));
    const th = 0.56 - 0.6 * t * t * (3 - 2 * t);
    out[out.length - 1][2] = th;
    x += Math.cos(th) * 2;
    y += Math.sin(th) * 2;
  }
  return out;
})();
const rayAt = (u, v) => {
  const i = Math.max(0, Math.min(RAY_SPINE.length - 2, Math.floor(u / 2)));
  const [x, y, th] = RAY_SPINE[i];
  const d = u - i * 2;
  return [x + Math.cos(th) * d - Math.sin(th) * v, y + Math.sin(th) * d + Math.cos(th) * v];
};
const rayPts = (list) => list.map((p) => (p.length > 2 ? [...rayAt(p[0], p[1]), p[2]] : rayAt(p[0], p[1])));
// 円ばん（むなびれ）と しっぽは べつの りんかく。円ばんの うしろの かどは はらびれの 上に 重なり、しっぽの つけねで くびれる。
// ひとつづきに しぼると、えの ついた フライパンや オタマジャクシに 見えた。ふちは やわらかい ひれなので、ごく ゆるく なみうつ
const RAY_DISC = rayPts([[0.4, 0], [0.2, -10], [2.2, -19], [6.6, -28], [13.4, -36.6], [23, -44.4], [35, -49.4], [48, -50.6], [60, -47.6], [70, -41.6], [77.6, -33.4], [82.4, -25], [83.8, -18.4], [82.6, -14.4, 1], [90, -10], [97, 0], [90, 10], [82.6, 14.4, 1], [85, 18.8], [84.4, 26], [79.4, 34.6], [71.6, 42.2], [61, 46.8], [49, 49.6], [36, 49], [24, 45], [14, 37.4], [6.4, 28.2], [2, 18.6], [0.4, 9.4]]);
const RAY_TAIL = rayPts(mirrorY([[52, 0], [56, -14], [70, -17], [82, -16.4], [94, -14.6], [106, -12.3], [118, -9.8], [129, -7.5], [139, -5.4], [147, -2.4], [149, 0]]));
const electricRay = {
  group: 'shark', level: 2, similar: ['flounder', 'marbledflounder'],
  box: [-88, -64, 79, 47],
  draw(ctx) {
    const edge = '#4c2014';
    const ray = 'rgba(70,26,14,0.13)';
    const soft = 'rgba(255,220,196,0.06)';
    // はらびれ: まるい はり出しが 2つ。円ばんの うしろの ふちの 下から 出て、しっぽの 両わきに つく
    for (const [sd, lobe] of [[-1, [[74, -35], [83, -38.6], [93, -37.4], [101.6, -31], [105.4, -21.6], [103, -10]]], [1, [[75, 35], [85, 39], [96, 37], [104.6, 30], [109, 21], [108, 10]]]]) {
      const fin = softFin(ctx, rayPts([[70, 24 * sd], [80, 13 * sd], [(sd < 0 ? 94 : 100), 8 * sd]]), rayPts(lobe), { tone: ['#5f2f1f', '#74402b', '#8f5a43'], edge, n: 13, ray, light: soft, width: 0.75 });
      // 円ばんの うしろの ふちが おとす かげ
      within(ctx, fin, () => { for (let i = 1; i <= 12; i++) stroke(ctx, rayPts([[70, 41], [78, 34], [84, 26], [85, 18.4], [81, 13]].map(([u, v]) => [u, v * sd])), 'rgba(44,12,4,0.035)', i); });
    }
    // おびれ: 大きな まるい うちわ。しっぽの はしを つつむ。つけねが すける ので、下じきを 先に 1まい 描く
    const paddle = (o) => softFin(ctx, rayPts([[124, -5], [122, 0], [124, 5]]), rayPts([[131, -9.6], [138, -15], [148, -19], [158, -18.6], [166, -12.6], [169.4, -3], [168, 7.6], [161, 14.6], [150, 16.6], [139, 13], [131, 8]]), { n: 15, ray: 'rgba(60,22,12,0.15)', light: 'rgba(255,220,196,0.07)', width: 0.8, ...o });
    paddle({ tone: ['#733b29', '#7d432e', '#844a32', '#985d43'], edge });
    const r = seeded(5320);
    // はだの こまかい つぶ と、ふちの ぼけた こい しみ・うすい しみ
    const skin = (n, at) => {
      for (let i = 0; i < n; i++) {
        const [x, y] = at();
        disc(ctx, x, y, 0.2 + r() * 0.42, r() < 0.6 ? 'rgba(70,24,12,0.24)' : 'rgba(255,220,190,0.26)');
      }
    };
    // 円ばん
    const c = rayAt(44, -8);
    shape(ctx, RAY_DISC, rgrad(ctx, c[0], c[1], 66, ['#a8674a', '#97553b', '#86452f', '#753927', '#632f20']), null);
    within(ctx, RAY_DISC, () => {
      // でんきを つくる ところ（あたまの 左右。そら豆の 形が はだの 下に うすく すける。中は あみ目）
      for (const sd of [-1, 1]) {
        const org = (k) => [[12, 19], [21, 15.6], [34, 17], [46, 18.6], [54, 24], [55, 32], [48, 39], [35.6, 41.6], [22.6, 37.6], [13.6, 29]].map(([u, v]) => rayAt(34 + (u - 34) * k, (28 + (v - 28) * k) * sd));
        for (let i = 0; i < 11; i++) shape(ctx, org(1.08 - i * 0.026), 'rgba(238,186,138,0.018)', null);
        within(ctx, org(0.96), () => {
          for (let u = 12; u < 57; u += 4) for (let v = 15; v < 42; v += 3.6) {
            const q = rayAt(u + (Math.round(v / 3.6) % 2) * 2 + (r() - 0.5) * 0.7, (v + (r() - 0.5) * 0.7) * sd);
            disc(ctx, q[0], q[1], 1, 'rgba(255,214,170,0.036)');
          }
        });
      }
      const at = () => {
        const a = r() * PI * 2;
        const q = Math.sqrt(r()) * 0.98;
        return rayAt(43 + Math.cos(a) * q * 42, Math.sin(a) * q * 49);
      };
      // こい しみ（場所と 大きさを 1つずつ きめる）。まんなかは すくなめ
      for (const [u, v, q, al] of [[30, -33, 7, 0.42], [50, 13, 6, 0.36], [65, -22, 7, 0.44], [44, 36, 5.6, 0.42], [71, 24, 5, 0.4], [55, -40, 4.4, 0.4], [11, 17, 4, 0.34], [38, -8, 4, 0.3], [23, 34, 3.6, 0.36], [74, 2, 4.4, 0.3], [15, -24, 3.4, 0.34], [58, 40, 3, 0.36]]) cloud(ctx, ...rayAt(u, v), q, '62,20,10', al, r, 0.85);
      for (const [u, v, q] of [[62, 6, 4], [58, -30, 4], [38, 26, 4], [20, -12, 3.4], [66, 34, 3]]) cloud(ctx, ...rayAt(u, v), q, '236,186,140', 0.24, r, 0.85);
      // こい 小さな 点を ふぞろいに ちらす（なめらかな ちゃいろだけだと 焼いた たべものに 見えた）
      for (let i = 0; i < 36; i++) {
        const [x, y] = at();
        patch(ctx, x, y, 0.5 + r() * 0.95, `rgba(52,16,8,${0.3 + r() * 0.3})`, r, 7, 0.85);
      }
      skin(130, at);
    });
    softEdge(ctx, RAY_DISC, 12, 0.32, 12, '60,16,6');
    within(ctx, RAY_DISC, () => {
      // あたまから しっぽへ つづく からだの もりあがり: 左上は あかるく、右下の わきに やわらかい かげ
      for (let i = 1; i <= 10; i++) stroke(ctx, rayPts([[16, 11], [34, 12], [58, 12.6], [84, 11]]), 'rgba(46,12,5,0.035)', i * 1.84);
      for (let i = 1; i <= 11; i++) stroke(ctx, rayPts([[18, -1], [48, -3], [84, -3]]), 'rgba(255,216,178,0.038)', i * 1.88);
      const g = rayAt(26, -26);
      sheen(ctx, g[0], g[1], 22, 0.6, 0.15);
      // ふちの うすい ひれ: やわらかい 明るい ふちどり。はばは 場所で かわり、左下の うしろは すこし もちあがって 内がわに かげが できる
      // （ふちへ むかう すじや 明るい たての 山を ならべると、ビニールの てかり・ゆびの あとに 見えた）
      const q = (a, k) => rayAt(43 - Math.cos(a) * 42.6 * k, Math.sin(a) * 49.4 * k); // a ＝ はなさきから、＋が 左の わき
      for (let i = 1; i <= 8; i++) shape(ctx, RAY_DISC, null, 'rgba(228,176,136,0.038)', i * 1.35);
      const lift = (k) => Array.from({ length: 13 }, (_, i) => q(0.95 + (i / 12) * 1.5, k + 0.012 * Math.sin(i * 1.3)));
      for (let i = 1; i <= 9; i++) {
        stroke(ctx, lift(0.86), 'rgba(48,14,6,0.032)', i * 1.25);
        stroke(ctx, lift(0.96), 'rgba(236,184,142,0.034)', i * 0.66);
      }
      // ふちに そう うすい まだら（円の まるみに そって よこに ながい）
      for (const [a, k, l, al] of [[0.42, 0.85, 5, 0.2], [1.2, 0.74, 6, 0.2], [2.05, 0.82, 5.4, 0.22], [-0.7, 0.83, 6, 0.2], [-1.36, 0.86, 5, 0.18], [-1.95, 0.78, 6.4, 0.22]]) {
        const [m, e] = [q(a, k), q(a + 0.06, k)];
        const d = Math.hypot(e[0] - m[0], e[1] - m[1]);
        const t = [(e[0] - m[0]) / d, (e[1] - m[1]) / d];
        const f = [1, 0.6, 0.86, 0.5, 1.1, 0.7, 0.8, 0.56].map((w, i) => [Math.cos((i / 8) * PI * 2) * l * w, Math.sin((i / 8) * PI * 2) * l * 0.5 * w]);
        for (let i = 0; i < 7; i++) shape(ctx, f.map(([u, v]) => [m[0] + (t[0] * u - t[1] * v) * (1.4 - i * 0.15), m[1] + (t[1] * u + t[0] * v) * (1.4 - i * 0.15)]), `rgba(58,18,8,${al / 7})`, null);
      }
    });
    // 線は うしろの まんなか（しっぽへ つづく ところ）だけ 引かない
    openEdge(ctx, RAY_DISC, [[...rayAt(90, 0), 14.6, 1]], edge, 0.8);
    // しっぽ: 太い 肉の しっぽ。円ばんの まんなかの もりあがりから そのまま つづくので、はじまりは すけさせて 上に 重ねる
    // （円ばんの 下から 出すと、さしこんだ ぼうに 見えた）
    shape(ctx, RAY_TAIL, lgrad(ctx, ...rayAt(56, 0), ...rayAt(148, 0), ['rgba(146,81,56,0)', 'rgba(146,81,56,0.75)', '#8f4f37', '#8b4c35', '#874933', '#824630', '#7d432e']), null);
    within(ctx, RAY_TAIL, () => {
      for (let i = 1; i <= 16; i++) stroke(ctx, rayPts([[84, -3], [98, -2.6], [116, -2], [142, -1]]), 'rgba(255,220,178,0.02)', i * 1.05);
      for (const [u, v, q] of [[96, 5, 4], [126, 3, 3.4], [110, -6, 3], [138, -1, 2.6]]) cloud(ctx, ...rayAt(u, v), q, '62,20,10', 0.34, r);
      skin(40, () => rayAt(80 + r() * 62, (r() * 2 - 1) * 9));
    });
    for (const sd of [-1, 1]) {
      const L = rayPts([[83.4, 16.2], [88, 15.6], [100, 13.5], [112, 11.05], [124, 8.5], [134, 6.4]].map(([u, v]) => [u, v * sd]));
      within(ctx, RAY_TAIL, () => { for (let i = 1; i <= 14; i++) stroke(ctx, L, 'rgba(60,16,6,0.026)', i * 0.85); });
      stroke(ctx, L, edge, 0.8);
    }
    paddle({ tone: ['rgba(125,67,46,0)', '#7d432e', '#844a32', '#985d43'], edge: '76,32,20', fade: [0.12, 0.32] });
    // せびれ: 1つ だけ。しっぽの 背すじの 上に ながい つけねで のり、前から ゆるく のぼって うしろへ まるく たおれる。
    // つけねは 色・すじ・線とも しっぽへ とけこませる（みじかい つけねで 立てると、葉を さした ように 見えた）
    within(ctx, RAY_TAIL, () => {
      for (let i = 1; i <= 12; i++) stroke(ctx, rayPts([[103, 1.8], [113, 2.6], [125, 1.8]]), 'rgba(50,14,6,0.03)', i * 0.8);
    });
    softFin(ctx, rayPts([[99, 1.6], [112, 2.4], [124, 1.6]]), rayPts([[101.6, -4.6], [105, -10.6], [110, -15.6], [116.6, -18.2], [123, -17.4], [127.4, -13], [128.6, -7], [126.6, -1.8]]), { tone: ['rgba(140,78,54,0)', 'rgba(140,78,54,0.9)', '#8d4f38', '#a4684f'], edge: '76,32,20', fade: [0.34, 0.62], n: 12, ray: 'rgba(60,22,12,0.17)', light: 'rgba(255,220,196,0.1)', width: 0.8 });
    // 目（とても 小さい）と、すぐ うしろに ついた 水を すう あな（噴水孔）。あなは ふちが ひくく もりあがる。
    // あなを 目と 同じ 大きさ・こさに すると ブタの はなや 2つめの 目に 見えたので、目より 小さい ななめの さけめに して、くろく 光るのは 目だけに する
    for (const sd of [-1, 1]) {
      const h = rayAt(21, 9.3 * sd);
      for (let i = 1; i <= 9; i++) oval(ctx, h[0] + 0.3, h[1] + 0.3, 2.1 + i * 0.22, 1.6 + i * 0.22, 'rgba(228,166,128,0.045)', null, 1, 0.56);
      for (let i = 0; i < 12; i++) oval(ctx, h[0] + 0.02 * i, h[1] + 0.03 * i, 2.2 - i * 0.1, 1.6 - i * 0.1, 'rgba(48,16,8,0.06)', null, 1, 0.56);
      for (let i = 1; i <= 4; i++) stroke(ctx, [[2.3, 0.4], [1.7, 1.6], [0.3, 1.8], [-1.2, 1]].map(([a, b]) => [h[0] + a, h[1] + b]), 'rgba(236,178,140,0.12)', i * 0.28); // 下の ふちに あたる 光
      const e = rayAt(16.4, 8.8 * sd);
      for (let i = 1; i <= 7; i++) disc(ctx, e[0], e[1] + 0.2, 1.9 + i * 0.3, i > 3 ? 'rgba(226,160,124,0.09)' : 'rgba(60,20,10,0.12)'); // すこし もりあがった まぶた
      disc(ctx, e[0], e[1], 2.45, '#a9714c', 'rgba(50,18,8,0.8)', 0.45);
      disc(ctx, e[0], e[1], 1.85, '#0e0806');
      disc(ctx, e[0] - 0.55, e[1] - 0.65, 0.4, 'rgba(255,255,255,0.9)');
    }
  },
};

// ---------- ニシキテグリ ----------
// サンゴの あいだに すむ 小さな 魚の オス（まえの せびれが 高く とがる）。属の 和名「ニシキテグリ属」は 文字の 資料で 直接は 見つからなかった。
// もようは 細かく すると 小さい 絵で どろの 色に なるので、わきばらに ふとい オレンジの 帯を 7本。まがり・枝わかれ・とぎれた はしを まぜ、
// とじた わは ほとんど 作らない（おなじ わを ならべると くさり・目玉の シール・ヘビの かわに 見えた）。いくつかは せなかと おなかの ふちへ 出ていく。
// 地の 青と オレンジは 同じ くらいの 面に する（どちらが 地の 色かは 資料で ちがう）。みどりは せなかと おなかの 帯の あいだに ふぞろいに おく。
// かげで わかる ように、高い 前の せびれ・うしろの せびれ・まるい おびれ・スカートの ような はらびれを からだから 大きく 出す
const TEG_NAVY = '#14235c';
const TEG_ORANGE = '#ee7d2a';
// せなかは 前の せびれの 下が いちばん 高い ゆるい 弓なり、おなかは はらびれの うしろで すこし ふくらむ
const TEG_BODY = [[-55.8, 9.4], [-56, 5], [-54, -0.4], [-49.4, -6.4], [-42.4, -11.4], [-33, -14.8], [-23, -16.8], [-12, -17], [2, -15.6], [18, -12.6], [34, -9.2], [47, -6.8], [57, -6], [61, -3], [61.6, 0.6], [61, 4], [57, 7], [48, 8.4], [35, 12], [20, 16.4], [5, 19.2], [-9, 20], [-23, 19.2], [-36, 17.6], [-47, 15.4], [-53.4, 12]];
// 帯の 芯と 太さ（はしから はしまで。0 に ちかい はしは ほそく きえる）
const TEG_BANDS = [
  [[[-25, -21], [-24, -12.6], [-19, -7.6], [-12.4, -8.8], [-9.4, -13.4], [-10, -21]], [3, 4.4, 5, 4.6, 3.6, 3]],
  [[[-39, 1.6], [-32, -2.2], [-26, -1.4], [-22.6, 3], [-16, 4.4], [-10.4, 0.8], [-5.6, -4.8], [1, -7], [6.4, -4], [6, 1.4], [0.6, 3]], [1, 3, 4.2, 5, 5.2, 4.8, 5.4, 5.6, 5, 4.2, 2.6]],
  [[[-31, 24], [-29, 14.4], [-23.4, 10.8], [-16, 12], [-13.6, 17], [-15, 24]], [2.6, 4, 4.6, 4.4, 3.4, 2.6]],
  [[[1, -20], [5.6, -13.4], [13, -11], [17.4, -6], [15, 0.4], [16.6, 6.4], [23, 7.4], [28, 3.2]], [2.4, 3.6, 4.4, 5.2, 5.4, 5.4, 4.8, 2.8]],
  [[[-9, 9.4], [-2, 9.6], [4.6, 11.4], [10.6, 10.6], [16.4, 6.6]], [2.6, 4.8, 5, 4.6, 4.4]],
  [[[24, -16], [25.6, -8.6], [24.8, -3.6], [30, -0.8], [36, -2.6], [41, -5], [47, -3.2], [53, -1.6]], [2.4, 3.4, 4.2, 4.8, 4.6, 4.4, 4, 2.4]],
  [[[20, 20], [27, 12.6], [34, 7.4], [41, 4.4], [47, 4], [54, 3.4]], [2, 3.2, 4.4, 4.6, 4.2, 2.6]],
  // 枝わかれ
  [[[-4, 10], [-4.8, 15], [-1, 21]], [4, 3.4, 2.4]],
  [[[33.6, -1.6], [35.4, 2.4], [38, 5.4]], [3.6, 3.2, 3.6]],
  [[[-1, -7], [-2, -12], [-5, -13.6]], [3.6, 3, 1.4]],
];
// 帯の あいだの みどり〜青みどり（せなかと おなか より）
const TEG_GREEN = [
  [[-18, -14], [-15, -13], [-14.6, -11.4], [-18, -11], [-20, -12.4]], [[-4, -16.6], [1, -13.6], [4, -10.6], [1.6, -10.4], [-3, -15]], [[13, -14.6], [20, -11], [21, -6], [19.6, -8], [15, -12]],
  [[31, -9.6], [36, -8], [34, -5], [29.6, -5], [28.6, -8]], [[-25, 16], [-19, 15], [-18, 19], [-25, 20]], [[-10, 13.6], [-7.6, 14.4], [-6, 20], [-11, 20]], [[3, 15], [12, 14], [19, 11], [15, 17], [5, 19]],
  [[-34, 5], [-28, 3], [-27, 6.4], [-32, 10]], [[8, 3], [11, 1], [12, 6], [8, 7.4], [6, 6]], [[41, -1], [47, 0], [52, 1.4], [46, 1.6], [41, 1.4]], [[36, 11], [42, 8], [50, 7], [43, 11]],
];
const mandarinfish = {
  group: 'perch', level: 3, similar: ['lionfish', 'clownfish', 'mudskipper'],
  box: [-72, -60, 90, 40],
  draw(ctx) {
    const edge = '#182050';
    const ray = 'rgba(90,20,10,0.3)';
    // ひれ: 赤みの ある オレンジ。ふちは あかるい 青、中に 波うつ 青い すじ（つけねから ふちまでの わりあい t で おく）
    const tegFin = (base, tip, n, bands, seed, opt = {}) => {
      const r = seeded(seed);
      const { root, spines = [], ...rest } = opt;
      const pts = softFin(ctx, base, tip, {
        tone: ['#d9601e', '#ea7426', '#e2582a'], edge, n, ray, light: 'rgba(255,220,150,0.14)', width: 0.7, ...rest,
        over(c, B, T) {
          for (const L of spines) { // とげは 青い すじの 下に、すじと 同じ ほそい 色で（上から こい 線を 引くと、やぶれ目や おり目に 見えた）
            shape(c, snake(L, [1.5, 1.1, 0.8, 0.5], 24).outline, 'rgba(112,34,14,0.5)', null);
            stroke(c, L.map(([x, y]) => [x + 0.5, y]), 'rgba(255,196,120,0.3)', 0.4);
          }
          const m = 26;
          const B2 = resample(B, m);
          const T2 = resample(T, m);
          for (const [t, amp, w, fr] of bands) {
            const ph = r() * 6;
            const L = B2.map((b, i) => mixPt(b, T2[i], t + amp * Math.sin((i / m) * fr * PI * 2 + ph) + (r() - 0.5) * amp * 0.4));
            // 太さを ところどころ かえる（同じ 太さの 線だと ぬりえの ように 見えた）
            const W = L.map(() => w * (0.62 + r() * 0.7));
            const put = (k, col) => shape(c, snake(L, W.map((v) => Math.max(0.2, v + k)), 40).outline, col, null);
            put(1.3, TEG_NAVY);
            put(0, w > 2.6 ? '#2a7ed6' : '#3796d8');
            put(-w * 0.62, 'rgba(140,222,226,0.5)');
          }
        },
      });
      // からだの 青が ひれの つけねへ にじみ出る（オレンジの ひれが まっすぐな さかいから はじまると、はりつけた 紙に 見えた）
      if (root) within(ctx, pts, () => {
        for (let i = 1; i <= 16; i++) stroke(ctx, base, `rgba(${root},0.1)`, i * 1.05);
        const [B, T] = [resample(base, n * 2), resample(tip, n * 2)];
        for (let i = 1; i < n * 2 - 1; i++) stroke(ctx, [B[i], mixPt(B[i], T[i], 0.24 + r() * 0.12)], i % 2 ? 'rgba(20,35,92,0.34)' : 'rgba(255,170,80,0.3)', 0.6);
      });
      return pts;
    };
    // 台: はらびれが のる ひくい サンゴの かけら。はなして 3つ ちらすと 宙に うく 紙きれに 見えたので、はらびれの 下に よせて 重ね、ひれを じかに のせる
    const rub = seeded(5330);
    for (const [x, y, w, h] of [[-56, 36.4, 11, 2.6], [-1, 36.6, 12, 2.6], [-30, 37.6, 22, 3]]) {
      const pts = [];
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * PI * 2;
        pts.push([x + Math.cos(a) * w * (0.86 + rub() * 0.24), y + Math.sin(a) * h * (0.72 + rub() * 0.5)]);
      }
      shape(ctx, pts, vgrad(ctx, y - h, y + h, ['#eeeae0', '#dcd6c8', '#bfb8a8']), 'rgba(130,122,106,0.6)', 0.4);
      for (let i = 0; i < w; i++) disc(ctx, x + (rub() - 0.5) * w * 1.5, y + (rub() - 0.5) * h, 0.35 + rub() * 0.3, 'rgba(120,110,94,0.35)');
    }
    // むこうの はらびれ（前へ ひろがる）
    tegFin([[-46, 11], [-41, 15], [-34, 16]], [[-58, 17], [-66.4, 22], [-69, 28.4], [-64, 33.4], [-54, 35], [-43, 34], [-34, 30]], 9, [[0.95, 0.01, 3, 1], [0.62, 0.06, 1.8, 2.4]], 5331, { tone: ['#b8501c', '#cc6222', '#c04c24'] });
    // うしろの せびれ・しりびれ・前の せびれ
    tegFin([[3, -13], [22, -10], [44, -6.4]], [[2.6, -27], [9, -35.6], [19, -39], [31, -37.4], [42, -32], [50.4, -23.6], [54, -14], [50, -7.6]], 10, [[0.96, 0.01, 3.2, 1], [0.72, 0.055, 2.2, 4], [0.48, 0.05, 2, 3.4]], 5333, { root: '34,112,200' });
    tegFin([[10, 14.4], [26, 11.6], [44, 8]], [[11, 25], [18, 30.4], [28, 31.4], [40, 28.6], [49.6, 22], [53, 14], [49, 8.6]], 9, [[0.95, 0.01, 3, 1], [0.64, 0.06, 2, 3]], 5334, { root: '46,152,186' });
    // 前の せびれ: 4本の とげが せなかから 出て、うしろへ そりながら まくを ささえる。1本目が 糸の ように ながく のびる。
    // うしろの ふちは せなかの 線の 上で おわる（ふかく へこませると やぶれた ひれや コウモリの つばさに、せなかから うかせると はなれた 布に 見えた）
    tegFin([[-27, -13], [-13, -14], [5, -13]], [[-25.4, -26], [-22.4, -40], [-17.6, -51], [-11, -57.6, 1], [-11, -51.6], [-8.4, -46.4], [-4, -42.6], [-1.6, -37.4], [1.4, -33], [4, -29], [5.4, -24.6], [6.6, -20.4], [7, -16.6], [6.6, -13]], 24, [[0.9, 0.012, 2.6, 1], [0.64, 0.045, 2.1, 2.4], [0.4, 0.045, 1.8, 2]], 5335, {
      root: '32,104,194', ray: 'rgba(90,20,10,0.1)',
      spines: [[[-24.6, -12], [-23, -31], [-18.4, -46], [-11, -57]], [[-17, -12], [-15, -25], [-10.4, -36], [-4.4, -42.6]], [[-9.4, -12], [-7.4, -20.6], [-3, -28], [2.4, -31.6]], [[-2, -12], [-0.6, -16.4], [2, -20], [6, -22.4]]],
    });
    // 手前の はらびれ: いちばん 大きな うちわ。のどの 下、ほおの すぐ うしろから 生えて、下へ スカートの ように ひろがり 海の そこに つく。
    // からだより 先に 描く（あとから かさねると つけねが ほおの 青い すじを 切って しまった）
    tegFin([[-36, 14], [-28, 15], [-18, 15]], [[-50, 26], [-49.4, 32.4], [-41.6, 36.4], [-28.6, 37.6], [-14.6, 36.6], [-3.6, 32.8], [-1.6, 26.4], [-8, 19]], 11, [[0.95, 0.01, 3.2, 1], [0.74, 0.045, 2.2, 3.4], [0.54, 0.05, 1.9, 2.4]], 5336, { root: '48,150,170', tone: ['#cf5f1c', '#e36c22', '#ea7426', '#e2582a'] });
    // おびれ: まるい うちわ。つけねは からだの うしろに かくれる
    tegFin([[52, -5], [51, 0.6], [52, 6.4]], [[62, -13], [71, -18.6], [80, -17.4], [86, -9.6], [88, 0.6], [86, 11], [79.6, 18.6], [70.4, 19.4], [62, 14]], 11, [[0.96, 0.01, 3, 1], [0.7, 0.05, 2, 3], [0.48, 0.05, 1.8, 2]], 5332, { tone: ['#e56f24', '#e56f24', '#ea7426', '#e2582a'], edge: '24,32,80', fade: [0.1, 0.36] }); // すじは つけねから すこし はなれて はじまる
    // むこうの 目（あたまの 上に すこし のぞく）
    shape(ctx, [[-51, -3], [-50.6, -7.8], [-49.4, -10.5], [-47.2, -11.7], [-44.8, -11.2], [-42.6, -9], [-42, -4]], lgrad(ctx, -50, -12, -44, -5, ['#58ae8c', '#3f968a']), edge, 0.6);
    oval(ctx, -48.3, -8.7, 1.5, 1.95, '#a63a1e', 'rgba(20,20,50,0.8)', 0.4);
    oval(ctx, -48.5, -8.7, 1.08, 1.5, '#0c0a12');
    // からだ: 青い 地 → みどりの まだら → こい 青の ふちどり → オレンジの 帯
    shape(ctx, TEG_BODY, vgrad(ctx, -17, 20, ['#1f62bc', '#2a7cd2', '#2f8fd4', '#38a6bc']), null);
    within(ctx, TEG_BODY, () => {
      for (const g of TEG_GREEN) {
        const [cx, cy] = [g.reduce((a, p) => a + p[0], 0) / g.length, g.reduce((a, p) => a + p[1], 0) / g.length];
        for (let i = 0; i < 6; i++) shape(ctx, g.map(([x, y]) => [cx + (x - cx) * (1.35 - i * 0.09), cy + (y - cy) * (1.35 - i * 0.09)]), 'rgba(70,196,138,0.24)', null);
      }
      const bands = TEG_BANDS.map(([c, w]) => [c, w]);
      for (const [c, w] of bands) shape(ctx, snake(c, w.map((v) => v + 1.9), 44).outline, TEG_NAVY, null);
      for (const [c, w] of bands) shape(ctx, snake(c, w, 44).outline, TEG_ORANGE, null);
      // 帯の 上がわに あかるい 光（ぬった 線で なく、はだの もように 見せる）
      for (const [c, w] of bands) shape(ctx, snake(c.map(([x, y]) => [x - 0.2, y - 0.5]), w.map((v) => v * 0.42), 36).outline, 'rgba(255,190,96,0.42)', null);
      // 顔: きみどり〜青みどり。からだへは ぼかして つなぎ、オレンジと 青の すじを えらぶたの 上まで とどかせる（色が 急に かわると カエルの あたまを つけた ように 見えた）
      const face = [[-60, 14], [-60, -4], [-46, -18], [-22, -20], [-14, -4], [-16, 10], [-20, 24], [-48, 22]];
      shape(ctx, face, lgrad(ctx, -54, 8, -19, -1, ['#9cbc5a', '#6cb06e', '#46a288', 'rgba(52,152,150,0.72)', 'rgba(46,140,190,0.2)', 'rgba(42,130,206,0)']), null);
      const rf = seeded(5338);
      const vein = (l, w0, col) => {
        const W = l.map((_, i) => (i === 0 || i === l.length - 1 ? 0.6 : w0 * (0.8 + rf() * 0.45)));
        shape(ctx, snake(l, W.map((w) => w + 0.9), 34).outline, TEG_NAVY, null);
        shape(ctx, snake(l, W, 34).outline, col, null);
      };
      vein([[-42, 9.6], [-37.6, 7.4], [-33, 8], [-29.4, 5.4], [-25, 4.4]], 2.5, '#e8842e');
      vein([[-51.4, 3], [-48, 3.8], [-44.4, 2.2], [-41, 2.8], [-37, 0], [-31.4, 1.6], [-26, 0.4]], 1.6, '#2f86dc');
      vein([[-50.4, 9.4], [-46.6, 8], [-43.4, 6], [-39.6, 5], [-35, 4.4], [-30.6, 2.6]], 1.4, '#2f86dc');
      vein([[-50.6, 12.6], [-46.6, 13.4], [-42.6, 11.8], [-37, 12.4], [-31.4, 11], [-27, 7.6]], 1.6, '#2f86dc');
      vein([[-31, -8.6], [-28.4, -5.8], [-28.6, -2.4], [-31.4, -0.8]], 1.3, '#2f86dc'); // 目の うしろ（オレンジの とがった すじを 置くと 耳や つのに 見えた）
      // ほおの 小さな 青い 点
      for (let i = 0; i < 16; i++) disc(ctx, -52 + rf() * 20, -5 + rf() * 20, 0.4 + rf() * 0.4, 'rgba(24,60,150,0.6)');
      // おびれの つけね: もようは ここまでに おわり、おびれの オレンジへ ながい ぼかしで かわる
      ctx.fillStyle = hgrad(ctx, 40, 59, ['rgba(229,111,36,0)', 'rgba(229,111,36,0.12)', 'rgba(229,111,36,0.5)', 'rgba(229,111,36,0.92)', '#e56f24']);
      ctx.fillRect(40, -12, 24, 26);
    });
    // まるみ: ふちの かげは おびれの ふちまで つづける（からだの はしで とめると、つけねに たての 線が 出た）
    softEdge(ctx, [...TEG_BODY.slice(0, 12), [54, -6.2], [62, -12], [71, -17.6], [79, -16.4], [85, -9], [87, 0.6], [85, 10.4], [79, 17.6], [70.4, 18.4], [62, 13], [54, 7.6], ...TEG_BODY.slice(18)], 7, 0.15, 14, '10,10,50');
    // せなかの ふちは ひれへ つづくので こく しない。おなかの がわだけ まるく かげを つける
    within(ctx, TEG_BODY, () => { for (let i = 1; i <= 12; i++) stroke(ctx, [[-50, 16], [-23, 21.6], [5, 21.6], [35, 14.4], [60, 9]], 'rgba(8,20,60,0.022)', i * 1.1); });
    within(ctx, TEG_BODY, () => {
      sheen(ctx, 0, -10, 30, 0.18, 0.28);
      sheen(ctx, -44, 2, 10, 0.5, 0.2);
    });
    // りんかく: ぐるりと 1本。ひれの つけねでは ほそく うすく する（切って しまうと かきかけの 絵に、同じ 太さで 引くと はりつけた ひれに 見えた）
    openEdge(ctx, TEG_BODY, [[-6, -16.6, 24], [28, -10.6, 24], [-27, 18.8, 13], [27, 14, 17], [61.4, 0.6, 7, 1]], edge, 0.8);
    // 口: 小さく つきでる。先だけ
    stroke(ctx, [[-55.9, 8.4], [-53.4, 9.6], [-51, 9.2]], '#17204a', 0.9);
    stroke(ctx, [[-54.4, 11.2], [-52.6, 11.7], [-50.8, 11.2]], 'rgba(236,240,170,0.55)', 0.9);
    // むなびれ: ほとんど すきとおる ひれ。えらぶたの すぐ うしろの せまい つけねから うしろと すこし 下へ ひらき、うしろの はしが いちばん はばひろい。
    // まるい 形を あかるい 青で ぐるりと ふちどると、虫めがねや ラケットを のせた ように 見えた。それで うしろの ふちは すこし たいらに して、
    // 上の かどを 高く、ふちの 線は うしろに とぎれとぎれに だけ。すじは まくの ふちから すこし 出す。まくは つけねの オレンジから すきとおって いく
    const pecBase = [[-23.6, 1.4], [-22.6, 4.6], [-23, 7.8]];
    const pecRear = [[-3.4, -6.2], [0.4, -4], [2.4, 0], [3.2, 4.6], [3, 9.2], [1.2, 13.2], [-2.4, 16], [-7, 16.8]];
    const pec = [...pecBase.slice().reverse(), [-18.6, -1.8], [-11.4, -5], ...pecRear, [-13, 15], [-18.8, 11.4]];
    within(ctx, TEG_BODY, () => { for (let i = 1; i <= 8; i++) stroke(ctx, [...pecRear, [-13, 15]].map(([x, y]) => [x + 0.8, y + 1]), 'rgba(10,20,60,0.045)', i * 0.7); }); // からだに おちる うすい かげ
    shape(ctx, pec, rgrad(ctx, -23, 4.6, 27, ['rgba(250,160,74,0.8)', 'rgba(255,178,100,0.46)', 'rgba(255,196,130,0.3)', 'rgba(255,210,156,0.2)', 'rgba(255,222,180,0.14)']), null);
    const [pecB, pecT] = [resample(pecBase, 13), resample(pecRear, 13)];
    pecB.forEach((b, i) => {
      const m = mixPt(b, pecT[i], 0.5);
      const l = [b, [m[0], m[1] + (i - 6) * 0.26], mixPt(b, pecT[i], 1.03 + (i % 3) * 0.008)];
      stroke(ctx, l, 'rgba(110,52,26,0.42)', 0.45);
      stroke(ctx, l.map(([x, y]) => [x, y - 0.4]), 'rgba(255,214,156,0.72)', 0.4);
    });
    for (const [i, j] of [[1, 4], [5, 8], [9, 11]]) {
      const e = pecT.slice(i, j + 1);
      stroke(ctx, e, 'rgba(24,44,110,0.3)', 0.7);
      stroke(ctx, e, 'rgba(150,212,240,0.42)', 0.4);
    }
    // つけねの にく: えらぶたの うしろから つづく 小さな もりあがり
    shape(ctx, snake([[-25, 1], [-23.6, 4.8], [-24.2, 8.6]], [1.6, 3.4, 1.6], 14).outline, lgrad(ctx, -26, 4, -21, 5, ['rgba(224,122,40,0.2)', '#e58a3a', '#f0a75c']), null);
    for (let i = 1; i <= 4; i++) stroke(ctx, [[-26, 0], [-25.4, 4.6], [-26.2, 9]], 'rgba(20,35,92,0.14)', i * 0.5); // えらの あなの ふち
    // 手前の 目: あたまの 線より 上へ とびだす まるい 土台
    // （うきでた 玉に しない: 下の はんぶんは 線を 引かず、ほおへ つなげる）
    const dome = ell(-37.6, -9.6, 5.4, 4.7, 22);
    shape(ctx, dome, rgrad(ctx, -38.2, -10, 6, ['#5cb494', '#48a68e', '#3c9a92', 'rgba(60,154,146,0)']), null);
    stroke(ctx, [[-42.7, -10.2], [-41.2, -13.2], [-37.6, -14.5], [-33.8, -13.4], [-32.2, -11]], edge, 0.7);
    stroke(ctx, [[-42.2, -6.8], [-38.2, -4.9], [-33.8, -6]], 'rgba(20,35,92,0.5)', 0.8);
    disc(ctx, -38, -9.9, 3.2, '#a83a1c', 'rgba(16,16,44,0.9)', 0.55);
    disc(ctx, -38, -9.7, 2.65, '#d86a2c');
    disc(ctx, -38.1, -9.9, 2.2, '#0c0a12');
    disc(ctx, -38.8, -10.7, 0.5, 'rgba(255,255,255,0.88)');
  },
};

// ---------- キンチャクガニ ----------
// こうらの はば 1.5センチの 小さな カニ。両方の ほそい はさみに、小さな イソギンチャクを 1つずつ はさむ。
// 前（すこし 上）から 見て、2本の うでを 左右へ ひろげて あげた すがた。イソギンチャクは まるい 玉に すると ボンボンや グローブに 見えるので、
// 「みじかい くき ＋ 円ばん ＋ 長さの ちがう しょくしゅ」に 分け、くきを はさみの ゆびで つまむ ところを 見せる。
// 左右を まったく 同じに すると 人形に 見えるので、うでの 高さ・イソギンチャクの むき・あしの まがりを 左右で かえる。
// あるく あしは こうらの ふちの ちかい 所から そろって 出す（はなすと クモに 見える）

// あし・うで 1本を ひとつづきの りんかくで 描く。J ＝ 節の 点、W ＝ それぞれの 点の 太さ、mid ＝ 節の まんなかの ふくらみ。
// 節ごとに 切って 重ねると、白い わの ならぶ くつした・つつに 見えたので、かんせつは すこし くびれさせて 短い しわを 1本 入れるだけに する。
// bands ＝ [どこ 0〜1, はば（長さ）, こさ, かたがわだけ か]。はばも あいだも そろえない
function crabLimb(ctx, J, W, C, bands, { from = 0, hairs = 0, seed = 1, mid = 1.16 } = {}) {
  const N = 46;
  // 節の まんなかにも 点を 入れて、かんせつが かどに ならない ように なめらかに
  const spine = [J[0]];
  for (let i = 1; i < J.length; i++) spine.push(mixPt(J[i - 1], J[i], 0.33), mixPt(J[i - 1], J[i], 0.72), J[i]);
  const c = resample(spine, N);
  const lens = [0];
  for (let i = 1; i < J.length; i++) lens.push(lens[i - 1] + Math.hypot(J[i][0] - J[i - 1][0], J[i][1] - J[i - 1][1]));
  const total = lens[lens.length - 1];
  const wAt = (t) => {
    const d = t * total;
    let i = 1;
    while (i < lens.length - 1 && lens[i] < d) i++;
    const u = Math.max(0, Math.min(1, (d - lens[i - 1]) / (lens[i] - lens[i - 1])));
    const last = i === lens.length - 1 && W[i] < 1; // さきの 節は ふくらませず、すっと とがらせる
    return (W[i - 1] + (W[i] - W[i - 1]) * u) * (1 + (last ? 0.05 : mid - 1) * Math.sin(PI * u));
  };
  const at = (t, k) => {
    const x = Math.max(0, Math.min(1, t)) * (N - 1);
    const i = Math.min(N - 2, Math.floor(x));
    const p = mixPt(c[i], c[i + 1], x - i);
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(N - 1, i + 2)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = wAt(t) / 2;
    return [p[0] - ((b[1] - a[1]) / l) * w * k, p[1] + ((b[0] - a[0]) / l) * w * k];
  };
  const ts = Array.from({ length: 27 }, (_, i) => i / 26);
  const up = ts.map((t) => at(t, 1));
  const down = ts.map((t) => at(t, -1));
  const pts = [...up, ...down.slice().reverse()];
  const r = seeded(seed);
  // まばらな みじかい 毛
  for (let h = 0; h < hairs; h++) {
    const t = 0.2 + r() * 0.72;
    const sd = r() < 0.5 ? 1 : -1;
    stroke(ctx, [at(t, sd * 0.9), at(t + 0.02, sd * (1.6 + r() * 0.5))], 'rgba(120,84,70,0.5)', 0.28, false);
  }
  shape(ctx, pts, C.base, null);
  within(ctx, pts, () => {
    for (const [t, len, al = 0.9, half = 0] of bands) {
      const h = len / total / 2;
      const bow = 0.5 / total + h * 0.25; // まるい あしに まきつく ように まがる
      const [k0, k1] = half ? [1.3 * half, -0.25 * half] : [1.3, -1.3];
      shape(ctx, [at(t - h, k0), at(t - h + bow, (k0 + k1) / 2), at(t - h, k1), at(t + h, k1), at(t + h + bow, (k0 + k1) / 2), at(t + h, k0)], `rgba(${C.band},${al})`, null);
    }
    const lit = at(0.4, 1)[1] < at(0.4, -1)[1] ? 1 : -1; // 上に なる がわ
    const run = (k) => ts.filter((_, i) => i % 2).map((t) => at(t, k));
    const [shade, glow] = [run(-lit * 0.95), run(lit * 0.42)];
    for (let i = 1; i <= 3; i++) {
      stroke(ctx, shade, 'rgba(70,30,50,0.13)', W[0] * 0.17 * i);
      stroke(ctx, glow, 'rgba(255,255,255,0.17)', W[0] * 0.1 * i);
    }
    // かんせつの しわ
    for (let i = 1; i < J.length - 1; i++) {
      const t = lens[i] / total;
      if (t > from) stroke(ctx, [at(t, 0.95), at(t + 0.35 / total, 0), at(t, -0.95)], 'rgba(84,44,52,0.6)', 0.4);
    }
  });
  stroke(ctx, up, C.edge, 0.45);
  stroke(ctx, down, C.edge, 0.45);
  return at;
}

// はさみに もたれた イソギンチャク。(x, y) ＝ はさみが つまむ くきの 中ほど、dir ＝ 口の むく むき、turn ＝ 円ばんが こちらを むく わりあい。
// よこから 見て ながい ちゃいろの くきを 見せると、毛の ほつれた えふでに 見えた。まっすぐな しょくしゅを 1れつに ならべると ヒナギクの 花に、
// 玉に すると ボンボンに 見えた。それで くきは 短く して はさみに かくし、ななめ前から 見た 円ばんに 3つの わで しょくしゅを はやす:
// 外の わは ながく 外へ たれ、内の わは 短く こちらへ 立つ（まんなかに 小さな 口）。先は ももいろで、うすく すきとおる
function heldAnemone(ctx, x, y, dir, turn, seed) {
  const r = seeded(seed);
  const u = [Math.cos(dir), Math.sin(dir)];
  const n = [-u[1], u[0]];
  const P = (a, b) => [x + u[0] * a + n[0] * b, y + u[1] * a + n[1] * b]; // a ＝ 口の ほうへ、b ＝ よこ
  const edge = 'rgba(150,92,80,0.85)';
  const [D, R] = [6.6, 7]; // はさみから 円ばんの まんなかまで、円ばんの 半径
  // くき: クリーム色で みじかい。ゆびの あいだで くびれ、足は 小さく まるい
  const col = [P(-5.4, 0), P(-4.8, -2.7), P(-2.4, -2.9), P(0, -1.9), P(3, -3.4), P(D, -R * 0.94), P(D + 1.4, 0), P(D, R * 0.94), P(3, 3.4), P(0, 1.9), P(-2.4, 2.9), P(-4.8, 2.7)];
  shape(ctx, col, lgrad(ctx, ...P(0, -6), ...P(0, 6), ['#e6cdb8', '#f7e9da', '#ecd6c2', '#cfae98']), edge, 0.45);
  within(ctx, col, () => { for (let i = -3; i <= 3; i++) stroke(ctx, [P(-5, i * 0.8), P(1, i * 0.7), P(D, i * 1.9)], 'rgba(150,98,78,0.2)', 0.4); });
  const at = (a, k) => P(D + Math.sin(a) * k * R * turn, Math.cos(a) * k * R); // 円ばんの 上の 点。a ＝ −90° が 手前（くきの がわ）
  // しょくしゅ 1本: 円ばんから 外へ のび、先ほど そって たれる。up ＝ 円ばんの むき（口の ほう）へ 立つ つよさ
  const tentacle = (a, k, len, up) => {
    const p = at(a, k);
    const o = at(a, k + 1);
    const l = Math.hypot(o[0] - p[0], o[1] - p[1]);
    const out = [(o[0] - p[0]) / R, (o[1] - p[1]) / R]; // むこうと 手前の ものは みじかく 見える
    const [sway, wob] = [(r() - 0.5) * 0.9, (r() - 0.5) * 0.26];
    const side = [-(o[1] - p[1]) / l, (o[0] - p[0]) / l];
    const q = (t) => {
      const c = sway * t * t + wob * Math.sin(t * PI * 1.8); // ゆるい S字に まがる（まっすぐだと 花びらに 見えた）
      return [p[0] + (out[0] * t + u[0] * up * t + side[0] * c) * len, p[1] + (out[1] * t + u[1] * up * t + side[1] * c) * len + 2.2 * t * t * t];
    };
    const w = 2.1 + r() * 0.4;
    const body = snake([q(0), q(0.25), q(0.5), q(0.75), q(1)], [w, w * 0.9, w * 0.78, w * 0.7, w * 0.5], 13); // 先は とがらせず まるい
    const [s0, s1] = [q(0), q(1)];
    shape(ctx, body.outline, lgrad(ctx, s0[0], s0[1], s1[0], s1[1], ['rgba(186,134,112,0.94)', 'rgba(222,184,162,0.92)', 'rgba(243,221,204,0.9)', 'rgba(249,232,220,0.9)', 'rgba(232,160,156,0.96)']), edge, 0.27);
    stroke(ctx, body.c.slice(2, 9).map(([px, py]) => [px - 0.3, py - 0.3]), 'rgba(255,255,255,0.55)', 0.36);
  };
  const ring = (count, k, lo, hi, up) => {
    // むこうがわを さきに、手前を あとに 描く
    const list = Array.from({ length: count }, (_, i) => -PI / 2 + ((i + 0.5 + (r() - 0.5) * 0.5) / count) * PI * 2).sort((a, b) => Math.sin(b) - Math.sin(a));
    for (const a of list) tentacle(a, k, lo + r() * (hi - lo), up);
  };
  ring(16, 0.96, 9.4, 12.8, 0.1);
  ring(14, 0.86, 7.8, 11, 0.3);
  // 円ばん: まんなかへ すこし くぼむ
  const face = Array.from({ length: 24 }, (_, i) => at((i / 24) * PI * 2, 0.95));
  const c = at(0, 0);
  shape(ctx, face, rgrad(ctx, c[0], c[1], R, ['#b98268', '#cc9c84', '#dcb8a0', '#c89a82']), 'rgba(150,92,80,0.4)', 0.35);
  ring(13, 0.7, 6, 8.6, 0.4);
  ring(9, 0.46, 3.6, 5.2, 0.5);
  // 口: 小さな さけめ
  shape(ctx, Array.from({ length: 12 }, (_, i) => at((i / 12) * PI * 2, i % 2 ? 0.2 : 0.17)), '#c98f80', 'rgba(140,74,66,0.7)', 0.35);
  stroke(ctx, [at(PI, 0.12), at(0, 0.12)], 'rgba(110,48,44,0.8)', 0.5);
}

// こうらの いた: 点を 共有する あみ目で きめる（1まいずつ 描いて ならべると、すきまが 同じ はばの ステンドグラスや カメの こうらに 見えた）。
// 左右は すこし ちがえる。前の ふちが 手前（下）
const BOX_V = {
  a: [-7.8, -11.6], b: [6.6, -12], c: [-6.4, -6.6], d: [6.6, -6.2], e: [-6.4, -0.4], f: [4.4, -1], g: [-2.2, 1.2],
  h: [-9.4, 4], i: [8.6, 3.6], j: [-16.8, -2.4], k: [15.6, -3.2], l: [-19, -4.4], m: [19.4, -5.4], n: [-21.8, 1.6], o: [22, 1.3], p: [-7.4, 9.8], q: [6.6, 9.8],
  A: [-9, -16], B: [6.6, -16], L: [-23.4, -8.4], M: [24, -8], N: [-26, 5], O: [26.4, 4.4], P: [-6.8, 13], Q: [6, 13], R: [-34, -2], S: [34, -2],
};
// こうらの 点を 手前と おくへ ひろげる（よこ長の まるい 山だと、ラグビーボールや カメの こうらに 見えた）。後ろの ふちは まっすぐに ちかい
const boxMap = ([x, y, ...c]) => [x * 1.12, y < 0 ? y * 1.5 : y * 1.04, ...c];
const BOX_FACES = [
  ['A', 'B', 'b', 'd', 'c', 'a', '246,232,210'], ['c', 'd', 'f', 'g', 'e', '224,138,112'], ['e', 'g', 'f', 'i', 'q', 'Q', 'P', 'p', 'h', '252,242,226'],
  ['a', 'A', 'L', 'l', 'j', 'c', '208,112,52'], ['b', 'B', 'M', 'm', 'k', 'd', '238,206,168'],
  ['c', 'j', 'h', 'e', '226,158,130'], ['d', 'k', 'i', 'f', '214,124,66'],
  ['l', 'L', 'R', 'N', 'n', 'j', '240,214,180'], ['m', 'M', 'S', 'O', 'o', 'k', '222,136,110'],
  ['j', 'n', 'N', 'P', 'p', 'h', '226,150,120'], ['k', 'o', 'O', 'Q', 'q', 'i', '246,230,206'],
];
// [はし, はし, 太さ]
const BOX_LINES = [
  ['A', 'c', 1.5], ['B', 'd', 1.7], ['c', 'd', 1.9], ['c', 'e', 1.3], ['d', 'f', 1.6], ['e', 'g', 1.8], ['g', 'f', 1.4], ['e', 'h', 1.7], ['f', 'i', 1.3], ['h', 'P', 1.6], ['i', 'Q', 1.8],
  ['c', 'j', 1.7], ['d', 'k', 1.4], ['j', 'h', 1.4], ['k', 'i', 1.7], ['L', 'j', 1.8], ['M', 'k', 1.6], ['j', 'N', 1.6], ['k', 'O', 1.9],
];

const boxerCrab = {
  group: 'crab', level: 3, similar: ['fiddlercrab', 'swimmingcrab'],
  box: [-78, -49, 78, 49],
  draw(ctx) {
    const line = '#40191a';
    const C = { base: '#f5e9de', edge: 'rgba(84,44,52,0.9)', band: '86,38,74' };
    const mir = (pt, sd) => [pt[0] * sd, pt[1]];
    // あるく あし: [つけね, もも・ひざ・すね・つめの (長さ, 角度), 太さ]。もも ＞ すね ＞ つめ ＞ ひざ の 長さ。
    // left ＝ 左だけ まがりを かえる あし。つけねは みんな こうらの 下に かくす。いちばん 上の あしも よこの かどの 歯より 下から 出して、歯を かくさない
    const LEGS = [
      { base: [15, 3.4], segs: [[27, 1], [6.6, 16], [14.4, 33], [11.4, 54]], left: [[27, -4], [6.6, 18], [14.6, 42], [11.4, 70]], W: [5.6, 5, 4.2, 3.2] },
      { base: [14.4, 5.4], segs: [[26, 17], [6.6, 35], [14.4, 50], [11.4, 68]], W: [6, 5.4, 4.5, 3.4] },
      { base: [12.6, 6.6], segs: [[24, 34], [6.2, 52], [13, 65], [10.4, 82]], left: [[23.4, 38], [6.2, 48], [13, 56], [10.4, 68]], W: [6, 5.3, 4.4, 3.3] },
      { base: [9.6, 7.4], segs: [[20.4, 51], [5.8, 70], [11, 82], [8.8, 97]], left: [[20, 56], [5.8, 80], [11, 97], [8.8, 116]], W: [5.6, 4.8, 4, 3] },
    ];
    // しま: 1本ごとに 場所・はば・こさを かえる。かたがわで きえる ものも ある
    const BANDS = [
      [[0.33, 1.7], [0.5, 3.4], [0.6, 1.2, 0.5], [0.7, 2.6], [0.8, 1.5, 0.85, 1], [0.89, 2.2]],
      [[0.35, 2.8], [0.45, 1.2, 0.55, -1], [0.55, 2.2], [0.67, 3.6], [0.79, 1.6], [0.88, 2.4, 0.75]],
      [[0.33, 1.8], [0.41, 2.8], [0.56, 1.4, 0.8, 1], [0.65, 2.9], [0.77, 1.9], [0.87, 1.4, 0.7]],
      [[0.38, 2.4], [0.5, 1.3, 0.7], [0.59, 2.8], [0.73, 1.6, 0.85, -1], [0.83, 2.2]],
    ];
    const at = (o, len, a) => [o[0] + Math.cos((a * PI) / 180) * len, o[1] + Math.sin((a * PI) / 180) * len];
    for (const [k, L] of LEGS.entries()) {
      for (const sd of [-1, 1]) {
        const r = seeded(5340 + k * 2 + (sd > 0 ? 1 : 0));
        const J = [L.base];
        for (const [len, a] of (sd < 0 && L.left) || L.segs) J.push(at(J[J.length - 1], len, a + (r() - 0.5) * 7));
        const bands = BANDS[(k + (sd > 0 ? 0 : 2)) % 4].map(([t, w, al, half]) => [t + (r() - 0.5) * 0.03, w * (0.85 + r() * 0.35), al ?? 0.92, half ? half * sd : 0]);
        crabLimb(ctx, J.map((pt) => mir(pt, sd)), [...L.W, 0.3], C, bands, { hairs: 2, seed: 5350 + k * 2 + sd });
      }
    }
    // うで: あるく あしより ほそい。こうらの 前の ふちの 下から 出て、ひじで 上へ。右を たかく あげ、左は すこし 外へ ひらく
    const arm = (sd) => {
      return (sd > 0 ? [[4, 10.4], [30.6, 10.6], [38, 2.6], [41, -12.4]] : [[4, 10.4], [31, 12.6], [39.6, 6.6], [45, -5.6]]).map((q) => mir(q, sd));
    };
    // からだの 下がわ（うすぐらい）。あしと うでの つけねは この かげの 中へ 入る
    const belly = sym([[0, 5], [16, 4], [20, 6.4], [17, 11.6], [10, 14.4], [0, 15]]);
    const under = () => {
      for (let i = 0; i < 12; i++) shape(ctx, belly.map(([x, y]) => [x * (1.1 - i * 0.02), 9 + (y - 9) * (1.12 - i * 0.03)]), 'rgba(64,28,26,0.07)', null);
    };
    shape(ctx, belly, '#c59f88', null);
    under();
    for (const sd of [-1, 1]) {
      const J = arm(sd);
      const dir = Math.atan2(-0.9, sd > 0 ? 0.42 : -0.72);
      const u = [Math.cos(dir), Math.sin(dir)];
      const w = J[3];
      const grip = [w[0] + u[0] * 14.4, w[1] + u[1] * 14.4];
      const n = [-u[1], u[0]];
      // 2本の ゆびは くきの 両わきから まわりこみ、くびれた 所を はさむ（かた方を くきの うしろに かくすと、はさみが あるように 見えなかった）
      const finger = (k) => {
        const G = (a, b) => [w[0] + u[0] * a + n[0] * b, w[1] + u[1] * a + n[1] * b];
        const f = snake([G(-3, k * 1.6), G(3, k * 4.6), G(9.4, k * 5), G(13.6, k * 3), G(15.8, k * 1.7)], [4.6, 4.4, 3.5, 2.1, 0.5], 18);
        shape(ctx, f.outline, '#fbf3ea', C.edge, 0.6);
        within(ctx, f.outline, () => {
          for (let i = 1; i <= 5; i++) stroke(ctx, (k * sd > 0 ? f.down : f.up).slice(1), 'rgba(110,60,72,0.07)', i * 0.6);
          for (const [i, wd] of [[7, 1.7], [12, 1.1]]) stroke(ctx, [f.up[i], f.down[i]], `rgba(${C.band},0.88)`, wd, false);
        });
        // ゆびの 内がわの こまかい は
        const inn = Math.hypot(f.up[10][0] - grip[0], f.up[10][1] - grip[1]) < Math.hypot(f.down[10][0] - grip[0], f.down[10][1] - grip[1]) ? f.up : f.down;
        for (let i = 7; i < 16; i += 1) disc(ctx, inn[i][0], inn[i][1], 0.32, 'rgba(84,44,52,0.85)');
      };
      heldAnemone(ctx, grip[0], grip[1], dir, sd > 0 ? 0.72 : 0.56, sd > 0 ? 5362 : 5367);
      finger(-1);
      finger(1);
      const limb = crabLimb(ctx, [J[0], J[1], J[2], [w[0] + u[0] * 0.8, w[1] + u[1] * 0.8]], [5.4, 5.4, 6.2, 9.4], C, [[0.42, 2.2], [0.58, 1.2, 0.75, -sd], [0.68, 2.2], [0.84, 1.6, 0.85]], { seed: 5370 + sd, hairs: 3 });
      const [e0, e1] = [limb(1, 1), limb(1, -1)]; // てのひらの 先: ゆびの つけねに かぶさる まるい ふち
      const cap = [e0, mixPt(mixPt(e0, e1, 0.25), grip, 0.09), mixPt(mixPt(e0, e1, 0.75), grip, 0.09), e1];
      shape(ctx, cap, '#f5e9de', null);
      stroke(ctx, cap, C.edge, 0.45);
    }
    // つけねの かげ（こうらの ふちの 下）。あし・うでの つけねは この かげの 中から 出る
    within(ctx, sym([[0, 2], [21, 2], [22, 5], [18.4, 9.6], [13, 14], [0, 15.4]]), () => {
      for (let i = 0; i < 18; i++) shape(ctx, ell(0, 6, 23.4 - i * 0.7, 9 - i * 0.3), 'rgba(58,24,24,0.052)', null);
    });
    // 口を おおう あご足: こうらの 下から すこしだけ のぞく ほそい 2本。ふしで まがり、先の みじかい ひげ（しゅ）が 内へ たたまれる。
    // まるい いた 2まいを あかるく 描くと、前歯に 見えた
    for (const sd of [-1, 1]) {
      const M = (list) => list.map((q) => mir(q, sd));
      const jaw = snake(M([[7.4, 8.4], [5.6, 11.2], [3.4, 13]]), [3.4, 3.2, 2.2], 14).outline;
      shape(ctx, jaw, vgrad(ctx, 9, 14, ['#5e3a34', '#8a5e52', '#9d7062']), 'rgba(64,30,30,0.75)', 0.4);
      shape(ctx, snake(M([[4, 13.2], [2.2, 12.8], [1.3, 11.2]]), [1.5, 1.3, 0.5], 10).outline, '#8f6456', 'rgba(64,30,30,0.7)', 0.35);
      stroke(ctx, M([[5, 9.8], [6.8, 11.9]]), 'rgba(64,30,30,0.55)', 0.4); // ふし
    }
    for (let i = 1; i <= 8; i++) shape(ctx, ell(0, 9.6, 10 + i * 0.3, 0.4 + i * 0.32), 'rgba(50,20,20,0.07)', null); // こうらの ふちの かげ
    // こうら: よこ長で ひらたい 六角形（はばは 長さの 1.3ばい。ななめ上から 見るので たてが つまる）。前の ふちは ほぼ まっすぐ。
    // よこの かどに とがった 歯が 1つ、目の ところは くぼむ
    const half = [[0, -12], [9, -11.9], [14.4, -10.9], [19.4, -8], [23.4, -4.6], [24.6, -3.8, 1], [27.6, -3.4, 1], [25.4, -0.6, 1], [24.8, 1.4], [22.6, 4.4], [18.8, 7.2, 1], [16.4, 6.2], [13.4, 6.4], [11.2, 8.6, 1], [7, 9.8], [3, 10.2], [0, 9.4]];
    const cara = sym(half.map(boxMap));
    shape(ctx, cara, '#f1dabb', null);
    within(ctx, cara, () => {
      const r = seeded(5350);
      for (const f of BOX_FACES) {
        const p = f.slice(0, -1).map((n) => [...boxMap(BOX_V[n]), 1]);
        const [x0, y0, x1, y1] = bbox(p);
        within(ctx, p, () => {
          // 色は いたの まんなかから にじませ、ふちに クリーム色を のこす（いた いっぱいに ぬると ステンドグラスに 見えた）
          const [mx, my] = [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length];
          const rad = Math.max(x1 - x0, y1 - y0) / 2;
          for (let i = 0; i < 2; i++) cloud(ctx, mx + (r() - 0.5) * rad * 0.7, my + (r() - 0.5) * rad * 0.5, rad * (0.6 + r() * 0.25), f[f.length - 1], 0.78, r, 0.8);
          // いた 1まいずつ すこし もりあがる: 左上が あかるく 右下が くらい
          ctx.fillStyle = lgrad(ctx, x0, y0, x1, y1, ['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)', 'rgba(110,40,20,0.2)']);
          ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
          for (let i = 0; i < 10; i++) disc(ctx, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 0.25 + r() * 0.3, r() < 0.5 ? 'rgba(150,70,50,0.3)' : 'rgba(255,255,255,0.55)');
        });
      }
      // さかいの 線: であう所が 太く まんなかが 細い、ゆるい まがり（はだの もようらしく）
      for (const [a, b, w] of BOX_LINES) {
        const [p, q] = [boxMap(BOX_V[a]), boxMap(BOX_V[b])];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const bow = (r() - 0.5) * 2.6;
        const m = [(p[0] + q[0]) / 2 - ((q[1] - p[1]) / l) * bow, (p[1] + q[1]) / 2 + ((q[0] - p[0]) / l) * bow];
        shape(ctx, snake([p, m, q], [w * 1.4, w * (0.6 + r() * 0.3), w * 1.3], 12).outline, line, null);
      }
    });
    softEdge(ctx, cara, 5, 0.3, 14, '50,14,10');
    within(ctx, cara, () => sheen(ctx, -4, -8, 17, 0.36, 0.3));
    // ふちは 中の 線より 細く、うすく（ふとい わくで かこむと カメの こうらに 見えた）
    shape(ctx, cara, null, 'rgba(84,40,32,0.9)', 0.6);
    // 2本目の 口ひげ（みじかい）と 目。目は 前の ふちの くぼみから 出る みじかい えの 先
    for (const sd of [-1, 1]) {
      stroke(ctx, [[10.2, 8.4], [11.2, 10.6], [12.4, 13], [12.8, 15.4]].map((q) => mir(q, sd)), 'rgba(84,44,40,0.85)', 0.4);
      // え: こうらの 前の ふちから こちらへ 立ちあがる（こうらの 上に かさねる。ふちの 下に つけると 目が ずりおちて 見えた）
      const st = snake([[14.6, 9], [16.8, 8.2], [19.4, 6.4]].map((q) => mir(q, sd)), [3.8, 3.2, 3.6], 10).outline;
      shape(ctx, st, lgrad(ctx, 14 * sd, 3, 20 * sd, 8, ['#fbeee0', '#e2bfa4']), C.edge, 0.5);
      oval(ctx, 20.2 * sd, 5.4, 2.4, 2.6, '#1e0e10', 'rgba(20,8,10,0.9)', 0.3);
      oval(ctx, 20.2 * sd - 0.7, 4.4, 0.5, 0.42, 'rgba(255,255,255,0.75)');
    }
  },
};

export const SPECIES = { dangoLumpsucker, bowmouthGuitarfish, electricRay, mandarinfish, boxerCrab };
export const MARK_POINTS = {
  boxerCrab: [[52, -34], [0, -5], [47, 20]],
  mandarinfish: [[40, -3, 1], [30, -28], [-49, 0], [-26, 30]],
  electricRay: [[-22, 10], [64, 24], [30.5, 9.5], [-60.5, -28]],
  bowmouthGuitarfish: [[-52, 24], [-20.4, -5.4], [9.1, -26.9], [6.7, 1.4]],
  dangoLumpsucker: [[30, -8], [-10, 39.4], [-43.6, 5], [6, -24]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
dangoLumpsucker.alt = dangoAlt;
bowmouthGuitarfish.alt = bowmouthAlt;
