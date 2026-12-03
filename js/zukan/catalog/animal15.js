// catalog/animal15.js — どうぶつの ずかん画: ウシ・ウマ・シカ・イノシシ・ラクダの なかま 10種（v0.21.15。30種を 足して 150種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal16.js を 1つに まとめる。
// きまり（v0.21.0〜v0.21.14 で 決まった こと）:
// - 見分けポイント（i18n/zukan/animal.js の marks）を 先に 決めて その とおりに 描く。オスと メスで ちがう 種類は オス
// - 種類ごとに 先に 資料で 実物の 比率（かたの 高さ・からだの 長さ・むねの ふかさ・つの）を しらべ、その 数字を コメントに 書いてから 組む
// - からだは animal12.js（v0.21.12）と 同じ 組み方: どうは 角を まるめた 多角形 1つ、かた・ももの 筋肉は どうの りんかくの 一部。
//   まえあしは むねの 線の ひじ から（前うで → 小さな まえひざ → 細く まっすぐな 管 → 球節 → ひづめ）、
//   うしろあしは わきばらの ひざ → すね → うしろへ とがる とび節 → ほぼ 垂直の 細い 管。見える ふしは 小さく
// - くびは かたの 上に ひろく のり、あたまへ ほそく なる。むねは ふかく、おなかは わきばらへ 上がる。こぶは なだらかに
// - ひづめは かたの 下・こしの 下に おく（4本を おなかの 下に あつめない）。強い けものは 強そうに、でも ずんぐりの つつには しない
// - 似た 種類は、図鑑の 見分け方を ひと目で わかる 大きさ・こさで 描く（ギャラリーの 小さな カード（はば 250）で 見くらべる）
// - v0.21.12 で 出た しっぱい を くりかえさない: 目を かこむ わに なる つの（ヒツジに 見える）、よだれに 見える きば、ネズミに 見える
//   シカの かお（シカは 口先へ ほそく とがる）、小道具や しっぽが はばを とって 動物が 小さく なる、かおの 上の つぎめの ような 線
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

// ---------- 部品（この ファイルだけ。animal12.js と 同じ もの） ----------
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
// ねじれた つの（エランド・マーコール）: 芯に そって 先へ ほそく なる つのを ぬり、ななめの すじ（らせんの うね）を 入れる。
// n = うねの かず、slant = すじの かたむき（芯の むきに たいして）、shine = 光の すじ
function twistHorn(ctx, core, w, fill, edge, { n = 6, slant = 0.9, tip = 0.2, ridge = 'rgba(20,14,8,0.55)', shine = 'rgba(255,250,236,0.28)', lw = 0.45 } = {}) {
  const s = tine(ctx, core, w, fill, edge, lw, tip);
  const P = resample(core, 60);
  within(ctx, s.outline, () => {
    for (let k = 0; k < n; k++) {
      const i = Math.min(57, Math.round(((k + 0.6) / (n + 0.4)) * 56));
      const [x, y] = P[i];
      const [x2, y2] = P[i + 1];
      const l = Math.hypot(x2 - x, y2 - y) || 1;
      const ux = (x2 - x) / l;
      const uy = (y2 - y) / l;
      const nx = -uy;
      const ny = ux;
      const ww = w * (1 - (i / 59) * (1 - tip)) * 1.1;
      // （うねは 芯に ななめ: 片がわの ふちから もう 片がわの ふちへ、すこし 先へ ずれる）
      stroke(ctx, [[x - nx * ww, y - ny * ww], [x + ux * ww * slant * 0.5, y + uy * ww * slant * 0.5], [x + nx * ww + ux * ww * slant, y + ny * ww + uy * ww * slant]], ridge, Math.max(0.5, ww * 0.32));
    }
    stroke(ctx, P.slice(2, 44).map(([x, y], i) => [x - 0.5, y + (i % 2 ? 0 : 0)]), shine, Math.max(0.6, w * 0.22));
  });
  return s;
}

