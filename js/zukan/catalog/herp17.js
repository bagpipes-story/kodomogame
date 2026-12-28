// catalog/herp17.js — はちゅうるい・りょうせいるいの ずかん画（v0.55.0 で 足した カエル 3種: アフリカツメガエル・スズガエル・サンバガエル）。
// きまりは catalog/herp.js の 先頭。
// 3種とも「よこむきで すわる」いつもの りんかくに しない:
//   アフリカツメガエル ＝ まうえから 見た、あしを ひろげて およぐ すがた／スズガエル ＝ ななめ前から（2まいめは 下から 見た おなか）／
//   サンバガエル ＝ ほぼ よこの すこし 上から、おしりと うしろあしに たまごの かたまりを つけた すがた。
// 体の 比は どれも 写真を 何まいも 見くらべて はかった 数字（種類ごとの 先頭に 書いた）。写真は 形・もよう・色を たしかめる ためだけに 使い、
// すがたと むきは この 絵の ために 決めた（写真の りんかくを なぞって いない）。

import {
  PI, trace, ell, shape, stroke, disc, oval, within, lgrad, rgrad, seeded, volume, blob, snake,
} from '../draw.js';

// ---------- 3種で つかう 部品 ----------

// 芯に そった 帯
const bandOf = (spine, widths, n = 28) => snake(spine, widths, n).outline;
const mix = (a, b, t) => a + (b - a) * t;
// 重い 計算（いぼの ならび・りんかくの でこぼこ）は 1回だけ して おぼえて おく。名前（key）は 絵の 中で 1つずつ ちがう ものに する
const kept = new Map();
const keep = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
// ぼんやり ひろがる 色（まんなかが こく、ふちで きえる）
const haze = (ctx, x, y, r, rgb, a) => disc(ctx, x, y, r, rgrad(ctx, x, y, r, [1, 0.8, 0.45, 0.16, 0].map((k) => `rgba(${rgb},${a * k})`)));
// ふぞろいな まだらの 形
function patch(cx, cy, rx, ry, rot, rnd, n = 9, amp = 0.3) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + rnd() * 0.3;
    const k = 1 + (rnd() - 0.5) * 2 * amp;
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}
// あし 1本の 形（芯 [x, y, 太さの 半径] の 列 → なめらかに まがる ひとつづきの 帯）。
// 関節ごとに つつを つなぐと、ひざ・ひじに だんが 出て おもちゃの 人形に 見えるので、芯を こまかく 分けて ならす
function limbShape(joints, { cut = 7, pass = 6 } = {}) {
  let c = [];
  joints.forEach((a, i) => {
    const b = joints[i + 1];
    if (!b) { c.push(a); return; }
    for (let k = 0; k < cut; k++) c.push([0, 1, 2].map((j) => mix(a[j], b[j], k / cut)));
  });
  for (let q = 0; q < pass; q++) c = c.map((p, i) => (i === 0 || i === c.length - 1 ? p : [0, 1, 2].map((j) => (c[i - 1][j] + 2 * p[j] + c[i + 1][j]) / 4)));
  const n = c.length;
  const up = [];
  const dn = [];
  c.forEach(([x, y, r], i) => {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = ((b[1] - a[1]) / l) * r;
    const ny = (-(b[0] - a[0]) / l) * r;
    up.push([x + nx, y + ny]);
    dn.push([x - nx, y - ny]);
  });
  // はしは まるく とじる（切りっぱなしだと、からだや 足との つなぎめに 切り口が 見える）
  const cap = (i, j) => {
    const [x, y, r] = c[i];
    const a = Math.atan2(y - c[j][1], x - c[j][0]);
    return [-54, -27, 0, 27, 54].map((d) => { const f = a + (d * PI) / 180; return [x + Math.cos(f) * r, y + Math.sin(f) * r]; });
  };
  return { c, pts: [...up, ...cap(n - 1, n - 2), ...dn.reverse(), ...cap(0, 1)] };
}
// まるみ: 芯の 左上に あかるい 帯、右下に くらい 帯を、うすく 何まいも かさねる（数を へらすと すじが 見える）
const shades = new WeakMap();
function roundLimb(ctx, l, { light = 'rgba(255,250,215,0.045)', dark = 'rgba(24,18,6,0.03)', steps = 12, from = 0, taper = 4, gap = 0.08 } = {}) {
  // 帯の 形は 毎回 同じ なので、芯ごとに おぼえて おく
  if (!shades.has(l.c)) {
    const c = l.c.slice(from);
    const band = (k, w) => bandOf(c.map(([x, y, r]) => [x + r * k, y + r * k * 1.2]), c.map(([, , r], i) => r * 2 * w * Math.min(1, i / taper)), 13);
    shades.set(l.c, [
      Array.from({ length: steps }, (_, i) => band(0.62 - i * 0.012 * (12 / steps), 0.15 + i * (0.9 / steps))),
      light ? Array.from({ length: Math.ceil(steps * 0.6) }, (_, i) => band(-0.26, 0.08 + i * gap)) : [],
    ]);
  }
  const [low, high] = shades.get(l.c);
  within(ctx, l.pts, () => {
    for (const b of low) shape(ctx, b, dark, null);
    for (const b of high) shape(ctx, b, light, null);
  });
}

// 小さい いぼで びっしりの あしは すじが 目立たないので、まるみの 帯を へらして そのぶん こくする（1まいを はやく 描く ため）
const SOFT = { steps: 5, dark: 'rgba(24,18,6,0.048)', light: 'rgba(255,250,215,0.074)', gap: 0.14 };

// ななめから 見る カエル（スズガエル・サンバガエル）は、左右の あしや 目の 位置を 目分量で 決めると すぐ ゆがむ。
// からだを 立体（u ＝ 前(-)→うしろ(+)、v ＝ むこう(-)→てまえ(+)、h ＝ 高さ）で 持ち、カメラの むきで 紙の 上の 点に うつす（herp13.js の camera と 同じ 考え）。
// az ＝ 前へ まわりこむ 角度（0 ＝ 真横、90 ＝ 真正面、マイナス ＝ うしろから）、el ＝ 見おろす 角度、s ＝ 大きさ
function camera(az, el, s = 1) {
  const [ca, sa] = [Math.cos((az * PI) / 180), Math.sin((az * PI) / 180)];
  const [ce, se] = [Math.cos((el * PI) / 180), Math.sin((el * PI) / 180)];
  const P = (u, v, h = 0) => [s * (u * ca + v * sa), s * ((v * ca - u * sa) * se - h * ce)];
  // じめんの 点を 紙の 上の 場所から きめる（ゆびさきは 見える ならびで きめた ほうが、本数が かくれない）
  const G = (x, y, h = 0.8) => { const [X, Y] = [x / s, (y / s + h * ce) / se]; return [X * ca - Y * sa, X * sa + Y * ca, h]; };
  const V = [-sa * ce, ca * ce, se]; // 見る 人の ほうへ むかう むき
  // だ円の 玉（中心 u, v, h と はんけい a, b, c。7つめ ＝ 前を 上へ もちあげる 角度）の 3本の 軸（まえ・てまえ・うえ）
  const axes = ([, , , a, b, c, tip = 0]) => {
    const [ct, st] = [Math.cos((tip * PI) / 180), Math.sin((tip * PI) / 180)];
    return [[-a * ct, 0, a * st], [0, b, 0], [c * st, 0, c * ct]];
  };
  // 玉を うつした だ円（blob の 部品の 形）
  const E = (B) => {
    let [xx, xy, yy] = [0, 0, 0];
    for (const [u, v, h] of axes(B)) {
      const [x, y] = [u * ca + v * sa, (v * ca - u * sa) * se - h * ce];
      xx += x * x;
      xy += x * y;
      yy += y * y;
    }
    const m = (xx + yy) / 2;
    const d = Math.hypot((xx - yy) / 2, xy);
    const [x, y] = P(B[0], B[1], B[2]);
    return [x, y, s * Math.sqrt(m + d), s * Math.sqrt(Math.max(0, m - d)), Math.atan2(2 * xy, xx - yy) / 2];
  };
  // 玉の 面の 上の 点: th ＝ 前(0)→てっぺん(90)→うしろ(180)、ph ＝ むこう(-90)→てまえ(+90)
  const at3 = (B, x, y, z) => { const A = axes(B); return [0, 1, 2].map((i) => B[i] + A[0][i] * x + A[1][i] * y + A[2][i] * z); };
  const on = (B, th, ph) => {
    const [t, f] = [(th * PI) / 180, (ph * PI) / 180];
    return P(...at3(B, Math.cos(t) * Math.cos(f), Math.sin(f), Math.sin(t) * Math.cos(f)));
  };
  const J = (list) => list.map(([u, v, h, r]) => [...P(u, v, h), r * s]);
  // 玉の あつまりの 見えて いる 面に、ほぼ 同じ あいだで 点を ばらまく（いぼいぼ用）。gap ＝ 点の あいだ。
  // ふちに ちかい いぼは ほそく つぶれて 見える ように、面の むき（face ＝ 1 で 正面、0 で 真横。dir ＝ つぶれる むき）も 返す
  // 計算が 重いので、同じ たね（seed）の ものは 1回だけ 計算して おぼえて おく。ちがう ならびには ちがう たねを つかう
  const memo = new Map();
  const scatter = (balls, gap, seed) => {
    if (memo.has(seed)) return memo.get(seed);
    const rnd = seeded(seed);
    const out = [];
    const len2 = (q) => q[0] * q[0] + q[1] * q[1] + q[2] * q[2];
    const inv = balls.map((B) => axes(B).map((q) => { const l = len2(q); return q.map((w) => w / l); })); // 玉の なかの 座標に もどす ため
    const dot = (q, x, y, z) => q[0] * x + q[1] * y + q[2] * z;
    balls.forEach((B, bi) => {
      const [, , , a, b, c] = B;
      const n = Math.round((26 * ((a * b + b * c + a * c) / 3)) / (gap * gap));
      for (let i = 0; i < n; i++) {
        const z = 1 - (2 * (i + rnd())) / n;
        const f = i * 2.39996 + rnd() * 0.5;
        const q = Math.sqrt(1 - z * z);
        const [x1, y1] = [q * Math.cos(f), q * Math.sin(f)];
        const p = at3(B, -x1, y1, z);
        const N = [0, 1, 2].map((j) => -inv[bi][0][j] * x1 + inv[bi][1][j] * y1 + inv[bi][2][j] * z);
        const l = Math.hypot(...N);
        const face = (N[0] * V[0] + N[1] * V[1] + N[2] * V[2]) / l;
        if (face < 0.12) continue;
        if (balls.some((o, oi) => oi !== bi && inv[oi].reduce((t, w) => t + dot(w, p[0] - o[0], p[1] - o[1], p[2] - o[2]) ** 2, 0) < 0.94)) continue;
        const [x, y] = P(...p);
        if (out.some((o) => Math.hypot(o.x - x, o.y - y) < gap * s * (0.45 + 0.4 * face))) continue;
        const [nx, ny] = P(N[0] / l, N[1] / l, N[2] / l);
        out.push({ x, y, face, dir: Math.atan2(ny, nx), p, up: N[2] / l, k: rnd() });
      }
    });
    memo.set(seed, out);
    return out;
  };
  return { P, G, E, on, J, scatter, s };
}
// いぼを まとめて: list ＝ [[いぼの 場所, 半径], …]。かげ・いぼ・光を それぞれ 1つの パスに つないで 1回で ぬる（数百この いぼを 1つずつ ぬると 重い）
function warts(ctx, list, [col, dk, lt]) {
  // 光の つぶは、はんけい 0.55 より 小さい いぼでは 1ドットに ならない ので はぶく
  const pass = (color, ox, oy, kx, ky, min = 0) => {
    ctx.beginPath();
    for (const [o, r] of list) {
      if (r < min) continue;
      const rx = r * (0.35 + 0.65 * o.face) * kx;
      const [x, y] = [o.x + r * ox, o.y + r * oy];
      ctx.moveTo(x + rx * Math.cos(o.dir), y + rx * Math.sin(o.dir));
      ctx.ellipse(x, y, rx, r * ky, o.dir, 0, PI * 2);
    }
    ctx.fillStyle = color;
    ctx.fill();
  };
  pass(dk, 0.16, 0.24, 1.12, 1.12);
  pass(col, 0, 0, 1, 1);
  pass(lt, -0.28, -0.34, 0.36, 0.34, 0.55);
}
// 点が 形の 中に あるか。上に のる あしや たまごで すっかり かくれる いぼは、はじめから 描かない（1まいを はやく 描く ため）
function inside(pts, x, y) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [[ax, ay], [bx, by]] = [pts[j], pts[i]];
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) hit = !hit;
  }
  return hit;
}
const covered = (pts, x, y, r) => [0, 1, 2, 3, 4, 5].every((i) => inside(pts, x + Math.cos(i * 1.047) * r, y + Math.sin(i * 1.047) * r));
const touches = (pts, p) => p.some(([x, y]) => inside(pts, x, y));
// おなじ 色の まだらを まとめて ぬる
function patches(ctx, list, color) {
  ctx.beginPath();
  for (const p of list) trace(ctx, p, true);
  ctx.fillStyle = color;
  ctx.fill();
}
// いぼ 1つ: 地の 色の 上に、左上の 光・右下の かげ。色 ＝ [いぼ, かげ, 光]
function wart(ctx, o, r, [col, dk, lt]) {
  const rx = r * (0.35 + 0.65 * o.face);
  oval(ctx, o.x + r * 0.16, o.y + r * 0.24, rx * 1.12, r * 1.12, dk, null, 0, o.dir);
  oval(ctx, o.x, o.y, rx, r, col, null, 0, o.dir);
  if (lt) oval(ctx, o.x - r * 0.28, o.y - r * 0.34, rx * 0.36, r * 0.34, lt, null, 0, o.dir);
}
// りんかくを いぼの ぶんだけ こまかく でこぼこに する（なめらかな ふちだと、ぬれた ゴムの おもちゃに 見えた）。gap ＝ いぼの あいだ、amp ＝ 高さ
function rough(pts, gap, amp, seed) {
  return keep(`rough${seed}`, () => roughPts(pts, gap, amp, seed));
}
function roughPts(pts, gap, amp, seed) {
  const rnd = seeded(seed);
  const out = [];
  let left = 0;
  let up = true;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let at = left;
    for (; at < d; at += gap * (0.35 + rnd() * 0.4)) {
      const k = up ? amp * (0.6 + rnd() * 0.8) : 0;
      up = !up;
      out.push([mix(p[0], q[0], at / d) + ((q[1] - p[1]) / d) * k, mix(p[1], q[1], at / d) - ((q[0] - p[0]) / d) * k]);
    }
    left = at - d;
  });
  return out;
}
// ふちの 線は、つけね（root ＝ [x, y, はんけい] の 中）だけ 引かない（ぐるりと かこむと、はりつけた 部品に 見える）
function openEdge(ctx, pts, root, color, w) {
  const far = (q) => Math.hypot(q[0] - root[0], q[1] - root[1]) > root[2];
  const n = pts.length;
  const start = pts.findIndex((q, i) => far(q) && !far(pts[(i + n - 1) % n]));
  if (start < 0) { shape(ctx, pts, null, color, w); return; }
  const line = [];
  for (let i = 0; i < n; i++) { const q = pts[(start + i) % n]; if (far(q)) line.push(q); else if (line.length) { if (line.length > 2) stroke(ctx, line.splice(0), color, w); else line.length = 0; } }
  if (line.length > 2) stroke(ctx, line, color, w);
}

