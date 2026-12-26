// catalog/bird22.js — とりの ずかん画 22（v0.52.0 で 足した 世界の 有名な 鳥 5種）。
// ゴジュウカラ・コトドリ（2まい）・カササギ（2まい）・ハタオリドリ・カタカケフウチョウ（2まい）。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。registry.js が bird.js〜 を 1つに まとめる。
// 作り方は OKを もらった 近い 種類の 組み方を もとに して、体の 比率と すがたを 決めなおした（色だけ かえない）:
//   ゴジュウカラ ← ヤマガラ（bird7.js）・コゲラ（bird15.js）、コトドリ ← シチメンチョウ（bird17.js）・クジャク（bird6.js）、
//   カササギ ← オナガ（bird7.js）・グンカンドリ（bird20.js）、ハタオリドリ ← カナリア（bird19.js）、
//   カタカケフウチョウ ← オオフウチョウ（bird3.js）・キュウカンチョウ（bird20.js）
// かげ（りんかく）だけでも 見分けられる ように、1種ずつ すがたを かえた:
//   ゴジュウカラ＝みきで あたまを 下に、コトドリ＝せなかの 上へ ひらいた レースの しっぽと、その 前と うしろの ふちで まるまる 2本の 羽、
//   カササギ＝みじかく まるい つばさと ひしがたの しっぽで とぶ、ハタオリドリ＝あたまを 上に して まるい すの 入り口の ふちを 両足で つかみ つばさを 半分 ひらく、
//   カタカケフウチョウ＝まっ正面から 見た よこ長の だえんの 下に、おなかと 2本の 足
// 写真と くらべられたのは コトドリ だけ（レースの 羽の すきま・くりいろの 羽の きざみ・くろい 先・羽の ある ももが すねへ ほそく なる 形）。ほかの 4種は 図鑑の 文の 数字と 特徴で 比率を 決めた。
// 名前を かくして 見て もらい、まちがえられた ところを 直した（さかさまの ハタオリドリが 死んだ とり など）。理由は それぞれの ところに 書く。
// じゅん: 地面 → むこうの あし → てまえの あし → しっぽ → くちばし → からだ → つばさ → 目。
// あしと くちばしは からだより 先に 描いて、ねもとを 羽の 下に かくす（あとから のせると 棒を はりつけた ように 見える）
// きまり: 描くのは ctx の 道具だけ（ctx.rotate・rect・quadraticCurveTo・arcTo は 使わない）。

