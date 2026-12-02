// catalog/animal9.js — どうぶつの ずかん画: ウシ・ウマ・ゾウの なかま 10種（v0.21.8。30種を 足して 90種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal10.js を 1つに まとめる。
// きまり（v0.21.0〜v0.21.7 で 決まった こと）:
// - 見分けポイント（i18n/zukan/animal.js の marks）を 先に 決めて その とおりに 描く。オスと メスで ちがう 種類は オス
// - 真横（左むき）。四つあしは 4本を そろえて つっ立たせない（ゆっくり 歩く すがた）。見える 関節は ひざ（とび節）と ひづめの 上だけ
// - からだは v0.21.6 の ウシと 同じ 作り方: どうは 角を まるめた 多角形 1つ（だえんを かさねると ふくらんで 見える）。
//   あしは 細く まっすぐな 柱（ikLeg。上の ほねを みじかく して ひじを まげすぎない）。あたまは 大きく しすぎない
// - こぶ・き甲は なだらかに（バイソンの こぶが「垂直すぎ」と 言われた）。強い けもの（スイギュウ・インドサイ）は 強そうに
// - 口は とじる。毛・たてがみは からだの ふちから はえる（ふちから はなれて 浮かない。根もとは ふちの すこし 内がわ）

import {
  PI, ell, shape, stroke, disc, oval, within,
  vgrad, hgrad, lgrad, rgrad, seeded, bbox, resample,
  volume, snake, furFlow, mEye, blob, chain,
} from '../draw.js';
import {
  groundShadow, openEdge, hoof, hoofAt, farLegs, legShade, bellyShade, bulge, toe, hoofSpan, ikLeg, G,
} from './animal3.js';
import { fuzz, lock } from './animal2.js';

// ---------- 部品（この ファイルだけ） ----------

// 角を まるめる（チャイキン法。とじた 多角形）。animal3.js の ウシと 同じ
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

// ---------- あしの 骨組み（v0.21.9 体つきの 見なおし。開発者の 指摘「脚の 太さや 関節、体の 太さを 資料を 見て 改善」） ----------
// 前は「角の まるい 箱に 同じ 太さの 筒の あし」だった。実物の ひづめの ある けものは:
// - かた（肩甲骨〜上腕）と もも（大たい〜すね）は 大きな 筋肉の かたまりで、どうの りんかくの 一部。自由に 見える まえあしは むねの 線の ひじ から
// - まえあし: ひじ → 前うで（下へ ほそく なる）→ 手根（まえひざ。小さな ふし）→ 細く まっすぐな 管 → 球節（小さな ふくらみ）→ つなぎ（前へ ねる）→ ひづめ
// - うしろあし: ひざ（わきばらの ひだの 所）→ すね（下・うしろへ ほそく なる）→ とび節（うしろへ とがる）→ ほぼ 垂直の 細い 管 → 球節 → つなぎ → ひづめ
// 見える 関節は まえひざ・とび節・球節 だけ（ふしは 管より 2わり 太い くらい。大きく すると 関節が 多く 見える）
// fore(E, footX, r, o): E = ひじ [x, y]、footX = 足を おく x、r = [ひじ, まえひざ, 管, 球節, 足先] の 半径。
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
// hind(S, K, footX, r, o): S = ひざ [x, y]、K = とび節 [x, y]、r = [ひざ, とび節, 管, 球節, 足先] の 半径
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

// 四つあしの からだを ぬる 手順（animal6.js と 同じ）:
// かげ → うしろに ある もの（しっぽ など）→ むこうの あし → からだ（ぬり → もよう → 毛なみ → まるみ → ふち）→ ひづめ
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
// りんかくの 高さ y での いちばん 左（前）の x / たて線 x と まじわる y の うち y0 に いちばん 近い もの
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
// よこ線 y と まじわる x の うち x0 に いちばん 近い もの
function nearEdgeX(poly, y, x0) {
  let best = x0;
  let bd = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((ay - y) * (by - y) > 0 || ay === by) continue;
    const x = ax + ((bx - ax) * (y - ay)) / (by - ay);
    if (Math.abs(x - x0) < bd) { bd = Math.abs(x - x0); best = x; }
  }
  return best;
}
// りんかくに そった 線（x0〜x1 を n こ。y0 = だいたいの 高さ）を、ふちから d だけ 内がわ（下が ＋）に
const edgeLine = (poly, x0, x1, y0f, n, d) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    out.push([x, nearEdgeY(poly, x, y0f(x)) + d]);
  }
  return out;
};
// 毛の ふさ（たてがみ・あごひげ・ながい 毛の すそ）: 根もとの 線 base（からだの ふちの 内がわ）から ang の むきへ len の 毛。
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
  furFlow(ctx, poly, P.length * 8, L0 * 0.5, (x, y) => a0, streak, seed + 1, 0.3, 0.25);
  furFlow(ctx, poly, P.length * 4, L0 * 0.4, (x, y) => a0, light, seed + 2, 0.25, 0.25);
  stroke(ctx, tips, edge, lw);
  return poly;
}

