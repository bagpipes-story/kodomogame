// catalog/dino10.js — きょうりゅうの ずかん画（v0.44.0）: つのりゅう 2種・よろいりゅう 3種。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が ぜんぶの ファイルを 1つに まとめる。
// 組み方は トリケラトプス（dino4.js）・アンキロサウルス（dino5.js）と 同じ: からだは blob の ひとつづきの りんかく、あしは ikLeg、
// むこうがわの あしは 先に こい 色。よろいの 3種は「なにが いちばん 目立つか」を 1つずつ 決めて、かげだけで 分かれる ように した
// （ガストニア＝よこに ならぶ 三角の とげ、ボレアロペルタ＝かたの 大きな とげ 1つい、スケリドサウルス＝ほそい からだと 小さな よろいの 列）。
// 骨格の 図や 写真は 見る ことが できず、比率と つのの むきは 文の 資料（論文の 要旨・博物館と 百科事典の 説明）だけで 確かめた。
// 色は 化石から わからない ので、おちついた 色の 中から ほかの 種類と かさならない 色を えらんだ（ボレアロペルタの あかちゃ色だけは 研究に もとづく）

import {
  PI, ell, shape, stroke, within, vgrad, lgrad, rgrad, seeded, volume, blob, chain, bbox, resample, snake,
} from '../draw.js';
import { G, groundShadow, baseFill, bulge, ikLeg, pebbles, dinoEye, mv } from './dino.js';

// ====================== 部品（この ファイルだけ） ======================

// 足の うらを たいらに する（blob の けずる 部品）と、まるい 足
const FLAT = { p: [[-140, G], [140, G], [140, 80], [-140, 80]], cut: true, k: 0.6 };
const padFoot = (J, rx, ry, dx = -0.8) => ({ e: [J[3][0] + dx, G - ry, rx, ry], k: 2.4 });

// 表（[x, 値] の ならび）から x の ところの 値（あいだは まっすぐ つなぐ）
function look(tab, x) {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    const [x1, v1] = tab[i];
    if (x > x1) continue;
    const [x0, v0] = tab[i - 1];
    return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0);
  }
  return tab[tab.length - 1][1];
}

// からだの りんかくの 上の ふち（dino5.js の topAt を うつした）。いたや とげを せなかの ふちに のせる ため
function topAt(pts, x) {
  let y = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    if ((x0 - x) * (x1 - x) > 0 || x0 === x1) continue;
    const yy = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    if (yy < y) y = yy;
  }
  return y === Infinity ? 0 : y;
}

// 足の 前の まるい つめ（dino5.js の nails を うつした）
function nails(ctx, J, n, w, fill, dx = -0.8) {
  const x0 = J[3][0] + dx - (n * w) / 2 - w * 0.9;
  for (let k = 0; k < n; k++) {
    const x = x0 + k * w * 0.95;
    shape(ctx, [[x, G], [x + w * 0.08, G - w * 0.62], [x + w * 0.5, G - w * 0.86], [x + w * 0.9, G - w * 0.62], [x + w, G]], fill, 'rgba(26,22,14,0.7)', 0.4);
  }
}

// こまかい うろこ。1つぶずつ ぬらず 1つの パスに まとめるので、数百つぶでも 重く ならない。上に 光、下に かげの 2かいだけ ぬる
function fineScales(ctx, pts, seed, n, r, light, dark) {
  const [x0, y0, x1, y1] = bbox(pts);
  within(ctx, pts, () => {
    for (const [col, d] of [[dark, 0.3], [light, -0.2]]) {
      const rnd = seeded(seed);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = x0 + rnd() * (x1 - x0) + d * r;
        const y = y0 + rnd() * (y1 - y0) + d * r;
        const rr = r * (0.55 + rnd() * 0.8);
        ctx.moveTo(x + rr, y);
        ctx.arc(x, y, rr, 0, PI * 2);
      }
      ctx.fillStyle = col;
      ctx.fill();
    }
  });
}

// つのの ぬり。つけねの 色が すきとおる（rgba(…,0)）ときは、つけねの すぐ 先で もう すきとおらなく する
// （ゆっくり ぼかすと、からだの りんかくの 線が つのの むこうに すけて 見えた）
// p = つけね、q = 先、w = つけねの 太さ、next = つけねの つぎの 点（まがった つのは ここから むきを 出す）
function hornFill(ctx, p, q, tones, w = 0, next = q, soft = 0.17) {
  if (!tones[0].endsWith(',0)')) return lgrad(ctx, ...p, ...q, tones);
  const l = Math.hypot(next[0] - p[0], next[1] - p[1]) || 1;
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  // つけねの すこし うしろを 中心に、きょりで 色を かえる（まっすぐな ぼかしだと、まがって もどる つのの ねもとに たての すじが 出た）
  const [cx, cy] = [p[0] - ((next[0] - p[0]) / l) * w, p[1] - ((next[1] - p[1]) / l) * w];
  const r1 = L + w;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r1);
  const r0 = Math.min(0.6, (w * 1.14) / r1);
  g.addColorStop(0, tones[0]);
  g.addColorStop(r0, tones[0]);
  g.addColorStop(r0 + (1 - r0) * soft, tones[1]);
  g.addColorStop(0.88, tones[2]);
  g.addColorStop(1, tones[2]);
  return g;
}

// 点が 形の 中に あるか（つのが からだの ふちから 出る ところを さがす ため）
function insideOf(pts, [x, y]) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[j];
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) hit = !hit;
  }
  return hit;
}

// まがった つの・とげ。spine = つけね → 先の 芯、ws = 太さ。つけねは からだの 色から はじめ、つけねの 線は 引かない（ささった ように 見せない）。
// tones = [つけね, まんなか, 先]。rings = つけねの まわりの こまかい みぞの 数、bare = つけねで ふちの 線を 出さない 点の 数、cap = つけねも まるく とじる（まえがみの とげ）、
// from = からだの りんかく。わたすと ふちの 線を からだから 出た ところで はじめる（線の ない ぬりだけが 白い ところへ はみ出すと、えのぐが こぼれた ように 見えた）、soft = つけねの ぼかしの 長さ（from の ときは 絵の 長さ、ない ときは わりあい）
function horn(ctx, spine, ws, tones, edge, { rings = 0, n = 20, ew = 0.5, light = 0.4, bare = 2, cap = false, from = null, soft = 0.17 } = {}) {
  const c = resample(spine, n);
  const L = [];
  const R = [];
  for (let i = 0; i < n - 1; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / l;
    const ny = -(b[0] - a[0]) / l;
    const f = (i / (n - 1)) * (ws.length - 1);
    const k = Math.min(ws.length - 2, Math.floor(f));
    const w = (ws[k] + (ws[k + 1] - ws[k]) * (f - k)) / 2;
    L.push([c[i][0] + nx * w, c[i][1] + ny * w]);
    R.push([c[i][0] - nx * w, c[i][1] - ny * w]);
  }
  const pts = [...L, [...c[n - 1], 1], ...R.slice().reverse()];
  if (cap) {
    const l = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) || 1;
    const [ux, uy] = [(c[1][0] - c[0][0]) / l, (c[1][1] - c[0][1]) / l];
    for (const a of [0.55, 0, -0.55]) pts.push([c[0][0] - (ux * Math.cos(a * 1.6) + uy * Math.sin(a * 1.6)) * ws[0] * 0.46, c[0][1] - (uy * Math.cos(a * 1.6) - ux * Math.sin(a * 1.6)) * ws[0] * 0.46]);
  }
  const first = (side) => (from ? Math.max(1, side.findIndex((p) => !insideOf(from, p)) - 1) : 0);
  // out = 先に からだから 出る がわの 点。ふちの 線は 両がわとも ここから、色は ここで ちょうど こく なる（ずれると、線の ない かどが 帯の ように 見えた）
  const out = Math.min(first(L), first(R));
  let fill = null;
  if (from) {
    // つけねの むきに まっすぐ ぼかす（まるく ぼかすと、つけねの 左右の かどだけ 色が のこった）
    const l = Math.hypot(c[2][0] - c[0][0], c[2][1] - c[0][1]);
    const [ux, uy] = [(c[2][0] - c[0][0]) / l, (c[2][1] - c[0][1]) / l];
    const along = (p) => (p[0] - c[0][0]) * ux + (p[1] - c[0][1]) * uy;
    const far = along(c[n - 1]);
    const d = along(c[out]);
    fill = ctx.createLinearGradient(...c[0], c[0][0] + ux * far, c[0][1] + uy * far);
    for (const [q, k] of [[Math.max(0, d - soft), 0], [d, 1], [far * 0.9, 2]]) fill.addColorStop(q / far, tones[k]);
  }
  shape(ctx, pts, fill ?? hornFill(ctx, c[0], c[n - 1], tones, ws[0], c[2], soft), null);
  // 光は 上がわ: 左右の ふちの どちらが 上かを 見て、上に 光・下に かげ
  const up = L[n >> 1][1] + L[n >> 1][0] * 0.3 < R[n >> 1][1] + R[n >> 1][0] * 0.3 ? L : R;
  const lo = up === L ? R : L;
  // からだの 中に ある あいだは かげ・光・みぞも 出さない（すきとおる つけねの 上に のこって、帯を まいた ように 見えた）
  within(ctx, pts, () => {
    stroke(ctx, lo.slice(Math.max(5, out + 1)), 'rgba(40,26,14,0.26)', ws[0] * 0.5);
    stroke(ctx, up.map(([x, y], i) => [x * 0.68 + c[i][0] * 0.32, y * 0.68 + c[i][1] * 0.32]).slice(Math.max(bare + 1, 3, out)), `rgba(255,252,238,${light})`, ws[0] * 0.16);
    for (let k = 1; k <= rings; k++) {
      const i = Math.round((k / rings) * n * 0.42) + out;
      const m = [(L[i][0] + R[i][0]) / 2 + (c[i + 1][0] - c[i][0]) * 0.5, (L[i][1] + R[i][1]) / 2 + (c[i + 1][1] - c[i][1]) * 0.5];
      stroke(ctx, [L[i], m, R[i]], 'rgba(60,42,24,0.28)', 0.35);
    }
  });
  if (cap) shape(ctx, pts, null, edge, ew);
  else if (from) stroke(ctx, pts.slice(out, pts.length - out), edge, ew);
  else stroke(ctx, pts.slice(bare, -bare), edge, ew);
  return pts;
}

// りんかくの うち、ok(点) が なりたつ ところだけに ふちの 線を 引く（ほかの 部分に つづく ところは 線を 出さない）
function openLines(ctx, pts, ok, color, w) {
  const start = pts.findIndex((p, i) => ok(p) && !ok(pts[(i - 1 + pts.length) % pts.length]));
  if (start < 0) return;
  let run = [];
  for (let i = 0; i <= pts.length; i++) {
    const p = pts[(start + i) % pts.length];
    if (i < pts.length && ok(p)) run.push(p);
    else {
      if (run.length > 1) stroke(ctx, run, color, w);
      run = [];
    }
  }
}

// よろいの いた（まるみの ある 三角の ような いた。まんなかに すじの やま）。1つずつ 形を すこし かえる（同じ まるを ならべると ボタンや ビーズに 見える）。
// 上の はんぶんを あかるく、下の はんぶんを くらく して、すじの 高さを 出す。rnd = seeded の 乱数
function scute(ctx, x, y, rx, ry, rot, tone, rnd) {
  const n = 9;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + (rnd() - 0.5) * 0.3;
    const k = 0.88 + rnd() * 0.24;
    const px = Math.cos(a) * rx * k;
    const py = Math.sin(a) * ry * k;
    pts.push([x + px * c - py * s, y + px * s + py * c]);
  }
  const P = (u, v) => [x + rx * u * c - ry * v * s, y + rx * u * s + ry * v * c];
  const peak = 0.12 + rnd() * 0.3; // やまの いちばん 高い ところは すこし うしろ
  shape(ctx, pts.map(([a, b]) => [a + rx * 0.1, b + ry * 0.24]), 'rgba(20,14,6,0.3)', null);
  shape(ctx, pts, tone.base, null);
  shape(ctx, [P(-0.86, 0.06), P(peak, 0.02), P(0.88, 0.04), P(0.6, 0.7), P(0, 0.9), P(-0.6, 0.66)], tone.low, null);
  shape(ctx, [P(-0.8, -0.04), P(-0.45, -0.62), P(peak, -0.72), P(peak + 0.1, -0.02)], tone.high, null);
  shape(ctx, pts, null, tone.edge, Math.min(0.35, ry * 0.24));
}

// つのの さやの くちばし（よろいりゅう 用）: かおの 先 3 くらいだけを つのの 茶色に して、うしろの ふちは ぼかす
// （はなさき ぜんぶを こい 色で ぬると、犬や クマの 黒い はなに 見えた）。x0 = はなさきの x、y = くちばしの まんなかの 高さ
function hornBeak(ctx, outline, x0, y, w, tone) {
  const f = (a) => `rgba(${tone},${a})`;
  within(ctx, outline, () => {
    ctx.fillStyle = lgrad(ctx, x0, y, x0 + w * 1.5, y - w * 0.5, [f(0.92), f(0.8), f(0.3), f(0)]);
    ctx.fillRect(x0 - 1, y - 8, w * 1.8 + 1, 16);
    stroke(ctx, [[x0 + w * 0.7, y - w * 0.95], [x0 + w * 0.3, y - w * 0.3], [x0 + w * 0.22, y + w * 0.3]], 'rgba(255,244,220,0.34)', 0.5);
  });
}

// 4本あしの からだを ぬる（dino5.js の paintQuad を もとに、かた・ももの まるみと こまかい うろこを 足した）。
// Q = { body, far, nearF, nearH }。o.muscle = [[x, y, r], …] まえ・うしろに かげを つけて ふくらませる ところ
function paintQuad(ctx, Q, o, inside = null) {
  for (const lg of blob(Q.far, { all: true })) {
    shape(ctx, lg, vgrad(ctx, 0, G, o.far), o.edge, 0.5);
    within(ctx, lg, () => stroke(ctx, lg.map(([x, y]) => [x + 2, y]), 'rgba(20,14,8,0.2)', 3));
  }
  for (const [J, n, w] of [[Q.farF, 3, o.nailW * 0.9], [Q.farH, 3, o.nailW]]) nails(ctx, J, n, w, o.farNail);
  if (o.behind) o.behind();
  const body = blob(Q.body);
  baseFill(ctx, body, o.skin);
  const rgb = o.shade ?? '30,22,12';
  within(ctx, body, () => {
    const [y0, y1, bel] = o.belly;
    ctx.fillStyle = vgrad(ctx, y0, y1, [`rgba(${bel},0)`, `rgba(${bel},0.5)`, `rgba(${bel},0)`]);
    ctx.fillRect(-140, y0, 280, y1 - y0);
    if (o.under) o.under(body);
    // かた・ももの うしろの かげ → 上の 光（まるく ふくらんで 見える）
    for (const [x, y, r] of o.muscle) {
      ctx.fillStyle = rgrad(ctx, x + r * 0.5, y + r * 0.35, r * 1.25, [`rgba(${rgb},0.26)`, `rgba(${rgb},0.16)`, `rgba(${rgb},0)`]);
      ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
      bulge(ctx, x - r * 0.18, y - r * 0.3, r, o.glow ?? 'rgba(255,250,232,0.24)');
    }
    const [dx, dy, dr] = o.dark;
    ctx.fillStyle = rgrad(ctx, dx, dy, dr, [`rgba(${rgb},0.28)`, `rgba(${rgb},0)`]);
    ctx.fillRect(dx - dr, dy - dr, dr * 2, dr * 2);
    for (const J of [Q.nearF, Q.nearH]) {
      for (const [x, y, r] of [J[2], J[3]]) {
        stroke(ctx, [[x - r * 0.8, y - 1.8], [x, y - 0.8], [x + r * 0.8, y - 2]], `rgba(${rgb},0.34)`, 0.5);
        stroke(ctx, [[x - r * 0.6, y + 0.6], [x + 0.2, y + 1.4], [x + r * 0.6, y + 0.4]], `rgba(${rgb},0.3)`, 0.4);
      }
    }
    if (inside) inside(body);
  });
  fineScales(ctx, body, o.seed + 1, o.fine ?? 900, 0.42, 'rgba(255,248,228,0.13)', `rgba(${rgb},0.16)`);
  pebbles(ctx, body, o.seed, { dens: o.dens ?? 40, r: o.pr ?? 0.75, dark: `rgba(${rgb},0.26)` });
  volume(ctx, body, { dark: 0.17, wide: 4, light: 0.08 });
  shape(ctx, body, null, o.edge, 0.6);
  nails(ctx, Q.nearF, 3, o.nailW * 0.95, o.nail);
  nails(ctx, Q.nearH, 3, o.nailW * 1.06, o.nail);
  return body;
}