import {
  PI, ell, shape, stroke, disc, within, lgrad, rgrad, seeded, furFlow, volume, blob, resample, ribbon, trace,
} from '../draw.js';
import {
  frame, blade, feather, scales, tiles, patch, foldedWing, beak, shadowAt, birdEye,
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
]);
const nuthatch = {
  group: 'nuthatch', level: 3, similar: ['variedTit', 'pygmyWoodpecker', 'wagtail'],
  box: [-37, -53, 42, 53],
  draw(ctx) {
    const { p, line, P, dir } = NH;
    const edge = '#4a5560';
    const blue = '#748a9f';
    const leg = '#a08a72';
    const legE = '#4c3c2c';
    const body = bodyLine(NUTHATCH_PARTS);
    const L = (x0, y0, x1, y1, stops) => lgrad(ctx, ...p(x0, y0), ...p(x1, y1), stops);
    trunk(ctx, 17.4, -52, 52, 25, 2201);
    const tx = 17.8; // みきの 左の ふち
    // むこうの あし（低い ほう）→ てまえの あし（高い ほう。ここに ぶらさがる）。ゆびは 3本 下（前）へ、うしろの 長い ゆびは 上へ
    const foot = (x, y, k, col) => {
      for (const [dx, dy, h] of [[2.4, -9, 0.5], [7.4, 6, -0.3], [4.4, 9.6, -0.4], [1, 8.8, -0.5]]) toe(ctx, [[x, y], [x + dx * 0.6 * k, y + dy * 0.45 * k], [x + dx * k, y + dy * k]], 2.2 * k, col, legE, { claw: 2.8, hook: h });
    };
    // 2本とも おなかの うしろ（オレンジの ところ）から みじかい 羽の ももで 出る。てまえは 上の 高い ところに ぶらさがり、
    // むこうは みきに そって 下へ のばして ふんばる（むねから 出すと、1本だけ べつの ところに はえた ように 見えた）。ゆびは みきの ふちで なく おもてを つかむ
    const farHeel = [16.6, 2.6];
    const nearHeel = [17.4, -16.4];
    const hairs = 'rgba(150,84,30,0.35)';
    bentLeg(ctx, [14, 5], farHeel, [tx + 3, 16.4], 2.7, '#8a755f', legE, { rings: 5 });
    foot(tx + 3, 16.4, 0.94, '#8a755f');
    thigh(ctx, [7.4, 9.4], [15.6, 4], 9.4, 3.8, '206,126,62', edge, 2210, { fade: false, hair: hairs });
    // すねの はじまりは ももの 先の 中に おさめる（ももの しっぽがわから 茶色が はみ出すと、ももを 上から はった ように 見えた）
    bentLeg(ctx, [15.2, -13.3], nearHeel, [tx + 4.2, -9.4], 2.9, leg, legE, { rings: 4, tibia: 0.8 });
    foot(tx + 4.2, -9.4, 1, leg);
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
    // しっぽの 下の くり色: 羽を うしろから 前へ かさね、オレンジの おなかへ まるい 先で つづける（四角く ぬると 紙を はった ように 見えた）。先に 白い 点
    within(ctx, body, () => {
      const rows = [[25, 0, ['#93441e', '#9c4c22']], [21.6, 1, ['#9c4c22', '#a04f25']], [18.2, 0, ['#a85829', '#a35327']], [14.8, 0, ['#c0702f', '#b9682e']], [11.4, 0, ['rgba(214,128,58,0.7)', 'rgba(208,121,53,0.7)']]];
      rows.forEach(([x, dots, cols], q) => {
        for (let i = 0; i < 5; i++) {
          const y = 0.4 + i * 2.3 + (q % 2) * 1.1;
          const B = feather(ctx, p(x - (i % 2) * 0.8, y), p(x + 6 - (i % 2) * 0.8, y - 0.5), 3.2, cols[i % 2], q < 4 ? 'rgba(90,38,12,0.28)' : null, { tip: 0.8, base: q < 4 ? 0.9 : 0.2, ew: 0.22 });
          if (dots && i < 3) shape(ctx, ell(...B.f.at(4.5, 0), 1.2, 0.9, 9, B.f.ang), 'rgba(250,244,234,0.92)', null);
        }
      });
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
    for (const [x, y, a, l, col] of [[-37.4, -7.8, 3.05, 4.6, '#15161a'], [-37.4, -6.6, 3.2, 5, '#15161a']]) {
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
    thigh(ctx, [9.6, -4.8], [16.9, -14.8], 10, 4.2, '224,140,70', edge, 2211, { from: [0.5, 0.8], hair: hairs });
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

// 羽の ある もも: おなかで ひろく、すねの 関節へ ほそく なる 1つの 形。top = おなかの 中、end = 羽の おわり（はだかの あしの はじまり）。
// つけねは すきとおらせて おなかの 羽に つづける。fill = 色 [r, g, b]、from = [まえ, うしろ] の 線を ひきはじめる ところ（おなかの 中には 線を ひかない）。
// （小さい 羽の たばを のせるだけだと、やぶれた すその 下に 棒を さした ように 見えた）
function thigh(ctx, top, end, w0, w1, fill, edge, seed, { from = [0.4, 0.4], fade = true, hair = 'rgba(60,44,34,0.35)', ew = 0.45 } = {}) {
  const f = frame(top, end);
  const L = f.L;
  const wide = (t) => (w0 + (w1 - w0) * (t * t * (3 - 2 * t))) / 2;
  const T = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1];
  const back = T.map((t) => f.at(t * L, -wide(t))); // うしろ（左むきの とりの 右がわ）
  const front = T.map((t) => f.at(t * L, wide(t)));
  const col = `rgb(${fill})`;
  const paint = fade ? lgrad(ctx, ...top, ...end, [`rgba(${fill},0)`, `rgba(${fill},0.75)`, col, col, col, col]) : col;
  // すそは 3まいの みじかい 羽の 先で おわる
  for (const v of [-0.3, 0.3, 0]) feather(ctx, f.at(L - 2, v * w1), f.at(L + 1.5 - Math.abs(v), v * w1 * 0.9), w1 * 0.56, col, null, { tip: 0.4, base: 1 });
  const pts = [...back.slice(0, -1), [...back[7], 1], [...front[7], 1], ...front.slice(0, -1).reverse()];
  shape(ctx, pts, paint, null);
  within(ctx, pts, () => furFlow(ctx, pts, 26, 2.6, f.ang, hair, seed, 0.28));
  const side = (list, t0) => stroke(ctx, Array.from({ length: 9 }, (_, i) => {
    const x = (t0 + ((1 - t0) * i) / 8) * 7;
    const q = Math.min(6, Math.floor(x));
    return [0, 1].map((c) => list[q][c] + (list[q + 1][c] - list[q][c]) * (x - q));
  }), edge, ew);
  side(front, from[0]);
  side(back, from[1]);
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
// コトドリの あし 2本。羽の ある ももは 2本とも おなかの うしろ よりの 近い ところから 出し、歩く ときも ひらくのは 足だけ（つけねまで はなすと、
// むこうの あしが しっぽの 下から はえた ように 見えた）。すねより 下は くろく 長い。むこうは からだの 前に、てまえの ももは からだの あとに 描く
const lyreFar = (ctx, heel, foot) => {
  bentLeg(ctx, [heel[0] - 1.6, heel[1] - 4], heel, foot, 2.7, '#2c292b', '#0a0a0b', { rings: 8, line: 'rgba(170,170,180,0.35)' });
  lyreFoot(ctx, foot[0], foot[1], 0.81, '#2c292b');
  thigh(ctx, [heel[0] - 9.4, heel[1] - 17], [heel[0] - 0.9, heel[1] - 1.8], 13, 4.2, '92,76,64', '#2c1e16', 2236, { fade: false });
};
const lyreNear = (ctx, heel, foot) => {
  bentLeg(ctx, [heel[0] - 1.6, heel[1] - 4], heel, foot, 2.9, '#1f1d20', '#0a0a0b', { rings: 8, line: 'rgba(170,170,180,0.35)' });
  lyreFoot(ctx, foot[0], foot[1], 0.86, '#1f1d20');
};
const lyreNearThigh = (ctx, heel) => thigh(ctx, [heel[0] - 8, heel[1] - 19], [heel[0] - 0.7, heel[1] - 1.8], 15, 4.6, '116,99,85', '#2c1e16', 2237, { from: [0.33, 0.56] });
// こしの 羽を しっぽの ねもとに かぶせる（どこから しっぽかの 線を なくす。はだかの ねもとだと さしこんだ 取っ手に 見えた）。list = [ねもと x, y, 先 x, y, まがり]
function rumpCover(ctx, list, seed) {
  const r = seeded(seed);
  for (const [x0, y0, x1, y1, bend = 0] of list) feather(ctx, [x0, y0], [x1 + (r() - 0.5) * 1.6, y1 + (r() - 0.5) * 1.2], 3.8, ['#5c4434', '#664c3a', '#573f30'][Math.floor(r() * 3)], 'rgba(36,22,14,0.3)', { tip: 0.2, base: 0.9, bend, shaft: 'rgba(30,18,12,0.25)' });
}
// しっぽを 上げる すがたの からだ: こしの りんかくが そのまま 上へ のぼって しっぽに つづく（こしを 太く のぼらせる。細いと しっぽを さしこんだ ように 見えた）
const LYRE_UP_PARTS = [...LYRE_PARTS, { c: [11, 4, 8.8, 27, -5, 6.6], k: 8 }];
const lyrebird = {
  group: 'lyrebird', level: 3, similar: ['peacock', 'pheasant', 'birdOfParadise'],
  box: [-53, -86, 86, 62],
  draw(ctx) {
    // ひくい つちの やま（うすい 色。ゲームの かげで とりと くっついて 1つに ならない ように ひくく）
    const mound = [[-40, 59], [-33, 57.4], [-22, 55.4], [-10, 53.2], [2, 52.4], [14, 52], [26, 54], [36, 57], [43, 59], [36, 60.4], [2, 61], [-33, 60.4]];
    shape(ctx, mound, lgrad(ctx, 0, 52, 0, 61, ['#d3bfa4', '#e9dfd0']), null);
    for (const [x, y, l] of [[-28, 57.6, 9], [-12, 55.6, 7], [6, 56.4, 12], [22, 56, 8], [-4, 58.6, 14], [28, 58.6, 7]]) stroke(ctx, [[x, y], [x + l * 0.5, y - 0.6], [x + l, y + 0.2]], 'rgba(150,120,88,0.45)', 0.4);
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
    lyreFar(ctx, [13.4, 30.6], [8.6, 49.2]);
    lyreNear(ctx, [4.4, 31.8], [-3.2, 50.8]);
    // しっぽの 下の 羽（からだの 下がわから ねもとへ）
    rumpCover(ctx, [[13, 11, 28, 4.6, 2.2], [14, 10, 32, 1.6, 2.8], [15, 9, 35.6, -1.8, 3], [15, 8.4, 31, 1, 1.6], [16, 7, 34.6, -1.4, 1.8], [17, 5, 36.4, -5, 1.8]], 2238);
    lyreBody(ctx, 2230, LYRE_UP_PARTS);
    // 上の 羽: せなかから しっぽの はじまりへ、上へ まがりながら かさなる
    rumpCover(ctx, [[18, 5.4, 35, -5.4, 1.6], [18.6, 3.4, 36.6, -9.4, 2], [18, 1, 36, -13, 2.2], [16.6, -1, 33.2, -13.4, 1.8], [14, 5, 30, -1.4, 1.4], [14.6, 2.6, 31.6, -5.4, 1.6], [13.4, 0.4, 30.4, -7.6, 1.6], [11, -2, 27, -7.4, 1], [10, 4, 24.4, 1.2, 0.8], [9.4, 1.4, 24.6, -1.8, 0.8], [7, -1.4, 21.4, -4, 0.5]], 2239);
    lyreNearThigh(ctx, [4.4, 31.8]);
  },
};

// ---------- コトドリ（2まいめ: じめんを あるく いつもの すがた。真横・左むき） ----------
// しっぽは とじて うしろへ ながく ひく（たてごとの 形に いつも 立てて いる わけでは ない）。上から 見える がわは レースも ちゃいろっぽい。
// ふとい 2本は たばの 上と 下の はしに 1本ずつ。先の まきが どちらも 見える ように、上は 上へ・下は 下へ、ちがう つよさで まく
const lyrebirdWalk = {
  box: [-54, -38, 115, 58],
  draw(ctx) {
    shadowAt(ctx, 14, 51.6, 48, 2);
    // レースは 枝を じくに そわせて ねかせる（交わりが 多いと 金あみや 魚を とる あみに 見えた）。先は まきの はじまりまで、長さは ふぞろい
    const soft = { from: 0.16, gap: 1.7, fwd: 1.5, lat: 0.5, w: 0.34, shaft: '#75675d', cols: ['rgba(126,110,98,0.85)', 'rgba(172,158,146,0.95)'], veil: 'rgba(206,194,182,0.4)' };
    const path = (k, e) => [[17, 1 + k * 4], [44, -0.4 + k * 8.6], [68, 3 + k * 12.6], [88 + e * 0.6, 4.4 + k * 17], [102 + e, 8 + k * 21 + (e % 3)]];
    lyrate(ctx, [[17, 1], [40, -2.4], [62, -0.4], [78, 0.6], [90, -2.8], [99.6, -9], [105.6, -17], [106.4, -25.4], [100, -30.6]], -1, 0.94, 2241);
    lace(ctx, [[0.02, -7], [0.22, 5], [0.42, -2], [0.6, 7], [0.8, 1]].map((q) => path(...q)), 6, 2242, soft);
    lyrate(ctx, [[17, 5], [38, 8], [58, 15], [74, 20.6], [87, 23], [98, 26.8], [106, 33], [109, 41], [104.4, 47.6]], 1, 1, 2243);
    lace(ctx, [[0.12, 2], [0.34, 9], [0.54, -5], [0.72, 4]].map((q) => path(...q)), 5.4, 2244, { ...soft, veil: 'rgba(214,204,194,0.28)' });
    // あるく あし: てまえは 前へ、むこうは うしろへ。どちらも 地面に つける
    lyreFar(ctx, [14.4, 30], [16, 46.2]);
    lyreNear(ctx, [2.4, 31.8], [-9, 48]);
    lyreBody(ctx, 2230);
    lyreNearThigh(ctx, [2.4, 31.8]);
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
    patch(ctx, body, P([[-26, 12], [-12, 11], [2, 9.4], [12, 8.6], [19, 7.4], [23, 7.6], [18, 18], [-8, 19], [-22, 15]]), '#fbfcfd');
    within(ctx, body, () => {
      // 白い かたと 白い わきの あいだに、せなか〜こしの くろい 羽を 1すじ のこす（つながると、白い 板に くろい こしを はりつけた ように 見えた）。
      // さかいは くろい 羽の 先を ふぞろいに 白へ のばす
      for (const [x, y, l] of [[21, 7, 6], [17, 7.6, 7], [13, 8, 7.4], [9.6, 8.6, 6.6], [6, 9, 6.4], [2.6, 9.2, 6]]) feather(ctx, p(x - 3, y - 1.4), p(x + l - 3, y + 1.3 - (x > 15 ? 0.8 : 0)), 3, '#14161b', 'rgba(90,110,140,0.2)', { tip: 0.1, base: 0.9 });
    });
    within(ctx, body, () => {
      furFlow(ctx, P([[0, 11], [8, 10.6], [20, 9.4], [16, 16], [0, 16]]), 44, 2.2, 0.2, 'rgba(130,146,170,0.4)', 2253, 0.26);
      tiles(ctx, P([[-26, -8], [-6, -10], [14, -5], [18, 0], [0, 0], [-24, 0]]), 4, 0.14, (x, y, i) => ['#16191f', '#1b1f27', '#13161b'][i % 3], 'rgba(110,130,160,0.2)', 2254, { w: 0.3, long: 1.5, jitter: 0.5 });
      furFlow(ctx, P([[-46, -8], [-34, -10], [-22, -8], [-18, 6], [-34, 6]]), 80, 2, 0.35, 'rgba(120,136,176,0.3)', 2255, 0.26);
      const [gx, gy] = p(-36, -7);
      ctx.fillStyle = rgrad(ctx, gx, gy, 9, ['rgba(90,110,190,0.34)', 'rgba(90,110,190,0)']);
      ctx.fillRect(gx - 9, gy - 9, 18, 18);
    });
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.05 });
    // こしの くろい 羽を しっぽの ねもとに かぶせる
    for (const [x, y, l, a] of [[14, -1, 11, 0], [13, 1, 14, 0.02], [14, 3, 14, 0.05], [12.6, 5, 13.4, 0.06], [9, 3.6, 12, 0.06], [8, 5.8, 11.6, 0.06], [10, 1.6, 12, 0.04]]) feather(ctx, p(x, y), p(x + Math.cos(a) * l, y + Math.sin(a) * l), 3.6, '#15181d', 'rgba(90,110,140,0.2)', { tip: 0.2, base: 0.9 });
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
  { c: [4, 7, 9.2, 16, 1, 6.6] }, // おなか → しっぽの 下へ なだらかに 上がる
];
const magpieWalk = {
  box: [-54, -23, 82, 43],
  draw(ctx) {
    const edge = '#0a0c10';
    const black = '#14161b';
    const leg = '#26272c';
    const body = bodyLine(MAGWALK_PARTS);
    shadowAt(ctx, 3, 40.2, 30, 1.8);
    // しっぽ: 下の みじかい 外の 羽 → 上の いちばん 長い 羽（段に なる）
    for (const [v, l, a] of [[4.6, 30, 0.03], [3.6, 38, 0], [2.6, 46, -0.03], [1.6, 54, -0.06], [0.6, 60, -0.085], [-0.6, 65, -0.11]]) {
      const b = [16 + Math.cos(a) * l, -2 + v + Math.sin(a) * l];
      feather(ctx, [14, -2 + v * 0.8], b, 6.6, lgrad(ctx, 24, 0, 80, -6, ['#12161a', '#16382f', '#1a4a40', '#2a2a52', '#16161e']), edge, { tip: 0.5, base: 0.7, fringe: 'rgba(110,190,170,0.35)', fringeW: 0.32, shaft: 'rgba(0,0,0,0.45)' });
    }
    // あし（あるく: てまえは 前へ、むこうは うしろへ）。ももは 2本とも 白い 羽で つつみ、つけねは おなかの 近い ところに ならべる
    const step = (hip, heel, foot, k, col) => {
      bentLeg(ctx, hip, heel, foot, 2.4 * k, col, '#08080a', { rings: 7, line: 'rgba(170,174,186,0.35)' });
      for (const [dx, dy, h] of [[5.4, 1.4, 0.3], [-6.4, 0.1, -0.3], [-8.4, 1.6, -0.3], [-5, 2.6, -0.3]]) toe(ctx, [[foot[0], foot[1]], [foot[0] + dx * 0.5 * k, foot[1] + (dy * 0.4 - 0.3) * k], [foot[0] + dx * k, foot[1] + dy * k]], 1.7 * k, col, '#08080a', { claw: 2.2 * k, hook: h });
    };
    const hairs = 'rgba(130,146,170,0.42)';
    const rim = 'rgba(110,124,146,0.9)';
    step([11, 22], [12, 25.4], [11.6, 37], 0.94, '#33343a');
    thigh(ctx, [4, 9], [11.4, 23.8], 12, 3.8, '214,221,231', rim, 2267, { fade: false, hair: hairs });
    step([1, 22.6], [2.2, 26.4], [-6.6, 38.4], 1, leg);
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
    // てまえの ももが つく ところは 線を あける（ももの 上を おなかの 線が よこぎると、べつの 部品に 見えた）
    edgeWhere(ctx, body, (x, y) => y > 4 && x > -15.5 && x < 17 && !(x > -9.8 && x < 2.2), 'rgba(110,124,146,0.9)', 0.45);
    // つばさ（こい あおの つや。下の ふちに 白い 羽が すこし）
    const W = foldedWing(ctx, [-13.6, 11.6], [35, 4.4], 18.2, {
      prim: '#141a26', primFringe: 'rgba(90,130,190,0.4)',
      sec: '#1b3a74', secFringe: 'rgba(120,170,226,0.5)',
      tert: '#1d4180', tertFringe: 'rgba(120,170,226,0.45)',
      great: '#1a3464', greatFringe: 'rgba(110,156,212,0.36)',
      median: '#17233c', medianFringe: 'rgba(110,146,196,0.3)',
      lesser: '#161a22', lesserLine: 'rgba(110,130,170,0.25)',
      edge: 'rgba(2,4,10,0.65)',
    }, { nPrim: 5, nSec: 6, nTert: 0, nGreat: 8, primProj: 0.22, seed: 2264 });
    // わきの 白い 羽が つばさの 下の ふちに なめらかに かぶさる（おおい羽の 先の かどを かくす。下へ いくほど すきとおらせて おなかに つづける）
    within(ctx, body, () => {
      const flank = [[-0.02, 0.3], [0.08, 0.17], [0.2, 0.09], [0.33, 0.055], [0.44, 0.035], [0.54, 0.05], [0.63, 0.12, 1], [0.64, 0.26], [0.58, 0.46], [0.5, 0.62], [0, 0.62]].map(([u, v, k]) => (k ? [...W.A(u, v), 1] : W.A(u, v)));
      shape(ctx, flank, lgrad(ctx, ...W.A(0.3, 0.04), ...W.A(0.3, 0.6), ['#f6f8fa', '#f6f8fa', '#f6f8fa', 'rgba(246,248,250,0.5)', 'rgba(246,248,250,0)']), null);
      stroke(ctx, flank.slice(1, 7), 'rgba(110,124,146,0.6)', 0.4);
      furFlow(ctx, flank, 30, 2.8, W.f.ang + 0.25, hairs, 2269, 0.26);
      blackHem(ctx, [[-14, 8.6], [-16.4, 11], [-18.4, 14]], 0.4, 2270);
    });
    // 三列かざきり 3まい: 白い かたの 下から うしろへ ほそく のびる（部品の まるい 羽だと、白い かたの うしろに 青い こぶが はみ出した）
    for (const [u, v, u1, v1] of [[0.34, -0.42, 0.74, -0.2], [0.32, -0.52, 0.7, -0.3], [0.3, -0.62, 0.65, -0.4]]) feather(ctx, W.A(u, v), W.A(u1, v1), 4.6, '#1d4180', 'rgba(2,4,10,0.65)', { tip: 0.3, base: 0.9, fringe: 'rgba(120,170,226,0.45)', fringeW: 0.5 });
    thigh(ctx, [-4.4, 13.4], [1.6, 24.8], 12.4, 4, '245,247,250', rim, 2263, { from: [0.01, 0.42], hair: hairs });
    // せなかの くろい 羽で おおい羽の 上の はしを かくす（白い かたの うしろに 青い 羽の 先だけが のぞくと、べつの ものに 見えた）
    within(ctx, body, () => {
      for (const [x, y, l] of [[8, -3.4, 14], [7, -5.4, 13], [2, -4.4, 13], [4, -7, 12], [-2, -7.4, 12]]) feather(ctx, [x, y], [x + l, y + 0.8], 4, black, 'rgba(90,110,140,0.22)', { tip: 0.4, base: 0.9, ew: 0.24 });
    });
    // 白い かた: せなかの 線に そう 大きな だえん（つばさの 上の ふちに かぶさる）
    whiteScaps(ctx, [-13, -3.6], [7.8, -1.2], 4.6, 2265);
    birdEye(ctx, -35.6, -14.6, 1.9, { iris: '#20140e', rim: 'rgba(130,140,166,0.75)' });
  },
};

// ---------- ハタオリドリ（じぶんで あんだ すの 入り口の ふちに つかまる オス。真横・左むき） ----------
// 種類は ズグロウロコハタオリ（はんしょくの ときの オス）。資料の 数字: 全長 15〜17cm、すは 長さ 14〜17cm・高さ 11〜13cm。
// 1cm ＝ およそ 5 の ものさしで、とりと すを 同じ 大きさの 感じに そろえる。
// 比率: くちばし 2cm・あたま 3cm・からだの あつみ 5cm・つばさ（手くび → 先）8cm・からだから 出る しっぽ 4cm・ふしょ 2.2cm。
// すがた: あたまを 上に して、すの 右の かべと 入り口の ふちを 両足で つかみ、からだを うしろへ すこし たおす（まっすぐ 立てると
// 人が 立って いる ように 見えて、足に おもさが かからない。さかさまに すると 死んだ とり、すの 下に おくと おちる とりに 見えた）。
// あしは おなかの うしろの ももから 出し、むねと すの あいだは 白く あける（あしが むねから 出て 見えた・すと とりが 1つの かたまりに なった ため）。
// つばさは 半分 ひらいて はばたく（メスを よぶ しぐさ）。光は すも とりも 左上から。

// ---- す ----
// まるい たまごの へやと、右下の 入り口の くだが つながった じんぞうの 形。てっぺんは えだに むすぶ くびへ すぼまる
// （まんまるだと ちょうちんや ココナッツに、くだを べつに つけると こっぷを はりつけた ように 見えた）。[角度（度。右が 0、下が 90）, 中心からの きょり]
const NEST_AT = [-25, -20];
const NEST_R = [[0, 34], [17, 34.4], [31.6, 40], [43, 47], [55.5, 43], [67, 35.4], [78, 29], [93.8, 28], [114.6, 30.6], [136.2, 33.2], [157.7, 35.2], [178.4, 36], [199.4, 34.6], [220.8, 32], [243.1, 30.4], [258, 31.6], [267.7, 35], [279.5, 35.4], [289, 32], [309.9, 30.4], [331, 31.6], [346.4, 33]];
const nestR = (deg) => {
  const n = NEST_R.length;
  const d = ((deg % 360) + 360) % 360;
  let i = 0;
  while (i < n - 1 && NEST_R[i + 1][0] <= d) i++;
  const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => NEST_R[(i + k + n) % n][1]);
  const t = (d - NEST_R[i][0]) / ((i === n - 1 ? 360 : NEST_R[i + 1][0]) - NEST_R[i][0]);
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
};
// まるい 面の 番地（はんけい 1 の えん）→ 画面。草は この 番地で 置くので、へやから くだまで 1本の まま つづく
const onNest = (x, y) => {
  const r = nestR((Math.atan2(y, x) * 180) / PI);
  return [NEST_AT[0] + x * r, NEST_AT[1] + y * r];
};
const NEST_LINE = Array.from({ length: 48 }, (_, i) => onNest(Math.cos((i / 24) * PI), Math.sin((i / 24) * PI)));
const NEST_DOOR = { x: -1.4, y: 13, rx: 10.4, ry: 3.6, rot: -0.1 };
const doorAt = (a, k = 1) => {
  const [u, v, q] = [Math.cos(a) * NEST_DOOR.rx * k, Math.sin(a) * NEST_DOOR.ry * k, NEST_DOOR.rot];
  return [NEST_DOOR.x + u * Math.cos(q) - v * Math.sin(q), NEST_DOOR.y + u * Math.sin(q) + v * Math.cos(q)];
};
// かわいた 草と まだ 青い 草
const NEST_GRASS = ['#c9bd6c', '#a4ab52', '#dccd8c', '#8c9b45', '#c4ad62'];
const NEST_DARK = 'rgba(62,54,18,0.75)';
// 球に まきついた 草の 帯: axis の まわりの わ。見える がわ（z > 0）だけを 点の ならびに する。
// はば・間・ゆれは 1本ずつ かえる（同じ はばで そろえると、市松もようの かごに 見えた）
const NEST_WIDE = [1.5, 2.1, 2.8];
function hoops(axis, gap, seed) {
  const r = seeded(seed);
  const unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const n = unit(axis);
  const u = unit(cross(n, [0.13, 0.2, 1]));
  const v = cross(n, u);
  const out = [];
  for (let d = -0.97; d < 0.98; d += gap) {
    const [wob, ph, tilt] = [0.012 + r() * 0.03, r() * 6, (r() - 0.5) * 0.07];
    const d0 = d + (r() - 0.5) * gap * 0.36;
    const col = Math.floor(r() * NEST_GRASS.length);
    const wide = Math.floor(r() * 3);
    const back = Math.atan2(-v[2], -u[2]); // うらがわから 1しゅう
    let run = [];
    const cut = () => { if (run.length > 2) out.push({ run, col, wide }); run = []; };
    for (let k = 0; k <= 34; k++) {
      const t = back + (k / 34) * PI * 2;
      const e = Math.max(-0.99, Math.min(0.99, d0 + wob * Math.sin(t * 3 + ph) + tilt * Math.sin(t - back)));
      const q = Math.sqrt(1 - e * e);
      const p = [0, 1, 2].map((i) => n[i] * e + q * (u[i] * Math.cos(t) + v[i] * Math.sin(t)));
      if (p[2] > -0.02) run.push(p);
      else cut();
    }
    cut();
  }
  return { n, gap, out };
}
// 2つの むきの 帯は 1回だけ 計算する（絵を 描く たびに 球を まわすと おもい）
const NEST_WEFT = hoops([0.3, -0.86, 0.42], 0.112, 2331);
const NEST_WARP = hoops([0.92, 0.36, 0.2], 0.118, 2332);
// ふちの ところは はばの はんぶんだけ 内がわで おわる
const tuck = (x, y) => { const k = Math.min(1, 0.965 / Math.hypot(x, y)); return [x * k, y * k]; };
const flatten = (h) => h.out.map((s) => ({ ...s, pts: s.run.map(([x, y]) => onNest(...tuck(x, y))) }));
const NEST_UNDER = [flatten(NEST_WEFT), flatten(NEST_WARP)];
// よこの 帯が たての 帯の 上に 出る ところだけを 切り出す → 上・下・上・下に くぐって 見える。1つ おきを ときどき くずす（きかいで あんだ かごに 見えない ように）
const NEST_OVER = NEST_WEFT.out.flatMap((s, i) => {
  const out = [];
  let pts = [];
  let was = null;
  const cut = () => { if (pts.length > 1 && ((was + i) % 2 === 0) !== ((was * 7 + i * 5) % 11 === 0)) out.push({ ...s, pts }); };
  s.run.forEach((p, k) => {
    const q = s.run[k + 1];
    for (let m = 0; m < (q ? 5 : 1); m++) {
      const c = q ? p.map((o, j) => o + ((q[j] - o) * m) / 5) : p;
      const cell = Math.floor((c[0] * NEST_WARP.n[0] + c[1] * NEST_WARP.n[1] + c[2] * NEST_WARP.n[2] + 0.97 + NEST_WARP.gap / 2) / NEST_WARP.gap);
      if (cell !== was) {
        cut();
        pts = [];
        was = cell;
      }
      if (Math.hypot(c[0], c[1]) < 0.9) pts.push(onNest(c[0], c[1]));
    }
  });
  cut();
  return out;
});
// 帯の たばを ぬる。はば・色ごとに 1つの 道に まとめる（1本ずつ だと おもい）: 下の 草に おちる かげを かねた ふち → 草の 色 → 左上の 光
function strands(ctx, list, shade = false) {
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'bevel';
  NEST_WIDE.forEach((w, k) => {
    const part = list.filter((s) => s.wide === k);
    const go = (items, col, lw, off = 0) => {
      if (!items.length) return;
      ctx.beginPath();
      for (const s of items) s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + off, y + off) : ctx.moveTo(x + off, y + off)));
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.stroke();
    };
    if (shade) go(part, 'rgba(48,40,10,0.5)', w + 1.2, 0.3);
    NEST_GRASS.forEach((c, i) => go(part.filter((s) => s.col === i), c, w));
    if (shade) go(part, 'rgba(255,252,214,0.34)', 0.36, w * -0.16);
  });
}
// 草 1本（両はしが ほそい）と 光
const grass = (ctx, pts, w, i, { a = 0.4, b = 0.2, lit = w > 1.6 ? 0.4 : 0, n = 8 } = {}) => {
  shape(ctx, ribbon(pts, [w * a, w, w * 0.9, w * b], { n }), NEST_GRASS[i % 5], NEST_DARK, 0.26);
  if (lit) stroke(ctx, pts, `rgba(255,250,214,${lit})`, 0.24);
};
function weaverNest(ctx) {
  const r = seeded(2333);
  // たれた 小えだ。先が おもさで 下へ まがって すの くびに 入る（すの 上に のせるだけ だと、すが うかんで 見えた）
  const twig = [[-67, -55.4], [-59, -61.4], [-49, -65.6], [-38, -66], [-29, -62.6], [-23.6, -56], [-22, -46]];
  const leaf = (a, b, c, w, col) => {
    shape(ctx, ribbon([a, b, c], [0.7, w, w * 0.72, 0.3], { n: 16 }), col, '#4d6128', 0.32);
    stroke(ctx, [a, b, c], 'rgba(232,240,190,0.55)', 0.32);
  };
  leaf([-57, -62.4], [-65, -65.6], [-73, -61], 3.4, '#76904a');
  leaf([-46, -66], [-38, -72], [-27, -71.6], 3.8, '#87a04e');
  leaf([-32, -64], [-22, -67], [-12, -62], 3.5, '#8ba550');
  // とび出した 草の 先: かべの 中から 出て、先だけ はなれて たれる（まわり ぜんぶに 出すと ウニや まりもに 見えた）
  for (const [x, y, x1, y1, x2, y2, w, c] of [
    [-56, -16, -60.8, -7, -61, 2, 1.3, 2], [-50, -4, -51.6, 5, -47.4, 12.4, 1.4, 1], [-36, 4, -33.4, 10.6, -34.6, 18, 1.3, 4], [-54, -32, -60.4, -27, -63.6, -18.4, 1.1, 6], [-24, 4, -21.6, 11, -22.6, 15.6, 1, 3],
  ]) grass(ctx, [[x, y], [x1, y1], [x2, y2]], w, c, { b: 0.1 });
  shape(ctx, ribbon(twig, [3, 2.8, 2.6, 2.4, 2.2, 1.9, 1.2], { n: 34 }), lgrad(ctx, -50, -68, -46, -60, ['#a88a62', '#7a5d3d']), 'rgba(60,42,22,0.85)', 0.4);
  // りんかくで 切りぬかない: 草を ふちの すぐ 内がわで おわらせ、その 上に ふちを まわる 長い 草を のせる
  // （なめらかな 線で 切ると つるつるの 実に 見え、時間も 4ミリ秒 よけいに かかった）
  shape(ctx, NEST_LINE, '#575022', NEST_DARK, 0.7);
  strands(ctx, NEST_UNDER[0]);
  strands(ctx, NEST_UNDER[1], true);
  strands(ctx, NEST_OVER, true);
  // ふちに そって まわる 長い 草: あみ目の 草の 切りくちを かくす
  for (const [a0, a1, k, w, c] of [[286, 352, 0.955, 2.3, 2], [318, 372, 0.965, 2, 1], [258, 205, 0.955, 2.4, 0], [226, 160, 0.965, 2.2, 4], [182, 118, 0.955, 2.3, 1], [140, 84, 0.965, 2, 2]]) {
    grass(ctx, [0, 0.25, 0.5, 0.75, 1].map((q, i) => { const d = ((a0 + (a1 - a0) * q) * PI) / 180; const m = i % 4 ? k : k - 0.09; return onNest(Math.cos(d) * m, Math.sin(d) * m); }), w, c, { a: 0.3, b: 0.2, n: 14 });
  }
  // くびから すの かたへ ながれる 長い 草: えだに しばった たばが ひろがって あみ目に もぐる
  for (const [q, l, w, c, s] of [[2.62, 0.62, 2, 1, 0.1], [2.2, 0.86, 2.2, 2, -0.12], [1.9, 0.6, 1.8, 3, 0.1], [1.55, 0.94, 2.3, 4, 0.12], [1.2, 0.66, 1.9, 0, -0.1], [0.86, 0.8, 2.1, 5, 0.12], [0.5, 0.5, 1.7, 1, -0.08]]) {
    const P = (t, o) => onNest(0.05 + Math.cos(q) * l * t - Math.sin(q) * o, -0.92 + Math.sin(q) * l * t + Math.cos(q) * o);
    grass(ctx, [P(0, 0), P(0.3, s * 0.7), P(0.65, s), P(1, 0)], w, c, { a: 0.7, b: 0.15, n: 10 });
  }
  // あとから さしこんだ 草: 長さも むきも ふぞろい。どれも あみ目の 中から 出て 中へ もどる
  for (let i = 0; i < 9; i++) {
    const a = r() * PI * 2;
    const d = 0.2 + r() * 0.5;
    const q = a + PI / 2 + (r() - 0.5) * 1.3;
    const l = 0.17 + r() * 0.18;
    const o = 0.03 + r() * 0.05;
    const P = (t, b) => onNest(Math.cos(a) * d + Math.cos(q) * l * t + Math.cos(a) * b, Math.sin(a) * d + Math.sin(q) * l * t + Math.sin(a) * b);
    grass(ctx, [P(-1, -o), P(-0.3, o), P(0.4, o), P(1, -o)], 1.2 + r() * 0.6, Math.floor(r() * 5), { a: 0.2 });
  }
  // へやから くだへ ながれこむ 草（さかいめに かどを 作らない）
  for (const [x, y, x1, y1, x2, y2, w, c] of [[-31, -2, -20, 5.4, -11, 10.6, 1.9, 2], [-20, -10, -13.4, 0.6, -7.4, 9.4, 2, 1], [-7, -13, -4.4, -2, -1.8, 9, 1.8, 4], [4, -17, 5, -5, 4.2, 9, 1.8, 3]]) grass(ctx, [[x, y], [x1, y1], [x2, y2]], w, c, { a: 0.2, b: 0.5 });
  // まるみ: 左上から やわらかい 光、右下と 下の ふちは すこし つめたい かげ
  ctx.fillStyle = rgrad(ctx, -40, -35, 66, ['rgba(255,251,222,0.26)', 'rgba(255,248,210,0.1)', 'rgba(66,56,20,0.08)', 'rgba(46,42,20,0.34)', 'rgba(32,30,18,0.6)']);
  ctx.beginPath();
  trace(ctx, NEST_LINE);
  ctx.fill();
  // むすびめ: えだと くびを いっしょに 草で まく。1まきごとに 下へ かげ、はしは 2本 たらす
  for (const [x, y, l, w, c, t] of [[-27.6, -60.6, 2.2, 2, 2, 0.75], [-25, -58, 2.4, 2.2, 1, 0.6], [-23.4, -55.2, 2.9, 2.2, 4, 0.36], [-22.6, -52.6, 4, 2.4, 0, 0.18], [-22.3, -50.2, 5, 2.2, 3, 0.06]]) {
    const [cx, cy] = [Math.cos(t) * l, Math.sin(t) * l];
    // t は まく むき（えだに ほぼ 直角）
    const line = [[x - cx * 0.9, y + cy * 0.2 + 0.7], [x, y + 0.9], [x + cx * 0.9, y - cy * 0.6 - 0.2]];
    stroke(ctx, line.map(([u, v]) => [u + 0.2, v + 1.1]), 'rgba(40,30,8,0.45)', w * 0.8);
    grass(ctx, line, w, c, { a: 0.8, b: 0.7 });
  }
  grass(ctx, [[-27.4, -56.4], [-32, -53.6], [-34, -47.6]], 1.3, 6, { b: 0.1 });
  grass(ctx, [[-19.4, -54], [-14.6, -53.6], [-11.6, -48.4]], 1.3, 1, { b: 0.1 });
  // 下むきの 入り口: くらい 穴と、ふちに ふぞろいに まいた 草
  shape(ctx, Array.from({ length: 24 }, (_, i) => doorAt((i / 12) * PI)), rgrad(ctx, NEST_DOOR.x, NEST_DOOR.y - 1.4, NEST_DOOR.rx, ['#171004', '#211807', '#463a1a']), NEST_DARK, 0.4);
  for (let i = 0; i < 14; i++) {
    const a = (((i * 5) % 14) / 14) * PI * 2 + r() * 0.24;
    const l = 0.7 + r() * 0.5;
    grass(ctx, [doorAt(a - 0.1, 0.93), doorAt(a + l * 0.4, 1.12 + r() * 0.06), doorAt(a + l, 1.06 + r() * 0.16)], 1.4 + r() * 0.9, Math.floor(r() * 5), { a: 0.6, b: 0.4, lit: 0, n: 7 });
  }
  for (const [x, y, x1, y1, x2, y2, c, w] of [[-9.4, 13.6, -12, 18, -11, 24, 4, 1.2], [-4.6, 14.6, -4.4, 18, -6, 21, 1, 1], [-12, 12, -16.4, 13.6, -19.6, 18, 2, 1]]) grass(ctx, [[x, y], [x1, y1], [x2, y2]], w, c, { b: 0.1 });
}

