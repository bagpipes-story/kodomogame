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

// からだの ぬり: せなかから おなかへ 少しずつ 色を かえる（たての グラデーション 1つだと、まがった からだで せなかの 色が ずれる）。
// 色が 大きく かわる ところほど だんを こまかく する（同じ はばで きると、茶いろから 白への ところに しまが 見える）。形は 1回だけ 計算して F に とっておく
function skin(ctx, outline, F, stops, [x0, x1] = [-101, 102], steps = 32, low = 18) {
  if (!F.bands) {
    const S = stops.map(rgb);
    const n = S.length - 1;
    const cost = Array.from({ length: n }, (_, i) => Math.max(5, ...S[i].map((v, k) => Math.abs(v - S[i + 1][k]))));
    const all = cost.reduce((a, b) => a + b, 0);
    const at = (q) => { // 色の かわりかたの 合計 q（0〜1）の ところの v
      let r = q * all;
      let i = 0;
      while (i < n - 1 && r > cost[i]) r -= cost[i++];
      return (i + Math.min(1, r / cost[i])) / n;
    };
    const floor = F.line(1, x0, x1, 14, low).reverse();
    F.bands = Array.from({ length: steps }, (_, i) => [i ? [...F.line(at(i / steps), x0, x1, 18), ...floor] : outline, tint(S, at((i + 0.5) / steps))]);
  }
  within(ctx, outline, () => { for (const [l, c] of F.bands) shape(ctx, l, c, null); });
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
  const n = Math.max(2, Math.round(len / (r * 0.45)));
  const a = alpha / 2.4; // まんなかでは となりの ぼかしが 2まい あまり かさなる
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
// 目 5.5%（あたまの 高さの 4ぶんの 1 だけ てっぺんから 下）、あたまの 高さは 目の ところ 6.3%・1つめの えら 9.4%、えら 14〜20%、
// むなびれの つけね 20% から（前の ふち 14%）、からだの 高さ 15%、1つめの せびれ 51〜62%（高さ 4.5%）、2つめ 66〜74%（高さ 3%。しりびれの ちょうど 上）、
// 2まいの せびれの あいだの 高さ 5.4%、尾の つけね 3.1%、はらびれ 49〜58%（からだの 線から 下へ 2%だけ）、しりびれの 高さ 2.7%、尾びれは 79%から。先は 四角く きれて いる。先の 手前に きれこみ。
// - あたまは ひらたい くさび: 目から えらの 上まで 上の 線は ほとんど まっすぐで、下の 線が ななめに 下がる。上の 線を まるく 高く すると 子犬の 顔に 見える
// - うみの ずかんの ドチザメと 分ける: あちらは ほそい からだ・大きな せびれ 2まい・上へ はねる 尾。こちらは まえが ふとく、せびれは まんなかより うしろ、尾は ひくい
const SS_TOP = [[-104, -3], [-100.4, -3], [-99, -4.4], [-96, -5.4], [-92, -6], [-87, -6.4], [-78, -7.1], [-70, -8.3], [-60, -10.5], [-50, -12.8], [-38, -14.4], [-26, -14.4], [-14, -12.9], [-2, -10.6], [8, -8.6], [20, -6.7], [32, -5.3], [46, -3.9], [54, -3.3], [64, -3.7], [76, -4.8], [85, -5.4], [104, -5.6]];
const SS_BOT = [[-104, -1], [-100, -0.8], [-97, 1.6], [-92, 4.6], [-86, 7.2], [-78, 9.3], [-70, 11], [-60, 13], [-50, 14.8], [-38, 15.6], [-26, 15], [-14, 12.6], [-2, 9.4], [8, 7.3], [20, 5.6], [32, 4.6], [46, 3.4], [54, 2.9], [70, 2.8], [85, 2.4], [104, 3]];
const SS_BODY = [[-100.8, -2.2], [-100.2, -4], [-97.4, -5.4], [-92, -6], [-87, -6.4], [-78, -7.1], [-70, -8.3], [-60, -10.5], [-50, -12.8], [-38, -14.4], [-26, -14.4], [-14, -12.9], [-4, -11],
  [3, -9.8], [8, -11.1], [12.6, -14], [16.2, -16], [19.4, -16.7], [22, -15.6], [23, -12.6], [23.1, -9.4], [24.6, -7.1], [23.8, -6.5, 1], [20, -6.8], [25.4, -6],
  [30, -5.5], [34, -6.9], [38, -8.9], [41.4, -9.8], [43.8, -8.9], [44.8, -6.8], [47, -4.3], [46.2, -3.8, 1], [44, -4], [50, -3.5],
  [58, -3.4], [66, -4], [76, -5], [86, -5.6], [94, -5.9], [98.4, -5.7], [100.5, -4.2], [101, -0.8], [100.4, 2.4], [98.4, 4], [95, 3.6], [91.8, 2, 1], [88.4, 4.1], [84, 6.1], [80.6, 7.8], [78.4, 10], [76.8, 11.8], [74.4, 12.1], [70, 10.5], [64, 7.2], [57, 4.2], [52, 3],
  [49.4, 3.2, 1], [48.3, 6], [46.6, 8.7], [44, 9.2], [38.8, 7.9], [33, 5.9], [27, 5], [20, 5.5],
  [13.2, 6.6, 1], [15.4, 8.6], [16, 10], [13.6, 10.8], [8, 11.1], [2, 10.8], [-5, 11], [-14, 12.6], [-26, 15], [-38, 15.6], [-50, 14.8], [-60, 13], [-70, 11], [-78, 9.3], [-86, 7.2], [-92, 4.6], [-96.8, 2.1], [-99.8, 0.1]];
const SS_SKIN = ['#5f4834', '#6b533d', '#786048', '#856c54', '#927a63', '#a08a75', '#b5a18f', '#d3c2b3', '#eee4da', '#f3ece5', '#ece2d9'];
const SS_EDGE = '#33261d';
const SS_DARK = '54,34,20';

// くらい 帯 [まんなか x, 上の y, 下の y, はば]: せびれの 下 2つ・尾 2つ・尾の 下の 葉・先の 手前の 下（写真 13・14 の 場所。尾の 先は はん点の あつまり。まっすぐな 帯で ぬると 先を 切った ように 見える）。
// せびれ そのものは 帯より うすい 茶いろなので、帯は せなかの 線の 少し 上で とめる
const SS_BANDS = [[13.6, -9.4, 1.6, 10.4], [38.6, -7.4, 1, 13.4], [63.6, -6, 1.2, 9.4], [83.6, -8, -0.4, 9], [71.6, 4, 13.4, 8], [87.6, 1.4, 7, 6.4]];
// まえの せなかの くらい ところは、帯では なく はん点の かたまり [x, v, よこ, たて(v), 数]（写真 13。目の うしろ・えらの 上・せなか 2つ）
const SS_CLUSTERS = [[-79, 0.24, 5, 0.2, 3], [-60, 0.22, 6, 0.3, 8], [-38, 0.12, 7, 0.16, 6], [-14, 0.26, 8, 0.32, 11]];

// まるい はん点: 大きいのは 全長の 2.5%、小さいのは 0.8%。帯も はん点も 1つの パスに まとめて 同じ こさで ぬる
// （べつべつに すきとおる 色で 重ねると、帯の 中に はん点が すけて しみに 見える）
let ssSpotCache = null;
function ssSpots(F, put) {
  if (ssSpotCache) return ssSpotCache;
  const rnd = seeded(5812);
  const done = [];
  const blobs = [[], [], []];
  const clear = (x, y) => Math.hypot((x + 88.6) / 6.6, (y + 2.4) / 4.6) > 1 && !(x < -90) && !(x > -75 && x < -55 && y > 0.4 && y < 11);
  const wavy = (x, y, r, grow, long, turn, q) => q.map((f, k) => {
    const a = (k / q.length) * PI * 2;
    const [c, s] = [Math.cos(a) * (r * f + grow) * long, Math.sin(a) * (r * f + grow)];
    return put.at([x + c * Math.cos(turn) - s * Math.sin(turn), y + c * Math.sin(turn) + s * Math.cos(turn)]);
  });
  const dot = (x, y, r, rough = 0.12) => {
    done.push([x, y, r]);
    const [long, turn] = [1.05 + rnd() * 0.35, rnd() * PI];
    const [p2, p3] = [rnd() * 6, rnd() * 6]; // となりどうしの 点を なめらかに かえる（1点ずつ らんすうに すると 石ころの 角が 出る）
    const q = Array.from({ length: 9 }, (_, k) => 1 + rough * (Math.sin((k / 9) * PI * 4 + p2) + 0.7 * Math.sin((k / 9) * PI * 6 + p3)));
    blobs.forEach((l, m) => l.push(wavy(x, y, r, 0.34 - m * 0.24, long, turn, q)));
  };
  for (const [x, v, w, h, n] of SS_CLUSTERS) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + rnd();
      const d = Math.sqrt((i + 0.4) / n);
      const px = x + Math.cos(a) * d * w;
      const py = F.y(px, Math.max(0, v + Math.sin(a) * d * h));
      if (clear(px, py)) dot(px, py, 1.1 + rnd() * 1.6, 0.18);
    }
  }
  // 帯: 角ばった かたまりの まわりに はん点を くっつけて、ふちを ぎざぎざに する
  for (const [x, y0, y1, w] of SS_BANDS) {
    const [cy, h] = [(y0 + y1) / 2, (y1 - y0) / 2];
    const q = Array.from({ length: 16 }, () => 0.86 + rnd() * 0.24);
    const at = (a, k, g) => { // 角の まるい 四角
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const m = 0.86 / Math.max(Math.abs(c), Math.abs(s)) * 0.6 + 0.46;
      return [x + c * m * (w * 0.5 * k + g), cy + s * m * (h * k + g)];
    };
    blobs.forEach((l, m) => l.push(q.map((k, i) => put.at(at((i / 16) * PI * 2, k, 0.34 - m * 0.24)))));
    for (let i = 0; i < 6; i++) dot(...at(rnd() * PI * 2, 0.9 + rnd() * 0.24, 0), 0.6 + rnd() * 1);
  }
  // ひれと 尾の 小さな はん点（場所を きめて 打つ）
  for (const [x, y, r] of [[17.6, -11, 1], [20.4, -13.6, 0.7], [40.6, -8, 0.7], [24.6, -1.6, 0.9], [28.4, 0.2, 0.8], [27.4, -3.4, 0.7], [51.6, -0.6, 0.8], [54.8, 0.6, 0.6], [74.4, -1.6, 0.8], [77, 0.8, 0.7], [92.4, -2.4, 0.9], [94.6, 0.2, 0.7], [99.4, -4.6, 1.7], [100.4, -2.2, 1.9], [99.8, 0.4, 1.6], [99, 2.8, 1.5], [97.4, -5.4, 1.1], [96.8, 3.4, 0.8], [2, 8.9, 1.2], [6.6, 9.4, 0.9], [10, 8.6, 0.7]]) dot(x, y, r);
  for (let i = 0; i < 5000 && done.length < 128; i++) {
    const x = -90 + rnd() * 96;
    const v = 0.05 + rnd() * 0.6;
    const y = F.y(x, v);
    const want = (x < -72 ? 0.45 : 1) * (v < 0.5 ? 1 : v < 0.58 ? 0.5 : 0.2);
    if (rnd() > want || !clear(x, y)) continue;
    const r = (0.6 + rnd() ** 1.8 * 1.75) * (x < -76 ? 0.8 : 1) * (v > 0.54 ? 0.7 : 1);
    if (done.some(([a, b, q]) => Math.hypot(a - x, b - y) < (q + r) * (rnd() < 0.16 ? 0.85 : 1.34) + 0.75)) continue;
    dot(x, y, r);
  }
  ssSpotCache = blobs;
  return blobs;
}

