// catalog/animal17.js — どうぶつの ずかん画: ネコ・イヌ・イタチ ほかの なかま 10種（v0.21.20。30種を 足して 180種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal19.js を 1つに まとめる。
// きまり（v0.21.16 で 決まった こと）: 新しい 種類は、OKを もらって いる 近い 種類の 作り方（数字）を もとに して 組む。
// ゼロから 組むと 箱形の からだ・あいまいな あたま・棒の あしに なりやすい。この ファイルの もと:
//   オセロット ← イリオモテヤマネコ、チベットスナギツネ ← ホッキョクギツネ、コヨーテ ← オオカミ、ヤブイヌ ← カワウソ・タヌキ、
//   セグロジャッカル ← オオミミギツネ、コツメカワウソ ← ユーラシアカワウソ、ニホンイタチ ← オコジョ、キンカジュー ← ビントロング、
//   シママングース ← オコジョ・カワウソ、アードウルフ ← シマハイエナ
// ほかの きまりは animal11.js・animal14.js と 同じ（口は とじて まっすぐ・こわく しない・毛は ふちに つける・足を 描く）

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



// あしの ふぞろいな しま（animal14.js と 同じ）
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

// よこに ながい えだ（animal14.js と 同じ）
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

// ---------- ネコの なかま ----------

// オセロット（真横・左むき・あるく）: きいろがかった ちゃいろに、よこへ くさりの ように つながる 細長い まだら（ふちが くろく 中は こい ちゃいろ）。
// くびから かたへ のびる くろい すじ、ほおに 2本の くろい すじ、まるい みみの うらに 白い 点。しっぽは からだの 半分 くらいで くろい わ。
// ヒョウ（まるい 花の わ）・イリオモテヤマネコ（小さな 点の 列・くらい 色）との ちがいは、よこに 長く つながる まだら
// 資料の 数字（サンディエゴ動物園 ファクトシート）: からだ 70〜100cm、しっぽ 27〜45cm、かたの 高さ 40〜50cm
// → かたの 高さ ÷ からだ ≒ 0.5、しっぽ ÷ からだ ≒ 0.42。
// もと: イリオモテヤマネコ（animal11.js）の 数字。あしを すこし 長く（どうを 3 上げる）、しっぽを 長く
// この 絵: かたの 高さ 59、あたまと からだ 120（どう 96・あたま 24）、しっぽ 52
const OCELOT = (() => {
  const G = 40;
  const H = head({ at: [-63, -15], r: [12, 11.4], d: 6, ml: 6.4, mr: [8.6, 6.8], drop: 2.6, ears: [{ kind: 'round', a: -5.2, b: 10.4, rx: 3.4, ry: 4.4 }] });
  return quad({
    G, head: H,
    trunk: [[-30, -3, 17, 17], [8, -5, 36, 12], [44, -4, 15.6, 16]],
    extra: [{ c: [-28, -15.4, 5, 42, -15.6, 5], k: 10 }],
    neck: [[-35, -8, 13.6], [-47, -11, 11.6], [-57, -13.6, 10.4]],
    nF: foreLeg([-34, 2, 13], G, [14, -22, -1], [9, 5.6, 4.4]),
    fF: foreLeg([-28, 2, 12], G, [28, 14, 1], [8.6, 5.2, 4.2]),
    nH: hindLeg([45, -1, 14.6], G, [-8, 48, 1], [9.4, 5, 4]),
    fH: hindLeg([39, -1, 13.6], G, [-38, 34, -1], [8.8, 4.6, 3.8]),
    paw: [10, 4.4], pawH: [9.6, 4.2],
    tailSpine: [[54, -9], [64, -6], [73, 1], [80, 10], [84, 20], [89, 27], [96, 28]],
    tailW: [5, 4.9, 4.8, 4.6, 4.4, 4.2, 3.8],
  });
})();
// くさりの まだら 1つ: こい ちゃいろの 細長い 形に、くろい ふち（ところどころ とぎれる）
function chainBlotch(ctx, x, y, rx, ry, rot, r) {
  const P = ell(x, y, rx, ry, 18, rot).map(([px, py], i) => [px + Math.sin(i * 1.7 + rx) * 0.5, py + Math.cos(i * 2.3 + ry) * 0.4]);
  shape(ctx, P, 'rgba(170,104,44,0.62)', null);
  const g = Math.floor(r() * 18);
  const Q = [...P.slice(g), ...P.slice(0, g)];
  stroke(ctx, Q.slice(0, 8), 'rgba(26,18,12,0.92)', 1.15, false);
  stroke(ctx, Q.slice(10, 17), 'rgba(26,18,12,0.92)', 1.05, false);
}
const ocelot = {
  group: 'cat', level: 2, similar: ['leopard', 'iriomoteCat', 'jaguar'],
  box: [-82, -33, 100, 42],
  draw(ctx) {
    const edge = '#4a3016';
    const H = OCELOT.head;
    const dark = 'rgba(26,18,12,0.9)';
    const spot = (x, y, v, r) => shape(ctx, ell(x, y, (1.1 + r() * 0.5) * v, (0.8 + r() * 0.3) * v, 8, r() * 3), dark, null);
    paint(ctx, OCELOT, {
      edge,
      stops: ['#f4d89c', '#e6bc72', '#cc9a50', '#a87a38'],
      farStops: ['#9a7034', '#b0864a', '#c49a5e'],
      farEar: { dx: 3.2, dy: 0.5, color: '#3a2c20' },
      shade: 'rgba(70,44,16,0.16)',
      farPattern: (c, lg) => scatter(lg, 4.2, 1716, () => 0.8, spot),
      farFur: { n: 50, color: 'rgba(110,70,26,0.22)', seed: 1717 },
      behind: () => smoothTail(ctx, OCELOT.tailSpine, OCELOT.tailW, { stops: ['#dcb46c', '#d2a862', '#c89c58'], edge, rings: [[0.16, 0.24], [0.34, 0.42], [0.52, 0.6], [0.7, 0.78]], ring: 'rgba(28,20,14,0.9)', tip: [0.88, 'rgba(26,18,12,0.95)'], fur: { n: 110, len: 1.7, color: 'rgba(90,56,20,0.26)', light: 'rgba(255,240,206,0.24)' }, seed: 1718 }),
      pattern: (c, body) => {
        ctx.fillStyle = vgrad(ctx, -30, -8, ['rgba(160,96,30,0.3)', 'rgba(160,96,30,0)']);
        ctx.fillRect(-110, -40, 230, 34);
        // おなか・のど・むねは 白
        glow(ctx, 6, 3, 34, 7, '252,246,230', 0.85);
        shape(ctx, [[-62, -5], [-54, -3], [-48, 3], [-46, 13], [-52, 9], [-58, 3], [-64, -2]], 'rgba(252,246,230,0.85)', null);
        // くびから かたへ のびる くろい すじ（くびの 上の ふちに そって 3本。あたまの すじの つづき）
        const neckTop = edgeOf(body, -52, -30, 12, true);
        if (neckTop.length > 2) for (const [o, w] of [[2, 1.4], [5, 1.5], [8.2, 1.3]]) band(ctx, neckTop.map(([x, y]) => [x, y + o]), neckTop.map((_, i, A) => w * (0.35 + 0.65 * Math.sin((PI * (i + 0.5)) / A.length))), dark);
        // よこへ つながる くさりの まだら（3れつ。となりと 先が ふれあう くらいに ならべる）
        const rr = seeded(1711);
        for (const [y0, x0, x1, ry] of [[-13.6, -24, 50, 2.5], [-6.4, -30, 54, 2.7], [1, -24, 50, 2.3]]) {
          for (let x = x0 + rr() * 3; x < x1;) {
            const rx = 5 + rr() * 3.4;
            const y = y0 + (rr() - 0.5) * 1.6 + (x > 30 ? (x - 30) * 0.12 : 0) - (x < -18 ? (x + 18) * 0.16 : 0);
            chainBlotch(ctx, x + rx, y, rx, ry * (0.85 + rr() * 0.3), (rr() - 0.5) * 0.3 + (x > 30 ? 0.25 : 0), rr);
            x += rx * 2 + 1.4 + rr() * 1.6;
          }
        }
        // あし・おなか・もも・かたの 下は べたの 点
        scatter(body, 4.8, 1712, (x, y) => (y > 7 ? 0.9 : 0), spot);
        // かお: 口の まわり・あご 白、ひたいの くろい すじ、ほおの 2本の くろい すじ、目の 上の 白
        shape(ctx, [H.L(16.4, -1.4), H.L(10, -0.8), H.L(5, -3.4), H.L(-1, -9.6), H.L(5, -11), H.L(12, -9), H.L(16.4, -5)], 'rgba(252,248,236,0.95)', null);
        for (const [b, w] of [[7.6, 1.1], [10, 1.2]]) band(ctx, [H.L(6, b - 1), H.L(1, b), H.L(-5, b + 0.1), H.L(-12, b - 1.4)], [0.3, w, w, w * 0.8], dark);
        band(ctx, [H.L(8.6, 2.2), H.L(7.4, 4.6), H.L(5, 6.2)], [0.5, 1.1, 0.4], 'rgba(252,248,240,0.95)');
        band(ctx, [H.L(2.4, 2.2), H.L(-2.6, 1.4), H.L(-7.6, -1.4)], [0.5, 1.1, 0.4], dark);
        band(ctx, [H.L(3, -1.4), H.L(-2, -3), H.L(-7, -6.4)], [0.5, 1.1, 0.4], dark);
      },
      furs: [
        { n: 460, len: 1.7, dir: flow(6, -56), color: 'rgba(110,70,24,0.22)', seed: 1713 },
        { n: 300, len: 1.7, dir: flow(6, -56), color: 'rgba(255,244,214,0.28)', seed: 1714 },
      ],
      face: () => {
        // まるい みみ: うらは くろく、白い 点（上うしろへ ずらして たてなが。まんなかに おくと 目玉に 見える）
        const E = H.earShapes[0];
        within(ctx, E, () => {
          shape(ctx, E, '#2e241c', null);
          shape(ctx, ell(...H.L(-2.6, 10.2), 1.5, 4.2, 12), 'rgba(196,160,110,0.9)', null);
          shape(ctx, ell(...H.L(-6.2, 11.6), 1, 1.6, 10, 0.2), 'rgba(250,246,236,0.95)', null);
        });
        stroke(ctx, [H.L(-8.2, 9), H.L(-8.2, 12.6), H.L(-5.6, 14.8)], edge, 0.45);
        muzzleMarks(ctx, H, { nose: '#c07a6c', size: 0.8, mw: 0.5 });
        fierceEye(ctx, H.L(4.8, 3.8), 2, { iris: '#b8963e', brow: '#cc9c54', tilt: 0.16 });
        for (const [a, b] of [[13.6, -2.4], [11.6, -2.8], [9.8, -3], [12.8, -4], [10.8, -4.4]]) disc(ctx, ...H.L(a, b), 0.36, 'rgba(40,28,18,0.75)');
        const [wx, wy] = H.L(12.8, -3);
        whiskers(ctx, wx, wy, [[-8, -1.4, 0.4], [-9, 1, 0.2], [-8, 3.4, -0.2]], 'rgba(255,255,255,0.92)', 0.28);
      },
    });
  },
};

