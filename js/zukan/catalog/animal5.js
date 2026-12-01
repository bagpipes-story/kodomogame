// catalog/animal5.js — どうぶつの ずかん画 その4: ネコ・イヌ・クマの なかま 10種（v0.21.3。30種を 足して 60種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal7.js を 1つに まとめる。
// きまり（v0.21.0〜v0.21.2 で 決まった こと）:
// - 見分けポイント（i18n/zukan/animal.js の marks）を 先に 決めて その とおりに 描く。オスと メスで ちがう 種類は オス
// - からだは blob（部品を なめらかに とけあわせた 1本の りんかく）。あしは ほねの 長さと 角度（bones）で 組み、実物の 比率に する
// - 四つあしは 4本を そろえて つっ立たせない（歩く すがた）。せなかを 水平な 板に しない
// - 強い けものは 強そうに（太い まえあし・大きな 足・あつい むね・するどい 目）。かおは その 種類の 口先の 形を 正しく
// この ファイルの 作り方: どの 種類も「むね・どう・こし の だえん、くびの つつ、あたま（頭骨の だえん＋口先の つつ＋みみ）、
// 関節で まがる あし」を 1つの blob に する（quad）。あたまも blob の 部品なので、くびとの つなぎめに 線が 出ない。
// 種類ごとに 変えるのは 比率の 数字・色・もよう・かおの こまかい ところ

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
function paint(ctx, Q, { edge, stops, light = [0.3, 0.14], farStops, farEar, behind, pattern, furs, vol, face, shade = 'rgba(60,40,24,0.15)', toes = 'rgba(60,40,24,0.6)', claws = null, shadeLight = 'rgba(255,240,220,0.16)', bulge = 'rgba(255,240,214,0.2)', shadow = null }) {
  const { G } = Q;
  const body = blob(Q.body);
  const far = blob(Q.far, { all: true });
  const [x0, , x1] = bbox(body);
  const sh = shadow ?? [(x0 + x1) / 2, (x1 - x0) * 0.42];
  ground(ctx, sh[0], G + 0.6, sh[1]);
  behind?.(ctx, body);
  if (farEar) Q.head.earShapes.forEach((E) => shape(ctx, E.map(([x, y]) => [x + farEar.dx, y + (farEar.dy ?? 0)]), farEar.color, edge, 0.45));
  farLegs(ctx, far, farStops, edge, -8, G);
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
  for (const [J, [len]] of [[Q.nF, Q.paw], [Q.nH, Q.pawH ?? Q.paw]]) {
    const [x] = J[J.length - 1];
    const r = (J === Q.nF ? Q.paw : Q.pawH ?? Q.paw)[1];
    // ゆびの ふくらみ（前の はしに 3つ）と つめ
    for (const k of [1.0, 0.76, 0.52]) {
      stroke(ctx, [[x - len * k - r * 0.1, G - r * 1.25], [x - len * k - r * 0.34, G - r * 0.6], [x - len * k - r * 0.2, G - 0.5]], toes, 0.45);
      if (claws) stroke(ctx, [[x - len * k - r * 0.5, G - r * 0.5], [x - len * k - r * 0.5 - claws[1], G - 0.4]], claws[0], claws[2] ?? 0.8, false);
    }
  }
  face?.(ctx, body);
  return body;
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

// チーター（真横・左むき・あるく）: ほそい どうと ふかい むね、きゅっと 上がった おなか、とても 長い あし。小さな まるい あたま。
// めがしらから 口へ のびる くろい「なみだの すじ」、からだじゅうに くろい べたの 点（わに ならない）、長い しっぽの 先に わ
const CHEETAH = (() => {
  const G = 46;
  const H = head({ at: [-55, -34], r: [8.6, 8], d: 12, ml: 7.6, mr: [5.6, 4.2], drop: 2.2, ears: [{ kind: 'round', a: -3.4, b: 7.8, rx: 2.7, ry: 2.9 }] });
  return quad({
    G, head: H,
    trunk: [[-25, -13, 14, 15.6], [6, -17, 29, 8.6], [31, -14, 12, 12.6], [-25, -27, 10, 5]],
    neck: [[-29, -20, 10.6], [-41, -28, 8.6], [-51, -33, 7.6]],
    nF: foreLeg([-28, -7, 8.4], G, [12, -16, -1], [5.2, 3.5, 3.2]),
    fF: foreLeg([-24, -7, 7.8], G, [26, 12, 1], [5, 3.3, 3]),
    nH: hindLeg([32, -11, 10.6], G, [-8, 46, 1], [5.6, 3.3, 3]),
    fH: hindLeg([28, -11, 10], G, [-34, 30, -1], [5.2, 3.1, 2.8]),
    paw: [6.6, 3.1],
    tail: [[41, -17, 3.8], [53, -9, 3.5], [61, 5, 3.2], [65, 19, 3.1], [71, 27, 3.1], [79, 28, 3], [84, 23, 2.8]],
  });
})();
const cheetah = {
  group: 'cat', level: 1, similar: ['leopard', 'lion', 'tiger'],
  box: [-74, -47, 90, 49],
  draw(ctx) {
    const edge = '#4a3418';
    const H = CHEETAH.head;
    const black = 'rgba(24,16,10,0.92)';
    paint(ctx, CHEETAH, {
      edge,
      stops: ['#f6e0aa', '#e2bc72', '#c89a50', '#a67a38'],
      farStops: ['#9a7438', '#b08a4c', '#c09c60'],
      farEar: { dx: 2.6, dy: 0.4, color: '#5a4020' },
      pattern: (c, body) => {
        // おなか・むね・あしの うちがわは 白っぽい
        ctx.fillStyle = vgrad(ctx, -14, 6, ['rgba(252,246,230,0)', 'rgba(252,246,230,0.8)', 'rgba(252,246,230,0)']);
        ctx.fillRect(-100, -14, 200, 20);
        // くろい べたの 点（どうは 大きく、あし・あたまは 小さく）
        scatter(body, 5.4, 611, (x, y) => (x > -47 && !(y > -9 && x > -14 && x < 22 && y < 0) ? (y > 6 || x > 44 ? 0.62 : 1) : 0), (x, y, v, r) => shape(ctx, ell(x, y, (1 + r() * 0.5) * v, (0.9 + r() * 0.4) * v, 8, r() * 3), black, null));
        scatter(body, 3, 612, (x, y) => (x <= -47 && x > -62 && y < -31 ? 1 : 0), (x, y) => disc(ctx, x, y, 0.5, black));
        // しっぽの 先の わ と 白い 先
        legBands(ctx, CHEETAH.tail, [0.62, 0.72, 0.82, 0.9], black, 2.6);
        shape(ctx, ell(84, 23, 3.4, 3.4, 10), '#f8f2e4', null);
        // かお: 口の まわり・あご・のどは 白
        shape(ctx, [H.L(14, -1.6), H.L(8, -0.6), H.L(3, -3), H.L(-3, -8), H.L(2, -9), H.L(9, -7), H.L(14, -5)], 'rgba(252,246,232,0.92)', null);
      },
      furs: [
        { n: 420, len: 1.6, dir: flow(6, -50), color: 'rgba(110,76,30,0.24)', seed: 613 },
        { n: 300, len: 1.6, dir: flow(6, -50), color: 'rgba(255,246,220,0.3)', seed: 614 },
      ],
      face: () => {
        // みみの うらは くろ
        shape(ctx, ell(...H.L(-3.8, 7.6), 1.2, 1.3, 10), 'rgba(60,40,20,0.8)', null);
        muzzleMarks(ctx, H, { nose: '#2a1a14', size: 0.9 });
        fierceEye(ctx, H.L(3.4, 2.6), 1.7, { iris: '#c8862a', brow: '#d8b068', tilt: 0.25 });
        // なみだの すじ（めがしらから 口の はしへ）
        band(ctx, [H.L(4.8, 1.4), H.L(6.8, -0.4), H.L(8.4, -2.4), H.L(8.8, -4.4)], [0.4, 0.9, 0.9, 0.3], black);
        const [wx, wy] = H.L(10, -3);
        whiskers(ctx, wx, wy, [[-7, 0.6, 0.2], [-6.6, 2.6, 0]], 'rgba(255,255,255,0.9)', 0.25);
      },
    });
  },
};

// ヒョウ（真横・左むき・しのび歩く）: 長く しなやかな どう（かたの 高さは からだの 長さの 5わり強）、太い くびと 大きな あたま
// （ふかく 四角い 口先、まゆの もりあがりで するどい 目）、太い まえあしと 大きな 足。長い しっぽは 先が 上へ まがる。
// くろい 点が わに なった もよう（うめの 花の 形。せなかで 大きく、わきへ 小さく。あたま・あし・おなかは べたの 点）。
// かおに なみだの すじは ない。おなか・のど・あごは 白
const LEOPARD = (() => {
  const G = 38;
  const H = head({ at: [-68, -19], r: [13.6, 12.4], d: 8, ml: 11.6, mr: [9.8, 7.8], drop: 3.4, ears: [{ kind: 'round', a: -5, b: 12, rx: 3.6, ry: 3.8 }] });
  return quad({
    G, head: H,
    trunk: [[-31, -8, 19, 19.6], [8, -10, 37, 13.4], [43, -9, 15.6, 16.4], [-30, -23, 14, 6.6], [41, -21, 12, 5.4]],
    neck: [[-36, -14, 16], [-51, -16, 14.6], [-63, -17.6, 13.4]],
    nF: foreLeg([-36, -4, 14.6], G, [14, -24, -1], [10.6, 6.4, 4.8]),
    fF: foreLeg([-29, -4, 13.6], G, [30, 14, 1], [10, 6, 4.4]),
    nH: hindLeg([44, -7, 16], G, [-8, 50, 1], [10.6, 5.4, 4.2]),
    fH: hindLeg([37, -7, 15], G, [-40, 36, -1], [10, 5, 3.8]),
    paw: [11.6, 4.8], pawH: [10.6, 4.4],
    tail: [[55, -13, 4.6], [68, -7, 4.2], [79, 5, 3.9], [86, 17, 3.7], [93, 23, 3.6], [100, 20, 3.5], [103, 12, 3.2]],
  });
})();
const leopard = {
  group: 'cat', level: 2, similar: ['cheetah', 'tiger', 'lion'],
  box: [-96, -38, 108, 41],
  draw(ctx) {
    const edge = '#4a2c10';
    const H = LEOPARD.head;
    const black = 'rgba(26,16,8,0.92)';
    paint(ctx, LEOPARD, {
      edge,
      stops: ['#f8dc98', '#e6b45c', '#cc9240', '#a8702a'],
      farStops: ['#96682a', '#ae8040', '#c09450'],
      farEar: { dx: 3.4, dy: 0.5, color: '#4a3018' },
      shade: 'rgba(70,40,14,0.16)',
      pattern: (c, body) => {
        // せなかは こく、おなか・のどは 白
        ctx.fillStyle = vgrad(ctx, -34, -6, ['rgba(160,84,16,0.34)', 'rgba(160,84,16,0)']);
        ctx.fillRect(-110, -40, 230, 34);
        ctx.fillStyle = vgrad(ctx, -6, 12, ['rgba(252,244,226,0)', 'rgba(252,244,226,0.8)', 'rgba(252,244,226,0)']);
        ctx.fillRect(-110, -6, 230, 18);
        shape(ctx, [[-66, -9], [-56, -7], [-48, 0], [-44, 10], [-50, 6], [-56, -1], [-66, -5]], 'rgba(252,244,226,0.8)', null);
        // うめの 花の わ（どう・かた・もも）。せなかで 大きく、わきへ 小さく。まんなかは すこし こい 色、まわりに くろい かけらが 4〜5こ
        scatter(body, 7.6, 621, (x, y) => (x > -50 && x < 58 && y < 2 ? (y < -14 ? 1.12 : y < -4 ? 0.94 : 0.76) : 0), (x, y, v, r) => {
          const rr = (1.9 + r() * 0.6) * v;
          shape(ctx, ell(x, y, rr * 0.8, rr * 0.7, 10), 'rgba(176,110,40,0.5)', null);
          const n = 4 + Math.floor(r() * 2);
          const a0 = r() * 6;
          for (let k = 0; k < n; k++) {
            if (r() < 0.12) continue;
            const a = a0 + (k / n) * PI * 2;
            shape(ctx, ell(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.9, (1.05 + r() * 0.35) * v, (0.7 + r() * 0.25) * v, 8, a + PI / 2), black, null);
          }
        });
        // べたの 点（あたま・くび・あし・おなか・しっぽ）
        scatter(body, 4.4, 622, (x, y) => (x <= -50 || x >= 58 || y >= 2 ? (x < -70 ? 0.5 : 0.85) : 0), (x, y, v, r) => shape(ctx, ell(x, y, (0.9 + r() * 0.5) * v, (0.8 + r() * 0.4) * v, 8, r() * 3), black, null));
        // かお: 口の まわり・あごは 白
        shape(ctx, [H.L(22, -1.4), H.L(13, -1), H.L(6, -4), H.L(-2, -11.6), H.L(5, -13.6), H.L(14, -11), H.L(22, -7)], 'rgba(252,246,232,0.94)', null);
        shape(ctx, ell(...H.L(4.6, 7.4), 3.4, 1.6, 12, -0.3), 'rgba(252,246,232,0.6)', null);
      },
      furs: [
        { n: 560, len: 1.8, dir: flow(6, -62), color: 'rgba(110,70,24,0.22)', seed: 623 },
        { n: 380, len: 1.8, dir: flow(6, -62), color: 'rgba(255,244,214,0.3)', seed: 624 },
      ],
      face: () => {
        // みみ（うちがわは うすい 色。くろく ぬると 目の ように 見える）
        shape(ctx, ell(...H.L(-4.6, 11.8), 2.1, 2.3, 10), 'rgba(250,232,196,0.7)', null);
        stroke(ctx, [H.L(-8.2, 10.8), H.L(-6.8, 14.6), H.L(-3.8, 15.6)], 'rgba(40,24,10,0.7)', 1);
        muzzleMarks(ctx, H, { nose: '#c87e70', size: 0.85, mw: 0.6 });
        fierceEye(ctx, H.L(5.4, 4.6), 2.1, { iris: '#c8b04a', brow: '#d49a44', tilt: 0.34 });
        stroke(ctx, [H.L(7.2, 3.4), H.L(10, 0.8), H.L(11.6, -1.6)], 'rgba(30,16,8,0.6)', 0.6);
        for (const [a, b] of [[19, -2.6], [16.6, -3.2], [14.2, -3.4], [18, -5], [15.6, -5.4]]) disc(ctx, ...H.L(a, b), 0.38, 'rgba(40,24,14,0.75)');
        const [wx, wy] = H.L(17, -4);
        whiskers(ctx, wx, wy, [[-9, -1.6, 0.4], [-10, 1, 0.2], [-9, 3.6, -0.2], [-7, 5.6, -0.4]], 'rgba(255,255,255,0.92)', 0.3);
      },
    });
  },
};

// オオカミ（真横・左むき・あるく）: 長い あしと 大きな 足、ふかい むねと ほそい こし。あたまは かたの 高さで 前へ。
// はいいろに ちゃ・くろが まじる 毛（せなかは こい）、たれた ふさふさの しっぽ（先は くろ）、長い 口先、きいろい 目。
// しばいぬと ちがい、あしが 長く あたまが 大きく、目が するどい
const WOLF = (() => {
  const G = 46;
  const H = head({ at: [-61, -31], r: [12, 11], d: 8, ml: 20, mr: [7.4, 4.8], drop: 3.6, ears: [{ kind: 'point', a: -5, b: 8, w: 8.6, h: 12.6, lean: -1 }] });
  return quad({
    G, head: H,
    trunk: [[-27, -9, 18, 20], [6, -13, 30, 11], [33, -11, 13, 14], [-27, -25, 12, 6]],
    neck: [[-32, -17, 13.4], [-47, -24, 10.6], [-58, -29, 10]],
    nF: foreLeg([-31, -6, 10.6], G, [14, -18, -1], [6.2, 3.7, 3.2]),
    fF: foreLeg([-25, -6, 9.6], G, [30, 14, 1], [5.8, 3.5, 3]),
    nH: hindLeg([34, -9, 13], G, [-8, 48, 1], [6.6, 3.5, 3]),
    fH: hindLeg([28, -9, 12], G, [-38, 32, -1], [6.2, 3.3, 2.8]),
    paw: [9.6, 3.6], pawH: [9, 3.4],
  });
})();
const wolf = {
  group: 'dog', level: 1, similar: ['dog', 'fox', 'hyena'],
  box: [-96, -54, 62, 49],
  draw(ctx) {
    const edge = '#2e2a26';
    const H = WOLF.head;
    const fdir = flow(8, -54);
    // しっぽ（たれる。ふさふさ、先は くろ）
    const T = snake([[40, -18], [48, -10], [52, 4], [53, 18], [51, 29]], [7, 10.4, 12, 10.6, 5], 30);
    const tailDraw = () => {
      shape(ctx, T.outline, lgrad(ctx, 44, -16, 54, 32, ['#8a8478', '#a09a8c', '#7a7468', '#2a2622']), null);
      furFlow(ctx, T.outline, 300, 4, PI / 2 - 0.1, 'rgba(40,36,32,0.4)', 601, 0.35);
      furFlow(ctx, T.outline, 220, 4, PI / 2 - 0.1, 'rgba(236,228,212,0.4)', 602, 0.3);
      volume(ctx, T.outline, { dark: 0.16, wide: 3 });
      const ring = [...T.up, T.outline[T.up.length + 1], ...T.down.slice().reverse()];
      fuzz(ctx, ring, () => PI / 2 - 0.1, (t) => (t > 0.36 && t < 0.64 ? '#2a2622' : 'rgba(110,104,94,0.9)'), 240, 4.4, 603, 0.5);
    };
    paint(ctx, WOLF, {
      edge,
      stops: ['#d6d0c2', '#aaa496', '#868072', '#646058'],
      farStops: ['#5e5a52', '#7e786c', '#96907f'],
      farEar: { dx: 3.4, dy: 0.6, color: '#4a443c' },
      behind: tailDraw,
      shade: 'rgba(40,36,30,0.16)',
      pattern: (c, body) => {
        // せなかの こい 毛（くびから しっぽの つけねまで）と かたの くろい 毛先
        ctx.fillStyle = vgrad(ctx, -40, 0, ['rgba(40,36,32,0.5)', 'rgba(40,36,32,0.24)', 'rgba(40,36,32,0)']);
        ctx.fillRect(-100, -50, 200, 50);
        // くら形の こい 毛（かたから こしへ。わきへ 下がる）
        shape(ctx, [[-40, -32], [-22, -34], [10, -28], [40, -28], [44, -16], [28, -12], [8, -15], [-12, -8], [-24, -4], [-34, -14]], 'rgba(34,30,26,0.16)', null);
        // おなか・あしは クリーム〜うすい ちゃ
        ctx.fillStyle = vgrad(ctx, -4, 14, ['rgba(232,220,196,0)', 'rgba(232,220,196,0.75)']);
        ctx.fillRect(-100, -4, 200, 60);
        // わきの ちゃいろ
        shape(ctx, ell(2, -8, 30, 7, 20), 'rgba(170,130,84,0.2)', null);
        // かお: 口先・ほお・のどは 白っぽい、ひたいと はなすじは こい
        shape(ctx, [H.L(26, -1), H.L(16, -2), H.L(6, -1), H.L(-2, -5), H.L(-12, -9), H.L(-14, -16), H.L(-2, -14), H.L(10, -11), H.L(22, -8), H.L(27, -5)], 'rgba(244,238,224,0.9)', null);
        stroke(ctx, [H.L(24, 1.4), H.L(12, 3), H.L(2, 7)], 'rgba(50,44,38,0.3)', 3);
        shape(ctx, ell(...H.L(3, 5.4), 3.4, 1.8, 12, -0.3), 'rgba(244,238,224,0.75)', null);
      },
      furs: [
        { n: 700, len: 2.8, dir: fdir, color: 'rgba(36,32,28,0.3)', seed: 604 },
        { n: 560, len: 2.6, dir: fdir, color: 'rgba(250,244,230,0.36)', seed: 605 },
      ],
      face: () => {
        // みみ（うちがわは うすい 色の 毛）
        const E = H.earShapes[0];
        shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2 - 1], E[1].map((v, i) => v + [1, 0.6][i]), E[2].map((v, i) => v + [0.4, 2.4][i]), E[3].map((v, i) => v + [-1.2, 0.6][i])], 'rgba(60,52,44,0.75)', null);
        // ほおの 毛の ふさ（下うしろへ）
        fuzz(ctx, [H.L(-2, -10), H.L(-8, -9), H.L(-13, -4)], () => 0.9, () => 'rgba(226,218,200,0.9)', 40, 3.4, 606, 0.45);
        // くびの まわりの ふさ毛（のどから むねへ）
        fuzz(ctx, [[-52, -16], [-46, -8], [-42, 0], [-40, 8]], () => 1.25, (t) => (t < 0.5 ? 'rgba(226,218,200,0.9)' : 'rgba(170,162,146,0.9)'), 90, 4.6, 607, 0.5);
        fuzz(ctx, [[-50, -36], [-40, -34], [-30, -32]], () => 0.5, () => 'rgba(60,54,48,0.8)', 50, 3.6, 608, 0.45);
        muzzleMarks(ctx, H, { size: 1.15 });
        fierceEye(ctx, H.L(4, 3.2), 2.1, { iris: '#e0b030', brow: '#77716a', tilt: 0.3 });
        const [wx, wy] = H.L(21, -3.4);
        whiskers(ctx, wx, wy, [[-7, 1, 0.2], [-7, 3, 0]], 'rgba(30,24,20,0.5)', 0.25);
      },
    });
  },
};

