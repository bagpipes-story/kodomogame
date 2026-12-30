// catalog/bird25.js — とりの ずかん画 25（v0.59.0 で 描きなおした フクロウと カワセミ）。
// bird6.js・bird3.js が ここの 絵を 読みこんで、いちらんの もとの 場所に 出す。フクロウは どうぶつの ずかん（animal4.js）でも 同じ 絵を 使う。
// 2種とも 写真で 比を はかってから、すがたと 向きは 自分で 決めた（りんかくは なぞって いない）。
// 描き方: 羽毛を「1本ずつの みじかい 毛」で 重ねる。色は 場所で 決める ので、もようの さかいが 線に ならず 羽らしく とける
// （ぬりつぶした 面を 切りばりすると、お面や はめこみの パンに 見える。まえの 絵は それで だめだった）。
// 毛は 色ごとに 1つの パスに まとめて ひく（1本ずつ stroke すると 何千回にも なり 重い）。
// きまり: 描くのは ctx の 道具だけ（ctx.rotate・rect・quadraticCurveTo・arcTo は 使わない）。

import {
  PI, ell, shape, stroke, disc, within, lgrad, rgrad, seeded, resample, ribbon, bbox,
} from '../draw.js';
import { frame } from './bird.js';

// ---------- 部品（この ファイルだけ） ----------

const clamp = (t, a = 0, b = 1) => (t < a ? a : t > b ? b : t);
const step = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };

// 点が 形の 中か（毛の ねもとが からだの 中に ある ものだけ 描く ため）
function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// 羽毛: ねもとが area の 中に ある みじかい 毛を n本。dir(x, y) = むき、tone(x, y) = 色の 番号（小数で よい。となりの 色と まぜて だんを 消す。−1 で 描かない）。
// fade(x, y) = そこに 生やす わりあい（ほかの 羽との さかいを だんだん まばらに して、線を 出さない）
// 毛先は area の 外へ 少し 出る ので、ふちが やわらかい 羽に なる
// 場所の 計算は 1回だけ（seed ごとに おぼえて おく。seed は 呼ぶ ところごとに ちがう 数に する）。毎回 計算すると ずかんを めくる たびに 引っかかる
const plumes = new Map();
function plume(ctx, area, n, len, w, dir, tone, colors, seed, { spread = 0.3, bend = 0.25, fade = null } = {}) {
  if (!plumes.has(seed)) {
    const r = seeded(seed);
    const [x0, y0, x1, y1] = bbox(area);
    const bins = colors.map(() => []);
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0);
      const y = y0 + r() * (y1 - y0);
      const j = r();
      const k = r();
      if (!inside(area, x, y)) continue;
      const t = tone(x, y);
      if (t < 0 || (fade && r() > fade(x, y))) continue;
      const a = dir(x, y) + (j - 0.5) * spread;
      const l = (typeof len === 'function' ? len(x, y) : len) * (0.6 + k * 0.75) * 0.5;
      const b = bins[clamp(Math.floor(t + r()), 0, colors.length - 1)];
      const a2 = a + (r() - 0.5) * bend;
      const mx = x + Math.cos(a) * l;
      const my = y + Math.sin(a) * l;
      // bend が 0 の 毛は まっすぐな 1本（数の 多い ところは この ほうが 倍 速い）
      if (bend) b.push(x, y, mx, my, mx + Math.cos(a2) * l, my + Math.sin(a2) * l);
      else b.push(x, y, mx + Math.cos(a) * l, my + Math.sin(a) * l);
    }
    plumes.set(seed, bins);
  }
  ctx.lineWidth = w;
  ctx.lineCap = 'butt'; // 細い 毛なので はしは 平らで よい（まるい はしより ずっと 速い）
  ctx.lineJoin = 'bevel';
  plumes.get(seed).forEach((b, i) => {
    if (!b.length) return;
    ctx.beginPath();
    for (let q = 0; q < b.length; q += bend ? 6 : 4) {
      // 1つの パスが 長すぎると ぬるのが 遅く なるので とちゅうで 分ける
      if (q && q % 480 === 0) {
        ctx.strokeStyle = colors[i];
        ctx.stroke();
        ctx.beginPath();
      }
      ctx.moveTo(b[q], b[q + 1]);
      ctx.lineTo(b[q + 2], b[q + 3]);
      if (bend) ctx.lineTo(b[q + 4], b[q + 5]);
    }
    ctx.strokeStyle = colors[i];
    ctx.stroke();
  });
}

// 羽 1まいの こい すじ（しずくの 形）を いまの パスに 足す。(x, y) = ねもと、a = むき、l = 長さ、w = はば、k = まがり
function drop(ctx, x, y, a, l, w, k = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  const p = [P(0, 0), P(l * 0.2, -w * 0.75 + k * 0.3), P(l * 0.75, -w * 0.62 + k), P(l, k * 1.3), P(l * 0.72, w * 0.62 + k), P(l * 0.2, w * 0.75 + k * 0.3)];
  ctx.moveTo(...p[0]);
  ctx.bezierCurveTo(...p[1], ...p[2], ...p[3]);
  ctx.bezierCurveTo(...p[4], ...p[5], ...p[0]);
}

// こい すじを「細い 毛の たば」で 描く。list = [[x, y, むき, 長さ, はば], …]。1まいの 形で ぬると たねや 木の葉を まいた ように 見える ため
function tufts(ctx, list, colors, seed, { w = 0.5, per = 1.6, fan = 0.02, trim = 0.42 } = {}) {
  if (!plumes.has(seed)) {
    const r = seeded(seed);
    const bins = colors.map(() => []);
    for (const [x, y, a, l, ww] of typeof list === 'function' ? list() : list) {
      const c = Math.cos(a);
      const s = Math.sin(a);
      const m = Math.max(3, Math.round(ww * per + 2));
      for (let i = 0; i < m; i++) {
        const v = ((i + 0.5) / m) * 2 - 1; // すじの よこの 場所（−1〜1）
        const u0 = l * (trim * 0.8 * v * v + r() * 0.08); // わきの 毛ほど みじかく して 両はしを 細く
        const u1 = l * (1 - trim * v * v - r() * 0.14);
        const o = (v * ww) / 2;
        const o1 = o * 0.75 + v * fan * l + (r() - 0.5) * 0.3;
        // まんなかほど こい
        bins[clamp(Math.floor(Math.abs(v) * colors.length * 0.8 + r() * 0.9), 0, colors.length - 1)].push(x + c * u0 - s * o, y + s * u0 + c * o, x + c * u1 - s * o1, y + s * u1 + c * o1);
      }
    }
    plumes.set(seed, bins);
  }
  const bins = plumes.get(seed);
  ctx.lineWidth = w;
  ctx.lineCap = 'butt';
  for (let k = colors.length - 1; k >= 0; k--) {
    const b = bins[k];
    ctx.beginPath();
    for (let i = 0; i < b.length; i += 4) {
      ctx.moveTo(b[i], b[i + 1]);
      ctx.lineTo(b[i + 2], b[i + 3]);
    }
    ctx.strokeStyle = colors[k];
    ctx.stroke();
  }
}

// 羽 1まい（つばさ・しっぽ）。axis = じく（ねもと → 先）、w = はば、tone = ねもと → 先の 色、
// bars = [[どこから, どこまで, 色, 左の はじ（−1〜1）, 右の はじ], …]（よこの もよう。はじを なみうたせる）、tip = 先の まるさ
function vane(ctx, axis, w, { tone, bars = [], edge = null, ew = 0.35, shaft = null, barb = null, tip = 0.75, shade = null, shadeX = 0.5, from = 0.4, rim = null, rimW = 0.5 } = {}) {
  const n = 15;
  const c = resample(axis, n);
  const up = [];
  const dn = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const f = frame(c[Math.max(0, i - 1)], c[Math.min(n - 1, i + 1)]);
    const s = Math.max(0, (t - 0.66) / 0.34);
    const h = (w / 2) * (0.72 + 0.28 * Math.min(1, t / 0.5)) * Math.sqrt(Math.max(0, 1 - s ** (2 + tip * 2.4))) * (1 - (1 - tip) * s * 0.45);
    const nx = -Math.sin(f.ang) * h;
    const ny = Math.cos(f.ang) * h;
    up.push([c[i][0] - nx, c[i][1] - ny]);
    dn.push([c[i][0] + nx, c[i][1] + ny]);
  }
  const pts = [...up, ...dn.slice(0, -1).reverse()];
  if (shade) shape(ctx, pts.map(([x, y]) => [x + shadeX, y + 1.1]), shade, null);
  shape(ctx, pts, lgrad(ctx, c[0][0], c[0][1], c[n - 1][0], c[n - 1][1], tone), null);
  const at = (t, v) => {
    const q = clamp(t) * (n - 1);
    const i = Math.min(n - 2, Math.floor(q));
    const g = q - i;
    const mix = (l, k) => l[i][k] + (l[i + 1][k] - l[i][k]) * g;
    const m = (v + 1) / 2;
    return [mix(up, 0) * (1 - m) + mix(dn, 0) * m, mix(up, 1) * (1 - m) + mix(dn, 1) * m];
  };
  for (const [a, b, col, v0 = -1, v1 = 1] of bars) {
    const vm = (v0 + v1) / 2;
    shape(ctx, [[...at(a, v0), 1], at(a + 0.012, vm), [...at(a - 0.008, v1), 1], [...at(b, v1), 1], at(b + 0.018, vm), [...at(b + 0.004, v0), 1]], col, null);
  }
  if (barb) {
    ctx.beginPath();
    for (let i = 1; i < 17; i++) {
      const t = i / 18;
      ctx.moveTo(...at(t, 0));
      ctx.lineTo(...at(t + 0.05, -0.94));
      ctx.moveTo(...at(t, 0));
      ctx.lineTo(...at(t + 0.05, 0.94));
    }
    ctx.strokeStyle = barb;
    ctx.lineWidth = 0.2;
    ctx.stroke();
  }
  const k = Math.round(from * (n - 1));
  const line = [...up.slice(k), ...dn.slice(k, -1).reverse()];
  if (rim) stroke(ctx, line, rim, rimW);
  if (shaft) stroke(ctx, c.slice(1, n - 1), shaft, 0.32);
  if (edge) stroke(ctx, line, edge, ew);
  return at;
}