// ---------- イヌの なかま ----------

// チベットスナギツネ（真横・左むき・あるく）: しかくく はばの ひろい かお（ほおの 毛が よこへ はり出す）と ほそい 目。
// せなか・あたま・あしは あかるい ちゃいろ、わき（ほお・くびの よこ・どうの よこ・もも）は はいいろ、のど・おなかは 白。
// ふさふさで 先が 白い しっぽ。あしは みじかく、毛が あつい。みみは 小さい
// 資料の 数字（Mammalian Species・Wikipedia 英語版）: あたまと からだ 57〜70cm、しっぽ 21〜33cm（かたの 高さは 見つからず。あしは みじかい）
// → しっぽ ÷ からだ ≒ 0.45。もと: ホッキョクギツネ（animal11.js）の 数字（ふかい むね・上がった おなか・ほそい あし）
// この 絵: かたの 高さ 52、あたまと からだ 98（どう 74・あたま 24）、しっぽ 44、あたまの はば（高さ）22
const TIBFOX = (() => {
  const G = 36;
  const H = head({ at: [-45, -17], r: [10.6, 9.6], d: 8, ml: 10.6, mr: [4.2, 2.6], drop: 1.2, ears: [{ kind: 'point', a: -7.6, b: 9.6, w: 6, h: 6, lean: -0.6 }] });
  return quad({
    G, head: H,
    trunk: [[-23, -2, 12.6, 14.4], [1, -4.6, 23, 10], [23, -4, 12.4, 11.8]],
    extra: [
      { c: [-20, -12.8, 3.8, 17, -12.6, 3.8], k: 10 },
      // しかくい かお: ほおの 毛が 下・うしろへ はり出す（あごの かどを 四角く）
      { e: [...H.L(2.4, 5.2), 6.4, 5, 0], k: 2 }, { e: [...H.L(-5.6, 5.2), 6.4, 5, 0], k: 2 },
      { e: [...H.L(4.2, -7.4), 6.4, 5.4, 0], k: 2 }, { e: [...H.L(-5.6, -6.4), 7, 5.6, 0], k: 2 },
      { e: [...H.L(-1.6, 0), 10.6, 9.4, 0], k: 2 },
    ],
    neck: [[-25, -9, 9.6], [-34, -13, 8.6], [-39, -15, 8]],
    nF: foreLeg([-25, 5, 7.6], G, [12, -20, -1], [4.8, 3, 2.5]),
    fF: foreLeg([-20, 5, 7.2], G, [26, 12, 1], [4.6, 2.9, 2.4]),
    nH: hindLeg([25, 3, 9], G, [-6, 44, 1], [5.4, 3.1, 2.5]),
    fH: hindLeg([20, 3, 8.6], G, [-34, 30, -1], [5.2, 3, 2.4]),
    paw: [5.4, 2.4], pawH: [5.6, 2.3],
  });
})();
const tibetanFox = {
  group: 'dog', level: 2, similar: ['fox', 'arcticFox', 'coyote'],
  box: [-64, -31, 73, 37],
  draw(ctx) {
    const edge = '#4a3a2a';
    const H = TIBFOX.head;
    const fdir = flow(9, -42);
    let topE = null;
    let botE = null;
    const grey = 'rgba(150,150,152,0.92)';
    paint(ctx, TIBFOX, {
      edge,
      stops: ['#eec88c', '#dca866', '#c48e4e', '#a47238'],
      light: [0.3, 0.12],
      farStops: ['#8e6a3c', '#a47e4c', '#b8905a'],
      farEar: { dx: 2.6, dy: 0.4, color: '#8a6a44' },
      shade: 'rgba(70,50,24,0.18)',
      // ふさふさの しっぽ: つけねは はいいろ、先は 白
      behind: () => bushyTail(ctx, [[30, -8], [40, -6], [49, -1], [57, 6], [63, 13]], [5, 7.6, 8.4, 7.6, 5], { stops: ['#9a9894', '#a09c96', '#aaa69e', '#f4f0e6'], fz: '#9c9892', tip: [0.72, '#f8f5ee'], dark: 'rgba(70,64,56,0.3)', lightC: 'rgba(255,252,244,0.45)', seed: 1721, len: 4 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -34, 34, 34, true);
        botE = edgeOf(body, -12, 18, 16, false, 14, -2);
        // わきの はいいろ: かた〜どうの よこ〜ももを 通る 帯（せなかの ちゃいろとの さかいめは はっきり、下は 白へ ぼかす）
        // （上の さかいめは 2 ほどで きりかわり、下は 白へ ぼかす。四角く ぬらず、ぼかしで 入れる）
        glow(ctx, 2, 0.6, 42, 12.6, '146,146,150', 0.95);
        glow(ctx, 2, 1.4, 34, 8.4, '146,146,150', 0.85);
        // かた・ももへ まるく つづける
        glow(ctx, 28, 5, 9, 10, '150,150,154', 0.6);
        // くびの よこ・ほおも はいいろ
        { const [gx, gy] = H.L(-3, -5); glow(ctx, gx, gy, 12, 7.4, '160,158,154', 0.42); }
        // のど・むね・おなかは 白
        glow(ctx, 2, 6, 22, 5, '252,250,244', 0.9);
        shape(ctx, [H.L(14, -3.4), H.L(9, -8), H.L(0, -10.4), [-36, -3], [-31, 3], [-29, 10], [-33, 7], [-38, 1], H.L(-7, -12.4), H.L(5, -12), H.L(12, -7)], 'rgba(252,250,244,0.92)', null);
        // 口の まわりは 白っぽい
        shape(ctx, [H.L(19, -1.6), H.L(13, -1.4), H.L(8, -3.4), H.L(13, -4.6), H.L(19, -3.6)], 'rgba(250,246,238,0.85)', null);
      },
      furs: [
        { n: 460, len: 2.4, dir: fdir, color: 'rgba(90,64,30,0.24)', seed: 1722, w: 0.3 },
        { n: 300, len: 2.2, dir: fdir, color: 'rgba(255,248,232,0.4)', seed: 1723 },
      ],
      face: () => {
        // あつい 毛の ふち（せなか・おなか）と、よこへ はり出す ほおの 毛
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.6]), () => -0.45, () => 'rgba(196,146,84,0.95)', 110, 2.4, 1724, 0.42);
        if (botE) fuzz(ctx, botE.map(([x, y]) => [x, y - 0.6]), () => 1.5, () => 'rgba(236,232,224,0.9)', 34, 1.8, 1725, 0.36);
        // 小さな みみ（うちがわは 白っぽい）
        const E = H.earShapes[0];
        within(ctx, E, () => shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2 + 0.6], [E[1][0] + 1.2, E[1][1] + 0.6], [E[2][0] + 0.2, E[2][1] + 2], [E[3][0] - 1.2, E[3][1] + 0.6]], 'rgba(246,238,222,0.8)', null));
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], edge, 0.45);
        muzzleMarks(ctx, H, { size: 1.25, mouth: 'rgba(50,36,24,0.8)' });
        // ほそい 目（上と 下の まぶたで ほそく。おだやかな 目つき）
        const [ex, ey] = H.L(5, 3.2);
        shape(ctx, ell(ex, ey, 1.9, 0.72, 14, -0.06), '#d8a23c', 'rgba(40,26,14,0.9)', 0.4);
        shape(ctx, ell(ex - 0.1, ey + 0.05, 0.66, 0.62, 10), '#1a120c', null);
        disc(ctx, ex - 0.45, ey - 0.15, 0.22, 'rgba(255,255,255,0.85)');
        stroke(ctx, [[ex - 2.3, ey - 0.3], [ex, ey - 0.75], [ex + 2.4, ey - 0.55]], 'rgba(50,34,18,0.85)', 0.6);
        const [wx, wy] = H.L(14.6, -2.4);
        whiskers(ctx, wx, wy, [[-7, 0.6, 0.2], [-6.6, 2.6, 0]], 'rgba(60,44,30,0.5)', 0.25);
      },
    });
  },
};

