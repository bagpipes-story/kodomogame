// catalog/animal12.js — どうぶつの ずかん画: ウシ・ウマ・サイ・マメジカの なかま 10種（v0.21.12。30種を 足して 120種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal13.js を 1つに まとめる。
// きまり（v0.21.0〜v0.21.11 で 決まった こと）:
// - 見分けポイント（i18n/zukan/animal.js の marks）を 先に 決めて その とおりに 描く。オスと メスで ちがう 種類は オス
// - 種類ごとに 先に 資料で 実物の 比率（かたの 高さ・からだの 長さ・むねの ふかさ・つの）を しらべ、その 数字を コメントに 書いてから 組む
// - からだは animal9.js（v0.21.9）と 同じ 組み方: どうは 角を まるめた 多角形 1つ、かた・ももの 筋肉は どうの りんかくの 一部。
//   まえあしは むねの 線の ひじ から（前うで → 小さな まえひざ → 細く まっすぐな 管 → 球節 → ひづめ）、
//   うしろあしは わきばらの ひざ → すね → うしろへ とがる とび節 → ほぼ 垂直の 細い 管。見える ふしは 小さく（関節が 多く 見えない ように）
// - くびは かたの 上に ひろく のり、あたまへ ほそく なる（くびを むねと 同じ 太さの つつに しない）。むねは ふかく、おなかは わきばらへ 上がる
// - ひづめは かたの 下・こしの 下に おく（4本を おなかの 下に あつめない）。強い けものは 強そうに、でも ずんぐりの つつには しない
// - 似た 種類（ウマと ロバ、スイギュウと アフリカスイギュウ など）は、図鑑の 見分け方を ひと目で わかる 大きさ・こさで 描く
//   （開発者の 指摘「パッと見て ジャガーと ヒョウの 違いが わからん」）。ギャラリーの 小さな カード（はば 250）で 見くらべて たしかめる
// - 口は とじる。毛・たてがみは からだの ふちから はえる（ふちから はなれて 浮かない。根もとは ふちの すこし 内がわ）

import {
  PI, ell, shape, stroke, disc, oval, within,
  vgrad, hgrad, lgrad, rgrad, seeded, bbox, resample,
  volume, snake, furFlow, mEye, blob, chain,
} from '../draw.js';
import {
  groundShadow, openEdge, hoof, hoofAt, farLegs, legShade, bellyShade, bulge, toe, hoofSpan, G,
} from './animal3.js';
import { fuzz, lock } from './animal2.js';

// ---------- 部品（この ファイルだけ。animal9.js と 同じ もの） ----------

// 角を まるめる（チャイキン法。とじた 多角形）
const roundPoly = (pts, n = 2) => {
  let P = pts;
  for (let k = 0; k < n; k++) {
    const Q = [];
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i];
      const [bx, by] = P[(i + 1) % P.length];
      Q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    P = Q;
  }
  return P;
};

// まえあし: E = ひじ [x, y]、footX = 足を おく x、r = [ひじ, まえひざ, 管, 球節, 足先] の 半径。
//   o.kf = ひじ〜球節の うち 前うでの わりあい、o.kx = ひざを 前後に ずらす、o.pl = つなぎの 高さ、o.past = 球節が 足先より うしろに ある 量
function fore(E, footX, r, o = {}) {
  const fy = G - r[4];
  const F = [footX + (o.past ?? 1.6), fy - (o.pl ?? 4.6)];
  const kf = o.kf ?? 0.54;
  const K = [E[0] + (F[0] - E[0]) * kf + (o.kx ?? 0), E[1] + (F[1] - E[1]) * kf];
  const mix = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  return [
    [E[0], E[1], r[0]], [...mix(K, E, 0.22), r[1] * 0.95], [K[0], K[1], r[1]],
    [...mix(K, F, 0.28), r[2]], [...mix(K, F, 0.8), r[2]], [F[0], F[1], r[3]], [footX, fy, r[4]],
  ];
}
// うしろあし: S = ひざ [x, y]、K = とび節 [x, y]、r = [ひざ, とび節, 管, 球節, 足先] の 半径
function hind(S, K, footX, r, o = {}) {
  const fy = G - r[4];
  const F = [footX + (o.past ?? 1.6), fy - (o.pl ?? 4.6)];
  const mix = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  return [
    [S[0], S[1], r[0]], [...mix(S, K, 0.6), (r[0] * 0.4 + r[1] * 0.75)], [K[0], K[1], r[1]],
    [...mix(K, F, 0.28), r[2]], [...mix(K, F, 0.8), r[2]], [F[0], F[1], r[3]], [footX, fy, r[4]],
  ];
}
// とび節の うしろの とがり（かかとの ほね）
const hockTip = (J) => {
  const [x, y, r] = J[2];
  return { c: [x, y, r * 0.9, x + r * 0.95, y - r * 1.1, r * 0.5], k: 1.2 };
};
// あしの 部品（blob）: つけねの 筋肉の かたまり root [x, y, r] から 関節の 列へ
const legParts = (root, J, k = 2.4, isHind = false) => [
  { c: [root[0], root[1], root[2], J[0][0], J[0][1], J[0][2]], k: 6 },
  ...chain(J, k), ...(isHind ? [hockTip(J)] : []),
];

// 四つあしの からだを ぬる 手順: かげ → うしろに ある もの（しっぽ など）→ むこうの あし → からだ（ぬり → もよう → 毛なみ → まるみ → ふち）→ ひづめ
function quad(ctx, Q, o) {
  const body = blob(Q.body);
  const far = blob(Q.far, { all: true });
  groundShadow(ctx, o.shadow[0], o.shadow[1]);
  o.behind?.(body);
  farLegs(ctx, far, o.farStops, o.edge, o.farY0 ?? -10);
  if (o.farPattern) for (const l of far) within(ctx, l, () => o.farPattern(l));
  const H = o.hoofs;
  if (H) for (const [J, len, r] of H.far) hoofAt(ctx, far, ...hoofSpan(J, len, r), H.h, H.farColor ?? H.color, { split: H.split ?? true });
  shape(ctx, body, o.fill, null);
  if (o.pattern) within(ctx, body, () => o.pattern(body));
  for (const f of o.furs ?? []) furFlow(ctx, body, f.n, f.len, f.dir, f.color, f.seed, f.w ?? 0.26, f.spread ?? 0.35);
  volume(ctx, body, o.vol ?? { dark: 0.15, wide: 4, light: 0.08 });
  shape(ctx, body, null, o.edge, 0.55);
  if (H) for (const [J, len, r] of H.near) hoof(ctx, body, ...hoofSpan(J, len, r), H.h, H.color, { split: H.split ?? true });
  return { body, far };
}