// せなかの ふぞろいな まだら（よこに ながい だえん。上の ふちに そって おく）
function backBlotches(ctx, body, seed, n, x0, x1, spread, color, size = 1) {
  const r = seeded(seed);
  const done = [];
  for (let k = 0; k < n; k++) {
    const x = x0 + r() * (x1 - x0);
    const y = topAt(body, x) + 1 + r() * spread;
    const [rx, ry, a] = [(2 + r() * 3.6) * size, (1 + r() * 1.5) * size, (r() - 0.5) * 0.6];
    // 3つ かさなると 黒い しみに 見えた ので、かさなりは 2つまで
    if (done.filter(([u, v, p, q]) => Math.abs(u - x) < (p + rx) * 0.8 && Math.abs(v - y) < (q + ry) * 0.8).length > 1) continue;
    done.push([x, y, rx, ry]);
    shape(ctx, ell(x, y, rx, ry, 10, a), color, null);
  }
}

// ---------- ペンタケラトプス（真横・左むき・あるく すがた） ----------
// もと: トリケラトプス（同じ ケラトプス科）。資料の 数字（全長 6m を 172 として 描く。1m ≒ 28）: あたまは えりかざり まで 2.2m（L の 0.37）と
// とても 大きく、えりかざり だけで かおの 2ばい（1.48m ＝ 42）。えりかざりは 目の うしろから 立ちあがる たての ような いたで、まわりに 三角の ほね、
// 上の まんなかに 深い くぼみ（その 両がわの 2まいは 前へ まがって えりかざりに かぶさる）。ほねの 2つの 大きな あなは 生きて いる ときは ひふで おおわれて いた ので、あなでは なく あかちゃ色の もようの 面に した。
// 目の 上の つのは とても 長く、上へ のびて 前へ まがる。はなの つのは みじかい。ほおの ほねは 長く とがり、外・下へ つき出る。
// トリケラトプスと ならべて まちがえない ように、えりかざりを からだの どこよりも 高くし、こい チョコレート色の からだに うすい 色の えりかざりを のせた
const PENTA_BEAK_U = mv([[-84.6, 5.2], [-86.6, 8.4], [-88, 11.4], [-88.7, 13.6], [-88.3, 15.1, 1], [-86.6, 14.3], [-82.4, 13.9], [-80, 12], [-81, 7.2]], -3.4, 2.6);
const PENTA_BEAK_HOOK = mv([[-84.9, 5], [-86.9, 8.3], [-88.3, 11.4], [-89.1, 13.8], [-89.7, 15.8], [-89.4, 17.4, 1], [-88.2, 16], [-86.6, 14.7], [-83, 14.1], [-80, 13.8], [-79.8, 11.6], [-81, 8.6], [-82.8, 6.2]], -3.4, 2.6);
const PENTA_BEAK_L = mv([[-86.6, 14.4], [-84, 16.4], [-80.4, 17.2], [-77, 16.8], [-77.6, 14.2]], -3.4, 2.6);
const PENTA = (() => {
  const nearF = ikLeg([-32, 7, 7.8], [15.4, 12.4, 4.4], [5.8, 4.5, 4.3], -36, 3, 1);
  const farF = ikLeg([-28, 6, 7], [15.4, 12.4, 4.4], [5.2, 4.1, 3.9], -19, -13, 1);
  const nearH = ikLeg([17, -4, 10.6], [23, 18.5, 5.2], [7.2, 5.6, 5.2], 12, -4, -1);
  const farH = ikLeg([21, -5, 9.6], [23, 18.5, 5.2], [6.6, 5.2, 4.8], 35, 14, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-3, -1, 31, 17.6, -0.07] }, // どう
      { e: [18, -8, 15.6, 13.8], k: 9 }, // こし（いちばん 高い）
      { e: [-30, 4, 13.6, 14], k: 8 }, // かた・むね
      { e: [-4, 8, 23, 10.4], k: 7 }, // おなか
      ...chain([[-40, 5, 10.6], [-54, 5, 9]], 5), // くび（えりかざりの 下に かくれる）
      { e: [-66, 6.4, 12, 8.4, 0.34], k: 5 }, // ずがいこつ
      { e: [-63, 12.6, 7, 6], k: 3 }, // ほお
      { e: [-79.6, 12.4, 9.8, 6, 0.26], k: 4 }, // はなさき（長め）
      { p: PENTA_BEAK_U.map(([x, y]) => [x, y]), k: 1.6 },
      { p: PENTA_BEAK_L, k: 1 },
      { c: [28, -8, 10.6, 44, -5, 7.2], k: 8 }, // しっぽ（みじかめ）
      ...chain([[44, -5, 7.2], [57, -0.8, 4.4], [68, 3.4, 2.3], [79, 6.8, 0.5]], 0.8),
      ...chain(nearF, 4), padFoot(nearF, 6.2, 3.4),
      ...chain(nearH, 4), padFoot(nearH, 7.1, 3.4),
      { e: [nearH[1][0] + 3, nearH[1][1] - 2, 8.8, 12.6, -0.3], k: 6 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5.7, 3.3), ...chain(farH, 3), padFoot(farH, 6.6, 3.3), FLAT],
  };
})();
// えりかざりの 中の 場所 (s, t) → 絵の 場所。s = つけねから 上への 長さ、t = よこ（＋が 手前・うしろがわ、− が むこうがわ）。
// かたむきを かえても ふちの 三角や もようが いっしょに ついて くる ように、ぜんぶ この (s, t) で 決めた
const pentaF = (s, t) => [-58.6 + s * 0.53 + t * 0.848, -1 - s * 0.848 + t * 0.53];
const pentaPts = (l) => l.map((p) => (p.length > 2 ? [...pentaF(p[0], p[1]), 1] : pentaF(p[0], p[1])));
// ふち: 手前の つけね → 手前の よこ → 上の かど → まんなかの くぼみ → むこうの かど → むこうの つけね
// （まんなかの 線を むこうがわへ よせて、手前の はんぶんを ひろく 見せる。左右 同じ はばに すると チョウの はねに 見えた。
// つけねを ほそく すると、くびに さした ピザや うちわに 見えた ので、つけねから 上まで ほとんど 同じ はばの たてに して、下は ほおの うしろまで とどかせた）
const PENTA_RIM = resample(pentaPts([[-9, 14], [-1.6, 18.4], [9, 20.2], [19, 21], [29, 21.4], [38, 21.4], [44.6, 20], [49, 15.8], [51, 10.4], [50.8, 4.6], [47.4, 0.4], [43.6, -2.4], [46.4, -5.6], [48.4, -9], [46, -12.4], [39, -13], [30, -12.2], [19, -11], [8, -9.8], [0, -8.4]]), 72);
const PENTA_BASE = pentaPts([[-5, -5], [-11, 5]]);
// ふちの 三角の ほね: [ふちの 点の 番号, 高さ, はばの 半分]。上の かどが いちばん 大きく、下へ いくほど 小さい
const PENTA_TRI = [[6, 2.8, 2.5], [11, 3.6, 2.8], [16, 3.8, 3], [21.4, 4.6, 3.3], [27, 6.4, 3.9], [33.4, 5, 3.4], [47, 4.4, 2.6], [51.6, 4, 2.6], [57, 3.2, 2.4], [62, 2.6, 2.1]];
const PENTA_SKIN = ['#3e2b20', '#5a4030', '#7a5a44', '#b89a7a'];
const pentaceratops = {
  group: 'cerato', level: 2, similar: ['triceratops', 'kosmoceratops', 'styracosaurus'],
  box: [-94, -53, 80, 42],
  draw(ctx) {
    const edge = '#241810';
    groundShadow(ctx, -48, 46);
    // むこうがわの 目の 上の つの
    const far = [[-72, 0], [-77.4, -9.6], [-83.6, -16.4], [-93.4, -20.4]];
    horn(ctx, far, [5.4, 4.4, 2.8, 0.6], ['#4a382a', '#8c7a62', '#b0a088'], edge, { light: 0.2 });
    const body0 = paintQuad(ctx, PENTA, {
      edge, far: ['#38281e', '#302219', '#281c14'], skin: PENTA_SKIN,
      belly: [4, 24, '206,176,142'], muscle: [[17, 0, 15], [-29, 6, 12]], dark: [-6, 17, 22], shade: '22,12,6', glow: 'rgba(222,170,124,0.24)',
      seed: 10101, dens: 46, pr: 0.8, nail: '#3c2e22', farNail: '#2a2018', nailW: 2.8,
    }, (body) => {
      // せなかから おなかへ うすれる こい しま。もようの ない トリケラトプスと、からだだけでも 分かれる（はば・長さ・かたむきは ふぞろい）
      // 三角の すじを きれいに ならべると つららや のこぎりに 見えた ので、うねらせて ところどころ 切り、あいだに まだらを まぜる
      const sr = seeded(10103);
      for (let x = -28; x < 74; x += look([[-28, 9.4], [40, 8], [74, 4.6]], x) * (0.7 + sr() * 0.6)) {
        const w = look([[-28, 1.9], [30, 1.9], [74, 0.7]], x) * (0.7 + sr() * 0.6);
        const len = look([[-28, 17], [16, 20], [44, 9.6], [74, 2.8]], x) * (0.6 + sr() * 0.6);
        const wave = (sr() - 0.3) * 2.6;
        const y = topAt(body, x);
        const cut = 0.4 + sr() * 0.3;
        // f = 上から 下への わりあい。まんなかの 線と はば
        const seg = (f0, f1) => {
          const L = [];
          const R = [];
          for (let i = 0; i <= 4; i++) {
            const f = f0 + ((f1 - f0) * i) / 4;
            const cx = x + f * 3.4 + Math.sin(f * 4 + x) * wave;
            const hw = w * (1 - f * 0.45) * (i === 0 && f0 > 0 ? 0.35 : i === 4 ? 0.35 : 1) * (0.8 + sr() * 0.4);
            L.push([cx - hw, y - 1.6 + f * len]);
            R.unshift([cx + hw, y - 1.6 + f * len]);
          }
          return [...L, ...R];
        };
        for (const p of [seg(0, cut), seg(cut + 0.14, 1.06)]) {
          shape(ctx, p, 'rgba(16,8,3,0.26)', null);
          stroke(ctx, [...p, p[0]], 'rgba(16,8,3,0.1)', 1.6);
        }
      }
      backBlotches(ctx, body, 10107, 12, -34, 70, 8, 'rgba(18,9,4,0.2)', 0.8);
      // えりかざりが くびに おとす かげ
      for (const w of [2, 5, 8]) stroke(ctx, PENTA_RIM.slice(0, 26).map(([x, y]) => [x + 0.6, y + 1]), 'rgba(14,8,4,0.13)', w);
      bulge(ctx, -62, 11, 6, 'rgba(255,240,220,0.2)');
    });
    // えりかざり（ふちの 三角 → いた）
    const rim = PENTA_RIM;
    const at = (i) => {
      const k = Math.min(rim.length - 2, Math.floor(i));
      return [rim[k][0] + (rim[k + 1][0] - rim[k][0]) * (i - k), rim[k][1] + (rim[k + 1][1] - rim[k][1]) * (i - k)];
    };
    const fr = [...rim, ...PENTA_BASE];
    // つけねの 下地: いたの ぬりは つけねで すきとおる ので、からだから はみ出す ところに 先に からだと 同じ 色を おく（ないと つのとの あいだに 白い すきまが 見えた）
    const [, sy0, , sy1] = bbox(body0);
    // （いたの まえの ふちより 前へは 出さない）
    within(ctx, [...rim, pentaF(-2.4, -6.2), ...PENTA_BASE], () => shape(ctx, pentaPts([[-3, -9], [6, -11], [15, -12], [16, 4], [13, 18], [3, 18], [-6, 14], [0, 4]]), vgrad(ctx, sy0, sy1, PENTA_SKIN), null));
    const [bx, by] = pentaF(-4, 2);
    const [tx, ty] = pentaF(50, 2);
    shape(ctx, fr, lgrad(ctx, bx, by, tx, ty, ['rgba(106,76,56,0)', '#a88a66', '#d2ba92', '#dac6a0', '#d4be96']), null);
    within(ctx, fr, () => {
      // ひふの はった 2つの 面（あかちゃ色。ほねの 大きな あなの ところ）。左右の 面と まんなかの うすい はしらを はっきり 分け、
      // ふちだけ すこし こく して 面の 形を 見せる（まるい まだらを ちらすと ピザの 具に 見えた）
      const r = seeded(10105);
      for (const [pts, a, n] of [
        [[[9, 4], [13, 11], [22, 15], [32, 16.2], [40, 14.4], [43.4, 9.4], [42, 4], [36, 1.8], [26, 1.2], [15, 1.4]], 1, 15],
        [[[15, -6.8], [23, -8.8], [32, -10.2], [40, -10.6], [42, -8.4], [36, -5.8], [26, -4.8], [17, -5]], 0.9, 6],
      ]) {
        const P = pentaPts(pts);
        const cx = P.reduce((q, v) => q + v[0], 0) / P.length;
        const cy = P.reduce((q, v) => q + v[1], 0) / P.length;
        const grow = (k) => P.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
        for (const [k, al] of [[1.16, 0.14], [1.1, 0.2], [1.03, 0.34], [0.96, 0.24], [0.8, 0.14]]) shape(ctx, grow(k), `rgba(150,54,22,${al * a})`, null);
        within(ctx, grow(1.02), () => {
          stroke(ctx, [...grow(1), grow(1)[0]], 'rgba(84,26,10,0.26)', 3);
          // つけねから ふちへ ひろがる ほそい すじ（ひふの 下の 血の みち）
          for (let k = 0; k < n; k++) {
            const u = (k + 0.3 + r() * 0.5) / n;
            const t = a === 1 ? u * 17 : -4.6 - u * 6.4;
            stroke(ctx, [pentaF(6, t * 0.6), pentaF(20 + r() * 4, t * (0.86 + r() * 0.1)), pentaF(34 + r() * 12, t + (r() - 0.5) * 2)], `rgba(84,30,12,${0.16 + r() * 0.16})`, 0.5 + r() * 0.8);
          }
        });
      }
      for (const t of [-0.1, 0.16, 0.4, 0.64, 0.86]) stroke(ctx, [pentaF(0, t * 14), pentaF(20, t * 19), pentaF(43, t * 20)], 'rgba(84,54,30,0.12)', 0.7);
      stroke(ctx, pentaPts([[6, -2.4], [24, -2], [43, -2]]), 'rgba(255,246,222,0.42)', 2.2); // まんなかの たかまり
      stroke(ctx, rim, 'rgba(92,62,36,0.34)', 2.4);
      const [gx, gy] = pentaF(34, -3);
      bulge(ctx, gx, gy, 17, 'rgba(255,250,232,0.22)');
      const [sx, sy] = pentaF(2, 10);
      ctx.fillStyle = rgrad(ctx, sx, sy, 17, ['rgba(40,24,12,0.36)', 'rgba(40,24,12,0)']);
      ctx.fillRect(sx - 17, sy - 17, 34, 34);
    });
    fineScales(ctx, fr, 10106, 420, 0.32, 'rgba(255,250,232,0.14)', 'rgba(70,42,20,0.16)');
    stroke(ctx, [...rim, pentaF(-2.4, -6.2)], edge, 0.55);
    // ふちの 三角の ほね: つけねは いたの 色から はじめて、ふちの 線は そとがわの 2辺だけ（つなぎめを 出さない）。先は すこし 上へ そる
    for (const [i, h, w] of PENTA_TRI) {
      const a = at(i - w * 0.62);
      const b = at(i + w * 0.62);
      const m = at(i);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (b[1] - a[1]) / l;
      const ny = (a[0] - b[0]) / l;
      const out = (p, d, u) => [p[0] - nx * d + ((b[0] - a[0]) / l) * u, p[1] - ny * d + ((b[1] - a[1]) / l) * u];
      const tri = [out(a, -1.8, 0.4), out(a, -0.1, 0), out(m, h * 0.5, -l * 0.2), [...out(m, h, l * 0.1), 1], out(m, h * 0.42, l * 0.27), out(b, -0.1, 0), out(b, -1.8, -0.4)];
      shape(ctx, tri, lgrad(ctx, ...out(m, -1.8, 0), ...out(m, h, 0), ['rgba(196,168,126,0)', '#cdb080', '#f6ead0']), null);
      stroke(ctx, [out(m, -0.6, 0), out(m, h * 0.7, l * 0.04)], 'rgba(255,248,226,0.3)', 0.7);
      stroke(ctx, tri.slice(1, 6), edge, 0.5);
    }
    // まんなかの くぼみの 両がわから 前へ まがって かぶさる 2まいの ほね（この 種類だけの しるし。トリケラトプスには くぼみも この ほねも ない）
    for (const [a, b, tip] of [[[49.8, 9.4], [45.6, -0.4], [38.8, 2.6]], [[44.6, -4.4], [47, -10.4], [39.4, -6.2]]]) {
      within(ctx, fr, () => shape(ctx, pentaPts([a, b, [tip[0] - 1.6, tip[1] + 0.8, 1]]), 'rgba(60,28,10,0.3)', null));
      blade(ctx, ...pentaPts([a, b, tip]), ['rgba(212,186,146,0)', '#e6d2a6', '#f8eed6'], edge, { bow: 0.08, dip: 0.04, ew: 0.45 });
    }
    // ほおの とがった ほね（目の うしろの 下から 外・下へ）。口の はしから 長く たらすと セイウチの きばに 見えた ので、つけねの とても 太い 三角に した。
    // なまえの「5ほんの つの」の 1つ なので、目の 上の つのと 同じ くらい あかるく 大きく 見せる
    horn(ctx, [[-61.6, 8.4], [-58.6, 14], [-54.2, 19.4], [-48, 24]], [10, 7.8, 4.2, 0.5], ['rgba(140,108,82,0)', '#b89c78', '#e6d8b8'], edge);
    // 手前の つの と はなの つの
    horn(ctx, [[-68.2, 2.4], [-70.4, -9], [-75.6, -20], [-87, -29.6]], [7, 5.8, 3.8, 0.7], ['#6a4e3a', '#c0ac8a', '#e4d8be'], edge, { rings: 4 });
    horn(ctx, [[-82.6, 9.6], [-84.4, 5.6], [-86.4, 2.4]], [5.8, 3.8, 0.8], ['#6a4e3a', '#b8a482', '#d8caa8'], edge);
    // くちばし・口・はなの あな・目
    shape(ctx, PENTA_BEAK_HOOK, lgrad(ctx, -92.8, 19, -83, 11, ['#241c14', '#463828', '#665240']), edge, 0.45);
    within(ctx, PENTA_BEAK_HOOK, () => stroke(ctx, [[-89, 9.4], [-90.8, 12.6], [-91.8, 15.6], [-92.3, 18]], 'rgba(255,248,232,0.3)', 0.7));
    stroke(ctx, [[-83.4, 16.6], [-78, 17], [-73, 16.4], [-68, 15.4]], 'rgba(20,12,6,0.85)', 0.55);
    shape(ctx, ell(-81.6, 11, 1.2, 0.8, 10, 0.4), 'rgba(16,10,4,0.9)', null);
    dinoEye(ctx, -71, 5.4, 1.25, { iris: '#a87832', brow: 'rgba(20,12,6,0.4)' });
  },
};

