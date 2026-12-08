// catalog/dino4.js — きょうりゅうの ずかん画 その3（v0.25.0）: ちょうばんるい（つのりゅう・けんとうりゅう・けんりゅう・よろいりゅう・ちょうきゃくるい）。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が dino.js〜dino4.js を 1つに まとめる。
// 4本あしの 種類は どうぶつの サイ・ゾウ（animal3.js）の 組み方: あしは ikLeg（ほねの 長さと 足を おく 場所）、からだは blob の ひとつづきの りんかく。

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, volume, blob, chain,
} from '../draw.js';
import { G, groundShadow, baseFill, bulge, openEdge, ikLeg, pebbles, dinoEye } from './dino.js';

// ---------- トリケラトプス（真横・左むき・あるく すがた） ----------
// 資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 21）: 全長 8〜9m。こしの 高さ（上）は 3m（L の 0.35）。あたま（えりかざり まで）は L の 0.28 と とても 大きい。
// 目の 上の 2本の つのは 1m くらいで 前上へ、はなの 上の つのは みじかい。えりかざりは あつい 1まいの いたで ふちに 小さな 三角の ほね。くちばしは オウムの ような かぎ形。
// まえあしは うしろあしより みじかく、ひじは うしろへ すこし 外に ひらく。せなかは こしが いちばん 高く、かたへ 下がる。しっぽは 地面に つけず 下がる。
// はだは 大きな うろこ（まるい いぼが まばらに ならぶ）
const TRIKE = (() => {
  const nearF = ikLeg([-37, 7, 8], [15.5, 12, 4.4], [6, 4.6, 4.4], -40, 4, 1);
  const farF = ikLeg([-33, 6, 7], [15.5, 12, 4.4], [5.4, 4.2, 4], -24, -12, 1);
  const nearH = ikLeg([14, -4, 11], [23, 18.5, 5.2], [7.4, 5.8, 5.4], 11, -2, -1);
  const farH = ikLeg([18, -5, 10], [23, 18.5, 5.2], [6.8, 5.4, 5], 32, 14, -1);
  const foot = (J, rx, ry = 3.4) => ({ e: [J[3][0] - 1, G - ry, rx, ry], k: 2.4 });
  const flat = { p: [[-130, G], [130, G], [130, 70], [-130, 70]], cut: true, k: 0.6 }; // 足の うらを たいらに
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-6, -2, 33, 19, -0.06] }, // どう（たる形）
      { e: [15, -9, 17, 14.6], k: 9 }, // こし（いちばん 高い）
      { e: [-34, 3, 15, 15], k: 8 }, // かた・むね
      { e: [-6, 8, 25, 11], k: 7 }, // おなか
      ...chain([[-44, 4, 11.6], [-55, 5, 9.6]], 5), // くび（えりかざりの 下に かくれる）
      // あたま（えりかざりは 上に べつに 描く）: ずがいこつ・ほお・はなさき
      { e: [-65, 5, 12.6, 9, 0.32], k: 5 },
      { e: [-63, 11, 8, 6.6], k: 3 }, // ほお
      { e: [-79, 10.4, 9.4, 6.2, 0.3], k: 4 }, // はなさき
      // しっぽ（下へ さがる。つけねだけ 大きく とけあわせる）
      { c: [26, -9, 11, 44, -5.6, 7.6], k: 8 },
      ...chain([[44, -5.6, 7.6], [60, -0.4, 4.6], [73, 4.4, 2.4], [83, 7.6, 0.9]], 0.8),
      ...chain(nearF, 4), foot(nearF, 6.4),
      ...chain(nearH, 4), foot(nearH, 7.4),
      { e: [nearH[1][0] + 3, nearH[1][1] - 2, 9, 13, -0.3], k: 6 }, // もも
      flat,
    ],
    far: [...chain(farF, 3), foot(farF, 5.8), ...chain(farH, 3), foot(farH, 6.8), flat],
  };
})();
// えりかざり（目の うしろから 上・うしろへ ひろがる いた）
const TRIKE_FRILL = [[-61, 2], [-60.4, -6], [-56.4, -13.6], [-50, -20.4], [-41.6, -25], [-32.6, -25.6], [-25.4, -21.6], [-21.6, -14], [-23.4, -5.4], [-29.6, 1.4], [-38, 4.6], [-48, 5.4]];
const triceratops = {
  group: 'cerato', level: 1, similar: ['styracosaurus', 'protoceratops', 'pachycephalosaurus'],
  box: [-92, -28, 86, 42],
  draw(ctx) {
    const edge = '#2c2618';
    const skin = ['#5e5642', '#7c7258', '#9c9174', '#c9bea2'];
    groundShadow(ctx, -50, 44);
    // むこうがわの あし（こい 色）
    for (const lg of blob(TRIKE.far, { all: true })) {
      shape(ctx, lg, vgrad(ctx, 0, 40, ['#4e4836', '#443e2e', '#3a3426']), edge, 0.5);
      within(ctx, lg, () => stroke(ctx, lg.map(([x, y]) => [x + 2, y]), 'rgba(20,16,10,0.2)', 3));
    }
    // むこうがわの 目の 上の つの（すこし ずれて 見える）
    const hornFar = [[-65.6, -2.4], [-71.4, -7.4], [-79, -13.6], [-87.4, -19.2, 1], [-80.4, -11.4], [-74.6, -5], [-69.6, -0.4]];
    shape(ctx, hornFar, lgrad(ctx, -84, -25, -66, 0, ['#4a4232', '#8a8068', '#a69c80']), edge, 0.45);
    // 手前の からだ（あたま・くび・どう・しっぽ・あし ひとつづき）
    const body = blob(TRIKE.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      // おなかの うすい 色
      ctx.fillStyle = vgrad(ctx, 0, 22, ['rgba(214,204,170,0)', 'rgba(214,204,170,0.5)', 'rgba(214,204,170,0)']);
      ctx.fillRect(-60, 0, 100, 22);
      // せなかの ふぞろいな こい もよう（よこに ながい まだら）
      const rb = seeded(4501);
      for (let k = 0; k < 16; k++) {
        const x = -40 + rb() * 120;
        const y = -18 + rb() * 12 + Math.max(0, x - 30) * 0.12;
        shape(ctx, ell(x, y, 2.4 + rb() * 3.6, 1.2 + rb() * 1.4, 10, (rb() - 0.5) * 0.6), 'rgba(48,42,28,0.26)', null);
      }
      // まるみ: こし・かた・もも の 光、おなかの かげ
      bulge(ctx, 16, -12, 18, 'rgba(255,250,232,0.18)');
      bulge(ctx, -32, -2, 13, 'rgba(255,250,232,0.16)');
      ctx.fillStyle = rgrad(ctx, -8, 16, 26, ['rgba(36,30,20,0.24)', 'rgba(36,30,20,0)']);
      ctx.fillRect(-40, -10, 64, 40);
      // あしの しわ（ひじ・ひざ・足くび）
      for (const J of [TRIKE.nearF, TRIKE.nearH]) for (const [x, y, r] of [J[2], J[3]]) stroke(ctx, [[x - r * 0.8, y - 1.8], [x, y - 0.8], [x + r * 0.8, y - 2]], 'rgba(40,34,22,0.35)', 0.5);
      // くちの まわり（ほおの でっぱり）
      bulge(ctx, -63, 9, 6, 'rgba(255,250,232,0.2)');
    });
    pebbles(ctx, body, 4502, { dens: 46, r: 0.8 });
    volume(ctx, body, { dark: 0.16, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // えりかざり（ふちに 三角の 小さな ほね。つけねは くびに しずめて 線を 出さない）
    const fr = TRIKE_FRILL;
    for (let i = 1; i < fr.length - 3; i++) {
      const [x0, y0] = fr[i];
      const [x1, y1] = fr[i + 1];
      const mx = (x0 + x1) / 2;
      const my = (y0 + y1) / 2;
      const nx = (y1 - y0) / Math.hypot(x1 - x0, y1 - y0);
      const ny = -(x1 - x0) / Math.hypot(x1 - x0, y1 - y0);
      shape(ctx, [[mx - nx * 0.2 + (x0 - mx) * 0.6, my - ny * 0.2 + (y0 - my) * 0.6], [mx - nx * 2.6, my - ny * 2.6, 1], [mx - nx * 0.2 + (x1 - mx) * 0.6, my - ny * 0.2 + (y1 - my) * 0.6]], '#8a8066', edge, 0.4);
    }
    shape(ctx, fr, lgrad(ctx, -60, 0, -30, -32, ['#7a7058', '#958a6c', '#a89c7c']), null);
    within(ctx, fr, () => {
      // ふちの こい 帯と、まんなかの もよう
      stroke(ctx, fr.slice(1, fr.length - 2), 'rgba(60,50,32,0.4)', 3.2);
      for (const [x, y, r] of [[-42, -15, 3.2], [-33, -18, 2.4], [-47, -7, 2.2], [-31, -9, 2]]) shape(ctx, ell(x, y, r, r * 0.8, 12), 'rgba(70,58,38,0.3)', null);
      bulge(ctx, -44, -16, 12, 'rgba(255,250,232,0.2)');
      // えりかざりの つけねの かげ（くびへ もぐる）
      stroke(ctx, [[-60, 2], [-50, 4.4], [-42, 2.4]], 'rgba(30,24,14,0.3)', 3);
    });
    openEdge(ctx, fr, 0, fr.length - 2, edge, 0.6);
    // 目の 上の つの（手前。前上へ のびて すこし 下へ そる）・はなの つの（みじかい）
    const horn = [[-64, 0.6], [-69.4, -5.2], [-76.6, -11.6], [-85, -17.4, 1], [-78.4, -9.4], [-73, -3.4], [-68.6, 1.6]];
    shape(ctx, horn, lgrad(ctx, -85, -17, -64, 1, ['#5a5040', '#b0a688', '#c8bea0']), null);
    within(ctx, horn, () => stroke(ctx, [[-66.4, -1.2], [-71.6, -6.6], [-77.6, -11.6]], 'rgba(255,252,236,0.35)', 0.8));
    openEdge(ctx, horn, 0, horn.length - 1, edge, 0.5);
    const nose = [[-80.6, 5.4], [-82.6, 0.6], [-84.8, -3.6, 1], [-81, -0.4], [-77.4, 4.4]];
    shape(ctx, nose, lgrad(ctx, -85, -4, -78, 5, ['#5a5040', '#b0a688']), null);
    openEdge(ctx, nose, 0, nose.length - 1, edge, 0.5);
    // くちばし（オウムの ような かぎ形。こい 色）と 口の 線
    const beakU = [[-79, 8.8], [-84.4, 9.6], [-88.6, 11.6], [-90.2, 14.6, 1], [-86.6, 13.6], [-82, 13], [-78, 13.4]];
    shape(ctx, beakU, lgrad(ctx, -90, 9, -78, 14, ['#2e2a20', '#4e463a']), edge, 0.45);
    stroke(ctx, [[-78, 13.4], [-72, 13], [-66.6, 12]], 'rgba(30,24,14,0.8)', 0.6);
    shape(ctx, [[-86.4, 14.6], [-82, 15.6], [-78, 15.4], [-80, 16.4], [-84.4, 16.2]], '#3a342a', edge, 0.4);
    // はなの あな・目
    shape(ctx, ell(-80, 7.6, 1.4, 0.9, 10, 0.4), 'rgba(24,20,12,0.85)', null);
    dinoEye(ctx, -68.4, 2.6, 1.3, { iris: '#9a6a2a' });
    // 足の つめ（ひづめの ような まるい つめ）
    for (const [J, n, w] of [[TRIKE.nearF, 3, 2.6], [TRIKE.nearH, 3, 3]]) {
      const x0 = J[3][0] - 1 - (n * w) / 2 - 2;
      for (let k = 0; k < n; k++) {
        const x = x0 + k * w * 0.95;
        shape(ctx, [[x, G], [x + 0.2, G - 1.8], [x + w * 0.5, G - 2.4], [x + w * 0.9, G - 1.8], [x + w, G]], '#4a4232', 'rgba(30,24,14,0.7)', 0.4);
      }
    }
  },
};

export const SPECIES = {
  triceratops,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  triceratops: [[-78, -11], [-82, 1], [-36, -16]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
