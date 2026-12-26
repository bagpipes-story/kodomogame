// catalog/fresh12.js — たんすいの ずかん画（v0.50.0 で 足した 20種の うち 6種: プレコ・コリドラス・サカサナマズ・レッドテールキャットフィッシュ・ポリプテルス・アカメ）。
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は うみの sea.js（fish・fin・eye）。きまりは fresh2.js〜fresh10.js と 同じ。
// - 6種とも 写真の サイトが 開けず、文の 資料だけで たしかめた。数字で たしかめたのは:
//   コリドラス＝はじめの 記載の 標本（体長 41.9mm・体高 15.8mm・せびれの とげ 8.4mm・あたま 12.9mm・はなさき 5.9mm）、
//   ポリプテルス＝FishBase（体長は 体高の 7.1〜9.1ばい・あたまの 4.1〜5.5ばい、せなかの ひれ 11〜14、むなびれは さいしょの 小さな ひれに とどく）。
//   ほかの 4種の 比率は 編集の メモの 数字
// - まず かげの 形で 分かれる こと:
//   プレコ＝ひくい くさび形と 大きな ほ／コリドラス＝まっすぐな ひたいの 小さな 三角と 平らな おなか／サカサナマズ＝えだの 下で せびれが 下／
//   レッドテール＝まっすぐな からだと 大きな 平たい あたま・長い ひげ／ポリプテルス＝はなれて ならぶ 12の はた／アカメ＝へこんだ ひたい・高い せなか・まるい おびれ

