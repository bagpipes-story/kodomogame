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
// 目: まっ黒で 大きな 目は ぬいぐるみの ボタンに 見えたので、ひとみの まわりに くらい 虹彩と ほそい 金色の わを 見せる
// （虹彩を ひろく あかるく すると、フクロウや まんがの 目に 見えた）。上は まぶたの ように はだが すこし かぶさる。look ＝ ひとみの よこの むき
function lumpEye(ctx, x, y, rx, ry, C, look = 0) {
  for (let i = 1; i <= 14; i++) oval(ctx, x + 0.2, y + ry * 0.12, rx * (0.98 + i * 0.03), ry * (0.98 + i * 0.03), `rgba(${C.skin},0.03)`);
  oval(ctx, x, y, rx, ry, vgrad(ctx, y - ry, y + ry, [C.dark, C.dark, C.iris, C.pale]), `rgba(${C.skin},0.8)`, 0.4);
  const ball = ell(x, y, rx, ry, 24);
  within(ctx, ball, () => {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2;
      stroke(ctx, [[x + Math.cos(a) * rx * 0.7, y + Math.sin(a) * ry * 0.7], [x + Math.cos(a + 0.05) * rx * 0.96, y + Math.sin(a + 0.05) * ry * 0.96]], i % 3 ? `rgba(${C.ray},0.2)` : 'rgba(40,14,6,0.4)', 0.4, false);
    }
    const px = x + rx * look;
    oval(ctx, px, y - ry * 0.02, rx * 0.73, ry * 0.73, `rgba(${C.ray},0.6)`);
    oval(ctx, px, y - ry * 0.02, rx * 0.68, ry * 0.68, '#110909');
    oval(ctx, px + rx * 0.08, y + ry * 0.32, rx * 0.34, ry * 0.16, 'rgba(150,104,84,0.2)');
    for (let i = 1; i <= 6; i++) stroke(ctx, [[x - rx * 1.02, y - ry * 0.2], [x - rx * 0.62, y - ry * 0.82], [x, y - ry * 1.02], [x + rx * 0.66, y - ry * 0.8], [x + rx * 1.02, y - ry * 0.2]], `rgba(${C.skin},0.12)`, i * rx * 0.07);
    disc(ctx, px - rx * 0.22, y - ry * 0.28, rx * 0.1, 'rgba(255,255,255,0.8)');
  });
}
// 口: 顔の 前に ある 小さな 口。ほそい さけめ 1本と、その 上下の はだの まるみだけで 見せる
// （くちびるを べつの 色で ふちどると 人の くちびるに、まがった 線だと わらった 顔・ないた 顔に、丸い あなだと 人形の 口に 見えた）
function lumpMouth(ctx, x, y, rgb, lip, k = 1) {
  const L = (list) => list.map(([a, b]) => [x + a * k, y + b * k]);
  for (let i = 1; i <= 9; i++) oval(ctx, x + 0.6 * k, y - 1.5 * k, 0.55 * i * k, 0.2 * i * k, `rgba(${lip},0.05)`);
  for (let i = 1; i <= 9; i++) oval(ctx, x + 0.8 * k, y + 1.7 * k, 0.5 * i * k, 0.2 * i * k, `rgba(${lip},0.05)`);
  for (let i = 1; i <= 8; i++) oval(ctx, x + 1.2 * k, y + 4.2 * k, 0.62 * i * k, 0.17 * i * k, `rgba(${rgb},0.05)`); // あごの 下の かげ
  shape(ctx, L([[-3.6, 0.15], [-1.4, -0.45], [1.6, -0.45], [4.6, 0.1], [5.4, 0.8], [3.4, 0.75], [0.6, 0.65], [-2, 0.6]]), `rgba(${rgb},0.92)`, null);
}
// はだの むら: 1つの まだらを すこしずつ 小さく かさねて ふちを ぼかす（はっきりした 丸を ちらすと 水玉の おもちゃに 見えた）
function cloud(ctx, x, y, r, rgb, al, rnd, flat = 0.8) {
  const form = Array.from({ length: 9 }, (_, i) => [Math.cos((i / 9) * PI * 2) * (0.6 + rnd() * 0.7), Math.sin((i / 9) * PI * 2) * (0.6 + rnd() * 0.7) * flat]);
  for (let i = 0; i < 9; i++) shape(ctx, form.map(([a, b]) => [x + a * r * (1.35 - i * 0.12), y + b * r * (1.35 - i * 0.12)]), `rgba(${rgb},${al / 9})`, null);
}
// からだの ふち。ひれの つけねの 所（skip の あいだ）は 線を 引かず、からだから そのまま ひれへ つづける
function openEdge(ctx, pts, skip, edge, width) {
  const n = 160;
  const L = resample([...pts, pts[0]], n);
  let run = [];
  const flush = () => { if (run.length > 1) stroke(ctx, run, edge, width); run = []; };
  for (const q of L) {
    if (skip.some(([x, y, r]) => Math.hypot(q[0] - x, q[1] - y) < r)) flush();
    else run.push(q);
  }
  flush();
}
// おなかの きゅうばん（はらびれが 変わった もの）。あつみの ある にくの わで、岩に ぴったり つく。上の はんぶんは おなかに かくれる。
// ふちを こまかい ギザギザに すると えりかざりや しきものに 見えたので、ふちは なめらかに まるく もりあげ、浅い くぼみで 分ける
function sucker(ctx, x, y, rx, ry, C, slope = 0) {
  const at = (a, k) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k + Math.cos(a) * slope];
  const N = 15;
  const rim = Array.from({ length: N * 4 }, (_, i) => at((i / (N * 4)) * PI * 2, 1 + 0.02 * Math.cos((i / 4) * PI * 2)));
  shape(ctx, rim, vgrad(ctx, y - ry, y + ry, [C.deep, C.mid, C.light, C.mid]), C.edge, 0.55);
  within(ctx, rim, () => {
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * PI * 2;
      for (let q = 1; q <= 4; q++) stroke(ctx, [at(a, 0.7), at(a, 1.02)], `rgba(${C.shade},0.07)`, q * 0.4, false);
    }
    for (let i = 1; i <= 10; i++) shape(ctx, ell(x, y - ry * 0.45, rx * (0.72 + i * 0.03), ry * (0.6 + i * 0.05)), `rgba(${C.shade},0.07)`); // おなかの かげ
    stroke(ctx, Array.from({ length: 16 }, (_, i) => at(0.35 + (i / 15) * (PI - 0.7), 0.9)), 'rgba(255,255,255,0.35)', 0.7);
  });
}

