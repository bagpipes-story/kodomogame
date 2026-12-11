// catalog/dino6.js — きょうりゅうの ずかん画 その5（v0.30.0）: よく 知られた きょうりゅう 10種
// （りゅうきゃくるい 2・プラテオサウルス・はねの ある じゅうきゃくるい 5・ケラトサウルス・エドモントサウルス）。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が dino.js〜dino7.js を 1つに まとめる。
// どの 種類も、近い なかまの 組み方（ディプロドクス＝dino5.js、ティラノサウルス＝dino2.js、ヴェロキラプトル＝dino3.js、
// パラサウロロフス＝dino4.js）から はじめ、体の 比率と すがたは 種類ごとに 決める（かげだけで 見分けられる ように）。
// ほかの ファイルの 中だけの 部品は ここへ うつした（どこから うつしたかを それぞれに 書いた）

import {
  PI, ell, shape, stroke, disc, within, vgrad, hgrad, lgrad, rgrad, seeded, bbox, resample, volume, blob, chain, limb, trace,
} from '../draw.js';
import { G, groundShadow, baseFill, bulge, openEdge, ikLeg, claw, pebbles, dinoEye, theroToes, theroClaws } from './dino.js';
import { feather } from './bird.js';

// ====================== 4本あしの 部品（dino5.js から うつした） ======================

// 足の うらを たいらに する（blob の けずる 部品）。dino5.js の FLAT
const FLAT = { p: [[-140, G], [140, G], [140, 80], [-140, 80]], cut: true, k: 0.6 };
// まるい 足（ゾウの ような 足）。dino5.js の padFoot
const padFoot = (J, rx, ry, dx = -0.6) => ({ e: [J[J.length - 1][0] + dx, G - ry, rx, ry], k: 2.4 });

// むこうがわの あし（blob(…, { all: true }) の 形）を こい 色で ぬり、うしろがわ（右）に かげ。dino5.js の farFill
function farFill(ctx, shapes, stops, edge, y0 = -20) {
  for (const s of shapes) {
    shape(ctx, s, vgrad(ctx, y0, G, stops), edge, 0.5);
    within(ctx, s, () => stroke(ctx, s.map(([x, y]) => [x + 2, y]), 'rgba(20,16,10,0.2)', 3));
  }
}

// 足の 前の まるい つめ。dino5.js の nails
function nails(ctx, J, n, w, fill = '#4a4434', dx = -0.6) {
  const [x] = J[J.length - 1];
  const x0 = x + dx - (n * w) / 2 - w * 0.9;
  for (let k = 0; k < n; k++) {
    const nx = x0 + k * w * 0.95;
    shape(ctx, [[nx, G], [nx + w * 0.08, G - w * 0.62], [nx + w * 0.5, G - w * 0.86], [nx + w * 0.9, G - w * 0.62], [nx + w, G]], fill, 'rgba(26,22,14,0.7)', 0.4);
  }
}

// 関節の しわ（ひじ・ひざ・足くび）。dino5.js の folds
function folds(ctx, joints, col = 'rgba(36,32,20,0.32)') {
  for (const [x, y, r] of joints) {
    stroke(ctx, [[x - r * 0.8, y - 1.8], [x, y - 0.8], [x + r * 0.8, y - 2]], col, 0.5);
    stroke(ctx, [[x - r * 0.6, y + 0.6], [x + 0.2, y + 1.4], [x + r * 0.6, y + 0.4]], col, 0.4);
  }
}

// せなかの ふぞろいな まだら（よこに ながい だえん）。dino5.js の blotches
function quadBlotches(ctx, seed, n, x0, x1, yAt, spread, color, size = 1) {
  const r = seeded(seed);
  for (let k = 0; k < n; k++) {
    const x = x0 + r() * (x1 - x0);
    const y = yAt(x) + r() * spread;
    shape(ctx, ell(x, y, (2 + r() * 3.4) * size, (1 + r() * 1.3) * size, 10, (r() - 0.5) * 0.6), color, null);
  }
}

// 4本あしの からだを ぬる（むこうがわの あし → 手前の からだ → おなかの うすい 色・まだら・まるみ → うろこ → まるみの かげ → ふち）。dino5.js の paintQuad
function paintQuad(ctx, Q, o, inside = null) {
  farFill(ctx, blob(Q.far, { all: true }), o.far, o.edge);
  if (o.behind) o.behind();
  const body = blob(Q.body);
  baseFill(ctx, body, o.skin);
  within(ctx, body, () => {
    const [y0, y1, rgb] = o.belly;
    ctx.fillStyle = vgrad(ctx, y0, y1, [`rgba(${rgb},0)`, `rgba(${rgb},0.5)`, `rgba(${rgb},0)`]);
    ctx.fillRect(-140, y0, 280, y1 - y0);
    if (o.blot) quadBlotches(ctx, ...o.blot);
    for (const [x, y, r] of o.lights) bulge(ctx, x, y, r, 'rgba(255,252,236,0.18)');
    if (o.dark) {
      const [x, y, r] = o.dark;
      ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(30,26,16,0.22)', 'rgba(30,26,16,0)']);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    folds(ctx, [Q.nearF[2], Q.nearF[3], Q.nearH[2], Q.nearH[3]]);
    if (inside) inside(body);
  });
  pebbles(ctx, body, o.seed, { dens: o.dens ?? 50, r: o.pr ?? 0.7 });
  volume(ctx, body, { dark: 0.15, wide: 3.6, light: 0.08 });
  shape(ctx, body, null, o.edge, 0.6);
  return body;
}

// りゅうきゃくるいの 足の つめ: まえあしは おやゆびの つめ 1つ（前がわ）、うしろあしは 3つ。dino5.js の sauroNails
function sauroNails(ctx, Q, s = 1) {
  for (const [J, f] of [[Q.farF, '#3e3a2c'], [Q.nearF, '#4a4434']]) {
    const [x] = J[3];
    shape(ctx, [[x - 3.8 * s, G - 0.8 * s], [x - 4.8 * s, G - 2 * s], [x - 4.2 * s, G - 3.1 * s], [x - 2.8 * s, G - 2.6 * s], [x - 2.6 * s, G - 1 * s]], f, 'rgba(26,22,14,0.7)', 0.35);
  }
  nails(ctx, Q.nearH, 3, 1.7 * s);
  nails(ctx, Q.farH, 2, 1.6 * s, '#3e3a2c');
}

// くびの ぬり（りゅうきゃくるい）: 下がわ（のど）の うすい 色・上の ふちの 光・よこの しわ。dino5.js の neckShade（線の はしを ぼかした）
function neckShade(ctx, N, belly = '214,214,186', k = 0.72) {
  const side = (f) => N.map(([x, y, r], i) => {
    const [ax, ay] = N[Math.max(0, i - 1)];
    const [bx, by] = N[Math.min(N.length - 1, i + 1)];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    let nx = -(by - ay) / l;
    let ny = (bx - ax) / l;
    if (ny < 0) { nx = -nx; ny = -ny; }
    return [x + nx * r * f, y + ny * r * f];
  });
  // （線の 両はしは すきとおらせる。はしが まるく のこると、くびに はった ぼうに 見えた ため。この ファイルで かえた ところ）
  const fade = (pts, rgb, a) => {
    const [p0, p1] = [pts[0], pts[pts.length - 1]];
    return lgrad(ctx, p0[0], p0[1], p1[0], p1[1], [`rgba(${rgb},0)`, `rgba(${rgb},${a})`, `rgba(${rgb},${a})`, `rgba(${rgb},0)`]);
  };
  const lo = side(k);
  const hi = side(-0.62);
  stroke(ctx, lo, fade(lo, belly, 0.4), 2.2);
  stroke(ctx, hi, fade(hi, '255,255,236', 0.1), 1.2);
  for (let i = 1; i < N.length - 1; i++) {
    const [x, y, r] = N[i];
    stroke(ctx, [[x - r * 0.5, y + r * 0.2], [x + r * 0.2, y + r * 0.55], [x + r * 0.7, y + r * 0.2]], 'rgba(40,40,30,0.22)', 0.45);
  }
}

// 点の 列（x の じゅん）が その x で とる y（せなかの 線・くちびるの 線 など）。dino2.js の lineY
const lineY = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) if (x <= pts[i + 1][0]) return pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * (x - pts[i][0])) / (pts[i + 1][0] - pts[i][0] || 1);
  return pts[pts.length - 1][1];
};

// からだの りんかくの 上の ふち（x の ところで いちばん 上の y）。いた・とげ・ひだを せなかの ふちに のせる ため。dino5.js の topAt
function topAt(pts, x) {
  let y = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    if ((x0 - x) * (x1 - x) > 0 || x0 === x1) continue;
    const yy = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    if (yy < y) y = yy;
  }
  return y === Infinity ? 0 : y;
}

// ふぞろいな たての こい おび（せなかから わきへ。はば・間かく・長さを ばらばらに）。back = せなかの 線 [[x, y], …]。dino2.js の bands を すこし かえた
function bands(ctx, seed, back, x0, x1, [dmin, dmax], color, { gap = [7, 16], w = [2.2, 6.2], lean = [0.8, 2.4] } = {}) {
  const rb = seeded(seed);
  let x = x0;
  while (x < x1) {
    const ww = w[0] + rb() * (w[1] - w[0]);
    const by = lineY(back, x);
    const d = dmin + rb() * (dmax - dmin);
    const ln = lean[0] + rb() * (lean[1] - lean[0]);
    if (rb() < 0.25) {
      shape(ctx, [[x - ww * 0.5, by - 8], [x + ww * 0.5, by - 8], [x + ww * 0.4 + ln * 0.4, by + d * 0.45], [x - ww * 0.3 + ln * 0.3, by + d * 0.5]], color, null);
      shape(ctx, ell(x + ln * 0.8, by + d * 0.78, ww * 0.35, 1.4, 10, 0.3), color, null);
    } else {
      shape(ctx, [[x - ww * 0.5, by - 8], [x + ww * 0.5, by - 8], [x + ww * 0.3 + ln, by + d], [x - ww * 0.2 + ln * 0.7, by + d * 1.1]], color, null);
    }
    x += gap[0] + rb() * (gap[1] - gap[0]);
  }
}

// ====================== 2本あしの 部品（dino2.js から うつした） ======================

// 関節の 列 [[x, y, 半径], …] を なめらかな 曲線（Catmull-Rom）で こまかく する（この ファイルの 部品）。
// 関節が あらいと、つつの つなぎめごとに りんかくが だんだんに 角ばった（プラテオサウルスの くび）
function smoothJoints(J, per = 3) {
  const out = [];
  const P = (i) => J[Math.max(0, Math.min(J.length - 1, i))];
  for (let i = 0; i < J.length - 1; i++) {
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      const cr = (j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([cr(0), cr(1), cr(2)]);
    }
  }
  out.push(J[J.length - 1]);
  return out;
}

// ティラノサウルスと 同じ 組み方の からだ（blob の 部品）。head・torso・extra = 部品、neck・tail = 関節の 列 [x, y, 半径]、
// leg = { hip, lens, radii, foot, shin }（手前の うしろあし）、far = { hip, radii, foot, shin }（むこうの うしろあし。ほねの 長さは 同じ）、
// thigh = ももの だえん、toe = 前の ゆびの 長さ、arm = 手前の うでの 関節（かたから。からだと とけあう）。dino2.js の theropod
function theropod({ head, neck, torso, tail, leg, far, thigh, toe, arm = null, extra = [], neckK = 5 }) {
  const nearH = ikLeg(leg.hip, leg.lens, leg.radii, leg.foot, leg.shin, -1);
  const farH = ikLeg(far.hip, leg.lens, far.radii, far.foot, far.shin, -1);
  const s = leg.radii[0] / 6.6;
  return {
    nearH, farH, toe, arm,
    body: [
      ...head,
      ...chain(neck, neckK),
      ...torso,
      { c: [...tail[0], ...tail[1]], k: 7 },
      ...chain(tail.slice(1), 0.8),
      ...extra,
      ...(arm ? chain(arm, 1.4) : []),
      thigh,
      ...chain(nearH, 3),
      { e: [nearH[1][0] + 2.6 * s, nearH[1][1] + 5.6 * s, 5.2 * s, 8.4 * s, -0.35], k: 3 }, // ふくらはぎ
      ...theroToes(nearH, toe),
    ],
    far: [...chain(farH, 2.6), ...theroToes(farH, toe * 0.93)],
  };
}

// むこうがわの うしろあし（こい 色）と その つめ。dino2.js の farLegs
function farLegs(ctx, D, stops, edge, size = 1) {
  for (const lg of blob(D.far, { all: true })) shape(ctx, lg, vgrad(ctx, -12, 40, stops), edge, 0.5);
  theroClaws(ctx, D.farH, D.toe * 0.93, { size });
}

// むこうがわの うで（関節の 列。こい 色）と つめ。nails = [[x, y, 角度, 長さ, はば], …]。dino2.js の farArm
function farArm(ctx, J, fill, edge, nailList = [], nail = '#2e2418') {
  shape(ctx, blob(chain(J, 1.2)), fill, edge, 0.4);
  for (const [x, y, a, l, w] of nailList) claw(ctx, [x, y], a, l, w, nail, 'rgba(20,14,8,0.7)', -0.3);
}

// うすい 色・こい 色の やわらかい だえん（おなか・のど・しっぽの 下・ほ など）。まんなかは 同じ こさで、ふちへ むけて どの むきにも ぼかす
// （この ファイルの 部品）。たての グラデーションを 四角に ぬる やりかた（dino2.js の lightBand）だと、四角の 左右の はしが
// からだの 上に たての まっすぐな さかいめ として 見えた ため、だえんの まるい グラデーションに かえた（ctx.scale で つぶす。rotate は 使わない）。
// alphas = まんなか → ふち の こさ（ふちは 0 に する）
function softOval(ctx, cx, cy, rx, ry, rgb, alphas) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, alphas.map((a) => `rgba(${rgb},${a})`));
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// うしろあしの まるみ（ももの うしろの かげ・すねの 光）と、うでの かげ。dino2.js の legShade
function legShade(ctx, D, rgb = '40,30,18') {
  const [h, k] = D.nearH;
  stroke(ctx, [[h[0] + h[2] * 1.1, h[1] - 2], [h[0] + h[2] * 1.2, k[1] - 4], [k[0] + k[2] * 1.4, k[1] + 3]], `rgba(${rgb},0.24)`, 3.6);
  stroke(ctx, D.nearH.slice(1).map(([x, y, r]) => [x - r * 0.4, y]), 'rgba(255,246,222,0.2)', 1.4);
  if (D.arm) {
    stroke(ctx, D.arm.map(([x, y, r]) => [x + r * 0.85, y]), `rgba(${rgb},0.3)`, 1.2);
    stroke(ctx, D.arm.map(([x, y, r]) => [x - r * 0.4, y - r * 0.2]), 'rgba(255,246,222,0.22)', 0.9);
  }
}

// うで 1本（かた S → ひじ E → 手くび W → ゆび）。上うでは 太く、前うでは 細い。ゆびの 先に かぎづめ。
// dino2.js の trexArm を もとに した（ゆびの 数を 自由に: tips = ゆびの 先の 点の 列）。からだの あとに 描いて、ひじから 先と ゆびを むねの 線より 下に 出す
// （からだの 中に うめると 白い 背景に 出ず、うでが ない ように 見えた ため）
// soft = うでの 色の すきとおった 版（'rgba(…,0)'）。わたすと 上うでの かたの ほうを むねの 色に とけこませ、ふちの 線も ひじに 近い 半分だけに する
// （上うでの 上の はしに ふちの 線が あると、むねに はりつけた ぼうに 見えた ため）
function stubArm(ctx, S, E, W, tips, { fill, edge, nail, wU = [2.3, 1.75], wF = [1.55, 1.15], wD = [0.75, 0.55], clawLen = 1.9, soft = null }) {
  const seg = (a, b, wa, wb) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l;
    const ny = (b[0] - a[0]) / l;
    return [[a[0] + nx * wa, a[1] + ny * wa], [b[0] + nx * wb, b[1] + ny * wb], [b[0] - nx * wb, b[1] - ny * wb], [a[0] - nx * wa, a[1] - ny * wa]];
  };
  for (const b of tips) shape(ctx, seg(W, b, wD[0], wD[1]), fill, edge, 0.4);
  if (!soft) shape(ctx, seg(E, W, wF[0], wF[1]), fill, edge, 0.45);
  if (soft) {
    // 上うでと 前うでを 1つの りんかくに（blob）。かたの ほうは すきとおらせ、ふちの 線は かたから はなれた ところ（ひじ・前うで）だけ。dino3.js の armWing と 同じ やりかた
    const arm = blob(chain([[S[0], S[1], wU[0]], [E[0], E[1], wU[1]], [W[0], W[1], wF[1]]], 1.2));
    shape(ctx, arm, lgrad(ctx, S[0], S[1], S[0] + (E[0] - S[0]) * 0.8, S[1] + (E[1] - S[1]) * 0.8, [soft, fill, fill]), null);
    const lim = Math.hypot(E[0] - S[0], E[1] - S[1]) * 0.42;
    const keep = arm.map(([x, y]) => Math.hypot(x - S[0], y - S[1]) > lim);
    let best = [];
    let cur = [];
    const start = keep.indexOf(false);
    for (let k = 0; k < arm.length; k++) {
      const i = (start + 1 + k) % arm.length;
      if (keep[i]) cur.push(arm[i]);
      else {
        if (cur.length > best.length) best = cur;
        cur = [];
      }
    }
    if (cur.length > best.length) best = cur;
    if (best.length > 2) stroke(ctx, best, edge, 0.45);
    for (const b of tips) claw(ctx, b, Math.atan2(b[1] - W[1], b[0] - W[0]), clawLen, wD[1] * 1.45, nail, 'rgba(20,14,8,0.75)', -0.35);
    return;
  }
  shape(ctx, seg(S, E, wU[0], wU[1]), fill, edge, 0.45);
  disc(ctx, E[0], E[1], wU[1], fill); // ひじの まるみ（つなぎめの 線を けす）
  disc(ctx, W[0], W[1], wF[1] * 1.05, fill);
  for (const b of tips) claw(ctx, b, Math.atan2(b[1] - W[1], b[0] - W[0]), clawLen, wD[1] * 1.45, nail, 'rgba(20,14,8,0.75)', -0.35);
}

// 口（とじる。くちびるの 下から 歯の 先が すこし 見える）。lip = くちびるの 線（口先 → 口の かど）、n = 歯の 数、h = 歯の 長さ。dino2.js の lipTeeth
function lipTeeth(ctx, lip, n, h, seed, { line = '#2a2014', tooth = '#f2ead4' } = {}) {
  const rt = seeded(seed);
  const x0 = lip[0][0] + 0.8;
  const x1 = lip[lip.length - 1][0] - 2.6;
  for (let k = 0; k < n; k++) {
    const tx = x0 + ((x1 - x0) * k) / Math.max(1, n - 1) + rt() * 0.3;
    const y = lineY(lip, tx);
    const hh = h * (1 - (k / n) * 0.45);
    shape(ctx, [[tx - hh * 0.5, y - 0.1], [tx + 0.12, y + hh, 1], [tx + hh * 0.55, y]], tooth, 'rgba(60,48,30,0.6)', 0.2);
  }
  stroke(ctx, lip, line, 0.7);
}

// ====================== はねの ある 2本あしの 部品（dino3.js から うつした） ======================

// 羽の コート: 形 pts の 中に、flow(x, y)（ラジアン）の むきに ながれる みじかい すじを 1つの パスに まとめて ひく。dino3.js の plumage
function plumage(ctx, pts, flow, seed, { n = 160, len = 4, w = 0.45, color = 'rgba(40,24,12,0.35)', curl = 0.2 } = {}) {
  const r = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  within(ctx, pts, () => {
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const x = x0 + r() * (x1 - x0);
      const y = y0 + r() * (y1 - y0);
      const l = len * (0.6 + r() * 0.8);
      const a = flow(x, y) + (r() - 0.5) * 0.35;
      const mx = x + Math.cos(a) * l * 0.5;
      const my = y + Math.sin(a) * l * 0.5;
      const a2 = a + curl * (r() < 0.5 ? 1 : 0.4);
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(mx, my, mx, my, mx + Math.cos(a2) * l * 0.5, my + Math.sin(a2) * l * 0.5);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  });
}