// ============================================================
// フクロウ（Strix uralensis）
// ============================================================
// 写真の 比（あたまの てっぺん〜しっぽの 先 = 1）: からだの はば 0.39（冬は 羽を ふくらませて 0.50）、あたまの はば 0.34〜0.38（絵 0.35）、
// くびは あたまより 少しだけ 細い（絵 0.34。くびれが ないと まるたに 見える）、かおの まるい ところは あたまの はばの 0.75 で 高さは はばの 0.8、
// 目と 目の あいだ = かおの はばの 0.39、目は かおの 高さの まんなか、しっぽは えだの 下へ 0.32〜0.35 出る（絵 0.32。尾の 長い フクロウ）。
// くちばしは 目がしらの 毛の あいだから はじまり、かぎの 先が かおの 下の ふちに とどく。
// からだを 少し 左へ むけ、右に たたんだ つばさを 見せる。あたまから しっぽまで ななめに ながれる 1本の かたまり

const OWL = {
  // からだの 左の ふち・むねと つばさの さかい・右の ふち（上 → 下）。すじの 流れも これで 決める
  left: [[-45, -58], [-45, -46], [-47.6, -34], [-50, -23], [-49.2, -9], [-44.5, 6], [-37.5, 22], [-30, 34], [-25, 42]],
  chest: [[28, -58], [27.4, -44], [26.4, -30], [26, -12], [26, 6], [27, 22], [27, 34], [25, 42]],
  body: [
    [-10, -95.6], [3.5, -94.4], [15.5, -88.6], [23.2, -78], [27.6, -66], [28.6, -54], [28.2, -44.5], [31.8, -36], [38, -26.5], [43.2, -13.5], [46.4, 1], [47.5, 16], [46, 30], [40, 41],
    [28, 45], [14, 46], [0, 46], [-13, 45], [-23, 40.5], [-30, 33], [-37.5, 21], [-44.5, 6], [-49.6, -9], [-50.4, -23], [-47.6, -35.5], [-45, -46], [-46, -58], [-44, -71], [-36.6, -83.8], [-25, -92.2],
  ],
  // かおの まるい ところ（少し 左を むく ので まんなかの 線は 左より）。上に 浅い くぼみ
  face: [
    [-13, -80.6], [-6.5, -85.6], [2.5, -85.4], [10.5, -80], [15.4, -70.5], [16, -60.5], [12.6, -51.6], [5.4, -45], [-4.5, -41.2], [-13, -40.2], [-21.4, -41.6], [-29.8, -45.8], [-36.8, -53], [-39.6, -62.2], [-38, -72.5], [-31.5, -81.6], [-22.5, -86], [-16.5, -84.4],
  ],
  eyeL: [-24.6, -61],
  eyeR: [-2.6, -61.3],
  mid: [-13.6, -59],
};

// 羽毛の 流れ: 左と 右の ふちの あいだを まるい つつに 見たてる（ふちに 近い ほど こみあい、ふちに そう）
function owlFlow() {
  const at = (l, y) => {
    let i = 0;
    while (i < l.length - 2 && l[i + 1][1] < y) i++;
    const t = clamp((y - l[i][1]) / (l[i + 1][1] - l[i][1]), 0, 1.4);
    return l[i][0] + (l[i + 1][0] - l[i][0]) * t;
  };
  const x = (u, y) => {
    const a = at(OWL.left, y);
    const b = at(OWL.chest, y);
    return (a + b) / 2 + ((b - a) / 2) * Math.sin((u * PI) / 2);
  };
  const u = (px, y) => {
    const a = at(OWL.left, y);
    const b = at(OWL.chest, y);
    return (Math.asin(clamp((px - (a + b) / 2) / ((b - a) / 2), -1, 1)) * 2) / PI;
  };
  const dir = (px, y) => {
    const q = u(px, y);
    return Math.atan2(4, x(q, y + 4) - x(q, y) - q * 0.5);
  };
  return { x, u, dir };
}

// しっぽの 羽 1まい・風切り羽の よこじま（こい 茶と うすい ベージュ）
const owlBars = (n, a, b, col, seed) => {
  const r = seeded(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = a + ((b - a) * (i + (r() - 0.5) * 0.25)) / n;
    out.push([s, s + ((b - a) / n) * (0.46 + r() * 0.12), col, -1, 1]);
  }
  return out;
};

function owlTail(ctx) {
  // 9まいを かさねる。先は 白っぽく まるい。まんなかの 羽が いちばん 手前
  const f = [[[27, 32], [43, 72], [53, 105]], [[18, 34], [26, 74], [30.6, 110.5]], [[26, 32], [39.6, 72], [49.4, 111]], [[20, 34], [30, 74], [35.8, 114.4]], [[24, 32], [36.4, 72], [45.4, 115.6]], [[22, 32], [33.4, 72], [40.8, 116.8]]];
  f.forEach((l, i) => {
    vane(ctx, l, 10.8, {
      tone: ['#71604d', '#8d7a64', '#a5937e', '#cec0ab'], bars: owlBars(7, 0.16, 0.92, 'rgba(70,51,35,0.82)', 90 + i), tip: 1,
      barb: 'rgba(50,38,28,0.2)', shaft: 'rgba(48,36,26,0.55)', rim: 'rgba(240,232,218,0.75)', rimW: 0.7, edge: 'rgba(62,48,36,0.55)', ew: 0.3, from: 0.35,
    });
  });
  // しっぽの つけねの 下の 羽（白く ふさふさ）
  const under = [[2, 36], [30, 36], [33, 54], [29, 66], [23, 71], [14, 61], [6, 48]];
  plume(ctx, under, 400, 6.6, 0.6, (x) => PI / 2 - (x - 16) * 0.012 - 0.25, (x, y) => 1.4 + step(54, 40, y) * 2 + ((x * 7) % 5) * 0.28, ['#f4ecdf', '#e7dcca', '#d4c6b2', '#baaa94', '#948472'], 311);
  ctx.beginPath();
  for (const [x, y, l] of [[9, 50, 10], [15, 55, 11], [21, 53, 12], [27, 55, 10], [21, 63, 7]]) drop(ctx, x, y, 1.2, l, 1.1, 0.3);
  ctx.fillStyle = 'rgba(74,58,44,0.75)';
  ctx.fill();
}

// たたんだ 長い 風切り羽（先は えだの 下、しっぽの 上に かさなる）
function owlPrimaries(ctx) {
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    vane(ctx, [[42 - t * 8, 0 + t * 4], [47.5 - t * 11, 34 + t * 2], [45.6 - t * 7.6, 83 - t * 21 - (i === 0 ? 3 : 0)]], 8 - t, {
      tone: ['#6d5842', '#5d4a36', '#614e3a', '#725e48'], bars: owlBars(7, 0.2, 0.93, i % 2 ? 'rgba(203,187,163,0.86)' : 'rgba(190,174,150,0.86)', 40 + i * 3).map((b) => [b[0], b[1], b[2], -0.9, 0.75]),
      tip: 0.55, shaft: 'rgba(36,26,18,0.6)', edge: 'rgba(42,31,22,0.7)', ew: 0.3, rim: 'rgba(226,214,194,0.5)', rimW: 0.45, shade: 'rgba(30,22,16,0.22)', shadeX: -0.7, from: 0.3,
    });
  }
}

function owlBranch(ctx) {
  const line = [[-57, 53], [-30, 49.5], [-4, 48.5], [24, 50], [48, 47], [61, 42.5]];
  const p = ribbon(line, [6.6, 8, 8.2, 8, 6, 3.6], { n: 40 });
  // 折れた 小枝（枝が ただの 棒に 見えない ように）
  shape(ctx, ribbon([[-40, 50], [-46, 45.5], [-50, 40.5]], [3.4, 2.3, 1.4], { n: 10 }), lgrad(ctx, -50, 40, -40, 51, ['#b09b80', '#7a654d']), '#4e3d2c', 0.35);
  shape(ctx, p, lgrad(ctx, 0, 44, 1, 54, ['#c0ab8f', '#a18a6d', '#7c664c', '#5c4934']), '#4e3d2c', 0.4);
  within(ctx, p, () => {
    const r = seeded(77);
    const c = resample(line, 60);
    for (const [col, w, n] of [['rgba(62,45,29,0.45)', 0.4, 60], ['rgba(232,216,188,0.45)', 0.35, 34]]) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const k = Math.floor(r() * 52);
        const v = (r() - 0.5) * 6;
        const m = 2 + Math.floor(r() * 5);
        ctx.moveTo(c[k][0], c[k][1] + v);
        ctx.lineTo(c[k + m][0], c[k + m][1] + v + (r() - 0.5));
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  });
}

