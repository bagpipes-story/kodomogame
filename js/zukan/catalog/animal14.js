// catalog/animal14.js — どうぶつの ずかん画: ネコ・イヌ・クマ・イタチ ほかの なかま 10種（v0.21.15。30種を 足して 150種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal16.js を 1つに まとめる。
// きまり（v0.21.0〜v0.21.14 で 決まった こと。animal11.js と 同じ）:
// - 見分けポイント（i18n/zukan/animal.js の marks）を 先に 決めて その とおりに 描く。オスと メスで ちがう 種類は オス
// - 先に 資料で 実物の 比率（かたの 高さ・あたまと からだの 長さ・しっぽ・むねの ふかさ）を しらべ、種類ごとに コメントに 書いて その 数字で 組む
// - 組み方は OK の ヒョウ・ピューマ（animal5.js・animal11.js）と 同じ: むね・どう・こしの だえんで どうを くびれさせ、せなかの 線は つつ（c）で
//   引いて こしの だえんの 中で おわらせる（ほそ長い だえんは しりに 四角い かどや こぶを 作る）。くびは あたまへ ほそく、
//   あしは ほねの 長さと 角度（bones）で 歩く すがた。前足は かたの 下、うしろ足は こしの 下（足先を おなかの 下に あつめない）
// - 似た どうぶつと ならべて、図鑑の 見分け方が ひと目で わかる ように 大きく はっきり 描く（v0.21.11「パッと見て ジャガーと ヒョウの 違いが わからん」）
// - 口は とじて まっすぐ（はしを 上げない・きばを 見せない）。こわく しない。毛の ふさは からだの ふちに つける（浮かせない）。見える ところの 手・足は 描く

import {
  PI, ell, shape, stroke, disc, within,
  vgrad, lgrad, rgrad, seeded, bbox,
  volume, snake, furFlow, mEye, blob, chain, bones,
} from '../draw.js';
import { coat, fuzz, band, whiskers, legShade, legBands, farLegs, edgeOf, ground } from './animal2.js';

// ---------- 部品（この ファイルだけ。animal5.js と 同じ もの） ----------

// あたま: 頭骨の だえん＋口先の つつ＋みみ。at = 頭骨の まんなか、r = [前後, 上下]、d = 口先の むき（度。0 = 真左、＋で 下むき）、
// ml = 口先の 長さ、mr = [つけねの 太さ, 先の 太さ]、drop = 口先を 下へ ずらす 量、ears = [{ kind: 'round' | 'point', a, b, … }]。
// L(a, b) = あたまの 中の 場所（a = 前へ、b = 上へ）。かおの 部品は これで 置く（あたまを かたむけても ずれない）
function head({ at, r, d = 0, ml, mr, drop = 0, ears = [], k = 3 }) {
  const t = (d * PI) / 180;
  const f = [-Math.cos(t), Math.sin(t)];
  const u = [-Math.sin(t), -Math.cos(t)];
  const L = (a, b) => [at[0] + a * f[0] + b * u[0], at[1] + a * f[1] + b * u[1]];
  const m0 = L(r[0] * 0.35, -r[1] * 0.2);
  const m1 = L(r[0] * 0.35 + ml, -drop);
  const parts = [{ e: [at[0], at[1], r[0], r[1], -t], k: 6 }, { c: [m0[0], m0[1], mr[0], m1[0], m1[1], mr[1]], k }];
  const earShapes = ears.map((e) => (e.kind === 'round'
    ? ell(...L(e.a, e.b), e.rx, e.ry, 16, -t)
    : [L(e.a - e.w / 2, e.b), L(e.a - e.w * 0.3 + (e.lean ?? 0) * 0.5, e.b + e.h * 0.6), L(e.a + (e.lean ?? 0), e.b + e.h), L(e.a + e.w * 0.36 + (e.lean ?? 0) * 0.4, e.b + e.h * 0.55), L(e.a + e.w / 2, e.b)]));
  ears.forEach((e, i) => parts.push(e.kind === 'round' ? { e: [...L(e.a, e.b), e.rx, e.ry, -t], k: 1.5 } : { p: earShapes[i], k: 1.2 }));
  const mx = r[0] * 0.35 + ml;
  return {
    parts, L, f, u, earShapes, mr, ml, drop, r, at,
    nose: L(mx + mr[1] * 0.72, -drop + mr[1] * 0.3),
    // 口の 線は まっすぐ（口の はしを 上げると わらって 見える）
    mouth: [L(mx + mr[1] * 0.6, -drop - mr[1] * 0.45), L(mx - ml * 0.45, -drop * 0.55 - r[1] * 0.09 - (mr[0] + mr[1]) * 0.225), L(mx - ml * 0.95, -drop * 0.05 - r[1] * 0.19 - mr[0] * 0.45)],
  };
}

// あし: ほねの 長さは じめんまでの 高さ（G − つけね）の わりあいで 決める（bones）。ang = [うえの ほね, したの ほね, 足の むき（＋−）]、rr = 関節の 太さ
const foreLeg = (root, G, ang, rr, k = 1) => {
  const H = (G - root[1]) * k;
  return bones(root, [[H * 0.357, ang[0], rr[0]], [H * 0.41, ang[1], rr[1]], [H * 0.2, ang[2], rr[2]]], G);
};
const hindLeg = (root, G, ang, rr, k = 1) => {
  const H = (G - root[1]) * k;
  return bones(root, [[H * 0.4, ang[0], rr[0]], [H * 0.43, ang[1], rr[1]], [H * 0.27, ang[2], rr[2]]], G);
};

// 四つあしの からだを 組む。S = { G, trunk: [だえん…], neck: [[x, y, r]…], head, nF, fF, nH, fH: 関節の 列, paw: [長さ, 太さ], pawH, tail: 関節の 列（blob に 入れる）, kLeg, extra: blob の 部品 }
function quad(S) {
  const { G } = S;
  // 足: あしの 先の 玉では なく、手くび・かかとから 前へ のびる ひらたい 形（そこは じめんに ぴったり、こうは 前へ ひくく なる）
  const paw = (J, [len, r]) => {
    const [x, , rr] = J[J.length - 1];
    return { p: [[x + rr * 0.75, G], [x - len * 0.5, G + 0.2], [x - len, G], [x - len - r * 0.5, G - r * 0.7], [x - len * 0.82, G - r * 1.5], [x - len * 0.3, G - r * 1.9], [x + rr * 0.3, G - r * 1.7]], k: 1.6 };
  };
  const pawH = S.pawH ?? S.paw;
  const kL = S.kLeg ?? 5;
  return {
    ...S,
    body: [
      ...S.trunk.map((e, i) => (i ? { e, k: S.kTrunk ?? 10 } : { e })),
      ...chain(S.neck, 8),
      ...S.head.parts,
      ...chain(S.nF, kL), paw(S.nF, S.paw),
      ...chain(S.nH, kL), paw(S.nH, pawH),
      ...(S.tail ? chain(S.tail, 3) : []),
      ...(S.extra ?? []),
    ],
    far: [...chain(S.fF, 3), paw(S.fF, S.paw), ...chain(S.fH, 3), paw(S.fH, pawH)],
  };
}

// 四つあしを ぬる: かげ → うしろの もの（behind）→ むこうの みみ・あし → からだ（coat）→ ゆびの すじ → かお（face）
// （animal8.js の 直し: むこうの あしにも もようと 毛なみ、むこうの 足にも ゆびの すじ）
function paint(ctx, Q, { edge, stops, light = [0.3, 0.14], farStops, farEar, behind, pattern, furs, vol, face, shade = 'rgba(60,40,24,0.15)', toes = 'rgba(60,40,24,0.6)', claws = null, shadeLight = 'rgba(255,240,220,0.16)', bulge = 'rgba(255,240,214,0.2)', shadow = null, farPattern = null, farFur = null }) {
  const { G } = Q;
  const body = blob(Q.body);
  const far = blob(Q.far, { all: true });
  const [x0, , x1] = bbox(body);
  const sh = shadow ?? [(x0 + x1) / 2, (x1 - x0) * 0.42];
  ground(ctx, sh[0], G + 0.6, sh[1]);
  behind?.(ctx, body);
  if (farEar) Q.head.earShapes.forEach((E) => shape(ctx, E.map(([x, y]) => [x + farEar.dx, y + (farEar.dy ?? 0)]), farEar.color, edge, 0.45));
  farLegs(ctx, far, farStops, edge, Q.farY0 ?? -8, G);
  if (farPattern || farFur) {
    for (const lg of far) {
      within(ctx, lg, () => {
        farPattern?.(ctx, lg);
        if (farFur) furFlow(ctx, lg, farFur.n ?? 60, farFur.len ?? 1.6, PI / 2, farFur.color, farFur.seed ?? 1, 0.28);
      });
    }
  }
  if (toes) toeLines(ctx, [[Q.fF, Q.paw], [Q.fH, Q.pawH ?? Q.paw]], G, toes, claws ? [claws[0], claws[1] * 0.85, (claws[2] ?? 0.8) * 0.85] : null);
  coat(ctx, body, {
    stops, light,
    pattern: () => {
      pattern?.(ctx, body);
      legShade(ctx, Q.nF.slice(1), shade, shadeLight);
      legShade(ctx, Q.nH.slice(1), shade, shadeLight);
      // かた・ももの 肉の もりあがり
      for (const [x, y, r] of [Q.nF[0], Q.nH[0]]) {
        ctx.fillStyle = rgrad(ctx, x - 1, y + 2, r * 0.95, [bulge, bulge.replace(/[\d.]+\)$/, '0)')]);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
    furs, vol: vol ?? { dark: 0.13, wide: 3.6, light: 0.06 }, edge,
  });
  if (toes) toeLines(ctx, [[Q.nF, Q.paw], [Q.nH, Q.pawH ?? Q.paw]], G, toes, claws);
  face?.(ctx, body);
  return body;
}

// 足の ゆび: ゆびの あいだの すじ（3本）と、ゆびの 上の まるい ふくらみの 光。claws = [色, 長さ, はば] なら つめも
function toeLines(ctx, list, G, toes, claws) {
  for (const [J, [len, r]] of list) {
    const [x] = J[J.length - 1];
    for (const k of [1.0, 0.76, 0.52]) {
      stroke(ctx, [[x - len * k - r * 0.1, G - r * 1.25], [x - len * k - r * 0.34, G - r * 0.6], [x - len * k - r * 0.2, G - 0.5]], toes, 0.5);
      if (claws) stroke(ctx, [[x - len * k - r * 0.5, G - r * 0.5], [x - len * k - r * 0.5 - claws[1], G - 0.4]], claws[0], claws[2] ?? 0.8, false);
    }
    for (const k of [0.88, 0.64, 0.4]) disc(ctx, x - len * k - r * 0.2, G - r * 1.05, r * 0.36, 'rgba(255,250,240,0.13)');
  }
}

// 毛なみの むき（どうは うしろへ、あしは 下へ、あたまは うしろ下へ）
const flow = (belly, headX) => (x, y) => (y > belly ? PI / 2 : x < headX ? 0.45 : 0.12 + (y + 8) * 0.012);

// するどい 目: まゆの もりあがり（目の 上に かぶさる）で 細く する。at = [x, y]、r、col = { iris, brow（まゆの 色）, lid }
function fierceEye(ctx, [x, y], r, { iris, brow, lid = 'rgba(24,14,8,0.95)', pupil = 'round', pr = 0.42, tilt = 0.25 }) {
  mEye(ctx, x, y, r, { iris, pupil, pr, lid: null });
  shape(ctx, [[x - r * 1.5, y - r * 0.35 + tilt * r], [x, y - r * 1.25], [x + r * 1.5, y - r * 0.7 - tilt * r], [x + r * 1.4, y - r * 0.1 - tilt * r], [x, y - r * 0.45], [x - r * 1.3, y + r * 0.2 + tilt * r]], brow, null);
  stroke(ctx, [[x - r * 1.4, y + tilt * r], [x, y - r * 0.6], [x + r * 1.45, y - r * 0.3 - tilt * r]], lid, Math.max(0.5, r * 0.36));
  stroke(ctx, [[x - r * 1.1, y + r * 0.75], [x, y + r * 1.05], [x + r * 1.1, y + r * 0.6]], lid.replace(/[\d.]+\)$/, '0.55)'), 0.4);
}

// はな（口先の 先。くろ・ピンク など）と 口の 線
function muzzleMarks(ctx, H, { nose = '#1a1210', size = 1, mouth = 'rgba(30,14,8,0.85)', mw = 0.5 }) {
  const [nx, ny] = H.nose;
  const s = H.mr[1] * 0.55 * size;
  shape(ctx, [[nx + H.f[0] * s * 0.3 + H.u[0] * s, ny + H.f[1] * s * 0.3 + H.u[1] * s], [nx + H.f[0] * s * 0.9, ny + H.f[1] * s * 0.9], [nx + H.f[0] * s * 0.3 - H.u[0] * s * 0.9, ny + H.f[1] * s * 0.3 - H.u[1] * s * 0.9], [nx - H.f[0] * s * 1.1 - H.u[0] * s * 0.2, ny - H.f[1] * s * 1.1 - H.u[1] * s * 0.2], [nx - H.f[0] * s * 0.9 + H.u[0] * s * 0.9, ny - H.f[1] * s * 0.9 + H.u[1] * s * 0.9]], nose, 'rgba(20,10,6,0.8)', 0.35);
  stroke(ctx, [[nx - H.f[0] * s * 0.2 + H.u[0] * s * 0.5, ny - H.f[1] * s * 0.2 + H.u[1] * s * 0.5], [nx - H.f[0] * s * 0.8 + H.u[0] * s * 0.6, ny - H.f[1] * s * 0.8 + H.u[1] * s * 0.6]], 'rgba(255,255,255,0.35)', 0.4, false);
  if (mouth) stroke(ctx, H.mouth, mouth, mw);
}

// まだら（ふぞろいな まるい 点）を からだの 中に ちらす。keep(x, y) が 0 でない 場所だけ。draw(x, y, v, rnd) で 1つ 描く
function scatter(body, step, seed, keep, draw) {
  const [x0, y0, x1, y1] = bbox(body);
  const r = seeded(seed);
  let row = 0;
  for (let y = y0; y < y1; y += step * 0.86, row++) {
    for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) {
      const px = x + (r() - 0.5) * step * 0.6;
      const py = y + (r() - 0.5) * step * 0.6;
      const v = keep(px, py);
      if (v) draw(px, py, v, r);
      else r();
    }
  }
}

// ぼかした だえん（おなかの 白 など）。はしが 線に ならない ように 中から 外へ うすく する。rgb = '250,240,220'
function glow(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.55})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// あしの 先を べつの 色に ぬる（くろい あし・くつした）。J = 関節の 列、from = どの 関節から、len = 足の 長さ
function sock(ctx, J, from, color, w, len, G) {
  const end = [J[J.length - 1][0] - len, G - 2];
  stroke(ctx, [...J.slice(from).map(([x, y], i) => (i ? [x, y] : [x + (J[from + 1][0] - x) * 0.3, y + (J[from + 1][1] - y) * 0.3])), end], color, w, false);
}

