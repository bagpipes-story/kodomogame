// catalog/animal8.js — どうぶつの ずかん画 その7: ネコ・イヌ・クマの なかま 10種（v0.21.8。30種を 足して 90種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal10.js を 1つに まとめる。
// きまり（v0.21.0〜v0.21.7 で 決まった こと）:
// - 見分けポイント（i18n/zukan/animal.js の marks）を 先に 決めて その とおりに 描く。オスと メスで ちがう 種類は オス
// - からだは blob（部品を なめらかに とけあわせた 1本の りんかく）。あしは ほねの 長さと 角度（bones）で 組み、実物の 比率に する
// - 四つあしは 4本を そろえて つっ立たせない（歩く すがた）。せなかを 水平な 板に しない。あたまを 大きく しすぎない
// - 強い けものは 強そうに（太い まえあし・大きな 足・あつい むね・するどい 目）。口は とじる（こわく しない）
// - 毛の ふさは からだの ふちに つける（ふちから はなれて 浮かない ように。根もとは ふちの すこし 内がわ）
// 作り方は animal5.js と 同じ（head・quad・paint）。部品は ファイルごとに 持つ（書きかけの ファイルに 引きずられない ため）

import {
  PI, ell, shape, stroke, disc, within,
  vgrad, lgrad, rgrad, seeded, bbox, resample,
  volume, snake, furFlow, mEye, blob, chain, bones,
} from '../draw.js';
import { coat, fuzz, lock, band, whiskers, legShade, legBands, farLegs, edgeOf, ground } from './animal2.js';

// ---------- 部品（この ファイルだけ） ----------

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

// 四つあしの からだを 組む。S = { G, trunk: [だえん…], neck: [[x, y, r]…], head, nF, fF, nH, fH: 関節の 列, paw: [長さ, 太さ], pawH, tail: 関節の 列（blob に 入れる）, kLeg }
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
    ],
    far: [...chain(S.fF, 3), paw(S.fF, S.paw), ...chain(S.fH, 3), paw(S.fH, pawH)],
  };
}

// 四つあしを ぬる: かげ → うしろの もの（behind）→ むこうの みみ・あし → からだ（coat）→ ゆびの すじ → かお（face）
function paint(ctx, Q, { edge, stops, light = [0.3, 0.14], farStops, farEar, behind, pattern, furs, vol, face, shade = 'rgba(60,40,24,0.15)', toes = 'rgba(60,40,24,0.6)', claws = null, shadeLight = 'rgba(255,240,220,0.16)', bulge = 'rgba(255,240,214,0.2)', shadow = null, farPattern = null, farFur = null }) {
  const { G } = Q;
  const body = blob(Q.body);
  const far = blob(Q.far, { all: true });
  const [x0, , x1] = bbox(body);
  const sh = shadow ?? [(x0 + x1) / 2, (x1 - x0) * 0.42];
  ground(ctx, sh[0], G + 0.6, sh[1]);
  behind?.(ctx, body);
  if (farEar) Q.head.earShapes.forEach((E) => shape(ctx, E.map(([x, y]) => [x + farEar.dx, y + (farEar.dy ?? 0)]), farEar.color, edge, 0.45));
  farLegs(ctx, far, farStops, edge, -8, G);
  // むこうの あしにも もようと 毛なみ（のっぺりした 板に 見えない ように）
  if (farPattern || farFur) {
    for (const lg of far) {
      within(ctx, lg, () => {
        farPattern?.(ctx, lg);
        if (farFur) furFlow(ctx, lg, farFur.n ?? 60, farFur.len ?? 1.6, PI / 2, farFur.color, farFur.seed ?? 1, 0.28);
      });
    }
  }
  toeLines(ctx, [[Q.fF, Q.paw], [Q.fH, Q.pawH ?? Q.paw]], G, toes, null);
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
  toeLines(ctx, [[Q.nF, Q.paw], [Q.nH, Q.pawH ?? Q.paw]], G, toes, claws);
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

// まだら（ふぞろいな まるい 点）を からだの 中に ちらす。keep(x, y) が true の 場所だけ。draw(x, y, r, rnd) で 1つ 描く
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
      shape(ctx, [...T.up.slice(i0, i1 + 1), ...T.down.slice(i0, i1 + 1).reverse()].map(([x, y], k, arr) => {
        const c = T.c[Math.min(n - 1, k <= i1 - i0 ? i0 + k : i1 - (k - (i1 - i0) - 1))];
        return [c[0] + (x - c[0]) * 1.4, c[1] + (y - c[1]) * 1.4];
      }), ring, null);
    }
    furFlow(ctx, T.outline, 260, len, (x, y) => along(Math.round(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1) * (n - 1))) , dark, seed, 0.35);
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


// りんかくの 前（左）の ふち: 高さ ys ごとに、x0 より 右（x < 0 の 前半分）で いちばん 左の 点（むねの 前の もようを ふちに そわせる ため）
function frontEdge(poly, ys, x0 = -Infinity) {
  return ys.map((y) => {
    let best = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      if ((ay - y) * (by - y) > 0 || ay === by) continue;
      const x = ax + ((bx - ax) * (y - ay)) / (by - ay);
      if (x > x0 && x < 0) best = Math.min(best, x); // （右半分の ふちは ひろわない）
    }
    return [best, y];
  }).filter(([x]) => Number.isFinite(x));
}

// ---------- v0.21.8 作りなおし: 資料の 数字から からだを 組む 部品 ----------
// （開発者の 指摘「脚の 太さや 関節、体の 太さなど 資料を 参照しつつ 改善」。前の 絵は 箱の 下に 同じ 太さの つつを さげた ように 見えた）
// frame: かたの 高さ sh・どうの 長さ L（むねの 前〜しり）・むねの ふかさ chest・こしの くびれ waist から、どうの だえんと あしの つけねを 作る。
// - むねは ふかく、こしは くびれる（loin の だえんは せなかの 線に そろえて 上に よせる）
// - 上の うで（かたの ほね＋上わん）と ももは どうの りんかくの 一部: つけねの 玉を 大きく して どうに とけこませ、
//   ひじ・ひざは おなかの 線の 高さに おく（そこから 下だけが「あし」に 見える）
function frame({ G, sh, L, cx, chest, waist, hipK = 1, hipD = chest * 0.86 }) {
  const yw = G - sh;
  const yh = G - sh * hipK;
  const hx = cx + L * 0.58;
  return {
    yw, yh, hx,
    trunk: [[cx, yw + chest / 2, L * 0.21, chest / 2], [(cx + hx) / 2, (yw + yh) / 2 + waist / 2 + 0.6, L * 0.36, waist / 2], [hx, yh + hipD / 2, L * 0.19, hipD / 2], [cx + 1, yw + 3.2, L * 0.13, 3.4]],
    // かたの 関節は むねの 前より、こしの 関節は しりの うしろより（足を おく はばを かた〜こしの 長さに する。
    // まんなかに よせると 4本の 足が おなかの 下に あつまり、たおれそうな「A」の 形に 見える）
    sR: [cx - L * 0.09, yw + chest * 0.5, chest * 0.36],
    hR: [hx + L * 0.09, yh + hipD * 0.5, hipD * 0.42],
    elbowY: yw + chest - 1,
    kneeY: yh + hipD,
  };
}
// まえあし: かた → ひじ（おなかの 線）→ 手くび → ゆびの つけね。ang = [上わん（＋で うしろへ）, 前わん, 足の むき]。前わんは 手くびへ ほそく なる
const fore = (root, G, elbowY, ang, rr, dx = 0) => {
  const r0 = [root[0] + dx, root[1], root[2] * (dx ? 0.94 : 1)];
  const u = (elbowY - r0[1]) / Math.cos((ang[0] * PI) / 180);
  const rest = G - elbowY;
  // さいごの ほね（手くび〜ゆびの つけね）は、じめんまでの のこりより 1わりだけ 長く（長すぎると ねて しまう）
  const f = rest * 0.72;
  const last = Math.max(1.5, rest - f * Math.cos((ang[1] * PI) / 180) - rr[2]) * 1.1;
  return bones(r0, [[u, ang[0], rr[0]], [f, ang[1], rr[1]], [last, ang[2], rr[2]]], G);
};
// うしろあし（Z の 形）: こし → ひざ（前へ。おなかの 線）→ かかと（うしろへ。じめんから 高い）→ ゆびの つけね。かかとから 下は ほそい
const hind = (root, G, kneeY, ang, rr, dx = 0, heel = 0.46) => {
  const r0 = [root[0] + dx, root[1], root[2] * (dx ? 0.94 : 1)];
  const u = (kneeY - r0[1]) / Math.cos((ang[0] * PI) / 180);
  const rest = G - kneeY;
  return bones(r0, [[u, ang[0], rr[0]], [(rest * (1 - heel)) / Math.cos((ang[1] * PI) / 180), ang[1], rr[1]], [Math.max(1.5, rest * heel - rr[2]) * 1.08, ang[2], rr[2]]], G);
};

