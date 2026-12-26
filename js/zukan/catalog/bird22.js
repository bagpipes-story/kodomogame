// catalog/bird22.js — とりの ずかん画 22（v0.52.0 で 足した 世界の 有名な 鳥 5種）。
// ゴジュウカラ・コトドリ（2まい）・カササギ（2まい）・ハタオリドリ・カタカケフウチョウ（2まい）。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。registry.js が bird.js〜 を 1つに まとめる。
// 作り方は OKを もらった 近い 種類の 組み方を もとに して、体の 比率と すがたを 決めなおした（色だけ かえない）:
//   ゴジュウカラ ← ヤマガラ（bird7.js）・コゲラ（bird15.js）、コトドリ ← シチメンチョウ（bird17.js）・クジャク（bird6.js）、
//   カササギ ← オナガ（bird7.js）・グンカンドリ（bird20.js）、ハタオリドリ ← カナリア（bird19.js）、
//   カタカケフウチョウ ← オオフウチョウ（bird3.js）・キュウカンチョウ（bird20.js）
// かげ（りんかく）だけでも 見分けられる ように、1種ずつ すがたを かえた:
//   ゴジュウカラ＝みきで あたまを 下に、コトドリ＝せなかの 上へ ひらいた レースの しっぽと、その 前と うしろの ふちで まるまる 2本の 羽、
//   カササギ＝みじかく まるい つばさと ひしがたの しっぽで とぶ、ハタオリドリ＝まるい すの 入り口に 両足で つかまり つばさを 上下に ひらく、
//   カタカケフウチョウ＝だえんの かたかけの 前へ くちばし、うしろへ おなか・足・しっぽが 出る
// 写真と くらべられたのは コトドリ だけ（レースの 羽の すきま・くりいろの 羽の きざみ・くろい 先）。ほかの 4種は 図鑑の 文の 数字と 特徴で 比率を 決めた。
// 名前を かくして 見て もらい、まちがえられた ところを 直した（さかさまの ハタオリドリが 死んだ とり、正面の カタカケフウチョウが わらった 顔 など）。理由は それぞれの ところに 書く。
// じゅん: 地面 → むこうの あし → てまえの あし → しっぽ → くちばし → からだ → つばさ → 目。
// あしと くちばしは からだより 先に 描いて、ねもとを 羽の 下に かくす（あとから のせると 棒を はりつけた ように 見える）
// きまり: 描くのは ctx の 道具だけ（ctx.rotate・rect・quadraticCurveTo・arcTo は 使わない）。

import {
  PI, ell, shape, stroke, within, lgrad, rgrad, seeded, furFlow, volume, blob, resample, ribbon,
} from '../draw.js';
import {
  frame, feather, scales, tiles, patch, foldedWing, tailFan, beak, perch, shadowAt, birdEye,
} from './bird.js';

// ---------- 部品（この ファイルだけ） ----------

// からだを a ラジアン まわし、x が x0 より 前（あたまがわ）は さらに head だけ まげる（ctx.rotate が 使えない ため、描く 前に 点を まわす）。
// まっすぐ 左を むいた すがたで 形を 決めてから 使う。p = 点 1つ、P = 点の ならび（辺を こまかく 分けて、まがる ところで 折れない ように する）、parts = blob の 部品
function bender(a, { head = 0, neck = [0, 0], x0 = -22, x1 = -10, at = [0, 0] } = {}) {
  const ang = (x) => head * (1 - Math.min(1, Math.max(0, (x - x0) / (x1 - x0))));
  const rot = (x, y, cx, cy, q) => {
    const c = Math.cos(q);
    const s = Math.sin(q);
    return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  };
  const p = (x, y) => {
    const h = rot(x, y, neck[0], neck[1], ang(x));
    const b = rot(h[0], h[1], 0, 0, a);
    return [b[0] + at[0], b[1] + at[1]];
  };
  const line = (pts) => pts.map(([x, y, k]) => (k ? [...p(x, y), k] : p(x, y)));
  const P = (pts) => {
    const out = [];
    pts.forEach((q, i) => {
      const n = pts[(i + 1) % pts.length];
      const m = Math.max(1, Math.ceil(Math.hypot(n[0] - q[0], n[1] - q[1]) / 4));
      for (let k = 0; k < m; k++) out.push(k || !q[2] ? p(q[0] + ((n[0] - q[0]) * k) / m, q[1] + ((n[1] - q[1]) * k) / m) : [...p(q[0], q[1]), 1]);
    });
    return out;
  };
  const parts = (list) => list.map((q) => {
    if (q.e) {
      const [x, y, rx, ry, r = 0] = q.e;
      return { ...q, e: [...p(x, y), rx, ry, r + a + ang(x)] };
    }
    const [x2, y2, r2, x3, y3, r3] = q.c;
    return { ...q, c: [...p(x2, y2), r2, ...p(x3, y3), r3] };
  });
  return { p, line, P, parts, dir: (x) => a + ang(x) };
}

// からだの りんかく: blob の つなぎめに のこる 小さな かどを、同じ 間の 点に ならべなおして ならす。計算は 1回だけ
// （つなぎめが かくかくすると、紙を 切った ように 見える）
const outlines = new Map();
function bodyLine(parts, passes = 14, gap = 1.1, k = 5) {
  const hit = outlines.get(parts);
  if (hit) return hit;
  const raw = blob(parts, { k, step: 0.8 });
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
  for (let q = 0; q < passes; q++) pts = pts.map((o, i) => {
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    return [(a[0] + 2 * o[0] + b[0]) / 4, (a[1] + 2 * o[1] + b[1]) / 4];
  });
  pts = pts.filter((o, i) => i % 2 === 0);
  outlines.set(parts, pts);
  return pts;
}

// りんかくの 一部だけ 線を ひく（on(x, y) が true の ところ）。つばさや しっぽの つけねに 線を 入れない ため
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

// あし 1本: すね（hip → heel）→ かかと → ふしょ（heel → foot）を 1つの 形に する。かかとは うしろへ むく。
// からだより 先に 描き、すねの 上は ももの 羽の 下に かくす
function bentLeg(ctx, hip, heel, foot, w, col, edge, { rings = 5, tibia = 1.35, line = 'rgba(60,36,16,0.35)' } = {}) {
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const mid = [hip, mix(hip, heel, 0.7), heel, mix(heel, foot, 0.28), mix(heel, foot, 0.7), foot];
  const wid = [tibia, 1.06, 1.24, 1, 0.92, 0.94];
  const up = [];
  const dn = [];
  mid.forEach((q, i) => {
    const f = frame(mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]);
    const h = (w * wid[i]) / 2;
    const o = f.at(0, 0);
    const v = f.at(0, 1);
    up.push([q[0] + (v[0] - o[0]) * h, q[1] + (v[1] - o[1]) * h]);
    dn.push([q[0] - (v[0] - o[0]) * h, q[1] - (v[1] - o[1]) * h]);
  });
  const ends = (list) => list.map((q, i) => (i === 0 || i === list.length - 1 ? [...q, 1] : q));
  shape(ctx, [...ends(up), ...ends(dn).reverse()], col, edge, 0.4);
  const f = frame(heel, foot);
  for (let k = 1; k <= rings; k++) {
    const u = f.L * (0.12 + (0.8 * k) / (rings + 1));
    stroke(ctx, [f.at(u, -w * 0.4), f.at(u + 0.5, 0), f.at(u, w * 0.4)], line, 0.28);
  }
}

// ゆび 1本（ねもと → 先へ ほそく なる）と 先の まがった つめ。line = 点の ならび、hook = つめの まがる むき（＋で 右手がわ）
function toe(ctx, line, w, col, edge, { claw = 2.4, hook = 0.5, clawCol = '#2a2420' } = {}) {
  const n = line.length;
  const f = frame(line[n - 2], line[n - 1]);
  const L = f.L;
  shape(ctx, [f.at(L - 0.4, -w * 0.3), f.at(L + claw * 0.5, -w * 0.26 + claw * hook * 0.2), [...f.at(L + claw, claw * hook), 1], f.at(L + claw * 0.4, w * 0.3 + claw * hook * 0.2), f.at(L - 0.4, w * 0.32)], clawCol, null);
  shape(ctx, ribbon(line, [w, w * 0.92, w * 0.66], { n: 10 }), col, edge, 0.32);
}

// 木の みき（たて）。x = 左の ふち、w = はば（下）。上へ ほそく なり、すこし かたむく。上下の はしは ななめに おれた 形
// （まっすぐ 同じ 太さで 平らに 切ると、かげが 柱や かべに 見えた）。うすい 色に して、ゲームの かげで とりより 目立たない ように する
function trunk(ctx, x, y0, y1, w, seed) {
  const r = seeded(seed);
  const n = 22;
  const lean = (y) => x + (y - (y0 + y1) / 2) * -0.018;
  const wide = (y) => w * (0.84 + (0.16 * (y - y0)) / (y1 - y0));
  const wave = (y, q) => Math.sin(y * 0.11 + q) * 0.7 + Math.sin(y * 0.27 + q * 2) * 0.4;
  const L = Array.from({ length: n + 1 }, (_, i) => { const y = y0 + 2.4 + ((y1 - y0 - 3) * i) / n; return [lean(y) + wave(y, 1) * 0.5 + (r() - 0.5) * 0.7, y]; });
  const R = Array.from({ length: n + 1 }, (_, i) => { const y = y0 + 1 + ((y1 - y0 - 3.4) * i) / n; return [lean(y) + wide(y) + wave(y, 4) * 1.1 + (r() - 0.5) * 0.9, y]; });
  const top = [0.16, 0.3, 0.42, 0.6, 0.72, 0.88].map((k, i) => [L[0][0] + (R[0][0] - L[0][0]) * k, y0 + [0.4, 1.8, 0, 1.4, 0.2, 1.6][i], 1]);
  const bot = [0.86, 0.68, 0.5, 0.36, 0.2].map((k, i) => [L[n][0] + (R[n][0] - L[n][0]) * k, y1 + [-1.6, 0, -1.4, 0.2, -1.2][i], 1]);
  const pts = [...L].reverse().concat(top, R, bot);
  shape(ctx, pts, lgrad(ctx, x, 0, x + w, 0, ['#c9bca7', '#ded4c4', '#d6cab7', '#bdaf99']), 'rgba(120,102,78,0.7)', 0.4);
  within(ctx, pts, () => {
    // 木の かわの 板: たてに ながい ふぞろいな われめ（まっすぐな 線を ならべると 板の へいに 見える）
    for (let k = 0; k < 26; k++) {
      const u = x + w * (0.04 + r() * 0.92);
      const l = 5 + r() * 12;
      const v = y0 + r() * (y1 - y0 - l);
      const q = (r() - 0.5) * 3;
      const g = 0.35 + r() * 0.7;
      shape(ctx, [[u, v, 1], [u + q * 0.5 + g, v + l * 0.4], [u + q, v + l, 1], [u + q * 0.5 - g * 0.5, v + l * 0.5]], `rgba(112,94,70,${0.24 + r() * 0.2})`, null);
      stroke(ctx, [[u + g + 0.5, v + 0.6], [u + q * 0.5 + g + 0.8, v + l * 0.45], [u + q + 0.5, v + l - 0.4]], 'rgba(255,250,238,0.4)', 0.4);
    }
  });
  return pts;
}

