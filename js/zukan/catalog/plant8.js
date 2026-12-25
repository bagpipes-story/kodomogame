// catalog/plant8.js — しょくぶつの ずかん画: き（v0.27.1 で 足した 7種）。部品は plant.js、作り方は plant4.js と 同じ。
// きは 花・は・実の ついた えだ 1本を 描く（木 ぜんたいの すがたは どの 木も にて しまう）。
// タケノコ（モウソウチク）だけは、じめんから 出た タケノコと たけの みきの 一部を ならべた 標本の 絵
// （タケノコ だけでは たけの なかまと わからず、たけ だけでは 名前の タケノコが 見えない ため）。

import { PI, shape, stroke, disc, rgrad, lgrad, within, seeded, trace, resample, ell } from '../draw.js';
import { TAU, place, tiltPts, stalk, petals, petalPts, leaf, soilShadow } from './plant.js';

// たくさんの みじかい 線を 1つの パスで 描く（はりの は・脈を 1本ずつ stroke すると おそい）
function lines(ctx, segs, color, w) {
  ctx.beginPath();
  for (const seg of segs) {
    ctx.moveTo(seg[0][0], seg[0][1]);
    for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i][0], seg[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// たくさんの 小さな 形を 1つの パスで ぬる（小さな 花びら・つぼみ・とげ）
function multi(ctx, polys, fill, edge = null, w = 0.3) {
  if (!polys.length) return;
  ctx.beginPath();
  for (const p of polys) trace(ctx, p, true);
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

// たくさんの 小さな まるを 1つの パスで
function dotsOf(ctx, list, fill) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

const along = (p, a, d) => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d];

// つやの ある は（ツバキと 同じ: まんなかの 脈の 片がわに 白っぽい 光の 帯）
function glossLeaf(ctx, x, y, ang, len, w, o = {}, flip = 1, gloss = 0.3) {
  const L = leaf(ctx, x, y, ang, len, w, { ...o, flip });
  within(ctx, L.out, () => {
    shape(ctx, [L.at(0.14, -0.2), L.at(0.4, -0.72), L.at(0.7, -0.6), L.at(0.86, -0.25), L.at(0.6, -0.22), L.at(0.34, -0.18)], `rgba(232,248,220,${gloss})`);
  });
  return L;
}

// 4つに わかれた 小さな 花の あつまり（キンモクセイ・ヒイラギ）。list = [x, y, 大きさ, むき]。
// 花びらは 4まいの だ円、まんなかに 小さな 点
function fourLobed(ctx, list, fill, edge, eye, edgeW = 0.3) {
  const polys = [];
  const eyes = [];
  for (const [x, y, r, rot] of list) {
    for (let k = 0; k < 4; k++) {
      const a = rot + k * (PI / 2);
      polys.push(ell(x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52, r * 0.56, r * 0.42, 8, a));
    }
    eyes.push([x, y, r * 0.2]);
  }
  multi(ctx, polys, fill, edge, edgeW);
  dotsOf(ctx, eyes, eye);
}

// ---------- ツツジ ----------
// 花: ろうとの 形で 先が 5つに わかれる。上の 1まいに こい べにいろの てんてん。おしべと めしべが 長く つきでて 上へ そる。
// は: 小さな だ円で 毛が あり、えだの 先に わに なって つく
const AZ = { petal: ['#a8105a', '#d6368a', '#ee62a8', '#f588be'], edge: '#8a0c4a' };

function azaleaLeaf(ctx, x, y, ang, len, w, flip, hairs) {
  const L = leaf(ctx, x, y, ang, len, w, { fill: ['#86b85e', '#5f9a46', '#447c3a'], edge: '#2c5626', veins: 4, pos: 0.5, round: 0.9, flip });
  for (let i = 0; i < 9; i++) {
    const t = 0.12 + i * 0.1;
    for (const sg of [-1, 1]) hairs.push([L.at(t, sg), L.at(t + 0.04, sg * 1.32)]);
  }
  return L;
}

// 正面〜ななめから 見た 花。up = 上の 花びらの むき
function azaleaFace(ctx, x, y, R, up, squash, tilt, seed) {
  const q = seeded(seed);
  const T = (p) => tiltPts([p], x, y, squash, tilt)[0];
  petals(ctx, x, y, 5, (i) => R * (0.96 + ((i * 3 + seed) % 4) / 50), R * 1.02, {
    rot: up, squash, tilt, r0: 0,
    fill: rgrad(ctx, x, y, R * 1.05, AZ.petal), edge: AZ.edge, edgeW: 0.5, opts: { pos: 0.62, base: 0.5 }, vein: 'rgba(150,14,84,0.35)',
  });
  // のどの おく（くらい）
  disc(ctx, x, y, R * 0.13, 'rgba(110,6,60,0.7)');
  // 上の 花びらの こい てんてん（ふぞろいに）
  const spots = [];
  for (let i = 0; i < 26; i++) {
    const a = up + (q() - 0.5) * 0.62;
    const d = R * (0.26 + q() * 0.4);
    const p = T([x + Math.cos(a) * d, y + Math.sin(a) * d]);
    spots.push([p[0], p[1], 0.55 + q() * 0.6]);
  }
  dotsOf(ctx, spots, '#8a0a34');
  // おしべ（下の 花びらの がわへ のびて 先が 上へ そる）と めしべ（もっと 長い）
  const down = up + PI;
  const fil = [];
  const anth = [];
  for (let j = 0; j < 7; j++) {
    const a = down + (j - 3) * 0.2 + (q() - 0.5) * 0.06;
    const len = R * (0.62 + q() * 0.2);
    const m = [x + Math.cos(a) * len * 0.55, y + Math.sin(a) * len * 0.55];
    const tip = [x + Math.cos(a) * len + Math.cos(up) * R * 0.16, y + Math.sin(a) * len + Math.sin(up) * R * 0.16];
    fil.push([T([x, y]), T(m), T(tip)]);
    anth.push([...T(tip), 1.15]);
  }
  const sm = [x + Math.cos(down + 0.05) * R * 0.6, y + Math.sin(down + 0.05) * R * 0.6];
  const st = [x + Math.cos(down + 0.05) * R * 1.02 + Math.cos(up) * R * 0.22, y + Math.sin(down + 0.05) * R * 1.02 + Math.sin(up) * R * 0.22];
  lines(ctx, fil, 'rgba(120,10,70,0.5)', 1.2);
  lines(ctx, fil, '#ffd6e8', 0.65);
  stroke(ctx, [T([x, y]), T(sm), T(st)], 'rgba(120,10,70,0.5)', 1.3);
  stroke(ctx, [T([x, y]), T(sm), T(st)], '#ff9cc4', 0.75);
  dotsOf(ctx, anth, '#5a2440');
  disc(ctx, ...T(st), 1.2, '#b01458');
}

// 横から 見た 花（ろうとの 形）。(x, y) = がくの ところ、ang = 口の むき。上下が さかさに ならない ように sy で うらがえす
function azaleaSide(ctx, x, y, ang, s, sy) {
  const P = (pts) => place(pts, x, y, ang, s, s * sy);
  // むこうの 花びら（こい 色）
  for (const [bx, by, a, l] of [[21, -7, -0.55, 13], [21, 7, 0.55, 13]]) {
    shape(ctx, P(place(petalPts(l, 12, { pos: 0.6, base: 0.5 }), bx, by, a)), '#c02478', AZ.edge, 0.45);
  }
  // つつ（つけねは ほそく、口へ むかって ひろがる）
  const tube = [[0, -2.3], [8, -3.2], [15, -5.6], [21, -9.6], [25, -12], [25, 12], [21, 9.6], [15, 5.6], [8, 3.2], [0, 2.3]];
  const [g0, g1] = P([[10, -8], [12, 9]]);
  shape(ctx, P(tube), lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['#f588be', '#e2509c', '#c22a7c']), AZ.edge, 0.5);
  lines(ctx, [P([[3, -1], [14, -2.6], [22, -6]]), P([[3, 0.6], [14, 1.4], [23, 3]])], 'rgba(150,14,84,0.35)', 0.4);
  // 手前の 花びら（上・まえ・下）
  for (const [bx, by, a, l, w] of [[20, -9, -1.0, 17, 14], [20, 9, 1.0, 16, 13], [22, 0, 0, 12, 15]]) {
    const pts = P(place(petalPts(l, w, { pos: 0.6, base: 0.55 }), bx, by, a));
    shape(ctx, pts, lgrad(ctx, pts[0][0], pts[0][1], pts[5][0], pts[5][1], ['#d6368a', '#f07ab4']), AZ.edge, 0.5);
  }
  // おしべ・めしべ（口から 長く つきでて 上へ そる）
  const fil = [];
  const anth = [];
  for (let j = 0; j < 6; j++) {
    const v = (j - 2.5) * 1.5;
    const tip = [40 + j * 1.2, v * 0.9 - 6 - j * 0.5];
    fil.push(P([[20, v * 0.5], [32, v + 2], tip]));
    anth.push([...P([tip])[0], 1.15 * s]);
  }
  const sty = P([[20, 1], [36, 6], [50, -3]]);
  lines(ctx, fil, 'rgba(120,10,70,0.5)', 1.2);
  lines(ctx, fil, '#ffd6e8', 0.65);
  stroke(ctx, sty, 'rgba(120,10,70,0.5)', 1.3);
  stroke(ctx, sty, '#ff9cc4', 0.75);
  dotsOf(ctx, anth, '#5a2440');
  disc(ctx, sty[2][0], sty[2][1], 1.2, '#b01458');
  // がく（みどりの 小さな 片）
  for (const a of [-0.9, 0, 0.9]) shape(ctx, P(place([[0, -1.4], [4, -1.6], [7.5, 0, 1], [4, 1.6], [0, 1.4]], -1, 0, a * 0.5)), '#6fa04a', '#2c5626', 0.35);
}

const azalea = {
  group: 'azalea', level: 2, similar: ['hibiscus', 'cherry', 'camellia', 'fourOClock'],
  box: [-80, -58, 78, 58],
  draw(ctx) {
    const bark = ['#9a8468', '#62503e'];
    const hairs = [];
    // うしろの は（花の うしろに のぞく）
    azaleaLeaf(ctx, -22, -4, -2.5, 26, 11, 1, hairs);
    azaleaLeaf(ctx, -20, -2, 2.7, 25, 10.5, -1, hairs);
    azaleaLeaf(ctx, 22, -8, -1.0, 25, 10.5, 1, hairs);
    azaleaLeaf(ctx, 24, -6, -0.2, 27, 11, -1, hairs);
    azaleaLeaf(ctx, -2, 22, 2.2, 24, 10, 1, hairs);
    // えだ
    stalk(ctx, [[10, 15], [-6, 8], [-24, -6]], [2.6, 2.3, 1.9], bark, '#33281e', 0.45, 12);
    stalk(ctx, [[12, 14], [18, 2], [24, -10]], [2.5, 2.2, 1.8], bark, '#33281e', 0.45, 12);
    stalk(ctx, [[14, 16], [2, 22], [-10, 26]], [2.4, 2.1, 1.8], bark, '#33281e', 0.45, 12);
    stalk(ctx, [[76, 54], [52, 38], [30, 24], [10, 15]], [5, 4.4, 3.6, 2.8], bark, '#33281e', 0.5, 20);
    // えだの とちゅうの は
    azaleaLeaf(ctx, 50, 37, -0.35, 26, 11, 1, hairs);
    azaleaLeaf(ctx, 44, 33, 2.0, 24, 10, -1, hairs);
    azaleaLeaf(ctx, 30, 24, 0.9, 25, 10.5, 1, hairs);
    azaleaLeaf(ctx, 34, 26, -1.35, 23, 10, -1, hairs);
    // 手前の は（わに なって つく）
    azaleaLeaf(ctx, -22, -2, 1.4, 24, 10.5, 1, hairs);
    azaleaLeaf(ctx, 22, -6, 0.75, 25, 10.5, -1, hairs);
    azaleaLeaf(ctx, -6, 26, 1.2, 26, 11, 1, hairs);
    azaleaLeaf(ctx, -8, 24, -2.6, 22, 9.5, -1, hairs);
    lines(ctx, hairs, 'rgba(70,110,50,0.6)', 0.25);
    // 花: 横むき 1つ（ろうとの 形）と 正面・ななめ 2つ
    azaleaSide(ctx, -14, 31, PI - 0.1, 1.08, -1);
    azaleaFace(ctx, -42, -24, 27, -PI / 2 + 0.12, 1, 0, 5);
    azaleaFace(ctx, 34, -28, 25, -PI / 2 - 0.2, 0.86, 0.25, 9);
  },
};

// ---------- フジ ----------
// むらさきの 花の ふさが 長く たれさがる。花は ちょうの 形（うすい むらさきの 大きな 1まいに きいろい しるし、下に こい むらさき）。
// 上から さいて いき、先は まだ つぼみ。は: 小さな はが はねの ように ならぶ
function fujiRaceme(ctx, axis, seed, big) {
  const q = seeded(seed);
  const c = resample(axis, 60);
  let total = 0;
  for (let i = 1; i < c.length; i++) total += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
  const n = Math.round(total / 2.45);
  const items = [];
  for (let i = 0; i < n; i++) {
    const t = 0.03 + (i / (n - 1)) * 0.97;
    const p = c[Math.min(59, Math.round(t * 59))];
    const phase = i * 2.4 + q() * 0.5;
    const spread = 15.5 * big * (1 - 0.8 * t) + 1.2;
    const lat = Math.sin(phase) * spread;
    const depth = Math.cos(phase);
    const s = big * (1.95 - 1.3 * t ** 0.9);
    items.push({ t, p, x: p[0] + lat, y: p[1] + 2.5 + Math.abs(lat) * 0.18 + q() * 1.5, sg: lat >= 0 ? 1 : -1, depth, s, bud: t > 0.66 });
  }
  // じく
  stroke(ctx, c, '#7d8a4c', 1.3);
  for (const front of [false, true]) {
    const set = items.filter((it) => (it.depth > 0) === front);
    lines(ctx, set.map((it) => [it.p, [it.x, it.y - 1.2 * it.s]]), '#8a8a5a', 0.55);
    const banners = [];
    const keels = [];
    const spots = [];
    const buds = [];
    const budTips = [];
    for (const it of set) {
      const { x, y, sg, s } = it;
      if (it.bud) {
        const bs = Math.max(0.5, s);
        buds.push(ell(x, y, 1.7 * bs, 2.7 * bs, 8, sg * 0.3));
        budTips.push(ell(x + sg * 0.2, y + 1.6 * bs, 1 * bs, 1.2 * bs, 6));
        continue;
      }
      banners.push(ell(x + sg * 0.9 * s, y - 2.5 * s, 3.9 * s, 3.4 * s, 10, sg * 0.35));
      spots.push([x + sg * 0.5 * s, y - 1.7 * s, 0.95 * s]);
      keels.push(place([[0, -1.7], [2.4, -2.5], [5, -1.5], [6.4, 0.5], [4.8, 2], [2, 2.1], [0, 1.1]], x - sg * 0.3 * s, y - 0.6 * s, sg > 0 ? 1.0 : PI - 1.0, s * 0.82, s * 0.82 * sg));
    }
    multi(ctx, banners, front ? '#ddd0f4' : '#c6b4e6', '#8468c0', 0.35);
    dotsOf(ctx, spots, '#f4e06a');
    multi(ctx, keels, front ? '#7f54c8' : '#6c46b2', '#472a86', 0.35);
    multi(ctx, buds, front ? '#6e4cae' : '#5e409a', '#3e2676', 0.3);
    multi(ctx, budTips, 'rgba(226,214,246,0.5)');
  }
  return items;
}

const wisteria = {
  group: 'treeLegume', level: 2, similar: ['milkVetch', 'grapeVine', 'weepingWillow', 'sweetPea'],
  box: [-66, -68, 74, 69],
  draw(ctx) {
    const bark = ['#9a8a74', '#5e4e40'];
    // は（はねの ように ならぶ 小さな は）: じくの 左右に 6対 ＋ 先に 1まい
    const rachis = resample([[30, -57], [44, -46], [54, -26], [58, -2], [57, 22]], 40);
    stroke(ctx, rachis, '#6f8f44', 1.3);
    const lf = { fill: ['#8cc063', '#62a046', '#46823a'], edge: '#2c5626', veins: 3, pos: 0.4, round: 1 };
    for (let k = 0; k < 6; k++) {
      const i = 5 + k * 6;
      const p = rachis[i];
      const ta = Math.atan2(rachis[i + 1][1] - rachis[i - 1][1], rachis[i + 1][0] - rachis[i - 1][0]);
      const len = 21 - k * 0.9;
      leaf(ctx, p[0], p[1], ta + 1.12 + (k % 2) * 0.08, len, 8.4, { ...lf, flip: -1 });
      leaf(ctx, p[0], p[1], ta - 1.05 - (k % 3) * 0.05, len * 0.96, 8, lf);
    }
    leaf(ctx, rachis[39][0], rachis[39][1], 1.5, 18, 7.6, lf);
    // 花の ふさ 2本（長い ものと みじかい もの）
    fujiRaceme(ctx, [[-34, -55], [-36, -18], [-34, 22], [-31, 62]], 3, 1);
    fujiRaceme(ctx, [[6, -54], [9, -24], [8, 8], [5, 42]], 8, 0.94);
    // つる（木の ように かたく なった ふとい つると、それに まきつく ほそい つる）
    const V = stalk(ctx, [[-62, -54], [-34, -61], [-2, -56], [30, -62], [62, -57]], [7, 7.4, 7, 6.4, 5.6], bark, '#32261c', 0.5, 30);
    const tw = [];
    for (let i = 2; i < 29; i += 3) tw.push([V.up[i], V.down[Math.min(29, i + 2)]]);
    lines(ctx, tw, 'rgba(40,28,18,0.45)', 0.6);
    stalk(ctx, [[-62, -62], [-44, -51], [-24, -64], [-4, -50], [16, -65], [38, -55], [62, -65]], [2.6, 2.6, 2.6, 2.6, 2.4, 2.2, 2], ['#a8a070', '#78704a'], '#3e3a22', 0.4, 40);
  },
};

// ---------- キンモクセイ ----------
// は: かたくて つやの ある こい みどり。むかいあって つき、先が とがる（先の ほうに 小さな ぎざぎざ）。
// 花: オレンジ色の 小さな 花が はの つけねに かたまって さく。花びらは 4つに わかれる
function osmanthusLeaf(ctx, x, y, ang, len, w, flip) {
  return glossLeaf(ctx, x, y, ang, len, w, {
    fill: ['#4f9048', '#33703a', '#22532c'], edge: '#143820', vein: 'rgba(160,204,140,0.5)', veins: 7, veinW: 0.55, pos: 0.46, round: 1.05, edgeW: 0.55,
  }, flip, 0.26);
}

function flowerCluster(q, x, y, n, R, r0, r1) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = q() * TAU;
    const d = Math.sqrt(q()) * R;
    list.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r0 + q() * (r1 - r0), q() * PI]);
  }
  return list.sort((p, s) => p[2] - s[2]);
}

