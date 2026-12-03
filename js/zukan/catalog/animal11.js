// catalog/animal11.js — どうぶつの ずかん画: ネコ・イヌ・クマ・イタチの なかま 10種（v0.21.12。30種を 足して 120種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal13.js を 1つに まとめる。
// きまり（v0.21.0〜v0.21.11 で 決まった こと）:
// - 見分けポイント（i18n/zukan/animal.js の marks）を 先に 決めて その とおりに 描く。オスと メスで ちがう 種類は オス
// - 先に 資料で 実物の 比率（かたの 高さ・あたまと からだの 長さ・しっぽ・むねの ふかさ）を しらべ、種類ごとに コメントに 書いて その 数字で 組む
// - 組み方は OK の ヒョウ・オオカミ（animal5.js）と 同じ: むね・どう・こしの だえんで どうを くびれさせ、くびは あたまへ ほそく、
//   あしは ほねの 長さと 角度（bones）で 歩く すがた。前足は かたの 下、うしろ足は こしの 下（足先を おなかの 下に あつめない）
//   （v0.21.9 の「あたま〜おしりが 同じ 太さの つつ・太い 柱の あし」は ずんぐりむっくりと 言われた ので 使わない）
// - 似た どうぶつ（にた 種類）と ならべて、図鑑の 見分け方が ひと目で わかる ように 大きく はっきり 描く
//   （v0.21.11「パッと見て ジャガーと ヒョウの 違いが わからん」）
// - 口は とじる。こわく しない。毛の ふさは からだの ふちに つける（浮かせない）。見える ところの 手・足は 描く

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

// ---------- ネコの なかま ----------

// ピューマ（真横・左むき・しのび歩く）: もようの ない ちゃいろの からだ（ヒョウ・ジャガー・チーターとの ちがい。点も わも ない）。
// からだの わりに 小さな まるい あたま、ながく 太い しっぽ（先が くろい。たれて 先が 上へ）、口の まわり・あご・のどが 白く、
// ひげの つけね（口先の よこ）が くろい。みみの うらは くろっぽい。うしろあしが 長く、こしが かたより すこし 高い
// 資料の 数字（Animal Diversity Web・Britannica・wildcatconservation.org）: あたまと からだ 100〜150cm（オス 102〜154）、
// かたの 高さ 60〜76cm、しっぽ 60〜90cm（ぜんたいの 3分の1）
// → かたの 高さ ÷ あたまと からだ ≒ 0.52、しっぽ ÷ あたまと からだ ≒ 0.6。
// この 絵: かたの 高さ 71、あたまと からだ 132（どう 104・あたま 28）、しっぽ 84、むねの ふかさ 39、むねの 下〜じめん 31、こしは かたより 1 高い。あたまは ヒョウの 8わり
const PUMA = (() => {
  const G = 40;
  const H = head({ at: [-67, -24], r: [11.6, 11.6], d: 10, ml: 7, mr: [8.4, 7.2], drop: 3.6, ears: [{ kind: 'round', a: -4.4, b: 10.8, rx: 3.8, ry: 4.4 }] });
  return quad({
    G, head: H,
    // v0.21.12 直し（係の 見なおし「ヒョウより おもく ひくく 見える。おなかが たれ、こしが まるい こぶに なる」）:
    // どうを 4 上げて あしの 見える ところを 14% 長く、おなかは うしろあしへ むかって きゅっと 上げる。
    // せなかは かた → こしへ なめらかに すこし 上がる 1本の 線（せなかの だえんで こしの こぶを なくす）
    // せなかの 線は つつ（c）で 引く。ほそ長い だえんは きょりの はかり方の せいで はしより 先まで ふくらみ、
    // しりの 上に 四角い かどや 段を 作る（v0.21.12 で 見つけた）。つつの 先は こしの まるい だえんの 中で おわらせる
    trunk: [[-30, -10, 18.4, 19.4], [4, -15, 30, 10.6], [42, -15.2, 15.6, 18.2], [-30, -25, 13.4, 6.4], [29, -17, 11, 8.6]],
    extra: [{ c: [-26, -26.2, 5.4, 36, -28.2, 5.4], k: 10 }],
    neck: [[-35, -17, 15], [-48, -19.4, 12], [-58, -21, 10]],
    nF: foreLeg([-35, -6, 14], G, [14, -24, -1], [9.6, 6, 4.6]),
    fF: foreLeg([-28, -6, 13], G, [30, 14, 1], [9, 5.6, 4.2]),
    nH: hindLeg([43, -10, 15.4], G, [-8, 50, 1], [10, 5.2, 4.2]),
    fH: hindLeg([36, -10, 14.4], G, [-40, 36, -1], [9.4, 4.8, 3.8]),
    paw: [11, 4.6], pawH: [10.4, 4.2],
    // しっぽ（なめらかに 描く ため blob には 入れず、behind で 描く）: こしの うしろから たれて、先が 上へ
    tailSpine: [[50, -21], [62, -16], [72, -7], [79, 5], [83, 16], [88, 24], [96, 27], [103, 24], [107, 19]],
    tailW: [5.2, 4.8, 4.6, 4.5, 4.4, 4.3, 4.2, 4, 3.4],
  });
})();
const puma = {
  group: 'cat', level: 2, similar: ['lion', 'cheetah', 'leopard'],
  box: [-86, -40, 112, 42],
  draw(ctx) {
    const edge = '#4a3218';
    const H = PUMA.head;
    paint(ctx, PUMA, {
      edge,
      stops: ['#ecc896', '#d4a46a', '#b8874e', '#94693a'],
      farStops: ['#8a6438', '#a07a4a', '#b48e5c'],
      farEar: { dx: 3.2, dy: 0.5, color: '#4a3220' },
      shade: 'rgba(80,50,20,0.16)',
      farFur: { n: 50, color: 'rgba(120,84,40,0.22)', seed: 1106 },
      behind: () => smoothTail(ctx, PUMA.tailSpine, PUMA.tailW, { stops: ['#c89a62', '#b8874e', '#a87a46'], edge, tip: [0.84, 'rgba(40,26,14,0.94)'], fur: { n: 140, len: 1.8, color: 'rgba(110,72,30,0.24)', light: 'rgba(255,244,220,0.26)' }, seed: 1107 }),
      pattern: (c, body) => {
        // せなかは すこし こく、おなか・あしの うちがわは クリーム（もようは ない）
        ctx.fillStyle = vgrad(ctx, -36, -12, ['rgba(130,86,36,0.34)', 'rgba(130,86,36,0)']);
        ctx.fillRect(-110, -44, 230, 32);
        // （はばの ある 帯に すると あしを よこぎる すじに 見える ので、おなかの 下だけに ぼかした だえん）
        glow(ctx, 2, -2, 32, 6, '250,240,222', 0.8);
        // のど〜むねの 白
        shape(ctx, [[-64, -12], [-55, -10], [-48, -3], [-45, 7], [-51, 2], [-57, -4], [-65, -8]], 'rgba(250,244,230,0.85)', null);
        // かお: 口の まわり・あごは 白、口先の よこ（ひげの つけね）は くろ、はなすじは こい
        shape(ctx, [H.L(19, -1.4), H.L(12, -0.8), H.L(6, -3.4), H.L(-1, -10.4), H.L(5, -12), H.L(13, -9.6), H.L(19, -6)], 'rgba(252,248,238,0.95)', null);
        // ひげの つけねの くろ（上くちびるの よこ。こい ところは 小さく、まわりは ぼかす）
        shape(ctx, ell(...H.L(9.2, -3.6), 3.4, 1.9, 12, -0.15), 'rgba(34,22,14,0.3)', null);
        shape(ctx, ell(...H.L(9.8, -3.4), 2, 1.1, 12, -0.15), 'rgba(34,22,14,0.75)', null);
        shape(ctx, ell(...H.L(4.4, 6.6), 3, 1.4, 12, -0.3), 'rgba(252,248,238,0.7)', null);
        stroke(ctx, [H.L(17, 3), H.L(11, 4.6), H.L(5, 7.6)], 'rgba(110,70,30,0.35)', 2.2);
      },
      furs: [
        { n: 520, len: 1.8, dir: flow(6, -60), color: 'rgba(110,72,30,0.22)', seed: 1101 },
        { n: 360, len: 1.8, dir: flow(6, -60), color: 'rgba(255,244,220,0.3)', seed: 1102 },
      ],
      face: () => {
        // みみ: うらは くろっぽい（ふちだけ）、うちがわは うすい 色
        within(ctx, H.earShapes[0], () => {
          shape(ctx, ell(...H.L(-4, 10.8), 2.1, 2.6, 10), 'rgba(250,232,200,0.75)', null);
          stroke(ctx, [H.L(-8.6, 9.6), H.L(-8, 13.4), H.L(-5, 15.4), H.L(-1.4, 14.6)], 'rgba(40,26,14,0.8)', 1.6);
        });
        muzzleMarks(ctx, H, { nose: '#c08070', size: 0.7, mw: 0.55 });
        fierceEye(ctx, H.L(4.6, 4.2), 2, { iris: '#c8a848', brow: '#cc9a5c', tilt: 0.3 });
        const [wx, wy] = H.L(10.4, -3.2);
        whiskers(ctx, wx, wy, [[-8, -1.4, 0.4], [-9, 1, 0.2], [-8, 3.4, -0.2]], 'rgba(255,255,255,0.92)', 0.3);
      },
    });
  },
};

