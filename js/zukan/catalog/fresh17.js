// catalog/fresh17.js — たんすいの ずかん画（v0.54.0 で 足す 分: ベニザケ・ピンポンパール・スイホウガン・ヌートリア・アカテガニ）
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は draw.js と うみの sea.js。
// まず かげ（シルエット）で 分かれる ように した:
//   ベニザケ＝あたまの すぐ うしろから もりあがる 長い こぶ・かぎに まがった 長い 上あご・ほそい おの つけね／
//   ピンポンパール＝まんまるの 玉に 小さく とがった かお・ちょこんと した ひれ／
//   スイホウガン＝ほそながい からだ・せびれの ない せなか・あたまの 下と 前へ はみだす 2つの ふくろ／
//   ヌートリア＝すわって アシの くきを かじる すがた・うしろへ のびる ほそい しっぽ（ねそべる バイカルアザラシと 分ける）／
//   アカテガニ＝ななめに かたむいた 四角い こうら・かたほう もちあげた はさみ（まっすぐ 上から 見た サワガニ・モクズガニと 分ける）
// 5種とも 写真の サイトは（さいごの 直しの ときも）開けなかったので、文の 資料（からだの 比・色・ひれの 説明）と くらべた。写真とは 見くらべて いない。

import {
  PI, ell, trace, shape, stroke, disc, oval, within, vgrad, hgrad, lgrad, rgrad, seeded, resample,
  sprinkle, snake, blob, chain, furFlow, mEye, dots,
} from '../draw.js';
import { eye } from './sea.js';

// ---------- 部品（この ファイルだけ） ----------

const mix = (a, b, t) => a + (b - a) * t;
const mixP = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
// 左右 対称の 形（右はんぶん → ぜんぶ。角の しるしも うつす）
const sym2 = (half) => [...half, ...half.slice(1, -1).reverse().map((p) => (p.length > 2 ? [-p[0], p[1], 1] : [-p[0], p[1]]))];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// たくさんの 線を 1回で 引く（1本ずつ 引くより ずっと はやい）
function lines(ctx, list, color, width, smooth = true) {
  ctx.beginPath();
  for (const l of list) {
    if (smooth) trace(ctx, l, false);
    else l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// 先の 細く なる 線（ひげ・みぞ・しわ）。同じ 太さの 線だと はりがねに 見える
const thread = (ctx, pts, w, color, n = 14) => shape(ctx, snake(pts, w, n).outline, color, null);

// 同じ 色の 毛を 1回で ぬる（りんかくの 毛は 300本 ちかく あるので、1本ずつ ぬると おそい）
function tufts(ctx, list, w, color) {
  ctx.beginPath();
  for (const pts of list) trace(ctx, snake(pts, w, 5).outline, true);
  ctx.fillStyle = color;
  ctx.fill();
}

// ぼけた 光・かげ（まるく とける）
function haze(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.72})`, `rgba(${rgb},${a * 0.26})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// ふちの 内がわの かげ。うすい 線を 16本 かさねて ぼかす（数だんだと 帯の さかいが 見える）。クリップは よぶ 側で
// open = ひらいた 線の ならび（おの つけねの ように、かげを つけない ふちが ある とき）
function rimShade(ctx, pts, wide, a, rgb, steps = 16, open = null) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  ctx.strokeStyle = `rgba(${rgb},${(a * 1.7) / steps})`;
  ctx.beginPath();
  if (open) for (const l of open) trace(ctx, l, false);
  else trace(ctx, pts, true);
  for (let i = 1; i <= steps; i++) {
    ctx.lineWidth = (wide * 2 * i) / steps;
    ctx.stroke();
  }
}

// ひれの 面: まわりの 4本の 線から 中の 点を 出す（u = 前→うしろ、t = つけね→ふち）。すじも ふちと いっしょに まがる
function sheet({ base, tip, front, back }) {
  const N = 21;
  const [B, T, F, K] = [base, tip, front, back].map((l) => resample(l, N));
  const on = (L, v) => {
    const x = clamp(v) * (N - 1);
    const i = Math.min(N - 2, Math.floor(x));
    return mixP(L[i], L[i + 1], x - i);
  };
  return (u, t) => {
    const [b, p, f, k] = [on(B, u), on(T, u), on(F, t), on(K, t)];
    return [0, 1].map((i) => (1 - u) * f[i] + u * k[i] + (1 - t) * b[i] + t * p[i]
      - ((1 - u) * (1 - t) * B[0][i] + u * (1 - t) * B[N - 1][i] + (1 - u) * t * T[0][i] + u * t * T[N - 1][i]));
  };
}

// やわらかい ひれ。つけねの 線は 引かない（からだから 生えて 見える ように。つけねは からだに しずめて おく）。
// stops = つけね→ふちの 色、folds = ひだの かげ [[u, はば, こさ], …]、frill = ふちの なみ
function softFin(ctx, S, { stops, edge, ray, n = 12, frill = 0.5, seed = 3, width = 0.5, folds = [], light = 'rgba(255,255,255,0.22)', split = 0.58, root = false }) {
  const at = sheet(S);
  const r = seeded(seed);
  const ph = r() * 6;
  const M = 30;
  const rim = [];
  for (let i = 1; i <= 7; i++) rim.push(at(0, i / 7.4));
  for (let i = 1; i < M; i++) {
    const u = i / M;
    const k = 1 - (frill * 0.02) * (1 + Math.sin(u * 23 + ph)) * Math.min(1, u * 8, (1 - u) * 8);
    rim.push(at(u, k));
  }
  for (let i = 7; i >= 1; i--) rim.push(at(1, i / 7.4));
  const pts = [[...at(0, 0), 1], ...rim, [...at(1, 0), 1], at(0.5, 0)];
  const [b, p] = [at(0.5, 0), at(0.5, 1)];
  shape(ctx, pts, lgrad(ctx, b[0], b[1], p[0], p[1], stops), null);
  const line = (u, t0, t1, k = 5) => Array.from({ length: k + 1 }, (_, i) => at(u, mix(t0, t1, i / k)));
  within(ctx, pts, () => {
    for (const [u, w, a] of folds) {
      for (let k = 1; k <= 5; k++) {
        const d = (w * k) / 10;
        shape(ctx, [...line(u - d, 0.04, 1.02), ...line(u + d, 0.04, 1.02).reverse()], `rgba(30,10,0,${a / 4})`, null);
      }
    }
    const [rays, lit] = [[], []];
    for (let i = 0; i <= n; i++) {
      const u = clamp((i + (i % n ? (r() - 0.5) * 0.4 : 0)) / n, 0.01, 0.99);
      rays.push(line(u, 0.02, split));
      lit.push(line(u + 0.22 / n, 0.1, 0.8));
      for (const d of [-0.2, 0.2]) rays.push([at(u, split), at(u + (d * 0.6) / n, (1 + split) / 2), at(clamp(u + d / n), 0.985)]);
    }
    lines(ctx, lit, light, 0.5);
    lines(ctx, rays, ray, 0.42); // 1つの パスに まとめる（分けて 引くと、枝分かれの ところに 点が できる）
  });
  if (edge) stroke(ctx, root ? [at(0, 0), ...rim, at(1, 0)] : rim, edge, width); // root = おびれ（からだの はしに つづく ので つけねから 引く）。ほかの ひれの 線は つけねの 少し 先から（からだの 上まで 引くと、ひれが はりつけた ように 見える）
  return { at, pts };
}

// からだの 面（u = あたま→お、v = せなか→おなか）。ふちに 近い 列ほど つまるので、もようや うろこが まるい からだに そう
function skin(top, bot, round = 0.6, bulge = 0) {
  const N = 90;
  const [T, B] = [resample(top, N), resample(bot, N)];
  return (u, v) => {
    const x = clamp(u) * (N - 1);
    const j = Math.min(N - 2, Math.floor(x));
    const [a, b] = [mixP(T[j], T[j + 1], x - j), mixP(B[j], B[j + 1], x - j)];
    const w = mix(v, 0.5 - 0.5 * Math.cos(PI * v), round);
    return [mix(a[0], b[0], w) + (1 - (2 * w - 1) ** 2) * bulge, mix(a[1], b[1], w)];
  };
}

// ---------- ベニザケ ----------
// 50〜70cm。1まいめ＝たまごを うむ ころの オス、2まいめ＝うみに いる ころ。
// 文の 数字: こぶの 所の 高さは 全長の 1/3 ほど（ヒメマス・イトウは 1/4〜1/5）、あたまは 全長の 1/4。せびれの すぐ 前が いちばん 高く、おの つけねは ほそい。
// 上あごは 長く のびて 下へ、下あごの 先は 上へ まがる。からだと あたまの 色は えらぶたの ふちで くっきり 分かれる。くろい 点は ない
const NERKA = {
  // 上あごの 先（かぎ）→ ひたい → こぶ → おの つけね
  top: [[-92, 16.4], [-94.8, 12.4], [-95.2, 7.2], [-92.2, 2], [-84, -2.2], [-72, -6.4], [-62, -11], [-54, -16.4], [-46, -22.2], [-37, -27.6], [-26, -31.4], [-14, -32.8], [-2, -31.4], [10, -27.4], [22, -21.6], [34, -15.4], [45, -10.4], [54, -7.8], [58, -7.2], [63, -7.6]],
  bot: [[63, 7], [58, 6.7], [54, 7], [44, 9.2], [32, 13.4], [18, 17.6], [2, 20.6], [-14, 21.8], [-30, 21.4], [-44, 20], [-56, 18.4], [-66, 17.8], [-76, 18], [-83, 17.8], [-87.4, 15.8], [-88.6, 12.4], [-87, 9.8]],
  // 口の 中の ふち（下あごの 先 → 口の おく → 上あごの 先）
  mouth: [[-83.6, 12.2], [-76, 12.4], [-67, 11.6], [-59, 9.8, 1], [-66, 8], [-74, 7.2], [-82, 6.8], [-87.6, 8], [-90, 11.4], [-90.6, 14.4]],
  // 上の はしは ひたいの うしろへ ながれる（たてに まっすぐ 切ると お面を かぶせた ように 見える）
  gill: [[-58.4, -13.3], [-51.6, -9.6], [-45.6, -2.6], [-44, 4], [-46, 11.6], [-51, 18.8]],
};
const NERKA_BODY = [...NERKA.top, ...NERKA.bot, ...NERKA.mouth];
const NERKA_AT = skin(NERKA.top.slice(6), [...NERKA.bot.slice(0, 12)].reverse());

// 小さな うろこの あみ（からだの 面に そった 弧）。サケの なかまは うろこが こまかい
function fineScales(ctx, at, cols, rows, dark, light, u0 = 0, u1 = 1) {
  const [A, L] = [[], []];
  for (let i = 0; i < cols; i++) {
    for (let k = 1; k < rows; k++) {
      const u = mix(u0, u1, (i + (k % 2) * 0.5) / cols);
      const v = k / rows;
      const du = (u1 - u0) / cols;
      const [a, b, c, d] = [at(u, v - 0.5 / rows), at(u + du * 0.56, v - 0.24 / rows), at(u + du * 0.56, v + 0.24 / rows), at(u, v + 0.5 / rows)];
      A.push([a, b, c, d]);
      L.push([[b[0] - 0.4, b[1]], [c[0] - 0.4, c[1]]]);
    }
  }
  lines(ctx, L, light, 0.5);
  lines(ctx, A, dark, 0.3);
}

const sockeyeSalmon = {
  group: 'salmon', level: 2, similar: ['rainbowTrout', 'ito', 'biwaTrout'],
  box: [-99, -51, 88, 40],
  draw(ctx) {
    const edge = '#4a100c';
    const ray = 'rgba(70,14,10,0.42)';
    const red = ['#b2261a', '#b43c2c', '#8f4a38', '#6d5a44'];
    // せびれ・しりびれ・はらびれ・あぶらびれ（からだの むこうへ つけねを しずめる）。
    // はらびれは せびれの 下、しりびれは あぶらびれの 下。あいだに おなかの ふちを はっきり のこす（つめると 1まいの 長い ひれに 見える）
    softFin(ctx, { base: [[-8, -29], [6, -26.6], [18, -20.6]], tip: [[0.6, -46.6], [11, -43], [23.6, -26.6]], front: [[-8, -29], [-5, -38], [0.6, -46.6]], back: [[18, -20.6], [21, -23], [23.6, -26.6]] }, { stops: red, edge, ray, n: 12, seed: 5 });
    shape(ctx, [[36, -12], [39.6, -17.6], [44.6, -20.2], [48.6, -18.6], [47.4, -14], [47, -8]], lgrad(ctx, 40, -9, 45, -21, ['#a8281c', '#93402e', '#6c5440']), edge, 0.5);
    softFin(ctx, { base: [[23.4, 13.6], [31.6, 11.2], [41, 7.6]], tip: [[28, 30.4], [36.4, 26], [46.6, 13]], front: [[23.4, 13.6], [24.6, 22.4], [28, 30.4]], back: [[41, 7.6], [44.2, 9.6], [46.6, 13]] }, { stops: ['#c22c1e', '#c84430', '#b45a44', '#a8705a'], edge, ray, n: 13, seed: 7 });
    softFin(ctx, { base: [[-13, 19.6], [-7, 19.6], [-1, 18.4]], tip: [[-5.6, 35], [1.2, 33.4], [6.2, 25.6]], front: [[-13, 19.6], [-10.4, 28.2], [-5.6, 35]], back: [[-1, 18.4], [3, 21.4], [6.2, 25.6]] }, { stops: ['#c22c1e', '#c84430', '#b45a44', '#a8705a'], edge, ray, n: 8, seed: 9 });
    // 口の おく（むこうがわの あごの 内がわ。赤く ぬりつぶさない）
    // 口は すこしだけ ひらき、下あごの 先まで くすんだ 肉の 色で ふさぐ（白い 地を のこすと 大きな 白い はや あなに 見える）。かぎと 下あごの あいだだけ あける
    shape(ctx, [[-87.4, 7, 1], [-76, 5.8], [-66, 6.6], [-57.6, 9.8], [-66, 13], [-84, 13.6, 1], [-87.4, 10.4]], hgrad(ctx, -85, -60, ['#9a7264', '#84594c', '#5a3830', '#3e2420']), null);
    shape(ctx, [[-80, 12.6], [-76, 11], [-70, 10.6], [-64, 10.8], [-62, 12.8]], hgrad(ctx, -80, -62, ['#b98a7a', '#9a6a5c', '#6a443c']), null); // した

    // からだ
    shape(ctx, NERKA_BODY, vgrad(ctx, -33, 22, ['#8e120e', '#bc1a12', '#d8261a', '#de3222', '#dc4632', '#d8604c']), null);
    within(ctx, NERKA_BODY, () => {
      haze(ctx, -14, -18, 44, 11, '255,120,84', 0.34); // こぶの 肩の 光
      haze(ctx, 28, -6, 34, 7, '255,120,84', 0.26);
      haze(ctx, -8, 20, 60, 8, '120,20,14', 0.22);
      fineScales(ctx, NERKA_AT, 35, 16, 'rgba(96,8,6,0.2)', 'rgba(255,170,140,0.14)', 0.02, 1);
      // ひふの むら（たまごを うむ ころの はだは なめらかで すこし まだら）
      const r = seeded(1705);
      for (let i = 0; i < 16; i++) {
        const [x, y] = NERKA_AT(0.1 + r() * 0.86, 0.12 + r() * 0.76);
        haze(ctx, x, y, 4 + r() * 6, 2 + r() * 2.4, r() < 0.55 ? '110,8,8' : '250,110,80', 0.1 + r() * 0.08);
      }
      const side = Array.from({ length: 12 }, (_, i) => NERKA_AT(0.13 + (i / 11) * 0.87, 0.47));
      lines(ctx, [side], 'rgba(90,8,8,0.42)', 0.5);
      lines(ctx, [side.map(([x, y]) => [x, y + 0.7])], 'rgba(255,180,150,0.3)', 0.4);
      rimShade(ctx, null, 7, 0.24, '70,4,4', 16, [NERKA.top.slice(6), NERKA.bot.slice(0, 11)]);

      // あたま: みどり。えらぶたの うしろの ふちで くっきり 分かれる
      const head = [...NERKA.top.slice(0, 7), ...NERKA.gill, ...NERKA.bot.slice(10), ...NERKA.mouth];
      stroke(ctx, NERKA.gill.map(([x, y]) => [x + 1.5, y]), 'rgba(60,4,4,0.3)', 3);
      shape(ctx, head, vgrad(ctx, -20, 19, ['#2e4022', '#374f27', '#4a6632', '#627c44', '#8c9a6a', '#c9c8a8', '#e2dfca']), null);
      within(ctx, head, () => {
        haze(ctx, -58, -3, 12, 8, '170,190,120', 0.26);
        // あたまの うしろの 上は からだの 赤と にじんで まざり、ほおにも 赤みが さす（色の さかいが 上から 下まで 1本の 線だと、お面を かぶせた ように 見える）
        haze(ctx, -54, -13, 9, 5, '150,40,20', 0.5);
        haze(ctx, -46.6, -5, 5, 7, '150,44,22', 0.34);
        haze(ctx, -49, 5, 6, 6, '150,70,36', 0.24);
        haze(ctx, -64, -7, 10, 4, '26,44,18', 0.32);
        // うごく ほおの 骨（前えらぶた）と えらぶたの すじ
        thread(ctx, [[-59.6, -7], [-55, -1], [-55, 6], [-59, 13.4]], [0.1, 0.9, 0.8, 0.1], 'rgba(24,40,14,0.55)');
        thread(ctx, [[-60.4, -6], [-56.2, -1], [-56.2, 6], [-59.8, 12]], [0.1, 0.8, 0.7, 0.1], 'rgba(214,228,170,0.4)');
        lines(ctx, [[[-53, 7], [-49, 8.6], [-45.6, 8.8]]], 'rgba(24,40,14,0.35)', 0.5);
        // 下あごと のどは しろっぽい。えらの ひだ
        for (const l of [[[-66, 14.6], [-58, 14.6], [-51, 16.8]], [[-64, 16.4], [-57, 16.6], [-52, 18]]]) thread(ctx, l, [0.1, 0.8, 0.1], 'rgba(70,84,48,0.5)');
        sprinkle(ctx, head, 90, 0.32, 'rgba(24,40,14,0.3)', 1706);
        rimShade(ctx, head, 4, 0.2, '20,34,10', 12);
        haze(ctx, -72, -4, 13, 2.6, '214,228,170', 0.36); // はなすじの 光
      });
      for (const [x, y, w, h, a] of [[-51, -15, 9, 5, 0.34], [-43, -5, 5, 7, 0.2], [-42, 12, 5, 6, 0.16]]) haze(ctx, x, y, w, h, '64,50,22', a); // みどりが からだの 前へ すこし にじむ
      thread(ctx, NERKA.gill, [0.1, 0.8, 1.1, 1, 0.3], 'rgba(34,24,10,0.75)'); // えらぶたの ふちは 上で すっと きえる
      thread(ctx, NERKA.gill.slice(1).map(([x, y]) => [x - 1, y]), [0.1, 0.5, 0.5, 0.1], 'rgba(220,226,180,0.4)');
    });
    stroke(ctx, [...NERKA.mouth.slice(3), ...NERKA.top.slice(0, 7), NERKA.gill[0]], '#1e2c14', 0.7);
    stroke(ctx, [NERKA.gill[0], ...NERKA.top.slice(7, -1)], edge, 0.6);
    stroke(ctx, NERKA.bot.slice(1, 11), edge, 0.6);
    stroke(ctx, [...NERKA.bot.slice(10), ...NERKA.mouth.slice(0, 4)], '#2c3620', 0.7);
    // 上あごの 骨（目の うしろまで のびる 細長い いた）
    shape(ctx, [[-82, 6.6], [-74, 4.8], [-66, 5.4], [-59, 7.8], [-56.6, 10.6], [-58.6, 11.4], [-64, 9.4], [-72, 8], [-80, 7.8]], 'rgba(120,146,84,0.75)', 'rgba(24,40,14,0.7)', 0.45);
    // は: かぎの 内がわに 小さく ふぞろいに、下あごの 先に 2〜3本。さきは おくへ まがる（大きな 三角を ならべると サメや ワニに 見える）
    const fang = (x, y, h, lean) => shape(ctx, [[x - 0.42, y - 0.1 * h, 1], [x - 0.3 + lean * 0.4, y + h * 0.6], [x + lean, y + h, 1], [x + 0.4 + lean * 0.3, y + h * 0.5], [x + 0.46, y - 0.1 * h, 1]], '#efe6cc', 'rgba(60,50,30,0.55)', 0.18);
    for (const [x, y, h, l] of [[-87.2, 8.2, 1.4, 0.5], [-83.6, 7.2, 1.2, 0.4], [-79, 7.2, 1.1, 0.4]]) fang(x, y, h, l);
    for (const [x, y, h, l] of [[-85.2, 11.6, -1.2, 0.5], [-81, 12.3, -1, 0.4]]) fang(x, y, h, l);
    disc(ctx, -84, 0.6, 0.6, 'rgba(14,20,8,0.8)');
    disc(ctx, -82.2, 0, 0.45, 'rgba(14,20,8,0.7)');
    eye(ctx, -70.4, -1.6, 2.7, { iris: '#d8b04a', pupilR: 0.56 });

    // おびれ（あさい 切れこみ。つけねは からだの 赤から つづく）
    softFin(ctx, { base: [[57, -7.2], [59, 0], [57, 6.7]], tip: [[84, -24.6], [80.6, -10], [79.4, 0], [80.6, 10], [84, 24.4]], front: [[57, -7.2], [61, -8.2], [70, -13.4], [84, -24.6]], back: [[57, 6.7], [61, 7.8], [70, 13], [84, 24.4]] }, { stops: ['rgba(200,40,28,0)', '#c02e20', '#a43c2a', '#84503a', '#66543e'], edge, ray, n: 18, seed: 11, root: true, frill: 0.3 });
    // むなびれ（ひくい ところ。くすんだ みどりがかる）
    softFin(ctx, { base: [[-43.6, 9], [-43.4, 12], [-44.4, 15.6]], tip: [[-20.6, 19.6], [-22.6, 24], [-29, 26]], front: [[-43.6, 9], [-31, 12.6], [-20.6, 19.6]], back: [[-44.4, 15.6], [-38, 21.6], [-29, 26]] }, { stops: ['#a83222', '#9a4a34', '#7a6248', '#6c6c50'], edge, ray, n: 9, seed: 13 });
  },
};