// ふさふさの ふち: 線 line（りんかくの 一部）に そって、外へ はみ出す 羽の ふさを ならべる。dir = ふさの むき（ラジアン か (x, y) => 角度）。
// つけねは からだの 中に しずめ、まんなかに こい すじを 1本（はりつけた 板に 見せない）。dino3.js の tufts
function featherTufts(ctx, line, step, len, dir, fill, edge, seed, { w = 0.75 } = {}) {
  const r = seeded(seed);
  let L = 0;
  for (let i = 1; i < line.length; i++) L += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  const pts = resample(line, Math.max(2, Math.round(L / step)));
  const f = typeof dir === 'function' ? dir : () => dir;
  for (const [x0, y0] of pts) {
    const x = x0 + (r() - 0.5) * step * 0.5;
    const y = y0 + (r() - 0.5) * step * 0.3;
    const a = f(x, y) + (r() - 0.5) * 0.5;
    const l = len * (0.5 + r() * 0.9);
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const bend = (r() - 0.5) * l * 0.35;
    const B = feather(ctx, [x - c * l * 0.55, y - sn * l * 0.55], [x + c * l, y + sn * l], step * w * (0.8 + r() * 0.4), typeof fill === 'function' ? fill(x, y) : fill, null, { tip: 0.1, base: 1, bend });
    if (edge) stroke(ctx, [B.f.at(B.f.L * 0.45, bend * 0.8), B.f.at(B.f.L * 0.97, 0)], edge, 0.3);
  }
}

// ふわふわの 毛の ふち（この ファイルの 部品）: 線 line に そって、ほそく みじかい 毛を たくさん 外へ 出す（つけねは からだの 中に inset だけ しずめる）。
// 色ごとに 1つの パスに まとめて ひく（はやい）。featherTufts の 羽の ふさは この 大きさでは ほのおや 木の 葉に 見えた ので、
// シノサウロプテリクスの ような 毛の ような はねの ふちは こちらで 描く。dir = 毛の むき（ラジアン か (x, y) => 角度）、colorAt = (x, y) => 色
function fuzzFringe(ctx, line, dir, len, colorAt, seed, { step = 0.45, w = 0.38, inset = 0.7, curl = 0.25 } = {}) {
  const r = seeded(seed);
  let L = 0;
  for (let i = 1; i < line.length; i++) L += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  const pts = resample(line, Math.max(2, Math.round(L / step)));
  const f = typeof dir === 'function' ? dir : () => dir;
  const groups = new Map();
  for (const [x0, y0] of pts) {
    const x = x0 + (r() - 0.5) * step;
    const y = y0 + (r() - 0.5) * step * 0.6;
    const a = f(x, y) + (r() - 0.5) * 0.6;
    const l = len * (0.55 + r() * 0.75);
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const b = (r() - 0.5) * curl * l;
    const col = colorAt(x, y);
    if (!groups.has(col)) groups.set(col, []);
    groups.get(col).push([x - c * inset, y - sn * inset, x + c * l * 0.5 - sn * b, y + sn * l * 0.5 + c * b, x + c * l, y + sn * l]);
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = w;
  for (const [col, list] of groups) {
    ctx.beginPath();
    for (const [ax, ay, mx, my, bx, by] of list) {
      ctx.moveTo(ax, ay);
      ctx.bezierCurveTo(mx, my, mx, my, bx, by);
    }
    ctx.strokeStyle = col;
    ctx.stroke();
  }
}

// しっぽの 羽（しっぽの 先の ほうの 上と 下に ならび、うしろへ ひらく）。spine = しっぽの 芯（つけね → 先）、t0 = 羽の はじまり（0〜1）。dino3.js の tailFrond
function tailFrond(ctx, spine, t0, n, len, spread, w, fill, edge, { fringe = null, bands: bnd = null, tipLen = null, grow = 0.45 } = {}) {
  const c = resample(spine, 48);
  const at = (t) => {
    const i = Math.min(c.length - 2, Math.floor(t * (c.length - 1)));
    const a = c[i];
    const b = c[i + 1];
    return [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  for (const side of [1, -1]) {
    for (let k = 0; k < n; k++) {
      const t = t0 + ((1 - t0) * k) / n;
      const [x, y, a] = at(t);
      const l = len * (1 - grow + grow * (k / (n - 1)));
      const ang = a + side * spread * (1 - 0.5 * (k / (n - 1)));
      feather(ctx, [x, y], [x + Math.cos(ang) * l, y + Math.sin(ang) * l], w, typeof fill === 'function' ? fill(k, side) : fill, edge, { tip: 0.5, fringe, fringeW: 0.3, bands: bnd, base: 0.8 });
    }
  }
  const [x, y, a] = at(0.995);
  const L = tipLen ?? len;
  for (const d of [-0.12, 0.12, 0]) feather(ctx, [x, y], [x + Math.cos(a + d) * L, y + Math.sin(a + d) * L], w, typeof fill === 'function' ? fill(n, 0) : fill, edge, { tip: 0.5, fringe, fringeW: 0.3, bands: bnd, base: 0.8 });
}

// デイノニクス・トロオドンの 第2指の かぎづめ（この ファイルの 部品）: 足の うらの ふくらみから 上へ みじかく もちあげた ゆびの 先に、円の 弧の
// かぎづめ（つけねは うしろ・太く → 上 → 前で 下へ まがって 先が ほそく とがる）。弧の 半径 R。先は 第3指の なかほど〜先より うしろの 上に くる。
// （sickle の まっすぐな つめを 大きく すると、ゆびの 先より 前へ つき出して くろい つのや スケートの 刃に 見えた）
function sickleHook(ctx, J, R, fill, nail, edge) {
  const [x, y, r] = J[J.length - 1];
  const p0 = [x - r * 0.3, y - r * 0.2];
  const p1 = [x - r * 0.6, y - r * 1.5];
  limb(ctx, p0, p1, r * 1.0, r * 0.72, fill, edge, 0.35);
  disc(ctx, p1[0], p1[1], r * 0.72, fill);
  const a0 = -0.2;
  const a1 = -PI * 0.9;
  const C = [p1[0] - R * Math.cos(a0), p1[1] - R * Math.sin(a0)];
  const out = [];
  const inn = [];
  const hi = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const a = a0 + (a1 - a0) * t;
    const w = r * 0.62 * (1 - t) ** 0.85 + 0.06;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    out.push([C[0] + (R + w) * c, C[1] + (R + w) * sn]);
    inn.push([C[0] + (R - w) * c, C[1] + (R - w) * sn]);
    if (t > 0.08 && t < 0.62) hi.push([C[0] + (R + w * 0.35) * c, C[1] + (R + w * 0.35) * sn]);
  }
  shape(ctx, [...out, ...inn.reverse()], nail, 'rgba(20,14,8,0.8)', 0.35);
  stroke(ctx, hi, 'rgba(255,250,236,0.32)', r * 0.16);
}

// ひざから 下（中足・ゆび）の うろこの はだ（とりの あしと 同じ）。からだの 中で y0 より 下を ぬり、よこの すじを 入れる。dino3.js の scalyShins
function scalyShins(ctx, body, legs, y0, fill, line) {
  within(ctx, body, () => {
    ctx.fillStyle = vgrad(ctx, y0 - 2, y0 + 3, ['rgba(0,0,0,0)', fill]);
    for (const J of legs) {
      const xs = J.map((p) => p[0]);
      const x0 = Math.min(...xs) - 12;
      const x1 = Math.max(...xs) + 6;
      ctx.fillRect(x0, y0 - 2, x1 - x0, G - y0 + 4);
      const [kx, ky] = J[J.length - 2];
      const [fx, fy] = J[J.length - 1];
      for (let k = 1; k < 7; k++) {
        const t = k / 7;
        const x = kx + (fx - kx) * t;
        const y = ky + (fy - ky) * t;
        if (y > y0) stroke(ctx, [[x - 2.4, y - 0.3], [x, y + 0.3], [x + 2.4, y - 0.2]], line, 0.3);
      }
    }
  });
}

// はねの ある 2本あしの きょうりゅうを 描く じゅん（dino3.js の drawBiped）:
// あしもとの かげ → むこうの あし → behind → 手前の からだ → paint → 羽の コート → ひざから 下の うろこ → after → まるみ → ふち → front
function drawBiped(ctx, o) {
  if (o.shadow) groundShadow(ctx, o.shadow[0], o.shadow[1]);
  for (const lg of blob(o.far, { all: true })) shape(ctx, lg, vgrad(ctx, o.farGrad[0], G, o.farGrad[1]), o.edge, 0.45);
  if (o.farClaws) o.farClaws();
  if (o.behind) o.behind();
  const body = blob(o.body);
  baseFill(ctx, body, o.skin);
  if (o.paint) within(ctx, body, () => o.paint(body));
  if (o.flow) {
    plumage(ctx, body, o.flow, o.seed, { n: o.strands[0], len: o.strandLen, w: 0.42, color: o.dark });
    plumage(ctx, body, o.flow, o.seed + 1, { n: o.strands[1], len: o.strandLen * 0.9, w: 0.36, color: o.light });
  }
  if (o.scaly) scalyShins(ctx, body, o.scaly.legs, o.scaly.y0, o.scaly.fill, o.scaly.line);
  if (o.after) o.after(body);
  volume(ctx, body, { dark: 0.15, wide: o.wide ?? 3, light: 0.08 });
  shape(ctx, body, null, o.edge, 0.55);
  if (o.front) o.front(body);
  return body;
}

// たたんだ うで（この ファイルの 部品。dino3.js の armWing を もとに、かたの つなぎめが 出ない ように 作りなおした）。
// S = かた（からだの 中）、E = ひじ（うしろ下）、W = 手くび（前下。つばさの 前の かど）、F = 手の 先（ゆびの つけね）。
// じゅん: 羽（前腕と 手の うしろの ふちから うしろへ ねかせる。手の 先の 羽ほど 長い）→ うで（羽で おおわれた 太い つつ。
// かたの ほうは からだの 色に ぼかして ふちの 線を 出さない）→ おおい羽 → ゆび（2つの ふしで すこし まがり、先に かぎづめ）。
// o = { n, len: [手の 先, ひじ], ang: [手の 先, ひじ], w, fill, fringe, bands, edge, arm: [かたの 色, うでの 色], armEdge, armW: [かた, ひじ, 手くび],
//   coverts: { fill, fill2, tip, base, bend } | null, fingers: [[長さ, むき, 太さ], …], fingerFill（ゆびの 色。ないときは うでの 色）, nail, clawLen,
//   body（からだの りんかく。あれば かたの すきとおりは この 中だけ） }
function foldedArm(ctx, S, E, W, F, o) {
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const n = o.n ?? 9;
  const at = (t) => (t < 0.4 ? lerp(F, W, t / 0.4) : lerp(W, E, (t - 0.4) / 0.6)); // 0 = 手の 先、1 = ひじ
  // lenAt(t) = 羽の 長さを 自由に（ないときは 手の 先 → ひじ へ まっすぐ かわる）。jit = 長さと むきの ふぞろい（同じ 羽が ならぶと くしや ムカデの あしに 見えた）
  const rj = seeded((o.seed ?? 1) + 7);
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1);
    const b = at(t);
    const jl = o.jit ? 1 + (rj() - 0.5) * o.jit : 1;
    const ja = o.jit ? (rj() - 0.5) * o.jit * 0.5 : 0;
    const len = (o.lenAt ? o.lenAt(t) : o.len[0] + (o.len[1] - o.len[0]) * t) * jl;
    const ang = o.ang[0] + (o.ang[1] - o.ang[0]) * t + ja;
    feather(ctx, [b[0] - Math.cos(ang) * 1.6, b[1] - Math.sin(ang) * 1.6], [b[0] + Math.cos(ang) * len, b[1] + Math.sin(ang) * len], o.w, o.fill, o.edge, { tip: o.tip ?? 0.45, fringe: o.fringe, fringeW: 0.35, base: 0.85, bend: o.bend ?? -0.5, bands: o.bands ?? null, ew: o.ew ?? 0.3 });
  }
  // うで（かた → ひじ → 手くび → 手）を 1つの りんかくに。かたの ほうは からだの 色から うでの 色へ ぼかす
  const [w0, w1, w2] = o.armW;
  const arm = blob([...chain([[S[0], S[1], w0], [E[0], E[1], w1], [W[0], W[1], w2], [F[0], F[1], w2 * 0.8]], 1.6)]);
  const ag = lgrad(ctx, S[0], S[1], E[0] - (E[0] - S[0]) * 0.1, E[1] + (E[1] - S[1]) * 0.1, [o.arm[0], o.arm[1]]);
  // o.body（からだの りんかく）が あれば、すきとおらせるのは からだの 中だけ。外（わきの 下など 白い 背景の 上）は こい 色の まま
  // （すきとおった ぬりが 外に 出ると、かげの 絵で わきの 下に はいいろの くさびが 見えた）
  if (o.body) {
    within(ctx, o.body, () => shape(ctx, arm, ag, null));
    outside(ctx, o.body, bbox(arm), () => shape(ctx, arm, o.arm[1], null));
  } else shape(ctx, arm, ag, null);
  plumage(ctx, arm, (x, y) => Math.atan2(E[1] - S[1], E[0] - S[0]) * 0.5 + 0.7, o.seed ?? 1, { n: 40, len: 2.6, w: 0.35, color: 'rgba(0,0,0,0.3)' });
  // ふちの 線は ひじから 手まで（かたの つけねには 出さない）
  // （かたから ひじまでの 半分より 先の りんかくだけ。りんかくの 点の じゅんの まま、いちばん 長い ひとつづきを ひく）
  const lim = Math.hypot(E[0] - S[0], E[1] - S[1]) * 0.55;
  const keep = arm.map(([x, y]) => Math.hypot(x - S[0], y - S[1]) > lim);
  let best = [];
  let cur = [];
  const start = keep.indexOf(false);
  for (let k = 0; k < arm.length; k++) {
    const i = (start + 1 + k) % arm.length;
    if (keep[i]) cur.push(arm[i]);
    else {
      if (cur.length > best.length) best = cur;
      cur = [];
    }
  }
  if (cur.length > best.length) best = cur;
  if (best.length > 2) stroke(ctx, best, o.armEdge, 0.45);
  if (o.coverts) {
    for (let row = 0; row < 2; row++) {
      const m = 6;
      for (let i = m - 1; i >= 0; i--) {
        const t = 0.05 + (i / (m - 1)) * 0.85;
        const b = at(t);
        const ang = o.ang[0] + (o.ang[1] - o.ang[0]) * t;
        const len = (o.len[0] + (o.len[1] - o.len[0]) * t) * (row === 0 ? 0.42 : 0.24);
        feather(ctx, [b[0] - Math.cos(ang) * 1.2, b[1] - Math.sin(ang) * 1.2], [b[0] + Math.cos(ang) * len, b[1] + Math.sin(ang) * len], o.w * (row === 0 ? 0.9 : 0.8), row === 0 ? o.coverts.fill : o.coverts.fill2, o.edge, { tip: o.coverts.tip ?? 0.45, fringe: o.fringe, fringeW: 0.3, base: o.coverts.base ?? 0.9, bend: o.coverts.bend ?? 0 });
      }
    }
  }
  // ゆび（2つの ふし。先の ふしは 下へ すこし まがる）と かぎづめ
  for (const [len, ang, w] of o.fingers) {
    const m = [F[0] + Math.cos(ang) * len * 0.55, F[1] + Math.sin(ang) * len * 0.55];
    const a2 = ang + 0.22;
    const tip = [m[0] + Math.cos(a2) * len * 0.45, m[1] + Math.sin(a2) * len * 0.45];
    const fc = o.fingerFill ?? o.arm[1];
    limb(ctx, F, m, w * 1.25, w * 0.95, fc, o.armEdge, 0.35);
    limb(ctx, m, tip, w * 0.95, w * 0.75, fc, o.armEdge, 0.35);
    disc(ctx, m[0], m[1], w * 0.42, fc);
    if (o.blunt) bluntClaw(ctx, tip, a2 + 0.2, w * (o.clawLen ?? 2.4), w * 0.85, o.nail, 'rgba(10,8,6,0.8)');
    else claw(ctx, tip, a2 + 0.3, w * (o.clawLen ?? 2.4), w * 0.8, o.nail, 'rgba(10,8,6,0.8)', o.clawBend ?? -0.45);
  }
}

// 先の まるい つめ（デイノケイルスの 手の つめ・ひづめの ような つめ）。base から ang の むきへ len、w = つけねの はば。すこし 下へ まがる
function bluntClaw(ctx, base, ang, len, w, fill, edge) {
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const nx = -uy;
  const ny = ux;
  const b = -len * 0.12; // 下へ まがる 量（左むきの つめを 下へ）
  const P = (u, v) => [base[0] + ux * u + nx * v, base[1] + uy * u + ny * v];
  const pts = [P(-w * 0.3, -w / 2), P(len * 0.5, -w * 0.46 + b * 0.5), P(len * 0.86, -w * 0.36 + b), P(len, b * 1.1), P(len * 0.86, w * 0.3 + b), P(len * 0.5, w * 0.44 + b * 0.5), P(-w * 0.3, w / 2)];
  shape(ctx, pts, fill, edge, 0.35);
  stroke(ctx, [P(0, -w * 0.18), P(len * 0.6, -w * 0.14 + b * 0.6)], 'rgba(255,250,236,0.3)', w * 0.2);
}

// 形 pts の 外がわだけに 描く（この ファイルの 部品。within の 反対）。四角 area と pts を evenodd で くりぬいて clip する。
// うでや つばさの つけねを からだの 中だけ すきとおらせ、外（白い 背景の 上）では こい 色の まま に する ため
// （すきとおった ぬりが 背景に 出ると、はいいろの くさびに 見えた）。四角は moveTo/lineTo で 作る（rect は 使わない）。
// area = [x0, y0, x1, y1] は これから 描く ものの はこ（大きな 四角に すると、描いた はんいの しらべで はこから はみ出す あつかいに なった）
function outside(ctx, pts, area, fn) {
  const [x0, y0, x1, y1] = area;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 - 1, y0 - 1);
  ctx.lineTo(x1 + 1, y0 - 1);
  ctx.lineTo(x1 + 1, y1 + 1);
  ctx.lineTo(x0 - 1, y1 + 1);
  ctx.closePath();
  trace(ctx, pts, true);
  ctx.clip('evenodd');
  fn();
  ctx.restore();
}

// ====================== ひづめの 足の 部品（dino4.js から うつした） ======================

// 2本あしの ちょうばんるいの 足の ゆび（blob の 部品）: 前へ のびる 3本の ゆび（手前に 外がわの みじかい ゆび）。先は まるい ひづめ。dino4.js の hoofToes
function hoofToes(J, len, ground = G) {
  const [x, y, r] = J[J.length - 1];
  const toe = (L, back, w) => chain([[x + back, y, r], [x + back - L * 0.42, ground - w * 1.1, w * 1.05], [x + back - L, ground - w * 0.9, w * 0.86]], 0.9);
  return [
    { c: [x, y, r, x - r * 0.4, ground - r * 0.95, r * 0.95], k: 1.5 },
    ...toe(len, 0, r * 0.66),
    ...toe(len * 0.78, r * 0.5, r * 0.6),
  ];
}
// hoofToes の ひづめ（ゆびの 先を つつむ まるい つめ）と ゆびの さかい。dino4.js の hoofToeNails
function hoofToeNails(ctx, J, len, fill, ground = G) {
  const [x, , r] = J[J.length - 1];
  const w3 = r * 0.66;
  const w4 = r * 0.6;
  const x4 = x + r * 0.5;
  const L4 = len * 0.78;
  stroke(ctx, [[x4 - L4 * 0.15, ground - w4 * 2.2], [x4 - L4 * 0.55, ground - w4 * 1.95], [x4 - L4 + w4 * 0.5, ground - w4 * 1.5]], 'rgba(30,22,12,0.4)', 0.45);
  for (const [tx, w] of [[x4 - L4, w4], [x - len, w3]]) {
    const cy = ground - w * 0.9;
    const R = w * 0.98;
    const arc = [];
    for (let i = 0; i <= 8; i++) {
      const a = -PI * 0.42 - (i / 8) * PI * 0.92;
      arc.push([tx + Math.cos(a) * R, Math.min(ground, cy + Math.sin(a) * R)]);
    }
    shape(ctx, [...arc, [tx + R * 0.35, ground, 1], [tx + R * 0.15, cy - R * 0.2]], fill, 'rgba(30,24,14,0.7)', 0.4);
  }
}