// ========== スイギュウ（アジアスイギュウを かいならした もの・オス・真横・左むき・ゆっくり あるく） ==========
// うしろへ ゆみの ように ひろがる 大きな つの（ひらたく、しわの すじ）。はいいろ〜くろの 毛の すくない ひふ。
// ひらたい ひたいと まっすぐ 前へ のびた かお（あたまを 低く 前へ 出す）。どろあびが すきで あしに どろ。
// 比率: かたの 高さ 82、からだの 長さ 116、むねの ふかさ 50（ウシより ふかく がっしり）、あし 34。強そうに: 太い くび・ふかい むね
// 資料（v0.21.9）: オスの かたの 高さ 129〜133センチ、頭胴長 240〜300センチ（0.48）。「がっしりした たるの ような むね、あしは みじかめ」。
// → かたの 高さ 84、あたま〜しり 158、むねの ふかさ 50（かたの 高さの 6わり）、あし（ひじ〜じめん）37。太い あしにも まえひざ・とび節の 形を つける
const BUF = (() => {
  const RF = [6.6, 4.8, 3.7, 4.3, 4.2];
  const RH = [8.6, 4.8, 3.8, 4.3, 4.2];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-38, 7], -45, RF, { kx: -0.6, pl: 4.4 });
  const farF = fore([-27, 7], -25, sm(RF), { kx: 0.4, pl: 4.4 });
  const nearH = hind([47, 3], [60, 21], 60.4, RH, { pl: 4.4 });
  const farH = hind([37, 3], [41, 21.6], 37, sm(RH), { pl: 4.4 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-30, -40], [-10, -38.4], [16, -37], [40, -38], [54, -36], [63, -29], [66, -18], [64, -6], [58, 2], [46, 4], [26, 9], [4, 11], [-18, 10.6], [-36, 8], [-47, 2], [-52, -12], [-50, -26], [-42, -36]]) },
      { e: [-36, -14, 15, 20, 0.15], k: 8 }, // かたの 筋肉
      { e: [52, -14, 14, 17, -0.2], k: 8 }, // ももの 筋肉
      ...chain([[-36, -24, 16], [-48, -27, 14], [-57, -29, 11.6]], 7), // くび（太く みじかく 前へ）
      // あたま（すこし 上げて 前へ。ひたいは ひらたく、はなすじは まっすぐ、はなづらは ひろい）
      { p: [[-54, -40], [-60, -42.6], [-66, -40.6], [-74, -34], [-82, -26.6], [-88, -21.6], [-90.6, -17], [-89, -12.6], [-83, -11.6], [-76, -14], [-68, -19], [-61, -24], [-54, -29]], k: 4 },
      { e: [-63, -29, 7.4, 8.4], k: 3 }, // ほお
      ...legParts([-38, -2, 12], nearF), toe(nearF, 4, 4.2),
      ...legParts([52, -8, 14], nearH, 2.4, true), toe(nearH, 4, 4.2),
    ],
    far: [...legParts([-27, -2, 11], farF), toe(farF, 3.8, 4), ...legParts([42, -8, 13], farH, 2.4, true), toe(farH, 3.8, 4)],
  };
})();
// つの（ひらたく 太い。あたまの 上の よこから 出て、くびの 線に そって うしろへ ほぼ 水平に のびる 浅い 三日月形（よこに ねた C）。
// いちばん 高い ところも あたまの てっぺんより すこし 上 だけ。先は かたの あたりで 上・うちへ まがる。
// v0.21.8 見なおし: 前は 上へ 立ってから うしろへ まがり、アイベックスの つのに 見えた）
const BUF_HORN = [[-57, -39.6], [-52, -44.4], [-44, -46.8], [-35, -47.2], [-27, -46.4], [-20.6, -47.2], [-16.6, -50.6], [-15, -55.4]];
const waterBuffalo = {
  group: 'bovid', level: 2, similar: ['cow', 'bison', 'yak'],
  box: [-92, -59, 67, 47],
  draw(ctx) {
    const edge = '#16161a';
    const horn = (dx, dy, fill, lw) => {
      const P = BUF_HORN.map(([x, y]) => [x + dx, y + dy]);
      const s2 = tine(ctx, P, 11, fill, 'rgba(12,10,8,0.9)', lw, 0.07);
      within(ctx, s2.outline, () => {
        rings(ctx, P, 11, 0.3, 5.8, 15, 'rgba(10,8,6,0.55)', 0.6);
        rings(ctx, P.map(([x, y]) => [x + 0.7, y]), 11, 0.3, 5.8, 15, 'rgba(255,250,240,0.1)', 0.4);
        stroke(ctx, P.slice(1, 6).map(([x, y]) => [x + 0.6, y - 2.8]), 'rgba(255,250,236,0.16)', 1.4);
      });
    };
    horn(5, -3.6, lgrad(ctx, -54, -46, -6, -58, ['#3a3834', '#2c2a28', '#1a1918']), 0.35); // むこうの つの（すこし 上・うしろに ずらして 2本に 見せる）
    const { body } = quad(ctx, BUF, {
      edge, shadow: [-56, 68],
      farStops: ['#2a2a2e', '#3a3a3c', '#6a5a46'], farY0: 0,
      fill: lgrad(ctx, -10, -42, 10, 44, ['#66666a', '#4e4e52', '#3c3c40', '#2c2c30']),
      hoofs: { near: [[BUF.nearF, 4, 4.2], [BUF.nearH, 4, 4.2]], far: [[BUF.farF, 3.8, 4], [BUF.farH, 3.8, 4]], h: 5.2, color: ['#3a3430', '#141210'] },
      behind: () => {
        // しっぽ（とび節まで。先に くろい ふさ）
        const tail = snake([[58, -33], [63, -29], [65.4, -16], [66, 2], [66.6, 16]], [2.6, 2.2, 1.9, 1.6, 1.4], 26);
        shape(ctx, tail.outline, '#3a3a3e', edge, 0.45);
        lock(ctx, 66.6, 14, PI / 2 + 0.05, 10, 2.4, '#141416', 0.1);
      },
      pattern: () => {
        // 毛の すくない ひふの つや（かた・こし・どう）と ふかい むねの かげ
        bulge(ctx, -36, -28, 16, 'rgba(220,224,230,0.16)');
        bulge(ctx, 48, -28, 14, 'rgba(220,224,230,0.14)');
        bulge(ctx, 8, -28, 20, 'rgba(220,224,230,0.1)');
        bellyShade(ctx, 4, 18, '10,10,12', 0.3);
        bulge(ctx, -40, -8, 14, 'rgba(220,224,230,0.1)'); // ふかい むね
        // どろ（ひざ・とび節より 下が 茶色く よごれる。ふちは ぼかす）
        const r = seeded(931);
        const mud = [];
        for (let x = -96; x <= 72; x += 3) mud.push([x, 22 + Math.sin(x * 0.5) * 1.6 + (r() - 0.5) * 3]);
        shape(ctx, [...mud, [72, 46], [-96, 46]], vgrad(ctx, 18, 44, ['rgba(120,92,58,0.1)', 'rgba(116,88,56,0.55)', 'rgba(104,78,48,0.8)', 'rgba(96,72,44,0.9)']), null);
        for (let k = 0; k < 40; k++) disc(ctx, -60 + r() * 130, 22 + r() * 18, 0.6 + r() * 1, 'rgba(70,50,30,0.35)');
        legShade(ctx, [BUF.nearF.slice(2), BUF.nearH.slice(2)], 'rgba(0,0,0,0.2)', 'rgba(255,240,220,0.14)');
      },
      furs: [
        { n: 260, len: 1.4, dir: (x, y) => (y > 6 ? PI / 2 : 0.15), color: 'rgba(160,160,166,0.16)', seed: 932, w: 0.22 },
      ],
      vol: { dark: 0.18, wide: 4.4, light: 0.1 },
    });
    // みみ（よこに たれる。つのの 下）
    const ear = [[-57, -35.6], [-51, -36.2], [-45.6, -34], [-45, -31], [-49, -29.6], [-55.6, -31.6]];
    shape(ctx, ear, '#4a4a4e', null);
    shape(ctx, [[-54.4, -34], [-49.6, -34.4], [-46.6, -32.6], [-49.6, -31.4]], 'rgba(150,120,110,0.6)', null);
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    horn(0, 0, lgrad(ctx, -58, -40, -6, -56, ['#66625a', '#46443f', '#2a2926']), 0.45); // 手前の つの（ひふと にた こい はいいろ。つけねは すこし うすい）
    // はなづら（くろく ぬれた はな）・口・目
    within(ctx, body, () => {
      shape(ctx, [[-91.6, -22.6], [-86.6, -25], [-82.4, -21], [-82.4, -14], [-86, -10.6], [-91.6, -12.6]], '#1e1e20', null);
      stroke(ctx, [[-90, -20.6], [-88, -22], [-86.4, -21]], 'rgba(0,0,0,0.9)', 0.9);
      stroke(ctx, [[-89.4, -13.6], [-85, -13.2], [-80, -14.8]], 'rgba(0,0,0,0.7)', 0.5);
      stroke(ctx, [[-68, -39], [-76, -32], [-84, -24.6]], 'rgba(255,255,255,0.1)', 1.6); // ひらたい はなすじの つや
    });
    mEye(ctx, -68.4, -34, 2, { iris: '#2a1a10', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== ヘラジカ（オス・真横・左むき・ゆっくり あるく） ==========
// てのひらの ような ひらたい 大きな つの（ふちに みじかい えだ）。たれさがった 大きな はなづら（上の くちびるが 下より 前へ 出る）。
// のどの 下に たれた かわ（ベル）。かたが 高く（き甲が もりあがる）とても 長い あし、こしは 低い。からだは こげちゃ〜くろ、あしは うすい はいちゃ。
// 比率: かたの 高さ 92、からだの 長さ 82（あしの ほうが ながい）、むねの ふかさ 44、あし 46、しっぽは みじかい
// 資料（v0.21.9）: オスの かたの 高さ 190〜210センチ、頭胴長 250〜300センチ（0.72。シカの 中で いちばん あしが 長い）。
// 「まえあしが とても 長く、かたの ところで からだが ふかく、こぶの ように 見える」。→ かたの 高さ 97、どう 88、むねの ふかさ 50、あし 46。ひざ・とび節は 大きい
const MOOSE = (() => {
  const RF = [6, 4.2, 2.9, 3.5, 3.2];
  const RH = [7.6, 4.2, 3, 3.5, 3.2];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-24, -4], -33, RF, { kx: -0.8, pl: 5.4 });
  const farF = fore([-14, -4], -11, sm(RF), { kx: 0.4, pl: 5.4 });
  const nearH = hind([33, -6], [49, 17], 49.6, RH, { pl: 5.4 });
  const farH = hind([24, -6], [30, 17.6], 25, sm(RH), { pl: 5.4 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-24, -52], [-14, -55], [-2, -52], [14, -45], [32, -42], [44, -40], [51, -33], [53, -22], [50, -12], [42, -8], [30, -8], [12, -4], [-8, -2], [-24, -4], [-35, -12], [-38, -28], [-33, -44]]) },
      { e: [-22, -24, 13, 20, 0.15], k: 7 }, // かたの 筋肉
      { e: [40, -22, 13, 15, -0.25], k: 7 }, // ももの 筋肉
      ...chain([[-24, -34, 12], [-34, -38, 10], [-44, -41, 8.6]], 7), // くび（みじかく 太く 前へ）
      // あたま（長く、はなづらが 大きく たれる）
      { p: [[-42, -50], [-49, -51], [-55, -48], [-62, -42], [-69, -36], [-74, -31], [-77, -27], [-77, -22], [-73, -20], [-68, -21], [-62, -25], [-55, -31], [-48, -37], [-41, -40]], k: 4 },
      { e: [-72, -27, 6.4, 6.6, -0.5], k: 3 }, // たれた はなづら（上の くちびる）
      { p: [[-50, -36], [-49, -28], [-50, -19], [-47.6, -16.6], [-45, -22], [-43, -32], [-42, -38]], k: 2 }, // のどの 下の ベル
      ...legParts([-24, -14, 10], nearF), toe(nearF, 3.2, 3.2),
      ...legParts([39, -18, 12], nearH, 2.4, true), toe(nearH, 3.2, 3.2),
    ],
    far: [...legParts([-14, -14, 9], farF), toe(farF, 3, 3), ...legParts([30, -18, 11], farH, 2.4, true), toe(farH, 3, 3)],
  };
})();
// てのひら形の つの: つけね (bx, by) から 上・うしろへ ひろがる 板。ふちに みじかい えだ（とげ）が ならぶ
function moosePalm(bx, by) {
  const P = [[bx, by], [bx + 2, by - 6]];
  // うしろの 大きな てのひら（上の ふちに えだ 6本）
  const rim = [[bx + 6, by - 12], [bx + 14, by - 18], [bx + 24, by - 22], [bx + 33, by - 24], [bx + 40, by - 22]];
  const pts = [...P];
  pts.push([bx + 4, by - 10]);
  rim.forEach(([x, y], i) => {
    const up = i < 4 ? 5.6 : 4;
    pts.push([x - 2.4, y + 0.6], [x - 0.6, y - up], [x + 1.6, y + 0.4]);
  });
  pts.push([bx + 43, by - 18], [bx + 40, by - 14], [bx + 30, by - 13], [bx + 20, by - 11], [bx + 11, by - 7], [bx + 5, by - 2]);
  // 前の 小さな てのひら（ひたいの 上で 前へ。えだ 3本）
  const brow = [[bx - 1, by - 4], [bx - 5, by - 7], [bx - 7.6, by - 12.4], [bx - 8.6, by - 9], [bx - 11, by - 11.6], [bx - 11.6, by - 8], [bx - 14.6, by - 9.4], [bx - 13, by - 5.6], [bx - 8, by - 2], [bx - 2, by]];
  return { back: pts, brow };
}
const moose = {
  group: 'deer', level: 2, similar: ['reindeer', 'sikaDeer', 'horse'],
  box: [-80, -84, 56, 47],
  draw(ctx) {
    const edge = '#1a120c';
    const antler = (dx, dy, fill, lw) => {
      const { back, brow } = moosePalm(-44 + dx, -50 + dy);
      shape(ctx, roundPoly(back, 1), fill, 'rgba(40,30,18,0.9)', lw);
      shape(ctx, roundPoly(brow, 1), fill, 'rgba(40,30,18,0.9)', lw);
      return back;
    };
    antler(5, -2, lgrad(ctx, -40, -50, 0, -76, ['#8a7a5e', '#6e6048']), 0.35); // むこうの つの
    const { body } = quad(ctx, MOOSE, {
      edge, shadow: [-42, 60],
      farStops: ['#3a2c22', '#7a6a58', '#9a8a76'], farY0: -2,
      fill: lgrad(ctx, -10, -52, 10, 44, ['#5a4232', '#46321f', '#3a2a1c', '#2e2218']),
      hoofs: { near: [[MOOSE.nearF, 3.2, 3.2], [MOOSE.nearH, 3.2, 3.2]], far: [[MOOSE.farF, 3, 3], [MOOSE.farH, 3, 3]], h: 4.4, color: ['#3a3430', '#141210'] },
      behind: () => {
        // しっぽ（とても みじかい）
        shape(ctx, [[46, -37], [51.6, -35], [54, -29.6], [52, -27], [48, -31]], '#2e2218', edge, 0.4);
      },
      pattern: () => {
        // あしは ひじ・ひざから 下が うすい はいちゃ（1まいの グラデーション）
        ctx.fillStyle = vgrad(ctx, 2, 24, ['rgba(176,160,140,0)', 'rgba(176,160,140,0.7)', 'rgba(186,172,152,0.9)']);
        ctx.fillRect(-120, 2, 240, 44);
        // かたの もりあがりと こしの つや
        bulge(ctx, -16, -44, 15, 'rgba(220,190,150,0.2)');
        bulge(ctx, 38, -26, 13, 'rgba(220,190,150,0.14)');
        bellyShade(ctx, -6, 4, '10,6,4', 0.25);
        // はなづらの まるみ
        bulge(ctx, -71, -28, 6, 'rgba(220,190,150,0.2)');
        legShade(ctx, [MOOSE.nearF.slice(2), MOOSE.nearH.slice(2)], 'rgba(60,44,30,0.22)', 'rgba(255,244,226,0.25)');
      },
      furs: [
        { n: 520, len: 1.8, dir: (x, y) => (y > -4 ? PI / 2 : x < -20 && y < -30 ? 0.9 : 0.15), color: 'rgba(14,10,6,0.3)', seed: 941, w: 0.26 },
        { n: 320, len: 1.8, dir: (x, y) => (y > -4 ? PI / 2 : 0.15), color: 'rgba(220,190,150,0.18)', seed: 942, w: 0.24 },
      ],
      vol: { dark: 0.16, wide: 4, light: 0.08 },
    });
    // かたの 上の みじかい たてがみ（ふちから はえる）
    const mane = edgeLine(body, -40, -2, (x) => (x < -30 ? -44 : -54), 14, 1.2);
    fuzz(ctx, mane, () => -PI / 2 - 0.25, () => '#1e150e', 90, 2.6, 943, 0.55);
    // ベルの 先の 毛
    fuzz(ctx, [[-49.6, -20], [-48, -17], [-46, -18]], () => PI / 2, () => '#1e150e', 20, 3, 944, 0.5);
    // みみ（大きく うしろ・上へ）
    const ear = [[-44, -48], [-39, -53], [-33, -56], [-31.6, -53.6], [-35, -49.6], [-41, -46]];
    shape(ctx, ear, '#4a3626', null);
    shape(ctx, [[-41.6, -49], [-37, -52.6], [-33.6, -54], [-35.6, -50.6]], 'rgba(160,130,100,0.55)', null);
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    const back = antler(0, 0, lgrad(ctx, -44, -50, 0, -76, ['#d8c8a2', '#bfa97c', '#a28e66']), 0.45); // 手前の つの
    // てのひらの まるみ（板の ふくらみと ふちの 光）
    within(ctx, roundPoly(back, 1), () => {
      bulge(ctx, -22, -66, 12, 'rgba(255,248,226,0.3)');
      stroke(ctx, [[-36, -60], [-24, -65], [-10, -66]], 'rgba(90,70,40,0.25)', 1.2);
    });
    // はな（大きな はなの あな）・口・目
    oval(ctx, -76.4, -27, 1, 1.8, '#140e0a', null, 0, 0.3);
    stroke(ctx, [[-76.6, -21.4], [-72, -20.6], [-67, -21.6]], 'rgba(10,6,4,0.75)', 0.5);
    mEye(ctx, -57.6, -43, 1.8, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== インパラ（オス・真横・左むき・ゆっくり あるく） ==========
// オスは ねじれながら 上へ のびる 長い つの（うしろへ → 上へ → 先が 前へ の たてごと形。下の 3分の2に わの すじ）。
// せなかは あかちゃ、わきは うすい ちゃ、おなかは しろい（3だん。さかいが はっきり）。おしりに くろい たての すじ（しっぽにも）。
// うしろあしの かかと（とび節の すぐ下の うしろがわ）に くろい ふさげ。ほそい あし、ほそい かお、目の 上と あごが しろい
// 資料（v0.21.9）: オスの かたの 高さ 75〜92センチ、頭胴長 およそ 130センチ（かたの 高さ ÷ 頭胴長 ≒ 0.65）。
// 「中くらいの 大きさで、ほっそりした あしと 長い くび」（ブリタニカ）。むねの ふかさは かたの 高さの 4わり強、おなかは わきばらへ 上がる。
// → かたの 高さ 78、どう（むねの 先〜しり）72、むねの ふかさ 34、あし（ひじ〜じめん）46。管は とても 細く、ももは 筋肉で 太い
const IMPALA = (() => {
  const R = [3.5, 2.3, 1.55, 1.95, 1.8];
  const nearF = fore([-17, -3], -25, R, { kx: -0.6 });
  const farF = fore([-10, -3], -5, R.map((v) => v * 0.92), { kx: 0.4 });
  const RH = [5.4, 2.5, 1.65, 2, 1.8];
  const nearH = hind([29, -6], [43, 17.6], 43.4, RH);
  const farH = hind([22, -6], [27, 18], 21.6, RH.map((v) => v * 0.92));
  return {
    nearF, farF, nearH, farH,
    body: [
      // どう: き甲 → せなか（ゆるく へこむ）→ こし → しり。むねは ふかく、おなかは わきばらへ 上がる
      { p: roundPoly([[-17, -35], [-8, -34.4], [8, -32.4], [24, -33.6], [35, -34], [42, -30], [45, -22], [43, -13], [36, -8], [26, -7.4], [12, -4], [-4, -1.6], [-16, -2], [-23, -8], [-26, -18], [-24, -28]]) },
      { e: [-16, -17, 9.6, 14.6, 0.2], k: 6 }, // かたの 筋肉
      { e: [34, -19, 11, 13, -0.25], k: 6 }, // ももの 筋肉
      // くび（つけねは かたに ひろく のり、あたまへ ほそく なる。上は ゆるい 山、下は のどへ へこむ）
      { p: [[-12, -35], [-19, -44], [-24, -53], [-25.6, -59], [-30, -56], [-31, -49], [-29.6, -40], [-27, -30], [-25, -20], [-14, -22]], k: 6 },
      // あたま（ほそい くさび形）
      { p: [[-24, -61], [-30, -62], [-36, -59], [-43, -53], [-48, -49], [-49.4, -46], [-46.6, -44.4], [-40, -45.4], [-33, -46.6], [-27, -49.6], [-23, -55]], k: 3 },
      ...legParts([-17, -12, 7], nearF), toe(nearF, 2.2, 1.8),
      ...legParts([33, -16, 10], nearH, 2.4, true), toe(nearH, 2.2, 1.8),
    ],
    far: [...legParts([-10, -12, 6], farF), toe(farF, 2, 1.7), ...legParts([25, -16, 9], farH, 2.4, true), toe(farH, 2, 1.7)],
  };
})();
const IMP_HORN = [[-28.6, -60], [-24.6, -67], [-21, -74], [-21.4, -81], [-24.4, -87], [-26.6, -92]];
const impala = {
  group: 'bovid', level: 2, similar: ['gemsbok', 'sikaDeer', 'goat'],
  box: [-50, -94, 50, 47],
  draw(ctx) {
    const edge = '#3a1e0c';
    const horn = (dx, dy, fill, lw) => {
      const P = IMP_HORN.map(([x, y]) => [x + dx, y + dy]);
      const h = tine(ctx, P, 2.2, fill, 'rgba(14,10,6,0.9)', lw, 0.2);
      within(ctx, h.outline, () => rings(ctx, P, 2.2, 0.3, 3.4, 9, 'rgba(0,0,0,0.5)', 0.4));
    };
    horn(3.4, -0.6, '#2e241c', 0.3); // むこうの つの
    const hockTuft = (J, c) => {
      // とび節の すぐ下の うしろがわの くろい ふさげ（あしの ふちから はえる）
      const [kx, ky, kr] = J[2];
      const [fx, fy] = J[5];
      const t = 0.3;
      const x = kx + (fx - kx) * t + kr * 0.8;
      const y = ky + (fy - ky) * t;
      shape(ctx, [[x - 1.2, y - 2.4], [x + 1.8, y - 1.4], [x + 2.6, y + 1.4], [x + 1, y + 3], [x - 1, y + 2.2]], c, null);
      fuzz(ctx, [[x, y - 1.6], [x + 1.6, y], [x + 0.6, y + 2.4]], () => 0.9, () => c, 14, 2, 953, 0.4);
    };
    const { body, far } = quad(ctx, IMPALA, {
      edge, shadow: [-34, 52],
      farStops: ['#8a5a36', '#b08a66', '#c8b096'], farY0: -6,
      fill: vgrad(ctx, -34, 44, ['#b86838', '#b06434', '#d4a06c', '#d8a874', '#fbf6ec', '#f4ece0']),
      hoofs: { near: [[IMPALA.nearF, 2.2, 1.8], [IMPALA.nearH, 2.2, 1.8]], far: [[IMPALA.farF, 2, 1.7], [IMPALA.farH, 2, 1.7]], h: 3, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // しっぽ（しろく ふさふさ。まんなかに くろい すじ）
        const tail = snake([[42, -31], [46, -28], [47.6, -22], [47.6, -15]], [1.6, 2, 2.2, 1.2], 16);
        shape(ctx, tail.outline, '#fbf6ec', edge, 0.4);
        within(ctx, tail.outline, () => stroke(ctx, [[42.6, -32], [46.6, -28], [48.4, -22], [48.4, -15]], '#1a120c', 1.6));
      },
      pattern: () => {
        // 3だんの いろ: せなか（あかちゃ）/ わき（うすい ちゃ）/ おなか（しろ）。さかいは はっきり（ゆるく 波うつ）
        const r = seeded(951);
        const midTop = [];
        for (let x = -50; x <= 50; x += 4) midTop.push([x, -23 + Math.sin(x * 0.08) * 0.8 + (x < -14 ? (x + 14) * 0.6 : 0)]);
        shape(ctx, [...midTop, [50, 46], [-50, 46]], '#d9ab78', null);
        const belly = [];
        for (let x = -12; x <= 46; x += 4) belly.push([x, -8.6 - Math.max(0, x + 6) * 0.13 + (r() - 0.5) * 0.6]);
        // しろは おなか だけ（おなかの 線に そって わきばらへ 上がる）。あしの つけねは ちゃの まま
        shape(ctx, [...belly, [46, 2], [-12, 2]], '#f8f2e6', null);
        for (const [J, rt] of [[IMPALA.nearF, [-17, -10, 6.4]], [IMPALA.nearH, [31, -12, 8]]]) stroke(ctx, [[rt[0], rt[1]], [J[0][0], J[0][1]], [J[1][0], J[1][1]]], '#d9ab78', rt[2] * 1.5);
        // あしは うすい ちゃ（下へ だんだん しろっぽく）
        ctx.fillStyle = vgrad(ctx, -4, 44, ['rgba(214,168,118,0)', 'rgba(214,168,118,0.9)', 'rgba(226,196,160,0.9)']);
        ctx.fillRect(-120, -4, 240, 48);
        // くびと あたまは あかちゃ、のどと あごは しろ
        shape(ctx, [[-50, -46], [-42, -45.6], [-34, -46], [-28, -42], [-31, -44.6], [-38, -44.2], [-46, -43.6]], 'rgba(250,244,232,0.85)', null);
        // おしりの くろい たての すじ（しろい おしりの ふち）
        shape(ctx, [[40, -31], [46, -30], [46, -13], [41, -11]], '#f8f2e6', null);
        stroke(ctx, [[40.4, -31], [40, -22], [40.8, -13]], '#16100a', 1.5);
        bulge(ctx, -16, -22, 10, 'rgba(255,236,206,0.25)');
        bulge(ctx, 34, -22, 11, 'rgba(255,236,206,0.25)');
        // かたの うしろと ももの 前の うすい かげ（筋肉の さかい）
        stroke(ctx, [[-8, -26], [-7, -16], [-9, -6]], 'rgba(90,50,20,0.07)', 2.6);
        stroke(ctx, [[25, -26], [23, -16], [25, -9]], 'rgba(90,50,20,0.07)', 2.6);
        legShade(ctx, [IMPALA.nearF.slice(1), IMPALA.nearH.slice(2)], 'rgba(70,40,18,0.2)', 'rgba(255,246,230,0.3)');
      },
      furs: [
        { n: 320, len: 1.3, dir: (x, y) => (y > -6 ? PI / 2 : x < -18 && y < -30 ? 1.1 : 0.12), color: 'rgba(110,56,22,0.2)', seed: 954, w: 0.2 },
        { n: 200, len: 1.3, dir: (x, y) => (y > -6 ? PI / 2 : 0.12), color: 'rgba(255,240,214,0.24)', seed: 955, w: 0.2 },
      ],
      vol: { dark: 0.14, wide: 3.4, light: 0.08 },
    });
    // うしろあしの くろい ふさげ（むこうの あしは あしの 形の 中に）
    within(ctx, far.find((p) => bbox(p)[0] > 10) ?? far[0], () => hockTuft(IMPALA.farH, '#140e0a'));
    hockTuft(IMPALA.nearH, '#140e0a');
    // みみ（大きく、先が くろい）
    const ear = [[-26, -59], [-21, -64], [-15.6, -67], [-14, -64.6], [-17.6, -60.4], [-23, -56.6]];
    shape(ctx, ear, '#c07a44', null);
    shape(ctx, [[-17.4, -65.6], [-15.6, -67], [-14, -64.6], [-15.6, -63.4]], '#1a120c', null);
    shape(ctx, [[-23.4, -59.4], [-19.6, -63], [-16.4, -64.6], [-18.6, -61]], 'rgba(250,236,216,0.85)', null);
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    horn(0, 0, lgrad(ctx, -28, -60, -26, -92, ['#3a2e24', '#4a3c30', '#2a2018']), 0.4); // 手前の つの
    // 目の 上の しろ・はな・口・目
    within(ctx, body, () => {
      stroke(ctx, [[-37, -55.6], [-36, -57.4], [-34, -58], [-32, -57], [-31.4, -55.4]], 'rgba(250,244,232,0.9)', 1);
      stroke(ctx, [[-48.4, -46.4], [-45, -46.4], [-42, -47.2]], 'rgba(30,16,8,0.7)', 0.45);
      shape(ctx, [[-50, -48.6], [-48, -50], [-46.4, -48.4], [-48, -46.6]], '#1a120c', null);
    });
    mEye(ctx, -34.6, -54.4, 1.7, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(20,10,4,0.85)' });
  },
};

// ========== オグロヌー（オス・真横・左むき・ゆっくり あるく） ==========
// よこへ 出て 上へ まがる つの（ウシの つのに にる。つけねは ひたいで 太い）。長い かおと くろい たてがみ・のどの 長い あごひげ。
// かたが 高く こしが 低い（せなかが うしろへ さがる）。はいいろの からだの わきに うすい こい 色の たてじま。くろい 長い しっぽ。ほそい あし
// 資料（v0.21.9）: かたの 高さ 118〜145センチ、頭胴長 170〜250センチ（0.65）。「前半身が がっしり、うしろは ほっそり、あしは 細い。せなかは かたから こしへ さがる」。
// → かたの 高さ 89、こしの 高さ 74、むねの ふかさ 46（かたの 高さの 半分）、わきばらは 上がる。管は 細い
const GNU = (() => {
  const RF = [4.6, 3, 2.1, 2.6, 2.3];
  const RH = [5.4, 3, 2.2, 2.6, 2.3];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-22, 0], -31, RF, { kx: -0.6 });
  const farF = fore([-13, 0], -9, sm(RF), { kx: 0.4 });
  const nearH = hind([27, -4], [41, 18], 41.6, RH, {});
  const farH = hind([19, -4], [24, 18.6], 19, sm(RH), {});
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-22, -45], [-10, -44], [6, -38], [22, -33], [35, -30], [41, -25], [43, -17], [40, -10], [33, -7], [22, -6], [6, -2], [-10, 2], [-22, 1], [-31, -7], [-35, -20], [-31, -38]]) },
      { e: [-18, -22, 15, 20, 0.15], k: 8 }, // あつい むねと かた
      { e: [32, -17, 10, 12, -0.25], k: 6 }, // もも（ほっそり）
      ...chain([[-24, -28, 13.6], [-35, -31, 11], [-43, -33, 9]], 7), // くび（前へ。あたまは 低く たれる）
      // あたま（長い かお。はなすじは ゆるく まるい、はなづらは ひろい）
      { p: [[-43, -40], [-49, -41], [-54, -37.6], [-58, -30], [-61.6, -21], [-63.6, -13], [-64.6, -7], [-62.6, -3.4], [-57.6, -3.6], [-54.6, -8], [-51, -17], [-47.6, -25], [-42, -31]], k: 4 },
      { e: [-60, -7, 4.6, 4.4], k: 2 }, // ひろい はなづら
      ...legParts([-22, -10, 9], nearF), toe(nearF, 2.6, 2.3),
      ...legParts([31, -13, 9.6], nearH, 2.4, true), toe(nearH, 2.6, 2.3),
    ],
    far: [...legParts([-13, -10, 8], farF), toe(farF, 2.4, 2.1), ...legParts([23, -13, 8.6], farH, 2.4, true), toe(farH, 2.4, 2.1)],
  };
})();
const GNU_HORN = [[-46, -40], [-51.6, -41], [-55.6, -44.6], [-55, -50], [-51, -53.6]];
const wildebeest = {
  group: 'bovid', level: 3, similar: ['bison', 'cow', 'horse'],
  box: [-66, -58, 62, 47],
  draw(ctx) {
    const edge = '#16141a';
    const horn = (dx, dy, fill, lw) => tine(ctx, GNU_HORN.map(([x, y]) => [x + dx, y + dy]), 2.8, fill, 'rgba(10,8,6,0.9)', lw, 0.2);
    horn(4, -1.4, '#2a2826', 0.3); // むこうの つの
    const { body } = quad(ctx, GNU, {
      edge, shadow: [-42, 54],
      farStops: ['#3a3c42', '#4a4c52', '#3a3a40'], farY0: -6,
      fill: lgrad(ctx, -10, -44, 10, 44, ['#8a8c92', '#74767e', '#62646a', '#4c4e54']),
      hoofs: { near: [[GNU.nearF, 2.6, 2.3], [GNU.nearH, 2.6, 2.3]], far: [[GNU.farF, 2.4, 2.1], [GNU.farH, 2.4, 2.1]], h: 3.6, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // くろい 長い しっぽ（ウマの ように 毛が ながい）
        const tail = snake([[38, -27], [43, -22], [45, -10], [45, 4], [46, 16]], [2.2, 3, 3.4, 3, 1], 24);
        shape(ctx, tail.outline, '#16141a', null);
        furFlow(ctx, tail.outline, 60, 5, 1.5, 'rgba(120,120,130,0.4)', 961, 0.3, 0.3);
        fuzz(ctx, tail.down.slice(14), () => 1.6, () => '#16141a', 30, 3.6, 962, 0.45);
      },
      pattern: () => {
        // かおは くろっぽい（はなすじ〜はなづら）
        shape(ctx, [[-43, -40], [-49, -41], [-54, -37.6], [-58, -30], [-61.6, -21], [-63.6, -13], [-65, -7], [-62.6, -2], [-56, -3], [-52, -12], [-48, -24], [-42, -32]], lgrad(ctx, -46, -36, -60, -10, ['rgba(22,20,26,0.35)', 'rgba(22,20,26,0.8)', 'rgba(22,20,26,0.92)']), null);
        // わき・かたの たてじま（うすく こい 色。せなかから 下へ。うしろへ いくほど うすい）
        // （前半分 だけに、数を へらして 太さ・長さ・間を ふぞろいに。ぼかした 太い 線＋うすい しん）
        const rs = seeded(967);
        for (const [x, y0, len, a, tilt] of [[-31, -36, 18, 0.13, 0.6], [-24.6, -40, 31, 0.19, -0.3], [-14.6, -42, 26, 0.17, 0.4], [-9.6, -40, 34, 0.14, -0.6], [0, -38, 18, 0.1, 0.2], [5, -36.6, 12, 0.06, -0.4]]) {
          const pts = [];
          for (let k = 0; k <= 4; k++) pts.push([x + (rs() - 0.5) * 2 + k * tilt, y0 + (len * k) / 4]);
          stroke(ctx, pts, `rgba(30,30,36,${(a * 0.6).toFixed(3)})`, 3.4);
          stroke(ctx, pts.slice(0, 4), `rgba(30,30,36,${a.toFixed(3)})`, 1.3 + rs());
        }
        bulge(ctx, -16, -30, 16, 'rgba(220,222,230,0.22)');
        bulge(ctx, 30, -22, 10, 'rgba(220,222,230,0.16)');
        bellyShade(ctx, -10, 2, '10,10,14', 0.25);
        // あしの 先は こい
        ctx.fillStyle = vgrad(ctx, 14, 44, ['rgba(30,30,36,0)', 'rgba(30,30,36,0.6)']);
        ctx.fillRect(-120, 14, 240, 32);
        legShade(ctx, [GNU.nearF.slice(2), GNU.nearH.slice(2)], 'rgba(10,10,14,0.22)', 'rgba(230,230,240,0.2)');
      },
      furs: [
        { n: 360, len: 1.6, dir: (x, y) => (y > -6 ? PI / 2 : x < -24 ? 1.2 : 0.2), color: 'rgba(20,20,26,0.22)', seed: 963, w: 0.22 },
        { n: 220, len: 1.6, dir: (x, y) => (y > -6 ? PI / 2 : 0.2), color: 'rgba(230,230,240,0.18)', seed: 964, w: 0.22 },
      ],
      vol: { dark: 0.15, wide: 3.6, light: 0.08 },
    });
    // くろい たてがみ（あたまの うしろ〜き甲。ふちから 上へ たつ）
    const maneBase = edgeLine(body, -44, -10, (x) => (x < -30 ? -38 : -44), 14, 1.4);
    fringe(ctx, maneBase, 4.6, (t) => -PI / 2 + 0.35 - t * 0.2, 965, ['#2a2a30', '#141418'], edge, { taper: true, streak: 'rgba(0,0,0,0.4)', light: 'rgba(160,160,170,0.2)' });
    // のどの あごひげ（あごの 下〜むね。下へ たれる。根もとは ふちの 内がわ）
    const beardBase = edgeLine(body, -54, -35, (x) => (x < -44 ? -10 : -14), 12, -1.6);
    fringe(ctx, beardBase, (t) => 6 + t * 2, PI / 2 + 0.15, 966, ['#2a2a30', '#141418'], edge, { taper: true, streak: 'rgba(0,0,0,0.4)', light: 'rgba(160,160,170,0.2)' });
    // みみ（よこに 出る）
    const ear = [[-44, -38.6], [-39, -41], [-34, -41.6], [-33, -39.4], [-37, -37], [-42, -36]];
    shape(ctx, ear, '#5a5c62', null);
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    horn(0, 0, lgrad(ctx, -46, -40, -51, -54, ['#5a5650', '#3a3632', '#1a1816']), 0.4); // 手前の つの
    // はな・口・目
    oval(ctx, -63, -8.6, 0.9, 1.6, '#060606', null, 0, 0.3);
    stroke(ctx, [[-64, -4.4], [-60, -4], [-56.6, -5]], 'rgba(0,0,0,0.8)', 0.45);
    mEye(ctx, -51, -33.6, 1.8, { iris: '#2a1a10', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== ゲムズボック（オス・真横・左むき・ゆっくり あるく） ==========
// まっすぐで とても 長い つの（わの すじ。かおの 線の まま うしろ・上へ のびる。オスも メスも ある）。
// かおに くろと しろの もよう（はなすじの くろ、つのの つけねから 目を とおって ほおへ くろい すじ、ほかは しろ）。のどに くろい たての すじ。
// わきに くろい よこの すじ（はいいろの からだと しろい おなかの さかい）。まえあし・うしろあしの 上に くろい 帯、下は しろい。
// ウマの ような 長い くろい しっぽ。インパラより がっしり（くびも 太い）
// 資料（v0.21.9）: かたの 高さ 115〜125センチ、頭胴長 180〜195センチ（0.63）。「太い ウマの ような くび、がっしり 引きしまった からだ」。
// → かたの 高さ 80、どう 76、むねの ふかさ 38（かたの 高さの 半分 弱）、あしは インパラより 太いが 管は 細い
const GEMS = (() => {
  const RF = [4.6, 3, 2.2, 2.7, 2.3];
  const RH = [6.6, 3.2, 2.3, 2.7, 2.3];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-18, 1], -27, RF, { kx: -0.6 });
  const farF = fore([-10, 1], -6, sm(RF), { kx: 0.4 });
  const nearH = hind([30, -3], [45, 19], 45.6, RH, {});
  const farH = hind([22, -3], [28, 19.6], 22.6, sm(RH), {});
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-18, -38], [-8, -37], [8, -35], [24, -35.6], [37, -35.6], [44, -31], [47, -22], [45, -12], [38, -6], [28, -5], [12, -1], [-4, 2], [-17, 1.6], [-25, -5], [-28, -16], [-26, -29]]) },
      { e: [-17, -17, 11, 16, 0.2], k: 6 }, // かたの 筋肉
      { e: [36, -19, 12, 14, -0.25], k: 6 }, // ももの 筋肉
      // くび（太い。つけねは かたに ひろく のる）
      { p: [[-13, -38], [-21, -47], [-27, -55], [-29, -61], [-34, -58], [-35.6, -50], [-34, -40], [-31, -28], [-28, -16], [-15, -22]], k: 6 },
      { p: [[-28, -63], [-34, -64], [-40, -61], [-46, -55], [-51, -50], [-52.4, -47], [-49.6, -45.4], [-43, -46.4], [-36, -48], [-30, -51], [-26, -57]], k: 3 }, // あたま
      ...legParts([-18, -10, 8.4], nearF), toe(nearF, 2.6, 2.3),
      ...legParts([35, -15, 11], nearH, 2.4, true), toe(nearH, 2.6, 2.3),
    ],
    far: [...legParts([-10, -10, 7.4], farF), toe(farF, 2.4, 2.1), ...legParts([26, -15, 10], farH, 2.4, true), toe(farH, 2.4, 2.1)],
  };
})();
const GEMS_HORN = [[-31.6, -62], [-26.4, -70], [-21, -78], [-15.4, -86], [-9.6, -93], [-4.6, -98]];
const gemsbok = {
  group: 'bovid', level: 2, similar: ['impala', 'wildebeest', 'goat'],
  box: [-54, -99, 52, 47],
  draw(ctx) {
    const edge = '#2a2018';
    const K = '#16120e';
    const W = '#fbf8f0';
    const horn = (dx, dy, fill, lw) => {
      const P = GEMS_HORN.map(([x, y]) => [x + dx, y + dy]);
      const h = tine(ctx, P, 2.1, fill, 'rgba(10,8,6,0.9)', lw, 0.22);
      within(ctx, h.outline, () => rings(ctx, P, 2.1, 0.2, 2.6, 11, 'rgba(150,140,130,0.5)', 0.38));
    };
    horn(3.2, 1.2, '#241c16', 0.3); // むこうの つの（V の 字に すこし ひらく）
    const { body } = quad(ctx, GEMS, {
      edge, shadow: [-36, 52],
      farStops: ['#2a2018', '#d8d2c6', '#eeeae2'], farY0: -6,
      fill: vgrad(ctx, -36, 44, ['#b4a28a', '#ae9c84', '#b8a892', '#c4b6a2']),
      hoofs: { near: [[GEMS.nearF, 2.6, 2.3], [GEMS.nearH, 2.6, 2.3]], far: [[GEMS.farF, 2.4, 2.1], [GEMS.farH, 2.4, 2.1]], h: 3.4, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // ウマの ような 長い くろい しっぽ
        const tail = snake([[41, -30], [45, -26], [47, -14], [47.6, -2], [48.6, 8]], [2, 2.4, 3, 2.6, 0.8], 24);
        shape(ctx, tail.outline, K, null);
        furFlow(ctx, tail.outline, 50, 4, 1.5, 'rgba(120,110,100,0.4)', 981, 0.3, 0.3);
        fuzz(ctx, tail.down.slice(14), () => 1.6, () => K, 26, 3.2, 982, 0.45);
      },
      pattern: (body) => {
        // わきの くろい よこの すじ（ひじから ももまで）と その 下の しろい おなか
        const top = [];
        const bot = [];
        for (let x = -22; x <= 40; x += 3) {
          const y = -12.4 + Math.sin(x * 0.07) * 0.5 - Math.max(0, x - 20) * 0.08;
          const w = 0.4 + Math.sin(((x + 22) / 62) * PI) * 2.2;
          top.push([x, y - w]);
          bot.push([x, y + w]);
        }
        shape(ctx, [...top, ...[...bot].reverse()], K, null);
        shape(ctx, [...bot, [46, -3], [-26, -3]], vgrad(ctx, -11, -2, [W, W, 'rgba(251,248,240,0)']), null);
        // あしは しろい
        ctx.fillStyle = vgrad(ctx, -4, 6, ['rgba(251,248,240,0)', W]);
        ctx.fillRect(-52, -4, 100, 48);
        // あしの 上の くろい 帯（まえあしの 前うで・うしろあしの もも〜すね）、下は しろい
        // （あしの 形に そって ぬる。よこ ぜんぶを ぬると おなかの 下に くろい 棒が できる）
        for (const [A, B] of [[GEMS.nearF[0], GEMS.nearF[2]], [GEMS.nearH[0], GEMS.nearH[2]]]) {
          const pts = [];
          for (let k = 0; k <= 6; k++) { const t = 0.05 + (0.8 * k) / 6; pts.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
          stroke(ctx, pts, 'rgba(22,18,14,0.92)', A[2] * 2.6);
        }
        // せなかの こい すじ（き甲から しっぽへ）
        stroke(ctx, [[-6, -34.6], [10, -34.6], [30, -33.6], [41, -30]], 'rgba(40,30,22,0.35)', 1.6);
        // のどの くろい たての すじ（あごの 下から むねへ）
        const thr = [];
        for (let y = -45; y <= -16; y += 2) thr.push([nearEdgeX(body, y, -38 + (y + 45) * 0.45), y]);
        shape(ctx, [...thr.map(([x, y]) => [x - 1, y]), ...[...thr].reverse().map(([x, y]) => [x + 2.8 - Math.max(0, y + 22) * 0.4, y])], K, null);
        // あたまは しろく、はなすじの くろと、つのの つけね→目→ほおの くろい すじ
        shape(ctx, [[-30, -63.6], [-34, -64.4], [-40, -61.4], [-46, -55.4], [-51.6, -50], [-53, -46.6], [-49.6, -44.6], [-43, -45.4], [-36, -47.4], [-30, -50.6], [-26, -57]], W, null);
        shape(ctx, [[-31, -64], [-35, -64.4], [-40.6, -61], [-46, -55.4], [-50.6, -50.6], [-49.4, -49.6], [-45, -53.6], [-39.6, -58.6], [-34, -61.4]], K, null);
        shape(ctx, [[-30, -62.6], [-33.6, -59.6], [-36.6, -55.6], [-39.6, -51], [-41.6, -46.8], [-37.6, -47.8], [-35.4, -51.6], [-32, -55.6], [-28, -59]], K, null);
        bulge(ctx, -16, -26, 11, 'rgba(255,246,230,0.22)');
        bulge(ctx, 34, -24, 11, 'rgba(255,246,230,0.2)');
        legShade(ctx, [GEMS.nearF.slice(2), GEMS.nearH.slice(2)], 'rgba(60,50,40,0.18)', 'rgba(255,255,255,0.3)');
      },
      furs: [
        { n: 300, len: 1.3, dir: (x, y) => (y > -6 ? PI / 2 : x < -20 && y < -32 ? 1.1 : 0.12), color: 'rgba(80,66,50,0.18)', seed: 983, w: 0.2 },
        { n: 180, len: 1.3, dir: (x, y) => (y > -6 ? PI / 2 : 0.12), color: 'rgba(255,250,240,0.22)', seed: 984, w: 0.2 },
      ],
      vol: { dark: 0.14, wide: 3.4, light: 0.08 },
    });
    // むこうの あしにも くろい 帯
    // みみ（よこに ひらく。ふちが くろい）
    const ear = [[-29, -60], [-24, -63.6], [-18.6, -65], [-17.6, -62.6], [-21, -59.4], [-26, -57.6]];
    shape(ctx, ear, '#c4b6a2', null);
    stroke(ctx, [[-23.6, -63.4], [-18.6, -65], [-17.6, -62.6]], K, 0.9);
    shape(ctx, [[-26, -60], [-22.4, -62.4], [-19.6, -63], [-21.4, -60.6]], 'rgba(250,244,232,0.8)', null);
    openEdge(ctx, ear, 1, 4, edge, 0.4);
    horn(0, 0, lgrad(ctx, -32, -62, -5, -98, ['#3a3028', '#2a221c', '#14100c']), 0.4); // 手前の つの
    // はな・口・目（目は くろい すじの 中。しろい ふちで 見える ように）
    stroke(ctx, [[-52, -45.4], [-48.6, -45], [-45.4, -45.8]], 'rgba(0,0,0,0.7)', 0.45);
    oval(ctx, -51.6, -48.4, 0.6, 1.1, '#060606', null, 0, 0.4);
    disc(ctx, -37.4, -54.6, 2, 'rgba(250,246,236,0.35)');
    mEye(ctx, -37.4, -54.6, 1.6, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.9)' });
  },
};

// ========== ヤク（オス・真横・左むき・ゆっくり あるく） ==========
// おなかの 下まで たれる 長い 毛（すそは ぎざぎざ。あしの 上半分が かくれる）。かたの 大きな もりあがり（なだらか。バイソンより ひくい）。
// 上へ まがる 長い つの（つけねは よこへ、先は 上・うしろへ）。ウマの ような ふさふさの しっぽ。あたまは 低く、はなづらは はいいろっぽい
// 比率: かたの 高さ 84、からだの 長さ 106、あしは みじかく 太い（毛の すその 下に 下半分だけ 見える）
const YAK = (() => {
  const nearF = ikLeg([-36, 4, 10], [8, 15.6, 15], [6, 4.2, 3.4], -44, -6, 1);
  const farF = ikLeg([-26, 4, 9.4], [8, 15.6, 15], [5.6, 3.9, 3.2], -24, 6, 1);
  const nearH = ikLeg([44, 0, 12], [12, 16.6, 17], [7.4, 4, 3.4], 52, 10, -1);
  const farH = ikLeg([34, 0, 11], [12, 16.6, 17], [6.8, 3.8, 3.2], 32, -4, -1);
  const torso = roundPoly([[-30, -40], [-16, -39.4], [2, -35.6], [24, -32.6], [44, -31.6], [55, -26], [59, -16], [58, -4], [52, 4], [32, 7], [8, 8], [-18, 7.6], [-36, 4], [-46, -6], [-49, -20], [-42, -34]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      ...chain([[-40, -22, 13], [-51, -17, 10.6], [-58, -13, 9.4]], 7), // くび（低く 前へ）
      { p: [[-56, -22], [-62, -23.6], [-68, -20], [-74, -12], [-77, -5], [-77, 0], [-73.6, 2.4], [-68, 2], [-63, -2], [-58, -8], [-54, -14]], k: 4 }, // あたま
      ...chain(nearF, 3), toe(nearF, 3.6, 3.4),
      ...chain(nearH, 3), toe(nearH, 3.6, 3.4),
    ],
    far: [...chain(farF, 3), toe(farF, 3.4, 3.2), ...chain(farH, 3), toe(farH, 3.4, 3.2)],
  };
})();
const YAK_HORN = [[-60, -21], [-63.6, -27], [-64, -34], [-60.6, -39.6], [-55, -42]];
const yak = {
  group: 'bovid', level: 2, similar: ['bison', 'waterBuffalo', 'cow'],
  box: [-79, -45, 67, 47],
  draw(ctx) {
    const edge = '#140e0a';
    const DK = '#2a201a';
    const horn = (dx, dy, fill, lw) => tine(ctx, YAK_HORN.map(([x, y]) => [x + dx, y + dy]), 3, fill, 'rgba(10,8,6,0.9)', lw, 0.2);
    horn(4, -1.6, '#5a5650', 0.3); // むこうの つの
    const { body } = quad(ctx, YAK, {
      edge, shadow: [-56, 64],
      farStops: ['#1e1612', '#2a201a', '#3a302a'], farY0: 10,
      fill: lgrad(ctx, -10, -44, 10, 30, ['#4a3a2e', '#3a2c22', '#2e221a', '#241a14']),
      hoofs: { near: [[YAK.nearF, 3.6, 3.4], [YAK.nearH, 3.6, 3.4]], far: [[YAK.farF, 3.4, 3.2], [YAK.farH, 3.4, 3.2]], h: 4.2, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // ふさふさの しっぽ（ウマの ように 長い 毛）
        const tail = snake([[56, -26], [61, -20], [63.4, -6], [64, 8], [63, 20]], [2.6, 4, 5.4, 5, 1.4], 24);
        shape(ctx, tail.outline, DK, null);
        furFlow(ctx, tail.outline, 90, 5, 1.55, 'rgba(140,116,96,0.35)', 991, 0.32, 0.3);
        fuzz(ctx, tail.down.slice(8), () => 1.4, () => DK, 50, 4, 992, 0.5);
        fuzz(ctx, tail.up.slice(8), () => 1.7, () => DK, 40, 4, 993, 0.5);
      },
      pattern: () => {
        bulge(ctx, -22, -32, 16, 'rgba(200,170,140,0.18)');
        bulge(ctx, 40, -24, 14, 'rgba(200,170,140,0.12)');
        // はなづらは はいいろっぽい
        shape(ctx, [[-70, -14], [-74, -12], [-77, -5], [-77, 0], [-73.6, 2.4], [-68, 2], [-66, -4], [-67, -10]], rgrad(ctx, -74, -4, 8, ['rgba(170,160,150,0.8)', 'rgba(150,140,130,0.6)', 'rgba(150,140,130,0)']), null);
        legShade(ctx, [YAK.nearF.slice(2), YAK.nearH.slice(2)], 'rgba(0,0,0,0.25)', 'rgba(220,200,180,0.14)');
      },
      furs: [
        { n: 700, len: 3.2, dir: (x, y) => (y > 0 ? PI / 2 : x < -30 ? 1.2 : 0.5 + (y + 30) * 0.03), color: 'rgba(10,6,4,0.35)', seed: 994, w: 0.34, spread: 0.5 },
        { n: 420, len: 3, dir: (x, y) => (y > 0 ? PI / 2 : x < -30 ? 1.2 : 0.5 + (y + 30) * 0.03), color: 'rgba(170,140,110,0.22)', seed: 995, w: 0.3, spread: 0.5 },
      ],
      vol: { dark: 0.2, wide: 4.4, light: 0.06 },
    });
    // おなかの 下まで たれる 長い 毛の すそ（むね〜こし。根もとは どうの 下の ふちの 内がわ。あしの 上半分を かくす）
    const skirtBase = edgeLine(YAK.torso, -45, 56, (x) => (x < -38 ? -2 : 6), 26, -3);
    fringe(ctx, skirtBase, (t) => 14 + Math.sin(t * PI) * 10, (t) => PI / 2 + 0.25 - t * 0.35, 996, ['#30241c', '#1c1410'], edge, { taper: false, lw: 0.5, streak: 'rgba(0,0,0,0.45)', light: 'rgba(170,140,110,0.24)' });
    // むねの 前の 長い 毛（くびの 下から たれる）
    const chestBase = edgeLine(body, -58, -44, (x) => (x < -52 ? -6 : -2), 8, -2);
    fringe(ctx, chestBase, 10, PI / 2 + 0.2, 997, ['#30241c', '#1c1410'], edge, { taper: true, lw: 0.5, streak: 'rgba(0,0,0,0.45)', light: 'rgba(170,140,110,0.24)' });
    // かたの もりあがりの 毛（上へ すこし たつ）
    const hump = edgeLine(YAK.torso, -38, 4, () => -40, 14, 1.4);
    fuzz(ctx, hump, () => -PI / 2 + 0.6, () => DK, 110, 3, 998, 0.55);
    // ひたいの 毛
    fuzz(ctx, [[-58, -22], [-62, -22.6], [-66, -20]], () => -PI / 2 - 0.4, () => DK, 26, 2.6, 999, 0.5);
    // みみ（よこに 出る）
    const ear = [[-57, -18], [-52, -19.6], [-47.6, -18], [-48, -15.4], [-53, -15]];
    shape(ctx, ear, '#3a2c22', null);
    openEdge(ctx, ear, 1, 3, edge, 0.45);
    horn(0, 0, lgrad(ctx, -60, -21, -55, -42, ['#b8b0a2', '#9a9286', '#3a3430']), 0.42); // 手前の つの
    // はな・口・目
    oval(ctx, -76, -4.6, 0.9, 1.6, '#0a0806', null, 0, 0.3);
    stroke(ctx, [[-76.4, 0.6], [-72, 1], [-68.6, 0.2]], 'rgba(0,0,0,0.7)', 0.45);
    mEye(ctx, -66, -14.6, 1.8, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== コビトカバ（オス・真横・左むき・ゆっくり あるく） ==========
// カバより ずっと 小さい（からだの 長さ 1.6メートル）。あたまが 小さく まるく、目は あたまの 上でなく よこに つく（カバは 目・はな・みみが 上に ならぶ）。
// カバより あしが 長く、せなかは こしが 高く 前へ さがる。つやの ある くろっぽい ひふ（みどりがかった くろ。おなかは うすい）。
// ひづめでなく 4本の ゆびに みじかい つめ
// 資料（v0.21.9）: かたの 高さ 75〜83センチ、頭胴長 150〜175センチ（0.49）。「たるの ような からだ。カバより あしと くびが 長く、あたまは 小さく まるい」。
// → かたの 高さ 64、あたま〜しり 118、どうの ふかさ 44（高さの 7わり）、見える あしは みじかく 太い（22）。ひふの 色は あしまで 同じ
const PHIP = (() => {
  const RF = [6.6, 5.6, 5, 5.2, 4.6];
  const RH = [7.6, 5.6, 5, 5.2, 4.6];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-28, 22], -34, RF, { kf: 0.5, pl: 3, past: 0.6, kx: -0.4 });
  const farF = fore([-19, 22], -17, sm(RF), { kf: 0.5, pl: 3, past: 0.6, kx: 0.3 });
  const nearH = hind([36, 18], [43, 30], 42.6, RH, { pl: 3, past: 0.6 });
  const farH = hind([27, 18], [30, 30.6], 27, sm(RH), { pl: 3, past: 0.6 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-30, -14], [-10, -19], [12, -22], [32, -23], [46, -19], [53, -9], [54, 4], [48, 14], [30, 20], [4, 22], [-20, 20], [-34, 14], [-41, 4], [-39, -8]]) },
      ...chain([[-36, -2, 12.4], [-44, -2, 10.4]], 8), // くび（みじかい）
      { p: [[-41, -12], [-49, -12.6], [-55, -9], [-60, -3], [-63, 3], [-63.6, 9], [-60.6, 12], [-54, 12.4], [-47, 10], [-41, 6]], k: 5 }, // あたま（小さく まるい）
      ...legParts([-28, 10, 10], nearF), toe(nearF, 2.4, 4.4, 2.6),
      ...legParts([38, 8, 12], nearH, 2.4, true), toe(nearH, 2.4, 4.4, 2.6),
    ],
    far: [...legParts([-19, 10, 9], farF), toe(farF, 2.2, 4.2, 2.6), ...legParts([29, 8, 11], farH, 2.4, true), toe(farH, 2.2, 4.2, 2.6)],
  };
})();
const pygmyHippo = {
  group: 'hippo', level: 2, similar: ['hippo', 'tapir', 'pig'],
  box: [-65, -23, 55, 47],
  draw(ctx) {
    const edge = '#141614';
    // 足の つめ（ゆびの 先の みじかい つめ。足の 前の ふちに 2つ 見える）
    const nails = (J, len, r, clip) => {
      const [tx, hx] = hoofSpan(J, len, r);
      within(ctx, clip, () => {
        for (const [x, w] of [[tx + 0.6, 1.8], [tx + (hx - tx) * 0.42, 1.6]]) {
          shape(ctx, [[x - 0.4, G + 1], [x - 0.2, G - 2.6], [x + w * 0.6, G - 3.2], [x + w, G - 2], [x + w, G + 1]], '#a89a8a', 'rgba(40,30,24,0.7)', 0.35);
        }
      });
    };
    const { body, far } = quad(ctx, PHIP, {
      edge, shadow: [-44, 52],
      farStops: ['#2a2e2a', '#2e322e', '#3a3c38'], farY0: -6,
      fill: vgrad(ctx, -22, 44, ['#4a504a', '#3a3f3a', '#4a4844', '#6a5a56', '#5a4c48']),
      behind: () => {
        // みじかい しっぽ（先に すこし 毛）
        shape(ctx, [[50, -12], [55, -9], [56.4, -3], [54.4, -1.6], [52, -6]], '#3a3f3a', edge, 0.4);
      },
      pattern: () => {
        // つや（ぬれた ような 光）: せなか・こし・あたまに 大きく やわらかく
        bulge(ctx, 10, -12, 22, 'rgba(220,236,226,0.22)');
        bulge(ctx, 40, -10, 12, 'rgba(220,236,226,0.2)');
        bulge(ctx, -26, -4, 12, 'rgba(220,236,226,0.18)');
        bulge(ctx, -52, -5, 7, 'rgba(220,236,226,0.25)');
        stroke(ctx, [[-16, -13], [2, -16.6], [24, -18.4], [40, -15.6]], 'rgba(255,255,255,0.12)', 2.4);
        // おなかと ほおは うすい ピンクがかった はいいろ
        bellyShade(ctx, 4, 20, '150,120,112', 0.5);
        shape(ctx, [[-62, 8], [-56, 6], [-48, 6], [-42, 8], [-46, 12], [-54, 13], [-60, 12.6]], 'rgba(160,128,120,0.5)', null);
        legShade(ctx, [PHIP.nearF.slice(2), PHIP.nearH.slice(2)], 'rgba(0,0,0,0.22)', 'rgba(220,236,226,0.16)');
      },
      vol: { dark: 0.16, wide: 4, light: 0.1 },
    });
    for (const [J, l, r] of [[PHIP.farF, 2.2, 3.8], [PHIP.farH, 2.2, 3.8]]) {
      const cx = J[3][0];
      const clip = far.find((p) => { const [x0, , x1, y1] = bbox(p); return cx >= x0 && cx <= x1 && y1 > 40; });
      if (clip) nails(J, l, r, clip);
    }
    nails(PHIP.nearF, 2.4, 4, body);
    nails(PHIP.nearH, 2.4, 4, body);
    // みみ（小さく まるい）
    const ear = [[-44, -11], [-43.6, -15], [-41, -16.4], [-38.6, -14.6], [-39.6, -11]];
    shape(ctx, ear, '#3a3f3a', null);
    shape(ctx, [[-42.6, -12], [-42, -14.6], [-40.6, -15], [-40.6, -12.4]], 'rgba(150,110,104,0.6)', null);
    openEdge(ctx, ear, 0, 4, edge, 0.45);
    // はな（あなは 前の よこ）・口・目（あたまの よこ）
    oval(ctx, -62, 4, 0.8, 1.5, '#0a0a0a', null, 0, -0.3);
    stroke(ctx, [[-63.4, 9.4], [-58, 10], [-52, 9.4]], 'rgba(0,0,0,0.7)', 0.5);
    mEye(ctx, -52.4, -4.6, 1.8, { iris: '#3a2010', pupil: 'round', pr: 0.55, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== イボイノシシ（オス・真横・左むき・はや足で はしる） ==========
// かおに 大きな イボ（目の 下と きばの 上の 2くみ。でっぱり）。上へ まがる 大きな きば（上の きば）。くびから せなかに 長い たてがみ。
// はしる とき しっぽを まっすぐ 上へ たてる（先に くろい ふさ）。毛の すくない はいいろの ひふ、ひらたく 大きな あたまに 長い はなづら、ほおに しろい ひげ
// 資料（v0.21.9）: かたの 高さ 63〜85センチ、頭胴長 オス 125〜150センチ（0.55）。「大きな あたまと みじかい くび、たるの ような からだ」「ひらたく はばの ひろい はなづら」。
// → かたの 高さ 70、あたま〜しり 114、あたまは 3分の1、どうの ふかさ 37、あしは みじかめで 細い（管は 細く、ひづめは 小さい）
const WART = (() => {
  const RF = [3.9, 2.9, 2.1, 2.5, 2.4];
  const RH = [4.8, 2.9, 2.2, 2.5, 2.4];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-22, 10], -30, RF, { kx: -0.5, pl: 3.6 });
  const farF = fore([-14, 10], -9, sm(RF), { kx: 0.4, pl: 3.6 });
  const nearH = hind([30, 8], [42, 24], 42.6, RH, { pl: 3.6 });
  const farH = hind([22, 8], [25, 24.6], 20, sm(RH), { pl: 3.6 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-22, -26], [-6, -25.4], [12, -24], [30, -23], [41, -18], [44, -8], [41, 2], [32, 7], [16, 10], [0, 11.6], [-14, 10.6], [-25, 6], [-31, -4], [-29, -19]]) },
      { e: [-20, -6, 10, 13, 0.1], k: 6 }, // かた
      { e: [35, -5, 10, 12, -0.2], k: 6 }, // もも
      ...chain([[-24, -12, 11.6], [-33, -13, 11]], 7),
      // あたま（大きく ひらたく、はなづらは 長く 太い。低く 前へ）
      { p: [[-30, -27], [-40, -28], [-50, -24], [-57, -17], [-63, -9], [-67.6, -2.6], [-68.6, 2.6], [-66, 6], [-60, 6.6], [-52, 4.6], [-44, 0.6], [-37, -4], [-31, -11]], k: 3 },
      { e: [-57.4, -17.4, 3.2, 2.8, -0.5], k: 1 }, // はなづらの イボ（上へ 出る こぶ）
      ...legParts([-22, 2, 8], nearF), toe(nearF, 2.6, 2.4),
      ...legParts([35, 0, 9.6], nearH, 2.4, true), toe(nearH, 2.6, 2.4),
    ],
    far: [...legParts([-14, 2, 7], farF), toe(farF, 2.4, 2.2), ...legParts([27, 0, 8.6], farH, 2.4, true), toe(farH, 2.4, 2.2)],
  };
})();
const warthog = {
  group: 'pig', level: 2, similar: ['boar', 'pig', 'pygmyHippo'],
  box: [-70, -43, 43, 47],
  draw(ctx) {
    const edge = '#1e1814';
    const { body } = quad(ctx, WART, {
      edge, shadow: [-44, 46],
      farStops: ['#4a423c', '#5a524c', '#4a423c'], farY0: 2,
      fill: lgrad(ctx, -10, -34, 10, 44, ['#8e847a', '#7a7068', '#6a6058', '#5a5048']),
      hoofs: { near: [[WART.nearF, 2.6, 2.4], [WART.nearH, 2.6, 2.4]], far: [[WART.farF, 2.4, 2.2], [WART.farH, 2.4, 2.2]], h: 3.8, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // まっすぐ 上へ たてた しっぽ（先に くろい ふさ）
        const tail = snake([[35, -14], [37.6, -22], [39, -32], [39.4, -40]], [1.8, 1.3, 1, 0.8], 16);
        shape(ctx, tail.outline, '#6a6058', edge, 0.4);
        lock(ctx, 39.4, -38, -PI / 2 + 0.1, 7, 2, '#1a1410', -0.2);
      },
      pattern: () => {
        bulge(ctx, -18, -16, 12, 'rgba(240,226,210,0.2)');
        bulge(ctx, 26, -12, 10, 'rgba(240,226,210,0.18)');
        bellyShade(ctx, 0, 10, '30,24,20', 0.25);
        // イボの まるみ（上に 光、下に かげ）と はなの 先の 円ばん
        // （円を かさねると シールの ように 見えるので、ぼかした 光と かげ、下の しわ 1本）
        for (const [x, y, r] of [[-57.4, -16.8, 3]]) {
          bulge(ctx, x + 0.8, y + 1.2, r * 1.3, 'rgba(40,30,24,0.3)');
          bulge(ctx, x - 0.6, y - 0.8, r * 1.1, 'rgba(240,226,210,0.4)');
          stroke(ctx, [[x - r * 0.9, y + r * 0.7], [x, y + r * 1.05], [x + r * 0.9, y + r * 0.6]], 'rgba(40,30,24,0.4)', 0.6);
        }
        shape(ctx, ell(-67.6, 1.6, 1.6, 3.4, 12), '#4a3e36', null);
        legShade(ctx, [WART.nearF.slice(2), WART.nearH.slice(2)], 'rgba(30,24,20,0.22)', 'rgba(240,226,210,0.2)');
      },
      furs: [
        { n: 200, len: 1.6, dir: (x, y) => (y > -4 ? PI / 2 : 0.3), color: 'rgba(40,30,24,0.25)', seed: 1001, w: 0.22 },
      ],
      vol: { dark: 0.16, wide: 3.6, light: 0.08 },
    });
    // くびから せなかの 長い たてがみ（ふちから はえ、うしろ・上へ ながれる）
    const maneBase = edgeLine(body, -40, 12, (x) => (x < -30 ? -26 : -25), 18, 1.4);
    fringe(ctx, maneBase, (t) => 8 - t * 3, (t) => -PI / 2 + 0.7 + t * 0.2, 1002, ['#5a4632', '#2a2018'], edge, { taper: true, lw: 0.45, streak: 'rgba(0,0,0,0.4)', light: 'rgba(220,190,150,0.25)' });
    // 上へ まがる 大きな きば（口の よこから 前・上へ）と 下の 小さな きば
    tine(ctx, [[-60, 2.4], [-64.6, -1.4], [-67.6, -7.4], [-67.6, -14], [-64.6, -19.4]], 2.8, lgrad(ctx, -60, 2, -65, -19, ['#d8cdb8', '#f4eee0', '#fffaf0']), 'rgba(60,50,40,0.85)', 0.4, 0.3);
    tine(ctx, [[-58, 4.4], [-61.6, 3], [-63.4, 0]], 1.4, '#f4eee0', 'rgba(60,50,40,0.85)', 0.35, 0.3);
    // みみ（とがる）
    const ear = [[-34, -26], [-31, -31.4], [-27, -33], [-26.6, -29.4], [-29.6, -25.4]];
    shape(ctx, ear, '#7a7068', null);
    shape(ctx, [[-32, -27], [-29.4, -30.6], [-27.6, -31], [-28.6, -27.8]], 'rgba(160,120,110,0.6)', null);
    openEdge(ctx, ear, 0, 3, edge, 0.45);
    // はなの あな・口・目
    oval(ctx, -68.2, 1, 0.6, 1.1, '#0a0806', null, 0, 0.2);
    stroke(ctx, [[-64.6, 5.4], [-59, 5.4], [-53, 3.6]], 'rgba(0,0,0,0.6)', 0.45);
    // イボの ふち（こぶの 形が はっきり 見える ように、そとがわの ふちに 線）
    // 目の 下の イボ（ほおから よこへ つき出る 大きな こぶ。ふちの 線と かげで ひとつの こぶに 見せる）
    const wart = [[-49.8, -8.4], [-49, -12.4], [-46, -14], [-42.4, -13], [-40.6, -10], [-42.4, -6.6], [-46.4, -5.6]];
    shape(ctx, wart, rgrad(ctx, -46.6, -11.6, 5, ['#a09486', '#82786e', '#6a6058']), null);
    stroke(ctx, [wart[1], wart[0], wart[6], wart[5], wart[4]], edge, 0.5); // ふちの 線は 前と 下だけ（うしろ・上は ほおに とけこむ）
    stroke(ctx, [[-48.4, -7.6], [-45.6, -6.6], [-42.6, -7.6]], 'rgba(40,30,24,0.35)', 0.9);
    stroke(ctx, [[-60.6, -17], [-58.6, -20.2], [-55.6, -20.2], [-54.2, -18]], edge, 0.5);
    mEye(ctx, -43.4, -17.6, 1.7, { iris: '#2a1608', pupil: 'round', pr: 0.55, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== インドサイ（オス・真横・左むき・ゆっくり あるく） ==========
// つのは 1本（はなの 上。太く みじかい）。よろいの ような ひふの ふかい ひだ（くび・かたの うしろ・ももの 前・しりの 上。ひだの あいだが 板の ように もりあがる）。
// ひふに つぶつぶの もりあがり（かた・しり・あしの 上）。上の くちびるが とがる（つまむ くちびる）。シロサイより くちびるが ほそく、せなかに こぶが ない。
// 強そうに: 太い 柱の あし、ふかい むね、大きな からだ
// 資料（v0.21.9）: オスの かたの 高さ 163〜193センチ、頭胴長 368〜380センチ（0.48）。→ かたの 高さ 84、あたま〜しり 158、どうの ふかさ 52、
// 見える あしは みじかく 太い 柱（30）。太くても まえひざ・とび節の 形は ある。ゆびは 3本
const IRHINO = (() => {
  const RF = [8, 6.6, 5.6, 5.8, 5.2];
  const RH = [9.4, 6.6, 5.6, 5.8, 5.2];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-30, 12], -37, RF, { kf: 0.5, pl: 3.4, past: 0.6, kx: -0.5 });
  const farF = fore([-19, 12], -16, sm(RF), { kf: 0.5, pl: 3.4, past: 0.6, kx: 0.3 });
  const nearH = hind([52, 9], [62, 24], 61.6, RH, { pl: 3.4, past: 0.6 });
  const farH = hind([41, 9], [45, 24.6], 41, sm(RH), { pl: 3.4, past: 0.6 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-30, -40], [-10, -39], [14, -37], [40, -38], [58, -36], [67, -27], [70, -14], [67, 0], [58, 8], [36, 12], [6, 14], [-22, 13], [-38, 8], [-46, -4], [-48, -20], [-42, -34]]) },
      { e: [-30, -10, 15, 20, 0.1], k: 8 }, // かた
      { e: [56, -10, 14, 18, -0.15], k: 8 }, // もも
      ...chain([[-40, -22, 14.6], [-52, -18, 12.6]], 8), // くび（太い）
      // あたま（低く 前へ。上の くちびるが とがって 下へ）
      { p: [[-50, -31], [-58, -30], [-66, -25], [-73, -18], [-79, -11], [-83, -6], [-85.6, -2.6], [-88, 0.6], [-87.4, 3], [-84.6, 3.2], [-82, 2.6], [-79, 4.4], [-74, 4], [-68, 1.6], [-58, -1], [-50, -8]], k: 2.4 },
      ...legParts([-30, 0, 12], nearF), toe(nearF, 3.6, 5, 2.4),
      ...legParts([56, -4, 14], nearH, 2.4, true), toe(nearH, 3.6, 5, 2.4),
    ],
    far: [...legParts([-19, 0, 11], farF), toe(farF, 3.4, 4.8, 2.4), ...legParts([45, -4, 13], farH, 2.4, true), toe(farH, 3.4, 4.8, 2.4)],
  };
})();
// ひだ（ふかい しわ）: v0.21.8 見なおし「ぬいつけた ベルトに 見える」→ 1本の 線でなく、
// 片がわ（下・うしろ）に やわらかい かげ、もう片がわ（もりあがった 板の ふち）に ひかえめな 光、まんなかに こい みぞ。
// 太さは まんなかが 太く 両はしで ほそく 消える（同じ 太さの 線だと ベルトに 見える）
function fold(ctx, pts, w = 1.6, side = 1) {
  // （線を 区切って 描くと 丸い はしが かさなって 点々に 見えるので、両はしが ほそい 帯の 形を 1つずつ ぬる）
  const P = resample(pts, 16);
  const off = (o) => P.map(([x, y], i) => {
    const [ax, ay] = P[Math.max(0, i - 1)];
    const [bx, by] = P[Math.min(P.length - 1, i + 1)];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    return [x - ((by - ay) / l) * o * side, y + ((bx - ax) / l) * o * side];
  });
  const taper = (W) => [0.05, 0.55, 0.9, 1, 0.9, 0.55, 0.05].map((k) => k * W);
  shape(ctx, snake(off(w * 1.2), taper(w * 1.5), 30).outline, 'rgba(40,26,24,0.16)', null); // かげ（ひろく うすく）
  shape(ctx, snake(off(-w * 0.8), taper(w * 0.5), 30).outline, 'rgba(255,240,232,0.16)', null); // 板の ふちの 光
  shape(ctx, snake(P, taper(w * 0.42), 30).outline, 'rgba(50,32,30,0.55)', null); // みぞ
}
const indianRhino = {
  group: 'rhino', level: 2, similar: ['rhino', 'tapir', 'hippo'],
  box: [-87, -42, 64, 47],
  draw(ctx) {
    const edge = '#1e1816';
    const { body } = quad(ctx, IRHINO, {
      edge, shadow: [-56, 66],
      farStops: ['#4a4442', '#5a5250', '#4a4442'], farY0: -6,
      fill: lgrad(ctx, -10, -42, 10, 44, ['#9a908c', '#867c78', '#746a66', '#625854']),
      hoofs: { near: [[IRHINO.nearF, 3.6, 5], [IRHINO.nearH, 3.6, 5]], far: [[IRHINO.farF, 3.4, 4.8], [IRHINO.farH, 3.4, 4.8]], h: 4, color: ['#4a4240', '#2a2422'], split: false },
      behind: () => {
        // しっぽ（しりの ひだの 下から たれる。先に 毛）
        const tail = snake([[58, -26], [62, -20], [63, -8], [62.6, 2]], [2.4, 2, 1.6, 1.2], 16);
        shape(ctx, tail.outline, '#7a706c', edge, 0.4);
        lock(ctx, 62.6, 1, PI / 2, 5, 1.6, '#2a2220', 0.1);
      },
      pattern: () => {
        bulge(ctx, -28, -28, 16, 'rgba(250,236,230,0.2)');
        bulge(ctx, 48, -24, 15, 'rgba(250,236,230,0.2)');
        bulge(ctx, 10, -28, 16, 'rgba(250,236,230,0.12)');
        bellyShade(ctx, 0, 14, '30,20,18', 0.28);
        // ひだ: くびの 2本、かたの うしろ（下で 前へ まがり あしの 上へ）、ももの 前（下で うしろへ まがる）、しりの 上（よこ）、あしの つけね
        fold(ctx, [[-44, -36], [-42, -22], [-43, -8], [-46, 2]], 1.8, 1);
        fold(ctx, [[-52, -29], [-51, -16], [-54, -4]], 1.3, 1);
        fold(ctx, [[-10, -40], [-12, -26], [-14, -12], [-20, -4], [-30, -1], [-42, 1]], 2.6, 1);
        fold(ctx, [[34, -39], [31, -26], [32, -12], [38, -4], [48, 0], [57, -1]], 2.6, -1);
        fold(ctx, [[42, -32], [52, -29.4], [61, -24]], 1.3, 1);
        fold(ctx, [[-10, -15], [6, -13.6], [20, -13.6], [30, -15]], 0.9, 1);
        for (const [x, y] of [[-38, 18], [-26, 20], [44, 14], [56, 16]]) fold(ctx, [[x - 6, y], [x, y + 1], [x + 6, y]], 0.8, 1);
        // つぶつぶの もりあがり（かた・しり・あしの 上。上に 光、下に かげ）
        const r = seeded(1011);
        for (let k = 0; k < 120; k++) {
          const zone = k % 3;
          const x = zone === 0 ? -40 + r() * 26 : zone === 1 ? 38 + r() * 22 : -40 + r() * 100;
          const y = zone === 2 ? 2 + r() * 14 : -30 + r() * 30;
          if (zone === 2 && x > -16 && x < 30) continue;
          const s = 0.6 + r() * 0.6;
          // （くっきりした 円は あわに 見えるので、小さく うすく。下に かげ、上に 光）
          disc(ctx, x + 0.25, y + 0.35, s, 'rgba(50,36,34,0.12)');
          disc(ctx, x - 0.15, y - 0.2, s * 0.7, 'rgba(250,236,230,0.15)');
        }
        // ひだの ところは すこし ピンク
        legShade(ctx, [IRHINO.nearF.slice(2), IRHINO.nearH.slice(2)], 'rgba(30,20,18,0.22)', 'rgba(250,236,230,0.16)');
      },
      vol: { dark: 0.18, wide: 4.4, light: 0.08 },
    });
    // つの（1本。はなの 上で 太く みじかく、先は すこし うしろへ）
    tine(ctx, [[-75.4, -12.6], [-76.6, -18.6], [-76.8, -23.6], [-75.4, -27.6]], 6, lgrad(ctx, -76, -14, -76, -31, ['#5a5250', '#3a3432', '#2a2422']), edge, 0.5, 0.3);
    stroke(ctx, [[-78, -15], [-78.6, -21]], 'rgba(255,255,255,0.2)', 0.9);
    // みみ（つつ形で 上・うしろへ。ふちに 毛）
    const ear = [[-52, -29], [-51, -35], [-47.6, -39.6], [-44.6, -38.6], [-45.6, -33], [-48, -28]];
    shape(ctx, ear, '#8a807c', null);
    shape(ctx, [[-50, -31], [-49, -35], [-47, -37.6], [-46.6, -34], [-47.6, -30]], 'rgba(90,60,58,0.6)', null);
    openEdge(ctx, ear, 0, 5, edge, 0.45);
    fuzz(ctx, [[-47.6, -39.6], [-45.4, -39]], () => -PI / 2, () => '#3a3230', 8, 1.6, 1012, 0.35);
    // とがった 上の くちびる・口・目（小さい）
    within(ctx, body, () => stroke(ctx, [[-85.6, 2.6], [-82.4, 2], [-79, 2.6], [-74, 2.2], [-68, 0.8]], 'rgba(0,0,0,0.55)', 0.5));
    oval(ctx, -82, -4.6, 0.7, 1.3, '#0a0808', null, 0, 0.4);
    mEye(ctx, -64.6, -19, 1.5, { iris: '#2a1608', pupil: 'round', pr: 0.55, lid: 'rgba(0,0,0,0.85)' });
    within(ctx, body, () => stroke(ctx, [[-62, -22], [-60, -18], [-61, -14]], 'rgba(40,26,24,0.3)', 0.8));
  },
};