// 2まいめ: うみに いる ころ。つむ形（高さは 全長の 1/4）、こぶも かぎも なく、ぎんいろ。
// こい 色は せなかの 上の 1/5 だけに とどめ、青みは ほんの すこし（わきまで 青く すると サバや イワシに 見える）。ひれは 色みの ない はい色。
// サケと 分かる ところ＝目の うしろまで さけた 口・はっきりした あぶらびれ・ふとい おの つけね・はばの ひろい おびれ
const NERKA_SEA = {
  top: [[-84.6, 3], [-85, 0], [-81, -4.2], [-73, -8.6], [-62, -13], [-49, -16.6], [-34, -19], [-18, -20], [-2, -19.4], [14, -17.2], [30, -13.4], [44, -9.8], [55, -7.8], [58, -7.6], [63, -8]],
  bot: [[63, 7.8], [58, 7.4], [55, 7.6], [44, 10], [30, 14.4], [14, 18.6], [-2, 21], [-18, 21.4], [-34, 20], [-48, 17.6], [-60, 14.8], [-70, 12.4], [-78, 10], [-83.4, 6.6]],
  gill: [[-51, -16], [-45.6, -7], [-44.4, 2], [-47, 11], [-52.6, 16.6]],
};
const nerkaOcean = {
  box: [-88, -36, 88, 35],
  draw(ctx) {
    const T = NERKA_SEA;
    const edge = '#333e44';
    const ray = 'rgba(52,60,64,0.36)';
    const body = [...T.top, ...T.bot];
    const grey = ['#7e888c', '#8f989b', '#a4acae', '#b6bdbe'];
    const pale = ['#f5f6f5', '#eef0f0', '#e2e6e6', '#d6dbdb']; // おなかがわの ひれは 白っぽい（せなかの ひれと 色を 分ける）
    const paleEdge = '#6b7579';
    const paleRay = 'rgba(80,90,94,0.32)';
    softFin(ctx, { base: [[-9, -18], [3, -17.2], [13, -15.4]], tip: [[-2, -33], [8, -30.4], [18, -19.6]], front: [[-9, -18], [-6.4, -26], [-2, -33]], back: [[13, -15.4], [15.6, -17], [18, -19.6]] }, { stops: grey, edge, ray, n: 12, seed: 15 });
    shape(ctx, [[35, -9.6], [38.6, -15.4], [43.4, -19], [47.8, -18.2], [47.4, -14.2], [46.4, -7.4]], lgrad(ctx, 40, -7, 45, -16, ['#7e888c', '#949d9f', '#acb3b4']), edge, 0.45);
    softFin(ctx, { base: [[24.4, 13.6], [33, 11.2], [43, 8]], tip: [[29, 29.2], [37.6, 24.4], [48.4, 13]], front: [[24.4, 13.6], [25.6, 22], [29, 29.2]], back: [[43, 8], [46, 10], [48.4, 13]] }, { stops: pale, edge: paleEdge, ray: paleRay, n: 13, seed: 17 });
    softFin(ctx, { base: [[-12, 19.8], [-7, 19.8], [-1, 18.6]], tip: [[-6.4, 33.2], [0, 31.6], [4.6, 25.2]], front: [[-12, 19.8], [-10, 27], [-6.4, 33.2]], back: [[-1, 18.6], [2.4, 21.6], [4.6, 25.2]] }, { stops: pale, edge: paleEdge, ray: paleRay, n: 8, seed: 19 });
    shape(ctx, body, vgrad(ctx, -20.4, 21.6, ['#aab4b7', '#bcc5c8', '#cfd7d9', '#dfe5e6', '#eaeeee', '#f3f5f5', '#fbfcfb', '#ffffff']), null);
    within(ctx, body, () => {
      const at = skin(T.top.slice(3), T.bot.slice(0, 12).reverse());
      haze(ctx, -6, 4, 62, 7, '255,255,255', 0.55);
      fineScales(ctx, at, 64, 27, 'rgba(50,64,72,0.19)', 'rgba(255,255,255,0.34)', 0.13, 1); // うろこは とても こまかい（大きく そろえると イワシや ニシンに 見える）
      haze(ctx, 4, 0, 66, 5, '206,196,214', 0.16); // ぎんいろの わきに ごく うすい てりかえし
      const side = Array.from({ length: 12 }, (_, i) => at(0.18 + (i / 11) * 0.82, 0.45));
      lines(ctx, [side], 'rgba(50,62,68,0.4)', 0.4);
      rimShade(ctx, null, 6, 0.13, '40,52,58', 16, [T.bot]);
      const head = [...T.top.slice(0, 5), ...T.gill, ...T.bot.slice(10)];
      shape(ctx, head, vgrad(ctx, -14.6, 15.4, ['#a4afb3', '#b9c3c6', '#d5dcdd', '#e9eded', '#f5f7f6', '#ffffff']), null);
      within(ctx, head, () => {
        thread(ctx, [[-57.6, -9], [-54.4, -1], [-56, 7.6], [-60, 11.6]], [0.1, 0.6, 0.5, 0.1], 'rgba(60,74,80,0.45)');
        thread(ctx, [[-58.6, -8], [-55.4, -1], [-57, 7.4]], [0.1, 0.8, 0.1], 'rgba(255,255,255,0.7)');
        haze(ctx, -52, 2, 6, 7, '255,255,255', 0.6);
        rimShade(ctx, null, 3.4, 0.12, '40,52,58', 12, [[...T.bot, [-92, 0]]]);
      });
      thread(ctx, T.gill, [0.1, 0.5, 0.6, 0.5, 0.1], 'rgba(46,58,64,0.62)', 20); // えらぶたは ほそい 線だけ（うしろに こい 帯を つけると くびわに 見える）
      // せなかの こい 色: あたまから おまで せなかの ふちに そって、内がわへ なめらかに きえる
      const ridge = [[-93, 6], [-88, 0], ...T.top.slice(2)]; // はなさきの 外から 引きはじめる（とちゅうで 切ると、切り口が 四角く 見える）
      rimShade(ctx, null, 9.6, 0.62, '74,98,111', 20, [ridge]);
      rimShade(ctx, null, 4.4, 0.5, '46,70,78', 14, [ridge]);
    });
    stroke(ctx, T.top.slice(0, -1), edge, 0.6);
    stroke(ctx, [...T.bot.slice(1), T.top[0]], edge, 0.6);
    // サケの 口: 大きく さけて、上あごの 骨（細長い いた）が 目の うしろまで とどく。小さな 口だと イワシや ただの さかなに 見える
    shape(ctx, [[-83.4, 3.4], [-77, 2.4], [-69, 2.8], [-62.4, 5], [-60.6, 7.4], [-63.4, 8], [-69, 6.2], [-77, 4.8]], lgrad(ctx, -72, 2, -71, 9, ['#c6d3d7', '#eef2f2', '#a9bac1']), null);
    thread(ctx, [[-81, 3], [-76, 2.5], [-69, 2.9], [-62.4, 5], [-60.7, 7.3]], [0.1, 0.4, 0.5, 0.5, 0.3], 'rgba(40,54,60,0.5)');
    thread(ctx, [[-84.8, 3.4], [-78, 4.6], [-70, 6], [-64, 7.8], [-60.8, 7.5]], [0.8, 0.9, 0.8, 0.6, 0.2], 'rgba(40,54,60,0.85)');
    thread(ctx, [[-82.6, 7], [-76, 9.8], [-68, 11.4], [-60, 13]], [0.1, 0.5, 0.5, 0.1], 'rgba(40,54,60,0.3)'); // 下あごの ふち
    disc(ctx, -79.6, -1.6, 0.55, 'rgba(8,24,32,0.75)');
    disc(ctx, -77.8, -2, 0.4, 'rgba(8,24,32,0.65)');
    eye(ctx, -70.6, -2.2, 2.9, { iris: '#d8d3b4', pupilR: 0.6 });
    softFin(ctx, { base: [[57, -7.7], [59, 0], [57, 7.5]], tip: [[84, -25.6], [79.6, -11], [77.6, 0], [79.6, 11], [84, 25.6]], front: [[57, -7.7], [61, -8.6], [70, -15], [84, -25.6]], back: [[57, 7.5], [61, 8.4], [70, 15], [84, 25.6]] }, { stops: ['rgba(190,198,200,0)', '#a3acae', '#949d9f', '#828b8e', '#6c7578'], edge, ray, n: 18, seed: 21, root: true, frill: 0.3 });
    softFin(ctx, { base: [[-46, 8.6], [-45.8, 10.6], [-46.8, 13.6]], tip: [[-25.6, 17], [-27.6, 20.6], [-33, 22]], front: [[-46, 8.6], [-35, 11.4], [-25.6, 17]], back: [[-46.8, 13.6], [-41, 18.4], [-33, 22]] }, { stops: pale, edge: paleEdge, ray: paleRay, n: 8, seed: 23 });
  },
};

// ---------- ピンポンパール ----------
// 5〜10cm。キンギョの ひんしゅ（パール）の まるい・ひれの みじかい すがた。
// 文の 数字: からだの 高さは おびれを のぞく 長さの 85〜95%（まんまるの 玉）、あたまは 長さの 1/5 までで とがる、おびれは 長さの 1/4〜1/3 で 2まい 1くみ、
// せびれは 小さく 1まい。目は ふつうの 大きさで とびださない。うろこは 1まいずつ まんなかが 白く もりあがる。
// 玉は わざと まるいと 分かる ように、せなかも おなかも 同じ 円の 上に おく（でこぼこの ふとい 魚に しない）
const PEARL_R = 42;
// 玉の 光の あたり方（左上から）。1 = あかるい、0 = かげ
const pearlSun = (x, y) => clamp(0.62 - (x * 0.35 + y * 0.72) / 84 - Math.max(0, Math.hypot(x, y) / PEARL_R - 0.72) * 0.9);
const PEARL = (() => {
  const on = (deg, r = PEARL_R) => [Math.cos((deg * PI) / 180) * r, Math.sin((deg * PI) / 180) * r];
  const arc = (a, b, n) => Array.from({ length: n }, (_, i) => on(mix(a, b, i / (n - 1))));
  // 口先 → ひたい（へこませず なだらかに 玉へ つなぐ。へこむと 小さい あたまを 玉に さした ように 見える）→ 円 → みじかい おの つけね
  const top = [[-56.9, 3.6], [-56.2, 1.1], [-53.6, -1.9], [-50.2, -5.2], [-45, -10], ...arc(-156, -21, 14), [43.6, -9.4], [48.4, -7.4]];
  const bot = [[48.4, 5.8], [43.8, 8], ...arc(19, 156, 14), [-44, 13], [-50, 10.2], [-54.2, 8], [-56.4, 6]];
  const body = [...top, ...bot];
  const at = skin([[-44, -10], ...top.slice(5)], [[-44, 12], ...bot.slice(0, 16).reverse()], 0.72, 1.5);
  // うろこ: あたまと おを むすぶ 列。まんなかが いちばん 大きく、ふちと おの つけねへ むかって 小さく なる（玉の まるみ）
  const r = seeded(1741);
  const ROWS = 11;
  const list = [];
  for (let c = 0, u = 0.13; u < 0.965; c++) {
    const H = at(u, 1)[1] - at(u, 0)[1];
    for (let k = 0; k <= ROWS; k++) {
      const v = (k + (c % 2 ? 0.5 : 0)) / ROWS;
      if (v > 1) continue;
      const p = at(u, v);
      const q = at(Math.min(1, u + 0.02), v);
      const [n0, n1] = [at(u, Math.max(0, v - 0.5 / ROWS)), at(u, Math.min(1, v + 0.5 / ROWS))];
      const h = Math.hypot(n1[0] - n0[0], n1[1] - n0[1]) * (v < 0.02 || v > 0.98 ? 1 : 0.5);
      if (Math.hypot(p[0] + 60, p[1] - 3) < 27) continue; // えらぶたの 上には ない
      const t = v + (r() - 0.5) * 0.16 + 0.05 * Math.sin(u * 13);
      list.push({
        c, x: p[0], y: p[1], h: Math.max(0.8, h), w: H * 0.043, rot: Math.atan2(q[1] - p[1], q[0] - p[0]),
        amber: clamp(1.34 - t * 1.9 + 0.7 * Math.max(0, (u - 0.8) / 0.2) + 0.3 * Math.max(0, (0.24 - u) / 0.2)), // オレンジの こさ
        sun: clamp(pearlSun(p[0], p[1]) + (r() - 0.5) * 0.3), big: 0.9 + r() * 0.18, // あかるさと 大きさは 1まいごとに すこし ちがう
      });
    }
    u += (H * 0.062) / 92;
  }
  return { top, bot, body, at, list: list.reverse() };
})();
// うろこ ぜんぶ: おの がわから 1まいずつ かさねる（まえの いたが うしろの いたに かぶさる。2まいめの 大きい 絵と 同じ つくり）。
// オレンジの いたの まえよりに、かたい 白い 玉が のる。玉だけを ならべると ビーズや ゴルフボールの くぼみに 見えるので、いたの うしろの ふちを かならず のこす。
// ぼかし（グラデーション）は 1まいごとに 作ると おもいので、だんだん 小さい 円を 光の ほうへ ずらして もりあげる
function pearlScales(ctx, list, small = false) {
  const tone = (a, b, t) => a.map((q, i) => Math.round(mix(q, b[i], t))).join(',');
  const N = small ? 3 : 4; // 2まいめの 小さい ぜんたいは 3だんで たりる
  for (const s of list) {
    const [w, h, c, n] = [s.w * s.big, s.h * s.big, Math.cos(s.rot), Math.sin(s.rot)];
    const oval1 = (u, v, kw, kh) => { // u = おの ほう、v = 下
      ctx.beginPath();
      ctx.ellipse(s.x + (u * c - v * n) * w, s.y + (u * n + v * c) * h, w * kw, h * kh, s.rot, 0, PI * 2);
    };
    // ふちの 線は 引かずに、すこし 大きい こい いたを 下に しく（線を 1まいずつ 引くと おもい）
    const e = small ? 0.7 : 0.42;
    oval1(0.12, 0, 1.62 + e / w, 1.32 + e / h);
    ctx.fillStyle = `rgb(${tone([238, 172, 118], [196, 72, 18], s.amber)})`;
    ctx.fill();
    oval1(0.12, 0, 1.62, 1.32);
    ctx.fillStyle = `rgb(${tone([255, 228, 196], [236, 100, 30], s.amber)})`;
    ctx.fill();
    if (h < 1) continue;
    const steps = h > 3.4 ? N : h > 1.7 ? 3 : 2; // ふちの 小さな うろこは 2〜3だんで たりる
    for (let i = 0; i < steps; i++) {
      const k = i / (steps - 1);
      oval1(mix(0.22, -0.02, k), mix(0, -0.22, k), mix(0.9, 0.36, k), mix(0.84, 0.32, k)); // 見えて いる ところ（まえの いたに かくれない ところ）の まんなかへ
      ctx.fillStyle = `rgba(${tone([255, 222, 186], [255, 255, 252], k)},${mix(0.36, 0.6, s.sun) * (steps === 4 ? 1.5 : 1.6)})`;
      ctx.fill();
    }
  }
}