// ---------- ゴジュウカラ（みきを あたまを 下に して おりる。真横・みきは 右） ----------
// もと: ヤマガラの からだと、コゲラの みきの 組み方。資料の 数字: 全長 13〜14cm、しっぽは とても みじかく 四角い（全長の 1/4）。
// くびが なく、あたまが 大きい。くちばしは まっすぐな のみ形（長い 三角に すると カワセミに 見えたので みじかめに し、下の ふちを 先へ すこし 上げる）。
// すがた: からだは みきと ほぼ 平行で、みきの すぐ 近く（はなすと、足だけで くっついた もけいに 見えた）。片足を 上へ のばして ぶらさがり、片足を 下で ふんばる。
// あたまは くびから ぐっと おこし、くちばしを ほぼ よこへ むける（からだと まっすぐに すると、おちる とり・水に とびこむ カワセミに 見えた）。
// しっぽは みきに つけない（つけると キツツキ）。せなかが 左、おなかが みきがわ。
// 色（本州の もの）: せなかは あおみの はいいろ、目を とおる くろい 線、おでこと まゆは 白、ほお〜むねは 白、わきと おなかの うしろは オレンジ、
// しっぽの 下は くり色に 白い 点。くろい ぼうし・ネクタイは ない（シジュウカラに しない）
const NH = bender(-1.4, { head: 0.94, neck: [-18, -2], x0: -27, x1: -11 });
const NUTHATCH_PARTS = NH.parts([
  { e: [-29, -5.4, 11.8, 10.6, -0.04] },
  { c: [-26, -4.4, 10, -13, -1.4, 12] },
  { e: [-1, 0.4, 22, 13.6, 0.02] },
  { c: [4, 1.4, 12, 22, -0.4, 6.4] },
  { e: [2, 9.2, 7, 5.4] },
  { c: [5, 6, 6.4, 9.6, 13.6, 3], k: 4 }, // てまえの もも（上へ のばした あし。あしの つけねまで 羽が つづく）
  { c: [-5, 6, 6, -7.4, 13, 2.8], k: 4 }, // むこうの もも（下へ ふんばる あし。羽の たばを あとから のせると はみ出した きれに 見えたので、りんかくに 入れる）
]);
const nuthatch = {
  group: 'nuthatch', level: 3, similar: ['variedTit', 'pygmyWoodpecker'],
  box: [-37, -53, 42, 53],
  draw(ctx) {
    const { p, line, P, dir } = NH;
    const edge = '#4a5560';
    const blue = '#748a9f';
    const leg = '#a08a72';
    const legE = '#4c3c2c';
    const body = bodyLine(NUTHATCH_PARTS);
    const L = (x0, y0, x1, y1, stops) => lgrad(ctx, ...p(x0, y0), ...p(x1, y1), stops);
    trunk(ctx, 19.4, -52, 52, 25, 2201);
    const tx = 19.8; // みきの 左の ふち
    // むこうの あし（低い ほう）→ てまえの あし（高い ほう。ここに ぶらさがる）。ゆびは 3本 下（前）へ、うしろの 長い ゆびは 上へ
    const foot = (x, y, k, col) => {
      for (const [dx, dy, h] of [[2.4, -9, 0.5], [7.4, 6, -0.3], [4.4, 9.6, -0.4], [1, 8.8, -0.5]]) toe(ctx, [[x, y], [x + dx * 0.6 * k, y + dy * 0.45 * k], [x + dx * k, y + dy * k]], 2.2 * k, col, legE, { claw: 2.8, hook: h });
    };
    // 2本の あしは おなかの まんなかから 上と 下へ ひらく（同じ むきに ならべて しっぽの つけねから 出すと、おちかけて いる ように 見えた）。
    // ゆびは みきの ふちで なく おもてを つかむ
    bentLeg(ctx, p(-5, 8.6), [17.4, 9.4], [tx + 2.6, 18.6], 2.5, '#8a755f', legE, { rings: 5 });
    foot(tx + 2.6, 18.6, 0.94, '#8a755f');
    bentLeg(ctx, p(6, 9), [17.8, -17.4], [tx + 3.4, -9.6], 2.7, leg, legE, { rings: 4 });
    foot(tx + 3.4, -9.6, 1, leg);
    // しっぽ（みじかく 四角い。まんなかは あおい はいいろ、外の 羽は くろくて 先の 近くに 白い 点）
    for (const [v0, v1, col, spot] of [[4, 6.2, '#23262c', 1], [2.4, 4, '#2b3038', 1], [-2.6, -3.4, '#5f7a94', 0], [1, 1.6, '#64809a', 0], [-1, -1, blue, 0]]) {
      const a = p(16, v0 * 0.7 - 0.6);
      const b = p(46.5 - Math.abs(v1) * 0.25, v1 - 1.4);
      feather(ctx, a, b, 5.6, col, 'rgba(26,34,44,0.7)', { tip: 0.9, base: 0.8, fringe: spot ? null : 'rgba(170,194,216,0.7)', shaft: 'rgba(30,40,52,0.35)', bands: spot ? [[0.78, 0.9, '#f4f4f0']] : null });
    }
    // くちばし（まっすぐな のみ形。下の ねもとは うすい）。先に 描いて ねもとを かおの 羽の 下へ
    beak(ctx,
      line([[-36, -8.8], [-41, -8.2], [-47, -7.2], [-51.6, -5.9, 1], [-45, -5], [-36, -4.6]]),
      line([[-36, -4.8], [-45, -5.1], [-51.1, -5.9, 1], [-46.4, -3.6], [-42, -2.1], [-36, -1.5]]),
      L(-38, -8, -52, -6, ['#626a74', '#4a515a', '#2e3238']), L(-38, -2, -52, -5, ['#b4bac0', '#7c848c', '#3a3f46']), '#1c2026', { nostril: [...p(-41, -6.7), 0.8, 0.4], shine: line([[-40, -7.5], [-45, -7], [-49, -6.2]]) });
    // からだ: 下地は 白
    shape(ctx, body, L(-4, -12, 0, 14, ['#ffffff', '#fbfaf6', '#ece6da']), null);
    // わき〜おなかの うしろ の オレンジ（まえは 白い むねへ ぼかす。広げすぎると ヤマガラに なる）
    const flank = [[-9, 15.5], [-6, 9], [-1, 5], [6, 2], [16, 1], [28, -1], [30, 8], [16, 16], [2, 18]];
    within(ctx, body, () => {
      for (let k = 0; k < 12; k++) {
        const t = k / 11;
        shape(ctx, P(flank.map(([x, y]) => [x + (12 - x) * t * 0.34 + (1 - t) * -2.4, y + (9 - y) * t * 0.2])), `rgba(224,134,58,${0.1 + t * 0.12})`, null);
      }
    });
    // しっぽの 下の くり色と 白い 点
    patch(ctx, body, P([[17, 3], [24, 1], [31, 0], [30, 8], [20, 9]]), '#9c4c22', 0.8);
    within(ctx, body, () => {
      for (const [x, y, q] of [[19.6, 6.6, 1.1], [23, 4.2, 1.2], [22.4, 7, 0.9], [26, 3.6, 1]]) shape(ctx, ell(...p(x, y), q * 1.3, q * 0.8, 9, dir(x) + 0.5), 'rgba(250,244,234,0.9)', null);
      furFlow(ctx, P([[0, 3], [6, 6], [22, 4], [18, 14], [0, 16]]), 80, 2.4, dir(0) + 0.35, 'rgba(150,84,30,0.3)', 2202, 0.28);
      furFlow(ctx, P([[-38, -2], [-20, 0], [-8, 4], [-12, 12], [-30, 8]]), 60, 2, dir(-20) + 0.5, 'rgba(140,140,140,0.35)', 2203, 0.26);
    });
    // せなか: あおみの はいいろ（あたまの てっぺん〜しっぽまで ひとつづき。上の ふちは りんかく そのもの）
    const back = [[-36.4, -13], [-33, -20], [-14, -22], [10, -18], [30, -9], [30, 1], [22, -1.6], [8, -3], [-8, -4], [-18, -8.4], [-27, -11.6], [-33, -12]];
    patch(ctx, body, P(back), blue, 0.8);
    within(ctx, body, () => {
      tiles(ctx, P([[-16, -14], [-2, -16], [12, -14], [26, -7], [20, -2], [-8, -4]]), 4.6, dir(0) + 0.06, (x, y, i) => ['rgba(120,148,174,0.55)', 'rgba(104,132,158,0.5)', 'rgba(112,140,168,0.5)'][i % 3], 'rgba(60,82,106,0.24)', 2204, { w: 0.3, long: 1.6, jitter: 0.5 });
      furFlow(ctx, P([[-38, -12], [-32, -19], [-18, -19], [-14, -10], [-26, -11]]), 70, 2, (x, y) => dir(-26) + 0.1, 'rgba(50,70,92,0.32)', 2205, 0.26);
      furFlow(ctx, P([[-38, -12], [-32, -19], [-18, -19], [-14, -10], [-26, -11]]), 50, 2, (x, y) => dir(-26) + 0.1, 'rgba(190,210,228,0.4)', 2206, 0.24);
      // 白い おでこと、目の 上の ほそい 白い まゆ
      shape(ctx, P([[-42, -9], [-39.6, -12.6], [-36, -13.2], [-30, -12.5], [-22, -9.8], [-16, -7.2], [-22, -8], [-30, -10.4], [-37, -9.4]]), '#fbfbf8', null);
      // 目を とおる くろい 線（くちばしの ねもと → 目 → くびの よこ。うしろほど すこし 太く、おわりは 羽の 先で ほどける）
      const mask = P([[-42, -7.6], [-37.4, -8.8], [-31, -10], [-24, -8.8], [-16, -6], [-9.4, -2.6], [-7.6, -0.4, 1], [-10.6, 0.2], [-10.4, 1.8, 1], [-14.4, 0.9], [-21, -2.8], [-28, -5.4], [-35, -5.6], [-42, -5.4]]);
      shape(ctx, mask, '#15161a', null);
      furFlow(ctx, mask, 34, 2, dir(-24) + 0.35, 'rgba(120,130,150,0.35)', 2207, 0.24);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.2, light: 0.05 });
    const bb = p(-39.5, -5.4);
    edgeWhere(ctx, body, (x, y) => Math.hypot(x - bb[0], y - bb[1]) > 3, edge, 0.5);
    // くちばしの ねもとに かぶさる みじかい 羽（りんかくの 線で 切ると さしこんだ ように 見える）
    for (const [x, y, a, l, col] of [[-38, -9, 3, 2.6, '#f4f4f0'], [-37.4, -7.8, 3.05, 4.6, '#15161a'], [-37.4, -6.6, 3.2, 5, '#15161a'], [-37.6, -5.2, 3.3, 3.6, '#f1f1ec'], [-37.4, -3.8, 3.3, 2.8, '#f1f1ec']]) {
      const q = p(x, y);
      const d = dir(x) + a;
      feather(ctx, q, [q[0] + Math.cos(d) * l, q[1] + Math.sin(d) * l], 1.6, col, null, { tip: 0.05, base: 0.8 });
    }
    // つばさ（せなかと 同じ あおみの はいいろ。初列かざきりは くろっぽい）。みじかい 羽を 2だん たてに ならべると つみきに 見えたので、
    // ながい 羽を ななめに ずらして かさねる。先は まるく とじて しっぽの つけねで 止め、せなかの がわへ よせる（しっぽの まんなかに のると 短剣に 見えた）
    const W = frame(p(-10.4, 3), p(30, -4.4));
    const A = (u, v) => W.at(u * W.L, v * 15.6);
    const wl = 'rgba(36,50,66,0.42)';
    const vane = (a, b, w, col, opt = {}) => feather(ctx, a, b, w, col, wl, { tip: 0.5, base: 0.85, fringe: 'rgba(160,186,208,0.36)', fringeW: 0.3, bend: 0.9, shaft: 'rgba(36,50,66,0.25)', ew: 0.26, ...opt });
    for (let i = 0; i < 5; i++) vane(A(0.4, 0.02 - i * 0.05), A(1 - i * 0.055, -0.02 - i * 0.09), 4.6, ['#3a424c', '#414a56'][i % 2], { tip: 0.6 });
    for (let i = 0; i < 4; i++) vane(A(0.24, 0.02 - i * 0.09), A(0.78 - i * 0.03, 0.04 - i * 0.12), 4.4, ['#4d5c6c', '#546577'][i % 2]);
    within(ctx, body, () => {
      for (let i = 2; i >= 0; i--) vane(A(0.2, -0.86 + i * 0.2), A(0.84 - (2 - i) * 0.09, -0.5 + i * 0.14), 6, ['#668299', '#5f7a93', '#597289'][i], { tip: 0.62, bend: 1.4 });
      // おおい羽: せなかがわから 下の ふちへ、先を ななめに そろえずに ずらす。ふちは うすく（はっきり 線を ひくと ゆびや れんがに 見えた）
      const soft = { fringe: 'rgba(170,194,214,0.24)', shaft: null, tip: 0.36, bend: 1.2, ew: 0.2 };
      for (let i = 0; i < 7; i++) {
        const k = 1 - i / 6;
        vane(A(0.08, -1 + k * 0.8), A(0.62 - k * 0.2 + (i % 2) * 0.03, -0.74 + k * 0.86), 5.4, ['#6985a0', '#647f99', '#6d89a4'][i % 3], soft);
      }
      for (let i = 0; i < 7; i++) {
        const k = 1 - i / 6;
        vane(A(0.04, -1 + k * 0.78), A(0.37 - k * 0.13 + (i % 3) * 0.02, -0.74 + k * 0.84), 5, ['#6e8aa5', '#7390ab'][i % 2], soft);
      }
    });
    // つばさの かど: せなかと 同じ 色で なめらかに つづける
    const lesser = [A(-0.03, -0.86), A(0.08, -0.96), A(0.17, -0.8), A(0.17, -0.4), A(0.14, 0), A(0.07, 0.05), A(0.01, -0.1), A(-0.03, -0.42)];
    within(ctx, body, () => {
      shape(ctx, lesser, blue, null);
      shape(ctx, lesser, null, 'rgba(111,139,166,0.4)', 1.6);
      scales(ctx, lesser, 2.9, W.ang + 0.1, 'rgba(50,70,92,0.26)', 2208, { w: 0.26 });
    });
    // わきの 羽を つばさの 下の ふちに かぶせる（ふちが まっすぐ 切れると、のせた 板に 見える）。白 → うすい オレンジ → オレンジへ なだらかに
    const fr = seeded(2209);
    const tone = (t) => {
      const C = [[250, 248, 243], [244, 214, 176], [222, 141, 68]];
      const x = Math.min(1.999, Math.max(0, (t - 0.12) / 0.34) * 2);
      const i = Math.floor(x);
      return `rgb(${C[i].map((v, q) => Math.round(v + (C[i + 1][q] - v) * (x - i) + (fr() - 0.5) * 8))})`;
    };
    for (let k = 0; k < 40; k++) {
      const t = k / 39;
      const q = A(0.02 + t * 0.7 + (fr() - 0.5) * 0.03, 0.28 - t * 0.14 + (fr() - 0.5) * 0.16);
      const d = W.ang - 0.12 - fr() * 0.42;
      const l = 4.2 + fr() * 3.4;
      feather(ctx, q, [q[0] + Math.cos(d) * l, q[1] + Math.sin(d) * l], 1.5 + fr() * 0.8, tone(t), null, { tip: 0.05, base: 0.7 });
    }
    birdEye(ctx, ...p(-31.6, -7.9), 2, { iris: '#1c120c', rim: 'rgba(130,134,146,0.7)' });
  },
};

// 線（芯）に そった ものさし。at(t, v): t = ねもと 0 〜 先 1、v = 進む むきの 右手がわへの きょり
function along(line, n = 60) {
  const c = resample(line, n);
  const L = c.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - c[i - 1][0], q[1] - c[i - 1][1]) : 0), 0);
  const at = (t, v = 0) => {
    const x = Math.min(0.9999, Math.max(0, t)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(x));
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 2)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [c[i][0] + (c[i + 1][0] - c[i][0]) * (x - i) - ((b[1] - a[1]) / d) * v, c[i][1] + (c[i + 1][1] - c[i][1]) * (x - i) + ((b[0] - a[0]) / d) * v];
  };
  return { L, at };
}

// ももの 羽: あしの つけねに おなかの 羽の 先を かぶせる（りんかくの 線で まっすぐ 切ると、棒を はりつけた ように 見える）。
// (x, y) = あしが おなかから 出る ところ、w = はば、a = 羽の むき
function thighTuft(ctx, x, y, w, a, l, cols, line, seed) {
  const r = seeded(seed);
  for (let i = 0; i < 9; i++) {
    const v = ((i * 4) % 9) / 8 - 0.5;
    const x0 = x + v * w - Math.cos(a) * l * 0.6;
    const y0 = y - Math.sin(a) * l * 0.6 - Math.abs(v) * l * 0.35;
    const q = a - v * 0.5 + (r() - 0.5) * 0.2;
    const m = l * (0.8 + r() * 0.35);
    feather(ctx, [x0, y0], [x0 + Math.cos(q) * m, y0 + Math.sin(q) * m], w * 0.34, cols[i % cols.length], line, { tip: 0.05, base: 0.8, ew: 0.2 });
  }
}