// ジャガー（真横・左むき・のっしのっしと あるく）: ヒョウより がっしり（どうが みじかく ふかい、むねが あつい）、太い くびと 大きな あたま
// （ひろい ほお・ふかく 四角い 口先）、とても 太い まえあしと 大きな 足。しっぽは みじかめで たれる。
// もようは 大きな ばらの 花の わ（くろい かけらが 5〜6こ）で、わの 中に くろい 点が 1〜2こ（ヒョウとの いちばんの ちがい）。
// あたま・あし・おなかは べたの 点。おなか・のど・あごは 白
// 資料の 数字（サンディエゴ動物園の ファクトシート・WorldAtlas・UF/IFAS など）: あたまと からだ 112〜185cm、かたの 高さ 63〜76cm、しっぽ 45〜75cm
// （大型ネコで いちばん みじかい）。体重の わりに あしが いちばん みじかく、あたまが とくに 大きい
// → かたの 高さ ÷ あたまと からだ ≒ 0.45。この 絵: かたの 高さ 58、どう（むね〜しり）88、むねの ふかさ 31（高さの 5わり強）、しっぽ 46
// v0.21.10 作りなおし（開発者の 指摘「ジャガーと ユキヒョウは フォルムが どう考えても おかしい。なんで そんなに ずんぐりむっくり」）:
// 前の 絵は くびが むねと 同じ 太さで、あたま〜おしりが 同じ 太さの つつ、あしは 太い 柱だった。
// OK の ヒョウ（animal5.js）と 同じ 組み方に もどし（むね・こしの だえん＋くびれた どう、あたまへ ほそく なる くび、歩く あしの 角度）、
// ジャガーらしさは 数字で 出す: むねを ふかく、あたまと 口先を 大きく ひろく、あしを ヒョウの 1わり 太く、しっぽを みじかく
const JAGUAR = (() => {
  // v0.21.11（開発者の 指摘「パッと見て ジャガーと ヒョウの 違いが わからん」）: ヒョウと ならべて ひと目で わかる ように、
  // ① あたまを ヒョウの 1.2倍（ひろい ひたい・ふかく 四角い 口先・がっしりした あご）、② どうを 1.5 ひくく して あしを すこし みじかく、
  // むねを ふかく、まえあしを 太く（ずんぐりの つつには しない: くびは あたまへ ほそく、どうは くびれる）、③ もようは 下の pattern
  const G = 40;
  const H = head({ at: [-66, -14], r: [16.6, 15.6], d: 6, ml: 11, mr: [12.6, 10], drop: 3.4, ears: [{ kind: 'round', a: -5.6, b: 14, rx: 3.6, ry: 3.4 }] });
  return quad({
    G, head: H,
    trunk: [[-29, -5, 19.6, 21.6], [4, -8.6, 32, 13.6], [37, -6, 16, 17.4], [-28, -21, 14, 7], [35, -18, 12, 5.6]],
    neck: [[-34, -11, 17.2], [-48, -13, 16], [-59, -14, 15]],
    nF: foreLeg([-34, 0, 15.6], G, [14, -24, -1], [12.4, 8, 6]),
    fF: foreLeg([-27, 0, 14.6], G, [30, 14, 1], [11.8, 7.6, 5.6]),
    nH: hindLeg([38, -4, 17], G, [-8, 50, 1], [11.6, 6.4, 5.2]),
    fH: hindLeg([31, -4, 16], G, [-40, 36, -1], [11, 6, 4.8]),
    paw: [13.4, 5.8], pawH: [12.2, 5.4],
    tail: [[50, -10, 5], [61, -4, 4.6], [68, 7, 4.3], [71, 18, 4], [74, 25, 3.8], [79, 26, 3.6]],
  });
})();
const jaguar = {
  group: 'cat', level: 2, similar: ['leopard', 'cheetah', 'tiger'],
  box: [-94, -40, 84, 46],
  draw(ctx) {
    const edge = '#4a2a0c';
    const H = JAGUAR.head;
    const black = 'rgba(24,14,6,0.93)';
    paint(ctx, JAGUAR, {
      edge,
      stops: ['#f4c878', '#e09a38', '#c67a1e', '#9a5a14'],
      farStops: ['#a87026', '#bc843c', '#cc984e'],
      // むこうの あしも 足の 先まで 点（ジャガーは あしにも 点が ある）
      farPattern: (c, lg) => scatter(lg, 4.4, 825, () => 0.8, (x, y, v, r) => shape(ctx, ell(x, y, (1 + r() * 0.5) * v, (0.9 + r() * 0.4) * v, 8, r() * 3), 'rgba(24,14,6,0.8)', null)),
      farFur: { n: 60, color: 'rgba(110,64,16,0.25)', seed: 826 },
      farEar: { dx: 3.6, dy: 0.5, color: '#4a2e14' },
      shade: 'rgba(70,40,10,0.18)',
      pattern: (c, body) => {
        ctx.fillStyle = vgrad(ctx, -32, -4, ['rgba(150,76,10,0.36)', 'rgba(150,76,10,0)']);
        ctx.fillRect(-110, -40, 200, 36);
        ctx.fillStyle = vgrad(ctx, -2, 16, ['rgba(252,244,224,0)', 'rgba(252,244,224,0.82)', 'rgba(252,244,224,0)']);
        ctx.fillRect(-110, -2, 200, 18);
        shape(ctx, [[-62, -4], [-52, -2], [-46, 4], [-43, 13], [-49, 8], [-55, 2], [-62, -1]], 'rgba(252,244,226,0.8)', null);
        // 大きな ばらの 花の わ（ヒョウより 大きく、かずは すくない）。わの 中は こい 色で、くろい 点が 1〜2こ
        // v0.21.11: わは ヒョウ（半径 2〜2.5）の 2倍 いじょう（半径 5〜6）で 数は 半分。ふちは 太い くろの かけらが 7〜8こ、
        // 中は こい オレンジで、くろい 点が 2〜3こ（ヒョウの わの 中には 点が ない。ここが 図鑑の いちばんの 見分け方）
        scatter(body, 14.6, 821, (x, y) => (x > -46 && x < 50 && y < 6 ? (y < -10 ? 1.08 : 0.92) : 0), (x, y, v, r) => {
          const rr = (5 + r() * 1.1) * v;
          const ry = rr * (0.78 + r() * 0.12);
          shape(ctx, ell(x, y, rr * 0.9, ry * 0.9, 14, r() * 0.6), 'rgba(176,90,14,0.62)', null);
          const n = 7 + Math.floor(r() * 2);
          const a0 = r() * 6;
          for (let k = 0; k < n; k++) {
            if (r() < 0.08) continue;
            const a = a0 + (k / n) * PI * 2 + (r() - 0.5) * 0.25;
            shape(ctx, ell(x + Math.cos(a) * rr, y + Math.sin(a) * ry, (1.9 + r() * 0.6) * v, (1.05 + r() * 0.3) * v, 10, a + PI / 2), black, null);
          }
          const m = 2 + Math.floor(r() * 2);
          for (let k = 0; k < m; k++) disc(ctx, x + (r() - 0.5) * rr * 0.8, y + (r() - 0.5) * ry * 0.7, (0.8 + r() * 0.35) * v, black);
        });
        // べたの 点（あたま・くび・あし・おなか・しっぽ）
        scatter(body, 4.8, 822, (x, y) => (x <= -46 || x >= 50 || y >= 6 ? (x < -68 ? 0.5 : 0.9) : 0), (x, y, v, r) => shape(ctx, ell(x, y, (1 + r() * 0.5) * v, (0.9 + r() * 0.4) * v, 8, r() * 3), black, null));
        legBands(ctx, JAGUAR.tail, [0.72, 0.86], black, 3);
        // かお: 口の まわり・あごは 白
        shape(ctx, [H.L(22, -1.6), H.L(13, -1.2), H.L(6, -4.4), H.L(-2, -12.4), H.L(5, -14.4), H.L(14, -11.6), H.L(22, -7.4)], 'rgba(252,246,232,0.94)', null);
        shape(ctx, ell(...H.L(4.6, 7.4), 3.4, 1.6, 12, -0.3), 'rgba(252,246,232,0.6)', null);
      },
      furs: [
        { n: 520, len: 1.8, dir: flow(6, -60), color: 'rgba(110,64,16,0.22)', seed: 823 },
        { n: 360, len: 1.8, dir: flow(6, -60), color: 'rgba(255,244,214,0.3)', seed: 824 },
      ],
      face: () => {
        shape(ctx, ell(...H.L(-5.2, 12.4), 2.1, 2.2, 10), 'rgba(250,232,196,0.7)', null);
        stroke(ctx, [H.L(-8.8, 11.4), H.L(-7.4, 15.2), H.L(-4.4, 16.2)], 'rgba(40,24,10,0.7)', 1);
        muzzleMarks(ctx, H, { nose: '#b87262', size: 0.85, mw: 0.6 });
        fierceEye(ctx, H.L(5.6, 4.6), 2.1, { iris: '#c8a840', brow: '#d0943c', tilt: 0.36 });
        for (const [a, b] of [[19, -2.6], [16.6, -3.2], [14.2, -3.4], [18, -5], [15.6, -5.4]]) disc(ctx, ...H.L(a, b), 0.38, 'rgba(40,24,14,0.75)');
        const [wx, wy] = H.L(17, -4);
        whiskers(ctx, wx, wy, [[-9, -1.6, 0.4], [-10, 1, 0.2], [-9, 3.6, -0.2]], 'rgba(255,255,255,0.92)', 0.3);
      },
    });
  },
};

