// catalog/dino3.js — きょうりゅうの ずかん画 その2（v0.25.0）: じゅうきゃくるいの うち、はねの ある 小さな・とりに にた なかま 6種。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が dino.js〜dino5.js を 1つに まとめる。
// もと: ティラノサウルス（dino2.js）の からだの 組み方（blob の ひとつづきの りんかく・ikLeg の あし・theroToes の ゆび）と、
// とりの 部品（bird.js の feather）。羽の コートは エミュー（bird9.js）と 同じく、からだの 形に そって ながれる すじで 描く。
// きまり（dino.js の きまり ＋ この ファイルの こと）:
// - はねが あった ことが わかって いる 種類（ドロマエオサウルス・オヴィラプトル・オルニトミムス・テリジノサウルスの なかま）は はねで おおう。
//   足の こう（中足）と ゆびは うろこ（とりと 同じ）。うでの はねは うでの うしろがわから うしろ下へ ならぶ（たたんだ つばさ）
// - 色は 化石で わかって いる ミクロラプトル（くろに あおい つや）の ほかは、図鑑で よく 使われる おちついた 色。種類ごとに 色と もようを かえる

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, bbox, resample, volume, blob, chain, limb,
} from '../draw.js';
import { G, groundShadow, baseFill, bulge, ikLeg, claw, dinoEye, theroToes, theroClaws } from './dino.js';
import { feather, foldedWing } from './bird.js';

// ---------- 部品（この ファイルだけ） ----------

// 羽の コート: 形 pts の 中に、flow(x, y)（ラジアン）の むきに ながれる みじかい すじを 1つの パスに まとめて ひく（数百本 でも 1回で ぬる）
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
// ふさは 先の とがった すこし まがった 毛たば（三角は とげに、まるい 羽は ならんだ つぶに 見える）。長さ・むき・まがりを ふぞろいに し、
// つけねは からだの 中に しずめる。ふちの 線は 引かず、まんなかに こい すじを 1本（はりつけた 板に 見せない）
function tufts(ctx, line, step, len, dir, fill, edge, seed, { w = 0.75 } = {}) {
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
    const s = Math.sin(a);
    const bend = (r() - 0.5) * l * 0.35;
    const B = feather(ctx, [x - c * l * 0.55, y - s * l * 0.55], [x + c * l, y + s * l], step * w * (0.8 + r() * 0.4), fill, null, { tip: 0.1, base: 1, bend });
    if (edge) stroke(ctx, [B.f.at(B.f.L * 0.45, bend * 0.8), B.f.at(B.f.L * 0.97, 0)], edge, 0.3);
  }
}

// うでの つばさ（真横・たたんだ うで）。S = かた、E = ひじ、W = 手くび、F = 手の 先（ゆびの つけね）。
// 前腕（E→W）と 手（W→F）の うしろがわから 羽が うしろ下へ ならぶ（先の 羽ほど 長い）。羽 → うで（羽で おおわれた ふとい すじ）→ ゆび の じゅんに 描く。
// o = { n, len: [手の 先の 羽, ひじの 羽], ang: [むき（手の 先）, むき（ひじ）], w, fill, fringe, tipCol, edge, arm, armEdge, armW: [かた, ひじ, 手くび], fingers: [[長さ, むき, 太さ], …], nail }
function armWing(ctx, S, E, W, F, o) {
  const n = o.n ?? 8;
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1); // 0 = 手の 先、1 = ひじ
    const base = t < 0.5 ? lerp(F, W, t * 2) : lerp(W, E, (t - 0.5) * 2);
    const len = o.len[0] + (o.len[1] - o.len[0]) * t;
    const ang = o.ang[0] + (o.ang[1] - o.ang[0]) * t;
    const tip = [base[0] + Math.cos(ang) * len, base[1] + Math.sin(ang) * len];
    feather(ctx, base, tip, o.w, o.fill, o.edge, { tip: 0.45, fringe: o.fringe, fringeW: 0.35, tipCol: o.tipCol, tipLen: 0.28, base: 0.8, bend: o.bend ?? 0 });
  }
  if (o.fingersFirst) fingers(ctx, W, F, o);
  if (!o.noArm) {
    if (S) limb(ctx, S, E, o.armW[0], o.armW[1], o.arm, o.armEdge, 0.4);
    limb(ctx, E, W, o.armW[1], o.armW[2], o.arm, o.armEdge, 0.4);
  }
  // おおい羽（みじかい 羽の 列）: うでの 上に かさねて、うでと かざきり羽の つけねを かくす（ほねの 棒が 見えない ように）
  if (o.coverts) {
    const m = o.coverts.n;
    for (let row = 0; row < 2; row++) {
      for (let i = m - 1; i >= 0; i--) {
        const t = i / (m - 1);
        // 手の 先 → 手くび → ひじ まで（かたの 上には のせない。からだに うろこが はりついた ように 見える）
        const base = t < 0.45 ? lerp(F, W, t / 0.45) : lerp(W, E, (t - 0.45) / 0.55);
        const ang = o.ang[0] + (o.ang[1] - o.ang[0]) * Math.min(1, t * 1.2);
        const len = (o.len[0] + (o.len[1] - o.len[0]) * t) * (row === 0 ? 0.4 : 0.22);
        const tip = [base[0] + Math.cos(ang) * len, base[1] + Math.sin(ang) * len];
        feather(ctx, [base[0] - Math.cos(ang) * 1.2, base[1] - Math.sin(ang) * 1.2], tip, o.w * (row === 0 ? 0.85 : 0.75), row === 0 ? o.coverts.fill : o.coverts.fill2, o.edge, { tip: 0.4, fringe: o.fringe, fringeW: 0.3, base: 0.9 });
      }
    }
  }
  if (!o.fingersFirst) fingers(ctx, W, F, o);
}
function fingers(ctx, W, F, o) {
  for (const [len, ang, w] of o.fingers) {
    const tip = [F[0] + Math.cos(ang) * len, F[1] + Math.sin(ang) * len];
    limb(ctx, W, tip, w * 1.15, w * 0.75, o.arm, o.armEdge, 0.35);
    claw(ctx, tip, ang + (o.clawTurn ?? 0.35), w * (o.clawLen ?? 2.2), w * 0.8, o.nail, 'rgba(20,14,8,0.75)', o.clawBend ?? -0.42);
  }
}

// たたんだ つばさの 前から 出る ゆび（3本。かぎづめ）。W = 手くび（つばさの 前の かど）、list = [[長さ, むき, 太さ], …]
function handClaws(ctx, W, list, fill, edge, nail, { turn = 0.35, clawLen = 2.2, bend = -0.42 } = {}) {
  for (const [len, ang, w] of list) {
    const tip = [W[0] + Math.cos(ang) * len, W[1] + Math.sin(ang) * len];
    limb(ctx, W, tip, w * 1.2, w * 0.75, fill, edge, 0.35);
    claw(ctx, tip, ang + turn, w * clawLen, w * 0.8, nail, 'rgba(20,14,8,0.75)', bend);
  }
}

// しっぽの 羽（しっぽの 先の ほうの 上と 下に ならび、うしろへ ひらく）。spine = しっぽの 芯（つけね → 先）、t0 = 羽の はじまり（0〜1）。
// 下の ものから 描き、先の 羽が 上に かさなる
function tailFrond(ctx, spine, t0, n, len, spread, w, fill, edge, { fringe = null, bands = null, tipLen = null } = {}) {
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
      const l = len * (0.55 + 0.45 * (k / (n - 1)));
      const ang = a + side * spread * (1 - 0.5 * (k / (n - 1)));
      feather(ctx, [x, y], [x + Math.cos(ang) * l, y + Math.sin(ang) * l], w, fill, edge, { tip: 0.5, fringe, fringeW: 0.3, bands, base: 0.8 });
    }
  }
  const [x, y, a] = at(0.995);
  const L = tipLen ?? len;
  for (const d of [-0.12, 0.12, 0]) feather(ctx, [x, y], [x + Math.cos(a + d) * L, y + Math.sin(a + d) * L], w, fill, edge, { tip: 0.5, fringe, fringeW: 0.3, bands, base: 0.8 });
}