// ---------- コスモケラトプス（からだは 真横・左むき、あたまを 3ぶんの1 ほど 手前へ むける。2まいめは 顔の 正面） ----------
// 資料の 数字（全長 4.5m を 165 として 描く。1m ≒ 36）: あたまは えりかざり まで L の 0.35 くらい。えりかざりは みじかく よこに ひろい（はば ≒ 長さの 2ばい）。
// つのと とげは ぜんぶで 15: はな 1（ひくく 平たい）・目の 上 2（よこへ 出て、先が 下へ さがる）・ほお 2・えりかざりの ふち 10（なかの 8本は 前へ
// たれて まえがみの ように かぶさり、はしの 2本は よこを むく）。8と 2の 分けかたは 文の 資料から。
// 真横から だけだと よこへ のびる つのも まえがみも 見えない ので あたまを 手前へ むけた。1まいめと 2まいめで 数や 形が ずれない ように、
// あたまは 立体の 点（x = 前、y = 上、z = どうぶつの 左）で 1つだけ 作り、むき（turn）を かえて 平らな 絵に うつして いる
// turn = 手前へ むける 角度（0 = 真横、90 = 正面）、pitch = はなさきを 下げる 角度（えりかざりが 立って 前の 面が 見える）
function khView(turn, pitch, ox, oy, k = 1) {
  const c = Math.cos((turn * PI) / 180);
  const s = Math.sin((turn * PI) / 180);
  const cp = Math.cos((pitch * PI) / 180);
  const sp = Math.sin((pitch * PI) / 180);
  return ([x, y, z]) => {
    const fx = x * cp + y * sp;
    return [ox + k * (z * s - fx * c), oy - k * (y * cp - x * sp)];
  };
}
const flipZ = ([x, y, z]) => [x, y, -z];
// ずがいこつ（玉を つないだ つつ: [点, 半径, 点, 半径]）。両がわ に ある ものは KH_SIDE
const KH_SKULL = [
  [[-6, 0, 0], 8.4, [6, -1, 0], 7.4],
  [[6, -1, 0], 7.4, [17, -4.4, 0], 5.4],
  [[17, -4.4, 0], 5.4, [23, -6.4, 0], 4.2],
  [[-2, -8, 0], 5, [18, -10.6, 0], 3.2],
];
const KH_SIDE = [
  [[-2, -3, 4], 5, [-6, -10, 9.4], 3.6], // ほお
  [[1, 5, 3.6], 4, [2, 6.4, 5.4], 3.6], // 目の 上の つのの つけね
];
// 正面だけの はなさき: 真上に 近い 細い くちばしの まま だと 針の ように とがり、仮面や こまに 見えた ので、まるい U の 字の 先と 下あごの はばを 見せる
const KH_BEAK_FRONT = [[[21.4, -5.4, 0], 4.8, [27, -8.2, 0], 4.7], [[27, -8.2, 0], 4.7, [27.6, -10.4, 0], 4.2], [[27.6, -10.4, 0], 4, [29.4, -13.4, 0], 1.3]];
const KH_JAW_FRONT = [[0, -11, 4.4], 4.2, [12, -12, 2.9], 3.7];
const KH_BEAK = [[[23, -5.8, 0], 4.2, [28.6, -8.2, 0], 2.3], [[28.6, -8.2, 0], 2.3, [30.6, -11.6, 0], 0.6], [[20.6, -11, 0], 2.6, [28.4, -11.6, 0], 1.5]];
// えりかざりの ふち（左半分。下の つけね → よこの かど → 上の まんなか）
const KH_FRILL = [[-6, -8, 9], [-9.4, -6, 14], [-14.4, -1.6, 18.4], [-20, 4.4, 21.6], [-24.6, 10, 22.4], [-27, 13.6, 19.4], [-28, 15.6, 13.4], [-27.8, 16, 7], [-27, 15, 0]];
// まえがみの とげ 8本: [ふちの 場所 z, 長さ, はばの 半分]。まんなかほど 長く、左右で 長さを すこし かえる（おなじ 形が ならぶと クレヨンや 歯に 見えた）。
// 1本ずつ べつの まがった つのに すると からまった バナナや 指に 見えた ので、えりかざりの 上の ふちが そのまま 前へ おれて、
// 下の ふちが 8つの 三角に さけた「1まいの まえがみ」に した（化石でも とげの つけねは となりと くっついて いる）
const KH_HOOKS = [[-18, 9.6, 2.5], [-13, 12.6, 2.6], [-7.8, 14.6, 2.6], [-2.6, 15.6, 2.6], [2.6, 16.8, 2.6], [7.8, 14, 2.6], [13, 13.4, 2.6], [18, 10.4, 2.5]];
const KH_TOP = [[[0, -27], [7, -27.8], [13.4, -28], [20.6, -26.6]], [[0, 15], [7, 16], [13.4, 15.6], [20.6, 12.8]]]; // えりかざりの 上の ふちの x と y（|z| → 値）
// まえがみの 上の 点: z = よこの 場所、d = ふちから 前・下へ たれた 長さ、u = えりかざりの 面から うく 高さ
const khFold = (z, d, u) => [look(KH_TOP[0], Math.abs(z)) + 0.82 * d + 0.57 * u, look(KH_TOP[1], Math.abs(z)) - 0.57 * d + 0.82 * u, z];
// とげ 1本の 形: 先へ ほそく なる はば（つけねで となりと つながる）と、外がわへ すこし ひらく むき
const KH_TAPER = [[0, 1.02], [0.2, 1.02], [0.3, 0.92], [0.55, 0.72], [0.8, 0.42], [0.94, 0.17], [1, 0]];
const khTongue = ([z, len, hw], t, side, thick) => {
  const out = z * 0.012 * len * t * t;
  return khFold(z + side * hw * look(KH_TAPER, t) + out, 0.3 + t * len, look([[0, 2.6], [0.2, 3.4], [0.6, 2.8], [1, 1.2]], t) * thick);
};
const KH_CORNER = [[-17.6, 6, 15], [-22, 10, 23], [-22.6, 10.6, 30], [-20.4, 7.4, 35.6]]; // はしの 1本（よこへ）
const KH_BROW = [[2, 3.4, 3], [2.6, 10.4, 8.6], [3, 13, 15.6], [3, 11.4, 23], [3.4, 5.4, 29]]; // 目の 上（よこへ 出て、先が さがる）
const KH_CHEEK = [[-5, -8, 9], [-6.6, -12, 12.4], [-7.6, -17, 16.4], [-7.8, -18.8, 17.8]];
const KH_TONE = { skin: ['#35564f', '#4c786e', '#7ba092', '#c6cfae'], edge: '#1c2a26', horn: ['#8c8a68', '#d2c49c', '#f0e6c8'], hook: ['#c89a50', '#e8d6a8', '#f6ecd0'] };