// ========== エランド（オス・真横・左むき・ゆっくり あるく） ==========
// アフリカで いちばん 大きな レイヨウ。ウシの ように 大きく がっしり（き甲が すこし 高い）。オスは のどから むねへ 大きな たれた かわ
// （先に こげちゃの ふさ）、ひたいに こげちゃの ふさふさの 毛。つのは まっすぐ うしろ上へ のびて、らせんに ねじれる（ふとい うね）。
// きいろっぽい ちゃいろに、わきに ほそい しろい たての すじ（8〜10本）。せなかの 線に みじかい こい たてがみ。しっぽの 先に くろい ふさ
// ゲムズボックの つのは ほそく まっすぐで ねじれない（かおに くろと しろの もよう）、インパラは ほそく 竪琴形 ― ここが 見分け方
// 資料（ウィキペディア・Plazi・EOL・ヘラブルン動物園 など）: オスの かたの 高さ 150〜183センチ、頭胴長 240〜345センチ（≒ 0.55）。
// つのは オスで 〜123センチ（あたまの 2倍 くらい）。のどの たれた かわは オスで 大きく、先に 毛の ふさ。オスは ひたいに こい 毛
// → この 絵: かたの 高さ 82、どう（むねの 先〜しり）103、むねの ふかさ 43、あし（ひじ〜じめん）41、あたま 32、つの 34
const ELAND = (() => {
  const RF = [5.6, 3.5, 2.6, 3.1, 2.9];
  const RH = [7.2, 3.5, 2.7, 3.1, 2.9];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-26, 3], -32, RF, { kx: -0.4 });
  const farF = fore([-17, 3], -11, sm(RF), { kx: 0.3 });
  const nearH = hind([46, -1], [57, 21], 57.6, RH, {});
  const farH = hind([37, -1], [41, 21.6], 38.6, sm(RH), {});
  const torso = roundPoly([[-28, -35], [-14, -38], [2, -35.4], [22, -34], [40, -34.6], [54, -33], [62, -26], [65, -14], [62, -3], [54, 3], [40, 4], [22, 7], [2, 8.6], [-16, 8], [-28, 5], [-36, -3], [-38, -15], [-35, -27]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-24, -11, 11.6, 16, 0.15], k: 6 }, // かたの 筋肉
      { e: [50, -13, 12.4, 15, -0.25], k: 6 }, // ももの 筋肉
      // くび（太く、かたに ひろく のる。あたまへ ほそく なる）
      { p: [[-18, -36], [-28, -41], [-38, -47], [-46, -51], [-52, -50], [-55, -44], [-52, -35], [-47, -24], [-42, -12], [-34, -4], [-24, -10]], k: 6 },
      // あたま（ウシの ように ふかく、口先へ すこし ほそく なる。はなすじは まっすぐ）
      { p: [[-44, -57], [-50, -60], [-56, -57.4], [-62, -50.6], [-67.6, -43.4], [-72, -36.6], [-74.6, -31.6], [-74.6, -27.6], [-71.6, -25], [-67, -25.6], [-62.6, -29], [-58, -34.6], [-53, -41], [-48, -46], [-45, -51]], k: 3 },
      { e: [-52, -44, 6.6, 7.6, 0.3], k: 3 }, // ほお
      // のどの たれた かわ（のど 〜 むねの 前。くびの 下の 線より 下へ たれる）
      // （くびの 前の 線より 前へ 大きく ふくらむ。くびと とけあうと ただの 太い くびに 見えた）
      { p: [[-56, -38], [-60.6, -31], [-62.4, -22], [-61, -13], [-57, -5], [-50.6, 1.6], [-43, 4.4], [-37, 1], [-40, -8], [-45, -18], [-49.6, -28], [-52.6, -36]], k: 2 },
      ...legParts([-26, -6, 9], nearF), toe(nearF, 3, 2.9),
      ...legParts([46, -8, 11], nearH, 2.4, true), toe(nearH, 3, 2.9),
    ],
    far: [...legParts([-17, -6, 8.4], farF), toe(farF, 2.8, 2.7), ...legParts([37, -8, 10], farH, 2.4, true), toe(farH, 2.8, 2.7)],
  };
})();
// つの（あたまの 上から うしろ上へ まっすぐ。ねじれの うね）
const ELAND_HORN = [[-50, -57], [-49, -64], [-47.6, -71], [-46, -78], [-44.4, -85], [-43, -91]];
const eland = {
  group: 'bovid', level: 2, similar: ['gemsbok', 'impala', 'cow'],
  box: [-77, -93, 68, 47],
  draw(ctx) {
    const edge = '#2a1c10';
    const hornFill = lgrad(ctx, -50, -57, -43, -91, ['#4a3e34', '#6a5c4e', '#2a2420']);
    twistHorn(ctx, ELAND_HORN.map(([x, y]) => [x + 3.6, y - 1.4]), 3.4, '#3a3028', 'rgba(16,12,8,0.9)', { n: 6, ridge: 'rgba(0,0,0,0.5)', shine: 'rgba(255,250,236,0.12)' }); // むこうの つの
    // むこうの みみ
    shape(ctx, [[-44, -56], [-39.6, -59.6], [-34.6, -60.4], [-33.4, -58.4], [-37, -55], [-42, -53.6]], '#8a6a46', edge, 0.4);
    const { body } = quad(ctx, ELAND, {
      edge, shadow: [-44, 70],
      farStops: ['#7a5a36', '#9a7a52', '#c0a07a'], farY0: -6,
      fill: lgrad(ctx, -10, -40, 10, 44, ['#d4ae7c', '#c49c68', '#b28856', '#9a7046']),
      hoofs: { near: [[ELAND.nearF, 3, 2.9], [ELAND.nearH, 3, 2.9]], far: [[ELAND.farF, 2.8, 2.7], [ELAND.farH, 2.8, 2.7]], h: 4.4, color: ['#3a3430', '#141210'] },
      behind: () => {
        // しっぽ（とび節の 上まで。先に くろい ふさ）
        const tail = snake([[60, -29], [64, -24], [66, -14], [66.6, -2], [67, 6]], [2.4, 2, 1.7, 1.5, 1.3], 20);
        shape(ctx, tail.outline, '#b08654', edge, 0.4);
        lock(ctx, 67, 4, PI / 2 + 0.04, 12, 3.2, '#2a1e14', 0.12);
      },
      pattern: (bd) => {
        // くびは すこし あおっぽい はいいろ（年を とった オス）、せなかの 線は こい
        ctx.fillStyle = rgrad(ctx, -44, -34, 20, ['rgba(120,118,120,0.45)', 'rgba(120,118,120,0.25)', 'rgba(120,118,120,0)']);
        ctx.fillRect(-70, -56, 44, 48);
        // （両はしは すこしずつ うすく。はしで 急に はじまると つぎめの 線に 見えた）
        stroke(ctx, [[-30, -36.4], [-14, -37.4], [4, -34.8], [22, -33.6], [40, -34]], lgrad(ctx, -30, 0, 40, 0, ['rgba(70,46,24,0)', 'rgba(70,46,24,0.55)', 'rgba(70,46,24,0.55)', 'rgba(70,46,24,0)']), 2);
        // のどの たれた かわは すこし はいいろで、くびとの さかいに やわらかい ひだ
        shape(ctx, [[-56, -38], [-60.6, -31], [-62.4, -22], [-61, -13], [-57, -5], [-50.6, 1.6], [-43, 4.4], [-37, 1], [-44, -6], [-50, -16], [-53, -28]], 'rgba(140,128,116,0.35)', null);
        stroke(ctx, [[-52, -32], [-49, -22], [-44.6, -12], [-40, -5]], 'rgba(70,50,30,0.1)', 3.6); // （ひだは ひろく うすい かげ だけ。細い 線は ベルトに 見えた）
        // おなか・あしの うちがわは うすい
        bellyGlow(ctx, 10, 7, 26, 5, '246,234,210', 0.8);
        ctx.fillStyle = vgrad(ctx, 8, 40, ['rgba(232,214,184,0)', 'rgba(232,214,184,0.45)']);
        ctx.fillRect(-120, 8, 240, 36);
        // わきの ほそい しろい たての すじ（9本。せなかから おなかへ すこし まがる）
        // （間かくと 長さを すこし ばらつかせ、下は うすく。同じ 間かくの まっすぐな 線は バーコードに 見えた）
        const r = seeded(1505);
        for (let k = 0; k < 9; k++) {
          const x = -8 + k * 5 + (r() - 0.5) * 1.6;
          const top = nearEdgeY(bd, x, -34) + 2.4 + r() * 1.6;
          const bot = -2 - r() * 6;
          stroke(ctx, [[x, top], [x - 0.5, (top * 2 + bot) / 3], [x - 1.4, (top + bot * 2) / 3], [x - 2.2, bot]], lgrad(ctx, 0, top, 0, bot, ['rgba(250,246,236,0.85)', 'rgba(250,246,236,0.7)', 'rgba(250,246,236,0)']), 0.7);
        }
        bulge(ctx, -22, -18, 12, 'rgba(255,244,220,0.18)');
        bulge(ctx, 48, -18, 12, 'rgba(255,244,220,0.16)');
        legShade(ctx, [ELAND.nearF.slice(2), ELAND.nearH.slice(2)], 'rgba(60,40,20,0.18)', 'rgba(255,244,220,0.18)');
        // はなづらは こく
        shape(ctx, [[-70, -36], [-74.6, -31.6], [-74.6, -27.6], [-71.6, -25], [-68, -26], [-67.6, -31]], 'rgba(50,36,26,0.55)', null);
      },
      furs: [
        { n: 420, len: 1.5, dir: (x, y) => (y > 2 ? PI / 2 : x < -26 && y < -30 ? 0.95 : 0.14), color: 'rgba(80,54,28,0.2)', seed: 1501, w: 0.22 },
        { n: 260, len: 1.5, dir: (x, y) => (y > 2 ? PI / 2 : 0.14), color: 'rgba(255,246,226,0.2)', seed: 1502, w: 0.22 },
      ],
      vol: { dark: 0.14, wide: 3.8, light: 0.08 },
    });
    // のどの かわの 先の こげちゃの ふさ（たれた かわの 前・下の ふちから 下へ）
    const tuftBase = edgeLine(body, -62.4, -58, (x) => -22, 5, -1.2).map(([x, y]) => [x + 1.2, y]);
    fringe(ctx, tuftBase, 6, PI / 2 + 0.5, 1503, ['#4a3420', '#2a1c10'], edge, { taper: true, lw: 0.45, streak: 'rgba(0,0,0,0.4)', light: 'rgba(220,190,150,0.2)' });
    // ひたいの こげちゃの ふさふさの 毛（ひたいの ふちから 前・上へ）
    const browBase = edgeLine(body, -61, -52, (x) => -56, 6, 1.2);
    fringe(ctx, browBase, 4.4, -PI / 2 - 0.9, 1504, ['#4a3420', '#2a1c10'], edge, { taper: true, lw: 0.45, streak: 'rgba(0,0,0,0.45)', light: 'rgba(220,190,150,0.2)' });
    within(ctx, body, () => shape(ctx, ell(-57.6, -52, 4.6, 3.4, 14, -0.7), 'rgba(58,40,24,0.75)', null));
    // 手前の みみ（よこ・うしろへ。うちがわは うすい）
    const ear = [[-46, -55], [-41, -58.4], [-35.6, -59], [-34, -56.8], [-38, -53.4], [-43.6, -52]];
    shape(ctx, ear, '#b89060', null);
    shape(ctx, [[-44, -55], [-40, -57.2], [-36.4, -57.4], [-38.6, -55.2]], 'rgba(240,220,190,0.7)', null);
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    // 手前の つの（まっすぐ うしろ上へ。ねじれの うね）
    twistHorn(ctx, ELAND_HORN, 3.8, hornFill, 'rgba(16,12,8,0.9)', { n: 6, ridge: 'rgba(0,0,0,0.5)' });
    // はなの あな・口・目
    oval(ctx, -73.6, -30, 0.8, 1.3, '#140e0a', null, 0, -0.6);
    stroke(ctx, [[-74, -26.6], [-70.6, -26.2], [-67.6, -27.4]], 'rgba(20,12,8,0.6)', 0.45);
    mEye(ctx, -59, -46.4, 1.9, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(20,12,8,0.85)' });
  },
};

// ========== シフゾウ（オス・真横・左むき・ゆっくり あるく） ==========
// 「ウシの ひづめ・シカの つの・ロバの しっぽ・ウマの くび」と いわれる シカ。つのは 前の 枝が 大きく ふたまたに わかれ、
// 長い 枝が うしろへ のびる（ふつうの シカの つのを 前後 さかさに した ような 形。全体が うしろへ ひろがる）。
// ロバの ような 長い しっぽ（先に こい ふさ）。長く ほそい かおと 小さな 目（目の 前に 大きな くぼみ）。ひづめは 大きく ひろがる。
// 夏毛は あかちゃいろ、せなかの まんなかに こい すじ。くびに みじかい たてがみ。ニホンジカは つのの 枝が 前・上を むき、
// しっぽは みじかく、せなかに しろい てん ― ここが 見分け方
// 資料（ウィキペディア・Ultimate Ungulate・Plazi・サンディエゴ動物園 など）: かたの 高さ 120センチ、頭胴長 180〜220センチ（≒ 0.58）、
// しっぽ 50〜66センチ（シカで いちばん 長い）。→ この 絵: かたの 高さ 72、どう 92、むねの ふかさ 34、あし 38、しっぽ 30、あたま 32
const PDD = (() => {
  const RF = [4.6, 2.8, 2, 2.6, 2.7];
  const RH = [6, 2.9, 2.1, 2.6, 2.7];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-24, 2], -30, RF, { kx: -0.4 });
  const farF = fore([-15, 2], -9, sm(RF), { kx: 0.3 });
  const nearH = hind([40, -2], [51, 20], 51.6, RH, {});
  const farH = hind([31, -2], [35, 20.6], 32.6, sm(RH), {});
  const torso = roundPoly([[-26, -30], [-12, -31], [6, -29], [24, -28.6], [38, -29], [48, -25], [53, -15], [50, -4], [42, 1.6], [28, 3], [10, 5.4], [-8, 6], [-22, 4.6], [-31, -2], [-34, -13], [-32, -24]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-22, -10, 10, 14, 0.15], k: 6 }, // かたの 筋肉
      { e: [44, -12, 11, 13.6, -0.25], k: 6 }, // ももの 筋肉
      // くび（ウマの ような 長めの くび。かたに ひろく のり、あたまへ ほそく なる）
      { p: [[-16, -31], [-26, -36], [-35, -43], [-42, -50], [-48, -52], [-52, -47], [-50, -39], [-45, -28], [-40, -16], [-33, -5], [-22, -8]], k: 6 },
      // あたま（長く ほそい かお。口先へ ゆっくり ほそく なる）
      { p: [[-44, -58], [-50, -59.6], [-56, -56], [-62, -49.6], [-68, -43], [-73, -37.4], [-75.6, -34], [-75, -30.6], [-72, -29], [-67, -30.4], [-61, -34], [-55, -39], [-49.6, -44.6], [-45, -50.6]], k: 3 },
      { e: [-51.6, -46.6, 5.4, 6.4, 0.5], k: 3 }, // ほお（小さめ）
      ...legParts([-24, -5, 8], nearF), toe(nearF, 4.2, 2.8),
      ...legParts([40, -9, 10], nearH, 2.4, true), toe(nearH, 4.2, 2.8),
    ],
    far: [...legParts([-15, -5, 7.4], farF), toe(farF, 4, 2.6), ...legParts([31, -9, 9.4], farH, 2.4, true), toe(farH, 4, 2.6)],
  };
})();
// つの: 根もと（あたまの 上）から 上へ → 前の 大きな 枝が ふたまた（上・うしろへ）、長い 枝が うしろへ（くびの 上へ）のびる
function pddAntler(ctx, dx, dy, fill, E, lw) {
  const M = (pts) => pts.map(([x, y]) => [x + dx, y + dy]);
  // （v0.21.15 見なおし: 枝を 上へ たてると ふつうの シカの つのに 見えた → 枝の 先は みな うしろを むく。長い 枝は くびの 上を うしろへ）
  tine(ctx, M([[-46, -58], [-44.6, -64], [-42, -67.6]]), 3, fill, E, lw, 0.75); // 根もと
  tine(ctx, M([[-42.4, -66.6], [-34, -69], [-24, -70.4], [-14, -70], [-5, -68.4]]), 2.7, fill, E, lw); // うしろへ のびる 長い 枝
  tine(ctx, M([[-22.6, -70.4], [-18.6, -75], [-13.6, -77.6]]), 1.7, fill, E, lw); // 長い 枝の 小さな 枝（うしろ上へ）
  tine(ctx, M([[-43, -66], [-45.4, -72], [-44.6, -78], [-41, -83], [-35, -86.4]]), 2.5, fill, E, lw, 0.4); // 前の 枝（上へ のびて うしろへ まがる）
  tine(ctx, M([[-45.2, -74], [-39.6, -77], [-31.6, -78.6]]), 1.9, fill, E, lw); // 前の 枝の ふたまた（うしろへ）
}
const pereDavidsDeer = {
  group: 'deer', level: 3, similar: ['sikaDeer', 'reindeer', 'donkey'],
  box: [-78, -90, 62, 47],
  draw(ctx) {
    const edge = '#3a2210';
    const E = 'rgba(50,34,18,0.88)';
    pddAntler(ctx, 4.4, 1.2, '#7a6040', E, 0.35); // むこうの つの
    // むこうの みみ
    shape(ctx, [[-44, -56], [-40, -60.6], [-35, -61.4], [-34, -59], [-37.6, -55.6], [-42, -54]], '#8a5a30', edge, 0.4);
    const { body } = quad(ctx, PDD, {
      edge, shadow: [-40, 60],
      farStops: ['#7a4c26', '#8e5c30', '#a87446'], farY0: -6,
      fill: lgrad(ctx, -10, -50, 10, 44, ['#c8905a', '#b47a44', '#9e6634', '#86542a']),
      hoofs: { near: [[PDD.nearF, 4.2, 2.8], [PDD.nearH, 4.2, 2.8]], far: [[PDD.farF, 4, 2.6], [PDD.farH, 4, 2.6]], h: 4, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // ロバの ような 長い しっぽ（とび節の 下まで。先に こい ふさ）
        const tail = snake([[50, -25], [54.6, -20], [56.6, -8], [57.4, 4], [57.6, 14]], [2.3, 1.9, 1.6, 1.4, 1.2], 22);
        shape(ctx, tail.outline, '#a06a38', edge, 0.4);
        lock(ctx, 57.6, 12, PI / 2 + 0.03, 12, 3, '#3a2414', 0.12);
      },
      pattern: () => {
        // せなかの こい すじ（両はしは うすく）
        stroke(ctx, [[-28, -31.4], [-10, -31.6], [8, -29.6], [26, -29], [44, -28.4]], lgrad(ctx, -28, 0, 44, 0, ['rgba(70,40,18,0)', 'rgba(70,40,18,0.5)', 'rgba(70,40,18,0.5)', 'rgba(70,40,18,0)']), 2);
        bellyGlow(ctx, 8, 5, 24, 4.6, '236,214,184', 0.75);
        ctx.fillStyle = vgrad(ctx, 6, 40, ['rgba(70,44,22,0)', 'rgba(70,44,22,0.3)']);
        ctx.fillRect(-120, 6, 240, 38);
        bulge(ctx, -22, -16, 11, 'rgba(255,236,206,0.18)');
        bulge(ctx, 42, -16, 11, 'rgba(255,236,206,0.16)');
        legShade(ctx, [PDD.nearF.slice(2), PDD.nearH.slice(2)], 'rgba(50,30,14,0.18)', 'rgba(255,236,206,0.16)');
        // 口先と あごは うすく、目の 前の くぼみ（こい）
        shape(ctx, [[-72, -36.4], [-75.6, -34], [-75, -30.6], [-72, -29], [-68, -30], [-68.4, -33.6]], 'rgba(236,214,190,0.75)', null);
        shape(ctx, ell(-59.4, -45.6, 2.6, 1.3, 12, -0.7), 'rgba(60,34,16,0.55)', null);
      },
      furs: [
        { n: 420, len: 1.5, dir: (x, y) => (y > 0 ? PI / 2 : x < -26 && y < -28 ? 0.95 : 0.14), color: 'rgba(70,42,18,0.2)', seed: 1511, w: 0.22 },
        { n: 260, len: 1.5, dir: (x, y) => (y > 0 ? PI / 2 : 0.14), color: 'rgba(255,240,214,0.2)', seed: 1512, w: 0.22 },
      ],
      vol: { dark: 0.14, wide: 3.6, light: 0.08 },
    });
    // くびの 上の みじかい たてがみ（くびの ふちの すこし 内がわから 上へ）
    const crest = edgeLine(body, -46, -20, (x) => -50 + (x + 46) * 0.7, 10, 1.2);
    // （ふさの ふちの ぎざぎざ線は のこぎりに 見えた → やわらかい 毛だけ）
    fuzz(ctx, crest, () => -PI / 2 + 0.35, () => 'rgba(120,76,40,0.9)', 90, 2.8, 1513, 0.5);
    // 手前の みみ
    const ear = [[-46, -55], [-41.6, -59.6], [-36.4, -60.6], [-35, -58.4], [-38.6, -54.4], [-43.6, -52.6]];
    shape(ctx, ear, '#b47a44', null);
    shape(ctx, [[-44, -55], [-40.4, -58.4], [-37, -58.8], [-39, -56]], 'rgba(240,214,180,0.7)', null);
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    // 手前の つの
    pddAntler(ctx, 0, 0, '#a8875c', E, 0.45);
    // はなの あな・口・目（小さい）
    oval(ctx, -74.6, -33.4, 0.8, 1.2, '#140e0a', null, 0, -0.6);
    stroke(ctx, [[-75, -30], [-71.6, -29.6], [-68.6, -30.6]], 'rgba(30,18,10,0.6)', 0.45);
    mEye(ctx, -56.4, -47.6, 1.4, { iris: '#2a1608', pupil: 'round', pr: 0.6, lid: 'rgba(20,10,4,0.85)' });
  },
};