// ---------- アフリカツメガエル（まうえから・左むき・あしを ひろげて およぐ） ----------
// 写真で はかった 比（はなさき〜おしりを 1 と する。44・47・49 ＝ まうえ、06 ＝ およぐ すがた と 足、50 ＝ あしの 太さ、43 ＝ もよう）:
//   からだの はば 0.49（はなさきから 0.6 の ところが いちばん ひろい）・目の ところの はば 0.26・目の 直径 0.045〜0.05・目と 目の あいだ 0.165・
//   はなさきから 目 0.10・うでは 0.3 の ところから 出て 太さ 0.08、うで＋ゆび 0.45〜0.48（ゆび 0.17。さきへ ほそく とがる）・
//   うしろあし（44・49・50）: もも 0.36〜0.41・太さ 0.18〜0.21、すね 0.40〜0.43・太さ 0.22〜0.24（ももと すねは ほぼ 同じ ながさ）、足くび 0.08、
//   足くびから ゆびの つけね 0.17・おしりは 足の あいだで はば 0.26 まで ほそく なって まるく おわる・
//   足の ゆび: いちばん 外（5ばん）と 4ばんが ながく 0.42、3ばん 0.37、2ばん 0.31、1ばん 0.26、ひらきは 130度 くらい。
// - ひろげた ときの ゆびの じゅんは、みじかい 1ばんが 前（あたまの がわ）、ながい 5ばんが うしろ（06 の 写真の 2ひきとも）。
//   くろい つめは 1〜3ばんだけ
// - ももと すねを まるく ふくらませて ぶつ切りに すると とりの ももや パンに 見える。ひざを はっきり まげ、足くびで しっかり ほそくする
// - わきばらから そのまま ももへ ながすと、おしりが 平らな ズボンに 見えた。からだは 洋なしの 形で とじ、ももの まえと うしろに くぼみを 入れる
// - ワラストビガエルも まうえから だが、あちらは 4つの 手足が ぜんぶ おうぎ。こちらは ほそい うでと 大きな 足の 差を 見せる
const CLAW = (() => {
  // からだの 座標（x ＝ はなさき 0 → おしり 96、y ＝ よこ）から 紙へ。あたまを すこし 上へ むける
  const a = (7 * PI) / 180;
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  const T = ([x, y, ...r]) => [(x - 60) * ca - y * sa, (x - 60) * sa + y * ca, ...r];
  const all = (l) => l.map(T);
  const half = [[0.3, 3], [1.8, 5.6], [5, 8.4], [10, 11.2], [17, 12.8], [26, 14.8], [36, 18.2], [47, 22], [56, 24.4], [63, 24], [69, 21.6], [76, 18.6], [84, 16.4], [91, 13.8], [96.2, 9.8], [99.2, 5.4]];
  const body = all([[0, 0], ...half, [100, 0], ...half.slice().reverse().map(([x, y]) => [x, -y])]);
  // あし: [もも, すね] を 1本ずつ べつの 帯に する。1本の 帯で つなぐと ひざが ならされて、まがりめの ない くだに なった。
  // むこうの あしは ひきよせた ところ（ひざが ほぼ 真横）、てまえは けりはじめ（ひざが ななめ うしろ）。左右の そろわない ひとかきの とちゅうに する
  const legs = [
    [[[79, -7, 10], [81.6, -18, 11.4], [84.4, -30, 10.6], [87, -41, 8.6], [89, -47.6, 7]], [[88, -47, 7], [96, -50.4, 11], [105, -52, 12.4], [116, -51.8, 9.8], [126, -51.6, 5], [131, -52.6, 3.8], [138, -55, 4], [144, -57.4, 3.6]]],
    [[[80, 7, 10], [85, 17, 11.4], [92.4, 28, 10.6], [99.6, 37.6, 8.6], [103.6, 43, 7]], [[102.4, 42, 7], [111.4, 44.6, 11], [121, 43.4, 12.4], [131.6, 39, 9.8], [141, 34.4, 5], [146.4, 32.8, 3.8], [153.6, 32.4, 4], [160, 33, 3.6]]],
  ].map((l) => l.map((j) => limbShape(all(j), { pass: 7 })));
  const arms = [
    [[32, -13, 4.6], [27, -20, 4.4], [20, -25.6, 4], [10, -28.4, 3.3], [2.6, -30.4, 2.6], [-2, -32.2, 2.6]],
    [[32, 13, 4.6], [29, 21, 4.4], [22, 27.4, 4], [12, 28, 3.3], [4.6, 26.8, 2.6], [0, 25.9, 2.6]],
  ].map((j) => limbShape(all(j)));
  const deg = PI / 180;
  // 手の ゆび 4本（みずかきも つめも ない。ほそく のばして すこし ひらく）。さきは まるく とめず、はりの ように ほそく おわらせる（49 の 写真。まるい さきだと、ずんぐりした べつの カエルの 手に 見えた）
  const hand = (x, y, dirs) => dirs.map(([d, len, bend]) => {
    const [dx, dy] = [-Math.cos(d * deg) * len, Math.sin(d * deg) * len];
    return bandOf(all([[x, y], [x + dx * 0.5 - dy * bend, y + dy * 0.5 + dx * bend], [x + dx, y + dy]]), [3, 2.1, 1.75, 1.1, 0.2], 18);
  });
  const hands = [hand(-1.6, -32, [[-52, 13.4, 0.06], [-22, 16.2, 0.05], [2, 16.2, -0.03], [30, 13.4, -0.06]]), hand(0.4, 25.9, [[-34, 13.4, 0.06], [-8, 16.2, 0.04], [18, 16, -0.04], [46, 13.4, -0.06]])];
  // 足の ゆび: [むき（まうしろが 0、＋は そと）、ながさ]。1ばん（前・みじかい）→ 5ばん（うしろ・ながい）
  const foot = (x, y, s, turn) => {
    const o = [x, y];
    const at = (d, len) => [x + Math.cos(d * deg) * len, y + s * Math.sin(d * deg) * len];
    const toes = [[112, 25, 7], [84, 30, 5], [54, 36, 3], [22, 40.6, -2], [-12, 40, -7]].map(([d, len, b]) => {
      const e = d + turn;
      return { d: e, len, tip: T(at(e, len)), line: all([o, at(e - b, len * 0.36), at(e - b * 0.6, len * 0.7), at(e, len)]) };
    });
    // みずかきは ゆびの さきまで。ゆびの あいだの ふちは あさく くぼむ。
    // 両はしの ふちは 1ばんと 5ばんの ゆびの 芯に そわせる（つけねから さきへ まっすぐ 結ぶと、まがった ゆびの 外に まくの ふちが もう 1本の 線に なって 出た）
    const web = [[...T(o), 1], ...toes[0].line.slice(1, 3)];
    toes.forEach((t, i) => {
      web.push([...t.tip, 1]);
      const n = toes[i + 1];
      if (n) web.push(...[0.25, 0.5, 0.75].map((k) => T(at(mix(t.d, n.d, k), mix(t.len, n.len, k) * (k === 0.5 ? 0.86 : 0.9)))));
    });
    web.push(toes[4].line[2], toes[4].line[1]);
    return { o: T(o), toes, web, mids: toes.slice(0, -1).map((t, i) => { const m = (t.d + toes[i + 1].d) / 2; const L = (t.len + toes[i + 1].len) / 2; return all([at(m, L * 0.3), at(m + 1, L * 0.6), at(m, L * 0.84)]); }) };
  };
  return { T, all, half, body, legs, arms, hands, feet: [foot(142, -56.6, -1, 4), foot(159, 32.2, 1, 4)] };
})();
const clawedFrog = {
  group: 'pipid', level: 2, similar: ['budgettFrog', 'goliathFrog'],
  box: [-79, -80, 135, 81],
  draw(ctx) {
    const { T, all, body, legs, arms, hands, feet } = CLAW;
    const edge = '#3a3220';
    const rnd = seeded(17101);
    const skin = lgrad(ctx, ...T([48, -40]), ...T([54, 44]), ['#a39870', '#958960', '#82764e', '#6c6140']);
    // 足: うすい まく → ゆび → つめ
    for (const f of feet) {
      shape(ctx, f.web, rgrad(ctx, ...f.o, 40, ['#8d8159', '#a89f78', '#bdb692', '#c6c1a4']), 'rgba(70,62,38,0.85)', 0.6);
      within(ctx, f.web, () => { for (const m of f.mids) stroke(ctx, m, 'rgba(70,62,38,0.16)', 0.5); });
      f.toes.slice(0, 3).forEach((t) => {
        const [p, q] = [t.line[2], t.tip];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const [ux, uy] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
        const at = (k, w) => [q[0] + ux * k - uy * w, q[1] + uy * k + ux * w];
        shape(ctx, [at(-1.6, 1.2), at(0.6, 1.3), [...at(4.6, 0.4), 1], at(1, -1.2), at(-1.6, -1.2)], '#15110c', '#15110c', 0.4);
      });
    }
    // からだと あし（ひとつづきの りんかく）
    const whole = blob([{ p: body }, ...legs.flatMap(([thigh, shank]) => [{ p: thigh.pts, k: 2.6 }, { p: shank.pts, k: 2.4 }, { e: [...thigh.c[thigh.c.length - 3].slice(0, 2), 7.6, 7.6], k: 5 }]), ...arms.map((l) => ({ p: l.pts, k: 2.5 })), ...feet.map((f) => ({ e: [...f.o, 4.4, 4.4], k: 5 }))], { step: 0.8 });
    // ふちの 線は ゆびも からだも さきに ぜんぶ 引き、その 上から ぬる（あとから ふちを 引くと、手くび・足くびに 切り口の 線が 出る）
    const digits = [...feet.flatMap((f) => f.toes.map((t) => bandOf(t.line, [5, 4.2, 3.1, 2.6, 1.6], 20))), ...hands.flat()];
    digits.forEach((d, i) => shape(ctx, d, null, edge, i < 10 ? 1.3 : 1)); // 手の ゆびは ふちも ほそく（太いと、ほそい さきが まるく 見える）
    shape(ctx, whole, null, edge, 1.5);
    patches(ctx, digits.slice(0, 10), '#8d8159'); // 足の ゆびは あとで つけねを すきとおらせるので、下に 地の 色を しいて おく（まくの ない そとがわに 白い 紙が 見えた）
    shape(ctx, whole, skin, null);
    within(ctx, whole, () => {
      // こい まだら（43 の 写真: まるくない ちぎれ雲の ような 形が となりと つながる）
      const dark = '#5d5132';
      const put = [];
      for (let i = 0; i < 260; i++) {
        const x = 4 + rnd() * 92;
        const w = 23 * Math.sin(Math.min(1, (x + 8) / 62) * PI / 2);
        const y = (rnd() * 2 - 1) * w;
        const s = 0.5 + rnd() * rnd() * 1.4;
        if (put.some(([a, b, q]) => Math.hypot(a - x, b - y) < 1.4 + (q + s) * 2)) continue; // くっつきすぎて 1まいの 黒い 面に ならない ように
        if (Math.abs(x - 9.6) < 4.4 && Math.abs(Math.abs(y) - 7.8) < 4.4) continue; // 目の まわりは あけて おく
        shape(ctx, all(patch(x, y, 3.3 * s, 2 * s, rnd() * PI, rnd, 9, 0.27)), dark, null);
        put.push([x, y, s]);
      }
      const spots = [];
      for (const l of legs) l.forEach((seg, part) => {
        for (let i = 0; i < 70; i++) {
          const t = rnd();
          const [x, y, r] = seg.c[Math.floor(mix(part ? 2 : 9, seg.c.length - (part ? 14 : 4), t))];
          const [k, a] = [rnd() * 0.9, rnd() * PI * 2];
          const [u, v] = [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k];
          const s = (0.5 + rnd() * rnd() * 0.9) * (part && t > 0.62 ? 1 - (t - 0.62) * 1.6 : 1); // 足くびへ むかって 小さく（急に とぎれると、足を あとから はめた ように 見える）
          if (spots.some(([a, b, q]) => Math.hypot(a - u, b - v) < 1.2 + (q + s) * 2)) continue;
          shape(ctx, patch(u, v, 3 * s, 1.9 * s, rnd() * PI, rnd, 9, 0.27), dark, null);
          spots.push([u, v, s]);
        }
      });
    });
    for (const [thigh, shank] of legs) { roundLimb(ctx, thigh, { from: 7, taper: 14 }); roundLimb(ctx, shank, { taper: 9 }); }
    for (const l of arms) roundLimb(ctx, l, { from: 6, steps: 8 });
    volume(ctx, whole, { dark: 0.14, wide: 4, light: 0.06 });
    within(ctx, whole, () => {
      // ももの つけねの あさい みぞ（まえの くぼみから こしへ。44 の 写真）と、ひざの うちがわの おりめ
      for (const g of [[[74.6, -21.6], [77, -15], [80.4, -10]], [[78, 20.4], [80, 14], [83, 10]], [[96, -40.6], [92.6, -42.6], [89.4, -43.4]], [[109, 34], [107.2, 36.6], [104.8, 38.6]]]) {
        for (let i = 0; i < 6; i++) stroke(ctx, all(g), 'rgba(30,24,8,0.05)', 0.8 + i * 0.7);
      }
      // ぬれた つや（せなかの 左上に 1つ）
      for (const [x, y, r] of [[30, -5, 9], [42, -7, 12], [55, -7, 13], [68, -5, 10]]) haze(ctx, ...T([x, y]), r, '255,252,226', 0.17);
    });
    digits.forEach((d, i) => shape(ctx, d, i < 10 ? lgrad(ctx, ...feet[i < 5 ? 0 : 1].o, ...feet[i < 5 ? 0 : 1].toes[i % 5].tip, ['rgba(135,123,83,0)', 'rgba(137,125,85,0.5)', '#8a7e56', '#8d8159', '#8d8159', '#8d8159', '#8d8159', '#8d8159']) : '#93875f', null)); // 足の ゆびの つけねは すきとおらせて すねの かげに つなぐ
    // 足の ひらの つけね: まるい すねの はしが すけて 見えない ように、ぼんやりした 肉の 色を かさねる
    for (const f of feet) for (const area of [whole, f.web]) within(ctx, area, () => haze(ctx, ...f.o, 13, '139,126,86', 0.95));
    for (const f of feet) for (const t of f.toes) stroke(ctx, t.line.slice(1).map(([x, y]) => [x - 0.4, y - 0.5]), 'rgba(240,232,196,0.38)', 0.8);
    // からだの よこに ならぶ ほそい しるし（みずの ながれを かんじる ところ）。はだより すこし あかるい だけ（06 の 写真）。白く くっきり 引くと 糸で ぬった あとに 見えた
    const seam = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 22; i++) {
        const x = mix(16, 72, i / 21) + rnd() * 2;
        if (x > 23 && x < 38) continue; // うでの つけねの 上には 出さない
        const k = CLAW.half.findIndex(([hx]) => hx > x);
        const [q, n] = [CLAW.half[k - 1], CLAW.half[k]];
        const y = mix(q[1], n[1], (x - q[0]) / (n[0] - q[0])) - 2.2 - rnd() * 1.6;
        const [l, d] = [0.7 + rnd() * 0.6, (rnd() - 0.5) * 1.4];
        seam.push(all([[x - d, (y - l) * s], [x + d, (y + l) * s]]));
      }
    }
    for (const m of seam) stroke(ctx, m, 'rgba(196,186,146,0.6)', 0.42);
    // はなの あな・目（あたまの 上で うえを むく。とても 小さい）
    for (const s of [-1, 1]) {
      disc(ctx, ...T([2.6, 2 * s]), 0.6, '#241d10');
      const [x, y] = T([9.6, 7.8 * s]);
      disc(ctx, x, y, 3.5, rgrad(ctx, x - 1, y - 1.2, 4.4, ['#b9ae84', '#94885e', '#675c3c']), 'rgba(50,42,24,0.7)', 0.4);
      disc(ctx, x, y, 2.3, rgrad(ctx, x, y, 2.4, ['#c9a45a', '#a8803c']), '#1d1609', 0.5);
      disc(ctx, x, y, 1.25, '#0b0805');
      disc(ctx, x - 0.7, y - 0.8, 0.5, 'rgba(255,255,255,0.9)');
    }
  },
};

