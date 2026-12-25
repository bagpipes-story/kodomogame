// catalog/plant5.js — しょくぶつの ずかん画: はたけ・たんぼ（v0.27.0）。部品は plant.js。
// やさい・さくもつは、こどもが 知って いる「み・いも・ほ」を 大きく 見せる（はや くきだけ だと どれも にて しまう）。
// どれも 1かぶ（はえて いる すがた）で、みや ほは くきに つながった まま 描く。

import { PI, shape, stroke, disc, within, rgrad, lgrad, seeded, ell, resample } from '../draw.js';
import { TAU, place, leafPts, leaf, stalk, petals, soilShadow } from './plant.js';

// たくさんの みじかい 線を 1つの パスで 描く（毛・すじを 1本ずつ stroke すると おそい）
function lines(ctx, segs, color, w) {
  ctx.beginPath();
  for (const [a, b] of segs) {
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// たくさんの 小さな 多角形を 1つの パスで ぬる（イチゴの つぶ・トウモロコシの つぶ・もみ）
function polys(ctx, list, fill, edge = null, w = 0.3) {
  ctx.beginPath();
  for (const p of list) {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

// 小さな だ円の 点（つぶ 1つ。(x, y) 中心、a = むき）
function grain(x, y, rx, ry, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [[1, 0], [0.45, 0.9], [-0.45, 0.9], [-1, 0], [-0.45, -0.9], [0.45, -0.9]].map(([u, v]) => [x + u * rx * c - v * ry * s, y + u * rx * s + v * ry * c]);
}

// くきの 毛（りんかくから 外へ みじかい 線）
function hairs(ctx, S, step, len, color, seed) {
  const q = seeded(seed);
  const segs = [];
  for (let i = 1; i < S.c.length - 1; i += step) {
    for (const edge of [S.up, S.down]) {
      const [cx, cy] = S.c[i];
      const [ex, ey] = edge[i];
      const d = Math.hypot(ex - cx, ey - cy) || 1;
      const l = len * (0.6 + q() * 0.7);
      segs.push([[ex, ey], [ex + ((ex - cx) / d) * l + (q() - 0.5) * 0.6, ey + ((ey - cy) / d) * l - 0.3]]);
    }
  }
  lines(ctx, segs, color, 0.28);
}

// ---------- イチゴ ----------
// 1かぶ: ねもとから 長い えが 出て、その 先に ぎざぎざの はが 3まい 1くみ。白い 花と、たれさがる 赤い み。
// みの 形は 上が ひろく 下が とがる。ひょうめんの くぼみに きいろい つぶ（たね）、上に みどりの へた

// はっぱ 1くみ（E = えの 先、d = えの むき）。よこの 2まいを 先に、まんなかを あとに
function strawberryLeaf(ctx, E, d, len, seed) {
  const q = seeded(seed);
  const opt = (k) => ({
    pos: 0.54, teeth: 8, depth: 0.14, veins: 6, veinW: 0.5, round: 0.72,
    fill: k === 0 ? ['#7fba52', '#5c9c3e', '#3f7a30'] : ['#74b04c', '#55943a', '#3b742e'],
    edge: '#2c5524', vein: 'rgba(214,236,180,0.6)',
  });
  for (const [k, da, s] of [[1, -1.28, 0.9], [2, 1.28, 0.9], [0, 0, 1]]) {
    const a = d + da + (q() - 0.5) * 0.16;
    const l = len * s * (0.95 + q() * 0.1);
    leaf(ctx, E[0], E[1], a, l, l * 0.98, opt(k));
  }
}

// み 1つ。(x, y) = へたの つけね（上）、w・h = はば・高さ、ang = かたむき、ripe = 1 で まっか・0.5 で 色づきはじめ・0 で みどり
function strawberryFruit(ctx, x, y, w, h, ang, ripe, seed) {
  const q = seeded(seed);
  const P = (pts) => place(pts, x, y, ang);
  const body = P([
    [0, 0.2], [w * 0.36, h * 0.02], [w * 0.5, h * 0.2], [w * 0.47, h * 0.46], [w * 0.29, h * 0.78], [0, h],
    [-w * 0.29, h * 0.78], [-w * 0.47, h * 0.46], [-w * 0.5, h * 0.2], [-w * 0.36, h * 0.02],
  ]);
  const [[lx, ly], [bx, by], [tx, ty]] = P([[-w * 0.16, h * 0.3], [0, h], [0, 0]]);
  let fill;
  if (ripe >= 1) fill = rgrad(ctx, lx, ly, h * 0.9, ['#f6604e', '#e02a30', '#b81424', '#93101e']);
  else if (ripe > 0) fill = lgrad(ctx, tx, ty, bx, by, ['#e4e8b4', '#f0d6a8', '#f0907a', '#e2504a']);
  else fill = lgrad(ctx, tx, ty, bx, by, ['#cfe09a', '#b4cf7c', '#9cbd66']);
  shape(ctx, body, fill, ripe >= 1 ? '#7a0c18' : ripe > 0 ? '#a85a44' : '#5c8438', 0.5);
  // つぶ: くぼみ（こい 色）の 中に きいろい たね。だんを たがいちがいに ならべる
  const pits = [];
  const seeds = [];
  for (let j = 0; j < 7; j++) {
    const v = 0.14 + j * 0.115;
    const hw = 0.5 * w * (1 - v ** 1.9) * 0.9;
    const n = Math.max(1, Math.round(hw / (w * 0.105)));
    for (let i = -n; i <= n; i++) {
      const u = (i + (j % 2 ? 0.5 : 0)) / (n + 0.5);
      if (Math.abs(u) > 0.96) continue;
      const px = u * hw + (q() - 0.5) * 0.6;
      const py = v * h + (q() - 0.5) * 0.7 - Math.abs(u) * h * 0.03;
      const [[gx, gy]] = P([[px, py]]);
      pits.push(grain(gx, gy + 0.25, w * 0.052, w * 0.04, ang + PI / 2));
      seeds.push(grain(gx, gy, w * 0.036, w * 0.024, ang + PI / 2));
    }
  }
  within(ctx, body, () => {
    polys(ctx, pits, ripe >= 1 ? 'rgba(120,8,22,0.55)' : 'rgba(120,100,50,0.35)');
    polys(ctx, seeds, ripe >= 1 ? '#f6dc74' : '#d8dc8a', ripe >= 1 ? 'rgba(150,100,10,0.7)' : 'rgba(110,120,50,0.6)', 0.2);
    // つや（左上に うすい 光）
    if (ripe >= 1) {
      ctx.fillStyle = rgrad(ctx, lx, ly, h * 0.4, ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']);
      ctx.fillRect(x - w, y - 2, w * 2, h + 4);
    }
  });
  // へた（みどりの とがった 片が 上で ひろがる）
  for (let i = 0; i < 9; i++) {
    const a = -PI - 0.42 + (i / 8) * (PI + 0.84) + (q() - 0.5) * 0.14;
    const l = w * (0.3 + q() * 0.08) * (1 - Math.abs(i - 4) * 0.035);
    const L = leafPts(l, w * 0.17, { pos: 0.34, tip: 1, n: 5 });
    shape(ctx, place(L.outline, tx, ty + 0.4, a + ang), i % 2 ? '#5c9c3e' : '#6eae48', '#2c5524', 0.35);
  }
}

// 花（白い 5まいの 花びら・きいろい まんなか・うしろに みどりの がく）
function strawberryFlower(ctx, x, y, r, rot, squash, tilt) {
  petals(ctx, x, y, 5, r * 1.04, r * 0.34, { rot: rot + TAU / 10, squash, tilt, fill: '#5c9c3e', edge: '#2c5524', edgeW: 0.3, opts: { pos: 0.4, tip: 1, base: 0.5 } });
  petals(ctx, x, y, 5, r, r * 0.98, {
    rot, squash, tilt, r0: r * 0.1,
    fill: rgrad(ctx, x, y, r * 1.05, ['#e4e8d4', '#f7f8f2', '#ffffff']),
    edge: 'rgba(132,138,120,0.85)', edgeW: 0.4, opts: { pos: 0.62, base: 0.3 },
  });
  shape(ctx, ell(x, y, r * 0.3, r * 0.3 * squash, 14, tilt), rgrad(ctx, x - r * 0.08, y - r * 0.08, r * 0.34, ['#f8e25a', '#e8b820']), 'rgba(150,110,10,0.8)', 0.3);
  const dots = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const rr = r * (i % 2 ? 0.36 : 0.44);
    dots.push(grain(x + Math.cos(a + tilt) * rr, y + Math.sin(a + tilt) * rr * squash, r * 0.055, r * 0.045, a));
  }
  polys(ctx, dots, '#d89a14');
}

const strawberry = {
  group: 'cropRose', level: 1, similar: ['tomato', 'whiteClover'],
  box: [-62, -54, 62, 54],
  draw(ctx) {
    const G = 46;
    soilShadow(ctx, -44, 46, G + 3, 3.4);
    const stemFill = ['#a9c468', '#7ea04a'];
    const stemEdge = '#4c6e2c';
    // は 4くみ: [えの 先, むき, はの 長さ, えの とちゅう]
    const leaves = [
      [[-40, -9], -2.5, 20, [-14, 22]],
      [[-13, -27], -1.72, 22, [-4, 12]],
      [[19, -26], -1.2, 22, [6, 12]],
      [[42, -10], -0.5, 19.5, [16, 22]],
    ];
    const S = [];
    for (const [E, , , mid] of leaves) S.push(stalk(ctx, [[0, G - 1], mid, E], [2.2, 1.8, 1.5], stemFill, stemEdge, 0.4, 20));
    S.forEach((s, i) => hairs(ctx, s, 2, 1.3, 'rgba(90,120,56,0.75)', 700 + i));
    leaves.forEach(([E, d, len], i) => strawberryLeaf(ctx, E, d, len, 710 + i));

    // 花と みの え（ねもとから 出て 先で たれる）
    const thin = [1.5, 1.2, 1];
    stalk(ctx, [[-1, G - 1], [-2, 22], [2, 8]], thin, stemFill, stemEdge, 0.35, 14);
    stalk(ctx, [[-2, G - 1], [-12, 24], [-20, 12]], thin, stemFill, stemEdge, 0.35, 14);
    stalk(ctx, [[2, G - 1], [14, 12], [28, 6], [32, 13]], [1.8, 1.5, 1.3, 1.2], stemFill, stemEdge, 0.35, 18);
    stalk(ctx, [[-2, G - 1], [-22, 18], [-36, 16], [-40, 22]], [1.7, 1.4, 1.2, 1.1], stemFill, stemEdge, 0.35, 18);
    stalk(ctx, [[1, G - 1], [6, 30], [12, 28], [13, 32]], [1.3, 1.1, 1, 0.9], stemFill, stemEdge, 0.35, 12);

    strawberryFruit(ctx, 13, 31.5, 9, 10.5, 0.1, 0, 733);
    strawberryFruit(ctx, -40, 21.5, 16.5, 20, 0.14, 0.5, 731);
    strawberryFruit(ctx, 32, 12.5, 24, 30, -0.08, 1, 732);
    strawberryFlower(ctx, -21, 9, 7, 0.5, 0.8, 0.3);
    strawberryFlower(ctx, 2, 3, 9, -0.3, 1, 0);
  },
};

// ---------- トマト ----------
// くきの とちゅうから 出た えに、まるい みが ふさに なって つく（赤・オレンジ・みどりを まぜて、色づく じゅんを 見せる）。
// へたは みどりの ほしの 形。花は きいろで、とがった 花びらが そりかえり、まんなかが とがった つつに なる。
// はは 小さな はに ふかく 分かれ、大きさが ふぞろい。くきには 毛

// 分かれた は 1まい（spine = えの 芯。もとから 先へ）
function tomatoLeaf(ctx, spine, size, seed, far = false) {
  const q = seeded(seed);
  const c = resample(spine, 13);
  const fill = far ? ['#5f9440', '#487c34', '#386a2c'] : ['#78b04c', '#588f3c', '#3e7430'];
  stroke(ctx, c, '#4c7a30', 1.5);
  stroke(ctx, c, '#86b458', 0.8);
  const dirAt = (i) => Math.atan2(c[Math.min(12, i + 1)][1] - c[Math.max(0, i - 1)][1], c[Math.min(12, i + 1)][0] - c[Math.max(0, i - 1)][0]);
  const one = (i, sg, l) => {
    const a = dirAt(i) + sg * (1.02 + (q() - 0.5) * 0.3);
    leaf(ctx, c[i][0], c[i][1], a, l, l * (0.56 + q() * 0.1), {
      pos: 0.36, teeth: 4, depth: 0.26 + q() * 0.1, veins: 3, veinW: 0.45, fill, edge: '#2a5222', vein: 'rgba(206,232,170,0.55)', bend: sg * 0.06, flip: sg,
    });
  };
  // 小さな はが あいだに はさまる（ふぞろいに 見える もと）
  for (const i of [3, 6, 9]) for (const sg of [-1, 1]) if (q() < 0.8) one(i, sg, size * (0.2 + q() * 0.1));
  for (const [i, s] of [[4, 0.7], [7, 0.92], [10, 0.8]]) for (const sg of [-1, 1]) one(i, sg, size * s * (0.9 + q() * 0.2));
  const a = dirAt(12);
  leaf(ctx, c[12][0], c[12][1], a, size, size * 0.58, { pos: 0.4, teeth: 5, depth: 0.3, veins: 4, veinW: 0.45, fill, edge: '#2a5222', vein: 'rgba(206,232,170,0.55)' });
}

// み 1つ（まるく すこし ひらたい）と へた。top = みの 上の まんなか
function tomatoFruit(ctx, x, y, r, tone, edge, seed) {
  const body = ell(x, y, r, r * 0.92, 26);
  shape(ctx, body, rgrad(ctx, x - r * 0.3, y - r * 0.34, r * 1.45, tone), edge, 0.5);
  within(ctx, body, () => {
    ctx.fillStyle = rgrad(ctx, x - r * 0.36, y - r * 0.42, r * 0.5, ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  // へた（ほしの 形に ひろがる ほそい 片。上から ななめに 見る）
  const q = seeded(seed);
  petals(ctx, x, y - r * 0.8, 5, (i) => r * (0.62 + ((i * 3 + seed) % 4) * 0.04), r * 0.2, {
    rot: 0.3 + q() * 0.6, squash: 0.52, fill: '#5a983c', edge: '#2a5222', edgeW: 0.35, opts: { pos: 0.3, tip: 1, base: 0.7 },
  });
  disc(ctx, x, y - r * 0.82, r * 0.11, '#7ab552', '#2a5222', 0.3);
}

// 花（きいろい ほし形。まんなかの とがった つつが 手前へ つき出る）
function tomatoFlower(ctx, x, y, r, rot, tilt) {
  petals(ctx, x, y, 6, r * 1.1, r * 0.22, { rot: rot + TAU / 12, squash: 0.74, tilt, fill: '#6aa446', edge: '#2a5222', edgeW: 0.25, opts: { pos: 0.3, tip: 1, base: 0.6 } });
  petals(ctx, x, y, 6, r, r * 0.42, { rot, squash: 0.74, tilt, fill: rgrad(ctx, x, y, r, ['#f2c21a', '#f8dc3a', '#fbe862']), edge: 'rgba(160,120,0,0.85)', edgeW: 0.35, opts: { pos: 0.3, tip: 1, base: 0.7 } });
  const a = tilt + PI / 2;
  shape(ctx, place([[0, -r * 0.2], [r * 0.3, -r * 0.2], [r * 0.62, 0, 1], [r * 0.3, r * 0.2], [0, r * 0.2]], x, y, a), lgrad(ctx, x - r * 0.2, y, x + r * 0.2, y, ['#f6cc2a', '#e0a010']), 'rgba(140,96,0,0.85)', 0.3);
}

const tomato = {
  group: 'nightshade', level: 1, similar: ['strawberry', 'appleTree', 'chineseLantern', 'sweetCherry'],
  box: [-62, -66, 62, 62],
  draw(ctx) {
    const G = 56;
    soilShadow(ctx, -26, 24, G + 2.4, 2.8);
    const green = ['#93b85a', '#5f8c3a'];
    const edge = '#365a24';
    // むこうの は（左上）
    tomatoLeaf(ctx, [[1, -26], [-20, -38], [-43, -38]], 18.5, 811, true);
    // くき
    const S = stalk(ctx, [[-5, G], [-1, 26], [-3, -2], [1, -30], [4, -52], [3, -61]], [5, 4.4, 3.8, 3.1, 2.2, 1.2], green, edge, 0.5, 40);
    hairs(ctx, S, 1, 1.5, 'rgba(84,122,52,0.75)', 801);
    // てっぺんの わかい は
    leaf(ctx, 3, -60, -2.2, 8, 4.4, { pos: 0.4, teeth: 3, depth: 0.25, veins: 2, fill: ['#8cc05a', '#6aa446', '#4e8a38'], edge: '#2a5222' });
    leaf(ctx, 3, -60, -0.9, 7, 4, { pos: 0.4, teeth: 3, depth: 0.25, veins: 2, fill: ['#8cc05a', '#6aa446', '#4e8a38'], edge: '#2a5222' });
    // 手前の は（右下・右上）
    tomatoLeaf(ctx, [[-1, 24], [20, 18], [43, 29]], 19, 812);
    tomatoLeaf(ctx, [[2, -42], [22, -50], [43, -44]], 17.5, 813);

    // 花の ふさ（右）
    stroke(ctx, [[0, -15], [12, -23], [22, -20], [30, -9]], edge, 1.7);
    stroke(ctx, [[0, -15], [12, -23], [22, -20], [30, -9]], '#86b052', 1);
    for (const seg of [[[13, -23], [15, -11]], [[23, -20], [35, -24]]]) {
      stroke(ctx, seg, edge, 1.3);
      stroke(ctx, seg, '#86b052', 0.7);
    }
    // つぼみ
    shape(ctx, place([[0, -1.5], [3, -2.2], [7, 0, 1], [3, 2.2], [0, 1.5]], 35, -24, -0.2), '#8cba56', '#2a5222', 0.35);
    shape(ctx, place([[2.6, -1.3], [7.4, 0, 1], [2.6, 1.3]], 35, -24, -0.2), '#eed24a', 'rgba(150,110,0,0.8)', 0.3);
    tomatoFlower(ctx, 15, -8, 7, 0.2, -0.25);
    tomatoFlower(ctx, 30.5, -6, 7.4, 0.9, 0.35);

    // みの ふさ（左）: え → むこうの みから 手前へ
    const ped = [[-2, 1], [-15, -6], [-28, 2], [-32, 22]];
    stroke(ctx, ped, edge, 2.6);
    stroke(ctx, ped, '#86b052', 1.6);
    const fruits = [
      // [x, y, r, 色, ふち, えの つけね]
      [-45, 14, 10.5, ['#ffa07a', '#ee3c24', '#c2201a', '#96140f'], '#70100c', [-27, 1]],
      [-48, 38, 7.6, ['#d6ea9c', '#98c25a', '#6a9c3c', '#4c7c30'], '#365a24', [-32, 20]],
      [-28, 39, 10, ['#ffd08a', '#f6982e', '#de7216', '#b0520e'], '#7c3a08', [-32, 22]],
      [-17, 17, 12.6, ['#ff9a76', '#ea3220', '#bc1c16', '#8e120e'], '#6a0e0a', [-16, -5]],
    ];
    for (const [x, y, r, , , from] of fruits) {
      const top = [x, y - r * 0.84];
      const knee = [(from[0] + top[0]) / 2 + 1.2, (from[1] + top[1]) / 2 - 1.6];
      stroke(ctx, [from, knee, top], edge, 2);
      stroke(ctx, [from, knee, top], '#86b052', 1.1);
      disc(ctx, knee[0], knee[1], 1.25, '#86b052', edge, 0.4);
    }
    fruits.forEach(([x, y, r, tone, e], i) => tomatoFruit(ctx, x, y, r, tone, e, 820 + i));
  },
};

// ---------- トウモロコシ ----------
// ふとい くき 1本。はは はばが ひろく 長く、まんなかに 白っぽい すじ。くきの てっぺんに おばなの ほ、
// くきの とちゅうに み 1本（みどりの かわを すこし むいて、きいろい つぶの ならびを 見せる。先に ちゃいろの ひげ）

// は（リボンの 形。pts = つけね → 先、w = いちばん ひろい はば）
function cornLeaf(ctx, pts, w, far) {
  const fill = far ? ['#5c9440', '#4a8236'] : ['#86bc50', '#5a9a3e'];
  const S = stalk(ctx, pts, [w * 0.6, w, w * 0.95, w * 0.62, 0.4], fill, '#2f5a26', 0.5, 30);
  // たての すじ（はの ながれ）と まんなかの 白っぽい すじ
  const segs = [];
  for (const f of [0.24, 0.76]) {
    for (let i = 1; i < 27; i++) {
      const p = (k) => [S.up[k][0] + (S.down[k][0] - S.up[k][0]) * f, S.up[k][1] + (S.down[k][1] - S.up[k][1]) * f];
      segs.push([p(i), p(i + 1)]);
    }
  }
  lines(ctx, segs, far ? 'rgba(30,70,30,0.25)' : 'rgba(40,90,36,0.3)', 0.35);
  stroke(ctx, S.c.slice(0, 28), far ? 'rgba(200,226,160,0.6)' : 'rgba(232,244,200,0.9)', Math.max(0.7, w * 0.11));
  return S;
}

const corn = {
  group: 'cropGrass', level: 2, similar: ['rice', 'sugarcane'],
  box: [-58, -74, 58, 66],
  draw(ctx) {
    const G = 60;
    soilShadow(ctx, -24, 24, G + 2.6, 2.8);
    // むこうの は
    cornLeaf(ctx, [[-1, 42], [-18, 24], [-36, 22], [-52, 36]], 9, true);
    cornLeaf(ctx, [[1, 14], [26, 4], [44, 8], [55, 24]], 8.5, true);
    cornLeaf(ctx, [[0, -32], [-14, -51], [-30, -55], [-45, -45]], 7.5, true);
    // ささえの ね（くきの ねもとから ななめに 出る）
    for (const [x0, x1] of [[-2, -9], [-1, -5], [2, 8], [1, 4]]) stroke(ctx, [[x0, G - 8], [x1, G + 1]], '#8a9a52', 1.4);
    // くき（ふしが ある）
    const S = stalk(ctx, [[0, G], [-1, 30], [1, 0], [0, -30], [0, -47]], [6.6, 5.8, 4.8, 3.8, 2.4], ['#b4d06a', '#6f9c3e'], '#3a6a2a', 0.5, 36);
    for (const i of [6, 15, 23, 30]) stroke(ctx, [S.up[i], S.down[i]], 'rgba(50,90,36,0.7)', 0.8);

    // ---- み（くきの ふしから 右上へ）。local: x = つけね → 先、-y = くきの がわ、+y = 外がわ
    const ang = -1.08;
    const E = (pts) => place(pts, 4, 17, ang);
    const husk = ['#d2e294', '#a4c860', '#74a03e'];
    const [[h0x, h0y], [h1x, h1y]] = E([[20, -12], [20, 12]]);
    const huskFill = lgrad(ctx, h0x, h0y, h1x, h1y, husk);
    // くきがわの かわ（みの うしろ。先が そとへ むける）
    const H1 = E([[-2, -3], [5, -8.8], [15, -10.6], [26, -11.2], [34, -14.6], [42, -19.5, 1], [35, -9.6], [24, -4], [10, 0], [0, 2]]);
    shape(ctx, H1, huskFill, '#3f6c2a', 0.5);
    within(ctx, H1, () => lines(ctx, [[E([[0, -4]])[0], E([[40, -17.5]])[0]], [E([[2, -1]])[0], E([[34, -11]])[0]]], 'rgba(60,100,40,0.45)', 0.4));
    // みの しん（きいろい つぶが ならぶ）
    const cob = E([[6, -7], [14, -9], [26, -9.4], [38, -7.8], [45, -4.6], [48.5, 0], [45, 4.6], [38, 7.8], [26, 9.4], [14, 9], [6, 7]]);
    const [[c0x, c0y], [c1x, c1y]] = E([[26, -9], [26, 9]]);
    shape(ctx, cob, lgrad(ctx, c0x, c0y, c1x, c1y, ['#e8b83a', '#d89c1e', '#b87a10']), '#8a5a0a', 0.5);
    const hw = (x) => (x < 26 ? 9.2 : 9.2 * Math.sqrt(Math.max(0, 1 - ((x - 26) / 23) ** 2.2)));
    const kern = [];
    const shine = [];
    for (let col = 0; col < 16; col++) {
      const x = 9 + col * 2.5;
      const h = hw(x + 1.1);
      for (let r = 0; r < 7; r++) {
        const v0 = -1 + (r / 7) * 2;
        const v1 = v0 + 2 / 7;
        // はしの れつは まるみで ほそく 見える
        const y0 = Math.sin((v0 * PI) / 2) * h;
        const y1 = Math.sin((v1 * PI) / 2) * h;
        if (y1 - y0 < 0.7) continue;
        const off = r % 2 ? 0.5 : 0;
        const k = E([[x + off + 0.2, y0 + 0.2], [x + off + 2.2, y0 + 0.2], [x + off + 2.4, (y0 + y1) / 2], [x + off + 2.2, y1 - 0.2], [x + off + 0.2, y1 - 0.2], [x + off, (y0 + y1) / 2]]);
        kern.push(k);
        if (r >= 1 && r <= 3) shine.push(grain(...E([[x + off + 0.9, y0 + (y1 - y0) * 0.35]])[0], 0.55, 0.4, ang));
      }
    }
    within(ctx, cob, () => {
      polys(ctx, kern, '#f8d23e', 'rgba(170,112,10,0.75)', 0.3);
      polys(ctx, shine, 'rgba(255,248,200,0.8)');
    });
    // 外がわの かわ（手前。みの もとを つつみ、先が そとへ むける）
    const H2 = E([[-2, 3.5], [-1, -5], [8, -8.4], [14, -6], [19, -1.5], [24, 4], [30, 9.6], [38, 19.5, 1], [31, 15], [24, 12.2], [14, 11], [5, 9]]);
    shape(ctx, H2, huskFill, '#3f6c2a', 0.5);
    within(ctx, H2, () => lines(ctx, [
      [E([[0, 1]])[0], E([[34, 15.5]])[0]], [E([[1, -3]])[0], E([[26, 8]])[0]], [E([[4, 6]])[0], E([[28, 12.6]])[0]], [E([[3, -6]])[0], E([[18, -1]])[0]],
    ], 'rgba(60,100,40,0.45)', 0.4));
    // ひげ（みの 先から 出て たれる。ちゃいろ〜きんいろ）
    const tip = E([[47.5, 0]])[0];
    const q = seeded(905);
    for (let i = 0; i < 15; i++) {
      const u = i / 14;
      const out = [tip[0] + 3 + u * 9 + q() * 2, tip[1] - 5 + u * 5 + q() * 2];
      const end = [tip[0] + 2 + u * 20 + q() * 3, tip[1] + 7 + u * 9 + q() * 7];
      stroke(ctx, [[tip[0] - 1 + q() * 1.6, tip[1] + q() * 2], out, end], i % 3 ? '#a8742a' : '#6e4218', 0.5);
    }

    // 手前の は
    cornLeaf(ctx, [[1, 43], [18, 33], [36, 37], [51, 53]], 8.5, false);
    cornLeaf(ctx, [[-1, 15], [-20, -8], [-40, -13], [-55, 0]], 10.5, false);
    cornLeaf(ctx, [[0, -15], [-6, -38], [4, -52], [16, -52]], 6, false);

    // ---- おばなの ほ（てっぺん。まんなかの じくと、ひろがって たれる えだ）
    const tas = [[[0, -47], [0, -60], [1, -72]]];
    for (const [sx, sy, mx, my, ex, ey] of [
      [0, -49, -10, -60, -22, -58], [0, -50, 10, -62, 23, -59], [0, -52, -8, -66, -17, -69], [0, -53, 8, -67, 16, -71],
      [0, -55, -4, -69, -8, -73], [0, -56, 5, -70, 8, -74],
    ]) tas.push([[sx, sy], [mx, my], [ex, ey]]);
    const spk = [];
    for (const br of tas) {
      stroke(ctx, br, '#a89a48', 0.8);
      const c = resample(br, 9);
      for (let i = 2; i < 9; i++) {
        const dx = c[i][0] - c[i - 1][0];
        const dy = c[i][1] - c[i - 1][1];
        const a = Math.atan2(dy, dx);
        for (const sg of [-1, 1]) spk.push(grain(c[i][0] + Math.cos(a + sg * 1.1) * 1.3, c[i][1] + Math.sin(a + sg * 1.1) * 1.3, 1.7, 0.6, a + sg * 0.5));
      }
    }
    polys(ctx, spk, '#d8c466', 'rgba(130,110,40,0.8)', 0.25);
  },
};

// ---------- イネ ----------
// かりとる ころの 1かぶ。くきが たばに なって ひろがり、ほは みの おもさで 弓なりに たれる。
// ほの じくから ほそい えだが 出て、こがねいろの もみ（だ円の つぶ）が たくさん つく。はは ほそながく、きみどり

const rice = {
  group: 'cropGrass', level: 2, similar: ['pampasGrass', 'foxtail', 'corn', 'wheat'],
  box: [-62, -66, 62, 62],
  draw(ctx) {
    const G = 56;
    soilShadow(ctx, -22, 22, G + 2.6, 2.8);
    const q = seeded(1001);
    // は（むこう → 手前）。先に むかって きいろく なる
    const blade = (pts, w, far) => {
      const S = stalk(ctx, pts, [w * 0.7, w, w * 0.8, 0.35], far ? ['#8fa844', '#7a963a'] : ['#b8cc5c', '#8eaa40'], '#5a6e26', 0.4, 26);
      stroke(ctx, S.c.slice(0, 24), 'rgba(236,240,180,0.6)', 0.5);
    };
    blade([[-2, 46], [-12, -6], [-20, -42], [-25, -61]], 3.2, true);
    blade([[0, 46], [-2, 0], [-5, -36], [-3, -57]], 3.2, true);
    blade([[2, 46], [14, 2], [30, -30], [40, -52]], 3.2, true);
    blade([[-3, 50], [-26, 30], [-44, 28], [-58, 38]], 3.4, true);
    // ほ: [くき（ねもと → ほの つけね）, ほの じく（弓なりに たれる）]
    const ears = [
      [[[-4, G], [-16, 14], [-26, -22]], [[-26, -22], [-32, -42], [-44, -49], [-54, -38], [-57, -22]]],
      [[[4, G], [20, 24], [32, 2]], [[32, 2], [38, -10], [48, -13], [56, -3], [58, 11]]],
      [[[-4, G], [-22, 26], [-34, 6]], [[-34, 6], [-40, -6], [-49, -9], [-56, 0], [-58, 14]]],
      [[[-2, G], [-8, 6], [-12, -34]], [[-12, -34], [-14, -52], [-24, -60], [-35, -54], [-39, -40]]],
      [[[2, G], [12, 10], [20, -20]], [[20, -20], [25, -37], [36, -43], [46, -33], [49, -18]]],
      [[[0, G], [1, 0], [3, -38]], [[3, -38], [5, -54], [14, -61], [24, -54], [27, -40]]],
    ];
    // くき
    for (const [stem] of ears) stalk(ctx, stem, [2.8, 2.3, 1.5], ['#c6cc62', '#98aa40'], '#667828', 0.4, 20);
    blade([[3, 48], [24, 20], [44, 10], [58, 17]], 3.4, false);
    blade([[3, 50], [26, 36], [42, 38], [55, 48]], 3.2, false);
    blade([[-2, 48], [-20, 8], [-40, -8], [-58, -3]], 3.2, false);
    // ねもとの さや（くきを たばねる）
    shape(ctx, [[-6, G + 1], [-5, 44], [0, 40], [5, 44], [6, G + 1]], lgrad(ctx, -6, 0, 6, 0, ['#c2c866', '#909e3c']), '#667828', 0.4);
    lines(ctx, [[[-2.4, G], [-2, 44]], [[0, G], [0, 42]], [[2.4, G], [2, 44]]], 'rgba(90,104,36,0.6)', 0.4);

    // ほ（じく → えだ → もみ）
    const g1 = [];
    const g2 = [];
    const awn = [];
    for (const [, axis] of ears) {
      const c = resample(axis, 24);
      stroke(ctx, c, '#a08a30', 0.9);
      const twig = [];
      for (let i = 4; i < 24; i += 2) {
        const side = (i / 2) % 2 ? 1 : -1;
        const f = i / 23;
        const len = 7 + 6.5 * Math.sin(Math.min(1, f * 1.25) * PI) + q() * 2;
        // えだは おもさで 下へ たれる（すこし 外へ かたむく）
        const dx = side * (0.22 + q() * 0.18);
        const n = Math.hypot(dx, 1);
        const ux = dx / n;
        const uy = 1 / n;
        const end = [c[i][0] + ux * len, c[i][1] + uy * len];
        twig.push([c[i], end]);
        const count = Math.max(3, Math.round(len / 2.3));
        for (let k = 1; k <= count; k++) {
          const t = k / count;
          const sg = k % 2 ? 1 : -1;
          const gx = c[i][0] + ux * len * t + uy * sg * 1.25;
          const gy = c[i][1] + uy * len * t - ux * sg * 1.25 + 0.6;
          const a = Math.atan2(uy, ux) + sg * 0.32;
          (q() < 0.6 ? g1 : g2).push(grain(gx, gy, 2.05, 1.02, a));
          if (k === count) awn.push([[gx, gy + 1.6], [gx + ux * 2, gy + 4.2]]);
        }
      }
      // じくの 先にも もみ
      for (let k = 0; k < 3; k++) (k % 2 ? g1 : g2).push(grain(c[23][0] + (k - 1) * 1.3, c[23][1] + 1.4 + k * 2, 2.05, 1.02, PI / 2 + (k - 1) * 0.3));
      lines(ctx, twig, '#a08a30', 0.45);
    }
    lines(ctx, awn, 'rgba(150,120,40,0.7)', 0.3);
    polys(ctx, g2, '#d6a62c', 'rgba(128,88,12,0.85)', 0.3);
    polys(ctx, g1, '#eccb52', 'rgba(128,88,12,0.85)', 0.3);
  },
};

// ---------- サツマイモ ----------
// じめんの 上と 下を いっしょに 見せる 絵（土の 線は うすい 帯だけ）。上は じめんを はう 赤っぽい つると ハートがたの は、
// 下は くきの ねもとから ぶらさがる 赤むらさきの ふとい いも（ねが ふとった もの。両はしが ほそい）

// いも 1本。from → to の むきに のびる。w = いちばん ふとい はば
function tuber(ctx, from, to, w, seed) {
  const q = seeded(seed);
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const ang = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const prof = [[0, 0.16], [0.1, 0.52], [0.24, 0.9], [0.4, 1], [0.58, 0.94], [0.74, 0.72], [0.88, 0.4], [0.97, 0.14]];
  const up = prof.map(([t, h]) => [L * t, -(w / 2) * h * (0.94 + q() * 0.12)]);
  const down = prof.map(([t, h]) => [L * t, (w / 2) * h * (0.94 + q() * 0.12)]).reverse();
  const P = (pts) => place(pts, from[0], from[1], ang);
  const body = P([...up, [L, 0], ...down]);
  // 先の ほそい ね（しっぽ）
  stroke(ctx, P([[L - 1, 0], [L + 5, 0.8], [L + 10, -0.6 + q()]]), '#8a5560', 0.8);
  const [[ax, ay], [bx, by]] = P([[L * 0.4, -w / 2], [L * 0.4, w / 2]]);
  // 光は 左上から: 上がわが あかるく なる むきを えらぶ
  const flip = ax + ay > bx + by;
  const stops = ['#d87890', '#b8476a', '#96305a', '#742446'];
  shape(ctx, body, lgrad(ctx, flip ? bx : ax, flip ? by : ay, flip ? ax : bx, flip ? ay : by, stops), '#56183a', 0.55);
  within(ctx, body, () => {
    // ひょうめんの くぼみ（め）と そこから 出る ほそい ね
    const eyes = [];
    for (let i = 0; i < 7; i++) {
      const t = 0.14 + (i / 7) * 0.72 + (q() - 0.5) * 0.05;
      const v = (q() - 0.5) * 1.2;
      const [[ex, ey]] = P([[L * t, v * (w / 2) * 0.7]]);
      eyes.push([[ex - 1.4, ey - 0.3], [ex + 1.4, ey + 0.3]]);
    }
    lines(ctx, eyes, 'rgba(70,16,44,0.6)', 0.55);
    // たての うすい すじ
    stroke(ctx, P([[L * 0.2, (flip ? 1 : -1) * w * 0.24], [L * 0.45, (flip ? 1 : -1) * w * 0.3], [L * 0.68, (flip ? 1 : -1) * w * 0.24]]), 'rgba(255,224,232,0.16)', w * 0.14);
  });
  return P;
}

// ハートがたの は 1まい。(x, y) = えが つく くぼみ、ang = 先の むき。つけねの 両がわが まるく はり出し、先は とがる。
// 脈は つけねから 手のひらの ように ひろがる
function heartLeaf(ctx, x, y, ang, len, w, far, seed) {
  const q = seeded(seed);
  const j = () => 0.94 + q() * 0.12;
  const half = (sg) => [
    [-0.1 * len, sg * 0.15 * w], [-0.17 * len, sg * 0.31 * w * j()], [-0.1 * len, sg * 0.46 * w * j()], [0.08 * len, sg * 0.52 * w * j()],
    [0.3 * len, sg * 0.45 * w * j()], [0.52 * len, sg * 0.31 * w], [0.74 * len, sg * 0.16 * w], [0.9 * len, sg * 0.06 * w],
  ];
  const P = (pts) => place(pts, x, y, ang);
  const out = P([[0.02 * len, 0, 1], ...half(-1), [len, 0, 1], ...half(1).reverse()]);
  const [[ax, ay], [bx, by]] = P([[len * 0.4, -w * 0.5], [len * 0.4, w * 0.5]]);
  const up = ay < by;
  const tone = far ? ['#5c9642', '#488236', '#386e2e'] : ['#80bc52', '#5a9a3e', '#3f7c32'];
  shape(ctx, out, lgrad(ctx, up ? ax : bx, up ? ay : by, up ? bx : ax, up ? by : ay, tone), '#2a5424', 0.5);
  within(ctx, out, () => {
    const v = far ? 'rgba(206,222,180,0.45)' : 'rgba(226,236,200,0.7)';
    stroke(ctx, P([[0.02 * len, 0], [len * 0.5, 0], [len * 0.97, 0]]), v, 0.6);
    for (const sg of [-1, 1]) {
      stroke(ctx, P([[0.02 * len, 0], [0.3 * len, sg * 0.2 * w], [0.6 * len, sg * 0.25 * w]]), v, 0.4);
      stroke(ctx, P([[0.02 * len, 0], [0.1 * len, sg * 0.26 * w], [0.2 * len, sg * 0.44 * w]]), v, 0.4);
      stroke(ctx, P([[0.02 * len, 0], [-0.06 * len, sg * 0.2 * w], [-0.1 * len, sg * 0.4 * w]]), v, 0.35);
      stroke(ctx, P([[0.45 * len, 0], [0.6 * len, sg * 0.1 * w], [0.74 * len, sg * 0.14 * w]]), v, 0.3);
    }
  });
}

const sweetPotato = {
  group: 'cropBindweed', level: 2, similar: ['potato', 'peanut', 'morningGlory', 'taro'],
  box: [-64, -50, 64, 60],
  draw(ctx) {
    const q = seeded(1101);
    // 土の 線（うすい ちゃいろの 帯。上と 下を 分ける ためだけ）
    const top = [];
    const bot = [];
    for (let i = 0; i <= 16; i++) {
      const x = -62 + (i / 16) * 124;
      top.push([x, 0.4 + Math.sin(i * 1.7) * 0.7]);
      bot.push([x, 3.6 + Math.sin(i * 2.3 + 1) * 0.9]);
    }
    shape(ctx, [...top, ...bot.reverse()], 'rgba(150,112,72,0.42)');

    // ---- 土の 下: ほそい ね → いも
    const base = [-6, 2];
    const rootlets = [];
    for (const [x1, y1, x2, y2] of [[-14, 12, -22, 14], [2, 14, 8, 24], [-9, 16, -4, 26], [-20, 6, -30, 4], [6, 6, 18, 5], [-2, 20, 3, 34]]) {
      rootlets.push([base, [x1, y1]], [[x1, y1], [x2 + q() * 2, y2 + q() * 2]]);
    }
    lines(ctx, rootlets, 'rgba(150,110,84,0.85)', 0.55);
    // いもの くび（くきの ねもとと いもを つなぐ ふとい ね）
    const necks = [[[-5, 2], [-2, 6], [1, 10]], [[-7, 2], [-11, 6], [-15, 10]], [[-6, 2], [-7, 8], [-8, 13]]];
    for (const n of necks) {
      stroke(ctx, n, '#6a3048', 2.8);
      stroke(ctx, n, '#a8566a', 1.8);
    }
    tuber(ctx, [-15, 9], [-43, 45], 16.5, 1111);
    tuber(ctx, [-8, 12], [-10, 55], 13.5, 1112);
    tuber(ctx, [0.5, 9], [33, 52], 20, 1113);

    // ---- 土の 上: つる（赤っぽい）と ハートがたの は
    const vineFill = ['#b4667a', '#7c3a52'];
    const vineEdge = '#56243a';
    // [ふし, はの つけね, むき, 長さ, むこうがわ]
    const leaves = [
      [[-22, -4], [-28, -24], -2.3, 15, true],
      [[30, -3], [26, -22], -1.2, 14.5, true],
      [[-38, -2.5], [-45, -17], -2.8, 17.5, false],
      [[-52, -5], [-54, -22], -1.95, 13, false],
      [[10, -5], [15, -24], -0.85, 18.5, false],
      [[48, -6], [47, -24], -0.4, 14.5, false],
      [[-6, -11], [-7, -26], -1.6, 20, false],
    ];
    const petiole = (node, at) => {
      const mid = [(node[0] + at[0]) / 2 + (at[0] > node[0] ? -1.5 : 1.5), (node[1] + at[1]) / 2];
      stroke(ctx, [node, mid, at], vineEdge, 1.5);
      stroke(ctx, [node, mid, at], '#a86a6a', 0.8);
    };
    for (const [node, at, a, len, far] of leaves) {
      if (!far) continue;
      petiole(node, at);
      heartLeaf(ctx, at[0], at[1], a, len, len * 1.02, true, Math.round(len * 10));
    }
    stalk(ctx, [[-6, 1.5], [-20, -4.5], [-38, -2.5], [-52, -5.5], [-61, -3.5]], [2.8, 2.4, 2, 1.5, 0.9], vineFill, vineEdge, 0.45, 30);
    stalk(ctx, [[-6, 1.5], [10, -5.5], [30, -3], [48, -6.5], [61, -4]], [2.8, 2.4, 2, 1.5, 0.9], vineFill, vineEdge, 0.45, 30);
    stalk(ctx, [[-6, 2.5], [-5, -5], [-6, -12]], [3.2, 2.6, 2], vineFill, vineEdge, 0.45, 12);
    // つるの 先の わかい は
    heartLeaf(ctx, -60, -4, -2.7, 7, 7, false, 5);
    heartLeaf(ctx, 60, -4.5, -0.5, 7, 7, false, 6);
    for (const [node, at, a, len, far] of leaves) {
      if (far) continue;
      petiole(node, at);
      heartLeaf(ctx, at[0], at[1], a, len, len * 1.02, false, Math.round(len * 10));
    }
  },
};

export const SPECIES = {
  strawberry,
  tomato,
  corn,
  rice,
  sweetPotato,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  strawberry: [[32, 28], [2, 3], [-14, -40]],
  tomato: [[-17, 17], [30, -6], [36, 24]],
  corn: [[19, -12], [36, -18], [0, -66], [-38, -12]],
  rice: [[14, -60], [47, -24], [44, 11]],
  sweetPotato: [[16, 30], [20, -32], [36, -4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
