// catalog/deep12.js — しんかいの ずかん画（v0.58.0 で 足す 10種の うち 2種: ナヌカザメ・アカボウクジラ）。きまりは catalog/deep.js の 先頭。
// - 2種とも 写真で からだの 比（あたま・どう・尾・高さ・ひれの 場所）を はかり、その 数で りんかくを 決めた。写真は 形と 色を たしかめた だけで、なぞって いない
// - からだは まっすぐな 紙（サメは よこ -100〜100、クジラは はなさきからの 長さ 0〜190）の 上で 決め、芯の 線（およぐ ときの まがり）に そって まげてから 描く。ひれも もようも いっしょに まがるので、比が くずれない

import {
  PI, shape, stroke, disc, oval, within, trace, lgrad, rgrad, seeded, resample, snake,
} from '../draw.js';
import { edgeY } from './sea.js';

// ---------- 部品 ----------

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// 色の ならびの t（0〜1）の ところの 色
function tint(stops, t) {
  const x = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(x);
  return `rgb(${stops[i].map((v, k) => Math.round(lerp(v, stops[i + 1][k], x - i))).join(',')})`;
}

// 芯の 線で まげる: まっすぐな 紙の x（x0〜x1）を 線の 長さに、y を 線からの よこの ずれに うつす。
// よこも たても 同じ 倍率 s に する（芯が 短いのに 太さが そのまま だと、ずんぐりする ため）
function bend(curve, x0 = -100, x1 = 100, n = 120) {
  const c = resample(curve, n);
  const s = c.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) : 0), 0) / (x1 - x0);
  const dir = c.map((_, j) => {
    const [a, b] = [c[Math.max(0, j - 3)], c[Math.min(n - 1, j + 3)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const at = ([x, y, k]) => {
    const f = ((x - x0) / (x1 - x0)) * (n - 1);
    const i = Math.max(0, Math.min(n - 2, Math.floor(f)));
    const [tx, ty] = mix(dir[i], dir[i + 1], Math.max(0, Math.min(1, f - i)));
    const p = [lerp(c[i][0], c[i + 1][0], f - i) - ty * y * s, lerp(c[i][1], c[i + 1][1], f - i) + tx * y * s];
    return k ? [...p, k] : p;
  };
  const all = (list) => list.map(at);
  return Object.assign(all, { at, s });
}

// せなかの 線 top と おなかの 線 bot の あいだを v = 0（せなか）〜1（おなか）で あらわす
function frame(top, bot, put) {
  const y = (x, v) => lerp(edgeY(top, x), edgeY(bot, x), v);
  const at = (x, v) => put.at([x, y(x, v)]);
  const line = (v, x0, x1, n = 16, dy = 0) => Array.from({ length: n }, (_, i) => { const x = lerp(x0, x1, i / (n - 1)); return put.at([x, y(x, v) + dy]); });
  return { at, line, y };
}

// からだの ぬり: せなかから おなかへ 32だんで 色を かえる（たての グラデーション 1つだと、まがった からだで せなかの 色が ずれる）
function skin(ctx, outline, F, stops, [x0, x1] = [-101, 102], steps = 32, low = 18) {
  const S = stops.map(rgb);
  within(ctx, outline, () => {
    const floor = F.line(1, x0, x1, 16, low).reverse();
    shape(ctx, outline, tint(S, 0), null);
    for (let i = 1; i < steps; i++) shape(ctx, [...F.line(i / steps, x0, x1, 22), ...floor], tint(S, (i + 0.5) / steps), null);
  });
}

// ふちへ むかって くらく なる まるみ（だんの 線が 見えない ように 11だん）
function softEdge(ctx, clip, line, wide, dark, color = '0,0,0', n = 11) {
  within(ctx, clip, () => {
    for (let i = 1; i <= n; i++) stroke(ctx, line, `rgba(${color},${dark / n})`, (wide * 2 * i) / n);
  });
}

// ぼんやりした 光や かげ: 線に そって、ふちの ない まるい ぼかしを かさねる
function glow(ctx, line, r, color, alpha) {
  const len = line.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);
  const n = Math.max(2, Math.round(len / (r * 0.36)));
  const a = alpha / 3; // まんなかでは となりの ぼかしが 3まい くらい かさなる
  for (const [x, y] of resample(line, n)) {
    ctx.fillStyle = rgrad(ctx, x, y, r, [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => `rgba(${color},${(a * (0.5 + 0.5 * Math.cos(t * PI))).toFixed(4)})`));
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// はしが すっと ほそい 線（まるい はしが はだの 上に のると、ペンの かきそこないに 見える）
function taper(ctx, pts, color, w, ends = [0.06, 0.06], n = 30) {
  shape(ctx, snake(pts, [ends[0], w * 0.8, w, w, w * 0.8, ends[1]], n).outline, color, null);
}

// いくつもの 形を 1回で ぬる（1つずつ ぬると おそい）
function many(ctx, list, color) {
  ctx.beginPath();
  for (const p of list) trace(ctx, p, true);
  ctx.fillStyle = color;
  ctx.fill();
}

const fadeIn = (ctx, [p, q], color) => lgrad(ctx, ...p, ...q, [`rgba(${color},0)`, `rgba(${color},1)`]);

// ---------- ナヌカザメ ----------
// 写真（13・14 を 口先と 尾の先で そろえて はかり、06・09 の 生きた すがたで たしかめた）比（全長に たいして。紙は 全長 200）:
// 目 5.3%、えら 14〜20%、むなびれの つけね 20% から（前の ふち 15%・はば 11%。ひろくて まるい）、からだの 高さ 15%（うしろの はんぶんで きゅうに ほそく なり、
// 1つめの せびれの うしろ 5.7%、尾の つけね 3.3%）、1つめの せびれ 51〜62%（高さ 4.5%）、2つめ 66〜75%（高さ 3%。しりびれの ちょうど 上）、はらびれ 49〜59%、
// 尾びれは 79%から。ほとんど まっすぐで、先は 四角く きれて いる。先の 手前に きれこみ。
// - すこし 上から 見た むき（そこで 休む すがた）。あたまは 真横だと くさび形に しか 見えないので、てっぺんを 見せて 目を りんかくから 下げ、はばひろい まるい あたまに する（写真 06・09）
// - うみの ずかんの ドチザメと 分ける: あちらは ほそい からだ・大きな せびれ 2まい・上へ はねる 尾。こちらは まえが ふとく、せびれは まんなかより うしろ、尾は ひくい
const SS_TOP = [[-104, -1], [-100, -2], [-98, -5], [-94, -7.8], [-87, -10], [-78, -11.2], [-66, -13.3], [-52, -15.2], [-36, -15.3], [-20, -14.2], [-6, -12.1], [6, -9.7], [20, -7.2], [32, -5.6], [46, -4.2], [56, -3.6], [70, -4], [85, -4.6], [104, -5]];
const SS_BOT = [[-104, 1], [-100, 1.4], [-97, 4.4], [-90, 7], [-80, 9.4], [-68, 12], [-54, 14.6], [-40, 15.6], [-26, 15.2], [-12, 12.8], [0, 9.8], [10, 7.6], [22, 5.8], [36, 4.6], [48, 3.6], [56, 3.2], [70, 3], [85, 2.4], [104, 3]];
const SS_BODY = [[-100.4, -0.4], [-99.4, -3.2], [-97, -5.9], [-93, -8.3], [-87, -10], [-78, -11.2], [-66, -13.3], [-52, -15.2], [-36, -15.3], [-20, -14.2], [-6, -12.1],
  [2, -10.7], [7, -11.8], [12, -15], [16, -18], [19.6, -19.2], [22.6, -18.2], [23.8, -15], [23.9, -11.4], [25, -8.2], [24.2, -7.6, 1], [20, -7.7], [25.4, -6.6],
  [31, -5.8], [35, -7.6], [39, -10.8], [42.2, -12.2], [44.8, -11.4], [45.8, -8.4], [47.8, -5], [47, -4.5, 1], [44, -4.7], [50, -4],
  [58, -3.6], [66, -4.4], [76, -5.4], [86, -6.1], [94, -6.4], [99, -6.2], [100.8, -4.4], [101, -0.6], [100, 3.4], [98, 4.8], [94.6, 4], [91.6, 2.4, 1], [88.4, 4.6], [84, 6.8], [80.6, 8.6], [78, 11], [76.6, 13.4], [74.2, 14.2], [69.6, 12.6], [63.6, 8.8], [57, 5], [52, 3.6],
  [49.6, 3.9, 1], [48.4, 7], [46.8, 10.2], [44, 10.9], [38.6, 9.2], [33, 6.6], [27, 5.4],
  [20.4, 6.2, 1], [20, 9.6], [18.4, 13.4], [15, 15], [9.6, 14], [3, 11.8], [-4, 11.4], [-12, 12.8], [-26, 15.2], [-40, 15.6], [-54, 14.6], [-68, 12], [-80, 9.4], [-90, 7], [-96, 4.8], [-99.4, 2.2]];
const SS_SKIN = ['#7b634e', '#876e57', '#927860', '#9c8269', '#a68c73', '#b0977f', '#bfa892', '#d8c6b5', '#eee4da', '#f3ece5', '#ece2d9'];
const SS_EDGE = '#33261d';
const SS_DARK = '54,34,20';

// くらい 帯（せなかの くら形 7つと 尾の 先）: [x, はば, 下の はし v, こさ]。写真 13 の 場所: 目の うしろ・くび・せなか 2つ・せびれの 下 2つ・尾の つけね・尾の まんなか
const SS_SADDLES = [[-83, 8, 0.34, 0.6], [-61, 11, 0.5, 0.95], [-38, 12, 0.44, 0.85], [-14, 14, 0.56, 0.95], [13.6, 11.6, 0.62, 1], [39, 11.4, 0.66, 1], [63.6, 8.6, 0.62, 1], [82.4, 7.6, 0.86, 0.95]];
// 1つの 帯の りんかく: ふちは でこぼこ。k = 0（ひろい）〜1（せまい）を かさねて ふちを ぼかす
function saddle(F, put, [x, w, low], wob, k) {
  const g = 1.1 - k * 0.24;
  const side = (dir, q) => [0, 0.17, 0.34, 0.51, 0.68, 0.85].map((t, i) => [x + dir * w * 0.5 * g * wob[(i + q) % wob.length] * Math.sqrt(1 - t * t * 0.7), t * low * (0.55 + g * 0.45)]);
  const [L, R] = [side(-1, 0), side(1, 6)];
  const lift = x > 0 && x < 50 ? 12.4 : 4; // せびれの 下の 帯は ひれの 先まで つづく
  const up = (p) => put.at([p[0], F.y(p[0], 0) - lift]);
  return [...L.slice().reverse().map(([a, v]) => F.at(a, v)), up(L[0]), up(R[0]), ...R.map(([a, v]) => F.at(a, v)), F.at(x + (wob[3] - 1) * w, low * (0.5 + g * 0.45))];
}

// まるい はん点: 大きいのは 全長の 2.5%、小さいのは 0.8%。となりと くっついて ふぞろいな かたまりに なる ものも ある（写真 06・13・14）
let ssSpotCache = null;
function ssSpots(F, put) {
  if (ssSpotCache) return ssSpotCache;
  const rnd = seeded(5812);
  const done = [];
  const blobs = [[], [], [], []];
  const pale = [];
  const clear = (x, y) => Math.hypot((x + 88.6) / 7, (y + 3) / 5) > 1 && !(x < -84 && y > 2) && !(x > -76 && x < -56 && y > 1 && y < 11);
  const wavy = (x, y, r, grow, long, turn, q) => q.map((f, k) => {
    const a = (k / q.length) * PI * 2;
    const [c, s] = [Math.cos(a) * (r * f + grow) * long, Math.sin(a) * (r * f + grow)];
    return put.at([x + c * Math.cos(turn) - s * Math.sin(turn), y + c * Math.sin(turn) + s * Math.cos(turn)]);
  });
  for (let i = 0; i < 5000 && done.length < 104; i++) {
    const x = -98 + rnd() * 160;
    const v = 0.05 + rnd() * 0.62;
    const y = F.y(x, v);
    const want = (x < -72 ? 0.5 : x < 4 ? 1 : 0.4) * (v < 0.52 ? 1 : v < 0.6 ? 0.5 : 0.22);
    if (rnd() > want || !clear(x, y)) continue;
    const r = (0.65 + rnd() ** 1.7 * 1.75) * (x < -76 ? 0.8 : x > 4 ? 0.7 : 1) * (v > 0.54 ? 0.7 : 1);
    if (done.some(([a, b, q]) => Math.hypot(a - x, b - y) < (q + r) * (rnd() < 0.24 ? 0.85 : 1.24) + 0.3)) continue;
    done.push([x, y, r]);
    const squash = 1.05 + rnd() * 0.3;
    const turn = rnd() * PI;
    const q = Array.from({ length: 8 }, () => 0.91 + rnd() * 0.18);
    blobs.forEach((l, m) => l.push(wavy(x, y, r, 0.42 - m * 0.2, squash, turn, q)));
  }
  // あいだの うすい まだら（生きた 1ぴきの 写真 06・09 で めだつ。せなかと かたに 多い）
  for (let i = 0; i < 60; i++) {
    const x = -92 + rnd() * 140;
    const v = 0.04 + rnd() * 0.44;
    const y = F.y(x, v);
    if (!clear(x, y) || done.some(([a, b, q]) => Math.hypot(a - x, b - y) < q + 0.7)) continue;
    pale.push(wavy(x, y, 0.4 + rnd() * 0.5, 0, 1.2 + rnd() * 0.9, rnd() * PI, Array.from({ length: 7 }, () => 0.86 + rnd() * 0.28)));
  }
  ssSpotCache = { blobs, pale };
  return ssSpotCache;
}

// 場所を きめて 打つ はん点 [x, y, 半径]（ひれ・尾）。ふちは 4まい かさねて ぼかす
function softSpots(ctx, put, list) {
  for (const grow of [0.4, 0.18, -0.02, -0.2]) {
    many(ctx, list.map(([x, y, r], i) => Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * PI * 2 + i;
      const q = r * (1 + 0.09 * Math.sin(k * 2.3 + i)) + grow;
      return put.at([x + Math.cos(a) * q * 1.12, y + Math.sin(a) * q]);
    })), `rgba(${SS_DARK},0.27)`);
  }
}

const swellShark = {
  group: 'shark', level: 2, similar: ['cookiecutterShark', 'sixgillShark', 'roughShark'],
  box: [-95, -18, 100, 39],
  draw(ctx) {
    const put = bend([[-96, 5], [-66, 4], [-34, 1], [-4, -1], [22, 1.6], [46, 3], [70, -2.4], [95, -14]]);
    const F = frame(SS_TOP, SS_BOT, put);
    const body = put(SS_BODY);
    skin(ctx, body, F, SS_SKIN);
    const wob = seeded(77);
    within(ctx, body, () => {
      glow(ctx, F.line(0.26, -88, 40, 24), 8, '255,240,222', 0.4); // せなかの てり（帯の 下に しく。上から かけると 帯が 灰いろに ぼける）
      // ひれは からだから つづく 茶いろ（つけねは からだの 色のまま、先へ いくほど こく）
      for (const [p, a, b] of [
        [[[-8, 8], [2, 20], [22, 18], [24, 5]], [8, 8.6], [9, 13.6]],
        [[[24, 3], [40, 15], [52, 13], [54, 2]], [40, 4.4], [40.6, 9.4]],
        [[[52, 0], [70, 18], [82, 16], [106, 8], [106, 1.4], [70, 1.4]], [72, -0.6], [73, 7]]]) {
        shape(ctx, put(p), lgrad(ctx, ...put.at(a), ...put.at(b), ['rgba(150,126,106,0)', 'rgba(150,126,106,0.9)']), null);
      }
      for (const s of SS_SADDLES) {
        const w = Array.from({ length: 13 }, () => 0.8 + wob() * 0.4);
        const n = Math.round(6 * s[3]); // こさは まいすうで かえる（とうめいさを かえると、色が まるめられて 帯ごとに みどりや むらさきに ずれる）
        for (let k = 0; k < n; k++) shape(ctx, saddle(F, put, s, w, k / (n - 1)), `rgba(${SS_DARK},0.2)`, null);
      }
      // 尾の 先と 尾の 下の 葉にも くらい まだら
      for (let k = 0; k < 2; k++) shape(ctx, put([[95.4, -9], [94.6, -3], [95.6, 1], [94.8, 7], [101.6, 7], [101.6, -9]].map(([x, y]) => [x + k * 0.8, y])), `rgba(${SS_DARK},0.5)`, null);
      // 下の 葉は まるい まだら 1つに すると 目玉の もように 見えるので、大小の はん点を くっつける
      softSpots(ctx, put, [[72.6, 7.4, 1.8], [75.8, 11.2, 1.3], [70.4, 10.8, 0.8], [76, 5.2, 0.8], [68.4, 6.4, 0.8], [68, 6.4, 1.1], [84.4, 4, 1.5], [87.6, 2.2, 1.9], [90.4, 1.4, 1.2], [80, 5.4, 0.9], [66, 1.4, 0.8], [77, 2.6, 0.9]]);
      for (let k = 0; k < 5; k++) shape(ctx, put([[95.4 + k * 0.4, -9], [94.6 + k * 0.4, -3], [95.6 + k * 0.4, 1], [94.8 + k * 0.4, 7], [104, 7], [104, -9]]), `rgba(${SS_DARK},0.17)`, null);
      const lobe = [[67.4, 7.2], [69, 4.4], [71.6, 5], [73.6, 3], [76.2, 4], [76, 7], [78, 9.4], [76, 13.6], [72, 13.6], [69.8, 10.4]]; // 下の 葉の まだらは 葉の さきまで（まるく うかぶと 目玉の もように 見える）
      const fold = [[82.4, 4.2], [85, 1.8], [89, 0.6], [91, 2.4], [87, 6], [83, 8]];
      for (let k = 0; k < 5; k++) for (const [q, cx, cy, a] of [[lobe, 73, 8.6, 0.1], [fold, 87, 4, 0.13]]) shape(ctx, put(q.map(([x, y]) => [lerp(cx, x, 1.2 - k * 0.1), lerp(cy, y, 1.2 - k * 0.1)])), `rgba(${SS_DARK},${a})`, null);
      for (let k = 0; k < 5; k++) shape(ctx, put([[95.4 + k * 0.4, -9], [94.6 + k * 0.4, -3], [95.6 + k * 0.4, 1], [94.8 + k * 0.4, 7], [104, 7], [104, -9]]), `rgba(${SS_DARK},0.17)`, null);
      for (let k = 0; k < 9; k++) shape(ctx, put([[67, 6.4], [69.4, 3.2], [73, 3.9], [76.4, 4.6], [77, 8.6], [75.4, 12.4], [71.8, 10.8], [68.8, 9.4]].map(([x, y]) => [lerp(73, x, 1.24 - k * 0.08), lerp(8, y, 1.24 - k * 0.08)])), `rgba(${SS_DARK},0.11)`, null);
      for (let k = 0; k < 5; k++) shape(ctx, put([[95.4 + k * 0.4, -9], [94.6 + k * 0.4, -3], [95.6 + k * 0.4, 1], [94.8 + k * 0.4, 7], [104, 7], [104, -9]]), `rgba(${SS_DARK},0.17)`, null);
      for (let k = 0; k < 5; k++) shape(ctx, put([[68.6, 5.4], [71, 3.4], [75, 3.8], [77.6, 6.6], [77.8, 10.4], [75, 12.4], [71, 10.6], [68.4, 8.4]].map(([x, y]) => [lerp(73.6, x, 1.16 - k * 0.08), lerp(8, y, 1.16 - k * 0.08)])), `rgba(${SS_DARK},0.17)`, null);
      // むなびれの つけねの 上: 茶いろが えらの うしろから ひれまで つづく（写真 13・14。白い おなかの 上に ひれを のせると 切りばりに 見える）
      glow(ctx, put([[-57, 1], [-50, 4.6], [-40, 7]]), 8, '150,124,102', 1.2);
      glow(ctx, put([[62, 2.4], [72, 2], [84, 0.6]]), 5, '150,122,100', 0.7); // 尾は おなかがわも 茶いろがかる
      const { blobs, pale } = ssSpots(F, put);
      many(ctx, pale, 'rgba(232,214,194,0.4)');
      for (const l of blobs) many(ctx, l, `rgba(${SS_DARK},0.27)`);
      // おなかの まるみ
      glow(ctx, F.line(1, -80, 30, 20, 2), 9, '92,68,52', 0.42);
      for (const [x0, x1] of [[4, 22], [32, 46]]) glow(ctx, F.line(0.02, x0, x1, 8), 2.6, SS_DARK, 0.4); // せびれの つけねの くぼみ
      // せびれの うしろの ふちは すけて うすい
      for (const p of [[[21.6, -17], [22.6, -12.6], [23, -9]], [[43.8, -11], [44.8, -8], [46, -5.6]]]) glow(ctx, put(p), 2.6, '214,190,166', 0.8);
      ssRoughSkin(ctx, F);
    });
    softEdge(ctx, body, body, 3.6, 0.36, SS_DARK);
    shape(ctx, body, null, SS_EDGE, 0.55);
    ssHead(ctx, put, F, body);
    ssFin(ctx, put);
  },
};

// ざらざらの はだ: こまかい 光の つぶ（写真 13 で せなか じゅうに 見える）。1つの パスで まとめて 打つ
function ssRoughSkin(ctx, F) {
  const rnd = seeded(911);
  ctx.beginPath();
  for (let i = 0; i < 460; i++) {
    const [x, y] = F.at(-94 + rnd() * 178, 0.03 + rnd() * 0.5);
    ctx.moveTo(x + 0.14, y);
    ctx.arc(x, y, 0.14, 0, PI * 2);
  }
  ctx.fillStyle = 'rgba(255,240,224,0.3)';
  ctx.fill();
}

// 顔: 目は りんかくから 下げた ところに ほそながく（ねこの ような よこの すきま）。口は あごの 下の ひろい 弓。えらは 5つ、うしろの 2つは むなびれの つけねの 上
function ssHead(ctx, put, F, body) {
  within(ctx, body, () => {
    const mouth = put([[-97.2, 3.6], [-93.4, 5.1], [-88, 6], [-83, 6.5], [-79.4, 6.7]]);
    glow(ctx, mouth.map(([x, y]) => [x, y + 1.2]), 1.8, '255,250,244', 0.8);
    taper(ctx, mouth, 'rgba(58,38,28,0.85)', 0.6, [0.1, 0.1]);
    // はなの あなの ひだ
    taper(ctx, put([[-97.6, 0.4], [-95.6, 1.4], [-94.4, 3]]), 'rgba(58,38,28,0.8)', 0.7, [0.1, 0.1], 12);
    for (const [x, a, b] of [[-73, 0.5, 0.74], [-69.6, 0.49, 0.74], [-66.2, 0.49, 0.72], [-63.2, 0.49, 0.69], [-60.6, 0.5, 0.65]]) {
      const cut = (dx) => put([[x + 1.2 + dx, F.y(x, a)], [x + dx, F.y(x, (a + b) / 2)], [x + 0.9 + dx, F.y(x, b)]]);
      glow(ctx, cut(1), 1.7, SS_DARK, 0.5);
      taper(ctx, cut(-0.7), 'rgba(248,236,222,0.75)', 0.8, [0.1, 0.1], 12);
      taper(ctx, cut(0), 'rgba(44,28,20,0.9)', 0.75, [0.1, 0.1], 12);
    }
  });
  const [x, y] = put.at([-88.4, -2.8]);
  // 両はしは まるめる（とがらせると お化粧を した 人の 目に 見える）
  const lens = (rx, up, dn) => [[x - rx, y + 0.5], [x - rx * 0.72, y - up * 0.55], [x - rx * 0.1, y - up], [x + rx * 0.62, y - up * 0.8], [x + rx, y - 0.4], [x + rx * 0.66, y + dn * 0.7], [x, y + dn], [x - rx * 0.66, y + dn * 0.86]];
  glow(ctx, [[x - 2.6, y + 1.4], [x, y + 1.8], [x + 3, y + 0.8]], 3, '236,218,198', 0.8); // 目の 下の 白っぽい ひだ
  glow(ctx, [[x - 2.4, y - 1.6], [x + 0.4, y - 2], [x + 2.6, y - 1.6]], 2, SS_DARK, 0.5); // まぶたの かげ
  shape(ctx, lens(3.3, 1.75, 1.6), '#2a1d15', null);
  shape(ctx, lens(2.85, 1.36, 1.24), rgrad(ctx, x - 0.8, y - 0.4, 3, ['#8aa08c', '#62806f', '#3d5347']), null);
  shape(ctx, lens(2, 0.74, 0.7), '#0c0f0c', null);
  disc(ctx, x - 0.8, y - 0.6, 0.36, 'rgba(255,255,255,0.9)');
  oval(ctx, ...put.at([-82.8, -1.4]), 0.9, 0.6, '#1c130d', null, 0, 0.3); // 目の うしろの 水を すう あな
}

// 手前の むなびれ: ひろくて まるい。そこへ ひろげて ついた 形。つけねは からだに とけこませ、前の ふちだけ えらの うしろから はっきり 出る
function ssFin(ctx, put) {
  const fin = put([[-59.6, 5.4], [-61.6, 8.6, 1], [-58.4, 13.6], [-53, 20.8], [-46.6, 28], [-40.4, 33.4], [-35.6, 35.6], [-31.4, 34.6], [-27, 30], [-23, 24], [-21.4, 19.6], [-23.4, 16], [-30, 12.6], [-39, 9.4], [-46.6, 6.6], [-53, 4.6]]);
  const [root, tip] = [put.at([-51.4, 5]), put.at([-32, 31])];
  // からだに おちる かげ
  within(ctx, put(SS_BODY), () => glow(ctx, put([[-42, 7], [-32, 10], [-22, 13.4]]), 4, SS_DARK, 0.6));
  shape(ctx, fin, fadeIn(ctx, [mix(root, tip, -0.02), mix(root, tip, 0.12)], '150,124,102'), null);
  within(ctx, fin, () => {
    shape(ctx, fin, fadeIn(ctx, [mix(root, tip, 0.3), tip], '122,96,76'), null);
    // ひれの すじ: つけねから おうぎに うすく
    const far = resample([[-53, 21], [-43, 31], [-34, 34], [-27, 28], [-23, 20]], 11);
    far.forEach((q, i) => { const p = [lerp(-55, -35, i / 10), 11 + Math.sin((i / 10) * PI) * 2]; taper(ctx, put([p, mix(p, q, 0.5), q]), 'rgba(60,40,28,0.13)', 0.7, [0.05, 0.05], 12); });
    const dark = [[-55, 13, 1.7], [-49.6, 17, 1.2], [-51.4, 20.6, 1.5], [-46, 23.4, 1.9], [-44.6, 15, 1.4], [-40.4, 19.6, 1.8], [-41.4, 28, 1.4], [-36.6, 25, 1.3], [-36.2, 30.8, 1.8], [-34.6, 18.4, 1.5], [-31.2, 27.4, 1.6], [-31.4, 22, 0.9], [-37.6, 13.6, 1.2]];
    softSpots(ctx, put, dark);
    glow(ctx, put([[-58, 13], [-50, 23], [-42, 30.6]]), 3.4, '255,240,222', 0.3); // 前の ふちの てり
    glow(ctx, put([[-28.6, 31], [-28, 24], [-31, 17]]), 3.6, '226,204,180', 0.55); // うしろの ふちは うすい
  });
  softEdge(ctx, fin, fin.slice(2, 14), 2.4, 0.3, SS_DARK, 9);
  // つけねの 上は 線で かこまず、弓なりの やわらかい くぼみだけ（線で かこむと はりつけた 部品に 見える）
  const crease = put([[-61.4, 8.4], [-59, 5.8], [-53.4, 4.6], [-46.6, 6.4], [-39, 9.2], [-27.6, 13.6]]);
  for (let k = 1; k <= 5; k++) taper(ctx, crease, `rgba(${SS_DARK},0.07)`, 0.55 * k, [0.1, 0.1]);
  shape(ctx, snake(crease, [0.1, 0.3, 0.42, 0.5, 0.55, 0.55], 30).outline, 'rgba(51,38,29,0.72)', null);
  taper(ctx, put([[-61.4, 8.4], [-60.8, 10.4], [-58.4, 13.6], [-53, 20.8]]), SS_EDGE, 0.5, [0.1, 0.5]);
  stroke(ctx, fin.slice(1, 13), fadeIn(ctx, [mix(root, tip, -0.06), mix(root, tip, 0.14)], '51,38,29'), 0.55);
}

// ---------- ナヌカザメの たまご（2まいめ） ----------
// 写真 01（からの たまご）を はかった比（長さ = 1。紙は 84）: いちばん 広い はば 0.46（上から 3分の 1）、下から 6分の 1の ところで くびれて 0.26、口の りょうはしが ひろがって 0.29。
// 上の はしは ほそく まるい。クリームいろで つやが あり、たての こまかい すじ。両はしから ちぢれた 金茶の ひもが 出て、えだに まきつく。
// - 左右対称の まくらに すると キャンディーの つつみに 見える。上は まるく とじ、下は 角の ある 口、と ちがえる
// - 中に 子どもの 影と きいろい たまごの きみを うすく すかす（サメの 子が 育つ たまごだと 分かる ように。からの いろは にごった まま）
const EG_R = [[-0.6, 0], [-0.2, 3.4], [2, 7.6], [6.4, 12], [13, 15.8], [20, 18.2], [28, 19.2], [37, 18.8], [47, 17], [57, 14.4], [65, 11.8], [70.6, 10.8], [75.4, 11.4], [79.6, 13], [83, 13.4], [84.6, 11.6], [83.6, 8.4], [81.4, 5], [80.6, 0]];
const EG_L = [[81.4, -5], [83.4, -8.2], [84.2, -11.2], [82.2, -13], [78.6, -12.4], [74.4, -10.8], [69.6, -10.6], [63.6, -12.2], [56, -14.8], [46, -17.6], [36, -19.4], [27, -19.6], [19, -18.2], [12, -15.4], [6, -11.4], [1.8, -7], [-0.2, -3.2]];
const EG_CASE = [...EG_R, ...EG_L];
const EG_EDGE = '#8a6a2e';

// ちぢれた ひも: 線 path に そって らせんを まく。n = まき数、R = 半径（はじめ・おわり）。手前の 部分と むこうの 部分に 分けて かえす（えだを はさんで 描く ため）
function coil(path, n, [r0, r1], phase = 0, squash = 0.55) {
  const N = Math.round(n * 14);
  const c = resample(path, N + 1);
  const parts = { front: [], back: [] };
  let run = null;
  let side = null;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = phase + t * n * PI * 2;
    const [p, q] = [c[Math.max(0, i - 1)], c[Math.min(N, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [ux, uy] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const r = lerp(r0, r1, t) * (0.86 + 0.24 * Math.sin(i * 0.31 + phase)); // まきの 大きさを ふぞろいに（そろうと ばねに 見える）
    const pt = [c[i][0] - uy * Math.sin(a) * r + ux * Math.cos(a) * r * squash, c[i][1] + ux * Math.sin(a) * r + uy * Math.cos(a) * r * squash];
    const now = Math.cos(a) > 0 ? 'front' : 'back';
    if (now !== side) {
      run?.push(pt);
      run = [pt];
      parts[now].push(run);
      side = now;
    } else run.push(pt);
  }
  return parts;
}

// ひもを 引く: こい ふち → 金茶 → ほそい てり
function strands(ctx, runs, w, dim = false) {
  const coats = dim ? [['#6d5122', 1.6], ['#a07c37', 1]] : [['#6d5122', 1.6], ['#c39a48', 1], ['rgba(255,240,196,0.65)', 0.3]];
  for (const l of runs) { // 1まきずつ 重ねる（ぜんぶ まとめて 引くと、まきの かさなりが つぶれて あみに 見える）
    for (const [color, k] of coats) stroke(ctx, l, color, w * k);
  }
}

// ヤギ（うみの おうぎ）の えだ: [芯, はじめの 太さ, おわりの 太さ]
const EG_STEM = [[37, 62], [33.4, 44], [31, 26], [31.4, 6], [27, -14], [17, -32], [4, -47], [-10, -58]];
const EG_TWIGS = [[[[31.6, 34], [40, 26], [45, 14], [46.6, 0]], 2.6, 1.2], [[[43.8, 18], [51, 12], [55, 4]], 1.9, 1], [[[31.4, 8], [39, -2], [43, -14], [44, -28]], 2.4, 1.1], [[[42, -10], [49.4, -17], [53, -26]], 1.8, 1],
  [[[24, -20], [30, -32], [32, -46]], 2.1, 1], [[[10, -41], [13.6, -51], [14, -60]], 1.9, 1], [[[34.6, 50], [42, 45], [48, 37]], 2, 1]];

function drawSharkEgg(ctx) {
  const put = bend([[-29, -39], [-22, -12], [-13, 15], [-2, 43]], 0, 84);
  const body = put(EG_CASE);
  const s = put.s;
  // ひも: 上は たまごの ほそい はしから えだの 上へ、下は 口の りょうはしから 幹へ
  const top = [coil([[-27.6, -42], [-30, -49], [-25, -55.4], [-16, -58], [-9, -57]], 9, [1.9, 2.7], 0.6, 1), coil([[-9.6, -57.6], [-2, -52.4], [6, -45.4], [13, -37]], 6.4, [3.3, 2.9], 1.2)];
  const low = [coil([[-2, 44], [3, 51], [11, 55], [20, 53.6], [27, 48.6], [32.4, 42]], 12.6, [1.7, 2.6], 0.2, 1), coil([[33.4, 43], [31.6, 34], [31, 25], [31, 17]], 5.6, [3.8, 3.3], 2)];
  const second = coil([[5, 39], [10, 43.4], [17, 44.4], [24, 41], [30, 36]], 8.4, [1.4, 2.1], 2.4, 1);
  strands(ctx, [...top[1].back, ...low[1].back], 1, true);
  // えだ
  const wood = [[EG_STEM, 5, 2], ...EG_TWIGS].map(([l, a, b]) => snake(l, [a, lerp(a, b, 0.4), b], 26).outline);
  for (const l of wood) shape(ctx, l, '#b9796a', '#7f4a40', 0.5);
  many(ctx, wood, '#b9796a');
  within(ctx, wood[0], () => glow(ctx, EG_STEM.map(([x, y]) => [x - 1, y]), 2.4, '255,226,210', 0.7));
  egPolyps(ctx);
  strands(ctx, [...top[0].back, ...top[0].front, ...second.back, ...second.front, ...low[0].back, ...low[0].front], 0.85);
  strands(ctx, [...top[1].front, ...low[1].front], 1);
  // から
  const [a, b] = [put.at([36, -20]), put.at([36, 20])];
  shape(ctx, body, lgrad(ctx, ...a, ...b, ['#cfae66', '#e6d096', '#f3e6bf', '#f7eecf', '#f1e2b6', '#e2ca8c', '#c6a258']), null);
  within(ctx, body, () => {
    egEmbryo(ctx, put, s);
    egLines(ctx, put);
    // 上の はしと 下の 口は こい（ひもが 出る ところ）
    glow(ctx, put([[1.4, -1], [1.4, 1.4]]), 5, '88,62,24', 1.1);
    glow(ctx, put([[78, -8], [76.4, 0], [78, 8]]), 5, '104,74,28', 0.7);
    shape(ctx, put([[82.8, -10.8], [80, -7], [78.4, 0], [80, 7], [82.6, 11.4], [85, 6], [84, 0], [85, -6]]), 'rgba(84,58,22,0.85)', null); // 口の あな
    // つや
    taper(ctx, put([[11, 7], [20, 11.6], [32, 13.4], [45, 12]]), 'rgba(255,255,255,0.42)', 3, [0.1, 0.1]);
    taper(ctx, put([[12, 7.6], [20, 11.4], [30, 13]]), 'rgba(255,255,255,0.65)', 1.2, [0.1, 0.1]);
  });
  softEdge(ctx, body, body, 3.4, 0.4, '112,78,28');
  // 両わきの ふちの すじ（からの あわせめ）
  for (const q of [EG_R.slice(3, 15).map(([u, v]) => [u, v - 2.5]), EG_L.slice(4, 15).map(([u, v]) => [u, v + 2.5])]) {
    taper(ctx, put(q), 'rgba(122,88,34,0.5)', 0.5, [0.05, 0.05], 40);
    taper(ctx, put(q.map(([u, v]) => [u, v - Math.sign(v) * 0.7])), 'rgba(255,250,226,0.6)', 0.6, [0.05, 0.05], 40);
  }
  shape(ctx, body, null, EG_EDGE, 0.6);
  // 口の ふちの 手前を 通る ひもの つけね
  strands(ctx, [put([[82.6, -11], [80.4, -6], [82, -1], [86, 0.6]]), put([[83.4, 11.4], [81, 7], [82.4, 2.6], [86.4, 2]])], 1.1);
  strands(ctx, [put([[1.6, 1], [-1.6, 1.2], [-4.6, -1]]), put([[2, -1.4], [-1.4, -1.8], [-4, 0.4]])], 1.1);
}

// からの たての すじ: 形に そって ほそく。まんなかほど うすく
function egLines(ctx, put) {
  const rnd = seeded(12);
  for (let i = 0; i < 21; i++) {
    const f = -0.86 + (i / 20) * 1.72 + (rnd() - 0.5) * 0.05;
    const l = [6, 18, 32, 46, 60, 71, 78].map((u) => [u, edgeY(f > 0 ? EG_R : EG_L.slice().reverse(), u) * Math.abs(f)]);
    taper(ctx, put(l), `rgba(128,94,38,${(0.13 + Math.abs(f) * 0.14 + rnd() * 0.05).toFixed(3)})`, 0.34, [0.05, 0.05], 26);
  }
}

// すけて 見える 子ども: 体を まるめ、せなかに 帯（小さい ころは はん点が なく 帯だけ。写真 02・11）。おなかに きみの ふくろ
function egEmbryo(ctx, put, s) {
  const spine = put([[65, -2.4], [58, -5.8], [48, -8.6], [36, -9.2], [25, -6.4], [17.4, 0], [17.6, 7], [24, 10.4], [31, 9.6]]);
  const wide = [6.4, 11.4, 11, 9.6, 7.6, 5.8, 4.2, 3, 1.6].map((w) => w * s);
  const [yx, yy] = put.at([48, 6]);
  for (let k = 0; k < 5; k++) oval(ctx, yx, yy, (9.4 - k * 0.5) * s, (7.8 - k * 0.5) * s, 'rgba(226,150,34,0.13)', null, 0, 1.2);
  // むなびれ・2つの せびれ・尾びれ（ひれが ないと 青むしに 見える）
  const fins = [[[55, -2.4], [50, 3], [45.6, 5], [44.4, 2.4], [47, -3.4]], [[27, -10.4], [21.6, -13], [20, -11.6], [21.4, -6.4]], [[15.4, -3.6], [11, -1.8], [11.6, 0.2], [15.6, 1.4]], [[27, 9], [32, 4.4], [34.6, 5], [34.4, 9.4], [38, 10.8], [37, 12.6], [31, 12.4]]].map((q) => put(q));
  const B = snake(spine, wide, 44);
  for (let k = 0; k < 6; k++) {
    const g = 1.16 - k * 0.07;
    shape(ctx, snake(spine, wide.map((w) => w * g), 40).outline, 'rgba(98,66,38,0.11)', null);
  }
  many(ctx, fins, 'rgba(98,66,38,0.28)');
  within(ctx, B.outline, () => {
    for (const [i, w] of [[9, 3], [15, 3], [21, 2.8], [26, 2.4], [31, 2.2], [36, 1.8]]) glow(ctx, [B.up[i], B.c[i], B.down[i]], w * 1.25 * s, '70,44,24', 0.6);
  });
  const [ex, ey] = put.at([61.4, -1.4]);
  oval(ctx, ex, ey, 1.05, 0.75, 'rgba(44,28,16,0.75)', null, 0, 1);
}

// えだの ポリプ（こまかい つぶ）
function egPolyps(ctx) {
  const rnd = seeded(31);
  const pts = [];
  for (const [l, w] of [[EG_STEM, 1.7], ...EG_TWIGS.map(([q]) => [q, 0.7])]) {
    for (const [x, y] of resample(l, l === EG_STEM ? 90 : 26)) pts.push([x + (rnd() - 0.5) * w * 2, y + (rnd() - 0.5) * 1.4, 0.24 + rnd() * 0.2]);
  }
  ctx.beginPath();
  for (const [x, y, r] of pts) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, PI * 2); }
  ctx.fillStyle = 'rgba(246,214,200,0.75)';
  ctx.fill();
}

// ---------- アカボウクジラ ----------
// 写真（01 で ぜんしん、04・05 で あたまと せびれ、06 で むなびれと 目、03・08 で きずあと を はかった）比（はなさき〜尾の うしろの ふち = 1。紙は 190）:
// からだの 高さ 0.18（いちばん 太いのは まんなかより 少し 前。両はしへ なめらかに ほそく なる）、口の おわり 0.066、目 0.13、むなびれの つけね 0.18〜0.22・長さ 0.09・はば 0.035、
// せびれは 0.65 から はじまり 高さ 0.05（からだの 高さの 4ぶんの 1）、尾びれは 0.9 から・はば 0.23。尾びれの まんなかに 切れこみは なく、うしろの ふちは ほぼ まっすぐ（写真 01）。
// - くちばしは みじかく、おでこへ なだらかに つづく（だんを つけると イルカ、まるく ふくらませると ハナゴンドウに 見える）
// - 年を とった オス: あたまと くびの 上が 白く、からだは あたたかい 灰いろがかった 茶いろ。オスどうしの はの あとの ほそい 白い すじ（2ほん ならぶ ものも ある）と、
//   サメに かまれた あとの まるい 白い てん。すじは からだの むきに ゆるく そわせ、こうしに しない
// - 深く もぐりはじめる ところ: あたまを 下げ、せなかを 弓なりに。尾びれは 水平なので、ななめ 上から 見た 三日月に する（まよこの 三角に すると 魚の 尾に 見える）
const CW_TOP = [[-4, -1], [0, -2], [1, -3.5], [4, -4.7], [7, -5.6], [10, -7.4], [13, -9.9], [17, -12.4], [21, -13.7], [25, -14], [29, -14.2], [35, -15.4], [45, -17.4], [58, -19], [74, -19.6], [90, -19], [106, -17.2], [120, -14.6], [134, -10.8], [146, -7.6], [158, -5.2], [168, -4.4], [178, -5], [206, -15]];
const CW_BOT = [[-4, 0.6], [0, 1], [2, 2.5], [6, 3.9], [10, 5.7], [15, 8.5], [22, 11.2], [32, 12.8], [46, 14.4], [62, 15], [80, 14.6], [98, 12.8], [116, 10.2], [134, 7.6], [150, 5.6], [162, 4.4], [170, 5], [178, 9], [206, 22.4]];
const CW_FIN = [[122, -14.2], [126.4, -14.4], [130.6, -16], [134.4, -18.4], [138, -20.4], [141.4, -21.2], [142.2, -20.2], [140.6, -18], [139.6, -15.2], [139.8, -12.4], [142.4, -9.6], [146.6, -7.6]];
const CW_FLUKE = [[172.6, -5], [178, -8.4], [184.6, -11.8], [192, -14.4], [200.6, -15.8], [198.8, -12], [196.8, -6.8], [195.8, -1.8], [195.8, 3], [197.2, 8.6], [199.8, 14.2], [203.2, 19.4], [207.6, 23.8], [198.8, 24], [189.6, 21.2], [181.6, 15.8], [175.6, 9.4], [170.4, 5.2]];
const CW_BODY = [...CW_TOP.slice(1, 18), ...CW_FIN, ...CW_TOP.slice(20, 22), ...CW_FLUKE, ...CW_BOT.slice(2, 16).reverse()];
const CW_SKIN = ['#a0978d', '#958b81', '#8a8076', '#81776d', '#7b7167', '#786e65', '#7a7067', '#81786f', '#8c837a', '#978e85', '#9d948b'];
const CW_EDGE = '#3a332d';
const CW_DARK = '48,41,36';
const CW_WHITE = '247,242,231';

// 両はしの とがった 細い すじを 1つの パスに まとめて ぬる（1本ずつ ぬると おそい）
function scratches(ctx, list, color) {
  ctx.beginPath();
  for (const [line, w] of list) {
    const n = line.length - 1;
    const side = (k) => line.map((p, i) => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const h = k * w * Math.min(1, 0.12 + Math.sin((i / n) * PI) * 1.8) * 0.5;
      return [p[0] - ((b[1] - a[1]) / l) * h, p[1] + ((b[0] - a[0]) / l) * h];
    });
    [...side(1), ...side(-1).reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// 1本の すじ: まんなか (x, y)・むき a・長さ len・まがり bow・ゆれ wave
const scar = (x, y, a, len, bow, wave = 0) => Array.from({ length: 11 }, (_, i) => {
  const t = i / 10 - 0.5;
  const v = (bow * (0.25 - t * t) + wave * Math.sin(t * 7)) * len;
  return [x + Math.cos(a) * t * len - Math.sin(a) * v, y + Math.sin(a) * t * len + Math.cos(a) * v];
});

// きずあと: [うすい, ふつう, 新しくて 白い]。大きい すじは 場所を 1つずつ きめる（らんすうだと かさなって こうしに なる）
let cwScarCache = null;
function cwScars(put) {
  if (cwScarCache) return cwScarCache;
  const rnd = seeded(5858);
  const sets = [[], [], []];
  const add = (tone, x, y, a, len, bow, w, wave) => sets[tone].push([put(scar(x, y, a, len, bow, wave)), w]);
  for (const [x, y, a, len, bow, w, wave] of [
    [53, -8, 0.24, 38, 0.2, 0.46, 0.015], [58, 4, -0.34, 31, -0.24, 0.42, 0.01], [76, -11, 0.1, 42, -0.16, 0.46, 0.015], [84, -1, 0.5, 27, 0.24, 0.42, 0], [80, 8, -0.12, 36, 0.18, 0.44, 0.015],
    [101, -8, -0.3, 31, 0.24, 0.44, 0.01], [108, 1, 0.2, 34, -0.22, 0.44, 0.015], [119, -5, 0.42, 20, 0.2, 0.38, 0], [130, 0, -0.14, 27, 0.2, 0.4, 0], [67, -2, 0.95, 19, 0.34, 0.38, 0], [95, 2, -0.9, 18, 0.3, 0.38, 0], [148, -1, 0.08, 20, -0.18, 0.34, 0]]) {
    add(2, x, y, a, len, bow, w, wave);
  }
  // 2ほん ならぶ すじ（オスの したあごの 先の 2ほんの は）
  for (const [x, y, a, len, bow] of [[64, -14, 0.24, 19, 0.2], [92, 6.6, -0.3, 17, -0.22], [112, -11, 0.16, 16, 0.2], [44, 4, 0.5, 14, 0.24]]) {
    for (const k of [0, 1.3]) add(1, x - Math.sin(a) * k + k * 0.6, y + Math.cos(a) * k, a, len * (k ? 0.8 : 1), bow, 0.32);
  }
  // 古くて うすい すじ: ますめごとに まばらに
  for (let i = 0; i < 17; i++) {
    for (let j = 0; j < 4; j++) {
      if (rnd() < 0.24) continue;
      const x = 38 + (i + rnd()) * 7;
      const v = (j + rnd()) / 4;
      const y = lerp(edgeY(CW_TOP, x) + 2, edgeY(CW_BOT, x) - 2, v);
      const a = (v - 0.45) * -0.3 + (rnd() - 0.5) * (rnd() < 0.75 ? 0.9 : 2.4);
      add(rnd() < 0.7 ? 0 : 1, x, y, a, 9 + rnd() ** 1.3 * 21, (rnd() - 0.5) * 0.6, 0.18 + rnd() * 0.12, (rnd() - 0.5) * 0.04);
    }
  }
  cwScarCache = sets;
  return sets;
}

// サメに かまれた まるい あと: [x, y, 半径, ほそながさ, むき]
const CW_SPOTS = [[47, -2, 0.9, 1.3, 0.4], [55, -13, 0.8, 1.2, 0.2], [57, 8.6, 1.1, 1.3, -0.3], [66, 1, 1.25, 1.2, 0.8], [71, -6, 0.75, 1.5, 0.1], [76, 2.8, 0.85, 1.2, 0.5], [81, -14, 0.9, 1.4, 0.2], [87, 5, 1.2, 1.25, -0.4], [91, -5, 1, 1.3, 1],
  [97, 8.4, 0.8, 1.3, 0], [102, -4.4, 1.15, 1.2, 0.4], [110, 5, 0.85, 1.4, -0.2], [115, -2, 0.75, 1.2, 0.6], [123, -8, 0.95, 1.3, 0.3], [126, 4.4, 0.8, 1.3, 0], [136, -4, 0.8, 1.3, 0.2]];

const CW_CURVE = [[-90, 25], [-64, 21], [-34, 11], [-4, -1], [28, -11.6], [58, -19], [90, -24]];

const beakedWhale = {
  group: 'whale', level: 2, similar: ['greenlandShark', 'sixgillShark', 'megamouth'],
  box: [-89, -39, 111, 45],
  draw(ctx) {
    const put = bend(CW_CURVE, 0, 190);
    const F = frame(CW_TOP, CW_BOT, put);
    const body = put(CW_BODY);
    // むこうがわの むなびれ: 手前より 少し 前へ。先だけ のぞく
    const far = put([[31.6, 9], [31.6, 14], [32.8, 18.8], [35, 22.6], [37.4, 23.8], [38.8, 21.8], [39, 16.4], [38.6, 10]]);
    shape(ctx, far, lgrad(ctx, ...put.at([34, 12]), ...put.at([38, 23]), ['#4a423b', '#584f48']), CW_EDGE, 0.45);
    skin(ctx, body, F, CW_SKIN, [-1, 206], 32, 6);
    within(ctx, body, () => {
      // せびれ・尾びれは こい
      glow(ctx, put([[132, -17], [137, -20], [141, -22]]), 7, CW_DARK, 1.2);
      glow(ctx, put([[150, 0], [166, 0], [176, 1]]), 9, CW_DARK, 0.4);
      for (const l of [[[182, -7], [190, -10], [198, -12]], [[182, 11], [190, 16.6], [201, 20]], [[190, 2.4], [193, 2.6], [196, 2.8]]]) glow(ctx, put(l), 8, CW_DARK, 0.75);
      // あかるい せなかの てりと おなかの かげ
      glow(ctx, F.line(0.14, 40, 120, 20), 9, '255,250,240', 0.4);
      glow(ctx, F.line(1, 40, 160, 24, 1), 7, CW_DARK, 0.5);
      cwHeadWhite(ctx, F, put);
      const sets = cwScars(put);
      sets.forEach((l, i) => scratches(ctx, l, `rgba(247,243,235,${[0.34, 0.55, 0.88][i]})`));
      for (const [x, y, q, long, a] of CW_SPOTS) {
        const [px, py] = put.at([x, y]);
        // ふちは ぼかす（はっきりした わを つけると 目玉に 見える）
        for (let k = 0; k < 4; k++) oval(ctx, px, py, q * long * 0.9 + 0.3 - k * 0.16, q * 0.9 + 0.3 - k * 0.16, 'rgba(249,245,237,0.4)', null, 0, a - 0.35);
      }
      // 尾びれの まんなかの もりあがり（からだが 尾びれの 上に のって つづく。水平な ひれだと わかる）
      glow(ctx, put([[150, -2], [166, -0.6], [186, 1.6]]), 5, '255,250,240', 0.26);
    });
    softEdge(ctx, body, body, 4.4, 0.34, CW_DARK);
    within(ctx, body, () => glow(ctx, put([[4, -1.6], [12, -4], [20, -8], [29, -10]]), 6, '255,251,240', 0.8)); // 光の あたる おでこは 白く（ふちの まるみで 灰いろに しずむ のを もどす）
    shape(ctx, body, null, CW_EDGE, 0.55);
    cwFace(ctx, put, body);
    cwFlipper(ctx, put);
  },
};

// 白い あたま: さかいめは 目の うしろから くびの 上へ ななめ（上ほど うしろまで 白い）。20まいを 少しずつ ずらして かさね、線に しない
function cwHeadWhite(ctx, F, put) {
  const edge = [[52, -26], [48, -18], [42, -13], [35.6, -8], [30, -3.4], [27.6, 1.6], [28.4, 6.4], [30, 11], [32, 18]];
  for (let k = 0; k < 20; k++) {
    const d = (k - 8) * 0.8;
    shape(ctx, put([[-2, -20], ...edge.map(([x, y], i) => [x - d * (i < 4 ? 1.7 : 1) + Math.sin(i * 2.4 + 1) * 1.1, y]), [-2, 12]]), `rgba(${CW_WHITE},0.165)`, null);
  }
  glow(ctx, put([[33, 9], [42, 11.6], [54, 13]]), 6, CW_WHITE, 0.6); // のどから むねへ 白っぽさが のこる
}

function cwFace(ctx, put, body) {
  const [ex, ey] = put.at([25, -1]);
  within(ctx, body, () => {
    // あごの 下と 口の うしろの やわらかい かげ
    glow(ctx, put([[7, 5.6], [14, 9], [24, 12.4]]), 4.4, '112,100,98', 0.4);
    // くびの うすい しわと、いきを する あなの うしろの くぼみ
    glow(ctx, put([[33, -11.6], [34.6, -7], [34.6, -2]]), 2.6, CW_DARK, 0.26);
    glow(ctx, put([[27, -14.6], [30, -14.4], [33, -15]]), 2.8, CW_DARK, 0.5);
    // のどの みぞ（ハの字の かたがわ）
    taper(ctx, put([[13, 6.4], [18, 8.6], [24, 10.4]]), 'rgba(92,78,72,0.3)', 0.5, [0.05, 0.05]);
    // 目の まわりの くらい ところ
    glow(ctx, put([[23.4, -1.2], [25.4, -0.8], [28, 0]]), 4, '62,52,46', 1.1);
    glow(ctx, put([[28, 1], [30, 3]]), 4, '62,52,46', 0.5);
  });
  // 口: 先から ひくく すすみ、おわりが 少し 上がる（この 種類の 顔。わらいの 弓には しない）
  const mouth = put([[0.4, -0.6], [3.4, 0.3], [7, 1.1], [10.6, 1.5], [13.6, 1.3]]);
  within(ctx, body, () => glow(ctx, mouth.map(([x, y]) => [x + 0.3, y + 1]), 1.5, '110,96,90', 0.4));
  taper(ctx, mouth, 'rgba(66,54,48,0.9)', 0.6, [0.4, 0.08]);
  oval(ctx, ex, ey, 1.35, 1.05, '#15110f', null, 0, -0.3);
  disc(ctx, ex - 0.4, ey - 0.4, 0.28, 'rgba(255,255,255,0.88)');
}

// 手前の むなびれ: 小さく ほそく、先は まるい。からだの ひくい ところから 生え、つけねは はだに とけこむ
function cwFlipper(ctx, put) {
  const fin = put([[35.4, 5.4], [35.2, 9.4], [37, 14], [40.4, 19], [44.6, 23.4], [48.6, 26], [51.4, 26], [52, 23.6], [50.6, 19.4], [48, 14.6], [45.4, 10], [42.6, 6.4], [38.8, 4.4]]);
  const [root, tip] = [put.at([39, 6]), put.at([50.4, 25.4])];
  within(ctx, put(CW_BODY), () => glow(ctx, put([[44, 9], [48, 12], [52, 15]]), 4, CW_DARK, 0.5));
  shape(ctx, fin, fadeIn(ctx, [mix(root, tip, 0.04), mix(root, tip, 0.4)], '104,94,85'), null);
  within(ctx, fin, () => {
    shape(ctx, fin, fadeIn(ctx, [mix(root, tip, 0.3), tip], '74,65,58'), null);
    glow(ctx, put([[39, 14], [43, 19], [48, 24]]), 2.4, '255,250,240', 0.24);
  });
  softEdge(ctx, fin, fin.slice(2, 11), 1.8, 0.24, CW_DARK, 7);
  stroke(ctx, fin.slice(1, 12), fadeIn(ctx, [mix(root, tip, 0.12), mix(root, tip, 0.42)], '58,51,45'), 0.5);
}

// 見分けポイントの 印
export const SPECIES = { swellShark, beakedWhale };
export const MARK_POINTS = {
  swellShark: [[-36, -9, -1], [-91.6, -2, -1], [19, -11, 1], [55, 0, 1]],
  beakedWhale: [[-73.4, 16, -1], [-69, 29.6, -1], [38, -26, 1], [24, -8, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// たまごの 絵には おとなの 見分けポイントが 見えないので、印は つけない（子どもの 影の 帯は うすく、はん点も まだ ない）
SPECIES.swellShark.alt = { box: [-52, -64, 58, 64], draw: drawSharkEgg, marks: [] };
