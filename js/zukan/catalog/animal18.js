// catalog/animal18.js — どうぶつの ずかん画: ウシ・ウマ ほか 8種と ハイラックス・マーラ（v0.21.20。30種を 足して 180種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal19.js を 1つに まとめる。
// きまり（v0.21.16 で 決まった こと）: 新しい 種類は、OKを もらって いる 近い 種類の 作り方を もとに して 組む
// （ゼロから 組むと 箱形の からだ・あいまいな あたま・棒の あしに なる）。この ファイルは animal15.js の 部品
// （角を まるめた どう・かたと ももの 筋肉・ふしの 小さい あし）を そのまま 使い、もとに した 種類を 種類ごとに 書く。
// 口は とじる。毛・たてがみは からだの ふちから はえる。似た 種類とは 小さな カード（はば 250）で 見分けられる こと

import {
  PI, ell, shape, stroke, disc, oval, within,
  vgrad, hgrad, lgrad, rgrad, seeded, bbox, resample,
  volume, snake, furFlow, mEye, blob, chain,
} from '../draw.js';
import {
  groundShadow, openEdge, hoof, hoofAt, farLegs, legShade, bellyShade, bulge, toe, hoofSpan, G, ikLeg, mv,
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
// ---------- この ファイルで 足した 部品 ----------
// りんかくの 高さ y での いちばん 左（前）の x
function leftX18(poly, y) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((ay - y) * (by - y) > 0 || ay === by) continue;
    best = Math.min(best, ax + ((bx - ax) * (y - ay)) / (by - ay));
  }
  return best;
}
// みみ（葉の 形）: つけね [x, y] から むき a（ラジアン）へ 長さ len、はば w。うちがわは うすい 色
function leafEar(ctx, x, y, a, len, w, fill, inner, edge, lw = 0.45) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  const pts = [P(0, -w * 0.45), P(len * 0.45, -w * 0.62), P(len * 0.85, -w * 0.36), P(len, 0), P(len * 0.8, w * 0.4), P(len * 0.4, w * 0.56), P(0, w * 0.4)];
  shape(ctx, pts, fill, null);
  if (inner) shape(ctx, [P(len * 0.14, -w * 0.2), P(len * 0.5, -w * 0.34), P(len * 0.84, -w * 0.06), P(len * 0.5, w * 0.26), P(len * 0.16, w * 0.16)], inner, null);
  stroke(ctx, pts, edge, lw);
  return pts;
}
// 2本の ゆびの 足（ラクダの なかま。パッドと 先の つめ）
function padFoot(ctx, J, len, r, clip) {
  const [tx, hx] = hoofSpan(J, len, r);
  within(ctx, clip, () => {
    const m = tx + (hx - tx) * 0.42;
    stroke(ctx, [[m, G - 3.2], [m - 0.3, G + 1]], 'rgba(40,24,12,0.7)', 0.42);
    for (const x of [tx + 0.3, m + 0.2]) shape(ctx, [[x - 0.5, G + 1], [x - 0.3, G - 1.4], [x + 1.4, G - 1.8], [x + 1.8, G + 1]], '#2a1c12', null);
  });
}
// むこうの あしの うち、関節 J の ある 形を さがす
const farClip = (far, J) => far.find((p) => { const [x0, , x1, y1] = bbox(p); return J[3][0] >= x0 && J[3][0] <= x1 && y1 > 40; });
// わきの 白い たての すじ（クーズー・ボンゴ）: 間かく・長さ・こさを ばらつかせる（同じ 間かくの まっすぐな 線は バーコードに 見える）
function flankStripes(ctx, bd, x0, dx, n, seed, { a = 0.85, w = 0.8, bot = -2, lean = 2.2 } = {}) {
  const r = seeded(seed);
  for (let k = 0; k < n; k++) {
    const x = x0 + k * dx + (r() - 0.5) * dx * 0.36;
    const top = nearEdgeY(bd, x, -34) + 2 + r() * 1.6;
    const b = bot - r() * 7;
    const al = a * (0.75 + r() * 0.25);
    stroke(ctx, [[x, top], [x - lean * 0.2, (top * 2 + b) / 3], [x - lean * 0.6, (top + b * 2) / 3], [x - lean, b]], lgrad(ctx, 0, top, 0, b, [`rgba(252,248,238,${al})`, `rgba(252,248,238,${al * 0.9})`, 'rgba(252,248,238,0)']), w * (0.8 + r() * 0.4));
  }
}

// ========== アルパカ（オス・真横・左むき・ゆっくり あるく） ==========
// もとに した 種類: ビクーニャ（animal15.js。v0.21.16 で OK）。同じ ラクダの なかまの 組み方で、ぜんしんを もこもこの 毛で つつむ。
// 資料（ウィキペディア・ブリタニカ など）: かたの 高さ 80〜100センチ、体重 55〜65キロ。ラマ（かた 110〜120）より 小さく、みみは みじかく まっすぐ。
// 毛は からだ・くび・あしの 上・あたまの 上（ふさふさの 前がみ）・ほおまで おおう。かおの 先と あしの 先だけ みじかい 毛
// → この 絵: かたの 高さ 62、あたまの 上 96、どう 62。毛の ふちは まるい かたまりを ならべた 雲の ような りんかく
const ALPACA = (() => {
  const RF = [5, 3.6, 2.6, 2.6, 2.4];
  const RH = [6, 3.6, 2.7, 2.6, 2.4];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-14, 8], -18, RF, { kx: -0.4 });
  const farF = fore([-6, 8], -3, sm(RF), { kx: 0.3 });
  const nearH = hind([27, 5], [35, 23], 34.6, RH, {});
  const farH = hind([20, 5], [24, 23.6], 19.6, sm(RH), {});
  return {
    nearF, farF, nearH, farH,
    body: [
      { p: roundPoly([[-12, -19], [0, -20], [14, -19.4], [28, -19.6], [38, -17], [43, -9], [43, 1], [38, 8], [28, 9], [16, 9.4], [4, 11], [-8, 11.6], [-18, 9], [-24, 1], [-25, -9], [-20, -16]]) },
      { e: [-13, -1, 9, 12, 0.2], k: 6 },
      { e: [31, -2, 10, 12, -0.25], k: 6 },
      // くび（毛で 太い。かたから 前・上へ）
      { p: [[-3, -19], [-8, -27], [-10.6, -35], [-12, -43], [-13.6, -50], [-25, -50], [-29, -43], [-28, -34], [-28.6, -24], [-29, -12], [-24, -2], [-12, -6]], k: 6 },
      // あたま（みじかい くさび形。毛で まるい）
      { p: [[-13, -50], [-15.6, -55.6], [-21, -57.6], [-27, -56], [-32, -52.6], [-36.6, -49], [-38.4, -45.8], [-37, -43], [-32.6, -42.6], [-28.6, -43.6], [-25, -42.6], [-20, -44], [-14.4, -46]], k: 3 },
      ...legParts([-14, 1, 7.4], nearF), toe(nearF, 2.8, 2.3),
      ...legParts([27, -1, 9], nearH, 2.4, true), toe(nearH, 2.8, 2.3),
    ],
    far: [...legParts([-6, 1, 6.8], farF), toe(farF, 2.6, 2.2), ...legParts([20, -1, 8.4], farH, 2.4, true), toe(farH, 2.6, 2.2)],
    puffs: null,
  };
})();
const alpaca = {
  group: 'camel', level: 1, similar: ['llama', 'vicuna', 'sheep'],
  box: [-45, -66, 48, 47],
  draw(ctx) {
    const edge = '#8a7458';
    const W1 = '#fbf6ea';
    const earA = (dx, dy, fill, lw) => tine(ctx, [[-17.4, -55.6], [-16.6, -60], [-15.6, -63.6]].map(([x, y]) => [x + dx, y + dy]), 2.2, fill, edge, lw, 0.35);
    earA(3, 0.8, '#d8c8a8', 0.35);
    const { body, far } = quad(ctx, ALPACA, {
      edge, shadow: [-26, 46],
      farStops: ['#cdbf9f', '#dccfb2', '#e8dec8'], farY0: 2,
      fill: lgrad(ctx, -10, -60, 10, 44, ['#fffaf0', '#f6eedc', '#eadfc6', '#dccfb2']),
      behind: () => {
        const tail = [[38, -17], [43.6, -16], [46, -11], [45.6, -5], [43.6, -2], [42, -6], [40.6, -11]];
        shape(ctx, tail, '#f0e6d2', edge, 0.4);
      },
      pattern: () => {
        bulge(ctx, -12, -6, 10, 'rgba(255,255,250,0.3)');
        bulge(ctx, 30, -8, 10, 'rgba(255,255,250,0.28)');
        ctx.fillStyle = vgrad(ctx, 2, 14, ['rgba(170,146,110,0)', 'rgba(170,146,110,0.2)', 'rgba(170,146,110,0)']);
        ctx.fillRect(-120, 2, 240, 12);
        legShade(ctx, [ALPACA.nearF.slice(2), ALPACA.nearH.slice(2)], 'rgba(120,96,64,0.18)', 'rgba(255,255,255,0.25)');
        // かおの 先は みじかい 毛（すこし こい クリーム）
        shape(ctx, [[-30, -54], [-36.6, -49], [-38.4, -45.8], [-37, -43], [-32.6, -42.6], [-28, -44], [-27, -50]], 'rgba(226,208,178,0.6)', null);
      },
      furs: [],
      vol: { dark: 0.1, wide: 3.4, light: 0.06 },
    });
    // もこもこの 毛: りんかくに そって まるい かたまりを ならべる（ふちの 線の まる → 中の 色の まる の じゅんで 雲の 形に）。
    // かおの 先（x < -27 で y > -54）と ひざ・とび節より 下（y > 20）には つけない。場所は 1回だけ 計算して のこす
    if (!ALPACA.puffs) {
      const r = seeded(1801);
      const P = resample([...body, body[0]], 150);
      ALPACA.puffs = [];
      for (const [x, y] of P) {
        if (y > 20 || (x < -27.5 && y > -55 && y < -40)) continue;
        const rr = 2.3 + r() * 1.3;
        ALPACA.puffs.push([x + (r() - 0.5) * 0.8, y + (r() - 0.5) * 0.8, y > 12 ? rr * 0.7 : rr]);
      }
      // 中の かたまり（どう・くびの 中に ちらす）
      ALPACA.inner = [];
      for (let k = 0; k < 90; k++) ALPACA.inner.push([-24 + r() * 66, -48 + r() * 60, 2.2 + r() * 1.6]);
    }
    for (const [x, y, rr] of ALPACA.puffs) disc(ctx, x, y, rr + 0.5, edge);
    for (const [x, y, rr] of ALPACA.puffs) disc(ctx, x, y, rr, y < -10 ? W1 : '#f3ead8');
    within(ctx, body, () => {
      for (const [x, y, rr] of ALPACA.inner) {
        disc(ctx, x + 0.5, y + 0.6, rr, 'rgba(176,152,112,0.16)');
        disc(ctx, x - 0.3, y - 0.4, rr * 0.75, 'rgba(255,255,250,0.5)');
      }
    });
    // あたまの 上の ふさふさの 毛（前がみ）と ほおの 毛
    for (const [x, y, rr] of [[-24, -58.4, 3.2], [-19.6, -59.6, 3.4], [-15, -57.6, 3], [-27.6, -56, 2.6], [-21.6, -56, 3]]) disc(ctx, x, y, rr + 0.5, edge);
    for (const [x, y, rr] of [[-24, -58.4, 3.2], [-19.6, -59.6, 3.4], [-15, -57.6, 3], [-27.6, -56, 2.6], [-21.6, -56, 3], [-20, -48, 3.4], [-16.6, -51, 3.2], [-23, -45.6, 2.6]]) disc(ctx, x, y, rr, W1);
    for (const J of [ALPACA.farF, ALPACA.farH]) { const c = farClip(far, J); if (c) padFoot(ctx, J, 2.6, 2.2, c); }
    padFoot(ctx, ALPACA.nearF, 2.8, 2.3, body);
    padFoot(ctx, ALPACA.nearH, 2.8, 2.3, body);
    earA(0, 0, '#f0e4cc', 0.42);
    // はな・口（わかれた 上くちびる）・大きな くろい 目
    stroke(ctx, [[-37.6, -47.4], [-36.2, -46.6], [-35.2, -47.4]], 'rgba(60,40,24,0.85)', 0.45);
    stroke(ctx, [[-36.2, -46.6], [-36.2, -45.2]], 'rgba(60,40,24,0.7)', 0.4);
    stroke(ctx, [[-37.6, -44.4], [-34.6, -44.2], [-32, -44.6]], 'rgba(60,40,24,0.7)', 0.4);
    mEye(ctx, -28.6, -50, 2.2, { iris: '#1c1008', pupil: 'round', pr: 0.66, lid: 'rgba(50,32,16,0.85)' });
    disc(ctx, -29.3, -50.7, 0.6, 'rgba(255,255,255,0.9)');
  },
};