// つの（芯に そって 先へ ほそく なる）
function tine(ctx, pts, w, fill, edge, lw = 0.4, tip = 0.18) {
  const ws = pts.map((_, i) => w * (1 - (i / (pts.length - 1)) * (1 - tip)));
  const s = snake(pts, ws, 18);
  shape(ctx, s.outline, fill, edge, lw);
  return s;
}
// つのの わ（ふしの すじ）: 芯の 点 i0〜i1 の あいだに n 本、芯に 直角
function rings(ctx, pts, w, i0, i1, n, color, lw = 0.45) {
  const P = resample(pts, 40);
  const a = Math.round((i0 / (pts.length - 1)) * 39);
  const b = Math.round((i1 / (pts.length - 1)) * 39);
  for (let k = 0; k < n; k++) {
    const i = Math.min(38, a + Math.round(((b - a) * (k + 0.5)) / n));
    const [x, y] = P[i];
    const [x2, y2] = P[i + 1];
    const l = Math.hypot(x2 - x, y2 - y) || 1;
    const nx = -(y2 - y) / l;
    const ny = (x2 - x) / l;
    const ww = w * (1 - (i / 39) * 0.8) * 0.95;
    stroke(ctx, [[x - nx * ww, y - ny * ww], [x + nx * ww * 0.2 + (x2 - x) * 0.3, y + ny * ww * 0.2 + (y2 - y) * 0.3], [x + nx * ww, y + ny * ww]], color, lw);
  }
}
// たて線 x と りんかくの まじわる y の うち y0 に いちばん 近い もの
function nearEdgeY(poly, x, y0) {
  let best = y0;
  let bd = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((ax - x) * (bx - x) > 0 || ax === bx) continue;
    const y = ay + ((by - ay) * (x - ax)) / (bx - ax);
    if (Math.abs(y - y0) < bd) { bd = Math.abs(y - y0); best = y; }
  }
  return best;
}
// りんかくに そった 線（x0〜x1 を n こ。y0f(x) = だいたいの 高さ）を、ふちから d だけ 内がわ（下が ＋）に
const edgeLine = (poly, x0, x1, y0f, n, d) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    out.push([x, nearEdgeY(poly, x, y0f(x)) + d]);
  }
  return out;
};
// 毛の ふさ（たてがみ・長い 毛の すそ）: 根もとの 線 base（からだの ふちの 内がわ）から ang の むきへ len の 毛。
// ふちが ぎざぎざの かたまりを ぬり、中に 毛の すじ。ふちの 線は ぎざぎざの ところだけ（根もとに 線を 出さない）
function fringe(ctx, base, len, ang, seed, cols, edge, { taper = true, lw = 0.45, streak = 'rgba(0,0,0,0.35)', light = 'rgba(255,255,255,0.18)' } = {}) {
  const r = seeded(seed);
  const P = base;
  const tips = [];
  const angAt = typeof ang === 'function' ? ang : () => ang;
  const lenAt = typeof len === 'function' ? len : () => len;
  for (let i = P.length - 1; i >= 0; i--) {
    const t = i / (P.length - 1);
    const L = lenAt(t) * (taper ? Math.sin(PI * (0.12 + t * 0.76)) : 1) * (0.75 + r() * 0.45);
    const a = angAt(t) + (r() - 0.5) * 0.25;
    tips.push([P[i][0] + Math.cos(a) * L, P[i][1] + Math.sin(a) * L, 1]);
    if (i > 0) {
      const mx = (P[i][0] + P[i - 1][0]) / 2;
      const my = (P[i][1] + P[i - 1][1]) / 2;
      tips.push([mx + Math.cos(a) * L * 0.55, my + Math.sin(a) * L * 0.55]);
    }
  }
  const poly = [...P, ...tips];
  const a0 = angAt(0.5);
  const L0 = lenAt(0.5);
  shape(ctx, poly, lgrad(ctx, P[0][0], P[0][1], P[0][0] + Math.cos(a0) * L0, P[0][1] + Math.sin(a0) * L0, cols), null);
  furFlow(ctx, poly, P.length * 8, L0 * 0.5, () => a0, streak, seed + 1, 0.3, 0.25);
  furFlow(ctx, poly, P.length * 4, L0 * 0.4, () => a0, light, seed + 2, 0.25, 0.25);
  stroke(ctx, tips, edge, lw);
  return poly;
}
// 葉っぱの かたち（中心 x, y、長さ l、はば w、むき a ラジアン）
function leaf(x, y, l, w, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const P = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const u = (t - 0.5) * l;
    const v = Math.sin(PI * t) * w * 0.5;
    P.push([x + u * c - v * s, y + u * s + v * c]);
  }
  for (let i = 11; i > 0; i--) {
    const t = i / 12;
    const u = (t - 0.5) * l;
    const v = -Math.sin(PI * t) * w * 0.5;
    P.push([x + u * c - v * s, y + u * s + v * c]);
  }
  return P;
}