// ====================== アパトサウルス ======================
// 資料の 数字（1m ≒ 8.4 として 描く）: 全長 21〜23m。くびは 全長の 3わり（6.6m）、どうは 2わり、しっぽは 4.5〜5わりで 先は むちの ように ほそい。
// ディプロドクス（dino5.js）と 同じ 組み方で、ちがいを はっきり させる: くびの ねもとが とても ふかく ふとい（むねと ほぼ 同じ ふかさ。
// くびの ほねの 下に くびの ろっこつが たれて、下の ふちが ふくらんだ くさび形）で、あたまへ むけて ぐっと ほそく なる。
// どうは たるの ように ふかい。あしは とても 太い 柱（もも 2m・すね 1.3m ／ 上うで 1.5m・前うで 1m。見える ように すこし 長め）で、
// おなかの 下に 見える あしは こしの 高さの 4わり（おなかは 地面から 2m）。
// こしが いちばん 高く（4.5m くらい）、まえあしが みじかいので せなかは かたへ むけて ゆるく 下がる。くびは ほぼ 水平〜すこし 上げる（ブラキオサウルスの ように 立てない）。
// あたまは 小さく（0.6m。見える ように すこし 大きめ）、ほそながく ひくい ウマの ような 形（はなの あなは 目の 上・うしろ）。むかしの 四角い カマラサウルス型では ない。
// せなかの とげの 列は ディプロドクスの 見分けポイントなので 描かない。色は 図鑑で よく ある はいいろがかった オリーブ茶に うすい こい おび
const APATO = (() => {
  // あしは 太い 柱の まま 長めに（おなかの 下に 見える あしが こしの 高さの 4わり。ひくい ナメクジの ように 見えない ように）。
  // まえあし: 上うで 12.4・前うで 8.6・手の ほね 2.6（かたの 関節は y 14）。うしろあし: もも 17・すね 11・中足 2.2（こしの 関節は y 7）
  const nearF = ikLeg([-24, 14, 6.6], [12.4, 8.6, 2.6], [5, 4.2, 4.1], -27.5, 2, 1);
  const farF = ikLeg([-19, 13.4, 6], [12.4, 8.6, 2.6], [4.6, 3.9, 3.8], -14, -6, 1);
  const nearH = ikLeg([14, 7, 7.8], [17, 11, 2.2], [6, 4.8, 4.6], 9.6, -6, -1);
  const farH = ikLeg([18, 6.4, 7.2], [17, 11, 2.2], [5.5, 4.5, 4.3], 24.6, 6, -1);
  // くび（ディプロドクス・マメンキサウルスとの いちばんの ちがい）: ねもとは むねと ほぼ 同じ ふかさで、あたままでの 3ぶんの2（x −65）でも
  // むねの ふかさの 7わり いじょう（くびの ほねの 下に くびの ろっこつが たれた くさび形）。そこから あたまへ ぐっと ほそく する
  const neck = [[-30, 9, 11.4], [-42, 1.6, 10.2], [-54, -4.6, 8.8], [-65, -9.2, 7.2], [-74.6, -12.6, 4.8], [-82, -14.8, 3]];
  // しっぽ（つけねは 太く こしと 同じ 高さから。うしろへ ゆるく 下がって 先は 地面に つけず、むちの ように ほそく のびて すっと とがる）。
  // 関節を こまかく（5 ごと）して 下の ふちを 1本の なめらかな 線に する（あらいと だんだんに 角が 出た）。先の 太さは 0.62
  // （それより ほそいと りんかくを 作る あみめより 小さく なり、先に 小さな 輪が できた）
  const tail = [];
  for (let i = 0; i <= 13; i++) {
    const t = i / 13;
    tail.push([36 + 66 * t, 7.6 + 20 * (1 - (1 - t) ** 2), 0.62 + 6.78 * (1 - t) ** 1.9]);
  }
  return {
    nearF, farF, nearH, farH, neck, tail,
    body: [
      { e: [-21, 11.6, 12.4, 11.4] }, // むね（ふかい）
      { e: [-2, 9, 23, 12.6, -0.1], k: 9 }, // どう（たるの ように ふかい。こしへ すこし 上がる）
      { e: [14, 6.6, 10.6, 9.4], k: 8 }, // こし（いちばん 高い。地面から 4.5m）
      { e: [-4, 14.2, 18, 8], k: 7 }, // おなか（地面から 2m）
      { e: [-28, 12, 9, 11.4, -0.5], k: 7 }, // くびの つけね（むねと とけあう）
      ...chain(neck, 4),
      // くびの 下の ふくらみ（くびの ろっこつ。下の ふちが ふくらんだ くさび形に する）
      { c: [-30, 14, 9, -54, 1.4, 7], k: 6 },
      { c: [-54, 1.4, 7, -68, -5.6, 4.6], k: 4 },
      // あたま（ほそながく ひくい。はなさきは すこし 四角く まるい。はなの あなの ふくらみは 目の 上）
      { e: [-88.6, -15.4, 5.2, 2.6, 0.12], k: 2.4 },
      { e: [-85.4, -17.2, 2.8, 2.1], k: 2 },
      { e: [-92.4, -14.6, 1.8, 2.1], k: 1.6 },
      { e: [-87.6, -13, 4.4, 1.5, 0.1], k: 1.4 },
      { c: [22, 4.6, 9.6, 36, 7.6, 7.4], k: 7 },
      ...chain(tail, 0.2), // （k を 大きく すると ふしごとに ふくらんで なみうつ）
      ...chain(nearF, 3.4), padFoot(nearF, 4.8, 2.8),
      ...chain(nearH, 3.4), padFoot(nearH, 5.8, 3.2),
      { e: [nearH[1][0] + 1.6, nearH[1][1] - 5.6, 7, 9.8, -0.15], k: 6 }, // もも（とても 太い）
      { e: [nearF[1][0] + 0.6, nearF[1][1] - 1.6, 5.8, 7.6, 0.1], k: 4 }, // 上うで
      FLAT,
    ],
    far: [...chain(farF, 2.6), padFoot(farF, 4.4, 2.6), ...chain(farH, 2.6), padFoot(farH, 5.3, 3), FLAT],
  };
})();
const apatosaurus = {
  group: 'diplo', level: 2, similar: ['diplodocus', 'brachiosaurus', 'argentinosaurus'],
  box: [-95, -20, 104, 41],
  draw(ctx) {
    const edge = '#2a2a1e';
    const A = APATO;
    groundShadow(ctx, -36, 34);
    paintQuad(ctx, A, {
      edge, far: ['#545644', '#4a4c3c', '#404234'], skin: ['#5a5a46', '#76765e', '#9c9a80', '#d4d0b4'],
      belly: [13, 30, '222,218,190'], lights: [[-20, 7, 11], [14, 1, 11], [-36, 3, 8]], dark: [-4, 23, 18], seed: 6102, dens: 44, pr: 0.68,
    }, () => {
      neckShade(ctx, A.neck, '222,218,190', 0.8);
      // くびの 下の ふくらみ（のど）の うすい 色と、その 上の かげ（くびの ろっこつの ふくらみ）
      // （どちらも 線の 両はしを すきとおらせる。はしが まるく のこると ぼうを はった ように 見えた）
      stroke(ctx, [[-34, 21], [-46, 12], [-56, 5.6], [-65, 0], [-75, -5.4]], lgrad(ctx, -34, 21, -75, -5.4, ['rgba(222,218,190,0)', 'rgba(222,218,190,0.45)', 'rgba(222,218,190,0.45)', 'rgba(222,218,190,0)']), 3.4);
      stroke(ctx, [[-32, 12], [-46, 4.2], [-57, -1.4], [-69, -6.4]], lgrad(ctx, -32, 12, -69, -6.4, ['rgba(36,36,24,0)', 'rgba(36,36,24,0.14)', 'rgba(36,36,24,0.14)', 'rgba(36,36,24,0)']), 2.4);
      // せなかから わきへ ふぞろいな うすい こい おび（くび の うしろ 〜 しっぽの なかほど）
      const back = [[-60, -12], [-40, -6], [-24, 0.6], [-2, -2.6], [14, -3.4], [30, 0], [50, 7], [70, 18]];
      bands(ctx, 6101, back, -56, 66, [4, 12], 'rgba(46,44,26,0.13)', { gap: [5, 17], w: [1.4, 5.6], lean: [0.4, 3.4] });
    });
    // 口・はなの あな（目の 上・うしろ）・目
    stroke(ctx, [[-93.6, -13.4], [-91.4, -13.2], [-88, -12.8], [-85.2, -13]], 'rgba(30,28,18,0.8)', 0.4);
    shape(ctx, ell(-85.8, -18.4, 0.8, 0.5, 10, 0.3), 'rgba(24,22,14,0.85)', null);
    dinoEye(ctx, -86, -15.6, 0.64, { iris: '#8a6a2c' });
    sauroNails(ctx, A, 1.1);
  },
};

// ====================== アルゼンチノサウルス ======================
// 化石は とても 少ない（せぼね いくつか・仙骨の 一部・ろっこつの かけら・ひこつ・ももの ほねの 一部）ので、からだは 近い なかまの ティタノサウルス類
// （とくに パタゴティタン）から 組んだ「ふく元の すがた」。資料の 数字（1m ≒ 5.6 として 描く）: 全長 30〜35m。
// あたまは とても 小さく（全長の 1/40）、はなさきは みじかく はばの ひろい まるい 箱の ような 形。くびは 長く 太く（全長の 4わり ちかく）、前へ 出して 30°くらい 上げる。
// どうは とても 大きく、ふかく まるい おなかが 前あしと うしろあしの あいだで 下へ たれる（見分けポイント 1。よこはばは 横から 見えないので、
// ふかさと まるさで 見せる）。どうの ふかさは 全長の 2わり くらい（せなか y −5 → おなかの いちばん 下 y 27）。
// （はじめは おなかを たらさず、あしの あいだの 下の ふちが 上へ そった みじかい アーチに なって、ふとい あしの 上の 坂の ような かたまりに 見えた。
// あしを 長く ほそく し、前あしと うしろあしの あいだを ひろげて、その あいだで おなかが あしの つけねより 4〜5 下へ ふくらむ ように した）
// まえあしと うしろあしは ほぼ 同じ 高さの 長い 柱（もも 3.5m・すね 2.2m ／ 上うで 2.5m・前うで 2m・手の ほね 1.2m。見える ように すこし 長め。
// 柱の はばは 9 くらい）→ かたと こしが 同じ 高さで せなかは ほぼ 水平（ブラキオサウルスの ように かたが 高く ない）。
// あしは からだの 外がわに はなれて つく（むこうの あしは すこし ずらし、おなかの 下の すきまを ふさがない ように 手前の あしの うしろ・前に 寄せる）。
// しっぽは 全長の 2.5〜3わりで みじかめ、つけねが 太く、先まで むちに ならない（ディプロドクス・アパトサウルスとの ちがい）。
// まえあしの 足は 馬てい形の 柱で つめは ない。うしろあしは 小さな つめ。せなかの とげや ほねの いたは 描かない。色は 図鑑で よく ある はいいろがかった 土色
const ARGENT = (() => {
  // かたの 関節 y 2・こしの 関節 y 1（せなかの 上は どちらも y −7 くらいで ほぼ 水平）。
  // まえあし: 上うで 15・前うで 12.4・手の ほね 6.8（ほぼ まっすぐな 柱。ひじを まげると ひざが 前へ おれた ように 見えた）／
  // うしろあし: もも 17.4・すね 13.2・中足 4.2。
  // 手前の まえあしは 前へ ふみ出し（足 x −39）、手前の うしろあしは ほぼ まっすぐ（足 x 11）。
  // むこうの まえあしは うしろへ（x −26.4）、むこうの うしろあしも うしろへ けり出す（x 23.4）→ あるく すがたで、おなかの 下の すきまが あく
  const nearF = ikLeg([-33, 2, 6], [15, 12.4, 6.8], [4.8, 4.3, 4.5], -39, 6, 1);
  const farF = ikLeg([-29, 1.4, 5.4], [15, 12.4, 6.8], [4.3, 3.9, 4.1], -26.4, -4, 1);
  const nearH = ikLeg([12, 1, 7.4], [17.4, 13.2, 4.2], [5.3, 4.5, 4.6], 11, -2, -1);
  const farH = ikLeg([17, 0.4, 6.8], [17.4, 13.2, 4.2], [4.9, 4.2, 4.3], 23.4, 6, -1);
  // くび（ねもとは 太く、35°くらいで まっすぐ 上げる。ブラキオサウルスほど 立てない）
  const neck = [[-31, 0, 11.4], [-42, -7.4, 9.2], [-53, -14.6, 7.4], [-63, -21, 5.8], [-72, -26.2, 4.6], [-80, -30.4, 3.6]];
  // しっぽ（つけねは 太く、こしから すこし 下へ むけて のばし、先へ むけて ずっと ほそく なる。先の ふかさ 1.6。むちには しない）
  const tail = [[26, -1.4, 9], [38, 1.8, 7], [49, 5.2, 5.2], [59, 8.4, 3.6], [67, 11, 2.2], [73, 12.8, 1.2], [76.8, 13.8, 0.8]];
  return {
    nearF, farF, nearH, farH, neck, tail,
    body: [
      { e: [-23, 3.4, 13, 11] }, // むね
      { e: [-4, 3.6, 26, 10.6], k: 9 }, // どう（せなかは ほぼ 水平）
      { e: [14, 2.6, 11, 9.4], k: 8 }, // こし
      // ふかく まるい おなか（いちばん 下は x −11・y 26。手前の あしの つけね（y 21 くらい）より 5 下へ たれる）
      { e: [-11, 13, 21, 13] , k: 5 },
      { e: [-29, 1.6, 10, 11.4, -0.6], k: 7 }, // くびの つけね
      ...chain(neck, 4.4),
      // あたま（小さい。はなさきは みじかく まるい 箱形）
      { e: [-84.8, -32.4, 4.2, 3, 0.2], k: 2.4 },
      { e: [-88, -31.4, 2.2, 2.6], k: 1.8 },
      { e: [-85.2, -30, 3.6, 1.6, 0.2], k: 1.4 },
      { c: [18, -1.6, 10.2, 26, -1.4, 9], k: 7 },
      ...chain(tail, 1),
      // あしの 柱（はば 9 くらい）。上うで・ももは からだの 中で 太く、おなかの 線の 下では ほそい 柱に する
      // （k を 小さめに して、柱と おなかの あいだに くびれ（おなかの たれ）を のこす）
      ...chain(nearF, 2), padFoot(nearF, 5.2, 3),
      ...chain(nearH, 2), padFoot(nearH, 5.8, 3.2),
      { e: [nearH[1][0] + 1.2, nearH[1][1] - 9, 7.4, 11, -0.12], k: 4 }, // もも
      { e: [nearF[1][0] + 0.6, nearF[1][1] - 5, 6.2, 9, 0.08], k: 4 }, // 上うで
      FLAT,
    ],
    far: [...chain(farF, 1.6), padFoot(farF, 4.8, 2.8), ...chain(farH, 1.6), padFoot(farH, 5.4, 3), FLAT],
  };
})();
const argentinosaurus = {
  group: 'titano', level: 2, similar: ['brachiosaurus', 'apatosaurus', 'diplodocus'],
  box: [-91, -37, 78, 41],
  draw(ctx) {
    const edge = '#2c2620';
    const A = ARGENT;
    groundShadow(ctx, -46, 32);
    paintQuad(ctx, A, {
      edge, far: ['#5a514a', '#4e4640', '#433c37'], skin: ['#62584e', '#83786c', '#a89c8c', '#dad0c0'],
      belly: [10, 28, '228,220,204'], lights: [[-22, 1, 12], [14, -1, 11], [-6, 1, 16]], dark: [-10, 22, 20], seed: 6202, dens: 40, pr: 0.8,
      blot: [6201, 22, -36, 66, (x) => (x < 20 ? -3 : -3 + (x - 20) * 0.26), 10, 'rgba(56,46,36,0.11)', 1.3],
    }, () => {
      neckShade(ctx, A.neck, '228,220,204');
      // まるい おなかの 下がわの かげ（三日月）と 上の 光（たれた おなかが まるく ふくらんだ 形に 見える ように）
      ctx.fillStyle = rgrad(ctx, -10, 30, 14, ['rgba(36,28,20,0.34)', 'rgba(36,28,20,0)']);
      ctx.fillRect(-26, 15, 32, 30);
      stroke(ctx, [[-24, 17.6], [-18, 20.4], [-10, 21.6], [-2, 20.4], [4, 17.8]], 'rgba(255,250,236,0.09)', 2.8);
      bulge(ctx, -10, 5, 11, 'rgba(255,250,236,0.16)');
    });
    // 口・はなの あな（はなさきの 上）・目
    stroke(ctx, [[-89.8, -30], [-87.8, -29.8], [-85, -29.4], [-82.4, -29.8]], 'rgba(30,24,18,0.8)', 0.4);
    shape(ctx, ell(-87.6, -33.8, 0.75, 0.5, 10, 0.2), 'rgba(24,20,14,0.85)', null);
    dinoEye(ctx, -83.4, -33.2, 0.66, { iris: '#8a6a2c' });
    // 足: まえあしは つめの ない 馬てい形の 柱（ふちに うすい すじ）、うしろあしは 小さな つめ
    for (const J of [A.farF, A.nearF]) {
      const [x] = J[3];
      stroke(ctx, [[x - 5.6, G - 0.8], [x - 3, G - 1.6], [x + 1.6, G - 1.6], [x + 4.4, G - 0.8]], 'rgba(30,24,18,0.35)', 0.5);
    }
    nails(ctx, A.nearH, 3, 1.5, '#4a4236');
    nails(ctx, A.farH, 2, 1.4, '#3e3830');
  },
};

