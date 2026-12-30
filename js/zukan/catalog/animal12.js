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

import { PI, ell, shape, stroke, disc, oval, within, vgrad, lgrad, rgrad, seeded, resample, volume, snake, furFlow, mEye, blob, chain } from '../draw.js';
import {
  groundShadow, openEdge, hoof, hoofAt, farLegs, legShade, bellyShade, bulge, toe, hoofSpan, rot, G,
} from './animal3.js';
import { fuzz, lock } from './animal2.js';
// v0.59.0 で 描きなおした 絵。まえの 絵は 消し、いちらんの じゅんばんを 変えない ために ここへ 読みこむ
import { africanBuffalo } from './animal21.js';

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
  // （すじの 長さは 8 まで。長い すじは ふさの 外へ はみ出す ぶんが ふえて、絵の はこの はかりが 大きく なる）
  furFlow(ctx, poly, P.length * 8, Math.min(8, L0 * 0.5), () => a0, streak, seed + 1, 0.3, 0.25);
  furFlow(ctx, poly, P.length * 4, Math.min(7, L0 * 0.4), () => a0, light, seed + 2, 0.25, 0.25);
  stroke(ctx, tips, edge, lw);
  return poly;
}
// おなかの しろ: おなかの 線（まんなか cx, cy）を 中心に した よこ長の だ円の ぼかし（どうの 形の 中だけ）。
// （よこ長の 四角や 帯で ぬると、はしが たての 線で 切れて、かたや ももを よこぎる しろい 棒に 見えた）
function bellyGlow(ctx, cx, cy, rx, ry, rgb, a = 0.9) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.75})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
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
        stroke(ctx, [[25, -27], [23, -16], [25, -7]], 'rgba(60,50,40,0.04)', 4);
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
const MUSK_HORN = [[-45, -23], [-43, -17], [-43.4, -9.6], [-45.6, -3.4], [-50, 0.4], [-55, 0.4], [-58.6, -2.6], [-60.6, -7.6]];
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
        ctx.fillStyle = rgrad(ctx, 12, -32, 22, ['rgba(214,192,150,0.95)', 'rgba(200,176,136,0.7)', 'rgba(190,164,124,0)']);
        ctx.fillRect(-12, -56, 48, 48);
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
// つのは 75〜102センチ（かたの 高さと 同じ くらい）。→ この 絵: かたの 高さ 66、あたま〜しり 114、むねの ふかさ 32、あし 34、つの（芯の 長さ）68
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
        shape(ctx, [[44.6, -19], [48, -22.6], [50.6, -22], [49.4, -18], [46.6, -15.6]], '#3a2c20', edge, 0.4);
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
        // （前の ふちは すこし ぼかす。くっきりした たまご形だと はりつけた シールに 見えた）
        shape(ctx, [[37.4, -19.8], [41.4, -21.6], [45.6, -17.4], [47.6, -8], [45.8, 0], [42.4, 3.4], [40.4, -1.6], [39, -7.6], [37.6, -13.6]], lgrad(ctx, 47, 0, 37, 0, ['rgba(250,246,238,0.98)', 'rgba(250,246,238,0.94)', 'rgba(250,246,238,0.55)']), null);
        // おなかの しろは おなかの 線に そった 細い 帯（よこの 帯で ぬると、かたや ももを よこぎる しろい すじに 見えた）
        bellyGlow(ctx, 8, 9.6, 24, 6, '250,246,238', 0.9);
        for (const J of [BIGHORN.nearF, BIGHORN.nearH]) stroke(ctx, J.slice(2, 6).map(([x, y, r]) => [x + r * 0.62, y]), 'rgba(248,244,236,0.45)', 1.2);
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