// ========== クーズー（グレータークーズー・オス・真横・左むき・ゆっくり あるく） ==========
// もとに した 種類: エランド（animal15.js）。同じ ねじれた つのの レイヨウの 組み方で、からだを ほっそり、あしを 長く、つのを 長く ひらいた らせんに。
// 資料: かたの 高さ 130〜150センチ、頭胴長 190〜250センチ、つのは 1メートル いじょうで 2かい半 ねじれる。わきに 6〜10本の 白い たてじま。
// のどに 長い たてがみ、目の あいだに 白い「く」の字、大きな まるい みみ。はいいろがかった ちゃいろ
// → この 絵: かたの 高さ 84、どう 100、むねの ふかさ 38、あし 42、つの 50（らせん 2かい半）
const mv18 = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
// らせんの つのの 芯: つけね A から 先 B へ、直角の むきに ゆれる（n かい）
const spiralCore = (A, B, n, amp, m = 26) => {
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  const l = Math.hypot(dx, dy);
  const nx = -dy / l;
  const ny = dx / l;
  const out = [];
  for (let i = 0; i <= m; i++) {
    const t = i / m;
    const w = Math.sin(t * n * PI * 2) * amp * (0.35 + 0.65 * Math.sin(PI * Math.min(1, t * 1.15)) ** 0.6) * (1 - t * 0.3);
    out.push([A[0] + dx * t + nx * w, A[1] + dy * t + ny * w]);
  }
  return out;
};
const KUDU = (() => {
  const RF = [5, 3.1, 2.2, 2.7, 2.6];
  const RH = [6.6, 3.1, 2.3, 2.7, 2.6];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-26, -1], -32, RF, { kx: -0.4 });
  const farF = fore([-17, -1], -11, sm(RF), { kx: 0.3 });
  const nearH = hind([46, -4], [57, 19], 57.6, RH, {});
  const farH = hind([37, -4], [41, 19.6], 38.6, sm(RH), {});
  const torso = roundPoly([[-28, -36], [-16, -40], [0, -37], [22, -35], [40, -35.6], [54, -34], [62, -27], [64.6, -16], [61, -7], [52, -2], [40, 0], [22, 2.6], [2, 4], [-16, 3.6], [-28, 1], [-35, -6], [-37, -17], [-34, -28]], 1);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-24, -13, 10.6, 15, 0.15], k: 6 },
      { e: [50, -15, 11.6, 14, -0.25], k: 6 },
      // くび（エランドより ほそい。かたに ひろく のり、あたまへ ほそく なる）
      { p: [[-18, -38], [-28, -44], [-38, -51], [-45, -55], [-50, -53], [-52, -46], [-49, -37], [-44, -26], [-39, -15], [-32, -8], [-24, -12]], k: 6 },
      // あたま（ほそながい くさび形。はなすじは まっすぐ）
      { p: [[-43, -60], [-48.6, -62.6], [-54, -60], [-60, -53.4], [-65.6, -46.4], [-70, -39.6], [-72.6, -34.6], [-72.4, -31], [-69.6, -29], [-65.4, -29.8], [-61, -33.4], [-56.6, -38.6], [-52, -44.6], [-47, -49.6], [-44, -54]], k: 3 },
      { e: [-50.6, -47.6, 5.6, 6.4, 0.3], k: 3 },
      ...legParts([-26, -9, 8.4], nearF), toe(nearF, 2.8, 2.6),
      ...legParts([46, -11, 10], nearH, 2.4, true), toe(nearH, 2.8, 2.6),
    ],
    far: [...legParts([-17, -9, 7.8], farF), toe(farF, 2.6, 2.4), ...legParts([37, -11, 9.4], farH, 2.4, true), toe(farH, 2.6, 2.4)],
    horn: spiralCore([-47.6, -60.6], [-31, -106], 2.5, 7.4),
  };
})();
const kudu = {
  group: 'bovid', level: 2, similar: ['eland', 'bongo', 'gemsbok'],
  box: [-76, -112, 68, 47],
  draw(ctx) {
    const edge = '#2c2218';
    const hornFill = lgrad(ctx, -48, -60, -33, -104, ['#4a4036', '#6e6052', '#3a322a', '#d8ccb4']);
    twistHorn(ctx, mv18(KUDU.horn, 6, -1), 3.4, '#3e352c', 'rgba(16,12,8,0.9)', { n: 9, tip: 0.25, ridge: 'rgba(0,0,0,0.4)', shine: 'rgba(255,250,236,0.1)' });
    leafEar(ctx, -42, -58, -0.5, 13, 9, '#8a7866', null, edge, 0.4); // むこうの みみ
    const { body } = quad(ctx, KUDU, {
      edge, shadow: [-44, 70],
      farStops: ['#6e6052', '#8c7c6a', '#b0a08a'], farY0: -8,
      fill: lgrad(ctx, -10, -42, 10, 44, ['#b8a690', '#a8947c', '#98846c', '#8a7660']),
      hoofs: { near: [[KUDU.nearF, 2.8, 2.6], [KUDU.nearH, 2.8, 2.6]], far: [[KUDU.farF, 2.6, 2.4], [KUDU.farH, 2.6, 2.4]], h: 4.2, color: ['#3a3430', '#141210'] },
      behind: () => {
        const tail = snake([[60, -30], [64, -25], [66, -15], [66.4, -4], [66, 4]], [2.6, 2.4, 2.2, 2, 1.6], 20);
        shape(ctx, tail.outline, lgrad(ctx, 60, -30, 66, 4, ['#a08c74', '#8a7660', '#2a2018']), edge, 0.4);
        within(ctx, tail.outline, () => stroke(ctx, [[63, -24], [65, -14], [65.4, -4]], 'rgba(250,246,236,0.7)', 1)); // しっぽの うらは 白い
      },
      pattern: (bd) => {
        flankStripes(ctx, bd, -10, 7.4, 8, 1811, { a: 0.9, w: 0.9, bot: -8, lean: 2.6 });
        bellyGlow(ctx, 10, 3, 26, 4.4, '236,226,206', 0.6);
        // せなかの 線の みじかい たてがみ（白と こげちゃ）の ねもと、かたの こぶ
        bulge(ctx, -22, -20, 12, 'rgba(255,246,226,0.16)');
        bulge(ctx, 48, -20, 12, 'rgba(255,246,226,0.14)');
        legShade(ctx, [KUDU.nearF.slice(2), KUDU.nearH.slice(2)], 'rgba(50,36,22,0.2)', 'rgba(255,244,220,0.16)');
        // あしの 下は あかるい ちゃ
        ctx.fillStyle = vgrad(ctx, 14, 40, ['rgba(200,160,110,0)', 'rgba(200,160,110,0.5)']);
        ctx.fillRect(-120, 14, 240, 30);
        // かお: 目の あいだの 白い「く」の字、ほおの 白い 点、口の まわりの 白、はなづらは こい
        stroke(ctx, [[-56.4, -50.4], [-60.6, -48], [-63, -44.6]], 'rgba(252,248,238,0.95)', 1.3);
        for (const [x, y] of [[-55, -42.6], [-52.4, -39.6]]) disc(ctx, x, y, 0.9, 'rgba(252,248,238,0.9)');
        shape(ctx, [[-68, -36], [-72.6, -34.6], [-72.4, -31], [-69.6, -29], [-65.4, -29.8], [-64, -33]], 'rgba(250,244,232,0.75)', null);
        shape(ctx, [[-70.6, -38], [-72.6, -34.6], [-71, -33.6], [-68.6, -36.6]], 'rgba(40,28,20,0.7)', null);
      },
      furs: [
        { n: 400, len: 1.5, dir: (x, y) => (y > 0 ? PI / 2 : x < -26 && y < -32 ? 0.95 : 0.14), color: 'rgba(60,44,28,0.2)', seed: 1812, w: 0.22 },
        { n: 240, len: 1.5, dir: (x, y) => (y > 0 ? PI / 2 : 0.14), color: 'rgba(255,248,232,0.18)', seed: 1813, w: 0.22 },
      ],
      vol: { dark: 0.14, wide: 3.6, light: 0.08 },
    });
    // のどの 長い たてがみ（あごの 下〜むねの 前。くびの 下の ふちから 下へ たれる。白と こげちゃが まじる）
    const throat = resample([[-50.6, -41], [-48, -34], [-43.4, -24], [-38.6, -14.6], [-33, -8.6]], 10).map(([x, y]) => [x + 1.4, y]); // （くびの 下の ふちの すこし 内がわ）
    fuzz(ctx, throat, () => PI / 2 + 0.25, () => 'rgba(120,104,86,0.9)', 70, 4.6, 1814, 0.5);
    fuzz(ctx, throat, () => PI / 2 + 0.2, () => 'rgba(236,226,210,0.9)', 50, 3.8, 1816, 0.4);
    // せなかの みじかい たてがみ（くびの うしろ〜かた）
    const crest = edgeLine(body, -44, -14, () => -46, 10, 1.2);
    fringe(ctx, crest, 3, -PI / 2 + 0.5, 1815, ['#7a6854', '#f0e8d8'], 'rgba(60,44,28,0.5)', { taper: true, lw: 0.35, streak: 'rgba(40,28,16,0.35)', light: 'rgba(255,250,240,0.4)' });
    // 手前の みみ（大きく まるい。うちがわは ピンクがかった 白）
    leafEar(ctx, -45, -57.6, -0.42, 14, 10, '#b09c84', 'rgba(244,224,210,0.85)', edge);
    // 手前の つの（ひらいた らせん 2かい半。先は 白っぽい）
    twistHorn(ctx, KUDU.horn, 4.6, hornFill, 'rgba(16,12,8,0.9)', { n: 10, tip: 0.25, ridge: 'rgba(0,0,0,0.45)' });
    oval(ctx, -71.6, -33.6, 0.7, 1.2, '#140e0a', null, 0, -0.6);
    stroke(ctx, [[-72, -30.6], [-68.6, -30.2], [-65.6, -31.4]], 'rgba(20,12,8,0.6)', 0.45);
    mEye(ctx, -57.6, -49.4, 1.9, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(20,12,8,0.85)' });
  },
};

// ========== ボンゴ（オス・真横・左むき・ゆっくり あるく） ==========
// もとに した 種類: エランド・クーズー（同じ なかま）。もりに すむ ので からだは 重く あしは みじかめ、せなかは まるい。
// 資料: かたの 高さ 110〜130センチ、頭胴長 170〜250センチ。あざやかな くり色に 10〜15本の 白い たてじま、ほおに 白い 点 2つ、
// 目の あいだに 白い「く」の字、むねに 白い 三日月。つのは オスも メスも（1かい ゆるく ねじれ、先は 白っぽい）。あしは 白と くろの まだら
// → この 絵: かたの 高さ 78、どう 100、むねの ふかさ 44、あし 34、つの 34
const BONGO = (() => {
  const RF = [5.6, 3.5, 2.6, 3, 2.9];
  const RH = [7.2, 3.5, 2.7, 3, 2.9];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-26, 8], -31, RF, { kx: -0.4, pl: 4 });
  const farF = fore([-17, 8], -12, sm(RF), { kx: 0.3, pl: 4 });
  const nearH = hind([46, 4], [56, 24], 56.6, RH, { pl: 4 });
  const farH = hind([37, 4], [41, 24.6], 38.6, sm(RH), { pl: 4 });
  const torso = roundPoly([[-28, -30], [-14, -33.4], [4, -34.6], [24, -34], [42, -32], [55, -27], [62, -19], [64, -8], [61, 2], [53, 8], [40, 9], [22, 12], [2, 13.4], [-16, 12.6], [-28, 9], [-36, 1], [-38, -11], [-35, -23]], 1);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-24, -6, 11.6, 16, 0.15], k: 6 },
      { e: [50, -8, 12.4, 15, -0.25], k: 6 },
      // くび（太く みじかい。あたまは ひくく 前へ）
      { p: [[-18, -32], [-28, -35], [-38, -39], [-46, -42], [-51, -40], [-53, -33], [-50, -24], [-46, -14], [-41, -4], [-34, 2], [-24, -6]], k: 6 },
      { p: [[-44, -48], [-50, -50.6], [-56, -48], [-62, -41.4], [-67.6, -34.4], [-72, -27.6], [-74.6, -22.6], [-74.4, -18.8], [-71.6, -16.6], [-67, -17.4], [-62.6, -21], [-58, -26.6], [-53, -32.6], [-48, -37.6], [-45, -42]], k: 3 },
      { e: [-52, -35.4, 6.2, 7, 0.3], k: 3 },
      ...legParts([-26, -1, 9], nearF), toe(nearF, 3, 2.9),
      ...legParts([46, -3, 11], nearH, 2.4, true), toe(nearH, 3, 2.9),
    ],
    far: [...legParts([-17, -1, 8.4], farF), toe(farF, 2.8, 2.7), ...legParts([37, -3, 10], farH, 2.4, true), toe(farH, 2.8, 2.7)],
    horn: [[-49, -49], [-46.6, -56], [-42, -62], [-37, -67], [-34, -73], [-34.6, -79], [-37.6, -83]],
  };
})();
const bongo = {
  group: 'bovid', level: 3, similar: ['kudu', 'eland', 'okapi'],
  box: [-77, -86, 68, 47],
  draw(ctx) {
    const edge = '#3a1808';
    const hornFill = lgrad(ctx, -49, -49, -37, -83, ['#3a3028', '#5a4c40', '#4a3e34', '#ece0c4']);
    tine(ctx, mv18(BONGO.horn, 4.6, -1), 3, '#3a3028', 'rgba(16,12,8,0.9)', 0.4, 0.25);
    leafEar(ctx, -42, -47, -0.3, 13, 10, '#8a3c14', null, edge, 0.4);
    const legPatch = (J, far) => {
      // あしの もよう: ひざ・とび節の 上に くろ、その 下に 白い 帯、管は くろと 白
      const [kx, ky] = [J[2][0], J[2][1]];
      disc(ctx, kx, ky - 3.4, 4.4, far ? 'rgba(20,14,10,0.6)' : 'rgba(20,14,10,0.82)');
      disc(ctx, kx - 0.4, ky + 2.6, 3, 'rgba(252,248,238,0.92)');
      stroke(ctx, [[J[3][0] + 1.2, J[3][1]], [J[5][0] + 1.2, J[5][1]]], 'rgba(20,14,10,0.7)', 2.4);
      stroke(ctx, [[J[3][0] - 1.4, J[3][1]], [J[5][0] - 1.2, J[5][1] + 2]], 'rgba(252,248,238,0.9)', 2);
    };
    const { body } = quad(ctx, BONGO, {
      edge, shadow: [-44, 70],
      farStops: ['#7a3210', '#96441a', '#a85424'], farY0: 0,
      farPattern: () => { legPatch(BONGO.farF, true); legPatch(BONGO.farH, true); },
      fill: lgrad(ctx, -10, -36, 10, 44, ['#d0703a', '#c05e28', '#aa4c1c', '#8e3c14']),
      hoofs: { near: [[BONGO.nearF, 3, 2.9], [BONGO.nearH, 3, 2.9]], far: [[BONGO.farF, 2.8, 2.7], [BONGO.farH, 2.8, 2.7]], h: 4.4, color: ['#3a3430', '#141210'] },
      behind: () => {
        const tail = snake([[60, -22], [64.6, -17], [66.4, -6], [66.6, 6], [66.4, 14]], [2.4, 2.1, 1.8, 1.6, 1.4], 20);
        shape(ctx, tail.outline, '#a04a1c', edge, 0.4);
        lock(ctx, 66.4, 12, PI / 2 + 0.04, 10, 3, '#2a1a10', 0.12);
      },
      pattern: (bd) => {
        // 白い たてじま 12本（はっきり。間かくは すこし ふぞろい）
        flankStripes(ctx, bd, -24, 6.6, 12, 1821, { a: 1, w: 1.5, bot: 6, lean: 2 });
        // むねの 白い 三日月、ほおの 白い 点 2つ、目の あいだの 白い「く」の字、口の まわり
        stroke(ctx, [[-45, -10], [-41.6, -3], [-36, 2.6]], 'rgba(252,248,238,0.95)', 2.2);
        for (const [x, y] of [[-56, -31], [-52.6, -27.6]]) disc(ctx, x, y, 1.3, 'rgba(252,248,238,0.95)');
        stroke(ctx, [[-57.4, -39.4], [-61.6, -37], [-64.4, -33.6]], 'rgba(252,248,238,0.95)', 1.5);
        shape(ctx, [[-70, -24], [-74.6, -22.6], [-74.4, -18.8], [-71.6, -16.6], [-67, -17.4], [-66, -21]], 'rgba(250,244,232,0.8)', null);
        shape(ctx, [[-72.4, -26], [-74.6, -22.6], [-73, -21.4], [-70.4, -24.6]], 'rgba(30,20,14,0.8)', null);
        // はなすじ・くびは すこし こい（年を とった オス）
        ctx.fillStyle = rgrad(ctx, -46, -26, 18, ['rgba(70,30,10,0.3)', 'rgba(70,30,10,0)']);
        ctx.fillRect(-66, -44, 40, 40);
        bulge(ctx, -22, -12, 12, 'rgba(255,220,180,0.18)');
        bulge(ctx, 48, -12, 12, 'rgba(255,220,180,0.16)');
        legPatch(BONGO.nearF, false);
        legPatch(BONGO.nearH, false);
        legShade(ctx, [BONGO.nearF.slice(2), BONGO.nearH.slice(2)], 'rgba(40,20,10,0.18)', 'rgba(255,240,220,0.14)');
      },
      furs: [
        { n: 400, len: 1.5, dir: (x, y) => (y > 8 ? PI / 2 : 0.14), color: 'rgba(80,30,8,0.18)', seed: 1822, w: 0.22 },
        { n: 240, len: 1.5, dir: (x, y) => (y > 8 ? PI / 2 : 0.14), color: 'rgba(255,220,180,0.18)', seed: 1823, w: 0.22 },
      ],
      vol: { dark: 0.14, wide: 3.8, light: 0.08 },
    });
    // せなかの みじかい たてがみ（かた〜こし。白と くり色）
    const crest = edgeLine(body, -34, 50, () => -34, 20, 1.2);
    fringe(ctx, crest, 2.6, -PI / 2 + 0.5, 1824, ['#b4581e', '#f4ecdc'], 'rgba(70,30,10,0.5)', { taper: true, lw: 0.35, streak: 'rgba(60,24,8,0.3)', light: 'rgba(255,250,240,0.5)' });
    leafEar(ctx, -45.6, -46.6, -0.24, 14, 11, '#b8561e', 'rgba(246,226,210,0.85)', edge);
    const Hn = tine(ctx, BONGO.horn, 3.4, hornFill, 'rgba(16,12,8,0.9)', 0.45, 0.25);
    within(ctx, Hn.outline, () => stroke(ctx, BONGO.horn.slice(0, 5).map(([x, y]) => [x - 0.9, y]), 'rgba(255,250,236,0.22)', 0.9));
    oval(ctx, -73.6, -21.4, 0.8, 1.3, '#140e0a', null, 0, -0.6);
    stroke(ctx, [[-74, -18.2], [-70.6, -17.8], [-67.6, -19]], 'rgba(20,12,8,0.6)', 0.45);
    mEye(ctx, -59, -38, 1.9, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(20,12,8,0.85)' });
  },
};

// ========== スプリングボック（オス・真横・左むき・ゆっくり あるく） ==========
// もとに した 種類: サイガ（animal15.js。インパラの 組み方）。ほっそりした レイヨウに して、あしを 長く、くびを 立てる。
// 資料: かたの 高さ 73〜87センチ、頭胴長 120〜148センチ。せなかは シナモン色、わきに こげちゃの よこの おび、その 下は 白。
// かおは 白く、目から 口へ こげちゃの すじ。つのは くろく ふしが あり、先が うちがわ（うしろ）へ かぎの ように まがる。おしりは 白
// → この 絵: かたの 高さ 70、どう 78、むねの ふかさ 28、あし 40、つの 26
const SPRING = (() => {
  const RF = [3.8, 2.2, 1.5, 1.9, 1.8];
  const RH = [5.2, 2.3, 1.6, 1.9, 1.8];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-20, 3], -25, RF, { kx: -0.5, pl: 3.6 });
  const farF = fore([-12, 3], -8, sm(RF), { kx: 0.3, pl: 3.6 });
  const nearH = hind([31, 0], [40, 22], 40.4, RH, { pl: 3.6 });
  const farH = hind([23, 0], [27, 22.6], 23.6, sm(RH), { pl: 3.6 });
  const torso = roundPoly([[-20, -24], [-8, -26], [8, -24.6], [24, -24.4], [34, -25], [41, -21], [44.6, -13], [43, -4], [36, 2], [24, 3.6], [10, 6], [-4, 7.4], [-16, 6.6], [-24, 2], [-28.6, -6], [-28.6, -15], [-25, -21]], 1);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-19, -8, 8.4, 12.6, 0.2], k: 6 },
      { e: [33, -9, 10, 12.6, -0.25], k: 6 },
      // くび（ほそく、ななめ 上へ。あたまは 高い）
      { p: [[-14, -25], [-22, -31], [-29, -38], [-34, -44], [-39, -43.4], [-41, -37], [-38, -28], [-34, -18], [-28, -8], [-18, -10]], k: 6 },
      // あたま（ほそい くさび形）
      { p: [[-33, -47.6], [-38, -50], [-43, -48.6], [-47.6, -44.6], [-51.6, -40], [-55, -35.6], [-56.6, -32.4], [-55.6, -29.8], [-52.4, -29.4], [-48.4, -31], [-44.4, -34], [-40, -38], [-36, -42.6]], k: 3 },
      { e: [-41, -40.6, 5, 5.4, 0.3], k: 3 },
      ...legParts([-20, -10, 7], nearF), toe(nearF, 2.2, 1.8),
      ...legParts([31, -10, 9], nearH, 2.4, true), toe(nearH, 2.2, 1.8),
    ],
    far: [...legParts([-12, -10, 6.4], farF), toe(farF, 2, 1.7), ...legParts([23, -10, 8.4], farH, 2.4, true), toe(farH, 2, 1.7)],
    horn: [[-38.6, -49.6], [-39.6, -56], [-39.4, -62], [-37.4, -67.6], [-34.6, -71.6], [-33.6, -74.6], [-35.6, -76.4], [-38.4, -75.4]],
  };
})();
const springbok = {
  group: 'bovid', level: 2, similar: ['impala', 'pronghorn', 'gemsbok'],
  box: [-59, -79, 48, 47],
  draw(ctx) {
    const edge = '#4a2c14';
    const K = '#1c1410';
    tine(ctx, mv18(SPRING.horn, 3.4, -0.6), 2.2, '#2a201a', 'rgba(10,8,6,0.9)', 0.35, 0.3);
    leafEar(ctx, -32, -47, -1.0, 11, 6, '#9a7040', null, edge, 0.4);
    const { body } = quad(ctx, SPRING, {
      edge, shadow: [-30, 50],
      farStops: ['#b08a5c', '#ccb08a', '#e6dac6'], farY0: -6,
      fill: lgrad(ctx, -10, -30, 10, 44, ['#d4a064', '#c89258', '#c28c54', '#d8b88a']),
      hoofs: { near: [[SPRING.nearF, 2.2, 1.8], [SPRING.nearH, 2.2, 1.8]], far: [[SPRING.farF, 2, 1.7], [SPRING.farH, 2, 1.7]], h: 3, color: ['#2a2420', '#0c0a08'] },
      behind: () => {
        const tail = snake([[41, -21], [44.6, -18], [46, -11], [45.6, -4]], [1.8, 1.6, 1.3, 1.1], 14);
        shape(ctx, tail.outline, '#f4eee2', edge, 0.4);
        lock(ctx, 45.6, -5, PI / 2, 5, 1.6, K, 0.1);
      },
      pattern: () => {
        // おなか・あしの うちがわ・おしりは 白
        ctx.fillStyle = vgrad(ctx, -4, 0, ['rgba(252,250,244,0)', 'rgba(252,250,244,0.97)']);
        ctx.fillRect(-120, -4, 240, 60);
        shape(ctx, [[36, -26], [47, -22], [47, 4], [38, 4], [35, -6], [36.6, -16]], 'rgba(252,250,244,0.95)', null);
        // わきの こげちゃの よこの おび（かたから ももへ。両はしは ほそく）
        shape(ctx, [[-27, -4.6], [-18, -7.4], [-4, -8], [12, -8.2], [26, -9.6], [36, -12.6], [39.6, -11], [34, -6.4], [22, -3.6], [6, -2.6], [-10, -2.6], [-22, -3.2]], lgrad(ctx, 0, -9, 0, -2, ['#74421e', '#56301a']), null);
        // あしの 外がわは うすい ちゃ
        legShade(ctx, [SPRING.nearF.slice(1), SPRING.nearH.slice(2)], 'rgba(190,140,84,0.5)', 'rgba(255,255,255,0.3)');
        // かおは 白（ひたいは ちゃ）、目から 口の はしへ こげちゃの すじ
        shape(ctx, [[-37, -44], [-43, -48.6], [-47.6, -44.6], [-51.6, -40], [-55, -35.6], [-56.6, -32.4], [-55.6, -29.8], [-52.4, -29.4], [-48.4, -31], [-44.4, -34], [-40, -38]], 'rgba(252,250,244,0.95)', null);
        shape(ctx, [[-35, -47], [-38, -50], [-43, -48.6], [-46, -46], [-42, -45]], 'rgba(200,146,88,0.9)', null);
        stroke(ctx, [[-42.4, -42.6], [-46.6, -38.4], [-51.4, -33.4], [-54, -31]], '#5a3218', 1.3);
        bellyGlow(ctx, -36, -24, 4, 9, '252,250,244', 0.7); // のどの 白
        bulge(ctx, -18, -14, 10, 'rgba(255,240,214,0.2)');
        bulge(ctx, 32, -15, 10, 'rgba(255,240,214,0.18)');
      },
      furs: [
        { n: 300, len: 1.3, dir: (x, y) => (y > 4 ? PI / 2 : 0.14), color: 'rgba(110,70,30,0.18)', seed: 1831, w: 0.2 },
      ],
      vol: { dark: 0.12, wide: 3.2, light: 0.08 },
    });
    leafEar(ctx, -35, -46.6, -0.95, 12, 6.4, '#c89258', 'rgba(250,240,224,0.85)', edge);
    const Hn = tine(ctx, SPRING.horn, 2.6, lgrad(ctx, -39, -50, -35, -76, ['#3a302a', '#1c1612', '#0e0c0a']), 'rgba(10,8,6,0.9)', 0.4, 0.3);
    within(ctx, Hn.outline, () => rings(ctx, SPRING.horn, 2.6, 0.2, 5, 9, 'rgba(120,104,90,0.6)', 0.45));
    oval(ctx, -55.6, -32.6, 0.6, 1, K, null, 0, -0.6);
    stroke(ctx, [[-56, -30], [-53, -29.8], [-50.4, -30.8]], 'rgba(30,18,10,0.6)', 0.4);
    mEye(ctx, -42.6, -43, 1.9, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(30,18,8,0.85)' });
  },
};

// ========== プロングホーン（オス・真横・左むき・ゆっくり あるく） ==========
// もとに した 種類: サイガ・スプリングボック（同じ 組み方）。レイヨウに にて いるが べつの 科（プロングホーン科）。からだは がっしり、あたまは 大きめ。
// 資料: かたの 高さ 80〜105センチ、頭胴長 100〜150センチ。つのは くろく、とちゅうで 前へ みじかい えだ（プロング）が 出て、先は うしろへ かぎ。
// のどに 白い おびが 2本、おしりに 大きな 白い もよう、オスは ほおに くろい もよう。せなかは きつね色、わきの 下と おなかは 白
// → この 絵: かたの 高さ 70、どう 76、むねの ふかさ 32、あし 36、つの 24
const PRONG = (() => {
  const RF = [4.2, 2.4, 1.7, 2.1, 2];
  const RH = [5.8, 2.5, 1.8, 2.1, 2];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-20, 7], -25, RF, { kx: -0.5, pl: 3.8 });
  const farF = fore([-12, 7], -8, sm(RF), { kx: 0.3, pl: 3.8 });
  const nearH = hind([31, 3], [40, 24], 40.4, RH, { pl: 3.8 });
  const farH = hind([23, 3], [27, 24.6], 23.6, sm(RH), { pl: 3.8 });
  const torso = roundPoly([[-20, -24], [-8, -26], [8, -24.6], [24, -24.4], [35, -25], [42, -20], [45.6, -11], [44, -1], [37, 6], [24, 8], [10, 10.4], [-4, 11.6], [-16, 10.6], [-25, 5], [-29.6, -4], [-29.6, -14], [-25.6, -21]], 1);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-19, -6, 9, 13.6, 0.2], k: 6 },
      { e: [33, -7, 10.6, 13.6, -0.25], k: 6 },
      { p: [[-14, -25], [-22, -30], [-29, -36], [-34, -41], [-40, -40], [-42.6, -33], [-40, -24], [-36, -14], [-29, -4], [-18, -8]], k: 6 },
      // あたま（大きく 長い。目は 高く うしろ）
      { p: [[-33, -45], [-38.6, -48], [-44, -46.6], [-49, -42.4], [-53.6, -37.4], [-57.6, -32.4], [-59.6, -28.6], [-58.6, -25.6], [-55, -25], [-50.6, -26.8], [-46, -30], [-41.6, -34.4], [-37, -39.6]], k: 3 },
      { e: [-42.6, -37.6, 5.6, 6, 0.3], k: 3 },
      ...legParts([-20, -8, 7.6], nearF), toe(nearF, 2.4, 2),
      ...legParts([31, -8, 9.6], nearH, 2.4, true), toe(nearH, 2.4, 2),
    ],
    far: [...legParts([-12, -8, 7], farF), toe(farF, 2.2, 1.9), ...legParts([23, -8, 9], farH, 2.4, true), toe(farH, 2.2, 1.9)],
    horn: [[-40, -47], [-40.6, -53], [-40.4, -59], [-39.4, -64.6], [-37.4, -68.6], [-34.6, -70.4], [-32.6, -68.6]],
    prong: [[-40.4, -57], [-43.6, -60], [-46, -61.6]],
  };
})();
const pronghorn = {
  group: 'pronghorn', level: 3, similar: ['springbok', 'impala', 'sikaDeer'],
  box: [-62, -73, 49, 47],
  draw(ctx) {
    const edge = '#4a2c14';
    const K = '#1c1410';
    tine(ctx, mv18(PRONG.horn, 3.6, -0.6), 2.8, '#2a201a', 'rgba(10,8,6,0.9)', 0.35, 0.3);
    leafEar(ctx, -32, -45, -1.05, 10, 5.6, '#9a6c3c', null, edge, 0.4);
    const { body } = quad(ctx, PRONG, {
      edge, shadow: [-30, 50],
      farStops: ['#a87c4c', '#c8a67c', '#e6dac6'], farY0: -2,
      fill: lgrad(ctx, -10, -30, 10, 44, ['#d09a5c', '#c48a4c', '#bc8448', '#c89860']),
      hoofs: { near: [[PRONG.nearF, 2.4, 2], [PRONG.nearH, 2.4, 2]], far: [[PRONG.farF, 2.2, 1.9], [PRONG.farH, 2.2, 1.9]], h: 3.2, color: ['#2a2420', '#0c0a08'] },
      behind: () => shape(ctx, [[42, -20], [46, -20.6], [47.6, -16], [46.4, -12], [43.6, -13.6]], '#f6f0e4', edge, 0.4),
      pattern: () => {
        // わきの 下・おなかは 白（四角い 大きな 白）、おしりの 大きな 白い もよう
        shape(ctx, [[-22, -3], [-8, -4], [10, -3.6], [24, -5], [30, -2], [30, 14], [-26, 14]], 'rgba(252,250,244,0.96)', null);
        shape(ctx, ell(41, -12, 8, 11, 18), 'rgba(252,250,244,0.97)', null);
        // のどの 白い おび 2本（くびの 前がわ）と あごの 下の 白
        for (const [a, b, c] of [[[-41.4, -30], [-36.6, -29], [-32.6, -25.6]], [[-38.6, -21], [-33.6, -20], [-29.6, -16]]]) { stroke(ctx, [a, b, c], 'rgba(252,250,244,0.97)', 2.4); }
        shape(ctx, [[-58.6, -25.6], [-55, -25], [-50.6, -26.8], [-46, -30], [-49, -31.4], [-54, -29.6], [-58, -28]], 'rgba(252,250,244,0.9)', null);
        // オスの ほおの くろい もよう と はなすじの くろ
        shape(ctx, ell(-42.6, -34.6, 3.6, 2.8, 14, 0.5), 'rgba(28,20,16,0.85)', null);
        shape(ctx, [[-49, -42.4], [-53.6, -37.4], [-57.6, -32.4], [-59.6, -28.6], [-57.4, -29.6], [-53.4, -34], [-49.6, -38.4]], 'rgba(40,28,20,0.7)', null);
        legShade(ctx, [PRONG.nearF.slice(2), PRONG.nearH.slice(2)], 'rgba(110,70,30,0.2)', 'rgba(255,248,230,0.25)');
        bulge(ctx, -18, -12, 10, 'rgba(255,240,214,0.2)');
        bulge(ctx, 30, -14, 9, 'rgba(255,240,214,0.16)');
      },
      furs: [
        { n: 320, len: 1.4, dir: (x, y) => (y > 8 ? PI / 2 : 0.14), color: 'rgba(110,70,30,0.18)', seed: 1841, w: 0.2 },
      ],
      vol: { dark: 0.12, wide: 3.2, light: 0.08 },
    });
    // くびの うしろの みじかい たてがみ
    const crest = edgeLine(body, -34, -14, () => -34, 8, 1.2);
    fringe(ctx, crest, 2.4, -PI / 2 + 0.5, 1842, ['#8a5a2c', '#5a3818'], 'rgba(60,36,16,0.5)', { taper: true, lw: 0.35 });
    leafEar(ctx, -35, -44.6, -1.0, 11, 6, '#c48a4c', 'rgba(250,240,224,0.85)', edge);
    // つの（くろい。前へ みじかい えだ、先は うしろへ かぎ）
    const hf = lgrad(ctx, -40, -47, -34, -70, ['#3a302a', '#1c1612', '#0e0c0a']);
    tine(ctx, PRONG.prong, 2.4, hf, 'rgba(10,8,6,0.9)', 0.4, 0.3);
    tine(ctx, PRONG.horn, 3.2, hf, 'rgba(10,8,6,0.9)', 0.4, 0.28);
    stroke(ctx, PRONG.horn.slice(0, 4).map(([x, y]) => [x - 0.8, y]), 'rgba(255,250,236,0.18)', 0.8);
    oval(ctx, -58.6, -28.6, 0.6, 1, K, null, 0, -0.6);
    stroke(ctx, [[-59, -25.8], [-56, -25.6], [-53.4, -26.6]], 'rgba(30,18,10,0.6)', 0.4);
    mEye(ctx, -40.4, -41.4, 2.1, { iris: '#2a1608', pupil: 'bar', pr: 0.7, lid: 'rgba(30,18,8,0.85)' });
  },
};