const osmanthus = {
  group: 'olive', level: 3, similar: ['holly', 'coffeeTree'],
  box: [-98, -66, 81, 63],
  draw(ctx) {
    const q = seeded(77);
    const bark = ['#a09682', '#665c4c'];
    // ふしの 位置（えだは 右下 → 左上）
    const nodes = [[44, 30], [10, 12], [-26, -6], [-56, -22]];
    const ta = Math.atan2(-18, -34);
    // うしろがわ（上）の は
    osmanthusLeaf(ctx, nodes[0][0], nodes[0][1], ta + 1.95, 46, 17, 1);
    osmanthusLeaf(ctx, nodes[1][0], nodes[1][1], ta + 1.25, 52, 18, 1);
    osmanthusLeaf(ctx, nodes[2][0], nodes[2][1], ta + 1.5, 50, 17.5, 1);
    osmanthusLeaf(ctx, nodes[3][0], nodes[3][1], ta + 0.95, 44, 16, 1);
    // えだ
    stalk(ctx, [[78, 48], [44, 30], [10, 12], [-26, -6], [-56, -22], [-66, -28]], [5.6, 4.8, 4, 3.2, 2.4, 1.8], bark, '#33291e', 0.5, 30);
    // 手前（下）の は
    osmanthusLeaf(ctx, nodes[0][0], nodes[0][1], ta - 1.35, 44, 16.5, -1);
    osmanthusLeaf(ctx, nodes[1][0], nodes[1][1], ta - 1.75, 52, 18, -1);
    osmanthusLeaf(ctx, nodes[2][0], nodes[2][1], ta - 1.2, 50, 17.5, -1);
    osmanthusLeaf(ctx, nodes[3][0], nodes[3][1], ta - 0.9, 46, 16.5, -1);
    osmanthusLeaf(ctx, -66, -28, ta + 0.2, 34, 13, 1);
    // 花の かたまり（ふしごとに。えだの 上下に こんもり）
    const flowers = [];
    const stems = [];
    for (const [nx, ny] of nodes) {
      for (const [dx, dy, n, R] of [[-2, -9, 13, 8.5], [3, 8, 12, 8]]) {
        const cl = flowerCluster(q, nx + dx, ny + dy, n, R, 3.6, 5);
        for (const f of cl) stems.push([[nx, ny], [f[0], f[1]]]);
        flowers.push(...cl);
      }
    }
    lines(ctx, stems, 'rgba(150,140,70,0.8)', 0.5);
    fourLobed(ctx, flowers.filter((f) => f[2] < 4.3), '#ee8e14', '#a85c06', '#fff0b8');
    fourLobed(ctx, flowers.filter((f) => f[2] >= 4.3), '#f8a626', '#b0640a', '#fff0b8');
    // いちばん 手前の 花（4つに わかれた 形が よく 見える 大きさ）
    fourLobed(ctx, [[8, 25, 7.2, 0.5], [-30, 8, 6.8, 0.2], [46, 43, 6.6, 0.9]], '#fbb438', '#b0640a', '#fff3c4', 0.4);
  },
};

