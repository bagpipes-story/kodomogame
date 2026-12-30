// catalog/dino5.js — きょうりゅうの ずかん画 その4（v0.25.0）: りゅうきゃくるい 4種と けんりゅう・よろいりゅう 3種。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が dino.js〜dino5.js を 1つに まとめる。
// 4本あしの 種類は トリケラトプス（dino4.js）と どうぶつの ゾウ（animal3.js）の 組み方: からだは blob の ひとつづきの りんかく、
// あしは ikLeg（ほねの 長さと 足を おく 場所）、むこうがわの あしは 先に こい 色。りゅうきゃくるいの あしは ゾウの ような 柱で、まるい 足。
// 同じ 組み方でも 体の 比率と すがたは 種類ごとに 決める（かげだけで 見分けられる ように）

import { PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, volume, blob, chain, sprinkle } from '../draw.js';
import { G, groundShadow, baseFill, bulge, ikLeg, pebbles, dinoEye } from './dino.js';
// v0.60.0 で 描きなおした 絵。まえの 絵は 消し、いちらんの じゅんばんを 変えない ために ここへ 読みこむ
import { diplodocus } from './dino22.js';
import { mamenchisaurus, amargasaurus } from './dino23.js';

// ---------- 部品（この ファイルだけ） ----------

// 足の うらを たいらに する（blob の けずる 部品）
const FLAT = { p: [[-140, G], [140, G], [140, 80], [-140, 80]], cut: true, k: 0.6 };
// まるい 足（ゾウの ような 足。関節の さいごの 点の 下に だえん）。blob の 部品
const padFoot = (J, rx, ry, dx = -0.6) => ({ e: [J[J.length - 1][0] + dx, G - ry, rx, ry], k: 2.4 });

// むこうがわの あし・からだの 一部（blob(…, { all: true }) の 形）を こい 色で ぬり、うしろがわ（右）に かげ
function farFill(ctx, shapes, stops, edge, y0 = -20) {
  for (const s of shapes) {
    shape(ctx, s, vgrad(ctx, y0, G, stops), edge, 0.5);
    within(ctx, s, () => stroke(ctx, s.map(([x, y]) => [x + 2, y]), 'rgba(20,16,10,0.2)', 3));
  }
}

// 足の 前の まるい つめ（ひづめの ような つめ）。J = あしの 関節、n = 見える つめの 数、w = つめ 1つの はば
function nails(ctx, J, n, w, fill = '#4a4434', dx = -0.6) {
  const [x] = J[J.length - 1];
  const x0 = x + dx - (n * w) / 2 - w * 0.9;
  for (let k = 0; k < n; k++) {
    const nx = x0 + k * w * 0.95;
    shape(ctx, [[nx, G], [nx + w * 0.08, G - w * 0.62], [nx + w * 0.5, G - w * 0.86], [nx + w * 0.9, G - w * 0.62], [nx + w, G]], fill, 'rgba(26,22,14,0.7)', 0.4);
  }
}

// 関節の しわ（ひじ・ひざ・足くび）: よこの まがった みじかい 線
function folds(ctx, joints, col = 'rgba(36,32,20,0.32)') {
  for (const [x, y, r] of joints) {
    stroke(ctx, [[x - r * 0.8, y - 1.8], [x, y - 0.8], [x + r * 0.8, y - 2]], col, 0.5);
    stroke(ctx, [[x - r * 0.6, y + 0.6], [x + 0.2, y + 1.4], [x + r * 0.6, y + 0.4]], col, 0.4);
  }
}

// せなかの ふぞろいな まだら（よこに ながい だえん）。clip の 中だけ
function blotches(ctx, seed, n, x0, x1, yAt, spread, color, size = 1) {
  const r = seeded(seed);
  for (let k = 0; k < n; k++) {
    const x = x0 + r() * (x1 - x0);
    const y = yAt(x) + r() * spread;
    shape(ctx, ell(x, y, (2 + r() * 3.4) * size, (1 + r() * 1.3) * size, 10, (r() - 0.5) * 0.6), color, null);
  }
}

