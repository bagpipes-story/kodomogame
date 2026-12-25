// catalog/plant4.js — しょくぶつの ずかん画: き（v0.27.0）。部品は plant.js。
// きは 花・は・実の ついた えだ 1本を 描く（木 ぜんたいの すがたは どの 木も にて しまう）。
// 見本: サクラ（ソメイヨシノ）— はが 出る まえの 花の えだ。花は 正面と ななめ・横を まぜて、花びらの 先の われめと 長い えを 見せる

import { PI, shape, stroke, disc, rgrad, lgrad, within, seeded } from '../draw.js';
import { TAU, place, tiltPts, stalk, petals, leaf } from './plant.js';

// たくさんの みじかい 線を 1つの パスで 描く（まつの は・いがの とげ・脈を 1本ずつ stroke すると おそい）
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

// ---------- サクラ（ソメイヨシノ） ----------
// 花 1つ。(x, y) = 中心、r = 花びらの 長さ、rot = むき、squash・tilt = ななめから 見た つぶれ（1 = 正面）
function sakuraFlower(ctx, x, y, r, rot, squash = 1, tilt = 0, seed = 1) {
  const q = seeded(seed);
  petals(ctx, x, y, 5, (i) => r * (0.96 + ((i * 37 + seed) % 5) / 60), r * 0.98, {
    rot, squash, tilt, r0: r * 0.06,
    fill: rgrad(ctx, x, y, r * 1.05, ['#f3a3bd', '#fad3df', '#fdeaf0', '#fef4f7']),
    edge: 'rgba(200,128,152,0.8)', edgeW: 0.4, opts: { pos: 0.6, notch: 0.15, base: 0.22 }, vein: 'rgba(236,160,186,0.5)',
  });
  // まんなか: こい ピンク ＋ おしべ（先に きいろい つぶ）
  const T = (p) => tiltPts([p], x, y, squash, tilt)[0];
  disc(ctx, x, y, r * 0.13, '#d8668c');
  const tips = [];
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + q() * 0.3;
    const l = r * (0.26 + q() * 0.2);
    const p = T([x + Math.cos(a) * l, y + Math.sin(a) * l]);
    ctx.moveTo(x, y);
    ctx.lineTo(p[0], p[1]);
    tips.push(p);
  }
  ctx.strokeStyle = 'rgba(214,96,134,0.85)';
  ctx.lineWidth = 0.32;
  ctx.stroke();
  for (const p of tips) disc(ctx, p[0], p[1], 0.62, '#f0bf2a');
}

// がく（花の うしろの 赤茶色の つつ）と え。from = えの つけね、to = 花の 中心。花より 先に 描く
function sakuraStem(ctx, from, to, r, showCalyx) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const end = showCalyx ? [to[0] - ux * r * 0.42, to[1] - uy * r * 0.42] : to;
  const mid = [(from[0] + end[0]) / 2 + uy * len * 0.08, (from[1] + end[1]) / 2 - ux * len * 0.08];
  stroke(ctx, [from, mid, end], '#7f8a3c', 0.9);
  stroke(ctx, [from, mid, end], 'rgba(150,70,70,0.45)', 0.9);
  if (showCalyx) {
    // がくの つつ（つぼ形）と 先の 小さな 片
    const ang = Math.atan2(uy, ux);
    shape(ctx, place([[0, -1.1], [r * 0.2, -1.7], [r * 0.4, -1.5], [r * 0.5, -2.6, 1], [r * 0.5, 2.6, 1], [r * 0.4, 1.5], [r * 0.2, 1.7], [0, 1.1]], end[0], end[1], ang), '#a8505c', '#6e2c38', 0.35);
  }
}

const cherry = {
  group: 'rose', level: 1, similar: ['ume', 'peachTree'],
  box: [-78, -56, 78, 52],
  draw(ctx) {
    const rnd = seeded(41);
    // えだ（右下 → 左上）。こい ちゃいろで、よこむきの すじ（皮目）が ある
    const bark = ['#7a5546', '#4c3128'];
    const twig = stalk(ctx, [[-20, -4], [-34, -22], [-40, -40], [-42, -50]], [3.4, 2.8, 2, 1.2], bark, '#2e1c16', 0.45, 20);
    const B = stalk(ctx, [[76, 44], [44, 26], [8, 10], [-26, -6], [-56, -22], [-74, -28]], [10, 8.6, 7, 5.4, 3.6, 2.2], bark, '#2e1c16', 0.5, 44);
    for (let i = 3; i < 41; i += 1 + Math.floor(rnd() * 2)) {
      const u = B.up[i], d = B.down[i];
      const a = 0.18 + rnd() * 0.25, b = a + 0.25 + rnd() * 0.3;
      stroke(ctx, [[u[0] + (d[0] - u[0]) * a, u[1] + (d[1] - u[1]) * a], [u[0] + (d[0] - u[0]) * b, u[1] + (d[1] - u[1]) * b]], 'rgba(206,170,150,0.62)', 0.7);
    }
    void twig;
    // 花の ふさ: [えの つけね, [花の 中心 x, y, 大きさ, むき, つぶれ, かたむき, がくを 見せる]...]
    const clusters = [
      [[-58, -23], [[-64, -42, 12, 0.3, 1, 0, 0], [-72, -12, 11, 2.2, 0.5, -1.0, 1], [-48, -8, 10.5, 1.2, 0.55, 0.5, 1]]],
      [[-40, -44], [[-22, -46, 11.5, 0.9, 1, 0, 0], [-52, -48, 10, 3.6, 0.6, -0.5, 1]]],
      [[-18, -3], [[-8, -24, 13, -0.4, 1, 0, 0], [-30, 14, 12, 1.9, 0.5, 0.15, 1], [6, -6, 11, 0.5, 0.75, 0.6, 0]]],
      [[24, 17], [[16, -8, 12.5, 0.2, 1, 0, 0], [38, -2, 12, 1.4, 0.85, 0.3, 0], [8, 32, 12, 2.6, 0.52, -0.2, 1], [34, 40, 11, 0.7, 0.5, 0.35, 1]]],
      [[54, 31], [[58, 10, 12, 1.0, 1, 0, 0], [70, 22, 9.5, 0.1, 0.6, 1.2, 1]]],
    ];
    // え・がくを 先に（花の うしろ）
    for (const [from, fl] of clusters) for (const [x, y, r, , , , cal] of fl) sakuraStem(ctx, from, [x, y], r, !!cal);
    // 花（ななめ・横むきを 先に、正面を あとに）
    let k = 0;
    for (const pass of [0, 1]) {
      for (const [, fl] of clusters) {
        for (const [x, y, r, rot, sq, tilt] of fl) {
          k++;
          if ((sq < 1 ? 0 : 1) === pass) sakuraFlower(ctx, x, y, r, rot, sq, tilt, 50 + k);
        }
      }
    }
    // つぼみ（えだの 先。こい ピンク）
    for (const [x, y, a] of [[-76, -36, -2.2], [-70, -40, -1.7], [-44, -54, -1.5]]) {
      stroke(ctx, [[x - Math.cos(a) * 6, y - Math.sin(a) * 6], [x, y]], '#8a7a3c', 0.8);
      shape(ctx, place([[0, -1.2], [2.4, -2.4], [5.6, -1.8], [7, 0], [5.6, 1.8], [2.4, 2.4], [0, 1.2]], x, y, a), '#f08fb0', '#b85a7c', 0.35);
      shape(ctx, place([[0, -1.3], [1.8, -1.9], [3, -1.2, 1], [3, 1.2, 1], [1.8, 1.9], [0, 1.3]], x, y, a), '#a8505c', '#6e2c38', 0.3);
    }
    void PI;
  },
};