// ---------- スズガエル（ななめ前から・左むき。すわった すがた） ----------
// 写真で はかった 比（はなさき〜おしりを 1 と する。11 ＝ すがた・いぼの 数、13 ＝ 横から・下に のぞく 赤、08 ＝ 前から・のど、14 ＝ 目、07 ＝ おなか）:
//   あたまの ながさ 0.33・はば 0.36・どうの はば 0.5・目の 直径 0.08〜0.12（こうさいは きんいろ〜赤ちゃ、ひとみは 下が すこし とがった まる。むこうの 目は ほそく のぞくだけ）・
//   うで ＋ 手 0.45、太さ 0.12・ももの 太さ 0.2・うでの 黒い おび 3〜4本、すねの おび 4本・せなかの 黒い いぼ 30〜40こ（直径 0.03、2〜3こ つながる）、
//   その あいだは みどりの 小さい いぼで びっしり。のどと むねは 黒が 半分より すこし 多い 赤と 黒の あみもよう（07・08）、ゆびさきは 赤だいだい（08）
// - イシカワガエルも みどりに 黒だが、あちらは 真横から 高く すわり、まだらは ひらたい。こちらは ななめ前から ひくく かまえ、黒は もりあがった いぼ
// - みどりの まま 下まで ぬると ただの アマガエルに なる。あごの 下から むね・おなかの よこ・うでの うちがわに 赤と 黒を はっきり のぞかせる
const BELL_GREEN = ['#a9d23c', '#8fc02c', '#6fa020', '#4f7a18'];
const BELL_WART = ['rgba(172,214,66,0.75)', 'rgba(36,60,6,0.5)', 'rgba(246,255,206,0.6)'];
const BELL = (() => {
  const c = camera(40, 14, 1.3);
  const trunk = [[9, 0, 16, 25, 20, 12.6], [24, 0, 11, 13, 16.6, 10], [-10, 0, 21.4, 16, 17, 12.4]];
  const head = [[-26, 0, 29.4, 14.6, 15.4, 8.8], [-33, 0, 28.6, 10.4, 12.2, 7]];
  const eyes = [[-27, -10.2, 35, 5.2, 4.8, 4.8], [-27, 10.2, 37, 5.2, 4.8, 4.8]];
  const L = (j, o) => limbShape(c.J(j), o);
  return {
    c, trunk, head, eyes, out: 0.42,
    core: [...trunk.map((b) => ({ e: c.E(b), k: 6 })), ...head.map((b) => ({ e: c.E(b), k: 5 })), ...eyes.map((b) => ({ e: c.E(b), k: 2 }))],
    armN: L([[-10, 12, 18, 6], [-7, 20, 14, 5.6], [-6, 26, 10, 5], [-12, 29, 6.6, 4.6], [-20, 29, 3.6, 3.3], [-24, 28.6, 2.4, 3]]),
    armF: L([[-12, -13, 18, 5.6], [-9, -20, 14, 5.2], [-10, -25, 10, 4.7], [-17, -27, 6.4, 4.2], [-24, -25.6, 3.4, 3], [-27, -24.6, 2.4, 2.8]]),
    thighN: L([[20, 9, 12.6, 9.6], [11, 19, 12.8, 9.4], [1, 27, 11.4, 7], [-3, 29, 9.6, 5.6]]),
    shinN: L([[-3, 28.6, 8.6, 5], [9, 31.8, 6.4, 5.6], [24, 30.6, 4.6, 4.2], [30, 29.6, 3.4, 3.2]]),
    footN: L([[30, 30, 3, 3], [22, 35, 2.4, 3], [12, 37.6, 2, 2.9], [7, 38, 1.8, 2.8]]),
    thighF: L([[24, -9, 10, 9], [12, -19, 11.4, 8.4], [3, -26, 10, 6], [0, -27, 8.6, 5]]),
    handN: [[-24, 28.6, 2], [[-31, 18.6, 0.8], [-37, 25, 0.8], [-36, 33.6, 0.8], [-27, 40, 0.8]]],
    handF: [[-27, -24.6, 2], [[-34, -16, 0.8], [-39, -20.4, 0.8], [-39, -27.6, 0.8], [-33, -33.2, 0.8]]],
    toesN: [[8, 38, 1.8], [[23, 4.6], [18.8, 7.8], [16.8, 11], [17.4, 14.6], [26, 16.6]].map((q) => c.G(...q))],
  };
})();
// 手・足の ゆび。base ＝ 手のひら、tips ＝ ゆびさき（どちらも u, v, h）。ゆびさきだけ 赤だいだい（08 の 写真）
function bellFingers(c, [base, tips], w, taper = [1.3, 0.85, 0.72, 0.6], bend = 0) {
  const b = c.P(...base);
  return tips.map((t, i) => {
    const [x, y] = c.P(...t);
    return { b, t: [x, y], pts: bandOf([b, [mix(b[0], x, 0.5) + (i - 1.5) * 0.3, mix(b[1], y, 0.5) - 0.8 - bend], [x, y]], taper.map((k) => w * k), 16) };
  });
}
// あし・うで 1本: みどりの 地に、ふぞろいな 黒い おび（bars ＝ 芯の わりあい）と、からだと 同じ こみぐあいの いぼ。
// ゆびと あしの ふちを さきに まとめて 引き、あとから ぬる（手くびに 切り口の 線を 出さない ため）
function bellLimb(ctx, c, line, { bars, seed, dim = 0, root = null, open = root, hand = null, w = 2.7, web = 0, under = null }) {
  const rnd = seeded(seed);
  const l = { c: line.c, pts: rough(line.pts, 3.2, 0.32, seed + 40) };
  const n = l.c.length;
  const mid = l.c[Math.floor(n / 2)];
  const R = Math.max(...l.c.map((p) => p[2]));
  const tone = dim ? ['#7ca22c', '#668a24', '#4c6a1c', '#3a5216'] : BELL_GREEN;
  const D = hand ? bellFingers(c, hand, w) : [];
  if (web) {
    const pts = [D[0].b];
    D.forEach(({ b, t }, i) => {
      pts.push([mix(b[0], t[0], web + 0.2), mix(b[1], t[1], web + 0.2)]);
      const q = D[i + 1];
      if (q) pts.push([mix(b[0], (t[0] + q.t[0]) / 2, web), mix(b[1], (t[1] + q.t[1]) / 2, web)]);
    });
    shape(ctx, pts, '#48502a', '#1c2410', 0.5);
  }
  for (const d of D) shape(ctx, d.pts, null, '#1c2410', 1.3);
  if (root) openEdge(ctx, l.pts, open, '#1c2410', 1.5);
  else shape(ctx, l.pts, null, '#1c2410', 1.5);
  // からだの 手前の あしは、つけねを すきとおらせて 下の はだに とけこませる（べたで ぬると、まるい いたを はりつけた ように 見える）
  shape(ctx, l.pts, root ? rgrad(ctx, root[0], root[1], root[2] * (root[4] ?? 1.8), [0, 0.12, 0.5, 0.88, 1, 1, 1].map((a) => `rgba(${root[3]},${a})`)) : lgrad(ctx, mid[0] - R, mid[1] - R * 1.5, mid[0] + R * 0.7, mid[1] + R * 1.4, tone), null);
  for (const { b, t, pts } of D) shape(ctx, pts, lgrad(ctx, ...b, ...t, [tone[1], '#2a2e1c', tone[2], '#2a2e1c', '#2a2e1c', '#e2622c']), null);
  within(ctx, l.pts, () => {
    for (const t of bars) {
      const i = Math.round(t * (n - 1));
      const [x, y, r] = l.c[i];
      const [q, z] = [l.c[Math.max(0, i - 2)], l.c[Math.min(n - 1, i + 2)]];
      const a = Math.atan2(z[1] - q[1], z[0] - q[0]);
      // おびは はしを 太く まんなかを ほそく（まっすぐな しまに すると しまうまに なる）
      const [cx, cy] = [Math.cos(a + PI / 2), Math.sin(a + PI / 2)];
      const wob = (rnd() - 0.5) * r * 0.5;
      const P = (k, e) => [x + cx * r * k + Math.cos(a) * (e + wob * k), y + cy * r * k + Math.sin(a) * (e + wob * k)];
      const h = Math.min(2, r * 0.3) * (0.85 + rnd() * 0.3);
      shape(ctx, [P(-1.2, -h * 1.3), P(-0.5, -h * 0.8), P(0.1, -h * (0.6 + rnd() * 0.6)), P(0.6, -h), P(1.2, -h * 1.5), P(1.2, h * 1.5), P(0.5, h * 0.9), P(0, h * (0.5 + rnd() * 0.6)), P(-0.6, h), P(-1.2, h * 1.2)], '#22261a', null);
    }
    const { small, black } = keep(`bell${seed}`, () => {
      const put = [];
      const small = [];
      const black = [];
      for (let i = 0; i < n * 26; i++) {
        const [x, y, r] = l.c[Math.floor(rnd() * n * 0.94)];
        const [a, k] = [rnd() * PI * 2, Math.sqrt(rnd()) * 0.9];
        const o = { x: x + Math.cos(a) * r * k, y: y + Math.sin(a) * r * k, face: 1 - k * 0.6, dir: a };
        if (root && !root[4] && Math.hypot(o.x - root[0], o.y - root[1]) < root[2] * 0.4) continue;
        if (put.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 2.7)) continue;
        put.push(o);
        if (put.length % 6 === 4 && r > 4.4) black.push([o, 1.3 + rnd() * 0.7]);
        else small.push([o, 0.8 + rnd() * 0.4]);
      }
      return { small, black };
    });
    warts(ctx, small, dim ? ['rgba(150,190,60,0.45)', 'rgba(20,34,4,0.35)', 'rgba(236,250,200,0.45)'] : BELL_WART);
    blackWarts(ctx, `bellBlack${seed}`, () => black, seeded(seed + 80));
  });
  // つけねの きわは、線では なく うすい かげで しめす
  if (under) within(ctx, under, () => { for (const [w, a] of [[4.4, 0.07], [3, 0.08], [1.8, 0.1], [0.9, 0.14]]) openEdge(ctx, l.pts, [open[0], open[1], open[2] * 0.62], `rgba(28,40,12,${a})`, w); });
  roundLimb(ctx, l, { from: root && !root[4] ? 10 : 0, ...SOFT });
}
// 黒い いぼ: まんまるの 玉に すると ブルーベリーや ビーズに 見えるので、でこぼこの 形に して 光は 小さく ちらす
function blackWarts(ctx, key, list, rnd) {
  const [dim, body, shine] = keep(key, () => {
    const of = (f) => list().map(([o, r]) => f(o, r, r * (0.4 + 0.6 * o.face)));
    return [
      of((o, r, rx) => patch(o.x + 0.3, o.y + 0.5, rx * 1.25, r * 1.2, o.dir, rnd, 9, 0.12)),
      of((o, r, rx) => patch(o.x, o.y, rx * 1.1, r * 1.05, o.dir, rnd, 9, 0.16)),
      of((o, r, rx) => ell(o.x - rx * 0.32, o.y - r * 0.42, rx * 0.3, r * 0.17, 8, -0.5)),
    ];
  });
  patches(ctx, dim, 'rgba(30,46,8,0.5)');
  patches(ctx, body, '#23281c');
  patches(ctx, shine, 'rgba(196,208,182,0.6)');
}
// あし・うでの うらがわの 赤: 下の ふちに そって、ところどころ 黒で きれる ほそい 帯（08・13 の 写真。外がわの まんなかに 出すと、きずぐちに 見えた）
function redHem(ctx, l, i0, i1, seed) {
  const rnd = seeded(seed);
  const side = l.c.slice(i0, i1).map(([x, y, q], i, a) => {
    const [m, n] = [a[Math.max(0, i - 1)], a[Math.min(a.length - 1, i + 1)]];
    const d = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1;
    const k = (n[0] - m[0]) / d < 0 ? -1 : 1; // 下の がわ
    return [x - ((n[1] - m[1]) / d) * q * k, y + ((n[0] - m[0]) / d) * q * k];
  });
  within(ctx, l.pts, () => {
    shape(ctx, bandOf(side, [1, 3.2, 3.6, 3.2, 1], 24), '#22261a', null);
    shape(ctx, bandOf(side, [0.4, 2, 2.4, 2, 0.4], 24), '#e2551c', null);
    patches(ctx, [0.24, 0.46, 0.72].map((t) => patch(...side[Math.floor(t * side.length)], 1.5, 1.7, rnd(), rnd, 9, 0.25)), '#22261a');
  });
}
// 目: こうさいは 銅いろ〜きんいろに こまかい 黒い あみ、ひとみは 下が すこし とがった まるい 三角で、ほそい きんいろの ふち（13・14 の 写真）。
// あかるい わを くっきり 見せると まんがの 目に なる
function bellEye(ctx, x, y, rx, ry, rot) {
  const rnd = seeded(17206);
  oval(ctx, x, y, rx + 0.5, ry + 0.5, '#23260f', null, 0, rot);
  oval(ctx, x, y, rx, ry, rgrad(ctx, x, y, ry, ['#8e6030', '#9a6a34', '#7e4224', '#442016']), null, 0, rot);
  within(ctx, ell(x, y, rx, ry, 20, rot), () => {
    for (let i = 0; i < 22; i++) {
      const [a, b] = [rnd() * PI * 2, (rnd() - 0.5) * 0.9];
      const [p, q] = [0.58 + rnd() * 0.12, 0.8 + rnd() * 0.2];
      stroke(ctx, [[x + Math.cos(a) * rx * p, y + Math.sin(a) * ry * p], [x + Math.cos(a + b) * rx * q, y + Math.sin(a + b) * ry * q]], 'rgba(28,12,6,0.5)', 0.18);
    }
    ctx.fillStyle = lgrad(ctx, x, y - ry, x, y + ry * 0.6, ['rgba(16,12,4,0.72)', 'rgba(16,12,4,0.25)', 'rgba(16,12,4,0)']);
    ctx.fillRect(x - ry, y - ry, ry * 2, ry * 2);
  });
  const pupil = [[-0.4, -0.4], [0, -0.54], [0.4, -0.4], [0.54, 0], [0.34, 0.4], [0, 0.58], [-0.34, 0.4], [-0.54, 0]].map(([a, b]) => [x + a * rx, y + b * ry]);
  shape(ctx, pupil, '#090706', '#b98a44', 0.28);
  disc(ctx, x - rx * 0.32, y - ry * 0.36, 0.6, 'rgba(255,255,255,0.88)');
}
// 赤と 黒の あみもよう（のど・むね・おなか）。07・08 の 写真では 黒が 半分より すこし 多く、まるみの ある 黒い しみが つながって、赤が あみのめに のこる。
// spots ＝ 立体の 面に ばらまいた 点（scatter）。ふちに ちかい しみが ほそく つぶれるので、赤い いたを はりつけた ように 見えない
function bellNet(ctx, area, spots, seed, { size = 2.7, link = 7.6 } = {}) {
  const rnd = seeded(seed);
  shape(ctx, area, '#e4581d', null);
  within(ctx, area, () => {
    patches(ctx, keep(`net${seed}`, () => {
      const list = [];
      spots.forEach((o, i) => {
        const q = size * (0.62 + o.k * 0.75);
        list.push(patch(o.x, o.y, q * (0.4 + 0.6 * o.face) * 1.15, q, o.dir, rnd, 11, 0.2));
        const near = spots.slice(0, i).map((n) => [Math.hypot(n.x - o.x, n.y - o.y), n]).filter(([d]) => d < link).sort((a, b) => a[0] - b[0]);
        for (const [, n] of near.slice(0, rnd() < 0.35 ? 2 : 1)) list.push(bandOf([[o.x, o.y], [mix(o.x, n.x, 0.5) + rnd() - 0.5, mix(o.y, n.y, 0.5) + rnd() - 0.5], [n.x, n.y]], [q * 1.4, q * 0.8, q * 1.4], 8));
      });
      return list.filter((p) => touches(area, p)); // せなかがわの しみは この 形の 外で 見えない
    }), '#1d1a18');
  });
}
const fireBelliedToad = {
  group: 'bombinatorid', level: 2, similar: ['wrinkledFrog', 'ishikawaFrog', 'japaneseToad'],
  box: [-64, -51, 60, 16],
  draw(ctx) {
    const { c, trunk, head, core: CORE, armN, armF, thighN, shinN, footN, thighF, handN, handF, toesN } = BELL;
    const edge = '#1c2410';
    const rnd = seeded(17201);
    shape(ctx, ell(...c.P(4, 4, 0), 44, 8, 30), 'rgba(70,58,44,0.09)', null); // かげの 絵で からだと くっつかない ように 小さく うすく
    // むこうの もも・うで（むこうの 足は からだに かくれる。赤い ゆびだけ おなかの 下から 出すと、なにか わからない かけらに 見えた）
    bellLimb(ctx, c, thighF, { bars: [0.5, 0.8], seed: 3, dim: 1 });
    bellLimb(ctx, c, armF, { bars: [0.44, 0.62, 0.82], seed: 4, dim: 1, hand: handF });
    redHem(ctx, armF, 14, 31, 17205);
    const core = rough(blob(CORE, { step: 0.8 }), 3.4, BELL.out, 17208);
    shape(ctx, core, lgrad(ctx, ...c.P(-10, -14, 34), ...c.P(4, 20, 2), BELL_GREEN), null);
    within(ctx, core, () => {
      // のど・むね・おなかの 赤（口の 線の 下から、うでの つけねを とおって わきばらへ）
      const lip = [-42, -30, -16, 0, 16, 32, 46].map((p) => c.on(head[1], -16, p));
      const jaw = [[-25, 14, 25.6], [-20, 15, 23], [-17, 16, 16], [-11, 17, 11], [0, 19, 9], [12, 20, 8], [20, 18, 6]].map((p) => c.P(...p));
      const area = [...lip, ...jaw, c.P(26, 14, -4), c.P(-10, 10, -4), c.P(-20, -24, 0)];
      bellNet(ctx, area, c.scatter([...trunk, ...head], 4.8, 17205), 17202, { size: 2.3 });
      // 口の 線と、赤の うえの ふち（黒く にじむ）
      const line = [...lip.map(([x, y]) => [x, y]), ...jaw.slice(0, 2)];
      stroke(ctx, line, '#181510', 1.5);
      // 下くちびるも 黒く ふちどる（まっすぐな 線 1本だけだと、赤い いたを はめこんだ ように 見えた）
      for (let i = 0; i < lip.length - 1; i++) for (const t of [0.2, 0.7]) shape(ctx, patch(mix(lip[i][0], lip[i + 1][0], t), mix(lip[i][1], lip[i + 1][1], t) + 0.9, 2.3, 0.9 + rnd() * 1.3, 0, rnd, 9, 0.3), '#1d1a16', null);
      for (let i = 0; i < jaw.length - 1; i++) for (let k = 0; k < 3; k++) { const t = (k + rnd()) / 3; shape(ctx, patch(mix(jaw[i][0], jaw[i + 1][0], t), mix(jaw[i][1], jaw[i + 1][1], t), 2.6, 1.8, rnd() * PI, rnd, 9, 0.3), '#1f211a', null); }
      // 上くちびる: 黒い ふちどりが、ところどころ 上へ のびる（08 の 写真。あいだに みどりの たての すじが のこる）
      for (const [p, w, h] of [[-30, 1.2, 2.2], [-14, 1.9, 2.2], [4, 1.3, 3], [24, 2.2, 2], [46, 1.7, 2.8], [66, 2.2, 1.8]]) { const [x, y] = c.on(head[1], -4, p); shape(ctx, patch(x, y, w, h, 0.25, rnd, 9, 0.3), '#22261a', null); }
    });
    // いぼ: みどりの 小さい いぼを びっしり、その あいだに 黒い いぼ
    const inBelly = (o) => o.up < (o.p[0] < 2 ? 0.02 : -0.6);
    within(ctx, core, () => {
      warts(ctx, keep('bellSmall', () => c.scatter([...trunk, head[0]], 2.9, 17203).filter((o) => !inBelly(o) && !covered(shinN.pts, o.x, o.y, 2)).map((o) => [o, 1.15 + o.k * 0.5])), BELL_WART);
      // ところどころ 2つ くっついた いぼに する
      blackWarts(ctx, 'bellBig', () => c.scatter([...trunk, head[0]], 4.7, 17204).filter((o) => !inBelly(o)).flatMap((o) => {
        const r = 1.35 + o.k * 1.15;
        return o.k > 0.6 ? [[{ ...o, x: o.x + 2.6 * Math.cos(o.k * 40), y: o.y + 2 * Math.sin(o.k * 40) }, r * 0.8], [o, r]] : [[o, r]];
      }), rnd);
    });
    volume(ctx, blob(CORE, { step: 0.8 }), { dark: 0.16, wide: 4, light: 0.08 }); // でこぼこの りんかくで ぼかすと 点が 多くて 重いので、もとの なめらかな 形で
    shape(ctx, core, null, edge, 0.8);
    // 目（むこうの 目は よこから 見るので ほそい。上に まぶたの みどりが かぶさる）
    bellEye(ctx, ...c.P(-31.4, -11.6, 35.6), 1.9, 3, -0.2);
    bellEye(ctx, ...c.P(-28.6, 14, 37.2), 4.2, 4.3, 0.06);
    for (const v of [-2.6, 2.6]) { const [x, y] = c.on(head[1], 42, v * 7); disc(ctx, x, y, 0.8, '#0f120a'); }
    // てまえの あし・うで
    bellLimb(ctx, c, footN, { bars: [0.25, 0.6], seed: 5, hand: toesN, web: 0.6 });
    bellLimb(ctx, c, shinN, { bars: [0.2, 0.44, 0.68, 0.9], seed: 6 });
    bellLimb(ctx, c, thighN, { bars: [0.6, 0.86], seed: 7, root: [...thighN.c[0].slice(0, 2), 15, '122,170,38'], open: [...c.P(28, 9, 17), 17], under: core });
    bellLimb(ctx, c, armN, { bars: [0.42, 0.58, 0.74, 0.9], seed: 8, root: [...armN.c[0].slice(0, 2), 10, '136,184,42', 1.1], under: core, hand: handN, w: 2.9 });
    redHem(ctx, armN, 22, 32, 17207); // うでの 下の ふちに のぞく 赤（13 の 写真）
  },
};