// ゆびの 先まで 羽毛の ある あし。まるい ゆび 3本が えだの 手前の 面で とまり、黒い かぎづめだけ はだかで 木に かかる
// （まえは 毛先が えだの 下まで たれて つららに 見えた。毛は 短く して ゆびの 中に とどめる）
function owlFoot(ctx, x, y, s) {
  for (const [dx, dy, k] of [[-4.9, -0.4, -1], [4.9, -0.6, 0.75], [0.1, 0.5, -0.45]]) {
    const tx = x + dx * s;
    const ty = y + 8.6 + dy;
    // つめ: ねもとが 太く、よこへ ふくらんでから 先が 下へ もどる かぎ
    shape(ctx, [[tx - 1.1, ty - 2], [tx + 1.1, ty - 2], [tx + 1.15 + k * 0.9, ty + 1.2], [tx + 0.6 + k * 1.3, ty + 3.6], [tx + k * 0.7, ty + 5.6, 1], [tx - 0.5 + k * 1.1, ty + 3.2], [tx - 0.95 + k * 0.6, ty + 0.8]], lgrad(ctx, tx - 1.2, ty, tx + 1.3, ty + 0.5, ['#5d544c', '#241c17', '#0f0b09']), '#0f0b09', 0.2);
    const w = 2.15 * s;
    const toe = [[x + dx * 0.7 - w, y - 5], [x + dx * 0.7 + w, y - 5], [tx + w * 1.04, ty - 4.6], [tx + w * 1.05, ty - 1.4], [tx + w * 0.5, ty + 0.5], [tx - w * 0.5, ty + 0.5], [tx - w * 1.05, ty - 1.4], [tx - w * 1.04, ty - 4.6]];
    shape(ctx, toe, lgrad(ctx, tx - w, ty - 4, tx + w * 1.1, ty - 2.6, ['#f1e8d9', '#dccfba', '#9f8d76']), 'rgba(92,74,56,0.6)', 0.3);
    plume(ctx, toe, 120, 2.6, 0.32, () => PI / 2 + dx * 0.03, (a, b) => (b > ty - 1.7 ? -1 : 1 + (a - tx) * 0.5), ['#fbf5e9', '#e6dac6', '#c3b29b', '#96836c'], 500 + dx * 10 + x);
  }
}

// ほんしゅうの フクロウは 外国の 白っぽい なかまより 茶色い。白も すこし クリームに よせる
const OWL_PALE = ['#fcf8ee', '#f2eadc', '#e6dac8', '#d4c7b2', '#c0b099', '#a4947e', '#867662'];
const OWL_STREAK = ['#402e20', '#543f2e', '#725a44', '#9a856e'];

// おなかの すそ: 下の ふちを 長い 毛で ほぐす（すその 高さを そろえない）
function owlHem(ctx, F) {
  const hem = [[-31, 28], [0, 32], [33, 28], [35, 40], [29, 44], [22, 42], [14, 44.5], [6, 42], [-2, 44.5], [-8, 41.5], [-20, 42.5], [-26, 39]];
  plume(ctx, hem, 520, 5, 0.44, F.dir, (x) => 2.6 + step(-6, 26, x) * 2.6 + step(-16, -28, x) * 1.2, OWL_PALE, 304, { spread: 0.45, fade: (x, y) => step(29, 40, y) });
}

// 足の つけねに かぶさる ふとももの 毛（足が からだから 生えて 見える ように）
function owlThigh(ctx, F, x) {
  const top = [[x - 6, 25], [x + 6, 25], [x + 5, 39], [x, 41], [x - 5, 39]];
  plume(ctx, top, 300, 5, 0.52, F.dir, (a, y) => 3 + step(0, 14, a) * 1 + ((a - x) / 6) ** 2 * 0.8, OWL_PALE, 303 + x, { spread: 0.4, fade: (a, y) => step(24, 38, y) });
  tufts(ctx, [[x - 3.4, 30, 1.45, 9, 1.2], [x + 2.6, 31.5, 1.6, 8, 1.1], [x + 0.2, 35, 1.55, 5, 0.9]], OWL_STREAK.slice(1), 1365 + x);
}

function owlBreast(ctx, F) {
  const body = OWL.body;
  // むね・おなかの やわらかい 白。左上から 光、右と 下は かげ
  const breast = [...OWL.left.slice(0, -1), [-23, 41.5], [-12, 42.5], [10, 43], [22, 42], ...OWL.chest.slice().reverse()];
  const light = (x, y) => {
    const u = F.u(x, y);
    return 0.7 + Math.max(0, u + 0.1) ** 2 * 1.9 + Math.max(0, -u - 0.5) * 3.4 + step(14, 46, y) * 1.4 + step(-22, -40, y) * 1.5;
  };
  plume(ctx, breast, 1080, 6, 0.64, F.dir, light, OWL_PALE, 1201, { spread: 0.36, bend: 0 });
  // すじ: 羽の じくに そう 細長い すじ。上は こみあい、下へ 行くほど 細く 長く まばら（写真の とおり。まるく みじかいと たねに 見える）
  const streaks = () => {
    const r = seeded(4051);
    const list = [];
    for (let row = 0; row < 14; row++) {
      const v = row / 13;
      const y = -42 + v * 68 + v * v * 4;
      const n = Math.round(18 - v * 8);
      for (let i = 0; i < n; i++) {
        const u = -0.95 + (1.9 * (i + 0.5 + (row % 2 ? 0.25 : -0.25) + (r() - 0.5) * 0.55)) / n;
        const yy = y + (r() - 0.5) * 5;
        const l = (9.8 + v * 9) * (0.65 + r() * 0.7);
        const w = (1.7 - v * 0.6) * (0.55 + r() ** 2 * 1.25) * (0.55 + 0.45 * Math.cos((u * PI) / 2.2));
        const x = F.x(u, yy);
        if (r() < 0.03 + v * 0.05 + step(0.55, 0.95, u) * 0.4) continue;
        list.push([x, yy, F.dir(x, yy) + (r() - 0.5) * 0.16, l, w]);
      }
    }
    return list;
  };
  tufts(ctx, streaks, OWL_STREAK, 63);
  // 白い 毛を 上に まばらに 重ねて、すじを 羽の あいだに しずめる
  plume(ctx, breast, 260, 6, 0.36, F.dir, light, OWL_PALE, 77, { spread: 0.36, bend: 0 });
}

// たたんだ つばさ（右）。上から かたの 羽（外がわが 白い）→ 小さい おおい羽 → 白い 点の おおい羽 → よこじまの 風切り羽。下の 列から 描く
function owlWing(ctx) {
  const wing = [[25, -36], [31, -33], [38, -25], [43.2, -11], [46.5, 12], [46, 30], [42, 42], [34, 43], [27, 38], [24, 20], [22, 0], [23, -20]];
  shape(ctx, wing, lgrad(ctx, 22, -30, 48, 30, ['#ab9a84', '#87725a', '#624e3c', '#5a4736']), null);
  // 内がわの 風切り羽
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    vane(ctx, [[42 - t * 15, 6 + t * 2], [45 - t * 15.5, 28 + t], [43.5 - t * 13, 46.5 - t * 3]], 7, {
      tone: ['#78624c', '#6a563c', '#6e5a44', '#8e7860'], bars: owlBars(5, 0.2, 0.96, 'rgba(214,200,176,0.9)', 160 + i * 5).map((b) => [b[0], b[1], b[2], -0.95, 0.5]),
      tip: 0.8, edge: 'rgba(44,33,24,0.62)', ew: 0.3, rim: 'rgba(235,225,206,0.7)', rimW: 0.5, shade: 'rgba(30,22,16,0.25)', shadeX: -0.7,
    });
  }
  // おおい羽: 下の 列から 上へ 1まいずつ。こい 芯と 白い まるい 点。点は 羽ごとに 大きさと がわを かえる
  const r = seeded(909);
  const covert = (x, y, a, l, w, spot, white) => {
    const f = frame([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]);
    const out = [f.at(-l * 0.25, -w * 0.4), f.at(l * 0.35, -w * 0.52), f.at(l * 0.8, -w * 0.4), f.at(l, 0), f.at(l * 0.8, w * 0.4), f.at(l * 0.35, w * 0.52), f.at(-l * 0.25, w * 0.4)];
    const k = r();
    shape(ctx, out.map(([p, q]) => [p + 0.4, q + 0.9]), 'rgba(36,26,18,0.2)', null);
    shape(ctx, out, white ? lgrad(ctx, x, y, x, y + l, ['#b6a48c', '#dcd0bb', '#f2eadc']) : lgrad(ctx, x, y, x, y + l, ['#887258', k > 0.5 ? '#806a50' : '#735c45', '#98846a']), null);
    ctx.beginPath();
    drop(ctx, ...f.at(-l * 0.1, white ? w * 0.12 : -w * 0.05), a, l * 0.95, w * (white ? 0.24 : 0.36));
    ctx.fillStyle = white ? 'rgba(66,50,37,0.82)' : 'rgba(58,44,33,0.72)';
    ctx.fill();
    ctx.beginPath();
    if (spot) {
      drop(ctx, ...f.at(l * (0.42 + k * 0.1), spot * w * 0.27), a - spot * 0.12, l * (0.36 + k * 0.18), w * (0.26 + k * 0.1));
      if (k > 0.35) drop(ctx, ...f.at(l * 0.5, -spot * w * 0.3), a + spot * 0.14, l * 0.3, w * 0.17);
    }
    ctx.fillStyle = 'rgba(243,236,223,0.9)';
    ctx.fill();
    if (l > 11) { // 羽の えだは 大きい 羽だけ（小さい 羽では 見えず 重いだけ）
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const u = l * (0.05 + i * 0.09);
        for (const v of [-1, 1]) {
          ctx.moveTo(...f.at(u, 0));
          ctx.lineTo(...f.at(u + l * 0.13, v * w * 0.45));
        }
      }
      ctx.strokeStyle = 'rgba(52,39,28,0.17)';
      ctx.lineWidth = 0.24;
      ctx.stroke();
    }
    stroke(ctx, out.slice(1, 6), 'rgba(48,36,26,0.36)', 0.26);
  };
  // 右の ふち（からだの りんかく）と むねの さかいの あいだに ならべる
  const edgeR = (y) => (y < -14 ? 32 + (y + 35) * 0.47 : y < 0 ? 42 + (y + 14) * 0.33 : 46.6);
  const edgeL = (y) => 25 + step(10, -34, y) * 1.5;
  for (let j = 10; j >= 0; j--) {
    const y = -32 + j * 5;
    const big = j > 6;
    const n = Math.round((edgeR(y) - edgeL(y)) / (big ? 3.9 : 3.5));
    for (let i = n; i >= 0; i--) {
      const t = i / n;
      const x = edgeL(y) + (edgeR(y) - 1.6 - edgeL(y)) * t + (r() - 0.5) * 0.8;
      const yy = y + (r() - 0.5) * 1.8 - t * 2 + (j % 2) * 0.6;
      // かたの 羽（内がわの 1〜2列）は 外がわの 羽べんが 大きく 白い（写真で いちばん 目だつ）
      const white = (i === 1 || (i === 2 && j > 3)) && j < 8 && (i + j) % 2 === 0;
      const a = PI / 2 - (y < 0 ? 0.24 * step(8, -34, y) + 0.1 : 0.06) + (r() - 0.5) * 0.1;
      covert(x, yy, a, (big ? 13 : 9.4) * (0.9 + r() * 0.25), big ? 5.6 : 5.2, r() < 0.8 ? (r() < 0.5 ? 1 : -1) : 0, white);
    }
  }
  // 光と かげ: 右の ふちと 下へ 向けて しずむ
  within(ctx, wing, () => {
    ctx.fillStyle = lgrad(ctx, 24, -14, 48, 6, ['rgba(40,29,20,0.3)', 'rgba(40,29,20,0)', 'rgba(40,29,20,0)', 'rgba(40,29,20,0.26)']);
    ctx.fillRect(20, -44, 30, 90);
  });
}