// ---- とり ----
// 形は まっすぐ 立てた 番地で 決め、ここで うしろへ たおす（足の ちかくを じくに）。あたまは くびで すこし もどして すを 見る
const BIRD = { dx: 6, dy: -1, lean: 0.15, hip: [18, 8], nod: -0.13, neck: [30, -13] };
const turnAt = ([x, y], [cx, cy], q) => [cx + (x - cx) * Math.cos(q) - (y - cy) * Math.sin(q), cy + (x - cx) * Math.sin(q) + (y - cy) * Math.cos(q)];
const W1 = (x, y) => {
  const t = Math.min(1, Math.max(0, (-12 - y) / 8));
  const [u, v] = turnAt(turnAt([x, y], BIRD.neck, BIRD.nod * t), BIRD.hip, BIRD.lean);
  return [u + BIRD.dx, v + BIRD.dy];
};
const WL = (pts) => pts.map(([x, y, k]) => (k ? [...W1(x, y), k] : W1(x, y)));
const WEAVER_PARTS = [
  { e: [...W1(27, -0.4), 17, 13, -1.3 + BIRD.lean] },
  { c: [...W1(27.6, -7), 12.2, ...W1(29, -17), 10.2] }, // くびは 太く みじかく（ほそいと 人の くびに 見えた）
  { e: [...W1(28.8, -24.6), 8.9, 8.1, 0.08] },
  { c: [...W1(26.8, 5.6), 9.8, ...W1(23.8, 17.4), 5.4], k: 5 },
  // もも 2本（むこう・てまえ）。かかとの 手前まで 羽が つづく。りんかくに 入れて おくと、あしが おなかに さした 棒に 見えない
  { c: [...W1(21.6, 2.6), 4.6, ...W1(12, 9.4), 1.7], k: 2 },
  { c: [...W1(22, 10.4), 5.6, ...W1(11.4, 18.8), 2], k: 2 },
];
// ふちどりの ある 羽: ふちの 色で 1まい、その 上に すこし 細い 1まいを 横へ ずらして のせる（feather の ふちどりは 1まいごとに 切りぬくので、80まい ならべると おもかった）。
// ずらすのは、ほんものの 黄色い ふちが 羽の 外がわだけに ある ため（ぐるりと かこむと さかなの うろこに 見えた）。side = ふちの 出る がわ
function edgedFeather(ctx, a, b, w, fill, edge, fringe, fw, { tip = 0.7, base = 1, bend = 0, shaft = null, side = 1, end = 0.7 } = {}) {
  const B = blade(a, b, w, { tip, base, bend });
  shape(ctx, B.pts, fringe, edge, 0.26);
  const o = fw * 0.42 * -side;
  const q = blade(B.f.at(0, o), B.f.at(B.f.L - fw * end, o), w - fw * 1.1, { tip, base, bend });
  shape(ctx, q.pts, fill, null);
  if (shaft) stroke(ctx, [B.f.at(B.f.L * 0.2, bend * 0.6), B.f.at(B.f.L * 0.6, bend * 0.9), B.f.at(B.f.L * 0.95, 0)], shaft, 0.26);
}
// 半分 ひらいた つばさ（上の めん）。かた (0, 0) → ひじ → 手くび (14, −8) → 先。o = かたの 画面の 番地、a = まわす 角度、k = 大きさ。
// 羽は 先の かざきり羽 → うでの かざきり羽 → 大・中・小の おおい羽の じゅん。
// ねもとを 手・うでの ほねに そって ずらす（1つの 点から ひらくと 扇に なり、からだに ついて 見えない）
const WEAVER_PRIMS = [[35.4, 17.6], [38.4, 21.4], [39.2, 25], [38.2, 28], [35.8, 29.8], [32.8, 30.4], [29.6, 30.4], [26.6, 30], [24, 29.4]];
function weaverWing(ctx, o, a, k, seed, far = false) {
  const r = seeded(seed);
  const [c, s] = [Math.cos(a) * k, Math.sin(a) * k];
  const F = (x, y) => [o[0] + x * c - y * s, o[1] + x * s + y * c];
  const edge = far ? 'rgba(30,26,16,0.7)' : 'rgba(12,10,5,0.8)';
  // むこうの つばさは すこし うすく やわらかい 色（手前と 分かれて、おくに 見える）
  const dark = far ? ['#3a3529', '#353024', '#403a2d'] : ['#262218', '#201c13', '#2b261c'];
  const yel = far ? ['#a08a45', '#94803e', '#ab9448'] : ['#d3b03a', '#c09c30', '#e2bf46'];
  const front = [[-3, 3], [-1, -2.6], [5, -7.4], [10.4, -9.8], [15, -9.4], [19.6, -5.6], [25, 1.6], [30.6, 9.6]];
  const base = [...front, [30, 20], [22, 25], [12, 23], [3, 18], [-2, 10]].map(([x, y]) => F(x, y));
  shape(ctx, base, dark[1], null);
  // 先の かざきり羽: 外が 下、内が 上に かさなる。ふちは ほそく うすい。先へ いくほど 茶いろに あせる
  const prim = lgrad(ctx, ...F(16, 0), ...F(38, 27), far ? ['#383327', '#413b2d', '#5a5140'] : ['#231f16', '#2d281d', '#4a4030']);
  WEAVER_PRIMS.forEach((t, i) => {
    const q = i / 8;
    edgedFeather(ctx, F(18.6 - q * 5.4, -6 + q * 4.4), F(t[0], t[1] + (r() - 0.5) * 0.8), 5.2 * k, prim, edge, far ? '#857648' : ['#8c763a', '#9c8440'][i % 2], 0.22 + r() * 0.12, { tip: 0.42, base: 0.6, bend: -0.9 * (1 - q), shaft: far ? null : 'rgba(160,142,98,0.42)', side: -1, end: 0.4 });
  });
  // うでの かざきり羽（内がわほど ふちどりが 広い）。内がわの 3枚は みじかく まるい
  for (let i = 0; i < 8; i++) {
    const q = i / 7;
    const t = [21.4 - q * 21.6, 28.6 - q * 8 - q * q * 3.2 + (r() - 0.5) * 1.3];
    edgedFeather(ctx, F(13.4 - q * 12.4, -2 + q * 5), F(...t), (5.3 + q * 1.2) * k, lgrad(ctx, ...F(9, 6), ...F(14, 28), [dark[1], dark[i % 3], far ? '#4d4637' : '#3a3325']), edge, yel[i % 3], 0.34 + q * 0.3 + r() * 0.12, { tip: 0.7, shaft: far ? null : 'rgba(160,142,98,0.36)', side: -1 });
  }
  // 大おおい羽 → 中おおい羽（ふちは 広めで、はばは ばらばら）
  for (let i = 0; i < 8; i++) {
    const q = i / 7;
    edgedFeather(ctx, F(17 - q * 16.4, -5.4 + q * 5), F(23 - q * 23.4, 9 + q * 2.6 - q * q * 1.6 + (r() - 0.5) * 1.4), (4.7 + r() * 0.5) * k, dark[(i + 1) % 3], edge, yel[(i * 2) % 3], 0.4 + r() * 0.24, { tip: 0.74, side: -1 });
  }
  for (let i = 0; i < 6; i++) {
    const q = i / 5;
    edgedFeather(ctx, F(15.4 - q * 15, -7.2 + q * 5), F(18.4 - q * 19, 1.4 + q * 4 + (r() - 0.5) * 1.3), (4.6 + r() * 0.5) * k, dark[1], edge, yel[(i + 1) % 3], 0.36 + r() * 0.3, { tip: 0.8, side: -1 });
  }
  const cov = [...front.slice(0, 6), [17, -3], [8, -1.6], [-2, 5]].map(([x, y]) => F(x, y));
  const dir = Math.atan2(F(3, 9)[1] - o[1], F(3, 9)[0] - o[0]);
  if (far) shape(ctx, cov, dark[0], null); // ほとんど からだと 手前の つばさに かくれる ので かんたんに
  else tiles(ctx, cov, 4 * k, dir, (x, y, i) => dark[i % 3], 'rgba(200,168,66,0.36)', seed + 1, { w: 0.26, long: 1.2, jitter: 0.8 });
  stroke(ctx, front.slice(0, 6).map(([x, y]) => F(x, y)), edge, 0.45);
  stroke(ctx, front.slice(1, 6).map(([x, y]) => F(x + 0.2, y + 0.7)), 'rgba(224,204,150,0.36)', 0.6);
}
// ほそい 羽の 先を まとめて 1回で ぬる。list = [x, y, むき, 長さ, はば]（1まいずつ ふちを つけると 花びらに 見え、時間も かかった）
function tufts(ctx, list, col) {
  ctx.beginPath();
  for (const [x, y, q, l, w] of list) {
    const [c, s] = [Math.cos(q), Math.sin(q)];
    ctx.moveTo(x - s * w * 0.4, y + c * w * 0.4);
    ctx.lineTo(x + c * l * 0.5 - s * w * 0.8, y + s * l * 0.5 + c * w * 0.8);
    ctx.lineTo(x + c * l, y + s * l);
    ctx.lineTo(x + c * l * 0.5 + s * w * 0.7, y + s * l * 0.5 - c * w * 0.7);
    ctx.lineTo(x + s * w * 0.4, y - c * w * 0.4);
  }
  ctx.fillStyle = col;
  ctx.fill();
}
const weaverBird = {
  group: 'weaver', level: 2, similar: ['canary', 'narcissusFlycatcher', 'greenfinch'],
  box: [-75, -75, 82, 39],
  draw(ctx) {
    const edge = 'rgba(150,104,18,0.8)';
    const black = '#17150f';
    const r = seeded(2340);
    const body = bodyLine(WEAVER_PARTS);
    const lean = BIRD.lean;
    weaverNest(ctx);
    // むこうの つばさ: せなかの うしろの かたから（うなじから 生えて 見えない ように、ねもとを 低く する）
    weaverWing(ctx, W1(36, -5.6), -0.62 + lean, 0.8, 2341, true);
    // しっぽ（みじかく 四角い。オリーブがかった きいろ。長さと ひらきは すこし ふぞろい）
    for (const k of [-1, 1, -0.7, 0.72, -0.44, 0.46, -0.16, 0.2]) {
      const q = 1.8 + lean + k * 0.15 + (r() - 0.5) * 0.03;
      const b = W1(23.8 + k * -1.4, 14);
      const l = 24.4 - Math.abs(k) * 0.8 + r() * 1.1;
      edgedFeather(ctx, b, [b[0] + Math.cos(q) * l, b[1] + Math.sin(q) * l], 4.8, lgrad(ctx, ...W1(22, 18), ...W1(17, 39), Math.abs(k) < 0.6 ? ['#a8962f', '#94842c', '#776a26'] : ['#94852b', '#827426', '#675c21']), 'rgba(70,56,10,0.7)', '#cdb450', 0.34, { tip: 0.84, base: 0.8, shaft: 'rgba(70,56,10,0.45)', side: k < 0 ? 1 : -1 });
    }
    // あし: うしろの おなかの ももから、すの かべ（むこう）と 入り口の ふち（てまえ）へ。かかとは 足より 下（からだが 足から さがる）
    const strandOver = (pts, w, c) => {
      stroke(ctx, pts.map(([x, y]) => [x + 0.3, y + 0.6]), 'rgba(40,24,10,0.35)', w * 0.8);
      grass(ctx, pts, w, c, { a: 0.3, b: 0.3 });
    };
    for (const [hip, heel, foot, k, col, legE, over] of [
      [W1(20, 6), W1(9.6, 11.4), [7.2, 0], 0.94, '#a2766a', '#66463a', [[[1.4, -9.6], [3.4, -3], [2.2, 3.6], 1.6, 0]]],
      [W1(20, 12), W1(9.6, 20), [6.2, 11.2], 1.06, '#c69482', '#66402f', [[[0.4, 7.4], [2.6, 10.8], [1.6, 14.4], 1.6, 2]]],
    ]) {
      // 足の かげを すに おとす
      shape(ctx, ell(foot[0] - 2.6, foot[1] + 1, 5, 2.4, 14, 0.3), 'rgba(36,26,8,0.3)', null);
      bentLeg(ctx, hip, heel, foot, 2.8 * k, col, legE, { rings: 5 });
      // ゆびは 前へ 3本（草の おくへ まわる）・うしろへ 1本（下から はさむ）
      for (const [tx, ty, h] of [[2, 4.4, 0.5], [-5.4, 1.6, -0.6], [-6.6, -1.8, -0.6], [-4.4, -4.6, -0.6]]) toe(ctx, [foot, [foot[0] + tx * 0.5 * k, foot[1] + ty * 0.36 * k - 0.5], [foot[0] + tx * k, foot[1] + ty * k]], 1.8 * k, col, legE, { claw: 2, hook: h });
      for (const [a, b, c, w, i] of over) strandOver([a, b, c], w, i);
    }
    // くちばし（ふかい 円すい。先に 描いて ねもとを かおの 羽の 下へ）
    beak(ctx,
      WL([[24, -29.4], [19.6, -28.9], [15.8, -27.3], [11.8, -24, 1], [16.4, -24.4], [24, -23.2]]),
      WL([[24, -23.8], [16.4, -24.5], [12.3, -23.9, 1], [15.8, -21.7], [19.4, -20.5], [24, -20.2]]),
      '#26241f', '#1d1b17', '#050504', { shine: WL([[21, -27.8], [17.4, -26.6], [14.2, -24.9]]), nostril: [...W1(19.8, -26.9), 0.6, 0.36] });
    // からだ
    shape(ctx, body, lgrad(ctx, ...W1(13, -5), ...W1(42, 6), ['#fbdc46', '#f6cb26', '#e2a918', '#b67c10']), null);
    const flow = (x) => 1.72 + lean + (x - 30) * 0.012;
    within(ctx, body, () => {
      // 羽の 小さい かさなり（うすく）と 羽の すじ。むきは のど → しっぽ
      tiles(ctx, WL([[12, -12], [38, -12], [36, 10], [24, 20], [12, 14]]), 5.4, flow, (x) => (x < 28 ? 'rgba(255,228,96,0.3)' : 'rgba(234,176,30,0.22)'), 'rgba(176,118,10,0.2)', 2342, { w: 0.3, long: 1.4, jitter: 0.8 });
      furFlow(ctx, body, 210, 2.4, flow, 'rgba(166,106,6,0.38)', 2343, 0.2);
      furFlow(ctx, WL([[14, -10], [26, -12], [26, 12], [14, 14]]), 120, 2.4, flow, 'rgba(255,246,180,0.55)', 2344, 0.22);
      // つばさの 下と 下はらの かげ（むねが まるく、つばさが 上に のって 見える）
      const [sx, sy] = W1(36, 7);
      ctx.fillStyle = rgrad(ctx, sx, sy, 17, ['rgba(120,70,4,0.5)', 'rgba(130,78,6,0.3)', 'rgba(140,86,8,0)']);
      ctx.fillRect(sx - 17, sy - 17, 34, 34);
      // くりいろの うなじ → むねの ふち（うなじで ひろく、上へ のぼる）
      shape(ctx, WL([[35, -31], [42, -28], [43, -13.6], [37, -11.6], [31, -9.6], [25, -5.4], [20.4, -1.4], [17, -6], [16, -12], [28, -20]]), '#8e4218', 'rgba(142,66,24,0.4)', 1.6);
      // くろい あたま（むねへ とがる）
      shape(ctx, WL([[10, -40], [36, -40], [38.6, -28], [37.2, -21], [35, -16.6], [30.4, -13.6], [25, -10], [20.6, -5], [17.4, -8.4], [14, -16]]), black, 'rgba(23,21,15,0.5)', 0.8);
      for (const [list, col] of [[[[38.6, -27], [36.6, -20], [34.6, -16], [30, -13], [25, -9.6], [21.8, -6]], black], [[[41, -13.6], [36.6, -11.6], [31, -9.4], [25.4, -5.4], [20.4, -1.4]], '#8e4218']]) {
        tufts(ctx, resample(WL(list), 28).map(([x, y]) => [x, y - 1.6, 1.75 + lean + (r() - 0.5) * 0.6, 2.8 + r() * 2.2, 0.68]), col);
      }
      // くろい 羽の つや: ひたい・ほおに 青みと 茶いろみ、耳の 羽の まるい ふち。すじは くちばし → うなじ、のど → むねへ ながす（白い きずに 見えない ように うすく）
      for (const [x, y, q, col] of [[27, -31, 7.6, '128,142,170'], [31, -22, 6.6, '128,104,82'], [22, -14, 6, '104,104,112']]) {
        const [gx, gy] = W1(x, y);
        ctx.fillStyle = rgrad(ctx, gx, gy, q, [`rgba(${col},0.34)`, `rgba(${col},0.12)`, `rgba(${col},0)`]);
        ctx.fillRect(gx - q, gy - q, q * 2, q * 2);
      }
      const ear = W1(25, -25);
      furFlow(ctx, WL([[19, -34], [36, -34], [38, -20], [34, -14], [22, -7], [17, -18]]), 150, 1.5, (x, y) => (y < ear[1] ? 0.35 : Math.min(1.8, 0.5 + (y - ear[1]) * 0.12)), 'rgba(150,146,140,0.17)', 2345, 0.26, 0.25);
      // ふちの まるみ
      for (const w of [6, 3.4, 1.6]) shape(ctx, body, null, 'rgba(40,20,0,0.055)', w);
    // ももの 羽: おなかの 上に かさなる ふくらみ。下に かげを おいて、あしの つけねを つつむ
      for (const [from, to, w] of [[[21.6, 1.6], [10.6, 10.6], 8], [[24, 8.6], [10, 20], 10.4]]) {
        const [a, b] = [W1(...from), W1(...to)];
        const B = blade(a, b, w, { tip: 0.5, base: 0.7 });
        stroke(ctx, B.up.slice(1, 4), 'rgba(140,84,4,0.1)', 1.4);
        const q = Math.atan2(b[1] - a[1], b[0] - a[0]);
        shape(ctx, B.pts, lgrad(ctx, ...a, ...b, ['rgba(250,212,56,0)', 'rgba(250,212,56,0.5)', 'rgba(240,192,38,0.9)']), null);
        furFlow(ctx, B.pts, 24, 1.9, q, 'rgba(166,104,6,0.3)', 2346, 0.22, 0.4);
      }
    });
    // りんかくの 線は 色も 太さも 1つに しない: くろい ところは ほそく、おなかの 左は うすく、下は すこし こく
    const [bb, neck, tl] = [W1(20, -24.6), W1(17, -9), W1(23, 19)];
    const nape = W1(38, -14);
    const inHead = (x, y) => (x < W1(30, 0)[0] ? y < neck[1] : y < nape[1]);
    edgeWhere(ctx, body, (x, y) => inHead(x, y) && Math.hypot(x - bb[0], y - bb[1]) > 4.6, 'rgba(8,8,8,0.8)', 0.4);
    edgeWhere(ctx, body, (x, y) => !inHead(x, y) && y < tl[1] - 13, 'rgba(176,124,22,0.65)', 0.32);
    edgeWhere(ctx, body, (x, y) => y >= tl[1] - 13 && Math.hypot(x - tl[0], y - tl[1]) > 6.4, edge, 0.36);
    // ももの 先は あしに、おしりの 羽は しっぽの ねもとに かぶせる（からだと 同じ 色。長さは ばらばら）
    for (const [n, from, to, q, l, w, cols] of [
      [15, [21.6, 16], [30, 14], 2, 5, 0.6, ['#c4921a', '#d4a11c', '#dfae24'].map((c) => lgrad(ctx, ...W1(26, 12), ...W1(25, 18), ['rgba(222,172,36,0)', c, c]))],
      [6, [12.6, 8], [12.2, 10.8], 2.5, 2.4, 0.5, ['#e2ae20', '#f2ca34']],
      [7, [12.8, 16.8], [12.6, 19.4], 2.4, 2.6, 0.55, ['#dca81e', '#efc630']],
    ]) cols.forEach((col, k) => tufts(ctx, Array.from({ length: n }, (_, i) => {
      const t = (i + r() * 0.6) / n;
      return [...W1(from[0] + (to[0] - from[0]) * t + r() - 0.5, from[1] + (to[1] - from[1]) * t - k * 1.6 + r()), q + lean - (n > 9 ? t * 0.5 : 0) + (r() - 0.5) * 0.4, l * (0.7 + r() * 0.6), w];
    }), col));
    // てまえの つばさ → せなかと かたの 羽（つけねに かぶせて、つばさが かたから 生えて いる ように する）
    weaverWing(ctx, W1(36, -3), 0.12 + lean, 0.97, 2350);
    // せなかと かた: きいろい 羽に 先の とがった くろい しん。くびの ちかくは 小さく きいろが 多く、下へ いくほど 大きく くろい（まだら）。
    // しっぽがわから 前へ かさねる。同じ はばの ふちで かこむと うろこ・くさりに 見えたので、しんの 太さ・ずれ・むきを 1まいずつ かえる
    for (let j = 5; j >= 0; j--) for (let i = 2 + (j % 2); i >= 0; i--) {
      const u = (i + 0.3 + r() * 0.4 - (j % 2) * 0.2) / 3;
      const a = W1(32.4 + u * 7.4 + (r() - 0.5) * 0.6, -13.4 + j * 3 - u * 2.4 + (r() - 0.5) * 1.2);
      const q = 1.64 - u * 0.46 + lean + (r() - 0.5) * 0.2;
      const l = 5.4 + j * 0.7 + r() * 1.2;
      const w = 3.4 + j * 0.18 + r() * 0.5;
      const B = blade(a, [a[0] + Math.cos(q) * l, a[1] + Math.sin(q) * l], w, { tip: 0.22, base: 0.95 });
      shape(ctx, B.pts, ['#dcae2c', '#c99c26', '#e8bf3c'][Math.floor(r() * 3)], 'rgba(70,46,4,0.4)', 0.22);
      const k = r() < 0.22 ? 0.43 : 0.2 + j * 0.044 + r() * 0.1;
      const o = (r() - 0.5) * 0.5;
      shape(ctx, [B.f.at(0, o - w * k), B.f.at(l * 0.5, o - w * k), [...B.f.at(l * (0.8 + r() * 0.12), o * 0.4), 1], B.f.at(l * 0.5, o + w * k), B.f.at(0, o + w * k)], ['#1c1911', '#26211a'][i % 2], null);
    }
    // うなじの くり色の 先が せなかの はじまりに かぶさる
    tufts(ctx, Array.from({ length: 15 }, (_, i) => [...W1(31.4 + (i + r()) * 0.62, -15 + (r() - 0.5) * 1.4 - i * 0.12), 1.6 - i * 0.03 + lean + (r() - 0.5) * 0.4, 3.4 + r() * 2, 0.7]), '#8e4218');
    // むねの きいろい 羽の 先を かたの 前に かぶせる（かたを 1まいの 板に しない）
    for (const [k, col] of [[0, '#d8a41c'], [1, '#e9ba28'], [2, '#c4921a']]) tufts(ctx, Array.from({ length: 11 }, (_, i) => {
      const y = -10.4 + ((i + r()) / 11) * 17;
      return [...W1(30.2 - k * 0.5 + r() * 1.2, y), 1.4 + lean + (r() - 0.5) * 0.5, 2.6 + r() * 2, 0.62];
    }), col);
    // 目: あかい わ。ほそい くらい まぶたで かこむ（わを 大きく 明るく すると ボタンに 見えた）。口の さけめは 目の 下へ
    const eye = W1(24, -26.2);
    shape(ctx, ell(...eye, 2.05, 1.9, 18), '#050505', 'rgba(120,112,104,0.35)', 0.24);
    birdEye(ctx, ...eye, 1.46, { iris: '#b4261a', pupil: 0.54, rim: 'rgba(30,6,4,0.95)' });
    stroke(ctx, WL([[16.4, -24.4], [19.4, -23.9], [21.6, -22.8]]), 'rgba(0,0,0,0.9)', 0.42);
    stroke(ctx, WL([[17, -23.9], [19.4, -23.4], [21.2, -22.4]]), 'rgba(130,124,116,0.4)', 0.26);
  },
};