// ---------- コトドリ（まう オス。ひくい つちの やまの 上。真横・左むき） ----------
// もと: シチメンチョウ・クジャクの 羽の 重ね方。資料の 数字: 全長 80〜100cm、しっぽ 約55cm（半分より 長い）。からだは 小さめの ニワトリ くらい、
// あたまは 小さく、くびは ほそい。くちばしは まっすぐ くろく、あたまの 2/3。あしと つめは くろく 長い。
// 写真で たしかめた こと: レースの 羽は じくの 両がわに 長い 毛の ような 枝が はなれて ならび、むこうが すけて 見える。
// ふとい 2本は くりいろに くろい 三日月の きざみが ならび、かたがわの ふちが 白く、先は くろくて まるく まく。あたまは はいいろがかった ちゃいろ。
// しっぽは こしの 1か所から 出て 上へ あがり、せなかの 上を 前へ たおれる（まうしろに ひらくと クジャク、まるく かたい 扇だと シチメンチョウに なる）。
// ふとい 2本は ひらいた しっぽの 前と うしろの ふち。あいだを レースの 羽で うめて、ぜんぶで 1つの しっぽに 見せる（はなして 立てると、べつの しっぽや タコの あしに 見えた）
const LYRE_PARTS = [
  { e: [-36, -17.6, 6.7, 5.9, 0.04] },
  { c: [-31.6, -20, 3.4, -28.8, -18.6, 2.2], k: 3 }, // うしろあたまの ちいさな とがり
  { c: [-34.4, -13, 4.7, -30.4, -5.6, 5.6] },
  { c: [-30.4, -5.6, 5.6, -20, 3.6, 9.4] },
  { e: [-3, 7.8, 21, 12.8, 0.03] },
  { c: [6, 6, 10.4, 21, 3.6, 5.6] },
  { c: [-3, 13, 7.4, 0.6, 23, 3.2] }, // もも（すねの 上まで 羽が つづく）
  { c: [7, 12, 7, 11.6, 21.6, 3] },
];
// ふとい かざり羽 1本。line = ねもと → 先（先の まきも 点で 決める）、side = 白い ふちの がわ。
// 先まで はばを のこし、しまを くろい 先の 近くまで つづけ、ふちに 羽の われめを 入れる（ほそい 先を けばだてると、サルや キツネザルの しっぽに 見えた）
const LYRE_W = [2.4, 5.8, 8.6, 9.8, 9.8, 9.2, 8.6, 8.2, 8.4, 8.2, 7.4, 0];
function lyrate(ctx, line, side, k, seed) {
  const r = seeded(seed);
  const A = along(line, 90);
  const half = (t) => {
    const x = Math.min(0.9999, Math.max(0, t)) * (LYRE_W.length - 1);
    const i = Math.floor(x);
    const u = x - i;
    if (i === LYRE_W.length - 2) return (LYRE_W[i] * (1 - u) ** 0.65 * k) / 2; // 先は まるく とじる
    return ((LYRE_W[i] + (LYRE_W[i + 1] - LYRE_W[i]) * u * u * (3 - 2 * u)) * k) / 2;
  };
  const rimLine = (v, t1 = 1) => Array.from({ length: 49 }, (_, i) => 1 - (1 - i / 48) ** 1.5).map((q) => A.at(t1 * q, v * half(t1 * q)));
  const pts = [...rimLine(1), ...rimLine(-1).reverse()];
  const [a, b] = [A.at(0.1), A.at(0.9)];
  shape(ctx, pts, lgrad(ctx, ...a, ...b, ['#7c462a', '#a65e38', '#b06c42', '#945030']), null);
  within(ctx, pts, () => {
    const W = 6 * k;
    // かたがわの 白っぽい ふち（うらがわの 銀いろが 見える ところ）。先へ むかって ほそく なり、くろの 中へ きえる
    const rim = [];
    for (let i = 0; i <= 16; i++) rim.push(A.at(0.06 + (0.86 * i) / 16, side * (1.7 + 0.5 * Math.sin(i * 1.3) + Math.max(0, i - 11) * 0.36) * k));
    for (let i = 16; i >= 0; i--) rim.push(A.at(0.06 + (0.86 * i) / 16, side * W * 1.2));
    shape(ctx, rim, '#ece4da', null);
    // くろい 三日月の きざみ（間と 太さは すこしずつ かえる。ねもとほど こまかい）
    for (let t = 0.07; t < 0.9; t += 0.03 + t * 0.022 + r() * 0.012) {
      const h = 0.007 + r() * 0.006;
      const v0 = side * (2.4 + r() * 1.2) * k;
      shape(ctx, [[...A.at(t + 0.018, v0), 1], A.at(t + 0.004, side * 0.4), A.at(t - 0.016, -side * W * 0.6), [...A.at(t - 0.028, -side * W * 1.1), 1], [...A.at(t - 0.028 + h * 2.4, -side * W * 1.1), 1], A.at(t - 0.012 + h * 2.4, -side * W * 0.55), A.at(t + 0.006 + h * 1.6, side * 0.4)], 'rgba(48,26,16,0.88)', null);
    }
    // まいた くろい 先（くりいろから 14段で すこしずつ くろく）
    const e = A.at(1);
    const e0 = A.at(0.97);
    for (let i = 0; i < 14; i++) {
      const t0 = 0.72 + i * 0.0135;
      const q = [];
      for (let j = 0; j <= 8; j++) q.push(A.at(t0 + ((1 - t0) * j) / 8, -W));
      for (const v of [-1, 0, 1]) { const o = A.at(1, W * v); q.push([o[0] + (e[0] - e0[0]) * 1.4, o[1] + (e[1] - e0[1]) * 1.4]); }
      for (let j = 8; j >= 0; j--) q.push(A.at(t0 + ((1 - t0) * j) / 8, W));
      shape(ctx, q, 'rgba(38,26,22,0.17)', null);
    }
    // 羽の 枝の すじ（じくから 先へ ななめに。すじが ないと くろい 先が ホースや ヘビに 見える）
    ctx.beginPath();
    for (let t = 0.05; t < 0.97; t += 0.011) {
      for (const v of [-1, 1]) {
        const p0 = A.at(t, v * 0.5);
        const p1 = A.at(t + 0.035, v * W);
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
      }
    }
    ctx.strokeStyle = 'rgba(214,196,184,0.26)';
    ctx.lineWidth = 0.28;
    ctx.stroke();
  });
  const mid = [];
  for (let j = 0; j <= 20; j++) mid.push(A.at(0.02 + j * 0.046, side * 0.5 * k));
  stroke(ctx, mid, 'rgba(236,214,196,0.5)', 0.45);
  for (const v of [-1, 1]) stroke(ctx, rimLine(v, 0.9), 'rgba(50,30,20,0.8)', 0.42);
  // 羽の われめ: ふちから じくへ、枝の むきに そった ほそい 切れめ（ふちが なめらかな ままだと、しまの ある ホースや けものの しっぽに 見えた）
  within(ctx, pts, () => {
    for (const [t, v, d] of [[0.3, -side, 0.55], [0.47, -side, 0.5], [0.56, side, 0.4], [0.66, -side, 0.6], [0.75, side, 0.55], [0.83, -side, 0.6], [0.9, side, 0.6], [0.95, -side, 0.5]]) {
      const h = half(t);
      shape(ctx, [[...A.at(t, v * h * 1.12), 1], [...A.at(t - 0.03 * d * 1.6, v * h * (1 - d)), 1], [...A.at(t + 0.013, v * h * 1.12), 1]], '#ffffff', 'rgba(50,30,20,0.6)', 0.3);
    }
  });
}
// レースの 羽: ほそい じくの 両がわに、先へ なびく 長い 枝を すきまを あけて ならべる。1つの 色を 1つの 線の 集まりに まとめて 重く しない。
// lines = じくの 点の ならび、len = 枝の 長さ、from = 枝の はじまり、fwd・lat = 枝の 先が 前へ・よこへ 出る わりあい、
// veil = 羽ぜんたいに うすく ぬる 色（白い 紙の 上でも 銀いろの 面に 見える ように。線だけだと らくがきや クモの すに 見えた）
function lace(ctx, lines, len, seed, { from = 0.22, gap = 2.5, shaft = '#5f6874', cols = ['rgba(104,115,131,0.9)', 'rgba(150,160,176,0.95)'], w = 0.36, fwd = 0.62, lat = 0.74, veil = 'rgba(174,186,204,0.24)' } = {}) {
  const r = seeded(seed);
  const all = lines.map((l) => along(l, 40));
  // 先は 枝を みじかく して 1つに すぼめる（同じ 長さの まま 切ると、魚の しっぽや くまでに 見えた）
  const wide = (t) => (0.62 + 0.5 * Math.sin(PI * Math.min(1, 0.15 + t * 0.8))) * (1 - 0.72 * Math.max(0, (t - 0.74) / 0.26));
  for (const A of all) {
    const q = [];
    for (const s of [-1, 1]) {
      const side = [];
      for (let i = 0; i <= 14; i++) {
        const t = from * 0.6 + (1 - from * 0.6) * (i / 14);
        const o = A.at(t, s * len * lat * wide(t) * 0.86 * Math.min(1, i / 3) * (i > 12 ? 0.75 : 1));
        side.push(o);
      }
      q.push(...(s < 0 ? side : side.reverse()));
    }
    shape(ctx, q, veil, null);
  }
  cols.forEach((col, ci) => {
    ctx.beginPath();
    for (const A of all) {
      const n = Math.round((A.L * (1 - from)) / gap);
      for (let i = 0; i <= n; i++) {
        if ((i + ci) % 2) continue;
        const t = from + ((1 - from) * i) / n;
        for (const s of [-1, 1]) {
          const l = len * wide(t) * (0.86 + r() * 0.28);
          const p0 = A.at(t);
          const dt = (l * fwd) / A.L;
          const v = s * l * lat;
          const e = t + dt < 1 ? A.at(t + dt, v) : (() => { const q = A.at(1, v); const z = A.at(0.96, v); const o = ((t + dt - 1) / 0.04); return [q[0] + (q[0] - z[0]) * o, q[1] + (q[1] - z[1]) * o]; })();
          const m = A.at(Math.min(1, t + dt * 0.42), v * 0.6);
          ctx.moveTo(p0[0], p0[1]);
          ctx.bezierCurveTo(m[0], m[1], m[0], m[1], e[0], e[1]);
        }
      }
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  });
  for (const A of all) {
    const q = [];
    for (let i = 0; i <= 14; i++) q.push(A.at(i / 14));
    stroke(ctx, q, shaft, 0.75);
    stroke(ctx, q, 'rgba(236,240,246,0.85)', 0.22);
  }
}
// コトドリの 足: 長い ゆびと とても 長い つめ（地面を ひっかいて えさを さがす）
function lyreFoot(ctx, x, y, k, col) {
  toe(ctx, [[x, y], [x + 4 * k, y + 0.8 * k], [x + 7.4 * k, y + 2 * k]], 1.9 * k, col, '#0c0b0c', { claw: 4.4 * k, hook: 0.2, clawCol: '#2c2a2c' });
  for (const [dx, dy] of [[-8.6, 0.2], [-10.8, 1.9], [-6.6, 3.2]]) toe(ctx, [[x, y], [x + dx * 0.5 * k, y + (dy * 0.4 - 0.5) * k], [x + dx * k, y + dy * k]], 2 * k, col, '#0c0b0c', { claw: 4.2 * k, hook: -0.24, clawCol: '#2c2a2c' });
}
// コトドリの くちばし・からだ・つばさ・目（2まいで 同じ からだ）。あしと しっぽは よぶ がわで 先に 描く
function lyreBody(ctx, seed, parts = LYRE_PARTS) {
  const edge = '#2c1e16';
  const body = bodyLine(parts);
  beak(ctx,
    [[-39, -20.4], [-44, -19.8], [-49.4, -18.2], [-53, -16, 1], [-47, -16.6], [-39, -16.6]],
    [[-39, -16.8], [-47, -16.8], [-52.4, -16.1, 1], [-47, -14.8], [-39, -14.4]],
    '#26262a', '#34343a', '#0a0a0c', { nostril: [-43.6, -18.4, 0.9, 0.4], shine: [[-42, -19.4], [-48, -18]] });
  shape(ctx, body, lgrad(ctx, -4, -8, -8, 22, ['#5e4636', '#6a5242', '#8c7c6c']), null);
  patch(ctx, body, [[-46, -28], [-32, -28], [-24, -20], [-25, -8], [-31, -7], [-44, -12]], '#6c625c', 2);
  // のど〜くびの まえは あかみの ある ちゃいろ
  within(ctx, body, () => {
    for (let k = 0; k < 10; k++) shape(ctx, [[-42, -12.6], [-36, -11 + k * 0.2], [-31 - k * 0.3, -4], [-26 - k * 0.4, 5 - k * 0.3], [-34, 6], [-44, -4]], 'rgba(120,66,42,0.085)', null);
  });
  const flow = (x, y) => (x < -20 ? 0.95 : 0.35 + Math.max(0, y - 6) * 0.03);
  within(ctx, body, () => {
    tiles(ctx, [[-13, 3], [-13, -6], [4, -6], [24, 0], [24, 8], [10, 6]], 5, flow, (x, y, i) => ['rgba(100,74,56,0.7)', 'rgba(88,64,48,0.7)', 'rgba(94,70,54,0.7)'][i % 3], 'rgba(40,26,18,0.3)', seed, { w: 0.35, long: 1.5, jitter: 0.5 });
    furFlow(ctx, [[-30, 2], [-14, 8], [4, 12], [16, 14], [12, 24], [-10, 24], [-24, 12]], 90, 3, flow, 'rgba(60,44,34,0.35)', seed + 1, 0.32);
    furFlow(ctx, [[-30, 2], [-14, 8], [4, 12], [16, 14], [12, 24], [-10, 24], [-24, 12]], 64, 3, flow, 'rgba(206,190,172,0.4)', seed + 2, 0.32);
    furFlow(ctx, [[-44, -22], [-34, -26], [-27, -16], [-28, -3], [-38, -8]], 64, 2, 0.8, 'rgba(40,32,30,0.35)', seed + 3, 0.28);
    // 目の まわりの あおみの ある はいいろの はだ
    shape(ctx, [[-42.4, -19], [-39.6, -21.6], [-35.6, -21.4], [-33.2, -19], [-35, -16.6], [-39, -16.4]], 'rgba(132,146,162,0.75)', 'rgba(132,146,162,0.3)', 0.8);
  });
  volume(ctx, body, { dark: 0.14, wide: 3.6, light: 0.08 });
  edgeWhere(ctx, body, (x, y) => x < 21 && !(x < -41 && y > -20.6 && y < -14.6), edge, 0.5);
  foldedWing(ctx, [-18, 7.4], [23, 12.4], 12.4, {
    prim: '#4e3426', primFringe: 'rgba(150,100,70,0.5)',
    sec: '#6a4028', secFringe: 'rgba(172,112,74,0.55)',
    tert: '#74482e', tertFringe: 'rgba(180,120,80,0.5)',
    great: '#70462e', greatFringe: 'rgba(176,118,80,0.4)',
    median: '#694432', medianFringe: 'rgba(160,110,80,0.35)',
    lesser: '#624838', lesserLine: 'rgba(36,22,14,0.3)',
    edge: 'rgba(30,18,12,0.5)',
  }, { nPrim: 4, nSec: 5, primProj: 0.16, seed: seed + 4 });
  birdEye(ctx, -37.6, -19, 1.75, { iris: '#21140e', rim: 'rgba(20,16,16,0.9)' });
}
const lyreThighs = (ctx) => {
  thighTuft(ctx, 11, 23.4, 4.6, 1.3, 7, ['#5f5043', '#67574a', '#5a4b3f'], null, 2236);
  thighTuft(ctx, 1, 25.6, 5, 1.3, 7.4, ['#6d5e51', '#766658', '#65574a'], null, 2237);
};
// こしの 羽を しっぽの ねもとに かぶせる（どこから しっぽかの 線を なくす。はだかの ねもとだと さしこんだ 取っ手に 見えた）。list = [ねもと x, y, 先 x, y, まがり]
function rumpCover(ctx, list, seed) {
  const r = seeded(seed);
  for (const [x0, y0, x1, y1, bend = 0] of list) feather(ctx, [x0, y0], [x1 + (r() - 0.5) * 1.6, y1 + (r() - 0.5) * 1.2], 3.8, ['#5c4434', '#664c3a', '#573f30'][Math.floor(r() * 3)], 'rgba(36,22,14,0.3)', { tip: 0.2, base: 0.9, bend, shaft: 'rgba(30,18,12,0.25)' });
}
// しっぽを 上げる すがたの からだ: こしの りんかくが そのまま 上へ のぼって しっぽに つづく（こしを 太く のぼらせる。細いと しっぽを さしこんだ ように 見えた）
const LYRE_UP_PARTS = [...LYRE_PARTS, { c: [11, 4, 8.8, 27, -5, 6.6], k: 8 }];
const lyrebird = {
  group: 'lyrebird', level: 3, similar: ['peacock', 'pheasant', 'birdOfParadise'],
  box: [-53, -86, 86, 56],
  draw(ctx) {
    // ひくい つちの やま（うすい 色。ゲームの かげで とりと くっついて 1つに ならない ように ひくく）
    const mound = [[-40, 53], [-33, 51.4], [-22, 49.4], [-10, 47.2], [2, 46.4], [14, 46], [26, 48], [36, 51], [43, 53], [36, 54.4], [2, 55], [-33, 54.4]];
    shape(ctx, mound, lgrad(ctx, 0, 46, 0, 55, ['#d3bfa4', '#e9dfd0']), null);
    for (const [x, y, l] of [[-28, 51.6, 9], [-12, 49.6, 7], [6, 50.4, 12], [22, 50, 8], [-4, 52.6, 14], [28, 52.6, 7]]) stroke(ctx, [[x, y], [x + l * 0.5, y - 0.6], [x + l, y + 0.2]], 'rgba(150,120,88,0.45)', 0.4);
    // しっぽ: うしろの ふちの ふとい 羽 → あいだを うめる レース → 前の ふちの ふとい 羽。
    // path(k, e): k = 0（前へ たおれて あたまの 上） 〜 1（うしろの 上）、e = 長さの ばらつき
    const path = (k, e) => {
      const q = [[20 + k * 2, 2], [36 + k * 6, -14 - k * 8], [2 + k * 44, -48 - k * 10 + k * (1 - k) * -14], [-37 + k * 72 + k * (1 - k) * -14 + e * (0.9 - k), -53 - k * 25 - k * (1 - k) * 34 + e * 0.9]];
      return Array.from({ length: 8 }, (_, i) => {
        const u = i / 7;
        const v = 1 - u;
        return [0, 1].map((c) => v * v * v * q[0][c] + 3 * v * v * u * q[1][c] + 3 * v * u * u * q[2][c] + u * u * u * q[3][c]);
      });
    };
    lyrate(ctx, [[22, 2], [35, -6], [45, -20], [49, -37], [52, -52], [58.6, -63], [68, -67.8], [77, -65], [79.6, -57]], 1, 1, 2221);
    lace(ctx, [[1, 5], [0.88, 0], [0.76, 6], [0.64, 1], [0.52, 7], [0.4, 0], [0.28, 5]].map((q) => path(...q)), 8.6, 2222);
    lace(ctx, [[0.94, 9], [0.7, 12], [0.46, 9], [0.16, 1], [0.03, 7], [-0.07, 2], [-0.17, 6]].map((q) => path(...q)), 8, 2224, { gap: 3, veil: 'rgba(190,200,216,0.15)' });
    lyrate(ctx, [[21, 2], [32, -8], [32.4, -24], [21, -37], [4, -45], [-13, -49.6], [-26, -54], [-35.4, -61.6], [-38.6, -71], [-34, -79], [-25.6, -80]], -1, 1, 2223);
    for (const [hip, heel, foot, k, col] of [[[9, 14], [16.6, 28], [12, 43.4], 0.94, '#2c292b'], [[-1, 15], [5, 29.4], [-2, 45], 1, '#1f1d20']]) {
      bentLeg(ctx, hip, heel, foot, 2.9 * k, col, '#0a0a0b', { rings: 7, line: 'rgba(170,170,180,0.35)' });
      lyreFoot(ctx, foot[0], foot[1], 0.86 * k, col);
    }
    // しっぽの 下の 羽（からだの 下がわから ねもとへ）
    rumpCover(ctx, [[13, 11, 28, 4.6, 2.2], [14, 10, 32, 1.6, 2.8], [15, 9, 35.6, -1.8, 3], [15, 8.4, 31, 1, 1.6], [16, 7, 34.6, -1.4, 1.8], [17, 5, 36.4, -5, 1.8]], 2238);
    lyreBody(ctx, 2230, LYRE_UP_PARTS);
    // 上の 羽: せなかから しっぽの はじまりへ、上へ まがりながら かさなる
    rumpCover(ctx, [[18, 5.4, 35, -5.4, 1.6], [18.6, 3.4, 36.6, -9.4, 2], [18, 1, 36, -13, 2.2], [16.6, -1, 33.2, -13.4, 1.8], [14, 5, 30, -1.4, 1.4], [14.6, 2.6, 31.6, -5.4, 1.6], [13.4, 0.4, 30.4, -7.6, 1.6], [11, -2, 27, -7.4, 1], [10, 4, 24.4, 1.2, 0.8], [9.4, 1.4, 24.6, -1.8, 0.8], [7, -1.4, 21.4, -4, 0.5]], 2239);
    lyreThighs(ctx);
  },
};

// ---------- コトドリ（2まいめ: じめんを あるく いつもの すがた。真横・左むき） ----------
// しっぽは とじて うしろへ ながく ひく（たてごとの 形に いつも 立てて いる わけでは ない）。上から 見える がわは レースも ちゃいろっぽい。
// ふとい 2本は たばの 上と 下の はしに 1本ずつ。先の まきが どちらも 見える ように、上は 上へ・下は 下へ、ちがう つよさで まく
const lyrebirdWalk = {
  box: [-54, -38, 115, 55],
  draw(ctx) {
    shadowAt(ctx, 14, 48.6, 48, 2);
    // レースは 枝を じくに そわせて ねかせる（交わりが 多いと 金あみや 魚を とる あみに 見えた）。先は まきの はじまりまで、長さは ふぞろい
    const soft = { from: 0.16, gap: 1.7, fwd: 1.5, lat: 0.5, w: 0.34, shaft: '#75675d', cols: ['rgba(126,110,98,0.85)', 'rgba(172,158,146,0.95)'], veil: 'rgba(206,194,182,0.4)' };
    const path = (k, e) => [[17, 1 + k * 4], [44, -0.4 + k * 8.6], [68, 3 + k * 12.6], [88 + e * 0.6, 4.4 + k * 17], [102 + e, 8 + k * 21 + (e % 3)]];
    lyrate(ctx, [[17, 1], [40, -2.4], [62, -0.4], [78, 0.6], [90, -2.8], [99.6, -9], [105.6, -17], [106.4, -25.4], [100, -30.6]], -1, 0.94, 2241);
    lace(ctx, [[0.02, -7], [0.22, 5], [0.42, -2], [0.6, 7], [0.8, 1]].map((q) => path(...q)), 6, 2242, soft);
    lyrate(ctx, [[17, 5], [38, 8], [58, 15], [74, 20.6], [87, 23], [98, 26.8], [106, 33], [109, 41], [104.4, 47.6]], 1, 1, 2243);
    lace(ctx, [[0.12, 2], [0.34, 9], [0.54, -5], [0.72, 4]].map((q) => path(...q)), 5.4, 2244, { ...soft, veil: 'rgba(214,204,194,0.28)' });
    // あるく あし: てまえは 前へ、むこうは うしろへ。どちらも 地面に つける
    for (const [hip, heel, foot, k, col] of [[[9, 14], [21.6, 28], [20.4, 43.2], 0.94, '#2c292b'], [[-1, 15], [1.4, 30], [-9, 45], 1, '#1f1d20']]) {
      bentLeg(ctx, hip, heel, foot, 2.9 * k, col, '#0a0a0b', { rings: 7, line: 'rgba(170,170,180,0.35)' });
      lyreFoot(ctx, foot[0], foot[1], 0.86 * k, col);
    }
    lyreBody(ctx, 2230);
    lyreThighs(ctx);
    // こしの 羽を しっぽの ねもとに かぶせる（どこから しっぽかの 線を なくす）。先の 列ほど 長く うすい 色に して、ちゃいろ → レースの 色へ すこしずつ かえる
    const rr = seeded(2245);
    for (const [x0, l0, n, cols] of [[20, 34, 6, ['#8d7b6c', '#857262', '#94836f']], [17, 27, 6, ['#75604f', '#6e5847', '#7c6756']], [14.6, 19, 6, ['#645040', '#5e4838', '#6a5444']], [12, 12, 6, ['#5c4434', '#664c3a', '#573f30']]]) {
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        const y = -1.6 + k * 8.4 + rr() * 0.6;
        const x = x0 + rr() * 2;
        const a = 0.02 + k * 0.24 + (rr() - 0.5) * 0.06;
        const l = l0 * (0.72 + rr() * 0.5) - Math.abs(k - 0.5) * 5;
        feather(ctx, [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 3.4, cols[i % 3], 'rgba(36,22,14,0.22)', { tip: 0.08, base: 0.9 });
      }
    }
  },
};

// ---------- カササギ（つばさを ひろげて とぶ。ななめ上から・左むき） ----------
// もと: グンカンドリの 2まいめ（つばさの 組み方）。とまった すがたは オナガと 同じ かげに なるので、とぶ すがたを 1まいめに した。
// 資料の 数字: 全長 45cm の 半分が しっぽ、つばさを ひろげると 55cm くらい。つばさは みじかく はばが ひろく、先が まるい（グンカンドリの 長く とがる つばさと はんたい）。
// しっぽは まんなかが いちばん 長く、外ほど みじかい ひしがた。
// 色: あたま・むね・せなか・しっぽは くろ、かたと おなかは まっしろ、初列かざきりは くろい ふちの 中が 白、次列は あおい つや、しっぽは みどりと むらさきの つや。
// てまえの つばさは からだの 上に のせ、つけねを 白い かたの 羽で おおう（かたから 生えて 見える）。むこうの つばさは せなかの うしろに かくれる
const MG = bender(0.14);
const MAGFLY_PARTS = MG.parts([
  { e: [-37.4, -2.6, 9, 8, -0.04] },
  { c: [-34, -1, 7.4, -20, 0.6, 10.4] },
  { e: [-9, 1.6, 20, 11, 0.02] },
  { c: [2, 2, 9.6, 20, 2.4, 5] },
  { e: [8, 7.4, 13, 8, -0.1] }, // おなか〜わき（つばさの うしろに 白い ところが 見える）
]);
// つばさの ものさし: u = つけね → 先、v = 前の ふち → うしろ。sw = 先へ いくほど うしろへ ながれる 量（手くびから 先を うしろへ まげる）。
// むこうの つばさは おくへ むくので みじかく、もっと うしろへ ながす（左右 同じ 形だと プロペラや 飛行機に 見えた）
const magWing = (o, U, V, sw) => (u, v) => {
  const q = v + sw * (Math.max(0, u) / 57) ** 2;
  return MG.p(o[0] + u * U[0] + q * V[0], o[1] + u * U[1] + q * V[1]);
};
const MAG_NEAR = magWing([-20.6, 3.4], [-0.1, 0.98], [0.94, 0.06], 7);
const MAG_FAR = magWing([-16, -4], [0.12, -0.78], [0.84, -0.04], 15);
// 初列かざきりの 先（いちばん 外 → 内）。外の 1まいは みじかく、4まいめが いちばん 長い（まるい つばさ）。内がわは 次列の 先へ なめらかに つづく
const MAG_PRIMS = [[49, -2.6], [54.6, 1.4], [58.2, 6.4], [58.8, 12.2], [57.2, 17.8], [54, 22.6], [49.8, 26.4], [45.4, 29], [41, 30.6], [36.6, 31.6]];
// 羽の ねもとは 手くびから 先の ほねに そって ずらして ならべる（1つの 点から ひらくと、白い ところが うでの 先に つけた 扇に 見えた）
const magPrimBase = (i) => [34 - i * 1.15, -4.6 + i * 0.75];
// 前の ふち: うでは すこし 前へ、手くび（u = 22）から 先は 先まで なめらかに うしろへ
const MAG_FRONT = [[-4, 2], [4, -3.6], [12, -8.4], [19, -11.4], [25, -11.6], [32, -10], [38, -8], [43, -5.8]];
function magpieWing(ctx, F, seed, sz = 1) {
  const r = seeded(seed);
  const edge = 'rgba(2,4,8,0.85)';
  const g = (u0, v0, u1, v1, stops) => lgrad(ctx, ...F(u0, v0), ...F(u1, v1), stops);
  // 前の ふち → 先 → うしろの ふちを 1まいの 形に した 下地（羽を ばらばらに 置くと からだから はなれて 見える）
  const base = [...MAG_FRONT, [43, 2], [44, 16], [38, 25], [28, 28], [14, 28], [3, 26], [-5, 20]].map(([u, v]) => F(u, v));
  shape(ctx, base, '#111419', edge, 0.4);
  // 次列かざきり（あおい つや）: 先 → つけねの じゅんに かさねる
  const n = 9;
  const secs = () => {
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const tip = [32.4 - k * 31, 31.6 - k * 1.2 - k ** 4 * 2.6 + (r() - 0.5) * 0.6];
      feather(ctx, F(29 - k * 25, 2), F(...tip), 5.2 * sz, g(16, 8, 16, 34, ['#141b2c', '#1a3870', '#214b88', '#162c50']), edge, { tip: 0.75, base: 1, fringe: 'rgba(120,170,226,0.4)', fringeW: 0.3, shaft: 'rgba(6,10,20,0.5)' });
    }
  };
  // 初列かざきり: くろい 羽の まんなかに 白い ところ。先と ふちは くろい まま（白い 紙の 上でも 形が わかる）。内がわの 羽ほど 白が みじかい
  MAG_PRIMS.forEach((q, i) => {
    const b = magPrimBase(i);
    const B = feather(ctx, F(...b), F(...q), 6.6 * sz, '#14171d', edge, { tip: 0.55, base: 0.3 });
    const L = B.f.L;
    const t0 = 0.3 + (i > 6 ? (i - 6) * 0.05 : 0) + (i < 3 ? (3 - i) * 0.03 : 0);
    const t1 = i === 0 ? 0.8 : 0.9 - (i > 6 ? (i - 6) * 0.04 : 0);
    const w = 6.6 * sz;
    const panel = [[t0, -0.12], [t0 + 0.08, -0.32], [t1 - 0.12, -0.34], [t1 - 0.02, -0.2], [t1, 0.04], [t1 - 0.03, 0.24], [t1 - 0.14, 0.33], [t0 + 0.08, 0.33], [t0, 0.14]].map(([t, v]) => B.f.at(t * L, v * w));
    shape(ctx, panel, '#fbfcfd', null);
    within(ctx, panel, () => {
      ctx.beginPath(); // すじは 1つの 道に まとめて 1回で ひく（1本ずつだと おもい）
      for (let t = t0; t < t1; t += 0.05) {
        const [p0, p1] = [B.f.at(t * L, 0), B.f.at((t + 0.05) * L, -w * 0.4)];
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
      }
      ctx.strokeStyle = 'rgba(150,166,190,0.35)';
      ctx.lineWidth = 0.26;
      ctx.stroke();
      stroke(ctx, [B.f.at(t0 * L, w * 0.3), B.f.at(t1 * L, w * 0.3)], 'rgba(150,166,190,0.3)', 1);
    });
    stroke(ctx, [B.f.at(0.1 * L, 0), B.f.at(0.95 * L, 0)], 'rgba(40,46,58,0.6)', 0.32);
  });
  secs();
  // おおい羽: 大きい 列 → 中 → 小さい うろこ
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    feather(ctx, F(33 - k * 8, -5.6 + k * 3), F(43.4 - k * 13, -3.4 + k * 14.4 - k * k * 1.5), 4.6 * sz, '#12151b', edge, { tip: 0.6, base: 0.3, fringe: 'rgba(90,120,160,0.3)', fringeW: 0.3 });
  }
  for (let i = 0; i < 10; i++) {
    const k = i / 9;
    feather(ctx, F(30 - k * 27, -4 - Math.sin(k * PI) * 1.4 + k * 4), F(30.6 - k * 29, 12.4 + k * 0.6 + (r() - 0.5) * 0.8), 4.7 * sz, g(16, 2, 16, 16, ['#12161f', '#1a3466', '#1c3d76']), edge, { tip: 0.75, base: 1, fringe: 'rgba(110,156,212,0.34)', fringeW: 0.3 });
  }
  const cov = [...MAG_FRONT, [38, -3], [31, 2.4], [20, 3], [8, 4.6], [-3, 8]].map(([u, v]) => F(u, v));
  const o = F(0, 0);
  const d = F(1, 9);
  within(ctx, base, () => tiles(ctx, cov, 4.8, Math.atan2(d[1] - o[1], d[0] - o[0]), (x, y, i) => ['#15181f', '#191d26', '#12151b'][i % 3], 'rgba(110,130,160,0.24)', seed + 1, { w: 0.3, long: 1.3, jitter: 0.5 }));
  stroke(ctx, MAG_FRONT.map(([u, v]) => F(u, v + 0.3)), 'rgba(130,146,176,0.35)', 0.8);
}
// かたの 白い 羽（つばさの つけねを おおう 大きな だえん）。a → b = だえんの じく（まえ → うしろ）、h = はばの 半分。
// 小さい 羽を うしろから 前へ かさね、前の はしに くろい 羽の 先を かぶせる（大きな 羽を 4〜5まい ならべると、板や 手ぶくろを のせた ように 見えた）
function whiteScaps(ctx, a, b, h, seed) {
  const f = frame(a, b);
  const r = seeded(seed);
  for (let j = 5; j >= 0; j--) {
    const u = j / 5;
    const n = 4 - (j === 5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const v = (i / (n - 1) - 0.5) * 2;
      const hh = h * Math.sqrt(Math.max(0.12, 1 - (u * 0.92 - 0.36) ** 2 * 1.9)) * 0.86;
      const x = f.L * u * 0.74 - Math.abs(v) * f.L * 0.03 + (r() - 0.5) * 1.4;
      const l = f.L * (0.28 + r() * 0.05);
      const p0 = f.at(x, v * hh);
      const p1 = f.at(x + l, v * hh * 0.84 + (r() - 0.5) * 0.8);
      feather(ctx, p0, p1, h * 0.62, ['#fcfdfe', '#f7f9fb'][(i + j) % 2], 'rgba(128,142,164,0.42)', { tip: 0.6, base: 0.95, ew: 0.24, shaft: 'rgba(150,164,186,0.28)' });
    }
  }
  for (let i = 0; i < 9; i++) {
    const v = ((i * 5) % 9) / 4 - 1;
    const x = -6 + Math.abs(v) * 2.4 + r() * 1.6;
    const p0 = f.at(x, v * h * 1.05);
    feather(ctx, p0, f.at(x + 6.4 + r() * 2.4, v * h * 0.95), h * 0.42, '#15171d', 'rgba(96,112,146,0.22)', { tip: 0.1, base: 0.8, ew: 0.24 });
  }
}
// くろい むねと 白い おなかの さかい: くろい 羽の 先を 白の 上へ ふぞろいに のばす
function blackHem(ctx, line, a, seed) {
  const r = seeded(seed);
  for (const [x, y] of resample(line, 13)) {
    const q = a + (r() - 0.5) * 0.5;
    const l = 4 + r() * 3;
    feather(ctx, [x - Math.cos(q) * 2, y - Math.sin(q) * 2], [x + Math.cos(q) * l, y + Math.sin(q) * l], 2.4, '#14161b', null, { tip: 0.05, base: 0.9 });
  }
}
const magpie = {
  group: 'crow', level: 2, similar: ['azureMagpie', 'crow', 'jay'],
  box: [-54, -49, 78, 61],
  draw(ctx) {
    const { p, line, P } = MG;
    const edge = '#0a0c10';
    const black = '#14161b';
    const body = bodyLine(MAGFLY_PARTS);
    magpieWing(ctx, MAG_FAR, 2251, 0.82);
    // しっぽ: 外の みじかい 羽から まんなかの いちばん 長い 羽へ かさねる
    for (const [k, l] of [[-1, 34], [1, 34], [-0.8, 41.6], [0.8, 41.6], [-0.6, 46.4], [0.6, 46.4], [-0.4, 50.4], [0.4, 50.4], [-0.2, 55.4], [0.2, 55.4], [0, 65]]) {
      const a = 0.05 + k * 0.32;
      const b = [14 + Math.cos(a) * l, 2.4 + Math.sin(a) * l];
      feather(ctx, p(13, 2.4 + k * 2.6), p(...b), 7.6, lgrad(ctx, ...p(22, 0), ...p(74, 4), ['#12161a', '#16382f', '#1a4a40', '#2a2a52', '#16161e']), edge, { tip: 0.55, base: 0.6, fringe: 'rgba(110,190,170,0.35)', fringeW: 0.32, shaft: 'rgba(0,0,0,0.45)' });
    }
    // くちばし
    beak(ctx,
      line([[-43, -5.8], [-46.6, -5.8], [-50.8, -4.6], [-54.2, -2.2, 1], [-49, -2.5], [-43, -2.4]]),
      line([[-43, -2.5], [-49, -2.5], [-53.8, -2.2, 1], [-49.4, -1.1], [-43, -0.4]]),
      '#1f2024', '#2a2b30', '#060608', { shine: line([[-45, -5], [-48.6, -4.6], [-51.4, -3.4]]) });
    shape(ctx, body, black, null);
    // まっしろな おなか〜わき（下の ふちは りんかく そのもの。しっぽの 下は くろへ、羽の 先で きえる）
    patch(ctx, body, P([[-26, 10], [-12, 8], [2, 5.6], [12, 4.6], [19, 5], [23, 7], [18, 18], [-8, 19], [-22, 15]]), '#fbfcfd');
    within(ctx, body, () => {
      for (const [x, y, l] of [[15, 6, 8], [16, 8, 7], [12, 5.4, 7], [14, 10.4, 7], [8, 5.8, 6]]) feather(ctx, p(x, y), p(x + l, y - 0.6 - (y - 7) * 0.24), 2.2, '#f6f8fb', null, { tip: 0.05, base: 0.8 });
    });
    within(ctx, body, () => {
      furFlow(ctx, P([[0, 7], [8, 6], [22, 6], [16, 16], [0, 16]]), 60, 2.2, 0.2, 'rgba(130,146,170,0.4)', 2253, 0.26);
      tiles(ctx, P([[-26, -8], [-6, -10], [14, -5], [18, 0], [0, 0], [-24, 0]]), 4, 0.14, (x, y, i) => ['#16191f', '#1b1f27', '#13161b'][i % 3], 'rgba(110,130,160,0.2)', 2254, { w: 0.3, long: 1.5, jitter: 0.5 });
      furFlow(ctx, P([[-46, -8], [-34, -10], [-22, -8], [-18, 6], [-34, 6]]), 80, 2, 0.35, 'rgba(120,136,176,0.3)', 2255, 0.26);
      const [gx, gy] = p(-36, -7);
      ctx.fillStyle = rgrad(ctx, gx, gy, 9, ['rgba(90,110,190,0.34)', 'rgba(90,110,190,0)']);
      ctx.fillRect(gx - 9, gy - 9, 18, 18);
    });
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.05 });
    // こしの くろい 羽を しっぽの ねもとに かぶせる
    for (const [x, y, l, a] of [[14, -1, 11, 0], [14, 1, 13, 0.02], [14, 3, 14, 0.05], [14, 5, 12, 0.08], [12, 2, 12, 0.04]]) feather(ctx, p(x, y), p(x + Math.cos(a) * l, y + Math.sin(a) * l), 3.6, '#15181d', 'rgba(90,110,140,0.2)', { tip: 0.2, base: 0.9 });
    edgeWhere(ctx, body, (x, y) => (x < 2 || y < 0) && x < 18 && Math.hypot(x - p(-45, -3)[0], y - p(-45, -3)[1]) > 4.4, edge, 0.5);
    edgeWhere(ctx, body, (x, y) => x >= 1 && y > 0 && x < 16, 'rgba(110,124,146,0.9)', 0.45);
    // てまえの つばさ → かたの 白い 羽（つばさの つけねに そって うしろへ。くろい せなかの 両がわで V の 字に なる。むこうがわは ほそく のぞく）
    magpieWing(ctx, MAG_NEAR, 2256);
    whiteScaps(ctx, p(-14, -7.6), p(8, -7.4), 2.2, 2258);
    whiteScaps(ctx, p(-17, 0.8), p(12.4, 3.4), 5, 2257);
    birdEye(ctx, ...p(-39.4, -4.2), 1.8, { iris: '#20140e', rim: 'rgba(130,140,166,0.75)' });
  },
};

