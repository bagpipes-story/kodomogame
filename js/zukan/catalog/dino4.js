// catalog/dino4.js — きょうりゅうの ずかん画 その3（v0.25.0）: ちょうばんるい（つのりゅう・けんとうりゅう・けんりゅう・よろいりゅう・ちょうきゃくるい）。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が dino.js〜dino4.js を 1つに まとめる。
// 4本あしの 種類は どうぶつの サイ・ゾウ（animal3.js）の 組み方: あしは ikLeg（ほねの 長さと 足を おく 場所）、からだは blob の ひとつづきの りんかく。

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, volume, blob, chain, resample,
} from '../draw.js';
import { G, groundShadow, baseFill, bulge, openEdge, ikLeg, pebbles, dinoEye } from './dino.js';

// ---------- 部品（この ファイルだけ） ----------

// 4本あしの 足の うらを たいらに（blob の けずる 部品）と、ゾウの ような まるい 足
const FLAT = { p: [[-130, G], [130, G], [130, 70], [-130, 70]], cut: true, k: 0.6 };
const padFoot = (J, rx, ry = 3.4) => ({ e: [J[3][0] - 1, G - ry, rx, ry], k: 2.4 });

// ひづめの ような まるい つめ（4本あしの 足の 前の ふち）。J = ikLeg の 関節、n = つめの 数、w = 1つの はば
function hoofNails(ctx, J, n, w, fill, { dx = -1, ground = G, h = 0.85 } = {}) {
  const x0 = J[3][0] + dx - (n * w) / 2 - 2;
  for (let k = 0; k < n; k++) {
    const x = x0 + k * w * 0.95;
    shape(ctx, [[x, ground], [x + 0.2, ground - w * h * 0.75], [x + w * 0.5, ground - w * h], [x + w * 0.9, ground - w * h * 0.75], [x + w, ground]], fill, 'rgba(30,24,14,0.7)', 0.4);
  }
}

// 2本あしの ちょうばんるいの 足の ゆび（blob の 部品）: 前へ のびる 3本の ゆび（手前に 外がわの みじかい ゆび）。先は まるい ひづめ
function hoofToes(J, len, ground = G) {
  const [x, y, r] = J[J.length - 1];
  const toe = (L, back, w) => chain([[x + back, y, r], [x + back - L * 0.42, ground - w * 1.1, w * 1.05], [x + back - L, ground - w * 0.9, w * 0.86]], 0.9);
  return [
    { c: [x, y, r, x - r * 0.4, ground - r * 0.95, r * 0.95], k: 1.5 }, // 足の うらの つけね
    ...toe(len, 0, r * 0.66),
    ...toe(len * 0.78, r * 0.5, r * 0.6),
  ];
}
// hoofToes の ひづめ（ゆびの 先を つつむ まるい つめ）と ゆびの さかい（からだの りんかくの あとに 上へ）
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
      const a = -PI * 0.42 - (i / 8) * PI * 0.92; // 上 → 前 → 下
      arc.push([tx + Math.cos(a) * R, Math.min(ground, cy + Math.sin(a) * R)]);
    }
    shape(ctx, [...arc, [tx + R * 0.35, ground, 1], [tx + R * 0.15, cy - R * 0.2]], fill, 'rgba(30,24,14,0.7)', 0.4);
  }
}

// 手前の うで（からだの 前に かさなる 太さの かわる つつ。つけねには 線を 出さない）。pts = かた → ひじ → 手くび、ws = それぞれの 太さ。
// 手の ひらは 先に まるく、fingers = ゆびの 数（みじかい 線と まるい 先）
function armTube(ctx, pts0, ws0, fill, edge, { fingers = 0, fingerLen = 2, nail = '#3a2c1c' } = {}) {
  // 点を こまかく（ふしの あいだに 中間の 点）。ふちの 線は 2つめの 点（上うでの とちゅう）から 引く
  const pts = [];
  const ws = [];
  for (let i = 0; i < pts0.length; i++) {
    if (i > 0) {
      pts.push([(pts0[i - 1][0] + pts0[i][0]) / 2, (pts0[i - 1][1] + pts0[i][1]) / 2]);
      ws.push((ws0[i - 1] + ws0[i]) / 2);
    }
    pts.push(pts0[i]);
    ws.push(ws0[i]);
  }
  const n = pts.length;
  const L = [];
  const R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    L.push([pts[i][0] - (dy / l) * ws[i] / 2, pts[i][1] + (dx / l) * ws[i] / 2]);
    R.push([pts[i][0] + (dy / l) * ws[i] / 2, pts[i][1] - (dx / l) * ws[i] / 2]);
  }
  const [px, py] = pts[n - 2];
  const [ex, ey] = pts[n - 1];
  const l = Math.hypot(ex - px, ey - py) || 1;
  const tip = [ex + ((ex - px) / l) * ws[n - 1] * 0.5, ey + ((ey - py) / l) * ws[n - 1] * 0.5];
  if (fingers) {
    // ゆび（手の ひらの 先から 前・下へ ひろがる。先に 小さな つめ）
    for (let k = 0; k < fingers; k++) {
      const f = fingers > 1 ? k / (fingers - 1) : 0.5;
      const ang = Math.atan2(ey - py, ex - px) + (f - 0.5) * 1.1;
      const bx = ex + (Math.cos(ang) * ws[n - 1]) * 0.3;
      const by = ey + (Math.sin(ang) * ws[n - 1]) * 0.3;
      const fx = bx + Math.cos(ang) * fingerLen;
      const fy = by + Math.sin(ang) * fingerLen;
      stroke(ctx, [[bx, by], [fx, fy]], edge, ws[n - 1] * 0.42 + 0.5);
      stroke(ctx, [[bx, by], [fx, fy]], fill, ws[n - 1] * 0.42);
      disc(ctx, fx, fy, ws[n - 1] * 0.2, nail);
    }
  }
  const poly = [...L, tip, ...R.reverse()];
  shape(ctx, poly, fill, null);
  within(ctx, poly, () => stroke(ctx, R.slice().reverse().map(([x, y]) => [x + 0.5, y + 0.3]), 'rgba(20,14,8,0.22)', ws[1] * 0.5));
  stroke(ctx, poly.slice(1, poly.length - 1), edge, 0.45);
}

// えりかざりの ふちの 小さな 三角の ほね（fr の i0〜i1 の ふち。h = 高さ）
function frillBumps(ctx, fr, i0, i1, h, fill, edge) {
  for (let i = i0; i < i1; i++) {
    const [x0, y0] = fr[i];
    const [x1, y1] = fr[i + 1];
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    const nx = (y1 - y0) / L;
    const ny = -(x1 - x0) / L;
    shape(ctx, [[mx - nx * 0.2 + (x0 - mx) * 0.6, my - ny * 0.2 + (y0 - my) * 0.6], [mx - nx * h, my - ny * h, 1], [mx - nx * 0.2 + (x1 - mx) * 0.6, my - ny * 0.2 + (y1 - my) * 0.6]], fill, edge, 0.4);
  }
}

// ふぞろいな まだら（よこに ながい だえんを ちらす。area = [x0, y0, x1, y1]、slope = 右へ いくほど 下がる 量）
function blotches(ctx, seed, n, area, color, { rx = [2.2, 3.6], ry = [1.1, 1.4], slope = 0 } = {}) {
  const rb = seeded(seed);
  const [x0, y0, x1, y1] = area;
  for (let k = 0; k < n; k++) {
    const x = x0 + rb() * (x1 - x0);
    const y = y0 + rb() * (y1 - y0) + Math.max(0, x) * slope;
    shape(ctx, ell(x, y, rx[0] + rb() * rx[1], ry[0] + rb() * ry[1], 10, (rb() - 0.5) * 0.6), color, null);
  }
}

// つの・とげ（つけね a → 先 b。つけねの はば w。bend = 先の まがり（＋で 進む むきの 右へ））。ふちの 線は つけねを のぞいて 引く
function spike(ctx, a, b, w, fill, edge, { bend = 0, ew = 0.45 } = {}) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const m = [a[0] + dx * 0.55 + nx * bend * L, a[1] + dy * 0.55 + ny * bend * L];
  const pts = [[a[0] + nx * w / 2, a[1] + ny * w / 2], [m[0] + nx * w * 0.24, m[1] + ny * w * 0.24], [b[0], b[1], 1], [m[0] - nx * w * 0.24, m[1] - ny * w * 0.24], [a[0] - nx * w / 2, a[1] - ny * w / 2]];
  shape(ctx, pts, fill, null);
  if (edge) openEdge(ctx, pts, 0, pts.length - 1, edge, ew);
  return pts;
}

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
      ctx.fillRect(-100, 0, 200, 22);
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