// ---------- ウメ ----------
// サクラとの ちがい: 花びらが まるい（先が われない）・えが なく えだに じかに つく・花が まばら・おしべが 長い・
// えだは かくかく まがり、わかい えだは みどりで まっすぐ 上へ のびる
function umeFlower(ctx, x, y, r, rot, squash = 1, tilt = 0, seed = 1) {
  const q = seeded(seed);
  petals(ctx, x, y, 5, r, r * 1.14, {
    rot, squash, tilt, r0: r * 0.03,
    fill: rgrad(ctx, x, y, r * 1.05, ['#f4a9bd', '#fad4dd', '#fdeef1', '#fffafb']),
    edge: 'rgba(192,124,144,0.9)', edgeW: 0.5, opts: { pos: 0.58, base: 0.36 },
  });
  const T = (p) => tiltPts([p], x, y, squash, tilt)[0];
  disc(ctx, x, y, r * 0.12, '#c9cf6a');
  // おしべ: 長い（花びらの 半分より 先まで）。先に きいろい つぶ
  const segs = [];
  const tips = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU + q() * 0.25;
    const l = r * (0.42 + q() * 0.34);
    const p = T([x + Math.cos(a) * l, y + Math.sin(a) * l]);
    segs.push([[x, y], p]);
    tips.push(p);
  }
  lines(ctx, segs, 'rgba(190,112,116,0.85)', 0.34);
  for (const p of tips) disc(ctx, p[0], p[1], 0.7, '#eebc28');
}
// がく（赤茶色。えだの がわに のぞく）。dir = えだの ある むき
function umeCalyx(ctx, x, y, r, dir) {
  const cx = x + Math.cos(dir) * r * 0.42;
  const cy = y + Math.sin(dir) * r * 0.42;
  for (const d of [-0.9, 0, 0.9]) disc(ctx, cx + Math.cos(dir + d) * r * 0.12, cy + Math.sin(dir + d) * r * 0.12, r * 0.3, '#9c4a4c', '#5e2428', 0.35);
}
// つぼみ（まるい たま。下に 赤茶色の がく）。dir = つぼみの むき（えだから はなれる むき）
function umeBud(ctx, x, y, r, dir) {
  disc(ctx, x - Math.cos(dir) * r * 0.5, y - Math.sin(dir) * r * 0.5, r * 0.82, '#9c4a4c', '#5e2428', 0.35);
  disc(ctx, x + Math.cos(dir) * r * 0.25, y + Math.sin(dir) * r * 0.25, r, rgrad(ctx, x - r * 0.3, y - r * 0.3, r * 1.6, ['#fff3f5', '#f7c3d0', '#ec9db4']), 'rgba(184,110,134,0.9)', 0.4);
}

const ume = {
  group: 'rose', level: 3, similar: ['cherry', 'peachTree'],
  box: [-78, -60, 78, 52],
  draw(ctx) {
    const rnd = seeded(77);
    const bark = ['#6a5a52', '#3c2e2a'];
    const green = ['#8fae5a', '#5f8040'];
    // わかい えだ（みどり。まっすぐ 上へ）
    stalk(ctx, [[-6, 8], [-9, -20], [-13, -56]], [3.2, 2.6, 1.3], green, '#3d5a2a', 0.45, 16);
    stalk(ctx, [[37, 31], [41, 0], [47, -40]], [3.4, 2.7, 1.3], green, '#3d5a2a', 0.45, 16);
    stalk(ctx, [[-43, -1], [-48, -22], [-52, -42]], [2.8, 2.2, 1.2], green, '#3d5a2a', 0.45, 14);
    // ふるい えだ（かくかく まがる。ふしで むきを かえる）: 太い ほうから 4つの まっすぐな ぶぶんを つなぐ
    const segs = [
      [[78, 42], [56, 37], [36, 30]], [10, 9.2, 8.4],
      [[38, 31], [16, 16], [-6, 7]], [8.4, 7.6, 6.8],
      [[-4, 8], [-24, 2], [-44, -2]], [6.8, 6, 5.2],
      [[-42, -1], [-58, -12], [-74, -24]], [5.2, 4, 2.4],
    ];
    for (let i = 0; i < segs.length; i += 2) {
      const S = stalk(ctx, segs[i], segs[i + 1], bark, '#241815', 0.5, 14);
      // かわの ひびと こけの ような うすい まだら
      for (let k = 2; k < 12; k += 2 + Math.floor(rnd() * 2)) {
        const u = S.up[k], d = S.down[k];
        const a = 0.2 + rnd() * 0.3;
        stroke(ctx, [[u[0] + (d[0] - u[0]) * a, u[1] + (d[1] - u[1]) * a], [u[0] + (d[0] - u[0]) * (a + 0.3) + 2, u[1] + (d[1] - u[1]) * (a + 0.3) + 0.6]], 'rgba(20,12,10,0.5)', 0.5);
      }
    }
    // 花: [x, y, 大きさ, むき, つぶれ, かたむき, えだの ある むき（がくを 見せる とき）]
    const flowers = [
      [-64, -8, 11, 2.2, 0.6, -0.5, 0.9],
      [-22, -9, 12, 0.6, 0.62, 0.35, 1.6],
      [57, 26, 10.5, 0.2, 0.6, -0.35, 1.4],
      [34, 8, 11, 1.2, 0.7, -1.0, 0.2],
      [-50, -27, 11.5, 0.5, 1, 0, null],
      [-11, -34, 13.5, -0.3, 1, 0, null],
      [43, -16, 13, 0.9, 1, 0, null],
      [12, 22, 12.5, 0.1, 1, 0, null],
    ];
    for (const [x, y, r, , , , dir] of flowers) if (dir !== null) umeCalyx(ctx, x, y, r, dir);
    flowers.forEach(([x, y, r, rot, sq, tilt], i) => umeFlower(ctx, x, y, r, rot, sq, tilt, 300 + i));
    // つぼみ（まるい）
    for (const [x, y, r, dir] of [[-14, -58, 3.4, -1.6], [-7, -14, 3.8, -0.2], [48, -42, 3.4, -1.5], [44, -33, 3.2, -0.1], [-54, -43, 3.2, -1.7], [-76, -27, 3.6, -2.4], [-34, -5, 3.6, -1.5], [24, 16, 3.8, -0.9], [70, 34, 3.6, -1.2]]) umeBud(ctx, x, y, r, dir);
  },
};

// ---------- ヤブツバキ ----------
// あつくて つやの ある こい みどりの は（ふちに こまかい ぎざぎざ）。赤い 花びらが カップの 形に かさなり、
// まんなかに 白い おしべが つつの ように まとまって、先に きいろい つぶ
function camelliaLeaf(ctx, x, y, ang, len, w, flip = 1) {
  const L = leaf(ctx, x, y, ang, len, w, {
    fill: ['#4a8a44', '#2f6a34', '#1f4c28'], edge: '#12331a', vein: 'rgba(150,196,130,0.5)', veins: 6, veinW: 0.6,
    teeth: 16, depth: 0.05, pos: 0.48, round: 0.9, flip, edgeW: 0.55,
  });
  // つや（まんなかの 脈の 片がわに 白っぽい 光の 帯）
  within(ctx, L.out, () => {
    shape(ctx, [L.at(0.14, -0.2), L.at(0.4, -0.72), L.at(0.7, -0.6), L.at(0.86, -0.25), L.at(0.6, -0.22), L.at(0.34, -0.18)], 'rgba(226,246,214,0.34)');
    stroke(ctx, [L.at(0.3, 0.55), L.at(0.55, 0.62), L.at(0.78, 0.45)], 'rgba(226,246,214,0.16)', 1.6);
  });
  return L;
}