// コヨーテ（真横・左むき・あるく）: オオカミより 小さく ほっそり（むねが あさく、あしが 細い）。大きな とがった みみ、ほそく とがった 口先。
// はいいろがかった きいろの 毛（せなかは くろい 毛先）、みみの うら・口先の 上・あしは あかちゃいろ、のど・おなかは 白っぽい。
// たれた ふさふさの しっぽ（先が くろい）
// 資料の 数字（Britannica・National Geographic・dimensions.com）: かたの 高さ 53〜61cm、あたまと からだ 81〜94cm、しっぽ 30〜40cm
// → かたの 高さ ÷ からだ ≒ 0.65、しっぽ ÷ からだ ≒ 0.4。もと: オオカミ（animal5.js）の 数字を ほそく
// この 絵: かたの 高さ 76、あたまと からだ 116（どう 86・あたま 30）、しっぽ 44、みみ 15
const COYOTE = (() => {
  const G = 46;
  const H = head({ at: [-56, -30], r: [10.4, 9.6], d: 10, ml: 17, mr: [6, 3.4], drop: 3, ears: [{ kind: 'point', a: -3.6, b: 7.4, w: 9, h: 15, lean: -1.4 }] });
  return quad({
    G, head: H,
    trunk: [[-25, -10, 15, 16.6], [5, -13, 27, 10], [30, -11, 12, 12.6]],
    extra: [{ c: [-24, -23.4, 4.6, 26, -22.4, 4.4], k: 10 }],
    neck: [[-30, -17, 11.4], [-42, -23, 9.4], [-51, -27.6, 8.6]],
    nF: foreLeg([-28, -5, 9.6], G, [14, -18, -1], [5.4, 3.2, 2.7]),
    fF: foreLeg([-22, -5, 9], G, [30, 14, 1], [5, 3, 2.5]),
    nH: hindLeg([31, -8, 11.4], G, [-8, 48, 1], [5.8, 3.1, 2.6]),
    fH: hindLeg([25, -8, 10.6], G, [-38, 32, -1], [5.4, 2.9, 2.4]),
    paw: [8, 3.1], pawH: [7.6, 2.9],
  });
})();
const coyote = {
  group: 'dog', level: 2, similar: ['wolf', 'fox', 'africanWildDog'],
  box: [-86, -57, 64, 49],
  draw(ctx) {
    const edge = '#3a3026';
    const H = COYOTE.head;
    const fdir = flow(6, -50);
    let topE = null;
    const rufous = 'rgba(190,110,50,0.75)';
    paint(ctx, COYOTE, {
      edge,
      stops: ['#e2d6c0', '#c8b898', '#aa9876', '#8a7858'],
      farStops: ['#8a6a48', '#9c7a54', '#ac8a62'],
      farEar: { dx: 3.2, dy: 0.5, color: '#8a5a34' },
      shade: 'rgba(60,46,30,0.16)',
      behind: () => bushyTail(ctx, [[38, -15], [46, -8], [51, 3], [53, 15], [53, 25]], [4.4, 6.8, 7.4, 6.6, 4.4], { stops: ['#b8a888', '#a89878', '#5a4c3c', '#1e1814'], fz: '#9c8c6e', tip: [0.76, '#1e1814'], dark: 'rgba(50,40,28,0.4)', lightC: 'rgba(250,244,230,0.35)', seed: 1731, len: 3.8 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -44, 36, 40, true);
        // せなかは くろい 毛先（しもふり）
        if (topE.length > 2) band(ctx, topE.map(([x, y]) => [x, y + 3]), topE.map((_, i, A) => 1.6 + 3.6 * Math.sin((PI * (i + 0.5)) / A.length)), 'rgba(50,42,34,0.42)');
        // あしは あかちゃいろ（ひじ・ひざから 下）
        ctx.fillStyle = vgrad(ctx, 4, 18, ['rgba(190,110,50,0)', 'rgba(190,110,50,0.6)', 'rgba(196,120,60,0.7)']);
        ctx.fillRect(-110, 4, 220, 46);
        // のど・むね・おなかは 白っぽい
        glow(ctx, 4, -3, 24, 4.4, '250,244,232', 0.8);
        shape(ctx, [H.L(16, -4), H.L(8, -5.6), H.L(0, -8.8), [-44, -16], [-37, -9], [-34, 0], [-38, -3], [-44, -9], [-50, -17], H.L(-3, -10)], 'rgba(250,244,232,0.9)', null);
        // 口先の 上・ひたいは あかちゃいろ、口の まわりは 白
        shape(ctx, [H.L(25, 3.2), H.L(14, 3.6), H.L(6, 5.6), H.L(8, 2), H.L(15, 0.6), H.L(25, 0.4)], rufous, null);
        shape(ctx, [H.L(24, -2.2), H.L(15, -1.6), H.L(9, -3.6), H.L(15, -5.4), H.L(23, -4.6)], 'rgba(252,248,238,0.9)', null);
      },
      furs: [
        { n: 440, len: 2.4, dir: fdir, color: 'rgba(60,48,34,0.28)', seed: 1732 },
        { n: 320, len: 2.4, dir: fdir, color: 'rgba(255,250,236,0.34)', seed: 1733 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.6]), () => -0.5, () => 'rgba(96,84,68,0.9)', 100, 2.4, 1734, 0.42);
        // 大きな みみ: うらは あかちゃいろ、うちがわは 白っぽい 毛
        const E = H.earShapes[0];
        within(ctx, E, () => {
          shape(ctx, E, '#c07a42', null);
          shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2], [E[1][0] + 1.6, E[1][1] + 0.4], [E[2][0] + 0.3, E[2][1] + 3], [E[3][0] - 1.6, E[3][1] + 0.6]], 'rgba(248,240,224,0.9)', null);
        });
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], edge, 0.45);
        muzzleMarks(ctx, H, { size: 1.25 });
        fierceEye(ctx, H.L(4.6, 3.2), 1.7, { iris: '#d0a23a', brow: '#c8b08a', tilt: 0.18 });
        const [wx, wy] = H.L(21, -2.6);
        whiskers(ctx, wx, wy, [[-7, 0.6, 0.2], [-6.6, 2.6, 0]], 'rgba(40,30,20,0.5)', 0.25);
      },
    });
  },
};

// ヤブイヌ（真横・左むき・あるく）: 長い どうに とても みじかい あし、小さな まるい みみ、みじかい しっぽ（からだの 2わり）、みじかく はばの ある 口先。
// あたま・くびは あかるい ちゃいろで、うしろへ いくほど こく なり、あし・しっぽは こげちゃ〜くろ
// 資料の 数字（Wikipedia 英語版・Britannica・Animal Diversity Web）: あたまと からだ 57〜75cm、しっぽ 12.5〜15cm、かたの 高さ 20〜30cm
// → かたの 高さ ÷ からだ ≒ 0.42、しっぽ ÷ からだ ≒ 0.2。
// もと: ユーラシアカワウソ（animal11.js）の 長い どう＋みじかい あしの 組み方に、イヌの あたまと あし
// この 絵: かたの 高さ 43、あたまと からだ 104（どう 82・あたま 22）、あし（むねの 下〜じめん）15、しっぽ 20
const BUSHDOG = (() => {
  const G = 30;
  const H = head({ at: [-53, -11], r: [8.6, 8], d: 9, ml: 10.6, mr: [5.6, 4.2], drop: 3, ears: [{ kind: 'round', a: -4, b: 7, rx: 3, ry: 3.2 }] });
  return quad({
    G, head: H,
    trunk: [[-26, 2, 12.4, 11.6], [0, 0.6, 24, 9.8], [24, 1.6, 13.2, 12.2]],
    extra: [{ c: [-24, -7.6, 4.2, 22, -7.6, 4.2], k: 10 }],
    neck: [[-32, -1.6, 8.8], [-40, -5.4, 7.2], [-47, -8.6, 6.8]],
    nF: foreLeg([-29, 8, 8], G, [12, -20, -1], [4.8, 3, 2.5]),
    fF: foreLeg([-23, 8, 7.4], G, [26, 12, 1], [4.4, 2.8, 2.3]),
    nH: hindLeg([27, 7, 9.6], G, [-6, 44, 1], [5.2, 3, 2.5]),
    fH: hindLeg([21, 7, 9], G, [-34, 30, -1], [4.8, 2.8, 2.3]),
    paw: [6.2, 2.6], pawH: [6.2, 2.5],
  });
})();
const bushDog = {
  group: 'dog', level: 3, similar: ['raccoonDog', 'eurasianOtter', 'dog'],
  box: [-72, -22, 54, 33],
  draw(ctx) {
    const edge = '#2e1c10';
    const H = BUSHDOG.head;
    const fdir = flow(12, -44);
    let topE = null;
    paint(ctx, BUSHDOG, {
      edge,
      stops: ['#e8bc7c', '#d09a56', '#b27a3c', '#8c5c2a'],
      farStops: ['#4a3020', '#56382a', '#624232'],
      farEar: { dx: 2.4, dy: 0.4, color: '#8a5e34' },
      shade: 'rgba(30,18,8,0.2)',
      // みじかい しっぽ（こげちゃ〜くろ）
      behind: () => bushyTail(ctx, [[34, -4], [41, -2], [47, 3], [51, 9]], [3.6, 4.6, 4.4, 3], { stops: ['#4a3222', '#3a281c', '#281c14', '#1c1410'], fz: '#34241a', dark: 'rgba(0,0,0,0.3)', lightC: 'rgba(200,160,110,0.2)', seed: 1741, len: 2.6 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -36, 36, 34, true);
        // うしろへ いくほど こく（かたの うしろから しりへ こげちゃ）。あし・おなかも こい
        ctx.fillStyle = lgrad(ctx, -26, 0, 34, 0, ['rgba(52,34,22,0)', 'rgba(52,34,22,0.45)', 'rgba(40,26,18,0.82)']);
        ctx.fillRect(-26, -30, 100, 70);
        ctx.fillStyle = vgrad(ctx, 8, 20, ['rgba(70,44,28,0)', 'rgba(70,44,28,0.7)', 'rgba(64,40,26,0.8)']);
        ctx.fillRect(-110, 8, 220, 30);
        // あたま・くびの あかるい 光
        { const [gx, gy] = H.L(0, 3); glow(ctx, gx, gy, 9, 7, '255,226,170', 0.4); }
      },
      furs: [
        { n: 460, len: 2, dir: fdir, color: 'rgba(40,24,12,0.3)', seed: 1742 },
        { n: 300, len: 2, dir: fdir, color: 'rgba(255,226,176,0.26)', seed: 1743 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.6]), () => -0.4, (t) => (t < 0.4 ? 'rgba(176,122,62,0.9)' : 'rgba(70,46,30,0.9)'), 90, 2, 1744, 0.4);
        // 小さな まるい みみ（うちがわは すこし こい）
        within(ctx, H.earShapes[0], () => shape(ctx, ell(...H.L(-4, 7.6), 1.5, 1.7, 10), 'rgba(120,76,40,0.7)', null));
        muzzleMarks(ctx, H, { size: 1.15, mouth: 'rgba(40,24,14,0.8)' });
        mEye(ctx, ...H.L(4.2, 3), 1.5, { iris: '#3a2210', pr: 0.6, ring: 'rgba(16,10,6,0.9)', lid: 'rgba(60,36,18,0.6)' });
        disc(ctx, ...H.L(4.7, 3.5), 0.4, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(12, -2.4);
        whiskers(ctx, wx, wy, [[-6, 0.6, 0.2], [-5.6, 2.4, 0]], 'rgba(30,20,12,0.5)', 0.22);
      },
    });
  },
};