function drawPearl(ctx, small = false) {
  const P = PEARL;
  const edge = '#8a3410';
  const ray = 'rgba(170,70,24,0.34)';
  const lite = 'rgba(255,255,255,0.4)';
  const near = ['#ea7a34', '#f2a064', '#f8caa2', '#fdeadb'];
  const far = ['#d9682a', '#e08c52', '#ecb48a', '#f6d8c2'];
  // むこうがわの ひれ（はらびれ・しりびれ・おびれ）
  softFin(ctx, { base: [[45, -5], [47, -2], [47, 2]], tip: [[70, -24], [76, -13], [73, -1]], front: [[45, -5], [56, -17], [70, -24]], back: [[47, 2], [60, 2], [73, -1]] }, { stops: far, edge, ray, n: 9, seed: 31, frill: 0.6, light: lite });
  softFin(ctx, { base: [[26, 31], [31, 26], [35, 21]], tip: [[41, 46], [46, 41], [47, 33]], front: [[26, 31], [32, 40], [41, 46]], back: [[35, 21], [42, 26], [47, 33]] }, { stops: far, edge, ray, n: 7, seed: 33, light: lite });
  softFin(ctx, { base: [[-12, 38], [-6, 39.6], [0, 39.6]], tip: [[-3, 55], [4, 54], [8, 48]], front: [[-12, 38], [-9, 48], [-3, 55]], back: [[0, 39.6], [5, 43], [8, 48]] }, { stops: far, edge, ray, n: 6, seed: 35, light: lite });
  // せびれ（小さく まっすぐ 立つ。つけねは 玉の 中へ しずめる）
  softFin(ctx, { base: [[-8, -38], [4, -39], [17, -35]], tip: [[0, -60], [12, -58], [25, -43]], front: [[-8, -38], [-6, -50], [0, -60]], back: [[17, -35], [22, -38], [25, -43]] }, { stops: ['#e06a26', '#ee8c4a', '#f7b888', '#fcdcc4'], edge, ray, n: 10, seed: 37, light: lite });

  shape(ctx, P.body, lgrad(ctx, -14, -44, 10, 44, ['#d44c12', '#e66824', '#f29a56', '#fcd6b0', '#fff0e0']), null);
  within(ctx, P.body, () => {
    // うろこ: せなかは オレンジが こく、おなかへ むかって 白っぽく。さかいは 1まいごとに ずらす
    pearlScales(ctx, P.list, small);
    rimShade(ctx, null, 9, 0.2, '150,54,10', 9, [P.top.slice(3, -1)]);
    rimShade(ctx, null, 6, 0.2, '206,104,44', 7, [P.bot.slice(1, -4)]); // 下がわの かげは ふちだけ。あたたかい 色で（はい色だと ほこりを かぶった ように 見える）
    haze(ctx, -12, -22, 24, 13, '255,250,236', 0.26);
    // あたま: うろこの ない なめらかな 三角。えらぶたの ふちから 玉が はじまる
    const gill = [[-43.4, -11.4], [-37, -7], [-33.8, 1], [-35, 9.4], [-40.4, 14.8]];
    const head = [...P.top.slice(0, 5), ...gill, ...P.bot.slice(-4)];
    for (let i = 1; i <= 8; i++) stroke(ctx, gill.slice(1).map(([x, y]) => [x + 1.4, y]), 'rgba(110,34,6,0.04)', i * 0.7);
    shape(ctx, head, vgrad(ctx, -15, 17, ['#d65216', '#ea7428', '#f39a54', '#fbd0a8', '#fff0e0']), null); // ひたいの 色は せなかから つづける（色が ちがうと つけた お面に 見える）
    within(ctx, head, () => {
      haze(ctx, -41, -1, 9, 7, '255,236,214', 0.4);
      thread(ctx, [[-41.4, -9], [-38.8, -2], [-39.6, 5], [-43, 10.4]], [0.1, 0.7, 0.6, 0.1], 'rgba(150,56,14,0.45)');
      rimShade(ctx, head, 3, 0.14, '120,40,8', 10);
    });
    haze(ctx, -38, -15, 8, 6, '222,92,28', 0.6); // ひたいの 色を 玉の 上へ とかす
    thread(ctx, gill, [0.05, 0.5, 0.8, 0.6, 0.1], 'rgba(150,60,18,0.6)'); // 上の はしは すっと きえる（ふちまで 引くと かおを はりつけた ように 見える）
  });
  stroke(ctx, P.top.slice(0, -1), edge, 0.6);
  stroke(ctx, [...P.bot.slice(1), P.top[0]], edge, 0.6);
  // ちいさな 口: とがった 先で すこし ひらいた くちびる。線を おくへ のばして 上げると わらった 人の 口に 見える
  // （先を 黒く 三角に ぬると とりの くちばしに 見えるので、まるい くちびるの あいだに ほそい 線だけ）
  haze(ctx, -54.4, 2.6, 2.6, 1.7, '255,226,200', 0.7);
  haze(ctx, -54, 6, 2.4, 1.5, '255,240,226', 0.8);
  thread(ctx, [[-56.9, 3.7], [-55.6, 4.2], [-54, 4.9]], [0.75, 0.7, 0.2], 'rgba(122,46,16,0.9)', 8);
  thread(ctx, [[-54.2, 1], [-52.8, 2.8], [-52.6, 5]], [0.1, 0.4, 0.1], 'rgba(150,60,18,0.4)', 8);
  disc(ctx, -53.8, -0.4, 0.55, 'rgba(110,38,8,0.75)');
  eye(ctx, -47, -1.6, 3.7, { iris: '#e4b04c', pupilR: 0.62 });
  // おびれ（手前の 1まい。みじかい おうぎで、上下 2つに 分かれる）
  softFin(ctx, { base: [[44, -7.4], [46.6, -1.6], [44.4, 5]], tip: [[72, -15], [71, -5], [66.4, 1.4], [71, 9], [69, 20]], front: [[44, -7.4], [50, -9], [60, -13.4], [72, -15]], back: [[44.4, 5], [50, 8.6], [59, 15.4], [69, 20]] }, { stops: ['rgba(224,100,40,0)', '#ea7c36', '#f2a064', '#f8caa2', '#fdeadb'], edge, ray, n: 14, seed: 39, root: true, frill: 0.6, light: lite, folds: [[0.5, 0.12, 0.2]] });
  // 手前の しりびれ・はらびれ・むなびれ（みじかい）
  softFin(ctx, { base: [[17, 35.6], [23, 32], [28, 27.4]], tip: [[27, 51], [34, 48], [38, 40]], front: [[17, 35.6], [20.6, 44.6], [27, 51]], back: [[28, 27.4], [34, 33], [38, 40]] }, { stops: ['rgba(248,206,168,0)', '#f4b27c', '#f8caa2', '#fdeadb'], edge, ray, n: 8, seed: 41, light: lite });
  softFin(ctx, { base: [[-22, 33.4], [-16, 36.4], [-10, 38]], tip: [[-15, 54], [-7.6, 54.6], [-2, 49]], front: [[-22, 33.4], [-20.4, 45], [-15, 54]], back: [[-10, 38], [-5, 43], [-2, 49]] }, { stops: ['rgba(248,206,168,0)', '#f4b27c', '#f8caa2', '#fdeadb'], edge, ray, n: 8, seed: 43, light: lite });
  softFin(ctx, { base: [[-33.4, 6], [-32, 9.6], [-33.4, 13.4]], tip: [[-14, 9], [-12, 15], [-15.6, 21]], front: [[-33.4, 6], [-24, 5.6], [-14, 9]], back: [[-33.4, 13.4], [-26, 18.8], [-15.6, 21]] }, { stops: ['#ec8238', '#f2a064', '#f8caa2', '#fdeadb'], edge, ray, n: 9, seed: 45, light: lite });
}
// 2まいめ: うろこを 大きく。せなかの ふちと せびれの つけねも 入れて、どこを 大きく したかが 分かる ように する。
// 左下に 小さい ぜんたいを おき、まるい わくへ みじかい 線で つなぐ（線は 魚の せなかの 上だけを とおる。からだや おを 横切ると、棒が ささった ように 見える）（うろこ だけを ならべると、木の実や タイルに 見える）
const LENS = { x: 41, y: -9, r: 45 };
const pearlClose = {
  box: [-85, -60, 88, 54],
  draw(ctx) {
    const { x: X, y: Y, r: R } = LENS;
    // 小さい ぜんたい と、大きく する ところの わく
    const [k, sx, sy] = [0.56, -50.6, 21];
    const [fx, fy, fr] = [sx + 13 * k, sy - 31 * k, 8.4];
    const link = 'rgba(92,72,60,0.8)';
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(k, k);
    drawPearl(ctx, true);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, PI * 2);
    ctx.strokeStyle = 'rgba(92,72,60,0.85)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    const on = (cx, cy, r, deg) => [cx + Math.cos((deg * PI) / 180) * r, cy + Math.sin((deg * PI) / 180) * r];
    lines(ctx, [[on(fx, fy, fr, -72), on(X, Y, R, 212)], [on(fx, fy, fr, 14), on(X, Y, R, 172)]], link, 0.6, false);

    const ring = ell(X, Y, R, R, 40);
    shape(ctx, ring, '#ffffff', null);
    within(ctx, ring, () => {
      // せなかの ふち（ゆるい 弧）と、その 上に 生える せびれの つけね
      const back = [[-35, -15.6, 1], [-18, -24], [6, -29.6], [32, -29.4], [58, -23], [92, -6.6, 1]];
      softFin(ctx, { base: [[-1.6, -22], [22, -24], [46.6, -19]], tip: [[6, -64], [32, -65], [59, -62]], front: [[-1.6, -22], [0, -44], [6, -64]], back: [[46.6, -19], [54, -42], [59, -62]] }, { root: true, stops: ['#d8621e', '#e87e3a', '#f2a468', '#f8caa2'], edge: '#8a3410', ray: 'rgba(170,70,24,0.45)', n: 9, seed: 47, width: 0.8 });
      const skinPts = [...back, [92, 58, 1], [-35, 58, 1]];
      shape(ctx, skinPts, vgrad(ctx, -30, 52, ['#c04a14', '#dc6a28', '#eea064', '#f4c69c']), null);
      within(ctx, skinPts, () => {
        const r = seeded(1761);
        const B = resample(back, 80);
        const yB = (x) => B.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))[1];
        const list = [];
        for (let c = 0; c < 11; c++) {
          for (let j = 0; j < 8; j++) {
            const x = -38 + c * 14 + (j % 2) * 7;
            // ふちに 近い 列は かさなりあって ひらたく 見える（からだの まるみ）
            const dy = [0, 7.6, 18, 30.4, 44, 58, 72, 86][j];
            list.push({ x: x + (r() - 0.5) * 1.2, y: yB(x) + dy, w: 7.6, h: [4.4, 7, 8.6, 9.4, 9.8, 9.8, 9.8, 9.8][j], rot: (x - 20) * 0.004, j, a: r(), b: r() });
          }
        }
        list.sort((a, b) => b.x - a.x);
        for (const s of list) {
          if (Math.hypot(s.x - X, s.y - Y) > R + 13) continue;
          bigPearl(ctx, s, clamp(1.06 - s.j * 0.13 + (s.a - 0.5) * 0.14), r);
        }
        rimShade(ctx, null, 13, 0.3, '110,34,6', 18, [back]);
        rimShade(ctx, ring, 6, 0.14, '60,30,16', 14);
      });
      stroke(ctx, back, '#8a3410', 0.9);
    });
    shape(ctx, ring, null, '#6b5648', 1.2);
  },
};
// 大きく した うろこ 1まい: うすい オレンジの いた（うしろの ふちに ほそい すじ）＋ かたい 白い もりあがり（左上に 光、右下に かげ）
function bigPearl(ctx, s, amber, r) {
  const c = (a, b) => a.map((q, i) => Math.round(mix(q, b[i], amber))).join(',');
  const [plate, deep] = [c([252, 214, 176], [234, 98, 30]), c([226, 160, 112], [178, 54, 12])];
  // わくの 外は どうせ 切りぬかれるので、点を わくの 近くに とどめる
  const keep = ([x, y]) => [clamp(x, LENS.x - LENS.r - 4, LENS.x + LENS.r + 4), clamp(y, LENS.y - LENS.r - 4, LENS.y + LENS.r + 4)];
  const S = ([a, b]) => keep([s.x + a * s.w - b * s.h * s.rot, s.y + b * s.h + a * s.w * s.rot]);
  const pts = [[-1.2, -0.72], [-0.3, -1.04], [0.62, -0.9], [1.12, -0.38], [1.24, 0.06], [1.08, 0.5], [0.6, 0.95], [-0.3, 1.06], [-1.2, 0.72]].map(S);
  shape(ctx, pts, lgrad(ctx, ...S([-0.6, -0.8]), ...S([1.2, 0.7]), [`rgb(${plate})`, `rgb(${plate})`, `rgb(${deep})`]), `rgba(${deep},0.95)`, 0.6);
  lines(ctx, [-0.62, -0.36, -0.1, 0.16, 0.42, 0.66].map((b) => [S([0.86, b * 0.86]), S([1.13 - b * b * 0.3, b])]), `rgba(${deep},0.6)`, 0.4, false);
  // もりあがりの かげ → 玉 → 光
  const [x, y] = S([-0.02, 0]);
  const [rx, ry] = [s.w * (0.76 + r() * 0.06), s.h * (0.7 + r() * 0.05)];
  haze(ctx, x + rx * 0.2, y + ry * 0.3, rx * 1.2, ry * 1.14, '96,30,6', 0.5);
  shape(ctx, ell(x, y, rx, ry, 20).map(keep), rgrad(ctx, x - rx * 0.34, y - ry * 0.36, rx * 1.5, ['#ffffff', '#fffaf2', '#f8e6d2', `rgb(${c([240, 206, 176], [232, 160, 112])})`, `rgb(${deep})`]), null);
  oval(ctx, x - rx * 0.36, y - ry * 0.42, rx * 0.2, ry * 0.13, 'rgba(255,255,255,0.95)', null, 0, -0.5);
}
const pearlscale = {
  group: 'carp', level: 2, similar: ['ranchu', 'telescopeGoldfish'],
  box: [-60, -62, 78, 58],
  draw: (ctx) => drawPearl(ctx),
};

// ---------- スイホウガン ----------
// 10〜15cm。キンギョの ひんしゅ。文の 数字: からだの 長さ（おを のぞく）は 高さの 2.6〜2.8倍、おびれは 長さの 0.4ほど、せびれは ない。
// ふくろは 目の 下の うすい ひふが 水で ふくらんだ もの。1つの さしわたしは からだの 高さの 0.6ほど。
// うすくて 光を とおすので「中を きいろく ぬる」のでは なく、先に からだと むこうの ふくろを ぜんぶ 描き、上から うすい まくを かさねる。
// あごの 線・えらぶた・もう 1つの ふくろの ふちが すけて 見える ことが「すきとおって いる」しるしに なる（一色で ぬると たまごや レモンに 見える）。
// 血の すじ・赤み・まんなかの 点は 描かない（はれものや 目玉に 見える）
const BUB_EDGE = 'rgba(134,52,14,0.86)';
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
// 色の ならびの とちゅうを とる（t = 0〜1）
const ramp = (list, t) => {
  const x = clamp(t) * (list.length - 1);
  const i = Math.min(list.length - 2, Math.floor(x));
  return list[i].map((c, k) => mix(c, list[i + 1][k], x - i));
};

// 金ぞくの ように 光る うろこ。1まいずつ 色を かえて ぬる（あみの 線だけだと コイの うろこの もように 見え、つやが 出ない）。
// tone(u, v) = 色、glow(u, v) = 光の つよさ、soft(u, v) = 線の こさ（あたまと おなかへ むかって きえる）
function goldScales(ctx, at, { cols, rows, u0 = 0, tone, glow, soft, seed }) {
  const r = seeded(seed);
  const [dv, du] = [1 / rows, (1 - u0) / cols];
  const [dark, lit] = [[[], [], [], []], [[], [], []]];
  // うしろの まるい ふちは ベジェ 1本（何百まいも あるので、点を つないで まるく すると おそい）
  const arc = ([a, b, c, d]) => { ctx.moveTo(...a); ctx.bezierCurveTo(...b, ...c, ...d); };
  for (let i = cols; i >= 0; i--) { // うしろから 前へ（前の うろこが うしろへ かぶさる）
    for (let k = 0; k <= rows; k++) {
      const u = u0 + (i + (k % 2) * 0.5) * du;
      const v = k * dv;
      const q = soft(u, v);
      const n = r();
      if (q <= 0.05 || u > 1.01) continue;
      const g = glow(u, v);
      const on = (a, b) => at(u + a * du, clamp(v + b * dv));
      const A = [on(0, -1), on(0.76, -0.66), on(0.76, 0.66), on(0, 1)];
      const c = tone(u, v).map((x) => clamp(x + (n - 0.5) * 26 + g * 26, 0, 255));
      ctx.beginPath();
      arc(A);
      ctx.lineTo(...on(-0.5, 0));
      ctx.fillStyle = rgba(c, q * 0.8);
      ctx.fill();
      dark[Math.min(3, Math.floor(q * 4))].push(A);
      // ふちの すぐ 内がわの 光。左上から 光が くるので、上の 半分だけ
      const s = Math.floor(clamp(g * 0.75 + (n - 0.4) * 0.5) * 3.2) - 1;
      if (s >= 0 && q > 0.3) lit[Math.min(2, s)].push([on(0.04, -0.7), on(0.34, -0.5), on(0.46, -0.1), on(0.36, 0.28)]);
    }
  }
  const draw = (l, color, width) => {
    if (!l.length) return;
    ctx.beginPath();
    l.forEach(arc);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  dark.forEach((l, i) => draw(l, `rgba(150,48,6,${[0.1, 0.2, 0.32, 0.44][i]})`, 0.34));
  lit.forEach((l, i) => draw(l, `rgba(255,244,208,${[0.26, 0.42, 0.66][i]})`, [0.5, 0.6, 0.75][i]));
}

// うすい きぬの ような ひれ。つけねは からだの 色で、先へ ゆくほど すける。
// ひだは 面の こさの なみで 出す（1色の おうぎに すじだけ 引くと、かたい 貝がらに 見える）
// under = うしろの 線を うすくする 地の こさ（手前の ひれの 下に おなかの 線が くっきり 残ると、線だけの ひれに 見える）
// round = 先の かどを まるめる ふかさ（紙を 切った ような かどに しない）
// root = 1: つけねを すけさせて からだへ とかす、whole: ふちの 線を つけねから 引く（おびれ）、fade: 引かない
function veil(ctx, S, { hue = [[236, 100, 26], [250, 156, 70], [254, 206, 146], [255, 236, 212]], a0 = 0.95, a1 = 0.62, n = 16, seed = 5, waves = 2.4, deep = 0.26, fade = false, edge = 'rgba(178,84,30,0.74)', width = 0.42, frill = 0.03, root = 0, whole = root && !fade, under = 0, round = 0.12 }) {
  const N = 29;
  const [B, T, F, K] = [S.base, S.tip, S.front, S.back].map((l) => resample(l, N));
  const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = [B[0], B[N - 1], T[0], T[N - 1]];
  // 1まいで 何百回も よぶので、配列を 作らずに 数字だけで 計算する（さいしょの 1回が おそく なる）
  const at = (u, t) => {
    const x = clamp(u) * (N - 1);
    const y = clamp(t) * (N - 1);
    const i = Math.min(N - 2, x | 0);
    const j = Math.min(N - 2, y | 0);
    const [p, q, U, V] = [x - i, y - j, 1 - u, 1 - t];
    const X = U * mix(F[j][0], F[j + 1][0], q) + u * mix(K[j][0], K[j + 1][0], q) + V * mix(B[i][0], B[i + 1][0], p) + t * mix(T[i][0], T[i + 1][0], p);
    const Y = U * mix(F[j][1], F[j + 1][1], q) + u * mix(K[j][1], K[j + 1][1], q) + V * mix(B[i][1], B[i + 1][1], p) + t * mix(T[i][1], T[i + 1][1], p);
    return [X - (U * V * ax + u * V * bx + U * t * cx + u * t * dx), Y - (U * V * ay + u * V * by + U * t * cy + u * t * dy)];
  };
  const r = seeded(seed);
  const ph = r() * 6;
  const M = 36;
  const rim = [];
  const cor = (u) => round * Math.max(0, 1 - Math.min(u, 1 - u) / 0.13) ** 2;
  for (let i = 1; i <= 7; i++) rim.push(at(0, (i / 7.4) * (1 - round)));
  for (let i = 1; i < M; i++) {
    const u = i / M;
    rim.push(at(u, 1 - cor(u) - frill * (0.6 + 0.6 * Math.sin(u * 7 + ph) + 0.16 * Math.sin(u * 19 + ph * 2)) * Math.min(1, u * 6, (1 - u) * 6)));
  }
  for (let i = 7; i >= 1; i--) rim.push(at(1, (i / 7.4) * (1 - round)));
  const pts = [[...at(0, 0), 1], ...rim, [...at(1, 0), 1], at(0.5, 0)];
  const [b, p] = [at(0.5, 0), at(0.5, 1)];
  if (under) shape(ctx, pts, lgrad(ctx, b[0], b[1], p[0], p[1], [0, under, under].map((a) => `rgba(255,240,222,${a})`)), null);
  shape(ctx, pts, lgrad(ctx, b[0], b[1], p[0], p[1], hue.map((c, i) => rgba(c, i === 0 && root ? 0 : mix(a0, a1, i / (hue.length - 1))))), null);
  const line = (u, t0, t1, k) => Array.from({ length: k + 1 }, (_, i) => at(clamp(u), mix(t0, t1, i / k)));
  within(ctx, pts, () => {
    // ひだ: こい 帯と あかるい 帯が ゆっくり 入れかわる
    // （グラデーションは 明るい 帯と こい 帯の 1つずつを つかいまわし、こさだけ かえる）
    const Q = Math.max(6, Math.round(n * 0.62));
    const cut = Array.from({ length: Q + 1 }, (_, i) => line(i / Q, 0.02, 1.01, 3));
    const [dk, lt] = [[222, 92, 26], [255, 250, 240]].map((c) => lgrad(ctx, b[0], b[1], p[0], p[1], [rgba(c, 0.5), rgba(c, 1), rgba(c, 0.45)]));
    const g0 = ctx.globalAlpha;
    for (let i = 0; i < Q; i++) {
      const w = Math.sin(((i + 0.5) / Q) * waves * PI * 2 + ph);
      ctx.globalAlpha = g0 * Math.abs(w) * (w > 0 ? deep : deep * 1.3);
      shape(ctx, [...cut[i], ...cut[i + 1].slice().reverse()], w > 0 ? dk : lt, null);
    }
    ctx.globalAlpha = g0;
    const [r1, r2, lit] = [[], [], []];
    for (let i = 0; i <= n; i++) {
      const u = clamp((i + (i % n ? (r() - 0.5) * 0.5 : 0)) / n, 0.012, 0.988);
      const [s1, s2] = [0.42 + r() * 0.12, 0.72 + r() * 0.08];
      r1.push(line(u, 0.02, s1, 3));
      lit.push(line(u + 0.3 / n, 0.12, 0.92, 2));
      for (const d of [-0.17, 0.17]) {
        const fork = (a, c, t0, t1) => [0, 1, 2].map((k) => at(clamp(mix(a, c, [0, 0.7, 1][k])), mix(t0, t1, k / 2))); // 枝は もとの すじの 先から 分かれる
        r2.push(fork(u, u + d / n, s1, s2));
        r2.push([at(clamp(u + d / n), s2), at(clamp(u + (d * 1.8) / n), 0.985)]);
        if (n > 12) r2.push([at(clamp(u + d / n), s2), at(clamp(u + (d * 0.5) / n), 0.985)]);
      }
    }
    // はしは まるく しない（すけた 線が 枝の ところで かさなると、点が ならんで 見える）
    for (const [l, c, w] of [[lit, 'rgba(255,255,255,0.3)', 0.5], [r1, 'rgba(192,78,18,0.4)', 0.42], [r2, 'rgba(192,88,30,0.3)', 0.31]]) {
      ctx.beginPath();
      for (const q of l) trace(ctx, q, false);
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.lineCap = 'butt';
      ctx.stroke();
    }
  });
  // ふち: ひろがった 先は ほそく うすい 線、前の ふとい すじだけ こく（ぐるりと 同じ 太さで かこむと 紙を 切った ように 見える）
  if (edge) {
    ctx.save();
    ctx.globalAlpha *= 0.72;
    stroke(ctx, whole ? [at(0, 0), ...rim, at(1, 0)] : rim.slice(1, -1), edge, width * 0.72);
    ctx.restore();
    for (const u of [0, 1]) thread(ctx, [0, 0.25, 0.5, 0.75, 0.95].map((t) => at(u, (whole ? t : 0.14 + t * 0.86) * (1 - round))), [0.1, width * 1.25, width * 1.1, width * 0.7, 0.05], edge);
  }
  return { at, pts };
}

// ふくろの りんかく。pts = 目の 前の はし → 前 → 下 → うしろ → 目の うしろの はし（つけねは 目の 下の ふち ぜんぶ。
// まんまるの 玉を よこに おくと「くっつけた 風船」に 見えるので、目の 両はしから 肩の ように ひろがる 形に する）。
// S(f, k) = りんかくの とちゅう f（0〜1）を まんなかへ k ばいに ちぢめた 点
function sac(pts, [cx, cy], r) {
  const L = resample(pts, 61);
  const S = (f, k = 1) => {
    const x = clamp(f) * 60;
    const i = Math.min(59, Math.floor(x));
    const p = mixP(L[i], L[i + 1], x - i);
    return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k];
  };
  return { S, cx, cy, r, line: L, pts: L.filter((_, i) => i % 3 === 0).map((p, i, a) => (i === 0 || i === a.length - 1 ? [...p, 1] : p)) };
}
const sweep = (S, a, b, n, k = 1) => Array.from({ length: n + 1 }, (_, i) => S(mix(a, b, i / n), k));

// すきとおった まく。base = からだの うしろに おく うすい 地（かげの クイズで ふくろが 消えない ための あつみ。ほとんど 白）
const sacBase = (ctx, B, a) => shape(ctx, B.pts, `rgba(255,246,232,${a})`, null);
// root = 目の 下の ひふの 色が とけこむ ところ [x, y, rx, ry, こさ]、glint = まどの 光の はんい（りんかくの とちゅう）
function sacSkin(ctx, B, { root, glint, mid = 0.34, glow = [0.42, 0.5], low = [0.1, 1.02], bright = [0.3, 0.72] }) {
  const { S, cx, cy, r } = B;
  within(ctx, B.pts, () => {
    // まんなかは ほとんど すどおし、ふちへ ゆくほど まくを ななめに 見るので 色が こく なる
    ctx.fillStyle = rgrad(ctx, cx, cy, r * 1.16, [[255, 250, 238, mid], [255, 244, 224, mid], [255, 230, 196, 0.1 + mid * 0.8], [250, 198, 140, 0.48], [234, 140, 68, 0.76]].map((c) => rgba(c, c[3])));
    ctx.fillRect(cx - r * 1.7, cy - r * 1.7, r * 3.4, r * 3.4);
    // 下に たまる こい 色と、左上の 光が 水を とおって 右下に あつまった 明るい ところ
    haze(ctx, cx + r * low[0], cy + r * low[1], r * 1.05, r * 0.5, '236,136,60', 0.4);
    haze(ctx, cx + r * glow[0], cy + r * glow[1], r * 0.52, r * 0.38, '255,253,240', 0.8);
    for (const [x, y, rx, ry, a] of root) haze(ctx, x, y, rx, ry, '240,124,44', a);
    rimShade(ctx, null, r * 0.17, 0.22, '222,112,44', 8, [B.line.filter((_, i) => i % 4 === 0)]);
  });
  // 水を とおった 光が 右下の ふちの 内がわに たまる（ぐるりと 同じ 太さの 白い わに すると、虫めがねの レンズに 見える）
  for (let i = 1; i <= 5; i++) thread(ctx, sweep(S, bright[0] + i * 0.012, bright[1] - i * 0.012, 14, 0.9), [0.05, r * 0.03 * i, r * 0.045 * i, r * 0.026 * i, 0.05], 'rgba(255,251,236,0.17)');
  // まどの 光 1つ（まるい 面に そって まがる。はしを ぼかす）
  const [g0, g1] = glint;
  const m = (g1 - g0) * 0.056;
  for (let i = 0; i < 7; i++) {
    const [o, n] = [sweep(S, g0 + i * m, g1 - i * m, 6, 0.86 - i * 0.016), sweep(S, g1 - (i + 1) * m, g0 + (i + 1) * m, 6, 0.6 + i * 0.016)];
    for (const l of [o, n]) for (const j of [0, 6]) l[j].push(1);
    shape(ctx, [...o, ...n], 'rgba(255,255,255,0.18)', null);
  }
  // りんかく: 水の おもさで はった 下がわだけ すこし こく、目の がわの はしは ほおの ひふへ すっと とける
  thread(ctx, B.line.filter((_, i) => i % 2 === 0), [0.02, 0.05, 0.16, 0.3, 0.4, 0.5, 0.54, 0.48, 0.38, 0.3, 0.16, 0.05, 0.02], 'rgba(176,84,30,0.8)', 44);
}