// ========== ロバ（オス・真横・左むき・ゆっくり あるく） ==========
// ウマより ずっと 長い みみ（あたまの 長さの 4わり。先が くろく、うちがわの ふちが しろい）。みじかく まっすぐ たった たてがみ（たれない）。
// はなづら・目の まわり・おなかが しろい。せなかの くろい すじと、かたを たてに よこぎる くろい すじ（じゅうじの かたち）。
// しっぽは ウシの ように 先だけ ふさ。ウマより 小さく、からだの わりに あたまが 大きい。くびは ウマより よこに 近く、あたまは ひくめ
// 資料（オーストラリア・ニュージーランドの ロバの 本・トルコの 品種の しらべ など）: き甲の 高さ 92〜123センチ。からだの 長さは き甲の 高さと
// ほぼ 同じ（オスで 3% 長い）。あたまの 長さは き甲の 高さの 48%（ウマより 大きい）。みみは 20センチ いじょう（あたまの 4わり）
// → この 絵: き甲の 高さ 76、どう（むねの 先〜しり）80、むねの ふかさ 34、あし（ひじ〜じめん）42、あたま 36、みみ 15
const DONKEY = (() => {
  const RF = [4.6, 3, 2.15, 2.6, 2.3];
  const RH = [6, 3.1, 2.25, 2.6, 2.3];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-21, 1], -27, RF, { kx: -0.6 });
  const farF = fore([-13, 1], -7, sm(RF), { kx: 0.4 });
  const nearH = hind([30, -4], [43, 18.6], 43.6, RH, {});
  const farH = hind([22, -4], [27, 19.2], 24.6, sm(RH), {});
  const torso = roundPoly([[-22, -33], [-8, -32], [10, -31], [26, -31.4], [37, -31.6], [44, -27], [47, -18], [45, -8], [38, -3], [26, 0], [10, 3.2], [-6, 4], [-20, 3], [-29, -3], [-33, -13], [-31, -25]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-20, -15, 10.6, 15.6, 0.2], k: 6 }, // かたの 筋肉
      { e: [34, -17, 11.6, 14, -0.25], k: 6 }, // ももの 筋肉
      // くび（かたの 上に ひろく のり、あたまへ ほそく なる。上の 線は まっすぐ、ウマより よこに ねる）
      { p: [[-14, -33], [-24, -38], [-33, -44.6], [-41, -50.6], [-46, -50], [-48, -44], [-45, -37], [-40, -29], [-34, -19], [-30, -9], [-20, -14]], k: 6 },
      // あたま（大きく 長い。ひたいは ひろく、はなすじは まっすぐ、ほおは まるく 大きい。ひくめに 前・下へ）
      { p: [[-40, -55.6], [-47.6, -57.4], [-54.6, -50], [-60.6, -40], [-65.6, -31], [-68.6, -24], [-69, -18.4], [-66, -14.4], [-61, -14], [-56, -18.6], [-50.6, -26.6], [-45, -34.4], [-41.6, -42], [-39.6, -50]], k: 3 },
      { e: [-44.6, -39.6, 7, 8.6, 0.3], k: 3 }, // ほお（あごの ほね）
      ...legParts([-20, -9, 8], nearF), toe(nearF, 2.6, 2.3),
      ...legParts([33, -13, 10], nearH, 2.4, true), toe(nearH, 2.6, 2.3),
    ],
    far: [...legParts([-12, -9, 7], farF), toe(farF, 2.4, 2.1), ...legParts([25, -13, 9], farH, 2.4, true), toe(farH, 2.4, 2.1)],
  };
})();
// みみ（つけね (x, y) から ang の むきへ 長さ len、はば w の 木の葉形）
function donkeyEar(x, y, len, w, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const P = [];
  const prof = [[0, -0.42], [0.18, -0.5], [0.45, -0.46], [0.72, -0.32], [0.9, -0.14], [1, 0], [0.9, 0.12], [0.7, 0.26], [0.45, 0.36], [0.18, 0.4], [0, 0.34]];
  for (const [u, v] of prof) P.push([x + c * u * len - s * v * w, y + s * u * len + c * v * w]);
  return P;
}
const donkey = {
  group: 'horse', level: 1, similar: ['horse', 'zebra', 'llama'],
  box: [-71, -79, 54, 47],
  draw(ctx) {
    const edge = '#2a2420';
    const DK = '#2a221c';
    const earAng = -PI / 2 - 0.42;
    // むこうの みみ（すこし うしろ・こい 色）
    const farEar = donkeyEar(-40.6, -56.6, 17, 6, earAng + 0.22);
    shape(ctx, farEar, '#5e544c', edge, 0.4);
    const { body } = quad(ctx, DONKEY, {
      edge, shadow: [-36, 58],
      farStops: ['#6a5e56', '#8a7e74', '#b8aea4'], farY0: -6,
      fill: lgrad(ctx, -10, -40, 10, 44, ['#a39a90', '#958b81', '#877d73', '#7a7068']),
      hoofs: { near: [[DONKEY.nearF, 2.6, 2.3], [DONKEY.nearH, 2.6, 2.3]], far: [[DONKEY.farF, 2.4, 2.1], [DONKEY.farH, 2.4, 2.1]], h: 4.4, color: ['#3a3430', '#141210'], split: false },
      behind: () => {
        // ウシの ような しっぽ（みじかい 毛の ほそい しっぽの 先に くろい ふさ。とび節の 上まで）
        const tail = snake([[42, -29], [47, -24], [49.4, -14], [50, -2], [50.4, 6]], [2.4, 2, 1.7, 1.5, 1.3], 20);
        shape(ctx, tail.outline, '#877d73', edge, 0.4);
        lock(ctx, 50.4, 4, PI / 2 + 0.04, 13, 3.6, DK, 0.12);
        lock(ctx, 49.6, 5, PI / 2 + 0.2, 11, 2.4, '#3a3028', 0.1);
      },
      pattern: () => {
        // おなか・あしの うちがわは しろ（おなかの 線に そって やわらかく）
        // （下の はしで ぼかす。はしを 作ると あしの とちゅうに よこの 線が 出る）
        ctx.fillStyle = vgrad(ctx, -10, 16, ['rgba(244,240,232,0)', 'rgba(244,240,232,0.85)', 'rgba(244,240,232,0.92)', 'rgba(244,240,232,0)']);
        ctx.fillRect(-36, -10, 90, 26);
        // あしは 下へ すこし うすく
        ctx.fillStyle = vgrad(ctx, 4, 40, ['rgba(214,206,196,0)', 'rgba(214,206,196,0.55)']);
        ctx.fillRect(-120, 4, 240, 40);
        // せなかの くろい すじ（たてがみの うしろ 〜 しっぽの つけね）と かたの よこじま（じゅうじ）
        stroke(ctx, [[-20, -32.6], [-6, -31.6], [12, -30.8], [28, -31], [40, -30.4]], 'rgba(42,34,28,0.75)', 2.2);
        stroke(ctx, [[-16, -32.4], [-16.6, -26], [-17.8, -19], [-19, -13]], 'rgba(42,34,28,0.6)', 2.4);
        // かた・ももの まるみ と 筋肉の さかい
        bulge(ctx, -18, -20, 12, 'rgba(250,244,236,0.2)');
        bulge(ctx, 33, -20, 12, 'rgba(250,244,236,0.18)');
        stroke(ctx, [[25, -27], [23, -16], [25, -7]], 'rgba(60,50,40,0.08)', 3);
        bellyShade(ctx, -4, 6, '60,50,40', 0.12);
        // はなづら（しろ）と 目の まわりの しろい わ、口の まわりの はいいろ
        shape(ctx, [[-56.6, -30], [-61.6, -33], [-66.6, -30.4], [-69.6, -24], [-70, -17], [-66, -13], [-60, -13], [-55, -17.6], [-54, -24]], 'rgba(246,242,236,0.95)', null);
        shape(ctx, ell(-55.4, -41.6, 4.4, 3.6, 16, -0.6), 'rgba(246,242,236,0.75)', null);
        legShade(ctx, [DONKEY.nearF.slice(2), DONKEY.nearH.slice(2)], 'rgba(40,32,26,0.16)', 'rgba(255,255,255,0.18)');
      },
      furs: [
        { n: 380, len: 1.5, dir: (x, y) => (y > -6 ? PI / 2 : x < -22 && y < -30 ? 0.95 : 0.14), color: 'rgba(60,50,42,0.18)', seed: 1201, w: 0.22 },
        { n: 240, len: 1.5, dir: (x, y) => (y > -6 ? PI / 2 : 0.14), color: 'rgba(255,250,240,0.2)', seed: 1202, w: 0.22 },
      ],
      vol: { dark: 0.14, wide: 3.6, light: 0.08 },
    });
    // たてがみ（みじかく まっすぐ 上へ たつ。くびの 上の ふちの すこし 内がわから。先は くろ）
    const crest = [[-43.6, -53.6], [-38, -49], [-32, -44.4], [-26, -40], [-20, -36], [-14, -33.6]];
    fringe(ctx, crest, (t) => 4.6 - t * 1.6, (t) => -PI / 2 - 0.55 + t * 0.35, 1203, ['#3a3028', '#1e1814'], edge, { taper: false, lw: 0.45, streak: 'rgba(0,0,0,0.45)', light: 'rgba(200,190,176,0.25)' });
    // 手前の みみ（長く、先が くろい。うちがわの ふちは しろい）
    const ear = donkeyEar(-44.6, -56, 18, 6.4, earAng);
    shape(ctx, ear, lgrad(ctx, -44, -56, -50, -73, ['#958b81', '#877d73', '#2a221c']), null);
    within(ctx, ear, () => {
      shape(ctx, donkeyEar(-44.2, -56.6, 14, 3.4, earAng + 0.04), 'rgba(250,246,240,0.85)', null);
      shape(ctx, donkeyEar(-44, -57, 12.4, 2, earAng + 0.05), 'rgba(160,136,126,0.6)', null);
      shape(ctx, ell(-50.6, -72.4, 3.4, 3.6, 12), '#1e1814', null);
    });
    stroke(ctx, ear.slice(1, 10), edge, 0.45);
    // はなの あな・口・目
    oval(ctx, -67, -21.4, 1, 1.8, '#3a302a', null, 0, -0.5);
    stroke(ctx, [[-69, -15.6], [-64.6, -15.4], [-60.4, -16.6]], 'rgba(40,30,24,0.6)', 0.45);
    mEye(ctx, -55.4, -41.6, 2, { iris: '#2a1a10', pupil: 'bar', pr: 0.72, lid: 'rgba(30,22,16,0.85)' });
  },
};