function kosmoHead(ctx, turn, pitch, ox, oy, k) {
  const V = khView(turn, pitch, ox, oy, k);
  const { skin, edge } = KH_TONE;
  const front = turn > 80;
  const P = (l) => l.map(V);
  const W = (ws) => ws.map((w) => w * k);
  const caps = (l) => l.map(([a, ra, b, rb]) => ({ c: [...V(a), ra * k, ...V(b), rb * k], k: 3.4 * k }));
  // えりかざりの うしろに つけねが かくれる もの: はしの とげ・ほおの むこうがわ
  for (const m of [(p) => p, flipZ]) horn(ctx, P(KH_CORNER.map(m)), W([5.4, 5.2, 3.8, 0.6]), KH_TONE.hook, edge);
  // えりかざりの いた
  const half = KH_FRILL.slice(0, -1).flatMap((p, i) => [0, 1 / 3, 2 / 3].map((t) => p.map((v, j) => v + (KH_FRILL[i + 1][j] - v) * t)));
  half.push(KH_FRILL[KH_FRILL.length - 1]);
  const rim = P([...half, ...half.slice(0, -1).reverse().map(flipZ)]);
  const [cx, cy] = V([-8, 2, 0]);
  const top = V([-27, 15, 0]);
  shape(ctx, rim, lgrad(ctx, cx, cy, ...top, ['#8a6a34', '#c88c34', '#dca648', '#e6bc68']), null);
  within(ctx, rim, () => {
    // ふちの こい だいだい・ひろがる すじ・まだら
    for (const w of [9, 5.4, 2.4]) stroke(ctx, rim, 'rgba(158,78,24,0.2)', w * k);
    const r = seeded(10201);
    for (let i = 3; i < rim.length - 3; i += 2) {
      const [x, y] = rim[i];
      const t0 = 0.3 + r() * 0.2;
      const t1 = 0.62 + r() * 0.24;
      stroke(ctx, [[cx + (x - cx) * t0, cy + (y - cy) * t0], [cx + (x - cx) * t1, cy + (y - cy) * t1]], `rgba(150,72,22,${0.14 + r() * 0.16})`, (0.8 + r() * 1.5) * k);
    }
    bulge(ctx, top[0] + (front ? -8 : 4) * k, top[1] + 8 * k, 16 * k, 'rgba(255,250,226,0.26)');
    ctx.fillStyle = rgrad(ctx, cx, cy, 20 * k, ['rgba(60,34,10,0.4)', 'rgba(60,34,10,0)']);
    ctx.fillRect(cx - 20 * k, cy - 20 * k, 40 * k, 40 * k);
  });
  fineScales(ctx, rim, 10202, 260, 0.36 * k, 'rgba(255,250,226,0.16)', 'rgba(90,46,10,0.16)');
  stroke(ctx, rim, edge, 0.55);
  // まえがみの とげ 8本
  // 正面では 白い 三角が 8つ まっすぐ ぶらさがる ので、歯や かんむりに 見えた。正面だけは すこし みじかくして えりかざりの 面を 広く 見せ、
  // 色も えりかざりの だいだいから 先だけ うすく し、線を ほそい 茶色に して「えりかざりの ふちが 前へ おれた もの」に する
  const T = [0, 0.1, 0.2, 0.3, 0.55, 0.8];
  const [rise, hookLine, hookW] = front ? [0.62, '#5e3814', 0.36] : [1, edge, 0.5];
  const hookTone = front ? ['#cf8f38', '#d39a44', '#dcae62', '#ead09a', '#f2e2bc'] : ['#dfa94e', '#d9a850', '#ecd3a0', '#f8efd6', '#f3e8cc'];
  const tongues = KH_HOOKS.map(([z, len, hw]) => {
    const h = front ? [z, len * 0.84, hw] : [z, len, hw];
    const l = P(T.map((t) => khTongue(h, t, -1, 1)));
    const m = P([...T, 1].map((t) => khTongue(h, t, 0, 1)));
    const q = P(T.map((t) => khTongue(h, t, 1, 1)));
    // 上の ふちは 1本ごとに すこし もりあげる（かげでも とげの 数だけ でこぼこに なる）
    const crown = P([khFold(h[0] - h[2] * 0.96, 0, 1.9), khFold(h[0] - h[2] * 0.45, 0.2, 1.9 + 3 * rise), khFold(h[0] + h[2] * 0.45, 0.2, 1.9 + 2.8 * rise), khFold(h[0] + h[2] * 0.96, 0, 1.9)]);
    return { l, m, q, crown, tip: [...m[m.length - 1], 1], pts: [...crown, ...q, [...m[m.length - 1], 1], ...l.slice().reverse()] };
  });
  // えりかざりに おちる かげ
  within(ctx, rim, () => {
    for (const { pts } of tongues) shape(ctx, pts.map(([x, y]) => [x + 0.7 * k, y + 1.7 * k]), 'rgba(70,34,8,0.3)', null);
  });
  // 下地（となりとの すきまに 白が 出ない ように、つけねの 帯を 先に ぬる）
  const strip = [...tongues.flatMap(({ crown }) => crown), ...tongues.slice().reverse().flatMap(({ l, q }) => [q[2], l[2]])];
  shape(ctx, strip, '#d49c44', null);
  for (const { l, m, q, crown, tip, pts } of tongues) {
    const [a, b] = [crown[1], m[m.length - 1]];
    shape(ctx, pts, lgrad(ctx, ...a, ...b, hookTone), null);
    within(ctx, pts, () => {
      // まんなかの 山から 左が 明るい 面、右が 暗い 面（平たい 三角の いた）
      shape(ctx, [...m.slice(1), ...q.slice(1).reverse()], 'rgba(96,56,14,0.22)', null);
      stroke(ctx, m.slice(1), `rgba(255,252,236,${front ? 0.26 : 0.5})`, 0.7 * k);
      stroke(ctx, [l[1], l[3], l[5]], `rgba(255,252,236,${front ? 0.16 : 0.25})`, 0.8 * k);
    });
  }
  // ふちの 線: 上は でこぼこの ひとつづき、下は 三角の 列の ひとつづき。となりとの さかいは みじかい みぞだけ
  stroke(ctx, tongues.flatMap(({ crown }) => crown), edge, 0.5);
  tongues.forEach(({ l, q, crown, tip }, i) => {
    stroke(ctx, [l[2], l[3], l[4], l[5], tip, q[5], q[4], q[3], q[2]], hookLine, hookW);
    if (i) stroke(ctx, [crown[0], l[1], l[2]], 'rgba(96,52,12,0.55)', 0.45);
    if (!i) stroke(ctx, [crown[0], l[0], l[1], l[2]], edge, 0.5);
    if (i === 7) stroke(ctx, [crown[3], q[0], q[1], q[2]], edge, 0.5);
  });
  // むこうがわの つの・ほおの とげ（ずがいこつの うしろ）
  const brow = (m) => horn(ctx, P(KH_BROW.map(m)), W([7.6, 6.6, 5.2, 3.6, 0.6]), ['rgba(111,138,116,0)', KH_TONE.horn[1], KH_TONE.horn[2]], edge, { rings: 3 });
  const cheek = (m) => horn(ctx, P(KH_CHEEK.map(m)), W([6.4, 4.8, 2.4, 0.45]), ['rgba(110,140,120,0)', KH_TONE.horn[1], KH_TONE.horn[2]], edge, { bare: 4 });
  if (!front) brow(flipZ); // むこうの ほおの とげは あごに かくれる（先だけ のぞくと、あごの 下の ごみに 見えた）
  // ずがいこつ
  const both2 = [...KH_SIDE, ...KH_SIDE.map(([a, ra, b, rb]) => [flipZ(a), ra, flipZ(b), rb])];
  const beakPart = front ? KH_BEAK_FRONT : KH_BEAK;
  if (front) both2.push(KH_JAW_FRONT, [flipZ(KH_JAW_FRONT[0]), KH_JAW_FRONT[1], flipZ(KH_JAW_FRONT[2]), KH_JAW_FRONT[3]]);
  const skull = blob([...caps(KH_SKULL), ...caps(both2), ...caps(beakPart).map((c) => ({ ...c, k: (front ? 2.2 : 1.4) * k }))], { step: 0.8 });
  const [, sy0, , sy1] = bbox(skull);
  shape(ctx, skull, vgrad(ctx, sy0, sy1, skin), null);
  const beak = blob(caps(beakPart), { step: 0.7 });
  within(ctx, skull, () => {
    // 目の まわりの くぼみ・はなすじの 光・ほおの まるみ
    for (const s of front ? [1, -1] : [1]) {
      const [ex, ey] = V([3, 0, 7.4 * s]);
      bulge(ctx, ex, ey, 6 * k, 'rgba(18,34,30,0.3)');
      const [jx, jy] = V([-3, -9, 9 * s]);
      bulge(ctx, jx, jy, 6 * k, 'rgba(255,250,226,0.24)');
    }
    const [nx, ny] = V([10, 5, 2]);
    bulge(ctx, nx, ny, 7 * k, 'rgba(255,250,226,0.2)');
    const r = seeded(10203);
    for (let i = 0; i < 9; i++) {
      const [x, y] = V([-6 + r() * 16, 5 + r() * 3, (r() - 0.5) * 12]);
      shape(ctx, ell(x, y, (1 + r() * 1.6) * k, (0.6 + r() * 0.8) * k, 9, r()), 'rgba(18,38,34,0.24)', null);
    }
    // 正面では くちばしの さやが まるごと こちらを むく。ぜんぶを こい 色で ぬると、鳥の くちばしや 大きな はなに 見えた ので、上は はだの 色へ ぼかして 先だけ こくする
    if (front) {
      const [y0, y1] = [V([22, -3.4, 0])[1], V([28, -13, 0])[1]];
      shape(ctx, beak, vgrad(ctx, y0, y1, ['rgba(104,104,80,0)', 'rgba(104,100,76,0.75)', '#6a644a', '#4a4634', '#332f24']), null);
      stroke(ctx, [V([24, -4, -0.6]), V([28, -8, -0.8]), V([29.4, -11.6, -0.4])], 'rgba(255,248,226,0.26)', 1.1);
    } else shape(ctx, beak, vgrad(ctx, V([22, -1, 0])[1], V([27, -13, 0])[1], ['#4a4c3e', '#5e5a44', '#2c2a20']), 'rgba(18,22,16,0.55)', 0.45 * k);
    if (!front) stroke(ctx, P([[25.4, -2.6, 1.4], [28.4, -6, 1], [29.8, -9, 0.6]]), 'rgba(255,248,226,0.24)', 0.9 * k); // さやの つや
  });
  pebbles(ctx, skull, 10204, { dens: front ? 120 : 90, r: 0.5 * k });
  volume(ctx, skull, { dark: 0.2, wide: 3 * k, light: 0.08 });
  return { V, P, W, skull, beak, brow, cheek, edge };
}
// かおの 前に かさなる もの（つの・目・口）。うしろの ふちを 出さない ところが 1まいめと 2まいめで ちがう ので、りんかくの あとに 描く
function kosmoFace(ctx, H, turn, k) {
  const { V, P, brow, cheek, edge } = H;
  const skinLid = '#54796e';
  const front = turn > 80;
  const id = (p) => p;
  if (front) { brow(flipZ); cheek(flipZ); }
  cheek(id);
  brow(id);
  // はなの つの: ひくく 平たい いた。はなすじの 上に 立てて、四角い 先を かおの りんかくより 前へ 出す（かおの 中に ねかせると、馬の 白い もように 見えた）。
  // 正面では いたの あつみだけの ほそい 山に なる。つけねは はだの 色へ ぼかし、線は はなすじに あたる ところで とめる
  const nose = front
    ? P([[21.6, 0, 2.5], [20.8, 3.4, 2], [18, 7.6, 1.6], [16.4, 9.2, 1.1], [16.2, 9.6, 0], [16.4, 9.2, -1.1], [18, 7.6, -1.6], [20.8, 3.4, -2], [21.6, 0, -2.5], [21.8, -2.6, 0]])
    : P([[20.6, -0.6, 0], [21.6, 3, 0], [23, 6.8, 0], [21.4, 8, 0], [17.4, 9.6, 0], [15.2, 9.6, 0], [12.4, 7, 0], [10.4, 4, 0], [8, 0, 0], [13, -4, 0], [18, -5, 0]]);
  const [n0, n1] = front ? [V([22, -1.6, 0]), V([17, 9, 0])] : [V([15, -0.4, 0]), V([19.4, 8.6, 0])];
  shape(ctx, nose, lgrad(ctx, ...n0, ...n1, ['rgba(150,160,130,0)', '#c6b88e', '#dccfa8', '#efe6c8']), null);
  within(ctx, nose, () => {
    if (front) stroke(ctx, P([[17.6, 7.6, 0.4], [19.4, 4.6, 0.4], [20.6, 2, 0.4]]), 'rgba(255,252,236,0.55)', 0.8);
    else {
      stroke(ctx, P([[22.4, 5.4, 0], [20.2, 7, 0], [16.4, 8.4, 0]]), 'rgba(255,252,236,0.6)', 0.9 * k);
    }
  });
  stroke(ctx, front ? nose.slice(1, 8) : nose.slice(0, 8), edge, 0.5);
  // 口の 線・はなの あな・目
  for (const s of front ? [1, -1] : [1]) {
    const f = s < 0 ? flipZ : id;
    // 正面では 口の 線は 引かない（りんかくの 外へ はみ出した きれはしに 見えた）
    if (!front) stroke(ctx, P([[28.6, -12, 0.6], [23, -10.2, 2.8], [15, -10.2, 4.6], [8, -10, 6.4], [4, -9.2, 7.6]].map(f)), 'rgba(14,20,16,0.85)', 0.5 * k);
    const [x, y] = V(f([18.6, -3.4, 4.8]));
    shape(ctx, front ? ell(x, y, 1.5, 0.8, 12, s * 0.9) : ell(x, y, 1.1 * k, 0.85 * k, 10), 'rgba(14,18,14,0.9)', null);
    const [ex, ey] = V(f([3.4, 0.6, front ? 7.6 : 8.2]));
    if (!front) dinoEye(ctx, ex, ey, 1.35 * k, { iris: '#b8862e', brow: 'rgba(14,26,22,0.45)' });
    else {
      // 正面では 目は かおの よこに ある ので ほそく 見える。上まぶたを かぶせて おだやかに（まんまるに すると フクロウに 見えた）
      shape(ctx, ell(ex, ey, 1.35 * k, 1.5 * k, 14), 'rgba(16,24,20,0.9)', null);
      shape(ctx, ell(ex + s * 0.1, ey + 0.2 * k, 0.95 * k, 1.1 * k, 14), '#a87a30', null);
      shape(ctx, ell(ex + s * 0.25, ey + 0.2 * k, 0.6 * k, 0.8 * k, 12), '#120c06', null);
      shape(ctx, [[ex - 1.9 * k, ey + 0.1 * k], [ex - 1.2 * k, ey - 1.7 * k], [ex + 1.2 * k, ey - 1.7 * k], [ex + 1.9 * k, ey + 0.1 * k], [ex, ey - 0.55 * k]], skinLid, null);
      stroke(ctx, [[ex - 1.7 * k, ey + 0.1 * k], [ex, ey - 0.55 * k], [ex + 1.7 * k, ey + 0.1 * k]], 'rgba(14,24,20,0.9)', 0.4 * k);
    }
  }
}
const KOSMO = (() => {
  const nearF = ikLeg([-31, 8, 7.2], [14.4, 11.6, 4.2], [5.4, 4.3, 4.1], -27, -8, 1);
  const farF = ikLeg([-27, 7, 6.4], [14.4, 11.6, 4.2], [4.9, 3.9, 3.7], -41, 7, 1);
  const nearH = ikLeg([14, -2, 9.8], [21.6, 17, 5], [6.8, 5.2, 4.9], 7, -7, -1);
  const farH = ikLeg([18, -3, 9], [21.6, 17, 5], [6.2, 4.8, 4.5], 30, 13, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-3, 1, 29, 16.6, -0.07] }, // どう
      { e: [15, -5, 14.4, 13], k: 9 }, // こし
      { e: [-28, 5, 12.8, 13], k: 8 }, // かた・むね
      { e: [-4, 9, 22, 9.8], k: 7 }, // おなか
      ...chain([[-36, 5, 10], [-52, 5, 8.6]], 5), // くび（あたまの うしろに かくれる）
      { c: [25, -5, 9.8, 41, -2.4, 6.8], k: 8 }, // しっぽ
      ...chain([[41, -2.4, 6.8], [54, 1.4, 4.2], [65, 5, 2.2], [75, 7.8, 0.5]], 0.8),
      ...chain(nearF, 4), padFoot(nearF, 5.8, 3.3),
      ...chain(nearH, 4), padFoot(nearH, 6.6, 3.3),
      { e: [nearH[1][0] + 3, nearH[1][1] - 2, 8.2, 11.8, -0.3], k: 6 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5.3, 3.2), ...chain(farH, 3), padFoot(farH, 6.2, 3.2), FLAT],
  };
})();
const KOSMO_HEAD = [48, 17, -60, 4.4, 1.16]; // あたまの むき（48度 手前へ・17度 下へ）・場所・大きさ
const kosmoceratops = {
  group: 'cerato', level: 3, similar: ['triceratops', 'pentaceratops', 'styracosaurus'],
  box: [-91, -29, 76, 42],
  draw(ctx) {
    const { edge, skin } = KH_TONE;
    groundShadow(ctx, -48, 40);
    paintQuad(ctx, KOSMO, {
      edge, far: ['#2e4640', '#273c36', '#20322d'], skin,
      belly: [6, 24, '222,222,190'], muscle: [[14, 1, 14], [-27, 7, 11]], dark: [-6, 17, 21], shade: '12,26,22', glow: 'rgba(214,236,206,0.2)',
      seed: 10205, dens: 46, pr: 0.75, nail: '#39423a', farNail: '#242e28', nailW: 2.6,
    }, (body) => {
      backBlotches(ctx, body, 10206, 22, -30, 68, 11, 'rgba(16,36,34,0.3)');
      ctx.fillStyle = rgrad(ctx, -40, 2, 24, ['rgba(10,22,18,0.4)', 'rgba(10,22,18,0)']); // あたまと えりかざりが くびに おとす かげ
      ctx.fillRect(-64, -22, 48, 48);
    });
    const H = kosmoHead(ctx, ...KOSMO_HEAD);
    // あたまの りんかく: うしろ（くびへ つづく ところ）には 線を 出さない
    const [bx, by] = H.V([-6, -7, 9]);
    openLines(ctx, H.skull, (p) => p[0] < bx + 3.4 || p[1] < by, edge, 0.55);
    kosmoFace(ctx, H, KOSMO_HEAD[0], KOSMO_HEAD[4]);
  },
};