const camellia = {
  group: 'camellia', level: 3, similar: ['hydrangea', 'ume', 'hibiscus'],
  box: [-74, -62, 78, 58],
  draw(ctx) {
    const q = seeded(33);
    const bark = ['#9a8872', '#65564a'];
    const cx = -18, cy = -8, R = 30;
    // 花の うしろの は
    camelliaLeaf(ctx, -4, 2, 3.5, 66, 27, -1);
    camelliaLeaf(ctx, -6, 0, -1.2, 58, 25);
    // えだ
    stalk(ctx, [[24, 22], [34, 4], [45, -22]], [3.6, 3, 2.2], bark, '#3a2e26', 0.45, 14);
    stalk(ctx, [[76, 54], [50, 36], [24, 22], [-4, 4]], [6.2, 5.4, 4.6, 3.6], bark, '#3a2e26', 0.5, 20);
    // 手前の は
    camelliaLeaf(ctx, 2, 10, 2.5, 50, 23, -1);
    camelliaLeaf(ctx, 8, 13, 1.55, 46, 22);
    camelliaLeaf(ctx, 44, 32, -0.12, 36, 18, -1);
    camelliaLeaf(ctx, 33, 6, -0.3, 44, 21);
    camelliaLeaf(ctx, 40, -10, -2.25, 38, 19, -1);
    // つぼみ（えだの 先。みどりの うろこの あいだから 赤が のぞく）
    shape(ctx, place([[0, -3], [5, -5.6], [12, -5], [18, 0, 1], [12, 5], [5, 5.6], [0, 3]], 45, -23, -1.2), lgrad(ctx, 40, -30, 56, -34, ['#8aa656', '#5e7e3e']), '#33491f', 0.45);
    shape(ctx, place([[9, -4.2], [13, -3.6], [18, 0, 1], [13, 3.6], [9, 4.2], [11, 0]], 45, -23, -1.2), '#d42a3c', '#7a0e20', 0.4);
    stroke(ctx, place([[3, -4.6], [6, 0], [3, 4.6]], 45, -23, -1.2), 'rgba(40,60,26,0.6)', 0.4);
    // 花びら（6まいが かさなる）
    petals(ctx, cx, cy, 6, (i) => R * (0.95 + ((i * 5) % 4) / 40), R * 1.06, {
      rot: 0.35, squash: 0.94, tilt: -0.2, r0: 0,
      fill: rgrad(ctx, cx, cy, R * 1.05, ['#8e1022', '#b81a2e', '#d62a3e', '#e8404e']),
      edge: '#6e0c1c', edgeW: 0.6, opts: { pos: 0.66, base: 0.5, notch: 0.07 }, vein: 'rgba(110,8,28,0.28)',
    });
    // 花びらの あかるい ふち（まるみ）
    for (let i = 0; i < 6; i++) {
      const a = 0.35 + (i / 6) * TAU - 0.2;
      stroke(ctx, [0.5, 0.2, -0.1].map((d) => [cx + Math.cos(a + d) * R * 0.78, cy + Math.sin(a + d) * R * 0.78 * 0.94]), 'rgba(255,170,170,0.28)', 2.2);
    }
    // おしべの つつ: 白い 糸が つつに まとまり、先に きいろい やく
    disc(ctx, cx + 0.6, cy + 1.6, 12.2, 'rgba(90,8,20,0.45)');
    const tube = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      tube.push([cx + Math.cos(a) * 10.4, cy + 0.6 + Math.sin(a) * 9.6]);
    }
    shape(ctx, tube, rgrad(ctx, cx - 2, cy - 2, 12, ['#fffdf2', '#f6eed2', '#dccf9e']), '#a8986a', 0.45);
    const fil = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU + 0.1;
      fil.push([[cx + Math.cos(a) * 3, cy + 0.6 + Math.sin(a) * 2.8], [cx + Math.cos(a) * 9.6, cy + 0.6 + Math.sin(a) * 8.8]]);
    }
    lines(ctx, fil, 'rgba(170,150,96,0.55)', 0.4);
    for (let i = 0; i < 40; i++) {
      const ring = i < 22 ? 1 : i < 34 ? 0.62 : 0.26;
      const n = i < 22 ? 22 : i < 34 ? 12 : 6;
      const a = (i / n) * TAU + ring * 2 + (q() - 0.5) * 0.12;
      disc(ctx, cx - 0.4 + Math.cos(a) * 8.4 * ring, cy - 0.2 + Math.sin(a) * 7.6 * ring, 1.35, '#f2c624', '#b88a14', 0.3);
    }
  },
};

// ---------- イチョウ ----------
// は: おうぎの 形。つけねは くさび形で、外の ふちは なみうち、まんなかに きれこみ。脈は つけねから おうぎの ように ひろがる。
// (x, y) = えの つけね、ang = むき、sl = えの 長さ、R = はの 長さ、spread = おうぎの ひらき（ラジアン）
function ginkgoLeaf(ctx, x, y, ang, sl, R, spread, seed) {
  const q = seeded(seed);
  const ax = x + Math.cos(ang) * sl;
  const ay = y + Math.sin(ang) * sl;
  const bendX = -Math.sin(ang) * sl * 0.12 * (q() - 0.5) * 2;
  const bendY = Math.cos(ang) * sl * 0.12 * (q() - 0.5) * 2;
  stroke(ctx, [[x, y], [(x + ax) / 2 + bendX, (y + ay) / 2 + bendY], [ax, ay]], '#8a7a1e', 1.5);
  stroke(ctx, [[x, y], [(x + ax) / 2 + bendX, (y + ay) / 2 + bendY], [ax, ay]], '#d8c04a', 0.9);
  const notch = 0.2 + q() * 0.16;
  const rAt = (f) => R * (0.9 + 0.1 * Math.cos(f * PI * 0.5) + 0.035 * Math.sin(f * 9 + seed) + (q() - 0.5) * 0.03);
  const local = [[0, 0, 1]];
  const N = 9;
  for (let i = -N; i <= N; i++) {
    const f = i / N; // -1〜1
    const th = (f * spread) / 2;
    if (i === 0) {
      local.push([Math.cos(-0.035) * R * 0.99, Math.sin(-0.035) * R * 0.99, 1]);
      local.push([R * (1 - notch), 0, 1]);
      local.push([Math.cos(0.035) * R * 0.99, Math.sin(0.035) * R * 0.99, 1]);
    } else {
      const r = rAt(f);
      local.push(Math.abs(i) === N ? [Math.cos(th) * r, Math.sin(th) * r, 1] : [Math.cos(th) * r, Math.sin(th) * r]);
    }
  }
  const out = place(local, ax, ay, ang);
  shape(ctx, out, rgrad(ctx, ax, ay, R * 1.05, ['#e2b82e', '#f0cd40', '#f7dc58', '#f3d248']), '#9a7810', 0.5);
  const veins = [];
  for (let i = -10; i <= 10; i++) {
    const th = (i / 10.4) * (spread / 2);
    const r1 = R * (i === 0 ? 1 - notch - 0.03 : 0.86 + 0.06 * Math.cos((i / 10) * PI * 0.5));
    veins.push(place([[2.5, 0], [r1 * Math.cos(th), r1 * Math.sin(th)]], ax, ay, ang));
  }
  lines(ctx, veins, 'rgba(160,116,16,0.5)', 0.32);
  return [ax + Math.cos(ang) * R * 0.6, ay + Math.sin(ang) * R * 0.6];
}