// あたまの 羽: かおの ふちから うしろへ 流れ、横と 下は くびへ たれる
const owlHeadDir = (x, y) => {
  const dx = x - OWL.mid[0];
  const dy = (y + 62) * 1.1;
  const a = Math.atan2(dy, dx);
  // 横は 下むきに 曲げる
  const down = step(-90, -58, y);
  return Math.atan2(Math.sin(a) * (1 - down) + down, Math.cos(a) * (1 - down * 0.72));
};

function owlHead(ctx) {
  // りんかくの すぐ 外で 毛先を そろえる（てっぺんの 毛が 立つと ハリネズミに 見える）
  const c = [-9, -40];
  const cap = OWL.body.map(([x, y]) => { const d = Math.hypot(x - c[0], y - c[1]); return [c[0] + (x - c[0]) * (1 + 0.9 / d), c[1] + (y - c[1]) * (1 + 0.9 / d)]; });
  const head = [...OWL.body.slice(0, 7), [24, -35], [8, -30], [-14, -29], [-34, -30], [-46, -34], ...OWL.body.slice(24)];
  // こい すじ: かおの ふちからの きょりで 何列か。羽に そって うしろへ 流れ、となりと つながる 細い すじ（まるい 点に すると ヒョウがらに 見える）
  const streaks = () => {
    const r = seeded(733);
    const list = [];
    for (const [d, n, l, w] of [[3.8, 58, 3, 0.8], [5.8, 60, 3.8, 0.95], [7.8, 60, 4.2, 1], [10, 60, 4.4, 1.05], [12.4, 56, 4.8, 1.1], [15, 52, 5.8, 1.15], [18.4, 48, 7, 1.2], [22, 46, 8, 1.3]]) {
      for (let i = 0; i < n; i++) {
        const a = ((i + (r() - 0.5) * 0.7) / n) * PI * 2;
        const cx = Math.cos(a);
        const sy = Math.sin(a);
        const x = OWL.mid[0] + 1.6 + cx * (26.4 + d) + (r() - 0.5) * 1.6;
        const y = -60.5 + sy * (21.5 + d) + (r() - 0.5) * 1.6;
        const k = r();
        if (y > -34 || !inside(head, x, y) || k < 0.08) continue;
        list.push([x, y, owlHeadDir(x, y) + (k - 0.5) * 0.22, l * (0.7 + k * 0.6), w * (0.6 + r() * 0.7)]);
      }
    }
    return list;
  };
  within(ctx, cap, () => {
    plume(ctx, head, 860, (x, y) => 2.4 + step(-80, -50, y) * 2.6, 0.62, owlHeadDir, (x, y) => 2 + step(6, 30, x) * 2.2 + step(-36, -50, x) * 1.2 + step(-40, -30, y) * 0.4, OWL_PALE, 611, { spread: 0.45, bend: 0, fade: (x, y) => 1 - step(-44, -28, y) });
    // かたへ かぶさる くびの 羽（つばさの 上の はしを かくして、あたまと からだを 1つに つなぐ）
    const mantle = [[22, -46], [29, -45], [34, -34], [39.5, -25], [38, -17], [31, -14], [25, -18], [21, -32]];
    plume(ctx, mantle, 330, 5.4, 0.54, () => 1.2, (x, y) => 2.4 + step(28, 40, x) * 2 + step(-34, -16, y) * 0.8, OWL_PALE, 612, { spread: 0.4, bend: 0, fade: (x, y) => 1 - step(-27, -14, y) });
    tufts(ctx, [[27, -42, 1.3, 7, 1.2], [30, -37, 1.1, 8, 1.4], [25.5, -36, 1.35, 7, 1.1], [33.5, -32, 1.05, 8, 1.5], [28.5, -31, 1.2, 8, 1.4], [36.5, -27, 1.1, 7, 1.4], [32, -26, 1.2, 7, 1.3], [26, -28, 1.35, 8, 1.2]], OWL_STREAK, 65);
    tufts(ctx, streaks, OWL_STREAK, 64);
    plume(ctx, head, 200, 3.4, 0.3, owlHeadDir, () => 1, OWL_PALE, 78, { spread: 0.4, bend: 0 });
  });
}

// からだ ぜんたいの まるみ: 左上から 光、右と 下の ふちへ しずむ（1まいの グラデーションで。2まいに 分けると つぎ目が 見える）
function owlShade(ctx) {
  within(ctx, OWL.body, () => {
    ctx.fillStyle = lgrad(ctx, -44, -52, 50, 0, ['rgba(82,58,34,0.12)', 'rgba(82,58,34,0)', 'rgba(82,58,34,0)', 'rgba(82,58,34,0.06)', 'rgba(82,58,34,0.1)', 'rgba(82,58,34,0.3)']);
    ctx.fillRect(-60, -100, 120, 150);
    // あたまの 下の うすい かげ（くびの くびれ）
    ctx.fillStyle = lgrad(ctx, 0, -52, 0, -16, ['rgba(82,58,34,0)', 'rgba(82,58,34,0.17)', 'rgba(82,58,34,0.1)', 'rgba(82,58,34,0)']);
    ctx.fillRect(-60, -52, 120, 36);
    ctx.fillStyle = lgrad(ctx, 0, 8, -6, 46, ['rgba(82,58,34,0)', 'rgba(82,58,34,0.26)']);
    ctx.fillRect(-60, -100, 120, 150);
  });
}