// 4本あしの からだを ぬる（むこうがわの あし → 手前の からだ → おなかの うすい 色・まだら・まるみ → うろこ → まるみの かげ → ふち）。
// Q = { body, far, nearF, nearH }、o = { edge, far: こい 色 3つ, skin: 上→下 4つ, belly: [y0, y1, 'r,g,b'], blot: [seed, n, x0, x1, yAt, spread, color, size],
// lights: [[x, y, r], …], dark: [x, y, r]（おなかの かげ）, dens, pr, seed }。inside(body) で その 種類だけの もよう（からだの 中）
function paintQuad(ctx, Q, o, inside = null) {
  farFill(ctx, blob(Q.far, { all: true }), o.far, o.edge);
  if (o.behind) o.behind();
  const body = blob(Q.body);
  baseFill(ctx, body, o.skin);
  within(ctx, body, () => {
    const [y0, y1, rgb] = o.belly;
    ctx.fillStyle = vgrad(ctx, y0, y1, [`rgba(${rgb},0)`, `rgba(${rgb},0.5)`, `rgba(${rgb},0)`]);
    ctx.fillRect(-140, y0, 280, y1 - y0);
    if (o.blot) blotches(ctx, ...o.blot);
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

// 点の 列の まんなかの 点（関節の 列などから 印の 場所を 作る）
const mid = (a, b, t = 0.5) => [Math.round((a[0] + (b[0] - a[0]) * t) * 10) / 10, Math.round((a[1] + (b[1] - a[1]) * t) * 10) / 10];

// ---------- ブラキオサウルス（真横・左むき・あるく すがた） ----------
// 資料の 数字（1m ≒ 6.5 として 描く）: 全長 20〜22m。かた（上）は 6m で こしより 高く、せなかは しっぽへ 下がる。あたまは 12m くらいまで あがる。
// まえあしが うしろあしより ながい（上うで 2m・前うで 1.25m・手の ほね 0.8m ／ もも 2m・すね 1.3m）。くびは 9m くらいで キリンの ように 上へ。
// しっぽは 6m くらいで みじかめ（ほかの りゅうきゃくるいより みじかい）。あたまは 小さく、はなの 上が アーチの ように もりあがる。
// まえあしの 足には おやゆびの つめが 1つ、うしろあしは つめが 3つ。はだは うろこ
const BRACHIO = (() => {
  // かたの 関節 4.3m・こしの 関節 3.75m。あしの 太さは 実物の 比（ほねの まわりの 肉を 入れて 0.6〜0.8m）
  // りゅうきゃくるいの あしは 柱の ように ほぼ まっすぐ（ひじ・ひざを あまり まげない）
  const nearF = ikLeg([-20, 10.4, 5], [13.3, 8.4, 5.2], [3.8, 3, 2.9], -21.4, 0, 1);
  const farF = ikLeg([-15, 9.8, 4.6], [13.3, 8.4, 5.2], [3.4, 2.8, 2.7], -12.6, -3, 1);
  const nearH = ikLeg([14, 13.2, 6], [13, 8.5, 2.2], [4.6, 3.6, 3.4], 12.4, -2, -1);
  const farH = ikLeg([18, 12.8, 5.6], [13, 8.5, 2.2], [4.2, 3.3, 3.1], 23, 4, -1);
  const neck = [[-28, 4, 8.4], [-35, -10, 6.4], [-41, -23, 5], [-46, -34, 3.9], [-49.6, -41, 3.2]];
  return {
    nearF, farF, nearH, farH, neck,
    body: [
      { e: [-20, 6, 12, 11.4] }, // むね（かたが いちばん 高い）
      { e: [-3, 9, 20, 9.6, 0.24], k: 9 }, // どう（かたから こしへ 下がる。かた → こしは 5m）
      { e: [14, 13, 9.4, 7.6], k: 8 }, // こし
      { e: [-4, 13, 14, 6], k: 6 }, // おなか
      { e: [-27, 4, 8, 10, -0.6], k: 7 }, // くびの つけね
      ...chain(neck, 4),
      // あたま（小さい。はなの 上の もりあがり）
      { e: [-54.4, -43, 5.2, 2.9, 0.32], k: 2.4 },
      { e: [-52, -45.8, 2.7, 2.3, 0.2], k: 2 },
      { e: [-53.6, -41.2, 4.2, 1.9, 0.3], k: 1.6 },
      // しっぽ（みじかめ。つけねだけ 大きく とけあわせる）
      { c: [18, 9, 8, 32, 14, 5.4], k: 7 },
      ...chain([[32, 14, 5.4], [44, 19, 3.6], [55, 24, 2.1], [63, 28, 0.8]], 0.8),
      ...chain(nearF, 3), padFoot(nearF, 3.8, 2.4),
      ...chain(nearH, 3), padFoot(nearH, 4.6, 2.8),
      { e: [nearH[1][0] + 1.6, nearH[1][1] - 6, 5.6, 8.4, -0.15], k: 5 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 2.4), padFoot(farF, 3.4, 2.2), ...chain(farH, 2.4), padFoot(farH, 4.2, 2.6), FLAT],
  };
})();
const brachiosaurus = {
  group: 'brachio', level: 1, similar: ['diplodocus', 'mamenchisaurus', 'camarasaurus'],
  box: [-61, -49, 65, 42],
  draw(ctx) {
    const edge = '#2c3024';
    groundShadow(ctx, -32, 34);
    farFill(ctx, blob(BRACHIO.far, { all: true }), ['#55604a', '#4c5642', '#434c3a'], edge);
    const body = blob(BRACHIO.body);
    baseFill(ctx, body, ['#68745c', '#848f76', '#a2a98e', '#cdcfb4']);
    within(ctx, body, () => {
      // おなかの うすい 色（くびの 下・むね・はら）
      ctx.fillStyle = vgrad(ctx, 8, 24, ['rgba(214,214,186,0)', 'rgba(214,214,186,0.5)', 'rgba(214,214,186,0)']);
      ctx.fillRect(-36, 8, 72, 16);
      // くびの 下がわの うすい 色と、くびの 上の 光
      const N = BRACHIO.neck;
      stroke(ctx, N.map(([x, y, r]) => [x + r * 0.7, y + r * 0.2]), 'rgba(214,214,186,0.35)', 3);
      stroke(ctx, N.map(([x, y, r]) => [x - r * 0.45, y - r * 0.2]), 'rgba(255,255,236,0.12)', 1.6);
      // せなかの ふぞろいな まだら
      blotches(ctx, 5101, 16, -30, 56, (x) => (x < 20 ? 0 + (x + 30) * 0.12 : 6 + (x - 20) * 0.32), 6, 'rgba(46,52,34,0.24)');
      // くびの よこの すじ（しわ）
      for (let i = 1; i < N.length - 1; i++) {
        const [x, y, r] = N[i];
        stroke(ctx, [[x - r * 0.5, y + r * 0.2], [x + r * 0.2, y + r * 0.5], [x + r * 0.7, y + r * 0.2]], 'rgba(40,46,30,0.25)', 0.45);
      }
      // まるみ: かた・こし・ももの 光、おなかの かげ
      bulge(ctx, -20, 2, 13, 'rgba(255,255,236,0.2)');
      bulge(ctx, 14, 6, 10, 'rgba(255,255,236,0.16)');
      ctx.fillStyle = rgrad(ctx, -4, 20, 18, ['rgba(30,34,20,0.22)', 'rgba(30,34,20,0)']);
      ctx.fillRect(-24, 0, 40, 40);
      folds(ctx, [BRACHIO.nearF[2], BRACHIO.nearF[3], BRACHIO.nearH[2], BRACHIO.nearH[3]]);
      // あたま: ほおの まるみ
      bulge(ctx, -53.6, -43.4, 3.6, 'rgba(255,255,236,0.25)');
    });
    pebbles(ctx, body, 5102, { dens: 50, r: 0.7 });
    volume(ctx, body, { dark: 0.15, wide: 3.6, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // 口（とじる）・はなの あな（はなの 上の もりあがりに）・目
    stroke(ctx, [[-58.4, -41.6], [-56.4, -40.9], [-53.8, -40.4], [-51.6, -40.6]], 'rgba(30,32,22,0.8)', 0.45);
    shape(ctx, ell(-53.8, -46.4, 0.7, 0.45, 10, 0.3), 'rgba(24,26,16,0.8)', null);
    dinoEye(ctx, -51.6, -43.4, 0.68, { iris: '#8a6a2c' });
    // 足の つめ: まえあしは おやゆびの つめ 1つ（前がわ）、うしろあしは 3つ
    for (const [J, f] of [[BRACHIO.farF, '#3e3a2c'], [BRACHIO.nearF, '#4a4434']]) {
      const [x] = J[3];
      shape(ctx, [[x - 3.8, G - 0.8], [x - 4.8, G - 2], [x - 4.2, G - 3.1], [x - 2.8, G - 2.6], [x - 2.6, G - 1]], f, 'rgba(26,22,14,0.7)', 0.35);
    }
    nails(ctx, BRACHIO.nearH, 3, 1.7);
    nails(ctx, BRACHIO.farH, 2, 1.6, '#3e3a2c');
  },
};

// からだの りんかくの 上の ふち（x の ところで いちばん 上の y）。いた・とげを せなかの ふちに のせる ため。
// りんかくの 点は 間が あく ことが あるので、たての 線 x と まじわる 辺を さがして y を 出す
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

// せなかの いた: はばは 高さの 0.85〜0.9 ばい（大きな こしの いたも 小さな くびの いたも 同じ 比）、いちばん ひろいのは 下から 4わり くらい、
// ふちは ゆるく ふくらみ、先は みじかく とがって（すこし まるく）うしろへ すこし たおれる。とげ（ケントロサウルス）と まちがえない 形。
// からだより 先に 描く（まるい せなかが つけねを かくす）。fill = ぬり、rim = ふちの 色の 帯、ink = ふちの 線、veins = いたの みぞ（血管の あと）
function plate(ctx, x, y, h, fill, rim, ink, veins = true) {
  const W = h * 0.43; // いちばん ひろい ところの はばの 半分
  const b = h * 0.22; // つけねの はばの 半分
  const lean = h * 0.14; // 先が うしろへ たおれる 量
  const tip = [x + lean, y - h];
  const up = [
    [x - W, y - h * 0.4], [x - W * 0.74 + lean * 0.45, y - h * 0.68], [x - W * 0.3 + lean * 0.85, y - h * 0.9],
    [...tip, 1], [x + W * 0.36 + lean * 0.85, y - h * 0.87], [x + W * 0.8 + lean * 0.45, y - h * 0.63], [x + W + lean * 0.15, y - h * 0.4],
  ];
  const pts = [[x - b, y + 3], [x - W * 0.88, y - h * 0.17], ...up, [x + W * 0.88, y - h * 0.17], [x + b, y + 3]];
  shape(ctx, pts, fill, null);
  within(ctx, pts, () => {
    stroke(ctx, up.map((p) => [p[0], p[1]]), rim, h * 0.1);
    if (veins) {
      for (const f of [-0.7, -0.35, 0, 0.35, 0.7]) {
        const ex = x + W * f * 0.85 + lean * (0.7 - Math.abs(f) * 0.3);
        const ey = y - h * (0.9 - Math.abs(f) * 0.32);
        stroke(ctx, [[x + b * f, y + 1], [x + W * f * 0.75 + lean * 0.3, y - h * 0.45], [ex, ey]], 'rgba(60,36,20,0.24)', 0.35);
      }
    }
    stroke(ctx, [[x - W * 0.82, y - h * 0.36], [x - W * 0.6 + lean * 0.45, y - h * 0.66], [x - W * 0.2 + lean * 0.8, y - h * 0.85]], 'rgba(255,240,214,0.3)', 0.8);
  });
  shape(ctx, pts, null, ink, 0.45);
}

// とがった とげ（つけね (x, y) から ang（度。0 ＝ 上、＋ ＝ うしろ（右）へ たおす）へ len）。つけねは しずめる
function spike(ctx, x, y, len, ang, w, fill, ink, curve = 0.12) {
  const a = (ang * PI) / 180;
  const ux = Math.sin(a);
  const uy = -Math.cos(a);
  const nx = -uy;
  const ny = ux;
  const P = (u, v) => [x + ux * u + nx * v, y + uy * u + ny * v];
  const pts = [[...P(-0.8, -w / 2), 1], P(len * 0.5, -w * 0.3 + len * curve * 0.5), [...P(len, len * curve), 1], P(len * 0.5, w * 0.3 + len * curve * 0.4), [...P(-0.8, w / 2), 1]];
  shape(ctx, pts, fill, null);
  within(ctx, pts, () => {
    stroke(ctx, [P(0, -w * 0.18), P(len * 0.6, -w * 0.1 + len * curve * 0.55)], 'rgba(255,246,226,0.35)', w * 0.22);
    ctx.fillStyle = rgrad(ctx, ...P(len, len * curve), len * 0.4, ['rgba(60,40,24,0.55)', 'rgba(60,40,24,0)']);
    ctx.fillRect(x - len - 4, y - len - 4, len * 2 + 8, len * 2 + 8);
  });
  stroke(ctx, [P(0, -w / 2), pts[1], pts[2], pts[3], P(0, w / 2)], ink, 0.4);
}

// ---------- ステゴサウルス（真横・左むき・あるく すがた） ----------
// 資料の 数字（1m ≒ 24 として 描く）: 全長 7m（ステゴサウルス・ステノプス）。まえあしが うしろあしより ずっと みじかく、
// せなかは こしで いちばん 高く（2.4m）、かたへ 下がる。あたまは とても 小さく ほそながく、地面の 近くに ひくく さげる。くびは みじかい。
// せなかの いたは 2れつで たがいちがい（つがいに ならばない）。いちばん 大きいのは こしの 上〜しっぽの つけね（0.6〜0.8m）。
// しっぽの 先に とげが 2つい（4本）、うしろ・外へ むく。しっぽは 地面に つけない。はだは うろこ
const STEGO = (() => {
  const nearF = ikLeg([-30, 12, 7], [13.2, 8.4, 3.6], [5, 4, 3.8], -32, 2, 1);
  const farF = ikLeg([-25, 11, 6.4], [13.2, 8.4, 3.6], [4.6, 3.7, 3.5], -19, -6, 1);
  const nearH = ikLeg([16, -6, 9], [24, 14.4, 4.8], [6.8, 5.4, 5], 13, -2, -1);
  const farH = ikLeg([20, -6.4, 8.4], [24, 14.4, 4.8], [6.2, 5, 4.6], 30, 6, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-6, 2, 30, 14.6, -0.36] }, // どう（こしへ 上がる）
      { e: [14, -5, 15, 13.4], k: 9 }, // こし（いちばん 高い）
      { e: [-30, 8, 12, 11], k: 8 }, // むね
      { e: [-8, 12, 20, 8], k: 6 }, // おなか
      ...chain([[-38, 6, 8], [-48, 11, 6.4], [-57, 15.6, 5.2]], 4), // くび（下がる）
      // あたま（小さく ほそながく ひくい）・あご
      { e: [-65.4, 18.4, 7.6, 4, 0.12], k: 2.6 },
      { e: [-65.4, 21, 6, 2.2, 0.1], k: 1.6 },
      // しっぽ（こしから うしろへ。すこし 下がる）
      { c: [24, -8, 10.4, 42, -8.6, 7.4], k: 8 },
      ...chain([[42, -8.6, 7.4], [58, -6, 5.4], [72, -2.4, 3.8], [84, 1.4, 2.6], [93, 4.4, 1.6]], 1),
      ...chain(nearF, 3.4), padFoot(nearF, 5, 3),
      ...chain(nearH, 4), padFoot(nearH, 6, 3.4),
      { e: [nearH[1][0] + 2.4, nearH[1][1] - 7, 9, 13, -0.2], k: 6 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 4.6, 2.8), ...chain(farH, 3), padFoot(farH, 5.6, 3.2), FLAT],
  };
})();
// いたの ならび（[x, 高さ]）。手前の 列と むこうの 列は 半分ずつ ずれる（たがいちがい）
// （手前 8まい・むこう 8まい。同じ 列の 間は 18 くらい あけ、むこうの 列は 半分 ずらして すきまから 見せる）
const STEGO_NEAR = [[-44, 7.4], [-28, 12], [-10, 17], [8, 21], [26, 22], [43, 18.6], [58, 13.4], [71, 8.6]];
const STEGO_FAR = [[-36, 9], [-19, 14], [-1, 19], [17, 22], [35, 20.6], [50.6, 16], [64.6, 11], [77, 7]];
const stegosaurus = {
  group: 'stego', level: 1, similar: ['kentrosaurus', 'ankylosaurus', 'amargasaurus'],
  box: [-74, -43, 100, 41],
  draw(ctx) {
    const edge = '#2a2c18';
    const S = STEGO;
    const outline = blob(S.body);
    groundShadow(ctx, -40, 40);
    // しっぽの とげ（むこうの 2本）と、むこうの 列の いた（こい 色）
    const farPlates = () => {
      for (const [x, h] of STEGO_FAR) plate(ctx, x, topAt(outline, x) + 1.8, h * 0.92, lgrad(ctx, x, 0, x, -h - 20, ['#54442a', '#6e4e30', '#82522e']), 'rgba(110,56,28,0.5)', 'rgba(30,22,12,0.75)', false);
      // 手前の 列の いた（むこうの 列と 半分ずつ ずれて たがいちがい）
      for (const [x, h] of STEGO_NEAR) plate(ctx, x, topAt(outline, x) + 1.8, h, lgrad(ctx, x, 0, x, -h - 20, ['#8a6c40', '#b2783e', '#c88444']), 'rgba(178,84,40,0.55)', edge);
      spike(ctx, 80, topAt(outline, 80) + 1.4, 16, 40, 2.8, '#8a7a5c', 'rgba(30,22,12,0.75)');
      spike(ctx, 88.4, topAt(outline, 88.4) + 1.2, 14, 62, 2.4, '#8a7a5c', 'rgba(30,22,12,0.75)');
    };
    paintQuad(ctx, S, {
      edge, far: ['#54583a', '#4a4e32', '#40442c'], skin: ['#6a7244', '#878c5a', '#a8a878', '#d8d4a8'],
      belly: [8, 24, '230,226,190'], blot: [5501, 16, -40, 84, (x) => topAt(outline, x) + 3, 8, 'rgba(46,50,26,0.24)'],
      lights: [[12, -10, 14], [-28, 2, 10]], dark: [-8, 16, 18], seed: 5502, dens: 44, pr: 0.75,
      behind: farPlates,
    }, () => {
      // のどの 小さな ほねの つぶ（あごの 下から くびの 下）
      for (const [x, y, r] of [[-60, 22.6, 0.9], [-56.6, 21.8, 1], [-53, 20.4, 1], [-49.4, 18.6, 0.9], [-46, 17, 0.8], [-58.4, 24, 0.7], [-54.6, 23, 0.8], [-50.8, 21.6, 0.8]]) {
        disc(ctx, x + 0.2, y + 0.25, r, 'rgba(40,40,22,0.4)');
        disc(ctx, x - 0.15, y - 0.15, r * 0.65, 'rgba(240,236,200,0.55)');
      }
    });
    // しっぽの とげ（手前の 2本）
    spike(ctx, 77, topAt(outline, 77) + 1.6, 18, 30, 3.2, lgrad(ctx, 77, -2, 88, -16, ['#c8b890', '#e2d6b4']), edge);
    spike(ctx, 85.6, topAt(outline, 85.6) + 1.4, 16, 54, 2.8, lgrad(ctx, 85, 0, 98, -10, ['#c8b890', '#e2d6b4']), edge);
    // くちばし・口・はなの あな・目
    shape(ctx, [[-70.6, 19.6], [-73.4, 20.2], [-73.2, 21.6, 1], [-70, 21.8]], '#4a4430', null);
    stroke(ctx, [[-73.2, 21.4], [-69, 21.6], [-64, 21.2], [-60.6, 20.6]], 'rgba(30,30,16,0.8)', 0.45);
    shape(ctx, ell(-70.8, 17.6, 0.8, 0.5, 10, 0.2), 'rgba(24,24,12,0.85)', null);
    dinoEye(ctx, -64.8, 17, 0.9, { iris: '#8a6a2c' });
    // 足の つめ（うしろあしは 3つ、まえあしは みじかい ゆびの つめ）
    nails(ctx, S.nearF, 3, 2.4);
    nails(ctx, S.nearH, 3, 3);
    nails(ctx, S.farF, 2, 2.2, '#3e3a2c');
    nails(ctx, S.farH, 2, 2.8, '#3e3a2c');
  },
};

// ---------- ケントロサウルス（真横・左むき・あるく すがた） ----------
// 資料の 数字（1m ≒ 36 として 描く）: 全長 4.5m（ステゴサウルスの はんぶん くらい）。まえあしが みじかく、こしが いちばん 高い（1.6m）。
// あたまは 小さく ひくい。くびと せなかの 前の ほうに 小さく ほそい いた が 2れつ、せなかの まんなかから しっぽの 先までは ながく とがった とげが 2れつ
// （しっぽの 先ほど ながい）。かたから うしろへ ながい とげが 1本ずつ。しっぽは 地面に つけない（全長の はんぶん）。はだは うろこ
const KENTRO = (() => {
  const nearF = ikLeg([-28, 11.4, 6.4], [12.6, 9, 3.6], [4.6, 3.8, 3.6], -30, 2, 1);
  const farF = ikLeg([-23, 10.6, 5.8], [12.6, 9, 3.6], [4.2, 3.5, 3.3], -17, -6, 1);
  const nearH = ikLeg([19, -5, 8.4], [22.7, 16.2, 4.3], [6.2, 5, 4.6], 16, -2, -1);
  const farH = ikLeg([23, -5.6, 7.8], [22.7, 16.2, 4.3], [5.7, 4.6, 4.2], 33, 6, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-4, 2, 26, 13.4, -0.36] }, // どう（こしへ 上がる）
      { e: [18, -5, 13, 12], k: 9 }, // こし（いちばん 高い）
      { e: [-27, 8, 10.4, 10], k: 8 }, // むね
      { e: [-6, 12, 17, 7.4], k: 6 }, // おなか
      ...chain([[-34, 6, 7], [-43, 11, 5.6], [-51, 15, 4.6]], 4), // くび（下がる）
      { e: [-58.6, 17, 6.6, 3.6, 0.15], k: 2.4 }, // あたま
      { e: [-58.4, 19.6, 5, 1.9, 0.12], k: 1.6 },
      { c: [26, -10, 9.2, 42, -10, 6.8], k: 8 },
      ...chain([[42, -10, 6.8], [58, -8.4, 5], [72, -6, 3.6], [86, -3.4, 2.4], [98, -1.4, 1.4], [106, -0.4, 0.7]], 1),
      ...chain(nearF, 3.4), padFoot(nearF, 4.6, 2.8),
      ...chain(nearH, 4), padFoot(nearH, 5.6, 3.2),
      { e: [nearH[1][0] + 2.4, nearH[1][1] - 7, 8.4, 12, -0.2], k: 6 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 4.2, 2.6), ...chain(farH, 3), padFoot(farH, 5.2, 3), FLAT],
  };
})();
// くび・せなかの 前の 小さな いた（[x, 高さ]）と、せなかの まんなか〜しっぽの とげ（[x, 長さ, たおす 角度]）
const KENTRO_PLATES = [[-47, 6], [-39, 7.6], [-30, 9.2], [-21, 10.6], [-12, 11.8], [-3, 12.6]];
const KENTRO_SPIKES = [[7, 12, 20], [17, 14, 24], [28, 15.4, 28], [40, 16.6, 32], [52, 18.2, 37], [64, 20, 42], [76, 21.6, 48], [88, 22, 55], [98, 17.6, 64]];
const kentrosaurus = {
  group: 'stego', level: 3, similar: ['stegosaurus', 'ankylosaurus', 'gastonia'],
  box: [-66, -40, 118, 41],
  draw(ctx) {
    const edge = '#30241a';
    const K = KENTRO;
    const outline = blob(K.body);
    const bone = (x, y, len) => lgrad(ctx, x, y, x + len * 0.5, y - len, ['#b8a27c', '#e2d4b2', '#f0e6cc']);
    groundShadow(ctx, -36, 40);
    paintQuad(ctx, K, {
      edge, far: ['#6a5034', '#5e462e', '#523e28'], skin: ['#8a6a42', '#a8875a', '#c4a87a', '#e4d4ae'],
      belly: [8, 24, '236,224,192'], blot: [5601, 14, -40, 100, (x) => topAt(outline, x) + 3, 7, 'rgba(70,46,22,0.26)'],
      lights: [[16, -10, 13], [-26, 2, 9]], dark: [-6, 16, 16], seed: 5602, dens: 40, pr: 0.8,
      behind: () => {
        // むこうの 列（すこし うしろに ずれ、こい 色）。いたは まるい せなかが つけねを かくす
        for (const [x, h] of KENTRO_PLATES) plateNarrow(ctx, x + 1.6, topAt(outline, x + 1.6) + 2.6, h, '#7a6040', 'rgba(30,22,12,0.7)');
        for (const [x, len, a] of KENTRO_SPIKES) spike(ctx, x + 2, topAt(outline, x + 2) + 1, len * 0.94, a + 10, 2.6, '#9a8a6a', 'rgba(30,22,12,0.75)', 0.05);
        spike(ctx, -18, 2.4, 20, 66, 3.4, '#9a8a6a', 'rgba(30,22,12,0.75)', 0.04); // むこうの かたの とげ
        for (const [x, h] of KENTRO_PLATES) plateNarrow(ctx, x, topAt(outline, x) + 2.6, h, '#c8b088', edge);
      },
    });
    // 手前の 列の とげ（つけねは まっすぐ。からだの 上の ふちに のせる）
    for (const [x, len, a] of KENTRO_SPIKES) spike(ctx, x, topAt(outline, x) + 0.8, len, a, 3, bone(x, topAt(outline, x), len), edge, 0.05);
    // かたの ながい とげ（うしろ・上へ）。つけねは かたの ひふの ふくらみ（ほねの こぶ）から 出る
    const base = ell(-21.4, 4.6, 4.2, 3, 16, -0.5);
    shape(ctx, base, lgrad(ctx, -25, 2, -18, 8, ['#c4a87a', '#9a7c52']), null);
    within(ctx, base, () => bulge(ctx, -22.6, 3.4, 2.6, 'rgba(255,246,226,0.35)'));
    stroke(ctx, ell(-21.4, 4.6, 4.2, 3, 16, -0.5).slice(5, 15), 'rgba(48,36,22,0.6)', 0.45);
    spike(ctx, -21, 3.8, 23, 60, 3.8, bone(-21, 3.8, 23), edge, 0.04);
    // 口・はなの あな・目
    shape(ctx, [[-63.6, 18.2], [-65.6, 18.8], [-65.4, 20.2, 1], [-62.6, 20.4]], '#4a3c28', null);
    stroke(ctx, [[-65.4, 20], [-61.4, 20.2], [-57, 19.8], [-53.6, 19.2]], 'rgba(30,22,12,0.8)', 0.45);
    shape(ctx, ell(-63.6, 16, 0.7, 0.45, 10, 0.2), 'rgba(24,18,10,0.85)', null);
    dinoEye(ctx, -58.2, 15.6, 0.9, { iris: '#8a6a2c' });
    nails(ctx, K.nearF, 3, 2.2);
    nails(ctx, K.nearH, 3, 2.8);
    nails(ctx, K.farF, 2, 2, '#3e3424');
    nails(ctx, K.farH, 2, 2.6, '#3e3424');
  },
};

