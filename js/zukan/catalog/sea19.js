// catalog/sea19.js — うみの ずかん画（v0.56.0 で 足した 20種の うち 3種: ウバザメ・トラフザメ・ヨウジウオ。バラクーダは 開発者の 指示で v0.57.0 に 外した）。きまりは catalog/sea.js の 先頭。
// - 3種とも 写真で 体の 比（あたま・どう・尾・高さ・ひれの 場所）を はかり、その 数で りんかくを 決めた。写真は 形と 色を たしかめた だけで、なぞって いない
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
function skin(ctx, outline, F, x0, x1, stops, steps = 30, low = 12) {
  const S = stops.map(rgb);
  within(ctx, outline, () => {
    const floor = F.line(1, x0, x1, 14, low).reverse(); // おなかの 線より 12 下まで（はらびれも おなかの 色から はじまる。ひれの ない ほそい からだは 少しで よい）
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
// 写真で はかった 比（全長に たいして）: からだの 高さ 1/6、せびれの はじまり 34%・てっぺん 48%、はらびれ 52%、2つめの せびれ 72%、
// むなびれの つけねは はなさき〜せびれの 53〜56%（全長の 22%）で、せびれとの あいだに 体高 1つぶんの わきばらが あく。むなびれの 長さは 体高の 1.3ばい。
// あたま（はなさき〜むなびれ）の なかでは: 目 12%（はなさきの うえ。口より 前）、口の わの うしろ 40〜45%、えらの 5本 73〜100%。口と えらの あいだに ひろい ほおが ある。
// 口を あけた あたまの 高さは どうと ほぼ 同じ（1.1ばい）。まえは あたまを 大きく しすぎて、口が ほおに つき、むなびれが せびれの 下まで 下がって いた。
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
function baskingFin(ctx, pts, root, tip, seed, { over = false, tone = ['#6d6b63', '#a09e93', '#b3b1a5', '#9a988d'], fade = 0.24 } = {}) {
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
  [58, 4.4], [57.2, 8], [55.4, 9.4], [52, 8.2], [47.6, 5.8], [42, 6.1], [30, 8.2],
  [20, 10], [19, 14.8], [18, 19.8], [16, 21.6], [12.6, 19.6], [7, 15.2], [1, 12.4], [-6, 12.4], [-15, 13], [-26, 13.6]];
const BK_TOP = [[-30, -17.6], [-14, -16.8], [2, -15], [16, -12.7], [30, -10], [42, -7.6], [52, -5.8], [60, -4.7], [67, -4], [74, -4], [94, -4]];
const BK_BOT = [[-26, 13.2], [-12, 12.8], [2, 11.8], [14, 10.4], [24, 9], [34, 7.4], [45, 5.6], [54, 4], [60, 3.2], [67, 2.8], [74, 3], [94, 3]];

// からだ 1ぴき分（口の ほかは 2まいの 絵で 同じ 作り）。body・pec・farPec は まげた あとの 点、gills = [x, 上の y, 下の y]
function baskingBody(ctx, put, { body, top, bot, pec, farPec, root, tip, gills, seed, light, coat }) {
  const F = frame(top, bot, put);
  shape(ctx, farPec, lgrad(ctx, ...farPec[0], ...farPec[4], ['#45433e', '#6f6d65', '#807e75']), BK_EDGE, 0.5);
  baskingFin(ctx, pec, root, tip, 1);
  shape(ctx, body, '#6b6860', null);
  skin(ctx, body, F, -94, 94, BK_SKIN, 40);
  baskingCoat(ctx, body, F, put, [coat, 72], seed);
  within(ctx, body, () => {
    // せびれ・尾びれ・下の ひれは こい 灰いろ。つけねは からだの 色に とける
    for (const [p, a, b] of [
      [[[-34, -17], [-20, -24], [-4, -43], [1, -40], [1, -18], [6, -14]], [-14, -15], [-12, -23]],
      [[[36, -8], [47, -16], [52, -14], [54, -5]], [46, -7], [46.4, -11]],
      [[[62, -5], [88, -44], [93, -42], [92, 0], [91, 22], [82, 24], [62, 4]], [66, -1], [78, -3]],
      [[[-2, 11.4], [16, 24], [22, 20], [22, 9.4]], [9, 9.4], [12, 15.4]],
      [[[44, 5], [55, 11], [60, 8], [60, 3]], [52, 4.6], [53, 7.4]]]) {
      shape(ctx, put(p), lgrad(ctx, ...put.at(a), ...put.at(b), ['rgba(70,68,62,0)', 'rgba(70,68,62,0.85)']), null);
    }
    const rnd = seeded(77);
    many(ctx, Array.from({ length: 30 }, () => ragged(put.at, lerp(-24, 1, rnd()), -19 - rnd() * 18, 0.6 + rnd() * 1.6, 0.5 + rnd() * 1.2, rnd)), 'rgba(150,148,138,0.28)');
    many(ctx, Array.from({ length: 24 }, () => { const t = rnd(); return ragged(put.at, 74 + t * 14 + rnd() * 3, -6 - t * 28, 0.5 + rnd(), 0.6 + rnd() * 1.4, rnd); }), 'rgba(150,148,138,0.28)');
    many(ctx, Array.from({ length: 16 }, () => ragged(put.at, 6 + rnd() * 14, 13.4 + rnd() * 7, 0.8 + rnd() * 1.4, 0.6 + rnd(), rnd)), 'rgba(176,174,162,0.4)');
    for (const [line, w, al] of light) glow(ctx, put(line), w, '202,200,188', al, 7);
  });
  softEdge(ctx, body, body, 4.2, 0.42, '26,25,22');
  within(ctx, body, () => {
    for (const [x, a, b] of gills) gillSlit(ctx, put, [[x + 4.2, a], [x + 1.4, lerp(a, b, 0.17)], [x, lerp(a, b, 0.42)], [x + 0.3, lerp(a, b, 0.72)], [x + 2, b]], 1.15);
  });
  shape(ctx, body, null, BK_EDGE, 0.6);
}
// 手前の むなびれ（からだの 上の 1まい）と 目
function baskingFront(ctx, { pec, root, tip, eyeAt: [x, y] }) {
  baskingFin(ctx, pec, root, tip, 19002, { over: true });
  softEdge(ctx, pec, pec, 2, 0.2, '26,25,22', 8);
  stroke(ctx, pec, fadeInk(ctx, root, tip, '51,51,47', 1, 0.08, 0.24), 0.6);
  for (let i = 6; i > 0; i--) disc(ctx, x, y, 0.95 + i * 0.22, 'rgba(34,32,28,0.09)');
  disc(ctx, x, y, 1.05, '#0d0c0b');
  disc(ctx, x - 0.33, y - 0.35, 0.25, 'rgba(255,255,255,0.85)');
}

// 口の わ: 前から すこしだけ 見えるので たてに 長い。上の はしは はなさきの すぐ 下、下あごは 前へ つきでる ひらたい さじ（まるい わの ままだと ほおに つけた ホースに 見えた）
const hoop = (k, dx = 0, n = 48) => ell(0, 0, 1, 1, n).map(([a, b]) => [
  -80.4 + (a * (9 - 1.2 * b * b) + b * 2.4 + 4.6 * Math.max(0, b) ** 2 * Math.min(0, a - 0.25)) * k + dx, 1.6 + (b + 0.1 * (1 - b * b) * a) * 16.4 * k]);
const baskingShark = {
  group: 'shark', level: 2, similar: ['whiteshark', 'thresherShark', 'hammerhead'],
  box: [-97, -44, 95, 42],
  draw(ctx) {
    const put = warp([[-94, 2], [-60, 1], [-20, 0], [20, 0.5], [55, 0], [92, -4]], -94, 92);
    const H = hoop(1);
    const body = put([[-94.4, -20.4], [-94, -22.6], [-91.4, -24.2], [-87, -24], [-81, -22], [-72, -19.8], [-60, -18.6], [-44, -18.2], [-31, -17.6], ...BK_BACK,
      ...BK_BELLY, [-38, 14.4], [-50, 15.6], [-62, 17], [-71, 17.9], ...H.slice(10, 27), [-90.2, -8.6], [-90.6, -11.8], [-92, -15], [-93.8, -17.8]]);
    // むこうの むなびれは のどの 下から 少しだけ（2まいを 同じ 大きさで 下げると 足に 見えた）
    const C = {
      body, seed: 19001, coat: -48,
      top: [[-94, -23.2], [-85, -23.4], [-79.5, -21.6], [-72, -19.8], [-60, -18.6], [-44, -18.2], ...BK_TOP],
      bot: [[-94, 19], [-72, 18], [-62, 17], [-50, 15.6], [-38, 14.4], ...BK_BOT],
      pec: put([[-58, 3], [-57, 8], [-52.6, 15.6], [-46, 23.6], [-38, 31.2], [-29.6, 37.4], [-23.6, 40.2], [-20.2, 39.8], [-19.4, 36.6], [-22, 30], [-26, 22.8], [-30, 15.6], [-34, 8], [-38, 3]]),
      farPec: put([[-58, 13], [-59.4, 20], [-60.6, 27], [-60.4, 31], [-58.4, 32], [-55, 29.4], [-50, 23], [-46, 17], [-44, 12]]),
      root: put.at([-46, 4]), tip: put.at([-34, 41]), eyeAt: put.at([-85.4, -18.2]),
      gills: [[-64.4, -16.6, 16.6], [-61, -16.2, 16], [-57.8, -15, 14.8], [-54.8, -13.2, 12.8], [-52.2, -11, 10]], // うしろほど 上の はしが 低い
      light: [[[[-92, -21], [-84, -20.8], [-72, -17.2], [-56, -16.2], [-34, -15.6]], 5, 0.4], [[[-87, -16], [-80, -14.6], [-72.6, -8], [-70, 0], [-70.4, 8], [-73, 15]], 7, 0.5]],
    };
    baskingBody(ctx, put, C);
    // 口の なか: うすぐらい おくへ、えらの 骨（うすい 帯）が 口の わと 同じ 形で ならぶ。赤い 板には しない
    const inner = put(hoop(0.97));
    shape(ctx, inner, lgrad(ctx, ...put.at([-88, 4]), ...put.at([-72, 6]), ['#7d786b', '#4f4b43', '#35322d', '#282622']), null);
    within(ctx, inner, () => {
      // 骨は 上と 下で きえて、あいだも すこしずつ ちがう（同じ わを ならべると ばねや ホースに 見えた）
      [[0.93, 1.1, 1.1], [0.87, 3.7, 1], [0.81, 6.1, 0.82], [0.75, 8.4, 0.6]].forEach(([k, dx, a], i) => {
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
      shape(ctx, put([[-90, 11], [-82, 11.6], [-76, 13], [-72, 15], [-74, 21], [-90, 21]]), lgrad(ctx, ...put.at([-82, 9.6]), ...put.at([-82, 16.6]), ['rgba(214,207,188,0)', 'rgba(224,218,200,0.95)']), null);
      glow(ctx, put([...hoop(0.97).slice(34), ...hoop(0.97).slice(0, 10)]), 5, '20,18,16', 0.75);
    });
    // 白っぽい 口の ふち: 下あごで あつく、上で ほそい
    const rim = put(hoop(0.86).map((q, i) => { const p = H[i]; return mix(p, q, 0.4 + ease((p[1] - 2) / 14) * lerp(0.95, 0.4, ease((p[0] + 86) / 12))); }));
    ctx.beginPath();
    trace(ctx, put(H), true);
    trace(ctx, rim.slice().reverse(), true);
    ctx.fillStyle = lgrad(ctx, ...put.at([-82, -14]), ...put.at([-80, 17]), ['#b9b5a6', '#cfcbbc', '#e6e2d4', '#f4f1e6']);
    ctx.fill('evenodd');
    stroke(ctx, [...rim, rim[0]], 'rgba(60,56,48,0.45)', 0.4);
    stroke(ctx, put([...H, H[0]]), 'rgba(60,57,50,0.85)', 0.5);
    oval(ctx, ...put.at([-91.8, -20.2]), 0.8, 0.4, 'rgba(30,28,25,0.75)', null, 0, 0.5); // はなの あな
    baskingFront(ctx, C);
    // プランクトン: ほんの すこし
    for (const [x, y, r] of [[-94, -4, 0.7], [-92.4, 6, 0.55], [-95, 13, 0.6], [-91.4, 0.6, 0.45]]) disc(ctx, x, y, r, 'rgba(196,140,96,0.85)');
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
      pec: put([[-53, 3], [-52, 8], [-47, 15], [-39.6, 24], [-31, 32], [-23, 37.6], [-17.6, 40], [-14.4, 39.4], [-14, 36], [-17, 29.6], [-21.6, 22], [-26, 15], [-30, 8], [-34, 3]]),
      farPec: put([[-55, 11], [-55.6, 18], [-55, 25], [-53.4, 29], [-51, 29.6], [-48.6, 27], [-45, 21], [-42, 16], [-40, 11]]),
      coat: -50, root: put.at([-41, 4]), tip: put.at([-29, 41]), eyeAt: put.at([-81.6, -2.4]),
      gills: [[-65.6, -10.8, 13.8], [-61.6, -12.2, 14.8], [-57.6, -12.8, 14.8], [-53.6, -12.2, 13.4], [-49.9, -10.6, 10.4]],
      light: [[[[-92, -3.4], [-82, -5.4], [-66, -10.4], [-48, -14.4], [-32, -15.6]], 5, 0.4]],
    };
    baskingBody(ctx, put, C);
    // とじた 口: はなさきの 下から うしろへ 長い 線。写真の とおり 下の ふちの すぐ 上を ほぼ まっすぐ（下げると おこった 口に、上げると わらった 口に 見える）
    within(ctx, body, () => {
      const mouth = put([[-89.6, 2.2], [-85.6, 4], [-80.6, 6.1], [-75.2, 7.9], [-70.6, 9]]);
      glow(ctx, mouth.map(([x, y]) => [x, y + 0.7]), 2.4, '212,209,197', 0.5);
      shape(ctx, snake(mouth, [0.2, 0.7, 0.8, 0.7, 0.2], 20).outline, 'rgba(34,32,28,0.85)', null);
    });
    oval(ctx, ...put.at([-90.6, -1.4]), 0.9, 0.45, 'rgba(30,28,25,0.75)', null, 0, 0.4);
    baskingFront(ctx, C);
  },
  marks: [[1, -50.6, -5, 1], [2, -92, 8], [3, 12, 2]],
};

// ---------- トラフザメ ----------
// 写真で はかった 比（おとな。全長 200 の 紙の 上。x = -100 が はなさき）: からだの 高さ 25（12.6%）、尾の つけねの 前 13、尾びれの はば 17（尾びれは どうの うしろと ほぼ 同じ はばの 長い 板）。
// 目 9.6%、えら 16〜20%、むなびれの つけね 19〜31%（とても はばひろい。長さ 17%）、せびれの てっぺん 38% と 50%（2つめは 0.6ばい）、はらびれ 38〜41%、しりびれ 48〜54%、
// 尾びれは 54% から うしろ ぜんぶ（はんぶん ちかい）。てんは 直径 1% くらいで あいだ 2.2%（1つめの せびれの 前で たてに 8れつ）、うなじと えらの まわりでは 小さく こまかく、はなさきと おなかには ない。
// せびれの 高さは せなかの 線から 9（全長の 4.5%）と 5（2.6%）。前の ふちは なだらかな 坂、先は まるく、うしろの ふちは すこし ななめに おちて 小さな すみを のこす。
// せなかの 線は ひれの 下を そのまま とおり、ひれは それより うすい 色（写真の とおり。同じ 色で ぬると、せなかを だんだんに きりとった ように 見えた）
const ADULT = {
  top: [[-100, -1], [-99, -4], [-96, -7.6], [-90, -11], [-82, -13.4], [-70, -14.9], [-56, -15], [-42, -13.8], [-28, -11.8], [-16, -9.8], [0, -7.6], [10, -7], [20, -7.4], [40, -7.8], [58, -7], [74, -5], [88, -2.4], [100, 0.6]],
  bot: [[-100, 1], [-99, 3.6], [-96, 6], [-90, 8.2], [-80, 9.8], [-66, 10.6], [-52, 10.4], [-36, 9], [-20, 7], [-6, 6], [6, 6], [13, 7], [18, 8.6], [30, 9.6], [46, 9.6], [62, 8.7], [76, 7], [88, 5.4], [100, 3]],
  out: [[-100, 0], [-99.4, -3.2], [-96.4, -7.2], [-90, -11], [-82, -13.4], [-70, -14.9], [-59, -15], [-50, -14.7], [-43.4, -14.9], [-37, -16.4], [-31, -18.7], [-27, -20.1], [-23.8, -20.4], [-21.4, -19.2], [-20.4, -16.8], [-19.8, -13.6], [-18.6, -11.4], [-16.6, -10.2],
    [-13, -9.8], [-9, -10.3], [-5, -11.8], [-2, -12.7], [0.4, -12.5], [1.8, -11.1], [2.6, -9.2], [4.4, -7.9], [8, -7.1], [20, -7.4], [40, -7.8], [58, -7], [74, -5], [86, -2.8], [94, -1], [99.6, 0.9, 1], [98.8, 2.4], [96.6, 3.8], [94.6, 4.5], [93.6, 3.8, 1],
    [91.6, 5], [84, 6.3], [74, 7.4], [62, 8.7], [46, 9.6], [30, 9.6], [20, 9], [14.4, 7.4], [11.8, 6.8, 1], [11, 9.6], [9.8, 12.6], [7.6, 13.6], [3.6, 11.8], [-1, 8.6], [-6, 6.2], [-14, 6.6],
    [-14.6, 10.6], [-16, 14.8], [-19, 16.6], [-23.6, 14.8], [-28.4, 11.4], [-33, 8.8], [-44, 9.8], [-54, 10.5], [-66, 10.6], [-80, 9.8], [-90, 8.2], [-96, 6], [-99, 3.4]],
  pec: [[-61, 0], [-60, 6], [-56.6, 13.4], [-50, 21.8], [-41.6, 29.2], [-33, 34.6], [-26, 37], [-21.4, 36.4], [-19.6, 33.2], [-21.4, 27.4], [-26.4, 20], [-32, 13.4], [-36, 7], [-38, 0]],
  root: [-49, 0], tip: [-36, 37],
  eye: [-81, -0.6],
};

// うすい ひれの 上へ もようを のせて、つけねだけ からだへ とかす（ink = もようを 描く 関数）
function drawZebra(ctx, put, S, C) {
  const F = frame(S.top, S.bot, put);
  const body = put(S.out);
  const pec = put(S.pec);
  const [root, tip] = [put.at(S.root), put.at(S.tip)];
  shape(ctx, pec, lgrad(ctx, ...root, ...tip, C.pec), null);
  shape(ctx, body, C.skin[2], null);
  skin(ctx, body, F, -100, 100, C.skin, 40);
  within(ctx, body, () => {
    // はらびれ・しりびれ・尾びれの まくは うすい 色（尾の 肉は 上がわを とおり、下は うすい まく）
    for (const [pts, a, b] of [
      [[[-34, 8], [-20, 19], [-12, 14], [-13, 5]], [-22, 7], [-19, 13]],
      [[[-7, 5], [6, 15], [13, 13], [12, 5]], [4, 6], [6, 11]]]) {
      shape(ctx, put(pts), lgrad(ctx, ...put.at(a), ...put.at(b), [`rgba(${C.web},0)`, `rgba(${C.web},0.8)`]), null);
    }
    glow(ctx, F.line(0.98, 13, 100, 24), 11, C.web, 0.9, 10); // 尾の まがりに そわせる
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const x = 14 + i * 2.05;
      ctx.moveTo(...put.at([x, 3.4]));
      ctx.lineTo(...put.at([x + 3.4, 11]));
    }
    ctx.strokeStyle = C.ray;
    ctx.lineWidth = 0.3;
    ctx.stroke();
    // せびれ: せなかの 線から 上だけ うすい まくの 色。つけねに せなかの まるみの かげを のこし、先へ むかって すじが ひらく
    for (const [x0, x1, h] of [[-54, -13, 12], [-13, 9, 7]]) {
      const base = Array.from({ length: 12 }, (_, i) => { const x = lerp(x0, x1, i / 11); return [x, edgeY(S.top, x)]; });
      const fin = put([...base.map(([x, y]) => [x, y - 0.5]), [x1 + 3, base[11][1] - h - 6], [x0, base[0][1] - h - 6]]);
      const m = (x0 + x1) / 2 + 4;
      shape(ctx, fin, lgrad(ctx, ...put.at([m - 4, edgeY(S.top, m)]), ...put.at([m, edgeY(S.top, m) - h]), C.fin), null);
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const [a, b] = [lerp(x0 + 14, x1 - 5, i / 8), lerp(x0 + 20, x1 - 4, i / 8)];
        ctx.moveTo(...put.at([a, edgeY(S.top, a) - 1.4]));
        ctx.lineTo(...put.at([b, edgeY(S.top, a) - h]));
      }
      ctx.strokeStyle = C.ray;
      ctx.lineWidth = 0.3;
      ctx.stroke();
      glow(ctx, put(base.slice(2).map(([x, y]) => [x, y + 0.9])), 3.4, C.shade, C.ridge);
      glow(ctx, put(base.slice(3, 11).map(([x, y]) => [x, y - 0.5])), 1, C.shade, C.ridge);
    }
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
  if (C.top) within(ctx, body, () => {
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
  shape(ctx, pec, lgrad(ctx, ...root, ...mix(root, tip, 0.27), [`rgba(${r},${g},${b},0)`, `rgba(${r},${g},${b},0.35)`, `rgba(${r},${g},${b},1)`]), null);
  within(ctx, pec, () => shape(ctx, pec, lgrad(ctx, ...mix(root, tip, 0.25), ...tip, [`rgba(${rgb(C.pec[2])},0)`, C.pec[2]]), null));
  within(ctx, pec, () => glow(ctx, [mix(root, tip, 0.34), mix(root, tip, 0.62), mix(root, tip, 0.9)], 12, C.lift, C.sheen)); // ゆるい まるみ
  C.pecInk(ctx, put, pec);
  softEdge(ctx, pec, pec.slice(2, 13), 2.2, C.dark * 0.8, C.shade, 8);
  stroke(ctx, pec, fadeInk(ctx, root, tip, rgb(C.edge).join(','), 1, 0.12, 0.3), 0.55);
  // 口は はなさきの 下に みじかく。りょうわきに 小さい ひげ
  const mouth = put([[-97.6, 4], [-95, 4.8], [-92, 5.2], [-89.8, 5.6]]);
  shape(ctx, snake(mouth, [0.1, 0.6, 0.6, 0.1], 12).outline, C.slit, null);
  shape(ctx, snake(put([[-97.4, 2.6], [-97.2, 4], [-96.2, 5.4]]), [0.6, 0.5, 0.12], 10).outline, C.barb, null);
  oval(ctx, ...put.at([-97.4, 1.2]), 0.8, 0.45, C.slit, null, 0, 0.6);
  // 目は 小さく よこの 低い ところ。すぐ うしろに 同じ 大きさの あな
  const [ex, ey] = put.at(S.eye);
  const [sx, sy] = put.at([S.eye[0] + 4, S.eye[1] - 0.6]);
  oval(ctx, sx + 0.35, sy + 0.2, 0.85, 1.45, `rgba(${C.lift},0.6)`, null, 0, 0.15);
  oval(ctx, sx, sy, 0.6, 1.2, C.slit, null, 0, 0.15);
  for (let i = 4; i > 0; i--) oval(ctx, ex, ey, 1.5 + i * 0.25, 1.2 + i * 0.22, `rgba(${C.shade},0.1)`);
  // ひとみは よこに ほそい きれめ、まわりは うすい 灰いろ（写真の とおり。まっくろな 玉に すると てんの 1つに 見える）
  oval(ctx, ex, ey, 1.7, 1.3, rgrad(ctx, ex, ey, 1.7, C.iris), C.rim, 0.45);
  shape(ctx, snake([[ex - 1.35, ey + 0.32], [ex, ey], [ex + 1.35, ey - 0.32]], [0.15, 0.95, 0.15], 12).outline, '#14100c', null);
  disc(ctx, ex - 0.55, ey - 0.55, 0.26, 'rgba(255,255,255,0.88)');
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
const inside = (P, x, y) => P.reduce((c, [a, b], i) => { const [e, g] = P[(i + 1) % P.length]; return (b > y) !== (g > y) && x < ((e - a) * (y - b)) / (g - b) + a ? !c : c; }, false);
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
  for (let i = 0; i < 9000 && done.length < 560; i++) {
    const x = -88 + rnd() * 185;
    const t = 0.06 + rnd() * 0.92;
    const v = (1 - Math.cos(PI * t * 0.86)) / 2;
    const head = ease((x + 88) / 40) * lerp(0.8, 1, ease((v - 0.08) / 0.2)); // うなじは こまかい
    const r = lerp(0.5, 1.12, head) * (0.72 + rnd() * 0.5) * lerp(1, 0.84, ease((x - 10) / 60));
    if (v > (x > 14 ? 0.95 : x < -66 ? 0.74 : 0.84) || !free(x, F.y(x, v), lerp(2.2, 3.35, head) * lerp(1, 0.95, ease((x - 10) / 60)))) continue;
    if (inside(ADULT.pec, x, F.y(x, v)) && F.y(x, v) > 3.4) continue; // むなびれの つけねの 下には おかない（すけて 二重に 見える）
    if (Math.hypot(x + 79.6, F.y(x, v) + 0.8) < 4 || (x < -60 && x > -71 && v > 0.52 && Math.abs(((x + 70.4) % 2.8) - 1.4) > 0.75)) continue; // 目を じゃましない。えらの きれめの 上も さける
    add(x, F.y(x, v), r, Math.max(0.55, Math.sin(PI * t * 0.86)));
  }
  // せびれ・はらびれ・しりびれの てん
  for (const [x, y, r] of [[-39, -14.8, 0.7], [-35, -15.2, 0.85], [-31.6, -17, 0.85], [-31, -13.8, 0.8], [-27.6, -15.4, 0.95], [-27.4, -18.6, 0.8], [-23.8, -17, 0.95], [-23.8, -13.4, 0.8], [-24, -19.4, 0.55], [-20.8, -14.6, 0.6], [-5.4, -10.6, 0.65], [-2, -11.6, 0.65], [-1.6, -9.4, 0.7], [0.8, -10.6, 0.6], [-26, 10, 0.8], [-21.6, 12, 0.85], [-18, 14.4, 0.7], [-17.4, 10, 0.8], [2, 8.4, 0.6], [6.6, 9.6, 0.65], [8.4, 11.8, 0.5]]) if (free(x, y, 2.6)) add(x, y, r, 0.95);
  return { soft, core };
}
const ZEBRA = {
  skin: ['#a98a54', '#bf9f63', '#d0b178', '#dcc08a', '#e4cc9b', '#ecdab2', '#f4ead2', '#f8f3e6'],
  pec: ['#c7a86c', '#cfb176', '#c2a266', '#b8975a'],
  web: '226,202,152', ray: 'rgba(120,86,44,0.16)', shade: '88,60,28', lift: '255,246,220', dip: 0.13, top: 0.26, dark: 0.36,
  edge: '#54401f', slit: 'rgba(66,44,24,0.85)', barb: '#94743f', iris: ['#e6dfcc', '#d2c9b2', '#a89a7c'], rim: '#3a2a16', sheen: 0.3,
  fin: ['rgba(214,184,128,0.25)', '#dcc391', '#e3cc9e'], ridge: 0.5,
  ink: zebraSpots,
  pecInk(ctx, put, pec) {
    const rnd = seeded(19011);
    const list = [];
    const done = [];
    for (let i = 0; i < 1400 && done.length < 62; i++) {
      const [x, y] = [-62 + rnd() * 44, 4.6 + rnd() * 31.4];
      if (done.some(([a, b]) => Math.hypot(a - x, b - y) < 3.2)) continue;
      done.push([x, y]);
      list.push(ragged(put.at, x, y, (0.7 + rnd() * 0.5) * 1.15, 0.7 + rnd() * 0.5, rnd, 9, 0.3));
    }
    within(ctx, pec, () => many(ctx, list, 'rgba(58,38,20,0.82)'));
  },
};
// ちいさい ころ（写真の 2ひきの 比）: あたまは まるく 大きめ、どうは うなじで いちばん ふとく（全長の 13%）、うしろへ なだらかに ほそく なる。
// せびれの てっぺん 40% と 52%。どちらも ひくく まるい うちわで、せなかの 線から 7 と 4.5 だけ 出る（まえは せなかと ひれが 1まいの いたに つながり、はこの かどに 見えた）。
const PUP = {
  top: [[-100, -1], [-99, -4.4], [-96, -8.4], [-90, -12], [-82, -14.6], [-72, -15.8], [-62, -15.6], [-50, -14.2], [-38, -12.4], [-28, -10.9], [-16, -9], [0, -7.4], [12, -7], [24, -7.4], [42, -7.6], [58, -7], [74, -5.2], [88, -3], [100, -0.6]],
  bot: [[-100, 1], [-99, 4], [-96, 6.6], [-90, 8.8], [-80, 10.2], [-66, 10.6], [-52, 10], [-36, 8.6], [-20, 6.8], [-6, 6], [6, 6], [13, 6.8], [18, 8], [30, 8.8], [46, 8.8], [62, 8], [76, 6.6], [88, 5.2], [100, 3]],
  out: [[-100, 0], [-99.4, -3.4], [-96.4, -8], [-90, -12], [-82, -14.6], [-72, -15.8], [-62, -15.6], [-50, -14.2], [-40, -12.7], [-34.6, -12.6], [-30.4, -14.2], [-26.4, -16.6], [-22.6, -18], [-19, -17.8], [-16.6, -15.8], [-15.2, -12.8], [-13.6, -10.4], [-11, -8.7],
    [-6, -8.1], [-2, -9], [2, -10.9], [5.4, -11.8], [8.2, -11.2], [9.8, -9.4], [11.4, -7.7], [15, -7.1], [24, -7.4], [42, -7.6], [58, -7], [74, -5.2], [86, -3.4], [94, -2], [99.4, -0.7], [100.4, 0.6], [99.4, 2.2], [97, 3.6], [95, 4], [94, 3.4, 1],
    [92, 4.4], [84, 5.8], [74, 6.8], [62, 8], [46, 8.8], [30, 8.8], [20, 8.4], [15, 7], [12.6, 6.6, 1], [11.6, 9], [9.8, 11.2], [7, 11.8], [3, 10], [-1, 7.6], [-6, 6.2], [-13, 6.4],
    [-14.4, 9.8], [-16.6, 13.4], [-20, 14.6], [-24.6, 13], [-29.4, 10.4], [-34, 8.4], [-44, 9.4], [-54, 10.1], [-66, 10.6], [-80, 10.2], [-90, 8.8], [-96, 6.6], [-99, 3.8]],
  pec: [[-61, 0], [-60.4, 6], [-58, 13.4], [-53, 21], [-46, 28], [-38.4, 32.8], [-31.6, 34.2], [-27, 32.6], [-25.6, 28.4], [-27.6, 22], [-31, 15], [-34.6, 7], [-37, 0]],
  root: [-49, 0], tip: [-40, 34],
  eye: [-83, -0.8],
};
// くろい からだに 白い しま。あたまと どうは たてに なみうつ おび 5本（はばも 長さも ふぞろい。1本は 小さい えだが でる）、せびれから うしろは みじかい おび、尾は しずくが 2れつ
const pupMarks = (put, F) => {
  const P = (list) => list.map(([x, v]) => put.at([x, F.y(x, v)]));
  const band = (list, w) => snake(P(list), w, 26).outline;
  const drop = (x, v0, v1, w, lean = 0) => band([[x, v0], [x + lean * 0.5, lerp(v0, v1, 0.5)], [x + lean, v1]], [w * 0.55, w * 0.9, w * 1.25, w * 1.3, w * 0.7]);
  const dot = (x, v, l, h, a = -0.3) => { const c = P([[x, v]])[0]; return ell(c[0], c[1], l, h, 12, a); };
  return [
    // 目の うしろの くびわ: 下の はしが 前へ まがる
    band([[-69.6, 0], [-68.6, 0.16], [-70, 0.34], [-70.4, 0.5], [-73.4, 0.66], [-77, 0.76]], [1.6, 2, 2.4, 2, 2.5, 2.2, 1]),
    band([[-58.6, 0.01], [-59.4, 0.16], [-58.6, 0.3], [-60.4, 0.42]], [1.2, 1.8, 1.9, 2.9, 2.4]),
    // とちゅうで 小さい えだの でる おび（えだを 長くすると 字に 見える）
    band([[-48.8, 0], [-47.2, 0.13], [-47.8, 0.28], [-49, 0.42], [-51.6, 0.55], [-54.6, 0.6], [-56.2, 0.52]], [1.5, 1.9, 2.4, 2.8, 2.6, 2.2, 2.3, 1.5]),
    band([[-47.6, 0.2], [-47.4, 0.34], [-46, 0.46], [-44.2, 0.56], [-43.8, 0.68]], [1.6, 2.8, 2.4, 1.9, 2.1, 1.2]),
    band([[-36.4, 0], [-35, 0.18], [-36.2, 0.36], [-34.8, 0.5], [-35.4, 0.64]], [1.7, 2.2, 1.9, 2.6, 2.6, 1.6]),
    band([[-24, 0.1], [-23, 0.3], [-24, 0.5], [-23, 0.66]], [1.6, 2.2, 2, 2.4, 1.5]),
    drop(-64, 0.1, 0.17, 0.9), drop(-53.6, 0.12, 0.24, 0.9, 0.3), drop(-42, 0.1, 0.26, 1.2, -0.4), drop(-29.6, 0.2, 0.36, 1.2, 0.4), drop(-17.6, 0.34, 0.56, 1.1, 0.3),
    drop(-11.6, 0.02, 0.56, 2, 0.6), drop(-3.4, 0.2, 0.42, 1.2, 0.4), drop(2.6, 0.06, 0.52, 2.1, 0.8), drop(13, 0.03, 0.46, 2.2, 0.6),
    drop(22, 0.04, 0.4, 2, 0.8), drop(30.6, 0.05, 0.42, 2.2, 0.4), drop(39.2, 0.04, 0.38, 2, 1), drop(47.4, 0.05, 0.4, 2.1, 0.6), drop(55.4, 0.04, 0.37, 1.9, 0.6), drop(63, 0.05, 0.4, 1.8, 0.8), drop(70.2, 0.05, 0.37, 1.6, 0.6), drop(76.8, 0.06, 0.4, 1.4, 0.6), drop(82.8, 0.08, 0.4, 1, 0.4),
    dot(17.4, 0.66, 1.4, 0.9), dot(26.2, 0.64, 1.7, 1.1), dot(35, 0.66, 1.4, 1.2), dot(43.6, 0.62, 2.4, 0.9, -0.1), dot(51.6, 0.64, 1.5, 1.1), dot(59.4, 0.62, 1.7, 0.9), dot(66.8, 0.64, 1.2, 1), dot(73.8, 0.64, 1.1, 0.8),
    dot(-65.6, 0.86, 1.6, 1.2, 0.3), dot(-20.8, 1.36, 1.2, 1, 0.3),
    // せびれの 先
    put([[-24, -16.4], [-20.6, -19.4], [-16, -17], [-17, -14.8], [-20.4, -15.2]]), put([[4.4, -10.6], [7, -13], [10.4, -10], [8, -9]]),
  ];
};
const ZEBRA_PUP = {
  skin: ['#3f3931', '#4a443b', '#3a352f', '#2c2824', '#24211d', '#25211d', '#38332c', '#5f584d'],
  pec: ['#2b2723', '#2f2a25', '#2b2723', '#1e1b18'],
  web: '36,36,34', ray: 'rgba(140,130,112,0.16)', shade: '10,10,10', lift: '136,130,116', dip: 0.14, top: 0, dark: 0.3,
  edge: '#12100e', slit: 'rgba(8,7,6,0.95)', barb: '#544d41', iris: ['#a99c80', '#8d7f63', '#5b503f'], rim: '#0a0908', sheen: 0.18,
  fin: ['rgba(66,60,51,0.1)', '#453f36', '#57503f'], ridge: 0.6,
  ink(ctx, put, F, body) {
    const list = pupMarks(put, F);
    within(ctx, body, () => {
      many(ctx, list, '#f1ede0');
      // 白い ところにも からだの まるみ: せなかの ふちと おなかへ むかって くらく
      glow(ctx, F.line(0.96, -92, 96, 24), 13, '26,26,26', 0.5, 9);
      glow(ctx, F.line(0.02, -92, 96, 24), 4, '26,26,26', 0.3, 6);
    });
  },
  pecInk(ctx, put, pec) {
    within(ctx, pec, () => many(ctx, [[-51.4, 15.4, 2.7, 1.9, 0.7], [-39.6, 18.6, 2.1, 1.5, -0.3], [-41.6, 27.4, 1.4, 1.1, 0.6]].map(([x, y, l, h, a]) => put(ell(x, y, l, h, 12, a))), '#e6e1d2'));
  },
};
const zebraPup = {
  box: [-92, -36, 95, 34],
  draw(ctx) {
    drawZebra(ctx, warp([[-90, 1], [-62, -5.4], [-32, -5], [-4, 1], [24, 7.4], [52, 5.6], [74, -10], [86, -33]], -100, 100), PUP, ZEBRA_PUP);
  },
  marks: [[1, 70, 0], [3, -86, -12]],
};
const zebraShark = {
  group: 'shark', level: 2, similar: ['hornshark', 'thresherShark', 'whaleshark', 'bandedHoundshark'],
  box: [-93, -24, 96, 39],
  draw(ctx) {
    drawZebra(ctx, warp([[-91, 11], [-62, 5], [-30, 0], [2, 0], [34, 7], [64, 6], [92, -12]], -100, 100), ADULT, ZEBRA);
  },
};

// ひれ: すじは つけねから 先へ ひらく。まくは すこし すける。base・tip は 同じ むきに ならべる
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

// ---------- ヨウジウオ ----------
// 写真で はかった 比（全長に たいして）: からだの 高さ 1/35〜1/43（小さな 絵でも 見える ように 1/31 まで 太く した）、あたま 12%（その 6わりが つつの 口）、
// つつの 太さは あたまの 高さの 4わりで 先は 1.2ばいに ゆるく ひろがる、せびれ 38〜48%、尾びれは 長さ 3%・はば 1.5%。目は つつの つけね。えらぶたは ほおの つづきで、あたまの 下の ふちまで ふくらみ、みどりと 金に 光る（ふちを ぐるりと かこむと ボタンに 見えた）。
// ほそい ので、まっすぐ よこに おくと 針や 枝に 見える。S の 字に まげて カードいっぱいに つかい（よこ 158・たて 75 の なかに 長さ 226）、あたま・せびれ・尾びれを 白い 地に 出す。
// アマモは 描かない: からだより 太い 葉を そえると かげ絵で もう1ぴきに 見え、小さくすると ういた 芽に 見えた。さかな 1ぴきを 大きく 出す ほうが 伝わる。
// ヘビと 分ける ために、骨の いたの ふし（わ）と たての かどを はっきり 描き、ふちも ふしごとに ほんの すこし 角ばらせる
const PF_L = 226;
// [x, せなか がわの 高さ, おなか がわの 高さ]
const PF_W = [[0, 1.55, 1.5], [2, 1.7, 1.7], [5, 1.5, 1.55], [10, 1.35, 1.45], [15, 1.6, 1.6], [18, 2.5, 1.9], [21, 3.1, 2.5], [25, 3.3, 3.6], [28.5, 3.4, 3.8], [31.5, 3.5, 3.5], [36, 3.6, 3.5], [50, 3.6, 3.5], [70, 3.7, 3.7], [88, 3.7, 3.7], [100, 3.4, 3.2], [112, 3, 2.8], [140, 2.6, 2.4], [170, 2.1, 2], [195, 1.6, 1.6], [212, 1.25, 1.25], [220, 1.2, 1.2], [226, 1.2, 1.2]];
const PF_TOP = PF_W.map(([x, a]) => [x, -a]);
const PF_BOT = PF_W.map(([x, , c]) => [x, c]);
const PF_RINGS = Array.from({ length: 58 }, (_, i) => 33 + 187 * (1 - (1 - i / 58) ** 1.12)); // うしろほど すこし つまる
const seaweedPipefish = {
  group: 'pipefish', level: 2, similar: ['seahorse', 'razorfish', 'halfbeak'],
  box: [-78, -42, 84, 38],
  draw(ctx) {
    const put = warp([[-76, -14], [-57, -22], [-38, -29], [-20, -28], [-5, -16.5], [8, 2], [22, 21.5], [40, 31], [57, 23], [66.5, 3], [72.5, -20], [81, -39]], 0, PF_L, 160);
    const F = frame(PF_TOP, PF_BOT, put);
    const edge = '#41361a';
    // 尾びれ: ほんとうに 小さい おうぎ
    const fan = [[219, -1], [221.4, -1.35], [224, -1.8], [226.2, -1.7], [227.2, 0], [226.2, 1.7], [224, 1.7], [221.4, 1.3], [219, 1]];
    shape(ctx, put(fan), lgrad(ctx, ...put.at([219, 0]), ...put.at([228, 0]), ['#5d4b26', '#40331a', '#5a4828']), edge, 0.4);
    for (let i = -2; i <= 2; i++) stroke(ctx, put([[221.4, i * 0.3], [226.2 - Math.abs(i) * 0.3, i * 0.62]]), 'rgba(226,208,158,0.4)', 0.28, false);
    // せびれ: すけた ひくい せんす。ほかの ひれは とても 小さい
    const db = [[83, -3], [95, -3], [108.6, -2.4]];
    const dt = [[83.8, -4.4], [87.6, -7.3], [94.6, -8.6], [102.4, -7.6], [107.6, -5], [109.4, -2.6]];
    clearFin(ctx, put(db), put(dt), { tone: ['rgba(190,172,112,0.8)', 'rgba(222,212,170,0.62)', 'rgba(234,228,198,0.55)'], ink: '92,74,34', edge: 'rgba(92,74,34,0.8)', n: 17 });
    // りんかく: ふしごとに ほんの すこし でる
    const rim = (line, d) => PF_RINGS.flatMap((x, i) => { const n = PF_RINGS[i + 1] ?? 221; return [[x, edgeY(line, x) + d * 0.02], [lerp(x, n, 0.55), edgeY(line, lerp(x, n, 0.55)) + d * 0.16]]; });
    const headTop = PF_TOP.slice(0, 10);
    const headBot = PF_BOT.slice(0, 10);
    const face = [[0, 1.5], [-0.8, 0.9], [-1.1, -0.1], [-0.9, -1.1]];
    const body = put([...headTop, ...rim(PF_TOP, -1), [221.4, -1.1], [221.4, 1.1], ...rim(PF_BOT, 1).reverse(), ...headBot.slice().reverse(), ...face.slice(1)]);
    shape(ctx, body, '#a08a48', null);
    skin(ctx, body, F, -1, PF_L, ['#5e4e24', '#705f2d', '#86743a', '#9c8848', '#b4a05c', '#cdbb7c', '#e2d5a2', '#eee5c2', '#e6dab0'], 20, 3);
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
      shape(ctx, snake(put([[-1.2, 0.5], [-0.3, -0.2], [0.7, -1.2], [1.1, -1.8]]), [0.1, 0.42, 0.45, 0.15], 12).outline, 'rgba(56,42,14,0.8)', null); // 口は 先の 上に ななめに ひらく
      // えらぶた: ほおの つづきの ふくらみ。ふちは ぼかし、うしろの はしだけ やわらかい かげ。みどりの こまかい まだらの なかに 光を 1すじ
      const lid = (k) => put([[22.4, 0.8], [24.6, -0.9], [27.4, -1.5], [30, -0.8], [31.4, 1], [31, 3.2], [28.6, 4.6], [24.6, 4.4], [22.6, 2.8]].map(([x, y]) => [27 + (x - 27) * k, 1.6 + (y - 1.6) * k]));
      for (let k = 0; k < 6; k++) shape(ctx, lid(1.06 - k * 0.075), 'rgba(122,134,44,0.22)', null);
      glow(ctx, put([[24, 0], [27, -0.7], [30, 0.2]]), 2, '92,112,30', 0.5, 6);
      many(ctx, Array.from({ length: 90 }, () => { const [a, q] = [rnd() * PI * 2, Math.sqrt(rnd()) * 0.92]; return ragged(put.at, 27 + Math.cos(a) * 4 * q, 1.2 + Math.sin(a) * 2.7 * q, 0.12 + rnd() * 0.14, 0.1 + rnd() * 0.12, rnd, 6, 0.6); }), 'rgba(66,92,24,0.4)'); // つぶは こまかく（大きいと こけや しみに 見える）
      glow(ctx, put([[24.4, 1.7], [26.6, 2.4], [29.4, 2.5]]), 2.2, '226,234,140', 0.85, 7);
      glow(ctx, put([[25.4, 1.9], [27.4, 2.3]]), 0.9, '255,255,226', 0.8, 4);
      glow(ctx, put([[29.4, -1.2], [31.2, 0.4], [31.6, 1.9], [30.8, 3.6]]), 1.3, '60,46,14', 0.75, 6);
      stroke(ctx, put([[20.6, -1.6], [24, -2.6], [30, -2.4]]), 'rgba(66,52,18,0.4)', 0.5);
    });
    softEdge(ctx, body, body, 1.7, 0.36, '50,38,12', 7);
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

export const SPECIES = { baskingShark, zebraShark, seaweedPipefish };
export const MARK_POINTS = {
  baskingShark: [[-76, 8], [-54.6, -4, 1], [-91, -21], [14, 2]],
  zebraShark: [[34, 8], [74, 2], [-6, -6.2, 1], [-83, 3]],
  seaweedPipefish: [[6, -1, -1], [-69, -17], [56.4, 23.6], [80, -36.8]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
baskingShark.alt = baskingClosed;
zebraShark.alt = zebraPup;