function owlFace(ctx) {
  const { face, eyeL, eyeR, mid } = OWL;
  shape(ctx, face, rgrad(ctx, mid[0] - 3, -62, 30, ['#ece4d7', '#dcd2c2', '#c6b8a6', '#ab9c88']), null);
  // 毛は 近い ほうの 目から 外へ ひろがる。目の まわりの うすい わ（同心円）は 色の 番号を なみうたせて 出す
  const near = (x) => (x < mid[0] + 0.3 ? eyeL : eyeR);
  const dir = (x, y) => { const e = near(x); return Math.atan2(y - e[1], x - e[0]); };
  const tone = (x, y) => {
    const e = near(x);
    const d = Math.hypot(x - e[0], y - e[1]);
    const brow = Math.exp(-(((x - mid[0]) / 5.6) ** 2)) * step(-60, -68, y) * 1.4; // まゆの 白
    const muzzle = Math.exp(-(((x - mid[0]) / 6.5) ** 2 + ((y + 50) / 7) ** 2)) * 1.5; // くちばしの わきの かげ
    const top = step(-65, -83, y) * step(3, 12, Math.abs(x - mid[0])) * 2.5;
    return 1.5 + step(7, 21, d) * 1.5 + Math.sin(d * 1.25) * 0.55 - brow + muzzle + top + (x > 2 ? (x - 2) * 0.06 : 0);
  };
  plume(ctx, face, 1200, 4.8, 0.52, dir, tone, ['#fcf8f0', '#f0e8db', '#dcd2c2', '#c2b6a4', '#a49683', '#867664'], 1717, { spread: 0.26, bend: 0 });
  // かおの ふち: 小さな 羽の とぎれた 2列（白い 列の 外に こい 点。輪の 線は ひかない）
  const ring = resample([...face, face[0]], 210).slice(0, -1);
  const r = seeded(88);
  const rows = [
    [-0.5, 1.6, 0.36, 'rgba(250,246,238,0.85)', 0.8], [0.4, 1.4, 0.5, 'rgba(66,50,38,0.62)', 0.5], [1.2, 1.7, 0.4, 'rgba(250,246,238,0.92)', 0.85], [2.2, 1.4, 0.55, 'rgba(60,45,33,0.68)', 0.55], [2.8, 1.9, 0.38, 'rgba(250,246,238,0.75)', 0.6],
  ];
  for (const [off, l, w, col, dens] of rows) {
    ctx.beginPath();
    ring.forEach(([x, y]) => {
      const a = Math.atan2((y + 60.5) * 1.25, x - mid[0] - 1.5);
      if (r() > dens) return;
      const o = off + (r() - 0.5) * 0.9;
      const b = a + (r() - 0.5) * 0.7 + 0.25;
      const p = [x + Math.cos(a) * o, y + Math.sin(a) * o];
      const m = l * (0.6 + r() * 0.7);
      ctx.moveTo(...p);
      ctx.lineTo(p[0] + Math.cos(b) * m, p[1] + Math.sin(b) * m);
    });
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  // ひたいから 目の あいだへ おりる こい 線（毛の たば）
  const part = [[-14.8, -91], [-9.6, -91], [-11.4, -80], [-12.2, -68], [-12, -61.5], [-15, -61.5], [-14.6, -68], [-14.4, -80]];
  plume(ctx, part, 150, 5, 0.5, () => -PI / 2 + 0.05, (x, y) => (y < -80 ? 1.4 : 0.4), ['#4a382a', '#7a6552', '#efe8dc'], 919, { spread: 0.4 });
  // 目: こい 茶いろ〜黒。上まぶたが 少し かぶさり おちついた 目つき
  for (const [[x, y], s] of [[eyeL, 0.97], [eyeR, 1]]) {
    const R = 4.2 * s;
    shape(ctx, ell(x, y + 0.1, R * 1.3, R * 1.24, 20), rgrad(ctx, x, y, R * 1.36, ['rgba(70,54,42,0.75)', 'rgba(70,54,42,0.6)', 'rgba(70,54,42,0.42)', 'rgba(70,54,42,0)']), null);
    const eye = [[x - R, y - 0.1], [x - R * 0.74, y - R * 0.58], [x, y - R * 0.76], [x + R * 0.74, y - R * 0.58], [x + R, y - 0.1], [x + R * 0.74, y + R * 0.7], [x, y + R], [x - R * 0.74, y + R * 0.7]];
    shape(ctx, eye, rgrad(ctx, x, y + R * 0.3, R * 1.1, ['#0b0706', '#120b08', '#2c1c13', '#3c281b']), '#120b08', 0.4);
    stroke(ctx, [[x - R * 1.06, y - 0.2], [x - R * 0.74, y - R * 0.66], [x, y - R * 0.86], [x + R * 0.74, y - R * 0.66], [x + R * 1.06, y - 0.2]], 'rgba(150,124,104,0.85)', 0.5);
    disc(ctx, x - R * 0.34, y - R * 0.28, R * 0.17, 'rgba(255,255,255,0.92)');
    shape(ctx, ell(x + R * 0.3, y + R * 0.45, R * 0.36, R * 0.16, 10), 'rgba(190,205,225,0.2)', null);
  }
  // くちばし: きばんだ つの色。上の 3分の1は 目がしらからの ひげの ような 毛に うもれ、かぎの 先が かおの 下の ふちに とどく
  const bx = mid[0] - 0.2;
  const bill = [[bx - 1.6, -57.6], [bx + 1.6, -57.6], [bx + 2.3, -54], [bx + 2.2, -50], [bx + 1.5, -46], [bx + 0.3, -43.2], [bx - 0.6, -42, 1], [bx - 1.5, -45.8], [bx - 2.2, -50], [bx - 2.2, -54]];
  shape(ctx, bill.map(([x, y, c]) => (c ? [x + 1, y + 1, 1] : [x + 1, y + 1])), 'rgba(82,58,34,0.35)', null);
  shape(ctx, bill, lgrad(ctx, bx - 2.2, -52, bx + 2.4, -51, ['#ecd07a', '#dbb24a', '#a67c2a']), 'rgba(96,70,28,0.8)', 0.35);
  stroke(ctx, [[bx - 0.6, -53.5], [bx - 0.85, -49.6], [bx - 0.7, -46]], 'rgba(255,246,206,0.8)', 0.65);
  const wr = seeded(515);
  for (const [col, w, n] of [['rgba(122,104,84,0.7)', 0.28, 34], ['rgba(240,231,217,0.92)', 0.32, 40]]) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      const x = bx + s * (0.4 + wr() * 4.6);
      const y = -61 + wr() * 3 + Math.abs(x - bx) * 0.3;
      const l = 3.4 + wr() * 5;
      const o = s * (0.2 + Math.abs(x - bx) * 0.55 + wr() * 1.2); // まんなかの 毛は くちばしの 上へ、外の 毛は わきへ ひらく
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + o * 0.3, y + l * 0.3, x + o * 0.7, y + l * 0.65, x + o, y + l);
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}

export const owl = {
  group: 'owl', level: 1, similar: ['goshawk', 'vulture', 'ptarmigan', 'barnOwl', 'kakapo', 'frogmouth'],
  box: [-64, -99, 66, 121],
  draw(ctx) {
    const F = owlFlow();
    owlTail(ctx);
    owlPrimaries(ctx);
    owlBranch(ctx);
    shape(ctx, OWL.body, lgrad(ctx, -48, -60, 46, 40, ['#f4ecdf', '#eae0cf', '#d8cab6', '#aa9983']), null);
    owlWing(ctx);
    owlBreast(ctx, F);
    owlHead(ctx);
    owlShade(ctx);
    owlHem(ctx, F);
    for (const [x, y, s] of [[-13, 41, 1], [9, 41.4, 1.04]]) {
      owlFoot(ctx, x, y, s);
      owlThigh(ctx, F, x);
    }
    owlFace(ctx);
  },
};

// ============================================================
// カワセミ（Alcedo atthis）
// ============================================================
// 写真 6まいの 比（あたまの 長さ＝くちばしの つけね〜うなじ = 1）: くちばし 0.76〜0.95（とまって いる 写真の まんなかで 0.84）、
// くちばしの 高さ 0.22、あたまの 高さ 0.57、目の 半径 0.07 で くちばしの つけねから 0.34、からだの あつみ 1.0、
// ほおの 青い おびの はば 0.18（絵 0.19。ほお ぜんぶを 青く すると ヘルメットに 見える）、むねの オレンジの はば 0.28〜0.32（絵 0.28）、
// てっぺん〜しっぽの 先 2.6、しっぽは つばさの 先から 0.4 しか 出ない、足は 足くびから 下しか 見えない。
// ほぼ 真横。背骨の 光る すじが 背中の りんかくに なり、向こうの つばさは 先だけ こしの わきに 出る（向こうの 背中まで 描くと からだが ねじれて 見える）。
// 水面を のぞきこむ すがた: あたまと くちばしを 8度 下げる。とまるのは 弓なりに しなった 細い アシの くき（ほかの カワセミの なかまは みな よこ枝）

// あたまの 中の 位置（くちばしの つけねが 0、右が うしろ）→ 絵の 位置。8度 うつむかせる
const KH = (x, y) => [-26 + x * 0.99 + y * 0.139, -46 - x * 0.139 + y * 0.99];
const kh = (l) => l.map(([x, y, c]) => (c ? [...KH(x, y), 1] : KH(x, y)));

const KF = {
  crown: kh([[1, -5.6], [5, -9], [11, -12.6], [19, -15.2], [28, -16], [37, -14.6], [45, -11], [51.5, -5], [55.5, 2], [57.8, 9.5], [58.5, 16.5]]),
  chin: kh([[13.5, 17], [10, 12.6], [5, 8.6], [-1, 5.4]]),
  chest: [[-14, -22], [-16, -11], [-14.5, 1], [-10, 14], [-3, 26], [5.5, 36], [15, 43.5], [24, 48.5], [33, 53], [41, 58.5], [47, 65]],
  back: [[56, 62], [59, 50], [60, 38], [58, 22], [54, 6], [48.4, -10], [41.5, -24], [36, -32]],
  // つばさ（手前）の 上の ふち＝光る すじの となり、下の ふち＝おなかの オレンジとの さかい
  wingTop: [[17, -34], [31, -26], [39.6, -12], [45.6, 4], [49.6, 21], [51.4, 38], [52, 52]],
  wingLow: [[7, -28], [1.6, -17], [4, -4], [10.6, 9], [19.6, 21], [31, 34], [43.6, 48]],
  stripe: [[29.5, -37], [38.4, -24], [45.2, -10], [50.8, 6], [54.6, 22], [56, 38], [56.2, 50], [57.4, 61], [60, 71]],
};
KF.body = [...KF.crown, ...KF.back.slice().reverse(), ...KF.chest.slice().reverse(), ...KF.chin];

const KF_TEAL = ['#b9f3ee', '#6fd8d6', '#35b4ba', '#1b929f', '#137585', '#0f5a6b', '#0b4254'];
const KF_ORANGE = ['#ffe3b4', '#fbc173', '#f4a044', '#e98526', '#d56c17', '#b4520f', '#8a3d0c'];
const KF_AZURE = ['#f4ffff', '#c4f7ff', '#84e6fc', '#40cbf4', '#1aa9e2', '#1084bd', '#0f6a92'];
const KF_WHITE = ['#ffffff', '#f8f3ea', '#eae0d0', '#cfc0aa'];