// ---------- スズガエル 2まいめ（したから みた おなか） ----------
// ガラスの いたに すわった ところを、ガラスの 下から 見た すがた。形は 07（おなか）・08（のどと 手）の 写真で たしかめた:
//   からだの はば 0.58・あごの はばは おなかの はばの 7わり（07）・おなかは まんなかより すこし うしろが いちばん ひろく、おしりは まるく とじる・
//   うしろあし（03・09。はなさき〜おしりが 1）: もも 0.42〜0.44・すね 0.38・太さ 0.2〜0.22、足くびから いちばん ながい ゆびの さき 0.47・
//   赤と 黒は だいたい 半分ずつ。黒は かどの まるい しみが 2〜4こ つながった 形で、赤が あみのめに のこる。のど・むね・おなかで もようが とぎれない
// - はじめは「せなかを そらせて おなかを 見せる ポーズ」を 描いたが、ねそべった 人が 手を ふる すがたに 見えたので、おなかの もようが そのまま わかる この むきに した
// - あしを まっすぐ ひろげると、つぶれた カエルや 標本に 見える。4本とも まげて、ガラスに つかまる ときの 形に する。左右の まげ方は かえる
// - 足を すねの 上に かさねると、すねが かくれて うしろあしが「手の ついた うで」に 見えた。もも → ひざ → すね → 足を 1つずつ はなして 見せ、足は うしろの そとへ むける
// - あたまを 左へ たおすと、どちらが あたまか すぐ わからなかった。ほぼ 上むき（すこしだけ 左）に する
// - ももは おしりの いちばん うしろから 出す（03・09 の 写真）。前よりに つけると、ももの うしろに おしりが 風船の ように ぶらさがって 見えた
// - グラスフロッグの 2まいめも 下から だが、あちらは すきとおった ほそい 体と きゅうばん。こちらは 赤と 黒の ずんぐりした たまごがたの 体・ふとい あし・きゅうばんの ない ゆび
// - 黒い しみを ぎざぎざに すると くだけた タイルに 見えた。玉と 玉を とけあわせた 形（blob）で かどを まるく する
const BELLY = (() => {
  // からだの 座標（x ＝ あたま(-) → おしり(+)、y ＝ よこ）から 紙へ。あたまは 上（まっすぐだと 標本に 見えるので 10度 だけ 左へ かたむける）
  const tilt = (80 * PI) / 180;
  const [ca, sa] = [Math.cos(tilt), Math.sin(tilt)];
  const T = ([x, y, ...r]) => [x * ca - y * sa, x * sa + y * ca, ...r];
  const all = (l) => l.map(T);
  const E = (x, y, rx, ry, k, rot = 0) => ({ e: [...T([x, y]), rx, ry, rot + tilt], k });
  const core = [E(4, 0, 24, 23.8, 6), E(24.6, 0, 14.6, 9.6, 5), E(-10, 0, 16, 18.4, 6), E(-24.6, 0, 15, 16.2, 6), E(-31, 0, 11.6, 13, 6)];
  const eyes = [E(-26.8, -15.8, 5, 5, 0.8), E(-26.8, 15.8, 5, 5, 0.8)];
  const L = (j) => limbShape(all(j));
  // うで 2本 → [もも, すね] 2くみ。ももは おなかの うしろから よこへ、ひざは そとの まえ、すねは うしろへ もどる。
  // ももと すねを べつの 帯に するのは、1本の 帯だと するどく まがる ひざの うちがわが つぶれて ふさがる ため
  const limbs = [
    L([[-15, -10, 7.4], [-10, -19, 6.2], [-6, -27, 5.4], [-9.4, -32.6, 5], [-17, -37, 3.7], [-20.6, -39, 3.3]]),
    L([[-15, 10, 7.4], [-12, 19.6, 6.2], [-10.4, 28.4, 5.4], [-15, 33.4, 5], [-23.4, 35.4, 3.7], [-27.4, 36.2, 3.3]]),
    L([[27.4, -5.6, 7.6], [20.4, -17.4, 9.6], [14.6, -28.6, 8.4], [9.6, -37.4, 6.4]]),
    L([[10.2, -38.4, 6], [19, -41.4, 8.2], [29.6, -43.2, 7.4], [40.4, -44.2, 4.4], [46.6, -45.4, 3.6], [52, -46.8, 3.6]]),
    L([[27.4, 5.6, 7.6], [22, 18, 9.6], [17.6, 30.4, 8.4], [14.4, 40.2, 6.4]]),
    L([[15.8, 41, 6], [25, 43, 8.2], [35.4, 41.4, 7.4], [45.4, 38.4, 4.4], [51.6, 37.4, 3.6], [56.6, 37.4, 3.6]]),
  ];
  const deg = PI / 180;
  // 手・足の ゆび: at ＝ 手のひらの まんなか、turn ＝ 手の むき（0 ＝ 前、＋ ＝ そと、180 ＝ うしろ）、side ＝ -1 右・1 左。list ＝ [むき, ながさ, まがり]。手は 1ばんが 体に ちかい がわ
  const digits = ([x, y], side, turn, list, w) => list.map(([d, len, b]) => {
    const f = (d + turn) * deg;
    const [dx, dy] = [-Math.cos(f), Math.sin(f) * side];
    const P = (k, q) => T([x + dx * len * k - dy * q * side, y + dy * len * k + dx * q * side]);
    const line = [P(0.12, 0), P(0.55, b), P(1, 0)];
    return { line, tip: line[2], mid: line[1], pts: bandOf(line, [1.5, 1.05, 0.9, 0.86, 0.7].map((k) => k * w), 18) };
  });
  const hand = [[-52, 9.6, 0.6], [-14, 12.6, 0.4], [18, 13.4, -0.4], [58, 10.8, -0.6]];
  // 足は 1ばん（いちばん みじかい）が 前・そとがわ、ながい 4ばん・5ばんが うしろがわ（09 の 写真の 両足）。
  // うしろの そとへ むけた 足は、すわった ときと ちがって 1ばんが 前へ まわる。逆に すると 左右の 足を とりかえた ように なる
  const foot = [[-62, 12, -0.5], [-34, 16.6, -0.6], [-8, 21.4, -0.4], [14, 25.4, 0.5], [40, 20, 0.8]];
  const palms = [[-21.8, -39.8], [-28.8, 36.6]];
  const pads = [[53.4, -47.4], [58.2, 37.6]];
  const hands = [digits(palms[0], -1, 58, hand, 2.7), digits(palms[1], 1, 30, hand, 2.7)];
  const feet = [digits(pads[0], -1, 142, foot, 2.7), digits(pads[1], 1, 158, foot, 2.7)];
  // みずかき: ゆびの つけねから 半分くらい まで。ふちは あさく くぼむ
  const webs = feet.map((f, i) => {
    const o = T(pads[i]);
    const at = (t, k) => [mix(o[0], t[0], k), mix(o[1], t[1], k)];
    return [o, ...f.flatMap((t, j) => { const n = f[j + 1]; return n ? [at(t.tip, 0.8), at([(t.tip[0] + n.tip[0]) / 2, (t.tip[1] + n.tip[1]) / 2], 0.68)] : [at(t.tip, 0.8)]; })];
  });
  const parts = [...core, ...eyes, ...limbs.map((l, i) => ({ p: l.pts, k: [5, 5, 2, 1.6, 2, 1.6][i] })), ...palms.map((p) => ({ e: [...T(p), 4.2, 4.5, tilt], k: 3 })), ...pads.map((p) => ({ e: [...T(p), 4.6, 4.4, tilt], k: 3 }))];
  return { T, all, tilt, core, limbs, palms, pads, hands, feet, webs, parts };
})();
// 黒い しみの あみ。まるい 玉を ふぞろいに ばらまき、となりと ほそい くびれで つないで 1つの 形に とかす
function bellyBlots() {
  return keep('belly', () => {
    const { T, limbs } = BELLY;
    const rnd = seeded(17321);
    const spots = [];
    const put = (x, y, r, gap) => {
      if (spots.some((q) => Math.hypot(q.x - x, q.y - y) < (gap + q.gap) / 2)) return;
      spots.push({ x, y, r, gap, rot: rnd() * PI, k: rnd() });
    };
    const half = [[-43, 5], [-38, 11], [-28, 14.6], [-16, 15], [-6, 18], [9, 20], [22, 18], [33, 13], [41, 7]];
    for (let i = 0; i < 1400; i++) {
      const x = mix(-43, 41, rnd());
      const j = Math.max(1, half.findIndex(([u]) => u >= x));
      const w = mix(half[j - 1][1], half[j][1], (x - half[j - 1][0]) / (half[j][0] - half[j - 1][0]));
      const [px, py] = T([x, (rnd() * 2 - 1) * w]);
      const s = x < -16 ? 0.84 : 1;
      put(px, py, (2 + rnd() * 1.4) * s, 6.8 * s);
    }
    limbs.forEach((l, i) => {
      for (let q = 0; q < 160; q++) {
        const [x, y, r] = l.c[Math.floor(mix([9, 9, 13, 2, 13, 2][i], l.c.length - 3, rnd()))];
        const [f, k] = [rnd() * PI * 2, rnd() * 0.85];
        put(x + Math.cos(f) * r * k, y + Math.sin(f) * r * k, 1.3 + rnd() * r * 0.16, 6);
      }
    });
    const parts = [];
    spots.forEach((o, i) => {
      parts.push({ e: [o.x, o.y, o.r * (1.05 + o.k * 0.4), o.r * 0.9, o.rot], k: 2.6 });
      const near = spots.slice(0, i).map((n) => [Math.hypot(n.x - o.x, n.y - o.y), n]).filter(([d]) => d < o.gap * 1.45).sort((p, q) => p[0] - q[0]);
      for (const [, n] of near.slice(0, o.k < 0.24 ? 2 : o.k < 0.92 ? 1 : 0)) parts.push({ c: [o.x, o.y, o.r * 0.6, n.x, n.y, n.r * 0.6], k: 2.6 });
    });
    return blob(parts, { step: 0.7, tol: 0.08, all: true });
  });
}
const bellyView = {
  box: [-54, -47, 76, 91],
  draw(ctx) {
    const { T, all, tilt, core: CORE, limbs, palms, pads, hands, feet, webs, parts } = BELLY;
    const edge = '#1c2410';
    const [red, warm] = ['#ea591d', '#f58238'];
    const whole = rough(blob(parts, { step: 0.75 }), 3.2, 0.36, 17322);
    // ゆびの はら: まんなかは 黒く、赤だいだいは つけねと さきだけ（07・08 の 写真。ぜんぶ 赤いと、人の 手に 見えた）。
    // さかいは ぼかしすぎると こげた ように 見えるので、みじかく きりかえる
    const black = '#1f1b18';
    const finger = (d) => shape(ctx, d.pts, lgrad(ctx, ...d.line[0], ...d.tip, [red, red, red, red, red, '#a53e14', black, black, black, black, black, '#c24a18', warm, warm, warm]), null);
    // ふちの 線は さきに ぜんぶ 引き、その 上から ぬる（手くび・足くびに 切り口の 線を 出さない ため）
    for (const w of webs) shape(ctx, w, '#a83a14', edge, 1);
    for (const d of [...hands, ...feet].flat()) shape(ctx, d.pts, null, edge, 1.3);
    shape(ctx, whole, null, edge, 1.5);
    shape(ctx, whole, rgrad(ctx, ...T([-6, -6]), 62, ['#f2682a', red, '#e2531a', '#d94c16']), null);
    const rim = keep('bellyRim', () => {
      // せなかの みどりの はだが りんかくの きわに ほそく のぞく。いぼの ぶんだけ はばが かわる。手のひらと 足の うらには 出さない
      const rnd = seeded(17323);
      const ok = ([x, y]) => [...palms, ...pads].every((p) => { const [u, v] = T(p); return Math.hypot(x - u, y - v) > 8.4; });
      const out = { green: [], black: [], warts: [] };
      const [hx, hy] = T([-28, 0]);
      let run = 0;
      whole.forEach((p, i) => {
        const q = whole[(i + 1) % whole.length];
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        run += d;
        if (run < 2.1 || !ok(p)) return;
        run = 0;
        const f = Math.atan2(q[1] - p[1], q[0] - p[0]);
        const r = (0.75 + rnd() * 0.8) * (1.15 + 0.5 * Math.sin(i * 0.11) * Math.sin(i * 0.037 + 1)) + (Math.hypot(p[0] - hx, p[1] - hy) < 19 ? 0.7 : 0); // うわくちびるの ところは すこし はばひろく のぞく
        out.black.push(patch(p[0], p[1], 2.4, r + 0.8, f, rnd, 8, 0.2));
        if (rnd() < 0.24) return; // ところどころ 黒で とぎれる
        out.green.push(patch(p[0], p[1], 2.7, r, f, rnd, 8, 0.2));
        if (rnd() < 0.7) out.warts.push([{ x: p[0] + Math.sin(-f) * -0.7, y: p[1] - Math.cos(f) * -0.7, face: 1, dir: 0 }, 0.7 + rnd() * 0.35]);
      });
      return out;
    });
    const body = blob(CORE, { step: 0.8 });
    within(ctx, whole, () => {
      patches(ctx, bellyBlots(), '#1d1a18');
      patches(ctx, rim.black, '#1f211a');
      // 目の ふくらみ: 下からは まぶたの はしだけが あごの よこに のぞく（目の 玉まで 描くと、せなかがわから 見た 顔に なった）
      for (const s of [-1, 1]) for (const [y, r, c] of [[16.2, 5.2, '#1f211a'], [17.6, 4.4, '#6f9a24'], [18.4, 3.4, '#86b42c']]) oval(ctx, ...T([-26.8, y * s]), r, r * 0.8, c, null, 0, tilt);
      patches(ctx, rim.green, '#86b42c');
      warts(ctx, rim.warts, BELL_WART);
      // おなかの まるみ: うで・ももの つけねに おちる かげ
      for (const [w, a] of [[5, 0.05], [3.2, 0.06], [1.6, 0.08]]) stroke(ctx, body, `rgba(40,8,0,${a})`, w);
    });
    // うで・あしの まるみは 右下の かげだけ（あかるい 帯も のせると、つけねに くさびの 形の すじが 出た）
    for (const [i, l] of limbs.entries()) roundLimb(ctx, l, { from: i === 3 || i === 5 ? 0 : 9, steps: 6, dark: 'rgba(40,10,0,0.05)', light: null, taper: 12 });
    volume(ctx, whole, { dark: 0.08, wide: 3.4, light: 0.04 });
    within(ctx, whole, () => {
      // あごの ふち（口の 線）。りんかくの すこし 内がわを とおり、目の 下で きえる
      const jaw = all([[-22.6, -13.6], [-30, -12.6], [-37, -8.8], [-40.6, 0], [-37, 8.8], [-30, 12.6], [-22.6, 13.6]]);
      shape(ctx, bandOf(jaw, [0.1, 0.8, 1, 1, 1, 0.8, 0.1], 30), '#14120e', null);
      // のどと むねの さかいの しわ
      for (const [w, a] of [[2.4, 0.12], [1.1, 0.2]]) stroke(ctx, all([[-15.6, -12], [-12.6, -5], [-12, 1], [-13, 7], [-16, 12.4]]), `rgba(30,6,0,${a})`, w);
      // ぬれた つや（のど・むね・おなか）
      for (const [x, y, r, a] of [[-29, -4, 9, 0.2], [-2, -8, 13, 0.2], [12, -7, 14, 0.2], [27, -4, 10, 0.14]]) haze(ctx, ...T([x, y]), r, '255,226,196', a);
    });
    for (const d of [...hands, ...feet].flat()) finger(d);
    within(ctx, whole, () => { for (const p of [...palms, ...pads]) haze(ctx, ...T(p), 7, '234,89,29', 1); }); // ゆびの つけねの 切り口を けす
    // 足の うらにも 黒い しみ（赤 1色だと、人の 手のひらに 見えた）。1つだけに する（2つ ならべると 顔に 見えた）
    patches(ctx, keep('soles', () => { const rnd = seeded(17330); return pads.map(([x, y], i) => patch(...T([x - 2.6, y + (i ? 1.2 : -1)]), 3.2, 1.7, i ? 1.1 : 1.9, rnd, 11, 0.2)); }), '#1d1a18');
  },
};