// ========== グレビーシマウマ（オス・真横・左むき・あるく） ==========
// もとに した 種類: サバンナシマウマ（animal3.js の zebra。OKの 絵）の からだ・くび・あたま・あし（ikLeg）と しまの かき方を そのまま 使う。
// （前の 絵は しまが ぜんぶ 同じ たての 棒で バーコードに 見え、あたまは くらい くさび、あしは 棒だった → 作りなおし）
// グレビーに 合わせて 変えた ところ: しまを ほそく 多く（かげじまは ない）、おなかと しっぽの つけねの まわりは しまの ない 白、
// せなかに 太い くろい すじ、あたまを 長く ほそく（1.14倍）、はなさきは ちゃいろ、みみは 大きく まるい（2まい。くろい 帯と 白い 先）。
// 資料: かたの 高さ 140〜160センチ、頭胴長 240〜300センチ（いちばん 大きい シマウマ）。あたまは 長く ラバに にる
const GREVY = (() => {
  const nearF = ikLeg([-15, -12, 9.6], [14, 24, 21], [6, 3.9, 2.9], -27, -10, 1);
  const farF = ikLeg([-8, -11, 8.4], [14, 24, 21], [5.4, 3.6, 2.7], -3, 10, 1);
  const nearH = ikLeg([44, -17, 13], [20, 22, 23], [8, 4, 2.9], 60, 18, -1);
  const farH = ikLeg([35, -15, 11], [20, 22, 23], [7, 3.7, 2.7], 31, -4, -1);
  // あたまの 点: うなじ（-46,-50）を もとに、はなさきの むきへ 1.14倍、はばは 0.94倍。そのあと くびの 先へ ずらす
  const ax = -0.728, ay = 0.686;
  const hs = ([x, y]) => {
    const dx = x + 46, dy = y + 50;
    const t = dx * ax + dy * ay, s = -dx * ay + dy * ax;
    return [-46 + ax * t * 1.14 - ay * s * 0.94 + 5, -50 + ay * t * 1.14 + ax * s * 0.94 - 9];
  };
  const head = [[-80.4, -22], [-76, -30], [-69, -38.6], [-61, -45.6], [-53, -50.6], [-46, -50.4], [-44, -44], [-50, -32], [-56, -25], [-62, -23.6], [-66.4, -20], [-71, -16.4], [-76, -14.2], [-79.6, -15], [-81.6, -18]].map(hs);
  return {
    nearF, farF, nearH, farH, hs,
    body: [
      { e: [12, -22, 35, 16] },
      { e: [-15, -22, 16, 19.6], k: 9 },
      { e: [43, -24, 16.6, 17.6], k: 9 },
      { e: [-12, -39, 11, 6], k: 7 },
      { e: [40, -38, 14, 5], k: 7 },
      ...chain([[-17, -31, 13.5], [-29, -43, 10.6], [-39, -53, 8.6], [-45, -58, 7.2]], 8),
      { p: head, k: 5 },
      { e: [...hs([-53, -38]), 7, 6], k: 3 },
      ...chain(nearF, 3), toe(nearF, 3.2, 3.1),
      ...chain(nearH, 3), toe(nearH, 3.2, 3.1),
    ],
    far: [...chain(farF, 3), toe(farF, 3, 2.9), ...chain(farH, 3), toe(farH, 3, 2.9)],
  };
})();
const grevyZebra = {
  group: 'horse', level: 2, similar: ['zebra', 'donkey', 'okapi'],
  box: [-88, -82, 78, 47],
  draw(ctx) {
    const edge = '#1e1c1c';
    const B = '#1a1818';
    const hs = GREVY.hs;
    const body = blob(GREVY.body);
    const far = blob(GREVY.far, { all: true });
    groundShadow(ctx, -38, 70);
    // むこうがわの あし（ほそい よこじま）
    for (const l of far) {
      shape(ctx, l, '#bdb9b2', null);
      within(ctx, l, () => {
        for (let y = -2; y < 40; y += 2.7) stroke(ctx, [[-40, y], [80, y + 1]], '#2a2828', 1.15, false);
        ctx.fillStyle = '#141212';
        ctx.fillRect(-60, 39.6, 130, 6);
        stroke(ctx, l.map(([x, y]) => [x + 2, y]), 'rgba(0,0,0,0.25)', 2.6);
      });
      shape(ctx, l, null, edge, 0.5);
    }
    // みみ（大きく まるい。そとがわは 白に くろい 太い 帯、先は 白）。むこうの 1まいを 先に
    const earN = [[-42.4, -57], [-44.6, -63], [-44.8, -70], [-42.4, -76], [-38.2, -79.6], [-34.4, -77], [-33, -71], [-34.6, -64], [-37.4, -58]];
    const drawEar = (ear, dark) => {
      shape(ctx, ear, dark ? '#d8d4cc' : '#f4f0e8', null);
      const [ox, oy] = [ear[0][0] + 45.4, ear[0][1] + 57.4];
      within(ctx, ear, () => {
        shape(ctx, mv([[-52, -74], [-44, -75.6], [-32, -74], [-32, -69.4], [-42, -67.6], [-52, -69.4]], ox, oy), '#2a2624', null);
        stroke(ctx, mv([[-49, -64.4], [-42, -62.8], [-35, -64.4]], ox, oy), '#2a2624', 1.1);
        stroke(ctx, mv([[-49, -60.6], [-42, -59], [-35, -60.6]], ox, oy), '#2a2624', 1.1);
        stroke(ctx, mv([[-43.4, -60], [-42.6, -72]], ox, oy), 'rgba(120,112,104,0.35)', 0.9);
      });
      openEdge(ctx, ear, 0, 8, edge, 0.5);
    };
    drawEar(mv(earN, -9, 1.8), true);
    // しっぽ（つけねは 白っぽく ほそい しま、先は くろい ふさ）
    const tail = snake([[57, -37], [64, -31], [68.6, -18], [71, -4]], [3.2, 2.8, 2.4, 2.2], 20);
    shape(ctx, tail.outline, '#ece8e0', null);
    within(ctx, tail.outline, () => {
      for (let k = 2; k < 11; k++) stroke(ctx, [[56 + k * 1.5, -37 + k * 3.4], [68 + k * 1.1, -40 + k * 3.8]], B, 1, false);
    });
    stroke(ctx, tail.outline.slice(1), edge, 0.45);
    const tuft = [[69, -6], [73.6, -5], [76, 4], [76.6, 14], [74, 21], [71, 16], [69.4, 6]];
    shape(ctx, tuft, '#141212', null);
    furFlow(ctx, tuft, 50, 4, 1.4, 'rgba(120,116,110,0.5)', 1851, 0.3, 0.3);
    // からだ
    shape(ctx, body, vgrad(ctx, -70, 44, ['#ffffff', '#f6f4ef', '#e8e5de', '#d4d0c8']), null);
    within(ctx, body, () => {
      const r = seeded(1854);
      const black = [];
      // どう: ほそい たての しま（1本ずつ 太さ・ゆれ・長さを かえる。下は すこし まえへ まがり、おなかの 手前で 消える）
      for (let x = -4; x < 18.4; x += 3 + r() * 0.7) {
        const w = 1.15 + r() * 0.7;
        const wob = (r() - 0.5) * 1.4;
        const end = -11 + r() * 5;
        black.push([[[x + 2, -47], [x + 1.4 + wob, -32], [x - 0.2 - wob, -19], [x - 1.8, end]], w]);
      }
      // おしり: しっぽの つけねを かこむ 弧（つけねの まわりは 白く あける。ももでは よこに なる）
      for (let k = 0; k < 8; k++) {
        const rx = 15 + k * 3.3 + (r() - 0.5) * 0.6;
        const ry = rx * 1.16;
        const arc = [];
        const a1 = k < 5 ? PI / 2 - 0.05 : PI / 2 + 0.25 - k * 0.012;
        for (let a = PI; a >= a1; a -= 0.1) arc.push([59 + Math.cos(a) * rx, -42 + Math.sin(a) * ry]);
        black.push([arc, 1.2 + r() * 0.7]);
      }
      // くび: くびの むきに 直角（たてがみから のどへ）。数を 多く
      for (let k = 0; k < 10; k++) {
        const t = k / 9;
        const cx = -44 + t * 25;
        const cy = -57 + t * 24;
        const up = 8 + t * 5;
        const dn = 9 + t * 7;
        const j = (r() - 0.5) * 0.8;
        const qx = -0.62 + t * 0.2, qy = 0.78 + t * 0.12; // 下へ いくほど たてに 近づけて、かたの しまと 交わらない ように
        black.push([[[cx + 0.69 * up, cy - 0.72 * up], [cx + j, cy], [cx + qx * dn, cy + qy * dn]], 1.5 + r() * 0.6]);
      }
      // かた: むねへ ななめに おりて、どうの たての しまへ つながる
      for (let k = 0; k < 4; k++) {
        const x = -12.4 + k * 3.2;
        black.push([[[x + 6, -45 + k * 0.6], [x + 2, -32], [x - 2.6, -19], [x - 6.4, -7], [x - 8, 1 + r() * 3]], 1.3 + r() * 0.6]);
      }
      // あし: ほそい よこじま（下ほど ほそい）
      for (const [x0, x1, y0] of [[-36, -8, 3], [38, 68, 5]]) {
        for (let y = y0; y < 40; y += 2.7) black.push([[[x0, y], [x1, y + (x0 < 0 ? 0.6 : -0.6)]], 1.5 - (y - y0) * 0.012]);
      }
      for (const [ln, w] of black) stroke(ctx, ln, B, w);
      // おなかは しまの ない 白（ふちを ぼかす）
      bellyGlow(ctx, 14, -4, 30, 6.4, '250,248,242', 1);
      bellyGlow(ctx, 12, -5, 34, 5, '250,248,242', 0.8);
      // せなかの 太い くろい すじ（かた〜しっぽ。おしりでは 両がわが 白い）
      const top = edgeLine(body, 4, 56, () => -40, 13, 1.3);
      stroke(ctx, top.slice(7).map(([x, y]) => [x, y + 2.2]), 'rgba(250,248,242,0.95)', 2.6);
      stroke(ctx, top, B, 2.2);
      bulge(ctx, -14, -28, 20, 'rgba(255,255,255,0.2)');
      bulge(ctx, 46, -26, 18, 'rgba(255,255,255,0.16)');
      bulge(ctx, -30, -46, 12, 'rgba(255,255,255,0.12)');
      bellyShade(ctx, -14, 2, '60,56,52', 0.2);
      legShade(ctx, [GREVY.nearF.slice(2), GREVY.nearH.slice(2)], 'rgba(40,36,34,0.2)', 'rgba(255,255,255,0.3)');
      ctx.fillStyle = '#141212';
      ctx.fillRect(-60, 39.8, 130, 6);
      // かお: ほそい しまが はなすじへ あつまる。はなさきは ちゃいろ（その 上は 白っぽい）
      for (let k = 0; k < 6; k++) stroke(ctx, [[-57 + k * 2.8, -50], [-61.6 + k * 1.9, -38], [-69 + k * 1.5, -28]].map(hs), B, 0.75);
      for (let k = 0; k < 4; k++) stroke(ctx, [[-60 + k * 2.6, -31], [-63 + k * 1.8, -24]].map(hs), B, 0.75);
      for (let k = 0; k < 4; k++) stroke(ctx, [[-66 - k * 2.4, -41 + k * 2.6], [-70 - k * 2, -33 + k * 2.4]].map(hs), B, 0.7);
      shape(ctx, [[-86, -27], [-78, -27.4], [-74.4, -22], [-75, -13], [-86, -12]].map(hs), '#6a5648', null);
      stroke(ctx, [[-77, -27], [-73.6, -21.6]].map(hs), 'rgba(250,248,242,0.85)', 1.3);
    });
    const flow = (x, y) => (y > -2 ? PI / 2 : x < -18 && y < -30 ? 0.8 : 0.2);
    furFlow(ctx, body, 420, 1.8, flow, 'rgba(110,104,96,0.16)', 1855, 0.24);
    furFlow(ctx, body, 320, 1.6, flow, 'rgba(255,255,255,0.2)', 1856, 0.22);
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.55);
    // 立った たてがみ（しまの つづき。くびの 上の ふちに そう。先は こげちゃ）
    const maneBase = [[-42.6, -64.6], [-33.6, -59.6], [-22, -50.8], [-12, -43.6], [-5, -41]];
    const maneTop = [[-38.4, -70.6], [-29, -65.6], [-17.2, -56.6], [-7.6, -48.8], [-3, -43.4]];
    const mane = [...maneBase, ...maneTop.slice().reverse()];
    shape(ctx, mane, '#f0ece4', null);
    within(ctx, mane, () => {
      for (let k = 0; k < 16; k++) {
        const x = -42 + k * 2.5;
        const y = -64.4 + k * 1.62;
        stroke(ctx, [[x - 2, y + 3], [x + 5.6, y - 6]], B, 1.3, false);
      }
      stroke(ctx, maneTop.map(([x, y]) => [x - 0.5, y + 0.7]), 'rgba(70,52,40,0.8)', 1.2);
      furFlow(ctx, mane, 90, 2.4, -0.82, 'rgba(90,86,80,0.5)', 1857, 0.3, 0.3);
    });
    stroke(ctx, maneTop, edge, 0.5);
    stroke(ctx, [maneBase[0], maneTop[0]], edge, 0.5);
    drawEar(earN, false);
    // はなの あな・口・目
    const [nx, ny] = hs([-78.6, -24.6]);
    oval(ctx, nx, ny, 0.9, 1.6, '#000', 'rgba(255,255,255,0.15)', 0.25, 0.4);
    stroke(ctx, [[-81.4, -18], [-77, -17.2], [-73, -17.8]].map(hs), 'rgba(20,14,10,0.6)', 0.45);
    const [ex, ey] = hs([-59.6, -36.6]);
    mEye(ctx, ex, ey, 1.9, { iris: '#2a1a12', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.8)' });
  },
};