// ========== キョン（オス・真横・左むき・ゆっくり あるく） ==========
// イヌ くらいの 小さな シカ。こしが かたより 高く、せなかが 前へ 下がる（やぶを くぐる すがた）。
// オスの つのは みじかい 1本の とげ（先が うしろ・うちへ まがる）で、毛の はえた 長い ほねの 台（つのの 台）の 上に のる。
// うわあごの 小さな きば（口の よこから 下へ 出る）。ひたいに くろい すじが 2本（つのの 台から 目の 前へ のびる）。目の 下に くろい くぼみ。
// あかちゃいろの 毛、おなかと しっぽの うらは しろい。ニホンジカの つのは 大きく えだわかれし、せなかに しろい てんが ある ― ここが 見分け方
// 資料（Animal Diversity Web・英国哺乳類協会・ウィキペディア など）: かたの 高さ 40〜50センチ、頭胴長 70〜80（〜113）センチ（≒ 0.6）。
// つのは 2.5〜10センチ、きばは 5センチ くらい。こしが かたより 高い（英国シカ協会）
// → この 絵: かたの 高さ 50、こしの 高さ 56、どう 64、むねの ふかさ 26、あし 24、つの 6（台 8）
const MUNTJAC = (() => {
  const RF = [3.2, 2.1, 1.5, 1.85, 1.7];
  const RH = [4.6, 2.2, 1.6, 1.85, 1.7];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-16, 19], -21, RF, { kx: -0.3, pl: 3.6 });
  const farF = fore([-9, 19], -4, sm(RF), { kx: 0.3, pl: 3.6 });
  const nearH = hind([26, 13], [35, 30], 35.4, RH, { pl: 3.6 });
  const farH = hind([19, 13], [22, 30.4], 19.6, sm(RH), { pl: 3.6 });
  const torso = roundPoly([[-20, -7], [-6, -8], [10, -10.6], [24, -12.6], [32, -12], [37, -6], [38, 4], [35, 12], [28, 16], [14, 18], [0, 20], [-14, 20], [-24, 16], [-29, 8], [-28, -1], [-25, -6]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-18, 8, 8.6, 11.6, 0.15], k: 5 }, // かたの 筋肉
      { e: [28, 4, 10, 12, -0.25], k: 5 }, // ももの 筋肉（こしが 高い）
      // くび（みじかく、前・下へ。あたまは かたより すこし 高い くらい）
      { p: [[-16, -7], [-24, -10], [-31, -13], [-36, -14], [-39, -10], [-38, -4], [-34, 4], [-28, 12], [-18, 8]], k: 5 },
      // あたま（小さな くさび形。口先は ほそい）
      { p: [[-35, -16], [-41, -17.6], [-47, -14], [-52, -8], [-55.6, -3], [-56.4, 0.6], [-54, 2.6], [-50, 2], [-46, -1], [-41, -5], [-36, -10]], k: 3 },
      { e: [-40.6, -7, 5, 5], k: 2 }, // ほお
      ...legParts([-16, 12, 6.4], nearF), toe(nearF, 2, 1.7),
      ...legParts([26, 6, 8], nearH, 2.4, true), toe(nearH, 2, 1.7),
    ],
    far: [...legParts([-9, 12, 5.6], farF), toe(farF, 1.8, 1.6), ...legParts([19, 6, 7.2], farH, 2.4, true), toe(farH, 1.8, 1.6)],
  };
})();
const muntjac = {
  group: 'deer', level: 3, similar: ['sikaDeer', 'mouseDeer', 'serow'],
  box: [-58, -34, 42, 47],
  draw(ctx) {
    const edge = '#2a160a';
    // つの（毛の はえた 長い 台＋みじかい とげ）: 台の つけね (x, y)
    const antler = (x, y, ped, tip, lw) => {
      const P = [[x, y], [x + 0.8, y - 4], [x + 1.8, y - 8]];
      tine(ctx, P, 2.8, ped, edge, lw, 0.8);
      const A = [[x + 1.8, y - 7.6], [x + 2.2, y - 10.6], [x + 3.6, y - 13.4], [x + 6, y - 15]];
      tine(ctx, A, 1.9, tip, 'rgba(40,24,10,0.9)', lw, 0.3);
      tine(ctx, [[x + 1.6, y - 8.6], [x - 0.4, y - 10], [x - 1.4, y - 10.4]], 0.9, tip, 'rgba(40,24,10,0.9)', lw * 0.8, 0.4); // 小さな えだ
    };
    antler(-37.4, -16.6, '#8a4e2a', '#d8c8a8', 0.3); // むこうの つの（すこし うしろ）
    const { body } = quad(ctx, MUNTJAC, {
      edge, shadow: [-28, 46],
      farStops: ['#5a301a', '#7a4628', '#5a3a26'], farY0: 6,
      fill: lgrad(ctx, -10, -14, 10, 44, ['#b8703c', '#a8622f', '#8e4e24', '#6e3c1c']),
      hoofs: { near: [[MUNTJAC.nearF, 2, 1.7], [MUNTJAC.nearH, 2, 1.7]], far: [[MUNTJAC.farF, 1.8, 1.6], [MUNTJAC.farH, 1.8, 1.6]], h: 2.8, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // しっぽ（みじかく 下へ。うらは しろ）
        shape(ctx, [[35, -9], [39.6, -8], [41.4, -2], [40, 3.6], [37, 1]], '#9a5a2e', edge, 0.4);
        shape(ctx, [[38.6, -6], [40.6, -2], [39.6, 2.4], [38.4, -1]], '#f6f0e4', null);
      },
      pattern: (bd) => {
        // せなかは こく、おなか・のど・しっぽの うらは しろっぽい。あしの 先は こげちゃ
        ctx.fillStyle = vgrad(ctx, -14, 2, ['rgba(110,54,20,0.4)', 'rgba(110,54,20,0)']);
        ctx.fillRect(-120, -16, 240, 20);
        bellyGlow(ctx, 7, 20, 22, 5.6, '246,236,220', 0.85);
        ctx.fillStyle = vgrad(ctx, 26, 42, ['rgba(60,34,18,0)', 'rgba(60,34,18,0.6)']);
        ctx.fillRect(-120, 26, 240, 20);
        // あご〜のどの うすい いろ（あごの 下の ふちに そった 細い ぼかし。口の はしの 近くに 白を おくと よだれに 見えた）
        const jaw = edgeLine(bd, -46, -37, (x) => (x < -40 ? -2 : 2), 8, 0);
        stroke(ctx, jaw.map(([x, y]) => [x, y - 1]), 'rgba(244,232,214,0.3)', 1.6);
        bulge(ctx, -17, 0, 9, 'rgba(255,226,190,0.2)');
        bulge(ctx, 27, -3, 10, 'rgba(255,226,190,0.2)');
        legShade(ctx, [MUNTJAC.nearF.slice(2), MUNTJAC.nearH.slice(2)], 'rgba(60,30,12,0.2)', 'rgba(255,236,210,0.22)');
      },
      furs: [
        { n: 300, len: 1.3, dir: (x, y) => (y > 12 ? PI / 2 : x < -30 ? 0.9 : 0.2), color: 'rgba(90,44,16,0.22)', seed: 1251, w: 0.2 },
        { n: 180, len: 1.3, dir: (x, y) => (y > 12 ? PI / 2 : 0.2), color: 'rgba(255,230,196,0.2)', seed: 1252, w: 0.2 },
      ],
      vol: { dark: 0.14, wide: 3.2, light: 0.08 },
    });
    // みみ（大きめ。うしろ・上へ）
    const ear = [[-37, -14.6], [-33.6, -19], [-29.6, -21.4], [-28.4, -19.6], [-30.4, -15.4], [-34, -12.6]];
    shape(ctx, ear, '#a8622f', null);
    shape(ctx, [[-35.6, -15], [-32.6, -18.6], [-30, -20], [-30.6, -17]], 'rgba(240,210,180,0.6)', null);
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    antler(-39.6, -16, '#a8622f', '#e8dcc0', 0.4); // 手前の つの
    // ひたいの くろい すじ 2本（つのの 台から 目の 前へ）と 目の 下の くぼみ
    // （v0.21.12 見なおし: 細い 線 2本だと かおを よこぎる ひもに 見えた。ひたいの ふちに そった やわらかい 帯に）
    within(ctx, body, () => {
      stroke(ctx, [[-39.6, -17], [-43, -14.6], [-47, -11], [-50, -7.4]], 'rgba(40,18,6,0.35)', 2.6);
      stroke(ctx, [[-39.6, -17], [-43, -14.6], [-47, -11], [-50, -7.4]], 'rgba(30,14,6,0.6)', 1);
      stroke(ctx, [[-37.6, -15.4], [-40.6, -11.6], [-43.6, -8.6]], 'rgba(40,18,6,0.3)', 2.2);
      stroke(ctx, [[-37.6, -15.4], [-40.6, -11.6], [-43.6, -8.6]], 'rgba(30,14,6,0.5)', 0.8);
      shape(ctx, ell(-45.6, -7.2, 1.8, 0.8, 10, 0.5), 'rgba(30,14,6,0.55)', null);
    });
    // うわあごの 小さな きば: 上の くちびるの 中から 下・うしろへ まがる 細い きば。先は くちびるの 線の すこし 下
    // （v0.21.12 見なおし: まっすぐ 下に たれた しずく形で、よだれに 見えた → 細く そって、こい 色の 細い ふち）
    // （根もとの 丸い はしは かくし、上の くちびるの なかほどより 下だけ 描く。口の かどの 近くで くちびるの 中から 出て いる ように 見せる）
    const fang = snake([[-51.2, -0.4], [-51.1, 1.8], [-50.6, 3], [-49.7, 4]], [1.15, 1, 0.7, 0.12], 12);
    within(ctx, [[-58, 0.6, 1], [-46, 0.4, 1], [-46, 8, 1], [-58, 8, 1]], () => shape(ctx, fang.outline, lgrad(ctx, -51, 0.4, -49.7, 4, ['#e8dcc4', '#faf6ee', '#fffdf8']), 'rgba(50,30,16,0.95)', 0.32));
    // はな・口・目
    oval(ctx, -55.4, -1, 0.7, 1.1, '#1a0e06', null, 0, -0.5);
    stroke(ctx, [[-55.6, 1.6], [-52.6, 2], [-49.6, 1.4]], 'rgba(30,14,6,0.6)', 0.4);
    mEye(ctx, -43.4, -9.6, 1.7, { iris: '#2a1608', pupil: 'bar', pr: 0.66, lid: 'rgba(20,10,4,0.85)' });
  },
};