// 上の ふちと 下の ふちの あいだの まがった ものさし（u = 前 → 先、v = 上 → 下）。羽が からだの まるみに そう
function sheet(top, low) {
  const T = resample(top, 41);
  const L = resample(low, 41);
  return (u, v) => {
    const x = clamp(u) * 40;
    const i = Math.min(39, Math.floor(x));
    const on = (l, k) => l[i][k] + (l[i + 1][k] - l[i][k]) * (x - i);
    return [on(T, 0) + (on(L, 0) - on(T, 0)) * v, on(T, 1) + (on(L, 1) - on(T, 1)) * v];
  };
}

// アシの くき（かれた 細い くき。とまった 重みで 弓なりに しなる）。先は おなかの かげに 入る
function kfReed(ctx) {
  const line = [[-37, 97], [-29.6, 83], [-16, 68.6], [1, 56.4], [15, 49.2], [28, 45]];
  shape(ctx, ribbon([[-17, 70], [-25, 63], [-34.6, 62], [-43, 66], [-49, 73.4]], [2.2, 2.8, 3, 2, 0.5], { n: 20 }), lgrad(ctx, -34, 60, -31, 68, ['#e2d19a', '#c3ab6c', '#9b844c']), 'rgba(92,74,38,0.75)', 0.3);
  const p = ribbon(line, [5, 4.8, 4.8, 4.5, 4.1, 3.2], { n: 30 }).filter((q) => !q[2]);
  shape(ctx, p, lgrad(ctx, -18, 66, -14.4, 70.6, ['#e6d7a4', '#cdb878', '#a68e54', '#7a6536']), 'rgba(84,66,32,0.85)', 0.35);
  within(ctx, p, () => {
    const c = resample(line, 60);
    const r = seeded(12);
    ctx.beginPath();
    for (let i = 0; i < 22; i++) {
      const k = Math.floor(r() * 48);
      const v = (r() - 0.5) * 3.6;
      ctx.moveTo(c[k][0] + v * 0.6, c[k][1] + v * 0.8);
      ctx.lineTo(c[k + 4][0] + v * 0.6, c[k + 4][1] + v * 0.8);
    }
    ctx.strokeStyle = 'rgba(96,76,36,0.35)';
    ctx.lineWidth = 0.3;
    ctx.stroke();
    stroke(ctx, [[-19.6, 67.6], [-17.2, 69.6], [-15.6, 73]], 'rgba(84,64,28,0.8)', 0.7);
    stroke(ctx, [[-18.6, 66.6], [-16.2, 68.6], [-14.6, 72]], 'rgba(246,236,196,0.7)', 0.6);
  });
}

// 足: 赤く とても 小さい。2本の 足が べつべつに おなかの 羽から 出て、細い ゆびで くきを だきこむ。leg = [足くびの 上, まんなか, ゆびの つけね]
function kfFoot(ctx, leg, toes, far) {
  const [x, y] = leg[2];
  const tone = far ? ['#d9592f', '#b03a1a', '#8a2a10'] : ['#ff8f5e', '#ee5a2c', '#bb3816'];
  const part = (l, w) => shape(ctx, ribbon(l, w, { n: 12 }), lgrad(ctx, x - 3, y - 1, x + 2.4, y + 3, tone), 'rgba(110,26,8,0.75)', 0.26);
  for (const [tx, ty, bx, by, k] of toes) {
    const f = frame([bx, by], [tx, ty]);
    shape(ctx, [f.at(f.L - 0.6, -0.6), f.at(f.L + 0.9, -0.55 + k * 0.2), [...f.at(f.L + 2.3, k), 1], f.at(f.L + 0.8, 0.5), f.at(f.L - 0.6, 0.6)], '#2c1a14', null);
    part([[x, y - 0.3], [bx, by], [tx, ty]], [1.8, 1.5, 1.15]);
  }
  part(leg, [2.5, 2.1, 2.1]);
}

function kfTail(ctx) {
  // 向こうの つばさの 先（こしの わきに 先だけ 出る。黒っぽい。しっぽに かさねて、すきまを あけない）
  for (const l of [[[52, 18], [57.8, 42], [62.4, 61]], [[52, 18], [56.8, 42], [60.4, 57]]]) {
    vane(ctx, l, 5, { tone: ['#0f5a6b', '#1c4a58', '#332f31', '#4a3b34'], edge: 'rgba(20,26,30,0.7)', ew: 0.3, tip: 0.45, barb: 'rgba(8,24,30,0.3)' });
  }
  // しっぽ: とても みじかい。手前の 羽が 上
  for (const [l, c] of [
    [[[55, 50], [62.4, 68], [65.8, 82]], ['#0c5790', '#1173b2', '#0c5790']],
    [[[53, 50], [60, 68], [64.4, 85]], ['#0c74b8', '#1b8fd0', '#0c62a2']],
    [[[50, 50], [56.6, 68], [61.8, 85]], ['#1498da', '#2aa6e2', '#0f74b6']],
    [[[47, 50], [53, 67], [58.8, 83]], ['#33bdf0', '#2ba9e4', '#1580c4']],
  ]) vane(ctx, l, 5.7, { tone: c, edge: 'rgba(6,46,84,0.8)', ew: 0.32, tip: 0.6, barb: 'rgba(5,52,96,0.28)', shaft: 'rgba(4,36,70,0.65)', rim: 'rgba(150,226,252,0.5)', rimW: 0.5 });
}

function kfBelly(ctx) {
  // オレンジ: むねと わき・おなか。上の むねは こく、わきは あかるい きいろよりの オレンジ、下腹は うすい
  const belly = [...KF.chin.slice(0, 1), ...KF.chest, [54, 64], [48, 52], [35, 38], [23, 22], [13, 6], [7, -8], [8, -22], [6, -33]];
  within(ctx, KF.body, () => shape(ctx, [[-20, -34], [-22, 0], [-12, 30], [14, 52], [40, 68], [56, 72], ...belly.slice(KF.chest.length + 1)], lgrad(ctx, -14, -16, 40, 50, ['#dd7a22', '#f09a3c', '#f6ac52', '#eda04c']), null));
  const L = KF.wingLow;
  const dir = (x, y) => 1.42 - step(-24, 50, y) * 0.72;
  const depth = (x, y) => { // 前の ふちからの ふかさ（0 = ふち）
    let m = 99;
    for (let i = 0; i < KF.chest.length - 1; i++) {
      const [ax, ay] = KF.chest[i];
      const [bx, by] = KF.chest[i + 1];
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      m = Math.min(m, Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t));
    }
    return m;
  };
  const tone = (x, y) => {
    const d = depth(x, y);
    const upper = step(4, -26, y) * 1.7;
    const lit = Math.exp(-(((d - 7) / 5) ** 2)) * 1.5 * step(-20, 0, y);
    const rim = Math.exp(-d / 1.8) * 1.3;
    const low = step(6, 40, y) * Math.exp(-d / 5) * -2.2; // 下腹の まんなかは 白っぽい
    let near = 99;
    for (const [lx, ly] of L) near = Math.min(near, Math.hypot(x - lx, y - ly));
    return 2.7 + upper - lit + rim + low + Math.exp(-near / 5) * 1.2 + step(44, 62, y) * 0.8;
  };
  plume(ctx, belly, 2700, 4.6, 0.5, dir, tone, KF_ORANGE, 2024, { spread: 0.36, bend: 0 });
}

// 足の つけねに かぶさる おなかの 毛（足くびから 上は 羽に かくれて 見えない）
function kfFluff(ctx) {
  const hem = [[6, 32], [14, 35], [24, 41], [25, 48.6], [19, 46.6], [13, 43.4], [8, 39]];
  plume(ctx, hem, 480, 4, 0.38, (x) => 1.02 - (x - 10) * 0.02, (x, y) => 1.3 + step(8, 24, x) * 1.2, KF_ORANGE, 2025, { spread: 0.36 });
}