// カラカル（真横・左むき・あるく）: とても 長く とがった みみの 先に 長い くろい ふさげ（みみの うらは くろ）。もようの ない あかちゃいろの からだ
// （オオヤマネコの ような 点・ほおの えりまきは ない）。ほっそりした からだに 長い あし（こしが かたより 高い）、しっぽは 中くらい。
// めがしらから はなの よこへ くろい すじ、目の 上にも くろい すじ、目の まわり・口の まわり・のどは 白
// 資料の 数字（Wikipedia 英語版・Animal Diversity Web・Britannica）: かたの 高さ 40〜50cm、あたまと からだ 62〜108cm（オス 78〜108）、
// しっぽ 18〜34cm、みみの ふさげ 4.5cm
// → かたの 高さ ÷ あたまと からだ ≒ 0.58（あしが 長い）、しっぽ ÷ あたまと からだ ≒ 0.27。
// この 絵: かたの 高さ 69、あたまと からだ 118（どう 94・あたま 24）、しっぽ 32、みみ 15＋ふさげ 7、こしは かたより 2 高い
const CARACAL = (() => {
  const G = 40;
  const H = head({ at: [-58, -25], r: [9.8, 9.4], d: 8, ml: 7, mr: [7, 5.6], drop: 2.6, ears: [{ kind: 'point', a: -3.4, b: 6.8, w: 7.8, h: 15, lean: -2.6 }] });
  return quad({
    G, head: H,
    // v0.21.12 直し（係の 見なおし「こしが まるい こぶに なり、りんかくが でこぼこ」）: せなかの だえんで かた〜こしを 1本の
    // なめらかな 線に（こしへ すこし 上がる）。おなかは うしろへ きゅっと 上げて、ひきしまった からだに
    trunk: [[-28, -8, 15.6, 17], [3, -13, 29, 9.4], [36, -13, 14, 16.4], [-26, -24, 12, 5.4], [24, -15, 10, 7.6]],
    extra: [{ c: [-35, -24, 5, 31, -26.6, 5], k: 10 }],
    neck: [[-32, -16.6, 12.6], [-43, -20.4, 10.2], [-52, -23, 8.6]],
    nF: foreLeg([-31, -4, 11.4], G, [14, -22, -1], [7.2, 4.4, 3.4]),
    fF: foreLeg([-25, -4, 10.6], G, [28, 14, 1], [6.8, 4.2, 3.2]),
    nH: hindLeg([37, -8, 13], G, [-8, 50, 1], [8, 4, 3.2]),
    fH: hindLeg([31, -8, 12], G, [-40, 36, -1], [7.4, 3.8, 3]),
    paw: [8.6, 3.6], pawH: [8.2, 3.4],
    tailSpine: [[44, -21], [53, -16], [58, -8], [60, 1], [60, 9]],
    tailW: [4.2, 3.9, 3.6, 3.4, 2.9],
  });
})();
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
const caracal = {
  group: 'cat', level: 3, similar: ['lynx', 'serval', 'puma'],
  box: [-74, -56, 66, 42],
  draw(ctx) {
    const edge = '#4a2a14';
    const H = CARACAL.head;
    const E = H.earShapes[0];
    const black = 'rgba(28,18,12,0.92)';
    paint(ctx, CARACAL, {
      edge,
      stops: ['#eebc8c', '#d4935e', '#ba7646', '#965a30'],
      farStops: ['#8a5430', '#a06840', '#b47a50'],
      shade: 'rgba(90,44,16,0.16)',
      farFur: { n: 40, color: 'rgba(120,64,30,0.22)', seed: 1126 },
      behind: () => {
        // むこうの みみ（くろい うら）と ふさげ
        const Ef = E.map(([x, y]) => [x + 3.2, y + 0.8]);
        shape(ctx, Ef, '#241a16', edge, 0.45);
        earTuft(ctx, Ef, 6.4);
        smoothTail(ctx, CARACAL.tailSpine, CARACAL.tailW, { stops: ['#c8885a', '#b8784a', '#a46a42'], edge, tip: [0.86, 'rgba(60,36,22,0.7)'], fur: { n: 70, len: 1.6, color: 'rgba(110,56,24,0.24)', light: 'rgba(255,236,210,0.26)' }, seed: 1127 });
      },
      pattern: (c, body) => {
        ctx.fillStyle = vgrad(ctx, -32, -10, ['rgba(150,74,26,0.3)', 'rgba(150,74,26,0)']);
        ctx.fillRect(-110, -40, 230, 30);
        glow(ctx, 6, -1, 30, 6, '252,244,230', 0.78);
        // のど・むねの 白
        shape(ctx, [[-56, -17], [-48, -13], [-42, -5], [-40, 5], [-45, 1], [-50, -7], [-57, -13]], 'rgba(252,246,236,0.85)', null);
        // かお: 口の まわり・あご・目の まわりは 白
        shape(ctx, [H.L(15, -1.6), H.L(9, -1), H.L(4, -3.6), H.L(-2, -8.6), H.L(4, -10), H.L(11, -8), H.L(15, -5)], 'rgba(252,248,240,0.95)', null);
        shape(ctx, ell(...H.L(3.8, 3.2), 3.4, 2.6, 12, -0.3), 'rgba(252,248,240,0.85)', null);
      },
      furs: [
        { n: 420, len: 1.6, dir: flow(4, -52), color: 'rgba(120,60,22,0.22)', seed: 1121 },
        { n: 300, len: 1.6, dir: flow(4, -52), color: 'rgba(255,236,210,0.3)', seed: 1122 },
      ],
      face: () => {
        // みみ: うらは くろ（まえの ふちだけ 白い 毛）、先に 長い くろい ふさげ
        within(ctx, E, () => {
          shape(ctx, E, lgrad(ctx, ...E[4], ...E[2], ['#6a4430', '#2a1e18', '#1a1410']), null);
          stroke(ctx, [E[4], E[3], E[2]], 'rgba(250,240,226,0.75)', 1.2);
        });
        stroke(ctx, [E[0], E[1], E[2], E[3]], edge, 0.5);
        earTuft(ctx, E, 7.2);
        // めがしらから はなの よこへ くろい すじ、目の 上の くろい すじ
        band(ctx, [H.L(5.8, 2.6), H.L(8, 1.4), H.L(10.4, -0.2), H.L(12.4, -1.4)], [0.5, 0.9, 0.8, 0.4], black);
        band(ctx, [H.L(6, 5), H.L(3.4, 6.4), H.L(0, 6.8)], [0.4, 0.8, 0.3], black);
        // ひげの つけねの くろい てん
        for (const [a, b] of [[12.6, -2.6], [10.6, -3], [8.8, -3.2], [11.8, -4.2], [9.8, -4.6]]) disc(ctx, ...H.L(a, b), 0.36, 'rgba(40,24,14,0.8)');
        muzzleMarks(ctx, H, { nose: '#b87a6a', size: 0.8, mw: 0.5 });
        fierceEye(ctx, H.L(3.8, 3.4), 1.7, { iris: '#c8a046', brow: '#d29660', tilt: 0.3 });
        const [wx, wy] = H.L(12.4, -3.2);
        whiskers(ctx, wx, wy, [[-8, -1.4, 0.4], [-9, 1, 0.2], [-8, 3.4, -0.2]], 'rgba(255,255,255,0.92)', 0.28);
      },
    });
  },
};