// ---------- カササギ（2まいめ: じめんを あるく。真横・左むき） ----------
// 佐賀などで よく 見る すがた。からだは ほぼ 水平、しっぽを 水平より すこし 上げる。くろい むねと 白い おなかの さかいは あしの まえ。
// 白い かたは くろい せなかと あおい つばさの あいだの 大きな だえん
const MAGWALK_PARTS = [
  { e: [-34, -13, 8.7, 7.7, 0.04] },
  { c: [-31, -8, 8, -18, 1, 12] },
  { e: [-5, 3.4, 20.6, 13.2, -0.06] },
  { c: [6, 1, 10.6, 21, -3, 5] },
  { c: [-4, 10, 8, -2, 19.4, 3.4] },
  { c: [4, 7, 9.2, 16, 1, 6.6] }, // おなか → しっぽの 下へ なだらかに 上がる
];
const magpieWalk = {
  box: [-54, -23, 82, 41],
  draw(ctx) {
    const edge = '#0a0c10';
    const black = '#14161b';
    const leg = '#26272c';
    const body = bodyLine(MAGWALK_PARTS);
    shadowAt(ctx, 4, 37.6, 32, 1.8);
    // しっぽ: 下の みじかい 外の 羽 → 上の いちばん 長い 羽（段に なる）
    for (const [v, l, a] of [[4.6, 30, 0.03], [3.6, 38, 0], [2.6, 46, -0.03], [1.6, 54, -0.06], [0.6, 60, -0.085], [-0.6, 65, -0.11]]) {
      const b = [16 + Math.cos(a) * l, -2 + v + Math.sin(a) * l];
      feather(ctx, [14, -2 + v * 0.8], b, 6.6, lgrad(ctx, 24, 0, 80, -6, ['#12161a', '#16382f', '#1a4a40', '#2a2a52', '#16161e']), edge, { tip: 0.5, base: 0.7, fringe: 'rgba(110,190,170,0.35)', fringeW: 0.32, shaft: 'rgba(0,0,0,0.45)' });
    }
    // あし（あるく: てまえは 前へ、むこうは うしろへ）。むこうの ももも 羽で つつむ（はだかの 棒が おなかから 出ると はりつけた ように 見える）
    const step = (hip, heel, foot, k, col) => {
      bentLeg(ctx, hip, heel, foot, 2.4 * k, col, '#08080a', { rings: 6, line: 'rgba(170,174,186,0.35)' });
      for (const [dx, dy, h] of [[5.4, 1.4, 0.3], [-6.4, 0.1, -0.3], [-8.4, 1.6, -0.3], [-5, 2.6, -0.3]]) toe(ctx, [[foot[0], foot[1]], [foot[0] + dx * 0.5 * k, foot[1] + (dy * 0.4 - 0.3) * k], [foot[0] + dx * k, foot[1] + dy * k]], 1.7 * k, col, '#08080a', { claw: 2.2 * k, hook: h });
    };
    step([8, 11], [16.4, 23], [14.6, 34.6], 0.94, '#33343a');
    shape(ctx, [[1, 8], [13, 6], [15.6, 12], [16.4, 17.6], [15.6, 20.4], [13, 19.6], [8, 17]], '#d3dae4', 'rgba(110,124,146,0.8)', 0.4);
    thighTuft(ctx, 14.8, 19.4, 3.2, 1.1, 4.4, ['#d3dae4', '#cbd3de', '#dae0e9'], 'rgba(130,144,166,0.35)', 2267);
    step([-3, 14], [0.4, 25], [-7.6, 35.8], 1, leg);
    beak(ctx,
      [[-38, -16], [-43.6, -15.9], [-48.4, -14.3], [-52.4, -11.2, 1], [-46, -12], [-38, -11.8]],
      [[-38, -12], [-46, -12.1], [-51.8, -11.3, 1], [-46, -10.3], [-38, -9.3]],
      '#1f2024', '#2a2b30', '#060608', { shine: [[-42, -15], [-46, -14.2], [-49.4, -12.6]] });
    shape(ctx, body, black, null);
    patch(ctx, body, [[-14, 6], [-6, 2], [8, 1], [14, 3], [15.4, 6.4], [13, 22], [-6, 24], [-15, 18], [-19, 11.6]], '#fbfcfd');
    // 白い 羽の 先が、しっぽの 下の くろへ ふぞろいに のびる
    within(ctx, body, () => {
      for (const [x, y, l, a] of [[11, 4, 7, -0.2], [11.4, 6, 7.4, -0.36], [11, 8.4, 7.6, -0.5], [9.6, 10.6, 7.6, -0.56], [8, 12.6, 7, -0.6]]) feather(ctx, [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 3, '#f7f9fb', null, { tip: 0.05, base: 0.9 });
    });
    within(ctx, body, () => {
      furFlow(ctx, [[-14, 8], [4, 6], [16, 5], [10, 20], [-6, 21]], 70, 2.4, 0.7, 'rgba(130,146,170,0.42)', 2261, 0.26);
      furFlow(ctx, [[-43, -18], [-30, -21], [-16, -8], [-16, 6], [-28, 2], [-42, -8]], 120, 2.2, 0.7, 'rgba(120,136,176,0.32)', 2262, 0.28);
      for (const [x, y, q, col, a] of [[-33, -17, 9, '90,110,190', 0.36], [-24, 0, 11, '80,150,140', 0.26]]) {
        ctx.fillStyle = rgrad(ctx, x, y, q, [`rgba(${col},${a})`, `rgba(${col},0)`]);
        ctx.fillRect(x - q, y - q, q * 2, q * 2);
      }
    });
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.05 });
    within(ctx, body, () => blackHem(ctx, [[-12.6, 4], [-16, 7.4], [-18.4, 11], [-20, 14]], 0.5, 2266));
    edgeWhere(ctx, body, (x, y) => (x < 20 || y < -4) && x < 24 && Math.hypot(x + 42, y + 12.6) > 4.4 && !(y > 4 && x > -17), edge, 0.5);
    edgeWhere(ctx, body, (x, y) => y > 4 && x > -15.5 && x < 16, 'rgba(110,124,146,0.9)', 0.45);
    thighTuft(ctx, -1.6, 20.6, 3.6, 1.3, 4.8, ['#f6f8fb', '#f1f4f8', '#ebeff5'], null, 2263);
    // つばさ（こい あおの つや。下の ふちに 白い 羽が すこし）
    const W = foldedWing(ctx, [-13.6, 11.6], [35, 4.4], 18.2, {
      prim: '#141a26', primFringe: 'rgba(90,130,190,0.4)',
      sec: '#1b3a74', secFringe: 'rgba(120,170,226,0.5)',
      tert: '#1d4180', tertFringe: 'rgba(120,170,226,0.45)',
      great: '#1a3464', greatFringe: 'rgba(110,156,212,0.36)',
      median: '#17233c', medianFringe: 'rgba(110,146,196,0.3)',
      lesser: '#161a22', lesserLine: 'rgba(110,130,170,0.25)',
      edge: 'rgba(2,4,10,0.65)',
    }, { nPrim: 5, nSec: 6, nGreat: 8, primProj: 0.22, seed: 2264 });
    // おなかの 白い 羽を つばさの 下の ふちに かぶせる（おおい羽の 先が まっすぐ ならぶと、つみきを はめた ように 見えた）。
    // おなかと 同じ 色で、つばさの ふちに そわせる（むきが ばらばらだと やぶれた 布に、まっしろだと しぼり出した クリームに 見えた）
    const wr = seeded(2268);
    within(ctx, body, () => {
      for (let i = 0; i < 20; i++) {
        const k = i / 19;
        const q = W.A(0.08 + k * 0.42, 0.25 - k * 0.08 + (wr() - 0.5) * 0.06);
        const a = W.f.ang + 0.1 + wr() * 0.3;
        const l = 5 + wr() * 3;
        feather(ctx, q, [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l], 2.8, ['#eef0f3', '#e9ebee', '#e5e7e9'][i % 3], null, { tip: 0.05, base: 0.8 });
      }
      furFlow(ctx, [W.A(0.06, 0.2), W.A(0.5, 0.06), W.A(0.56, 0.2), W.A(0.3, 0.46), W.A(0.1, 0.5)], 34, 2.6, W.f.ang + 0.1, 'rgba(130,146,170,0.4)', 2269, 0.26);
    });
    // 白い かた: せなかの 線に そう 大きな だえん（つばさの 上の ふちに かぶさる）
    whiteScaps(ctx, [-13, -3.6], [13, -0.6], 4.6, 2265);
    birdEye(ctx, -35.6, -14.6, 1.9, { iris: '#20140e', rim: 'rgba(130,140,166,0.75)' });
  },
};

