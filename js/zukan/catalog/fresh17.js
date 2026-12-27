// catalog/fresh17.js — たんすいの ずかん画（v0.54.0 で 足す 分: ベニザケ・ピンポンパール・スイホウガン・ヌートリア・アカテガニ）
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は draw.js と うみの sea.js。
// まず かげ（シルエット）で 分かれる ように した:
//   ベニザケ＝あたまの すぐ うしろから もりあがる 長い こぶ・かぎに まがった 長い 上あご・ほそい おの つけね／
//   ピンポンパール＝まんまるの 玉に 小さく とがった かお・ちょこんと した ひれ／
//   スイホウガン＝ほそながい からだ・せびれの ない せなか・あたまの 下と 前へ はみだす 2つの ふくろ／
//   ヌートリア＝すわって アシの くきを かじる すがた・うしろへ のびる ほそい しっぽ（ねそべる バイカルアザラシと 分ける）／
//   アカテガニ＝ななめに かたむいた 四角い こうら・かたほう もちあげた はさみ（まっすぐ 上から 見た サワガニ・モクズガニと 分ける）
// 5種とも 写真の サイトは この 作業の ときに 開けなかったので、文の 資料（からだの 比・色・ひれの 説明）と くらべた。写真とは 見くらべて いない。

import {
  PI, ell, trace, shape, stroke, disc, oval, within, vgrad, hgrad, lgrad, rgrad, seeded, resample,
  sprinkle, snake, blob, chain, furFlow, mEye,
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

// 金いろの うろこ: 1まいごとに こさが ちがい、おなかへ むかって きえる（おなじ こさの あみだと コイや 網に 見える）
function fadeScales(ctx, at, cols, rows, u0, seed, both = false) {
  const r = seeded(seed);
  const [A, L] = [[[], [], [], []], []];
  for (let i = 0; i < cols; i++) {
    for (let k = 1; k < rows; k++) {
      const u = mix(u0, 1, (i + (k % 2) * 0.5) / cols);
      const v = k / rows;
      const far = both ? Math.abs(v - 0.5) * 1.1 : clamp((v - 0.34) / 0.56); // both = うえから 見た とき（左右の わきへ きえる）
      const q = Math.floor(clamp(1 - far * 0.95 + (r() - 0.5) * 0.36, 0, 0.99) * 4);
      const du = (1 - u0) / cols;
      const [a, b, c, d] = [at(u, v - 0.5 / rows), at(u + du * 0.56, v - 0.24 / rows), at(u + du * 0.56, v + 0.24 / rows), at(u, v + 0.5 / rows)];
      A[q].push([a, b, c, d]);
      if (q > 1) L.push([[b[0] - 0.5, b[1]], [c[0] - 0.5, c[1]]]);
    }
  }
  lines(ctx, L, 'rgba(255,250,220,0.5)', 0.5);
  A.forEach((l, q) => { if (l.length) lines(ctx, l, `rgba(176,86,10,${[0.1, 0.2, 0.34, 0.48][q]})`, 0.32); });
}

const sockeyeSalmon = {
  group: 'salmon', level: 2, similar: ['rainbowTrout', 'ito', 'biwaTrout'],
  box: [-99, -51, 88, 40],
  draw(ctx) {
    const edge = '#4a100c';
    const ray = 'rgba(70,14,10,0.42)';
    const red = ['#b2261a', '#b43c2c', '#8f4a38', '#6d5a44'];
    // せびれ・しりびれ・はらびれ・あぶらびれ（からだの むこうへ つけねを しずめる）
    softFin(ctx, { base: [[-8, -29], [6, -26.6], [18, -20.6]], tip: [[0.6, -46.6], [11, -43], [23.6, -26.6]], front: [[-8, -29], [-5, -38], [0.6, -46.6]], back: [[18, -20.6], [21, -23], [23.6, -26.6]] }, { stops: red, edge, ray, n: 12, seed: 5 });
    shape(ctx, [[36, -12], [39.6, -17.6], [44.6, -20.2], [48.6, -18.6], [47.4, -14], [47, -8]], lgrad(ctx, 40, -9, 45, -21, ['#a8281c', '#93402e', '#6c5440']), edge, 0.5);
    softFin(ctx, { base: [[17, 15], [28, 12.4], [41, 7.6]], tip: [[23, 32], [33, 28], [47, 13]], front: [[17, 15], [18.6, 24], [23, 32]], back: [[41, 7.6], [44.4, 9.6], [47, 13]] }, { stops: ['#c22c1e', '#c84430', '#b45a44', '#a8705a'], edge, ray, n: 13, seed: 7 });
    softFin(ctx, { base: [[-3, 18.4], [3, 18.4], [9, 17]], tip: [[4, 33.6], [11, 32], [16, 24]], front: [[-3, 18.4], [-0.6, 27], [4, 33.6]], back: [[9, 17], [13, 20], [16, 24]] }, { stops: ['#c22c1e', '#c84430', '#b45a44', '#a8705a'], edge, ray, n: 8, seed: 9 });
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

// 2まいめ: うみに いる ころ。つむ形（高さは 全長の 1/4）、こぶも かぎも なく、ぎんいろに あおみどりの せなか。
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
    const edge = '#1c2e38';
    const ray = 'rgba(30,48,58,0.4)';
    const body = [...T.top, ...T.bot];
    const grey = ['#54707e', '#64808c', '#7c949e', '#90a6ae'];
    const pale = ['#f4f6f5', '#eceff0', '#dfe5e7', '#d3dbde']; // おなかがわの ひれは 白っぽい（せなかの ひれと 色を 分ける）
    const paleEdge = '#5f727c';
    const paleRay = 'rgba(70,92,104,0.34)';
    softFin(ctx, { base: [[-9, -18], [3, -17.2], [13, -15.4]], tip: [[-2, -33], [8, -30.4], [18, -19.6]], front: [[-9, -18], [-6.4, -26], [-2, -33]], back: [[13, -15.4], [15.6, -17], [18, -19.6]] }, { stops: grey, edge, ray, n: 12, seed: 15 });
    shape(ctx, [[35, -9.6], [38.6, -15.4], [43.4, -19], [47.8, -18.2], [47.4, -14.2], [46.4, -7.4]], lgrad(ctx, 40, -7, 45, -16, ['#486674', '#5f7c88', '#7c949e']), edge, 0.45);
    softFin(ctx, { base: [[18, 15.6], [30, 12.6], [43, 8.4]], tip: [[23, 30.6], [34, 26], [49, 13]], front: [[18, 15.6], [19.4, 24], [23, 30.6]], back: [[43, 8.4], [46.4, 10], [49, 13]] }, { stops: pale, edge: paleEdge, ray: paleRay, n: 13, seed: 17 });
    softFin(ctx, { base: [[-3, 19], [2, 19], [8, 17.6]], tip: [[2.6, 32], [9, 30.4], [13.6, 24]], front: [[-3, 19], [-1, 26], [2.6, 32]], back: [[8, 17.6], [11.4, 20.6], [13.6, 24]] }, { stops: pale, edge: paleEdge, ray: paleRay, n: 8, seed: 19 });
    // せなかの あおみどりは せなかの ふちに とどめ、わきは ぎんいろ
    shape(ctx, body, vgrad(ctx, -20.4, 21.6, ['#123c50', '#1f5468', '#4c8290', '#a4bcc4', '#d5dee1', '#e9eeef', '#f6f8f7', '#ffffff']), null);
    within(ctx, body, () => {
      const at = skin(T.top.slice(3), T.bot.slice(0, 12).reverse());
      haze(ctx, -6, 4, 62, 7, '255,255,255', 0.55);
      haze(ctx, -14, -10, 50, 4.4, '120,200,214', 0.3);
      fineScales(ctx, at, 64, 27, 'rgba(24,52,66,0.17)', 'rgba(255,255,255,0.26)', 0.13, 1); // うろこは とても こまかい（大きく そろえると イワシや ニシンに 見える）
      haze(ctx, 4, -1, 66, 6, '196,176,214', 0.24); // ぎんいろの わきに うすい むらさきの てりかえし
      const side = Array.from({ length: 12 }, (_, i) => at(0.18 + (i / 11) * 0.82, 0.45));
      lines(ctx, [side], 'rgba(24,46,58,0.42)', 0.45);
      rimShade(ctx, null, 6, 0.17, '10,30,42', 16, [T.top, T.bot]);
      const head = [...T.top.slice(0, 5), ...T.gill, ...T.bot.slice(10)];
      stroke(ctx, T.gill.map(([x, y]) => [x + 1.4, y]), 'rgba(10,30,42,0.2)', 2.6);
      shape(ctx, head, vgrad(ctx, -14.6, 15.4, ['#143a4c', '#2c5a6a', '#8fa9b2', '#dbe3e5', '#eef2f2', '#ffffff']), null);
      within(ctx, head, () => {
        thread(ctx, [[-57.6, -9], [-54.4, -1], [-56, 7.6], [-60, 11.6]], [0.1, 0.8, 0.7, 0.1], 'rgba(20,46,58,0.5)');
        thread(ctx, [[-58.6, -8], [-55.4, -1], [-57, 7.4]], [0.1, 0.8, 0.1], 'rgba(255,255,255,0.7)');
        haze(ctx, -52, 2, 6, 7, '255,255,255', 0.6);
        rimShade(ctx, head, 3.4, 0.14, '10,30,42', 12);
      });
      lines(ctx, [T.gill], 'rgba(16,40,52,0.65)', 0.7);
    });
    stroke(ctx, T.top.slice(0, -1), edge, 0.6);
    stroke(ctx, [...T.bot.slice(1), T.top[0]], edge, 0.6);
    // サケの 口: 大きく さけて、上あごの 骨（細長い いた）が 目の うしろまで とどく。小さな 口だと イワシや ただの さかなに 見える
    shape(ctx, [[-83.4, 3.4], [-77, 2.4], [-69, 2.8], [-62.4, 5], [-60.6, 7.4], [-63.4, 8], [-69, 6.2], [-77, 4.8]], lgrad(ctx, -72, 2, -71, 9, ['#c6d3d7', '#eef2f2', '#a9bac1']), null);
    thread(ctx, [[-81, 3], [-76, 2.5], [-69, 2.9], [-62.4, 5], [-60.7, 7.3]], [0.1, 0.4, 0.5, 0.5, 0.3], 'rgba(20,46,58,0.5)');
    thread(ctx, [[-84.8, 3.4], [-78, 4.6], [-70, 6], [-64, 7.8], [-60.8, 7.5]], [0.8, 0.9, 0.8, 0.6, 0.2], 'rgba(20,46,58,0.85)');
    thread(ctx, [[-82.6, 7], [-76, 9.8], [-68, 11.4], [-60, 13]], [0.1, 0.5, 0.5, 0.1], 'rgba(20,46,58,0.3)'); // 下あごの ふち
    disc(ctx, -79.6, -1.6, 0.55, 'rgba(8,24,32,0.75)');
    disc(ctx, -77.8, -2, 0.4, 'rgba(8,24,32,0.65)');
    eye(ctx, -70.6, -2.2, 2.9, { iris: '#d8d3b4', pupilR: 0.6 });
    softFin(ctx, { base: [[57, -7.7], [59, 0], [57, 7.5]], tip: [[84, -25.6], [79.6, -11], [77.6, 0], [79.6, 11], [84, 25.6]], front: [[57, -7.7], [61, -8.6], [70, -15], [84, -25.6]], back: [[57, 7.5], [61, 8.4], [70, 15], [84, 25.6]] }, { stops: ['rgba(150,176,186,0)', '#7e98a2', '#708c98', '#5d7a86', '#4a6774'], edge, ray, n: 18, seed: 21, root: true, frill: 0.3 });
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
  const top = [[-57.4, 4], [-57.2, 1.4], [-54.4, -1.8], [-50.2, -5.2], [-45, -10], ...arc(-156, -15, 14), [43.6, -7.6], [48, -7]];
  const bot = [[48, 5.6], [43.8, 6.4], ...arc(13, 156, 14), [-44, 13], [-50.4, 9.8], [-55.2, 7.4], [-57.2, 5.6]];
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
  shape(ctx, [[-57.9, 2.6, 1], [-56.4, 3.4], [-54.6, 4.4, 1], [-56, 4.6], [-57.8, 4.9, 1]], '#7a2e10', null);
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
// 10〜15cm。キンギョの ひんしゅ。文の 数字: からだの 高さは おびれを のぞく 長さの 40〜45%（ランチュウの 55% より ほっそり）、せなかは ほぼ まっすぐで せびれが ない。
// ふくろは 1つが 長さの 1/4〜1/3 で、目の すぐ 下から ふくらむ。2つ とも 同じ 大きさ。目は ふくろの 上で うえを むく。
// すこし こちらへ むけて、むこうの ふくろも 口の 前へ 見せる（真横だと 1つしか 見えない）。
// ふくろは シャボン玉の ように すきとおらせ、赤み・血の すじ・まんなかの 点は 描かない（はれものや 目玉に 見える）
const GOLD_EDGE = '#8a4a0a';
const GOLD_RAY = 'rgba(168,90,20,0.36)';

// ふくろ 1つ。まるい 玉が 目の すぐ 下から はじまる（ほそい くびを つけると 電球に 見える）。
// melt = まえの ふくろ: 上の ふちを ひかず、かおの 色へ とけこませる（つけねが 目の 下で つながって 見える）
// 中は すけて 見える 色で ぬるが、地は すかさない（うしろの からだの ふちが まっすぐな 線で のこり、切れた ように 見える ため）
function bubble(ctx, cx, cy, r, seed, ry = r, melt = null, openTop = !!melt) {
  const ph = seeded(seed)() * 6;
  const at = (deg, k = 1) => {
    const t = (deg * PI) / 180;
    const q = k * (1 + 0.016 * Math.sin(t * 2 + ph) + 0.075 * Math.max(0, Math.sin(t)) + 0.03 * Math.cos(t * 3 + ph) * Math.max(0, Math.sin(t))); // 水の 重さで 下が たれて ふくらむ（まんまるだと 風船や ボールに 見える）
    return [cx + Math.cos(t) * r * q, cy + Math.sin(t) * ry * q];
  };
  const arc = (a, b, n, k) => Array.from({ length: n + 1 }, (_, i) => at(mix(a, b, i / n), k));
  const pts = arc(0, 360, 28).slice(1);
  // まんなかは 白く すきとおり、ふちだけ こい（一様に ぬると たまごに 見える）
  shape(ctx, pts, rgrad(ctx, cx - r * 0.12, cy - ry * 0.1, r * 1.16, ['#fffbf0', '#fff5df', '#feebc6', '#fad79c', '#eeb256']), null);
  within(ctx, pts, () => {
    haze(ctx, cx + r * 0.2, cy + ry * 0.1, r * 0.8, ry * 0.7, '255,255,248', 0.4);
    if (melt) for (const [x, y, rx, k] of melt) haze(ctx, x, y, rx, k, '240,152,40', 0.62); // うしろの かおの 色が ぼんやり すける
    rimShade(ctx, pts, r * 0.22, 0.2, '206,120,34', 12);
    // まどの ように まがった 光（左上）と、ふちに そう ほそい てりかえし（右下）
    for (let i = 1; i <= 6; i++) thread(ctx, arc(186, 254, 4, 0.78), [0.3, r * 0.026 * i, r * 0.03 * i, r * 0.022 * i, 0.3], 'rgba(255,255,255,0.28)');
    for (let i = 1; i <= 4; i++) thread(ctx, arc(12, 84, 6, 0.85), [0.1, r * 0.02 * i, r * 0.024 * i, r * 0.02 * i, 0.1], 'rgba(255,255,246,0.3)');
  });
  if (openTop) stroke(ctx, arc(-40, 220, 24), '#a8661c', 0.6);
  else shape(ctx, pts, null, '#a8661c', 0.6);
  if (openTop) for (const [a, b] of [[-40, -66], [220, 246]]) thread(ctx, arc(a, b, 4), [0.6, 0.4, 0.05], '#a8661c'); // 線の はしは すっと きえる
}
// うえを むいた 目（よこから）: 金いろの わの ふちが 上を むき、くろい ひとみは 上の ほう
function skyEye(ctx, x, y, rx, ry) {
  const ball = ell(x, y, rx, ry, 20, -0.12);
  shape(ctx, ball, vgrad(ctx, y - ry, y + ry, ['#f2cc62', '#e2a93c', '#a8661c']), '#5a3208', 0.5);
  oval(ctx, x - rx * 0.04, y - ry * 0.34, rx * 0.66, ry * 0.5, '#14100c', 'rgba(255,232,160,0.7)', 0.35, -0.12);
  oval(ctx, x - rx * 0.26, y - ry * 0.54, rx * 0.16, ry * 0.13, 'rgba(255,255,255,0.92)', null, 0, -0.3);
}

const BUB = {
  // せなかは あたまの うしろから おの 手前まで ほぼ まっすぐ（弓なりに すると コイに 見える）。おなかは ふかく（高さは 長さの 42〜45%）
  top: [[-63.4, 3.6], [-63.6, 1], [-60.6, -3], [-53, -8], [-43, -12.2], [-34, -14.8], [-24, -15.9], [-10, -16.1], [6, -15.9], [19, -15], [30, -12], [39, -8.2], [46, -5.4], [51, -4.6]],
  bot: [[51, 8], [45, 9.4], [37.4, 14], [28, 21.4], [16, 27.6], [3, 30.2], [-9, 28.6], [-19, 23], [-28, 15.6], [-37, 11.4], [-46, 10.6], [-55, 9.6], [-61.6, 7]],
  gill: [[-30, -15.2], [-25, -8], [-23, 0], [-24, 9], [-28.4, 15.4]],
};
const bubbleEye = {
  group: 'carp', level: 2, similar: ['ranchu', 'telescopeGoldfish'],
  box: [-85, -29, 90, 48],
  draw(ctx) {
    const B = BUB;
    const body = [...B.top, ...B.bot];
    const lite = 'rgba(255,255,255,0.42)';
    const far = ['#dc8420', '#e8a24a', '#f2c68c', '#fae4c6'];
    const near = ['rgba(240,150,40,0)', '#f0a03c', '#f6be74', '#fbdcae', '#fff2df'];
    // むこうがわの ひれ
    softFin(ctx, { base: [[46, -3], [49, 0], [49, 4]], tip: [[80, -26], [88, -15], [80, -2]], front: [[46, -3], [60, -17], [80, -26]], back: [[49, 4], [64, 3], [80, -2]] }, { stops: far, edge: GOLD_EDGE, ray: GOLD_RAY, n: 11, seed: 51, light: lite });
    softFin(ctx, { base: [[48, 2], [49, 5], [47, 8]], tip: [[82, 12], [85, 23], [76, 32]], front: [[48, 2], [66, 6], [82, 12]], back: [[47, 8], [60, 22], [76, 32]] }, { stops: far, edge: GOLD_EDGE, ray: GOLD_RAY, n: 11, seed: 52, light: lite });
    softFin(ctx, { base: [[30, 17], [34, 14.6], [38, 11]], tip: [[43, 29], [48, 25], [49, 17]], front: [[30, 17], [35, 25], [43, 29]], back: [[38, 11], [44, 12], [49, 16]] }, { stops: far, edge: GOLD_EDGE, ray: GOLD_RAY, n: 6, seed: 53, light: lite });
    softFin(ctx, { base: [[1, 27], [6, 27], [11, 25.6]], tip: [[10, 43], [16, 41], [19, 34]], front: [[1, 27], [4, 36], [10, 43]], back: [[11, 25.6], [16, 29], [19, 34]] }, { stops: far, edge: GOLD_EDGE, ray: GOLD_RAY, n: 6, seed: 54, light: lite });
    // むこうの 目と ふくろ（目は ひたいの うえに のぞき、ふくろは 口の 前へ はみだす）
    // つけねは むこうの 目の すぐ 下: かおの 色が ふくろの 上へ とけこむ（ふちを ぐるりと 引いて 前へ 出すと、くっついて いない 玉に 見える）
    bubble(ctx, -66, 9.4, 15.6, 57, 17.4, [[-61, -6, 13, 9], [-52, 2, 14, 18]], false);
    // むこうの 目の 下の ひふが そのまま ふくろの 上へ つづく（目と ふくろが はなれると、顔の 前に 玉が うかんで 見える）
    haze(ctx, -57.4, -5.4, 11, 6, '238,150,40', 0.9);
    skyEye(ctx, -57.6, -9, 4.3, 3.3);

    // からだ
    shape(ctx, body, vgrad(ctx, -17, 24, ['#d4720c', '#ee921c', '#f8ae3a', '#fcca74', '#fee6b8', '#fff8ea']), null);
    within(ctx, body, () => {
      const at = skin(B.top.slice(4), B.bot.slice(0, 11).reverse(), 0.6, 1);
      haze(ctx, 6, -8, 40, 5.4, '255,240,190', 0.55);
      fadeScales(ctx, at, 27, 12, 0.18, 66);
      const side = Array.from({ length: 10 }, (_, i) => at(0.2 + (i / 9) * 0.8, 0.46));
      lines(ctx, [side], 'rgba(170,84,14,0.3)', 0.4);
      rimShade(ctx, null, 7, 0.2, '150,64,0', 16, [B.top]);
      rimShade(ctx, null, 7, 0.24, '226,150,60', 14, [B.bot]); // おなかは 白いので、かげも あたたかい 色で
      const head = [...B.top.slice(0, 6), ...B.gill, ...B.bot.slice(9)];
      for (let i = 1; i <= 8; i++) stroke(ctx, B.gill.map(([x, y]) => [x + 1.3, y]), 'rgba(140,60,0,0.05)', i * 0.7);
      shape(ctx, head, vgrad(ctx, -14, 18, ['#e07e12', '#f39c28', '#f9b850', '#fdd694', '#feedcc']), null);
      within(ctx, head, () => {
        haze(ctx, -38, -3, 10, 6, '255,244,210', 0.45);
        rimShade(ctx, head, 3.4, 0.12, '160,70,0', 10);
      });
      lines(ctx, [B.gill], 'rgba(150,72,10,0.7)', 0.6);
    });
    stroke(ctx, B.top.slice(0, -1), GOLD_EDGE, 0.6);
    stroke(ctx, [...B.bot.slice(1), B.top[0]], GOLD_EDGE, 0.6);
    // 小さな 口: はな先の みじかい、すこし 下がる 線だけ（はしを 上げると 人が わらった ように 見える）
    shape(ctx, [[-64, 2.6, 1], [-61.8, 3.6], [-59.4, 4.9, 1], [-61.4, 5], [-63.7, 5.2, 1]], '#8a4410', null);
    disc(ctx, -59.4, -0.8, 0.55, 'rgba(120,54,8,0.75)');
    // 手前の ふくろと 目
    bubble(ctx, -39.6, 16.6, 16.2, 58, 18, [[-40, -2.4, 19, 14]]);
    haze(ctx, -41, -1.6, 13, 5.4, '243,160,46', 0.85); // 目の 下の ひふが そのまま ふくろに なる（さかいを のこすと 風船を のせた ように 見える）
    haze(ctx, -41, 0.4, 9, 5, '243,160,46', 0.5);
    skyEye(ctx, -42.4, -8, 5.1, 4);
    // おびれ（手前の 1くみ。上と 下に 2つに 分かれて ひろがる）
    softFin(ctx, { base: [[43.6, -5.4], [47, -2], [48, 1.4]], tip: [[76, -20], [83, -10], [72, 2.6]], front: [[43.6, -5.4], [50, -5], [62, -12.4], [76, -20]], back: [[48, 1.4], [60, 2], [72, 2.6]] }, { stops: near, edge: GOLD_EDGE, ray: GOLD_RAY, n: 12, seed: 59, root: true, light: lite });
    softFin(ctx, { base: [[48, 1.4], [47, 5], [43.6, 8.8]], tip: [[73, 3.6], [80, 21], [67, 36]], front: [[48, 1.4], [60, 2], [73, 3.6]], back: [[43.6, 8.8], [49, 10], [57, 23], [67, 36]] }, { stops: near, edge: GOLD_EDGE, ray: GOLD_RAY, n: 14, seed: 60, root: true, light: lite });
    // 手前の しりびれ・はらびれ・むなびれ
    const low = ['rgba(252,214,150,0)', '#f7c680', '#fbdcae', '#fff2df'];
    softFin(ctx, { base: [[22, 22.4], [28, 19], [33, 15]], tip: [[33, 38], [39.6, 34.6], [42, 25]], front: [[22, 22.4], [26, 32], [33, 38]], back: [[33, 15], [38.6, 19], [42, 25]] }, { stops: low, edge: GOLD_EDGE, ray: GOLD_RAY, n: 8, seed: 61, light: lite });
    softFin(ctx, { base: [[-11, 25.6], [-5, 27.4], [1, 27.6]], tip: [[-1, 46], [6, 45], [10, 37]], front: [[-11, 25.6], [-7, 37.6], [-1, 46]], back: [[1, 27.6], [7, 31], [10, 37]] }, { stops: low, edge: GOLD_EDGE, ray: GOLD_RAY, n: 8, seed: 62, light: lite });
    softFin(ctx, { base: [[-24.6, 7], [-23.4, 10], [-24.8, 13.6]], tip: [[-4, 11], [-2.6, 17], [-7, 22]], front: [[-24.6, 7], [-15, 7], [-4, 11]], back: [[-24.8, 13.6], [-17, 19.4], [-7, 22]] }, { stops: ['#f2a640', '#f6be74', '#fbdcae', '#fff2df'], edge: GOLD_EDGE, ray: GOLD_RAY, n: 9, seed: 63, light: lite });
  },
};

// 2まいめ: うえから。からだを ゆるく まげて およぐ ところ（デメキンの まっすぐな うえからの 絵と 分ける）。
// ふくろは あたまの 左右に 1つずつ。目は あいだで こちら（うえ）を むく
const BUB_TOP = (() => {
  // 太さは なめらかに つなぐ（点ごとに まっすぐ つなぐと りんかくに かどが できる）
  const w = resample([[0, 13], [0.3, 17.4], [0.7, 20.8], [1.2, 23.4], [2, 26.6], [3, 30.6], [4, 33.8], [5, 35], [6, 32.4], [7, 27], [8, 20], [9, 13.4], [10, 9.4], [11, 8.4]], 40).map((p) => p[1]);
  const S = snake([[-38.6, 5.6], [-33, 3.4], [-25, 0.6], [-9, -1.6], [8, -1], [24, 2.4], [37, 7.4], [48, 13.6]], w, 60);
  // 口さきを まるく とじる（あたまは 口へ むかって ほそく なる。ふとい ままだと ソーセージに 見える）
  const [a, b, c, d] = [S.up[0], S.down[0], S.c[0], S.c[1]];
  const l = Math.hypot(c[0] - d[0], c[1] - d[1]);
  const nose = [150, 120, 90, 60, 30].map((g) => {
    const [cs, sn] = [Math.cos((g * PI) / 180), Math.sin((g * PI) / 180)];
    return [mix(a[0], b[0], 0.5 + cs / 2) + ((c[0] - d[0]) / l) * sn * 6.6, mix(a[1], b[1], 0.5 + cs / 2) + ((c[1] - d[1]) / l) * sn * 6.6];
  });
  return { ...S, nose, outline: [...nose, ...S.down, ...S.up.slice().reverse()] };
})();
const bubbleAbove = {
  box: [-53, -40, 92, 54],
  draw(ctx) {
    const S = BUB_TOP;
    const lite = 'rgba(255,255,255,0.42)';
    const at = (i, k) => mixP(S.up[i], S.down[i], (k + 1) / 2); // k = -1 が 上がわ、1 が 下がわ
    const out = (i, d) => { // せなかの 線から よこへ d はなれた 点
      const [a, b] = [S.up[i], S.down[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [S.c[i][0] + ((b[0] - a[0]) / l) * d, S.c[i][1] + ((b[1] - a[1]) / l) * d];
    };
    // むなびれ・はらびれ（からだの 下から よこへ。つけねは ひろく からだの 下へ 入れる）
    const wing = (i, j, side, tips, seed) => {
      const [p, q] = [at(i, side * 0.75), at(j, side * 0.75)];
      const bow = (a, b, k) => { const m = mixP(a, b, 0.5); return [m[0] + k, m[1]]; };
      softFin(ctx, { base: [p, mixP(p, q, 0.5), q], tip: tips, front: [p, bow(p, tips[0], -2), tips[0]], back: [q, bow(q, tips[tips.length - 1], 1), tips[tips.length - 1]] }, { stops: ['#e08c24', '#f0b05a', '#f8d09a', '#fdeacc'], edge: GOLD_EDGE, ray: GOLD_RAY, n: 10, seed, light: lite });
    };
    wing(20, 26, -1, [[4, -31], [11, -30], [15, -25], [14, -19]], 71); // うしろへ ねかせる（よこへ ひろげると つばさに 見える）
    wing(20, 26, 1, [[8, 29], [15, 27.6], [18, 22.6], [16, 17]], 72);
    // はらびれは むなびれの 半分ほど。からだの 下へ もぐり、うしろへ むく（同じ 大きさで よこへ 出すと むしの はねに 見える）
    wing(34, 39, -1, [out(42, -18), out(45, -17.4), out(47, -14.4), out(47, -9)], 73);
    wing(34, 39, 1, [out(41, 18), out(44, 18), out(47, 15), out(47, 9)], 74);
    // おびれ: 左右に 2つずつ、4つの ふさに 分かれて ひろがる（からだの まがりに つづいて 下へ ながれる）
    const root = [43, 10.6];
    const lobe = (a0, a1, len, seed, front, [f, k], notch = 0.86) => {
      const P = (deg, r) => [root[0] + Math.cos((deg * PI) / 180) * r, root[1] + Math.sin((deg * PI) / 180) * r];
      const m = (a0 + a1) / 2;
      const w = (a1 - a0) / 2;
      softFin(ctx, {
        base: [f, mixP(mixP(f, k, 0.5), root, 0.5), k],
        tip: [P(a0, len * 0.94), P(m - w * 0.5, len), P(m + w * 0.4, len * 0.99), P(a1, len * notch)],
        front: [f, P(a0 - 5, len * 0.45), P(a0, len * 0.94)],
        back: [k, P(a1 + 4, len * 0.45), P(a1, len * notch)],
      }, { stops: front ? ['rgba(236,150,44,0)', '#f0a440', '#f6be74', '#fbdcae', '#fff2df'] : ['#d98624', '#e8a650', '#f2c890', '#fae6ca'], edge: GOLD_EDGE, ray: GOLD_RAY, n: 12, seed, root: true, light: lite });
    };
    // つけね: 上の くみは からだの 上の ふちから、下の くみは 下の ふちから（どちらも まんなかで であう）
    const [upR, dnR, midR] = [S.up[54], S.down[54], S.c[58]];
    lobe(-19, 16, 45, 75, false, [upR, midR]);
    lobe(48, 82, 41, 76, false, [midR, dnR], 0.92);

    // ふくろ（左右 同じ 大きさ）: あたまの 下から よこへ ひろく はみだす。先に 描いて、あたまを 上に かさねる
    bubble(ctx, ...out(7, -21.6), 16, 81);
    bubble(ctx, ...out(7, 21.6), 16, 82);

    const body = S.outline;
    shape(ctx, body, rgrad(ctx, -14, -6, 62, ['#fcc054', '#f6a830', '#ec901c', '#dc7a10']), null);
    within(ctx, body, () => {
      const g = skin(S.up.slice(9), S.down.slice(9), 0.75);
      const mid = Array.from({ length: 14 }, (_, i) => g(0.04 + (i / 13) * 0.92, 0.42));
      for (let i = 1; i <= 10; i++) stroke(ctx, mid, 'rgba(255,240,190,0.055)', i * 1.5);
      fadeScales(ctx, g, 27, 12, 0.06, 83, true);
      rimShade(ctx, null, 8, 0.3, '150,60,0', 16, [S.up, S.down]);
      // あたま（うろこの ない なめらかな 面。うしろの ふちは えらぶた）
      const gill = [at(12, -1), at(15, -0.5), at(16, 0), at(15, 0.5), at(12, 1)];
      // 色は からだから つづけ、うろこだけを なめらかに 消す。えらぶたは 左右の わきの 短い 弧 2本（ぐるりと 線で かこむと、いたを のせた 頭に 見える）
      const head = [...S.nose.slice().reverse(), ...S.up.slice(0, 12), ...gill, ...S.down.slice(0, 12).reverse()];
      for (let i = 0; i < 6; i++) shape(ctx, head.map(([x, y]) => [x + 2 - i * 0.9, y]), rgrad(ctx, -34, 4, 26, ['rgba(252,190,86,0.36)', 'rgba(246,170,52,0.36)', 'rgba(236,146,32,0.36)']), null);
      for (const g of [gill.slice(0, 3), gill.slice(2).reverse()]) thread(ctx, [g[0], g[1], mixP(g[1], g[2], 0.6)], [0.7, 0.9, 0.1], 'rgba(150,72,10,0.55)');
    });
    stroke(ctx, [...S.down.slice(0, 56).reverse(), ...S.nose.slice().reverse(), ...S.up.slice(0, 56)], GOLD_EDGE, 0.6);
    lobe(-9, 28, 47, 77, true, [upR, midR]);
    lobe(36, 72, 45, 78, true, [midR, dnR]);
    // はなの あな 2つ。口は うえからは 見えないので 描かない（線を 引くと アヒルの くちばしに 見える）
    for (const d of [-3.6, 3.6]) { const [x, y] = out(2, d); disc(ctx, x, y, 0.6, 'rgba(120,54,8,0.75)'); }
    // あたまの わきの ひふが そのまま ふくろに なる: りんかくの 線を けして 色を とかす（線が のこると、あたまの 下に 玉を はさんだ ように 見える）
    for (const sd of [-1, 1]) {
      const c = out(7, 21.6 * sd);
      within(ctx, ell(...c, 15.6, 15.6, 28), () => {
        const [x, y] = out(8, 13 * sd);
        for (let i = 0; i < 2; i++) haze(ctx, x, y, 14, 9, '246,170,54', 0.85);
      });
    }
    // あいだで うえを むく 目（ふくろと あたまの さかいに のる）
    for (const d of [-11.6, 11.6]) {
      const [x, y] = out(8, d);
      disc(ctx, x, y, 3.9, rgrad(ctx, x - 1, y - 1.2, 4.6, ['#f6d878', '#e4ae42', '#a8661c']), '#5a3208', 0.5);
      disc(ctx, x, y, 2.4, '#14100c', 'rgba(255,232,160,0.7)', 0.35);
      disc(ctx, x - 0.8, y - 0.9, 0.55, 'rgba(255,255,255,0.92)');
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
    { e: [24, 20, 27, 24.6, 0.25] }, // しり（いちばん 高く まるい）
    { e: [3, 5, 27, 18.4, 0.62], k: 10 }, // せなか
    { e: [-13, 0, 15, 18, 0.3], k: 9 }, // むね
    { c: [-14, -9, 13, -27, -23, 10.6], k: 9 }, // くび
    { e: [-36, -28, 13.4, 10, -0.06], k: 6 }, // あたま
    { p: [[-36, -36.8], [-46, -36], [-55, -34.6], [-60.4, -33.2], [-62, -29], [-62, -22], [-60.4, -18], [-50, -16.6], [-40, -17]], k: 3 }, // 四角い はなさき（はなすじは 高く、まえは たてに まっすぐ。まっすぐ とがらせると クマや モグラに 見える）
    { c: [-49.4, -14.6, 4, -40, -13.4, 7], k: 5 }, // 下あご
    { c: [-38, -11, 7, -24, 4, 12], k: 6 }, // のどから むねの ふさふさ（あけると、あごと うでの あいだに 白い あなが できる）
    { e: [10, 36, 16, 9.4, 0.1], k: 6 }, // すわった ももの 下
  ],
  arm: [[-14, 1], [-25, 13], [-38, 8.8], [-45.4, 3.4]],
  farArm: [[-24, -4, 7], [-33, 8, 4.6], [-45, 3, 3.2], [-52, -2.6, 2.8]],
  tail: [[40, 30], [53, 42], [70, 47.4], [88, 46.4], [104, 39.6], [115, 28.4], [120, 15]], // からだの 2/3 ほど。長く ほそい ねずみの しっぽを はっきり 見せる（みじかいと ビーバーに 見える）
};
// 毛の むき: はな → せなか → しりへ ながれ、おなかは 下へ
const nutFlow = (x, y) => (x < -26 && y < -12 ? 0.25 + (y + 28) * 0.02 : 0.55 + clamp((x + 20) / 66) * 0.85 + clamp((y - 6) / 40) * 0.25);

// 1本の 足の ゆび: つけねが 太く、先は ほそい つめ
function nutToe(ctx, a, b, w, bend = 0, nail = 1) {
  const m = [mix(a[0], b[0], 0.55) + bend * 0.3, mix(a[1], b[1], 0.55) + bend];
  const t = snake([a, m, b], [w, w * 0.9, w * 0.66], 12);
  shape(ctx, t.outline, lgrad(ctx, a[0], a[1] - w, a[0], a[1] + w, ['#8b7168', '#6b544c', '#4c3a34']), '#33241f', 0.35);
  const l = Math.hypot(b[0] - m[0], b[1] - m[1]) || 1;
  thread(ctx, [b, [b[0] + ((b[0] - m[0]) / l) * 1.6 * nail, b[1] + ((b[1] - m[1]) / l) * 1.6 * nail + 0.4 * nail], [b[0] + ((b[0] - m[0]) / l) * 2.9 * nail, b[1] + ((b[1] - m[1]) / l) * 2.9 * nail + 1.1 * nail]], [w * 0.55, w * 0.42, 0.1], '#2b1f1a', 8);
}

const nutria = {
  group: 'freshRodent', level: 2, similar: ['baikalSeal', 'riverDolphin'],
  box: [-91, -51, 122, 54],
  draw(ctx) {
    const edge = '#2c1a0e';
    const hair = ['rgba(236,190,130,0.42)', 'rgba(38,20,8,0.42)', 'rgba(150,96,50,0.5)'];
    shape(ctx, ell(8, 47.6, 46, 3.6, 20), 'rgba(90,72,52,0.09)');
    // むこうの うしろ足と うで
    // むこうの うしろ足も ゆびと みずかきまで 見せる（手前より すこし 前・くらい 色）
    shape(ctx, [[-8, 33], [-17, 32.6], [-25, 32.6], [-26, 34.4], [-28.4, 36], [-27, 38.2], [-26.6, 40.4], [-18, 41.4], [-6, 41]], lgrad(ctx, -38, 31, -10, 40, ['#a88c7e', '#8a6e62', '#5e463c']), '#3c2c26', 0.4);
    for (const [a, b] of [[[-12, 34.4], [-26.4, 32]], [[-12, 37], [-29.6, 36]], [[-12, 39.4], [-28, 40.8]]]) nutToe(ctx, a, b, 2.6, -0.6, 0.8);
    const farCuff = blob([{ c: [6, 34, 9, -11, 37, 4.4] }]);
    shape(ctx, farCuff, hgrad(ctx, -15, 4, ['#54402f', '#4a3018', '#38220f']), edge, 0.35);
    furFlow(ctx, farCuff, 50, 3.4, 2.7, hair[1], 1821, 0.4);
    furFlow(ctx, farCuff, 22, 3.4, 2.7, 'rgba(190,140,86,0.4)', 1822, 0.34);
    const far = blob(chain(NUT.farArm, 3));
    shape(ctx, far, lgrad(ctx, -26, -8, -44, 6, ['#4e3018', '#5a3a22', '#54402f']), edge, 0.5);
    furFlow(ctx, far, 60, 2.6, 2.4, hair[1], 1801, 0.32);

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
    const body = blob(NUT.body, { k: 5 });
    shape(ctx, body, rgrad(ctx, -6, -26, 88, ['#a2703c', '#87582c', '#6b431f', '#4c2d14', '#3c2210']), null);
    within(ctx, body, () => {
      // のど・むね・おなかは あかるい ちゃいろ
      haze(ctx, -24, 4, 17, 22, '196,150,98', 0.5);
      haze(ctx, -10, 28, 20, 14, '176,128,80', 0.4);
      haze(ctx, 6, -12, 30, 9, '210,150,86', 0.32); // せなかの 光
      haze(ctx, 28, 12, 19, 17, '196,132,72', 0.36); // ももの まるみ
      // ももの 前の かげ: まるい ぼかしを ならべ、両はしへ むかって きえる（線で 引くと からだの まんなかで 切れて 見える）
      resample([[2, 40], [-3, 28], [0, 16], [8, 6], [19, 0], [30, -3]], 22).forEach(([x, y], i) => haze(ctx, x, y, 5.4, 5, '30,15,6', 0.17 * Math.sin((i / 21) * PI)));
      haze(ctx, 14, 20, 13, 15, '206,146,84', 0.26);
    });
    furFlow(ctx, body, 380, 5, nutFlow, hair[1], 1805, 0.42, 0.5);
    furFlow(ctx, body, 300, 5.4, nutFlow, hair[0], 1806, 0.36, 0.5);
    furFlow(ctx, body, 210, 6, nutFlow, hair[2], 1807, 0.5, 0.5);
    within(ctx, body, () => rimShade(ctx, body, 9, 0.3, '26,12,4', 12));
    shape(ctx, body, null, edge, 0.5);
    // りんかくから はみだす 毛: からだの 内がわから 生え、毛の むきへ ねかせて ふちを 15〜30度で こえる。3〜5本の たばで、長さは ふぞろい
    // （1本ずつ よこへ 出すと はりが ささった ように 見える）
    const r = seeded(1809);
    const ringB = resample([...body, body[0]], 200);
    const area = ringB.reduce((q, [x, y], i) => { const [u, v] = ringB[(i + 1) % 200]; return q + x * v - u * y; }, 0);
    for (let i = 0; i < 199; i += 2 + Math.floor(r() * 2)) {
      const [x, y] = ringB[i];
      const chest = x < -17 && x > -37 && y > -10 && y < 14; // のどと むねは みじかい 毛が 下へ ねる
      if ((x < -20 && !chest) || (y > 33 && x < 26)) continue; // あたまと、じめんに ついた 下がわには 出さない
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
        thread(ctx, [p, [p[0] + d[0] * len * 0.5 + nx * 0.12, p[1] + d[1] * len * 0.5 + ny * 0.12], [p[0] + d[0] * len, p[1] + d[1] * len]], [0.5, 0.4, 0.06], 'rgba(70,42,20,0.85)', 5);
      }
    }

    // みみ（小さく まるい）
    const ear = [[-30.6, -35.4], [-31, -40], [-28, -43], [-24.4, -41.6], [-23.4, -37.4], [-25.6, -34]];
    shape(ctx, ear, lgrad(ctx, -31, -42, -24, -35, ['#7c5230', '#553418', '#3c2210']), edge, 0.45);
    shape(ctx, [[-29.4, -36.4], [-29.6, -39.6], [-27.6, -41.2], [-25.8, -39.6], [-26.4, -36.6]], 'rgba(40,22,12,0.75)', null);

    // 白い 口もと: はなの 下から あごまで。ふちは みじかい 毛で ぼかす
    const white = [[-63, -29], [-58, -31], [-53, -29.6], [-49.4, -25.4], [-47, -20.6], [-43.6, -16.4], [-41.4, -11.6], [-47, -9], [-55, -10], [-63, -15]];
    within(ctx, body, () => {
      for (let i = 0; i < 6; i++) shape(ctx, white.map(([x, y]) => [mix(-55, x, 1.12 - i * 0.035), mix(-20, y, 1.12 - i * 0.035)]), 'rgba(246,240,228,0.42)', null);
      furFlow(ctx, white.map(([x, y]) => [mix(-55, x, 1.16), mix(-20, y, 1.16)]), 110, 2.6, 0.5, 'rgba(255,253,246,0.8)', 1811, 0.36, 0.9);
      furFlow(ctx, white, 60, 2, 0.5, 'rgba(150,128,104,0.4)', 1812, 0.28, 0.8);
      haze(ctx, -54.6, -21, 7, 3.4, '120,96,76', 0.24); // ひげの つけねの ふくらみ: 下の かげと 上の 光
      haze(ctx, -56, -25, 5.6, 3.6, '255,255,252', 0.75);
    });
    // 口（よこへ ひらく みじかい 線）と、はな
    thread(ctx, [[-61, -19.6], [-56, -17.6], [-52, -17.2], [-50, -17.4]], [0.5, 1, 0.8, 0.1], 'rgba(52,30,18,0.85)');
    // はなは 小さく よこに ひろい こげちゃ（まっくろの まるい 玉だと クマの 子に 見える）
    shape(ctx, [[-62.6, -30.2], [-61.2, -32.4], [-58.4, -32.6], [-57, -31], [-58.4, -29.4], [-61.4, -28.9]], rgrad(ctx, -60.4, -31.8, 4.2, ['#7c6256', '#553e34', '#3c2a22']), 'rgba(40,24,16,0.8)', 0.3);
    thread(ctx, [[-60.6, -30.2], [-59.7, -29.9], [-58.7, -30.6]], [0.2, 0.7, 0.2], '#1a0f0a');
    thread(ctx, [[-61.6, -28.9], [-61.4, -25], [-61, -20]], [0.4, 0.35, 0.4], 'rgba(90,64,50,0.6)');
    // 目: 小さく くろく、あたまの 高い 所
    haze(ctx, -42.6, -32, 4.4, 3.4, '40,20,8', 0.4);
    mEye(ctx, -42.6, -32, 1.9, { iris: '#22140c', pr: 0.7, ring: 'rgba(14,8,4,0.95)' });
    stroke(ctx, [[-45.2, -32.4], [-43.4, -34.4], [-40.8, -33.8]], 'rgba(214,168,116,0.5)', 0.5);

    // アシの くき: 両手で もち、先は まえばの 下。はっぱは 上で わかれる
    const stem = snake([[-38, 17.6], [-47.6, 3.4], [-60, -9.4], [-74, -26.4], [-83, -41.4]], [3.4, 3.4, 3.2, 2.8, 1.6], 30);
    const leaf = (pts, w) => {
      const L = snake(pts, [w * 0.5, w, w * 0.8, w * 0.4, 0.1], 24);
      shape(ctx, L.outline, lgrad(ctx, pts[0][0], pts[0][1], pts[4][0], pts[4][1], ['#4f8a34', '#6fae48', '#8cc060']), '#2f5a20', 0.4);
      lines(ctx, [L.c.slice(1, 22)], 'rgba(222,240,170,0.55)', 0.4);
    };
    leaf([[-69.6, -21.4], [-77, -21], [-83.4, -16.6], [-87, -9], [-87.6, 0]], 4);
    leaf([[-77, -31.4], [-74.4, -40], [-69.4, -45.6], [-62.4, -48], [-55.4, -47]], 3.6);
    shape(ctx, stem.outline, hgrad(ctx, -80, -36, ['#8cc060', '#6ca646', '#4e8632']), '#2f5a20', 0.45);
    lines(ctx, [stem.c.map(([x, y]) => [x - 0.5, y - 0.4])], 'rgba(228,244,180,0.6)', 0.6);
    for (const i of [7, 17, 23]) lines(ctx, [[stem.up[i], stem.down[i]]], 'rgba(40,80,24,0.7)', 0.6);

    // まえば: 上の 2本が 長く、くきに かかる。下の 2本は 先だけ
    const tone = lgrad(ctx, -60, -20, -56, -8, ['#ec9438', '#dc7a20', '#b85c14']);
    shape(ctx, [[-60, -18.6], [-52, -18.4], [-47.6, -17.4], [-49.4, -13.4], [-53, -10.6], [-59.4, -10.4]], hgrad(ctx, -60, -48, ['#7c5e4e', '#c9b6a4', '#f0e8dc']), null); // はの うしろ（くちびるの かげ。くらく ぬると 大きく 口を あけて わらった ように 見える）
    // 下の 2本は 下くちびるの まんなかから まっすぐ 上へ。上の はの うらに 先だけ 見える（よこへ 出すと 折れた はや にんじんに 見える）
    shape(ctx, [[-59, -10.6, 1], [-58.8, -12.8, 1], [-56.6, -12.8, 1], [-56.4, -10.6, 1]], '#c06a22', 'rgba(124,54,6,0.8)', 0.3);
    lines(ctx, [[[-57.7, -12.6], [-57.7, -10.8]]], 'rgba(124,54,6,0.7)', 0.35);
    // 上の 2本は くっついて ならび、先は のみの ように まっすぐ。あいだは ほそい 線 1本だけ（はなすと くいに 見える）
    shape(ctx, [[-61.2, -20, 1], [-61.8, -16], [-61.4, -11.8, 1], [-59, -11.2, 1], [-58.8, -11.6, 1], [-56.3, -11.8, 1], [-55.8, -15.6], [-55.4, -20, 1]], tone, '#8a3f08', 0.4);
    thread(ctx, [[-58.3, -19.4], [-58.7, -15.6], [-58.9, -11.4]], [0.3, 0.45, 0.5], 'rgba(124,54,6,0.85)', 8);
    for (const x of [-60.4, -57.4]) thread(ctx, [[x, -18.4], [x - 0.1, -16], [x + 0.1, -13.8]], [0.2, 0.9, 0.2], 'rgba(255,224,164,0.75)', 6);
    // 下くちびる: はの つけねを うける 白い 毛
    shape(ctx, [[-60, -10.8], [-57, -11.6], [-53, -11.4], [-50, -13], [-48, -10], [-52, -7.4], [-57, -7.8]], '#efe7da', null);
    thread(ctx, [[-60, -10.6], [-57, -11.5], [-53, -11.3], [-50.4, -13]], [0.4, 0.7, 0.7, 0.1], 'rgba(82,56,40,0.7)');

    // 上くちびる（白い 毛）が はの つけねに かぶさる
    const lip = [[-62.2, -22.6], [-58, -23.6], [-53, -22.6], [-50, -18.6], [-52.4, -17.2], [-55.4, -17.8], [-59, -18.2], [-61.6, -19]];
    shape(ctx, lip, '#f6f0e6', null);
    thread(ctx, [[-61.8, -19.6], [-59, -18.1], [-55.4, -17.7], [-52.4, -17.1], [-48.6, -17.2]], [0.4, 0.6, 0.6, 0.8, 0.1], 'rgba(82,56,40,0.8)');

    // 手前の うで（こい 毛。先は 毛の 少ない 手）。かたは からだに とけこませる（まるい はしの 線を 引くと ソーセージを はりつけた ように 見える）
    const A = snake(NUT.arm, [15, 12, 8.4, 6.8, 6], 40);
    const arm = [...A.up, ...A.down.slice().reverse()];
    shape(ctx, arm, lgrad(ctx, -15, -2, -40, 9, ['rgba(112,70,34,0)', 'rgba(112,70,34,0.1)', '#6b4426', '#624029', '#5c463a']), null);
    const furry = [...A.up.slice(9), ...A.down.slice(9).reverse()]; // 毛は ひじから 先だけ（かたまで かさねると 四角い つぎはぎに 見える）
    const armFlow = (x) => (x > -24 ? 2.1 : 3.5);
    furFlow(ctx, furry, 84, 3.6, armFlow, hair[1], 1815, 0.36);
    furFlow(ctx, furry, 60, 3.6, armFlow, hair[0], 1816, 0.32);
    // うでの 下がわの かげと、上がわの ひじの おりめ
    const [lo, hi] = [A.up, A.down].map((l) => l.slice(6)).sort((a, b) => b[10][1] - a[10][1]);
    within(ctx, arm, () => lo.filter((_, i) => i % 2 === 0).forEach(([x, y], i, l) => haze(ctx, x, y, 4.4, 4.4, '26,12,4', 0.3 * clamp(i / 5) * clamp((l.length - i) / 3)))); // かたの がわは すっと きえる
    thread(ctx, lo.filter((_, i) => i % 3 === 0), [0.1, 0.6, 0.6, 0.6], edge, 24);
    thread(ctx, hi.slice(17).filter((_, i) => i % 3 === 0), [0.1, 0.6, 0.6], edge, 20);
    // ゆび（くきを にぎる）
    for (const [a, b] of [[[-43.8, 0.4], [-50.2, -1.8]], [[-44.4, 2.6], [-50.8, 1]], [[-44.2, 4.8], [-50, 4]], [[-42.8, 6.6], [-47.6, 6.8]]]) nutToe(ctx, a, b, 2.3, -1.1, 0.6);
    for (const [a, b] of [[[-50.4, -5.4], [-56.6, -6]], [[-51, -3.4], [-56.4, -3.2]]]) nutToe(ctx, a, b, 2, -0.8, 0.6);

    // 手前の うしろ足: 大きく、ゆびの あいだに みずかき（内がわの 4本。いちばん 外の 1本は はなれる）
    const toes = [[-17.6, 39.6], [-21, 44], [-17.6, 48.8], [-9, 51.8]]; // ゆびは みじかめに、あいだを みずかきで ふさぐ（長く ひろげると とりや カエルの 足に 見える）
    const heel = [[-1, 40.6], [-1.6, 42.6], [-0.6, 44.6], [2.6, 46]];
    const web = [[8, 38.6]];
    toes.forEach(([x, y], i) => {
      web.push([mix(heel[i][0], x, 0.96), mix(heel[i][1], y, 0.96)]);
      if (i < 3) web.push([mix(mix(heel[i][0], x, 0.86), mix(heel[i + 1][0], toes[i + 1][0], 0.86), 0.5), mix(mix(heel[i][1], y, 0.86), mix(heel[i + 1][1], toes[i + 1][1], 0.86), 0.5)]);
    });
    web.push([12, 48], [16, 42]);
    shape(ctx, web, lgrad(ctx, -20, 40, 10, 48, ['#dcc0b2', '#c2a294', '#8a6c60']), '#4c3a34', 0.45);
    nutToe(ctx, [10, 46], [0, 52], 2.6, 0.8, 0.8);
    toes.forEach((t, i) => nutToe(ctx, heel[i], t, 2.7, -0.7 + i * 0.45, 0.8));
    // 足くびの 毛（からだの 毛から つづいて、ゆびの つけねに かかる）
    const cuff = [[22, 38], [15, 35.4], [7, 35], [-2, 38], [-5, 41.6], [-3, 45], [4, 47.4], [13, 47.4], [20, 44.6], [25, 41.4]];
    shape(ctx, cuff, hgrad(ctx, -5, 24, ['#5a3f2c', '#61411f', 'rgba(92,58,28,0.7)', 'rgba(92,58,28,0)']), null);
    furFlow(ctx, cuff, 80, 4, 2.7, hair[1], 1819, 0.4);
    furFlow(ctx, cuff, 44, 4, 2.7, hair[0], 1820, 0.36);
    lines(ctx, Array.from({ length: 13 }, (_, i) => { const y = 37.6 + i * 0.75; const x = -2.6 - Math.sin((i / 12) * PI) * 2.6; return [[x + 3, y - 0.6], [x - 1.6 - (i % 3) * 0.7, y + 0.6]]; }), 'rgba(62,38,20,0.85)', 0.5, false);

    // 白くて 長い ひげ（こい 毛の ほおと くびの 上へ 流す。前の 数本は 白い 地に 出るので うすい はい色）
    const root = (i) => [-56 + i * 1.1, -25.4 + (i % 3) * 1.5];
    for (const [i, x, y, c] of [[0, -34, -27, 6], [1, -29, -20, 6], [2, -25, -13, 5], [3, -27, -6, 4], [4, -31, -1, 3], [5, -22, -17, 5], [6, -36, -9, 3]]) {
      const a = root(i);
      thread(ctx, [a, [mix(a[0], x, 0.5), mix(a[1], y, 0.5) - c * 0.45], [x, y]], [0.62, 0.5, 0.12], 'rgba(255,255,250,0.96)', 14);
    }
    for (const [x, y] of [[-72, -24], [-70.6, -18], [-68.6, -33]]) thread(ctx, [[-59.6, -25], [mix(-59.6, x, 0.55), mix(-25, y, 0.5) - 1], [x, y]], [0.45, 0.36, 0.1], 'rgba(150,142,134,0.8)', 12);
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
  box: [-101, -107, 112, 87],
  draw(ctx) {
    const edge = '#1c120c';
    const leg = ['#8a6a50', '#5e432f', '#35241a'];
    const M = AKA;
    crabShade(ctx, M);

    // あるく あし 4つい。もも（いちばん 長く ひろい）＞ すね ＞ つめ ＞ ひざ。左右は 角度を すこしずつ 変える（鏡の ように そろえない）
    const rnd = seeded(1851);
    const legs = [
      [[[24, 20], [51, 40], [58.6, 47], [65, 62], [60, 77]], [11.8, 8, 6.8, 4.2]],
      [[[30, 9], [70, 19], [80.6, 24.6], [93, 45], [91, 67]], [13.6, 8.8, 7.4, 4.4]],
      [[[31, -3], [74, -10], [86, -9], [104, 6], [111, 24]], [13.6, 8.8, 7.4, 4.4]],
      [[[28, -14], [60, -34], [71, -38], [91, -34], [104, -21]], [11.8, 8, 6.8, 4.2]],
      [[[-24, 20], [-39, 37], [-43, 44], [-49, 57], [-45, 68]], [11.8, 8, 6.8, 4.2]],
      [[[-30, 9], [-60, 21], [-69, 26], [-78, 41], [-75, 55]], [13.6, 8.8, 7.4, 4.4]],
      [[[-31, -3], [-69, -6], [-80, -4.6], [-93, 8], [-94, 22]], [13.6, 8.8, 7.4, 4.4]],
      [[[-28, -14], [-60, -29], [-71, -31.4], [-89, -25], [-97, -13]], [11.8, 8, 6.8, 4.2]],
    ];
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
      crabPart(ctx, M(J[0]), M(J[1]), 12, 13.4, 13, ['#b06a4a', '#8e3424', '#4e1a14'], edge);
      redClaw(ctx, F, 1, edge, open);
      crabPart(ctx, M(J[1]), mixP(M(J[2]), F([3, 0]), 0.72), 12.4, 14, 11, armTone, edge);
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
  shape(ctx, shell, rgrad(ctx, lx, ly, 62, ['#86705c', '#62503f', '#46372c', '#2e231c', '#241a15']), null);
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
    // わらった 口の ような みぞ: 左右 1本ずつの あさい みぞを、まんなかの うすい みぞが つなぐ。こい 赤ちゃいろで（あかるい 赤だと きりきずに 見える）＋ 下がわの ほそい 光
    // （まっくろな 1本の 弧に すると 印刷した にこにこマークに 見える）
    const smile = (pts, w, a) => {
      const P = pts.map(M);
      thread(ctx, P.map(([x, y]) => [x + 0.5, y + 1.2]), w.map((v) => v * 0.6), `rgba(206,168,132,${a * 0.36})`, 24);
      for (let i = 1; i <= 7; i++) thread(ctx, P, w.map((v) => v * (0.3 + i * 0.32)), `rgba(44,18,10,${a * 0.13})`, 24);
    };
    smile([[-15, 8], [-8, 11.6], [0, 12.8], [8, 11.7], [15, 8.2]], [0.2, 1, 1.1, 1, 0.2], 0.55);
    smile([[-19.6, 2], [-15.8, 7], [-9.6, 10.8], [-2.6, 12.4]], [0.2, 1.3, 1.4, 0.4], 1);
    smile([[3, 12.5], [9.8, 10.9], [15.8, 7.2], [19.4, 2.6]], [0.4, 1.4, 1.3, 0.2], 1);
        // みぞの 上の 2つの あさい くぼみ（まゆや 目の 線に 見えない ように、ぼけた かげだけ）
    for (const s of [-1, 1]) {
      const [x, y] = M([s * 9.6, -4.4 + s * 0.4]);
      haze(ctx, x, y, 5, 3, '60,24,12', 0.42);
      haze(ctx, x + 1, y + 2.8, 4, 1.6, '226,190,150', 0.18);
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
function crabShade(ctx, M) {
  const [x, y] = M([0, 4]);
  haze(ctx, x + 5, y + 7, 50, 42, '70,58,44', 0.12);
  for (const p of [[60, 77], [91, 67], [111, 24], [104, -21], [-45, 68], [-75, 55], [-94, 22], [-97, -13]]) { const [a, b] = M(p); haze(ctx, a + 2, b + 2.4, 8, 4, '70,58,44', 0.1); }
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
    // あしは こうらの 上へ もりあげず、よこへ ひろげて 下ろす（高い 弓なりに すると クモに 見える）
    const right = [
      [[[24, -6], [48, -13], [56, -10], [67, 7], [68, 23]], [11.4, 8, 6.8, 4.2]],
      [[[26, 0], [54, -1], [63, 4], [74, 22], [71, 39]], [12.4, 8.6, 7.2, 4.4]],
      [[[22, 6], [47, 13], [55, 20], [60, 36], [55, 50]], [11.6, 8, 6.8, 4]],
    ];
    const left = [
      [[[-24, -6], [-50, -11], [-58, -7], [-67, 9], [-66, 24]], [11.4, 8, 6.8, 4.2]],
      [[[-26, 0], [-56, 2], [-64.6, 7], [-72, 25], [-68, 41]], [12.4, 8.6, 7.2, 4.4]],
      [[[-22, 6], [-46, 15], [-53, 22], [-56, 38], [-50, 52]], [11.6, 8, 6.8, 4]],
    ];
    within(ctx, NIGHT.map(([x, y]) => [x, y + 7]), () => {
      for (const [J, W] of [...right, ...left]) akaLeg(ctx, J, W, leg, edge, rnd);
      // いちばん うしろの あしは からだの むこう（くらい）
      for (const J of [[[16, 14], [37, 25], [42, 32], [43, 47], [37, 59]], [[-16, 14], [-36, 27], [-41, 34], [-40, 49], [-33, 60]]]) akaLeg(ctx, J, [9.4, 6.4, 5.4, 3.4], ['#84695a', '#54402f', '#2c1f1a'], edge, rnd);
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
      crabPart(ctx, elbow, mixP([w[0], w[1] + 1], F([2, 0]), 0.7), 7, 10.4, 7, ['#d65c42', '#b83422', '#7c1c16'], edge);
    }
    // かおの 面（こうらの 前の ふちの 下）: 口を おおう あご足は たてに 長い 四角の いた 2まい（まるくすると はなづらに 見える）
    // こうらの わきは そのまま 下へ まわりこむ（顔の いたを こうらより せまくすると、ヘルメットを かぶった ように 見える）
    const face = sym2([[0, -4], [18, -4], [33.6, -7], [34, -1], [31.4, 5], [25, 9.6], [14, 12], [0, 12.6]]);
    shape(ctx, face, vgrad(ctx, -4, 13, ['#a8703a', '#7c553c', '#523a2c']), edge, 0.55);
    within(ctx, face, () => { for (const s of [-1, 1]) haze(ctx, 33 * s, 0, 12, 12, '40,28,22', 0.7); });
    for (const s of [-1, 1]) {
      const M = (l) => l.map(([x, y, q]) => (q ? [x * s, y, 1] : [x * s, y]));
      shape(ctx, M([[0.5, 2.4, 1], [6.4, 2.4, 1], [7.4, 6.6], [6.2, 11], [3.6, 12, 1], [0.5, 12.2, 1]]), vgrad(ctx, 2, 12, ['#93694b', '#80583f', '#6a4836']), 'rgba(34,18,12,0.5)', 0.3);
      lines(ctx, [M([[3, 2.8], [3.2, 7], [6.6, 7.6]])], 'rgba(34,18,12,0.35)', 0.35);
      for (let i = 0; i < 4; i++) thread(ctx, M([[11 + i * 3.4, 3.8 - i * 0.6], [13 + i * 3, 7.4 - i * 0.8]]), [0.2, 0.5, 0.1], 'rgba(40,20,10,0.5)', 6);
    }
    // こうらの 上の 面（ななめ上から 見るので たてが つまる。四角く、前の ふちが きいろ〜オレンジ）
    const back = sym2([[0, -24], [14, -23.8], [24, -22.6], [29, -19.6], [32, -14], [34.2, -8], [33.8, -5.4], [30, -4.2], [25.4, -2.4], [20.4, -2.2], [16.6, -0.8], [8, 0.2], [0, 0]]); // 前の ふちは ほぼ まっすぐ、かどは まるく
    shape(ctx, back, rgrad(ctx, -10, -18, 44, ['#96806c', '#66523f', '#46362b', '#2c211b']), null);
    within(ctx, back, () => {
      const front = [[-36, -13], [-34, -5], [-25, -2.4], [-16, -0.6], [0, 0], [16, -0.6], [25, -2.4], [34, -5], [36, -13]];
      for (let i = 1; i <= 14; i++) stroke(ctx, front, `rgba(${244 - i},${122 + i * 2},${20 + i},0.13)`, i * 1.05);
      thread(ctx, [[-15, -14], [-11, -17.6], [0, -19.4], [11, -17.6], [15, -14]], [0.2, 0.9, 1, 0.9, 0.2], 'rgba(16,6,2,0.26)');
      sprinkle(ctx, back, 80, 0.35, 'rgba(16,8,4,0.4)', 1905);
      rimShade(ctx, back, 5, 0.3, '10,4,2', 12);
      haze(ctx, -12, -18, 13, 5, '214,226,240', 0.4); // 月の 光
    });
    shape(ctx, back, null, edge, 0.65);
    for (const s of [-1, 1]) {
      shape(ctx, snake([[21.6 * s, -1.4], [22.6 * s, -3.6], [23.2 * s, -5.6]], [5, 4.4, 4.4], 10).outline, lgrad(ctx, 20 * s, 0, 25 * s, -3, ['#8a5c34', '#5a3c2a']), edge, 0.4); // みじかい え（長く たらすと なみだに 見える）
      disc(ctx, 23.2 * s, -6.8, 2.7, '#100a0a', 'rgba(0,0,0,0.85)', 0.3);
      disc(ctx, 23.2 * s - 0.8, -7.8, 0.65, 'rgba(255,255,255,0.85)');
    }
    ctx.restore();

    // 水: からだの 下の 半分を うっすら つつむ。水めんの わ
    within(ctx, NIGHT, () => {
      ctx.fillStyle = vgrad(ctx, WATER_Y, 62, ['rgba(36,86,124,0.2)', 'rgba(24,66,100,0.36)', 'rgba(16,44,70,0.6)']);
      ctx.fillRect(-94, WATER_Y, 188, 44);
      const wave = (x, y, w, h, a) => { thread(ctx, [[x - w, y], [x - w * 0.5, y + h], [x, y + h * 1.3], [x + w * 0.5, y + h], [x + w, y]], [0.1, 0.8, 0.9, 0.8, 0.1], `rgba(206,230,242,${a})`, 16); };
      for (const [x, w] of [[0, 25], [0, 33], [76, 7], [-72, 7], [61, 7], [-57, 7], [42, 6], [-40, 6]]) wave(x, WATER_Y + (w > 20 ? 0.6 : 0), w, w > 20 ? w * 0.12 : 1.4, w > 30 ? 0.34 : 0.6);
      for (let i = 0; i < 12; i++) { const [x, y, w] = [-84 + r() * 168, 26 + r() * 32, 4 + r() * 8]; thread(ctx, [[x - w, y], [x, y + 0.7], [x + w, y]], [0.1, 0.5, 0.1], 'rgba(170,206,226,0.24)', 8); }
      // あかちゃん: たまごの ふさから 下へ ちらばる 小さな ひかる つぶ（ながい しっぽを つけると オタマジャクシに 見えるので、まるい つぶだけ）。
      // たまごの 近くで こく、はなれる ほど まばらに
      const grains = [[], [], []];
      for (let i = 0; i < 250; i++) {
        const t = r() ** 1.5;
        const a = PI * (0.04 + r() * 0.92);
        const [x, y] = [Math.cos(a) * (21 + t * 38) + (r() - 0.5) * 3, 31 + Math.sin(a) * (11 + t * 21) + (r() - 0.5) * 2];
        if (y > 60 || y < WATER_Y + 2) continue;
        grains[Math.floor(r() * 3)].push([x, y]);
      }
      for (const [k, q, a] of [[1.7, 0, 0.16], [1, 0, 0.9]]) // つよく ひからせると ほしや 火花に 見える
        {
        ctx.beginPath();
        grains.forEach((l, i) => { const w = (0.32 + i * 0.13) * k; for (const [x, y] of l) { ctx.moveTo(x + w, y + q); ctx.arc(x, y + q, w, 0, PI * 2); } });
        ctx.fillStyle = `rgba(255,240,206,${a})`;
        ctx.fill();
      }
    });
    shape(ctx, NIGHT, null, 'rgba(16,26,44,0.9)', 0.8);
  },
};

export const SPECIES = { sockeyeSalmon, pearlscale, bubbleEye, nutria, redClawCrab };

export const MARK_POINTS = {
  redClawCrab: [[-70, -14], [17, -2, 1], [30, 13, 1], [17, -28, 1]],
  nutria: [[-59.6, -13], [-50, -21, 1], [101, 41], [-18.6, 45.6]],
  bubbleEye: [[-40, 32], [-58, -11], [4, -15.6, 1], [78, 22]],
  pearlscale: [[10, -37], [12, 6], [70, 8], [-56, 4]],
  sockeyeSalmon: [[30, 0, 1], [-52, -2], [-93.6, 14], [-14, -30]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

pearlscale.alt = { ...pearlClose, marks: [[0, -64, 36, -1], [1, 48, 8, 1]] };
bubbleEye.alt = { ...bubbleAbove, marks: [[0, -40, -22], [2, 2, -4, 1], [3, 74, 24]] };
redClawCrab.alt = { ...redClawMother, marks: [[0, 48, -2, 1], [3, 10, -8.4, 1]] };
sockeyeSalmon.alt = { ...nerkaOcean, marks: [] };