// ====================== よろいりゅう 3種の 部品 ======================

// ひらたい 三角の とげ（ガストニアの よこの とげ）。a・b = つけねの 前と うしろ、tip = 先。前の ふちは ふくらみ、うしろの ふちは へこんで、うしろへ そる。
// つけねは からだの 色へ とけこませ、ふちの 線は 先の 2辺だけ。まんなかの 山で 明るい 面と 暗い 面に 分ける（平たい いたの あつみ）
function blade(ctx, a, b, tip, tones, edge, { bow = 0.1, dip = 0.08, ew = 0.45 } = {}) {
  const mid = (p, q, t, off) => {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    return [p[0] + dx * t + dy * off, p[1] + dy * t - dx * off];
  };
  // a → 先 の 外がわが どちらかは b の ある がわで 決まる
  const side = (tip[0] - a[0]) * (b[1] - a[1]) - (tip[1] - a[1]) * (b[0] - a[0]) > 0 ? 1 : -1;
  const f1 = mid(a, tip, 0.35, bow * side);
  const f2 = mid(a, tip, 0.7, bow * 0.8 * side);
  const r1 = mid(b, tip, 0.55, dip * side);
  const base = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const sink = [base[0] - (tip[0] - base[0]) * 0.14, base[1] - (tip[1] - base[1]) * 0.14];
  const pts = [sink, a, f1, f2, [...tip, 1], r1, b];
  shape(ctx, pts, hornFill(ctx, sink, tip, tones, 0.1), null);
  const ridge = [mid(sink, tip, 0.3, bow * 0.3 * side), mid(sink, tip, 0.65, bow * 0.3 * side), tip];
  within(ctx, pts, () => {
    // 上を むく 面に 光、下を むく 面に かげ
    const upFront = (tip[0] - a[0]) * side > 0;
    const front = [a, f1, f2, tip, ridge[1], ridge[0]];
    const back = [b, r1, tip, ridge[1], ridge[0]];
    shape(ctx, upFront ? back : front, 'rgba(90,60,24,0.24)', null);
    shape(ctx, upFront ? front : back, 'rgba(255,253,240,0.24)', null);
    stroke(ctx, ridge, 'rgba(255,253,240,0.5)', 0.5);
  });
  stroke(ctx, [a, f1, f2, [...tip, 1], r1, b], edge, ew);
}

// 上から 見た よろいりゅうの からだ（2まいめの 絵）。芯の 線と はばの 表 [[t, はば], …] から りんかくを 作る。
// at(t, v) = からだの 上の 場所（t = はなさき 0 → しっぽの 先 1、v = 画面の 上がわ -1 → 下がわ 1）
function topBody(spine, wide, n = 72) {
  const ws = Array.from({ length: 48 }, (_, i) => look(wide, i / 47));
  const S = snake(spine, ws, n);
  const at = (t, v) => {
    const f = Math.max(0, Math.min(n - 1.001, t * (n - 1)));
    const i = Math.floor(f);
    const g = f - i;
    const u = [S.up[i][0] + (S.up[i + 1][0] - S.up[i][0]) * g, S.up[i][1] + (S.up[i + 1][1] - S.up[i][1]) * g];
    const d = [S.down[i][0] + (S.down[i + 1][0] - S.down[i][0]) * g, S.down[i][1] + (S.down[i + 1][1] - S.down[i][1]) * g];
    const k = (v + 1) / 2;
    return [u[0] + (d[0] - u[0]) * k, u[1] + (d[1] - u[1]) * k];
  };
  return { outline: S.outline, at };
}
// 上から 見た 足（からだの 下から すこし だけ のぞく。前むきの まるい 足の うらと、前の ふちの つめ 4つ）。p = あしの つけね、q = 足の まんなか。
// 足を 大きく よこへ 出すと カメの ひれに 見えた ので、からだの ふちから 半分 くらい だけ 出す
function topFoot(ctx, p, q, r, fill, edge, nail) {
  for (let k = 0; k < 4; k++) {
    const v = (k - 1.5) / 1.5;
    shape(ctx, ell(q[0] - r * (1.3 - v * v * 0.34), q[1] + v * r * 0.6, r * 0.34, r * 0.24, 10), nail, edge, 0.35);
  }
  const foot = blob([{ c: [...p, r * 0.9, q[0] + r * 0.4, q[1], r * 0.8] }, { e: [q[0], q[1], r * 1.2, r * 0.92], k: 2 }]);
  shape(ctx, foot, lgrad(ctx, p[0], p[1], q[0], q[1], fill), edge, 0.55);
  for (const v of [-0.34, 0.02, 0.36]) stroke(ctx, [[q[0] - r * 0.98, q[1] + v * r], [q[0] - r * 0.6, q[1] + v * r * 0.9]], 'rgba(30,18,6,0.35)', 0.4);
}

// ---------- ガストニア（真横・左むき・あるく すがた。2まいめは 真上から） ----------
// 資料の 数字（組み立てた 骨格 4.59m を 172 として 描く。1m ≒ 37）: こしの 高さ 1.12m（L の 0.24）で とても ひくく、はばが ひろい。
// よこに 平たい 三角の とげが かたから しっぽの 先まで 1れつ ならび、うしろへ そる（数は むねに 5つい くらい・かたが いちばん 大きい。文の 資料の めやす）。
// こしの 上には 小さな いぼを 輪に ならべた もようの たての ような よろい。くびに 2本の 半分の わ。しっぽの 先に こぶは ない。
// せなかに 立つ 高い とげは 昔の 復元図に あったが、今は うたがわれて いる ので 描かない。
// よこの とげは 手前へ つき出して いて 真横だと 点に なる ので、ほんの すこし 上から 見た むきに して、手前の とげは 下・うしろへ、むこうの とげは
// 上・うしろへ 出した（しっぽの 両がわが のこぎりの ように なり、かげだけで アンキロサウルスと 分かれる）
const GASTO = (() => {
  const nearF = ikLeg([-26, 19, 6.6], [9.6, 7, 2.9], [4.8, 4.2, 4], -33.5, 4, 1);
  const farF = ikLeg([-22, 18, 6], [9.6, 7, 2.9], [4.4, 3.8, 3.7], -20.5, -6, 1);
  const nearH = ikLeg([20, 16, 7.8], [11.4, 9, 3.2], [5.8, 4.8, 4.6], 17, -3, -1);
  const farH = ikLeg([24, 15, 7.2], [11.4, 9, 3.2], [5.2, 4.4, 4.2], 33, 8, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-4, 13.4, 31, 12.6, -0.03] }, // どう（ひくく ひろい）
      { e: [18, 11.6, 16, 12], k: 9 }, // こし
      { e: [-26, 15, 11, 10.6], k: 7 }, // かた
      ...chain([[-34, 14.6, 8.4], [-44, 17, 6.4]], 4), // くび（みじかい）
      { e: [-49.6, 16.8, 6.8, 6.9, 0.1], k: 2.4 }, // あたま（みじかく 高さが あり、上が まるく もりあがる。ひくく ほそながいと トカゲに 見えた）
      { e: [-55, 20.4, 4.5, 4.5, 0.24], k: 2 },
      { p: [[-55.6, 16.6], [-58.6, 18.6], [-60.2, 21.8], [-60.4, 25.4, 1], [-58.2, 24.6], [-55, 24.8]], k: 0.9 }, // 下へ まがる くちばしの 先
      { c: [28, 11, 9.6, 46, 10, 6.4], k: 8 },
      ...chain([[46, 10, 6.4], [62, 10.4, 4.4], [78, 10, 2.8], [94, 8, 1.4], [110, 5, 0.4]], 1),
      ...chain(nearF, 3.4), padFoot(nearF, 5.4, 3.1),
      ...chain(nearH, 3.8), padFoot(nearH, 6.2, 3.3),
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5, 3), ...chain(farH, 3), padFoot(farH, 5.8, 3.2), FLAT],
  };
})();
const GASTO_TONE = {
  edge: '#33260e', skin: ['#907026', '#bf9942', '#d9bb68', '#f2e5ba'], far: ['#7e6222', '#6a521c', '#564216'],
  near: ['rgba(214,184,100,0)', '#dcc88e', '#fbf6e4'], back: ['#a8904e', '#c8b67e', '#e0d4a8'],
  scute: { base: '#dcc68c', low: 'rgba(120,88,34,0.34)', high: 'rgba(255,250,226,0.5)', edge: 'rgba(84,60,20,0.55)' },
};
// 手前の よこの とげ [つけねの まんなか x, y, はば, 先の x の ずれ, y の ずれ]（かたの 大きな 2本は べつに 描く）。
// 前の 3本は まえあしと うしろあしの あいだの 白い ところへ 先を 出す（ぜんぶ あしに かさなると、かげで きえた）
const GASTO_SIDE = [[-20.4, 19.4, 12.6, 15.4, 13.4], [-8.6, 19.2, 12.4, 14.4, 14.6], [3, 18, 12, 11.4, 12.4], [15.6, 15.8, 13, 17, 11]];
// しっぽの とげ [x, からだの 半分の 高さ, はば, ずれ x, ずれ y]。手前と むこうで 半分 ずらし、長さ・むき・間を ふぞろいに する（そろえると 魚の ほねに 見えた）
const GASTO_TAIL = [[30.6, 9.6, 10.8, 12.4, 9.8], [42.6, 7.8, 9, 12.6, 7], [52, 6.4, 9.2, 9.4, 7.8], [63.6, 4.9, 7.2, 10, 5.4], [71.4, 3.9, 6.8, 7, 5.9], [80.6, 2.8, 5.6, 7.4, 3.8], [87, 2.1, 4.8, 5, 3.9], [94.4, 1.3, 3.8, 5, 2.3]];
const GASTO_TAIL_FAR = [[27.4, 9.8, 10.2, 11.2, 7.4], [38.4, 8.6, 9.2, 10, 8.6], [48.6, 7, 8.8, 11.4, 6.2], [57, 5.8, 8, 8.4, 6.8], [68.4, 4.4, 7, 8.6, 4.6], [76.4, 3.3, 5.8, 6, 4.8], [84.4, 2.4, 5, 6, 3.2], [91.4, 1.6, 4, 4.2, 2.8]];
// しっぽの 芯の 高さ（x → y）
const GASTO_AXIS = [[28, 11], [46, 10], [62, 10.4], [78, 10], [94, 8], [110, 5]];
// いぼの 輪（まんなかに 1つ、まわりに 小さな いぼ）。こしの よろいの もよう
function rosette(ctx, x, y, r, squash, tone, rnd) {
  const n = 7 + Math.floor(rnd() * 2);
  const a0 = rnd() * PI;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * PI * 2;
    const rr = r * (0.26 + rnd() * 0.12);
    const [sx, sy, ry] = [x + Math.cos(a) * r, y + Math.sin(a) * r * squash, rr * (0.55 + squash * 0.45)];
    // まわりの 小さな いぼは かずが 多い ので、まるみだけの かるい 描き方に する
    shape(ctx, ell(sx + rr * 0.12, sy + ry * 0.24, rr, ry, 7), 'rgba(70,46,12,0.5)', null);
    shape(ctx, ell(sx, sy, rr * 0.94, ry * 0.9, 7), tone.base, null);
    shape(ctx, ell(sx - rr * 0.2, sy - ry * 0.3, rr * 0.5, ry * 0.42, 6), tone.high, null);
  }
  scute(ctx, x, y, r * 0.62, r * 0.62 * (0.4 + squash * 0.6), 0, tone, rnd);
}
const gastonia = {
  group: 'nodo', level: 3, similar: ['borealopelta', 'ankylosaurus', 'kentrosaurus'],
  box: [-61, -15, 112, 42],
  draw(ctx) {
    const T = GASTO_TONE;
    const outline = blob(GASTO.body);
    groundShadow(ctx, -42, 44);
    paintQuad(ctx, GASTO, {
      edge: T.edge, far: T.far, skin: T.skin, belly: [18, 32, '246,234,196'], muscle: [[20, 18, 10], [-26, 20, 8]], dark: [-4, 27, 20], shade: '58,38,10',
      seed: 10301, dens: 44, pr: 0.65, nail: '#5a4a28', farNail: '#40351c', nailW: 2.5, fine: 650,
      behind: () => {
        // むこうがわの とげ: かたの 1本と、しっぽの 上の ふちから 出る 列（つけねは からだに かくれる）
        blade(ctx, [-34.6, 9], [-22.6, 7], [-12.4, -11.8], T.back, T.edge, { bow: 0.09, dip: 0.07 });
        for (const [x, half, w, dx, dy] of GASTO_TAIL_FAR) {
          const y = look(GASTO_AXIS, x) - half * 0.55;
          blade(ctx, [x - w / 2, y], [x + w / 2, y], [x + dx, y - dy], T.back, T.edge);
        }
      },
    }, (body) => {
      const r = seeded(10303);
      backBlotches(ctx, body, 10304, 14, -30, 96, 7, 'rgba(96,66,20,0.24)');
      // こしの よろい（たてのような 1まい）: うすい 色の 面と いぼの 輪。上の ふちほど つぶれて 見える
      const shield = [[2, -4], [38, -4], [38.6, 6], [34.6, 11.6], [27, 14.8], [18, 15.8], [9, 14.6], [3.4, 11], [1.4, 4]];
      shape(ctx, shield, 'rgba(246,230,176,0.42)', null);
      within(ctx, shield, () => {
        for (let row = 0; row < 4; row++) {
          for (let i = 0; i < 7; i++) {
            const x = 3 + i * 5.7 + (row % 2) * 2.8 + (r() - 0.5) * 1.1;
            const y = topAt(body, x) + [1.1, 4.2, 8.3, 12.8][row] + (r() - 0.5) * 0.5;
            rosette(ctx, x, y, 2.4, [0.42, 0.68, 0.86, 0.92][row], T.scute, r);
          }
        }
      });
      // ふちに かげと 線を つけて、1まいの たてが こしに のって いる ように 見せる（ばらばらの いぼだけだと アンキロサウルスの せなかに 見えた）
      for (const [w, a] of [[3.4, 0.12], [1.8, 0.2]]) stroke(ctx, shield.slice(2).map(([x, y]) => [x + 0.4, y + 1]), `rgba(70,44,10,${a})`, w);
      stroke(ctx, shield.slice(2), 'rgba(74,48,12,0.72)', 0.7);
      // せなかの ひくい だえんの いた（ふぞろい）
      for (let x = -28; x < 1; x += 5.6 + r() * 1.6) {
        for (let k = 0; k < 3; k++) scute(ctx, x + (k % 2) * 2.4 + r(), topAt(body, x) + 1.7 + k * 3.7 + r() * 0.7, (1.9 - k * 0.24) * (0.85 + r() * 0.3), 1 - k * 0.06, 0, T.scute, r);
      }
      // しっぽの 上の いた
      for (let x = 43; x < 100; x += 5.4) scute(ctx, x, look(GASTO_AXIS, x) - look([[43, 3.4], [100, 0.5]], x), look([[43, 1.7], [100, 0.7]], x), look([[43, 1], [100, 0.45]], x), 0, T.scute, r);
    });
    // くびの 半分の わ（2本）: 大きめの いたを 上から 下へ
    const r = seeded(10305);
    for (const [cx, dx] of [[-41.6, 1.2], [-35.6, 1.4]]) {
      const top = topAt(outline, cx);
      for (let k = 0; k < 3; k++) scute(ctx, cx + k * dx, top + 1.7 + k * 4, 2.3 - k * 0.1, 1.7 - k * 0.12, 0.25, T.scute, r);
    }
    // 手前の よこの とげ（うしろから 前へ かさねる）。下に うすい かげ
    const put = (x, y, w, dx, dy) => {
      within(ctx, outline, () => shape(ctx, [[x - w * 0.4, y + 2], [x + dx * 0.6, y + dy * 0.5 + 2.4], [x + dx + 0.4, y + dy + 2.6], [x + w * 0.6, y + 2.4]], 'rgba(60,40,10,0.24)', null));
      blade(ctx, [x - w / 2, y + 0.6], [x + w / 2, y - 0.4], [x + dx, y + dy], T.near, T.edge);
    };
    for (const [x, half, w, dx, dy] of GASTO_TAIL.slice().reverse()) put(x, look(GASTO_AXIS, x) + half * 0.45, w, dx, dy * 0.92);
    for (const q of GASTO_SIDE.slice().reverse()) put(...q);
    // かたの 大きな とげ（2本。外・うしろ・すこし 上へ）。高く 立てると ケントロサウルスに 見え、昔より みじかく うしろへ ねかせる 復元が ふえて いる（文の 資料）ので、ひくめに ねかせた。
    // 大きく まげて ねかせると つばさに 見えた ので、まっすぐな とげに して、むこうの 1本との あいだに すきまを あけた
    // まるくて 長い つのに すると ゾウの きばや ウシの つのに 見えた ので、よこの とげと 同じ 平たい 三角の、いちばん 大きい ものに した
    for (const [a, b, tip] of [[[-23.6, 13.6], [-12.4, 17], [6.8, 3.4]], [[-37, 11.4], [-25, 16.4], [-4.4, -7.4]]]) {
      within(ctx, outline, () => shape(ctx, [[b[0] - 3, b[1] - 1, 1], [tip[0] - 2, tip[1] + 2, 1], [tip[0] + 1, tip[1] + 4, 1], [b[0] + 3.4, b[1], 1]], 'rgba(60,40,10,0.22)', null));
      blade(ctx, a, b, tip, T.near, T.edge, { bow: 0.08, dip: 0.07, ew: 0.5 });
    }
    // くちばし・口・はな・目・ほおの かど
    hornBeak(ctx, outline, -60.2, 21.8, 2.9, '84,62,28');
    stroke(ctx, [[-58.8, 23.6], [-55.4, 23.8], [-50.4, 22]], 'rgba(40,28,8,0.8)', 0.45);
    shape(ctx, ell(-57, 19, 0.8, 0.55, 10, 0.4), 'rgba(30,20,6,0.85)', null);
    dinoEye(ctx, -52, 16.4, 0.95, { iris: '#8a5a24', brow: 'rgba(50,34,10,0.5)' });
    const hr = seeded(10306);
    for (const [x, y, s] of [[-55, 15, 1], [-52, 12.4, 1.2], [-48.4, 11.6, 1.4], [-47.6, 17, 1.1]]) scute(ctx, x, y, s * 1.2, s * 0.8, 0.1, T.scute, hr);
    // あたまの うしろの かど（上と 下）
    horn(ctx, [[-47.6, 13.4], [-44.4, 11.8], [-41, 8.4]], [4.4, 3.1, 0.4], T.near, T.edge, { n: 10, bare: 1, ew: 0.35 });
    horn(ctx, [[-48.4, 20.4], [-45, 23.6], [-41, 25.4]], [4.6, 3.2, 0.4], T.near, T.edge, { n: 10, bare: 1, ew: 0.35 });
  },
};