// うえを むいた 小さな 目（よこから）: 目玉は くらく、ひとみは 上の めんに のる ひらたい だ円
function upEye(ctx, x, y, rx, ry, far = false) {
  if (far) oval(ctx, x + 0.4, y + ry * 0.5, rx * 1.22, ry * 1.2, '#dc6420', BUB_EDGE, 0.36); // まわりの ひふの もりあがり
  else haze(ctx, x + 0.2, y + ry * 0.4, rx * 1.9, ry * 1.7, '222,92,26', 0.8);
  shape(ctx, ell(x, y, rx, ry, 20), vgrad(ctx, y - ry, y + ry, ['#d8a848', '#8e5a1c', '#4c240c', '#7a3610']), 'rgba(96,36,8,0.9)', 0.36);
  oval(ctx, x - rx * 0.05, y - ry * 0.42, rx * 0.74, ry * 0.48, '#120c0a', 'rgba(255,222,132,0.75)', 0.26, -0.06);
  oval(ctx, x - rx * 0.3, y - ry * 0.6, rx * 0.2, ry * 0.15, 'rgba(255,255,255,0.95)', null, 0, -0.3);
  // 下の まぶたの ひだ: 目玉の 下はんぶんを ひふが つつむ（玉を ふちに のせただけに 見せない）
  const lid = (k) => [-1.16, -0.86, -0.4, 0.08, 0.52, 0.9, 1.16].map((a) => [x + a * rx, y + ry * (k * Math.sqrt(Math.max(0, 1 - (a / 1.2) ** 2)) - 0.12)]);
  thread(ctx, lid(1.22), [0.1, ry * 0.36, ry * 0.52, ry * 0.36, 0.1], far ? '#d4601c' : '#e2742a');
  thread(ctx, lid(1.0), [0.05, 0.24, 0.32, 0.24, 0.05], 'rgba(92,30,6,0.6)');
  thread(ctx, lid(1.16), [0.05, 0.2, 0.36, 0.2, 0.05], 'rgba(255,206,146,0.55)');
}

const BUB = (() => {
  // おの つけねを すこし 下へ しならせる（まっすぐだと パンの ように かたく 見える）
  const w = (l) => l.map(([x, y]) => [x, y + (x > 6 ? 7.4 * ((x - 6) / 42) ** 2 : 0)]);
  return {
    top: w([[-64.6, 0.2], [-64.4, -3], [-62.2, -7], [-57.6, -10.4], [-50.6, -13], [-41, -15.8], [-28, -18.6], [-13, -20.1], [1, -19.9], [14, -18], [25, -15], [34.6, -11.9], [42, -9.9], [48.4, -9.2]]),
    bot: w([[48, 2.5], [41, 6], [33, 11.2], [23, 17.8], [11, 22.6], [-2, 24.4], [-15, 22.9], [-27, 18.6], [-37.4, 14.6], [-47, 11.8], [-54.4, 9.8], [-60, 7], [-63.6, 3.8]]),
    gill: [[-32, -11.6], [-26.8, -6.4], [-24.2, 1], [-25.2, 9.4], [-31, 17]],
  };
})();
const bubbleEye = {
  group: 'carp', level: 2, similar: ['ranchu', 'telescopeGoldfish'],
  box: [-73, -32, 92, 41],
  draw(ctx) {
    const B = BUB;
    const body = [...B.top, ...B.bot];
    const back = { a0: 0.85, a1: 0.6, hue: [[222, 88, 26], [240, 142, 68], [250, 196, 144], [253, 226, 200]], edge: 'rgba(178,96,46,0.62)' };
    // むこうがわの おびれ・しりびれ・はらびれ
    veil(ctx, { base: [[43, -3], [47, 2.4], [46, 9]], tip: [[70, -33], [79, -31], [83, -20], [80, -6], [80, 4], [89, 11], [92.6, 21], [86, 28]], front: [[43, -3], [53, -9.6], [70, -33]], back: [[46, 9], [62, 17.6], [86, 28]] }, { ...back, n: 14, seed: 51, waves: 3 });
    veil(ctx, { base: [[28, 12], [32, 10], [36, 8]], tip: [[41.4, 26.6], [44.6, 28.6], [47.6, 25.4], [48.6, 19.6]], front: [[28, 12], [34, 20.8], [41.4, 26.6]], back: [[36, 8], [43, 13], [48.6, 19.6]] }, { ...back, n: 7, seed: 53, waves: 1 });
    veil(ctx, { base: [[2, 22], [6, 22], [10, 21]], tip: [[12.6, 34], [15.8, 36], [19, 33.2], [20.2, 28.6]], front: [[2, 22], [6, 29], [12.6, 34]], back: [[10, 21], [16, 24], [20.2, 28.6]] }, { ...back, n: 7, seed: 54, waves: 1 });

    // むこうの ふくろと 目。かおの うしろから 前へ はみ出し、上は むこうの 目の 下へ つながる
    const far = sac([[-60.2, -8.8], [-64.2, -5.6], [-68.8, -0.6], [-71.9, 6.2], [-71.8, 13.4], [-68.6, 19.8], [-62.4, 23.4], [-55, 22.8], [-49.4, 18], [-47, 10], [-48.6, 1], [-54, -6]], [-59.6, 9.2], 13.4);
    sacBase(ctx, far, 1);
    sacSkin(ctx, far, { root: [[-59, -4, 11, 9, 0.95]], glint: [0.18, 0.33], bright: [0.42, 0.66] });
    upEye(ctx, -57.2, -11, 3, 2.5, true);
    // 手前の ふくろの 地（あごより 下へ 出る ところ）。からだの うしろへ おき、むこうの ふくろが すける ように うすく する。
    // 形は 水の 入った ふくろ: 目の 下の みじかい くびから ひろがり、下の ほうが 重く ふくらむ
    const near = sac([[-51.8, -9.4], [-55.4, -6], [-57.9, -0.8], [-59.7, 6], [-60.2, 13.4], [-58, 21], [-52.4, 27.2], [-45, 29.8], [-37.2, 28.2], [-31.8, 22.6], [-29.7, 14.8], [-30, 6.8], [-32.6, -0.4], [-36.4, -5.8], [-41, -9.4]], [-45, 14.2], 15.2);
    sacBase(ctx, near, 0.55);

    // からだ
    const at = skin(B.top.slice(4), B.bot.slice(0, 10).reverse(), 0.6, 1.4);
    const COL = [[208, 64, 14], [230, 86, 20], [243, 118, 34], [248, 146, 52], [251, 184, 100], [254, 220, 174], [255, 243, 226], [253, 236, 214]];
    shape(ctx, body, vgrad(ctx, -20, 24, COL.map((c) => rgba(c, 1))), null);
    within(ctx, body, () => {
      goldScales(ctx, at, {
        cols: 25, rows: 12, u0: 0.16, seed: 66,
        tone: (u, v) => ramp(COL, v * 0.98 + 0.01),
        glow: (u, v) => Math.exp(-(((v - 0.27) / 0.13) ** 2)) * (0.75 + 0.25 * Math.sin(u * 9)),
        soft: (u, v) => clamp((u - 0.2) * 9) * clamp(1.25 - v * 1.0) * clamp((1.02 - u) * 9),
      });
      haze(ctx, -4, -10, 44, 6, '255,238,196', 0.34); // せなかの つや
      // 横の すじ（側線）は 点を ならべる
      const side = resample(Array.from({ length: 10 }, (_, i) => at(0.3 + (i / 9) * 0.68, 0.47)), 25);
      lines(ctx, side.map(([x, y]) => [[x - 0.6, y], [x + 0.6, y + 0.05]]), 'rgba(140,46,8,0.26)', 0.45);
      rimShade(ctx, null, 7, 0.24, '134,34,0', 7, [B.top.slice(1)]);
      rimShade(ctx, null, 8, 0.24, '226,140,70', 7, [B.bot]);
      haze(ctx, 44, 1, 14, 10, '238,112,34', 0.45); // おの つけねは おびれの 色へ つづく
      haze(ctx, 50, 4, 9, 13, '238,110,34', 0.9);
      // あたま: うろこの ない なめらかな ひふ。色は からだから つづける
      for (let i = 1; i <= 7; i++) stroke(ctx, B.gill.map(([x, y]) => [x + 1.3, y]), 'rgba(130,44,4,0.05)', i * 0.75);
      const head = [...B.top.slice(0, 6), ...B.gill, ...B.bot.slice(8)];
      shape(ctx, head, vgrad(ctx, -18, 15, ['#d2470f', '#e65f18', '#f27f2a', '#f79a48', '#fbbe7c', '#feddb4', '#fff0da']), null);
      within(ctx, head, () => {
        haze(ctx, -32, -3, 7, 8, '255,214,150', 0.55); // えらぶたの 金ぞくの つや
        haze(ctx, -62, 0, 6, 5, '255,216,160', 0.4);
        rimShade(ctx, null, 7, 0.24, '134,34,0', 11, [[[-73, 3], [-66, -0.4], ...B.top.slice(1)]]);
        thread(ctx, [[-34.6, -8], [-32.4, -3], [-32.2, 2]], [0.1, 0.6, 0.1], 'rgba(160,60,14,0.24)');
      });
      thread(ctx, B.gill, [0.05, 0.6, 0.85, 0.75, 0.2], 'rgba(150,52,10,0.75)');
      thread(ctx, B.gill.map(([x, y]) => [x - 0.9, y]), [0.05, 0.5, 0.7, 0.5, 0.1], 'rgba(255,236,196,0.6)');
    });
    thread(ctx, B.top, [0.45, 0.55, 0.55, 0.55, 0.55, 0.5, 0.05], BUB_EDGE, 40);
    // おなかの 線。手前の ふくろと 重なる ところには 線を 引かず、からだと 水の さかいを あわい 色で ぼかす
    // （まっすぐな 線が すけると、ふくろに ひびや おれ目が ある ように 見える）
    thread(ctx, [[46.4, 9.9], ...B.bot.slice(1, 8), [-30.4, 17.2]], [0.05, 0.4, 0.5, 0.5, 0.5, 0.5, 0.5, 0.4, 0.05], BUB_EDGE, 30);
    within(ctx, near.pts, () => {
      for (let i = 1; i <= 7; i++) stroke(ctx, [[-27, 18.6], [-37.4, 14.8], [-47, 12], [-54.4, 9.8], [-61, 6.6]], 'rgba(255,236,208,0.2)', i * 1.5);
    });
    thread(ctx, [[-57.6, 8.4], ...B.bot.slice(11), B.top[0]], [0.02, 0.36, 0.5, 0.5, 0.45], BUB_EDGE);

    // 小さな キンギョの 口（みじかく すこし 上むき）と はなの あな。くちびるを 線で かこむと 人の 口に 見えるので、色の もりあがりだけに する
    shape(ctx, [[-64.2, -1.8], [-65.7, -0.5], [-65.5, 1.1], [-65.2, 2.7], [-63.6, 4], [-62.4, 1]], '#f08a3a', null);
    haze(ctx, -63, 1.2, 3, 3.6, '248,166,92', 0.9);
    stroke(ctx, [[-64.5, -2], [-65.7, -0.5], [-65.5, 0.9]], BUB_EDGE, 0.42);
    stroke(ctx, [[-65.5, 1.3], [-65.4, 2.4], [-64.7, 3.4], [-63.4, 4.3]], BUB_EDGE, 0.42);
    thread(ctx, [[-65.7, 1.1], [-64.2, 1.5], [-62.7, 1.6]], [0.4, 0.46, 0.05], '#7a2a0a');
    oval(ctx, -60.4, -4.6, 0.8, 0.5, 'rgba(110,34,6,0.75)', null, 0, -0.5);
    thread(ctx, [[-61.5, -5], [-60.4, -5.5], [-59.4, -4.9]], [0.1, 0.45, 0.1], 'rgba(255,214,160,0.8)');

    // 手前の ふくろ: からだの 上へ すきとおった まくを かさねる（あごと えらぶたの 線が すける）
    sacSkin(ctx, near, { mid: 0.44, root: [[-46.4, -6, 10, 8, 0.95], [-46, -1, 14, 8, 0.45]], glint: [0.16, 0.3], bright: [0.5, 0.74] });
    // 目の 下の ふちから ふくろへ ひろがる やわらかい ひだ
    for (const [a, b, c, w] of [[[-50.6, -6.2], [-53, -2], [-54.6, 2.6], 0.5], [[-48, -5.2], [-49.6, -1.6], [-50.2, 2.4], 0.36], [[-44.4, -5.4], [-43, -2], [-42, 2], 0.36], [[-42.2, -6.4], [-38.8, -2.4], [-36, 2.6], 0.5]]) thread(ctx, [a, b, c], [0.1, w, 0.05], 'rgba(186,72,18,0.36)');
    upEye(ctx, -46.6, -10.4, 4, 3.3);

    // おびれ（手前の 1くみ）。むこうの くみと 先を ずらし、4つの 先が 見える ように ひろげる
    veil(ctx, { base: [[44.4, -3.8], [48, 0.6], [49, 4.4], [47.6, 8.2], [44.4, 11]], tip: [[86, -22], [92.6, -17], [93, -8], [84, 2], [78, 9], [80, 19], [84, 31], [79, 40], [70, 42]], front: [[44.4, -3.8], [54, -3.8], [68, -9.4], [86, -22]], back: [[44.4, 11], [51.6, 14.6], [60, 26.6], [70, 42]] }, { n: 19, seed: 59, root: 1, waves: 3.4, a0: 0.9, a1: 0.55 });
    // からだの 色を おびれへ とかす（切った ところに ひれを つけた ように 見せない）
    within(ctx, [[36, -7.4], [44, -3.8], [50, -2.6], [58, -4.4], [66, -5], [66, 15], [60, 23], [51.4, 13.4], [44, 10.6], [36, 11.4]], () => {
      haze(ctx, 49, 4, 13, 12, '240,116,36', 0.95);
      for (let i = 0; i < 9; i++) thread(ctx, [[45 + (i % 2), -2 + i * 1.5], [51, -2 + i * 1.7], [60, -5 + i * 2.8]], [0.05, 0.4, 0.05], 'rgba(196,76,16,0.42)'); // すじは からだの 中から はじまる
    });
    // 手前の しりびれ・はらびれ・むなびれ。つけねに 小さな 肉の もりあがりと かげを おき、からだから 生えて 見せる
    const low = { hue: [[254, 226, 188], [250, 184, 112], [253, 214, 164], [255, 238, 216]], a0: 0.9, a1: 0.7, root: 1, fade: true, under: 0.5, frill: 0.02 };
    haze(ctx, 27, 15.6, 7, 3.4, '196,92,30', 0.3);
    veil(ctx, { base: [[20.6, 17.6], [25.6, 15.2], [30.6, 12.4]], tip: [[31, 31.6], [35, 34], [39, 31.4], [41.4, 24.6]], front: [[20.6, 17.6], [25, 25.8], [31, 31.6]], back: [[30.6, 12.4], [37, 16.4], [41.4, 24.6]] }, { ...low, n: 9, seed: 61, waves: 1.3 });
    haze(ctx, -4, 22.6, 9, 3.4, '196,92,30', 0.26);
    veil(ctx, { base: [[-10, 21.6], [-4.6, 22.6], [1, 22.2]], tip: [[1.4, 38.6], [5.4, 41.8], [9.8, 39.8], [12.6, 32.6]], front: [[-10, 21.6], [-5.4, 31.4], [1.4, 38.6]], back: [[1, 22.2], [8.4, 25.6], [12.6, 32.6]] }, { ...low, n: 9, seed: 62, waves: 1.3 });
    haze(ctx, -15, 13.4, 13, 8, '150,60,10', 0.26); // むなびれが からだへ おとす かげ
    veil(ctx, { base: [[-23.2, 7.6], [-22, 10.4], [-23, 13.4]], tip: [[-3.4, 13], [-1, 18.6], [-4.4, 25], [-9, 28]], front: [[-23.2, 7.6], [-12.6, 8], [-3.4, 13]], back: [[-23, 13.4], [-17.6, 21.6], [-9, 28]] }, { n: 11, seed: 63, waves: 1.6, a0: 0.85, a1: 0.66, root: 1, whole: false, under: 0.6, frill: 0.02 });
    haze(ctx, -21.4, 10.4, 5.4, 4.6, '250,164,84', 0.85); // 肉の つけね
    thread(ctx, [[-22.6, 6.8], [-24, 10.4], [-22.8, 14.2]], [0.05, 0.5, 0.05], 'rgba(150,52,10,0.4)');
  },
};