// ドロマエオサウルスの なかまの 第2指（地面から もちあげた 大きな かぎづめ）。J = ikLeg の 関節（さいごが 中足の 先）、size = つめの 長さ
function sickle(ctx, J, size, fill, nail, edge) {
  const [x, y, r] = J[J.length - 1];
  const p0 = [x - r * 0.2, y - r * 0.1];
  const p1 = [x - size * 0.22, y - size * 0.24];
  const p2 = [x - size * 0.4, y - size * 0.44];
  limb(ctx, p0, p1, r * 1.05, r * 0.8, fill, edge, 0.35);
  limb(ctx, p1, p2, r * 0.8, r * 0.62, fill, edge, 0.35);
  claw(ctx, [p2[0] - r * 0.1, p2[1] - r * 0.1], -PI * 0.62, size, size * 0.3, nail, 'rgba(20,14,8,0.8)', -0.55);
}

// ひざから 下（中足・ゆび）の うろこの はだ（とりの あしと 同じ）。からだの 中で y0 より 下を ぬり、よこの すじを 入れる
function scalyShins(ctx, body, legs, y0, fill, line) {
  within(ctx, body, () => {
    ctx.fillStyle = vgrad(ctx, y0 - 2, y0 + 3, ['rgba(0,0,0,0)', fill]);
    for (const J of legs) {
      const xs = J.map((p) => p[0]);
      const x0 = Math.min(...xs) - 12;
      const x1 = Math.max(...xs) + 6;
      ctx.fillRect(x0, y0 - 2, x1 - x0, G - y0 + 4);
      // 中足の よこの すじ（うろこの わ）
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

// ---------- ヴェロキラプトル（真横・左むき・あるく すがた） ----------
// 資料の 数字（全長 L ＝ 180 として 描く。1cm ≒ 1）: 全長 1.5〜2m。あたま（頭骨）は 23cm で L の 1/8、ながく ひくい（はなさきが すこし 上に そる）。
// くびは S字、こしの 高さは L の 1/4 くらい。しっぽは L の 1/2 で まっすぐ かたい（ほねの すじで かためて いた）。
// あし: もも 16・すね 21・中足 9（ドロマエオサウルスの なかまは 中足が みじかい）。第2指の 大きな かぎづめは 地面から もちあげる。
// うでは ながく 3本の ゆびに かぎづめ。前腕に 羽の つけねの こぶ（2007年）→ うでに つばさの ような 羽（とぶ ほどでは ない）。からだも 羽で おおう。
// 色は わからない ので、図鑑で よく 使われる あかちゃ色に くろっぽい おび
const VELO = (() => {
  const nearH = ikLeg([-5, 0, 5.4], [16, 21, 9], [3.8, 2.4, 1.9], -15, -18, -1);
  const farH = ikLeg([-3, -1, 4.8], [16, 21, 9], [3.4, 2.2, 1.7], 5, -42, -1);
  const tail = [[2, -6], [18, -8], [36, -10.4], [54, -12.4], [70, -13.8], [80, -14.6]];
  return {
    nearH, farH, tail,
    body: [
      // あたま（ながく ひくい。うしろの ほおが すこし 高い）・下あご
      { e: [-79, -23, 11.6, 4, 0.06] },
      { e: [-70.4, -24.2, 5.6, 5, 0], k: 3 },
      { e: [-78, -19.6, 10.4, 2.1, 0.12], k: 2 },
      // くび（S字）
      ...chain([[-67, -24, 3.6], [-61, -20, 4], [-55.6, -13, 4.8], [-50, -6, 6.2]], 2.5),
      // むね・どう・こし
      { e: [-37, -1, 13, 8.4, 0.16], k: 5 },
      { e: [-21, -2.5, 15, 8.8, 0.04], k: 5 },
      { e: [-6, -4.4, 10, 8.2, -0.04], k: 5 },
      // しっぽ（まっすぐ かたい。つけねだけ 大きく とけあわせる）
      { c: [2, -6, 6.4, 18, -8, 4.6], k: 5 },
      ...chain([[18, -8, 4.6], [36, -10.4, 3.4], [54, -12.4, 2.4], [70, -13.8, 1.5], [80, -14.6, 0.7]], 0.8),
      // 手前の うしろあし
      { e: [-8, 4, 6.4, 9.6, 0.3], k: 4 },
      ...chain(nearH, 2),
      { e: [nearH[1][0] + 1.6, nearH[1][1] + 3.8, 3, 5.6, -0.35], k: 2 }, // ふくらはぎ
      ...theroToes(nearH, 7),
    ],
    far: [...chain(farH, 1.8), ...theroToes(farH, 6.6)],
  };
})();
const velociraptor = {
  group: 'dromaeo', level: 1, similar: ['microraptor', 'compsognathus', 'oviraptor'],
  box: [-92, -30, 94, 41],
  draw(ctx) {
    const edge = '#3a2214';
    groundShadow(ctx, -28, 16);
    // むこうがわの うしろあしと うで（こい 色）
    for (const lg of blob(VELO.far, { all: true })) shape(ctx, lg, vgrad(ctx, 0, 40, ['#5a3a22', '#6a5a48', '#5a4c3c']), edge, 0.45);
    theroClaws(ctx, VELO.farH, 6.6, { size: 0.75 });
    sickle(ctx, VELO.farH, 5.8, '#5a4c3c', '#2e2016', edge);
    handClaws(ctx, [-36, 5], [[5.2, PI * 0.72, 1], [6, PI * 0.8, 1.05], [4.6, PI * 0.88, 0.9]], '#5a3820', edge, '#2a1a10');
    // しっぽの 羽（先の ほう 半分。こい 帯）。からだより 先に 描いて、つけねを しっぽの 中に かくす
    tailFrond(ctx, VELO.tail, 0.4, 8, 14, 0.46, 2.8, '#6a4226', 'rgba(36,20,10,0.7)', { fringe: 'rgba(236,210,170,0.45)', bands: [[0.58, 0.78, 'rgba(24,12,6,0.45)']], tipLen: 15 });
    // 手前の からだ（あたま・くび・どう・しっぽ・うしろあし ひとつづき）
    const body = blob(VELO.body);
    baseFill(ctx, body, ['#6a4026', '#8e5a34', '#b88250', '#e6d2ae']);
    within(ctx, body, () => {
      // おなかの うすい 色（のど・むね・はら）
      ctx.fillStyle = vgrad(ctx, -4, 10, ['rgba(236,220,190,0)', 'rgba(236,220,190,0.7)', 'rgba(236,220,190,0)']);
      ctx.fillRect(-70, -4, 64, 14);
      // せなかと しっぽの ふぞろいな こげ茶の おび
      const rb = seeded(3101);
      let x = -52;
      while (x < 80) {
        const w = 1.6 + rb() * 3;
        const top = -32;
        const d = 4 + rb() * 5;
        const y0 = x < -40 ? -14 : x < 2 ? -11 : -12 - (x - 2) * 0.03;
        shape(ctx, [[x - w * 0.5, top], [x + w * 0.5, top], [x + w * 0.35 + 1.2, y0 + d], [x - w * 0.25 + 0.8, y0 + d * 1.15]], 'rgba(46,24,12,0.32)', null);
        x += 5 + rb() * 7;
      }
      // かおの もよう（目の うしろの こい すじ）と はなさきの うろこの はだ
      stroke(ctx, [[-72, -25.4], [-67, -24.6], [-62, -22]], 'rgba(46,24,12,0.4)', 1.4);
      ctx.fillStyle = lgrad(ctx, -91, -22, -80, -22, ['rgba(150,120,96,0.7)', 'rgba(150,120,96,0)']);
      ctx.fillRect(-92, -30, 14, 14);
      // ももの まるみ
      bulge(ctx, -8, 0, 10, 'rgba(255,238,210,0.2)');
    });
    // 羽の コート（せなかから うしろへ、くびは うしろ下へ、ももは 下へ ながれる）
    const flow = (fx, fy) => (fx < -52 ? 0.9 : fy > 6 ? 1.35 : 0.18 + Math.max(0, fy) * 0.03);
    plumage(ctx, body, flow, 3102, { n: 300, len: 3.4, w: 0.42, color: 'rgba(44,24,12,0.4)' });
    plumage(ctx, body, flow, 3103, { n: 200, len: 3, w: 0.36, color: 'rgba(255,232,196,0.28)' });
    // ひざから 下は うろこ（羽の ない 中足と ゆび）
    scalyShins(ctx, body, [VELO.nearH], VELO.nearH[2][1] - 1, 'rgba(120,98,78,0.92)', 'rgba(50,34,22,0.4)');
    volume(ctx, body, { dark: 0.15, wide: 3, light: 0.08 });
    shape(ctx, body, null, edge, 0.55);
    // ふさふさの ふち（うなじ・せなか・ももの うしろ）。からだと 同じ 色で 小さく
    tufts(ctx, [[-64, -26.6], [-58, -22], [-53, -15]], 2, 2, -0.2, '#7a4a2a', 'rgba(58,34,20,0.5)', 3104);
    tufts(ctx, [[-1, 0], [0.4, 5], [-1, 10]], 2, 2.2, PI * 0.15, '#9a6a40', 'rgba(58,34,20,0.5)', 3105);
    // 手前の 足の ゆび・第2指の かぎづめ（もちあげる）
    theroClaws(ctx, VELO.nearH, 7, { size: 0.8 });
    sickle(ctx, VELO.nearH, 6.6, '#7a6450', '#2e2016', edge);
    // 手前の うで: たたんだ つばさ（むねの よこ。羽の ならびは とりと 同じ）と、前の かどから 出る 3本の ゆび
    handClaws(ctx, [-44.6, 4.6], [[6, PI * 0.66, 1.15], [7, PI * 0.74, 1.2], [5.4, PI * 0.82, 1.05]], '#7a4c2c', edge, '#2a1a10');
    foldedWing(ctx, [-45, 1.6], [-16, 13], 9.4, {
      prim: '#3e2414', primFringe: 'rgba(220,190,150,0.4)',
      sec: '#4e2e1a', secFringe: 'rgba(226,196,156,0.4)',
      tert: '#5e3820', tertFringe: 'rgba(232,204,166,0.5)',
      great: '#6a4024', greatFringe: 'rgba(236,210,172,0.5)', greatTip: 'rgba(30,16,8,0.4)',
      median: '#7a4a2a', medianFringe: 'rgba(240,214,176,0.5)',
      lesser: '#8a5632', lesserLine: 'rgba(50,28,14,0.35)',
      edge: 'rgba(36,20,10,0.6)',
    }, { nPrim: 4, nSec: 4, primProj: 0.18, seed: 3108 });
    // 口（とじる。歯の 先だけ すこし）・はなの あな・目
    const rt = seeded(3106);
    for (let k = 0; k < 8; k++) {
      const tx = -88.6 + k * 2.2 + rt() * 0.3;
      shape(ctx, [[tx - 0.35, -20.9], [tx + 0.1, -20.9 + 0.7, 1], [tx + 0.4, -20.8]], '#f2ead6', 'rgba(60,40,24,0.5)', 0.15);
    }
    stroke(ctx, [[-89.6, -21], [-84, -21.2], [-78, -21], [-72, -21.4], [-68.4, -21.2]], '#2a160c', 0.55);
    shape(ctx, ell(-87.6, -24, 0.9, 0.55, 10, -0.2), '#1e120a', null);
    dinoEye(ctx, -73.6, -25.2, 1.25, { iris: '#c89a3a' });
  },
};

// はねの ある 2本あしの きょうりゅうを 描く じゅん（ヴェロキラプトルと 同じ）:
// あしもとの かげ → むこうの あし → behind（むこうの うで・しっぽの 羽 など）→ 手前の からだを ぬる → paint（もよう）→ 羽の コート
// → ひざから 下の うろこ → まるみ → ふち → front（目・くちばし・つばさ・つめ など）
function drawBiped(ctx, o) {
  groundShadow(ctx, o.shadow[0], o.shadow[1]);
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

// ---------- ミクロラプトル（真横・左むき・地面に 立って つばさを 半分 ひろげる） ----------
// 資料の 数字（全長 L ＝ 180 として 描く。1cm ≒ 2.3）: 全長 60〜80cm（大きな カラス くらい）。あたまは L の 1/10、しっぽは L の 1/2 いじょう。
// うでに ながい かざきり羽の つばさ、うしろあしの すねと 足の こうにも ながい 羽（4まいの つばさ。2003年）。しっぽの 先に 細い 羽の おうぎ と ながい 2まいの 羽（2012年）。
// 色は 化石の 羽の つくり（メラノソーム）から わかって いる: ほぼ まっくろで、あおっぽい つや（2012年）。4まいの つばさが 見える ように、うでの つばさを 上へ 半分 ひろげた すがた
const MICRO = (() => {
  const nearH = ikLeg([-22, 1, 3.6], [15, 20, 10.5], [2.6, 1.7, 1.4], -30, -16, -1);
  const farH = ikLeg([-20, 0, 3.2], [15, 20, 10.5], [2.4, 1.6, 1.3], -12, -38, -1);
  const tail = [[-16, -2], [-2, -3], [18, -4], [38, -5], [56, -5.6], [68, -6]];
  return {
    nearH, farH, tail,
    body: [
      { e: [-80, -15, 8.6, 4.4, 0.05] },
      { e: [-73, -16, 4.8, 4.8], k: 3 },
      { e: [-80, -11.8, 7.6, 1.8, 0.1], k: 2 },
      ...chain([[-71, -16, 3.2], [-66, -13, 3.6], [-62, -7, 4.4], [-57, -2, 5.6]], 2.5),
      { e: [-47, 1, 10, 7.4, 0.2], k: 4 },
      { e: [-34, 0.4, 11, 7.2], k: 4 },
      { e: [-22, -1.4, 7.6, 6.6], k: 4 },
      { c: [-16, -2, 4.6, -2, -3, 3.2], k: 4 },
      ...chain([[-2, -3, 3.2], [18, -4, 2.2], [38, -5, 1.6], [56, -5.6, 1.1], [68, -6, 0.6]], 0.7),
      { e: [-24, 5, 4.6, 7, 0.3], k: 3 },
      ...chain(nearH, 1.6),
      ...theroToes(nearH, 5.4),
    ],
    far: [...chain(farH, 1.4), ...theroToes(farH, 5)],
  };
})();
// 上へ ひろげた つばさ（真横。とりが つばさを もちあげて 見せる すがた）: かた S（むねの 上・からだの りんかくの 中）→ ひじ E → 手くび W → 手の 先 F。
// かざきり羽は うでの うしろの ふちから 生える: 手（W→F）から 初列（いちばん 長く、うしろ上へ）、前腕（E→W）から 次列（うしろへ）、
// うでの つけね（S→E）から 三列（せなかの 上に ねて からだに かさなる）。かた・ひじ・手くびの 三角は 羽で おおわれた まくで うめ、
// うでの ほねは 羽の 下に しずめ、さいごに おおい羽を うでの 上と かたに かさねる（つばさの つけねが からだに かかり、すきまが できない）。
// 手くびの 前の ふちから 3本の かぎづめの ゆび。o = { fill, fringe, edge, prim: [手の 先の 長さ, 手くびの 長さ], sec: [手くび, ひじ], tert: [ひじ, かた],
//   aPrim: [むき（先）, むき（手くび）], aSec: [手くび, ひじ], aTert: [ひじ, かた], w, front（手前の つばさは true: おおい羽・ゆび・前の ふちも 描く）, claws, nail }
function raisedWing(ctx, S, E, W, F, o) {
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const row = (A, B, n, lens, angs, w, k0 = 0) => {
    for (let i = n - 1; i >= 0; i--) {
      const t = i / (n - 1);
      const b = lerp(A, B, t);
      const l = lens[0] + (lens[1] - lens[0]) * t;
      const a = angs[0] + (angs[1] - angs[0]) * t;
      // ねもとを すこし うでの 中へ（羽が うでから 生えて 見える）
      feather(ctx, [b[0] - Math.cos(a) * k0, b[1] - Math.sin(a) * k0], [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], w, o.fill, o.edge, { tip: 0.45, fringe: o.fringe, fringeW: 0.32, base: 0.85, bend: o.bend ?? -0.4 });
    }
  };
  // かざきり羽: 初列（手）→ 次列（前腕）→ 三列（うでの つけね）。うちがわの 羽が 外がわの 羽の ねもとに かさなる
  row(F, W, 6, o.prim, o.aPrim, o.w, 1);
  row(W, E, 6, o.sec, o.aSec, o.w, 1);
  row(E, S, 5, o.tert, o.aTert, o.w * 1.05, 1);
  // かた・ひじ・手くびの あいだの まく（羽で おおわれた ひふ）と、うで（ほねの まわりの 肉）
  const lead = [S, lerp(S, W, 0.3).map((v, i) => v + (i === 0 ? -2 : 0)), lerp(S, W, 0.65).map((v, i) => v + (i === 0 ? -2.2 : 0)), W];
  shape(ctx, [S, ...lead.slice(1), E], o.fill, null);
  for (const [A, B, wa, wb] of [[S, E, 4.4, 3.2], [E, W, 3.2, 2.4], [W, F, 2.4, 1.4]]) limb(ctx, A, B, wa, wb, o.fill, null);
  if (!o.front) return;
  // おおい羽: 手と 前腕の 上に 2れつ（かざきり羽と 同じ むき）、うでの つけねと かたに 1れつ（うしろへ ねて からだに かかる）
  const cover = (A, B, n, lens, angs, w) => {
    for (let i = n - 1; i >= 0; i--) {
      const t = i / (n - 1);
      const b = lerp(A, B, t);
      const l = lens[0] + (lens[1] - lens[0]) * t;
      const a = angs[0] + (angs[1] - angs[0]) * t;
      feather(ctx, [b[0] - Math.cos(a) * 1.4, b[1] - Math.sin(a) * 1.4], [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], w, o.fill, o.edge, { tip: 0.5, fringe: o.fringe, fringeW: 0.28, base: 0.9 });
    }
  };
  cover(F, W, 5, [o.prim[0] * 0.34, o.prim[1] * 0.34], o.aPrim, o.w * 0.85);
  cover(W, E, 5, [o.sec[0] * 0.4, o.sec[1] * 0.42], o.aSec, o.w * 0.85);
  cover(F, W, 4, [o.prim[0] * 0.18, o.prim[1] * 0.18], o.aPrim, o.w * 0.75);
  cover(W, E, 4, [o.sec[0] * 0.22, o.sec[1] * 0.24], o.aSec, o.w * 0.75);
  // まくの 上の 小さな おおい羽（前の ふち S→W から うしろへ）
  cover(lerp(S, W, 0.8), lerp(S, W, 0.3), 3, [4.2, 5.6], [o.aSec[0] + 0.2, o.aTert[1] + 0.2], o.w * 0.75);
  // かたの おおい羽（うでの つけねから うしろへ ねて、からだの せなかに かかる）
  cover(E, S, 5, [o.tert[0] * 0.55, o.tert[1] * 0.62], o.aTert, o.w * 0.95);
  // 前の ふち（かた → 手くび → 手の 先）。からだの 中には 線を ひかない
  stroke(ctx, [lead[1], lead[2], W, lerp(W, F, 0.55), F], o.edge, 0.45);
  // 手くびの 前の 3本の かぎづめの ゆび
  for (const [len, ang, w] of o.claws) {
    const tip = [W[0] + Math.cos(ang) * len, W[1] + Math.sin(ang) * len];
    limb(ctx, lerp(W, F, 0.08), tip, w * 1.1, w * 0.7, o.fill, o.edge, 0.3);
    claw(ctx, tip, ang + 0.15, w * 2.4, w * 0.8, o.nail, 'rgba(0,0,0,0.75)', -0.45);
  }
}

// あしの 羽（すね と 足の こうの うしろから うしろ下へ）。J = あしの 関節
function legWing(ctx, J, lens, fill, edge, fringe) {
  const [, knee, ankle, ball] = J;
  const n = 7;
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1); // 0 = ひざ、1 = 足の こうの 先
    const b = t < 0.55 ? [knee[0] + (ankle[0] - knee[0]) * (t / 0.55), knee[1] + (ankle[1] - knee[1]) * (t / 0.55)]
      : [ankle[0] + (ball[0] - ankle[0]) * ((t - 0.55) / 0.45) * 0.8, ankle[1] + (ball[1] - ankle[1]) * ((t - 0.55) / 0.45) * 0.8];
    const l = lens[0] + (lens[1] - lens[0]) * t;
    const a = 0.75 - t * 0.62;
    feather(ctx, b, [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], 2.4, fill, edge, { tip: 0.45, fringe, fringeW: 0.3, base: 0.8 });
  }
}
const microraptor = {
  group: 'dromaeo', level: 3, similar: ['velociraptor', 'compsognathus', 'oviraptor'],
  box: [-90, -61, 92, 44],
  draw(ctx) {
    const edge = '#0a0b0e';
    const black = '#14171c';
    const sheen = 'rgba(110,160,240,0.5)';
    const fEdge = 'rgba(0,0,0,0.65)';
    // つばさ: かた（むねの 上。からだの 中）から ひじ・手くび・手の 先へ。上へ 半分 ひろげる
    const wing = (front, fill, fringe) => ({
      fill, fringe, edge: fEdge, w: 3.2, front,
      prim: [27, 23], aPrim: [-0.92, -0.46], sec: [21, 15], aSec: [-0.3, 0.34], tert: [15, 12], aTert: [0.3, 0.12],
      claws: [[3.6, PI * 1.06, 0.75], [4.2, PI * 0.99, 0.8], [3.2, PI * 0.92, 0.7]], nail: '#5a5a62',
    });
    drawBiped(ctx, {
      shadow: [-38, 4], far: MICRO.far, farGrad: [0, ['#0c0d10', '#16181d']], edge,
      farClaws: () => theroClaws(ctx, MICRO.farH, 5, { size: 0.5, nail: '#4a4a50' }),
      behind: () => {
        // しっぽの 先の 羽の おうぎ（ながい 2まいの 羽）
        tailFrond(ctx, MICRO.tail, 0.84, 3, 11, 0.22, 2.2, black, fEdge, { fringe: sheen, tipLen: 24 });
        // むこうの うしろあしの 羽・むこうの うでの つばさ（すこし うしろ）
        legWing(ctx, MICRO.farH, [11, 15], '#0e1014', fEdge, 'rgba(90,130,210,0.35)');
        raisedWing(ctx, [-42, -3], [-31, -17], [-43, -30], [-35, -42], wing(false, '#0c0e12', 'rgba(90,130,210,0.35)'));
        // 手前の うしろあしの 羽（あしの うしろから。つけねは あしの 中に かくれる）
        legWing(ctx, MICRO.nearH, [12, 17], black, fEdge, sheen);
      },
      body: MICRO.body,
      skin: ['#101216', '#181b21', '#22262e', '#30353e'],
      paint: () => {
        // せなかと はなさきの あおい つや
        stroke(ctx, [[-84, -18.6], [-76, -20.4], [-68, -19], [-60, -11], [-50, -5], [-36, -6.4], [-20, -7.8], [0, -6], [30, -6.6]], 'rgba(110,160,240,0.28)', 1.6);
        bulge(ctx, -40, -2, 9, 'rgba(120,170,250,0.16)');
      },
      flow: (fx, fy) => (fx < -56 ? 0.9 : fy > 4 ? 1.3 : 0.15),
      seed: 3201, strands: [240, 170], strandLen: 3, dark: 'rgba(0,0,0,0.5)', light: 'rgba(120,165,240,0.3)',
      front: () => {
        theroClaws(ctx, MICRO.nearH, 5.4, { size: 0.55, nail: '#4a4a50' });
        sickle(ctx, MICRO.nearH, 4, '#2a2c32', '#4a4a50', edge);
        // 手前の つばさ（かたから 生え、上へ 半分 ひろげる。先の かざきり羽が いちばん 長い）
        raisedWing(ctx, [-46, -2], [-36, -15], [-48, -27], [-41, -40], wing(true, black, sheen));
        // 口（とじる）・はなの あな・目
        stroke(ctx, [[-88.4, -11.6], [-82, -12], [-76, -11.8], [-72, -12.4]], '#000', 0.5);
        for (let k = 0; k < 6; k++) shape(ctx, [[-87 + k * 2.2, -11.9], [-86.6 + k * 2.2, -11.3, 1], [-86.2 + k * 2.2, -11.85]], '#e8e2d4', null);
        shape(ctx, ell(-86.6, -16.2, 0.8, 0.5, 10, -0.2), '#000', null);
        dinoEye(ctx, -75.6, -16.8, 1.2, { iris: '#c8a040', lid: 'rgba(0,0,0,0.9)', brow: 'rgba(0,0,0,0.4)' });
      },
    });
  },
};

// ---------- コンプソグナトゥス（真横・左むき・あるく すがた） ----------
// 資料の 数字（全長 L ＝ 180 として 描く。1cm ≒ 1.8）: 全長 0.7〜1.4m（ニワトリ くらいの 体）。とても ほそく、くびと あしが ながく、しっぽは L の 1/2 いじょう。
// あたまは L の 1/10 で とがり、小さな するどい 歯。うでは みじかく、大きな つめの ゆびが 2本（3本めは とても 小さい）。中足が ながい。
// はだ: フランスの 化石の しっぽの よこに 小さな つぶの うろこ。羽の 化石は ない（近い なかまには ふわふわの 毛の ような 羽）→
// からだだけ うすい ふわふわの 羽、しっぽと あしは うろこに した（つばさの ような 大きな 羽は ない）。色は トカゲの ような すじもよう
const COMPSO = (() => {
  const nearH = ikLeg([-25, -6, 3.4], [17, 22, 13], [2.4, 1.5, 1.2], -36, -14, -1);
  const farH = ikLeg([-23, -7, 3], [17, 22, 13], [2.2, 1.4, 1.1], -16, -36, -1);
  return {
    nearH, farH,
    body: [
      { e: [-82, -29, 8.4, 3.4, 0.1] },
      { e: [-75, -30, 4.2, 4], k: 2.5 },
      { e: [-82, -26.2, 7.4, 1.5, 0.14], k: 1.5 },
      ...chain([[-73, -30, 2.6], [-67, -25, 3], [-62, -17, 3.6], [-57, -10, 4.6]], 2),
      { e: [-48, -7, 9, 6.2, 0.2], k: 4 },
      { e: [-36, -7, 10, 6.2], k: 4 },
      { e: [-25, -9, 6.6, 5.6], k: 4 },
      { c: [-19, -10, 4.2, -5, -11, 3], k: 4 },
      ...chain([[-5, -11, 3], [15, -12.6, 2.1], [35, -14, 1.5], [55, -15, 1], [75, -15.6, 0.6], [88, -15.8, 0.3]], 0.6),
      { e: [-27, -2, 4.4, 7, 0.3], k: 3 },
      ...chain(nearH, 1.4),
      ...theroToes(nearH, 6),
    ],
    far: [...chain(farH, 1.2), ...theroToes(farH, 5.6)],
  };
})();
const compsognathus = {
  group: 'compso', level: 3, similar: ['velociraptor', 'microraptor', 'ornithomimus'],
  box: [-91, -35, 90, 41],
  draw(ctx) {
    const edge = '#2c2a18';
    drawBiped(ctx, {
      shadow: [-46, -6], far: COMPSO.far, farGrad: [-10, ['#4e4c30', '#5e5a44']], edge,
      farClaws: () => theroClaws(ctx, COMPSO.farH, 5.6, { size: 0.45 }),
      behind: () => {
        // むこうの うで（ゆび 2本）
        handClaws(ctx, [-46.4, -2], [[3.2, PI * 0.66, 0.75], [2.8, PI * 0.76, 0.7]], '#5a583a', edge, '#2a2618', { clawLen: 2.4 });
      },
      body: COMPSO.body,
      skin: ['#4e4e30', '#6e6c46', '#9a9468', '#e0d8b4'],
      paint: () => {
        // せなかの こい たての すじと、わきの あかるい すじ（トカゲの ような もよう。あたまの うしろ → しっぽ）
        stroke(ctx, [[-76, -32.6], [-68, -29], [-62, -21], [-56, -14.6], [-44, -13.2], [-30, -14.6], [-16, -15.4], [5, -15.6], [30, -17.4], [60, -17.6], [88, -16.6]], 'rgba(36,34,16,0.55)', 2.6);
        stroke(ctx, [[-74, -28], [-66, -22], [-58, -12], [-44, -9.2], [-30, -10.4], [-12, -11.6], [12, -13.4], [40, -15.2], [70, -15.6]], 'rgba(236,230,190,0.4)', 1.1);
        // しっぽの こい わ（ふぞろい）
        const rb = seeded(3301);
        for (let x = 8; x < 86; x += 6 + rb() * 5) shape(ctx, [[x, -20], [x + 1.6 + rb(), -20], [x + 2.4, -8], [x + 0.6, -8]], 'rgba(40,38,18,0.35)', null);
        // のどと おなかの うすい 色
        ctx.fillStyle = vgrad(ctx, -10, -1, ['rgba(232,226,196,0)', 'rgba(232,226,196,0.7)', 'rgba(232,226,196,0)']);
        ctx.fillRect(-70, -10, 56, 10);
      },
      // ふわふわの 羽は どうと くびだけ（しっぽ・あしは うろこ）
      flow: (fx, fy) => (fx > -10 || fy > 4 ? 0.1 : fx < -58 ? 1 : 0.2),
      seed: 3302, strands: [150, 110], strandLen: 2.4, dark: 'rgba(40,38,16,0.35)', light: 'rgba(250,246,214,0.25)',
      scaly: { legs: [COMPSO.nearH], y0: COMPSO.nearH[2][1] - 4, fill: 'rgba(120,114,80,0.85)', line: 'rgba(40,38,18,0.4)' },
      after: () => {
        // しっぽの うろこ（小さな つぶ）
        const tailBox = [[-6, -22], [92, -22], [92, -6], [-6, -6]];
        within(ctx, blob(COMPSO.body), () => {
          const r = seeded(3303);
          for (let i = 0; i < 160; i++) {
            const x = -6 + r() * 96;
            const y = -21 + r() * 14;
            disc(ctx, x + 0.12, y + 0.14, 0.42, 'rgba(36,34,16,0.3)');
            disc(ctx, x - 0.1, y - 0.1, 0.26, 'rgba(250,246,214,0.25)');
          }
        });
        void tailBox;
      },
      front: () => {
        theroClaws(ctx, COMPSO.nearH, 6, { size: 0.5 });
        // 手前の うで（みじかい。大きな つめの ゆびが 2本）
        limb(ctx, [-49.6, -4.4], [-47.4, 0.6], 2.6, 2, '#7a7650', edge, 0.4);
        limb(ctx, [-47.4, 0.6], [-51, 2.8], 2, 1.6, '#7a7650', edge, 0.4);
        handClaws(ctx, [-51, 2.8], [[3.4, PI * 0.62, 0.8], [3, PI * 0.74, 0.72]], '#7a7650', edge, '#2a2618', { clawLen: 2.4 });
        // 口（とじる。小さな 歯の 先）・はなの あな・目
        for (let k = 0; k < 7; k++) shape(ctx, [[-88.4 + k * 1.9, -26.5], [-88 + k * 1.9, -25.9, 1], [-87.6 + k * 1.9, -26.45]], '#f2ecd8', 'rgba(60,56,30,0.5)', 0.12);
        stroke(ctx, [[-89.6, -26.6], [-84, -26.8], [-78, -26.6], [-74.6, -27]], '#22200e', 0.45);
        shape(ctx, ell(-87.8, -29.6, 0.7, 0.45, 10, -0.2), '#1a180a', null);
        dinoEye(ctx, -77.6, -30.6, 1.25, { iris: '#b8902c' });
      },
    });
  },
};

// ---------- オヴィラプトル（真横・左むき・あるく すがた） ----------
// 資料の 数字（全長 L ＝ 180 として 描く。1cm ≒ 1）: 全長 1.6〜2m。あたまは みじかく ふかい。歯の ない オウムの ような くちばし。
// あたまの とさかは あった らしいが 形は わからない（高い とりの ような とさかの 化石は キチパチ だった）→ ひくく まるい とさかに した。
// うでは ながく 3本の まがった つめ。からだと うでは 羽で おおい、しっぽは みじかめで 先に 羽の おうぎ（近い なかまから）。あしは ながい。
// 「たまご どろぼう」と 名づけられたが、じつは 自分の たまごを 温めて いた。色は スレートの はいいろに 白い つばさの おびと あかい とさか
const OVI = (() => {
  const nearH = ikLeg([-14, -8, 4.6], [18, 24, 12], [3.2, 2, 1.7], -24, -14, -1);
  const farH = ikLeg([-12, -9, 4], [18, 24, 12], [2.9, 1.8, 1.5], -4, -36, -1);
  const tail = [[-8, -9], [6, -11], [20, -12.6], [32, -13.6], [42, -14]];
  return {
    nearH, farH, tail,
    body: [
      { e: [-71, -34, 7.6, 6.6] }, // ずがい
      { e: [-77.4, -32, 5, 5], k: 3 }, // はなさき（くちばしの つけね）
      { e: [-74.6, -27.4, 6, 3, 0.1], k: 2.5 }, // 下あご（ふかい）
      ...chain([[-66, -32, 3.8], [-60, -26, 4.4], [-55, -18, 5.2], [-50, -11, 6.6]], 2.5),
      { e: [-40, -6, 11, 8.6, 0.2], k: 5 },
      { e: [-27, -5, 12.6, 9], k: 5 },
      { e: [-14, -8, 8.6, 7.6], k: 5 },
      { c: [-8, -9, 5.4, 6, -11, 3.8], k: 5 },
      ...chain([[6, -11, 3.8], [20, -12.6, 2.6], [32, -13.6, 1.6], [42, -14, 0.8]], 0.8),
      { e: [-16, -2, 6.4, 9.6, 0.3], k: 4 },
      ...chain(nearH, 2),
      { e: [nearH[1][0] + 1.6, nearH[1][1] + 4, 3, 5.8, -0.35], k: 2 },
      ...theroToes(nearH, 7.6),
    ],
    far: [...chain(farH, 1.8), ...theroToes(farH, 7.2)],
  };
})();
const oviraptor = {
  group: 'ovirapt', level: 3, similar: ['velociraptor', 'ornithomimus', 'therizinosaurus'],
  box: [-86, -46, 66, 41],
  draw(ctx) {
    const edge = '#1e2228';
    drawBiped(ctx, {
      shadow: [-38, 4], far: OVI.far, farGrad: [-10, ['#2e343c', '#6a6a6e']], edge,
      farClaws: () => theroClaws(ctx, OVI.farH, 7.2, { size: 0.7 }),
      behind: () => {
        // しっぽの 先の 羽の おうぎ（先の ほうだけ。ヴェロキラプトルより しっぽが みじかい）
        tailFrond(ctx, OVI.tail, 0.72, 4, 15, 0.6, 3.2, '#2a3038', 'rgba(14,16,20,0.7)', { fringe: 'rgba(230,232,236,0.5)', bands: [[0.7, 0.86, 'rgba(240,240,240,0.55)']], tipLen: 17 });
        handClaws(ctx, [-41, -4], [[6.6, PI * 0.7, 1.2], [7.6, PI * 0.78, 1.25], [6, PI * 0.86, 1.1]], '#3a424c', edge, '#1e1a16');
      },
      body: OVI.body,
      skin: ['#3a424e', '#56606c', '#7c8692', '#dcd8ce'],
      paint: () => {
        // のど・むね・おなかの 白っぽい 羽
        ctx.fillStyle = vgrad(ctx, -14, 4, ['rgba(232,230,224,0)', 'rgba(232,230,224,0.75)', 'rgba(232,230,224,0)']);
        ctx.fillRect(-70, -14, 60, 18);
        // かおの まわりの こい 羽と 目の うしろの 白い すじ
        stroke(ctx, [[-68, -36], [-63, -33], [-58, -27]], 'rgba(20,24,30,0.4)', 2.4);
        stroke(ctx, [[-69, -30.6], [-64, -29], [-60, -25]], 'rgba(240,240,240,0.5)', 0.9);
        // せなかの ふぞろいな こい まだら
        const rb = seeded(3401);
        for (let k = 0; k < 10; k++) shape(ctx, ell(-46 + rb() * 80, -16 + rb() * 5, 1.6 + rb() * 2.4, 0.9 + rb() * 0.8, 8, (rb() - 0.5) * 0.6), 'rgba(24,28,34,0.3)', null);
        bulge(ctx, -16, -4, 9, 'rgba(255,255,255,0.18)');
      },
      flow: (fx, fy) => (fx < -50 ? 0.9 : fy > 0 ? 1.3 : 0.18),
      seed: 3402, strands: [260, 170], strandLen: 3.2, dark: 'rgba(16,20,26,0.4)', light: 'rgba(240,244,250,0.28)',
      scaly: { legs: [OVI.nearH], y0: OVI.nearH[2][1] - 1, fill: 'rgba(110,104,100,0.92)', line: 'rgba(40,36,34,0.4)' },
      front: () => {
        theroClaws(ctx, OVI.nearH, 7.6, { size: 0.75 });
        tufts(ctx, [[-63, -36], [-58, -31], [-54, -24]], 2, 2, -0.25, '#4a525e', 'rgba(20,24,30,0.5)', 3403);
        tufts(ctx, [[-9, -6], [-8, -1], [-10, 4]], 2, 2.2, PI * 0.15, '#5e6874', 'rgba(20,24,30,0.5)', 3404);
        // 手前の うで: ながい ゆび 3本と、たたんだ つばさ（白い おびの ある 大おおい羽）
        handClaws(ctx, [-46, -6], [[7, PI * 0.64, 1.3], [8, PI * 0.72, 1.35], [6.4, PI * 0.8, 1.2]], '#56606c', edge, '#1e1a16');
        foldedWing(ctx, [-46.6, -9], [-14, 4], 11, {
          prim: '#1c2026', primFringe: 'rgba(220,224,230,0.45)',
          sec: '#262c34', secFringe: 'rgba(226,230,236,0.45)',
          tert: '#323a44', tertFringe: 'rgba(232,236,240,0.5)',
          great: '#3e4652', greatFringe: 'rgba(236,240,244,0.5)', greatTip: 'rgba(244,244,244,0.85)', greatTipLen: 0.34,
          median: '#4a5460', medianFringe: 'rgba(236,240,244,0.5)',
          lesser: '#56606c', lesserLine: 'rgba(20,24,30,0.35)',
          edge: 'rgba(14,16,20,0.6)',
        }, { nPrim: 4, nSec: 4, primProj: 0.18, seed: 3405 });
        // ひくく まるい とさか（はなさきから ひたいへ。つけねは あたまに しずめる）
        const crest = [[-78.4, -35.2], [-78.2, -37.6], [-76.4, -39.8], [-73.4, -40.6], [-70.6, -39.6], [-68.8, -37.6]];
        const crestFill = [...crest, [-70.6, -36.4], [-75.4, -35.4]];
        shape(ctx, crestFill, lgrad(ctx, -78, -40, -69, -36, ['#d06a40', '#b4523a', '#8a4232']), null);
        within(ctx, crestFill, () => stroke(ctx, [[-77.2, -37.4], [-74.4, -39.4], [-71.4, -39]], 'rgba(255,220,190,0.4)', 0.7));
        stroke(ctx, crest, edge, 0.5);
        // くちばし（歯は ない。上の くちばしは 先が 下へ まがる オウムの 形。下の くちばしは ふかい）
        const upper = [[-76, -34.4], [-80.4, -33.4], [-83.6, -31], [-85.2, -27.6, 1], [-82.8, -28.6], [-79.6, -28.8], [-75.6, -29.4]];
        const lower = [[-75.6, -29], [-80, -28.4], [-83, -27.4, 1], [-81, -25.8], [-77, -24.4], [-73.6, -24.8]];
        shape(ctx, lower, lgrad(ctx, -83, -28, -74, -25, ['#8a6a30', '#c8a058']), edge, 0.45);
        shape(ctx, upper, lgrad(ctx, -85, -28, -76, -34, ['#4a3a24', '#b89048', '#d8b468']), edge, 0.45);
        stroke(ctx, [[-82.6, -28.4], [-79, -28.8], [-74.6, -29.4], [-71.6, -29.2]], 'rgba(30,24,14,0.8)', 0.45);
        shape(ctx, ell(-78.6, -31.8, 0.8, 0.5, 10, -0.3), 'rgba(30,24,14,0.85)', null);
        dinoEye(ctx, -70.4, -34, 1.35, { iris: '#c87830' });
      },
    });
  },
};

// ---------- オルニトミムス（真横・左むき・あるく すがた） ----------
// 資料の 数字（全長 L ＝ 180 として 描く。1cm ≒ 0.5）: 全長 3.5〜3.8m。ダチョウに にた すがた: 小さな あたま（L の 1/15）に 大きな 目と 歯の ない くちばし、
// ほそながい くび、ながい あし（すねは ももより ながい。こしの 高さは L の 0.4）、まっすぐ かたい ながい しっぽ。
// 2012年（北海道大学と カナダの 研究）: からだは みじかい 羽で おおわれ、おとなは 前腕に つばさの ような 大きな 羽（子どもには ない）→ とぶ ためでは なく 見せる ため。
// すねから 下は うろこ。色は ダチョウの ような こげ茶に 白い つばさの おび
const ORNI = (() => {
  const nearH = ikLeg([-6, -28, 6], [26, 32, 21], [4.2, 2.6, 2.1], -18, -12, -1);
  const farH = ikLeg([-4, -29, 5.4], [26, 32, 21], [3.8, 2.4, 1.9], 4, -36, -1);
  const tail = [[6, -35], [22, -36], [42, -36.4], [62, -36], [80, -35.2], [92, -34.6]];
  return {
    nearH, farH, tail,
    body: [
      { e: [-62, -69, 5.6, 3.4, 0.12] }, // あたま
      { e: [-68.6, -67.4, 3.8, 1.7, 0.22], k: 1.5 }, // くちばし
      { e: [-63, -66.4, 4.6, 1.8, 0.16], k: 1.5 }, // 下あご
      ...chain([[-58, -67, 2.6], [-55, -61, 2.9], [-51, -52, 3.4], [-45, -42, 4.4], [-37, -34, 6]], 2),
      { e: [-26, -31, 13, 9.6, 0.15], k: 5 },
      { e: [-13, -31, 14, 10], k: 5 },
      { e: [-2, -34, 10, 8.4], k: 5 },
      { c: [6, -35, 6.4, 22, -36, 4.6], k: 5 },
      ...chain([[22, -36, 4.6], [42, -36.4, 3.2], [62, -36, 2.1], [80, -35.2, 1.2], [92, -34.6, 0.5]], 0.7),
      { e: [-8, -21, 7.4, 11.6, 0.3], k: 4 },
      ...chain(nearH, 2.2),
      { e: [nearH[1][0] + 2, nearH[1][1] + 5, 3.8, 7.6, -0.3], k: 2.4 },
      ...theroToes(nearH, 11),
    ],
    far: [...chain(farH, 2), ...theroToes(farH, 10.4)],
  };
})();
const ornithomimus = {
  group: 'ornithomim', level: 3, similar: ['oviraptor', 'therizinosaurus', 'compsognathus'],
  box: [-74, -74, 94, 41],
  draw(ctx) {
    const edge = '#2a2218';
    drawBiped(ctx, {
      shadow: [-36, 14], far: ORNI.far, farGrad: [-30, ['#3e342a', '#8a7c70']], edge,
      farClaws: () => theroClaws(ctx, ORNI.farH, 10.4, { size: 0.9 }),
      behind: () => {
        handClaws(ctx, [-30, -27], [[7.6, PI * 0.68, 1], [8.2, PI * 0.74, 1], [7.8, PI * 0.8, 1]], '#4a3e32', edge, '#1e1812');
      },
      body: ORNI.body,
      skin: ['#4a3e32', '#6e6050', '#9a8a76', '#e6dcc8'],
      paint: () => {
        // のど・むね・おなかの 白っぽい 羽
        ctx.fillStyle = vgrad(ctx, -38, -20, ['rgba(236,230,216,0)', 'rgba(236,230,216,0.8)', 'rgba(236,230,216,0)']);
        ctx.fillRect(-60, -38, 64, 18);
        stroke(ctx, [[-60, -64], [-54, -56], [-49, -46], [-43, -37]], 'rgba(236,230,216,0.5)', 2.4);
        // あたまと くびの うしろの こい 羽、せなかの ふぞろいな まだら
        stroke(ctx, [[-64, -72], [-58, -71], [-54, -64], [-50, -55], [-44, -45]], 'rgba(40,32,24,0.4)', 2.2);
        const rb = seeded(3501);
        for (let k = 0; k < 9; k++) shape(ctx, ell(-34 + rb() * 70, -40 + rb() * 4, 1.8 + rb() * 2.6, 0.9 + rb() * 0.7, 8, (rb() - 0.5) * 0.5), 'rgba(40,32,24,0.3)', null);
        bulge(ctx, -8, -24, 10, 'rgba(255,250,240,0.18)');
      },
      flow: (fx, fy) => (fx < -36 ? 1.1 : fy > -24 ? 1.35 : 0.16),
      seed: 3502, strands: [300, 200], strandLen: 3.2, dark: 'rgba(36,28,20,0.38)', light: 'rgba(255,248,232,0.28)',
      scaly: { legs: [ORNI.nearH], y0: ORNI.nearH[2][1] - 2, fill: 'rgba(150,132,118,0.92)', line: 'rgba(50,40,32,0.4)' },
      front: () => {
        theroClaws(ctx, ORNI.nearH, 11, { size: 0.9 });
        tufts(ctx, [[-2, -27], [-1, -21], [-3, -15]], 2.2, 2.6, PI * 0.15, '#7a6c5a', 'rgba(40,32,24,0.5)', 3503);
        // 手前の うで: ほそながい 3本の ゆび（同じ くらいの 長さ）と、前腕の つばさ（くろっぽい 羽に 白い おび）
        handClaws(ctx, [-35, -29], [[8, PI * 0.62, 1.05], [8.8, PI * 0.68, 1.05], [8.2, PI * 0.74, 1.05]], '#7a6a56', edge, '#1e1812');
        foldedWing(ctx, [-35.6, -32], [-6, -20], 11, {
          prim: '#2a221a', primFringe: 'rgba(240,236,226,0.6)',
          sec: '#32281e', secFringe: 'rgba(240,236,226,0.55)',
          tert: '#3a3024', tertFringe: 'rgba(244,240,230,0.6)',
          great: '#3e3428', greatFringe: 'rgba(244,240,230,0.6)', greatTip: 'rgba(246,242,234,0.9)', greatTipLen: 0.36,
          median: '#4a3e30', medianFringe: 'rgba(244,240,230,0.5)',
          lesser: '#6e6050', lesserLine: 'rgba(40,32,24,0.35)',
          edge: 'rgba(20,16,10,0.6)',
        }, { nPrim: 4, nSec: 4, primProj: 0.2, seed: 3504 });
        // くちばし（歯は ない。ほそく とがる）・目（大きい）
        const bk = [[-64.6, -70.4], [-69, -69.2], [-72.6, -67.4], [-73.8, -66.2, 1], [-70, -65.6], [-66, -65.4], [-63.6, -65.6]];
        shape(ctx, bk, lgrad(ctx, -74, -66, -64, -70, ['#3a3026', '#8a7a66']), edge, 0.4);
        stroke(ctx, [[-73.4, -66.2], [-69, -66.4], [-65, -66.6], [-62, -66.8]], 'rgba(20,16,10,0.8)', 0.45);
        dinoEye(ctx, -61, -69.6, 1.55, { iris: '#a86a2a', brow: 'rgba(40,32,24,0.25)' });
      },
    });
  },
};

// ---------- テリジノサウルス（真横・左むき・からだを 起こして 立つ） ----------
// 資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 18）: 全長 10m くらい（ほねは うで・あしの 一部しか ない ので 体つきは 近い なかまから）。
// からだを ななめに 起こし（むねが こしより 高い）、ながい くび、小さな あたまに 歯の ない くちばし、大きな まるい おなか、みじかい しっぽ。
// うでは ながく、手に とても 長く 平たい かぎづめ（ほねで 50cm いじょう、つめの さやを 入れると 1m ちかい）。足は 4本の ゆびで 体重を ささえる。
// からだは ふさふさの 羽（近い なかまの 化石から）。植物を 食べる じゅうきゃくるい。色は あかちゃ色の 羽
const THERI = (() => {
  const nearH = ikLeg([14, 0, 9], [22, 20, 9], [6, 4.4, 3.6], 8, -8, -1);
  const farH = ikLeg([18, -1, 8], [22, 20, 9], [5.4, 4, 3.2], 26, -20, -1);
  return {
    nearH, farH,
    body: [
      { e: [-34, -61, 6, 4, -0.15] }, // あたま
      { e: [-39.6, -59.6, 3.6, 2.4, -0.1], k: 1.5 }, // くちばし
      { e: [-35, -57.4, 5, 1.8, -0.1], k: 1.5 },
      ...chain([[-29, -59, 4.2], [-26, -51, 5], [-21, -41, 6.6], [-15, -29, 9]], 3.5),
      { e: [-10, -18, 13, 14, -0.5], k: 7 }, // むね（高い）
      { e: [3, -1, 19, 17.6, -0.45], k: 8 }, // まるい おなか
      { e: [17, -6, 12, 11], k: 7 }, // こし
      { c: [26, -3, 8.6, 40, 4, 5], k: 5 },
      ...chain([[40, 4, 5], [50, 10, 2.8], [57, 14.6, 1]], 0.8),
      { e: [12, 7, 9, 13, 0.25], k: 5 },
      ...chain(nearH, 3),
      { e: [nearH[1][0] + 2.4, nearH[1][1] + 4.6, 4.6, 7.4, -0.3], k: 2.4 },
      ...theroToes(nearH, 8),
    ],
    far: [...chain(farH, 2.6), ...theroToes(farH, 7.4)],
  };
})();
// テリジノサウルスの うで: うしろへ たれる ながい 羽 → 羽で おおわれた 太い うで（ひとつづきの りんかく）→ 手 → 3本の とても 長い 平たい かぎづめ（下・前へ たれる）
function scytheArm(ctx, S, E, W, claws, c) {
  // うでの うしろから たれる ながい 羽
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const b = t < 0.5 ? [S[0] + (E[0] - S[0]) * t * 2, S[1] + (E[1] - S[1]) * t * 2] : [E[0] + (W[0] - E[0]) * (t - 0.5) * 2, E[1] + (W[1] - E[1]) * (t - 0.5) * 2];
    const l = 10 + t * 6;
    const a = 1.05 + t * 0.3;
    feather(ctx, b, [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l], 3, c.feather, c.fEdge, { tip: 0.45, fringe: c.fringe, fringeW: 0.35, base: 0.8 });
  }
  // かぎづめ（うでより 先に 描き、つけねを 手の 中に かくす）
  for (const [len, ang, w, dx, dy] of claws) claw(ctx, [W[0] + dx, W[1] + dy], ang, len, w, c.nail, 'rgba(14,10,8,0.8)', -0.16);
  // うで（かた → ひじ → 手くび → 手）を 1つの りんかくに
  const arm = blob([...chain([[S[0], S[1], c.w[0]], [E[0], E[1], c.w[1]], [W[0], W[1], c.w[2]]], 2), { e: [W[0] - 1, W[1] + 2, c.w[2] * 1.1, c.w[2] * 1.3, -0.4], k: 1.5 }]);
  shape(ctx, arm, lgrad(ctx, S[0], S[1], W[0], W[1] + 6, c.armGrad), null);
  plumage(ctx, arm, () => 1.2, c.seed, { n: 60, len: 4.4, w: 0.4, color: 'rgba(40,22,10,0.4)' });
  plumage(ctx, arm, () => 1.25, c.seed + 1, { n: 40, len: 4, w: 0.34, color: 'rgba(255,236,206,0.28)' });
  volume(ctx, arm, { dark: 0.14, wide: 2.4, light: 0.06 });
  shape(ctx, arm, null, c.edge, 0.5);
  // 前腕の 下の ふさ（羽が うでの ふちから たれる）
  tufts(ctx, [[E[0] - 1, E[1] + c.w[1]], [W[0] + 2, W[1] + c.w[2] * 0.8]], 2.4, 4.4, 1.3, c.feather, c.fEdge, c.seed + 2);
}
const therizinosaurus = {
  group: 'therizino', level: 3, similar: ['ornithomimus', 'oviraptor', 'yutyrannus'],
  box: [-46, -68, 62, 41],
  draw(ctx) {
    const edge = '#2e1e12';
    const armC = (far) => ({
      feather: far ? '#4a2e1a' : '#7a4c2c', fringe: far ? 'rgba(200,160,120,0.3)' : 'rgba(236,206,166,0.45)', fEdge: 'rgba(36,20,10,0.5)',
      armGrad: far ? ['#4a2e1a', '#3a2414'] : ['#9a6a42', '#7a4c2c'], edge, w: [5, 4.2, 3.2], nail: far ? '#1a1410' : '#2c2420', seed: far ? 3611 : 3614,
    });
    drawBiped(ctx, {
      shadow: [-20, 40], far: THERI.far, farGrad: [0, ['#4a3020', '#5e4a3a']], edge,
      farClaws: () => theroClaws(ctx, THERI.farH, 7.4, { size: 1.1 }),
      behind: () => scytheArm(ctx, [-6, -22], [-2, -4], [-14, 6], [[15, PI * 0.58, 2.8, 0, 2], [17, PI * 0.64, 3, -1.6, 2.4], [13, PI * 0.7, 2.6, -3, 2]], armC(true)),
      body: THERI.body,
      skin: ['#5a3a24', '#7e5232', '#a67a50', '#dcc8a8'],
      wide: 4,
      paint: () => {
        // おなかと のどの うすい 色、せなかの こい 色
        ctx.fillStyle = rgrad(ctx, 0, 8, 22, ['rgba(226,206,172,0.6)', 'rgba(226,206,172,0)']);
        ctx.fillRect(-24, -14, 48, 44);
        stroke(ctx, [[-36, -65], [-31, -63], [-27, -56], [-22, -46], [-16, -34], [-8, -26], [6, -18], [20, -16], [36, -6], [52, 6]], 'rgba(46,26,12,0.35)', 5);
        bulge(ctx, 4, -4, 16, 'rgba(255,240,214,0.16)');
      },
      flow: (fx, fy) => (fx < -14 && fy < -26 ? 1.2 : fx > 24 ? 0.5 : 1.15),
      seed: 3601, strands: [300, 180], strandLen: 5.6, dark: 'rgba(40,22,10,0.42)', light: 'rgba(255,236,206,0.3)',
      scaly: { legs: [THERI.nearH], y0: THERI.nearH[2][1] + 1, fill: 'rgba(110,90,74,0.92)', line: 'rgba(40,28,18,0.45)' },
      front: () => {
        theroClaws(ctx, THERI.nearH, 8, { size: 1.2 });
        // 4本めの ゆび（足の うしろがわ。体重を ささえる）の つめ
        claw(ctx, [THERI.nearH[3][0] + 2.6, G - 1.4], PI * 0.92, 2.6, 1.2, '#3a2e20', 'rgba(20,14,8,0.75)', -0.38);
        // ふさふさの ふち（くびの うしろ・せなか・おなかの 下・ももの うしろ）
        tufts(ctx, [[-26, -60], [-21, -50], [-15, -38], [-8, -30], [4, -22], [18, -18], [32, -11], [44, -2]], 1.8, 3.6, -0.4, '#63402a', 'rgba(40,22,10,0.45)', 3602);
        tufts(ctx, [[-14, 6], [-6, 13], [6, 16], [16, 14]], 1.8, 3.4, PI * 0.5, '#b88e66', 'rgba(70,44,24,0.35)', 3603);
        tufts(ctx, [[25, -2], [27, 6], [24, 13]], 1.8, 3, PI * 0.15, '#8a5a34', 'rgba(46,26,12,0.45)', 3604);
        // 手前の うでと とても 長い かぎづめ（ゆび 3本）
        scytheArm(ctx, [-12, -24], [-7, -6], [-20, 5], [[17, PI * 0.56, 3.2, 0.6, 2.6], [19.5, PI * 0.62, 3.4, -1.4, 3], [15, PI * 0.68, 3, -3.2, 2.6]], armC(false));
        // くちばし（歯は ない）・目
        const bk = [[-36.6, -62.4], [-40.6, -61.6], [-43.6, -59.8, 1], [-40.4, -58.6], [-36.6, -58.4]];
        shape(ctx, bk, lgrad(ctx, -44, -60, -36, -62, ['#3a2e22', '#8a7258']), edge, 0.4);
        stroke(ctx, [[-43.2, -59.6], [-39.4, -59.2], [-35.6, -58.8], [-32, -58.6]], 'rgba(20,12,6,0.8)', 0.45);
        dinoEye(ctx, -33.4, -62.4, 1.25, { iris: '#b07a30' });
      },
    });
  },
};

export const SPECIES = {
  velociraptor,
  microraptor,
  compsognathus,
  oviraptor,
  ornithomimus,
  therizinosaurus,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  velociraptor: [[-30, 6], [-17, 30], [-80, -22]],
  microraptor: [[-36, -30], [-30, 2], [80, -6]],
  compsognathus: [[-36, -6], [30, -14], [-46, 0]],
  oviraptor: [[-80, -30], [-73, -40], [-30, -2]],
  ornithomimus: [[-20, 10], [-69, -67], [-22, -27]],
  therizinosaurus: [[-16, 18], [2, 2], [-22, -42]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