// ---------- ハタオリドリ（すの 入り口の 下に ぶらさがって つばさを ひらく オス。左むき） ----------
// もと: カナリアの 羽の 作り方。種類は ズグロウロコハタオリ（はんしょくの ときの オス）。資料の 数字: 全長 15〜17cm、ずんぐりして あたまが 大きく、しっぽは みじかく 四角い。
// くちばしは ふかい 円すいで あたまより すこし みじかい。すは 長さ 14〜17cm・高さ 11〜13cm で、入り口は 下。
// できあがった すの 入り口に ぶらさがり、つばさを ふるわせて メスを よぶ すがた。
// 色: あたま ぜんぶと さきの とがった のどは くろ、うなじと むねの ふちは くり色、おなかは あかるい きいろ、せなかは くろと きいろ、
// つばさは くろっぽく 羽の ふちが きいろ、しっぽは オリーブがかった きいろ、目は あか、あしは うすい もも色。
// すがた: 両足で 入り口の ふちを つかんで ぶらさがり、おなかを すへ むける。あたまは おこして すを 見る。
// あたまと しっぽを 同じ 高さに した まっさかさまは、「せなかから あしが 生えた とり」「おちる・しんだ とり」に 見えたので、
// からだを ななめに 立てて あたまを しっぽより 高くし、つばさは てまえを 下へ、むこうを 上へ 大きく ひらく（同じ むきに かさねると、せなかの 1か所に まとまって 見えた）。
// あしは ももの 羽を 長く して みじかく 見せる（長い すねが まっすぐ 上へ のびると、すから さがる ひもに 見えた）。
// からだ（WB）と あたま（WH）は べつの むきの ものさしで 決める（くびが 大きく まがるので、1つの ものさしを まげると 形が つぶれる）
const WB = bender(2.14, { at: [2, 6] });
const WH = bender(0.12, { at: [18, -14.6] });
const WEAVER_PARTS = [
  ...WH.parts([{ e: [0, 0, 9.4, 8.7, 0.04] }, { e: [3.2, 0.6, 7.2, 7.8] }]),
  { c: [...WH.p(4.4, 3), 7.4, ...WB.p(-8, -1), 10.2] },
  ...WB.parts([
    { e: [0, 0, 18, 12.2, -0.03] },
    { c: [6, 0.2, 10.6, 16, -0.6, 7.4] },
    { c: [16, -0.6, 7.4, 26, -1.2, 3.6] },
    { c: [1, 5.6, 7, 8, 16, 2.7], k: 3 }, // もも（かかとの 近くまで 羽が つづく。羽の たばを あとから のせると はみ出した きれに 見えた）
    { c: [7, 4.4, 6.8, 12.4, 13.8, 2.8], k: 4 },
  ]),
];
// すの 場所と 大きさ（じっさいの すは とりの 全長と 同じ くらい）。すは もとの 番地で 描き、ここで 動かす
const NEST_AT = { x: -24.4, y: 4, s: 1.1 };
const nestOut = ([x, y]) => [NEST_AT.x + x * NEST_AT.s, NEST_AT.y + y * NEST_AT.s];
// すの まるい ところ（中心・はんけい）と 入り口（みじかい えりの ある 穴。すこし 下から 見る）
const NEST = { x: -3, y: -36.4, rx: 24.6, ry: 19.4 };
const DOOR = { x: 3.6, y: -10.2, rx: 8.6, ry: 3.6 };
const STRAW = ['#c9b15e', '#b9a653', '#d8c47c', '#a79c4c', '#c4ad63', '#97964a', '#dccb8e', '#b59d58'];
const STRAW_EDGE = 'rgba(70,58,20,0.62)';
// あんだ すじ: まるい 面に そう 長い 草を 2つの むきに とおす。まず 1つめの むき、つぎに 2つめを ぜんぶ 上に のせ、
// 1つおきの 交わる ところだけ 1つめを もう いちど 上に 描く（上・下・上・下）。上に なる すじの 両がわに 小さい かげ
function weaveNest(ctx, seed) {
  const r = seeded(seed);
  const { x: cx, y: cy, rx, ry } = NEST;
  const N = 11;
  // (p, q) = ななめの 番地 → 画面。まるい 面なので はしほど つまる
  const at = (p, q) => {
    const a = p * 0.86 + q * 0.6;
    const b = p * -0.5 + q * 0.8;
    const h = Math.hypot(a, b) || 1;
    const m = Math.sin(Math.min(PI / 2, h)) / h;
    return [cx + rx * a * m * 1.02, cy + ry * b * m * 1.02];
  };
  const band = () => Array.from({ length: N }, (_, i) => ({
    c: ((i - (N - 1) / 2) * 2.9) / N + (r() - 0.5) * 0.12, w: 0.08 + r() * 0.085, col: STRAW[Math.floor(r() * STRAW.length)], sl: (r() - 0.5) * 0.34, cv: (r() - 0.5) * 0.36,
  }));
  const [A, B] = [band(), band()];
  const mid = (S, t) => S.c + S.sl * t + S.cv * (1 - t * t);
  const pt = (fam, S, t, v) => (fam ? at(mid(S, t) + v, t) : at(t, mid(S, t) + v));
  const piece = (fam, S, t0, t1, n) => {
    const up = [];
    const dn = [];
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      up.push(pt(fam, S, t, -S.w));
      dn.push(pt(fam, S, t, S.w));
    }
    shape(ctx, [...up, ...dn.reverse()], S.col, null);
    stroke(ctx, up, STRAW_EDGE, 0.3);
    stroke(ctx, dn, STRAW_EDGE, 0.3);
    for (const v of [-0.3]) stroke(ctx, Array.from({ length: n + 1 }, (_, i) => pt(fam, S, t0 + ((t1 - t0) * i) / n, S.w * v)), v < 0 ? 'rgba(255,250,214,0.4)' : 'rgba(110,94,36,0.3)', 0.28);
  };
  for (const S of A) piece(0, S, -1.5, 1.5, 9);
  for (const S of B) piece(1, S, -1.5, 1.5, 9);
  // 線は 色ごとに 1つの 道に まとめて 1回で ひく（100か所を 1本ずつ ひくと おもい）
  const [rims, glow, dusk] = [[], [], []];
  A.forEach((S, i) => B.forEach((T, j) => {
    // 交わる ところ: A の t が B の まんなか、B の t が A の まんなか
    if (Math.hypot(T.c, S.c) > 1.75) return;
    const over = (i + j) % 2;
    const [fam, O, t, W] = over ? [0, S, T.c, T.w] : [1, T, S.c, S.w];
    const run = (v, w) => [-1, 0, 1].map((k) => pt(fam, O, t + k * w, v));
    if (over) {
      const w = W + 0.045;
      const [a, b] = [run(-O.w, w), run(O.w, w)];
      shape(ctx, [...a, ...b.slice().reverse()].map((q) => [...q, 1]), O.col, null);
      rims.push(a, b);
      glow.push(run(O.w * -0.4, w));
    }
    // 上の すじの 両がわ: 下に もぐる すじに おちる かげ
    dusk.push(run(-O.w * 1.16, W), run(O.w * 1.16, W));
  }));
  for (const [list, col, w] of [[rims, STRAW_EDGE, 0.3], [glow, 'rgba(255,250,214,0.4)', 0.28], [dusk, 'rgba(58,46,12,0.42)', 0.9]]) {
    ctx.beginPath();
    for (const l of list) l.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'butt';
    ctx.stroke();
  }
}
const weaverNest = (ctx) => {
  const { x: cx, y: cy, rx, ry } = NEST;
  const r = seeded(2301);
  // たれた 小えだ（すの 上を とおる）と ほそい 葉
  const twig = [[-25, -62], [-16, -60.4], [-6, -57.4], [8, -53.4], [22, -51], [34, -47.4]];
  const ball = [[cx - rx, cy + 1], [cx - rx * 0.86, cy - ry * 0.56], [cx - rx * 0.42, cy - ry * 0.95], [cx + rx * 0.16, cy - ry * 1.02], [cx + rx * 0.74, cy - ry * 0.7], [cx + rx * 1.02, cy - 1], [cx + rx * 0.88, cy + ry * 0.56], [cx + rx * 0.5, cy + ry * 0.92], [cx + rx * 0.1, cy + ry * 1.03], [cx - rx * 0.44, cy + ry * 0.94], [cx - rx * 0.86, cy + ry * 0.56]];
  // とび出した 草の 先（ふちに そわせて ねかせる。多いと まりもや ウニに 見える）
  for (const [a, b] of [[2.72, 1], [3.6, -1.1], [0.2, 1.05], [-0.5, 0.85], [2.2, -1], [1.9, 0.9], [2.5, -0.8], [3.1, 0.7], [4.2, 0.8]]) {
    const x = cx + Math.cos(a) * rx * 0.94;
    const y = cy + Math.sin(a) * ry * 0.94;
    const l = 7.5 + r() * 4;
    const q = a + b;
    shape(ctx, ribbon([[x, y], [x + Math.cos(q) * l * 0.55, y + Math.sin(q) * l * 0.55], [x + Math.cos(q + b * 0.25) * l, y + Math.sin(q + b * 0.25) * l]], [1.7, 1.5, 0.4], { n: 10 }), STRAW[Math.floor(r() * 5)], STRAW_EDGE, 0.28);
  }
  shape(ctx, ball, '#85763a', 'rgba(70,58,20,0.8)', 0.6);
  within(ctx, ball, () => {
    weaveNest(ctx, 2302);
    // 上に ゆるく からんだ 草（ふぞろいな むき・まがり）。きれいに あんだ だけだと かごや ちょうちんに 見えた
    for (let i = 0; i < 17; i++) {
      const a = r() * PI * 2;
      const d = Math.sqrt(r()) * 0.86;
      const x = cx + Math.cos(a) * rx * d;
      const y = cy + Math.sin(a) * ry * d;
      const q = a + PI / 2 + (r() - 0.5) * 1.5;
      const l = 7 + r() * 9;
      const c = (r() - 0.5) * 5 - 1;
      shape(ctx, ribbon([[x - Math.cos(q) * l, y - Math.sin(q) * l], [x + Math.cos(a) * c, y + Math.sin(a) * c], [x + Math.cos(q) * l, y + Math.sin(q) * l]], [0.5, 1.5, 0.4], { n: 9 }), STRAW[Math.floor(r() * 8)], STRAW_EDGE, 0.26);
    }
    // まるみ（左上が あかるく、右下へ すこしずつ くらい）
    ctx.fillStyle = rgrad(ctx, cx - rx * 0.36, cy - ry * 0.45, rx * 1.55, ['rgba(255,250,214,0.34)', 'rgba(255,246,200,0.06)', 'rgba(60,46,10,0.1)', 'rgba(50,38,8,0.28)', 'rgba(40,30,6,0.46)']);
    ctx.fillRect(cx - rx * 1.2, cy - ry * 1.2, rx * 2.4, ry * 2.6);
  });
  // 入り口の えり: すの 下から 出る みじかい くだ。草を たてに ならべる
  const { x: dx, y: dy, rx: ex, ry: ey } = DOOR;
  const collar = [[dx - ex * 1.5, cy + ry * 0.86, 1], [dx - ex * 1.16, dy - 1.4], [dx - ex * 1.12, dy], [dx - ex * 0.8, dy + ey * 0.9], [dx, dy + ey * 1.3], [dx + ex * 0.8, dy + ey * 0.9], [dx + ex * 1.12, dy], [dx + ex * 1.16, dy - 1.4], [dx + ex * 1.5, cy + ry * 0.86, 1], [dx, cy + ry * 0.8]];
  shape(ctx, collar, '#a3904a', STRAW_EDGE, 0.4);
  within(ctx, collar, () => {
    for (let i = 0; i < 13; i++) {
      const k = ((i * 5) % 13) / 12 - 0.5;
      const x0 = dx + k * ex * 3.1 + (r() - 0.5) * 2;
      shape(ctx, ribbon([[x0 + 1.5, cy + ry * 0.76], [dx + k * ex * 2.5 + r(), dy - 2.6], [dx + k * ex * 2.2, dy + ey * 1.4]], [1.9, 2, 1.5], { n: 8 }), STRAW[i % 8], STRAW_EDGE, 0.26);
    }
  });
  // まるい ところから くだへ つづく 草（くだの 上の ふちを かくす。まっすぐな さかいだと、紙コップを つけた ように 見えた）
  for (let i = 0; i < 11; i++) {
    const k = ((i * 4) % 11) / 10 - 0.5;
    const x0 = dx + k * ex * 3.7 + (r() - 0.5) * 5;
    const y0 = cy + ry * (0.5 - Math.abs(k) * 0.3 + r() * 0.24);
    shape(ctx, ribbon([[x0, y0], [dx + k * ex * 3 + (r() - 0.5) * 2, cy + ry * 0.9], [dx + k * ex * 2.4, dy - 2.6 + r() * 3.4]], [0.6, 1.9, 0.6], { n: 10 }), STRAW[(i * 5) % 8], STRAW_EDGE, 0.26);
  }
  // 穴（くらい だえん）と、ふちに そって まいた 草
  shape(ctx, ell(dx, dy, ex, ey, 26), rgrad(ctx, dx, dy - 1.4, ex, ['#1c1406', '#241a08', '#46371a']), STRAW_EDGE, 0.4);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + 0.2;
    const w = (q, k) => [dx + Math.cos(q) * ex * k, dy + Math.sin(q) * ey * k * 1.04];
    shape(ctx, ribbon([w(a, 1.02), w(a + 0.45, 1.1), w(a + 0.95, 1.07)], [1.2, 2, 1.1], { n: 10 }), STRAW[(i * 3) % 8], STRAW_EDGE, 0.26);
  }
  shape(ctx, ribbon(twig, [2.8, 2.6, 2.4, 2, 1.5, 0.8], { n: 30 }), '#8a6c48', 'rgba(60,42,22,0.85)', 0.4);
  // えだに まきつけた 草（すを つるす）
  for (const [x, y, t] of [[-2, -57.4, 0.2], [1, -56.4, -0.1], [4.2, -55.2, 0.24], [7.4, -54, -0.14], [10.4, -53, 0.12]]) shape(ctx, ribbon([[x - 1.4 + t * 5, y - 2.4], [x + 0.9, y + 1], [x + t * 8, y + 6.4]], [1.4, 2.2, 1.4], { n: 10 }), STRAW[Math.round(x + 9) % 5], STRAW_EDGE, 0.28);
  for (const [a, b, c] of [[[-15, -60], [-10, -65], [-1, -66]], [[24, -51], [32, -54.4], [40, -53.6]]]) {
    shape(ctx, ribbon([a, b, c], [1, 3.4, 2.4, 0.5], { n: 14 }), '#7f9a48', '#4c6424', 0.35);
    stroke(ctx, [a, b, c], 'rgba(226,240,180,0.5)', 0.3);
  }
};
// ひろげた つばさ。o = つけねの 前（画面の 番地）、U = 先への むき、V = 前の ふち → うしろへの むき、k = 大きさ。
// つけね → 手くび（u=15 の あたりで 前へ はり出す）→ 先は うしろへ まがる。先は 1つに まとめる（同じ 長さの 羽を ならべると ゆびや うちわに 見える）
const WEAVER_TIPS = [[32, 5.4], [36, 8.2], [38, 11.2], [37.4, 14], [34.8, 16], [31.4, 17.2], [28, 17.8], [24.8, 18], [21.8, 17.8]];
function weaverWing(ctx, o, U, V, k, seed) {
  const r = seeded(seed);
  const F = (u, v) => [o[0] + (u * U[0] + v * V[0]) * k, o[1] + (u * U[1] + v * V[1]) * k];
  const edge = 'rgba(16,13,6,0.8)';
  const yel = 'rgba(240,204,64,0.9)';
  const front = [[-3, 0.6], [2, -2.2], [8, -4.4], [14, -5.4], [18, -4.6], [24, -1], [29, 3]];
  const base = [...front, [31, 9], [27, 14.6], [18, 15.6], [9, 14.8], [1, 13.6], [-4, 10]].map(([u, v]) => F(u, v));
  shape(ctx, base, '#1f1c14', edge, 0.5);
  WEAVER_TIPS.forEach((t, i) => {
    const q = i / 8;
    feather(ctx, F(17 - q * 5, -3.6 + q * 4.6), F(...t), 4.8 * k, ['#25221a', '#2b271d'][i % 2], edge, { tip: 0.42, base: 0.8, fringe: i ? yel : null, fringeW: 0.3, shaft: 'rgba(130,114,70,0.45)' });
  });
  for (let i = 0; i < 7; i++) {
    const q = i / 6;
    feather(ctx, F(13 - q * 12, 2), F(19 - q * 18.6, 17.6 - q * 2.6 + (r() - 0.5) * 0.8), 4.6 * k, ['#29251b', '#242017'][i % 2], edge, { tip: 0.75, base: 1, fringe: yel, fringeW: 0.42, shaft: 'rgba(130,114,70,0.45)' });
  }
  for (let i = 0; i < 8; i++) {
    const q = i / 7;
    feather(ctx, F(19 - q * 19, -2.6 + q * 2), F(21.6 - q * 21.6, 7.6 + q * 1.2 + (r() - 0.5) * 0.9), 4.2 * k, '#1b1810', edge, { tip: 0.8, base: 1, fringe: yel, fringeW: 0.34 });
  }
  const cov = [...front.slice(0, 5), [19, -1], [10, 2.6], [-1, 4.4]].map(([u, v]) => F(u, v));
  const [a0, a1] = [F(0, 0), F(4, 9)];
  within(ctx, base, () => tiles(ctx, cov, 4.6 * k, Math.atan2(a1[1] - a0[1], a1[0] - a0[0]), (x, y, i) => ['#1c1911', '#24201a', '#17140e'][i % 3], 'rgba(214,180,60,0.42)', seed + 1, { w: 0.3, long: 1.2, jitter: 0.6 }));
  stroke(ctx, front.map(([u, v]) => F(u, v + 0.3)), 'rgba(196,176,120,0.45)', 0.6);
}
// かたの 羽 [x, y, むき, 長さ, はば, くろ]（からだの ものさし。しっぽがわから 前へ かさねる）
const WEAVER_SCAPS = [[4, -4, -0.1, 8, 4.6, 1], [2, -7.4, -0.05, 8, 4.6, 1], [0.6, -1, 0, 7, 4, 0], [-1.6, -5.4, -0.1, 8, 4.8, 1], [-3, -9, -0.05, 7.6, 4.4, 0], [-5, -2.4, -0.05, 7.6, 4.6, 1], [-6, -6.6, -0.1, 7.8, 4.6, 1], [-8.4, -0.4, 0, 6.6, 4, 0], [-9.6, -4, -0.1, 7, 4.2, 1]];
const weaverBird = {
  group: 'weaver', level: 2, similar: ['canary', 'narcissusFlycatcher'],
  box: [-60, -70, 54, 46],
  draw(ctx) {
    const edge = '#9a6c0c';
    const black = '#17150f';
    const leg = '#c99484';
    const legE = '#6e4436';
    const { p, P, dir } = WB;
    const h = WH.p;
    const HP = WH.P;
    const body = bodyLine(WEAVER_PARTS);
    ctx.save();
    ctx.translate(NEST_AT.x, NEST_AT.y);
    ctx.scale(NEST_AT.s, NEST_AT.s);
    weaverNest(ctx);
    ctx.restore();
    // むこうの つばさ（あたまの うしろから 右の 上へ。ねもとは からだに かくれる）
    weaverWing(ctx, [15, 1], [0.86, -0.56], [0.52, 0.85], 0.98, 2311);
    // しっぽ（みじかく 四角い。オリーブがかった きいろ。すこし ひらく）
    tailFan(ctx, p(18, -1.2), dir(0) - 0.04, 25, 5.8, 7, '#a8962c', 'rgba(74,60,8,0.7)', { fan: 0.2, tip: 0.94, fringe: 'rgba(244,214,80,0.85)', shaft: 'rgba(74,60,8,0.4)', colors: ['#a8962c', '#9a8828', '#a8962c', '#9a8828', '#a08e2a', '#94822a', '#a8962c'] });
    // あし: おなかの ももから 上の すの ふちへ。かかとは しっぽの ほうへ まげる。ゆびは ふちの 上へ まわして つかむ
    for (const [hip, heel, foot, k, col] of [[p(9, 6), p(15.6, 16.6), nestOut([DOOR.x - 2.8, DOOR.y + 4.4]), 0.96, '#b98676'], [p(3, 7), p(11.6, 18.4), nestOut([DOOR.x + 6.6, DOOR.y + 3.4]), 1.04, leg]]) {
      bentLeg(ctx, hip, heel, foot, 2.7 * k, col, legE, { rings: 5 });
      for (const [dx, dy, q] of [[3.8, -1.6, -0.7], [-4.2, -1.5, 0.7], [-2, -3.2, 0.6], [1.1, -3.4, -0.5]]) toe(ctx, [[foot[0], foot[1]], [foot[0] + dx * 0.72 * k, foot[1] + dy * 0.42 * k], [foot[0] + dx * k, foot[1] + dy * k]], 1.6 * k, col, legE, { claw: 1.9 * k, hook: q });
    }
    // くちばし（ふかい 円すい）。先に 描いて ねもとを かおの 羽の 下へ
    beak(ctx,
      WH.line([[-6, -4.6], [-11.4, -4.2], [-16.6, -1.8], [-20.4, 2, 1], [-14.6, 1.6], [-6, 1.6]]),
      WH.line([[-6, 1.4], [-14.6, 1.6], [-19.9, 2, 1], [-15.6, 4.4], [-11.6, 5.5], [-6, 5.6]]),
      '#24221e', '#33302a', '#080706', { nostril: [...h(-11.8, -1.4), 0.6, 0.35], shine: WH.line([[-9.6, -2.8], [-14, -1.6], [-17.4, 0.4]]) });
    // からだ: あかるい きいろ（おなかが 上なので 光は 上から）
    shape(ctx, body, lgrad(ctx, ...p(0, 12), ...p(-2, -12), ['#ffe452', '#fbd52c', '#e8b01a']), null);
    const flank = P([[-14, 11], [8, 13], [22, 4], [22, -6], [0, -2], [-14, -2]]);
    const cap = [...WH.line([[-14, -12], [0, -14], [9, -12], [13.4, -6], [13.6, 1], [10.6, 7]]), ...WB.line([[-14, -4], [-12.8, 0], [-10, 4.4], [-5, 9.6, 1], [-10, 16]]), h(-16, 5)];
    within(ctx, body, () => {
      furFlow(ctx, flank, 90, 2.3, dir(0) - 0.15, 'rgba(190,130,8,0.42)', 2312, 0.24);
      furFlow(ctx, flank, 50, 2.3, dir(0) - 0.15, 'rgba(255,250,196,0.6)', 2313, 0.24);
      // くり色: うなじで ひろく、くろい のどの ふちで ほそい
      const nape = HP([[8, -13], [14, -10], [17.4, -2], [17, 8], [9, 12], [5, 10], [10, 2]]);
      for (const [w, col] of [[9, 'rgba(150,72,26,0.3)'], [6.4, '#96481a']]) shape(ctx, cap, null, col, w);
      shape(ctx, nape, '#8c4118', 'rgba(150,72,26,0.5)', 1.2);
      shape(ctx, cap, black, null);
    });
    // くろと くり色の ふちを 羽の 先で ほどく
    const hr = seeded(2315);
    const hem = (pts, n, a, len, w, col) => {
      for (const [x, y] of resample(pts, n)) {
        const q = a + (hr() - 0.5) * 0.6;
        const l = len + hr() * 1.6;
        feather(ctx, [x - Math.cos(q) * 1.6, y - Math.sin(q) * 1.6], [x + Math.cos(q) * l, y + Math.sin(q) * l], 2.2, col, null, { tip: 0.05, base: 0.9 });
      }
    };
    within(ctx, body, () => {
      hem(HP([[16.4, -1], [15.4, 6], [8, 11]]), 9, dir(0) - 0.4, 2.6, 2.4, '#8c4118');
      hem([...WH.line([[13, 0], [10, 6.4]]), ...WB.line([[-13.4, -4], [-12.2, 0]])], 10, dir(0) - 0.3, 2.4, 2.2, black);
      hem(WB.line([[-12, 1], [-9.6, 4.6], [-6.4, 8.4]]), 8, dir(0), 1.6, 2.2, black);
      furFlow(ctx, HP([[-7, -7], [6, -8], [10, 0], [6, 8], [-5, 8]]), 60, 1.8, dir(0) - 1.5, 'rgba(130,120,96,0.42)', 2316, 0.24);
      const [gx, gy] = h(-1, -5);
      ctx.fillStyle = rgrad(ctx, gx, gy, 8, ['rgba(120,120,130,0.2)', 'rgba(120,120,130,0)']);
      ctx.fillRect(gx - 8, gy - 8, 16, 16);
    });
    volume(ctx, body, { dark: 0.1, wide: 3, light: 0.06 });
    const bb = h(-8, 0.6);
    // くろい ところ（あたま〜さきの とがった のど）の ふちだけ くろい 線に する。からだの じくに そって はかる
    const [o, ax] = [p(0, 0), p(1, 0)];
    const inHead = (x, y) => (x - o[0]) * (ax[0] - o[0]) + (y - o[1]) * (ax[1] - o[1]) < (x < 14 ? -8.6 : -14);
    edgeWhere(ctx, body, (x, y) => !inHead(x, y), edge, 0.45);
    edgeWhere(ctx, body, (x, y) => inHead(x, y) && Math.hypot(x - bb[0], y - bb[1]) > 4.8, '#0a0906', 0.5);
    // てまえの つばさ: つけねは かた。右の 下へ ひらく
    weaverWing(ctx, [9.6, 1.6], [0.72, 0.72], [-0.66, 0.75], 1.06, 2320);
    // せなか: きいろの 上に 大きな くろい 羽。かたの 羽が つばさの つけねに かぶさる
    const sr = seeded(2321);
    const F = (x, y, a, l, w, dark) => {
      const q = p(x, y);
      const d = dir(0) + a;
      feather(ctx, q, [q[0] + Math.cos(d) * l, q[1] + Math.sin(d) * l], w, dark ? '#1b1810' : ['#f8d034', '#f3c828'][Math.floor(sr() * 2)], dark ? 'rgba(16,13,6,0.5)' : 'rgba(170,116,8,0.45)', { tip: 0.5, base: 0.85, fringe: dark ? 'rgba(246,206,58,0.95)' : null, fringeW: 0.36 });
    };
    for (const q of WEAVER_SCAPS) F(...q);
    birdEye(ctx, ...h(-2.4, -1.4), 2.1, { iris: '#c8281a', pupil: 0.56, rim: 'rgba(60,10,6,0.9)' });
  },
};

