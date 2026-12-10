// catalog/plant4.js — しょくぶつの ずかん画: き（v0.27.0）。部品は plant.js。
// きは 花・は・実の ついた えだ 1本を 描く（木 ぜんたいの すがたは どの 木も にて しまう）。
// 見本: サクラ（ソメイヨシノ）— はが 出る まえの 花の えだ。花は 正面と ななめ・横を まぜて、花びらの 先の われめと 長い えを 見せる

import { PI, shape, stroke, disc, rgrad, seeded } from '../draw.js';
import { TAU, place, tiltPts, stalk, petals } from './plant.js';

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
  group: 'rose', level: 1, similar: ['ume'],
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

export const SPECIES = {
  cherry,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  cherry: [[-8, -36], [8, 26], [50, 28]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