// ほそい いた（ケントロサウルスの くび・せなかの 前）。からだより 先に 描く
function plateNarrow(ctx, x, y, h, fill, ink) {
  const w = h * 0.5;
  const pts = [[x - w * 0.5, y + 2.4], [x - w * 0.5 + h * 0.08, y - h * 0.4], [x + h * 0.18, y - h, 1], [x + w * 0.5 + h * 0.14, y - h * 0.36], [x + w * 0.5, y + 2.4]];
  shape(ctx, pts, fill, ink, 0.4);
  within(ctx, pts, () => stroke(ctx, [[x - w * 0.15, y], [x + h * 0.1, y - h * 0.75]], 'rgba(255,246,226,0.35)', 0.7));
}

// ---------- アンキロサウルス（真横・左むき・あるく すがた） ----------
// 資料の 数字（1m ≒ 24 として 描く）: 全長 7m。とても ひくく はばの ひろい たる形の からだ（こしの 上で 1.75m）。あしは みじかく 太い。
// あたまは ひくく みじかく ふかい。あたまの うしろの かどに うしろむきの つの（上に 2つ、下に 1つ）、はなの あなは 横むき。くちばしは みじかい。
// くびには 半分の わの ような いたの おび（2本）、せなかと わきには たての 列で ならぶ だえんの いた（とさかの ような すじ）と いぼ。
// しっぽは まっすぐ かたく、地面に つけず、先に 大きな まるい こぶ（ハンマー）。いたは むかしの 絵より 小さく すきまが ある（2017年の 研究）。はだは うろこ
const ANKYLO = (() => {
  const nearF = ikLeg([-26, 15, 7], [12, 7.7, 2.9], [4.8, 4.2, 4.1], -28, 2, 1);
  const farF = ikLeg([-21, 14.4, 6.4], [12, 7.7, 2.9], [4.4, 3.9, 3.8], -14, -6, 1);
  const nearH = ikLeg([18, 10, 8], [14.4, 10.8, 3.6], [5.8, 4.8, 4.6], 15, -2, -1);
  const farH = ikLeg([22, 9.4, 7.4], [14.4, 10.8, 3.6], [5.4, 4.5, 4.3], 30, 6, -1);
  const tail = [[42, -0.6, 6.4], [58, -2.6, 4.8], [72, -4.4, 3.8], [84, -5.8, 3]];
  return {
    nearF, farF, nearH, farH, tail,
    body: [
      { e: [-4, 8, 30, 15.6, -0.04] }, // どう（ひくい たる形）
      { e: [16, 6, 15, 13], k: 9 }, // こし
      { e: [-26, 11, 12, 12.4], k: 8 }, // むね・かた
      { e: [-6, 14, 24, 10.6], k: 7 }, // おなか（ふかい）
      ...chain([[-34, 10, 9], [-42, 12, 8]], 5), // くび（みじかい）
      // あたま（ひくく みじかく ふかい）・くちばし
      { e: [-49.6, 13.6, 8.4, 6.6, 0.1], k: 3 },
      { e: [-56.4, 15.6, 4.6, 4.2, 0.2], k: 2.4 },
      // しっぽ（まっすぐ かたく、すこし 上げる）
      { c: [26, 2, 10.4, 42, -0.6, 6.4], k: 8 },
      ...chain(tail, 1),
      ...chain(nearF, 3.6), padFoot(nearF, 5.6, 3.2),
      ...chain(nearH, 4), padFoot(nearH, 6.4, 3.4),
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5.2, 3), ...chain(farH, 3), padFoot(farH, 6, 3.2), FLAT],
  };
})();
const ankylosaurus = {
  group: 'ankylo', level: 1, similar: ['stegosaurus', 'borealopelta', 'scelidosaurus'],
  box: [-62, -16, 104, 41],
  draw(ctx) {
    const edge = '#2a2418';
    const A = ANKYLO;
    const outline = blob(A.body);
    // いた（オステオダーム）: だえんの こぶに とさかの すじ。光は 左上
    const scute = (x, y, rx, ry, rot = 0) => {
      shape(ctx, ell(x + 0.35, y + 0.45, rx, ry, 14, rot), 'rgba(34,28,16,0.45)', null);
      shape(ctx, ell(x, y, rx, ry, 14, rot), '#a2967a', 'rgba(40,32,20,0.55)', 0.3);
      stroke(ctx, [[x - rx * 0.7, y + ry * 0.1], [x + rx * 0.7, y - ry * 0.1]], 'rgba(60,48,30,0.45)', 0.4); // とさかの すじ
      disc(ctx, x - rx * 0.3, y - ry * 0.35, Math.min(rx, ry) * 0.35, 'rgba(255,248,226,0.45)');
    };
    groundShadow(ctx, -40, 40);
    const horn = (x, y, len, ang, w) => spike(ctx, x, y, len, ang, w, lgrad(ctx, x, y, x + len, y, ['#a89a7a', '#d6c8a6']), edge, -0.08);
    const body = paintQuad(ctx, A, {
      edge, far: ['#4a4434', '#423c2e', '#3a3428'], skin: ['#5c5440', '#766c52', '#958a6c', '#cdbf9c'],
      belly: [14, 30, '216,206,176'], blot: null,
      lights: [[-6, -2, 16], [16, -2, 12]], dark: [-6, 22, 20], seed: 5702, dens: 36, pr: 0.7,
    }, () => {
      // せなかと わきの いたの 列（たての 列。上の ほうが 大きい。すきまを あける）
      const rr = seeded(5703);
      let x = -33;
      while (x <= 36) {
        const top = topAt(outline, x);
        const n = x < -27 ? 2 : 3 + (rr() < 0.4 ? 1 : 0);
        let y = top + 2.4;
        for (let k = 0; k < n; k++) {
          // 上の 列ほど 大きく、下へ いくほど 小さく まばら。ときどき ぬける
          const sz = (2.7 - k * 0.45) * (0.8 + rr() * 0.4);
          if (k === 0 || rr() > 0.15) scute(x + (rr() - 0.5) * 1.8 + (k % 2) * 1.4, y + sz * 0.6, sz * 1.25, sz * 0.82, (rr() - 0.5) * 0.4);
          y += sz * 1.5 + 1 + rr() * 1.4;
        }
        x += 5.4 + rr() * 2.6;
      }
      // わきの 小さな とがった いた（下の 列）
      for (let xx = -24; xx <= 30; xx += 7 + rr() * 2) {
        const y = topAt(outline, xx) + 17 + rr() * 1.6;
        shape(ctx, [[xx - 2, y + 1], [xx + 1.6, y - 1.6, 1], [xx + 2.2, y + 1.2]], '#a2967a', 'rgba(40,32,20,0.6)', 0.3);
      }
      // くびの 半分の わの おび（2本）
      for (const cx of [-41, -35]) {
        const top = topAt(outline, cx);
        for (let k = 0; k < 3; k++) scute(cx + k * 0.4, top + 2.4 + k * 3.6, 1.9, 1.3, 0.2);
      }
      // しっぽの わきの 小さな いた
      for (const [x, y, r] of A.tail) {
        scute(x, y - r * 0.3, r * 0.42, r * 0.3, -0.1);
        scute(x - 7, y - r * 0.1 + 0.8, r * 0.38, r * 0.28, -0.1);
      }
      // わきの いぼ（まるい 小さな こぶ）
      sprinkle(ctx, outline, 60, 0.55, 'rgba(255,246,222,0.18)', 5704);
    });
    // せなかの ふちの いたの でっぱり（りんかくから すこし 出る。つけねは しずめる）
    for (let x = -30; x <= 76; x += 6.2) {
      const top = topAt(outline, x);
      const h = x > 30 ? 1.4 : 2.2;
      shape(ctx, [[x - 2, top + 1.6], [x - 1.2, top - h * 0.6], [x + 0.4, top - h, 1], [x + 1.8, top - h * 0.4], [x + 2.4, top + 1.6]], '#a2967a', null);
      stroke(ctx, [[x - 1.9, top + 0.2], [x - 1.2, top - h * 0.6], [x + 0.4, top - h], [x + 1.8, top - h * 0.4], [x + 2.3, top + 0.2]], edge, 0.4);
    }
    // しっぽの こぶ（ハンマー）: 大きな 2つの いたが 左右から はさむ
    const club = ell(92, -5.8, 9.6, 6.8, 24, -0.04);
    shape(ctx, club, lgrad(ctx, 84, -12, 98, 2, ['#c4b694', '#a2967a', '#7c6e54']), null);
    within(ctx, club, () => {
      stroke(ctx, [[84, -6.4], [92, -5.4], [100, -6.4]], 'rgba(60,48,30,0.45)', 0.6);
      bulge(ctx, 89, -9, 5, 'rgba(255,248,226,0.35)');
      stroke(ctx, ell(92, -5.8, 9.6, 6.8, 24, -0.04).slice(14, 22), 'rgba(40,32,20,0.3)', 1.4);
    });
    shape(ctx, club, null, edge, 0.55);
    // あたまの つの: うしろの 上の かど（うしろ・上へ。くびの 上に かさなって 見える）と、ほおの 下の かど（うしろ・下へ）
    horn(-46.4, 8.6, 6, 64, 2.6);
    horn(-44.4, 18.6, 4.8, 128, 2.2);
    // くちばし・はなの あな（よこむき）・目（ほねの まぶたの 下）
    shape(ctx, [[-59.4, 15.6], [-61.6, 17], [-60.8, 19.4, 1], [-57.6, 19.6]], '#3e3626', null);
    stroke(ctx, [[-60.2, 19.2], [-56, 19.6], [-51, 19.2], [-47, 18.4]], 'rgba(30,24,14,0.8)', 0.5);
    shape(ctx, ell(-58.6, 13.4, 1.1, 0.7, 10, 0.2), 'rgba(22,18,10,0.85)', null);
    dinoEye(ctx, -50.4, 12.6, 0.95, { iris: '#8a6a2c', brow: 'rgba(40,30,16,0.5)' });
    // あたまの でこぼこ（ほねの いた）
    for (const [x, y, r] of [[-53, 9.2, 1.2], [-49, 8.4, 1.3], [-45.6, 9.6, 1.1], [-55.6, 11, 0.9]]) {
      disc(ctx, x + 0.25, y + 0.3, r, 'rgba(34,28,16,0.35)');
      disc(ctx, x - 0.1, y - 0.1, r * 0.75, 'rgba(176,164,134,0.8)');
    }
    nails(ctx, A.nearF, 3, 2.6);
    nails(ctx, A.nearH, 3, 3);
    nails(ctx, A.farF, 2, 2.4, '#3a3428');
    nails(ctx, A.farH, 2, 2.8, '#3a3428');
    return body;
  },
};

export const SPECIES = {
  brachiosaurus,
  diplodocus,
  mamenchisaurus,
  amargasaurus,
  stegosaurus,
  kentrosaurus,
  ankylosaurus,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  brachiosaurus: [[-41, -23], mid(BRACHIO.nearF[1], BRACHIO.nearF[2]), [44, 19], [-52, -46]],
  stegosaurus: [[16, -26], [86, -8], [-64, 18]],
  kentrosaurus: [[-26, -5], [64, -24], [-11, -2]],
  ankylosaurus: [[92, -6], [0, 0], [-44, 9]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