// 場所を きめて 打つ はん点 [x, y, 半径]（むなびれ）。ふちは 4まい かさねて ぼかす
function softSpots(ctx, put, list) {
  for (const grow of [0.4, 0.18, -0.02, -0.2]) {
    many(ctx, list.map(([x, y, r], i) => Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * PI * 2 + i;
      const q = r * (1 + 0.09 * Math.sin(k * 2.3 + i)) + grow;
      return put.at([x + Math.cos(a) * q * 1.12, y + Math.sin(a) * q]);
    })), `rgba(${SS_DARK},0.27)`);
  }
}

// からだの 形（1回だけ 計算する）。せなかの 上の 線が あたまから せなかまで ほぼ 水平に なる ように、芯は 前を 少し 上げる
let ssShapeCache = null;
function ssShape() {
  if (!ssShapeCache) {
    const put = bend([[-96, -3.6], [-66, -1.2], [-34, 1.4], [-4, 1.6], [22, 1], [46, -0.6], [70, -5], [95, -15]]);
    ssShapeCache = { put, F: frame(SS_TOP, SS_BOT, put), body: put(SS_BODY) };
  }
  return ssShapeCache;
}

const swellShark = {
  group: 'shark', level: 2, similar: ['cookiecutterShark', 'sixgillShark', 'roughShark'],
  box: [-95, -21, 100, 28],
  draw(ctx) {
    const { put, F, body } = ssShape();
    ssFarFin(ctx, put);
    skin(ctx, body, F, SS_SKIN, [-101, 102], 34);
    within(ctx, body, () => {
      glow(ctx, F.line(0.26, -80, 40, 20), 8, '255,240,222', 0.24); // せなかの てり（はん点の 下に しく。上から かけると はん点が 灰いろに ぼける）
      // ひれは からだから つづく 茶いろ（つけねは からだの 色のまま、先へ いくほど こく）
      for (const [p, a, b] of [
        [[[24, 3], [40, 13], [52, 11], [54, 2]], [40, 4], [40.6, 9]],
        [[[56, -3], [66, 16], [82, 16], [96, 8], [96, -5], [76, -4]], [72, -0.6], [73, 7]]]) {
        shape(ctx, put(p), lgrad(ctx, ...put.at(a), ...put.at(b), ['rgba(150,126,106,0)', 'rgba(150,126,106,0.8)']), null);
      }
      ssPelvic(ctx, put);
      // むなびれの つけねの 上: 茶いろが えらの うしろから ひれまで つづく（写真 13・14。白い おなかの 上に ひれを のせると 切りばりに 見える）
      glow(ctx, put([[-57, 0], [-51, 5], [-43, 9]]), 8, '122,96,74', 1.3);
      glow(ctx, put([[62, 2.4], [72, 2], [84, 0.6]]), 5, '150,122,100', 0.7); // 尾は おなかがわも 茶いろがかる
      for (const l of ssSpots(F, put)) many(ctx, l, `rgba(${SS_DARK},0.35)`);
      glow(ctx, F.line(1, -80, 26, 14, 2), 9, '92,68,52', 0.42); // おなかの まるみ
      // せびれの うしろの ふちは すけて うすい
      for (const p of [[[21.4, -15], [22.2, -11.6], [22.8, -8.6]], [[42.8, -9], [43.8, -7], [45.4, -5]]]) glow(ctx, put(p), 2.4, '214,190,166', 0.6);
      ssRoughSkin(ctx, F);
    });
    softEdge(ctx, body, body, 3.6, 0.36, SS_DARK, 7);
    shape(ctx, body, null, SS_EDGE, 0.55);
    ssHead(ctx, put, F, body);
    ssFin(ctx, put);
  },
};