// ---------- ボレアロペルタ（真横・左むき・あるく すがた。2まいめは 真上から） ----------
// 資料の 数字（全長 5.5m を 172 として 描く。1m ≒ 31）: 化石は あたまから こしまでで、しっぽと うしろあしは なかまから おぎなった（比率は めやす）。
// こしの 高さは L の 0.24 くらい。せなかは ひくい アーチで こしが いちばん 高く、あたまと かたは ひくい。よこに ならぶ 三角の とげは なく、
// かたの とげ 1つい だけが とても 大きい（ほねで 50cm、つのの さやを 入れて もう すこし 長い。うしろへ そって、よこ・うしろへ ほぼ 水平に 出る）。
// いたは くびに 3本、かたに 1本、どうに 6本の おびに ならび、あいだは こまかい うろこ。こしの 上は すきまなく ならぶ。
// 色（あかちゃ色の せなか・うすい おなか・うすい 色の かたの とげ）は 2017年の 研究から。
// とげは 真横だと 先が こちらを むく ので、すこし 上から 見た むきに して、同じ 高さの つけねから むこうの 1本は 上・うしろへ、手前の 1本は 下・うしろへ、
// 同じ まがりで 左右 1つい に 見せた（むこうを まっすぐ 上へ 立てると、くびから はえた 1本づのに 見えた）。手前の 先は まえあしと うしろあしの あいだの 白い ところに 出して、かげでも 2本 わかる
const BOREA = (() => {
  // 手前の まえあしは 前へ 出す: まっすぐ 下だと かたの とげが あしの 上に かさなって、ゾウの きばや 小さな つばさに 見えた
  const nearF = ikLeg([-31, 16, 7], [11.4, 7.8, 3], [4.6, 4, 3.9], -39.5, 6, 1);
  const farF = ikLeg([-24, 15, 6.4], [11.4, 7.8, 3], [4.4, 3.9, 3.7], -23, -8, 1);
  const nearH = ikLeg([19, 8, 9], [15.4, 12.4, 3.6], [6, 4.8, 4.6], 14, -6, -1);
  const farH = ikLeg([22, 7, 8.2], [15.4, 12.4, 3.6], [5.5, 4.4, 4.2], 31, 11, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-4, 10.4, 31, 14.6, -0.05] }, // どう（おもい たる形。せなかは ひくく たいら。こしを 高く もりあげると センザンコウに 見えた）
      { e: [17, 7.6, 16, 12.6], k: 9 }, // こし（すこしだけ 高い）
      { e: [-27, 13, 11.6, 11.6], k: 8 }, // かた
      { e: [-6, 15, 24, 10], k: 7 }, // おなか
      ...chain([[-35, 13.6, 9.4], [-46, 16, 7.4]], 5), // くび（ひくく ふとい）
      { e: [-54, 17.6, 7.6, 6, 0.14], k: 3 }, // あたま（ガストニアより ほそながい。小さく とがらせると アリクイに 見えた ので、うしろの はばと 高さを つけた）
      { e: [-61.6, 20.6, 4.9, 3.8, 0.2], k: 2.6 },
      { p: [[-62.4, 17.4], [-65.6, 19], [-67.4, 21.6], [-67.7, 25, 1], [-65.4, 24.4], [-61.6, 24.5]], k: 0.9 }, // 下へ まがる くちばしの 先
      { c: [27, 6, 10.4, 44, 6, 7.4], k: 9 }, // しっぽ（まっすぐ、先へ ほそく）
      ...chain([[44, 6, 7.4], [62, 6.6, 5], [80, 6.6, 3], [96, 6, 1.4], [108, 5.4, 0.4]], 1),
      ...chain(nearF, 3.6), padFoot(nearF, 5.6, 3.2),
      ...chain(nearH, 4), padFoot(nearH, 6.4, 3.4),
      { e: [nearH[1][0] + 2, nearH[1][1] - 6, 8, 10, -0.2], k: 6 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5.2, 3), ...chain(farH, 3), padFoot(farH, 6, 3.2), FLAT],
  };
})();
const BOREA_TONE = {
  edge: '#34160c', skin: ['#682c1a', '#96482a', '#bd7650', '#f4e6c6'], far: ['#5c2c1c', '#4e2518', '#3e1e14'],
  spike: ['rgba(190,132,90,0)', '#d2a878', '#f6ead0'],
  scute: { base: '#bd7c56', low: 'rgba(74,28,12,0.36)', high: 'rgba(255,226,190,0.4)', edge: 'rgba(66,24,10,0.55)' },
};
// いたの おび: [せなかの ふちの x, 下の はしが うしろへ ずれる 量, 下の はしの y, いたの 数]。はじめの 3本が くび、つぎが かた、あとの 6本が どう
const BOREA_BANDS = [[-47, 1.6, 20, 3], [-41.6, 2, 21, 4], [-36, 2.4, 21, 4], [-29.6, 3, 20, 4], [-21.6, 3.2, 22.6, 5], [-13.8, 3, 23, 5], [-6, 2.4, 19, 4], [1.8, 2, 22.6, 5], [9.4, 1.6, 20, 5], [16.6, 1.2, 14.6, 4]];
const borealopelta = {
  group: 'nodo', level: 3, similar: ['gastonia', 'ankylosaurus', 'scelidosaurus'],
  box: [-69, -14, 109, 42],
  draw(ctx) {
    const T = BOREA_TONE;
    const outline = blob(BOREA.body);
    groundShadow(ctx, -44, 44);
    paintQuad(ctx, BOREA, {
      edge: T.edge, far: T.far, skin: T.skin, belly: [13, 38, '250,232,198'], muscle: [[18, 15, 11], [-27, 18, 9]], dark: [-4, 27, 9], shade: '50,18,6', glow: 'rgba(255,214,170,0.24)',
      seed: 10401, dens: 26, pr: 0.6, nail: '#5a3626', farNail: '#38201a', nailW: 2.6, fine: 1500,
      behind: () => {
        horn(ctx, [[-30.4, 8], [-25.6, 0.8], [-18.4, -6.4], [-8.4, -13]], [14, 11.2, 6.2, 0.3], ['#8a5a3c', '#c49e74', '#e6d6b4'], T.edge, { rings: 3, light: 0.3 });
        // いたの 山が せなかの ふちから すこし 出る（すべすべの せなかだと センザンコウや アリクイに 見えた）
        const r = seeded(10406);
        for (const x of [...BOREA_BANDS.map((b) => b[0] + 1.2), 22.6, 27.4, 32.6, 38, 44, 50.4, 57, 64, 71, 78, 85]) {
          const w = look([[-47, 2.1], [-20, 2.9], [16, 2.9], [40, 2.2], [85, 1]], x) * (0.9 + r() * 0.2);
          const [y, h] = [topAt(outline, x), w * (0.52 + r() * 0.16)];
          // ひくく、うしろへ かたむけた 山に する（まるい こぶを ならべると アルマジロや センザンコウの うろこに 見えた）
          shape(ctx, [[x - w * 1.4, y + 1.6], [x - w * 0.5, y - h * 0.4], [x + w * 0.7, y - h * 0.9], [x + w * 1.1, y - h * 0.3], [x + w * 1.3, y + 1.6]], '#a8664a', T.edge, 0.4);
        }
      },
    }, (body) => {
      const r = seeded(10403);
      // うすい 色の おなか（赤い せなかとの さを はっきり させる。はい色 1色の アンキロサウルスと 色でも 分かれる）
      ctx.fillStyle = vgrad(ctx, 16, 36, ['rgba(250,236,206,0)', 'rgba(250,236,206,0.6)', 'rgba(250,236,206,0.34)', 'rgba(250,236,206,0)']);
      ctx.fillRect(-76, 16, 116, 20);
      for (const [x, lean, yb, n] of BOREA_BANDS) {
        const top = topAt(body, x);
        // おびの 下地（すこし こい すじ）。からだの まるみに そって まがる
        const at = (v) => [x + lean * v * v + Math.sin(v * PI) * -1.4, top + (yb - top) * (1 - Math.cos(v * PI * 0.5) * (1 - v * 0.36))];
        const line = [-0.02, 0.2, 0.4, 0.6, 0.8, 1].map(at);
        stroke(ctx, line.map(([a, b]) => [a + 3.7, b]), 'rgba(70,26,10,0.12)', 1.1);
        for (let k = 0; k < n; k++) {
          const v = (k + 0.36) / n;
          const [a, b] = at(v);
          const s = (x < -34 ? 0.84 : 1) * (1 - v * 0.34) * (0.9 + r() * 0.2);
          scute(ctx, a, b, 3.1 * s, 2.3 * s * (0.62 + v * 0.38), 0.05 + (r() - 0.5) * 0.24, T.scute, r);
        }
      }
      // こしの 上: すきまなく ならぶ 小さな いた（おびに ならない）
      for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
        const x = 23 + i * 3.4 + (row % 2) * 1.7 + (r() - 0.5);
        scute(ctx, x, topAt(body, x) + 1.4 + row * 2.9 + (r() - 0.5) * 0.6, 1.6 * (0.8 + r() * 0.4), 1.1 + row * 0.08, 0, T.scute, r);
      }
      // しっぽの よこの ひくい いた（2れつ。先へ 小さく）
      for (let x = 45, k = 0; x < 102; x += 5.6 - k * 0.16, k++) {
        const top = topAt(body, x);
        const s = look([[45, 1.9], [102, 0.5]], x);
        scute(ctx, x, top + s * 1.1, s, s * 0.6, 0.02, T.scute, r);
        if (x < 90) scute(ctx, x + 2.4, top + s * 3.2, s * 0.86, s * 0.6, 0.02, T.scute, r);
      }
      // かたの とげの つけねの もりあがりと、とげが からだに おとす かげ
      bulge(ctx, -29, 6, 8, 'rgba(255,220,180,0.2)');
      for (const w of [2.4, 5]) stroke(ctx, [[-25, 17.6], [-16, 25], [-6, 31]], 'rgba(46,16,6,0.2)', w);
    });
    // 手前の かたの とげ: むこうの 1本と 上下 さかさまの 同じ まがり（からだの 色より ずっと うすい つの色）
    // （ほそ長く 大きく まげると ゾウの きばや つばさに 見えた ので、みじかく まっすぐに して、つけねの とても 太い 円すいに した。資料の ほねの 長さは 50cm で、絵は かげでも わかる ように すこし 長い）
    horn(ctx, [[-28.6, 6.4], [-21.4, 15], [-12.6, 23], [0.4, 31]], [15.4, 11.8, 6.6, 0.3], T.spike, T.edge, { rings: 4, bare: 6, ew: 0.55, soft: 0.3 });
    // くびの よこの 小さな とげ（かたの とげの ずっと 小さい なかま）
    for (const [x, y, k] of [[-47.4, 19.4, 0.8], [-41.4, 19.8, 1]]) blade(ctx, [x - 2.8 * k, y - 1], [x + 2.8 * k, y - 0.6], [x + 5.4 * k, y + 5 * k], T.spike, T.edge, { ew: 0.4 });
    // くちばし・口・はな・目・あたまの うろこ
    hornBeak(ctx, outline, -67.8, 22.6, 2.8, '88,56,34');
    stroke(ctx, [[-66.2, 23.6], [-61.6, 24], [-55, 22.6], [-51, 21]], 'rgba(36,12,4,0.8)', 0.45);
    shape(ctx, ell(-64, 19.4, 0.8, 0.5, 10, 0.3), 'rgba(28,10,4,0.85)', null);
    dinoEye(ctx, -56, 16.6, 0.9, { iris: '#a8742a', brow: 'rgba(48,18,8,0.5)' });
    const r = seeded(10405);
    for (const [x, y, s] of [[-60.4, 16.8, 0.8], [-58, 14.4, 0.95], [-54.6, 13, 1.1], [-51, 13, 1.2], [-51.8, 17, 0.95]]) scute(ctx, x, y, s * 1.2, s * 0.8, 0.1, T.scute, r);
  },
};