// ========== セレベスバビルサ（オス・真横・左むき・ゆっくり あるく） ==========
// うわあごの きばが はなの 上を つきぬけて 上へ 生え、うしろへ まがって ひたい（目の 前）へ むかう。したあごの きばも 口の よこから 上へ のびる（きば 4本）。
// けが ほとんど ない はいいろの ひふ（しわ）。せなかは まるく、うしろあしが 長いので こしが 高い。ほそい あし。
// イボイノシシは かおに イボと 口の よこから 上へ 大きく まがる きば・たてがみ ― ここが 見分け方
// 資料（Animal Diversity Web・ブリタニカ・Ultimate Ungulate など）: 頭胴長 85〜110センチ、かたの 高さ 65〜80センチ（スラウェシの 種類は 58〜65）。
// 「うしろあしが 長めで せなかが まるく もり上がる」「ほとんど 毛の ない ざらざらの はいいろの ひふ」
// → この 絵: かたの 高さ 56、こしの 高さ 62、どう 70、むねの ふかさ 28、あし 28
const BABI = (() => {
  const RF = [3.6, 2.4, 1.8, 2.1, 2];
  const RH = [4.8, 2.5, 1.9, 2.1, 2];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-20, 14], -26, RF, { kx: -0.3, pl: 3.4 });
  const farF = fore([-12, 14], -6, sm(RF), { kx: 0.3, pl: 3.4 });
  const nearH = hind([30, 10], [38, 27], 38.4, RH, { pl: 3.4 });
  const farH = hind([22, 10], [25, 27.4], 21.6, sm(RH), { pl: 3.4 });
  const torso = roundPoly([[-22, -12], [-8, -15.6], [6, -20.6], [20, -23], [31, -21.4], [38.6, -14], [41, -3], [38, 7], [30, 12.6], [16, 15.6], [0, 16.4], [-14, 15.4], [-24, 11], [-30, 2], [-30, -7]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-20, 2, 10, 13, 0.1], k: 6 }, // かた
      { e: [32, 0, 10, 13, -0.2], k: 6 }, // もも
      ...chain([[-24, -3, 11], [-32, -1, 9.6]], 6), // くび（みじかい）
      // あたま（ブタの ように 長い 口先。先は ひらたい 円ばん）
      { p: [[-28, -12], [-36, -12.6], [-44, -9], [-51, -3], [-57, 3], [-60, 6.6], [-60.6, 10.6], [-58, 12.6], [-53, 12], [-47, 10.6], [-40, 9], [-33, 6], [-28, 0]], k: 3 },
      ...legParts([-20, 6, 7.4], nearF), toe(nearF, 2.2, 2),
      ...legParts([30, 2, 9], nearH, 2.4, true), toe(nearH, 2.2, 2),
    ],
    far: [...legParts([-12, 6, 6.6], farF), toe(farF, 2, 1.8), ...legParts([22, 2, 8], farH, 2.4, true), toe(farH, 2, 1.8)],
  };
})();
const babirusa = {
  group: 'pig', level: 3, similar: ['warthog', 'boar', 'pig'],
  box: [-62, -29, 47, 47],
  draw(ctx) {
    const edge = '#2a2220';
    const ivory = (x0, y0, x1, y1) => lgrad(ctx, x0, y0, x1, y1, ['#d8ccb4', '#f2ead8', '#fffaf0']);
    // むこうの うわきば（すこし うしろ・上。先だけ 見える）
    tine(ctx, [[-45.4, -7], [-46, -14], [-43.4, -20.6], [-38, -24], [-32.6, -23.4], [-29.6, -20]], 2.6, '#cfc4ae', 'rgba(60,50,40,0.85)', 0.3, 0.32);
    const { body } = quad(ctx, BABI, {
      edge, shadow: [-40, 52],
      farStops: ['#5e5652', '#6e6662', '#5e5652'], farY0: 6,
      fill: lgrad(ctx, -10, -22, 10, 44, ['#a29a94', '#928a84', '#827a74', '#706864']),
      hoofs: { near: [[BABI.nearF, 2.2, 2], [BABI.nearH, 2.2, 2]], far: [[BABI.farF, 2, 1.8], [BABI.farH, 2, 1.8]], h: 3.2, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // ほそい しっぽ（たれる。先に 小さな ふさ）
        const tail = snake([[39, -12], [42.6, -7], [43.6, 2], [43.4, 9]], [1.6, 1.3, 1, 0.8], 14);
        shape(ctx, tail.outline, '#867e78', edge, 0.35);
        lock(ctx, 43.4, 8, PI / 2, 4, 1.4, '#3a3230', 0.1);
      },
      pattern: () => {
        // ピンクがかった はいいろの ひふ（おなかは うすい）、ひふの しわ（くび・かた・わき）
        ctx.fillStyle = vgrad(ctx, 2, 24, ['rgba(200,170,160,0)', 'rgba(200,170,160,0.35)', 'rgba(200,170,160,0)']);
        ctx.fillRect(-120, 2, 240, 22);
        // しわは くびの 1本だけ（線を はっきり 引くと ぬいめに 見える）。ひろい かげと 光で やわらかく
        const wr = [[-27.6, -8], [-25.6, -1], [-27, 6]];
        stroke(ctx, wr.map(([x, y]) => [x + 1, y]), 'rgba(60,48,44,0.1)', 2.6);
        stroke(ctx, wr.map(([x, y]) => [x - 0.8, y]), 'rgba(250,240,232,0.14)', 1.2);
        bulge(ctx, -18, -6, 10, 'rgba(250,240,232,0.2)');
        bulge(ctx, 28, -10, 11, 'rgba(250,240,232,0.2)');
        bulge(ctx, -44, -4, 7, 'rgba(250,240,232,0.16)');
        // まばらな 毛（てん）
        const r = seeded(1261);
        for (let k = 0; k < 70; k++) disc(ctx, -34 + r() * 74, -18 + r() * 32, 0.25, 'rgba(50,40,36,0.4)');
        // はなの 先の 円ばん
        shape(ctx, ell(-60.4, 8.6, 1.4, 3.2, 12), '#5a4e4a', null);
        legShade(ctx, [BABI.nearF.slice(2), BABI.nearH.slice(2)], 'rgba(40,30,28,0.2)', 'rgba(250,240,232,0.2)');
      },
      vol: { dark: 0.15, wide: 3.6, light: 0.08 },
    });
    // みみ（小さく とがる）
    const ear = [[-31, -11.6], [-29, -16], [-26, -17], [-25.6, -13.6], [-27.6, -10.4]];
    shape(ctx, ear, '#867e78', null);
    shape(ctx, [[-29.6, -12], [-27.8, -15], [-26.6, -15.4], [-27, -12.4]], 'rgba(190,150,140,0.6)', null);
    openEdge(ctx, ear, 0, 3, edge, 0.45);
    // したあごの きば（口の よこから 上へ。うわきばの 前）
    tine(ctx, [[-51.6, 10.4], [-54, 5], [-55, -0.6], [-54, -5.6], [-51.6, -9]], 2.2, ivory(-52, 10, -52, -9), 'rgba(60,50,40,0.85)', 0.4, 0.3);
    // うわあごの きば（はなの 上の ひふを つきぬけて 上へ 生え、うしろ（ひたいの ほう）へ まがる）
    // （v0.21.12 見なおし: 小さいと イボイノシシの きばと まぎれた。はなの 上から 目の 前まで 大きく 弓なりに）
    shape(ctx, ell(-48, -5.2, 2.8, 1.3, 10, -0.6), 'rgba(80,60,56,0.5)', null); // ひふの つきぬけた ところ
    tine(ctx, [[-48, -4.6], [-48.6, -12], [-46.4, -18.6], [-41.4, -22.8], [-35.4, -22.8], [-31.6, -19.4]], 3.6, ivory(-48, -5, -32, -20), 'rgba(60,50,40,0.85)', 0.45, 0.28);
    // はなの あな・口・目
    oval(ctx, -60.6, 7.6, 0.5, 0.9, '#140e0c', null, 0, 0);
    stroke(ctx, [[-59, 12], [-54, 12.4], [-48, 11.4]], 'rgba(40,30,28,0.6)', 0.45);
    mEye(ctx, -39, -5.6, 1.5, { iris: '#2a1608', pupil: 'round', pr: 0.55, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== クロサイ（オス・真横・左むき・ゆっくり あるく） ==========
// つのは 2本（はなの 上の 前の つのが 長く、うしろへ そる）。上の くちびるが とがって 下へ まがる（木の 葉を つまむ）。
// あたまを たかく もつ（木の 葉を たべる。シロサイは 草を たべる ので あたまを 地面ちかくに さげ、くちびるは ひろく 四角い）。
// まるい みみ（シロサイは つつの ように とがる）。くびの うしろに こぶが ない。シロサイより 小さく、ひふは なめらか（インドサイの よろいの ひだは ない）
// 資料（ウィキペディア・サンディエゴ動物園・ハンドブック など）: かたの 高さ 1.3〜1.8メートル、頭胴長 2.8〜3.8メートル（≒ 0.47）。
// 「くちびるは とがって ものを つかめる」「あたまを シロサイより 高く もつ」「シロサイより 小さく、くびの こぶが 目立たない」
// → この 絵: かたの 高さ 80、あたま〜しり 152、むねの ふかさ 46、あし（ひじ〜じめん）34、前の つの 20、うしろの つの 10
const BRHINO = (() => {
  const RF = [8, 6.4, 5.4, 5.6, 5];
  const RH = [9.4, 6.4, 5.4, 5.6, 5];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-30, 10], -36, RF, { kf: 0.5, pl: 3.4, past: 0.6, kx: -0.5 });
  const farF = fore([-19, 10], -15, sm(RF), { kf: 0.5, pl: 3.4, past: 0.6, kx: 0.3 });
  const nearH = hind([54, 6], [62, 24], 61.6, RH, { pl: 3.4, past: 0.6 });
  const farH = hind([43, 6], [46, 24.6], 42, sm(RH), { pl: 3.4, past: 0.6 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-34, -37], [-14, -35.6], [10, -33], [34, -33.6], [52, -32], [62, -25], [67, -13], [65, 0], [57, 8], [36, 11], [8, 13], [-18, 12], [-32, 7], [-40, -3], [-42, -18], [-39, -30]]) },
      { e: [-28, -8, 14, 19, 0.1], k: 8 }, // かた
      { e: [52, -8, 13, 17, -0.15], k: 8 }, // もも
      ...chain([[-38, -20, 15.6], [-49, -21, 14.6]], 8), // くび（みじかく 太い。こぶは ない）
      // あたま（シロサイより みじかく、たかく もつ。上の くちびるが とがって 下へ まがる）
      // v0.21.13（開発者の 指摘「クロサイの 頭が 細すぎる」）: あごの 下の 線が 口先へ 急に 上がり、細い 三角に 見えた。
      // サイの あたまは 重く ふかい: あごの ほねの ふくらみ（jaw）を 足し、口先も 高さを のこして 下の 線を ほぼ 水平に
      { p: [[-46, -38], [-55, -39.6], [-63, -36.6], [-70, -31], [-76, -25], [-80.6, -19], [-84, -14], [-87, -9.4], [-89, -5], [-88.4, -1], [-86, 0.6], [-83.6, -0.4], [-81, 2.4], [-76, 3.8], [-68, 3], [-60, 0.4], [-52, -6], [-46, -16]], k: 2.4 },
      { e: [-59, -11, 13.6, 12, 0.3], k: 4 }, // あごの ほね・ほお（ふかく まるい）
      ...legParts([-30, -2, 12], nearF), toe(nearF, 3.6, 5, 2.4),
      ...legParts([54, -6, 14], nearH), toe(nearH, 3.6, 5, 2.4),
    ],
    far: [...legParts([-19, -2, 11], farF), toe(farF, 3.4, 4.8, 2.4), ...legParts([43, -6, 13], farH), toe(farH, 3.4, 4.8, 2.4)],
  };
})();
// ひふの しわ（やわらかい かげ＋うすい 光。インドサイの よろいの ひだより ずっと 浅い）
function crease(ctx, pts, w = 1.2) {
  const P = resample(pts, 12);
  stroke(ctx, P.map(([x, y]) => [x + w * 0.6, y + w * 0.4]), 'rgba(30,24,20,0.12)', w * 2.2);
  stroke(ctx, P, 'rgba(30,24,20,0.3)', w * 0.5);
  stroke(ctx, P.map(([x, y]) => [x - w * 0.6, y - w * 0.4]), 'rgba(255,244,236,0.1)', w * 0.8);
}
const blackRhino = {
  group: 'rhino', level: 2, similar: ['rhino', 'indianRhino', 'hippo'],
  box: [-89, -56, 72, 47],
  draw(ctx) {
    const edge = '#1c1816';
    const hornFill = (x0, y0, x1, y1) => lgrad(ctx, x0, y0, x1, y1, ['#6a625a', '#4e4842', '#2e2a26']);
    const { body } = quad(ctx, BRHINO, {
      edge, shadow: [-56, 74],
      farStops: ['#4a4440', '#524c48', '#46403c'], farY0: 4,
      fill: lgrad(ctx, -10, -40, 10, 44, ['#837a74', '#6e6660', '#5e5650', '#4e4842']),
      hoofs: { near: [[BRHINO.nearF, 3.6, 5], [BRHINO.nearH, 3.6, 5]], far: [[BRHINO.farF, 3.4, 4.8], [BRHINO.farH, 3.4, 4.8]], h: 4, color: ['#3a3230', '#1e1a18'], split: false },
      behind: () => {
        // しっぽ（みじかく、先に 毛）
        const tail = snake([[63, -24], [67.4, -18], [68.4, -7], [68, 2]], [2.4, 2, 1.6, 1.2], 16);
        shape(ctx, tail.outline, '#665e58', edge, 0.4);
        lock(ctx, 68, 1, PI / 2, 5, 1.6, '#221e1c', 0.1);
      },
      pattern: () => {
        // すなぼこりの ついた せなか（上が すこし うすい）と なめらかな ひふの つや
        ctx.fillStyle = vgrad(ctx, -40, -18, ['rgba(176,160,140,0.3)', 'rgba(176,160,140,0)']);
        ctx.fillRect(-120, -42, 240, 26);
        bulge(ctx, -28, -26, 16, 'rgba(240,230,220,0.14)');
        bulge(ctx, 50, -22, 15, 'rgba(240,230,220,0.14)');
        bulge(ctx, 10, -26, 18, 'rgba(240,230,220,0.08)');
        bellyShade(ctx, 2, 16, '20,16,14', 0.25);
        // あさい しわ（くびの つけね・かたの うしろ・ももの 前だけ）
        crease(ctx, [[-44, -28], [-42.6, -20], [-44, -12]], 1.1);
        legShade(ctx, [BRHINO.nearF.slice(2), BRHINO.nearH.slice(2)], 'rgba(20,16,14,0.22)', 'rgba(240,230,220,0.12)');
        // とがった 上の くちびるの まるみ
        bulge(ctx, -86, -4, 4.4, 'rgba(240,230,220,0.2)');
        bulge(ctx, -60, -14, 10, 'rgba(240,230,220,0.12)'); // ほおの まるみ
      },
      furs: [],
      vol: { dark: 0.16, wide: 4.2, light: 0.08 },
    });
    // みみ（まるく 立つ。ふちに みじかい 毛）
    const ear = [[-50.6, -36], [-52.6, -42], [-51, -47.6], [-47.4, -48.6], [-44.6, -45], [-45.6, -38.4]];
    shape(ctx, ear, lgrad(ctx, -50, -36, -48, -48, ['#6e6660', '#5e5650']), null);
    shape(ctx, [[-50, -38.6], [-50.6, -43.6], [-48.6, -46.4], [-47, -44], [-47.4, -39.6]], 'rgba(150,120,112,0.5)', null);
    openEdge(ctx, ear, 1, 5, edge, 0.45);
    fuzz(ctx, [[-51.6, -45], [-50, -48], [-47.4, -48.6], [-45.4, -46]], (i) => -PI / 2 - 0.5 + i * 0.45, () => '#3a3432', 9, 1, 1271, 0.3);
    // つの 2本（前は 長く うしろへ そる、うしろは みじかい）
    tine(ctx, [[-69.4, -31], [-70.6, -36.6], [-70.4, -41.6], [-68.6, -45.6]], 5.4, hornFill(-69, -31, -69, -46), 'rgba(16,12,10,0.9)', 0.45, 0.2);
    const front = [[-79.6, -17.6], [-81.6, -25], [-82, -32], [-80.6, -38.6], [-77.6, -44]];
    const F = tine(ctx, front, 7.4, hornFill(-80, -18, -78, -44), 'rgba(16,12,10,0.9)', 0.45, 0.15);
    within(ctx, F.outline, () => {
      stroke(ctx, front.slice(0, 4).map(([x, y]) => [x - 1.4, y]), 'rgba(255,248,236,0.18)', 1.4);
      for (let k = 0; k < 5; k++) stroke(ctx, [[-84, -21 - k * 4.4], [-77, -23 - k * 4.4]], 'rgba(20,16,12,0.18)', 0.5);
    });
    // はなの あな・口・目
    oval(ctx, -82.4, -8.6, 0.9, 1.6, '#100c0a', null, 0, -0.6);
    stroke(ctx, [[-85.6, 0.4], [-81, 2.2], [-73, 2.4]], 'rgba(10,8,6,0.6)', 0.45);
    mEye(ctx, -63.4, -22.6, 1.5, { iris: '#2a1608', pupil: 'round', pr: 0.55, lid: 'rgba(0,0,0,0.85)' });
    stroke(ctx, [[-66, -25.4], [-63.4, -26], [-61, -25]], 'rgba(20,16,14,0.45)', 0.6); // まぶたの しわ
  },
};