// ---------- スギ ----------
// は: はりの ような みじかい はが、えだを ぐるりと かこんで つく（なわの ような ふさ）。先は 内がわへ まがる。
// み: まるくて、うろこの 先に とげ。おばな: えだの 先に だ円の 小さな つぶが かたまる（きいろっぽい ちゃいろ）
// v0.27.2: 前は はを 線で 描き、まんなかに うすい じくの 線が 見えて いて、シダや イチイの ひらたい はに 見えた（開発者の 指摘）。
// スギの はは 太く みじかい かま形の はりで、えだを ぐるりと とりまき、先へ むかって ななめに つき、先が 内へ まがる。
// じくは はに かくれて 見えない。1本ずつ ぬった 形（むこうがわ・手前がわ・まんなかの 3れつ）を 先から つけねへ かさねる
function cedarSpray(q, axis, far, near, top, k = 1) {
  let total = 0;
  for (let i = 1; i < axis.length; i++) total += Math.hypot(axis[i][0] - axis[i - 1][0], axis[i][1] - axis[i - 1][1]);
  const n = Math.max(6, Math.round(total / 3.1)); // はりの 1本 1本が 見える 間かく
  const c = resample(axis, n);
  // はり 1本: つけね b から ang の むきへ 長さ L。先が turn だけ まがる。hw = つけねの はんぶんの 太さ
  const needle = (b, ang, L, turn, hw) => {
    const m = along(b, ang, L * 0.55);
    const tip = along(m, ang + turn, L * 0.5);
    const nx = -Math.sin(ang) * hw;
    const ny = Math.cos(ang) * hw;
    const mx = -Math.sin(ang + turn * 0.5) * hw * 0.78;
    const my = Math.cos(ang + turn * 0.5) * hw * 0.78;
    return [[b[0] + nx, b[1] + ny], [m[0] + mx, m[1] + my], [tip[0], tip[1], 1], [m[0] - mx, m[1] - my], [b[0] - nx, b[1] - ny]];
  };
  // 先から つけねへ（つけねがわの はが、先がわの はの ねもとを かくす）
  for (let i = n - 1; i >= 0; i--) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const ta = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const f = (1 - 0.34 * (i / (n - 1))) * k; // 先ほど はが みじかい
    for (const sg of [-1, 1]) {
      const base = [c[i][0] - Math.sin(ta) * sg * 0.9, c[i][1] + Math.cos(ta) * sg * 0.9];
      const ang = ta + sg * (0.74 + q() * 0.3);
      (sg < 0 ? far : near).push(needle(base, ang, (8.6 + q() * 2.4) * f, -sg * (0.5 + q() * 0.25), 1.4 * f));
    }
    // まんなかの れつ（こちらへ むく は）: 左右へ ふって、まんなかに 1本の すじが できない ように する
    const side = i % 2 ? 1 : -1;
    top.push(needle([c[i][0] - Math.sin(ta) * side * 0.5, c[i][1] + Math.cos(ta) * side * 0.5], ta + side * (0.22 + q() * 0.3), (7 + q() * 2) * f, -side * (0.2 + q() * 0.2), 1.3 * f));
  }
  // 先の とがった め
  const e = c[n - 1];
  const ta = Math.atan2(e[1] - c[n - 2][1], e[0] - c[n - 2][0]);
  for (const g of [-0.34, 0.34, 0]) top.push(needle(e, ta + g, 5.6 * k, -g * 0.6, 0.9 * k));
}

