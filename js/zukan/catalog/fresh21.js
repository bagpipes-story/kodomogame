// catalog/fresh21.js — たんすいの ずかん画（v0.54.2 で 写真と くらべて 描きなおした オニヌマエビ）
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は draw.js。

import { PI, shape, stroke, disc, within, lgrad, rgrad, seeded, snake, sprinkle } from '../draw.js';

// ---------- 部品（この ファイルだけ） ----------

const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// たくさんの みじかい 線を 1つの パスで 描く（1本ずつ 描くと おそい）
function lines(ctx, segs, color, w) {
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// たくさんの 点を 1つの パスで ぬる
function specks(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// 点を まわして ずらす 関数を 作る（ctx.rotate は 使わない きまり。かたむけた すがたは 点を じぶんで まわす）
function spin(ang, ox = 0, oy = 0) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return (p) => (p.length > 2 ? [ox + p[0] * c - p[1] * s, oy + p[0] * s + p[1] * c, p[2]] : [ox + p[0] * c - p[1] * s, oy + p[0] * s + p[1] * c]);
}

// 表（[位置, 値] の ならび）を なめらかに 読む。せなかと おなかの ふちを 写真の 寸法の まま 書くため
function curve(table) {
  const n = table.length;
  const m = table.map((p, i) => {
    const a = table[Math.max(0, i - 1)];
    const b = table[Math.min(n - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > table[i + 1][0]) i++;
    const [x0, y0] = table[i];
    const [x1, y1] = table[i + 1];
    const h = x1 - x0;
    const t = Math.max(0, Math.min(1, (x - x0) / h));
    const t2 = t * t;
    const t3 = t2 * t;
    return y0 * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + y1 * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}

// ---------- オニヌマエビ ----------
// 写真 16まいを はかった 数（L = ひげの つけねの ふしの 先から おの 先まで。この 絵では 204）:
//   高さ = L ÷ 4.7〜5.4（いちばん 高いのは 前から 4わりの ところ。うしろへ ゆっくり 細く なる）／ こうら = L の 0.33〜0.35／
//   目の さしわたし = L の 0.03〜0.04／ 目の ところの あたまの 高さ = L の 0.08／ つのは 目より すこし 先まで（ひげの つけねの ふしの とちゅう）／
//   せなかの すじ = 高さの 0.2／ いちばん 太い 3ばんめの あし = 高さの 0.2。
//   あしは こうらの うしろはんぶんの 下から 出て、ももは からだに そって 前へ むく。いちばん うしろの あしだけ うしろへ のびる／
//   おうぎの 毛 = L の 0.08（ひらいた さしわたしは 0.16。この 絵では いちばんの 見分けどころ なので 1わり 大きく）
// まえの 絵は「太く まがった からだ・よこじま・かいがらの ような おうぎ」で ザリガニに 見えた。
// なので あたまから おの つけねまでを 1つの 表（BACK と BELLY）で 書き、1つづきの 形で ぬる。
// 顔を べつの 部品に すると、おめんや くちばしに 見える
const TILT = 0.47; // 27度。あたまが 左上・おが 右下（ななめの 石に つかまる 写真の かたむき）
const R = spin(TILT);
const L = (pts) => pts.map(R);
const BACK = curve([[-11.6, 7.4], [-9.6, 5.2], [-5, 4], [1, 3.4], [7, 2.8], [10.4, 0.6], [14, -2.6], [22, -5.4], [35, -8.6], [50, -11.6], [65, -13.5], [80, -14.2], [95, -13.6], [110, -11.7], [125, -8.4], [139, -4], [150, 0.2], [162, 2.9]]);
const BELLY = curve([[-11.6, 9], [-8.6, 11.4], [0, 12.4], [7, 12.9], [13, 13.8], [18, 16], [24, 18.8], [32, 21.4], [42, 23.4], [54, 24.5], [66, 24.9], [80, 24.6], [96, 23], [112, 20], [126, 16.4], [139, 12.6], [150, 9.4], [162, 8.3]]);
const CREAM = '#fbe6c2'; // せなかの すじと つの（1本に つながって 見える ように 同じ 色）
const EDGE = '#5e2410';
const SEAMS = [66, 83, 99, 114, 128, 141]; // ふしの さかい（こうらの うしろ → 6ばんめの ふし）
// わきの 板の 下の ふちは、ふしごとに ごく ひくい まるみ（よろいの ように 出っぱらせない）
const belly = (s) => {
  let y = BELLY(s);
  for (let i = 0; i < SEAMS.length - 1; i++) {
    const [a, b] = [SEAMS[i], SEAMS[i + 1]];
    if (s > a && s < b) y += 1.3 * Math.sin((PI * (s - a)) / (b - a));
  }
  return y;
};
// ふしの さかいの 線: せなかから おなかへ むかって うしろへ ふくらむ
const seam = (s, g) => s + 2.2 * Math.sin(Math.min(1, g) * PI);
// からだの 上の 場所: s = 前 → うしろ、g = せなか 0 → おなか 1
const at = (s, g) => {
  const a = BACK(s);
  return R([s, a + (BELLY(s) - a) * g]);
};
const along = (g, s0, s1, n = 26) => Array.from({ length: n + 1 }, (_, i) => {
  const s = s0 + ((s1 - s0) * i) / n;
  return at(s, typeof g === 'function' ? g(s) : g);
});
const belt = (g0, g1, s0 = -11, s1 = 162) => along(g0, s0, s1).concat(along(g1, s0, s1).reverse());

const K = 0.88; // ぜんたいの 大きさ。はこを ほかの エビと 同じ くらい（はば 200）に そろえる
const MID = [59.7, 38]; // 絵の まんなか（ここが 0,0 に くる）

const rockShrimp = {
  group: 'crab', level: 2, similar: ['riverPrawn', 'yamatoShrimp', 'crayfish'],
  box: [-100, -60, 100, 60],
  draw(ctx) {
    ctx.save();
    ctx.scale(K, K);
    ctx.translate(-MID[0], -MID[1]);
    rocks(ctx);

    // むこうがわの あし 3本（すこし ずらして くらく）
    walkLeg(ctx, [[40, 42], [20, 52], [17, 74]], 5.6, true, 0);
    walkLeg(ctx, [[44, 46], [36, 61], [39, 77]], 4.4, true, 0);
    walkLeg(ctx, [[50, 48], [45, 63], [61, 80]], 4, true, 0);

    // むこうがわの うでと おうぎ（うでは こうらの 前の 下の ふちから 出す。目の 下から 出すと ほおから はえて 見える）
    fanArm(ctx, [[26, 31], [0, 24.6], [-14, 18.6]], [-36, 11.4], { r: 18.5, w: 3.4, aim: 3.5, face: 1.2, cup: 1.42, n: 92, far: true, seed: 2101 });
    fanArm(ctx, [[30, 38], [-1, 45.6], [-17, 45.6]], [-35, 47.4], { r: 19, w: 3.4, aim: 3.05, face: 0.62, cup: 1.2, n: 84, far: true, seed: 2102 });

    // てまえの あし 3本。3ばんめ（いちばん 前）が いちばん 太い
    walkLeg(ctx, [[45, 46], [49, 62.4], [75, 81.6]], 4.6, false, 2111);
    walkLeg(ctx, [[46, 46], [29, 60], [27, 76]], 4.9, false, 2112);
    walkLeg(ctx, [[42, 41], [12.4, 53.6], [8.4, 74]], 9, false, 2113);

    // てまえの うでと おうぎ（からだより 先に 描いて つけねを かくす）
    fanArm(ctx, [[28, 34], [12, 35.6], [4, 34.6]], [-8.6, 32.6], { r: 20, w: 4, aim: 3.2, face: 0.3, cup: 0.9, n: 66, seed: 2103 });
    fanArm(ctx, [[34, 40], [5, 49], [-3, 54.6]], [-13.4, 63.4], { r: 19.5, w: 4, aim: 2.5, face: 0.85, cup: 1.3, n: 92, seed: 2104 });

    tailFan(ctx);
    // みじかい ひげ 2本。ふしの 先から 出す（おうぎに かからない ように 上へ むける）
    feeler(ctx, [R([-3.6, 7]), R([-9, 5.4]), [-16, -8], [-24.6, -17]], 1.9, '#8e3418');
    feeler(ctx, [R([-3.6, 6]), R([-8, 4]), [-11.4, -9], [-12, -20]], 1.9, '#a5441f');

    // からだ: あたまの 先から おの つけねまで 1つづき
    // 前の はし: 上の ふしの 先が すこし 出て、下の 板が ななめに ひっこむ（きれこみを 入れると 口に 見える）
    // （前へ 長く 出すと 馬や アリクイの はなに 見えるので、つのの 先より 少しだけ 前で おわらせる）
    const tip = [[-4.6, 11.2], [-6.6, 9.4], [-7.4, 7.2]];
    const top = [];
    const bot = [];
    for (let s = -6; s <= 162; s += s < 20 ? 2 : 4) {
      top.push([s, BACK(s)]);
      bot.push([s, belly(s)]);
    }
    const body = L([...tip, ...top, [160.6, 5.6, 1], ...bot.slice(1).reverse()]);
    shape(ctx, body, lgrad(ctx, ...R([80, -16]), ...R([80, 25]), ['#c0481f', '#cc5222', '#d9632a', '#de7432', '#cb5a28']), null);
    within(ctx, body, () => bodyPattern(ctx));
    stroke(ctx, L([...top.slice().reverse(), ...tip.slice().reverse(), ...bot.slice(1, -1)]), EDGE, 0.75);
    telson(ctx);
    face(ctx);
    ctx.restore();
  },
};

function feeler(ctx, pts, w, color) {
  shape(ctx, snake(pts, [w, w * 0.8, w * 0.6, w * 0.42, w * 0.2], 60).outline, color, null);
}

// あるく あし: J = [つけね, ひざ, 足の 先]。ももは 太く、ひざから 先は 細く なって 小さな つめで おわる
function walkLeg(ctx, J, w, far, seed) {
  const [a, b, c] = J;
  // ひざは かどを とって まげる（1点で まげると 針金に 見える）
  const A = snake([a, mix(a, b, 0.5), mix(b, a, 0.13), mix(mix(a, c, 0.5), b, 0.93), mix(b, c, 0.2), mix(b, c, 0.6), c], [w * 0.85, w, w * 1.04, w * 0.96, w * 0.8, w * 0.74, w * 0.62, w * 0.38], 44);
  const d = Math.hypot(c[0] - b[0], c[1] - b[1]);
  stroke(ctx, [c, [c[0] + ((c[0] - b[0]) / d) * 1.9, c[1] + ((c[1] - b[1]) / d) * 1.9]], '#4a1e10', far ? 0.7 : 1, false);
  shape(ctx, A.outline, far ? '#cd8449' : lgrad(ctx, ...a, ...c, ['#d4622a', '#e48238', '#eb9c48', '#dc9440']), far ? '#94532e' : EDGE, far ? 0.45 : 0.6);
  if (far) return;
  within(ctx, A.outline, () => {
    // 下がわの かげと 上の 光で まるい 棒に 見せる
    stroke(ctx, A.down, 'rgba(120,40,10,0.2)', w * 0.6, false);
    stroke(ctx, A.up.map((u, i) => mix(u, A.c[i], 0.5)), 'rgba(255,232,190,0.4)', w * 0.2, false);
  });
  sprinkle(ctx, A.outline, 70, 0.24, 'rgba(130,44,14,0.5)', seed);
  // ふしの さかいと、先の ふしの 下がわの 小さな とげ（つるつるの 管だと 竹うまに 見える）
  for (const i of [21, 27, 39]) stroke(ctx, [A.up[i], mix(mix(A.up[i], A.down[i], 0.5), A.c[i + 1], 0.8), A.down[i]], 'rgba(94,36,16,0.6)', 0.5);
  const back = c[0] > b[0] ? A.up : A.down;
  const front = c[0] > b[0] ? A.down : A.up;
  const spines = [];
  for (let i = 28; i < 42; i += 2) spines.push([front[i], [front[i][0] + (front[i][0] - back[i][0]) * 0.26, front[i][1] + (front[i][1] - back[i][1]) * 0.26 + 0.7]]);
  lines(ctx, spines, 'rgba(94,36,16,0.75)', 0.4);
}

// おうぎの 手: 太い うで → 短い 手くび → 細い つぼみの ような 手 → 先から ひろがる 毛。
// ゆびを 大きく 描くと はさみに 見えるので 描かない。
// 毛は「じょうご」の 形に ひらくと 考えて、むきを かえて うつす:
//   aim = じょうごの むく 方向／ face = こちらへ むく 角度（0 = 真横・1.57 = 正面）／ cup = ひらく 角度。
// 4つとも 正面の まるに すると タンポポの わた毛を もって いる ように 見えるので、1つずつ ちがう むきに する
function fanArm(ctx, [root, elbow, wrist], hub, { r, w, aim, face, cup, n, far = false, seed }) {
  const rnd = seeded(seed);
  const edge = far ? '#94532e' : EDGE;
  const line = far ? 0.45 : 0.55;
  // ふしごとに べつの 形に する（1本の 管だと 棒に 見える）。先の 太い ふしが つぎの ふしを つつむ
  const palm = snake([wrist, mix(wrist, hub, 0.5), hub], [w * 0.6, w * 1.1, w * 1.05, w * 0.66, w * 0.16], 18);
  shape(ctx, palm.outline, far ? lgrad(ctx, ...wrist, ...hub, ['#dc9a55', '#c98a4c']) : lgrad(ctx, ...wrist, ...hub, ['#e8842f', '#f2a344', '#d98a3e']), edge, line);
  const fore = snake([elbow, mix(elbow, wrist, 0.5), wrist], [w * 0.7, w * 0.95, w * 1.1], 12);
  shape(ctx, fore.outline, far ? '#cd8449' : '#df742f', edge, line);
  const arm = snake([root, mix(root, elbow, 0.5), elbow], [w * 0.95, w * 1.15, w * 1.2], 14);
  shape(ctx, arm.outline, far ? '#cd8449' : lgrad(ctx, ...root, ...elbow, ['#cf5c26', '#e27c36']), edge, line);
  if (!far) for (const s of [arm, fore, palm]) stroke(ctx, s.up.slice(1, -1).map((u, i) => mix(u, s.c[i + 1], 0.55)), 'rgba(255,226,180,0.45)', w * 0.2, false);

  const F = spin(aim, hub[0], hub[1]);
  // 手の がわは すこし あける（毛が 手に かぶると ブラシに 見える）
  const home = Math.atan2(wrist[1] - hub[1], wrist[0] - hub[0]) - aim;
  const hair = [];
  for (let i = 0; i < n; i++) {
    const turn = (PI * 2 * (i + rnd() * 0.5)) / n;
    const wide = cup * (1 - 0.42 * rnd() ** 2);
    const len = r * (0.93 + rnd() * 0.1);
    // v = 根もと 0 → 先 1。根もとで ひろく、先で すこし 内がわへ まがる
    const p = (v) => {
      const a = wide * (1.16 - 0.16 * v);
      const q = turn + 0.3 * (1 - v);
      const along = Math.cos(a) * Math.cos(face) - Math.sin(a) * Math.cos(q) * Math.sin(face);
      return [along * len * v, Math.sin(a) * Math.sin(q) * len * v];
    };
    const tip = p(1);
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(tip[1], tip[0]) - home), Math.cos(Math.atan2(tip[1], tip[0]) - home)));
    if (off < 0.42) continue;
    // 根もとの 位置を ばらす（ぜんぶ 1点から 出すと、まんなかが 茶いろの かたまりに なる）
    const from = 0.34 * rnd();
    hair.push([0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => F(p(from + (1 - from) * v))));
  }
  // 毛は 細く うすい 茶いろの 線の まま 見せる（写真では ほとんど 白いが、白い カードの 上で 見える こさに する）。
  // 根もとを こく すると、まんなかに 黒い 玉が あるように 見える
  lines(ctx, hair, far ? '#d0ab7c' : '#c4965c', 0.3);
}

// おの 板 1まい: 先の とがった 細い 板。y0・h0 = つけねの 高さと はばの はんぶん、ang = ひらく 角度
function blade(ctx, y0, h0, ang, len, wid, fill, open = false) {
  const s0 = open ? 1 : -3;
  const Q = spin(ang, 156, y0);
  const b = L([[s0, -h0], [len * 0.35, -wid], [len * 0.7, -wid * 0.8], [len * 0.92, -wid * 0.36], [len, 0, 1], [len * 0.9, wid * 0.5], [len * 0.66, wid], [len * 0.35, wid], [s0, h0]].map(Q));
  shape(ctx, b, fill, open ? null : EDGE, 0.5);
  if (open) stroke(ctx, b, EDGE, 0.5);
  within(ctx, b, () => {
    stroke(ctx, L([[0, 0], [len * 0.92, 0]].map(Q)), 'rgba(110,40,16,0.4)', 0.5);
    const hair = [];
    for (let i = -4; i <= 4; i++) hair.push([R(Q([len * 0.8, i * wid * 0.17])), R(Q([len * 0.98, i * wid * 0.2]))]);
    lines(ctx, hair, 'rgba(110,40,16,0.35)', 0.35);
  });
}

// おの うちわ（とじぎみ）の 赤い 板。からだより 先に 描き、つけねを からだの はしに かくす
function tailFan(ctx) {
  const red = lgrad(ctx, ...R([154, 4]), ...R([192, 8]), ['#cc5a24', '#dd7636', '#d67440', '#ae5029']);
  blade(ctx, 4.9, 1.8, 0, 33, 3.4, red);
  blade(ctx, 5.6, 3, 0.25, 34, 3.9, red);
  blade(ctx, 5.4, 2.4, 0.15, 38, 4, red);
}

// まんなかの 板。せなかの 明るい すじの つづきに 見せるため、からだの 上に かさね、つけねの ふちは ひかない
// （ふちで とめると、おが 袖から 出た 筆の ように 見える）
function telson(ctx) {
  blade(ctx, 4, 1.5, 0.1, 32, 2.6, lgrad(ctx, ...R([154, 4]), ...R([190, 8]), ['#f8dfb6', '#efbd84', '#df8f52', '#bb5c2c']), true);
}

// 顔: つの・目・ひげの つけねの ふし。りんかくは からだと 1つづきなので、中の 線は 細く うすく する
function face(ctx) {
  // ひげの つけねの ふしの さかい
  for (const [q, a, b] of [[5, 3.4, 9], [-0.6, 4, 9]]) stroke(ctx, L([[q, a], [q - 0.9, (a + b) / 2], [q, b]]), 'rgba(94,36,16,0.5)', 0.45);
  // ながい ひげ 2本: 目の 下の つけねから 前へ 出る。1本は せなかの 上へ なびき、もう1本は 前の 上へ のびる。
  // つけねを 顔の 上に かさねる（顔の 下から 出すと、あたまが ねずみの 鼻に 見える）
  // ふちどると くちびるに 見えるので、つけねは あたまと 同じ 色から だんだん こく する
  feeler(ctx, [R([-4, 9]), [-18, -1], [-34, -12.6], [-45, -26]], 1.3, '#b9552c');
  const long = snake([R([10, 11.4]), R([3, 9.9]), R([-7, 9.3]), [-18.4, 1], [-23.6, -9], [-20, -20], [-3, -27], [28, -27], [64, -15]], [2.5, 1.8, 1.25, 1, 0.9, 0.8, 0.65, 0.5, 0.3], 80);
  shape(ctx, long.outline, lgrad(ctx, ...R([10, 11.4]), ...R([-12, 9]), ['#d9682c', '#cf5d2a', '#a8482a']), null);
  stroke(ctx, long.up.slice(0, 11), 'rgba(94,36,16,0.45)', 0.4);
  stroke(ctx, long.down.slice(0, 11), 'rgba(94,36,16,0.45)', 0.4);
  // こうらの 前の ふち: 目の 下で みじかく まがって 消える（長く こく 引くと おめんの ふちに 見える）
  stroke(ctx, L([[14.6, 8.4], [15.4, 11], [17.6, 13.4]]), 'rgba(94,36,16,0.35)', 0.5);

  // 目: つのの つけねの 下の くぼみに おさまる
  const [ex, ey] = R([11.8, 4.4]);
  disc(ctx, ex, ey, 3.7, '#c9763a');
  disc(ctx, ex, ey, 3.1, rgrad(ctx, ex - 1, ey - 1.2, 4.2, ['#8a786c', '#43342b', '#1a110d']), '#1a0e0a', 0.45);
  disc(ctx, ex - 1.1, ey - 1.1, 0.6, 'rgba(255,255,255,0.8)');

  // つの: せなかの すじから そのまま 前へ のびる とがった 刃。目の 上を こえて 出て、
  // 下の ひげの つけねとの 間に すきまを あける（すきまが ないと、あたま ぜんたいが くちばしに 見える）
  const up = [[24, BACK(24)], [18, BACK(18)], [13, -3.1], [8, -2.9], [3, -2.1], [-3.4, 0.1, 1]];
  const low = [[0.4, 0.3], [2, 0.9, 1], [3, 0.7], [4.6, 1.2, 1], [5.6, 0.9], [8, 1.2], [13, 0.9], [18, -0.6], [24, -3, 1]];
  shape(ctx, L([...up.map((p, i) => (i ? p : [...p, 1])), ...low]), lgrad(ctx, ...R([12, -3]), ...R([12, 1.4]), ['#fff3dc', '#f6dbb0']), null);
  stroke(ctx, L([...up, ...low.slice(0, -2)]), EDGE, 0.6);
}

// からだの もよう: せなかの 太い 明るい すじ ＋ その 下の こい ふち ＋ 波の ような 細い すじ。よこじまは 作らない
function bodyPattern(ctx) {
  const rnd = seeded(2131);
  // まるみ: わきの 上に ひろい 光、おなかへ むかって かげ
  for (const k of [0, 0.025, 0.05, 0.075, 0.1]) shape(ctx, belt(0.32 + k, 0.62 - k), 'rgba(255,192,116,0.075)', null);
  for (let k = 0; k < 6; k++) shape(ctx, belt(0.74 + k * 0.045, 1.2), 'rgba(110,34,10,0.06)', null);

  // 波の すじ。まんなかが うすい 黄色、上下に こい 点が ならぶ（写真では 色の つぶが すじの ふちに あつまる）。
  // 下の すじほど 細く して、おなかの ふちまで つづける
  const dots = [];
  const dim = [];
  [0.42, 0.52, 0.615, 0.705, 0.79, 0.87, 0.94, 0.335].forEach((g, k) => {
    const s0 = [56, 18, 19, 21, 24, 28, 38, 92][k];
    const s1 = [146, 156, 156, 152, 146, 138, 124, 150][k];
    const ph = rnd() * 6;
    const wave = (s) => g + 0.012 * Math.sin(s * 0.24 + ph) + 0.005 * Math.sin(s * 0.55 + ph * 2.3);
    let run = [];
    const flush = () => {
      if (run.length > 2) {
        const w = (1.02 + rnd() * 0.3) * (k > 4 ? 0.7 : 1);
        shape(ctx, snake(run, [w * 0.3, w, w * 1.1, w * 0.9, w * 0.3], Math.max(8, run.length * 2)).outline, k % 2 ? 'rgba(255,205,118,0.85)' : 'rgba(255,214,136,0.92)', null);
      }
      run = [];
    };
    for (let s = s0; s <= s1; s += 2.4) {
      run.push(at(s, wave(s)));
      // ふしの さかいで すじを 切る（写真の とおり。切らないと からだが 1つの たねの ように 見える）
      if (SEAMS.some((q) => Math.abs(seam(q, wave(s)) - s) < 1.2)) flush();
      for (const [d, list] of [[-0.03, dots], [0.03, dots], [-0.045, dim], [0.045, dim]]) {
        for (let j = 0; j < 2; j++) {
          const q = s + rnd() * 2.4;
          list.push([...at(q, wave(q) + d + (rnd() - 0.5) * 0.012), 0.2 + rnd() * 0.2]);
        }
      }
    }
    flush();
  });
  specks(ctx, dots, 'rgba(122,32,8,0.7)');
  specks(ctx, dim, 'rgba(132,40,12,0.32)');
  // わきの まんなかの 小さな 黒い 点（ふしごとに 1つ）
  specks(ctx, [[74, 0.5], [91, 0.52], [106, 0.5], [121, 0.52], [134, 0.5]].map(([s, g]) => [...at(s, g), 0.8]), 'rgba(58,18,8,0.8)');

  // せなかの すじの 下の こい ふち: 目の うしろが いちばん 太く、うしろへ 細く、ふぞろいで とちゅうで 切れる。
  // 同じ 大きさの 波を くり返すと レースの かざりに 見える
  const edge = (s) => 0.2 + 0.012 * Math.sin(s * 0.31) + 0.01 * Math.sin(s * 0.83 + 1) + 0.03 * Math.max(0, 1 - Math.abs(s - 72) / 6);
  const thick = (s) => {
    const fade = Math.max(0, 1 - Math.max(0, s - 16) / 118);
    const bump = 0.85 + 0.2 * Math.sin(s * 0.17 + 1) + 0.2 * Math.sin(s * 0.47);
    const cut = Math.min(1, 0.25 + Math.abs(s - 57) / 5, Math.abs(s - 88) / 6, Math.abs(s - 117) / 5);
    return Math.max(0, (0.025 + 0.11 * fade ** 1.3 * Math.max(0.35, bump)) * cut);
  };
  shape(ctx, along((s) => edge(s) - 0.02, 14, 150, 60).concat(along((s) => edge(s) + thick(s) * 1.35, 14, 150, 60).reverse()), 'rgba(92,26,8,0.4)', null);
  shape(ctx, along((s) => edge(s) - 0.02, 14, 150, 60).concat(along((s) => edge(s) + thick(s), 14, 150, 60).reverse()), '#451507', null);
  // 目から 先へ つづく こい すじ
  shape(ctx, belt((s) => 0.33 + (s < 0 ? -s * 0.008 : 0), (s) => 0.5 - (s < 0 ? -s * 0.004 : 0), -10, 14), 'rgba(96,30,10,0.55)', null);
  shape(ctx, along(-0.2, -11, 162).concat(along((s) => (s < 14 ? 0.24 : edge(s)), -9, 162, 80).reverse()), CREAM, null);
  // せなかの すじの まるみ: まんなかを 明るく、下の ふちを すこし こく
  for (const g of [0.12, 0.145, 0.17]) shape(ctx, belt(g, 0.23), 'rgba(226,150,84,0.12)', null);
  for (const g of [0.1, 0.085, 0.07]) shape(ctx, belt(0.02, g), 'rgba(255,255,250,0.24)', null);

  // ふしの さかい: こうらの うしろの ふちは はっきり、ほかは わきで うすく（ぜんぶ こいと よろいに 見える）
  SEAMS.forEach((s, i) => {
    const pts = [0, 0.1, 0.2, 0.45, 0.7, 0.9, 1.1].map((g) => at(seam(s, g), g));
    const k = i ? 1 : 1.7;
    stroke(ctx, pts.map(([x, y]) => [x + 0.8, y + 0.3]), 'rgba(120,40,10,0.2)', 1.3 * k);
    stroke(ctx, pts.slice(0, 3), 'rgba(94,30,10,0.65)', 0.45 * k);
    stroke(ctx, pts.slice(2), `rgba(94,30,10,${i ? 0.42 : 0.7})`, 0.42 * k);
  });
}

// 足もとの 小石 2つ。エビより 目立たない ように 足の とどく ところだけに する。
// 1まいの 長い 石だと、いろでも かげの クイズでも ボートや サーフボードに 見える
function rocks(ctx) {
  pebble(ctx, [[52.4, 83.6], [55.6, 79.8], [62, 79], [71, 80], [79, 82.4], [84.4, 86.4], [84, 90.2], [77, 93], [66, 93.4], [56.6, 91.6], [52.6, 87.8]],
    [[53, 86], [62, 84.6], [72, 86], [86, 90]], ['#c3bcb0', '#a59d91', '#7f786f'], 2142);
  pebble(ctx, [[1.6, 79], [6, 74.6], [14, 73.2], [26, 74.6], [38, 76], [46, 79], [50, 84], [47, 89.4], [38, 93], [25, 93.4], [11, 90.6], [3, 85.4]],
    [[1, 84], [12, 80.4], [28, 81.4], [42, 84], [52, 89]], ['#b9bfc0', '#979ea1', '#6e757a'], 2144);
}

// 小石 1つ: 上の めんを 明るく（lip = 上の めんと よこの めんの さかい）、下を くらく
function pebble(ctx, pts, lip, tone, seed) {
  const [x, y] = pts[2];
  shape(ctx, pts, lgrad(ctx, x + 12, y, x + 6, y + 22, tone), '#4a4f55', 0.65);
  within(ctx, pts, () => {
    shape(ctx, [[lip[0][0] - 6, y - 8], ...lip, [lip[lip.length - 1][0] + 6, y - 8]], 'rgba(240,242,236,0.32)');
    const [a, b, c] = lip;
    stroke(ctx, [mix(a, b, 0.5), [b[0] + 3, b[1] + 5], [c[0] + 2, c[1] + 6]], 'rgba(38,44,52,0.28)', 0.5);
  });
  sprinkle(ctx, pts, 50, 0.45, 'rgba(40,46,52,0.28)', seed);
  sprinkle(ctx, pts, 22, 0.5, 'rgba(244,246,240,0.45)', seed + 1);
}

export const SPECIES = { rockShrimp };
// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。3つめの 値 ＝ 番号を 出す がわ: -1 左・1 右）
export const MARK_POINTS = {
  rockShrimp: [[-88, -18, -1], [42, 32, 1], [14, -9.7, 1], [5, 5, 1]],
};
for (const [id, sp] of Object.entries(SPECIES)) sp.marks = MARK_POINTS[id];