// ========== ジャワマメジカ（オス・真横・左むき・ゆっくり あるく） ==========
// ウサギ くらいの 小さな からだ。せなかは まるく 弓なり（こしが 高い）、小さく とがった あたま。つのは ない。オスは うわあごの 小さな きばが 口の よこから 下へ 出る。
// のどに しろい すじ（しろと ちゃの しま）。えんぴつ くらい ほそい あし。あかちゃいろの せなか、おなかは しろ。大きな くろい 目
// キョンは つのと ひたいの くろい すじ、ニホンジカは 大きな つのと しろい てん ― ここが 見分け方
// 資料（ウィキペディア・Animal Diversity Web・ギネス・Ultimate Ungulate など）: からだの 長さ 30〜47センチ、かたの 高さ 20〜25センチ、
// しっぽ 5センチ。「ウサギ くらいの 大きさ」「えんぴつ くらいの 太さの あし」「オスには つのが なく、きばが ある」
// → この 絵: かたの 高さ 40、こしの 高さ 52、どう 60（かたの 高さの 1.5ばい）、むねの ふかさ 17、あし 23（とても 細い）
// v0.21.12 見なおし: はじめは どうが 長く せなかが たいらで、ネズミの なかまに 見えた → どうを みじかく、せなかを まるく 高く
// 大きさが わかる ように、足もとに じめんの 草（葉が あたまと 同じ くらい）を そえる
const MOUSE = (() => {
  const RF = [2.4, 1.4, 0.95, 1.2, 1.1];
  const RH = [3.6, 1.5, 1, 1.2, 1.1];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-14, 20], -18, RF, { kx: -0.3, pl: 2.6 });
  const farF = fore([-8, 20], -3, sm(RF), { kx: 0.3, pl: 2.6 });
  const nearH = hind([24, 16], [31, 30.5], 31.4, RH, { pl: 2.6 });
  const farH = hind([18, 16], [20, 30.9], 17, sm(RH), { pl: 2.6 });
  // （2回目の 見なおし: まだ せなかが たいらで、あたまが 前へ 長く のびて ネズミに 見えた → かたを ひくく、こしを 高く（弓なりを 14）、
  //  あたまは 小さく 前・下へ むける。からだは たまごを ほそい あしに のせた ような 形）
  const torso = roundPoly([[-18, 5], [-8, 0], [4, -5], [16, -8.6], [26, -8], [33, -4], [37, 4], [35, 12], [30, 17], [18, 20.6], [4, 21.4], [-8, 20.6], [-18, 18.6], [-23, 13], [-22, 8]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-14, 12, 7, 9, 0.15], k: 4 }, // かた
      { e: [27, 8, 9.4, 11, -0.2], k: 4 }, // もも（こしが 高い）
      // くび（かたから 前・上へ。あたまを かたの 高さに もつ。のどは ほそく）
      { p: [[-16, 4], [-22, 0.4], [-26.6, -2.6], [-29, -4], [-28, 1], [-27, 7], [-24, 13], [-15, 14]], k: 4 },
      // あたま: ちいさな シカの あたま（ニホンジカの あたまを 小さく した 形。つのは ない）。ほそい くさび形で、
      // ひたいから はなすじは まっすぐ、口先へ ほそく とがる（4回目の 見なおし: まるい あたま・みじかい 口先・まるい みみで、ネズミに 見えた）
      { p: [[-28, -4.5], [-32.8, -4.8], [-37.6, -2.1], [-43.2, 2.7], [-47.2, 5.6], [-48, 8], [-46.1, 9.4], [-40.8, 8.8], [-35.2, 8], [-30.4, 6.4], [-27.2, 2.4]], k: 2.4 },
      { e: [-33.4, 3.6, 3.6, 3.2], k: 1.6 }, // あごの ほね（小さく）
      { e: [-28.4, 4.7, 1.8, 1.6], k: 2 }, // あごの かどと のどの あいだを なだらかに（とがった くぼみに しない）
      ...legParts([-14, 15, 5], nearF, 1.6), toe(nearF, 1.4, 1.1, 1.4),
      ...legParts([24, 12, 6.6], nearH, 1.6, true), toe(nearH, 1.4, 1.1, 1.4),
    ],
    far: [...legParts([-8, 15, 4.6], farF, 1.4), toe(farF, 1.3, 1, 1.4), ...legParts([18, 12, 6], farH, 1.4, true), toe(farH, 1.3, 1, 1.4)],
  };
})();
const mouseDeer = {
  group: 'chevrotain', level: 3, similar: ['muntjac', 'sikaDeer', 'rabbit'],
  box: [-50, -13, 46, 47],
  draw(ctx) {
    const edge = '#2a160a';
    // じめんの 草（大きさの めやす。葉の 長さが あたまと 同じ くらい）
    const plant = (x, s, seed) => {
      const r = seeded(seed);
      for (const [a, l] of [[-2.2, 13], [-1.75, 15], [-1.2, 12], [-2.6, 9]]) {
        const aa = a + (r() - 0.5) * 0.2;
        const L = l * s;
        const cx = x + Math.cos(aa) * L * 0.5;
        const cy = G + Math.sin(aa) * L * 0.5;
        const lf = leaf(cx, cy, L, L * 0.34, aa);
        shape(ctx, lf, lgrad(ctx, x, G, x + Math.cos(aa) * L, G + Math.sin(aa) * L, ['#4e6a32', '#6e8c44', '#86a456']), 'rgba(30,44,16,0.7)', 0.35);
        stroke(ctx, [[x, G], [x + Math.cos(aa) * L * 0.9, G + Math.sin(aa) * L * 0.9]], 'rgba(30,44,16,0.45)', 0.35);
      }
    };
    plant(38, 0.95, 1281); // うしろの 草（からだの うしろに すこし かくれる）
    const { body } = quad(ctx, MOUSE, {
      edge, shadow: [-24, 40],
      farStops: ['#5a301a', '#6e3e22', '#5a3a26'], farY0: 16,
      fill: lgrad(ctx, -10, -6, 10, 44, ['#b0703e', '#a0602f', '#8a5026', '#6e401e']),
      hoofs: { near: [[MOUSE.nearF, 1.4, 1.1], [MOUSE.nearH, 1.4, 1.1]], far: [[MOUSE.farF, 1.3, 1], [MOUSE.farH, 1.3, 1]], h: 2, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // みじかい しっぽ（下へ）
        shape(ctx, [[33, 3], [36.4, 4.6], [37.4, 9.4], [35, 11], [33.4, 7.6]], '#8a5026', edge, 0.35);
      },
      pattern: (bd) => {
        // せなかは こい あかちゃ、おなかは しろ
        ctx.fillStyle = vgrad(ctx, -10, 6, ['rgba(110,56,22,0.45)', 'rgba(110,56,22,0)']);
        ctx.fillRect(-120, -12, 240, 18);
        bellyGlow(ctx, 6, 21.4, 24, 6.4, '246,232,210', 0.85);
        // のどの しろい すじ（あごの かどから のどを 下へ むねまで。しろの 中に ちゃいろの すじ 2本）
        // （のどの ふち（よこ線と りんかくの まじわり）を はかって、その すこし 内がわに 帯を おく。
        //  あごの 下に そわせると 口の 線に 見えたので、あごの かどより うしろ だけ）
        const edgeX = (y, x0) => {
          let best = x0;
          let bdist = Infinity;
          for (let i = 0; i < bd.length; i++) {
            const [ax, ay] = bd[i];
            const [bx, by] = bd[(i + 1) % bd.length];
            if ((ay - y) * (by - y) > 0 || ay === by) continue;
            const x = ax + ((bx - ax) * (y - ay)) / (by - ay);
            if (Math.abs(x - x0) < bdist) { bdist = Math.abs(x - x0); best = x; }
          }
          return best;
        };
        const thr = [];
        for (let y = 7.4; y <= 19.6; y += 0.8) thr.push([edgeX(y, -30 + (y - 7) * 0.6), y]);
        const band = snake(thr.map(([x, y]) => [x + 1.9, y]), [0.6, 3.2, 3.8, 3.8, 3.4, 1], 24);
        shape(ctx, band.outline, 'rgba(250,246,238,0.95)', null);
        stroke(ctx, thr.slice(1, -1).map(([x, y]) => [x + 1.3, y]), 'rgba(120,62,26,0.8)', 0.7);
        stroke(ctx, thr.slice(2, -2).map(([x, y]) => [x + 2.6, y]), 'rgba(120,62,26,0.7)', 0.7);
        bulge(ctx, -12, 7, 8, 'rgba(255,226,190,0.2)');
        bulge(ctx, 24, -1, 10, 'rgba(255,226,190,0.2)');
        legShade(ctx, [MOUSE.nearF.slice(2), MOUSE.nearH.slice(2)], 'rgba(60,30,12,0.2)', 'rgba(255,236,210,0.2)');
      },
      furs: [
        { n: 240, len: 1.1, dir: (x, y) => (y > 17 ? PI / 2 : x < -26 ? 0.55 : 0.1 - (x - 10) * 0.012), color: 'rgba(90,44,16,0.22)', seed: 1282, w: 0.18 },
        { n: 150, len: 1.1, dir: (x, y) => (y > 17 ? PI / 2 : 0.1 - (x - 10) * 0.012), color: 'rgba(255,230,196,0.2)', seed: 1283, w: 0.18 },
      ],
      vol: { dark: 0.14, wide: 3, light: 0.08 },
    });
    plant(-30, 0.85, 1284); // 前の 草（まえあしの 前）
    // みみ（小さめの 木の葉形。あたまの うしろに つき、うしろ・上へ ねる）
    const ear = [[-28.6, -4.2], [-27.6, -7.6], [-25.4, -10.4], [-23.2, -11.2], [-22.8, -9], [-24, -5.6], [-25.6, -3]];
    shape(ctx, ear, lgrad(ctx, -28, -4, -23, -11, ['#a0602f', '#8a5026']), null);
    shape(ctx, [[-27.2, -4.8], [-25.8, -8.4], [-23.8, -9.8], [-24, -7.4], [-25.4, -4.4]], 'rgba(230,196,166,0.6)', null);
    openEdge(ctx, ear, 0, 5, edge, 0.4);
    // くろい はなさき（シカと 同じ。口先の はしに）
    shape(ctx, [[-48.6, 6], [-47, 5.4], [-46.2, 6.8], [-47, 8.4], [-48.4, 8.4]], '#16100c', null);
    disc(ctx, -47.4, 6.2, 0.35, 'rgba(255,255,255,0.35)');
    // 口と オスの 小さな きば（上の くちびるの 下から 先だけ のぞく）
    stroke(ctx, [[-47, 9.2], [-44, 9.3], [-41, 8.9]], 'rgba(30,14,6,0.6)', 0.35);
    const fang = snake([[-43.6, 8.4], [-43.5, 9.6], [-43.1, 10.4], [-42.6, 10.9]], [0.7, 0.6, 0.4, 0.08], 10);
    within(ctx, [[-48, 9.3, 1], [-39, 9.1, 1], [-39, 14, 1], [-48, 14, 1]], () => shape(ctx, fang.outline, '#fbf7ee', 'rgba(50,30,16,0.9)', 0.25));
    // 目（大きく くろい。ニホンジカと 同じ ところ）
    mEye(ctx, -36.4, 0.8, 2.3, { iris: '#1a0e06', pupil: 'round', pr: 0.7, lid: 'rgba(20,10,4,0.85)' });
  },
};