const ginkgo = {
  group: 'ginkgo', level: 1, similar: ['maple'],
  box: [-87, -62, 84, 65],
  draw(ctx) {
    const bark = ['#a39482', '#6c5c50'];
    // むこうがわの は（えだの うしろ）
    ginkgoLeaf(ctx, -35, -10, -2.6, 14, 29, 2.1, 11);
    ginkgoLeaf(ctx, -35, -10, -0.95, 16, 29, 2.0, 12);
    ginkgoLeaf(ctx, 39, 27, -2.2, 15, 28, 2.1, 13);
    ginkgoLeaf(ctx, 39, 27, -0.6, 14, 27, 2.0, 14);
    ginkgoLeaf(ctx, 3, 10, 2.85, 15, 28, 2.1, 15);
    // えだ と みじかい えだ（短枝。はが たばに なって つく こぶ）
    const B = stalk(ctx, [[80, 50], [40, 29], [3, 9], [-33, -9], [-50, -18]], [8, 6.6, 5.4, 4.2, 3], bark, '#3e3028', 0.5, 30);
    for (let i = 4; i < 28; i += 5) stroke(ctx, [B.up[i], [(B.up[i][0] + B.down[i][0]) / 2 + 1.5, (B.up[i][1] + B.down[i][1]) / 2]], 'rgba(50,36,28,0.4)', 0.45);
    for (const [x, y, a] of [[-35, -11, -1.8], [39, 26, -1.45], [3, 11, 1.5]]) {
      shape(ctx, place([[-2, -3], [2.4, -3.2], [5, -2.2], [5.8, 0], [5, 2.2], [2.4, 3.2], [-2, 3]], x, y, a), lgrad(ctx, x - 3, y - 3, x + 3, y + 3, bark), '#3e3028', 0.45);
      lines(ctx, [1.2, 3.2].map((u) => place([[u, -2.8], [u + 0.5, 0], [u, 2.8]], x, y, a)), 'rgba(50,36,28,0.5)', 0.4);
    }
    // 手前の は
    ginkgoLeaf(ctx, -36, -13, -1.8, 17, 32, 2.2, 21);
    ginkgoLeaf(ctx, 38, 24, -1.42, 17, 31, 2.2, 22);
    ginkgoLeaf(ctx, 2, 13, 1.72, 14, 28, 2.0, 23);
    ginkgoLeaf(ctx, 2, 13, 2.35, 12, 23, 1.9, 26);
    ginkgoLeaf(ctx, -51, -19, 3.0, 10, 25, 2.1, 24);
    ginkgoLeaf(ctx, -51, -19, -2.35, 11, 24, 2.0, 25);
    // ぎんなん（長い えの 先の まるい み。きいろ〜だいだい色で、白い こなを ふく）
    for (const [x, y, r] of [[31, 48, 8.6], [17, 56, 7.8]]) {
      stroke(ctx, [[5, 13], [(5 + x) / 2 + 4, (13 + y) / 2 - 2], [x, y - r + 1]], '#7a6a1e', 1.5);
      stroke(ctx, [[5, 13], [(5 + x) / 2 + 4, (13 + y) / 2 - 2], [x, y - r + 1]], '#c4b040', 0.9);
      disc(ctx, x, y, r, rgrad(ctx, x - r * 0.35, y - r * 0.4, r * 1.5, ['#fbe0a0', '#eeae4c', '#d48428']), '#8e5a16', 0.55);
      disc(ctx, x - r * 0.3, y - r * 0.32, r * 0.42, 'rgba(255,255,255,0.3)');
      disc(ctx, x + r * 0.1, y + r * 0.86, 0.75, '#7a4e14');
    }
  },
};

// ---------- イロハモミジ ----------
// は: てのひらの 形に 5〜7つに ふかく さけ、さけた 先は ほそく とがる。ふちに こまかい するどい ぎざぎざ。
// (x, y) = えの つけね、ang = むき、sl = えの 長さ、R = まんなかの さけた 片の 長さ
function mapleLeaf(ctx, x, y, ang, sl, R, tone, seed) {
  const q = seeded(seed);
  const bx = x + Math.cos(ang) * sl;
  const by = y + Math.sin(ang) * sl;
  stroke(ctx, [[x, y], [(x + bx) / 2 - Math.sin(ang) * sl * 0.1, (y + by) / 2 + Math.cos(ang) * sl * 0.1], [bx, by]], '#a8302a', 0.9);
  const lobes = [[-1.95, 0.4], [-1.26, 0.74], [-0.62, 0.93], [0, 1], [0.62, 0.93], [1.26, 0.74], [1.95, 0.4]].map(([a, l]) => [a + (q() - 0.5) * 0.08, l * (0.94 + q() * 0.1)]);
  const local = [[0, 0, 1]];
  const hwAt = (s, H) => H * (s < 0.42 ? 0.5 + 0.5 * (s / 0.42) : ((1 - s) / 0.58) ** 0.85);
  lobes.forEach(([a, l], k) => {
    const len = R * l;
    const H = len * 0.19;
    const ca = Math.cos(a), sa = Math.sin(a);
    const P = (s, v) => [ca * len * s - sa * v, sa * len * s + ca * v];
    // 左の ふち（つけね → 先）: ぎざぎざは 先を むく
    for (let s = 0.36; s < 0.9; s += 0.085) {
      local.push([...P(s, -hwAt(s, H) * 0.78), 1]);
      local.push([...P(s + 0.055, -hwAt(s + 0.055, H)), 1]);
    }
    local.push([...P(1, 0), 1]);
    for (let s = 0.87; s > 0.36; s -= 0.085) {
      local.push([...P(s + 0.055, hwAt(s + 0.055, H)), 1]);
      local.push([...P(s, hwAt(s, H) * 0.78), 1]);
    }
    // つぎの 片との あいだの ふかい きれこみ
    if (k < lobes.length - 1) {
      const m = (a + lobes[k + 1][0]) / 2;
      const rs = R * 0.27 * Math.min(l, lobes[k + 1][1]) ** 0.5;
      local.push([Math.cos(m) * rs, Math.sin(m) * rs, 1]);
    }
  });
  const out = place(local, bx, by, ang);
  shape(ctx, out, rgrad(ctx, bx, by, R, tone), 'rgba(112,18,16,0.85)', 0.45);
  lines(ctx, lobes.map(([a, l]) => place([[0, 0], [Math.cos(a) * R * l * 0.9, Math.sin(a) * R * l * 0.9]], bx, by, ang)), 'rgba(255,220,176,0.6)', 0.5);
  return [bx + Math.cos(ang) * R * 0.5, by + Math.sin(ang) * R * 0.5];
}
// たね（プロペラ）: 2つの たねが つながり、はねが ほぼ 一直線に ひらく。(x, y) = つなぎめ、ang = はねの ひらく じく
function mapleSeed(ctx, x, y, ang, L) {
  for (const sg of [1, -1]) {
    const rot = ang + sg * 0.2;
    // はね: たねの ところは ほそく、先は まるく ひろい。上の ふち（前の ふち）が あつい
    const wing = [[0.1, -0.08], [0.3, -0.17], [0.6, -0.24], [0.88, -0.2], [1, -0.03], [0.9, 0.13], [0.62, 0.12], [0.32, 0.07], [0.12, 0.09]].map(([u, v]) => [sg * u * L, v * L]);
    const pts = place(wing, x, y, rot);
    shape(ctx, pts, lgrad(ctx, pts[0][0], pts[0][1], pts[4][0], pts[4][1], ['#d8664a', '#ee9c72', '#f4c4a0']), '#8a2e24', 0.4);
    lines(ctx, [0.36, 0.48, 0.6, 0.72, 0.84].map((u) => place([[sg * u * L, -0.2 * L], [sg * (u + 0.07) * L, -0.04 * L], [sg * (u + 0.1) * L, 0.1 * L]], x, y, rot)), 'rgba(138,46,36,0.4)', 0.3);
    stroke(ctx, place([[sg * 0.1 * L, -0.08 * L], [sg * 0.3 * L, -0.17 * L], [sg * 0.6 * L, -0.24 * L], [sg * 0.88 * L, -0.2 * L]], x, y, rot), '#a23a2a', 0.8);
    const [nx, ny] = place([[sg * 0.1 * L, 0.01 * L]], x, y, rot)[0];
    disc(ctx, nx, ny, L * 0.115, rgrad(ctx, nx - 1, ny - 1, L * 0.26, ['#dca060', '#a8562e']), '#6e2a1c', 0.4);
  }
}