// はりを まっすぐな 辺で まとめて ぬる（はりは 小さいので 曲線に しなくても 見た目は 同じ。500本ちかく あるので 曲線だと おそい）
function flatPolys(ctx, polys, fill, edge, w) {
  ctx.beginPath();
  for (const p of polys) {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
  }
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function cedarCone(ctx, x, y, r, seed) {
  const q = seeded(seed);
  // まわりに つきでる とげ
  const spikes = [];
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + q() * 0.2;
    const l = r * (1.16 + q() * 0.1);
    spikes.push([[x + Math.cos(a - 0.13) * r * 0.9, y + Math.sin(a - 0.13) * r * 0.9], [x + Math.cos(a) * l, y + Math.sin(a) * l, 1], [x + Math.cos(a + 0.13) * r * 0.9, y + Math.sin(a + 0.13) * r * 0.9]]);
  }
  multi(ctx, spikes, '#7a5834', '#3a2614', 0.35);
  disc(ctx, x, y, r, rgrad(ctx, x - r * 0.3, y - r * 0.35, r * 1.5, ['#b8925e', '#8c663a', '#5c3e22']), '#3a2614', 0.5);
  // うろこ（まんなかに 1つ、まわりに 2だん）。うろこごとに 小さな とげ
  const cells = [[0, 0]];
  for (let i = 0; i < 6; i++) cells.push([Math.cos((i / 6) * TAU + 0.3) * 0.5, Math.sin((i / 6) * TAU + 0.3) * 0.5]);
  for (let i = 0; i < 10; i++) cells.push([Math.cos((i / 10) * TAU) * 0.86, Math.sin((i / 10) * TAU) * 0.86]);
  const rims = [];
  const teeth = [];
  const lights = [];
  for (const [u, v] of cells) {
    const cx = x + u * r;
    const cy = y + v * r;
    const d = Math.hypot(u, v);
    const sq = 1 - d * 0.45; // ふちの うろこは つぶれて 見える
    const a = Math.atan2(v, u);
    rims.push(ell(cx, cy, r * 0.25 * sq, r * 0.25, 8, a));
    teeth.push([[cx - 0.9, cy + 0.2], [cx, cy - 1.5 - q() * 0.5, 1], [cx + 0.9, cy + 0.2]]);
    lights.push([[cx - r * 0.12, cy - r * 0.1], [cx + r * 0.08, cy - r * 0.13]]);
  }
  within(ctx, ell(x, y, r, r, 20), () => {
    multi(ctx, rims, 'rgba(120,84,46,0.35)', 'rgba(46,28,12,0.75)', 0.45);
    lines(ctx, lights, 'rgba(232,204,160,0.55)', 0.5);
    multi(ctx, teeth, '#4e3418', '#2e1c0e', 0.25);
  });
}