// イリオモテヤマネコ（真横・左むき・ひくく あるく）: くらい はいいろがかった ちゃいろに、くろっぽい 点が よこの すじに ならぶ。
// ひたいから くびへ のびる 4〜5本の くろい すじ、めがしらから 上へ のびる 白い すじ。まるい みみの うらに 白い 点。
// 先まで 太さが かわらない 太い しっぽ（からだの 4わり。先の ほうに こい わ）。イエネコより どうが 長く あしが みじかい（ひくく あるく）
// 資料の 数字（星野リゾート 西表島ガイド・環境省 九州地方環境事務所・Wikipedia 英語版・係の しらべ）: あたまと からだ 50〜60cm、体重 4kg 前後、
// しっぽは あたまと からだの 4わり くらいで 先まで 太い、ひたい〜くびの すじ 4〜7本（かたまでは とどかない）、みみの うしろに 白い 点
// → この 絵: かたの 高さ 59、あたまと からだ 135（どう 108・あたま 27）、むねの 下〜じめん 23（かたの 高さの 4わり）、しっぽ 52（太さ 11 で 先まで 同じ）
const IRIOMOTE = (() => {
  const G = 40;
  const H = head({ at: [-63, -12], r: [12, 11.4], d: 6, ml: 6, mr: [8.6, 6.8], drop: 2.6, ears: [{ kind: 'round', a: -5.2, b: 10.4, rx: 3.3, ry: 4.6 }] });
  return quad({
    G, head: H,
    trunk: [[-30, 0, 17, 17.4], [8, -2, 36, 12.4], [44, -1, 15.6, 16.4], [-29, -13, 12.6, 6.4], [43, -14, 11.6, 5.6]],
    neck: [[-35, -5, 13.6], [-47, -8, 11.6], [-57, -10.6, 10.4]],
    nF: foreLeg([-34, 5, 13], G, [14, -22, -1], [9, 5.8, 4.6]),
    fF: foreLeg([-28, 5, 12], G, [28, 14, 1], [8.6, 5.4, 4.4]),
    nH: hindLeg([45, 2, 14.6], G, [-8, 48, 1], [9.4, 5.2, 4.2]),
    fH: hindLeg([39, 2, 13.6], G, [-38, 34, -1], [8.8, 4.8, 4]),
    paw: [10, 4.6], pawH: [9.6, 4.4],
    tailSpine: [[54, -6], [64, -3], [72, 3], [78, 11], [82, 20], [84, 29]],
    tailW: [5.8, 5.8, 5.7, 5.7, 5.6, 5.6],
  });
})();
const iriomoteCat = {
  group: 'cat', level: 2, similar: ['cat', 'leopard', 'lynx'],
  box: [-82, -30, 90, 42],
  draw(ctx) {
    const edge = '#3a3026';
    const H = IRIOMOTE.head;
    const dark = 'rgba(34,26,20,0.88)';
    const spot = (x, y, v, r) => shape(ctx, ell(x, y, (1.1 + r() * 0.4) * v, (0.75 + r() * 0.25) * v, 8, (r() - 0.5) * 0.4 + PI / 2), 'rgba(40,30,22,0.8)', null);
    paint(ctx, IRIOMOTE, {
      edge,
      stops: ['#c6b294', '#a28c72', '#82705c', '#625446'],
      farStops: ['#5e5044', '#72624e', '#86745e'],
      farEar: { dx: 3.2, dy: 0.5, color: '#3a3028' },
      shade: 'rgba(40,30,20,0.16)',
      farPattern: (c, lg) => scatter(lg, 4.2, 1136, () => 0.75, spot),
      farFur: { n: 50, color: 'rgba(60,46,34,0.22)', seed: 1137 },
      behind: () => smoothTail(ctx, IRIOMOTE.tailSpine, IRIOMOTE.tailW, { stops: ['#a8947a', '#9a866c', '#8a7860'], edge, rings: [[0.42, 0.5], [0.58, 0.66], [0.74, 0.82]], ring: 'rgba(36,28,22,0.88)', tip: [0.9, 'rgba(30,24,20,0.95)'], fur: { n: 120, len: 1.8, color: 'rgba(40,30,22,0.26)', light: 'rgba(240,228,206,0.22)' }, seed: 1138 }),
      pattern: (c, body) => {
        ctx.fillStyle = vgrad(ctx, -26, -6, ['rgba(70,56,40,0.34)', 'rgba(70,56,40,0)']);
        ctx.fillRect(-110, -40, 230, 34);
        glow(ctx, 6, 4, 32, 7, '238,228,208', 0.7);
        shape(ctx, [[-62, -2], [-54, 0], [-48, 6], [-46, 15], [-52, 11], [-58, 5], [-64, 1]], 'rgba(240,232,214,0.8)', null);
        // くびの すじ（あたまの すじの つづき。くびの 上の ふちに そって 4本、かたの 手前で とまる）
        const neckTop = edgeOf(body, -51, -36, 9, true);
        if (neckTop.length > 2) for (const [o, w] of [[1.8, 1.3], [4.2, 1.4], [6.6, 1.3], [9, 1]]) band(ctx, neckTop.map(([x, y]) => [x, y + o]), neckTop.map((_, i, A) => w * (0.3 + 0.7 * Math.sin((PI * (i + 0.5)) / A.length))), 'rgba(40,30,22,0.82)');
        // からだの 点: せなか〜わきは よこに ならぶ 点の 列（せなかでは すじに つながる）、あし・おなかは 小さな 点。
        // 点の 大きさ・あいだは ふぞろいに（そろえると ぬい目の ような 線に 見える）
        const rr = seeded(1131);
        for (let row = 0; row < 6; row++) {
          const y0 = -16 + row * 5.2;
          for (let x = -38 + (row % 2) * 2.6 + rr() * 2; x < 58; x += 4.6 + rr() * 3.2) {
            if (rr() < 0.12) continue;
            const y = y0 + (rr() - 0.5) * 1.6 + (x > 36 ? (x - 36) * 0.08 : 0);
            const v = (row < 2 ? 1.15 : 0.95) * (0.8 + rr() * 0.4);
            const long = row < 2 && rr() < 0.35 ? 1.7 : 1;
            shape(ctx, ell(x, y, (1.3 + rr() * 0.6) * v * long, (0.75 + rr() * 0.3) * v, 8, (rr() - 0.5) * 0.3), 'rgba(40,30,22,0.8)', null);
          }
        }
        scatter(body, 4.6, 1139, (x, y) => (y > 15 ? 0.72 : x < -42 && x > -56 && y > 2 ? 0.7 : 0), spot);
        // かお: 口の まわり・あご 白、ひたいから くびへの くろい すじ（あいだは 白っぽい）、目の まわりの 白い すじ
        shape(ctx, [H.L(16, -1.4), H.L(10, -0.8), H.L(5, -3.4), H.L(-1, -9.6), H.L(5, -11), H.L(12, -9), H.L(16, -5)], 'rgba(246,240,228,0.95)', null);
        // ひたいから あたまの うしろへ のびる くろい すじ 4本（くびの すじへ つづく）と、あいだの 白っぽい すじ
        for (const [b, w] of [[6.8, 1], [8.6, 1.2], [10.4, 1.2], [12, 1]]) band(ctx, [H.L(5.6, b - 0.8), H.L(1, b), H.L(-5, b + 0.1), H.L(-12, b - 1.4)], [0.3, w, w, w * 0.8], dark);
        for (const b of [7.7, 9.5]) stroke(ctx, [H.L(4, b - 0.4), H.L(-1, b + 0.1), H.L(-7, b)], 'rgba(240,232,214,0.55)', 0.6);
        // めがしらから 上へ のびる 白い すじ
        band(ctx, [H.L(8.8, 2.2), H.L(7.6, 4.4), H.L(5.4, 6.2), H.L(3, 6.8)], [0.5, 1.2, 1, 0.3], 'rgba(252,248,240,0.97)');
        band(ctx, [H.L(7.4, 0.6), H.L(4, 0.2), H.L(0.6, 1.4)], [0.5, 1, 0.4], 'rgba(250,246,236,0.9)');
        band(ctx, [H.L(1, 2.4), H.L(-3.4, 1), H.L(-7, -2.6)], [0.6, 1.1, 0.4], dark);
      },
      furs: [
        { n: 460, len: 1.7, dir: flow(6, -56), color: 'rgba(50,38,26,0.24)', seed: 1132 },
        { n: 300, len: 1.7, dir: flow(6, -56), color: 'rgba(240,228,206,0.26)', seed: 1133 },
      ],
      face: () => {
        // まるい みみ: うらは こい はいいろ、上の ほうに 白い 点（まるい わの まんなかに 白い 点を おくと 目玉に 見える ので、
        // まえの ふちは からだの 色の まま、白い 点は 上うしろへ ずらして たてながに）
        const E = H.earShapes[0];
        within(ctx, E, () => {
          shape(ctx, E, '#4a3e34', null);
          shape(ctx, ell(...H.L(-2.6, 10.2), 1.6, 4.4, 12), 'rgba(150,132,110,0.9)', null);
          shape(ctx, ell(...H.L(-6.2, 11.6), 0.9, 1.5, 10, 0.2), 'rgba(244,238,226,0.92)', null);
        });
        stroke(ctx, [H.L(-8.2, 9), H.L(-8.2, 12.6), H.L(-5.6, 14.8)], edge, 0.45);
        muzzleMarks(ctx, H, { nose: '#9a6a5a', size: 0.8, mw: 0.5 });
        fierceEye(ctx, H.L(4.8, 3.8), 2, { iris: '#a88a3a', brow: '#9c8670', tilt: 0.2 });
        for (const [a, b] of [[13.4, -2.4], [11.4, -2.8], [9.6, -3], [12.6, -4], [10.6, -4.4]]) disc(ctx, ...H.L(a, b), 0.36, 'rgba(40,30,22,0.75)');
        const [wx, wy] = H.L(12.6, -3);
        whiskers(ctx, wx, wy, [[-8, -1.4, 0.4], [-9, 1, 0.2], [-8, 3.4, -0.2]], 'rgba(255,255,255,0.92)', 0.28);
      },
    });
  },
};

// ---------- イヌの なかま ----------