// ========== アフリカスイギュウ（ケープバッファロー・オス・真横・左むき・ゆっくり あるく） ==========
// ひたいで くっついて かぶとの ように なる つの（ボス）。つのは よこへ 下がって から 前・上へ まがり、先は 上・うちを むく
// （横から 見ると あたまの よこで 「U」の かたちに 下がって 上がる）。つのの 下に たれた 大きな みみ（ふちに 長い 毛）。
// くろく 毛の すくない からだ。スイギュウ（アジア）の つのは うしろへ ねた 三日月で、からだは はいいろ ― ここが 見分け方
// 資料（Animal Diversity Web・ウィキペディア・Ultimate Ungulate など）: かたの 高さ 1.0〜1.7メートル（ケープ 140〜160センチ）、
// 頭胴長 1.7〜3.4メートル（ケープ 240〜340センチ）→ かたの 高さ ÷ 頭胴長 ≒ 0.5。オスの つのは 根もとで くっついて ボスに なる。
// みみは 大きく たれ、ふちに 長い 毛。→ この 絵: かたの 高さ 84、あたま〜しり 150、むねの ふかさ 46、あし（ひじ〜じめん）38
const AFBUF = (() => {
  const RF = [6.6, 4.8, 3.8, 4.4, 4.2];
  const RH = [8.6, 4.8, 3.8, 4.4, 4.2];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-34, 6], -40, RF, { kx: -0.3, pl: 4.4 });
  const farF = fore([-23, 6], -20, sm(RF), { kx: 0.2, pl: 4.4 });
  const nearH = hind([50, 2], [60, 22], 60, RH, { pl: 4.4 });
  const farH = hind([40, 2], [44, 22.6], 41, sm(RH), { pl: 4.4 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-30, -44], [-14, -42], [8, -38], [32, -36.6], [48, -36], [58, -30], [62, -18], [60, -5], [53, 2], [40, 4], [22, 7], [2, 8.6], [-18, 8], [-34, 5], [-44, -3], [-48, -16], [-46, -30], [-40, -40]]) },
      { e: [-32, -14, 15, 20, 0.15], k: 8 }, // かたの 筋肉
      { e: [50, -14, 14, 17, -0.2], k: 8 }, // ももの 筋肉
      ...chain([[-36, -24, 16], [-46, -24, 14.6], [-54, -25, 12.6]], 7), // くび（太く みじかく、あたまは せなかより すこし 低く 前へ）
      // あたま（ウシの あたま。スイギュウより みじかく ふかい。はなすじは まっすぐ、はなづらは ひろく 四角い）
      { p: [[-52, -40], [-58, -42], [-66, -40.6], [-71, -34], [-75, -28], [-78.6, -22], [-81, -17], [-81.6, -12], [-80, -8], [-76, -6], [-70, -6.4], [-64, -9], [-58, -14], [-54, -21], [-51, -30]], k: 3 },
      { e: [-61, -22, 9.6, 10.4], k: 3 }, // ほお（あごの ほね。大きい）
      ...legParts([-34, -4, 13], nearF), toe(nearF, 4, 4.2),
      ...legParts([50, -8, 14], nearH, 2.4, true), toe(nearH, 4, 4.2),
    ],
    far: [...legParts([-23, -4, 12], farF), toe(farF, 3.8, 4), ...legParts([40, -8, 13], farH, 2.4, true), toe(farH, 3.8, 4)],
  };
})();
// つのの 芯: ボスの よこから うしろ・下へ（目の うしろ）→ いちばん 下で 前へ まがり → 上へ（先は うしろ・上を むく）
// （v0.21.12 見なおし: はじめは つのが 小さく、みみの まわりの わに 見えて ビッグホーンの つのと まぎれた。
//  ボスを あたまの 上ぜんぶを おおう 大きな かぶとに、つのは 太く（根もと 10）、ほおの 下まで 下がって から 上へ はね上がる 「J」に）
const AFB_HORN = [[-58, -42], [-53.6, -37], [-52, -30], [-53, -23], [-56.6, -17.4], [-61.6, -15], [-65.6, -17.4], [-67.6, -23], [-67.4, -30], [-65, -36]];
const AFB_BOSS = [[-73, -38], [-70, -44], [-63, -48.6], [-55, -48.6], [-49, -45], [-47, -40], [-51, -36.6], [-58, -36], [-66, -36.4]];
const africanBuffalo = {
  group: 'bovid', level: 2, similar: ['waterBuffalo', 'bison', 'cow'],
  box: [-84, -53, 70, 47],
  draw(ctx) {
    const edge = '#0e0e10';
    const hornFill = (x0, y0, x1, y1) => lgrad(ctx, x0, y0, x1, y1, ['#4a4642', '#2e2c2a', '#1c1b1a']);
    // むこうの つの（すこし 上・うしろ。ボスの うしろから 先だけ 見える）
    tine(ctx, AFB_HORN.map(([x, y]) => [x + 5, y - 3.4]), 8.4, '#1e1d1c', 'rgba(8,8,8,0.9)', 0.35, 0.22);
    const { body } = quad(ctx, AFBUF, {
      edge, shadow: [-52, 66],
      farStops: ['#141416', '#1c1c1e', '#242426'], farY0: 0,
      fill: lgrad(ctx, -10, -42, 10, 44, ['#3c3c3e', '#2c2c2e', '#222224', '#1a1a1c']),
      hoofs: { near: [[AFBUF.nearF, 4, 4.2], [AFBUF.nearH, 4, 4.2]], far: [[AFBUF.farF, 3.8, 4], [AFBUF.farH, 3.8, 4]], h: 5.2, color: ['#3a3430', '#141210'] },
      behind: () => {
        // しっぽ（とび節まで。先に くろい ふさ）
        const tail = snake([[57, -32], [63, -27], [65.4, -15], [66, 0], [66.4, 12]], [2.6, 2.2, 1.9, 1.6, 1.4], 24);
        shape(ctx, tail.outline, '#2a2a2c', edge, 0.45);
        lock(ctx, 66.4, 10, PI / 2 + 0.05, 11, 2.8, '#0c0c0e', 0.1);
      },
      pattern: () => {
        // 毛の すくない くろい ひふの つや（かた・せなか・こし）
        bulge(ctx, -32, -28, 16, 'rgba(200,204,214,0.14)');
        bulge(ctx, 48, -26, 14, 'rgba(200,204,214,0.12)');
        bulge(ctx, 10, -30, 20, 'rgba(200,204,214,0.08)');
        bulge(ctx, -66, -26, 9, 'rgba(200,204,214,0.12)');
        bellyShade(ctx, 0, 12, '0,0,0', 0.3);
        stroke(ctx, [[-20, -34], [-18, -22], [-21, -8]], 'rgba(0,0,0,0.12)', 3.4); // かたの うしろの くぼみ
        stroke(ctx, [[38, -30], [36, -18], [38, -6]], 'rgba(0,0,0,0.12)', 3.4); // ももの 前
        legShade(ctx, [AFBUF.nearF.slice(2), AFBUF.nearH.slice(2)], 'rgba(0,0,0,0.25)', 'rgba(200,204,214,0.12)');
      },
      furs: [
        { n: 220, len: 1.4, dir: (x, y) => (y > 6 ? PI / 2 : 0.15), color: 'rgba(150,150,160,0.14)', seed: 1211, w: 0.22 },
      ],
      vol: { dark: 0.2, wide: 4.4, light: 0.1 },
    });
    // たれた 大きな みみ（つのの 下。ふちに 長い 毛）
    // （うちがわは うすい ちゃ色。くろい からだの 上でも みみの 形が 見える ように）
    const ear = [[-53.6, -27], [-48, -27.6], [-42.6, -24.6], [-38.6, -20], [-39.6, -16.4], [-45, -17], [-50.6, -21.4]];
    shape(ctx, ear, lgrad(ctx, -53, -27, -39, -16, ['#3a3a3c', '#2a2a2c']), null);
    shape(ctx, [[-51, -24.6], [-46, -24.6], [-42, -21.4], [-43, -19], [-47.6, -20.6]], 'rgba(150,118,104,0.7)', null);
    openEdge(ctx, ear, 1, 6, edge, 0.45);
    fuzz(ctx, [[-49, -19], [-45.6, -17.4], [-42, -16.6], [-39.6, -17]], () => PI / 2 + 0.4, () => '#141416', 46, 4, 1212, 0.45);
    fuzz(ctx, [[-39.6, -20], [-39, -17.4]], () => 0.6, () => '#141416', 14, 3.4, 1213, 0.45);
    // 手前の つの（ボスから よこ・下へ、ほおの 下で 前へ、上へ はね上がる）
    const H = tine(ctx, AFB_HORN, 10, hornFill(-58, -44, -62, -16), 'rgba(8,8,8,0.9)', 0.45, 0.2);
    within(ctx, H.outline, () => {
      stroke(ctx, AFB_HORN.slice(1, 8).map(([x, y]) => [x - 1.4, y - 0.8]), 'rgba(255,250,240,0.16)', 2);
      rings(ctx, AFB_HORN, 10, 0, 3.4, 7, 'rgba(0,0,0,0.35)', 0.55);
    });
    // ボス（ひたいを おおう かぶと。でこぼこの すじ）
    shape(ctx, AFB_BOSS, hornFill(-60, -48, -58, -38), 'rgba(8,8,8,0.9)', 0.45);
    within(ctx, AFB_BOSS, () => {
      const r = seeded(1214);
      for (let k = 0; k < 11; k++) {
        const x = -71 + k * 2.2 + r();
        stroke(ctx, [[x, -48 + r()], [x + 0.6, -43 + r()], [x + 0.2, -36.6]], 'rgba(0,0,0,0.4)', 0.55);
      }
      stroke(ctx, [[-69, -41], [-62, -46.4], [-54, -46.6], [-50, -43.6]], 'rgba(255,250,240,0.2)', 1.8);
    });
    // はなづら（くろく ぬれた はな）・口・目
    within(ctx, body, () => {
      shape(ctx, [[-83, -17], [-78.6, -18.4], [-76, -13], [-76.4, -7.6], [-80, -5], [-83, -8]], '#101012', null);
      stroke(ctx, [[-81.6, -7], [-77, -6.6], [-71, -7.6]], 'rgba(0,0,0,0.7)', 0.5);
      stroke(ctx, [[-73, -34], [-77, -27], [-80, -20]], 'rgba(255,255,255,0.08)', 1.6);
    });
    oval(ctx, -80.4, -14.4, 1.3, 0.8, '#000', 'rgba(255,255,255,0.12)', 0.3, 0.6);
    mEye(ctx, -72.4, -27.4, 1.9, { iris: '#2a1a10', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== ジャコウウシ（オス・真横・左むき・ゆっくり あるく） ==========
// じめんに とどく くらい 長い こげちゃの 毛（すそ）。あたまの 上の ひろい ボスから、つのが あたまの よこに はりついて 下へ まがり、
// 先で 前・上へ はね上がる（ヤクの つのは 上へ のびる）。せなかの まんなかに うすい いろの 「くら」。みじかい あしで、毛の 下に
// 見える あしさきは しろっぽい。かおは 長めで、はなの まわりは うすい いろ。しっぽは 毛に かくれて 見えない
// 資料（Animal Diversity Web・ブリタニカ・アラスカ州 など）: かたの 高さ 120〜151センチ、頭胴長 190〜230センチ（オス 200〜250）
// → かたの 高さ ÷ 頭胴長 ≒ 0.62。年を とると 外がわの 長い 毛（ガードヘア）が じめんに とどく（スカート）。オスの つのの 根もとは ボス
// → この 絵: かたの 高さ（こぶの 上まで）74、どう 92、あしは みじかく（すその 下に 9 だけ 見える）
const MUSK = (() => {
  const RF = [5.6, 4, 3.2, 3.6, 3.6];
  const RH = [7, 4, 3.2, 3.6, 3.6];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-26, 12], -32, RF, { kx: -0.2, pl: 3.6 });
  const farF = fore([-16, 12], -12, sm(RF), { kx: 0.2, pl: 3.6 });
  const nearH = hind([38, 10], [44, 26], 44, RH, { pl: 3.6 });
  const farH = hind([28, 10], [30, 26.6], 26, sm(RH), { pl: 3.6 });
  const torso = roundPoly([[-30, -30], [-16, -34], [0, -32], [18, -28.6], [34, -27.6], [46, -22], [50, -12], [48, 0], [40, 7], [20, 10], [0, 11], [-20, 10], [-32, 5], [-40, -6], [-40, -18], [-36, -26]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      ...chain([[-34, -14, 14], [-42, -11, 12], [-47, -8, 10.6]], 7), // くび（みじかく 太く、あたまは 低い）
      // あたま（長めの かお。ひたいは ボスで たいら、はなづらへ ゆるく ほそく なる）
      { p: [[-44, -22], [-50, -23], [-54.6, -18], [-58, -11], [-61, -4], [-63.4, 2], [-63.6, 6.6], [-60.6, 9.4], [-56, 9], [-52, 5], [-48, -1], [-45, -8], [-43, -15]], k: 3 },
      { e: [-49, -8, 6, 7.6], k: 3 }, // ほお
      ...legParts([-26, 2, 10], nearF), toe(nearF, 3.6, 3.6),
      ...legParts([38, 0, 12], nearH, 2.4, true), toe(nearH, 3.6, 3.6),
    ],
    far: [...legParts([-16, 2, 9], farF), toe(farF, 3.4, 3.4), ...legParts([28, 0, 11], farH, 2.4, true), toe(farH, 3.4, 3.4)],
  };
})();
const MUSK_BOSS = [[-54, -20.6], [-52.4, -25.4], [-46, -27.6], [-38.6, -26.4], [-36.6, -22.4], [-41.6, -20.8], [-48, -20.4]];
const MUSK_HORN = [[-45, -23], [-43, -18], [-44, -11.6], [-47, -6], [-51.6, -3.4], [-55.6, -4.6], [-57.6, -8.6], [-57.6, -13]];
const muskOx = {
  group: 'bovid', level: 3, similar: ['yak', 'bison', 'serow'],
  box: [-68, -38, 56, 47],
  draw(ctx) {
    const edge = '#140e0a';
    const DK = '#2a1e16';
    // むこうの つの（すこし 上・うしろ）
    tine(ctx, MUSK_HORN.map(([x, y]) => [x + 3.4, y - 2.4]), 5.2, '#5a5048', 'rgba(10,8,6,0.9)', 0.3, 0.3);
    const { body } = quad(ctx, MUSK, {
      edge, shadow: [-50, 60],
      farStops: ['#8a8278', '#b0a89c', '#d4ccc0'], farY0: 18,
      fill: lgrad(ctx, -10, -36, 10, 30, ['#4e3c2e', '#3c2c20', '#30221a', '#261a12']),
      hoofs: { near: [[MUSK.nearF, 3.6, 3.6], [MUSK.nearH, 3.6, 3.6]], far: [[MUSK.farF, 3.4, 3.4], [MUSK.farH, 3.4, 3.4]], h: 4.4, color: ['#3a3430', '#141210'] },
      pattern: () => {
        // せなかの 「くら」（うすい クリーム色。ふちは ぼかす）
        ctx.fillStyle = rgrad(ctx, 12, -30, 22, ['rgba(214,192,150,0.95)', 'rgba(200,176,136,0.7)', 'rgba(190,164,124,0)']);
        ctx.fillRect(-14, -40, 52, 26);
        // はなづらは うすい いろ
        shape(ctx, [[-58, -10], [-61, -4], [-63.4, 2], [-63.6, 6.6], [-60.6, 9.4], [-56, 9], [-55, 3], [-56, -4]], rgrad(ctx, -61, 3, 8, ['rgba(176,160,140,0.85)', 'rgba(150,134,116,0.5)', 'rgba(150,134,116,0)']), null);
        // あしさきは しろっぽい（すその 下に 見える ところ）
        ctx.fillStyle = vgrad(ctx, 24, 34, ['rgba(216,208,196,0)', 'rgba(216,208,196,0.95)']);
        ctx.fillRect(-120, 24, 240, 22);
        bulge(ctx, -18, -26, 14, 'rgba(200,170,130,0.16)');
      },
      furs: [
        { n: 520, len: 3.4, dir: (x, y) => (y > -10 ? PI / 2 : x < -34 ? 1.3 : 0.9 + (y + 30) * 0.02), color: 'rgba(10,6,4,0.35)', seed: 1221, w: 0.34, spread: 0.5 },
        { n: 300, len: 3.2, dir: (x, y) => (y > -10 ? PI / 2 : 0.9), color: 'rgba(190,160,120,0.2)', seed: 1222, w: 0.3, spread: 0.5 },
      ],
      vol: { dark: 0.2, wide: 4.4, light: 0.06 },
    });
    // じめん ちかくまで たれる 長い 毛の すそ（むね〜しり。根もとは どうの ふちの すこし 内がわ。すその 下に あしさきだけ 見える）
    const skirtBase = edgeLine(MUSK.torso, -38, 49, (x) => (x < -32 ? -4 : x > 44 ? -4 : 9), 30, -4);
    fringe(ctx, skirtBase, (t) => 22 + Math.sin(t * PI) * 6, (t) => PI / 2 + 0.18 - t * 0.3, 1223, ['#3a2a1e', '#1e140e'], edge, { taper: false, lw: 0.5, streak: 'rgba(0,0,0,0.45)', light: 'rgba(190,160,120,0.22)' });
    // のど〜むねの 長い 毛（くびの 下から たれる）
    const throat = edgeLine(body, -52, -36, (x) => (x < -46 ? 4 : 4), 10, -2.4);
    fringe(ctx, throat, (t) => 14 + t * 8, PI / 2 + 0.12, 1224, ['#3a2a1e', '#1e140e'], edge, { taper: true, lw: 0.5, streak: 'rgba(0,0,0,0.45)', light: 'rgba(190,160,120,0.22)' });
    // こぶ（かた）の 上の 毛
    fuzz(ctx, edgeLine(MUSK.torso, -30, 0, () => -34, 12, 1.4), () => -PI / 2 + 0.7, () => DK, 70, 3, 1225, 0.55);
    // ボス（ひたいの 上の ひろい つの の 根もと）と 手前の つの（あたまの よこを 下へ、先で 前・上へ）
    shape(ctx, MUSK_BOSS, lgrad(ctx, -54, -27, -38, -20, ['#b8aa94', '#8e8272', '#6a6056']), 'rgba(10,8,6,0.9)', 0.45);
    const H = tine(ctx, MUSK_HORN, 6.4, lgrad(ctx, -45, -23, -57, -12, ['#9a8e7e', '#6e6458', '#3a342e']), 'rgba(10,8,6,0.9)', 0.45, 0.24);
    within(ctx, H.outline, () => stroke(ctx, MUSK_HORN.slice(1, 6).map(([x, y]) => [x - 1.2, y]), 'rgba(255,250,240,0.2)', 1.4));
    within(ctx, MUSK_BOSS, () => stroke(ctx, [[-52, -23], [-46, -25.6], [-40, -24.6]], 'rgba(255,250,240,0.25)', 1.2));
    // はなの あな・口・目（小さい）
    oval(ctx, -62.4, 3.4, 0.8, 1.3, '#140e0a', null, 0, -0.4);
    stroke(ctx, [[-63, 8], [-59.6, 8.6], [-56.6, 8]], 'rgba(20,12,8,0.6)', 0.45);
    mEye(ctx, -52.6, -15.6, 1.5, { iris: '#1a100a', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== アルプスアイベックス（オス・真横・左むき・ゆっくり あるく） ==========
// うしろへ 大きく 弓なりに まがる とても 長い つの（オスの つのは かたの 高さ くらい。前がわに こぶの ような ふしが ならぶ）。
// あごの みじかい ひげ。がっしりした からだ（ふかい むね・太い くび）と みじかめの あし。ちゃいろ〜はいいろの 毛（むね・あしの 前は こい）。
// ヤギ（かう ヤギ）の つのは みじかく、からだは しろい ― ここが 見分け方
// 資料（グランパラディーゾ国立公園の しらべ・ウィキペディア・ハンドブック など）: オスの かたの 高さ 97.6センチ、からだの 長さ 160センチ（0.61）。
// つのは 75〜102センチ（かたの 高さと 同じ くらい）。→ この 絵: かたの 高さ 70、あたま〜しり 114、むねの ふかさ 32、あし 38、つの（芯の 長さ）68
const IBEX = (() => {
  // （v0.21.12 見なおし: あしが 長く 見えたので、どうを 4 下げて あしを みじかく、太く）
  const RF = [5.8, 3.8, 2.8, 3.3, 3];
  const RH = [7.4, 3.8, 2.9, 3.3, 3];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-22, 9], -28, RF, { kx: -0.4, pl: 4.2 });
  const farF = fore([-14, 9], -8, sm(RF), { kx: 0.3, pl: 4.2 });
  const nearH = hind([36, 4], [46, 22.6], 46.6, RH, { pl: 4.2 });
  const farH = hind([28, 4], [31.6, 23.2], 28.6, sm(RH), { pl: 4.2 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-24, -23], [-8, -22], [10, -20.6], [28, -21], [40, -21], [47, -15], [49, -5], [46, 4], [38, 8], [24, 9], [8, 11.4], [-8, 12], [-22, 11], [-32, 5], [-36, -5], [-34, -15], [-30, -21]]) },
      { e: [-22, -4, 12, 16, 0.15], k: 6 }, // かたの 筋肉
      { e: [38, -5, 12, 14, -0.25], k: 6 }, // ももの 筋肉
      // くび（太く、かたに ひろく のる）
      { p: [[-18, -22], [-28, -28], [-36, -34], [-42, -38], [-46, -36], [-47, -30], [-44, -22], [-38, -12], [-33, -2], [-22, -6]], k: 6 },
      // あたま（ヤギの あたま。はなすじは まっすぐ）
      { p: [[-40, -40], [-47, -42], [-53, -39], [-58, -32], [-62, -26], [-64, -22], [-63, -18.6], [-59.6, -17.6], [-55, -19], [-50, -23], [-45, -27], [-41, -33]], k: 3 },
      { e: [-47, -29, 6, 6.6], k: 3 }, // ほお
      ...legParts([-22, 0, 9], nearF), toe(nearF, 2.8, 2.8),
      ...legParts([36, -4, 11], nearH, 2.4, true), toe(nearH, 2.8, 2.8),
    ],
    far: [...legParts([-14, 0, 8], farF), toe(farF, 2.6, 2.6), ...legParts([28, -4, 10], farH, 2.4, true), toe(farH, 2.6, 2.6)],
  };
})();
// つの（あたまの 上から 上・うしろへ 大きな 弓。先は せなかの 上で 下を むく）
const IBEX_HORN = [[-44, -41], [-43.4, -50], [-39.6, -58.6], [-32.6, -64.6], [-23.6, -66.6], [-15, -63.6], [-9, -57.6], [-6, -50.6]];
function ibexHorn(ctx, P, w, fill, knobs) {
  const s = tine(ctx, P, w, fill, 'rgba(20,14,8,0.9)', 0.45, 0.28);
  if (!knobs) return s;
  // こぶの ような ふし: 弓の 外がわ（前・上）の ふちに 小さな もりあがり、つのを よこぎる すじ
  const R = resample(P, 40);
  const cx = -24;
  const cy = -48;
  within(ctx, s.outline, () => {
    for (let k = 0; k < 11; k++) {
      const i = 2 + Math.round(k * 2.9);
      const [x, y] = R[i];
      const [x2, y2] = R[i + 1];
      const l = Math.hypot(x2 - x, y2 - y) || 1;
      let nx = -(y2 - y) / l;
      let ny = (x2 - x) / l;
      if ((x - cx) * nx + (y - cy) * ny < 0) { nx = -nx; ny = -ny; }
      const ww = w * (1 - (i / 39) * 0.72) * 0.5;
      stroke(ctx, [[x - nx * ww, y - ny * ww], [x + nx * ww, y + ny * ww]], 'rgba(60,40,20,0.55)', 0.7);
      stroke(ctx, [[x + (x2 - x) * 0.8 - nx * ww * 0.5, y + (y2 - y) * 0.8 - ny * ww * 0.5], [x + (x2 - x) * 0.8 + nx * ww, y + (y2 - y) * 0.8 + ny * ww]], 'rgba(255,248,230,0.4)', 0.6);
    }
  });
  for (let k = 0; k < 11; k++) {
    const i = 2 + Math.round(k * 2.9);
    const [x, y] = R[i];
    const [x2, y2] = R[i + 1];
    const l = Math.hypot(x2 - x, y2 - y) || 1;
    let nx = -(y2 - y) / l;
    let ny = (x2 - x) / l;
    if ((x - cx) * nx + (y - cy) * ny < 0) { nx = -nx; ny = -ny; }
    const ww = w * (1 - (i / 39) * 0.72) * 0.5;
    const r = Math.max(0.6, ww * 0.34);
    shape(ctx, ell(x + nx * (ww - r * 0.3), y + ny * (ww - r * 0.3), r * 1.25, r, 10, Math.atan2(y2 - y, x2 - x)), fill, 'rgba(20,14,8,0.85)', 0.35);
  }
  return s;
}
const ibex = {
  group: 'bovid', level: 2, similar: ['goat', 'serow', 'bighorn'],
  box: [-66, -72, 54, 47],
  draw(ctx) {
    const edge = '#241a10';
    const hornFill = lgrad(ctx, -44, -41, -6, -51, ['#8a7454', '#a48c68', '#7a6446']);
    ibexHorn(ctx, IBEX_HORN.map(([x, y]) => [x + 3, y - 1.6]), 6.6, '#5e4c36', false); // むこうの つの
    const { body } = quad(ctx, IBEX, {
      edge, shadow: [-40, 56],
      farStops: ['#3a2c20', '#4a3a2c', '#6a5a48'], farY0: -4,
      fill: lgrad(ctx, -10, -40, 10, 44, ['#9a8a74', '#8a7a64', '#6e5e4a', '#54463a']),
      hoofs: { near: [[IBEX.nearF, 2.8, 2.8], [IBEX.nearH, 2.8, 2.8]], far: [[IBEX.farF, 2.6, 2.6], [IBEX.farH, 2.6, 2.6]], h: 3.8, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // みじかい しっぽ（上むき・こい ちゃいろ）
        shape(ctx, [[44, -20], [49, -22], [52, -19], [50, -15], [46, -16]], '#3a2c20', edge, 0.4);
      },
      pattern: () => {
        // むね・あしの 前・おなかの 下は こい ちゃいろ、せなかは はいいろがかった ちゃ
        ctx.fillStyle = vgrad(ctx, -2, 18, ['rgba(60,44,30,0)', 'rgba(60,44,30,0.55)', 'rgba(60,44,30,0.75)']);
        ctx.fillRect(-120, -2, 240, 48);
        shape(ctx, [[-44, -22], [-38, -12], [-33, 0], [-30, 10], [-36, 6], [-42, -8], [-47, -22]], 'rgba(56,42,28,0.55)', null);
        bulge(ctx, -20, -12, 12, 'rgba(240,226,200,0.2)');
        bulge(ctx, 36, -12, 12, 'rgba(240,226,200,0.2)');
        bulge(ctx, 8, -14, 16, 'rgba(240,226,200,0.12)');
        // あしの うしろがわは うすい いろ
        for (const J of [IBEX.nearF, IBEX.nearH]) stroke(ctx, J.slice(2, 6).map(([x, y, r]) => [x + r * 0.7, y]), 'rgba(220,206,180,0.45)', 1.2);
        // はなづらは すこし うすく、目の まわりは こく
        shape(ctx, ell(-59, -22, 5, 4, 12, -0.6), 'rgba(200,184,160,0.35)', null);
        legShade(ctx, [IBEX.nearF.slice(2), IBEX.nearH.slice(2)], 'rgba(30,20,12,0.2)', 'rgba(255,240,214,0.18)');
      },
      furs: [
        { n: 440, len: 1.6, dir: (x, y) => (y > -2 ? PI / 2 : x < -26 && y < -24 ? 1.05 : 0.15), color: 'rgba(50,38,26,0.22)', seed: 1231, w: 0.24 },
        { n: 280, len: 1.6, dir: (x, y) => (y > -2 ? PI / 2 : 0.15), color: 'rgba(250,236,210,0.2)', seed: 1232, w: 0.22 },
      ],
      vol: { dark: 0.15, wide: 3.8, light: 0.08 },
    });
    // あごの みじかい ひげ（あごの 先の ふちから 下へ）
    const beard = edgeLine(body, -62, -55, () => -18, 6, -1.2);
    fringe(ctx, beard, 6, PI / 2 + 0.2, 1233, ['#4a3828', '#2a1e14'], edge, { taper: true, lw: 0.45, streak: 'rgba(0,0,0,0.4)', light: 'rgba(240,220,190,0.2)' });
    // みみ（よこ・うしろへ）
    const ear = [[-43, -38], [-38.6, -41], [-34, -42.4], [-33, -40.4], [-36.6, -37.4], [-41.6, -35.6]];
    shape(ctx, ear, '#8a7a64', null);
    shape(ctx, [[-41, -38.4], [-37.6, -40.2], [-34.6, -41], [-36.6, -39]], 'rgba(220,200,170,0.6)', null);
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    // 手前の つの（大きな 弓。前・上の ふちに こぶの ふし）
    ibexHorn(ctx, IBEX_HORN, 7.6, hornFill, true);
    // はな・口・目
    oval(ctx, -63, -21.6, 0.8, 1.3, '#1a120c', null, 0, -0.5);
    stroke(ctx, [[-63.6, -18.6], [-60, -18.4], [-57, -19.6]], 'rgba(20,12,8,0.6)', 0.45);
    mEye(ctx, -50.6, -34, 1.8, { iris: '#8a6a24', pupil: 'bar', pr: 0.62, lid: 'rgba(20,12,8,0.85)' });
  },
};

