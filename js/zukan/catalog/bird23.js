// catalog/bird23.js — とりの ずかん画 23（v0.52.0 で 足した 世界の 人気の 鳥 5種）。
// ヤリハシハチドリ・クマゲラ・ガマグチヨタカ（2まい）・ロードランナー・ツメバケイ（2まい）。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。registry.js が bird.js〜 を 1つに まとめる。
// 作り方は OKを もらった 近い 種類の 組み方（羽・くちばし・足）だけを もとに して、体の 比率と すがたは 1から 決めた（りんかくは 写さない）。
// 5種とも 写真を ひらいて くらべる ことは できなかった（この 環境から 写真の サイトが 開けない）。図鑑の 文の 数字と 特徴だけで 比率を 決めた。
// じゅん: えだ・みき → むこうの つばさ・あし → しっぽ → くちばし → からだ → つばさ → 目。
// あしと くちばしは からだより 先に 描いて、ねもとを 羽の 下に かくす（あとから のせると 棒を はりつけた ように 見える）。
// ゲームの なまえあては はじめに 絵を こい かげ（うすい ところも 4ばい こく）で 出す ので、えだは 細く、くちばし・しっぽの まわりを あけて おく。
// きまり: 描くのは ctx の 道具だけ（ctx.rotate・rect・quadraticCurveTo・arcTo は 使わない）。

import {
  PI, ell, trace, shape, stroke, within, lgrad, rgrad, seeded, furFlow, volume, blob, resample, ribbon, disc,
} from '../draw.js';
import {
  frame, blade, feather, scales, tiles, beak, perch, shadowAt, birdEye,
} from './bird.js';

// ---------- 部品（この ファイルだけ。はじめの 5つは bird18.js・bird20.js から うつした） ----------

// からだの りんかく: blob の つなぎめに のこる 小さな かどを、同じ 間の 点に ならべなおして ならす。計算は 1回だけ
const outlines = new Map();
function bodyLine(parts, passes = 14, gap = 1.1) {
  const hit = outlines.get(parts);
  if (hit) return hit;
  const raw = blob(parts, { k: 5, step: 0.8 });
  let pts = [];
  let rest = 0;
  raw.forEach((a, i) => {
    const b = raw[(i + 1) % raw.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let u = rest;
    for (; u < L; u += gap) pts.push([a[0] + ((b[0] - a[0]) * u) / L, a[1] + ((b[1] - a[1]) * u) / L]);
    rest = u - L;
  });
  const n = pts.length;
  for (let k = 0; k < passes; k++) pts = pts.map((q, i) => {
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4];
  });
  pts = pts.filter((q, i) => i % 2 === 0);
  outlines.set(parts, pts);
  return pts;
}

// りんかくの 一部だけ 線を ひく（on(x, y) が true の ところ）。しっぽ・くちばしの つけねに 線を 通さない ため
function edgeWhere(ctx, pts, on, color, w) {
  const n = pts.length;
  const start = pts.findIndex((q, i) => on(...q) && !on(...pts[(i - 1 + n) % n]));
  if (start < 0) return;
  let run = [];
  for (let k = 0; k <= n; k++) {
    const q = pts[(start + k) % n];
    if (k < n && on(...q)) run.push(q);
    else {
      if (run.length > 1) stroke(ctx, run, color, w);
      run = [];
    }
  }
}