const maple = {
  group: 'maple', level: 1, similar: ['ginkgo', 'fatsia'],
  box: [-80, -64, 76, 62],
  draw(ctx) {
    const red = ['#ee7a36', '#de3a22', '#c0201c', '#a81a1c'];
    const orange = ['#f6c04a', '#f08a2c', '#de4a20', '#c8301c'];
    const dir = Math.atan2(-22, -36); // えだの むき（左上へ）
    // むこうがわ（えだの 上がわ）の は
    mapleLeaf(ctx, 34, 21, dir + 1.25, 13, 28, orange, 1);
    mapleLeaf(ctx, -2, -1, dir + 1.1, 14, 30, red, 2);
    mapleLeaf(ctx, -36, -22, dir + 1.2, 12, 26, red, 3);
    // えだ（ほそく 赤みの ある ちゃいろ）
    stalk(ctx, [[76, 46], [36, 22], [0, 0], [-34, -20], [-52, -31]], [4, 3.2, 2.6, 2, 1.3], ['#9a5642', '#5e2e26'], '#3a1a14', 0.45, 26);
    for (const [x, y] of [[34, 21], [-2, -1], [-36, -22]]) disc(ctx, x, y, 2.3, '#7a3e30', '#3a1a14', 0.4);
    // たね（プロペラ）: ふしから ほそい えで ぶらさがる
    stroke(ctx, [[54, 33], [53, 40], [50, 46]], '#a8402e', 0.8);
    mapleSeed(ctx, 50, 47.5, 0.1, 24);
    // 手前（えだの 下がわ）と 先の は
    mapleLeaf(ctx, 34, 21, dir - 1.15, 14, 29, red, 4);
    mapleLeaf(ctx, -2, -1, dir - 1.2, 13, 27, orange, 5);
    mapleLeaf(ctx, -36, -22, dir - 1.1, 13, 27, red, 6);
    mapleLeaf(ctx, -52, -31, dir - 0.5, 7, 22, orange, 7);
    mapleLeaf(ctx, -52, -31, dir + 0.55, 7, 23, red, 8);
  },
};

// ---------- クロマツ ----------
// は: はりの 形で、2ほんずつ ねもとの みじかい さや（茶色）から 出る。こい みどりで かたく 長い。
// まつぼっくり: かさ（うろこ）が ひらいた 木の ような み。えだは くろっぽく、かめの こうらの ように ひびわれる
function pineCone(ctx, x, y, ang, L, W) {
  const P = (u, v) => place([[u, v]], x, y, ang)[0];
  const hw = (s) => (W / 2) * Math.sin(PI * Math.min(1, Math.max(0, s)) ** 0.7) ** 0.55;
  // しん（かさの すきまに 見える くらい ところ）
  const core = [];
  for (let i = 0; i <= 10; i++) core.push(P(L * (0.02 + 0.9 * (i / 10)), -hw(0.02 + 0.9 * (i / 10)) * 0.86));
  for (let i = 10; i >= 0; i--) core.push(P(L * (0.02 + 0.9 * (i / 10)), hw(0.02 + 0.9 * (i / 10)) * 0.86));
  shape(ctx, core, '#3a2416', '#2a180e', 0.4);
  // かさ（うろこ）: ひしがたの あつい いた。つけねから 先へ、だんごとに たがいちがい。外がわの かさは 外へ ひらく
  const rows = 7;
  for (let r = 0; r < rows; r++) {
    const s = 0.1 + (r / (rows - 1)) * 0.78;
    const h = hw(s);
    const m = Math.max(1, Math.round((h * 2) / 7.4) + (r % 2));
    for (let j = 0; j < m; j++) {
      const f = m === 1 ? 0 : (j / (m - 1)) * 2 - 1; // -1〜1（よこの 位置）
      const u = L * s + (1 - Math.abs(f)) * 1.6;
      const v = f * h;
      const a = 4.6; // じくの むきの 半分の 長さ
      const b = 4.4 - Math.abs(f) * 0.9; // よこの 半分の はば
      const lean = f * 2.6; // 外の かさは 外へ
      const top = P(u - a * 0.8, v - lean * 0.4);
      const left = P(u, v - b + lean * 0.3);
      const tip = P(u + a, v + lean);
      const right = P(u, v + b + lean * 0.3);
      shape(ctx, [top, left, [...tip, 1], right], lgrad(ctx, top[0], top[1], tip[0], tip[1], ['#6e4828', '#9a6e40', '#bb9060']), '#2e1c0e', 0.5);
      // かさの 先の あつい ところ（よこの うね と まんなかの へそ）
      const c = P(u + a * 0.42, v + lean * 0.75);
      stroke(ctx, [P(u + a * 0.3, v - b * 0.62 + lean * 0.5), c, P(u + a * 0.3, v + b * 0.62 + lean * 0.5)], 'rgba(226,194,146,0.7)', 0.7);
      disc(ctx, c[0], c[1], 0.7, 'rgba(70,42,20,0.75)');
    }
  }
}