// ホッキョクギツネ（ふゆの すがた・真横・左むき・あるく）: まっしろな ふかふかの 長い 毛（かげは うすい 青はいいろ）。
// 小さく まるい みみ、アカギツネより みじかい（でも とがった）口先、くろい はなと 目。アカギツネより すこし あしが みじかく、
// ふかふかの 毛で からだが まるく 見える。とても ふさふさの 長い しっぽ。ひと目で「白い キツネ」と わかる ように、
// からだの 形は アカギツネ（animal2.js の fox）と 同じ つくり（ふかい むね・きゅっと 上がった おなか・ほそい あし・小さな 足）
// v0.21.12 直し（係の 見なおし「白い 小さな ホッキョクグマ・白い イヌに 見える。からだが 大きく あたまが 小さい、あしが クマの 柱」）
// 資料の 数字（Britannica・National Geographic・dimensions.com）: かたの 高さ 25〜30cm、あたまと からだ 46〜68cm（50〜60）、しっぽ 30cm くらい
// （からだの 6わり）。みじかい 口先と あし、みじかく まるい みみ（さむさで 熱を にがさない）
// → この 絵: かたの 高さ 52、あたまと からだ 94（どう 72・あたま 22）、むねの 下〜じめん 24（アカギツネは 31）、しっぽ 54（太さ 29）、みみの 高さ 7
const ARCTICFOX = (() => {
  const G = 36;
  const H = head({ at: [-45, -18], r: [9.4, 8.8], d: 12, ml: 8.6, mr: [5.4, 3], drop: 2.2, ears: [{ kind: 'point', a: -3.2, b: 7, w: 7.8, h: 8, lean: -1.2 }] });
  return quad({
    G, head: H,
    // むね（ふかい）・どう（おなかは うしろへ 上がる）・こし・せなか
    trunk: [[-23, -2, 12.6, 14.4], [1, -4.6, 23, 10], [23, -4, 12.4, 11.8]],
    extra: [{ c: [-20, -12.8, 3.8, 17, -12.6, 3.8], k: 10 }],
    neck: [[-25, -9, 9.6], [-34, -13.6, 8.4], [-40, -16, 7.6]],
    nF: foreLeg([-25, 5, 7.6], G, [12, -20, -1], [4.8, 3, 2.5]),
    fF: foreLeg([-20, 5, 7.2], G, [26, 12, 1], [4.6, 2.9, 2.4]),
    nH: hindLeg([25, 3, 9], G, [-6, 44, 1], [5.4, 3.1, 2.5]),
    fH: hindLeg([20, 3, 8.6], G, [-34, 30, -1], [5.2, 3, 2.4]),
    paw: [5.4, 2.4], pawH: [5.6, 2.3],
  });
})();
const arcticFox = {
  group: 'dog', level: 2, similar: ['fox', 'fennec', 'wolf'],
  box: [-62, -29, 90, 37],
  draw(ctx) {
    const edge = '#7a7a82';
    const H = ARCTICFOX.head;
    const G = ARCTICFOX.G;
    const fdir = flow(9, -42);
    let topE = null;
    let botE = null;
    let chestE = null;
    let rearE = null;
    paint(ctx, ARCTICFOX, {
      edge,
      stops: ['#ffffff', '#f8f8f6', '#e8eaec', '#d0d4da'],
      light: [0.3, 0.1],
      farStops: ['#c2c6ce', '#d2d6dc', '#dedfe4'],
      farEar: { dx: 3, dy: 0.4, color: '#c8cbd2' },
      shade: 'rgba(100,112,136,0.24)',
      bulge: 'rgba(255,255,255,0.5)',
      toes: 'rgba(120,124,136,0.6)',
      vol: { dark: 0.1, wide: 3.4, light: 0.04 },
      // とても ふさふさの しっぽ（からだと 同じ くらいの 太さ。うしろへ ながれて 先が すこし 下がる）
      behind: () => bushyTail(ctx, [[30, -8], [44, -9], [57, -5], [69, 2], [79, 9]], [7.6, 12.6, 14.4, 13.2, 7.6], { stops: ['#f2f3f4', '#ffffff', '#eceef0', '#dde0e4'], fz: '#e2e4e8', dark: 'rgba(110,120,140,0.28)', lightC: 'rgba(255,255,255,0.6)', seed: 1141, len: 4.4 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -36, 34, 36, true);
        botE = edgeOf(body, -12, 18, 16, false, 14, -2);
        chestE = [-12, -7, -2, 3, 8].map((y) => [leftX(body, y) + 0.8, y]).filter(([x]) => Number.isFinite(x));
        rearE = [-13, -9, -5, -1, 3].map((y) => [rightX(body, y) - 0.8, y]).filter(([x]) => Number.isFinite(x));
        // 白い 毛の かげ: おなか・あしの うちがわは うすい 青はいいろ
        ctx.fillStyle = vgrad(ctx, 4, 30, ['rgba(120,132,160,0)', 'rgba(120,132,160,0.26)', 'rgba(120,132,160,0.14)']);
        ctx.fillRect(-110, 4, 220, 40);
        for (const [x, y, r] of [[-22, -6, 13], [24, -6, 12], [1, -9, 15], [-44, -20, 8]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      },
      furs: [
        { n: 480, len: 2.6, dir: fdir, color: 'rgba(110,118,136,0.24)', seed: 1142, w: 0.3 },
        { n: 300, len: 2.4, dir: fdir, color: 'rgba(255,255,255,0.7)', seed: 1143 },
      ],
      face: () => {
        // ふかふかの ふち（せなか・おなか・むね）。根もとは ふちの すこし 内がわ、形は キツネの まま
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.6]), () => -0.75 + 0.3, () => 'rgba(214,218,226,0.95)', 130, 2.8, 1144, 0.45);
        if (botE) fuzz(ctx, botE.map(([x, y]) => [x, y - 0.6]), () => 1.5, () => 'rgba(228,230,236,0.95)', 70, 3, 1145, 0.45);
        if (chestE?.length > 2) fuzz(ctx, chestE, () => 2.4, () => 'rgba(232,234,240,0.95)', 50, 3.2, 1146, 0.45);
        // しりの うしろの ふち: 毛が しっぽの つけねへ かぶさる（りんかくの たての 線が しっぽの 前に かたく 見えない ように）
        if (rearE?.length > 2) {
          fuzz(ctx, rearE, () => 0.25, () => 'rgba(244,245,248,0.97)', 70, 3.6, 1148, 0.6);
          fuzz(ctx, rearE, () => 0.35, () => 'rgba(206,210,220,0.8)', 30, 3, 1149, 0.4);
        }
        fuzz(ctx, [H.L(-2, -7.6), H.L(-6.6, -7), H.L(-10, -3.6)], () => 1.6, () => 'rgba(236,238,242,0.95)', 26, 2.8, 1147, 0.4);
        // みみ（小さく まるみの ある 三角。うちがわは うすい はいいろ、ふちは 白い 毛）
        const E = H.earShapes[0];
        within(ctx, E, () => shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2 + 0.6], [E[1][0] + 1.2, E[1][1] + 0.6], [E[2][0] + 0.2, E[2][1] + 1.8], [E[3][0] - 1.2, E[3][1] + 0.6]], 'rgba(150,146,160,0.55)', null));
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], edge, 0.45);
        // くろい はなと 目（白い かおの 中で はっきり）、口の 線
        muzzleMarks(ctx, H, { size: 1.25, mouth: 'rgba(40,40,44,0.8)' });
        mEye(ctx, ...H.L(3.6, 2.8), 1.55, { iris: '#5a3c1c', pr: 0.6, ring: 'rgba(24,20,18,0.95)', lid: 'rgba(60,60,68,0.6)' });
        disc(ctx, ...H.L(4.1, 3.3), 0.42, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(13.6, -2.4);
        whiskers(ctx, wx, wy, [[-7, 0.6, 0.2], [-6.6, 2.6, 0]], 'rgba(110,110,120,0.5)', 0.25);
        void G;
      },
    });
  },
};