// ユキヒョウ（真横・左むき・あるく）: しろっぽい はいいろの あつい 毛（ふちが ふかふか）に、くろい わの もよう（中は ぬらない。
// うすい はいいろの まま）。あたま・あしは べたの 点。からだと 同じくらい 長く 太い しっぽ（ひくく たらして 先が 上へ）。
// みじかい 口先と まるい ひたい、小さな まるい みみ、大きな 足（ゆきの 上を あるく）
// 資料の 数字（Snow Leopard Trust・トロント動物園・Animal Diversity Web など）: あたまと からだ 100〜130cm、かたの 高さ 55〜66cm、
// しっぽ 80〜100cm（からだの 8わり。ネコの なかまで いちばん 長い わりあい）。まえあしは みじかく がっしり、うしろあしの ほうが 長い（こしが 高い）。むねが あつい
// → かたの 高さ ÷ あたまと からだ ≒ 0.5。この 絵: かたの 高さ 62、どう 88、むねの ふかさ 31（毛の ぶん ふかめ）、こしは かたより 5% 高い、しっぽ 90
// v0.21.10 作りなおし: ジャガーと 同じく ヒョウの 組み方に もどした。ユキヒョウらしさは 数字で 出す:
// あたまは 小さく まるく 口先 みじかく、うしろあしが 長くて こしが かたより すこし 高い、あしは 毛で 太め・足は とても 大きい、
// どうは 長く ひくい、しっぽは どうと 同じ くらい 長く 太い（behind で 描く）
const SNOWLEO = (() => {
  const G = 38;
  const H = head({ at: [-65, -20], r: [12.2, 11.4], d: 8, ml: 7.4, mr: [8.8, 7.2], drop: 2.4, ears: [{ kind: 'round', a: -4.6, b: 10.6, rx: 2.9, ry: 2.7 }] });
  return quad({
    G, head: H,
    trunk: [[-30, -8, 18.6, 19], [6, -10, 36, 13.4], [42, -11, 15.6, 16.6], [-29, -22, 13, 6], [40, -24, 12, 5.8]],
    neck: [[-35, -14, 15.2], [-50, -16.4, 13.6], [-60, -18, 12.6]],
    nF: foreLeg([-35, -4, 14.4], G, [14, -24, -1], [10.2, 6.6, 5.4]),
    fF: foreLeg([-28, -4, 13.4], G, [30, 14, 1], [9.6, 6.2, 5]),
    nH: hindLeg([43, -8, 16], G, [-8, 50, 1], [10.6, 5.8, 4.8]),
    fH: hindLeg([36, -8, 15], G, [-40, 36, -1], [10, 5.4, 4.4]),
    paw: [13, 5.6], pawH: [12.4, 5.2],
  });
})();
const snowLeopard = {
  group: 'cat', level: 2, similar: ['leopard', 'jaguar', 'lynx'],
  box: [-86, -39, 114, 43],
  draw(ctx) {
    const edge = '#4c4a48';
    const H = SNOWLEO.head;
    const G = SNOWLEO.G;
    const black = 'rgba(34,32,32,0.86)';
    const fdir = flow(8, -50);
    let topE = null;
    let botE = null;
    paint(ctx, SNOWLEO, {
      edge,
      stops: ['#f6f2ea', '#dcd6cc', '#bfb8ac', '#9c958a'],
      farStops: ['#8a847a', '#a8a298', '#bcb6aa'],
      farEar: { dx: 3, dy: 0.4, color: '#5a5650' },
      shade: 'rgba(50,46,40,0.15)',
      behind: () => {
        // ながく 太い しっぽ（ひくく たれて 先が 上へ。ふかふか。先の ほうに くろい わ）
        bushyTail(ctx, [[48, -20], [62, -14], [76, -4], [89, 7], [101, 11], [110, 4]], [7.4, 8.4, 8.6, 8.6, 8.2, 6.6],
          { stops: ['#d6d0c4', '#c8c2b6', '#bab4a8'], ring: 'rgba(40,38,36,0.85)', rings: [[0.46, 0.53], [0.64, 0.71], [0.82, 0.89]], fz: '#b4aea2', seed: 831, len: 3.4 });
      },
      pattern: (c, body) => {
        topE = edgeOf(body, -44, 50, 46, true);
        botE = edgeOf(body, -12, 24, 18, false, 6, -6); // （yMax を 大きく すると あしの とちゅうを ひろって、あしの あいだに 毛が 浮く）
        // せなかは すこし クリーム、おなかは 白
        ctx.fillStyle = vgrad(ctx, -30, -6, ['rgba(214,200,170,0.4)', 'rgba(214,200,170,0)']);
        ctx.fillRect(-110, -36, 220, 30);
        ctx.fillStyle = vgrad(ctx, -2, 14, ['rgba(255,255,252,0)', 'rgba(255,255,252,0.85)', 'rgba(255,255,252,0)']);
        ctx.fillRect(-110, -2, 220, 20);
        // くろい わ（中は ぬらない。ばらの 花より ひらいて とぎれる）
        scatter(body, 9.4, 832, (x, y) => (x > -46 && x < 54 && y < 0 ? (y < -14 ? 1.1 : 0.9) : 0), (x, y, v, r) => {
          const rr = (2.7 + r() * 0.8) * v;
          const n = 5 + Math.floor(r() * 2);
          const a0 = r() * 6;
          for (let k = 0; k < n; k++) {
            if (r() < 0.18) continue;
            const a = a0 + (k / n) * PI * 2;
            shape(ctx, ell(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.9, (1.4 + r() * 0.4) * v, (0.75 + r() * 0.2) * v, 8, a + PI / 2), black, null);
          }
        });
        scatter(body, 4.6, 833, (x, y) => (x <= -46 || x >= 54 || y >= 0 ? (x < -66 ? 0.5 : 0.85) : 0), (x, y, v, r) => shape(ctx, ell(x, y, (0.9 + r() * 0.5) * v, (0.8 + r() * 0.4) * v, 8, r() * 3), black, null));
        shape(ctx, [H.L(18, -1.4), H.L(11, -1), H.L(5, -4), H.L(-2, -11), H.L(5, -12.6), H.L(13, -10), H.L(18, -6)], 'rgba(255,255,252,0.9)', null);
      },
      furs: [
        { n: 640, len: 2.6, dir: fdir, color: 'rgba(70,64,56,0.24)', seed: 834 },
        { n: 520, len: 2.6, dir: fdir, color: 'rgba(255,255,252,0.5)', seed: 835 },
      ],
      face: () => {
        // ふかふかの ふち（せなか・おなか）。根もとは ふちの 内がわ
        if (topE) fuzz(ctx, topE, () => 0.4, () => 'rgba(190,184,172,0.9)', 160, 2.8, 836, 0.45);
        if (botE) fuzz(ctx, botE, () => 1.35, () => 'rgba(236,232,224,0.95)', 120, 3.4, 837, 0.45);
        shape(ctx, ell(...H.L(-4.8, 10.2), 1.6, 1.4, 10), 'rgba(40,38,36,0.75)', null);
        muzzleMarks(ctx, H, { nose: '#b88a80', size: 0.85, mw: 0.55 });
        fierceEye(ctx, H.L(4.4, 3.8), 1.9, { iris: '#9aa88e', brow: '#cfc8bc', tilt: 0.25 });
        for (const [a, b] of [[15, -2.4], [13, -3], [14.6, -4.6]]) disc(ctx, ...H.L(a, b), 0.34, 'rgba(40,36,34,0.7)');
        const [wx, wy] = H.L(14, -3.4);
        whiskers(ctx, wx, wy, [[-9, -1.4, 0.4], [-10, 1, 0.2], [-9, 3.6, -0.2]], 'rgba(255,255,255,0.92)', 0.3);
      },
    });
  },
};