// ---------- カタカケフウチョウ（はねを ひろげて おどる オス。メスから 見た 正面） ----------
// 有名なのは 正面から 見た すがた: うなじの 長い くろい 羽（かたかけ）が あたまの まわりに ひろがって よこ長の だえん（よこ 1.3 : たて 1）に なり、
// 下の はんぶんに むねの 青い 羽が 三日月に ひろがる。横顔を 見せると「青い ふちの くろい うつわに 入った カラス」に 見えた ので、正面に もどした。
// 顔の 絵に 見えない ように: 青は 1まいずつの 羽を かさねて 作り（ふちの 線は ひかない）、からだを 10度ほど 左へ むけて 左右を そろえず、
// 青い 点の あいだに ほんとうの くちばし、だえんの 下に おなかと 足を 見せる。
// かげは だえん＋おなか＋2本の 足。だえんは うなじの 羽と むねの 羽の さかい（左右の 下）が すこし くぼむ
const CAPE = { x: 0.6, y: -14.6, rx: 41, ry: 31.2 };
const THROAT = [-2, -15.6]; // 青い 羽が ひろがる もと（のど）
// ひかる 青。t = 0（みずいろ）〜 1（むらさきがかった 青）
const SHINE = [[92, 232, 238], [38, 190, 246], [20, 138, 244], [22, 90, 226], [50, 60, 190], [40, 38, 136]];
function blueAt(t, k = 1) {
  const u = Math.min(4.999, Math.max(0, t * 5));
  const i = Math.floor(u);
  return `rgb(${SHINE[i].map((v, q) => Math.round(Math.min(255, (v + (SHINE[i + 1][q] - v) * (u - i)) * k)))})`;
}
// 羽の えだ（ほそい 線）を 1つの パスに まとめて ひく（1本ずつ ひくと おそい）
function barbs(ctx, list, col, w) {
  ctx.beginPath();
  for (const [p, q] of list) {
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'butt';
  ctx.stroke();
}
// だえんの ふち（a = 角度、k = まんなかからの わりあい）
function capeEdge(a, k = 1) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const e = (v) => Math.sign(v) * Math.abs(v) ** 0.95; // ほんの すこし 四角い だえん（コンパスの だえんだと お皿に 見える）
  const dent = 0.016 * Math.exp(-(((s - 0.52) / 0.13) ** 2)); // うなじの 羽と むねの 羽の さかい
  const wob = 0.006 * Math.sin(a * 5 + 1) + 0.004 * Math.sin(a * 11);
  const q = k * (1 - dent + wob);
  return [CAPE.x + e(c) * CAPE.rx * q * (c < 0 ? 0.97 : 1.01), CAPE.y + e(s) * CAPE.ry * q];
}
// 青い 三日月: のどからの 角度 a での うちがわと そとがわの きょり。よこへ ひろく、そりは あさく する（ふかく そると わらった 口に 見える）
const SMILE = [0.05, PI - 0.03]; // 右の 先、左の 先
function smileAt(a) {
  const m = Math.min(1, Math.abs((a - SMILE[0]) / (SMILE[1] - SMILE[0]) - 0.5) * 2); // 0 = まんなか、1 = 先
  const side = 1.015 + 0.045 * Math.cos(a); // むかって 右（てまえ）が すこし 長い
  const wave = 0.5 * Math.sin(a * 7 + 0.6) + 0.35 * Math.sin(a * 17); // 羽の たばごとに すこし 出入りする
  return [(15.4 + 18.6 * m ** 2.2) * side + wave * (1 - m), (30 + 5 * m ** 2.2) * side];
}
function capeFeathers(ctx) {
  const r = seeded(2401);
  const root = [-1, -18]; // うなじ（あたまの うしろ）
  const tips = [[], [], []];
  for (const [ring, n, w, from] of [[1, 83, 6.4, 0.6], [0.968, 52, 6.8, 0.6], [0.9, 39, 7.6, 0.4]]) {
    for (let i = 0; i < n; i++) {
      const j = (i * 7) % n; // となりどうしの 重なりが 一方むきに ならない ように（n は 7の 倍数に しない）
      const a = ((j + (r() - 0.5) * 0.36) / n) * PI * 2;
      if (ring < 0.95 && Math.sin(a) > 0) continue; // 下は 青い 羽に かくれる ので 描かない
      const b = capeEdge(a, ring * (0.976 + r() * 0.03)); // 長さを そろえない（そろえると ホタテの からの ように きざまれる）
      const q = [root[0] + (b[0] - root[0]) * from, root[1] + (b[1] - root[1]) * from];
      const lit = Math.max(0, -Math.cos(a) * 0.45 - Math.sin(a) * 0.85) + r() * 0.12;
      const B = feather(ctx, q, b, w * (0.86 + r() * 0.28), `rgb(${7 + lit * 12},${8 + lit * 14},${12 + lit * 23})`, null, { tip: 0.86, base: 0.2, bend: (r() - 0.5) * 1.6 });
      const [u, v] = [B.up, B.dn];
      tips[ring === 1 ? 2 : lit > 0.5 ? 1 : 0].push([u[3], u[4], B.f.at(B.f.L, 0), v[0], v[1]]);
      if (i % 3 === 0) tips[0].push([B.f.at(B.f.L * 0.35, 0), B.f.at(B.f.L * 0.95, 0)]);
    }
    // 先の まるみと じくだけ、ほんの すこし 青っぽい 線。れつごとに まとめて ひく（つぎの れつの 羽が 上に かさなる）
    tips.forEach((list, k) => {
      ctx.beginPath();
      for (const l of list) trace(ctx, l, false);
      ctx.strokeStyle = `rgba(92,108,148,${[0.17, 0.15, 0.12][k]})`;
      ctx.lineWidth = 0.24;
      ctx.lineCap = 'butt';
      ctx.stroke();
      list.length = 0;
    });
  }
  // ふちの 羽の えだ: ビロードの けば（なめらかな 線で おわると、切りぬいた 紙や クッションに 見える）
  barbs(ctx, Array.from({ length: 380 }, () => {
    const a = r() * PI * 2;
    return [capeEdge(a, 0.965), capeEdge(a + (r() - 0.5) * 0.02, 0.992 + r() * r() * 0.022)];
  }), 'rgba(12,14,22,0.75)', 0.24);
}
// ひかる 青の 羽の れつ: そとの 羽から うちへ かさねる（ねもとの ほうの 羽が 上に のる）
function smileFeathers(ctx) {
  const r = seeded(2405);
  const P = (a, d) => [THROAT[0] + Math.cos(a) * d, THROAT[1] + Math.sin(a) * d];
  const light = [];
  const dark = [];
  const rows = [[1, 59, 2.95], [0.8, 56, 2.85], [0.61, 52, 2.75], [0.43, 47, 2.65], [0.26, 42, 2.5]];
  for (const [t, n, w] of rows) {
    for (let i = 0; i < n; i++) {
      const j = (i * 5) % n;
      const a = SMILE[0] + ((j + 0.5 + (r() - 0.5) * 0.7) / n) * (SMILE[1] - SMILE[0]);
      const [d0, d1] = smileAt(a);
      const c = (a / PI - 0.5) * 2; // −1 = 右の 先、1 = 左の 先
      const m = Math.abs(c);
      // 先の ほうの 羽は 三日月に そって 上へ ねる
      const k = a + Math.sign(c) * 0.75 * m ** 3 + (r() - 0.5) * 0.12;
      const l = (5 + r() * 2.4) * (1 - 0.42 * m ** 5);
      const o = P(a, d0 + (d1 - d0) * t - l * 0.5 * (1 - m ** 3));
      const e = l * (0.5 + (r() - 0.5) * 0.22);
      // ねもとは 三日月の うちがわの ふちまで（先の ほそい ところで うちがわへ はみ出すと、青い かけらが ちる）
      const h = Math.min(l * 0.5, ((d1 - d0) * t + 1) / Math.max(0.4, Math.cos(k - a)));
      const b = [o[0] + Math.cos(k) * e, o[1] + Math.sin(k) * e];
      const q = [o[0] - Math.cos(k) * h, o[1] - Math.sin(k) * h];
      // 光は むかって 左上から。まんなかの 帯が みずいろ、下の ふちと 先へ いくほど むらさきがかる
      // かがみの ように 光を かえす ところは 1つ（まんなかの すこし 左）。ほかは 羽の たばごとに くらく しずむ（どこも 同じ 明るさだと 紙に 見える）
      const clump = Math.sin(a * 9 + t * 5) * Math.sin(a * 4.3 - t * 7 + 1);
      const hot = Math.exp(-(((a - 1.78) / 0.62) ** 2 + ((t - 0.42) / 0.4) ** 2));
      const tone = 0.25 - hot * 0.22 + Math.abs(t - 0.42) * 0.42 + m ** 3 * 0.44 + (t > 0.9 ? 0.07 : 0) - clump * 0.08 + (r() - 0.5) * 0.12;
      const glow = 0.9 + hot * 0.16 + clump * 0.13 - (t > 0.9 ? 0.06 : 0) - m ** 4 * 0.16 + r() * 0.1;
      const B = feather(ctx, q, b, w * (0.85 + r() * 0.3) * (1 - 0.4 * m ** 5), blueAt(r() < 0.1 * hot ? 0 : tone, glow), null, { tip: 0.3, base: 0.8 });
      const L = B.f.L;
      for (const v of [-0.34, 0, 0.34]) (r() < 0.38 + hot * 0.3 ? light : dark).push([B.f.at(L * (0.3 + r() * 0.2), v * w * 0.8), B.f.at(L * (0.84 + r() * 0.12), v * w * (0.6 + r() * 0.3))]);
    }
  }
  barbs(ctx, dark, 'rgba(5,16,86,0.55)', 0.2);
  barbs(ctx, light, 'rgba(190,246,255,0.42)', 0.15);
  // 三日月の 両はしと 下の ふちに、かたかけの くろい 羽の えだが ふぞろいに かかる（先を まるい はしで とめず、くろの 中へ きえる ように）
  barbs(ctx, Array.from({ length: 300 }, (_, i) => {
    const end = i % 3;
    const u = r() * r();
    const a = end ? (end === 1 ? SMILE[0] + u * 0.22 - 0.03 : SMILE[1] - u * 0.22 + 0.03) : SMILE[0] + r() * (SMILE[1] - SMILE[0]);
    const d = end ? smileAt(a)[0] - 2 + r() * 3.4 : smileAt(a)[1] + 1.6 + r() * 1.4;
    const p = P(a, d);
    const g = end ? (a < 1 ? 0.05 : PI - 0.05) + (r() - 0.5) * 0.3 : a + PI + (r() - 0.5) * 0.5;
    const l = end ? 1.2 + r() * 2 : 1 + r() * 2;
    const k = end ? 0.5 : 0;
    return [[p[0] - Math.cos(g) * l * k, p[1] - Math.sin(g) * l * k], [p[0] + Math.cos(g) * l * (1 - k), p[1] + Math.sin(g) * l * (1 - k)]];
  }), 'rgba(6,7,12,0.85)', 0.24);
}
// あたまの 青い 点: 金ぞくの ように ひかる こまかい うろこの 羽が ぎっしり ならんだ だえん。
// （大きい 羽を あつめると 花びらに、まるい 玉に すると ボタンに 見えた）。ふちは まわりの くろい 羽が かぶさって しずむ
function crownSpot(ctx, x, y, side, k, seed) {
  const r = seeded(seed);
  const rot = side * 0.2;
  const pts = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * PI * 2;
    const q = k * (1 + (r() - 0.5) * 0.12);
    const u = Math.cos(a) * 3.7 * q;
    const v = Math.sin(a) * 2.45 * q;
    return [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)];
  });
  shape(ctx, pts, rgrad(ctx, x - 1.1, y - 0.9, 4.8 * k, [blueAt(0), blueAt(0.12), blueAt(0.3), blueAt(0.62, 0.9)]), null);
  const g = -PI / 2 + side * 0.6; // 羽は くちばしの がわから 上と 外へ
  scales(ctx, pts, 1.02, g, 'rgba(6,24,104,0.6)', seed + 1, { w: 0.17, jitter: 0.5 });
  barbs(ctx, Array.from({ length: 26 }, () => {
    const a = r() * PI * 2;
    const d = Math.sqrt(r()) * 1.6;
    const p = [x - 0.7 + Math.cos(a) * d * 1.2, y - 0.5 + Math.sin(a) * d * 0.8];
    return [p, [p[0] + Math.cos(g) * 0.62, p[1] + Math.sin(g) * 0.62]];
  }), 'rgba(214,255,252,0.6)', 0.24);
  barbs(ctx, Array.from({ length: 70 }, () => {
    const a = r() * PI * 2;
    const q = 1.12 - r() * 0.05;
    const e = q - 0.16 - r() * 0.2;
    return [[x + Math.cos(a) * 3.8 * k * q, y + Math.sin(a) * 2.6 * k * q], [x + Math.cos(a + 0.12) * 3.8 * k * e, y + Math.sin(a + 0.12) * 2.6 * k * e]];
  }), 'rgba(6,7,12,0.9)', 0.26);
}
// 四角い しっぽ: 羽を かさねた 1まいの 形（先の まるい 羽を ならべると へらに 見えた）。a = ねもと、b = 先、w0 → w1 = はば
function squareTail(ctx, a, b, w0, w1, seed) {
  const f = frame(a, b);
  const n = 6;
  const r = seeded(seed);
  const end = [];
  // 先は 羽 1まいごとに ほんの すこし まるく、長さも すこし ちがう
  for (let i = 0; i < n; i++) {
    const v = -w1 / 2 + (w1 * i) / n;
    const s = w1 / n;
    const d = r() * 0.4;
    end.push([...f.at(f.L - 0.25 - d, v + 0.02), 1], f.at(f.L - d, v + s * 0.35), f.at(f.L - d, v + s * 0.7));
  }
  const pts = [[...f.at(0, -w0 / 2), 1], ...end, [...f.at(f.L - 1, w1 / 2), 1], [...f.at(0, w0 / 2), 1]];
  shape(ctx, pts, lgrad(ctx, ...f.at(f.L * 0.6, -w1 / 2), ...f.at(f.L * 0.6, w1 / 2), ['#1b2130', '#151823', '#0d0f15', '#0a0b0f']), 'rgba(4,5,9,0.7)', 0.28);
  within(ctx, pts, () => {
    const lines = [[], [], []];
    for (let i = 0; i < n; i++) {
      const line = (q) => [f.at(f.L * 0.08, w0 * (q / n - 0.5)), f.at(f.L, w1 * (q / n - 0.5))];
      if (i) lines[0].push(line(i));
      lines[1].push(line(i + 0.14));
      lines[2].push(line(i + 0.5));
      // 羽の えだ: じくから 先の ほうへ ななめ
      for (let k = 0; k < 16; k++) {
        const t = 0.1 + r() * 0.88;
        const o = (w0 + (w1 - w0) * t) / n;
        const c = o * (i + 0.5 - n / 2);
        const e = r() < 0.5 ? -1 : 1;
        lines[2].push([f.at(f.L * t, c), f.at(f.L * t + 1.3, c + e * o * 0.46)]);
      }
    }
    lines.forEach((list, k) => barbs(ctx, list, ['rgba(0,0,2,0.85)', 'rgba(96,122,182,0.32)', 'rgba(104,122,170,0.2)'][k], [0.4, 0.22, 0.2][k]));
  });
}
// こけの はえた たおれ木。x0 → x1、上の ふち y、太さ h。両はしは ふぞろいに おれた 口
function mossLog(ctx, x0, x1, y, h, seed) {
  const r = seeded(seed);
  const top = (x) => y + Math.sin(x * 0.1 + 1) * 0.5 + Math.sin(x * 0.33) * 0.2;
  const xs = Array.from({ length: 13 }, (_, i) => x0 + 1.6 + ((x1 - x0 - 3.2) * i) / 12);
  const pts = [[x0 + 1, y + h, 1], [x0 + 1.8, y + h * 0.78, 1], [x0 - 1, y + h * 0.6, 1], [x0 + 1, y + h * 0.36, 1], [x0 - 0.4, y + h * 0.1, 1], ...xs.map((x) => [x, top(x)]), [x1 + 0.6, y + h * 0.16, 1], [x1 - 0.8, y + h * 0.36, 1], [x1 + 1.4, y + h * 0.56, 1], [x1 - 0.4, y + h * 0.9, 1], ...xs.slice().reverse().map((x) => [x, top(x) + h + Math.sin(x * 0.19) * 0.4])];
  shape(ctx, pts, lgrad(ctx, 0, y, 0, y + h, ['#b7a283', '#a08a6c', '#7d684f', '#5e4b39']), 'rgba(62,46,30,0.55)', 0.35);
  within(ctx, pts, () => {
    for (let i = 0; i < 34; i++) {
      const x = x0 + r() * (x1 - x0);
      const v = y + h * (0.2 + r() * 0.8);
      const l = 3 + r() * 8;
      stroke(ctx, [[x, v], [x + l * 0.5, v + (r() - 0.5) * 0.8], [x + l, v + (r() - 0.5) * 0.7]], r() < 0.6 ? 'rgba(50,34,20,0.4)' : 'rgba(228,210,180,0.32)', 0.25 + r() * 0.25);
    }
  });
  // こけ: 上の 面を おおう ひくい じゅうたん。あつさと 下への たれかたが ところどころ ちがう（まるい かたまりを ならべると 置いた 玉に 見える）
  const deep = (x) => 1.1 + 0.9 * Math.sin(x * 0.17 + 0.6) + 0.7 * Math.sin(x * 0.41 + 2) + 0.3 * Math.sin(x * 1.3);
  const low = [];
  for (let x = x1 - 1.4; x > x0 + 1; x -= 1.7) low.push([x, top(x) + Math.max(0.35, deep(x) * 1.15) + r() * 0.5]);
  const up = low.map(([x]) => [x, top(x) - 0.35 - Math.max(0, deep(x)) * 0.2]).reverse();
  shape(ctx, [...up, ...low], lgrad(ctx, x0, 0, x1, 0, ['#8c9f55', '#76894a', '#879a52', '#6f8345', '#7f924c']), null);
  // 小さな 葉は つぶで（長い 線を 立てると しばふに 見えた）
  for (const [col, n, dy, q] of [['rgba(80,100,46,0.8)', 130, 0.7, 0.38], ['rgba(154,176,98,0.85)', 130, -0.05, 0.36], ['rgba(192,208,136,0.85)', 60, -0.4, 0.27]]) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = x0 + 1.4 + r() * (x1 - x0 - 3);
      const v = top(x) + dy + r() * Math.max(0.1, deep(x));
      ctx.moveTo(x + q, v);
      ctx.arc(x, v, q * (0.7 + r() * 0.7), 0, PI * 2);
    }
    ctx.fillStyle = col;
    ctx.fill();
  }
}
const DANCE_PARTS = [
  { e: [0.4, 8, 11.6, 16.8] },
  { c: [-4, 12, 6, -6, 20.6, 2.4], k: 5 },
  { c: [4.6, 12, 6, 6.2, 20.8, 2.3], k: 5 },
];
const superbBirdOfParadise = {
  group: 'paradise', level: 3, similar: ['peacock', 'hillMyna', 'frigatebird'],
  box: [-41, -47, 43, 42],
  draw(ctx) {
    mossLog(ctx, -33, 35, 33.6, 7.2, 2410);
    // しっぽ: こしの 羽の 下から 出る。正面からは おなかの うしろに なり、すこし 右を むいた ぶんだけ 右の 下に のぞく
    squareTail(ctx, [5, 13], [14.4, 30.6], 6.4, 9, 2417);
    // あし（正面から。かかとは すこし 外、ゆびは てまえへ ひろがって こけの 上を つかむ）
    for (const [hip, heel, foot, k, s] of [[[5, 15], [7.2, 24.6], [6.8, 33.8], 0.95, 1], [[-5, 15], [-7.2, 24.8], [-6.8, 34.2], 1, -1]]) {
      // ゆびの 下の かげ（こけに のって いる ことを 見せる）
      shape(ctx, ell(foot[0] + 0.5, foot[1] + 1.9, 6.4 * k, 2, 16), 'rgba(28,34,14,0.3)', null);
      shape(ctx, ell(foot[0] + 0.3, foot[1] + 1.6, 4.4 * k, 1.4, 16), 'rgba(24,28,12,0.3)', null);
      bentLeg(ctx, hip, heel, foot, 2.35 * k, '#554b45', 'rgba(22,18,16,0.8)', { rings: 7, line: 'rgba(214,200,184,0.4)' });
      for (const [dx, dy, h] of [[4.6 * s, 1, 0.4 * s], [-4.4 * s, 1.8, -0.4 * s], [2.6 * s, 3.6, 0.2 * s], [-1 * s, 4.2, -0.2 * s]]) toe(ctx, [[foot[0], foot[1] - 0.4], [foot[0] + dx * 0.55 * k, foot[1] + dy * 0.36], [foot[0] + dx * k, foot[1] + dy * k]], 1.65 * k, '#554b45', 'rgba(22,18,16,0.8)', { claw: 1.8 * k, hook: h });
    }
    // おなかと もも（だえんより すこし 明るい くろ）。だえんの すぐ 下は その かげで くらい
    const belly = bodyLine(DANCE_PARTS);
    shape(ctx, belly, lgrad(ctx, -3, 15, 1, 27, ['#050609', '#0c0e14', '#1d212c', '#20242f']), 'rgba(4,5,9,0.7)', 0.3);
    within(ctx, belly, () => furFlow(ctx, belly, 130, 2.4, (x) => PI / 2 - x * 0.03, 'rgba(120,134,170,0.32)', 2403, 0.24));
    for (const [x, y, w, sd] of [[-6.3, 22, 3.4, 2414], [6.4, 22, 3.2, 2415], [0.4, 24.6, 6.4, 2413]]) thighTuft(ctx, x, y, w, PI / 2, 3.4, ['#161922', '#1b1f2a', '#12141b'], null, sd);
    // かたかけ
    const disc0 = Array.from({ length: 48 }, (_, i) => capeEdge((i / 48) * PI * 2, 0.92));
    shape(ctx, disc0, '#07080b', null);
    capeFeathers(ctx);
    within(ctx, disc0, () => {
      // 羽の むきの すじ（うなじから 放射に）と、まんなかへ いくほど 光を すいこむ ビロードの くろ
      furFlow(ctx, disc0, 160, 8.6, (x, y) => Math.atan2(y + 18, x + 1), 'rgba(108,126,174,0.24)', 2404, 0.2, 0.06);
      ctx.fillStyle = rgrad(ctx, -2, -8, 32, ['rgba(3,3,6,0.96)', 'rgba(3,3,6,0.72)', 'rgba(3,3,6,0.25)', 'rgba(3,3,6,0)']);
      ctx.fillRect(-36, -42, 72, 68);
    });
    smileFeathers(ctx);
    // 青の 上の ふちは のどの くろい 羽が うすく かぶさって きえる（はっきりした 線だと かいた 口に 見える）
    const lipAt = (off) => Array.from({ length: 29 }, (_, i) => {
      const a = SMILE[0] + 0.12 + (i / 28) * (SMILE[1] - SMILE[0] - 0.24);
      // 両はしは うすく して、三日月の 先を けずらない
      const d = smileAt(a)[0] - 1.6 + (off + 1.6) * Math.sin((i / 28) * PI) ** 0.6;
      return [THROAT[0] + Math.cos(a) * d, THROAT[1] + Math.sin(a) * d];
    });
    shape(ctx, [...lipAt(-7), ...lipAt(-0.4).reverse()].map((q, i) => (i % 29 === 0 || i % 29 === 28 ? [...q, 1] : q)), '#050609', null);
    for (let k = 0; k < 4; k++) shape(ctx, [...lipAt(-3), ...lipAt(0.2 + k * 0.65).reverse()], 'rgba(5,6,10,0.32)', null);
    const soft = seeded(2412);
    for (const [n, deep, al] of [[230, 3, 0.8], [70, 6.5, 0.5]]) {
      barbs(ctx, Array.from({ length: n }, () => {
        const a = SMILE[0] + 0.1 + soft() * (SMILE[1] - SMILE[0] - 0.2);
        const d = smileAt(a)[0] - 1.6;
        const l = (1.4 + soft() * deep) * (0.35 + 0.65 * Math.sin(((a - SMILE[0]) / (SMILE[1] - SMILE[0])) * PI));
        const g = a + (soft() - 0.5) * 0.05;
        return [[THROAT[0] + Math.cos(a) * d, THROAT[1] + Math.sin(a) * d], [THROAT[0] + Math.cos(g) * (d + l), THROAT[1] + Math.sin(g) * (d + l)]];
      }), `rgba(5,6,10,${al})`, 0.24);
    }
    // のけぞった あたまと のど: くろの 中に、左上からの 光で ほんのり まるく うかぶ（まっくろに ぬると 穴に 見える）
    ctx.fillStyle = rgrad(ctx, -4.4, -17.4, 10.5, ['rgba(62,72,100,0.6)', 'rgba(40,47,68,0.4)', 'rgba(20,24,36,0.2)', 'rgba(8,10,16,0)']);
    ctx.fillRect(-16, -29, 24, 24);
    ctx.fillStyle = rgrad(ctx, -2.8, -8.6, 7.4, ['rgba(48,56,80,0.4)', 'rgba(24,29,42,0.2)', 'rgba(8,10,16,0)']);
    ctx.fillRect(-12, -17, 20, 17);
    const head = [[-11, -20], [-6, -25], [-2, -26], [2.4, -25], [7.4, -20], [10, -13], [8, -7], [3, -4], [-2, -3], [-7, -4], [-12, -7], [-14, -13]];
    furFlow(ctx, head, 120, 1.7, (x, y) => Math.atan2(y + 20, x + 2), 'rgba(132,148,192,0.22)', 2416, 0.2);
    // ほんとうの 目: 点の 下の 小さな くろい つぶ。つやだけで 見つかる くらいに する
    for (const x of [-6.7, 3]) {
      disc(ctx, x, -18.2, 0.8, '#030304', 'rgba(112,124,160,0.24)', 0.16);
      disc(ctx, x - 0.26, -18.5, 0.15, 'rgba(226,234,250,0.8)');
    }
    crownSpot(ctx, -7.8, -23.4, -1, 0.92, 2408);
    crownSpot(ctx, 4.4, -23.6, 1, 0.97, 2409);
    // 上を むいた みじかい くちばし（てまえに むかって のびるので みじかく 見える）
    beak(ctx,
      [[-3.8, -18.4], [-3.4, -21], [-2.7, -24], [-2.2, -26.4, 1], [-1.6, -24], [-0.8, -21], [-0.2, -18.2], [-2, -17.2]],
      null, lgrad(ctx, -4, 0, 0.4, 0, ['#3c4252', '#1c1f27', '#0b0c10']), null, 'rgba(96,108,140,0.4)', { ew: 0.18 });
    stroke(ctx, [[-2.1, -26], [-1.75, -22.6], [-1.6, -19]], 'rgba(2,2,4,0.8)', 0.24);
const br = seeded(2418); // ねもとの 小さな 羽
    barbs(ctx, Array.from({ length: 46 }, () => {
      const v = br() * 2 - 1;
      const p = [-2 + v * 3.6, -15 - br() * 2.6 + Math.abs(v) * 0.4];
      const a = -PI / 2 + v * 0.34;
      const l = 1.4 + br() * 1.8;
      return [p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]];
    }), 'rgba(15,18,27,0.95)', 0.5);
    furFlow(ctx, ell(-2, -17, 4.4, 2.4, 14), 26, 1.8, (x) => -PI / 2 + (x + 2) * 0.1, 'rgba(120,136,176,0.26)', 2419, 0.18);
  },
};