// タテガミオオカミ（真横・左むき・あるく）: あかちゃいろの からだに、ひざ・ひじから 下が くろい とても 長い あし（竹馬の よう）。
// くびの うしろから かたの くろい たてがみ。大きく たて長の みみ（うちがわは 白）。キツネの ような 長い 口先（先は くろ）。
// のど と しっぽの 先は 白。からだは みじかく、こしは ほそい
// 資料の 数字（Britannica・Animal Diversity Web・SeaWorld・Wikipedia 英語版）: かたの 高さ 74〜90cm、あたまと からだ 100〜132cm、
// しっぽ 28〜49cm、みみ 17〜18cm、体重 20〜26kg
// → かたの 高さ ÷ あたまと からだ ≒ 0.75（イヌの なかまで いちばん あしが 長い）、みみ ÷ かたの 高さ ≒ 0.2。
// この 絵: かたの 高さ 91、あたまと からだ 118（どう 88・あたま 30）、あし（ひじ〜じめん）58、しっぽ 40、みみ 17
const MANEDWOLF = (() => {
  const G = 46;
  const H = head({ at: [-56, -47], r: [9.4, 8.6], d: 12, ml: 14, mr: [5.8, 3.4], drop: 2.6, ears: [{ kind: 'point', a: -3, b: 6.6, w: 8.6, h: 17, lean: -1.6 }] });
  return quad({
    G, head: H,
    trunk: [[-26, -28, 15, 15.6], [4, -29.6, 26, 9.6], [30, -29, 13, 14], [-25, -40, 10, 5], [29, -40, 10, 4.6]],
    neck: [[-30, -35, 11.4], [-41, -41, 9.4], [-49, -45, 8.4]],
    nF: foreLeg([-29, -20, 10.6], G, [12, -16, -1], [6, 3.6, 3]),
    fF: foreLeg([-23, -20, 10], G, [26, 12, 1], [5.6, 3.4, 2.8]),
    nH: hindLeg([31, -22, 12], G, [-8, 44, 1], [6.6, 3.6, 3]),
    fH: hindLeg([26, -22, 11.4], G, [-36, 30, -1], [6.2, 3.4, 2.8]),
    paw: [7.6, 3.2],
  });
})();
const manedWolf = {
  group: 'dog', level: 3, similar: ['fox', 'wolf', 'africanWildDog'],
  box: [-80, -72, 56, 48],
  draw(ctx) {
    const edge = '#3a1a0a';
    const H = MANEDWOLF.head;
    const black = 'rgba(24,16,12,0.96)';
    const fdir = flow(-18, -50);
    let topE = null;
    let maneE = null;
    paint(ctx, MANEDWOLF, {
      edge,
      stops: ['#f4b468', '#dc8a40', '#c26e2a', '#9c5420'],
      farStops: ['#1a120e', '#1a120e', '#140e0c'],
      farY0: -16,
      farEar: { dx: 3.4, dy: 0.6, color: '#7a3a16' },
      shade: 'rgba(0,0,0,0.12)',
      toes: 'rgba(120,110,100,0.5)',
      behind: () => bushyTail(ctx, [[40, -36], [46, -28], [49, -17], [50, -6]], [5, 7, 7.6, 5.6], { stops: ['#d47e36', '#c87430', '#f4ece0', '#fbf8f2'], fz: '#c87634', tip: [0.56, '#f6f0e6'], dark: 'rgba(110,50,14,0.3)', lightC: 'rgba(255,236,206,0.4)', seed: 1151, len: 3.6 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -40, 40, 40, true);
        // あしは ひじ・ひざから 下が くろ（どうの 下の ふちより 下で こく なる。どうに かかると 半ズボンの ような 横の 帯に なる）
        ctx.fillStyle = vgrad(ctx, -7, 7, ['rgba(24,16,12,0)', 'rgba(24,16,12,0.85)', 'rgba(24,16,12,0.97)']);
        ctx.fillRect(-110, -7, 220, 60);
        // くびの うしろ〜かたの くろい たてがみ（りんかくの 上の ふちに そって。かたで いちばん 太い）
        // （みみの うしろから はじめる。みみの ふちを ひろうと とちゅうで とぶ）
        maneE = edgeOf(body, -46, -12, 16, true);
        if (maneE.length > 2) band(ctx, maneE.map(([x, y]) => [x, y + 2.4]), maneE.map((_, i, A) => 1.8 + 4.2 * Math.sin((PI * (i + 1)) / (A.length + 1))), black);
        // のどの 白（あごの 下から のどの 前へ）
        shape(ctx, [H.L(4, -6.4), [-52, -40], [-46, -37.6], [-41.6, -32], [-39.6, -25], [-43, -27.6], [-48, -33], H.L(-4, -8.6)], 'rgba(250,244,234,0.94)', null);
        // おなかは うすい 色
        glow(ctx, 4, -21, 22, 4, '246,214,170', 0.6);
        // 口先は くろ（はなから 口先の なかほどまで）、ほお・あごは 白っぽい
        shape(ctx, [H.L(24, 3.6), H.L(15, 3.4), H.L(13, -1), H.L(15, -4.6), H.L(24, -4.4)], black, null);
        shape(ctx, [H.L(12, -2.4), H.L(5, -3.4), H.L(-1, -7), H.L(4, -8.4), H.L(11, -5.2)], 'rgba(250,244,234,0.85)', null);
      },
      furs: [
        { n: 440, len: 2.6, dir: fdir, color: 'rgba(110,46,10,0.28)', seed: 1152 },
        { n: 300, len: 2.4, dir: fdir, color: 'rgba(255,224,180,0.32)', seed: 1153 },
      ],
      face: () => {
        // たてがみの 毛（ふちから 上へ 立つ。根もとは ふちの 内がわ）、ほかの せなかは みじかい 毛
        // たてがみの 毛は うしろ上へ なびく（まっすぐ 上だと ブラシの ように 見える）
        if (maneE?.length > 2) fuzz(ctx, maneE.map(([x, y]) => [x, y + 1]), (i) => -0.95 + i * 0.02, () => 'rgba(26,18,12,0.95)', 120, 3.2, 1154, 0.6);
        // 大きな みみ: うちがわは 白い 毛、ふちは くろっぽい
        const E = H.earShapes[0];
        within(ctx, E, () => {
          shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2], [E[1][0] + 1.6, E[1][1] + 0.4], [E[2][0] + 0.3, E[2][1] + 3], [E[3][0] - 1.4, E[3][1] + 0.6]], 'rgba(250,244,234,0.9)', null);
          stroke(ctx, [E[1], E[2], E[3]], 'rgba(60,24,8,0.6)', 1.2);
        });
        muzzleMarks(ctx, H, { size: 1.2 });
        fierceEye(ctx, H.L(4.6, 3.2), 1.7, { iris: '#c89a3a', brow: '#c8783a', tilt: 0.2 });
        const [wx, wy] = H.L(19, -2.6);
        whiskers(ctx, wx, wy, [[-7, 0.6, 0.2], [-6.6, 2.6, 0]], 'rgba(30,20,14,0.5)', 0.25);
      },
    });
  },
};

// ---------- クマの なかま ----------