// やわらかい 光（はねの つや）: list = [[x, y, 半径, こさ], ...] の まるい ぼかし
function smudge(ctx, rgb, list) {
  for (const [x, y, r, a] of list) {
    ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.55})`, `rgba(${rgb},${a * 0.18})`, `rgba(${rgb},0)`]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// つやの ある 羽の 色: cols = くらい → あかるい。光の 玉 list = [[x, y, 半径], ...] に 近いほど あかるい（となりの 羽と なだらかに つづく）
function sheen(cols, list, seed) {
  const r = seeded(seed);
  return (x, y) => {
    const lit = Math.max(0, ...list.map(([cx, cy, q]) => 1 - Math.hypot(x - cx, y - cy) / q));
    return cols[Math.max(0, Math.min(cols.length - 1, Math.round(lit * (cols.length - 1) + (r() - 0.5) * 1.1)))];
  };
}

// かぶさる 羽 1まい: ねもとの 線は ひかず 先の ほうだけ 線を つける（ねもとまで かこむと 紙を はった ように 見える）
function overFeather(ctx, a, b, w, fill, edge, { tip = 0.4, base = 1, bend = 0, ew = 0.28, from = 2, ...o } = {}) {
  const B = feather(ctx, a, b, w, fill, null, { tip, base, bend, ...o });
  if (edge) stroke(ctx, [...B.up.slice(from), B.f.at(B.f.L, 0), ...B.dn.slice(0, 5 - from)], edge, ew);
  return B;
}

// 短い 線を まとめて 1回で ひく（羽の よこじま など。1本ずつだと 重い）
function strokeAll(ctx, lines, color, w) {
  if (!lines.length) return;
  ctx.beginPath();
  for (const l of lines) trace(ctx, l, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}
// 羽を よこぎる 不ぞろいな しま: こい 線と うすい 線。h = 羽の はばの 半分（羽の 外へ 出ない 長さ）
function featherBars(ctx, f, u0, gap, h, r, dark, pale, { w = 0.7, mix = 0 } = {}) {
  const d = [];
  const p = [];
  for (let u = u0; u < f.L - 1.4; u += gap * (0.8 + r() * 0.5)) {
    const k = h * Math.min(1, Math.sqrt((f.L - u) / 7));
    const bar = (du) => [f.at(u + du, -k), f.at(u + du + 0.9, -k * 0.2), f.at(u + du + r() * 1.2, k)];
    if (!mix) {
      d.push(bar(0));
      p.push(bar(1.7));
    } else (r() < mix ? p : d).push(bar(0));
  }
  strokeAll(ctx, d, dark, w);
  strokeAll(ctx, p, pale, w * 0.8);
}
// ふちどりの ある 羽 1まい: ふちの 色で ぬり、その 上に ひとまわり 小さい 羽を のせる（切りぬき clip を 使わないので、たくさん 並べても 重く ならない）
function rimFeather(ctx, a, b, w, fill, rim, edge, { tip = 0.7, rw = 0.5, ew = 0.26 } = {}) {
  const B = blade(a, b, w, { tip, base: 1 });
  shape(ctx, B.pts, rim, null);
  shape(ctx, blade(a, B.f.at(B.f.L - rw * 1.2, 0), w - rw * 2, { tip, base: 1 }).pts, fill, null);
  if (edge) stroke(ctx, [...B.up.slice(1), B.f.at(B.f.L, 0), ...B.dn.slice(0, 4)], edge, ew);
}

// あし 1本: すね（hip → heel）→ かかと → ふしょ（heel → foot）を 1つの 形で 描く。かかとは うしろへ むき、すこし 太いだけ（玉に しない）
function bentLeg(ctx, hip, heel, foot, w, col, edge, { rings = 5, tibia = 1.4, line = 'rgba(40,36,32,0.35)', ew = 0.35 } = {}) {
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const pts = ribbon([hip, mix(hip, heel, 0.65), heel, mix(heel, foot, 0.35), foot], [w * tibia, w * 1.1, w * 1.2, w * 0.94, w * 0.96], { n: 24 });
  shape(ctx, pts, col, edge, ew);
  const f = frame(heel, foot);
  for (let k = 1; k <= rings; k++) {
    const u = f.L * (0.1 + (0.84 * k) / (rings + 1));
    stroke(ctx, [f.at(u, -w * 0.4), f.at(u + w * 0.14, 0), f.at(u, w * 0.4)], line, 0.28);
  }
}

// ゆび: lines = ゆび 1本ずつの 点の 列（つけね → ふし → 先）。先へ ほそく なり、つめは ゆびの むきの つづきで 下へ まがる。
// hook = つめの 先の ずれ [dx, dy]
function toes(ctx, lines, w, col, edge, { claw = '#1c1816', hook = [-0.6, 1.8], cw = 0.62, ew = 0.3 } = {}) {
  for (const l of lines) {
    const n = l.length;
    const f = frame(l[n - 2], l[n - 1]);
    const [tx, ty] = l[n - 1];
    const h = l.hook ?? hook;
    const m = f.at(f.L + Math.hypot(...h) * 0.45, 0);
    shape(ctx, [f.at(f.L - w * 0.3, -w * cw * 0.5), [(m[0] + tx) / 2 + h[0] * 0.3, (m[1] + ty) / 2 + h[1] * 0.2], [tx + h[0], ty + h[1], 1], [tx + h[0] * 0.4 + (tx - m[0]) * 0.2, ty + h[1] * 0.5], f.at(f.L - w * 0.3, w * cw * 0.5)], claw, null);
    shape(ctx, ribbon(l, [w, w * 0.92, w * 0.62], { n: 14 }), col, edge, ew);
  }
}

// 羽の じくに そった ほそい すじ: 形 pts の 中に、両はしの とがった 線を gap おきに すこし ずらして ならべる（同じ 間・同じ 長さだと 米つぶに 見えた）
function slips(ctx, pts, gap, dir, len, w, color, seed) {
  const r = seeded(seed);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  within(ctx, pts, () => {
    let row = 0;
    ctx.beginPath();
    for (let y = Math.min(...ys); y < Math.max(...ys); y += gap) {
      for (let x = Math.min(...xs) + (row++ % 2) * gap * 0.75; x < Math.max(...xs); x += gap * 1.5) {
        const p = [x + (r() - 0.5) * gap * 0.8, y + (r() - 0.5) * gap * 0.6];
        const a = dir(...p) + (r() - 0.5) * 0.16;
        const l = len * (0.65 + r() * 0.55);
        const f = frame(p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]);
        const h = w * (0.7 + r() * 0.6);
        trace(ctx, [[...f.at(0, 0), 1], f.at(l * 0.6, -h), [...f.at(l, 0), 1], f.at(l * 0.6, h)], true);
      }
    }
    ctx.fillStyle = color;
    ctx.fill();
  });
}

// ももの 羽: おなかから 出て すねの 上 3ぶんの 1を つつむ。先は みじかい 羽の 先で ふぞろいに おわる（まっすぐ 切ると、あしを さしこんだ ように 見えた）。
// cols = ねもと → 先の 色。line = 羽の すじ。top = ねもとを からだの 色へ とけこませるか
function drumstick(ctx, spine, widths, cols, edge, line, seed, { tips = 5, tipLen = 3.4, top = true, ew = 0.42 } = {}) {
  const n = 18;
  const pts = ribbon(spine, widths, { n });
  const a = spine[0];
  const e = spine[spine.length - 1];
  // 先の 羽は ribbon の 切り口（pts[n - 1] と pts[n]）に ぴったり そろえる（ずらすと ふちの 線が とぎれて だんに なる）
  const [p, q] = [pts[n - 1], pts[n]];
  const w = Math.hypot(p[0] - q[0], p[1] - q[1]);
  const before = spine[spine.length - 2];
  const prev = pts[n - 4].map((v, i) => (v + pts[n + 3][i]) / 4 + (e[i] + (before[i] - e[i]) * 0.4) / 2);
  const f = frame(prev, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  const r = seeded(seed);
  // 先の 羽（はしの ものから。まんなかが いちばん 長い）
  const order = Array.from({ length: tips }, (_, i) => i).sort((i, j) => Math.abs(j - (tips - 1) / 2) - Math.abs(i - (tips - 1) / 2));
  for (const i of order) {
    const k = tips === 1 ? 0 : (i / (tips - 1)) * 2 - 1;
    const l = tipLen * (1 - Math.abs(k) * 0.4) * (0.85 + r() * 0.3);
    const v = k * w * 0.29;
    const h = w * 0.21;
    const lock = [f.at(f.L + 0.1, v - h), f.at(f.L + l * 0.55, v - h * 0.8), [...f.at(f.L + l, v * 1.05), 1], f.at(f.L + l * 0.55, v + h * 0.8), f.at(f.L + 0.1, v + h)];
    shape(ctx, [f.at(f.L - 3, v - h), ...lock, f.at(f.L - 3, v + h)], cols[cols.length - 1], null);
    stroke(ctx, lock, edge, ew * 0.7);
  }
  shape(ctx, pts, lgrad(ctx, ...a, ...e, top ? [cols[0].replace(/^#(..)(..)(..)$/, (_, x, y, z) => `rgba(${parseInt(x, 16)},${parseInt(y, 16)},${parseInt(z, 16)},0)`), ...cols] : cols), null);
  const from = top ? 7 : 1;
  stroke(ctx, pts.slice(from, n), edge, ew);
  stroke(ctx, pts.slice(n, n * 2 - from), edge, ew);
  furFlow(ctx, pts, 30, 2.8, Math.atan2(e[1] - a[1], e[0] - a[0]), line, seed + 1, 0.32, 0.3);
}

// ---------- ヤリハシハチドリ（オス。ほそい 小えだに とまる。真横・左むき、くちばしは ななめ 上） ----------
// 資料の 数字: 全長 17〜23cm、くちばし 9〜11cm、くちばしを のぞいた 長さ 13〜14cm（しっぽ 5cm くらい）。
//   → くちばし ≧ あたま＋からだ（しっぽを のぞく）。ここでは くちばし 63・あたま＋からだ 61・しっぽ 27。
// とまる ときは おもい くちばしを 上へ むけて つりあいを とる（ここでは 40度）。からだは 立ちぎみ（65度）。
// くちばしと からだが 1本の まっすぐな 線に ならぶと やじるしや 矢に 見えるので、くびで はっきり 折る。
// ハチドリ（ノドアカ。花の 前を とぶ・つばさを あげる）とは すがたで、カワセミ（ずんぐり・くちばし 水平）とは 細い からだと 長い つばさで 分ける。
const SWORD_BODY = [
  { e: [-4, -8, 8.6, 7.6, 0.5] },
  { c: [-1.6, -4, 6.2, 5, 8, 9.4] },
  { e: [6, 13.4, 14, 11.8, 1.13] },
  { e: [13, 25, 12, 7.6, 1.1] },
  { c: [15, 29, 6, 21, 41, 3.4] },
];
const SWORD_BILL = -2.45; // くちばしの むき（ラジアン。左上へ 40度）
const swordbill = {
  group: 'hummingbird', level: 3, similar: ['kingfisher', 'quetzal', 'hoopoe'],
  box: [-60, -54, 42, 70],
  draw(ctx) {
    const edge = '#16301f';
    const green = ['#14603a', '#1b7644', '#23904c', '#3aac50', '#6cc456', '#a4d85c'];
    const line = 'rgba(8,50,28,0.3)';
    // 小えだ
    perch(ctx, -20, 39.6, 41, 36, 1.5, 1.1, 2301, { stops: ['#a48c6a', '#86704e', '#665238'] });
    // しっぽ（くろい どう色。先は ふたまた: 外の 羽ほど 長い）
    for (const [dx, a, l, col] of [[1.6, 1.0, 23, '#2c2a26'], [1, 1.05, 25.6, '#33302a'], [-1.6, 1.32, 27.6, '#26241f'], [-0.6, 1.26, 25, '#302d27'], [0.2, 1.18, 21, '#37342c']]) {
      overFeather(ctx, [19.4 + dx, 38], [19.4 + dx + Math.cos(a) * l, 38 + Math.sin(a) * l], 5.2, col, 'rgba(6,8,6,0.8)', { tip: 0.4, from: 1, fringe: 'rgba(126,116,76,0.55)', shaft: 'rgba(120,112,84,0.4)' });
    }
    // 小さな あし（むこう → てまえ）。おなかの 羽から 出て、ゆびで 小えだを にぎる
    for (const [hx, hy, x, y, col] of [[12, 28, 9.4, 37.4, '#332c2a'], [6.6, 27, 2.6, 37.8, '#443a36']]) {
      bentLeg(ctx, [hx, hy], [hx + 0.4, hy + 5.6], [x, y], 1.5, col, '#120e0c', { rings: 2, ew: 0.25 });
      toes(ctx, [[[x, y], [x + 2, y + 0.2], [x + 3, y + 2]], [[x, y], [x - 1.4, y - 0.1], [x - 2.2, y + 2.2]], [[x, y], [x - 2.4, y - 0.4], [x - 3.8, y + 1.7]]], 1.25, col, '#120e0c', { hook: [0.2, 1.3], ew: 0.22 });
    }
    // くちばし: ねもとから 先まで ほとんど まっすぐ（ほんの すこし 上へ そる）。小さい 絵でも きえない 太さに する。
    // かおの 羽の 中から なだらかに 出る ように ねもとを ふかく して、からだより 先に 描く
    const f = frame([-6, -10], [-6 + Math.cos(SWORD_BILL), -10 + Math.sin(SWORD_BILL)]);
    // v ＞ 0 が 上がわ（左むきなので じくの 右手がわ ＝ 上）
    const B = (list) => list.map(([u, v, k]) => (k ? [...f.at(u, v + (u / 68) ** 2 * 1.4), 1] : f.at(u, v + (u / 68) ** 2 * 1.4)));
    const upper = B([[0, 4.4], [5, 3.5], [10, 2.5], [16, 1.95], [30, 1.6], [50, 1.25], [68, 0.1, 1], [50, -0.25], [30, -0.3], [14, -0.35], [0, -0.4]]);
    const lower = B([[0, -0.4], [14, -0.35], [30, -0.3], [50, -0.25], [67.2, -0.05, 1], [50, -1.3], [30, -1.7], [16, -2.1], [10, -2.6], [5, -3.4], [0, -4.2]]);
    beak(ctx, upper, lower, '#2a2830', '#1d1c22', '#0a090d', { shine: B([[9, 1.4], [30, 0.85], [58, 0.55]]), ew: 0.3 });
    // 上下の くちばしの あわせめ（1本の 棒を くわえた ように 見せない）
    stroke(ctx, B([[4, -0.4], [14, -0.35], [30, -0.3], [52, -0.22]]), 'rgba(150,146,160,0.55)', 0.4);

    const body = bodyLine(SWORD_BODY);
    // 下地: おなかの こい はいいろ
    shape(ctx, body, lgrad(ctx, -6, 6, 20, 18, ['#4f5a50', '#59635a', '#4a544c']), null);
    within(ctx, body, () => {
      furFlow(ctx, [[2, 18], [12, 20], [20, 38], [12, 36], [4, 28]], 60, 2.4, 1.15, 'rgba(176,186,172,0.4)', 2302, 0.4);
      // せなか・くびの うしろ（ひかる みどり）
      tiles(ctx, [[-2, -18], [8, -14], [24, 10], [28, 44], [16, 46], [13, 20], [4, 4], [0, -4]], 3, 1.05, sheen(green, [[8, -1, 12], [18, 18, 14]], 2303), line, 2304, { w: 0.2, long: 1.25 });
      // むね〜わき（きらきらの エメラルド。せなかより あかるい）。下の ほうは 羽が まばらに なって おなかの はいいろへ
      tiles(ctx, [[-12, 2], [2, -1], [9, 8], [14, 24], [15, 34], [7, 31], [-2, 26], [-12, 14]], 2.7, 1.0, sheen(['#1f8a4a', '#28a052', '#3fba56', '#72d05c', '#b2e66a'], [[-1, 9, 12], [8, 24, 9]], 2305), line, 2306, { w: 0.2, long: 1.2 });
      furFlow(ctx, [[2, 22], [10, 24], [16, 40], [8, 34]], 34, 2.4, 1.1, 'rgba(64,160,84,0.55)', 2307, 0.4, 0.35);
      // のど（くろっぽい。胸へ 羽の 先で つながる）
      tiles(ctx, [[-14, -8], [-8, -4.6], [0, -2.4], [2, 3], [-5, 5.6], [-12, 1]], 2.4, 0.9, sheen(['#15211c', '#1a2c24', '#204032'], [[-3, 2, 7]], 2308), 'rgba(70,120,90,0.3)', 2309, { w: 0.18, long: 1.2 });
      // のどの 下の ふち: くろっぽい みどりの 羽が まばらに まじって、むねの みどりへ なだらかに かわる
      const rt = seeded(2318);
      for (let i = 0; i < 34; i++) {
        const t = rt();
        const d = rt() ** 1.5;
        const a = 0.9 + (rt() - 0.5) * 0.3;
        const [x, y] = [-11.6 + 14.4 * t + d * 1.6, 1.4 + 4 * Math.sin(PI * Math.min(1, t * 1.1)) * (1 - t * 0.7) + d * 6.4];
        shape(ctx, blade([x, y], [x + Math.cos(a) * 2.8, y + Math.sin(a) * 2.8], 2.1, { tip: 0.8, base: 0.9 }).pts, d < 0.25 ? 'rgba(28,62,46,0.85)' : d < 0.55 ? 'rgba(24,88,56,0.7)' : 'rgba(26,110,62,0.5)', null);
      }
      // あたま（どう色に ひかる）
      const cop = ['#5e3018', '#75401e', '#8f5224', '#ab6a2e', '#c98a44', '#e6b46c'];
      tiles(ctx, [[-16, -12], [-9, -20], [3, -20], [8, -11], [4, -4.6], [-3, -5], [-9, -6.4], [-14, -8]], 2.1, (x) => 0.3 + (x + 12) * 0.04, sheen(cop, [[-6, -13.6, 9], [2, -8, 7]], 2310), 'rgba(80,30,10,0.32)', 2311, { w: 0.18, long: 1.25 });
      // 羽の すじ（うろこの 線だけだと 魚に 見えた）
      furFlow(ctx, [[-14, -14], [-2, -18], [8, -8], [0, -4], [-14, -6]], 60, 1.6, (x) => 0.3 + (x + 12) * 0.04, 'rgba(255,214,150,0.35)', 2315, 0.4, 0.18);
      smudge(ctx, '255,226,170', [[-6.4, -13, 4.4, 0.5]]);
      smudge(ctx, '214,250,150', [[-0.6, 9.4, 5, 0.45]]);
      furFlow(ctx, [[-8, 0], [6, -10], [24, 14], [24, 40], [6, 26]], 130, 2, 1.05, 'rgba(206,248,160,0.3)', 2316, 0.4, 0.2);
      furFlow(ctx, [[-8, 0], [6, -10], [24, 14], [24, 40], [6, 26]], 90, 2, 1.05, 'rgba(6,50,26,0.35)', 2317, 0.4, 0.2);
    });
    volume(ctx, body, { dark: 0.13, wide: 3, light: 0.08 });
    edgeWhere(ctx, body, (x, y) => !(x < -9 && y < -8) && y < 38 && !(x > -9 && y < -8), edge, 0.42);
    edgeWhere(ctx, body, (x, y) => x > -9 && y < -7.4, '#5a2a14', 0.42);
    // くちばしの ねもとに かぶさる みじかい 羽（ほそい 毛さき。はばの ある 羽を ならべると かみきれを まいた ように 見えた）
    // ねもとの はしは ばらばらに して すけさせる（そろえると はけの ように 見えた）
    const r = seeded(2312);
    // くちばしの 上へ 長めに かぶせる（みじかいと、棒を くわえた・あとから さした ように 見えた）
    for (let i = 0; i < 64; i++) {
      const v = -3.4 + r() * 7;
      const u = 1 + r() * 3.4 - Math.abs(v) * 0.2;
      const l = 2.2 + r() * 2.8;
      const top = v > -0.9;
      stroke(ctx, [f.at(u, v), f.at(u + l * 0.6, v * 0.97), f.at(u + l, v * 0.8)], top ? ['rgba(132,74,36,0.85)', 'rgba(164,100,50,0.8)', 'rgba(104,56,28,0.85)'][i % 3] : 'rgba(40,46,38,0.7)', 0.3);
    }
    // 口の かど: あわせめが かおの 羽の 中を 目の 下まで つづく（くちばしが かおから はえて いる ことを 見せる）
    stroke(ctx, [f.at(7, -0.4), f.at(3.4, -0.7), f.at(-0.6, -1.6), f.at(-3.4, -3)], 'rgba(24,14,10,0.8)', 0.5);
    // つばさ（たたんだ。ほそ長い かまの 形で、先は しっぽの 先の すぐ 手前まで）。長い 羽から 描く。
    // つばさは かたから はじまる: 前の ふちに やわらかい かげ → すこし こい みどりの おおい羽 → その 下から はいいろの 長い 羽。
    // （からだと 同じ みどりだけだと 長い 羽が おなかの まんなかから とつぜん はじまり、ナイフを のせた ように 見えた）
    for (const [w, a] of [[5, 0.07], [3.6, 0.09], [2.2, 0.12]]) stroke(ctx, [[2.6, -1], [2.4, 4], [4.4, 10], [7.6, 16.4], [11.6, 23]], `rgba(4,40,22,${a})`, w);
    // せなかがわの 羽ほど みじかく、はばの ひろい ねもとから 先へ だんだん ほそく なる。ねもとは みどりがかる
    // （どの 羽も 同じ ところへ あつめると、かたから はいいろの ほそい 帯を ぶらさげた ように 見えた）
    for (let i = 7; i >= 0; i--) {
      const k = i / 7;
      const a = [6 + 7 * k, 9 + 2.4 * k];
      const b = [[32.6, 62.6], [32, 58], [31, 53.4], [29.8, 49], [28.8, 45], [27.8, 41.4], [26.8, 38], [25.6, 34.6]][i];
      const dark = i % 2 ? '#3d3a42' : '#46424a';
      overFeather(ctx, a, b, 4.8, lgrad(ctx, ...a, ...b, ['#1f5a3a', '#2c4a3c', dark, dark, '#3a363e']), 'rgba(14,12,18,0.8)', { tip: 0.2, bend: 2 - 1.8 * k, from: 1, fringe: 'rgba(150,150,160,0.42)', fringeW: 0.22, shaft: 'rgba(18,16,22,0.5)' });
    }
    // 大おおい羽 → かた。すこし こい みどりの 羽が 手くびを まるく つつむ
    const cov = ['#1b7442', '#208049', '#18693b'];
    for (let i = 6; i >= 0; i--) {
      const k = i / 6;
      overFeather(ctx, [4.4 + 5 * k, 4 - 1.4 * k], [9.8 + 8.6 * k, 20.4 + 2.4 * Math.sin(PI * k)], 3.2, cov[i % 3], 'rgba(4,36,20,0.65)', { tip: 0.7 });
    }
    const wr = seeded(2313);
    tiles(ctx, [[2.6, 0.6], [5, -3], [9.4, -2.4], [14.4, 5], [16.6, 14], [10, 15.4], [5, 12.4], [2.8, 6.6]], 2.6, 1.1, () => cov[Math.floor(wr() * 3)], 'rgba(96,190,110,0.32)', 2314, { w: 0.22, long: 1.25 });
    smudge(ctx, '150,226,120', [[8.4, 4, 4.4, 0.28]]);
    // 目と、その うしろの 小さな 白い 点（形は 羽の 小さな ふさ）
    birdEye(ctx, -6, -9.4, 1.9, { iris: '#1c120e' });
    // （大きく まっ白に すると、目の 光や 2つめの 目に 見えた。まわりを こい どう色に しずめ、うしろへ ながれる 小さな 羽を 3まい かさねる）
    smudge(ctx, '70,34,16', [[-1.4, -7.6, 3.4, 0.6]]);
    for (const [x, y, l, col] of [[-2.7, -8.5, 2.5, '#e9e0cd'], [-2.8, -7.5, 2.4, '#ded3bd'], [-3, -8, 3.2, '#f8f3e6']]) shape(ctx, blade([x, y], [x + l * 0.88, y + l * 0.48], 1.15, { tip: 0.4, base: 0.6 }).pts, col, 'rgba(90,50,26,0.5)', 0.16);
  },
};

// ---------- クマゲラ（オス。太い みきに たてに とまり、からだを そらして つつく まえ。真横・右むき） ----------
// 資料の 数字: 全長 46cm（しっぽ 17cm・たたんだ つばさ 24cm・くちばし 6cm・ふしょ 4cm）。1cm ≒ 2.8 で 描く。
//   → くちばし 18 ≒ あたま（くちばしの ねもと〜うなじ）20、つばさの 先は しっぽの 半分まで、からだの はばは 24（長さの 4ぶんの 1。ほっそり）。
// すがた: おなかは みきの すぐ そば、しっぽの 先は みきに おしつけ、じくは みきから 22度 はなれる。むねと みきの あいだは 上へ ひらく くさび。
//   前の 絵は むねから 長い はだかの あしが のびて、みきに 手を ついて 立つ 人に 見えた。ももは 黒い 羽で おなかに つけ、はいいろの ふしょだけを 短く 見せる。
// 光は 左上から: せなか・つばさの 上がわに 青みの ある はいいろの つや、おなかは くらい（ひっくりかえして 描くと 光も 逆に なるので、はじめから 右むきで 描く）。
// りんかくは 1本。くちばしの 上の つけねから、おでこ → うなじ → せなか → こし → おなか → むね → のど の じゅん
const BW_LINE = [
  [-9.6, -45.4], [-13.4, -46.8], [-18.4, -47.9], [-23.4, -48.4], [-27.6, -47.2], [-30.4, -44.8], [-31.5, -41.6], [-30, -38], [-28.5, -34.4], [-28, -30], [-28.4, -23.6],
  [-27.8, -15], [-25, -5], [-21.2, 6], [-17, 15.4], [-12.6, 23.4], [-7.6, 30.8], [-2.6, 37.4], [1.6, 43],
  [4.6, 38.4], [5.8, 31], [7, 23.6], [8.8, 16], [9.8, 8.6], [9.4, 1], [6.9, -7], [2.2, -14.6], [-2.8, -20.8], [-8, -26], [-12, -30.2], [-14.4, -33.6], [-14.6, -36.2], [-12.6, -38.4], [-9.6, -39.3], [-8.9, -42.4],
];
const BW_EYE = [-16.4, -43.5];
const BW_TRUNK = 12; // みきの 左の ふち
// 羽の むき（ラジアン）: かおは くちばしから うなじへ、くびで まがって、からだは しっぽへ
const bwFlow = (x, y) => {
  const t = Math.max(0, Math.min(1, (y + 48) / 20));
  const body = 1.2 - Math.max(-0.2, Math.min(0.28, (x + 10 - y * 0.34) * 0.02));
  return 2.9 * (1 - t) + body * t;
};
// 先の とがった 毛の ような 羽を ちらす: 1つの パスで いちどに ぬる ので 数百本でも 軽い。
// furFlow の 線は はしが まるく 同じ 太さで、大きく 見せると ペンの 線に 見えた。list = [x, y, 角度, 長さ, 太さ, まがり]
function hairs(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, a, l, w, k = 0] of list) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const p = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    const tip = p(l, k * l);
    ctx.moveTo(...p(0, -w * 0.2));
    ctx.bezierCurveTo(...p(l * 0.3, -w), ...p(l * 0.65, k * l * 0.4 - w * 0.6), ...tip);
    ctx.bezierCurveTo(...p(l * 0.65, k * l * 0.4 + w * 0.6), ...p(l * 0.3, w), ...p(0, w * 0.2));
  }
  ctx.fillStyle = color;
  ctx.fill();
}
// box = [x0, y0, x1, y1] の 中に 羽の むき dir で ちらした hairs の 並び
function hairField(box, count, len, dir, w, seed, spread = 0.3) {
  const r = seeded(seed);
  return Array.from({ length: count }, () => {
    const x = box[0] + r() * (box[2] - box[0]);
    const y = box[1] + r() * (box[3] - box[1]);
    return [x, y, dir(x, y) + (r() - 0.5) * spread, len * (0.6 + r() * 0.8), w * (0.6 + r() * 0.7), (r() - 0.5) * 0.25];
  });
}
// 太い みき（ブナ。クマゲラが すあなを ほる 木）: なめらかな はいいろの 皮に、よこの 細かい しわと 地衣（こけの なかま）。
// たての ふかい われめを びっしり 入れると、もようが 鳥より 目だった。右を まっすぐ 切ると 板に 見えたので、右の ふちまで 描いて かげを ふかく し、まるい みきに する
function beechTrunk(ctx, x0, x1, y0, y1, seed) {
  const r = seeded(seed);
  const n = 14;
  const wall = (x, p) => {
    const l = Array.from({ length: n + 1 }, (_, k) => [x + Math.sin(k * 1.1 + p) * 0.45 + (r() - 0.5) * 0.5, y0 + ((y1 - y0) * k) / n]);
    l[0].push(1);
    l[n].push(1);
    return l;
  };
  const left = wall(x0, 0.6);
  const right = wall(x1, 2.4);
  const pts = [...left, ...[...right].reverse()];
  shape(ctx, pts, lgrad(ctx, x0, 0, x1, 0, ['#bcb5a7', '#cfc9bc', '#d9d4c8', '#d4cec1', '#c8c1b3', '#b6aea0', '#9f9789', '#847b6e', '#70685c']), null);
  within(ctx, pts, () => {
    // 皮の 色むら（ふちの ない ぼかし）
    smudge(ctx, '240,238,228', Array.from({ length: 5 }, () => [x0 + r() * 20, y0 + r() * (y1 - y0), 5 + r() * 6, 0.34]));
    smudge(ctx, '104,98,84', Array.from({ length: 6 }, () => [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 4 + r() * 6, 0.16]));
    // 地衣: 大きさの ちがう 小さな つぶの あつまり（大きな 1まいの 丸だと すきとおった 紙を はった ように 見えた）
    const grains = [[], []];
    for (const [cx, cy, q] of [[40, 42, 5], [34, 50.4, 4], [17.6, 33, 3.4], [21.6, -47, 4], [42.4, -9, 3.6], [32, 12, 3]]) {
      for (let k = 0; k < 20; k++) {
        const a = r() * PI * 2;
        const d = Math.sqrt(r()) * q;
        const m = 0.25 + r() * 0.95 * (1.15 - d / q);
        grains[k % 2].push(ell(cx + Math.cos(a) * d * 0.7, cy + Math.sin(a) * d * 1.25, m * 0.8, m * (0.8 + r() * 0.5), 6, r() * 3));
      }
    }
    ['rgba(226,228,212,0.38)', 'rgba(142,150,128,0.3)'].forEach((c, k) => {
      ctx.beginPath();
      for (const g of grains[k]) trace(ctx, g, true);
      ctx.fillStyle = c;
      ctx.fill();
    });
    // よこの しわ: みきの まるみに そって まんなかが さがり、ふちに 近いほど みじかい
    const a = [];
    const b = [];
    for (let k = 0; k < 105; k++) {
      const t = r();
      const big = r() < 0.27;
      const l = (1.2 + r() * (big ? 5 : 3.4)) * (0.35 + 0.65 * Math.sin(PI * t));
      (big ? b : a).push([x0 + t * (x1 - x0) - l / 2, y0 + r() * (y1 - y0), 0.3 * (0.5 - t) + (r() - 0.5) * 0.12, l, big ? 0.34 : 0.2, -0.07 + (r() - 0.5) * 0.06]);
    }
    hairs(ctx, b.map(([x, y, ...q]) => [x + 0.2, y + 0.42, ...q]), 'rgba(255,252,242,0.5)');
    hairs(ctx, a, 'rgba(80,71,60,0.42)');
    hairs(ctx, b, 'rgba(70,60,49,0.6)');
    // ところどころの たての われ（長さも まがりも ばらばら）
    const cracks = [];
    for (let k = 0; k < 9; k++) {
      cracks.push([x0 + 3 + r() * (x1 - x0 - 4), y0 + r() * (y1 - y0 - 10), PI / 2 + (r() - 0.5) * 0.2, 3 + r() * 9, 0.4, (r() - 0.5) * 0.12]);
    }
    hairs(ctx, cracks, 'rgba(74,63,51,0.5)');
  });
  stroke(ctx, left, 'rgba(92,82,70,0.8)', 0.45);
  stroke(ctx, right, 'rgba(62,54,45,0.85)', 0.5);
  return pts;
}
// すあな: たてに 長い だ円。光は 左上から なので、右下の かべに 光が あたり 木の あつみが 見える。左上の ふちは 中へ かげる
function nestHole(ctx, cx, cy, rx, ry, seed) {
  const r = seeded(seed);
  const wob = Array.from({ length: 26 }, () => (r() - 0.5) * 0.9);
  const ring = (dx, dy, m, q = 1) => wob.map((w, i) => {
    const a = (i / 26) * PI * 2;
    return [cx + dx + Math.cos(a) * (rx + m + w * q), cy + dy + Math.sin(a) * (ry + m + w * q * 1.3)];
  });
  // 皮が ふちで もり上がる（木が きずを ふさごうと する）
  shape(ctx, ring(0.3, 0.6, 1.9, 0.6), 'rgba(84,74,60,0.22)', null);
  shape(ctx, ring(0, 0.3, 1.2, 0.8), 'rgba(96,82,64,0.42)', null);
  const lip = ring(0, 0, 0.5);
  shape(ctx, lip, lgrad(ctx, cx - rx, cy - ry, cx + rx * 0.7, cy + ry, ['#4a3824', '#6d5538', '#a98a5e', '#cfb083']), 'rgba(70,54,36,0.6)', 0.3);
  within(ctx, lip, () => {
    // かべは おくへ いくほど くらい
    shape(ctx, ring(-0.6, -0.9, -0.5, 0.5), 'rgba(84,58,32,0.6)', null);
    shape(ctx, ring(-1.1, -1.7, -0.9, 0.8), lgrad(ctx, cx - rx, cy - ry, cx + rx, cy + ry, ['#0b0805', '#0f0a06', '#170f09', '#2e1e12']), null);
    // くちばしで けずった あと: 長さも むきも ふぞろい（同じ 間で ならべると くだものの 切り口に 見えた）
    const chips = [[], []];
    for (let k = 0; k < 34; k++) {
      const a = -0.7 + r() * 3.3;
      const q = 0.86 + r() * 0.1;
      chips[k % 2].push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, a + (r() - 0.5) * 1.3, 0.7 + r() * 1.9, 0.2 + r() * 0.24, (r() - 0.5) * 0.3]);
    }
    hairs(ctx, chips[0], 'rgba(74,50,26,0.6)');
    hairs(ctx, chips[1], 'rgba(238,216,172,0.6)');
  });
}
// 羽 1まいの 色: lit 0 くらい 〜 1 あかるい。warm ＝ すこし 茶色（長い かざきり羽は せなかより 青みが 少ない）
const inkTone = (k, warm) => {
  const v = (x) => Math.round(x);
  return warm ? `rgb(${v(16 + 38 * k)},${v(15 + 37 * k)},${v(17 + 39 * k)})` : `rgb(${v(13 + 36 * k)},${v(14 + 40 * k)},${v(18 + 50 * k)})`;
};
// 羽 1まい（つばさ・しっぽの つけね）: 左上の ふちが 光を うけ、右へ くらく しずむ。ふちの 線は うすく（明るい 線だけで 羽を 分けると かわらの ように 見えた）
function inkFeather(ctx, a, b, w, lit, { tip = 0.6, bend = 0, rim = 0.5, shaft = 0.2, barbs = 0, from = 0, warm = false } = {}) {
  const B = blade(a, b, w, { tip, base: 1, bend });
  const m = B.f.at(B.f.L * 0.6, w * 0.5);
  const o = B.f.at(B.f.L * 0.6, -w * 0.5);
  shape(ctx, B.pts, lgrad(ctx, ...m, ...o, [inkTone(lit, warm), inkTone(lit * 0.62, warm), inkTone(lit * 0.2, warm)]), null);
  if (barbs) {
    const l = [];
    for (let u = B.f.L * 0.3; u < B.f.L * 0.95; u += barbs) {
      const t = u / B.f.L;
      const c0 = bend * Math.sin(PI * t); // 羽の まがりに あわせる
      const h = w * 0.42 * Math.min(1, (1 - t) * (2 + tip * 3)); // 先は 羽が ほそく なる ぶん みじかく（外へ はみ出さない）
      l.push([B.f.at(u, c0), B.f.at(u + h * 0.9, c0 + h)]);
    }
    strokeAll(ctx, l, `rgba(150,160,186,${0.05 + lit * 0.1})`, 0.17);
  }
  if (shaft) stroke(ctx, [B.f.at(B.f.L * 0.2, bend * 0.59), B.f.at(B.f.L * 0.55, bend * 0.99), B.f.at(B.f.L * 0.96, 0)], `rgba(150,158,180,${shaft * (0.4 + lit * 0.6)})`, 0.24);
  const end = B.f.at(B.f.L, 0);
  stroke(ctx, [...B.up.slice(from), end], 'rgba(4,4,7,0.7)', 0.4);
  stroke(ctx, [end, ...B.dn.slice(0, B.dn.length - from)], `rgba(140,150,176,${rim * (0.35 + lit * 0.65)})`, 0.34);
}
// しっぽの 羽 1まい: かたい じくの まま 先の 4ぶんの 1が 皮に そって まがる（まっすぐな ままだと 先が ふれて いる だけで、からだを ささえて 見えない）
function propFeather(ctx, line, w, lit) {
  const pts = ribbon(line, [w * 0.8, w, w, w * 0.94, w * 0.78, w * 0.42, 0.24], { n: 18 });
  shape(ctx, pts, lgrad(ctx, 2, 46, 8, 42.6, [inkTone(lit, true), inkTone(lit * 0.55, true), inkTone(lit * 0.15, true)]), null);
  const mid = resample(line, 26);
  const barb = [];
  for (let i = 9; i < 25; i++) {
    const f = frame(mid[i - 1], mid[i]);
    const h = w * 0.42 * Math.min(1, (25.4 - i) / 11);
    barb.push([f.at(0, 0), f.at(1.3, h)], [f.at(0, 0), f.at(1.3, -h)]);
  }
  strokeAll(ctx, barb, `rgba(150,156,178,${0.07 + lit * 0.12})`, 0.17);
  stroke(ctx, mid.slice(4), 'rgba(2,2,4,0.7)', 0.62);
  stroke(ctx, mid.slice(4).map(([x, y]) => [x - 0.12, y]), `rgba(158,164,186,${0.2 + lit * 0.5})`, 0.26);
  stroke(ctx, pts.slice(0, 18), `rgba(140,148,172,${0.12 + lit * 0.5})`, 0.3);
  stroke(ctx, pts.slice(17), 'rgba(3,3,6,0.8)', 0.4);
}
// せなかの こまかい 羽: 首に 近いほど 小さく、つばさへ 向かって 大きく なる。大きさ・間・ふちの こさを ばらばらに し、ふちは 一部の 羽の 先だけに つける
// （同じ 弧を ならべた ところ、魚の うろこに 見えた）
function mantle(ctx, W, seed, lit) {
  const r = seeded(seed);
  const rim = [[], [], []];
  const list = [];
  for (let u = 13.5, k = 0; u > -5; k++) {
    const s = 2.1 + (u + 7) * 0.075;
    for (let v = -7 + (k % 2) * s * 0.55; v < 9; v += s * (0.72 + r() * 0.36)) list.push([u + (r() - 0.5) * s * 0.9, v, s * (0.75 + r() * 0.5)]);
    u -= s * 0.62;
  }
  for (const [u, v, s] of list) {
    const p = W.at(u, v);
    const f = frame(p, W.at(u + 4, v + (r() - 0.5) * 1.5));
    const h = s * 0.52;
    const l = s * (1 + r() * 0.35);
    shape(ctx, [f.at(-s * 0.7, -h * 0.7), f.at(l * 0.35, -h), f.at(l * 0.84, -h * 0.6), f.at(l, 0), f.at(l * 0.84, h * 0.6), f.at(l * 0.35, h), f.at(-s * 0.7, h * 0.7)], lit(...p), null);
    const q = u < -4 ? 1 : r();
    if (q < 0.62) rim[Math.floor(q * 4.8)].push(q < 0.3 ? [f.at(l * 0.5, h * 0.95), f.at(l * 0.86, h * 0.55), f.at(l, 0)] : [f.at(l * 0.7, h * 0.8), f.at(l, 0), f.at(l * 0.8, -h * 0.66)]);
  }
  [0.12, 0.2, 0.3].forEach((a, i) => strokeAll(ctx, rim[i], `rgba(150,162,192,${a})`, 0.24));
}
// 足: みじかい ふしょ → ゆび（上へ 2本・よこへ 1本・下へ みじかい 1本）→ かぎに まがる つめ。toesAt = [ゆびの 点の 列, …]
function clawFoot(ctx, heel, foot, w, toesAt, col, dark) {
  const edge = '#2c2f34';
  // 皮に おちる かげ: すぐ 下は こく、はなれると うすく（足が 皮を つかんで いる ことが わかる）
  strokeAll(ctx, toesAt.map((l) => l.map(([x, y]) => [x + 1, y + 1.2])), 'rgba(52,44,36,0.16)', w * 1.3);
  strokeAll(ctx, toesAt.map((l) => l.map(([x, y]) => [x + 0.5, y + 0.6])), 'rgba(40,33,26,0.42)', w * 0.9);
  for (const l of toesAt) {
    const n = l.length;
    const f = frame(l[n - 2], l[n - 1]);
    const k = l.claw ?? 4.4;
    const s = l.side ?? 1;
    // つめ: ねもとは ふとく、弧を 描いて 先が 皮に ささる（ささった ところに 小さな くぼみの かげ）
    const end = f.at(f.L + k * 0.84, s * k * 0.36);
    shape(ctx, ell(end[0] + 0.1, end[1] + 0.12, 0.5, 0.34, 8, f.ang), 'rgba(44,35,26,0.55)', null);
    const nail = ribbon([f.at(f.L - 0.8, 0), f.at(f.L + k * 0.34, -s * k * 0.1), f.at(f.L + k * 0.68, s * k * 0.06), end], [w * 0.6, w * 0.56, w * 0.38, 0.1], { n: 12 });
    shape(ctx, nail, '#2a2723', '#131110', 0.18);
    stroke(ctx, [f.at(f.L + 0.3, -w * 0.14), f.at(f.L + k * 0.4, -s * k * 0.1 - w * 0.1)], 'rgba(190,186,180,0.55)', 0.22);
    // ゆび: ふしの ところが すこし ふくらむ。下がわは かげる
    const toe = ribbon(l, [w * 0.98, w * 0.76, w * 0.86, w * 0.68, w * 0.62], { n: 16 });
    shape(ctx, toe, lgrad(ctx, l[0][0], l[0][1] - w * 0.5, l[0][0] + w * 0.6, l[0][1] + w * 0.6, [col, col, dark]), edge, 0.28);
    const g = resample(l, 8);
    strokeAll(ctx, g.slice(1, 7).map((p, i) => {
      const q = frame(p, g[i + 2]);
      return [q.at(0, -w * 0.36), q.at(0.3, 0), q.at(0, w * 0.36)];
    }), 'rgba(38,42,48,0.4)', 0.19);
    stroke(ctx, g.slice(1, 7).map(([x, y]) => [x - w * 0.16, y - w * 0.12]), 'rgba(226,232,238,0.38)', w * 0.15);
  }
  const mid = [(heel[0] + foot[0]) / 2 + 0.3, (heel[1] + foot[1]) / 2 + 0.5];
  const sh = ribbon([heel, mid, foot], [w * 1.3, w * 1.05, w * 1.12], { n: 16 });
  shape(ctx, sh, lgrad(ctx, mid[0] - 1, mid[1] - w * 0.6, mid[0] + 1, mid[1] + w * 0.6, [col, col, dark]), edge, 0.32);
  const f = frame(heel, foot);
  const rings = [];
  for (let u = 1.6; u < f.L - 0.4; u += 1.7) rings.push([f.at(u, -w * 0.4), f.at(u + 0.4, 0), f.at(u, w * 0.4)]);
  strokeAll(ctx, rings, 'rgba(38,42,48,0.42)', 0.22);
  stroke(ctx, [f.at(0.8, -w * 0.22), f.at(f.L, -w * 0.2)], 'rgba(226,232,238,0.42)', w * 0.18);
  // ゆびの つけね: ふしょと ゆびの さかいの 線を けす
  disc(ctx, foot[0] + 0.1, foot[1] - 0.1, w * 0.46, col);
}
const blackWoodpecker = {
  group: 'woodpecker', level: 2, similar: ['woodpecker', 'japaneseGreenWoodpecker', 'crow'],
  box: [-34, -56, 47, 63],
  draw(ctx) {
    const T = BW_TRUNK;
    const edge = '#060609';
    const trunk = beechTrunk(ctx, T, 46.6, -56, 63, 2320);
    nestHole(ctx, 32.4, -34.6, 7.4, 12.4, 2332);
    // 鳥の かげが みきに おちる（光は 左上から なので 右下へ ずれる。鳥と 木が 同じ 場所に いる ことが わかる）
    within(ctx, trunk, () => {
      const cast = [[10.6, -18], [13, -4], [14, 10], [12.6, 24], [11.8, 36], [13.6, 48], [14.8, 60]];
      // うすい 形を 何まいも かさねて ふちを ぼかす（4まいだと だんが 見えた）
      for (let w = 3; w < 16; w += 2) shape(ctx, ribbon(cast, [w * 0.3, w * 0.85, w, w * 0.75, w * 0.4, w * 0.45, w * 0.4], { n: 14 }), 'rgba(58,49,40,0.066)', null);
    });

    // しっぽ: かたく とがる 羽。むこうの（みきに 近い）ものから。まんなかの 羽が いちばん 長く かたい。先の ほうは 皮に そって ねる
    for (const [line, w, lit] of [
      [[[3, 24], [7.4, 35], [11.6, 42.6], [14.8, 48.6]], 3.8, 0.1],
      [[[1.4, 24], [6, 36], [11, 45], [14, 50], [15.6, 53.4]], 4.2, 0.2],
      [[[-0.8, 24], [4.4, 37], [10, 47.4], [13.5, 53.6], [14.9, 57.8]], 4.6, 0.32],
      [[[-4.6, 25], [1, 37.4], [7.6, 48.4], [11.7, 54.8], [13, 60]], 5.6, 0.55],
    ]) propFeather(ctx, line, w, lit);

    // むこうの 足（上。むねの 高さ）。みきの むこうがわへ まわる ので、ゆびは 3本だけ 見える
    clawFoot(ctx, [7, -7], [12.6, -11.6], 1.9, [
      Object.assign([[12.6, -11.6], [13.9, -10.6], [15, -8.8]], { claw: 2.1 }),
      Object.assign([[12.6, -11.6], [15.7, -13], [18.2, -14.6]], { claw: 2.9 }),
      Object.assign([[12.6, -11.6], [13.2, -15], [14.5, -18.4]], { claw: 3.1 }),
    ], '#7d838a', '#565b62');
    // むこうの もも: おなかから ふくらみ、羽が ふしょの 上に かぶさる
    const farT = ribbon([[-5, -9.4], [1.6, -8.8], [9, -7]], [12, 10, 4], { n: 14 });
    shape(ctx, farT, '#0f1014', null);
    const fq = seeded(2339);
    const farH = (n, w, l) => Array.from({ length: n }, () => {
      const t = fq();
      return [4 + t * 2.6 + fq() * 1.4, -12.4 + t * 5 + fq() * 3.4, 0.62 - fq() * 0.5, l * (0.7 + fq() * 0.6), w, 0.05];
    });
    hairs(ctx, farH(26, 0.46, 3.3), '#101116');
    hairs(ctx, farH(14, 0.16, 2.6), 'rgba(140,150,178,0.3)');

    // くちばし: まっすぐな のみ。みねも 下の ふちも まっすぐ、先は たてに 切れる。ねもとは 顔の 羽の おくから 出る
    const upper = [[-15, -46.5, 1], [5.9, -42.6, 1], [6.9, -41.9, 1], [-4, -42.2], [-15, -42.5, 1]];
    const lower = [[-15, -42.5, 1], [-4, -42.2], [6.7, -41.8, 1], [5.4, -41.2, 1], [-15, -38.5, 1]];
    beak(ctx, upper, lower, lgrad(ctx, -11, 0, 6.8, 0, ['#e9e3cf', '#f0e9d0', '#e8dfc3', '#cdc6ae', '#6c6b6a', '#2a2b30']), lgrad(ctx, -11, 0, 6.5, 0, ['#d3cbb0', '#d9cfae', '#cbc09e', '#aca48c', '#5a5957', '#25262a']), 'rgba(66,62,54,0.9)', { ew: 0.3 });
    within(ctx, upper, () => {
      // みねは 青みの ある はいいろ
      stroke(ctx, [[-12, -46], [-3, -44.3], [6.4, -42.5]], 'rgba(72,79,90,0.42)', 1.7);
      stroke(ctx, [[-12, -46], [-3, -44.3], [6.4, -42.5]], 'rgba(56,61,70,0.6)', 0.8);
      stroke(ctx, [[-10, -44.1], [-3, -43.4], [2.4, -42.8]], 'rgba(255,253,242,0.7)', 0.5);
    });
    within(ctx, lower, () => stroke(ctx, [[-12, -39.2], [-3, -40.4], [5, -41.5]], 'rgba(92,82,60,0.35)', 0.9));

    // からだ: すみ色。せなかがわが 光を うけ、おなかは くらい
    shape(ctx, BW_LINE, lgrad(ctx, -26, -8, 6, 6, ['#2b2e36', '#1d1f25', '#131419', '#0b0b0f', '#101014']), null);
    within(ctx, BW_LINE, () => {
      const r = seeded(2321);
      const cols = ['#101115', '#121317', '#15161b', '#17191e', '#1a1c22', '#1e2027', '#22242c', '#262932', '#2a2d37'];
      const lit = sheen(cols, [[-7, -20, 12], [2, 4, 9]], 2322);
      // つばさで かくれる ところには 描かない（描く 時間を むだに しない ため）
      const bare = ([x, y]) => y < -15 || x > -17 + (y + 15) * 0.42;
      // むねから わき: ふちの ほとんど 見えない 羽。くびから 上は 羽が こまかいので 毛の ような 線だけに する
      tiles(ctx, [[-14, -22], [-5, -24], [6, -12], [12, 6], [4, 30], [-4, 28], [-6, 8], [-15, -14]], 3.8, bwFlow, lit, 'rgba(138,148,174,0.1)', 2323, { w: 0.24, long: 1.5, jitter: 0.8 });
      hairs(ctx, hairField([-32, -32, 11, 34], 190, 3.4, bwFlow, 0.2, 2324).filter(bare), 'rgba(150,160,188,0.24)');
      hairs(ctx, hairField([-32, -32, 11, 34], 160, 3.6, bwFlow, 0.28, 2325).filter(bare), 'rgba(2,2,5,0.5)');
      hairs(ctx, hairField([-32, -48, -8, -22], 230, 2.6, bwFlow, 0.16, 2336), 'rgba(150,160,190,0.28)');
      hairs(ctx, hairField([-32, -48, -8, -22], 190, 2.8, bwFlow, 0.22, 2337), 'rgba(2,2,5,0.5)');
      smudge(ctx, '120,134,170', [[-21, -36, 7, 0.16], [-8, -21, 8, 0.15], [-24, -27, 8, 0.16]]);
      smudge(ctx, '0,0,2', [[8, 12, 11, 0.45], [-12.6, -35, 5, 0.45], [4, 32, 8, 0.4]]);
      // みきに はねかえった 光が むねの ふちに うすく あたる
      stroke(ctx, [[-6, -24.4], [1.4, -15.8], [6.2, -8]], 'rgba(196,184,162,0.16)', 1.5);

      // まっかな ぼうし: くちばしの ねもと → 目の すぐ 上 → うなじ
      const cap = [[-8, -46], [-8, -53], [-24, -54], [-34, -46], [-33, -38.8], [-30, -39], [-27, -40.4], [-23.6, -42.6], [-20, -44.8], [-16.4, -45.7], [-13, -45], [-8, -44]];
      shape(ctx, cap, lgrad(ctx, -21, -51, -19, -40, ['#ea3c3e', '#d8262d', '#bf151d', '#930b12']), null);
      const flowC = (x) => 3.1 - Math.max(0, -x - 16) * 0.055;
      // 下の ふちは 細かく みじかい 羽の 先で おわる
      const hem = [[], []];
      for (const [x, y] of resample([[-11.4, -44.6], [-14, -45.2], [-16.4, -45.7], [-20, -44.8], [-23.6, -42.6], [-27, -40.4], [-31, -38.8]], 80)) {
        hem[r() < 0.6 ? 0 : 1].push([x + 0.8, y - 0.8, flowC(x) - 0.2 + (r() - 0.5) * 0.3, 1.4 + r() * 1.5, 0.3, 0]);
      }
      hairs(ctx, hem[0], '#c31b22');
      hairs(ctx, hem[1], '#a1121a');
      const capBox = [-32, -50, -9, -38];
      within(ctx, cap, () => {
        hairs(ctx, hairField(capBox, 160, 2.8, flowC, 0.2, 2327, 0.2), 'rgba(96,2,8,0.45)');
        hairs(ctx, hairField(capBox, 140, 2.6, flowC, 0.14, 2326, 0.2), 'rgba(255,150,130,0.5)');
        smudge(ctx, '255,176,150', [[-21, -47.4, 5.4, 0.26]]); // 頭の まるみに あたる 光
      });
    });
    // ふちの かげは うすく（黒い からだに こい ふちを つけると かげえに なる）
    volume(ctx, BW_LINE, { dark: 0.16, wide: 2.4, light: 0.04 });
    // うなじの すこし さかだった 赤い 羽: りんかくの 外へ みじかく 出る（ねもとは ぼうしの 中に かくれる）。頭の 上は なめらかな ままに する
    const nr = seeded(2338);
    const ruff = [[], [], []];
    for (let i = 0; i < 34; i++) {
      const t = nr();
      const [x, y] = [-27.8 - 2.9 * Math.sin(PI * (0.1 + t * 0.68)), -45.6 + t * 6.8];
      ruff[i % 3].push([x + 1, y - 0.4, 2.6 - t * 0.5 + (nr() - 0.5) * 0.16, 1.5 + 2.2 * Math.sin(PI * (0.02 + t * 0.7)) * (0.7 + nr() * 0.4), 0.36, 0.05]);
    }
    hairs(ctx, ruff[0], '#a5121a');
    hairs(ctx, ruff[1], '#bd181f');
    hairs(ctx, ruff[2], '#d3272d');
    edgeWhere(ctx, BW_LINE, (x, y) => y < 34 && y > -42 && !(x > -11 && y < -38) && !(x < -20 && y < -38), edge, 0.34);
    edgeWhere(ctx, BW_LINE, (x, y) => y < -45 && x < -12, '#8c0d14', 0.2);

    // くちばしの ねもと: 鼻の あなを かくす こまかい 羽が、くちばしに そって 前へ のびる（まっすぐな さかいだと はりつけた ように 見えた）
    const br = seeded(2335);
    const tuft = [[], [], []];
    for (let i = 0; i < 120; i++) {
      const t = br();
      const y = -45.6 + t * 6.2;
      const red = y < -44.5;
      const far = 1.3 + 1.7 * Math.sin(PI * Math.min(1, t * 1.25)) ** 2; // 鼻の あたりが いちばん 前へ
      tuft[red ? 2 : i % 2].push([-11.6 + br() * 1.7, y, (y + 42.2) * -0.055 + (br() - 0.5) * 0.14, (red ? 1.9 : far) * (0.6 + br() * 0.7), 0.16, 0]);
    }
    hairs(ctx, tuft[0], '#1a1c21');
    hairs(ctx, tuft[1], '#2c2f37');
    hairs(ctx, tuft[2], '#b8181f');

    // しっぽの つけねを おおう 長い 羽（からだの おわりを まるく 切らず、しっぽへ つづける）
    for (const [x0, y0, x1, y1, l] of [[2.6, 25, 8.6, 41, 0.08], [-0.6, 26, 7.4, 45, 0.14], [-4.8, 24, 5, 46.4, 0.26], [-9.4, 22, 1, 40.6, 0.42]]) {
      inkFeather(ctx, [x0, y0], [x1, y1], 4.8, l, { tip: 0.24, rim: 0.26, shaft: 0.15, barbs: 1.5, from: 3 });
    }

    // つばさ（せなかに そって たたむ。長い 羽の 先は しっぽの 半分まで）
    const W = frame([-21.5, -22], [3.2, 41]);
    const A = (u, v) => W.at(u * W.L, v);
    const wr = seeded(2341);
    const j = (k) => (wr() - 0.5) * k;
    // v は − が みきの がわ（前）、＋ が せなかの がわ
    for (let i = 0; i < 6; i++) { // 初列かざきり: 長い ものから。先は だんに なって 1つの とがりに あつまる
      const k = i / 5;
      inkFeather(ctx, A(0.42, -1.6 + 2.8 * k), A(1 - 0.27 * k ** 1.25, 0.2 + 2.9 * k), 4.2, 0.18 + 0.36 * k, { tip: 0.2, rim: 0.62, shaft: 0.25, barbs: 1.5, warm: true });
    }
    for (let i = 0; i < 6; i++) { // 次列かざきり: 前の ふちに ならぶ
      const k = i / 5;
      inkFeather(ctx, A(0.24, -5.6 + 6 * k), A(0.66 + 0.09 * k + j(0.03), -4.8 + 6 * k), 4.3, 0.14 + 0.3 * k, { tip: 0.6, rim: 0.42, barbs: 1.5, warm: true });
    }
    for (let i = 2; i >= 0; i--) { // 三列かざきり: せなかの がわ
      const k = i / 2;
      inkFeather(ctx, A(0.24, 2.6 + 2.6 * k), A(0.7 - 0.1 * k, 3.2 + 2.5 * k), 6, 0.52 + 0.24 * k, { tip: 0.7, rim: 0.5, barbs: 1.5 });
    }
    // おおい羽: れつの 先を ななめに し、1まいずつ 長さを かえる（そろえると つばさを よこぎる 帯に 見えた）
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      inkFeather(ctx, A(0.15, -6 + 12.8 * k), A(0.47 - 0.1 * k + j(0.045), -6 + 13 * k + j(0.5)), 3.4 + j(0.6), 0.14 + 0.5 * k + j(0.1), { tip: 0.75, rim: 0.4, shaft: 0.22 });
    }
    for (let i = 0; i < 8; i++) {
      const k = i / 7;
      inkFeather(ctx, A(0.06, -5.8 + 12.4 * k), A(0.31 - 0.07 * k + j(0.05), -6.2 + 13 * k + j(0.7)), 3.2 + j(0.8), 0.18 + 0.5 * k + j(0.12), { tip: 0.85, rim: 0.32, shaft: 0.14 });
    }
    within(ctx, BW_LINE, () => {
      mantle(ctx, W, 2329, sheen(['#17191e', '#1a1c22', '#1e2027', '#22252d', '#272a34', '#2c303b', '#313642', '#363c4a'], [[-24, -17, 13], [-20, -36, 22]], 2328));
      // 羽の さきの こまかい みだれ（せなかと くびの さかいを とかす）
      hairs(ctx, hairField([-30, -31, -11, -8], 120, 3, () => W.ang, 0.18, 2342), 'rgba(158,170,200,0.26)');
      hairs(ctx, hairField([-30, -31, -11, -8], 110, 3, () => W.ang, 0.26, 2343), 'rgba(4,4,8,0.42)');
      // つばさの 上の ひろい つや: 左上の 光が せなかの まるみに あたり、1本の やわらかい 帯に なる
      for (const [w, a] of [[7.5, 0.05], [5, 0.055], [2.8, 0.06]]) shape(ctx, ribbon([A(-0.06, 3.4), A(0.2, 4), A(0.46, 3.8), A(0.72, 2.6)], [w * 0.5, w, w * 0.85, 0.3], { n: 14 }), `rgba(150,172,220,${a})`, null);
      smudge(ctx, '158,178,222', [[-22.6, -14, 10, 0.16], [-15, 5, 8, 0.1]]);
    });

    // てまえの 足（下）: 黒い ももの 羽を おなかに つけ、ふしょは みじかく
    const foot = [14.6, 7];
    clawFoot(ctx, [9.2, 12.2], foot, 2.3, [
      Object.assign([foot, [15.6, 9.2], [15.5, 11.6]], { claw: 2.6 }),
      Object.assign([foot, [18, 6.2], [21, 7.2]], { claw: 3.2 }),
      Object.assign([foot, [17.4, 3.4], [19.4, -0.2]], { claw: 3.4 }),
      Object.assign([foot, [15.4, 2.6], [15.7, -2]], { claw: 3.4 }),
    ], '#969ca3', '#646a72');
    // もも: おなかから まるく ふくらみ、先の 羽が ふしょの 上に ばらばらに かぶさる（まっすぐな 棒が おなかから 出て 見えない ように）
    const th = [[-4.4, 2.4], [2.6, 9], [10.4, 11.6]];
    shape(ctx, ribbon(th, [12, 11.4, 6], { n: 16 }), lgrad(ctx, -5, 1, 5, 16, ['rgba(22,23,29,0)', '#1d1f27', '#0f1014']), null);
    smudge(ctx, '130,144,180', [[3.6, 6.4, 5.4, 0.2]]);
    const tf = (x) => 1 - (x + 4) * 0.045;
    const tq = seeded(2330);
    const along = (n, w, l) => resample(th, n).flatMap(([x, y], i) => [-1, -0.55, -0.1, 0.35, 0.8].map((v) => {
      const h = 5.4 - (i * 3) / n;
      return [x - v * h * 0.5 + (tq() - 0.5), y + v * h * 0.76 + (tq() - 0.5), tf(x) - v * 0.22 + (tq() - 0.5) * 0.3, l * (0.7 + tq() * 0.6), w, -0.05];
    }));
    hairs(ctx, along(12, 0.4, 2.8), '#111217');
    hairs(ctx, along(11, 0.16, 2.6), 'rgba(140,150,178,0.27)');
    hairs(ctx, along(9, 0.24, 2.6), 'rgba(0,0,2,0.45)');

    // 目: 黄色がかった 白に 小さな ひとみ。まぶたの 黒い 皮は 前と 後ろが すこし とがり、上は まゆの かげに なる（まんまるの 輪だけだと びっくりした 目に 見えた）
    const [ex, ey] = BW_EYE;
    shape(ctx, [[ex + 2.35, ey + 0.4], [ex + 1.05, ey - 1.45], [ex - 0.7, ey - 1.62], [ex - 1.95, ey - 0.1], [ex - 0.95, ey + 1.55], [ex + 0.9, ey + 1.48]], '#08080b', null);
    disc(ctx, ex, ey, 1.42, lgrad(ctx, 0, ey - 1.4, 0, ey + 1.4, ['#b9b08c', '#ece4c2', '#f6f0d6', '#f3ecce']));
    disc(ctx, ex + 0.08, ey, 0.68, '#050506');
    stroke(ctx, [[ex - 1.35, ey - 0.75], [ex - 0.5, ey - 1.38], [ex + 0.6, ey - 1.36], [ex + 1.4, ey - 0.6]], '#08080b', 0.5);
    disc(ctx, ex - 0.4, ey - 0.45, 0.26, 'rgba(255,255,255,0.92)');
  },
};

// ---------- ガマグチヨタカ（オーストラリアガマグチヨタカ。はいいろの 型。はだかの えだに とまる。からだは 左むき、あたまは ほぼ 真横） ----------
// 資料の 数字: 全長 34〜53cm、つばさ 25〜29cm、しっぽ 18〜23cm、くちばしの 長さ 3〜5cm・口の はば 4.4〜6cm（長さより はばが 広い）、ふしょ 3cm（とても みじかい）。
// フクロウに 見せない ため: 顔の まるい わ（顔盤）・耳の 羽・大きな つめを 描かない。正面を むかせず、真横から 太い かぎの くちばしと
//   その 上の ひげの ような 羽を りんかくの 外へ 出す。あたまは 平たく 大きく、くびは ない。しっぽは えだの 下へ 長く たれる。
// ワライカワセミ（くちばしが 長い 短剣）とは、みじかく ふかい くちばしと ずんぐりした からだで 分ける
const FROG_GREY = ['#a6a298', '#b4b0a6', '#989389', '#beb9ae', '#a89c8c'];
// ふちの ない 羽を かわらの ように しきつめる。同じ 色の 羽は 1つの パスに まとめて 1回で ぬる（1まいずつ ぬると、からだ ぜんぶで 300回に なって 重い）
function flatTiles(ctx, pts, step, dir, cols, seed, long) {
  const r = seeded(seed);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c;
    }
    return c;
  };
  const lots = cols.map(() => []);
  const h = step * 0.5;
  const l = step * 0.62 * long;
  let row = 0;
  for (let y = Math.min(...ys) - step; y < Math.max(...ys) + step; y += step * 0.6) {
    const off = (row++ % 2) * step * 0.42;
    for (let x = Math.min(...xs) - step + off; x < Math.max(...xs) + step; x += step * 0.84) {
      const cx = x + (r() - 0.5) * step * 0.25;
      const cy = y + (r() - 0.5) * step * 0.25;
      if (!inside(cx, cy)) continue;
      const a = typeof dir === 'function' ? dir(cx, cy) : dir;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const P = (u, v) => [cx + c * u - s * v, cy + s * u + c * v];
      lots[Math.floor(r() * cols.length)].push([P(-l * 0.7, -h * 0.7), P(l * 0.4, -h), P(l, 0), P(l * 0.4, h), P(-l * 0.7, h * 0.7)]);
    }
  }
  lots.forEach((list, i) => {
    ctx.beginPath();
    for (const q of list) trace(ctx, q);
    ctx.fillStyle = cols[i];
    ctx.fill();
  });
}
// 木の かわの ような もよう: はいいろの 羽 1まいずつに、くろい じくの すじ（長さ・太さ ふぞろい）と、よこの 細い なみ線・白い まだらを のせる
function barkFeathers(ctx, pts, dir, step, seed, { core = 1, pale = 1, n = 60, len = 6, cols = FROG_GREY } = {}) {
  const r = seeded(seed);
  flatTiles(ctx, pts, step, dir, cols, seed + 1, 1.5);
  scales(ctx, pts, step, dir, 'rgba(240,236,226,0.2)', seed + 5, { w: 0.3 }); // 羽の ふちは 1つの パスで まとめて ひく（1まいずつ ひくと 重い）
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const at = typeof dir === 'function' ? dir : () => dir;
  within(ctx, pts, () => {
    furFlow(ctx, pts, Math.round(n * 1.4), 1.8, (x, y) => at(x, y) + 1.5, 'rgba(70,64,56,0.42)', seed + 2, 0.5, 0.28);
    furFlow(ctx, pts, Math.round(n * 0.8 * pale), 2.2, at, 'rgba(250,247,238,0.7)', seed + 3, 0.7, 0.55);
    furFlow(ctx, pts, Math.round(n * 0.4), 2.4, at, 'rgba(150,98,60,0.5)', seed + 4, 0.5, 0.6);
    // くろい すじは 1つの パスに まとめて ぬる
    ctx.beginPath();
    for (let i = 0; i < n * core; i++) {
      const x = x0 + r() * (x1 - x0);
      const y = y0 + r() * (y1 - y0);
      const a = at(x, y) + (r() - 0.5) * 0.24;
      const l = len * (0.5 + r() * 0.8);
      const f = frame([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]);
      const w = 0.3 + r() * 0.5;
      trace(ctx, [f.at(0, 0), f.at(l * 0.5, -w), [...f.at(l, 0), 1], f.at(l * 0.5, w)], true);
    }
    ctx.fillStyle = 'rgba(34,30,26,0.8)';
    ctx.fill();
  });
}
// ガマグチヨタカの 1まいめの 部品 --------
// 長さの 比（資料 34〜53cm・しっぽは 全長の 3〜4わり。あたまの てっぺん → しっぽの 先を 122 と する）:
//   あたま（ふかさ 31・くちばしを のぞく 長さ 36）／あたま＋からだ 84 → 3ぶんの 1。くちばしの 出る ぶん 19 ＝ あたまの 半分。
//   かたの はば 46 ＞ あたま 36 ＞ しっぽの つけね 15。しっぽ 43、つばさの 先は しっぽの まんなかを こえる。じくは 60度。
// りんかくは 1本: くちばしの つけね → たいらな てっぺん → うなじ → かた → せなか → しっぽの つけね → おなか → むね → のど
// （まるい 部品を とけあわせて 作ると 首の ない ふくろに 見え、かたの 角が 出なかったので、ここだけは 点を じかに おく。
//   うなじは ほんの すこし くぼませる。くぼみが ないと、あたまから せなかまで 1つの まるい 山に 見えた）
const FROG_LINE = [
  [-26, -42.8], [-22.8, -46.8], [-17, -49.4], [-8.6, -50.8], [0, -51], [7.4, -49.6], [12.8, -46], [16.2, -40.4], [18.4, -34.6], [21.8, -28], [25.4, -18.8], [28, -8], [29.8, 3], [30.6, 13], [30.6, 23],
  [24, 29], [15.4, 26.4], [8.6, 24.4], [1.4, 23], [-5.6, 20.2], [-11.4, 15], [-16.8, 7.6], [-21, -1.4], [-23.8, -9.4], [-25.4, -14], [-26.6, -16], [-28, -17.8], [-23.6, -23], [-20.6, -31], [-22.4, -37.6],
];
// 羽の むき: おでこでは うしろへ ねて、うなじ・のどから 下は からだの じく（60度）へ なだらかに かわる。
// 前と うしろの ふちでは りんかくに そわせる（どこも 同じ むきだと、ふちの 羽が 外へ つきささり、からだが 平らな 板に 見えた）
const frogFlow = (x, y) => {
  const top = Math.max(0, Math.min(1, (y + 52 - Math.max(0, x + 4) * 0.5) / 30));
  const k = Math.max(-1, Math.min(1, (x - 2 - (y + 10) * 0.28) / (27 - (y + 10) * 0.2)));
  const body = 1.08 + (k < 0 ? -k * (0.12 - Math.max(0, y + 6) * 0.018) : k * 0.36);
  return 0.12 + (body - 0.12) * top;
};
// 同じ 色の 形を 1つの パスに まとめて ぬる（1まいずつ ぬると 重い）
function fillAll(ctx, list, color) {
  if (!list.length) return;
  ctx.beginPath();
  for (const q of list) trace(ctx, q);
  ctx.fillStyle = color;
  ctx.fill();
}
// はいいろの 木の かわもよう（1まいめ 用）: 先の とがった やわらかい 羽を かさね、羽ごとに 細い なみ線（よこ）と ほそい くろい じくの すじ（たて）を のせる。
// 形で 切りぬかず（clip は 重い うえ、ふちが まっすぐ 切れて 布を はった ように 見えた）、ねもとも 先も 中に ある 羽だけを まるごと 描く。
// 同じ 色は 1つの パスに まとめる。羽の ふちは かかない（かくと 魚の うろこに 見えた）。skip = あとで つばさに かくれる ところ（描かない ぶん 軽い）
function barkCoat(ctx, pts, dir, seed, { step = 4, cols, line = 0.5, len = 6, lw = 0.42, wave = 1, waveCol = 'rgba(58,51,44,0.32)', paleCol = 'rgba(250,247,240,0.42)', ink = 'rgba(30,26,22,0.82)', skip = null } = {}) {
  const r = seeded(seed);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const lots = cols.map(() => []);
  const dark = [];
  const pale = [];
  const cores = [];
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c;
    }
    return c;
  };
  let row = 0;
  for (let y = y0 - step; y < y1 + step; y += step * 0.72) {
    const off = (row++ % 2) * step * 0.5;
    for (let x = x0 - step + off; x < x1 + step; x += step) {
      const cx = x + (r() - 0.5) * step * 0.7;
      const cy = y + (r() - 0.5) * step * 0.6;
      if (!inside(cx, cy) || (skip && skip(cx, cy))) continue;
      const a = dir(cx, cy) + (r() - 0.5) * 0.2;
      const l = step * (1.5 + r() * 0.7);
      const h = step * 0.46;
      if (!inside(cx + Math.cos(a) * l, cy + Math.sin(a) * l)) continue;
      const f = frame([cx, cy], [cx + Math.cos(a) * l, cy + Math.sin(a) * l]);
      lots[Math.floor(r() * cols.length)].push([[...f.at(-l * 0.3, 0), 1], f.at(l * 0.4, -h), [...f.at(l, 0), 1], f.at(l * 0.4, h)]);
      for (let k = 0; k < 3; k++) if (r() < 0.6 * wave) {
        const u = l * (0.08 + 0.3 * k + r() * 0.16);
        const q = h * (0.4 + r() * 0.4);
        (r() < 0.62 ? dark : pale).push([f.at(u + (r() - 0.5) * 0.9, -q), f.at(u + 0.2, 0), f.at(u + (r() - 0.5) * 0.9, q * (0.3 + r() * 0.7))]);
      }
      const m = len * (0.35 + r() * 0.95);
      if (r() < line && inside(cx + Math.cos(a) * m, cy + Math.sin(a) * m)) {
        const w = lw * (0.4 + r() * r() * 1.3); // ほとんどは ほそく、ところどころだけ 太い（同じ 太さだと 雨の もように 見えた）
        const b = (r() - 0.5) * 0.5;
        cores.push([[...f.at(0, 0), 1], f.at(m * 0.55, b - w), [...f.at(m, 0), 1], f.at(m * 0.55, b + w)]);
      }
    }
  }
  lots.forEach((list, i) => fillAll(ctx, list, cols[i]));
  strokeAll(ctx, dark, waveCol, 0.26);
  strokeAll(ctx, pale, paleCol, 0.28);
  fillAll(ctx, cores, ink);
}
const frogmouth = {
  group: 'frogmouth', level: 2, similar: ['owl', 'kookaburra', 'fishOwl'],
  box: [-48, -57, 50, 62],
  draw(ctx) {
    // えだ（はだかの かれえだ。すこし うねり、ふしが あり、左は おれて ささくれる。まっすぐな 棒だと おもちゃの とまり木に 見えた）
    const bough = [[-44.6, 25.8, 1], [-38, 26.4], [-30, 25], [-24.6, 23.2], [-21, 20.8, 1], [-17.8, 21.6, 1], [-18, 25.2], [-9, 24.4], [-2, 22.6], [8, 22.8], [18, 25], [32, 23.8], [40, 23.4], [48.6, 20.6, 1], [47.4, 23, 1], [49, 24, 1], [40, 28.2], [31, 29.8], [18, 33], [5, 33.6], [-8, 34.8], [-20, 34], [-31, 35], [-40, 33.4], [-46.4, 34.4, 1], [-43.8, 31.6, 1], [-46.8, 29.8, 1], [-43.4, 28.4, 1]];
    shape(ctx, bough, lgrad(ctx, 0, 25, 1.4, 35, ['#c9c0b1', '#aba192', '#80766a', '#5d5449']), 'rgba(70,62,52,0.8)', 0.4);
    const wr = seeded(2360);
    within(ctx, bough, () => {
      const cracks = [];
      const lit = [];
      for (let k = 0; k < 62; k++) {
        const x = -48 + wr() * 92;
        const y = 26 + wr() * 8 - Math.max(0, x - 14) * 0.13;
        const l = 3 + wr() * wr() * 13;
        (k % 3 ? cracks : lit).push([[x, y], [x + l * 0.5, y + (wr() - 0.5) * 1.3], [x + l, y - l * 0.03 + (wr() - 0.5)]]);
      }
      strokeAll(ctx, cracks, 'rgba(58,50,41,0.5)', 0.34);
      strokeAll(ctx, lit, 'rgba(242,236,224,0.45)', 0.42);
      // ふし
      stroke(ctx, ell(-29.6, 30, 3.2, 1.7, 14, 0.1), 'rgba(58,50,41,0.5)', 0.4);
      shape(ctx, ell(-29.4, 30.1, 1.7, 0.8, 12, 0.1), 'rgba(58,50,41,0.6)', null);
      stroke(ctx, [[-24.4, 27.6], [-20.6, 25.6], [-17, 27.4]], 'rgba(58,50,41,0.45)', 0.4);
      smudge(ctx, '44,37,30', [[2, 26, 12, 0.45], [28, 27, 12, 0.4]]); // とりの かげ
    });

    // しっぽ（まっすぐ、えだの 下へ たれる。まんなかの 羽が すこし 長い。はばと 先の すりきれかたは 1まいずつ ちがう）
    const tr = seeded(2362);
    for (const [i, [bx, by, x, y, w]] of [[27.4, 16, 46, 53, 5.2], [25.6, 18, 44.2, 57.6, 5.8], [14.6, 23, 32.2, 56.6, 5.4], [17.4, 22, 36, 59.6, 5.8], [21.2, 20, 40.6, 60.4, 6.2]].entries()) {
      const bend = [-0.9, -0.6, 0.9, 0.6, 0.2][i];
      const B = overFeather(ctx, [bx, by], [x, y], w, ['#989185', '#a29b8f', '#979084', '#a8a195', '#b0a99d'][i], 'rgba(56,49,42,0.6)', { tip: [0.6, 0.75, 0.5, 0.7, 0.62][i], from: 0, ew: 0.28, bend });
      const c = (u) => bend * Math.sin(PI * (u / B.f.L));
      const f = { L: B.f.L, at: (u, v) => B.f.at(u, v + c(u)) };
      featherBars(ctx, f, 8, 1.7, w * 0.36, tr, 'rgba(66,58,50,0.28)', 'rgba(240,236,226,0.4)', { w: 0.32, mix: 0.4 });
      featherBars(ctx, f, 7 + tr() * 3, 4.4, w * 0.37, tr, 'rgba(56,49,42,0.5)', 'rgba(238,234,224,0.4)', { w: 1.15, mix: 0.32 });
      stroke(ctx, [f.at(3, 0), f.at(B.f.L * 0.5, 0), f.at(B.f.L - 1, 0)], 'rgba(36,31,26,0.6)', 0.36);
      stroke(ctx, [B.f.at(B.f.L - 2.6, w * 0.16), B.f.at(B.f.L - 0.1, w * 0.1)], 'rgba(56,49,42,0.55)', 0.24); // すりきれた 先の われめ
    }

    // くちばし: みじかく 重く はばの ひろい くさび。せの 線は ゆるい 弓で、先だけ 小さく 下へ かぶさる（大きな かぎに すると タカや オウムに 見えた）。
    // 下の くちばしは 上の 半分ほどの ふかさ（これより ふかいと あひるや 人形の あごに 見えた）
    const culmen = [[-19, -45.8], [-26, -43.4], [-33, -40], [-38.6, -36.2], [-42.6, -32.4], [-44.8, -28.8], [-44.8, -25.8, 1]];
    const tomium = [[-43, -27], [-38.4, -27.5], [-31.6, -26.9], [-24.6, -25.2], [-18, -22.4], [-12.4, -18.2]];
    const lower = [[-43.2, -27], [-34, -28], [-24, -26], [-12, -19], [-14, -13.6], [-22, -15.2], [-29, -17.6], [-35.8, -20.2], [-41, -23.2]];
    shape(ctx, lower, lgrad(ctx, -32, -27, -29, -17, ['#5a5547', '#857f6b', '#7a7461', '#5f5a4a']), '#454035', 0.36);
    stroke(ctx, [[-41, -25], [-34.4, -24.2], [-26, -21.6], [-19, -18.4]], 'rgba(214,207,184,0.3)', 1.1);
    const upper = [...culmen, ...tomium, [-12, -36]];
    shape(ctx, upper, lgrad(ctx, -36, -42, -30, -26, ['#a7a18b', '#989179', '#857e68', '#676150']), null);
    const ridge = [[-17, -43], [-24.6, -40.6], [-31.4, -37.4], [-37.4, -33.6], [-41.6, -30], [-44, -26]];
    within(ctx, upper, () => {
      // すこし こちらから 見るので、せの 線の むこうに 細く べつの 面が 見える（はばの ひろい くちばしだと わかる）
      shape(ctx, [...ridge, [-52, -28], [-50, -48], [-17, -56]], lgrad(ctx, -26, -44, -45, -28, ['#b3ad98', '#c8c2ad', '#b4ae98']), null);
      stroke(ctx, ridge.map(([x, y]) => [x + 0.8, y + 1.5]), 'rgba(240,235,217,0.2)', 2);
      stroke(ctx, tomium.map(([x, y]) => [x, y - 1.3]), 'rgba(220,212,188,0.36)', 1.3);
      furFlow(ctx, upper, 70, 5, (x, y) => 2.62 - (y + 40) * 0.03, 'rgba(66,60,47,0.26)', 2367, 0.22, 0.14); // つのの うすい すじ
      smudge(ctx, '44,38,28', [[-21, -32, 9, 0.34], [-45.6, -26, 4.4, 0.4]]); // かおの 羽の かげ・先の こい 色
    });
    stroke(ctx, culmen, '#454035', 0.42);

    // からだ
    const body = FROG_LINE;
    shape(ctx, body, lgrad(ctx, -24, -14, 30, 0, ['#c4c0b6', '#b0aba0', '#8f897e']), null);
    const W = frame([-3, -20], [32.6, 43.6]);
    const A = (u, v) => W.at(u * W.L, v);
    const wing = (x, y) => { // つばさの 下
      const [dx, dy] = [x - A(0, 0)[0], y - A(0, 0)[1]];
      const u = (dx * Math.cos(W.ang) + dy * Math.sin(W.ang)) / W.L;
      const v = dy * Math.cos(W.ang) - dx * Math.sin(W.ang);
      return u > 0.16 && v < 4 && v > -15;
    };
    barkCoat(ctx, body.map(([x, y]) => [x + (2 - x) * 0.02, y + (-12 - y) * 0.02]), frogFlow, 2370, { step: 4.2, cols: ['rgba(202,198,188,0.75)', 'rgba(150,143,132,0.66)', 'rgba(180,174,163,0.75)', 'rgba(130,121,109,0.5)', 'rgba(218,214,205,0.62)', 'rgba(170,154,134,0.5)'], line: 0.55, len: 9, lw: 0.44, skip: wing });
    within(ctx, body, () => {
      // 木の かわの ような まだら（すこし ちゃいろも まぜる）
      smudge(ctx, '74,64,54', [[-4, -48, 9, 0.36], [7, -43, 8, 0.36], [18, -27, 9, 0.26], [23, -12, 9, 0.24]]);
      smudge(ctx, '142,100,66', [[1, -45, 8, 0.2], [-12, 0, 7, 0.14], [21, -20, 8, 0.2]]);
      // 光は 左上から: むね・かたは あかるく、おなかの 下・つばさの 下・ほおの うしろは くらい
      smudge(ctx, '250,248,241', [[-17, -9, 10, 0.27], [-13, 4, 8, 0.18], [-3, -29, 8, 0.24], [15, -30, 6, 0.2]]);
      smudge(ctx, '52,45,38', [[-24, -14, 8, 0.42], [-16, -13.6, 6, 0.24], [0, 23, 11, 0.44], [10, 20, 9, 0.34], [-10, 17, 7, 0.24], [15.4, -37, 6, 0.3], [10, -31, 6, 0.16]]);
    });

    // りんかく: 線で かこまず、ふちの 小さい 羽を 1まいずつ 外へ すこし はみ出させ、その 外がわだけに 細い 線を つける（1本の 線で かこむと 木ぼりの おきものに 見えた）
    const er = seeded(2413);
    const rimCols = ['#b9b4a9', '#a59f94', '#c8c4b9', '#948d82'];
    const rims = rimCols.map(() => []);
    const lines = [[], []];
    const inks = [];
    for (const [k, [line, side, n]] of [[body.slice(1, 13), -1, 38], [body.slice(16, 27).reverse(), 1, 34]].entries()) {
      const P = resample(line, n * 3);
      for (let i = 0; i < n; i++) {
        const j = Math.min(n * 3 - 6, i * 3 + Math.floor(er() * 2));
        const f = frame(P[j], P[j + 5]);
        const top = !k && i < 14; // あたまの 羽は 小さい
        const l = top ? 2.6 + er() * 1.8 : 4.4 + er() * 2.6;
        const o = (top ? 0.15 : 0.25) + er() * 0.6; // 外へ はみ出す
        const S = (u, v) => f.at(u, v * side);
        const outer = [S(-0.4, 0), S(l * 0.4, o * 0.8), S(l * 0.78, o), [...S(l, o * 0.55 - 0.1), 1]];
        rims[Math.floor(er() * (k ? 3 : 4))].push([...outer, S(l * 0.6, top ? -0.9 : -1.7), S(-0.6, top ? -0.8 : -2)]);
        lines[k && i > 8 ? 1 : i < 12 && !k ? 1 : 0].push(outer.slice(er() < 0.3 ? 1 : 0));
        if (er() < 0.55) {
          const w = 0.14 + er() * 0.26;
          const v = -0.7 - er() * 2;
          inks.push([[...S(0.6, v), 1], S(l * 0.55, v + 0.1 - w), [...S(l * (0.8 + er() * 0.4), v + 0.5), 1], S(l * 0.55, v + 0.1 + w)]);
        }
      }
    }
    rims.forEach((l, i) => fillAll(ctx, l, rimCols[i]));
    strokeAll(ctx, lines[0], 'rgba(62,54,46,0.72)', 0.34);
    strokeAll(ctx, lines[1], 'rgba(76,68,58,0.62)', 0.28); // 光の あたる がわは うすい 線
    fillAll(ctx, inks, 'rgba(30,26,22,0.7)');

    // しっぽの つけねの 下がわの 羽と、足の つけねの ふわふわした 羽
    const br = seeded(2371);
    const fluff = (list, cols) => {
      for (const [x, y, x1, y1, w] of list) {
        const B = blade([x, y], [x1, y1], w, { tip: 0.24, base: 0.9 });
        shape(ctx, B.pts, lgrad(ctx, x, y, ...B.f.at(B.f.L * 0.6, 0), ['rgba(170,164,153,0)', cols[Math.floor(br() * cols.length)]]), null);
        stroke(ctx, [B.f.at(B.f.L * 0.6, w * 0.42), B.f.at(B.f.L * 0.86, w * 0.22), B.f.at(B.f.L, 0), B.f.at(B.f.L * 0.86, -w * 0.22)], 'rgba(66,58,49,0.5)', 0.24);
        const [u, v] = [0.3 + br() * 0.25, (br() - 0.5) * 1.6];
        for (let k = 0; k < 4; k++) stroke(ctx, [B.f.at(B.f.L * (0.35 + br() * 0.3), (br() - 0.5) * w * 0.7), B.f.at(B.f.L * (0.75 + br() * 0.2), (br() - 0.5) * w * 0.5)], k % 2 ? 'rgba(240,236,227,0.45)' : 'rgba(70,62,53,0.4)', 0.24);
        if (br() < 0.6) shape(ctx, [[...B.f.at(B.f.L * u, v), 1], B.f.at(B.f.L * (u + 0.24), v - 0.3), [...B.f.at(B.f.L * (u + 0.4), v * 0.6), 1], B.f.at(B.f.L * (u + 0.24), v + 0.3)], 'rgba(34,30,26,0.72)', null);
      }
    };
    fluff([[17, 20, 26.6, 40, 5], [13, 20, 22, 36.6, 5], [10, 19, 17.4, 32, 4.6]], ['#a8a196', '#b4aea3', '#9d968b']);

    // 足: よわく 小さい。みじかい ふしょは おなかの 羽に かくれ、はいいろの ゆびが えだを 上から まいて つかむ。むこうの 足から 描く
    for (const [x, y, k, col, dk] of [[-3.6, 24.6, 0.86, '#938c7f', '#5b564b'], [8.6, 24.5, 1, '#ada697', '#676155']]) {
      const claws = [];
      const digits = [[[1, -1.4], [2.4, 0.6], [2.8, 3.2], [2.4, 5.4]], [[-0.2, -1.6], [-1.9, 0.2], [-3, 2.8], [-3.4, 5.2]], [[-1, -1.8], [-4.6, -1.2], [-7, 0.4], [-8.2, 2.8]]].map((l) => l.map(([a, b]) => [x + a * k, y + b * k]));
      // ゆびが えだに おとす かげ
      for (const l of digits) stroke(ctx, l.slice(1).map(([a, b]) => [a + 0.9, b + 0.6]), 'rgba(38,31,25,0.4)', 1.9 * k);
      shape(ctx, ribbon([[x + 2.6, y - 7], [x + 1.6, y - 4], [x + 0.4, y - 0.8]], [3 * k, 2.7 * k, 2.9 * k], { n: 8 }), col, dk, 0.3);
      for (const l of digits) {
        const e = l[3];
        claws.push([[e[0] - 0.62 * k, e[1] - 0.5, 1], [e[0] - 0.7 * k, e[1] + 0.8 * k], [e[0] - 0.1, e[1] + 1.9 * k, 1], [e[0] + 0.56 * k, e[1] + 0.7 * k], [e[0] + 0.5 * k, e[1] - 0.5, 1]]);
      }
      fillAll(ctx, claws, '#38322a');
      for (const l of digits) {
        shape(ctx, ribbon(l, [2.3 * k, 1.8 * k, 1.95 * k, 1.5 * k, 1.6 * k, 1.1 * k], { n: 14 }), lgrad(ctx, x - 5, y, x + 5, y + 3, [col, col, dk]), dk, 0.26);
        const P = resample(l, 9);
        strokeAll(ctx, [2, 3, 4, 5, 6, 7].map((i) => { const f = frame(P[i], P[i + 1]); return [f.at(0, -0.8 * k), f.at(0.3, 0), f.at(0, 0.8 * k)]; }), 'rgba(50,44,37,0.42)', 0.2);
        stroke(ctx, l.slice(1).map(([a, b]) => [a - 0.35, b - 0.1]), 'rgba(238,233,222,0.28)', 0.5);
      }
    }
    fluff([[-9, 10, -4.8, 22, 4.4], [13, 14, 13.6, 25.8, 5.6], [-6.2, 12, -2.4, 24.4, 5.2], [9.4, 13, 11, 24.4, 5], [-3, 12, 0.6, 23.6, 4.4], [1, 11.4, 4.2, 25.2, 5.6], [5, 14, 7.4, 24, 4.4]], ['#aaa499', '#b7b1a6', '#a19a8f']);

    // つばさ（長い。かたの かどから しっぽの まんなかの 先まで）。v ＞ 0 が おなかがわ
    const qr = seeded(2392);
    // つばさの 先が しっぽと おしりに おとす かげ（これが ないと つばさと しっぽが 1まいの 板に 見えた）
    stroke(ctx, [A(0.42, 6.8), A(0.62, 6.6), A(0.8, 5.6), A(0.93, 3.4), A(0.99, 1.4)], 'rgba(44,36,26,0.2)', 2.6);
    stroke(ctx, [A(0.42, 6), A(0.62, 5.8), A(0.8, 4.6), A(0.93, 2.8), A(1, 0.4)], 'rgba(44,36,26,0.3)', 1.3);
    const quill = (a, b, w, i, tip, bend) => {
      const B = overFeather(ctx, a, b, w, ['#7f776c', '#8b8276', '#776f64', '#90867a'][i % 4], 'rgba(50,43,36,0.7)', { tip, from: 0, ew: 0.3, bend });
      const f = { L: B.f.L, at: (u, v) => B.f.at(u, v + bend * Math.sin(PI * (u / B.f.L))) };
      featherBars(ctx, f, B.f.L * 0.3, 3.6, w * 0.42, qr, 'rgba(54,47,40,0.42)', 'rgba(238,233,222,0.5)', { mix: 0.5, w: 0.95 });
      featherBars(ctx, f, B.f.L * 0.34, 2.2, w * 0.3, qr, 'rgba(54,47,40,0.3)', 'rgba(238,233,222,0.34)', { mix: 0.5, w: 0.34 });
      stroke(ctx, [f.at(B.f.L * 0.3, 0), f.at(B.f.L * 0.6, 0), f.at(B.f.L * 0.96, 0)], 'rgba(34,29,24,0.6)', 0.34);
    };
    // かざきり羽: 外がわ（おなかがわ）の ものから。先が 1まいずつ ずれて 長く なり、すこし うちがわへ まがる
    [[0.72, 4.8, 4.2], [0.81, 3.8, 4.5], [0.89, 2.4, 4.6], [0.96, 0.4, 4.7], [1, -2, 4.9], [0.95, -4.6, 5]].forEach(([u, v, w], i) => quill(A(0.34, 5 - 2.2 * i), A(u, v), w, i, 0.3 + (i % 3) * 0.08, 0.9 - 0.1 * i));
    [[0.8, -6, 5.6], [0.76, -8.6, 5.2], [0.7, -10.6, 5.6], [0.62, -12, 5]].forEach(([u, v, w], i) => quill(A(0.3, -4 - 2.7 * i), A(u, v), w, i + 1, 0.55 + (i % 2) * 0.14, 0.4));
    // おおい羽: 大きさ・むき・色を 1まいずつ かえる（そろえると かわらに 見えた）
    const dash = [];
    const pale = [];
    const wavy = [];
    for (const [n, u0, u1, v0, dv, w] of [[8, 0.22, 0.53, -14.4, 2.7, 5.2], [8, 0.12, 0.4, -13.4, 2.6, 4.8], [7, 0.02, 0.27, -11, 2.6, 4.8]]) for (let i = 0; i < n; i++) {
      const v = v0 + dv * i + (qr() - 0.5) * 1.2;
      const B = overFeather(ctx, A(u0, v * 0.94), A(u1 - 0.0006 * v * v + (qr() - 0.5) * 0.06, v + (qr() - 0.5) * 1.4), w * (0.9 + qr() * 0.3), ['#a59d90', '#988d7f', '#b0a99c', '#a4937f', '#8f8577'][Math.floor(qr() * 5)], 'rgba(58,50,42,0.42)', { tip: 0.35 + qr() * 0.35, ew: 0.24 });
      const L = B.f.L;
      const z = qr();
      const g = 0.2 + z * 0.34;
      dash.push([[...B.f.at(L * (0.3 + z * 0.2), 0), 1], B.f.at(L * 0.68, -g), [...B.f.at(L * (0.84 + z * 0.12), 0), 1], B.f.at(L * 0.68, g)]);
      for (let k = 0; k < 6; k++) {
        const q = L * (0.4 + 0.09 * k + qr() * 0.04);
        const s = qr() < 0.5 ? 1 : -1;
        (qr() < 0.45 ? pale : wavy).push([B.f.at(q, s * w * 0.36), B.f.at(q + 0.5, s * w * 0.1)]);
      }
      if (qr() < 0.5) pale.push([B.f.at(L * 0.9, w * 0.16), B.f.at(L * 0.96, 0)], [B.f.at(L * 0.9, -w * 0.16), B.f.at(L * 0.96, 0)]);
    }
    fillAll(ctx, dash, 'rgba(32,28,24,0.8)');
    strokeAll(ctx, wavy, 'rgba(58,50,42,0.45)', 0.34);
    strokeAll(ctx, pale, 'rgba(244,240,230,0.6)', 0.44);
    smudge(ctx, '150,98,60', [[...A(0.3, -1), 8, 0.22], [...A(0.5, -8), 7, 0.2], [...A(0.16, -12), 7, 0.18], [...A(0.66, 0), 7, 0.12]]);
    // かた: むねの 羽が つばさの かどに かぶさる
    barkCoat(ctx, [A(-0.1, 5), A(-0.1, -9), A(0.06, -12), A(0.18, -10), A(0.2, -5), A(0.17, 0), A(0.24, 4), A(0.36, 7.4), A(0.3, 9.6), A(0.0, 9)], (x, y) => W.ang + 0.06 - (y + 20) * 0.002, 2394, { step: 3.9, cols: ['rgba(176,170,159,0.8)', 'rgba(158,151,139,0.7)', 'rgba(200,195,184,0.72)', 'rgba(150,136,119,0.6)'], line: 0.55, len: 8, lw: 0.46 });
    barkCoat(ctx, [A(-0.04, -9), A(0, -18), A(0.16, -21), A(0.34, -19.6), A(0.46, -16.4), A(0.44, -13), A(0.3, -11), A(0.14, -8)], () => W.ang + 0.04, 2395, { step: 4, cols: ['rgba(155,148,136,0.75)', 'rgba(138,129,117,0.7)', 'rgba(174,167,155,0.75)', 'rgba(134,116,98,0.55)'], line: 0.6, len: 8, lw: 0.44 });
    // かたの 白っぽい 羽の れつ（つばさと せなかの さかい。くろい じくの すじ）
    for (let i = 7; i >= 0; i--) {
      const l = 9.6 + ((i * 5) % 4) * 1.4;
      const [x, y] = A(-0.08 + 0.07 * i, -6.4 - 1.35 * i + ((i * 3) % 4) * 0.6);
      const a = W.ang + 0.12 - i * 0.02 + ((i * 5) % 3) * 0.05;
      const B = blade([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 4.8 + (i % 3) * 0.6, { tip: 0.3, base: 0.5 });
      shape(ctx, B.pts, lgrad(ctx, ...B.f.at(0, 0), ...B.f.at(l * 0.6, 0), ['rgba(200,195,184,0)', ['#e0dcd2', '#d2cdc2', '#e6e3d9'][i % 3]]), null);
      stroke(ctx, [B.f.at(l * 0.5, 2.3), B.f.at(l * 0.85, 1.4), B.f.at(l, 0), B.f.at(l * 0.85, -1.4)], 'rgba(60,53,46,0.42)', 0.26);
      strokeAll(ctx, [0.5, 0.64, 0.78].map((t) => [B.f.at(l * t, 1.9), B.f.at(l * t + 0.4, 0.9)]).concat([0.56, 0.72].map((t) => [B.f.at(l * t, -1.8), B.f.at(l * t + 0.4, -0.8)])), 'rgba(90,81,70,0.5)', 0.24);
      shape(ctx, [[...B.f.at(l * 0.3, 0.3), 1], B.f.at(l * 0.66, -0.55), [...B.f.at(l * 0.98, 0), 1], B.f.at(l * 0.66, 0.6)], 'rgba(30,26,22,0.88)', null);
    }

    // かお
    // 目の 上の 白っぽい すじ（くちばしの つけねから うなじへ）
    furFlow(ctx, [[-25, -41], [-16, -45.6], [-6, -44.6], [3, -38.6], [0, -36.4], [-8, -40.8], [-16, -42.4], [-23, -39]], 210, 3.4, (x) => 0.1 + (x + 24) * 0.022, 'rgba(250,248,241,0.72)', 2390, 0.3, 0.3);
    // 目の うしろから ほおへ ながれる くらい すじ
    furFlow(ctx, [[-10, -36], [-2, -37], [7, -28], [2, -25], [-6, -29.6], [-12, -31.6]], 90, 3.6, 0.6, 'rgba(46,40,34,0.6)', 2391, 0.34, 0.4);
    // 口の 線: 目の うしろの はしの 下で、すこし 下がって おわる（それより うしろへ のばすと 人形の 口に 見えた）
    stroke(ctx, tomium.slice(2).map(([x, y]) => [x + 0.2, y + 1]), 'rgba(44,38,30,0.24)', 1.7);
    shape(ctx, ribbon(tomium, [0.5, 0.62, 0.6, 0.52, 0.12], { n: 16 }), '#2a261f', null);
    // 目: 上まぶたが こうさいの 上を すこし かくし、かげを おとす（まんまるに 見ひらくと ガラスの ボタンに 見えた）
    const [ex, ey] = [-14.4, -35.6];
    shape(ctx, [[ex - 5.6, ey + 0.8], [ex - 3.6, ey - 3.9], [ex + 0.4, ey - 4.7], [ex + 4.2, ey - 2.8], [ex + 5.2, ey + 0.9], [ex + 3, ey + 4], [ex - 0.4, ey + 4.8], [ex - 3.8, ey + 3.6]], '#5a5146', null);
    const iris = [[ex - 4.2, ey + 0.1], [ex - 3, ey - 3], [ex, ey - 4.1], [ex + 3.1, ey - 2.8], [ex + 4.1, ey + 0.2], [ex + 2.9, ey + 3.1], [ex, ey + 4.15], [ex - 3, ey + 3]];
    shape(ctx, iris, rgrad(ctx, ex, ey, 4.3, ['#fbd44a', '#f8c636', '#f0a924', '#bd7212']), '#241b12', 0.34);
    const spokes = [[], []];
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * PI * 2 + er() * 0.1;
      const [p, q] = [2.1 + er() * 0.6, 3.1 + er() * 0.8];
      spokes[i % 2].push([[ex + Math.cos(a) * p, ey + Math.sin(a) * p], [ex + Math.cos(a) * q, ey + Math.sin(a) * q]]);
    }
    strokeAll(ctx, spokes[0], 'rgba(150,84,10,0.32)', 0.18);
    strokeAll(ctx, spokes[1], 'rgba(255,238,160,0.36)', 0.18);
    disc(ctx, ex, ey + 0.1, 1.95, '#070504');
    within(ctx, iris, () => stroke(ctx, [[ex - 5, ey - 1.4], [ex - 2.6, ey - 3.3], [ex + 0.4, ey - 4], [ex + 3.4, ey - 2.8], [ex + 5, ey - 0.4]], 'rgba(40,22,6,0.42)', 3));
    disc(ctx, ex - 1.2, ey - 1.1, 0.5, 'rgba(255,255,255,0.88)');
    const lid = [[ex - 5.8, ey + 0.4, 1], [ex - 3.4, ey - 1.7], [ex, ey - 2.7], [ex + 3.2, ey - 2.2], [ex + 5.6, ey + 0.4, 1], [ex + 4.6, ey - 3.6], [ex + 0.8, ey - 6], [ex - 3.6, ey - 5]];
    shape(ctx, lid, '#bbb5a9', null);
    furFlow(ctx, lid, 50, 2, 0.1, 'rgba(70,62,54,0.42)', 2399, 0.24, 0.3);
    furFlow(ctx, lid, 50, 2, 0.1, 'rgba(248,245,237,0.7)', 2400, 0.26, 0.3);
    stroke(ctx, lid.slice(0, 5), '#2a231c', 0.55);
    // あたまの てっぺんの 細かい くろい すじ
    furFlow(ctx, [[-22, -45], [-14, -49], [0, -50], [8, -47], [14, -37], [10, -35], [0, -43], [-12, -46]], 80, 3.6, frogFlow, 'rgba(32,28,24,0.7)', 2412, 0.3, 0.2);

    // くちばしの 上の ひげの ような 羽: くちばしの つけね ぜんたいから ばらばらの 長さで はえ、前へ たおれて くちばしに かかる。うすい 色と こい 色を まぜる
    // （同じ 長さで 1かしょに あつめると はけや かんむりに 見えた）。ほお・あごにも みじかい ひげを はやし、くちばしが かおの 羽から 出て いる ように つなぐ
    const hr = seeded(2396);
    const tint = ['#8a8175', '#c9c4b8', '#5f564b', '#dcd8cd', '#aaa398'];
    const hair = tint.map(() => []);
    const wisp = (x, y, a, l, w, c, droop) => {
      const f = frame([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]);
      const b = droop * l;
      hair[c].push([f.at(0, -w * 0.5), f.at(l * 0.35, -w + b * 0.5), f.at(l * 0.7, -w * 0.5 + b * 0.5), [...f.at(l, -b * 0.5), 1], f.at(l * 0.7, w * 0.4 + b * 0.5), f.at(l * 0.35, w * 0.7 + b * 0.5), f.at(0, w * 0.5)]);
    };
    const flush = () => hair.forEach((l, i) => { fillAll(ctx, l, tint[i]); l.length = 0; });
    const rim = resample([[-25.4, -43.4], [-22.6, -38], [-21.2, -32], [-19.6, -27.6], [-15.6, -23]], 40);
    for (let i = 0; i < 90; i++) {
      const [x, y] = rim[Math.floor(hr() * 40)];
      const low = (y + 43) / 20;
      wisp(x + 1.6 + hr() * 2.6, y + (hr() - 0.5), 3.3 - low * 0.7 + (hr() - 0.5) * 0.6, 3 + hr() * 3.4, 0.2 + hr() * 0.26, [1, 4, 0, 3, 4, 2][i % 6], 0.08);
    }
    const jaw = resample([[-27.6, -17.8], [-25.4, -20.4], [-22.6, -23.4]], 12);
    for (let i = 0; i < 26; i++) {
      const [x, y] = jaw[Math.floor(hr() * 12)];
      wisp(x + 1.4 + hr() * 2.4, y + 0.4 + hr(), 2.3 + (hr() - 0.5) * 0.8, 2.6 + hr() * 2.6, 0.22 + hr() * 0.28, [4, 1, 0, 1][i % 4], 0.06);
    }
    const chin = resample([[-29.6, -18.6], [-24, -16.6], [-18, -15.2], [-12.6, -15.6]], 20);
    for (let i = 0; i < 30; i++) {
      const [x, y] = chin[Math.floor(hr() * 20)];
      wisp(x + 1, y - 0.8, 1.2 + (hr() - 0.5) * 0.7, 3 + hr() * 2.6, 0.24 + hr() * 0.26, [4, 1, 0][i % 3], 0.05);
    }
    flush();
    for (let i = 0; i < 84; i++) {
      const t = hr();
      const back = hr() * hr() * 5; // はじまる ところを そろえない
      const x = -29 + 8.4 * t + back;
      const y = -40.6 - 6.2 * t + (hr() - 0.5) * 2.4 - back * 0.2;
      wisp(x, y, -3.1 + 1 * t + (hr() - 0.5) * 0.7, (4.6 + hr() * hr() * 9) * (1.05 - 0.2 * t), 0.24 + hr() * 0.34, [0, 2, 1, 4, 2, 3][i % 6], 0.05 + hr() * 0.1);
    }
    flush();
    // ひたいの 羽が ひげの ねもとへ かぶさる
    for (let i = 0; i < 26; i++) wisp(-25.6 + hr() * 4, -45.6 + hr() * 5, 0.02 + (hr() - 0.5) * 0.5, 3.6 + hr() * 3, 0.26 + hr() * 0.24, [4, 1, 0][i % 3], -0.04);
    flush();
  },
};

// ---------- ガマグチヨタカ 2まいめ（えだの ふりを して かくれる すがた） ----------
// おれた 木の えだの 先に とまり、からだを ほそく のばして くちばしを ななめ上へ むけ、目を ほそめて じっと する。
// 木と 同じ 向き・同じ 色に そろえて 1本の おれた えだに 見せる。ただし 子どもが 見つけられる ように、とりの ふちの 線だけ 木より こく する
// 1まいめと 同じ あたま: くちばしの ねもとは あたまと 同じ ふかさで、せの 線は ほとんど まっすぐ、先だけ 小さな かぎに なる
// （ねもとが 細く せが まるいと、オウムや ワシの あたまに 見えた）。からだの まん中の 線から くちばしまで、だんを つくらずに つづける。
const HIDE_BACK = [[-0.4, -47.2], [3.4, -45], [7, -41], [9.4, -35.6], [11.6, -29], [14.8, -21], [17, -12], [18.4, -2], [19.6, 8], [21, 18], [23, 28]];
const HIDE_FRONT = [[-13.4, -32.6], [-12.4, -27], [-12.4, -19], [-11.2, -9], [-8, 2], [-3.8, 13], [0, 22.4], [2.4, 29.4], [3.4, 34.4]];
const frogmouthHide = {
  box: [-26, -65, 41, 74],
  draw(ctx) {
    const edge = '#38322b';
    const r = seeded(2400);
    // おれた 太い えだ（とりと 同じ かたむき。先は ささくれて おわる）
    // 木は とりの 前（左）がわに おき、しっぽは その 右へ はみ出させる（木の 上に しっぽを ぜんぶ のせると、体が 切れて しっぽだけ べつの ものに 見えた）
    const log = [[-5.4, 32.4, 1], [-2.6, 36.4], [0.8, 34.6, 1], [4.4, 36], [9.4, 35], [13.4, 36], [16.4, 34, 1], [17.2, 42], [19.4, 58], [22.6, 74, 1], [8, 74, 1], [4.4, 60], [-2, 55], [-8, 49.6, 1], [-7.2, 48.2], [-7.8, 46, 1], [-4, 48], [-0.6, 48.4], [-2.8, 42]];
    shape(ctx, log, lgrad(ctx, 0, 54, 26, 47, ['#cfc7b9', '#b5ad9f', '#968e80', '#7f776a']), 'rgba(92,84,72,0.75)', 0.45);
    within(ctx, log, () => {
      for (let k = 0; k < 34; k++) {
        const x = -9 + r() * 30;
        const y = 30 + r() * 30;
        const l = 7 + r() * 12;
        stroke(ctx, [[x, y], [x + l * 0.16 + r(), y + l * 0.5], [x + l * 0.36, y + l]], ['rgba(70,62,52,0.55)', 'rgba(240,234,222,0.4)', 'rgba(96,86,72,0.5)'][k % 3], 0.4 + r() * 0.5);
      }
    });
    // しっぽ（えだの 右がわに そって たれる）
    for (const [i, [x0, x1, y1]] of [[18.4, 38, 61], [16.8, 35.2, 65.4], [15, 32, 66.8], [13.4, 28.6, 64.6]].entries()) {
      const B = overFeather(ctx, [x0, 22], [x1, y1], 6.6, ['#8f897e', '#9c968b', '#a59f94', '#9a9489'][i], edge, { tip: 0.7, from: 0, ew: 0.45 });
      featherBars(ctx, B.f, 5, 4.6, 2.9, r, 'rgba(60,54,46,0.6)', 'rgba(236,232,222,0.55)', { w: 0.9, mix: 0.45 });
      stroke(ctx, [B.f.at(2, 0), B.f.at(B.f.L - 0.6, 0)], 'rgba(40,34,30,0.7)', 0.5);
    }
    // 足: すわって いるので、おなかの 羽が 木の 先に のり、見えるのは 小さな ゆびだけ（すねが 見えると、のびあがった べつの 鳥に 見えた）。
    // からだより 先に 描いて、ゆびの ねもとを 羽の 下に かくす
    for (const [x, y, col] of [[11.2, 34.4, '#857d6e'], [4.2, 34.2, '#938b7b']]) toes(ctx, [
      [[x, y], [x + 2.2, y + 1.8], [x + 2.8, y + 5]], [[x, y], [x - 0.8, y + 2], [x - 0.9, y + 5.8]], [[x - 0.6, y], [x - 3.4, y + 1.6], [x - 4.6, y + 4.8]],
    ], 2.2, col, '#46403a', { hook: [0.2, 1.2], ew: 0.3 });
    // くちばし（ななめ 上へ。とじた まま、おれた えだの 先の ように 見える）。v ＞ 0 が おでこ（右上）がわ
    const f = frame([-9, -42], [-26, -61]);
    const B = (l) => l.map(([u, v, k]) => (k ? [...f.at(u, v), 1] : f.at(u, v)));
    const gape = [[18.8, -4.2], [13, -5], [6, -5.9], [-1, -6.8], [-6.4, -7.2], [-9.6, -7.4]];
    const upper = B([[-7, 7], [-1, 9.8], [6, 7.8], [12, 5], [17, 1.8], [20.4, -1.8], [20.6, -5.8, 1], [18.8, -4.2], [13, -5], [6, -5.9], [-1, -6.8], [-6, -7.2]]);
    const ridge = B([[-4, 7], [3, 5.6], [9.6, 3], [15.6, -0.2], [20.2, -4.4]]);
    // 色は からだと 同じ はい茶、下の くちばしは うすく（オリーブ色で 下が ふくらむと、ペリカンの くちばしや ミトンに 見えた）
    shape(ctx, B([[-6, -7.2], [-1, -6.8], [6, -5.9], [13, -5], [18.6, -4.4, 1], [15.4, -6.3], [9.4, -8], [2, -9.2], [-6, -9.8]]), lgrad(ctx, ...f.at(4, -6), ...f.at(4, -9.4), ['#5c564d', '#79736a', '#645e55']), '#3a362d', 0.42);
    shape(ctx, upper, lgrad(ctx, ...f.at(6, 7), ...f.at(6, -4), ['#b0a99c', '#979084', '#7e776c', '#69635a']), '#3a362d', 0.42);
    within(ctx, upper, () => {
      // むこうがわの 面（光が あたって あかるい）と せの 線、口の ふちの うすい 帯
      shape(ctx, [...ridge, f.at(27, -1), f.at(16, 14), f.at(-6, 16)], lgrad(ctx, ...f.at(5, 10), ...f.at(5, 6), ['#cbc4b8', '#b8b1a5']), null);
      stroke(ctx, ridge, 'rgba(240,235,218,0.35)', 1.2);
      stroke(ctx, B([[-4, 5.6], [3, 4.2], [9.6, 1.6], [15.6, -1.6]]), 'rgba(70,64,50,0.24)', 0.8);
      stroke(ctx, B(gape.slice(0, 5).map(([u, v]) => [u, v + 1])), 'rgba(222,215,203,0.45)', 1);
      shape(ctx, ell(...f.at(8, 0.6), 1.1, 0.34, 9, f.ang), 'rgba(20,16,12,0.6)', null);
    });

    // からだ: 前と 後ろの 線を べつべつに 持ち、おなかの 線を ゆびまで とぎれさせない
    // かおの 羽は 鼻の あなの すぐ 手前まで くちばしに かぶさる（ねもとまで はだかだと、べつの くちばしを さした ように 見えた）
    const lore = B([[-4, -9.5], [-0.8, -7.2], [1.8, -3], [3.4, 1], [4.4, 5], [4.4, 8.4]]);
    const body = [...resample(HIDE_BACK, 40), [21, 34], [15, 37], [8, 37.4], ...resample(HIDE_FRONT, 40).reverse(), ...lore];
    shape(ctx, body, lgrad(ctx, -14, 0, 18, -6, ['#beb9ae', '#aca79c', '#948e84']), null);
    const flow = (x, y) => (y < -30 ? 0.86 + (y + 48) * 0.022 : 1.25);
    within(ctx, body, () => {
      barkFeathers(ctx, [[-20, -40], [-8, -52], [4, -50], [14, -30], [24, 10], [26, 40], [4, 40], [-8, 10], [-16, -20]], flow, 4.2, 2401, { n: 120, len: 8 });
      // たての 長い すじ（木の かわの われめの ように、あたまから おなかまで つづく）
      for (const l of [[[-9, -26], [-7.4, -14], [-3, 6], [4, 28]], [[-2, -26], [0, -10], [4, 10], [9, 30]]]) stroke(ctx, l, 'rgba(48,42,36,0.3)', 0.8);
    });
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    stroke(ctx, resample(HIDE_BACK, 40).slice(0, 34), edge, 0.75);

    // つばさ（からだに ぴったり つける）
    const W = frame([3, -20], [25, 50]);
    const A = (u, v) => W.at(u * W.L, v);
    for (let i = 0; i < 5; i++) {
      const Q = overFeather(ctx, A(0.2, 4.4 - 1.9 * i), A(1 - 0.09 * i, 2.6 - 2.2 * i), 4.8, FROG_GREY[i % 4], 'rgba(44,38,32,0.8)', { tip: 0.45, from: 0 });
      featherBars(ctx, Q.f, 8, 4.6, 1.9, r, 'rgba(62,55,47,0.55)', 'rgba(240,236,226,0.6)', { mix: 0.4 });
      stroke(ctx, [Q.f.at(0, 0), Q.f.at(Q.f.L * 0.95, 0)], 'rgba(30,26,22,0.7)', 0.45);
    }
    // おおい羽: かたから 3だんに かさなる（つばさの 形が 見えないと、うろこの ある 筒 ＝ ヘビや 魚の からだに 見えた）
    within(ctx, body, () => {
      for (const [n, u0, u1, v0] of [[6, 0.24, 0.52, -8.6], [6, 0.1, 0.36, -9.6], [6, -0.04, 0.22, -10]]) for (let i = 0; i < n; i++) {
        const v = v0 + 2.9 * i;
        const Q = overFeather(ctx, A(u0, v), A(u1 - 0.012 * i - r() * 0.09, v + 0.5), 5, ['#a39c90', '#958a7c', '#aca599', '#9a8f80'][Math.floor(r() * 4)], 'rgba(44,38,32,0.62)', { tip: 0.6 });
        const L = Q.f.L;
        const z = r();
        stroke(ctx, [Q.f.at(L * (0.2 + z * 0.3), 0), Q.f.at(L * (0.66 + z * 0.26), z - 0.5)], 'rgba(34,30,26,0.8)', 0.9);
        if (z > 0.55) stroke(ctx, [Q.f.at(L * (0.5 + z * 0.3), -1.6), Q.f.at(L * (0.54 + z * 0.3), -0.2)], 'rgba(244,240,230,0.7)', 0.7);
      }
      barkFeathers(ctx, [A(-0.16, -1), A(-0.12, -10), A(0.08, -12), A(0.1, -4), A(0.06, 0), A(0.1, 4), A(0, 6), A(-0.1, 4)], W.ang, 4.2, 2402, { n: 16, len: 6 });
    });
    // つばさの 前の ふち（かたから 下へ 1本。となりに うすい かげ）
    const front = [A(0.02, 5.8), A(0.12, 6.8), A(0.24, 6.8), A(0.38, 6), A(0.52, 5.2)];
    stroke(ctx, front.map(([x, y]) => [x - 0.9, y + 0.4]), 'rgba(40,34,28,0.2)', 1.9);
    stroke(ctx, front, 'rgba(44,38,32,0.7)', 0.45);
    // せなかがわの ふち（つばさの 上から もう いちど。ここが ないと 木に とけて 見つけられない。線は かならず からだの ふちに そわせる）
    stroke(ctx, resample(HIDE_BACK, 40).slice(8, 27), edge, 0.75);
    // おなかの 羽の 先: 木の 先に のり、ゆびの ねもとへ ふぞろいに かぶさる
    for (const [x, y, l, k] of [[17.6, 29, 8, 0], [14.8, 30, 8.4, 1], [4.4, 28.4, 7.6, 2], [12, 29.4, 8.6, 3], [6.8, 29.6, 7.6, 4], [9.4, 30, 8, 0]]) {
      const a = 1.24 + (k - 2) * 0.03;
      const Q = overFeather(ctx, [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 4.4, FROG_GREY[k], 'rgba(50,44,36,0.6)', { tip: 0.5, from: 3, ew: 0.35 });
      if (k % 2 === 0) stroke(ctx, [Q.f.at(l * 0.3, 0.2), Q.f.at(l * 0.8, 0)], 'rgba(34,30,26,0.75)', 0.8);
    }
    within(ctx, body, () => barkFeathers(ctx, [[-1, 19], [9, 19], [18, 26], [18, 31], [3, 32]], 1.25, 4, 2404, { n: 12, len: 6 }));
    stroke(ctx, resample(HIDE_FRONT, 40), edge, 0.75);

    // かおの 羽と ひげの ような 羽: 1まいめと 同じ、くちばしの ねもとから 前へ たおれる ほそい 毛。
    // （ひろい 羽を あたまの 上に たてると、オウムの かんむりに 見えた）。同じ 色の 毛を 1つの パスに まとめて ぬる
    const tint = ['#8b8275', '#d8d3c8', '#5c5248', '#aba599'];
    const hair = tint.map(() => []);
    const wisp = (u, v, a, l, w, c) => {
      const g = frame(f.at(u, v), f.at(u + Math.cos(a) * l, v + Math.sin(a) * l));
      const b = l * 0.08;
      hair[c].push([g.at(0, -w * 0.5), g.at(l * 0.5, -w + b), [...g.at(l, -b), 1], g.at(l * 0.5, w * 0.6 + b), g.at(0, w * 0.5)]);
    };
    for (let i = 0; i < 100; i++) {
      const v = -9.2 + r() * 17.4;
      wisp(-1.6 + r() * 4 + (v + 9) * 0.17, v, (r() - 0.5) * 0.5 + v * 0.02, 3 + r() * 2.6, 0.28 + r() * 0.24, i % 4);
    }
    for (let i = 0; i < 46; i++) {
      const t = r();
      wisp(-3 + 5 * t + r() * 1.4, 10.8 - 2.6 * t - r() * 1.6, 0.7 - 0.5 * t + (r() - 0.5) * 0.6, 4.8 + r() * 4.2, 0.3 + r() * 0.4, [0, 2, 1, 2, 0, 3][i % 6]);
    }
    hair.forEach((l, i) => {
      ctx.beginPath();
      for (const q of l) trace(ctx, q);
      ctx.fillStyle = tint[i];
      ctx.fill();
    });
    // 口の 線: 目の うしろの はしの 下で おわる
    stroke(ctx, B(gape), '#2a261f', 0.6);
    // ほそめた 目: まぶたの 羽に おおわれた、ほとんど とじた ほそい すじ。あたまの 羽の ながれに そわせる
    // （黒くて 太い すじに 黄色を のせると、切りきずに 見えた）
    const lid = B([[-1.4, 2.6], [-3.6, 4.6], [-7, 5], [-10.4, 3.4], [-7, 1.6], [-3.6, 1.6]]);
    shape(ctx, lid, 'rgba(196,191,180,0.85)', null);
    furFlow(ctx, lid, 40, 1.8, f.ang + PI, 'rgba(74,66,56,0.6)', 2406, 0.35, 0.26);
    stroke(ctx, B([[-1.6, 2.6], [-4, 3.5], [-7, 3.7], [-10, 3]]), '#2a241e', 0.75);
    stroke(ctx, B([[-3.8, 3.1], [-5.6, 3.35], [-7.4, 3.3]]), '#c99a34', 0.4);
  },
};

// ---------- ロードランナー（オオミチバシリ。かたい すなの 地面を 全力で はしる。真横・左むき） ----------
// 資料の 数字: 全長 50〜62cm。しっぽ 20〜30cm（ほかの からだと 同じ くらい）、つばさは みじかく まるい。
//   → ここでは くちばし 14・あたま 13・くび〜しっぽの つけね 48・しっぽ 66。からだの ふかさは 21（ニワトリの ように ふかく しない）。
// すがた: あたま・せなか・しっぽが 1本の ひくい よこ線。くびは 前へ、かんむりは 立つ。
//   うしろの あし（てまえ）が 地面を けり、前の あし（むこう）は 空中で 前へ のびる。ゆびは 前 2本・うしろ 2本。
//   ももの つけねは 左右とも からだの まんなかの すぐ うしろ（はなすと 4本あしの トカゲや 恐竜に 見えた）
// キジ・ヤマドリ（立つ・丸い むね・みじかい くちばし）、ヘビクイワシ（背が 高い）、カッコウ（とまる）とは はしる すがたで 分ける
const RUN_BODY = [
  { e: [-42, -14, 8.4, 6.2, 0.05] },
  { c: [-39, -12, 5.6, -24, -5, 8] },
  { e: [-9, -0.6, 22, 10.6, 0.06] },
  { c: [-6, 0, 10, 14, -1.6, 6] },
  { c: [14, -1.6, 6, 27, -2, 3.2] }, // こしは しっぽへ なだらかに ほそく なる
];
const roadrunner = {
  group: 'cuckoo', level: 2, similar: ['cuckoo', 'pheasant', 'secretarybird'],
  box: [-65, -33, 82, 39],
  draw(ctx) {
    const edge = '#3a2a1c';
    const legF = '#93a3ae';
    const legE = '#3e4a54';
    // 地面: うすい かげと ほそい 線だけ（つぶや ほこりを 描くと ゲームの かげで くろい ごみに なる）
    shadowAt(ctx, 8, 36.4, 34, 1.5);
    // しっぽ: ながい 羽が だんだんに かさなる。どう色の つやの ある こげちゃ、外の（下の）羽は 先が 白い
    for (const [i, [a, l, w]] of [[0.1, 42, 6.4], [0.075, 50, 6.4], [0.05, 58, 6.6], [0.02, 63, 6.8], [-0.02, 66, 7]].entries()) {
      const b = [13, 0.6 - i * 0.7];
      const B = overFeather(ctx, b, [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l - 2], w, ['#41352a', '#392f2a', '#40382e', '#35302c', '#3d3a34'][i], 'rgba(20,14,10,0.85)', { tip: 0.6, from: 0, base: 0.8, bend: -1.6, ew: 0.3 });
      within(ctx, B.pts, () => {
        // 外の 羽の 白い 先（まるく ぬる。まっすぐ 切ると ピアノの けんばんに 見えた）
        if (i < 4) shape(ctx, ell(...B.f.at(B.f.L * 1.0, 0.6), 5.4 - i * 0.7, 3.8, 14, a), '#f6f1e4', null);
        stroke(ctx, B.up, 'rgba(214,196,160,0.55)', 0.7);
        furFlow(ctx, B.pts, 16, 9, a, 'rgba(120,150,120,0.35)', 2340 + i, 0.06, 0.4);
      });
      stroke(ctx, [B.f.at(4, 0), B.f.at(l * 0.5, -1.4), B.f.at(l * 0.94, 0)], 'rgba(16,12,8,0.6)', 0.35);
    }
    // むこうの あし（空中で 前へ のびる。すこし くらい）
    bentLeg(ctx, [-3, 12], [-10.2, 20.6], [-27.6, 25.6], 2.7, '#7b8b96', legE, { rings: 6 });
    toes(ctx, [
      [[-27.6, 25.6], [-25.2, 28.2], [-23, 29.6]], [[-27.6, 25.6], [-26.4, 29], [-25.4, 31.6]],
      [[-27.6, 25.6], [-31.6, 25.2], [-35.6, 27]], [[-27.6, 25.6], [-30.6, 27.2], [-33.6, 30.2]],
    ], 2.1, '#7b8b96', legE, { hook: [-0.9, 1.4] });
    drumstick(ctx, [[3, 4], [-3.8, 10], [-8.6, 16.4]], [14, 10, 5], ['#d3c6aa', '#cdbfa0', '#c2b394'], edge, 'rgba(110,86,56,0.4)', 2346, { top: false });
    // てまえの あし（地面を けって うしろへ のびる）
    bentLeg(ctx, [12, 11], [20, 17.6], [28.6, 32.6], 3, legF, legE, { rings: 7 });
    toes(ctx, [
      Object.assign([[28.6, 32.6], [32.6, 33.4], [36, 33]], { hook: [1.6, 0.8] }), [[28.6, 32.6], [31.6, 34.6], [34.2, 35.4]],
      [[28.6, 32.6], [24.6, 34.6], [20, 35.4]], [[28.6, 32.6], [24.2, 33], [18.6, 33.6]],
    ], 2.4, legF, legE, { hook: [-1.4, 0.7] });
    // くちばし（ながく 太く、先だけ 小さく 下へ かぎに まがる）
    // （ねもとを あたまの 高さの 半分より 太く すると、カラスや サイチョウの くちばしに 見えた）
    const upper = [[-44, -16.6], [-49, -16], [-55, -14.7], [-60.4, -13], [-63.6, -10.4], [-63.2, -8.6, 1], [-61.4, -10.7], [-55, -12.2], [-44, -13]];
    const lower = [[-44, -13], [-55, -12.2], [-61.4, -10.7, 1], [-58, -10.3], [-52, -10.6], [-44, -11]];
    beak(ctx, upper, lower, lgrad(ctx, -46, 0, -63, 0, ['#5a5450', '#464240', '#2e2c2c']), lgrad(ctx, -46, 0, -60, 0, ['#7a726a', '#5c5650', '#403c3a']), '#1c1816', { nostril: [-52, -14.1, 1.2, 0.34], shine: [[-50, -15.2], [-56, -13.9], [-60.6, -12.2]] });
    // かんむり: ほそい こげちゃの 羽が ぼさぼさに 立つ。先は 2〜3本に ほつれ、ところどころに うすい 点。1まいずつ りんかくで かこむと パイナップルの 葉に 見えた。
    // 長さ・むきを ばらばらに して、となりと まじわらせる
    const crest = (n, len, seed) => {
      const q = seeded(seed);
      const fray = [];
      const fleck = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const x = -35.4 - 11.6 * t + (q() - 0.5) * 1.6;
        const y = -14.4 - 5.2 * Math.sin(PI * Math.min(1, t * 1.02) * 0.82) + 1.4;
        const a = -0.4 - 0.86 * t + (q() - 0.5) * 0.44;
        const l = len * (0.5 + 0.5 * Math.sin(PI * (0.12 + 0.76 * (1 - t)))) * (0.7 + q() * 0.5);
        const f = frame([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]);
        const b = (q() - 0.3) * 1.2;
        shape(ctx, [f.at(0, -0.8), f.at(l * 0.55, b - 0.95), [...f.at(l, b * 0.3), 1], f.at(l * 0.55, b + 0.85), f.at(0, 0.8)], ['#33241a', '#46331f', '#3b2a1e'][i % 3], null);
        for (const v of [-1.1, 0.9]) fray.push([f.at(l * (0.6 + q() * 0.16), b * 0.8 + v * 0.3), f.at(l * (0.84 + q() * 0.12), b * 0.4 + v * (0.5 + q() * 0.5))]);
        const u = l * (0.35 + q() * 0.4);
        fleck.push([f.at(u, b * 0.8 + 0.5), f.at(u + 1.3, b * 0.8 + 0.6)]);
      }
      strokeAll(ctx, fray, '#3a2a1d', 0.32);
      strokeAll(ctx, fleck, 'rgba(226,208,172,0.85)', 0.5);
    };
    crest(24, 15, 2356);

    const body = bodyLine(RUN_BODY);
    shape(ctx, body, lgrad(ctx, 0, -14, 0, 14, ['#d9c8a6', '#efe6d2', '#f4eddd', '#e2d5bc']), null);
    const dark = ['#4a3424', '#56402c', '#402c1e', '#5e4732'];
    const cream = '#efe4ca';
    const rc = seeded(2347);
    const back = [[-42, -17], [-30, -14], [-18, -12.6], [0, -12], [20, -9], [28, -5], [26, 1], [0, -2], [-20, -4], [-30, -6.4], [-38, -9.6]];
    const along = (x) => (x < -20 ? 0.42 : 0.12);
    within(ctx, body, () => {
      furFlow(ctx, [[-20, 6], [0, 8], [14, 10], [4, 14], [-16, 14]], 40, 3, 0.4, 'rgba(150,124,88,0.35)', 2348, 0.4, 0.3);
      // むね・くびの 前: 白っぽい 地に、からだの むきに そった ほそ長い こげちゃの すじ。くびは 密に、おなかへ むかって まばらに うすく なる
      // （羽 1まいずつを 白い ふちで かこむと、さかなや ヘビの うろこに 見えた）
      slips(ctx, [[-46, -10], [-36, -11], [-26, -7], [-20, 0], [-26, 6], [-36, -1]], 2, (x) => 0.62 - (x + 40) * 0.008, 7.4, 0.62, '#4a3323', 2349);
      slips(ctx, [[-28, -3], [-16, -3], [-8, 4], [-10, 10], [-22, 9]], 2.5, (x) => 0.46 - (x + 24) * 0.014, 6.6, 0.5, 'rgba(82,58,40,0.92)', 2341);
      slips(ctx, [[-12, 3], [-2, 4], [2, 9], [-10, 11]], 3.2, () => 0.2, 4.4, 0.32, 'rgba(110,82,56,0.6)', 2342);
      // せなか・くびの うしろ: ほそ長い こげちゃの 羽。うすい 色は 羽の よこの ふちだけ なので、くびから こしまで とぎれとぎれの たての すじに つながる
      tiles(ctx, back, 4.2, along, () => dark[Math.floor(rc() * 4)], null, 2350, { long: 2.4, edge: 'rgba(24,14,8,0.4)' });
      slips(ctx, back, 2.7, along, 8.6, 0.42, cream, 2343);
      // ほお・のど
      slips(ctx, [[-50, -11], [-42, -11.4], [-34, -10], [-33, -7], [-42, -6], [-50, -8]], 1.7, () => 0.3, 3.4, 0.3, 'rgba(82,60,42,0.85)', 2351);
      // あたまの 上（くろっぽく、うすい 点）
      furFlow(ctx, [[-52, -15.4], [-46, -22], [-36, -21], [-32, -13], [-38, -15.6], [-45, -16.6]], 90, 2.4, 0.1, '#3c2a1d', 2352, 0.8);
      furFlow(ctx, [[-52, -15.4], [-46, -22], [-36, -21], [-32, -13], [-38, -15.6], [-45, -16.6]], 14, 1.6, 0.1, 'rgba(224,206,172,0.8)', 2344, 0.4);
    });
    volume(ctx, body, { dark: 0.12, wide: 3.4, light: 0.06 });
    edgeWhere(ctx, body, (x, y) => !(x < -48 && y > -19) && x < 26 && !(x < -34 && y < -16) && !(x > -1 && x < 17 && y > 4), edge, 0.45);
    // かんむりの 手前の れつ（あたまの 羽から つづいて はえる）
    crest(15, 9.4, 2357);
    // こしの 長い 羽（上尾筒）: しっぽの つけねへ かぶさって、せなかの 線を とぎれさせない
    for (const [x, y, a, l, i] of [[13, 1.6, 0.05, 20, 0], [14, -5, -0.02, 21, 1], [12, -0.4, 0.03, 24, 2], [13, -3.6, 0, 25.6, 3], [11, -2, 0.01, 22, 0]]) {
      const B = overFeather(ctx, [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 3.4, dark[i], 'rgba(20,12,8,0.65)', { tip: 0.3, from: 2 });
      stroke(ctx, B.up.slice(1, 5), 'rgba(239,228,202,0.75)', 0.4);
    }
    // もも（てまえ）: おなかと 同じ 白っぽい 羽が、すねの 上まで ほそく つづく
    drumstick(ctx, [[4, 3], [11.8, 9], [17.2, 15.4]], [12.6, 10.4, 5], ['#f0e7d4', '#eadfc8', '#ddcfb2'], edge, 'rgba(120,94,62,0.4)', 2355);
    // おなかと ももの さかい: 同じ 色の みじかい 羽を ももの むきに かさねて つなぐ（ぼかしだけだと 白い しみに 見えた）
    const join = [[-5, 5.6], [2, 4], [9, 5], [14, 9], [11, 13.4], [6, 11.6], [0, 9.8]];
    furFlow(ctx, join, 46, 3.4, (x) => 0.36 + (x + 5) * 0.028, '#efe5d0', 2360, 0.3, 0.8);
    furFlow(ctx, join, 34, 3.2, (x) => 0.36 + (x + 5) * 0.028, 'rgba(176,150,110,0.75)', 2361, 0.3, 0.34);
    // つばさ（みじかく まるい。先は しっぽの つけねまで）
    const W = frame([-22, -4.6], [19, 1.4]);
    const A = (u, v) => W.at(u * W.L, v);
    const wing = (list, w, edgeW) => { for (const [u0, v0, u1, v1, i] of list) {
      const B = overFeather(ctx, A(u0, v0), A(u1, v1), w, dark[i % 4], 'rgba(24,14,8,0.6)', { tip: 0.6, from: 0 });
      stroke(ctx, B.up.slice(1, 5).map(([x, y]) => [x, y + edgeW * 0.6]), cream, edgeW);
    } };
    wing([0, 1, 2, 3].map((i) => [0.3, 4 - i, 1.0 - i * 0.055, 5.4 - 2.2 * i, i]), 4.4, 0.4);
    wing([3, 2, 1, 0].map((i) => [0.24, -3.4 + 2.2 * i, 0.86 - 0.05 * i, -2.6 + 2.6 * i, i + 1]), 4.2, 0.5);
    wing([5, 4, 3, 2, 1, 0].map((i) => [0.16, -4 + 1.8 * i, 0.62 - 0.045 * i, -4 + 2.3 * i, i + 2]), 3.7, 0.6);
    // おおい羽: ほそ長い 羽。よこの ふちの うすい 線が せなかの すじと 同じ むきに ながれる
    const cov = [A(-0.05, -4), A(0.1, -6), A(0.36, -5.4), A(0.4, -1), A(0.34, 5), A(0.2, 7), A(0.04, 5.4), A(-0.05, 1)];
    const flow = (x, y) => W.ang + 0.1 + (y + 1) * 0.03;
    tiles(ctx, cov, 3.6, flow, () => dark[Math.floor(rc() * 4)], null, 2354, { long: 2.2, edge: 'rgba(24,14,8,0.4)' });
    slips(ctx, cov, 2.6, flow, 7, 0.4, cream, 2345);
    // 目の うしろの はだ: あお → 白 → オレンジ。目の まわりも あおい わ。うしろへ ほそく とがり、上下の ふちには 羽の 先が かぶさる
    // （同じ はばの 帯を そのまま おくと、小さな 旗の シールに 見えた）
    disc(ctx, -44.2, -15.2, 3, '#3a80cc', null);
    const skin = [[-45.6, -16.8], [-43, -17.9], [-40, -17.2], [-37.4, -17], [-34.6, -14.6], [-32.4, -13], [-28.6, -8.8, 1], [-32.6, -9.4], [-35, -11], [-38, -11.9], [-40.6, -13.4], [-44, -12.8]];
    shape(ctx, skin, lgrad(ctx, -44, -15.6, -31, -10.8, ['#2f74c8', '#3f8ad8', '#5aa0e0', '#e6edf0', '#f7b878', '#f39440', '#ef8430', '#e87726']), null);
    furFlow(ctx, skin, 24, 1.2, 0.5, 'rgba(60,40,40,0.25)', 2358, 0.9, 0.25);
    const over = [[], [], []];
    const ro = seeded(2359);
    for (const [x, y] of resample([[-43.4, -18.2], [-40, -17.8], [-37, -17], [-34, -14.8], [-31.8, -12.8], [-30, -10.4]], 26)) over[0].push([[x - 0.9, y - 0.5 - ro() * 0.5], [x + 0.8 + ro() * 0.9, y + 0.3 + ro() * 1.1]]);
    for (const [x, y] of resample([[-43.6, -12.4], [-40.4, -12.9], [-37.6, -11.4], [-34.6, -11.2], [-32, -9.4]], 15)) over[1 + Math.floor(ro() * 2)].push([[x - 1.1, y + 1], [x + 0.7 + ro() * 0.6, y + 0.3 - ro() * 0.7]]);
    strokeAll(ctx, over[0], '#3c2a1d', 0.5);
    strokeAll(ctx, over[1], '#5a4130', 0.42);
    strokeAll(ctx, over[2], '#e6d8ba', 0.42);
    // くちばしの ねもとの 毛（まるい さかいの 線を かくす）と、はだの ふちに かかる みじかい 羽
    const r = seeded(2353);
    // 先の とがった ほそい 毛を、くちばしの かたむきに そわせる（同じ 太さの まっすぐな 線だと、ぬい目に 見えた）
    for (let i = 0; i < 64; i++) {
      const y = -17 + r() * 5.4;
      const x = -41 - 8.4 * Math.sqrt(1 - ((y + 14) / 6.2) ** 2) + r() * 1.5; // かおの まるい ふちの すぐ 内がわから はえる
      const l = 1.8 + r() * 1.6;
      const g = frame([x, y], [x - l, y + l * (0.06 + Math.max(0, -11 - y) * 0.024)]);
      shape(ctx, [g.at(0, -0.2), g.at(l * 0.5, -0.15), [...g.at(l, 0), 1], g.at(l * 0.5, 0.15), g.at(0, 0.2)], y < -15.4 ? '#3c2a1d' : ['#d8c7a4', '#b9a27a', '#6a5138'][i % 3], null);
    }
    birdEye(ctx, -44.2, -15.2, 2, { iris: '#e6c04a', pupil: 0.58, rim: 'rgba(20,14,10,0.95)' });
  },
};

// ---------- ツメバケイ（おとな。川の 上の 葉の ある えだで、つばさを 半分 ひらいて つりあいを とる。真横・左むき） ----------
// 資料の 数字: 全長 60〜70cm（しっぽ 4わり くらい）。小さな あたま・ほそ長い くび・おもい からだ・はばの ひろい つばさと しっぽ。
//   → あたま 14（くちばしを のぞく）・くび 20・からだ 40・しっぽ 50。かんむりばねは あたまと 同じ くらい〜すこし 長い。
// たたんだ つばさだと かげが キジに なるので、いつもの すがた（不器用に つばさを ひろげて えだを つかむ）で 描く:
//   むこうの つばさは 上へ、てまえの つばさは うしろへ。2まいを 同じ むきに すると 1まいの 大きな 扇に 見えた ので はなす。
// ヤツガシラ（ほそい くちばし・つばさの しま・まとまった 扇の かんむり）とは、ばらばらの とげの ような かんむりと 太い くちばしで 分ける。
// おとなの つばさには つめを 描かない（つめは ヒナの 絵だけ）
const HOA_BODY = [
  { e: [-34, -33, 8, 6.6, 0.1] },
  { c: [-31, -31, 5, -24, -16, 5.4] },
  { c: [-24, -16, 5.6, -13, -3, 11] },
  { e: [-3, 3, 21, 13.6, 0.16] },
  { c: [4, 4, 12, 20, 9.4, 6] },
  { e: [2, 15, 7, 4.6] },
];
// 半分 ひらいた つばさ 1まい。shoulder → wrist → tip = かた → 手くび → 手の 先（前の ふちの 線）。
// prim / sec = かざきり羽 1まいずつの [むき, 長さ]（前 → うしろ）。長さは 前から 3〜5まいめが いちばん 長く、次列は 1だん みじかい。
// 羽は 先だけ はなし、内がわは かさねる（1つの 点から 出したり、先を 同じ まるさで そろえると、クジャクの 扇や 花に 見えた）
function openWing(ctx, { shoulder, wrist, tip, prim, sec, ws = 1 }, c, seed) {
  const r = seeded(seed);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // k = おおい羽の 長さの わりあい（手の おおい羽は みじかい）
  const quills = [
    ...prim.map(([a, l], i) => ({ p: mix(tip, wrist, i / (prim.length - 1)), a, l, k: 0.72 })),
    ...sec.map(([a, l], i) => ({ p: mix(wrist, shoulder, (0.88 * (i + 0.6)) / sec.length), a, l, k: 1 })),
  ];
  const at = (q, t) => [q.p[0] + Math.cos(q.a) * q.l * t, q.p[1] + Math.sin(q.a) * q.l * t];
  const lines = [];
  quills.forEach((q, i) => {
    const isP = i < prim.length;
    const pool = isP ? c.prim : c.sec;
    const col = pool[i % pool.length];
    const e = at(q, 1);
    const B = overFeather(ctx, q.p, e, (isP ? 6.4 : 7.4) * ws, c.flat ? col : lgrad(ctx, ...q.p, ...e, [col, col, col, isP ? c.primTip : c.secTip]), c.edge, { tip: isP ? 0.34 : 0.66, base: 0.8, bend: isP ? -1.3 : -0.8, from: 1, ew: 0.34 });
    lines.push([B.f.at(3, -0.2), B.f.at(q.l * 0.5, isP ? -1.2 : -0.7), B.f.at(q.l * 0.95, 0)]);
  });
  strokeAll(ctx, lines, c.shaft, 0.36);
  // おおい羽 3れつ: 羽の 先の ならぶ 線の 上を、はばの 3ぶんの 2ずつ すすんで 1まいずつ おく。
  // （羽の 数を 決めて ならべると 手くびの ところに つまって、じゃばらの ホースに 見えた）
  const q2 = (u) => {
    const i = Math.min(quills.length - 2, Math.floor(u));
    const [a, b] = [quills[i], quills[i + 1]];
    const t = u - i;
    return { p: mix(a.p, b.p, t), a: a.a + (b.a - a.a) * t, l: a.l + (b.l - a.l) * t, k: a.k + (b.k - a.k) * t };
  };
  for (const [t1, w, rw, tl] of [[0.47, 6.8, 0.42, 0.26], [0.31, 5.8, 0.34, 0.22], [0.18, 4.6, 0.24, 0.17]].slice(0, c.flat ? 2 : 3)) {
    const wd = w * ws;
    let rest = wd * 0.3;
    for (let i = 0; i < quills.length - 1; i++) {
      const a = at(quills[i], t1 * quills[i].k);
      const b = at(quills[i + 1], t1 * quills[i + 1].k);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let u = rest;
      for (; u < L; u += wd * (0.62 + r() * 0.12)) {
        const q = q2(i + u / L);
        const t = t1 * q.k * (0.95 + r() * 0.1);
        rimFeather(ctx, at(q, Math.max(0.02, t - tl)), at(q, t), wd, c.cov[Math.floor(r() * c.cov.length)], c.covFringe, t1 < 0.25 ? null : c.edge, { rw, ew: 0.24, tip: 0.72 });
      }
      rest = u - L;
    }
  }
  // 前の ふち: かた → 手くび → いちばん 前の かざきり羽 を 1本の なめらかな 帯で つつむ（小さな こげちゃの 羽）
  const first = quills[0];
  const n = 26;
  // 骨の 線から 羽の はばの ぶんだけ 前へ 出す（骨の 上に 線を ひくと、帯の 前に 羽が はみ出て ぎざぎざに 見えた）
  const bone = resample([shoulder, mix(shoulder, wrist, 0.55), mix(wrist, tip, 0.12), tip, at(first, 0.16), at(first, 0.5)], n);
  const lead = bone.map(([x, y], i) => {
    const f = frame(bone[Math.max(0, i - 2)], bone[Math.min(n - 1, i + 2)]);
    const d = 4.1 * ws * Math.min(1, 0.3 + i * 0.08);
    return [x + Math.sin(f.ang) * d, y - Math.cos(f.ang) * d];
  });
  // d = 帯の はば（先へ ほそく なる）
  const band = (d) => lead.map(([x, y], i) => {
    const f = frame(lead[Math.max(0, i - 1)], lead[Math.min(n - 1, i + 1)]);
    const h = d * Math.min(1, 0.55 + i * 0.09, (n - 1 - i) / 9);
    return [x - Math.sin(f.ang) * h, y + Math.cos(f.ang) * h];
  });
  const strip = [...lead, ...band(c.strip).reverse()];
  shape(ctx, strip, c.cov[1], null);
  // 小さな 羽の ふちは 1つの パスで まとめて ひく。先は 手の ほうを むく（むきは いちばん 近い ふちの 線に あわせる）
  const angs = lead.map((q, i) => { const a = lead[Math.max(0, i - 1)]; const b = lead[Math.min(n - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]) + 0.3; });
  scales(ctx, strip, 3, (x, y) => {
    let m = 0;
    let d = 1e9;
    for (let i = 0; i < n; i += 2) {
      const e = (lead[i][0] - x) ** 2 + (lead[i][1] - y) ** 2;
      if (e < d) [d, m] = [e, i];
    }
    return angs[m];
  }, c.stripLine, seed + 1, { w: 0.3 });
  // 小翼羽: 手くびから 前の ふちに そって 2まい かさなる
  const near = band(2.6);
  for (const [i0, i1, d, k] of [[13, 20, 1.7, 2], [12, 18, 0, 1]]) {
    const [a, b] = [near[i0], near[i1]];
    const g = frame(a, b);
    overFeather(ctx, g.at(0, d), g.at(g.L, d * 0.6), 2.7 * ws, c.cov[k], c.stripLine, { tip: 0.5, base: 0.5, from: 1, ew: 0.3 });
  }
  stroke(ctx, lead, c.edge, 0.45);
}
// 葉 1まい（先の とがった だ円。まんなかの すじ）
function leaf(ctx, x, y, a, L, w, col) {
  const f = frame([x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]);
  const pts = [[...f.at(0, 0), 1], f.at(L * 0.28, -w * 0.46), f.at(L * 0.62, -w * 0.42), [...f.at(L, 0), 1], f.at(L * 0.62, w * 0.42), f.at(L * 0.28, w * 0.46)];
  shape(ctx, pts, lgrad(ctx, ...f.at(L * 0.4, -w * 0.5), ...f.at(L * 0.4, w * 0.5), col), 'rgba(44,72,28,0.75)', 0.32);
  ctx.beginPath();
  ctx.moveTo(...f.at(0, 0));
  ctx.lineTo(...f.at(L * 0.94, 0));
  for (const t of [0.24, 0.42, 0.6, 0.76]) for (const s of [-1, 1]) {
    ctx.moveTo(...f.at(L * t, 0));
    ctx.lineTo(...f.at(L * (t + 0.13), s * w * 0.32));
  }
  ctx.strokeStyle = 'rgba(232,244,196,0.5)';
  ctx.lineWidth = 0.3;
  ctx.stroke();
}
const LEAF = ['#8fb35a', '#6f9a44', '#547e34'];
const hoatzin = {
  group: 'hoatzin', level: 3, similar: ['pheasant', 'cuckoo', 'hoopoe'],
  box: [-58, -66, 66, 46],
  draw(ctx) {
    const edge = '#3e2618';
    const legF = '#6e6660';
    const legE = '#2e2824';
    // えだと 葉（葉は 左の はしと 右の 下だけ。足と しっぽの まわりは あける）
    stroke(ctx, [[-46, 36], [-52, 34], [-56, 30]], '#7c6a4c', 1.4);
    leaf(ctx, -46, 37, 2.5, 13, 6.4, LEAF);
    leaf(ctx, -53, 33, -2.2, 12, 5.8, LEAF);
    leaf(ctx, -50, 35, -1.3, 11, 5.6, LEAF);
    leaf(ctx, 34, 33.6, 0.95, 13, 6, LEAF);
    perch(ctx, -46, 36.4, 37, 33, 2.4, 1.5, 2410, { stops: ['#a89676', '#867252', '#62523a'], edge: 'rgba(60,46,30,0.8)' });
    leaf(ctx, -40, 37.4, 1.9, 11, 5.4, LEAF);

    // むこうの つばさ（上へ あげる。すこし くらい）。ほそく たばねると せなかから 小さな つばさが はえた ように 見えた ので、てまえと 同じ くらい ひろく ひらく
    openWing(ctx, {
      shoulder: [-7, -8], wrist: [-10, -27], tip: [-7.4, -34], ws: 1,
      prim: [[-1.5, 22], [-1.42, 26.6], [-1.34, 29.4], [-1.26, 30.6], [-1.17, 30.8], [-1.08, 30.4], [-0.98, 29.4], [-0.88, 28]],
      sec: [[-0.82, 25], [-0.72, 24.6], [-0.62, 24.4], [-0.52, 24], [-0.4, 23]],
    }, {
      prim: ['#93482a', '#9f5030', '#8a4226'], sec: ['#4c3224', '#543829'], flat: true, shaft: 'rgba(60,26,14,0.55)', strip: 4.4,
      edge: 'rgba(42,22,12,0.8)', cov: ['#443226', '#4c382a', '#564032'], covFringe: '#a8916c', stripLine: 'rgba(168,145,108,0.55)',
    }, 2411);
    // しっぽ: はばの ひろい 羽を すこし ひらく。こげちゃに みどりがかった つや、先は ひろい クリーム色の 帯
    const tail = frame([15, 8], [62, 27]);
    [[0.2, 47], [-0.2, 47.6], [0.13, 49], [-0.12, 49.6], [0.04, 50.6], [-0.04, 50.4]].forEach(([da, l], i) => {
      const a = tail.ang + da;
      const b = [15 - Math.sin(a) * da * 14, 8 + Math.cos(a) * da * 14];
      // クリーム色で ぬった 上に、こげちゃを 帯の 手前まで かさねる（切りぬき clip を 使うと 重い）。帯は しっぽ ぜんたいで 1つの 弧に つづく
      const e = [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l];
      const B = overFeather(ctx, b, e, 9.6, lgrad(ctx, ...frame(b, e).at(l * 0.8, 0), ...e, ['#e9d6a6', '#f3e6c0', '#f7edd0']), null, { tip: 0.85, base: 0.6 });
      shape(ctx, [...B.up.slice(0, 3), B.f.at(l * 0.79, -4.6), B.f.at(l * 0.815, -2.4), B.f.at(l * 0.822, 0), B.f.at(l * 0.815, 2.4), B.f.at(l * 0.79, 4.6), ...B.dn.slice(2)], ['#3c2f26', '#443529', '#40332a', '#4a3a2d', '#46372b', '#3f3228'][i], null);
      stroke(ctx, [B.f.at(4, 0), B.f.at(l * 0.97, 0)], 'rgba(30,20,12,0.45)', 0.4);
      stroke(ctx, [...B.up, B.f.at(l, 0), ...B.dn], 'rgba(24,16,10,0.85)', 0.28);
    });
    // 足（みじかい ふしょ・大きな ゆびで えだを にぎる）
    for (const [hx, x, y, col] of [[7, 8.4, 32, '#5b544f'], [-6, -8.4, 33, legF]]) {
      bentLeg(ctx, [hx, 13], [hx + 3.4, 23.4], [x, y], 3.4, col, legE, { rings: 4, tibia: 1.7 });
      toes(ctx, [[[x, y], [x + 3.4, y + 0.2], [x + 5.8, y + 3]], [[x, y], [x - 2, y + 0.4], [x - 2.8, y + 4]], [[x, y], [x - 4.4, y - 0.5], [x - 7, y + 2.8]], [[x, y], [x - 5.4, y - 1.2], [x - 10, y + 1]]], 2.8, col, legE, { hook: [0.2, 2] });
    }
    // かんむりばね: 1本ずつ はなれた 長い とげの ような 羽。おでこから うなじまで、長さと むきを ばらばらに（あかちゃいろ → 先は くろっぽい）
    const crest = (list) => { for (const [x, y, a, l] of list) {
      const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      overFeather(ctx, [x, y], e, 2, lgrad(ctx, x, y, ...e, ['#b98250', '#a9672f', '#8f4a22', '#3e2214']), 'rgba(70,30,12,0.75)', { tip: 0.1, from: 0, base: 0.9, bend: l * 0.05 * (x < -34 ? -1 : 1), ew: 0.22 });
    } };
    // （ふとい 羽を 顔の まわり ぜんぶに ひろげると、お日さまの 絵や 紙の かんむりに 見えた。ほそい 羽を おでこ〜うなじだけに たて、まじわらせる。
    // まばらな 線だと 棒を さした ように 見えた ので、ねもとは かさねて 先だけ ばらばらに する。ほのおの ような オレンジに すると 不死鳥に 見えた）
    crest([[-27.6, -34.4, -0.5, 13], [-28.4, -35.2, -0.46, 14.6], [-29.2, -36, -0.86, 15], [-29.8, -36.4, -0.72, 21.6], [-31, -37.2, -1.16, 19], [-31.8, -37.6, -0.94, 22.4], [-33, -38, -1.34, 16], [-33.8, -38, -1.22, 21.8], [-35, -38, -1.62, 18.6], [-36, -37.8, -1.4, 19.6], [-37.2, -37.6, -1.86, 13.4], [-38.2, -37, -1.62, 16], [-39.6, -36, -1.96, 10.6], [-40.6, -35.4, -1.8, 7], [-28, -34.8, -0.64, 16], [-30.4, -36.8, -1.02, 20.4], [-32.6, -38, -1.1, 21.4], [-34.4, -38, -1.44, 20.6], [-36.6, -37.8, -1.72, 17], [-27.4, -33.6, -0.3, 11.4]]);
    // くちばし（みじかく 太い。ニワトリに にる）
    beak(ctx, [[-36, -36.6], [-42, -36], [-46.6, -33.6], [-49.4, -29.8, 1], [-45.4, -30.6], [-36, -31.2]], [[-36, -31.2], [-45.4, -30.6], [-48, -30, 1], [-44.6, -28.4], [-36, -27.8]],
      lgrad(ctx, -40, -37, -46, -30, ['#a39e98', '#7c7772', '#57534f']), '#8a847d', '#2c2826', { nostril: [-43.4, -33.4, 0.9, 0.45], shine: [[-41, -35], [-46, -32.6]] });

    const body = bodyLine(HOA_BODY);
    shape(ctx, body, lgrad(ctx, -24, -16, 8, 20, ['#dfc08a', '#d9b07a', '#b8703e', '#96482a']), null);
    within(ctx, body, () => {
      // むね〜くびの 前（うすい クリーム色）から おなか（あかぐり色）へ
      furFlow(ctx, [[-32, -24], [-22, -18], [-12, 6], [-20, 8], [-30, -8]], 90, 3, 1.2, 'rgba(250,234,196,0.6)', 2420, 0.4, 0.45);
      tiles(ctx, [[-14, 4], [4, 4], [20, 8], [18, 20], [2, 24], [-14, 16]], 5.8, 0.4, (x) => (x < -8 ? '#b06a3c' : '#97492a'), 'rgba(222,160,110,0.45)', 2421, { w: 0.3, long: 1.5 });
      // くびの うしろ・せなか: こげちゃの 羽に クリーム色の たての すじ（羽の まんなか）
      const rc = seeded(2422);
      // （まんなかは つばさの つけねの 羽が あとから かぶさるので、くびの うしろと こしだけ 描く）
      for (const [pts, a, sd] of [[[[-30, -36], [-22, -34], [-14, -19], [-9, -14], [-9, -2], [-14, -3], [-20, -10], [-27, -24]], 1.1, 2423], [[[4, -11], [18, -5], [22, 6], [4, 4]], 0.35, 2434]]) {
        tiles(ctx, pts, 5.2, a, () => ['#4e3a2a', '#594332', '#443122'][Math.floor(rc() * 3)], null, sd, { edge: 'rgba(40,24,14,0.55)', long: 2 });
        slips(ctx, pts, 3.3, () => a, 5.4, 0.62, '#f0dfb4', sd + 5);
      }
      // くびの よこ: うすちゃいろに こい すじ
      tiles(ctx, [[-36, -27], [-28, -28], [-20, -10], [-12, 0], [-18, 4], [-26, -8], [-33, -22]], 4.5, (x) => 1.25 - (x + 30) * 0.02, '#e3c793', 'rgba(130,84,46,0.55)', 2424, { w: 0.3, long: 2, core: 'rgba(112,72,42,0.55)' });
      // あたまの 上（かんむりの ねもと）
      furFlow(ctx, [[-42, -36], [-38, -41], [-28, -40], [-25, -32], [-29, -33], [-36, -36.4]], 60, 3, -0.9, '#b5682e', 2425, 0.5, 0.6);
    });
    volume(ctx, body, { dark: 0.13, wide: 3.6, light: 0.07 });
    edgeWhere(ctx, body, (x, y) => !(x < -39 && y > -38 && y < -27) && !(x < -24 && y < -34) && x < 21, edge, 0.45);
    // もも: あかぐり色の 羽が すねの 上を つつみ、おなかの 線を こえて 出る
    drumstick(ctx, [[7, 12], [8.6, 16], [9.6, 19.6]], [12, 9, 4.6], ['#8e4529', '#86402a', '#74351f'], edge, 'rgba(206,140,96,0.5)', 2435);
    drumstick(ctx, [[-6.4, 10], [-5, 15.6], [-3.4, 20]], [13, 9.6, 5], ['#a5562f', '#9a4a2b', '#874023'], edge, 'rgba(222,160,110,0.55)', 2437);
    // かんむりの ねもと: ほそい 毛を かさねて、長い 羽が あたまから はえて いる ように する（ないと とげを さした ように、みじかい 羽を ならべると 花びらに 見えた）
    const cr = seeded(2438);
    const root = [[], [], []];
    const scalp = resample([[-40.8, -34.8], [-38, -36.4], [-34.6, -37.4], [-31, -36.6], [-28.6, -34.4], [-27.2, -31.8]], 40);
    for (let i = 0; i < 110; i++) {
      const k = Math.floor(cr() * 40);
      const [x, y] = scalp[k];
      const a = -1.96 + k * 0.042 + (cr() - 0.5) * 0.3;
      const l = 3 + cr() * cr() * 7;
      root[i % 3].push([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]]);
    }
    root.forEach((l, i) => strokeAll(ctx, l, ['#b9743c', '#8f4a22', '#cf9358'][i], [0.5, 0.4, 0.34][i]));
    // あおい はだの かお: くちばしの ねもとから 目の うしろまで
    const face = [[-43, -34], [-39.6, -36.8], [-35, -38], [-31, -36.8], [-28, -33.4], [-29.4, -30.6], [-33, -29.4], [-36.4, -28], [-40, -29], [-42.6, -31]];
    shape(ctx, face, rgrad(ctx, -35, -34, 8, ['#5cb4ea', '#3a92d6', '#2a74bc']), 'rgba(24,60,100,0.6)', 0.3);
    within(ctx, face, () => furFlow(ctx, face, 26, 1.4, 0.3, 'rgba(20,70,130,0.35)', 2426, 1.2, 0.3));
    const br = seeded(2427);
    const fringe = [[], []];
    for (const [x, y] of resample([[-39, -37.6], [-34, -38.6], [-30, -37], [-27.4, -33.6], [-28.6, -30.2], [-32.6, -28.8], [-37, -27.4]], 40)) fringe[Math.floor(br() * 2)].push([[x + 0.5, y + (y < -34 ? -0.7 : 0.7)], [x - 0.3 - br() * 0.8 + (x + 35) * -0.12, y + (y < -34 ? 1 : -1) * (0.2 + br() * 1.1)]]);
    strokeAll(ctx, fringe[0], '#c98a4a', 0.4);
    strokeAll(ctx, fringe[1], '#8a5a34', 0.4);
    birdEye(ctx, -35, -33.8, 2.3, { iris: '#c8201e', pupil: 0.46 });
    // まつげ（ツメバケイの 目には はっきりした まつげが ある）
    for (const [dx, dy, a] of [[-1.9, -1.5, -2.2], [-0.8, -2.2, -1.8], [0.5, -2.3, -1.4], [1.7, -1.7, -0.9]]) stroke(ctx, [[-35 + dx, -33.8 + dy], [-35 + dx + Math.cos(a) * 1.1, -33.8 + dy + Math.sin(a) * 1.1]], '#1a120e', 0.26);

    // てまえの つばさ（かたから うしろへ 半分 ひらく）
    openWing(ctx, {
      shoulder: [-10, -3], wrist: [8, -22.6], tip: [16.4, -25],
      prim: [[-0.1, 35], [-0.06, 41.6], [0, 45.8], [0.04, 47], [0.1, 46.4], [0.16, 45], [0.2, 43], [0.26, 41], [0.31, 39], [0.36, 37]],
      sec: [[0.41, 32], [0.45, 32.6], [0.48, 32], [0.52, 32], [0.55, 31.2], [0.58, 30.6], [0.61, 29.6], [0.64, 28.6]],
    }, {
      prim: ['#a5542f', '#ae5d36', '#9a4b29'], sec: ['#6b4530', '#775038'], primTip: '#6a3a22', secTip: '#38291e', shaft: 'rgba(70,30,16,0.55)', strip: 6,
      edge: 'rgba(48,26,14,0.8)', cov: ['#4a3729', '#54402f', '#5f4937'], covFringe: '#e6d4a8', stripLine: 'rgba(226,206,160,0.6)',
    }, 2430);
    // かた: せなかの 羽を つばさの ねもとへ かぶせる（つばさを はりつけた ように 見せない）
    const rs = seeded(2431);
    tiles(ctx, [[-15, -8], [-8, -15], [0, -20], [5, -16], [6, -6], [4, 3], [-6, 4], [-13, 0]], 5.6, (x, y) => 0.5 + (y + 8) * 0.03, () => ['#4e3a2a', '#594332', '#443122'][Math.floor(rs() * 3)], 'rgba(40,24,14,0.5)', 2432, { w: 0.25, long: 1.9 });
    slips(ctx, [[-16, -8], [-8, -16], [0, -21], [6, -16], [7, -6], [5, 4], [-6, 5], [-14, 0]], 3.5, (x, y) => 0.5 + (y + 8) * 0.03, 6, 0.75, '#f0dfb4', 2433);
  },
};

// ---------- ツメバケイ 2まいめ（つばさの つめで きを のぼる ヒナ） ----------
// 資料: こい ちゃいろの うすい 綿毛。つばさ 1つに つめが 2本（1ばんめと 2ばんめの ゆび）。つばさの つめ・大きな 足・くびを つかって えだを のぼる。
// ここでは 半分 ひらいた つばさを 前へ 出し、まがりかど（手くび）の 小さな 2本の つめを えだに かける。両足とも えだに つける。
// つめは ゆびの つめらしい 小ささ（足の つめの 2ばい くらい）に する。大きく すると、3本めの 足・かぎの 手・2つめの くちばしに 見えた。
// つばさは かた → ひじ → 手くびの 形を 見せ、羽は うしろへ ながす（下へ まっすぐ たらすと、ふさの ついた そでの うでに 見えた）
const CHICK_BODY = [
  { e: [-15, -30, 10.6, 9, 0.15] },
  { c: [-11, -25, 6.6, -3, -13, 7.4] },
  { c: [-3, -13, 8, 6, -4, 11.6] },
  { e: [9, -1, 17, 12.4, 0.5] },
  { c: [18, 4.6, 8.4, 27.6, 9.2, 1.8] }, // こしは しっぽの むきへ ほそく なる（太いまま 切ると かどが できた）
];
const chickBranch = (x) => 14.4 + (x + 4) * 0.5; // えだの 上の ふちの 高さ
const hoatzinChick = {
  box: [-49, -46, 47, 46],
  draw(ctx) {
    const edge = '#1c120c';
    const legF = '#6f625a';
    const legE = '#2a211c';
    const down = ['#4a3426', '#3e2a1e', '#543c2c'];
    // えだ（ななめ。うすい 色に して、こい つめが よく 見える ように）
    leaf(ctx, 32, 34, 1.35, 11, 5.4, LEAF);
    leaf(ctx, -44, -4.4, -2.5, 10, 5, LEAF);
    perch(ctx, -46, chickBranch(-46) + 2.6, 45, chickBranch(45) + 3, 2.3, 3, 2440, { stops: ['#cdbd9c', '#b09e7c', '#8a7858'], edge: 'rgba(80,64,42,0.8)' });
    // しっぽ（まだ みじかい ふさ）
    for (const [a, l] of [[0.1, 14], [0.66, 14], [0.24, 16], [0.52, 16.4], [0.38, 17]]) overFeather(ctx, [21, 7.4], [21 + Math.cos(a) * l, 7.4 + Math.sin(a) * l], 4.4, '#38261b', 'rgba(16,10,6,0.7)', { tip: 0.4, from: 0 });
    // 足（ヒナの 足は とても 大きい）。むこう → てまえ
    const foot = (hip, heel, x, w, col) => {
      const y = chickBranch(x) - 0.6;
      bentLeg(ctx, hip, heel, [x, y], w, col, legE, { rings: 3, tibia: 1.7 });
      const on = (dx, dy) => [x + dx, chickBranch(x + dx) + dy];
      toes(ctx, [[[x, y], on(4, -0.8), on(6.8, 2.4)], [[x, y], on(-1.8, 0.6), on(-2.6, 4.2)], [[x, y], on(-4.4, -0.8), on(-7.4, 2.8)], [[x, y], on(-5.6, -1.4), on(-10.4, 0.6)]], w * 0.86, col, legE, { hook: [-0.4, 1.9] });
    };
    foot([12, 6], [18.4, 14], 13, 3, '#5a4f48');
    // 綿毛: りんかくの 外へ みじかい 毛を ふぞろいに 出す
    const r = seeded(2441);
    // （太い 毛を そとむきに 立てると ハリネズミに 見えた。ほそい 毛を たくさん、からだの ながれに そって ねかせる）
    const flow = (x, y) => (x < -4 ? 0.9 : 0.45) + (y + 6) * 0.012;
    const fuzz = (pts, skip, len, per = 5) => {
      const n = pts.length;
      for (const [col, w] of [['rgba(56,38,27,0.8)', 0.36], ['rgba(112,82,60,0.7)', 0.26]]) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) for (let k = 0; k < per; k++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          const t = r();
          const x = a[0] + (b[0] - a[0]) * t;
          const y = a[1] + (b[1] - a[1]) * t;
          if (skip(x, y)) continue;
          const d = Math.atan2(y + 6 + (x < 0 ? 10 : 0), x - (x < 0 ? -8 : 8)); // からだの 中から 外への むき
          const g = flow(x, y);
          const l = len * (0.35 + r() * 0.8);
          const m = 0.42 + r() * 0.2;
          const vx = Math.cos(d) * m + Math.cos(g) * 0.75;
          const vy = Math.sin(d) * m + Math.sin(g) * 0.75;
          ctx.moveTo(x, y);
          ctx.lineTo(x + vx * l, y + vy * l);
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    };
    // むこうの つばさ: くびの うしろの かたから 綿毛の うでを みじかく のばし、その 先に みじかい 羽を 5まい つける
    // （うでを 描かずに 大きな 羽を ならべると、扇や しっぽを せなかに さした ように 見えた）
    for (const [x, y, a, l] of [[7.4, -17.4, 0.3, 9.4], [9.6, -19.8, 0.14, 10.8], [11.4, -22.4, -0.02, 11.8], [12.8, -25, -0.2, 11.8], [13.4, -27.4, -0.42, 10.4]]) {
      const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      overFeather(ctx, [x, y], e, 4.4, lgrad(ctx, x, y, ...e, ['#3b291e', '#463224', '#5a4332']), 'rgba(18,10,6,0.75)', { tip: 0.45, from: 0, bend: 0.8, shaft: 'rgba(24,14,8,0.5)' });
    }
    const farArm = ribbon([[-3, -11], [2.4, -18], [8, -24], [14, -28.4]], [13, 9.4, 7.4, 4.2], { n: 18 });
    fuzz(farArm, (x, y) => y > -14, 2);
    shape(ctx, farArm, '#3e2b1f', null);
    furFlow(ctx, farArm, 90, 2.4, -0.4, 'rgba(140,106,78,0.4)', 2447, 0.6, 0.26);
    furFlow(ctx, farArm, 90, 2.4, -0.4, 'rgba(18,10,6,0.45)', 2448, 0.6, 0.3);
    // くちばし（みじかく 太い）
    // （長く とがらせると ワシの ヒナに 見えた）
    beak(ctx, [[-17, -34.6], [-23.4, -34.2], [-27.4, -32.4], [-30, -28.8, 1], [-26.4, -29.2], [-17, -29.4]], [[-17, -29.4], [-26.4, -29.2], [-28.8, -28.7, 1], [-25.6, -27], [-17, -26]],
      lgrad(ctx, -21, -34, -28, -28, ['#8e857d', '#6c645d', '#4a4440']), '#7a726a', '#241e1a', { nostril: [-24.8, -31.9, 0.8, 0.42], shine: [[-22.4, -33], [-26.8, -31.2]] });
    const body = bodyLine(CHICK_BODY);
    fuzz(body, (x, y) => x < -23 && y > -36 && y < -22, 2.6);
    shape(ctx, body, lgrad(ctx, -16, -38, 14, 14, ['#5a4231', '#4a3426', '#38261b']), null);
    within(ctx, body, () => {
      furFlow(ctx, body, 380, 2.4, flow, 'rgba(20,12,8,0.4)', 2442, 0.7, 0.3);
      furFlow(ctx, body, 380, 2.2, flow, 'rgba(150,114,84,0.42)', 2443, 0.7, 0.26);
      smudge(ctx, '196,160,122', [[-15, -34, 8, 0.25], [6, -9, 10, 0.2]]);
    });
    volume(ctx, body, { dark: 0.14, wide: 4, light: 0.06 });
    // こしの 綿毛は しっぽの つけねへ かぶさる（からだの かどを かくす）
    const rump = [[], []];
    for (let i = 0; i < 120; i++) {
      const x = 20 + r() * 9;
      const y = 3.6 + (x - 20) * 0.42 + r() * 9.4 * (1 - (x - 20) * 0.045);
      const a = 0.42 + (r() - 0.5) * 0.5;
      const l = 2.6 + r() * 2.8;
      rump[i % 2].push([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]]);
    }
    strokeAll(ctx, rump[0], '#3b291e', 0.6);
    strokeAll(ctx, rump[1], '#5e4635', 0.34);
    // みじかい かんむりの めばえ: 綿毛に つづく ちゃいろの ほそい ふさ（オレンジの とげを 立てると 紙の かんむりに 見えた）
    for (const [x, y, a, l] of [[-20.4, -37.4, -1.5, 3.6], [-19, -38.2, -1.2, 5.2], [-17.4, -38.7, -1.02, 6.6], [-15.8, -38.8, -0.86, 7.8], [-14.2, -38.6, -0.72, 8], [-12.6, -38, -0.56, 7.8], [-11, -37, -0.4, 7.2], [-9.6, -35.8, -0.22, 6], [-16.6, -38.6, -0.6, 6], [-13.4, -38.2, -0.36, 6.4]]) {
      const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      overFeather(ctx, [x - 0.6, y + 1.8], e, 1.7, lgrad(ctx, x, y, ...e, ['#543a2a', '#6e4a32', '#8c5c38']), 'rgba(40,24,14,0.65)', { tip: 0.1, from: 0, bend: 0.6, ew: 0.2 });
    }
    foot([5.6, 5], [8.4, 13], -1.4, 3.4, legF);
    // もも: 綿毛で あしの つけねを つつむ
    const th = ribbon([[6, 0], [6, 6], [7.4, 11.4]], [13, 9.6, 5], { n: 14 });
    shape(ctx, th, lgrad(ctx, 0, -2, 0, 12, ['rgba(70,50,36,0)', '#493325', '#3b281d']), null);
    furFlow(ctx, th, 90, 2.2, 1.3, 'rgba(150,114,84,0.42)', 2444, 0.6, 0.26);
    // かおの はだ（ヒナは まだ くすんだ はいあお）
    const face = [[-25, -32], [-22, -34.4], [-18, -34.8], [-15.2, -33], [-14.4, -30.6], [-17.4, -28.6], [-20.6, -27.8], [-24.4, -29]];
    shape(ctx, face, rgrad(ctx, -19, -31.6, 7, ['#86b2ca', '#6494b0', '#4c748c']), 'rgba(30,24,20,0.5)', 0.3);
    for (const [x, y] of resample([[-23.6, -35], [-18, -36.4], [-13.6, -33.6], [-13.4, -30], [-17.4, -27.2], [-22.6, -26.6]], 46)) {
      const a = Math.atan2(-31.4 - y, -19 - x) + 0.5;
      stroke(ctx, [[x, y], [x + Math.cos(a) * (1.4 + r() * 1.4), y + Math.sin(a) * (1.2 + r() * 1.2)]], r() > 0.5 ? '#4a3426' : '#69503c', 0.34);
    }
    birdEye(ctx, -19, -31.4, 2.4, { iris: '#4a2a1a', pupil: 0.62 });
    // てまえの つばさ: かた（むねの 上）→ 手くび（前の かど）→ 羽の 先。前の ふちは 1本の 弓で、羽は 手くびの ところから うしろへ ながれる。
    const wrist = [-26, -3.6];
    // つめ 2本: 手くびの かどから ならんで 出る ほそい かぎ。先が えだの 皮に かかる。つばさより 先に 描いて、ねもとを 綿毛の 下に かくす
    // （くちばしと 同じ 長さに すると、ワシの 足や 怪獣の 手に 見えた。足の つめの 2ばい くらいまで）
    for (const [dx, dy, tx] of [[-0.8, -0.9, -31.4], [0.6, 1.5, -28]]) {
      const [x, y] = [wrist[0] + dx, wrist[1] + dy];
      const ty = chickBranch(tx) + 0.7;
      const h = ty - y;
      const L = tx - x;
      shape(ctx, [[x + 1.4, y - 0.7], [x + L * 0.5, y - 0.3], [x + L * 0.95, y + h * 0.42], [tx, ty, 1], [x + L * 0.64, y + h * 0.5], [x + L * 0.2, y + h * 0.24 + 0.4], [x + 1, y + 1.1]], lgrad(ctx, tx, ty, x, y, ['#1c130f', '#4a3c32', '#8a7a6a']), '#0e0906', 0.24);
      stroke(ctx, [[x + L * 0.15, y], [x + L * 0.5, y + 0.3], [x + L * 0.8, y + h * 0.4]], 'rgba(240,228,210,0.5)', 0.26);
    }
    // 羽: 手の 先（前）から かた（うしろ）へ。長さは まんなかが 長く、先は 1本の まるい 線に そろう
    for (const [x, y, a, l, w] of [[4, -10, 0.52, 12, 5], [0.4, -9.6, 0.56, 15, 5], [-3.4, -9.2, 0.61, 17.4, 5], [-7.2, -8, 0.66, 18.6, 5], [-11, -7, 0.71, 18.6, 5], [-14.6, -5.8, 0.77, 17.6, 5], [-18, -4.6, 0.84, 15.8, 4.8], [-21, -3.6, 0.92, 13.6, 4.4], [-23, -2.8, 1.0, 11, 4], [-24.6, -2, 1.08, 8.2, 3.4]]) {
      const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      overFeather(ctx, [x, y], e, w, lgrad(ctx, x, y, ...e, ['#4a3426', '#553e2e', '#735742']), 'rgba(18,10,6,0.75)', { tip: 0.5, from: 0, bend: 1.2, shaft: 'rgba(24,14,8,0.6)', fringe: 'rgba(170,134,100,0.45)', fringeW: 0.3 });
    }
    // 綿毛の おおい: かたで からだに とけこみ、手くびへ むかって ほそく なる
    const wing = [[8, -17], [0, -18.6], [-8, -16.6], [-16, -11.6], [-22.6, -7], [-26.8, -5.4], [-28, -3.2], [-26.4, -0.6], [-21, 0.2], [-14, -0.2], [-6, -0.8], [3, -1.4], [9, -4], [12, -10]];
    shape(ctx, wing, lgrad(ctx, -8, -17, -4, -1, ['#5c4433', '#4a3426', '#432f22']), null);
    const wdir = (x) => 1.02 - (x + 28) * 0.014; // つばさの 綿毛は 羽の のびる むきに ながれる
    furFlow(ctx, wing, 150, 2.4, wdir, 'rgba(18,10,6,0.42)', 2446, 0.6, 0.3);
    furFlow(ctx, wing, 150, 2.2, wdir, 'rgba(160,122,90,0.45)', 2445, 0.6, 0.26);
    const under = resample([[-26.4, -1], [-21, -0.2], [-14, -0.6], [-6, -1.2], [3, -1.8], [9, -4]], 30); // おおいの 下の ふち
    const tufts = [[], []];
    for (let i = 0; i < 110; i++) {
      const [x, y] = under[Math.floor(r() * 30)];
      const a = wdir(x) + (r() - 0.5) * 0.5;
      const l = 1.6 + r() ** 2 * 4.4;
      tufts[i % 2].push([[x, y - 0.6], [x + Math.cos(a) * l, y - 0.6 + Math.sin(a) * l]]);
    }
    for (const [x, y] of [[-26, -5.8], [-27, -5.2], [-27.6, -4.2], [-27.8, -3.2], [-27.4, -2.2], [-26.8, -1.2], [-25.8, -0.6]]) tufts[Math.floor(r() * 2)].push([[x + 1.4, y - 0.8], [x - 0.8 - r(), y + 0.3 + r() * 0.8]]);
    strokeAll(ctx, tufts[0], '#4a3426', 0.44);
    strokeAll(ctx, tufts[1], '#6b503c', 0.34);
    // 前の ふちの 線は 手くびから かたの 手前まで。かたの ところは 綿毛に まぎれて きえる
    stroke(ctx, wing.slice(3, 9), 'rgba(18,10,6,0.65)', 0.42);
    stroke(ctx, [[-16, -11.5], [-12, -14.2], [-8.4, -16]], 'rgba(18,10,6,0.3)', 0.36);
    const sh = [];
    for (let i = 0; i < 30; i++) {
      const t = r();
      const x = -9 + t * 18;
      const y = -16.6 - Math.sin(PI * t) * 1.6 + r() * 1.6;
      sh.push([[x, y], [x + 1.8 + r(), y + 0.6 + r() * 1.4]]);
    }
    strokeAll(ctx, sh, 'rgba(24,14,8,0.5)', 0.4);
  },
};

export const SPECIES = {
  swordbill,
  blackWoodpecker,
  frogmouth,
  roadrunner,
  hoatzin,
};

// 見分けポイントの 印の 場所（i18n/zukan/bird.js の marks と 同じ 数・同じ じゅん。描いた ところの 上）
export const MARK_POINTS = {
  swordbill: [[-36, -34], [0, -14, 1], [-2, 12], [-0.5, -6.9, 1]],
  blackWoodpecker: [[-10, -6], [-22, -46.6], [-2, -42, 1], [-16.4, -43.5]],
  frogmouth: [[-35, -33], [-14.4, -35.6, 1], [-27, -48], [-8, 1]],
  roadrunner: [[-39, -26], [50, -4], [-36.6, -13.4, 1], [-26, -1]],
  hoatzin: [[-31, -50], [-38.6, -33], [-11.3, -5.3], [58, 25]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵。marks は [見分けポイントの 番号（0から）, x, y]。かくれる すがたは 目を ほそめて いるので「きいろい おおきな め」の 印は つけない
frogmouth.alt = { ...frogmouthHide, marks: [[0, -20.4, -48.2], [2, -4.4, -52.6], [3, -3, -4]] };
hoatzin.alt = { ...hoatzinChick, marks: [] };