// オオヤマネコ（ヨーロッパオオヤマネコ・真横・左むき・あるく）: みじかい どうに 長い あし（こしは かたより すこしだけ 高い）、
// あしは ヒョウの ように ほっそり して、足だけ 大きく まるい（ゆきの 上を あるく）。あたまは せなかの 高さ。
// みみの 先に くろい ふさげ、あごの 下に たれる ほおの 長い 毛（えりまき）。しっぽは みじかく、こしの うしろから
// うしろ下へ つき出て 先が くろい。はいいろがかった ちゃいろに うすい 点
// v0.21.8 直し: 前の 絵は せなかが まるく あたまが ひくく、あしは だぶだぶの 太い 柱（ズボンの よう）、しっぽは おしりに はった 黒い 玉に 見えた
// 資料の 数字（Wikipedia 英語版・Britannica・wildcatconservation.org など）: からだ 76〜106cm（オス）、かたの 高さ 55〜75cm、しっぽ 11〜25cm。
// あしは 長く 力づよい。うしろあしが まえあしより 長く、からだが 前へ かたむいて 見える。大きな 足は ゆきぐつの はたらき
// → かたの 高さ ÷ からだ ≒ 0.7（ネコの なかまでは とても あしが 長い）。この 絵: かたの 高さ 64、どう 72、むねの ふかさ 28、こしは かたより 6% 高い、しっぽ 14
const LYNX = (() => {
  const G = 42;
  const F = frame({ G, sh: 64, L: 72, cx: -22, chest: 28, waist: 22, hipK: 1.06 });
  const H = head({ at: [-53, -21], r: [9.8, 9.4], d: 4, ml: 6.6, mr: [7, 5.6], drop: 2, ears: [{ kind: 'point', a: -3.6, b: 8, w: 7.2, h: 9.2, lean: 0.6 }] });
  return quad({
    G, head: H, F, kLeg: 4,
    trunk: F.trunk,
    neck: [[-29, -11, 12], [-39, -16, 10.4], [-46, -19, 9.6]],
    nF: fore(F.sR, G, F.elbowY, [10, -8, -1], [6.2, 4.2, 4]),
    fF: fore(F.sR, G, F.elbowY, [10, 6, 1], [5.9, 4, 3.8], 3),
    nH: hind(F.hR, G, F.kneeY, [-14, 34, -1], [6.8, 4, 3.8], 3, 0.46),
    fH: hind(F.hR, G, F.kneeY, [-26, 30, -1], [6.4, 3.8, 3.6], -4, 0.46),
    paw: [10, 4.8], pawH: [9.6, 4.6],
    // みじかい しっぽ（こしの うしろから うしろ下へ。先へ ほそく なる。りんかくの 一部）
    tail: [[F.hx + 12, F.yh + 6, 4.4], [F.hx + 18, F.yh + 9, 3.8], [F.hx + 22, F.yh + 13, 3.2], [F.hx + 24.4, F.yh + 16.4, 2.4]],
  });
})();
const lynx = {
  group: 'cat', level: 3, similar: ['serval', 'cat', 'snowLeopard'],
  box: [-73, -43, 49, 46],
  draw(ctx) {
    const edge = '#4a3828';
    const H = LYNX.head;
    const fdir = flow(6, -46);
    let topE = null;
    const spot = (x, y, v, r) => shape(ctx, ell(x, y, (0.8 + r() * 0.4) * v, (0.7 + r() * 0.3) * v, 8, r() * 3), `rgba(70,46,26,${0.26 + v * 0.3})`, null);
    paint(ctx, LYNX, {
      edge,
      stops: ['#e8d6b8', '#c8a882', '#a88660', '#846648'],
      farStops: ['#8a6e52', '#9c8062', '#ac9070'],
      farEar: { dx: 3, dy: 0.4, color: '#4a3a2c' },
      shade: 'rgba(60,44,28,0.16)',
      farPattern: (c, lg) => scatter(lg, 3.6, 846, () => 0.6, spot),
      farFur: { n: 50, color: 'rgba(60,44,28,0.25)', seed: 847 },
      pattern: (c, body) => {
        topE = edgeOf(body, -34, 38, 36, true);
        ctx.fillStyle = vgrad(ctx, -2, 12, ['rgba(250,244,232,0)', 'rgba(250,244,232,0.75)', 'rgba(250,244,232,0)']);
        ctx.fillRect(-90, -2, 180, 14);
        // うすい 点（わき・あしは はっきり、せなかは ぼんやり）
        scatter(body, 4.2, 841, (x, y) => (x > -40 && x < 44 ? (y < -14 ? 0.45 : 0.8) : 0), spot);
        // しっぽの 先は くろ（しっぽの 先の ところだけ。りんかくの 中を ぬる）
        shape(ctx, ell(LYNX.F.hx + 25, LYNX.F.yh + 15.8, 4.4, 4.6, 12), 'rgba(30,22,16,0.92)', null); // （からだの 中だけに ぬられるので、しっぽの 先の 形に なる）
        shape(ctx, [H.L(14, -1.4), H.L(8, -1), H.L(3, -4), H.L(-3, -9), H.L(4, -10.4), H.L(10, -8), H.L(14, -5)], 'rgba(252,246,234,0.92)', null);
        stroke(ctx, [H.L(5, 1.6), H.L(1, 0), H.L(-4, -3)], 'rgba(60,40,24,0.55)', 0.7);
      },
      furs: [
        { n: 480, len: 2.2, dir: fdir, color: 'rgba(70,50,30,0.24)', seed: 842 },
        { n: 380, len: 2.2, dir: fdir, color: 'rgba(255,246,228,0.34)', seed: 843 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.45, () => 'rgba(130,104,78,0.8)', 100, 2.2, 844, 0.4);
        // ほおの 長い 毛（えりまき）: 根もとは あごの 下の ふちの すこし 内がわ。先は りんかくの 外へ たれる
        fuzz(ctx, [H.L(2, -8.4), H.L(-2, -9.4), H.L(-6, -9.2), H.L(-9.4, -6.8)], (i) => 1.85 + i * 0.04, (t) => (t < 0.8 ? 'rgba(244,236,222,0.95)' : 'rgba(200,184,160,0.85)'), 110, 4.4, 845, 0.5);
        // みみ: うらは くろ、先に くろい ふさげ（上へ まっすぐ）
        const E = H.earShapes[0];
        shape(ctx, [E[1], E[2], E[3], [(E[3][0] + E[4][0]) / 2, (E[3][1] + E[4][1]) / 2], [(E[0][0] + E[1][0]) / 2, (E[0][1] + E[1][1]) / 2]], 'rgba(40,30,22,0.75)', null);
        const [tx, ty] = E[2];
        shape(ctx, [[tx - 1, ty + 1], [tx - 0.5, ty - 2], [tx - 0.2, ty - 4.4], [tx + 0.3, ty - 4.2], [tx + 0.8, ty - 1.6], [tx + 1, ty + 1]], '#1e1610', null);
        muzzleMarks(ctx, H, { nose: '#a8645a', size: 0.85, mw: 0.5 });
        fierceEye(ctx, H.L(3.6, 3.2), 1.8, { iris: '#c8a040', brow: '#c8a882', tilt: 0.2 });
        const [wx, wy] = H.L(11, -3.4);
        whiskers(ctx, wx, wy, [[-8, -1.4, 0.4], [-9, 1, 0.2], [-8, 3.4, -0.2]], 'rgba(255,255,255,0.92)', 0.28);
      },
    });
  },
};

// サーバル（真横・左むき・あるく）: とても 大きな みみ（たてに 高く まるい。うちがわは 白い 毛）、小さな あたま、
// ネコの なかまで いちばん 長い あし（あしの 長さ ≒ どうの ふかさの 1.4ばい）と やや 長い くび（前へ ななめ 45度）。
// どうの 長さ ≒ かたの 高さの 1.3ばい。きいろに くろい 点、くび・かたは たての すじ。しっぽは みじかく くろい わ と くろい 先
// v0.21.8 直し: 前の 絵は どうが 小さすぎ、くびが キリンの ように まっすぐ 立ち、あしが どうの 2.5ばいも あった
// 資料の 数字（Wikipedia 英語版・SANBI・サンディエゴ動物園 など）: あたまと からだ 67〜100cm、かたの 高さ 54〜62cm、しっぽ 24〜45cm
// （うしろあしの 半分ほど）。からだの 大きさの わりに ネコの なかまで いちばん あしが 長い。ほっそりした からだ
// → かたの 高さ ÷ あたまと からだ ≒ 0.7。この 絵: かたの 高さ 60、どう 68、むねの ふかさ 23（高さの 36%）、こしは くびれる、しっぽ 30
const SERVAL = (() => {
  const G = 54;
  const F = frame({ G, sh: 60, L: 68, cx: -15.7, chest: 23, waist: 16, hipK: 1.03 });
  const H = head({ at: [-42, -17], r: [7.8, 7.4], d: 10, ml: 5.8, mr: [5.2, 3.8], drop: 1.6, ears: [{ kind: 'round', a: -3.2, b: 10.6, rx: 5, ry: 8.4 }] });
  return quad({
    G, head: H, F, kLeg: 4,
    trunk: F.trunk,
    neck: [[-21, 2, 9.6], [-29, -6, 8], [-36, -12, 7.2]],
    nF: fore(F.sR, G, F.elbowY, [10, -8, -1], [4.6, 3.1, 3]),
    fF: fore(F.sR, G, F.elbowY, [10, 6, 1], [4.4, 2.9, 2.8], 3),
    nH: hind(F.hR, G, F.kneeY, [-14, 34, -1], [5, 3, 2.9], 3, 0.48),
    fH: hind(F.hR, G, F.kneeY, [-26, 30, -1], [4.8, 2.8, 2.8], -4, 0.48),
    paw: [7, 3.4], pawH: [6.8, 3.2],
    tail: [[F.hx + 11, F.yh + 5, 3.4], [F.hx + 19, F.yh + 9, 3.2], [F.hx + 25, F.yh + 16, 3], [F.hx + 28, F.yh + 24, 2.8]],
  });
})();
const serval = {
  group: 'cat', level: 2, similar: ['cheetah', 'lynx', 'cat'],
  box: [-58, -38, 56, 58],
  draw(ctx) {
    const edge = '#4a3414';
    const H = SERVAL.head;
    const black = 'rgba(26,18,10,0.92)';
    const dot = (x, y, v, r) => shape(ctx, ell(x, y, (1.1 + r() * 0.5) * v, (0.9 + r() * 0.4) * v, 8, r() * 3), black, null);
    paint(ctx, SERVAL, {
      edge,
      stops: ['#f6dc9e', '#e6bc6a', '#cc9a46', '#a87830'],
      farStops: ['#a87c3e', '#bc9250', '#c8a262'],
      farEar: { dx: 2.8, dy: 0.4, color: '#2a1e12' },
      farPattern: (c, lg) => scatter(lg, 4, 855, (x, y) => (y < 50 ? 0.6 : 0), dot),
      farFur: { n: 40, color: 'rgba(110,76,30,0.25)', seed: 856 },
      pattern: (c, body) => {
        ctx.fillStyle = vgrad(ctx, 10, 22, ['rgba(252,246,230,0)', 'rgba(252,246,230,0.8)', 'rgba(252,246,230,0)']);
        ctx.fillRect(-90, 10, 180, 12);
        // くび・かたの たての すじ（くびの むきに そって 長く。くびの 中心線から ずらして 4本）
        const P0 = [-36, -12];
        const P1 = [-17, 4];
        const len = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
        const a = [(P1[0] - P0[0]) / len, (P1[1] - P0[1]) / len];
        const n = [-a[1], a[0]];
        for (const [o, s0, s1] of [[-5, 4, 18], [-1.8, 2, 22], [1.6, 4, 24], [4.8, 8, 22]]) {
          const p = (s) => [P0[0] + a[0] * s + n[0] * o, P0[1] + a[1] * s + n[1] * o];
          band(ctx, [p(s0), p((s0 + s1) / 2), p(s1)], [0.4, 1.2, 0.5], black);
        }
        // どう・あしの 点（どうは 大きく、あしは 小さく）
        scatter(body, 5, 851, (x, y) => (x > -16 && y < 52 ? (y < 17 ? 1 : 0.66) : 0), dot);
        legBands(ctx, SERVAL.tail, [0.36, 0.58], black, 2.6);
        shape(ctx, ell(SERVAL.F.hx + 28, SERVAL.F.yh + 24, 3, 3, 10), black, null);
        shape(ctx, [H.L(11, -1.2), H.L(6, -0.8), H.L(2, -3.2), H.L(-3, -6.8), H.L(3, -7.6), H.L(8, -6), H.L(11, -4)], 'rgba(252,246,234,0.92)', null);
        stroke(ctx, [H.L(1, 5.6), H.L(-2, 3), H.L(-5, 2)], black, 0.8);
      },
      furs: [
        { n: 380, len: 1.6, dir: flow(18, -40), color: 'rgba(110,76,30,0.22)', seed: 852 },
        { n: 280, len: 1.6, dir: flow(18, -40), color: 'rgba(255,246,220,0.3)', seed: 853 },
      ],
      face: () => {
        // みみの うちがわは 白い 毛（ふちの 内がわに うすく）
        const [ex, ey] = H.L(-3.2, 10.6);
        shape(ctx, ell(ex + 0.5, ey + 0.8, 3.2, 6, 14), 'rgba(250,240,222,0.85)', null);
        muzzleMarks(ctx, H, { nose: '#b0705e', size: 0.8, mw: 0.45 });
        fierceEye(ctx, H.L(3, 2.4), 1.5, { iris: '#c8a032', brow: '#d8b06a', tilt: 0.15 });
        const [wx, wy] = H.L(8.6, -2.6);
        whiskers(ctx, wx, wy, [[-7, -1.2, 0.3], [-8, 1, 0.2], [-7, 3, -0.2]], 'rgba(255,255,255,0.92)', 0.25);
      },
    });
  },
};

