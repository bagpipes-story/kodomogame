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

// ---------- クマゲラ（オス。太い みきに たてに とまり、からだを うしろへ そらして つつく まえ。真横・右むき） ----------
// 資料の 数字: 全長 46cm（しっぽ 17cm・たたんだ つばさ 24cm・くちばし 6cm。くちばしと あたまは 同じ くらいの 長さ）。
// アカゲラ・アオゲラ・コゲラと ちがう ところ: みきは ずっと 太く 右がわ、くびが ほそく 長い、からだを みきから 大きく はなす
//   （むねと みきの あいだに くさびの 形の すきま）、くちばしは 空中、しっぽだけを みきに おしつける。
// くろい からだは べた塗りだと 穴に 見えるので、あおみの ある はいいろの 羽の ふちで 羽を 1まいずつ 見せる。
// 描く ときは 左むきで 点を 決め、さいごに 左右を ひっくりかえす（ほかの 鳥と 同じ ものさしで 形を くらべる ため）
const BLACKWP_BODY = [
  { e: [15, -42.6, 9.2, 5.9, 0.06] },
  { c: [21, -43.8, 4, 32, -40.4, 0.9] }, // うなじは すこし とがる
  { c: [19.4, -39.4, 5.2, 24.6, -27, 5.8] },
  { c: [24.6, -27, 6, 21, -14, 9.8] },
  { e: [15.4, -3, 18, 10.8, 1.88] },
  { c: [10, 6, 9, 3.4, 24, 4.8] },
];
// 太い みき: 先（はし）は 絵の はじで 切れる。皮は たてに われて、ふぞろいな 長い 板に なる
function bigTrunk(ctx, x0, x1, y0, y1, seed) {
  const r = seeded(seed);
  const side = [];
  for (let k = 0; k <= 12; k++) side.push([x1 + (r() - 0.5) * 1.1 + Math.sin(k * 0.9) * 0.5, y0 + ((y1 - y0) * k) / 12]);
  side[0].push(1);
  side[12].push(1);
  const pts = [...side, [x0, y1, 1], [x0, y0, 1]];
  shape(ctx, pts, lgrad(ctx, x0, 0, x1, 0, ['#8c7e6c', '#a89a86', '#c0b4a0', '#cbbfac', '#b4a692', '#8e806c']), null);
  within(ctx, pts, () => {
    // われめ: 上から 下へ すこし くねる。となりの われめと ところどころで つながる
    for (let k = 0; k < 24; k++) {
      let x = x0 + 1.5 + ((x1 - x0 - 3) * (k + r() * 0.8)) / 24;
      let y = y0 + r() * 14;
      while (y < y1 - 6) {
        const l = Math.min(y1 - y, 9 + r() * 17);
        const line = [[x, y], [x + (r() - 0.5) * 1.6, y + l * 0.35], [x + (r() - 0.5) * 1.8, y + l * 0.7], [x + (r() - 0.5) * 2.2, y + l]];
        shape(ctx, ribbon(line, [0.2, 0.75 + r() * 0.5, 0.7, 0.2], { n: 10 }), 'rgba(72,58,44,0.62)', null);
        stroke(ctx, line.map(([a, b]) => [a - 0.75, b]), 'rgba(244,236,220,0.3)', 0.4);
        x = line[3][0];
        y += l + r() * 5;
      }
    }
  });
  stroke(ctx, side, 'rgba(66,54,42,0.85)', 0.5);
  return pts;
}
const blackWoodpecker = {
  group: 'woodpecker', level: 2, similar: ['woodpecker', 'japaneseGreenWoodpecker', 'crow'],
  box: [-31, -57, 51, 62],
  draw(ctx) {
    ctx.save();
    ctx.scale(-1, 1);
    const edge = '#050507';
    const lineC = 'rgba(112,116,136,0.5)';
    const legF = '#8b9096';
    const legE = '#33363b';
    const T = -15; // みきの ふち
    bigTrunk(ctx, -49, T, -57, 62, 2320);
    // みきに あけた 大きな 巣あな（たてに 長い だ円。下の ふちは 木の うちがわが 見える）
    // ふちは ふぞろいに: 上は 細く くらく、下は すりへって 太く あかるい（同じ はばの わに すると、ボタンや 船の まどに 見えた）
    const hr = seeded(2332);
    const hole = [[-45.4, -46.4], [-41, -44.4], [-39, -38], [-39.8, -30.6], [-44, -26.6], [-48.8, -28.6], [-50.8, -35], [-49.6, -43]].map(([x, y]) => [x + 9, y]);
    const rim = resample([...hole, hole[0]], 20).slice(0, 19).map(([x, y]) => {
      const low = Math.max(0, (y + 40) / 13); // 下へ いくほど 太い
      const m = 0.5 + low * 1.7 + (hr() - 0.5) * 0.9;
      const a = Math.atan2(y + 36.4, (x + 36.2) * 1.6);
      return [x + Math.cos(a) * m, y + Math.sin(a) * m * 1.25];
    });
    shape(ctx, rim, lgrad(ctx, 0, -47, 0, -23, ['#8a7860', '#a8957a', '#d0be9c', '#e2d2b0']), 'rgba(90,70,48,0.45)', 0.3);
    strokeAll(ctx, rim.filter((q) => q[1] > -38).map(([x, y]) => [[x - (x + 36.2) * 0.14, y - 1.2], [x + (hr() - 0.5) * 0.8, y + 0.8 + hr() * 1.8]]), 'rgba(120,96,66,0.5)', 0.35);
    shape(ctx, hole, lgrad(ctx, 0, -46, 0, -26, ['#0c0805', '#1a110a', '#2c1d12', '#5a4028']), 'rgba(50,34,20,0.7)', 0.35);
    // しっぽ（かたく とがる 長い 羽。先だけ みきに おしつける）。むこうの ものから
    for (const [x0, y0, x1, y1, col] of [[1, 20, -16.8, 50.6, '#121216'], [2.4, 21, -16.6, 55, '#18181d'], [4, 22, -15.6, 58.6, '#141419'], [6, 22, -13, 60.4, '#1c1c22']]) {
      overFeather(ctx, [x0, y0], [x1, y1], 6.2, col, 'rgba(120,124,144,0.55)', { tip: 0.1, from: 0, shaft: 'rgba(150,152,168,0.6)', ew: 0.3 });
    }
    // むこうの あし → てまえの あし。すねは くろい 羽、かかとから 先は はいいろ。ゆびは 上へ 2本・下へ 1本・よこへ 1本
    const leg = (hip, heel, foot, w, col) => {
      const [x, y] = foot;
      const toe = (hook, a, b) => Object.assign([[x + 0.4, y], [x + a[0], y + a[1]], [x + b[0], y + b[1]]], { hook });
      toes(ctx, [toe([-1.4, 1.5], [-3, 3.6], [-6.2, 7]), toe([-1.9, 0.9], [-5, 0.4], [-10, 2])], w * 0.84, col, legE);
      toes(ctx, [toe([-1.7, -0.9], [-4.2, -3.4], [-9, -6.8]), toe([-1.3, -1.5], [-2, -5], [-5, -10.6])], w * 0.84, col, legE);
      bentLeg(ctx, [heel[0] + 3.2, heel[1] - 1.1], heel, [x - 0.6, y], w, col, legE, { rings: 4 });
      // すねの 羽（かかとの すぐ 上まで くろい 羽。先は ふぞろいに おわる）
      const m = [(hip[0] + heel[0]) / 2, (hip[1] + heel[1]) / 2 + 0.8];
      const e = [heel[0] + 1.2, heel[1] - 0.8];
      shape(ctx, ribbon([hip, m, e], [13, 9, 4], { n: 14 }), '#141418', edge, 0.35);
      furFlow(ctx, ribbon([hip, m, e], [12, 8.4, 3], { n: 10 }), 20, 2.6, Math.atan2(e[1] - hip[1], e[0] - hip[0]), lineC, 2321, 0.4, 0.25);
    };
    // ふしょは みじかく 太い（ながい 棒に すると、うでを のばして はしごを もつ 人に 見えた）。かかとは うしろの 下へ しっかり まがる
    // 資料の ふしょは 4cm（全長の 11ぶんの 1）。上下の 足は 高さも まげかたも かえ、ゆびは 皮の 上へ 深く かける（ふちに かかるだけだと つかまって いない ように 見えた）
    leg([10, -3], [-4.6, -2.4], [-13.2, -7.6], 2.9, '#6f747a');
    leg([9, 9], [-4, 19.6], [-13.4, 15.4], 3.3, legF);
    // くちばし（ながい のみの 形。ねもとは きいろがかった 白、先は くろ）。みきに とどく まえ
    const upper = [[13, -46.2], [7, -45.6], [0, -44.2], [-6, -42.8], [-10.8, -41.2, 1], [-6, -41.2], [1, -41.6], [13, -42]];
    const lower = [[13, -42], [1, -41.6], [-6, -41.2], [-10.6, -41, 1], [-5.4, -39.8], [1, -38.8], [7, -38.2], [13, -38]];
    beak(ctx, upper, lower, lgrad(ctx, 7, 0, -10.8, 0, ['#f6efd2', '#f2e9c8', '#e6dab4', '#8c8678', '#2a2a2c']), lgrad(ctx, 7, 0, -10.6, 0, ['#efe5c0', '#e8dcb2', '#d6c89e', '#7c766a', '#262628']), '#4c4636', { shine: [[6, -44.6], [-1, -43.2]], ew: 0.32 });

    const body = bodyLine(BLACKWP_BODY);
    shape(ctx, body, lgrad(ctx, -4, 0, 26, 0, ['#1b1b20', '#141418', '#0f0f13']), null);
    within(ctx, body, () => {
      // 羽の ふち（むね・おなかは やわらかく、せなかは 大きめ）
      tiles(ctx, [[7, -36], [19, -36], [31, -22], [28, -8], [22, 8], [10, 26], [0, 28], [0, 6], [6, -12]], 5, 1.75, 'rgba(24,24,30,0.55)', 'rgba(116,122,146,0.34)', 2322, { w: 0.32, long: 1.3 });
      furFlow(ctx, [[13, -36], [27, -30], [31, -10], [14, 26], [-2, 26], [5, -10]], 150, 3, 1.7, 'rgba(130,136,160,0.26)', 2323, 0.4, 0.25);
      furFlow(ctx, [[1, -44], [17, -42], [23, -30], [15, -26], [7, -36]], 60, 2.2, 0.8, 'rgba(130,136,160,0.32)', 2324, 0.4, 0.22);
      smudge(ctx, '96,120,190', [[11, -17, 10, 0.3], [6, 2, 9, 0.22], [15, -36, 6, 0.22]]);
      // まっかな ぼうし: おでこ〜うなじ。下の ふちは 目の 上を とおり、羽の 先で ほつれる
      // （つるりと まるい ふちだと、水泳の ぼうしや ベレー帽に 見えた。うなじを とがらせ、ふちは 長さの ちがう 羽の 先に する）
      const cap = [[1, -52], [17, -54], [34, -46], [33, -38], [28.4, -38.4], [25, -39.4], [20, -42], [15.6, -44.6], [10.6, -45.5], [1, -45]];
      shape(ctx, cap, lgrad(ctx, 7, -51, 19, -38, ['#e2262a', '#d72026', '#cf1c22', '#c0181e', '#b0141b']), null);
      const flowC = (x) => 0.1 + Math.max(0, x - 7) * 0.05;
      const r = seeded(2327);
      const tips = [[], []];
      for (const [x, y] of resample([[7, -45.4], [10.6, -45.5], [15.6, -44.6], [20, -42], [25, -39.4], [29, -38.2]], 34)) {
        const a = flowC(x) + 0.35 + (r() - 0.5) * 0.5;
        const l = 1 + r() * 2;
        tips[Math.floor(r() * 2)].push([[x - 1, y - 0.8], [x - 1 + Math.cos(a) * l * 1.4, y - 0.8 + Math.sin(a) * l * 1.2 + 0.4]]);
      }
      strokeAll(ctx, tips[0], '#c01a20', 0.55);
      strokeAll(ctx, tips[1], '#a3141a', 0.4);
      furFlow(ctx, cap, 90, 2.6, flowC, 'rgba(255,140,120,0.45)', 2325, 0.3, 0.25);
      furFlow(ctx, cap, 80, 2.6, flowC, 'rgba(110,4,10,0.45)', 2326, 0.3, 0.25);
    });
    volume(ctx, body, { dark: 0.2, wide: 4, light: 0.07 });
    edgeWhere(ctx, body, (x, y) => !(x < 8.4 && y < -37.4) && y < 24 && !(y < -40 && x > 9), edge, 0.5);
    edgeWhere(ctx, body, (x, y) => (x > 8.4 && y < -45) || (x > 19 && y < -39), '#6e0c12', 0.45);
    // くちばしの ねもとの こまかい 毛（はなの あなの 上に ねる。太く 長いと まつげに 見えた）
    const r = seeded(2328);
    const bristle = [[], []];
    for (let i = 0; i < 40; i++) {
      const y = -46 + r() * 7.6;
      const x = 8 + r() * 1.4 + (y + 42) ** 2 * 0.04;
      bristle[y < -44.8 ? 1 : 0].push([[x, y], [x - 0.9 - r() * 1, y + (y < -42 ? 0.4 : -0.15)]]);
    }
    strokeAll(ctx, bristle[0], '#1a1a1f', 0.2);
    strokeAll(ctx, bristle[1], '#b81a20', 0.2);
    // もものつけね: おなかの 羽を かぶせて、すねが からだから つづいて 見える ように
    furFlow(ctx, [[10, 0], [10, 14], [5, 15], [3, 8], [4, 0]], 70, 3, 2.5, '#17171c', 2330, 0.5, 0.8);
    furFlow(ctx, [[10, 0], [10, 14], [5, 15], [3, 8], [4, 0]], 22, 2.6, 2.5, 'rgba(120,126,150,0.35)', 2331, 0.5, 0.25);
    // つばさ（せなかに そって たたむ。先は しっぽの 半分まで）
    const W = frame([21.6, -20], [-2, 42.6]);
    const A = (u, v) => W.at(u * W.L, v);
    const wc = (i) => ['#17171c', '#1c1c22', '#141419'][i % 3];
    for (let i = 0; i < 6; i++) {
      const k = i / 5;
      overFeather(ctx, A(0.3, 1 - 2 * k), A(1 - 0.27 * k, 0.4 - 3.4 * k), 4.8, wc(i), 'rgba(128,134,158,0.62)', { tip: 0.25, from: 0 });
    }
    for (let i = 4; i >= 0; i--) {
      const k = i / 4;
      overFeather(ctx, A(0.24, -7.6 + 8 * k), A(0.72 - 0.06 * k + 0.02 * (i % 2), -5.8 + 5.4 * k), 5, wc(i + 1), 'rgba(128,134,158,0.62)', { tip: 0.7, from: 0 });
    }
    for (let i = 6; i >= 0; i--) {
      const k = i / 6;
      overFeather(ctx, A(0.13, -8.6 + 11.4 * k), A(0.42 - 0.05 * k, -7.4 + 9.6 * k), 3.9, wc(i), 'rgba(132,138,162,0.6)', { tip: 0.8 });
    }
    for (let i = 5; i >= 0; i--) {
      const k = i / 5;
      overFeather(ctx, A(0.05, -7.4 + 10.8 * k), A(0.25 - 0.03 * k, -8 + 11.4 * k), 3.9, wc(i + 2), 'rgba(132,138,162,0.55)', { tip: 0.85 });
    }
    tiles(ctx, [A(-0.05, -6), A(0.12, -9.4), A(0.16, 3.6), A(0.02, 4.4), A(-0.06, 0)], 3.8, W.ang, '#18181d', 'rgba(128,134,158,0.4)', 2329, { w: 0.3 });
    // 目（白っぽい。ひとみは 小さく、おどろいた ような 顔つき）
    birdEye(ctx, 12.6, -42.5, 2.1, { iris: '#f2ebcb', pupil: 0.5, rim: 'rgba(8,8,10,0.95)' });
    ctx.restore();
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
// ひげの ような 羽: くちばしの ねもとから 前へ たおれて 出る ほそ長い 羽の ふさ。ねもとは かさなって 1つに まとまり、先だけ ばらける。
// （ひげを こく 密に そろえると シダの 葉や ぼうしに、はなれた 線に よこの 毛を つけると 小えだを さした ように 見えた）。list = [x, y, むき, 長さ, 色の ばんごう]
const PLUME = ['#8b8275', '#b9b1a3', '#665c51', '#d0c9bb'];
function billPlumes(ctx, list, seed) {
  const r = seeded(seed);
  const hairs = [];
  for (const [x, y, a, l, c = 0] of list) {
    const B = blade([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 1.9, { tip: 0.1, base: 0.8, bend: l * 0.08 });
    shape(ctx, B.pts, PLUME[c], 'rgba(40,34,28,0.6)', 0.22);
    stroke(ctx, [B.f.at(l * 0.1, 0), B.f.at(l * 0.8, l * 0.05)], 'rgba(36,30,25,0.6)', 0.28);
    for (let k = 0; k < 3; k++) {
      const u = l * (0.45 + r() * 0.3);
      const v = (r() - 0.5) * 1.2;
      hairs.push([B.f.at(u, v), B.f.at(Math.min(l * 1.06, u + l * (0.25 + r() * 0.2)), v * 1.9)]);
    }
  }
  strokeAll(ctx, hairs, 'rgba(70,61,52,0.75)', 0.22);
}
const FROG_BODY = [
  { e: [-6, -31.6, 18, 12.4, -0.1] },
  { c: [-16, -34, 6.4, 2.6, -35.6, 8.4] }, // 平たい あたまの 上（まるく もりあげると フクロウの あたまに 見えた）
  { c: [-15, -20, 8, -8, -14, 13] }, // のど（ひろい 口の 下）
  { c: [-2, -24, 15.6, 2.6, -4, 20] },
  { c: [3, -30, 10, 10, -12, 13] }, // うなじ（くびれを つくらない）
  { e: [2.6, 2, 24, 19.4, 1.02] },
  { c: [10, 12, 13.4, 20, 31, 6] },
  { e: [-3, 20, 7.6, 7.6] },
];
const frogmouth = {
  group: 'frogmouth', level: 2, similar: ['owl', 'kookaburra', 'fishOwl'],
  box: [-45, -58, 46, 73],
  draw(ctx) {
    const edge = '#4a443c';
    // えだ（はだかの かれえだ。しっぽの うしろを とおる）
    perch(ctx, -44, 34.4, 42, 30.6, 2.9, 2, 2360, { stops: ['#b5aa9a', '#94897a', '#6e6456'], edge: 'rgba(66,58,48,0.8)' });
    // しっぽ（中くらいの 長さ。えだの 下へ たれる。はいいろに こまかい よこじま）
    for (const [i, [x0, x1, l]] of [[21.4, 41, 66], [20, 39, 69], [18, 36.4, 71], [15.4, 33.4, 70.4], [13, 30, 67]].entries()) {
      const B = overFeather(ctx, [x0, 22], [x1, l], 6.8, ['#8f897e', '#9a948a', '#a49e93', '#aaa498', '#9c968b'][i], 'rgba(50,44,38,0.8)', { tip: 0.75, from: 0 });
      featherBars(ctx, B.f, 8, 4.6, 3.1, seeded(2361 + i), 'rgba(60,54,46,0.62)', 'rgba(236,232,222,0.5)', { w: 1 });
      stroke(ctx, [B.f.at(4, 0), B.f.at(B.f.L - 0.6, 0)], 'rgba(40,34,30,0.7)', 0.55);
    }
    // 足（小さく よわい。みじかい ふしょだけ おなかの 羽から 出る。大きな つめは ない）
    for (const [hx, x, y, col] of [[9, 8.6, 30.6, '#7c776c'], [-3, -5.4, 31.2, '#918b7e']]) {
      bentLeg(ctx, [hx, 20], [hx + 1.6, 26], [x, y], 2.6, col, '#46423a', { rings: 2 });
      toes(ctx, [[[x, y], [x + 2.4, y + 0.2], [x + 3.4, y + 2.4]], [[x, y], [x - 1.6, y + 0.2], [x - 2.2, y + 3]], [[x, y], [x - 3, y - 0.3], [x - 4.8, y + 2.6]]], 1.9, col, '#46423a', { hook: [0.1, 1.1], ew: 0.28 });
    }
    // くちばし: あたまを すこし こちらへ むけた ので、上の くちばしは まんなかの せ（ridge）で 2つの 面に 分かれ、むこうがわの 面も 細く 見える。
    // ねもとは あたまの 高さの 3ぶんの 2。はばの ひろい 三角の くさびで、先だけ 小さく かぎに なる（まるい 山なりに すると ワシや オウムに 見えた）
    // 長く とがらせると カラスや ワライカワセミに 見えた ので、出る ぶんは 高さより みじかくする。
    // まるい 弓なりに 下げると こんどは オウムに 見えた。上の 線は ほとんど まっすぐで、先だけ きゅうに 落ちて 小さな かぎに なる
    // 口の 線は 下へ ふくらんだ ゆるい 弓: 上から 見ると カエルの ように はばが ひろいので、手前の ふちは 目の 下まで とどく
    const upper = [[-10, -39], [-20, -40.2], [-27.9, -38], [-34.9, -34.4], [-40.1, -30.8], [-43.2, -26.6], [-42.8, -21.6, 1], [-40.1, -22.6], [-33.8, -19.4], [-26.2, -16.4], [-17, -14.6], [-6, -14]];
    const lower = [[-6, -14], [-17, -14.6], [-26.2, -16.4], [-33.8, -19.4], [-40.0, -22.4, 1], [-36.8, -17.6], [-30.4, -12.6], [-22, -9], [-8, -6]];
    const ridge = [[-12, -37.4], [-22.8, -37], [-30.4, -34.6], [-37.1, -30.8], [-42.5, -24]];
    shape(ctx, lower, lgrad(ctx, -34, -20, -31, -11, ['#5c574b', '#777161', '#575246']), '#2e2b24', 0.45);
    shape(ctx, upper, lgrad(ctx, -34, -38, -28, -17, ['#aca691', '#989179', '#7f7863', '#625c4b']), null);
    within(ctx, upper, () => {
      // むこうがわの 面（光が あたって あかるい）と せの 線
      shape(ctx, [...ridge, [-50, -22], [-50, -48], [-12, -50]], lgrad(ctx, -30, -42, -34, -35, ['#d3cdba', '#bcb6a2']), null);
      stroke(ctx, ridge, 'rgba(46,43,36,0.5)', 0.5);
      stroke(ctx, ridge.map(([x, y]) => [x + 0.6, y + 1.5]), 'rgba(236,230,210,0.5)', 1.2);
      // 口の ふち: うすい 帯（くちびるの ように あつい）
      stroke(ctx, upper.slice(7).map(([x, y]) => [x, y - 1.3]), 'rgba(214,206,182,0.55)', 1.6);
      shape(ctx, ell(-31, -30.4, 1.6, 0.5, 10, -0.4), 'rgba(20,16,12,0.75)', null);
    });
    shape(ctx, upper, null, '#2e2b24', 0.45);

    const body = bodyLine(FROG_BODY);
    shape(ctx, body, lgrad(ctx, -24, -30, 26, 20, ['#c2beb4', '#b0aca2', '#98938a']), null);
    within(ctx, body, () => {
      barkFeathers(ctx, [[-34, -16], [-14, -20], [2, -10], [8, 10], [12, 34], [-10, 32], [-22, 14], [-30, -4]], 1.15, 5.2, 2370, { n: 90, len: 8 });
      barkFeathers(ctx, [[-34, -46], [-14, -52], [6, -46], [18, -28], [28, -8], [27, 6], [10, 0], [2, -14], [-10, -22], [-34, -26]], (x, y) => (y < -26 ? 0.25 + (x + 30) * 0.018 : 1.05), 5, 2380, { n: 80, len: 6 });
      furFlow(ctx, [[-24, -44], [0, -48], [14, -34], [4, -30], [-10, -39], [-22, -40]], 90, 3, (x) => 0.1 + (x + 24) * 0.018, 'rgba(38,33,28,0.6)', 2398, 0.3, 0.4);
      // 目の 上の 白っぽい まゆと、目の うしろの くらい すじ
      furFlow(ctx, [[-27, -43], [-16, -44.6], [-4, -40], [2, -34], [-6, -37], [-16, -41], [-27, -40]], 70, 3.4, 0.2, 'rgba(250,247,238,0.75)', 2390, 0.3, 0.55);
      furFlow(ctx, [[-13, -36], [-2, -34], [6, -24], [0, -22], [-6, -29], [-13, -32]], 60, 3.6, 0.55, 'rgba(46,40,34,0.6)', 2391, 0.3, 0.55);
    });
    volume(ctx, body, { dark: 0.13, wide: 5, light: 0.1 });
    edgeWhere(ctx, body, (x, y) => !(x < -14 && y > -42 && y < -8) && !(y > 24 && x > 9), edge, 0.55);
    // つばさ（からだに そって たたむ。先は しっぽの なかほどまで）
    const W = frame([-1, -17], [30, 50]);
    const A = (u, v) => W.at(u * W.L, v);
    const wr = seeded(2392);
    const quill = (a, b, w, i, tip) => {
      const B = overFeather(ctx, a, b, w, ['#8d877c', '#9b9589', '#847e73', '#a39c90'][i % 4], 'rgba(44,38,32,0.75)', { tip, from: 0 });
      featherBars(ctx, B.f, B.f.L * 0.2, 3.8, w * 0.42, wr, 'rgba(62,55,47,0.55)', 'rgba(240,236,226,0.6)', { mix: 0.38 });
      stroke(ctx, [B.f.at(0, 0), B.f.at(B.f.L * 0.95, 0)], 'rgba(30,26,22,0.75)', 0.5);
    };
    for (let i = 0; i < 5; i++) quill(A(0.34, 3 - 2.4 * i), A(1 - 0.075 * i, 1.4 - 2.7 * i), 5.2, i, 0.4);
    for (let i = 4; i >= 0; i--) quill(A(0.26, -9 + 3 * i), A(0.72 - 0.035 * i, -8.6 + 3.1 * i), 5.4, i + 1, 0.7);
    // おおい羽: くろい すじは 羽ごとに 長さを かえ、白っぽい まだらは ところどころに 大きさを かえて ちらす
    // （どの 羽にも 白い だ円の 先と 赤ちゃいろの すじを つけると、つめの ある 指が ならんで いる ように 見えた）
    const pale = [];
    const dash = [];
    for (const [n, u0, u1, v0, dv, w] of [[6, 0.14, 0.47, -10, 2.7, 5.6], [6, 0.03, 0.31, -10.4, 2.7, 5.4]]) for (let i = n - 1; i >= 0; i--) {
      const B = overFeather(ctx, A(u0 - 0.004 * i, v0 + dv * i), A(u1 - 0.012 * i - wr() * 0.05, v0 + 0.6 + dv * i), w, ['#a39c90', '#958a7c', '#b0a99d', '#a09282'][Math.floor(wr() * 4)], 'rgba(44,38,32,0.6)', { tip: 0.7 });
      const L = B.f.L;
      const z = wr();
      dash.push([B.f.at(L * (0.2 + z * 0.3), 0), B.f.at(L * (0.62 + z * 0.3), (z - 0.5))]);
      const m = Math.floor(wr() * 4);
      for (let k = 0; k < m; k++) {
        const u = L * (0.5 + wr() * 0.42);
        const v = (wr() - 0.5) * w * 0.7;
        pale.push([B.f.at(u, v), B.f.at(u + 0.6 + wr() * 1.2, v + (wr() - 0.5) * 1.6)]);
      }
    }
    strokeAll(ctx, dash, 'rgba(34,30,26,0.8)', 1);
    strokeAll(ctx, pale, 'rgba(244,240,230,0.75)', 0.8);
    smudge(ctx, '156,98,58', [[...A(0.3, -4), 5, 0.36], [...A(0.38, 2.6), 4, 0.3], [...A(0.16, 1), 4, 0.24]]);
    // かた: せなかの 羽が 1ばん 上の れつへ ふぞろいに かぶさる
    barkFeathers(ctx, [A(-0.12, -6), A(-0.02, -12), A(0.16, -11.6), A(0.26, -8.6), A(0.18, -5), A(0.24, -1.4), A(0.15, 2), A(0.2, 5.4), A(0.05, 7), A(-0.08, 3)], (x, y) => W.ang + (y + 14) * 0.012, 4.8, 2394, { n: 26, len: 6 });
    // つばさの 前の ふち: かたから 下へ。かげを つけて からだの 上に のって いる ことを 見せる
    const front = [A(0.09, 6.6), A(0.14, 7), A(0.22, 7), A(0.34, 6), A(0.5, 4.8)];
    stroke(ctx, front.map(([x, y]) => [x - 0.9, y + 0.5]), 'rgba(40,34,28,0.2)', 2);
    stroke(ctx, front, 'rgba(44,38,32,0.7)', 0.45);
    // かおの 羽を くちばしの ねもとに かぶせ、その 上に ひげの ような 羽の ふさを たてる
    const fr = seeded(2395);
    const rim = resample([[-17, -40.6], [-21.4, -37], [-23.6, -32], [-23, -26.6], [-19.4, -21], [-13, -16.6]], 40);
    for (let i = 0; i < 70; i++) {
      const [x, y] = rim[Math.floor(fr() * 40)];
      const q = x + fr() * 2.4;
      stroke(ctx, [[q, y], [q - 1.6 - fr() * 2.6, y + 0.9 - fr() * 1.2]], ['#d3cec3', '#a09a8e', '#6f675c', '#b7b1a5'][i % 4], 0.42);
    }
    // 口の 線: くちばしの 先から 目の うしろの 下まで 1本で つづく。口の かどは すこし 下がる
    const gape = [[-40.1, -22.6], [-33.8, -19.4], [-26.2, -16.4], [-17, -14.6], [-8, -13.8], [-2, -12.4], [1.6, -9.4]];
    stroke(ctx, gape.slice(1).map(([x, y]) => [x, y + 1]), 'rgba(60,54,46,0.4)', 2);
    stroke(ctx, gape, '#2a261f', 1);
    const pr = seeded(2396);
    billPlumes(ctx, [
      ...Array.from({ length: 17 }, (_, i) => {
        const t = ((i * 7) % 17) / 16;
        return [-14 - 9.4 * t + pr(), -40 + 7.6 * t * t + pr(), -1.95 - 0.95 * t + (pr() - 0.5) * 0.34, 9 + pr() * 6.4 - 2 * t, i % 4];
      }),
      [-22.6, -30, 2.9, 7.4, 1], [-22, -27, 2.75, 7, 0], [-22.8, -31.6, -3.06, 7.4, 2],
    ], 2397);
    // 目（きいろく 大きい。あたまの よこに つく）。上は まぶたの 羽が すこし かぶさる
    // まぶたを くちばしの ほうへ ひくく かぶせる（まんまるに 見ひらくと フクロウの 目に 見えた）
    // （目を 大きく あたまの まんなかに おくと フクロウに 見えた。すこし 小さく、くちばしの すぐ うしろの 高い ところに おく）
    birdEye(ctx, -14.4, -31.4, 4.1, { iris: '#eeb01c', pupil: 0.46, ring: { color: '#5a5146', w: 0.6 } });
    const lid = [[-21.4, -29.6, 1], [-18.8, -32.6], [-14.4, -34.2], [-10.6, -33.8], [-7.4, -31.8, 1], [-8.4, -35], [-12, -37.4], [-17, -37], [-20.6, -33.6]];
    shape(ctx, lid, '#c6c1b5', null);
    furFlow(ctx, lid, 40, 2.2, 0.1, 'rgba(70,62,54,0.55)', 2399, 0.4, 0.3);
    stroke(ctx, [[-22, -28.8], [-18.8, -32.5], [-14.4, -34.1], [-10.6, -33.7], [-7, -31.6]], '#2a241e', 0.9);
  },
};

// ---------- ガマグチヨタカ 2まいめ（えだの ふりを して かくれる すがた） ----------
// おれた 木の えだの 先に とまり、からだを ほそく のばして くちばしを ななめ上へ むけ、目を ほそめて じっと する。
// 木と 同じ 向き・同じ 色に そろえて 1本の おれた えだに 見せる。ただし 子どもが 見つけられる ように、とりの ふちの 線だけ 木より こく する
const HIDE_BODY = [
  { e: [-7, -37, 10.8, 8.4, -1.0] },
  { c: [-4, -32, 8.4, 0.6, -15, 11.4] }, // かたは あたまより すこし ひろい（同じ はばの 筒に すると トカゲや 木ぼりの 棒に 見えた）
  { c: [0.6, -15, 11.6, 7.6, 10, 10.6] },
  { c: [7.6, 10, 10.6, 11.6, 25.4, 7.4] },
];
const frogmouthHide = {
  box: [-25, -65, 41, 74],
  draw(ctx) {
    const edge = '#38322b';
    const r = seeded(2400);
    // おれた 太い えだ（とりと 同じ かたむき。先は ささくれて おわる）
    // 木は とりの 前（左）がわに おき、しっぽは その 右へ 半分 はみ出させる（木の 上に しっぽを ぜんぶ のせると、体が 切れて しっぽだけ べつの ものに 見えた）
    const log = [[-4.4, 33, 1], [-1.6, 37.4], [0.8, 35.6, 1], [4.4, 38], [9.4, 36.6], [13.4, 37.6], [17, 34, 1], [19.6, 42], [25, 58], [30, 74, 1], [10, 74, 1], [6, 60], [-0.6, 55], [-6.6, 49.6, 1], [-5.8, 48.2], [-6.4, 46, 1], [-2.6, 48], [0.8, 48.4], [-1.6, 42.6]];
    shape(ctx, log, lgrad(ctx, 0, 54, 26, 47, ['#cfc7b9', '#b5ad9f', '#968e80', '#7f776a']), 'rgba(92,84,72,0.75)', 0.45);
    within(ctx, log, () => {
      for (let k = 0; k < 34; k++) {
        const x = -7 + r() * 30;
        const y = 30 + r() * 30;
        const l = 7 + r() * 12;
        stroke(ctx, [[x, y], [x + l * 0.16 + r(), y + l * 0.5], [x + l * 0.36, y + l]], ['rgba(70,62,52,0.55)', 'rgba(240,234,222,0.4)', 'rgba(96,86,72,0.5)'][k % 3], 0.4 + r() * 0.5);
      }
    });
    // しっぽ（えだの 右がわに そって たれる）
    for (const [i, [x0, x1, y1]] of [[17.4, 37.4, 61], [15.8, 34.6, 65.4], [14, 31.4, 66.8], [12.4, 28, 64.6]].entries()) {
      const B = overFeather(ctx, [x0, 22], [x1, y1], 6.6, ['#8f897e', '#9c968b', '#a59f94', '#9a9489'][i], edge, { tip: 0.7, from: 0, ew: 0.45 });
      featherBars(ctx, B.f, 5, 4.6, 2.9, r, 'rgba(60,54,46,0.6)', 'rgba(236,232,222,0.55)', { w: 0.9, mix: 0.45 });
      stroke(ctx, [B.f.at(2, 0), B.f.at(B.f.L - 0.6, 0)], 'rgba(40,34,30,0.7)', 0.5);
    }
    // 足: おなかの 羽から みじかい ふしょが 出て、おれた えだの 上の ふちを ゆびで つかむ（からだより 先に 描いて、ももを 羽の 下に かくす）
    for (const [hx, x, y, col] of [[15, 12.4, 36.6, '#8f8778'], [7.4, 2.4, 36, '#a59d8d']]) {
      bentLeg(ctx, [hx, 25], [hx - 0.4, 32], [x, y], 2.9, col, '#46403a', { rings: 2, tibia: 1.7 });
      toes(ctx, [[[x, y], [x + 2.6, y + 0.8], [x + 3.8, y + 3.8]], [[x, y], [x - 1.4, y + 1], [x - 1.4, y + 4.4]], [[x, y], [x - 3.4, y + 0.2], [x - 5, y + 3.8]]], 2.3, col, '#46403a', { hook: [0.3, 1.7], ew: 0.28 });
    }
    // くちばし（ななめ 上へ。1まいめと 同じく ねもとは あたまと ほとんど 同じ はば。とじた まま、おれた えだの 先の ように 見える）
    const f = frame([-9, -42], [-26, -61]);
    // v ＞ 0 が おでこ（右上）がわ
    const B = (l) => l.map(([u, v, k]) => (k ? [...f.at(u, v), 1] : f.at(u, v)));
    const upper = B([[-6, 5.4], [0, 8], [8, 6.8], [15, 4.2], [19.4, 1], [20.6, -3.4, 1], [17.4, -2.9], [9, -4.2], [0, -5.2], [-6, -5.6]]);
    const ridge = B([[-6, 5], [2, 4.6], [9, 3.4], [15.6, 1.2], [20.2, -3]]);
    shape(ctx, B([[-6, -5.6], [0, -5.2], [9, -4.2], [17.4, -2.9, 1], [13.4, -6.6], [6, -9.2], [-6, -10.4]]), '#69634f', '#2a2620', 0.45);
    shape(ctx, upper, lgrad(ctx, ...f.at(4, 4), ...f.at(4, -3), ['#9b9583', '#7d7767', '#625d4f']), null);
    within(ctx, upper, () => {
      shape(ctx, [...ridge, f.at(26, 6), f.at(8, 14), f.at(-8, 12)], lgrad(ctx, ...f.at(4, 8), ...f.at(4, 2), ['#c9c3b0', '#aea893']), null);
      stroke(ctx, ridge, 'rgba(46,43,36,0.5)', 0.5);
      shape(ctx, ell(...f.at(7, 0.6), 1.1, 0.42, 9, 0.9), 'rgba(20,16,12,0.7)', null);
    });
    shape(ctx, upper, null, '#2a2620', 0.45);
    const body = bodyLine(HIDE_BODY);
    shape(ctx, body, lgrad(ctx, -14, 0, 18, -6, ['#beb9ae', '#aca79c', '#948e84']), null);
    within(ctx, body, () => {
      barkFeathers(ctx, [[-18, -50], [0, -54], [10, -30], [24, 10], [24, 44], [8, 40], [-4, 10], [-14, -20]], (x, y) => (y < -28 ? 1.0 : 1.28), 4.2, 2401, { n: 110, len: 9 });
      // たての 長い すじ（木の かわの われめの ように、あたまから おなかまで つづく）
      for (const l of [[[-12, -34], [-9, -16], [-3, 6], [4, 26]], [[-5, -28], [-2, -10], [3, 10], [10, 32]]]) stroke(ctx, l, 'rgba(48,42,36,0.35)', 0.9);
    });
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    edgeWhere(ctx, body, (x, y) => !(x < -3 && y < -39) && y < 24, edge, 0.75);
    // つばさ（からだに ぴったり つける）
    const W = frame([3, -20], [25, 50]);
    const A = (u, v) => W.at(u * W.L, v);
    for (let i = 0; i < 5; i++) {
      const Q = overFeather(ctx, A(0.2, 4.4 - 1.7 * i), A(1 - 0.09 * i, 2.6 - 2 * i), 4.6, FROG_GREY[i % 4], 'rgba(44,38,32,0.8)', { tip: 0.45, from: 0 });
      featherBars(ctx, Q.f, 8, 4.6, 1.9, r, 'rgba(62,55,47,0.55)', 'rgba(240,236,226,0.6)', { mix: 0.4 });
      stroke(ctx, [Q.f.at(0, 0), Q.f.at(Q.f.L * 0.95, 0)], 'rgba(30,26,22,0.7)', 0.45);
    }
    // おおい羽: かたから 3だんに かさなる（つばさの 形が 見えないと、うろこの ある 筒 ＝ ヘビや 魚の からだに 見えた）
    within(ctx, body, () => {
      for (const [n, u0, u1, v0] of [[5, 0.24, 0.52, -6.6], [5, 0.1, 0.36, -7.4], [5, -0.04, 0.22, -8]]) for (let i = 0; i < n; i++) {
        const v = v0 + 2.9 * i;
        const Q = overFeather(ctx, A(u0, v), A(u1 - 0.012 * i - r() * 0.09, v + 0.5), 5, ['#a39c90', '#958a7c', '#aca599', '#9a8f80'][Math.floor(r() * 4)], 'rgba(44,38,32,0.62)', { tip: 0.6 });
        const L = Q.f.L;
        const z = r();
        stroke(ctx, [Q.f.at(L * (0.2 + z * 0.3), 0), Q.f.at(L * (0.66 + z * 0.26), z - 0.5)], 'rgba(34,30,26,0.8)', 0.9);
        if (z > 0.55) stroke(ctx, [Q.f.at(L * (0.5 + z * 0.3), -1.6), Q.f.at(L * (0.54 + z * 0.3), -0.2)], 'rgba(244,240,230,0.7)', 0.7);
      }
      barkFeathers(ctx, [A(-0.16, -1), A(-0.1, -9), A(0.08, -9), A(0.1, -4), A(0.06, 0), A(0.1, 4), A(0, 6), A(-0.1, 4)], W.ang, 4.2, 2402, { n: 16, len: 6 });
    });
    // つばさの 前の ふち（かたから 下へ 1本。となりに うすい かげ）
    const front = [A(0.02, 5.8), A(0.12, 6.8), A(0.24, 6.8), A(0.38, 6), A(0.52, 5.2)];
    stroke(ctx, front.map(([x, y]) => [x - 0.9, y + 0.4]), 'rgba(40,34,28,0.2)', 1.9);
    stroke(ctx, front, 'rgba(44,38,32,0.7)', 0.45);
    // せなかがわの ふち（つばさの 上から もう いちど。ここが ないと 木に とけて 見つけられない。線は かならず からだの ふちに そわせる）
    edgeWhere(ctx, body, (x, y) => x > 0 && y > -30 && y < 2, edge, 0.75);
    // おなかの 羽の 先: りんかくから つづいて、ふぞろいに おわる（まとめて 白い 羽を のせると、べつの かたまりを はった ように 見えた）
    for (const [x, y, l, k] of [[16.4, 26.4, 6.4, 0], [13.8, 27, 7, 1], [6.6, 25, 5.4, 2], [10.8, 26.4, 6.6, 3], [8.8, 25.4, 7, 4], [12.4, 24, 7, 0]]) {
      const a = 1.24 + (k - 2) * 0.03;
      const Q = overFeather(ctx, [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 4, FROG_GREY[k], 'rgba(50,44,36,0.6)', { tip: 0.5, from: 3, ew: 0.35 });
      if (k % 2 === 0) stroke(ctx, [Q.f.at(l * 0.3, 0.2), Q.f.at(l * 0.8, 0)], 'rgba(34,30,26,0.75)', 0.8);
    }
    within(ctx, body, () => barkFeathers(ctx, [[1, 17], [9, 17], [16, 25], [15, 29], [7, 27]], 1.28, 4, 2404, { n: 10, len: 6 }));
    edgeWhere(ctx, body, (x, y) => x < 10 && y > 14 && y < 26, edge, 0.75);
    edgeWhere(ctx, body, (x, y) => x < 9 && y > 25 && y < 29.4, edge, 0.4);
    // くちばしの ねもとの 羽と、ひげの ような 羽（上へ たつ。おれた えだの ささくれの ように 見える）
    for (let i = 0; i < 40; i++) {
      const v = -8 + r() * 15.6;
      stroke(ctx, [f.at(-2 + r() * 2, v), f.at(1.4 + r() * 2.6, v * 0.98)], ['#d8d3c8', '#8a8479', '#5a534a'][i % 3], 0.45);
    }
    billPlumes(ctx, [[-3, 8.6, -1.02, 6.6, 1], [-2.4, 8.4, -1.2, 9, 0], [-1, 8, -1.12, 11, 3], [0, 7.6, -1.5, 10, 0], [0.4, 7.2, -1.34, 12, 1], [1, 6.4, -1.7, 11, 2], [1.4, 5.4, -1.58, 9.4, 3], [1.8, 4.2, -1.86, 9.6, 0], [2, 2.6, -2.0, 8, 1], [-0.4, 7.4, -1.26, 8, 2], [1, 5.6, -1.8, 7.4, 0]].map(([u, v, a, l, c]) => [...f.at(u, v - 1.6), a, l, c]), 2403);
    // 口の 線: 目の 下まで 1本で つづく
    stroke(ctx, B([[17.4, -2.9], [9, -4.2], [0, -5.2], [-7, -5.6], [-12, -5], [-15, -6.4]]), '#2a2620', 0.85);
    // ほそめた 目: ほとんど まっすぐな 細い すじ。まんなかだけ にぶい きいろが 見える（ふとい 弓の 形だと、わらった 口や くびわに 見えた）
    const lid = B([[1.6, 1.2], [-1, 4], [-5.4, 4.8], [-10, 1.8], [-5.4, -0.4], [-1, -0.6]]);
    shape(ctx, lid, '#a19a8c', 'rgba(52,46,38,0.45)', 0.35);
    furFlow(ctx, lid, 34, 1.8, f.ang + PI, 'rgba(236,231,220,0.7)', 2405, 0.35, 0.3);
    furFlow(ctx, lid, 22, 1.8, f.ang + PI, 'rgba(60,54,46,0.6)', 2406, 0.3, 0.3);
    stroke(ctx, B([[1, 1.4], [-3.4, 2.3], [-9.2, 1.4]]), '#1d1813', 1.7);
    stroke(ctx, B([[-1.2, 1.9], [-3.8, 2.25], [-6.8, 1.8]]), '#dba42a', 0.95);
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
    const upper = [[-44, -17.4], [-49, -16.8], [-55, -15.4], [-60.4, -13.4], [-63.6, -10.4], [-63.2, -8.6, 1], [-61.2, -10.6], [-55, -12], [-44, -12.6]];
    const lower = [[-44, -12.6], [-55, -12], [-61.2, -10.6, 1], [-58, -9.6], [-52, -9.4], [-44, -9.6]];
    beak(ctx, upper, lower, lgrad(ctx, -46, 0, -63, 0, ['#5a5450', '#464240', '#2e2c2c']), lgrad(ctx, -46, 0, -60, 0, ['#7a726a', '#5c5650', '#403c3a']), '#1c1816', { nostril: [-52, -14.4, 1.3, 0.4], shine: [[-50, -15.8], [-56, -14.4], [-60.6, -12.4]] });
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
    drumstick(ctx, [[4, 3], [11.8, 9], [17.2, 15.4]], [15, 10.6, 5], ['#f0e7d4', '#eadfc8', '#ddcfb2'], edge, 'rgba(120,94,62,0.4)', 2355);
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
    for (let i = 0; i < 24; i++) {
      const y = -17.8 + r() * 9;
      const x = -47.6 + r() * 1.4 + (y + 13) ** 2 * 0.06;
      stroke(ctx, [[x, y], [x - 2 - r() * 2, y + 0.3]], y < -15.4 ? '#3c2a1d' : ['#d8c7a4', '#b9a27a', '#6a5138'][i % 3], 0.4);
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
  { c: [18, 5, 9, 25, 12, 3.6] },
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
    for (const [a, l] of [[0.16, 15], [0.72, 15], [0.3, 17], [0.58, 17.4], [0.44, 18]]) overFeather(ctx, [20, 7.6], [20 + Math.cos(a) * l, 7.6 + Math.sin(a) * l], 4.4, '#38261b', 'rgba(16,10,6,0.7)', { tip: 0.4, from: 0 });
    // 足（ヒナの 足は とても 大きい）。むこう → てまえ
    const foot = (hip, heel, x, w, col) => {
      const y = chickBranch(x) - 0.6;
      bentLeg(ctx, hip, heel, [x, y], w, col, legE, { rings: 3, tibia: 1.7 });
      const on = (dx, dy) => [x + dx, chickBranch(x + dx) + dy];
      toes(ctx, [[[x, y], on(4, -0.8), on(6.8, 2.4)], [[x, y], on(-1.8, 0.6), on(-2.6, 4.2)], [[x, y], on(-4.4, -0.8), on(-7.4, 2.8)], [[x, y], on(-5.6, -1.4), on(-10.4, 0.6)]], w * 0.86, col, legE, { hook: [-0.4, 1.9] });
    };
    foot([12, 6], [18.4, 14], 13, 3, '#5a4f48');
    // むこうの つばさ: かたから すこし 上げて つりあいを とる。羽は うしろへ ねかせ、ねもとは てまえの かたの 高さに そろえる
    // （せなかから まっすぐ 立てると、扇や しっぽを せなかに さした ように 見えた）
    for (const [x, y, a, l] of [[15, -9, 0.1, 12], [13, -12, 0.0, 14.6], [11, -15, -0.08, 16.8], [9, -18, -0.17, 18.4], [7, -20.6, -0.27, 19.4], [5, -22.6, -0.38, 19.4], [3, -24.2, -0.5, 18]]) {
      const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      overFeather(ctx, [x, y], e, 5, lgrad(ctx, x, y, ...e, ['#3b291e', '#463224', '#5a4332']), 'rgba(18,10,6,0.75)', { tip: 0.4, from: 0, bend: 1, shaft: 'rgba(24,14,8,0.5)' });
    }
    const farArm = [[-6, -14], [-4.6, -20], [-1.6, -25], [2, -27.4], [5.4, -26], [9.4, -21.4], [13.6, -16.4], [17.4, -10], [14, -2]];
    shape(ctx, farArm, '#3e2b1f', null);
    furFlow(ctx, farArm, 80, 2.4, -0.1, 'rgba(140,106,78,0.4)', 2447, 0.6, 0.26);
    furFlow(ctx, farArm, 80, 2.4, -0.1, 'rgba(18,10,6,0.45)', 2448, 0.6, 0.3);
    stroke(ctx, farArm.slice(1, 5), 'rgba(18,10,6,0.6)', 0.4);
    // くちばし（みじかく 太い）
    // （長く とがらせると ワシの ヒナに 見えた）
    beak(ctx, [[-17, -34.6], [-23.4, -34.2], [-27.4, -32.4], [-30, -28.8, 1], [-26.4, -29.2], [-17, -29.4]], [[-17, -29.4], [-26.4, -29.2], [-28.8, -28.7, 1], [-25.6, -27], [-17, -26]],
      lgrad(ctx, -21, -34, -28, -28, ['#8e857d', '#6c645d', '#4a4440']), '#7a726a', '#241e1a', { nostril: [-24.8, -31.9, 0.8, 0.42], shine: [[-22.4, -33], [-26.8, -31.2]] });
    const body = bodyLine(CHICK_BODY);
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
    fuzz(body, (x, y) => x < -23 && y > -36 && y < -22, 2.6);
    shape(ctx, body, lgrad(ctx, -16, -38, 14, 14, ['#5a4231', '#4a3426', '#38261b']), null);
    within(ctx, body, () => {
      furFlow(ctx, body, 380, 2.4, flow, 'rgba(20,12,8,0.4)', 2442, 0.7, 0.3);
      furFlow(ctx, body, 380, 2.2, flow, 'rgba(150,114,84,0.42)', 2443, 0.7, 0.26);
      smudge(ctx, '196,160,122', [[-15, -34, 8, 0.25], [6, -9, 10, 0.2]]);
    });
    volume(ctx, body, { dark: 0.14, wide: 4, light: 0.06 });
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
    const wrist = [-25.6, -7.6];
    // つめ 2本: 手くびの 前から ならんで 出る ほそい かぎ。先が えだの 皮に かかる。つばさより 先に 描いて、ねもとを 綿毛の 下に かくす
    for (const [dx, dy, tx] of [[-0.6, -1.4, -33.2], [0, 1.4, -29.2]]) {
      const [x, y] = [wrist[0] + dx, wrist[1] + dy];
      const ty = chickBranch(tx) + 0.8;
      const h = ty - y;
      const L = tx - x;
      shape(ctx, [[x + 1.4, y - 1], [x + L * 0.5, y - 0.4], [x + L * 0.96, y + h * 0.42], [tx, ty, 1], [x + L * 0.62, y + h * 0.5], [x + L * 0.2, y + h * 0.24 + 0.6], [x + 1, y + 1.6]], lgrad(ctx, tx, ty, x, y, ['#1c130f', '#4a3c32', '#8a7a6a']), '#0e0906', 0.28);
      stroke(ctx, [[x + L * 0.15, y - 0.1], [x + L * 0.5, y + 0.4], [x + L * 0.82, y + h * 0.4]], 'rgba(240,228,210,0.5)', 0.32);
    }
    // 羽: 手の 先（前）から かた（うしろ）へ。長さは まんなかが 長く、先は 1本の まるい 線に そろう
    for (const [x, y, a, l, w] of [[4, -10, 0.52, 12, 5], [0.4, -9.6, 0.56, 15, 5], [-3.4, -9.2, 0.61, 17.4, 5], [-7.2, -8.8, 0.67, 19, 5], [-11, -8.4, 0.74, 20, 5], [-14.6, -8, 0.82, 20.2, 5], [-18, -7.6, 0.92, 19.4, 4.8], [-21, -7, 1.03, 17.6, 4.6], [-23, -6.4, 1.1, 15, 4.2], [-24.4, -5.8, 1.2, 11.6, 3.6]]) {
      const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      overFeather(ctx, [x, y], e, w, lgrad(ctx, x, y, ...e, ['#4a3426', '#553e2e', '#735742']), 'rgba(18,10,6,0.75)', { tip: 0.5, from: 0, bend: 1.2, shaft: 'rgba(24,14,8,0.6)', fringe: 'rgba(170,134,100,0.45)', fringeW: 0.3 });
    }
    // 綿毛の おおい: かたで からだに とけこみ、手くびへ むかって ほそく なる
    const wing = [[8, -17], [0, -18.6], [-8, -17], [-16, -13.4], [-22.6, -10.4], [-26.8, -9.2], [-28, -7], [-26.4, -4.4], [-21, -3], [-14, -2.2], [-6, -1.4], [3, -1.4], [9, -4], [12, -10]];
    shape(ctx, wing, lgrad(ctx, -8, -17, -4, -1, ['#5c4433', '#4a3426', '#432f22']), null);
    const wdir = (x) => 1.02 - (x + 28) * 0.014; // つばさの 綿毛は 羽の のびる むきに ながれる
    furFlow(ctx, wing, 150, 2.4, wdir, 'rgba(18,10,6,0.42)', 2446, 0.6, 0.3);
    furFlow(ctx, wing, 150, 2.2, wdir, 'rgba(160,122,90,0.45)', 2445, 0.6, 0.26);
    const under = resample([[-26.4, -4.8], [-21, -3.4], [-14, -2.6], [-6, -1.8], [3, -1.8], [9, -4]], 30); // おおいの 下の ふち
    const tufts = [[], []];
    for (let i = 0; i < 110; i++) {
      const [x, y] = under[Math.floor(r() * 30)];
      const a = wdir(x) + (r() - 0.5) * 0.5;
      const l = 1.6 + r() ** 2 * 4.4;
      tufts[i % 2].push([[x, y - 0.6], [x + Math.cos(a) * l, y - 0.6 + Math.sin(a) * l]]);
    }
    for (const [x, y] of [[-26, -9.6], [-27, -9], [-27.6, -8], [-27.8, -7], [-27.4, -6], [-26.8, -5], [-25.8, -4.4]]) tufts[Math.floor(r() * 2)].push([[x + 1.4, y - 0.8], [x - 0.8 - r(), y + 0.3 + r() * 0.8]]);
    strokeAll(ctx, tufts[0], '#4a3426', 0.44);
    strokeAll(ctx, tufts[1], '#6b503c', 0.34);
    // 前の ふちの 線は 手くびから かたの 手前まで。かたの ところは 綿毛に まぎれて きえる
    stroke(ctx, wing.slice(3, 9), 'rgba(18,10,6,0.65)', 0.42);
    stroke(ctx, [[-16, -13.3], [-12, -15], [-8.4, -16.3]], 'rgba(18,10,6,0.3)', 0.36);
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
  swordbill: [[-36, -34], [0, -14, 1], [-2, 12], [-1.6, -7.5, 1]],
  blackWoodpecker: [[-14, -8], [-19, -46.6], [0, -42, 1], [-12.6, -42.5]],
  frogmouth: [[-34, -25], [-14.4, -31.4, 1], [-24, -45], [-4, 4]],
  roadrunner: [[-39, -26], [50, -4], [-36.6, -13.4, 1], [-26, -1]],
  hoatzin: [[-31, -50], [-38.6, -33], [-20, -14], [58, 25]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵。marks は [見分けポイントの 番号（0から）, x, y]
frogmouth.alt = { ...frogmouthHide, marks: [[0, -18, -52], [1, -4.6, -39.2, 1], [2, -1.6, -53], [3, -3, -4]] };
hoatzin.alt = { ...hoatzinChick, marks: [] };
