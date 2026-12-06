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

export const SPECIES = {
  alpaca,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  alpaca: [[8, -12], [-20, -59], [-16, -62], [-20, -32]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