// ---------- カタカケフウチョウ（はねを ひろげて おどる オス。左を むいた ななめ前） ----------
// もと: オオフウチョウ・キュウカンチョウの くろい 羽。首の うしろの 長い 羽（かたかけ）を 前へ まわして ひろげた よこ長の だえん（よこ 1.3 : たて 1）。
// ひかる 青は むねの 羽、2つの 青い 点は あたまの 羽。
// まっ正面だと「わらった 顔の くろい ボール」、すこし ななめでも「お面・モンスター」に 見えた（青い 点が 目、青い むねが 口に なる）。
// 顔の もようは 見分けポイント なので のこし、鳥が 先に 見える ように 半分 横を むかせる:
//   あたまと くちばしは 横顔（くちばしは だえんの 外まで 出て、ほんとうの 目も 見える）、青い むねは 左へ よせて 右を 長く、
//   だえんの うしろから つばさ・おなか・しっぽ・2本の 足が ひとつづきに 出る
const CAPE = { x: 4, y: -11, rx: 37.6, ry: 28.6 };
// ひかる 青の 羽: 小さい 羽を 先を dir に むけて かさねる。形で 切らず 羽の 先を そのまま ふちに する。
// 色は level(x, y)（0 = みずいろ 〜 1 = こい青）で なめらかに かえ、1まいごとに すこしだけ ゆらす
// （大きな 羽を ばらばらの 色で ならべると、かざりの 花や つみきの タイルに 見えた）
const SHINE = [[72, 222, 240], [36, 178, 246], [18, 128, 236], [12, 88, 208], [10, 58, 160]];
function shine(ctx, pts, step, dir, seed, level, a = 1) {
  const r = seeded(seed);
  const col = (x, y) => {
    const t = Math.min(3.999, Math.max(0, (level(x, y) + (r() - 0.5) * 0.22) * 4));
    const i = Math.floor(t);
    const c = SHINE[i].map((v, k) => Math.round(v + (SHINE[i + 1][k] - v) * (t - i)));
    return `rgba(${c},${a})`;
  };
  tiles(ctx, pts, step, dir, col, 'rgba(180,244,255,0.2)', seed, { w: 0.2, long: 1.7, jitter: 0.6 });
}
// だえんの ふち（a = 角度、k = まんなかからの わりあい）。左（むいて いる ほう）を すこし せまく、下を すこし 平らに する
// （コンパスで かいた だえんだと、かげが いすや ひつじに 見えた）
function capeEdge(a, k = 1) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const y = s > 0 ? 0.96 * s ** 0.84 : s * (1 + 0.05 * c);
  return [CAPE.x + c * CAPE.rx * k * (c > 0 ? 1.02 : 0.98), CAPE.y + y * CAPE.ry * k];
}
function capeFeathers(ctx) {
  const r = seeded(2401);
  // 羽の ねもとは うなじ（あたまの うしろ）。先は だえんの ふち。長い 羽を 放射に ならべる（みじかい うろこだと まつぼっくりや クッションに 見えた）
  const root = [-7, -12];
  for (const [ring, n, w] of [[1, 61, 6.6], [0.86, 34, 8.4], [0.68, 19, 9]]) {
    for (let i = 0; i < n; i++) {
      const j = (i * 7) % n; // となりどうしの 重なりが 一方むきに ならない ように（n は 7の 倍数に しない。同じ ところに かさなって すきまが できる）
      const a = ((j + (r() - 0.5) * 0.5) / n) * PI * 2;
      const b = capeEdge(a, ring * (0.965 + r() * 0.04 + Math.sin(a * 7 + 1) * 0.006));
      const q = [root[0] + (b[0] - root[0]) * 0.16, root[1] + (b[1] - root[1]) * 0.16];
      const lit = Math.max(0, -Math.cos(a) * 0.5 - Math.sin(a) * 0.86); // 左上の 光
      const g = `rgb(${10 + lit * 8},${12 + lit * 10},${17 + lit * 15})`;
      const B = feather(ctx, q, b, w, g, null, { tip: 0.5, base: 0.3 });
      const [u, v] = [B.up, B.dn];
      if (ring === 1 || lit > 0.1) stroke(ctx, [u[3], u[4], B.f.at(B.f.L, 0), v[0], v[1]], ring === 1 ? 'rgba(84,98,128,0.5)' : `rgba(84,98,128,${0.12 + lit * 0.12})`, 0.3);
    }
  }
}
// ひろげた すがたの からだ。うしろ半分（だえんの うしろの おなか・こし・もも）と、前（だえんの 前の あたま・くび・むね）に 分ける
const DANCE_REAR = [
  { e: [5, 9, 13, 11] },
  { e: [11, 15, 14.6, 9.8, 0.4] },
  { c: [14, 16.4, 8.8, 28, 23.4, 4.6] },
  { c: [3, 17, 7, 2.2, 28, 2.7], k: 3 },
  { c: [13, 19, 6.8, 15.4, 28.4, 2.6], k: 3 },
];
const DANCE_PARTS = [
  { e: [-14.4, -15.4, 8.8, 7.9, 0.76] },
  { c: [-11.4, -11, 7, -5, 2, 9.6] },
  { e: [-4.6, 5.6, 12, 8.4] },
];
const superbBirdOfParadise = {
  group: 'paradise', level: 3, similar: ['peacock', 'hillMyna', 'frigatebird'],
  box: [-35, -40, 53, 49],
  draw(ctx) {
    // たおれた ほそい 木（こけが すこし。うすい 色）
    const S = perch(ctx, -28, 44, 44, 43, 2.3, 1.9, 2410, { stops: ['#c9b596', '#ad9675', '#8c7656'], edge: 'rgba(80,62,40,0.7)' });
    within(ctx, S, () => {
      for (const [x, w] of [[-20, 8], [27, 7], [38, 5]]) shape(ctx, [[x - w, 39.8], [x - w * 0.5, 42.6], [x, 41.8], [x + w * 0.4, 43.2], [x + w, 39.8]], 'rgba(122,150,76,0.75)', null);
    });
    // しっぽ: こしから つづけて 右の 下へ
    tailFan(ctx, [22, 19], 0.44, 34, 6.6, 5, '#141822', 'rgba(0,0,2,0.85)', { fan: 0.1, tip: 0.92, fringe: 'rgba(84,108,164,0.6)', shaft: 'rgba(90,106,146,0.35)', lens: [0.95, 0.98, 1, 1, 0.97] });
    // あし（ななめ前から。かかとは うしろ＝右へ）
    for (const [hip, heel, foot, k, col] of [[[14.6, 22], [18.6, 33], [14.6, 42], 0.95, '#4c443e'], [[2.4, 22], [5.6, 33.4], [0.2, 42.4], 1, '#5a5048']]) {
      bentLeg(ctx, hip, heel, foot, 2.7 * k, col, '#1c1814', { rings: 6, line: 'rgba(210,196,180,0.4)' });
      for (const [dx, dy, h] of [[4.4, 2.4, 0.5], [-1.4, 3.8, -0.3], [-4, 3.6, -0.4], [-6.2, 2.2, -0.6]]) toe(ctx, [[foot[0], foot[1]], [foot[0] + dx * 0.6 * k, foot[1] + 0.2], [foot[0] + dx * k, foot[1] + dy * k]], 1.8 * k, col, '#1c1814', { claw: 2 * k, hook: h });
    }
    // うしろ半分の からだと たたんだ つばさ（だえんより 明るい くろ。ここが 見えないと、足の 生えた 円ばんに 見えた）
    const rear = bodyLine(DANCE_REAR);
    shape(ctx, rear, lgrad(ctx, 0, 8, 14, 32, ['#262b38', '#1d212b', '#15181f']), null);
    within(ctx, rear, () => furFlow(ctx, rear, 90, 2.8, (x, y) => (y > 22 ? 1.3 : 0.6), 'rgba(136,150,186,0.4)', 2403, 0.28));
    volume(ctx, rear, { dark: 0.12, wide: 3, light: 0.05 });
    edgeWhere(ctx, rear, (x, y) => y > 12, 'rgba(6,8,14,0.9)', 0.5);
    for (const [x, y, sd] of [[2.4, 28.4, 2414], [15.4, 28.8, 2415]]) thighTuft(ctx, x, y, 4.6, 1.3, 5.6, ['#1f2430', '#262b38', '#1a1e28'], null, sd);
    foldedWing(ctx, [4, 14.4], [41, 27.6], 13, {
      prim: '#1d1d24', primFringe: 'rgba(150,140,150,0.55)',
      sec: '#1f1f27', secFringe: 'rgba(140,134,150,0.5)',
      tert: '#23242d', tertFringe: 'rgba(130,136,166,0.5)',
      great: '#20222b', greatFringe: 'rgba(120,130,166,0.4)',
      median: '#1c1e26', lesser: '#191b22', lesserLine: 'rgba(120,130,160,0.25)',
      edge: 'rgba(0,0,2,0.75)',
    }, { nPrim: 4, nSec: 4, primProj: 0.22, seed: 2413 });
    // ひろげた かたかけ
    const disc0 = Array.from({ length: 40 }, (_, i) => capeEdge((i / 40) * PI * 2, 0.92));
    shape(ctx, disc0, '#0a0b0e', null);
    capeFeathers(ctx);
    // あたまの まわりは かげで まっくろに（前に ある あたまを うかび上がらせる）
    within(ctx, disc0, () => {
      ctx.fillStyle = rgrad(ctx, -6, -6, 26, ['rgba(2,2,4,0.95)', 'rgba(2,2,4,0.8)', 'rgba(2,2,4,0.4)', 'rgba(2,2,4,0)']);
      ctx.fillRect(-32, -32, 52, 52);
    });
    // くちばし（横顔。ななめ 上むきで だえんの 外まで 出る）。ねもとは あたまの 羽の 下
    const K = frame([-17, -18.4], [-33.6, -33.4]);
    const at = (list) => list.map(([u, v, c]) => (c ? [...K.at(u, v), 1] : K.at(u, v)));
    beak(ctx,
      at([[0, 3], [7, 2.9], [14, 1.9], [22.3, -0.5, 1], [14, -0.1], [0, 0]]),
      at([[0, 0], [14, -0.1], [21.6, -0.5, 1], [14, -1.9], [7, -2.7], [0, -2.8]]),
      '#4a5162', '#383e4c', '#0a0c12', { ew: 0.4, shine: at([[4, 2], [12, 1.4], [18, 0.6]]) });
    // あたま・くび・むね
    const body = bodyLine(DANCE_PARTS);
    shape(ctx, body, lgrad(ctx, -22, -22, 6, 8, ['#3a4153', '#2a2f3d', '#1a1d26']), null);
    within(ctx, body, () => {
      const down = (x, y) => Math.atan2(y + 22, x + 20);
      furFlow(ctx, body, 90, 2.4, down, 'rgba(150,164,200,0.42)', 2416, 0.28);
      furFlow(ctx, body, 60, 2.4, down, 'rgba(2,3,6,0.6)', 2404, 0.28);
    });
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.06 });
    const bb = K.at(3, 0);
    edgeWhere(ctx, body, (x, y) => y < 2 && Math.hypot(x - bb[0], y - bb[1]) > 3.6, 'rgba(116,130,166,0.75)', 0.45);
    // むねの 青: のどから 放射に ひろがる 羽。右の はし（てまえ）が 長い
    const T = [-9, -8];
    const out = (x, y) => Math.atan2(y - T[1], x - T[0]);
    // 左の はし（むこう）は みじかく、右の はし（てまえ）は 長い。いちばん 深い ところは むねの 正面＝左より
    const upper = [[-30, -9.6], [-25, -3.4], [-17, 1], [-8, 2.6], [2, 2], [12, -1.2], [22, -7.4], [31, -16]];
    const smile = [[...upper[0], 1], ...upper.slice(1, 7), [...upper[7], 1], [30, -8.4], [25, -0.4], [17, 6.8], [7, 11.8], [-4, 13.8], [-14, 12.6], [-23, 7.4], [-28, 0.6], [-30.4, -5]];
    // 両はしと 下の ふち: 羽の 先を かさねて ぎざぎざに 出す（なめらかな 線だと かいた 口に 見えた）
    const er = seeded(2411);
    for (const [x0, y0, x1, y1, c] of [[-23, 2, -32, -3.4, '#0f55b8'], [-24, 0, -33, -7.4, '#1268cc'], [-23, -1.6, -32.4, -11.8, '#1a90e4'], [24, 1, 32.6, -4.6, '#0e50b0'], [25, -1.6, 35, -9.4, '#1164c8'], [24.4, -3.8, 35.8, -14.4, '#1375d4'], [22.6, -5.4, 34, -19, '#198ee2']]) feather(ctx, [x0, y0], [x1, y1], 4, c, 'rgba(6,30,96,0.32)', { tip: 0.1, base: 0.5, bend: x0 < 0 ? -1.2 : 1.2, shaft: 'rgba(200,244,255,0.35)', ew: 0.22 });
    for (const [x, y] of resample([[27, -2], [19, 5], [9, 10.4], [-2, 12.6], [-12, 11.6], [-20, 7.6], [-26, 1.4]], 21)) {
      const q = out(x, y) + (er() - 0.5) * 0.16;
      const l = 3.4 + er() * 2.4;
      feather(ctx, [x - Math.cos(q) * 2, y - Math.sin(q) * 2], [x + Math.cos(q) * l, y + Math.sin(q) * l], 3, ['#0c4fb4', '#0a469f', '#1058c2'][Math.floor(er() * 3)], 'rgba(4,20,70,0.5)', { tip: 0.1, base: 0.9, shaft: 'rgba(160,226,255,0.35)', ew: 0.2 });
    }
    shape(ctx, smile, lgrad(ctx, 0, -10, 0, 14, ['#2cc0ee', '#1488e4', '#0c4fb4']), null);
    shine(ctx, smile, 3.4, out, 2405, (x, y) => Math.hypot((x - T[0]) * 0.52, y - T[1] + 1) / 27 - 0.1);
    within(ctx, smile, () => {
      // 光の 帯: 上がわが みずいろ、下が こい青（こまかく つなぐ）
      ctx.fillStyle = rgrad(ctx, -16, 4, 20, ['rgba(170,252,255,0.34)', 'rgba(110,236,250,0.14)', 'rgba(60,200,250,0)']);
      ctx.fillRect(-36, -18, 72, 42);
    });
    furFlow(ctx, smile, 90, 2.8, out, 'rgba(206,250,255,0.42)', 2406, 0.18, 0.3);
    furFlow(ctx, smile, 70, 3, out, 'rgba(4,22,90,0.55)', 2407, 0.2, 0.3);
    // 上の ふちは のどの 羽の かげへ すこしずつ しずめる（きれいな 線だと かいた 口に、くろい 羽の 先を ならべると 歯に 見えた）
    const lip = resample(upper.slice(1, 7).map(([x, y]) => [x, y + 0.2]), 17);
    for (let k = 0; k < 10; k++) stroke(ctx, lip, 'rgba(10,12,18,0.13)', 5 - k * 0.47);
    furFlow(ctx, [[-20, -3], [-8, -1], [4, -1.4], [14, -5], [14, 0], [4, 4.8], [-8, 5.6], [-20, 2.6]], 90, 3.2, out, 'rgba(14,17,25,0.85)', 2412, 0.34, 0.3);
    // あたまの 青い 点 2つ: 小さい 羽が あつまった まるみ（あたまの てっぺんの 左右）。むこうは 小さく、ひたいの ふちから のぞく
    for (const [x, y, q, rx, sd] of [[-13.6, -23.8, 3.3, 1.12, 2408], [-6.6, -17.4, 4.4, 1.12, 2409]]) {
      const pr = seeded(sd);
      const away = (u, v) => Math.atan2(v + 17, u + 18);
      const spot = ell(x, y, q * rx, q * 0.76, 16, x < -10 ? 0.5 : 0.75);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2 + pr() * 0.2;
        const p0 = [x + Math.cos(a) * q * rx * 0.8, y + Math.sin(a) * q * 0.62];
        const l = 0.7 + pr() * 0.6;
        feather(ctx, p0, [p0[0] + Math.cos(a) * l, p0[1] + Math.sin(a) * l], 1.1, '#1160c4', null, { tip: 0.05, base: 0.9 });
      }
      shape(ctx, spot, '#127ae6', null);
      within(ctx, spot, () => {
        shine(ctx, ell(x, y, q * rx * 1.1, q, 14, 0), 2, away, sd, (u, v) => 0.12 + Math.hypot(u - x + 0.8, v - y + 1) / (q * 2.2));
        furFlow(ctx, spot, 40, 1.5, away, 'rgba(206,250,255,0.5)', sd + 10, 0.18);
        furFlow(ctx, spot, 36, 1.5, away, 'rgba(4,26,96,0.55)', sd + 11, 0.18);
      });
    }
    // くちばしの ねもとの みじかい 羽（くちばしに そわせる）
    for (const [u, v, a, l] of [[1.4, 3, 0.1, 4.4], [1, 1.4, 0.02, 5.4], [1, -0.6, -0.04, 5], [1.2, -2.4, -0.1, 3.8]]) {
      const q = K.at(u, v);
      feather(ctx, q, [q[0] + Math.cos(K.ang + a) * l, q[1] + Math.sin(K.ang + a) * l], 2, '#2c3241', 'rgba(130,144,180,0.4)', { tip: 0.05, base: 0.9, ew: 0.2 });
    }
    // ほんとうの 目（横顔の まんなか）。まわりの わを 明るくして、青い 点より 先に 見つかる ように する
    birdEye(ctx, -15.6, -15.2, 2, { iris: '#3a2118', rim: 'rgba(196,206,232,0.95)' });
  },
};