const cedar = {
  group: 'cypress', level: 2, similar: ['blackPine', 'firTree'],
  box: [-80, -60, 80, 58],
  draw(ctx) {
    const q = seeded(64);
    const far = [];
    const near = [];
    const top = [];
    // えだ（右 → 左）と、たがいちがいに 出る 小えだ
    const main = [[40, 22], [10, 10], [-24, 0], [-56, -6], [-76, -6]];
    const sprays = [
      main,
      [[26, 16], [8, -8], [-8, -30], [-18, -50]],
      [[-2, 6], [-22, -16], [-40, -34], [-54, -44]],
      [[10, 10], [-4, 28], [-22, 42], [-40, 50]],
      [[-28, 0], [-46, 18], [-62, 30], [-74, 36]],
      [[44, 24], [34, 2], [30, -22], [32, -40]],
      [[36, 20], [28, 38], [14, 50], [2, 54]],
    ];
    for (const s of sprays) cedarSpray(q, s, far, near, top, s === main ? 1.08 : 1);
    flatPolys(ctx, far, '#2c6434', '#173c20', 0.3);
    // ふとい えだ（ちゃいろ。右はし）
    stalk(ctx, [[78, 34], [62, 30], [44, 24], [30, 18]], [6, 5.4, 4.6, 3.6], ['#a07a52', '#6a4a30'], '#33210f', 0.5, 14);
    flatPolys(ctx, near, '#37803e', '#17401f', 0.35);
    flatPolys(ctx, top, '#4a9648', '#1f4c26', 0.35);
    // はりの せの あかるい すじ（まるみ）
    lines(ctx, top.map((p) => [[(p[0][0] + p[4][0]) / 2, (p[0][1] + p[4][1]) / 2], [(p[1][0] + p[3][0]) / 2, (p[1][1] + p[3][1]) / 2]]), 'rgba(196,230,166,0.4)', 0.4);
    lines(ctx, near.map((p) => [[(p[0][0] + p[4][0]) / 2, (p[0][1] + p[4][1]) / 2], [(p[1][0] + p[3][0]) / 2, (p[1][1] + p[3][1]) / 2]]), 'rgba(170,214,150,0.3)', 0.35);
    // み（まるく、うろこの 先に とげ）: みじかい えで えだに つく
    for (const [x, y, r, fx, fy, sd] of [[56, 46, 10.5, 50, 28, 1], [70, 12, 9.5, 62, 28, 2], [36, 48, 8.6, 42, 26, 3]]) {
      stroke(ctx, [[fx, fy], [(fx + x) / 2 + 1, (fy + y) / 2], [x, y]], '#6a4a30', 2.2);
      cedarCone(ctx, x, y, r, sd);
    }
    // おばな（小えだの 先に かたまる だ円の つぶ）
    const male = [];
    for (const [tx, ty, ta] of [[-18, -50, -1.9], [-54, -44, -2.5], [32, -40, -1.5]]) {
      for (let i = 0; i < 11; i++) {
        const a = ta + (q() - 0.5) * 2.2;
        const d = 1.5 + q() * 6.5;
        male.push(ell(tx + Math.cos(a) * d, ty + Math.sin(a) * d, 1.9, 3, 8, a + PI / 2));
      }
    }
    multi(ctx, male, '#d2ac44', '#86661c', 0.35);
    lines(ctx, male.map((m) => [m[2], m[6]]), 'rgba(110,80,20,0.5)', 0.3);
  },
};