// むこうがわの むなびれ: 胸の 下から 前の ふちだけ のぞく（写真 13。手前の 1まいだけだと 片ほうの ひれが ない ように 見える）
function ssFarFin(ctx, put) {
  const far = put([[-57, 11], [-54, 15.6], [-50, 19.4], [-46, 21.4], [-42, 20], [-40, 14], [-48, 10]]);
  shape(ctx, far, lgrad(ctx, ...put.at([-52, 13]), ...put.at([-47, 21]), ['#5b4637', '#735a47']), SS_EDGE, 0.45);
}

// はらびれ: うしろへ ねた ひくい ひれ。つけねから 茶いろで はん点が あり、先だけ 白い（写真 13・14）。
// おなかの 線が 波うつ だけに 見えない よう、からだの 上に ひれの 上の ふちを 出す
function ssPelvic(ctx, put) {
  const flap = put([[-4, 7.4], [2, 6.9], [8, 6.7], [13.2, 6.8], [17, 9], [17, 12.4], [2, 12.6], [-6, 11.4]]);
  shape(ctx, flap, lgrad(ctx, ...put.at([-5, 9]), ...put.at([16, 9.4]), ['rgba(118,92,70,0)', 'rgba(118,92,70,0.9)', 'rgba(118,92,70,0.95)', 'rgba(150,124,102,0.8)', 'rgba(236,224,210,0.9)']), null);
  const top = put([[-3, 7.6], [2, 6.9], [8, 6.6], [13.2, 6.7]]);
  glow(ctx, top.map(([x, y]) => [x, y - 1.2]), 2, SS_DARK, 0.3);
  shape(ctx, snake(top, [0.05, 0.25, 0.4, 0.45], 20).outline, 'rgba(51,38,29,0.75)', null);
}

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