// ========== アカカワイノシシ（オス・真横・左むき・ゆっくり あるく） ==========
// あざやかな あかちゃいろ〜オレンジの 毛。みみは 長く とがり、先に しろい ふさげ（たれる）。かおは くろと しろの もよう
// （目の まわりと ほおに しろ、はなすじ〜口先は くろ）。せなかの まんなかに しろい たてがみ（あたまから しっぽまで）。あしは くろ
// イノシシは こげちゃで みみが みじかく、イボイノシシは はいいろで かおに イボ ― ここが 見分け方
// 資料（ウィキペディア・トロント動物園・Ultimate Ungulate・USGS など）: かたの 高さ 55〜80センチ、頭胴長 100〜145センチ（≒ 0.55）、
// しっぽ 30〜45センチ。みみの 先の ふさは 〜12センチ（しろ）。せなかの しろい たてがみ
// → この 絵: かたの 高さ 58、どう 92、むねの ふかさ 32、あし 24、あたま 34、みみ 14
const RRH = (() => {
  const RF = [4.6, 2.9, 2.2, 2.5, 2.4];
  const RH = [5.8, 2.9, 2.2, 2.5, 2.4];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-24, 16], -29, RF, { kx: -0.3, pl: 3.6 });
  const farF = fore([-16, 16], -11, sm(RF), { kx: 0.2, pl: 3.6 });
  const nearH = hind([36, 13], [43, 28], 43.6, RH, { pl: 3.6 });
  const farH = hind([28, 13], [30, 28.4], 27, sm(RH), { pl: 3.6 });
  const torso = roundPoly([[-26, -14], [-10, -16], [8, -15], [26, -14.4], [38, -13], [46, -7], [49, 3], [46, 13], [38, 18], [24, 20], [6, 21], [-12, 20.6], [-26, 18], [-34, 10], [-36, 0], [-33, -9]]);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-22, 6, 10, 12, 0.15], k: 6 }, // かた
      { e: [38, 4, 10.6, 12, -0.25], k: 6 }, // もも
      ...chain([[-30, 0, 13], [-38, 2, 11.6]], 7), // みじかく 太い くび
      // あたま（くさび形。ひたいから 口先へ まっすぐ ほそく なり、先は ひらたい はな）
      { p: [[-38, -12], [-45, -12.6], [-52, -8.6], [-58, -3], [-64, 3], [-69, 8], [-71.6, 11.6], [-71.6, 15.6], [-68, 17.4], [-62, 16.6], [-55, 15], [-47, 14], [-40, 11], [-36, 2]], k: 3 },
      { e: [-46.6, 5.6, 7.6, 7.4, 0.2], k: 3 }, // ほお（まるく ふくらむ）
      ...legParts([-24, 10, 8], nearF), toe(nearF, 2.6, 2.4),
      ...legParts([36, 8, 9], nearH, 2.4, true), toe(nearH, 2.6, 2.4),
    ],
    far: [...legParts([-16, 10, 7.4], farF), toe(farF, 2.4, 2.2), ...legParts([28, 8, 8.4], farH, 2.4, true), toe(farH, 2.4, 2.2)],
  };
})();
// 長く とがった みみ（つけね (x, y) から ang の むきへ 長さ len、はば w）
function hogEar(x, y, len, w, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const prof = [[0, -0.5], [0.3, -0.48], [0.6, -0.32], [0.85, -0.14], [1, 0], [0.85, 0.1], [0.6, 0.24], [0.3, 0.4], [0, 0.44]];
  return prof.map(([u, v]) => [x + c * u * len - s * v * w, y + s * u * len + c * v * w]);
}
const redRiverHog = {
  group: 'pig', level: 3, similar: ['boar', 'warthog', 'pig'],
  box: [-76, -30, 58, 47],
  draw(ctx) {
    const edge = '#2a1208';
    const earAng = -PI / 2 + 0.6;
    // むこうの みみ（うしろ・こい 色。先に しろい ふさ）
    const farEar = hogEar(-37, -10.6, 14, 6, earAng - 0.15);
    shape(ctx, farEar, '#7a2e12', edge, 0.4);
    lock(ctx, ...farEar[4], earAng + 0.5, 7, 2.2, '#e8e4dc', 0.12);
    const { body } = quad(ctx, RRH, {
      edge, shadow: [-30, 54],
      farStops: ['#1a1210', '#241a16', '#1a1210'], farY0: 12,
      fill: lgrad(ctx, -10, -16, 10, 30, ['#e0642a', '#cc5220', '#b4441a', '#963614']),
      hoofs: { near: [[RRH.nearF, 2.6, 2.4], [RRH.nearH, 2.6, 2.4]], far: [[RRH.farF, 2.4, 2.2], [RRH.farH, 2.4, 2.2]], h: 3.4, color: ['#2a2420', '#0e0c0a'] },
      behind: () => {
        // しっぽ（ほそく、先に くろい ふさ）
        const tail = snake([[46, -4], [50, 0], [52, 8], [52.6, 16]], [1.8, 1.5, 1.2, 1], 16);
        shape(ctx, tail.outline, '#b4441a', edge, 0.4);
        lock(ctx, 52.6, 15, PI / 2 + 0.05, 7, 2.2, '#1a1210', 0.12);
      },
      pattern: () => {
        // あしは くろ（ひじ・ひざから 下へ だんだん）、おなかは こい
        ctx.fillStyle = vgrad(ctx, 14, 30, ['rgba(26,16,12,0)', 'rgba(26,16,12,0.85)', 'rgba(26,16,12,0.95)']);
        ctx.fillRect(-120, 14, 240, 34);
        bellyShade(ctx, 12, 22, '80,20,6', 0.3);
        bulge(ctx, -22, -2, 11, 'rgba(255,200,150,0.22)');
        bulge(ctx, 36, -2, 11, 'rgba(255,200,150,0.2)');
        bulge(ctx, 8, -6, 14, 'rgba(255,200,150,0.14)');
        // かお: はなすじ〜口先は くろ、目の まわりと ほおに しろい もよう、目の 上も くろ
        shape(ctx, [[-50, -10], [-56, -5.4], [-62, 0.4], [-68, 6], [-71.6, 11.6], [-71.6, 15.6], [-68, 17.4], [-62, 16.6], [-58, 12], [-54, 6], [-48, 2], [-44, -4]], 'rgba(22,14,10,0.92)', null);
        // ほおの しろ（うしろの ふちは ぼかす。くっきりした かたまりは シールに 見えた）
        shape(ctx, [[-42, -1], [-47, 1], [-52, 5], [-56, 9.6], [-55, 13.6], [-49, 14.2], [-42.6, 12], [-39, 7]], lgrad(ctx, -56, 0, -38, 0, ['rgba(250,246,238,0.95)', 'rgba(250,246,238,0.9)', 'rgba(250,246,238,0.25)']), null);
        shape(ctx, ell(-48.4, -4, 4, 2.6, 14, -0.5), 'rgba(250,246,238,0.92)', null); // 目の 上の しろ
        shape(ctx, ell(-50.6, -1.6, 2.8, 1.8, 12, -0.5), 'rgba(22,14,10,0.9)', null); // 目の まわりの くろ
        legShade(ctx, [RRH.nearF.slice(2), RRH.nearH.slice(2)], 'rgba(0,0,0,0.25)', 'rgba(255,220,190,0.1)');
      },
      furs: [
        { n: 360, len: 1.6, dir: (x, y) => (y > 14 ? PI / 2 : x < -34 ? 0.8 : 0.16), color: 'rgba(100,30,8,0.25)', seed: 1521, w: 0.24 },
        { n: 240, len: 1.6, dir: (x, y) => (y > 14 ? PI / 2 : 0.16), color: 'rgba(255,190,140,0.22)', seed: 1522, w: 0.22 },
      ],
      vol: { dark: 0.15, wide: 3.6, light: 0.08 },
    });
    // せなかの しろい たてがみ（あたまの 上〜しっぽの つけね。ふちの すこし 内がわから 上へ）
    // （ぎざぎざの 線に すると 有刺鉄線に 見えた → 根もとを ふちの 内がわに しろい 帯で ぬり、その 上に やわらかい 毛を 寝かせる）
    const crest = edgeLine(RRH.torso, -28, 44, () => -15, 40, 1.6);
    within(ctx, body, () => stroke(ctx, crest.map(([x, y]) => [x, y + 0.6]), lgrad(ctx, -32, 0, 44, 0, ['rgba(246,242,234,0)', 'rgba(246,242,234,0.9)', 'rgba(246,242,234,0.9)', 'rgba(246,242,234,0.3)']), 2.4));
    fuzz(ctx, crest, () => -PI / 2 + 0.75, () => 'rgba(246,242,234,0.95)', 150, 3.4, 1523, 0.55);
    // 手前の みみ（長く とがる。うちがわは うすい。先に しろい ふさ が たれる）
    const ear = hogEar(-41, -10, 15, 6.4, earAng);
    shape(ctx, ear, lgrad(ctx, -41, -10, -34, -24, ['#b4441a', '#7a2a10']), null);
    within(ctx, ear, () => shape(ctx, hogEar(-40.6, -10.6, 11, 3, earAng), 'rgba(240,190,160,0.55)', null));
    openEdge(ctx, ear, 1, 8, edge, 0.45);
    lock(ctx, ...ear[4], earAng + 0.6, 8, 2.6, '#f4f0e8', 0.12);
    // はな（ひらたい）・口・目
    shape(ctx, ell(-71, 13.6, 1.4, 2.6, 10), '#3a2420', 'rgba(0,0,0,0.6)', 0.3);
    stroke(ctx, [[-68.6, 17], [-64, 16.6], [-59, 15.4]], 'rgba(0,0,0,0.6)', 0.45);
    mEye(ctx, -50.6, -1.6, 1.5, { iris: '#5a2a10', pupil: 'round', pr: 0.6, lid: 'rgba(0,0,0,0.85)' });
  },
};

export const SPECIES = {
  eland,
  pereDavidsDeer,
  redRiverHog,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  eland: [[-46, -76], [-56, -16], [16, -14], [-58, -55]],
  pereDavidsDeer: [[-24, -78], [57, 4], [-60, -42], [-28, 42]],
  redRiverHog: [[8, 2], [-33, -26], [-50, 8], [10, -16]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