// フェネック（真横・左むき・あるく）: 小さく ずんぐりした キツネ。からだの わりに とても 大きな みみ（いちばんの 目じるし。
// うしろへ すこし かたむく）、クリーム色の ふかふかの まるい からだ、みじかめの あし（アカギツネより みじかい）、
// みじかい くびは 前へ ななめ。みじかい 口先、ふさふさの しっぽは ひくく うしろへ（先が くろい）
// v0.21.8 直し: 前の 絵は あしが 長く ほそく、くびが まっすぐ 立って、シカや ヤギの ように 見えた
// 資料の 数字（サンディエゴ動物園・Britannica・Animal Diversity Web・スミソニアン など）: あたまと からだ 33〜41cm、かたの 高さ 18〜22cm、
// しっぽ 18〜31cm、みみ 9〜15cm（いちばん 小さな イヌの なかま。みみは からだの 3わりほど）
// → かたの 高さ ÷ あたまと からだ ≒ 0.55。この 絵: かたの 高さ 40、どう 50、むねの ふかさ 18（毛の ぶん）、みみ 20、しっぽ 44。あしは 細い
const FENNEC = (() => {
  const G = 36;
  const F = frame({ G, sh: 40, L: 50, cx: -12, chest: 18, waist: 15.4 });
  const H = head({ at: [-30, -8], r: [8.6, 8], d: 10, ml: 6.4, mr: [4.6, 2.6], drop: 2, ears: [{ kind: 'point', a: -3.2, b: 6, w: 10, h: 20, lean: 2.8 }] });
  return quad({
    G, head: H, F, kLeg: 3,
    trunk: F.trunk,
    neck: [[-16, 2, 8.4], [-23, -3, 7.6]],
    nF: fore(F.sR, G, F.elbowY, [10, -8, -1], [3.3, 2.2, 2.1]),
    fF: fore(F.sR, G, F.elbowY, [10, 6, 1], [3.1, 2.1, 2.0], 3),
    nH: hind(F.hR, G, F.kneeY, [-14, 34, -1], [3.7, 2.2, 2.1], 3, 0.46),
    fH: hind(F.hR, G, F.kneeY, [-26, 30, -1], [3.5, 2.1, 2.0], -4, 0.46),
    paw: [4.6, 2.3],
  });
})();
const fennec = {
  group: 'dog', level: 2, similar: ['fox', 'serval', 'meerkat'],
  box: [-48, -33, 50, 39],
  draw(ctx) {
    const edge = '#6a5034';
    const H = FENNEC.head;
    const fdir = flow(10, -24);
    let topE = null;
    let botE = null;
    paint(ctx, FENNEC, {
      edge,
      stops: ['#fcf0d6', '#f0d8ac', '#dcbc88', '#c09c6a'],
      farStops: ['#c8aa7c', '#d6ba8e', '#e0c89e'],
      farEar: { dx: 2.6, dy: 0.4, color: '#c8a878' },
      shade: 'rgba(110,80,40,0.14)',
      toes: 'rgba(140,110,70,0.5)',
      farFur: { n: 40, color: 'rgba(150,110,60,0.25)', seed: 867 },
      behind: () => bushyTail(ctx, [[20, 0], [29, 4], [37, 10], [42, 18], [44, 24]], [5, 7.6, 8.6, 7.6, 4.6], { stops: ['#e8cc9c', '#dcbc88', '#c8a474'], fz: '#c8a676', tip: [0.8, '#2a2018'], seed: 861, len: 3.6 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -18, 24, 22, true);
        botE = edgeOf(body, -6, 12, 10, false, 15, 8);
        ctx.fillStyle = vgrad(ctx, 6, 16, ['rgba(255,252,242,0)', 'rgba(255,252,242,0.85)', 'rgba(255,252,242,0)']);
        ctx.fillRect(-60, 6, 120, 16);
        // かお: 口先・ほおは 白、目から 口へ うすい ちゃの すじ
        shape(ctx, [H.L(13, -1), H.L(7, 0.4), H.L(2, -2.4), H.L(-4, -7), H.L(3, -7.6), H.L(9, -5.4), H.L(13, -3.4)], 'rgba(255,252,244,0.95)', null);
        band(ctx, [H.L(4.6, 1.6), H.L(7, 0), H.L(9, -1.4)], [0.3, 0.6, 0.2], 'rgba(150,104,60,0.6)');
      },
      furs: [
        { n: 380, len: 2, dir: fdir, color: 'rgba(150,110,60,0.22)', seed: 862 },
        { n: 320, len: 2, dir: fdir, color: 'rgba(255,252,240,0.45)', seed: 863 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.45, () => 'rgba(226,200,156,0.9)', 90, 2.2, 864, 0.4);
        if (botE) fuzz(ctx, botE, () => 1.4, () => 'rgba(252,246,232,0.95)', 50, 2.4, 865, 0.4);
        // みみの うちがわ: うすい ピンクの ひふに 白い 長い 毛（ふちの 内がわ）
        const E = H.earShapes[0];
        const mid = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        const inner = [mid(E[0], E[4], 0.22), mid(E[1], E[3], 0.2), mid(E[2], E[0], 0.12), mid(E[3], E[1], 0.25), mid(E[4], E[0], 0.25)];
        shape(ctx, inner, 'rgba(236,190,170,0.75)', null);
        // （うちがわの 白い 毛は、ふちに そった うすい 帯で。すじを たくさん 描くと いなずまの ように 見える）
        band(ctx, [mid(inner[0], inner[1], 0.3), inner[1], inner[2]], [1.4, 1.2, 0.3], 'rgba(255,252,246,0.7)');
        muzzleMarks(ctx, H, { nose: '#2a1e18', size: 1.05 });
        mEye(ctx, ...H.L(3.4, 2.2), 1.7, { iris: '#3a2412', pr: 0.58, ring: 'rgba(40,24,14,0.9)' });
        disc(ctx, ...H.L(3.9, 2.8), 0.45, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(10.6, -1.6);
        whiskers(ctx, wx, wy, [[-7, -1.4, 0.3], [-8, 1, 0.2], [-7, 3, -0.2]], 'rgba(40,30,20,0.6)', 0.25);
      },
    });
  },
};

// リカオン（真横・左むき・あるく）: ほそく 長い あし（オオカミより やせた からだ）、大きな まるい みみ（たてに 立つ）、
// くろ・きいろ・白の ふぞろいな まだら（1とうずつ ちがう）、くろい 口先と ひたいの くろい すじ。ふさふさの しっぽは 先が 白い
// 資料の 数字（Mammalian Species 1017・Britannica・Animal Diversity Web など）: あたまと からだ 76〜112cm、かたの 高さ 61〜78cm、しっぽ 30〜41cm。
// せが 高く やせた からだ、長く きんにくの ついた あし。ゆびは どの あしも 4本（ほかの イヌの なかまは まえあしが 5本）
// → かたの 高さ ÷ あたまと からだ ≒ 0.72（どうの 長さ ≒ かたの 高さ）。この 絵: かたの 高さ 66、どう 70、むねの ふかさ 29、こしは 強く くびれる（18）、しっぽ 36
const WILDDOG = (() => {
  const G = 38;
  const F = frame({ G, sh: 66, L: 70, cx: -23, chest: 29, waist: 18, hipK: 0.98, hipD: 22 });
  const H = head({ at: [-53, -30], r: [9.6, 9], d: 10, ml: 9.4, mr: [6.4, 4.6], drop: 2.6, ears: [{ kind: 'round', a: -3.6, b: 9.6, rx: 4.6, ry: 6.4 }] });
  return quad({
    G, head: H, F, kLeg: 4,
    trunk: F.trunk,
    neck: [[-28, -17, 11], [-40, -24, 9.4], [-49, -28, 8.6]],
    nF: fore(F.sR, G, F.elbowY, [10, -8, -1], [5, 3.1, 2.9]),
    fF: fore(F.sR, G, F.elbowY, [10, 6, 1], [4.8, 2.9, 2.8], 3),
    nH: hind(F.hR, G, F.kneeY, [-14, 34, -1], [5.4, 3, 2.8], 3, 0.48),
    fH: hind(F.hR, G, F.kneeY, [-26, 30, -1], [5.1, 2.8, 2.7], -4, 0.48),
    paw: [7.4, 3.2], pawH: [7, 3],
  });
})();
const africanWildDog = {
  group: 'dog', level: 3, similar: ['hyena', 'wolf', 'dog'],
  box: [-73, -47, 49, 49],
  draw(ctx) {
    const edge = '#2a2018';
    const H = WILDDOG.head;
    const G = WILDDOG.G;
    const K = 'rgba(30,24,18,0.94)';
    const fdir = flow(4, -48);
    paint(ctx, WILDDOG, {
      edge,
      stops: ['#e8c88a', '#cc9e58', '#a87a3a', '#7a5626'],
      farStops: ['#2a221a', '#4a3a28', '#5a4630'],
      farEar: { dx: 3, dy: 0.4, color: '#1e1812' },
      shade: 'rgba(30,22,14,0.16)',
      behind: () => {
        const T = bushyTail(ctx, [[30, -20], [37, -13], [40, -2], [40, 10], [38, 20], [36, 26]], [3.6, 5, 6, 6.8, 6.4, 3.6], { stops: ['#8a6a3a', '#3a2e22', '#3a2e22', '#f4f0e6', '#f4f0e6', '#f4f0e6'], fz: '#3a2e22', tip: [0.5, '#f6f2ea'], seed: 871, len: 3.6 });
        // 白い 先は 白い 背景に とけるので、うすい ふちの 線を つける
        stroke(ctx, T.down.slice(Math.floor(T.down.length * 0.6)), 'rgba(90,80,70,0.55)', 0.45, false);
        stroke(ctx, T.up.slice(Math.floor(T.up.length * 0.6)), 'rgba(90,80,70,0.55)', 0.45, false);
      },
      pattern: (c, body) => {
        // まだら（くろ・白・こい きいろ の ふぞろいな かたまり。1とうずつ ちがう）
        const r = seeded(872);
        // （まるい 点を ならべると ハイエナや ヒョウに 見える。こい 地に、きいろ・白の ふぞろいな かたまりが つながりあう まだら）
        ctx.fillStyle = 'rgba(34,26,18,0.9)';
        ctx.fillRect(-100, -60, 200, 120);
        // かたまり = 同じ 色の だえんを 3〜4こ かさねた ふぞろいな 形（だえんを かさねるだけなので 軽い）
        const patch = (cx, cy, sz, col, n) => {
          ctx.fillStyle = col;
          for (let i = 0; i < n; i++) shape(ctx, ell(cx + (r() - 0.5) * sz * 2.2, cy + (r() - 0.5) * sz * 1.6, sz * (0.5 + r() * 0.6), sz * (0.35 + r() * 0.45), 12, r() * 3), col, null);
        };
        for (let k = 0; k < 42; k++) patch(-40 + r() * 84, -28 + r() * 70, 3.4 + r() * 2.8, k % 3 ? 'rgb(206,150,74)' : 'rgb(178,120,50)', 4);
        for (let k = 0; k < 12; k++) patch(-34 + r() * 70, -26 + r() * 46, 1.8 + r() * 1.6, 'rgb(244,238,224)', 3);
        for (let k = 0; k < 16; k++) patch(-40 + r() * 84, -26 + r() * 66, 1.6 + r() * 1.6, 'rgb(34,26,18)', 3);
        // かお: ひたい〜ほおは きいろっぽい（口先と ひたいの すじが くろ）
        shape(ctx, ell(...H.L(-2, -1.6), 6.4, 4, 14, 0.5), 'rgba(200,146,72,0.92)', null);
        shape(ctx, ell(...H.L(2.6, 3.6), 3.4, 2.2, 12, -0.2), 'rgba(200,146,72,0.92)', null);
        // くろい 口先・ひたいの くろい すじ・のどは くろ
        shape(ctx, [H.L(20, 3), H.L(11, 4.6), H.L(5, 2), H.L(4, -5), H.L(10, -6.6), H.L(20, -4.6)], K, null);
        band(ctx, [H.L(12, 4), H.L(4, 7.4), H.L(-4, 9.6)], [1.2, 1.6, 0.8], K);
        shape(ctx, ell(-46, -16, 6, 7, 12, 0.4), 'rgba(30,24,18,0.85)', null);
      },
      furs: [
        { n: 520, len: 2, dir: fdir, color: 'rgba(30,22,14,0.24)', seed: 873 },
        { n: 380, len: 2, dir: fdir, color: 'rgba(255,240,210,0.26)', seed: 874 },
      ],
      face: () => {
        // みみ: うちがわは こい ちゃいろに 白い 毛
        const [ex, ey] = H.L(-3.6, 9.6);
        shape(ctx, ell(ex + 0.6, ey + 0.6, 3, 4.6, 14), 'rgba(70,50,30,0.9)', null);
        muzzleMarks(ctx, H, { size: 1.1 });
        fierceEye(ctx, H.L(3.6, 3), 1.7, { iris: '#5a3a18', brow: '#a87a3a', tilt: 0.15 });
      },
    });
  },
};

// マレーグマ（真横・左むき・あるく）: いちばん 小さな クマ。みじかく つやの ある まっくろな 毛（ふちは ぼさぼさに しない）、
// むねに オレンジ色の はんげつの もよう（あたまを すこし 上げて のどの 下に 見せる）。みじかい うす茶の 口先、
// 小さな まるい みみ。まえあしは 内また ぎみ で、まがった 長い つめ（きのぼり）が 足の 先に 見える
// 資料の 数字（Wikipedia 英語版・GBIF・Bear Biology・ナショナル ジオグラフィック など）: あたまと からだ 100〜140cm、かたの 高さ 60〜78cm（70 くらい）、
// した 20〜25cm（とても 長く ほそい）。まえあしは ほかの クマより 外へ 弓なりに まがり、足は 内がわを むく（きのぼり）。かまの 形の 長い つめ（10cm 以上）
// → かたの 高さ ÷ あたまと からだ ≒ 0.55。この 絵: かたの 高さ 62、どう 80、むねの ふかさ 34。うしろあしは かかとまで じめんに つく（クマは 足の うら ぜんたいで あるく）
const SUNBEAR = (() => {
  const G = 37;
  const F = frame({ G, sh: 62, L: 80, cx: -22, chest: 34, waist: 32, hipK: 0.98 });
  const H = head({ at: [-51, -24], r: [11, 10.6], d: 2, ml: 8, mr: [7.6, 6], drop: 1.6, ears: [{ kind: 'round', a: -4.4, b: 9.8, rx: 3, ry: 2.8 }] });
  return quad({
    G, head: H, F, kLeg: 5,
    trunk: F.trunk,
    neck: [[-28, -13, 14], [-39, -18, 12.6], [-47, -22, 11.6]],
    nF: fore(F.sR, G, F.elbowY, [14, -16, -1], [9.6, 7, 5.8]),
    fF: fore(F.sR, G, F.elbowY, [2, 8, 1], [9.2, 6.6, 5.4], 5),
    // うしろあし: かかとは じめんの すぐ 上（heel を 小さく）、足の うらは 長く ひらたい
    nH: hind(F.hR, G, F.kneeY, [-4, 20, -1], [10.6, 6.6, 5.2], 5, 0.2),
    fH: hind(F.hR, G, F.kneeY, [-20, 4, -1], [10, 6.2, 5], -5, 0.2),
    paw: [11, 5], pawH: [14, 4.8],
    tail: [[F.hx + 15, F.yh + 9, 3], [F.hx + 18, F.yh + 13, 2.4]],
  });
})();
const sunBear = {
  group: 'bear', level: 3, similar: ['blackBear', 'bear', 'panda'],
  box: [-75, -37, 54, 41],
  draw(ctx) {
    const edge = '#0a0a0c';
    const H = SUNBEAR.head;
    const fdir = flow(10, -44);
    paint(ctx, SUNBEAR, {
      edge,
      stops: ['#5a5a62', '#26262c', '#141418', '#0c0c0e'],
      light: [0.32, 0.1],
      farStops: ['#0c0c0e', '#121214', '#18181c'],
      farEar: { dx: 3.2, dy: 0.4, color: '#141416' },
      shade: 'rgba(0,0,0,0.25)',
      shadeLight: 'rgba(160,166,186,0.1)',
      bulge: 'rgba(170,176,196,0.24)',
      toes: 'rgba(120,120,130,0.5)',
      claws: ['#e6dcc4', 3.2, 1],
      vol: { dark: 0.2, wide: 4, light: 0.06 },
      pattern: (c, body) => {
        // つやの 光（みじかい 毛なので つよめ）
        for (const [x, y, r, a] of [[-22, -16, 15, 0.24], [6, -17, 20, 0.2], [29, -15, 14, 0.22], [-50, -30, 8, 0.24]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(190,196,216,${a})`, 'rgba(190,196,216,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // むねの オレンジ色の はんげつ（のどの 下から むねの 前へ。ふちに そって 太く）
        // （ふちの 上に 太い 帯を 引くと、からだの 中の 半分だけが 見えて 前から 見た はんげつの はしに なる）
        const F = frontEdge(body, [-9, -6, -2, 2, 6, 9, 12], -50).map(([x, y]) => [x + 1.6, y]);
        band(ctx, F, [1, 5.6, 7.4, 8, 7.4, 5.6, 1], '#ec9a3c');
        band(ctx, F.slice(1, 5).map(([x, y]) => [x + 1.6, y]), [0.4, 1.8, 1.8, 0.4], 'rgba(255,214,140,0.55)');
        // うす茶の 口先（目の 下まで）
        shape(ctx, [H.L(17, 2.6), H.L(9, 3.4), H.L(4, 1), H.L(3, -5), H.L(9, -7), H.L(17, -5.4)], 'rgba(200,170,128,0.96)', null);
      },
      furs: [
        { n: 520, len: 1.6, dir: fdir, color: 'rgba(160,166,186,0.2)', seed: 881 },
        { n: 380, len: 1.6, dir: fdir, color: 'rgba(0,0,0,0.35)', seed: 882 },
      ],
      face: () => {
        shape(ctx, ell(...H.L(-4.4, 9.6), 1.6, 1.5, 10), 'rgba(70,62,60,0.8)', null);
        // とても 長い した（口の 先から 前へ 出て 下へ まがる。ほそく ピンク。口は とじた まま 先から 出す）
        const T = snake([H.L(15.6, -3.4), H.L(19, -3.8), H.L(22.4, -5.6), H.L(24, -9), H.L(23.6, -12.6)], [1.5, 1.6, 1.5, 1.3, 0.9], 16);
        shape(ctx, T.outline, lgrad(ctx, ...H.L(16, -3), ...H.L(24, -12), ['#e88a94', '#f2a2aa', '#f6b4ba']), 'rgba(150,60,70,0.8)', 0.4);
        stroke(ctx, T.c.slice(3, 13), 'rgba(190,90,100,0.5)', 0.35, false);
        muzzleMarks(ctx, H, { size: 1.15, mouth: 'rgba(60,40,24,0.9)' });
        mEye(ctx, ...H.L(4.6, 3), 1.2, { iris: '#4a3018', pr: 0.55, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(110,110,120,0.5)' });
      },
    });
  },
};

// ニホンアナグマ（真横・左むき・あるく）: ひくく 長い からだ（せなかが まるく 高い）、みじかく 太い こげちゃの あし、
// まえあしの 長い つめ（あなを ほる）。とがった 長い 口先と ぶたの ような はな。白っぽい かおに、目を とおる ほそい こげちゃの すじ
// （はなから みみへ。タヌキの ような ひろい くろい めの まわりでは ない）。はいいろがかった ちゃいろの 毛、みじかい しっぽ
const BADGER = (() => {
  const G = 34;
  const H = head({ at: [-42, -5], r: [8.6, 7.6], d: 16, ml: 10.4, mr: [5.2, 2.8], drop: 1.4, ears: [{ kind: 'round', a: -3.6, b: 7.4, rx: 2.4, ry: 2.2 }] });
  return quad({
    G, head: H,
    trunk: [[-17, -3, 13, 13], [5, -6, 24, 14], [27, -4, 13.6, 13]],
    neck: [[-23, -5, 11], [-33, -5.6, 9.4]],
    nF: foreLeg([-19, 4, 7.6], G, [6, -16, -1], [5.4, 4, 3.4]),
    fF: foreLeg([-14, 4, 7.2], G, [24, 12, 1], [5.1, 3.8, 3.2]),
    nH: hindLeg([27, 4, 8.8], G, [-6, 40, 1], [5.6, 3.8, 3.2]),
    fH: hindLeg([21, 4, 8.4], G, [-32, 26, -1], [5.3, 3.6, 3]),
    paw: [7.6, 3.2], pawH: [7, 3],
    tail: [[38, -6, 3.8], [44, -4, 3]],
  });
})();
const badger = {
  group: 'weasel', level: 3, similar: ['raccoonDog', 'raccoon', 'mole'],
  box: [-62, -21, 50, 38],
  draw(ctx) {
    const edge = '#3a2e24';
    const H = BADGER.head;
    const G = BADGER.G;
    const fdir = flow(8, -36);
    let topE = null;
    paint(ctx, BADGER, {
      edge,
      stops: ['#c8bca4', '#a49478', '#80705a', '#5e5040'],
      farStops: ['#2e241c', '#3a2e24', '#30261e'],
      farEar: { dx: 2.6, dy: 0.4, color: '#4a3c30' },
      shade: 'rgba(0,0,0,0.12)',
      toes: 'rgba(140,128,110,0.5)',
      claws: ['#e2d8c4', 2.8, 0.9],
      pattern: (c, body) => {
        topE = edgeOf(body, -30, 44, 38, true);
        // こげちゃの あし（ひじ・ひざから 下へ だんだん こく）
        sock(ctx, BADGER.nF, 1, 'rgba(46,36,28,0.95)', 11, 7.6, G);
        sock(ctx, BADGER.nH, 1, 'rgba(46,36,28,0.95)', 12, 7, G);
        ctx.fillStyle = vgrad(ctx, 0, 14, ['rgba(60,48,36,0)', 'rgba(60,48,36,0.5)']);
        ctx.fillRect(-60, 0, 120, 40); // （下まで のばす。とちゅうで 切ると あしに よこの さかいめが 出る）
        // かおは 白っぽい。目を とおる ほそい こげちゃの すじ（はなの 上 → 目 → みみ）
        shape(ctx, [H.L(20, 1.2), H.L(12, 3.6), H.L(2, 5.4), H.L(-6, 4.6), H.L(-9, -2), H.L(-4, -7), H.L(8, -5.4), H.L(20, -2.4)], 'rgba(236,228,212,0.9)', null);
        band(ctx, [H.L(17, 0.2), H.L(10, 1.2), H.L(4, 2.2), H.L(-2, 3), H.L(-5, 4.6)], [0.5, 1.4, 1.9, 1.8, 0.8], 'rgba(70,50,34,0.92)');
      },
      furs: [
        { n: 560, len: 2.8, dir: fdir, color: 'rgba(40,32,24,0.3)', seed: 891, w: 0.32 },
        { n: 440, len: 2.6, dir: fdir, color: 'rgba(250,244,228,0.34)', seed: 892 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.35, () => 'rgba(110,96,78,0.85)', 140, 2.8, 893, 0.42);
        muzzleMarks(ctx, H, { nose: '#2a201a', size: 1.25 });
        mEye(ctx, ...H.L(3.6, 2.4), 1.1, { iris: '#2a1a10', pr: 0.62, ring: 'rgba(0,0,0,0.9)' });
        disc(ctx, ...H.L(4, 2.8), 0.3, 'rgba(255,255,255,0.75)');
      },
    });
  },
};

// ハクビシン（真横・左むき・あるく）: ほそ長い どうと みじかい あし、からだと 同じくらい 長い しっぽ（先へ こく なる）。
// ひたいから はなへ とおる 白い すじ（名前の「白鼻」）、目の まわりから 口先は くろっぽく、目の 下・ほおは 白。はいいろがかった ちゃいろ、あしは こい
// 資料の 数字（Animal Diversity Web・Wikipedia 英語版・Handbook of the Mammals of the World の 記載 など）: あたまと からだ 50〜76cm、しっぽ 50〜64cm
// （からだの 3分の2 以上）、体重 3〜6kg。かたの 高さの 数字は 見つからず（資料なし）、写真の 比率から あたまと からだの 3わり強と した。あしは みじかく、どうが 長く ひくい
// この 絵: かたの 高さ 35、どう 68、むねの ふかさ 17、しっぽ 70
const CIVET = (() => {
  const G = 18;
  const F = frame({ G, sh: 35, L: 68, cx: -21, chest: 17, waist: 15, hipK: 1.04 });
  const H = head({ at: [-49, -6], r: [8.4, 7.6], d: 12, ml: 7.6, mr: [5, 3], drop: 1.6, ears: [{ kind: 'round', a: -3.6, b: 7.6, rx: 3, ry: 3.2 }] });
  return quad({
    G, head: H, F, kLeg: 3,
    trunk: F.trunk,
    neck: [[-29, -7, 9.4], [-40, -6.6, 8.6]],
    nF: fore(F.sR, G, F.elbowY, [10, -8, -1], [3.8, 2.7, 2.5]),
    fF: fore(F.sR, G, F.elbowY, [10, 6, 1], [3.6, 2.6, 2.4], 3),
    nH: hind(F.hR, G, F.kneeY, [-14, 34, -1], [4.2, 2.6, 2.4], 3, 0.44),
    fH: hind(F.hR, G, F.kneeY, [-26, 30, -1], [4.0, 2.5, 2.3], -4, 0.44),
    paw: [5.4, 2.5], pawH: [5.2, 2.4],
    tail: [[F.hx + 3, F.yh + 6.4, 6], [F.hx + 13, F.yh + 5.4, 4.8], [F.hx + 26, F.yh + 4.6, 4.1], [F.hx + 40, F.yh + 7, 3.6], [F.hx + 52, F.yh + 13, 3.2], [F.hx + 61, F.yh + 22, 2.8], [F.hx + 66, F.yh + 31, 2.2]],
  });
})();
const civet = {
  group: 'civet', level: 3, similar: ['raccoonDog', 'badger', 'redPanda'],
  box: [-68, -21, 89, 23],
  draw(ctx) {
    const edge = '#2e2620';
    const H = CIVET.head;
    const G = CIVET.G;
    const K = 'rgba(36,28,22,0.92)';
    const fdir = flow(6, -42);
    paint(ctx, CIVET, {
      edge,
      stops: ['#b8aa96', '#94846e', '#746450', '#56483a'],
      farStops: ['#2a221c', '#342a22', '#30261e'],
      farEar: { dx: 2.6, dy: 0.4, color: '#2a221c' },
      shade: 'rgba(0,0,0,0.12)',
      toes: 'rgba(120,108,96,0.5)',
      pattern: (c, body) => {
        // こい あし と しっぽの 先
        sock(ctx, CIVET.nF, 1, K, 9, 5.6, G);
        sock(ctx, CIVET.nH, 1, K, 10, 5.4, G);
        // しっぽは 先へ だんだん こく（線で ぬると はじまりが まるい つぎめに 見えるので、よこの グラデーション 1まい）
        const tx = CIVET.F.hx + 16;
        ctx.fillStyle = lgrad(ctx, tx, 0, tx + 52, 0, ['rgba(36,28,22,0)', 'rgba(36,28,22,0.55)', 'rgba(36,28,22,0.9)']);
        ctx.fillRect(tx, -24, 60, 44);
        // かお: あたまと 口先は くろっぽい。目の 下〜ほおは 白、ひたいから はなへ 白い すじ
        // （ふちの はっきりした くろい かたまりに すると アライグマの マスクに 見える。あたま ぜんたいを くろっぽく して、くびへ ぼかす）
        const [hx, hy] = H.L(0, 0);
        ctx.fillStyle = rgrad(ctx, hx - 2, hy, 17, ['rgba(40,34,30,0.92)', 'rgba(40,34,30,0.86)', 'rgba(40,34,30,0)']);
        ctx.fillRect(hx - 20, hy - 18, 36, 36);
        // 目の 下と 目の うしろ上の 白い もよう
        shape(ctx, ell(...H.L(2, -2.6), 3.4, 1.8, 12, -0.3), 'rgba(236,232,222,0.9)', null);
        shape(ctx, ell(...H.L(-1.6, 3.8), 2.2, 1.2, 10, 0.5), 'rgba(236,232,222,0.8)', null);
        band(ctx, [H.L(-10, 5.6), H.L(-4, 5.6), H.L(2, 4.8), H.L(8, 3), H.L(13, 1.4), H.L(17, 0.2)], [1.2, 2, 1.9, 1.5, 1, 0.4], 'rgba(248,244,236,0.98)');
      },
      furs: [
        { n: 520, len: 2.2, dir: fdir, color: 'rgba(40,32,24,0.26)', seed: 8101 },
        { n: 380, len: 2.2, dir: fdir, color: 'rgba(250,244,230,0.3)', seed: 8102 },
      ],
      face: () => {
        muzzleMarks(ctx, H, { nose: '#1e1814', size: 1.05 });
        mEye(ctx, ...H.L(3.4, 2.2), 1.4, { iris: '#3a2410', pr: 0.6, ring: 'rgba(0,0,0,0.9)' });
        disc(ctx, ...H.L(3.9, 2.7), 0.35, 'rgba(255,255,255,0.8)');
        const [wx, wy] = H.L(12, -1.6);
        whiskers(ctx, wx, wy, [[-7, -1.4, 0.3], [-8, 1, 0.2], [-7, 3, -0.2]], 'rgba(255,255,255,0.9)', 0.25);
      },
    });
  },
};

// シマスカンク（真横・左むき・あるく）: まるく 高い せなかの くろい からだに、あたまの 上から せなかの りょうがわへ のびる 白い 2本の すじ
// （よこから 見ると 上の ふちに そう 白い おび）。とても ふさふさの 大きな しっぽ（上へ 立てて うしろへ まがる。白と くろ）。
// ひたいに 白い ほそい すじ、小さな あたまと とがった 口先、みじかい あしと まえあしの 長い つめ
const SKUNK = (() => {
  const G = 30;
  const H = head({ at: [-39, -3], r: [8, 7.4], d: 14, ml: 7, mr: [4.6, 2.6], drop: 1.4, ears: [{ kind: 'round', a: -3.4, b: 7, rx: 2.4, ry: 2.2 }] });
  return quad({
    G, head: H,
    trunk: [[-15, -3, 11.6, 11.6], [4, -6, 18, 13], [20, -6, 12, 13]],
    neck: [[-21, -4, 9.6], [-31, -4, 8.4]],
    nF: foreLeg([-17, 3, 6], G, [6, -14, -1], [4.4, 3.4, 2.8]),
    fF: foreLeg([-12, 3, 5.6], G, [22, 12, 1], [4.2, 3.2, 2.6]),
    nH: hindLeg([22, 2, 7.6], G, [-6, 38, 1], [5, 3.4, 2.8]),
    fH: hindLeg([17, 2, 7.2], G, [-30, 26, -1], [4.7, 3.2, 2.6]),
    paw: [6, 2.8],
  });
})();
const skunk = {
  group: 'skunk', level: 2, similar: ['raccoon', 'badger', 'civet'],
  box: [-52, -54, 45, 34],
  draw(ctx) {
    const edge = '#0e0c0c';
    const H = SKUNK.head;
    const W = 'rgba(248,246,240,0.97)';
    const fdir = flow(8, -32);
    let topE = null;
    paint(ctx, SKUNK, {
      edge,
      stops: ['#4a4646', '#242222', '#161414', '#0e0c0c'],
      light: [0.3, 0.1],
      farStops: ['#0e0c0c', '#141212', '#181616'],
      farEar: { dx: 2.4, dy: 0.4, color: '#141212' },
      shade: 'rgba(0,0,0,0.25)',
      shadeLight: 'rgba(180,180,190,0.08)',
      bulge: 'rgba(170,170,180,0.18)',
      toes: 'rgba(120,120,120,0.5)',
      claws: ['#d8d0c0', 2.6, 0.8],
      vol: { dark: 0.2, wide: 3.6, light: 0.06 },
      behind: () => {
        // ふさふさの しっぽ（こしから 上へ 立ち、うしろへ まがる。まんなかに 白い 毛、ふちは くろ）
        const T = snake([[26, -10], [34, -20], [37, -33], [33, -44], [24, -48]], [5.6, 9, 11, 10.4, 6], 34);
        shape(ctx, T.outline, lgrad(ctx, 26, -10, 24, -48, ['#1a1818', '#2a2828', '#1a1818']), null);
        within(ctx, T.outline, () => {
          band(ctx, T.c.map(([x, y]) => [x + 0.6, y - 0.4]), T.c.map((p, i) => (i < 3 ? 0.6 : 3 + Math.sin((i / T.c.length) * PI) * 3)), 'rgba(236,234,228,0.9)');
          furFlow(ctx, T.outline, 300, 4, (x, y) => (y > -30 ? -1.2 : -2.6), 'rgba(0,0,0,0.35)', 8111, 0.35);
          furFlow(ctx, T.outline, 220, 4, (x, y) => (y > -30 ? -1.2 : -2.6), 'rgba(255,255,255,0.3)', 8112, 0.3);
        });
        fuzz(ctx, T.up.slice(3), (i) => -1.4 - i * 0.04, () => '#1a1818', 200, 4, 8113, 0.5);
        fuzz(ctx, T.down.slice(3), (i) => -0.2 - i * 0.06, (t) => (t > 0.5 ? 'rgba(230,228,222,0.9)' : '#1a1818'), 200, 4, 8114, 0.5);
      },
      pattern: (c, body) => {
        topE = edgeOf(body, -44, 30, 40, true);
        // あたまの 上の 白 → せなかの 上の ふちに そう 白い おび（しっぽの つけねで ほそく）
        const S = topE.filter(([x]) => x > -42).map(([x, y]) => [x, y + 1.2]);
        band(ctx, S, S.map(([x]) => (x < -30 ? 3 : x > 22 ? 2 : 5.6)), W);
        // ひたいの 白い ほそい すじ（はなの 上まで）
        band(ctx, [H.L(-4, 5.8), H.L(2, 5.2), H.L(8, 3.8), H.L(12.4, 2.2)], [1.6, 1, 0.8, 0.3], W);
      },
      furs: [
        { n: 520, len: 2.6, dir: fdir, color: 'rgba(180,180,190,0.16)', seed: 8115 },
        { n: 360, len: 2.6, dir: fdir, color: 'rgba(0,0,0,0.4)', seed: 8116 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE.filter(([x]) => x > -34), () => -0.6, (t) => (t > 0.05 ? 'rgba(240,238,232,0.9)' : 'rgba(0,0,0,0)'), 160, 2.8, 8117, 0.45);
        muzzleMarks(ctx, H, { nose: '#0a0808', size: 1.05, mouth: 'rgba(0,0,0,0.6)' });
        mEye(ctx, ...H.L(3, 2), 1.2, { iris: '#2a1a10', pr: 0.62, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(120,120,120,0.4)' });
        disc(ctx, ...H.L(3.4, 2.4), 0.32, 'rgba(255,255,255,0.8)');
      },
    });
  },
};
export const SPECIES = {
  jaguar,
  snowLeopard,
  lynx,
  serval,
  fennec,
  africanWildDog,
  sunBear,
  badger,
  civet,
  skunk,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  jaguar: [[-2, -20], [-40, 30], [-72, -22], [70, 14]],
  snowLeopard: [[4, -16], [92, 6], [10, -27], [-74, -14]],
  lynx: [[-51, -39], [-51, -11], [44, -10], [-38, 40]],
  serval: [[-41, -32], [-22, 36], [6, 4], [51, 16]],
  fennec: [[-31, -26], [2, 4], [43, 22], [-42, -4]],
  africanWildDog: [[0, -14], [-56, -40], [37, 23], [-28, 28]],
  sunBear: [[-38, 0], [6, -14], [-62, -20], [-42, 36], [-74, -16]],
  badger: [[-42, -6], [-30, 32], [-58, -2], [42, -4]],
  civet: [[-50, -10], [0, -8], [70, -6], [-24, 12]],
  skunk: [[0, -16], [32, -36], [-42, -7], [-26, 28]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