// ========== クビワペッカリー（オス・真横・左むき・あるく） ==========
// もとに した 種類: イノシシ（animal6.js）・アカカワイノシシ（animal15.js）の ブタの からだ。小さく、あたまが 大きく くびが みじかい。
// 資料: かたの 高さ 44〜50センチ、頭胴長 75〜100センチ、しっぽ 1.5〜5.5センチ（外から 見えない）。ごましおの かたい 毛、
// かたから くびへ 白っぽい わ（くびわ）。きばは 下むきで みじかく、口を とじると ほとんど 見えない。あしは ほそい
// → この 絵: かたの 高さ 56、どう 86、むねの ふかさ 36、あし 22、あたま 34
const PECC = (() => {
  const RF = [4.4, 2.6, 1.9, 2.3, 2.2];
  const RH = [5.6, 2.6, 2, 2.3, 2.2];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-22, 20], -26, RF, { kx: -0.3, pl: 3.4 });
  const farF = fore([-13, 20], -10, sm(RF), { kx: 0.3, pl: 3.4 });
  const nearH = hind([32, 17], [39, 30], 39, RH, { pl: 3.4 });
  const farH = hind([24, 17], [27, 30.4], 24.6, sm(RH), { pl: 3.4 });
  // どう: かたが いちばん 高く、せなかは まるく しりへ 下がる。おなかは まるい
  const torso = roundPoly([[-24, -12], [-12, -14.6], [4, -13], [20, -10], [33, -6], [41, -1], [44.6, 7], [43, 16], [36, 22], [22, 23.6], [6, 24.6], [-10, 24], [-22, 22], [-30, 16], [-33, 6], [-31, -4]], 1);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-21, 8, 10, 14, 0.15], k: 6 },
      { e: [33, 9, 10.6, 13, -0.2], k: 6 },
      // みじかい 太い くび〜大きな あたま（くさび形。ひたい〜はなすじは まっすぐ、先は 円ばんの はな）
      { p: [[-22, -11], [-30, -12], [-38, -11], [-46, -7], [-54, -1], [-61, 5.6], [-66, 10.6], [-68.6, 14], [-68.4, 18.6], [-65, 20.6], [-59, 20], [-52, 21], [-44, 22], [-36, 21], [-30, 16], [-28, 4]], k: 4 },
      ...legParts([-22, 14, 7.6], nearF), toe(nearF, 2.4, 2.2),
      ...legParts([32, 12, 9], nearH, 2.4, true), toe(nearH, 2.4, 2.2),
    ],
    far: [...legParts([-13, 14, 7], farF), toe(farF, 2.2, 2), ...legParts([24, 12, 8.4], farH, 2.4, true), toe(farH, 2.2, 2)],
  };
})();
const peccary = {
  group: 'peccary', level: 3, similar: ['boar', 'warthog', 'pig'],
  box: [-71, -18, 47, 47],
  draw(ctx) {
    const edge = '#1c1814';
    const { body } = quad(ctx, PECC, {
      edge, shadow: [-48, 50],
      farStops: ['#2e2a26', '#3a3632', '#44403c'], farY0: 14,
      fill: lgrad(ctx, -10, -14, 10, 44, ['#6e6860', '#5a544c', '#48423c', '#36322e']),
      hoofs: { near: [[PECC.nearF, 2.4, 2.2], [PECC.nearH, 2.4, 2.2]], far: [[PECC.farF, 2.2, 2], [PECC.farH, 2.2, 2]], h: 3.2, color: ['#2a2420', '#0c0a08'] },
      pattern: () => {
        // 白っぽい くびわ: かたの 上から 前・下へ、くびの よこを 通って のどへ（はしは ぼかす）
        const collar = [[-15, -13], [-21, -7], [-27, 1], [-31.6, 10], [-34, 19]];
        stroke(ctx, collar, 'rgba(236,226,204,0.16)', 9);
        stroke(ctx, collar, 'rgba(236,226,204,0.3)', 5.4);
        stroke(ctx, collar, 'rgba(240,232,212,0.5)', 2.6);
        // あたまは すこし うすい はいいろ、はなづらは こい
        bulge(ctx, -50, 8, 12, 'rgba(210,200,184,0.2)');
        bulge(ctx, -18, 0, 12, 'rgba(255,246,230,0.1)');
        bulge(ctx, 32, 2, 12, 'rgba(255,246,230,0.1)');
        bellyShade(ctx, 14, 26, '10,8,6', 0.22);
        legShade(ctx, [PECC.nearF.slice(2), PECC.nearH.slice(2)], 'rgba(10,8,6,0.25)', 'rgba(255,246,230,0.1)');
      },
      // ごましおの かたい 毛（くろと 白っぽい 毛が まじる）
      furs: [
        { n: 700, len: 2.6, dir: (x, y) => (y > 22 ? PI / 2 : 0.2), color: 'rgba(16,14,12,0.4)', seed: 1861, w: 0.3 },
        { n: 520, len: 2.4, dir: (x, y) => (y > 22 ? PI / 2 : 0.2), color: 'rgba(226,216,196,0.4)', seed: 1862, w: 0.28 },
      ],
      vol: { dark: 0.16, wide: 3.6, light: 0.06 },
    });
    // せなかの かたい たてがみ（くび〜こし。ねかせて いる）
    const crest = edgeLine(body, -36, 30, () => -10, 16, 1.2);
    fringe(ctx, crest, 3, -PI / 2 + 0.9, 1863, ['#4a443e', '#1c1814'], 'rgba(16,12,10,0.6)', { taper: true, lw: 0.35, streak: 'rgba(0,0,0,0.4)', light: 'rgba(230,220,200,0.3)' });
    // みみ（小さく まるく 立つ）
    leafEar(ctx, -36, -9.6, -1.9, 6.4, 5, '#3a3632', 'rgba(170,140,130,0.6)', edge);
    // はなの 円ばん・口（とじて まっすぐ）・小さな 目
    shape(ctx, ell(-68.2, 16.2, 2, 3.2, 12, 0.2), '#7a6660', edge, 0.4);
    disc(ctx, -68.6, 15.2, 0.5, '#1a1210');
    disc(ctx, -68.2, 17.4, 0.5, '#1a1210');
    stroke(ctx, [[-66, 20.2], [-60, 19.4], [-54, 20]], 'rgba(10,8,6,0.7)', 0.45);
    mEye(ctx, -48.6, 0.6, 1.5, { iris: '#1c1008', pupil: 'round', pr: 0.6, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== アメリカバク（オス・真横・左むき・あるく） ==========
// もとに した 種類: マレーバク（animal6.js）と 同じ バクの からだ（まるい しり・太い あし・下へ のびる はな）を animal15.js の 部品で 組む。
// 資料: かたの 高さ 77〜108センチ、頭胴長 2メートル くらい。ぜんしんが こげちゃ（ほお・のどは うすい）。ひたいから くびに みじかい たてがみの うね。
// みみの ふちは 白い。前あしの ゆび 4本、うしろあし 3本
// → この 絵: かたの 高さ 66、どう 100、むねの ふかさ 42、あし 26
const LTAPIR = (() => {
  const RF = [6, 4.4, 3.6, 3.8, 3.6];
  const RH = [7.6, 4.4, 3.7, 3.8, 3.6];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-24, 16], -28, RF, { kx: -0.3, pl: 4 });
  const farF = fore([-14, 16], -11, sm(RF), { kx: 0.3, pl: 4 });
  const nearH = hind([42, 12], [50, 28], 50, RH, { pl: 4 });
  const farH = hind([33, 12], [36, 28.4], 34, sm(RH), { pl: 4 });
  const torso = roundPoly([[-26, -20], [-12, -22], [6, -22.6], [24, -23], [40, -21], [52, -15], [58, -5], [58.6, 7], [53, 16], [42, 20], [24, 21], [6, 21.6], [-12, 21], [-24, 19], [-33, 12], [-36, 0], [-33, -12]], 1);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-23, 2, 11, 15, 0.15], k: 6 },
      { e: [43, 2, 13, 16, -0.2], k: 6 },
      // くび（太く みじかい）〜あたま（ひたいは たてがみの うねで 高い。はなすじは 下がり、はなは 口の 前へ たれる）
      { p: [[-22, -21], [-32, -24], [-42, -25], [-51, -22], [-58, -16], [-64, -9], [-69, -2], [-73, 3], [-76, 7.6], [-78, 12.6], [-77.4, 16.6], [-74.6, 17], [-72.4, 14], [-69, 12.6], [-64, 13.6], [-57, 13], [-49, 12], [-41, 13], [-34, 12], [-31, 0]], k: 4 },
      ...legParts([-24, 10, 9], nearF), toe(nearF, 3.2, 3.6),
      ...legParts([42, 6, 11.6], nearH, 2.4, true), toe(nearH, 3.2, 3.6),
    ],
    far: [...legParts([-14, 10, 8.4], farF), toe(farF, 3, 3.4), ...legParts([33, 6, 10.6], farH, 2.4, true), toe(farH, 3, 3.4)],
  };
})();
const lowlandTapir = {
  group: 'tapir', level: 2, similar: ['tapir', 'pygmyHippo', 'peccary'],
  box: [-81, -32, 62, 47],
  draw(ctx) {
    const edge = '#1e1610';
    leafEar(ctx, -43, -23.6, -1.75, 8.4, 6.4, '#3a2c22', null, edge, 0.4);
    const { body } = quad(ctx, LTAPIR, {
      edge, shadow: [-52, 62],
      farStops: ['#32261c', '#3e3024', '#46382a'], farY0: 8,
      fill: lgrad(ctx, -10, -26, 10, 44, ['#7a6452', '#66523f', '#544232', '#3e3024']),
      hoofs: { near: [[LTAPIR.nearF, 3.2, 3.6], [LTAPIR.nearH, 3.2, 3.6]], far: [[LTAPIR.farF, 3, 3.4], [LTAPIR.farH, 3, 3.4]], h: 3.6, color: ['#2a221c', '#0e0a08'], split: true },
      behind: () => shape(ctx, [[57, -8], [61, -6], [61.6, -1], [59.6, 2], [57.6, -1]], '#4a3a2c', edge, 0.4),
      pattern: () => {
        // ほお・のど・むねは うすい ちゃ
        bellyGlow(ctx, -50, 6, 14, 9, '190,166,136', 0.5);
        bellyGlow(ctx, -34, 14, 9, 6, '190,166,136', 0.35);
        bulge(ctx, -22, -6, 14, 'rgba(255,236,210,0.14)');
        bulge(ctx, 42, -6, 15, 'rgba(255,236,210,0.12)');
        bulge(ctx, 10, -10, 18, 'rgba(255,236,210,0.08)');
        bellyShade(ctx, 12, 24, '10,6,4', 0.22);
        legShade(ctx, [LTAPIR.nearF.slice(2), LTAPIR.nearH.slice(2)], 'rgba(10,6,4,0.22)', 'rgba(255,236,210,0.1)');
        // はなの しわと 先の まるみ
        for (const [x, y] of [[-70.6, 3], [-73, 6.6]]) stroke(ctx, [[x, y], [x + 2.6, y + 3.4]], 'rgba(20,12,8,0.25)', 0.6);
        bulge(ctx, -75.6, 12, 4, 'rgba(255,236,210,0.16)');
      },
      furs: [
        { n: 420, len: 1.4, dir: (x, y) => (y > 18 ? PI / 2 : 0.16), color: 'rgba(20,12,8,0.2)', seed: 1871, w: 0.22 },
        { n: 240, len: 1.4, dir: (x, y) => (y > 18 ? PI / 2 : 0.16), color: 'rgba(240,216,186,0.14)', seed: 1872, w: 0.22 },
      ],
      vol: { dark: 0.16, wide: 4, light: 0.06 },
    });
    // ひたい〜くびの みじかい 立った たてがみ（うねの 上に かたい 毛）
    const crest = edgeLine(body, -56, -22, () => -22, 12, 1.4);
    fringe(ctx, crest, 3.6, -PI / 2 + 0.35, 1873, ['#3a2c20', '#1a120c'], 'rgba(14,10,6,0.7)', { taper: true, lw: 0.4, streak: 'rgba(0,0,0,0.4)', light: 'rgba(220,190,160,0.2)' });
    // 手前の みみ（まるい。ふちが 白い）
    const E = leafEar(ctx, -46, -23, -1.7, 9, 7, '#4a3a2c', 'rgba(120,96,84,0.7)', edge);
    stroke(ctx, [E[1], E[2], E[3], E[4]], 'rgba(250,246,238,0.95)', 1);
    // はなの あな（たれた はなの 先）・口・小さな 目
    oval(ctx, -76.6, 15.2, 0.8, 1.1, '#0e0806', null, 0, 0.4);
    stroke(ctx, [[-71.6, 13.4], [-66, 13.2], [-60, 13.8]], 'rgba(10,6,4,0.7)', 0.45);
    mEye(ctx, -56, -7, 1.6, { iris: '#1c1008', pupil: 'round', pr: 0.6, lid: 'rgba(0,0,0,0.85)' });
  },
};