// ---------- スティラコサウルス（真横・左むき・あるく すがた） ----------
// もと: トリケラトプス（同じ ケラトプス科）。資料の 数字（全長 L ＝ 165 として 描く。1m ≒ 30）: 全長 5〜5.5m で トリケラトプスより ずっと 小さく ずんぐり。
// はなの 上に まっすぐな 長い つの 1本（60cm くらい）。目の 上の つのは 小さな こぶ だけ。えりかざりの 上の ふちから 長い とげが 4〜6本、うしろ・外へ のびる
// （ふちには 小さな かぎも ならぶ）。ほおに 小さな つの。しっぽは みじかい（L の 1/4）。まえあしは うしろあしより みじかく、あたまは ひくく もつ。
// トリケラトプスと 見分ける ため、からだを あかちゃ色に、えりかざりを こい 色に した
const STYRACO = (() => {
  const nearF = ikLeg([-33, 8, 7.4], [14, 11, 4.2], [5.6, 4.4, 4.2], -37, 2, 1);
  const farF = ikLeg([-29, 7, 6.6], [14, 11, 4.2], [5, 4, 3.8], -21, -14, 1);
  const nearH = ikLeg([15, -2, 10.4], [21, 16.5, 5], [7, 5.4, 5], 6, -8, -1);
  const farH = ikLeg([19, -3, 9.4], [21, 16.5, 5], [6.4, 5, 4.6], 28, 12, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-3, 1, 30, 18, -0.06] }, // どう（たる形）
      { e: [16, -6, 15, 13.6], k: 9 }, // こし
      { e: [-30, 5, 14, 14], k: 8 }, // かた・むね
      { e: [-4, 9, 23, 10], k: 7 }, // おなか
      ...chain([[-40, 6, 10.6], [-50, 7, 9]], 5), // くび
      { e: [-59, 7, 11.4, 8.4, 0.3], k: 5 }, // ずがいこつ
      { e: [-57, 13, 7.4, 6.2], k: 3 }, // ほお
      { e: [-72, 11.4, 9.4, 6.6, 0.26], k: 4 }, // はなさき（つのの つけねで ふかい）
      { c: [27, -5, 10.4, 42, -2.6, 7], k: 8 }, // しっぽ（みじかい）
      ...chain([[42, -2.6, 7], [54, 1.6, 4.4], [63, 5.6, 2.4], [71, 8.4, 0.9]], 0.8),
      ...chain(nearF, 4), padFoot(nearF, 6.2),
      ...chain(nearH, 4), padFoot(nearH, 7),
      { e: [nearH[1][0] + 3, nearH[1][1] - 2, 8.4, 12, -0.3], k: 6 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5.6), ...chain(farH, 3), padFoot(farH, 6.4), FLAT],
  };
})();
// えりかざり（目の うしろから 上・うしろへ）。上の ふちの 点から 長い とげが のびる
// （ずがいこつの 上の ふちから そのまま うしろ上へ のびる、ななめの いた。まるい 円ばんを 立てた ように しない）
const STYRACO_FRILL = [[-58.6, -1.4], [-55.4, -8], [-49.6, -13.4], [-42, -16.8], [-34, -18.2], [-27.6, -15.8], [-24, -10.2], [-24.6, -3.8], [-29, 1.8], [-36, 5], [-44, 6.4], [-52, 5.4]];
// 長い とげ（つけね → 先）。手前の とげ と、むこうがわの とげ（すこし ずらして こく）
const STYRACO_SPIKES = [
  [[-47, -14.4], [-50.4, -28.6]],
  [[-40, -17.2], [-40, -33.4]],
  [[-33, -17.8], [-27.4, -32.4]],
  [[-27.4, -14.8], [-15, -24]],
  [[-24.6, -8], [-10.6, -10.6]],
];
const styracosaurus = {
  group: 'cerato', level: 2, similar: ['triceratops', 'protoceratops', 'kentrosaurus'],
  box: [-88, -34, 74, 42],
  draw(ctx) {
    const edge = '#2e2014';
    const skin = ['#6a4228', '#8a5a38', '#a87a54', '#d8b890'];
    groundShadow(ctx, -46, 40);
    // むこうがわの あし（こい 色）
    for (const lg of blob(STYRACO.far, { all: true })) {
      shape(ctx, lg, vgrad(ctx, 0, 40, ['#5a3a24', '#4c311e', '#402818']), edge, 0.5);
      within(ctx, lg, () => stroke(ctx, lg.map(([x, y]) => [x + 2, y]), 'rgba(20,12,6,0.2)', 3));
    }
    // むこうがわの えりかざりの とげ（すこし ずれて 見える）
    for (const [a, b] of STYRACO_SPIKES.slice(1, 4)) spike(ctx, [a[0] + 2.6, a[1] + 1.4], [b[0] + 4.4, b[1] + 3.2], 3.2, '#5a3a24', edge, { bend: 0.03 });
    // 手前の からだ
    const body = blob(STYRACO.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, 2, 22, ['rgba(226,204,166,0)', 'rgba(226,204,166,0.5)', 'rgba(226,204,166,0)']);
      ctx.fillRect(-100, 2, 200, 20);
      // せなかの こい まだら と、こしの うすい たての すじ
      blotches(ctx, 4601, 15, [-36, -16, 70, -6], 'rgba(60,32,16,0.26)', { slope: 0.1 });
      bulge(ctx, 17, -9, 16, 'rgba(255,240,220,0.18)');
      bulge(ctx, -28, 0, 12, 'rgba(255,240,220,0.16)');
      ctx.fillStyle = rgrad(ctx, -6, 16, 24, ['rgba(40,22,10,0.24)', 'rgba(40,22,10,0)']);
      ctx.fillRect(-36, -8, 60, 40);
      for (const J of [STYRACO.nearF, STYRACO.nearH]) for (const [x, y, r] of [J[2], J[3]]) stroke(ctx, [[x - r * 0.8, y - 1.8], [x, y - 0.8], [x + r * 0.8, y - 2]], 'rgba(50,28,14,0.35)', 0.5);
      bulge(ctx, -56, 11, 6, 'rgba(255,240,220,0.2)');
    });
    pebbles(ctx, body, 4602, { dens: 50, r: 0.75, dark: 'rgba(40,20,8,0.24)' });
    volume(ctx, body, { dark: 0.16, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // 手前の えりかざりの 長い とげ（えりかざりの 下に つけねを かくす）
    for (const [a, b] of STYRACO_SPIKES) {
      const pts = spike(ctx, a, b, 4.2, lgrad(ctx, a[0], a[1], b[0], b[1], ['#8a6444', '#c8a884', '#e8d6b8']), edge, { bend: 0.04 });
      within(ctx, pts, () => stroke(ctx, [a, [a[0] + (b[0] - a[0]) * 0.7, a[1] + (b[1] - a[1]) * 0.7]], 'rgba(255,248,230,0.3)', 0.8));
    }
    // えりかざり（ふちに 小さな かぎ。こい あかちゃ色に うすい ふち）
    const fr = STYRACO_FRILL;
    frillBumps(ctx, fr, 1, fr.length - 3, 2, '#8a5a38', edge);
    shape(ctx, fr, lgrad(ctx, -58, 4, -30, -17, ['#5e3a22', '#7a4c2e', '#8e6040']), null);
    within(ctx, fr, () => {
      stroke(ctx, fr.slice(1, fr.length - 2), 'rgba(236,210,170,0.4)', 2.2);
      blotches(ctx, 4603, 6, [-50, -12, -30, 0], 'rgba(40,22,10,0.3)', { rx: [1.6, 2], ry: [1, 1] });
      bulge(ctx, -42, -8, 10, 'rgba(255,240,220,0.2)');
      stroke(ctx, [[-56, 3], [-46, 6.4], [-36, 5]], 'rgba(30,16,8,0.3)', 3);
    });
    openEdge(ctx, fr, 0, fr.length - 3, edge, 0.6);
    // はなの 上の 長い つの（まっすぐ 上へ。すこし 前へ）
    const horn = spike(ctx, [-75.6, 5.6], [-81.4, -17.4], 6.4, lgrad(ctx, -82, -17, -74, 6, ['#6a5440', '#c8b490', '#e0d0b0']), edge, { bend: -0.02 });
    within(ctx, horn, () => stroke(ctx, [[-75.4, 3], [-78, -6], [-80.2, -13]], 'rgba(255,250,236,0.35)', 0.8));
    // 目の 上の 小さな こぶ と ほおの 小さな つの
    spike(ctx, [-61.4, 1.6], [-63.6, -2.6], 3, '#a07a56', edge);
    spike(ctx, [-53, 16.4], [-49.6, 20.2], 3, '#a07a56', edge);
    // くちばし と 口の 線
    const beakU = [[-77, 9.6], [-82, 10.4], [-85.8, 12.4], [-87.4, 15.4, 1], [-84, 14.4], [-80, 14], [-76, 14.4]];
    shape(ctx, beakU, lgrad(ctx, -87, 10, -76, 15, ['#2e2418', '#50402e']), edge, 0.45);
    stroke(ctx, [[-76, 14.4], [-70, 14], [-64.6, 13]], 'rgba(30,18,10,0.8)', 0.6);
    shape(ctx, [[-83.6, 15.4], [-80, 16.4], [-76, 16.2], [-78, 17.2], [-82, 17]], '#3a2c1e', edge, 0.4);
    shape(ctx, ell(-77.6, 8.4, 1.3, 0.85, 10, 0.4), 'rgba(24,14,8,0.85)', null);
    dinoEye(ctx, -62, 4.4, 1.25, { iris: '#a0622a' });
    hoofNails(ctx, STYRACO.nearF, 3, 2.5, '#4a3424');
    hoofNails(ctx, STYRACO.nearH, 3, 2.9, '#4a3424');
  },
};