// 2まいめ: うえから。およいで ゆるく まがった からだ（デメキンの まっすぐな うえからの 絵と 分ける）。
const BUB_TOP = (() => {
  // どうの まんなかは 太く（ほそながいと コイに 見える。キンギョは ずんぐり）、あたまの ところは まっすぐ（まげると 左右の ふくろが 前後に ずれて ちがう 形に 見える）。
  // 太さは からだの とちゅうごとに 決める: 口は まるく みじかい（ほそく のばすと アヒルの くちばしに 見える）、あたまは からだの 8わり
  const W = [[0, 10.6], [0.0125, 15.2], [0.025, 18.4], [0.05, 21.8], [0.08, 23.8], [0.12, 25], [0.18, 27.2], [0.26, 31.4], [0.35, 35.4], [0.45, 36.4], [0.56, 33.4], [0.67, 26.8], [0.78, 18.6], [0.88, 11.8], [0.95, 8.4], [1, 7.8]];
  const at = (t) => { const i = clamp(W.filter((p) => p[0] <= t).length - 1, 0, W.length - 2); return mix(W[i][1], W[i + 1][1], clamp((t - W[i][0]) / (W[i + 1][0] - W[i][0]))); };
  let w = Array.from({ length: 81 }, (_, i) => at(i / 80));
  for (let k = 0; k < 4; k++) w = w.map((x, i) => (i > 0 && i < 80 ? (w[i - 1] + x * 2 + w[i + 1]) / 4 : x));
  const S = snake([[-60, 2.6], [-48, 1.4], [-34, 0], [-16, -1.4], [4, -1], [22, 2.8], [37, 9.4], [48, 17.6]], w, 81);
  const nose = [[0.18, 0.9], [0.5, 1.5], [0.82, 0.9]].map(([k, d]) => { const [x, y] = mixP(S.up[0], S.down[0], k); const [a, b] = [S.c[0], S.c[2]]; const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [x + ((a[0] - b[0]) / l) * d, y + ((a[1] - b[1]) / l) * d]; });
  const tip = [S.c[80][0] * 2 - S.c[79][0], S.c[80][1] * 2 - S.c[79][1]]; // おの つけねは まるく とじる
  return { ...S, nose, outline: [...nose, ...S.down.filter((_, i) => i % 2 === 0 && i < 79), S.down[79], tip, S.up[79], ...S.up.filter((_, i) => i % 2 === 0 && i < 79).reverse()] };
})();
const bubbleAbove = {
  box: [-66, -33, 89, 58],
  draw(ctx) {
    const S = BUB_TOP;
    // からだに そった ものさし: i = あたまから うしろ（0〜80）、d = よこ（−が 絵の 上がわ）
    const P = (i, d) => {
      const j = Math.max(0, Math.min(79, Math.floor(i)));
      const [a, b] = [mixP(S.up[j], S.up[j + 1], i - j), mixP(S.down[j], S.down[j + 1], i - j)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const c = mixP(S.c[j], S.c[j + 1], i - j);
      return [c[0] + ((b[0] - a[0]) / l) * d, c[1] + ((b[1] - a[1]) / l) * d];
    };
    // むなびれ・はらびれ（からだの 下から ななめ うしろへ。まっすぐ よこへ 出すと あしに 見える）
    for (const s of [-1, 1]) {
      const k = s < 0 ? 0.97 : 0.98;
      const f = s < 0 ? 3 : 0.6; // 左右で すこし ずらす（ひれは うごくので、左右を 同じ 形に しない）
      veil(ctx, { base: [P(21, s * 10), P(24, s * 11), P(27, s * 11)], tip: [P(22 + f, s * 31 * k), P(28 + f, s * 34 * k), P(35 + f * 0.6, s * 31 * k), P(39 + f * 0.4, s * 23 * k)], front: [P(21, s * 10), P(20 + f * 0.4, s * 21), P(22 + f, s * 31 * k)], back: [P(27, s * 11), P(33, s * 15), P(39 + f * 0.4, s * 23 * k)] }, { n: 12, seed: 71 + s, waves: 1.6, a0: 0.9, a1: 0.55 });
      veil(ctx, { base: [P(43, s * 12), P(46, s * 12), P(49, s * 11)], tip: [P(51, s * 22.4), P(55, s * 21.8), P(57.6, s * 16.6)], front: [P(43, s * 12), P(46.4, s * 18.4), P(51, s * 22.4)], back: [P(49, s * 11), P(54, s * 12.6), P(57.6, s * 16.6)] }, { n: 7, seed: 75 + s, waves: 1, a0: 0.8, a1: 0.6 });
    }
    // おびれ: 左右 2まい、それぞれ 先が 2つに 分かれて ぜんぶで 4つ。からだの まがりに つづいて ながれる
    const [r0, r1] = [S.c[72], S.c[79]];
    const dir = Math.atan2(r1[1] - r0[1], r1[0] - r0[0]);
    const R = (deg, r) => { const a = dir + ((deg - (14 * r) / 45) * PI) / 180; return [r1[0] - Math.cos(dir) * 5 + Math.cos(a) * r, r1[1] - Math.sin(dir) * 5 + Math.sin(a) * r]; };
    const lobe = [[-9, 0.72], [-1, 0.9], [8, 1], [17, 0.96], [25, 0.8], [31, 0.7], [38, 0.78], [46, 0.95], [55, 1], [63, 0.9], [68, 0.72]]; // [ひらく むき, 長さ]
    const tail = (s, len, seed) => {
      const S2 = { base: [P(71, -1.2 * s), P(72, 2 * s), P(71, 5 * s)], tip: lobe.map(([d, q]) => R(d * s, len * q)), front: [P(71, -1.2 * s), R(-5 * s, len * 0.36), R(-9 * s, len * 0.72)], back: [P(71, 5 * s), P(77, 5.6 * s), R(56 * s, len * 0.36), R(68 * s, len * 0.72)] };
      return veil(ctx, S2, { n: 16, waves: 3, seed, round: 0, whole: true, a0: 0.9, a1: 0.52, hue: [[238, 108, 32], [240, 122, 40], [247, 156, 74], [253, 202, 142], [255, 222, 178], [255, 238, 216]] });
    };
    // からだより 先に 描く。からだの はしは すけて うすく なり、うろこの 下から すじが はじまる（まるい はしを のせると、さした ように 見える）
    const under = tail(1, 47, 78);
    within(ctx, under.pts, () => { // 上に かさなる 1まいの うすい かげ
      const l = [0.1, 0.4, 0.7, 1].map((t) => mixP(P(74, 1.6), R(10, 46), t));
      for (let i = 1; i <= 4; i++) stroke(ctx, l, 'rgba(186,84,26,0.045)', i * 2.5);
    });
    tail(-1, 48, 77);

    // あたまの ものさし: 目と ふくろは からだの まがりに そわせず、あたまの まっすぐな じくで 左右 そろえる。[目から うしろへ, じくから 外へ]
    const [h0, h1] = [S.c[1], S.c[17]];
    const hl = Math.hypot(h1[0] - h0[0], h1[1] - h0[1]);
    const [ax, ay] = [(h1[0] - h0[0]) / hl, (h1[1] - h0[1]) / hl];
    const H = (a, b) => [S.c[9][0] + ax * a - ay * b, S.c[9][1] + ay * a + ax * b];
    // ふくろ: 目の 前から うしろまでの ひふが そのまま ひろがり、目を 外がわから つつむ。くびを ほそく すると 風船を つけた ように 見える。
    // 水の おもさで うしろの 外がわが すこし ふくらむ（まんまるの 玉に しない）
    const RING = [[-8.6, 5], [-9, 8.6], [-10.6, 12.4], [-12.2, 17.6], [-12, 23.8], [-9, 29.4], [-3.6, 33], [3, 34.2], [9.8, 32.4], [15, 27.8], [17.4, 21.6], [16.8, 16], [14.4, 11.6], [13, 7]];
    const sacs = [-1, 1].map((s) => ({ s, ...sac(RING.map(([a, b]) => H(a, b * s)), H(2.4, 20.6 * s), 14.4) }));
    for (const B of sacs) {
      const u = B.s < 0; // 光は 左上: 上の ふくろは 外がわ、下の ふくろは 前がわに 光が のる
      sacBase(ctx, B, 0.4);
      sacSkin(ctx, B, { mid: 0.26, root: [[...H(0.6, B.s * 11), 13, 9.4, 0.95]], glint: u ? [0.32, 0.46] : [0.17, 0.3], bright: u ? [0.6, 0.84] : [0.46, 0.76], glow: u ? [0.4, 0.3] : [0.35, 0.45], low: u ? [0.7, 0.8] : [0.2, 1.02] });
    }

    const body = S.outline;
    const COL = [[216, 78, 16], [236, 102, 26], [248, 138, 50], [250, 150, 60], [244, 124, 38], [232, 98, 24], [208, 72, 14]];
    shape(ctx, body, lgrad(ctx, ...S.c[66], ...S.c[79], [1, 0.9, 0.55, 0.2, 0].map((a) => rgba([234, 110, 32], a))), null);
    within(ctx, body, () => {
      const g = skin(S.up, S.down, 0.8);
      goldScales(ctx, g, {
        cols: 28, rows: 12, u0: 0.18, seed: 83,
        tone: (u, v) => ramp(COL, v),
        glow: (u, v) => Math.exp(-(((v - 0.33) / 0.13) ** 2)),
        soft: (u) => clamp((u - 0.24) * 12) * clamp((0.97 - u) * 7),
      });
      const mid = Array.from({ length: 14 }, (_, i) => g(0.26 + (i / 13) * 0.6, 0.36));
      for (let i = 1; i <= 5; i++) stroke(ctx, mid, 'rgba(255,238,196,0.08)', i * 2.4);
      rimShade(ctx, null, 7, 0.25, '134,34,0', 7, [S.up, S.down].map((l) => l.filter((_, i) => i % 4 === 0 && i < 68)));
      // あたま: うろこの ない なめらかな ひふ。うしろへ いくほど うすく して からだへ つづける
      const hd = [...S.nose, ...S.down.slice(0, 20), P(22, 7), P(23.6, 0), P(22, -7), ...S.up.slice(0, 20).reverse()];
      const [hx, hy] = P(8, -3);
      shape(ctx, hd, rgrad(ctx, hx, hy, 20, ['rgba(252,170,84,1)', 'rgba(246,144,56,1)', 'rgba(236,114,32,0.9)', 'rgba(224,92,20,0)']), null);
      rimShade(ctx, null, 4, 0.2, '134,34,0', 9, [[...S.up.slice(0, 22).reverse(), ...S.nose, ...S.down.slice(0, 22)].filter((_, i) => i % 2 === 0)]);
      for (const s of [-1, 1]) { // えらぶたの ふち（左右の わき）と、うすい ほおの もりあがり
        const lid = [P(17, s * 14.4), P(20.4, s * 12), P(22.4, s * 8.4), P(22.8, s * 5)];
        for (let i = 1; i <= 3; i++) stroke(ctx, lid, 'rgba(140,44,6,0.08)', i * 1.5);
        thread(ctx, lid, [0.3, 0.7, 0.6, 0.05], 'rgba(140,44,6,0.6)');
        thread(ctx, lid.map(([x, y]) => [x - 0.9, y - 0.2]), [0.1, 0.5, 0.4, 0.05], 'rgba(255,220,164,0.55)');
        haze(ctx, ...P(15.6, s * 8), 5, 3.6, '255,206,136', 0.4);
        haze(ctx, ...H(0, s * 6.6), 6, 2.4, '196,72,14', 0.2); // 目の うちがわの くぼみ
      }
      haze(ctx, ...P(2.6, 0), 4, 4.6, '255,206,140', 0.5); // 上くちびるの まるみ
      thread(ctx, [P(1.5, -4.6), P(0.4, -2.4), P(0, 0), P(0.4, 2.4), P(1.5, 4.6)], [0.05, 0.4, 0.5, 0.4, 0.05], 'rgba(150,50,10,0.45)');
    });
    // りんかく: ふくろの くびの ところは 引かず（ひふが つづいて いる）、おびれの 手前で きえる
    const SIDE = [0.05, 0.4, 0.52, 0.54, 0.54, 0.5, 0.4, 0.05];
    for (const l of [S.up, S.down]) thread(ctx, l.slice(18, 76), SIDE, BUB_EDGE, 40);
    thread(ctx, [...S.down.slice(0, 5).reverse(), ...S.nose.slice().reverse(), ...S.up.slice(0, 5)], [0.05, 0.5, 0.54, 0.5, 0.05], BUB_EDGE, 24);
    for (const { pts, s } of sacs) {
      within(ctx, [...pts, H(9, s * 2), H(-8, s * 2)], () => {
        haze(ctx, ...H(0.6, s * 13), 13, 5.4, '241,128,46', 1);
        haze(ctx, ...H(0.6, s * 14.6), 14, 7.6, '244,150,76', 0.6);
      });
      // 目の まわりから 外へ ひろがる ひだ（ふくろが 目の すぐ よこの ひふから 生えて いる）
      for (const [a, b, c, d] of [[-5.4, 14.6, -8.6, 20], [-2.4, 16.6, -3.6, 21.6], [2.6, 16.6, 4, 21.6], [5.8, 14.6, 9.4, 20]]) thread(ctx, [H(a, s * b), H((a + c) / 2 - (c - a) * 0.1, s * (b + d) / 2), H(c, s * d)], [0.1, 0.45, 0.05], 'rgba(186,72,18,0.3)');
    }
    // うえを むく 目。ふくろの うちがわの ふちに しずめ、まわりの ひふを 目玉へ かぶせる（玉を のせただけに 見せない）
    for (const s of [-1, 1]) {
      const [x, y] = H(0, s * 12.5);
      const arc = (r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n) * PI; return H(Math.cos(a) * r * 1.08, s * (12.5 + Math.sin(a) * r)); });
      haze(ctx, x, y, 7, 6.6, '206,80,18', 0.75);
      shape(ctx, arc(3.2, 0, 2, 20).slice(0, -1), rgrad(ctx, x, y, 3.5, ['#e6b850', '#d09a3a', '#a8701f', '#5a2a0c']), null);
      thread(ctx, arc(2.5, -1.02, 0.02), [0.1, 0.9, 1.1, 0.9, 0.1], 'rgba(70,26,6,0.5)'); // かぶさる ひふが 目玉へ おとす かげ
      disc(ctx, x, y, 2.05, '#120c0a', 'rgba(255,222,132,0.5)', 0.22);
      disc(ctx, x - 0.75, y - 0.8, 0.52, 'rgba(255,255,255,0.95)');
      // まぶた: あたまの がわは あつい ひふが ふちを かくし、ふくろの がわは うすい まくが ふちを うける
      thread(ctx, arc(3.5, -1.14, 0.14), [0.1, 1.3, 2, 1.3, 0.1], '#e27430');
      thread(ctx, arc(2.85, -1.1, 0.1), [0.05, 0.36, 0.5, 0.36, 0.05], 'rgba(92,30,6,0.75)');
      thread(ctx, arc(3.7, -0.72, -0.3), [0.05, 0.5, 0.7, 0.4, 0.05], 'rgba(255,196,130,0.5)');
      thread(ctx, arc(3.5, 0.02, 0.98), [0.1, 0.6, 0.8, 0.6, 0.1], '#ea8840');
      thread(ctx, arc(3.12, 0, 1), [0.05, 0.22, 0.26, 0.22, 0.05], 'rgba(92,30,6,0.5)');
      thread(ctx, arc(5.3, 0.1, 0.9), [0.05, 0.9, 1.3, 0.9, 0.05], 'rgba(200,84,24,0.22)'); // ふくろが 目を うける くぼみ
      // はなの あな
      const [nx, ny] = P(3.6, s * 3.8);
      oval(ctx, nx, ny, 0.75, 0.55, 'rgba(110,34,6,0.75)');
    }
  },
};

// ---------- ヌートリア ----------
// からだ 40〜60cm・しっぽ 20〜40cm（からだの 2/3 ほど）。環境省の 種の 説明・博物館の 記さいの 文から: 大きい あたまに 四角い はなさき、目と みみは 小さく 高い 所、
// 口の まわりだけ 白い、ひげは 白くて 長い（ビーバーは くろい）、まえばは オレンジ、しっぽは 丸くて ほそく 毛が 少ない（ビーバーは ひらたい）、
// うしろ足は まえ足より ずっと 大きく、5本の うち 4本の あいだに みずかき。
// すがた: きしで うしろ足に すわり、すこし からだを 起こして アシの くきを 両手で もつ。くびを 見せて まるい 玉に しない。
// 白い ひげは 白い 地では 見えないので、こい 毛の ほおと くびの 上へ 流す
const NUT = {
  body: [
    { e: [27, 20, 26, 25, 0.2] }, // しり（いちばん 高く まるい）
    { e: [10, 2, 25, 19, 0.86], k: 10 }, // せなか
    { e: [-3, -5, 16, 19, 0.35], k: 9 }, // むね
    { e: [4, 24, 17, 18, 0.2], k: 9 }, // おなか（むねから あしまで つづく）
    { c: [-3, -16, 14, -15, -32, 13], k: 9 }, // くび
    { e: [-24, -38.6, 15, 11.6, -0.04], k: 6 }, // あたま
    { p: [[-24, -49.4], [-36, -48.8], [-46, -47.2], [-52.4, -45], [-55.4, -41.4], [-56, -35], [-54.8, -29.6], [-51, -27.4], [-40, -25.6], [-28, -26]], k: 3 }, // 四角い はなさき（ふかくて 先が まるい。まっすぐ とがらせると クマや モグラに 見える）
    { c: [-45, -22.4, 4.6, -33, -20.6, 8.4], k: 3 }, // 下あご（のどまで 1つづき。あいだに 白い すきまを あけない）
    { c: [-32, -17, 8, -16, -3, 13], k: 6 }, // のどから むね
    { c: [14, 41, 7.8, 31, 38.4, 9.6], k: 6 }, // かかとと しりの 下（じめんに ついた 毛）
  ],
  // ひたいの 線: みみから はなまで 1本の ゆるい まがり（部品を つないだ ままだと まっすぐな 面が ならんで 見える）
  crown: [[-12.4, -47], [-17, -49], [-22, -50.2], [-27, -50.6], [-32, -50.3], [-37, -49.5], [-42, -48.4], [-47, -46.9], [-50.6, -45.5]],
  arm: [[-4, -4], [-15, 13], [-27, 9.4], [-33.6, 3.4]],
  farArm: [[-16, 0, 7], [-25, 5, 5], [-32, 1.4, 3.7], [-37.4, -5.4, 2.8]],
  tail: [[42, 30], [55, 42], [71, 47.4], [88, 46.4], [104, 39.6], [115, 28.4], [120, 15]], // からだの 2/3 ほど。長く ほそい ねずみの しっぽを はっきり 見せる（みじかいと ビーバーに 見える）
  // すわった うしろ足: もも（ひざが 前）→ すねが うしろ下へ もどる → かかと
  thigh: [{ e: [20, 20, 18.6, 17.4, 0.5] }, { c: [6, 26, 8.4, 5, 37, 6], k: 6 }],
  stem: [[-22, 20], [-34.4, 3.4], [-44.6, -9.4], [-56.6, -24], [-68, -39], [-75, -53]],
};
// 毛の むき: はな → せなか → しりへ ながれ、おなかは 下へ
const nutFlow = (x, y) => (x < -14 && y < -22 ? 0.25 + (y + 38) * 0.02 : 0.7 + clamp((x + 12) / 62) * 0.72 + clamp((y - 6) / 40) * 0.25);

// 1本の 足の ゆび: つけねが 太く、先は みじかい つめ
function nutToe(ctx, a, b, w, bend = 0, nail = 1) {
  const m = [mix(a[0], b[0], 0.55) + bend * 0.3, mix(a[1], b[1], 0.55) + bend];
  const t = snake([a, m, b], [w, w * 0.94, w * 0.74], 12);
  shape(ctx, t.outline, lgrad(ctx, a[0], a[1] - w, a[0], a[1] + w, ['#8b7168', '#6b544c', '#4c3a34']), '#33241f', 0.32);
  const l = Math.hypot(b[0] - m[0], b[1] - m[1]) || 1;
  const [dx, dy] = [(b[0] - m[0]) / l, (b[1] - m[1]) / l];
  thread(ctx, [[b[0] - dx * 0.3, b[1] - dy * 0.3], [b[0] + dx * 1.1 * nail, b[1] + dy * 1.1 * nail + 0.2 * nail], [b[0] + dx * 2 * nail, b[1] + dy * 2 * nail + 0.7 * nail]], [w * 0.5, w * 0.4, 0.1], '#2b1f1a', 8);
}
// うしろ足: かかとから 前へ のびる ひらたい 足。ゆびは みじかく、内がわの 4本の あいだを みずかきが ふさぐ（いちばん 外の 1本は はなれる）。
// 長い ゆびを ひろげると とりや カエルの 足に 見えるので、足の こうを 長く、ゆびは 足の 半分より みじかく
function nutFoot(ctx, X, Y, k, far) {
  const at = ([x, y]) => [X + x * k, Y + y * k];
  const tips = [[-14.6, -5.2], [-18.4, -0.8], [-17.4, 4.2], [-11.4, 8]];
  const roots = [[-4, -3.6], [-5.6, -1], [-4.8, 1.8], [-1.6, 3.9]];
  const tone = far ? ['#b89c8e', '#9a7e72', '#5e463c'] : ['#e6cbbd', '#cfb0a2', '#8a6c60'];
  if (!far) nutToe(ctx, at([4, 4]), at([-2.6, 9]), 2.4 * k, 0.3, 0.7);
  const web = [[10, -5]];
  tips.forEach((t, i) => {
    web.push(mixP(roots[i], t, 0.95));
    if (i < 3) web.push(mixP(mixP(roots[i], t, 0.8), mixP(roots[i + 1], tips[i + 1], 0.8), 0.5));
  });
  web.push([4, 6.4], [12, 5]);
  shape(ctx, web.map(at), lgrad(ctx, ...at([-16, -4]), ...at([8, 4]), tone), '#4c3a34', 0.4);
  // 足の こう（ゆびの つけねまで つづく こい ひふ）
  shape(ctx, [[14, -5.4], [2, -5.6], [-4, -4.6], [-7, -1.4], [-6.4, 2.2], [-3, 4.8], [4, 6], [14, 5]].map(at), lgrad(ctx, ...at([0, -5]), ...at([0, 6]), ['#7d655b', '#68524a', '#4c3a34']), null);
  tips.forEach((t, i) => nutToe(ctx, at(roots[i]), at(t), 2.3 * k, (-0.7 + i * 0.4) * k, 0.7));
}
// 前足: 小さな 手。くきの むこうから まわした ゆびを 4本 ならべて にぎる（5本めは とても みじかく、手の ひらに かくれる）。
// c = くきの 上の まんなか、hand = 手くび。ゆびは くきを よこぎって まがり、先は 下がわへ かくれる
function nutPaw(ctx, c, along, hand, w, dark) {
  const [ax, ay] = along; // くきの むき（上へ）
  const n = [ay, -ax]; // くきを よこぎる むき（手くびの はんたいへ）
  const P = (a, b) => [c[0] + ax * a + n[0] * b, c[1] + ay * a + n[1] * b];
  const palm = blob([{ c: [...hand, 2.9, ...P(-0.6, -1.6), 3.1] }, { c: [...P(-2.6, -2.2), 2.2, ...P(2.6, -2), 2.1], k: 3 }], { k: 3 });
  shape(ctx, palm, lgrad(ctx, c[0], c[1] - 5, c[0], c[1] + 5, dark ? ['#6e564c', '#574239', '#3e2d26'] : ['#866c61', '#6a534a', '#4a3730']), '#33241f', 0.35);
  for (let i = 0; i < 4; i++) {
    const a = -3.5 + i * 2.3;
    nutToe(ctx, P(a - 0.1, -2.2), P(a - 0.5 + (i === 3 ? -0.2 : 0), 2 - Math.abs(i - 1.4) * 0.35), w, -0.5, 0.45);
  }
}