// ---------- タケノコ（モウソウチク） ----------
// タケノコ: ふとい 円すい。こげちゃいろの かわ（毛が はえ、くろい はんてん）が たがいちがいに かさなり、かわの 先に 小さな みどりの は。
// たけ: みどりの みきに ふしが あり、ふしの 下に 白っぽい わ。ふしから 出る ほそい えだに ささの は
const bambooShoot = {
  group: 'bamboo', level: 1, similar: ['butterburBud', 'corn', 'horsetail', 'asparagusSpear', 'sugarcane'],
  box: [-67, -67, 92, 57],
  draw(ctx) {
    const q = seeded(15);
    const G = 50;
    soilShadow(ctx, -66, 58, G + 3, 3.4);
    // ---- たけ（右）
    const X = 30, W = 15;
    const culm = [[X - W / 2, G + 2], [X - W / 2, -66], [X + W / 2, -66], [X + W / 2, G + 2]].map(([x, y]) => [x, y, 1]);
    // ふしから 出る えだと ささの は（みきの うしろから）
    const lf = { fill: ['#93c66a', '#66a44a', '#46843a'], edge: '#2c5626', veins: 0, pos: 0.3, round: 1.1, veinW: 0.5 };
    const twig = (pts, w) => stalk(ctx, pts, w, ['#8fb85c', '#5e8e3e'], '#35602a', 0.4, 14);
    twig([[X + 4, -10], [48, -24], [62, -40], [70, -52]], [2.2, 1.8, 1.4, 1]);
    twig([[48, -24], [60, -22], [70, -24]], [1.4, 1.2, 0.9]);
    twig([[X + 4, -46], [44, -56], [52, -64]], [1.8, 1.4, 1]);
    twig([[X - 4, -46], [16, -56], [8, -62]], [1.6, 1.3, 0.9]);
    for (const [x, y, a, len, w, fl] of [
      [62, -40, 0.75, 27, 6, 1], [66, -46, 0.2, 25, 5.6, -1], [70, -52, -0.5, 22, 5.2, 1], [69, -51, 1.2, 24, 5.4, -1],
      [70, -24, 0.55, 26, 5.8, 1], [66, -23, 1.25, 24, 5.4, -1], [60, -22, 1.7, 22, 5, 1],
      [52, -64, 0.1, 22, 5.2, 1], [50, -62, 0.9, 24, 5.4, -1],
      [8, -62, PI - 0.35, 22, 5.2, -1], [10, -60, PI - 1.0, 24, 5.4, 1], [12, -58, PI + 0.3, 18, 4.6, 1],
    ]) leaf(ctx, x, y, a, len, w, { ...lf, flip: fl, bend: 0.08 });
    shape(ctx, culm, lgrad(ctx, X - W / 2, 0, X + W / 2, 0, ['#5a9a3e', '#9ccc6c', '#6aa848', '#3c7a2e']), '#2a5a22', 0.55);
    stroke(ctx, [[X - 2.6, -64], [X - 2.6, G]], 'rgba(226,246,196,0.4)', 1.4);
    // ふし（3つ）: こい 線 ＋ その 下の 白っぽい わ ＋ すこし ふくらむ
    for (const ny of [28, -10, -46]) {
      shape(ctx, [[X - W / 2 - 1, ny - 1.6], [X + W / 2 + 1, ny - 1.6], [X + W / 2 + 0.4, ny + 1.4], [X - W / 2 - 0.4, ny + 1.4]], lgrad(ctx, X - W / 2, 0, X + W / 2, 0, ['#4c8a36', '#86b85c', '#356e2a']), '#224a1c', 0.45);
      shape(ctx, [[X - W / 2 + 0.2, ny + 1.6, 1], [X + W / 2 - 0.2, ny + 1.6, 1], [X + W / 2 - 0.2, ny + 5, 1], [X - W / 2 + 0.2, ny + 5, 1]], 'rgba(236,244,226,0.62)');
      stroke(ctx, [[X - W / 2 - 0.6, ny - 0.2], [X + W / 2 + 0.6, ny - 0.2]], 'rgba(26,56,20,0.7)', 0.7);
    }
    // ---- タケノコ（左）
    const bx = -30;
    const hw = (y) => { // 高さ y での はんぶんの はば（下は ふとく、先は とがる）
      const t = Math.min(1, Math.max(0, (G - y) / 94));
      return 24 * (1 - t) ** 0.72 * (0.9 + 0.1 * Math.min(1, t * 8));
    };
    const cxAt = (y) => bx + (Math.max(0, G - y) / 94) ** 1.6 * 7; // 先へ むかって すこし 右へ まがる
    const body = [];
    for (let i = 0; i <= 14; i++) { const y = G + 2 - (i / 14) * 95; body.push(i ? [cxAt(y) - hw(y), y] : [cxAt(y) - hw(y), y, 1]); }
    body.push([cxAt(-44) + 0.5, -44.5, 1]);
    for (let i = 14; i >= 0; i--) { const y = G + 2 - (i / 14) * 95; body.push(i ? [cxAt(y) + hw(y), y] : [cxAt(y) + hw(y), y, 1]); }
    shape(ctx, body, lgrad(ctx, bx - 20, 0, bx + 22, 0, ['#8e6a44', '#a88456', '#6e4e30', '#4e3420']), '#2e1c10', 0.6);
    // かわ（下の かわが 上の かわを つつむ: 上から 先に 描く）
    const sheaths = [];
    const N = 8;
    for (let k = N - 1; k >= 0; k--) {
      const y0 = G + 2 - k * 10.6; // かわの つけね
      const H = 33 - k * 1.7; // かわの 高さ
      const sg = k % 2 ? 1 : -1; // 先が ある がわ
      const yt = y0 - H;
      const apex = [cxAt(yt) + sg * hw(yt) * 0.92, yt];
      const low = [cxAt(y0 - H * 0.42) - sg * hw(y0 - H * 0.42) * 1.05, y0 - H * 0.42];
      const poly = [[cxAt(y0) - sg * 30, y0 + 3], [low[0] - sg * 6, low[1]], low, [(low[0] + apex[0]) / 2 + sg * 2, (low[1] + apex[1]) / 2 - 5], apex, [apex[0] + sg * 8, yt + 4], [cxAt(y0) + sg * 30, y0 + 3]];
      sheaths.push({ poly, apex, sg, k });
    }
    const blades = [];
    within(ctx, body, () => {
      for (const { poly, k } of sheaths) {
        shape(ctx, poly, lgrad(ctx, bx - 20, 0, bx + 22, 0, k % 2 ? ['#96704a', '#b08c5e', '#7a5636', '#553a24'] : ['#8a6642', '#a47e52', '#6c4c2e', '#4a3220']), '#2a180c', 0.7);
      }
      // 毛（たての みじかい 線）と くろい はんてん
      const hair = [];
      const spots = [];
      for (let i = 0; i < 170; i++) {
        const y = G - q() * 90;
        const x = cxAt(y) + (q() * 2 - 1) * hw(y);
        hair.push([[x, y], [x + (q() - 0.5) * 0.8, y - 2 - q() * 2.4]]);
        if (i % 3 === 0) spots.push([x + 1, y - 1, 0.5 + q() * 0.8]);
      }
      lines(ctx, hair, 'rgba(44,26,12,0.5)', 0.35);
      dotsOf(ctx, spots, 'rgba(30,16,8,0.6)');
      // ねもとの あかるい ところ（土の 中に あった ところ）と 赤い ねの つぶ
      shape(ctx, [[bx - 26, G - 5], [bx + 26, G - 5], [bx + 26, G + 6], [bx - 26, G + 6]], 'rgba(236,214,170,0.55)');
      const nubs = [];
      for (let i = 0; i < 9; i++) nubs.push([bx - 17 + i * 4.3 + q(), G - 1.5 + (i % 2) * 1.6, 1.1]);
      dotsOf(ctx, nubs, '#a8485a');
      // ひかり（左がわ）
      stroke(ctx, [[bx - 13, G - 8], [bx - 9, 6], [bx - 1, -28]], 'rgba(255,236,200,0.16)', 4.5);
    });
    // かわの 先の 小さな みどりの は
    for (const { apex, sg, k } of sheaths) {
      const a = -PI / 2 + sg * (0.55 + (k % 3) * 0.1);
      blades.push([apex, a, 12 - k * 0.6]);
    }
    for (const [p, a, len] of blades) leaf(ctx, p[0] - Math.cos(a) * 1.5, p[1] - Math.sin(a) * 1.5, a, len, 4.4, { fill: ['#9ccc6a', '#6aa848'], edge: '#2c5626', veins: 0, pos: 0.35 });
    // 先の は（2〜3まい かさなる）
    leaf(ctx, cxAt(-42), -41, -PI / 2 + 0.25, 13, 4.4, { fill: ['#9ccc6a', '#6aa848'], edge: '#2c5626', veins: 0, pos: 0.35 });
    leaf(ctx, cxAt(-42) - 1, -40, -PI / 2 - 0.35, 11, 4, { fill: ['#9ccc6a', '#6aa848'], edge: '#2c5626', veins: 0, pos: 0.35 });
  },
};