// ---------- プロトケラトプス（真横・左むき・あるく すがた） ----------
// 資料の 数字（全長 L ＝ 165 として 描く。1m ≒ 90）: 全長 1.8m（ヒツジ くらい）、こしの 高さ 60cm。あたまは からだに くらべて とても 大きい
// （えりかざり まで L の 1/3 ちかく）。つのは ない（はなの 上に 小さな こぶ）。えりかざりは うしろ上へ のび（2つの あなは ひふで おおわれて 見えない）、
// ふちは なめらか。ほおの ほねが 外へ はりだす。くちばしは オウムの ような かぎ形。しっぽは 長めで ふかく、まんなかの 上の ふちが 高く もりあがる。
// あしは 4本ゆび・5本ゆびの 平たい つめ。すなの 色の からだに こい まだら（さばくの ゴビに すむ）
const PROTO = (() => {
  const nearF = ikLeg([-20, 7, 6.4], [13, 10.5, 4], [4.8, 3.8, 3.6], -24, 4, 1);
  const farF = ikLeg([-16, 6, 5.6], [13, 10.5, 4], [4.4, 3.4, 3.2], -8, -14, 1);
  const nearH = ikLeg([17, -1, 9], [18, 15, 6], [6, 4.4, 3.6], 9, -16, -1);
  const farH = ikLeg([21, -2, 8.2], [18, 15, 6], [5.6, 4, 3.4], 28, 2, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [3, 2, 22, 15, -0.08] }, // どう（ずんぐり みじかい）
      { e: [17, -3, 12.4, 12], k: 8 }, // こし
      { e: [-16, 5, 11.4, 12], k: 7 }, // かた・むね
      { e: [3, 8.6, 17, 8.6], k: 6 }, // おなか
      ...chain([[-24, 4, 9.4], [-33, 3, 9]], 4), // くび
      { e: [-46, 2.6, 14, 11.6, 0.25], k: 5 }, // ずがいこつ（大きい）
      { e: [-45, 13.4, 8.4, 6.4], k: 3 }, // ほおの はりだし
      { e: [-63, 7.6, 12, 9.8, 0.3], k: 4 }, // ふかい はなさき
      // しっぽ（ふかく、まんなかの 上が もりあがる）
      { c: [26, -3, 10, 42, -3, 8], k: 7 },
      ...chain([[42, -3, 8], [57, 1, 5.8], [70, 6, 3.4], [81, 9.6, 1.1]], 0.8),
      { e: [46, -8.4, 13, 4.6, 0.12], k: 4 }, // しっぽの 上の もりあがり
      ...chain(nearF, 4), padFoot(nearF, 5.2, 2.8),
      ...chain(nearH, 4), padFoot(nearH, 6.2, 3),
      { e: [nearH[1][0] + 3, nearH[1][1] - 2, 7.4, 10.6, -0.3], k: 5 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 4.8, 2.6), ...chain(farH, 3), padFoot(farH, 5.8, 2.8), FLAT],
  };
})();
// （ずがいこつの 上の ふちから そのまま うしろ上へ のびる いた。前の ふちは 目の うしろ上から はじまる）
// （うしろの ふちは かたの 上に のる。くびと えりかざりの あいだに すきまを 作らない）
const PROTO_FRILL = [[-51, -6.4], [-47, -13], [-40.6, -19.6], [-32.6, -24.8], [-24.6, -27.6], [-18, -27], [-14, -22.6], [-12.4, -16], [-12.8, -9.4], [-16.4, -4.4], [-23.6, -1], [-31, 1.2], [-38, 2.4], [-45, 1.6]];
const protoceratops = {
  group: 'protocerat', level: 2, similar: ['triceratops', 'psittacosaurus', 'styracosaurus'],
  box: [-80, -30, 84, 42],
  draw(ctx) {
    const edge = '#30261a';
    const skin = ['#8a6a46', '#a6845a', '#c2a276', '#e6d2ac'];
    groundShadow(ctx, -32, 40);
    for (const lg of blob(PROTO.far, { all: true })) {
      shape(ctx, lg, vgrad(ctx, 0, 40, ['#6e543a', '#604830', '#523e28']), edge, 0.5);
      within(ctx, lg, () => stroke(ctx, lg.map(([x, y]) => [x + 2, y]), 'rgba(24,16,8,0.2)', 3));
    }
    const body = blob(PROTO.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, 2, 20, ['rgba(240,226,196,0)', 'rgba(240,226,196,0.55)', 'rgba(240,226,196,0)']);
      ctx.fillRect(-100, 2, 200, 18);
      // せなかと しっぽの こい まだら（すなの 上の かげの ような 茶色）
      blotches(ctx, 4701, 22, [-22, -14, 76, 0], 'rgba(92,62,32,0.32)', { rx: [1.4, 2.6], ry: [0.9, 1.1], slope: 0.08 });
      bulge(ctx, 18, -6, 14, 'rgba(255,248,230,0.2)');
      bulge(ctx, -14, 0, 11, 'rgba(255,248,230,0.16)');
      ctx.fillStyle = rgrad(ctx, 2, 15, 18, ['rgba(50,34,18,0.22)', 'rgba(50,34,18,0)']);
      ctx.fillRect(-20, -6, 46, 34);
      for (const J of [PROTO.nearF, PROTO.nearH]) for (const [x, y, r] of [J[2], J[3]]) stroke(ctx, [[x - r * 0.8, y - 1.6], [x, y - 0.8], [x + r * 0.8, y - 1.8]], 'rgba(60,40,20,0.35)', 0.45);
      // ほおの はりだしの 光 と はなの こぶ の 光
      bulge(ctx, -45, 12, 6.4, 'rgba(255,248,230,0.24)');
      bulge(ctx, -61, -0.6, 5, 'rgba(255,248,230,0.22)');
    });
    pebbles(ctx, body, 4702, { dens: 60, r: 0.6, dark: 'rgba(60,40,16,0.22)' });
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // えりかざり（つのは ない。ふちは なめらかで うすい ふちどり）
    const fr = PROTO_FRILL;
    shape(ctx, fr, lgrad(ctx, -48, -4, -18, -27, ['#a07e56', '#b8946a', '#c8a67c']), null);
    within(ctx, fr, () => {
      stroke(ctx, fr.slice(1, fr.length - 2), 'rgba(90,62,32,0.45)', 2.6);
      // ひふで おおわれた あなの あたりの うすい くぼみ
      shape(ctx, ell(-24, -14, 5.6, 4.4, 14, -0.6), 'rgba(110,78,44,0.2)', null);
      blotches(ctx, 4703, 5, [-36, -20, -16, -6], 'rgba(92,62,32,0.3)', { rx: [1.2, 1.6], ry: [0.8, 0.8] });
      bulge(ctx, -30, -16, 10, 'rgba(255,248,230,0.22)');
      stroke(ctx, [[-46, 0], [-38, 2.6], [-28, 1.4]], 'rgba(40,26,12,0.3)', 3);
    });
    openEdge(ctx, fr, 0, fr.length - 3, edge, 0.6);
    // はなの 上の 小さな こぶ（つのでは ない）
    const bump = [[-67.2, -0.2], [-65.2, -2], [-61.6, -3], [-57.4, -2.6], [-54.4, -0.8], [-53.6, 0.6]];
    shape(ctx, bump, '#b09068', null);
    openEdge(ctx, bump, 0, bump.length - 1, edge, 0.5);
    // くちばし（オウムの ような かぎ形）と 口の 線
    const beakU = [[-67.6, 5.6], [-72.4, 6.6], [-76.4, 8.8], [-78.4, 12.6, 1], [-74.6, 11.6], [-70.6, 11.2], [-66.6, 11.6]];
    shape(ctx, beakU, lgrad(ctx, -78, 6, -66, 12, ['#2e2418', '#544632']), edge, 0.45);
    stroke(ctx, [[-66.6, 11.6], [-59, 11.6], [-52, 11]], 'rgba(30,20,10,0.8)', 0.6);
    shape(ctx, [[-74.6, 12.6], [-70.6, 13.6], [-66.6, 13.4], [-68.6, 14.6], [-72.6, 14.4]], '#3a2e20', edge, 0.4);
    shape(ctx, ell(-67.6, 3.4, 1.3, 0.9, 10, 0.4), 'rgba(30,20,10,0.8)', null);
    dinoEye(ctx, -48, -1, 1.45, { iris: '#7a5a2a' });
    hoofNails(ctx, PROTO.nearF, 3, 2, '#5a4632', { h: 0.7 });
    hoofNails(ctx, PROTO.nearH, 3, 2.4, '#5a4632', { h: 0.7 });
  },
};