const blackPine = {
  group: 'pine', level: 2, similar: ['chestnut', 'firTree'],
  box: [-81, -54, 87, 65],
  draw(ctx) {
    const rnd = seeded(58);
    // はの たば: [つけね x, y, むき, 長さ]。えだの 先の まわりに ブラシの ように つく
    const sx = (f) => 14 + (-36 - 14) * f; // わかい えだ（しん）に そった 位置 f=0（もと）〜1（先）
    const sy = (f) => 11 + (-12 - 11) * f;
    const base = Math.atan2(-23, -50);
    const bundles = [];
    const N = 54; // v0.27.0 見なおし: 26たばでは はが まばらで、かれかけた えだに 見えた
    for (let i = 0; i < N; i++) {
      const f = 0.06 + (i / (N - 1)) * 0.94;
      const sideSign = i % 2 ? 1 : -1;
      const off = sideSign * (1.45 - f * 1.05) * (0.22 + rnd() * 0.95) + (rnd() - 0.5) * 0.12; // ひらきを ばらつかせて、えだの 先の まわりを うめる
      bundles.push([sx(f) + (rnd() - 0.5) * 1.5, sy(f) + (rnd() - 0.5) * 1.5, base + off, 40 + rnd() * 9, rnd()]);
    }
    const needle = (x, y, a, len, bend) => {
      const mx = x + Math.cos(a) * len * 0.5 - Math.sin(a) * bend;
      const my = y + Math.sin(a) * len * 0.5 + Math.cos(a) * bend;
      return [[x, y], [mx, my], [x + Math.cos(a) * len, y + Math.sin(a) * len]];
    };
    const drawBundles = (list, dark, light) => {
      const segs = [];
      const sheaths = [];
      for (const [x, y, a, len, r] of list) {
        const gap = 0.055 + r * 0.05;
        const x0 = x + Math.cos(a) * 3.2, y0 = y + Math.sin(a) * 3.2;
        segs.push(needle(x0, y0, a - gap, len, 1.2 * (r - 0.5)));
        segs.push(needle(x0, y0, a + gap, len * (0.94 + r * 0.06), 1.2 * (r - 0.5)));
        sheaths.push([[x, y], [x0 + Math.cos(a) * 0.8, y0 + Math.sin(a) * 0.8]]);
      }
      lines(ctx, segs, dark, 1.25);
      lines(ctx, segs.map((s) => s.map(([px, py]) => [px - 0.22, py - 0.22])), light, 0.4);
      lines(ctx, sheaths, '#8a7258', 1.9);
      lines(ctx, sheaths, 'rgba(60,44,30,0.6)', 0.4);
    };
    // むこうがわの たば（こい 色）
    drawBundles(bundles.filter((_, i) => i % 3 === 0), '#234a2a', 'rgba(110,160,110,0.5)');
    // ふとい えだ（ふるい ところ。くろっぽく ひびわれる）
    const B = stalk(ctx, [[80, 40], [56, 30], [32, 19], [12, 10]], [13.5, 12.4, 11, 9.6], ['#6e6058', '#342a26'], '#1c1412', 0.55, 28);
    const at = (i, t2) => [B.up[i][0] + (B.down[i][0] - B.up[i][0]) * t2, B.up[i][1] + (B.down[i][1] - B.up[i][1]) * t2];
    const cracks = [];
    const plates = [];
    // たての ひび: 3本の ゆれる 線を とぎれとぎれに。よこの ひび: 場所・長さを ふぞろいに（れんがの ように そろえない）
    for (const c0 of [0.24, 0.5, 0.76]) {
      let i = 1 + Math.floor(rnd() * 2);
      while (i < 26) {
        const n = 3 + Math.floor(rnd() * 4);
        const seg = [];
        let c = c0 + (rnd() - 0.5) * 0.1;
        for (let k = i; k <= Math.min(27, i + n); k++) {
          c += (rnd() - 0.5) * 0.07;
          seg.push(at(k, c));
        }
        cracks.push(seg);
        i += n + (rnd() < 0.5 ? 0 : 1);
      }
    }
    for (let i = 1; i < 27; i++) {
      for (const [a, b] of [[0.02, 0.24], [0.24, 0.5], [0.5, 0.76], [0.76, 0.98]]) {
        if (rnd() < 0.36) {
          const j = Math.min(27, i + (rnd() < 0.3 ? 1 : 0));
          cracks.push([at(i, a + rnd() * 0.03), at(j, (a + b) / 2 + (rnd() - 0.5) * 0.06), at(i, b - rnd() * 0.03)]);
          if (rnd() < 0.6) plates.push([at(Math.min(27, i + 1), a + 0.07), at(Math.min(27, i + 2), a + 0.09)]);
        }
      }
    }
    lines(ctx, plates, 'rgba(178,162,148,0.34)', 1.5);
    lines(ctx, cracks, 'rgba(12,8,6,0.78)', 0.7);
    // わかい えだ（はの つく しん。うろこの ある うすい ちゃいろ）と、先の 白っぽい ふゆめ
    stalk(ctx, [[14, 11], [-8, 1], [-36, -12]], [8.6, 6.6, 4.4], ['#a08a6c', '#6a5640'], '#3a2c1e', 0.45, 18);
    shape(ctx, place([[0, -2.3], [5, -2.6], [10, -1.4], [12.5, 0, 1], [10, 1.4], [5, 2.6], [0, 2.3]], -36, -12, base), lgrad(ctx, -46, -18, -38, -8, ['#f4efe2', '#c9c0aa']), '#7a705c', 0.4);
    // まつぼっくり（ふるい えだの 下に つく）
    stroke(ctx, [[44, 29], [42, 34]], '#4a3626', 3);
    pineCone(ctx, 42, 32, 1.72, 30, 27);
    // 手前の たば
    drawBundles(bundles.filter((_, i) => i % 3 !== 0), '#2f6238', 'rgba(150,196,140,0.55)');
  },
};

// ---------- どんぐりの なかま（コナラ・クヌギ・クリ）の 部品 ----------
// ぎざぎざの 先に はりの ような とげの ある は（クヌギ・クリ）。bristle = とげの 色（null = とげなし。コナラ）
function oakLeaf(ctx, x, y, ang, len, w, o, bristle = null, bl = 2.2) {
  const L = leaf(ctx, x, y, ang, len, w, o);
  if (bristle) {
    const n = o.teeth;
    const flip = o.flip ?? 1;
    const fx = Math.cos(ang), fy = Math.sin(ang);
    const segs = [];
    for (let k = 0; k < n; k++) {
      const t1 = 0.08 + (k / n) * 0.88 + (0.55 / n) * 0.88 + 0.012;
      for (const sg of [-1, 1]) {
        const p = L.at(t1, sg);
        const nx = -fy * sg * flip, ny = fx * sg * flip;
        segs.push([p, [p[0] + fx * bl * 0.8 + nx * bl * 0.55, p[1] + fy * bl * 0.8 + ny * bl * 0.55]]);
      }
    }
    lines(ctx, segs, bristle, 0.45);
  }
  return L;
}
// どんぐり。(x, y) = ぼうしの そこ（えだに つく ところ）、ang = みの むき、L・W = ぼうしの そこから 先までの 長さ・みの はば、
// cup = ぼうしが かくす わりあい、shaggy = もじゃもじゃの ぼうし（クヌギ）か うろこもようの ぼうし（コナラ）
function acorn(ctx, x, y, ang, L, W, cup, shaggy, seed) {
  const q = seeded(seed);
  const P = (pts) => place(pts, x, y, ang);
  const h = W / 2;
  const u0 = L * cup * 0.5;
  // み（つやの ある ちゃいろ。たての ほそい すじ。先に 小さな とがり）
  const nut = [[u0, -h * 0.9], [L * 0.5, -h], [L * 0.8, -h * 0.74], [L * 0.94, -h * 0.3], [L * 0.985, 0], [L * 0.94, h * 0.3], [L * 0.8, h * 0.74], [L * 0.5, h], [u0, h * 0.9]];
  const [g0, g1] = P([[L * 0.5, -h], [L * 0.5, h]]);
  const out = P(nut);
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['#9a6a2e', '#b98842', '#8c5a26', '#5c3814']), '#3a220c', 0.5);
  within(ctx, out, () => {
    lines(ctx, [-0.7, -0.45, -0.2, 0.05, 0.3, 0.55, 0.78].map((v) => P([[u0, h * v], [L * 0.6, h * v * 1.02], [L * 0.95, h * v * 0.3]])), 'rgba(60,34,10,0.28)', 0.35);
    stroke(ctx, P([[L * 0.34, -h * 0.56], [L * 0.58, -h * 0.6], [L * 0.8, -h * 0.4]]), 'rgba(255,236,196,0.5)', h * 0.24);
  });
  shape(ctx, P([[L * 0.965, -h * 0.1], [L * 1.035, 0, 1], [L * 0.965, h * 0.1]]), '#d8c49a', '#5c3814', 0.35);
  // ぼうし（殻斗）
  const cl = L * cup;
  if (!shaggy) {
    const bowl = P([[cl, -h * 1.1], [cl * 0.5, -h * 1.06], [cl * 0.08, -h * 0.74], [-cl * 0.12, -h * 0.3], [-cl * 0.14, h * 0.3], [cl * 0.08, h * 0.74], [cl * 0.5, h * 1.06], [cl, h * 1.1], [cl * 0.9, 0]]);
    shape(ctx, bowl, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['#b8a67c', '#a08c62', '#6e5c3c']), '#3e3018', 0.5);
    // うろこもよう（小さな うろこが かさなる）
    const arcs = [];
    within(ctx, bowl, () => {
      for (let r = 0; r < 4; r++) {
        const u = cl * (0.86 - r * 0.27);
        const n = 7 - r;
        for (let j = 0; j < n; j++) {
          const v = ((j + (r % 2) * 0.5) / n) * 2.2 - 1.1 + (q() - 0.5) * 0.04;
          arcs.push(P([[u - cl * 0.2, h * (v - 0.15)], [u, h * v], [u - cl * 0.2, h * (v + 0.15)]]));
        }
      }
      lines(ctx, arcs, 'rgba(58,44,20,0.7)', 0.4);
    });
  } else {
    // もじゃもじゃ: おわんの 形の ぼうしを、そとへ そりかえる ほそ長い うろこが びっしり おおう
    const R = h * 1.28;
    const cx = cl * 0.52;
    const bowl = [];
    for (let i = 0; i <= 12; i++) {
      const a = PI * 0.5 + (i / 12) * PI;
      bowl.push([cx + Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.94]);
    }
    bowl.push([cl * 0.98, -h * 0.6], [cl * 0.98, h * 0.6]);
    shape(ctx, P(bowl), '#a08c5e', '#3e3018', 0.45);
    const strips = [];
    for (let r = 0; r < 5; r++) {
      const n = 7 + r * 4;
      for (let j = 0; j < n; j++) {
        const a = PI * 0.5 - 0.3 + ((j + q() * 0.7) / n) * (PI + 0.6);
        const rr = R * (0.06 + r * 0.2);
        const len = R * (0.3 + q() * 0.16);
        const b = [cx + Math.cos(a) * rr, Math.sin(a) * rr];
        const m = [b[0] + Math.cos(a) * len * 0.7, b[1] + Math.sin(a) * len * 0.7];
        // 先は うしろ（えだの ほう）へ そりかえる
        const e = [m[0] - len * 0.42, m[1] + Math.sin(a) * len * 0.38 + (q() - 0.5) * len * 0.3];
        strips.push(P([b, m, e]));
      }
    }
    // ぼうしの 口の うろこ（みの ほうへ すこし かぶさる）
    for (let j = 0; j < 9; j++) {
      const v = (j / 8) * 2 - 1;
      strips.push(P([[cl * 0.8, h * v * 0.95], [cl * 1.04, h * v * 1.12], [cl * 0.98, h * v * 1.3 + (q() - 0.5)]]));
    }
    lines(ctx, strips, '#4a3a1e', 1.8);
    lines(ctx, strips, '#bca978', 1.05);
  }
}
const OAK_TWIG = ['#8a7460', '#56443a'];