const DANGO = [[-51.2, 5], [-51.4, -3], [-49.8, -11], [-45.6, -20.8], [-37.4, -30.4], [-25.6, -37.4], [-10, -40.6], [6, -39.4], [20, -34.8], [31.4, -27], [40, -17.6], [46.4, -9.8], [53, -5.8], [58, -4.6], [58.4, 6], [53, 8.6], [46.6, 13], [38.6, 20.6], [27, 28.6], [12, 34], [-6, 36], [-22, 34.8], [-35, 29.4], [-44.6, 20], [-49.4, 12.6]];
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
    openEdge(ctx, DANGO, [[-2.5, -40, 13], [35, -22, 13.4], [36.6, 21, 11.6], [56, 1, 8]], edge, 0.7);
    // おびれ: 小さな うちわ。ねもとは からだの 色から はじまる
    tail({ tone: ['rgba(168,42,40,0)', '#b8362f', '#d0584a', '#e79684', '#f2c0b2'], edge: '150,48,40', fade: [0.24, 0.5] });
    // むこうの 目は 顔の りんかくの 内がわに おさめる（外へ はみだすと、はりつけた 目玉に 見えた）。小さく ほそく
    const C = { skin: '96,12,12', dark: '#4a1610', iris: '#7e2c18', pale: '#a84a26', ray: '236,164,92' };
    lumpEye(ctx, -46.4, -10, 2.7, 4.7, C, -0.1);
    lumpEye(ctx, -25.4, -11, 6.1, 6.2, C, -0.06);
    lumpMouth(ctx, -47.6, 5, '84,14,14', '248,150,126', 0.8);
    disc(ctx, -36.4, -4.4, 0.55, 'rgba(100,14,12,0.6)'); // はなの あな（目の すぐ よこ。まんなかに よせると 人の はなに 見えた）
    disc(ctx, -43.6, -4, 0.4, 'rgba(100,14,12,0.5)');
    // えらの あな: むなびれの つけねの 上の みじかい さけめ（ほおと からだの さかいが わかる）
    for (let i = 1; i <= 6; i++) stroke(ctx, [[-3.4, -4.6], [-6, -1], [-6.4, 4]], 'rgba(96,12,12,0.05)', i * 1.1);
    stroke(ctx, [[-3.6, -4], [-5.8, -0.8], [-6.2, 3]], 'rgba(96,12,12,0.4)', 0.5);
    // 手前の むなびれ: つけねは ほおの うしろから のどの 下まで ながく、うちわは うしろと 下へ ひろがって 岩に かかる
    softFin(ctx, [[-4, 5], [-11, 15], [-20, 27.6]], [[9, 0.6], [18.6, 5], [23, 13], [21.6, 22], [15.4, 29.6], [6.6, 34.6], [-3.6, 37.4], [-13.6, 36.6], [-20.6, 32.4]], { ...fin, tone: ['rgba(208,66,54,0)', 'rgba(208,70,56,0.08)', 'rgba(210,76,62,0.5)', 'rgba(222,106,90,0.9)', 'rgba(242,178,162,0.9)'], edge: '140,40,34', fade: [0.3, 0.7], n: 17 });
  },
};

// 2まいめ: 赤ちゃん（数ミリ）。あたまの てっぺんに 白い わ（天使の わ。大きく なると きえる）。
// からだは みどりがかった ちゃいろ: 赤ちゃいろの 玉に まっ白な わを のせると、ドーナツの さとうや かざりに 見えた。
// わは はだの もようなので、太さを ふぞろいに、ふちを ぼかし、ところどころ 地の 色を のぞかせ、からだにも 小さな 白い 点を ちらす。
// 台は ひらひらの 海そう（まっすぐな みどりの 葉は りくの 草に 見えた）
const BABY = [[-47, 9], [-47.8, 1], [-46.6, -8], [-42.8, -19], [-35, -29.4], [-23, -35.6], [-8, -36.4], [5.4, -32], [15.4, -24.2], [22.6, -15.8], [28.4, -9.8], [34, -7.4], [38, -6.6], [38.4, 2], [33.6, 3.8], [27.6, 7.8], [19.4, 15.8], [8, 24.4], [-7, 29.8], [-22, 30], [-34.6, 25.4], [-43, 17.6]];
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
    openEdge(ctx, BABY, [[-1, -34.4, 9.6], [19, -19.4, 10.4], [20.6, 13.4, 9.4], [37, -2.4, 6.6]], edge, 0.7);
    tail({ tone: ['rgba(76,82,38,0)', '#5c6230', '#969a68', '#d2d3b4', '#e6e6d2'], edge: '84,88,48', fade: [0.2, 0.5] });
    const C = { skin: '34,34,10', dark: '#34260e', iris: '#6a4c1e', pale: '#94702e', ray: '226,192,112' };
    lumpEye(ctx, -42.6, 0.4, 3.1, 5.8, C, -0.1);
    lumpEye(ctx, -19.4, 1.2, 7.3, 7.5, C, -0.06);
    lumpMouth(ctx, -42.4, 12, '40,34,10', '190,186,110', 0.78);
    disc(ctx, -29.6, 6, 0.45, 'rgba(40,34,10,0.5)');
    disc(ctx, -38, 5.8, 0.4, 'rgba(40,34,10,0.45)');
    softFin(ctx, [[1, 9.6], [-5, 16.4], [-13, 25]], [[10, 7], [16, 11.4], [18, 18], [14.6, 24.6], [8, 29], [0, 31], [-8, 30.6], [-13.4, 28]], { ...fin, tone: ['rgba(122,122,58,0)', 'rgba(122,126,64,0.1)', 'rgba(126,130,70,0.55)', 'rgba(176,178,132,0.88)', 'rgba(222,222,194,0.88)'], edge: '74,78,36', fade: [0.3, 0.7], n: 14 });
  },
  marks: [[0, 14, -4], [1, -6, 33.2], [2, -30, 11]],
};

// ---------- シノノメサカタザメ ----------
// 前は エイ（ひらたい まるい あたま・つばさの ような むなびれ）、うしろは サメ（高い せびれ 2つ・三日月の おびれ）。
// 真横だと ただの サメ、真上だと のこぎりの ない ノコギリエイの かげに なるので、ななめ上から 見る。
// 目で ならべると 2まいで 比が くるうので、からだを 立体の 表（長さ 170 に たいする はば・高さ）で 1回だけ 決め、
// 見る 角度（yaw ＝ よこの むき、elev ＝ 見おろす 角度）だけを かえて 2まいを 描く。
// x ＝ はなさき 0 → 尾の 先、y ＝ 左右、z ＝ 上。比: あたまの はば 0.25・むなびれの はば 0.5・せびれの 高さ 0.12（文の 資料と 一般の 知識に よる）。
// サメと 見られやすいので、エイの しるし（ひらたく ひろい あたま・大きな つばさ・ほそく なる 尾）を 大きめに 出す
const RH_W = [[0, 0], [0.5, 5.4], [1.6, 9.6], [3.4, 13.2], [6, 16.4], [10, 19.4], [15, 21.2], [19.6, 21.2], [23.6, 19.8], [27, 17.6], [30, 16.6], [36, 16.6], [45, 17.4], [56, 17], [68, 14.8], [80, 12.4], [95, 10], [112, 7.8], [124, 6.1], [134, 4.8], [145, 3.6], [154, 2.4], [161, 0.7]];
const RH_T = [[0, 0.6], [3, 2.6], [8, 5], [16, 8], [24, 9.6], [33, 13], [42, 19.6], [51, 25], [59, 26.8], [67, 24.6], [78, 18.6], [92, 13.4], [112, 9.4], [130, 6.4], [145, 5], [154, 3.8], [161, 1.4]];
const RH_B = [[0, -0.6], [10, -2], [40, -4], [80, -4.6], [110, -5], [152, -3.6], [161, -1]];
const lerpT = (tab, x) => {
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) return tab[i - 1][1] + ((tab[i][1] - tab[i - 1][1]) * (x - tab[i - 1][0])) / (tab[i][0] - tab[i - 1][0]);
  return tab[tab.length - 1][1];
};
// ひれの 形（むなびれ・はらびれは 上から 見た [x, y, z]、せびれ・おびれは よこから 見た [x, z]）
// むなびれは 海の そこに ひろげて ふせる エイの つばさ: さきほど ひくく たれ、前の ふちは 外へ ふくらむ
// （さきを 上へ あげると、むこうの つばさが 3つめの せびれに 見えて サメに なった）
const RH_PEC = [[28.4, 16, 0], [32, 22.4, 0], [38, 31.6, -0.8], [46, 40.4, -2.4], [54, 46.6, -4], [60.6, 48.6, -4.6], [66.4, 46, -4.2], [70.8, 38.4, -3], [74.4, 27, -1.6], [74, 14.4, 0]];
const RH_PEL = [[71, 7, -1], [74, 13, -1], [78, 17.6, -1], [85, 22, -1], [90, 22.4, -1], [92.4, 18.6, -1], [93, 12.6, -1], [90, 7, -1]];
const RH_D1 = [[63, 20], [70, 30], [77.4, 40], [84, 46.6], [88.4, 47.8], [89, 40], [87, 31.6], [87, 23.6], [90, 18.6], [93, 14.6], [87, 13]];
const RH_D2 = [[103, 8], [109, 17], [115, 23], [121, 28.6], [124.8, 29], [124.6, 22.6], [123, 14.6], [123.6, 10], [127.4, 7.6], [122, 5]];
const RH_C = [[147, 4], [153, 9], [160, 17.6], [167.6, 26], [172.6, 29.4], [175, 28.6], [174, 21.6], [171, 13], [168.6, 5], [168.4, -3], [170, -11], [171, -18], [169.4, -20.4], [164, -17], [156, -9], [148, -3]];

