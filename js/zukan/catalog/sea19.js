// catalog/sea19.js — うみの ずかん画（v0.56.0 で 足した 20種の うち 4種: ウバザメ・トラフザメ・バラクーダ・ヨウジウオ）。きまりは catalog/sea.js の 先頭。
// - 4種とも 写真で 体の 比（あたま・どう・尾・高さ・ひれの 場所）を はかり、その 数で りんかくを 決めた。写真は 形と 色を たしかめた だけで、なぞって いない
// - からだは まっすぐな 紙の 上で 決め、芯の 線（およぐ ときの ゆるい まがり）に そって まげてから 描く。もようも いっしょに まがるので からだに なじむ
// - つけねの ある ひれ（むなびれ）は、からだの うしろに 1まい・からだの 上に「つけねで きえる」1まいを 重ねる（つけねに 線を 引くと はりつけた ように 見える）

import {
  PI, ell, shape, stroke, disc, oval, within, trace, lgrad, rgrad, seeded, bbox, resample, snake,
} from '../draw.js';
import { edgeY, eye } from './sea.js';

// ---------- 部品 ----------

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ease = (t) => { const s = Math.max(0, Math.min(1, t)); return s * s * (3 - 2 * s); };

// 色の ならびの t（0〜1）の ところの 色
function tint(stops, t) {
  const x = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(x);
  return `rgb(${stops[i].map((v, k) => Math.round(lerp(v, stops[i + 1][k], x - i))).join(',')})`;
}