// ========== ケープハイラックス（真横・左むき・立つ） ==========
// もとに した 種類: モルモット（animal13.js）の まるい からだと みじかい あし（blob の だえん＋関節の 列）。
// 資料: 頭胴長 30〜58センチ、かたの 高さ 20〜31センチ、しっぽは ない。小さな まるい みみ、みじかい あし（足の うらは ゴムの ような パッド。
// 前あしの ゆび 4本・うしろあし 3本）。はいいろがかった ちゃいろで、せなかの まんなかに 色の ちがう 毛（においを 出す ところ）。ゾウに 近い なかま
// → この 絵: 頭胴長 96、かたの 高さ 50、あし 16
const HYRAX = {
  fore: [[-18, 22, 7.6], [-20, 32, 5.2], [-21.6, 39.6, 4.2]],
  hind: [[27, 22, 9.6], [31, 32, 5.8], [29, 39.6, 4.4]],
  body: [
    { e: [4, 12, 34, 19.6] }, // どう（まるい たる）
    { e: [-17, 12, 17, 18], k: 8 }, // かた・むね
    { e: [27, 13, 18, 19.4], k: 8 }, // こし（しっぽは ない。まるい しり）
    { e: [2, -4, 26, 6], k: 8 }, // せなか（まるい）
    ...chain([[-28, 6, 13.6], [-36, 5, 12.6]], 6), // みじかい くび
    { e: [-42, 6, 13.4, 12], k: 4 }, // あたま（まるい）
    { c: [-48, 9, 8.4, -55.6, 12, 6.2], k: 3 }, // みじかく にぶい 口先
    { e: [-33.6, -5.6, 4, 4.2], k: 1.4 }, // みみ（小さく まるい）
  ],
  far: [
    ...chain([[-9, 22, 7], [-10, 32, 4.8], [-11, 39.8, 4]], 3), { e: [-13.6, 41.6, 5.4, 2.4], k: 2 },
    ...chain([[19, 22, 8.6], [21, 32, 5.2], [18.6, 39.8, 4.2]], 3), { e: [16, 41.6, 5.6, 2.4], k: 2 },
  ],
};
HYRAX.body.push(...chain(HYRAX.fore, 3), { e: [-24.4, 41.4, 5.8, 2.6], k: 2 }, ...chain(HYRAX.hind, 3), { e: [25.6, 41.4, 6.2, 2.6], k: 2 });
const hyrax = {
  group: 'hyrax', level: 3, similar: ['guineaPig', 'capybara', 'wombat'],
  box: [-64, -14, 47, 47],
  draw(ctx) {
    const edge = '#3a2c20';
    groundShadow(ctx, -40, 44);
    const far = blob(HYRAX.far, { all: true });
    farLegs(ctx, far, ['#5e5040', '#6a5a48', '#74644e'], edge, 16);
    const body = blob(HYRAX.body);
    shape(ctx, body, lgrad(ctx, -10, -12, 10, 44, ['#a89680', '#96846c', '#84725c', '#6e5e4a']), null);
    within(ctx, body, () => {
      // おなか・のど・口の まわりは うすい クリーム
      bellyGlow(ctx, 4, 30, 34, 8, '226,210,184', 0.7);
      bellyGlow(ctx, -40, 16, 12, 6, '226,210,184', 0.6);
      // せなかの まんなかの 色の ちがう 毛（うすい きいろ。まわりは こい）
      bellyGlow(ctx, 8, -2.6, 9, 4.6, '60,44,30', 0.4);
      bellyGlow(ctx, 8, -3.4, 5.6, 2.6, '240,220,170', 1);
      // 目の 上の うすい まゆ
      stroke(ctx, [[-49, -1.6], [-45.6, -3], [-42, -2.4]], 'rgba(226,210,184,0.7)', 1.2);
      bulge(ctx, -16, 4, 14, 'rgba(255,244,224,0.16)');
      bulge(ctx, 26, 4, 15, 'rgba(255,244,224,0.14)');
      legShade(ctx, [HYRAX.fore.slice(1), HYRAX.hind.slice(1)], 'rgba(40,28,18,0.2)', 'rgba(255,244,224,0.14)');
    });
    furFlow(ctx, body, 520, 2, (x, y) => (y > 30 ? PI / 2 : 0.2), 'rgba(50,36,24,0.24)', 1881, 0.26, 0.35);
    furFlow(ctx, body, 340, 2, (x, y) => (y > 30 ? PI / 2 : 0.2), 'rgba(250,238,214,0.24)', 1882, 0.26, 0.35);
    volume(ctx, body, { dark: 0.14, wide: 3.6, light: 0.07 });
    shape(ctx, body, null, edge, 0.55);
    // 足（ゴムの ような くろい うら。ゆびは みじかく まるい: 前 4本・うしろ 3本）
    for (const [x0, n] of [[-29, 4], [21.4, 3]]) for (let i = 0; i < n; i++) stroke(ctx, [[x0 + i * 2.4, 41], [x0 + i * 2.4 - 0.4, 43.6]], 'rgba(30,20,14,0.7)', 0.45);
    shape(ctx, ell(-33.6, -5.4, 2.2, 2.4, 12), 'rgba(90,66,52,0.7)', null); // みみの うちがわ
    // はな・口（とじて まっすぐ）・おだやかな 目・長い ひげ
    shape(ctx, ell(-61, 10.4, 1.6, 1.4, 10), '#2a1c16', null);
    stroke(ctx, [[-60, 14.6], [-56, 15], [-52, 14.4]], 'rgba(40,26,18,0.7)', 0.45);
    mEye(ctx, -46, 3, 2.2, { iris: '#22140a', pupil: 'round', pr: 0.62, lid: 'rgba(30,20,12,0.85)' });
    disc(ctx, -46.7, 2.3, 0.6, 'rgba(255,255,255,0.85)');
    for (const [dx, dy] of [[-10, -3], [-11, 1], [-9, 5]]) stroke(ctx, [[-56, 12.4], [-56 + dx * 0.5, 12.4 + dy * 0.6], [-56 + dx, 12.4 + dy]], 'rgba(40,30,22,0.6)', 0.28);
  },
};