// ---------- カタカケフウチョウ（2まいめ: えだに とまる いつもの すがた。真横・左むき） ----------
// ビロードの ような くろ。ムクドリより すこし 大きい くらいで、くちばしは ほそく あたまの 2/3。くちばしの ねもとに 小さな 羽の ふさ。
// 首の うしろの 長い 羽は たたむと せなかの 上に とがった かたかけに なる。むねの 青は むねを ぐるりと おおい、はしが とがって つばさの かどへ のびる。あたまの 上も 青みどりに ひかる。
// カラス・ムクドリに 見えない ため: くちばしを ほそく、かたかけは 先を せなかから はなし、つばさは 茶色の つやで かたかけと 分ける。
// 青は むねの 前だけに 置き、つばさは その 上に かぶせない（からだの 横に 広げると 青い つばさに 見えた）
const SB = bender(0.74, { head: -0.56, neck: [-21, -2], x0: -28, x1: -17, at: [2, -5] });
const SUPERB_PARTS = SB.parts([
  { e: [-30, -5, 7.4, 6.4, 0.04] },
  { c: [-27, -3.4, 5.8, -17, 0.6, 9] },
  { e: [-14, 3.6, 9, 8.4, 0.3] }, // 青い 羽の ぶん ふくらんだ むね
  { e: [-3, 1.2, 18, 10.2, 0.02] },
  { c: [6, 0.8, 8.8, 20, 0.6, 4.6] },
  { c: [0, 6, 7, 4, 12.4, 3] },
  { c: [8, 4, 6, 11.4, 9.6, 2.8] },
]);
const superbPerched = {
  box: [-40, -34, 46, 33],
  draw(ctx) {
    const { p, line, P, dir } = SB;
    const edge = '#07080a';
    const body = bodyLine(SUPERB_PARTS);
    // ほそい えだ
    perch(ctx, -36, 28.8, 42, 27.8, 2.1, 1.5, 2420, { stops: ['#b89f7c', '#94795a', '#705842'] });
    // しっぽ（みじかめで 四角い）
    tailFan(ctx, p(15, 0.6), dir(10) - 0.12, 29, 6.6, 5, '#101319', 'rgba(0,0,2,0.85)', { fan: 0.09, tip: 0.92, fringe: 'rgba(70,96,150,0.5)', shaft: 'rgba(80,100,140,0.3)', lens: [0.94, 0.98, 1, 1, 0.98] });
    // あし: かかとは おなかの すぐ 下の うしろがわ、そこから 長い ふしょが 前へ ななめに おりる（かかとが えだの 近くだと 人の ひざに 見える）
    for (const [hip, heel, foot, k, col] of [[p(12, 5), [14.4, 15.4], [9, 26.6], 0.94, '#4c443e'], [p(3, 9), [2.6, 16.6], [-4.6, 26.8], 1, '#5a5048']]) {
      bentLeg(ctx, hip, heel, foot, 2.3 * k, col, '#1c1814', { rings: 7, line: 'rgba(210,196,180,0.4)' });
      for (const [dx, dy, h] of [[4, 2.4, 0.5], [-2.4, 3.2, -0.5], [-4.2, 3, -0.6], [-5.6, 2, -0.7]]) toe(ctx, [[foot[0], foot[1]], [foot[0] + dx * 0.6 * k, foot[1] - 0.1], [foot[0] + dx * k, foot[1] + dy * k]], 1.6 * k, col, '#1c1814', { claw: 2 * k, hook: h });
    }
    // くちばし（ほそく まっすぐ、先が すこし 下へ）
    beak(ctx,
      line([[-35, -6.8], [-39.6, -6.4], [-44, -5.3], [-49, -2.9, 1], [-43, -4.1], [-35, -4.7]]),
      line([[-35, -4.8], [-43, -4.2], [-48.4, -3, 1], [-43, -3.3], [-35, -3.3]]),
      '#1a1b20', '#26282e', '#040406', { shine: line([[-37, -6.1], [-41.4, -5.4], [-45, -4.4]]) });
    shape(ctx, body, lgrad(ctx, ...p(-6, -12), ...p(-2, 12), ['#15161c', '#0f1014', '#0b0b0e']), null);
    within(ctx, body, () => {
      furFlow(ctx, P([[-14, 4], [8, 2], [18, 2], [8, 12], [-14, 14]]), 110, 2.4, dir(0) + 0.2, 'rgba(120,128,156,0.3)', 2421, 0.26);
      furFlow(ctx, P([[-38, -8], [-28, -13], [-18, -10], [-20, 4], [-34, 3]]), 110, 1.8, dir(-26) + 0.1, 'rgba(120,128,156,0.3)', 2422, 0.24);
      // あたまの 上の 青みどり
      shine(ctx, P([[-36.4, -8.4], [-34, -12.4], [-28, -13.4], [-22.6, -11], [-24, -8.6], [-30, -8.2]]), 2, dir(-28), 2423, (x) => 0.1 + (x + 30) * 0.03, 0.75);
      furFlow(ctx, P([[-36.4, -8.4], [-34, -12.4], [-28, -13.4], [-22.6, -11], [-24, -8.6], [-30, -8.2]]), 50, 1.8, dir(-28), 'rgba(4,20,40,0.5)', 2428, 0.22);
    });
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.05 });
    shape(ctx, body, null, edge, 0.5);
    // ももの 羽: あしの つけねを かかとの すぐ 上まで つつむ
    thighTuft(ctx, 12.6, 13, 4.6, 1.35, 6.4, ['#101116', '#15161c', '#0d0e12'], 'rgba(96,108,146,0.25)', 2430);
    thighTuft(ctx, 2.4, 14, 5, 1.4, 6.6, ['#14151b', '#191b22', '#101116'], 'rgba(96,108,146,0.3)', 2431);
    // つばさ: ブロンズの つやの ある くろ（青い むねと まざらない ように、羽の 1まい 1まいを はっきり 見せる）
    foldedWing(ctx, p(-9, 4.6), p(30, 5), 13, {
      prim: '#2a2422', primFringe: 'rgba(168,142,120,0.6)',
      sec: '#2c2624', secFringe: 'rgba(168,142,120,0.55)',
      tert: '#302a28', tertFringe: 'rgba(168,142,120,0.5)',
      great: '#2c2726', greatFringe: 'rgba(160,138,120,0.5)',
      median: '#272324', medianFringe: 'rgba(150,132,120,0.42)',
      lesser: '#211f22', lesserLine: 'rgba(160,140,128,0.34)',
      edge: 'rgba(0,0,2,0.75)',
    }, { nPrim: 5, nSec: 5, primProj: 0.24, seed: 2424 });
    // せなかに たたんだ かたかけ: うなじから のびる 長い ビロードの 羽の たば。つばさの 上に かぶさり、先は せなかの 線から はなれて 出る
    // （からだに ぴったり つけると、カラスの まるい せなかに 見えた）。うしろの 羽から 前へ かさねる
    const cr = seeded(2427);
    const nape = [[-22.6, -8.8], [-18.4, -3.6]];
    for (let row = 0; row < 5; row++) {
      const n = row ? 7 : 8;
      for (let i = 0; i < n; i++) {
        const v = i / (n - 1); // 0 = せなかがわ、1 = つばさがわ
        const len = 1 - row * 0.19;
        const e = [19 - v * 15 + (cr() - 0.5) * 2.4, -12 + v * 13 + (cr() - 0.5) * 1];
        const b = [nape[0][0] + (nape[1][0] - nape[0][0]) * v, nape[0][1] + (nape[1][1] - nape[0][1]) * v];
        const q = [b[0] + (e[0] - b[0]) * len, b[1] + (e[1] - b[1]) * len];
        const s = [b[0] + (e[0] - b[0]) * Math.max(0, len - 0.62), b[1] + (e[1] - b[1]) * Math.max(0, len - 0.62)];
        feather(ctx, p(...s), p(...q), 4, lgrad(ctx, ...p(...s), ...p(...q), ['#11131a', ['#1c202d', '#171a24'][Math.floor(cr() * 2)]]), 'rgba(0,0,2,0.7)', { tip: 0.2, base: 0.5, bend: -0.9, fringe: `rgba(124,140,196,${row === 0 ? 0.6 : 0.36})`, fringeW: 0.3, ew: 0.28 });
      }
    }
    // うなじの 羽を かたかけの ねもとに かぶせる（ねもとの 線が 見えると、つばさを つけた ように 見えた）
    for (let k = 0; k < 18; k++) {
      const v = ((k * 7) % 18) / 17;
      const q = p(-26 + v * 2 + cr() * 2, -8.8 + v * 8);
      const a = dir(-20) + 0.1 + v * 0.3 + (cr() - 0.5) * 0.3;
      const l = 7 + cr() * 4;
      feather(ctx, q, [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l], 2.4, ['#101117', '#14161d'][k % 2], null, { tip: 0.05, base: 0.7, shaft: 'rgba(120,132,170,0.22)' });
    }
    // むねの 青: のどの 下から むねの 前を おおう 三角の むねあて。つばさの 上には のせない（のせると 青い つばさに 見えた）。
    // てまえの はしは つばさの 下へ とがり、むこうの はしは むねの りんかくの 外へ とがって 出る＝からだの 前に ある 羽だと わかる
    const from = p(-29, -2);
    const fan = (x, y) => Math.atan2(y - from[1], x - from[0]);
    const level = (x, y) => Math.hypot(x - from[0], y - from[1]) / 30 - 0.04;
    const bib = P([[-27.4, 7.4], [-24.4, 2.2], [-19.4, 0], [-13.4, 1.4], [-9, 4.6], [-2, 7], [6, 8.2, 1], [1, 10.4], [-4, 11.8], [-10, 14], [-16, 16], [-22, 15], [-27.4, 9]]);
    within(ctx, body, () => {
      shape(ctx, bib, lgrad(ctx, ...p(-26, 0), ...p(-6, 9), ['#2cc6e6', '#1488e0', '#0c50b0']), null);
      shine(ctx, bib, 2.6, fan, 2425, level);
      furFlow(ctx, bib, 130, 2.4, fan, 'rgba(206,250,255,0.42)', 2426, 0.18);
      furFlow(ctx, bib, 110, 2.6, fan, 'rgba(4,22,90,0.5)', 2429, 0.2);
      const br = seeded(2432);
      // のどの くろい 羽を 青の 上の ふちへ かぶせる
      for (const [x, y] of resample([[-27, 6], [-24.6, 1], [-19.6, -0.8], [-14, 1.2], [-10, 4.4]], 20)) {
        const q = p(x - 1.2, y - 0.8);
        const a = fan(...p(x, y)) + (br() - 0.5) * 0.4;
        const l = 2.6 + br() * 1.4;
        feather(ctx, q, [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l], 1.5, '#101116', null, { tip: 0.05, base: 0.9 });
      }
    });
    // 前の ふち: 青い 羽の 先を りんかくの 外へ ふぞろいに 出す
    const tr = seeded(2433);
    const front = resample(line([[-25, 5], [-21.6, 8.6], [-17, 11], [-11, 11.6], [-5, 11]]), 21).reverse(); // 下から 上へ かさねる
    front.forEach((q, k) => {
      const u = 1 - k / 20;
      const a = fan(...q) + 0.42 - u * 0.5 + (tr() - 0.5) * 0.24;
      const l = 3 + Math.sin(u * PI) * 1.6 + tr() * 1.8;
      const o = [q[0] - Math.cos(a) * 2.4, q[1] - Math.sin(a) * 2.4];
      feather(ctx, o, [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l], 2.6, ['#28a4e8', '#1886e0', '#1269cc', '#0e52b2'][Math.min(3, Math.floor(u * 4))], 'rgba(6,30,96,0.3)', { tip: 0.12, base: 0.8, shaft: 'rgba(200,244,255,0.3)', ew: 0.2 });
    });
    // くちばしの ねもとの みじかい 羽: くちばしに そわせて 半分 かぶせる（太い ふさを 立てると きれはしに 見えた）
    for (const [x, y, a, l] of [[-33.4, -6.4, 3.1, 4.4], [-34, -5.4, 3.08, 5], [-34, -4.2, 3.04, 4.2]]) {
      const q = p(x, y);
      const d = dir(x) + a;
      feather(ctx, q, [q[0] + Math.cos(d) * l, q[1] + Math.sin(d) * l], 1.7, '#15161c', null, { tip: 0.05, base: 0.9 });
    }
    birdEye(ctx, ...p(-31.2, -5.6), 1.7, { iris: '#1c1210', rim: 'rgba(150,160,190,0.8)' });
  },
};

export const SPECIES = { nuthatch, lyrebird, magpie, weaverBird, superbBirdOfParadise };
export const MARK_POINTS = {
  nuthatch: [[-17.4, 9.6], [-7, -2], [-3.4, 18, 1], [12, -5.4, 1]],
  lyrebird: [[72, -67.4, 1], [-14, -39], [-8, 12], [1.6, 38]],
  magpie: [[-16, 51], [50, 12, 1], [-4.4, 2.4, 1], [-28, 1]],
  weaverBird: [[-34, -32], [26, -12, 1], [-7, 12.6], [11, 8, 1]],
  superbBirdOfParadise: [[28, -24, 1], [6, 9.6, 1], [-5, -16.4, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
lyrebird.alt = { ...lyrebirdWalk, marks: [[0, 108, -15], [2, -8, 12], [3, -3, 37]] };
magpie.alt = { ...magpieWalk, marks: [[1, 60, -6], [2, -1, -1.6], [3, -24, 1]] };
superbBirdOfParadise.alt = { ...superbPerched, marks: [[1, -10, -5]] };