// 手前の つばさ。上（背中より）は みどりがかった 青の かたの 羽、まんなかは 水いろの 点が ならぶ おおい羽、先は 風切り羽
function kfWing(ctx) {
  const N = sheet(KF.wingTop, KF.wingLow);
  const area = [...KF.wingTop, ...KF.wingLow.slice().reverse()];
  const dirAt = (u, v) => { const a = N(u - 0.03, v); const b = N(u + 0.03, v); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  // おなかへ おちる かげ
  shape(ctx, area.map(([x, y]) => [x - 1.1, y + 1.4]), 'rgba(96,40,8,0.4)', null);
  shape(ctx, area, lgrad(ctx, 0, 10, 40, -4, ['#0f5a6b', '#137585', '#1b8c98', '#137585']), null);
  const line = (u0, v0, u1, v1) => [N(u0, v0), N((u0 + u1) / 2, (v0 + v1) / 2), N(u1, v1)];
  // 初列風切り: 黒っぽい 茶。つばさの 先に だけ 見える
  for (let i = 0; i < 4; i++) vane(ctx, line(0.6, 0.98 - i * 0.06, 1 - i * 0.012, 0.98 - i * 0.2).map(([x, y], k) => (k === 2 ? [x + 3 - i * 0.4, y + 4.6 - i * 0.6] : [x, y])), 4.6, { tone: ['#14606e', '#2d4148', '#40332e', '#54423a'], edge: 'rgba(18,20,22,0.8)', ew: 0.32, tip: 0.5, barb: 'rgba(14,16,18,0.3)' });
  // 次列・三列風切り: 1まいずつ 青い ふち
  for (let i = 0; i < 7; i++) {
    const v = 0.95 - i * 0.135;
    vane(ctx, line(0.42 + i * 0.012, v, 0.93 - Math.abs(i - 3) * 0.012 + (i > 3 ? -0.03 * (i - 3) : 0), v * 0.86 + 0.06), 6.2, {
      tone: ['#137585', '#1a8b9c', '#1f9bb4', '#2aa7c6'], edge: 'rgba(5,36,50,0.75)', ew: 0.34, rim: 'rgba(88,214,232,0.75)', rimW: 0.6, tip: 0.6, barb: 'rgba(4,44,58,0.3)', shaft: 'rgba(4,34,46,0.6)', shade: 'rgba(3,26,36,0.3)', shadeX: -0.3,
    });
  }
  // おおい羽: 先に 水いろの 点。下の 列から
  const r = seeded(404);
  const spots = [];
  for (let j = 8; j >= 0; j--) {
    const n = 8;
    for (let i = n; i >= 0; i--) {
      const v = 0.36 + (0.62 * (i + (j % 2) * 0.5)) / n;
      if (v > 0.99) continue;
      const u = 0.045 + j * 0.064 + (r() - 0.5) * 0.018 - Math.abs(v - 0.65) * 0.05;
      const [x, y] = N(u, v);
      const a = dirAt(u, v) + (r() - 0.5) * 0.12;
      const f = frame([x, y], [x + Math.cos(a) * 7.6, y + Math.sin(a) * 7.6]);
      const w = 4.7;
      const out = [f.at(-2, -w * 0.4), f.at(3, -w * 0.52), f.at(6.4, -w * 0.38), f.at(7.7, 0), f.at(6.4, w * 0.38), f.at(3, w * 0.52), f.at(-2, w * 0.4)];
      shape(ctx, out, lgrad(ctx, ...f.at(0, 0), ...f.at(7.6, 0), ['#0e5767', '#12707f', r() > 0.5 ? '#1c93a0' : '#178494']), 'rgba(4,36,48,0.4)', 0.26);
      const big = 0.72 + 0.36 * step(0.4, 0.75, v); // かたの 羽に 近い ほど 点は 小さい
      if (r() > 0.1) spots.push([...f.at(4.6 + r() * 0.8, (r() - 0.5) * 0.8), a, (2.4 + r() * 1.2) * big, (0.9 + r() * 0.6) * big]);
    }
  }
  // かたの 羽（毛の ように 細い）。すじに 近い ほど 青く 光る
  const back = [];
  for (let i = 0; i <= 10; i++) back.push(N(i / 13, -0.02));
  for (let i = 10; i >= 0; i--) back.push(N(i / 13, 0.42 - 0.12 * Math.abs(i / 10 - 0.4)));
  plume(ctx, back, 1700, 5, 0.4, (x, y) => 0.75 + step(-34, 26, y) * 0.6, (x, y) => 3.1 + Math.sin(x * 0.9 + y * 0.55) * 0.5 + step(28, -4, x) * 1 - step(-30, -4, y) * 0.4, KF_TEAL, 331, { spread: 0.3 });
  // 点は 光って 見える ように、まわりに うすい 青を しいて から 明るい まんなかを おく
  for (const [g, col] of [[1.9, 'rgba(52,186,214,0.4)'], [1.05, 'rgba(120,226,240,0.95)'], [0.5, 'rgba(228,253,255,0.95)']]) {
    ctx.beginPath();
    for (const [x, y, a, l, w] of spots) drop(ctx, x, y, a, l * (0.6 + g * 0.4), w * g, 0);
    ctx.fillStyle = col;
    ctx.fill();
  }
  // つばさの まるみ
  within(ctx, area, () => {
    ctx.fillStyle = lgrad(ctx, -2, 24, 30, 2, ['rgba(2,26,40,0.5)', 'rgba(2,26,40,0.12)', 'rgba(2,26,40,0)', 'rgba(160,250,250,0.14)', 'rgba(2,26,40,0.1)']);
    ctx.fillRect(-12, -40, 70, 100);
  });
}

// 背中の 光る すじ: うなじ → こし → しっぽの つけね。横から 見ると 背中の りんかくに なる。
// リボンを のせた ように 見えない よう、ふちを 線で 切らず、毛の 数を へらして かたの 羽へ とかす（こしへ 行く ほど 広く、先は しっぽの 上へ ばらける）
function kfStripe(ctx) {
  const W = [6, 7, 8, 8.6, 9.8, 11, 11.4, 9, 4.6];
  const half = (t) => { const x = clamp(t) * 8; const i = Math.min(7, Math.floor(x)); return (W[i] + (W[i + 1] - W[i]) * (x - i)) / 2; };
  const c = resample(KF.stripe, 40);
  within(ctx, KF.body, () => {
    for (const [k, col] of [[1.35, 'rgba(18,126,166,0.35)'], [0.95, 'rgba(24,150,204,0.5)'], [0.6, 'rgba(56,196,240,0.7)']]) shape(ctx, ribbon(KF.stripe, W.map((w) => w * k), { n: 30 }), col, null);
  });
  const at = (x, y) => {
    let b = 0;
    let m = 1e9;
    for (let i = 0; i < 40; i++) { const d = (c[i][0] - x) ** 2 + (c[i][1] - y) ** 2; if (d < m) { m = d; b = i; } }
    const p = c[Math.max(0, b - 1)];
    const q = c[Math.min(39, b + 1)];
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const t = b / 39;
    return [a, (-(x - c[b][0]) * Math.sin(a) + (y - c[b][1]) * Math.cos(a)) / half(t), t]; // v は 右（外）が −、つばさがわが ＋
  };
  const wide = ribbon(KF.stripe, W.map((w) => w * 1.5), { n: 40 });
  // 外がわは 背中の りんかくで 切る（毛が はねると ずぶぬれに 見える）。しっぽの 上だけ 毛先を 出す
  const area = [[24, -44], [35, -38], ...KF.back.slice(2).reverse().map(([x, y]) => [x + 0.7, y]), [60.4, 54], [66, 62], [70, 84], [44, 84], [44, 40], [24, -10]];
  within(ctx, area, () => plume(ctx, wide, 1900, (x, y) => 3.6 + step(-20, 50, y) * 2, 0.46, (x, y) => at(x, y)[0], (x, y) => {
    const [, v, t] = at(x, y);
    const wave = Math.sin(t * 23) * 0.12 + Math.sin(t * 57) * 0.08; // 明るい ところの はばを なみうたせる
    return 0.3 + Math.abs(v + 0.05 + wave) ** 1.8 * 3.4 + step(0.72, 1, t) * 1.2;
  }, KF_AZURE, 909, { spread: 0.24, bend: 0.15, fade: (x, y) => { const [, v] = at(x, y); return v < 0 ? step(1.4, 1.1, -v) : step(1.45, 0.6, v); } }));
}

function kfHead(ctx) {
  const P = {
    crown: [...KF.crown, ...kh([[51, 16], [46.5, 8], [41, 3.6], [37, 0], [30, -2.4], [24, -5.2], [15, -7.4], [6, -6.6]])],
    ear: kh([[15, 1.6], [22, -1.6], [29, -2.2], [37, 0], [41, 4], [37, 7], [30, 5.8], [23, 3.6]]),
    neck: kh([[36, 6.6], [40.5, 3.6], [46.5, 8], [51.5, 13.4], [56, 18.6], [49, 18.8], [42, 15], [38, 11]]),
    cheek: kh([[9, 2.6], [16, 2], [23, 3.8], [30, 6], [36.4, 7.4], [39, 11.6], [45, 16.4], [51.5, 21], [46, 22.6], [38, 20.4], [30, 16.6], [22, 12.6], [14, 7.9]]),
    throat: kh([[-2.4, 5.6], [-1, 3], [9, 2.6], [14, 8], [22, 13], [29, 17], [27.6, 20.6], [21, 21.6], [14, 17.4], [9.6, 12], [5, 8.6]]),
    lore: kh([[-1, -5.4], [6, -7], [15, -7.4], [17, -3.6], [12, 1], [4, 2], [-1, 1.4]]),
  };
  // むねの わきの 青い ところ（つばさの 前から くびへ つづく）
  const side = [[3, -34], [18, -39], [31, -34], [27, -21], [14, -18], [6, -20], [3.4, -26]];
  shape(ctx, side, '#126f7e', null);
  plume(ctx, side, 620, 4.4, 0.42, () => 1.05, (x, y) => 3.3 + step(-24, -34, y) * 0.8, KF_TEAL, 58);
  // くびの かげ（あたまが からだの 上に のる）
  within(ctx, KF.body, () => shape(ctx, [...P.cheek, ...P.neck].map(([x, y]) => [x + 0.6, y + 1.6]), 'rgba(4,30,44,0.28)', null));
  within(ctx, KF.body, () => shape(ctx, kh([[-6, 2], [9, 2.6], [13, 9.4], [20, 15], [14, 16.4], [9, 13], [-4, 10]]), '#f8f3ea', null));
  shape(ctx, P.throat, '#f8f3ea', null);
  stroke(ctx, kh([[-2.4, 5.6], [5, 8.6], [9.6, 12], [13, 16]]), 'rgba(150,130,104,0.4)', 0.4); // 白い 紙の 上でも のどの ふちが 見える ように
  plume(ctx, P.throat, 800, 3.4, 0.28, () => 0.9, (x, y) => 0.4 + step(-14, -26, x) * 1.3, KF_WHITE, 51, { spread: 0.18, bend: 0.12 });
  shape(ctx, P.cheek, '#137f98', null);
  const cheekDir = (x) => 0.12 + step(-14, 22, x) * 0.4;
  plume(ctx, P.cheek, 850, 3.6, 0.44, cheekDir, (x, y) => 2.6 + Math.sin(x * 1.1 - y * 0.8) * 0.9, ['#9ceefb', '#4fcfee', '#22aadb', '#1689bb', '#11698f', '#0e4e6c'], 61, { spread: 0.3 });
  // 下の ふちは 毛を ばらして、かたの 羽へ つなぐ（まっすぐ 切れると ヘルメットに 見える）
  const cheekLow = kh([[16, 8], [23, 10.4], [31, 14.2], [39, 18], [48, 21], [47, 23], [38, 21.2], [30, 17.4], [22, 13.4], [15, 9.4]]);
  plume(ctx, cheekLow, 300, 4.4, 0.42, () => 0.72, (x, y) => 2.3 + Math.sin(x * 1.3) * 1.2, ['#4fcfee', '#22aadb', '#1689bb', '#11698f', '#0e4e6c'], 62, { spread: 0.5 });
  shape(ctx, P.neck, '#f8f3ea', null);
  plume(ctx, P.neck, 700, 4.4, 0.36, () => 0.62, (x, y) => 0.4 + step(8, 26, x) * 1.6, KF_WHITE, 52, { spread: 0.25 });
  shape(ctx, P.ear, '#e27d22', null);
  plume(ctx, P.ear, 900, 3.8, 0.36, (x) => -0.1 + step(-8, 12, x) * 0.5, (x, y) => 2.7 + step(0, 14, x) * 1.4 - step(-52, -46, y) * 0.8, KF_ORANGE, 53, { spread: 0.28 });
  shape(ctx, P.crown, '#0f5a6b', null);
  const crownDir = (x, y) => -0.35 + step(-26, 34, x) * 1.55 + step(-40, -56, y) * step(8, 30, x) * -0.2;
  plume(ctx, P.crown, 1500, 3.3, 0.5, crownDir, (x, y) => 4.3 + step(6, 32, x) * 0.7 - step(-54, -64, y) * 1.2, KF_TEAL, 71, { spread: 0.34, bend: 0 });
  // あたまの 点: 羽の 先が 水いろに 光る。前から うしろへ 弓なりの 列に ならぶ
  const c = resample(KF.crown, 60);
  const r = seeded(808);
  const spots = [];
  for (let j = 0; j < 8; j++) {
    for (let i = 1; i < 25; i++) {
      const k = Math.min(58, Math.round((i + (j % 2) * 0.5) * 2.3 + (r() - 0.5) * 0.8));
      const f = frame(c[Math.max(0, k - 1)], c[k + 1]);
      const p = f.at(f.L / 2, 1.1 + j * 2.25 + (r() - 0.5) * 0.5);
      if (inside(P.crown, ...p)) spots.push([...p, f.ang + 0.25 + j * 0.04, 1.5 + r() * 0.7, 0.8 + r() * 0.35]);
    }
  }
  within(ctx, P.crown, () => {
    for (const [g, col] of [[1.7, 'rgba(36,160,190,0.45)'], [1, 'rgba(112,222,236,0.95)'], [0.45, 'rgba(226,252,255,0.9)']]) {
      ctx.beginPath();
      for (const [x, y, a, l, w] of spots) drop(ctx, x, y, a, l * (0.7 + g * 0.3), w * g, 0);
      ctx.fillStyle = col;
      ctx.fill();
    }
    ctx.fillStyle = lgrad(ctx, 0, -66, 24, -34, ['rgba(180,255,255,0.12)', 'rgba(2,26,40,0)', 'rgba(2,26,40,0.1)', 'rgba(2,26,40,0.42)']);
    ctx.fillRect(-30, -70, 70, 50);
  });
  shape(ctx, P.lore, '#d56c17', null);
  plume(ctx, P.lore, 240, 2.8, 0.36, () => -0.1, (x) => 3.4 - step(-20, -13, x) * 1.2, KF_ORANGE, 54);
  // くちばしの つけねから 目へ 向かう くろい 線（目の 手前で 細く きえる。つなげると 目が ビーズに 見える）
  shape(ctx, kh([[0, -0.9], [7, -0.3], [12.8, 0.3, 1], [6, 1.7], [0, 1.4]]), '#1a1512', null);
}

function kfBeak(ctx) {
  // くろい（オス）。上下の あわせめは まっすぐ、先は するどい
  const upper = kh([[4, -6], [-6, -5.2], [-20, -3.7], [-36, -1.6], [-47, 0.6, 1], [-34, 1.4], [-16, 1.4], [2, 1.1], [11.4, 1], [8, -1.2]]);
  const lower = kh([[-46, 0.8, 1], [-34, 1.2], [-16, 1.2], [2, 0.9], [10.8, 1.3], [6.6, 4.2], [-1, 5.7], [-14, 4.8], [-30, 3.1]]);
  const [a, b] = [KH(-10, -5), KH(-9, 5.4)];
  shape(ctx, lower, lgrad(ctx, ...KH(-10, 1), ...b, ['#15171c', '#2a2c33', '#0c0d10']), '#08090b', 0.35);
  shape(ctx, upper, lgrad(ctx, ...a, ...KH(-10, 1.4), ['#23262e', '#565c68', '#2b2e36', '#0f1014']), '#08090b', 0.35);
  stroke(ctx, kh([[-45, 0.6], [-34, 1.3], [-16, 1.3], [2, 1], [10.6, 1.3]]), 'rgba(0,0,0,0.9)', 0.5);
  stroke(ctx, kh([[2, -3.9], [-12, -3], [-30, -1.3], [-40, -0.3]]), 'rgba(208,220,236,0.5)', 0.7);
  stroke(ctx, kh([[0, 3.6], [-14, 3.1], [-30, 2.2]]), 'rgba(160,172,190,0.28)', 0.6);
  shape(ctx, ell(...KH(-1.5, -2.6), 1.6, 0.5, 10, -0.2), '#050506', null);
}

function kfEye(ctx) {
  const cream = kh([[11, -5], [14.6, -5.2], [15.4, -2.4], [12.4, -1.8]]);
  shape(ctx, cream, '#f3dcb6', null);
  const [x, y] = KH(19.4, -3);
  const R = 3.6;
  shape(ctx, ell(x, y, R * 1.14, R * 1.1, 20), 'rgba(16,14,14,0.85)', null); // 細い まぶたの わ
  disc(ctx, x, y, R, rgrad(ctx, x + 0.4, y + 1.6, R * 1.2, ['#4a2e20', '#22140e', '#0c0706', '#060404']), '#050303', 0.3);
  disc(ctx, x - R * 0.34, y - R * 0.36, 0.52, 'rgba(255,255,255,0.95)');
  shape(ctx, ell(x + R * 0.28, y + R * 0.46, R * 0.38, R * 0.16, 10), 'rgba(170,205,235,0.18)', null);
  // 上と うしろの まわりの 羽を 目の ふちへ かぶせて、顔の 中に うめる（前と 下は オレンジの 毛）
  const r = seeded(303);
  for (const [a0, a1, n, col] of [[-2.7, 0.35, 30, '#0f5a6b'], [-2.6, 0.2, 9, '#1f8796'], [0.4, 2.5, 18, '#d56c17'], [0.5, 2.4, 9, '#f2a452']]) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + r())) / n;
      const q = R * (1.08 + r() * 0.12);
      const e = R * (0.93 + r() * 0.08);
      ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      ctx.lineTo(x + Math.cos(a + 0.5) * e, y + Math.sin(a + 0.5) * e);
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = 0.34;
    ctx.stroke();
  }
}