// ---------- スケリドサウルス（真横・左むき・4本あしで あるく） ----------
// 資料の 数字（全長 4m を 178 として 描く。1m ≒ 44）: あたまは 20cm（L の 0.05）と とても 小さい。くび 0.12・どう 0.33・しっぽは はんぶん。
// こしの 高さは L の 0.27 で、かたより 高い。あしは アンキロサウルスより ずっと ほそく、からだの まっすぐ 下に つく（よこへ ひらくと ワニに 見える）。
// よろいは すじの 山の ある 小さな だえんの いた: くびから しっぽまで 何れつも はなれて ならび、あいだに こまかい つぶ。くびと せなかの まんなかには
// 列が ない（2020年の 研究の 要旨）。しっぽは 上・下・よこの 4れつ。大きな とげ・立った いた・しっぽの こぶは ない
const SCELI = (() => {
  const nearF = ikLeg([-24, 8.4, 5], [14.6, 13, 4.4], [2.9, 2.3, 2.3], -30.6, 5, 1);
  const farF = ikLeg([-20.6, 8, 4.6], [14.6, 13, 4.4], [2.7, 2.2, 2.1], -11.4, -14, 1);
  const nearH = ikLeg([15, -3, 7.6], [20.4, 19.6, 6], [4.5, 2.8, 2.8], 8.6, -9, -1);
  const farH = ikLeg([18.6, -3.4, 7], [20.4, 19.6, 6], [3.9, 2.6, 2.6], 31, 14, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-6, 4.2, 25.4, 8.8, -0.13] }, // どう（ほそい。こしへ むかって すこし 上がる。ふかくすると アンキロサウルスに 見えた）
      { e: [14, 0, 14.6, 8.2, -0.04], k: 9 }, // こし（いちばん 高いが、ひくい アーチに する。高く もりあげて くびを 下へ ながすと くびながの りゅうに 見えた）
      { e: [-24, 7, 8, 7.6], k: 6 }, // かた
      { e: [0, 6, 14, 6.4], k: 8 }, // おなかの うしろ（ももの 前の かどを なだらかに する）
      ...chain([[-29, 7, 6.6], [-37, 8.4, 5.1], [-44, 9.8, 4.2]], 4), // くび（ほとんど 水平に 前へ）
      { e: [-50.4, 11.4, 5.8, 4.2, 0.16], k: 1.8 }, // あたま（からだの わりに 小さいが、三角で 高さが ある）
      { e: [-56, 13.6, 3.6, 2.5, 0.3], k: 1.8 },
      { p: [[-57, 11.4], [-59.2, 13], [-60, 14.8, 0], [-59.8, 16.6, 1], [-58.2, 16.1], [-55, 16.1]], k: 0.8 }, // くちばしの 先
      { c: [22, -0.8, 7.2, 31, -1, 4.8], k: 7 }, // しっぽ（とても 長く ほそい）
      ...chain([[28, -1.2, 5.9], [38, -0.8, 5], [54, 0.4, 3.7], [72, 1.6, 2.5], [90, 2, 1.6], [106, 1.4, 0.9], [120, 0, 0.3]], 1),
      ...chain(nearF, 2.6), padFoot(nearF, 3.9, 2.2),
      ...chain(nearH, 5), padFoot(nearH, 4.6, 2.5),
      { e: [nearH[1][0] + 3.6, nearH[1][1] - 6.4, 7.4, 11, -0.36], k: 9 }, // もも（ひざで すこし 前へ ふくらむ。すねから 下は ほそい）
      FLAT,
    ],
    far: [...chain(farF, 2.4), padFoot(farF, 3.6, 2.1), ...chain(farH, 3), padFoot(farH, 4.4, 2.4), FLAT],
  };
})();
const SCELI_TONE = { base: '#d6c595', low: 'rgba(84,70,34,0.42)', high: 'rgba(255,250,224,0.55)', edge: 'rgba(24,30,14,0.6)' };
// からだの 下の ふち（x → y。よろいの 列の 場所を 決める ため。あしは 入れない）
const SCELI_LOW = [[-47, 14.4], [-38, 13.6], [-29, 14], [-20, 14.2], [-6, 13.4], [10, 10.6], [22, 7.8], [36, 4.6], [54, 4.1], [72, 4.1], [90, 3.6], [106, 2.3], [120, 0.3]];
const scelidosaurus = {
  group: 'scelido', level: 3, similar: ['ankylosaurus', 'borealopelta', 'gastonia'],
  box: [-61, -13, 121, 42],
  draw(ctx) {
    const edge = '#141e12';
    const outline = blob(SCELI.body);
    const T = SCELI_TONE;
    groundShadow(ctx, -38, 38);
    paintQuad(ctx, SCELI, {
      edge, far: ['#24361f', '#1e2d1a', '#182416'], skin: ['#28401f', '#3a5a2e', '#567844', '#b8c290'], belly: [5, 19, '206,210,160'],
      muscle: [[10, 5, 10], [-24, 10, 6.4]], dark: [-6, 13, 12], shade: '8,18,6', glow: 'rgba(206,232,170,0.18)',
      seed: 10501, dens: 40, pr: 0.5, nail: '#3a3c28', farNail: '#20281a', nailW: 1.9, fine: 1100,
      behind: () => {
        // せなかの ふちから 出る いた（むこうがわの 列の 先）。つけねは からだに かくれる
        const r = seeded(10502);
        for (let x = -42; x < 112; x += look([[-42, 5.2], [10, 7.2], [112, 4.4]], x) * (0.88 + r() * 0.24)) {
          // すじの ある ひくい いたを よこから 見た 山。とがった 三角を ならべると イグアナや ステゴサウルスの せなかに 見えた ので、高さを ひかえて 先を まるめた
          const h = look([[-42, 1.2], [0, 1.9], [30, 1.8], [112, 0.6]], x) * (0.84 + r() * 0.32);
          const y = topAt(outline, x);
          shape(ctx, [[x - h * 1.7, y + 1.2], [x - h * 0.9, y - h * 0.5], [x + h * 0.4, y - h], [x + h * 1.1, y - h * 0.5], [x + h * 1.5, y + 1.2]], '#c4b483', edge, 0.4);
        }
      },
    }, (body) => {
      const r = seeded(10503);
      backBlotches(ctx, body, 10504, 18, -36, 90, 8, 'rgba(10,24,8,0.3)');
      // 何れつも ならぶ いた: v = からだの 上の ふち 0 → 下の ふち 1
      const row = (v, x0, x1, gap, size, jitter = 0.5) => {
        for (let x = x0; x < x1; x += gap(x) * (0.9 + r() * 0.2)) {
          const top = topAt(body, x);
          const y = top + (look(SCELI_LOW, x) - top) * v;
          const s = size(x) * (0.84 + r() * 0.32);
          const slope = Math.atan2(look(SCELI_LOW, x + 3) - look(SCELI_LOW, x - 3) + topAt(body, x + 3) - topAt(body, x - 3), 12);
          scute(ctx, x, y + (r() - 0.5) * jitter, s * 1.36, s * 0.86, slope + (r() - 0.5) * 0.14, T, r);
        }
      };
      const g = (a, b, c) => (x) => look([[-45, a], [6, b], [112, c]], x);
      row(0.17, -42, 34, g(5.6, 7.8, 6.6), g(1.7, 2.6, 2.1));
      row(0.43, -40, 32, g(5.8, 8, 6.6), g(1.7, 2.5, 2));
      row(0.69, -38, 10, g(6, 8, 6.6), g(1.5, 2.2, 1.8));
      // しっぽ: 上・よこ・下の 列
      row(0.24, 36.6, 106, g(5, 6.2, 3.6), (x) => look([[36, 1.95], [106, 0.6]], x), 0.1);
      row(0.72, 39.4, 100, g(5, 6.4, 3.8), (x) => look([[36, 1.8], [106, 0.5]], x), 0.1);
      // あいだの こまかい つぶ
      ctx.fillStyle = 'rgba(214,204,152,0.5)';
      ctx.beginPath();
      for (let i = 0; i < 170; i++) {
        const x = -44 + r() * 120;
        const top = topAt(body, x);
        const y = top + (look(SCELI_LOW, x) - top) * (0.08 + r() * 0.72);
        const q = 0.22 + r() * 0.22;
        ctx.moveTo(x + q, y);
        ctx.arc(x, y, q, 0, PI * 2);
      }
      ctx.fill();
    });
    // あたま: 小さな くちばし・口・目・うしろの 小さな つの と 3つの いた
    hornBeak(ctx, outline, -60, 14.6, 1.9, '58,56,34');
    stroke(ctx, [[-58.8, 15.6], [-55, 15.7], [-49.6, 14]], 'rgba(10,16,6,0.85)', 0.45);
    shape(ctx, ell(-57.5, 12.6, 0.6, 0.4, 8, 0.3), 'rgba(8,12,4,0.9)', null);
    dinoEye(ctx, -52, 10.4, 0.92, { iris: '#b8902e', brow: 'rgba(10,20,8,0.5)' });
    // うしろの かどの つの 1つい と、その 下の 3つの いた（ここが あると くびながの りゅうには 見えない）
    horn(ctx, [[-48, 8.2], [-45, 6], [-41.4, 4.4]], [3.2, 2.2, 0.4], [T.base, '#e4d6aa', '#f4ecd0'], edge, { n: 10, bare: 1, ew: 0.4 });
    const r = seeded(10506);
    for (const [x, y] of [[-45.8, 10.8], [-43.4, 8.6], [-43.8, 13]]) scute(ctx, x, y, 1.6, 1.15, 0.3, T, r);
  },
};

export const SPECIES = {
  pentaceratops,
  kosmoceratops,
  gastonia,
  borealopelta,
  scelidosaurus,
};

// 見分けポイントの 印の 場所（i18n/zukan/dino.js の marks と 同じ 数・同じ じゅん。絵の はこの 中。null ＝ 2まいめの 絵だけに 印を おく）。
// 詳細ページでは 左右の はしの 番号から ここまで 横に 線が のびる ので、線が 目や ほかの とくちょうの 上を なるべく 通らない ところを えらんだ
// （コスモケラトプスの ほおは、1まいめだと 線が くちばしと 口を よこぎる ので 2まいめだけ）
export const MARK_POINTS = {
  pentaceratops: [[-32, -25], [-74, -16], [-55.4, 19.4], [-51, -40.2]],
  kosmoceratops: [[-54.5, -21], [-77, -7.6], [-76.4, 3.6], null],
  gastonia: [[35.6, 18.4], [-16.6, 1.6], [32, 1.4], [100, 6.8]],
  borealopelta: [[-21, -6.6], [24, 16], [-8, 5], [96, 5.6]],
  scelidosaurus: [[-27, 3], [106, 1.4], [-54.4, 13]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
// 顔の 正面: 1まいめと 同じ 立体の あたまを まっすぐ 前から 見る。15の つのと とげを ぜんぶ かぞえられる。
// からだも まっすぐ 正面に すると、ずんぐりした おもちゃや 仮面・ウシに 見えた ので、からだは ななめ 右うしろへ のびて、
// どう・こし・うしろあし・しっぽが 見える（歩いて いる 恐竜が こちらを 向いた ところ）。長さは 1まいめを 50度 くらい 手前へ まわした めやす
const KOSMO_TURN = (() => {
  const nearH = ikLeg([39, 1, 9], [17, 14, 4.4], [6.2, 4.7, 4.4], 37, -8, -1, 31.8);
  const farH = ikLeg([28, 3, 8], [16, 13, 4.2], [5, 4.2, 4], 25.6, -6, -1, 30.6);
  return {
    far: [...chain(farH, 3), { e: [25, 28.2, 5.2, 2.7], k: 2 }, { p: [[-40, 30.6], [90, 30.6], [90, 60], [-40, 60]], cut: true, k: 0.4 }],
    body: [
      { e: [0, 9, 14.6, 13.6] }, // むね
      { e: [17, 3, 20, 13.6, -0.06], k: 7 }, // どう（ななめ うしろへ のびるので みじかく 見える）
      { e: [36.6, 0.6, 13.4, 12.2], k: 8 }, // こし（いちばん 高い）
      { c: [44, 1, 8.4, 54, 3, 5.4], k: 7 },
      ...chain([[51.4, 2.2, 6.1], [61, 5, 3.9], [69.6, 7.8, 2], [77.4, 10, 0.4]], 0.8), // しっぽ
      ...[1, -1].flatMap((s) => [{ c: [s * 8, 10, 8.4, s * 11.6, 20, 5.4], k: 5 }, { c: [s * 11.6, 20, 5.2, s * 11, 30, 4], k: 2 }, { e: [s * 11.4, 32.2, 5.4, 2.6], k: 2 }]), // まえあし
      ...chain(nearH, 3.4), { e: [36.2, 29, 6, 2.9], k: 2.4 },
      { p: [[-40, 34], [22, 34], [22, 31.8], [90, 31.8], [90, 60], [-40, 60]], cut: true, k: 0.4 },
    ],
  };
})();
kosmoceratops.alt = {
  box: [-37, -30, 78, 37],
  draw(ctx) {
    const { edge, skin } = KH_TONE;
    shape(ctx, ell(14, 32.6, 42, 3, 28), 'rgba(60,50,40,0.14)', null);
    // まるい つめ（x = まんなか、y = じめん）
    const toes = (x, y, w, col) => {
      for (const d of [-1, 0, 1]) {
        const cx = x + d * w * 0.98;
        shape(ctx, [[cx - w * 0.46, y], [cx - w * 0.36, y - w * 0.6], [cx, y - w * 0.82], [cx + w * 0.36, y - w * 0.6], [cx + w * 0.46, y]], col, 'rgba(26,22,14,0.7)', 0.35);
      }
    };
    for (const lg of blob(KOSMO_TURN.far, { all: true })) shape(ctx, lg, vgrad(ctx, 4, 31, ['#2e4640', '#273c36', '#20322d']), edge, 0.5);
    toes(24, 30.6, 2.3, '#242e28');
    const body = blob(KOSMO_TURN.body, { step: 0.9 });
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, 3, 20, ['rgba(222,222,190,0)', 'rgba(222,222,190,0.42)', 'rgba(222,222,190,0)']);
      ctx.fillRect(-20, 3, 100, 17);
      // こし・ももの まるみ（うしろに かげ、上に 光）
      ctx.fillStyle = rgrad(ctx, 45, 8, 17, ['rgba(12,26,22,0.34)', 'rgba(12,26,22,0.16)', 'rgba(12,26,22,0)']);
      ctx.fillRect(28, -9, 34, 34);
      bulge(ctx, 35, -1, 12, 'rgba(214,236,206,0.26)');
      for (const s of [1, -1]) {
        bulge(ctx, s * 12.4, 14, 6, 'rgba(255,250,226,0.2)');
        for (const y of [22.6, 24.8, 27]) stroke(ctx, [[s * 11.4 - 3, y], [s * 11.4, y + 0.9], [s * 11.4 + 3, y]], 'rgba(12,26,22,0.3)', 0.4);
      }
      for (const y of [22.4, 24.6]) stroke(ctx, [[34.4, y], [38, y + 0.9], [41.4, y]], 'rgba(12,26,22,0.3)', 0.4);
      backBlotches(ctx, body, 10214, 12, 24, 68, 8, 'rgba(16,36,34,0.24)', 0.8);
      ctx.fillStyle = rgrad(ctx, 24, 17, 13, ['rgba(8,20,16,0.36)', 'rgba(8,20,16,0)']); // まえあしと うしろあしの あいだの おなかの かげ
      ctx.fillRect(11, 4, 26, 26);
      ctx.fillStyle = rgrad(ctx, 3, 8, 30, ['rgba(8,20,16,0.6)', 'rgba(8,20,16,0.4)', 'rgba(8,20,16,0)']); // あたまと えりかざりが からだに おとす かげ
      ctx.fillRect(-28, -22, 62, 60);
    });
    fineScales(ctx, body, 10213, 600, 0.4, 'rgba(255,248,228,0.13)', 'rgba(12,26,22,0.16)');
    pebbles(ctx, body, 10211, { dens: 60, r: 0.6, dark: 'rgba(12,26,22,0.26)' });
    volume(ctx, body, { dark: 0.2, wide: 3.4, light: 0.07 });
    shape(ctx, body, null, edge, 0.55);
    for (const s of [1, -1]) toes(s * 11.4, 34, 2.9, '#39423a');
    toes(35.2, 31.8, 2.7, '#39423a');
    const H = kosmoHead(ctx, 90, 25, 0, 0, 1);
    shape(ctx, H.skull, null, H.edge, 0.55);
    kosmoFace(ctx, H, 90, 1);
  },
  marks: [[0, 3, -23.6], [1, -21, -9], [2, 0.4, 5.4], [3, -14, 11]],
};