// ========== ジェレヌク（オス・真横・左むき・うしろあしで 立って 木の 葉を たべる） ==========
// うしろあしで 立ち、まえあしを やぶの えだに かけて、高い ところの 葉を たべる（レイヨウで ほぼ ただ 1つ ささえなしで 立てる）。
// とても 長く ほそい くび、小さな あたまと 大きな みみ。オスの つのは 太く、うしろへ まがって 先が 前を むく（わの すじ）。
// せなかは あかちゃいろの 「くら」、わきは うすい ちゃ、おなかは しろ。目の まわりに しろい わ。インパラは 4本の あしで 立ち、
// くびは みじかく、せなか・わき・おなかの 3だんの いろ ― ここが 見分け方
// 資料（ブリタニカ・ウィキペディア・ロサンゼルス動物園 など）: かたの 高さ 80〜105センチ、頭胴長 140〜160センチ（≒ 0.63）。
// 「こしの ほねと 力づよい うしろあしで ささえなしに 立つ」。オスの つのは 25〜44センチ
// → この 絵（立った すがた）: どう（こし〜むね）64、くび 40、あたま 26、つの 30。うしろあしは じめんに まっすぐ、どうは 60度 かたむく
// v0.21.12 見なおし: カードの 中で 小さく 見えた（カードは よこ長 3:2 なので、たてに 高い 絵は 高さで ちぢめられる）。
// → こし（もも の つけね）を 中心に 上半身を 16度 前へ かたむけ、つのを すこし みじかく して 絵の 高さを へらす。
//   やぶは 細い みき 1本と 葉の かたまりに して、まえあしと 口の すぐ 前に よせる（ジェレヌクが 絵の 主役に なる ように）
const GPIV = [15, -4]; // かたむける 中心（こし）
const GU = (pts) => rot(pts, GPIV[0], GPIV[1], -16); // 上半身の 点を かたむける
const GERE = (() => {
  // うしろあし（じめんに 立つ。ひざは 前、とび節は うしろ。かたむけない）
  const RH = [6.2, 2.6, 1.8, 2.1, 1.9];
  const nearH = hind([6, 8], [17, 27], 9.6, RH, {});
  const farH = hind([12, 7], [23, 27.4], 18, RH.map((v) => v * 0.92), {});
  // まえあし（ひじ → まえひざ → 管 → ひづめ。えだに かける）
  const nearF = GU([[-12, -44, 3.8], [-16, -47.6, 3], [-24, -56, 2.3], [-27, -62.6, 1.7], [-29.4, -68.6, 1.7], [-31.4, -72, 2], [-34, -73.6, 1.9]]);
  const farF = GU([[-8, -48, 3.4], [-11.6, -52, 2.8], [-18, -62, 2.1], [-20.4, -68.6, 1.6], [-22.4, -74.6, 1.6], [-24.4, -78, 1.8], [-27, -79.6, 1.7]]);
  const torso = GU(roundPoly([[6, -64], [12, -50], [18, -36], [23, -24], [26, -14], [26, -4], [22, 4], [12, 9], [4, 1], [-3, -12], [-10, -26], [-14.6, -40], [-17.4, -52], [-13.6, -61], [-4, -65.6]]));
  const ch = (c) => { const [[a, b]] = GU([[c[0], c[1]]]); return [a, b, c[2]]; };
  const cheek = GU([[-9, -103]])[0];
  return {
    nearH, farH, nearF, farF, torso,
    body: [
      { p: torso },
      { e: [16, -8, 10, 13, 0.3], k: 5 }, // ももの 筋肉（こしの ところ。かたむけない）
      // くび（どうの 上から 上へ。つけねは ひろく、あたまへ ほそく）
      { p: GU([[6, -62], [4, -72], [1, -82], [-1, -92], [-2, -100], [-8, -103], [-12, -100], [-12, -90], [-12, -80], [-13, -70], [-15, -58]]), k: 5 },
      // あたま（小さく ほそい くさび形。口先を 葉の ほうへ）
      { p: GU([[-2, -106], [-8, -109], [-14, -108.6], [-20, -106], [-25, -103], [-28, -101], [-28.6, -98.6], [-26, -97.4], [-21, -98], [-15, -99], [-9, -99.6], [-4, -100.6]]), k: 2.4 },
      { e: [cheek[0], cheek[1], 5, 4.4], k: 2 }, // ほお
      { c: [...ch([-8, -52, 7]), ...nearF[0]], k: 5 }, ...chain(nearF, 2),
      ...legParts([15, -6, 9], nearH, 2.2, true), toe(nearH, 2.2, 1.9),
    ],
    far: [{ c: [...ch([-4, -56, 6]), ...farF[0]], k: 4 }, ...chain(farF, 2), ...legParts([18, -6, 8], farH, 2, true), toe(farH, 2, 1.8)],
  };
})();
// やぶ（アカシアの ような とげの ある 木）: 細い みき 1本が 地面から 口の 前の 葉の かたまりまで のび、
// とちゅうから わかれた えだに 手前の まえあしの ひづめを かける
const GB_LEAF = GU([[-35, -103]])[0]; // 口の 前の 葉の かたまりの まんなか
const GB_HOOF = GERE.nearF[GERE.nearF.length - 1];
const GB_STEM = [[-50, 44], [-51, 20], [-52.4, -4], [-53.6, -28], [-55, -48], [-57, -62], [GB_LEAF[0] + 0.6, GB_LEAF[1] + 12], [GB_LEAF[0] + 1, GB_LEAF[1] + 3]];
// ひづめを のせる えだ（ひづめの すぐ 下を とおる）
const GB_TWIG = [[-55.2, -44], [-53.4, -50], [GB_HOOF[0] + 0.4, GB_HOOF[1] + 2.8], [GB_HOOF[0] + 5, GB_HOOF[1] - 1.4], [GB_HOOF[0] + 9, GB_HOOF[1] - 4]];
const gerenuk = {
  group: 'bovid', level: 3, similar: ['impala', 'gemsbok', 'giraffe'],
  box: [-70, -121, 33, 47],
  draw(ctx) {
    const edge = '#3a200e';
    const Q = GERE;
    const r = seeded(1291);
    const P1 = (x, y) => GU([[x, y]])[0]; // 上半身の 1点
    // じめんの かげ（うしろあしの 下と やぶの 根もと）
    groundShadow(ctx, -2, 30);
    groundShadow(ctx, -56, -44);
    // やぶ: みき・とげ・葉の かたまり
    const leaves = (x, y, n, sz) => {
      for (let k = 0; k < n; k++) {
        const a = r() * PI * 2;
        const d = r() * sz;
        const lx = x + Math.cos(a) * d;
        const ly = y + Math.sin(a) * d * 0.8;
        shape(ctx, leaf(lx, ly, 3.4, 1.7, r() * PI), r() < 0.5 ? '#5e7a36' : '#7a9a46', 'rgba(30,44,16,0.6)', 0.25);
      }
    };
    const branch = (pts, w) => {
      const b = tine(ctx, pts, w, lgrad(ctx, pts[0][0], pts[0][1], pts[pts.length - 1][0], pts[pts.length - 1][1], ['#6a4e36', '#7e5e42']), 'rgba(40,26,14,0.85)', 0.4, 0.4);
      const R2 = resample(pts, 10);
      for (let i = 1; i < 9; i += 2) {
        const [x, y] = R2[i];
        stroke(ctx, [[x, y], [x + (r() - 0.5) * 3, y - 2.4]], 'rgba(240,232,216,0.9)', 0.45);
      }
      return b;
    };
    branch(GB_STEM, 3.6);
    branch(GB_TWIG, 2);
    leaves(GB_TWIG[4][0] + 1, GB_TWIG[4][1] - 1, 8, 3);
    // むこうの あし（こい 色）・むこうの つの・むこうの みみ
    const body = blob(Q.body);
    const far = blob(Q.far, { all: true });
    farLegs(ctx, far, ['#9a6a42', '#b08458', '#c8a888'], edge, -80);
    hoofAt(ctx, far, ...hoofSpan(Q.farH, 2, 1.8), 3, ['#2a2420', '#0e0c0a']);
    const [fx, fy] = Q.farF[Q.farF.length - 1];
    shape(ctx, [[fx - 1.6, fy - 1.4], [fx + 1.4, fy - 2.6], [fx + 2.4, fy + 0.6], [fx - 0.6, fy + 2]], '#1a1410', null);
    // つの（すこし みじかく。うしろへ → 上へ → 先が 前へ の S字。わの すじ）
    const HORN = GU([[-8, -108], [-7.4, -113], [-5.6, -118], [-5, -123], [-6.4, -127.4], [-9, -130]]);
    const horn = (dx, dy, fill, lw) => {
      const P = HORN.map(([x, y]) => [x + dx, y + dy]);
      const h = tine(ctx, P, 3.6, fill, 'rgba(14,10,6,0.9)', lw, 0.25);
      within(ctx, h.outline, () => rings(ctx, P, 3.6, 0.3, 3.6, 7, 'rgba(0,0,0,0.5)', 0.45));
    };
    horn(2.6, -0.8, '#2e241c', 0.3);
    const LEAN = (-16 * PI) / 180;
    const earAt = (x, y, len, w, ang) => { const [ex, ey] = P1(x, y); return donkeyEar(ex, ey, len, w, ang + LEAN); };
    shape(ctx, earAt(-1.6, -107.4, 11, 5.2, -0.85), '#9a6a42', edge, 0.4); // むこうの みみ（手前より 上へ むける）
    // からだ: せなか（うしろがわ）は あかちゃの くら、わきは うすい ちゃ、おなか（前がわ）は しろ
    const [g0, g1] = GU([[-10, -26], [22, -42]]);
    shape(ctx, body, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['#f6efe2', '#e2c49c', '#cfa274', '#b06c3c', '#9a5a30']), null);
    within(ctx, body, () => {
      // くびと あたまは うすい ちゃ（くびの うしろは こい）。くびの つけねで ぼかす
      const [n0, n1] = GU([[-14, -84], [4, -84]]);
      const neckFill = lgrad(ctx, n0[0], n0[1], n1[0], n1[1], ['rgba(214,176,128,0.9)', 'rgba(206,164,116,0.9)', 'rgba(176,112,64,0.9)']);
      shape(ctx, GU([[-30, -116], [12, -116], [12, -70], [-30, -70]]), neckFill, null);
      const [v0, v1] = GU([[-8, -70], [-8, -54]]);
      shape(ctx, GU([[-30, -70], [12, -70], [12, -54], [-30, -54]]), lgrad(ctx, v0[0], v0[1], v1[0], v1[1], ['rgba(206,164,116,0.9)', 'rgba(206,164,116,0)']), null);
      // まえあしは うすい ちゃ（どうの しろい おなかの 色が あしに かからない ように）
      for (let i = 0; i < Q.nearF.length - 1; i++) {
        const [x1, y1, r1] = Q.nearF[i];
        const [x2, y2] = Q.nearF[i + 1];
        stroke(ctx, [[x1, y1], [x2, y2]], 'rgba(204,160,112,0.92)', r1 * 2 + 1.4);
      }
      // あしは うすい ちゃ、ひざから 下は すこし こい
      ctx.fillStyle = vgrad(ctx, 8, 44, ['rgba(200,160,118,0)', 'rgba(196,150,104,0.85)', 'rgba(170,120,80,0.9)']);
      ctx.fillRect(-10, 8, 50, 38);
      // 目の まわりの しろい わ・口の まわり・のどの しろ
      const [ex, ey] = P1(-14.6, -105);
      shape(ctx, ell(ex, ey, 3.4, 2.8, 14, -0.2 + LEAN), 'rgba(250,246,238,0.95)', null);
      shape(ctx, GU([[-28.6, -99], [-24, -97.6], [-19, -98.2], [-15, -99.6], [-18, -101], [-24, -100.6]]), 'rgba(250,246,238,0.85)', null);
      stroke(ctx, GU([[-12, -100], [-12.6, -90], [-13, -80], [-14, -70]]), 'rgba(250,244,232,0.45)', 2.4);
      // つやと 筋肉の かげ
      bulge(ctx, 14, -10, 10, 'rgba(255,236,206,0.25)');
      const [bx, by] = P1(-6, -50);
      bulge(ctx, bx, by, 9, 'rgba(255,236,206,0.22)');
      stroke(ctx, [[2, -20], [8, -10], [10, 2]], 'rgba(120,70,30,0.1)', 2.6); // ももの 前
      legShade(ctx, [Q.nearH.slice(2), Q.nearF.slice(1)], 'rgba(90,50,20,0.2)', 'rgba(255,246,230,0.3)');
    });
    const fdir = (x, y) => (y > 4 ? PI / 2 : y < -60 ? -PI / 2 + 0.1 + LEAN : 1.05 + LEAN * 0.6);
    furFlow(ctx, body, 360, 1.2, fdir, 'rgba(110,56,22,0.18)', 1292, 0.18);
    furFlow(ctx, body, 220, 1.2, fdir, 'rgba(255,240,214,0.22)', 1293, 0.18);
    volume(ctx, body, { dark: 0.14, wide: 3.2, light: 0.08 });
    shape(ctx, body, null, edge, 0.55);
    hoof(ctx, body, ...hoofSpan(Q.nearH, 2.2, 1.9), 3.2, ['#2a2420', '#0e0c0a']);
    // まえあしの ひづめ（えだに かける）
    const [nx, ny] = Q.nearF[Q.nearF.length - 1];
    shape(ctx, [[nx - 1.8, ny - 1.6], [nx + 1.6, ny - 2.8], [nx + 2.6, ny + 0.6], [nx - 0.8, ny + 2.2]], '#1a1410', 'rgba(0,0,0,0.6)', 0.3);
    // しっぽ（みじかく、先が くろい。しりに そって たれる）
    const tail = snake(GU([[25, -12], [28, -7], [29.4, 0], [29.6, 5]]), [2, 1.8, 1.5, 1], 14);
    shape(ctx, tail.outline, '#a8663a', edge, 0.35);
    const [tx, ty] = P1(29.6, 3);
    lock(ctx, tx, ty, PI / 2 + LEAN, 5, 1.8, '#1a120c', 0.1);
    // 大きな みみ（うしろ・上へ。うちがわは しろっぽく、ふちに こい 線）
    const ear = earAt(-4.4, -105.6, 13, 6.4, -0.32);
    const [a0, a1] = GU([[-4, -106], [8, -110]]);
    shape(ctx, ear, lgrad(ctx, a0[0], a0[1], a1[0], a1[1], ['#c08a58', '#b07a4a']), null);
    within(ctx, ear, () => {
      const inner = earAt(-3.6, -105.6, 10.6, 3.6, -0.3);
      shape(ctx, inner, 'rgba(250,240,226,0.8)', null);
      stroke(ctx, inner.slice(1, 10), 'rgba(60,30,12,0.5)', 0.5);
    });
    stroke(ctx, ear.slice(1, 10), edge, 0.45);
    const [h0, h1] = [HORN[0], HORN[HORN.length - 1]];
    horn(0, 0, lgrad(ctx, h0[0], h0[1], h1[0], h1[1], ['#3a2e24', '#4a3c30', '#2a2018']), 0.4); // 手前の つの
    // 葉の かたまり（口の 前。手前に かさなる）
    leaves(GB_LEAF[0], GB_LEAF[1], 24, 6);
    // はな・口・目
    shape(ctx, GU([[-28.8, -100.6], [-27.4, -102], [-26, -100.6], [-27.4, -99.6]]), '#1a120c', null);
    stroke(ctx, GU([[-28.4, -98.4], [-25, -98], [-21.6, -98.6]]), 'rgba(30,16,8,0.6)', 0.4);
    const [mx, my] = P1(-14.6, -105);
    mEye(ctx, mx, my, 1.8, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(20,10,4,0.85)' });
  },
};

export const SPECIES = {
  donkey,
  africanBuffalo,
  muskOx,
  ibex,
  bighorn,
  muntjac,
  gerenuk,
  babirusa,
  blackRhino,
  mouseDeer,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  donkey: [[-49, -68], [-30, -46], [-64, -22], [-17, -24]],
  muskOx: [[6, 28], [-52, 0], [12, -28], [-38, 40]],
  ibex: [[-24, -65], [-58, -12], [8, -6], [24, -12]],
  bighorn: [[-25, -32], [42, -10], [6, -12], [-55, -20]],
  muntjac: [[30, -8], [-36, -26], [-49.6, 4], [-44, -12]],
  gerenuk: [[13, 30], [-27.2, -75.1], [-26.7, -102.3], [-36.5, -108.9]],
  babirusa: [[-40, -23], [-55, -2], [8, -10], [-24, 32]],
  blackRhino: [[-81, -32], [-86, -2], [-60, -30], [-48, -45]],
  mouseDeer: [[6, 5], [-43.2, 10.6], [-28, 12], [-17, 34]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
