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

// マヌルネコ（真横・左むき・ひくく あるく）: とても 長く こい 毛で からだ ぜんたいが まるく 見える（イエネコより ずっと ふかふか）。
// ひろく ひらたい かお、みみは 小さく まるく あたまの よこの ひくい ところ（イエネコの 三角の みみとの いちばんの ちがい）。
// ひとみは まるい（ネコの なかまで めずらしい）。ほおに くろい すじ 2本、ひたいに 小さな くろい 点。太い しっぽに くろい わと くろい 先。
// あしは みじかい。毛は はいいろに 白っぽい 先（しもふり）
// 資料の 数字（Wikipedia 英語版・Britannica・Cat Specialist Group・Felidae Fund）: あたまと からだ 46〜65cm、しっぽ 21〜31cm（からだの 半分）、
// かたの 高さ 30〜35cm（1つの 資料のみ）、「あしが みじかく ずんぐり、毛が とても あつい」
// → かたの 高さ ÷ あたまと からだ ≒ 0.55（毛の ぶん どうが ふかく、あしの 見える ところは みじかい）、しっぽ ÷ あたまと からだ ≒ 0.5。
// この 絵: かたの 高さ 58（毛こみ）、あたまと からだ 102（どう 78・あたま 24）、むねの 下〜じめん 20（かたの 高さの 3わり半）、しっぽ 44（太さ 15）
const PALLAS = (() => {
  const G = 40;
  // （1回目の 見なおし: どうが 大きく あたまが 小さく、あしが 柱で 白い クマに 見えた → どうを 小さく、あたまを 大きく まるく、
  //  みみは あたまの 上うしろに 小さく 出す（よこの ひくい ところに つくので、真横からは 小さな まるい でっぱりに 見える））
  const H = head({ at: [-46, -4], r: [12.6, 11.6], d: 2, ml: 3.4, mr: [8.8, 7.6], drop: 1.2, ears: [{ kind: 'round', a: -5.4, b: 9.8, rx: 3.6, ry: 2.6 }] });
  return quad({
    G, head: H,
    trunk: [[-22, 4, 14, 14.6], [3, 2, 21, 12.4], [25, 3, 13, 14]],
    extra: [{ c: [-20, -7, 5, 22, -8, 5], k: 10 }],
    neck: [[-27, 1, 12], [-36, -1.6, 11.4]],
    nF: foreLeg([-25, 10, 9.6], G, [12, -20, -1], [6.4, 4.2, 3.6]),
    fF: foreLeg([-19, 10, 9], G, [26, 12, 1], [6, 4, 3.4]),
    nH: hindLeg([27, 8, 11], G, [-6, 44, 1], [7, 4.2, 3.6]),
    fH: hindLeg([21, 8, 10.4], G, [-34, 30, -1], [6.6, 4, 3.4]),
    paw: [7.6, 3.6],
  });
})();
const pallasCat = {
  group: 'cat', level: 2, similar: ['cat', 'sandCat', 'lynx'],
  box: [-66, -22, 78, 42],
  draw(ctx) {
    const edge = '#4e463e';
    const H = PALLAS.head;
    const fdir = flow(12, -46);
    const dark = 'rgba(36,30,26,0.85)';
    let topE = null;
    let botE = null;
    let chestE = null;
    paint(ctx, PALLAS, {
      edge,
      stops: ['#e8ddcc', '#ccbca4', '#ac9a82', '#8a7860'],
      light: [0.3, 0.12],
      farStops: ['#7a6e62', '#8e8274', '#a09486'],
      farEar: { dx: 2.6, dy: 0.4, color: '#6a5e52' },
      shade: 'rgba(60,50,40,0.18)',
      bulge: 'rgba(255,250,240,0.22)',
      // 太い しっぽ（からだの 半分。くろい わ 3つと くろい 先）
      behind: () => bushyTail(ctx, [[34, -2], [44, -1], [53, 3], [60, 9], [64, 16]], [5.6, 6.8, 7, 6.6, 5.6], { stops: ['#bcb0a0', '#c4b8a8', '#b0a494'], ring: 'rgba(40,34,30,0.8)', rings: [[0.42, 0.49], [0.57, 0.64], [0.72, 0.79], [0.87, 1]], fz: '#a89c8c', tip: [0.86, '#2a2420'], dark: 'rgba(70,60,50,0.3)', lightC: 'rgba(250,246,238,0.45)', seed: 1401, len: 3.6 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -36, 34, 40, true);
        botE = edgeOf(body, -12, 24, 20, false, 22, 6);
        chestE = [-4, 1, 6, 11, 15].map((y) => [leftX(body, y) + 0.8, y]).filter(([x]) => Number.isFinite(x));
        // しもふり（毛の 先が 白い）: せなかは 白っぽく、おなか・あしは すこし こい
        ctx.fillStyle = vgrad(ctx, -20, 2, ['rgba(250,246,240,0.4)', 'rgba(250,246,240,0)']);
        ctx.fillRect(-110, -24, 230, 26);
        ctx.fillStyle = vgrad(ctx, 14, 40, ['rgba(90,76,62,0)', 'rgba(90,76,62,0.3)']);
        ctx.fillRect(-110, 14, 230, 30);
        // こしの うしろの うすい たての すじ（しま）
        for (const x of [18, 23, 28, 33]) band(ctx, [[x, -9], [x + 1, -3], [x + 1.4, 3]], [0.3, 0.8, 0.3], 'rgba(70,56,40,0.34)');
        // のど・あごは 白っぽい
        shape(ctx, [[-56, 4], [-48, 6], [-42, 10], [-39, 17], [-45, 14], [-51, 10], [-57, 7]], 'rgba(246,242,234,0.7)', null);
        // かお: 口の まわり・あご・目の 上は 白、ほおの くろい すじ 2本、ひたいの 小さな くろい 点
        shape(ctx, [H.L(13, -1), H.L(8, -1.4), H.L(4, -4.4), H.L(-2, -8.4), H.L(4, -10), H.L(10, -8.4), H.L(13.6, -4.6)], 'rgba(250,248,242,0.95)', null);
        shape(ctx, ell(...H.L(5.6, 5.8), 3.6, 1.6, 12, -0.1), 'rgba(250,248,242,0.75)', null);
        band(ctx, [H.L(3, 0.6), H.L(-1, -0.6), H.L(-5, -1.8), H.L(-8.6, -2.4)], [0.5, 1.1, 1, 0.4], dark);
        band(ctx, [H.L(4, -3), H.L(0, -4.6), H.L(-4, -5.6), H.L(-7.6, -6)], [0.4, 1, 0.9, 0.3], dark);
        for (const [a, b] of [[4.6, 8], [2.4, 8.6], [0.4, 8.4], [3.4, 9.6], [1, 9.8], [-1.4, 9.2]]) disc(ctx, ...H.L(a, b), 0.45, dark);
      },
      furs: [
        { n: 620, len: 2.6, dir: fdir, color: 'rgba(80,70,60,0.24)', seed: 1402, w: 0.3 },
        { n: 520, len: 2.6, dir: fdir, color: 'rgba(255,252,246,0.42)', seed: 1403, w: 0.3 },
      ],
      face: () => {
        // ふかふかの ふち（せなか・おなか・むね・ほお）。根もとは ふちの すこし 内がわ
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.6]), () => -0.45, () => 'rgba(206,198,186,0.95)', 170, 3, 1404, 0.45);
        if (botE?.length > 2) fuzz(ctx, botE.map(([x, y]) => [x, y - 0.6]), () => 1.55, () => 'rgba(150,138,124,0.9)', 90, 3.4, 1405, 0.45);
        if (chestE?.length > 2) fuzz(ctx, chestE, () => 2.3, () => 'rgba(232,226,216,0.95)', 50, 3.2, 1406, 0.45);
        fuzz(ctx, [H.L(-1, -7.6), H.L(-6, -8), H.L(-10, -5)], () => 1.9, () => 'rgba(236,232,224,0.95)', 30, 2.8, 1407, 0.4);
        // 小さな まるい みみ（あたまの よこの ひくい ところ。うちがわは うすい 色、ふちは 白い 毛）
        const E = H.earShapes[0];
        within(ctx, E, () => shape(ctx, ell(...H.L(-5, 9.6), 2.2, 1.4, 10), 'rgba(110,96,84,0.6)', null));
        stroke(ctx, E.slice(9, 16).concat(E.slice(0, 2)), 'rgba(246,242,234,0.9)', 0.7);
        muzzleMarks(ctx, H, { nose: '#b07c70', size: 0.8, mouth: 'rgba(60,50,44,0.8)', mw: 0.45 });
        // まるい ひとみ（こはく色の 目に まるい くろい ひとみ）
        const [ex, ey] = H.L(5.2, 2.8);
        mEye(ctx, ex, ey, 2.3, { iris: '#c8b04c', pupil: 'round', pr: 0.42, ring: 'rgba(40,32,24,0.9)', lid: 'rgba(60,50,40,0.7)' });
        disc(ctx, ex + 0.5, ey - 0.6, 0.5, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(10, -2.6);
        whiskers(ctx, wx, wy, [[-7, -1.2, 0.3], [-8, 1, 0.2], [-7, 3.2, -0.2]], 'rgba(255,255,255,0.92)', 0.28);
      },
    });
  },
};