// ========== ビッグホーン（オス・真横・左むき・ゆっくり あるく） ==========
// みみの よこで ぐるりと まく とても 太い つの（ふしの すじ。先は 目の 下で 前を むく）。おしりが 大きく しろい（しっぽの まわり）。
// みじかい ちゃいろの 毛（ようもうでは ない）。はなづら（口の まわり）・おなか・あしの うしろがわが しろい。くびが 太く がっしり
// ヒツジ（かう ヒツジ）は ふわふわの ようもうで つのが ない（サフォーク）― ここが 見分け方
// 資料（サンディエゴ動物園・コロラド州・ロッキー山脈国立公園 など）: オスの かたの 高さ 81〜101センチ、からだの 長さ 127〜157センチ（0.63）。
// 7〜8さいで つのが ぐるりと 1まわり。おしり・はなづら・あしの うしろが しろい
// → この 絵: かたの 高さ 66、あたま〜しり 104、むねの ふかさ 30、あし 36、つのは みみを かこむ わ（半径 10）
const BIGHORN = (() => {
  const RF = [5, 3.2, 2.4, 2.9, 2.7];
  const RH = [6.4, 3.2, 2.5, 2.9, 2.7];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-20, 8], -26, RF, { kx: -0.4 });
  const farF = fore([-12, 8], -6, sm(RF), { kx: 0.3 });
  const nearH = hind([34, 4], [44, 22], 44.6, RH, {});
  const farH = hind([26, 4], [30, 22.6], 27, sm(RH), {});
  const torso = roundPoly([[-22, -23], [-6, -22], [12, -20.6], [28, -21.4], [38, -21], [44, -15], [46, -6], [43, 2], [35, 6], [22, 7], [6, 9], [-8, 9.6], [-22, 8.6], [-30, 2], [-34, -8], [-32, -17], [-28, -22]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-20, -4, 11, 15, 0.15], k: 6 }, // かたの 筋肉
      { e: [35, -5, 11, 13, -0.25], k: 6 }, // ももの 筋肉
      // くび（太い。かたに ひろく のる）
      { p: [[-16, -22], [-26, -28], [-34, -34], [-38, -36], [-42, -33], [-42, -26], [-38, -16], [-33, -4], [-20, -8]], k: 6 },
      // あたま（みじかく、はなすじは ゆるく まるい）
      { p: [[-38, -38], [-45, -40], [-51, -36], [-56, -29], [-59, -23], [-59.4, -19], [-56, -16.6], [-51, -17.4], [-46, -21], [-42, -26], [-38, -32]], k: 3 },
      { e: [-44, -26, 6, 6.4], k: 3 }, // ほお
      ...legParts([-20, -2, 9], nearF), toe(nearF, 2.8, 2.7),
      ...legParts([34, -4, 10.6], nearH, 2.4, true), toe(nearH, 2.8, 2.7),
    ],
    far: [...legParts([-12, -2, 8], farF), toe(farF, 2.6, 2.5), ...legParts([26, -4, 9.6], farH, 2.4, true), toe(farH, 2.6, 2.5)],
  };
})();
// つの: あたまの 上（目の うしろ）から うしろへ → みみの うしろを 下へ → あごの 下を 前へ → 先は 目の 下で 前・上を むく
const BH_HORN = [[-40.6, -39.6], [-35.6, -43.4], [-28.6, -42.6], [-24, -37.4], [-23, -30], [-25.4, -23.4], [-30.6, -19.4], [-36.6, -19.4], [-41.4, -22.6], [-43.4, -27.4]];
const bighorn = {
  group: 'bovid', level: 2, similar: ['sheep', 'goat', 'ibex'],
  box: [-60, -48, 51, 47],
  draw(ctx) {
    const edge = '#2a1a0e';
    const hornFill = lgrad(ctx, -40, -44, -26, -18, ['#c8b08a', '#b09670', '#8c7454']);
    tine(ctx, BH_HORN.map(([x, y]) => [x + 3, y - 1.4]), 6.6, '#6e5a42', 'rgba(30,20,10,0.9)', 0.3, 0.4); // むこうの つの
    const { body } = quad(ctx, BIGHORN, {
      edge, shadow: [-40, 54],
      farStops: ['#4a3626', '#6a5442', '#a8988a'], farY0: -2,
      fill: lgrad(ctx, -10, -36, 10, 44, ['#8a6646', '#7a5a3c', '#6a4c32', '#5a3e28']),
      hoofs: { near: [[BIGHORN.nearF, 2.8, 2.7], [BIGHORN.nearH, 2.8, 2.7]], far: [[BIGHORN.farF, 2.6, 2.5], [BIGHORN.farH, 2.6, 2.5]], h: 3.6, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // みじかい しっぽ（こい ちゃいろ。しろい おしりの まんなか）
        shape(ctx, [[43, -18], [47, -19], [48.4, -14], [47, -9], [44.4, -11]], '#4a3424', edge, 0.4);
      },
      pattern: () => {
        // しろい おしり（しっぽの まわりの 大きな しろ。前の ふちは まるく）
        shape(ctx, [[35, -19.6], [40, -21.6], [45, -17.6], [47.4, -8], [45.6, 0], [41, 3.6], [38.6, -1], [36.6, -6], [35, -12]], 'rgba(250,246,238,0.96)', null);
        // おなかの しろは おなかの 線に そった 細い 帯（よこの 帯で ぬると、かたや ももを よこぎる しろい すじに 見えた）
        const belly = edgeLine(BIGHORN.torso, -16, 30, () => 8, 16, -0.4);
        const top = belly.map(([x, y], i) => [x, y - 4.6 + Math.sin((i / 16) * PI) * 1.2]).reverse();
        shape(ctx, [...belly.map(([x, y]) => [x, y + 2]), ...top], lgrad(ctx, 0, 10, 0, 2, ['rgba(250,246,238,0.95)', 'rgba(250,246,238,0.9)', 'rgba(250,246,238,0)']), null);
        for (const J of [BIGHORN.nearF, BIGHORN.nearH]) stroke(ctx, J.slice(1, 6).map(([x, y, r]) => [x + r * 0.6, y]), 'rgba(248,244,236,0.75)', 1.4);
        // はなづら（口の まわり）は しろ
        shape(ctx, [[-52, -27], [-56, -29], [-59, -23], [-59.4, -19], [-56, -16.6], [-51, -17.4], [-49.6, -21]], 'rgba(250,246,238,0.95)', null);
        bulge(ctx, -20, -14, 12, 'rgba(255,236,210,0.2)');
        bulge(ctx, 33, -12, 11, 'rgba(255,236,210,0.16)');
        stroke(ctx, [[-30, -30], [-26, -18], [-24, -6]], 'rgba(50,30,16,0.1)', 3); // くびの 太い 筋肉の かげ
        legShade(ctx, [BIGHORN.nearF.slice(2), BIGHORN.nearH.slice(2)], 'rgba(40,24,12,0.2)', 'rgba(255,240,220,0.16)');
      },
      furs: [
        { n: 400, len: 1.4, dir: (x, y) => (y > 0 ? PI / 2 : x < -24 && y < -22 ? 1.1 : 0.16), color: 'rgba(40,24,12,0.22)', seed: 1241, w: 0.22 },
        { n: 240, len: 1.4, dir: (x, y) => (y > 0 ? PI / 2 : 0.16), color: 'rgba(255,236,210,0.2)', seed: 1242, w: 0.22 },
      ],
      vol: { dark: 0.15, wide: 3.6, light: 0.08 },
    });
    // 手前の つの（みみの よこで ぐるりと まく。ふしの すじ）
    const H = tine(ctx, BH_HORN, 8, hornFill, 'rgba(30,20,10,0.9)', 0.45, 0.4);
    within(ctx, H.outline, () => {
      rings(ctx, BH_HORN, 8, 0.4, 8.6, 13, 'rgba(70,50,30,0.5)', 0.55);
      stroke(ctx, BH_HORN.slice(1, 6).map(([x, y]) => [x - 0.2, y - 1.8]), 'rgba(255,248,230,0.3)', 1.6);
      bulge(ctx, -26, -34, 8, 'rgba(255,248,230,0.18)');
    });
    // はな・口・目（目は つのの 前）
    oval(ctx, -58.4, -22.6, 0.7, 1.2, '#2a1a10', null, 0, -0.4);
    stroke(ctx, [[-59, -18.6], [-55.6, -18.2], [-52.4, -19]], 'rgba(40,26,16,0.55)', 0.45);
    mEye(ctx, -47.4, -31.6, 1.8, { iris: '#8a6a24', pupil: 'bar', pr: 0.62, lid: 'rgba(20,12,8,0.85)' });
  },
};

export const SPECIES = {
  donkey,
  africanBuffalo,
  muskOx,
  ibex,
  bighorn,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  donkey: [[-49, -68], [-30, -46], [-64, -22], [-17, -24]],
  africanBuffalo: [[-60, -45], [-58, -17], [10, -22], [-42, -19]],
  muskOx: [[6, 28], [-52, -5], [12, -28], [-38, 40]],
  ibex: [[-24, -65], [-58, -12], [8, -6], [24, -12]],
  bighorn: [[-25, -32], [42, -10], [6, -12], [-55, -20]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