const nutria = {
  group: 'freshRodent', level: 2, similar: ['baikalSeal', 'riverDolphin'],
  box: [-84, -62, 122, 54],
  draw(ctx) {
    const edge = '#2c1a0e';
    const hair = ['rgba(236,190,130,0.42)', 'rgba(38,20,8,0.42)', 'rgba(150,96,50,0.5)'];
    shape(ctx, ell(16, 48.4, 42, 3.2, 20), 'rgba(90,72,52,0.09)');
    // むこうの うしろ足（すこし 前・くらい 色）と うで
    nutFoot(ctx, -11.6, 38.6, 0.78, true);
    const far = blob(chain(NUT.farArm, 3));
    shape(ctx, far, lgrad(ctx, -16, -8, -40, -4, ['#54351c', '#6b4626', '#7a5432']), edge, 0.5);
    furFlow(ctx, far, 90, 2.6, 4, hair[1], 1801, 0.32);
    furFlow(ctx, far, 80, 2.6, 4, hair[0], 1802, 0.32);

    // しっぽ: まるくて ほそい。毛は まばらで、こまかい わの うろこ
    const T = snake(NUT.tail, [15, 10, 7.6, 6.2, 5, 3.8, 1.6], 46);
    shape(ctx, T.outline, vgrad(ctx, 26, 50, ['#a89a8e', '#8d7d72', '#6c5d54']), null);
    within(ctx, T.outline, () => {
      const rings = [];
      for (let i = 3; i < 45; i += 1) {
        const [a, b] = [T.up[i], T.down[i]];
        const n = T.c[Math.min(45, i + 1)];
        rings.push([a, mixP(mixP(a, b, 0.5), n, 0.55), b]);
      }
      lines(ctx, rings, 'rgba(48,34,28,0.3)', 0.32);
      for (let i = 1; i <= 8; i++) stroke(ctx, T.down.slice(1), 'rgba(36,24,18,0.07)', i * 0.7);
      lines(ctx, [T.up.slice(6, 42).map((p, i) => mixP(p, T.down[i + 6], 0.26))], 'rgba(255,248,238,0.4)', 0.9);
    });
    shape(ctx, T.outline, null, '#3c2c24', 0.5);
    // しっぽの まばらな 毛
    const r0 = seeded(1803);
    const sparse = [];
    for (let i = 4; i < 45; i++) {
      for (const [side, sg] of [[T.up, -1], [T.down, 1]]) {
        if (r0() < 0.35) continue;
        const p = side[i];
        const n = T.c[Math.min(45, i + 1)];
        const d = [n[0] - T.c[i - 1][0], n[1] - T.c[i - 1][1]];
        const l = Math.hypot(...d) || 1;
        const len = 1.2 + r0() * 1.6;
        sparse.push([p, [p[0] + (d[0] / l) * len + (d[1] / l) * -sg * len * 0.4, p[1] + (d[1] / l) * len + (d[0] / l) * sg * len * 0.4]]);
      }
    }
    lines(ctx, sparse, 'rgba(70,50,38,0.6)', 0.28, false);

    // からだ
    const body = [...NUT.crown, ...blob(NUT.body, { k: 5 }).filter(([x, y]) => y > -44.62 || x < -52.6)];
    shape(ctx, body, rgrad(ctx, 0, -32, 92, ['#a2703c', '#87582c', '#6b431f', '#4c2d14', '#3c2210']), null);
    within(ctx, body, () => {
      // のど・むね・おなかは あかるい ちゃいろ
      haze(ctx, -14, -2, 17, 22, '196,150,98', 0.5);
      haze(ctx, -4, 26, 16, 16, '176,128,80', 0.4);
      haze(ctx, 14, -14, 24, 14, '210,150,86', 0.3); // せなかの 光
      haze(ctx, -22, -45, 14, 6, '206,150,90', 0.3); // ひたいの 光
    });
    furFlow(ctx, body, 400, 5, nutFlow, hair[1], 1805, 0.42, 0.5);
    furFlow(ctx, body, 310, 5.4, nutFlow, hair[0], 1806, 0.36, 0.5);
    furFlow(ctx, body, 220, 6, nutFlow, hair[2], 1807, 0.5, 0.5);
    within(ctx, body, () => rimShade(ctx, body, 9, 0.3, '26,12,4', 12));

    // 白い 口もと: はなの 下から あごまで 1つづき。ふちは みじかい 毛で ちゃいろへ とかす
    const white = [[-60, -40], [-54, -41.6], [-49, -40.6], [-44.6, -37.4], [-41, -32.6], [-37, -28], [-33.6, -22.6], [-33.4, -16], [-38, -11.6], [-48, -12], [-60, -20]];
    const big = (q) => white.map(([x, y]) => [mix(-47, x, q), mix(-27, y, q)]);
    within(ctx, body, () => {
      for (let i = 0; i < 11; i++) shape(ctx, big(1.16 - i * 0.028), 'rgba(244,237,224,0.28)', null);
      haze(ctx, -40, -16, 9, 5, '150,122,94', 0.34); // 下あごの うらの かげ（あごの まるみ）
      furFlow(ctx, big(1.14), 120, 2.6, 0.6, 'rgba(255,253,246,0.8)', 1811, 0.36, 0.9);
      furFlow(ctx, white, 90, 2, 0.6, 'rgba(150,128,104,0.42)', 1812, 0.28, 0.8);
      haze(ctx, -47, -29, 8, 2.8, '132,106,84', 0.26); // ひげの つけねの ふくらみ: 下の かげと 上の 光
      haze(ctx, -49, -35, 6.4, 4.4, '255,255,252', 0.7);
    });
    // りんかく: ちゃいろの 所は こく、白い 所は うすい はいちゃいろで ほそく（どこも とぎれさせない）
    const pale = ([x, y]) => x < -34 && y > -40 && y < -10;
    const runs = [[], []];
    const loop = [...body, body[0]];
    for (let i = 1; i < loop.length; i++) runs[pale(mixP(loop[i - 1], loop[i], 0.5)) ? 1 : 0].push([loop[i - 1], loop[i]]);
    lines(ctx, runs[0], edge, 0.5, false);
    lines(ctx, runs[1], '#7d6654', 0.45, false);

    // もも: 手前の ふとももの まるみ。前の ふち（わき腹 → ひざ → すね）だけ 線と かげを つけ、うしろは からだに とかす
    const thigh = blob(NUT.thigh, { k: 5 });
    const front = [[23, 1], [14, 2.4], [6, 7.6], [0.4, 15.4], [-2.8, 24], [-2.2, 31], [-0.8, 38], [0.6, 42]];
    within(ctx, body, () => front.forEach(([x, y], i) => haze(ctx, x - 2.4, y - 0.4, 6, 6, '24,11,4', 0.28 * Math.sin(((i + 0.5) / front.length) * PI))));
    shape(ctx, thigh, rgrad(ctx, 12, 14, 27, ['rgba(172,118,64,0.95)', 'rgba(150,98,50,0.85)', 'rgba(118,74,36,0.5)', 'rgba(90,54,26,0)']), null);
    furFlow(ctx, thigh, 150, 4.6, (x, y) => 1.05 + clamp((y - 6) / 34) * 0.7, hair[1], 1819, 0.42, 0.5);
    furFlow(ctx, thigh, 120, 4.8, (x, y) => 1.05 + clamp((y - 6) / 34) * 0.7, hair[0], 1820, 0.38, 0.5);
    thread(ctx, front, [0.05, 0.1, 0.5, 0.8, 0.8, 0.4], 'rgba(36,20,9,0.7)', 30);

    // りんかくから はみだす 毛: からだの 内がわから 生え、毛の むきへ ねかせて ふちを 15〜30度で こえる。3〜5本の たばで、長さは ふぞろい
    // （1本ずつ よこへ 出すと はりが ささった ように 見える）
    const r = seeded(1809);
    const ringB = resample([...body, body[0]], 200);
    const coat = [];
    const area = ringB.reduce((q, [x, y], i) => { const [u, v] = ringB[(i + 1) % 200]; return q + x * v - u * y; }, 0);
    for (let i = 0; i < 199; i += 2 + Math.floor(r() * 2)) {
      const [x, y] = ringB[i];
      const chest = x < -8 && x > -31 && y > -12 && y < 16; // のどと むねは みじかい 毛が 下へ ねる
      if ((x < -14 && !chest) || (y > 36 && x < 30)) continue; // あたまと、じめんに ついた 下がわには 出さない
      const [a, b] = [ringB[(i + 197) % 199], ringB[(i + 3) % 199]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let [tx, ty] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const [nx, ny] = area > 0 ? [ty, -tx] : [-ty, tx]; // そとむき
      const f = chest ? 1.5 : nutFlow(x, y);
      if (tx * Math.cos(f) + ty * Math.sin(f) < 0) [tx, ty] = [-tx, -ty];
      const n = 3 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const go = ((15 + r() * 15) * PI) / 180;
        const len = (3 + r() * 3.4) * (chest ? 0.7 : 1);
        const d = [tx * Math.cos(go) + nx * Math.sin(go), ty * Math.cos(go) + ny * Math.sin(go)];
        const p = [x + tx * (k - n / 2) * 0.9 - nx * (0.7 + r() * 0.5), y + ty * (k - n / 2) * 0.9 - ny * (0.7 + r() * 0.5)];
        coat.push([p, [p[0] + d[0] * len * 0.5 + nx * 0.12, p[1] + d[1] * len * 0.5 + ny * 0.12], [p[0] + d[0] * len, p[1] + d[1] * len]]);
      }
    }
    tufts(ctx, coat, [0.5, 0.4, 0.06], 'rgba(70,42,20,0.85)');
    // ひたいの みじかい 毛: うしろへ ねて、りんかくを すこしだけ こえる（ここだけ つるつるだと 毛皮に 見えない）
    const brow = resample(NUT.crown, 44);
    const short = [];
    for (let i = 1; i < 42; i++) {
      const [x, y] = brow[i];
      if ((x > -20 && x < -11) || x < -47 || r() < 0.25) continue;
      const [b, len] = [brow[i - 1], 1.7 + r() * 1.5];
      const l = Math.hypot(b[0] - x, b[1] - y);
      const [tx, ty] = [(b[0] - x) / l, (b[1] - y) / l];
      const up = 0.16 + r() * 0.24;
      short.push([[x, y + 0.6], [x + tx * len * 0.5, y + ty * len * 0.5 - up * len * 0.3], [x + tx * len, y + ty * len - up * len * 0.7]]);
    }
    tufts(ctx, short, [0.4, 0.32, 0.05], 'rgba(62,37,18,0.85)');
    // みみ（小さく まるい。あたまの うしろの 高い 所）
    const ear = [[-18.6, -46.6], [-19, -51.2], [-16, -54.2], [-12.4, -52.8], [-11.4, -48.6], [-13.6, -45.2]];
    shape(ctx, ear, lgrad(ctx, -19, -53, -12, -46, ['#7c5230', '#553418', '#3c2210']), edge, 0.45);
    shape(ctx, [[-17.4, -47.6], [-17.6, -50.8], [-15.6, -52.4], [-13.8, -50.8], [-14.4, -47.8]], 'rgba(40,22,12,0.75)', null);
    // はなは 小さく よこに ひろい こげちゃ（まっくろの まるい 玉だと クマの 子に 見える）。下へ たての 線は 引かない
    shape(ctx, [[-56.2, -41.4], [-55, -44], [-52, -44.6], [-49.8, -43], [-51, -41], [-54, -40]], rgrad(ctx, -53.4, -43.2, 4.4, ['#7c6256', '#553e34', '#3c2a22']), 'rgba(40,24,16,0.8)', 0.3);
    thread(ctx, [[-54, -41.6], [-52.9, -41.2], [-51.6, -42]], [0.2, 0.7, 0.2], '#1a0f0a');
    // 目: 小さく くろく、あたまの 高い 所
    haze(ctx, -33.6, -42.4, 4.6, 3.6, '40,20,8', 0.4);
    mEye(ctx, -33.6, -42.4, 2, { iris: '#22140c', pr: 0.7, ring: 'rgba(14,8,4,0.95)' });
    stroke(ctx, [[-36.2, -42.6], [-34.2, -44.9], [-31.4, -44]], 'rgba(214,168,116,0.5)', 0.5);

    // アシの くき: 両手で もち、まえばが かじって いる。はっぱは 上で わかれる
    const stem = snake(NUT.stem, [3.4, 3.4, 3.3, 3, 2.6, 1.6], 34);
    const leaf = (pts, w) => {
      const L = snake(pts, [w * 0.5, w, w * 0.8, w * 0.4, 0.1], 24);
      shape(ctx, L.outline, lgrad(ctx, pts[0][0], pts[0][1], pts[4][0], pts[4][1], ['#4f8a34', '#6fae48', '#8cc060']), '#2f5a20', 0.4);
      lines(ctx, [L.c.slice(1, 22)], 'rgba(222,240,170,0.55)', 0.4);
    };
    leaf([[-61.6, -31], [-69, -31.4], [-75.6, -27.4], [-79.6, -20], [-80.6, -11]], 4);
    leaf([[-70.4, -43.6], [-67.4, -51.4], [-62, -56.6], [-55, -58.6], [-48, -57]], 3.6);
    shape(ctx, stem.outline, hgrad(ctx, -74, -28, ['#8cc060', '#6ca646', '#4e8632']), '#2f5a20', 0.45);
    lines(ctx, [stem.c.map(([x, y]) => [x - 0.5, y - 0.4])], 'rgba(228,244,180,0.6)', 0.6);
    for (const i of [4, 20, 26]) lines(ctx, [[stem.up[i], stem.down[i]]], 'rgba(40,80,24,0.7)', 0.6);

    // 口: 上くちびるの ふちから 口の はしまで。はの うしろだけ すこし くらい（大きく ぬると 口を あけて わらった ように 見える）
    shape(ctx, [[-54.4, -28.6], [-49, -27.4], [-44, -26], [-41, -24.6], [-44, -23.8], [-48, -23.4], [-52, -23]], hgrad(ctx, -52, -41, ['#5a4034', '#7c5e4e', '#a48c7a']), null);
    // まえば: 上の 2本は くっついて ならび、すこし うしろへ そって、先は のみの ように まっすぐ（はなすと くいに 見える）
    const tone = lgrad(ctx, -54, -28, -50, -18, ['#d9761e', '#ee9434', '#d9761e']);
    shape(ctx, [[-54.6, -29.6, 1], [-54.8, -25], [-53.8, -19, 1], [-51.7, -18.5, 1], [-51.4, -18.9, 1], [-49.2, -18.9, 1], [-48.4, -24], [-48.6, -29, 1]], tone, '#8a3f08', 0.4);
    thread(ctx, [[-51.7, -28.6], [-51.8, -24], [-51.5, -18.6]], [0.35, 0.45, 0.5], 'rgba(124,54,6,0.85)', 8);
    for (const x of [-53.4, -50.2]) thread(ctx, [[x, -26.8], [x, -24.4], [x + 0.4, -21.6]], [0.2, 0.9, 0.2], 'rgba(255,224,164,0.75)', 6);
    // 上くちびる: 白い 毛が はの つけねに かぶさる。ふちに そって みじかい 毛と ほそい 線、はの 上に みじかい 切れこみ
    const lip = [[-55.6, -33], [-50, -34.6], [-43, -31], [-40.6, -26], [-44, -26.4], [-48.4, -27.4], [-51.8, -28.4], [-54.8, -28.8]];
    shape(ctx, lip, vgrad(ctx, -35, -26, ['rgba(247,241,230,0)', 'rgba(247,241,230,0.95)', '#ece2d2']), null);
    furFlow(ctx, lip, 34, 2, 1.1, 'rgba(140,116,92,0.45)', 1813, 0.28, 0.7);
    thread(ctx, [[-55.2, -29.6], [-54, -28.4], [-51.8, -28.3], [-48.4, -27.3], [-44, -26.2], [-40.4, -24.2]], [0.4, 0.6, 0.6, 0.7, 0.6, 0.1], 'rgba(88,62,46,0.85)', 20);
    thread(ctx, [[-52.4, -30.6], [-52, -28.4]], [0.1, 0.5], 'rgba(88,62,46,0.6)', 6);
    // 手前の うで（こい 毛）。かたは からだに とけこませる（まるい はしの 線を 引くと ソーセージを はりつけた ように 見える）
    const along = (i) => { const [a, b] = [stem.c[i - 1], stem.c[i + 1]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    nutPaw(ctx, stem.c[13], along(13), [-37.6, -6], 1.9, true);
    // むこうの うでの 毛が 手くびに かかる（手だけが あごの 下に はりついて 見えない ように）
    for (let i = 0; i < 17; i++) {
      const t = i / 16;
      const [x, y] = [mix(-38.4, -34.4, t), mix(-2.8, -5.8, t) + (i % 3) * 0.5];
      const len = 2.2 + ((i * 7) % 5) * 0.32;
      thread(ctx, [[x + 1, y + 1.2], [x - len * 0.2, y - len * 0.36], [x - len * 0.5, y - len * 0.74]], [0.08, 0.5, 0.06], ['#5a3a20', '#6e4a2a', '#4c301a', '#86603a'][(i * 3) % 4], 7);
    }
    const A = snake(NUT.arm, [15, 12, 8, 6], 40);
    const arm = [...A.up, ...A.down.slice().reverse()];
    shape(ctx, arm, lgrad(ctx, -8, 0, -14.4, 11.4, ['rgba(110,70,36,0)', 'rgba(110,70,36,0.12)', 'rgba(108,69,38,0.5)', '#68442a']), null);
    const furry = [...A.up.slice(9), ...A.down.slice(9).reverse()]; // 毛は ひじから 先だけ（かたまで かさねると 四角い つぎはぎに 見える）
    const armFlow = (x) => (x > -14 ? 2.1 : 3.5);
    furFlow(ctx, furry, 84, 3.4, armFlow, hair[1], 1815, 0.36);
    furFlow(ctx, furry, 60, 3.4, armFlow, hair[0], 1816, 0.32);
    // うでの 下がわの かげと、上がわの ひじの おりめ
    const [lo, hi] = [A.up, A.down].map((l) => l.slice(6)).sort((a, b) => b[10][1] - a[10][1]);
    within(ctx, arm, () => lo.filter((_, i) => i % 2 === 0).forEach(([x, y], i, l) => haze(ctx, x, y, 4.4, 4.4, '26,12,4', 0.3 * clamp(i / 5) * clamp((l.length - i) / 3)))); // かたの がわは すっと きえる
    thread(ctx, lo.filter((_, i) => i % 3 === 0), [0.1, 0.6, 0.6, 0.6], edge, 24);
    thread(ctx, hi.slice(15).filter((_, i) => i % 3 === 0), [0.1, 0.6, 0.6], edge, 20);
    nutPaw(ctx, stem.c[8], along(8), [-31.4, 5], 2, false);
    // 手前の うしろ足: すねの 毛の 下から 前へ のびる
    nutFoot(ctx, 3, 43, 1, false);
    const cuff = [[24, 28], [12, 30], [2.4, 33], [-1.4, 37], [-0.6, 40], [2.4, 43.6], [6.6, 46.8], [13, 48.6], [22, 48], [30, 44]];
    shape(ctx, cuff, lgrad(ctx, 2, 40, 29, 37, ['#6a4526', '#744b28', '#6a4424', 'rgba(94,58,28,0.7)', 'rgba(90,54,26,0)']), null);
    furFlow(ctx, cuff, 70, 4, 2.3, hair[1], 1821, 0.4);
    furFlow(ctx, cuff, 40, 4, 2.3, hair[0], 1822, 0.36);
    lines(ctx, Array.from({ length: 13 }, (_, i) => { const t = i / 12; const [x, y] = [mix(-1.6, 9, t), mix(37.6, 47.6, t ** 0.7)]; return [[x + 2.4, y - 2.4], [x - 0.8 - (i % 3) * 0.5, y + 1 + (i % 2) * 0.6]]; }), 'rgba(62,38,20,0.85)', 0.5, false); // 毛が 足の こうに かかる
    // 白くて 長い ひげ（こい 毛の ほおと くびの 上へ 流す。前の 数本は 白い 地に 出るので うすい はい色）
    const root = (i) => [-48 + i * 1.1, -34 + (i % 3) * 1.5];
    for (const [i, x, y, c] of [[0, -25, -36, 6], [1, -20, -29, 6], [2, -15, -21, 5], [3, -16, -13, 4], [4, -21, -8, 3], [5, -12, -25, 5], [6, -26, -15, 3]]) {
      const a = root(i);
      thread(ctx, [a, [mix(a[0], x, 0.5), mix(a[1], y, 0.5) - c * 0.45], [x, y]], [0.62, 0.5, 0.12], 'rgba(255,255,250,0.96)', 14);
    }
    for (const [x, y] of [[-65, -35], [-63.6, -28.6], [-62.6, -43]]) thread(ctx, [[-53, -35], [mix(-53, x, 0.55), mix(-35, y, 0.5) - 1], [x, y]], [0.45, 0.36, 0.1], 'rgba(150,142,134,0.8)', 12);
  },
};

// ---------- アカテガニ ----------
// こうらの はば 3cm ほど。県の しらべ・大学の 標本の 文から: こうらは あつみの ある 四角（はばは 長さの 1.1〜1.15ばい）で、わきは ほぼ まっすぐ・ぎざぎざが ない。
// 色は くらい はいちゃいろで 前の ふちが きいろ〜オレンジ。はさみは 左右 同じ 大きさで まっか、ゆびさきは 白っぽい。あるく あしは くらい ちゃいろで かたい 毛が まばら。
// せなかの みぞは まんなかの うしろで 上へ そり、わらった 口に 見える（かおの 絵には せず、あさい みぞと かげで 描く）。
// すがた: 石がきを ななめに のぼる ところ。からだを 35度 かたむけ、かたほうの はさみを もちあげて、まっすぐ 上から 見た サワガニ・モクズガニと かげを 分ける。
// こうらの まんなかを 原点に した 座標（上が 前）を AKA で かたむけて うつす。うしろから 見おろす ので たては すこし つまる
const AKA = (() => {
  const [c, s, flat] = [Math.cos((-35 * PI) / 180), Math.sin((-35 * PI) / 180), 0.9];
  return (p) => {
    const y = p[1] * flat;
    const q = [p[0] * c - y * s, p[0] * s + y * c];
    return p.length > 2 ? [...q, p[2]] : q;
  };
})();

// あしの ふし 1つ。まんなかが すこし ひろい いた。光は 左上から（いたの よこの むきで、あかるい ふちを えらぶ）
function crabPart(ctx, a, b, wa, wm, wb, tone, edge) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy) || 1;
  let [nx, ny] = [-dy / l, dx / l];
  if (nx * 0.5 + ny * 0.86 > 0) [nx, ny] = [-nx, -ny];
  const at = (t, k) => [a[0] + dx * t + nx * k, a[1] + dy * t + ny * k];
  const side = (k) => [at(0, (k * wa) / 2), at(0.2, k * wm * 0.46), at(0.46, k * wm * 0.5), at(0.74, k * mix(wm, wb, 0.5) * 0.52), at(0.94, k * wb * 0.5)];
  const pts = [...side(1), at(1.03, wb * 0.28), at(1.03, -wb * 0.28), ...side(-1).reverse()];
  const [g0, g1] = [at(0.5, wm / 2), at(0.5, -wm / 2)];
  shape(ctx, pts, lgrad(ctx, ...g0, ...g1, tone), null);
  // ふちは 外がわの 2本だけ。ふしの さかいは ほそい かげで（ぐるりと 線で かこむと 竹の ふしや 玉に 見える）
  lines(ctx, [side(1), side(-1)], edge, 0.5);
  thread(ctx, [at(0.95, wb * 0.46), at(1.03, 0), at(0.95, -wb * 0.46)], [0.15, 0.6, 0.15], 'rgba(14,7,3,0.55)', 8);
  thread(ctx, [at(0.12, wm * 0.16), at(0.5, wm * 0.24), at(0.88, wb * 0.2)], [0.2, wm * 0.13, 0.2], 'rgba(255,226,190,0.3)', 8);
  return { at, l, pts };
}
// はさみの 手くび。ふとい うでと 手のひらの 両方へ かぶさる まるい ふし（まっすぐ 切った 2まいの いたを つなぐと、つぎ目に 白い すきまや はみだした 角が 出る）
function crabWrist(ctx, a, b, w, tone, edge) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy) || 1;
  let [nx, ny] = [-dy / l, dx / l];
  if (nx * 0.5 + ny * 0.86 > 0) [nx, ny] = [-nx, -ny];
  const at = (t, k) => [a[0] + dx * t + nx * k * w, a[1] + dy * t + ny * k * w];
  const pts = [at(-0.34, 0.02), at(-0.24, 0.32), at(0.1, 0.5), at(0.55, 0.52), at(0.98, 0.4), at(1.16, 0.1), at(1.14, -0.2), at(0.9, -0.42), at(0.45, -0.5), at(0, -0.44), at(-0.26, -0.26)];
  shape(ctx, pts, lgrad(ctx, ...at(0.5, 0.5), ...at(0.5, -0.5), tone), edge, 0.5);
  within(ctx, pts, () => {
    rimShade(ctx, pts, w * 0.2, 0.22, '90,6,8', 10);
    haze(ctx, ...at(0.4, 0.22), w * 0.36, w * 0.2, '255,190,170', 0.5);
  });
}
// あるく あし（J = つけね・ひざ・手くび・つめの つけね・つめの 先。W = 4つの ふしの 太さ）。先の ふしから 描いて、つけねがわを かぶせる
function akaLeg(ctx, J, W, tone, edge, rnd) {
  const nail = snake([J[3], [mix(J[3][0], J[4][0], 0.5) + (J[4][1] - J[3][1]) * 0.05, mix(J[3][1], J[4][1], 0.5) - (J[4][0] - J[3][0]) * 0.05], J[4]], [W[3], W[3] * 0.72, 0.4], 14);
  shape(ctx, nail.outline, lgrad(ctx, ...J[3], ...J[4], [tone[1], tone[2], '#caa06a']), edge, 0.45);
  // ももは ひろく ひらたく、そこから 先は なめらかに ほそる（どの ふしも 同じ 太さだと 竹ざおや むしの あしに 見える）
  const segs = [crabPart(ctx, J[2], J[3], W[1] * 0.8, W[2], W[3] * 1.05, tone, edge), crabPart(ctx, J[1], J[2], W[1] * 0.84, W[1], W[1] * 0.86, tone, edge), crabPart(ctx, J[0], J[1], W[0] * 0.8, W[0], W[1] * 0.96, tone, edge)];
  // こうらの 下へ 入る つけねは くらい
  shape(ctx, segs[2].pts, lgrad(ctx, ...J[0], ...mixP(J[0], J[1], 0.5), ['rgba(12,6,2,0.75)', 'rgba(12,6,2,0.3)', 'rgba(12,6,2,0)']), null);
  // かたい 毛: 先の 2つの ふし（すねと つめ）だけに みじかく、先へ ねかせて 生やす（まっすぐ 長く 出すと はりに 見える）
  const hair = [];
  const [nx, ny] = [J[4][0] - J[3][0], J[4][1] - J[3][1]].map((v) => v / (Math.hypot(J[4][0] - J[3][0], J[4][1] - J[3][1]) || 1));
  for (const sg of [-1, 1]) {
    for (let t = 0.1 + rnd() * 0.05; t < 1; t += 0.07 + rnd() * 0.07) {
      const w = mix(W[2], W[3], t) * 0.47;
      hair.push([segs[0].at(t, sg * w), segs[0].at(t + 0.07 + rnd() * 0.04, sg * (w + 0.7 + rnd() * 0.7))]);
    }
    const row = sg > 0 ? nail.up : nail.down;
    for (let i = 2; i < 11; i++) { const l = 1 + rnd() * 0.5; const [x, y] = row[i]; const k = sg > 0 ? 1 : -1; hair.push([[x, y], [x + nx * l + ny * k * l * 0.4, y + ny * l - nx * k * l * 0.4]]); }
  }
  lines(ctx, hair, 'rgba(40,22,12,0.75)', 0.35, false);
  return segs;
}
// はさみ 1つ。F([u, v]) = 手くびから 先への きょり u と よこ v を 絵の 場所へ。まっかで つるつる、ゆびさきは クリームいろ
const CLAW_RED = ['#dc2420', '#d8221e', '#d63a2c', '#e88a64', '#f6dcb8', '#fbefd8'];
function redClaw(ctx, F, k, edge, open = 0, tone = CLAW_RED) {
  const P = (l) => l.map((p) => { const q = F([p[0] * k, p[1] * k]); return p.length > 2 ? [...q, 1] : q; });
  const turn = (l) => l.map((p) => { // うごく ゆびを ちょうつがいで ひらく
    const [x, y] = [p[0] - 27, p[1] + 9];
    const [c, s] = [Math.cos(-open), Math.sin(-open)];
    const q = [27 + x * c - y * s, -9 + x * s + y * c];
    return p.length > 2 ? [...q, 1] : q;
  });
  const [t0, t1] = [F([24 * k, 0]), F([59 * k, 0])];
  const red = lgrad(ctx, ...t0, ...t1, tone); // ゆびは 手のひらと 同じ くらい 長く、先へ ほそく（みじかくて まるいと ボクシングの グローブに 見える）
  const mov = P(turn([[22, -8], [25.6, -13], [34, -15.8], [45, -14.6], [55, -9], [59.6, -2, 1], [52, -6], [44, -7.8], [36, -7], [30, -3.4]]));
  shape(ctx, mov, red, edge, 0.55);
  within(ctx, mov, () => rimShade(ctx, mov, 3.4 * k, 0.2, '110,6,10', 10));
  const palm = P([[-2, -3], [2.6, -8], [11, -12], [21, -12.4], [28.4, -9], [31.4, -3.4], [37, -0.2], [46, 1.2], [54, 0], [59, -2.4, 1], [56.4, 3.4], [48, 8], [37, 10.6], [25, 12], [12, 11.4], [3, 7.8], [-2, 3]]);
  shape(ctx, palm, red, edge, 0.55);
  within(ctx, palm, () => {
    const [hx, hy] = F([14 * k, 0]);
    haze(ctx, hx - 4 * k, hy - 5 * k, 15 * k, 10 * k, '255,122,92', 0.7);
    rimShade(ctx, palm, 6 * k, 0.3, '110,6,10', 14);
    haze(ctx, hx - 4 * k, hy - 5.4 * k, 6 * k, 3 * k, '255,206,190', 0.5); // つるつるの 光
  });
  // かみあわせの 小さな でこぼこ
  for (const [u, v, r] of [[36, -0.8, 1], [39.4, 0.2, 1.2], [43.4, 0.8, 1], [47, 0.8, 0.8], [50.4, 0.4, 0.6]]) { const [x, y] = F([u * k, v * k]); disc(ctx, x, y, r * k, '#f3d3b0', 'rgba(120,40,20,0.6)', 0.3); }
}

