// catalog/sea10.js — うみの ずかん画（v0.39.0 で 足した 20種の うち 10種: カメノテ・ウチワエビ・アオリイカ・ミズダコ・マガキ・ホラガイ・
// アオミノウミウシ・ガンガゼ・スカシカシパン・エチゼンクラゲ）。きまりは catalog/sea.js の 先頭。
// - かわいさより「その種類だと 見分けられる」こと。見分けポイント（i18n/zukan/sea.js の marks）を 先に 決めて その とおりに 描く
// - まず すがたと 比率を その 種類らしく（OKを もらった 近い 種類の 作り方から 組み、色だけ かえて おわりに しない）
// - 形を べつべつに かさねて つなぎめに 線を 出さない。もようは ふぞろいに（同じ はんこを ならべない）
// - 色で 見分ける ところは 細い 線に しない（はば 250 の カードでも 面で 見える 大きさ）
// - なまえあての かげ（こい 1色）で 石や 水が からだと 1つの かたまりに ならない ように、いわは 小さく ひくく うすく
// - ctx.rotate・ctx.rect・quadraticCurveTo・arcTo は 使わない（テストの にせものの ctx に ない）。かたむけたい ときは 点の 計算で かたむける

import {
  PI, ell, trace, shape, stroke, disc, oval, within,
  vgrad, lgrad, rgrad, gloss, seeded, fill3d, bbox, resample,
  sprinkle, volume, snake,
} from '../draw.js';
import { mirrorY, bothY } from './sea.js';

// ---------- 部品（いくつかの 種類で 使う） ----------

// 点の ならびを (cx, cy) の まわりに a（ラジアン）だけ まわす（ctx.rotate を 使わない ため）
function spin(pts, a, cx = 0, cy = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map((p) => {
    const x = p[0] - cx;
    const y = p[1] - cy;
    const q = [cx + x * c - y * s, cy + x * s + y * c];
    return p.length > 2 ? [...q, p[2]] : q;
  });
}

// 左右 両方に 描く（fn(sd) の sd = 1 が 右がわ、-1 が 左がわ。点の x に sd を かけて 描く ので、ctx.scale の 鏡うつしと ちがい グラデーションも 同じ むきの 光に なる）
function bothYX(ctx, fn) {
  fn(1);
  fn(-1);
}

// 小さな 点を たくさん 1つの パスで 打つ（1こずつ fill すると おそい）。list = [[x, y, r], …]
function dotsAt(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// 線分を たくさん 1つの パスで 引く。list = [[[x0, y0], [x1, y1]], …]
function segsAt(ctx, list, color, width) {
  ctx.beginPath();
  for (const [a, b] of list) {
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// ---------- カメノテ ----------

// カメノテ（よこから。いわの われめから 大きさの ちがう 5こが かたまって 生える）:
// 1こは「あたま（頭状部）」と「え（柄部）」で できる。
// - あたま: よこに ひらたい おうぎ（カメの 手）。大きな 板 8まいが 1まいの おうぎに ならび、先は つめの ように とがる
//   （まんなかの 2まいが いちばん 高く、はしの 板ほど ひくく 外へ かたむく）。板は つるりと して ほそい そだつ すじが ある。
//   いろは はいみどり〜クリームべージュ。おうぎの ねもとを 小さな 板が わの ように かこむ（2だん）。
// - え: あたまと 同じ くらいの 長さの ふとい にくの え。こい はいちゃ〜オリーブぐろに こまかい つぶの うろこが びっしり。
// 比率（大きな 1こ）: あたまの 高さ 33・はば 31、え の 長さ 24・はば 14。
// - フジツボ（えが なく 火山の 形・てっぺんに あな）と ちがい、えの 上に 板の おうぎが のる
// - しょくぶつ（にんにく・アーティチョーク・花）に 見えない ように:
//   板を なんだんも つみかさねない（つみかさねた 花びらに 見えた）。大きな 板は 1だんの おうぎ だけ、小さな 板は ねもとの ほそい わ だけ。
//   えは 長く こく 見せて、うすい いろの あたまと はっきり わける（えが かくれると つぼみや きゅうこんに 見えた）。
//   あしは 1こ だけ、小さく こい ちゃいろで くるりと まいた くし（大きな ふさは 花の しべや はねかざりに 見えた）

// 1こ ぶん。ローカルの 座標は ねもと（われめの おく）が 0、上が −y。ang で かたむけ、s で 大きさ、face で おうぎの はばを かえる
// （face が 小さい ＝ すこし ななめから 見た ひらたい あたま。みんな 同じ はばだと はんこを おした ように 見える）
function gooseOne(ctx, { x, y, ang, s, seed, L = 24, face = 1, open = false }) {
  const rnd = seeded(seed);
  const c = Math.cos(ang);
  const sn = Math.sin(ang);
  const T = (lx, ly) => [x + s * (lx * c - ly * sn), y + s * (lx * sn + ly * c)];
  const TP = (pts) => pts.map((p) => (p.length > 2 ? [...T(p[0], p[1]), p[2]] : T(p[0], p[1])));
  const edge = 'rgba(34,30,22,0.9)';
  // え: ねもとは すこし ほそく、上へ ふとる。にくの えなので りんかくは すこし うねる
  const half = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const w = (6.6 + 2.2 * t + Math.sin(t * 7 + seed) * 0.35) * (0.88 + 0.12 * face);
    half.push([w, -t * (L + 2)]);
  }
  const stalk = TP([...half, ...half.slice().reverse().map(([w, ly]) => [-w * (0.95 + 0.05 * Math.sin(ly * 0.7)), ly])]);
  const [a0, a1] = [T(-8, -L / 2), T(8, -L / 2)];
  // こい オリーブぐろ（あたまの うすい いろと はっきり わける。かげの 絵でも えの 形は のこる）
  shape(ctx, stalk, lgrad(ctx, a0[0], a0[1], a1[0], a1[1], ['#6c6a52', '#4e4c3a', '#363426', '#24221a']), edge, 0.5);
  within(ctx, stalk, () => {
    // つぶの うろこ: こい かげの 点と、その 左上の あかるい 点（ひとつぶずつ もりあがって 見える）。ふぞろいに びっしり。
    // （つぶを 大きく すると 水玉もようの くきに 見えた。こまかく たくさん ＝ かみやすりの ざらざら）
    const dk = [];
    const lt = [];
    const n = Math.round(90 + L * 5 * s);
    for (let i = 0; i < n; i++) {
      const lx = (rnd() * 2 - 1) * 8.6;
      const ly = -rnd() * (L + 2);
      const r = (0.24 + rnd() * 0.3) * s;
      const [px, py] = T(lx, ly);
      dk.push([px + 0.22 * s, py + 0.26 * s, r]);
      lt.push([px - 0.18 * s, py - 0.22 * s, r * 0.62]);
    }
    dotsAt(ctx, dk, 'rgba(14,12,6,0.5)');
    dotsAt(ctx, lt, 'rgba(196,192,156,0.42)');
    // にくの まるみ（左が あかるく 右が くらい つつ）
    const [g0, g1] = [T(-8, 0), T(8, 0)];
    ctx.fillStyle = lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['rgba(255,250,220,0.14)', 'rgba(255,250,220,0)', 'rgba(0,0,0,0)', 'rgba(10,8,4,0.3)']);
    const [bx0, by0, bx1, by1] = bbox(stalk);
    ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    // ねもとは われめの やみへ しずむ（えの 下はしを 見せると 切った くきに 見えた）
    const [d0, d1] = [T(0, -9), T(0, -1)];
    ctx.fillStyle = lgrad(ctx, d0[0], d0[1], d1[0], d1[1], ['rgba(20,18,14,0)', 'rgba(20,18,14,0.95)']);
    ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
  });
  // あたま。y0 = 大きな 板の ねもと（小さな 板の わで かくれる）
  const y0 = -L - 3.6;
  // 大きな 板 8まい [ねもとの x, 先の x, 先の 高さ, ねもとの はば（半分）]。はしの 板から 描いて まんなかの 2まいを 手前に
  // （はしの 板は ひくく 外へ、まんなかは 高く まっすぐ ＝ ゆびを そろえた カメの 手。先の 高さも すこし ふぞろいに）
  const j = () => (rnd() - 0.5) * 1.4;
  const plates = [
    [-9.4, -15 + j(), -13.6 + j(), 6.8],
    [9.2, 14.6 + j(), -13 + j(), 6.8],
    [-7.2, -11.6 + j(), -18.6 + j(), 8],
    [7, 11.2 + j(), -18 + j(), 8],
    [-4.6, -7 + j(), -23 + j(), 8.8],
    [4.6, 6.8 + j(), -22.4 + j(), 8.8],
    [-1.8, -2.4, -26.4 + j() * 0.5, 9.4],
    [2.2, 3, -25.4 + j() * 0.5, 9.6],
  ].map(([bx, tx, ty, w]) => [bx * face, tx * face, ty, w * (0.8 + 0.2 * face)]);
  // おうぎの うらうち（板の すき間に 見える こい やわらかい ところ）。板の 先より 内がわ だけ
  const back = [T(-10.8 * face, y0 + 2)];
  for (const k of [0, 2, 4, 6, 7, 5, 3, 1]) {
    const [bx, tx, ty] = plates[k];
    back.push([...T(bx + (tx - bx) * 0.84, y0 + ty * 0.84), 1]);
  }
  back.push(T(10.8 * face, y0 + 2));
  shape(ctx, back, '#3a3628', null);
  const greenish = [['#8e957e', '#b2b59e', '#d2d0bc', '#e6e2d0'], ['#9a9884', '#bcb8a2', '#d8d0ba', '#ece4d0'], ['#868c78', '#a8ac96', '#c8c8b2', '#dedccc']];
  for (const [i, [bx, tx, ty, w]] of plates.entries()) {
    const tip = [tx, y0 + ty];
    const base = [bx, y0 + 1];
    const ax = tip[0] - base[0];
    const ay = tip[1] - base[1];
    const len = Math.hypot(ax, ay);
    const nx = -ay / len;
    const ny = ax / len;
    const P = (u, v) => [base[0] + ax * u + nx * w * v, base[1] + ay * u + ny * w * v];
    // つめの 形: ねもとが ひろく、先は とがる（まるい 先は 花びらに 見えた）
    // （よこの ふちを ふくらませると かさなった 花びら＝アーティチョークに 見えた。ふちは まっすぐな 三角で、となりの 板と ふちで くっつく）
    const loc = [[...P(0, -1), 1], P(0.5, -0.56), [...P(1, 0), 1], P(0.5, 0.56), [...P(0, 1), 1], P(-0.06, 0)];
    const pts = TP(loc);
    const [q0, q1] = [T(...P(0, 0)), T(...P(1, 0))];
    shape(ctx, pts, lgrad(ctx, q0[0], q0[1], q1[0], q1[1], greenish[(i + seed) % 3]), edge, 0.38);
    within(ctx, pts, () => {
      // そだつ すじ: むかしの ねもとの ふち ＝ ねもとと へいこうな ほそい すじ（先から ねもとへ だんだん 間かくが ひろい）
      ctx.beginPath();
      // （太い すじを すこし だけ 引くと 葉の すじに 見えた。ほそく うすい すじを こまかく）
      for (let u = 0.9; u > 0.08; u -= 0.075 + u * 0.03) {
        const e = 1.05 - u * 0.75;
        trace(ctx, TP([P(u, -e), P(u - 0.02, 0), P(u, e)]), false);
      }
      ctx.strokeStyle = 'rgba(80,76,56,0.17)';
      ctx.lineWidth = 0.22 * s;
      ctx.stroke();
      // 右の ふちに うすい かげ（ひらたい 板の あつみ）。ふちの 光の すじは 入れない（つやの ある 花びらや 葉に 見えた）
      stroke(ctx, TP([P(0.05, 0.94), P(0.5, 0.7), P(0.9, 0.2)]), 'rgba(40,36,24,0.18)', 1.1 * s);
    });
  }
  // てっぺんの すき間（まんなかの 2まいの あいだ）
  // （あしを 出す 1こ だけ すき間を ひらく。みんなに ひらくと 黒い とげの もように 見えた）
  if (open) shape(ctx, TP([[0.5, y0 - 24.6], [1.3, y0 - 19], [0.5, y0 - 14.5], [-0.3, y0 - 19]]), 'rgba(30,26,18,0.85)', null);
  else stroke(ctx, TP([[0.5, y0 - 24], [0.4, y0 - 18]]), 'rgba(30,26,18,0.6)', 0.5 * s);
  // ねもとの 小さな 板の わ（3だん。上の だんが すこし 大きい。1まいずつ 大きさ・むき・いろを すこし かえる）。
  // わの はばは おうぎの ねもとと えの はば まで（外へ はみだすと レースの えりや 花の がくに 見えた）
  for (const row of [
    { y: y0 + 2.6, n: 11, w: 18.6, h: 3.4, r: 1.6 },
    { y: y0 + 4.9, n: 12, w: 17.6, h: 3, r: 1.45 },
    { y: y0 + 7, n: 11, w: 16.4, h: 2.6, r: 1.35 },
  ]) {
    for (let i = 0; i < row.n; i++) {
      const f = i / (row.n - 1);
      const lx = (-row.w * 0.5 + row.w * f + (rnd() - 0.5) * 0.6) * face;
      const h = row.h * (0.8 + rnd() * 0.4) * (1 - Math.abs(f - 0.5) * 0.4);
      const r = row.r * (0.85 + rnd() * 0.3) * (0.75 + 0.25 * face);
      const ly = row.y + Math.abs(f - 0.5) * 1.2;
      const tilt = (f - 0.5) * 0.7 + (rnd() - 0.5) * 0.25;
      const sc = spin([[0, -h, 1], [r * 0.9, -h * 0.4], [r, 0.6], [0, 1.2], [-r, 0.6], [-r * 0.9, -h * 0.4]], tilt).map(([px, py, k]) => (k ? [px + lx, py + ly, 1] : [px + lx, py + ly]));
      // （小さな 板は 1まいずつ グラデーションに せず、3しょくで ぬりわける ＝ はやく 描く ため）
      shape(ctx, TP(sc), ['#aaa892', '#989682', '#bab6a0'][(i + Math.round(rnd() * 2)) % 3], edge, 0.4);
    }
  }
  return { T, y0 };
}

// まんきゃく（あし）: 1この てっぺんの すき間から 小さく 出した、こい ちゃいろの くるりと まいた くし。
// 5本の あしが みんな 同じ がわへ まがり、先が 内がわへ まるまる（えさを かきこむ まるめた 手）。毛は まがりの 内がわ だけ。
// （大きく ひろげた ふさは はねかざり・ヤシの 葉・花に 見えた ので、あたまの 3ぶんの 1 くらいの 長さに おさえる）
function cirri(ctx, cx, cy, seed, scale = 1, tilt = 0) {
  const rnd = seeded(seed);
  const legs = [];
  for (let k = 0; k < 5; k++) {
    const f = k / 4;
    let ang = -PI * 0.7 + f * PI * 0.42 + tilt + (rnd() - 0.5) * 0.06;
    let x = cx + (f - 0.5) * 1.6 * scale;
    let y = cy;
    const pts = [[x, y]];
    const len = (8.5 + Math.sin(f * PI) * 3 + rnd() * 1.5) * scale;
    const n = 10;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      ang += 0.06 + t * t * 0.62;
      const st = (len / n) * (1 - t * 0.35);
      x += Math.cos(ang) * st;
      y += Math.sin(ang) * st;
      pts.push([x, y]);
    }
    legs.push(pts);
  }
  const hairs = [];
  const bodies = [];
  for (const pts of legs) {
    const A = snake(pts, [1.1 * scale, 0.9 * scale, 0.6 * scale, 0.25 * scale], 18);
    bodies.push([pts, A]);
    for (let i = 3; i < 17; i++) {
      const [ox, oy] = A.c[i];
      const [qx, qy] = A.c[i + 1];
      const l = Math.hypot(qx - ox, qy - oy) || 1;
      const ux = (qx - ox) / l;
      const uy = (qy - oy) / l;
      const w = A.wAt(i / 17) * 0.5;
      const hl = 1.6 * scale * (1 - i / 26);
      const px = ox - uy * w;
      const py = oy + ux * w;
      hairs.push([[px, py], [px - uy * hl + ux * hl * 0.4, py + ux * hl + uy * hl * 0.4]]);
    }
  }
  segsAt(ctx, hairs, 'rgba(60,36,20,0.7)', 0.28);
  for (const [, A] of bodies) {
    shape(ctx, A.outline, '#4a2e1a', 'rgba(24,14,8,0.8)', 0.3);
    stroke(ctx, A.up.slice(1, 14), 'rgba(196,150,104,0.5)', 0.35);
  }
}

const gooseneckBarnacle = {
  group: 'barnacle', level: 2, similar: ['barnacle'],
  box: [-49, -19, 47, 51],
  draw(ctx) {
    // いわ: はいいろの ひくい 2まいの へり（おくの へりと 手前の へり）と、その あいだの くらく ほそい われめ。
    // えは われめの やみに しずみ、手前の へりが ねもとを かくす。いわは カメノテの むれの はば だけ（ひろい いわは かげで おぼんに 見えた）
    const back = [[-48, 47, 1], [-46, 43.4], [-36, 41], [-22, 39.6], [-10, 38.6], [6, 39], [22, 38.4], [34, 40.4], [45, 42.6], [48, 47, 1]];
    shape(ctx, back, vgrad(ctx, 38, 47, ['#aeaba4', '#97948c', '#827f77']), 'rgba(70,66,58,0.6)', 0.5);
    sprinkle(ctx, back, 40, 0.5, 'rgba(40,36,30,0.35)', 9106);
    const crack = [[-45, 44, 1], [-30, 42], [-16, 40.8], [-2, 41.4], [10, 40.6], [26, 41], [44, 43, 1], [28, 45.6], [8, 46.6], [-8, 46.4], [-28, 45.8]];
    shape(ctx, crack, vgrad(ctx, 40, 47, ['#46423a', '#26231e', '#181612']), null);
    // 5こ（おく → 手前）。ねもとを われめに よせ、大きさ・え の 長さ・おうぎの はばを ふぞろいに。
    // あたまは 上と すこし 外を むく（なみの くる ほう）。あたまどうしは すき間を あけ、1こずつの 手の 形と えが 見える ように
    gooseOne(ctx, { x: 40, y: 45.6, ang: 0.08, s: 0.46, seed: 9108, L: 9, face: 0.84 });
    gooseOne(ctx, { x: -40, y: 45.6, ang: -0.1, s: 0.5, seed: 9104, L: 10, face: 0.86 });
    gooseOne(ctx, { x: 15, y: 46.4, ang: 0.4, s: 0.8, seed: 9101, L: 27, face: 0.92 });
    gooseOne(ctx, { x: -15, y: 46.4, ang: -0.42, s: 0.78, seed: 9102, L: 25, face: 0.9 });
    const main = gooseOne(ctx, { x: 0, y: 47.4, ang: 0.02, s: 1.06, seed: 9103, L: 30, face: 1, open: true });
    // 手前の いわの へり（ひくく うすい。えの ねもとに かぶさる）
    const lip = [[-46, 50.6, 1], [-45, 47.4], [-41, 45.2], [-26, 44.2], [-12, 43.4], [0, 44.2], [12, 43.4], [26, 44.2], [39, 44.8], [45, 46.4], [47, 50.6, 1]];
    shape(ctx, lip, vgrad(ctx, 44, 48, ['#aaa79f', '#928f87']), 'rgba(70,66,58,0.6)', 0.5);
    sprinkle(ctx, lip, 34, 0.45, 'rgba(40,36,30,0.35)', 9107);
    sprinkle(ctx, lip, 20, 0.4, 'rgba(230,226,218,0.4)', 9110);
    // まんなかの 1こが てっぺんの すき間から 小さく あしを 出す
    const [tx, ty] = main.T(0.5, main.y0 - 21);
    cirri(ctx, tx, ty, 9105, 1.05, 0.2);
  },
};

// ---------- ウチワエビ ----------

// ふちの のこぎりの 歯: pts の 線（まがって いても よい）に そって n本、外がわ（進む むきの 右手、side = -1 で 左手）へ とがる 歯を、
// すきまを あけて ならべる。fwd = 歯の 先が 線の はじまりの ほうへ かたむく 量（前むきの 歯）。
// 歯は 平たい 三角で すきまを あける（くっついた 細い とげは ファスナーに 見える）。
// taper = うしろの 歯ほど 小さく する 量、sharp = 歯の ねもとも かどに する（まるめると パイの ふちの ような まるい 波に 見えた）
function saw(pts, n, len, fwd = 0.5, side = 1, taper = 0, sharp = false) {
  const R = resample(pts, n * 6 + 1);
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = R[i * 6 + 1];
    const p1 = R[i * 6 + 4];
    const q = R[i * 6 + 6];
    const dx = q[0] - R[i * 6][0];
    const dy = q[1] - R[i * 6][1];
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L;
    const uy = dy / L;
    const k = len * (0.85 + 0.3 * Math.sin(i * 2.3 + 1)) * (1 - (taper * i) / Math.max(1, n - 1));
    const c = sharp ? [1] : [];
    out.push([...p0, ...c], [p0[0] - uy * side * k - ux * k * fwd, p0[1] + ux * side * k - uy * k * fwd, 1], [...p1, ...c]);
  }
  return out;
}