// ====================== プラテオサウルス ======================
// さんじょうきの おわりの、りゅうきゃくるいの 古い なかま（りゅうきゃくるい そのものでは ない）。資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 24）: 全長 7〜8m。
// ふだんは うしろあし 2本で あるいた（うでの ほねの 研究: 手のひらを 下に むけられず、手を 地面に つけない）→ ティラノサウルスの 組み方で、
// せなかは ほぼ 水平、こしの 上で つりあい、しっぽ（全長の 4.5〜5わり）は 地面に つけずに うしろへ のばす。
// くびは 長く（全長の 2わり すこし）、ゆるい S字で 前へ 出して すこし 上げる。あたまは 小さく（全長の 1/20 ていど）ひくく ながい。はなさきの 先は すこし 下へ まがり、はなの あなは 大きい。
// うでは うしろあしの はんぶん くらい（上うで 0.45m・前うで 0.3m・手 0.22m）。手のひらは 内がわ（手を たたく むき）で、ゆびは 5本、おやゆびの つめが いちばん 大きく まがる。
// うしろあし: もも 0.78m・すね 0.6m・中足 0.34m（ゆびは 4本で 3本で ささえる）。はだは うろこ（はねや とさかは ない）。
// 色は 図鑑で よく ある おうど色に、せなかと しっぽの こい しま・うすい おなか
const PLATEO = theropod({
  head: [
    { e: [-86.6, -33.2, 5, 2.5, 0.05] },
    { e: [-90.8, -32.2, 1.8, 2.3, -0.3], k: 1.8 }, // はなさき（先は すこし 下へ）
    { e: [-91.6, -30.8, 1.2, 1.2], k: 1 },
    { e: [-82.6, -33.6, 2.9, 3], k: 2.2 }, // ずがいの うしろ
    { e: [-86.4, -31, 4.4, 1.2, 0.08], k: 1.4 }, // 下あご
  ],
  // くびの 関節は なめらかな 曲線で こまかく して、とけあう はばを 小さく（上と 下の りんかくが だんだんに ならない）
  neck: smoothJoints([[-80.6, -32.6, 2.9], [-74, -29.4, 3.4], [-66, -24, 4.2], [-58, -17, 5.2], [-50, -9.6, 6.6], [-43, -5, 8]], 3),
  neckK: 0.8,
  torso: [
    { e: [-36, -2, 10.4, 9.6, 0.15], k: 7 }, // むね
    { e: [-21, -4, 16, 9.4, 0.02], k: 7 }, // どう
    { e: [-22, 1.6, 12, 5.8], k: 5 }, // おなか
    { e: [-4, -8, 11, 8.6, -0.05], k: 7 }, // こし
  ],
  tail: [[5, -9.4, 8.2], [22, -9.6, 6.6], [41, -8.4, 4.8], [59, -6.4, 3.2], [75, -4, 2], [90, -1.6, 0.7]],
  leg: { hip: [-4, -1, 7.8], lens: [18.8, 14.4, 8.2], radii: [5, 3, 2.4], foot: -20, shin: -22 },
  far: { hip: [-1, -2, 6.8], radii: [4.4, 2.7, 2.1], foot: -1, shin: -32 },
  thigh: { e: [-7, 8, 8, 11, 0.25], k: 6 },
  toe: 7.6,
  // 手前の うで（かた → ひじ → 手くび → 手。むねの 下の ふちから 出て、ひじから 先は むねの 線より 下）
  arm: [[-37, 3, 3.4], [-37.6, 11, 2.7], [-43, 16, 2.1], [-46.4, 17.6, 1.8]],
  // 手（手のひらは 内がわを むくので、横から 手の こうと まるめた ゆびが 見える）
  extra: [{ e: [-47.2, 18.2, 2.6, 1.9, 0.5], k: 1.2 }],
});
const PLATEO_BACK = [[-92, -34], [-82.6, -37], [-74, -33], [-66, -28.4], [-58, -22.4], [-50, -16.4], [-43, -13], [-36, -11.6], [-21, -13.4], [-4, -16.6], [5, -17.6], [22, -16.2], [41, -13.2], [59, -9.6], [75, -6], [90, -2.3]];
const plateosaurus = {
  group: 'plateo', level: 3, similar: ['therizinosaurus', 'iguanodon', 'mamenchisaurus'],
  box: [-93, -38, 91, 42],
  draw(ctx) {
    const edge = '#30220f';
    const D = PLATEO;
    groundShadow(ctx, -34, 12);
    farLegs(ctx, D, ['#5e4824', '#503c1e', '#423218'], edge, 0.8);
    // むこうの うで（こい 色。すこし うしろ・下に ずらして、手と おやゆびの 大きな つめまで ぜんぶ 描く。
    // むねの 下から はしだけ 見えると、四角い きれはしに 見えた）
    farArm(ctx, [[-33, 1, 2.6], [-32.4, 10, 2], [-36.4, 15.6, 1.5], [-39, 17.4, 1.2]], '#56421e', edge);
    shape(ctx, ell(-39.8, 17.8, 2.3, 1.6, 12, 0.5), '#56421e', edge, 0.4);
    claw(ctx, [-41.2, 17.6], PI * 0.86, 4.6, 1.5, '#2a1e10', 'rgba(16,10,4,0.8)', -0.5);
    claw(ctx, [-40, 19], PI * 0.6, 2, 0.8, '#2e2214', 'rgba(16,10,4,0.75)', -0.34);
    claw(ctx, [-38.8, 19.3], PI * 0.5, 1.8, 0.75, '#2e2214', 'rgba(16,10,4,0.75)', -0.34);
    const body = blob(D.body);
    baseFill(ctx, body, ['#6a5026', '#906e3a', '#b8975c', '#e6d6ac']);
    within(ctx, body, () => {
      // のど・むね・おなかの うすい 色（2つの だえんを かさねる）と しっぽの 下の うすい 色
      softOval(ctx, -62, -8, 26, 9, '236,224,190', [0.5, 0.5, 0.42, 0.18, 0]);
      softOval(ctx, -26, 6, 22, 8, '236,224,190', [0.55, 0.52, 0.42, 0.18, 0]);
      softOval(ctx, 44, -3.2, 50, 6.4, '236,224,190', [0.4, 0.38, 0.3, 0.12, 0]);
      // くびの 下（のど）の うすい 色
      // （線の 両はしは すきとおらせる。はしが まるく のこると ぼうを はった ように 見えた）
      stroke(ctx, [[-82, -29], [-74, -25.6], [-65, -19.6], [-57, -12.4], [-47, -3.6]], lgrad(ctx, -82, -29, -47, -3.6, ['rgba(236,224,190,0)', 'rgba(236,224,190,0.3)', 'rgba(236,224,190,0.3)', 'rgba(236,224,190,0)']), 3.2);
      // せなかと しっぽの こい しま（ふぞろい）
      bands(ctx, 6301, PLATEO_BACK, -70, 88, [4, 10], 'rgba(58,36,12,0.34)', { gap: [5, 11], w: [1.6, 4.2], lean: [0.6, 2] });
      bulge(ctx, -7, -2, 11, 'rgba(255,246,222,0.2)');
      bulge(ctx, -36, -6, 9, 'rgba(255,246,222,0.16)');
      bulge(ctx, -84, -35, 4, 'rgba(255,246,222,0.22)');
      ctx.fillStyle = rgrad(ctx, -24, 6, 14, ['rgba(50,32,12,0.2)', 'rgba(50,32,12,0)']);
      ctx.fillRect(-40, -8, 32, 28);
      legShade(ctx, D, '50,32,12');
      for (const [wx, wy] of [[-62, -16], [-58, -12.4], [-54, -9]]) stroke(ctx, [[wx - 1, wy - 3], [wx, wy], [wx - 0.4, wy + 2.6]], 'rgba(58,36,12,0.24)', 0.4);
    });
    pebbles(ctx, body, 6302, { dens: 70, r: 0.42 });
    volume(ctx, body, { dark: 0.15, wide: 3.2, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // 口（とじる。木の 葉の 形の 小さな 歯の 先が すこし 見える）・大きな はなの あな・目
    lipTeeth(ctx, [[-92, -31.2], [-90, -31.4], [-87, -31.2], [-84, -31], [-81.6, -30.8]], 6, 0.5, 6303);
    shape(ctx, ell(-90.2, -34.4, 1.1, 0.75, 12, -0.3), '#1e1408', null);
    dinoEye(ctx, -84.4, -34.2, 0.9, { iris: '#b8862c' });
    // 手前の 手: 内がわを むいた 手のひら（ゆびは まるめる）と、おやゆびの 大きな まがった つめ
    const [hx, hy] = [-48.6, 17.6];
    claw(ctx, [hx - 0.6, hy - 0.4], PI * 0.88, 6.2, 2, '#2e2214', 'rgba(16,10,4,0.8)', -0.5);
    claw(ctx, [hx + 0.4, hy + 1.4], PI * 0.62, 2.6, 0.95, '#3a2c18', 'rgba(16,10,4,0.75)', -0.36);
    claw(ctx, [hx + 1.4, hy + 1.9], PI * 0.5, 2.2, 0.85, '#3a2c18', 'rgba(16,10,4,0.75)', -0.34);
    theroClaws(ctx, D.nearH, D.toe, { size: 0.85 });
  },
};

// ====================== デイノニクス ======================
// もと: ヴェロキラプトル（dino3.js）の 組み方。資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 54）: 全長 3〜3.4m（ヴェロキラプトルの 2ばい）、こしの 高さ 0.9m、70〜100kg。
// ヴェロキラプトルとの ちがい: あたま（40cm。L の 1/8）が たかく がっしり（上の ふちは ほぼ まっすぐで はなさきも 高い。ヴェロキラプトルは ひくく ほそながく 先が そる）。
// からだも むねが ふかく 重そう、あしも 太い。うでは 長く、3本の 長い ゆびに かぎづめ。前腕と 手に つばさの ような 大きな 羽（近い なかまから）で、
// たたんだ つばさは からだの よこ（手のひらは 内がわ）。第2指の 大きな かぎづめ（12〜13cm）は 地面から もちあげ、第3・4指で あるく。
// あしの ほね: もも 0.34m・すね 0.4m・中足 0.18m（中足が みじかい）。しっぽは L の 4.5〜5わりで、ほねの すじで まっすぐ かたく、水平に のばし、先の ほうに 羽。
// からだは 羽で おおい、かおは 羽が すくない（うろこの はだ）。色は 図鑑で よく ある こい スレート色の せなかに 白っぽい おなか、しっぽの 羽に こい しま
const DEINO = (() => {
  const nearH = ikLeg([-6, 1, 6.4], [18.5, 21.8, 9.8], [4.6, 2.9, 2.3], -22, -18, -1);
  const farH = ikLeg([-3, 0, 5.8], [18.5, 21.8, 9.8], [4.2, 2.6, 2.1], 2, -42, -1);
  const tail = [[2, -6], [18, -7.6], [36, -9.2], [54, -10.4], [70, -11.2], [80, -11.6]];
  return {
    nearH, farH, tail,
    body: [
      // あたま（たかく がっしり。上の ふちは ほぼ まっすぐ、はなさきも 高い）・下あご
      { e: [-80, -22.4, 11.4, 5.2, 0.05] },
      { e: [-72.4, -22.6, 5.4, 6.4], k: 3 }, // ずがいの うしろ（たかい）
      { e: [-88.4, -21.2, 3.8, 4.4], k: 2.6 }, // たかい はなさき
      { e: [-80, -17.4, 10.4, 2.6, 0.08], k: 2.4 }, // 下あご
      // くび（S字。ヴェロキラプトルより 太い）
      ...chain([[-67, -22, 4.6], [-61.6, -17.6, 5.2], [-56.4, -11, 6.2], [-50, -4, 7.8]], 2.8),
      // むね（ふかい）・どう・こし
      { e: [-37, 0.4, 14, 11, 0.16], k: 5 },
      { e: [-21, -1.4, 15.8, 11, 0.04], k: 5 },
      { e: [-6, -4, 11, 9.6, -0.04], k: 5 },
      // しっぽ（まっすぐ かたい）
      { c: [2, -6, 7.2, 18, -7.6, 5.4], k: 5 },
      ...chain([[18, -7.6, 5.4], [36, -9.2, 4], [54, -10.4, 2.8], [70, -11.2, 1.8], [80, -11.6, 0.8]], 0.8),
      // 手前の うしろあし（太い もも）
      { e: [-9, 5, 7.6, 11, 0.3], k: 4 },
      ...chain(nearH, 2.2),
      { e: [nearH[1][0] + 1.8, nearH[1][1] + 4.2, 3.4, 6.2, -0.35], k: 2 }, // ふくらはぎ
      ...theroToes(nearH, 8),
    ],
    far: [...chain(farH, 2), ...theroToes(farH, 7.6)],
  };
})();
const deinonychus = {
  group: 'dromaeo', level: 2, similar: ['velociraptor', 'troodon', 'microraptor'],
  box: [-93, -29, 94, 41],
  draw(ctx) {
    const edge = '#1c1e22';
    const D = DEINO;
    // つばさ（S = かた（むねの 中）、E = ひじ、W = 手くび、F = 手の 先）。手のひらは 内がわで、つばさは からだの よこに たたむ
    // （うでの つけねの すきとおりは からだの 中だけ。外に 出ると かげの 絵で わきに はいいろの すきまが 見えた）
    const body0 = blob(D.body);
    const wing = (S, E, W, F, far) => foldedArm(ctx, S, E, W, F, {
      body: body0,
      n: 10, len: [19, 12], ang: [0.16, 0.42], w: 3.4,
      fill: far ? '#23262b' : '#2c3036', fringe: far ? 'rgba(170,176,186,0.28)' : 'rgba(206,210,216,0.42)', edge: 'rgba(8,10,12,0.6)',
      arm: far ? ['rgba(46,50,56,0)', '#34383e'] : ['rgba(70,75,83,0)', '#50555d'], armEdge: edge, armW: [5.4, 3.8, 3, 2.4],
      coverts: far ? null : { fill: '#3c4148', fill2: '#4a4f57' }, seed: far ? 6411 : 6412,
      // むこうの 手は 手前の つばさの うしろに かくす（両方の 手の つめが かさなって 5〜6本の くまでに 見えた）。手前の 3本の 長い ゆびの つめは すこし 強く まげる
      fingers: far ? [] : [[9.4, PI * 0.6, 1.15], [10.6, PI * 0.67, 1.2], [8.6, PI * 0.74, 1.1]],
      nail: '#141518', clawLen: 2.6, clawBend: -0.62,
    });
    drawBiped(ctx, {
      shadow: [-34, 14], far: D.far, farGrad: [0, ['#2a2c30', '#4c4c4c', '#45443f']], edge,
      farClaws: () => {
        theroClaws(ctx, D.farH, 7.6, { size: 0.85, nail: '#1e1c18' });
        sickleHook(ctx, D.farH, 1.9, '#45443f', '#1a1814', edge);
      },
      behind: () => {
        // しっぽの 羽（先の ほう 6わり。こい しま）。からだより 先に 描いて、つけねを しっぽの 中に かくす
        tailFrond(ctx, D.tail, 0.36, 9, 13, 0.5, 3, '#3a3e44', 'rgba(10,12,14,0.65)', { fringe: 'rgba(214,216,220,0.4)', bands: [[0.42, 0.62, 'rgba(10,10,12,0.55)']], tipLen: 15 });
        // むこうの うで（すこし うしろ・上）
        wing([-35, -1], [-24, 6], [-39, 11.4], [-43.6, 13], true);
      },
      body: D.body,
      skin: ['#2c3036', '#464b52', '#787c80', '#dcd8cc'],
      paint: () => {
        // のど・むね・おなかの 白っぽい 羽
        softOval(ctx, -38, 5.4, 36, 7.2, '226,222,210', [0.5, 0.48, 0.4, 0.16, 0]);
        stroke(ctx, [[-66, -15.4], [-61, -11.4], [-56, -5], [-51, 1.6]], 'rgba(226,222,210,0.26)', 3.4);
        // せなかの こい 色（ふぞろいな まだら）
        const rb = seeded(6401);
        for (let k = 0; k < 12; k++) shape(ctx, ell(-50 + rb() * 120, -12 + rb() * 4, 1.8 + rb() * 3, 0.9 + rb() * 0.8, 8, (rb() - 0.5) * 0.6), 'rgba(14,16,20,0.3)', null);
        // かおの はだ（羽が すくない。はなさきは うろこの はいいろ）と 目の まわりの こい 色
        ctx.fillStyle = lgrad(ctx, -93, -22, -74, -22, ['rgba(120,118,112,0.85)', 'rgba(120,118,112,0.5)', 'rgba(120,118,112,0)']);
        ctx.fillRect(-94, -30, 22, 16);
        stroke(ctx, [[-76, -24], [-71, -23], [-66, -20]], 'rgba(14,16,20,0.4)', 1.6);
        bulge(ctx, -8, 0, 11, 'rgba(255,255,255,0.16)');
        bulge(ctx, -80, -25, 7, 'rgba(255,255,255,0.18)');
      },
      flow: (fx, fy) => (fx < -70 ? 0.2 : fx < -50 ? 0.9 : fy > 6 ? 1.35 : 0.18 + Math.max(0, fy) * 0.03),
      seed: 6402, strands: [320, 210], strandLen: 3.4, dark: 'rgba(8,10,12,0.42)', light: 'rgba(230,234,240,0.26)',
      scaly: { legs: [D.nearH], y0: D.nearH[2][1] - 1, fill: 'rgba(94,92,86,0.94)', line: 'rgba(30,28,24,0.45)' },
      after: (body) => {
        // かおの うろこ（はなさき〜目の 前）
        within(ctx, [[-96, -32, 1], [-74, -32, 1], [-72, -12, 1], [-96, -12, 1]], () => pebbles(ctx, body, 6403, { dens: 90, r: 0.42 }));
      },
      front: () => {
        theroClaws(ctx, D.nearH, 8, { size: 0.9, nail: '#1e1c18' });
        // 第2指の かぎづめ（12〜13cm ＋ つめの さや ≒ 弧の 長さ 5.8。もちあげた ゆびを 入れて 9 くらい。前の 6わり）。
        // つけねは 足の うらの ふくらみ（もちあげた みじかい ゆび）、まがった 先は 第3指の なかほどより すこし 前の 上（ゆびの 先より うしろ）
        sickleHook(ctx, D.nearH, 2.2, '#5e5c56', '#1a1814', edge);
        // ふさふさの ふち（うなじ・ももの うしろ）
        featherTufts(ctx, [[-66, -26.6], [-60, -22], [-55, -15]], 2, 2.2, -0.2, '#383c42', 'rgba(10,12,14,0.5)', 6404);
        featherTufts(ctx, [[0, 1], [1.4, 6], [0, 11]], 2, 2.4, PI * 0.15, '#4a4f56', 'rgba(10,12,14,0.5)', 6405);
        // 手前の うで（かた → ひじ → 手くび → 手）と つばさ・3本の 長い ゆび
        wing([-41, -2], [-28, 6.4], [-44.6, 12.4], [-49.6, 14.2], false);
        // 口（とじる。くちびるの 下から 歯の 先が すこし 見える）・はなの あな・目
        lipTeeth(ctx, [[-91.6, -18.6], [-88, -18.8], [-83, -18.4], [-78, -18.6], [-73, -18.2], [-69.4, -18]], 11, 0.8, 6406, { line: '#16181c' });
        shape(ctx, ell(-89.4, -23, 1, 0.6, 10, -0.2), '#121314', null);
        dinoEye(ctx, -74.6, -24.4, 1.4, { iris: '#c89a3a', lid: 'rgba(10,10,12,0.85)' });
      },
    });
  },
};

// ====================== ケラトサウルス ======================
// もと: アロサウルス（dino2.js）の 組み方。資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 30）: 全長 5〜7m。
// あたまは からだの わりに 大きく（L の 1/9〜1/10）、ふかく ほそい。はなの あなの 上の まんなかに、たてに うすい 板の ような つの（横から 見ると まるみの ある 三角）。
// 目の 前・上に 小さな まるい こぶ（左右 1つずつ）。上あごの 歯は とても 長い（口は とじ、くちびるの 下から 先だけ）。くびは みじかめの S字。
// うでは みじかく ずんぐり（ゆびは 4本）。からだは アロサウルスより ほっそり。くび・せなか・しっぽの まんなかの 線に 小さな ほねの いた（皮骨）が 1れつ ならぶ（にくしょくでは めずらしい）。
// しっぽは 上下に 長い ほねの とげで たかく ひらたく（L の 5わり）。あしの ほね: もも 0.62m・すね 0.55m・中足 0.3m。
// 色は 図鑑で よく ある こげ茶〜くろっぽい からだに ふぞろいな しま、つのと 目の 上の こぶは だいだい〜あかい 色
const CERATO = theropod({
  head: [
    { e: [-81.6, -20.4, 9.6, 5, -0.04] },
    { e: [-88.6, -19.4, 4.2, 4.6], k: 3 }, // はなさき（たかい）
    { e: [-74.4, -20, 5.6, 6.6, 0.1], k: 3.6 }, // ずがいの うしろ（ふかい）
    { e: [-81.6, -14.8, 10, 2.6, 0.05], k: 2.6 }, // 下あご
  ],
  neck: [[-70, -19, 5.8], [-63, -15.4, 6.8], [-56, -10, 8], [-49, -5, 9.2]],
  torso: [
    { e: [-40, -1.4, 10.4, 9.4, 0.2], k: 8 },
    { e: [-25, -3, 17, 9, 0.02], k: 8 },
    { e: [-27, 2, 11, 5], k: 6 },
    { e: [-6, -8, 10.6, 8.2, -0.05], k: 8 },
  ],
  // しっぽ（たかく ひらたい。上下に のびた だえんを かさねる）
  tail: [[4, -9, 8.8], [22, -8.8, 7.4], [42, -7.2, 5.8], [60, -5.2, 4.2], [76, -3, 2.6], [90, -1, 0.8]],
  extra: [{ e: [24, -8.6, 14, 8.6, 0.02], k: 4 }, { e: [44, -7, 12, 6.8, 0.05], k: 4 }, { e: [62, -5, 10, 4.8, 0.07], k: 3 }],
  leg: { hip: [-6, -3, 8], lens: [18.6, 16.4, 9], radii: [5, 3, 2.4], foot: -19, shin: -24 },
  far: { hip: [-3, -4, 7], radii: [4.4, 2.7, 2.1], foot: 1, shin: -32 },
  thigh: { e: [-9, 6, 8, 11, 0.25], k: 6 },
  toe: 8,
  // うでは からだに うめない（からだの あとに stubArm で 描く。CERATO_ARM）
});
// うで（みじかく ずんぐり。上うで 8・前うで 5・手 3 ＝ うしろあしの 3ぶんの1 くらい）。かたは むねの 中、ひじは むねの 下の ふち、
// 前うでは 前・下へ もどり、4本の みじかい ゆび（4本めは とても 小さい）は むねの 線より 下に 出す
const CERATO_ARM = { S: [-47.4, 1.6], E: [-45.4, 9.6], W: [-49, 13.4], tips: [[-52, 14.2], [-51.8, 15.8], [-50.8, 16.9], [-49.4, 16.8]] };
const ceratosaurus = {
  group: 'ceratosaur', level: 2, similar: ['allosaurus', 'carnotaurus', 'dilophosaurus'],
  box: [-93, -31, 91, 42],
  draw(ctx) {
    const edge = '#231a12';
    const D = CERATO;
    const horn = '#8a4a30'; // くすんだ あかだいだい（つやを おさえる）
    groundShadow(ctx, -32, 14);
    farLegs(ctx, D, ['#3e3024', '#34281e', '#2a2018'], edge);
    // むこうの うで（すこし うしろ・上に ずらし、こい 色。手前の うでの うしろに 手と つめが すこし 見える）
    const A = CERATO_ARM;
    const far = (p) => [p[0] + 3, p[1] - 0.9];
    stubArm(ctx, far(A.S), far(A.E), far(A.W), A.tips.slice(0, 3).map(far), { fill: '#3a2c20', edge, nail: '#1a120a', clawLen: 1.6 });
    const body = blob(D.body);
    const back = (x) => topAt(body, x);
    baseFill(ctx, body, ['#2e241a', '#4e3e2c', '#86725a', '#dacab0']);
    within(ctx, body, () => {
      // のど・むね・おなかの うすい 色（2つの だえんを かさねる）と しっぽの 下の うすい 色
      softOval(ctx, -68, -4, 26, 9, '226,212,186', [0.48, 0.46, 0.38, 0.16, 0]);
      softOval(ctx, -30, 7, 24, 9, '226,212,186', [0.5, 0.48, 0.4, 0.16, 0]);
      softOval(ctx, 46, -1.6, 50, 6.4, '226,212,186', [0.36, 0.34, 0.26, 0.1, 0]);
      // せなかから わきへ ふぞろいな こい しま
      const B = [];
      for (let x = -90; x <= 92; x += 4) B.push([x, back(x)]);
      bands(ctx, 6501, B, -64, 86, [6, 12], 'rgba(18,12,6,0.38)', { gap: [5, 11], w: [1.6, 4.2], lean: [0.8, 2.4] });
      bulge(ctx, -9, -1, 12, 'rgba(255,240,220,0.18)');
      bulge(ctx, -40, -5, 9, 'rgba(255,240,220,0.14)');
      bulge(ctx, -82, -22, 7, 'rgba(255,240,220,0.2)');
      ctx.fillStyle = rgrad(ctx, -28, 8, 16, ['rgba(20,14,8,0.22)', 'rgba(20,14,8,0)']);
      ctx.fillRect(-46, -8, 36, 32);
      legShade(ctx, D, '20,14,8');
      // うでの かげ（むねに おちる。うでが からだから うく ように）
      stroke(ctx, [[-43.8, 5], [-43, 7.6], [-43.4, 10.4]], 'rgba(20,14,8,0.2)', 2.6);
      // 目の 上の こぶの まわり・ほおの すじ・くびの しわ
      stroke(ctx, [[-70.6, -13], [-68.8, -9.4]], 'rgba(20,14,8,0.3)', 0.6);
      for (const [wx, wy] of [[-59, -7], [-56, -4.4], [-53, -2]]) stroke(ctx, [[wx - 1.2, wy - 3.4], [wx, wy], [wx - 0.5, wy + 3]], 'rgba(20,14,8,0.28)', 0.45);
    });
    pebbles(ctx, body, 6502, { dens: 70, r: 0.46 });
    volume(ctx, body, { dark: 0.16, wide: 3.6, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // せなかの まんなかの 小さな ほねの いた（皮骨。くびの うしろ → せなか → しっぽの なかほど → 先の ほうで 小さく。1れつ）。
    // 1まいずつ はなれた 先の まるい 三角の いた（たかさ: くび 1.6 → せなか 2.1 → しっぽの 先の ほう 0.8。間かくは 3 くらいで ふぞろい）。
    // （ひくい だえんを となりと くっつけて ならべると、小さい 絵では せなかの 線が ざらざら する だけで「いたの れつ」に 見えなかった。
    // とがった 円すいや つやの ある 玉に すると「おかしの つぶ」に 見えた ので、先は まるく、つやの 点は 入れない）
    // 先は せなかより うすい 色（ほねの いたが こい せなかから うく）、つけねは せなかの 線の 0.9 下に しずめて その 下で すきとおらせる（つぎめを 出さない）。
    // ふちの 線は 外に 出た 2辺だけ
    const rs = seeded(6503);
    let sx = -62;
    while (sx <= 76) {
      const hm = sx < -40 ? 1.6 + ((sx + 62) / 22) * 0.5 : sx < 2 ? 2.1 : 2.1 - ((sx - 2) / 74) * 1.3;
      const h = hm * (0.9 + rs() * 0.2);
      const bw = h * 0.95 + 0.5;
      const xl = sx - bw / 2;
      const xr = sx + bw / 2;
      const yb = back(sx);
      const L0 = [xl, back(xl), 1];
      const R0 = [xr, back(xr), 1];
      // 先の まるい 三角（先は すこし うしろへ）
      const tl = [sx - bw * 0.16 + h * 0.08, yb - h * 0.92];
      const tt = [sx + h * 0.1, yb - h];
      const tr = [sx + bw * 0.18 + h * 0.1, yb - h * 0.88];
      const pl = [[xl - 0.1, back(xl) + 0.9, 1], L0, tl, tt, tr, R0, [xr + 0.1, back(xr) + 0.9, 1]];
      const g = ctx.createLinearGradient(sx, yb - h, sx, yb + 0.9);
      g.addColorStop(0, '#9a8064');
      g.addColorStop(0.4, '#6a523c');
      g.addColorStop((h + 0.3) / (h + 0.9), '#3a2c20');
      g.addColorStop(1, 'rgba(58,44,32,0)');
      shape(ctx, pl, g, null);
      stroke(ctx, [L0, tl, tt, tr, R0], edge, 0.4);
      // 先の うすい ふち（光は 左上から）
      stroke(ctx, [[tl[0] - 0.1, tl[1] + 0.35], [tt[0], tt[1] + 0.35], [tr[0] - 0.2, tr[1] + 0.4]], 'rgba(255,236,210,0.28)', 0.4);
      sx += 2.6 + rs() * 0.8;
    }
    lipTeeth(ctx, [[-92, -16.8], [-88, -17], [-83, -16.6], [-78, -17], [-73.4, -16.6], [-70, -16.2]], 10, 1.15, 6504, { line: '#1a120a' });
    stroke(ctx, [[-91, -15.6], [-85, -15.4], [-78, -15.6]], 'rgba(255,236,214,0.2)', 0.7);
    shape(ctx, ell(-89.4, -21.6, 1.1, 0.65, 12, -0.3), '#140c06', null);
    dinoEye(ctx, -74.6, -22.4, 1.2, { iris: '#c8842c' });
    // はなの 上の たてに うすい 刃の ような つの。つけねの 長さ 6.6（はなさきの 上 x −90.6〜−84）、たかさ 6.3、先は かなり とがる。
    // 前の ふちは 急に 立ち上がり、うしろの ふちは ゆるく 下がる（先は すこし うしろへ かたむく）。
    // （上が まるい ふくらんだ ひれ形に すると、目の 上の こぶと そろった あかい こぶ 2つに 見え、ディロフォサウルスや アロサウルスの とさかと
    // まぎれた。とがった 円すいに すると コーンや おかしに 見えた ので、うすい 板の 刃に して 前の ふちに 光の 線、うしろの ふちに かげを 入れる）
    // 色は つやを おさえた くすんだ あかだいだいで、つけねは はなさきの こい 色に とけこませる（つけねの 点は あたまの 上の ふちから 1.1 中）
    const hb = (x) => back(x) + 1.1;
    const hornPts = [
      [-90.6, hb(-90.6), 1], [-90.55, back(-90.55) - 0.2], [-90.4, back(-90.4) - 1.2], [-89.9, back(-89.9) - 3.6], [-89.1, back(-89.1) - 5.4],
      [-88.2, back(-88.2) - 6.3, 1],
      [-87.3, back(-87.3) - 4.9], [-86.1, back(-86.1) - 3], [-84.9, back(-84.9) - 1.2], [-84.2, back(-84.2) - 0.2], [-83.9, hb(-83.9), 1],
      [-87.3, hb(-87.3) + 0.3],
    ];
    // （ぬりは あたまの ふちの 0.3 下までで、その 下は すきとおらせる。しずめた つけねが あたまの 中で こい 四角に 見えない ように）
    const hg = ctx.createLinearGradient(-88, back(-88) - 6.3, -88, hb(-88));
    hg.addColorStop(0, '#a65838');
    hg.addColorStop(0.35, horn);
    hg.addColorStop(0.7, '#6a3e2a');
    hg.addColorStop(0.88, '#3e3024');
    hg.addColorStop(1, 'rgba(62,48,36,0)');
    shape(ctx, hornPts, hg, null);
    within(ctx, hornPts, () => {
      // うすい 板: 前の ふちの 光と、うしろの ふちの かげ
      stroke(ctx, [[-90, back(-90) - 1.6], [-89.4, back(-89.4) - 4.2], [-88.5, back(-88.5) - 5.8]], 'rgba(255,226,196,0.3)', 0.6);
      stroke(ctx, [[-87.6, back(-87.6) - 5], [-86.4, back(-86.4) - 3], [-85, back(-85) - 1]], 'rgba(40,20,10,0.3)', 0.9);
    });
    // （ふちの 線は あたまの ふちの 上に 出た ところだけ。しずめた つけねまで ひくと、つのが あたまに さしこんだ ように 見える）
    openEdge(ctx, hornPts, 1, 9, edge, 0.5);
    // 目の 前・上の 小さな こぶ: ひくく 長い 高まり（長さ 4・たかさ 1.3。はなの つのより すこし こい 色。つけねは しずめる）
    // （あたまの 上の ふちは ここで うしろへ 上がる ので、前の はしを ひくく して、ふちの 線は あたまの 上に 出た ところだけに する）
    const brow = [[-79.8, hb(-79.8), 1], [-79.6, back(-79.6) - 0.15], [-78.8, back(-78.8) - 0.7], [-77.6, back(-77.6) - 1.25], [-76.6, back(-76.6) - 1.2], [-75.9, back(-75.9) - 0.5], [-75.5, back(-75.5) - 0.05], [-75.4, hb(-75.4), 1], [-77.6, hb(-77.6) + 0.3]];
    shape(ctx, brow, lgrad(ctx, -77.6, back(-77.6) - 1.3, -77.6, hb(-77.6), ['#7c4028', '#683826', '#3e3024']), null);
    openEdge(ctx, brow, 1, 6, edge, 0.45);
    // 手前の うで（みじかく ずんぐり。むねの 中の かたから 出て、ひじから 先と 4本の ゆびは むねの 線より 下）
    stubArm(ctx, A.S, A.E, A.W, A.tips, { fill: '#725e48', soft: 'rgba(114,94,72,0)', edge, nail: '#22180e', wU: [2.5, 1.9], wF: [1.7, 1.3], wD: [0.7, 0.5], clawLen: 1.5 });

    theroClaws(ctx, D.nearH, D.toe);
  },
};

// ====================== トロオドン ======================
// もと: ヴェロキラプトル（dino3.js）と オルニトミムス（dino3.js。あしの 長い 組み方）。資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 75）: 全長 2〜2.5m、こしの 高さ 1m、40〜50kg。
// かるい からだに とても 長く ほそい あし（すねが ももより 長い: もも 0.32m・すね 0.4m・中足 0.26m）。はしるのが とくい。
// あたまは ほそながく（L の 1/9）、とても 大きな 目が 前を むく（両目で 見る ちから）。ほそい はなさきに 小さな ぎざぎざの 歯が たくさん。
// くびは すこし 長めの S字。うでには つばさの ような 羽（からだに そって たたむ）。第2指の かぎづめは もちあげるが、ヴェロキラプトル・デイノニクスより ずっと 小さい。
// しっぽは L の 5わりで まっすぐ、羽で おおう。からだも 羽（近い なかまの アンキオルニスなど から）。色は 図鑑で よく ある すな色に こげ茶の しま
const TROO = (() => {
  const nearH = ikLeg([-6, -22, 5], [24, 30, 19.5], [3.4, 2.1, 1.7], -27, -14, -1);
  const farH = ikLeg([-3, -23, 4.4], [24, 30, 19.5], [3, 1.9, 1.5], -1, -38, -1);
  const tail = [[2, -28], [20, -29.4], [38, -30.6], [55, -31.4], [70, -31.8], [80, -32]];
  return {
    nearH, farH, tail,
    body: [
      // あたま（ほそながい。目の まわりと のうの はいる うしろが ふくらむ）・ほそい はなさき・下あご
      { e: [-81, -48.2, 10, 3.6, 0.06] },
      { e: [-73.6, -49.2, 5.4, 5.2], k: 2.6 },
      { e: [-88.6, -46.8, 3.6, 2, 0.12], k: 1.6 },
      { e: [-81, -45.4, 9, 1.7, 0.1], k: 1.6 },
      ...chain([[-69, -48, 3.4], [-63.6, -45, 3.8], [-58.4, -39.6, 4.4], [-53, -33.6, 5.4], [-46, -28.8, 6.4]], 2.4),
      { e: [-36, -25.4, 11.2, 7.6, 0.14], k: 4 },
      { e: [-22, -26.6, 13, 7.4], k: 4 },
      { e: [-6, -28.2, 9, 7], k: 4 },
      { c: [2, -28, 5.2, 20, -29.4, 3.6], k: 4 },
      ...chain([[20, -29.4, 3.6], [38, -30.6, 2.7], [55, -31.4, 1.9], [70, -31.8, 1.2], [80, -32, 0.6]], 0.7),
      { e: [-8, -18.4, 5.8, 9.4, 0.3], k: 3 }, // もも
      ...chain(nearH, 1.8),
      { e: [nearH[1][0] + 1.6, nearH[1][1] + 4.6, 2.8, 6.4, -0.3], k: 2 }, // ふくらはぎ
      ...theroToes(nearH, 8.4),
    ],
    far: [...chain(farH, 1.6), ...theroToes(farH, 8)],
  };
})();
const troodon = {
  group: 'troodont', level: 3, similar: ['velociraptor', 'deinonychus', 'ornithomimus'],
  box: [-93, -56, 93, 41],
  draw(ctx) {
    const edge = '#2e2416';
    const D = TROO;
    const body0 = blob(D.body); // （うでの つけねの すきとおりは からだの 中だけ）
    const wing = (S, E, W, F, far) => foldedArm(ctx, S, E, W, F, {
      body: body0,
      n: 9, len: [15, 9], ang: [0.14, 0.42], w: 2.8,
      fill: far ? '#5a4630' : '#6e563a', fringe: far ? 'rgba(220,200,160,0.3)' : 'rgba(240,222,184,0.5)', edge: 'rgba(40,28,14,0.55)',
      bands: [[0.55, 0.7, far ? 'rgba(40,26,12,0.35)' : 'rgba(46,30,14,0.45)']],
      arm: far ? ['rgba(120,96,64,0)', '#7a6244'] : ['rgba(160,132,96,0)', '#a08460'], armEdge: edge, armW: [4.2, 3, 2.3, 1.8],
      coverts: far ? null : { fill: '#8a7050', fill2: '#9a8060' }, seed: far ? 6611 : 6612,
      fingers: far ? [[5.4, PI * 0.6, 0.75], [6.2, PI * 0.67, 0.8], [5, PI * 0.74, 0.7]] : [[5.8, PI * 0.58, 0.85], [6.8, PI * 0.65, 0.9], [5.4, PI * 0.72, 0.8]],
      nail: '#2a2016', clawLen: 2.4,
    });
    drawBiped(ctx, {
      shadow: [-36, 10], far: D.far, farGrad: [-20, ['#6a5a40', '#7a6a52', '#6e604c']], edge,
      farClaws: () => {
        theroClaws(ctx, D.farH, 8, { size: 0.65, nail: '#2a2016' });
        sickleHook(ctx, D.farH, 1.1, '#6e604c', '#2a2016', edge);
      },
      behind: () => {
        // しっぽの 羽（つけねの ほうから 先まで。こい しま）。からだより 先に 描いて、つけねを しっぽの 中に かくす
        tailFrond(ctx, D.tail, 0.22, 11, 11, 0.42, 2.7, '#8a7050', 'rgba(40,28,14,0.6)', { fringe: 'rgba(246,232,200,0.45)', bands: [[0.4, 0.58, 'rgba(46,30,14,0.5)']], tipLen: 13 });
        wing([-33, -25], [-25, -19.6], [-35, -16.4], [-39.2, -15.2], true);
      },
      body: D.body,
      skin: ['#6e5a3c', '#9a8058', '#c4aa80', '#efe2c6'],
      paint: () => {
        // のど・むね・おなかの うすい 色
        softOval(ctx, -33, -23, 34, 7.4, '244,236,214', [0.7, 0.66, 0.54, 0.22, 0]);
        stroke(ctx, [[-70, -44.6], [-63, -40.6], [-57.6, -34.6], [-52, -28.6]], 'rgba(244,236,214,0.45)', 2.4);
        // せなかと しっぽの こげ茶の しま（ふぞろい）
        const B = [[-74, -53], [-60, -46], [-46, -35], [-30, -33], [-6, -35], [20, -33], [50, -34], [80, -33]];
        bands(ctx, 6601, B, -58, 80, [3, 6.4], 'rgba(56,38,18,0.4)', { gap: [4.6, 9], w: [1.2, 3], lean: [0.4, 1.4] });
        // 目の うしろの こい すじ
        stroke(ctx, [[-71, -50.6], [-66, -49.6], [-61, -46.6]], 'rgba(56,38,18,0.4)', 1.2);
        bulge(ctx, -8, -24, 8, 'rgba(255,248,230,0.2)');
        bulge(ctx, -80, -50, 6, 'rgba(255,248,230,0.2)');
      },
      flow: (fx, fy) => (fx < -70 ? 0.15 : fx < -50 ? 0.9 : fy > -20 ? 1.35 : 0.16),
      seed: 6602, strands: [300, 200], strandLen: 3, dark: 'rgba(50,34,16,0.4)', light: 'rgba(255,246,224,0.3)',
      scaly: { legs: [D.nearH], y0: D.nearH[2][1] - 1, fill: 'rgba(140,122,96,0.94)', line: 'rgba(50,38,22,0.42)' },
      front: () => {
        theroClaws(ctx, D.nearH, 8.4, { size: 0.7, nail: '#2a2016' });
        // 第2指の 小さな かぎづめ（もちあげる。弧の 半径 1.25 ＝ デイノニクス（2.2）の 半分 ちょっと）。
        // （まっすぐな sickle の つめは 長さが デイノニクスと かわらない ほそい とげに 見えた ので、みじかい かぎに した）
        sickleHook(ctx, D.nearH, 1.25, '#8c7a60', '#2a2016', edge);
        featherTufts(ctx, [[-68, -52.4], [-62, -49], [-57, -43]], 1.8, 2, -0.2, '#8a7050', 'rgba(40,28,14,0.45)', 6603);
        featherTufts(ctx, [[-2, -25], [-0.6, -20], [-2.4, -15]], 1.8, 2.2, PI * 0.15, '#a48a64', 'rgba(40,28,14,0.45)', 6604);
        wing([-38, -26], [-29, -20], [-40.4, -16.4], [-44.6, -15], false);
        // 口（とじる。小さな 歯の 先）・はなの あな
        const rt = seeded(6605);
        for (let k = 0; k < 11; k++) {
          const tx = -90.4 + k * 1.6 + rt() * 0.2;
          shape(ctx, [[tx - 0.3, -45.6], [tx + 0.05, -45.6 + 0.6, 1], [tx + 0.32, -45.5]], '#f4ecd8', 'rgba(60,44,24,0.5)', 0.12);
        }
        stroke(ctx, [[-91.6, -45.8], [-86, -45.8], [-80, -45.6], [-74.4, -45.8], [-71.6, -45.4]], '#2a1c0c', 0.5);
        shape(ctx, ell(-89.6, -48.2, 0.7, 0.42, 10, -0.2), '#20160a', null);
        // とても 大きな 目（前を むく。目の まわりの ほねの ふちと、前よりの ひとみ）
        const [ex, ey, er] = [-75.4, -50, 2.5];
        stroke(ctx, [[ex - er * 1.4, ey - er * 0.8], [ex - er * 0.2, ey - er * 1.35], [ex + er * 1.2, ey - er * 0.9]], 'rgba(46,30,14,0.4)', 0.9);
        disc(ctx, ex, ey, er * 1.14, 'rgba(46,30,14,0.85)');
        disc(ctx, ex, ey, er, '#d8a43c');
        within(ctx, ell(ex, ey, er, er, 20), () => {
          ctx.fillStyle = rgrad(ctx, ex, ey, er, ['rgba(120,70,10,0)', 'rgba(120,70,10,0)', 'rgba(120,70,10,0.45)']);
          ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
        });
        disc(ctx, ex - er * 0.22, ey + er * 0.04, er * 0.56, '#120c06');
        disc(ctx, ex - er * 0.5, ey - er * 0.4, er * 0.2, 'rgba(255,255,255,0.85)');
        stroke(ctx, [[ex - er * 1.05, ey - er * 0.35], [ex - er * 0.3, ey - er * 1.05], [ex + er * 0.7, ey - er * 0.85]], 'rgba(40,28,14,0.6)', 0.45);
      },
    });
  },
};

// ====================== デイノケイルス ======================
// 2014年の 発表（Lee ほか。北海道大学を ふくむ 国際チーム）の すがた。資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 16.4）: 全長 11m、高さ 4.5〜5m、6.4t。
// あたまは 大きく（1m。L の 1/11）長く ひくい。歯の ない 平たい カモの ような くちばしと、とても ふかい 下あご。くびは 長い S字で 前へ。
// うでは とても 長く（2.4m）、前へ たれる。3本の ゆびの つめは 20cm で、先が まるく すこし まがる（テリジノサウルスの ような 長い かまでは ない）。
// せなかの ほねの とげが 長く のびて、うしろの せなか〜こしの 上が いちばん 高い 「ほ（こぶ）」に なる（前と うしろへ なだらかに 下がる。皮の ほ か バイソンの ような こぶ かは わからない）。
// こしと おなかは 大きく、あしは 大きさの わりに みじかく 太い（もも 1.32m・すね 1.2m・中足 0.6m）。足の ゆびの 先は ひらたく まるい ひづめの よう。
// しっぽは みじかめで 先の ほねが くっつく（羽の おうぎが あった らしい）。からだは 羽（オルニトミムスの なかまから）、うでに 長い 羽。
// からだは すこし 前に かたむけて 2本あしで あるく。色は 図鑑で よく ある だいだいがかった 茶色に うすい おなか、ほは こい あかちゃ
const DEINOCH_SAIL = [[-34, -10], [-30, -18], [-22, -27], [-12, -34.6], [-2, -40], [8, -43], [16, -42.4], [24, -37.4], [30, -29], [34, -20], [34, -12], [0, -8]];
const DEINOCH = (() => {
  const nearH = ikLeg([6, -8, 10], [21.7, 19.7, 9.8], [7, 4.6, 3.8], -9, -18, -1);
  const farH = ikLeg([9, -9, 9], [21.7, 19.7, 9.8], [6.4, 4.2, 3.4], 18, -34, -1);
  const tail = [[24, -16], [38, -16.4], [51, -16], [62, -15.4], [70, -15]];
  return {
    nearH, farH, tail,
    body: [
      // あたま（長く ひくい）・平たい くちばし・ふかい 下あご
      { e: [-73, -42, 7.4, 3.8, 0.04] },
      { e: [-82, -41, 7.4, 2.7, 0.03], k: 2.4 },
      { e: [-89.2, -40.4, 3.4, 2.2], k: 1.8 },
      { e: [-77, -37.2, 9.4, 3.4, -0.06], k: 2.4 },
      // くび（長い S字。前へ）
      ...chain([[-66, -40.6, 4.4], [-58, -38.6, 4.8], [-51.6, -33, 5.8], [-46.6, -24.6, 7.4], [-40, -15, 9.4]], 3.4),
      // むね・どう（大きい）・おなか・こし
      { e: [-28, -4, 14, 13, 0.25], k: 7 },
      { e: [-10, -9, 21, 14, 0.04], k: 8 },
      { e: [-8, 0, 17, 11], k: 7 },
      { e: [10, -13, 13, 11.4], k: 8 },
      // せなかの ほ（こし の 上が いちばん 高い）
      { p: DEINOCH_SAIL, k: 3 },
      // しっぽ（みじかめ）
      { c: [20, -14, 10.4, 38, -16.4, 7], k: 6 },
      ...chain([[38, -16.4, 7], [51, -16, 4.8], [62, -15.4, 3], [70, -15, 1.6]], 0.8),
      // 手前の うしろあし（太い もも・みじかく 太い すね）
      { e: [3, 4, 11.4, 14.4, 0.25], k: 6 },
      ...chain(nearH, 3),
      { e: [nearH[1][0] + 2.8, nearH[1][1] + 5.6, 5.6, 8.2, -0.35], k: 3 },
      ...hoofToes(nearH, 9.4),
    ],
    far: [...chain(farH, 2.6), ...hoofToes(farH, 8.8)],
  };
})();
const deinocheirus = {
  group: 'ornithomim', level: 2, similar: ['therizinosaurus', 'ornithomimus', 'spinosaurus'],
  box: [-93, -46, 91, 41],
  draw(ctx) {
    const edge = '#2e1a0c';
    const D = DEINOCH;
    // とても 長い うで（かた → ひじ → 手くび → 手。前へ たれる）と 長い 羽・3本の ゆびの まるい つめ
    const body0 = blob(D.body); // （うでの つけねを すきとおらせる はんい。blob は 同じ 部品なら 作りなおさない）
    const arm = (S, E, W, F, far) => foldedArm(ctx, S, E, W, F, {
      body: body0,
      // うでの 羽: 手くびの あたりが いちばん 長く（10.5）、手の 先と ひじへ みじかく。長さと むきを ふぞろいに して、となりと かさねる
      // （同じ 羽が ならぶと くしや ムカデの あしに 見えた）。ふちの 線は うすく
      n: 15, len: [6, 9.4], lenAt: (t) => 10.5 * Math.max(0.34, 1 - Math.abs(t - 0.4) * 1.15), jit: 0.5, ang: [1.2, 0.95], w: 2.8, bend: -0.3, tip: 0.3, ew: 0.22,
      fill: far ? '#6a3e1c' : '#8a5428', fringe: far ? 'rgba(230,190,140,0.24)' : 'rgba(246,214,170,0.36)', edge: 'rgba(40,20,8,0.3)',
      arm: far ? ['rgba(130,80,40,0)', '#7a4a24'] : ['rgba(176,112,58,0)', '#b07440'], armEdge: edge, armW: [6.4, 4.4, 3.4, 2.8],
      coverts: null, seed: far ? 6711 : 6712,
      fingers: far ? [[5.6, PI * 0.44, 1.5], [6.4, PI * 0.56, 1.6], [5.2, PI * 0.68, 1.4]] : [[6.2, PI * 0.42, 1.8], [7.2, PI * 0.55, 1.9], [5.8, PI * 0.68, 1.7]],
      nail: '#2a1a0e', clawLen: 1.9, blunt: true,
    });
    drawBiped(ctx, {
      shadow: [-22, 30], far: D.far, farGrad: [-10, ['#6a4020', '#5a3a22', '#4e3420']], edge,
      farClaws: () => hoofToeNails(ctx, D.farH, 8.8, '#3a2a1c'),
      behind: () => {
        // しっぽの 先の 羽の おうぎ（先の ほねの まわりに ひらく）
        tailFrond(ctx, D.tail, 0.6, 5, 13, 0.62, 3.6, '#8a5428', 'rgba(40,20,8,0.6)', { fringe: 'rgba(246,214,170,0.45)', tipLen: 17, grow: 0.3 });
        arm([-26, -6], [-28, 9.6], [-35.9, 19.9], [-38.7, 23.2], true);
      },
      body: D.body,
      skin: ['#7a4a22', '#a86a34', '#cc9860', '#f0dcb8'],
      wide: 4,
      paint: () => {
        // ほ: 上へ こい あかちゃ（羽の ある 皮）
        softOval(ctx, 3, -42, 46, 26, '100,44,18', [0.85, 0.8, 0.64, 0.32, 0]);
        // のど・むね・おなかの うすい 色
        // （四角に ぬると 左右の はしが たての さかいめに 見えたので、おなかの まるみに そう だえんで ぼかす）
        softOval(ctx, -20, 9, 28, 10, '244,226,196', [0.65, 0.62, 0.5, 0.2, 0]);
        // 手前の うでの かげ（うでの うしろの ふちに そって むねと おなかに おちる。うでが からだの 前に ある ことを 見せ、
        // うでの うしろの ふちが ただの 色の さかいめに 見えない ように）
        stroke(ctx, [[-24, -4], [-25.6, 3], [-28.4, 10.6]], lgrad(ctx, -24, -4, -28.4, 10.6, ['rgba(70,32,10,0)', 'rgba(70,32,10,0.2)', 'rgba(70,32,10,0.22)']), 3.4);
        stroke(ctx, [[-64, -35.4], [-57, -33.4], [-52.6, -27.4], [-48.6, -19], [-44, -10]], 'rgba(244,226,196,0.34)', 3);
        // せなかと しっぽの ふぞろいな こい まだら
        const rb = seeded(6701);
        for (let k = 0; k < 12; k++) shape(ctx, ell(-30 + rb() * 96, -18 + rb() * 8 + Math.max(0, rb() * 4), 1.8 + rb() * 3, 1 + rb() * 0.8, 8, (rb() - 0.5) * 0.5), 'rgba(70,32,12,0.28)', null);
        bulge(ctx, 2, 2, 14, 'rgba(255,240,214,0.18)');
        bulge(ctx, 8, -32, 12, 'rgba(255,220,180,0.14)');
        bulge(ctx, -78, -43, 6, 'rgba(255,240,214,0.2)');
        ctx.fillStyle = rgrad(ctx, -14, 10, 18, ['rgba(60,28,10,0.2)', 'rgba(60,28,10,0)']);
        ctx.fillRect(-34, -8, 40, 36);
      },
      // 羽の ながれ（くびは うしろ下、せなか・ほは うしろ、ももは 下）
      flow: (fx, fy) => (fx < -64 ? 0.1 : fx < -38 ? 0.95 : fy > 6 ? 1.35 : fy < -24 ? 0.5 : 0.2),
      seed: 6702, strands: [420, 280], strandLen: 4.4, dark: 'rgba(60,26,8,0.4)', light: 'rgba(255,236,206,0.3)',
      scaly: { legs: [D.nearH], y0: D.nearH[2][1] - 1, fill: 'rgba(110,84,64,0.94)', line: 'rgba(40,26,14,0.45)' },
      front: () => {
        hoofToeNails(ctx, D.nearH, 9.4, '#4a3524');
        // ふさふさの ふち（くびの うしろ・ほの 上・ももの うしろ・おなかの 下）
        featherTufts(ctx, [[-62, -44], [-55, -40], [-50, -34], [-46, -27]], 2, 2.6, -0.3, '#8a5428', 'rgba(40,20,8,0.45)', 6703);
        featherTufts(ctx, [[-22, -27.4], [-12, -35], [-2, -40.4], [8, -43.4], [16, -42.8], [24, -37.8], [30, -29.6]], 2.4, 1.9, -0.5, '#74401c', 'rgba(40,16,6,0.35)', 6704);
        featherTufts(ctx, [[15, -2], [16, 6], [13, 13]], 2, 2.8, PI * 0.15, '#9a6232', 'rgba(40,20,8,0.45)', 6705);
        // 手前の うで（ひじは すこし だけ まげ（27°）、前うでは 前・下へ たらす。手と つめの 先は ひざの 高さ（y 30〜32）までで、地面には つけない
        // （ひじを 47° まげて 前うでを ねかせると ふつうの じゅうきゃくるいの うでに 見え、のばして 下げると 手を ついて あるく ように 見えた））
        arm([-32, -6], [-35, 10], [-42.9, 20.3], [-45.7, 23.6], false);
        // くちばし（歯の ない 平たい カモの ような くちばし。先は まるく ひろい）と ふかい 下あごの 口の 線
        const bill = [[-80.6, -43.2], [-86.4, -43], [-90.8, -42.2], [-92.8, -40.2], [-92.4, -38], [-89.6, -36.6], [-84.6, -36.4], [-80.4, -37]];
        shape(ctx, bill, lgrad(ctx, -93, -43, -80, -37, ['#6a5c4a', '#9a8a70', '#8a785e']), null);
        within(ctx, bill, () => stroke(ctx, [[-91.4, -41.4], [-88, -42.4], [-84, -42.6]], 'rgba(255,246,226,0.4)', 0.8));
        openEdge(ctx, bill, 0, bill.length - 1, edge, 0.5);
        stroke(ctx, [[-92.6, -39], [-88, -39], [-83, -38.6], [-78, -38.4], [-72.6, -38.8], [-69, -39.8]], 'rgba(30,16,6,0.85)', 0.55);
        stroke(ctx, [[-84, -34.6], [-78, -33.8], [-72, -34.4]], 'rgba(60,28,10,0.3)', 0.5);
        shape(ctx, ell(-83.4, -41.2, 1.1, 0.55, 10, 0.05), 'rgba(30,20,10,0.75)', null);
        dinoEye(ctx, -71.4, -43, 1.2, { iris: '#b8782c' });
      },
    });
  },
};

// ====================== シノサウロプテリクス ======================
// もと: コンプソグナトゥス（dino3.js）の 組み方。資料の 数字（全長 L ＝ 182 として 描く。1cm ≒ 1.8）: 全長 1m くらい（大きい もので 1.07m）、0.5〜0.6kg。
// あたまは 小さく（L の 1/12）はなさきが 長い（小さな 歯）。うでは みじかく、おやゆびに 大きな つめ。あしは ほそく 長い。
// しっぽは とても 長い（ほねが 64こ。じゅうきゃくるいで いちばん 長く、全長の 6わり ＝ あたまと からだの 1.5ばい）。
// からだは みじかい ふわふわの 毛の ような はね（つばさの はねは ない）で おおわれ、くび・せなか・しっぽの 上で ひくい たてがみの ように ならぶ。
// 色は 化石の メラノソームから わかって いる（2010年・2017年）: せなかは 赤茶色、おなかは 白っぽい（かげを 消す ぬりわけ）、目を とおる こい 茶色の マスク、
// しっぽは 赤茶色と 白の わの しま。しっぽを まっすぐ うしろへ のばして あるく
const SINO = (() => {
  const nearH = ikLeg([-32, 3, 3], [13.4, 16.6, 9.8], [2.2, 1.4, 1.1], -44, -14, -1);
  const farH = ikLeg([-30, 2, 2.7], [13.4, 16.6, 9.8], [2, 1.3, 1], -25, -40, -1);
  // しっぽ（つけねは こしの ふかさの 半分 ちかく、先へ ゆっくり ほそく。ものさしの ような まっすぐな ぼうに 見えた ので、
  // 太く して、なかほどが すこし 上がり 先が すこし 下がる ゆるい 弓なりに する）
  const tail = [[-30, -0.6, 4.4], [-12, -2.3, 4.1], [8, -3.8, 3.6], [28, -4.8, 3], [48, -5.2, 2.4], [66, -4.9, 1.8], [80, -4.2, 1.2], [91, -3.3, 0.6]];
  return {
    nearH, farH, tail,
    body: [
      { e: [-84.6, -10.4, 7.4, 2.9, 0.06] }, // はなさきの 長い あたま（見える ように すこし 大きめ: L の 1/11）
      { e: [-78.6, -11.2, 4, 3.9], k: 2 },
      { e: [-84.6, -8, 6.8, 1.4, 0.1], k: 1.2 },
      ...chain([[-76, -10.6, 2.6], [-71, -8.4, 2.9], [-66.4, -4.8, 3.3], [-62, -1, 4.2]], 1.8),
      { e: [-54, 1, 7.6, 5.4, 0.12], k: 3 },
      { e: [-44, 0.4, 8.6, 5.4], k: 3 },
      { e: [-34, -0.4, 6, 5], k: 3 },
      ...chain(tail, 1),
      { e: [-34, 6, 4.2, 6.6, 0.3], k: 2.4 }, // もも
      ...chain(nearH, 1.3),
      { e: [nearH[1][0] + 1, nearH[1][1] + 3, 1.8, 4, -0.3], k: 1.2 },
      ...theroToes(nearH, 5.6),
    ],
    far: [...chain(farH, 1.1), ...theroToes(farH, 5.2)],
  };
})();
// しっぽの しま（赤茶色 ↔ 白）の さかいの x（つけね → 先）。つけねの ほうは 赤茶の おびが 白より ずっと ひろく（6.6〜8 ↔ 3〜4）、
// 先へ いくほど 同じ くらいの はばに なる（4〜5.5）。はばは ふぞろいに して、ふみきりの ぼうや バーコードの ような 同じ くりかえしに しない
const SINO_RINGS = (() => {
  const r = seeded(6801);
  const out = [];
  let x = -14;
  let white = true;
  while (x < 92) {
    const t = Math.max(0, Math.min(1, (x + 14) / 100));
    const w = white ? 3 + t * 1.3 + r() * 1.1 : 6.6 - t * 2.4 + r() * 1.5;
    out.push([x, x + w, white]);
    x += w;
    white = !white;
  }
  return out;
})();
const sinosauropteryx = {
  group: 'compso', level: 3, similar: ['compsognathus', 'microraptor', 'archaeopteryx'],
  box: [-93, -17, 93, 41],
  draw(ctx) {
    const edge = '#3a1e0c';
    const D = SINO;
    const ginger = '#b0642c';
    const white = '#f2ebe0';
    const ringAt = (x) => SINO_RINGS.find(([a, b]) => x >= a && x < b);
    const isWhite = (x) => { const g = ringAt(x); return g ? g[2] : false; };
    drawBiped(ctx, {
      shadow: [-54, -16], far: D.far, farGrad: [0, ['#6a3a1c', '#7a5a44', '#6a5040']], edge,
      farClaws: () => theroClaws(ctx, D.farH, 5.2, { size: 0.42, nail: '#2a1a0e' }),
      behind: () => {
        // むこうの うで（みじかい）と おやゆびの つめ
        limb(ctx, [-50, 2.4], [-49, 6.4], 2.2, 1.6, '#7a4220', edge, 0.35);
        limb(ctx, [-49, 6.4], [-51.6, 8.2], 1.6, 1.2, '#7a4220', edge, 0.35);
        claw(ctx, [-52, 8.4], PI * 0.78, 2.4, 0.8, '#2a1a0e', 'rgba(20,10,4,0.75)', -0.4);
      },
      body: D.body,
      skin: ['#8a4a1e', ginger, '#d89a62', '#f4ece0'],
      wide: 2.2, // ほそい しっぽが まわりの かげで ぼう（つつ）に 見えない ように、ふちの かげを せまく
      paint: () => {
        // おなかの 白（のど → むね → はら → しっぽの 下）。さかいは ぼかす
        softOval(ctx, -56, 7.4, 27, 9.4, '244,238,228', [0.95, 0.95, 0.85, 0.4, 0]);
        stroke(ctx, [[-82, -7.6], [-76, -7], [-71, -5], [-66.6, -1.6], [-61, 3.4]], 'rgba(244,238,228,0.9)', 2.6);
        // しっぽの わの しま（赤茶色 ↔ 白。面で ぬる。さかいは すこし ななめで、はば 0.9 ずつ ぼかす＝ふわふわの 毛の さかい）
        // （ななめの さかいの 線に そって ぼかす ため、グラデーションの むきを さかいの 線に 直角に する）
        const rs = seeded(6807);
        const wc = '242,235,224';
        for (const [a, b, w] of SINO_RINGS) {
          if (!w) continue;
          const sl = -(0.1 + rs() * 0.12); // さかいの かたむき（上が うしろへ）
          const pad = 0.9;
          const L = b - a + pad * 2;
          const yc = -3;
          const x0 = a - pad;
          const k = L / (1 + sl * sl);
          const g = ctx.createLinearGradient(x0, yc, x0 + k, yc - sl * k);
          const e = pad / L;
          g.addColorStop(0, `rgba(${wc},0)`);
          g.addColorStop(e * 1.7, `rgba(${wc},0.96)`);
          g.addColorStop(1 - e * 1.7, `rgba(${wc},0.96)`);
          g.addColorStop(1, `rgba(${wc},0)`);
          shape(ctx, [[x0 + sl * -9, -12], [b + pad + sl * -9, -12], [b + pad + sl * 7, 4], [x0 + sl * 7, 4]], g, null);
        }
        // （しっぽの 上の 光・下の かげの すじは 入れない。すじを 入れると かたい ぼうに 見えた。まるみは volume の ふちの かげだけ）
        // 目を とおる こい 茶色の マスク（はなさきの うしろ → 目 → 目の うしろ）
        shape(ctx, [[-89.4, -10.4], [-85, -12.2], [-79, -13.4], [-74.6, -12.6], [-71.6, -10.4], [-72.6, -8.6], [-77, -9], [-82, -9.2], [-88, -9.2]], 'rgba(48,20,6,0.92)', null);
        bulge(ctx, -46, -2, 8, 'rgba(255,240,220,0.2)');
        bulge(ctx, -83, -11.6, 3, 'rgba(255,240,220,0.2)');
      },
      // ふわふわの 毛の ような はね（みじかい すじ。くびは うしろ下、からだと しっぽは うしろ、ももは 下）
      flow: (fx, fy) => (fx < -74 ? 0.15 : fx < -60 ? 0.85 : fy > 4 && fx < -24 ? 1.3 : 0.05),
      seed: 6803, strands: [420, 260], strandLen: 1.8, dark: 'rgba(80,36,10,0.4)', light: 'rgba(255,248,236,0.35)',
      scaly: { legs: [D.nearH], y0: D.nearH[2][1] - 1, fill: 'rgba(130,96,72,0.94)', line: 'rgba(50,30,14,0.42)' },
      front: () => {
        theroClaws(ctx, D.nearH, 5.6, { size: 0.45, nail: '#2a1a0e' });
        // くび・せなか・しっぽの 上の ひくい たてがみ（ふわふわの 毛の ような はね。しっぽでは しまの 色）
        // （しっぽと 同じ ほそい 毛の ふさで。羽の ふさの 形だと ほのおや 木の 葉に 見えた）
        fuzzFringe(ctx, [[-77, -14], [-71, -11.6], [-66, -8.4], [-60, -5.6], [-52, -5.2], [-44, -5.4], [-36, -5.6], [-28, -4.8]], (x) => (x < -60 ? -0.8 : -0.48), 1.8, (x) => (x < -72 ? '#8a4a1e' : '#a8602a'), 6804);
        // しっぽの 上と 下の ふわふわ（しっぽ ぜんぶ。しまの 色。ほそい 毛を たくさん 出して、りんかくの 線を やわらかく ぼかす）と、先の ふさ
        const ringCol = (light, dark) => (x) => (x > -15 && isWhite(x) ? light : dark);
        const tl = D.tail.length;
        const tailEdge = (side) => resample(D.tail.map(([x, y, r]) => [x, y + side * r * 0.86]), 60);
        fuzzFringe(ctx, tailEdge(-1), (x) => -0.62 + Math.min(1, Math.max(0, (x + 20) / 110)) * 0.4, 2.2, ringCol('#efe8dc', '#a8602a'), 6806);
        fuzzFringe(ctx, tailEdge(1).filter(([x]) => x > -26), (x) => 0.7 - Math.min(1, Math.max(0, (x + 20) / 110)) * 0.42, 2, ringCol('#e6ddd0', '#94501f'), 6802);
        const [tx, ty] = D.tail[tl - 1];
        fuzzFringe(ctx, [[tx - 2.4, ty - 0.4], [tx - 0.6, ty - 0.1], [tx - 0.2, ty + 0.4], [tx - 2.4, ty + 0.6]], (x, y) => (y - ty) * 0.5, 3, ringCol('#efe8dc', '#a8602a'), 6810, { step: 0.3 });
        // ももの 前の ふちの みじかい ふわふわ（おなかの 色。うすく）
        for (const [fx, fy, a] of [[-37.6, 3.6, 2.2], [-38.2, 6.2, 2.0], [-38.4, 8.8, 1.9]]) stroke(ctx, [[fx + 0.6, fy - 0.2], [fx + 0.6 + Math.cos(a) * 1.4, fy + Math.sin(a) * 1.4]], 'rgba(244,238,228,0.55)', 0.3);
        // 手前の うで（みじかい。おやゆびの 大きな つめ）。前うでは おなかと 同じ うすい 色。
        // 上うでは からだの 色（上が 赤茶・下が うすい 色）で、かたの ほうは むねに とけこませ（ふちの 線なし）、ふちは ふわふわ
        // （うすい クリーム色の ぼうを むねに はると、ほねか チョークに 見えた ため）
        limb(ctx, [-52, 7.6], [-55, 9.6], 1.6, 1.4, '#d8c0a0', edge, 0.35);
        const upArm = blob(chain([[-53.8, 1.4, 2.4], [-52, 7.6, 1.8]], 1));
        shape(ctx, upArm, lgrad(ctx, -53.8, 1.4, -52, 9.4, ['rgba(176,100,44,0)', 'rgba(176,100,44,0.92)', '#c08048', '#d8c0a0']), null);
        within(ctx, upArm, () => {
          stroke(ctx, [[-55.6, 4.2], [-54.6, 6.6], [-53.4, 8.8]], 'rgba(242,234,222,0.7)', 1.2);
          plumage(ctx, upArm, () => 1.5, 6809, { n: 30, len: 1.4, w: 0.3, color: 'rgba(80,36,10,0.32)' });
        });
        fuzzFringe(ctx, [[-51.6, 3.6], [-50.6, 5.6], [-50.6, 7.6]], PI * 0.12, 1.4, () => 'rgba(176,100,44,0.85)', 6808, { w: 0.32, inset: 0.4 });
        fuzzFringe(ctx, [[-55.8, 4], [-55.4, 6.4], [-54.2, 8.2]], PI * 0.9, 1.2, () => 'rgba(236,226,210,0.85)', 6811, { w: 0.3, inset: 0.4 });
        claw(ctx, [-55.4, 9.6], PI * 0.8, 3, 0.95, '#2a1a0e', 'rgba(20,10,4,0.8)', -0.42);
        claw(ctx, [-55, 10.4], PI * 0.6, 1.6, 0.6, '#2a1a0e', 'rgba(20,10,4,0.75)', -0.34);
        // 口（とじる。小さな 歯の 先）・はなの あな・目
        for (let k = 0; k < 9; k++) shape(ctx, [[-90.8 + k * 1.6, -8.65], [-90.45 + k * 1.6, -8.1, 1], [-90.1 + k * 1.6, -8.6]], '#f4ecd8', 'rgba(60,40,20,0.5)', 0.1);
        stroke(ctx, [[-91.8, -8.7], [-86, -8.8], [-81, -8.6], [-76.4, -8.9]], '#2a1408', 0.42);
        shape(ctx, ell(-90, -11, 0.6, 0.36, 10, -0.2), '#1a0c04', null);
        dinoEye(ctx, -78.6, -11.4, 1.15, { iris: '#c8902e', lid: 'rgba(20,8,2,0.9)', brow: 'rgba(30,12,4,0.3)' });
      },
    });
  },
};

// ====================== アーケオプテリクス（シソチョウ） ======================
// とりの なかま（鳥群）の 古い もの で、きょうりゅう（じゅうきゃくるい）でも ある。資料の 数字（全長 L ＝ 166 として 描く。1cm ≒ 3.3）:
// 全長 50cm くらい（カラス くらい）、つばさを ひろげて 60〜70cm、0.5kg。あごに 歯が ある（くちばしは ない）。目は 大きい。
// つばさには 左右で はばの ちがう 長い かざきり羽と、前の ふちから 出る 3本の ゆび（それぞれ かぎづめ）。三列風切が つばさと からだの すきまを うめる（シカゴ標本 2025年）。
// しっぽは ほねが 長く（全長の 半分）、つけねから 先まで 左右 1対ずつの 長い 羽が ならび、木の 葉の ような しっぽに なる（ミクロラプトルは 先だけの おうぎ）。
// あしの ほね: もも 5.3cm・すね 7cm・中足 3.5cm。ももと すねは 羽で おおう（ズボンの よう）。足は ゆび 4本、第2指の つめが すこし 大きい。
// 色: つばさの 羽の 化石は くろ（つやの ない くろ、2020年）とされる（先だけ くろい という 説も ある）→ 図鑑で よく ある くろい つばさに こげ茶の からだ。
// すがた: 地面に 立ち、つばさを 半分 ひらいて せなかの 上へ 上げる（ゆび・かざきり羽・しっぽの 羽が ぜんぶ 見える すがた）。
// （たたんだ つばさでは かげが ただの 小さな じゅうきゃくるいに なり、いちばんの 見分けポイントの「とりの つばさ」が 見えなかった。
// ミクロラプトルの まっすぐ 上へ 立てた つばさと ちがい、こちらは うしろへ ながれる 三角の つばさに して 見分ける）
// くびは みじかめで 羽で 太く、あたまは はなさき → 目の うしろへ ゆるく 上がる 三角（ずがいの 上に だんを 作らない。だんが あると イヌや アヒルの かおに 見えた）。
// すねは 羽で 太く（ズボン）、羽の ない ところは 中足と ゆびだけに 見せる（とりの あし）。
// あしは とりの ように すこし かがめる（こしの 高さ 41 ≒ 12cm）。中足は 3.5cm を 見える ように 2.9cm に みじかく した（長いと ラプトルの ような 竹馬の あしに 見えた）
const ARCHAEO = (() => {
  const nearH = ikLeg([-16, -1, 3.8], [18, 23.8, 9.6], [3.2, 1.8, 1.3], -25, -12, -1);
  const farH = ikLeg([-14, -2, 3.4], [18, 23.8, 9.6], [2.9, 1.7, 1.2], -8, -30, -1);
  const tail = [[-12, -5.4], [6, -6.6], [24, -7.6], [42, -8.2], [58, -8.6], [72, -8.8]];
  return {
    nearH, farH, tail,
    body: [
      // あたま（はなさきから 目の うしろへ ゆるく 上がる 三角。目は 大きく、あごに 歯）
      // （長さ 18 ＝ 5.5cm、目の ところの たかさ 8.6。はなさきは とがらせすぎない（ほそく とがると くちばしに 見えた））
      { p: [[-72.6, -24.4], [-71.8, -25.9], [-68, -27.3], [-63.6, -29], [-59.6, -30.4], [-56.6, -30.4], [-54.4, -28.8], [-53.8, -25.6], [-56.2, -22.4], [-61.4, -21.5], [-67, -21.9], [-71.4, -22.8]], k: 1.2 },
      // くび（みじかめで 太い。羽で おおわれて むねへ なだらかに つづく）
      ...chain([[-56.6, -24.4, 4.2], [-53.8, -20.2, 5], [-50.8, -15.8, 6.2], [-47.6, -11.4, 7.4]], 2.6),
      // むね（まるく ふかい とりの むね）・どう・こし
      { e: [-41.4, -7.2, 9.8, 8.6, 0.1], k: 4 },
      { e: [-28, -4.8, 11, 7.4], k: 4 },
      { e: [-16, -5.4, 7.6, 6.6], k: 4 },
      // しっぽ（ほそく 長い ほね。まっすぐ うしろへ）
      { c: [-12, -5.4, 4.4, 6, -6.6, 2.6], k: 3 },
      ...chain([[6, -6.6, 2.6], [24, -7.6, 2], [42, -8.2, 1.5], [58, -8.6, 1.1], [72, -8.8, 0.7]], 0.6),
      // 手前の うしろあし（もも・ふくらはぎ）
      { e: [-18, 3, 5.6, 8.4, 0.3], k: 3 },
      ...chain(nearH, 1.6),
      { e: [nearH[1][0] + 1.6, nearH[1][1] + 4.6, 2.8, 6.4, -0.3], k: 2 },
      ...theroToes(nearH, 6),
    ],
    far: [...chain(farH, 1.4), ...theroToes(farH, 5.6)],
  };
})();
// 半分 ひらいた つばさ（dino3.js の raisedWing を もとに した。ミクロラプトルの 上へ 立てた つばさとは 形を かえる）。
// S = かた（むねの 中）、E = ひじ（かたの うしろ上）、W = 手くび（つばさの いちばん 前・上の かど）、F = 手の 先（手くびの うしろ上）。
// かざきり羽: 初列（手 F→W）は うしろへ ほぼ 水平に ながれ（先が つばさの 先）、次列（前腕 W→E）は うしろ下へ、
// 三列（うでの つけね E→S）は うしろへ ねて せなかに かかる（つばさと からだの すきまを うめる。シカゴ標本 2025年）。
// じゅん: 羽 → まく（羽で おおわれた ひふ）と うで → おおい羽 → 前の ふち → ゆび。かたの ほうは からだの 色に ぼかす（つなぎめを 出さない）。
// o = { prim, aPrim, sec, aSec, tert, aTert: [手の 先がわ, ひじがわ], w, fill, fringe, edge, arm: [かたの 色, うでの 色], front, body（からだの りんかく。この 中だけ かたを すきとおらせる）,
//   fingers: [[長さ, むき, 太さ], …], fingerFill, nail, clawLen, shaft }
function halfWing(ctx, S, E, W, F, o) {
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const row = (A, B, n, lens, angs, w, bend, shaft) => {
    for (let i = n - 1; i >= 0; i--) {
      const t = i / (n - 1);
      const b = lerp(A, B, t);
      const l = lens[0] + (lens[1] - lens[0]) * t;
      const a = angs[0] + (angs[1] - angs[0]) * t;
      const Bf = feather(ctx, [b[0] - Math.cos(a) * 1.2, b[1] - Math.sin(a) * 1.2], [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], w, o.fill, o.edge, { tip: 0.4, fringe: o.fringe, fringeW: 0.32, base: 0.85, bend });
      // じくは 前の ふちに よせて ひく（はばの せまい 前の はね と ひろい うしろの はね ＝ 左右で はばの ちがう かざきり羽）
      if (shaft) stroke(ctx, [Bf.f.at(Bf.f.L * 0.1, -w * 0.18), Bf.f.at(Bf.f.L * 0.55, bend * 0.9 - w * 0.22), Bf.f.at(Bf.f.L * 0.95, -w * 0.05)], shaft, 0.25);
    }
  };
  // 三列風切は ひじの ちかくだけ（かたの ほうまで ならべると、うでの ない ところに 羽の おうぎが ういて 見えた）
  row(E, lerp(E, S, 0.35), 3, o.tert, o.aTert, o.w * 1.05, -0.3, null);
  row(W, E, 7, o.sec, o.aSec, o.w, -0.4, o.shaft);
  row(F, W, 8, o.prim, o.aPrim, o.w, -0.55, o.shaft);
  // まく と うで（かたの ほうは すきとおらせて むねの 色に とけこませる）
  const lead = [S, lerp(S, W, 0.35).map((v, i) => v + (i === 0 ? -1.4 : 0)), lerp(S, W, 0.7).map((v, i) => v + (i === 0 ? -1.6 : 0)), W];
  // （かた → 手くびの 4わりまでは すきとおらせ、6わりから こい 色。すきとおる ところは からだの 中に くる ので、まくの 前の ふちが からだの 上に 出ない）
  const g = ctx.createLinearGradient(S[0], S[1], W[0], W[1]);
  g.addColorStop(0, o.arm[0]);
  g.addColorStop(0.4, o.arm[0]);
  g.addColorStop(0.62, o.arm[1]);
  g.addColorStop(1, o.arm[1]);
  // （からだ o.body の 外では すきとおらせない）
  const base = (fill) => {
    shape(ctx, [S, ...lead.slice(1), E], fill, null);
    limb(ctx, S, E, 4.2, 3.2, fill, null);
  };
  if (o.body) {
    within(ctx, o.body, () => base(g));
    outside(ctx, o.body, bbox([S, ...lead, E].map(([x, y]) => [x, y])).map((v, i) => v + (i < 2 ? -2.2 : 2.2)), () => base(o.arm[1]));
  } else base(o.arm[1]);
  limb(ctx, E, W, 3.2, 2.4, o.arm[1], null);
  limb(ctx, W, F, 2.4, 1.5, o.arm[1], null);
  // 前の ふち（かたから はなれた ところ → 手くび → 手の 先）。おおい羽より 先に ひく（あとに ひくと 羽の 上に ぼうが のった ように 見えた）
  if (o.front) stroke(ctx, [lead[2], W, lerp(W, F, 0.55), F], o.edge, 0.45);
  if (o.front) {
    // おおい羽: 手と 前腕の 上に 2れつ（かざきり羽と 同じ むき）。かたの つけねには のせない
    const cover = (A, B, n, lens, angs, w) => {
      for (let i = n - 1; i >= 0; i--) {
        const t = i / (n - 1);
        const b = lerp(A, B, t);
        const l = lens[0] + (lens[1] - lens[0]) * t;
        const a = angs[0] + (angs[1] - angs[0]) * t;
        feather(ctx, [b[0] - Math.cos(a) * 1.3, b[1] - Math.sin(a) * 1.3], [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], w, o.cover ?? o.fill, o.edge, { tip: 0.45, fringe: o.fringe, fringeW: 0.28, base: 0.9 });
      }
    };
    cover(F, W, 5, [o.prim[0] * 0.34, o.prim[1] * 0.36], o.aPrim, o.w * 0.85);
    cover(W, E, 5, [o.sec[0] * 0.42, o.sec[1] * 0.44], o.aSec, o.w * 0.85);
    cover(F, W, 4, [o.prim[0] * 0.18, o.prim[1] * 0.2], o.aPrim, o.w * 0.75);
    cover(W, E, 4, [o.sec[0] * 0.24, o.sec[1] * 0.26], o.aSec, o.w * 0.75);
  }
  // 手くびの 前の 3本の かぎづめの ゆび（2つの ふし。先の ふしは すこし 下へ まがる）
  for (const [len, ang, w] of o.fingers ?? []) {
    const m = [W[0] + Math.cos(ang) * len * 0.55, W[1] + Math.sin(ang) * len * 0.55];
    const a2 = ang - 0.22;
    const tip = [m[0] + Math.cos(a2) * len * 0.45, m[1] + Math.sin(a2) * len * 0.45];
    limb(ctx, W, m, w * 1.25, w * 0.95, o.fingerFill, o.edge, 0.35);
    limb(ctx, m, tip, w * 0.95, w * 0.75, o.fingerFill, o.edge, 0.35);
    disc(ctx, m[0], m[1], w * 0.42, o.fingerFill);
    claw(ctx, tip, a2 - 0.3, w * (o.clawLen ?? 2.4), w * 0.8, o.nail, 'rgba(10,8,6,0.8)', -0.45);
  }
}
// ズボンの ような 羽（すねの うしろの ふちから うしろ下へ ねかせる。ももの うしろから はじまり、足くびの 上で おわる）。J = あしの 関節。
// 羽の 先は すねに そって ねかせ、あしと あしの あいだへ 出さない（くしや 魚の ほねに 見えた ため）
function trousers(ctx, J, fill, edge, seed, { len = 3.2, out = 0.28, t1 = 0.72 } = {}) {
  const [, K, A] = J;
  const dx = A[0] - K[0];
  const dy = A[1] - K[1];
  const L = Math.hypot(dx, dy);
  const ux = dx / L;
  const uy = dy / L;
  // うしろがわ（しっぽの がわ）の ふち
  const nx = uy;
  const ny = -ux;
  const line = [];
  for (let k = 0; k <= 8; k++) {
    const t = -0.18 + ((t1 + 0.18) * k) / 8;
    const r = (K[2] + (A[2] - K[2]) * Math.max(0, t)) * 1.05 + (t < 0.4 ? 1.2 * (1 - Math.abs(t - 0.1) / 0.3) : 0);
    line.push([K[0] + dx * t + nx * r, K[1] + dy * t + ny * r]);
  }
  const ang = Math.atan2(uy, ux) - out;
  featherTufts(ctx, line, 1.3, len, ang, fill, edge, seed, { w: 0.85 });
}
const archaeopteryx = {
  group: 'archaeo', level: 2, similar: ['microraptor', 'sinosauropteryx', 'velociraptor'],
  box: [-74, -36, 89, 42],
  draw(ctx) {
    const edge = '#0e0c0a';
    const D = ARCHAEO;
    const black = '#1a1716';
    const fEdge = 'rgba(0,0,0,0.6)';
    const fringe = 'rgba(176,166,152,0.38)';
    // 半分 ひらいた つばさ（S = かた、E = ひじ、W = 手くび（前・上の かど）、F = 手の 先）。halfWing。
    // 初列風切は 手の 先ほど 長く（32 → 26）、うしろへ ほぼ 水平（−0.02〜0.3）→ つばさの 先は x 5・y −30 あたり。
    // 次列風切（20 → 14）は うしろ下へ（0.42 → 0.95）、三列風切（12 → 10）は せなかの 上へ ねる
    const wing = (S, E, W, F, far, body = null) => halfWing(ctx, S, E, W, F, {
      body,
      prim: [32, 25], aPrim: [-0.02, 0.32], sec: [20, 14], aSec: [0.42, 0.95], tert: [12, 10], aTert: [0.5, 0.18], w: 3.8,
      fill: far ? '#0e0c0b' : black, fringe: far ? 'rgba(120,112,104,0.22)' : fringe, edge: fEdge, front: !far,
      arm: far ? ['rgba(30,26,22,0)', '#151210'] : ['rgba(70,56,44,0)', '#221d19'], cover: '#2a2420', shaft: far ? null : 'rgba(150,140,128,0.3)',
      // ゆびは うすい はだの 色で、黒い 羽と 白い 背景の まえに 出して 見せる（手前の つばさだけ。むこうの ゆびは かくす）
      fingers: far ? [] : [[5.2, PI + 0.42, 0.9], [7.2, PI + 0.14, 1.02], [6.2, PI - 0.14, 0.94]],
      fingerFill: '#6e6052', nail: '#1c1814', clawLen: 2.5,
    });
    drawBiped(ctx, {
      shadow: [-34, -2], far: D.far, farGrad: [-6, ['#2e241c', '#463a30', '#48403a']], edge,
      farClaws: () => {
        theroClaws(ctx, D.farH, 5.6, { size: 0.5, nail: '#141210' });
        // むこうの あしの ズボン（すねの うしろの ふち）
        trousers(ctx, D.farH, '#3a2e24', 'rgba(0,0,0,0.4)', 6905, { len: 3 });
      },
      behind: () => {
        // しっぽの 羽（つけねから 先まで 左右 1対ずつ。上と 下に ひらいて 2れつに 見える）
        tailFrond(ctx, D.tail, 0.02, 20, 14, 0.6, 4.4, (k, side) => (side > 0 ? '#1e1a18' : '#26221e'), fEdge, { fringe, tipLen: 16, grow: 0.3 });
        // むこうの つばさ（すこし うしろ・上。こい 色。ゆびは かくす）
        wing([-38, -10], [-29, -17.4], [-31.6, -28.4], [-22, -33], true);
      },
      body: D.body,
      skin: ['#3a2c20', '#4e3e30', '#6a5848', '#8c7a66'],
      paint: () => {
        bulge(ctx, -59.6, -28, 4, 'rgba(255,240,220,0.16)');
        bulge(ctx, -42, -11, 8, 'rgba(255,240,220,0.12)');
      },
      after: (body) => {
        // かお（羽の すくない はだ。はなさき〜あご は はいいろがかった 茶色で、歯の ある 口が 見える）。羽の すじの 上から ぬる
        within(ctx, body, () => {
          ctx.fillStyle = lgrad(ctx, -73, -25, -57, -25, ['rgba(116,102,90,1)', 'rgba(104,90,78,0.85)', 'rgba(96,84,74,0)']);
          ctx.fillRect(-75, -32, 19, 12);
          // 下あごは すこし こく（白い 歯が 見える ように）
          ctx.fillStyle = lgrad(ctx, -73, -22.6, -61, -22.6, ['rgba(52,42,34,0.7)', 'rgba(52,42,34,0.5)', 'rgba(52,42,34,0)']);
          ctx.fillRect(-74, -23.2, 14, 3);
        });
      },
      flow: (fx, fy) => (fx < -56 ? 0.3 : fx < -46 ? 1.0 : fy > 3 ? 1.35 : 0.15),
      seed: 6902, strands: [320, 200], strandLen: 2.6, dark: 'rgba(0,0,0,0.42)', light: 'rgba(200,184,164,0.22)',
      scaly: { legs: [D.nearH], y0: D.nearH[2][1] - 1, fill: 'rgba(84,72,62,0.96)', line: 'rgba(0,0,0,0.4)' },
      front: (body) => {
        theroClaws(ctx, D.nearH, 6, { size: 0.55, nail: '#141210' });
        // うしろの ゆび（第1指）の つめ
        const [fx] = D.nearH[3];
        claw(ctx, [fx + 1.2, G - 1.4], PI * 0.1, 2.2, 0.7, '#141210', 'rgba(0,0,0,0.75)', 0.3);
        // 手前の あしの ズボン（ももの うしろ → すねの うしろの ふち。うしろ下へ ねかせる）
        trousers(ctx, D.nearH, '#4e3e30', 'rgba(0,0,0,0.4)', 6903, { len: 3.4 });
        // くびの うしろの ふさふさ（くびを 羽で 太く 見せる）
        featherTufts(ctx, [[-56, -28.4], [-53.4, -24.6], [-51, -20.6], [-48.6, -17]], 1.6, 2.2, -0.35, '#3e3024', 'rgba(0,0,0,0.5)', 6904);
        // 手前の つばさ（かたから 上・うしろへ 半分 ひらく）
        wing([-42, -9], [-33, -15.6], [-36.4, -26.4], [-27, -31], false, body);
        // 口（とじる。上と 下の あごに 小さな 円すいの 歯。先だけ 見える）・はなの あな・目（大きい）
        const lip = [[-72.2, -23.5], [-69, -23.3], [-66, -23.1], [-63, -22.9], [-60.6, -22.7]];
        for (let k = 0; k < 6; k++) {
          const tx = -71.4 + k * 1.85;
          const y = lineY(lip, tx);
          const h = 1.1 - k * 0.05;
          shape(ctx, [[tx - 0.42, y - 0.1], [tx + 0.04, y + h, 1], [tx + 0.46, y]], '#faf6ec', 'rgba(30,22,14,0.7)', 0.12);
          if (k % 2 === 0 && k < 5) shape(ctx, [[tx + 0.6, y + 0.1], [tx + 0.88, y - h * 0.6, 1], [tx + 1.16, y]], '#f2ecdc', 'rgba(30,22,14,0.6)', 0.12);
        }
        stroke(ctx, lip, '#0e0c0a', 0.55);
        shape(ctx, ell(-70, -25.8, 0.7, 0.4, 10, -0.2), '#0e0c0a', null);
        dinoEye(ctx, -61.6, -26.4, 1.55, { iris: '#8a5a2a', lid: 'rgba(0,0,0,0.9)', brow: 'rgba(0,0,0,0.3)' });
      },
    });
  },
};

// ====================== エドモントサウルス ======================
// もと: パラサウロロフス（dino4.js。4本あしで あるく ハドロサウルスの 組み方）。資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 15）: 全長 12m くらい、5〜6t。
// あたまは とても 長く ひくい（1.1〜1.2m。見える ように すこし 大きめ）で、はばの ひろい 平たい スプーンの ような カモの くちばし。ほねの とさかは ない
// （カムイサウルスの ひくい とさか・パラサウロロフスの つつの とさかと 見分ける）。
// 2025年の「ミイラ」化石（E. annectens）: くびから せなかの まんなかに 肉の ひだ（おとなで 30cm くらい）が つづき、こしの 上から しっぽの 先まで 1れつの とげに かわる。
// 前あしは ひづめだけで 地面に つき、うしろあしは ひづめと 肉の かかと。うしろあしは 大きく（もも 1.2m・すね 1.1m・中足 0.4m）、
// 前あしは ほそく あしの はんぶん くらい（上うで 0.6m・前うで 0.6m・手 0.35m）→ 4本あしで あるく すがたに した（2本あしの カムイサウルスと すがたを 分けた）。
// しっぽは たかさが あって かたく、水平に のばす（全長の 4わり）。はだは 小さな つぶの うろこ。色は 図鑑で よく ある オリーブがかった はいいろに うすい おなか と こい しま
const EDMONTO = (() => {
  const nearF = ikLeg([-36, 14, 5.2], [9, 9, 5], [3.6, 3, 2.7], -42.6, 8, 1);
  const farF = ikLeg([-32, 13, 4.6], [9, 9, 5], [3.3, 2.7, 2.4], -27, -12, 1);
  const nearH = ikLeg([12, -2, 9.6], [18, 16.5, 6.4], [6.2, 4.2, 3.4], 5, -14, -1);
  const farH = ikLeg([15, -3, 8.8], [18, 16.5, 6.4], [5.6, 3.8, 3.1], 26, 10, -1);
  const hoofHand = (J, r) => ({ c: [J[3][0], J[3][1], J[3][2], J[3][0] - r * 1.1, G - r * 0.85, r * 0.85], k: 1.4 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [12, -6, 14.4, 11.6] }, // こし（いちばん 高い）
      { e: [-10, 2, 27, 13.4, -0.16], k: 9 }, // どう（かたへ 下がる）
      { e: [-31, 10, 11, 10], k: 7 }, // かた・むね
      { e: [-8, 10, 21, 8.6], k: 6 }, // おなか
      ...chain([[-38, 8, 8], [-47, 3.4, 6.6], [-55.4, -0.6, 5.4], [-62, -3.6, 4.6]], 5), // くび
      // あたま（長く ひくい。とさかは ない。はなさきは スプーンの ような くちばしへ）
      { e: [-67.6, -6.2, 5.6, 4.8, 0.08] }, // ずがいの うしろ
      { e: [-76, -4.6, 8.4, 3.2, 0.1], k: 3 }, // 長い はなさき
      // くちばし（ひらたい スプーン形。ふかさは はなさきより うすい 5、先は すこし 下へ まがる）。
      // からだの りんかくの 一部に して、色だけ かえる（べつの 形を はると、つぎめと 下の かぎが 出て ミトンに 見えた）
      { e: [-85.4, -3.6, 4.6, 2.5, -0.14], k: 2.4 },
      { e: [-74.6, -1.6, 8.6, 2.2, 0.08], k: 2 }, // 下あご
      // しっぽ（たかさが あって まっすぐ）
      { c: [24, -6, 11.4, 44, -5, 8.6], k: 8 },
      { e: [42, -5, 15, 9, 0.03], k: 4 },
      ...chain([[44, -5, 8.6], [62, -3, 6], [78, -0.8, 3.6], [91, 1.4, 1]], 0.8),
      ...chain(nearF, 3), hoofHand(nearF, 2.8),
      ...chain(nearH, 4), ...hoofToes(nearH, 7.2),
      { e: [nearH[1][0] + 3, nearH[1][1] - 3, 8.6, 12.4, -0.3], k: 6 }, // もも
      { e: [nearH[1][0] + 2.4, nearH[1][1] + 5, 4.6, 7.6, -0.3], k: 3 }, // ふくらはぎ
      { e: [nearH[3][0] + 3, G - 2.6, 3, 2.6], k: 1.6 }, // 足の うしろの 肉の かかと
    ],
    far: [...chain(farF, 2.4), hoofHand(farF, 2.5), ...chain(farH, 3), ...hoofToes(farH, 6.8)],
  };
})();
// 肉の ひだの 多角形（back = ひだの ない からだの せなかの 線）。上の ふち（あたまの うしろ → こし）＋ せなかの 線の 1.6 下（もどる）。
// たかさ: くび 3 → かた・せなか 3.9 → こしの 上（x −4〜9）で なめらかに 0 へ。上の ふちは ゆるく ふぞろいに 波うつ。
// からだの りんかくの 一部に する（blob で とかす）→ つけねの つぎめも ふちの 線の きれめも 出ない。
// （はじめは たかさ 1〜2 で、かげでも 色でも せなかの 線と 見分けが つかなかった）
const EDMONTO_FRILL = (back) => {
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const h = (x) => {
    const base = (3 * smooth(-65, -57, x) + 0.9 * smooth(-50, -30, x)) * (1 - smooth(-4, 9, x));
    return base * (1 + 0.12 * Math.sin(x * 0.66 + 0.8) + 0.07 * Math.sin(x * 1.55 + 2));
  };
  const top = [];
  const bot = [];
  for (let x = -66; x <= 10; x += 1) {
    top.push([x, back(x) - h(x)]);
    bot.push([x, back(x) + 1.6]);
  }
  return [...top, ...bot.reverse()];
};
// こしの 上から しっぽの 先までの 1れつの とげ（[x, たかさ, つけねの はば]）。小さな 三角で、となりと はなれる（つけねの あいだに すきま）。
// たかさは こしの うしろ（x 5）で 2.4、しっぽの 先（x 86）で 1 へ 小さく。間かくは ふぞろい。先は すこし うしろへ かたむく
const EDMONTO_SPIKES = (() => {
  const rs = seeded(6953);
  const out = [];
  let x = 5.4;
  while (x < 87) {
    const t = (x - 5) / 81;
    const h = (2.4 - 1.4 * t) * (0.92 + rs() * 0.16);
    const bw = h * 0.8 + 0.5;
    out.push([x, h, bw]);
    x += bw * 1.45 + 0.5 + rs() * 0.8;
  }
  return out;
})();
const edmontosaurus = {
  group: 'hadro', level: 2, similar: ['kamuysaurus', 'maiasaura', 'parasaurolophus'],
  box: [-91, -25, 93, 42],
  draw(ctx) {
    const edge = '#262418';
    const D = EDMONTO;
    groundShadow(ctx, -50, 34);
    for (const lg of blob(D.far, { all: true })) shape(ctx, lg, vgrad(ctx, 0, 40, ['#46423a', '#3c3830', '#322e28']), edge, 0.5);
    hoofToeNails(ctx, D.farH, 6.8, '#3a3628');
    // くびから せなかへ つづく 肉の ひだ（ミイラ化石。高さ 3〜3.9 ＝ おとなで 30cm くらいを 見える ように すこし 大きめ）と、
    // こしの 上から しっぽの 先までの 1れつの とげ（見分けポイント 3）。
    // ひだは からだの りんかくの 一部に して（つぎめが 出ない）、色は せなかより あたたかく うすい 茶色に する（かげでも 色でも せなかから 立つ）。
    // とげは からだの あとに 1つずつ 小さな 三角で 描く（りんかくに とかすと、あみめより 小さくて 0.7 の なみに つぶれた）
    const body0 = blob(D.body);
    const back0 = (x) => topAt(body0, x);
    const body = blob([...D.body, { p: EDMONTO_FRILL(back0), k: 0.5 }]);
    const back = (x) => topAt(body, x);
    baseFill(ctx, body, ['#4c4a3a', '#6a6852', '#96927a', '#d6d2b8']);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, 2, 22, ['rgba(226,224,200,0)', 'rgba(226,224,200,0.55)', 'rgba(226,224,200,0)']);
      ctx.fillRect(-100, 2, 200, 20);
      stroke(ctx, [[-82, -0.4], [-72, 0.6], [-62, 1.6], [-52, 5], [-44, 10]], 'rgba(226,224,200,0.35)', 2.4);
      // せなかから わきへ ふぞろいな こい しま
      const B = [];
      for (let x = -64; x <= 92; x += 4) B.push([x, back(x)]);
      bands(ctx, 6951, B, -50, 86, [7, 15], 'rgba(30,30,18,0.24)', { gap: [6, 14], w: [1.8, 4.6], lean: [1, 3] });
      bulge(ctx, 13, -8, 14, 'rgba(255,255,236,0.18)');
      bulge(ctx, -30, 4, 10, 'rgba(255,255,236,0.14)');
      bulge(ctx, -72, -8, 6, 'rgba(255,255,236,0.2)');
      ctx.fillStyle = rgrad(ctx, -10, 16, 22, ['rgba(24,24,14,0.22)', 'rgba(24,24,14,0)']);
      ctx.fillRect(-36, -6, 52, 36);
      for (const J of [D.nearF, D.nearH]) for (const [px, py, r] of [J[2]]) stroke(ctx, [[px - r * 0.8, py - 1.6], [px, py - 0.8], [px + r * 0.8, py - 1.8]], 'rgba(30,30,18,0.35)', 0.5);
      stroke(ctx, D.nearH.slice(1).map(([px, py, r]) => [px - r * 0.4, py]), 'rgba(255,255,236,0.18)', 1.4);
      // あたまの まるみ: はなさきの 上の 光・ほおの ふくらみ・下あごの すじ
      stroke(ctx, [[-86, -5.6], [-80, -7], [-74, -8.2], [-68, -10]], 'rgba(255,255,236,0.3)', 1);
      bulge(ctx, -67, -3, 4.6, 'rgba(255,255,236,0.18)');
      stroke(ctx, [[-82, 0.4], [-76, 0.8], [-70, 0.6], [-66, -0.6]], 'rgba(24,24,14,0.3)', 0.55);
      for (const [nx, ny] of [[-58, 0.4], [-55, 3]]) stroke(ctx, [[nx - 1, ny - 3.2], [nx, ny], [nx - 0.4, ny + 3]], 'rgba(30,30,18,0.3)', 0.5);
      // ひだの 色: せなかより あたたかく うすい 茶色。上の ふち（りんかく）に そって 太さの ちがう 線を かさねて、
      // ふちほど こく、ひだの 根もと（せなかの 線）へ むけて からだの 色に ぼかす
      // （四角や 帯で ぬると、たての さかいめや 下の ふちの 線が 出て「ベルト」に 見えた）
      const ft = [];
      for (let x = -64; x <= 6; x += 1) ft.push([x, back(x)]);
      // （だんの さかいが 見えない ように、うすい 線を 10本 かさねる）
      for (let i = 0; i < 10; i++) stroke(ctx, ft, 'rgba(150,116,76,0.09)', 8.4 - i * 0.8);
      stroke(ctx, ft.slice(3, -6).map(([x, y]) => [x, y + 0.8]), 'rgba(255,236,200,0.16)', 0.7);
      // くちばし（うすい つの色）。はなさきの 色から 2 かけて ぼかして かわる（たての さかいめを 作らない）
      ctx.fillStyle = hgrad(ctx, -84.4, -82, ['rgba(176,164,132,0.95)', 'rgba(176,164,132,0)']);
      ctx.fillRect(-96, -9, 14.4, 11);
      stroke(ctx, [[-89.6, -1.6], [-86.6, -1.4], [-84, -1.3]], 'rgba(60,54,36,0.35)', 0.9); // くちばしの 下の ふちの かげ
      stroke(ctx, [[-89.2, -4.6], [-86.6, -5.6], [-83, -6]], 'rgba(255,255,236,0.32)', 0.8);
    });
    pebbles(ctx, body, 6952, { dens: 64, r: 0.5, dark: 'rgba(20,20,10,0.24)' });
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // ひだの 上の ふちを あたたかい 茶色の ふちの 線で ひきなおす（ひだが せなかの 線から 立って 見える ように）
    stroke(ctx, (() => { const t = []; for (let x = -63; x <= 6; x += 1) t.push([x, back(x)]); return t; })(), '#4a321c', 0.6);
    // しっぽの とげ: 小さな 三角（つけねは せなかの 線の 0.9 下に しずめる。ふちの 線は 外に 出た 2辺だけ。
    // ぬりは 先が あたたかく うすい 茶色、つけねは せなかの こい 色に かわって、せなかの 線の 下で すきとおる → つぎめが 出ない）
    for (const [x, h, bw] of EDMONTO_SPIKES) {
      const xl = x - bw / 2;
      const xr = x + bw / 2;
      const tip = [x + h * 0.32, back(x) - h, 1];
      const L0 = [xl, back(xl), 1];
      const R0 = [xr, back(xr), 1];
      const yb = back(x);
      // 辺の なかほどを すこし 内がわへ（とげの 形: つけねは ひろく、先へ ほそく とがる。まっすぐな 三角は のこぎりの 歯に 見えた）
      const ml = [xl + (tip[0] - xl) * 0.5 + h * 0.08, back(xl) + (tip[1] - back(xl)) * 0.5 + h * 0.05];
      const mr = [xr + (tip[0] - xr) * 0.5 - h * 0.06, back(xr) + (tip[1] - back(xr)) * 0.5 + h * 0.05];
      const pts = [[xl - 0.1, back(xl) + 0.9, 1], L0, ml, tip, mr, R0, [xr + 0.1, back(xr) + 0.9, 1]];
      // （せなかの 線の 0.3 下までは 色を のこして からだの ふちの 線を かくし、その 下で すきとおらせる）
      const g = ctx.createLinearGradient(x, yb - h, x, yb + 0.9);
      g.addColorStop(0, '#a48a62');
      g.addColorStop(0.45, '#7e6a4a');
      g.addColorStop((h + 0.3) / (h + 0.9), '#4c4838');
      g.addColorStop(1, 'rgba(76,72,56,0)');
      shape(ctx, pts, g, null);
      stroke(ctx, [L0, ml, tip], '#3e2c1a', 0.42);
      stroke(ctx, [tip, mr, R0], '#3e2c1a', 0.42);
    }
    // 口の 線（くちばしの 先 → 口の かど）
    stroke(ctx, [[-89.4, -2.4], [-86, -2.2], [-81, -1.6], [-75, -1], [-68.6, -0.6]], 'rgba(24,24,12,0.8)', 0.55);
    shape(ctx, ell(-81.6, -5.6, 1.6, 0.8, 10, 0.08), 'rgba(24,24,12,0.75)', null);
    dinoEye(ctx, -68.4, -8.2, 1.2, { iris: '#8a6a24' });
    // ひづめ: 前あしは ひづめ だけ、うしろあしは ひづめ（と 肉の かかと）
    const [hx] = D.nearF[3];
    shape(ctx, [[hx - 1, G], [hx - 1.4, G - 2.4], [hx - 3.2, G - 3.2], [hx - 4.6, G - 2], [hx - 4.6, G]], '#4a4634', 'rgba(24,24,12,0.7)', 0.4);
    hoofToeNails(ctx, D.nearH, 7.2, '#5a5642');
  },
};

export const SPECIES = {
  apatosaurus,
  argentinosaurus,
  plateosaurus,
  deinonychus,
  ceratosaurus,
  troodon,
  deinocheirus,
  sinosauropteryx,
  archaeopteryx,
  edmontosaurus,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  apatosaurus: [[-46, 3], [-4, 12], [95, 27.4]],
  argentinosaurus: [[-10, 25.6], [-56, -15.4], [60, 10.6]],
  plateosaurus: [[-12, 26], [-70, -28], [-51, 17]],
  deinonychus: [[-82, -24], [-25.6, 32.8], [-54, 20]],
  ceratosaurus: [[-88.6, -26.6], [-78, -25.8], [-10, -18.4]],
  troodon: [[-75, -50], [-25, 5], [-31, 35]],
  deinocheirus: [[-46.6, 27.4], [8, -38], [-88, -40], [2, 14]],
  sinosauropteryx: [[34, -4], [-79, -11], [-46, -3], [66, -4]],
  archaeopteryx: [[-42, -26], [-67, -22.6], [40, -8]],
  edmontosaurus: [[-72, -9], [-87, -3], [-6, -17]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