// こうらの 右はんぶんの ふち（前の まんなか → うしろの まんなか）。目の くぼみ・まるみの ある 前の かど（とがらせると つのに 見える）・まっすぐな わき・まるい うしろの かど
const AKA_HALF = [[0, -27], [8, -27.4], [15, -27.4], [18.4, -25.6], [22, -24.8], [26, -25], [29, -25.6], [31.4, -25.4], [32.8, -23.6], [33.8, -19], [35.2, -9], [35.4, 4], [33.6, 16], [29.4, 25], [21, 30.4], [10, 32], [0, 32.2]];

const redClawCrab = {
  group: 'crab', level: 2, similar: ['riverCrab', 'mittenCrab'],
  box: [-101, -107, 114, 90],
  draw(ctx) {
    const edge = '#1c120c';
    const leg = ['#8a6a50', '#5e432f', '#35241a'];
    const M = AKA;
    // あるく あし 4つい。もも（いちばん 長く ひろい）＞ すね ＞ つめ ＞ ひざ。左右は 角度を すこしずつ 変える（鏡の ように そろえない）。
    // つめは すねから ゆるく まがって 外へ のびる（内がわへ 強く まげると、つかむ 虫の あしに 見える）
    const rnd = seeded(1851);
    const legs = [
      [[[24, 20], [50, 38], [59, 44], [74, 57], [83, 71]], [11.8, 8, 6.8, 4.2]],
      [[[30, 9], [70, 18], [81, 23], [99, 38], [106, 54]], [13.6, 8.8, 7.4, 4.4]],
      [[[31, -3], [73, -12], [85, -12], [104, 0], [113, 16]], [13.6, 8.8, 7.4, 4.4]],
      [[[28, -14], [58, -36], [69, -41], [89, -41], [103, -31]], [11.8, 8, 6.8, 4.2]],
      [[[-24, 20], [-41, 40], [-47, 47], [-58, 60], [-63, 73]], [11.8, 8, 6.8, 4.2]],
      [[[-30, 9], [-62, 23], [-71.6, 29], [-84, 43], [-89, 57]], [13.6, 8.8, 7.4, 4.4]],
      [[[-31, -3], [-69, -5], [-80, -3], [-95, 9], [-101, 23]], [13.6, 8.8, 7.4, 4.4]],
      [[[-28, -14], [-60, -30], [-71, -32], [-89, -26], [-99, -14]], [11.8, 8, 6.8, 4.2]],
    ];
    crabShade(ctx, M, legs.map(([J]) => [J[3], J[4]]));
    for (const [J, W] of legs) akaLeg(ctx, J.map(M), W, leg, edge, rnd);

    // うでと はさみ。左は 前へ たたみ、右は 高く もちあげて ひらく
    const arms = [
      { J: [[-22, -20], [-41, -33], [-49, -42]], w: [-51, -44], dir: -78, s: 1, open: 0.12 },
      { J: [[23, -20], [41, -34], [47, -43]], w: [48, -44], dir: -108, s: -1, open: 0.34 },
    ];
    const armTone = ['#ee5a40', '#cc241e', '#8a1214'];
    for (const { J, w, dir, s, open } of arms) {
      const [c, n] = [Math.cos((dir * PI) / 180), Math.sin((dir * PI) / 180)];
      const F = ([u, v]) => M([w[0] + u * c - v * s * n, w[1] + (u * n + v * s * c) / 0.9]);
      const [a, b, e] = [M(J[0]), M(J[1]), mixP(M(J[2]), F([3, 0]), 0.72)];
      const upper = crabPart(ctx, a, b, 12, 13.4, 13, ['#c4543a', '#9c2c20', '#561814'], edge);
      shape(ctx, upper.pts, lgrad(ctx, ...a, ...b, ['rgba(70,40,24,0.55)', 'rgba(110,40,26,0.3)', 'rgba(204,36,30,0.35)', 'rgba(214,38,32,0.8)']), null); // からだの ちゃいろから はさみの 赤へ だんだん
      redClaw(ctx, F, 1, edge, open);
      crabWrist(ctx, b, e, 14.4, armTone, edge);
    }

    // 目（みじかい えの 先。前の かどの くぼみに はなれて つく）
    for (const s of [-1, 1]) {
      const [a, b] = [M([24 * s, -23]), M([25.6 * s, -32.4])];
      shape(ctx, snake([a, mixP(a, b, 0.5), b], [4.4, 3.8, 4.4], 10).outline, lgrad(ctx, a[0] - 2, a[1], a[0] + 3, a[1], ['#a97e58', '#5e4230']), edge, 0.45);
      disc(ctx, b[0], b[1], 2.8, '#120c0a', 'rgba(0,0,0,0.8)', 0.3);
      disc(ctx, b[0] - 0.9, b[1] - 1, 0.7, 'rgba(255,255,255,0.8)');
    }

    const S = (p) => M(p.length > 2 ? [p[0] * 1.09, p[1] * 1.09, 1] : [p[0] * 1.09, p[1] * 1.09]); // こうら（あしを ひろげた はばは こうらの 2.8ばい）
    const shell = sym2(AKA_HALF).map(S);
    akaShell(ctx, shell, S, edge);
  },
};

// こうら。M = こうらの 座標を 絵の 場所へ
function akaShell(ctx, shell, M, edge) {
  const [lx, ly] = [-12, -14];
  shape(ctx, shell, rgrad(ctx, lx, ly, 62, ['#927a64', '#725d4a', '#574537', '#3a2d24', '#291e18']), null);
  within(ctx, shell, () => {
    // 前の ふちと 前の わき: きいろ〜オレンジが うしろへ むかって きえる
    const front = [[-36, -6], [-35, -18], [-33, -28], [-22, -24], [-10, -27], [0, -26.6], [10, -27], [22, -24], [33, -28], [35, -18], [36, -6]].map(M);
    for (let i = 1; i <= 28; i++) stroke(ctx, front, `rgba(${244 - (i >> 1)},${118 + i},${20 + (i >> 1)},0.078)`, i * 1.05);
    for (let i = 1; i <= 8; i++) stroke(ctx, front.slice(2, 9), 'rgba(255,190,70,0.12)', i * 1.1);
    // ふぞろいな くらい まだら（はだの ざらつき）
    const r = seeded(1861);
    for (let i = 0; i < 26; i++) {
      const [x, y] = M([(r() - 0.5) * 62, -16 + r() * 46]);
      haze(ctx, x, y, 3 + r() * 5, 2 + r() * 3, r() < 0.6 ? '20,12,8' : '178,146,112', 0.16);
    }
    sprinkle(ctx, shell, 130, 0.4, 'rgba(16,8,4,0.35)', 1862);
    // みぞ: 1本ずつ くらい みぞ ＋ 下がわの 光（あさい くぼみ）
    const groove = (pts, w, a = 0.6) => {
      const P = pts.map(M);
      thread(ctx, P.map(([x, y]) => [x + 0.5, y + 1.1]), w.map((v) => v * 0.7), `rgba(226,190,150,${a * 0.55})`, 24);
      for (let i = 1; i <= 7; i++) thread(ctx, P, w.map((v) => v * (0.3 + i * 0.3)), `rgba(20,8,4,${a * 0.17})`, 24);
    };
    // ひくい もりあがり: みぞの 上の まんなか・みぞの 下・左右の えらの 上（光が 左上から あたる がわを あかるく）
    for (const [x, y, rx, ry, a] of [[-6, -9, 13, 7, 0.2], [0, 22, 15, 5, 0.22], [-25, 8, 7, 9, 0.24], [24, 12, 7, 9, 0.2]]) haze(ctx, ...M([x, y]), rx, ry, '226,196,160', a);
    // わらった 口の ような みぞ: 上の かべが かげに、下の ふちが 光に なる ほんものの くぼみ（まっくろな 1本の 弧だと 印刷した にこにこマークに、あかるい 赤だと きりきずに 見える）。
    // 右と 左で ふかさと まがりを すこし 変え、まんなかは 太く、はしは こうらの はだへ きえる
    const smile = [[-21.6, 2.4], [-18.4, 6], [-12.6, 9.2], [-7, 10.4], [-1, 11.9], [5, 11.4], [10.4, 10.6], [16.4, 7.4], [21, 3]].map(M);
    const [gx, gy] = [0.35, 1]; // かげから 光への むき
    for (let i = 1; i <= 8; i++) thread(ctx, smile.map(([x, y]) => [x + gx * 2.2, y + gy * 2.2]), [0.1, 0.7, 1, 0.8, 0.9, 1, 0.6, 0.1].map((v) => v * i * 0.32), 'rgba(222,186,148,0.085)', 34); // 光る 下の ふち
    for (let i = 1; i <= 10; i++) thread(ctx, smile.map(([x, y]) => [x - gx * 0.5, y - gy * 0.5]), [0.1, 0.9, 1.2, 0.9, 1, 1.2, 0.8, 0.1].map((v) => v * i * 0.4), 'rgba(36,14,8,0.105)', 34); // かげ
    thread(ctx, smile, [0.1, 0.8, 1.1, 0.7, 0.8, 1.1, 0.7, 0.1], 'rgba(30,11,7,0.6)', 34); // みぞの そこ
    // みぞの 上の 2つの みじかい くぼみ（ぼけた かげと 下の 光だけ。線や まるい 点に すると 目の 絵に 見える）
    for (const s of [-1, 1]) {
      for (const [u, v, rx, ry, a] of [[8.4, -3.6, 4.2, 2.4, 0.5], [11.4, -4.4, 3.4, 2.2, 0.42]]) haze(ctx, ...M([s * u, v + s * 0.5]), rx, ry, '32,12,8', a);
      haze(ctx, ...M([s * 9.6 + 1.6, -1.2 + s * 0.5]), 5, 1.7, '232,198,160', 0.34);
      // えらの 上の あさい みぞ: わらった 口の みぞの はしから わきへ つづく（口だけ ぽつんと あると 描きたした 線に 見える）
      groove([[s * 21.4, 2.6 - s * 0.2], [s * 25, -1.6], [s * 26.4, -6.6 + s]], [1.1, 0.8, 0.1], 0.36);
      groove([[s * 34, 6], [s * 27, 7.4], [s * 20.6, 5.6]], [1, 1, 0.2], 0.4);
      groove([[s * 34, 14], [s * 28.4, 15.4], [s * 23.4, 14.4]], [0.9, 0.9, 0.2], 0.34);
      const [bx, by] = M([s * 9, -20]);
      haze(ctx, bx, by, 7, 3.4, '255,226,150', 0.3); // 前の ふちの うしろの ひくい もりあがり
    }
    groove([[0, -24], [0, -13]], [1.2, 0.2], 0.4);
    rimShade(ctx, shell, 7, 0.34, '10,4,2', 16);
    const [hx, hy] = M([-14, -8]);
    haze(ctx, hx, hy, 13, 7, '255,240,220', 0.24);
  });
  shape(ctx, shell, null, edge, 0.7);
  // 前の ふちの あつみ（あかるい オレンジの へり）
  stroke(ctx, [[-14, -26.4], [-7, -26], [0, -25.4], [7, -26], [14, -26.4]].map(M), 'rgba(255,206,110,0.75)', 1);
}

// じめん: 石がきの 面に はりついて のぼる ところを 上から 見て いるので、からだと あしの すぐ 下の うすい かげだけを 描く。
// （ななめの 帯で 石がきを 描くと、枝や 道に 見え、右上の あしが 空中に うく。かげなら どの あしも 同じ 面に ついて 見える）
function crabShade(ctx, M, tips) {
  const [x, y] = M([0, 4]);
  haze(ctx, x + 5, y + 7, 50, 42, '70,58,44', 0.12);
  // 足もとの かげは あしの 先へ つなげる（はなれた 小さな かげだけだと、ちゅうに ういて 見える）
  for (const [p, q] of tips) for (const t of [0, 0.3, 0.6, 0.9]) { const [a, b] = M(mixP(q, p, t)); haze(ctx, a + 1.6, b + 2.6, 6.4, 4, '70,58,44', 0.07); }
}