// ---------- プシッタコサウルス（真横・左むき・2本あしで あるく） ----------
// もと: ティラノサウルス（dino2.js）の 2本あしの 組み方。資料の 数字（全長 L ＝ 165 として 描く。1m ≒ 82）: 全長 2m。2本あしで あるく つのりゅうの なかま。
// あたまは みじかく 高い 箱形で、オウムの ような くちばし。えりかざりも 頭の つのも ない。ほおの ほねが 外へ とがって つきでる（ほおの つの）。
// うでは みじかく ゆびは 4本。すねは ももより 長い。しっぽは 長く（L の 1/2）、つけねの 上に 長く かたい けの ような とげ（えだ）が 1れつに ならぶ。
// 色は 化石から わかった「せなかが こく おなかが うすい」ぬり分け（森の 中の やわらかい 光に あう）
const PSITTA = (() => {
  const hip = [-4, -5, 8.4];
  const nearH = ikLeg(hip, [16.4, 19.6, 9.8], [5.2, 3.2, 2.6], -16, -20, -1);
  const farH = ikLeg([-1, -6, 7.4], [16.4, 19.6, 9.8], [4.8, 3, 2.4], 0, -30, -1);
  return {
    nearH, farH,
    body: [
      { e: [-72, -16, 9, 8.6, 0.1] }, // 箱形の あたま
      { e: [-79.4, -13.6, 6, 7], k: 3 }, // ふかい はなさき
      { e: [-73.6, -8.6, 8, 4.2], k: 2 }, // 下あご
      ...chain([[-65, -15, 6.2], [-57, -11, 7.2], [-49, -6.4, 9]], 4), // くび
      { e: [-40, -1.6, 11.4, 10.6, 0.2], k: 7 }, // むね
      { e: [-24, -3, 18, 11.6], k: 7 }, // どう
      { e: [-26, 2.4, 12.6, 7.6], k: 5 }, // おなか
      { e: [-4, -8.6, 11, 9], k: 7 }, // こし
      { c: [4, -9.4, 9.4, 20, -10, 7.6], k: 6 }, // しっぽ（長い）
      ...chain([[20, -10, 7.6], [40, -9.2, 5.4], [58, -7, 3.6], [74, -4.6, 2.2], [88, -2.4, 0.8]], 0.8),
      { e: [-6, 4, 8.6, 11.4, 0.25], k: 5 }, // もも
      ...chain(nearH, 3),
      { e: [nearH[1][0] + 2, nearH[1][1] + 5, 4.2, 7, -0.35], k: 3 }, // ふくらはぎ
      ...hoofToes(nearH, 8),
    ],
    far: [...chain(farH, 2.6), ...hoofToes(farH, 7.6)],
  };
})();
const psittacosaurus = {
  group: 'psittaco', level: 3, similar: ['protoceratops', 'iguanodon', 'pachycephalosaurus'],
  box: [-86, -26, 90, 42],
  draw(ctx) {
    const edge = '#2a2014';
    const skin = ['#4a3624', '#6a5034', '#9a7e58', '#dccaa4'];
    groundShadow(ctx, -28, 10);
    // むこうがわの うしろあしと うで（こい 色）
    for (const lg of blob(PSITTA.far, { all: true })) shape(ctx, lg, vgrad(ctx, -6, 40, ['#4a3826', '#3e2e1e', '#342618']), edge, 0.5);
    hoofToeNails(ctx, PSITTA.farH, 7.6, '#3a2e20');
    armTube(ctx, [[-35.6, -0.6], [-34.6, 6], [-39, 10]], [3.8, 2.4, 2], '#3e2e1e', edge, { fingers: 3, fingerLen: 1.6, nail: '#2a2016' });
    // しっぽの 上の けの ような とげ（からだの うしろに つけねを かくす）
    const rq = seeded(4801);
    for (let k = 0; k < 14; k++) {
      const x = 5 + k * 2.2 + (rq() - 0.5) * 0.8;
      const y0 = -17 + Math.max(0, x - 10) * 0.035;
      const len = 7 + Math.sin((k / 13) * PI) * 6 + rq() * 1.6;
      const lean = 1.4 + k * 0.18;
      stroke(ctx, [[x, y0 + 2], [x + lean * 0.5, y0 - len * 0.55], [x + lean, y0 - len]], '#3a2a1a', 0.75);
      stroke(ctx, [[x + lean * 0.55, y0 - len * 0.6], [x + lean * 0.98, y0 - len * 0.98]], 'rgba(220,196,150,0.55)', 0.35);
    }
    // 手前の からだ
    const body = blob(PSITTA.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      // おなか・のど・しっぽの 下は うすい 色（ぬり分けの さかいは ぼかす）
      ctx.fillStyle = vgrad(ctx, -6, 12, ['rgba(232,216,180,0)', 'rgba(232,216,180,0.6)', 'rgba(232,216,180,0.1)']);
      ctx.fillRect(-100, -6, 200, 18);
      // せなかの 小さな うすい てん（ふぞろい）
      const rd = seeded(4802);
      for (let k = 0; k < 26; k++) {
        const x = -56 + rd() * 120;
        const y = -15 + rd() * 9 + Math.max(0, x - 10) * 0.04;
        shape(ctx, ell(x, y, 0.9 + rd() * 0.9, 0.6 + rd() * 0.5, 8, (rd() - 0.5) * 0.6), 'rgba(226,200,150,0.34)', null);
      }
      bulge(ctx, -4, -2, 11, 'rgba(255,244,222,0.18)');
      bulge(ctx, -73, -19, 7, 'rgba(255,244,222,0.2)');
      ctx.fillStyle = rgrad(ctx, -28, 8, 14, ['rgba(40,28,14,0.2)', 'rgba(40,28,14,0)']);
      ctx.fillRect(-44, -6, 32, 28);
      stroke(ctx, [[3, -4], [4, 4], [1, 11]], 'rgba(40,28,14,0.22)', 3);
      stroke(ctx, PSITTA.nearH.slice(1).map(([px, py, r]) => [px - r * 0.4, py]), 'rgba(255,244,222,0.2)', 1.2);
    });
    pebbles(ctx, body, 4803, { dens: 70, r: 0.42 });
    volume(ctx, body, { dark: 0.15, wide: 3.4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // ほおの とがった つの（目の 下から 外・下へ）
    spike(ctx, [-68.4, -9], [-64.4, -3.2], 3.4, lgrad(ctx, -68, -9, -64, -3, ['#8a6e4c', '#c8b08a']), edge);
    // くちばし（オウムの ような かぎ形。上が 下を つつむ）
    const beakU = [[-79.6, -19.6], [-83.6, -18.2], [-86, -14.6], [-86, -10.4, 1], [-83.4, -11.6], [-80.6, -11.4], [-78.2, -12.6]];
    shape(ctx, beakU, lgrad(ctx, -86, -19, -78, -11, ['#2a2016', '#4e4030']), edge, 0.45);
    shape(ctx, [[-82.6, -10.4], [-79.6, -9.2], [-76.6, -9.6], [-78, -8.2], [-81.4, -8.4]], '#3a2e20', edge, 0.4);
    stroke(ctx, [[-78.2, -11.8], [-73, -11.4], [-68.6, -11.8]], 'rgba(30,20,10,0.8)', 0.55);
    shape(ctx, ell(-80.4, -16.6, 0.9, 0.6, 10, 0.4), 'rgba(24,16,8,0.8)', null);
    dinoEye(ctx, -71.6, -17.4, 1.3, { iris: '#8a5a24' });
    // 手前の うで（みじかい。ゆびは 4本）
    // （かたの つけねは とうめいから はじめて からだに なじませる）
    armTube(ctx, [[-38.6, -1], [-37.8, 6.4], [-42.6, 10.6]], [4.4, 2.8, 2.2], lgrad(ctx, -38.6, -1, -42.6, 10.6, ['rgba(122,94,64,0)', 'rgba(122,94,64,0.9)', '#806446', '#9a7e5a']), edge, { fingers: 4, fingerLen: 1.8, nail: '#3a2c1c' });
    hoofToeNails(ctx, PSITTA.nearH, 8, '#5a4630');
  },
};

// ---------- パキケファロサウルス（真横・左むき・2本あしで あるく） ----------
// もと: ティラノサウルス（dino2.js）の 2本あしの 組み方。資料の 数字（全長 L ＝ 170 として 描く。1m ≒ 38）: 全長 4.5m。
// あたまの 上は あつさ 25cm の まるい ドーム（ヘルメットの よう）。ドームの うしろの まわりに こぶと みじかい とげの わ、はなさきにも 小さな こぶ。
// くびは みじかく 太い。うでは みじかく 小さな 手。しっぽは 長く 太く まっすぐ（ほねの すじで かたい）。からだは 頭骨 しか 見つかって いないので 近い なかまから。
// ドームは 角（つの）の ような うすい 色の かわで おおわれて いた かも しれない（にた なかまの 研究）→ うすい 色に した
const PACHY = (() => {
  const hip = [-6, -6, 10];
  const nearH = ikLeg(hip, [19, 18, 8.4], [6.2, 3.8, 3], -18, -22, -1);
  const farH = ikLeg([-3, -7, 8.8], [19, 18, 8.4], [5.6, 3.4, 2.7], -3, -24, -1);
  return {
    nearH, farH,
    body: [
      { e: [-70, -24.6, 10.4, 9] }, // ドーム（たかい）
      { e: [-71, -16, 11.6, 7.2, -0.05], k: 3 }, // ずがいこつの 下
      { e: [-81, -13, 6.4, 5.2, 0.12], k: 3 }, // はなさき
      { e: [-74.6, -9.4, 9, 3.8], k: 2 }, // 下あご
      ...chain([[-62, -14, 7.6], [-55, -10, 9], [-48, -5, 11]], 5), // くび（太く みじかい）
      { e: [-40, 0, 13, 12, 0.2], k: 8 }, // むね
      { e: [-23, -2, 21, 13], k: 8 }, // どう
      { e: [-26, 4, 14, 8], k: 6 }, // おなか
      { e: [-4, -9, 13, 10], k: 8 }, // こし
      { c: [4, -10, 10.4, 22, -10, 8.4], k: 7 }, // しっぽ（太く まっすぐ）
      ...chain([[22, -10, 8.4], [42, -8.6, 6], [60, -6, 4], [76, -3.4, 2.4], [90, -1.6, 0.8]], 0.8),
      { e: [-9, 4, 10, 13, 0.25], k: 6 }, // もも
      ...chain(nearH, 3),
      { e: [nearH[1][0] + 2.4, nearH[1][1] + 5.4, 4.8, 8, -0.35], k: 3 }, // ふくらはぎ
      ...hoofToes(nearH, 8.4),
    ],
    far: [...chain(farH, 2.6), ...hoofToes(farH, 8)],
  };
})();
const pachycephalosaurus = {
  group: 'pachy', level: 1, similar: ['psittacosaurus', 'iguanodon', 'triceratops'],
  box: [-90, -38, 92, 42],
  draw(ctx) {
    const edge = '#262a18';
    const skin = ['#465230', '#64704a', '#909c72', '#d6d6b0'];
    groundShadow(ctx, -30, 8);
    for (const lg of blob(PACHY.far, { all: true })) shape(ctx, lg, vgrad(ctx, -6, 40, ['#465030', '#3c4428', '#323a22']), edge, 0.5);
    hoofToeNails(ctx, PACHY.farH, 8, '#3a3c26');
    armTube(ctx, [[-35, 0.6], [-34, 7], [-38.4, 10.8]], [4.4, 2.8, 2.2], '#3c4428', edge, { fingers: 3, fingerLen: 1.5, nail: '#262a18' });
    // うしろの こぶと とげ（ドームの うしろの わ。からだの 前に 出る ぶんは あとで 描く）
    const knob = (a, b, w) => spike(ctx, a, b, w, lgrad(ctx, a[0], a[1], b[0], b[1], ['#8a8a66', '#d8d2b4']), edge);
    const body = blob(PACHY.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, -4, 14, ['rgba(224,224,190,0)', 'rgba(224,224,190,0.55)', 'rgba(224,224,190,0.05)']);
      ctx.fillRect(-100, -4, 200, 18);
      // せなかの こい たての おび（ふぞろい）
      const rb = seeded(4901);
      let x = -50;
      while (x < 86) {
        const w = 2 + rb() * 3.6;
        const d = 5 + rb() * 8 - Math.max(0, x - 40) * 0.05;
        shape(ctx, [[x - w * 0.5, -26], [x + w * 0.5, -26], [x + w * 0.3 + 1.2, -15 + d], [x - w * 0.2 + 0.8, -14 + d * 1.1]], 'rgba(36,44,20,0.3)', null);
        x += 7 + rb() * 8;
      }
      // ドーム（うすい 色の かたい かわ。てっぺんが あかるい）
      ctx.fillStyle = rgrad(ctx, -72, -29, 13, ['#f0e8d0', '#d8ccaa', 'rgba(200,188,150,0.9)', 'rgba(200,188,150,0)'], -70, -25, 0);
      ctx.fillRect(-86, -40, 32, 26);
      stroke(ctx, [[-81, -21], [-77, -17.6], [-70, -16.4], [-62.6, -18]], 'rgba(60,60,36,0.35)', 1.6); // ドームの ふちの かげ
      bulge(ctx, -5, -3, 13, 'rgba(255,250,230,0.18)');
      ctx.fillStyle = rgrad(ctx, -28, 9, 18, ['rgba(30,34,16,0.22)', 'rgba(30,34,16,0)']);
      ctx.fillRect(-48, -10, 40, 36);
      stroke(ctx, [[4, -3], [5, 6], [1, 14]], 'rgba(30,34,16,0.22)', 3.4);
      stroke(ctx, PACHY.nearH.slice(1).map(([px, py, r]) => [px - r * 0.4, py]), 'rgba(255,250,230,0.2)', 1.4);
      for (const [wx, wy] of [[-56, -6], [-53, -3]]) stroke(ctx, [[wx - 1.2, wy - 3.6], [wx, wy], [wx - 0.5, wy + 3]], 'rgba(36,44,20,0.3)', 0.5);
    });
    pebbles(ctx, body, 4902, { dens: 66, r: 0.5, dark: 'rgba(24,30,12,0.24)' });
    volume(ctx, body, { dark: 0.15, wide: 3.6, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // ドームの まわりの こぶと とげ（うしろが 長い。つけねは あたまの ふちに しずめる）
    knob([-61.4, -21.6], [-56.6, -24.2], 2.6);
    knob([-60.6, -18.4], [-55.2, -18.6], 2.6);
    knob([-61.6, -15.2], [-57, -12.6], 2.4);
    knob([-63.6, -27.4], [-61, -31.4], 2.2);
    for (const [x, y] of [[-66.4, -31.6], [-73.4, -33], [-79.6, -29.8]]) disc(ctx, x, y, 1, 'rgba(255,250,236,0.5)');
    knob([-83.4, -15.4], [-86.6, -17.4], 2);
    knob([-81, -17.6], [-82.6, -20.8], 1.8);
    knob([-78.2, -18.6], [-78.6, -21.8], 1.6);
    // 口（とじる。小さな くちばし）と はなの あな・目
    stroke(ctx, [[-86.8, -10.6], [-82, -10.8], [-76, -10.6], [-70.4, -10.8]], 'rgba(30,30,16,0.8)', 0.55);
    shape(ctx, [[-87.4, -12.8], [-86.6, -10.4], [-84, -10.2], [-84.6, -12.6]], '#3a3622', null);
    shape(ctx, ell(-84, -14.6, 0.9, 0.6, 10, 0.4), 'rgba(24,24,10,0.8)', null);
    dinoEye(ctx, -73.6, -18.4, 1.3, { iris: '#9a7a2a' });
    armTube(ctx, [[-38, 0], [-37, 7.2], [-42, 11.4]], [5, 3.2, 2.4], lgrad(ctx, -38, 0, -42, 11.4, ['rgba(116,128,90,0)', 'rgba(116,128,90,0.9)', '#7a8660', '#9aa47c']), edge, { fingers: 5, fingerLen: 1.6, nail: '#2e3020' });
    hoofToeNails(ctx, PACHY.nearH, 8.4, '#56583c');
  },
};

// ---------- パラサウロロフス（真横・左むき・4本あしで あるく） ----------
// もと: トリケラトプスの 4本あしの 組み方（あしは ikLeg）。資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 19）: 全長 9.5m。
// うしろあしが 長く、まえあしは みじかい（2本でも 4本でも あるいた）→ 4本あしで、こしが いちばん 高く かたへ 下がる すがた。くびは 上へ まがり、
// あたまの 上から 長い つつの とさか（1.6m くらい。あたまの 長さほど うしろへ つきでて くびの 上まで とどく）が うしろへ のびる。
// くちばしは カモの ような はばの ひろい くちばし。しっぽは たかさが あって 平たく（ほねの すじで かたい）、まっすぐ うしろへ。
// 手は 4本ゆびで、まんなかの 3本は ミトンの ように まとまり ひづめの ような つめ。足は 3本ゆびの ひづめ
const PARA = (() => {
  const nearF = ikLeg([-37, 11, 5.6], [10.6, 10.6, 5.4], [4, 3.3, 3], -42, 6, 1);
  const farF = ikLeg([-33, 10, 5], [10.6, 10.6, 5.4], [3.6, 3, 2.7], -27, -12, 1);
  const nearH = ikLeg([12, -6, 10], [20, 18, 7.6], [6.6, 4.4, 3.4], 6, -14, -1);
  const farH = ikLeg([15, -7, 9], [20, 18, 7.6], [6, 4, 3.1], 26, 10, -1);
  const hoofHand = (J, r) => ({ c: [J[3][0], J[3][1], J[3][2], J[3][0] - r * 1.1, G - r * 0.85, r * 0.85], k: 1.4 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [12, -10, 15, 12.4] }, // こし（いちばん 高い）
      { e: [-10, 0, 28, 14.6, -0.14], k: 9 }, // どう（かたへ 下がる）
      { e: [-32, 9, 11.6, 10.6], k: 7 }, // かた・むね
      { e: [-8, 9, 22, 9], k: 6 }, // おなか
      ...chain([[-39, 7, 8.6], [-48, 1, 7.2], [-55, -6, 6.2]], 5), // くび（上へ まがる）
      { e: [-66, -11, 10.6, 6.4, 0.14] }, // ずがいこつ
      { e: [-62, -7.4, 6.4, 5.6], k: 3 }, // ほお
      { e: [-78, -7.4, 8, 4.4, 0.12], k: 3 }, // はばの ひろい くちばしの つけね
      // しっぽ（たかさが あって まっすぐ）
      { c: [24, -10, 12.4, 44, -8, 9.2], k: 8 },
      ...chain([[44, -8, 9.2], [62, -5, 6.4], [78, -1.6, 3.8], [91, 1.4, 1]], 0.8),
      ...chain(nearF, 3), hoofHand(nearF, 3),
      ...chain(nearH, 4), ...hoofToes(nearH, 7.4),
      { e: [nearH[1][0] + 3, nearH[1][1] - 3, 8.6, 12.4, -0.3], k: 6 }, // もも
      { e: [nearH[1][0] + 2.4, nearH[1][1] + 5, 4.6, 7.6, -0.3], k: 3 }, // ふくらはぎ
    ],
    far: [...chain(farF, 2.4), hoofHand(farF, 2.7), ...chain(farH, 3), ...hoofToes(farH, 7)],
  };
})();
// 長い つつの とさか（あたまの 上から うしろへ。つけねは あたまに しずめる）
// （つけねは 目より 上の ひたい。目に かからない）
const PARA_CREST = [[-73, -16.2], [-69, -20.6], [-61.4, -23.2], [-52, -26], [-42, -29.2], [-34.6, -31.6], [-31.2, -31.4], [-30.6, -29], [-33.6, -26.8], [-43, -23.6], [-52.4, -20.4], [-59.6, -17.6], [-64, -15.2]];
const parasaurolophus = {
  group: 'hadro', level: 2, similar: ['kamuysaurus', 'iguanodon', 'pachycephalosaurus'],
  box: [-88, -34, 93, 42],
  draw(ctx) {
    const edge = '#26301e';
    const skin = ['#3e5038', '#5a7050', '#86986e', '#d4d6b0'];
    groundShadow(ctx, -48, 36);
    for (const lg of blob(PARA.far, { all: true })) {
      shape(ctx, lg, vgrad(ctx, 0, 40, ['#3e4c36', '#34402c', '#2c3624']), edge, 0.5);
    }
    hoofToeNails(ctx, PARA.farH, 7, '#3c3a2a');
    const body = blob(PARA.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, 0, 20, ['rgba(226,228,196,0)', 'rgba(226,228,196,0.55)', 'rgba(226,228,196,0)']);
      ctx.fillRect(-100, 0, 200, 20);
      // せなかから しっぽへ ななめの こい おび（ふぞろい）
      const rb = seeded(5001);
      let x = -44;
      while (x < 88) {
        const w = 2.2 + rb() * 3.4;
        const top = -26 + Math.max(0, -x - 20) * 0.5;
        const d = 7 + rb() * 9 - Math.max(0, x - 50) * 0.08;
        shape(ctx, [[x - w * 0.5, top], [x + w * 0.5, top], [x + w * 0.2 + 2.6, top + d + 8], [x - w * 0.3 + 2.2, top + d + 9]], 'rgba(26,36,20,0.3)', null);
        x += 7 + rb() * 8;
      }
      bulge(ctx, 13, -10, 15, 'rgba(255,255,236,0.18)');
      bulge(ctx, -30, 4, 10, 'rgba(255,255,236,0.14)');
      ctx.fillStyle = rgrad(ctx, -10, 14, 22, ['rgba(20,28,14,0.22)', 'rgba(20,28,14,0)']);
      ctx.fillRect(-36, -8, 52, 36);
      for (const J of [PARA.nearF, PARA.nearH]) for (const [px, py, r] of [J[2]]) stroke(ctx, [[px - r * 0.8, py - 1.6], [px, py - 0.8], [px + r * 0.8, py - 1.8]], 'rgba(26,36,20,0.35)', 0.5);
      stroke(ctx, PARA.nearH.slice(1).map(([px, py, r]) => [px - r * 0.4, py]), 'rgba(255,255,236,0.18)', 1.4);
      bulge(ctx, -66, -13, 6, 'rgba(255,255,236,0.22)');
    });
    pebbles(ctx, body, 5002, { dens: 64, r: 0.5, dark: 'rgba(20,28,12,0.24)' });
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // とさか（あかちゃ色で 先へ こく。つつの まるみの 光と、空気の とおる くだの すじ）
    const cr = PARA_CREST;
    shape(ctx, cr, lgrad(ctx, -70, -14, -31, -31, ['#8a5a3a', '#a2643e', '#7a4028']), null);
    within(ctx, cr, () => {
      stroke(ctx, [[-66, -18], [-58, -21.4], [-48, -25], [-38, -28.6], [-33.4, -30]], 'rgba(255,230,200,0.35)', 1.2);
      stroke(ctx, [[-63, -15.4], [-54, -18.6], [-44, -22.4], [-36, -25.6]], 'rgba(60,24,10,0.3)', 0.6);
    });
    openEdge(ctx, cr, 0, cr.length - 2, edge, 0.55);
    // カモの ような くちばし（はばが ひろく 平たい。先は まるい）と 口の 線
    const bill = [[-74, -10.6], [-79.6, -10.8], [-84.6, -10], [-87.6, -8], [-87.6, -5.4], [-84.4, -4.2], [-79, -4.4], [-73.4, -5]];
    shape(ctx, bill, lgrad(ctx, -88, -10, -74, -4, ['#5e5a44', '#8a8466']), null);
    openEdge(ctx, bill, 0, bill.length - 1, edge, 0.5);
    stroke(ctx, [[-87.2, -6.8], [-82, -6.8], [-76, -6.6], [-69, -6.4], [-63.4, -5.6]], 'rgba(24,30,14,0.8)', 0.55);
    shape(ctx, ell(-80.6, -9.2, 1.3, 0.7, 10, 0.1), 'rgba(24,28,12,0.75)', null);
    dinoEye(ctx, -66.6, -12.6, 1.25, { iris: '#8a6a24' });
    hoofNails(ctx, PARA.nearF, 2, 2, '#4a4632', { h: 0.8 });
    hoofToeNails(ctx, PARA.nearH, 7.4, '#5a5640');
  },
};