// ---------- コナラ ----------
// は: 先の ほうが ひろい（さかさの たまご形）。ふちに あらい とがった ぎざぎざ。えは みじかい。
// どんぐり: ほそ長く、うろこもようの あさい ぼうし
const konara = {
  group: 'beech', level: 2, similar: ['kunugi', 'chestnut'],
  box: [-82, -64, 78, 52],
  draw(ctx) {
    const o = (seed) => ({ fill: seed % 2 ? ['#7db054', '#5a9440', '#3f7632'] : ['#86b85a', '#629a44', '#457c34'], edge: '#28501f', vein: 'rgba(222,240,190,0.6)', veins: 8, teeth: 9, depth: 0.16, pos: 0.62, round: 1, flip: seed % 2 ? 1 : -1 });
    // むこうがわの は
    oakLeaf(ctx, -36, -17, -2.4, 45, 24, o(1));
    oakLeaf(ctx, 20, 15, -1.0, 46, 24, o(2));
    oakLeaf(ctx, 46, 29, 0.95, 34, 19, o(5));
    // えだ
    stalk(ctx, [[78, 46], [46, 30], [20, 16], [-10, 0], [-38, -17]], [4.6, 3.8, 3.2, 2.6, 1.8], OAK_TWIG, '#33261e', 0.45, 26);
    // どんぐり（ほそ長い）
    acorn(ctx, -22, -5, 2.3, 27, 12.5, 0.27, false, 1);
    acorn(ctx, -8, 3, 1.25, 26, 12, 0.27, false, 3);
    acorn(ctx, -13, 1, 1.82, 29, 13, 0.27, false, 2);
    // 手前の は
    oakLeaf(ctx, -38, -17, 3.35, 42, 23, o(3));
    oakLeaf(ctx, -37, -18, -1.5, 47, 25, o(4));
    oakLeaf(ctx, -9, -1, -1.08, 50, 26, o(7));
    oakLeaf(ctx, 46, 29, -0.72, 40, 22, o(6));
  },
};

// ---------- クヌギ ----------
// は: ほそ長く、よこの 脈が まっすぐ ならび、ぎざぎざの 先が はりの ような とげに なる（とげは 色が うすい）。
// どんぐり: まるくて 大きく、ぼうしは そりかえる ほそ長い うろこで もじゃもじゃ
const kunugi = {
  group: 'beech', level: 3, similar: ['konara', 'chestnut'],
  box: [-84, -66, 78, 56],
  draw(ctx) {
    const o = (seed) => ({ fill: seed % 2 ? ['#6fa64a', '#4e8a3a', '#376e2e'] : ['#79ae50', '#56923e', '#3d7430'], edge: '#244a1c', vein: 'rgba(222,240,190,0.62)', veins: 12, teeth: 13, depth: 0.1, pos: 0.48, round: 0.85, flip: seed % 2 ? 1 : -1 });
    const br = '#b9b27a';
    oakLeaf(ctx, -30, -9, -2.5, 54, 15, o(1), br);
    oakLeaf(ctx, 40, 25, -1.0, 52, 15, o(2), br);
    oakLeaf(ctx, 40, 27, 0.7, 40, 13, o(5), br);
    stalk(ctx, [[78, 44], [40, 26], [6, 9], [-30, -9]], [4.8, 4, 3.2, 2], OAK_TWIG, '#33261e', 0.45, 24);
    // どんぐり（まるい。えだに じかに つく）
    acorn(ctx, 17, 15, 1.25, 29, 25, 0.46, true, 5);
    acorn(ctx, -11, 3, 1.9, 30, 26, 0.46, true, 6);
    oakLeaf(ctx, -30, -9, 3.4, 52, 15, o(3), br);
    oakLeaf(ctx, -29, -10, -1.75, 58, 16, o(4), br);
    oakLeaf(ctx, 5, 8, -1.2, 58, 16, o(7), br);
  },
};

