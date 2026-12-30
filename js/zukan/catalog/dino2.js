// catalog/dino2.js — きょうりゅうの ずかん画 その1（v0.25.0）: じゅうきゃくるい（大きな 2本あしの にくしょく きょうりゅう）。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が dino.js〜dino5.js を 1つに まとめる。
// どの 種類も ティラノサウルスの 組み方（blob の ひとつづきの からだ・ikLeg の うしろあし・theroToes の ゆび）から 組み、
// あたまの 長さと 高さ・くび・うでの 長さと ゆびの 数・あしの 長さ・しっぽを 種類ごとに 決める（かげで 見分けられる ように）

import { PI, ell, shape, stroke, within, vgrad, rgrad, seeded, volume, blob, chain } from '../draw.js';
import { groundShadow, baseFill, bulge, ikLeg, claw, pebbles, dinoEye, theroToes, theroClaws } from './dino.js';
// v0.59.0 で 描きなおした 絵。まえの 絵は 消し、いちらんの じゅんばんを 変えない ために ここへ 読みこむ
import { tyrannosaurus } from './dino13.js';
import { spinosaurus } from './dino12.js';
// v0.60.0 で 描きなおした 絵。まえの 絵は 消し、いちらんの じゅんばんを 変えない ために ここへ 読みこむ
import { allosaurus, giganotosaurus } from './dino14.js';
import { carnotaurus } from './dino15.js';
import { dilophosaurus, baryonyx } from './dino16.js';
import { yutyrannus } from './dino17.js';

// ---------- この ファイルの 部品 ----------

// 点の 列（x の じゅん）が その x で とる y（せなかの 線・くちびるの 線 など）
const lineY = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) if (x <= pts[i + 1][0]) return pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * (x - pts[i][0])) / (pts[i + 1][0] - pts[i][0] || 1);
  return pts[pts.length - 1][1];
};