// 顔: 目は てっぺんに ちかく ほそながい（ねこの ような よこの すきま）。口は 口先より うしろの 下がわで、おわりは 少し 下がる（上げると わらって 見える）。
// えらは 5つ、うしろの 2つは むなびれの つけねの 上
function ssHead(ctx, put, F, body) {
  within(ctx, body, () => {
    const mouth = put([[-94.8, 2.4], [-91.6, 3.4], [-88, 4.3], [-84.8, 5], [-82.2, 5.6]]);
    glow(ctx, mouth.map(([x, y]) => [x + 0.4, y + 1]), 1.6, '120,92,74', 0.3);
    taper(ctx, mouth, 'rgba(72,50,38,0.75)', 0.45, [0.1, 0.06]);
    glow(ctx, put([[-99, -2.4], [-98.6, -1]]), 3, '236,222,206', 0.6); // はなさきは 白っぽい
    taper(ctx, put([[-96.4, -0.6], [-95, 0], [-94.2, 1.2]]), 'rgba(72,50,38,0.6)', 0.55, [0.1, 0.1], 12); // はなの あなの ひだ
    for (const [x, a, b] of [[-71.8, 0.5, 0.77], [-68, 0.51, 0.77], [-64.6, 0.52, 0.75], [-61.8, 0.53, 0.72], [-59.6, 0.54, 0.68]]) {
      const cut = (dx) => put([[x + 1 + dx, F.y(x, a)], [x + dx, F.y(x, (a + b) / 2)], [x + 0.8 + dx, F.y(x, b)]]);
      glow(ctx, cut(1), 1.7, SS_DARK, 0.5);
      taper(ctx, cut(-0.7), 'rgba(248,236,222,0.75)', 0.8, [0.1, 0.1], 12);
      taper(ctx, cut(0), 'rgba(44,28,20,0.9)', 0.7, [0.1, 0.1], 12);
    }
  });
  const [x, y] = put.at([-88.6, -2.9]);
  // 両はしは まるめる（とがらせると お化粧を した 人の 目に 見える）
  const lens = (rx, up, dn) => [[x - rx, y + 0.3], [x - rx * 0.72, y - up * 0.6], [x - rx * 0.1, y - up], [x + rx * 0.62, y - up * 0.8], [x + rx, y + 0.1], [x + rx * 0.66, y + dn * 0.75], [x, y + dn], [x - rx * 0.66, y + dn * 0.8]];
  glow(ctx, [[x - 2.4, y + 1.3], [x, y + 1.7], [x + 2.8, y + 1]], 2.6, '236,218,198', 0.8); // 目の 下の 白っぽい ひだ
  glow(ctx, [[x - 2, y - 1.3], [x + 0.4, y - 1.6], [x + 2.4, y - 1.2]], 1.8, SS_DARK, 0.5); // まぶたの かげ
  shape(ctx, lens(2.8, 1.45, 1.35), '#2a1d15', null);
  shape(ctx, lens(2.4, 1.1, 1.02), rgrad(ctx, x - 0.7, y - 0.4, 2.6, ['#7d8f7e', '#566f62', '#35473d']), null);
  shape(ctx, lens(1.8, 0.62, 0.6), '#0c0f0c', null);
  disc(ctx, x - 0.7, y - 0.5, 0.3, 'rgba(255,255,255,0.9)');
  oval(ctx, ...put.at([-83.4, -1.9]), 0.75, 0.5, '#1c130d', null, 0, 0.3); // 目の うしろの 水を すう あな
}

// 手前の むなびれ: 前の ふちは まっすぐ、外の 角は 小さく まるい 三角。えらの すぐ うしろから 線なしで 生え、はだの 色から ひれの 色へ とけて つづく
function ssFin(ctx, put) {
  const fin = put([[-59, 4.6], [-59.4, 7.4], [-56.4, 11.8], [-51.4, 17], [-46.2, 22.2], [-42.4, 25.8], [-40.4, 26.9], [-38.9, 26], [-38.2, 22.6], [-37, 18.4], [-35.4, 15], [-35.4, 13.6], [-38.8, 11.4], [-45, 7.6], [-52, 3.4]]);
  const [root, tip] = [put.at([-53, 5.4]), put.at([-40.6, 24])];
  within(ctx, ssShape().body, () => glow(ctx, put([[-42, 8], [-37, 11], [-33, 14.4]]), 3.6, SS_DARK, 0.6)); // からだに おちる かげ
  shape(ctx, fin, fadeIn(ctx, [mix(root, tip, 0.08), mix(root, tip, 0.42)], '120,94,72'), null);
  within(ctx, fin, () => {
    shape(ctx, fin, fadeIn(ctx, [mix(root, tip, 0.3), mix(root, tip, 1.1)], '92,67,49'), null);
    // ひれの すじ: つけねから おうぎに うすく
    const far = resample([[-48, 21], [-42, 25.6], [-39, 24], [-37, 17.6]], 7);
    far.forEach((q, i) => { const p = [lerp(-54, -43, i / 6), 9 + Math.sin((i / 6) * PI) * 2]; taper(ctx, put([p, mix(p, q, 0.5), q]), 'rgba(60,40,28,0.13)', 0.6, [0.05, 0.05], 12); });
    softSpots(ctx, put, [[-52.6, 6.8, 1.7], [-49.4, 11.4, 1.3], [-51.6, 14, 0.9], [-46.4, 17.4, 1.7], [-44, 12.4, 1.2], [-41.6, 18.6, 1.3], [-42.6, 23.4, 1.4], [-39.6, 14.4, 1]]);
    glow(ctx, put([[-56, 13], [-49, 20], [-43, 25.6]]), 3, '255,240,222', 0.3); // 前の ふちの てり
    glow(ctx, put([[-39, 24.6], [-37.6, 19.6], [-35.6, 15]]), 2.6, '226,204,180', 0.6); // うしろの ふちは うすい
  });
  // ふちの 線: 前は えらの 下から、うしろは おなかの 上で すっと 消す（ぐるりと かこむと はりつけた 部品に 見える）
  const rim = snake(fin.slice(1, 14), [0.05, 0.35, 0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 0.5, 0.35, 0.05], 60);
  shape(ctx, rim.outline, SS_EDGE, null);
}

// ---------- ナヌカザメの たまご（2まいめ） ----------
// 写真 01（からの たまご）を はかった比（長さ = 1。紙は 84）: いちばん 広い はば 0.46（上から 3分の 1）、下から 6分の 1の ところで くびれて 0.26、口の りょうはしが ひろがって 0.29。
// 上の はしは ほそく まるい。クリームいろで つやが あり、たての こまかい すじ。両はしから からと 同じ いろの ひもが 出て、もつれて ちぢれながら 先ほど ほそく なり、えだに まきつく。
// - 左右対称の まくらに すると キャンディーの つつみに 見える。上は まるく とじ、下は 角の ある 口、と ちがえる
// - 中に 子どもの 影と きいろい たまごの きみを うすく すかす（サメの 子が 育つ たまごだと 分かる ように。からの いろは にごった まま）
const EG_R = [[-0.6, 0], [-0.2, 3.4], [2, 7.6], [6.4, 12], [13, 15.8], [20, 18.2], [28, 19.2], [37, 18.8], [47, 17], [57, 14.4], [65, 11.8], [70.6, 10.8], [75.4, 11.4], [79.6, 13], [83, 13.4], [84.6, 11.6], [83.6, 8.4], [81.4, 5], [80.6, 0]];
const EG_L = [[81.4, -5], [83.4, -8.2], [84.2, -11.2], [82.2, -13], [78.6, -12.4], [74.4, -10.8], [69.6, -10.6], [63.6, -12.2], [56, -14.8], [46, -17.6], [36, -19.4], [27, -19.6], [19, -18.2], [12, -15.4], [6, -11.4], [1.8, -7], [-0.2, -3.2]];
const EG_CASE = [...EG_R, ...EG_L];
const EG_EDGE = '#7d6536';

