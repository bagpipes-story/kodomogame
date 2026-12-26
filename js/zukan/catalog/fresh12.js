// catalog/fresh12.js — たんすいの ずかん画（v0.50.0 で 足した 20種の うち 6種: プレコ・コリドラス・サカサナマズ・レッドテールキャットフィッシュ・ポリプテルス・アカメ）。
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は うみの sea.js（fin・eye）。きまりは fresh2.js〜fresh10.js と 同じ。
// - 6種とも 写真の サイトが 開けず、文の 資料だけで たしかめた。数字で たしかめたのは:
//   コリドラス＝はじめの 記載の 標本（体長 41.9mm・体高 15.8mm・せびれの とげ 8.4mm・あたま 12.9mm・はなさき 5.9mm）、
//   ポリプテルス＝FishBase（体長は 体高の 7.1〜9.1ばい・あたまの 4.1〜5.5ばい、せなかの ひれ 11〜14、むなびれは さいしょの 小さな ひれに とどく）。
//   ほかの 4種の 比率は 編集の メモの 数字。さいごの 手なおし（口・ひげ・うろこ・ひれ）も 写真は 見られず、文の 資料だけ
// - まず かげの 形で 分かれる こと:
//   プレコ＝ひくい くさび形と 大きな ほ／コリドラス＝まっすぐな ひたいの 小さな 三角と 平らな おなか／サカサナマズ＝えだの 下で せびれが 下／
//   レッドテール＝まっすぐな からだと 大きな 平たい あたま・長い ひげ／ポリプテルス＝はなれて ならぶ 12の はた／アカメ＝目の 上の へこみ・高い せなか・太い おの つけねから ひらく まるい おびれ

import { PI, ell, shape, stroke, disc, oval, within, trace, vgrad, lgrad, rgrad, seeded, resample, sprinkle, volume } from '../draw.js';
import { fin, eye } from './sea.js';

// ---------- 部品 ----------

// 折れ線の 上で x に あたる y（ひれ・いた・もようを からだの 線に そわせる）
function lineY(line, x) {
  const L = line[0][0] < line[line.length - 1][0] ? line : line.slice().reverse();
  for (let i = 0; i < L.length - 1; i++) if (x >= L[i][0] && x <= L[i + 1][0]) return L[i][1] + ((L[i + 1][1] - L[i][1]) * (x - L[i][0])) / (L[i + 1][0] - L[i][0] || 1);
  return x < L[0][0] ? L[0][1] : L[L.length - 1][1];
}

// おの つけねの 上下の 点は 角に する（なめらかな ままだと、ぬりと ふちの 線の カーブが ずれて、ぬりが 線の そとへ はみだす）
const tailEnds = (T) => ({ top: [...T.top.slice(0, -1), [...T.top[T.top.length - 1].slice(0, 2), 1]], bot: [[...T.bot[0].slice(0, 2), 1], ...T.bot.slice(1)] });

// 手で 決めた りんかく。top = 口先 → おの つけね（せなか）、bot = おの つけね → あご（おなか）、gill = えらぶたの うしろの ふち、end = おの つけねの まるみ（あれば）
function handBody(T) {
  const g = T.gill;
  const head = [...T.top.filter(([x]) => x < g[0][0]), ...g, ...T.bot.filter(([x]) => x < g[g.length - 1][0])];
  // v = 0（せなか）〜1（おなか）の 高さ。いたや もようを からだの まるみに そわせる
  const at = (x, v) => { const a = lineY(T.top, x); return a + (lineY(T.bot, x) - a) * v; };
  const tip = tailEnds(T);
  return { body: [...tip.top, ...(T.end ?? []), ...tip.bot], head, topY: (x) => lineY(T.top, x), botY: (x) => lineY(T.bot, x), at };
}

// からだの ふちの 線。おの つけねの たての 線だけは 引かない（ぐるりと 囲むと、尾びれを さしこんだ 線が 見える）
function rimLine(ctx, T, edge, w, map = (l) => l) {
  const tip = tailEnds(T);
  stroke(ctx, map([...tip.bot, ...tip.top]), edge, w);
}

// からだの 色を おびれの 色へ とかす（x0 = もとの 色 → x1 = おびれの 色）。からだの はしが 1本の 線や 色の だんに なると、おびれを さしこんだ ように 見える
function meltTail(ctx, body, x0, x1, rgb) {
  within(ctx, body, () => {
    ctx.fillStyle = lgrad(ctx, x0, 0, x1, 0, [`rgba(${rgb},0)`, `rgba(${rgb},0.45)`, `rgba(${rgb},1)`]);
    ctx.fillRect(x0, -40, x1 - x0 + 12, 80);
  });
}

// ひれの つけねを からだの 線の すこし 内がわに そわせる（からだから 生えて 見える ように）
function along(Y, x0, x1, n, dy) {
  return Array.from({ length: n }, (_, i) => { const x = x0 + ((x1 - x0) * i) / (n - 1); return [x, Y(x) + dy]; });
}

// つけねの 線と ふちの 線から ひれを 1まい（前の ふちと うしろの ふちは まっすぐ）
const sheet = (base, tip, opt = {}) => ({ pts: [...base, ...tip.slice().reverse()].map((p, i, a) => (i === 0 || i === base.length - 1 || i === base.length || i === a.length - 1 ? [p[0], p[1], 1] : p)), base, tip, ...opt });

// ひげ（ねもとが 太く 先へ むかって なめらかに 細く なる 1まいの 形）。同じ 太さの ひもに すると ミミズや ゆびに 見える。
// ふちの 線は 左右と 先だけに 引き、ねもとは あけて おく（口の まわりから 生えて 見える ように）
function barbel(ctx, pts, w, color, edge, n = 14, taper = 0.9) {
  const c = resample(pts, n);
  const side = (k) => c.map(([x, y], i) => {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = i / (n - 1);
    const h = (w / 2) * (1.15 - taper * t) * k;
    return [x - ((b[1] - a[1]) / l) * h, y + ((b[0] - a[0]) / l) * h];
  });
  const rim = [...side(1), ...side(-1).reverse()];
  shape(ctx, rim, color, null);
  if (edge) stroke(ctx, rim, edge, 0.45);
}

// ふぞろいな まだら
function blotch(ctx, cx, cy, rx, ry, color, seed) {
  const r = seeded(seed);
  const pts = [];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * PI * 2;
    const s = 0.62 + r() * 0.56;
    pts.push([cx + Math.cos(a) * rx * s, cy + Math.sin(a) * ry * s]);
  }
  shape(ctx, pts, color, null);
}