// メガネグマ（真横・左むき・あるく）: くろ〜こげちゃの ぼさぼさの 毛。目の まわりの クリームいろの わ（めがねの よう。1とうずつ ちがう）、
// クリームいろの 口先から あご・のど・むねへ のびる もよう。クマの なかまで いちばん みじかい 口先、小さな まるい みみ。
// ツキノワグマ（むねの 白い みかづき・大きな みみ）・マレーグマ（オレンジの はんげつ・とても 長い した）との ちがいは かおの わ
// 資料の 数字（Smithsonian 国立動物園・Britannica・Animal Diversity Web）: かたの 高さ 60〜90cm（オス 76〜91）、
// あたまと からだ 120〜200cm、しっぽ 7cm（毛に かくれる）
// → かたの 高さ ÷ あたまと からだ ≒ 0.5。この 絵: かたの 高さ 72、あたまと からだ 140（どう 104・あたま 36）、口先 7.6（ツキノワグマ 11.6）、みみ 3.4（ツキノワグマ 4.6）
const SPECTACLED = (() => {
  const G = 44;
  const H = head({ at: [-57, -27], r: [11.6, 11], d: 6, ml: 7.6, mr: [7.8, 6.4], drop: 2.4, ears: [{ kind: 'round', a: -4.8, b: 11, rx: 3.4, ry: 3.4 }] });
  return quad({
    G, head: H,
    trunk: [[-25, -8, 19, 19.6], [6, -8, 29, 17.6], [31, -7, 17.6, 18.6]],
    neck: [[-31, -14, 14.6], [-43, -20, 12.6], [-52, -24, 11.4]],
    nF: foreLeg([-28, -1, 12], G, [8, -18, -1], [9, 6.4, 5]),
    fF: foreLeg([-21, -1, 11.4], G, [28, 14, 1], [8.6, 6, 4.8]),
    nH: hindLeg([32, 0, 14], G, [-4, 38, 1], [9.6, 6.4, 5]),
    fH: hindLeg([24, 0, 13.2], G, [-34, 28, -1], [9, 6, 4.8]),
    paw: [11.6, 5], pawH: [13, 4.8],
    tail: [[47, -6, 3.4], [50, -1, 2.6]],
  });
})();
const spectacledBear = {
  group: 'bear', level: 2, similar: ['blackBear', 'sunBear', 'bear'],
  box: [-78, -46, 63, 46],
  draw(ctx) {
    const edge = '#100c0a';
    const H = SPECTACLED.head;
    const fdir = flow(10, -48);
    const cream = 'rgba(240,214,150,0.97)';
    let topE = null;
    paint(ctx, SPECTACLED, {
      edge,
      stops: ['#6a5c52', '#342c28', '#1e1a18', '#12100e'],
      light: [0.32, 0.1],
      farStops: ['#12100e', '#181412', '#1e1a16'],
      farEar: { dx: 3.4, dy: 0.5, color: '#181412' },
      shade: 'rgba(0,0,0,0.25)',
      shadeLight: 'rgba(170,150,130,0.08)',
      bulge: 'rgba(170,150,130,0.2)',
      toes: 'rgba(120,110,100,0.5)',
      claws: ['#d8ccb4', 1.8],
      vol: { dark: 0.2, wide: 4, light: 0.05 },
      pattern: (c, body) => {
        topE = edgeOf(body, -36, 44, 40, true);
        for (const [x, y, r, a] of [[-24, -18, 16, 0.18], [8, -20, 22, 0.14], [32, -18, 15, 0.16], [-54, -34, 9, 0.16]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(190,170,150,${a})`, 'rgba(190,170,150,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // v0.21.12 直し（係の 見なおし「目の 下の とがった クリームが きばに 見える。わが ひらいて いる」）:
        // ① クリームいろの まるい 口先、② 目を ぐるりと かこむ とじた わ（めがね）、③ ほおの まるい ぼかした もよう、
        // ④ あごの 下から のど・むねの 前へ つづく もよう。とがった 形は 作らない
        // ① 口先（はなから 目の 手前まで。まるく）
        shape(ctx, [H.L(19, 3.8), H.L(14, 4.8), H.L(9.4, 3.6), H.L(7.6, 0), H.L(8.4, -4.4), H.L(12.6, -6.6), H.L(19, -5.6)], cream, null);
        // ④ あごの 下〜のど〜むね（口先の 下から そのまま つながる。からだの 前の ふちに そわせる）
        const throat = [H.L(10, -6.8), H.L(4, -9), ...[-15, -10, -5, 0, 5, 10].map((y) => [leftX(body, y) + 3.6, y])];
        if (throat.every(([x]) => Number.isFinite(x))) band(ctx, throat, [3.4, 4.2, 5, 5.4, 5.4, 5, 4, 1], cream);
        // ③ ほおの まるい もよう（目の 下うしろ。ぼかして まるく）
        // （ほおから のどの もようへ ななめ下うしろに ながい だえん。まるい 点だけだと コインの ように 浮く）
        const [cx, cy] = H.L(1.2, -5.2);
        shape(ctx, ell(cx, cy, 4.4, 2.8, 18, 1), 'rgba(238,212,150,0.4)', null);
        shape(ctx, ell(cx, cy, 3.8, 2.2, 18, 1), 'rgba(238,212,150,0.92)', null);
        // ② 目の まわりの とじた わ（クリームの わ → 内がわは こい 毛 → 目）
        const [ex, ey] = H.L(5.2, 3.6);
        shape(ctx, ell(ex, ey, 5, 4.4, 20, -0.15), 'rgba(30,22,16,0.5)', null);
        shape(ctx, ell(ex, ey, 4.6, 4, 20, -0.15), cream, null);
        shape(ctx, ell(ex, ey, 2.6, 2.3, 16, -0.15), 'rgba(22,16,12,0.97)', null);
      },
      furs: [
        { n: 700, len: 3, dir: fdir, color: 'rgba(170,150,130,0.18)', seed: 1162 },
        { n: 500, len: 3, dir: fdir, color: 'rgba(0,0,0,0.4)', seed: 1163 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.45, () => 'rgba(24,20,18,0.9)', 140, 3, 1164, 0.45);
        shape(ctx, ell(...H.L(-4.6, 11), 1.8, 1.8, 10), 'rgba(80,70,64,0.8)', null);
        muzzleMarks(ctx, H, { size: 1.2, mouth: 'rgba(30,20,14,0.9)' });
        mEye(ctx, ...H.L(5.2, 3.6), 1.4, { iris: '#3a2414', pr: 0.55, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(60,50,40,0.5)' });
        disc(ctx, ...H.L(5.6, 4), 0.38, 'rgba(255,255,255,0.8)');
      },
    });
  },
};

// ---------- イタチの なかま ----------

// ラーテル（真横・左むき・のしのし あるく）: からだの 下はんぶん（かお・あし・おなか）が くろ、ひたいから せなか・しっぽの つけねまでが
// しろっぽい はいいろ（くっきり 分かれ、さかいに 白い すじ）。ひくく がっしりした からだ、太い まえあしの 長く 大きな つめ（あなを ほる）。
// 小さな 目、みみたぶが ほとんど ない。みじかい しっぽ。アナグマ（めの すじ）・スカンク（白い 2本の すじ・ふさふさの しっぽ）との ちがい
// 資料の 数字（Wikipedia 英語版・サンディエゴ動物園・Britannica）: かたの 高さ 23〜30cm、あたまと からだ 55〜77cm、しっぽ 12〜30cm、
// まえあしの つめ 4cm
// → かたの 高さ ÷ あたまと からだ ≒ 0.38（ひくい）。この 絵: かたの 高さ 47、あたまと からだ 122（どう 98・あたま 24）、しっぽ 18、つめ 3.6
const HONEYBADGER = (() => {
  const G = 34;
  const H = head({ at: [-51, 1], r: [11, 9.4], d: 14, ml: 7, mr: [7, 5.2], drop: 2, ears: [{ kind: 'round', a: -5.6, b: 7.8, rx: 1.8, ry: 1.3 }] });
  return quad({
    G, head: H,
    trunk: [[-28, 2, 15.6, 15], [2, 0, 30, 13.6], [30, 0, 14.6, 15.4], [0, -8, 26, 6.4]],
    neck: [[-33, -1, 12.6], [-43, 0, 11.4]],
    nF: foreLeg([-31, 8, 10], G, [10, -20, -1], [7.6, 5.4, 4.4]),
    fF: foreLeg([-25, 8, 9.4], G, [26, 12, 1], [7.2, 5.2, 4.2]),
    nH: hindLeg([31, 6, 11], G, [-6, 40, 1], [7, 4.6, 4]),
    fH: hindLeg([25, 6, 10.4], G, [-34, 28, -1], [6.6, 4.4, 3.8]),
    paw: [9.6, 4.4], pawH: [10.4, 4.2],
    tail: [[42, -6, 4.8], [49, -10, 4], [54, -12, 3]],
  });
})();
const honeyBadger = {
  group: 'weasel', level: 3, similar: ['badger', 'skunk', 'tasmanianDevil'],
  box: [-68, -20, 58, 36],
  draw(ctx) {
    const edge = '#0c0a0a';
    const H = HONEYBADGER.head;
    const fdir = flow(8, -46);
    paint(ctx, HONEYBADGER, {
      edge,
      stops: ['#4a4644', '#262424', '#161414', '#0e0c0c'],
      light: [0.3, 0.12],
      farStops: ['#0e0c0c', '#141212', '#1a1818'],
      shade: 'rgba(0,0,0,0.25)',
      shadeLight: 'rgba(170,170,180,0.08)',
      bulge: 'rgba(170,170,180,0.16)',
      toes: 'rgba(120,120,126,0.5)',
      claws: ['#ece4d2', 3.6, 1.1],
      vol: { dark: 0.18, wide: 3.6, light: 0.05 },
      pattern: (c, body) => {
        // しろっぽい はいいろの せなか（ひたい〜しっぽの つけね）。さかいは からだの よこの まんなか くらいで まっすぐ
        const mantle = [H.L(11, 4.2), H.L(5, 6), H.L(-1, 5.4), H.L(-7, 3), [-42, -3.6], [-30, -5], [-14, -5.4], [6, -5.4], [24, -5], [38, -6.4], [46, -11], [57, -14], [57, -17], [-62, -17], H.L(16, 12)];
        shape(ctx, mantle, vgrad(ctx, -16, -2, ['#e6e2da', '#d0cbc2', '#b4aea4']), null);
        // さかいの 白い すじ
        stroke(ctx, mantle.slice(0, 12), 'rgba(250,248,242,0.6)', 1.4);
        stroke(ctx, mantle.slice(3, 12).map(([x, y]) => [x, y + 1.4]), 'rgba(0,0,0,0.25)', 1.2);
      },
      furs: [
        { n: 560, len: 2.4, dir: fdir, color: 'rgba(90,86,80,0.3)', seed: 1172 },
        { n: 420, len: 2.4, dir: fdir, color: 'rgba(0,0,0,0.3)', seed: 1173 },
        { n: 300, len: 2.2, dir: fdir, color: 'rgba(255,255,255,0.3)', seed: 1174 },
      ],
      face: () => {
        // 小さな みみ（みみたぶは ほとんど ない。はいいろの 毛の 中の 小さな でっぱり）
        // （こい 点に すると 2つめの 目に 見える ので、うすい かげの すじだけ）
        stroke(ctx, [H.L(-4.4, 7.4), H.L(-5.6, 8.2), H.L(-6.8, 7.6)], 'rgba(90,86,80,0.6)', 0.6);
        muzzleMarks(ctx, H, { size: 1.1, mouth: 'rgba(60,56,54,0.8)', mw: 0.45 });
        mEye(ctx, ...H.L(4.2, 2.6), 1.1, { iris: '#2a1a10', pr: 0.6, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(90,86,80,0.5)' });
        disc(ctx, ...H.L(4.5, 2.9), 0.3, 'rgba(255,255,255,0.75)');
      },
    });
  },
};

// オコジョ（ホンドオコジョ・ふゆの すがた・真横・左むき・せなかを まるめて あるく）: まっしろな 毛で、しっぽの 先だけ くろい（ふゆも）。
// ほそながい からだと とても みじかい あし、長い くび、小さく ひらたい あたま、小さな まるい みみと くろい 大きめの 目
// 資料の 数字（ヤマハ発動機 日本の動物・ほんシェルジュ・環境省の 資料）: ホンドオコジョの からだ 18〜20cm、体重 200g、
// オコジョ ぜんたいでは からだ 16〜33cm、しっぽは からだの 3分の1（先の 3分の1が くろ）
// → かたの 高さ ÷ からだ ≒ 0.35、しっぽ ÷ からだ ≒ 0.35。
// この 絵: からだ 80（あたま 16）、かたの 高さ 32（せなかの まるみの いちばん 上は 39）、あし（ひじ〜じめん）12、しっぽ 28（先 3わり くろ）
const STOAT = (() => {
  const G = 30;
  const H = head({ at: [-46, -8], r: [6.8, 5.8], d: 6, ml: 4.8, mr: [4.6, 3.2], drop: 1.4, ears: [{ kind: 'round', a: -2.4, b: 5.4, rx: 2.1, ry: 2.1 }] });
  return quad({
    G, head: H,
    trunk: [[-22, 8, 9.4, 10], [-3, 2, 13.6, 9.4, -0.15], [16, 8, 10, 10.4], [-4, -4, 11, 5]],
    neck: [[-27, 3, 7.4], [-35, -2, 6.4], [-41, -6, 6]],
    nF: foreLeg([-23, 13, 5.4], G, [10, -14, -1], [3.6, 2.5, 2.1]),
    fF: foreLeg([-19, 13, 5], G, [24, 10, 1], [3.4, 2.3, 1.9]),
    nH: hindLeg([17, 13, 6.4], G, [-4, 40, 1], [4, 2.5, 2.1]),
    fH: hindLeg([12, 13, 6], G, [-30, 26, -1], [3.8, 2.3, 1.9]),
    paw: [4.8, 2.1], pawH: [5.6, 2.1],
    tailSpine: [[22, 4], [30, 1], [37, -1], [44, -1], [49, 1]],
    tailW: [3.6, 3.4, 3.2, 3, 2.4],
  });
})();
const stoat = {
  group: 'weasel', level: 2, similar: ['eurasianOtter', 'arcticFox', 'badger'],
  box: [-58, -16, 54, 32],
  draw(ctx) {
    const edge = '#8a8a8e';
    const H = STOAT.head;
    const fdir = flow(14, -40);
    paint(ctx, STOAT, {
      edge,
      stops: ['#ffffff', '#fafaf8', '#ececea', '#d8d8d8'],
      light: [0.3, 0.1],
      farStops: ['#cfd0d4', '#dcdde0', '#e6e6e8'],
      farEar: { dx: 2, dy: 0.3, color: '#d0d0d4' },
      shade: 'rgba(110,116,130,0.2)',
      bulge: 'rgba(255,255,255,0.5)',
      toes: 'rgba(130,130,140,0.5)',
      vol: { dark: 0.1, wide: 2.6, light: 0.04 },
      behind: () => smoothTail(ctx, STOAT.tailSpine, STOAT.tailW, { stops: ['#f4f4f2', '#ffffff', '#f0f0ee'], edge, tip: [0.6, 'rgba(22,18,16,0.96)'], fur: { n: 60, len: 1.4, color: 'rgba(120,124,136,0.22)', light: 'rgba(255,255,255,0.5)' }, seed: 1181, w: 0.45 }),
      pattern: (c, body) => {
        ctx.fillStyle = vgrad(ctx, 8, 26, ['rgba(120,130,150,0)', 'rgba(120,130,150,0.24)']);
        ctx.fillRect(-110, 8, 220, 30);
        for (const [x, y, r] of [[-20, 4, 9], [14, 4, 9], [-4, -2, 10], [-44, -10, 5]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      },
      furs: [
        { n: 300, len: 1.6, dir: fdir, color: 'rgba(120,126,140,0.2)', seed: 1182, w: 0.26 },
        { n: 200, len: 1.6, dir: fdir, color: 'rgba(255,255,255,0.7)', seed: 1183, w: 0.26 },
      ],
      face: () => {
        shape(ctx, ell(...H.L(-2.4, 5.4), 1.2, 1.3, 10), 'rgba(200,170,170,0.6)', null);
        muzzleMarks(ctx, H, { nose: '#3a2a26', size: 1.1, mouth: 'rgba(90,80,80,0.7)', mw: 0.35 });
        mEye(ctx, ...H.L(2.8, 1.8), 1.3, { iris: '#140e0c', pr: 0.8, ring: 'rgba(0,0,0,0.95)' });
        disc(ctx, ...H.L(3.2, 2.3), 0.36, 'rgba(255,255,255,0.9)');
        const [wx, wy] = H.L(8.4, -1.8);
        whiskers(ctx, wx, wy, [[-6, -1, 0.3], [-6.6, 1, 0.1], [-6, 3, -0.2]], 'rgba(120,120,128,0.55)', 0.2);
      },
    });
  },
};

// ---------- アライグマの なかま ----------

// アカハナグマ（真横・左むき・あるく）: ほそく 長い よく うごく 口先（先は すこし 上へ そる。はなの 先は くろ）。
// わの もようの 長い しっぽを まっすぐ 上へ 立てて あるく（先は すこし まがる）。あかちゃいろの 毛、かおは こく 目の 上と 下に 白い もよう。
// まえあしの 長い つめ（土を ほって 虫を さがす）。こしが かたより 高く、せなかが まるい。足の うら（かかと）を つけて あるく
// 資料の 数字（Animal Diversity Web・パラグアイの ほにゅうるい（UWSP）・dimensions.com）: あたまと からだ 41〜67cm、しっぽ 32〜69cm、
// かたの 高さ 30cm くらい、体重 3〜7kg。しっぽは ふつう たてて 先が まがる
// → かたの 高さ ÷ あたまと からだ ≒ 0.55、しっぽ ≒ あたまと からだ。
// この 絵: かたの 高さ 52、あたまと からだ 90（どう 64・あたま 26）、しっぽ 80（たてる）、口先 13
const COATI = (() => {
  const G = 36;
  const H = head({ at: [-37, -8], r: [8.6, 7.8], d: 16, ml: 13, mr: [4.6, 2.4], drop: 1, ears: [{ kind: 'round', a: -3.2, b: 7, rx: 2.4, ry: 2.4 }] });
  const tip0 = H.L(8.6 * 0.35 + 13 - 1.6, -1);
  const tip1 = H.L(8.6 * 0.35 + 13 + 1.2, 0.6);
  return quad({
    G, head: H,
    trunk: [[-18, -2, 13, 14], [4, -3.4, 20, 11.4], [22, -6, 13, 15], [4, -13, 17, 5]],
    neck: [[-22, -6, 10.6], [-31, -8, 9]],
    nF: foreLeg([-20, 6, 8], G, [8, -14, -1], [5.4, 3.6, 3]),
    fF: foreLeg([-15, 6, 7.4], G, [24, 12, 1], [5, 3.4, 2.8]),
    nH: hindLeg([24, 2, 10], G, [-6, 40, 1], [6, 3.8, 3.2]),
    fH: hindLeg([19, 2, 9.4], G, [-32, 28, -1], [5.6, 3.6, 3]),
    paw: [6.6, 3], pawH: [8.4, 3],
    // 口先の 先は すこし 上へ そる
    extra: [{ c: [tip0[0], tip0[1], 2.4, tip1[0], tip1[1], 2.1], k: 1.4 }],
    tailSpine: [[29, -16], [33, -30], [36, -46], [36, -62], [33, -76], [27, -85], [19, -88]],
    tailW: [5.2, 4.9, 4.6, 4.3, 3.9, 3.4, 2.6],
    tip: tip1,
  });
})();
const coati = {
  group: 'raccoon', level: 3, similar: ['raccoon', 'redPanda', 'lemur'],
  box: [-62, -92, 44, 38],
  draw(ctx) {
    const edge = '#3a1c0c';
    const H = COATI.head;
    const dark = 'rgba(40,22,12,0.92)';
    const fdir = flow(8, -36);
    let topE = null;
    paint(ctx, COATI, {
      edge,
      stops: ['#e2a066', '#c47a40', '#a45e2c', '#7a4220'],
      farStops: ['#3a2416', '#4a2e1c', '#5a3822'],
      farEar: { dx: 2.6, dy: 0.4, color: '#4a2e1c' },
      shade: 'rgba(60,24,6,0.18)',
      claws: ['#e8dcc4', 2.6, 0.8],
      behind: () => smoothTail(ctx, COATI.tailSpine, COATI.tailW, { stops: ['#b46c36', '#c27a42', '#a86434'], edge, rings: [[0.12, 0.19], [0.27, 0.34], [0.42, 0.49], [0.57, 0.64], [0.72, 0.79], [0.86, 0.92]], ring: 'rgba(50,28,14,0.88)', tip: [0.95, 'rgba(40,22,12,0.95)'], fur: { n: 130, len: 1.8, color: 'rgba(80,40,14,0.28)', light: 'rgba(255,220,180,0.26)' }, seed: 1191 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -24, 34, 30, true);
        // あしの 先は こい ちゃいろ
        ctx.fillStyle = vgrad(ctx, 14, 34, ['rgba(40,22,12,0)', 'rgba(40,22,12,0.75)']);
        ctx.fillRect(-90, 14, 180, 30);
        glow(ctx, 4, 6, 18, 4, '240,200,150', 0.5);
        // かお: こい 色に、目の 上と 下の 白い もよう、口先の よこの 白
        shape(ctx, [H.L(26, 2.6), H.L(10, 4), H.L(0, 5.6), H.L(-6, 2), H.L(-4, -5), H.L(6, -5.4), H.L(26, -2.6)], 'rgba(60,34,18,0.72)', null);
        band(ctx, [H.L(7.6, 4.6), H.L(4, 6.4), H.L(0.4, 6.4)], [0.6, 1.4, 0.6], 'rgba(250,244,232,0.95)');
        band(ctx, [H.L(7.4, 0.8), H.L(4, 0.4), H.L(0.4, 1.2)], [0.6, 1.3, 0.5], 'rgba(250,244,232,0.95)');
        band(ctx, [H.L(16, -2), H.L(11, -2.6), H.L(6, -3.4)], [0.4, 1, 0.6], 'rgba(250,244,232,0.85)');
        shape(ctx, [H.L(4, -4.6), H.L(-2, -5.6), H.L(-6, -3), H.L(-3, -7.4), H.L(3, -7)], 'rgba(244,226,196,0.85)', null);
      },
      furs: [
        { n: 420, len: 2.2, dir: fdir, color: 'rgba(90,40,12,0.28)', seed: 1192 },
        { n: 300, len: 2.2, dir: fdir, color: 'rgba(255,220,180,0.3)', seed: 1193 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.5, () => 'rgba(150,84,40,0.85)', 100, 2.4, 1194, 0.42);
        // みみ（白い ふち）
        const E = H.earShapes[0];
        stroke(ctx, E.slice(9, 16).concat(E.slice(0, 2)), 'rgba(246,236,220,0.95)', 0.9);
        // 口先の 先（はなの 先は くろ。すこし 上へ そる）
        const [tx, ty] = COATI.tip;
        shape(ctx, ell(tx - 0.8, ty - 0.2, 2.4, 2, 12, -0.5), '#2a1810', 'rgba(10,6,4,0.8)', 0.3);
        disc(ctx, tx - 1.6, ty + 0.2, 0.5, 'rgba(0,0,0,0.9)');
        stroke(ctx, [H.L(20, -2.4), H.L(13, -2.8), H.L(6, -4)], 'rgba(30,16,8,0.7)', 0.45);
        mEye(ctx, ...H.L(4, 2.6), 1.4, { iris: '#2a160a', pr: 0.6, ring: 'rgba(0,0,0,0.9)' });
        disc(ctx, ...H.L(4.4, 3), 0.38, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(16, -1.6);
        whiskers(ctx, wx, wy, [[-6, 0.6, 0.2], [-6, 2.4, 0]], 'rgba(40,24,14,0.5)', 0.22);
      },
    });
  },
};

// ---------- カワウソ ----------

// ユーラシアカワウソ（真横・左むき・あるく）: ほそながい どうと みじかい あし、足の ゆびの あいだに みずかき（うしろ足が 大きい）。
// ねもとが 太く 先へ ほそく なる 長い しっぽ（かじの やく）。ひらたく はばの ある あたま、小さな まるい みみ（あたまの よこの ひくい ところ）、
// 目と はなは あたまの 上の ほう、ふとい ひげ。こげちゃの つやの ある 毛、のど・むねは クリームいろ。
// ラッコ（うみ。まるい かお・みじかい しっぽ）・ビーバー（ひらたい しっぽ）との ちがいは しっぽの 形と ほそながい からだ
// 資料の 数字（Otter Specialist Group・The Mammal Society・PTES・Wikipedia 英語版）: あたまと からだ 50〜82cm（60〜80）、しっぽ 32〜56cm、
// 体重 5〜14kg、あしは みじかく、ゆびは みずかきで つながる
// → しっぽ ÷ あたまと からだ ≒ 0.6、かたの 高さは からだの 4わり くらい。
// この 絵: あたまと からだ 102（どう 82・あたま 20）、かたの 高さ 40、あし（ひじ〜じめん）10、しっぽ 64（つけねの 太さ 20 → 先 3.6）
const OTTER = (() => {
  const G = 30;
  const H = head({ at: [-50, 5], r: [10.4, 7.8], d: 4, ml: 6, mr: [7.2, 5.6], drop: 1.4, ears: [{ kind: 'round', a: -4.6, b: 6.8, rx: 2.2, ry: 1.8 }] });
  return quad({
    G, head: H,
    // どうは かたで ひくく、こしへ ゆるく もり上がる（なめらかな S の 線）。くびは むねより ほそく、あたまは くびより はばが ある
    trunk: [[-26, 7, 13.4, 13.2], [0, 4, 24, 12.6], [24, 4, 14, 15], [8, -5, 20, 6.4]],
    neck: [[-33, 7, 10.8], [-42, 6, 9.2]],
    nF: foreLeg([-31, 14, 8.6], G, [10, -20, -1], [6, 4.4, 3.6]),
    fF: foreLeg([-25, 14, 8], G, [26, 12, 1], [5.6, 4.2, 3.4]),
    nH: hindLeg([28, 14, 9.6], G, [-6, 40, 1], [6.4, 4.4, 3.6]),
    fH: hindLeg([22, 14, 9], G, [-34, 28, -1], [6, 4.2, 3.4]),
    paw: [8.6, 3.4], pawH: [10, 3.4],
    tailSpine: [[34, 4], [48, 8], [60, 13], [72, 18], [83, 22], [92, 24]],
    tailW: [10, 8.4, 6.6, 4.8, 3.2, 1.8],
  });
})();
// みずかきの ある 足: ゆびの あいだの まく（うすい 色）と ゆびの すじ。J = 関節の 列、[len, r] = 足の 大きさ
function webbedFoot(ctx, J, [len, r], G, color, dark = 'rgba(30,20,12,0.65)') {
  const [x] = J[J.length - 1];
  // 足の 前の ふちに そって ひらく 4本の ゆび（足の 形の 中）。ゆびの あいだは うすい 色の まく（みずかき）で、
  // まくの ふちは ゆびの あいだで すこし へこむ
  const B = [x - len * 0.3, G - r * 1.1];
  const T = [[x - len * 1.0, G - 0.6], [x - len * 0.97, G - r * 0.6], [x - len * 0.88, G - r * 1.1], [x - len * 0.74, G - r * 1.5]];
  const notch = (p, q) => [(p[0] + q[0]) / 2 + (B[0] - (p[0] + q[0]) / 2) * 0.22, (p[1] + q[1]) / 2 + (B[1] - (p[1] + q[1]) / 2) * 0.22];
  shape(ctx, [B, T[0], notch(T[0], T[1]), T[1], notch(T[1], T[2]), T[2], notch(T[2], T[3]), T[3]], color, null);
  for (const t of T) {
    stroke(ctx, [[B[0] + (t[0] - B[0]) * 0.25, B[1] + (t[1] - B[1]) * 0.25], t], dark, 0.6);
    disc(ctx, t[0] + 0.3, t[1], 0.4, 'rgba(20,12,6,0.85)');
  }
}
const eurasianOtter = {
  group: 'weasel', level: 2, similar: ['beaver', 'platypus', 'honeyBadger'],
  box: [-66, -12, 96, 32],
  draw(ctx) {
    const edge = '#241608';
    const H = OTTER.head;
    const G = OTTER.G;
    const fdir = flow(14, -42);
    paint(ctx, OTTER, {
      edge,
      stops: ['#a88866', '#86664a', '#664c36', '#4a3626'],
      light: [0.3, 0.1],
      farStops: ['#3a2a1e', '#4a3828', '#5a4632'],
      farEar: { dx: 2.4, dy: 0.3, color: '#4a3626' },
      shade: 'rgba(30,18,8,0.2)',
      bulge: 'rgba(255,230,200,0.18)',
      toes: null,
      behind: () => smoothTail(ctx, OTTER.tailSpine, OTTER.tailW, { stops: ['#7a5c42', '#6a4e38', '#5a4230'], edge, fur: { n: 120, len: 1.6, color: 'rgba(40,26,14,0.26)', light: 'rgba(255,230,200,0.2)' }, seed: 1201 }),
      pattern: (c, body) => {
        // つやの 光（せなか）、のど・むねの クリーム
        for (const [x, y, r, a] of [[-26, -2, 12, 0.24], [2, -4, 18, 0.2], [26, -2, 12, 0.22], [-50, -2, 8, 0.24]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(255,236,206,${a})`, 'rgba(255,236,206,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        shape(ctx, [H.L(13, -1.8), H.L(7, -2.6), H.L(0, -6.4), [-44, 11], [-38, 14], [-32, 17], [-29, 20], [-33, 21], [-40, 18], [-47, 14], H.L(-4, -9), H.L(8, -6.6), H.L(13, -4.6)], 'rgba(232,212,180,0.9)', null);
      },
      furs: [
        { n: 520, len: 1.6, dir: fdir, color: 'rgba(40,26,14,0.3)', seed: 1202, w: 0.28 },
        { n: 380, len: 1.6, dir: fdir, color: 'rgba(255,232,200,0.26)', seed: 1203, w: 0.26 },
      ],
      face: (c, body) => {
        // みずかきの ある 足（足の 形の 中だけ）
        within(ctx, body, () => {
          webbedFoot(ctx, OTTER.nF, OTTER.paw, G, 'rgba(176,146,116,0.8)');
          webbedFoot(ctx, OTTER.nH, OTTER.pawH, G, 'rgba(176,146,116,0.8)');
        });
        // 小さな みみ（こい 点に すると 2つめの 目に 見える ので、ふちの すじだけ）
        stroke(ctx, [H.L(-3, 6.6), H.L(-4.4, 8.4), H.L(-6.2, 7.8), H.L(-6.6, 6.4)], 'rgba(40,28,18,0.6)', 0.5);
        muzzleMarks(ctx, H, { nose: '#2a1e18', size: 1, mouth: 'rgba(40,28,18,0.7)', mw: 0.45 });
        mEye(ctx, ...H.L(3.6, 3.4), 1.25, { iris: '#1a100a', pr: 0.7, ring: 'rgba(0,0,0,0.95)' });
        disc(ctx, ...H.L(3.9, 3.8), 0.34, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(10.4, -1.2);
        whiskers(ctx, wx, wy, [[-8, -2, 0.4], [-9, 0, 0.2], [-8.6, 2.2, 0], [-7, 4.2, -0.3]], 'rgba(250,244,232,0.85)', 0.3);
      },
    });
  },
};

export const SPECIES = {
  puma,
  caracal,
  iriomoteCat,
  arcticFox,
  manedWolf,
  spectacledBear,
  honeyBadger,
  stoat,
  coati,
  eurasianOtter,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  puma: [[4, -20], [-68, -28], [103, 25], [-79, -16]],
  caracal: [[-55, -48], [2, -18], [-30, 26], [-67, -24.5]],
  iriomoteCat: [[10, -4], [-65, -21], [-58.4, -24], [80, 18]],
  arcticFox: [[0, -6], [-44, -28], [-56, -14], [60, 1]],
  manedWolf: [[0, -32], [-38, -46], [-55.6, -62], [-45, -33]],
  spectacledBear: [[-61, -33.2], [8, -14], [-40, 0], [-53.4, -38.4]],
  honeyBadger: [[0, -8], [10, 8], [-36, 33], [-55.6, -0.6]],
  stoat: [[-6, 2], [46, -1], [-24, 22], [-44.4, -13.4]],
  coati: [[-50, -3], [35, -56], [-42, -7.4], [-28, 34]],
  eurasianOtter: [[0, 4], [70, 18], [-46, -1], [-38, 28.5]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