// ふさふさの しっぽ（からだの うしろに 描く）。spine・widths、stops = つけね → 先の 色、rings = [[t0, t1], …]（こい わ）
function bushyTail(ctx, spine, widths, { stops, ring = null, rings = [], dark = 'rgba(40,30,22,0.4)', lightC = 'rgba(250,240,220,0.4)', fz = '#6a5a48', tip = null, seed = 1, len = 4 }) {
  const T = snake(spine, widths, 34);
  const [a, b] = [spine[0], spine[spine.length - 1]];
  shape(ctx, T.outline, lgrad(ctx, a[0], a[1], b[0], b[1], stops), null);
  const n = T.c.length;
  const along = (i0) => {
    const i = Math.max(0, Math.min(n - 1, i0 || 0));
    const p = T.c[Math.max(0, i - 1)];
    const q = T.c[Math.min(n - 1, i + 1)];
    return Math.atan2(q[1] - p[1], q[0] - p[0]);
  };
  within(ctx, T.outline, () => {
    for (const [t0, t1] of rings) {
      const i0 = Math.round(t0 * (n - 1));
      const i1 = Math.round(t1 * (n - 1));
      shape(ctx, [...T.up.slice(i0, i1 + 1), ...T.down.slice(i0, i1 + 1).reverse()].map(([x, y], k) => {
        const c = T.c[Math.min(n - 1, k <= i1 - i0 ? i0 + k : i1 - (k - (i1 - i0) - 1))];
        return [c[0] + (x - c[0]) * 1.4, c[1] + (y - c[1]) * 1.4];
      }), ring, null);
    }
    furFlow(ctx, T.outline, 260, len, (x, y) => along(Math.round(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1) * (n - 1))), dark, seed, 0.35);
    furFlow(ctx, T.outline, 200, len, () => along(Math.round(n / 2)), lightC, seed + 1, 0.3);
  });
  volume(ctx, T.outline, { dark: 0.15, wide: 3 });
  const inRing = (t) => rings.some(([t0, t1]) => t >= t0 && t <= t1);
  const col = (t) => (t < 0.1 ? 'rgba(0,0,0,0)' : tip && t > tip[0] ? tip[1] : inRing(t) ? ring : fz);
  fuzz(ctx, T.up.slice(2), (i) => along(i + 2) - 0.55, col, 260, len, seed + 2, 0.5);
  fuzz(ctx, T.down.slice(2), (i) => along(i + 2) + 0.55, col, 240, len, seed + 3, 0.5);
  if (tip) fuzz(ctx, [T.up[n - 3], T.outline[n + 1], T.down[n - 3]], () => along(n - 1), () => tip[1], 50, len, seed + 4, 0.5);
  return T;
}

// なめらかな しっぽ（からだの うしろに 描く）。blob に 入れると 細い ところの りんかくが かくかく ゆれて 見える ので、snake で 描く。
// spine・widths、stops = つけね → 先の 色、tip = [t0, 色]（先の 色。t0 から 先）、fur = { n, len, color }、rings = [[t0, t1], …]（わ）と ring = 色
function smoothTail(ctx, spine, widths, { stops, edge, tip = null, fur = null, rings = [], ring = null, seed = 1, w = 0.55 }) {
  const T = snake(spine, widths, 44);
  const n = T.c.length;
  const a = spine[0];
  const b = spine[spine.length - 1];
  const along = (i0) => {
    const i = Math.max(0, Math.min(n - 1, i0 || 0));
    const p = T.c[Math.max(0, i - 1)];
    const q = T.c[Math.min(n - 1, i + 1)];
    return Math.atan2(q[1] - p[1], q[0] - p[0]);
  };
  // いちばん 近い 中心線の 点の むき（毛なみ）
  const dirAt = (x, y) => {
    let bi = 0;
    let bd = Infinity;
    for (let i = 0; i < n; i += 2) {
      const d = (T.c[i][0] - x) ** 2 + (T.c[i][1] - y) ** 2;
      if (d < bd) { bd = d; bi = i; }
    }
    return along(bi);
  };
  // しっぽの 一部分（i0〜i1）を おおう 形（上下の ふちを すこし 外へ。外は クリップで 切れる）。
  // （太い 線で ぬると 線の 先の まるい はしが はみ出して わが つながり、しっぽ ぜんぶが こく なる）
  const seg = (i0, i1, end = false) => {
    const g = (P, i) => [T.c[i][0] + (P[i][0] - T.c[i][0]) * 1.3, T.c[i][1] + (P[i][1] - T.c[i][1]) * 1.3];
    const pts = [];
    for (let i = i0; i <= i1; i++) pts.push(g(T.up, i));
    if (end) {
      const e = T.outline[n + 1];
      const c = T.c[n - 1];
      pts.push([c[0] + (e[0] - c[0]) * 2, c[1] + (e[1] - c[1]) * 2]);
    }
    for (let i = i1; i >= i0; i--) pts.push(g(T.down, i));
    return pts;
  };
  shape(ctx, T.outline, lgrad(ctx, a[0], a[1], b[0], b[1], stops), null);
  within(ctx, T.outline, () => {
    for (const [t0, t1] of rings) shape(ctx, seg(Math.round(t0 * (n - 1)), Math.round(t1 * (n - 1))), ring, null);
    if (tip) {
      const i0 = Math.round(tip[0] * (n - 1));
      shape(ctx, seg(Math.max(0, i0 - 4), i0), tip[1].replace(/[\d.]+\)$/, '0.4)'), null);
      shape(ctx, seg(i0, n - 1, true), tip[1], null);
    }
    if (fur) furFlow(ctx, T.outline, fur.n, fur.len, dirAt, fur.color, seed, 0.3);
    if (fur?.light) furFlow(ctx, T.outline, Math.round(fur.n * 0.7), fur.len, dirAt, fur.light, seed + 1, 0.28);
  });
  volume(ctx, T.outline, { dark: 0.14, wide: 2.6 });
  shape(ctx, T.outline, null, edge, w);
  return T;
}

// りんかくの 高さ y での いちばん 左（前）の x（のど・むねの 前の ふちに もようを そわせる）
function leftX(poly, y) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((ay - y) * (by - y) > 0 || ay === by) continue;
    best = Math.min(best, ax + ((bx - ax) * (y - ay)) / (by - ay));
  }
  return best;
}

// りんかくの 高さ y での いちばん 右（うしろ）の x（しりの うしろの ふちに 毛を そわせる）
function rightX(poly, y) {
  let best = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((ay - y) * (by - y) > 0 || ay === by) continue;
    best = Math.max(best, ax + ((bx - ax) * (y - ay)) / (by - ay));
  }
  return best;
}