// ---------- クリ ----------
// は: ほそ長く、ぎざぎざの 先の とげまで みどり（クヌギは とげが うすい 色）。
// み: とげとげの いがが 4つに われ、中に つやの ある こげちゃの みが 2〜3こ。みの そこは 白っぽい
function chestnutNut(ctx, x, y, ang, w, h) {
  const pts = place([[0, -h * 0.56, 1], [w * 0.2, -h * 0.36], [w * 0.46, -h * 0.02], [w * 0.47, h * 0.3], [w * 0.3, h * 0.48], [0, h * 0.5], [-w * 0.3, h * 0.48], [-w * 0.47, h * 0.3], [-w * 0.46, -h * 0.02], [-w * 0.2, -h * 0.36]], x, y, ang);
  shape(ctx, pts, rgrad(ctx, x - w * 0.18, y - h * 0.16, w * 0.9, ['#a8622e', '#7a3e1a', '#4a220e']), '#2a1206', 0.5);
  within(ctx, pts, () => {
    // そこの 白っぽい ところ と、つやの 光、たての すじ
    shape(ctx, place([[-w * 0.5, h * 0.36], [0, h * 0.28], [w * 0.5, h * 0.36], [w * 0.5, h * 0.6], [-w * 0.5, h * 0.6]], x, y, ang), '#cdb088');
    stroke(ctx, place([[-w * 0.2, -h * 0.2], [-w * 0.26, 0.02 * h], [-w * 0.22, h * 0.2]], x, y, ang), 'rgba(255,222,180,0.5)', w * 0.12);
    lines(ctx, [-0.25, 0, 0.25].map((v) => place([[w * v * 0.3, -h * 0.44], [w * v, h * 0.1], [w * v * 0.9, h * 0.3]], x, y, ang)), 'rgba(30,12,4,0.28)', 0.35);
  });
  // 先の 白い け
  lines(ctx, [-0.3, 0, 0.3].map((d) => place([[0, -h * 0.52], [d * 2.2, -h * 0.52 - 2.6]], x, y, ang)), '#e8dcc0', 0.6);
}

const chestnut = {
  group: 'beech', level: 2, similar: ['kunugi', 'konara', 'walnut'],
  box: [-78, -65, 80, 74],
  draw(ctx) {
    const q = seeded(64);
    const o = (seed) => ({ fill: seed % 2 ? ['#74ac4c', '#508e3a', '#37702e'] : ['#7eb452', '#5a963e', '#3e7630'], edge: '#244a1c', vein: 'rgba(222,240,190,0.62)', veins: 13, teeth: 14, depth: 0.12, pos: 0.5, round: 0.9, flip: seed % 2 ? 1 : -1 });
    const br = '#3f7a2e';
    oakLeaf(ctx, -26, -8, -2.45, 52, 18, o(1), br, 2.6);
    oakLeaf(ctx, 40, 23, -0.95, 50, 18, o(2), br, 2.6);
    oakLeaf(ctx, 42, 26, 0.62, 38, 15, o(5), br, 2.4);
    stalk(ctx, [[78, 40], [40, 24], [4, 8], [-26, -8]], [5, 4.2, 3.4, 2.2], OAK_TWIG, '#33261e', 0.45, 24);
    oakLeaf(ctx, -26, -8, 3.32, 50, 18, o(3), br, 2.6);
    oakLeaf(ctx, -25, -9, -1.72, 56, 19, o(4), br, 2.6);
    oakLeaf(ctx, 4, 7, -1.15, 56, 19, o(7), br, 2.6);
    // ---- いが（われて 中の みが 見える）
    const cx = -5, cy = 37, R = 25, K = 25 / 21;
    stroke(ctx, [[2, 9], [0, 12], [-2, 15]], '#5a4a36', 3.4);
    // そとへ のびる とげ（うしろ）
    const spikes = (n, r0, r1, col, w, seedK, avoid) => {
      const s = seeded(seedK);
      const segs = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + s() * 0.2;
        const rr = r0 * (0.9 + s() * 0.15);
        const len = (r1 - r0) * (0.6 + s() * 0.6);
        const bx = cx + Math.cos(a) * rr, by = cy + Math.sin(a) * rr;
        if (avoid && Math.abs(bx - cx) / (15.5 * K) + Math.abs(by - (cy - 1)) / (14 * K) < 1) continue;
        const a2 = a + (s() - 0.5) * 0.5;
        segs.push([[bx, by], [bx + Math.cos(a2) * len, by + Math.sin(a2) * len]]);
      }
      lines(ctx, segs, col, w);
    };
    spikes(90, R * 0.9, R * 1.36, '#5a6a26', 0.6, 1);
    disc(ctx, cx, cy, R, rgrad(ctx, cx - 6, cy - 7, R * 1.3, ['#c2c060', '#98a044', '#6a7a2e']), '#3e4a1a', 0.5);
    // いがの 上の とげ（みじかく 四方へ）
    for (const [k, rr, col] of [[70, 0.72, '#55682a'], [56, 0.5, '#6a7a30'], [60, 0.86, '#8a9440']]) spikes(k, R * rr, R * rr + 7, col, 0.55, 10 + k, true);
    // われめ（十字に さけて ひらく）と 中の しろっぽい うちがわ
    const open = [[0, -15.5, 1], [6, -7], [16.5, -1, 1], [7, 6], [0, 13, 1], [-7, 6], [-16.5, -1, 1], [-6, -7]].map(([x, y, c]) => (c ? [cx + x * K, cy + y * K, 1] : [cx + x * K, cy + y * K]));
    lines(ctx, [[[cx, cy - 15.5 * K], [cx + 0.5, cy - R - 1]], [[cx + 16.5 * K, cy - K], [cx + R + 1, cy - 1.5]], [[cx, cy + 13 * K], [cx - 0.5, cy + R + 1]], [[cx - 16.5 * K, cy - K], [cx - R - 1, cy - 0.5]]], '#2e3812', 1);
    shape(ctx, open, rgrad(ctx, cx, cy - 2, 18 * K, ['#b89a66', '#d9c698', '#efe4c4']), '#4a4420', 0.5);
    // み 3こ（まんなかは 手前）
    chestnutNut(ctx, cx - 7.6 * K, cy - 1.2 * K, -0.3, 11.5 * K, 15 * K);
    chestnutNut(ctx, cx + 7.6 * K, cy - 1.2 * K, 0.3, 11.5 * K, 15 * K);
    chestnutNut(ctx, cx, cy - 0.6 * K, 0, 13 * K, 17.5 * K);
    // われめの ふちの とげ（みの 手前に すこし かかる）
    const rim = [];
    for (let i = 0; i < 44; i++) {
      const f = i / 44;
      const k = Math.floor(f * 8);
      const a = open[k], b = open[(k + 1) % 8];
      const u = f * 8 - k;
      const px = a[0] + (b[0] - a[0]) * u, py = a[1] + (b[1] - a[1]) * u;
      const d = Math.atan2(py - cy, px - cx) + (q() - 0.5) * 0.7;
      rim.push([[px + Math.cos(d) * 1, py + Math.sin(d) * 1], [px + Math.cos(d) * (4.5 + q() * 2.5), py + Math.sin(d) * (4.5 + q() * 2.5)]]);
    }
    lines(ctx, rim, '#4e5e24', 0.6);
    spikes(64, R * 0.96, R * 1.4, '#8a9440', 0.55, 3);
  },
};

export const SPECIES = {
  cherry,
  ume,
  camellia,
  ginkgo,
  maple,
  blackPine,
  konara,
  kunugi,
  chestnut,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  cherry: [[-8, -36], [8, 26], [50, 28]],
  ume: [[-11, -46], [-62, -2], [50, -11]],
  camellia: [[-38, -24], [-18, -8], [9, 36]],
  ginkgo: [[-50, -44], [-48, -60], [31, 48]],
  maple: [[0, -30], [20, 50], [50, 48]],
  blackPine: [[-50, -30], [46, 46], [60, 30]],
  konara: [[-22, 22], [-15, 4], [8, -28]],
  kunugi: [[18, 32], [-14, 12], [-30, -40]],
  chestnut: [[-26, 40], [-4, 32], [-28, -40]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