// ---------- カタカケフウチョウ（2まいめ: えだに とまる いつもの すがた。真横・左むき） ----------
// ツグミの ように からだを 立てて とまる。全長 26cm の うち しっぽ 9〜10cm。からだは ほそく あたまは 小さい。くちばしは ほそく、あたまと 同じ くらいの 長さ。
// かたかけは たたむと せなかに ぴったり つく くろい ショール: うなじから すきまなく のび、先が たたんだ つばさに かぶさる（上へ はなすと もう 1まいの つばさに 見えた）。
// むねの 青は ほそい 三角で、下の かどが わきへ とがる。つばさは くろっぽい 茶色
const PERCH_PARTS = [
  { e: [-21.2, -31.9, 6.3, 5.4, 0.2] },
  { c: [-18.8, -29.6, 5.2, -14, -20, 7.5] },
  { e: [-11, -14, 9.2, 11, -0.4] },
  { e: [-0.8, -4, 9.2, 15.4, -0.82] },
  { c: [6, 1, 8.4, 17.4, 11.4, 4.2] },
];
// ほそい えだ: ふしの ところで すこし ふくらみ、はしは おれた 口。まっすぐ 同じ 太さだと けずった 棒に 見える
function twig(ctx, x0, y0, x1, y1, w, seed) {
  const r = seeded(seed);
  const n = 16;
  const up = [];
  const dn = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + Math.sin(t * 7 + 0.5) * 0.4;
    const h = (w / 2) * (1.1 - t * 0.25) * (1 + 0.24 * Math.exp(-(((t - 0.17) / 0.035) ** 2)) + 0.2 * Math.exp(-(((t - 0.68) / 0.03) ** 2)));
    up.push([x, y - h - r() * 0.2]);
    dn.push([x, y + h + r() * 0.3]);
  }
  // 1つ 小さな 枝の あと
  const s = up[3];
  const pts = [[x0 - 0.8, y0 - w * 0.2, 1], ...up.slice(0, 3), [s[0] - 0.7, s[1] - 1.9, 1], [s[0] + 0.5, s[1] - 2.2, 1], [s[0] + 1.2, s[1] + 0.1], ...up.slice(4), [x1 + 1, y1 - w * 0.12, 1], [x1 - 0.5, y1 + w * 0.06, 1], [x1 + 0.6, y1 + w * 0.3, 1], ...dn.slice().reverse(), [x0 + 0.6, y0 + w * 0.12, 1]];
  shape(ctx, pts, lgrad(ctx, 0, (y0 + y1) / 2 - w * 0.6, 0.12 * w, (y0 + y1) / 2 + w * 0.65, ['#bba488', '#9a8063', '#77604a', '#584535']), 'rgba(58,42,28,0.55)', 0.32);
  within(ctx, pts, () => {
    const lines = [[], []];
    for (let i = 0; i < 60; i++) {
      const t = r();
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t + (r() - 0.5) * w * 0.95;
      const l = 1.5 + r() * 6;
      lines[r() < 0.62 ? 0 : 1].push([[x, y], [x + l * 0.5, y + (r() - 0.5) * 0.5], [x + l, y + ((y1 - y0) / (x1 - x0)) * l]]);
    }
    lines.forEach((list, k) => {
      ctx.beginPath();
      for (const l of list) trace(ctx, l, false);
      ctx.strokeStyle = ['rgba(48,32,20,0.42)', 'rgba(236,220,192,0.35)'][k];
      ctx.lineWidth = 0.3;
      ctx.stroke();
    });
    // しっぽが 前を とおる ところの かげ
    stroke(ctx, [[27, y1 - 4], [32.4, y1 + 5]], 'rgba(20,12,8,0.22)', 6);
    stroke(ctx, [[27.6, y1 - 4], [33, y1 + 5]], 'rgba(20,12,8,0.22)', 4);
  });
}
const superbPerched = {
  box: [-39, -38, 39, 34],
  draw(ctx) {
    const body = bodyLine(PERCH_PARTS);
    twig(ctx, -37, 30, 37.4, 27.6, 3.9, 2420);
    // むこうの あし → しっぽ → てまえの あし
    const legs = [[[9, 8], [10.6, 17.8], [7, 26.7], 0.94, '#4c433d'], [[2.4, 6], [3.6, 17.4], [-1.4, 27.2], 1, '#5c524a']];
    const foot1 = ([hip, heel, foot, k, col]) => {
      shape(ctx, ell(foot[0] - 0.8, foot[1] + 1.3, 5.6 * k, 1.3, 16), 'rgba(24,14,8,0.34)', null);
      bentLeg(ctx, hip, heel, foot, 2.35 * k, col, 'rgba(24,20,18,0.8)', { rings: 7, line: 'rgba(214,200,184,0.36)' });
      // もも: あしの まわりを つつむ みじかい 羽（長い 羽を さげると やぶれた ズボンに 見えた）
      thigh(ctx, [hip[0] - 0.4, hip[1] - 1], [heel[0] - 0.35, heel[1] - 1.7], 9 * k, 3.6 * k, k < 1 ? '14,15,21' : '17,19,26', 'rgba(3,4,7,0.55)', 2430 + k * 100, { fade: k === 1, from: [0.62, 0.62], hair: 'rgba(118,132,170,0.3)', ew: 0.3 });
      for (const [dx, dy, h] of [[4.2, 2.2, 0.5], [-2.6, 3.2, -0.5], [-4.6, 2.8, -0.6], [-6, 1.8, -0.7]]) toe(ctx, [[foot[0], foot[1]], [foot[0] + dx * 0.6 * k, foot[1] - 0.1], [foot[0] + dx * k, foot[1] + dy * k]], 1.6 * k, col, 'rgba(24,20,18,0.8)', { claw: 2 * k, hook: h });
    };
    foot1(legs[0]);
    squareTail(ctx, [15.6, 8.6], [35, 32], 6, 7, 2433);
    beak(ctx,
      [[-25.6, -33.4], [-28.6, -33.2], [-32, -32.6], [-35.2, -31.6], [-37.6, -29.7, 1], [-34.6, -30.7], [-30.4, -31.3], [-25.6, -31.3]],
      [[-25.6, -31.5], [-30.4, -31.4], [-34, -30.9], [-36.2, -30.2, 1], [-33.4, -30.3], [-30, -30.4], [-25.6, -30.2]],
      '#191a20', '#24262d', 'rgba(3,3,5,0.8)', { ew: 0.25 });
    stroke(ctx, [[-28.4, -32.6], [-31.6, -32.1], [-34.6, -31.1]], 'rgba(168,178,204,0.42)', 0.42);
    shape(ctx, body, lgrad(ctx, -16, -16, 8, 10, ['#161923', '#0d0e13', '#13151c']), null);
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.05 });
    within(ctx, body, () => furFlow(ctx, body, 260, 2.2, (x, y) => (y < -26 ? 0.75 : 0.95), 'rgba(116,128,168,0.26)', 2421, 0.22));
    shape(ctx, body, null, 'rgba(5,6,10,0.8)', 0.3);
    foot1(legs[1]);
    perchedShield(ctx, body);
    foldedWing(ctx, [-7.4, -9], [25.4, 16.4], 11, {
      prim: '#241f1d', primFringe: 'rgba(150,126,106,0.5)',
      sec: '#26211f', secFringe: 'rgba(150,126,106,0.42)',
      tert: '#292422', tertFringe: 'rgba(146,124,108,0.36)',
      great: '#231f1e', greatFringe: 'rgba(140,122,108,0.34)',
      median: '#1f1c1d', medianFringe: 'rgba(130,116,108,0.3)',
      lesser: '#19181b', lesserLine: 'rgba(140,126,118,0.24)',
      edge: 'rgba(0,0,2,0.6)',
    }, { nPrim: 5, nSec: 5, primProj: 0.26, seed: 2424 });
    // あたまの 上の ひかる 青: 頭の まるみに そった こまかい 羽。前と うしろと 目の がわは くろい 羽が かかって きえる（はっきり 切ると ぼうしに 見えた）
    const cap = [[-26.8, -33.6], [-25, -36.2], [-21.2, -38], [-17, -36.4], [-13.8, -32.6], [-16.6, -32.8], [-21, -34.6], [-24.2, -34.2]];
    const flow = (x) => -0.35 + Math.max(0, x + 27) * 0.1; // ひたいから うなじへ、頭の まるみに そって
    within(ctx, body, () => {
      const r = seeded(2423);
      tiles(ctx, cap, 1.15, flow, (x, y) => blueAt(0.1 + Math.abs(x + 22) * 0.055 + Math.max(0, y + 35.4) * 0.08 + (r() - 0.5) * 0.18, 1.04 - Math.max(0, x + 19) * 0.09), 'rgba(6,30,96,0.4)', 2428, { w: 0.16, long: 1.6, jitter: 0.6 });
      const soft = [[], []];
      for (let i = 0; i < 230; i++) {
        const t = r();
        const x = -27.6 + t * 15;
        const low = -34.2 + Math.max(0, x + 24) ** 2 * 0.013; // 青の 下の ふち
        const back = r() < 0.3;
        const p = back ? [-17.4 + r() * 4.6, -37 + r() * 5] : [x, low + 1.3 - r() * r() * 1.7];
        const a = flow(p[0]) + (r() - 0.5) * 0.3;
        const l = 0.9 + r() * 1.5;
        soft[0].push([p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]]);
      }
      for (let i = 0; i < 26; i++) {
        const x = -25 + r() * 5.4;
        const y = -36.6 + r() * 1.8 + Math.abs(x + 21) * 0.24;
        soft[1].push([[x, y], [x + 0.8, y + 0.8 * Math.sin(flow(x))]]);
      }
      soft.forEach((list, k) => barbs(ctx, list, ['rgba(13,15,21,0.92)', 'rgba(204,252,255,0.55)'][k], [0.3, 0.2][k]));
    });
    foldedCape(ctx);
    // くちばしの ねもとに かかる 小さな 羽と、口の 合わせめ