function drawGuitarfish(ctx, { yaw, elev, ox, oy, k = 1, farOver = false, bend = 0, near = 0 }) {
  const edge = '#36332f';
  const [ca, sa, se, ce] = [Math.cos(yaw), Math.sin(yaw), Math.sin(elev), Math.cos(elev)];
  // bend = しっぽの ゆるい S字（まっすぐだと 棒に 見えた）
  const P = (x, y0, z) => {
    const t = Math.max(0, x - 72) / 102;
    const y = y0 + bend * Math.sin(t * PI * 1.7) * Math.min(1, t * 2.4);
    // near = 目に 近い ところほど 大きく 見せる つよさ。あたまと つばさを 手前に 大きく、サメに にた しっぽを おくへ 小さく する
    const g = 1 + near * (1 - (x * ca * 0.4 + x * sa - y * ca) / 78);
    return [ox + k * g * (x * ca + y * sa), oy + k * g * ((-x * sa + y * ca) * se - z * ce)];
  };
  const ring = (x) => {
    const t = lerpT(RH_T, x);
    const b = lerpT(RH_B, x);
    return [lerpT(RH_W, x), (t + b) / 2, (t - b) / 2];
  };
  // からだの 上の 点。a ＝ せなかの まんなか 0、手前の わき ＋、むこうの わき −（±90度 が ふち）
  const S = (x, a, up = 0) => {
    const [w, zc, h] = ring(x);
    return P(x, w * Math.sin(a), zc + h * Math.cos(a) + up);
  };
  const seen = (x, a) => {
    const [w, , h] = ring(x);
    return (Math.sin(a) / (w || 1)) * ca * ce + (Math.cos(a) / h) * se > 0.004;
  };
  // りんかく: 輪切りの だ円ごとに、からだの 線から いちばん はなれた 点を 上下で とる
  const ul = Math.hypot(ca, sa * se);
  const nv = [(sa * se) / ul, ca / ul];
  const up = [];
  const down = [];
  const xs = [0, 0.5, 1.2, 2.2, 3.4, 5, 7, 9.4, 12, 15, 18, 21, 24, 26, 28, 30, 32, 35, 39, 44, 50, 57, 64, 71, 78, 86, 95, 105, 116, 128, 140, 150, 157, 161];
  for (const x of xs) {
    let lo = null;
    let hi = null;
    let l = Infinity;
    let h = -Infinity;
    const [w, zc, hh] = ring(x);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * PI * 2;
      const q = P(x, w * Math.sin(a), zc + hh * Math.cos(a));
      const d = q[0] * nv[0] + q[1] * nv[1];
      if (d < l) { l = d; lo = q; }
      if (d > h) { h = d; hi = q; }
    }
    up.push(lo);
    down.push(hi);
  }
  const body = [P(-0.3, 0, 0), ...up.slice(1), ...down.slice(1).reverse()];
  const skin = ['#b2aea6', '#99958c', '#7d7970', '#625e57'];
  const none = 'rgba(0,0,0,0)';
  const wing = (list, side, base, over = false) => {
    const pts = list.map(([x, y, z]) => P(x, y * side, z));
    const root = [pts[0], ...base.map((q) => P(...q)), pts[pts.length - 1]];
    const o = { tone: over ? ['rgba(141,137,128,0)', 'rgba(141,137,128,0.7)', '#8d8980', '#8d8980', '#868279', '#7d7970', '#716d65'] : ['#827e75', '#8d8980', '#716d65'], edge: over ? '54,51,47' : edge, fade: over ? [0.42, 0.6] : null, n: 12, ray: 'rgba(52,48,40,0.1)', light: none, width: 0.7 };
    return softFin(ctx, root, pts, o);
  };
  const blade = (list) => {
    const pts = list.map(([x, z]) => P(x, 0, z));
    const m = list.length - 1;
    return softFin(ctx, [pts[0], pts[m]], pts, { tone: ['#96928a', '#908c83', '#827e75', '#6b675f'], edge, n: 9, ray: 'rgba(52,48,40,0.1)', light: none, width: 0.7 });
  };
  const rnd = seeded(5310);
  const spot = ([x, y], r0, flat = 0.8) => oval(ctx, x, y, r0 * k, r0 * k * flat, 'rgba(246,249,250,0.92)');
  // 点が りんかくの 線を かじらない ように、線からの 近さを はかる
  const nearEdge = (pts, q, d) => {
    for (let i = 0; i < pts.length; i++) {
      const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]) < d) return true;
    }
    return false;
  };
  // ひれの 上の 白い 点（ふちから すこし 内がわ。大きさ・間かく ふぞろい）
  const shoulder = [1, -1].map((sd) => S(36.4, sd * 0.98)); // かたの くろい しみ。白い 点は ここを よける
  const eyes = [1, -1].map((sd) => S(18.2, sd * 1.02));
  const nearSpot = (q) => shoulder.some((c) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 5 * k);
  const finSpots = (pts, n, r0) => {
    const [x0, y0, x1, y1] = bbox(pts);
    const put = [];
    within(ctx, pts, () => {
      for (let i = 0; i < 400 && put.length < n; i++) {
        const q = [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)];
        if (put.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < 4.6 * k) || nearEdge(pts, q, r0 * 1.3 + 1.5) || nearSpot(q) || nearEdge(body, q, 2.2)) continue;
        put.push(q);
        spot(q, r0 * (0.7 + rnd() * 0.6));
      }
    });
  };
  const pecRoot = (sd) => [[44, 9 * sd, 4], [62, 11.6 * sd, 3]];
  const pelRoot = (sd) => [[74, 5 * sd, 2], [82, 4 * sd, 2]];
  const under = (sd) => [[30, 9 * sd, 0], [50, 6 * sd, 0], [72, 6 * sd, 0]]; // 下じきの つけねは からだの 下まで のばす（ふちで とめると すきまの 白が 見えた）
  const far = [wing(RH_PEL, -1, pelRoot(-1)), wing(RH_PEC, -1, under(-1))];
  if (!farOver) finSpots(far[1], 12, 0.95);
  const nearPel = wing(RH_PEL, 1, pelRoot(1));
  finSpots(nearPel, 5, 0.8);
  wing(RH_PEC, 1, under(1)); // 下じき。上に かさねる つばさは つけねが すけるので、うしろの 白が 見えない ように
  // からだ
  const mid = P(50, 0, 0);
  shape(ctx, body, lgrad(ctx, mid[0] - nv[0] * 24 * k, mid[1] - nv[1] * 24 * k, mid[0] + nv[0] * 24 * k, mid[1] + nv[1] * 24 * k, skin), null);
  const line = (x0, x1, a0, a1, n = 10) => Array.from({ length: n }, (_, i) => S(x0 + ((x1 - x0) * i) / (n - 1), a0 + ((a1 - a0) * i) / (n - 1)));
  within(ctx, body, () => {
    // 尾の うしろまで つづく せなかの 光と、わきの かげ
    for (let i = 1; i <= 9; i++) stroke(ctx, line(8, 150, -0.25, -0.25, 16), 'rgba(255,255,255,0.035)', i * 2.1 * k);
    for (let i = 0; i < 40; i++) {
      const x = 4 + rnd() * 140;
      const a = (rnd() - 0.5) * 2.6;
      patch(ctx, ...S(x, a), (1.6 + rnd() * 3) * k, rnd() < 0.5 ? 'rgba(72,66,56,0.12)' : 'rgba(228,224,214,0.14)', rnd, 8, 0.7);
    }
  });
  softEdge(ctx, body, 7 * k, 0.4, 14, '40,36,28');
  within(ctx, body, () => {
    // 白い 点: まばらに（ジンベエザメの ような こまかい ならびに しない）。わきへ いくほど つぶれて 見える
    const put = [];
    for (let i = 0; i < 1500 && put.length < 70; i++) {
      const x = 5 + rnd() * 146;
      const a = (rnd() * 2 - 1) * 1.45;
      if (!seen(x, a) || Math.abs(a) < (x > 60 && x < 130 ? 0.42 : x > 27 ? 0.32 : 0.16)) continue; // せびれの つけねも あける
      if (x > 34 && x < 70 && (a > 0.75 || (farOver && a < -0.75))) continue; // つばさの つけねが かさなる ところ（すけた 点が のこる）
      if (x > 11 && x < 28 && Math.abs(a) < 0.5) continue; // あたまの くろい もようの ところも あける
      if (x < 28 && Math.abs(Math.abs(a) - 0.72) < 0.3) continue; // 目と まゆの とげの ところは あける
      if (x > 36 && x < 60 && Math.abs(Math.abs(a) - 0.72) < 0.4) continue; // かたの とげも
      const q = S(x, a);
      if (nearEdge(body, q, 2.6) || nearSpot(q) || eyes.some((e) => Math.hypot(e[0] - q[0], e[1] - q[1]) < 6 * k)) continue; // 目に つくと なみだや 光に 見える
      const gap = (x < 90 ? 5.2 : 4.4) * k;
      if (put.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < gap)) continue;
      put.push(q);
      spot(q, (x < 100 ? 0.95 : 0.75) * (0.7 + rnd() * 0.6), 0.6 + 0.35 * Math.cos(a));
    }
    // あたまの 上の くろい もよう（両目の あいだ）と、かたの くろい しみ
    for (const [x, a, r0] of [[14, -0.2, 1.7], [18, 0.12, 2], [22, -0.12, 1.6], [25.4, 0.16, 1.4], [18.6, -0.42, 1.1], [15, 0.36, 1.1]]) patch(ctx, ...S(x, a), r0 * k, 'rgba(30,28,25,0.72)', rnd, 9, 0.75);
  });
  // りんかく。つばさの つけねの ところは 線を 引かない
  const cut = (arr, a, b) => arr.filter((_, i) => xs[i] >= a && xs[i] <= b);
  const nose = (a, b) => stroke(ctx, [...cut(up, 0.5, a).reverse(), body[0], ...cut(down, 0.5, b)], edge, 0.75);
  if (farOver) {
    nose(26, 26);
    stroke(ctx, cut(up, 64, 161), edge, 0.75);
  } else nose(161, 26);
  stroke(ctx, cut(down, 64, 161), edge, 0.75);
  // つばさの つけねは 平らに ひろがるので、からだの ふちの かげを けして つばさへ つなぐ
  within(ctx, body, () => {
    for (const [sd, qx] of farOver ? [[-1, 50], [1, 50], [-1, 66], [1, 66]] : [[1, 50], [1, 66]]) {
      const q = P(qx, 12 * sd, 3);
      ctx.fillStyle = rgrad(ctx, q[0], q[1], 17 * k, ['rgba(141,137,128,1)', 'rgba(141,137,128,0.9)', 'rgba(141,137,128,0)']);
      ctx.fillRect(q[0] - 18 * k, q[1] - 18 * k, 36 * k, 36 * k);
    }
  });
  const wings = farOver ? [wing(RH_PEC, -1, pecRoot(-1), true), wing(RH_PEC, 1, pecRoot(1), true)] : [wing(RH_PEC, 1, pecRoot(1), true)];
  for (const w of wings) finSpots(w, 15, 1);
  // かたの くろい しみは つばさを かさねた あとに（先に 描くと つばさに 半分 かくれた）。
  // 1つの まっ黒な 丸は あなや きずに 見えたので、ふちの ぼけた まだら 1つと 小さな 点に する
  shoulder.forEach(([x, y], i) => {
    if (!seen(36.4, i ? -0.98 : 0.98)) return;
    cloud(ctx, x, y, 2.6 * k, '34,31,27', 0.72, rnd, 0.8);
    for (const [dx, dy, r0] of [[4, 1.6, 0.8], [2.6, -2.6, 0.6], [-3, 2.4, 0.55], [6, -0.8, 0.5]]) patch(ctx, x + dx * k, y + dy * k, r0 * k, 'rgba(34,31,27,0.6)', rnd, 7, 0.85);
  });
  // くびの くびれ: あたまの りんかくを そのまま つばさの 前の ふちへ つなぐ（とちゅうで 線が 切れると くびれが 見えない）
  const notch = (arr, sd) => {
    const head = xs.map((x, i) => [x, arr[i]]).filter(([x]) => x >= 20 && x <= 27).map(([, q]) => q);
    stroke(ctx, [...head, ...RH_PEC.slice(0, 3).map(([x, y, z]) => P(x, y * sd, z))], edge, 0.75);
  };
  notch(down, 1);
  if (farOver) notch(up, -1);
  // とげの ならぶ もりあがり: はだの 下に ほねの ある ひくい 尾根。ふちを ぼかして からだに とけこませ、その 上に
  // 大きさの ちがう とがった とげを 1れつ、先を うしろへ ねかせて 立てる
  // （細長い ふくらみに はっきりした ふちと まるい いぼを つけると、せなかに のった 毛虫や さやえんどうに 見えた）
  const ridge = (x0, x1, a0, a1, n, h, sag = 0.05) => {
    if (!seen((x0 + x1) / 2, (a0 + a1) / 2)) return;
    const m = 13;
    const mid = (t) => [x0 + (x1 - x0) * t, a0 + (a1 - a0) * t + sag * Math.sin(PI * t)];
    const L = Array.from({ length: m }, (_, i) => S(...mid(i / (m - 1))));
    const W = L.map((_, i) => (0.6 + 3 * Math.sin((PI * i) / (m - 1)) ** 0.5) * k);
    const swell = (dy, kw) => snake(L.map(([x, y]) => [x, y + dy * k]), W.map((w) => w * kw), 22).outline;
    within(ctx, body, () => {
      for (let i = 8; i >= 1; i--) shape(ctx, swell(1.5, 0.3 + i * 0.22), 'rgba(0,0,0,0.04)', null);
      for (let i = 8; i >= 1; i--) shape(ctx, swell(-0.5, 0.15 + i * 0.17), 'rgba(255,255,255,0.045)', null);
    });
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5 + (rnd() - 0.5) * 0.4) / n;
      const b = h * (0.55 + 0.45 * Math.sin(PI * t)) * (0.75 + rnd() * 0.5) * k;
      const [x, y] = S(...mid(t));
      const [bx, by] = S(mid(t)[0] + 2, mid(t)[1]);
      const l = Math.hypot(bx - x, by - y) || 1;
      const d = [(bx - x) / l, (by - y) / l]; // うしろの むき
      const top = [x + d[0] * b * 0.95, y + d[1] * b * 0.95 - b * 0.95 * (0.35 + ce * 0.65)];
      const [f, g] = [[x - d[0] * b * 0.6, y - d[1] * b * 0.6], [x + d[0] * b * 0.62, y + d[1] * b * 0.62]];
      const low = [x + d[0] * b * 0.05, y + d[1] * b * 0.05 + b * 0.42];
      shape(ctx, [f, [...top, 1], g, low], lgrad(ctx, f[0], f[1], g[0], g[1], ['#cfcbbf', '#a39f94', '#6a665d']), 'rgba(44,40,34,0.5)', 0.3 * k);
    }
  };
  // 目（あたまの よこの 上。すぐ うしろに 水を すう あな）
  for (const sd of [-1, 1]) {
    const a = sd * 1.02;
    if (!seen(18, a)) continue;
    const sp = S(23.2, a * 0.96);
    // 水を すう あな: ふちの ない みじかい さけめ。光った 丸に すると 目が 4つに 見えた
    for (let i = 1; i <= 5; i++) oval(ctx, sp[0], sp[1], (0.9 + i * 0.28) * k, (0.5 + i * 0.22) * k, 'rgba(44,40,34,0.13)');
    shape(ctx, [[-1.5, 0.1], [-0.5, -0.55], [0.7, -0.5], [1.5, 0.1], [0.4, 0.15], [-0.6, 0.35]].map(([x, y]) => [sp[0] + x * k, sp[1] + y * k]), 'rgba(26,23,20,0.75)', null);
    const e = S(18.2, a);
    oval(ctx, e[0], e[1], 2.7 * k, 2.1 * k, '#5a646a', 'rgba(24,28,32,0.8)', 0.4);
    oval(ctx, e[0], e[1], 1.9 * k, 1.55 * k, '#0e1012');
    disc(ctx, e[0] - 0.6 * k, e[1] - 0.6 * k, 0.4 * k, 'rgba(255,255,255,0.9)');
  }
  for (const sd of [-1, 1]) {
    ridge(11, 27.6, sd * 0.7, sd * 0.6, 5, 1.9, -0.06 * sd);
    ridge(39, 57, sd * (sd > 0 || farOver ? 0.6 : 0.5), sd * (sd > 0 || farOver ? 0.52 : 0.44), 5, 2.1, 0.07 * sd);
    // かたの 2れつめ。ななめから 見た 絵の むこうがわは かさなって 見えるので 1れつだけ
    if (farOver || sd > 0) ridge(42.6, 52.4, sd * 0.98, sd * 0.9, 3, 1.7, 0.05 * sd);
  }
  ridge(30, 62, 0, 0, 8, 2.3, 0.02);
  ridge(91, 102, 0, 0, 3, 1.7, 0);
  finSpots(blade(RH_C), 9, 0.75);
  finSpots(blade(RH_D2), 6, 0.75);
  finSpots(blade(RH_D1), 8, 0.85);
}