// タヌキ（真横・左むき・あるく）: ずんぐりした からだと みじかい くろい あし、ふとい しっぽ（しまは ない）。
// 目の まわりが くろい（左右は はなれ、はなすじは くろく ない）。ほおに 長い 毛。ちゃ〜はいいろの ぼさぼさの 毛
const TANUKI = (() => {
  const G = 36;
  const H = head({ at: [-41, -12], r: [10.6, 9.6], d: 14, ml: 9.6, mr: [5.8, 3.6], drop: 2.8, ears: [{ kind: 'round', a: -3.4, b: 9.6, rx: 3.1, ry: 3.3 }] });
  return quad({
    G, head: H,
    trunk: [[-18, -5, 15.6, 15.6], [6, -6, 24, 14.6], [25, -5, 14.6, 15]],
    neck: [[-22, -9, 12.6], [-33, -11, 11]],
    nF: foreLeg([-21, 6, 7.4], G, [10, -18, -1], [5, 3.3, 2.7]),
    fF: foreLeg([-15, 6, 7], G, [28, 14, 1], [4.8, 3.1, 2.5]),
    nH: hindLeg([26, 5, 9.6], G, [-6, 44, 1], [5.4, 3.3, 2.7]),
    fH: hindLeg([19, 5, 9], G, [-36, 30, -1], [5, 3.1, 2.5]),
    paw: [6.6, 2.7],
  });
})();
const raccoonDog = {
  group: 'dog', level: 1, similar: ['raccoon', 'fox', 'redPanda'],
  box: [-66, -28, 62, 39],
  draw(ctx) {
    const edge = '#3a2c20';
    const H = TANUKI.head;
    const G = TANUKI.G;
    const black = 'rgba(34,26,20,0.95)';
    const fdir = flow(10, -36);
    let topE = null;
    let botE = null;
    paint(ctx, TANUKI, {
      edge,
      stops: ['#dccfb2', '#b4a282', '#8c7a5e', '#665644'],
      farStops: ['#2a2018', '#2a2018', '#1e1812'],
      farEar: { dx: 3, dy: 0.4, color: '#2a2018' },
      behind: () => bushyTail(ctx, [[32, -8], [43, -3], [50, 9], [51, 21]], [7, 11, 12, 6.4], { stops: ['#a89678', '#8c7a5e', '#4a3c2e'], fz: '#7a6850', tip: [0.8, '#2e241a'], seed: 631, len: 4.4 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -30, 38, 34, true);
        botE = edgeOf(body, -14, 20, 17, false, 14, -2);
        // せなかの くろい 毛先（かたに こい もよう）
        ctx.fillStyle = vgrad(ctx, -24, -2, ['rgba(40,30,22,0.5)', 'rgba(40,30,22,0)']);
        ctx.fillRect(-80, -30, 160, 28);
        // くろい あし
        sock(ctx, TANUKI.nF, 1, black, 12, 6.6, G);
        sock(ctx, TANUKI.nH, 1, black, 12, 6.6, G);
        // かお: 口先と まゆは 白っぽい、目の まわりは くろ（ほおへ ひろがる）
        shape(ctx, [H.L(18, -1), H.L(10, 1.6), H.L(6, 0), H.L(0, -6), H.L(8, -7), H.L(16, -5)], 'rgba(240,232,214,0.9)', null);
        shape(ctx, ell(...H.L(3, 5.4), 4.6, 1.8, 12, -0.4), 'rgba(240,232,214,0.75)', null);
        // （たれ目形: 目から ほおへ ななめ下に ひろがる。ひたい・はなすじには かからない ので 左右が はなれる）
        shape(ctx, [H.L(7, 2.4), H.L(4, 3.6), H.L(1, 2.6), H.L(-3, -1.6), H.L(-5.6, -6), H.L(-2, -7.4), H.L(3, -4.6), H.L(6.6, -0.4)], black, null);
      },
      furs: [
        { n: 620, len: 3.2, dir: fdir, color: 'rgba(40,30,22,0.32)', seed: 632, w: 0.34 },
        { n: 460, len: 3, dir: fdir, color: 'rgba(250,240,220,0.36)', seed: 633 },
      ],
      shade: 'rgba(0,0,0,0.1)',
      toes: 'rgba(130,120,110,0.55)',
      face: () => {
        // ぼさぼさの ふち（せなか・おなか）と ほおの 長い 毛
        if (topE) fuzz(ctx, topE, () => 0.5, () => 'rgba(70,56,42,0.8)', 150, 3.4, 634, 0.45);
        if (botE) fuzz(ctx, botE, () => 1.2, () => 'rgba(120,104,84,0.8)', 70, 2.2, 635, 0.4);
        fuzz(ctx, [H.L(-2, -8), H.L(-7, -6), H.L(-10, -1), H.L(-10, 4)], () => 1.2, (t) => (t < 0.5 ? 'rgba(230,220,200,0.9)' : 'rgba(150,134,110,0.9)'), 70, 4.4, 636, 0.5);
        shape(ctx, ell(...H.L(-3.4, 9.6), 1.7, 1.9, 10), 'rgba(60,46,34,0.8)', null);
        muzzleMarks(ctx, H, { size: 1.1 });
        mEye(ctx, ...H.L(3.4, 1.8), 1.5, { iris: '#3a2410', pr: 0.6, ring: 'rgba(0,0,0,0.9)' });
        disc(ctx, ...H.L(3.9, 2.3), 0.4, 'rgba(255,255,255,0.8)');
      },
    });
  },
};