// ---------- カムイサウルス（真横・左むき・2本あしで あるく） ----------
// もと: パラサウロロフス（同じ ハドロサウルス科）と ティラノサウルスの 2本あしの 組み方。資料の 数字（全長 L ＝ 175 として 描く。1m ≒ 22）: 全長 8m。
// 北海道 むかわ町で 見つかった（むかわ竜）。カモの ような 平たい くちばし。とさかの ほねは 見つかって いないが、あったと すれば 頭の 上の 小さく ひくい 平たい とさか
// （つつの とさかでは ない）→ ひくい とさかに した。うしろあしは 長く、まえあしは みじかめ（2本でも 4本でも あるいた）→ 2本あしで あるく すがたに して
// パラサウロロフス（4本あし）と すがたを 分けた。しっぽは たかさが あって まっすぐ。せなかは こしが いちばん 高い
const KAMUY = (() => {
  const hip = [-2, -8, 10.4];
  const nearH = ikLeg(hip, [22, 20, 8.4], [7, 4.6, 3.6], -16, -18, -1);
  const farH = ikLeg([1, -9, 9.4], [22, 20, 8.4], [6.4, 4.2, 3.2], 2, -30, -1);
  return {
    nearH, farH,
    body: [
      { e: [-74, -20.6, 10, 6.2, 0.12] }, // ずがいこつ
      { e: [-70, -16.6, 6, 5.2], k: 3 }, // ほお
      { e: [-85, -16.6, 8.6, 4.6, 0.16], k: 3 }, // 長い はなさき（くちばしの つけね）
      ...chain([[-66, -19.4, 5.6], [-58, -15, 7], [-50, -9, 9.4]], 5), // くび（ほそめの S字）
      { e: [-42, -3, 12.4, 12, 0.25], k: 8 }, // むね
      { e: [-24, -6, 22, 13.4], k: 8 }, // どう
      { e: [-26, 1, 15, 9], k: 6 }, // おなか
      { e: [-2, -12, 14, 10.6], k: 8 }, // こし（いちばん 高い）
      { c: [8, -12, 11.4, 26, -11.6, 9.6], k: 7 }, // しっぽ（たかさが ある）
      ...chain([[26, -11.6, 9.6], [46, -10, 7], [64, -7.6, 4.6], [80, -5, 2.4], [92, -3, 0.8]], 0.8),
      { e: [-5, 2, 11, 14.6, 0.25], k: 6 }, // もも
      ...chain(nearH, 3),
      { e: [nearH[1][0] + 2.6, nearH[1][1] + 5.6, 5, 8.4, -0.35], k: 3 }, // ふくらはぎ
      ...hoofToes(nearH, 8.8),
    ],
    far: [...chain(farH, 2.6), ...hoofToes(farH, 8.4)],
  };
})();
// 頭の 上の ひくい 平たい とさか（目の 上から うしろへ。つけねは 頭に しずめる）
// （小さく ひくい。頭の てっぺんから すこし 出る くらい）
const KAMUY_CREST = [[-77.6, -24.2], [-74.6, -26], [-70.6, -26.8], [-67.2, -26.4], [-65.8, -25], [-67.4, -23.6], [-71.6, -23.4]];
const kamuysaurus = {
  group: 'hadro', level: 3, similar: ['parasaurolophus', 'iguanodon', 'ankylosaurus'],
  box: [-97, -30, 92, 42],
  draw(ctx) {
    const edge = '#2e1e14';
    const skin = ['#5e3a24', '#7e5438', '#a87e5c', '#e0caa8'];
    groundShadow(ctx, -30, 14);
    for (const lg of blob(KAMUY.far, { all: true })) shape(ctx, lg, vgrad(ctx, -6, 40, ['#56361f', '#4a2e1a', '#3e2616']), edge, 0.5);
    hoofToeNails(ctx, KAMUY.farH, 8.4, '#3e2c1e');
    armTube(ctx, [[-37.4, -2], [-35.6, 7.6], [-39.6, 16.4]], [5.4, 3.6, 3.2], '#4a2e1a', edge);
    shape(ctx, ell(-40, 17.6, 2, 1.4, 10, 0.5), '#2e2014', null);
    const body = blob(KAMUY.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, -4, 14, ['rgba(236,220,190,0)', 'rgba(236,220,190,0.55)', 'rgba(236,220,190,0.05)']);
      ctx.fillRect(-100, -4, 200, 18);
      // せなかの こい まだら（大きさ ふぞろい）
      blotches(ctx, 5101, 20, [-56, -22, 86, -12], 'rgba(56,30,14,0.3)', { rx: [2, 3.6], ry: [1.2, 1.6], slope: 0.04 });
      bulge(ctx, -3, -6, 14, 'rgba(255,244,226,0.18)');
      bulge(ctx, -76, -22, 7, 'rgba(255,244,226,0.22)');
      ctx.fillStyle = rgrad(ctx, -28, 8, 16, ['rgba(40,22,10,0.2)', 'rgba(40,22,10,0)']);
      ctx.fillRect(-46, -8, 36, 32);
      stroke(ctx, [[7, -6], [8, 4], [4, 13]], 'rgba(40,22,10,0.22)', 3.4);
      stroke(ctx, KAMUY.nearH.slice(1).map(([px, py, r]) => [px - r * 0.4, py]), 'rgba(255,244,226,0.2)', 1.4);
      for (const [wx, wy] of [[-58, -11], [-55, -8]]) stroke(ctx, [[wx - 1.2, wy - 3.4], [wx, wy], [wx - 0.5, wy + 3]], 'rgba(56,30,14,0.3)', 0.5);
    });
    pebbles(ctx, body, 5102, { dens: 64, r: 0.5, dark: 'rgba(40,20,8,0.24)' });
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // ひくい とさか
    const cr = KAMUY_CREST;
    shape(ctx, cr, lgrad(ctx, -80, -24, -65, -27, ['#9a6a46', '#b8845a']), null);
    within(ctx, cr, () => stroke(ctx, [[-76, -25.2], [-71, -26.2], [-67.6, -25.8]], 'rgba(255,240,220,0.35)', 0.7));
    openEdge(ctx, cr, 0, cr.length - 2, edge, 0.5);
    // カモの ような くちばし
    // （先へ はばが ひろがる 平たい くちばし。上と 下で こい 色）
    const bill = [[-82, -20.6], [-88, -21], [-93.4, -20.2], [-96, -17.6], [-95.6, -14.2], [-92.6, -12.4], [-87, -12.4], [-81.6, -13.2]];
    shape(ctx, bill, lgrad(ctx, -96, -20, -82, -13, ['#4e4032', '#86745e']), null);
    within(ctx, bill, () => stroke(ctx, [[-94, -19], [-90, -20.2], [-85, -20.4]], 'rgba(255,240,220,0.3)', 0.8));
    openEdge(ctx, bill, 0, bill.length - 1, edge, 0.5);
    stroke(ctx, [[-95.6, -15.6], [-90, -15.8], [-83, -15.4], [-75, -15], [-69, -14.2]], 'rgba(30,18,10,0.8)', 0.55);
    shape(ctx, ell(-89, -18.2, 1.4, 0.7, 10, 0.12), 'rgba(30,18,10,0.75)', null);
    dinoEye(ctx, -73.6, -21.2, 1.25, { iris: '#9a6a2a' });
    // 手前の まえあし（みじかめ。手は ミトンの ような 3本ゆびに ひづめ）
    // （ミトンの ような 手の 先に ひづめ）
    armTube(ctx, [[-41, -2.6], [-39.4, 8], [-43.6, 17.2]], [7, 4.4, 3.6], lgrad(ctx, -41, -2.6, -43.6, 17.2, ['rgba(140,98,66,0)', 'rgba(140,98,66,0.92)', '#946a48', '#b48c66']), edge);
    shape(ctx, [[-42.6, 17.4], [-45.8, 17.6], [-46.6, 19.6], [-44.6, 20.6], [-42.4, 19.6]], '#5e4430', 'rgba(30,18,10,0.7)', 0.4);
    hoofToeNails(ctx, KAMUY.nearH, 8.8, '#5e4430');
  },
};