const bowmouthGuitarfish = {
  group: 'shark', level: 3, similar: ['sawfish', 'whaleshark'],
  box: [-83, -50, 67, 50],
  draw(ctx) {
    drawGuitarfish(ctx, { yaw: 0.46, elev: 0.98, ox: -78, oy: 23, bend: 5, near: 0.17, k: 1.04 });
  },
};
const bowmouthAlt = {
  box: [-91, -45, 92, 56],
  draw(ctx) {
    // ほぼ 真上。しっぽを ゆるく まげて およいで いる ところに する（まっすぐだと ひこうきに 見えた）。
    // ちょうど 真上だと 立った せびれと おびれが 細い 線に なり、せなかの さけめや とげに 見えたので、15度だけ かたむけて ひれの 面を 見せる
    drawGuitarfish(ctx, { yaw: 0, elev: 1.3, ox: -88, oy: 2, farOver: true, bend: 7 });
  },
  marks: [[0, -80, 6], [1, -36, -4.6], [3, -32, 24]],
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
const RAY_DISC = rayPts([[0.4, 0], [0.2, -10], [2.2, -19], [6.6, -28], [13.4, -36.6], [23, -44.4], [35, -49.4], [48, -50.6], [60, -47.6], [70, -41.6], [77.6, -33.4], [82.4, -25], [83.8, -18.4], [82.6, -14.4, 1], [90, -10], [97, 0], [90, 10], [82.6, 14.4, 1], [85, 18.8], [84.4, 26], [79.4, 34.6], [71.6, 42], [61, 47], [49, 49.4], [36, 49.2], [24, 45], [14, 37.4], [6.4, 28.2], [2, 18.6], [0.4, 9.4]]);
const RAY_TAIL = rayPts(mirrorY([[52, 0], [56, -12], [70, -14], [82, -13.8], [94, -12.8], [106, -11.4], [118, -9.4], [129, -7.4], [139, -5.4], [147, -2.4], [149, 0]]));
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
        for (let i = 0; i < 11; i++) shape(ctx, org(1.08 - i * 0.05), 'rgba(238,186,138,0.022)', null);
        within(ctx, org(0.96), () => {
          for (let u = 12; u < 57; u += 4) for (let v = 15; v < 42; v += 3.6) {
            const q = rayAt(u + (Math.round(v / 3.6) % 2) * 2 + (r() - 0.5) * 0.7, (v + (r() - 0.5) * 0.7) * sd);
            disc(ctx, q[0], q[1], 1, 'rgba(255,214,170,0.055)');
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
    softEdge(ctx, RAY_DISC, 12, 0.32, 18, '60,16,6');
    within(ctx, RAY_DISC, () => {
      // あたまから しっぽへ つづく からだの もりあがり: 左上は あかるく、右下の わきに やわらかい かげ
      for (let i = 1; i <= 10; i++) stroke(ctx, rayPts([[16, 11], [34, 12], [58, 12.6], [84, 11]]), 'rgba(46,12,5,0.035)', i * 1.84);
      for (let i = 1; i <= 11; i++) stroke(ctx, rayPts([[18, -1], [48, -3], [84, -3]]), 'rgba(255,216,178,0.038)', i * 1.88);
      const g = rayAt(26, -26);
      sheen(ctx, g[0], g[1], 22, 0.6, 0.15);
      // ふちの うすい ひれ: まんなかから 出る こまかい すじが ふちの ちかくに だけ 見え、ふちは すこし あかるい
      for (let i = 0; i < 40; i++) {
        const a = 0.5 + (i / 39) * (PI * 2 - 1);
        const q = (k) => rayAt(43 + Math.cos(PI * 2 - a) * 42.6 * k, -Math.sin(a) * 49.4 * k);
        stroke(ctx, [q(0.84), q(0.99)], i % 2 ? 'rgba(60,20,10,0.08)' : 'rgba(255,214,176,0.07)', 0.6, false);
      }
      // ふちの なみうち: やわらかい ひれが ところどころ もちあがり、明るい 山と くらい 谷が ならぶ（ふちまで 平らだと パンケーキや フライパンに 見えた）
      // 同じ 間かくに ならべると びんの ふたや パイの ふちに なるので、場所・はば・つよさを 1つずつ かえる（うしろの ふちに 多い）
      for (const [a0, wide, al] of [[0.9, 0.16, 0.8], [1.28, 0.24, 1], [2.2, 0.2, 0.55], [3.6, 0.22, 0.45], [4.4, 0.18, 0.6], [4.92, 0.26, 1], [5.36, 0.15, 0.8]]) {
        const q = (k, da = 0) => rayAt(43 + Math.cos(PI * 2 - a0 - da) * 42.6 * k, -Math.sin(a0 + da) * 49.4 * k);
        for (let w = 1; w <= 4; w++) {
          stroke(ctx, [q(0.72 + w * 0.036, -0.03), q(0.88), q(1.02, 0.02)], `rgba(48,14,6,${0.072 * al})`, w * wide * 16);
          stroke(ctx, [q(0.72 + w * 0.03, wide + 0.02), q(0.88, wide), q(1.02, wide - 0.02)], `rgba(255,204,166,${0.06 * al})`, w * wide * 14);
        }
      }
      for (let i = 1; i <= 5; i++) shape(ctx, RAY_DISC, null, 'rgba(222,172,130,0.09)', i * 0.9);
    });
    // 線は うしろの まんなか（しっぽへ つづく ところ）だけ 引かない
    openEdge(ctx, RAY_DISC, [[...rayAt(90, 0), 14.6]], edge, 0.8);
    // しっぽ: 太い 肉の しっぽ。円ばんの まんなかの もりあがりから そのまま つづくので、はじまりは すけさせて 上に 重ねる
    // （円ばんの 下から 出すと、さしこんだ ぼうに 見えた）
    shape(ctx, RAY_TAIL, lgrad(ctx, ...rayAt(56, 0), ...rayAt(148, 0), ['rgba(146,81,56,0)', 'rgba(146,81,56,0.75)', '#8f4f37', '#8b4c35', '#874933', '#824630', '#7d432e']), null);
    within(ctx, RAY_TAIL, () => {
      for (let i = 1; i <= 16; i++) stroke(ctx, rayPts([[84, -3], [98, -2.6], [116, -2], [142, -1]]), 'rgba(255,220,178,0.02)', i * 1.05);
      for (const [u, v, q] of [[96, 5, 4], [126, 3, 3.4], [110, -6, 3], [138, -1, 2.6]]) cloud(ctx, ...rayAt(u, v), q, '62,20,10', 0.34, r);
      skin(40, () => rayAt(80 + r() * 62, (r() * 2 - 1) * 9));
    });
    for (const sd of [-1, 1]) {
      const L = rayPts([[79, 14.2], [88, 13.4], [100, 12.1], [112, 10.4], [124, 8.4], [134, 6.4]].map(([u, v]) => [u, v * sd]));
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
    // 目（とても 小さい）と、すぐ うしろの 水を すう あな。あなを 目より こい まるに すると ブタの はなに 見えたので、目だけを くろく 光らせる
    for (const sd of [-1, 1]) {
      const e = rayAt(16.4, 8.8 * sd);
      // あなは 目の すぐ うしろに つく みかづきの くぼみ（はなして おくと、なみだや はなの あなに 見えた）
      for (let i = 1; i <= 8; i++) stroke(ctx, rayPts([[18.6, 5.4], [20.4, 7.2], [20.8, 9.4], [19.4, 11.8]].map(([u, v]) => [u, v * sd])), 'rgba(40,12,6,0.09)', i * 0.42);
      for (let i = 1; i <= 7; i++) disc(ctx, e[0], e[1] + 0.2, 2.2 + i * 0.4, i > 3 ? 'rgba(226,160,124,0.08)' : 'rgba(60,20,10,0.12)'); // すこし もりあがった まぶた
      disc(ctx, e[0], e[1], 2.6, '#a9714c', 'rgba(50,18,8,0.8)', 0.45);
      disc(ctx, e[0], e[1], 1.95, '#0e0806');
      disc(ctx, e[0] - 0.6, e[1] - 0.7, 0.42, 'rgba(255,255,255,0.9)');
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
      const { root, ...rest } = opt;
      const pts = softFin(ctx, base, tip, {
        tone: ['#d9601e', '#ea7426', '#e2582a'], edge, n, ray, light: 'rgba(255,220,150,0.14)', width: 0.7, ...rest,
        over(c, B, T) {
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
    // 前の せびれ: 4本の とげが まくを ささえ、1本目が 糸の ように ながく のびる。うしろの ふちは とげの あいだで ごく わずかに だけ へこむ
    // （ふかく へこませると やぶれた ひれや コウモリの つばさに 見えた）
    tegFin([[-27, -13], [-13, -14], [1, -13.2]], [[-25.4, -26], [-22.4, -40], [-17.6, -51], [-11, -57.6, 1], [-11, -51.6], [-8.4, -46.4], [-4, -42.6], [-1.8, -37.4], [1.2, -33.2], [4.6, -29.8], [6, -25], [7.6, -20.6], [9.2, -16.8], [6, -13.4]], 24, [[0.9, 0.012, 2.6, 1], [0.64, 0.045, 2.1, 2.4], [0.4, 0.045, 1.8, 2]], 5335, { root: '32,104,194', ray: 'rgba(90,20,10,0.1)' });
    for (const L of [[[-24, -14], [-23.4, -34], [-17.6, -51], [-11, -57.6]], [[-16, -14], [-11.6, -30], [-4.4, -42.4]], [[-9, -14], [-2.8, -23], [4.2, -29.6]], [[-3, -14], [3.4, -15.6], [8.6, -16.8]]]) stroke(ctx, L, 'rgba(20,28,80,0.75)', 0.75);
    // 手前の はらびれ: いちばん 大きな うちわ。のどの 下、ほおの すぐ うしろから 生えて、下へ スカートの ように ひろがり 海の そこに つく。
    // からだより 先に 描く（あとから かさねると つけねが ほおの 青い すじを 切って しまった）
    tegFin([[-36, 14], [-28, 15], [-18, 15]], [[-50, 26], [-49.4, 32.4], [-41.6, 36.4], [-28.6, 37.6], [-14.6, 36.6], [-3.6, 32.8], [-1.6, 26.4], [-8, 19]], 11, [[0.95, 0.01, 3.2, 1], [0.74, 0.045, 2.2, 3.4], [0.54, 0.05, 1.9, 2.4]], 5336, { root: '48,150,170', tone: ['#cf5f1c', '#e36c22', '#ea7426', '#e2582a'] });
    // おびれ: まるい うちわ。つけねは からだの うしろに かくれる
    tegFin([[52, -5], [51, 0.6], [52, 6.4]], [[62, -13], [71, -18.6], [80, -17.4], [86, -9.6], [88, 0.6], [86, 11], [79.6, 18.6], [70.4, 19.4], [62, 14]], 11, [[0.96, 0.01, 3, 1], [0.7, 0.05, 2, 3], [0.48, 0.05, 1.8, 2]], 5332, { tone: ['#e56f24', '#e56f24', '#ea7426', '#e2582a'], edge: '24,32,80', fade: [0.1, 0.36] }); // すじは つけねから すこし はなれて はじまる
    // むこうの 目（あたまの 上に すこし のぞく）
    oval(ctx, -47.4, -9.4, 3, 3.2, '#3c8f86', edge, 0.6);
    oval(ctx, -48.6, -10, 1.5, 2, '#a63a1e', 'rgba(20,20,50,0.8)', 0.4);
    oval(ctx, -48.8, -10, 1.1, 1.6, '#0c0a12');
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
    // りんかく（ひれの つけねでは とぎれさせる）
    stroke(ctx, [[-27, -16.2], [-33, -14.8], [-42.4, -11.4], [-49.4, -6.4], [-54, -0.4], [-56, 5], [-55.8, 9.4], [-53.4, 12], [-47, 15.4], [-39, 17]], edge, 0.75);
    stroke(ctx, [[-13, 19.9], [-6, 19.9], [5, 19.2], [12, 17.9]], edge, 0.75);
    stroke(ctx, [[45, 9.1], [50, 8], [56, 7.1]], edge, 0.75);
    stroke(ctx, [[45, -7.1], [50, -6.5], [56, -6]], edge, 0.75);
    // 口: 小さく つきでる。先だけ
    stroke(ctx, [[-55.9, 8.4], [-53.4, 9.6], [-51, 9.2]], '#17204a', 0.9);
    stroke(ctx, [[-54.4, 11.2], [-52.6, 11.7], [-50.8, 11.2]], 'rgba(236,240,170,0.55)', 0.9);
    // むなびれ: ほとんど すきとおる 小さな うちわ。えらぶたの すぐ うしろの ほそい つけねから 11本の すじが ひろがり、
    // うしろの ふちは すじの あいだで すこし へこむ。灰色に ぬると もようの 上の よごれや レンズに 見えたので、まくは ごく うすい オレンジだけ
    const pecO = [-24.6, 5.6];
    const rays = Array.from({ length: 11 }, (_, i) => {
      const a = -0.8 + (i / 10) * 1.72;
      const l = 15.6 + 3.6 * Math.sin((i / 10) * PI);
      return [[pecO[0], pecO[1] - 1.8 + i * 0.36], [pecO[0] + Math.cos(a) * l * 0.55, pecO[1] + Math.sin(a) * l * 0.5], [pecO[0] + Math.cos(a) * l, pecO[1] + Math.sin(a) * l * 0.86]];
    });
    const rim = [];
    rays.forEach((q, i) => {
      rim.push(q[2]);
      if (i < 10) rim.push(mixPt(mixPt(q[2], rays[i + 1][2], 0.5), pecO, 0.028));
    });
    const pec = [[pecO[0], pecO[1] + 2], [pecO[0], pecO[1] - 2], ...rim];
    shape(ctx, pec, rgrad(ctx, pecO[0], pecO[1], 22, ['rgba(255,170,80,0.5)', 'rgba(255,206,140,0.16)', 'rgba(255,226,176,0.26)']), null);
    for (const q of rays) stroke(ctx, q, 'rgba(255,232,190,0.62)', 0.36);
    stroke(ctx, [rays[0][0], ...rays[0].slice(1, 2), ...rim, rays[10][1], rays[10][0]], 'rgba(20,35,92,0.85)', 0.95);
    stroke(ctx, rim, '#5fb4ea', 0.5);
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

// はさみに もたれた イソギンチャク。(x, y) ＝ はさみが つまむ くきの 中ほど、dir ＝ 口の むく むき。
// うしろの しょくしゅ → くき → 円ばん → 手前の しょくしゅ の じゅんに 重ねる。
// しょくしゅを ながく たくさん 重ねると ボンボンや はたきに、円ばんを 正面から 見せて まっすぐ ならべると ヒナギクの 花に 見えた。
// それで よこから 見た イソギンチャク（こい 色の ながい くき ＋ ほそく 見える 円ばん ＋ 外へ そって たれる まるい 先の しょくしゅ）に する
function heldAnemone(ctx, x, y, dir, seed) {
  const r = seeded(seed);
  const u = [Math.cos(dir), Math.sin(dir)];
  const n = [-u[1], u[0]];
  const P = (a, b) => [x + u[0] * a + n[0] * b, y + u[1] * a + n[1] * b]; // a ＝ 口の ほうへ、b ＝ よこ
  const edge = '#85513f';
  const [RX, RY, D] = [8, 2.9, 12.6]; // 円ばんの 半径（よこ・むこう行き）と、はさみから 円ばんまでの 長さ
  // side ＝ よこへの かたむき（−1〜1）、rise ＝ はじめに 上へ のびる つよさ、drop ＝ 先が たれる 長さ
  const tentacle = (side, z, len, rise, drop) => {
    const root = [D + z * RY * Math.sqrt(1 - side * side * 0.9), side * RX * 0.94];
    const lean = side * 1.05 + (r() - 0.5) * 0.36;
    const [ox, oy] = [Math.sin(lean), Math.cos(lean) * rise];
    const wob = (r() - 0.5) * 2.6;
    const q = (t) => P(root[0] + oy * len * t - drop * t * t * t, root[1] + ox * len * t + wob * Math.sin(t * PI * 1.25) + side * drop * 0.4 * t * t);
    const w0 = 2.7 + r() * 0.5;
    const body = snake([q(0), q(0.3), q(0.6), q(0.85), q(1)], [w0, w0 * 0.86, w0 * 0.72, w0 * 0.7, w0 * 0.42], 14); // 先は まるい
    const [a, e] = [q(0), q(1)];
    // すきとおる からだ: ねもとは ちゃいろ、さきは 白っぽい
    shape(ctx, body.outline, lgrad(ctx, a[0], a[1], e[0], e[1], ['#a8745a', '#cda388', '#ead2c0', '#fff8f2']), edge, 0.36);
    stroke(ctx, body.c.slice(3, 12).map(([px, py]) => [px - 0.35, py - 0.35]), 'rgba(255,255,255,0.5)', 0.5);
  };
  const row = (count, z, lo, hi, rise, drop) => {
    // まんなかを さきに、外がわを あとに（外の ものが 手前へ たれる）
    const list = Array.from({ length: count }, (_, i) => -1 + (2 * i) / (count - 1)).sort((a, b) => Math.abs(a) - Math.abs(b));
    for (const v of list) tentacle(v * (0.94 + r() * 0.06), z, lo + r() * (hi - lo), rise, drop * (0.6 + r() * 0.8));
  };
  row(10, 0.9, 11, 15, 1, 2);
  // くき（はさみに つままれて くびれ、足の ほうは すこし ひろがり、口の ほうへ ふくらむ）
  const col = [P(-5.6, -4.8), P(-3, -3.9), P(1.4, -2.9), P(5.6, -4.6), P(D - 2.6, -6.6), P(D, -RX * 0.98), P(D + RY, 0), P(D, RX * 0.98), P(D - 2.6, 6.6), P(5.6, 4.6), P(1.4, 2.9), P(-3, 3.9), P(-5.6, 4.8), P(-7, 0)];
  shape(ctx, col, lgrad(ctx, ...P(0, -7), ...P(0, 7), ['#9a6048', '#d49c7e', '#bb7e62', '#8a523c']), edge, 0.5);
  within(ctx, col, () => {
    for (let i = -3; i <= 3; i++) stroke(ctx, [P(-6, i * 1.4), P(1.4, i * 0.85), P(D, i * 2.4)], 'rgba(96,46,30,0.24)', 0.5);
    for (let i = 0; i < 16; i++) disc(ctx, ...P(-4 + r() * 14, (r() - 0.5) * 9), 0.4, 'rgba(255,232,214,0.4)'); // はだの つぶ
  });
  shape(ctx, Array.from({ length: 22 }, (_, i) => P(D + Math.sin((i / 22) * PI * 2) * RY, Math.cos((i / 22) * PI * 2) * RX)), '#c08c70', edge, 0.4);
  row(8, 0.1, 9, 12, 0.86, 4);
  row(9, -0.9, 7.4, 10, 0.5, 6);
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
    // つけねは みんな こうらの 下に かくす。いちばん 上の あしも よこの かどの 歯より 下から 出して、歯を かくさない
    const LEGS = [
      { base: [15, 3.4], segs: [[27, 1], [6.6, 16], [14.4, 33], [11.4, 54]], W: [5.6, 5, 4.2, 3.2] },
      { base: [14.4, 5.4], segs: [[26, 17], [6.6, 35], [14.4, 50], [11.4, 68]], W: [6, 5.4, 4.5, 3.4] },
      { base: [12.6, 6.6], segs: [[24, 34], [6.2, 52], [13, 65], [10.4, 82]], W: [6, 5.3, 4.4, 3.3] },
      { base: [9.6, 7.4], segs: [[20.4, 51], [5.8, 70], [11, 82], [8.8, 97]], W: [5.6, 4.8, 4, 3] },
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
        for (const [len, a] of L.segs) J.push(at(J[J.length - 1], len, a + (r() - 0.5) * 7));
        const bands = BANDS[(k + (sd > 0 ? 0 : 2)) % 4].map(([t, w, al, half]) => [t + (r() - 0.5) * 0.03, w * (0.85 + r() * 0.35), al ?? 0.92, half ? half * sd : 0]);
        crabLimb(ctx, J.map((pt) => mir(pt, sd)), [...L.W, 0.3], C, bands, { hairs: 2, seed: 5350 + k * 2 + sd });
      }
    }
    // うで: あるく あしより ほそい。こうらの 前の ふちの 下から 出て、ひじで 上へ。右を すこし 高く（左右 まったく 同じだと 人形に 見える）
    const arm = (sd) => {
      const up = sd > 0 ? 0 : 3.4;
      return [[4, 10.4], [31, 11.4 + up * 0.3], [38.6, 4.4 + up * 0.6], [42.6, -9 + up]].map((q) => mir(q, sd));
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
      const dir = Math.atan2(-0.9, 0.62 * sd);
      const u = [Math.cos(dir), Math.sin(dir)];
      const w = J[3];
      const grip = [w[0] + u[0] * 12.4, w[1] + u[1] * 12.4];
      const n = [-u[1], u[0]];
      // 2本の ゆびは くきの 両わきから まわりこみ、くびれた 所を はさむ（かた方を くきの うしろに かくすと、はさみが あるように 見えなかった）
      const finger = (k) => {
        const G = (a, b) => [w[0] + u[0] * a + n[0] * b, w[1] + u[1] * a + n[1] * b];
        const f = snake([G(-3, k * 1.6), G(3, k * 4.6), G(9.4, k * 5), G(14.6, k * 2.7), G(16.6, k * 0.9)], [4.6, 4.4, 3.5, 2.1, 0.5], 18);
        shape(ctx, f.outline, '#fbf3ea', C.edge, 0.6);
        within(ctx, f.outline, () => {
          for (let i = 1; i <= 5; i++) stroke(ctx, (k * sd > 0 ? f.down : f.up).slice(1), 'rgba(110,60,72,0.07)', i * 0.6);
          for (const [i, wd] of [[7, 1.7], [12, 1.1]]) stroke(ctx, [f.up[i], f.down[i]], `rgba(${C.band},0.88)`, wd, false);
        });
        // ゆびの 内がわの こまかい は
        const inn = Math.hypot(f.up[10][0] - grip[0], f.up[10][1] - grip[1]) < Math.hypot(f.down[10][0] - grip[0], f.down[10][1] - grip[1]) ? f.up : f.down;
        for (let i = 7; i < 16; i += 1) disc(ctx, inn[i][0], inn[i][1], 0.32, 'rgba(84,44,52,0.85)');
      };
      heldAnemone(ctx, grip[0], grip[1], dir, sd > 0 ? 5362 : 5367);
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
    // 口を おおう 2まいの いた（ひらたく まるい）。あいだに すきま、上は こうらの かげ。あかるく しすぎると 歯に 見える
    for (const sd of [-1, 1]) {
      const plate = [[0.5, 9], [4.4, 8.6], [8.6, 9], [9.4, 11.4], [7.8, 14], [4.4, 15.4], [1.4, 15], [0.5, 13]].map((q) => mir(q, sd));
      shape(ctx, plate, vgrad(ctx, 9, 15.6, ['#9a7060', '#c9a48e', '#d6b49e', '#b08873']), 'rgba(74,38,34,0.7)', 0.45);
      within(ctx, plate, () => stroke(ctx, [[3.4, 9], [4.4, 11.6], [3.8, 15.6]].map((q) => mir(q, sd)), 'rgba(90,50,40,0.32)', 0.45));
    }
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
      oval(ctx, 20.2 * sd - 0.8, 4.5, 0.65, 0.55, 'rgba(255,255,255,0.88)');
    }
  },
};

export const SPECIES = { dangoLumpsucker, bowmouthGuitarfish, electricRay, mandarinfish, boxerCrab };
export const MARK_POINTS = {
  boxerCrab: [[52, -34], [0, -5], [47, 20]],
  mandarinfish: [[8, 4], [30, -28], [-49, 0], [-26, 30]],
  electricRay: [[-22, 10], [64, 24], [30.5, 9.5], [-51, -23]],
  bowmouthGuitarfish: [[-69, 24], [-31, -6], [-3, -20], [-12, 20]],
  dangoLumpsucker: [[30, -8], [-10, 39.4], [-35, 5], [6, -24]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
dangoLumpsucker.alt = dangoAlt;
bowmouthGuitarfish.alt = bowmouthAlt;