// ========== ラマ（オス・真横・左むき・ゆっくり あるく） ==========
// こぶの ない 長い くび（まっすぐ 上へ）。バナナの ように うちへ まがる 長い みみ。ふさふさの 長い 毛（どう・くびの ふちが もこもこ）。
// ひづめは なく、2本の ゆびと やわらかい パッド（先に つめ）。ラクダの なかまで、かおは ラクダより みじかく、あしは ほそい。
// 毛の いろは うすい ちゃ（かうので いろいろ。まだらに すると 背中に 布を かけた ように 見えたので 1色）
// 資料（v0.21.9）: かたの 高さ 120センチ くらい、あたまの 上まで 170〜180センチ（かたの 高さの 1.45ばい）、からだの 長さ 120〜160センチ。
// → かたの 高さ 83、あたまの 上 120、どう 66、むねの ふかさ 37。くびは かたから ひろく 立ち上がる。あしは 毛の 下で 細い
const LLAMA = (() => {
  const RF = [3.8, 2.7, 1.9, 2.3, 2.4];
  const RH = [5, 2.7, 2, 2.3, 2.4];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-14, -2], -22, RF, { kx: -0.5 });
  const farF = fore([-7, -2], -3, sm(RF), { kx: 0.4 });
  const nearH = hind([25, -5], [38, 18], 38.6, RH, {});
  const farH = hind([18, -5], [23, 18.6], 18, sm(RH), {});
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-14, -39], [-4, -38.4], [10, -36.6], [26, -37.6], [36, -36], [41, -29], [42, -19], [39, -11], [32, -7], [20, -6.4], [6, -3], [-6, -1.6], [-15, -3], [-21, -10], [-23, -22], [-20, -33]]) },
      { e: [-13, -18, 9, 14, 0.2], k: 6 }, // かた
      { e: [32, -20, 10, 13, -0.25], k: 6 }, // もも
      // 長い くび（毛で 太い。つけねは かたに ひろく のる）
      { p: [[-8, -39], [-12, -50], [-14.6, -62], [-15, -72], [-21, -76], [-26, -70], [-27, -58], [-26, -44], [-24, -30], [-21, -18], [-10, -22]], k: 6 },
      { p: [[-17, -76], [-23, -78], [-29, -76.4], [-35, -72.6], [-40, -69.4], [-41.4, -66.4], [-39.4, -64], [-33.6, -64.2], [-27.6, -65], [-21.6, -67], [-17, -70]], k: 3 }, // あたま
      ...legParts([-14, -12, 7], nearF), toe(nearF, 3, 2.4),
      ...legParts([31, -16, 9.6], nearH, 2.4, true), toe(nearH, 3, 2.4),
    ],
    far: [...legParts([-7, -12, 6.2], farF), toe(farF, 2.8, 2.2), ...legParts([24, -16, 8.6], farH, 2.4, true), toe(farH, 2.8, 2.2)],
  };
})();
const llama = {
  group: 'camel', level: 2, similar: ['dromedary', 'camel', 'sheep'],
  box: [-42, -98, 42, 47],
  draw(ctx) {
    const edge = '#3a2614';
    const BR = '#8e5a30';
    const TN = '#c99868';
    // 2本の ゆびの 足（パッドと 先の つめ）
    const foot = (J, len, r, clip) => {
      const [tx, hx] = hoofSpan(J, len, r);
      within(ctx, clip, () => {
        const m = tx + (hx - tx) * 0.42;
        stroke(ctx, [[m, G - 3.4], [m - 0.3, G + 1]], 'rgba(40,24,12,0.7)', 0.45);
        for (const x of [tx + 0.4, m + 0.2]) shape(ctx, [[x - 0.6, G + 1], [x - 0.4, G - 1.6], [x + 1.6, G - 2], [x + 2, G + 1]], '#2a1c12', null);
      });
    };
    const ear = (dx, dy, fill, lw) => tine(ctx, [[-20, -75], [-19.6, -82], [-18.2, -88], [-18.8, -93], [-21, -96.4]].map(([x, y]) => [x + dx, y + dy]), 2.2, fill, edge, lw, 0.5);
    ear(3, 0.4, '#6e4424', 0.35); // むこうの みみ
    const { body, far } = quad(ctx, LLAMA, {
      edge, shadow: [-30, 44],
      farStops: ['#9a7048', '#b08a62', '#b49a7c'], farY0: -8,
      fill: vgrad(ctx, -98, 44, ['#d8aa78', '#cc9c6a', '#c49464', '#d6b896']),
      behind: () => {
        // みじかい ふさふさの しっぽ（すこし 上がる）
        const tail = [[35, -33], [40, -34], [43, -30], [42, -25], [38, -25.6], [36, -29]];
        shape(ctx, tail, TN, null);
        fuzz(ctx, [[40, -34], [43, -30], [42, -25]], () => 0.2, () => BR, 20, 2.4, 1021, 0.5);
      },
      pattern: () => {
        // はなづらと あしの 下は うすい
        shape(ctx, [[-42, -68], [-36, -70], [-32, -66], [-36, -63.6], [-41, -64]], 'rgba(244,228,206,0.6)', null);
        bulge(ctx, -12, -24, 10, 'rgba(255,255,255,0.3)');
        bulge(ctx, 28, -26, 10, 'rgba(255,255,255,0.24)');
        bellyShade(ctx, -12, -2, '110,74,40', 0.22);
        legShade(ctx, [LLAMA.nearF.slice(2), LLAMA.nearH.slice(2)], 'rgba(110,74,40,0.22)', 'rgba(255,240,220,0.3)');
      },
      furs: [
        { n: 560, len: 2.6, dir: (x, y) => (y > -8 ? PI / 2 : y < -36 ? 1.5 : 1.2), color: 'rgba(110,70,36,0.3)', seed: 1022, w: 0.3, spread: 0.6 },
        { n: 300, len: 2.4, dir: (x, y) => (y > -8 ? PI / 2 : 1.2), color: 'rgba(255,255,255,0.3)', seed: 1023, w: 0.28, spread: 0.6 },
      ],
      vol: { dark: 0.12, wide: 3.6, light: 0.06 },
    });
    // もこもこの 毛の ふち（せなか・くびの うしろ・おなか・むね）: ふちから そとへ みじかい 毛
    const top = edgeLine(body, -10, 34, () => -37, 16, 1);
    fuzz(ctx, top, () => -PI / 2 + 0.3, (t) => (t * 9) % 1 < 0.4 ? BR : TN, 120, 2.6, 1024, 0.6);
    const belly = edgeLine(body, -10, 24, () => -8, 12, -1);
    fuzz(ctx, belly, () => PI / 2, (t) => (t * 7) % 1 < 0.4 ? '#a87a4e' : TN, 80, 3, 1025, 0.6);
    for (const [J, l, r] of [[LLAMA.farF, 2.8, 2.2], [LLAMA.farH, 2.8, 2.2]]) {
      const cx = J[3][0];
      const clip = far.find((p) => { const [x0, , x1, y1] = bbox(p); return cx >= x0 && cx <= x1 && y1 > 40; });
      if (clip) foot(J, l, r, clip);
    }
    foot(LLAMA.nearF, 3, 2.4, body);
    foot(LLAMA.nearH, 3, 2.4, body);
    ear(0, 0, '#b08458', 0.42); // 手前の みみ（バナナの ように 先が 前・うちへ）
    tine(ctx, [[-19.6, -77], [-19.2, -83], [-18.2, -88]], 0.9, 'rgba(240,210,190,0.6)', null, 0, 0.5);
    // はな・口（ラクダと 同じ わかれた 上くちびる）・目（まつげ）
    stroke(ctx, [[-41, -67.6], [-39.4, -66.6], [-38.4, -67.4]], 'rgba(40,24,12,0.85)', 0.5);
    stroke(ctx, [[-41.2, -65.2], [-37.6, -64.8], [-34.6, -65.4]], 'rgba(40,24,12,0.7)', 0.45);
    mEye(ctx, -28.6, -72, 1.7, { iris: '#2a1608', pupil: 'bar', pr: 0.66, lid: 'rgba(40,24,12,0.85)' });
    for (let k = 0; k < 4; k++) stroke(ctx, [[-30.2 + k * 0.9, -73.4], [-31 + k * 1, -75]], '#2a1808', 0.3);
  },
};

export const SPECIES = {
  waterBuffalo,
  moose,
  impala,
  wildebeest,
  gemsbok,
  yak,
  pygmyHippo,
  warthog,
  indianRhino,
  llama,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  waterBuffalo: [[-35, -48], [10, -20], [-80, -28], [-45, 34]],
  moose: [[-20, -70], [-72, -27], [-47, -20], [-31, 22]],
  impala: [[-21, -78], [6, -16], [40.4, -22], [45, 23]],
  wildebeest: [[-54, -49], [-48, -16], [-14, -44], [-8, -22]],
  gemsbok: [[-15, -86], [-42, -54], [10, -12], [47, 0]],
  yak: [[6, 24], [-20, -40], [-63, -34], [63, 8]],
  pygmyHippo: [[-4, 0], [-53, -2], [-8, -17], [30, -12]],
  warthog: [[-45, -10], [-66.6, -16], [-6, -30], [39, -36]],
  indianRhino: [[-77, -25], [-14, -22], [50, -14], [-84, 1]],
  llama: [[-18, -52], [-19, -90], [12, -24], [-24, 42]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