const br = seeded(2426);
    barbs(ctx, Array.from({ length: 60 }, () => {
      const v = br();
      const p = [-24 - br() * 1.8, -33.1 + v * 3];
      const a = 3.02 + (br() - 0.5) * 0.24;
      const l = 1 + br() * (2.4 - Math.abs(v - 0.4) * 1.6);
      return [p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]];
    }), 'rgba(21,24,33,0.95)', 0.34);
    stroke(ctx, [[-28, -31.3], [-26.2, -31.2], [-24.8, -30.7]], 'rgba(2,2,4,0.7)', 0.24);
    birdEye(ctx, -22.9, -32, 1.15, { iris: '#1c1210', rim: 'rgba(128,140,172,0.45)' });
  },
};
// たたんだ むねの 青: のどの 下から むねの 前を とおり、下の かどが わき（つばさの 下）へ とがる ほそい 三角。羽は のどから ながれる。
// むねは まるいので、左上の 光を うける 帯だけ 明るく、おなかの ふちと かたかけの 下へ くらく まわりこむ（どこも 同じ 明るさだと はった 板に 見える）
function perchedShield(ctx, body) {
  const r = seeded(2425);
  const front = resample([[-21.4, -23.4], [-21, -18], [-19.6, -12.4], [-15.4, -6.8], [-9.6, -1.8], [-3.4, 2.8], [2.4, 6.6]], 26);
  const back = resample([[-15.8, -24.6], [-12.6, -19.6], [-10, -14], [-7.4, -8.4], [-4, -2.8], [-0.6, 2], [2.8, 6.4]], 26);
  const fine = [[], []];
  within(ctx, body, () => {
    shape(ctx, [...front, ...back.slice().reverse()].map((q, i) => (i % 26 === 0 || i % 26 === 25 ? [...q, 1] : q)), lgrad(ctx, -20, -24, 2, 6, ['#0f1a3c', '#123a94', '#14206a']), null); // 羽の すきまの 下地
    for (let i = 25; i >= 0; i--) {
      for (const v of [0.02, 0.84, 0.28, 0.56, 1].slice(0, i > 22 ? 3 : 5)) {
        const x = front[i][0] + (back[i][0] - front[i][0]) * v + (r() - 0.5);
        const y = front[i][1] + (back[i][1] - front[i][1]) * v + (r() - 0.5);
        const g = i / 25;
        const a = 1.5 - g * 0.74 - v * 0.24 + (v - 0.4) * g * 0.3 + (r() - 0.5) * 0.2;
        const l = 4 + g * 1.8 + r() * 1.2;
        const turn = Math.abs(v - 0.36) ** 1.6; // まるみ: 帯の まんなかから はなれるほど くらい
        const hot = Math.exp(-(((g - 0.3) / 0.24) ** 2) - ((v - 0.34) / 0.3) ** 2);
        const tone = 0.26 + g * 0.42 + turn * 0.5 - hot * 0.22 + (r() - 0.5) * 0.16;
        const B = feather(ctx, [x - Math.cos(a) * l * 0.6, y - Math.sin(a) * l * 0.6], [x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.4], (2.5 - g * 0.7) * (i > 22 ? 0.7 : 1), blueAt(tone, 1 + hot * 0.12 - turn * 0.75 - g * 0.1), null, { tip: 0.34, base: 0.8 });
        for (const u of [-0.7, 0, 0.7]) fine[r() < 0.6 - hot * 0.25 ? 0 : 1].push([B.f.at(l * 0.4, u), B.f.at(l * 0.94, u * 0.8)]);
      }
    }
    barbs(ctx, fine[0], 'rgba(5,16,86,0.5)', 0.18);
    barbs(ctx, fine[1], 'rgba(196,248,255,0.34)', 0.18);
    // のどと かた、おなかの くろい 羽を 青の ふちへ かぶせる（はじまりを そろえると まっすぐな 切り口に 見える）
    const over = Array.from({ length: 250 }, () => {
      const v = r();
      const l = 1.6 + r() * r() * 6;
      const p = [-23.4 + v * 9.4, -29.4 - v * 1.4 + r() * 4.4];
      return [p, [p[0] + (0.06 + v * 0.36) * l, p[1] + l]];
    });
    for (let i = 0; i < 34; i++) {
      const k = 8 + Math.floor(r() * 15);
      const a = 1.35 - (k / 25) * 0.7 + (r() - 0.5) * 0.3;
      const l = 1 + r() * 1.8;
      const o = [front[k][0] - 0.4 + r() * 0.7, front[k][1] + 0.2 - r() * 0.5];
      over.push([o, [o[0] + Math.cos(a) * l, o[1] + Math.sin(a) * l]]);
    }
    barbs(ctx, over, 'rgba(19,22,31,0.9)', 0.24);
  });
}
// せなかに たたんだ かたかけ: ひろげた ときと 同じ 長い 羽が、うなじから せなかへ ねる。せなかがわの 羽が いちばん 長く、くびの よこの 羽は みじかい
// （どれも 同じ 長さに そろえると、もう 1まいの つばさに 見えた）。上の ふちは せなかの りんかくと 同じ、先だけ すこし うく
function foldedCape(ctx) {
  const r = seeded(2427);
  const root = resample([[-17.8, -34.6], [-16.6, -31.6], [-18, -28]], 12); // うなじ
  const hem = resample([[19.8, 4.6], [15, 3.8], [9.4, 1], [3.2, -2.4], [-2.6, -6.8], [-7.4, -11.8], [-11, -17], [-13.8, -22]], 30); // すそ（せなかがわ → くびの よこ）
  const at = (v, t) => {
    const a = root[Math.min(11, Math.round(v * 11))];
    const b = hem[Math.min(29, Math.round(v * 29))];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // せなかの まるみに そって ふくらむ
    const bow = Math.sin(t * PI) * L * 0.03 * (1 - v * 1.5);
    return [a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / L) * bow, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / L) * bow];
  };
  const edgeAt = (n) => Array.from({ length: n }, (_, i) => at(i / (n - 1), 0.97));
  // つばさに おちる かげ（かたかけが つばさの 上に のって いる ことを 見せる）
  for (let k = 0; k < 4; k++) stroke(ctx, edgeAt(16).slice(1).map(([x, y]) => [x - 0.3, y + 0.8]), 'rgba(0,0,0,0.22)', 3.6 - k * 0.8);
  for (const [t1, n] of [[1, 23], [0.88, 17], [0.74, 14], [0.57, 13], [0.38, 11]]) {
    for (let i = 0; i < n; i++) {
      const v = ((i * 5) % n) / (n - 1);
      const e = t1 * (0.93 + r() * 0.1); // 先を そろえない（だんだんに ずれた やわらかい すそに する）
      const f0 = Math.max(0, e - 0.6);
      const pts = [0, 0.35, 0.7, 0.9, 1].map((u) => at(v, f0 + (e - f0) * u));
      const w = 3.1 + r() * 0.9;
      const lit = 1 - v;
      shape(ctx, ribbon(pts, [w * 0.6, w, w, w * 0.84, w * 0.3], { n: 12 }), `rgb(${10 + lit * 5},${11 + lit * 6},${16 + lit * 13})`, null);
      const K = frame(pts[3], pts[4]);
      if (t1 < 1 || v > 0.07) stroke(ctx, [K.at(-0.2, -w * 0.38), K.at(K.L * 0.7, -w * 0.24), K.at(K.L + 0.3, 0), K.at(K.L * 0.7, w * 0.24), K.at(-0.2, w * 0.38)], `rgba(100,118,168,${t1 === 1 ? 0.38 : 0.15})`, 0.22);
      if (i % 2) stroke(ctx, pts.slice(1, 4), 'rgba(104,122,172,0.2)', 0.2);
    }
  }
  // 羽の えだ: すその けばと、せなかの うえに あたる 青むらさきの つや
  for (const [n, col, w, lo, hi, len] of [[260, 'rgba(12,14,21,0.8)', 0.24, 0.93, 0.05, 0.03], [150, 'rgba(98,114,176,0.2)', 0.2, 0.12, 0.8, 0.04]]) barbs(ctx, Array.from({ length: n }, () => {
    const v = hi > 0.5 ? r() * r() * 0.8 : 0.1 + r() * 0.9;
    const t = lo + r() * hi;
    return [at(v, t), at(Math.min(1, Math.max(0, v + (r() - 0.5) * 0.08)), t + len * (0.6 + r() * 0.8))];
  }), col, w);
  // うなじの みじかい 羽を ねもとに かぶせる（かたかけが うなじから はえて いる ように、はじまりの 線を 見せない）
  barbs(ctx, Array.from({ length: 110 }, () => {
    const v = r();
    const a = at(v, 0);
    const b = at(v, 0.24 + r() * 0.14);
    const p = [a[0] + 0.8 - r() * r() * 4.4, a[1] - 0.2 + r() * 2];
    return [p, [p[0] + (b[0] - a[0]) * 0.4, p[1] + (b[1] - a[1]) * 0.4]];
  }), 'rgba(13,14,20,0.9)', 0.46);
  furFlow(ctx, [[-19.6, -34], [-15, -34.6], [-9, -28], [-10, -22], [-16, -24]], 34, 2.4, 0.95, 'rgba(116,132,174,0.26)', 2432, 0.22);
}

export const SPECIES = { nuthatch, lyrebird, magpie, weaverBird, superbBirdOfParadise };
export const MARK_POINTS = {
  nuthatch: [[-17.4, 9.6], [-7, -2], [-4, 15, 1], [12, -5.4, 1]],
  lyrebird: [[72, -67.4, 1], [-14, -39], [-8, 12], [0.6, 42]],
  magpie: [[-16, 51], [50, 12, 1], [2, -8, 1], [-28, 1]],
  weaverBird: [[-34, -24], [38, -24, 1], [27.6, 4, -1], [45.4, -1, 1]],
  superbBirdOfParadise: [[22, -35, 1], [13, 6, 1], [5.2, -23.6, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
lyrebird.alt = { ...lyrebirdWalk, marks: [[0, 108, -15], [2, -8, 12], [3, -3.6, 40]] };
magpie.alt = { ...magpieWalk, marks: [[1, 60, -6], [2, -5, 17.5], [3, -24, 1]] };
superbBirdOfParadise.alt = { ...superbPerched, marks: [[1, -13.4, -9.6]] };