// 芯の 線で まげる: まっすぐな 紙の x（x0〜x1）を 線の 長さに、y を 線からの よこの ずれに うつす
function warp(curve, x0, x1, n = 120) {
  const c = resample(curve, n);
  const dir = c.map((_, j) => { // 芯の むき（前後 2つの 点から）
    const [a, b] = [c[Math.max(0, j - 2)], c[Math.min(n - 1, j + 2)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const at = ([x, y, k]) => {
    const f = ((x - x0) / (x1 - x0)) * (n - 1);
    const i = Math.max(0, Math.min(n - 2, Math.floor(f)));
    const [tx, ty] = mix(dir[i], dir[i + 1], f - i);
    const p = [c[i][0] + (c[i + 1][0] - c[i][0]) * (f - i) - ty * y, c[i][1] + (c[i + 1][1] - c[i][1]) * (f - i) + tx * y];
    return k ? [...p, k] : p;
  };
  const all = (list) => list.map(at);
  all.at = at;
  return all;
}

// せなかの 線 top と おなかの 線 bot の あいだを v = 0（せなか）〜1（おなか）で あらわす
function frame(top, bot, put) {
  const y = (x, v) => lerp(edgeY(top, x), edgeY(bot, x), v);
  const at = (x, v) => put.at([x, y(x, v)]);
  const line = (v, x0, x1, n = 16, dy = 0) => Array.from({ length: n }, (_, i) => { const x = lerp(x0, x1, i / (n - 1)); return put.at([x, y(x, v) + dy]); });
  return { at, line, y };
}

// からだの ぬり: せなかから おなかへ 30だんで 色を かえる（たての グラデーション 1つだと、まがった からだで せなかの 色が ずれる）
function skin(ctx, outline, F, x0, x1, stops, steps = 30) {
  const S = stops.map(rgb);
  within(ctx, outline, () => {
    const floor = F.line(1, x0, x1, 14, 12).reverse(); // おなかの 線より 12 下まで（はらびれも おなかの 色から はじまる）
    shape(ctx, outline, tint(S, 0), null);
    for (let i = 1; i < steps; i++) shape(ctx, [...F.line(i / steps, x0, x1, 18), ...floor], tint(S, (i + 0.5) / steps), null);
  });
}

// ふちへ むかって くらく なる まるみ（だんの 線が 見えない ように 14だん）
function softEdge(ctx, clip, line, wide, dark, color = '0,0,0', n = 14) {
  within(ctx, clip, () => {
    for (let i = 1; i <= n; i++) stroke(ctx, line, `rgba(${color},${dark / n})`, (wide * 2 * i) / n);
  });
}

// ぼんやりした 光や かげの 線
function glow(ctx, line, w, color, alpha, n = 7) {
  for (let k = 1; k <= n; k++) stroke(ctx, line, `rgba(${color},${alpha / n})`, (w * k) / n);
}

// ふちが ぎざぎざの しみの 形 1つ。(x, v) の まわりに よこ l・たて h。from = からだの 座標から 絵の 座標へ
function ragged(from, x, y, l, h, rnd, n = 12, rough = 0.6) {
  const a0 = rnd() * PI;
  return Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * PI * 2;
    const r = 1 - rough / 2 + rnd() * rough;
    return from([x + Math.cos(a) * l * r, y + Math.sin(a) * h * r]);
  });
}

// いくつもの 形を 1回で ぬる（1つずつ ぬると おそい）
function many(ctx, list, color) {
  ctx.beginPath();
  for (const p of list) trace(ctx, p, true);
  ctx.fillStyle = color;
  ctx.fill();
}

// ---------- ウバザメ ----------
// 写真で はかった 比（全長に たいして）: からだの 高さ 1/6.5、むなびれの つけね 19%、せびれの はじまり 33%・てっぺん 45%、はらびれ 50%、
// 2つめの せびれ 72%、せびれの 高さは 体高の 3/4、むなびれの 長さは 体高の 1.1〜1.3ばい。えらの 5本は 全長の 9% の はばに ならび、うなじから のどまで とどく。
// すこし 前から 見た すがたに するので、あたまを 2わり 大きく、ひれの 場所を 5〜6% うしろへ ずらした（おなじ むきの 写真と 同じ）。
// 大きな まるい わの 口を りんかくに 出して、ジンベエザメ（ひらたい あたま・白い 点）・ホホジロザメ（とじた 円すい）と 分ける。
const BK_SKIN = ['#94938a', '#b0aea3', '#a09e93', '#6f6c64', '#625f58', '#5d5b55', '#62615b', '#777770'];
const BK_EDGE = '#33332f';

// せなかの うすい 帯・くろっぽい しみの 列・わきばらの 白っぽい まだら。しみの ふちは 写真の とおり ぎざぎざに する（丸に すると ジンベエザメの 点に 見える）
function baskingCoat(ctx, body, F, put, xs, seed) {
  const rnd = seeded(seed);
  const from = put.at;
  const [x0, x1] = xs;
  within(ctx, body, () => {
    const spot = (n, v0, v1, l, h, rough) => Array.from({ length: n }, (_, i) => {
      const x = lerp(x0, x1, (i + rnd()) / n);
      const small = lerp(1, 0.45, ease((x + 10) / 80)); // 尾の ほうは からだが ほそいので しみも 小さく
      const v = v0 + rnd() * (v1 - v0);
      return ragged(from, x, F.y(x, v), l * (0.5 + rnd() ** 1.5) * small, h * (0.5 + rnd() * 0.8) * small, rnd, 13, rough);
    });
    many(ctx, spot(34, 0.17, 0.27, 2.6, 1.1, 0.9), 'rgba(72,69,62,0.72)');
    many(ctx, spot(20, 0.24, 0.33, 1.6, 0.9, 0.9), 'rgba(72,69,62,0.6)');
    const pale = spot(30, 0.4, 0.78, 2.7, 1.7, 0.6);
    many(ctx, pale, 'rgba(178,176,164,0.42)');
    many(ctx, spot(20, 0.34, 0.62, 3.4, 1.9, 0.7), 'rgba(188,186,174,0.6)');
    many(ctx, spot(40, 0.3, 0.9, 0.9, 0.6, 0.6), 'rgba(196,194,182,0.4)');
    many(ctx, spot(40, 0.3, 0.95, 1.6, 1, 0.8), 'rgba(48,46,42,0.2)');
    // さめはだの こまかい ざらつき
    ctx.beginPath();
    for (let i = 0; i < 420; i++) {
      const x = lerp(x0, x1, rnd());
      const [a, b] = [F.at(x, rnd()), rnd() * 0.5 + 0.3];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(a[0] + b * 0.4, a[1] + b);
    }
    ctx.strokeStyle = 'rgba(30,29,26,0.16)';
    ctx.lineWidth = 0.3;
    ctx.stroke();
  });
}

// えらの きれめ: ひだの 前の ふちが うすく もりあがり、その うしろが くらい みぞ。両はしは ほそく きえる
function gillSlit(ctx, put, pts, w) {
  const taper = (dx, ws) => snake(put(pts.map(([x, y]) => [x + dx, y])), ws, 22).outline;
  for (let k = 1; k <= 7; k++) shape(ctx, taper(w * (0.5 + k * 0.16), [0.1, w * k * 0.32, w * k * 0.36, w * k * 0.32, 0.1]), 'rgba(24,23,20,0.075)', null);
  shape(ctx, taper(-w * 0.75, [0.05, w * 0.55, w * 0.7, w * 0.6, 0.05]), 'rgba(196,194,182,0.5)', null);
  shape(ctx, taper(0, [0.1, w * 0.75, w * 0.95, w * 0.8, 0.1]), 'rgba(27,26,23,0.9)', null);
}

// 手前の むなびれ・はらびれ: うすく まだらな 灰いろの うらがわ。root → tip の むきで つけねが からだへ とける
function baskingFin(ctx, pts, root, tip, seed, { over = false, tone = ['#6d6b63', '#a09e93', '#b3b1a5', '#9a988d'], fade = 0.3 } = {}) {
  if (!over) {
    shape(ctx, pts, lgrad(ctx, ...root, ...tip, tone), null);
    return;
  }
  const [r, g, b] = rgb(tone[1]);
  shape(ctx, pts, lgrad(ctx, ...root, ...mix(root, tip, fade), [`rgba(${r},${g},${b},0)`, `rgba(${r},${g},${b},1)`]), null);
  within(ctx, pts, () => {
    shape(ctx, pts, lgrad(ctx, ...mix(root, tip, fade * 0.7), ...tip, [`rgba(${rgb(tone[2])},0)`, tone[2], tone[2], tone[3]]), null);
    const rnd = seeded(seed);
    const [x0, y0, x1, y1] = bbox(pts);
    const list = Array.from({ length: 26 }, () => ragged((p) => p, lerp(x0, x1, rnd()), lerp(y0, y1, 0.25 + rnd() * 0.75), 1 + rnd() * 2, 0.8 + rnd() * 1.5, rnd, 11, 0.8));
    many(ctx, list.slice(0, 13), 'rgba(90,88,80,0.22)');
    many(ctx, list.slice(13), 'rgba(214,212,200,0.3)');
  });
}
const fadeInk = (ctx, root, tip, color, a, t0, t1) => lgrad(ctx, ...mix(root, tip, t0), ...mix(root, tip, t1), [`rgba(${color},0)`, `rgba(${color},${a})`]);

// せびれから 尾びれまでの りんかく（2まいの 絵で 同じ。まえの はしは 絵ごとの せなか・おなかの 線に つなぐ）
const BK_BACK = [[-25, -18.6], [-19, -23], [-12.6, -30], [-7.6, -36.4], [-4.8, -39.2], [-2.6, -39.4], [-1.4, -36.6], [-1.5, -30], [-1.3, -23], [0.6, -17.4], [4.6, -14.8],
  [16, -12.7], [30, -10], [39, -8.2], [43, -10], [47, -13.4], [49.4, -14], [50, -11.6], [50.8, -7.8], [53.4, -5.7], [60, -4.7], [67, -4],
  [71.6, -6.8], [75.6, -13.4], [80.6, -23], [85.6, -32.4], [89.8, -39], [92.8, -41.6, 1], [92, -36.6], [90, -34.2, 1], [90.2, -31], [88.2, -21.6], [86.2, -12], [85, -4]];
const BK_BELLY = [[85, 3], [86, 10], [87.6, 17], [88, 20, 1], [85, 19], [78.4, 13.2], [72, 6.8], [67, 3], [61, 3.2],
  [58, 4.4], [57.2, 8], [55.4, 9.4], [52, 8.2], [47.6, 5.8], [42, 6.1], [31, 8],
  [25.4, 9.6], [25, 14.6], [24, 19.6], [22, 21.4], [18.6, 19.4], [13, 14.8], [7, 11.8], [-1, 12], [-12, 12.8], [-26, 13.2]];
const BK_TOP = [[-30, -17.6], [-14, -16.8], [2, -15], [16, -12.7], [30, -10], [42, -7.6], [52, -5.8], [60, -4.7], [67, -4], [74, -4], [94, -4]];
const BK_BOT = [[-26, 13.2], [-12, 12.8], [2, 11.8], [14, 10.4], [24, 9], [34, 7.4], [45, 5.6], [54, 4], [60, 3.2], [67, 2.8], [74, 3], [94, 3]];

// からだ 1ぴき分（口の ほかは 2まいの 絵で 同じ 作り）。body・pec・farPec は まげた あとの 点、gills = [x, 上の y, 下の y]
function baskingBody(ctx, put, { body, top, bot, pec, farPec, root, tip, gills, seed, light }) {
  const F = frame(top, bot, put);
  shape(ctx, farPec, lgrad(ctx, ...farPec[0], ...farPec[4], ['#45433e', '#6f6d65', '#807e75']), BK_EDGE, 0.5);
  baskingFin(ctx, pec, root, tip, 1);
  shape(ctx, body, '#6b6860', null);
  skin(ctx, body, F, -94, 94, BK_SKIN, 40);
  baskingCoat(ctx, body, F, put, [-58, 72], seed);
  within(ctx, body, () => {
    // せびれ・尾びれ・下の ひれは こい 灰いろ。つけねは からだの 色に とける
    for (const [p, a, b] of [
      [[[-34, -17], [-20, -24], [-4, -43], [1, -40], [1, -18], [6, -14]], [-14, -15], [-12, -23]],
      [[[36, -8], [47, -16], [52, -14], [54, -5]], [46, -7], [46.4, -11]],
      [[[62, -5], [88, -44], [93, -42], [92, 0], [91, 22], [82, 24], [62, 4]], [66, -1], [78, -3]],
      [[[4, 11], [22, 24], [28, 20], [28, 9]], [15, 9], [18, 15]],
      [[[44, 5], [55, 11], [60, 8], [60, 3]], [52, 4.6], [53, 7.4]]]) {
      shape(ctx, put(p), lgrad(ctx, ...put.at(a), ...put.at(b), ['rgba(70,68,62,0)', 'rgba(70,68,62,0.85)']), null);
    }
    const rnd = seeded(77);
    many(ctx, Array.from({ length: 30 }, () => ragged(put.at, lerp(-24, 1, rnd()), -19 - rnd() * 18, 0.6 + rnd() * 1.6, 0.5 + rnd() * 1.2, rnd)), 'rgba(150,148,138,0.28)');
    many(ctx, Array.from({ length: 24 }, () => { const t = rnd(); return ragged(put.at, 74 + t * 14 + rnd() * 3, -6 - t * 28, 0.5 + rnd(), 0.6 + rnd() * 1.4, rnd); }), 'rgba(150,148,138,0.28)');
    many(ctx, Array.from({ length: 16 }, () => ragged(put.at, 12 + rnd() * 14, 13 + rnd() * 7, 0.8 + rnd() * 1.4, 0.6 + rnd(), rnd)), 'rgba(176,174,162,0.4)');
    for (const [line, w, al] of light) glow(ctx, put(line), w, '202,200,188', al, 7);
  });
  softEdge(ctx, body, body, 4.2, 0.42, '26,25,22');
  within(ctx, body, () => {
    for (const [x, a, b] of gills) gillSlit(ctx, put, [[x + 5.4, a], [x + 1.6, lerp(a, b, 0.17)], [x, lerp(a, b, 0.42)], [x + 0.3, lerp(a, b, 0.72)], [x + 2, b]], 1.15);
  });
  shape(ctx, body, null, BK_EDGE, 0.6);
}
// 手前の むなびれ（からだの 上の 1まい）と 目
function baskingFront(ctx, { pec, root, tip, eyeAt: [x, y] }) {
  baskingFin(ctx, pec, root, tip, 19002, { over: true });
  softEdge(ctx, pec, pec, 2, 0.2, '26,25,22', 8);
  stroke(ctx, pec, fadeInk(ctx, root, tip, '51,51,47', 1, 0.03, 0.18), 0.6);
  for (let i = 6; i > 0; i--) disc(ctx, x, y, 1.1 + i * 0.22, 'rgba(34,32,28,0.09)');
  disc(ctx, x, y, 1.2, '#0d0c0b');
  disc(ctx, x - 0.38, y - 0.4, 0.28, 'rgba(255,255,255,0.85)');
}

// 口の わ: 上の はしが 前、下あごが すこし うしろ。上は せまく 下は ひろい たまご形（だ円の ままだと ホースの 口に 見えた）
const hoop = (k, dx = 0, n = 48) => ell(0, 0, 1, 1, n).map(([a, b]) => [
  -73.4 + a * (12.6 + 1.8 * b - 1.4 * b * b) * k + b * 3 * k + dx, 3.8 + (b + 0.05 * (1 - b * b) * a) * 19.6 * k]);
const baskingShark = {
  group: 'shark', level: 2, similar: ['whiteshark', 'thresherShark', 'hammerhead'],
  box: [-97, -44, 95, 42],
  draw(ctx) {
    const put = warp([[-94, 2], [-60, 1], [-20, 0], [20, 0.5], [55, 0], [92, -4]], -94, 92);
    const H = hoop(1);
    const body = put([[-94.4, -20.4], [-94, -22.6], [-91.4, -24.4], [-87, -24.6], [-81, -22.6], [-72, -20], [-60, -18.6], [-44, -18.2], [-31, -17.6], ...BK_BACK,
      ...BK_BELLY, [-36, 13.8], [-46, 16.2], [-56, 20.4], [-61.6, 22.6], ...H.slice(10, 27), [-84.8, -8.6], [-85.6, -13], [-88.6, -16.4], [-92.4, -18.6]]);
    // 手前の むなびれは 前から 見るので、つけねが ひろい。むこうの 1まいは のどの 下から 少しだけ（2まいを 同じ 大きさで 下げると 足に 見えた）
    const C = {
      body, seed: 19001,
      top: [[-94, -23.6], [-85, -24.2], [-79.5, -22], [-72, -20], [-60, -18.6], [-44, -18.2], ...BK_TOP],
      bot: [[-94, 24], [-70, 24], [-64, 22.8], [-56, 19.8], [-46, 16], [-36, 13.8], ...BK_BOT],
      pec: put([[-44, 9], [-39.6, 15.6], [-33, 23.4], [-25, 30.8], [-16.6, 37], [-10.6, 40], [-7.2, 39.8], [-6.4, 36.6], [-9, 30], [-13.2, 22.8], [-17.6, 15.6], [-22, 8]]),
      farPec: put([[-50, 12], [-52, 20], [-53.6, 28], [-53.4, 32], [-51.4, 33], [-48, 30.4], [-43, 24], [-38, 17], [-36, 11]]),
      root: put.at([-31, 13]), tip: put.at([-9, 39]), eyeAt: put.at([-74.6, -17.4]),
      gills: [[-57.6, -16.6, 19.4], [-53, -15.8, 17.6], [-48.6, -14.4, 15.6], [-44.6, -12.6, 13.4], [-41, -10.4, 10]], // うしろほど 上の はしが 低い
      light: [[[[-92, -21], [-84, -21.6], [-72, -17.4], [-56, -16.4], [-34, -15.6]], 5, 0.4], [[[-90, -19], [-81, -16], [-67, -12], [-61, -2], [-60, 8], [-61.6, 17]], 7, 0.55]],
    };
    baskingBody(ctx, put, C);
    // 口の なか: うすぐらい おくへ、えらの 骨（うすい 帯）が 口の わと 同じ 形で ならぶ。赤い 板には しない
    const inner = put(hoop(0.97));
    shape(ctx, inner, lgrad(ctx, ...put.at([-86, 4]), ...put.at([-61, 6]), ['#7d786b', '#4f4b43', '#35322d', '#282622']), null);
    within(ctx, inner, () => {
      // 骨は 上と 下で きえて、あいだも すこしずつ ちがう（同じ わを ならべると ばねや ホースに 見えた）
      [[0.93, 1.7, 1.1], [0.86, 5.9, 1], [0.79, 9.6, 0.82], [0.73, 13.3, 0.6], [0.66, 16.4, 0.4]].forEach(([k, dx, a], i) => {
        const ring = (d) => put(hoop(k, dx + d, 40).slice(11 + i % 2, 29 + (i * 2) % 3));
        shape(ctx, snake(ring(2), [0.1, 1, 2.4, 2.6, 1.2, 0.1], 30).outline, `rgba(20,18,16,${0.5 * a})`, null);
        shape(ctx, snake(ring(0), [0.1, 0.8, 1.5, 1.9, 1.7, 0.2], 30).outline, `rgba(196,189,170,${0.78 * a})`, null);
        shape(ctx, snake(ring(-0.5), [0.1, 0.3, 0.6, 0.7, 0.5, 0.1], 30).outline, `rgba(240,235,218,${0.55 * a})`, null);
        // えらの くし: 骨の うしろの ふちを ぼかす こまかい 毛（太く あらく すると フィルムの あなに 見えた）
        const c = resample(ring(0.9), 70);
        ctx.beginPath();
        for (let j = 6; j < 64; j++) {
          ctx.moveTo(...c[j]);
          ctx.lineTo(c[j][0] + 1.3 + (j % 3) * 0.25, c[j][1] + 0.7);
        }
        ctx.strokeStyle = `rgba(182,174,154,${0.3 * a})`;
        ctx.lineWidth = 0.22;
        ctx.stroke();
      });
      // 下あごの ゆか（した）は あかるい
      shape(ctx, put([[-86, 16], [-76, 15.4], [-66, 17], [-60, 20], [-64, 26], [-80, 26]]), lgrad(ctx, ...put.at([-72, 14]), ...put.at([-72, 22]), ['rgba(214,207,188,0)', 'rgba(224,218,200,0.95)']), null);
      glow(ctx, put([...hoop(0.97).slice(34), ...hoop(0.97).slice(0, 10)]), 7, '20,18,16', 0.75);
    });
    // 白っぽい 口の ふち: 下あごで あつく、上で ほそい
    const rim = put(hoop(0.86).map((q, i) => { const p = H[i]; return mix(p, q, 0.35 + ease((p[1] + 4) / 22) * 0.65); }));
    ctx.beginPath();
    trace(ctx, put(H), true);
    trace(ctx, rim.slice().reverse(), true);
    ctx.fillStyle = lgrad(ctx, ...put.at([-78, -16]), ...put.at([-70, 23]), ['#b9b5a6', '#cfcbbc', '#e6e2d4', '#f4f1e6']);
    ctx.fill('evenodd');
    stroke(ctx, [...rim, rim[0]], 'rgba(60,56,48,0.45)', 0.4);
    stroke(ctx, put([...H, H[0]]), 'rgba(60,57,50,0.85)', 0.5);
    oval(ctx, ...put.at([-88.6, -19.2]), 0.9, 0.45, 'rgba(30,28,25,0.75)', null, 0, 0.5); // はなの あな
    baskingFront(ctx, C);
    // プランクトン: ほんの すこし
    for (const [x, y, r] of [[-94, -2, 0.7], [-91, 8, 0.55], [-90, 17, 0.6], [-89.4, 1.6, 0.45]]) disc(ctx, x, y, r, 'rgba(196,140,96,0.85)');
  },
};

// 2まいめ: 口を とじた すがた。真横から（あたまは 長い 円すい、のどは まるく ふくらむ。写真の 口を とじた 1ぴきの 比）
const baskingClosed = {
  box: [-95, -45, 94, 47],
  draw(ctx) {
    const put = warp([[-93, 13], [-62, 5.6], [-26, 0], [16, -1.6], [54, 1], [92, 7]], -94, 92);
    const body = put([[-95, -0.6], [-94.8, -3.4], [-92, -5.8], [-87.4, -6.6], [-80, -7.8], [-71, -10.8], [-60, -14.4], [-46, -17], [-32, -17.8], ...BK_BACK,
      ...BK_BELLY, [-36, 14.6], [-47, 16.6], [-58, 16.8], [-68, 14.6], [-76, 11], [-82.6, 7], [-87, 4.2], [-91.6, 2.4]]);
    const C = {
      body, seed: 19003,
      top: [[-94, -5], [-87.4, -6.6], [-80, -7.8], [-71, -10.8], [-60, -14.4], [-46, -17], ...BK_TOP],
      bot: [[-94, 2], [-87, 4.2], [-82.6, 7], [-76, 11], [-68, 14.6], [-58, 16.8], [-47, 16.6], [-36, 14.6], ...BK_BOT],
      pec: put([[-46, 8], [-41, 15], [-33.6, 24], [-25, 32], [-17, 37.6], [-11.6, 40], [-8.4, 39.4], [-8, 36], [-11, 29.6], [-15.6, 22], [-20, 15], [-24, 8]]),
      farPec: put([[-52, 11], [-52, 18], [-51, 25], [-49.4, 29], [-47, 29.6], [-44.6, 27], [-41, 21], [-38, 16], [-36, 11]]),
      root: put.at([-33, 13]), tip: put.at([-11, 38.6]), eyeAt: put.at([-81.6, -2.4]),
      gills: [[-62.4, -12, 14.4], [-57.8, -13.2, 15.2], [-53.2, -13.4, 15], [-48.8, -12.4, 13.4], [-44.8, -10.6, 9.8]],
      light: [[[[-92, -3.4], [-82, -5.4], [-66, -10.4], [-48, -14.4], [-32, -15.6]], 5, 0.4]],
    };
    baskingBody(ctx, put, C);
    // とじた 口: はなさきの 下から うしろへ 長い 線。はしは まるめて 下げる（上げると わらって 見える）
    within(ctx, body, () => {
      const mouth = put([[-88.8, 2.4], [-85, 3.2], [-80, 4.4], [-74.6, 6], [-71, 7.6]]);
      glow(ctx, mouth.map(([x, y]) => [x, y + 0.7]), 2.4, '212,209,197', 0.5);
      shape(ctx, snake(mouth, [0.2, 0.7, 0.8, 0.7, 0.2], 20).outline, 'rgba(34,32,28,0.85)', null);
    });
    oval(ctx, ...put.at([-90.6, -1.4]), 0.9, 0.45, 'rgba(30,28,25,0.75)', null, 0, 0.4);
    baskingFront(ctx, C);
  },
  marks: [[1, -48.6, -5, 1], [2, -92, 8], [3, 12, 2]],
};

// ---------- トラフザメ ----------
// 写真で はかった 比（全長 200 の 紙の 上。x = -100 が はなさき）: からだの 高さ 25（12.6%）、尾の つけねの 前 13、尾びれの はば 17（尾びれは どうの うしろと ほぼ 同じ はばの 長い 板）。
// 目 9.6%、えら 16〜20%、むなびれの つけね 19〜31%（とても はばひろい。長さ 17%）、せびれの てっぺん 39.5% と 50%（2つめは 0.6ばい）、はらびれ 38〜41%、しりびれ 48〜54%、
// 尾びれは 54% から うしろ ぜんぶ（はんぶん ちかい）。てんは 直径 1% くらいで あいだ 2.5%、あたまでは 小さく、はなさきと おなかには ない。
// 1つめの せびれは せなかの すじから ゆっくり 立ちあがり、うしろの ふちは ほぼ まっすぐ 落ちる。
const ZB_TOP = [[-100, -1], [-99, -4], [-96, -7.6], [-90, -11], [-82, -13.4], [-70, -14.9], [-56, -15], [-42, -13.8], [-28, -11.8], [-16, -9.6], [0, -7.2], [10, -6.8], [20, -7.4], [40, -7.8], [58, -7], [74, -5], [88, -2], [100, 1]];
const ZB_BOT = [[-100, 1], [-99, 3.6], [-96, 6], [-90, 8.2], [-80, 9.8], [-66, 10.6], [-52, 10.4], [-36, 9], [-20, 7], [-6, 6], [6, 6], [13, 7], [18, 8.6], [30, 9.6], [46, 9.6], [62, 8.7], [76, 7], [88, 5.4], [100, 4]];
const ZB_OUT = [[-100, 0], [-99.4, -3.2], [-96.4, -7.2], [-90, -11], [-82, -13.4], [-70, -14.9], [-58, -15.4], [-48, -15.8], [-39, -17.6], [-30, -20.4], [-24.4, -21.9], [-21, -21.8], [-19.4, -20], [-18.8, -16.6], [-17.8, -12.4], [-15.4, -10],
  [-10, -11], [-4, -13], [-0.6, -13.6], [1.2, -12.4], [2.2, -9.2], [4.4, -7.3], [10, -6.8], [20, -7.4], [40, -7.8], [58, -7], [74, -5], [86, -2.6], [94, -1], [99.4, -0.2, 1], [99.6, 2.4], [97.6, 5.2], [93.8, 6.8], [91, 5.8], [89.4, 4, 1],
  [84, 6.2], [74, 7.4], [62, 8.7], [46, 9.6], [30, 9.6], [20, 9], [14.4, 7.4], [11.8, 6.8, 1], [11, 9.6], [9.8, 12.6], [7.6, 13.6], [3.6, 11.8], [-1, 8.6], [-6, 6.2], [-14, 6.6],
  [-14.6, 10.6], [-16, 14.8], [-19, 16.6], [-23.6, 14.8], [-28.4, 11.4], [-33, 8.8], [-44, 9.8], [-54, 10.5], [-66, 10.6], [-80, 9.8], [-90, 8.2], [-96, 6], [-99, 3.4]];
const ZB_PEC = [[-65, 2], [-62, 10], [-55.6, 19], [-47, 27], [-37.6, 33.2], [-29, 36.8], [-22.4, 37], [-18.6, 34], [-18.8, 28.6], [-22.2, 21.6], [-27.2, 14.6], [-31.6, 8.6], [-35, 3]];

// うすい ひれの 上へ もようを のせて、つけねだけ からだへ とかす（ink = もようを 描く 関数）
function drawZebra(ctx, put, C) {
  const F = frame(ZB_TOP, ZB_BOT, put);
  const body = put(ZB_OUT);
  const pec = put(ZB_PEC);
  const [root, tip] = [put.at([-45, 3.6]), put.at([-34, 37])];
  shape(ctx, pec, lgrad(ctx, ...root, ...tip, C.pec), null);
  shape(ctx, body, C.skin[2], null);
  skin(ctx, body, F, -100, 100, C.skin, 40);
  within(ctx, body, () => {
    // はらびれ・しりびれ・尾びれの まくは うすい 色（尾の 肉は 上がわを とおり、下は うすい まく）
    for (const [pts, a, b] of [
      [[[-34, 8], [-20, 19], [-12, 14], [-13, 5]], [-22, 7], [-19, 13]],
      [[[-7, 5], [6, 15], [13, 13], [12, 5]], [4, 6], [6, 11]],
      [[[8, 4], [30, 2.6], [60, 2.6], [88, 2], [99.6, 4], [97, 8], [60, 12], [14, 12]], [40, 1.6], [40, 7]]]) {
      shape(ctx, put(pts), lgrad(ctx, ...put.at(a), ...put.at(b), [`rgba(${C.web},0)`, `rgba(${C.web},0.8)`]), null);
    }
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const x = 14 + i * 2.05;
      ctx.moveTo(...put.at([x, 3.4]));
      ctx.lineTo(...put.at([x + 3.4, 11]));
    }
    ctx.strokeStyle = C.ray;
    ctx.lineWidth = 0.3;
    ctx.stroke();
    // せびれの うしろへ むかって すこし くらく
    for (const [x, h] of [[-19, 11], [2, 6]]) glow(ctx, put([[x, -9 - h], [x + 0.8, -9 - h * 0.4], [x + 2, -8]]), 5, C.shade, 0.3);
    // もりあがった すじ: せなかの まんなかに 1本、よこに 2本。上が 光り、下に かげが おちる
    for (const [v0, v1, x0, x1, w] of [[0.07, 0.1, -76, -34, 1], [0.27, 0.22, -72, 20, 1.5], [0.57, 0.5, -58, 22, 1.4]]) {
      const n = 26;
      const L = (d) => Array.from({ length: n }, (_, i) => { const x = lerp(x0, x1, i / (n - 1)); return put.at([x, F.y(x, lerp(v0, v1, i / (n - 1))) + d]); });
      const taper = (d, k) => snake(L(d), [0.05, w * k, w * k * 1.1, w * k, w * k * 0.7, 0.05], n).outline;
      for (let k = 1; k <= 5; k++) shape(ctx, taper(w * 0.95, 0.34 * k + 0.4), `rgba(${C.shade},${C.dip})`, null);
      for (let k = 1; k <= 4; k++) shape(ctx, taper(-0.1, 0.3 * k + 0.2), `rgba(${C.lift},0.2)`, null);
    }
  });
  C.ink(ctx, put, F, body);
  // すじの てっぺんは もようの 上でも すこし 光る
  within(ctx, body, () => {
    for (const [v0, v1, x0, x1] of [[0.27, 0.22, -70, 18], [0.57, 0.5, -56, 20]]) {
      const L = Array.from({ length: 24 }, (_, i) => { const x = lerp(x0, x1, i / 23); return put.at([x, F.y(x, lerp(v0, v1, i / 23)) - 0.2]); });
      shape(ctx, snake(L, [0.05, 0.7, 0.8, 0.7, 0.05], 24).outline, `rgba(${C.lift},${C.top})`, null);
    }
  });
  softEdge(ctx, body, body, 3.6, C.dark, C.shade);
  // えら 5本（うしろの 2本は むなびれの つけねの 上で つまる）
  within(ctx, body, () => {
    [[-69.4, 0.5, 0.88], [-66.6, 0.5, 0.88], [-63.9, 0.5, 0.84], [-61.4, 0.5, 0.78], [-59.6, 0.5, 0.7]].forEach(([x, a, b]) => {
      const q = [[x + 0.9, F.y(x, a)], [x, F.y(x, lerp(a, b, 0.4))], [x + 0.7, F.y(x, b)]];
      shape(ctx, snake(put(q.map(([u, v]) => [u + 0.5, v])), [0.1, 1, 0.1], 12).outline, `rgba(${C.lift},0.55)`, null);
      shape(ctx, snake(put(q), [0.1, 0.65, 0.1], 12).outline, C.slit, null);
    });
  });
  shape(ctx, body, null, C.edge, 0.55);
  // むなびれ: 大きく はばひろい。つけねは からだに とける
  const [r, g, b] = rgb(C.pec[1]);
  shape(ctx, pec, lgrad(ctx, ...root, ...mix(root, tip, 0.2), [`rgba(${r},${g},${b},0)`, `rgba(${r},${g},${b},1)`]), null);
  within(ctx, pec, () => shape(ctx, pec, lgrad(ctx, ...mix(root, tip, 0.16), ...tip, [`rgba(${rgb(C.pec[2])},0)`, C.pec[2]]), null));
  C.pecInk(ctx, put, pec);
  softEdge(ctx, pec, pec.slice(1, 12), 2.2, C.dark * 0.8, C.shade, 8);
  stroke(ctx, pec, fadeInk(ctx, root, tip, rgb(C.edge).join(','), 1, 0.08, 0.24), 0.55);
  // 口は はなさきの 下に みじかく。りょうわきに 小さい ひげ
  const mouth = put([[-97.6, 4], [-95, 4.8], [-92, 5.2], [-89.8, 5.6]]);
  shape(ctx, snake(mouth, [0.1, 0.6, 0.6, 0.1], 12).outline, C.slit, null);
  shape(ctx, snake(put([[-97, 3.8], [-97, 5.2], [-96, 6.6]]), [0.7, 0.5, 0.1], 10).outline, C.barb, C.edge, 0.2);
  oval(ctx, ...put.at([-97.4, 1.2]), 0.8, 0.45, C.slit, null, 0, 0.6);
  // 目は 小さく よこの 低い ところ。すぐ うしろに 同じ 大きさの あな
  const [ex, ey] = put.at([-81, -0.6]);
  const [sx, sy] = put.at([-77.2, -1.3]);
  oval(ctx, sx + 0.35, sy + 0.2, 0.85, 1.45, `rgba(${C.lift},0.6)`, null, 0, 0.15);
  oval(ctx, sx, sy, 0.6, 1.2, C.slit, null, 0, 0.15);
  for (let i = 4; i > 0; i--) oval(ctx, ex, ey, 1.5 + i * 0.25, 1.2 + i * 0.22, `rgba(${C.shade},0.1)`);
  oval(ctx, ex, ey, 1.55, 1.2, C.iris, C.slit, 0.35);
  oval(ctx, ex, ey, 1.12, 0.95, '#14100c');
  disc(ctx, ex - 0.35, ey - 0.4, 0.28, 'rgba(255,255,255,0.88)');
}

// くろっぽい てん: 大きさも あいだも ふぞろい。せなかと おなかの ふちでは つぶれ、あたまは 小さく、はなさきと おなかには ない
// ならべる 計算は 重いので 1回だけ して おぼえて おく（まげ方は いつも 同じ）
let zebraDots = null;
function zebraSpots(ctx, put, F, body) {
  zebraDots ??= layDots(put, F);
  within(ctx, body, () => {
    many(ctx, zebraDots.soft, 'rgba(96,66,34,0.42)');
    many(ctx, zebraDots.core, 'rgba(58,38,20,0.9)');
  });
}
function layDots(put, F) {
  const rnd = seeded(19010);
  const done = [];
  const [soft, core] = [[], []];
  const add = (x, y, r, sq) => {
    const seed = Array.from({ length: 9 }, () => 0.84 + rnd() * 0.32);
    const [a0, long] = [(rnd() - 0.5) * 0.9, 0.95 + rnd() * 0.4];
    const ring = (k) => seed.map((q, i) => { const a = (i / 9) * PI * 2; const [u, v] = [Math.cos(a) * r * long * q * k, Math.sin(a) * r * q * k]; return put.at([x + u * Math.cos(a0) - v * Math.sin(a0), y + (u * Math.sin(a0) + v * Math.cos(a0)) * sq]); });
    soft.push(ring(1.22));
    core.push(ring(0.92));
    done.push([x, y, r]);
  };
  const free = (x, y, gap) => done.every(([a, b]) => Math.hypot(a - x, (b - y) * 1.1) > gap);
  for (let i = 0; i < 5200 && done.length < 380; i++) {
    const x = -88 + rnd() * 185;
    const t = 0.08 + rnd() * 0.9;
    const v = (1 - Math.cos(PI * t * 0.86)) / 2;
    const head = ease((x + 88) / 30);
    const r = lerp(0.5, 1.24, head) * (0.7 + rnd() * 0.5) * lerp(1, 0.8, ease((x - 10) / 60));
    if (v > (x > 14 ? 0.95 : x < -66 ? 0.7 : 0.84) || !free(x, F.y(x, v), lerp(2.6, 4.1, head) * lerp(1, 0.9, ease((x - 10) / 60)))) continue;
    if (Math.hypot(x + 80, F.y(x, v) + 0.8) < 5 || (x < -58 && x > -71 && v > 0.46)) continue; // 目と えらを じゃましない
    add(x, F.y(x, v), r, Math.max(0.55, Math.sin(PI * t * 0.86)));
  }
  // せびれ・はらびれ・しりびれの てん
  for (const [x, y, r] of [[-37, -15.4, 0.8], [-32, -17.4, 0.9], [-28, -14.6, 1], [-26.4, -18.9, 0.8], [-22.4, -16.2, 0.95], [-22.4, -20, 0.6], [-6, -10.4, 0.7], [-1.6, -11.6, 0.7], [-0.6, -8.9, 0.75], [-26, 10, 0.8], [-21.6, 12, 0.85], [-18, 14.4, 0.7], [-17.4, 10, 0.8], [2, 8.4, 0.6], [6.6, 9.6, 0.65], [8.4, 11.8, 0.5]]) if (free(x, y, 2.6)) add(x, y, r, 0.95);
  return { soft, core };
}
const ZEBRA = {
  skin: ['#a98a54', '#bf9f63', '#d0b178', '#dcc08a', '#e4cc9b', '#ecdab2', '#f4ead2', '#f8f3e6'],
  pec: ['#c7a86c', '#cfb176', '#c2a266', '#b8975a'],
  web: '226,202,152', ray: 'rgba(120,86,44,0.16)', shade: '88,60,28', lift: '255,246,220', dip: 0.13, top: 0.5, dark: 0.36,
  edge: '#54401f', slit: 'rgba(66,44,24,0.85)', barb: '#d9bf8c', iris: '#8a764e',
  ink: zebraSpots,
  pecInk(ctx, put, pec) {
    const rnd = seeded(19011);
    const list = [];
    const done = [];
    for (let i = 0; i < 700 && done.length < 36; i++) {
      const [x, y] = [-62 + rnd() * 44, 9 + rnd() * 27];
      if (done.some(([a, b]) => Math.hypot(a - x, b - y) < 4)) continue;
      done.push([x, y]);
      list.push(ragged(put.at, x, y, (0.7 + rnd() * 0.5) * 1.15, 0.7 + rnd() * 0.5, rnd, 9, 0.3));
    }
    within(ctx, pec, () => many(ctx, list, 'rgba(58,38,20,0.82)'));
  },
};
// ちいさい ころ: くろい からだに 白い しま。あたまと どうは たての なみうつ おび、尾は しずくが 2れつ（写真で 数と ならびを たしかめ、形は 1つずつ かえる）
const pupMarks = (put, F) => {
  const P = (list) => list.map(([x, v]) => put.at([x, F.y(x, v)]));
  const band = (list, w) => snake(P(list), w.map((v) => v * 1.4), 22).outline;
  const drop = (x, v0, v1, w, lean = 0) => band([[x, v0], [x + lean * 0.5, lerp(v0, v1, 0.5)], [x + lean, v1]], [w * 0.5, w * 0.9, w * 1.25, w * 1.2, w * 0.5]);
  return [
    band([[-70.4, 0.01], [-71.6, 0.18], [-71, 0.4], [-73.4, 0.58], [-74, 0.78]], [1.7, 1.8, 1.5, 1.9, 1.7, 0.9]),
    drop(-62, 0.01, 0.42, 1.7, -1.4),
    // 2本は つながずに ずらして おく（つなぐと 字に 見えた）
    band([[-50.4, -0.02], [-49, 0.18], [-51.4, 0.38], [-52.6, 0.56], [-50.6, 0.72]], [1.7, 2, 1.6, 2, 1.7, 0.9]),
    drop(-43.6, 0.42, 0.84, 1.6, 0.8),
    band([[-34, -0.04], [-33, 0.16], [-34.6, 0.36], [-32.6, 0.56], [-33, 0.8]], [1.8, 2.1, 1.6, 2.1, 1.6, 1]),
    drop(-15.6, 0.02, 0.62, 2, 0.6), drop(-24.6, 0.24, 0.5, 1.1, 0.4), drop(-5, 0.06, 0.5, 2, 0.8), drop(6, 0.04, 0.46, 2.3, 0.6),
    drop(16, 0.04, 0.38, 2.1, 0.8), drop(25.4, 0.05, 0.4, 2.3, 0.4), drop(35, 0.04, 0.38, 2.1, 1), drop(43.6, 0.05, 0.36, 2.2, 0.6), drop(52.6, 0.04, 0.36, 1.9, 0.6), drop(60.8, 0.05, 0.38, 1.9, 0.8), drop(69, 0.05, 0.36, 1.7, 0.6), drop(76.6, 0.06, 0.38, 1.5, 0.6), drop(83.4, 0.08, 0.4, 1.1, 0.4),
    drop(-68.6, 0.1, 0.17, 0.8), drop(-56.8, 0.08, 0.16, 0.9), drop(-42.6, 0.08, 0.24, 1),
    ...[[20.6, 0.6, 1.6, 1], [30.8, 0.62, 1.3, 1.1], [39.6, 0.58, 1.7, 0.9], [48.4, 0.6, 1.4, 1], [57.6, 0.57, 2.3, 0.8], [66, 0.6, 1.2, 1], [73.6, 0.6, 1.1, 0.8], [11.4, 0.64, 1.3, 0.8]].map(([x, v, l, h]) => { const c = P([[x, v]])[0]; return ell(c[0], c[1], l * 1.15, h * 1.2, 12, -0.3); }),
    ...[[-69, 0.86, 1.7, 1.3], [-22.6, 1.42, 1.2, 1]].map(([x, v, l, h]) => { const c = P([[x, v]])[0]; return ell(c[0], c[1], l * 1.15, h * 1.2, 12, 0.3); }),
    put([[-25, -20.8], [-21, -22.6], [-18.4, -21], [-19, -18.6], [-21.6, -18.8]]), put([[-3.6, -12.4], [0, -14.4], [2, -12.6], [1, -10.8], [-1, -11]]), // せびれの 先
  ];
};
const ZEBRA_PUP = {
  skin: ['#3a352e', '#443e36', '#332e29', '#282420', '#211e1b', '#221f1b', '#35302a', '#5c554a'],
  pec: ['#332e28', '#322d27', '#2a2622', '#1e1b18'],
  web: '38,34,29', ray: 'rgba(140,130,112,0.14)', shade: '10,9,8', lift: '150,140,120', dip: 0.14, top: 0.28, dark: 0.3,
  edge: '#12100e', slit: 'rgba(8,7,6,0.95)', barb: '#6d6455', iris: '#4a4133',
  ink(ctx, put, F, body) {
    const list = pupMarks(put, F);
    within(ctx, body, () => {
      for (const p of list) shape(ctx, p, '#f1ede0', 'rgba(150,140,120,0.7)', 0.35);
    });
  },
  pecInk(ctx, put, pec) {
    within(ctx, pec, () => {
      for (const [x, y, l, h, a] of [[-50, 16.6, 2.6, 1.9, 0.7], [-34, 18, 2.2, 1.6, -0.3], [-36.4, 28.4, 1.5, 1.2, 0.6]]) shape(ctx, put(ell(x, y, l, h, 12, a)), '#f1ede0', 'rgba(150,140,120,0.7)', 0.35);
    });
  },
};
const zebraPup = {
  box: [-92, -36, 95, 34],
  draw(ctx) {
    drawZebra(ctx, warp([[-90, -5], [-62, -8.6], [-32, -7.6], [-4, 0], [24, 8.4], [52, 7.4], [74, -9], [85, -34]], -100, 100), ZEBRA_PUP);
  },
  marks: [[1, 70, 0], [3, -86, -12]],
};
const zebraShark = {
  group: 'shark', level: 2, similar: ['hornshark', 'thresherShark', 'whaleshark'],
  box: [-93, -24, 96, 39],
  draw(ctx) {
    drawZebra(ctx, warp([[-91, 11], [-62, 5], [-30, 0], [2, 0], [34, 7], [64, 6], [92, -12]], -100, 100), ZEBRA);
  },
};

// ---------- バラクーダ（オニカマス） ----------
// 写真で はかった 比（全長 200 の 紙の 上。x = -100 が 下あごの 先）: からだの 高さ 28（14%。まるい 丸太の よう）、えらぶたの うしろまで 29%、目 15%（直径 3.2%）、
// 1つめの せびれ 47〜54%、2つめの せびれ 63〜72%、しりびれ 65〜74%、はらびれ 43〜47%、尾の つけね 85%・きれこみ 95%、尾の ひろがり 53（体高の ほぼ 2ばい）。
// 口は すこし あけて、あごの あいだは 白い まま に する（赤い 板で うめない）。下あごは 上あごより 3 前へ 出る。
const BC_TOP = [[-100, -0.6], [-96, -1.6], [-90, -3.6], [-80, -6.2], [-70, -8.6], [-60, -10.4], [-50, -11.9], [-36, -13.4], [-20, -14.2], [-4, -14.2], [10, -13.6], [24, -12.2], [36, -10.6], [48, -8.6], [58, -7.3], [66, -6.7], [74, -7], [80, -9]];
const BC_BOT = [[-100, 8], [-90, 10.2], [-80, 11.4], [-66, 12.8], [-50, 13.6], [-36, 13.9], [-20, 14], [-4, 13.8], [12, 12.6], [26, 10.8], [40, 8.8], [54, 7], [66, 6.1], [74, 6.3], [80, 8]];
const BC_UPPER = [[-74.6, 5.4], [-79, 3.4], [-85, 1.6], [-91, 1], [-95.4, 1.2], [-97, 0.6]]; // 上あごの 下の ふち（口の かど → 先）
const BC_LOWER = [[-99.8, 5.2], [-98.4, 4.5], [-93, 5.9], [-86, 6.6], [-79.6, 6.4], [-74.6, 5.4]]; // 下あごの 上の ふち（先 → 口の かど）

// ひれ: すじは つけねから 先へ ひらく。まくは すこし すける。先の ふちだけ 白っぽい（この 魚の しるし）。base・tip は 同じ むきに ならべる
function clearFin(ctx, base, tip, { tone, ink, edge, n = 12, pale = null, spines = 0 }) {
  const [B, T] = [resample(base, n), resample(tip, n)];
  const pts = [...base, ...tip.slice().reverse()];
  const [a, b] = [mix(B[0], B[n - 1], 0.5), T.reduce((p, q) => (Math.hypot(q[0] - B[0][0], q[1] - B[0][1]) > Math.hypot(p[0] - B[0][0], p[1] - B[0][1]) ? q : p))];
  shape(ctx, pts, lgrad(ctx, ...a, ...b, tone), null);
  within(ctx, pts, () => {
    if (pale) { const [q, r, al] = pale; for (let k = 6; k > 0; k--) disc(ctx, q[0], q[1], (r * k) / 6, `rgba(246,247,243,${al / 6})`); }
    for (let i = 0; i < n; i++) {
      const m = mix(B[i], T[i], 0.6);
      if (i < spines) { stroke(ctx, [B[i], T[i]], `rgba(${ink},0.75)`, 0.7, false); continue; }
      stroke(ctx, [B[i], m], `rgba(${ink},0.4)`, 0.4, false);
      for (const d of [-0.3, 0.3]) stroke(ctx, [m, mix(T[i], T[Math.max(0, Math.min(n - 1, i + Math.sign(d)))], Math.abs(d))], `rgba(${ink},0.32)`, 0.3, false);
    }
  });
  stroke(ctx, [base[0], ...tip], edge, 0.5);
}

const barracuda = {
  group: 'perch', level: 2, similar: ['cutlassfish', 'halfbeak', 'yellowtail'],
  box: [-100, -34, 100, 30],
  draw(ctx) {
    const put = warp([[-100, 2], [-60, 0.4], [-10, -1], [40, 0.6], [74, 0.6], [100, -1.4]], -100, 100);
    const F = frame(BC_TOP, BC_BOT, put);
    const edge = '#2c3634';
    const dark = { tone: ['#5b6666', '#485252', '#5d6767', '#8b9393'], ink: '24,32,31', edge };
    // ひれ（からだの うしろから 出す）
    clearFin(ctx, put([[-9, -11], [-2, -11], [6, -11]]), put([[-6, -24, 1], [-1.4, -21.4], [3.6, -17.8], [8.8, -13.2]]), { tone: ['#6d7874', '#8b9591', '#aab2ae'], ink: '30,38,36', edge, n: 5, spines: 5 });
    clearFin(ctx, put([[24, -9], [34, -8.4], [44, -7]]), put([[31, -15], [38.6, -21.2], [43.6, -23.4], [44.8, -21.6], [43.4, -16], [44.6, -11.6], [47, -9]]), { ...dark, pale: [put.at([44.6, -23]), 5, 1.2] });
    clearFin(ctx, put([[28, 8], [38, 7], [47, 6]]), put([[34, 13], [40.6, 18.4], [46, 20.8], [47.4, 19.4], [46.2, 14], [47.4, 10.4], [49.6, 8]]), { ...dark, pale: [put.at([47, 20.4]), 5, 1.2] });
    clearFin(ctx, put([[-15, 11], [-11, 11.6], [-6, 11.6]]), put([[-10.4, 17], [-6.4, 20.6], [-3.4, 21.4], [-2.8, 19], [-3.6, 14.4]]), { tone: ['#c9d0cd', '#dfe4e1', '#f1f3f1'], ink: '70,80,78', edge: '#66716d', n: 7 });
    // 尾びれ: 上下に 大きく ひらく。先は 白っぽい
    const tail = [[66, -6], [72, -7.4], [79, -12], [87, -20], [94.6, -27.6], [99, -31, 1], [98.4, -25], [96, -17], [92.8, -8.6], [90.2, -3.4], [89.2, -0.4], [90, 2.6], [92.6, 7.4], [95.4, 14.6], [97.6, 22], [98.6, 27.4, 1], [93.4, 24.4], [86, 17.4], [78.6, 11], [72, 7], [66, 5.4]];
    const T = put(tail);
    const [ta, tb] = [put.at([74, 0]), put.at([98, 0])];
    shape(ctx, T, lgrad(ctx, ...ta, ...tb, ['#636e6d', '#566160', '#4d5757', '#6d7675']), null);
    within(ctx, T, () => {
      for (const [x, y] of [[97, -28.6], [96.8, 25.2]]) { const q = put.at([x, y]); for (let k = 6; k > 0; k--) disc(ctx, q[0], q[1], 1.1 * k, 'rgba(246,247,243,0.24)'); }
      const tips = resample(put(tail.slice(5, 16)), 34);
      const roots = resample(put([[72, -5.4], [73.4, 0], [72, 5.4]]), 34);
      tips.forEach((q, i) => {
        const m = mix(roots[i], q, 0.55);
        stroke(ctx, [roots[i], m], 'rgba(24,32,31,0.42)', 0.42, false);
        for (const d of [-1, 1]) stroke(ctx, [m, mix(q, tips[Math.max(0, Math.min(33, i + d))], 0.28)], 'rgba(24,32,31,0.32)', 0.3, false);
      });
    });
    stroke(ctx, put(tail.slice(1, 20)), edge, 0.55);
    // からだ
    const body = put([...BC_UPPER.slice(0, 5), [-97.4, 0.2], [-97.2, -1], [-95, -2], ...BC_TOP.slice(2, 17), [76, 0], ...BC_BOT.slice(1, 14).reverse(), [-95, 9.2], [-98.6, 7.8], ...BC_LOWER]);
    shape(ctx, body, '#cfd6d4', null);
    skin(ctx, body, F, -100, 80, ['#434d4d', '#586463', '#737f7e', '#98a4a3', '#bcc6c6', '#d7dedd', '#e9eeed', '#f6f8f7', '#eef1f0', '#cdd4d3'], 40);
    within(ctx, body, () => {
      // せなかの みじかい ななめの 帯。長さ・はば・あいだを すこしずつ かえる
      const rnd = seeded(19020);
      const bars = Array.from({ length: 20 }, (_, i) => {
        const x = -37 + i * 5.3 + (rnd() - 0.5) * 1.2;
        const low = 0.36 + rnd() * 0.13;
        const w = 2 + rnd() * 0.9;
        const P = [0, 0.3, 0.65, 1].map((t) => { const u = x + 3.6 * (1 - t) - 1.2 * t * t; return put.at([u, F.y(u, low * t)]); });
        return [1.5, 1, 0.6].map((k) => snake(P, [w * k, w * k, w * k * 0.8, 0.3], 10).outline);
      });
      [0.2, 0.32, 0.32].forEach((al, k) => many(ctx, bars.map((q) => q[k]), `rgba(40,52,50,${al})`));
      // こまかい うろこ（からだの 線に そって ならべる）
      for (const [style, dx, w] of [['rgba(255,255,255,0.42)', -0.5, 0.5], ['rgba(50,64,62,0.26)', 0, 0.3]]) {
        ctx.beginPath();
        for (let j = 0; j < 15; j++) for (let x = -43 + (j % 2) * 1.3; x < 74; x += 2.6) {
          const [px, py] = put.at([x + dx, F.y(x, (j + 0.5) / 15)]);
          const r = lerp(0.4, 1, (F.y(x, 1) - F.y(x, 0)) / 28) * 1.05;
          ctx.moveTo(px + r * Math.cos(1), py - r * Math.sin(1));
          ctx.arc(px, py, r, -1, 1);
        }
        ctx.strokeStyle = style;
        ctx.lineWidth = w;
        ctx.stroke();
      }
      // 金ぞくの てりと、まっすぐな 側線
      glow(ctx, F.line(0.5, -44, 70), 6, '255,255,255', 0.5);
      stroke(ctx, F.line(0.415, -43, 74, 20), 'rgba(52,66,64,0.55)', 0.5);
      glow(ctx, F.line(0.93, -70, 66), 5, '120,134,134', 0.3);
    });
    // 尾の つけね: 尾びれの 色と すじを だんだん 重ねて とかす
    within(ctx, body, () => {
      shape(ctx, put([[60, -9], [84, -9], [84, 9], [60, 9]]), lgrad(ctx, ...put.at([61, 0]), ...put.at([76, 0]), ['rgba(86,97,96,0)', 'rgba(90,101,100,0.45)', 'rgba(95,106,105,1)']), null);
      for (let i = 0; i < 13; i++) stroke(ctx, put([[67 + (i % 3) * 1.6, -5.2 + i * 0.86], [78, -6.6 + i * 1.1]]), 'rgba(24,32,31,0.34)', 0.4, false);
    });
    for (let k = 1; k <= 3; k++) stroke(ctx, put([[74.4, -5.6], [76.2, 0], [74.4, 5]]), 'rgba(93,104,103,0.5)', k * 0.8);
    // 下がわの すみの ような しみ（1ぴきごとに ちがう）
    const rnd = seeded(19021);
    const blots = [[-20, 0.76, 0.9, 1.1], [-7, 0.7, 1.4, 1.7], [-2.4, 0.84, 0.9, 1], [7, 0.66, 1.9, 2.6], [12.6, 0.8, 1.2, 1.4], [24, 0.6, 1.8, 2.5], [29.4, 0.76, 1.1, 1.2], [40, 0.56, 1.5, 2.1], [45.6, 0.72, 1.2, 1.3], [56, 0.6, 1.5, 1.7], [62.6, 0.76, 0.8, 0.9], [69, 0.5, 1.1, 1.2]].map(([x, v, l, h]) => {
      const q = ragged(put.at, x, F.y(x, v), l, h, rnd, 12, 0.5);
      const c = put.at([x, F.y(x, v)]);
      return [q.map((p) => mix(c, p, 1.22)), q];
    });
    within(ctx, body, () => {
      many(ctx, blots.map((q) => q[0]), 'rgba(24,30,32,0.35)');
      many(ctx, blots.map((q) => q[1]), 'rgba(20,24,27,0.92)');
      // あたま: うろこの ない なめらかな 面。ほおは 銀いろに 光り、あたまの 上は 平ら
      const head = put([[-101, -14], [-47, -14], [-43.6, -6], [-42.6, 0], [-44, 6], [-49, 11], [-56, 15], [-101, 15]]);
      within(ctx, head, () => {
        skin(ctx, body, F, -100, -40, ['#475151', '#5f6b69', '#828e8c', '#a9b3b1', '#c9d0cf', '#dde3e1', '#eceeee', '#e4e9e8', '#c2cac8'], 44);
        glow(ctx, put([[-62, 1], [-54, 2.4], [-48, 2]]), 9, '255,255,255', 0.6);
        glow(ctx, put([[-95, -1.8], [-84, -4.4], [-72, -7]]), 2, '226,233,228', 0.45);
        // 前の えらぶたの 骨
        stroke(ctx, put([[-55.6, -6.4], [-53.4, 0], [-55, 6], [-60.6, 9.8]]), 'rgba(60,74,72,0.4)', 0.5);
        glow(ctx, put([[-54.4, -6], [-52.2, 0], [-53.8, 6]]), 1.6, '60,74,72', 0.16);
      });
    });
    softEdge(ctx, body, body, 3.6, 0.34, '28,38,38');
    // えらぶたの うしろの ふちは くろい 線（下は のどへ まわりこむ）
    within(ctx, body, () => {
      const g = [[-47.4, -11], [-44, -6.6], [-42.6, 0], [-44, 6], [-49, 10.8], [-57, 13]];
      for (let k = 1; k <= 5; k++) shape(ctx, snake(put(g.map(([x, y]) => [x + 0.5 + k * 0.3, y])), [0.1, k * 0.8, k * 0.9, k * 0.7, 0.1], 22).outline, 'rgba(30,40,40,0.1)', null);
      shape(ctx, snake(put(g), [0.3, 1.5, 1.4, 1.2, 0.8, 0.1], 26).outline, '#232b2b', null);
    });
    // 口の おく: かどの 近くだけ うすい まく。前は 白い まま
    shape(ctx, put([[-74.6, 5.4], [-79, 3.4], [-83.6, 2], [-82, 4.4], [-83, 6.6], [-79.6, 6.4]]), lgrad(ctx, ...put.at([-75, 5]), ...put.at([-83, 4.4]), ['#5d5450', '#a89a92']), null);
    // は: 上あごの 前に 大きな きば 3本、下あごの 先に 1本、うしろに 小さな は
    const tooth = (x, y, len, w, dir, lean) => shape(ctx, put([[x - w, y - dir * 0.1, 1], [x - w * 0.35 + lean * 0.5, y + dir * len * 0.6], [x + lean, y + dir * len, 1], [x + w * 0.6 + lean * 0.4, y + dir * len * 0.5], [x + w, y - dir * 0.1, 1]]), '#fbf8ec', '#6f6e62', 0.3);
    for (const [x, len] of [[-88, 1.5], [-85.8, 1.7], [-83.6, 1.5], [-81.4, 1.5], [-79.2, 1.2]]) tooth(x, edgeY(BC_UPPER, x), len, 0.75, 1, 0.3);
    for (const [x, len] of [[-94.4, 1.6], [-92.2, 1.4], [-90, 1.7], [-87.8, 1.5], [-85.6, 1.7], [-83.4, 1.4], [-81.2, 1.2]]) tooth(x, edgeY(BC_LOWER, x), len, 0.72, -1, 0.3);
    for (const [x, len] of [[-95.6, 3], [-92.9, 3.5], [-90.2, 2.8]]) tooth(x, edgeY(BC_UPPER, x), len, 0.95, 1, 0.5);
    tooth(-98, 4.7, 3.4, 1, -1, 0.5);
    // りんかくは 尾の つけねでは とじない（とじると 尾びれを さしこんだ ように 見える）
    stroke(ctx, put([[74, 6.4], ...BC_BOT.slice(1, 13).reverse(), [-95, 9.2], [-98.6, 7.8], ...BC_LOWER, ...BC_UPPER.slice(1, 5), [-97.4, 0.2], [-97.2, -1], [-95, -2], ...BC_TOP.slice(2, 16), [74, -7.2]]), edge, 0.6);
    // 上あごの 骨: 先から 口の かどまでの 細長い いた。うしろで ひろがる
    const jaw = put([[-94.6, 0], [-86, -0.8], [-79, 0.6], [-74.4, 2.8], [-73, 5], [-74.4, 6], [-79, 3.4], [-85, 1.6], [-91, 1]]);
    shape(ctx, jaw, lgrad(ctx, ...put.at([-84, -1]), ...put.at([-82, 4]), ['rgba(214,222,217,0.9)', 'rgba(150,162,157,0.9)']), null);
    stroke(ctx, put([[-94.6, 0], [-86, -0.8], [-79, 0.6], [-74.4, 2.8], [-73, 5], [-74.4, 6]]), 'rgba(40,52,50,0.75)', 0.5);
    stroke(ctx, put([[-96, 6.6], [-88, 8.4], [-78, 9.2], [-70, 8.6]]), 'rgba(60,74,72,0.35)', 0.45); // 下あごの 骨の さかい
    oval(ctx, ...put.at([-79.4, -3.6]), 0.8, 0.45, 'rgba(26,34,34,0.8)', null, 0, -0.2);
    // 目（大きく、頭の 上の ふちに 近い）
    const e = put.at([-69.6, -3.2]);
    for (let k = 5; k > 0; k--) disc(ctx, e[0], e[1], 3.1 + k * 0.28, 'rgba(34,46,46,0.08)');
    eye(ctx, e[0], e[1], 3.1, { iris: '#7d7857', pupilR: 0.66 });
    // むなびれ: えらぶたの すぐ うしろから、とがった 先が うしろへ
    clearFin(ctx, put([[-41.4, 0.8], [-41, 3], [-41.6, 5.4]]), put([[-33, 0.6], [-25.4, 3.4], [-20.6, 6.6], [-24, 8.4], [-31, 9.4], [-37.4, 8]]), { tone: ['#808a8a', '#5c6666', '#4e5858'], ink: '24,32,31', edge: '#39443f', n: 11 });
  },
};

// ---------- ヨウジウオ ----------
// 写真で はかった 比（全長に たいして）: からだの 高さ 1/35〜1/43（小さな 絵でも 見える ように 1/31 まで 太く した）、あたま 12%（その 6わりが つつの 口）、
// つつの 太さは あたまの 高さの 4わりで 先が すこし ひろがる、せびれ 38〜48%、尾びれ 3%。目は つつの つけね。えらぶたは なめらかに ふくらみ 金いろに 光る。
// ほそい ので、まっすぐ よこに おくと 針や 枝に 見える。ゆるい S に まげて カードいっぱいに つかい、あたま・せびれ・尾びれを 白い 地に 出す。
// ヘビと 分ける ために、骨の いたの ふし（わ）と たての かどを はっきり 描き、ふちも ふしごとに ほんの すこし 角ばらせる
const PF_L = 226;
// [x, せなか がわの 高さ, おなか がわの 高さ]
const PF_W = [[0, 1.9, 1.9], [2.6, 1.95, 1.9], [5, 1.45, 1.5], [10, 1.35, 1.45], [15, 1.6, 1.6], [18, 2.5, 1.9], [21, 3.1, 2.5], [25, 3.3, 3.6], [28.5, 3.4, 3.8], [31.5, 3.5, 3.5], [36, 3.6, 3.5], [50, 3.6, 3.5], [70, 3.7, 3.7], [88, 3.7, 3.7], [100, 3.4, 3.2], [112, 3, 2.8], [140, 2.6, 2.4], [170, 2.1, 2], [195, 1.6, 1.6], [212, 1.25, 1.25], [220, 1.2, 1.2], [226, 1.2, 1.2]];
const PF_TOP = PF_W.map(([x, a]) => [x, -a]);
const PF_BOT = PF_W.map(([x, , c]) => [x, c]);
const PF_RINGS = Array.from({ length: 58 }, (_, i) => 33 + 187 * (1 - (1 - i / 58) ** 1.12)); // うしろほど すこし つまる
// アマモの 葉: ほそい リボン。ねもとと 先だけ ほそい
function eelgrass(ctx, spine, w, tone) {
  const g = snake(spine, [w * 0.55, w * 0.9, w, w * 0.95, w * 0.8, w * 0.2], 34);
  shape(ctx, g.outline, lgrad(ctx, ...spine[0], ...spine[spine.length - 1], tone), 'rgba(74,104,48,0.75)', 0.4);
  stroke(ctx, g.c, 'rgba(236,246,206,0.5)', w * 0.22);
  for (const [a, b] of [[g.up, 0.45], [g.down, 0.45]]) stroke(ctx, a.map((p, i) => mix(p, g.c[i], b)), 'rgba(74,104,48,0.32)', 0.3);
}
const seaweedPipefish = {
  group: 'pipefish', level: 2, similar: ['seahorse', 'razorfish', 'halfbeak'],
  box: [-95, -44, 95, 51],
  draw(ctx) {
    // アマモは 1つの 低い かぶに して、からだから はなす（からだに 重ねると かげ絵が 十字に つながり、ばらばらに 高く 立てると さかなの あしに 見えた）
    eelgrass(ctx, [[-52.8, 50], [-55, 41], [-60, 32], [-70, 25]], 2.4, ['#6f8c45', '#88a757', '#a9c273']);
    eelgrass(ctx, [[-49, 50], [-47.6, 40], [-43, 30], [-33, 22]], 2.5, ['#6f8c45', '#8fae5c', '#b0c77c']);
    eelgrass(ctx, [[-51, 50.4], [-51.6, 38], [-54, 26], [-59, 12]], 2.9, ['#76934a', '#8fae5c', '#a9c273']);
    const put = warp([[-93, -12], [-66, -19], [-40, -17], [-12, -2], [14, 14], [42, 21], [68, 10], [82, -12], [88, -34]], 0, PF_L, 160);
    const F = frame(PF_TOP, PF_BOT, put);
    const edge = '#41361a';
    // 尾びれ: ほんとうに 小さい おうぎ
    const fan = [[219, -1], [222.4, -1.7], [226, -2.7], [228.6, -2.3], [229.6, 0], [228.5, 2.4], [226, 2.6], [222.4, 1.6], [219, 1]];
    shape(ctx, put(fan), lgrad(ctx, ...put.at([219, 0]), ...put.at([232, 0]), ['#6f5c30', '#4e3f22', '#6b5834']), edge, 0.4);
    for (let i = -3; i <= 3; i++) stroke(ctx, put([[221.6, i * 0.3], [228.6 - Math.abs(i) * 0.3, i * 0.66]]), 'rgba(236,222,176,0.45)', 0.35, false);
    // せびれ: すけた ひくい せんす。ほかの ひれは とても 小さい
    const db = [[83, -3], [94, -3], [106, -2.6]];
    const dt = [[84.4, -5.6], [88, -7.7], [95, -8.6], [102.6, -7.4], [109, -4]];
    clearFin(ctx, put(db), put(dt), { tone: ['rgba(190,172,112,0.8)', 'rgba(222,212,170,0.62)', 'rgba(234,228,198,0.55)'], ink: '92,74,34', edge: 'rgba(92,74,34,0.8)', n: 17 });
    // りんかく: ふしごとに ほんの すこし でる
    const rim = (line, d) => PF_RINGS.flatMap((x, i) => { const n = PF_RINGS[i + 1] ?? 221; return [[x, edgeY(line, x) + d * 0.02], [lerp(x, n, 0.55), edgeY(line, lerp(x, n, 0.55)) + d * 0.16]]; });
    const headTop = PF_TOP.slice(0, 10);
    const headBot = PF_BOT.slice(0, 10);
    const face = [[0, 1.9], [-1.1, 1.2], [-1.4, -0.2], [-0.8, -1.5]];
    const body = put([...headTop, ...rim(PF_TOP, -1), [221.4, -1.1], [221.4, 1.1], ...rim(PF_BOT, 1).reverse(), ...headBot.slice().reverse(), ...face.slice(1)]);
    shape(ctx, body, '#a08a48', null);
    skin(ctx, body, F, -1, PF_L, ['#5e4e24', '#705f2d', '#86743a', '#9c8848', '#b4a05c', '#cdbb7c', '#e2d5a2', '#eee5c2', '#e6dab0'], 26);
    within(ctx, body, () => {
      const rnd = seeded(19030);
      // せなかの くろっぽい まだら（ふぞろい）と、ふしごとの うすい しるし
      const dark = [];
      const pale = [];
      PF_RINGS.forEach((x, i) => {
        const n = PF_RINGS[i + 1] ?? 221;
        const m = (x + n) / 2;
        const h = F.y(m, 1) - F.y(m, 0);
        if (i % 4 !== 2 || rnd() > 0.6) dark.push(ragged(put.at, m + rnd(), F.y(m, 0.16 + rnd() * 0.2), (n - x) * (0.4 + rnd() * 0.5), h * (0.1 + rnd() * 0.15), rnd, 10, 0.8));
        if (rnd() > 0.35) dark.push(ragged(put.at, m, F.y(m, 0.5 + rnd() * 0.1), (n - x) * 0.4, h * 0.07, rnd, 9, 0.8));
        if (i % 5 !== 3) pale.push(ragged(put.at, m, F.y(m, 0.4 + rnd() * 0.08), (n - x) * (0.2 + rnd() * 0.14), h * (0.07 + rnd() * 0.06), rnd, 9, 0.5));
      });
      many(ctx, dark, 'rgba(62,46,16,0.55)');
      many(ctx, pale, 'rgba(248,240,206,0.85)');
      // たての かど（骨の いたの 角）: うえが 光り、したが かげ
      for (const v of [0.3, 0.68]) {
        const L = (d) => Array.from({ length: 60 }, (_, i) => { const x = lerp(33, 219, i / 59); return put.at([x, F.y(x, v) + d]); });
        stroke(ctx, L(0.35), 'rgba(58,44,16,0.42)', 0.6);
        stroke(ctx, L(-0.15), 'rgba(255,248,214,0.42)', 0.45);
      }
      // ふしの わ: こい 線と、その うしろの うすい 線。かどの ところで すこし うしろへ 折れる
      for (const [dx, color, w] of [[0.5, 'rgba(255,249,220,0.36)', 0.45], [0, 'rgba(56,42,14,0.6)', 0.4]]) {
        ctx.beginPath();
        for (const x of PF_RINGS) {
          const P = [[0, 0.7], [0.3, 0], [0.68, 0], [1, 0.8]].map(([v, b]) => put.at([x + dx + b, F.y(x, v)]));
          ctx.moveTo(...P[0]);
          for (const q of P.slice(1)) ctx.lineTo(...q);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.stroke();
      }
      // つつの 口: 上に こい すじ、したは うすい
      glow(ctx, put([[2, -0.6], [9, -0.4], [16, -0.6]]), 1.8, '70,54,20', 0.55, 4);
      stroke(ctx, put([[3, 1], [9, 0.9], [16, 1.1]]), 'rgba(250,242,208,0.55)', 0.5);
      stroke(ctx, put([[1.2, -1.9], [1.7, 0], [1.2, 1.9]]), 'rgba(70,54,20,0.5)', 0.4);
      // えらぶた: ふくらんだ なめらかな 面。金と みどりに 光る
      const lid = put([[23, -0.6], [26, -1.9], [29.6, -1.6], [31.6, 0.4], [30.6, 2.8], [27.4, 3.7], [24, 2.6]]);
      const c = put.at([27, 1.4]);
      shape(ctx, lid, rgrad(ctx, c[0], c[1], 5.4, ['#fdf6c8', '#d8d27c', '#a3a24a', '#7d7834']), 'rgba(66,52,18,0.65)', 0.4);
      stroke(ctx, put([[20.6, -1.6], [24, -2.6], [30, -2.4]]), 'rgba(66,52,18,0.4)', 0.5);
    });
    softEdge(ctx, body, body, 1.7, 0.36, '50,38,12', 9);
    shape(ctx, body, null, edge, 0.55);
    // むなびれ
    clearFin(ctx, put([[33, -0.8], [33.2, 0.6], [33, 2]]), put([[36.6, -2.6], [38.8, -0.8], [38.9, 1.4], [36.8, 3.4]]), { tone: ['rgba(206,188,128,0.9)', 'rgba(232,222,182,0.85)'], ink: '92,74,34', edge: 'rgba(92,74,34,0.75)', n: 8 });
    // 目と はなの あな
    oval(ctx, ...put.at([15.4, -0.6]), 0.5, 0.35, 'rgba(50,38,14,0.75)');
    const e = put.at([19.6, -0.9]);
    within(ctx, body, () => { for (let k = 4; k > 0; k--) disc(ctx, e[0], e[1], 1.85 + k * 0.2, 'rgba(56,42,14,0.12)'); });
    eye(ctx, e[0], e[1], 1.85, { iris: '#b5a568', pupilR: 0.64 });
  },
};

export const SPECIES = { baskingShark, zebraShark, barracuda, seaweedPipefish };
export const MARK_POINTS = {
  baskingShark: [[-76, 8], [-46.4, -6, 1], [-90, -20], [14, 2]],
  zebraShark: [[34, 8], [74, 2], [-6, -6.2, 1], [-83, 3]],
  barracuda: [[-96, 8.4, -1], [-88, 4.4, -1], [0, -4], [24, 3]],
  seaweedPipefish: [[-13, -1.4, -1], [-86, -14], [66, 11.6], [90.6, -33]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
baskingShark.alt = baskingClosed;
zebraShark.alt = zebraPup;