// ホッキョクグマ（真横・左むき・のっしのっしと あるく）: 長い くびと 小さな あたま、まっすぐな はなすじ。こしが かたより 高い。
// ぜんしんが 白い 毛（かげは クリーム〜うすい 青はいいろ）、くろい はな・目、小さな みみ。大きな 足（ゆきや こおりの 上を あるく）
const POLAR = (() => {
  const G = 46;
  const H = head({ at: [-79, -7], r: [10.6, 9.2], d: 9, ml: 16, mr: [7.4, 5.2], drop: 0.6, ears: [{ kind: 'round', a: -5.4, b: 9.6, rx: 2.7, ry: 2.7 }] });
  return quad({
    G, head: H,
    // v0.21.3 直し: どうが うすく 長い 板だった。ふかさ ÷ 長さ（かた〜しり）を 0.6 くらいに（おなかは じめん 近くまで たれ、こしが いちばん 高い）
    trunk: [[-26, -3, 23, 26], [8, -5, 34, 26], [38, -8, 25, 29]],
    neck: [[-36, -8, 21], [-55, -8.6, 15.6], [-71, -7.6, 11.4]],
    nF: foreLeg([-30, 6, 16], G, [8, -16, -1], [12.6, 9.4, 6.8]),
    fF: foreLeg([-21, 6, 15], G, [28, 14, 1], [12, 9, 6.4]),
    nH: hindLeg([41, 4, 19], G, [-4, 36, 1], [13.6, 9.6, 6.8]),
    fH: hindLeg([31, 4, 18], G, [-34, 28, -1], [13, 9, 6.4]),
    paw: [15.6, 6.2], pawH: [16.6, 6],
    tail: [[61, -4, 4.4], [65, 3, 3.2]],
  });
})();
const polarBear = {
  group: 'bear', level: 1, similar: ['bear', 'blackBear', 'panda'],
  box: [-106, -40, 72, 49],
  draw(ctx) {
    const edge = '#6e6756';
    const H = POLAR.head;
    const fdir = flow(10, -68);
    let topE = null;
    let botE = null;
    paint(ctx, POLAR, {
      edge,
      stops: ['#fffef8', '#f7f0dc', '#e8dfc4', '#d0c7aa'],
      light: [0.3, 0.08],
      farStops: ['#b4ae9a', '#c8c2ae', '#d6d0bc'],
      farEar: { dx: 3, dy: 0.4, color: '#c8c2ae' },
      shade: 'rgba(96,104,124,0.26)',
      claws: ['#2a2622', 1.8, 0.9],
      bulge: 'rgba(255,255,255,0.5)',
      toes: 'rgba(110,104,90,0.6)',
      vol: { dark: 0.12, wide: 5, light: 0.04 },
      pattern: (c, body) => {
        topE = edgeOf(body, -40, 52, 46, true);
        botE = edgeOf(body, -16, 24, 20, false, 20, 2);
        // 白い 毛の かげ: おなかと からだの 下は うすい 青はいいろ、わきに クリーム
        // （おなか・くびの 下・あしの うちがわは 青はいいろの かげ、せなかと わきは クリーム）
        ctx.fillStyle = vgrad(ctx, 2, 26, ['rgba(110,122,146,0)', 'rgba(110,122,146,0.3)', 'rgba(110,122,146,0.12)']);
        ctx.fillRect(-110, 2, 220, 50);
        shape(ctx, ell(8, -8, 42, 14, 20), 'rgba(238,220,168,0.28)', null);
        shape(ctx, ell(-58, 0, 18, 4, 16, 0.05), 'rgba(110,122,146,0.1)', null);
        // かた・ももの まるみ（ひろい ぼかした 光）
        for (const [x, y, r] of [[-28, -8, 22], [40, -12, 26], [8, -22, 26]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // かた・ももの うしろの かげ（肉の もりあがり）
      },
      furs: [
        { n: 900, len: 3.4, dir: fdir, color: 'rgba(104,110,120,0.26)', seed: 641, w: 0.32 },
        { n: 400, len: 3.2, dir: fdir, color: 'rgba(170,150,96,0.22)', seed: 645 },
        { n: 420, len: 3, dir: fdir, color: 'rgba(255,255,255,0.6)', seed: 642 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.45, () => 'rgba(206,198,176,0.9)', 130, 2.6, 643, 0.4);
        // 足の うらがわの 長い 毛、くろい つめ
        // 足の うしろに かかる 長い 毛
        for (const J of [POLAR.nF, POLAR.nH]) {
          const [x, y, r] = J[J.length - 1];
          fuzz(ctx, [[x + r, y - 6], [x + r + 0.6, y], [x + r, 45]], () => 1.9, () => 'rgba(216,208,186,0.95)', 26, 3, 646, 0.45);
        }
        shape(ctx, ell(...H.L(-5.4, 10.4), 1.5, 1.5, 10), 'rgba(150,140,120,0.7)', null);
        muzzleMarks(ctx, H, { size: 1.2, mouth: 'rgba(40,34,28,0.85)' });
        mEye(ctx, ...H.L(6, 3.4), 1.4, { iris: '#1a120c', pr: 0.6, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(60,54,44,0.8)' });
      },
    });
  },
};

// ツキノワグマ（真横・左むき・あるく）: ぜんしんが くろい 毛（つやの 光で 立体に）。むねに 白い みかづきの もよう
// （あたまを すこし 上げて のどの 下に 見せる）。大きく まるい みみ、うす茶の 口先。かたは もりあがらない（ヒグマとの ちがい）
const TSUKI = (() => {
  const G = 44;
  const H = head({ at: [-57, -28], r: [11, 10.4], d: 2, ml: 11.6, mr: [7, 5.2], drop: 2.2, ears: [{ kind: 'round', a: -4.6, b: 11, rx: 4.6, ry: 4.6 }] });
  return quad({
    G, head: H,
    trunk: [[-25, -8, 19, 19.6], [6, -8, 29, 17.6], [31, -7, 17.6, 18.6]],
    neck: [[-31, -14, 14.6], [-43, -20, 12.6], [-52, -25, 11.4]],
    nF: foreLeg([-28, -1, 12], G, [8, -18, -1], [9, 6.4, 5]),
    fF: foreLeg([-21, -1, 11.4], G, [28, 14, 1], [8.6, 6, 4.8]),
    nH: hindLeg([32, 0, 14], G, [-4, 38, 1], [9.6, 6.4, 5]),
    fH: hindLeg([24, 0, 13.2], G, [-34, 28, -1], [9, 6, 4.8]),
    paw: [11.6, 5], pawH: [13, 4.8],
    tail: [[47, -6, 3.4], [50, -1, 2.6]],
  });
})();
const blackBear = {
  group: 'bear', level: 2, similar: ['bear', 'polarBear', 'panda'],
  box: [-80, -46, 63, 49],
  draw(ctx) {
    const edge = '#0c0c0e';
    const H = TSUKI.head;
    const fdir = flow(10, -48);
    let topE = null;
    let botE = null;
    paint(ctx, TSUKI, {
      edge,
      stops: ['#62626a', '#2e2e34', '#18181c', '#0e0e10'],
      light: [0.32, 0.1],
      farStops: ['#0e0e10', '#141416', '#1a1a1e'],
      farEar: { dx: 3.6, dy: 0.5, color: '#141416' },
      shade: 'rgba(0,0,0,0.25)',
      shadeLight: 'rgba(160,166,186,0.08)',
      bulge: 'rgba(170,176,196,0.22)',
      toes: 'rgba(120,120,130,0.5)',
      claws: ['#d8d2c2', 1.8],
      vol: { dark: 0.2, wide: 4, light: 0.05 },
      pattern: (c, body) => {
        topE = edgeOf(body, -36, 44, 40, true);
        botE = edgeOf(body, -14, 20, 17, false, 18, 2);
        // つやの 光（せなか・かた・こし）
        for (const [x, y, r, a] of [[-24, -18, 16, 0.2], [8, -20, 22, 0.16], [32, -18, 15, 0.18], [-54, -34, 9, 0.2]]) {
          ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(190,196,216,${a})`, 'rgba(190,196,216,0)']);
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // むねの 白い みかづき（のどの 下から むねの 前へ）
        // （むねの 前の ふちに そう 白い 帯。ふちの 上に 太い 帯を 引くと、からだの 中の 半分だけが 見える）
        band(ctx, [[-45.6, -8], [-43, -1], [-39, 5.6], [-33, 10.6], [-27, 12.6]], [0.6, 5, 6.4, 5, 0.6], '#f6f2e6');
        // うす茶の 口先
        shape(ctx, [H.L(21, 2.4), H.L(12, 3), H.L(7, 0.6), H.L(6, -4.4), H.L(12, -6.4), H.L(21, -5)], 'rgba(196,160,116,0.95)', null);
      },
      furs: [
        { n: 700, len: 3, dir: fdir, color: 'rgba(160,166,186,0.2)', seed: 652 },
        { n: 500, len: 3, dir: fdir, color: 'rgba(0,0,0,0.4)', seed: 653 },
      ],
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.45, () => 'rgba(20,20,24,0.9)', 130, 2.8, 654, 0.45);
        shape(ctx, ell(...H.L(-4.4, 10.8), 2.6, 2.6, 10), 'rgba(70,62,60,0.8)', null);
        muzzleMarks(ctx, H, { size: 1.2, mouth: 'rgba(20,12,8,0.9)' });
        mEye(ctx, ...H.L(5.4, 3.4), 1.5, { iris: '#4a3018', pr: 0.55, ring: 'rgba(0,0,0,0.9)', lid: 'rgba(110,110,120,0.5)' });
      },
    });
  },
};

// レッサーパンダ（真横・左むき・あるく）: あかちゃいろの せなかと くろい おなか・あし。白い かおに 目の 下の ちゃいろい すじ。
// 白い ふちの さんかくの みみ。しまもようの 太く 長い しっぽ
const REDPANDA = (() => {
  const G = 34;
  const H = head({ at: [-39, -14], r: [11, 10.4], d: 10, ml: 6.6, mr: [5.6, 4], drop: 2.6, ears: [{ kind: 'point', a: -4.4, b: 8, w: 8.6, h: 8.4, lean: -1.6 }] });
  return quad({
    G, head: H,
    trunk: [[-18, -5, 13.6, 14], [4, -6, 22, 13], [22, -5, 13.6, 14]],
    neck: [[-22, -9, 11.6], [-31, -12, 10.6]],
    nF: foreLeg([-20, 5, 7.6], G, [10, -16, -1], [5.8, 4.6, 4.2]),
    fF: foreLeg([-16, 5, 7.2], G, [24, 12, 1], [5.6, 4.4, 4]),
    nH: hindLeg([22, 4, 9.4], G, [-6, 40, 1], [6.2, 4.6, 4.2]),
    fH: hindLeg([18, 4, 8.8], G, [-32, 28, -1], [5.8, 4.4, 4]),
    paw: [6.6, 3.8],
  });
})();
const redPanda = {
  group: 'redpanda', level: 1, similar: ['raccoonDog', 'raccoon', 'fox'],
  box: [-58, -34, 92, 37],
  draw(ctx) {
    const edge = '#4a1c0a';
    const H = REDPANDA.head;
    const G = REDPANDA.G;
    const black = 'rgba(30,20,16,0.96)';
    const fdir = flow(10, -32);
    let topE = null;
    paint(ctx, REDPANDA, {
      edge,
      stops: ['#f6a060', '#dc6a2c', '#bc4e1c', '#8e3814'],
      farStops: ['#201612', '#201612', '#181210'],
      farEar: { dx: 3.4, dy: 0.5, color: '#3a1e12' },
      behind: () => bushyTail(ctx, [[30, -7], [44, -9], [58, -6], [71, 0], [84, 5]], [9, 12.6, 13, 12, 7], { stops: ['#c8581e', '#d8742e', '#c86024', '#7a3414'], ring: 'rgba(120,48,16,0.9)', rings: [[0.16, 0.26], [0.38, 0.48], [0.6, 0.7], [0.82, 0.9]], fz: '#d8742e', dark: 'rgba(90,30,8,0.35)', lightC: 'rgba(255,214,160,0.4)', tip: [0.93, '#4a2010'], seed: 661, len: 4 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -28, 34, 31, true);
        // おなかと あしは くろ（わきの 下から）
        ctx.fillStyle = vgrad(ctx, 0, 9, ['rgba(30,20,16,0)', 'rgba(30,20,16,0.96)']);
        ctx.fillRect(-28, 0, 62, 50);
        sock(ctx, REDPANDA.nF, 1, black, 10.4, 6.6, G);
        sock(ctx, REDPANDA.nH, 1, black, 10.4, 6.6, G);
        // かお: 白い 口先・ほお・まゆ。目の 下から 口の はしへ ちゃいろい すじ
        shape(ctx, [H.L(16.6, 2), H.L(10, 4), H.L(6, 2), H.L(2, -2), H.L(-3, -3), H.L(-7, -7), H.L(-2, -10), H.L(6, -9.6), H.L(13, -7), H.L(17, -3)], '#fbf6ec', null);
        shape(ctx, ell(...H.L(4.6, 6), 3, 1.9, 12, -0.5), '#fbf6ec', null);
        band(ctx, [H.L(4, 2.4), H.L(3, -1.6), H.L(4, -5.6), H.L(7, -8.6)], [1.2, 2.2, 2, 0.8], 'rgba(170,76,30,0.95)');
      },
      furs: [
        { n: 520, len: 2.8, dir: fdir, color: 'rgba(110,36,8,0.3)', seed: 662 },
        { n: 380, len: 2.6, dir: fdir, color: 'rgba(255,214,160,0.36)', seed: 663 },
      ],
      shade: 'rgba(0,0,0,0.1)',
      toes: 'rgba(130,120,110,0.5)',
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.5, () => 'rgba(170,70,26,0.85)', 110, 2.6, 664, 0.45);
        // みみ: 白い ふちと うちがわの 白い 毛
        const E = H.earShapes[0];
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], '#fbf6ec', 1.5);
        stroke(ctx, [E[0], E[1], E[2], E[3], E[4]], edge, 0.4);
        shape(ctx, [[(E[0][0] + E[4][0]) / 2, (E[0][1] + E[4][1]) / 2], [E[1][0] + 1.4, E[1][1] + 0.6], [E[2][0] + 0.6, E[2][1] + 2.6], [E[3][0] - 1.4, E[3][1] + 0.8]], 'rgba(250,244,232,0.85)', null);
        fuzz(ctx, [H.L(-3, -10), H.L(-8, -7), H.L(-10, -2)], () => 1.2, () => 'rgba(250,244,232,0.9)', 40, 3.2, 665, 0.45);
        muzzleMarks(ctx, H, { size: 1.15 });
        mEye(ctx, ...H.L(4.4, 3.2), 1.5, { iris: '#2a180c', pr: 0.6, ring: 'rgba(0,0,0,0.9)' });
        disc(ctx, ...H.L(4.9, 3.7), 0.4, 'rgba(255,255,255,0.8)');
        const [wx, wy] = H.L(12, -2.6);
        whiskers(ctx, wx, wy, [[-7, 0.6, 0.2], [-6.6, 2.6, 0]], 'rgba(255,255,255,0.9)', 0.25);
      },
    });
  },
};

// アライグマ（真横・左むき・あるく）: せなかを まるめ、こしが 高い。目の まわりの くろい マスク（左右が つながり、めの あいだに くろい すじ）。
// 白い まゆと 口先。しっぽに くろい わが 4〜7本。長い ゆびの まえあしで ものを つかむ。白い ふちの みみ
const RACCOON = (() => {
  const G = 36;
  const H = head({ at: [-39, -3], r: [10, 9], d: 16, ml: 9, mr: [5, 3.2], drop: 2.8, ears: [{ kind: 'round', a: -3.4, b: 9, rx: 3.1, ry: 3.5 }] });
  return quad({
    G, head: H,
    trunk: [[-18, -3, 13.6, 14.6], [4, -8, 22, 15], [23, -9, 15.6, 17.6]],
    neck: [[-22, -5, 11], [-32, -4, 9.8]],
    nF: foreLeg([-20, 7, 7.2], G, [10, -18, -1], [4.8, 3.1, 2.5]),
    fF: foreLeg([-14, 7, 6.8], G, [28, 14, 1], [4.6, 2.9, 2.3]),
    nH: hindLeg([25, 3, 10.4], G, [-6, 44, 1], [5.6, 3.3, 2.7]),
    fH: hindLeg([18, 3, 9.8], G, [-36, 30, -1], [5.2, 3.1, 2.5]),
    paw: [5, 2.2], pawH: [8.6, 2.4],
  });
})();
const raccoon = {
  group: 'raccoon', level: 2, similar: ['raccoonDog', 'redPanda', 'lemur'],
  box: [-64, -30, 70, 39],
  draw(ctx) {
    const edge = '#34302a';
    const H = RACCOON.head;
    const black = 'rgba(28,24,20,0.96)';
    const fdir = flow(12, -34);
    let topE = null;
    paint(ctx, RACCOON, {
      edge,
      stops: ['#dad4c6', '#aaa494', '#847e70', '#5e584e'],
      farStops: ['#5a544a', '#6e685c', '#847e70'],
      farEar: { dx: 3, dy: 0.4, color: '#4a443c' },
      behind: () => bushyTail(ctx, [[34, -8], [46, -3], [56, 8], [62, 21]], [7, 10.6, 10.6, 5.6], { stops: ['#a8a292', '#b4ae9e', '#a09a8a', '#3a342c'], ring: 'rgba(34,28,24,0.95)', rings: [[0.14, 0.24], [0.34, 0.44], [0.54, 0.64], [0.74, 0.84]], fz: '#a8a292', tip: [0.92, '#2a2420'], seed: 671, len: 4 }),
      pattern: (c, body) => {
        topE = edgeOf(body, -28, 36, 32, true);
        ctx.fillStyle = vgrad(ctx, -28, -4, ['rgba(36,32,28,0.5)', 'rgba(36,32,28,0)']);
        ctx.fillRect(-80, -30, 160, 26);
        ctx.fillStyle = vgrad(ctx, 2, 12, ['rgba(236,228,210,0)', 'rgba(236,228,210,0.6)']);
        ctx.fillRect(-80, 2, 160, 40);
        // かお: 白い 口先と まゆ、くろい マスク（目から ほおへ）、はなすじの くろい すじ
        shape(ctx, [H.L(17, 1.6), H.L(9, 3.6), H.L(5, 1), H.L(0, -6.6), H.L(7, -7.6), H.L(15, -5)], '#f6f1e6', null);
        shape(ctx, [H.L(8, 5.6), H.L(2, 7.6), H.L(-4, 6.6), H.L(-5, 4.6), H.L(2, 5), H.L(7.6, 4)], '#f6f1e6', null);
        shape(ctx, [H.L(8.6, 3.4), H.L(4, 5), H.L(-2, 4.4), H.L(-7, 0), H.L(-9, -6), H.L(-4, -7.6), H.L(2, -4.6), H.L(7, -1)], black, null);
        band(ctx, [H.L(16, 2.6), H.L(11, 4.6), H.L(6, 6.4), H.L(1, 8.6)], [1, 1.5, 1.6, 1.2], 'rgba(40,34,30,0.85)');
      },
      furs: [
        { n: 560, len: 3, dir: fdir, color: 'rgba(30,26,22,0.32)', seed: 672, w: 0.34 },
        { n: 420, len: 2.8, dir: fdir, color: 'rgba(252,246,232,0.36)', seed: 673 },
      ],
      shade: 'rgba(30,26,22,0.14)',
      face: () => {
        if (topE) fuzz(ctx, topE, () => 0.5, () => 'rgba(60,54,46,0.8)', 130, 3, 674, 0.45);
        fuzz(ctx, [H.L(-4, -8), H.L(-8, -5), H.L(-10, 0)], () => 1.2, () => 'rgba(226,220,204,0.9)', 50, 3.6, 675, 0.45);
        // みみ（白い ふち）
        const E = H.earShapes[0];
        stroke(ctx, E.slice(9, 16).concat(E.slice(0, 2)), 'rgba(246,241,230,0.95)', 1.1);
        shape(ctx, ell(...H.L(-3.4, 8.8), 1.6, 2, 10), 'rgba(50,44,38,0.8)', null);
        // 長い ゆび（まえあし）
        // 長い ゆび 5本（まえあし。手のひらから ひろがる）
        const [fx] = RACCOON.nF[3];
        for (const [dx, dy] of [[-9.6, 0.2], [-10, -1.4], [-9.4, -2.8], [-8, -3.9], [-5.6, -4.6]]) {
          stroke(ctx, [[fx - 3.4, 34.2], [fx + dx, 35.6 + dy]], edge, 1.7, false);
          stroke(ctx, [[fx - 3.4, 34.2], [fx + dx, 35.6 + dy]], '#8c867a', 1, false);
        }
        muzzleMarks(ctx, H, { size: 1.1 });
        mEye(ctx, ...H.L(2.6, 1.4), 1.5, { iris: '#2a180c', pr: 0.6, ring: 'rgba(0,0,0,0.9)' });
        disc(ctx, ...H.L(3.1, 1.9), 0.42, 'rgba(255,255,255,0.85)');
        const [wx, wy] = H.L(13, -2.6);
        whiskers(ctx, wx, wy, [[-7, 0.6, 0.2], [-6.6, 2.6, 0]], 'rgba(255,255,255,0.9)', 0.25);
      },
    });
  },
};

// ブチハイエナ（真横・左むき・あるく）: かたが 高く、こしへ 下がる せなか。太い くびと 大きな あたま（ほねを かみくだく つよい あご）。
// まるい みみ、砂色の からだに こげちゃいろの まだら、くろっぽい 口先と あしの 先、みじかい しっぽ（先は くろい ふさ）。くびの うしろに みじかい たてがみ
const HYENA = (() => {
  const G = 46;
  // v0.21.3 直し: あたまが 大きすぎた。あたまの 長さは かた〜しりの 3わり強に して、太い くびを 前へ 長めに
  const H = head({ at: [-64, -39], r: [10, 9.4], d: 12, ml: 10.6, mr: [7, 5.4], drop: 2.6, ears: [{ kind: 'round', a: -4, b: 9, rx: 3.2, ry: 3.8 }] });
  return quad({
    G, head: H,
    trunk: [[-25, -13, 20, 22], [6, -9, 28, 14.6], [30, -4, 13.6, 14.6], [-25, -30, 12, 6]],
    neck: [[-31, -23, 16.6], [-46, -31, 14], [-58, -36.6, 11.6]],
    nF: foreLeg([-30, -8, 12], G, [12, -16, -1], [8, 5.4, 5]),
    fF: foreLeg([-26, -8, 11.4], G, [26, 12, 1], [7.6, 5.2, 4.8]),
    nH: hindLeg([30, 0, 11.6], G, [-8, 44, 1], [7, 4.6, 4.2]),
    fH: hindLeg([26, 0, 11], G, [-34, 30, -1], [6.6, 4.4, 4]),
    paw: [8.6, 4.4], pawH: [7.8, 4],
    tail: [[40, -6, 3.4], [45, 3, 3], [46, 11, 3.2]],
  });
})();
const hyena = {
  group: 'hyena', level: 2, similar: ['wolf', 'dog', 'lion'],
  box: [-90, -54, 56, 49],
  draw(ctx) {
    const edge = '#3e2e1c';
    const H = HYENA.head;
    const G = HYENA.G;
    const dark = 'rgba(58,38,22,0.8)';
    const fdir = flow(8, -58);
    let topE = null;
    paint(ctx, HYENA, {
      edge,
      stops: ['#ecd9ae', '#cdb07c', '#aa8c5c', '#806642'],
      farStops: ['#6a5236', '#806844', '#3a2c20'],
      farEar: { dx: 3.6, dy: 0.5, color: '#5a4630' },
      shade: 'rgba(60,40,20,0.16)',
      pattern: (c, body) => {
        topE = edgeOf(body, -56, -8, 24, true);
        ctx.fillStyle = vgrad(ctx, -4, 12, ['rgba(244,232,206,0)', 'rgba(244,232,206,0.6)', 'rgba(244,232,206,0)']);
        ctx.fillRect(-100, -4, 200, 16);
        // こげちゃいろの まだら（ふぞろいな 形。くび・どう・ももに。あしは 小さく）
        scatter(body, 7.4, 681, (x, y) => (x > -46 && x < 46 ? (y > 8 ? 0.6 : 1) : 0), (x, y, v, r) => {
          if (r() < 0.14) return;
          shape(ctx, ell(x, y, (1.6 + r() * 1.5) * v, (1.2 + r() * 1.1) * v, 9, r() * 3), dark, null);
        });
        // あしの 先は くろっぽい
        sock(ctx, HYENA.nF, 2, 'rgba(48,34,24,0.8)', 9, 8.6, G);
        sock(ctx, HYENA.nH, 2, 'rgba(48,34,24,0.8)', 8, 7.8, G);
        // 口先は くろっぽい（目の 前から はなまで）
        shape(ctx, [H.L(21, 2.4), H.L(12.6, 4), H.L(6, 2), H.L(4.6, -3), H.L(8, -7.6), H.L(15.6, -7), H.L(21.4, -4)], 'rgba(46,32,24,0.86)', null);
      },
      furs: [
        { n: 600, len: 2.4, dir: fdir, color: 'rgba(70,48,24,0.26)', seed: 682 },
        { n: 420, len: 2.4, dir: fdir, color: 'rgba(255,246,222,0.32)', seed: 683 },
      ],
      face: () => {
        // くびの うしろの みじかい たてがみ、しっぽの 先の くろい ふさ
        if (topE) fuzz(ctx, topE, () => -0.5, () => 'rgba(96,72,44,0.9)', 110, 4, 684, 0.5);
        const tuft = [[43, 8], [48.6, 9], [50, 15], [47.6, 20.6], [43.6, 19.6], [42, 14]];
        shape(ctx, tuft, '#2e2218', null);
        fuzz(ctx, [...tuft, tuft[0]], () => PI / 2, () => '#2e2218', 40, 3, 685, 0.5);
        shape(ctx, ell(...H.L(-3.8, 8.9), 1.9, 2.3, 10), 'rgba(90,66,44,0.75)', null);
        muzzleMarks(ctx, H, { size: 1.1, mouth: 'rgba(10,6,4,0.9)', mw: 0.6 });
        fierceEye(ctx, H.L(4.4, 3.2), 1.7, { iris: '#7a5a2a', brow: '#b89868', tilt: 0.25 });
      },
    });
  },
};

// ミーアキャット（左むき・うしろあしと しっぽで まっすぐ 立つ）: 見はりの すがた。目の まわりが くろい。せなかに うすい よこじま。
// ほそい しっぽの 先が くろい。うす茶の 毛、おなかは 毛が まばらで うすい 色。まえあしは むねの 前に たらす
const MEERKAT = (() => {
  const G = 44;
  const H = head({ at: [-6, -40], r: [8.6, 8], d: 8, ml: 7.4, mr: [4.6, 2.9], drop: 2.4, ears: [{ kind: 'round', a: -4.4, b: 3.4, rx: 2.3, ry: 2.6 }] });
  return {
    G, head: H,
    arm: [[-5, -15, 4.4], [-10, -3, 3], [-9.6, 7, 2.5], [-11.6, 10, 2]],
    armFar: [[-8, -16, 4], [-13.6, -5, 2.8], [-13.6, 5, 2.4], [-15.6, 8, 1.9]],
    leg: [[4, 23, 9.6], [-6, 33, 5], [-4, 41, 3]],
    legFar: [[1, 24, 8.6], [-10, 33, 4.6], [-9, 41, 2.8]],
    tail: [[9, 31, 4.4], [19, 39.6, 3.4], [31, 42, 2.8], [43, 41.6, 2.2], [52, 40, 1.8]],
    body: null,
  };
})();
MEERKAT.body = [
  { e: [1, -4, 11.6, 25, 0.08] }, // どう（まっすぐ 立つ）
  { e: [3, 20, 13, 14], k: 9 }, // こし
  ...chain([[-1, -24, 8.6], [-4, -33, 7.6]], 6), // くび
  ...MEERKAT.head.parts,
  ...chain(MEERKAT.arm, 3),
  ...chain(MEERKAT.leg, 5), { c: [-4, 41, 3, -15, 42, 2.2], k: 2 },
  ...chain(MEERKAT.tail, 3),
];
MEERKAT.far = [...chain(MEERKAT.armFar, 2), ...chain(MEERKAT.legFar, 3), { c: [-9, 41, 2.8, -19, 42, 2.1], k: 2 }];
const meerkat = {
  group: 'mongoose', level: 1, similar: ['lemur', 'squirrel', 'raccoon'],
  box: [-30, -52, 58, 47],
  draw(ctx) {
    const edge = '#4a3a22';
    const H = MEERKAT.head;
    const body = blob(MEERKAT.body);
    const far = blob(MEERKAT.far, { all: true });
    ground(ctx, 12, 44.6, 38);
    farLegs(ctx, far, ['#9a8058', '#a88c62', '#b89a6e'], edge, -18, 44);
    const fdir = (x, y) => (y > 36 && x > 12 ? 0.1 : PI / 2 + 0.05);
    coat(ctx, body, {
      stops: ['#f4e2b8', '#dcc090', '#bc9c68', '#96784a'],
      light: [0.3, 0.2],
      pattern: () => {
        // せなか（右がわ）は こく、おなか（左がわ）は うすい 色で 毛が まばら
        ctx.fillStyle = lgrad(ctx, -10, 0, 14, 0, ['rgba(250,240,214,0.75)', 'rgba(250,240,214,0)', 'rgba(110,84,50,0.3)']);
        ctx.fillRect(-12, -26, 30, 62);
        // せなかの うすい よこじま（かたから こしまで）
        for (let k = 0; k < 9; k++) {
          const y = -16 + k * 4.6;
          band(ctx, [[2 + k * 0.2, y + 1.4], [8 + k * 0.3, y], [14 + k * 0.4, y + 1]], [0.5, 1.5, 0.4], 'rgba(100,72,40,0.5)');
        }
        // しっぽの 先は くろい
        ctx.fillStyle = lgrad(ctx, 36, 42, 50, 40, ['rgba(40,28,18,0)', 'rgba(40,28,18,0.95)']);
        ctx.fillRect(34, 34, 24, 12);
        // 目の まわりの くろ、口先と ほおは 白っぽい
        shape(ctx, [H.L(13, 1.6), H.L(8, 2.6), H.L(4, 0), H.L(-2, -5), H.L(4, -6.6), H.L(11, -5)], 'rgba(250,244,228,0.85)', null);
        shape(ctx, ell(...H.L(3.4, 2.6), 3.6, 2.5, 12, -0.3), 'rgba(40,28,18,0.92)', null);
        legShade(ctx, MEERKAT.arm.slice(1), 'rgba(80,60,30,0.16)');
      },
      furs: [
        { n: 420, len: 2, dir: fdir, color: 'rgba(96,70,36,0.28)', seed: 691 },
        { n: 300, len: 2, dir: fdir, color: 'rgba(255,248,226,0.34)', seed: 692 },
      ],
      vol: { dark: 0.13, wide: 3, light: 0.06 },
      edge,
    });
    // みみ（小さく くろっぽい。あたまの よこ）
    shape(ctx, ell(...H.L(-4.4, 3.2), 1.7, 2.1, 10), 'rgba(50,36,24,0.9)', null);
    muzzleMarks(ctx, H, { size: 1.1 });
    mEye(ctx, ...H.L(3.4, 2.8), 1.6, { iris: '#3a2412', pr: 0.6, ring: 'rgba(0,0,0,0.9)' });
    disc(ctx, ...H.L(3.9, 3.3), 0.42, 'rgba(255,255,255,0.85)');
    // まえあしの つめ、うしろあしの ゆび
    for (const dx of [-1.4, 0, 1.4]) stroke(ctx, [[-11.6 + dx * 0.5, 11], [-12.4 + dx, 13.4]], '#3a2c1c', 0.5, false);
    for (const k of [0.9, 0.6, 0.3]) stroke(ctx, [[-4 - 11 * k, 40.6], [-4 - 11 * k - 0.6, 43.4]], 'rgba(74,58,34,0.6)', 0.45);
  },
};

export const SPECIES = {
  cheetah,
  leopard,
  wolf,
  raccoonDog,
  polarBear,
  blackBear,
  redPanda,
  raccoon,
  hyena,
  meerkat,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  cheetah: [[-59, -31], [4, -18], [-32, 20], [66, 20]],
  leopard: [[8, -14], [-40, 18], [-74, -16], [86, 16]],
  raccoonDog: [[-38, -10], [-22, 26], [4, -8], [48, 8]],
  polarBear: [[10, -16], [-58, -12], [-42, 42], [-98, -4]],
  blackBear: [[-40, 3], [8, -10], [-61, -39], [-24, -24]],
  redPanda: [[4, -12], [-42, -18], [58, -6], [-40, -26]],
  raccoon: [[-41, -4], [48, 0], [-26, 34], [-38, -13]],
  hyena: [[-25, -34], [6, -8], [-50, -40], [-78, -40]],
  meerkat: [[6, 28], [-10, -43], [10, -4], [50, 40]],
  wolf: [[-30, 30], [4, -22], [53, 14], [-62, -24]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