// ウチワエビ（上から・あたまが 上）: しょっかくの 板と こうらを あわせた 形が まるい うちわ、おなかと おが みじかい え（柄）。
// こうらは ひらたく まるい（はば 116・長さ 72。よこは まるく ふくらみ、うしろの かどは まるい）。
// 2本めの しょっかくは むちでは なく、ひらたく はば広い 板（左右 1まいずつ。外と 前へ ひろがり、2まいの 前の ふちで こうらの はばの 9わり）。
// 板の 前と 外の ふちに ひらたい 歯。1本めの しょっかくは 板の あいだの みじかい ひげ。めは こうらの 前の ふちの くぼみに ある 小さな 玉。
// こうらの よこは 前から 4ぶんの 1に ふかい きれこみ、その うしろに 前むきの 小さな 歯が 11本（まわりに みじかい 毛）。
// おなかは こうらの はばの 7わり、ひらたい 5ふし ＋ みじかい おうぎの お。あしは こうらの 下で、先が すこし 見える だけ。はさみは ない。
// 色は あかちゃいろ〜オレンジちゃいろに こまかい こい 点、あかるい つぶの うね。
// - イセエビ（よこから・むちの ような 太い しょっかく）・シャコ（ほそながい からだ・かまの 前あし）と ちがう
// - カニ・カブトガニ・虫に 見えない ように: こうらの うしろに エビの おなか（ふしが よこに ならぶ）と おうぎの おを はっきり、
//   あしは ほとんど 出さない（あしを よこに ひろげると カニや 虫に 見える）
// - しょっかくの 板を 小さく 立てて ふかい 切れこみを 入れると カニの はさみに、前を せまく すると ふつうの エビや ゴキブリの 形に 見えた
const slipperLobster = {
  group: 'shrimp', level: 3, similar: ['lobster', 'mantisshrimp', 'prawn'],
  box: [-62, -86, 62, 86],
  draw(ctx) {
    const edge = '#3a140a';
    // （むらの ない オレンジは ゆでた エビの 料理に 見えた。生きて いる ときの くすんだ あかちゃいろに、こい まだらを のせる）
    const tone = ['#d8a07a', '#a8623a', '#70381c', '#44200e'];
    const pale = 'rgba(250,214,170,0.75)';
    const rnd = seeded(9201);
    const flipAll = (pts, sd) => pts.map((p) => (p.length > 2 ? [p[0] * sd, p[1], p[2]] : [p[0] * sd, p[1]]));
    // あしの 先（こうらの 下から すこし だけ。左右 3本ずつ、うしろむき）
    for (const sd of [-1, 1]) {
      for (const [y, l] of [[-4, 7], [5, 8], [13, 6]]) {
        const a = [sd * 54, y];
        const b = [sd * (59 + l * 0.4), y + l];
        shape(ctx, [[a[0] - 1.6, a[1]], [b[0], b[1], 1], [a[0] + 1.6, a[1]]], '#c87a46', edge, 0.4);
      }
    }
    // お（おうぎ）: まんなかの 板と 左右 2まいずつの ひれ。うしろの ふちは うすく すける
    const fans = [
      [[-8, 64], [-30, 70], [-35, 78], [-27, 85], [-14, 83], [-6, 74]],
      [[8, 64], [30, 70], [35, 78], [27, 85], [14, 83], [6, 74]],
      [[-10, 64], [-18, 72], [-17, 82], [-8, 86], [-2, 78]],
      [[10, 64], [18, 72], [17, 82], [8, 86], [2, 78]],
      [[-9, 62], [-11, 74], [-7, 84], [0, 86], [7, 84], [11, 74], [9, 62]],
    ];
    // おの ふちの みじかい 毛（エビの おの しるし。虫の はねや からに ない）
    const fh = [];
    for (const f of fans) {
      const R = resample(f.slice(2, -1), 18);
      for (let i = 0; i < R.length; i++) {
        const [x, y] = R[i];
        fh.push([[x, y], [x + (x > 0 ? 0.6 : -0.6) * (i % 2 ? 1 : 0.4), y + 2.4 + (i % 3) * 0.5]]);
      }
    }
    segsAt(ctx, fh, 'rgba(130,70,40,0.55)', 0.35);
    for (const f of fans) shape(ctx, f, lgrad(ctx, 0, 62, 0, 86, ['#b8683a', '#a65e34', 'rgba(214,156,112,0.75)']), edge, 0.45);
    for (const f of fans) within(ctx, f, () => {
      const [x0, y0, x1, y1] = bbox(f);
      for (let k = 0; k < 6; k++) stroke(ctx, [[(x0 + x1) / 2, y0], [x0 + ((x1 - x0) * (k + 0.5)) / 6, y1]], 'rgba(90,36,14,0.22)', 0.35, false);
      stroke(ctx, f.slice(2, -1), 'rgba(255,236,210,0.5)', 1.4); // うしろの ふちの すける ところ
    });
    // おなか: 5ふし（うしろへ すこし せまく）。こうらの はばの 7わり（せまいと ふつうの エビの しっぽに 見えた）。ふしの よこは とがった ひれ（側板）
    const segs = [];
    const ys = [15, 26, 36, 45, 54, 63];
    const hw = [40, 39, 37, 34, 29, 22];
    for (let i = 0; i < 5; i++) {
      const y0 = ys[i];
      const y1 = ys[i + 1];
      const w0 = hw[i];
      const w1 = hw[i + 1];
      segs.push([[-w0 + 3, y0], [w0 - 3, y0], [w0 + 1, y0 + 2], [w0 + 2.6, y1 - 1, 1], [w1 + 1, y1 + 1], [w1 - 2, y1 + 1.6], [-w1 + 2, y1 + 1.6], [-w1 - 1, y1 + 1], [-w0 - 2.6, y1 - 1, 1], [-w0 - 1, y0 + 2]]);
    }
    for (const seg of segs.slice().reverse()) {
      shape(ctx, seg, rgrad(ctx, -14, ys[0], 70, tone), edge, 0.5);
      within(ctx, seg, () => {
        const [x0, y0, x1, y1] = bbox(seg);
        // ふしの 前の ふちの みぞ・まんなかの うね・よこの ひれの さかい
        stroke(ctx, [[x0 + 4, y0 + 3], [0, y0 + 4.4], [x1 - 4, y0 + 3]], 'rgba(70,24,8,0.4)', 0.7);
        stroke(ctx, [[x0 + 5, y0 + 4.6], [0, y0 + 6], [x1 - 5, y0 + 4.6]], pale, 0.8);
        for (const sd of [-1, 1]) stroke(ctx, [[sd * (x1 - 8), y0 + 3], [sd * (x1 - 9), y1 - 1]], 'rgba(70,24,8,0.35)', 0.6, false);
        // つぶの うね（あかるい つぶ）
        const g = [];
        for (let k = 0; k < 24; k++) g.push([x0 + 5 + rnd() * (x1 - x0 - 10), y0 + 6 + rnd() * (y1 - y0 - 7), 0.45 + rnd() * 0.5]);
        dotsAt(ctx, g, 'rgba(250,210,166,0.6)');
        ctx.fillStyle = vgrad(ctx, y0, y1, ['rgba(255,240,220,0.12)', 'rgba(0,0,0,0)', 'rgba(60,20,6,0.22)']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      });
    }
    // こうら（右半分を 描いて 左へ うつす）: 前の ふち（めの くぼみ）→ 前の かど → 前の 歯 2本 → ふかい きれこみ →
    // まるく ふくらむ よこに 前むきの 小さな 歯 11本 → まるい うしろの かど
    // めの くぼみは まんなかから はなす（まんなかに よせた 2つの くろい 玉は かおに 見える）
    // 前の かどは はばひろく（せまいと しょっかくの 板との あいだが くびれて、耳の ある あたまに 見えた）
    const front = [[0, -45], [8, -46.4], [12, -49, 1], [17, -48.6], [19, -46.6, 1], [27, -47.6], [35, -50.4, 1], [38.6, -48]];
    // ふかい V の きれこみは 前から 3ぶんの 1 ほど うしろ。その うしろの 歯は 前と 外へ むく するどい 三角で、うしろほど すこし 小さい
    const pre = saw([[38.6, -48], [41.4, -41], [43.2, -33.6]], 2, 4.2, 0.7, 1, 0, true);
    const notch = [[43.2, -33.6], [44, -31.6, 1], [35, -28.4, 1], [45.6, -25, 1]];
    const side = [[45.6, -25], [49.4, -16], [51.4, -6], [51.8, 2], [50.4, 8]];
    const post = saw(side, 11, 5, 0.6, 1, 0.35, true);
    const rear = [[50.4, 8], [47.6, 13.4], [41.4, 16.8], [30, 18.8], [14, 19.4], [0, 19]];
    const half = [...front, ...pre, ...notch, ...post, ...rear].map((p) => (p.length > 2 ? [p[0] * 1.14, p[1], p[2]] : [p[0] * 1.14, p[1]]));
    const cara = [...half, ...flipAll(half.slice(1, -1).reverse(), -1)];
    // ふちの みじかい 毛（こうらの 下から すこし 出る。こい ちゃいろ）
    const hairs = [];
    const R = resample(side.concat(rear.slice(1, 3)).map(([x, y]) => [x * 1.14, y]), 60);
    for (const sd of [-1, 1]) for (let i = 0; i < R.length; i++) {
      const [x, y] = R[i];
      const ox = x * sd;
      hairs.push([[ox, y], [ox + sd * 1.8, y + 0.8 + (i % 3) * 0.3]]);
    }
    segsAt(ctx, hairs, 'rgba(110,52,24,0.6)', 0.35);
    shape(ctx, cara, rgrad(ctx, -18, -30, 90, tone), edge, 0.6);
    within(ctx, cara, () => {
      // うね: まんなかの すじ と、きれこみから うしろへ のびる よこの うね（えらの 上）。あかるい つぶが うねに あつまる
      const ridges = [
        [[0, -42], [0, -20], [0, 0], [0, 14]],
        [[-22, -30], [-17, -16], [-13, 0], [-11, 14]],
        [[22, -30], [17, -16], [13, 0], [11, 14]],
        [[-38, -28], [-46, -12], [-49, 4]],
        [[38, -28], [46, -12], [49, 4]],
      ];
      for (const r of ridges) {
        stroke(ctx, r.map(([x, y]) => [x + 1, y + 1]), 'rgba(70,24,8,0.25)', 3.4);
        stroke(ctx, r, 'rgba(240,170,120,0.35)', 2.4);
        dotsAt(ctx, resample(r, 14).map(([x, y]) => [x + (rnd() - 0.5) * 2, y + (rnd() - 0.5) * 2, 0.6 + rnd() * 0.5]), pale);
      }
      // くびの みぞ（きれこみから まんなかへ。こうらの 前と うしろの さかい）
      for (const sd of [-1, 1]) stroke(ctx, [[sd * 40, -29], [sd * 26, -32], [sd * 10, -30], [0, -28.4]], 'rgba(70,24,8,0.45)', 0.9);
      // こまかい こい 点（ふぞろい）と あかるい つぶ
      const dk = [];
      const lt = [];
      for (let k = 0; k < 340; k++) {
        dk.push([(rnd() * 2 - 1) * 58, -50 + rnd() * 70, 0.3 + rnd() * 0.45]);
        lt.push([(rnd() * 2 - 1) * 58, -50 + rnd() * 70, 0.3 + rnd() * 0.35]);
      }
      dotsAt(ctx, dk, 'rgba(80,24,8,0.45)');
      dotsAt(ctx, lt, 'rgba(252,220,180,0.45)');
      // こい ちゃいろの まだら（大きさ・形 ふぞろい。左右 対称に しない）
      for (let k = 0; k < 14; k++) {
        const x = (rnd() * 2 - 1) * 46;
        const y = -44 + rnd() * 58;
        const r = 2.4 + rnd() * 4.6;
        oval(ctx, x, y, r * (1.1 + rnd() * 0.8), r, `rgba(74,30,14,${(0.1 + rnd() * 0.1).toFixed(2)})`, null, 0, rnd() * PI);
      }
      // ふちは すこし あかるく うすい（ひらたい いたの へり）
      shape(ctx, cara, null, 'rgba(250,206,160,0.35)', 3);
    });
    volume(ctx, cara, { dark: 0.14, wide: 4, light: 0.1 });
    gloss(ctx, cara, -16, -26, 26, 0.16);
    // 1本めの しょっかく（みじかい ひげ 2本ずつ。先が 2つに 分かれる）
    for (const sd of [-1, 1]) {
      stroke(ctx, [[sd * 2.4, -45], [sd * 3.4, -56], [sd * 3, -64]], '#b8683a', 1.6);
      stroke(ctx, [[sd * 3, -64], [sd * 2.2, -71]], '#a85a30', 0.7, false);
      stroke(ctx, [[sd * 3, -64], [sd * 5, -70]], '#a85a30', 0.7, false);
    }
    // 2本めの しょっかく（ひらたい 板）: つけねの ふし（はばひろい 帯）＋ 先の 大きな 板（はばひろい へら。前と 外の ふちに ひらたい 歯）。左右 対称
    bothYX(ctx, (sd) => {
      const P = (pts) => flipAll(pts, sd);
      // （つけねの ふしの 外に とげを 出すと はさみの ゆびに 見えた。板の うしろに かくれる 大きさに）
      // うしろの ふちは こうらの 前の ふちの 下に もぐる（すきまが あくと かげで 白い すじが 出た）
      const basal = P([[6, -45.6], [11, -47], [20, -47.2], [30, -47], [39, -48.6], [41, -55], [28, -57], [16, -57], [6, -55]]);
      shape(ctx, basal, rgrad(ctx, 8 * sd, -58, 40, tone), edge, 0.5);
      // 先の 板: うちがわは まんなかの ひげの すぐ 外、前の ふちは ゆるく まるく 外へ ひろがり、外の かどは こうらの よこと ほぼ 同じ はば
      // 外の ふちは うしろへ ななめに ひろがる（まっすぐ 立てると 四角い 手や ボクシングの グローブに 見えた）
      // 板の うしろの 外の かどは こうらの 前の かどに かさなる（あいだが くびれると 耳の ある あたまに 見えた）
      const rim = [[7, -81], [22, -84], [36, -81.6], [47, -75.6], [54, -66.6], [57, -56]];
      const plate = P([[5.4, -56], [22, -55.6], [36, -53], [46, -49.4], [53, -49.6], ...saw(rim.slice().reverse(), 8, 3.4, 0.2, -1), [7, -81], [5.6, -78.6], [4.6, -72], [4.2, -63]]);
      shape(ctx, plate, rgrad(ctx, 12 * sd, -72, 46, tone), edge, 0.55);
      within(ctx, plate, () => {
        // まんなかの ひくい うね と つぶ。ふちは うすく あかるい
        stroke(ctx, P([[9, -61], [22, -68], [40, -66]]), 'rgba(240,170,120,0.45)', 2.4);
        stroke(ctx, P([[10, -63], [23, -70], [41, -68]]), 'rgba(80,28,10,0.22)', 1.2);
        const g = [];
        for (let k = 0; k < 30; k++) g.push([(8 + rnd() * 46) * sd, -59 - rnd() * 21, 0.4 + rnd() * 0.5]);
        dotsAt(ctx, g, pale);
        shape(ctx, plate, null, 'rgba(250,206,160,0.3)', 2.6);
        shape(ctx, plate, null, 'rgba(60,20,6,0.2)', 1.2);
      });
      within(ctx, basal, () => dotsAt(ctx, P([[12, -52], [20, -53], [28, -54], [36, -55]]).map(([x, y]) => [x, y, 0.6]), pale));
      // め: こうらの 前の ふちの くぼみに 小さな くろい 玉
      disc(ctx, 16.6 * sd, -48.6, 1.9, '#3a160a', edge, 0.3);
      disc(ctx, 16.6 * sd - 0.5, -49.2, 0.4, 'rgba(255,230,200,0.4)');
    });
  },
};

// ---------- アオリイカ ----------

// アオリイカ（上から・胴の 先が 左。スルメイカと 同じ むき）: ひれが 胴の 前の はしから 先まで ぜんぶに つき（胴の 9わり いじょう）、
// 胴の まんなかより すこし うしろで いちばん ひろい。上から 見ると たまごがた（はばは 長さの 3ぶんの 2）。ひれの ふちは なめらかで すける。
// 比率: 胴の 長さ 104・はば 36（3ばい）、ひれを 入れた はば 70。あたまは みじかく、目が 大きい（まわりが エメラルドの みどりに ひかる）。
// からだは すきとおった うすい ちゃいろ〜オリーブに、あかちゃいろと こげちゃの こまかい 色の 点。オスは ひれの つけねに 白い みじかい てんせんと 胴に 白い 点。
// うでは 8本（中くらいの 長さ）と ながい 2本（先に きゅうばんの ある ふくらみ）。
// - スルメイカ（ほそい つつ・先だけ ひしがたの ひれ）、コウイカ（すけない 胴に 白い 波の しま・ひれは ほそい ひだ・先に とげ）と ちがう。
//   すけて 見える ように、ひれは うすく ぬって 紙の 白を すかし、胴も ふちを うすく する（こい 1色で ぬると コウイカに 見える）
const bigfinReefSquid = {
  group: 'cephalopod', level: 2, similar: ['cuttlefish', 'squid', 'spearSquid'],
  box: [-96, -38, 120, 38],
  draw(ctx) {
    const edge = 'rgba(96,62,36,0.85)';
    const rnd = seeded(9301);
    const skin = ['#d8bc98', '#b08a62', '#6e5034'];
    // ながい うで 2本（先の ふくらみに きゅうばん）: 8本の うでの あいだを とおって その 先へ のびる。左右で まがりを かえる
    for (const [sp, cl] of [
      [[[32, -2], [58, -1.4], [84, -4.6], [104, -7.6]], [[103, -7.4], [110, -9.6], [119, -9, 1], [111, -5.6], [104, -5.2]]],
      [[[32, 1], [56, 2], [80, 0.8], [101, 4.6]], [[100, 3.4], [107, 3], [117, 6, 1], [108, 8.2], [100, 6.6]]],
    ]) {
      const T = snake(sp, [2, 1.5, 1.2, 1.2], 24);
      shape(ctx, T.outline, 'rgba(206,170,134,0.9)', edge, 0.35);
      fill3d(ctx, cl, skin, edge, 0.4);
      const [x0, y0] = cl[0];
      const [x1, y1] = cl[2];
      dotsAt(ctx, [0.2, 0.36, 0.52, 0.68, 0.84].map((t, k) => [x0 + (x1 - x0) * t, y0 + 1.2 + (y1 - y0) * t + (k % 2 ? 0.6 : -0.4), 0.6]), 'rgba(250,236,220,0.9)');
    }
    // うで 8本（外がわ → まんなか）: たばねた ように よせ、1本ずつ 長さと ゆるい まがりを かえる
    // （同じ 長さの まっすぐな うでを 左右 対称に ひろげると ほうきや 筆に 見えた）。すこし すける ちゃいろで、先へ とがる。うらの きゅうばんが 点で 見える
    const arms = [
      [[[30, -8.4], [48.6, -11.6], [65.7, -13.2], [79.6, -16]], [5.8, 4.2, 1.9, 0.6]],
      [[[30, 8.6], [47, 11.2], [62.6, 14.2], [75, 14.8]], [5.8, 4.2, 1.9, 0.6]],
      [[[31.6, -5.8], [51.7, -7.8], [71.8, -8], [88.9, -10.4]], [5.4, 4, 1.8, 0.6]],
      [[[31.6, 6.2], [50.2, 8.6], [68.8, 9.8], [82.7, 12.6]], [5.4, 4, 1.8, 0.6]],
      [[[33.1, -3.2], [54.8, -3.6], [75, -5.6], [92, -4.8]], [5.2, 3.8, 1.7, 0.6]],
      [[[33.1, 3.8], [53.2, 5.2], [71.8, 7.4], [87.3, 7]], [5.2, 3.8, 1.7, 0.6]],
      [[[33.1, -1], [53.2, -0.6], [70.3, 0.6], [82.7, 2.8]], [5, 3.6, 1.6, 0.6]],
      [[[33.1, 1.4], [54.8, 2.4], [76.5, 2.6], [93.6, 5.2]], [5, 3.6, 1.6, 0.6]],
    ];
    for (const [spine, w] of arms) {
      const A = snake(spine, w, 24);
      shape(ctx, A.outline, lgrad(ctx, spine[0][0], 0, spine[3][0], 0, ['rgba(196,160,122,0.95)', 'rgba(204,170,134,0.88)', 'rgba(214,184,150,0.82)']), edge, 0.35);
      within(ctx, A.outline, () => {
        stroke(ctx, A.down, 'rgba(90,56,30,0.25)', 1.2);
        dotsAt(ctx, A.c.slice(3, 20).filter((_, i) => i % 2 === 0).map(([x, y], i) => [x, y + 0.6, 0.45 - i * 0.02]), 'rgba(250,238,222,0.8)');
      });
    }
    // ひれ（えんぺら）: 胴の 前の はしから 先まで。すける うすい ちゃいろ（紙の 白が すける）
    // （うしろの はしを まるく すると コウイカや ヒラメ・葉っぱに 見えた。ひれは うしろで あわさって すこし とがる）
    const finHalf = [[-96, 0], [-91, -4.4], [-82, -13], [-66, -25.6], [-46, -33.6], [-24, -34.4], [-6, -30], [8, -23], [16, -15.6], [18, -11], [16, 0]];
    const fins = mirrorY(finHalf);
    // （うすすぎると カードで ひれが 白く とんで、葉巻に うすい かげが ついた ように 見えた。あたたかい オリーブベージュで、
    //   りんかくも すこし こく して たまごがたの 外形を 見せる）
    shape(ctx, fins, rgrad(ctx, -36, -10, 60, ['rgba(204,182,140,0.6)', 'rgba(188,162,120,0.52)', 'rgba(168,140,100,0.5)']), 'rgba(98,66,36,0.85)', 0.6);
    within(ctx, fins, () => {
      // ひれの ふちは すこし うすく すける（あかるい 帯）。こまかい すじ
      shape(ctx, fins, null, 'rgba(255,248,236,0.28)', 3);
      bothY(ctx, () => {
        const lines = [];
        for (let k = 0; k < 34; k++) {
          const x = -82 + k * 2.9;
          lines.push([[x, -13], [x - 2.2, -36]]);
        }
        segsAt(ctx, lines, 'rgba(120,84,50,0.12)', 0.35);
      });
      // 色の 点（ひれにも ちらばる。小さく うすい）
      const fd = [];
      for (let k = 0; k < 260; k++) fd.push([-86 + rnd() * 104, (rnd() * 2 - 1) * 34, 0.25 + rnd() * 0.5]);
      dotsAt(ctx, fd, 'rgba(132,56,30,0.5)');
    });
    // あたまと 目
    const head = mirrorY([[16, 0], [17, -8], [22, -12.4], [28, -12.6], [33, -9.6], [35, 0]]);
    shape(ctx, head, rgrad(ctx, 22, -8, 22, ['rgba(214,186,150,0.95)', 'rgba(184,150,112,0.92)', 'rgba(150,116,82,0.95)']), edge, 0.5);
    sprinkle(ctx, head, 70, 0.4, 'rgba(130,56,30,0.5)', 9302);
    // 胴: たまごの ような だ円（前の ふちは まっすぐ ぎみ）。中の ほね（すきとおった 板）が うすく すける
    // （胴は ひれより こく して、すける ひれの まんなかに ほそながい つつが 見える ように ＝ イカの 胴。先は とがる）
    const mantle = mirrorY([[-91, 0], [-84, -4.6], [-68, -10.6], [-46, -15], [-22, -16.6], [0, -15.6], [14, -13.4], [19.6, -11], [21, 0]]);
    shape(ctx, mantle, rgrad(ctx, -30, -8, 70, ['rgba(186,144,100,0.9)', 'rgba(150,108,70,0.88)', 'rgba(112,78,48,0.9)']), edge, 0.6);
    within(ctx, mantle, () => {
      // ふちは うすく すける（まんなかが こい）
      shape(ctx, mantle, null, 'rgba(250,240,226,0.4)', 4.6);
      // 中の ほね（ほそながい 葉の 形）と 内ぞうの かげ
      shape(ctx, [[-80, 0], [-50, -4.6], [-10, -6.6], [16, -5], [19, 0], [16, 5], [-10, 6.6], [-50, 4.6]], 'rgba(120,86,52,0.18)', null);
      stroke(ctx, [[-78, 0], [18, 0]], 'rgba(240,226,200,0.35)', 1);
      // 色の 点: あかちゃいろ（大小）と こげちゃ。まんなかほど 多い
      const red = [];
      const brown = [];
      for (let k = 0; k < 520; k++) {
        const x = -84 + rnd() * 104;
        const y = (rnd() + rnd() - 1) * 18;
        (k % 3 ? red : brown).push([x, y, 0.3 + rnd() * rnd() * 1.1]);
      }
      dotsAt(ctx, red, 'rgba(150,54,28,0.5)');
      dotsAt(ctx, brown, 'rgba(70,40,20,0.5)');
      // にじいろの てり（あおみどりに うすく ひかる ところ）
      ctx.fillStyle = rgrad(ctx, -30, -8, 26, ['rgba(150,214,200,0.22)', 'rgba(150,214,200,0)']);
      ctx.fillRect(-60, -20, 60, 30);
      // オスの 白い 点（胴の 上に ふぞろいに）
      const wh = [];
      for (let k = 0; k < 26; k++) wh.push([-76 + rnd() * 88, (rnd() * 2 - 1) * 13, 0.5 + rnd() * 0.7]);
      dotsAt(ctx, wh, 'rgba(255,252,244,0.75)');
    });
    // オスの 白い てんせん（ひれの つけねに そって）: 長さ・間かく・高さが ふぞろいで、ところどころ 点 だけ、ところどころ とぎれる
    // （同じ 長さの 線を 同じ 間かくで ならべると 道路の 線に 見えた）。左右で ちがう ならび
    for (const sd of [-1, 1]) {
      const dash = [];
      const dot = [];
      let x = -76 + rnd() * 3;
      while (x < 12) {
        const r = rnd();
        const yy = (z) => sd * (mantleHalfY(z) + 1.2) + (rnd() - 0.5) * 0.8;
        if (r < 0.28) {
          dot.push([x, yy(x), 0.6 + rnd() * 0.35]);
          x += 1.6 + rnd() * 2.6;
        } else if (r < 0.4) {
          x += 5 + rnd() * 4; // とぎれ
        } else {
          const l = 1.4 + rnd() * rnd() * 6;
          dash.push([[x, yy(x)], [x + l, yy(x + l)]]);
          x += l + 1.2 + rnd() * 3.4;
        }
      }
      segsAt(ctx, dash, 'rgba(255,252,246,0.9)', 1.2);
      dotsAt(ctx, dot, 'rgba(255,252,246,0.9)');
    }
    volume(ctx, mantle, { dark: 0.12, wide: 4, light: 0.1 });
    gloss(ctx, mantle, -36, -8, 30, 0.22);
    // 目: 大きく、上と 外がわが エメラルドの みどりに ひかる。上から 見ると よこに ながい だ円で、あたまの 皮が すこし かぶる
    // （まんまるの くろめを みどりの わで かこむと まんがの 目に 見えた）
    bothY(ctx, () => {
      const E = ell(26, -11.2, 5.4, 3.8, 22, -0.08);
      shape(ctx, E, '#1a201a', 'rgba(40,50,36,0.8)', 0.4);
      within(ctx, E, () => {
        // みどりの てり: 外がわ（上）の 三日月
        shape(ctx, [[20.4, -11.6], [23, -15.4], [28, -15.8], [31.6, -12.6], [29, -13], [25, -13.2], [22, -11.8]], 'rgba(60,200,140,0.85)', null);
        ctx.fillStyle = lgrad(ctx, 22, -16, 30, -9, ['rgba(150,240,200,0.5)', 'rgba(40,160,110,0)']);
        ctx.fillRect(20, -16, 12, 8);
        oval(ctx, 26.4, -10.4, 2.6, 2, 'rgba(0,0,0,0.6)');
      });
    });
  },
};

// アオリイカの 胴の ふちの 高さ（x に おける 胴の 半分の はば）。白い てんせんを ひれの つけねに のせる ため
function mantleHalfY(x) {
  const pts = [[-91, 0], [-84, 4.6], [-68, 10.6], [-46, 15], [-22, 16.6], [0, 15.6], [14, 13.4], [19.6, 11], [21, 0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return 0;
}

// ---------- ミズダコ ----------

// しわ（ふかい ひだ）: sea8.js の crease を うつした（ファイルの 中だけの 部品なので）。
// 両はしが ほそく なる 三日月形の かげ（ひだの おく）と、すぐ 左上（光の がわ）の あかるい ふくらみ。同じ 太さの 線だと みぞや しまに 見える
function crease(ctx, pts, w, dark = '80,26,14', light = '255,214,190') {
  const lit = snake(pts.map(([x, y]) => [x - w * 0.7, y - w * 0.8]), [0.2, w * 1.5, w * 1.7, 0.2], 20);
  shape(ctx, lit.outline, `rgba(${light},0.24)`, null);
  const sh = snake(pts, [0.2, w * 1.6, w * 1.4, 0.2], 20);
  shape(ctx, sh.outline, `rgba(${dark},0.2)`, null);
  const core = snake(pts.map(([x, y]) => [x + w * 0.15, y + w * 0.2]), [0.1, w * 0.55, w * 0.45, 0.1], 20);
  shape(ctx, core.outline, `rgba(${dark},0.36)`, null);
}
// たるんだ 皮の ひだ（もりあがった うね）: うねの 上が あかるい へり、すぐ 右下に こい かげ。crease より こく 太く、カードの 大きさでも 見える
// （ミズダコの しるし。マダコの なめらかな はだと ちがう）
function skinFold(ctx, pts, w) {
  const sh = snake(pts.map(([x, y]) => [x + w * 0.55, y + w * 0.7]), [0.3, w * 1.5, w * 1.6, w * 1.2, 0.3], 24);
  shape(ctx, sh.outline, 'rgba(40,8,4,0.42)', null);
  const lit = snake(pts, [0.3, w * 1.1, w * 1.2, w * 0.9, 0.2], 24);
  shape(ctx, lit.outline, 'rgba(250,186,160,0.42)', null);
}
// うすい 白っぽい まだら: ふちの ぼやけた ふぞろいな しみを 2〜3こ よせる（まるい だ円だと 光の てりや よごれに 見えた）
function mottle(ctx, x, y, r, seed, a = 0.2) {
  const rnd = seeded(seed);
  const n = 2 + Math.floor(rnd() * 2);
  for (let k = 0; k < n; k++) {
    const cx = x + (rnd() - 0.5) * r * 1.4;
    const cy = y + (rnd() - 0.5) * r * 1.1;
    const rr = r * (0.45 + rnd() * 0.5);
    const ph = rnd() * 6;
    const blob = [];
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * PI * 2;
      const q = rr * (0.7 + 0.3 * Math.sin(t * 3 + ph) * Math.sin(t * 2 + ph * 0.7) + rnd() * 0.25);
      blob.push([cx + Math.cos(t) * q * 1.3, cy + Math.sin(t) * q * 0.8]);
    }
    // ぼかし: 大きく うすい しみ の 上に 小さく すこし こい しみ
    shape(ctx, blob.map(([px, py]) => [cx + (px - cx) * 1.3, cy + (py - cy) * 1.3]), `rgba(236,190,168,${(a * 0.45).toFixed(3)})`, null);
    shape(ctx, blob, `rgba(240,198,178,${(a * 0.7).toFixed(3)})`, null);
  }
}

// ミズダコ（マダコと 同じ すがた: 胴が 上、あたまが その 下、うでは 下と よこへ ながれる）: 世界で いちばん 大きい タコ。
// マダコの 作り（sea.js）を もとに、ちがいを 3つ はっきり させた:
// ① うでが とても ながく ふとい（胴の 4〜5ばい。マダコの 絵は 2ばい たらず）。つけねが ふとく、うでの あいだの まく（傘膜）が ふかい
// ② きゅうばんが とても 大きい（つけねで うでの はばの 3ぶんの 1）。2れつに 間を あけて ならび、先へ 小さく なる
// ③ こい れんがいろ〜あかちゃいろ（マダコの サーモンいろより こく くらい）の はだに、胴の よこと うでの つけねに
//    ながい たての ひだ（たるんだ 皮）が 何本も はしる。白っぽい まだらが すこし
// 比率: 胴（目の 上 → 胴の 先）の 長さ 34、うでの 長さ 130〜150。胴は すこし たるんだ だ円
// - マダコを 大きく した だけに 見えない ように、色・ひだ・大きな きゅうばんを 目立たせる。ヒョウモンダコ（小さく 黄色に 青い わ）とも ちがう
// - かおに 見えない ように: 目は あたまの 左右の はしに、高さと むきを すこし ずらして つける（まゆげの しわは 描かない）
const giantPacificOctopus = {
  group: 'cephalopod', level: 2, similar: ['octopus', 'blueringedoctopus'],
  box: [-98, -56, 96, 80],
  draw(ctx) {
    const edge = '#2e0a04';
    const K = [-2, -1]; // うでの つけねの まんなか
    const skin = rgrad(ctx, -14, -40, 150, ['#b25a40', '#8e3624', '#74281a', '#5a1c10']);
    const fade = (rgb, a, r0 = 10, r1 = 22) => rgrad(ctx, K[0], K[1], r1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`], K[0], K[1], r0);
    // うでの 先: k = まく つよさ（0 で まっすぐ）、s = まく むき。1本ずつ ちがう（ぜんぶ 同じ かぎの 形に すると はんこに 見えた）
    const curl = (pts, r, s, n = 6, k = 0.62) => {
      const a = pts[pts.length - 2];
      const b = pts[pts.length - 1];
      let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      let [x, y] = b;
      const out = pts.slice();
      let step = r;
      for (let j = 0; j < n; j++) {
        ang += s * k * (0.6 + j * 0.12);
        x += Math.cos(ang) * step;
        y += Math.sin(ang) * step;
        out.push([x, y]);
        step *= 0.82;
      }
      return out;
    };
    // うでの 太さ（つけね 15 → 先）。マダコ（12.5）より ふとく、先まで ゆっくり ほそく なる
    const W = [15, 14.2, 13, 11.8, 10.4, 9, 7.6, 6.2, 5, 3.8, 2.8, 1.9, 1.2, 0.8];
    const M = 84;
    const defs = [
      { spine: curl([[-8, -3], [-22, 0], [-38, -6], [-54, -14], [-70, -17], [-84, -12], [-92, -2]], 4.4, -1, 5, 0.3), front: false },
      { spine: curl([[3, -2], [18, 1], [34, -5], [50, -13], [66, -15], [80, -9], [89, 1]], 4.4, 1, 6, 0.6), front: false },
      { spine: curl([[-9, 0], [-24, 10], [-42, 15], [-58, 13], [-72, 19], [-82, 31], [-86, 44]], 4.4, -1, 4, 0.12), front: false, under: 'up', from: 0.3 },
      { spine: curl([[1, 0], [16, 10], [34, 14], [50, 11], [65, 17], [76, 29], [78, 42]], 4.4, -1, 5, 0.45), front: false, under: 'down', from: 0.3 },
      { spine: curl([[-7, 2], [-18, 14], [-31, 25], [-45, 36], [-56, 49], [-58, 62], [-52, 71]], 4.2, -1, 6, 0.6), front: true, under: 'up', from: 0.14 },
      { spine: curl([[0, 2], [12, 14], [27, 23], [42, 29], [54, 40], [60, 54], [60, 66]], 4.2, -1, 4, 0.22), front: true, under: 'down', from: 0.16 },
      { spine: curl([[-5, 3], [-8, 18], [-14, 32], [-19, 46], [-18, 60], [-14, 70]], 4, 1, 3, 0.18), front: true, under: 'up', from: 0.16 },
      { spine: curl([[-1, 3], [6, 17], [13, 31], [15, 45], [21, 57], [31, 64]], 4, -1, 5, 0.5), front: true, under: 'down', from: 0.16 },
    ];
    const arms = defs.map((d) => ({ ...d, A: snake(d.spine, W, M) }));
    // うでの つけねを つなぐ まく（ふかい）
    const ring = [0, 2, 4, 6, 7, 5, 3, 1].map((k) => arms[k].A);
    const web = [];
    ring.forEach((A, n) => {
      web.push(A.c[18]);
      if (n < ring.length - 1) web.push([(A.c[12][0] + ring[n + 1].c[12][0]) / 2, (A.c[12][1] + ring[n + 1].c[12][1]) / 2]);
    });
    web.push([K[0], K[1] - 5]);
    // 胴（すこし たるんだ だ円）と あたま。胴は あたまの 右上に ななめに のる
    // あたまの よこも たるんだ 皮で でこぼこ
    const sil = [[-15, -5], [-16.2, -8], [-15.2, -10.6], [-15.8, -13.2], [-13.6, -15.6], [-12.4, -17.2], [-9.6, -19.6]];
    for (let k = 0; k <= 30; k++) {
      const a = PI * 0.78 + (k / 30) * PI * 1.5;
      // たるみ: 下の がわ（あたまに ちかい ところ）が すこし ふくらむ。ひだで りんかくも でこぼこ（なめらかな まるい ふくろだと マダコと 同じに 見える）
      // 胴の 左右の よこは たるんだ 皮の ひだで こまかく 波うつ（よこほど つよく）
      const side = Math.abs(Math.cos(a));
      const sag = 1 + 0.06 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 7 + 1) + 0.02 * Math.sin(a * 13) + side * (0.045 * Math.sin(a * 19 + 0.4) + 0.025 * Math.sin(a * 31 + 1.3));
      const x = Math.cos(a) * 15 * sag;
      const y = Math.sin(a) * 18.4;
      sil.push([8.6 + x * Math.cos(0.32) - y * Math.sin(0.32), -31 + x * Math.sin(0.32) + y * Math.cos(0.32)]);
    }
    sil.push([14.4, -12.6], [13.2, -10.5], [13.6, -8], [11.5, -5]);
    const body = [...sil, [7, 1], [0, 4], [-8, 4], [-13.5, 1]];
    const funnel = [[9, -10.5], [15, -11.5], [19.5, -9.5], [20, -5.5], [15, -4.5], [9, -5]];
    for (const pts of [web, ...arms.map((a) => a.A.outline), body, funnel]) shape(ctx, pts, null, edge, 0.8);
    shape(ctx, web, skin, null);
    shape(ctx, web, 'rgba(60,14,6,0.3)', null);
    within(ctx, web, () => {
      for (const c of [[[-20, 6], [-26, 14], [-30, 22]], [[14, 6], [22, 13], [28, 20]], [[-10, 12], [-12, 22]], [[4, 12], [8, 22]]]) crease(ctx, c, 1.6, '60,14,6', '250,190,166');
    });
    const armAt = (L, i) => {
      const a = Math.min(M - 2, Math.max(0, Math.floor(i)));
      const k = i - a;
      return [L[a][0] + (L[a + 1][0] - L[a][0]) * k, L[a][1] + (L[a + 1][1] - L[a][1]) * k];
    };
    const drawArm = ({ A, under, from }, seed) => {
      const rnd = seeded(seed);
      shape(ctx, A.outline, skin, null);
      const ds = Math.hypot(A.c[1][0] - A.c[0][0], A.c[1][1] - A.c[0][1]) || 1;
      within(ctx, A.outline, () => {
        for (const E of [A.up, A.down]) for (const [f, a] of [[0.45, 0.12], [0.74, 0.16]]) {
          const inner = E.map((e, i) => [A.c[i][0] + (e[0] - A.c[i][0]) * f, A.c[i][1] + (e[1] - A.c[i][1]) * f]);
          shape(ctx, [...E, ...inner.reverse()], fade('60,14,6', a), null);
        }
        // つけねの たての ひだ（うでに そって のびる たるんだ 皮。2本、長さと うねりを ふぞろいに）
        // （こまかい 点の もようの かわりに これで はだの ちがいを 見せる）
        for (const [off, i1, ph] of [[0.42, 22 + Math.floor(rnd() * 8), rnd() * 6], [-0.3, 14 + Math.floor(rnd() * 8), rnd() * 6]]) {
          const line = [];
          for (let i = 3; i <= i1; i += 2) {
            const o = off + Math.sin(i * 0.35 + ph) * 0.12;
            line.push([A.c[i][0] + (A.up[i][0] - A.c[i][0]) * o * 2, A.c[i][1] + (A.up[i][1] - A.c[i][1]) * o * 2]);
          }
          skinFold(ctx, line, 1.3);
        }
        // つけねと まくの よこの しわ（うでを よこぎる みじかい ひだ。間かく・長さ ふぞろい）
        let wi = 5 + rnd() * 3;
        while (wi < 26) {
          const i = Math.floor(wi);
          const [cx, cy] = A.c[i];
          const [ux, uy] = A.up[i];
          const [dx, dy] = A.down[i];
          const o0 = -0.7 + rnd() * 0.5;
          const o1 = o0 + 0.6 + rnd() * 0.7;
          const bow = (rnd() - 0.5) * 1.6;
          const P = (o) => (o < 0 ? [cx + (dx - cx) * -o, cy + (dy - cy) * -o] : [cx + (ux - cx) * o, cy + (uy - cy) * o]);
          const m = P((o0 + o1) / 2);
          crease(ctx, [P(o0), [m[0] + bow, m[1] + bow], P(o1)], 1 + rnd() * 0.5, '60,14,6', '250,190,166');
          wi += 3 + rnd() * 3.5;
        }
        // うすい 白っぽい まだら（ふちの ぼやけた ふぞろいな しみ。うでに よって あったり なかったり）
        if (rnd() < 0.6) {
          const p = A.c[8 + Math.floor(rnd() * 16)];
          mottle(ctx, p[0], p[1], 2.4 + rnd() * 2.4, seed + 3, 0.18);
        }
        const hi = A.c.map((c, i) => {
          const pp = A.c[Math.max(0, i - 1)];
          const q = A.c[Math.min(M - 1, i + 1)];
          const len = Math.hypot(q[0] - pp[0], q[1] - pp[1]) || 1;
          const tx = (q[0] - pp[0]) / len;
          const ty = (q[1] - pp[1]) / len;
          const dot = -0.5 * tx - 0.86 * ty;
          const w = A.wAt(i / (M - 1));
          return [c[0] + (-0.5 - dot * tx) * w * 0.24, c[1] + (-0.86 - dot * ty) * w * 0.24];
        });
        stroke(ctx, hi.slice(0, M - 10), fade('255,210,190', 0.13), 2.4);
        if (under) {
          const E = under === 'up' ? A.up : A.down;
          const i0 = Math.round(from * (M - 1));
          const open = (i) => Math.min(1, Math.max(0, (i - i0) / 10));
          // うらがわ（きゅうばんの ならぶ 面）を うでの はばの 7わり ほど 見せる
          const fin = (i) => 1 - 1.45 * open(i);
          const inner = [];
          for (let i = i0; i < M; i++) inner.push([A.c[i][0] + (E[i][0] - A.c[i][0]) * fin(i), A.c[i][1] + (E[i][1] - A.c[i][1]) * fin(i)]);
          shape(ctx, [...E.slice(i0), ...inner.slice().reverse()], '#e8bcaa', null);
          stroke(ctx, inner, 'rgba(90,26,14,0.55)', 0.5);
          // きゅうばん 2れつ: つけねで うでの はばの 3ぶんの 1、先へ 小さく。たがいちがいに 間を あけて ならぶ。
          // 先の とても 小さい ものは 描かない（はやく 描く ため。カードでは 見えない）
          const disc0 = [];
          const ring0 = [];
          const hole = [];
          [0.2, 0.74].forEach((g, row) => {
            let i = i0 + 2 + row * 2;
            while (i < M - 4) {
              const w = A.wAt(i / (M - 1));
              const r = w * 0.165 * open(i);
              if (r < 0.55) break;
              const c = armAt(A.c, i);
              const e = armAt(E, i);
              const f = fin(i) + (1 - fin(i)) * g;
              const x = c[0] + (e[0] - c[0]) * f;
              const y = c[1] + (e[1] - c[1]) * f;
              disc0.push([x, y, r]);
              if (r > 1) {
                ring0.push([x + r * 0.12, y + r * 0.15, r * 0.62]);
                hole.push([x + r * 0.1, y + r * 0.12, r * 0.28]);
              }
              i += (r * 3) / ds;
            }
          });
          dotsAt(ctx, disc0.map(([x, y, r]) => [x, y, r + 0.35]), 'rgba(110,36,20,0.85)');
          dotsAt(ctx, disc0, '#fae2d6');
          dotsAt(ctx, ring0, 'rgba(206,138,114,0.6)');
          dotsAt(ctx, hole, 'rgba(130,52,34,0.8)');
        }
      });
      const tail = A.outline[M + 1];
      stroke(ctx, [...A.up, tail, ...A.down.slice().reverse()], fade('46,10,4', 1), 0.45);
    };
    arms.forEach((a, n) => { if (!a.front) drawArm(a, 9400 + n * 7); });
    // ろうと
    shape(ctx, funnel, skin, null);
    within(ctx, funnel, () => {
      ctx.fillStyle = vgrad(ctx, -11.5, -4.5, ['rgba(255,220,200,0.36)', 'rgba(255,220,200,0)', 'rgba(60,14,6,0.3)']);
      ctx.fillRect(8, -12, 13, 8);
    });
    shape(ctx, funnel, null, edge, 0.5);
    oval(ctx, 19.7, -7.5, 1, 1.9, 'rgba(46,10,4,0.85)', null, 0, 0.1);
    // 胴と あたま: ながい たての ひだ（たるんだ 皮）・いぼ・うすい 白っぽい まだら
    shape(ctx, body, skin, null);
    within(ctx, body, () => {
      // 白っぽい まだら（ふちの ぼやけた ふぞろいな しみ。大きさ ちがい）
      for (const [x, y, r, sd] of [[1, -40, 4.4, 9431], [16, -27, 3.2, 9432], [-8, -24, 2.6, 9433]]) mottle(ctx, x, y, r, sd, 0.22);
      // たての ひだ: 胴の 先から あたまへ。1本ずつ 長さが ちがい、くねくね うねって ところどころ えだわかれ する
      // （まっすぐな ながい すじに すると ひっかききずや メロンの しまに 見えた）
      const rf = seeded(9425);
      const wavy = (x0, y0, x1, y1, amp, ph) => {
        const out = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          // （うねりを こまかく すると ミミズの ような くねくねに 見えた。ゆるい 大きな うねり ＋ すこしの ゆらぎ）
          const w = Math.sin(t * PI * 1.4 + ph) * amp * Math.sin(t * PI) + Math.sin(t * PI * 3.1 + ph * 2) * amp * 0.22;
          out.push([x0 + (x1 - x0) * t + w, y0 + (y1 - y0) * t]);
        }
        return out;
      };
      const folds = [
        [-7, -46, -12, -21, 1.6], [1, -49, -3, -31, 1.2], [9, -46, 6, -24, 1.8], [17, -41, 13, -27, 1.4], [23, -34, 18, -18, 1.1],
        [-12, -38, -15, -26, 0.9], [-1, -29, -5, -19, 1], [12, -24, 10, -16, 0.8], [4, -38, 4, -30, 0.7],
      ];
      folds.forEach(([x0, y0, x1, y1, amp], k) => {
        const f = wavy(x0, y0, x1, y1, amp, rf() * 6);
        skinFold(ctx, f, 1.1 + rf() * 0.6);
        // えだわかれ（ひだの とちゅうから ななめに みじかく）
        if (k < 5 && rf() < 0.7) {
          const b = f[3 + Math.floor(rf() * 3)];
          const sd = rf() < 0.5 ? -1 : 1;
          skinFold(ctx, wavy(b[0], b[1], b[0] + sd * (3 + rf() * 3), b[1] + 5 + rf() * 4, 0.6, rf() * 6), 0.9);
        }
      });
      // よこの しわ（胴の 下の ほう。あたまとの さかい）
      for (const c of [[[-12, -14], [-8, -13], [-4, -14]], [[1, -16], [6, -15], [9, -17]]]) crease(ctx, c, 1.7, '60,14,6', '250,190,166');
      // いぼ（小さな もりあがり: かげ ＋ あかるい 点）
      const rnd = seeded(9420);
      const wk = [];
      const wl = [];
      for (let k = 0; k < 40; k++) {
        const x = -14 + rnd() * 38;
        const y = -50 + rnd() * 44;
        const r = 0.5 + rnd() * 0.6;
        wk.push([x + 0.3, y + 0.35, r]);
        wl.push([x - 0.15, y - 0.2, r * 0.6]);
      }
      dotsAt(ctx, wk, 'rgba(50,10,4,0.3)');
      dotsAt(ctx, wl, 'rgba(250,196,176,0.36)');
      for (const [w, a] of [[11, 0.07], [7, 0.09], [3.6, 0.11]]) stroke(ctx, sil, fade('50,12,4', a, 10, 18), w);
      stroke(ctx, [[-8.5, -20.5], [-2, -16.5], [6, -14.6], [13, -13.4]], 'rgba(60,14,6,0.14)', 4);
    });
    gloss(ctx, body, 2, -42, 16, 0.2);
    stroke(ctx, sil, fade('46,10,4', 1, 10, 18), 0.45);
    arms.forEach((a, n) => { if (a.front) drawArm(a, 9400 + n * 7); });
    // 目: あたまの 左右の はしに もりあがる（高さと むきを ずらす）。よこに ながい ひとみは あたまの りんかくに そって かたむく
    for (const [x, y, rot] of [[-13.6, -10.4, -0.35], [10.4, -12.8, 0.3]]) {
      const bump = ell(x, y, 4.2, 3.6, 18, rot);
      shape(ctx, bump, skin, null);
      within(ctx, bump, () => {
        ctx.fillStyle = vgrad(ctx, y - 3.5, y + 3.5, ['rgba(255,214,196,0.28)', 'rgba(255,214,196,0)', 'rgba(60,14,6,0.34)']);
        ctx.fillRect(x - 5, y - 4, 10, 8);
      });
      shape(ctx, bump, null, 'rgba(46,10,4,0.5)', 0.35);
      oval(ctx, x, y + 0.1, 2.7, 2.1, '#d0a866', 'rgba(40,14,4,0.85)', 0.35, rot);
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      stroke(ctx, [[x - 1.4 * c, y + 0.2 - 1.4 * s], [x + 1.4 * c, y + 0.2 + 1.4 * s]], '#160a06', 1.1, false);
    }
  },
};

// ---------- マガキ ----------

// マガキの からの 形（上から 見る。ちょうつがいが 上）: ほそながい したの 形（長さ 148・はば 72＝2ばい）。
// ちょうつがいの はしは せまく、そだつ はし（下）は ひろい。左右 対称に しない（右が 大きく ふくらみ、左は ほそい）。
// ふちは あらい ひだ（放射の うね 5本）の ところで 大きく 出っぱり、あいだで 入りこむ（ふぞろいな 入り江と でっぱり）。
// U ＝ 殻頂（ちょうつがいの 先）。f ＝ 殻頂から の 大きさ（そだつ すじ 1まいぶんの 形にも 使う）
// （ちょうつがいの はしを ほそく とがらせると 鳥の 羽や 葉っぱに、なめらかな しずくの 形だと タイラギや ホタテに 見えた）
const OY_U = [-3, -74];
// （上が とがった 三角の 形だと クリスマスツリーや まつぼっくりに 見えた。ちょうつがいの ちかくだけ ほそく、
//   すぐに ひろがって 下は ひろく まるい したの 形。右は 大きく ふくらみ、左は ところどころ へこむ）
const OY_BASE = [
  [-5, -77], [1, -77], [7, -70], [15, -62], [22, -52], [25, -44], [26, -36], [22.5, -28], [26, -18], [33, -8], [37.5, 4], [35, 14],
  [40, 24], [45, 36], [46.5, 48], [42, 60], [34, 68], [22, 73], [11, 70], [1, 75], [-12, 75.5], [-23, 70], [-29.5, 61], [-28, 51],
  [-33, 40], [-35.5, 26], [-32, 12], [-27, 2], [-29.5, -10], [-26.5, -24], [-22.5, -38], [-19, -52], [-14, -64], [-9, -72],
];
// あらい ひだ（放射の うね）の むき（殻頂から でっぱりへ）。ひだの 間（入り江）は くらく、ひだの 上は あかるい
const OY_FOLDS = [[37.5, 4], [46, 42], [22, 73], [-12, 75.5], [-35.5, 26]];
const OY_BAYS = [[22.5, -28], [35, 14], [11, 70], [-28, 51], [-27, 2]];
// wob ＝ いた ごとの 大きな うねり（いたの はしが 外の りんかくと 平行に ならばず、よったり はなれたり する）
function oysterShape(f = 1, seed = 1, jag = 0, wob = 0) {
  const rnd = seeded(seed);
  const ph = seeded(seed + 77);
  const [p1, p2, p3] = [ph() * 6.3, ph() * 6.3, ph() * 6.3];
  const n = 110;
  const R = resample([...OY_BASE, OY_BASE[0]], n + 1).slice(0, -1);
  // うすい いたの はしの ぎざぎざ: 点ごとの 乱数を となりと ならし（こまかい とげに しない）、ところどころ 大きく かける
  const raw = R.map(() => rnd() - 0.5);
  const blur = (a) => a.map((v, i) => (a[(i + n - 2) % n] + a[(i + n - 1) % n] + 2 * v + a[(i + 1) % n] + a[(i + 2) % n]) / 6);
  // 2かい ならして、なみの 間かくを 長く（のこぎりの 歯に 見えない ように）。こまかい ぎざは ほんの すこし のこす
  const sm = blur(blur(raw)).map((v) => v * 1.8);
  return R.map(([x, y], i) => {
    const dx = x - OY_U[0];
    const dy = y - OY_U[1];
    const far = Math.min(1, Math.hypot(dx, dy) / 90);
    const th = Math.atan2(dy, dx);
    const k = 1 + jag * far * (sm[i] * 0.08 + raw[i] * 0.006) + wob * far * (0.07 * Math.sin(2 * th + p1) + 0.05 * Math.sin(3.3 * th + p2) + 0.03 * Math.sin(5.7 * th + p3));
    return [OY_U[0] + dx * k * f, OY_U[1] + dy * k * f];
  });
}
// 殻頂から p（ふちの 点）の むきへ のびる くさび（はば d ラジアン。ふちを すこし こえる 長さ）。ひだの 光と かげに 使う
function oysterWedge(p, d, S) {
  const a = Math.atan2(p[1] - OY_U[1], p[0] - OY_U[0]);
  const r = Math.hypot(p[0] - OY_U[0], p[1] - OY_U[1]) * 1.05;
  const at = (b, rr) => [OY_U[0] + Math.cos(b) * rr, OY_U[1] + Math.sin(b) * rr];
  return S([[...OY_U, 1], at(a - d * 0.5, r * 0.4), [...at(a - d, r), 1], [...at(a + d, r), 1], at(a + d * 0.5, r * 0.4)]);
}

// カキ（マガキ）1まいめ（からを とじた ところ・ななめ 上の 前から。ちょうつがいが 左、そだつ はしが 右）:
// いわに くっついた したの から（ふかい おわん）の 上に、ひらたい 上の から が ふたの ように のる。
// 2かいめの 名前を かくした テストで、まうえから 見た とじた から 1まいは 石・水晶・まつぼっくり・木の かわに 見えた
// （§3.2 の きまり「から 1まいを 見せた 二枚貝は 石や たまごに 見えやすい ので、2まいの からと 中の からだが わかる ポーズに」と 同じ）。
// → ななめ 前から 見て、①上の から（ひらたい・いたが 屋根がわらの ように かさなる ごつごつ）、②その 下の ふかい したの から の かべ、
//   ③2まいの あいだの すき間に のぞく くろい ひだ（生きて いる カキは 水の 中で からを すこし あける）、④いわに くっつく ところ を 1まいで 見せる。
// 上の から は まうえから 見た 形を 90° まわして たてに ちぢめる（ctx.scale ＝ ななめから 見た ひらたい 面）。
// 色は くすんだ はいいろっぽい 白に むらさきちゃいろの すじと まだら。
// - ホタテ（きれいな おうぎ形・こまかい すじ・耳）・アサリ（小さく もよう・左右 対称）・ハマグリ（なめらかな つやの 三角）と ちがい、形が ふぞろい。
//   こまかい すじを 殻頂から おうぎに ひろげると ホタテや タイラギ・まつぼっくりに 見えた。いたの ふちを 白い 細い 波線に すると レースに 見えた
const OY_SPIN = -0.12;
const OYC_ROT = -PI / 2 + 0.05; // 1まいめ: ちょうつがいを 左へ（そだつ はしが すこし 右下）
const OYC_K = 0.6; // 上の から の たての ちぢみ（ななめから 見た ひらたい 面）
const OYC_Y = -10; // 上の から の まんなかの 高さ
// 多角形 pts の 下がわの ふち（x での いちばん 大きい y）。なければ null
function lowerEdgeAt(pts, x) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    if ((ax - x) * (bx - x) > 0 || ax === bx) continue;
    const y = ay + ((x - ax) / (bx - ax)) * (by - ay);
    if (best === null || y > best) best = y;
  }
  return best;
}
// 殻頂から とおい ふち だけ（axis ＝ そだつ むき）。いたの はしの あつみを 描く ため
function oysterLipDir(pts, U, axis) {
  return pts.filter(([x, y]) => (x - U[0]) * axis[0] + (y - U[1]) * axis[1] > Math.hypot(x - U[0], y - U[1]) * 0.35);
}
function oysterClosed(ctx) {
  const edge = '#3e3036';
  const S = (pts) => spin(pts, OYC_ROT);
  const U = S([OY_U])[0];
  const axis = [Math.cos(OYC_ROT + PI / 2), Math.sin(OYC_ROT + PI / 2)];
  const toScr = ([x, y]) => [x, OYC_Y + y * OYC_K];
  const valve = S(oysterShape(1, 9517, 1.2));
  const vScr = valve.map(toScr);
  // 上の から の 下の ふち（手前の ふち）を x ごとに とる
  const [vx0, , vx1] = bbox(vScr);
  const xs = [];
  for (let i = 0; i <= 60; i++) xs.push(vx0 + 1 + ((vx1 - vx0 - 2) * i) / 60);
  const front = xs.map((x) => [x, lowerEdgeAt(vScr, x)]).filter(([, y]) => y !== null);
  const rnd = seeded(9530);
  const t = (x) => (x - vx0) / (vx1 - vx0); // 0 = ちょうつがい, 1 = そだつ はし
  // すき間の はば（ちょうつがいで 0、そだつ はしへ ひろがる）と、したの から の かべの ふかさ（おわんの まんなかが いちばん ふかい）
  const gapW = (x) => 7.4 * Math.max(0, Math.sin(PI * Math.min(1, t(x) * 0.6 + 0.08)) - 0.16);
  // おわんは まるく ふくらむ（はこの かべに しない）: ふかさは まんなかより すこし 右で いちばん ふかく、両はしで 0 に ちかづく
  const depth = (x) => gapW(x) + 2 + 15 * Math.sin(PI * Math.min(1, Math.max(0, t(x) * 1.04 - 0.02))) ** 0.9;
  // したの から の かべ: 上の ふちは すき間の 下、下の ふちは ふぞろいな ひだで いわに くっつく
  const rimY = front.map(([x, y]) => [x, y + gapW(x)]);
  const bottom = front.map(([x, y], i) => [x, y + depth(x) + (Math.sin(i * 1.3) * 1 + Math.sin(i * 0.37) * 1.3) * Math.sin(PI * t(x))]);
  // いわ（おわんの そこが くっつく ひくく 平たい かけら。うすい はいいろ。そこの すぐ 下に うすく）
  const by = Math.max(...bottom.map(([, y]) => y));
  // （いわを からと 同じ はばに ひろげると、ゲームの かげで からと 1つの 台に なり 石や パンに 見えた。
  //   おわんの そこの まんなか だけに せまく おき、まるい そこの りんかくを かげでも のこす）
  const seat = bottom.filter(([x]) => t(x) > 0.36 && t(x) < 0.74).map(([x, y], i) => [x, Math.max(y - 3, by - 5 + Math.sin(i * 0.9) * 0.8)]);
  const rock = [[seat[0][0] - 12, by + 3, 1], ...seat, [seat[seat.length - 1][0] + 10, by + 2.4, 1], [seat[seat.length - 1][0] + 4, by + 6], [(seat[0][0] + seat[seat.length - 1][0]) / 2, by + 6.8], [seat[0][0] - 6, by + 6, 1]];
  shape(ctx, rock, vgrad(ctx, by - 8, by + 8, ['#e4e2dc', '#d4d1ca', '#c2bfb8']), 'rgba(120,116,108,0.5)', 0.5);
  sprinkle(ctx, rock, 30, 0.4, 'rgba(90,86,78,0.24)', 9511);
  const wall = [...front.map(([x, y]) => [x, y - 2]), ...bottom.slice().reverse()];
  shape(ctx, wall, lgrad(ctx, -60, 0, 70, 40, ['#b6a8ac', '#9a8c94', '#7a6a72']), edge, 0.6);
  within(ctx, wall, () => {
    // あつい ひだの いた: 横に ながい うすい いたが 何まいも かさなり、それぞれの 上の はしが あかるく、下に かげ（ふぞろいな 間かく）
    for (let k = 0; k < 6; k++) {
      const f = 0.18 + k * 0.15 + (rnd() - 0.5) * 0.06;
      const ph = rnd() * 6;
      const L = front.map(([x, y], i) => [x, y + gapW(x) + (depth(x) - gapW(x)) * f + Math.sin(i * 0.9 + ph) * 1.4 + Math.sin(i * 0.31 + ph) * 1.2]);
      const band = [...L, ...bottom.slice().reverse()];
      shape(ctx, band.map(([x, y]) => [x, y + 1.2]), 'rgba(40,26,36,0.28)', null);
      shape(ctx, band, ['#a99aa0', '#9a8a92', '#b2a4a8', '#8e7e88', '#a2949a', '#968690'][k], null);
      stroke(ctx, L, 'rgba(236,230,232,0.45)', 1.2);
    }
    // むらさきの すじ（たてに すこし）
    for (let k = 0; k < 9; k++) {
      const x = vx0 + 10 + rnd() * (vx1 - vx0 - 20);
      const y = lowerEdgeAt(vScr, x) || 0;
      shape(ctx, [[x - 2, y], [x + 3, y], [x + 2 + rnd() * 3, y + depth(x)], [x - 3, y + depth(x)]], `rgba(100,56,80,${(0.12 + rnd() * 0.14).toFixed(2)})`, null);
    }
    sprinkle(ctx, wall, 90, 0.4, 'rgba(60,40,52,0.3)', 9512);
    // おわんの まるみ（左が あかるく、右と 下が くらい ＝ そこへ まるく まがりこむ）
    ctx.fillStyle = lgrad(ctx, vx0, 0, vx1, 0, ['rgba(255,255,255,0.12)', 'rgba(0,0,0,0)', 'rgba(30,16,26,0.18)']);
    ctx.fillRect(vx0 - 4, -10, vx1 - vx0 + 8, 60);
    volume(ctx, wall, { dark: 0.2, wide: 5, light: 0 });
  });
  // すき間: 上の から と したの から の あいだに くらい すき間。中に くろい ひだの ある み の ふち（外とう膜）と、
  // その おくに ミルクいろの み が すこし のぞく（2まいめの 絵の くろい ひだと 同じ もの）
  const gap = [...front, ...rimY.slice().reverse()];
  shape(ctx, gap, '#2a2024', null);
  within(ctx, gap, () => {
    // おくの み（ミルクいろ）: すき間の 上の ほう
    const meat = [...front, ...front.map(([x, y]) => [x, y + gapW(x) * 0.42]).reverse()];
    shape(ctx, meat, 'rgba(226,218,200,0.85)', null);
    // くろい ひだ: こまかく 波うつ 帯（先は うすい はいいろ）
    const fr = front.map(([x, y], i) => [x, y + gapW(x) * (0.45 + 0.14 * Math.sin(i * 2.1))]);
    shape(ctx, [...fr, ...rimY.slice().reverse()], '#2e2a2c', null);
    const tips = [];
    fr.forEach(([x, y], i) => { if (gapW(x) > 1.6 && i % 2) tips.push([x, y + 0.4, 0.55]); });
    dotsAt(ctx, tips, 'rgba(160,150,150,0.75)');
  });
  // したの から の ふち（すき間の すぐ 下。うすく あかるい いたの はし）
  stroke(ctx, rimY, 'rgba(226,218,222,0.9)', 1.2);
  // 上の から: まうえから 見た 形を 90° まわし、たてに ちぢめて 描く（ななめから 見た ひらたい ふた）
  ctx.save();
  ctx.translate(0, OYC_Y);
  ctx.scale(1, OYC_K);
  // 上の から の かべの あつみ（手前の ふちの 下に うすい かげの 帯）
  shape(ctx, valve.map(([x, y]) => [x + 0.6, y + 3.4]), 'rgba(46,30,40,0.5)', null);
  shape(ctx, valve, '#c2bab8', edge, 0.8);
  // [大きさ, 色, よこの ずれ, かたむき, よこの のび]。ふちに ちかい あたらしい いたほど あつく はっきり、殻頂に ちかい ふるい いたは すりへって うすい
  // （同じ 形の 山形を 同じ 間かくで つみかさねると まつぼっくり・クリスマスツリー・塔に 見えた）
  const layers = [
    [1, '#cdc8c3', 0, 0, 1], [0.91, '#b8b0ae', 1.8, 0.035, 0.96], [0.85, '#d3cec8', -1.6, -0.03, 1.05],
    [0.74, '#b0a4a6', 1.2, 0.045, 0.94], [0.67, '#ccc5bf', 2.4, -0.04, 1.03], [0.59, '#b6abac', -1.2, 0.03, 0.98],
    [0.53, '#d0cac4', 0.8, -0.025, 1.05], [0.47, '#bdb3b2', -0.6, 0.03, 0.95], [0.42, '#c8c0bc', 0.4, -0.015, 1],
    [0.37, '#b9afae', 0, 0.02, 1.02], [0.32, '#cbc4c0', 0, -0.01, 0.98],
  ];
  // むらさきちゃいろの すじ（殻頂から ひろがる 面。いた ごとに すこし ずらして ぬる ＝ いたの はしで とぎれて ずれる）
  const streaks = [[[30, 32], 0.12, 0.24], [[2, 74], 0.14, 0.18], [[-22, 62], 0.075, 0.28], [[44, 8], 0.07, 0.2], [[-33, 8], 0.06, 0.18]];
  within(ctx, valve, () => {
    layers.forEach(([f, col, dx, rot, sx], n) => {
      const L0 = spin(oysterShape(f, 9520 + n, 1.4 + 2.6 * f, n ? 1 : 0), rot, ...OY_U).map(([x, y]) => [OY_U[0] + (x - OY_U[0]) * sx + dx, y]);
      const L = S(L0);
      const fresh = Math.min(1, f * 1.6 - 0.5); // あたらしい いたほど 1
      // いたの はしの かげ（はしが 立ちあがって いるので 手前へ ふかく。たてに ちぢめる ぶん 大きめに ずらす）
      if (n > 0) shape(ctx, L.map(([x, y]) => [x + 0.9, y + 1.6 + 4.6 * fresh]), `rgba(46,30,40,${0.06 + 0.34 * fresh * fresh})`, null);
      shape(ctx, L, col, null);
      within(ctx, L, () => {
        for (const [p, d, a] of streaks) {
          const q = spin([p], (rnd() - 0.5) * 0.07, ...OY_U)[0];
          shape(ctx, oysterWedge(q, d * (0.8 + rnd() * 0.4), S), `rgba(104,56,84,${a * (0.75 + rnd() * 0.5)})`, null);
        }
      });
      // はしの あつみ: ふちの すぐ 内がわが あかるい 帯（面で 見える はば）。そだつ がわの はし だけ
      const lip = S(oysterLipDir(L0, OY_U, [0, 1]));
      if (n > 0 && lip.length > 3) {
        within(ctx, L, () => stroke(ctx, lip, `rgba(246,244,240,${0.1 + 0.45 * fresh * fresh})`, 2 + 3.4 * fresh, false));
        stroke(ctx, lip, `rgba(70,48,60,${0.15 + 0.3 * fresh})`, 0.8, false);
      }
    });
    // あらい ひだ（光の くさび）と 入り江（かげの くさび）
    OY_FOLDS.forEach((p, k) => shape(ctx, oysterWedge(p, 0.07 + (k % 3) * 0.025, S), 'rgba(255,253,250,0.12)', null));
    OY_BAYS.forEach((p, k) => shape(ctx, oysterWedge(p, 0.05 + (k % 2) * 0.03, S), 'rgba(54,34,48,0.11)', null));
    for (let k = 0; k < 7; k++) oval(ctx, ...S([[-22 + rnd() * 58, -30 + rnd() * 96]])[0], 2.4 + rnd() * 5, 1.6 + rnd() * 3, `rgba(100,56,80,${(0.14 + rnd() * 0.16).toFixed(2)})`, null, 0, rnd() * PI);
    sprinkle(ctx, valve, 160, 0.5, 'rgba(60,40,52,0.28)', 9531);
    sprinkle(ctx, valve, 100, 0.5, 'rgba(255,252,250,0.4)', 9532);
    // 光（左上が あかるく、手前と 右が くらい）
    ctx.fillStyle = lgrad(ctx, -70, -50, 60, 50, ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0)', 'rgba(40,20,32,0.16)']);
    ctx.fillRect(-90, -60, 180, 120);
  });
  shape(ctx, valve, null, edge, 0.9);
  // ちょうつがいの 先（殻頂）: すこし すりへって 白い
  oval(ctx, U[0] + 4 * axis[0], U[1] + 4 * axis[1], 4.6, 3, 'rgba(240,234,232,0.6)', null, 0, OYC_ROT + PI / 2);
  ctx.restore();
}

// カキ（マガキ）2まいめ（からを あけた ところ）: いわに くっつく ふかい したの から を 上から 見る（上の からは とった）。
// からの 内がわは せとものの ような 白（ふちに そって ひろく 見える）。ミルクいろの ふっくら つやの ある み が おわんを うめ、
// み の ふち（外とう膜）に くろい ひだが 波うつ 帯に なって 一周する。み の 右がわから 下に えらの こまかい すじの 帯。
// 貝柱（からを とじる 筋肉）は まんなかより 右下に まるく、その わきに からの 内がわの むらさきぐろい あと（筋肉の あと）が のぞく。
// ちょうつがい（上の 先）に こげちゃの ひらたい じんたい。そとの ふちは あつい いたが かさなって ごつごつ。
// - くつの なかじきや つめ・たまごに 見えない ように: み を でこぼこの ある ふっくらした 形に し、えらの すじと くろい ひだで カキの み と わかる ように。
//   じんたいを まるい 玉に すると たねや 虫に 見えた
function oysterOpen(ctx) {
  const edge = '#3e3036';
  const S = (pts) => spin(pts, OY_SPIN);
  // そとの ふち（したの から の あつい いた）: いたごとに 色を かえた 面を かさね、はしの 下に かげ（白い 線で ふちどらない）
  const outer = S(oysterShape(1.04, 9540, 1.6));
  shape(ctx, outer, lgrad(ctx, -30, -60, 30, 70, ['#b2a4ac', '#8e7e88', '#6c5c66']), edge, 0.6);
  within(ctx, outer, () => {
    for (const [f, seed, col] of [[1.02, 9541, '#a2949b'], [1.0, 9542, '#beb2b6'], [0.985, 9543, '#958790'], [0.97, 9544, '#b6aaae']]) {
      const L = S(oysterShape(f, seed, 2.4));
      shape(ctx, L.map(([x, y]) => [x + 0.5, y + 1.5]), 'rgba(40,26,36,0.4)', null);
      shape(ctx, L, col, null);
    }
    sprinkle(ctx, outer, 100, 0.4, 'rgba(60,40,52,0.3)', 9545);
  });
  // からの 内がわ（せとものの 白。ふちに そって うすい むらさき。くぼみの かげ）
  const inside = S(oysterShape(0.93, 9546, 0.3).map(([x, y]) => [x, y + 2]));
  shape(ctx, inside, rgrad(ctx, -6, 4, 80, ['#fdfcf8', '#f3f0ec', '#e2d8dc']), 'rgba(90,70,84,0.7)', 0.5);
  within(ctx, inside, () => {
    shape(ctx, inside, null, 'rgba(150,110,140,0.4)', 4);
    shape(ctx, inside, null, 'rgba(110,70,100,0.3)', 1.6);
  });
  // 筋肉の あと（からの 内がわの むらさきぐろい しみ）: み の 右の ふちの 下から のぞく、ぼやけた しみ
  // （くっきりした 三日月の かげに すると 貝柱が 玉に 見え、しんじゅや ボタンに 見えた）
  const m = spin([[13, 22]], OY_SPIN)[0];
  within(ctx, inside, () => {
    ctx.fillStyle = rgrad(ctx, m[0] + 18, m[1] + 4, 13, ['rgba(62,30,58,0.9)', 'rgba(80,44,74,0.55)', 'rgba(110,70,100,0)']);
    ctx.fillRect(m[0], m[1] - 12, 34, 32);
  });
  // み: おわんの 内がわを うめる（からの 白い ふちが はっきり 見える だけ 内がわに）。ふちは すこし でこぼこ
  const rnd = seeded(9547);
  const ph = [rnd() * 6, rnd() * 6];
  // （殻頂を 中心に ちぢめると み が 上に よって 下に 白い ところが ひろく あいた。からの 内がわの まんなかを 中心に ちぢめる）
  const [ix0, iy0, ix1, iy1] = bbox(inside);
  const ic = [(ix0 + ix1) / 2, (iy0 + iy1) / 2 + 3];
  const meat = inside.map(([x, y], i) => [ic[0] + (x - ic[0]) * 0.82 + Math.sin(i * 0.31 + ph[0]) * 1.2, ic[1] + (y - ic[1]) * 0.86 + Math.sin(i * 0.17 + ph[1]) * 1.4]);
  const n = meat.length;
  const [mx0, my0, mx1, my1] = bbox(meat);
  const mc = [(mx0 + mx1) / 2, (my0 + my1) / 2 + 4];
  // 内がわへ d だけ ずらした りんかく
  const inset = (pts, d) => pts.map(([x, y]) => {
    const dx = mc[0] - x;
    const dy = mc[1] - y;
    const l = Math.hypot(dx, dy) || 1;
    return [x + (dx / l) * d, y + (dy / l) * d];
  });
  // 外とう膜の くろい ひだ: なみうつ 帯（のこぎりの 歯に しない）。外がわ ＝ ゆるい 波、内がわ に こまかい ひだの 2本め
  const frillOut = meat.map(([x, y], i) => {
    const dx = x - mc[0];
    const dy = y - mc[1];
    const l = Math.hypot(dx, dy) || 1;
    // （ほそい くろい わ だと 目玉やき・しょうゆざらの ふちに 見えた。はばを ひろく、こまかく 波うたせる）
    const w = 1.8 + 0.9 * Math.sin(i * 1.7) + 0.6 * Math.sin(i * 0.47 + 1) + 0.5 * Math.sin(i * 3.1);
    return [x + (dx / l) * w, y + (dy / l) * w];
  });
  shape(ctx, frillOut, '#2e2a2c', null);
  const meatIn = inset(meat, 3.2);
  shape(ctx, inset(meat, 1.2), 'rgba(70,64,66,0.92)', null);
  // 内がわの 2本めの ひだ（こまかく 波うつ 線）
  stroke(ctx, inset(meat, 2.2).map(([x, y], i) => [x + Math.sin(i * 2.3) * 0.5, y + Math.cos(i * 2.3) * 0.5]), 'rgba(24,20,22,0.85)', 0.9);
  // み の 色は きいろみを おさえた はいいろがかった アイボリー（クリームいろの まるい み は 目玉やき・ぎょうざに 見えた）
  shape(ctx, meatIn, rgrad(ctx, mc[0] - 14, mc[1] - 24, 80, ['#f7f3ea', '#e9e2d4', '#d6ccbc', '#bfb3a2']), null);
  within(ctx, meatIn, () => {
    // えら: 右がわから 下の ふちに そった 帯（すこし くらい クリームはいいろ）に、帯を よこぎる こまかい まがった すじ
    const a0 = Math.round(n * 0.14);
    const a1 = Math.round(n * 0.62);
    const gOut = inset(meat, 4.2).slice(a0, a1);
    const gIn = inset(meat, 13).slice(a0, a1);
    // （えらの 帯は 面で 見える こさに。うすいと ただの クリームの かたまりに 見えた）
    shape(ctx, [...gOut, ...gIn.slice().reverse()], 'rgba(132,118,102,0.62)', null);
    const GO = resample(gOut, 150);
    const GI = resample(gIn, 150);
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const [ox, oy] = GO[i];
      const [ix, iy] = GI[i];
      // すじは すこし 弓なり（まっすぐだと くしや ファスナーに 見える）
      const bx = (ox + ix) / 2 + (iy - oy) * 0.12;
      const by = (oy + iy) / 2 - (ix - ox) * 0.12;
      ctx.moveTo(ox, oy);
      ctx.bezierCurveTo(bx, by, bx, by, ix, iy);
    }
    ctx.strokeStyle = 'rgba(70,60,50,0.6)';
    ctx.lineWidth = 0.45;
    ctx.stroke();
    // えらの 帯の なかほどの さかい目（えらは 2まいずつ かさなる）
    stroke(ctx, inset(meat, 8.6).slice(a0, a1), 'rgba(110,98,82,0.45)', 0.6, false);
    // 内ぞう（ちょうつがいの ちかく。すこし くらい クリーム〜はいいろ）
    // 内ぞう（ちょうつがいの ちかく）: み ごしに すける こい みどりがかった ちゃいろ（中に からだが ある しるし）
    oval(ctx, ...spin([[-4, -34]], OY_SPIN)[0], 10, 18, 'rgba(120,108,84,0.32)', null, 0, OY_SPIN);
    oval(ctx, ...spin([[-3, -30]], OY_SPIN)[0], 6, 11, 'rgba(92,86,60,0.3)', null, 0, OY_SPIN);
    // つや（ぬれた ひかり）: 左上に ひろく やわらかい てりと、ふくらみに そった 光の すじ
    ctx.fillStyle = rgrad(ctx, mc[0] - 14, mc[1] - 30, 30, ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']);
    ctx.fillRect(mx0, my0, mx1 - mx0, my1 - my0);
    stroke(ctx, inset(meat, 9).slice(Math.round(n * 0.72), Math.round(n * 0.95)), 'rgba(255,255,250,0.55)', 2.2, false);
  });
  volume(ctx, meatIn, { dark: 0.14, wide: 5, light: 0.06 });
  // 貝柱: み の 中に すける、すこし いびつな そらまめ形の うすい ベージュの 面（ふちどり・しま・つやの 点は 入れない。
  // まるい 円盤に すると しんじゅ・ボタン・コインに 見えた）。ふちは ぼかして み に とけこませる
  const kid = spin([[-7, -4], [-2, -7.6], [5, -7], [8.6, -2], [7.6, 4.6], [2.4, 7.4], [-3.4, 6.4], [-5.2, 2.6], [-3.2, -0.2], [-6.6, -1.2]], 0.4).map(([x, y]) => [x + m[0], y + m[1]]);
  within(ctx, meatIn, () => {
    shape(ctx, kid.map(([x, y]) => [m[0] + (x - m[0]) * 1.18, m[1] + (y - m[1]) * 1.18]), 'rgba(214,198,166,0.22)', null);
    shape(ctx, kid, rgrad(ctx, m[0] - 1, m[1] - 1, 9, ['rgba(218,200,166,0.7)', 'rgba(210,192,158,0.55)', 'rgba(204,186,152,0.3)']), null);
  });
  // ちょうつがいの じんたい（こげちゃの ひらたい 帯。まるい 玉に しない）
  const u = spin([[OY_U[0] + 0.4, OY_U[1] + 4]], OY_SPIN)[0];
  const lig = spin([[-3.4, -1], [3, -1.4], [3.6, 0.6], [-3, 1.2]], OY_SPIN).map(([x, y]) => [x + u[0], y + u[1]]);
  shape(ctx, lig, '#4a3428', 'rgba(30,20,16,0.8)', 0.4);
}

const pacificOyster = {
  group: 'bivalve', level: 2, similar: ['shell', 'hardclam', 'manilaclam', 'mussel'],
  box: [-79, -47, 92, 46],
  draw(ctx) {
    oysterClosed(ctx);
  },
};

// ---------- ホラガイ ----------

// ホラガイ（からだけ。口を こちらに 向け、とがった 先が 上。サザエと 同じ きまり）: ほそながい つむの 形の 大きな まきがい。
// 比率: 高さ 184・はば 80（2.3ばい）。いちばん 下の まき（体層）が 大きく 高さの 半分あまり、上は 6まきが だんだん 小さく とがる。
// - 上の まきは 1まきずつ まるく ふくらみ、まきの さかい（ぬいめ）で くびれる。ときどき ひくい たての うね（縦張肋）
//   （まっすぐな 円すいに よこじまを 引くと ソフトクリームの コーンに 見えた）
// - もよう: クリームいろの 地に、ちゃいろの 三日月（うろこ）の もようが らせんの 列に ならぶ（大きさ ふぞろい。はしほど ほそく 見える）
// - 口: 大きな だ円で、中は つやの ある オレンジ。外の くちびる（右）は あつく、こげちゃの うねが 2本ずつ ならび、内がわの ふちに 白い 歯。
//   内の くちびる（左の じく）は こげちゃに 白い ひだ。下に みじかい 水管の みぞが すこし 左へ ねじれる
// - やわらかい からだは 描かない（から の よこに からだを 出すと からと ナメクジが べつべつに いる ように 見えた）
// - サザエ（みじかい こぶしの 形・太い つの・石の ふた）と ちがい、ほそながく とがり、つのが ない

// 上の まきの ぬいめ（左はしの y と はば（半分））。下から 上へ。右はしは 口の がわへ すこし 下がる（らせんの ため）
const TT_SUT = [[-22, 22], [-42, 17.2], [-57.6, 13.4], [-69.8, 10.5], [-79.3, 8.2], [-86.4, 6.3]];
const TT_APEX = -94;
const TT_SLOPE = 0.3; // ぬいめの かたむき（はばに かける）

// 上の まき 1つの はば（半分）。v = 0（上の ぬいめ）〜 1（下の ぬいめ）。まんなかより 下で いちばん ふくらむ
function ttWhorlR(ru, rl, v) {
  const pts = [[0, ru], [0.3, (ru + rl) * 0.5 + rl * 0.1], [0.7, rl * 1.12], [1, rl]];
  for (let i = 1; i < pts.length; i++) {
    if (v <= pts[i][0]) {
      const [v0, r0] = pts[i - 1];
      const [v1, r1] = pts[i];
      const t = (v - v0) / (v1 - v0);
      // なめらかに（cos で つなぐ）
      const k = (1 - Math.cos(t * PI)) / 2;
      return r0 + (r1 - r0) * k;
    }
  }
  return rl;
}

// 体層の 左はしの はば（y ごと。口より 左の ふくらみ）
const TT_BODY = [[-22, 22], [-15, 29], [-4, 34.6], [10, 37.6], [26, 37.4], [42, 34], [55, 28], [65, 20], [72, 13]];
function ttBodyR(y) {
  if (y <= TT_BODY[0][0]) return TT_BODY[0][1];
  for (let i = 1; i < TT_BODY.length; i++) {
    if (y <= TT_BODY[i][0]) {
      const [y0, r0] = TT_BODY[i - 1];
      const [y1, r1] = TT_BODY[i];
      const k = (1 - Math.cos(((y - y0) / (y1 - y0)) * PI)) / 2;
      return r0 + (r1 - r0) * k;
    }
  }
  return TT_BODY[TT_BODY.length - 1][1];
}

// 上の まき k（0 = 体層の すぐ 上）の 面の 点。u = −1（左はし）〜 1（右はし）, v = 0〜1。
// まるい まきを よこから 見る ので、x は sin で はしほど つまる。らせんの 列は ぬいめと 同じ かたむきで すこし 下へ たわむ
function ttWhorlAt(k, u, v) {
  const [yl, rl] = TT_SUT[k];
  const [yu, ru] = k + 1 < TT_SUT.length ? TT_SUT[k + 1] : [TT_APEX + 2, 1.6];
  const r = ttWhorlR(ru, rl, v);
  const h = yl - yu;
  const x = r * Math.sin((u * PI) / 2);
  const y = yu + h * v + (u + 1) * 0.5 * TT_SLOPE * (ru + (rl - ru) * v) + (1 - u * u) * h * 0.05;
  return [x, y];
}

const tritonTrumpet = {
  group: 'snail', level: 2, similar: ['turban', 'spiderConch', 'ivoryShell'],
  box: [-40, -95, 44, 91],
  draw(ctx) {
    const edge = '#3a2414';
    const rnd = seeded(9601);
    // ---- から の りんかく ----
    // 左がわ: 先 → 上の まき（1まきずつ ふくらみ、ぬいめで くびれる）→ 体層 → 水管
    const left = [[0, TT_APEX, 1]];
    for (let k = TT_SUT.length - 1; k >= 0; k--) {
      for (const v of [0.3, 0.7]) left.push(ttWhorlAt(k, -1, v));
      left.push([...ttWhorlAt(k, -1, 1), 1]);
    }
    left.push([-29, -15], [-34.6, -4], [-37.6, 10], [-37.4, 26], [-34, 42], [-28, 55], [-20, 65], [-13.4, 72], [-11, 79], [-10.4, 85], [-8.4, 89.6, 1]);
    // 右がわ: 水管の 先 → 外の くちびる → かた → 上の まき → 先
    const right = [[-3, 89.6], [-0.6, 85], [1.6, 80], [5, 76], [12, 74], [22, 69.4], [32, 61], [39, 50], [42, 36], [42.4, 20], [39, 4], [32.4, -8.6], [26, -14]];
    for (let k = 0; k < TT_SUT.length; k++) {
      right.push([...ttWhorlAt(k, 1, 1), 1]);
      for (const v of [0.7, 0.3]) right.push(ttWhorlAt(k, 1, v));
    }
    const shell = [...left, ...right];
    shape(ctx, shell, lgrad(ctx, -40, -40, 46, 50, ['#f6ecd8', '#efdfc2', '#e0c8a4', '#c4a47c']), edge, 0.6);
    within(ctx, shell, () => {
      // ---- 上の まき ----
      // 1まきずつ たての まるみ（ぬいめの 下は かげ、まんなかは 光、下の ぬいめの 上は また かげ）。ふくらんで 見える ため
      for (let k = 0; k < TT_SUT.length; k++) {
        const band = [];
        for (let i = 0; i <= 8; i++) band.push(ttWhorlAt(k, -1, i / 8));
        for (let i = 8; i >= 0; i--) band.push(ttWhorlAt(k, 1, i / 8));
        const yA = ttWhorlAt(k, 0, 0)[1];
        const yB = ttWhorlAt(k, 0, 1)[1];
        ctx.beginPath();
        // （まき の 面の 外がわへ すこし ひろげて ぬる。はしに すき間が 出ない ように）
        trace(ctx, band.map(([x, y]) => [x * 1.2, y]), true);
        ctx.fillStyle = lgrad(ctx, 0, yA, 0, yB, ['rgba(90,56,24,0.3)', 'rgba(90,56,24,0)', 'rgba(255,250,236,0.18)', 'rgba(90,56,24,0.05)', 'rgba(90,56,24,0.28)']);
        ctx.fill();
      }
      // 体層の 上の ふち（ぬいめの すぐ 下の かげ）
      ctx.fillStyle = vgrad(ctx, -22, -8, ['rgba(90,56,24,0.3)', 'rgba(90,56,24,0)']);
      ctx.fillRect(-44, -24, 90, 18);
      // ---- ちゃいろの 三日月（うろこ）の もよう ----
      // まるい 面の 上に ならぶ ので、はしほど よこに ほそく つまる（cos を かける）。いろは 3しょくに わけて まとめて ぬる（はやく 描く ため）
      const tones = [[], [], []];
      const crescent = (x, y, a, b, tilt) => {
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const t = (PI * i) / 8;
          pts.push([Math.cos(t) * a, Math.sin(t) * b]);
        }
        // うちがわの えぐれは あさく（ふかく えぐると ほそい 弓の 線に なり、かざりの ガーランドに 見えた）
        for (let i = 7; i >= 1; i--) {
          const t = (PI * i) / 8;
          pts.push([Math.cos(t) * a * 0.72, -b * 0.12 + Math.sin(t) * b * 0.42]);
        }
        tones[Math.floor(rnd() * 3)].push(spin(pts, tilt).map(([px, py]) => [px + x, py + y]));
      };
      // 上の まき: 1まきに らせんの 列が 2〜3本（上の 小さな まきは 1本）
      for (let k = 0; k < TT_SUT.length; k++) {
        const rows = k >= 4 ? [0.55] : k >= 2 ? [0.4, 0.78] : [0.3, 0.6, 0.86];
        const rl = TT_SUT[k][1];
        for (const v of rows) {
          const n = Math.max(3, Math.round(rl * 0.42));
          for (let i = 0; i < n; i++) {
            const u = -0.92 + ((i + 0.5 + (rnd() - 0.5) * 0.5) / n) * 1.84;
            const [x, y] = ttWhorlAt(k, u, v + (rnd() - 0.5) * 0.06);
            const fore = Math.cos((u * PI) / 2);
            const a = (1.2 + rl * 0.12) * (0.75 + rnd() * 0.5) * (0.35 + 0.65 * fore);
            crescent(x, y, a, a * (0.7 + rnd() * 0.3) / (0.35 + 0.65 * fore) * 0.8, (rnd() - 0.5) * 0.3 + u * 0.15);
          }
        }
      }
      // 体層: 口より 左の ふくらみ と、口の 上の かた。列は 8本
      for (const y0 of [-16, -6, 5, 16, 27, 38, 49, 59]) {
        const R = ttBodyR(y0);
        const n = Math.round(R / 5.4) + 1;
        for (let i = 0; i < n; i++) {
          // θ = −90°（左はし）〜 口の 左の ふち
          const th = -PI / 2 + ((i + 0.5 + (rnd() - 0.5) * 0.5) / n) * (PI / 2 - 0.14);
          const x = Math.sin(th) * R;
          if (y0 > -10 && x > -6) continue;
          const y = y0 + Math.cos(th) * 3 + (rnd() - 0.5) * 2 + (th + PI / 2) * 1.4;
          const fore = Math.cos(th);
          const a = (3.6 + rnd() * 2) * (0.3 + 0.7 * fore);
          crescent(x, y, a, (3.6 + rnd() * 1.6), (rnd() - 0.5) * 0.3 + th * 0.2 + 0.2);
        }
      }
      const cols = ['rgba(150,82,36,0.9)', 'rgba(122,64,28,0.9)', 'rgba(172,104,52,0.85)'];
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (const P of tones[i]) {
          ctx.moveTo(P[0][0], P[0][1]);
          for (let j = 1; j < P.length; j++) ctx.lineTo(P[j][0], P[j][1]);
          ctx.closePath();
        }
        ctx.fillStyle = cols[i];
        ctx.fill();
      }
      // らせんの うね（ひくく まるい。光の すじ と かげの すじ）。まとめて 2かいで 引く
      const cordsL = [];
      for (let k = 0; k < TT_SUT.length - 1; k++) {
        for (const v of k >= 3 ? [0.22, 0.9] : [0.16, 0.46, 0.73, 0.95]) {
          const L = [];
          for (let i = 0; i <= 8; i++) L.push(ttWhorlAt(k, -1 + i / 4, v));
          cordsL.push(L);
        }
      }
      for (const y0 of [-11, 0, 11, 22, 33, 44, 54, 63]) {
        const L = [];
        for (let i = 0; i <= 6; i++) {
          const th = -PI / 2 + (i / 6) * (PI / 2);
          L.push([Math.sin(th) * ttBodyR(y0) - 0.6, y0 + Math.cos(th) * 3 + (th + PI / 2) * 1.4]);
        }
        cordsL.push(L);
      }
      ctx.beginPath();
      for (const L of cordsL) trace(ctx, L, false);
      ctx.strokeStyle = 'rgba(255,250,236,0.35)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.beginPath();
      for (const L of cordsL) trace(ctx, L.map(([x, y]) => [x, y + 1.1]), false);
      ctx.strokeStyle = 'rgba(110,70,36,0.2)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
      // たての ひくい うね（縦張肋）: 3ぶんの 2まき くらいごとに できる ので、まきごとに 見える 場所が ずれる。
      // もりあがった まるい うね（左が 光・右が かげ）に こげちゃの 帯（らせんの 列の つづき）
      const varix = (k, u0) => {
        const L = [];
        const R = [];
        for (let i = 0; i <= 6; i++) {
          const v = 0.04 + (i / 6) * 0.92;
          L.push(ttWhorlAt(k, u0 - 0.13, v));
          R.push(ttWhorlAt(k, u0 + 0.13, v));
        }
        const pts = [...L, ...R.reverse()];
        const [a] = L;
        const b = R[R.length - 1];
        shape(ctx, pts, lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(255,250,238,0.85)', 'rgba(244,230,204,0.7)', 'rgba(150,100,56,0.5)']), null);
        const bars = [];
        for (const v of [0.3, 0.6, 0.86]) bars.push([ttWhorlAt(k, u0 - 0.13, v), ttWhorlAt(k, u0 + 0.13, v + 0.03)]);
        segsAt(ctx, bars, 'rgba(110,56,22,0.75)', 1.3 + TT_SUT[k][1] * 0.05);
      };
      varix(0, 0.5);
      varix(1, -0.35);
      varix(2, 0.62);
      varix(3, -0.5);
      varix(4, 0.3);
      // 体層の ひくい うね（左の ふくらみ。まえの 口の あと）
      const bv = [];
      const bvR = [];
      for (let i = 0; i <= 8; i++) {
        const y = -18 + i * 9;
        const R = ttBodyR(y);
        bv.push([-Math.sin(1.1) * R, y + 1]);
        bvR.push([-Math.sin(0.82) * R, y + 2]);
      }
      const bvp = [...bv, ...bvR.reverse()];
      shape(ctx, bvp, lgrad(ctx, -36, 0, -26, 0, ['rgba(255,250,238,0.6)', 'rgba(244,230,204,0.3)', 'rgba(140,92,50,0.4)']), null);
      // ぬいめ: こい 線と、その 上の まきの 下はしの かげ
      for (let k = 0; k < TT_SUT.length; k++) {
        const L = [];
        for (let i = 0; i <= 8; i++) {
          const u = -1 + i / 4;
          // 下の まきの 上はし（v = 0）
          L.push(k === 0 ? [ttWhorlAt(0, u, 1)[0] * 1.05, ttWhorlAt(0, u, 1)[1]] : ttWhorlAt(k - 1, u, 0));
        }
        stroke(ctx, L.map(([x, y]) => [x, y - 1]), 'rgba(90,56,24,0.3)', 2);
        stroke(ctx, L, 'rgba(60,34,14,0.8)', 0.6);
      }
      // まるみ: 左上が あかるく、右と 下へ くらい。先は すりへって 白っぽい
      ctx.fillStyle = rgrad(ctx, -16, -10, 80, ['rgba(255,255,250,0.16)', 'rgba(255,255,250,0)', 'rgba(70,40,16,0.22)']);
      ctx.fillRect(-46, -96, 94, 192);
      ctx.fillStyle = lgrad(ctx, -40, 0, -26, 0, ['rgba(80,48,20,0.25)', 'rgba(80,48,20,0)']);
      ctx.fillRect(-46, -30, 20, 110);
      oval(ctx, 0, -89, 2.4, 5, 'rgba(250,246,236,0.6)');
    });
    // ---- 外の くちびる（右。あつい ふち）----
    const ap = [[4, -12, 1], [13, -11], [22, -4], [27.6, 8], [30.4, 24], [29.4, 42], [24, 56], [15, 66], [6, 72.6], [1.4, 78, 1], [-1.6, 71], [-4, 57], [-5.6, 40], [-5.6, 20], [-4, 4], [-0.6, -6]];
    const lip = [[8, -14.4], [20, -15], [26, -14], [32.4, -8.6], [39, 4], [42.4, 20], [42, 36], [39, 50], [32, 61], [22, 69.4], [12, 74], [5, 76], [1.4, 78, 1], [6, 72.6], [15, 66], [24, 56], [29.4, 42], [30.4, 24], [27.6, 8], [22, -4], [13, -11], [4, -12, 1]];
    shape(ctx, lip, lgrad(ctx, 28, 0, 43, 0, ['#fbf2e2', '#f0e0c4', '#d4b48a']), edge, 0.5);
    within(ctx, lip, () => {
      // こげちゃの うねが 2本ずつ（くちびるを よこぎる）。内の ふちの 2本の あいだに 白い 歯。
      // 間かくと 長さは ふぞろいで、両はしほど 小さい（同じ 形を ならべると けんばんに 見えた）
      const inner = resample([[13, -11], [22, -4], [27.6, 8], [30.4, 24], [29.4, 42], [24, 56], [15, 66], [6, 72.6]], 101);
      const outer = resample([[20, -15], [32.4, -8.6], [39, 4], [42.4, 20], [42, 36], [39, 50], [32, 61], [22, 69.4], [10, 74.6]], 101);
      const bars = [];
      const teeth = [];
      const wash = [];
      for (const [t, sc] of [[0.08, 0.6], [0.2, 0.85], [0.32, 1], [0.44, 1.05], [0.56, 1], [0.68, 0.95], [0.8, 0.8], [0.91, 0.6]]) {
        const i0 = Math.round((t - 0.03) * 100);
        const i1 = Math.round((t + 0.03) * 100);
        wash.push([...inner.slice(i0, i1 + 1), ...outer.slice(i0, i1 + 1).reverse().map(([x, y], j, arr) => {
          const [ix, iy] = inner[i1 - j];
          return [ix + (x - ix) * (0.6 + sc * 0.3), iy + (y - iy) * (0.6 + sc * 0.3)];
        })]);
        for (const d of [-0.016, 0.016]) {
          const i = Math.round((t + d) * 100);
          const a = inner[i];
          const b = outer[i];
          bars.push([[a[0] - (b[0] - a[0]) * 0.1, a[1] - (b[1] - a[1]) * 0.1], [a[0] + (b[0] - a[0]) * (0.55 + sc * 0.3), a[1] + (b[1] - a[1]) * (0.55 + sc * 0.3)]]);
        }
        const [tx, ty] = inner[Math.round(t * 100)];
        const [ox, oy] = outer[Math.round(t * 100)];
        const l = Math.hypot(ox - tx, oy - ty) || 1;
        teeth.push([tx + ((ox - tx) / l) * 1.3, ty + ((oy - ty) / l) * 1.3, 1.2 * sc + 0.5]);
      }
      // 2本の うねの したじ（2本を 1つの まだらに つなぐ ちゃいろ）→ こい うね 2本 → あいだの 白い 歯
      // （同じ はばの 線を 同じ 間かくで ならべると はしごや けんばんに 見えた）
      ctx.beginPath();
      for (const W of wash) trace(ctx, W, true);
      ctx.fillStyle = 'rgba(120,62,26,0.6)';
      ctx.fill();
      segsAt(ctx, bars, 'rgba(76,34,12,0.92)', 2.2);
      dotsAt(ctx, teeth, 'rgba(255,252,244,0.98)');
      // くちびるの 外がわの へり（あかるい）
      stroke(ctx, [[32.4, -8.6], [39, 4], [42.4, 20], [42, 36], [39, 50], [32, 61]], 'rgba(255,250,240,0.55)', 1.6);
    });
    // ---- 口の 中（つやの ある オレンジ）----
    shape(ctx, ap, rgrad(ctx, 18, 22, 44, ['#f6a654', '#ee8a38', '#e06e24', '#c8561a']), 'rgba(80,36,12,0.8)', 0.5);
    within(ctx, ap, () => {
      // おくは こく あかい（からの 中へ つづく かげ）。口の 左上から 中へ
      ctx.fillStyle = rgrad(ctx, 6, 0, 26, ['rgba(140,36,8,0.55)', 'rgba(140,36,8,0)']);
      ctx.fillRect(-10, -16, 50, 60);
      // 内の くちびる（じく）: 口の 左の ふちに そって 弓なりに まがる こげちゃの 帯に、白い ななめの ひだ（ふぞろい。上ほど うすい）
      // （まっすぐな 帯に 同じ 間かくの 白い 目もりだと ファスナーや ものさしに 見えた）
      const colR = [[0, -6], [1.6, 4], [1.8, 20], [1, 38], [0.6, 54], [1.2, 66], [2.4, 76]];
      shape(ctx, [[-8, -8], ...colR, [-8, 78]], 'rgba(92,40,16,0.9)', null);
      const folds = [];
      let fy = 2;
      while (fy < 68) {
        const k = (fy - 2) / 66;
        const xl = -5.2 + Math.abs(fy - 34) * 0.02;
        const len = 2.8 + rnd() * 2.4 + k * 1.2;
        folds.push({ pts: [[xl, fy], [xl + len * 0.55, fy + 0.6], [xl + len, fy + 1.8 + rnd() * 0.8]], a: 0.3 + 0.65 * k, w: 0.8 + rnd() * 0.6 + k * 0.3 });
        fy += 4.6 + rnd() * 4;
      }
      for (const f of folds) stroke(ctx, f.pts, `rgba(250,244,230,${f.a.toFixed(2)})`, f.w);
      // つや（ぬれた ような 光の すじ）
      stroke(ctx, [[14, -6], [22, 0], [27, 12]], 'rgba(255,240,214,0.7)', 2);
      stroke(ctx, [[25, 30], [24.6, 40], [21, 50]], 'rgba(255,232,200,0.45)', 1.4);
    });
    // ---- 水管の みぞ（下。すこし 左へ ねじれる）----
    // （みぞを こい いろで 下まで ぬると から から 出た くきに 見えた。うすい オレンジの ほそい みぞに する）
    const canal = [[1.4, 76.6], [-0.2, 80.6], [-2.2, 85], [-4.6, 89], [-5.6, 88.4], [-4, 84.4], [-2.4, 80], [-1, 75.4]];
    shape(ctx, canal, vgrad(ctx, 74, 92, ['#d8742c', 'rgba(200,120,70,0.7)']), 'rgba(90,44,16,0.5)', 0.35);
  },
};

// ---------- アオミノウミウシ ----------

// アオミノウミウシ（上から・あたまが 左。おなか（あし）を 上に して 水面に うかぶ すがた）: ほそながい からだは
// あたまから うしろへ ほそく なり、ながく とがった しっぽに なる（長さは はばの 6ばい くらい）。
// からだの よこに 手の ような でっぱりが 3くみ（みじかい えの 先に ゆびの ような 突起（さいかく）が 8〜13本 おうぎに ひろがる。
// いちばん 前の くみが いちばん 大きく、うしろほど 小さい）。上に むいた がわは あざやかな こい 青で、まんなかと ふちに こい 紺の すじ。
// ゆびは 青く、先が 銀色っぽく 白い。あたまの 前に 小さな しょっかく。まわりに うすい 水の わ（うかんで いる しるし）。
// - アオウミウシ（はう すがた・青に きいろい すじ・オレンジの つの）、カツオノエボシ（ほのある うきぶくろ）と ちがう
// - トカゲ・ヤモリ・おもちゃに 見えない ように: 手は 5本ゆびに しないで たくさんの ほそい ゆびの おうぎに し、えは みじかく、
//   あたまに 目を 描かない（ウミウシの 目は 見えない）。からだは うすく ひらたい リボン
const blueDragon = {
  group: 'seaslug', level: 2, similar: ['nudibranch', 'manofwar', 'clione'],
  box: [-86, -50, 92, 50],
  draw(ctx) {
    const rnd = seeded(9701);
    const navy = '#0c1c66';
    // 水面の さざなみ: しっぽの よこに みじかく ほそく 2本だけ（ゆびから はなす）。
    // （4本 おくと かげで うかんだ くろい ミミズに、からだを よこぎる きらめきの 線は ひっかききずに 見えた）
    for (const [x, y, l] of [[54, -20, 9], [60, 19, 8]]) {
      const L = [];
      for (let k = 0; k <= 6; k++) L.push([x + (l * k) / 6, y + Math.sin(k * 1.6) * 0.6]);
      stroke(ctx, L, 'rgba(120,168,224,0.3)', 0.55);
    }
    // からだの 芯（左の あたま → 右の しっぽ）
    const spineP = [[-80, 0], [-62, -0.6], [-40, 0.4], [-16, 0], [10, -0.6], [36, 0.4], [62, 0], [90, 1]];
    // しっぽは ゆっくり ほそく なり、さいごの 3ぶんの 1も すこし はばを のこして から とがる（まっすぐな 針に 見えない ように）
    // （あたまを ほそく して くびの うしろで ふくらませると トカゲの あたまと くびに 見えた。ウミウシは 前の はしが まるく いちばん ひろく、
    //   くびれずに うしろへ だんだん ほそく なる）
    const B = snake(spineP, [17, 24.6, 24.6, 22.6, 18.6, 14.6, 10.6, 7.8, 5.6, 3.6, 1.8, 0.3], 64);
    // 手（さいかくの くみ）: 体の ふちから みじかい えを 出し、先に ほそい ゆびを おうぎに ひろげる
    const hand = (x, sd, size, n, fwd, seed) => {
      const r2 = seeded(seed);
      const i = Math.max(0, Math.min(63, Math.round(((x + 80) / 170) * 63)));
      const base = sd < 0 ? B.up[i] : B.down[i];
      // え の むき（外がわ。sd = -1 が 上、fwd ＞ 0 で 前（左）へ かたむく）
      const ax = Math.cos(sd < 0 ? -PI / 2 - fwd : PI / 2 + fwd);
      const ay = Math.sin(sd < 0 ? -PI / 2 - fwd : PI / 2 + fwd);
      // （えを ながく すると あしと ゆびに 見え、トカゲや イモリに 見えた。え は ごく みじかく）
      const stalkL = size * 0.08;
      const tip = [base[0] + ax * stalkL, base[1] + ay * stalkL];
      const fingers = [];
      for (let k = 0; k < n; k++) {
        const f = n === 1 ? 0.5 : k / (n - 1);
        // おうぎは ひろく（180°ちかく）、ゆびは すこし うしろへ そる（まっすぐ 外へ むけると ほうきや ヤシの 木に 見えた）
        const a = Math.atan2(ay, ax) + (f - 0.5) * 2.9 + (r2() - 0.5) * 0.12;
        // ゆびの 長さは 1本ずつ ふぞろい（そろった 長さは 手の ゆびに 見える）
        const L = size * (0.62 + 0.42 * Math.sin(f * PI)) * (0.7 + r2() * 0.5);
        const bend = 0.18 * -sd + (r2() - 0.5) * 0.25;
        const p0 = [tip[0] + Math.cos(a) * size * 0.06, tip[1] + Math.sin(a) * size * 0.06];
        const p1 = [p0[0] + Math.cos(a) * L * 0.5, p0[1] + Math.sin(a) * L * 0.5];
        const p2 = [p0[0] + Math.cos(a + bend) * L, p0[1] + Math.sin(a + bend) * L];
        fingers.push({ pts: [p0, p1, p2], w: size * 0.11 });
      }
      // え（みじかく ふとい）
      const S = snake([[base[0] - ax * 4, base[1] - ay * 4], [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2], tip], [size * 0.4, size * 0.32, size * 0.34], 16);
      // ゆび: はしから まんなかへ（まんなかの ゆびが 上）
      const order = [];
      for (let k = 0; k < n; k++) order.push(k);
      order.sort((p, q) => Math.abs(q - (n - 1) / 2) - Math.abs(p - (n - 1) / 2));
      for (const k of order) {
        const { pts, w } = fingers[k];
        // ゆび（さいかく）は やわらかい ふくろ: 先まで ほぼ 同じ ふとさで、先は まるい（とがった ほそい とげの ふさは はねかざりや
        // トカゲの ゆびに 見えた）
        const F = snake(pts, [w * 0.85, w, w * 0.95, w * 0.8], 16);
        shape(ctx, F.outline, lgrad(ctx, pts[0][0], pts[0][1], pts[2][0], pts[2][1], ['#1a46c8', '#2a64e0', '#6e9cf0', '#d8e6fa']), 'rgba(10,26,96,0.75)', 0.35);
        // （先に ふちどりの ある 玉を つけると まち針や たんぽぽの わたげに 見えた。ふちどり なしの 小さな まるみ だけ）
        oval(ctx, pts[2][0], pts[2][1], w * 0.42, w * 0.42, '#c8dcf8', null);
        stroke(ctx, F.c.slice(2, 13).map(([px, py]) => [px - 0.25, py - 0.3]), 'rgba(220,236,255,0.4)', w * 0.25);
      }
      shape(ctx, S.outline, lgrad(ctx, base[0], base[1], tip[0], tip[1], ['#163cb4', '#1e4cd0']), 'rgba(10,26,96,0.75)', 0.4);
    };
    // 3くみ × 左右（前ほど 大きく、ゆびが 多い。前の くみは すこし 前へ、うしろの くみは うしろへ むく）
    // （2かいめの 名前を かくした テスト: 3くみを からだの 前・なか・うしろに 同じ 間かくで ならべると、まえあし・うしろあしの ある
    //   イモリ・トカゲに 見えた。ほんものの アオミノウミウシは 3くみが からだの 前の はんぶんに よって ならび、その うしろが
    //   ながい しっぽ。くみの 間を つめて 前へ よせる）
    for (const sd of [-1, 1]) {
      hand(-52, sd, 25, 15, 0.34, 9702 + sd);
      hand(-28, sd, 19.5, 12, 0.06, 9704 + sd);
      hand(-6, sd, 14.6, 9, -0.2, 9706 + sd);
    }
    // からだ（上に むいた あしの がわ）: あざやかな 青。ふちと まんなかに こい 紺の すじ
    shape(ctx, B.outline, lgrad(ctx, 0, -12, 0, 12, ['#3a72ea', '#2252d4', '#1c46c2', '#163aa8']), navy, 0.6);
    within(ctx, B.outline, () => {
      // ふちの 紺（はばを すこし ゆらす）
      shape(ctx, B.outline, null, 'rgba(12,28,102,0.85)', 3.2);
      // まんなかの こい すじ（あたまから しっぽへ ほそく）
      const mid = snake(spineP.slice(1), [5, 5.6, 4.6, 3.6, 2.6, 1.4, 0.4], 48);
      shape(ctx, mid.outline, 'rgba(10,24,92,0.8)', null);
      // うすい 白っぽい 青の てり（ふちの すぐ 内がわ と まんなかの すじの わき）
      stroke(ctx, B.up.slice(4, 44).map(([x, y]) => [x, y + 3.4]), 'rgba(190,214,255,0.4)', 1.6);
      stroke(ctx, B.c.slice(4, 40).map(([x, y]) => [x, y - 4.2]), 'rgba(170,200,255,0.3)', 1.4);
      // こまかい つぶ（青の むら）
      const dd = [];
      for (let k = 0; k < 90; k++) dd.push([-78 + rnd() * 150, (rnd() * 2 - 1) * 11, 0.3 + rnd() * 0.4]);
      dotsAt(ctx, dd, 'rgba(160,196,255,0.35)');
    });
    // あたまの 前の 小さな しょっかく（2つい: 口の よこの みじかい もの と その うしろの ちいさな もの）
    for (const sd of [-1, 1]) {
      // （ながい しょっかくを ななめ 外へ 出すと トカゲの つのや ナマズの ひげに 見えた。ごく 小さく 前へ）
      const t1 = snake([[-80, sd * 3], [-84, sd * 4.4], [-86.6, sd * 5.6]], [1.8, 1.3, 0.6], 12);
      shape(ctx, t1.outline, '#2a5ad8', 'rgba(10,26,96,0.8)', 0.35);
      // （2本めの しょっかくは あたまの 小さな つのに 見えた（トカゲ）ので 描かない）
    }
    gloss(ctx, B.outline, -50, -6, 24, 0.2);
  },
};

// ---------- ガンガゼ ----------

// ガンガゼ（上から。ムラサキウニと 同じ むき）: から は 小さく まるい（はばは 絵の はばの 6〜7ぶんの 1）。
// とげは とても ながく はりの ように ほそい くろ（いちばん ながい とげは から の はばの 3ばい）。あいだに みじかい とげも まじる。
// とげの すきまから から の てっぺんが 見える: まんなかの もりあがった あな（肛門の つつ）を オレンジいろの わが かこむ。
// その まわりに 白い てんが 5つ、から の 5本の すじに そって 青く ひかる 小さな 点（うすく。こい 青の 線は アオスジガンガゼの しるし）。
// - ムラサキウニ（ふとく みじかい とげが びっしりで から が かくれる・オレンジの わ なし）と ちがう。おとなは とげが ぜんぶ くろ
const longSpinedUrchin = {
  group: 'echinoderm', level: 2, similar: ['urchin', 'crownofthorns', 'slatePencilUrchin', 'bafunUrchin'],
  box: [-92, -90, 92, 88],
  draw(ctx) {
    const rnd = seeded(9801);
    const R = 17; // から の はんけい（とげの ねもとの まるい から が 見える 大きさ）
    // とげ 1本（つけね (bx, by) から a の むきへ len）。はりの ように ほそく とがる。光の がわ（左上）に ほそい てり
    const needle = (bx, by, a, len, w, col) => {
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      const tx = bx + ux * len;
      const ty = by + uy * len;
      const nx = -uy * w * 0.5;
      const ny = ux * w * 0.5;
      shape(ctx, [[bx + nx, by + ny], [bx + ux * len * 0.5 + nx * 0.6, by + uy * len * 0.5 + ny * 0.6], [tx, ty, 1], [bx + ux * len * 0.5 - nx * 0.6, by + uy * len * 0.5 - ny * 0.6], [bx - nx, by - ny]], col, null);
      // てりは 光に むいた とげ だけ
      const lit = -ux * 0.6 - uy * 0.8;
      if (lit > -0.2) stroke(ctx, [[bx + ux * 2 - nx * 0.4, by + uy * 2 - ny * 0.4], [bx + ux * len * 0.6, by + uy * len * 0.6]], `rgba(170,170,190,${0.2 + lit * 0.25})`, w * 0.22, false);
    };
    // ① よこ（から の ふち）から のびる ながい とげ: ほぼ ひとしい 間かくで ぜんぶの むきへ（ほしの ように）。長さは 1本ずつ ちがい、
    //   みじかい ものも まじる
    const back = [];
    const N = 84;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2 + (rnd() - 0.5) * 0.07;
      const short = rnd() < 0.28;
      const len = short ? 22 + rnd() * 24 : 54 + rnd() * 20 + (rnd() < 0.3 ? 6 : 0);
      back.push([a, len, short]);
    }
    // （1点から まっすぐ ひとしく ひろがる 細い 線は 花火・ばくはつの 絵に 見えた。とげは ねもとが ふとい はりで、
    //   つけねを から の 面に ちらし、むきを すこし ずつ ずらして となりの とげと ところどころ 交わらせる）
    for (const [a, len, short] of back) {
      const r0 = R * (0.55 + rnd() * 0.4);
      const off = (rnd() - 0.5) * 0.9; // つけねを わきへ ずらす
      const bx = Math.cos(a + off) * r0;
      const by = Math.sin(a + off) * r0;
      needle(bx, by, a + (rnd() - 0.5) * 0.24, len, short ? 2 : 2.8, short ? '#1c1820' : '#0e0c12');
    }
    // ② から（こい むらさきがかった くろ）
    const test = ell(0, 0, R, R * 0.97, 30);
    shape(ctx, test, rgrad(ctx, -5, -5, R * 1.4, ['#4a3a50', '#2a2030', '#120c16']), '#08060a', 0.5);
    within(ctx, test, () => {
      // とげの つけねの いぼ（5本の 帯に そって ならぶ。ふぞろい）
      const tb = [];
      for (let k = 0; k < 10; k++) {
        const a0 = (k / 10) * PI * 2 + 0.31;
        for (let r = 8.6; r < R; r += 2.2) tb.push([Math.cos(a0 + (rnd() - 0.5) * 0.2) * r, Math.sin(a0 + (rnd() - 0.5) * 0.2) * r, 0.7 + rnd() * 0.3]);
      }
      dotsAt(ctx, tb, 'rgba(120,100,130,0.5)');
      // 青く ひかる 小さな 点（5本の すじに そって 2〜3こ。うすく 小さく）
      const bl = [];
      for (let k = 0; k < 5; k++) {
        const a0 = (k / 5) * PI * 2 - PI / 2 + PI / 5;
        for (const r of [12.6, 14.2]) if (rnd() < 0.8) bl.push([Math.cos(a0) * r + (rnd() - 0.5), Math.sin(a0) * r + (rnd() - 0.5), 0.5 + rnd() * 0.2]);
      }
      dotsAt(ctx, bl, 'rgba(90,170,255,0.6)');
      // 5本の 帯（管足の あなの 2れつ）: てっぺんから ふちへ。まるい ボールの 上の 面と わかる（ひとみの まわりの 虹彩に 見せない）
      const pores = [];
      for (let k = 0; k < 5; k++) {
        const a0 = (k / 5) * PI * 2 - PI / 2 + PI / 5;
        for (let r = 9; r < R; r += 1.3) for (const sd of [-1, 1]) {
          const w = 0.9 + (r - 9) * 0.12;
          pores.push([Math.cos(a0) * r - Math.sin(a0) * w * sd, Math.sin(a0) * r + Math.cos(a0) * w * sd, 0.42]);
        }
      }
      dotsAt(ctx, pores, 'rgba(170,150,180,0.55)');
      // 白い てん 5つ（てっぺんの まわり。大きさを すこし ずつ かえる）
      const wh = [];
      for (let k = 0; k < 5; k++) {
        const a0 = (k / 5) * PI * 2 - PI / 2 + PI / 5 + (rnd() - 0.5) * 0.1;
        // （カードの 大きさでも 面で 見える 大きさ）
        const rr = 10.2 + rnd() * 1.2;
        wh.push([Math.cos(a0) * rr, Math.sin(a0) * rr, 1.4 + rnd() * 0.6]);
      }
      dotsAt(ctx, wh, 'rgba(250,248,240,0.95)');
      // オレンジの わ と まんなかの もりあがった あな（肛門の つつ）
      // （きれいな まるい ふとい わは うきわや 目玉に 見えた。つつの ねもとの すこし いびつな 細めの わ）
      const ring = [];
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * PI * 2;
        const r = 7.6 + 0.5 * Math.sin(a * 3 + 1) + 0.3 * Math.sin(a * 5);
        ring.push([0.3 + Math.cos(a) * r, 0.3 + Math.sin(a) * r * 0.94]);
      }
      shape(ctx, ring, rgrad(ctx, -2, -2, 9, ['#ffb054', '#f08a24', '#c8601a']), 'rgba(60,24,6,0.7)', 0.35);
      // つつは まるい 黒い 玉に しない（目玉に 見える）: すこし いびつな もりあがりで、左上に てり、先に 小さな あな
      // （まるい こい ふくらみに 黒い あなだと ひとみに 見え、オレンジの わと あわせて 目玉に 見えた。
      //   つつは すけた うすい むらさきの ふくろで、左上に つや。あなは 先の 小さな くぼみ だけ）
      shape(ctx, [[-4.6, 0.6], [-3.6, -3.4], [0, -4.8], [3.8, -3.6], [5, 0.4], [3.4, 4], [-0.4, 5], [-3.6, 3.6]], rgrad(ctx, -1.6, -2, 6.4, ['#c4b0c8', '#8a7494', '#4c3a56']), 'rgba(30,16,36,0.7)', 0.3);
      oval(ctx, -1.6, -1.8, 1.6, 1, 'rgba(255,250,255,0.55)', null, 0, -0.6);
      oval(ctx, 0.8, 0.8, 0.7, 0.5, 'rgba(40,24,44,0.6)');
      ctx.fillStyle = rgrad(ctx, -5, -6, 14, ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0)']);
      ctx.fillRect(-R, -R, R * 2, R * 2);
    });
    // ③ から の 上の 面から ななめ 外へ のびる とげ（上から 見ると みじかく 見える）。から の ふちから 出し、
    // てっぺんの オレンジの わ と 白い てんの 上は あけて おく
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * PI * 2 + (rnd() - 0.5) * 0.2;
      // ねもとは から の 上の 面（白い てんの 外）。から の ふちに かぶさる ＝ とげの はえた まるい から
      const r0 = R * (0.8 + rnd() * 0.14);
      needle(Math.cos(a) * r0, Math.sin(a) * r0, a + (rnd() - 0.5) * 0.4, 14 + rnd() * 26, 2.2, '#100c14');
    }
  },
};

// ---------- スカシカシパン ----------

// スカシカシパンの 形（上から）: ほぼ まるい ひらたい 円ばん（はんけい 70）。5本の ほそながい あな（からだを つきぬける）は
// 花びらの 先の 外がわに あり、まんなかと ふちの あいだから ふちの ちかくまで のびる（両はしは まるい）。
// まんなかに 5まいの 花びらの もよう（こまかい あなの 列。はんけいの 3ぶんの 1 ほど）。あなは 1つ 前（上）に むく
const SD_R = 70;
const SD_ANG = [0, 1, 2, 3, 4].map((k) => -PI / 2 + (k * 2 * PI) / 5);
function sandDisc() {
  const pts = [];
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * PI * 2;
    // まうしろ（下）が すこし まっすぐ ぎみ。5つの 花びらの むきに ほんの すこし ふくらむ
    const r = SD_R * (1 + 0.012 * Math.cos(5 * (a + PI / 2)) - 0.02 * Math.max(0, Math.sin(a)) ** 6);
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}
// あな 1つ（ほそながい かぎあなの 形。r0 → r1、はば w）。dir = -1 で ぎゃく まわり（円ばんから くりぬく ため）
function sandSlot(a, r0, r1, w, dir = -1) {
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const nx = -uy;
  const ny = ux;
  const h = w / 2;
  const half = (c, f0) => {
    const out = [];
    for (let k = 0; k <= 8; k++) {
      const f = f0 + (k / 8) * PI;
      out.push([ux * c + (ux * Math.cos(f) + nx * Math.sin(f)) * h, uy * c + (uy * Math.cos(f) + ny * Math.sin(f)) * h]);
    }
    return out;
  };
  // 先の まるい はし（-n → 外 → +n）と、ねもとの まるい はし（+n → 内 → -n）
  const pts = [...half(r1 - h, -PI / 2), ...half(r0 + h, PI / 2)];
  return dir < 0 ? pts.reverse() : pts;
}
const SD_SLOTS = SD_ANG.map((a, k) => sandSlot(a + [0.02, -0.03, 0.01, -0.01, 0.03][k], 30 + (k % 2) * 1.2, 61 - (k % 3) * 1.4, 6.2 - (k % 2) * 0.5));
// 円ばんの 面（あなを くりぬいた 形）で ぬる・切りぬく
function sandPath(ctx, disc) {
  ctx.beginPath();
  trace(ctx, disc, true);
  for (const sl of SD_SLOTS) trace(ctx, sl, true);
}
function sandWithin(ctx, disc, fn) {
  ctx.save();
  sandPath(ctx, disc);
  ctx.clip();
  fn();
  ctx.restore();
}
// 花びらの もよう: 花びら 1まいに 2れつ（内と 外）の こまかい あなの ならび。まんなかで ほそく、なかほどで ひろく、先で とじる
function petalRows(ctx, col, r, len = 25, wid = 7) {
  const list = [];
  SD_ANG.forEach((a) => {
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    for (const side of [-1, 1]) {
      for (const k of [1, 0.62]) {
        for (let i = 1; i <= 15; i++) {
          const t = i / 16;
          const d = 3 + t * len;
          const h = Math.sin(t * PI) ** 0.8 * wid * k * side;
          list.push([ux * d - uy * h, uy * d + ux * h, r]);
        }
      }
    }
  });
  dotsAt(ctx, list, col);
}

// スカシカシパン 1まいめ（生きて いる すがた・上から）: ひらたい 円ばんで、ぜんたいが みじかく こまかい とげ（ビロードの よう）で おおわれ、
// こげちゃ〜むらさきがかった ちゃいろ。花びらの もようは とげごしに うすく 見える。ふちは とげで すこし けば立つ。
// - クッキー・ボタン・花に 見えない ように: こがね色に しない（くすんだ むらさきちゃ）、ふちを けば立たせ、あなを ほそながく つきぬけさせる
//   （紙の 白が 見える）。ムラサキウニ（とげの ながい ボール）・ヒトデ（うで）と ちがう
const sandDollar = {
  group: 'echinoderm', level: 2, similar: ['urchin', 'starfish', 'bafunUrchin'],
  box: [-72, -72, 72, 72],
  draw(ctx) {
    const disc = sandDisc();
    const rnd = seeded(9901);
    // ふちの けば（みじかい とげが りんかくから すこし 出る）
    // （みじかい けばが 見えないと、まるい ひらたい ちゃいろの 円ばんは チョコの クッキーや パンケーキに 見えた。
    //   ふちの とげを はっきり 出して、りんかく（かげの 絵）でも けば立って 見える ように）
    const fz = [];
    for (let i = 0; i < 520; i++) {
      const a = (i / 520) * PI * 2 + rnd() * 0.01;
      const r = SD_R * (1 + 0.012 * Math.cos(5 * (a + PI / 2))) - 1;
      const l = 2 + rnd() * 2.2;
      const b = a + (rnd() - 0.5) * 0.9;
      fz.push([[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * r + Math.cos(b) * l, Math.sin(a) * r + Math.sin(b) * l]]);
    }
    segsAt(ctx, fz, 'rgba(66,46,56,0.75)', 0.5);
    sandPath(ctx, disc);
    // 色は むらさきがかった はいいろの ちゃいろ（こげちゃ 1色だと チョコレートに 見えた）
    ctx.fillStyle = rgrad(ctx, -22, -24, 100, ['#8a7680', '#6c5a66', '#544350', '#3c2e3a']);
    ctx.fill();
    sandWithin(ctx, disc, () => {
      // ビロードの とげ: こまかい 点と みじかい 線（むきは まんなかから 外へ）
      const lt = [];
      const dk = [];
      for (let i = 0; i < 1400; i++) {
        const a = rnd() * PI * 2;
        const r = Math.sqrt(rnd()) * SD_R;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        (i % 2 ? lt : dk).push([x, y, 0.35 + rnd() * 0.3]);
      }
      dotsAt(ctx, dk, 'rgba(40,24,30,0.4)');
      dotsAt(ctx, lt, 'rgba(200,176,170,0.3)');
      // ビロードの つやの むら: とげの ねる むきが 場所ごとに ちがうので、あかるい ところと くらい ところが ふぞろいに できる
      // （つやの むらと みじかい とげの すじは やいた おかしには ない ＝ 毛の はえた 生きもの）
      for (let k = 0; k < 7; k++) {
        const a = rnd() * PI * 2;
        const r = 18 + rnd() * 44;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        const rr = 10 + rnd() * 12;
        ctx.fillStyle = rgrad(ctx, x, y, rr, [k % 2 ? 'rgba(206,186,196,0.2)' : 'rgba(30,18,26,0.2)', 'rgba(0,0,0,0)']);
        ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      // （2かいめの 名前を かくした テストでも クッキー・ボタンに 見えた。ひらたい まるい 円ばんに あな 5つは この 種類 そのものの
      //   形で、名前の「カシパン（おかしの パン）」も そこから きて いる ので 形は かえない。そのかわり、とげの けなみを
      //   はっきり 見せて「毛の はえた 生きもの」を 先に 読ませる: みじかい とげを ふやし、場所ごとに ねる むきを うねらせる）
      const nap = [];
      for (let i = 0; i < 2000; i++) {
        const a = rnd() * PI * 2;
        const r = Math.sqrt(rnd()) * SD_R;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        const b = a + 0.6 + Math.sin(r * 0.08 + a * 2) * 0.8;
        const l = 1.6 + rnd() * 1.2;
        nap.push([[x, y], [x + Math.cos(b) * l, y + Math.sin(b) * l]]);
      }
      segsAt(ctx, nap.slice(0, 1000), 'rgba(196,174,186,0.34)', 0.32);
      segsAt(ctx, nap.slice(1000), 'rgba(30,16,26,0.36)', 0.32);
      // 花びらの もよう: 花びらの 面は とげが みじかく すこし あかるい。あなの 列から 小さな 管足（くだの あし）が
      // ならんで 出て いる（生きて いる しるし。ウニの なかまの あし）
      petalRows(ctx, 'rgba(226,206,210,0.42)', 0.55);
      const feet = [];
      SD_ANG.forEach((a) => {
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        for (const side of [-1, 1]) for (let i = 2; i <= 14; i += 1) {
          const tt = i / 16;
          const d = 3 + tt * 25;
          const h = Math.sin(tt * PI) ** 0.8 * 7 * 0.82 * side;
          feet.push([ux * d - uy * h + (rnd() - 0.5) * 0.4, uy * d + ux * h + (rnd() - 0.5) * 0.4, 0.5 + rnd() * 0.25]);
        }
      });
      dotsAt(ctx, feet.map(([x, y, r]) => [x + 0.3, y + 0.4, r]), 'rgba(30,16,26,0.45)');
      dotsAt(ctx, feet, 'rgba(236,218,222,0.6)');
      SD_ANG.forEach((a) => {
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const out = [];
        for (const side of [-1, 1]) for (let i = 0; i <= 10; i++) {
          const t = side < 0 ? i / 10 : 1 - i / 10;
          out.push([ux * (3 + t * 25) - uy * Math.sin(t * PI) ** 0.8 * 7.6 * side, uy * (3 + t * 25) + ux * Math.sin(t * PI) ** 0.8 * 7.6 * side]);
        }
        shape(ctx, out, 'rgba(120,96,96,0.16)', null);
      });
      disc0(ctx, 'rgba(210,190,184,0.6)');
      // まるみ（まんなかが すこし もりあがる）と ふちの うすい へり
      ctx.fillStyle = rgrad(ctx, -18, -22, 56, ['rgba(255,240,236,0.22)', 'rgba(255,240,236,0)']);
      ctx.fillRect(-SD_R, -SD_R, SD_R * 2, SD_R * 2);
      shape(ctx, disc, null, 'rgba(30,16,20,0.3)', 5);
      // あなの ふちの あつみ（右下の かべが 見える）
      for (const sl of SD_SLOTS) {
        shape(ctx, sl, null, 'rgba(30,16,20,0.45)', 2.4);
        stroke(ctx, sl.map(([x, y]) => [x + 0.8, y + 0.8]), 'rgba(200,180,176,0.25)', 0.8);
      }
    });
    shape(ctx, disc, null, 'rgba(46,28,34,0.8)', 0.5);
    for (const sl of SD_SLOTS) shape(ctx, sl, null, 'rgba(46,28,34,0.8)', 0.5);
    // あなの ふちにも みじかい とげ（あなの 中へ すこし 出る。切りぬいた 穴では なく けの はえた からだの すき間）
    const sf = [];
    for (const sl of SD_SLOTS) {
      const R2 = resample([...sl, sl[0]], 46);
      const [cx, cy] = R2.reduce(([a, b], [x, y]) => [a + x / 46, b + y / 46], [0, 0]);
      for (const [x, y] of R2) {
        const dx = cx - x;
        const dy = cy - y;
        const l = Math.hypot(dx, dy) || 1;
        const h = 1 + rnd() * 1.3;
        sf.push([[x, y], [x + (dx / l) * h + (rnd() - 0.5) * 0.8, y + (dy / l) * h + (rnd() - 0.5) * 0.8]]);
      }
    }
    segsAt(ctx, sf, 'rgba(66,46,56,0.7)', 0.45);
  },
};
// まんなかの 小さな 板（生殖孔 4つ と まんなかの 多孔板）
function disc0(ctx, col) {
  dotsAt(ctx, [[0, 0, 1.6]], col);
  dotsAt(ctx, [0, 1, 2, 3].map((k) => [Math.cos(PI / 4 + (k * PI) / 2) * 3.4, Math.sin(PI / 4 + (k * PI) / 2) * 3.4, 0.6]), col);
}

// スカシカシパン 2まいめ（はまに おちて いる から）: しんで とげが とれた 白い から。花びらの もようが こまかい あなの 列で はっきり 見え、
// 面には とげの つけねの こまかい つぶ。5つの あなは きれいに つきぬける（かべの あつみが 見える）
// 2かいめの 名前を かくした テストでも クッキー・コイン・メダルに 見えた（白く まるい 円ばんに 花の もようと あな 5つは
// この から そのものの 形なので かえない）。そこで「はまに おちて いた 生きものの から」と 先に 読める ように、
// ①下に うすい すなはまの ふち（ひくく ほそく）、②とげが とれきらずに のこった ちゃいろっぽい むらさきの けの あと（ふちの 1か所）、
// ③すなつぶ を くわえる
function sandTest(ctx) {
  const disc = sandDisc();
  const rnd = seeded(9911);
  // すなはま（円ばんの 下に ひくく 平たく。両はしと 下に すこし だけ 見える）
  const beach = [[-70, 66, 1], [-50, 60.6], [-20, 62], [10, 61], [40, 62.4], [62, 60], [74, 66, 1], [60, 72], [30, 74.6], [0, 75.4], [-30, 74.4], [-58, 72]];
  shape(ctx, beach, vgrad(ctx, 58, 76, ['#f2ead8', '#e6dcc4', '#d8ccb2']), 'rgba(170,154,120,0.45)', 0.5);
  sprinkle(ctx, beach, 40, 0.4, 'rgba(150,130,96,0.35)', 9915);
  // 円ばんの かげ（すなの 上）
  // （よこに ながい だ円は 点の 計算で 描く。oval は テストの にせの キャンバスで まるとして はかられる）
  shape(ctx, ell(3, 68, 56, 4, 28), 'rgba(120,104,80,0.28)', null);
  sandPath(ctx, disc);
  // 色は つめたい はいいろがかった 白（クリームいろの 円ばんは クッキー・クラッカーに 見えた）
  ctx.fillStyle = rgrad(ctx, -22, -24, 100, ['#fafaf8', '#ececea', '#d9d9d6', '#c4c4c0']);
  ctx.fill();
  sandWithin(ctx, disc, () => {
    // とげの つけねの つぶ（こまかく びっしり。かげ と てり）
    const dk = [];
    const lt = [];
    // （つぶが 小さいと なめらかな 面に なり、クッキーに 見えた。つぶを 大きく ふぞろいに し、かげを こく）
    for (let i = 0; i < 1100; i++) {
      const a = rnd() * PI * 2;
      const r = Math.sqrt(rnd()) * SD_R;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      const rr = 0.4 + rnd() * 0.35;
      dk.push([x + 0.3, y + 0.35, rr]);
      lt.push([x - 0.15, y - 0.2, rr * 0.65]);
    }
    dotsAt(ctx, dk, 'rgba(110,108,100,0.38)');
    dotsAt(ctx, lt, 'rgba(255,255,255,0.85)');
    // 花びら: 内の 面は すこし くぼんで かげ、2れつの あなの 列が こい
    SD_ANG.forEach((a) => {
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      const out = [];
      for (const side of [-1, 1]) for (let i = 0; i <= 10; i++) {
        const t = side < 0 ? i / 10 : 1 - i / 10;
        out.push([ux * (3 + t * 25) - uy * Math.sin(t * PI) ** 0.8 * 7.8 * side, uy * (3 + t * 25) + ux * Math.sin(t * PI) ** 0.8 * 7.8 * side]);
      }
      shape(ctx, out, 'rgba(150,148,138,0.2)', null);
    });
    // 花びら: 内と 外の あなの 対を つなぐ みじかい みぞ（はしごの ような すじ）。まるい 点を ならべると
    // クラッカーの あなに 見えた ので、あな 2つと みぞを 1くみの すじで 描く
    const pp = [];
    SD_ANG.forEach((a) => {
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      for (const side of [-1, 1]) for (let i = 1; i <= 15; i++) {
        const t = i / 16;
        const d = 3 + t * 25;
        const h0 = Math.sin(t * PI) ** 0.8 * 7 * 0.58 * side;
        const h1 = Math.sin(t * PI) ** 0.8 * 7 * 1.04 * side;
        pp.push([[ux * d - uy * h0, uy * d + ux * h0], [ux * d - uy * h1, uy * d + ux * h1]]);
      }
    });
    segsAt(ctx, pp, 'rgba(96,94,86,0.7)', 0.7);
    disc0(ctx, 'rgba(96,94,86,0.8)');
    // とげの のこり: 右の ふち（右上と 右下の あなの あいだ）に すりきれかけた むらさきちゃいろの けが のこる。ふちは ぎざぎざに ちぎれ、
    // 内がわほど うすい（生きて いた ときの ビロードの とげ ＝ 1まいめの 絵と つながる）
    // （くっきりした ふちの 面に すると はった シールに 見えた ので、ふちに そって ぼかした まだらを いくつか かさねる）
    const blots = [[0.02, 66, 11], [0.16, 63, 14], [0.3, 66, 12], [0.44, 62, 13], [0.56, 66, 10], [0.24, 54, 8], [0.4, 52, 7]];
    for (const [a, r, rr] of blots) {
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      ctx.fillStyle = rgrad(ctx, x, y, rr, ['rgba(98,72,88,0.62)', 'rgba(104,78,92,0.4)', 'rgba(110,84,96,0)']);
      ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    const hair = [];
    for (let i = 0; i < 240; i++) {
      const a = -0.06 + rnd() * 0.68;
      const r = 70 - (rnd() * rnd()) * 22;
      const b = a + 0.5 + (rnd() - 0.5) * 0.8;
      hair.push([[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * r + Math.cos(b) * 1.8, Math.sin(a) * r + Math.sin(b) * 1.8]]);
    }
    segsAt(ctx, hair, 'rgba(60,40,52,0.42)', 0.3);
    // すなつぶ（ところどころ）
    const grains = [];
    for (let i = 0; i < 26; i++) {
      const a = rnd() * PI * 2;
      const r = 20 + rnd() * 48;
      grains.push([Math.cos(a) * r, Math.sin(a) * r, 0.5 + rnd() * 0.6]);
    }
    dotsAt(ctx, grains, 'rgba(196,170,120,0.8)');
    ctx.fillStyle = rgrad(ctx, -18, -22, 60, ['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']);
    ctx.fillRect(-SD_R, -SD_R, SD_R * 2, SD_R * 2);
    shape(ctx, disc, null, 'rgba(110,108,100,0.25)', 6);
    for (const sl of SD_SLOTS) {
      shape(ctx, sl, null, 'rgba(100,98,90,0.45)', 2.6);
      stroke(ctx, sl.map(([x, y]) => [x + 0.9, y + 0.9]), 'rgba(255,255,250,0.5)', 0.8);
    }
  });
  shape(ctx, disc, null, 'rgba(110,108,100,0.85)', 0.5);
  for (const sl of SD_SLOTS) shape(ctx, sl, null, 'rgba(110,108,100,0.85)', 0.5);
  // のこった とげが ふちから すこし けば立つ（しみや よごれでは なく とげの あと と わかる ように。1まいめの ふちの けと 同じ）
  const fz = [];
  for (let i = 0; i < 90; i++) {
    const a = -0.06 + (i / 90) * 0.66 + rnd() * 0.004;
    const r = SD_R * (1 + 0.012 * Math.cos(5 * (a + PI / 2))) - 1;
    const l = (1.6 + rnd() * 2) * Math.sin(PI * (i / 90)) ** 0.5;
    const bb = a + (rnd() - 0.5) * 0.9;
    fz.push([[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * r + Math.cos(bb) * l, Math.sin(a) * r + Math.sin(bb) * l]]);
  }
  segsAt(ctx, fz, 'rgba(76,54,66,0.7)', 0.5);
}

// ---------- エチゼンクラゲ ----------

// エチゼンクラゲ（よこから すこし 下から。かさが 上、うでが 下へ たれる）: とても 大きく あつい かさ（はば 156・高さ 68。はばは 高さの 2.3ばい）。
// かさは おもたく あつい ゼリーで、はいいろっぽい うすい ちゃいろ〜クリームいろ。こい ちゃいろの いぼが うすく ちらばる（白い 点では ない）。
// ふちは こまかい まるい ひだ（縁弁）が 40あまり ならぶ（しょっかくは ない）。
// かさの 下に みじかく ふとい 柱が あり、そこから ふとい うでが 8本（長さは かさの 高さ くらい。よこから 見えるのは 6本）。
// うでは ひだひだの くちの かざりで びっしり おおわれる（おうど〜きいろみの ちゃいろ。ふちの 波うった レースの ような ひだが かさなる）。
// うでを 1つの 山に まとめると あげものや ポップコーンを のせた きのこに 見えた ので、1本ずつ すき間を あけて たらす。
// うでから ほそい 糸（あかちゃ〜むらさき）が たくさん、うでの 長さの 1〜1.5ばい たれ、ところどころ ながい こん棒の 形の ものも まじる。
// - タコクラゲ（かさが 高い まるやね・白い 点・うでは 外へ ひらいて 先に 白い こん棒）と かげだけでも ちがう ように:
//   かさは ひくく ひろく（うでの かたまりより ずっと はば広い）、うでは ずんぐりした こぶの ふさ、下に ながい 糸の すだれ。
//   うでを しまの ある 平たい 帯に すると バナナの かわや こしみのに 見えた
// - ミズクラゲ（うすい かさに 4つの わ・ふちに ほそい しょっかく）とも ちがう
const NJ_BW = 78; // かさの はんぶんの はば（いちばん ひろい ところ）
const NJ_RIM = 9; // かさの ふち（手前の だ円の まんなか）の 高さ（y）
const NJ_RX = 72; // ふちの だ円の よこの はんけい（ふちは いちばん ひろい ところより すこし 内がわへ まるまる ＝ あつく おもい かさ）
// かさの 上の りんかく（右の ふち → てっぺん → 左の ふち）。てっぺんは ひらたい あつい ドームで、よこは まるく ふくらんで
// ふちへ すこし 内がわに まがる（よこに 出っぱった つばに すると ぼうしや UFOに 見えた）
function njDome() {
  const pts = [[NJ_RX, NJ_RIM], [NJ_BW - 2.4, 5], [NJ_BW - 0.5, 1]];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * PI;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pts.push([Math.sign(c) * NJ_BW * Math.abs(c) ** (2 / 2.4), -2 - 52 * s ** (2 / 2.4)]);
  }
  pts.push([-NJ_BW + 0.5, 1], [-NJ_BW + 2.4, 5], [-NJ_RX, NJ_RIM]);
  return pts;
}
// かさの ふち（手前の 下がわ）: だ円の 下半分に そって 小さな まるい ひだ（縁弁）を ならべる（左 → 右）
function njRim(n = 44, h = 3, ry = 8, rx = NJ_RX, cy = NJ_RIM) {
  const pts = [];
  for (let j = 0; j < n; j++) {
    for (let k = 0; k <= 4; k++) {
      const u = k / 4;
      const a = PI - ((j + u) / n) * PI;
      const ex = Math.cos(a) * rx;
      const ey = cy + Math.sin(a) * ry;
      // ひだの ふくらみ（外がわ ＝ だ円の 法線の むき）。ひだと ひだの あいだは くびれる
      const nx = Math.cos(a) / rx;
      const ny = Math.sin(a) / ry;
      const l = Math.hypot(nx, ny) || 1;
      const b = h * Math.sin(u * PI) ** 0.7 * (0.8 + 0.2 * Math.sin(j * 2.1));
      pts.push([ex + (nx / l) * b, ey + (ny / l) * b]);
    }
  }
  return pts;
}

const nomuraJellyfish = {
  group: 'jelly', level: 2, similar: ['jellyfish', 'spottedjelly'],
  box: [-81, -54, 81, 150],
  draw(ctx) {
    const rnd = seeded(9951);
    // うで: かさの まんなかの すぐ 下の みじかく ふとい 柱から 8本。よこから 見えるのは 6本
    // （手前の 4本 ＋ そとがわで なかば うしろに かくれた くらい 2本）。1本ずつ 数えられる ように、
    // うでと うでの あいだに 白い すき間 か こい かげを のこす（1つの かたまりに すると あげものや ポップコーンに、
    // 柱を ながく すると きのこの え に 見えた）。
    // うでは つけねで 外へ ひらき、そのあと ほぼ まっすぐ 下へ たれる（長さは かさの 高さ くらい）。
    // [つけねの x, 先の x, 先の y, うしろ？]
    const arms = [
      [-13, -60, 80, true], [13, 61, 79, true],
      [-16, -44, 88, false], [-6, -16, 92, false], [6, 17, 90, false], [16, 45, 87, false],
    ].map(([xb, xt, ty, back], k) => {
      const yb = 20;
      const pts = [];
      for (let i = 0; i <= 21; i++) {
        const t = i / 21;
        // ひらく 量は 上で はやく、下で ゆっくり（まっすぐ たれる）。すこし ゆれる
        const f = 1 - (1 - t) ** 2.2;
        pts.push([xb + (xt - xb) * f + Math.sin(t * 5 + k * 1.7) * 1.1, yb + (ty - yb) * t]);
      }
      return { sp: xt / 56, back, pts };
    });
    // 糸（ほそく 長く 波うつ。うでの 長さの 1〜1.5ばい）と こん棒: うでの なかほど〜先から たれる
    const threads = (a) => {
      const S = a.pts;
      const lines = [[], []];
      // （糸が 少なく みじかいと 根っこ・ふさかざりに 見えた。たくさん ながく ゆらす）
      const n = a.back ? 11 : 18;
      for (let k = 0; k < n; k++) {
        const j = 9 + Math.floor(rnd() * 12);
        const x0 = S[j][0] + (rnd() - 0.5) * 12;
        const y0 = S[j][1] + 2;
        // （下の はしを そろえると すだれを 切った ように 見えた。長さ ふぞろいに）
        const L = Math.min(60 + rnd() * 40, 134 + rnd() * 16 - y0);
        const ph = rnd() * 6;
        const drift = a.sp * (0.2 + rnd() * 0.4);
        const line = [];
        for (let i = 0; i <= 12; i++) line.push([x0 + Math.sin(i * 0.9 + ph) * (1.4 + i * 0.25) + drift * i * 0.75, y0 + (L * i) / 12]);
        lines[k % 2].push(line);
      }
      const cols = a.back ? ['rgba(140,70,66,0.38)', 'rgba(120,70,104,0.34)'] : ['rgba(140,58,52,0.62)', 'rgba(118,58,96,0.55)'];
      lines.forEach((ls, m) => {
        ctx.beginPath();
        for (const l of ls) trace(ctx, l, false);
        ctx.strokeStyle = cols[m];
        ctx.lineWidth = 0.7;
        ctx.lineCap = 'round';
        ctx.stroke();
      });
      // ながい こん棒（先へ だんだん ふとい。すけた むらさきちゃいろ。白く しない ＝ タコクラゲの 白い こん棒と ちがう）
      if (!a.back) {
        const j = 15 + Math.floor(rnd() * 5);
        const x0 = S[j][0] + (rnd() - 0.5) * 6;
        const y0 = S[j][1] + 4;
        const L = Math.min(48 + rnd() * 14, 138 - y0);
        const C = snake([[x0, y0], [x0 + a.sp * 2 + (rnd() - 0.5) * 3, y0 + L * 0.5], [x0 + a.sp * 3.5, y0 + L]], [0.8, 1, 1.4, 2.4, 3.4], 16);
        shape(ctx, C.outline, 'rgba(126,70,90,0.62)', 'rgba(90,40,56,0.5)', 0.35);
      }
    };
    // ひだ 1まい: うでの しん（cx, cy）から よこ（n のむき）へ 出る、ふちの 波うった レースの ような ひらひら。
    // ふちは 小さな 波を いくつも（まるい こぶや 六角の タイルに すると あげものや ポップコーンに 見えた）。
    // 下の ひだが 上の ひだに すこし かさなり、ふちの こい かげと 左上の てりで かさなりが わかる
    const ruffle = (cx, cy, ux, uy, sd, R, ph, waves, col, dk, lt) => {
      const nx = -uy * sd;
      const ny = ux * sd;
      const edge = [];
      const M = 22;
      for (let i = 0; i <= M; i++) {
        const t = i / M;
        const f = -1.2 + t * 2.9; // 上むき〜外〜下むき（ひろい おうぎ ＝ とがった 葉っぱに しない）
        const r = R * (0.84 + 0.16 * Math.abs(Math.sin(t * waves * PI + ph))) * (0.86 + 0.14 * Math.sin(t * PI));
        edge.push([cx + (nx * Math.cos(f) + ux * Math.sin(f) * 0.7) * r, cy + (ny * Math.cos(f) + uy * Math.sin(f) * 0.7) * r]);
      }
      const pts = [[cx - nx * R * 0.3, cy - ny * R * 0.3, 1], ...edge, [cx - nx * R * 0.3 + ux * R * 0.4, cy - ny * R * 0.3 + uy * R * 0.4, 1]];
      shape(ctx, pts, col, null);
      // ふちの かげ（ひだの 下がわ ＝ 光の うら）と、上の ふちの てり
      stroke(ctx, edge.slice(Math.floor(M * 0.35)), dk, 0.55);
      stroke(ctx, edge.slice(0, Math.floor(M * 0.5)).map(([x, y]) => [x - 0.35, y - 0.35]), lt, 0.5);
      // ひだの おりめ（ふちの くぼみから 内へ ごく みじかく。ながく 引くと 花や ほしの 形に 見えた）
      const folds = [];
      for (let q = 1; q < waves; q++) {
        const e = edge[Math.round((q / waves) * M)];
        folds.push([[cx + (e[0] - cx) * 0.72, cy + (e[1] - cy) * 0.72], [e[0], e[1]]]);
      }
      segsAt(ctx, folds, dk, 0.3);
    };
    // うで 1本: こい かげの しん（ひだの すき間が くらく 見える）の 上に、左右の ひだを 上から 下へ かさねる。
    // 間かく・大きさ・波の 数は ふぞろいに（同じ ひだが ならぶと まつぼっくりや はしごに 見える）
    const drawArm = (a) => {
      const S = a.pts;
      const wid = a.back ? [8, 12, 13, 11.5, 7] : [9, 13.5, 15, 13.5, 8];
      const core = snake(S, wid, 22);
      shape(ctx, core.outline, a.back ? '#6e4636' : '#8a5a42', null);
      // 光は 左上: 左の ひだは あかるい 色、右の ひだは くらい 色。うしろの うでは ぜんぶ くらい。
      // （こがねいろの ひだは エビフライ・てんぷらの ころもに 見えた ので、すけた ピンクがかった ちゃいろに する）
      const pal = a.back
        ? { L: ['#a87a62', '#9a6e58'], R: ['#86604c', '#7a5644'], dk: 'rgba(60,30,20,0.7)', lt: 'rgba(230,190,170,0.35)' }
        : { L: ['#dcae8e', '#d2a080', '#c69476'], R: ['#b8846a', '#aa785e', '#9c6c54'], dk: 'rgba(86,42,26,0.8)', lt: 'rgba(255,232,214,0.7)' };
      let j = 1.2 + rnd();
      let sd = rnd() < 0.5 ? -1 : 1;
      while (j < S.length - 0.9) {
        const i = Math.min(S.length - 2, Math.floor(j));
        const [x0, y0] = S[i];
        const [x1, y1] = S[i + 1];
        const l = Math.hypot(x1 - x0, y1 - y0) || 1;
        const ux = (x1 - x0) / l;
        const uy = (y1 - y0) / l;
        const t = j / (S.length - 1);
        const w = core.wAt(t) / 2;
        const R = w * (1.15 + rnd() * 0.35);
        const cx = x0 + -uy * sd * w * 0.15;
        const cy = y0 + ux * sd * w * 0.15;
        // 色は 左右で きっちり わけず まぜる（左右 こうごに あかるい・くらいが ならぶと まつぼっくりや むぎの ほに 見えた）
        const tone = rnd() < (sd < 0 ? 0.75 : 0.3) ? pal.L : pal.R;
        ruffle(cx, cy, ux, uy, sd, R, rnd() * 3, 5 + Math.floor(rnd() * 3), tone[Math.floor(rnd() * tone.length)], pal.dk, pal.lt);
        // ときどき まんなか（手前むき）にも 小さな ひだ
        if (!a.back && rnd() < 0.55) {
          const R2 = w * (0.6 + rnd() * 0.3);
          ruffle(x0 + ux * 1.5 + (rnd() - 0.5) * w * 0.6, y0 + uy * 1.5, ux, uy, -sd, R2, rnd() * 3, 5, pal.L[Math.floor(rnd() * 2)], pal.dk, pal.lt);
        }
        sd = -sd;
        j += 0.55 + rnd() * 0.6;
      }
      // うでの 右がわは かげ（まるい はしら）
      within(ctx, core.outline, () => {
        const [p, q] = [S[10], S[11]];
        const g = lgrad(ctx, p[0] - 9, p[1], q[0] + 9, q[1], ['rgba(255,240,200,0.12)', 'rgba(0,0,0,0)', 'rgba(50,26,6,0.22)']);
        ctx.fillStyle = g;
        const [bx0, by0, bx1, by1] = bbox(core.outline);
        ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
      });
    };
    const B = arms.filter((a) => a.back);
    const F = arms.filter((a) => !a.back);
    for (const a of B) threads(a);
    for (const a of B) drawArm(a);
    // かさの うら（すこし 下から 見るので ふちの 内がわが 見える）
    shape(ctx, ell(0, NJ_RIM + 2, NJ_RX - 3, 9, 40), 'rgba(160,138,108,0.4)', null);
    // 柱（みじかく ふとい。かさの すぐ 下で 8本に わかれる）
    // （柱を かさの 中まで のばして すかすと きのこの え に 見えた。柱は かさの ふちの 下 だけ）
    const col = [[-22, 8], [22, 8], [20, 18], [16, 26], [-16, 26], [-20, 18]];
    shape(ctx, col, lgrad(ctx, -21, 0, 21, 0, ['#c09a86', '#a07a66', '#7c5848']), null);
    for (const a of F) threads(a);
    for (const a of F) drawArm(a);
    // 肩の ひだ（かたの ひだ）: かさの ふちの すぐ 下で 柱を とりまく みじかい ひだ。柱の なめらかな はだを かくす
    for (const [x, y, sd, R] of [[-17, 16, -1, 7], [-8, 19, -1, 6.4], [1, 15, 1, 5.6], [9, 20, 1, 6.6], [18, 15, 1, 7.2], [-2, 22, -1, 5]]) {
      ruffle(x, y, 0.15 * sd, 1, sd, R, x * 0.3, 4, sd < 0 ? '#d4a688' : '#b2806a', 'rgba(86,42,26,0.8)', 'rgba(255,232,214,0.7)');
    }
    // かさ: ひくく ひろい あつい ドーム ＋ 手前の ふちの こまかい ひだ
    const dome = njDome();
    const rim = njRim();
    const bell = [...dome, ...rim];
    // （ぬりつぶした かさは きのこの かさ・ランプの かさに 見えた。ゼリーらしく すこし すかして、
    //   下の ほうで 柱と うでの つけねが うすく 見える ように）
    shape(ctx, bell, vgrad(ctx, -54, 18, ['rgba(222,212,196,0.9)', 'rgba(212,200,180,0.84)', 'rgba(204,190,168,0.72)', 'rgba(196,180,156,0.62)']), null);
    within(ctx, bell, () => {
      // あつい ゼリーの かべ: りんかくの すぐ 内がわが すこし あかるく すけ、その 内が くらい（ぶあつさ）
      const inner = dome.map(([x, y]) => [x * 0.9, NJ_RIM + (y - NJ_RIM) * 0.86]);
      stroke(ctx, inner, 'rgba(120,96,64,0.16)', 6);
      stroke(ctx, dome, 'rgba(250,244,230,0.45)', 3.2);
      // こい ちゃいろの いぼ（大きさ ふぞろい。ドームの はしほど よこに つぶれる）。かげ ＋ 左上の てり
      const wk = [];
      const wl = [];
      let tries = 0;
      while (wk.length < 110 && tries++ < 800) {
        const x = (rnd() * 2 - 1) * 72;
        const u = Math.abs(x) / NJ_BW;
        const top = -2 - 52 * (1 - u ** 2.4) ** (1 / 2.4);
        const y = top + 3 + rnd() * (4 - top);
        const r = 0.45 + rnd() ** 2 * 1.1;
        wk.push([x + 0.3, y + 0.4, r]);
        wl.push([x - r * 0.3, y - r * 0.35, r * 0.5]);
      }
      dotsAt(ctx, wk, 'rgba(120,88,56,0.26)');
      dotsAt(ctx, wl, 'rgba(255,250,236,0.3)');
      // すける ゼリー: かさの 下の ほうに 柱と うでの つけねが うすく すけて 見える（ただの パンや ぼうしに 見せない）
      ctx.fillStyle = rgrad(ctx, 0, 10, 26, ['rgba(176,128,66,0.2)', 'rgba(176,128,66,0.1)', 'rgba(176,128,66,0)']);
      ctx.fillRect(-30, -18, 60, 30);
      ctx.fillStyle = vgrad(ctx, -14, 14, ['rgba(240,232,214,0)', 'rgba(240,232,214,0.3)']);
      ctx.fillRect(-NJ_BW, -14, NJ_BW * 2, 28);
      // 左上から 光（ひろく やわらかい）・右下へ かげ
      ctx.fillStyle = rgrad(ctx, -32, -34, 70, ['rgba(255,253,244,0.42)', 'rgba(255,253,244,0)', 'rgba(90,70,40,0.16)'], -32, -34, 0);
      ctx.fillRect(-NJ_BW - 4, -56, NJ_BW * 2 + 8, 76);
      // ふちの あつい 帯（ひだの ならぶ ところ）: すこし くらく、ひだと ひだの さかいに みじかい みぞ
      const top = njRim(44, 0).map(([x, y]) => [x * 1.02, y - 7]);
      shape(ctx, [...njRim(44, 4), ...top.slice().reverse()], 'rgba(150,126,92,0.3)', null);
      const gr = [];
      for (let j = 1; j < 44; j++) {
        const a = PI - (j / 44) * PI;
        const x = Math.cos(a) * NJ_RX;
        const y = NJ_RIM + Math.sin(a) * 8;
        gr.push([[x * 1.02, y - 4], [x, y + 0.6]]);
      }
      segsAt(ctx, gr, 'rgba(110,86,56,0.45)', 0.55);
      stroke(ctx, top, 'rgba(255,250,236,0.4)', 1.4);
    });
    // ぬれた ゼリーの つや: 左上に ほそい 弓なりの 光の すじ（つやの ない かさは きのこ・ランプの かさに 見えた）
    within(ctx, bell, () => {
      const arc = [];
      for (let k = 0; k <= 12; k++) {
        const a = PI * (1.12 + k * 0.03);
        arc.push([Math.cos(a) * NJ_BW * 0.8, -4 + Math.sin(a) * 44]);
      }
      stroke(ctx, arc, 'rgba(255,255,255,0.55)', 3.4);
      stroke(ctx, arc.slice(2, 9).map(([x, y]) => [x + 3, y + 4]), 'rgba(255,255,255,0.3)', 1.6);
    });
    shape(ctx, bell, null, 'rgba(120,96,62,0.7)', 0.6);
  },
};

export const SPECIES = {
  gooseneckBarnacle,
  slipperLobster,
  bigfinReefSquid,
  giantPacificOctopus,
  pacificOyster,
  tritonTrumpet,
  blueDragon,
  longSpinedUrchin,
  sandDollar,
  nomuraJellyfish,
};

// 見分けポイントの 印の 場所（sea.js の MARK_POINTS と 同じ きまり。marks の じゅんに 1つずつ、描いた ところの 上）
export const MARK_POINTS = {
  gooseneckBarnacle: [[-5, 0], [0.5, 30], [-20, 43.6], [4, -15]],
  nomuraJellyfish: [[-34, -28], [-30, 46], [16, 116]],
  sandDollar: [[0, -44], [0, -14], [-40, 30], null],
  longSpinedUrchin: [[-21, -21], [-7.2, 1], [10.6, 3.9]],
  blueDragon: [[-40, -6], [-56, -30], [6, 3], [74, 0]],
  tritonTrumpet: [[0, -62], [-24, 14], [15, 22], [36.6, 22]],
  pacificOyster: [[20, -22], [72, -14], [14, 26], null],
  giantPacificOctopus: [[6, -34], [-70, -16], [-56, 52]],
  bigfinReefSquid: [[-40, -28], [-30, 6], [26, -11.4]],
  slipperLobster: [[26, -12], [-26, -68], [54, -14], [-16.6, -49.6]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）: 1まいの 絵では つたわりにくい 種類。marks は [見分けポイントの 番号（0から）, x, y]
pacificOyster.alt = { box: [-34, -80, 56, 92], draw: oysterOpen, marks: [[0, -15, 77], [3, 31, 8]] };
sandDollar.alt = { box: [-72, -72, 74, 76], draw: sandTest, marks: [[3, -44, 36], [1, 0, -14], [0, 0, -44]] };