import { PI, ell, shape, stroke, disc, oval, within, trace, vgrad, lgrad, rgrad, seeded, resample, sprinkle, volume } from '../draw.js';
import { fin, eye, fish } from './sea.js';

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
function barbel(ctx, pts, w, color, edge, n = 14) {
  const c = resample(pts, n);
  const side = (k) => c.map(([x, y], i) => {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = i / (n - 1);
    const h = (w / 2) * (1.15 - 0.9 * t) * k;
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
    const sail = sheet(along(F.topY, -29, 21, 9, 2.4), [[-19.4, -54.4], [-10, -59], [2, -60.4], [15, -58], [27, -51.6], [36.6, -42], [41.6, -30.6]], { n: 13, ray, tone: finTan });
    const tail = { pts: [[60, 1], [64, -1.8], [71, -5.4], [80, -11.6], [88, -14.6, 1], [86.6, -5], [86.8, 3], [91, 12], [98.6, 22.4, 1], [84, 19], [72, 12.8], [64, 8.6], [60, 5.6]], base: [[62, -1], [64, 3.4], [62, 7.8]], tip: [[87.6, -14], [86.6, -4], [87.4, 5], [98, 21.8]], n: 15, ray, tone: finTan };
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
    within(ctx, sail.pts, () => stroke(ctx, along(F.topY, -29, 21, 9, 0), 'rgba(40,20,6,0.3)', 5)); // つけねの かげ
    shape(ctx, sail.pts, null, edge, 0.6);
    spine(ctx, [-28.4, -14], [-19.4, -54.8], 2.8, '#c09656', edge, 0.7);
    spine(ctx, [38.8, -2.8], [45.8, -11], 1.8, '#b88c4e', edge);
    // からだ
    shape(ctx, F.body, vgrad(ctx, -18, 15, ['#b88c4c', '#d4ae6a', '#e4c688', '#ecd6a6']), null);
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
    volume(ctx, F.body, { dark: 0.14, wide: 6, light: 0.1 });
    // あたま: うしろの ふち・えらの あな・ほおの つやの ない 骨
    within(ctx, F.body, () => {
      const g = PLECO_T.gill;
      stroke(ctx, g.map(([x, y]) => [x + 1.3, y]), 'rgba(24,12,4,0.3)', 2.2);
      stroke(ctx, g, 'rgba(24,12,4,0.75)', 0.8);
      stroke(ctx, g.map(([x, y]) => [x - 1, y]), 'rgba(255,232,186,0.45)', 0.5);
      stroke(ctx, [[-70, 1], [-60, 1.8], [-50, 5]], 'rgba(24,12,4,0.3)', 0.7);
      shape(ctx, [[-81, 8.4], [-72, 11], [-60, 11.4], [-46, 11.6], [-40, 16], [-80, 17]], 'rgba(238,216,168,0.7)', null);
    });
    meltTail(ctx, F.body, 55, 65, '208,168,102');
    finSpots(ctx, tail, 7, 2, PLECO_DARK, 1202);
    stroke(ctx, tail.pts.slice(1, -1), edge, 0.6);
    rimLine(ctx, PLECO_T, edge, 0.8);
    // 下むきの 口。はなさきの 下から あつい くちびるの きゅうばんが すこし はみ出して、そこに ぺたりと つく（うすい 線だけだと 口が 見えず、せびれの 高い サメに 見えた）
    const lip = [[-78.4, 8.4], [-78, 12], [-78.6, 14.8], [-77, 17.2], [-72.6, 18.6], [-67, 18.6], [-62.4, 17.2], [-60, 14.8], [-57.6, 13.2], [-62, 9.6], [-70, 8.4]];
    barbel(ctx, [[-61, 14.8], [-57.4, 16.2], [-53.6, 18.4]], 1.5, '#d9bd84', 'rgba(70,42,18,0.85)', 6);
    // 上の ふちは 線を 引かず、あたまの 色から つづける（ぐるりと 囲むと、いれば や ふねを さした ように 見えた）
    shape(ctx, lip, vgrad(ctx, 8, 18.6, ['rgba(230,207,156,0)', 'rgba(230,207,156,0.9)', '#f0dfb6', '#cbab70']), null);
    within(ctx, lip, () => {
      stroke(ctx, [[-79, 13.6], [-74, 14.4], [-66, 14.4], [-60, 13.4]], 'rgba(70,42,18,0.42)', 1.3); // はなさきの かげ
      for (let i = 0; i < 8; i++) stroke(ctx, [[-75.6 + i * 1.9, 16.8], [-76 + i * 2, 18.8]], 'rgba(110,74,36,0.45)', 0.35, false); // きゅうばんの ひだ
    });
    stroke(ctx, [[-77.4, 11], [-78, 12.8], [-78.6, 14.8], [-77, 17.2], [-72.6, 18.6], [-67, 18.6], [-62.4, 17.2], [-60, 14.9]], edge, 0.7);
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
// 口は まるい わに しない: よこに ひろく、せまい 上くちびると ひろい 下くちびるの あいだに 大きく あいた 口と、くしの ような 歯、はしから 出る ひげ。
// （まるい わの まんなかに 小さな すきま だと、コイン・みみ・1つ目に 見えた）
// 大きな せびれは からだの うしろに かくれて 見えない。ヒョウの もようは からだの ふちと ひれに のこす
const PLECO_UNDER_HALF = [[-80, 0], [-79.4, 6.4], [-77, 11.6], [-72, 16], [-65, 19.2], [-56, 21.4], [-46, 22.6], [-36, 22.2], [-24, 20.4], [-10, 17.6], [4, 14.4], [18, 11.2], [32, 8.4], [46, 6.2], [58, 5], [66, 4.6]];
let plecoUnderSpots = null;
const plecoUnder = {
  box: [-73, -66, 100, 42],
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
    // おびれ（ひねって すこし 見える）と しりびれは まんなか
    const tail = put({ pts: [[56, -4], [66, -4.6], [75, -9.6], [86, -15], [97, -19, 1], [92, -8], [89.6, 0], [93, 8], [101, 17, 1], [87, 13.6], [76, 9.4], [66, 4.6], [56, 4]], base: [[62, -4.4], [64, 0], [62, 4.4]], tip: [[96, -18.4], [91.6, -8], [89.6, 0], [92.8, 8], [100, 16.6]], n: 13 });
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
    const side = (k, f = 1, x0 = -81) => PLECO_UNDER_HALF.filter(([x]) => x > x0).map(([x, y]) => [x, y * k * f]);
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
    const anal = put(sheet([[25, 0.6], [35, 0.4]], [[39, 11], [45, 9.4], [47, 3.4]], { n: 6 }));
    fin(ctx, anal.pts, tan, edge, anal);
    finSpots(ctx, anal, 3, 1.3, dark, 1210);
    shape(ctx, anal.pts, null, edge, 0.55);
    // きゅうばんの 口。上くちびる（前）は せまく、下くちびる（うしろ）は ひろい ひだで ふちが なみうつ。口の あなは 前よりに、左右の はしまで とどく ゆみの 形。
    // （まんなかに 目の 形の あな だと めだまに 見えた。あなを 前へ よせ、下くちびるを ひろく とって、わが かさならない ように する）
    const upper = [[-63, -14.4], [-67.6, -13.2], [-71.6, -9.6], [-74, -5], [-74.6, 0], [-74, 5], [-71.6, 9.6], [-67.6, 13.2], [-63, 14.4]];
    const lower = [[-58.6, 13.6], [-54.6, 12.2], [-52.6, 9.4], [-50.4, 7.4], [-50, 4.4], [-48.8, 2.2], [-50.2, 0], [-48.8, -2.2], [-50, -4.4], [-50.4, -7.4], [-52.6, -9.4], [-54.6, -12.2], [-58.6, -13.6]];
    const lip = m([...upper, ...lower]);
    for (const k of [-1, 1]) barbel(ctx, m([[-63, k * 13], [-57.6, k * 16.4], [-52, k * 17.4], [-46.6, k * 16]]), 2.2, '#e8d3a2', '#5e4020', 10);
    shape(ctx, m([...upper, ...lower].map(([x, y]) => [x + 1.4, y * 1.05])), 'rgba(90,60,26,0.24)', null);
    const c = Q.pt([-56, 0]);
    shape(ctx, lip, rgrad(ctx, c[0], c[1], 19, ['#f3e2ba', '#ecd5a4', '#dcbf88']), 'rgba(107,74,38,0.85)', 0.55);
    within(ctx, lip, () => {
      // 下くちびるの こまかい つぶ と、ふちへ むかう ひだ
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9 + r * 2; i++) {
        const a = (i / (8 + r * 2) - 0.5) * 2.5;
        const [p] = m([[-64.4 + Math.cos(a) * (5.4 + r * 2.4), Math.sin(a) * (7.4 + r * 1.8)]]);
        disc(ctx, p[0], p[1], 0.56 - r * 0.07, 'rgba(128,88,46,0.55)');
      }
      stroke(ctx, m([[-59.4, 0], [-54, 0.3], [-49, 0]]), 'rgba(110,74,36,0.5)', 0.6);
    });
    const gape = [[-62.6, -11.6, 1], [-67, -9.4], [-69.8, -5], [-70.6, 0], [-69.8, 5], [-67, 9.4], [-62.6, 11.6, 1], [-63, 6.4], [-63.6, 0], [-63, -6.4]];
    shape(ctx, m(gape), '#3c2418', '#4e3018', 0.7);
    // 上あごと 下あごに 左右 1つずつ、くしの ような 歯
    for (const k of [-1, 1]) for (const [l, w] of [[[[-70.2, k * 0.8], [-69.4, k * 4.4], [-67.4, k * 7.6]], 1.7], [[[-63.7, k * 0.8], [-63.5, k * 3.2], [-63.2, k * 5.6]], -1.5]]) {
      const L = resample(l, 8);
      shape(ctx, m([...L.map(([x, y], i) => [x, y, i % 7 ? 0 : 1]), ...L.slice().reverse().map(([x, y], i) => [x + w * (i && i < 7 ? 1 : 0.6), y, i % 7 ? 0 : 1])]), '#ead9b0', null);
      for (let i = 1; i < 7; i++) stroke(ctx, m([L[i], [L[i][0] + w, L[i][1]]]), 'rgba(80,50,26,0.7)', 0.28, false);
    }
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
      // 上下 2列の いた。うしろの ふちが まるく ふくらみ、まんなかの 線で かみあう
      const mid = (x) => lineY([[-26, -1.4], [0, -2], [24, -1.6], [48, -0.8]], x);
      for (const [dir, x0, step] of [[-1, -24, 3.55], [1, -22.4, 3.75]]) {
        for (let x = x0; x < 47; x += step) {
          const far = dir < 0 ? F.topY(x) - 1 : F.botY(x) + 1;
          const m = mid(x);
          const lean = dir < 0 ? -1.6 : -2.6;
          const line = [[x + 1.8, m], [x + 1.5, m + (far - m) * 0.3], [x, m + (far - m) * 0.68], [x + lean * 1.6, far]];
          // いたは 1まいずつ うしろの ふちだけ ほそい かげを つけ、前は 明るくする（同じ こさの まるい 線を ならべると、あばらぼねに 見えた）
          stroke(ctx, line.map(([a, b]) => [a - 0.9, b]), 'rgba(150,112,92,0.13)', 1.7);
          stroke(ctx, line.map(([a, b]) => [a + 0.6, b]), 'rgba(255,255,255,0.4)', 0.5);
          stroke(ctx, line, 'rgba(140,108,92,0.34)', 0.32);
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
        shape(ctx, [[-45, -14, 1], [-43.4, -7.6], [-42.8, -2], [-41.4, 3.2], [-37.6, 6.6], [-33.4, 5.4], [-30.4, 1], [-29, -5], [-27.4, -12], [-25, -21, 1]], black, null);
        stroke(ctx, [[-39, -10.4], [-34, -12.6]], 'rgba(170,176,190,0.3)', 1.8);
      });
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
    stroke(ctx, along(F.topY, -44.4, -27, 5, 0), black, 0.9); // おびの ところは ふちも くろい（あたまの 上を こえて つづく）
    // 目: あかるい わ・くろい ひとみ・光
    disc(ctx, -36, -2.6, 4.7, '#f3e6bc', '#0c0b0d', 0.6);
    eye(ctx, -36, -2.6, 4, { iris: '#d8b45c', pupilR: 0.62 });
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
  group: 'worldCatfish', level: 2, similar: ['corydoras', 'torrentCatfish', 'catfish'],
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
    const spots = (f, cols, r, seed) => finSpots(ctx, f, cols, r, 'rgba(87,58,34,0.8)', seed);
    for (const f of [tail, dorsal, adipose, anal, pelvic]) fin(ctx, f.pts, f.tone, edge, f);
    spots(dorsal, 5, 1.9, 1232);
    spots(anal, 4, 1.4, 1233);
    spots(pelvic, 4, 1.4, 1234);
    // あぶらびれは ながく ひくく、からだより うすい 色。てんも 小さく うすく（からだと 同じ 色と てんで ふかく すると 2つめの おなかや たまごの ふくろに 見える）
    within(ctx, adipose.pts, () => {
      [[16, 17.6, 1.5, 0.9], [24, 17.6, 1.7, 1.1], [31, 16.6, 1.5, 1.2], [36.6, 14.6, 1.2, 1]].forEach(([x, y, a, b], i) => blotch(ctx, x, y, a, b, 'rgba(87,58,34,0.38)', 1235 + i));
      stroke(ctx, along(F.botY, 2, 42, 8, 0.7), 'rgba(58,38,20,0.55)', 1.5);
    });
    spine(ctx, [-18.6, 18], [-8.8, 50], 3, '#c8a676', edge);
    // むこうがわの ひげ（うすい 色。からだより 先に）
    barbel(ctx, [[-53, -4.6], [-61, -3], [-68.6, 1.4], [-73.4, 9]], 1.5, '#b7a184', '#8a7458');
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
    spots(tail, 8, 1.7, 1231);
    stroke(ctx, tail.pts.slice(1, -1), edge, 0.55);
    rimLine(ctx, UPSIDE_T, edge, 0.75);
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
    spots(pect, 4, 1.5, 1236);
    shape(ctx, pect.pts, null, edge, 0.55);
    spine(ctx, [-26.6, -5.4], [-2, -22.8], 2.8, '#d2b080', edge, 1.2);
    // ひげ: 6本とも 口の まわりから 前へ おうぎの ように ひらく。下あごの 2ついは みじかく、かた側に ほそい 枝が ある
    // （あたまの 上へ 立てたり まるめたり すると シカの つのや エビ・ガの しょっかくに 見えた）。上あごの 1本は いちばん 長く なめらか
    const chin = (pts, w, twigs) => {
      const c = resample(pts, 15);
      twigs.forEach((k, n) => {
        const i = 3 + n * 2;
        const dx = c[i + 1][0] - c[i - 1][0];
        const dy = c[i + 1][1] - c[i - 1][1];
        const l = Math.hypot(dx, dy) || 1;
        const P = (f, side) => [c[i][0] + (dx / l) * f - (dy / l) * side, c[i][1] + (dy / l) * f + (dx / l) * side];
        stroke(ctx, [c[i], P(k * 0.5, k * 0.42), P(k, k * 0.55)], '#7d6240', 0.45);
      });
      barbel(ctx, pts, w, '#e0c79a', '#6b4f33', 13);
    };
    chin([[-51.4, -8.6], [-57, -11], [-63, -11.4], [-68, -9]], 1.7, [2.2, 2.4, 2, 1.6]);
    chin([[-53, -6], [-59.4, -6], [-65.4, -3.4], [-69.4, 1.6]], 1.7, [2.2, 2.4, 2, 1.6]);
    barbel(ctx, [[-52.4, -3.6], [-60, -1.6], [-66.6, 4.6], [-68.6, 13.6], [-64.6, 23]], 1.9, '#d8bc8c', edge, 16);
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
    const tail = { pts: [[65, -5], [70, -8.4], [76, -13], [86, -23], [97, -29.4, 1], [95.4, -13], [92.4, 0], [95.4, 13], [97, 29.4, 1], [86, 23], [76, 13], [70, 8.4], [65, 5]], base: [[67, -7.6], [69, 0], [67, 7.6]], tip: [[96.6, -28.6], [95, -13], [92.4, 0], [95, 13], [96.6, 28.6]], n: 21, ray: redRay, tone: red, branch: true };
    const dorsal = sheet(along(F.topY, -16, 4, 6, 2.4), [[-6.4, -42.4], [0.6, -41], [8, -35.6], [13, -27.4], [13, -18]], { n: 8, ray, tone: dark });
    const adipose = { pts: [[25, -11], [31, -21.6], [38, -26.4], [45, -24.6], [49.6, -17], [50, -6.4]], tone: dark };
    const anal = sheet([[31, 10.6], [44, 8]], [[38.6, 26.6], [46, 25], [51.4, 15.6]], { n: 9, ray, tone: dark, branch: true });
    const pelvic = sheet([[0, 15], [10, 14]], [[10, 30.6], [17, 28.4], [19, 19]], { n: 8, ray, tone: dark, branch: true });
    // 先だけ 赤く にじむ ひれ
    const tipRed = (f, x, y, r) => within(ctx, f.pts, () => { glow(ctx, x, y, r, '240,78,28', 0.95); glow(ctx, x, y, r * 0.7, '246,92,36', 0.6); });
    // むこうがわの ひげ（前へ すこし 出て、下へ。うすい 色）
    barbel(ctx, [[-81, 5.6], [-88, 11], [-91.6, 20], [-90, 30]], 1.8, '#8d837a', '#5c544e');
    barbel(ctx, [[-73, 12.6], [-77.4, 19], [-78, 26.4]], 1.2, '#a89e92', '#6e665e');
    fin(ctx, tail.pts, red, null, tail);
    for (const f of [dorsal, adipose, anal, pelvic]) fin(ctx, f.pts, f.tone, edge, f);
    // せびれは さきの ふち ぜんたいが 赤い（とがった くろい ひれに 赤が すこし だけだと、サメや シャチの せびれに 見えた）
    for (const [x, y, r] of [[-5, -43, 13], [3, -42, 12], [10, -35, 9]]) tipRed(dorsal, x, y, r);
    rays(ctx, dorsal, 9, 'rgba(20,10,6,0.45)', 0.5);
    shape(ctx, dorsal.pts, null, edge, 0.6);
    tipRed(adipose, 41, -26, 12);
    tipRed(anal, 43, 27, 9);
    tipRed(pelvic, 14, 31, 8);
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
    shape(ctx, [[-85.4, 3.8], [-78, 4], [-68, 5.4], [-59, 8.4], [-55.4, 11.4], [-57.4, 13], [-66, 11], [-76, 9.8], [-84.4, 8.4]], '#e2d9c8', 'rgba(30,20,14,0.55)', 0.45);
    stroke(ctx, [[-85.6, 4.2], [-78, 4.4], [-68, 5.9], [-59, 9], [-55, 12]], '#120c0a', 1.2);
    disc(ctx, -80, -4.6, 0.9, '#0c0807');
    disc(ctx, -75, -6.8, 0.7, '#0c0807');
    disc(ctx, -64.6, -8, 3, 'rgba(120,104,90,0.55)');
    eye(ctx, -64.6, -8, 2.4, { iris: '#c0a272', pupilR: 0.56 });
    // むなびれ（つけねが ひろい）
    const pect = { pts: [[-38, 8.4], [-26, 11], [-9, 20.6, 1], [-14, 26], [-25, 25], [-36, 18.4], [-40.6, 13]], base: [[-38, 9], [-40, 13.4]], tip: [[-9.6, 20.6], [-14, 25.6], [-25, 24.6], [-35, 18.4]], n: 10, ray, tone: dark };
    fin(ctx, pect.pts, pect.tone, edge, pect);
    tipRed(pect, -10, 25, 9);
    spine(ctx, [-39, 10.4], [-8.6, 20.8], 3, '#5a4a42', edge);
    // 手前の ひげ: 下あごの 2本（みじかい）、上あごの 1本（とても 長く、えらぶたの うしろまで）。
    // 上あごの ひげは 上くちびるの ふちから 生えて、あごの すぐ 下を うしろへ ながれる。ねもとを 太く、色は くろで なく あたまの 下がわと 同じ はいちゃいろ（くろい 1本が 口から 大きく たれると、タコの うでや ひもに 見えた）
    // 下あごの ひげは 白く みじかいと きばに 見えるので、はいいろで ほそく、先を うしろへ なびかせる
    barbel(ctx, [[-73, 13.4], [-73.6, 18.6], [-68.6, 23], [-60.6, 25.4], [-53, 28.6]], 1.7, '#a89c8f', '#3a302a', 18);
    barbel(ctx, [[-62.4, 15.8], [-61.6, 19.6], [-55.6, 22.4], [-47.6, 23.4], [-41, 26]], 1.7, '#a89c8f', '#3a302a', 18);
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
      // くろい 帯: せなかでは ひろく、よこの まんなかで ふぞろいに おわる
      POLY_BANDS.forEach(([x, w, v, lean], i) => {
        const P = (dx, vv) => [x + dx, F.at(x + dx, vv)];
        const s = [0.9 + q() * 0.3, 0.8 + q() * 0.4, 0.9 + q() * 0.3];
        shape(ctx, [P(-w * 1.15, -0.2), P(-w * s[0], 0.16), P(-w * 0.78 + lean * 0.4, v * 0.62), P(-w * 0.5 + lean, v * 0.96), P(-w * 0.05 + lean, v * (0.86 + q() * 0.12)), P(w * 0.4 + lean, v * 1.02), P(w * 0.86 * s[1] + lean * 0.5, v * 0.6), P(w * s[2], 0.16), P(w * 1.15, -0.2)], bandCol, null);
        // 帯の あいだの 小さな くろい しみ
        blotch(ctx, x + w * 1.9, F.at(x + w * 1.9, 0.5 + q() * 0.14), 1.7 + q(), 1.2 + q() * 0.7, 'rgba(32,28,22,0.75)', 1270 + i);
        if (i % 2) blotch(ctx, x + w * 1.6, F.at(x + w * 1.6, 0.2), 1.6, 1.1, 'rgba(32,28,22,0.6)', 1280 + i);
      });
      // ひし形の かたい うろこ（ななめの 列。2むきの 線が まじわる）
      for (const [dx, col, w] of [[0.55, 'rgba(255,252,228,0.2)', 0.4], [0, 'rgba(40,36,20,0.4)', 0.38]]) {
        ctx.beginPath();
        for (let x = -92; x < 74; x += 4.5) {
          ctx.moveTo(x + dx, -14);
          ctx.lineTo(x + 25 + dx, 16);
          ctx.moveTo(x + 25 + dx, -14);
          ctx.lineTo(x + dx, 16);
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.stroke();
      }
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
    // みじかい くだの はなの あな: 上くちびるの すぐ 上から 前へ（太く 上へ 立てると サイの つのに 見える）
    shape(ctx, [[-89, -1.6], [-91.2, -2.6], [-91.6, -1.8], [-89.4, -0.6]], '#9a9470', null);
    stroke(ctx, [[-89.2, -1.8], [-91.2, -2.6], [-91.6, -1.8], [-89.8, -0.8]], edge, 0.4);
    eye(ctx, -80.6, -1.8, 2.3, { iris: '#c8b46a', pupilR: 0.56 });
    // むなびれ: うろこの ある ふとい うで → 先に まるい 扇（ふちに くろい もよう）
    const fan = { pts: [[-47, 9.4], [-40, 7.6], [-32, 9.8], [-27, 15.8], [-28, 22.4], [-34.6, 26.2], [-43, 25.2], [-48.4, 20.2], [-50.4, 14.8]], base: [[-45.6, 10.4], [-45, 12.8], [-48.6, 15.2]], tip: [[-40, 7.8], [-31, 10.4], [-27.2, 16.8], [-29.4, 23.6], [-37, 26], [-45, 23.8], [-49, 19.2]], n: 17, ray, tone: fn };
    fin(ctx, fan.pts, fan.tone, edge, fan);
    finBars(ctx, fan, 14, 4, bandCol, 1266);
    shape(ctx, fan.pts, null, edge, 0.65);
    const arm = [[-61, 0.4], [-54, 1], [-46.6, 5.2], [-40.4, 10.6], [-40, 14.2], [-43.4, 16.8], [-49, 15.2], [-56, 11.2], [-61.4, 6.8]];
    shape(ctx, arm, lgrad(ctx, -52, 1, -56, 15, ['#cfc8a2', '#a8a07a', '#7a7252']), null);
    stroke(ctx, arm.slice(1, 8), edge, 0.7); // つけねは ふちを 引かない（からだから つづく うで。ぐるりと 囲むと ソーセージを のせた ように 見えた）
    within(ctx, arm, () => {
      ctx.beginPath();
      for (let k = -64; k < -30; k += 2.3) { ctx.moveTo(k, 0); ctx.lineTo(k + 9, 20); ctx.moveTo(k + 9, 0); ctx.lineTo(k - 4, 20); }
      ctx.strokeStyle = 'rgba(40,36,20,0.4)';
      ctx.lineWidth = 0.35;
      ctx.stroke();
      stroke(ctx, [[-59, 2.2], [-51, 4.6], [-43, 10.8]], 'rgba(255,255,240,0.4)', 1.3);
    });
  },
};

// ---------- アカメ（Lates japonicus） ----------
// 50〜100cm。スズキの なかまの 形だが せが 高い（高さは ぜんたいの 長さの 3分の1）。口先は とがり、目の 上で ひたいが すこし へこみ、そこから せなかへ きゅうに のぼる。
// 大きな 口は 目の うしろの ふちの 下まで。下あごが 前。目は 大きめで 口先に ちかく、ひとみが ルビーの 色に ひかる（外へ 光の 線は 出さない）。
// せびれは 2つ: 前は 三角で とげ 8本（3本めが いちばん 長い）、うしろは まるく やわらかい。しりびれも とげの うしろは まるい。おびれは まるい うちわ（けっして ふたまたに しない）。
// 色: ぎんいろ。せなかは こい はいいろ。うろこは 大きく はっきり。側線は おびれの 中まで つづく。よこの 帯や みどりは 入れない（ブラックバスに なる）
const AKAME_T = {
  top: [[-75, 4.6], [-73.6, 1.4], [-69, -2.4], [-63, -5.8], [-57, -8], [-51.4, -9.4], [-46, -11.8], [-40, -16.8], [-33, -22.4], [-24, -26.4], [-14, -27.6], [-3, -26.6], [9, -23.4], [21, -18.6], [31, -13.6], [39, -10], [46, -8.6], [52, -8.4]],
  bot: [[52, 8.4], [45, 8.8], [37, 11], [27, 15.2], [14, 19.8], [0, 22.8], [-15, 24], [-30, 23], [-43, 20], [-54, 16.4], [-64, 12.4], [-71, 9], [-76, 6.6]],
  gill: [[-37.6, -17.6], [-31.6, -8], [-31, 2], [-34.6, 11.6], [-42, 19.4]],
};
// 前が とげの ひれ。とげの 先は とがり、あいだの まくは へこむ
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
const akame = {
  group: 'akame', level: 2, similar: ['largemouthBass', 'auchaPerch'],
  box: [-79, -53, 88, 42],
  draw(ctx) {
    const F = handBody(AKAME_T);
    const edge = '#23282e';
    const fn = ['#aab2ba', '#78828c', '#444c56'];
    const ray = 'rgba(20,24,30,0.45)';
    const tail = { pts: [[44, -5.5], [47, -8.4], [52, -8.7], [58, -12.8], [66, -20], [75, -20.6], [82, -14], [85, -4], [85, 4], [82, 14], [75, 20.6], [66, 20], [58, 12.8], [52, 8.7], [47, 8.4], [44, 5.5]], base: [[46, -7.6], [50, -3], [48, 0], [50, 3], [46, 7.6]], tip: [[72, -20.6], [80, -16], [84.6, -5], [84.6, 5], [80, 16], [72, 20.6]], n: 21, ray, tone: fn, branch: true, shade: false };
    const soft = { pts: [[10, -21], [13, -33], [19, -39], [27, -38.6], [34, -32], [38.6, -22], [38, -9.6]], base: [[11, -20], [38, -9.4]], tip: [[14, -34], [20, -39], [28, -38], [35, -31], [38.6, -21]], n: 12, ray, tone: fn, branch: true };
    const anal = { pts: [[13, 17.6], [17, 27], [23, 35], [31, 35], [36.6, 27], [38, 18], [36, 9.4]], base: [[14, 18], [36, 9.8]], tip: [[18, 30], [24, 35], [32, 34.4], [37, 26], [38, 18]], n: 11, ray, tone: fn, branch: true };
    const analSpines = spiny(F.botY, [9, 12.4, 16], [7, 16.6, 15.4], 5, 1, 2);
    fin(ctx, tail.pts, fn, null, tail);
    // からだの 線は おの つけねで きえて、おびれの ふちへ つづく（はしまで 囲むと、おびれを さしこんだ ように 見えた）
    const rim = lgrad(ctx, 47, 0, 51, 0, [edge, 'rgba(35,40,46,0)']);
    fish(ctx, {
      edge: rim, finTone: fn,
      back: [soft, spiny(F.topY, [-22, -18, -13.4, -8.6, -3.8, 0.8, 5, 8.4], [6, 14, 25, 22.6, 18.4, 13.4, 8.4, 4], 7, -1, 2.4), anal, { ...analSpines, ray },
        { pts: [[-30, 20.4], [-24, 31], [-17.6, 38.6, 1], [-13, 33], [-14, 25], [-19, 21]], base: [[-29, 21], [-19, 21.4]], tip: [[-18, 38], [-13.6, 33], [-14, 26]], n: 7, spines: 1, ray, tone: fn }],
      body: F.body,
      stops: ['#3c444e', '#56606a', '#87929c', '#b4bec6', '#d3dade', '#e8ecee', '#f4f6f6', '#e6eaec'],
      scales: { size: 4.4, color: 'rgba(36,46,58,0.36)', light: 'rgba(255,255,255,0.5)', box: [-38, -28, 53, 25], width: 0.5 },
      over(c) {
        // せなかの すこし ちゃいろがかった こい ふち と、わきの ぎんの てり
        stroke(c, [[-42, -17], [-26, -25], [-8, -27], [18, -20], [48, -8.6]], 'rgba(46,42,40,0.42)', 7);
        glow(c, -8, -4, 26, '255,255,255', 0.34);
      },
      head: F.head,
      headDetail(c) {
        stroke(c, [[-74, 0], [-62, -7.4], [-50, -11], [-40, -17.4]], 'rgba(40,44,52,0.5)', 6);
        glow(c, -43, 3, 11, '255,255,255', 0.6);
        stroke(c, [[-70, 9.6], [-58, 14.4], [-46, 18]], 'rgba(255,255,255,0.4)', 2.4);
        stroke(c, [[-41, -9], [-37, -3], [-36.6, 4]], 'rgba(30,38,48,0.24)', 0.5);
      },
      gill: AKAME_T.gill,
      preop: [[-46, -9], [-42.6, 0], [-45, 10], [-51, 14]],
      // 大きな 口。上あごの 骨は 目の うしろの ふちの 下まで
      maxilla: [[-74, 3.6], [-68, 3.2], [-61, 4.2], [-54.6, 5.6], [-50.8, 7.4], [-51.2, 10], [-55, 9.4], [-62, 7.6], [-69, 6.4], [-74.4, 5.6]],
      maxillaColor: 'rgba(206,214,220,0.75)',
      mouth: [[-76, 5.6], [-69, 6.8], [-61.6, 8.2], [-54.4, 9.9], [-51.8, 10]],
      nostril: [-65.6, -3],
      shine: [[-34, -13], [-14, -17], [12, -13], [46, -4]],
      front: [{ pts: [[-32, 4.6], [-24, 3.6], [-14, 7], [-9.6, 12.4], [-13, 16.6], [-22, 15.6], [-31, 11]], base: [[-32, 5.2], [-31.4, 10.6]], tip: [[-22, 3.8], [-13, 7.4], [-10, 12.4], [-13.6, 16.2], [-22, 15.2]], n: 11, ray, tone: ['#c4ccd2', '#98a2aa', '#626c76'] }],
      after(c) {
        // からだの ぎんいろが おびれへ とけ、うろこは ふぞろいな まるい ふちで 小さく うすく なって おわる
        meltTail(c, F.body, 40, 50, '150,159,168');
        rays(c, tail, 21, ray, 0.35);
        for (const [x, n, a] of [[49, 6, 0.42], [52.4, 5, 0.3], [55.6, 4, 0.18]]) {
          for (let i = 0; i < n; i++) {
            const y = (i - (n - 1) / 2) * 2.5;
            const dx = -Math.abs(y) * 0.22 + (i % 2) * 0.7;
            stroke(c, [[x + dx - 0.9, y - 1.3], [x + dx + 0.5, y], [x + dx - 0.9, y + 1.3]], `rgba(24,30,38,${a})`, 0.45);
          }
        }
        stroke(c, tail.pts.slice(1, -1), lgrad(c, 47, 0, 51, 0, ['rgba(35,40,46,0)', edge]), 0.6);
        // 側線は からだから おびれの うしろの ふち ちかくまで 1本で つづく（アカメの しるし）
        barbel(c, [[-32, -9.6], [-16, -11], [4, -8.6], [24, -4], [40, -0.8], [54, 0.2], [68, 0.4], [82, 0.4]], 0.85, 'rgba(24,30,38,0.62)', null, 40);
        // ルビーの 目: ひろめの 金いろの 虹彩 → くらい あかの ひとみ → その おくの 下がわだけ 赤く ひかる。
        // （目 ぜんたいを 赤くして 上を まぶたの かげで くらくすると、おこった 目・ロボットの ランプに 見えた。虹彩を ふつうの 魚と 同じに 見せて、赤は ひとみの 中だけに する）
        rubyEye(c, -57.4, -0.8, 5);
      },
    });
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
    // アマモ: 平たい おびの はっぱ（はばは どこも ほぼ 同じ、先は まるい）。かた側を あかるく し、たての すじを 入れる（まるい 棒に ぬると 竹や パイプに 見える）。
    // さかなの まわりに すきまを のこす。2まいは かれて ちゃいろ＝こどもが まねる 色
    const blade = (pts, w, tone, line) => {
      const c = resample(pts, 26);
      const side = (k) => c.map(([x, y], i) => {
        const a = c[Math.max(0, i - 1)];
        const b = c[Math.min(25, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const h = (w / 2) * k * Math.min(1, 0.55 + i * 0.06) * Math.sqrt(Math.max(0, 1 - Math.max(0, i - 20) ** 2 / 26));
        return [x - ((b[1] - a[1]) / l) * h, y + ((b[0] - a[0]) / l) * h];
      });
      shape(ctx, [...side(1), ...side(-1).reverse()], vgrad(ctx, -70, 70, tone), line, 0.5);
      shape(ctx, [...side(0.9), ...side(0.1).reverse()], 'rgba(255,255,210,0.2)', null);
      for (const k of [-0.45, 0.1, 0.5]) stroke(ctx, side(k), 'rgba(20,34,10,0.28)', 0.4);
    };
    const green = ['#9cbc62', '#74994a', '#4c6e36'];
    const dead = ['#c0a068', '#9a7842', '#6e5228'];
    blade([[-52, 71], [-57, 46], [-63, 14], [-59, -20], [-62, -46], [-56, -68]], 6, green, '#2f4a22');
    blade([[-46, 71], [-48, 56], [-53, 38], [-51, 20], [-49, 2]], 5, dead, '#4a3418');
    blade([[46, 71], [51, 44], [58, 12], [57, -22], [64, -50], [59, -69]], 6.4, green, '#2f4a22');
    blade([[38, 71], [40, 54], [46, 40], [44, 26]], 5, dead, '#4a3418');
    blade([[54, 71], [61, 52], [69, 26], [67, -2], [70, -24]], 5.4, green, '#2f4a22');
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
      // ふぞろいな クリームの 帯（はしは ぎざぎざ、はばも そろえない）と しみ
      const bands = [
        [[-22, -30], [-17, -18], [-20.6, -8], [-14, 0], [-17.4, 10], [-11, 26], [-4, 25], [-8.6, 12], [-5, 2], [-11.4, -7], [-8, -17], [-13, -30]],
        [[5, -28], [8, -16], [4.6, -7], [10, 3], [7, 12], [11, 22], [16, 21], [13.4, 11], [16.6, 2], [11.6, -8], [14, -17], [11, -27]],
        [[27, -18], [29.4, -7], [26.4, 1], [30, 8], [28, 16], [33, 15], [34.4, 6], [31.6, -1], [34.6, -8], [32.4, -16]],
      ];
      bands.forEach((b) => shape(ctx, m(b), cream, null));
      const q = seeded(1290);
      for (const [x, y, r] of [[-2, -15, 2.6], [0, 8, 2.2], [20, -4, 2.4], [21.6, 9, 1.8], [-25, 6, 2], [39, -4, 1.8], [40, 5, 1.6], [-1, -3, 1.4]]) { const p = Q.pt([x, y]); blotch(ctx, p[0], p[1], r * (0.8 + q() * 0.4), r * 0.8, 'rgba(230,212,160,0.85)', 1291 + Math.round(x)); }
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
  pleco: [[8, -40], [-24, -6], [38, 3], null],
  corydoras: [[-32.6, -9], [-4, -30], [40, -1], [-54.6, 19]],
  upsideDownCatfish: [[-8, 34], [-40, -10], [22, 6], [-68, 12]],
  redtailCatfish: [[84, 6], [6, 3], [-54, -9], [-66, 31]],
  polypterus: [[13.8, -15.4], [-51, 8], [-13, -6], [-91.4, 4.2]],
  akame: [[-57, -1], [-51, -10], [74, 8], [-6, 6]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
pleco.alt = { ...plecoUnder, marks: [[3, -46, -39]] };
// こどもは ぎんいろでは ないので、形の しるし（へこんだ ひたい・まるい おびれ）だけ
akame.alt = { ...akameYoung, marks: [[1, ...YOUNG_Q.pt([-50, -8])], [2, ...YOUNG_Q.pt([64, 4])]] };