// スナネコ（真横・左むき・あるく）: ひろく ひらたい あたまに、よこに ひらく 大きな 三角の みみ（あたまの よこの ひくい ところ。先は こい）。
// もようの すくない すなの 色（あしに うすい しま）。めじりから ほおへ 赤ちゃいろの すじ。しっぽに くろい わ 2つと くろい 先。
// 足の うらまで ふさふさの 毛（あつい すなの 上を あるく）。マヌルネコより 毛が みじかく ほっそり、フェネック（イヌの なかま・とても 大きな みみ）より 口先が みじかい
// 資料の 数字（Wikipedia 英語版・Animal Diversity Web・wildcatconservation.org）: あたまと からだ 39〜52cm、しっぽ 23〜31cm、
// かたの 高さ 24〜36cm、みみ 5〜7cm（ひくく よこに つく）
// → かたの 高さ ÷ あたまと からだ ≒ 0.6、しっぽ ÷ あたまと からだ ≒ 0.6、みみ ÷ かたの 高さ ≒ 0.2。
// この 絵: かたの 高さ 52、あたまと からだ 92（どう 70・あたま 22）、むねの 下〜じめん 23、しっぽ 56、みみ 9
const SANDCAT = (() => {
  const G = 36;
  const H = head({ at: [-47, -13], r: [10.4, 9.2], d: 4, ml: 4.4, mr: [7.6, 6], drop: 2, ears: [{ kind: 'point', a: -4.4, b: 4.6, w: 12.6, h: 13.4, lean: -6.4 }] });
  return quad({
    G, head: H,
    trunk: [[-23, -1, 12.6, 14], [2, -3.4, 21, 11], [23, -3, 12, 13]],
    extra: [{ c: [-21, -12.4, 4.4, 18, -13, 4.4], k: 10 }],
    neck: [[-27, -7, 10.6], [-36, -10, 9.6], [-42, -12, 9]],
    nF: foreLeg([-24, 4, 8.6], G, [12, -20, -1], [5.8, 3.8, 3.4]),
    fF: foreLeg([-19, 4, 8.2], G, [26, 12, 1], [5.6, 3.6, 3.2]),
    nH: hindLeg([25, 2, 10], G, [-6, 44, 1], [6.2, 3.8, 3.2]),
    fH: hindLeg([20, 2, 9.6], G, [-34, 30, -1], [6, 3.6, 3]),
    paw: [7.6, 3.4],
    tailSpine: [[31, -7], [42, -5], [52, 0], [59, 7], [63, 15], [64, 24], [63, 31]],
    tailW: [4.2, 4, 3.9, 3.8, 3.7, 3.5, 3.1],
  });
})();
const sandCat = {
  group: 'cat', level: 2, similar: ['cat', 'pallasCat', 'fennec'],
  box: [-62, -30, 70, 37],
  draw(ctx) {
    const edge = '#5a4228';
    const H = SANDCAT.head;
    const G = SANDCAT.G;
    const E = H.earShapes[0];
    paint(ctx, SANDCAT, {
      edge,
      stops: ['#f8eacc', '#e8d0a4', '#d2b482', '#b29462'],
      farStops: ['#a88a5e', '#bc9e70', '#ccb082'],
      farEar: { dx: 3, dy: 0.5, color: '#8a6e4a' },
      shade: 'rgba(110,80,40,0.16)',
      farPattern: (c, lg) => { for (const y of [14, 19]) stroke(ctx, [[-40, y], [40, y + 1]], 'rgba(120,86,48,0.35)', 1.2); },
      farFur: { n: 40, color: 'rgba(130,100,60,0.22)', seed: 1416 },
      behind: () => smoothTail(ctx, SANDCAT.tailSpine, SANDCAT.tailW, { stops: ['#dcc296', '#d2b688', '#c4a878'], edge, rings: [[0.6, 0.67], [0.74, 0.8]], ring: 'rgba(56,40,26,0.85)', tip: [0.87, 'rgba(34,24,16,0.95)'], fur: { n: 90, len: 1.6, color: 'rgba(130,96,56,0.22)', light: 'rgba(255,246,226,0.3)' }, seed: 1417 }),
      pattern: (c, body) => {
        glow(ctx, 2, 6, 26, 6, '252,246,232', 0.8);
        shape(ctx, [[-56, -6], [-48, -4], [-42, 2], [-40, 10], [-45, 6], [-51, 0], [-57, -3]], 'rgba(252,246,234,0.85)', null);
        // あしの うすい しま（手前の あし。ひじ・ひざの 下）
        legBands(ctx, SANDCAT.nF.slice(1), [0.28, 0.46], 'rgba(130,92,50,0.42)', 1.3);
        legBands(ctx, SANDCAT.nH.slice(1), [0.22, 0.4], 'rgba(130,92,50,0.42)', 1.3);
        // かお: 口の まわり・あご・目の まわりは 白、めじりから ほおへ 赤ちゃいろの すじ
        shape(ctx, [H.L(14, -1.4), H.L(9, -1.2), H.L(4, -4), H.L(-1, -8), H.L(5, -9.2), H.L(11, -7.6), H.L(14.6, -4.4)], 'rgba(252,248,240,0.95)', null);
        shape(ctx, ell(...H.L(4.4, 2.8), 3.4, 2.8, 12, -0.2), 'rgba(252,248,240,0.75)', null);
        band(ctx, [H.L(2.4, 1.6), H.L(-1.4, 0.6), H.L(-5, -0.6), H.L(-8, -1.4)], [0.5, 1, 0.8, 0.3], 'rgba(176,112,60,0.7)');
      },
      furs: [
        { n: 420, len: 1.7, dir: flow(6, -44), color: 'rgba(140,104,60,0.22)', seed: 1412 },
        { n: 300, len: 1.7, dir: flow(6, -44), color: 'rgba(255,248,230,0.32)', seed: 1413 },
      ],
      face: () => {
        // 大きな みみ: うちがわは 白っぽい 毛、先の ほうは こい ちゃいろ〜くろ
        within(ctx, E, () => {
          shape(ctx, E, lgrad(ctx, ...E[0], ...E[2], ['#d8bc8e', '#c8a676', '#5a4028']), null);
          shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2 + 0.4], [E[1][0] + 1.6, E[1][1] + 0.8], [E[2][0] + 0.6, E[2][1] + 3], [E[3][0] - 1.4, E[3][1] + 0.6]], 'rgba(252,244,228,0.85)', null);
        });
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], edge, 0.5);
        muzzleMarks(ctx, H, { nose: '#c08a7a', size: 0.8, mw: 0.45 });
        const [ex, ey] = H.L(4.4, 2.8);
        mEye(ctx, ex, ey, 2, { iris: '#bcb45c', pupil: 'slit', pr: 0.32, ring: 'rgba(60,44,26,0.9)', lid: 'rgba(90,66,40,0.7)' });
        disc(ctx, ex + 0.4, ey - 0.5, 0.42, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(11, -2.8);
        whiskers(ctx, wx, wy, [[-7, -1.2, 0.3], [-8, 1, 0.2], [-7, 3.2, -0.2]], 'rgba(255,255,255,0.92)', 0.28);
        // 足の うらの ふさふさの 毛（足の 下の ふちから すこし はみ出る）
        for (const [J, [len]] of [[SANDCAT.nF, SANDCAT.paw], [SANDCAT.nH, SANDCAT.paw]]) {
          const [x] = J[J.length - 1];
          fuzz(ctx, [[x + 1, G - 0.8], [x - len * 0.5, G - 0.6], [x - len - 0.6, G - 0.8]], () => PI / 2 + 0.6, () => 'rgba(236,220,190,0.95)', 26, 1.6, 1418, 0.35);
        }
      },
    });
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
    tailW: [6.2, 6, 5.8, 5.6, 5.4, 5.2, 5, 4.8, 4.2],
  });
})();
// くもの ような まだら 1つ（ふぞろいな 多角形。中を ぬって、ふちを とぎれとぎれの くろい 線で なぞる）
function cloud(ctx, x, y, rx, ry, rot, r, fill, rim, w) {
  const n = 9;
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * PI * 2;
    const s = 0.72 + r() * 0.5;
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
        const cells = [[-34, -12, 7.6, 4.4, -0.5], [-22, -2, 6.6, 4.4, -0.7], [-14, -15, 8, 4.6, -0.3], [-2, -4, 7.6, 4.8, -0.6], [8, -16, 8.6, 4.4, -0.2], [20, -4, 7.8, 5, -0.5], [30, -17, 7.6, 4.2, -0.2], [40, -6, 7.4, 5.4, -0.9], [48, -18, 5.6, 3.8, -0.4], [-30, 7, 5, 3.4, -0.4], [6, 7, 6, 3.2, -0.2], [28, 8, 5.4, 3.4, -0.6]];
        for (const [x, y, rx, ry, rot] of cells) cloud(ctx, x, y, rx, ry, rot, r, 'rgba(116,88,56,0.72)', black, 1.3);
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
export const SPECIES = {
  pallasCat,
  sandCat,
  cloudedLeopard,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  pallasCat: [[0, -10], [-57, -14], [-45, -10], [66, 6]],
  sandCat: [[-52, -24], [0, -8], [58, 12], [-30, 35]],
  cloudedLeopard: [[-2, -6], [100, 29], [-46, 37], [-45, -22]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