// ---------- イタチの なかま ----------

// コツメカワウソ（真横・左むき・あるく）: いちばん 小さい カワウソ。まるい あたまと みじかい はな、ほお・のど・むねが 白い。
// まえあしは つめが 小さく、ゆびが 長くて きよう（ゆびを 1本ずつ 見せる）。ねもとが 太く 先へ ほそく なる しっぽ（からだの 半分 くらい）。
// ユーラシアカワウソ（大きく、あたまが ひらたく 長い）との ちがいは、小さく まるい あたまと 白い ほお
// 資料の 数字（Wikipedia 英語版・Denver Zoo・Animal Diversity Web）: あたまと からだ 41〜64cm、しっぽ 25〜35cm
// → しっぽ ÷ からだ ≒ 0.55。もと: ユーラシアカワウソ（animal11.js）の 数字（どうを みじかく、あたまを まるく 大きめに）
// この 絵: あたまと からだ 88（どう 66・あたま 22）、かたの 高さ 38、しっぽ 48
const SCOTTER = (() => {
  const G = 30;
  const H = head({ at: [-43, 2], r: [10.2, 9.2], d: 4, ml: 4.6, mr: [7.4, 6], drop: 1.6, ears: [{ kind: 'round', a: -5, b: 7.6, rx: 2.2, ry: 1.9 }] });
  return quad({
    G, head: H,
    trunk: [[-21, 7, 12.6, 12.8], [0, 4.6, 20, 12], [19, 4.6, 13, 14.4]],
    extra: [{ c: [-18, -4.6, 5, 16, -6.6, 5.4], k: 10 }],
    neck: [[-27, 6, 10.6], [-35, 4.6, 9.6]],
    nF: foreLeg([-25, 14, 8], G, [10, -20, -1], [5.4, 4, 3.3]),
    fF: foreLeg([-19, 14, 7.6], G, [26, 12, 1], [5, 3.8, 3.1]),
    nH: hindLeg([23, 14, 9], G, [-6, 40, 1], [6, 4.2, 3.4]),
    fH: hindLeg([17, 14, 8.6], G, [-34, 28, -1], [5.6, 4, 3.2]),
    paw: [7.6, 3.2], pawH: [9, 3.2],
    tailSpine: [[28, 4], [39, 8], [49, 13], [58, 18], [66, 22], [73, 24]],
    tailW: [9, 7.6, 6, 4.4, 3, 1.8],
  });
})();
// きような 手: 足の 前の ふちから ひらく まるい ゆび 4本（つめは 小さな 点）
function fingers(ctx, J, [len, r], G, fill, line) {
  const [x] = J[J.length - 1];
  for (const [k, dy] of [[1.02, 0], [0.84, -0.5], [0.66, -0.8], [0.48, -0.9]]) {
    const fx = x - len * k - r * 0.2;
    shape(ctx, ell(fx, G - r * 0.55 + dy, r * 0.62, r * 0.5, 10, 0.2), fill, line, 0.35);
    disc(ctx, fx - r * 0.5, G - r * 0.4 + dy, 0.3, 'rgba(60,44,34,0.8)');
  }
}
const smallClawedOtter = {
  group: 'weasel', level: 1, similar: ['eurasianOtter', 'beaver', 'japaneseWeasel'],
  box: [-58, -12, 76, 32],
  draw(ctx) {
    const edge = '#2a1a0c';
    const H = SCOTTER.head;
    const G = SCOTTER.G;
    const fdir = flow(14, -36);
    paint(ctx, SCOTTER, {
      edge,
      stops: ['#b0906c', '#8e6e50', '#6e543c', '#503c2a'],
      light: [0.3, 0.1],
      farStops: ['#3e2e20', '#4e3c2a', '#5e4a34'],
      farEar: { dx: 2.2, dy: 0.3, color: '#4e3a28' },
      shade: 'rgba(30,18,8,0.2)',
      bulge: 'rgba(255,230,200,0.18)',
      toes: null,
      behind: () => smoothTail(ctx, SCOTTER.tailSpine, SCOTTER.tailW, { stops: ['#80624a', '#70543e', '#604634'], edge, fur: { n: 100, len: 1.6, color: 'rgba(40,26,14,0.26)', light: 'rgba(255,230,200,0.2)' }, seed: 1761 }),
      pattern: (c, body) => {
        for (const [x, y, r, a] of [[-21, -2, 11, 0.24], [1, -4, 16, 0.2], [21, -2, 11, 0.22], [-43, -4, 8, 0.22]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(255,236,206,${a})`, 'rgba(255,236,206,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // ほお・口の まわり・のど・むねが 白い（目の 下から。ユーラシアカワウソより ひろい）
        shape(ctx, [H.L(13.4, -1), H.L(9, 0.6), H.L(3, 0.4), H.L(-3, -1.4), H.L(-8, -5), [-33, 9], [-27, 14], [-23, 19], [-26, 22], [-33, 19], [-40, 14], H.L(-2, -9.6), H.L(8, -7.6), H.L(13.4, -5)], 'rgba(244,232,210,0.95)', null);
      },
      furs: [
        { n: 460, len: 1.6, dir: fdir, color: 'rgba(40,26,14,0.3)', seed: 1762, w: 0.28 },
        { n: 340, len: 1.6, dir: fdir, color: 'rgba(255,232,200,0.26)', seed: 1763, w: 0.26 },
      ],
      face: () => {
        // きような まえあしの ゆび（うすい 色）、うしろ足の ゆび
        fingers(ctx, SCOTTER.nF, SCOTTER.paw, G, '#c4a486', 'rgba(50,34,22,0.8)');
        fingers(ctx, SCOTTER.nH, SCOTTER.pawH, G, '#b09072', 'rgba(50,34,22,0.8)');
        stroke(ctx, [H.L(-3.4, 7.4), H.L(-4.8, 9.2), H.L(-6.6, 8.6), H.L(-7, 7.2)], 'rgba(40,28,18,0.6)', 0.5);
        muzzleMarks(ctx, H, { nose: '#3a2a24', size: 0.95, mouth: 'rgba(60,44,32,0.7)', mw: 0.45 });
        mEye(ctx, ...H.L(4.4, 3), 1.5, { iris: '#1a100a', pr: 0.72, ring: 'rgba(0,0,0,0.95)' });
        disc(ctx, ...H.L(4.8, 3.5), 0.42, 'rgba(255,255,255,0.9)');
        const [wx, wy] = H.L(9.6, -1.4);
        whiskers(ctx, wx, wy, [[-8, -2, 0.4], [-9, 0, 0.2], [-8.6, 2.2, 0], [-7, 4.2, -0.3]], 'rgba(255,250,240,0.9)', 0.3);
      },
    });
  },
};

// ニホンイタチ（オス・真横・左むき・せなかを まるめて あるく）: ほそながい からだと みじかい あし。ちゃいろ〜やまぶきいろの 毛。
// 目の まわりから はなへ こげちゃの マスク、口の まわり・あごは 白。しっぽは からだの 半分より みじかく、先まで 同じ 色（オコジョは 先が くろい）
// 資料の 数字（まとめ役の しらべ・日本の 図鑑）: オスの からだ 27〜37cm、しっぽ 12〜16cm → しっぽ ÷ からだ ≒ 0.43
// もと: オコジョ（animal11.js）の 数字。しっぽを 長く ふさふさに
// この 絵: からだ 80、かたの 高さ 32、しっぽ 36
const JWEASEL = (() => {
  const G = 30;
  const H = head({ at: [-46, -8], r: [7, 6], d: 6, ml: 5, mr: [4.8, 3.3], drop: 1.4, ears: [{ kind: 'round', a: -2.6, b: 5.6, rx: 2.1, ry: 2.1 }] });
  return quad({
    G, head: H,
    trunk: [[-22, 8, 9.4, 10], [-3, 2, 13.6, 9.4, -0.15], [16, 8, 10, 10.4], [-4, -4, 11, 5]],
    neck: [[-27, 3, 7.4], [-35, -2, 6.4], [-41, -6, 6]],
    nF: foreLeg([-23, 13, 5.4], G, [10, -14, -1], [3.6, 2.5, 2.1]),
    fF: foreLeg([-19, 13, 5], G, [24, 10, 1], [3.4, 2.3, 1.9]),
    nH: hindLeg([17, 13, 6.4], G, [-4, 40, 1], [4, 2.5, 2.1]),
    fH: hindLeg([12, 13, 6], G, [-30, 26, -1], [3.8, 2.3, 1.9]),
    paw: [4.8, 2.1], pawH: [5.6, 2.1],
  });
})();
const japaneseWeasel = {
  group: 'weasel', level: 2, similar: ['stoat', 'marten', 'smallClawedOtter'],
  box: [-58, -16, 58, 32],
  draw(ctx) {
    const edge = '#4a2c10';
    const H = JWEASEL.head;
    const fdir = flow(14, -40);
    let topE = null;
    paint(ctx, JWEASEL, {
      edge,
      stops: ['#f0c070', '#dca04a', '#c08232', '#9a6422'],
      light: [0.3, 0.12],
      farStops: ['#8a5a22', '#9e6c2e', '#b07c3a'],
      farEar: { dx: 2, dy: 0.3, color: '#9a6a30' },
      shade: 'rgba(70,40,10,0.2)',
      vol: { dark: 0.12, wide: 2.6, light: 0.05 },
      // ふさふさの しっぽ（からだと 同じ 色。先は くろく ない）
      behind: () => bushyTail(ctx, [[22, 5], [31, 3], [39, 3.2], [46, 5], [51, 8.6]], [3.4, 4.6, 5, 4.4, 2.8], { stops: ['#d09444', '#c88c3e', '#be8438', '#b07a32'], fz: '#b8803a', dark: 'rgba(90,50,14,0.3)', lightC: 'rgba(255,232,180,0.35)', seed: 1771, len: 2.8 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -30, 22, 26, true);
        // おなかは すこし うすい
        ctx.fillStyle = vgrad(ctx, 8, 26, ['rgba(255,236,190,0)', 'rgba(255,236,190,0.34)']);
        ctx.fillRect(-110, 8, 220, 30);
        // かお: 目の まわりから はなへ こげちゃ（マスク）、口の まわり・あごは 白
        shape(ctx, [H.L(11, 2.6), H.L(6.4, 4.2), H.L(1.6, 3.8), H.L(0.6, 1.2), H.L(3, -0.6), H.L(7.6, -0.8), H.L(11.4, -0.4)], 'rgba(86,52,26,0.85)', null);
        shape(ctx, [H.L(11, -0.8), H.L(6, -1), H.L(1, -2.6), H.L(-1, -5), H.L(4, -5.6), H.L(9, -4.2), H.L(11.4, -2.6)], 'rgba(253,250,242,0.96)', null);
      },
      furs: [
        { n: 300, len: 1.6, dir: fdir, color: 'rgba(110,60,14,0.24)', seed: 1772, w: 0.26 },
        { n: 220, len: 1.6, dir: fdir, color: 'rgba(255,236,190,0.36)', seed: 1773, w: 0.26 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.5]), () => -0.4, () => 'rgba(190,130,58,0.9)', 60, 1.6, 1774, 0.34);
        shape(ctx, ell(...H.L(-2.6, 5.6), 1.2, 1.3, 10), 'rgba(150,96,50,0.7)', null);
        muzzleMarks(ctx, H, { nose: '#2e1e16', size: 1.1, mouth: 'rgba(90,60,40,0.7)', mw: 0.35 });
        mEye(ctx, ...H.L(2.9, 1.8), 1.3, { iris: '#140e0c', pr: 0.8, ring: 'rgba(0,0,0,0.95)' });
        disc(ctx, ...H.L(3.3, 2.3), 0.36, 'rgba(255,255,255,0.9)');
        const [wx, wy] = H.L(8.6, -1.8);
        whiskers(ctx, wx, wy, [[-6, -1, 0.3], [-6.6, 1, 0.1], [-6, 3, -0.2]], 'rgba(255,252,244,0.85)', 0.2);
      },
    });
  },
};

// ---------- マングース・ハイエナの なかま ----------

// シママングース（真横・左むき・あるく）: はいいろがかった ちゃいろの かたい 毛。せなかの うしろ半分（かたの うしろ〜しっぽの つけね）に
// こい よこじまが 10本 いじょう。ほそながい からだと とがった はな、小さな まるい みみ。先へ ほそく なる しっぽ（先は こい）。まえあしの 長い つめ
// 資料の 数字（Field Museum・Smithsonian 国立動物園・dimensions.com）: あたまと からだ 30〜46cm、しっぽ 15〜29cm、かたの 高さ 15〜23cm
// → かたの 高さ ÷ からだ ≒ 0.45、しっぽ ÷ からだ ≒ 0.6。
// もと: ユーラシアカワウソ・オコジョ（animal11.js）の 長い どう＋みじかい あしの 組み方（せなかは こしが すこし 高い）
// この 絵: あたまと からだ 92（どう 70・あたま 22）、かたの 高さ 40、しっぽ 54
const BMONGOOSE = (() => {
  const G = 30;
  const H = head({ at: [-44, 0], r: [8.4, 7.4], d: 12, ml: 9.4, mr: [4.8, 2.6], drop: 1.4, ears: [{ kind: 'round', a: -4.6, b: 6.6, rx: 2.5, ry: 2.4 }] });
  return quad({
    G, head: H,
    trunk: [[-22, 6, 11.6, 12], [0, 3.6, 20, 11], [20, 3, 12.4, 13.4]],
    extra: [{ c: [-19, -4.4, 4.4, 17, -8, 5], k: 10 }],
    neck: [[-27, 4, 9.4], [-35, 2, 8.2]],
    nF: foreLeg([-24, 12, 7], G, [10, -18, -1], [4.6, 3.1, 2.6]),
    fF: foreLeg([-19, 12, 6.6], G, [26, 12, 1], [4.4, 2.9, 2.4]),
    nH: hindLeg([22, 10, 8.6], G, [-6, 42, 1], [5.2, 3.1, 2.6]),
    fH: hindLeg([17, 10, 8.2], G, [-34, 28, -1], [5, 2.9, 2.4]),
    paw: [6.4, 2.6], pawH: [7.4, 2.6],
    tailSpine: [[28, 0], [38, 3], [48, 8], [58, 14], [67, 19], [76, 22]],
    tailW: [5.4, 4.8, 4, 3.2, 2.4, 1.6],
  });
})();
const bandedMongoose = {
  group: 'mongoose', level: 3, similar: ['meerkat', 'japaneseWeasel', 'civet'],
  box: [-64, -13, 80, 32],
  draw(ctx) {
    const edge = '#33291f';
    const H = BMONGOOSE.head;
    const fdir = flow(14, -38);
    let topE = null;
    paint(ctx, BMONGOOSE, {
      edge,
      stops: ['#c4b49c', '#a4927a', '#86745e', '#685846'],
      light: [0.3, 0.1],
      farStops: ['#4a3e32', '#5a4c3e', '#6a5a4a'],
      farEar: { dx: 2, dy: 0.3, color: '#5a4c3e' },
      shade: 'rgba(40,30,20,0.2)',
      claws: ['#e6dcc8', 2.6, 0.8],
      behind: () => smoothTail(ctx, BMONGOOSE.tailSpine, BMONGOOSE.tailW, { stops: ['#96846c', '#86745e', '#4a3e32'], edge, tip: [0.74, 'rgba(34,26,20,0.95)'], fur: { n: 110, len: 1.8, color: 'rgba(40,30,20,0.3)', light: 'rgba(250,240,220,0.24)' }, seed: 1791 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -30, 30, 30, true);
        // せなかの うしろ半分の こい よこじま（せなかの ふちから わきへ。11本。太さ・長さを すこし ふぞろいに、下へ ほそく きえる）
        const rs = seeded(1795);
        for (let k = 0; k < 11; k++) {
          const x = -5 + k * 3.4 + (rs() - 0.5) * 0.8;
          const top = topE.reduce((b, p) => (Math.abs(p[0] - x) < Math.abs(b[0] - x) ? p : b), topE[0]);
          const len = 13 + rs() * 4 + (k > 8 ? -3 : 0) + (k < 2 ? -3 : 0);
          const w = 1.3 + rs() * 0.5;
          band(ctx, [[x - 0.6, top[1] + 0.4], [x - 0.6, top[1] + len * 0.35], [x + 0.2, top[1] + len * 0.7], [x + 1.6, top[1] + len]], [w, w * 1.1, w * 0.8, w * 0.25], 'rgba(40,30,22,0.74)');
        }
        // あしの 先は こい、のど・おなかは すこし うすい
        ctx.fillStyle = vgrad(ctx, 16, 28, ['rgba(40,30,22,0)', 'rgba(40,30,22,0.6)']);
        ctx.fillRect(-110, 16, 220, 20);
        glow(ctx, -2, 13, 18, 3.4, '236,224,200', 0.5);
        // 口先は こい
        { const [gx, gy] = H.L(13, -0.4); glow(ctx, gx, gy, 5, 3.4, '50,36,26', 0.5); }
      },
      furs: [
        { n: 520, len: 1.9, dir: fdir, color: 'rgba(40,30,20,0.3)', seed: 1792, w: 0.3 },
        { n: 420, len: 1.9, dir: fdir, color: 'rgba(250,244,230,0.34)', seed: 1793, w: 0.28 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE.map(([x, y]) => [x, y + 0.6]), () => -0.4, () => 'rgba(110,96,78,0.9)', 80, 2, 1794, 0.4);
        // 小さな まるい みみ（あたまの りんかくから 上・うしろへ 出す。うちがわは やわらかい かげ だけ）
        within(ctx, H.earShapes[0], () => glow(ctx, ...H.L(-4.4, 6.8), 1.6, 1.6, '60,46,36', 0.7));
        muzzleMarks(ctx, H, { nose: '#2a1e18', size: 1.2, mouth: 'rgba(40,30,22,0.75)', mw: 0.4 });
        mEye(ctx, ...H.L(3.6, 2.4), 1.35, { iris: '#5a3414', pr: 0.6, ring: 'rgba(10,6,4,0.9)' });
        disc(ctx, ...H.L(4, 2.9), 0.36, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(12.6, -1.2);
        whiskers(ctx, wx, wy, [[-6, 0.4, 0.2], [-5.6, 2.2, 0]], 'rgba(40,30,22,0.5)', 0.22);
      },
    });
  },
};

// アードウルフ（真横・左むき・あるく）: シマハイエナを 小さく ほっそり させた すがた。きいろっぽい 毛に、ほそい くろい たてじまが 4〜5本
// （ふぞろい。バーコードに しない）、まえあし・うしろあしの 上に みじかい よこじま、足先は くろい。せなかの 長い たてがみ。
// 大きな とがった みみと ほそい はなさき（口先は くろっぽい）。ふさふさで 先が くろい しっぽ。まえあしが 長く、せなかは こしへ 下がる
// 資料の 数字（Field Museum・まとめ役の しらべ）: あたまと からだ 55〜80cm、しっぽ 20〜30cm、かたの 高さ 45〜50cm
// → かたの 高さ ÷ からだ ≒ 0.68、しっぽ ÷ からだ ≒ 0.37。もと: シマハイエナ（animal14.js）の 数字を ほそく（あたまも 小さく ほそく）
// この 絵: かたの 高さ 68、あたまと からだ 98、こしは かたより 8 ひくい、しっぽ 34、みみ 14
const AARDWOLF = (() => {
  const G = 44;
  const H = head({ at: [-50, -20], r: [8.8, 8], d: 12, ml: 10.6, mr: [5, 3], drop: 2, ears: [{ kind: 'point', a: -2.6, b: 6, w: 8.4, h: 14, lean: -1.8 }] });
  return quad({
    G, head: H,
    trunk: [[-23, -8, 12.6, 13.6], [2, -8, 21, 9.4], [24, -4, 11, 11]],
    extra: [{ c: [-22, -17, 4.6, 24, -10.4, 4.4], k: 10 }],
    neck: [[-28, -14, 9.6], [-38, -18, 8.4], [-44, -19, 7.8]],
    nF: foreLeg([-26, -2, 8], G, [12, -18, -1], [4.6, 2.9, 2.5]),
    fF: foreLeg([-20, -2, 7.6], G, [26, 12, 1], [4.4, 2.8, 2.4]),
    nH: hindLeg([26, 1, 9], G, [-10, 48, 1], [5.2, 2.9, 2.5]),
    fH: hindLeg([20, 1, 8.6], G, [-36, 30, -1], [5, 2.8, 2.4]),
    paw: [6.4, 2.7],
  });
})();
const aardwolf = {
  group: 'hyena', level: 3, similar: ['stripedHyena', 'hyena', 'coyote'],
  box: [-70, -44, 54, 46],
  draw(ctx) {
    const edge = '#3e3020';
    const H = AARDWOLF.head;
    const black = 'rgba(30,22,16,0.84)';
    const fdir = flow(6, -44);
    let maneE = null;
    paint(ctx, AARDWOLF, {
      edge,
      stops: ['#f4e2b4', '#e4cc94', '#ccb078', '#aa9060'],
      farStops: ['#9a8054', '#ae9464', '#c0a674'],
      farEar: { dx: 3, dy: 0.5, color: '#7a6444' },
      shade: 'rgba(70,54,30,0.16)',
      farFur: { n: 40, color: 'rgba(90,70,40,0.22)', seed: 1801 },
      behind: () => bushyTail(ctx, [[32, -10], [39, -4], [43, 5], [44, 15]], [3.8, 6, 6.4, 4.4], { stops: ['#d8c08a', '#c8ae78', '#5a4a34', '#201812'], fz: '#b89e6c', tip: [0.66, '#201812'], dark: 'rgba(60,46,28,0.4)', lightC: 'rgba(255,246,220,0.35)', seed: 1802, len: 3.6 }),
      pattern: (c, body) => {
        maneE = edgeOf(body, -42, 30, 42, true);
        // ほそい くろい たてじま 5本（太さ・長さ・あいだを ふぞろいに、すこし ゆれて うしろへ ななめ。上は うすく）
        const rs = seeded(1803);
        for (const [x, y0, y1, w] of [[-17, -17, 0, 1.3], [-8.6, -15, 2, 0.95], [1.4, -14, 1, 1.25], [11, -12, 3, 0.9], [20, -9.6, 4, 1.1]]) {
          const ph = rs() * 6;
          const at = (t) => [x + 2 * t + 0.7 * Math.sin(t * PI * 1.5 + ph), y0 + (y1 - y0) * t];
          const ts = [0, 0.2, 0.4, 0.6, 0.8, 1];
          band(ctx, ts.map(at), ts.map((t) => w * (0.55 + 0.6 * Math.sin(PI * t))), vgrad(ctx, y0, y1, ['rgba(30,22,16,0.3)', 'rgba(30,22,16,0.82)', 'rgba(30,22,16,0.82)']));
        }
        // かた・ももの みじかい ななめの しま
        band(ctx, [[-29, -10], [-28, -5], [-26.4, 0]], [0.5, 1.2, 0.5], 'rgba(30,22,16,0.6)');
        // あしの 上の よこじま（2〜3本ずつ）
        legStripes(ctx, AARDWOLF.nF.slice(1), [[0.1, 1.3, -1, 0.5, 0.5], [0.26, 1.1, -0.3, 1, -0.5], [0.42, 0.8, -1, 0.2, 0.4]], black);
        legStripes(ctx, AARDWOLF.nH, [[0.34, 1.4, -1, 0.4, 0.7], [0.46, 1.1, -0.2, 1, -0.5], [0.58, 0.8, -1, 0.3, 0.4]], black);
        // 足先は くろい
        ctx.fillStyle = vgrad(ctx, 30, 40, ['rgba(30,22,16,0)', 'rgba(30,22,16,0.8)', 'rgba(30,22,16,0.92)']);
        ctx.fillRect(-110, 30, 220, 20);
        // 口先は くろっぽい（口の 線より 上だけ）、のどは すこし うすい
        shape(ctx, [H.L(20, 3.6), H.L(13, 3.8), H.L(9.6, 2.6), H.L(9, 0.6), H.L(11, -1), H.L(15, -1.4), H.L(20, -1.2)], 'rgba(50,40,32,0.82)', null);
        shape(ctx, [H.L(10, -3), H.L(3, -4.4), H.L(-2, -7.6), [-40, -10], [-36, -5], [-40, -7], [-45, -11], H.L(-2, -8.6)], 'rgba(250,240,214,0.6)', null);
      },
      furs: [
        { n: 360, len: 2.4, dir: fdir, color: 'rgba(90,70,40,0.26)', seed: 1804 },
        { n: 280, len: 2.4, dir: fdir, color: 'rgba(255,250,232,0.34)', seed: 1805 },
      ],
      face: () => {
        // せなかの たてがみ（かたで いちばん 高く、こしへ ひくく。両はしは すぼめる。毛は うしろ上へ なびく）
        if (maneE?.length > 4) {
          const h = (x) => (1.2 + 4.6 * Math.exp(-(((x + 20) / 24) ** 2))) * Math.min(1, (x + 42) / 9) * Math.min(1, (30 - x) / 10);
          const top = maneE.map(([x, y]) => [x + h(x) * 0.25, y - h(x)]);
          const crest = [...top, ...maneE.slice().reverse().map(([x, y]) => [x, y + 1.4])];
          shape(ctx, crest, vgrad(ctx, -30, -12, ['#3a2e22', '#6a583e', '#c0a878']), null);
          within(ctx, crest, () => furFlow(ctx, crest, 90, 2.4, () => -1.25, 'rgba(240,226,190,0.45)', 1806, 0.3));
          fuzz(ctx, top.map(([x, y]) => [x, y + 0.8]), () => -0.8, () => 'rgba(40,30,22,0.95)', 120, 3, 1807, 0.45);
          fuzz(ctx, top.map(([x, y]) => [x, y + 1.4]), () => -0.7, () => 'rgba(150,128,90,0.9)', 60, 2.6, 1808, 0.42);
        }
        const E = H.earShapes[0];
        within(ctx, E, () => {
          shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2], [E[1][0] + 1.4, E[1][1] + 0.4], [E[2][0] + 0.3, E[2][1] + 2.6], [E[3][0] - 1.2, E[3][1] + 0.6]], 'rgba(244,232,204,0.88)', null);
          stroke(ctx, [E[1], E[2], E[3]], 'rgba(50,38,26,0.7)', 1.1);
        });
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], edge, 0.45);
        muzzleMarks(ctx, H, { size: 1.25, mouth: 'rgba(30,22,16,0.85)' });
        mEye(ctx, ...H.L(4, 2.4), 1.5, { iris: '#4a3018', pr: 0.58, ring: 'rgba(20,14,10,0.9)', lid: 'rgba(60,46,30,0.6)' });
        disc(ctx, ...H.L(4.5, 2.9), 0.4, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(15.6, -2.2);
        whiskers(ctx, wx, wy, [[-6.4, 0.6, 0.2], [-6, 2.4, 0]], 'rgba(40,30,20,0.5)', 0.24);
      },
    });
  },
};

// ---------- サル・テナガザルの なかま ----------

// フクロテナガザル（オス・真横・左むき・えだに かた手で ぶらさがって なく）: いちばん 大きい テナガザル。ぜんしんが まっくろな 長い 毛
// （シロテテナガザルの ような 白い 手・かおの 白い わは ない）。あごの 下の のどの ふくろを ふうせんの ように ふくらませる（はいいろがかった ピンクの はだ）。
// からだより ずっと 長い うで、しっぽは ない。かおは くろい はだで、おだやかな 目
// 資料の 数字（まとめ役の しらべ・図鑑）: からだ 70〜90cm、うでを ひろげると 1.5m、ふくろは あたまと 同じ くらいの 大きさまで ふくらむ
// もと: シロテテナガザル（animal10.js）の 組み方（ぶらさがる うで・前下へ のばす うで・ひざを まげた あし）。どう・うで・あしを 太く、毛を 長く
// この 絵: あたま〜しり 41、ぶらさがる うで 36（かた〜て首）、ふくろの 直径 12（あたま 12）
const SIAMANG = (() => {
  const up = [[3.4, -12, 5], [2.4, -31, 3.9], [0, -47, 3.3]];
  const free = [[2, -6, 4.6], [-9, 8, 3.7], [-19, 20, 3.1]];
  const leg = [[7, 15, 5.4], [-3.4, 17, 4.2], [-2, 26, 3.3]];
  return {
    up, free, leg,
    body: [
      { e: [4.6, -3, 8.4, 11.4, 0.04] }, // むね（シロテテナガザルより はばが ある）
      { e: [6, 10.6, 7.4, 8.4], k: 6 }, // はら・こし
      { e: [-3.6, -15.4, 6.2, 5.8], k: 3 }, // あたま
      { e: [-9, -13.4, 1.9, 1.7], k: 1.2 }, // 口もと
      { e: [-5, -8.4, 4.2, 4.2], k: 2 }, // のど（ふくろの つけね）
      ...chain(up, 3),
      ...chain(free, 3),
      { p: [[-21, 18.6], [-17, 21], [-17.6, 25.6], [-20.6, 28.6], [-23.6, 27], [-23.4, 22]], k: 1.2 }, // のばした 手（長い ゆびを かるく まげる）
      ...chain(leg, 3),
      { p: [[-5, 25], [0.8, 26], [1.4, 30], [-3, 31.4], [-8, 30.4], [-7, 27.4]], k: 1.4 }, // 足
    ],
    far: [
      ...chain([[9, 14, 4.8], [-1, 15, 3.8], [1.6, 24, 3]], 2),
      { p: [[-0.6, 23], [5, 24], [5.4, 28], [1, 29.2], [-4, 28.4], [-3, 25.4]], k: 1.2 },
    ],
  };
})();
const siamang = {
  group: 'gibbon', level: 2, similar: ['gibbon', 'chimp', 'orangutan'],
  box: [-27, -56, 28, 33],
  draw(ctx) {
    const edge = '#070605';
    branch(ctx, -25, 26, -51, 3, 1801);
    const far = blob(SIAMANG.far, { all: true });
    farLegs(ctx, far, ['#221e1b', '#1a1715', '#12100e'], edge, 8, 30);
    const body = blob(SIAMANG.body);
    const fdir = (x, y) => (y < -18 ? -PI / 2 + 0.06 : x < -6 && y > -2 ? 0.95 : PI / 2 - 0.1);
    coat(ctx, body, {
      stops: ['#4c4640', '#2e2a26', '#1c1917', '#0e0c0b'],
      light: [0.4, 0.3],
      pattern: () => {
        glow(ctx, 5, -4, 9, 9, '150,142,132', 0.28);
        legShade(ctx, SIAMANG.up, 'rgba(0,0,0,0.28)', 'rgba(170,162,150,0.2)');
        legShade(ctx, SIAMANG.free, 'rgba(0,0,0,0.28)', 'rgba(170,162,150,0.18)');
        legShade(ctx, SIAMANG.leg, 'rgba(0,0,0,0.28)', 'rgba(170,162,150,0.16)');
        // 手のひら・足の うらは 毛の ない くろい はだ（すこし はいいろ）
        shape(ctx, ell(-20.6, 24, 2.6, 4, 14, 0.3), 'rgba(70,64,60,0.8)', null);
        shape(ctx, [[-5, 26.4], [0.8, 27.2], [1.6, 30.4], [-3, 32], [-8.4, 31], [-7.4, 28]], 'rgba(70,64,60,0.8)', null);
      },
      furs: [
        { n: 380, len: 3, dir: fdir, color: 'rgba(170,162,150,0.22)', seed: 1802, w: 0.28 },
        { n: 300, len: 3, dir: fdir, color: 'rgba(0,0,0,0.34)', seed: 1803, w: 0.3 },
      ],
      vol: { dark: 0.16, wide: 2.4, light: 0.04 },
      edge,
    });
    // かお: 毛の ない くろい はだ（毛より すこし あかるい こげちゃ。白い わは ない）
    within(ctx, body, () => {
      shape(ctx, ell(-6.6, -14.6, 3.4, 3.8, 18), rgrad(ctx, -7.2, -15.4, 4, ['#6e5e58', '#483c38', '#2a2220']), null);
    });
    shape(ctx, body, null, edge, 0.6);
    // 長い 毛（うで・せなか・あたまの うしろ・ももから 下へ たれる。ねもとは りんかくの 内がわ）
    const hair = (pts, a, n, seed, len = 3.2) => fuzz(ctx, pts, () => a, () => 'rgba(16,14,12,0.95)', n, len, seed, 0.42);
    hair([[5.4, -43], [6.4, -30], [7.6, -17]], PI / 2 - 0.5, 26, 1804);
    hair([[-2.2, -42], [-1, -30], [-1.2, -21.6]], PI / 2 + 0.5, 18, 1805, 2.6);
    hair([[12, -9], [12.6, 2], [12.6, 12], [11, 19]], PI / 2 - 0.6, 30, 1806);
    hair([[-1, 3], [-8, 12], [-15, 21]], PI / 2 + 0.1, 22, 1807);
    hair([[1.4, -19], [2.4, -15], [2, -11]], PI / 2 - 0.9, 10, 1808, 2.4);
    hair([[4, 21], [-1, 21.4], [-5, 22]], PI / 2, 14, 1809, 2.6);
    // のどの ふくろ（ふうせんの ように まるく ふくらむ。あごの すぐ 下。はいいろがかった ピンクの はだ）
    const sac = ell(-9.8, -5.5, 6, 6.1, 22);
    shape(ctx, sac, rgrad(ctx, -11.4, -7.4, 8, ['#f0d2cc', '#d2a6a4', '#a67c7e', '#86626a']), 'rgba(40,24,24,0.9)', 0.5);
    within(ctx, sac, () => {
      glow(ctx, -11.8, -7.8, 3, 2.6, '255,244,240', 0.7);
      // ふくろの つけね（あごの 下）は 毛の かげ
      ctx.fillStyle = vgrad(ctx, -11.6, -9, ['rgba(20,16,14,0.6)', 'rgba(20,16,14,0)']);
      ctx.fillRect(-16, -12, 14, 3.4);
    });
    // えだを にぎる くろい 手（ゆびを えだの 上に かける）
    const hand = [[-3.8, -46.4], [-5, -50.6], [-3.8, -54], [0.6, -54.8], [4.2, -53.4], [3.8, -49.6], [2.2, -46.2]];
    shape(ctx, hand, rgrad(ctx, 0, -50.6, 5.4, ['#4a4440', '#2c2824', '#161412']), edge, 0.45);
    for (const x of [-2.2, 0, 2.2]) stroke(ctx, [[x, -54], [x + 0.3, -51.2]], 'rgba(130,122,112,0.6)', 0.34);
    // のばした 手の ゆびの さかいめ
    for (const [x, dx] of [[-21.8, -0.5], [-20.2, -0.2], [-18.8, 0.2]]) stroke(ctx, [[x, 24.4], [x + dx, 27.4]], 'rgba(130,122,112,0.5)', 0.3);
    // 目（おだやか）・はな・口（とじて まっすぐ）
    mEye(ctx, -7.4, -15.6, 1, { iris: '#6a4424', pupil: 'round', pr: 0.55, ring: 'rgba(0,0,0,0.9)' });
    disc(ctx, -7.75, -15.95, 0.26, 'rgba(255,255,255,0.85)');
    disc(ctx, -9.8, -13.7, 0.36, '#000');
    stroke(ctx, [[-10, -12.3], [-8.4, -12.05], [-6.8, -12.3]], 'rgba(0,0,0,0.85)', 0.36);
    // みみ（小さい。毛に なかば かくれる）
    shape(ctx, ell(-0.8, -14.6, 1.1, 1.6, 10), '#3a322e', 'rgba(0,0,0,0.4)', 0.25);
  },
};

// ジェフロイクモザル（オス・真横・左むき・しっぽと かた手で えだに ぶらさがる）: からだより 長い しっぽを えだに まきつけて つかむ（5本めの 手）。
// クモの ように ほそく 長い 手あし、小さな あたま、ぽっこりした おなか。きんいろがかった ちゃいろの からだに、手・足・ひじ・ひざから 先と あたまの てっぺんが くろい。
// 目の まわりと 口の まわりは 毛の ない 白っぽい はだ。手に おやゆびが ない（4本の ゆびを かぎの ように かける）
// 資料の 数字（まとめ役の しらべ）: からだ 40〜60cm、しっぽ 50〜90cm（からだより 長い）
// もと: シロテテナガザル（animal10.js）の ぶらさがる 組み方と、コモンリスザル（animal13.js）の かお・しっぽの 作り方
// この 絵: あたま〜しり 38、しっぽ 62（えだに まく ぶん こみ）、うで 34、あし 34、あたま 10
const SPIDERM = (() => {
  const up = [[1, -14, 2.9], [-2, -31, 2.2], [-6, -45, 1.9]]; // えだを つかむ うで
  const free = [[-6, -11, 2.9], [-17, -2, 2.2], [-22, 11, 1.9]]; // たらした うで
  const leg = [[8, 5, 3.8], [-3, 14, 2.6], [-1, 28, 2.1]]; // たらした あし（ひざを 前へ）
  const farLeg = [[11, 6, 3.4], [5.6, 18, 2.4], [11, 30, 1.9]];
  const hand = [[-23.6, 10], [-20.4, 11.2], [-20, 15], [-21, 19], [-23.6, 19.6], [-24.8, 15]];
  const foot = [[-2.8, 27], [0.9, 28.4], [0.8, 32], [-2.2, 35], [-5.6, 34], [-4.8, 30]];
  const farFoot = [[9.4, 29], [12.9, 30.4], [13.4, 34], [11.2, 36.6], [8, 35.4], [8.2, 31.6]];
  return {
    up, free, leg, farLeg, hand, foot, farFoot,
    body: [
      { e: [-3, -9, 7, 8.6, -0.3] }, // むね
      { e: [3, 1.6, 9.4, 9], k: 6 }, // ぽっこりした おなか・こし
      ...chain([[-6, -15, 4.4], [-8.4, -18.4, 4]], 3), // くび
      { e: [-10, -21.6, 5.3, 5.1], k: 2.5 }, // あたま（小さい）
      { e: [-14.5, -19.6, 2.2, 2], k: 1.4 }, // 口もと
      ...chain(up, 3),
      ...chain(free, 3),
      { p: hand, k: 1 },
      ...chain(leg, 3),
      { p: foot, k: 1 },
    ],
    far: [...chain(farLeg, 2), { p: farFoot, k: 1 }],
    // しっぽ: こしから 上へ のびて えだの 手前を こえ（A）、えだの うしろを 下りて 先が 下から まわる（B）
    tailA: [[10, 0], [17, -4], [21, -14], [21, -28], [18.4, -40], [15.4, -47], [14.4, -51.6], [16.6, -53.2]],
    tailWA: [3.3, 3.1, 2.9, 2.7, 2.5, 2.3, 2.1, 2],
    tailB: [[16.2, -53.2], [19.6, -51.2], [20.4, -47], [18, -44], [15.4, -45]],
    tailWB: [2, 1.9, 1.8, 1.6, 1.2],
  };
})();
const spiderMonkey = {
  group: 'monkey', level: 2, similar: ['gibbon', 'squirrelMonkey', 'monkey'],
  box: [-30, -56, 30, 38],
  draw(ctx) {
    const edge = '#2a1c10';
    const B = SPIDERM;
    const tailStops = ['#c8965a', '#a87840', '#86602e'];
    const tailFur = { n: 110, len: 1.8, color: 'rgba(80,50,20,0.28)', light: 'rgba(255,232,190,0.26)' };
    // しっぽの 先（えだの うしろ）→ えだ → むこうがわの あし → しっぽ（えだの 手前を こえる）
    smoothTail(ctx, B.tailB, B.tailWB, { stops: ['#6a4c2a', '#4a3620', '#2e2218'], edge, seed: 1811 });
    branch(ctx, -28, 28, -48, 2.8, 1812);
    const far = blob(B.far, { all: true });
    farLegs(ctx, far, ['#8a6634', '#3a2c20', '#1c1612'], edge, 6, 30);
    smoothTail(ctx, B.tailA, B.tailWA, { stops: tailStops, edge, tip: [0.8, 'rgba(60,44,30,0.9)'], fur: tailFur, seed: 1813 });
    const body = blob(B.body);
    const fdir = (x, y) => (y < -24 ? -PI / 2 : x < -8 && y > -8 ? PI / 2 + 0.5 : PI / 2 - 0.15);
    const black = (J, extra, y0, y1) => shape(ctx, blob(extra ? [...chain(J, 3), { p: extra, k: 1 }] : chain(J, 3)), vgrad(ctx, y0, y1, ['rgba(26,20,16,0)', 'rgba(26,20,16,0.92)', 'rgba(20,16,12,0.96)']), null);
    coat(ctx, body, {
      stops: ['#e8be82', '#d0a062', '#b08246', '#8c6630'],
      light: [0.35, 0.3],
      pattern: () => {
        // おなか・むねは うすい きいろ
        glow(ctx, -1, -2, 8, 10, '255,236,196', 0.5);
        // ひじ・ひざから 先と 手・足は くろい
        shape(ctx, blob(chain(B.up.slice(1), 3)), vgrad(ctx, -28, -40, ['rgba(26,20,16,0)', 'rgba(26,20,16,0.92)']), null);
        black(B.free.slice(1), B.hand, -4, 6);
        black(B.leg.slice(1), B.foot, 12, 22);
        // あたまの てっぺんは くろい（ぼうし）
        shape(ctx, ell(-8.6, -25, 5.8, 3.2, 16, 0.25), 'rgba(30,22,16,0.88)', null);
        legShade(ctx, B.leg, 'rgba(60,36,12,0.22)', 'rgba(255,240,200,0.2)');
        legShade(ctx, B.free, 'rgba(60,36,12,0.22)', 'rgba(255,240,200,0.2)');
      },
      furs: [
        { n: 300, len: 2, dir: fdir, color: 'rgba(255,238,200,0.3)', seed: 1814, w: 0.26 },
        { n: 240, len: 2, dir: fdir, color: 'rgba(70,44,16,0.26)', seed: 1815, w: 0.26 },
      ],
      vol: { dark: 0.14, wide: 2.2, light: 0.05 },
      edge,
    });
    // かお: こい はだの 上に、目の まわりと 口の まわりの 白っぽい はだ（毛の あとで ぬる）
    within(ctx, body, () => {
      shape(ctx, ell(-11.8, -21.2, 3.9, 4, 18), rgrad(ctx, -12.4, -21.8, 4.4, ['#5a4636', '#40302a', '#2a201c']), null);
      shape(ctx, ell(-12.3, -22.2, 2.3, 2, 14, -0.1), '#f0dcc8', null);
      shape(ctx, ell(-14.5, -19.5, 2.5, 2.1, 14), rgrad(ctx, -14.8, -20, 2.8, ['#f6e6d4', '#e8d2bc', '#d4b8a0']), null);
    });
    shape(ctx, body, null, edge, 0.55);
    // 小さな みみ
    shape(ctx, ell(-6.4, -21.4, 1.1, 1.6, 10), '#3a2c22', 'rgba(20,14,10,0.5)', 0.25);
    // 目（おだやか）・はな・口（とじる）
    mEye(ctx, -12.5, -22.2, 1.15, { iris: '#4a2c14', pupil: 'round', pr: 0.6, ring: 'rgba(20,14,8,0.95)' });
    disc(ctx, -12.9, -22.6, 0.3, 'rgba(255,255,255,0.9)');
    disc(ctx, -16, -20.1, 0.28, '#2a1c14');
    stroke(ctx, [[-16.2, -18.5], [-14.6, -18.2], [-13, -18.5]], 'rgba(40,26,18,0.85)', 0.32);
    // えだに かける 手（おやゆびが ない。4本の ゆびを かぎの ように かける）
    const hook = [[-7.8, -44.4], [-9.2, -48.4], [-8.2, -51.6], [-4.6, -52.2], [-2.2, -50.8], [-2.6, -47.6], [-4.2, -44.4]];
    shape(ctx, hook, rgrad(ctx, -5.4, -49, 4.6, ['#3e342c', '#241c18', '#141010']), edge, 0.42);
    for (const x of [-7, -5.4, -3.8]) stroke(ctx, [[x, -51.6], [x + 0.2, -49.2]], 'rgba(150,136,120,0.6)', 0.3);
    // たらした 手・足の ゆびの さかいめ（4本）
    for (const [x, dx] of [[-23.4, -0.3], [-22.4, 0], [-21.4, 0.2]]) stroke(ctx, [[x, 15.6], [x + dx, 19]], 'rgba(150,136,120,0.55)', 0.28);
    for (const [x, dx] of [[-3.8, -0.4], [-2.4, 0], [-1, 0.3]]) stroke(ctx, [[x, 31], [x + dx, 34]], 'rgba(150,136,120,0.5)', 0.28);
  },
};

export const SPECIES = {
  ocelot,
  tibetanFox,
  coyote,
  bushDog,
  smallClawedOtter,
  japaneseWeasel,
  bandedMongoose,
  aardwolf,
  siamang,
  spiderMonkey,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  ocelot: [[10, -8], [-33, -18], [-58, -27], [86, 22]],
  tibetanFox: [[-43, -13], [-50.4, -19.5], [0, -12], [62, 8]],
  coyote: [[10, -18], [-55, -50], [-76, -27], [52, 20]],
  bushDog: [[0, 14], [-50.3, -19.5], [48, 5], [-48, -10]],
  smallClawedOtter: [[-34, 28], [-36, 8], [-48, -4], [34, 6]],
  japaneseWeasel: [[-4, 2], [10, -2], [-50, -7], [46, 4]],
  bandedMongoose: [[12, -2], [-56, 2], [66, 19], [-30, 28]],
  aardwolf: [[2, -6], [-20, -24], [-50, -36], [-10, 20]],
  siamang: [[-10, -5.5], [7, 4], [2.4, -31], [11, 16]],
  spiderMonkey: [[18.6, -51], [-2.4, 21], [-22.4, 15], [-13.6, -20.8]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