// ========== マーラ（真横・左むき・あるく） ==========
// もとに した 種類: カピバラ（animal7.js。同じ テンジクネズミ科）の あたまの 形に、animal15.js の ふしの ある ほそ長い あし。
// 資料: 頭胴長 50〜75センチ、しっぽ 4〜5センチ。シカの ように 長く ほそい あし（うしろあしの ほうが 長い）、ウサギの ような 大きな みみ、
// 四角い 口先と 大きな 目。せなかは はいいろがかった ちゃ、わき・あごは オレンジ、おなかは 白、おしりに 白い おび（その 上は くろっぽい）
// → この 絵: 頭胴長 84、かたの 高さ 56、あし 32
const MARA = (() => {
  const RF = [3.6, 2.1, 1.5, 1.8, 1.9];
  const RH = [5.4, 2.3, 1.6, 1.9, 2];
  const sm = (R) => R.map((v) => v * 0.92);
  const nearF = fore([-18, 12], -21, RF, { kx: -0.4, pl: 3 });
  const farF = fore([-11, 12], -8, sm(RF), { kx: 0.3, pl: 3 });
  const nearH = hind([30, 8], [40, 26], 38, RH, { pl: 3 });
  const farH = hind([22, 8], [28, 26.4], 24, sm(RH), { pl: 3 });
  // どう: かたより こしが 高い（うしろあしが 長い）。おなかは こしへ 上がる
  const torso = roundPoly([[-18, -10], [-6, -13], [8, -15], [22, -16.6], [33, -15], [40, -9], [43, 0], [41, 9], [34, 14], [22, 14.6], [8, 15], [-6, 15.6], [-17, 14.6], [-24, 9], [-26.6, 0], [-24, -7]], 1);
  return {
    nearF, farF, nearH, farH, torso,
    body: [
      { p: torso },
      { e: [-17, 3, 8.6, 12, 0.2], k: 6 },
      { e: [31, 0, 11, 14, -0.25], k: 6 },
      // みじかい くび（上へ）
      { p: [[-12, -11], [-18, -17], [-23, -23], [-30, -24], [-33, -17], [-31, -8], [-26, 2], [-17, -2]], k: 6 },
      // あたま（カピバラの ような 四角い 口先。目は 大きく 高い）
      { p: [[-22, -27], [-28, -30], [-35, -29.4], [-41, -27], [-46, -24], [-48.6, -20.6], [-48.6, -16], [-46, -13.4], [-40, -13], [-33, -13.6], [-27, -15], [-23, -20]], k: 3 },
      ...legParts([-18, 5, 7], nearF), toe(nearF, 2.6, 1.9),
      ...legParts([30, 2, 10], nearH, 2.4, true), toe(nearH, 3, 2),
    ],
    far: [...legParts([-11, 5, 6.4], farF), toe(farF, 2.4, 1.8), ...legParts([22, 2, 9.4], farH, 2.4, true), toe(farH, 2.8, 1.9)],
  };
})();
const mara = {
  group: 'rodent', level: 3, similar: ['capybara', 'rabbit', 'muntjac'],
  box: [-52, -44, 46, 47],
  draw(ctx) {
    const edge = '#3a2c20';
    leafEar(ctx, -22, -28, -1.4, 13, 6.4, '#6a5a4a', null, edge, 0.4);
    const { body } = quad(ctx, MARA, {
      edge, shadow: [-30, 46],
      farStops: ['#8a6a48', '#a88456', '#c8a878'], farY0: 6,
      fill: lgrad(ctx, -10, -30, 10, 44, ['#9a8c7c', '#8c7e6e', '#a08a6c', '#c89858']),
      hoofs: { near: [[MARA.nearF, 2.6, 1.9], [MARA.nearH, 3, 2]], far: [[MARA.farF, 2.4, 1.8], [MARA.farH, 2.8, 1.9]], h: 2.6, color: ['#2a2018', '#0e0a08'], split: true },
      behind: () => shape(ctx, [[41, -6], [44, -5], [44.6, -1.6], [42.6, 0]], '#e8dcc8', edge, 0.4),
      pattern: () => {
        // わき・あしの 上・ほお・あごは オレンジ、おなかは 白
        ctx.fillStyle = vgrad(ctx, -6, 6, ['rgba(214,140,64,0)', 'rgba(214,140,64,0.75)', 'rgba(214,140,64,0.75)']);
        ctx.fillRect(-120, -6, 240, 52);
        bellyGlow(ctx, 6, 15, 26, 5.6, '252,248,240', 0.97);
        bellyGlow(ctx, -40, -14, 9, 5, '226,150,76', 0.8);
        bellyGlow(ctx, -30, -6, 6, 6, '252,248,240', 0.7);
        // おしりの 白い おび（しりの うしろ〜ももの 上へ まわる）と その 上の くろっぽい 毛
        ctx.fillStyle = rgrad(ctx, 34, -12, 12, ['rgba(40,34,30,0.6)', 'rgba(40,34,30,0)']);
        ctx.fillRect(20, -26, 30, 28);
        stroke(ctx, [[41.6, 9], [41, 1], [37, -5], [30, -7]], 'rgba(252,250,244,0.97)', 3.4);
        bulge(ctx, -16, -2, 9, 'rgba(255,244,224,0.16)');
        legShade(ctx, [MARA.nearF.slice(2), MARA.nearH.slice(2)], 'rgba(70,44,20,0.2)', 'rgba(255,244,224,0.2)');
      },
      furs: [
        { n: 420, len: 1.6, dir: (x, y) => (y > 12 ? PI / 2 : 0.2), color: 'rgba(40,30,22,0.2)', seed: 1891, w: 0.22 },
        { n: 300, len: 1.6, dir: (x, y) => (y > 12 ? PI / 2 : 0.2), color: 'rgba(250,240,220,0.22)', seed: 1892, w: 0.22 },
      ],
      vol: { dark: 0.13, wide: 3.2, light: 0.07 },
    });
    // 大きな みみ（ウサギの ように 立つ。先は まるい）
    leafEar(ctx, -25, -27.6, -1.36, 14, 7, '#8c7c6a', 'rgba(232,200,186,0.85)', edge);
    // はな・口（とじて まっすぐ）・大きな くろい 目（まつげ）・ひげ
    shape(ctx, ell(-48, -20.4, 1.3, 1.6, 10), '#2a1c16', null);
    stroke(ctx, [[-48.2, -15.4], [-44.6, -14.6], [-41, -15]], 'rgba(40,26,18,0.7)', 0.45);
    mEye(ctx, -34, -22.6, 2.6, { iris: '#1c1008', pupil: 'round', pr: 0.66, lid: 'rgba(30,20,12,0.85)' });
    disc(ctx, -34.8, -23.4, 0.7, 'rgba(255,255,255,0.9)');
    for (const [dx, dy] of [[-8, -2], [-9, 1.6], [-7, 4.6]]) stroke(ctx, [[-45, -17], [-45 + dx * 0.5, -17 + dy * 0.6], [-45 + dx, -17 + dy]], 'rgba(40,30,22,0.55)', 0.26);
  },
};

export const SPECIES = {
  alpaca,
  kudu,
  bongo,
  springbok,
  pronghorn,
  grevyZebra,
  peccary,
  lowlandTapir,
  hyrax,
  mara,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  alpaca: [[8, -12], [-20, -59], [-16, -62], [-20, -32]],
  kudu: [[-38, -84], [10, -20], [-46, -24], [-60, -48]],
  springbok: [[6, -5], [-49, -37], [-36, -70], [42, -8]],
  pronghorn: [[-44, -60], [-36, -24], [41, -12], [-42.6, -34.6]],
  grevyZebra: [[10, -26], [12, -8], [-39, -73], [36, -39]],
  peccary: [[-27, 4], [8, 6], [43, 4], [-62, 19]],
  lowlandTapir: [[10, -2], [-31, -25], [-75, 10], [-47, -28]],
  hyrax: [[14, 14], [42, 14], [-33.6, -6], [8, -3.8]],
  mara: [[-20, 30], [-24, -38], [36, -4], [-44, -20]],
  bongo: [[8, -14], [-38, -66], [-56, -31], [-40, -44]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