// ---------- サンバガエル（ほぼ よこの すこし 上から・左むき。たまごを まいた オス） ----------
// 写真で はかった 比（はなさき〜おしりを 1 と する。13・46・48 ＝ きいろい たまご、11・12 ＝ すがた、41 ＝ 横顔・いぼ・目、05・06 ＝ はだ）:
//   あたま 0.33・どうの はば 0.42・高さ 0.33・目の 直径 0.11（ひとみは たてに ほそい）・たまごの 直径 0.075〜0.09（目より 小さい）・
//   見えて いる たまご 17〜30こ・うでの 太さ 0.13・ももの 太さ 0.19。たまごは 足くびから ももの うしろ・おしりへ 1まとまりに かたまり、せなかより すこしだけ 上に 出る
// - ななめ うしろから 見ると、むこうの 目の ふくらみが 首の こぶに 見えた。13・41・46 の 写真の ように、てまえの 目の すぐ 上（すこし 前）に 来る むきに する
// - ニホンヒキガエルのような 目の うしろの 大きな ふくらみは ない。いぼは 小さく、目の うしろから わきへ だいだいいろの いぼが すこし
const NURSE = (() => {
  const c = camera(9, 16, 1.25);
  const balls = [[6, 0, 15, 26, 19, 14], [22, 0, 12.4, 13, 15.4, 11.4], [-11, 0, 18, 15, 17, 13], [-25, 0, 21.6, 13.6, 15.4, 9.8]];
  const farLid = [-28.4, -9.6, 27.4, 5, 5, 4.2];
  const L = (j) => limbShape(c.J(j));
  const EGG = 3;
  // たまごの かたまりは、紙の 上で「おしり〜ももの うしろ」の まるい かたまりと「手前の 足くび」の しっぽの 中に、すこし かさねて つめる。
  // 列を 1本ずつ ならべると、ビーズの のれんや つみあげた ふうせんに 見えた。写真では ひもが こんがらがって、まるい 1まとまりに なる
  const beads = (() => {
    const rnd = seeded(17452);
    const gap = 6.7;
    const out = [];
    for (let j = -6; j < 9; j++) {
      for (let i = -4; i < 5; i++) {
        const x = 38 + (i + (j % 2 ? 0.5 : 0)) * gap + (rnd() - 0.5) * 2.4;
        const y = -20 + j * gap * 0.86 + (rnd() - 0.5) * 2.4;
        const main = Math.hypot((x - 35.8) / 15.6, (y + 22) / 13.6);
        const tail = Math.hypot((x - 42) / 7.4, (y + 2) / 8.4);
        if (Math.min(main, tail) < 1) out.push({ x, y, d: rnd() * 0.8 - main * 0.6 + (tail < 1 ? 0.6 : 0) });
      }
    }
    return out;
  })();
  return {
    c, balls, farLid, beads, egg: EGG * c.s,
    core: [...balls.map((b, i) => ({ e: c.E(b), k: [6, 6, 6, 4][i] })), { e: c.E([-34, 0, 19.8, 10, 10.6, 7]), k: 5 }, { e: c.E([-28, 9.8, 29.4, 6, 5.4, 5]), k: 2.4 }, { e: c.E(farLid), k: 3 }],
    armN: L([[-12, 12, 16, 6.4], [-7, 21, 11.6, 6], [-6, 26, 7.4, 5], [-14, 29, 4.6, 4.2], [-22, 29.6, 2.6, 2.7], [-25, 29.6, 2, 2.6]]),
    armF: L([[-10, -12, 14, 6], [-10, -20, 9, 5], [-15, -23, 5, 4], [-22, -23, 2.6, 2.7], [-24, -23, 2, 2.5]]),
    thighN: L([[22, 9, 12, 9.4], [15, 19, 12, 9.2], [7, 27, 10.6, 7], [4, 29, 9, 5.6]]),
    shinN: L([[4, 29, 8.4, 5.2], [15, 32, 6.6, 5.8], [27, 31.6, 5.4, 4.4], [34, 31, 4, 3.4]]),
    footN: L([[34, 31.4, 3, 3], [26, 36, 2.4, 2.8], [17, 39, 2, 2.6], [11, 40, 1.8, 2.4]]),
    thighF: L([[22, -6, 9, 8], [12, -15, 8, 7.6], [4, -22, 6, 6], [2, -24, 5, 5]]),
    handN: [[-25, 29.6, 2], [[-41.6, 8.4], [-45, 9.8], [-44.6, 12.6], [-38, 14.6]].map((q) => c.G(...q))],
    handF: [[-24, -23, 2], [[-41, -7], [-43, -5], [-42, -2.6], [-36.6, -1.4]].map((q) => c.G(...q))],
    toesN: [[12, 40, 1.8], [[6, 9.2], [-1.2, 12.2], [-6, 14.4], [-7.4, 17.4], [0.4, 20]].map((q) => c.G(...q))],
  };
})();
const NURSE_TONE = ['#bdb091', '#a69878', '#8b7e61', '#6b604a'];
const NURSE_WART = ['rgba(178,167,136,0.75)', 'rgba(56,48,32,0.42)', 'rgba(250,244,222,0.6)'];
// 手前と むこうの あし（はいいろの 地に、みどりがかった 黒の こまかい はん点）。
// ふちは ほかの 種類より 細く、いぼも 小さい（太い 線と 大きな つぶで 描くと、ひとつだけ あらい 絵に 見えた）
const NURSE_EDGE = '#4b4231';
function nurseLimb(ctx, c, line, { seed, dim = 0, root = null, open = root, hand = null, w = 1.9, under = null, pale = 0 }) {
  const rnd = seeded(seed);
  const l = { c: line.c, pts: rough(line.pts, 2.4, 0.16, seed + 40) };
  const n = l.c.length;
  const mid = l.c[Math.floor(n / 2)];
  const R = Math.max(...l.c.map((p) => p[2]));
  const tone = dim ? ['#968a70', '#83785f', '#6f654f', '#5a513f'] : NURSE_TONE;
  const D = hand ? bellFingers(c, hand, w, [1.9, 1.15, 0.8, 0.62], 0.5) : [];
  for (const d of D) shape(ctx, d.pts, null, NURSE_EDGE, 0.85);
  if (root) openEdge(ctx, l.pts, open, NURSE_EDGE, 0.95);
  else shape(ctx, l.pts, null, NURSE_EDGE, 0.95);
  // つけねは ほんの すこしだけ すきとおらせて からだに つなぐ（ひろく すきとおらせると、下の いぼや こまくが すけて 見えた）
  shape(ctx, l.pts, root ? rgrad(ctx, root[0], root[1], root[2] * 1.8, [0, 0.35, 0.8, 1, 1, 1, 1].map((a) => `rgba(166,153,123,${a})`)) : lgrad(ctx, mid[0] - R, mid[1] - R * 1.5, mid[0] + R * 0.7, mid[1] + R * 1.4, tone), null);
  for (const { b, t, pts } of D) shape(ctx, pts, lgrad(ctx, ...b, ...t, [tone[1], tone[1], dim ? tone[0] : '#bdb299']), null);
  within(ctx, l.pts, () => {
    // うちがわ（下の ふち）は 白っぽい
    if (pale) for (let i = 0; i < 7; i++) shape(ctx, bandOf(l.c.slice(pale).map(([x, y, q]) => [x - q * 0.3, y + q * 0.8]), [0.5, 1.4 + i, 1.6 + i * 1.1, 1.4 + i], 16), 'rgba(222,214,196,0.08)', null);
    const { small, flecks } = keep(`nurse${seed}`, () => {
      const put = [];
      const small = [];
      const flecks = [];
      for (let i = 0; i < n * 18; i++) {
        const [x, y, r] = l.c[Math.floor(rnd() * n * 0.96)];
        const [a, k] = [rnd() * PI * 2, Math.sqrt(rnd()) * 0.92];
        const o = { x: x + Math.cos(a) * r * k, y: y + Math.sin(a) * r * k, face: 1 - k * 0.6, dir: a };
        if (root && Math.hypot(o.x - root[0], o.y - root[1]) < root[2] * 0.3) continue;
        if (put.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 2.3)) continue;
        put.push(o);
        if (put.length % 2) flecks.push(patch(o.x, o.y, 0.5 + rnd() * rnd() * 1.3, 0.4 + rnd() * 0.4, rnd() * PI, rnd, 7, 0.3));
        else small.push([o, 0.42 + rnd() * 0.32]);
      }
      return { small, flecks };
    });
    patches(ctx, flecks, 'rgba(62,60,40,0.68)');
    warts(ctx, small, NURSE_WART);
  });
  if (under) within(ctx, under, () => { for (const [k, a] of [[4.4, 0.05], [3, 0.06], [1.8, 0.07], [0.9, 0.08]]) openEdge(ctx, l.pts, [open[0], open[1], open[2] * 0.85], `rgba(40,32,16,${a})`, k); });
  roundLimb(ctx, l, { from: root ? 7 : 0, ...SOFT, taper: 16 });
}
// たまご 1つ: すこし すきとおった クリームいろ（46・13・48 の 写真）。光は つやの ない ぼんやりした もの、下の ふちは 光が ぬけて ほんのり あかるい。
// つよい 光と こい ふち線を つけると、みがいた 金の 玉に 見えた。ところどころ 中の 黒い てん（そだちはじめの 子）が 見える
function eggBead(ctx, x, y, r, tint, dot) {
  // 左上の あかるさは 玉の ぼかしの まんなかに ふくめる（光の ぼかしを べつに のせると、たまごの 数だけ 重く なる）
  disc(ctx, x, y, r, rgrad(ctx, x - r * 0.3, y - r * 0.36, r * 1.45, tint), 'rgba(122,92,42,0.7)', 0.24);
  haze(ctx, x + r * 0.3, y + r * 0.42, r * 0.62, '255,240,190', 0.4);
  if (dot) disc(ctx, x + dot[0] * r, y + dot[1] * r, 0.34, 'rgba(74,52,22,0.7)');
}
const midwifeToad = {
  group: 'alytid', level: 2, similar: ['wrinkledFrog', 'japaneseToad', 'fireBelliedToad'],
  box: [-62, -46, 56, 23],
  draw(ctx) {
    const { c, balls, farLid, beads: loose, egg, core: CORE, armN, armF, thighN, shinN, footN, thighF, handN, handF, toesN } = NURSE;
    const rnd = seeded(17401);
    const P = c.P;
    shape(ctx, ell(...P(6, 14, 0), 44, 8, 30), 'rgba(70,58,44,0.09)', null);
    nurseLimb(ctx, c, armF, { seed: 21, dim: 1, hand: handF });
    nurseLimb(ctx, c, thighF, { seed: 22, dim: 1 });
    const core = rough(blob(CORE, { step: 0.8 }), 2.4, 0.2, 17402);
    shape(ctx, core, lgrad(ctx, ...P(-6, -14, 30), ...P(6, 20, 2), NURSE_TONE), null);
    within(ctx, core, () => {
      // くちびる・のど・よこばらは 白っぽい はいいろ（04・05・46 の 写真）。さかいを ぼかす
      for (const b of keep('nursePale', () => [0, 1.6, 3.3, 5, 6.6, 8.3, 10, 11.6, 13].map((i) => bandOf([P(-45, 2, 13.4), P(-37, 10, 12.6), P(-26, 15, 11), P(-12, 18, 7), P(4, 19.6, 4), P(20, 18, 3)], [2 + i, 4 + i * 1.1, 6 + i * 1.1, 8 + i * 1.1, 8 + i * 1.1, 3 + i], 24)))) shape(ctx, b, 'rgba(222,216,202,0.13)', null);
      // こい まだら（みどりがかった 黒。ちいさく ふぞろい）
      // たまごと てまえの すねで すっかり かくれる ところには 描かない
      const hid = (o) => loose.some((b) => Math.hypot(b.x - o.x, b.y - o.y) < egg * 0.7) || covered(shinN.pts, o.x, o.y, 1.4);
      patches(ctx, keep('nurseSpots', () => c.scatter([...balls, farLid], 4, 17404).filter((o) => o.up > 0).map((o) => patch(o.x, o.y, (0.7 + o.k * o.k * 1.9) * (0.4 + 0.6 * o.face), 0.7 + o.k * 0.9, o.dir, rnd, 9, 0.32))), 'rgba(62,60,40,0.62)');
      warts(ctx, keep('nurseSmall', () => c.scatter([...balls, farLid], 2.6, 17403).filter((o) => !hid(o)).map((o) => [o, 0.42 + o.k * o.k * 0.72])), NURSE_WART);
      // 目の うしろから わきへ ならぶ だいだいいろの いぼ
      for (const [u, v, h, q] of [[-15.4, 13.4, 28, 1.1], [-9.4, 14.6, 25.4, 0.9], [-3, 16.4, 21.6, 1.15], [4, 17.4, 20.6, 0.8], [10, 17.4, 19.6, 1]]) { const [x, y] = P(u, v, h); wart(ctx, { x, y, face: 1, dir: 0 }, q, ['#b8764c', 'rgba(70,40,18,0.45)', 'rgba(250,220,190,0.55)']); }
      // こまく（目の すぐ うしろ。うすい まる）と 口の 線
      oval(ctx, ...P(-19.6, 14.6, 24), 2.3, 2.9, 'rgba(140,124,102,0.5)', 'rgba(64,54,36,0.35)', 0.35);
      shape(ctx, bandOf([P(-44.6, 1, 18), P(-41.4, 7, 17.6), P(-35.4, 11.4, 17.4), P(-28, 14.6, 17.6), P(-22.4, 16, 17.6)], [0.4, 0.75, 0.7, 0.55, 0.1], 24), 'rgba(52,42,26,0.85)', null);
    });
    volume(ctx, blob(CORE, { step: 0.8 }), { dark: 0.13, wide: 4, light: 0.08 });
    shape(ctx, core, null, NURSE_EDGE, 0.5);
    for (const v of [-2.4, 2.8]) disc(ctx, ...P(-41.6, v, 22.8), 0.55, '#2a2216');
    // 目（きんいろ。ひとみは たてに ほそい）
    nurseEye(ctx, ...P(-29.8, 14, 28.9), 4.7, 4.9);
    // 手前の あし
    nurseLimb(ctx, c, footN, { seed: 23, hand: toesN, w: 1.8 });
    nurseLimb(ctx, c, shinN, { seed: 24, pale: 3 });
    nurseLimb(ctx, c, thighN, { seed: 25, root: [...thighN.c[0].slice(0, 2), 8], open: [...P(24, 8, 17), 12], under: core });
    nurseLimb(ctx, c, armN, { seed: 26, root: [...armN.c[0].slice(0, 2), 4.4], open: [...P(-11, 12, 20), 7], under: core, hand: handN, w: 2, pale: 9 });
    // たまご: ひも → うしろの 玉から 順に（ひもは となりの 玉へ。ほとんど 玉に かくれる）
    const beads = loose.map((o, i) => ({ x: o.x, y: o.y, d: o.d, k: i % 5 })).sort((a, b) => a.d - b.d);
    // 玉が からだと あしに のって いる ところの かげ（からだの 外の しろい ところには 出さない）
    for (const area of [core, thighN.pts, shinN.pts]) within(ctx, area, () => { for (const [dy, k] of [[1.8, 1.3], [1.3, 1.12]]) patches(ctx, beads.map((b) => ell(b.x + 0.7, b.y + dy, egg * k, egg * k, 10)), 'rgba(44,32,12,0.16)'); });
    const string = [];
    beads.forEach((b, i) => { const near = beads.filter((q, j) => j > i && Math.hypot(q.x - b.x, q.y - b.y) < egg * 2.6)[0]; if (near) string.push([[b.x, b.y], [mix(b.x, near.x, 0.5) + 0.6, mix(b.y, near.y, 0.5) + 0.8], [near.x, near.y]]); });
    for (const l of string) { stroke(ctx, l, 'rgba(120,94,50,0.7)', 1.1); stroke(ctx, l, 'rgba(236,222,180,0.9)', 0.6); }
    const tints = [['#fdf8e6', '#f9edc6', '#f0dda2', '#e6cc89', '#dcbb70', '#cca75c', '#bd9348'], ['#fcf4de', '#f5e6b9', '#ebd494', '#dfc27d', '#d4b066', '#c49d54', '#b48a42'], ['#fdf9ea', '#f9efd0', '#f2e2b0', '#e8d296', '#dfc27c', '#d0ae66', '#c29a50']];
    const spot = { 1: [0.24, -0.06], 4: [-0.1, 0.3] };
    for (const b of beads) eggBead(ctx, b.x, b.y, egg * (0.93 + b.k * 0.03), tints[b.k % 3], spot[b.k]);
  },
};
// サンバガエルの 目: 黒っぽい 地に ほそい 金の すじが あみに なる。ひとみは たてに ほそい ひしがた（41 の 写真）。
// 金いろを べったり ぬると、まるい 金ボタンの ように 見えた
function nurseEye(ctx, x, y, rx, ry) {
  const rnd = seeded(17405);
  oval(ctx, x, y, rx + 0.7, ry + 0.7, 'rgba(206,196,168,0.9)', 'rgba(60,50,32,0.6)', 0.3);
  oval(ctx, x, y, rx, ry, '#17120a');
  within(ctx, ell(x, y, rx, ry, 24), () => {
    disc(ctx, x, y, ry, rgrad(ctx, x, y, ry, ['#6e5626', '#7a602c', '#4a3a1a', '#1c150a']));
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * PI * 2 + rnd() * 0.2;
      const [p, q, b] = [0.4 + rnd() * 0.16, 0.7 + rnd() * 0.24, (rnd() - 0.5) * 0.5];
      const up = Math.abs(Math.sin(a)); // 上と 下に 金が 多く、左右は 黒い
      stroke(ctx, [[x + Math.cos(a) * rx * p, y + Math.sin(a) * ry * p], [x + Math.cos(a + b) * rx * (p + q) / 2, y + Math.sin(a + b) * ry * (p + q) / 2], [x + Math.cos(a + b * 0.4) * rx * q, y + Math.sin(a + b * 0.4) * ry * q]], `rgba(226,190,104,${0.25 + 0.6 * up})`, 0.2 + up * 0.14);
    }
    ctx.fillStyle = lgrad(ctx, x, y - ry, x, y + ry * 0.4, ['rgba(14,10,4,0.6)', 'rgba(14,10,4,0.15)', 'rgba(14,10,4,0)']);
    ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  });
  shape(ctx, [[x, y - ry * 0.74, 1], [x + rx * 0.3, y - ry * 0.05], [x, y + ry * 0.74, 1], [x - rx * 0.3, y - ry * 0.05]], '#070503', 'rgba(214,176,92,0.7)', 0.2);
  disc(ctx, x - rx * 0.36, y - ry * 0.4, 0.62, 'rgba(255,255,255,0.85)');
  // 目の 上の まぶたの ふくらみ
  stroke(ctx, [[x - rx * 1.06, y - ry * 0.7], [x - rx * 0.2, y - ry * 1.26], [x + rx * 0.8, y - ry * 1.06], [x + rx * 1.24, y - ry * 0.5]], 'rgba(70,58,38,0.55)', 0.5);
  stroke(ctx, [[x - rx * 0.96, y - ry * 0.98], [x - rx * 0.1, y - ry * 1.44], [x + rx * 0.9, y - ry * 1.2]], 'rgba(238,230,206,0.45)', 0.7);
}

export const SPECIES = { clawedFrog, fireBelliedToad, midwifeToad };
// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。3つめ ＝ 番号を 出す がわ: -1 左・1 右）
export const MARK_POINTS = {
  clawedFrog: [[...CLAW.T([52, 4]), 1], [...CLAW.feet[0].mids[2][1], 1], [...CLAW.feet[1].toes[1].tip, -1], [...CLAW.T([9.6, -7.8]), -1]],
  fireBelliedToad: [[26, -34, 1], [6.5, -27.4, 1], [...BELL.armN.c[26].slice(0, 2), -1], [...BELL.c.P(-26, 6, 18), -1]],
  midwifeToad: [[46, -22, 1], [11.4, -24, 1], [...NURSE.c.P(-8, 4, 27), 1], [...NURSE.c.P(-29.8, 14, 28.9), -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
// 2まいめ: 下から 見て いるので、せなかの 色と いぼは 数えない
fireBelliedToad.alt = {
  ...bellyView,
  marks: [[3, ...BELLY.T([28.1, -8.6]), 1]],
};