export const kingfisher = {
  group: 'kingfisher', level: 1, similar: ['crestedKingfisher', 'ruddyKingfisher', 'bluetail'],
  box: [-77, -70, 72, 100],
  draw(ctx) {
    kfTail(ctx);
    kfReed(ctx);
    kfFoot(ctx, [[17.6, 41], [17.4, 44.4], [17, 47]], [[13.4, 51.6, 14.6, 48.5, -0.5], [20, 49.4, 19, 47.2, 0.4]], true);
    shape(ctx, KF.body, lgrad(ctx, 20, -40, 56, 40, ['#137585', '#0f5a6b']), null);
    kfBelly(ctx);
    kfFoot(ctx, [[12, 38], [10, 45], [8.4, 50]], [[1.6, 57.2, 4.5, 53, -0.6], [5.4, 56.4, 6.6, 53.2, -0.5], [10.8, 53.2, 10, 51, 0.4]], false);
    kfFluff(ctx);
    kfWing(ctx);
    kfStripe(ctx);
    kfHead(ctx);
    kfBeak(ctx);
    kfEye(ctx);
  },
};

export const SPECIES = { owl, kingfisher };

// 見分けポイントの 点（文字の ファイルの marks と 同じ じゅん・同じ 数）
export const MARK_POINTS = {
  owl: [[8, -48, 1], [-24.5, -60.5, -1], [-6, -92, 1], [-20, 10, -1]],
  kingfisher: [[-50, -42, -1], [51.5, 6, 1], [2, 24, -1], [61, 78, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