// ふちの ない やわらかい 色の にじみ
function glow(ctx, x, y, r, rgb, a) {
  ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.55})`, `rgba(${rgb},0)`]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ばらばらの 間かくの 点。gap(x, y) = その 場所での 点どうしの 近さの げんど、ok(x, y) = 置いて よい 場所
function scatter([x0, y0, x1, y1], tries, gap, ok, seed) {
  const r = seeded(seed);
  const out = [];
  for (let i = 0; i < tries; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    if (!ok(x, y)) continue;
    const g = gap(x, y);
    if (out.every((p) => Math.hypot(p[0] - x, p[1] - y) > (g + p[2]) / 2)) out.push([x, y, g]);
  }
  return out;
}

// ヒョウの もよう: となりの 点との まんなかで 止まる 多角形。間に 地の 色が あみの 形で のこる
// （まるい 点を ならべると シールや 水玉に 見える。実物は つまった こい はんてんの あいだが 細い あみに なる）
function netSpots(points, net, fat = 0.62) {
  return points.map(([x, y, g]) => {
    const near = points.filter((p) => p[0] !== x && Math.hypot(p[0] - x, p[1] - y) < g * 2.2);
    return Array.from({ length: 11 }, (_, k) => {
      const a = (k / 11) * PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      let d = g * fat;
      for (const p of near) {
        const dx = p[0] - x;
        const dy = p[1] - y;
        const l = Math.hypot(dx, dy);
        const t = (c * dx + s * dy) / l;
        if (t > 0.15) d = Math.min(d, (l / 2 - net / 2) / t);
      }
      return [x + c * d, y + s * d];
    });
  });
}
function fillAll(ctx, list, color) {
  ctx.beginPath();
  for (const p of list) trace(ctx, p, true);
  ctx.fillStyle = color;
  ctx.fill();
}

// ひれの 中の はんてん（すじに そって だんに ならぶ。だんの 数は すじの 長さで きめる＝みじかい すじで 点が くっつかない）
function finSpots(ctx, f, cols, r0, color, seed, step = 2.9) {
  const q = seeded(seed);
  const B = resample(f.base, cols + 1);
  const T = resample(f.tip, cols + 1);
  within(ctx, f.pts, () => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < cols; i++) {
      const rows = Math.max(2, Math.round(Math.hypot(T[i][0] - B[i][0], T[i][1] - B[i][1]) / (r0 * step)));
      const wide = Math.hypot(T[i + 1][0] - T[i][0], T[i + 1][1] - T[i][1]) * 0.42; // すじの あいだの はばを こえない
      for (let j = 0; j < rows; j++) {
        const u = (j + 0.45 + (i % 2) * 0.45 + (q() - 0.5) * 0.22) / rows;
        if (u > 1.02) continue;
        const m = 0.5 + (q() - 0.5) * 0.24;
        const b = [B[i][0] + (B[i + 1][0] - B[i][0]) * m, B[i][1] + (B[i + 1][1] - B[i][1]) * m];
        const t = [T[i][0] + (T[i + 1][0] - T[i][0]) * m, T[i][1] + (T[i + 1][1] - T[i][1]) * m];
        const a = Math.atan2(t[1] - b[1], t[0] - b[0]);
        const r = Math.min(wide, r0) * (0.84 + q() * 0.32) * (0.74 + u * 0.28);
        trace(ctx, ell(b[0] + (t[0] - b[0]) * u, b[1] + (t[1] - b[1]) * u, r * 1.12, r * (0.72 + q() * 0.2), 8, a), true);
      }
    }
    ctx.fill();
  });
}
// ひれの ふぞろいな しみ: すじを よこぎる ように、大きさ・こさ・間かくを ばらばらに おく。つけねは すくなく、ふちでは うすく きえる ものも ある
// （まるい 点を だんに ならべると、はんこを おした ビーズの 列に 見えた）
function finBlots(ctx, f, n, size, rgb, seed) {
  const q = seeded(seed);
  const B = resample(f.base, 25);
  const T = resample(f.tip, 25);
  within(ctx, f.pts, () => {
    const put = [];
    for (let k = 0; k < n * 6 && put.length < n; k++) {
      const u = 0.16 + 0.86 * Math.pow(q(), 0.72); // つけねは すくなく
      const i = 1 + Math.floor(q() * 23);
      const x = B[i][0] + (T[i][0] - B[i][0]) * u;
      const y = B[i][1] + (T[i][1] - B[i][1]) * u;
      const s = size * (0.45 + q() * q() * 1.15) * (0.7 + u * 0.4);
      if (put.some((p) => Math.hypot(p[0] - x, p[1] - y) < (p[2] + s) * 1.02)) continue;
      put.push([x, y, s]);
      // すじに 直角（となりの すじの 方）へ ながい しみ。3つに 1つは とぎれた おびの ように のびる
      const dx = T[i + 1][0] - T[i - 1][0];
      const dy = T[i + 1][1] - T[i - 1][1];
      const l = Math.hypot(dx, dy) || 1;
      const long = q() < 0.34 ? 1.7 : 1.05;
      const pts = [];
      for (let a = 0; a < 9; a++) {
        const c = Math.cos((a / 9) * PI * 2) * s * long * (0.62 + q() * 0.6);
        const e = Math.sin((a / 9) * PI * 2) * s * 0.68 * (0.62 + q() * 0.6);
        pts.push([x + (dx * c - dy * e) / l, y + (dy * c + dx * e) / l]);
      }
      shape(ctx, pts, `rgba(${rgb},${((0.5 + q() * 0.4) * (u > 0.82 ? 0.5 + q() * 0.4 : 1)).toFixed(2)})`, null);
    }
  });
}

// ひれの つけねの かげ: からだの 線から 外へ なめらかに きえる（太い 線 1本だと、かたい ふちの 帯に 見えた）
function rootShade(ctx, pts, line, wide, rgb, a) {
  within(ctx, pts, () => { for (let k = 1; k <= 14; k++) stroke(ctx, line, `rgba(${rgb},${a / 14})`, (wide * 2 * k) / 14); });
}

// ひれの よこの おび: すじの こい ところが となりと つながった、とぎれとぎれの なみうつ おび（まるい 点を ならべると てんとうむしの はねに 見える）
function finBars(ctx, f, cols, bars, color, seed) {
  const q = seeded(seed);
  const B = resample(f.base, cols + 1);
  const T = resample(f.tip, cols + 1);
  const wave = q() * 6;
  const at = (i, u) => [B[i][0] + (T[i][0] - B[i][0]) * u, B[i][1] + (T[i][1] - B[i][1]) * u];
  within(ctx, f.pts, () => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let j = 0; j < bars; j++) {
      let run = [];
      const flush = () => {
        if (run.length > 1) trace(ctx, [...run.map((r) => at(r[0], r[1] - r[2])), ...run.slice().reverse().map((r) => at(r[0], r[1] + r[3]))], true);
        run = [];
      };
      for (let i = 0; i <= cols; i++) {
        const u = (j + 0.62 + Math.sin(i * 0.6 + wave + j * 2.1) * 0.17 + (q() - 0.5) * 0.2) / bars;
        const end = q() < 0.24; // とぎれ（はしは 細く する）
        run.push([i, u, ((end ? 0.04 : 0.1) + q() * 0.12) / bars, ((end ? 0.04 : 0.1) + q() * 0.14) / bars]);
        if (end) { flush(); if (q() < 0.5) i++; }
      }
      flush();
    }
    ctx.fill();
  });
}

// ひれの すじ（もようの 上に 細く）
function rays(ctx, f, n, color, w = 0.45) {
  const B = resample(f.base, n);
  const T = resample(f.tip, n);
  within(ctx, f.pts, () => B.forEach((b, i) => stroke(ctx, [b, T[i]], color, w, false)));
}

// 前の ふちの 太い とげ（つけねから 先へ 細く なる）。bend = まんなかの ふくらみ（まっすぐだと 木の いたを さした ように 見える）
function spine(ctx, a, b, w, color, edge, bend = 0) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const P = (t, k) => [a[0] + (b[0] - a[0]) * t + n[0] * (k + bend * 4 * t * (1 - t)), a[1] + (b[1] - a[1]) * t + n[1] * (k + bend * 4 * t * (1 - t))];
  shape(ctx, [P(0.01, w * 0.42), P(0.35, w * 0.42), P(0.7, w * 0.26), [...P(1, 0), 1], P(0.7, -w * 0.26), P(0.35, -w * 0.42), P(0.01, -w * 0.42)], color, edge, 0.4);
}

// ---------- プレコ（セイルフィンプレコ。Pterygoplichthys gibbiceps） ----------
// 30〜50cm。ひくく 長い くさび形（高さは おを のぞいた 長さの 0.21〜0.22）。いちばん 高いのは せびれの すぐ 前で、うなじに こぶ。おなかは まっ平ら、うしろは 長く 細く なる。
// からだは うろこでは なく かたい 骨の いたの 列（よこに 5列、1まいずつ まんなかに ほそい すじ＝りゅうき）。目は 小さく 高い ところ。口は 下むきで、よこからは くちびるの ふくらみだけ 見える。
// せびれは とても 大きな ほ（すじ 13本・高さは 体高の 1.4ばい）。つけねは 長く せなかに つく。おびれは 下が すこし 長い。
// 色: きいろっぽい ちゃいろの あみの めに こい ちゃいろの はんてんが つまる。あたまは 小さく、からだは 大きい。ひれにも 列に なって ならぶ
const PLECO_T = {
  top: [[-80, 7.4], [-80.4, 4], [-78, -0.6], [-72, -5], [-64, -8.8], [-55, -12], [-46, -14.6], [-38, -17], [-31, -17.6], [-22, -16.4], [-8, -13.8], [6, -10.8], [20, -7.8], [34, -5], [46, -3], [56, -2], [64, -1.8]],
  bot: [[64, 8.6], [54, 9.2], [42, 10.6], [28, 12.2], [12, 13.4], [-6, 14], [-26, 14.2], [-46, 14], [-60, 14], [-70, 13.6], [-77, 11.4]],
  gill: [[-42, -15.6], [-37, -7], [-37.4, 3], [-42, 10], [-47, 14]],
};
const PLECO_DARK = '#46291a';
let plecoSpots = null; // 1かい だけ 計算して とって おく（毎回 計算すると おもい）
const pleco = {
  group: 'worldCatfish', level: 2, similar: ['corydoras', 'catfish'],
  box: [-83, -62, 101, 25],
  draw(ctx) {
    const F = handBody(PLECO_T);
    const edge = '#2c1a0e';
    const tan = ['#ecd098', '#d2ac68', '#9c7638'];
    const ray = 'rgba(60,34,14,0.4)';
    const finTan = ['#e6c88c', '#cda462', '#96703a'];
    const sail = sheet(along(F.topY, -29, 21, 9, 2.4), [[-19.4, -54.4], [-10, -59], [2, -60.4], [15, -58], [27, -51.6], [36.6, -42], [41.6, -30.6]], { n: 13, ray, tone: finTan, shade: false });
    const tail = { pts: [[60, 1], [64, -1.8], [71, -5.4], [80, -11.6], [88, -14.6, 1], [86.6, -5], [86.8, 3], [91, 12], [98.6, 22.4, 1], [84, 19], [72, 12.8], [64, 8.6], [60, 5.6]], base: [[62, -1], [64, 3.4], [62, 7.8]], tip: [[87.6, -14], [86.6, -4], [87.4, 5], [98, 21.8]], n: 15, ray, tone: finTan, shade: false };
    const adipose = sheet([[38, -2.4], [45, -1.6], [53, -0.6]], [[45.6, -10.8], [50.6, -9.4], [56.6, -3]], { n: 4, ray, tone: finTan });
    const anal = sheet([[28, 11], [36, 10.4]], [[37, 21.4], [43, 19.6], [45.6, 13]], { n: 6, ray, tone: finTan });
    const pelvic = { pts: [[-5, 9.4], [6, 13], [17, 21, 1], [6, 21.6], [-3, 18], [-8.4, 13.4]], base: [[-5, 10], [-8, 13.4]], tip: [[16.4, 20.8], [10, 21.4], [-2, 18]], n: 8, ray, tone: finTan };
    const pect = { pts: [[-43.4, 5], [-32, 8], [-13.6, 18.6, 1], [-22, 22.6], [-34, 21], [-42.6, 15.4], [-46.4, 9.6]], base: [[-43.4, 5.6], [-46, 10]], tip: [[-14, 18.6], [-22, 22.2], [-34, 20.8], [-42, 15.4]], n: 9, ray, tone: finTan };
    // 大きな ほ・おびれ・小さい ひれ（からだの 下へ つけねを もぐらせる）
    for (const f of [tail, sail, adipose, anal]) fin(ctx, f.pts, f.tone, edge, f);
    finSpots(ctx, sail, 12, 2.5, PLECO_DARK, 1201);
    finSpots(ctx, anal, 3, 1.3, PLECO_DARK, 1203);
    finSpots(ctx, adipose, 3, 1.2, PLECO_DARK, 1207);
    shape(ctx, adipose.pts, null, edge, 0.55);
    rays(ctx, sail, 13, 'rgba(236,206,146,0.55)', 0.7);
    rays(ctx, sail, 13, 'rgba(50,28,12,0.45)', 0.35);
    rootShade(ctx, sail.pts, along(F.topY, -29, 23, 9, 0), 12, '84,40,10', 0.55);
    shape(ctx, sail.pts, null, edge, 0.6);
    spine(ctx, [-28.4, -14], [-19.4, -54.8], 2.8, '#c09656', edge, 0.7);
    spine(ctx, [38.8, -2.8], [45.8, -11], 1.8, '#b88c4e', edge);
    // からだ
    shape(ctx, F.body, vgrad(ctx, -18, 15, ['#b88c4c', '#d4ae6a', '#e4c688', '#ecd6a6']), null);
    // おびれの 色へ とかすのは 地の 色だけ。はんてんと いたは その 上に 描き、おびれの ねもとまで つづける（もようごと とかすと、そこだけ うすい 帯に 見えた）
    meltTail(ctx, F.body, 52, 64, '214,176,110');
    plecoSpots ??= netSpots(scatter([-80, -18, 66, 13], 2400, (x) => (x < -42 ? 2.9 + (x + 80) * 0.045 : Math.min(7, 5.6 + (x + 42) * 0.03) - Math.max(0, x - 40) * 0.07), (x, y) => y > F.topY(x) - 1 && y < F.botY(x) - 1.6, 1204), 1.35);
    within(ctx, F.body, () => {
      // 骨の いた: 5列。1まいずつ うしろの ふちの かげ、まんなかに りゅうき。
      // りゅうきの 光は はんてんの 下に 引き、上には ごく うすく だけ 重ねる（あかるい 線が はんてんを 切ると、ヒョウの もようが ちゃいろの らくがきに 見えた）
      const cuts = [0, 0.19, 0.41, 0.63, 0.84, 1];
      const keels = (alpha) => {
        for (let r = 0; r < 5; r++) stroke(ctx, along((x) => F.at(x, cuts[r] + (cuts[r + 1] - cuts[r]) * 0.52), -36, 64, 14, 0), `rgba(255,236,194,${alpha})`, 0.7);
      };
      keels(0.6);
      fillAll(ctx, plecoSpots, PLECO_DARK);
      keels(0.13);
      for (let r = 0; r < 5; r++) {
        const v0 = cuts[r];
        const v1 = cuts[r + 1];
        const vm = v0 + (v1 - v0) * 0.52;
        for (let x = -33 + (r % 2) * 3; x < 64; x += 6.6 - Math.max(0, x + 10) * 0.032) { // いたは おへ むかって 小さく なる
          const P = (dx, v) => [x + dx, F.at(x + dx, v)];
          const rim = [P(-1.6, v0), P(0.4, v0 + (v1 - v0) * 0.24), P(1.5, vm), P(0.4, v0 + (v1 - v0) * 0.8), P(-1.6, v1)];
          stroke(ctx, rim.map((p) => [p[0] - 0.5, p[1]]), 'rgba(24,12,4,0.15)', 1.5);
          stroke(ctx, rim, 'rgba(24,12,4,0.62)', 0.45);
        }
        if (r < 4) stroke(ctx, along((x) => F.at(x, v1), -36, 64, 14, 0), 'rgba(24,12,4,0.34)', 0.45);
      }
      // 光と かげ（せなかは こく、おなかの ふちは くらい）
      ctx.fillStyle = vgrad(ctx, -18, 15, ['rgba(30,14,4,0.28)', 'rgba(255,240,210,0.14)', 'rgba(255,240,210,0.04)', 'rgba(30,14,4,0.3)']);
      ctx.fillRect(-84, -20, 152, 38);
    });
    // まるみは おの つけねの 先まで のばした 形で つける（からだの はしに そわせると、おの つけねに たての かげが できる）
    within(ctx, F.body, () => volume(ctx, [...PLECO_T.top, [76, -4], [76, 11], ...PLECO_T.bot], { dark: 0.14, wide: 6, light: 0.1 }));
    // あたま: うしろの ふち・えらの あな・ほおの つやの ない 骨
    within(ctx, F.body, () => {
      const g = PLECO_T.gill;
      stroke(ctx, g.map(([x, y]) => [x + 1.3, y]), 'rgba(24,12,4,0.3)', 2.2);
      stroke(ctx, g, 'rgba(24,12,4,0.75)', 0.8);
      stroke(ctx, g.map(([x, y]) => [x - 1, y]), 'rgba(255,232,186,0.45)', 0.5);
      stroke(ctx, [[-70, 1], [-60, 1.8], [-50, 5]], 'rgba(24,12,4,0.3)', 0.7);
      shape(ctx, [[-81, 8.4], [-72, 11], [-60, 11.4], [-46, 11.6], [-40, 16], [-80, 17]], 'rgba(238,216,168,0.7)', null);
    });
    rays(ctx, tail, 15, ray, 0.42); // すじは からだの 中から はじまる
    finSpots(ctx, tail, 7, 2, PLECO_DARK, 1202);
    stroke(ctx, tail.pts.slice(1, -1), edge, 0.6);
    rimLine(ctx, PLECO_T, edge, 0.8);
    // 下むきの 口。はなさきの 下に ぺたりと つく うすい くちびる。前の ふちは はなさきの 線から そのまま つづき、下の ふちは おなかと ほぼ 同じ 高さ
    // （あつく 下へ 出すと、ちょうつがいの ついた あごや つけあごに 見えた）
    const lip = [[-80.2, 6.6], [-79.8, 9.4], [-78.6, 12.6], [-76, 15], [-71.6, 16.4], [-66, 16.5], [-61.4, 15.6], [-57.6, 14.2], [-60, 12.2], [-68, 11], [-75, 9]];
    barbel(ctx, [[-61, 14.4], [-57, 15.6], [-53, 18]], 1.5, '#d9bd84', 'rgba(70,42,18,0.85)', 6);
    shape(ctx, lip, vgrad(ctx, 8, 16.4, ['rgba(236,214,164,0)', 'rgba(238,217,170,0.95)', '#d3b67c']), null);
    within(ctx, lip, () => {
      stroke(ctx, [[-80, 10.2], [-75, 12.6], [-67, 13.4], [-59, 13.2]], 'rgba(70,42,18,0.16)', 2.6); // はなさきの かげ
      stroke(ctx, [[-79.6, 9.8], [-75, 12], [-67, 12.9], [-59, 12.9]], 'rgba(70,42,18,0.6)', 0.6);
      for (let i = 0; i < 9; i++) stroke(ctx, [[-75.4 + i * 1.7, 15], [-75.8 + i * 1.8, 16.6]], 'rgba(110,74,36,0.4)', 0.35, false); // きゅうばんの ひだ
    });
    stroke(ctx, [[-80.4, 5.4], ...lip.slice(1, 8)], edge, 0.8);
    // 手前の はらびれ・むなびれ（前の ふちは とても 太い とげ）
    for (const [f, cols, a, b, w, seed] of [[pelvic, 4, [-5.4, 10.4], [17, 21], 2.2, 1205], [pect, 5, [-44, 6.6], [-13.4, 18.8], 3.6, 1206]]) {
      fin(ctx, f.pts, f.tone, edge, f);
      finSpots(ctx, f, cols, 1.7, PLECO_DARK, seed);
      rays(ctx, f, cols * 2, 'rgba(50,28,12,0.35)', 0.35);
      shape(ctx, f.pts, null, edge, 0.6);
      spine(ctx, a, b, w, '#c09656', edge, -1.2);
      for (let k = 1; k < 7; k++) stroke(ctx, [[a[0] + (b[0] - a[0]) * k * 0.13, a[1] + (b[1] - a[1]) * k * 0.13 - 1.8], [a[0] + (b[0] - a[0]) * k * 0.13 + 0.7, a[1] + (b[1] - a[1]) * k * 0.13 - 0.5]], 'rgba(50,28,12,0.6)', 0.4, false);
    }
    // 目（小さく 高い。まわりに うすい わ）・すこし もりあがった はなの あな
    disc(ctx, -56, -7.6, 3.3, '#d8b778', 'rgba(44,24,10,0.7)', 0.5);
    eye(ctx, -56, -7.6, 2.3, { iris: '#c89a4c', pupilR: 0.6 });
    oval(ctx, -67.6, -5.4, 1.7, 1.1, '#d8b778', 'rgba(44,24,10,0.7)', 0.4, -0.5);
    disc(ctx, -67.8, -5.4, 0.6, '#2a1608');
  },
};

// プレコ 2まいめ: ガラスに すいついた ところを ガラスの こちらがわから（まっすぐ したがわ だけ）。
// したと よこを 1まいに まぜると、目・せなか・おなかの むきが ばらばらに 見えて わからなく なった。そこで したがわ だけに しぼる。
// あたまを ななめ 上に して、左右の むなびれ・はらびれを ひろげて はりつく（まよこに ねかせると しんだ 魚や エイに 見える）。
// 口は とじて、くちびるの わを ガラスに つける（くわしくは 口の ところの せつめい）。さかなの うしろに ガラスの いたと てりを うすく おく
// 大きな せびれは からだの うしろに かくれて 見えない。ヒョウの もようは からだの ふちと ひれに のこす
const PLECO_UNDER_HALF = [[-80, 0], [-79.4, 6.4], [-77, 11.6], [-72, 16], [-65, 19.2], [-56, 21.4], [-46, 22.6], [-36, 22.2], [-24, 20.4], [-10, 17.6], [4, 14.4], [18, 11.2], [32, 8.4], [46, 6.2], [58, 5], [66, 4.6, 1]]; // さいごは 角（なめらかな ままだと、おの つけねで ぬりが 線の そとへ はみだす）
let plecoUnderSpots = null;
const plecoUnder = {
  box: [-79, -73, 105, 46],
  draw(ctx) {
    // からだの 線（x）に そった 点を、ななめに かたむけて おく。おびれへ むかって すこし まげる
    const Q = pose(0.66, 0.96, -4, -6);
    const m = (list) => Q.map(list.map((p) => [p[0], p[1] - Math.max(0, p[0] - 4) ** 2 * 0.0042, ...p.slice(2)]));
    const half = (x) => lineY(PLECO_UNDER_HALF, x);
    const edge = '#4a3018';
    const tan = ['#ecd2a0', '#d6b074', '#a37c44'];
    const ray = 'rgba(80,50,22,0.4)';
    const dark = 'rgba(80,47,26,0.92)';
    const put = (f) => ({ ...f, pts: m(f.pts), base: m(f.base), tip: m(f.tip), ray, tone: tan });
    // すいそうの ガラス: うすい 水いろの いたと、ななめの 長い てり。ガラスが ないと「あおむけに たおれた 魚」に 見えた
    const pane = [[-78, -72, 1], [104, -72, 1], [104, 45, 1], [-78, 45, 1]];
    const shine = [[[-37, 45], [-16, 45], [62, -72], [41, -72]], [[-6, 45], [0, 45], [78, -72], [72, -72]]].map((l) => l.map((p) => [...p, 1]));
    shape(ctx, pane, lgrad(ctx, -78, -72, 104, 45, ['#eef6f8', '#e3eff3', '#edf5f7']), 'rgba(120,160,176,0.6)', 0.7);
    stroke(ctx, [[-75.4, 42.4], [-75.4, -69.4], [101.4, -69.4]], 'rgba(255,255,255,0.95)', 1, false); // いたの あつみ
    for (const l of shine) shape(ctx, l, 'rgba(255,255,255,0.6)', null);
    // おびれ（ひねって すこし 見える）。つけねは からだの 中から
    const tail = put({ pts: [[61, -3, 1], [66, -4.4], [75, -9.6], [86, -15], [97, -19, 1], [92, -8], [89.6, 0], [93, 8], [101, 17, 1], [87, 13.6], [76, 9.4], [66, 4.4], [61, 3, 1]], base: [[62, -4.4], [64, 0], [62, 4.4]], tip: [[96, -18.4], [91.6, -8], [89.6, 0], [92.8, 8], [100, 16.6]], n: 13, shade: false });
    fin(ctx, tail.pts, tan, edge, tail);
    // 左右の むなびれと はらびれ。前の ふちは とても 太い とげ
    for (const k of [-1, 1]) {
      const flip = (l) => l.map((p) => [p[0], p[1] * k, ...p.slice(2)]);
      for (const [f, a, b, w, cols, seed] of [
        [{ pts: [[-10, 13], [-1, 24], [11, 36, 1], [19, 34.6], [24, 28], [21, 19], [8, 10]], base: [[-9, 14], [6, 11]], tip: [[11.6, 35.6], [19, 34], [23.6, 28], [21, 19.4]], n: 9 }, [-8.6, 13], [11, 36.4], 3, 5, 1212],
        [{ pts: [[-46, 17], [-42, 34], [-31, 55, 1], [-20, 53], [-12, 45], [-11, 34], [-18, 24], [-30, 17]], base: [[-45, 18], [-31, 17]], tip: [[-30.6, 54.4], [-20, 52.6], [-12.4, 45], [-11.4, 34], [-18, 24.4]], n: 12 }, [-45, 16.4], [-31, 55.4], 4.8, 6, 1214],
      ]) {
        const g = put({ ...f, pts: flip(f.pts), base: flip(f.base), tip: flip(f.tip) });
        fin(ctx, g.pts, tan, edge, g);
        finSpots(ctx, g, cols, 2, dark, seed + k);
        rays(ctx, g, cols * 2, ray, 0.35);
        shape(ctx, g.pts, null, edge, 0.6);
        const [p, q] = m(flip([a, b]));
        spine(ctx, p, q, w, '#cfa562', edge, k * 1.6);
      }
    }
    // からだ: ふちに よこがわの ヒョウの もようが すこし のぞき、まんなかは 平らな クリームいろの おなか
    const side = (k, f = 1, x0 = -81) => PLECO_UNDER_HALF.filter(([x]) => x > x0).map(([x, y, ...c]) => [x, y * k * f, ...c]);
    const body = m([...side(1), ...side(-1).slice(1).reverse()]);
    const across = (stops) => { const a = Q.pt([-20, -23]); const b = Q.pt([-20, 23]); return lgrad(ctx, a[0], a[1], b[0], b[1], stops); };
    shape(ctx, body, across(['#b88c4c', '#dcb876', '#e4c688', '#dcb876', '#b08444']), null);
    plecoUnderSpots ??= {
      rim: netSpots(scatter([-80, -24, 64, 24], 2600, (x) => (x < -40 ? 4.4 : 5.4 - Math.max(0, x) * 0.03), (x, y) => Math.abs(y) < half(x) && Math.abs(y) > half(x) * (x < 10 ? 0.74 : 0.74 - (x - 10) * 0.016), 1211), 1.2),
      belly: scatter([-78, -20, 40, 20], 900, (x) => 5.6 + Math.max(0, -x - 40) * 0.02, (x, y) => Math.abs(y) < half(x) * 0.78 && (x > -46 || Math.abs(y) > 15.4), 1216),
    };
    const inner = [];
    for (let x = -76; x <= 44; x += 6) inner.push([x, Math.max(1, half(x) * (x < 0 ? 0.8 : 0.8 - x * 0.012) * (x < -72 ? 0.7 : 1) + Math.sin(x * 1.3) * 0.5)]);
    const belly = m([...inner, ...inner.map(([x, y]) => [x, -y]).reverse()]);
    within(ctx, body, () => {
      fillAll(ctx, plecoUnderSpots.rim.map(m), PLECO_DARK);
      shape(ctx, belly, across(['#dcc290', '#f4e7c8', '#faf2de', '#f4e6c6', '#d8bc88']), 'rgba(96,62,30,0.4)', 0.5);
      const q = seeded(1217);
      for (const [x, y] of plecoUnderSpots.belly) { const [p] = m([[x, y]]); shape(ctx, ell(p[0], p[1], 1.5 + q() * 1, 1.2 + q() * 0.6, 9, q() * 3), `rgba(92,56,28,${0.62 + q() * 0.25})`, null); }
      // うしろの からだは 左右から いたが まきこむ
      for (let x = -28; x < 62; x += 5.4 - Math.max(0, x) * 0.02) for (const k of [-1, 1]) {
        const h = half(x) * k;
        const v = x < 6 ? 0.74 : Math.max(0.06, 0.74 - (x - 6) * 0.024);
        stroke(ctx, m([[x - 1.4, h * 1.02], [x + 1.6, h * (1 + v) / 2], [x, h * v]]), 'rgba(40,22,8,0.5)', 0.45);
      }
      // えらの あな: むなびれの 前の みじかい すきま
      for (const k of [-1, 1]) stroke(ctx, m([[-37.4, k * 18], [-35.6, k * 14.6], [-36.6, k * 10.6]]), 'rgba(84,50,22,0.6)', 0.9);
    });
    volume(ctx, body, { dark: 0.15, wide: 6, light: 0.08 });
    finSpots(ctx, tail, 6, 1.9, dark, 1218);
    rays(ctx, tail, 13, ray, 0.35);
    stroke(ctx, tail.pts.slice(1, -1), edge, 0.6);
    stroke(ctx, m([...side(1).reverse(), ...side(-1).slice(1)]), edge, 0.8);
    // しりびれ（おなかの まんなかの 線から）
    oval(ctx, ...m([[17, 0]])[0], 1.4, 1, '#b08a5c', 'rgba(74,48,24,0.6)', 0.4);
    // ま下から 見るので たたんだ ほそい 葉の 形（よこへ ひらいた 形だと、そこだけ よこから 見た 魚に なった）
    const anal = put({ pts: [[24, -0.6], [31, -1.6], [39, -1.8], [47.6, 0.4, 1], [42, 3], [34, 3.2], [26, 1.4]], base: [[24.6, 0], [33, 0.6]], tip: [[40, -1.4], [47, 0.6], [40, 2.8]], n: 5, shade: false });
    fin(ctx, anal.pts, tan, edge, anal);
    finSpots(ctx, anal, 2, 1.2, dark, 1210);
    shape(ctx, anal.pts, null, edge, 0.55);
    // きゅうばんの 口: ガラスに ぺたりと ついた 平たい くちびるの わ。よこの まんなかの すじが とじた 口で、上くちびる（前）は せまく、
    // 下くちびる（うしろ）は ひろくて、まんなかに あさい くぼみ。くちびる ぜんたいに こまかい つぶが ならぶ。
    // （口を 大きく あけて 歯を 見せると、わらう かいぶつに 見えた。くちびるを 濃い 線で 囲むと はりつけた クッキーに 見えるので、ふちは おなかの 色に ちかく やわらかく する）
    const lip = [];
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * PI * 2;
      const c = Math.cos(t);
      const dent = Math.exp(-((Math.sin(t) * 4.2) ** 2)) * (c > 0 ? 2.2 : 0);
      lip.push([-62.4 + c * (c > 0 ? 12.6 : 11.4) - dent + Math.sin(i * 2.6) * 0.16, Math.sin(t) * 14.6]);
    }
    for (const k of [-1, 1]) barbel(ctx, m([[-61, k * 13], [-56, k * 16.6], [-50.6, k * 17.6], [-45.4, k * 16]]), 2, '#ead6a8', '#7a5a34', 10);
    for (const [w, a] of [[4.4, 0.08], [2.8, 0.1], [1.4, 0.12]]) shape(ctx, m(lip), null, `rgba(96,62,28,${a})`, w); // ガラスに ついた ふちの かげ
    const at = Q.pt([-62, 0]);
    shape(ctx, m(lip), rgrad(ctx, at[0], at[1], 14.4, ['#e9cc9c', '#ecd2a4', '#f0dab0', '#eed6a8', '#dcbd86']), 'rgba(112,74,38,0.85)', 0.55);
    within(ctx, m(lip), () => {
      // つぶは 口の すじの 近くで 大きく、ふちへ むかって 小さく
      for (let r = 0; r < 6; r++) for (let i = 0; i < 12 + r * 5; i++) {
        const t = ((i + (r % 2) * 0.5) / (12 + r * 5)) * PI * 2;
        const f = 0.33 + r * 0.115;
        const [x, y] = [-63 + Math.cos(t) * 12.2 * f, Math.sin(t) * 14.6 * f];
        if (Math.abs(x + 64 + y * y * 0.02) < 1.9 && Math.abs(y) < 10) continue; // 口の すじの 上には おかない
        const [p] = m([[x, y]]);
        disc(ctx, p[0] + 0.12, p[1] + 0.14, 0.62 - r * 0.05, 'rgba(140,96,54,0.36)');
        disc(ctx, p[0] - 0.12, p[1] - 0.14, 0.34 - r * 0.025, 'rgba(255,246,222,0.75)');
      }
    });
    // とじた 口: 左右へ ゆるく まがる ほそい すじ と、その ふちに すこしだけ のぞく くしの ような 歯
    const slit = (y) => -64.4 - y * y * -0.02;
    const line = [-9.4, -6, -3, 0, 3, 6, 9.4].map((y) => [slit(y) , y]);
    stroke(ctx, m(line), 'rgba(140,100,58,0.3)', 2.2);
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const y = k * (1.2 + i * 0.62); stroke(ctx, m([[slit(y) - 1.1, y], [slit(y) + 1.1, y]]), 'rgba(250,238,204,0.95)', 0.34, false); }
    stroke(ctx, m(line), '#5e3a20', 0.95);
    // ガラスの てりは さかなの 手前にも うすく かかる（さかなは ガラスの むこう）
    for (const l of shine) shape(ctx, l, 'rgba(255,255,255,0.14)', null);
  },
};

// ---------- コリドラス・パンダ（Corydoras panda） ----------
// 4〜5cm。はじめの 記載の 標本の 数字: 体高 ÷ 体長 0.377、あたま ÷ 体長 0.31、せびれの とげ ÷ 体長 0.20。
// はなさきから せびれまで まっすぐ きゅうに のぼり、せびれは 高く とがる。おなかは 平ら。おの つけねは はっきり くびれ、おびれは ふたまた。
// からだの よこは 上下 2列の たてに 長い いた（あわせめは まんなかの 線）。うろこは 描かない。
// 色: しろっぽい クリームいろに ピンクが すこし。くろい ところは 3つだけ: 目を とおる おび・せびれ・おの つけね。ほかの ひれは すきとおる。
// 目は くろい おびの 中に あるので、あかるい わと 光を つける（ないと 目が きえる）
const CORY_T = {
  top: [[-57, 9], [-57.4, 6], [-55, 1.4], [-50, -3.6], [-43, -8.8], [-35, -13.4], [-26, -17.6], [-17, -20.6], [-10, -20.8], [0, -19.2], [11, -16.4], [22, -13], [32, -9.8], [40, -8], [47.4, -7.8]],
  end: [[49.6, -4.6], [50.2, -0.9], [49.6, 2.8]],
  bot: [[47.4, 6], [40, 6.6], [32, 9.4], [22, 13.4], [10, 16.6], [-4, 18], [-20, 18.2], [-34, 17.8], [-44, 16.4], [-51, 14], [-55.4, 11.6]],
  gill: [[-27, -13], [-23, -5], [-23, 4], [-26, 12], [-31, 16.6]],
};
const corydoras = {
  group: 'worldCatfish', level: 2, similar: ['pleco', 'catfish'],
  box: [-67, -47, 78, 32],
  draw(ctx) {
    const F = handBody(CORY_T);
    const edge = '#6a5a50';
    const black = '#17161a';
    const clear = ['rgba(250,244,232,0.95)', 'rgba(232,222,206,0.95)', 'rgba(190,176,160,0.95)'];
    const ray = 'rgba(96,80,70,0.5)';
    // すな（ひくく うすく 小さく）。むなびれと はらびれの 先だけが ふれる 高さ（はなれると うかんで 見え、からだまで つけると かげが 1つに なる）
    const sand = [[-66, 27.8], [-58, 26.4], [-47, 26], [-34, 26], [-18, 24.7], [-2, 25.1], [12, 25], [24, 27], [8, 28], [-16, 27.8], [-40, 28.6], [-56, 28.4]];
    shape(ctx, sand, 'rgba(226,206,164,0.55)', null);
    sprinkle(ctx, sand, 45, 0.45, 'rgba(150,118,70,0.5)', 1221);
    const dorsal = sheet(along(F.topY, -14, 9, 6, 2), [[-7.6, -45], [-2, -41.4], [5, -33.6], [10, -26], [13, -19.6]], { n: 8, spines: 1, ray: 'rgba(120,112,120,0.4)' });
    const tail = { pts: [[42, -7], [47.4, -7.8], [55, -13.2], [65, -20.4], [75, -25.6, 1], [70.4, -13], [63.4, -1], [70.4, 11], [75.4, 23.6, 1], [65, 18.6], [55, 11.6], [47.4, 6], [42, 5.6]], base: [[47, -7], [49, -1], [47, 5.6]], tip: [[74.6, -25], [70, -12.6], [64, -1], [70, 10.6], [75, 23]], n: 17, ray, tone: clear, branch: true };
    const adipose = { pts: [[25, -10.4], [31, -18.6, 1], [34.4, -15], [36.4, -7.6]], tone: clear };
    const anal = sheet([[21, 12.4], [31, 8.6]], [[27, 24], [33.6, 21.6], [38, 14]], { n: 7, ray, tone: clear, branch: true });
    for (const f of [tail, adipose, anal]) fin(ctx, f.pts, f.tone, edge, f);
    spine(ctx, [25.6, -11], [31.2, -19], 1.6, '#f2e8d4', edge);
    // せびれ: ほぼ ぜんぶが くろい もん（ふちと うしろだけ すこし すける）。とげは 1本 つよく
    fin(ctx, dorsal.pts, clear, edge, dorsal);
    within(ctx, dorsal.pts, () => {
      shape(ctx, [[-20, -14], [-13, -36], [-7, -43.4], [-2.6, -39.4], [4, -31.6], [8.6, -24.6], [10, -15], [4, -10]], black, null);
      stroke(ctx, [[8.6, -26], [10.4, -18]], 'rgba(23,22,26,0.4)', 1.6);
    });
    rays(ctx, dorsal, 8, 'rgba(150,146,156,0.35)', 0.4);
    shape(ctx, dorsal.pts, null, '#1a181a', 0.6);
    spine(ctx, [-13.4, -17.6], [-7.6, -45.4], 2.4, '#2a282e', black);
    // からだ
    shape(ctx, F.body, vgrad(ctx, -21, 18, ['#d8c4a4', '#ecd9c0', '#f6e6d6', '#fbf1e6', '#f8ece0']), null);
    within(ctx, F.body, () => {
      glow(ctx, 6, 4, 26, '238,176,158', 0.3); // ほんのり ピンク
      glow(ctx, -27, 7, 11, '120,170,130', 0.42); // えらぶたの みどりの てり
      // 上下 2列の いた。よこの まんなかの 線で 上と 下が 出あい、うしろへ あさく とがる「く」の 字に なる。間かくは おへ むかって せまく、
      // せなかと おなかの ふちの 近くで 線は きえる（同じ こさ・同じ 間かくの たての 線は、あばらぼねや たるに 見えた）。
      // 下の 列は いたの 半分だけ ずらす: 上と 下の 線が つながって せなかから おなかまで 1本の しまに なる のを ふせぐ
      const mid = (x) => lineY([[-26, -1.4], [0, -2], [24, -1.6], [48, -0.8]], x);
      const fade = (rgb, a) => vgrad(ctx, -20.6, 18, [0, 0.55, 1, 1, 0.9, 0.45, 0].map((k) => `rgba(${rgb},${(a * k).toFixed(3)})`));
      const [soft, light, thin] = [fade('150,112,92', 0.15), fade('255,255,255', 0.25), fade('128,96,82', 0.34)];
      for (let x = -25, step = 4.7; x < 47; x += step, step = Math.max(2.4, step - 0.13)) {
        for (const dir of [-1, 1]) {
          const sx = dir < 0 ? x : x + step / 2;
          const far = dir < 0 ? F.topY(sx) - 1 : F.botY(sx) + 1;
          const m = mid(sx);
          const back = dir < 0 ? 5 : 5.8;
          const line = [0, 0.22, 0.5, 0.78, 1].map((t) => [sx + 3.4 - back * (t * 0.45 + t * t * 0.55), m + (far - m) * t]);
          stroke(ctx, line.map(([a, b]) => [a - 0.9, b]), soft, 1.7);
          stroke(ctx, line.map(([a, b]) => [a + 0.6, b]), light, 0.5);
          stroke(ctx, line, thin, 0.34);
        }
      }
      stroke(ctx, [[-25, -1.4], [0, -2], [24, -1.6], [47, -0.8]], 'rgba(120,90,74,0.5)', 0.5);
      stroke(ctx, [[-25, -0.6], [0, -1.2], [24, -0.8], [47, 0]], 'rgba(255,255,255,0.6)', 0.5);
      // せびれの 下の くろの つづき（せなかの ふちだけ）
      shape(ctx, [[-17, -23], [-15, -18.4], [-6, -17.4], [6, -15.6], [11, -18], [6, -23]], black, null);
      // おの つけねの くろい もん（上下の ふちに とどく まるみの ある 面。うしろは からだの はしまで くろい）
      // 前の ふちは いたの ならびに そって でこぼこに し、いたの 線と すみ色の にじみを のこす（まっすぐな ふちの べたの くろは、テープを まいた ように 見えた）
      for (const [x, y, r] of [[33.5, -6.6, 4.4], [31.6, -1, 4.6], [33.4, 4.6, 4.4]]) glow(ctx, x, y, r, '40,34,38', 0.75);
      shape(ctx, [[36.4, -12], [35.6, -8], [32.6, -6.2], [33.4, -3.6], [30.6, -1], [32.8, 1.2], [31.8, 4], [35.4, 5.8], [36.6, 11, 1], [56, 11, 1], [56, -12, 1]], black, null);
      for (let x = 35.6; x < 47; x += 3.5) for (const [d, far] of [[-1, F.topY(x)], [1, F.botY(x)]]) stroke(ctx, [[x - 0.6, -1], [x + 1.4, -1 + (far + 1) * 0.35], [x + (d < 0 ? -0.8 : -1.6), far]], 'rgba(150,146,160,0.42)', 0.45);
      stroke(ctx, [[33, -1.2], [48, -0.8]], 'rgba(150,146,160,0.4)', 0.5);
    });
    // あたま（いたの ない なめらかな 骨）
    within(ctx, F.body, () => {
      shape(ctx, F.head, vgrad(ctx, -18, 17, ['#d8c4a4', '#f0dfc8', '#fbf0e2', '#f8ead8']), null);
      within(ctx, F.head, () => {
        glow(ctx, -28, 6, 9, '96,156,120', 0.5);
        glow(ctx, -30, 4, 5, '236,206,140', 0.45);
        // パンダの くろい おび: 左右の 目を つなぐ おびが あたまの 上を こえて おり、目の まわりで まるく ひろがる。
        // （下を ほそく とがらせると かいぞくの がんたいに 見えた。上は ひろく、下は まるく、ふちは すみ色に すこし にじませる）
        glow(ctx, -36.4, -2.6, 9.6, '40,34,38', 0.62);
      });
      // おびは あたまの 上の ふちまで 1まいの 面で とどける（あたまの 形で 切ると、うしろの 上の かどに すきまが あき、2つの シールに 見えた）
      const mask = [[-46, -15, 1], [-45, -8.6], [-43.2, -2.4], [-41.4, 3.2], [-37.6, 6.6], [-33.4, 5.4], [-30.4, 1], [-28.8, -5], [-27.6, -11], [-25.4, -15.4], [-23, -22, 1], [-36, -22, 1]];
      for (const [w, a] of [[3, 0.12], [2, 0.18], [1.1, 0.3]]) shape(ctx, mask, null, `rgba(40,34,38,${a})`, w);
      shape(ctx, mask, black, null);
      stroke(ctx, [[-39, -9.6], [-34, -12.2], [-30, -14]], 'rgba(170,176,190,0.3)', 1.6);
      const g = CORY_T.gill;
      stroke(ctx, g.map(([x, y]) => [x + 1.3, y]), 'rgba(90,60,50,0.22)', 2.2);
      stroke(ctx, g, 'rgba(90,62,52,0.8)', 0.7);
      stroke(ctx, g.map(([x, y]) => [x - 0.9, y]), 'rgba(255,255,255,0.6)', 0.5);
    });
    volume(ctx, F.body, { dark: 0.1, wide: 6, light: 0.16 });
    // ふちの 線は くろい もんの ところだけ くろく、おびれの ふちで おわる
    rimLine(ctx, CORY_T, lgrad(ctx, 32, 0, 35, 0, [edge, black]), 0.75);
    // くろは おびれの すじの ねもとへ こぼれて おわる
    for (let k = -4; k <= 4; k++) shape(ctx, [[46.5, -1.9 + k * 1.45, 1], [56 + (k % 2 ? 3 : 0) - Math.abs(k) * 0.5, -1 + k * 2.4, 1], [46.5, 0.1 + k * 1.45, 1]], 'rgba(23,22,26,0.72)', null);
    stroke(ctx, along(F.topY, -48, -22, 9, 0), lgrad(ctx, -48, 0, -22, 0, ['rgba(23,22,26,0)', black, black, black, black, 'rgba(23,22,26,0)']), 0.85); // おびの ところは ふちも くろい（はしは うすく きえる）
    // 目: ちゃいろがかった 金いろの わ・くろい ひとみ・光（あかるい きいろの わは まんがの 目に 見えた）
    disc(ctx, -36, -2.6, 4.6, '#cdb588', '#0c0b0d', 0.6);
    eye(ctx, -36, -2.6, 4.1, { iris: '#a57c3a', pupilR: 0.62 });
    disc(ctx, -37.3, -4, 1.05, 'rgba(255,255,255,0.95)');
    oval(ctx, -48.6, -1.6, 1.3, 0.8, '#4a3a34', null, 0, -0.6); // はなの あな
    // 口（小さく ひくい）と みじかい ひげ（目の はばの 1〜1.5ばい。すなへ むかって 下へ）
    stroke(ctx, [[-56.4, 10.8], [-53.4, 11.6], [-50.6, 13]], 'rgba(80,54,46,0.85)', 0.8);
    // ひげは 口の はしの ねもとから、うしろへ ながれる（1本ずつ べつの むきに たらすと、小さな あしや ねっこに 見えた）
    const bar = '#f0dcc6';
    for (const [pts, w] of [[[[-55.4, 11], [-59, 13.6], [-61.4, 18.4]], 1.2], [[[-54, 12.2], [-55.6, 17], [-54, 21.6], [-51.4, 24]], 1.5], [[[-52.4, 13], [-52, 17], [-48.6, 20.6], [-45, 21.6]], 1.5]]) barbel(ctx, pts, w, bar, '#8a6e60', 9);
    // くちびる（ひげの ねもとを つつむ）
    shape(ctx, [[-56.8, 10.2], [-54.4, 10.4], [-51.4, 12], [-50.2, 13.8], [-52, 14.6], [-54.6, 13.4], [-56.6, 11.8]], '#f0d9c4', 'rgba(100,72,60,0.8)', 0.5);
    // 手前の むなびれと はらびれ（この 2つで すなの 上に からだを ささえる）
    const pect = { pts: [[-30, 11.6], [-20, 15], [-8, 24.4, 1], [-17, 25], [-26, 21.4], [-31.4, 15.6]], base: [[-30, 12.2], [-31, 15.4]], tip: [[-8.6, 24], [-17, 24.6], [-26, 21.2]], n: 8, ray, tone: clear };
    const pelvic = { pts: [[-2, 15.4], [5, 18.6], [11.4, 25.4, 1], [3, 25], [-3.4, 21.4], [-5, 17.4]], base: [[-2, 16], [-4.6, 17.6]], tip: [[11, 25], [3, 24.6], [-3, 21.4]], n: 7, ray, tone: clear };
    for (const f of [pelvic, pect]) fin(ctx, f.pts, f.tone, edge, f);
    spine(ctx, [-30, 13], [-7.6, 24.6], 2.2, '#f0e2c8', edge);
  },
};

// ---------- サカサナマズ（Synodontis nigriventris） ----------
// 5〜9cm。おなかを 上・せなかを 下に して、えだや はっぱの すぐ 下を およぐ。絵は まわさずに、はじめから さかさまの 点で 形を 決めた（光は ふつうに 上から あたる）。
// 上が おなか（ひらたい）、下が せなか（つよく まるい）。大きな とげの ある せびれは 下へ、はらびれ・しりびれは 上へ のびる。あぶらびれは 大きく 長い。おびれは ふかく われる。
// 口は あたまの 上の ほう（ほんとうは 下がわ）、目は 大きく 口より 下。ひげは 6本: 上あごの 1ついは 長く なめらか、下あごの 2ついは はねの ように 枝わかれ。
// 色: うすちゃいろに こい ちゃいろの まだら。おなかは せなかより くろい（ふつうの 魚と ぎゃく）。ひれを ぴんと はって、生きて げんきに 見せる
const UPSIDE_T = {
  // top = 画面の 上＝おなか、bot = 画面の 下＝せなか
  top: [[-55, -4.4], [-53.6, -7.4], [-49, -10.4], [-41, -12.8], [-31, -14.4], [-18, -15.4], [-4, -15.4], [10, -14.2], [22, -11.8], [33, -8.6], [42, -6.4], [51, -5.8]],
  bot: [[51, 6], [42, 6.8], [32, 9.6], [20, 13.6], [8, 17.4], [-4, 20.2], [-15, 21.4], [-25, 20.6], [-34, 17.6], [-42, 13.2], [-49, 7.6], [-53.4, 2.2], [-55.4, -1.4]],
  gill: [[-24, -13.6], [-19.6, -5], [-20, 4], [-24, 12], [-27, 19.6]],
};
const upsideDownCatfish = {
  group: 'worldCatfish', level: 2, similar: ['corydoras', 'torrentCatfish', 'pleco'], // ナマズは 入れない（名前に「ナマズ」が 入って いて、どちらも 正しく 見える）
  box: [-76, -57, 82, 66],
  draw(ctx) {
    const F = handBody(UPSIDE_T);
    const edge = '#3a2a1c';
    const fn = ['#dcc49a', '#bb9c6c', '#86683e'];
    const ray = 'rgba(66,44,24,0.45)';
    const spotCol = '#573a22';
    // ---- 上の しずんだ 木 ----
    // 右上から のびる ながれ木の 下がわに あおい もが つき、口が その 下に ある＝「木の したがわの えさを さがす」ので さかさま、と わかる ように する。
    // からだとの あいだに すきまを のこす（かげで くっつかない）
    const wood = [[-74, -34.8, 1], [-71.6, -37.6, 1], [-73.6, -40.4, 1], [-68, -42.4, 1], [-57, -42.6], [-42, -43], [-22, -45.6], [0, -47.6], [26, -50.4], [52, -53.4], [80, -55, 1], [80.6, -46], [64, -43], [48, -42], [30, -39], [12, -37.4], [-8, -35], [-26, -32.4], [-42, -31], [-56, -31], [-67, -32.6]];
    // もは 木の 下の ふちから たれる みじかい ふさ（木より 先に 描いて、ねもとを 木に かくす）
    const q0 = seeded(1229);
    for (let i = 0; i < 30; i++) {
      const x = -66 + i * 2.3 + q0() * 1.6;
      const y = lineY([[-75, -36], [-56, -32.6], [-42, -32], [-26, -33.4], [-8, -35.8], [12, -37.8]], x);
      const l = 3 + q0() * 3.4 - Math.max(0, i - 20) * 0.2;
      barbel(ctx, [[x, y - 1], [x + 0.9, y + l * 0.5], [x + 2.2 + q0(), y + l]], 1.7, ['#7fa04a', '#668a3c', '#8fae5c'][i % 3], '#3f5a26', 6);
    }
    // 口の 先に ながい もの ふさ: いま まさに 下から たべて いる ところ（口には ふれない すきまを のこす）
    for (const [x, x1, y1, w, c] of [[-60, -56.4, -17.6, 2, '#668a3c'], [-56.6, -52.6, -14.6, 2.2, '#7fa04a'], [-53, -48, -16.4, 2, '#8fae5c'], [-49, -43.6, -19.4, 1.9, '#668a3c']]) barbel(ctx, [[x, -34], [x - 0.6, -27], [(x + x1) / 2, -22], [x1, y1]], w, c, '#3f5a26', 9);
    shape(ctx, wood, vgrad(ctx, -55, -31, ['#b0926c', '#8a6b48', '#5a4129']), '#3a2816', 0.75);
    within(ctx, wood, () => {
      for (const [dy, c] of [[0.2, 'rgba(255,232,196,0.3)'], [0.42, 'rgba(40,24,10,0.45)'], [0.6, 'rgba(40,24,10,0.3)'], [0.8, 'rgba(30,18,8,0.45)']]) stroke(ctx, [[-70, -41 + dy * 6], [-42, -43 + dy * 12], [0, -47.6 + dy * 12], [40, -52 + dy * 11.6], [82, -55 + dy * 9]], c, 0.75);
      oval(ctx, 34, -46, 4.4, 1.5, 'rgba(50,30,14,0.55)', 'rgba(255,226,180,0.3)', 0.5, -0.12);
    });
    // ---- 下の すなと 水草 ---- 魚の ま下に すなを ひろく しき、草が 下から 上へ のびる。「どちらが 下か」が 先に わかると、さかさまなのは 魚だと 気づく（ひくく うすく。魚には ふれない）
    const sand = [[-52, 63], [-40, 61.4], [-20, 60.8], [4, 61.6], [26, 60.2], [48, 59.4], [66, 60], [80.6, 62.2], [66, 64.4], [34, 65], [-4, 64.6], [-36, 64.8]];
    const grass = (x, top, lean, w, c) => barbel(ctx, [[x, 62.6], [x + lean * 0.2, 62 - (62 - top) * 0.45], [x + lean, top]], w, c, '#34481e', 9);
    grass(50, 41, -5, 2.6, '#7fa04a');
    grass(61, 35.4, 1.6, 2.8, '#6c8f42');
    grass(55, 37, -1, 3, '#8fae5c');
    grass(66, 42, 5, 2.6, '#7fa04a');
    grass(-43, 43, -3.4, 2.6, '#7fa04a');
    grass(-36, 46, 3.6, 2.4, '#8fae5c');
    grass(-39.6, 37.6, 0.6, 2.8, '#6c8f42');
    shape(ctx, sand, '#ecdfc0', 'rgba(150,118,70,0.45)', 0.4);
    sprinkle(ctx, sand, 44, 0.45, 'rgba(150,118,70,0.55)', 1230);
    shape(ctx, [[25, 62], [27, 58.6], [31.6, 57.6], [35.6, 59.2], [36.6, 62], [31, 63.2]], vgrad(ctx, 57, 63, ['#c9c0b2', '#948a7c']), '#5e564c', 0.45);
    // ---- うしろの ひれ ----
    const tail = { pts: [[47, -2.5], [51, -5.8], [59, -12.4], [70, -21.6], [79.4, -28, 1], [73.4, -12], [63.4, 0.4], [73.4, 13], [80, 27.6, 1], [70, 22.4], [59, 13], [51, 6], [47, 3]], base: [[49, -5], [51, 0], [49, 5.4]], tip: [[79, -27.4], [73, -12], [64, 0.4], [73, 13], [79.6, 27]], n: 17, ray, tone: fn, branch: true };
    const dorsal = sheet(along(F.botY, -20, 0, 6, -2.4), [[-9, 49.4], [-3, 44], [3.4, 35.4], [6.4, 27.4], [6, 18.6]], { n: 8, ray, tone: fn });
    const adipose = { pts: [[3, 15.4], [12, 18.8], [22, 20.6], [31, 20.2], [37.6, 17.8], [41.4, 14], [41.2, 10.6], [40, 4], [20, 8]], tone: ['#ead9b6', '#d6bd90', '#ad8f62'] };
    const anal = sheet([[24, -10], [35, -6.8]], [[32.6, -24], [39.6, -21.6], [43.4, -13]], { n: 8, ray, tone: fn, branch: true });
    const pelvic = sheet([[5, -13], [15, -11.6]], [[12.6, -27], [19.6, -24.8], [22.4, -16]], { n: 7, ray, tone: fn, branch: true });
    // むこうがわの はらびれも すこし 見せる（左右 1ついの ひれ＝ここが おなか）
    const farPelvic = sheet([[-1, -13.2], [8, -13]], [[5, -26], [11, -25], [14, -17]], { n: 6, ray, tone: ['#c4ab82', '#a4875a', '#775c38'], branch: true });
    // むこうがわの むなびれの 先も おなかの 上に のぞく
    const farPect = sheet([[-33, -11.6], [-25, -12]], [[-16.4, -25.6], [-12, -23], [-12, -16]], { n: 6, ray, tone: ['#c4ab82', '#a4875a', '#775c38'] });
    for (const f of [farPect, farPelvic]) fin(ctx, f.pts, f.tone, edge, f);
    spine(ctx, [-32.4, -11.8], [-16.2, -26], 1.8, '#b0925f', edge);
    const spots = (f, n, size, seed) => finBlots(ctx, f, n, size, '80,52,30', seed);
    for (const f of [tail, dorsal, adipose, anal, pelvic]) fin(ctx, f.pts, f.tone, edge, f);
    spots(dorsal, 17, 2.7, 1232);
    spots(anal, 10, 2, 1233);
    spots(pelvic, 9, 2, 1234);
    // あぶらびれは ながく ひくく、からだより うすい 色。てんも 小さく うすく（からだと 同じ 色と てんで ふかく すると 2つめの おなかや たまごの ふくろに 見える）
    within(ctx, adipose.pts, () => {
      [[16, 17.6, 1.5, 0.9], [24, 17.6, 1.7, 1.1], [31, 16.6, 1.5, 1.2], [36.6, 14.6, 1.2, 1]].forEach(([x, y, a, b], i) => blotch(ctx, x, y, a, b, 'rgba(87,58,34,0.38)', 1235 + i));
      stroke(ctx, along(F.botY, 2, 42, 8, 0.7), 'rgba(58,38,20,0.55)', 1.5);
    });
    spine(ctx, [-18.6, 18], [-8.8, 50], 3, '#c8a676', edge);
    // ひげは 6本（上あごの 1つい＋下あごの 2つい）。口の まわりから 前へ おうぎの ように ひらき、先を 1本ずつ はなす＝かぞえられる ように。
    // 下あごの 2ついは みじかく、かた側に ほそい 枝が ある（あたまの 上へ 立てたり まるめたり すると シカの つのや エビ・ガの しょっかくに 見えた）。
    // 上あごの 1ついは いちばん 長く なめらか。むこうがわの 3本は うすい 色で からだより 先に 描く
    const chin = (pts, w, color, rim, twig, len = 1) => {
      const c = resample(pts, 15);
      [2.2, 2.4, 2, 1.6].forEach((k0, n) => {
        const k = k0 * len;
        const i = 3 + n * 2;
        const dx = c[i + 1][0] - c[i - 1][0];
        const dy = c[i + 1][1] - c[i - 1][1];
        const l = Math.hypot(dx, dy) || 1;
        const P = (f, side) => [c[i][0] + (dx / l) * f - (dy / l) * side, c[i][1] + (dy / l) * f + (dx / l) * side];
        stroke(ctx, [c[i], P(k * 0.5, k * 0.42), P(k, k * 0.55)], twig, 0.45);
      });
      barbel(ctx, pts, w, color, rim, 13, 1.06);
    };
    const FAR = ['#d2c09e', '#a18b69', 'rgba(160,138,104,0.8)'];
    // むこうの 下あごの 2本は みじかく ほそく（手前と 同じ 長さに すると、かげが ブラシや カニの あしに 見えた）
    chin([[-49.6, -9.6], [-53.4, -13], [-57.6, -15.4], [-61.8, -16.4]], 1.15, ...FAR, 0.7);
    chin([[-51.6, -7], [-57, -7.8], [-62, -7.2], [-66.4, -5.2]], 1.15, ...FAR, 0.7);
    barbel(ctx, [[-53, -4.6], [-60.4, -1.2], [-66.4, 5.2], [-69.4, 14.4]], 1.5, FAR[0], FAR[1], 14, 1.06);
    // ---- からだ ----
    shape(ctx, F.body, vgrad(ctx, -15.4, 21.4, ['#9c7a50', '#b8966a', '#d2b688', '#e2cca2', '#ecdab6', '#efe0c0', '#e2cda2']), null);
    within(ctx, F.body, () => {
      const pts = scatter([-20, -8, 50, 21], 500, () => 7.6, (x, y) => y > F.at(x, 0.3) && y < F.at(x, 0.98), 1240);
      const q = seeded(1241);
      pts.forEach(([x, y], i) => blotch(ctx, x, y, 1.9 + q() * 2.6, 1.6 + q() * 1.8, `rgba(87,58,34,${0.68 + q() * 0.25})`, 1242 + i));
      // くろい おなか: 上から うすく ぼかすと ふつうの かげに 見えるので、ふぞろいな ふちの はっきりした くろい 面に する
      const belly = (x0, x1, lo, seed) => {
        const r = seeded(seed);
        const rag = [];
        for (let x = x1; x > x0; x -= 3 + r() * 2.4) rag.push([x, F.at(x, lo(x) + (r() - 0.5) * 0.1)]);
        shape(ctx, [[x0 - 4, -30, 1], [x1 + 2, -30, 1], ...rag, [x0 - 4, F.at(x0, lo(x0)), 1]], vgrad(ctx, -16, 0, ['#4a3626', '#38281c', '#4a3627']), null);
      };
      belly(-24, 45, (x) => 0.31 - Math.max(0, x - 14) * 0.009, 1300); // おの ほうへ ほそく なって おわる
      for (let i = 0; i < 7; i++) blotch(ctx, -17 + i * 8.6 + q() * 5, F.at(-17 + i * 8.6, 0.36 + q() * 0.12), 1 + q() * 2.2, 0.8 + q() * 1.2, 'rgba(44,30,20,0.8)', 1310 + i);
      stroke(ctx, along((x) => F.at(x, 0.45), -20, 49, 9, 0), 'rgba(60,38,20,0.4)', 0.5); // 側線
      stroke(ctx, along((x) => F.at(x, 0.09), -44, 44, 9, 0), 'rgba(255,240,215,0.2)', 1.6); // ぬめりの てり（光は 上から）
      // あたま（かたい 骨の かぶと。せびれの 前まで つづく）
      const head = F.head;
      shape(ctx, head, vgrad(ctx, -15, 20, ['#a28058', '#bc9c6c', '#d2b688', '#e2cca2', '#e8d5ae', '#d8c094']), null);
      within(ctx, head, () => {
        belly(-52, -20, (x) => 0.31 + Math.min(0, x + 40) * 0.01, 1301);
        for (const [i, [x, y, a, b]] of [[-29, 2, 3, 2.2], [-31, 12, 3.4, 2], [-37.6, 13, 2.4, 1.4], [-25, 9, 2.2, 2.4], [-46, 3.4, 2.2, 1.5], [-50, -1.6, 1.6, 1.3], [-26, 16, 2.6, 1.4]].entries()) blotch(ctx, x, y, a, b, 'rgba(87,58,34,0.8)', 1320 + i);
        stroke(ctx, [[-33, -11], [-40, -10], [-48, -8]], 'rgba(255,240,215,0.26)', 1.6);
      });
      const g = UPSIDE_T.gill;
      stroke(ctx, g.map(([x, y]) => [x + 1.4, y]), 'rgba(20,10,4,0.28)', 2.4);
      stroke(ctx, g, 'rgba(30,18,8,0.8)', 0.75);
      stroke(ctx, g.map(([x, y]) => [x - 1, y]), 'rgba(255,240,210,0.4)', 0.5);
    });
    volume(ctx, F.body, { dark: 0.14, wide: 6, light: 0.1 });
    // くろい おなかの 色は おびれの まえで とける（はしまで くろいと、おびれを さしこんだ 切り口に 見える）
    meltTail(ctx, F.body, 40, 51.5, '176,146,102');
    rays(ctx, tail, 17, ray, 0.4);
    spots(tail, 30, 2.6, 1231);
    stroke(ctx, tail.pts.slice(1, -1), edge, 0.55);
    rimLine(ctx, UPSIDE_T, edge, 0.75);
    // 手前の 3本。くちびるより 先に 描いて、ねもとの 切り口を くちびるに かくす
    chin([[-50.6, -8.4], [-57, -11], [-63.6, -11.8], [-70, -10]], 1.7, '#e0c79a', '#6b4f33', '#7d6240');
    chin([[-51.8, -6.6], [-60, -4.6], [-66.4, -1], [-71, 4.6]], 1.7, '#e0c79a', '#6b4f33', '#7d6240');
    barbel(ctx, [[-51.6, -7], [-58.2, -0.4], [-62.4, 7], [-62.8, 15.4], [-58, 24]], 1.9, '#d8bc8c', edge, 16, 1.04);
    // 口（上の ほうに ある 小さな 口と うすい くちびる）
    shape(ctx, [[-55.4, -4], [-53.6, -7.6], [-49.6, -9.6], [-46.6, -9.6], [-48.6, -7.4], [-52, -4.8]], '#c8a47a', edge, 0.5);
    stroke(ctx, [[-54, -5.8], [-51, -8], [-48, -9]], 'rgba(40,22,10,0.8)', 0.6);
    oval(ctx, -47.6, 1.4, 1.1, 0.8, '#2e1c10');
    // 目（大きい。いきいきした 光）
    disc(ctx, -38, 4.6, 4.7, '#e6cf9c', edge, 0.6);
    eye(ctx, -38, 4.6, 4, { iris: '#cda24e', pupilR: 0.6 });
    disc(ctx, -39.4, 3.1, 1.05, 'rgba(255,255,255,0.95)');
    // 手前の むなびれ（のこぎりの ような 太い とげ）。つけねは おなかの ちかく＝画面の 上の ほうで、先も 上へ ひらく。
    // （下へ たおすと「せなかの くろい ふつうの ナマズ」に 見えた。むなびれ・はらびれ・しりびれが ぜんぶ 上、大きな せびれだけが 下＝さかさま）
    const pect = { pts: [[-27, -6.4], [-17, -15], [-2.4, -22.6, 1], [1.4, -16.6], [-1, -8.6], [-9, -3.4], [-22, -1.6]], base: [[-26.6, -6], [-22.6, -2]], tip: [[-3, -22], [1, -16.6], [-1.4, -9], [-9.4, -3.8]], n: 9, ray, tone: fn };
    fin(ctx, pect.pts, pect.tone, edge, pect);
    spots(pect, 13, 2.1, 1236);
    shape(ctx, pect.pts, null, edge, 0.55);
    spine(ctx, [-26.6, -5.4], [-2, -22.8], 2.8, '#d2b080', edge, 1.2);
  },
};

// ---------- レッドテールキャットフィッシュ（Phractocephalus hemioliopterus） ----------
// 1m くらい。にほんの ナマズの ように くねらせない。まっすぐな からだ（長さは 高さの 4.5ばい）、長さの 3分の1 ちかい 大きく 平たい あたまと 大きな 口、上あごが すこし 前。
// せびれは ふつうの 大きさの 三角（せなかの まんなか）、その うしろに はっきりした あぶらびれ。しりびれは みじかい。おびれは 大きく あさく 切れこむ。
// ひげは 6本: 上あごの 1ついは とても 長く えらぶたを こえる、下あごの 2ついは それより みじかい。ねもとは ぜんぶ 口の まわり。
// 色: せなかは くろに ちかい こげちゃ、口から おの つけねまで クリームがかった 白い おび（上の ふちは ぎざぎざ）、おびれは あざやかな あかだいだい。せびれと あぶらびれの 先も あかい
const REDTAIL_T = {
  // あたまは はばが ひろく ぶあつい（ほそく とがらせると サメや ほかの ナマズに 見える）
  top: [[-85.8, 4.4], [-87.2, 0.4], [-86.6, -5.4], [-83, -10.4], [-76, -13.4], [-66, -15.6], [-55, -17.6], [-44, -19.6], [-33, -21.4], [-21, -22.4], [-9, -22], [5, -19.8], [20, -16], [35, -12.2], [49, -9.6], [62, -8.4], [70, -8.4]],
  bot: [[70, 8.4], [62, 8.4], [50, 9.6], [36, 12.4], [20, 16], [4, 18.8], [-14, 20.2], [-32, 20.2], [-48, 19.2], [-62, 17.4], [-73, 15], [-80, 12], [-84.6, 8]],
  gill: [[-35, -16.4], [-30, -6], [-30, 4], [-35, 13], [-42, 19]],
};
const redtailCatfish = {
  group: 'worldCatfish', level: 2, similar: ['catfish', 'biwaCatfish', 'gigi'],
  box: [-94, -48, 101, 38],
  draw(ctx) {
    const F = handBody(REDTAIL_T);
    const edge = '#1c1512';
    const dark = ['#5c5048', '#39302b', '#1d1715'];
    const red = ['#ff8a48', '#ee4a1c', '#b82a0c'];
    const ray = 'rgba(0,0,0,0.4)';
    const redRay = 'rgba(120,18,0,0.42)';
    const tail = { pts: [[65, -5], [70, -8.4], [76, -13], [86, -23], [97, -29.4, 1], [95.4, -13], [92.4, 0], [95.4, 13], [97, 29.4, 1], [86, 23], [76, 13], [70, 8.4], [65, 5]], base: [[67, -7.6], [69, 0], [67, 7.6]], tip: [[96.6, -28.6], [95, -13], [92.4, 0], [95, 13], [96.6, 28.6]], n: 21, ray: redRay, tone: red, branch: true, shade: false };
    const dorsal = sheet(along(F.topY, -16, 4, 6, 2.4), [[-6.4, -42.4], [0.6, -41], [8, -35.6], [13, -27.4], [13, -18]], { n: 8, ray, tone: dark, shade: false });
    const adipose = { pts: [[25, -11], [31, -21.6], [38, -26.4], [45, -24.6], [49.6, -17], [50, -6.4]], tone: dark };
    // はらびれは まるみの ある 三角、しりびれは つけねが 長く 下が まるい（四角い かどと まっすぐな うしろの ふちだと、はさみで 切った ように 見えた）
    const anal = { pts: [[27, 10], [31.4, 18.4], [36.6, 25], [42.6, 28], [48.4, 26.4], [51.4, 21], [50.8, 15], [48.4, 11], [47, 6]], base: [[28, 11], [47, 7.4]], tip: [[37, 25.4], [43, 28], [48.6, 26], [51.2, 20.6], [49.6, 12.6]], n: 11, ray, tone: dark, branch: true, shade: false };
    const pelvic = { pts: [[-2, 15], [1.6, 21.4], [6.6, 28], [12, 31.6], [17, 30.4], [19, 25.4], [17.4, 19.6], [13, 13]], base: [[-1, 16], [12.6, 14]], tip: [[7, 28.4], [12, 31.4], [17, 30], [18.8, 25.4], [17, 19.4]], n: 9, ray, tone: dark, branch: true, shade: false };
    // 先だけ 赤く にじむ ひれ
    const tipRed = (f, x, y, r) => within(ctx, f.pts, () => { glow(ctx, x, y, r, '240,78,28', 0.95); glow(ctx, x, y, r * 0.7, '246,92,36', 0.6); });
    // むこうがわの ひげ（前へ すこし 出て、下へ。うすい 色）
    barbel(ctx, [[-81, 5.6], [-88, 11], [-91.6, 20], [-90, 30]], 1.8, '#8d837a', '#5c544e');
    // 下あごの むこうがわの 2本。手前の ひげの あいだに 1本ずつ 見せる（6ぽん かぞえられる ように）
    barbel(ctx, [[-77.4, 12], [-79.4, 17], [-78.4, 22.4], [-74.6, 25.6]], 1.5, '#b3a99d', '#776e65');
    barbel(ctx, [[-66.6, 15.6], [-66, 19], [-61, 21.4], [-54.6, 22.4], [-49.6, 25]], 1.5, '#b3a99d', '#776e65');
    fin(ctx, tail.pts, red, null, tail);
    for (const f of [dorsal, adipose, anal, pelvic]) fin(ctx, f.pts, f.tone, edge, f);
    // せびれは さきの ふち ぜんたいが 赤い（とがった くろい ひれに 赤が すこし だけだと、サメや シャチの せびれに 見えた）
    for (const [x, y, r] of [[-5, -43, 13], [3, -42, 12], [10, -35, 9]]) tipRed(dorsal, x, y, r);
    rays(ctx, dorsal, 9, 'rgba(20,10,6,0.45)', 0.5);
    shape(ctx, dorsal.pts, null, edge, 0.6);
    tipRed(adipose, 41, -26, 12);
    tipRed(anal, 45, 28, 11);
    tipRed(pelvic, 14.6, 31.6, 10);
    for (const f of [anal, pelvic]) { rays(ctx, f, 10, 'rgba(20,10,6,0.35)', 0.4); shape(ctx, f.pts, null, edge, 0.6); }
    stroke(ctx, tail.pts.slice(1, -1), '#7c1c08', 0.75);
    spine(ctx, [-15.4, -19.4], [-6.4, -42.8], 2.6, '#6a4c3e', edge);
    // からだ: 地は 白、その 上に くろい せなかを ぎざぎざの ふちで かぶせる
    shape(ctx, F.body, vgrad(ctx, -20, 18.4, ['#fff', '#fdf9ee', '#f8f1df', '#e4dccb']), null);
    within(ctx, F.body, () => {
      // おの つけねは 赤へ ぼかす（尾を さしこんだ 線を 作らない）
      const q = seeded(1251);
      const low = lineYs([[-90, 4.4], [-78, 3.6], [-68, 4], [-56, 1.6], [-44, -0.6], [-30, -2.6], [-10, -3.8], [14, -3.4], [36, -2.4], [54, -1.8], [74, -1.4]]);
      const rag = [];
      for (let x = -90; x <= 74; x += 3.6 + q() * 2) rag.push([x, low(x) + (x > -46 ? (q() - 0.5) * 4.2 : (q() - 0.5) * 0.8)]);
      shape(ctx, [[-92, -26, 1], ...rag, [76, -26, 1]], vgrad(ctx, -20, 1, ['#1b1513', '#2e2521', '#463a33']), null);
      // せなかから 白へ こぼれる 小さな まだら（ふちを しぜんに くずす）
      for (let i = 0; i < 22; i++) {
        const x = -28 + q() * 92;
        blotch(ctx, x, low(x) + 1.8 + q() * 2.6, 0.7 + q() * 1.1, 0.5 + q() * 0.8, 'rgba(60,50,44,0.75)', 1252 + i);
      }
      // あごの 下・おなかの ふちの うすい はいいろ（白い ところを 帯に 見せる）
      shape(ctx, [[-90, 11], [-76, 12], [-60, 13.4], [-44, 14.6], [-24, 15.6], [0, 15], [24, 11.6], [44, 7.6], [58, 7], [58, 24, 1], [-90, 24, 1]], 'rgba(124,116,108,0.42)', null);
      for (let i = 0; i < 26; i++) { const x = -74 + q() * 60; blotch(ctx, x, F.at(x, 0.86 + q() * 0.1), 1 + q() * 1.4, 0.7 + q() * 0.7, 'rgba(70,62,56,0.45)', 1280 + i); }
      // あたまの こまかい くろい てんと せなかの てり
      for (let i = 0; i < 34; i++) { const x = -78 + q() * 44; disc(ctx, x, F.at(x, 0.12 + q() * 0.3), 0.45 + q() * 0.5, 'rgba(0,0,0,0.5)'); }
      stroke(ctx, along((x) => F.at(x, 0.16), -70, 60, 10, 0), 'rgba(255,240,220,0.17)', 3);
      stroke(ctx, along((x) => F.at(x, 0.13), -64, 40, 10, 0), 'rgba(255,240,220,0.2)', 0.9);
      ctx.fillStyle = lgrad(ctx, 56, 0, 72, 0, ['rgba(226,66,22,0)', 'rgba(232,70,24,0.95)']);
      ctx.fillRect(56, -12, 18, 24);
      // えらぶた
      const g = REDTAIL_T.gill;
      stroke(ctx, g.map(([x, y]) => [x + 1.4, y]), 'rgba(0,0,0,0.26)', 2.6);
      stroke(ctx, g, 'rgba(0,0,0,0.75)', 0.8);
      stroke(ctx, g.map(([x, y]) => [x - 1, y]), 'rgba(255,250,235,0.4)', 0.5);
    });
    volume(ctx, F.body, { dark: 0.13, wide: 6, light: 0.08 });
    rimLine(ctx, REDTAIL_T, lgrad(ctx, 58, 0, 66, 0, [edge, '#7c1c08']), 0.85); // 赤の 中に くろい 線の はしを のこさない
    // おの つけねの 線を 赤と すじで かくす（さしこんだ 線が のこると 尾を はめた ように 見える）
    shape(ctx, [[64, -7.4], [68, -7.4], [74, -9], [76.6, 0], [74, 9], [68, 7.4], [64, 7.4], [66, 0]], lgrad(ctx, 64, 0, 76, 0, ['rgba(232,72,24,0)', 'rgba(236,76,28,0.96)', 'rgba(238,78,30,0)']), null);
    for (let k = -4; k <= 4; k++) stroke(ctx, [[66.6, k * 1.6], [76, k * 2.2]], redRay, 0.45, false);
    // 大きな 口（はばが ひろく、目の 下まで さける。上あごが すこし かぶさる）
    shape(ctx, [[-85.4, 3.8], [-78, 4], [-68, 5.4], [-59, 8.4], [-55.2, 11.8], [-59.6, 10.6], [-68, 8], [-78, 6.6], [-85, 6.2]], '#d6cbb8', null);
    // 下くちびるは 口の 線に そう ほそい ふち。その 下は すぐ あごの 白い ところ（あつい くさび形を 線で 囲むと、あいた 口に 見えた）
    stroke(ctx, [[-84.4, 7.4], [-78, 7.6], [-68, 9], [-59.4, 11.8]], 'rgba(96,82,70,0.2)', 1.6);
    stroke(ctx, [[-85, 6.4], [-78, 6.8], [-68, 8.2], [-59.6, 10.9]], 'rgba(96,82,70,0.32)', 0.35);
    stroke(ctx, [[-85.6, 4.2], [-78, 4.4], [-68, 5.9], [-59, 9], [-55, 12]], '#120c0a', 1.2);
    disc(ctx, -80, -4.6, 0.9, '#0c0807');
    disc(ctx, -75, -6.8, 0.7, '#0c0807');
    disc(ctx, -64.6, -8, 3, 'rgba(120,104,90,0.55)');
    eye(ctx, -64.6, -8, 2.4, { iris: '#c0a272', pupilR: 0.56 });
    // むなびれ（つけねが ひろい）
    const pect = { pts: [[-38, 8.4], [-26, 11], [-9, 20.6, 1], [-14, 26], [-25, 25], [-36, 18.4], [-40.6, 13]], base: [[-38, 9], [-40, 13.4]], tip: [[-9.6, 20.6], [-14, 25.6], [-25, 24.6], [-35, 18.4]], n: 10, ray, tone: dark, shade: false };
    fin(ctx, pect.pts, pect.tone, edge, pect);
    tipRed(pect, -10, 25, 9);
    spine(ctx, [-39, 10.4], [-8.6, 20.8], 3, '#5a4a42', edge);
    // 手前の ひげ: 下あごの 2本（みじかい）、上あごの 1本（とても 長く、えらぶたの うしろまで）。
    // 上あごの ひげは 上くちびるの ふちから 生えて、あごの すぐ 下を うしろへ ながれる。ねもとを 太く、色は くろで なく あたまの 下がわと 同じ はいちゃいろ（くろい 1本が 口から 大きく たれると、タコの うでや ひもに 見えた）
    // 下あごの ひげは 白く みじかいと きばに 見えるので、はいいろで ほそく、先を うしろへ なびかせる
    barbel(ctx, [[-73, 13.4], [-73.6, 18.6], [-68.6, 23], [-60.6, 25.4], [-53, 28.6]], 1.7, '#a89c8f', '#3a302a', 18);
    barbel(ctx, [[-57.4, 17], [-56, 20], [-50.4, 21.8], [-44, 22.4], [-38.6, 25.4]], 1.7, '#a89c8f', '#3a302a', 18);
    const whisker = [[-80, 3.2], [-83.2, 7.4], [-84.8, 14], [-81, 23], [-71, 29.4], [-57, 32], [-40, 32.4], [-24, 32.8], [-9, 36]];
    barbel(ctx, whisker, 2.7, '#6e6157', edge, 26);
    barbel(ctx, whisker.map(([x, y]) => [x - 0.3, y - 0.5]), 0.9, 'rgba(232,222,206,0.5)', null, 26);
    // ねもとは 上くちびるの うらに かくす（切り口が 見えると、ぼうを はりつけた ように 見える）
    shape(ctx, [[-84.4, 1.4], [-79, -0.6], [-74.4, 1.4], [-74, 4.6], [-78, 4.5], [-85.4, 4.3]], '#3b302a', null);
    stroke(ctx, [[-85.6, 4.2], [-78, 4.4], [-68, 5.9]], '#120c0a', 1.2);
  },
};
function lineYs(line) { return (x) => lineY(line, x); }

// ---------- ポリプテルス・エンドリケリー（Polypterus endlicherii） ----------
// 50〜70cm。ひくく 長い つつ（長さは 高さの 7〜8ばい）。あたまは 平たく はばが ひろく、下あごが 上あごより 前へ 出る。はなさきに 小さな くだの はなの あな。
// せなかに 1本ずつ はなれた 小さな ひれが 12。1つずつ 自分の とげ（うしろへ かたむく）と、うしろがわの 小さな まく。あいだは はっきり あける（つなげると カムルチーに なる）。
// むなびれは うろこの ある ふとい うでの 先に まるい 扇。その 2本で からだの 前を もちあげる。はらびれは ずっと うしろ、しりびれは おの すぐ 前。
// 色: はいいろがかった うすい オリーブ、おなかは クリーム。くろい はばの ひろい 帯が 5本、せなかから よこの まんなかまで。うろこは ひし形で かたく つやが ある
const POLY_T = {
  top: [[-90.6, 1.8], [-89.6, -2], [-85, -5], [-78, -7.4], [-69, -9.8], [-59, -11.8], [-46, -12.8], [-30, -12.4], [-10, -11.2], [12, -9.8], [32, -8], [50, -5.8], [64, -3.8], [73, -3.2]],
  bot: [[73, 9.8], [64, 10.4], [50, 11.2], [32, 12], [12, 12], [-10, 11.6], [-30, 10.9], [-46, 10.6], [-58, 10.6], [-70, 10.6], [-80, 9.6], [-88, 7.6], [-92.4, 5.6], [-94, 3.6], [-92.4, 2.2]],
  gill: [[-60, -9.6], [-56, -2], [-56.4, 4.4], [-60, 9], [-65, 10.6]],
};
const POLY_BANDS = [ // [まんなかの x, はばの 半分, 下の はし v, かたむき]
  [-39, 6.6, 0.6, 2], [-13, 7.4, 0.55, -1.6], [13, 6.2, 0.62, 1.4], [37, 6.8, 0.56, 2.4], [60, 5.6, 0.62, -1]];
const polypterus = {
  group: 'polypterus', level: 2, similar: ['alligatorGar', 'snakehead', 'lungfish'],
  box: [-97, -28, 99, 29],
  draw(ctx) {
    const F = handBody(POLY_T);
    const edge = '#2a281e';
    const fn = ['#d8d2b0', '#b4ac84', '#7c7450'];
    const ray = 'rgba(50,46,30,0.45)';
    const bandCol = 'rgba(32,28,22,0.92)';
    // ---- おびれ（からだの 上下の 線から そのまま つづく、先の まるい しゃもじの 形。前の 半分が いちばん たかい）・しりびれ・はらびれ ----
    const tail = { pts: [[64, -3], [73, -3.2], [78.6, -4.8], [84.6, -7], [91, -6], [95.8, -1.4], [98, 4.2], [95.8, 10], [91, 14.4], [84.6, 15.6], [78.6, 12.6], [73, 9.8], [64, 9.4]], base: [[66, -2.8], [68, 3.4], [66, 9.2]], tip: [[82, -6], [91, -5.8], [97.6, 4.4], [91, 14.4], [82, 14.6]], n: 17, ray: 'rgba(0,0,0,0)', tone: fn, shade: false }; // すじは からだを ぬった あとで 1かいだけ 引く
    const anal = sheet([[54, 9], [65, 7.4]], [[63, 23], [70, 21.4], [73.6, 14.6]], { n: 8, ray, tone: fn });
    const pelvic = sheet([[34, 9.4], [41, 9]], [[41, 23.4], [48.6, 22], [51, 14.6]], { n: 7, ray, tone: fn });
    for (const f of [tail, anal, pelvic]) fin(ctx, f.pts, f.tone, edge, f);
    finBars(ctx, anal, 6, 4, bandCol, 1262);
    finBars(ctx, pelvic, 6, 3, bandCol, 1263);
    // ---- せなかの 小さな ひれ 12（いちばん たかい ところで 体高の 半分）。つけねは からだの 中から ----
    // とげが うしろへ 大きく かたむき、その うしろに 先の とがる 小さな まくが つく。まっすぐ 立てて 先を 平らに すると くしや のこぎりに 見える
    const q = seeded(1264);
    const tall = [9.2, 10.8, 12, 12.8, 13, 13, 12.6, 12, 11.2, 10.4, 9.6, 8.8];
    tall.forEach((h0, i) => {
      const x = -41 + i * 9.55 + (q() - 0.5) * 0.7;
      const y = F.topY(x);
      const h = h0 + (q() - 0.5) * 0.7;
      const lean = h * (0.8 + q() * 0.14);
      const S = (t, dx = 0) => [x + lean * t + dx, y - h * t + dx * 0.1]; // とげの 上の 高さ t から うしろへ dx
      // まくの はば: まんなかより すこし 下が いちばん ひろく、先へ むかって なくなる（三角に すると トゲに 見える）。うしろの ふちの きれこみは 0〜2こ、場所も ばらばら
      const wide = (t) => (t < 0.45 ? 4.3 + t * 3.2 : 5.75 * Math.pow((1 - t) / 0.55, 0.62));
      const cuts = [[], [0.52], [0.3, 0.66], [0.42], [0.62], [0.36, 0.6], [], [0.48], [0.28, 0.56], [0.66], [0.4], [0.55]][i];
      const rear = [];
      for (const t of [0.86, 0.72, 0.5, 0.26]) if (cuts.every((c) => Math.abs(c - t) > 0.11)) rear.push([t, S(t, wide(t) + (q() - 0.5) * 0.5)]);
      for (const c of cuts) rear.push([c + 0.08, S(c + 0.08, wide(c + 0.08) + 0.2)], [c, S(c, wide(c) - 1.1)], [c - 0.08, S(c - 0.08, wide(c - 0.08) + 0.1)]);
      rear.sort((m, n) => n[0] - m[0]);
      const flag = [[x - 1.4, y + 2.4, 1], S(0.5, -0.1), S(0.97, -0.1), S(1), ...rear.map((r) => r[1]), [x + 4.6, F.topY(x + 4.6) + 2.4, 1]];
      shape(ctx, flag, lgrad(ctx, x, y, x + lean, y - h, ['#9c9470', '#c6be98', '#e2dab8']), edge, 0.5);
      within(ctx, flag, () => {
        const dim = [0.5, 0, 0.35, 0.6, 0.25, 0, 0.55, 0.4, 0, 0.5, 0.3, 0.45][i]; // うすい くろの しみは ない ものも ある
        if (dim) { const c = S(0.3 + q() * 0.25, 3); blotch(ctx, c[0], c[1], 2.4 + q(), 1.4 + q() * 0.8, `rgba(32,28,22,${dim})`, 1500 + i); }
        for (const t of [0.12, 0.34, 0.56, 0.74]) stroke(ctx, [S(t), S(t + 0.12, 6)], ray, 0.32, false);
      });
      spine(ctx, [x - 0.3, y + 1.6], S(1.03), 1.6, '#7c744e', edge, 0.4);
    });
    // ---- からだ ----
    shape(ctx, F.body, vgrad(ctx, -13, 14, ['#8c8764', '#a8a27c', '#c0ba96', '#d8d2b4', '#eee8d2', '#f2ecd8']), null);
    within(ctx, F.body, () => {
      // ひし形の かたい うろこ: 1まいずつ 前の ふちは あかるく、うしろの ふちに ほそい かげ。よこ 1列に 50まい くらい（FishBase は 50〜60）。
      // 列は からだの まるみに そって まがり、せなかと おなかの ふちでは ひらたく、おへ むかって 小さく なる。帯より 先に 描く（帯の 上まで 線を 引くと、はりがねの あみを かぶせた ように 見えた）
      const V = Array.from({ length: 19 }, (_, j) => (1 - Math.cos((j / 18) * PI)) / 2);
      const [dim, lit] = [[], []];
      for (let x = -62, d = 2.9, i = 0; x < 72; x += d / 2, d = 2.9 - Math.max(0, x + 20) * 0.0105, i++) {
        for (let j = i % 2; j < 17; j += 2) {
          const bow = (v) => x - 5 * (v - 0.45) ** 2 * 4; // まんなかが うしろへ ふくらむ 弧
          const [t, m, u] = [V[j], V[j + 1], V[j + 2]];
          const [T, U] = [[bow(t), F.at(x, t)], [bow(u), F.at(x, u)]];
          dim.push([T, [bow(m) + d * 0.54, F.at(x, m)], U]);
          lit.push([[T[0] + 0.25, T[1] + 0.35], [bow(m) - d * 0.3, F.at(x, m)]]);
        }
      }
      for (const [list, col, w] of [[lit, 'rgba(255,253,236,0.5)', 0.4], [dim, 'rgba(52,46,26,0.42)', 0.3]]) {
        ctx.beginPath();
        for (const l of list) l.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.stroke();
      }
      // くろい 帯: せなかでは ひろく、よこの まんなかで ふぞろいに おわる
      POLY_BANDS.forEach(([x, w, v, lean], i) => {
        const P = (dx, vv) => [x + dx, F.at(x + dx, vv)];
        const s = [0.9 + q() * 0.3, 0.8 + q() * 0.4, 0.9 + q() * 0.3];
        shape(ctx, [P(-w * 1.15, -0.2), P(-w * s[0], 0.16), P(-w * 0.78 + lean * 0.4, v * 0.62), P(-w * 0.5 + lean, v * 0.96), P(-w * 0.05 + lean, v * (0.86 + q() * 0.12)), P(w * 0.4 + lean, v * 1.02), P(w * 0.86 * s[1] + lean * 0.5, v * 0.6), P(w * s[2], 0.16), P(w * 1.15, -0.2)], bandCol, null);
        // 帯の あいだの 小さな くろい しみ
        blotch(ctx, x + w * 1.9, F.at(x + w * 1.9, 0.5 + q() * 0.14), 1.7 + q(), 1.2 + q() * 0.7, 'rgba(32,28,22,0.75)', 1270 + i);
        if (i % 2) blotch(ctx, x + w * 1.6, F.at(x + w * 1.6, 0.2), 1.6, 1.1, 'rgba(32,28,22,0.6)', 1280 + i);
      });
      stroke(ctx, along((x) => F.at(x, 0.2), -54, 68, 12, 0), 'rgba(255,255,240,0.24)', 2.2); // かたい うろこの つや
      stroke(ctx, along((x) => F.at(x, 0.17), -50, 60, 12, 0), 'rgba(255,255,240,0.3)', 0.7);
      // あたま（うろこの ない 骨の いた）
      shape(ctx, F.head, vgrad(ctx, -12, 12, ['#7e7858', '#a09a74', '#beb792', '#e6dfc4', '#eee8d2']), null);
      within(ctx, F.head, () => {
        for (const [i, [x, y, a, b]] of [[-63, -7.4, 3.6, 1.8], [-72, -5.8, 2.6, 1.5], [-63, 0, 2.4, 1.7], [-70, 1.6, 1.8, 1.2], [-80, -5, 2, 1.1], [-77.6, 7.6, 1.8, 0.9], [-68, 8, 1.8, 1]].entries()) blotch(ctx, x, y, a, b, 'rgba(32,28,22,0.72)', 1290 + i);
        stroke(ctx, [[-86, -3.6], [-74, -6.6], [-62, -9.2]], 'rgba(255,255,240,0.3)', 1);
        stroke(ctx, [[-71, -5], [-68.6, 0], [-70, 5]], 'rgba(40,36,20,0.5)', 0.5);
      });
      const g = POLY_T.gill;
      stroke(ctx, g.map(([x, y]) => [x + 1.3, y]), 'rgba(20,18,8,0.26)', 2.2);
      stroke(ctx, g, 'rgba(20,18,8,0.75)', 0.75);
      stroke(ctx, g.map(([x, y]) => [x - 0.9, y]), 'rgba(255,255,240,0.45)', 0.5);
    });
    volume(ctx, F.body, { dark: 0.13, wide: 5, light: 0.1 });
    // おびれの すじと もようは からだの 中から はじまる
    meltTail(ctx, F.body, 63, 73, '206,199,165');
    rays(ctx, tail, 17, ray, 0.4);
    finBars(ctx, tail, 13, 4, bandCol, 1261);
    stroke(ctx, tail.pts.slice(1, -1), edge, 0.6);
    rimLine(ctx, POLY_T, edge, 0.75);
    // 口: 下あごが 前へ 出る（上あごの 先より 3 ほど 前）。くちびるは あたまの 色に ちかく 細く（しろく 太く ふちどると アヒルの くちばしに 見える）
    shape(ctx, [[-93.4, 3.2], [-90, 2.4], [-83, 3.6], [-75, 5.6], [-76.4, 6.2], [-84, 5.4], [-91, 4.6]], 'rgba(176,168,130,0.75)', null);
    stroke(ctx, [[-92.6, 2.2], [-89.6, 2.2], [-82, 3.6], [-74.4, 5.8]], '#1e1a10', 0.75);
    // みじかい くだの はなの あな: 上くちびるの すぐ 上から まっすぐ 前へ、小さく（上へ 立てると サイの つのに 見える）
    shape(ctx, [[-89, -1.8], [-91, -1.8], [-91.3, -1], [-89.6, -0.5]], '#9a9470', null);
    stroke(ctx, [[-89.2, -1.9], [-91, -1.8], [-91.3, -1], [-89.9, -0.6]], edge, 0.35);
    eye(ctx, -80.6, -1.8, 2.3, { iris: '#c8b46a', pupilR: 0.56 });
    // むなびれ: うろこの ある ふとい うで → 先に まるい 扇（ふちに くろい もよう）。うでは えらぶたの うしろの ふちの 下から 出る:
    // 前の ふちは えらぶたの 線と 同じ 点に そわせ、えらぶたの 線と かげを いちばん 上に 描く（えらぶたの 上に つけねを のせると、くびに ソーセージを おいた ように 見えた）
    const fan = { pts: [[-48, 9.6], [-41, 8], [-33, 9.8], [-27.4, 15.6], [-28, 22.4], [-34.6, 26.2], [-43, 25.2], [-48.8, 20.4], [-51, 15]], base: [[-46, 9.8], [-46, 12], [-49.4, 14.4]], tip: [[-41, 8.2], [-32, 10.4], [-27.6, 16.8], [-29.4, 23.6], [-37, 26], [-45, 23.8], [-49.6, 19.2]], n: 17, ray, tone: fn, shade: false };
    fin(ctx, fan.pts, fan.tone, edge, fan);
    finBars(ctx, fan, 14, 4, bandCol, 1266);
    shape(ctx, fan.pts, null, edge, 0.65);
    // うで: かたで ひろく（えらぶたの 高さの 半分）、扇の 手前で すこし 細い。上下 どちらの 線も えらぶたの ふちまで とどく
    const upper = [[-56.8, -1.6], [-52, 0.4], [-47.4, 3.8], [-43.4, 7.8], [-41.6, 10.6]];
    const lower = [[-42.8, 13.6], [-46.4, 14.9], [-50.6, 13.8], [-55, 11.8], [-61, 10.6]];
    const arm = [...upper, ...lower, [-60, 9], [-56.4, 4.4], [-56, -0.4]];
    // うでの 下に おちる かげ（からだと 扇の 上）
    within(ctx, F.body, () => { for (const w of [4.4, 3, 1.8]) stroke(ctx, upper.slice(1).map(([x, y]) => [x + 0.6, y - 0.2]), 'rgba(24,20,8,0.1)', w); });
    within(ctx, fan.pts, () => { for (const w of [5, 3.4, 2]) stroke(ctx, [upper[4], lower[0], lower[1], lower[2]], 'rgba(24,20,8,0.13)', w); });
    shape(ctx, arm, lgrad(ctx, -48, 1, -54, 13, ['#b4ad87', '#c2bb95', '#a39b75', '#7d7554']), null);
    within(ctx, arm, () => {
      // こまかい ひし形の うろこ（からだの うろこより 小さい）
      ctx.beginPath();
      for (let k = -14; k < 26; k += 1.55) {
        ctx.moveTo(-62 + k, -4);
        ctx.lineTo(-50 + k, 17);
        ctx.moveTo(-62, k - 6);
        ctx.lineTo(-38, k - 1);
      }
      ctx.strokeStyle = 'rgba(44,38,20,0.36)';
      ctx.lineWidth = 0.28;
      ctx.stroke();
      const g = POLY_T.gill.map(([x, y]) => [x + 1, y]);
      for (const w of [5, 3.4, 2]) stroke(ctx, g, 'rgba(20,18,8,0.14)', w); // えらぶたの かげ
    });
    stroke(ctx, upper, edge, 0.65);
    stroke(ctx, lower, edge, 0.7);
    stroke(ctx, [upper[4], [-41.4, 12.2], lower[0]], 'rgba(42,40,30,0.55)', 0.5); // 扇との さかい
    stroke(ctx, POLY_T.gill, 'rgba(20,18,8,0.85)', 0.8);
    stroke(ctx, POLY_T.gill.map(([x, y]) => [x - 0.9, y]), 'rgba(255,255,240,0.45)', 0.5);
  },
};

// ---------- アカメ（Lates japonicus） ----------
// おとな 80〜100cm。バラマンディに ちかい、せの 高い ひらたい からだ（高さは ぜんたいの 長さの 3分の1）。いちばん 高いのは 前の せびれの はじまり。
// v0.50.0 の 描きなおし: まえの 絵は あたまが まっすぐな 線の 三角（紙の くちばし）で、ほそい おの つけねに まるい うちわを さした ように 見えた。
// こんどは かげの 形から 作りなおした:
//  - ひたいは 口先で まるく もりあがり → 目の 上で へこみ → えりくびから きゅうに のぼる（この 3つの まがりが アカメの しるし）。あごは 深く、下あごが すこし 前
//  - おの つけねは 太い（体高の 4わり）。からだと おびれは 1本の りんかくで 描き、つけねから 先へ まっすぐ ひらいて うしろだけ まるい おうぎに する
//  - せびれは ほとんど 2つ: 前は とげ 8本の 三角（3本めが いちばん 長い）、うしろは まるく やわらかい。しりびれは 前に 太い とげ（2本めが 太い）
// 色: わきは ぎんいろ、せなかは しんちゅうの ような オリーブ〜くろ、ひれは くろっぽい。よこの 帯や みどりは 入れない（ブラックバスに なる）
const AKAME_T = {
  top: [[-82.4, 5.4, 1], [-82.8, 3], [-81, 0], [-77.6, -3], [-72, -6.8], [-66, -9.2], [-60, -10.5], [-54.4, -12.7], [-48.4, -17.2], [-42, -22.4], [-35, -26.9], [-27, -29.9], [-18, -30.8], [-7, -29.6], [5, -26.6], [16, -22.6], [26, -18.2], [35, -14.4], [43, -12.2], [50, -11.8]],
  bot: [[50, 9.8], [43, 10.2], [35, 12.6], [25, 17], [14, 21.2], [2, 24.2], [-11, 25.8], [-25, 25.9], [-39, 24.2], [-52, 21.4], [-64, 18], [-74, 14.2], [-81.4, 10.4], [-84.8, 7.6], [-84.6, 5.6]],
  // えらぶたの うしろの ふち（うすい まくの はし。かどは まるめる: とがった 多角形に すると 紙の いたに 見えた）
  gill: [[-43, -18.4], [-37.6, -13.8], [-33, -8], [-30.9, -2.6], [-31.6, 3.4], [-34.8, 9.8], [-40.4, 15.6], [-46, 19], [-51.6, 21.2]],
};
const mid2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// やわらかい ひれ: すじの 先ごとに 長さを すこしずつ かえ、あいだの まくを ほんの すこし へこませる
// （なめらかな 弧に すると しゃもじに、へこみを 大きく そろえると 貝がらに 見えた）
function softFin(base, tip, n, seed, dip = 0.012) {
  const q = seeded(seed);
  const B = resample(base, n);
  const T = resample(tip, n).map((t, i) => (i && i < n - 1 ? mid2(B[i], t, 0.985 + q() * 0.028) : t));
  const rim = [];
  T.forEach((t, i) => {
    rim.push(i && i < n - 1 ? t : [t[0], t[1], 1]); // とげの 先と うしろの はしは 角（まるめると 先が かけて 見えた）
    if (i < n - 1) rim.push(mid2(mid2(t, T[i + 1], 0.42 + q() * 0.16), mid2(B[i], B[i + 1], 0.5), dip * q()));
  });
  return { B, T, rim };
}
// おびれ: からだの りんかくの つづき（上の かど → うしろの まるい ふち → 下の かど）
const AKAME_FAN = softFin([[50, -11.6], [54, -6], [55.4, -1], [54, 4], [50, 9.6]], [[58, -15.6], [63, -18.8], [68, -21.2], [72.6, -21.4], [77.2, -18.6], [81, -12], [83.6, -1], [81, 10], [77.2, 16.6], [72.6, 19.4], [68, 19.2], [63, 16.8], [58, 13.6]], 21, 5031, 0.01);
// とげの ひれ。S = とげ 1本ずつの [つけねの x, つけねの y, 先の x, 先の y]。まくは とげの 先の すこし 下に つき、つぎの とげへ へこんで つづく
function spinyFin(S, end, dip) {
  const edge = [];
  S.forEach(([bx, by, tx, ty], i) => {
    edge.push([tx, ty, 1]);
    const q = S[i + 1];
    if (!q) return;
    // つく 高さを 1本ごとに かえる（同じ へこみを ならべると コウモリの つばさに 見えた）
    const a = mid2([bx, by], [tx, ty], 0.9 + (i % 3) * 0.02);
    const b = mid2(q, [q[2], q[3]], 0.86 + ((i * 2) % 3) * 0.025);
    edge.push([a[0] + 0.5, a[1]], [(a[0] + b[0]) / 2 + (bx - tx) * dip, (a[1] + b[1]) / 2 + (by - ty) * dip]);
  });
  return [...S.map(([x, y]) => [x, y]), [end[0], end[1], 1], ...edge.reverse()];
}
// （こどもの 絵で つかう）前が とげの ひれ。とげの 先は とがり、あいだの まくは へこむ
function spiny(Y, xs, hs, lean, dir, dy) {
  const base = xs.map((x) => [x, Y(x) - dir * dy]);
  const tip = xs.map((x, i) => [x + lean * (0.5 + hs[i] / 26), Y(x) + dir * hs[i]]);
  const edgeTop = [];
  tip.forEach((t, i) => {
    edgeTop.push([t[0], t[1], 1]);
    // まくは とげの 先の うしろで すこし 下がり、つぎの とげの 先の 下へ つづく
    if (i < tip.length - 1) edgeTop.push([t[0] + (tip[i + 1][0] - t[0]) * 0.5, (t[1] + tip[i + 1][1]) / 2 - dir * (0.7 + Math.min(hs[i], hs[i + 1]) * 0.09)]);
  });
  const last = xs[xs.length - 1];
  return { pts: [...base, [last + 3, Y(last + 3) - dir * dy, 1], ...edgeTop.reverse()], base, tip, n: xs.length, spines: xs.length };
}
// 光が あたって おくから 赤く ひかる ひとみ
function rubyEye(c, x, y, r, iris = ['#f0e2b4', '#c8ac6c', '#6a5630'], glowR = 1.45) {
  disc(c, x, y, r, '#6a5630', 'rgba(24,22,20,0.85)', 0.5);
  disc(c, x, y, r * 0.94, rgrad(c, x + r * 0.1, y + r * 0.5, r * 1.3, iris));
  const p = r * 0.66;
  disc(c, x, y, p, '#4a0a10', 'rgba(24,8,10,0.9)', 0.45);
  within(c, ell(x, y, p * 0.97, p * 0.97, 20), () => {
    c.fillStyle = rgrad(c, x + p * 0.2, y + p * 0.42, p * glowR, ['#ff6a44', '#da2a20', '#8c1016', '#2a060a']);
    c.fillRect(x - r, y - r, r * 2, r * 2);
  });
  disc(c, x - r * 0.26, y - r * 0.3, r * 0.19, 'rgba(255,255,255,0.95)');
}
const AKAME_D1 = [[-28, -26.6, -26.2, -33.6], [-24, -27.6, -19.4, -41.6], [-19.4, -28.2, -9.4, -54.6], [-14.2, -28.2, -2.4, -52], [-9, -27.6, 3, -47], [-4, -26.6, 6.6, -41.6], [0.6, -25.4, 9, -36.2], [4.8, -24.2, 11, -31.4]];
const AKAME_AS = [[13, 18.8, 14.8, 26], [16.4, 17.6, 22.6, 38.2], [20.4, 16, 28.2, 38.8]];
const akame = {
  group: 'akame', level: 2, similar: ['largemouthBass', 'auchaPerch'],
  box: [-86, -55, 85, 43],
  draw(ctx) {
    const F = handBody(AKAME_T);
    const { top, bot, gill } = AKAME_T;
    const whole = [...top, ...AKAME_FAN.rim, ...bot];
    const finEdge = 'rgba(38,35,25,0.9)';

    // ---- うしろの ひれ ----
    // まくは すじより あかるく、つけねが こく ふちへ すける。すじは こく、先で 2つに わかれる（灰色 1色に ぬると プラスチックの いたに 見えた）
    const softRays = ({ B, T }, w = 0.55, dark = 0.62, from = 0) => {
      ctx.lineCap = 'butt'; // まるい はしだと、わかれめで 2ど かさなって くろい 点に 見えた
      for (const [style, off, k] of [[`rgba(16,14,9,${dark})`, 0.3, 1.2], ['rgba(196,188,158,0.42)', -0.12, 0.55]]) {
        ctx.strokeStyle = style;
        for (const part of [0, 1]) {
          ctx.lineWidth = w * k * (part ? 0.6 : 1);
          ctx.beginPath();
          B.forEach((b, i) => {
            const t = T[i];
            const m = mid2(b, t, 0.42 + (i % 3) * 0.05);
            if (!part) { const s = mid2(b, t, from); ctx.moveTo(s[0] + off, s[1] + off); ctx.lineTo(m[0] + off, m[1] + off); return; }
            for (const e of [T[Math.max(0, i - 1)], T[Math.min(T.length - 1, i + 1)]]) {
              const p = mid2(b, mid2(t, e, 0.25), 0.97);
              ctx.moveTo(m[0] + off, m[1] + off);
              ctx.lineTo(p[0] + off, p[1] + off);
            }
          });
          ctx.stroke();
        }
      }
    };
    const web = (pts, [x0, y0], [x1, y1], inner) => {
      shape(ctx, pts, lgrad(ctx, x0, y0, x1, y1, ['#2c2a21', '#4a473a', '#66624f', '#7b7661']), null);
      within(ctx, pts, () => {
        inner();
        // うすく すける ふち
        shape(ctx, pts, null, 'rgba(206,199,172,0.3)', 1.7);
      });
      shape(ctx, pts, null, finEdge, 0.42);
    };
    const hard = (S, w) => S.forEach(([bx, by, tx, ty], i) => spine(ctx, [bx, by], [tx, ty], w[i], '#98917a', 'rgba(24,21,14,0.85)', ty < by ? -0.5 : 0.5));
    const soft = (f, from, to, a, b, w) => web([[...f.B[0], 1], ...f.rim, [...f.B[f.B.length - 1], 1]], a, b, () => softRays(f, w));

    // むこうがわの はらびれ（すこし 前に ずらして くらく。1まいだけだと うすい 紙の さかなに 見えた）
    const far = softFin([[-25, 23], [-15, 23]], [[-9.6, 39.6], [-6.4, 37.4], [-5.4, 31], [-10, 24]], 7, 5035);
    soft(far, 0, 0, [-20, 22], [-3, 38]);
    shape(ctx, [[-25, 23], ...far.rim, [-15, 23]], 'rgba(28,26,18,0.4)', null);
    // うしろの せびれ・しりびれ: まるいが、うしろの 上に ゆるい かどが ある（まんまるだと ボールに 見えた）
    const d2 = softFin([[8.4, -23], [22, -17.6], [38.6, -11.8]], [[10.2, -30], [14.2, -37], [20.4, -40.6], [27.6, -40.6], [35.4, -37.8], [42.6, -32.2], [45.6, -25.6], [43.4, -17.2]], 13, 5032);
    soft(d2, 0, 0, [20, -17], [31, -42]);
    web(spinyFin(AKAME_D1, [9.6, -23.4], 0.05), [-10, -26], [0, -56], () => hard(AKAME_D1, [1.3, 1.8, 2.5, 2, 1.8, 1.6, 1.4, 1.2]));
    const an = softFin([[20, 16], [37.4, 10]], [[26.6, 36.4], [31.6, 38.4], [37.8, 37.2], [43.4, 31.8], [45.4, 25], [42.8, 15.8]], 10, 5033);
    soft(an, 0, 0, [27, 12], [38, 38]);
    web(spinyFin(AKAME_AS, [24, 14.4], 0.05), [18, 15], [26, 40], () => hard(AKAME_AS, [1.5, 3, 2.2]));
    // 手前の はらびれ: 前に つよい とげ、うしろは やわらかい すじ
    const pv = softFin([[-30.6, 23.6], [-17, 23]], [[-16, 41.4], [-12, 39.4], [-10.2, 33], [-14.6, 24.6]], 8, 5034);
    soft(pv, 0, 0, [-26, 22], [-10, 40]);
    spine(ctx, [-30.4, 24], [-16.2, 41], 1.9, '#98917a', 'rgba(24,21,14,0.85)', -0.5);
    // せびれと しりびれの つけねを つつむ うろこの さや（からだが ひれへ のぼって いく。これが ないと、からだの うしろに さしこんだ いたに 見えた）
    shape(ctx, [[7, -24], [12, -27], [22, -22.6], [32, -17.4], [40, -12.6], [38, -9], [10, -20]], lgrad(ctx, 24, -14, 27, -22, ['#5a533a', '#57513a', 'rgba(74,70,54,0)']), null);
    shape(ctx, [[19, 17], [25, 20.4], [33, 16.6], [40, 11.4], [36, 8], [20, 14]], lgrad(ctx, 28, 13, 30, 19.6, ['#a5a18e', '#8b8672', 'rgba(90,86,70,0)']), null);

    // ---- からだと おびれ（1つの りんかくの 中で 色だけ かわる） ----
    shape(ctx, whole, vgrad(ctx, -31, 26, ['#a9a48c', '#b3b09c', '#c6c6b9', '#d9dad3', '#e6e7e3', '#f0efe9', '#eeeadb', '#d9d2bd']), null);
    within(ctx, whole, () => {
      // せなかの しんちゅう色〜くろ: せなかの 線に そって こまかく かさねて ぼかす（たての グラデーションだと、ひくい おの つけねだけ 色が ぬける。
      // はばの さが 大きいと、側線の ところで きゅうに 白く かわって 見えた）
      // あたまは せが ひくいので、はばの 広い ぶんだけ 線を 上へ にがす（ほおまで くすむと 銀いろの 魚に 見えない）
      const back = [[-88, 9], ...top, [54, -13], [66, -22]];
      for (let i = 0; i < 10; i++) {
        const k = i / 9;
        const w = 46 * (1 - k) ** 1.1 + 3;
        const up = back.map(([x, y]) => [x, y - w * 0.3 * Math.min(1, Math.max(0, (-38 - x) / 26))]);
        stroke(ctx, up, `rgba(${Math.round(138 - 110 * k)},${Math.round(117 - 91 * k)},${Math.round(52 - 36 * k)},${0.09 + 0.14 * k})`, w);
      }
      // おなかの ふちの まるみの かげと、いちばん 下の うすい てりかえし
      for (const [w, a] of [[10, 0.06], [6, 0.08], [3, 0.1]]) stroke(ctx, bot, `rgba(84,72,44,${a})`, w);
      // わきの ぎんの てり（はばを かえて 4かい かさね、帯に 見えない ように）
      const sheen = [[-30, -5], [-14, -6.4], [8, -3.4], [28, -0.6], [44, 0.6]];
      for (const [w, a] of [[13, 0.13], [9, 0.15], [5.4, 0.18], [2.4, 0.22]]) stroke(ctx, sheen, `rgba(255,255,255,${a})`, w);
      stroke(ctx, [[-32, 13], [-14, 15], [10, 12], [34, 5]], 'rgba(112,124,136,0.12)', 6);

      // おびれ: からだの 色から ひれの 色へ とかす（うろこより さきに ぬり、つけねの うろこを すじの 上に かさねる。あとから ぬると たての つぎ目に 見えた）
      ctx.fillStyle = lgrad(ctx, 40, 0, 86, 0, ['rgba(66,62,48,0)', 'rgba(60,57,45,0.42)', 'rgba(60,57,45,0.88)', 'rgba(72,68,54,1)', 'rgba(94,89,72,1)', 'rgba(116,110,90,1)']);
      ctx.fillRect(40, -30, 47, 60);
      softRays(AKAME_FAN, 0.62, 0.6, 0.12);
      stroke(ctx, AKAME_FAN.rim, 'rgba(210,203,176,0.32)', 1.7);
    });

    // ---- うろこ ----
    // えらぶたの うしろ〜えりくび〜おの つけね だけに 描く（えらぶたの ふちで きれいに かくれる）
    const scaled = [...top.filter(([x]) => x > -62), ...AKAME_FAN.rim, ...bot.filter(([x]) => x > -48), ...gill.slice().reverse(), [-52, -12], [-60, -9]];
    within(ctx, scaled, () => {
      // からだの 線に そって ならべ、おへ むかって 小さく する。1まいごとに てりの つよさを かえる（同じ はんこを ならべない）
      const q = seeded(5012);
      const zone = [[], [], [], []]; // せなか・わき・おなか・はし（えりくびの 前と おの つけね。うすく きえる）
      const tint = [[], [], []];
      const rows = 13;
      let x = -59;
      let col = 0;
      while (x < 60) {
        const xc = Math.min(x, 50);
        const a = F.topY(xc);
        const h = (F.botY(xc) - a) / rows;
        const step = Math.max(h * 0.95, 2.3); // おの つけねで 小さく しすぎると、ざらざらの つぶに 見える（時間も かかる）
        for (let r = 0; r <= rows; r++) {
          const v = (r + (col % 2 ? 0.5 : 0)) / rows;
          const y = a + h * rows * v;
          // えりくびの うろこは 目の うしろの ほねの 上まで
          if (x < -40 && y < 0 && y > -11.6 - Math.max(0, x + 51) * 0.72) continue;
          if (x < -40 && y >= 0 && x < -50) continue;
          // おの つけねの うろこは まんなかほど うしろまで のびて おわる（まっすぐ 切ると つぎ目に 見える）
          if (x > 58 - Math.abs(v - 0.5) * 15 + q() * 2) continue;
          const c = [x + Math.sin(v * PI) * 1.6, y, step, h];
          zone[x < -47 || x > 46 ? 3 : v < 0.34 ? 0 : v < 0.66 ? 1 : 2].push(c);
          if (x < 47) tint[Math.floor(q() * 3)].push(c);
        }
        x += step * 0.88;
        col++;
      }
      const arcs = (list, k, dx, wrap) => {
        ctx.beginPath();
        for (const [cx, cy, sx, h] of list) {
          const ry = h * 0.515 * k;
          const rx = sx * 1.5 * k;
          ctx.moveTo(cx + dx, cy - ry);
          ctx.bezierCurveTo(cx + dx + rx, cy - ry * 0.86, cx + dx + rx, cy + ry * 0.86, cx + dx, cy + ry);
          if (wrap) ctx.closePath();
        }
      };
      const line = (list, k, dx, style, w) => { arcs(list, k, dx, false); ctx.strokeStyle = style; ctx.lineWidth = w; ctx.stroke(); };
      arcs(tint[0], 0.95, 0, true); ctx.fillStyle = 'rgba(255,255,250,0.2)'; ctx.fill();
      arcs(tint[1], 0.95, 0, true); ctx.fillStyle = 'rgba(82,74,46,0.1)'; ctx.fill();
      // 1まいずつ: うしろの ふちの そとに おちる かげ → ほそい ふち → ふちの すぐ 内がわの てり（おなかは うすい ふち だけ）。
      // こい 線だけで 囲むと くさりの よろい・はり金の あみに 見えたので、かさなりは かげと てりで 見せる
      line(zone[0], 1, 0.5, 'rgba(24,20,8,0.2)', 1.25);
      line(zone[1].filter((_, i) => i % 5 < 3), 1, 0.45, 'rgba(60,58,46,0.17)', 1);
      line(zone[0], 1, 0, 'rgba(26,23,12,0.5)', 0.36);
      line(zone[1], 1, 0, 'rgba(48,46,36,0.36)', 0.34);
      line(zone[2], 1, 0, 'rgba(90,83,62,0.3)', 0.4);
      line(zone[3], 1, 0, lgrad(ctx, -60, 0, 62, 0, ['rgba(24,21,12,0.1)', 'rgba(24,21,12,0.5)', 'rgba(24,21,12,0.5)', 'rgba(24,21,12,0.5)', 'rgba(24,21,12,0.5)', 'rgba(24,21,12,0.5)', 'rgba(24,21,12,0.42)', 'rgba(24,21,12,0.1)']), 0.34);
      line(zone[0].filter(([a], i) => i % 3 && a < 30 + (i % 7) * 3), 0.8, 0.1, 'rgba(226,214,168,0.42)', 0.5);
      line(zone[1].filter(([a], i) => i % 3 && a < 22 + (i % 7) * 3.4), 0.8, 0.1, 'rgba(255,255,255,0.6)', 0.55);

      // 側線: からだから おびれの うしろの ふち ちかくまで つづく（アカメの なかまの しるし）。
      // うろこ 1まいごとの 小さな くだを すこしずつ かさねて つなぐ（こい 1本の 線だと ペンの 線、とぎれた 線だと ぬい目に 見えた）
      const L = resample([[-37, -13], [-27, -15.8], [-15, -16.2], [0, -13.6], [14, -9.8], [28, -5.8], [40, -2.8], [51, -1.2], [64, -1], [81.4, -1]], 45);
      stroke(ctx, L.map(([a, b]) => [a, b + 0.55]), 'rgba(255,255,244,0.3)', 0.6);
      ctx.beginPath();
      for (let i = 0; i < 44; i++) { ctx.moveTo(L[i][0] - 0.3, L[i][1] - 0.22); ctx.lineTo(L[i + 1][0] + 0.2, L[i + 1][1] + 0.22); }
      ctx.strokeStyle = 'rgba(40,36,22,0.62)'; ctx.lineWidth = 0.5; ctx.stroke();

      // ---- むなびれ（えらぶたの すぐ うしろの にくの ある つけねから、すじが ひらく。まくは すけて うろこが うっすら 見える） ----
      const pc = softFin([[-30.6, 5.6], [-30.4, 8.6], [-32, 11.6]], [[-25, 2.6], [-17.6, 3.6], [-11.4, 7.8], [-9.4, 12.6], [-12, 16.4], [-18.4, 17.4], [-26, 15.4]], 12, 5036);
      const pp = [...pc.B.slice().reverse(), ...pc.rim];
      for (const w of [4.4, 2.4]) stroke(ctx, [[-31, 13.6], [-25, 17], [-17, 19], [-10.6, 17], [-8, 12.6]], 'rgba(44,40,26,0.1)', w);
      shape(ctx, pp, lgrad(ctx, -32, 6, -10, 12, ['rgba(92,86,66,0.94)', 'rgba(128,121,98,0.84)', 'rgba(160,153,130,0.72)', 'rgba(140,133,110,0.7)']), null);
      within(ctx, pp, () => { softRays(pc, 0.5, 0.55); stroke(ctx, pc.rim, 'rgba(236,230,206,0.4)', 1.3); });
      shape(ctx, pp, null, finEdge, 0.38);
      // つけねの にく: からだと 同じ 色で、すじの ねもとへ とけこむ（こい 線で 囲むと コルクの せんに 見えた）
      shape(ctx, [[-36, 3.6], [-31, 4.4], [-28.2, 7], [-29, 10.4], [-31.4, 12], [-37, 13]], lgrad(ctx, -33, 6, -27.8, 8, ['#d2cfc0', '#bdb8a4', 'rgba(140,133,110,0.15)']), null);
      // えらぶたの うしろに おちる かげ
      for (const [d, w, a] of [[1.4, 4.2, 0.14], [0.6, 2, 0.22]]) stroke(ctx, gill.map(([x, y]) => [x + d, y + 0.2]), `rgba(30,26,12,${a})`, w);
    });

    // ---- あたま ----
    // からだと 同じ ぬりの 上に、ほねの いたを かげと てりだけで のせる（べつの 色の 面を かぶせると、かぶとや 白い さらに 見えた）
    within(ctx, whole, () => {
      // 前の えらぶたの ほね。下の ふちは のこぎり、かどに 太い とげ 1本
      const pre = [[-52.6, -10], [-49, -5], [-47.4, 1.4], [-47, 8.2, 1], [-50.6, 12.4], [-57.4, 15.6]];
      const cover = [[-52.6, -10], [-47, -13.6], ...gill.slice(1), [-56, 17.4], ...pre.slice(0, 5).reverse()];
      within(ctx, cover, () => {
        glow(ctx, -40.6, -1, 10, '255,255,255', 0.75);
        glow(ctx, -45, 12, 7, '255,252,238', 0.35);
        // 前の ほねの うしろに おちる かげ
        for (const [w, a] of [[5, 0.08], [2.6, 0.12]]) stroke(ctx, pre, `rgba(50,44,26,${a})`, w);
      });
      glow(ctx, -55.6, 3, 9, '255,255,255', 0.75);
      // ほおと えらぶたの 小さな うろこ（ほおは 目の うしろ、えらぶたは 上の いた だけ。ふちへ いくほど まばら）
      const q = seeded(5013);
      ctx.beginPath();
      const small = (x, y, s) => { ctx.moveTo(x - s * 0.4, y - s); ctx.bezierCurveTo(x + s * 0.85, y - s * 0.7, x + s * 0.85, y + s * 0.7, x - s * 0.4, y + s); };
      for (let r = 0; r < 10; r++) for (let i = 0; i < 7; i++) {
        const x = -62.6 + i * 2.2 + (r % 2) * 1.1;
        const y = -8 + r * 1.9;
        if (x > -49.8 - Math.abs(y - 2) * 0.16 || Math.hypot(x + 66, y + 2.6) < 7.2 || y - x * 0.4 > 30.6 || q() < 0.06) continue;
        small(x, y, 1);
      }
      for (let r = 0; r < 11; r++) for (let i = 0; i < 6; i++) {
        const x = -46.4 + i * 2.3 + (r % 2) * 1.15;
        const y = -17 + r * 2;
        if (x < -46.6 + Math.max(0, -y - 6) * -0.2 || x > -36 - Math.max(0, -5 - y) * 0.6 - Math.max(0, y + 1) * 0.35 || y > 4.6 + (x + 46) * -0.2 || q() < 0.06) continue;
        small(x, y, 1.08);
      }
      ctx.strokeStyle = 'rgba(66,60,40,0.34)'; ctx.lineWidth = 0.32; ctx.stroke();

      stroke(ctx, pre.map(([x, y, s]) => (s ? [x - 0.9, y, s] : [x - 0.9, y])), 'rgba(255,255,255,0.42)', 0.7);
      stroke(ctx, pre, 'rgba(44,39,24,0.72)', 0.5);
      shape(ctx, [[-47.3, 6.8, 1], [-43.8, 8.9, 1], [-48, 9.4, 1]], '#a19a80', 'rgba(44,39,24,0.8)', 0.35);
      for (const [x, y, s] of [[-49, 10.6, 0.8], [-50.9, 12.5, 0.95], [-53.4, 13.8, 0.6]]) shape(ctx, [[x - 0.7, y - 0.2, 1], [x + 0.8 * s, y + 1.3 * s, 1], [x + 0.5, y - 0.6, 1]], 'rgba(110,103,78,0.8)', null);
      // えらぶたの 上の いたの うしろの ふち（平たい とげが 1つ）。その そとは うすい まく
      const bone = [[-42.4, -14.4], [-38.2, -9.6], [-34.4, -3.6, 1], [-37.4, -1.2], [-36.8, 3], [-39.4, 7.4], [-45, 10.6]];
      shape(ctx, [...gill.slice(1, 6), ...bone.slice().reverse()], 'rgba(110,98,62,0.1)', null);
      stroke(ctx, bone.map(([x, y, s]) => (s ? [x - 0.8, y, s] : [x - 0.8, y + 0.2])), 'rgba(255,255,255,0.32)', 0.5);
      stroke(ctx, bone, 'rgba(56,50,32,0.34)', 0.36);
      stroke(ctx, gill, lgrad(ctx, 0, -19, 0, 20, ['rgba(26,23,12,0.35)', 'rgba(26,23,12,0.8)', 'rgba(36,32,20,0.75)', 'rgba(60,54,36,0.6)']), 0.6);
      // 目の まえの ほね（口の 上）と 下あごの まるみ
      stroke(ctx, [[-78, 1.6], [-72, 4], [-65, 5.6], [-60.4, 5]], 'rgba(60,54,34,0.22)', 0.5);
      stroke(ctx, [[-82.6, 9], [-74, 12.4], [-62, 16]], 'rgba(255,255,255,0.35)', 1.6);
    });
    // 口: 下あごが すこし 前。上あごの ほねは うしろが 広く、目の うしろの ふちの 下まで とどく
    const mx = [[-82.4, 5, 1], [-78.6, 3.9], [-72, 5.2], [-65.4, 6.9], [-60.8, 7.8], [-59.2, 9.6], [-60, 12.4], [-62.6, 13], [-68, 10.6], [-75.6, 7.6]];
    shape(ctx, mx, lgrad(ctx, -70, 4, -72.6, 11, ['#aaa58c', '#d6d3c4', '#a09a82']), null);
    stroke(ctx, mx.slice(0, 8), 'rgba(48,43,27,0.5)', 0.42);
    stroke(ctx, [[-77, 5.6], [-70, 7.6], [-62.4, 9.8]], 'rgba(78,70,46,0.35)', 0.45);
    stroke(ctx, [[-84.2, 5.6], [-76, 8], [-68.4, 10.9], [-62.4, 13.3]], 'rgba(24,20,12,0.85)', 0.7);
    // はなの あな
    oval(ctx, -75, -1.8, 0.9, 0.6, 'rgba(24,20,12,0.8)');
    oval(ctx, -72.6, -2.6, 0.6, 0.5, 'rgba(24,20,12,0.7)');
    // りんかく: せなかは こい オリーブ、おなかへ まわるほど ほそく うすく（どこも 同じ くろい 線だと ぬり絵に 見えた）
    const pale = lgrad(ctx, 0, -14, 0, 24, ['rgba(34,31,18,0.95)', 'rgba(44,40,25,0.9)', 'rgba(84,77,56,0.85)', 'rgba(104,96,72,0.8)']);
    shape(ctx, whole, null, pale, 0.44);
    stroke(ctx, top.slice(1), 'rgba(30,27,15,0.7)', 0.62);

    // 目: ほそい 金ちゃいろの 虹彩の わ → くらい ひとみ → その おくの 下がわだけ ルビー色に ひかる（夜の 目の てりかえし）。
    // （赤を 1色で ぬると ボタンや ガラス玉、上を まぶたで きると おこった 目に 見えた）
    const [ex, ey] = [-66, -2.6];
    for (const [r, a] of [[6.8, 0.07], [6.1, 0.1], [5.5, 0.14]]) disc(ctx, ex, ey - 0.2, r, `rgba(40,34,18,${a})`);
    disc(ctx, ex, ey, 4.95, rgrad(ctx, ex, ey + 0.4, 5.2, ['#4a3414', '#4a3414', '#4a3414', '#8a672c', '#98753a', '#5c431e']), 'rgba(30,24,12,0.85)', 0.42);
    disc(ctx, ex, ey, 3.75, rgrad(ctx, ex + 0.4, ey + 1.3, 4.9, ['#f4452e', '#cf1a1c', '#950d18', '#4c0710', '#1e0407']), 'rgba(24,6,6,0.9)', 0.35);
    disc(ctx, ex - 1.35, ey - 1.5, 0.72, 'rgba(255,255,255,0.9)');
  },
};

// ---- 2まいめ: こどもの アカメ ----
// あたまを 下に して アマモの はっぱの あいだに うかび、かれた はっぱに なりすます。こげちゃの からだに きいろっぽい しろの ふぞろいな 帯と しみ、ひたいに たての すじ。
// 形の しるし（へこんだ ひたい・まるい おびれ）は おとなと 同じ。目は からだの わりに 大きい。かたむけても ぬりが くずれない ように、点と グラデーションを 自分で まわす（キャンバスは まわさない きまり）
function pose(ang, s, ox, oy) {
  const c = Math.cos(ang) * s;
  const n = Math.sin(ang) * s;
  const pt = (p) => [ox + p[0] * c - p[1] * n, oy + p[0] * n + p[1] * c];
  return { pt, map: (list) => list.map((p) => (p.length > 2 ? [...pt(p), p[2]] : pt(p))) };
}
const YOUNG_T = {
  top: [[-70, 5], [-69, 1.4], [-64, -3.4], [-57, -7.4], [-50, -10], [-44, -12.4], [-37, -17.6], [-29, -23], [-19, -26.4], [-8, -26.8], [4, -24.4], [16, -19.6], [26, -14.4], [35, -10.6], [44, -9.4]],
  end: [[46, -5.4], [45, -1], [46.6, 3], [45.6, 7]],
  bot: [[44, 9.4], [35, 11], [24, 15.4], [11, 20], [-3, 23], [-18, 23.6], [-32, 21.6], [-45, 18], [-57, 13.4], [-65, 9.8], [-70.4, 7]],
  gill: [[-33, -18], [-27.4, -8], [-27, 2], [-30.6, 11.6], [-37, 19]],
};
// あたまを 下に した ななめ（まっすぐ 立てると、しずんで いく 魚や しんだ 魚に 見えた）
const YOUNG_A = -0.96;
const YOUNG_Q = pose(YOUNG_A, 0.9, 1, 1);
const akameYoung = {
  box: [-68, -73, 74, 73],
  draw(ctx) {
    const Q = YOUNG_Q;
    const m = Q.map;
    const F = handBody(YOUNG_T);
    const edge = '#1e140c';
    const cream = '#e6d4a0';
    const across = (stops) => { const a = Q.pt([0, -27]); const b = Q.pt([0, 24]); return lgrad(ctx, a[0], a[1], b[0], b[1], stops); };
    // アマモ: すなから 生える 株（ねもとは うすい さやに つつまれる）。はっぱは ほそく 平たい おびで、まんなかに 1本の すじ、まがり方は 1まいずつ ちがう
    // （太い くだの 形で 何も ない ところに うかべると、切った 茎や ミミズに 見えた）。3まいは かれて ちゃいろ＝こどもが まねる 色
    const blade = (pts, w, tone) => {
      const c = resample(pts, 22);
      const side = (k) => c.map(([x, y], i) => {
        const a = c[Math.max(0, i - 1)];
        const b = c[Math.min(21, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const h = (w / 2) * k * (i > 16 ? Math.sqrt(Math.max(0, 1 - ((i - 16) / 5.2) ** 2)) : 1);
        return [x - ((b[1] - a[1]) / l) * h, y + ((b[0] - a[0]) / l) * h];
      });
      shape(ctx, [...side(1), ...side(-1).reverse()], vgrad(ctx, -66, 72, tone), tone[3], 0.4);
      stroke(ctx, side(0.5), 'rgba(255,255,214,0.35)', w * 0.22);
      stroke(ctx, c, 'rgba(20,34,10,0.4)', 0.4);
    };
    const green = ['#a4c26a', '#7a9f4e', '#4f7238', '#35502a'];
    const dead = ['#c8aa72', '#a28149', '#7a5d30', '#5a4222'];
    const tufts = [
      [-51, [[[-57, 42], [-64, 6], [-65, -30], [-59, -62]], 3.2, green], [[[-53, 38], [-54, 2], [-50, -26], [-41, -46]], 2.8, green], [[[-47, 54], [-44, 34], [-46, 12], [-51, -4]], 2.8, dead]],
      [31, [[[27.4, 60], [23.6, 51], [16, 45.4]], 2.5, dead], [[[34, 50], [39, 32], [47, 16]], 2.7, green]],
      [57, [[[54, 40], [54, 6], [60, -28], [70, -60]], 3.3, green], [[[61, 42], [67, 14], [68, -12], [64, -34]], 3, green], [[[64, 54], [70, 38], [73, 18]], 2.8, dead]],
    ];
    // まんなかの 1まいは さかなの うしろを とおる（はっぱの あいだに いる と わかる）。先は からだの うしろで おわる
    // （おびれの よこから 先だけ 出すと とげに、かれた はっぱの 先が はらびれに つくと ぶらさがった ひもに 見えた）
    blade([[32, 72], [33, 44], [29, 8], [21, -22]], 3, green);
    for (const [x0, ...list] of tufts) {
      list.forEach(([pts, w, tone], i) => blade([[x0 + (i - (list.length - 1) / 2) * 1.8, 72], ...pts], w, tone));
      for (let i = 0; i < list.length; i++) { const x = x0 + (i - (list.length - 1) / 2) * 1.9; barbel(ctx, [[x, 73], [x + (i - 1.5) * 0.3, 67], [x + (i - 1.5) * 0.7, 61]], 3.4, '#c9c98e', '#6f7a44', 7); }
    }
    const sand = [[-68, 71.4], [-56, 69.4], [-34, 70], [-8, 70.8], [20, 69.6], [46, 69], [64, 69.6], [74, 71.6], [58, 73.4], [16, 73.8], [-26, 73.6], [-58, 73.4]];
    shape(ctx, sand, '#ecdfc0', 'rgba(150,118,70,0.45)', 0.4);
    sprinkle(ctx, sand, 50, 0.45, 'rgba(150,118,70,0.55)', 1289);
    // ひれ（こい ちゃいろ。ふちに うすい クリーム）
    const fn = ['#7a5a38', '#553c22', '#2e2012'];
    const ray = 'rgba(16,10,4,0.5)';
    const put = (f) => { const g = { ...f, pts: m(f.pts), base: m(f.base), tip: m(f.tip), tone: undefined }; fin(ctx, g.pts, f.tone ?? fn, edge, g); return g; };
    const tail = put({ pts: [[40, -5], [44, -9.4], [50, -13.8], [58, -18], [66, -17], [72, -10], [74, 0], [72, 10], [66, 17], [58, 18], [50, 13.8], [44, 9.4], [40, 5]], base: [[42, -8.6], [44, 0], [42, 8.6]], tip: [[64, -17.6], [71, -11], [73.8, 0], [71, 11], [64, 17.6]], n: 19, ray });
    const soft = put({ pts: [[6, -22.6], [9, -34], [15, -39], [23, -38], [30, -31], [33.6, -21], [32.6, -10.6]], base: [[7, -21.6], [32.6, -10.4]], tip: [[10, -35], [16, -39], [24, -37.4], [31, -30], [33.6, -20]], n: 11, ray });
    const an = put({ pts: [[8, 18.6], [12, 29], [18, 36], [26, 35.4], [31.4, 27], [33, 18], [32, 11]], base: [[9, 18.8], [32, 11.4]], tip: [[13, 31], [19, 36], [27, 34.6], [32, 26], [33, 18]], n: 11, spines: 2, ray });
    put({ ...spiny(F.topY, [-24, -20, -15.6, -11, -6.4, -2, 2, 5.4], [6, 13.6, 23, 21, 17, 12.4, 8, 4], 7, -1, 2.4), ray });
    put({ pts: [[-26, 20], [-20, 31], [-13.6, 38, 1], [-9, 32], [-10, 24], [-15, 21]], base: [[-25, 20.6], [-15, 21.4]], tip: [[-14, 37.4], [-9.6, 32], [-10, 25]], n: 7, spines: 1, ray });
    // おびれの つけねと せびれ・しりびれの クリームの しみ
    within(ctx, tail.pts, () => { shape(ctx, m([[51, -20], [57, -10], [55, 1], [58, 12], [52, 20], [47, 10], [49, -2], [46, -12]]), 'rgba(230,212,160,0.85)', null); shape(ctx, m([[70, -16], [73, -4], [71, 6], [73, 16], [80, 10], [80, -12]]), 'rgba(230,212,160,0.55)', null); });
    within(ctx, soft.pts, () => shape(ctx, m([[14, -42], [18, -32], [16, -22], [24, -18], [25, -30], [22, -42]]), 'rgba(230,212,160,0.7)', null));
    within(ctx, an.pts, () => shape(ctx, m([[16, 38], [19, 28], [17, 16], [24, 14], [26, 28], [24, 38]]), 'rgba(230,212,160,0.7)', null));
    // からだ
    const body = m(F.body);
    shape(ctx, body, across(['#241709', '#3c2817', '#543a22', '#634629', '#53391f']), null);
    within(ctx, body, () => {
      // クリームの 帯: 1本めは ひろくて まんなかで とぎれ、2本めは ほそく、3本めは 上だけ。はしは ふぞろいに ちぎれ、ちゃいろの 地が くいこむ
      // （同じ はばの 波を 同じ 間かくに ならべると、いんさつした リボンに 見えた）
      const q = seeded(1290);
      const ragged = (line, widths, seed) => {
        const n = 13;
        const c = resample(line, n);
        const e = seeded(seed);
        const at = (i) => { const t = (i / (n - 1)) * (widths.length - 1); const k = Math.min(widths.length - 2, Math.floor(t)); return widths[k] + (widths[k + 1] - widths[k]) * (t - k); };
        const side = (k) => c.map(([x, y], i) => [x + k * (at(i) / 2) * (0.5 + e() * 0.95), y + (e() - 0.5) * 1.6]);
        shape(ctx, m([...side(1), ...side(-1).reverse()]), cream, null);
      };
      ragged([[-15, -30], [-13, -20], [-15.6, -11], [-13, -5]], [11, 10, 8, 3], 1401);
      ragged([[-13, 2], [-9, 9], [-12, 17], [-6, 26]], [3, 9, 10, 12], 1402);
      ragged([[7, -28], [10, -16], [7, -6], [12, 3], [9, 12], [14, 24]], [6, 4.4, 6, 3.4, 5, 7], 1403);
      ragged([[29, -18], [31, -8], [28.6, 0], [31, 5]], [9, 7, 5, 2.4], 1404);
      for (const [x, y, a, b] of [[-18.4, -17, 2, 2.4], [-10.6, -11.6, 1.7, 1.2], [-15, 13, 2, 1.7], [-7, 18.6, 1.6, 2.1], [8.6, -11, 1.4, 1], [12.6, 16, 1.7, 1], [33.4, -11, 1.4, 1.6]]) { const p = Q.pt([x, y]); blotch(ctx, p[0], p[1], a, b, '#4d341e', 1420 + Math.round(x)); }
      for (const [x, y, r] of [[-2.6, -16.6, 3], [0, 5, 1.2], [20.4, -7, 1.3], [21.6, 9.6, 3.2], [-23.4, 6, 1.4], [39, -4, 1.6], [37, 8, 1.1], [-1, -4.4, 0.9], [1.6, 14.4, 1.9], [19, 1.6, 0.8]]) { const p = Q.pt([x, y]); blotch(ctx, p[0], p[1], r * (0.8 + q() * 0.4), r * 0.8, 'rgba(230,212,160,0.85)', 1291 + Math.round(x)); }
      for (let i = 0; i < 40; i++) { const x = -22 + q() * 64; const p = Q.pt([x, F.at(x, 0.05 + q() * 0.9)]); blotch(ctx, p[0], p[1], 0.8 + q() * 1.3, 0.6 + q() * 0.8, 'rgba(30,18,8,0.5)', 1300 + i); }
      // うろこ（弧を からだの むきに あわせる）
      ctx.beginPath();
      let row = 0;
      for (let y = -26; y < 25; y += 3) { for (let x = -28 + (row % 2) * 1.9; x < 44; x += 3.8) { const p = Q.pt([x, y]); ctx.moveTo(p[0] + 1.85 * Math.cos(YOUNG_A - 1.1), p[1] + 1.85 * Math.sin(YOUNG_A - 1.1)); ctx.arc(p[0], p[1], 1.85, YOUNG_A - 1.1, YOUNG_A + 1.1); } row++; }
      ctx.strokeStyle = 'rgba(16,8,2,0.34)';
      ctx.lineWidth = 0.4;
      ctx.stroke();
      // あたま（うろこの ない 面）: ひたいに うすい たての すじ、ほおに ななめの しみ
      shape(ctx, m(F.head), across(['#2a1b0d', '#432d1a', '#5c4127', '#6b4c2e', '#5a3f24']), null);
      within(ctx, m(F.head), () => {
        shape(ctx, m([[-72, 2.4], [-66, 1.2], [-60, -3], [-54, -5.8], [-46, -7.6], [-39, -11.6], [-32, -17], [-27, -21], [-32, -30], [-50, -22], [-74, -6]]), cream, null);
        shape(ctx, m([[-46, 1], [-40, 6], [-38, 13], [-41, 20], [-46, 19], [-44, 11], [-49, 5]]), 'rgba(230,212,160,0.75)', null);
        stroke(ctx, m([[-41, -9], [-37, 0], [-39, 10], [-45, 15]]), 'rgba(16,8,2,0.45)', 0.5);
      });
      stroke(ctx, m(YOUNG_T.gill.map(([x, y]) => [x + 1.4, y])), 'rgba(10,4,0,0.35)', 2);
      stroke(ctx, m(YOUNG_T.gill), 'rgba(10,4,0,0.85)', 0.7);
    });
    volume(ctx, body, { dark: 0.14, wide: 5, light: 0.1 });
    rimLine(ctx, YOUNG_T, edge, 0.75, m);
    // 口・むなびれ・目
    shape(ctx, m([[-69, 4.4], [-62, 4], [-55, 6], [-49.4, 9], [-50, 11.6], [-56, 9.8], [-63, 7.4], [-69.4, 6.4]]), '#8d6c42', 'rgba(16,8,2,0.6)', 0.4);
    stroke(ctx, m([[-70.4, 6], [-63, 7.6], [-55, 10.8], [-50, 12]]), '#100802', 0.7);
    put({ pts: [[-28, 4.6], [-19, 4], [-9, 8], [-6, 13], [-10, 16.6], [-19, 15.4], [-27, 11]], base: [[-28, 5.2], [-27.4, 10.6]], tip: [[-18, 4.2], [-9, 8.4], [-6.4, 13], [-10.6, 16.2], [-19, 15]], n: 9, ray, tone: ['#e0c894', '#bb9860', '#8a6a3e'], branch: true });
    const e = Q.pt([-53, 0.6]);
    // おとなと 同じ 赤く ひかる ひとみ（すこし くらく）。目が ちがう 色だと、べつの 魚に 見えた
    rubyEye(ctx, e[0], e[1], 4.7, ['#e8cf94', '#b08a4c', '#5a4224'], 1.15);
  },
};

// ---------- まとめ ----------

export const SPECIES = { pleco, corydoras, upsideDownCatfish, redtailCatfish, polypterus, akame };

// 見分けポイントの 印の 場所（marks の じゅんに 1つずつ、描いた ところの 上）
export const MARK_POINTS = {
  pleco: [[8, -40], [-21, 1.5], [38, 3], null],
  corydoras: [[-32.6, -9], [-4, -30], [40, -1], [-54.6, 19]],
  upsideDownCatfish: [[-8, 34], [11.6, -7.7, 1], [22, 6], [-62.8, 11]],
  redtailCatfish: [[84, 6], [6, 3], [-74, -1], [-66, 31]],
  polypterus: [[13.8, -15.4], [-51, 8], [-13, -6], [-91.4, 4.2]],
  akame: [[-66, -2.6], [-57.6, -11.4], [74, -1], [22, 7]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
pleco.alt = { ...plecoUnder, marks: [[3, -52.5, -31.4]] };
// こどもは ぎんいろでは ないので、形の しるし（へこんだ ひたい・まるい おびれ）だけ
akame.alt = { ...akameYoung, marks: [[1, ...YOUNG_Q.pt([-50, -8])], [2, ...YOUNG_Q.pt([64, 4])]] };