// ---------- イグアノドン（真横・左むき・4本あしで あるく） ----------
// もと: トリケラトプスの 4本あしの 組み方。資料の 数字（全長 L ＝ 180 として 描く。1m ≒ 18）: 全長 9〜11m。いまの すがた: せなかは ほぼ 水平で、
// しっぽは まっすぐ うしろへ（むかしの カンガルーの ような 立ちかたでは ない）。おとなは おもに 4本あしで あるいた。うでは 長め（あしの 2/3）。
// あたまは ウマの ような 長い 形で、先に はの ない くちばし。とさかは ない。手は 5本ゆび: とがった おやゆびの とげ（上へ つきでる）、
// まんなかの 3本は ひづめの ような つめで 地面に つき、5本めは 長く よこへ。足は 3本ゆびの ひづめ
// あたま（手で 決めた りんかくを なめらかに した 多角形。blob の 部品）: 長さ 37（くちばしの 先 → ずがいこつの うしろ）。
// 目は くちばしの 先から 2/3 うしろ。はなさきは 長く ふかめで、はなの あなの 上で せなかの ふちが すこし くぼみ、その 前で すこし もりあがって
// 下むきの くちばしへ。ずがいこつの うしろ（目の うしろ）は はなさきより ふかい（高さ 17 ／ はなさき 12）
const IGUANO_HEAD = resample([
  [-54.2, -11.6], [-58.4, -14.8], [-64.6, -15.8], [-70.4, -14.6], [-75.6, -12.6], [-79, -11.4], [-83.4, -11.6], [-88, -9.6], [-90.6, -5.6],
  [-90.8, -3.2], [-89.4, -1.6], [-86, -0.2], [-80, 0.6], [-72, 1.4], [-64.6, 2.4], [-58.6, 2.4], [-55, 0], [-53.4, -5.4], [-54.2, -11.6],
], 72);
const IGUANO = (() => {
  // 手前の まえあしは 1歩 ふみだす とちゅう（手を 地面から 上げる）。おやゆびの とげが 白い 背景の 前に 見える
  const nearF = ikLeg([-36, 9, 6.6], [12.6, 10.6, 6.4], [4.8, 3.8, 3.2], -47, 52, 1, 33);
  const farF = ikLeg([-32, 8, 6], [12.6, 10.6, 6.4], [4.4, 3.4, 3], -25, -12, 1);
  const nearH = ikLeg([14, -5, 11], [20, 17, 8], [7.2, 4.8, 3.8], 8, -14, -1);
  const farH = ikLeg([17, -6, 10], [20, 17, 8], [6.6, 4.4, 3.4], 28, 8, -1);
  const hoofHand = (J, r) => ({ c: [J[3][0], J[3][1], J[3][2], J[3][0] - r * 1.2, G - r * 0.85, r * 0.85], k: 1.4 });
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [14, -9, 16, 12.6] }, // こし
      { e: [-8, -1, 28, 16, -0.1], k: 9 }, // どう（ふかい）
      { e: [-31, 6, 13, 12.6], k: 8 }, // かた・むね
      { e: [-8, 9, 22, 9.6], k: 6 }, // おなか
      // くび（あたまの 長さより ずっと ほそい。あたまとの つなぎめで くびれる）
      { c: [-41, 3, 9.4, -48.6, -1, 7], k: 5 },
      { c: [-48.6, -1, 7, -54.6, -4.2, 5.6], k: 2 },
      { p: IGUANO_HEAD, k: 2.4 }, // ウマの ような 長い あたま
      { c: [26, -9, 12, 44, -6.6, 8.4], k: 8 }, // しっぽ
      ...chain([[44, -6.6, 8.4], [62, -3, 5.6], [78, 1.4, 3.2], [90, 4.4, 1]], 0.8),
      ...chain(nearF, 3), { c: [nearF[3][0], nearF[3][1], nearF[3][2], nearF[3][0] - 3.4, nearF[3][1] + 1.8, 2.6], k: 1.4 }, // 上げた 手
      ...chain(nearH, 4), ...hoofToes(nearH, 8),
      { e: [nearH[1][0] + 3, nearH[1][1] - 3, 9, 13, -0.3], k: 6 }, // もも
      { e: [nearH[1][0] + 2.4, nearH[1][1] + 5, 5, 8, -0.3], k: 3 }, // ふくらはぎ
    ],
    far: [...chain(farF, 2.6), hoofHand(farF, 2.9), ...chain(farH, 3), ...hoofToes(farH, 7.6)],
  };
})();
const iguanodon = {
  group: 'iguano', level: 2, similar: ['kamuysaurus', 'parasaurolophus', 'psittacosaurus'],
  box: [-92, -24, 92, 42],
  draw(ctx) {
    const edge = '#242a22';
    const skin = ['#3e4a44', '#5a6860', '#84928a', '#cfd4c4'];
    groundShadow(ctx, -48, 38);
    for (const lg of blob(IGUANO.far, { all: true })) shape(ctx, lg, vgrad(ctx, 0, 40, ['#3c4640', '#323a36', '#2a302c']), edge, 0.5);
    hoofToeNails(ctx, IGUANO.farH, 7.6, '#3a3a30');
    // むこうがわの おやゆびの とげ（すこし 見える）
    spike(ctx, [IGUANO.farF[2][0] - 1.6, IGUANO.farF[2][1] + 1], [IGUANO.farF[2][0] - 5, IGUANO.farF[2][1] - 7], 3.2, '#8a8a76', edge, { bend: -0.06 });
    const body = blob(IGUANO.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, 0, 20, ['rgba(222,228,212,0)', 'rgba(222,228,212,0.5)', 'rgba(222,228,212,0)']);
      ctx.fillRect(-100, 0, 200, 20);
      // せなかの こい まだら（あみめの ように つながる ものも）
      blotches(ctx, 5201, 26, [-48, -20, 84, -6], 'rgba(30,38,32,0.28)', { rx: [1.6, 3], ry: [1, 1.4], slope: 0.06 });
      bulge(ctx, 14, -9, 16, 'rgba(250,255,246,0.16)');
      bulge(ctx, -30, 2, 12, 'rgba(250,255,246,0.14)');
      ctx.fillStyle = rgrad(ctx, -8, 14, 22, ['rgba(16,22,18,0.22)', 'rgba(16,22,18,0)']);
      ctx.fillRect(-34, -8, 52, 36);
      for (const J of [IGUANO.nearF, IGUANO.nearH]) for (const [px, py, r] of [J[2]]) stroke(ctx, [[px - r * 0.8, py - 1.6], [px, py - 0.8], [px + r * 0.8, py - 1.8]], 'rgba(24,30,26,0.35)', 0.5);
      stroke(ctx, IGUANO.nearH.slice(1).map(([px, py, r]) => [px - r * 0.4, py]), 'rgba(250,255,246,0.18)', 1.4);
      // あたまの まるみ: はなさきの 上の 光、ほお（目の 下・うしろ）の ふくらみ、下あごの すじ、くびの しわ
      stroke(ctx, [[-86, -9.2], [-80, -10.4], [-74, -11.6], [-67, -13.6]], 'rgba(250,255,246,0.3)', 1.2);
      bulge(ctx, -62, -4, 6, 'rgba(250,255,246,0.2)');
      stroke(ctx, [[-76, 0.2], [-68, 0.6], [-61, 0.4], [-57, -1.4]], 'rgba(20,26,22,0.3)', 0.6);
      ctx.fillStyle = rgrad(ctx, -56, 2, 6, ['rgba(16,22,18,0.25)', 'rgba(16,22,18,0)']);
      ctx.fillRect(-62, -4, 12, 12);
      for (const [nx, ny] of [[-51.6, -3.4], [-48.6, -1.2]]) stroke(ctx, [[nx - 1, ny - 3.2], [nx, ny], [nx - 0.4, ny + 3]], 'rgba(24,30,26,0.3)', 0.5);
      // くちばし（上: はなさきの 先を つつむ こい 色の かたい かわ。下: 下あごの 先の くちばし）。からだの りんかくの 中だけ ぬる
      shape(ctx, [[-84.6, -16], [-95, -16], [-95, -3.6], [-84.4, -3.8], [-85.6, -8], [-85.4, -12.4]], lgrad(ctx, -92, -10, -84, -6, ['#363830', '#56584a']), null);
      shape(ctx, [[-95, -3.2], [-84.6, -3.2], [-83.6, -1], [-83.4, 4], [-95, 4]], '#45463a', null);
      stroke(ctx, [[-85.4, -11.6], [-85.6, -8], [-84.4, -3.8]], 'rgba(20,24,20,0.55)', 0.5);
      stroke(ctx, [[-90.4, -7.4], [-88.4, -9.4], [-86, -10.4]], 'rgba(255,255,250,0.25)', 0.8);
    });
    pebbles(ctx, body, 5202, { dens: 60, r: 0.55, dark: 'rgba(16,22,18,0.24)' });
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // くちばし（はの ない するどい くちばし。先は こい 色）と 口の 線
    // 口の 線（くちばしの 先から ほおの 前まで。とじる）と はなの あな（くちばしの すぐ うしろ）・目
    stroke(ctx, [[-90.4, -3.4], [-86, -3.4], [-80, -2.8], [-74, -2.2], [-69.4, -1.8]], 'rgba(20,24,20,0.8)', 0.55);
    shape(ctx, ell(-81.4, -8, 2.1, 1.05, 12, -0.22), 'rgba(20,24,20,0.8)', null);
    stroke(ctx, [[-83.4, -9.6], [-81, -9.8], [-79, -9.2]], 'rgba(255,255,250,0.22)', 0.6);
    dinoEye(ctx, -66, -9.2, 1.35, { iris: '#8a6a2a' });
    // 手: おやゆびの とげ（手くびから 上・前へ）・ひづめ
    const [wx, wy] = IGUANO.nearF[2];
    const thumb = spike(ctx, [wx - 1.6, wy + 1.2], [wx - 5.6, wy - 8.6], 4, lgrad(ctx, wx - 1.6, wy + 1, wx - 5.6, wy - 8.6, ['#a8a890', '#ece8d2']), edge, { bend: -0.06 });
    within(ctx, thumb, () => stroke(ctx, [[wx - 2.2, wy - 0.4], [wx - 4.6, wy - 6]], 'rgba(255,255,250,0.45)', 0.7));
    // 上げた 手の 先の ひづめ（まんなかの 3本ゆび）
    const [hx, hy] = IGUANO.nearF[3];
    shape(ctx, [[hx - 2.4, hy + 0.4], [hx - 5.8, hy + 1.6], [hx - 6.6, hy + 3.6], [hx - 4.8, hy + 4.8], [hx - 2, hy + 4.2]], '#4a4a3c', 'rgba(20,24,20,0.7)', 0.4);
    hoofNails(ctx, IGUANO.farF, 3, 1.9, '#3a3a30', { h: 0.8 });
    hoofToeNails(ctx, IGUANO.nearH, 8, '#5a5a48');
  },
};

export const SPECIES = {
  triceratops,
  styracosaurus,
  protoceratops,
  psittacosaurus,
  pachycephalosaurus,
  parasaurolophus,
  kamuysaurus,
  iguanodon,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  triceratops: [[-78, -11], [-82, 1], [-36, -16]],
  styracosaurus: [[-79, -8], [-36, -24], [-63, -1]],
  protoceratops: [[0, 4], [-26, -14], [-74, 9]],
  psittacosaurus: [[-82, -14], [-66, -6], [20, -22], [-12, 26]],
  pachycephalosaurus: [[-72, -28], [-58, -19], [-12, 24]],
  parasaurolophus: [[-46, -25], [-82, -7], [60, -5]],
  kamuysaurus: [[-71, -25], [-90, -17], [-14, 18]],
  iguanodon: [[-47, 24], [-73, -5], [-36, 18]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