// みみの 先の ふさげ（みみの 先から みみの むきに のびる 細長い くろい ふさ）。E = みみの 形（point）
function earTuft(ctx, E, len, color = '#1a130f') {
  const base = [(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2];
  const [tx, ty] = E[2];
  const d = Math.hypot(tx - base[0], ty - base[1]) || 1;
  const ux = (tx - base[0]) / d;
  const uy = (ty - base[1]) / d;
  const px = -uy;
  const py = ux;
  // 根もとは みみの 先の 内がわ。先へ とがる 毛の たば（なめらかに なぞると 先が まるく なる ので、まっすぐな 線で とがらせる）
  const P = (a, b) => [tx + ux * a + px * b, ty + uy * a + py * b];
  const tipP = P(len, len * 0.14);
  ctx.beginPath();
  for (const [i, q] of [P(-4.5, 0), P(-1.4, 1), P(len * 0.35, 1), P(len * 0.7, 0.5 + len * 0.08), tipP, P(len * 0.66, -0.2 + len * 0.06), P(len * 0.3, -0.9), P(-1.4, -0.9)].entries()) (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  // 先の ほうの 毛の すじ（すこし ひらく）
  for (const [k, b] of [[0.9, 0.5], [0.84, -0.4], [0.78, 0.9]]) stroke(ctx, [P(len * 0.45, b * 0.4), P(len * k, b + len * 0.1)], color, 0.3);
}

// ---------- ネコの なかま ----------

// マヌルネコ（真横・左むき・ひくく しのび歩く）: とても 長く こい 毛で からだ ぜんたいが まるく 見える（イエネコより ずっと ふかふか）。
// ひろく ひらたい かお、みみは 小さく まるく あたまの よこの ひくい ところ（イエネコの 三角の みみとの いちばんの ちがい）。
// ひとみは まるい（ネコの なかまで めずらしい）。ほおに くろい すじ 2本、ひたいに 小さな くろい 点、あごは 白。太い しっぽに くろい わと くろい 先。
// あしは みじかい。毛は はいいろに 白っぽい 先（しもふり）
// 資料の 数字（Wikipedia 英語版・Britannica・Cat Specialist Group・Felidae Fund）: あたまと からだ 46〜65cm、しっぽ 21〜31cm（からだの 半分）、
// かたの 高さ 30〜35cm（1つの 資料のみ）、「あしが みじかく ずんぐり、毛が とても あつい」
// → かたの 高さ ÷ あたまと からだ ≒ 0.55（毛の ぶん どうが ふかく、あしの 見える ところは みじかい）、しっぽ ÷ あたまと からだ ≒ 0.5。
// v0.21.15 作りなおし（開発者「作りがイマイチ」。係: クマや ビーバーの ような 平らな せなかの かたまりに 柱の あし、小さな かお）:
// OK の ネコ（animal2.js）と 同じ 組み方に する — むね・どう・こし・せなかの だえん、関節で まがる あしの chain と だえんの 足、
// あたまは 多角形。そのうえで あたまを 大きく かおの 前を たいらに、みみは よこの ひくい ところの 小さな まるい でっぱり、
// あしは みじかく（しのび歩きで むねが ひくい）、せなかは まるく もり上げ、りんかく ぜんぶに 長い 毛（ふかふかで まるく 見える）
// この 絵: かたの 高さ（毛こみ）53、あたまと からだ 106（あたま 27）、むねの 下〜じめん 15、しっぽ 48（太さ 16）
// あたまの 部品は HX だけ うしろへ ずらして 置く（どうを みじかく した ぶん）
const PALLAS_HX = 5;
// （3回目: ギャラリーの 小さな カードで かおが まだ 小さく 見えた → あたま・みみ・かおの 部品を まとめて 1.12ばい（あたまの まんなか [-46, -8] から））
const PALLAS_HS = 1.12;
const pallasH = ([x, y]) => [(x + 46) * PALLAS_HS - 46 + PALLAS_HX, (y + 8) * PALLAS_HS - 8];
// かおの 部品を 描く ときの ずらしと 大きさ（pallasH と 同じ 変形）
const pallasHeadT = (ctx) => { ctx.translate(-46 * (1 - PALLAS_HS) + PALLAS_HX, -8 * (1 - PALLAS_HS)); ctx.scale(PALLAS_HS, PALLAS_HS); };
const PALLAS_HEAD = [[-33, -14], [-37, -18.8], [-43, -21.2], [-49.4, -20.8], [-54.6, -18], [-58.4, -13.6], [-60.2, -9], [-60.8, -5.6], [-60.4, -2.4], [-58.4, 0.6], [-54.6, 3], [-48.4, 4.2], [-42.2, 3.4], [-36.4, 0.4], [-32.2, -4.4]].map(pallasH);
const PALLAS = {
  G: 30.6,
  // ネコ（animal2.js）の むね・どう・こし・せなかを 7 下げて（あしが みじかい）、すこし ふとらせる（毛）。せなかは まんなかが すこし 高い
  body: [
    // （2回目: まだ 長い 羊の ように 見えた → どうを みじかく、せなかの まんなかを もり上げて まるく、あたまは かたより ひくく）
    { e: [-22, -1, 14, 16, 0.15] }, // むね・かた
    { e: [2, -3, 23, 12.4], k: 9 }, // どう
    { e: [26, -4, 13.6, 13.6], k: 9 }, // こし・もも
    { e: [3, -13.6, 25, 7.6], k: 9 }, // せなか（まんなかが いちばん 高い）
    ...chain([[-24, -5, 11.6], [-30, -7, 11]], 6), // くび（太く みじかい。あたまは ひくく 前へ）
    { p: PALLAS_HEAD, k: 4 }, // あたま（大きく、かおの 前は たいら）
    { e: [...pallasH([-38.8, -17.8]), 4.2 * PALLAS_HS, 3.2 * PALLAS_HS, -0.5], k: 1.5 }, // 手前の みみ（よこの ひくい ところの 小さな まるい でっぱり）
    // 手前の まえあし（前へ ふみ出す）: かた → ひじ → 手くび → 手
    ...chain([[-25, 6, 8.6], [-27.6, 14.6, 6], [-30.4, 21.4, 4.4], [-33, 27.6, 3.6]], 5),
    { e: [-35, 28.4, 5.4, 2.6], k: 2 },
    // 手前の うしろあし（うしろへ けりだす）: もも → ひざ → かかと → 足の こう → 足
    ...chain([[26, 3, 11.6], [22.4, 14.6, 6.4], [27.6, 19.2, 4.6], [32.4, 22.4, 3.4], [35.2, 27.6, 3.2]], 5),
    { e: [36.8, 28.4, 5.2, 2.5], k: 2 },
  ],
  front: [[-27.6, 14.6, 6], [-30.4, 21.4, 4.4], [-33, 27.6, 3.6]],
  hind: [[22.4, 14.6, 6.4], [27.6, 19.2, 4.6], [32.4, 22.4, 3.4], [35.2, 27.6, 3.2]],
  far: [
    ...chain([[-16, 8, 7.4], [-17, 15, 5.4], [-18.2, 22, 3.8], [-19.2, 27.8, 3.4]], 3),
    { e: [-20.4, 28.6, 4.8, 2.3], k: 2 },
    ...chain([[13, 6, 8.6], [10, 15, 5.4], [14.6, 20.6, 3.8], [15.8, 27.8, 3.2]], 3),
    { e: [17, 28.6, 4.6, 2.3], k: 2 },
  ],
};
const pallasCat = {
  group: 'cat', level: 2, similar: ['cat', 'sandCat', 'lynx'],
  box: [-62, -27, 80, 33],
  draw(ctx) {
    const edge = '#4e463e';
    const P = PALLAS;
    const dark = 'rgba(34,28,24,0.88)';
    const white = 'rgba(250,248,242,0.95)';
    ground(ctx, 4, P.G, 54);
    // ふとい しっぽ（くろい わ 3つと くろい 先。たれて 先が すこし 上がる）
    bushyTail(ctx, [[34, -9], [44, -8], [54, -5.4], [62, -1], [68, 5], [71, 12.4]], [6.6, 8, 8.4, 8.2, 7.6, 6.4], { stops: ['#bfb3a3', '#c6baaa', '#b4a898'], ring: 'rgba(36,30,26,0.82)', rings: [[0.4, 0.47], [0.55, 0.62], [0.7, 0.77], [0.85, 1]], fz: '#aa9e8e', tip: [0.84, '#26201c'], dark: 'rgba(70,60,50,0.3)', lightC: 'rgba(250,246,238,0.45)', seed: 1401, len: 3.8 });
    // むこうの あしと みみ
    farLegs(ctx, blob(P.far, { all: true }), ['#8a7e70', '#7a6e60', '#a09484'], edge, -2, P.G);
    toeLines(ctx, [[[[-19.2, 27.8, 3.4]], [3.2, 2.3]], [[[15.8, 27.8, 3.2]], [3, 2.3]]], P.G, 'rgba(60,50,40,0.45)', null);
    shape(ctx, ell(...pallasH([-35.4, -18.6]), 4 * PALLAS_HS, 3 * PALLAS_HS, 14, -0.5), '#6e6254', edge, 0.45);
    const body = blob(P.body);
    const fdir = (x, y) => (y > 12 && (x < -20 || x > 20) ? PI / 2 : x < -28 ? 0.5 + (y + 8) * 0.02 : 0.12 + (y + 6) * 0.014);
    coat(ctx, body, {
      stops: ['#efe7da', '#d4c6b2', '#b4a48e', '#968570'],
      light: [0.28, 0.12],
      pattern: () => {
        // しもふり: せなかは 白っぽい 毛先、おなか・あしは すこし こい
        ctx.fillStyle = vgrad(ctx, -24, 0, ['rgba(250,246,240,0.42)', 'rgba(250,246,240,0)']);
        ctx.fillRect(-80, -30, 170, 30);
        ctx.fillStyle = vgrad(ctx, 8, 30, ['rgba(110,94,76,0)', 'rgba(110,94,76,0.3)']);
        ctx.fillRect(-80, 8, 170, 24);
        // こしの うしろの うすい たての すじ
        for (const [x, l] of [[13, 11], [18.6, 13], [24, 12], [29.4, 10]]) band(ctx, [[x, -16], [x + 1, -16 + l * 0.5], [x + 1.6, -16 + l]], [0.3, 0.9, 0.3], 'rgba(70,58,44,0.32)');
        // まえあしの うすい しま
        legBands(ctx, P.front, [0.2, 0.5], 'rgba(70,58,44,0.3)', 1.2);
        legShade(ctx, P.front, 'rgba(60,50,40,0.18)');
        legShade(ctx, P.hind, 'rgba(60,50,40,0.18)');
        ctx.save();
        pallasHeadT(ctx);
        // あご・のど・口の まわりは 白（さかいは ぼかす）
        for (const [k, a] of [[1.25, 0.4], [1, 0.95]]) {
          shape(ctx, [[-60.4, -5.4], [-57.6, -6.2], [-53.4, -4.6], [-49.4, -2.4], [-44, -0.6 * k], [-39.6, 2.6 * k], [-42, 6], [-48.4, 5.2], [-54.6, 3.4], [-58.6, 0.8], [-60.8, -2.2]], `rgba(250,248,242,${a})`, null);
        }
        // 目の 上の 白
        shape(ctx, ell(-52.4, -16.4, 3.8, 1.6, 14, -0.15), 'rgba(250,248,242,0.8)', null);
        // ほおの くろい すじ 2本（目の うしろから ほおを ななめ下へ）
        band(ctx, [[-50, -11], [-45.6, -10.4], [-41.4, -9], [-37.6, -7.4]], [0.5, 1.2, 1.1, 0.4], dark);
        band(ctx, [[-51, -7.2], [-46.6, -6], [-42.2, -4], [-38.6, -2.2]], [0.5, 1.2, 1.1, 0.4], dark);
        // ひたいの 小さな くろい 点
        for (const [x, y] of [[-53.4, -18.8], [-51, -19.6], [-48.4, -19.8], [-45.8, -19.6], [-52, -17.4], [-49.6, -17.8], [-47.2, -18.2], [-44.6, -18.2]]) disc(ctx, x, y, 0.6, dark);
        // あたまの まるみの 光
        ctx.fillStyle = rgrad(ctx, -48, -13, 11, ['rgba(255,252,244,0.35)', 'rgba(255,252,244,0)']);
        ctx.fillRect(-60, -26, 24, 26);
        ctx.restore();
      },
      furs: [
        { n: 560, len: 2.6, dir: fdir, color: 'rgba(80,70,60,0.24)', seed: 1402, w: 0.3 },
        { n: 480, len: 2.6, dir: fdir, color: 'rgba(255,252,246,0.42)', seed: 1403, w: 0.3 },
      ],
      vol: { dark: 0.12, wide: 3.4, light: 0.07 },
      edge,
    });
    toeLines(ctx, [[[[-37, 27.6, 3.6]], [3.6, 2.6]], [[[40.2, 27.6, 3.2]], [3.4, 2.5]]], P.G, 'rgba(60,50,40,0.5)', null);
    // ふかふかの 長い 毛（りんかくの ぜんぶ。根もとは ふちの すこし 内がわ）
    const topE = edgeOf(body, -36, 39, 48, true);
    const botE = edgeOf(body, -18, 22, 26, false, 22, 6);
    const chestE = [2, 5, 8, 11, 14].map((y) => [leftX(body, y) + 0.8, y]).filter(([x]) => Number.isFinite(x));
    const rearE = [-12, -7, -2, 3, 8].map((y) => [rightX(body, y) - 0.8, y]).filter(([x]) => Number.isFinite(x));
    fuzz(ctx, topE.map(([x, y]) => [x, y + 0.7]), (i) => -0.5 + i * 0.006, () => 'rgba(200,190,176,0.95)', 190, 3.2, 1404, 0.45);
    fuzz(ctx, topE.map(([x, y]) => [x, y + 0.4]), (i) => -0.45 + i * 0.006, () => 'rgba(150,138,124,0.6)', 60, 2.6, 1408, 0.35);
    if (botE.length > 2) fuzz(ctx, botE.map(([x, y]) => [x, y - 0.7]), () => 1.6, () => 'rgba(146,134,120,0.92)', 90, 3.4, 1405, 0.45);
    if (chestE.length > 2) fuzz(ctx, chestE, () => 2.2, () => 'rgba(236,230,220,0.95)', 50, 3.2, 1406, 0.45);
    if (rearE.length > 2) fuzz(ctx, rearE, () => 0.3, () => 'rgba(190,180,166,0.95)', 50, 3.2, 1409, 0.45);
    ctx.save();
    pallasHeadT(ctx);
    // ほおの ふさふさ（あごの 下・ほおの うしろ。あたまと くびの さかいを 見せる）
    fuzz(ctx, [[-36, -16], [-34.4, -11], [-34, -5], [-35.6, 0]], () => 0.2, () => 'rgba(236,230,220,0.9)', 36, 3, 1410, 0.4);
    fuzz(ctx, [[-54.4, 2.8], [-48.4, 4], [-42.4, 3.2], [-37, 0.6]], () => 1.7, () => 'rgba(240,236,228,0.95)', 40, 3, 1407, 0.4);
    // みみ: うちがわは うすい 色、ふちは 白い 毛
    shape(ctx, ell(-39, -18.2, 2.8, 1.8, 12, -0.5), 'rgba(110,96,84,0.55)', null);
    stroke(ctx, [[-42.8, -18.6], [-41.4, -20.8], [-38.6, -21.4], [-35.8, -20]], 'rgba(246,242,234,0.9)', 0.6);
    // はな（小さく ひらたい かおの 前）・口（とじて まっすぐ）
    shape(ctx, [[-60.8, -6.6], [-59.8, -7.8], [-58.4, -7.2], [-59, -5.6], [-60.4, -5.4]], '#a87a6e', 'rgba(70,40,30,0.6)', 0.3);
    stroke(ctx, [[-60, -3.4], [-57, -3], [-54.4, -2.8]], 'rgba(60,50,44,0.75)', 0.4);
    // まるい ひとみ（きみどりがかった きいろの 目）
    mEye(ctx, -53.4, -12.4, 2.8, { iris: '#c4c048', pupil: 'round', pr: 0.42, ring: 'rgba(40,32,24,0.9)', lid: 'rgba(60,50,40,0.7)' });
    disc(ctx, -52.8, -13.2, 0.6, 'rgba(255,255,255,0.85)');
    whiskers(ctx, -58.4, -4.2, [[-8, -1.4, 0.3], [-8.6, 1, 0.2], [-7.6, 3.2, -0.2]], 'rgba(255,255,255,0.92)', 0.28);
    ctx.restore();
  },
};

// スナネコ（真横・左むき・あるく）: ひろく ひらたい 大きめの あたまに、よこに ひらく 大きな 三角の みみ（根もとが ひろい。せなかがわは こい ちゃいろ）。
// もようの すくない すなの 色（あしに うすい しま）。めじりから ほおへ 赤ちゃいろの すじ。太い しっぽに くろい わ 2つと くろい 先。
// 足の うらまで ふさふさの 毛（あつい すなの 上を あるく）。マヌルネコより 毛が みじかく ほっそり、フェネック（イヌの なかま・とても 大きな みみ）より 口先が みじかい
// 資料の 数字（Wikipedia 英語版・Animal Diversity Web・wildcatconservation.org）: あたまと からだ 39〜52cm、しっぽ 23〜31cm、
// かたの 高さ 24〜36cm、みみ 5〜7cm（ひくく よこに つく）
// → かたの 高さ ÷ あたまと からだ ≒ 0.6、しっぽ ÷ あたまと からだ ≒ 0.6、みみ ÷ かたの 高さ ≒ 0.2。
// v0.21.15 作りなおし（開発者「作りがイマイチ」。係: 長く ふかい 箱に みじかい 柱の あし、小さな みみ）:
// OK の ネコ（animal2.js）と 同じ 組み方（だえんの どう・関節で まがる あし・多角形の あたま）にして、
// どうを みじかく（からだの 長さ ≒ かたの 高さの 1.5ばい）、あたまを 大きく ひろく、みみを 大きな 三角（あたまの 高さの 半分）に
// v0.21.16 4回目（係「ネコの となりで おもい ライオンの 子に 見える。むね・おなかが じめんまでの 3分の2 まで さがり、あしが 切りかぶ」）:
// ネコと 同じ 組み方の まま 比率を 直す — むねの ふかさ ≒ かたの 高さの 45%（おなかの 線は 高く、うしろあしへ 上がる）、
// むねの 下の あしは ネコの 0.9ばい くらい（ネコより みじかいが 切りかぶでは ない）、からだの 長さ ≒ かたの 高さの 1.5ばい、
// ぜんたいに 小さく かるく。あたまは 大きく ひろい まま（からだに くらべて ネコより 大きい）
// この 絵: かたの 高さ 42、むねの ふかさ 19、むねの 下〜じめん 22（ネコ 24）、からだ（むね〜しり）60、あたま 21、しっぽ 40、みみ 9
// あたま・みみ・かおの 部品は 前の 絵の 点（あたまの まんなか [-47, -21]）を 0.84ばいして [-38, -16] へ うつして つかう
const SANDCAT_HS = 0.84;
const sandH = ([x, y]) => [(x + 47) * SANDCAT_HS - 38, (y + 21) * SANDCAT_HS - 16];
const sandHeadT = (ctx) => { ctx.translate(-38 + 47 * SANDCAT_HS, -16 + 21 * SANDCAT_HS); ctx.scale(SANDCAT_HS, SANDCAT_HS); };
const SANDCAT_HEAD = [[-34, -21], [-37.4, -27.6], [-42.6, -31.4], [-48.6, -32], [-54, -30], [-57.8, -26.2], [-59.8, -22.2], [-60, -19.4], [-59.2, -17.2], [-57.2, -15], [-53.6, -12.8], [-48, -11.6], [-41.6, -12.4], [-36.6, -15.4]].map(sandH);
const SANDCAT = {
  G: 30.6,
  body: [
    { e: [-21, -1, 9.4, 9.6, 0.15] }, // むね・かた
    { e: [1, -1.6, 19, 7], k: 8 }, // どう（おなかは うしろあしへ 上がる）
    { e: [20, -2.6, 9.4, 9], k: 8 }, // こし・もも（まるい しり）
    { e: [0, -8.6, 21, 2.6], k: 7 }, // せなか
    ...chain([[-22, -5, 7.4], [-27, -9.6, 6.6], [-31, -12, 6.2]], 5), // くび
    { p: SANDCAT_HEAD, k: 3.4 }, // あたま（大きく ひろい。口先は みじかい）
    // 手前の まえあし（前へ）: かた → ひじ → 手くび → 手
    ...chain([[-23, 1, 6.2], [-25, 9.4, 4.4], [-27.6, 17, 3.2], [-29.8, 23.6, 2.6], [-31.6, 27.8, 2.7]], 4),
    { e: [-33, 28.4, 4, 2.1], k: 1.8 },
    // 手前の うしろあし（うしろへ けりだす）: もも → ひざ → かかと → 足の こう → 足
    ...chain([[20, -1, 8.4], [17, 9, 4.8], [22.4, 14.6, 3.6], [27, 19.4, 2.6], [29.6, 27.4, 2.5]], 4),
    { e: [31, 28.4, 3.9, 2], k: 1.8 },
  ],
  front: [[-25, 9.4, 4.4], [-27.6, 17, 3.2], [-29.8, 23.6, 2.6], [-31.6, 27.8, 2.7]],
  hind: [[17, 9, 4.8], [22.4, 14.6, 3.6], [27, 19.4, 2.6], [29.6, 27.4, 2.5]],
  far: [
    ...chain([[-16, 2, 5.6], [-17, 10, 4.2], [-18.2, 19, 3], [-19.2, 27.8, 2.7]], 3),
    { e: [-20.2, 28.6, 3.8, 1.9], k: 2 },
    ...chain([[11, 0, 6.8], [9, 9.6, 4.4], [13, 17.6, 3], [14.2, 27.8, 2.5]], 3),
    { e: [15.2, 28.6, 3.8, 1.9], k: 2 },
  ],
  // しっぽ（ひくく うしろへ たれ、先は すこし 上がる。太い）
  tailSpine: [[26, -8], [34, -7.4], [41, -4], [46, 1.6], [48.6, 8.4], [49, 15.6], [48, 22]],
  tailW: [3.8, 3.7, 3.6, 3.5, 3.4, 3.2, 2.9],
};
// 大きな 三角の みみ（根もとが ひろく、先は すこし うしろへ。あたまの 高さの 半分）
const SANDCAT_EAR = [[-37.2, -27.6], [-38, -34.4], [-39.8, -41.4], [-42.8, -37.8], [-45.8, -34], [-48.4, -31.2]].map(sandH);
const sandCat = {
  group: 'cat', level: 2, similar: ['cat', 'pallasCat', 'fennec'],
  box: [-56, -35, 54, 33],
  draw(ctx) {
    const edge = '#5a4228';
    const S = SANDCAT;
    const G = S.G;
    ground(ctx, -2, G, 40);
    smoothTail(ctx, S.tailSpine, S.tailW, { stops: ['#dcc296', '#d2b688', '#c4a878'], edge, rings: [[0.56, 0.63], [0.7, 0.77]], ring: 'rgba(52,38,24,0.88)', tip: [0.85, 'rgba(32,22,14,0.96)'], fur: { n: 90, len: 1.6, color: 'rgba(130,96,56,0.22)', light: 'rgba(255,246,226,0.3)' }, seed: 1417 });
    farLegs(ctx, blob(S.far, { all: true }), ['#b49464', '#a88a5c', '#c6a87a'], edge, -2, G);
    for (const y of [15, 19.6]) stroke(ctx, [[-22, y], [-15, y + 0.6]], 'rgba(110,80,44,0.35)', 1);
    // むこうの みみ（すこし うしろに のぞく。せなかがわの こい 色）
    shape(ctx, SANDCAT_EAR.map(([x, y]) => [x + 3.4, y + 0.6]), '#7a5c3a', edge, 0.45);
    const body = blob([...S.body, { p: SANDCAT_EAR, k: 1.2 }]);
    const fdir = (x, y) => (y > 7 && (x < -18 || x > 14) ? PI / 2 : x < -30 ? 0.45 + (y + 16) * 0.02 : 0.1 + (y + 6) * 0.014);
    coat(ctx, body, {
      stops: ['#f8ebcc', '#e8d0a2', '#d2b480', '#b69664'],
      light: [0.26, 0.12],
      pattern: () => {
        // おなか・のど・あごは 白っぽい（さかいは ぼかす）
        glow(ctx, 0, 3, 17, 3.4, '252,246,232', 0.8);
        ctx.save();
        sandHeadT(ctx);
        // あご・口の まわり・のどの 上は 白っぽい（むねの 前までは のばさない: たての すじに 見える）
        for (const [k, a] of [[1.2, 0.4], [1, 0.85]]) {
          shape(ctx, [[-60.4, -17.8], [-57.6, -17.8], [-53.4, -16.6], [-48, -15 * k], [-42, -13.4 * k], [-38, -13], [-41, -11.4], [-47, -11], [-53, -12], [-58, -13.8], [-60.6, -15.6]], `rgba(252,246,234,${a})`, null);
        }
        // 目の まわりの 白
        shape(ctx, ell(-52.6, -22.6, 3.6, 2.8, 14, -0.15), 'rgba(252,248,240,0.75)', null);
        // めじりから ほおへ 赤ちゃいろの すじ
        band(ctx, [[-50.4, -21.8], [-46.6, -20.6], [-42.6, -19.2], [-39, -18.4]], [0.5, 1, 0.9, 0.3], 'rgba(178,110,58,0.75)');
        ctx.restore();
        // あしの うすい しま（手前の あし。ひじ・ひざの 下）
        legBands(ctx, S.front, [0.14, 0.36, 0.58], 'rgba(130,92,50,0.4)', 1.2);
        legBands(ctx, [[20, 2, 7], ...S.hind], [0.2, 0.4], 'rgba(130,92,50,0.4)', 1.3);
        legShade(ctx, S.front, 'rgba(110,80,40,0.16)');
        legShade(ctx, S.hind, 'rgba(110,80,40,0.16)');
        // かたと ももの ふくらみ・あたまの まるみの 光
        for (const [x, y, r, a] of [[-19, -5, 8, 0.22], [20, -6, 8, 0.22], [-39, -18, 8, 0.35]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(255,248,230,${a})`, 'rgba(255,248,230,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // みみ: せなかがわ（ふち・先）は こい ちゃいろ、うちがわは 白っぽい 毛（あたまの 上の ふちより 上だけ）
        within(ctx, SANDCAT_EAR, () => {
          ctx.save();
          sandHeadT(ctx);
          shape(ctx, SANDCAT_EAR.map(([x, y]) => [(x + 47) / SANDCAT_HS - 47, (y + 21) / SANDCAT_HS - 21]), lgrad(ctx, -42.6, -31, -39.8, -41.4, ['#d6b886', '#a88660', '#4a3420']), null);
          shape(ctx, [[-39.6, -32.4], [-40.4, -38.6], [-45, -32.6]], 'rgba(250,240,220,0.9)', null);
          for (const [a, b] of [[[-40.4, -32.6], [-40.8, -36.8]], [[-42, -32.6], [-41.6, -36]], [[-43.4, -32.6], [-42.6, -35]]]) stroke(ctx, [a, b], 'rgba(200,170,130,0.75)', 0.25, false);
          stroke(ctx, [[-37.6, -30.4], [-38, -34.4], [-39.8, -41.4]], 'rgba(60,40,22,0.8)', 1.6);
          ctx.restore();
        });
      },
      furs: [
        { n: 460, len: 1.7, dir: fdir, color: 'rgba(140,104,60,0.22)', seed: 1412, w: 0.28 },
        { n: 340, len: 1.7, dir: fdir, color: 'rgba(255,248,230,0.34)', seed: 1413, w: 0.28 },
      ],
      vol: { dark: 0.12, wide: 3.2, light: 0.08 },
      edge,
    });
    toeLines(ctx, [[[[-31.6, 27.8, 2.7]], [2.8, 2.1]], [[[29.6, 27.4, 2.5]], [2.7, 2]]], G, 'rgba(110,80,44,0.5)', null);
    // 足の うらの ふさふさの 毛（足の 下の ふちから すこし はみ出る）
    for (const [x0, x1] of [[-36.6, -29.4], [27.4, 34.6], [-23.8, -16.6], [11.6, 18.8]]) {
      fuzz(ctx, [[x1, G - 0.6], [(x0 + x1) / 2, G - 0.4], [x0, G - 0.6]], () => PI / 2 + 0.7, () => 'rgba(238,222,192,0.95)', 22, 1.8, 1418 + Math.round(x0), 0.35);
    }
    ctx.save();
    sandHeadT(ctx);
    // ほおの 毛（あごの うしろ）
    fuzz(ctx, [[-53.4, -13], [-47.6, -11.8], [-41.4, -12.4]], () => 1.9, () => 'rgba(246,236,214,0.95)', 24, 2.2, 1419, 0.35);
    // はな・口（とじて まっすぐ）
    shape(ctx, [[-60.6, -20.6], [-59.6, -21.8], [-58.2, -21.2], [-58.8, -19.6], [-60.2, -19.4]], '#c08a7a', 'rgba(90,40,30,0.6)', 0.3);
    stroke(ctx, [[-59.6, -17.4], [-56.6, -16.6], [-53.8, -16.2]], 'rgba(70,50,36,0.75)', 0.4);
    mEye(ctx, -52.8, -23, 2.3, { iris: '#bcb45c', pupil: 'slit', pr: 0.34, ring: 'rgba(60,44,26,0.9)', lid: 'rgba(90,66,40,0.7)' });
    disc(ctx, -52.3, -23.6, 0.5, 'rgba(255,255,255,0.85)');
    whiskers(ctx, -58, -18, [[-9, -1.6, 0.4], [-10, 1, 0.2], [-8.6, 3.6, -0.2]], 'rgba(255,255,255,0.92)', 0.28);
    ctx.restore();
  },
};

// ウンピョウ（真横・左むき・あるく）: くもの ような 大きな まだら（ふちが くろく、中は すこし こい はいいろがかった ちゃいろ）。
// ヒョウの ばらの 花の わ・ジャガーの わの 中の 点との ちがい: まだらが ずっと 大きく、ななめに のびた ふぞろいな 形。
// とても 長く 太い しっぽ（からだと 同じ くらい。こい わ）。みじかく 太い あしと 大きな 足。あたまから くびへ くろい すじ。
// あたま・あしには 小さな くろい 点
// 資料の 数字（Wikipedia 英語版・Britannica・Animal Diversity Web・National Zoo）: あたまと からだ 69〜108cm（オス 81〜108）、
// しっぽ 61〜91cm（からだと ほぼ 同じ）、かたの 高さ 50〜55cm。あしは ほかの 大きな ネコより みじかく、うしろあしの ほうが 長い
// → かたの 高さ ÷ あたまと からだ ≒ 0.55、しっぽ ÷ あたまと からだ ≒ 0.85。
// この 絵: かたの 高さ 64、あたまと からだ 140（どう 112・あたま 28）、むねの 下〜じめん 24、しっぽ 108、こしは かたより 2 高い
const CLOUDED = (() => {
  const G = 38;
  const H = head({ at: [-67, -14], r: [12.4, 11], d: 8, ml: 10, mr: [8.6, 6.6], drop: 3, ears: [{ kind: 'round', a: -5, b: 10.6, rx: 3, ry: 3.2 }] });
  return quad({
    G, head: H,
    trunk: [[-30, -4, 17, 18], [4, -8, 30, 12], [40, -8, 15.4, 16.6]],
    extra: [{ c: [-28, -19.4, 5.4, 34, -21.6, 5.4], k: 10 }],
    neck: [[-35, -10, 14.4], [-49, -12.6, 12.8], [-59, -13.6, 11.6]],
    nF: foreLeg([-35, 0, 14], G, [14, -24, -1], [10.4, 6.6, 5.4]),
    fF: foreLeg([-28, 0, 13], G, [30, 14, 1], [9.8, 6.2, 5]),
    nH: hindLeg([42, -4, 15], G, [-8, 50, 1], [10.4, 5.8, 5]),
    fH: hindLeg([35, -4, 14], G, [-40, 36, -1], [9.8, 5.4, 4.6]),
    paw: [12.8, 5.4], pawH: [11.8, 5],
    tailSpine: [[50, -15], [64, -11], [76, -3], [84, 9], [90, 21], [98, 28], [110, 30], [120, 26], [126, 19]],
    tailW: [7.6, 7.4, 7.2, 7, 6.8, 6.6, 6.4, 6.2, 5.4],
  });
})();
// くもの ような まだら 1つ（ふぞろいな 多角形。中を ぬって、ふちを とぎれとぎれの くろい 線で なぞる）
function cloud(ctx, x, y, rx, ry, rot, r, fill, rim, w) {
  const n = 9;
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * PI * 2;
    const s = 0.66 + r() * 0.56;
    const px = Math.cos(a) * rx * s;
    const py = Math.sin(a) * ry * s;
    pts.push([x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)]);
  }
  // 角を まるめる（チャイキン法 2回。そのままだと 六角形の ような かたい 形に 見える）
  let P = pts;
  for (let it = 0; it < 2; it++) {
    const Q = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i];
      const b = P[(i + 1) % P.length];
      Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    P = Q;
  }
  shape(ctx, P, fill, null);
  // 中は うすい（ふちの 近くだけ こい。ヒョウの ばらの 花の 中の こい 色との ちがい）
  shape(ctx, P.map(([px, py]) => [x + (px - x) * 0.58 + 0.4, y + (py - y) * 0.52 + 0.3]), 'rgba(206,176,128,0.62)', null);
  // ふちは とぎれとぎれの くろ（うしろがわ ほど 太い）
  const m = P.length;
  for (let k = 0; k < m; k += 4) {
    if (r() < 0.14) continue;
    const seg = [];
    for (let j = 0; j <= 4; j++) seg.push(P[(k + j) % m]);
    const back = (seg[2][0] - x) / (rx + 0.01);
    stroke(ctx, seg, rim, w * (0.8 + Math.max(0, back) * 0.6 + r() * 0.3));
  }
}
const cloudedLeopard = {
  group: 'cat', level: 2, similar: ['leopard', 'jaguar', 'snowLeopard'],
  box: [-90, -36, 132, 42],
  draw(ctx) {
    const edge = '#4a3418';
    const H = CLOUDED.head;
    const black = 'rgba(26,18,10,0.92)';
    const spot = (x, y, v, r) => shape(ctx, ell(x, y, (0.9 + r() * 0.5) * v, (0.8 + r() * 0.4) * v, 8, r() * 3), 'rgba(26,18,10,0.85)', null);
    paint(ctx, CLOUDED, {
      edge,
      stops: ['#eedab4', '#d8bc8e', '#bc9a6e', '#987852'],
      farStops: ['#8c6e48', '#a2845a', '#b4966c'],
      farEar: { dx: 3.2, dy: 0.5, color: '#4a3820' },
      shade: 'rgba(70,46,20,0.16)',
      farPattern: (c, lg) => scatter(lg, 4.4, 1426, () => 0.8, spot),
      farFur: { n: 50, color: 'rgba(100,72,36,0.22)', seed: 1427 },
      behind: () => smoothTail(ctx, CLOUDED.tailSpine, CLOUDED.tailW, { stops: ['#ccac80', '#c4a478', '#b89a70'], edge, rings: [[0.3, 0.36], [0.42, 0.48], [0.54, 0.6], [0.66, 0.72], [0.78, 0.84]], ring: 'rgba(30,22,14,0.82)', tip: [0.9, 'rgba(26,18,10,0.92)'], fur: { n: 160, len: 1.8, color: 'rgba(90,64,30,0.24)', light: 'rgba(255,244,220,0.24)' }, seed: 1428 }),
      pattern: (c, body) => {
        ctx.fillStyle = vgrad(ctx, -30, -8, ['rgba(130,96,52,0.3)', 'rgba(130,96,52,0)']);
        ctx.fillRect(-110, -40, 240, 32);
        glow(ctx, 4, 2, 30, 6, '250,242,226', 0.75);
        shape(ctx, [[-64, -4], [-54, -2], [-47, 4], [-44, 14], [-50, 9], [-56, 3], [-64, 0]], 'rgba(250,244,230,0.85)', null);
        // くもの まだら（かた・どう・こし。ななめに のびた 大きな 形）
        const r = seeded(1421);
        const cells = [[-33, -12, 8.4, 5, -0.6], [-22, 0, 7.4, 4.6, -0.8], [-13, -15, 9, 5.2, -0.35], [-1, -3, 8.6, 5.4, -0.6], [10, -16, 9.6, 5, -0.2], [22, -3, 8.6, 5.6, -0.5], [32, -17, 8.4, 4.8, -0.2], [42, -5, 7.8, 5.8, -0.9], [49, -18, 5.8, 4, -0.4], [-31, 8, 5.4, 3.6, -0.4], [7, 8, 6.6, 3.4, -0.2], [30, 9, 5.8, 3.6, -0.6]];
        for (const [x, y, rx, ry, rot] of cells) cloud(ctx, x, y, rx, ry, rot, r, 'rgba(112,84,52,0.78)', black, 1.5);
        // あたま・くび・あしの 小さな 点
        scatter(body, 4.4, 1422, (x, y) => (x < -46 && x > -78 && y < 4 ? 0.75 : y > 16 ? 0.8 : 0), spot);
        // くびの 上の くろい すじ 2本（あたまの うしろから かたへ）
        const neckTop = edgeOf(body, -60, -30, 12, true);
        if (neckTop.length > 2) for (const [o, w] of [[1.8, 1.4], [5, 1.3]]) band(ctx, neckTop.map(([x, y]) => [x, y + o]), neckTop.map((_, i, A) => w * (0.3 + 0.7 * Math.sin((PI * (i + 0.5)) / A.length))), black);
        // かお: 口の まわり・あごは 白、目の うしろへ のびる くろい すじ
        shape(ctx, [H.L(20, -1.4), H.L(12, -1), H.L(6, -4), H.L(-1, -10.4), H.L(5, -12), H.L(13, -9.6), H.L(20, -6)], 'rgba(252,246,232,0.94)', null);
        band(ctx, [H.L(3, 2), H.L(-1, 1.2), H.L(-6, -0.4), H.L(-10, -1.8)], [0.5, 1.1, 1, 0.4], black);
      },
      furs: [
        { n: 520, len: 1.8, dir: flow(6, -60), color: 'rgba(100,72,36,0.22)', seed: 1423 },
        { n: 360, len: 1.8, dir: flow(6, -60), color: 'rgba(255,244,220,0.3)', seed: 1424 },
      ],
      face: () => {
        shape(ctx, ell(...H.L(-4.6, 10.4), 1.8, 2, 10), 'rgba(250,232,196,0.6)', null);
        stroke(ctx, [H.L(-7.6, 9.4), H.L(-6.8, 13.2), H.L(-3.8, 14)], 'rgba(40,24,10,0.7)', 1);
        muzzleMarks(ctx, H, { nose: '#b87a6a', size: 0.85, mw: 0.55 });
        fierceEye(ctx, H.L(5.4, 4.2), 2, { iris: '#a8a050', brow: '#c8a272', tilt: 0.28 });
        for (const [a, b] of [[17, -2.6], [14.6, -3.2], [12.2, -3.4], [16, -5], [13.6, -5.4]]) disc(ctx, ...H.L(a, b), 0.38, 'rgba(40,24,14,0.75)');
        const [wx, wy] = H.L(15, -4);
        whiskers(ctx, wx, wy, [[-9, -1.6, 0.4], [-10, 1, 0.2], [-9, 3.6, -0.2]], 'rgba(255,255,255,0.92)', 0.3);
      },
    });
  },
};

// ---------- ハイエナ・イヌの なかま ----------

// シマハイエナ（真横・左むき・あるく）: はいいろがかった クリームいろの からだに、たての くろい しま（どう）と よこの しま（あし）。
// くびの うしろから こしまで ながい たてがみ（はいいろで 先が くろい。こわい とき 立てる）。とがった 大きな みみ（ブチハイエナの まるい みみとの ちがい）。
// かたが 高く こしが ひくい（せなかが うしろへ さがる）。のどが くろい。口先は こい はいいろ。ふさふさの しっぽ
// 資料の 数字（Wikipedia 英語版・Animal Diversity Web・IUCN Hyaenidae Specialist Group）: かたの 高さ 60〜80cm（ふつう 65〜75）、
// あたまと からだ 85〜130cm（ふつう 100〜115）、しっぽ 25〜40cm、たてがみの 毛 15〜22cm（立てると からだが 3わり 大きく 見える）
// → かたの 高さ ÷ あたまと からだ ≒ 0.65、しっぽ ÷ あたまと からだ ≒ 0.3、たてがみ ÷ かたの 高さ ≒ 0.25。
// この 絵: かたの 高さ 70（たてがみ こみ 76）、あたまと からだ 108（どう 82・あたま 26）、こしは かたより 9 ひくい、しっぽ 30、みみ 13、たてがみ 6
// あしの ふぞろいな しま。J = 関節の 列、list = [[t（あしの 上から 何わり）, 太さ, from, to（あしの はばの どこから どこまで。−1 = 前の ふち、1 = うしろの ふち）, かたむき]]
function legStripes(ctx, J, list, color) {
  const L = [0];
  for (let i = 1; i < J.length; i++) L.push(L[i - 1] + Math.hypot(J[i][0] - J[i - 1][0], J[i][1] - J[i - 1][1]));
  for (const [t, w, from, to, tilt] of list) {
    const d = t * L[L.length - 1];
    let i = 1;
    while (i < J.length - 1 && L[i] < d) i++;
    const u = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
    const x = J[i - 1][0] + (J[i][0] - J[i - 1][0]) * u;
    const y = J[i - 1][1] + (J[i][1] - J[i - 1][1]) * u;
    const r = (J[i - 1][2] + (J[i][2] - J[i - 1][2]) * u) * 1.3;
    const a = Math.atan2(J[i][1] - J[i - 1][1], J[i][0] - J[i - 1][0]);
    const [nx, ny] = [Math.cos(a + PI / 2), Math.sin(a + PI / 2)];
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const P = (f) => [x - nx * r * f + dx * tilt * f, y - ny * r * f + dy * tilt * f];
    band(ctx, [P(from), P((from + to) / 2), P(to)], [w * 0.35, w * 0.6, w * 0.3], color);
  }
}

const HYENA = (() => {
  const G = 44;
  const H = head({ at: [-53, -22], r: [10.4, 9.6], d: 14, ml: 10.4, mr: [7, 5], drop: 2.4, ears: [{ kind: 'point', a: -3, b: 7.4, w: 8.4, h: 13, lean: -1.8 }] });
  return quad({
    G, head: H,
    trunk: [[-24, -10, 15, 16.4], [2, -10, 22, 11.4], [25, -6, 12.4, 12.6]],
    extra: [{ c: [-23, -21, 5.4, 26, -13.4, 5], k: 10 }],
    neck: [[-30, -17, 12], [-40, -21, 10.4], [-47, -22, 9.6]],
    // （係の 見なおし: あしが 柱の ように 太い → ひじ・ひざから 下を ほそく。かたの 高さは そのまま）
    nF: foreLeg([-27, -4, 10], G, [12, -18, -1], [6.2, 3.7, 3.1]),
    fF: foreLeg([-21, -4, 9.4], G, [26, 12, 1], [5.8, 3.5, 2.9]),
    nH: hindLeg([27, 0, 10.4], G, [-10, 48, 1], [6.6, 3.6, 3.1]),
    fH: hindLeg([21, 0, 9.8], G, [-36, 30, -1], [6.2, 3.4, 2.9]),
    paw: [7.6, 3.2],
  });
})();
const stripedHyena = {
  group: 'hyena', level: 3, similar: ['hyena', 'africanWildDog', 'wolf'],
  box: [-74, -48, 56, 46],
  draw(ctx) {
    const edge = '#3a3028';
    const H = HYENA.head;
    const black = 'rgba(28,22,18,0.82)';
    const fdir = flow(6, -48);
    let maneE = null;
    paint(ctx, HYENA, {
      edge,
      stops: ['#ece6d8', '#d6ccb8', '#bcb09a', '#9c907a'],
      farStops: ['#8e826e', '#a09480', '#b0a48e'],
      farEar: { dx: 3, dy: 0.5, color: '#6e6252' },
      shade: 'rgba(60,50,36,0.16)',
      // むこうの あしの しまも ふぞろいに（上は 太く 下は ほそく、ところどころ とぎれる）
      farPattern: (c, lg) => {
        const [x0, , x1] = bbox(lg);
        const r = seeded(Math.round(x0 * 7) + 1438);
        for (const [y, w] of [[9, 1.6], [14.4, 1.3], [20, 1], [26, 0.75], [31.6, 0.5]]) {
          if (r() < 0.22) continue;
          const t = (r() - 0.5) * 1.6;
          const wd = x1 - x0;
          stroke(ctx, [[x0 - 1 + r() * wd * 0.45, y + t], [(x0 + x1) / 2, y + 0.4], [x1 + 1 - r() * wd * 0.45, y - t + 0.6]], 'rgba(30,24,18,0.55)', w);
        }
      },
      farFur: { n: 50, color: 'rgba(80,70,56,0.22)', seed: 1431 },
      // ふさふさの しっぽ（たれて、先は くろっぽい）
      behind: () => bushyTail(ctx, [[33, -13], [40, -7], [44, 1], [45, 10]], [3.8, 5.6, 5.8, 4.2], { stops: ['#c8bca6', '#b4a88e', '#6a5e4e', '#2e2620'], fz: '#9c907a', tip: [0.75, '#2a221c'], dark: 'rgba(50,40,30,0.4)', lightC: 'rgba(250,244,232,0.35)', seed: 1432, len: 3.4 }),
      pattern: (c, body) => {
        maneE = edgeOf(body, -45, 31, 44, true);
        // からだの たての くろい しま（係の 見なおし: 同じ はばで まっすぐ ならぶと バーコードに 見える →
        // 太さ・あいだ・長さを ふぞろいに、すこし ゆれて うしろへ ななめ、両はしは ほそく、
        // わき（下の ほう）で こく、せなか（上）へ うすく きえる。ところどころ とぎれる）
        const rs = seeded(1439);
        const flank = [[-18.6, -19, 2, 1.7], [-12.4, -16, 4, 1.1], [-7, -20, 1, 2], [-0.6, -15, 3.4, 1], [6.4, -18, 2, 1.6], [11.6, -13.4, 4.4, 0.9], [17.4, -15, 5, 1.4], [23.6, -11, 6, 0.9]];
        flank.forEach(([x, y0, y1, w], k) => {
          const ph = rs() * PI * 2;
          const at = (t) => [x + 2.2 * t + 0.8 * Math.sin(t * PI * 1.6 + ph), y0 + (y1 - y0) * t];
          // （上の はしは うすく ぼかす: こさは 上から 下への グラデーション。2つに 分けて かさねると つなぎめが こく なる）
          const fade = k > 5 ? 0.75 : 1;
          const col = vgrad(ctx, y0, y1, [`rgba(28,22,18,${0.22 * fade})`, `rgba(28,22,18,${0.8 * fade})`, `rgba(28,22,18,${0.86 * fade})`]);
          const seg = (t0, t1) => {
            const ts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => t0 + (t1 - t0) * u);
            // （両はしも ある 程度の 太さで おわらせる。先を とがらせると 刃や きばの ように 見える）
            band(ctx, ts.map(at), ts.map((t) => w * 1.3 * (0.6 + 0.55 * Math.sin(PI * t))), col);
          };
          if (rs() < 0.45) { const g = 0.52 + rs() * 0.14; seg(0, g); seg(g + 0.1, 1); } else seg(0, 1);
        });
        // くびの よこの しま 2本（ふぞろいな 太さ）
        band(ctx, [[-38.4, -27], [-37.6, -22], [-36.4, -17], [-35, -12]], [0.6, 1.2, 1, 0.6], 'rgba(28,22,18,0.5)');
        band(ctx, [[-32, -25], [-31.4, -21], [-30, -16.6]], [0.6, 1.5, 0.7], 'rgba(28,22,18,0.6)');
        // くびの よこの しま 2本
        for (const x of [-38, -32]) band(ctx, [[x, -28], [x + 1.2, -20], [x + 2.6, -12]], [0.5, 1.2, 0.5], 'rgba(28,22,18,0.6)');
        // あしの よこの しま（手前の あし）
        // （係の 見なおし: 同じ わが ならぶと 輪っかに 見える → ふぞろいな とぎれた しま。上の ほうは 太く、下へ ほそく）
        legStripes(ctx, HYENA.nF.slice(1), [[0.08, 1.7, -1, 0.5, 0.5], [0.2, 1.5, -0.3, 1, -0.6], [0.33, 1.2, -1, 0.2, 0.4], [0.47, 0.9, -0.5, 1, -0.3], [0.6, 0.6, -1, 0.1, 0.4], [0.72, 0.4, 0, 0.9, 0]], black);
        legStripes(ctx, HYENA.nH, [[0.3, 1.8, -1, 0.4, 0.8], [0.4, 1.6, -0.2, 1, -0.6], [0.5, 1.3, -1, 0.3, 0.5], [0.6, 1, -0.6, 1, -0.4], [0.7, 0.7, -1, 0.1, 0.3], [0.8, 0.45, -0.2, 0.9, 0]], black);
        // のどの くろ（あごの 下から むねの 前へ）
        // （leftX は この 高さでは 口先の 先を ひろって 口の 下に くろい くさびが できる ので、くびの 前の ふちを 数で 置く）
        const thr = edgeOf(body, -55, -39, 10, false, -2).map(([x, y]) => [x, y - 0.4]);
        if (thr.length > 3) band(ctx, thr, thr.map((_, i, A) => 1.4 + 3 * Math.sin((PI * (i + 0.5)) / A.length)), 'rgba(30,24,20,0.9)');
        // 口先は こい はいいろ、目の まわりも すこし こい
        // （口の 線より 上だけ。うしろの はしは まるく。下まで ぬると 口を あけた くちばしに 見える）
        shape(ctx, [H.L(22, 5), H.L(15, 5.2), H.L(11.4, 3.8), H.L(10.4, 1.4), H.L(12, -1), H.L(16, -1.8), H.L(22, -1.6)], 'rgba(66,58,50,0.8)', null);
        shape(ctx, ell(...H.L(4.4, 2.6), 3, 2.2, 14, -0.2), 'rgba(70,60,48,0.5)', null);
      },
      furs: [
        { n: 380, len: 2.4, dir: fdir, color: 'rgba(80,70,56,0.26)', seed: 1433 },
        { n: 280, len: 2.4, dir: fdir, color: 'rgba(255,250,240,0.32)', seed: 1434 },
      ],
      face: () => {
        // せなかの ながい たてがみ: りんかくの 上に のる とさか（根もとは りんかくの 内がわ）。かたで いちばん 高く、こしへ ひくく。
        // はいいろの 毛で 先が くろい。ふちから 毛を 立てて ぎざぎざに する
        if (maneE?.length > 4) {
          // （両はしは 0 へ すぼめる。はしが 四角いと はけの ように 見える）
          const h = (x) => (1.4 + 5.4 * Math.exp(-(((x + 22) / 24) ** 2))) * Math.min(1, (x + 45) / 9) * Math.min(1, (31 - x) / 10);
          const top = maneE.map(([x, y]) => [x + h(x) * 0.25, y - h(x)]);
          const crest = [...top, ...maneE.slice().reverse().map(([x, y]) => [x, y + 1.4])];
          shape(ctx, crest, vgrad(ctx, -34, -14, ['#2e2620', '#5a5044', '#a89c86']), null);
          within(ctx, crest, () => furFlow(ctx, crest, 110, 2.6, () => -1.25, 'rgba(220,212,196,0.45)', 1435, 0.3));
          // 毛は うしろ上へ なびく（まっすぐ 上だと ブラシに 見える）
          fuzz(ctx, top.map(([x, y]) => [x, y + 0.8]), () => -0.8, () => 'rgba(34,28,22,0.95)', 140, 3.4, 1436, 0.5);
          fuzz(ctx, top.map(([x, y]) => [x, y + 1.4]), () => -0.7, () => 'rgba(120,110,94,0.9)', 70, 2.8, 1437, 0.45);
        }
        // 大きな とがった みみ（うちがわは 白っぽい 毛、ふちは こい）
        const E = H.earShapes[0];
        within(ctx, E, () => {
          shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2], [E[1][0] + 1.4, E[1][1] + 0.4], [E[2][0] + 0.3, E[2][1] + 2.6], [E[3][0] - 1.2, E[3][1] + 0.6]], 'rgba(232,224,208,0.85)', null);
          stroke(ctx, [E[1], E[2], E[3]], 'rgba(40,32,26,0.7)', 1.2);
        });
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], edge, 0.45);
        muzzleMarks(ctx, H, { size: 1.3, mouth: 'rgba(30,24,20,0.85)' });
        mEye(ctx, ...H.L(4.4, 2.6), 1.6, { iris: '#4a3018', pr: 0.55, ring: 'rgba(20,14,10,0.9)', lid: 'rgba(50,40,30,0.6)' });
        disc(ctx, ...H.L(4.9, 3.1), 0.4, 'rgba(255,255,255,0.8)');
        const [wx, wy] = H.L(17, -2.6);
        whiskers(ctx, wx, wy, [[-7, 0.6, 0.2], [-6.6, 2.6, 0]], 'rgba(40,32,26,0.5)', 0.25);
      },
    });
  },
};

// オオミミギツネ（真横・左むき・あるく）: あたまより 大きな みみ（たて長で ふちが くろい。うちがわは 白っぽい）。
// 目の まわりから 口先への くろい マスク、ひじ・ひざから 下の くろい あし、しっぽの 先と せなかの すじが くろい。
// はいいろがかった ちゃいろ（しもふり）の け。フェネック（クリームいろ・あしは うすい 色）・キツネ（あかちゃいろ・白い しっぽの 先）との ちがい
// 資料の 数字（Wikipedia 英語版・Animal Diversity Web・Britannica）: あたまと からだ 46〜66cm、しっぽ 23〜34cm、
// かたの 高さ 30〜40cm、みみ 11〜13cm
// → かたの 高さ ÷ あたまと からだ ≒ 0.62、しっぽ ÷ あたまと からだ ≒ 0.5、みみ ÷ かたの 高さ ≒ 0.34（とても 大きい）。
// この 絵: かたの 高さ 52、あたまと からだ 84（どう 66・あたま 18）、しっぽ 42、みみ 18（あたまの 高さの 1.2ばい）
const BATEARED = (() => {
  const G = 36;
  const H = head({ at: [-41, -20], r: [8.2, 7.4], d: 12, ml: 7.6, mr: [4.6, 2.6], drop: 2, ears: [{ kind: 'point', a: -3, b: 4.6, w: 13, h: 20, lean: -4.6 }] });
  return quad({
    G, head: H,
    trunk: [[-21, -4, 11.4, 12.6], [1, -6, 20, 8.8], [21, -5.6, 11, 10.4]],
    extra: [{ c: [-19, -14, 3.6, 16, -13.8, 3.6], k: 10 }],
    neck: [[-24, -10, 8.6], [-31, -15, 7.6], [-36, -18, 7]],
    nF: foreLeg([-23, 3, 7], G, [12, -20, -1], [4.4, 2.7, 2.2]),
    fF: foreLeg([-18, 3, 6.6], G, [26, 12, 1], [4.2, 2.6, 2.1]),
    nH: hindLeg([22, 1, 8.4], G, [-6, 44, 1], [5, 2.8, 2.2]),
    fH: hindLeg([17, 1, 8], G, [-34, 30, -1], [4.8, 2.7, 2.1]),
    paw: [5, 2.2], pawH: [5.4, 2.1],
    farY0: 10,
  });
})();
const batEaredFox = {
  group: 'dog', level: 3, similar: ['fennec', 'fox', 'africanWildDog'],
  box: [-58, -46, 76, 37],
  draw(ctx) {
    const edge = '#3a3028';
    const H = BATEARED.head;
    const black = 'rgba(26,20,16,0.95)';
    const fdir = flow(6, -38);
    let backE = null;
    paint(ctx, BATEARED, {
      edge,
      stops: ['#d8ccb6', '#bcaa8c', '#9e8c70', '#806e56'],
      farStops: ['#6e604e', '#2a221c', '#1a1410'],
      farEar: { dx: 3.2, dy: 0.4, color: '#5e5242' },
      shade: 'rgba(50,40,30,0.18)',
      toes: 'rgba(120,110,100,0.5)',
      // ふさふさの しっぽ（からだの 半分。上の すじと 先が くろい）
      behind: () => {
        const T = bushyTail(ctx, [[27, -10], [37, -8], [46, -3], [53, 4], [57, 12]], [4, 6.4, 7, 6.4, 4.4], { stops: ['#b0a088', '#a89880', '#4a3e32', '#1e1812'], fz: '#9a8a72', tip: [0.72, '#1e1812'], dark: 'rgba(50,40,30,0.4)', lightC: 'rgba(250,244,232,0.35)', seed: 1441, len: 3.4 });
        within(ctx, T.outline, () => band(ctx, T.up.slice(1, 26).map(([x, y]) => [x, y + 1.2]), [1, 2, 2.4, 2.4, 2.2], 'rgba(30,24,18,0.8)'));
      },
      pattern: (c, body) => {
        backE = edgeOf(body, -30, 28, 28, true);
        // しもふりの はいいろ（せなかは 白っぽい 毛先）
        ctx.fillStyle = vgrad(ctx, -18, -2, ['rgba(250,246,240,0.3)', 'rgba(250,246,240,0)']);
        ctx.fillRect(-110, -20, 220, 18);
        // おなか・のどは うすい クリーム
        glow(ctx, 2, 1, 20, 4, '240,228,206', 0.7);
        shape(ctx, [[-46, -12], [-40, -10], [-34, -5], [-31, 2], [-36, -2], [-42, -7], [-47, -9]], 'rgba(244,236,220,0.85)', null);
        // ひじ・ひざから 下は くろ（どうの 下の ふちより 下で こく なる）
        ctx.fillStyle = vgrad(ctx, 12, 22, ['rgba(26,20,16,0)', 'rgba(26,20,16,0.85)', 'rgba(26,20,16,0.97)']);
        ctx.fillRect(-110, 12, 220, 40);
        // せなかの くろい すじ（かたから しっぽの つけねへ）
        if (backE.length > 2) band(ctx, backE.map(([x, y]) => [x, y + 1.2]), backE.map((_, i, A) => 0.6 + 1.8 * Math.sin((PI * (i + 0.5)) / A.length)), 'rgba(40,32,24,0.75)');
        // かお: ひたい・ほおは うすい はいいろ、目の まわりから 口先へ くろい マスク
        { const [gx, gy] = H.L(-1, 3); glow(ctx, gx, gy, 5, 4, '236,230,220', 0.6); }
        shape(ctx, [H.L(16, 2), H.L(11, 2.6), H.L(6.6, 5.2), H.L(3, 4.8), H.L(1.6, 2.2), H.L(3.4, -0.6), H.L(8, -1.4), H.L(12.6, -2.4), H.L(17, -2)], black, null);
        shape(ctx, [H.L(12, -2.6), H.L(6, -3.2), H.L(0, -6.4), H.L(5, -7.4), H.L(11, -5)], 'rgba(244,236,220,0.85)', null);
      },
      furs: [
        { n: 420, len: 2, dir: fdir, color: 'rgba(60,50,40,0.28)', seed: 1442 },
        { n: 380, len: 2, dir: fdir, color: 'rgba(255,252,246,0.4)', seed: 1443 },
      ],
      face: () => {
        // とても 大きな みみ（うちがわは 白っぽい 毛、ふちは くろ、うらは はいいろ）
        const E = H.earShapes[0];
        within(ctx, E, () => {
          shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2], [E[1][0] + 1.8, E[1][1] + 0.4], [E[2][0] + 0.4, E[2][1] + 3.4], [E[3][0] - 1.6, E[3][1] + 0.6]], 'rgba(236,228,214,0.92)', null);
          stroke(ctx, [E[1], E[2], E[3]], 'rgba(26,20,16,0.9)', 1.6);
          furFlow(ctx, E, 30, 1.6, () => -1.4, 'rgba(150,140,124,0.35)', 1444, 0.25);
        });
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], edge, 0.45);
        muzzleMarks(ctx, H, { size: 1.1, mouth: 'rgba(20,16,12,0.85)' });
        mEye(ctx, ...H.L(4, 2.4), 1.4, { iris: '#3a2410', pr: 0.6, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(20,16,12,0.7)' });
        disc(ctx, ...H.L(4.4, 2.9), 0.36, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(13, -1.6);
        whiskers(ctx, wx, wy, [[-6, 0.6, 0.2], [-5.6, 2.4, 0]], 'rgba(30,24,18,0.5)', 0.22);
      },
    });
  },
};

// ---------- クマの なかま ----------

// まがった 長い つめ（足の 先から 前へ のびて 下へ まがる）。J = あしの 関節の 列、[len, r] = 足の 長さ・太さ、cl = つめの 長さ
function hookClaws(ctx, J, [len, r], G, cl, color, w) {
  const [x] = J[J.length - 1];
  for (const k of [1.0, 0.76, 0.52]) {
    const x0 = x - len * k - r * 0.3;
    stroke(ctx, [[x0, G - r * 0.95], [x0 - cl * 0.55, G - r * 0.85], [x0 - cl * 0.92, G - r * 0.35], [x0 - cl, G - 0.3]], 'rgba(60,50,40,0.5)', w + 0.5, false);
    stroke(ctx, [[x0, G - r * 0.95], [x0 - cl * 0.55, G - r * 0.85], [x0 - cl * 0.92, G - r * 0.35], [x0 - cl, G - 0.3]], color, w, false);
  }
}

// ナマケグマ（真横・左むき・あるく）: ぼさぼさの 長い くろい 毛（くびの うしろ〜かたは とくに 長い たてがみ）。
// しろっぽく 長い 口先（くちびるを のばして アリを すう。はなは はいいろ）、大きな ぼさぼさの みみ。
// まえあしの まがった とても 長い 白い つめ。むねの 白い U・Y の もよう。
// ツキノワグマ（つやの ある みじかい 毛・みかづき）・マレーグマ（みじかい 毛・オレンジ）・メガネグマ（目の わ）との ちがい
// 資料の 数字（Wikipedia 英語版・Animal Diversity Web・Britannica・Smithsonian 国立動物園）: かたの 高さ 60〜92cm（ふつう 75）、
// あたまと からだ 140〜190cm、しっぽ 8〜17cm、まえあしの つめ 6〜10cm（アイボリー）、くびの うしろ〜かたの 毛 30cm まで
// → かたの 高さ ÷ あたまと からだ ≒ 0.45、つめ ÷ かたの 高さ ≒ 0.1。
// この 絵: かたの 高さ 72（たてがみ こみ 80）、あたまと からだ 152（どう 116・あたま 36）、口先 12（メガネグマ 7.6）、つめ 5、みみ 4.2
const SLOTHBEAR = (() => {
  const G = 44;
  const H = head({ at: [-59, -22], r: [11, 10], d: 14, ml: 12, mr: [7, 5.4], drop: 2, ears: [{ kind: 'round', a: -4.4, b: 9.8, rx: 4.2, ry: 4.4 }] });
  return quad({
    G, head: H,
    trunk: [[-26, -8, 18.6, 19.6], [6, -8, 29, 17.6], [32, -7, 17, 18.6]],
    extra: [{ c: [-24, -22, 6, 28, -20, 6], k: 12 }],
    neck: [[-33, -13, 14.6], [-44, -18, 12.6], [-52, -21, 11.4]],
    nF: foreLeg([-29, -1, 12], G, [8, -18, -1], [9, 6.4, 5]),
    fF: foreLeg([-22, -1, 11.4], G, [28, 14, 1], [8.6, 6, 4.8]),
    nH: hindLeg([33, 0, 14], G, [-4, 38, 1], [9.6, 6.4, 5]),
    fH: hindLeg([25, 0, 13.2], G, [-34, 28, -1], [9, 6, 4.8]),
    paw: [11.6, 5], pawH: [13, 4.8],
    tail: [[48, -6, 3.4], [51, -1, 2.6]],
  });
})();
const slothBear = {
  group: 'bear', level: 3, similar: ['blackBear', 'sunBear', 'spectacledBear'],
  box: [-84, -50, 62, 46],
  draw(ctx) {
    const edge = '#100c0a';
    const H = SLOTHBEAR.head;
    const G = SLOTHBEAR.G;
    const fdir = flow(10, -50);
    const ivory = '#eee4ce';
    const cream = 'rgba(236,226,206,0.95)';
    let topE = null;
    let botE = null;
    paint(ctx, SLOTHBEAR, {
      edge,
      stops: ['#4a4240', '#262220', '#181614', '#100e0c'],
      light: [0.32, 0.1],
      farStops: ['#100e0c', '#161412', '#1c1916'],
      farEar: { dx: 3.4, dy: 0.5, color: '#141210' },
      shade: 'rgba(0,0,0,0.25)',
      shadeLight: 'rgba(170,160,150,0.08)',
      bulge: 'rgba(170,160,150,0.16)',
      toes: 'rgba(120,110,100,0.5)',
      // むこうの まえあしの つめ（あしの うしろに 描く。つめは 足より 前に 出る）
      behind: () => hookClaws(ctx, SLOTHBEAR.fF, SLOTHBEAR.paw, G, 4.6, '#d8ccb4', 1),
      vol: { dark: 0.2, wide: 4, light: 0.05 },
      pattern: (c, body) => {
        topE = edgeOf(body, -50, 46, 48, true);
        botE = edgeOf(body, -16, 30, 24, false, 22, 4);
        for (const [x, y, r, a] of [[-24, -18, 16, 0.16], [8, -20, 22, 0.12], [32, -18, 15, 0.14]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(170,160,150,${a})`, 'rgba(170,160,150,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // 長い 口先: 目の 前から はなまで しろっぽい はいいろ（まるく。とがらせない）
        shape(ctx, [H.L(22, 4.4), H.L(15, 5.2), H.L(9.6, 4.6), H.L(7.4, 1.4), H.L(7.8, -3.2), H.L(11, -6.2), H.L(16, -6.6), H.L(22, -4.6)], cream, null);
        shape(ctx, [H.L(10, 4.4), H.L(7.4, 1.4), H.L(7.8, -3.2), H.L(10, -5.6)], 'rgba(200,188,168,0.6)', null);
        // むねの 白い もよう（むねの 前で U の そこ、のどの ほうと かたの ほうへ のびる 2本の うで）
        // （むねの 前の ふちに そった 三日月。U の そこは 前あしの あいだで 真横からは 見えない ので、下の はしを うしろへ すこし まげる。
        //  あごの 下より 上は 口先の ふちを ひろう ので y −6 から 下だけ）
        const ys = [-6, -2, 2, 6, 9];
        const xs = ys.map((y) => leftX(body, y));
        if (xs.every(Number.isFinite)) band(ctx, [...ys.map((y, i) => [xs[i] + 2.6 + i * 0.4, y]), [xs[4] + 8, 10.4]], [1.2, 2.4, 3, 3, 2.6, 1.4], cream);
      },
      furs: [
        { n: 600, len: 3.4, dir: fdir, color: 'rgba(160,150,140,0.2)', seed: 1451 },
        { n: 420, len: 3.4, dir: fdir, color: 'rgba(0,0,0,0.45)', seed: 1452 },
      ],
      face: () => {
        // ぼさぼさの 長い 毛: せなかの ふち・おなかの 下・くびの うしろ〜かたの たてがみ（いちばん 長い）。根もとは ふちの 内がわ
        if (topE?.length > 4) {
          const mane = topE.filter(([x]) => x > -50 && x < -6);
          fuzz(ctx, topE.map(([x, y]) => [x, y + 0.8]), () => -0.5, () => 'rgba(22,20,18,0.95)', 190, 4, 1453, 0.6);
          if (mane.length > 2) {
            fuzz(ctx, mane.map(([x, y]) => [x, y + 1.4]), (i) => -1 + i * 0.012, () => 'rgba(20,18,16,0.97)', 160, 6.4, 1454, 0.75);
            fuzz(ctx, mane.map(([x, y]) => [x, y + 1.8]), () => -0.9, () => 'rgba(80,74,68,0.7)', 60, 5, 1455, 0.45);
          }
        }
        if (botE?.length > 2) fuzz(ctx, botE.map(([x, y]) => [x, y - 0.8]), (i) => 1.5 + (i % 3) * 0.12, () => 'rgba(20,18,16,0.95)', 90, 2.8, 1456, 0.55);
        // 大きな ぼさぼさの みみ
        const E = H.earShapes[0];
        within(ctx, E, () => shape(ctx, ell(...H.L(-4, 9.4), 2, 2.2, 10), 'rgba(70,64,60,0.7)', null));
        fuzz(ctx, E.slice(10, 16).concat(E.slice(0, 3)), () => -1.1, () => 'rgba(22,20,18,0.95)', 30, 2.4, 1458, 0.45);
        // 手前の あしの まがった 長い 白い つめ（まえあしは とても 長く、うしろあしは みじかい）
        hookClaws(ctx, SLOTHBEAR.nF, SLOTHBEAR.paw, G, 5, ivory, 1.15);
        hookClaws(ctx, SLOTHBEAR.nH, SLOTHBEAR.pawH, G, 2.4, ivory, 0.9);
        // はな（はいいろ）と 口の 線（とじて まっすぐ）
        muzzleMarks(ctx, H, { nose: '#5a524c', size: 1.15, mouth: 'rgba(70,62,56,0.85)', mw: 0.5 });
        mEye(ctx, ...H.L(4.4, 3.2), 1.3, { iris: '#3a2414', pr: 0.55, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(60,50,40,0.5)' });
        disc(ctx, ...H.L(4.8, 3.6), 0.36, 'rgba(255,255,255,0.8)');
      },
    });
  },
};

// ---------- イタチの なかま ----------

// クズリ（真横・左むき・のしのし あるく）: こげちゃの からだに、かたから わきを とおって しっぽの つけねまで うすい きんいろの おび。
// ひくく がっしりした からだ（小さな クマの よう）。せなかは まるく もり上がる。大きな 足と 長い つめ、ふさふさの しっぽ。
// ひたいから ほおは うすい 色。アナグマ（かおの 白黒の すじ）・ラーテル（せなかが 白っぽい はいいろ）との ちがいは わきの おび
// 資料の 数字（Wikipedia 英語版・Britannica・Animal Diversity Web・National Wildlife Federation）: あたまと からだ 65〜107cm、
// かたの 高さ 36〜45cm、しっぽ 17〜26cm。うすい きんいろの おびは かたから わきを とおって こしの 上で つながる
// → かたの 高さ ÷ あたまと からだ ≒ 0.47、しっぽ ÷ あたまと からだ ≒ 0.25。
// この 絵: かたの 高さ 46（せなかの まるみの 上は 49）、あたまと からだ 98（どう 76・あたま 22）、しっぽ 24、足の 長さ 10（ふつうの イタチの 1.5ばい）
const WOLVERINE = (() => {
  const G = 34;
  const H = head({ at: [-46, -1], r: [10.4, 9.4], d: 12, ml: 6.4, mr: [7, 5], drop: 1.8, ears: [{ kind: 'round', a: -5, b: 8.4, rx: 2.8, ry: 2.6 }] });
  return quad({
    G, head: H,
    trunk: [[-24, 2, 14, 14.4], [0, -1, 22, 13], [23, 1, 13, 14.4], [1, -7, 19, 7.4]],
    extra: [{ c: [-22, -8, 5, 21, -9.6, 5], k: 10 }],
    neck: [[-30, 0, 12], [-38, -1, 11]],
    nF: foreLeg([-27, 8, 9], G, [10, -18, -1], [6.8, 5, 4.2]),
    fF: foreLeg([-21, 8, 8.4], G, [26, 12, 1], [6.4, 4.8, 4]),
    nH: hindLeg([25, 6, 10], G, [-6, 40, 1], [6.8, 4.6, 4]),
    fH: hindLeg([19, 6, 9.4], G, [-34, 28, -1], [6.4, 4.4, 3.8]),
    paw: [10, 4.4], pawH: [11, 4.2],
  });
})();
const wolverine = {
  group: 'weasel', level: 3, similar: ['badger', 'honeyBadger', 'bear'],
  box: [-64, -20, 62, 36],
  draw(ctx) {
    const edge = '#1a120c';
    const H = WOLVERINE.head;
    const fdir = flow(10, -44);
    const gold = 'rgba(214,172,112,0.92)';
    let topE = null;
    let botE = null;
    paint(ctx, WOLVERINE, {
      edge,
      stops: ['#7e5e44', '#5a3e2a', '#42301e', '#2c1e14'],
      light: [0.3, 0.12],
      farStops: ['#1e140e', '#261a12', '#2e2016'],
      farEar: { dx: 2.6, dy: 0.4, color: '#2a1c12' },
      shade: 'rgba(0,0,0,0.22)',
      shadeLight: 'rgba(200,160,120,0.08)',
      bulge: 'rgba(200,160,120,0.16)',
      toes: 'rgba(140,120,100,0.5)',
      claws: ['#d8ccb4', 2.6, 0.9],
      // ふさふさの しっぽ（こげちゃで 先は こい）
      behind: () => bushyTail(ctx, [[33, -6], [41, -5], [48, -1], [53, 5]], [4.4, 6, 6.2, 4.6], { stops: ['#4a3422', '#3e2c1c', '#2c1e14', '#1c140e'], fz: '#3a2a1c', dark: 'rgba(0,0,0,0.4)', lightC: 'rgba(220,180,130,0.25)', seed: 1461, len: 3.6 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -40, 36, 40, true);
        botE = edgeOf(body, -14, 30, 22, false, 22, 6);
        // せなか（まるく もり上がった ところ）は いちばん こい
        ctx.fillStyle = vgrad(ctx, -16, -4, ['rgba(20,12,8,0.45)', 'rgba(20,12,8,0)']);
        ctx.fillRect(-110, -20, 230, 16);
        // わきの うすい きんいろの おび（かたから わきを とおって しっぽの つけねへ。まんなかで いちばん 太い）
        band(ctx, [[-30, -2], [-20, -5], [-6, -6.4], [8, -6.6], [22, -6.4], [32, -7.4], [38, -9]], [0.8, 2.4, 3.4, 3.6, 3.2, 2.2, 0.8], gold);
        band(ctx, [[-20, -3.4], [-6, -4.6], [8, -4.8], [22, -4.6]], [0.6, 1, 1, 0.6], 'rgba(240,206,150,0.5)');
        // ひたいから ほおの うすい 色（目と みみの あいだ）
        // （ふちの ある 形に すると もう 1つの みみに 見える ので、ぼかして 上の ふちまで つなげる）
        { const [gx, gy] = H.L(-3, 5); glow(ctx, gx, gy, 6, 6.4, '200,166,120', 0.55); }
        // 口先は こい（目の 前から はなへ）
        shape(ctx, [H.L(16, 4.6), H.L(9, 4.6), H.L(6, 1.4), H.L(7, -3.6), H.L(16, -4.6)], 'rgba(24,16,10,0.6)', null);
      },
      furs: [
        { n: 500, len: 2.8, dir: fdir, color: 'rgba(170,130,90,0.24)', seed: 1462 },
        { n: 340, len: 2.8, dir: fdir, color: 'rgba(0,0,0,0.35)', seed: 1463 },
      ],
      face: () => {
        // ぼさぼさの ふち（せなか・おなか）
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.6]), () => -0.4, () => 'rgba(40,28,18,0.95)', 150, 3, 1464, 0.5);
        if (botE?.length > 2) fuzz(ctx, botE.map(([x, y]) => [x, y - 0.6]), () => 1.6, () => 'rgba(36,24,16,0.95)', 90, 3.4, 1465, 0.5);
        // 小さな まるい みみ（ふちは うすい 色）
        const E = H.earShapes[0];
        stroke(ctx, E.slice(9, 16).concat(E.slice(0, 2)), 'rgba(200,166,120,0.85)', 0.6);
        muzzleMarks(ctx, H, { size: 1.15, mouth: 'rgba(60,44,30,0.85)', mw: 0.45 });
        mEye(ctx, ...H.L(3.6, 2.6), 1.25, { iris: '#2a1a10', pr: 0.6, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(60,44,30,0.5)' });
        disc(ctx, ...H.L(4, 3), 0.34, 'rgba(255,255,255,0.8)');
      },
    });
  },
};

// ニホンテン（キテン・ふゆの すがた・真横・左むき・あるく）: あざやかな きいろの 毛、かおは 白っぽい、あしは こげちゃ〜くろ（みみの 先も こい）。
// ほそながい からだ（オコジョより がっしり）、ふさふさの 長い しっぽ（からだの 4わり いじょう）、まるく 目立つ みみ。
// オコジョ（まっしろ・しっぽの 先だけ くろ）・カワウソ（こげちゃ・ひらたい あたま・水かき）との ちがいは きいろと くろい あし
// 資料の 数字（Wikipedia 英語版・ほんシェルジュ・環境省の 資料）: あたまと からだ 45〜54cm、しっぽ 17〜22cm（からだの 4わり）、
// かたの 高さは しらべられなかった（テンの なかまは あしが みじかく、かたの 高さは からだの 3〜4わり）
// → しっぽ ÷ あたまと からだ ≒ 0.42。この 絵: あたまと からだ 86（どう 66・あたま 20）、かたの 高さ 32、しっぽ 40、みみ 5
const MARTEN = (() => {
  const G = 32;
  const H = head({ at: [-47, -6], r: [7.8, 6.8], d: 6, ml: 6, mr: [5, 3.2], drop: 1.4, ears: [{ kind: 'round', a: -2.8, b: 6.4, rx: 2.8, ry: 2.8 }] });
  return quad({
    G, head: H,
    trunk: [[-24, 5, 10, 10.4], [-4, 2, 15, 9, -0.1], [15, 5, 10.4, 10.6]],
    extra: [{ c: [-22, -3.4, 4, 13, -4.4, 4], k: 10 }],
    neck: [[-29, 1, 7.6], [-37, -2.4, 6.8], [-42, -4.4, 6.4]],
    nF: foreLeg([-25, 10, 6], G, [10, -16, -1], [4, 2.8, 2.4]),
    fF: foreLeg([-20, 10, 5.6], G, [24, 10, 1], [3.8, 2.6, 2.2]),
    nH: hindLeg([16, 10, 7], G, [-4, 40, 1], [4.4, 2.8, 2.4]),
    fH: hindLeg([11, 10, 6.6], G, [-30, 26, -1], [4.2, 2.6, 2.2]),
    paw: [5.6, 2.4], pawH: [6.4, 2.4],
    farY0: 16,
  });
})();
const marten = {
  group: 'weasel', level: 2, similar: ['stoat', 'eurasianOtter', 'civet'],
  box: [-60, -14, 64, 34],
  draw(ctx) {
    const edge = '#6a4410';
    const H = MARTEN.head;
    const fdir = flow(12, -40);
    const legDark = 'rgba(64,38,16,0.96)';
    let topE = null;
    paint(ctx, MARTEN, {
      edge,
      stops: ['#fbe8a4', '#f2cc62', '#e0ac40', '#bc8a2c'],
      farStops: ['#b8862c', '#7a5020', '#3a2410'],
      farEar: { dx: 2.2, dy: 0.3, color: '#b07a26' },
      shade: 'rgba(120,70,10,0.16)',
      toes: 'rgba(160,130,100,0.5)',
      // ふさふさの 長い しっぽ（きいろ〜きいろがかった ちゃいろ）
      behind: () => bushyTail(ctx, [[23, 0], [33, -2], [43, -1], [52, 2], [59, 7]], [3.6, 5, 5.6, 5.4, 4], { stops: ['#e8b850', '#dcaa44', '#c8943a', '#a87a30'], fz: '#d8a442', dark: 'rgba(120,70,10,0.35)', lightC: 'rgba(255,240,190,0.45)', seed: 1471, len: 3.4 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -40, 26, 36, true);
        // おなか・のどは うすい クリーム
        glow(ctx, -4, 10, 18, 4, '252,240,200', 0.6);
        shape(ctx, [[-50, -1], [-44, 0], [-38, 4], [-35, 10], [-40, 7], [-45, 3], [-51, 1]], 'rgba(252,244,214,0.85)', null);
        // あしは ひじ・ひざから 下へ だんだん こげちゃ〜くろ（あし 1本ずつ。からだ・おなかに よこの さかいを 作ると ズボンに 見える）
        for (const [J, [len, r]] of [[MARTEN.nF, MARTEN.paw], [MARTEN.nH, MARTEN.pawH]]) {
          const e = J[1];
          const w = J[J.length - 1];
          const pts = [[e[0], e[1]], ...J.slice(2).map(([x, y]) => [x, y]), [w[0] - len, MARTEN.G - r * 0.7]];
          const wid = [e[2] * 1.7, ...J.slice(2).map((j) => j[2] * 1.9), r * 1.5];
          band(ctx, pts, wid, lgrad(ctx, e[0], e[1] - 1, w[0], MARTEN.G, ['rgba(64,38,16,0)', 'rgba(64,38,16,0.6)', legDark]));
        }
        // 白っぽい かお（口先・ほお・ひたい。みみの 前まで）
        // （うしろの さかいは ぼかす。くっきりした ふちだと おめんの ように 見える）
        { const [gx, gy] = H.L(-2, 0); glow(ctx, gx, gy, 7.4, 7, '252,248,232', 0.85); }
        { const [gx, gy] = H.L(6, 0); glow(ctx, gx, gy, 7, 6.4, '252,248,232', 0.95); }
        { const [gx, gy] = H.L(10, -0.6); glow(ctx, gx, gy, 4.4, 4, '252,250,240', 0.95); }
        // 目の 前に うすい こげちゃの かげ（目を はっきり）
        shape(ctx, ell(...H.L(4.6, 2.2), 1.7, 1.3, 12), 'rgba(140,100,50,0.22)', null);
      },
      furs: [
        { n: 420, len: 1.8, dir: fdir, color: 'rgba(160,100,20,0.24)', seed: 1472, w: 0.28 },
        { n: 300, len: 1.8, dir: fdir, color: 'rgba(255,248,214,0.42)', seed: 1473, w: 0.28 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.6]), () => -0.3, () => 'rgba(226,178,72,0.85)', 70, 1.5, 1474, 0.35);
        // まるく 目立つ みみ（うちがわは 白っぽく、ふちの 先は こい）
        const E = H.earShapes[0];
        within(ctx, E, () => shape(ctx, ell(...H.L(-2.4, 6), 1.8, 1.8, 10), 'rgba(252,244,220,0.9)', null));
        stroke(ctx, E.slice(11, 16).concat(E.slice(0, 2)), 'rgba(90,56,20,0.85)', 0.9);
        muzzleMarks(ctx, H, { nose: '#3a2618', size: 1, mouth: 'rgba(110,80,50,0.7)', mw: 0.35 });
        mEye(ctx, ...H.L(3.6, 2.2), 1.35, { iris: '#1a100a', pr: 0.8, ring: 'rgba(0,0,0,0.95)' });
        disc(ctx, ...H.L(4, 2.7), 0.36, 'rgba(255,255,255,0.9)');
        const [wx, wy] = H.L(10, -1.8);
        whiskers(ctx, wx, wy, [[-6, -1, 0.3], [-6.6, 1, 0.1], [-6, 3, -0.2]], 'rgba(90,70,50,0.55)', 0.2);
      },
    });
  },
};

// ---------- ジャコウネコ・フォッサの なかま ----------

// よこに ながい えだ（x0〜x1、y のまわり。かわの すじと ふし）。はこの 中に おさめる（animal13.js と 同じ）
function branch(ctx, x0, x1, y, r, seed) {
  const pts = [[x0, y - r], [x0 + (x1 - x0) * 0.5, y - r * 1.05], [x1, y - r * 0.9], [x1, y + r * 0.9], [x0 + (x1 - x0) * 0.5, y + r * 1.05], [x0, y + r]];
  shape(ctx, pts, vgrad(ctx, y - r, y + r, ['#9a7a56', '#7a5a3a', '#5a4028']), 'rgba(50,32,18,0.8)', 0.45);
  within(ctx, pts, () => {
    const s = seeded(seed);
    for (let k = 0; k < 14; k++) {
      const x = x0 + s() * (x1 - x0);
      const yy = y - r * 0.6 + s() * r * 1.2;
      stroke(ctx, [[x, yy], [x + 4 + s() * 6, yy + (s() - 0.5) * 0.6]], 'rgba(50,32,18,0.35)', 0.35, false);
    }
    stroke(ctx, [[x0, y - r * 0.55], [x1, y - r * 0.45]], 'rgba(255,240,210,0.22)', 0.9);
  });
}

// ビントロング（真横・左むき・よこの えだの 上を あるく）: くろくて ぼさぼさの 長い 毛（毛先が はいいろ〜白っぽい しもふり）。
// まるい みみの 先に 長い くろい ふさげ（みみの ふちは 白い）。白っぽい とても 長い ひげ。
// からだと 同じ くらい 長く 太い しっぽで えだを つかむ（先の ほうを えだに まきつける）。足の うら（かかと）を つけて あるく。
// ハクビシン（はなすじの 白い すじ・みじかい 毛）・アライグマ（めの まわりの くろい マスク・しっぽの しま）との ちがい
// 資料の 数字（Wikipedia 英語版・Animal Diversity Web・Britannica・Smithsonian 国立動物園）: あたまと からだ 60〜96cm、
// しっぽ 50〜90cm（先の 3分の1で ものを つかむ）、かたの 高さは しらべられなかった（あしは みじかい）
// → しっぽ ≒ あたまと からだ。この 絵: あたまと からだ 86（どう 66・あたま 20）、かたの 高さ 40、しっぽ 92（えだに まく ぶん こみ）、
// みみの ふさげ 5、ひげ 13
const BINTURONG = (() => {
  const G = 26;
  const H = head({ at: [-46, -8], r: [8.8, 8], d: 10, ml: 5.6, mr: [5.6, 3.8], drop: 1.6, ears: [{ kind: 'round', a: -3.8, b: 7.4, rx: 2.8, ry: 3 }] });
  return quad({
    G, head: H,
    trunk: [[-24, 0, 12, 13], [-2, -2, 19, 11.6], [18, -1, 12, 13]],
    extra: [{ c: [-22, -10.4, 4.4, 16, -11, 4.4], k: 10 }],
    neck: [[-29, -3, 10], [-37, -6, 9]],
    nF: foreLeg([-25, 5, 7.6], G, [8, -14, -1], [5.4, 3.8, 3.2]),
    fF: foreLeg([-19, 5, 7.2], G, [22, 10, 1], [5, 3.6, 3]),
    nH: hindLeg([19, 4, 8.6], G, [-4, 34, 1], [5.8, 3.8, 3.2]),
    fH: hindLeg([14, 4, 8.2], G, [-28, 24, -1], [5.4, 3.6, 3]),
    paw: [7, 3], pawH: [9, 3],
    // しっぽ: こしから うしろ下へ たれて えだの 手前を 通り、えだの 下を まわって うらへ（tailA = 手前、tailB = えだの 下〜うら）
    tailA: [[24, -8], [33, -6], [41, -1], [46, 6], [49, 14], [50, 22], [50, 29], [48, 34]],
    tailWA: [6.6, 7, 7.2, 7.2, 7, 6.6, 6.2, 5.8],
    tailB: [[48, 33], [44, 37], [38, 38], [34, 35], [33, 31]],
    tailWB: [5.8, 5.4, 5, 4.4, 3.8],
    shadowAt: [-4, 30],
  });
})();
const binturong = {
  group: 'civet', level: 3, similar: ['civet', 'raccoon', 'raccoonDog'],
  box: [-64, -24, 64, 42],
  draw(ctx) {
    const edge = '#0c0a0a';
    const B = BINTURONG;
    const H = B.head;
    const G = B.G;
    const fdir = flow(8, -42);
    const shag = 'rgba(16,14,12,0.95)';
    const tip = 'rgba(190,180,164,0.75)';
    const tailStops = ['#2a2624', '#221e1c', '#1a1816'];
    const tailFur = { n: 100, len: 2.4, color: 'rgba(200,190,170,0.28)', light: 'rgba(0,0,0,0.3)' };
    let topE = null;
    let botE = null;
    paint(ctx, B, {
      edge,
      stops: ['#58504a', '#302a28', '#1c1918', '#121010'],
      light: [0.3, 0.1],
      farStops: ['#121010', '#181514', '#1e1a18'],
      farEar: { dx: 2.6, dy: 0.4, color: '#141210' },
      shade: 'rgba(0,0,0,0.25)',
      shadeLight: 'rgba(190,180,160,0.08)',
      bulge: 'rgba(190,180,160,0.16)',
      toes: 'rgba(150,140,130,0.5)',
      shadow: [-4, 24],
      behind: () => {
        // しっぽの 先（えだの 下を まわって うらへ。上の ほうは えだに かくれる）→ えだ → しっぽの 手前の ところ
        const TB = smoothTail(ctx, B.tailB, B.tailWB, { stops: tailStops, edge, fur: tailFur, seed: 1481 });
        fuzz(ctx, TB.down.slice(2), () => PI / 2 + 0.3, () => shag, 40, 2.4, 1482, 0.45);
        branch(ctx, -62, 62, G + 4.6, 4.6, 1483);
        const TA = smoothTail(ctx, B.tailA, B.tailWA, { stops: tailStops, edge, fur: tailFur, seed: 1484 });
        // しっぽの ぼさぼさ（うしろの ふちから うしろ下へ）
        fuzz(ctx, TA.down.slice(3, -4), () => 0.4, () => shag, 90, 3, 1485, 0.5);
        fuzz(ctx, TA.down.slice(3, -4), () => 0.5, () => tip, 40, 2.6, 1486, 0.35);
      },
      pattern: (c, body) => {
        topE = edgeOf(body, -40, 28, 36, true);
        botE = edgeOf(body, -16, 22, 20, false, 20, 4);
        // しもふり（毛先が はいいろ〜白っぽい）: せなか・かた・あたまは 白っぽい 毛先が 多い
        for (const [x, y, r, a] of [[-24, -8, 13, 0.2], [0, -10, 18, 0.16], [20, -8, 12, 0.18], [-46, -10, 9, 0.24]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(200,190,170,${a})`, 'rgba(200,190,170,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // かおは はいいろっぽい（目の まわり・ほお）
        { const [gx, gy] = H.L(4, 0); glow(ctx, gx, gy, 6, 5, '170,162,150', 0.5); }
      },
      furs: [
        { n: 520, len: 3, dir: fdir, color: 'rgba(200,190,170,0.3)', seed: 1487 },
        { n: 380, len: 3, dir: fdir, color: 'rgba(0,0,0,0.4)', seed: 1488 },
      ],
      face: () => {
        // ぼさぼさの ふち（せなか・おなか）。根もとは ふちの 内がわ、毛先は はいいろ
        if (topE) {
          fuzz(ctx, topE.map(([x, y]) => [x, y + 0.8]), () => -0.5, () => shag, 160, 3.6, 1489, 0.55);
          fuzz(ctx, topE.map(([x, y]) => [x, y + 0.4]), () => -0.45, () => tip, 70, 3, 1490, 0.35);
        }
        if (botE?.length > 2) fuzz(ctx, botE.map(([x, y]) => [x, y - 0.8]), () => 1.6, () => shag, 120, 3.6, 1491, 0.55);
        // みみ: ふちは 白い 毛、先から 長い くろい ふさげ（うしろ上へ）
        const E = H.earShapes[0];
        const top = E.slice(10, 16).concat(E.slice(0, 3));
        fuzz(ctx, top.map(([x, y]) => [x, y + 0.6]), () => -1.35, () => shag, 50, 5.4, 1492, 0.6);
        stroke(ctx, top, 'rgba(236,232,224,0.9)', 0.5);
        within(ctx, E, () => shape(ctx, ell(...H.L(-3.4, 7), 1.6, 1.8, 10), 'rgba(80,72,66,0.8)', null));
        muzzleMarks(ctx, H, { size: 1.15, mouth: 'rgba(90,80,72,0.8)', mw: 0.45 });
        mEye(ctx, ...H.L(3.2, 2.4), 1.3, { iris: '#7a3a18', pr: 0.5, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(60,54,50,0.5)' });
        disc(ctx, ...H.L(3.6, 2.8), 0.34, 'rgba(255,255,255,0.8)');
        // 白っぽい とても 長い ひげ（口先から 前・下・うしろへ ひろがる）
        const [wx, wy] = H.L(9.4, -1.4);
        whiskers(ctx, wx, wy, [[-13, -3.6, 0.6], [-14, -0.4, 0.4], [-13, 3, 0], [-11, 6, -0.4], [-7, 8, -0.6]], 'rgba(250,248,240,0.95)', 0.32);
      },
    });
  },
};

// フォッサ（真横・左むき・ひくく あるく）: ほそながい からだと、からだと 同じ くらい 長い しっぽ（先まで ほぼ 同じ 太さ）。
// もようの ない あかちゃいろの みじかい 毛（おなかは うすい 色）。からだの わりに 小さな あたま、まるく 大きめの みみ。
// みじかい あしで、うしろあしは かかとを じめんに つけて あるく（足の うらが 長い）。
// ピューマ（大きな からだ・しっぽの 先が くろい・あしが 長い）・ハクビシン（はなすじの 白い すじ）との ちがい
// 資料の 数字（Wikipedia 英語版・Animal Diversity Web・Britannica・Duke Lemur Center）: あたまと からだ 70〜80cm、しっぽ 65〜70cm、
// かたの 高さ 37cm くらい、体重 6〜10kg。足の うらを つけて あるく（ときどき つまさきで あるく）
// → かたの 高さ ÷ あたまと からだ ≒ 0.49、しっぽ ÷ あたまと からだ ≒ 0.9。
// この 絵: かたの 高さ 42、あたまと からだ 86（どう 68・あたま 18）、しっぽ 80、うしろの 足の うら（かかと〜ゆび）16
const FOSSA = (() => {
  const G = 30;
  // （1回目の 見なおし: どうが ふかく みじかく、ずんぐりした イヌに 見えた → どうを ほそく 長く、あたまを 小さく）
  const H = head({ at: [-55, -6], r: [7.4, 6.6], d: 6, ml: 5.8, mr: [5, 3.6], drop: 1.2, ears: [{ kind: 'round', a: -3, b: 6.2, rx: 2.9, ry: 3.1 }] });
  return quad({
    G, head: H,
    trunk: [[-29, 1, 10.4, 10.6], [-2, -1, 25, 8.2], [26, 0, 10.6, 10.4]],
    extra: [{ c: [-27, -7.4, 3.8, 26, -8, 3.8], k: 10 }],
    neck: [[-34, -2, 8], [-42, -4.6, 7.2], [-48, -5.6, 6.8]],
    nF: foreLeg([-31, 6, 7], G, [10, -16, -1], [4.6, 3.2, 2.6]),
    fF: foreLeg([-26, 6, 6.6], G, [24, 10, 1], [4.4, 3, 2.4]),
    // うしろあし: かかとが じめんに つく（ひざ下を みじかく して、さいごの ほね（かかと〜ゆびの つけね）を じめんに ねかせる）
    nH: bones([27, 5, 8], [[12, -10, 5.2], [10, 22, 3.4], [10, -1, 2.6]], G),
    fH: bones([22, 5, 7.6], [[12, -30, 5], [10, 20, 3.2], [10, -1, 2.4]], G),
    paw: [6, 2.6], pawH: [6, 2.6],
    tailSpine: [[34, -5], [45, -4], [57, -1], [69, 3], [81, 6], [93, 6], [103, 3], [110, -1]],
    tailW: [5.2, 4.9, 4.6, 4.4, 4.1, 3.8, 3.4, 2.8],
  });
})();
const fossa = {
  group: 'fossa', level: 3, similar: ['puma', 'civet', 'eurasianOtter'],
  box: [-68, -18, 112, 34],
  draw(ctx) {
    const edge = '#4a2410';
    const H = FOSSA.head;
    const fdir = flow(8, -48);
    paint(ctx, FOSSA, {
      edge,
      stops: ['#d4946a', '#b4744a', '#965a36', '#764428'],
      farStops: ['#6a3a20', '#7c4628', '#8c5232'],
      farEar: { dx: 2.6, dy: 0.4, color: '#6a3a22' },
      shade: 'rgba(90,40,10,0.16)',
      toes: 'rgba(90,50,30,0.55)',
      farFur: { n: 40, color: 'rgba(90,46,20,0.22)', seed: 1491 },
      behind: () => smoothTail(ctx, FOSSA.tailSpine, FOSSA.tailW, { stops: ['#a46640', '#9a5e3a', '#8a5232'], edge, fur: { n: 160, len: 1.6, color: 'rgba(90,46,20,0.24)', light: 'rgba(255,220,180,0.22)' }, seed: 1492 }),
      pattern: (c, body) => {
        // おなか・のど・あごは うすい 色
        glow(ctx, -2, 7, 22, 4, '226,186,146', 0.6);
        shape(ctx, [[-62, -1], [-55, 0], [-48, 3], [-44, 9], [-49, 6], [-55, 3], [-62, 2]], 'rgba(230,196,160,0.8)', null);
        // かおは すこし はいいろがかる（口先・ほお）
        { const [gx, gy] = H.L(6, -0.6); glow(ctx, gx, gy, 6, 4.6, '196,170,150', 0.55); }
      },
      furs: [
        { n: 460, len: 1.5, dir: fdir, color: 'rgba(90,46,20,0.24)', seed: 1493, w: 0.26 },
        { n: 340, len: 1.5, dir: fdir, color: 'rgba(255,220,180,0.26)', seed: 1494, w: 0.26 },
      ],
      face: () => {
        // まるく 大きめの みみ（うちがわは うすい 色）
        const E = H.earShapes[0];
        within(ctx, E, () => shape(ctx, ell(...H.L(-2.8, 6.2), 1.8, 2, 10), 'rgba(232,200,170,0.85)', null));
        stroke(ctx, E.slice(10, 16).concat(E.slice(0, 2)), 'rgba(90,50,26,0.6)', 0.6);
        muzzleMarks(ctx, H, { nose: '#3a2016', size: 1, mouth: 'rgba(80,44,24,0.8)', mw: 0.4 });
        mEye(ctx, ...H.L(3.4, 2.4), 1.55, { iris: '#a8742c', pupil: 'slit', pr: 0.3, ring: 'rgba(30,16,8,0.9)', lid: 'rgba(80,44,24,0.6)' });
        disc(ctx, ...H.L(3.8, 2.9), 0.38, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(10.4, -1.6);
        whiskers(ctx, wx, wy, [[-7, -1, 0.3], [-7.6, 1, 0.1], [-7, 3, -0.2]], 'rgba(50,30,20,0.5)', 0.22);
      },
    });
  },
};
export const SPECIES = {
  pallasCat,
  sandCat,
  cloudedLeopard,
  stripedHyena,
  batEaredFox,
  slothBear,
  wolverine,
  marten,
  binturong,
  fossa,
};

export const MARK_POINTS = {
  pallasCat: [[2, -14], [-33, -19], [-49.4, -13], [61, -2]],
  sandCat: [[-33.8, -28.6], [2, -4], [49, 10], [-33, 29]],
  cloudedLeopard: [[-2, -4], [100, 28], [-44, 32], [-48, -20]],
  stripedHyena: [[0, -10], [-20, -30], [-53, -35], [30, -18]],
  batEaredFox: [[-40, -33], [-46, -20], [55, 10], [0, -4]],
  slothBear: [[10, -18], [-72, -18], [-44, 39], [-42, 2]],
  wolverine: [[4, -6], [0, 6], [-36, 31], [48, 0]],
  marten: [[0, -2], [-52, -6], [-4, 4], [48, 2]],
  binturong: [[0, -6], [-43, -18], [49, 22], [-58, -3]],
  fossa: [[70, 4], [0, -2], [-52, -13], [22, 28]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