// ティラノサウルスと 同じ 組み方の からだ（blob の 部品）。head・torso・extra = 部品、neck・tail = 関節の 列 [x, y, 半径]、
// leg = { hip, lens, radii, foot, shin }（手前の うしろあし）、far = { hip, radii, foot, shin }（むこうの うしろあし。ほねの 長さは 同じ）、
// thigh = ももの だえん、toe = 前の ゆびの 長さ、arm = 手前の うでの 関節（かたから。からだと とけあう）
function theropod({ head, neck, torso, tail, leg, far, thigh, toe, arm = null, extra = [] }) {
  const nearH = ikLeg(leg.hip, leg.lens, leg.radii, leg.foot, leg.shin, -1);
  const farH = ikLeg(far.hip, leg.lens, far.radii, far.foot, far.shin, -1);
  const s = leg.radii[0] / 6.6; // ティラノサウルスに くらべた あしの 太さ
  return {
    nearH, farH, toe, arm,
    body: [
      ...head,
      ...chain(neck, 5),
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

// むこうがわの うしろあし（こい 色）と その つめ
function farLegs(ctx, D, stops, edge) {
  for (const lg of blob(D.far, { all: true })) shape(ctx, lg, vgrad(ctx, -12, 40, stops), edge, 0.5);
  theroClaws(ctx, D.farH, D.toe * 0.93);
}

// むこうがわの うで（関節の 列。こい 色）と つめ。nails = [[x, y, 角度, 長さ, はば], …]
function farArm(ctx, J, fill, edge, nails = []) {
  shape(ctx, blob(chain(J, 1.2)), fill, edge, 0.4);
  for (const [x, y, a, l, w] of nails) claw(ctx, [x, y], a, l, w, '#2e2418', 'rgba(20,14,8,0.7)', -0.3);
}

// うすい 色の 帯（おなか・しっぽの 下）。上下とも ぼかす（さかいめを 出さない）
function lightBand(ctx, x0, x1, y0, y1, rgb, a) {
  ctx.fillStyle = vgrad(ctx, y0, y1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`, `rgba(${rgb},0)`]);
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}

// せなかの ふぞろいな こい おび（はば・間かく・長さを ばらばらに。とちゅうで きれる ものも）。back = せなかの 線 [[x, y], …]
function bands(ctx, seed, back, x0, x1, [dmin, dmax], color, { gap = [7, 16], w = [2.2, 6.2] } = {}) {
  const rb = seeded(seed);
  let x = x0;
  while (x < x1) {
    const ww = w[0] + rb() * (w[1] - w[0]);
    const by = lineY(back, x);
    const d = dmin + rb() * (dmax - dmin);
    const lean = 0.8 + rb() * 1.6;
    if (rb() < 0.25) {
      shape(ctx, [[x - ww * 0.5, by - 8], [x + ww * 0.5, by - 8], [x + ww * 0.4 + lean * 0.4, by + d * 0.45], [x - ww * 0.3 + lean * 0.3, by + d * 0.5]], color, null);
      shape(ctx, ell(x + lean * 0.8, by + d * 0.78, ww * 0.35, 1.4, 10, 0.3), color, null);
    } else {
      shape(ctx, [[x - ww * 0.5, by - 8], [x + ww * 0.5, by - 8], [x + ww * 0.3 + lean, by + d], [x - ww * 0.2 + lean * 0.7, by + d * 1.1]], color, null);
    }
    x += gap[0] + rb() * (gap[1] - gap[0]);
  }
}

// うしろあしの まるみ（ももの うしろの かげ・すねの 光）と、うでの かげ（からだと とけあった 手前の うで）
function legShade(ctx, D, rgb = '40,30,18') {
  const [h, k] = D.nearH;
  stroke(ctx, [[h[0] + h[2] * 1.1, h[1] - 2], [h[0] + h[2] * 1.2, k[1] - 4], [k[0] + k[2] * 1.4, k[1] + 3]], `rgba(${rgb},0.24)`, 3.6);
  stroke(ctx, D.nearH.slice(1).map(([x, y, r]) => [x - r * 0.4, y]), 'rgba(255,246,222,0.2)', 1.4);
  if (D.arm) {
    stroke(ctx, D.arm.map(([x, y, r]) => [x + r * 0.85, y]), `rgba(${rgb},0.3)`, 1.2);
    stroke(ctx, D.arm.map(([x, y, r]) => [x - r * 0.4, y - r * 0.2]), 'rgba(255,246,222,0.22)', 0.9);
  }
}

// 口（とじる。くちびるの 下から 歯の 先が すこし 見える）。lip = くちびるの 線（口先 → 口の かど。x の じゅん）、n = 歯の 数、h = 歯の 長さ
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

// ---------- フクイラプトル（真横・左むき・あるく すがた） ----------
// 資料の 数字（全長 L ＝ 178 として 描く。1m ≒ 40）: 全長 4.2〜4.7m（見つかった 化石は まだ 子ども）。ほっそりした からだに 長い あし（すねが ももと 同じくらい 長い）。
// あたまは ほそながく ひくく、つのや とさかは ない。うでは 長く、ゆびは 3本で、手に 大きく ひらたい まがった かぎづめ（はじめは 足の つめと まちがえられた）。
// 足に ヴェロキラプトルの ような 大きな つめは ない。はねが あったかは わからない（うろこで 描いた）。色は あおみの はいいろに こい おび（ほかの にくしょくと 見分けやすく）
const FUKUI = theropod({
  head: [
    { e: [-76, -21, 9.6, 4.6, -0.04] },
    { e: [-84.4, -19.6, 4, 3.8], k: 3 },
    { e: [-69, -20.4, 5.4, 5.6, 0.1], k: 3 },
    { e: [-76, -16.6, 10, 2.4, 0.05], k: 2.4 },
  ],
  neck: [[-66, -20, 4.6], [-59, -17, 5.4], [-51, -11, 6.8]],
  torso: [
    { e: [-41, -7, 9, 8.4, 0.2], k: 7 },
    { e: [-27, -8, 15, 8.4, 0.02], k: 7 },
    { e: [-29, -3, 9.6, 5], k: 5 },
    { e: [-10, -13, 9.4, 7, -0.05], k: 7 },
  ],
  tail: [[0, -14, 7.2], [16, -14, 5.8], [36, -12.4, 4.2], [54, -10, 2.9], [72, -7.4, 1.8], [90, -4.6, 0.6]],
  leg: { hip: [-10, -8, 6.8], lens: [20, 20, 12], radii: [4.6, 2.6, 2.1], foot: -22, shin: -22 },
  far: { hip: [-7, -9, 6], radii: [4, 2.3, 1.9], foot: 0, shin: -34 },
  thigh: { e: [-12, 4, 6.6, 9.6, 0.25], k: 5 },
  toe: 8.4,
  arm: [[-42, -3, 2.8], [-44, 4.6, 2.2], [-49, 8.4, 1.6], [-52.6, 9.6, 1.2]],
});
const FUKUI_BACK = [[-88, -21], [-76, -25.6], [-66, -24.6], [-51, -17.8], [-41, -15.4], [-27, -16.4], [-10, -20], [0, -21.2], [16, -19.8], [36, -16.6], [54, -12.9], [72, -9.2], [90, -5.2]];
const fukuiraptor = {
  group: 'megaraptor', level: 3, similar: ['allosaurus', 'baryonyx', 'dilophosaurus'],
  box: [-90, -28, 92, 42],
  draw(ctx) {
    const edge = '#1c2028';
    groundShadow(ctx, -32, 10);
    farLegs(ctx, FUKUI, ['#3a424e', '#323944', '#2a3038'], edge);
    farArm(ctx, [[-39, -4, 2.3], [-41, 3.6, 1.8], [-45.6, 7.4, 1.3], [-49, 8.6, 1]], '#3a424e', edge, [[-49.8, 8.6, PI * 0.76, 3.6, 1.1], [-49.2, 9.4, PI * 0.6, 3, 0.95]]);
    const body = blob(FUKUI.body);
    baseFill(ctx, body, ['#3e4652', '#5e6a78', '#8e98a2', '#d6dad6']);
    within(ctx, body, () => {
      lightBand(ctx, -100, -6, -12, 6, '222,226,222', 0.55);
      lightBand(ctx, 0, 94, -15, -6, '222,226,222', 0.4);
      bands(ctx, 2571, FUKUI_BACK, -62, 88, [4, 9], 'rgba(22,28,40,0.32)', { gap: [5, 10], w: [1.6, 4] });
      bulge(ctx, -12, -4, 10, 'rgba(244,248,252,0.18)');
      bulge(ctx, -40, -10, 8, 'rgba(244,248,252,0.15)');
      bulge(ctx, -78, -23, 6, 'rgba(244,248,252,0.22)');
      ctx.fillStyle = rgrad(ctx, -30, 2, 14, ['rgba(20,24,34,0.22)', 'rgba(20,24,34,0)']);
      ctx.fillRect(-46, -14, 34, 30);
      legShade(ctx, FUKUI, '20,24,34');
      for (const [wx, wy] of [[-59, -10], [-56.4, -8], [-53.6, -6]]) stroke(ctx, [[wx - 1, wy - 3], [wx, wy], [wx - 0.4, wy + 2.6]], 'rgba(20,24,34,0.26)', 0.4);
    });
    pebbles(ctx, body, 2572, { dens: 66, r: 0.4 });
    volume(ctx, body, { dark: 0.15, wide: 3, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    lipTeeth(ctx, [[-87.6, -17.4], [-84, -17.6], [-80, -17.2], [-75, -17.4], [-70.6, -17], [-67.4, -16.6]], 10, 0.75, 2573);
    shape(ctx, ell(-85.6, -21.2, 0.8, 0.5, 12, -0.3), '#0e1218', null);
    dinoEye(ctx, -71.4, -21.8, 1.05, { iris: '#c09a3c' });
    // 手前の うでの 大きく ひらたい かぎづめ（おやゆびと 人さしゆびが 大きい）
    claw(ctx, [-53, 9.2], PI * 0.8, 5, 1.6, '#262830', 'rgba(12,12,16,0.8)', -0.42);
    claw(ctx, [-52.8, 10.4], PI * 0.64, 4.2, 1.4, '#262830', 'rgba(12,12,16,0.8)', -0.4);
    claw(ctx, [-52, 11], PI * 0.5, 2.4, 0.9, '#262830', 'rgba(12,12,16,0.75)', -0.34);
    theroClaws(ctx, FUKUI.nearH, FUKUI.toe, { size: 0.85 });
  },
};

export const SPECIES = {
  tyrannosaurus,
  allosaurus,
  giganotosaurus,
  carnotaurus,
  dilophosaurus,
  spinosaurus,
  baryonyx,
  fukuiraptor,
  yutyrannus,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  fukuiraptor: [[-55, 9.6], [-18, 24], [-78, -20]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