// ちぢれた ひも: 線 path に そって らせんを まく。n = まき数、R = 半径（はじめ・おわり）。手前の 部分と むこうの 部分に 分けて かえす（えだを はさんで 描く ため）。
// まきの 大きさ・すきま・むきを 1まきごとに かえる（写真 01 の ひもは もつれて ちぢれて いる。そろえると 電話の コードや くさりに 見える）
function coil(path, n, [r0, r1], seed, wild = 1) {
  const rnd = seeded(seed);
  const N = Math.round(n * 12);
  const c = resample(path, 121);
  const turns = Array.from({ length: Math.ceil(n) + 2 }, () => [1 + (rnd() - 0.5) * 0.9 * wild, 1 + (rnd() - 0.5) * 1.1 * wild, (rnd() - 0.5) * 2.6 * wild, 0.3 + rnd() * 0.9]);
  const total = turns.slice(0, Math.ceil(n)).reduce((t, q) => t + q[1], 0);
  const parts = { front: [], back: [] };
  let run = null;
  let side = null;
  let go = 0;
  for (let i = 0; i <= N; i++) {
    const f = i / 12;
    const k = Math.floor(f);
    const m = (z) => lerp(turns[k][z], turns[k + 1][z], f - k);
    const t = Math.min(1, go / total);
    go += turns[k][1] / 12;
    const j = Math.min(119, Math.floor(t * 120));
    const [x, y] = mix(c[j], c[j + 1], t * 120 - j);
    const l = Math.hypot(c[j + 1][0] - c[j][0], c[j + 1][1] - c[j][1]) || 1;
    const [ux, uy] = [(c[j + 1][0] - c[j][0]) / l, (c[j + 1][1] - c[j][1]) / l];
    const a = f * PI * 2 + 0.6;
    const r = lerp(r0, r1, t) * m(0);
    const across = Math.sin(a) * r + m(2) * lerp(r0, r1, t) * 0.36;
    const along = Math.cos(a + m(2)) * r * m(3);
    const pt = [x - uy * across + ux * along, y + ux * across + uy * along];
    const now = Math.cos(a) > 0 ? 'front' : 'back';
    if (now !== side) {
      run?.push(pt);
      run = [pt];
      run.t = t;
      parts[now].push(run);
      side = now;
    } else run.push(pt);
  }
  return parts;
}

// ひもを 引く: ふち → からに ちかい オリーブがかった クリームいろ → ほそい てり。もとは 太く、先へ いくほど 糸のように ほそい（写真 01）
function strands(ctx, runs, [w0, w1], dim = false) {
  const coats = dim ? [['#7a6a3c', 1.7], ['#a8955f', 1]] : [['#7a6a3c', 1.7], ['#cdbb84', 1], ['rgba(255,248,222,0.6)', 0.35]];
  for (const l of runs) { // 1まきずつ 重ねる（ぜんぶ まとめて 引くと、まきの かさなりが つぶれて あみに 見える）
    for (const [color, k] of coats) stroke(ctx, l, color, lerp(w0, w1, l.t ?? 0) * k);
  }
}

// ヤギ（うみの おうぎ）の えだ: [芯, はじめの 太さ, おわりの 太さ]
const EG_STEM = [[36.4, 62], [33.4, 44], [31, 26], [31.4, 6], [27, -14], [17, -32], [4, -47], [-10, -58]];
const EG_TWIGS = [[[[31.6, 34], [40, 26], [45, 14], [46.6, 0]], 2.6, 1.2], [[[43.8, 18], [51, 12], [55, 4]], 1.9, 1], [[[31.4, 8], [39, -2], [43, -14], [44, -28]], 2.4, 1.1], [[[42, -10], [49.4, -17], [53, -26]], 1.8, 1],
  [[[24, -20], [30, -32], [32, -46]], 2.1, 1], [[[10, -41], [13.6, -51], [14, -60]], 1.9, 1], [[[34.6, 50], [42, 45], [48, 37]], 2, 1]];