// ---------- カキ ----------
// み: オレンジ色で すこし 四角ばった ひらたい 玉。上に 4まいの へた（がく）が のこる。は: 大きな はばの ひろい だ円で つやが ある
function kakiFruit(ctx, x, y, R, tilt) {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    const c = Math.cos(a), s = Math.sin(a);
    pts.push([x + R * Math.sign(c) * Math.abs(c) ** 0.72, y + R * 0.86 * Math.sign(s) * Math.abs(s) ** 0.72]);
  }
  const body = tiltPts(pts, x, y, 1, tilt);
  shape(ctx, body, rgrad(ctx, x - R * 0.3, y - R * 0.3, R * 1.6, ['#ffca74', '#f8982a', '#e87214', '#c4520a']), '#8e3a06', 0.6);
  within(ctx, body, () => {
    // たての あさい みぞ（へたから 4ほう）と つや
    const T = (p) => tiltPts([p], x, y, 1, tilt)[0];
    for (const dx of [-0.42, 0.4]) stroke(ctx, [T([x + dx * R * 0.3, y - R * 0.8]), T([x + dx * R, y - R * 0.1]), T([x + dx * R * 0.9, y + R * 0.7])], 'rgba(170,70,6,0.22)', 1.6);
    shape(ctx, [T([x - R * 0.62, y - R * 0.3]), T([x - R * 0.36, y - R * 0.58]), T([x - R * 0.08, y - R * 0.56]), T([x - R * 0.3, y - R * 0.34]), T([x - R * 0.52, y - R * 0.04])], 'rgba(255,246,220,0.5)');
    disc(ctx, ...T([x + R * 0.1, y + R * 0.78]), 1, 'rgba(90,40,10,0.6)');
  });
  // へた: 4まいの はばの ひろい 片（ななめ上から 見て つぶれる）。まんなかに みじかい え
  const top = tiltPts([[x, y - R * 0.74]], x, y, 1, tilt)[0];
  petals(ctx, top[0], top[1], 4, R * 0.62, R * 0.66, {
    rot: 0.5, squash: 0.42, tilt, fill: lgrad(ctx, top[0], top[1] - 6, top[0], top[1] + 8, ['#7f8e44', '#a2a65a', '#8a8444']), edge: '#4a4c22', edgeW: 0.5,
    opts: { pos: 0.55, base: 0.6, tip: 1 }, vein: 'rgba(60,62,26,0.5)',
  });
  return top;
}

function kakiLeaf(ctx, x, y, ang, len, w, flip, tone) {
  const fills = [['#6aa848', '#4a8a3a', '#356c30'], ['#e8a03a', '#d8702a', '#b84a22'], ['#a8b04a', '#c88a34', '#a0582a']];
  const edges = ['#234a20', '#7a2e14', '#5e4a1c'];
  return glossLeaf(ctx, x, y, ang, len, w, { fill: fills[tone], edge: edges[tone], vein: tone ? 'rgba(255,226,170,0.55)' : 'rgba(200,230,170,0.55)', veins: 5, veinW: 0.6, pos: 0.5, round: 0.82, edgeW: 0.55 }, flip, 0.3);
}

const persimmon = {
  group: 'persimmon', level: 1, similar: ['mandarin', 'tomato', 'appleTree', 'lemon', 'pomegranate', 'crowGourd', 'loquat'],
  box: [-95, -80, 84, 42],
  draw(ctx) {
    const bark = ['#8a7a6a', '#54463a'];
    // うしろの は
    kakiLeaf(ctx, -22, -30, -2.55, 50, 30, 1, 0);
    kakiLeaf(ctx, 22, -34, -1.25, 48, 29, -1, 2);
    kakiLeaf(ctx, 48, -38, 0.5, 40, 25, 1, 0);
    // えだ（右上 → 左）と、みを つるす みじかい えだ
    stalk(ctx, [[-22, -30], [-25, -20], [-25, -10]], [3.4, 3.2, 3], bark, '#2c2018', 0.5, 8);
    stalk(ctx, [[22, -34], [27, -26], [29, -18]], [3.2, 3, 2.8], bark, '#2c2018', 0.5, 8);
    stalk(ctx, [[78, -50], [48, -38], [22, -34], [-22, -30], [-52, -34], [-72, -42]], [6.4, 5.6, 4.8, 4, 3, 2], bark, '#2c2018', 0.55, 30);
    // 手前の は
    kakiLeaf(ctx, -52, -34, 2.3, 46, 28, -1, 1);
    kakiLeaf(ctx, -70, -41, -2.9, 26, 16, 1, 0);
    // み（2つ。右の みが すこし うしろ）
    const t2 = kakiFruit(ctx, 33, 8, 23, 0.1);
    const t1 = kakiFruit(ctx, -24, 18, 27, -0.08);
    // へたの まんなかの え（えだに つながる）
    stroke(ctx, [[29, -18], [(29 + t2[0]) / 2, (-18 + t2[1]) / 2], t2], '#54463a', 3);
    stroke(ctx, [[-25, -10], [-25, -4], t1], '#54463a', 3.2);
  },
};