// 上から 見た からだの ぬり（まんなかが あかるく、よこの ふちへ まるく くらく なる）
function paintTop(ctx, B, T, shade, seed) {
  const [, y0, , y1] = bbox(B.outline);
  shape(ctx, B.outline, vgrad(ctx, y0, y1, [T.skin[1], T.skin[2], T.skin[1], T.skin[0]]), null);
  within(ctx, B.outline, () => {
    for (const [t, r] of [[0.24, 15], [0.38, 21], [0.52, 20]]) bulge(ctx, ...B.at(t, -0.3), r, 'rgba(255,246,220,0.16)');
    stroke(ctx, Array.from({ length: 20 }, (_, i) => B.at(i / 19, 0.96)), `rgba(${shade},0.2)`, 7);
    const r = seeded(seed);
    for (let k = 0; k < 34; k++) {
      const [x, y] = B.at(0.1 + r() * 0.82, (r() - 0.5) * 1.5);
      shape(ctx, ell(x, y, 1.6 + r() * 3.4, 0.9 + r() * 1.6, 10, r()), `rgba(${shade},0.17)`, null);
    }
  });
  fineScales(ctx, B.outline, seed + 1, 1300, 0.42, 'rgba(255,248,228,0.14)', `rgba(${shade},0.16)`);
  volume(ctx, B.outline, { dark: 0.2, wide: 5, light: 0.06 });
  shape(ctx, B.outline, null, T.edge, 0.6);
}
// 上から 見た かお: くちばし・はなの あな・よこを むいた 目
function topFace(ctx, B, T, beak) {
  const [x0, y0] = B.at(0, 0);
  within(ctx, B.outline, () => {
    // くちばしの さやは 先だけ。よこからの 絵（hornBeak）と 同じに、うしろの ふちを ぼかす
    ctx.fillStyle = lgrad(ctx, x0 - 2, y0, x0 + 4.4, y0, [`rgba(${beak},0.95)`, `rgba(${beak},0.85)`, `rgba(${beak},0)`]);
    ctx.fillRect(x0 - 5, y0 - 8, 9.4, 16);
    for (const s of [-1, 1]) shape(ctx, ell(...B.at(0.03, s * 0.42), 0.7, 0.45, 9), 'rgba(24,14,4,0.8)', null);
  });
  for (const s of [-1, 1]) {
    const [x, y] = B.at(0.062, s * 0.86);
    shape(ctx, ell(x, y, 1.3, 0.8, 12), T.edge, null);
    shape(ctx, ell(x, y + s * 0.12, 0.85, 0.45, 12), '#a8742a', null);
    shape(ctx, ell(x, y + s * 0.14, 0.42, 0.36, 10), '#120c06', null);
  }
}

// 真上から 見た ガストニア: よこへ つき出す とげの ほんとうの 長さと、こしの よろいが 1まいの たてに なって いる ところを 見せる。
// からだと しっぽを すこし くねらせ、足を まえ・うしろへ ずらして、あるいて いる とちゅうに した（まっすぐだと 木の は や 魚の ほねに 見える）。
// はなさきから しっぽへ なだらかに ほそく すると ワニや トカゲに 見えた ので、みじかく はばの ある あたま・たるの ような どう・こしの すぐ うしろで
// きゅうに ほそく なる しっぽ の 3つを はっきり 分け、とげは どうの 大きな 三角と しっぽの 小さな 三角に 分けた
gastonia.alt = {
  box: [-72, -36, 108, 34],
  draw(ctx) {
    const T = GASTO_TONE;
    const B = topBody([[-68, 3], [-54, 1], [-30, -1], [0, 0], [28, 2], [52, 1], [78, -4], [106, -6]],
      [[0, 6.4], [0.025, 10], [0.06, 13.6], [0.09, 14.2], [0.115, 13.6], [0.15, 20], [0.2, 34], [0.27, 44], [0.38, 48], [0.5, 47], [0.565, 38], [0.61, 24], [0.65, 17.4], [0.74, 12.4], [0.84, 7.8], [0.93, 3.8], [1, 0.6]]);
    const feet = ['#6e5418', '#8a6c28', '#a8883e'];
    for (const [p, q, r] of [[[-34, -9], [-47.4, -16.4], 5], [[-32, 12], [-39.4, 21.6], 5], [[36, -12], [45.4, -18.6], 5.4], [[32, 12], [35, 25], 5.4]]) topFoot(ctx, p, q, r, feet, T.edge, '#5a4a28');
    paintTop(ctx, B, T, '84,56,14', 10310);
    const r = seeded(10312);
    within(ctx, B.outline, () => {
      // こしの よろい（いぼの 輪が すきまなく ならぶ 1まい）
      const shield = [[0.43, 0], [0.445, -0.5], [0.48, -0.74], [0.54, -0.8], [0.595, -0.74], [0.62, -0.4], [0.625, 0], [0.62, 0.4], [0.595, 0.74], [0.54, 0.8], [0.48, 0.74], [0.445, 0.5]].map(([t, v]) => B.at(t, v));
      shape(ctx, shield, 'rgba(246,230,176,0.42)', null);
      within(ctx, shield, () => {
        for (let row = -3; row <= 3; row++) for (let i = 0; i < 6; i++) {
          rosette(ctx, 6 + i * 6.3 + (row & 1) * 3.1 + (r() - 0.5), 1 + row * 5.4 + (r() - 0.5), 2.6, 1, T.scute, r);
        }
      });
      shape(ctx, shield, null, 'rgba(84,56,16,0.45)', 0.6);
      // せなかの いたの 列・くびの 2本の わ・しっぽの 上の いた
      for (let i = 0; i < 6; i++) for (let k = -3; k <= 3; k++) {
        const s = (2.3 - Math.abs(k) * 0.22) * (0.82 + r() * 0.36);
        scute(ctx, ...B.at(0.2 + i * 0.04 + (k & 1) * 0.016 + (r() - 0.5) * 0.008, k * 0.25 + (r() - 0.5) * 0.05), s * 1.1, s * 0.8, 0, T.scute, r);
      }
      for (const t of [0.112, 0.148]) for (let k = 0; k < 4; k++) scute(ctx, ...B.at(t + Math.abs(k - 1.5) * 0.006, (k - 1.5) * 0.46), 2.2, t * 14, 0.1 * (k - 1.5), T.scute, r);
      for (let t = 0.65; t < 0.95; t += 0.036) for (const v of [-0.4, 0.4]) scute(ctx, ...B.at(t, v), look([[0.65, 2], [0.95, 0.7]], t), look([[0.65, 1.4], [0.95, 0.45]], t), 0, T.scute, r);
    });
    // よこの とげ: [t, つけねの はば, 長さ, うしろへ たおす 角度]。左右で すこし ちがえる
    const list = [[0.33, 13, 17, 40], [0.405, 12.6, 16, 43], [0.478, 12, 15, 46], [0.55, 11, 13.4, 50], [0.63, 9.4, 11, 44], [0.69, 8.6, 9.8, 44], [0.745, 7.8, 8.6, 45], [0.797, 6.8, 7.2, 46], [0.845, 5.8, 5.8, 47], [0.888, 4.8, 4.6, 48], [0.925, 3.8, 3.4, 49]];
    for (const s of [-1, 1]) {
      for (const [t0, w, len, deg] of list.slice().reverse()) {
        const t = t0 + (s > 0 ? 0.008 : 0);
        const [x, y] = B.at(t, s * 0.86);
        const a = ((deg + (r() - 0.5) * 7) * PI) / 180;
        blade(ctx, [x - w / 2, y], [x + w / 2, y], [x + Math.sin(a) * len + 1, y + s * Math.cos(a) * len], T.near, T.edge, { bow: 0.1, dip: 0.08 });
      }
      // かたの 大きな 2本（よこからの 絵と 同じ 平たい 三角）
      for (const [t, w, len, dx] of [[0.262, 14, 22, 19], [0.196, 14.6, 25, 17]]) {
        const [x, y] = B.at(t, s * 0.56);
        blade(ctx, [x - w / 2, y], [x + w / 2, y], [x + dx, y + s * len], T.near, T.edge, { bow: 0.14, dip: 0.12, ew: 0.5 });
      }
      // あたまの うしろの かど
      const [hx, hy] = B.at(0.082, s * 0.74);
      blade(ctx, [hx - 2.6, hy], [hx + 2.6, hy], [hx + 4.6, hy + s * 5], T.near, T.edge, { ew: 0.4 });
    }
    topFace(ctx, B, T, '84,62,28');
  },
  marks: [[0, 49.4, -9.6], [1, -30, -24], [2, 21, 1], [3, 98, -5.4]],
};

// 真上から 見た ボレアロペルタ: かたの とげが 左右に 1本ずつ、よこ・うしろへ 出る ところと、よこの おびに ならぶ いたを 見せる
borealopelta.alt = {
  box: [-73, -31, 106, 33],
  draw(ctx) {
    const T = BOREA_TONE;
    const B = topBody([[-70, -3], [-56, -1], [-34, 1], [0, 0], [30, -1], [56, 1], [80, 5], [104, 6]],
      [[0, 5], [0.03, 8.4], [0.065, 12.4], [0.092, 13.4], [0.115, 13.4], [0.15, 19], [0.21, 31], [0.3, 40], [0.42, 42], [0.52, 39], [0.58, 30], [0.64, 20], [0.72, 14.4], [0.82, 9], [0.92, 4.4], [1, 0.6]]);
    const feet = ['#4a2014', '#6e3824', '#8a4c32'];
    for (const [p, q, r] of [[[-34, -8], [-43, -17], 5], [[-36, 8], [-50, 14.4], 5], [[32, -10], [34, -21], 5.4], [[34, 8], [44.6, 16], 5.4]]) topFoot(ctx, p, q, r, feet, T.edge, '#4a2c20');
    paintTop(ctx, B, T, '60,20,6', 10410);
    const r = seeded(10412);
    within(ctx, B.outline, () => {
      // いたの おび: くび 3・かた 1・どう 6。まんなかの 線には おかず、左右に 分ける。どうの 3本めと 6本めは よこまで とどかない（資料）
      const bands = [[0.112, 2, 1.5], [0.137, 2, 1.7], [0.163, 2, 1.9], [0.205, 3, 2.1], [0.25, 3, 2.4], [0.292, 3, 2.5], [0.334, 2, 2.4], [0.376, 3, 2.5], [0.418, 3, 2.4], [0.458, 2, 2.2]];
      for (const [t, n, s0] of bands) {
        const line = (d) => Array.from({ length: 9 }, (_, i) => B.at(t + d + Math.abs(i / 4 - 1) * 0.012, (i / 4 - 1) * 0.98));
        stroke(ctx, line(0.02), 'rgba(60,20,6,0.16)', 1.2);
        for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
          const v = s * (0.15 + k * (t < 0.18 ? 0.42 : 0.29));
          const z = s0 * (0.88 + r() * 0.24) * (1 - k * 0.06);
          scute(ctx, ...B.at(t + Math.abs(v) * 0.012 + (r() - 0.5) * 0.004, v), z, z * 1.12, s * 0.14 * k, T.scute, r);
        }
      }
      // こしの 上は すきまなく
      for (let i = 0; i < 7; i++) for (let k = -4; k <= 4; k++) {
        const z = 1.7 * (0.8 + r() * 0.4);
        scute(ctx, ...B.at(0.487 + i * 0.0185 + (k & 1) * 0.009, k * 0.2 + (r() - 0.5) * 0.04), z, z * 0.92, r() - 0.5, T.scute, r);
      }
      for (let t = 0.63; t < 0.96; t += 0.03) for (const v of [-0.42, 0.42]) scute(ctx, ...B.at(t, v), look([[0.63, 2], [0.96, 0.5]], t), look([[0.63, 1.5], [0.96, 0.4]], t), 0, T.scute, r);
    });
    for (const s of [-1, 1]) {
      // よこの ふちの 小さな いた（とても ひくい。ガストニアの 大きな 三角と まちがえない 大きさに する）と、くびの よこの 小さな とげ
      for (const [t, w, len] of [[0.118, 5.6, 5], [0.152, 6, 6], [0.296, 7.6, 1.6], [0.342, 8, 1.8], [0.39, 7.8, 1.5], [0.436, 8, 1.8], [0.482, 7.4, 1.6], [0.53, 7, 1.7], [0.578, 6.6, 1.6], [0.626, 6, 1.5], [0.674, 5.4, 1.3], [0.722, 5, 1.2], [0.77, 4.4, 1], [0.816, 3.8, 0.8]]) {
        const [x, y] = B.at(t + (r() - 0.5) * 0.008, s * 0.93);
        const small = t > 0.2;
        blade(ctx, [x - w / 2, y], [x + w / 2, y + s * 0.2], [x + w * 0.62, y + s * (len + 0.8)], small ? ['rgba(170,100,66,0)', '#b87a54', '#dcb48a'] : T.spike, T.edge, { bow: 0.16, ew: 0.4 });
      }
      // かたの とげ: よこ・うしろへ。つけねの 太い 円すい（ほそ長い 三日月に すると、せなかに おいた ウシの つのに 見えた）
      const [x, y] = B.at(0.215, s * 0.42);
      horn(ctx, [[x, y], [x + 6, y + s * 9], [x + 13.6, y + s * 16.6], [x + 23.6, y + s * 23]], [17, 12.4, 6.6, 0.3], T.spike, T.edge, { rings: 4, from: B.outline, ew: 0.55, soft: 9 });
    }
    topFace(ctx, B, T, '78,46,26');
  },
  marks: [[0, -24.6, -18], [2, -12.6, -10], [3, 94, 6]],
};