// 2まいめ: なつの よる、みずべで あかちゃんを はなす おかあさん。まえから すこし 見おろす むき。
// 水めんの はしを カニより 高く して 見おろし、きしの 草を カニより 大きく 描く（カニが 空へ つき出ると、うみに 立つ 巨大な ロボットに 見える）。
// おなかの 下に かかえた たまごの ふさを 水に つけて ふると、小さな あかちゃんが 水へ ちらばる。よるなので、まるい かどの くらい 絵の 中に おさめる
const NIGHT = (() => {
  const [x, y, q] = [92, 62, 13];
  const out = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    for (let i = 0; i <= 4; i++) {
      const a = ((a0 + i * 22.5) * PI) / 180;
      out.push([sx * (x - q) + Math.cos(a) * q, sy * (y - q) + Math.sin(a) * q]);
    }
  }
  // まっすぐな 辺は まんなかに 点を 足す（なめらかに つなぐと ふくらむ ため）
  const pts = [];
  out.forEach((p, i) => { pts.push(p); if (i % 5 === 4) { const n = out[(i + 1) % out.length]; for (const t of [0.05, 0.5, 0.95]) pts.push(mixP(p, n, t)); } });
  return pts;
})();
const WATER_Y = 27;
// 手前の あかちゃん [x, y, 大きさ, むき]。ならびも 大きさも ふぞろい
const NEAR_YOUNG = [
  [-19, 41, 0.7, 1], [-9.6, 46.4, 0.8, -1], [-1.4, 38.4, 0.62, 1], [5.4, 49.6, 0.86, 1], [11.6, 41.8, 0.72, -1], [18.6, 53.4, 0.82, 1],
  [22.4, 44.4, 0.66, 1], [30.8, 50.4, 0.74, -1], [-4.6, 55.4, 0.74, 1], [-23.6, 50.8, 0.62, -1],
];
const redClawMother = {
  box: [-93, -63, 93, 63],
  draw(ctx) {
    const edge = '#0e0a0c';
    const leg = ['#b0927a', '#775a46', '#3e2c24'];
    const r = seeded(1901);
    shape(ctx, NIGHT, vgrad(ctx, -62, 62, ['#14213f', '#1f3458', '#35547c', '#4a6f94', '#2d5273', '#1c3b58', '#122a42']), null);
    within(ctx, NIGHT, () => {
      // 月（小さく）と ほし 少し（下の あかちゃんの つぶと まぎれない ように）、むこうの きし
      haze(ctx, -58, -51, 18, 18, '226,232,214', 0.3);
      disc(ctx, -58, -51, 5, rgrad(ctx, -59.4, -52.4, 8, ['#fdfbe8', '#f2ecc8', '#dcd2a2']));
      for (let i = 0; i < 9; i++) disc(ctx, -36 + r() * 124, -59 + r() * 10, 0.25 + r() * 0.3, 'rgba(240,244,255,0.6)');
      shape(ctx, [[-96, -42], [-78, -46], [-62, -44], [-44, -47], [-24, -44], [4, -46], [30, -43.6], [52, -46.4], [74, -44], [96, -46], [96, -38], [-96, -38]], '#1b2f47', null);
      ctx.fillStyle = vgrad(ctx, -41, 62, ['#5b83a4', '#40688a', '#2f5878', '#23486a', '#183550', '#102a42']);
      ctx.fillRect(-94, -41, 188, 104);
      // 水に うつる 月の 光
      for (let i = 0; i < 16; i++) { const y = -39 + i * 2; const w = 2.4 + r() * 6; thread(ctx, [[-58 - w + r() * 3, y], [-58, y + 0.3], [-58 + w, y]], [0.1, 0.8, 0.1], `rgba(246,240,204,${0.5 - i * 0.026})`, 8); }
      for (let i = 0; i < 16; i++) { const y = -36 + r() * 50; const [x, w] = [-90 + r() * 180, 3 + (y + 40) * 0.1 + r() * 4]; thread(ctx, [[x - w, y], [x, y + 0.6], [x + w, y]], [0.1, 0.5, 0.1], 'rgba(190,216,232,0.22)', 8); }
      // きしの 石（こけ）。左の あしが のる
      const bank = [[-96, 8], [-88, 1], [-76, 2], [-66, 9], [-57, 18], [-46, 29], [-37, 40], [-30, 51], [-27, 66], [-96, 66]];
      shape(ctx, bank, lgrad(ctx, -80, 2, -50, 60, ['#6c7270', '#495254', '#2a363e']), 'rgba(10,18,26,0.8)', 0.6);
      shape(ctx, [[96, 12], [84, 9], [71, 15], [58, 27], [47, 37], [37, 48], [32, 66], [96, 66]], lgrad(ctx, 70, 20, 84, 62, ['#59625f', '#3c474a', '#24303a']), 'rgba(10,18,26,0.8)', 0.6);
      within(ctx, bank, () => { for (let i = 1; i <= 8; i++) stroke(ctx, bank.slice(0, 6), 'rgba(116,150,68,0.17)', i * 1.6); });
      // きしの 草: カニの せより 高い（カニの 小ささが 分かる）
      const blade = (pts, w, c) => shape(ctx, snake(pts, [w, w * 0.9, w * 0.6, 0.1], 18).outline, c, 'rgba(8,20,18,0.6)', 0.35);
      for (const [pts, w, c] of [[[[-88, 6], [-87, -16], [-82, -36], [-72, -50]], 3.2, '#4c7040'], [[[-84, 6], [-79, -12], [-70, -25], [-58, -30]], 3, '#5c8548'], [[[-91, 8], [-93, -12], [-91, -30], [-86, -44]], 3.4, '#3d5d38'], [[[85, 22], [86, 0], [81, -20], [72, -33]], 3, '#446640'], [[[89, 22], [92, 2], [90, -16], [84, -30]], 3.2, '#39583a']]) blade(pts, w, c);
    });

    // からだは すこし 上に おき、口 → むねの いた → ひらいた おなかの ふた → たまご の じゅんに 見せる
    ctx.save();
    ctx.translate(0, -7);
    const rnd = seeded(1903);
    // あしは こうらの 上へ もりあげず、よこへ ひろげて 下ろす（高い 弓なりに すると クモに 見える）。
    // いちばん 前は きしの 石を ふみ、あとは 水ぎわへ。1本ずつ 角度と とどく ところを 変える（左右 そろえると ロボットに 見える）
    const right = [
      [[[24, -6], [50, -16], [59, -15], [73, -3], [79, 13]], [11.4, 8, 6.8, 4.2]],
      [[[26, 0], [53, -4], [62, 1], [73, 20], [71, 37]], [12.4, 8.6, 7.2, 4.4]],
      [[[22, 6], [45, 13], [52, 20], [59, 37], [56, 52]], [11.6, 8, 6.8, 4]],
    ];
    const left = [
      [[[-24, -6], [-48, -13], [-56.4, -11], [-71, 0], [-79, 11]], [11.4, 8, 6.8, 4.2]],
      [[[-26, 0], [-53, 4], [-61, 10], [-68, 28], [-62, 43]], [12.4, 8.6, 7.2, 4.4]],
      [[[-22, 6], [-43, 18], [-48.6, 26], [-51, 42], [-46, 55]], [11.6, 8, 6.8, 4]],
    ];
    within(ctx, NIGHT.map(([x, y]) => [x, y + 7]), () => {
      for (const [J, W] of [...right, ...left]) akaLeg(ctx, J, W, leg, edge, rnd);
      // いちばん うしろの あしは からだの むこう（くらい）
      for (const J of [[[16, 14], [36, 26], [41, 33], [44, 48], [40, 61]], [[-16, 14], [-34, 29], [-38, 36], [-36, 50], [-28, 60]]]) akaLeg(ctx, J, [9.4, 6.4, 5.4, 3.4], ['#84695a', '#54402f', '#2c1f1a'], edge, rnd);
    });

    // たまごの ふさ と おなかの ふた。ふたは たまごの 手前: まえへ まがって ふさを かかえ、たまごは 左右と 下から あふれる
    // （ふたを うしろの おわんに して たまごを 前に 見せると、食べものを つめた 大きな 口や きずに 見える）
    const eggs = [];
    for (let i = 0; i < 230; i++) {
      const a = i * 2.4; // ひまわりの たねの ならび（すきまの あなが できない）
      const d = Math.sqrt((i + 0.5) / 230) * (1 + 0.09 * Math.sin(a * 5 + 1) + (r() - 0.5) * 0.14); // りんかくは でこぼこの ふさ
      eggs.push([Math.cos(a) * d * 27, 24.6 + Math.sin(a) * d * 15, 1.3 + r() * 0.6]);
    }
    eggs.sort((a, b) => a[1] - b[1]);
    haze(ctx, 0, 27, 30, 18, '40,20,10', 0.4);
    shape(ctx, ell(0, 24.6, 25.6, 13.8, 24), '#3a2014', null);
    for (const pass of [['#29150c', 0.35, 0.4, 1.1], ['#7a4a30', 0, 0, 0.92], ['#b98660', -0.4, -0.45, 0.36]]) {
      ctx.beginPath();
      for (const [x, y, q] of eggs) { ctx.moveTo(x + pass[1] + q * pass[3], y + pass[2]); ctx.arc(x + pass[1], y + pass[2], q * pass[3], 0, PI * 2); }
      ctx.fillStyle = pass[0];
      ctx.fill();
    }
    const mass = ell(0, 24.6, 28, 15.8, 24);
    within(ctx, mass, () => rimShade(ctx, mass, 7, 0.3, '20,8,2', 10)); // ふさの まるみ
    // ふた: 先（口の がわ）が ほそく、下へ ひろい 7まいの ふし
    const flap = sym2([[0, 10], [6, 10.6], [11.4, 14], [15, 18.6], [17.4, 24], [17.2, 29], [13.4, 32.6], [7, 34.6], [0, 35]]);
    haze(ctx, 0, 27, 20, 14, '24,10,4', 0.42);
    shape(ctx, flap, vgrad(ctx, 12, 38, ['#b0937a', '#b1957b', '#927660', '#654c3d']), edge, 0.6);
    within(ctx, flap, () => {
      haze(ctx, -3, 21, 8, 6, '255,240,220', 0.4);
      const seg = [16.4, 19.6, 22.8, 26, 29.2, 32];
      lines(ctx, seg.map((y, i) => [[-19, y - 2.6], [-9, y - 0.4 + i * 0.05], [0, y + 0.8], [9, y - 0.4], [19, y - 2.6]]), 'rgba(54,34,24,0.6)', 0.42);
      lines(ctx, seg.map((y) => [[-17, y - 1.6], [-9, y + 0.4], [0, y + 1.6], [9, y + 0.4], [17, y - 1.6]]), 'rgba(255,240,220,0.2)', 0.4);
      rimShade(ctx, flap, 3, 0.26, '40,22,14', 8);
    });
    // ふたの ふちの やわらかい 毛
    lines(ctx, Array.from({ length: 34 }, (_, i) => { const [x, y] = resample(flap, 40)[i + 3]; const k = Math.sign(x) || 1; return [[x, y], [x + k * 1.1, y + 0.8]]; }), 'rgba(60,36,24,0.6)', 0.3, false);
    // むねの いた（口の 下の 白っぽい からだの 下がわ）。あしの つけねが ここへ あつまり、たまごの 上の はしを おさえる
    const plate = sym2([[0, 8], [14, 8], [25, 5], [27.6, 9], [23, 12.6], [15, 14], [8, 14.4], [0, 14.4]]);
    shape(ctx, plate, vgrad(ctx, 8, 15, ['#7c6350', '#b89c82', '#9c8066']), edge, 0.5);
    within(ctx, plate, () => {
      const seam = [];
      for (const s of [-1, 1]) for (const [x, y] of [[25, 10.6], [18, 13.4], [10, 14.4]]) seam.push([[x * 0.6 * s, 10.6], [x * 0.8 * s, y - 1], [x * s, y]]);
      lines(ctx, seam, 'rgba(60,36,24,0.6)', 0.5);
    });

    // うでと はさみ（メスは オスより 小さく、すこし くすんだ 赤。からだの 近くで ひくく かまえ、左右の 高さを かえる）
    const dull = ['#c93a26', '#c43422', '#c4482e', '#d8855e', '#ecd0a8', '#f3e4ca'];
    for (const s of [-1, 1]) {
      const [w, dir] = s > 0 ? [[40, 19], -68] : [[-41, 24], -114];
      const [c, n] = [Math.cos((dir * PI) / 180), Math.sin((dir * PI) / 180)];
      const F = ([u, v]) => [w[0] + u * c + v * s * n, w[1] + u * n - v * s * c];
      const elbow = s > 0 ? [32, 21] : [-33, 25];
      crabPart(ctx, [19 * s, 10], elbow, 7.6, 9.6, 8.4, ['#b8664a', '#8e3a28', '#4e1f16'], edge);
      redClaw(ctx, F, 0.62, edge, s > 0 ? 0.24 : 0.1, dull);
      crabWrist(ctx, elbow, mixP([w[0], w[1] + 1], F([2, 0]), 0.7), 10, ['#d65c42', '#b83422', '#7c1c16'], edge);
    }
    // かおの 面（こうらの 前の ふちの 下）。口は たてに 長い あご足 2まいが とじて、あいだに ひしがたの すきまが できる。
    // わきは そのまま 下へ まわりこみ、小さな つぶつぶの はだ（つるつるの いたに すると ヘルメットや ロボットに 見える）
    const face = sym2([[0, -5], [18, -5], [30, -8], [33.6, -5.6], [33.2, 0.4], [30.2, 6], [23.6, 10], [13, 12], [0, 12.6]]);
    shape(ctx, face, vgrad(ctx, -5, 13, ['#9c6a3c', '#86603f', '#6c4c39', '#4e382c']), edge, 0.5);
    within(ctx, face, () => {
      for (const s of [-1, 1]) {
        haze(ctx, 32 * s, 2, 12, 12, '36,24,18', 0.6);
        haze(ctx, 18 * s, 1, 8, 4, '214,160,104', 0.34); // ほおの ふくらみ
      }
      // あみの ように ならぶ 小さな つぶ（この なかまの ほおの はだ）
      const bump = [];
      for (const s of [-1, 1]) for (let j = 0; j < 6; j++) for (let i = 0; i < 9 - j; i++) { const q = Math.sin(i * 7.3 + j * 4.1 + s); if (q > -0.8) bump.push([s * (10.6 + i * 2.2 + (j % 2) * 1.1 + q * 0.4), 0.6 + j * 1.75 - i * 0.24 + Math.cos(i * 5.1 + j * 3.7) * 0.36]); }
      dots(ctx, bump.map(([x, y]) => [x + 0.25, y + 0.3]), 0.44, 'rgba(38,20,12,0.4)');
      dots(ctx, bump, 0.3, 'rgba(226,178,126,0.5)');
    });
    for (const s of [-1, 1]) {
      const M = (l) => l.map(([x, y, q]) => (q ? [x * s, y, 1] : [x * s, y]));
      shape(ctx, M([[0.7, 1.4], [5.4, 0.8], [8.2, 2.2], [8.7, 6.4], [7.4, 10.4], [4.4, 12.2], [0.5, 12.2], [0.4, 9.6], [1.7, 6.6], [0.9, 3.8]]), vgrad(ctx, 1, 12, ['#b08258', '#946a4a', '#6e4c39']), 'rgba(34,18,12,0.7)', 0.35);
      lines(ctx, [M([[1.7, 6.6], [5, 6], [8.6, 7]]), M([[4.6, 1.4], [4.8, 3.6], [4.4, 5.8]])], 'rgba(34,18,12,0.4)', 0.35);
    }
    // こうらの 上の 面（ななめ上から 見るので たてが つまる。うしろほど せまい 四角）。前の ふちは 小さく なみうち、かどの くぼみに 目が おさまる
    const back = sym2([[0, -21.6], [12, -21.8], [21.6, -21], [27.6, -18.4], [31.2, -13.6], [33.6, -9.8], [34.4, -7.2], [32.4, -5.6], [29, -6.2], [25, -6.2], [21.6, -4.8], [19.4, -2.6], [15, -1.6], [10.6, -2.4], [6, -1.2], [0, -2.2]]);
    shape(ctx, back, rgrad(ctx, -10, -18, 42, ['#8d7763', '#685442', '#4a3a2e', '#30251e']), null);
    within(ctx, back, () => {
      const front = [[-38, -13], [-33, -7], [-25, -5.4], [-17, -2], [0, -1.8], [17, -2], [25, -5.4], [33, -7], [38, -13]];
      for (let i = 1; i <= 16; i++) stroke(ctx, front, `rgba(${240 - i * 2},${126 + i * 2},${30 + i},0.1)`, i * 0.95);
      // まんなかの もりあがりと、左右の えらの 上の もりあがり。あいだは あさい みぞ
      for (const [x, y, rx, ry, a] of [[-7, -9, 6, 3.4, 0.26], [6.6, -8.8, 6, 3.4, 0.2], [0, -15.6, 9, 3, 0.2], [-22, -13, 6, 4, 0.24], [22, -13, 6, 4, 0.14]]) haze(ctx, x, y, rx, ry, '224,206,180', a);
      const dip = [[[0, -3], [0.3, -7], [0, -10]], [[-15.6, -7], [-14.4, -11], [-10.6, -13.6], [-4, -13], [3, -12.8], [10.4, -13.8], [14.6, -11], [15.8, -7]], [[-31, -10], [-24, -9.4], [-18, -10.6]], [[31, -10], [24.4, -9.2], [18, -10.4]]];
      for (const l of dip) { for (let i = 1; i <= 4; i++) thread(ctx, l, [0.1, 0.4 * i, 0.44 * i, 0.1], 'rgba(22,10,6,0.12)', 16); thread(ctx, l.map(([x, y]) => [x + 0.2, y + 0.8]), [0.1, 0.5, 0.5, 0.1], 'rgba(224,200,170,0.24)', 16); }
      const rr = seeded(1905);
      for (let i = 0; i < 16; i++) haze(ctx, (rr() - 0.5) * 60, -20 + rr() * 17, 2 + rr() * 3, 1.2 + rr() * 1.4, rr() < 0.6 ? '24,14,8' : '206,170,126', 0.18);
      sprinkle(ctx, back, 90, 0.32, 'rgba(16,8,4,0.4)', 1906);
      rimShade(ctx, null, 5, 0.3, '10,4,2', 12, [[...back.slice(-5), ...back.slice(0, 6)]]);
      haze(ctx, -12, -18, 12, 3.6, '206,220,238', 0.34); // 月の 光
    });
    shape(ctx, back, null, 'rgba(24,14,10,0.9)', 0.5);
    // 目: くぼみの 内がわから よこへ ねた えの 先（まっすぐ 下へ たらすと なみだに、正面に まるく はめると ロボットに 見える）
    for (const s of [-1, 1]) {
      const [a, b] = [[19.6 * s, -4.4], [26.6 * s, -8.6 - s * 0.3]];
      shape(ctx, snake([a, mixP(a, b, 0.5), b], [3.4, 3.4, 4.2], 10).outline, lgrad(ctx, a[0], a[1] - 3, a[0], a[1] + 2, ['#b0804e', '#6a4630']), edge, 0.4);
      oval(ctx, b[0] + s * 0.6, b[1] - 0.8, 2.5, 2.9, '#100a0a', 'rgba(0,0,0,0.85)', 0.3, s * 0.4);
      disc(ctx, b[0] + s * 0.6 - 0.8, b[1] - 2, 0.55, 'rgba(255,255,255,0.8)');
    }
    ctx.restore();

    // 水: からだの 下の 半分を うっすら つつむ。水めんの わ
    within(ctx, NIGHT, () => {
      ctx.fillStyle = vgrad(ctx, WATER_Y, 62, ['rgba(36,86,124,0.2)', 'rgba(24,66,100,0.36)', 'rgba(16,44,70,0.6)']);
      ctx.fillRect(-94, WATER_Y, 188, 44);
      const wave = (x, y, w, h, a) => { thread(ctx, [[x - w, y], [x - w * 0.5, y + h], [x, y + h * 1.3], [x + w * 0.5, y + h], [x + w, y]], [0.1, 0.8, 0.9, 0.8, 0.1], `rgba(206,230,242,${a})`, 16); };
      for (const [x, w] of [[0, 25], [0, 33], [76, 7], [-72, 7], [61, 7], [-57, 7], [42, 6], [-40, 6]]) wave(x, WATER_Y + (w > 20 ? 0.6 : 0), w, w > 20 ? w * 0.12 : 1.4, w > 30 ? 0.34 : 0.6);
      for (let i = 0; i < 12; i++) { const [x, y, w] = [-84 + r() * 168, 26 + r() * 32, 4 + r() * 8]; thread(ctx, [[x - w, y], [x, y + 0.7], [x + w, y]], [0.1, 0.5, 0.1], 'rgba(170,206,226,0.24)', 8); }
      // あかちゃん（ゾエア）: ほとんどは うすい 小さな つぶ。いちばん 手前の 少しだけ、せなかの とげと、からだの 下へ まるめた みじかい おなかを 見せる
      // （ぜんぶに ほそい しっぽを つけると オタマジャクシの むれに 見える。ひからせると キラキラの かざりに 見えるので、色は しずかに）。
      // おかあさんの そばで こく、はなれる ほど まばらに なって、右下へ ゆっくり ながれる
      haze(ctx, 2, 39, 24, 9, '222,220,204', 0.16);
      const young = [[], [], []];
      for (let i = 0; i < 230; i++) {
        const t = r() ** 1.9;
        const a = PI * (0.12 + 0.76 * ((r() + r()) / 2));
        const [x, y] = [Math.cos(a) * (19 + t * 36) + t * 13 + (r() - 0.5) * 7, 32 + Math.sin(a) * (7 + t * 23) + (r() - 0.5) * 4];
        if (y > 60 || y < WATER_Y + 2.4) continue;
        young[t < 0.18 ? 0 : t < 0.5 ? 1 : 2].push([x, y, 0.22 + r() * 0.24]);
      }
      young.forEach((l, i) => dots(ctx, l, null, `rgba(238,228,204,${[0.86, 0.72, 0.52][i]})`));
      for (const [x, y, w, s] of NEAR_YOUNG) {
        const at = (l) => l.map(([u, v]) => [x + u * w * s, y + v * w]);
        thread(ctx, at([[0.7, 0.3], [1.5, 0.9], [1.1, 1.7], [0.3, 1.8]]), [w * 0.7, w * 0.6, w * 0.5, w * 0.2], 'rgba(200,188,160,0.8)', 10); // まるめた おなか
        thread(ctx, at([[0.1, -0.7], [0.3, -1.2], [0.7, -1.6]]), [w * 0.5, w * 0.24, 0.04], 'rgba(224,214,188,0.8)', 6); // せなかの とげ
        oval(ctx, x, y, w * 1.12, w * 0.94, 'rgba(230,220,196,0.86)', null, 0, 0.2 * s);
        disc(ctx, x - w * 0.55 * s, y - w * 0.1, w * 0.26, 'rgba(40,30,30,0.9)'); // 目
      }
    });
    shape(ctx, NIGHT, null, 'rgba(16,26,44,0.9)', 0.8);
  },
};

export const SPECIES = { sockeyeSalmon, pearlscale, bubbleEye, nutria, redClawCrab };

export const MARK_POINTS = {
  redClawCrab: [[-70, -14], [17, -2, 1], [16, -36, 1], [24, -24, 1]],
  nutria: [[-52, -23], [-40, -33, 1], [101, 41], [-13, 47.4]],
  bubbleEye: [[-44, 23], [-46.6, -11], [2, -19.6, 1], [76, 24]],
  pearlscale: [[-26, 24], [20, -27, 1], [70, 8], [-56, 4]],
  sockeyeSalmon: [[30, 0, 1], [-60, -7.8], [-93.6, 14], [-14, -30]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

pearlscale.alt = { ...pearlClose, marks: [[0, -64, 36, -1], [1, 48, 8, 1]] };
bubbleEye.alt = { ...bubbleAbove, marks: [[0, -49, -25], [1, -49, -11], [2, 2, -2, 1], [3, 80, 20]] };
redClawCrab.alt = { ...redClawMother, marks: [[0, 48, -2, 1]] };
sockeyeSalmon.alt = { ...nerkaOcean, marks: [] };