// ---------- ヒイラギ ----------
// は: あつくて つやの ある こい みどり。ふちに 2〜5対の 大きな するどい とげ。むかいあって つく。
// 花: 白い 小さな 花（4つに わかれて そりかえる）が はの つけねに かたまる
function hollyLeaf(ctx, x, y, ang, len, w, flip, seed) {
  const q = seeded(seed);
  const h = w / 2;
  const pairs = 3 + (seed % 2);
  const side = (sg) => {
    const out = [];
    for (let k = 0; k < pairs; k++) {
      const t = 0.2 + (k / pairs) * 0.74 + (q() - 0.5) * 0.03;
      const prof = Math.sin(PI * (0.16 + 0.74 * t)) ** 0.6;
      out.push([len * (t - 0.085), sg * h * prof * 0.5]);
      out.push([len * (t + 0.035), sg * h * prof * (0.98 + q() * 0.16), 1]);
      out.push([len * (t + 0.1), sg * h * prof * 0.5]);
    }
    return out;
  };
  const local = [[0, 0, 1], [len * 0.05, -h * 0.22], ...side(-1), [len, 0, 1], ...side(1).reverse(), [len * 0.05, h * 0.22]];
  const P = (pts) => place(pts, x, y, ang, 1, flip);
  const out = P(local);
  const [[ax, ay], [bx, by]] = P([[len * 0.5, -h], [len * 0.5, h]]);
  shape(ctx, out, lgrad(ctx, ax, ay, bx, by, ['#4a8c4c', '#2c6a3a', '#184628']), '#0c2a18', 0.6);
  within(ctx, out, () => {
    // つや（上がわの 半分に 光の 帯）と 脈
    shape(ctx, P([[len * 0.12, -h * 0.1], [len * 0.36, -h * 0.5], [len * 0.66, -h * 0.46], [len * 0.86, -h * 0.14], [len * 0.6, -h * 0.12], [len * 0.34, -h * 0.1]]), 'rgba(226,246,220,0.3)');
    stroke(ctx, P([[0, 0], [len * 0.5, 0], [len * 0.97, 0]]), 'rgba(176,214,150,0.7)', 0.7);
  });
  // とげの 先（うすい きいろの はり）
  const spines = [];
  for (const p of local) if (p[2] && p[0] > 1) spines.push(P([[p[0] - 0.6, p[1] * 0.93], [p[0] + (p[1] === 0 ? 1.6 : 0.5), p[1] * 1.07]]));
  lines(ctx, spines, '#d8d49a', 0.55);
  return { out, at: (t, v) => P([[len * t, v * h]])[0] };
}

const holly = {
  group: 'olive', level: 3, similar: ['osmanthus', 'coffeeTree'],
  box: [-91, -54, 81, 61],
  draw(ctx) {
    const q = seeded(203);
    const bark = ['#a8a08c', '#6a6252'];
    const nodes = [[46, 28], [8, 10], [-30, -8]];
    const ta = Math.atan2(-18, -38);
    // うしろがわ（上）の は
    hollyLeaf(ctx, nodes[0][0], nodes[0][1], ta + 1.9, 44, 25, 1, 11);
    hollyLeaf(ctx, nodes[1][0], nodes[1][1], ta + 1.35, 52, 28, 1, 14);
    hollyLeaf(ctx, nodes[2][0], nodes[2][1], ta + 1.55, 48, 26, 1, 17);
    // えだ
    stalk(ctx, [[78, 44], [46, 28], [8, 10], [-30, -8], [-52, -19]], [5.4, 4.6, 3.8, 3, 2.2], bark, '#34301f', 0.5, 26);
    // 先の は（2まい ＋ 小さな わかい は）
    hollyLeaf(ctx, -52, -19, ta + 0.5, 40, 22, 1, 20);
    hollyLeaf(ctx, -52, -19, ta - 0.55, 38, 21, -1, 23);
    // 手前（下）の は
    hollyLeaf(ctx, nodes[0][0], nodes[0][1], ta - 1.3, 42, 24, -1, 26);
    hollyLeaf(ctx, nodes[1][0], nodes[1][1], ta - 1.7, 50, 27, -1, 29);
    hollyLeaf(ctx, nodes[2][0], nodes[2][1], ta - 1.25, 48, 26, -1, 32);
    // 花の かたまり（ふしごとに）: 白い 4つに わかれた 花。おしべ 2本が つきでる
    const flowers = [];
    const stems = [];
    for (const [nx, ny] of nodes) {
      for (const [dx, dy, n, R] of [[-1, -8, 9, 7], [3, 8, 9, 7]]) {
        const cl = flowerCluster(q, nx + dx, ny + dy, n, R, 3.4, 4.6);
        for (const f of cl) stems.push([[nx, ny], [f[0], f[1]]]);
        flowers.push(...cl);
      }
    }
    flowers.push([12, 24, 6.6, 0.4], [-34, 6, 6.2, 0.1], [44, 12, 6, 0.8]);
    stems.push([[8, 10], [12, 24]], [[-30, -8], [-34, 6]], [[46, 28], [44, 12]]);
    lines(ctx, stems, 'rgba(150,170,110,0.9)', 0.55);
    fourLobed(ctx, flowers, '#fdfdf6', '#9aa088', '#dfe6a0', 0.4);
    const sta = [];
    const anth = [];
    for (const [x, y, r, rot] of flowers) {
      for (const sg of [-1, 1]) {
        const tip = along([x, y], rot + PI / 4 + (sg > 0 ? 0 : PI), r * 0.95);
        sta.push([[x, y], tip]);
        anth.push([tip[0], tip[1], r * 0.14]);
      }
    }
    lines(ctx, sta, 'rgba(150,160,120,0.9)', 0.4);
    dotsOf(ctx, anth, '#e8d46a');
  },
};

export const SPECIES = {
  azalea,
  wisteria,
  osmanthus,
  cedar,
  bambooShoot,
  persimmon,
  holly,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  azalea: [[-30, 30], [-41, -38], [-57, 29]],
  wisteria: [[-34, 14], [-24, -42], [52, -26]],
  osmanthus: [[8, 2], [8, 25], [2, 38]],
  cedar: [[-40, -4], [56, 46], [-18, -50]],
  bambooShoot: [[-28, 8], [30, -10], [66, -34]],
  persimmon: [[-24, 24], [-24, -2], [-66, -16]],
  holly: [[32, 44], [14, -16], [12, 24]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