function drawSharkEgg(ctx) {
  const put = bend([[-29, -39], [-22, -12], [-13, 15], [-2, 43]], 0, 84);
  const body = put(EG_CASE);
  const s = put.s;
  // ひも: 上は たまごの ほそい はしから えだの 上へ、下は 口の りょうはしから 幹へ
  // 1本の きれいな らせんに しないで、大きさの ちがう 2〜3本を もつれさせる
  const tangle = (path, list) => list.map((q) => coil(path, ...q)).reduce((m, q) => ({ front: [...m.front, ...q.front], back: [...m.back, ...q.back] }));
  const top = [tangle([[-27.8, -41.4], [-30.4, -46.6], [-27.4, -53], [-20.4, -57], [-13, -58.4], [-8, -56.6]], [[7, [2.9, 2], 41], [11, [2.2, 1.5], 97], [9, [1.7, 2.1], 13]]), tangle([[-9.6, -57.6], [-2, -52.4], [6, -45.4], [12, -38.4]], [[5, [2.8, 2.1], 8, 0.6], [7, [2.4, 1.9], 51, 0.6]])];
  const low = [tangle([[-3, 44.6], [1, 51], [9, 55.4], [18, 54.4], [26, 49], [32.4, 41]], [[9, [2.9, 2], 23], [14, [2.2, 1.6], 67], [12, [1.7, 2.3], 19]]), tangle([[33.4, 43], [31.6, 34], [31, 25], [31, 19]], [[5, [3, 2.5], 5, 0.6], [6, [2.7, 2.4], 29, 0.6]])];
  const second = tangle([[4.6, 39.4], [9.6, 43.4], [16, 44.4], [23, 41.6], [30, 36]], [[8, [2.1, 1.5], 77], [10, [1.4, 1.7], 31]]);
  strands(ctx, [...top[1].back, ...low[1].back], [0.4, 0.28], true);
  // えだ
  const wood = [[EG_STEM, 4, 1.7], ...EG_TWIGS].map(([l, a, b]) => snake(l, [a, lerp(a, b, 0.4), b], 26).outline);
  for (const l of wood) shape(ctx, l, '#c99586', '#97665a', 0.45);
  many(ctx, wood, '#c99586');
  within(ctx, wood[0], () => glow(ctx, EG_STEM.map(([x, y]) => [x - 1, y]), 2.4, '255,226,210', 0.7));
  egPolyps(ctx);
  strands(ctx, [...top[0].back, ...top[0].front, ...second.back, ...second.front, ...low[0].back, ...low[0].front], [0.6, 0.26]);
  strands(ctx, [...top[1].front, ...low[1].front], [0.42, 0.3]);
  // から
  const [a, b] = [put.at([36, -20]), put.at([36, 20])];
  shape(ctx, body, lgrad(ctx, ...a, ...b, ['#c3a96c', '#dfcd9b', '#f0e5c4', '#f6efd8', '#ede0bb', '#dac592', '#b89d60']), null);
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
  strands(ctx, [put([[82.6, -11], [80.4, -6], [82, -1], [86, 0.6]]), put([[83.4, 11.4], [81, 7], [82.4, 2.6], [86.4, 2]])], [0.95, 0.95]);
  strands(ctx, [put([[1.6, 1], [-1.6, 1.2], [-4.6, -1]]), put([[2, -1.4], [-1.4, -1.8], [-4, 0.4]])], [0.95, 0.95]);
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
  // きみの ふくろと おなかを つなぐ みじかい くだ（むなびれの すぐ うしろ。ないと べつの 玉に 見える）
  for (let k = 0; k < 3; k++) shape(ctx, snake(put([[48, 2], [47.4, -2], [46.6, -6]]), [6.4 - k, 3.6 - k * 0.6, 4.6 - k].map((w) => w * s), 12).outline, 'rgba(226,150,34,0.16)', null);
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
// 写真（01 で ぜんしん、04・05 で あたまと せびれ、06・11 で むなびれと 目、03・08 で きずあと を はかった）比（はなさき〜尾の うしろの ふち = 1。紙は 190）:
// からだの 高さ 0.18（いちばん 太いのは まんなかより 少し 前。両はしへ なめらかに ほそく なる）、口の おわり 0.066、目 0.14、おでこの てっぺん 0.12・そこから くびへ ごく あさい くぼみ、
// むなびれの つけね 0.18〜0.22・長さ 0.09・はば 0.03、せびれは 0.65 から はじまり 高さ 0.05（からだの 高さの 4ぶんの 1）、尾びれは 0.9 から・ほんとうの はば 0.23。尾びれの まんなかに 切れこみは なく、うしろの ふちは ほぼ まっすぐ（写真 01）。
// - くちばしは みじかく、おでこへ ひとつづきの 坂で つづく（だんを つけると イルカ、まるく ふくらませると ハナゴンドウや シロイルカに 見える）
// - 年を とった オス: あたまと くびの 上が 白く、からだは あたたかい 灰いろがかった 茶いろ。オスどうしの はの あとの ほそい 白い すじ（2ほん ならぶ ものも ある）と、
//   サメに かまれた あとの 白い てん（大きさも こさも ばらばらで、かたまって つく。写真 03・04）
// - 深く もぐりはじめる ところ: あたまを 下げ、せなかを 弓なりに。
// - 尾びれは 水平な 板: からだは よこ向きなので、手前の 葉は こちらへ（下・うしろへ）のび、むこうの 葉は 尾の つけねに かくれて みじかく くらい。上下 同じ 大きさに ひらくと 魚の 尾に なる
const CW_TOP = [[-4, -1], [0, -1.9], [1, -3], [3.6, -4], [6.6, -4.9], [10, -6.6], [13.4, -8.8], [17, -10.8], [20.6, -12.1], [24, -12.6], [28, -12.8], [33, -13.9], [40, -15.9], [48, -17.6], [60, -19], [76, -19.6], [92, -18.9], [106, -17.2], [120, -14.6], [134, -10.8], [146, -7.6], [158, -5.2], [168, -4], [178, -3.4], [206, -3]];
const CW_BOT = [[-4, 0.6], [0, 1], [2, 2.6], [6, 4.6], [10, 6.8], [15, 9.4], [22, 11.8], [32, 13.2], [46, 14.6], [62, 15], [80, 14.6], [98, 12.8], [116, 10.2], [134, 7.6], [150, 5.4], [160, 4.4], [170, 4], [178, 3.8], [206, 3.4]];
const CW_FIN = [[122, -14.2], [126.4, -14.4], [130.6, -16], [134.4, -18.4], [138, -20.4], [141.4, -21.2], [142.2, -20.2], [140.6, -18], [139.6, -15.2], [139.8, -12.4], [142.4, -9.6], [146.6, -7.6]];
const CW_FLUKE = [[170, -4.1], [175, -4.2], [179.4, -5.4], [184, -6.9], [188.6, -7.7], [190.2, -7.2], [189.6, -5.6], [188.8, -3.4], [189, -1], [190.6, 1.6], [194, 4.8], [199, 8.2], [205, 11.4], [208.6, 13.4], [207, 14.4], [200, 14.8], [191.4, 13.6], [183, 10.4], [176, 6.4], [170, 4.3]];
const CW_BODY = [...CW_TOP.slice(1, 19), ...CW_FIN, ...CW_TOP.slice(21, 22), ...CW_FLUKE, ...CW_BOT.slice(2, 16).reverse()];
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

// きずあと: [古くて うすい, ふつう, 新しくて 白い]。めだつ すじは 場所を 1つずつ きめる（らんすうだと かさなって こうしに なる）。
// 長さ・太さ・こさを そろえない（そろうと 糸を のせた ように 見える）。せなかの まんなかに かたまり、まえと 尾へ いくほど まばら（写真 03）
let cwScarCache = null;
function cwScars(put) {
  if (cwScarCache) return cwScarCache;
  const rnd = seeded(5858);
  const sets = [[], [], []];
  const add = (tone, x, y, a, len, bow, w, wave) => sets[tone].push([put(scar(x, y, a, len, bow, wave)), w]);
  for (const [x, y, a, len, bow, w, wave] of [
    [58, -9, 0.2, 33, 0.2, 0.36, 0.015], [79, -12, 0.1, 40, -0.14, 0.32, 0.015], [86, -2, 0.46, 22, 0.26, 0.38, 0], [74, 6, -0.14, 26, 0.18, 0.26, 0.015],
    [103, -9, -0.24, 25, 0.22, 0.34, 0.01], [112, 0, 0.2, 29, -0.2, 0.28, 0.015], [69, -3, 0.9, 12, 0.34, 0.3, 0], [131, -4, -0.1, 19, 0.2, 0.24, 0]]) {
    add(2, x, y, a, len, bow, w, wave);
  }
  // 2ほん ならぶ すじ（オスの したあごの 先の 2ほんの は）
  for (const [x, y, a, len, bow] of [[66, -13, 0.28, 17, 0.2], [96, 5.4, -0.3, 14, -0.22], [118, -9, 0.16, 12, 0.2], [48, 5, 0.6, 11, 0.24]]) {
    for (const k of [0, 1.4]) add(1, x - Math.sin(a) * k + k * 0.7, y + Math.cos(a) * k, a + k * 0.04, len * (k ? 0.76 : 1), bow, 0.26);
  }
  // 古くて うすい すじ: ますめごとに まばらに
  for (let i = 0; i < 17; i++) {
    for (let j = 0; j < 4; j++) {
      const x = 40 + (i + rnd()) * 7;
      if (rnd() < 0.2 + Math.abs(x - 88) * 0.006) continue;
      const v = (j + rnd()) / 4;
      const y = lerp(edgeY(CW_TOP, x) + 2, edgeY(CW_BOT, x) - 2, v);
      const a = (v - 0.45) * -0.3 + (rnd() - 0.5) * (rnd() < 0.7 ? 0.9 : 2.6);
      add(rnd() < 0.74 ? 0 : 1, x, y, a, 4 + rnd() ** 1.8 * 23, (rnd() - 0.5) * 0.7, 0.1 + rnd() * 0.15, (rnd() - 0.5) * 0.04);
    }
  }
  cwScarCache = sets;
  return sets;
}

// サメに かまれた あと: [x, y, 半径, ほそながさ, むき, こさ]。よこばらの うしろに 3つ、せなかに 2つ かたまり、あとは はなれて 1つずつ（写真 03・04）
const CW_SPOTS = [[52, 3.4, 0.6, 1.5, 0.5, 0.5], [71, 2.4, 1.05, 1.2, 0.8, 0.75], [75.4, 5.2, 0.5, 1.3, 0.2, 0.6], [84, -13.6, 0.75, 1.5, 0.2, 0.6], [88.4, -11.4, 1.1, 1.15, 0.6, 0.8],
  [104, 1.6, 1.3, 1.2, 0.3, 0.8], [109.4, 3.8, 0.7, 1.5, -0.2, 0.7], [107.4, -1.6, 0.45, 1.3, 0.6, 0.55], [126, -6.4, 0.6, 1.6, 0.3, 0.5], [138, 1.4, 0.5, 1.4, 0, 0.45]];

const CW_CURVE = [[-90, 25], [-64, 21], [-34, 11], [-4, -1], [28, -11.6], [58, -19], [90, -24]];

let cwShapeCache = null;
function cwShape() {
  if (!cwShapeCache) {
    const put = bend(CW_CURVE, 0, 190);
    cwShapeCache = { put, F: frame(CW_TOP, CW_BOT, put), body: put(CW_BODY) };
  }
  return cwShapeCache;
}

const beakedWhale = {
  group: 'whale', level: 2, similar: ['greenlandShark', 'sixgillShark', 'megamouth'],
  box: [-92, -36, 114, 45],
  draw(ctx) {
    const { put, F, body } = cwShape();
    // むこうがわの むなびれ: 手前より 少し 前へ。先だけ のぞく
    const far = put([[31.4, 10], [31.2, 14.6], [32, 18.2], [33.6, 20.4], [35.4, 20.8], [36.4, 19], [36.4, 15], [36.2, 10]]);
    shape(ctx, far, lgrad(ctx, ...put.at([33, 13]), ...put.at([35, 21]), ['#4a423b', '#584f48']), CW_EDGE, 0.45);
    skin(ctx, body, F, CW_SKIN, [-1, 210], 28, 14);
    within(ctx, body, () => {
      glow(ctx, put([[132, -17], [137, -20], [141, -22]]), 7, CW_DARK, 1.2); // せびれは こい
      glow(ctx, put([[150, 0], [166, 0], [176, 1]]), 9, CW_DARK, 0.4);
      // あかるい せなかの てりと おなかの かげ
      glow(ctx, F.line(0.14, 40, 120, 14), 9, '255,250,240', 0.4);
      glow(ctx, F.line(1, 40, 160, 16, 1), 7, CW_DARK, 0.5);
      cwHeadWhite(ctx, put);
      const sets = cwScars(put);
      sets.forEach((l, i) => scratches(ctx, l, `rgba(240,233,222,${[0.26, 0.46, 0.72][i]})`));
      for (const [x, y, q, long, a, k] of CW_SPOTS) {
        const [px, py] = put.at([x, y]);
        const r = q * long * 1.7; // ふちは ぼかす（はっきりした わや 同じ 白い 丸に すると シールに 見える）
        const [c, d] = [Math.cos(a - 0.35), Math.sin(a - 0.35)];
        glow(ctx, [[px - c * q * 0.3, py - d * q * 0.3], [px + c * q * 0.3, py + d * q * 0.3]], r, '236,229,218', k * 0.6);
        oval(ctx, px, py, q * long * 0.7, q * 0.62, `rgba(243,237,227,${k * 0.6})`, null, 0, a - 0.35);
      }
      cwFluke(ctx, put);
    });
    softEdge(ctx, body, body, 4.4, 0.38, '70,54,48', 10);
    within(ctx, body, () => glow(ctx, put([[4, -1.4], [11, -3.4], [19, -7], [27, -8.6]]), 6, '255,251,240', 0.8)); // 光の あたる おでこは 白く（ふちの まるみで 灰いろに しずむ のを もどす）
    shape(ctx, body, null, CW_EDGE, 0.55);
    cwFace(ctx, put, body);
    cwFlipper(ctx, put);
  },
};

// 白い あたま: さかいめは 目の うしろから くびの 上へ ななめ（上ほど うしろまで 白い）。1まいの グラデーションで とけさせ、
// 灰いろの ほうへ 大小の ぼかしを 不ぞろいに のばす（形を 何まいも 重ねると 等高線の だんが 見える）
function cwHeadWhite(ctx, put) {
  const [a, b] = [put.at([26.6, -1]), put.at([43.4, -9.4])];
  const ease = [1, 0.97, 0.88, 0.73, 0.54, 0.35, 0.18, 0.06, 0];
  shape(ctx, put([[-4, -20], [20, -24], [60, -26], [60, 20], [20, 20], [-4, 12]]), lgrad(ctx, ...a, ...b, ease.map((k) => `rgba(${CW_WHITE},${(k * 0.96).toFixed(3)})`)), null);
  for (const [x, y, r, k] of [[41, -13, 6, 0.4], [47, -14.6, 5, 0.3], [37.6, -5, 4, 0.3], [43, -7.6, 3.4, 0.24], [53, -15.6, 4.4, 0.2]]) glow(ctx, put([[x - 1.6, y], [x + 1.6, y + 0.6]]), r, CW_WHITE, k);
  glow(ctx, put([[31, 9.6], [42, 12], [54, 13.4]]), 6, CW_WHITE, 0.6); // のどから むねへ 白っぽさが のこる
}

// 尾びれ: 水平な 板を よこから 見た かたち。手前の 葉は 上の 面が 見えて 光り、むこうの 葉は 尾の つけねの かげで くらい。
// 尾の つけねの もりあがりが 板の まんなかまで のって つづき、うしろの ふちは うすい
function cwFluke(ctx, put) {
  shape(ctx, put([[168, 0], [178, -0.6], [190, -0.4], [200, 5], [214, 12], [208, 20], [186, 17], [170, 9]]), lgrad(ctx, ...put.at([172, 0]), ...put.at([196, 11]), ['rgba(96,87,79,0)', 'rgba(90,81,73,0.9)', 'rgba(76,68,61,1)']), null);
  glow(ctx, put([[178, -4.6], [184, -6], [190, -6.8]]), 5, '34,28,25', 1.3); // むこうの 葉
  glow(ctx, put([[181, 6.6], [188.6, 9.2], [197, 11.4]]), 4.6, '222,212,200', 0.42); // 手前の 葉の てり
  glow(ctx, put([[174, 4.4], [181, 3.4], [189, 3]]), 3, '34,28,25', 0.5); // もりあがりの 下の かげ
  glow(ctx, put([[152, -1.8], [166, -1.4], [178, -1], [188, -0.6]]), 3.6, '236,228,216', 0.42); // もりあがり（キール）
  const rear = put([[189.4, -5], [188.3, -2], [189.6, 1], [193, 4.6], [198, 8.2], [204, 11.6]]);
  taper(ctx, rear, 'rgba(214,204,192,0.55)', 0.8, [0.1, 0.1]);
}

function cwFace(ctx, put, body) {
  const [ex, ey] = put.at([26.6, -1]);
  within(ctx, body, () => {
    // あごの 下と 口の うしろの やわらかい かげ
    glow(ctx, put([[7, 6.4], [14, 9.8], [24, 12.8]]), 4.4, '112,100,98', 0.4);
    // くびの うすい しわと、いきを する あなの うしろの ごく あさい くぼみ（こく すると ぼうしの ふちに 見える）
    glow(ctx, put([[35, -10.6], [36.6, -6], [36.4, -1]]), 3, CW_DARK, 0.2);
    glow(ctx, put([[27, -13], [31, -13.4]]), 3, CW_DARK, 0.2);
    // のどの みぞ（ハの字の かたがわ）
    taper(ctx, put([[13, 7], [18, 9.2], [24, 11]]), 'rgba(92,78,72,0.3)', 0.5, [0.05, 0.05]);
    // 目の まわりの くらい ところ（うしろへ ひろがって からだの 色に とける）
    glow(ctx, put([[25.6, -1.2], [27.6, -0.8], [30, -0.2]]), 4.6, '62,52,46', 0.85);
    glow(ctx, put([[31, 2], [34, 3.6]]), 5, '62,52,46', 0.4);
  });
  // 口: 先から ひくく すすみ、おわりが 少し 上がる（この 種類の 顔。わらいの 弓には しない）
  const mouth = put([[0.4, -0.4], [3.4, 0.7], [7, 1.7], [10.4, 2.5], [13.4, 3]]);
  within(ctx, body, () => glow(ctx, mouth.map(([x, y]) => [x + 0.3, y + 1]), 1.5, '110,96,90', 0.4));
  taper(ctx, mouth, 'rgba(66,54,48,0.9)', 0.55, [0.4, 0.08]);
  oval(ctx, ex, ey, 1.25, 0.98, '#15110f', null, 0, -0.3);
  disc(ctx, ex - 0.4, ey - 0.4, 0.26, 'rgba(255,255,255,0.88)');
}

// 手前の むなびれ: 小さく ほそい へら（長さは はばの 3ばい）。からだの ひくい ところから 生え、つけねは はだに とけこむ
function cwFlipper(ctx, put) {
  const fin = put([[36, 6.4], [36, 9.4], [37.2, 13.4], [39.6, 17.8], [42.4, 21.4], [45, 23.2], [47, 22.8], [47.4, 20.8], [46.4, 17.2], [44.8, 13.2], [43, 9.6], [41, 7], [38.4, 5.4]]);
  const [root, tip] = [put.at([38.8, 6.6]), put.at([45.8, 22])];
  within(ctx, cwShape().body, () => glow(ctx, put([[43, 10], [46, 12.4], [49, 14.6]]), 3.4, CW_DARK, 0.5));
  shape(ctx, fin, fadeIn(ctx, [mix(root, tip, 0.04), mix(root, tip, 0.44)], '104,94,85'), null);
  within(ctx, fin, () => {
    shape(ctx, fin, fadeIn(ctx, [mix(root, tip, 0.3), tip], '74,65,58'), null);
    glow(ctx, put([[39, 14], [41.6, 18], [44, 21]]), 2, '255,250,240', 0.24);
  });
  softEdge(ctx, fin, fin.slice(2, 11), 1.6, 0.24, '70,54,48', 6);
  stroke(ctx, fin.slice(1, 12), fadeIn(ctx, [mix(root, tip, 0.1), mix(root, tip, 0.62)], '58,51,45'), 0.5);
}

// 見分けポイントの 印
export const SPECIES = { swellShark, beakedWhale };
export const MARK_POINTS = {
  swellShark: [[-37, -11.6, -1], [-94.4, -6, -1], [19, -11, 1], [53, -2, 1]],
  beakedWhale: [[-73.4, 16, -1], [-69, 29.6, -1], [37.6, -32, 1], [24, -8, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// たまごの 絵には おとなの 見分けポイントが 見えないので、印は つけない（子どもの 影の 帯は うすく、はん点も まだ ない）
SPECIES.swellShark.alt = { box: [-52, -64, 58, 64], draw: drawSharkEgg, marks: [] };
