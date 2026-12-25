// catalog/plant16.js — しょくぶつの ずかん画: 木の 実（サクランボ・ブルーベリー）と ふしぎな しょくぶつ（カカオ・バオバブ・モウセンゴケ）。v0.45.0 で 足した 5種。部品は plant.js、作り方は plant12.js・plant13.js と 同じ。
// にた ものと 色だけで なく りんかくでも 分かれる ように する:
//   サクランボ ＝ えだの 1点から 2〜3本ずつ 出る ながい えと、小さい まるい み（リンゴは 大きい みが 1つずつ・えが みじかい、トマトは みどりの 星の へた）
//   ブルーベリー ＝ 下から 立つ えだの 先に すきまの ある まばらな つぶ。つぶの 先に 5つに われた かんむり（ブドウは つるから さがる びっしりの ふさ）
//   カカオ ＝ 木の みきの 一部。みきから じかに ふとい えで さがる、たての みぞの ふかい み（えだ 1本では この 木の ふしぎが 見えない ので、みきを 描く）
//   バオバブ ＝ 木 ぜんたい（木の 形が 名物）。上まで ほぼ 同じ 太さの みきと、てっぺんだけの ねの ような えだ
//   モウセンゴケ ＝ ほそい えの 先の まるい はと、まわりに 出る 毛と しずく（ハエトリソウは ひらたい えと 2まいの わな）
// 写真は 見くらべられなかった（写真の ある サイトに ことわられた）。5種とも 文の 資料（みの たて・よこの 比、えの 長さ、カカオの みぞの 数と たねの 列、
// バオバブの みきの 太さと えだの むき、モウセンゴケの はの 大きさと 毛の ならび）と 一般知識だけで 描いた。

import { PI, shape, stroke, disc, within, rgrad, lgrad, seeded, ell, resample, trace, snake } from '../draw.js';
import { TAU, place, tiltPts, stalk, petalPts, soilShadow } from './plant.js';

// ---------- 5種で 使う 部品（光・かげ・は・えだは plant12.js と 同じ 作り。絵の 手ざわりを そろえる ため） ----------

// たくさんの みじかい 線を 1つの パスで 描く（しま・毛・脈を 1本ずつ stroke すると おそい）。
// cap = 'butt' は はしを まるく しない（数百本の 毛や しまは、まるい はしの 計算だけで 描く 時間が 2ばいに なる）
function lines(ctx, segs, color, w, cap = 'round') {
  ctx.beginPath();
  for (const seg of segs) {
    ctx.moveTo(seg[0][0], seg[0][1]);
    for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i][0], seg[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = cap;
  ctx.lineJoin = cap === 'butt' ? 'bevel' : 'round';
  ctx.stroke();
}

// たくさんの 小さな まるを 1つの パスで（はだの 点）
function dotsOf(ctx, list, fill) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

// たくさんの 小さな 形を 1つの パスで ぬる（1つずつ ぬると おそい）
function multi(ctx, polys, fill) {
  if (!polys.length) return;
  ctx.beginPath();
  for (const p of polys) trace(ctx, p, true);
  ctx.fillStyle = fill;
  ctx.fill();
}

// ぼんやり した 光・色の だまり（たてと よこの 大きさを かえられる）。rgb = '255,255,255'
function glow(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.62})`, `rgba(${rgb},${a * 0.2})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// ふちへ むかう ぼかし（まるみの かげ・下の てりかえし）。中心を 左上へ ずらすと、右下の ふちだけに つく。
// from = ぼかしの はじまる 所（はんけいの わりあい）。ほそい 帯を かさねると スマホの 大きな 画面で しま（段）に 見えるので、
// まるい グラデーション 1まいで 作る
function edgeShade(ctx, x, y, rx, ry, rgb, a, from = 0.6, to = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx * to, [`rgba(${rgb},0)`, `rgba(${rgb},${a * 0.14})`, `rgba(${rgb},${a * 0.45})`, `rgba(${rgb},${a})`], 0, 0, rx * from);
  ctx.fillRect(-rx * 1.4, -rx * 1.4, rx * 2.8, rx * 2.8);
  ctx.restore();
}

// まるい 実の ひょうめんの 点。上の まんなか（え の つけね）を pitch だけ こちらへ たおし、roll だけ 画面の 中で まわす。
// P(lat, lon): lat = 90度（え）〜 -90度（おしり）、lon = 0 が 正面。3つめは こちらを むいて いる ぐあい（0 より 小さい ＝ うら）。
// しま・あな・みぞを この 点で 描くと、実の まるみに そって まがり、ふちで つぶれる（平らな シールに 見えない）。
// dent = えの まわりの くぼみの ふかさ、taper = かたが はって 下が ほそい ぐあい
function ball(x, y, rx, ry, { pitch = 0.35, roll = 0, dent = 0, taper = 0 } = {}) {
  const [sp, cp, sr, cr] = [Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)];
  return (lat, lon) => {
    const [sl, cl] = [Math.sin(lat), Math.cos(lat)];
    let h = ry * sl;
    if (dent) h -= dent * Math.exp(-(((PI / 2 - lat) / 0.42) ** 2));
    const r = rx * cl * (1 + taper * sl);
    const px = r * Math.sin(lon);
    const z = r * Math.cos(lon);
    const py = z * sp - h * cp;
    return [x + px * cr - py * sr, y + px * sr + py * cr, (sl / ry) * sp * rx + cl * Math.cos(lon) * cp];
  };
}

// くだものの は 1まい。spine = はの まんなかの 線（つけね → 先。まがった はも 作れる）、w = はば。
// up・down = まんなかの 線の 左右の はばの わりあい（かたほうを せまく すると 横を むいた はに なる）。
// teeth・depth = ふちの ぎざぎざ、pos = いちばん ひろい 所、fat・slim = つけねがわ・先がわの ふくらみ（大きいほど ほそい）、dark = かげの 色
function blade(ctx, spine, w, { teeth = 0, depth = 0.1, pos = 0.45, fat = 0.8, slim = 1.05, up = 1, down = 1, tone, dark = '18,44,20', edge, vein, veins = 6, gloss = 0.2, seed = 1, edgeW = 0.5 }) {
  const q = seeded(seed * 977 + 13);
  const N = 40;
  const c = resample(spine, N + 1);
  const nor = c.map((_, i) => {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(N, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const prof = (t) => (t < pos ? Math.sin(((t / pos) * PI) / 2) ** fat : Math.sin((((1 - t) / (1 - pos)) * PI) / 2) ** slim);
  // t = つけね→先、v = -1（左がわの ふち）〜 1（右がわの ふち）
  const at = (t, v) => {
    const x = Math.max(0, Math.min(1, t)) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const f = x - i;
    const h = -v * (w / 2) * prof(Math.max(0, Math.min(1, t))) * (v < 0 ? up : down);
    return [c[i][0] + (c[i + 1][0] - c[i][0]) * f + nor[i][0] * h, c[i][1] + (c[i + 1][1] - c[i][1]) * f + nor[i][1] * h];
  };
  const side = (sg) => {
    const out = [];
    if (teeth) {
      for (let k = 0; k < teeth; k++) {
        const t0 = 0.07 + ((k + (q() - 0.5) * 0.3) / teeth) * 0.9;
        const d = depth * (0.7 + q() * 0.6);
        // 歯は 先の ほうへ かたむき、外がわが まるく ふくらむ（まっすぐ つなぐと のこぎりに 見える）
        out.push([...at(t0, sg * (1 - d)), 1], at(t0 + 0.42 / teeth, sg * (1 - d * 0.12)), [...at(t0 + 0.74 / teeth, sg * (1 + d * 0.16)), 1]);
      }
    } else for (let i = 1; i < 14; i++) out.push(at(i / 14, sg * (1 + (q() - 0.5) * 0.008)));
    return out;
  };
  // つけねは まるく ひろがる（角で はじめると 切った 紙に 見える）
  const out = [[...at(0, 0), 1], at(0.03, -1), ...side(-1), [...at(1, 0), 1], ...side(1).reverse(), at(0.03, 1)];
  // 光は 左上から: 左上を むいた がわを あかるく
  const n = nor[N >> 1];
  const lit = n[0] * -0.55 + n[1] * -0.83 >= 0 ? -1 : 1;
  const [p0, p1] = [at(0.45, lit), at(0.45, -lit)];
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], tone), edge, edgeW);
  // 中の かげと 脈は、ふちの 歯の 手前で とめて 切りぬかずに 描く（こまかい 歯の 形で 切りぬくと、は 1まいごとに おそく なる）
  const rim = teeth ? 1 - depth * 0.9 : 0.96;
  // くらい がわの はんぶん（まんなかの 脈で おれて いる）
  const half = [];
  for (let i = 0; i <= 10; i++) half.push(at(i / 10, 0));
  for (let i = 10; i >= 0; i--) half.push(at(i / 10, -lit * rim));
  shape(ctx, half, `rgba(${dark},0.16)`);
  // 脈と 脈の あいだの ふくらみ（あかるい がわ）と、脈の わきの うすい かげ
  const vs = [];
  const [puffA, puffB] = [[], []];
  const T = (i) => 0.05 + (i / (veins + 0.6)) * 0.82 + (q() - 0.5) * 0.02;
  for (let i = 0; i <= veins; i++) {
    const t = T(i);
    for (const sg of [-1, 1]) vs.push([at(t, 0), at(t + 0.05, sg * 0.3), at(t + 0.11, sg * 0.64), at(t + 0.19, sg * (rim - 0.02))]);
    (q() < 0.5 ? puffA : puffB).push([at(t + 0.05, lit * 0.14), at(t + 0.13, lit * 0.52), at(t + 0.2, lit * 0.8), at(t + 0.21, lit * 0.6), at(t + 0.14, lit * 0.16)]);
  }
  multi(ctx, puffA, `rgba(240,250,222,${gloss * 0.7})`);
  multi(ctx, puffB, `rgba(240,250,222,${gloss * 1.1})`);
  // かげは 右下へ ずらすので、ふちの ちかくと、はばの ない 先の ほうには つけない（はの 外へ はみだす）
  const k = Math.min(1, w / 24);
  lines(ctx, vs.slice(0, Math.round(veins * 0.72) * 2).map((l) => l.slice(0, 3).map(([x, y]) => [x + 0.5 * k, y + 0.6 * k])), `rgba(${dark},0.2)`, 1.1 * k, 'butt');
  lines(ctx, vs, vein, 0.36, 'butt');
  const mid = [0, 0.3, 0.6, 0.97].map((t) => at(t, 0));
  stroke(ctx, [0, 0.3, 0.6, 0.84].map((t) => at(t, 0)).map(([x, y], i) => [x + 0.4 - i * 0.1, y + 0.5 - i * 0.12]), `rgba(${dark},0.28)`, 1.2);
  stroke(ctx, mid, vein, 0.8);
  stroke(ctx, mid.slice(0, 2), vein, 1.1);
  return { out, at };
}

// くき・えだに そった 光と かげ。弓なりの えだは、はばの 方向の グラデーション 1つでは 光の むきが そろわない ので、
// 上がわに そって あかるい 帯、下がわに くらい 帯を かさねる。S = stalk の 結果
function roundStem(ctx, S, light = 'rgba(226,208,184,0.17)', shade = 'rgba(20,12,8,0.16)') {
  const n = S.up.length;
  const flip = S.up[n >> 1][1] > S.down[n >> 1][1]; // 上がわが どちらかは えだの むきで かわる
  const at = (i, f) => { const [a, b] = flip ? [S.down[i], S.up[i]] : [S.up[i], S.down[i]]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  for (const [f0, f1, c] of [[0.05, 0.42, light], [0.1, 0.28, light], [0.66, 0.99, shade], [0.82, 0.99, shade]]) {
    const band = [];
    for (let i = 1; i < n - 1; i++) band.push(at(i, f0));
    for (let i = n - 2; i > 0; i--) band.push(at(i, f1));
    shape(ctx, band, c);
  }
}

// えだの ねもとの 切り口（ななめに 切った 白っぽい だ円。まるい はしの ままだと くだや 棒に 見える）
function cutEnd(ctx, S, [face, ring], edge) {
  const [a, b] = [S.up[0], S.down[0]];
  const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const [[ux, uy], [vx, vy]] = [S.c[0], S.c[2]];
  const l = Math.hypot(ux - vx, uy - vy) || 1;
  const [cx, cy] = [ux + ((ux - vx) / l) * r * 0.42, uy + ((uy - vy) / l) * r * 0.42];
  shape(ctx, ell(cx, cy, r * 1.04, r * 0.56, 14, t), face, edge, 0.45);
  shape(ctx, ell(cx, cy, r * 0.62, r * 0.32, 10, t), null, ring, 0.4);
  disc(ctx, cx, cy, r * 0.13, ring);
}

// えだ（かわの こまかい すじ・よこの 皮目を のせる）。ふしの こぶは w（太さ）を ところどころ 太く して 出す
function bough(ctx, pts, w, { fill, edge, marks = 'rgba(214,196,176,0.5)', wood = null, seed = 1, n = 40 }) {
  const q = seeded(seed);
  const S = stalk(ctx, pts, w, fill, edge, 0.5, n);
  const at = (i, f) => [S.up[i][0] + (S.down[i][0] - S.up[i][0]) * f, S.up[i][1] + (S.down[i][1] - S.up[i][1]) * f];
  const cut = [];
  const grain = [];
  roundStem(ctx, S);
  for (let i = 2; i < n - 2; i++) {
    if (q() < 0.38) {
      const a = 0.12 + q() * 0.4;
      cut.push([at(i, a), at(i, a + 0.08 + q() * 0.12)]);
    }
    if (i % 3 === 0) grain.push([at(i - 1, 0.55 + q() * 0.3), at(Math.min(n - 1, i + 2), 0.55 + q() * 0.3)]);
  }
  lines(ctx, grain, 'rgba(24,14,8,0.32)', 0.45);
  lines(ctx, cut, marks, 0.6);
  if (wood) cutEnd(ctx, S, wood, edge);
  return S;
}
// ---------- サクランボ（セイヨウミザクラ） ----------
// み: ほぼ まるく、かたは はらない（よこ 1.05 × たて 1。かたを もり上げて くぼみを ふかく すると リンゴに 見えた）。上に ごく あさい くぼみ、そこから 長い え（みの はばの 1.5〜2ばい）。
// えは みじかい ふしくれた えだ（短枝）の 1点から 2〜3本ずつ 出る。みに へたは ない（みどりの 星を つけると トマトに 見える）。
// 色は こい 赤で、日の あたらない ほうに きいろっぽい 地が のこる。ぜんぶ 同じ 赤の つやつやの 玉に すると あめ玉に 見えるので、
// 赤の こさ・きいろの でかた・かたむきを 1つずつ かえ、つやは まるみに そって まがった くっきりした まどの 形に する（小さな 白い 点を 1つ おくと 目玉に、ぼかした だけだと つやの ない リンゴに 見える）
const CHERRY = [
  [0, -0.88], [-0.2, -0.915], [-0.46, -0.86], [-0.79, -0.6], [-0.98, -0.16], [-0.95, 0.3], [-0.72, 0.7], [-0.37, 0.92],
  [0.02, 0.97], [0.4, 0.9], [0.74, 0.67], [0.96, 0.27], [0.99, -0.18], [0.8, -0.61], [0.48, -0.87], [0.2, -0.915],
];
const CHERRY_TONE = [
  ['#f25a48', '#da2a30', '#bd1628', '#941022', '#640a1a'],
  ['#e4433c', '#c41c2a', '#a21024', '#7c0c1e', '#520816'],
  ['#f4704e', '#e23a34', '#c92029', '#a01424', '#6e0c1c'],
];

// つやは 1つずつ かえる（ぜんぶ 同じ まど＋点＋下の 三日月だと、同じ はんこを おした ガラスの ビー玉に 見えた）。
// [上の はし, 下の はし（緯度）, 経度, はんぶんの はば, かたむき, われめ（0 = 1つながり。緯度の まんなかからの ずれ）, 下の 小さな 点, となりの みの 赤い てりかえし]
const CHERRY_SHINE = [
  [0.86, 0.24, -0.76, 0.17, 0.1, 0, 0, 1], [0.96, 0.5, -0.62, 0.2, -0.24, 0, 0, 0], [1, 0.42, -0.66, 0.13, 0.26, 0, 0, 1], [0.92, 0.12, -0.8, 0.15, -0.12, 0.14, 0, 1],
  [0.8, 0.34, -0.7, 0.22, 0.24, 0, 1, 0], [0.94, 0.26, -0.84, 0.12, 0.02, 0, 1, 1], [0.98, 0.3, -0.64, 0.18, 0.2, -0.12, 0, 0],
];

// み 1つ。gold = きいろい 地の でかた（0〜1）、goldAt = その 場所（経度）、shine = つや。返す: くぼみの まんなか
function cherryFruit(ctx, x, y, R, roll, tone, gold, goldAt, seed, shine) {
  const q = seeded(seed);
  const body = place(CHERRY.map(([a, b]) => [a * (1.02 + (q() - 0.5) * 0.025), b * (1 + (q() - 0.5) * 0.02)]), x, y, roll, R);
  const B = ball(x, y, R, R * 0.95, { pitch: 0.34, roll, dent: R * 0.08, taper: 0.04 });
  const T = CHERRY_TONE[tone];
  shape(ctx, body, rgrad(ctx, x - R * 0.34, y - R * 0.34, R * 1.5, T, x + R * 0.04, y + R * 0.06), '#4c0614', 0.45);
  const pole = B(PI / 2, 0);
  within(ctx, body, () => {
    if (gold) {
      const g = B(-0.3, goldAt * 0.72);
      glow(ctx, g[0], g[1], R * 0.95, R * 0.9, '250,176,62', gold);
      glow(ctx, g[0], g[1], R * 0.62, R * 0.6, '255,206,96', gold * 0.8);
    }
    // かわの 小さな 点だけ（たての 赤い すじを ならべると リンゴの しまに 見えるので 入れない）
    const dots = [];
    for (let i = 0; i < 34; i++) {
      const p = B(-1.2 + q() * 2.1, (q() - 0.5) * 2.7);
      if (p[2] > 0.15) dots.push([p[0], p[1], 0.12 + q() * 0.09]);
    }
    dotsOf(ctx, dots, 'rgba(255,206,170,0.36)');
    // たての あさい すじ（縫合線。モモの みぞより ずっと あさい。はしは ほそく きえる）
    const seam = [1.1, 0.8, 0.5, 0.2, -0.1, -0.4, -0.7].map((l) => B(l, 0.42));
    shape(ctx, [...seam.map(([a, b], i) => [a + 0.62 - i * 0.09, b]), ...seam.slice(0, -1).reverse().map(([a, b], i) => [a - 0.5 + (5 - i) * 0.07, b])], 'rgba(70,4,18,0.15)');
    edgeShade(ctx, x - R * 0.12, y - R * 0.12, R, R * 0.96, '52,0,16', 0.5, 0.5, 1.14);
    edgeShade(ctx, x - R * 0.12, y - R * 0.18, R, R * 0.96, '255,150,120', 0.5, 0.98, 1.22);
    // くぼみ: あさいので、かげは えの まわりだけ
    glow(ctx, pole[0], pole[1], R * 0.36, R * 0.15, '70,4,16', 0.7);
    // つや: まるみに そって まがった まど。まわりを ぼかして から くっきりした 白を のせる（白だけ だと シールに 見える）
    const [top, low, lon, half, lean, crack, dot, back] = shine;
    const g = B((top + low) / 2 - 0.12, lon + 0.04);
    glow(ctx, g[0], g[1], R * (0.36 + half * 0.8), R * (0.3 + (top - low) * 0.46), '255,170,150', 0.62);
    const win = (la0, la1, lo, w0) => {
      const [m, n] = [[], []];
      for (let i = 0; i <= 6; i++) {
        const la = la0 + ((la1 - la0) * i) / 6;
        const w = w0 * (0.25 + 0.75 * Math.sin((PI * (i + 0.6)) / 7.2));
        const c = lo + lean * ((la0 - la) / (top - low));
        m.push(B(la, c - w).slice(0, 2));
        n.push(B(la, c + w).slice(0, 2));
      }
      return [...m, ...n.reverse()];
    };
    if (crack) {
      // えだや はの かげで 2つに われた つや
      const k = (top + low) / 2 + crack;
      shape(ctx, win(top, k + 0.05, lon - lean * 0.5, half), 'rgba(255,250,247,0.94)');
      shape(ctx, win(k - 0.05, low, lon - lean * 0.5 + lean * ((top - k) / (top - low)), half * 0.8), 'rgba(255,246,241,0.84)');
    } else shape(ctx, win(top, low, lon - lean * 0.5, half), 'rgba(255,250,247,0.94)');
    if (dot) shape(ctx, win(low - 0.12, low - 0.32, lon - 0.05, half * 0.5), 'rgba(255,240,234,0.5)');
    // となりの みの 赤が うつる てりかえし（右下に となりの みが ある ものだけ。白く すると ガラスの 玉に 見える）
    if (back) {
      const arc = [];
      for (let i = 0; i <= 8; i++) arc.push([0.16 + i * 0.13, 0.9]);
      for (let i = 8; i >= 0; i--) arc.push([0.16 + i * 0.13, 0.9 - 0.09 * Math.sin((PI * i) / 8)]);
      shape(ctx, arc.map(([a, r]) => [x + Math.cos(a) * R * r, y + Math.sin(a) * R * r * 0.97]), 'rgba(240,92,76,0.42)');
    }
  });
  return pole;
}

const CHERRY_LEAF = { teeth: 25, depth: 0.09, pos: 0.52, fat: 0.82, slim: 1.62, veins: 8, edge: '#26481f', vein: 'rgba(216,236,180,0.72)' };
const cherryTone = [['#7fb056', '#548f42', '#377034'], ['#699c4c', '#437b3a', '#2d5e2c'], ['#9cbd62', '#6c9a46', '#48783a'], ['#c6d6aa', '#a6bd88', '#84a26c']];

// みの つく みじかい えだ（短枝）。えだの 下の ふちから はえる: はじまりは えだの 中で すきとおらせ、上の りんかくは ひかない
// （上まで ふち線の ある つつを のせると、えだに せんたくばさみを はさんだ ように 見える）。(x, y) = えだの 中、(tx, ty) = 先
function cherrySpur(ctx, [x, y], [tx, ty], w, seed) {
  const q = seeded(seed);
  const m = 16;
  const S = snake([[x, y], [x + (tx - x) * 0.3, y + (ty - y) * 0.5], [tx, ty]], [w * 1.3, w * 1.1, w * 0.94, w * 1.16, w * 0.92, w * 1.12], m);
  shape(ctx, S.outline, lgrad(ctx, x, y, tx, ty, ['rgba(96,63,50,0)', 'rgba(96,63,50,0.96)', '#6d493b', '#5f3e32']));
  for (const [e, c] of [[S.up, '#2e1c16'], [S.down, '#2e1c16']]) stroke(ctx, e.slice(5), c, 0.45);
  const at = (i, f) => [S.up[i][0] + (S.down[i][0] - S.up[i][0]) * f, S.up[i][1] + (S.down[i][1] - S.up[i][1]) * f];
  const left = S.up[8][0] < S.down[8][0] ? 0 : 1;
  const band = (f0, f1) => { const g = (f) => (left ? 1 - f : f); const o = []; for (let i = 5; i < m; i++) o.push(at(i, g(f0))); for (let i = m - 1; i >= 5; i--) o.push(at(i, g(f1))); return o; };
  shape(ctx, band(0.1, 0.4), 'rgba(222,184,160,0.26)');
  shape(ctx, band(0.66, 0.98), 'rgba(24,12,8,0.3)');
  // 年ごとの 輪の あと
  for (const i of [7, 10, 13]) {
    const d = 0.5 + q() * 0.4;
    const l = [at(i, 0.02), [at(i, 0.5)[0], at(i, 0.5)[1] + d], at(i, 0.98)];
    stroke(ctx, l, 'rgba(34,18,12,0.75)', 0.45);
    stroke(ctx, l.map(([a, b]) => [a - 0.1, b + 0.6]), 'rgba(226,190,166,0.4)', 0.35);
  }
}

// 芽の うろこ（短枝の 先の、大きさの そろわない ちゃいろの たば）。list = [よこ, むき, 長さ, はば]
function budScales(ctx, x, y, list, dark) {
  for (const [dx, a, l, w] of list) shape(ctx, place([[0, -w * 0.4], [l * 0.45, -w * 0.52], [l, 0, 1], [l * 0.45, w * 0.52], [0, w * 0.4]], x + dx, y, PI / 2 + a), dark ? '#5a382c' : lgrad(ctx, x + dx - 1.4, y, x + dx + 1.4, y, ['#a0705a', '#6a4436']), '#2e1c16', 0.28);
}

const sweetCherry = {
  group: 'rose', level: 1, similar: ['tomato', 'appleTree', 'coffeeTree'],
  box: [-101, -86, 102, 67],
  draw(ctx) {
    // かわは サクラと 同じ 赤ちゃいろで、よこむきの すじ（皮目）が ある
    const bark = { fill: ['#a07662', '#54362c'], edge: '#2e1c16', marks: 'rgba(222,190,168,0.62)' };
    // は 1まい（えの 先に 小さな 赤い つぶ 2つ＝みつの 出る ところ）。長さは みの はばの 2.5 ばい くらい（実物は 3〜5ばい）
    const lf = (from, spine, w, tone, seed, o = {}) => {
      const [a, b] = [spine[0], spine[1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const pet = [from, [(from[0] + a[0]) / 2 + uy, (from[1] + a[1]) / 2 - ux], [a[0] + ux * 1.5, a[1] + uy * 1.5]];
      stroke(ctx, pet, '#5a3a2a', 2);
      stroke(ctx, pet, '#a88a56', 1.15);
      blade(ctx, spine, w, { ...CHERRY_LEAF, tone: cherryTone[tone], seed, ...o });
      // みつの つぶは えの ふちに ついた 小さな こぶ（えより 大きく すると 虫や みに 見える）
      for (const [s, k] of [[-1, 0.2], [1, 0.9]]) shape(ctx, ell(a[0] - ux * k - uy * s * 0.7, a[1] - uy * k + ux * s * 0.7, 0.56, 0.4, 8, Math.atan2(uy, ux)), '#b2404a');
    };
    lf([-50, -14], [[-58, -22], [-67, -34], [-79, -50], [-99, -61]], 30, 1, 3, { up: 0.86 });
    lf([-44, -15], [[-43, -26], [-41, -45], [-30, -66], [-5, -84]], 33, 0, 11, { down: 0.92 });
    lf([10, -20], [[0, -29], [-6, -36], [-10, -45], [-8, -58]], 16, 3, 15, { up: 0.7, vein: 'rgba(120,148,88,0.75)' });
    lf([4, -20], [[6, -31], [12, -48], [26, -66], [52, -81]], 34, 2, 4, { up: 0.94 });
    lf([54, -25], [[57, -35], [65, -51], [79, -63], [100, -67]], 31, 0, 5, { up: 0.88 });
    lf([66, -28.6], [[76, -32], [86, -28], [94, -15], [98, 8]], 25, 1, 8, { up: 0.76 });
    // えだ（ゆるく 波うつ。ふしで すこし ふくらむ）
    bough(ctx, [[-86, 2], [-68, -7], [-48, -13], [-30, -14], [-8, -17], [10, -20], [32, -21], [54, -25], [68, -29]], [8.4, 7.4, 7.6, 6.2, 6, 6.6, 4.8, 5.2, 2.2], { ...bark, wood: ['#dcc09c', '#a8805c'], seed: 7, n: 48 });
    // み（ふさごとに おくから 手前へ）。[x, y, 大きさ, かたむき, 赤の こさ, きいろ, きいろの 場所]
    // 短枝の 長さと かたむきも 3つとも かえる。spur = [えだの 中の はじまり, 先]、at = うろこ（うしろ・まえ）
    const bunches = [
      { spur: [[-46, -12.4], [-49, -2.8]], w: 4, list: [[-63, 37, 15.4, 0.16, 2, 0.62, 1.1], [-34, 31, 14.2, -0.12, 1, 0, 0]], back: [[-1.4, 0.5, 2.6, 2], [1.6, -0.5, 2.2, 1.8]], front: [[-1.7, 0.42, 3.3, 1.7], [0.3, -0.1, 2.3, 2], [1.7, -0.5, 2.9, 1.5]] },
      { spur: [[8, -19.6], [10.4, -11.4]], w: 4.4, list: [[15, 28, 13.8, 0, 1, 0, 0], [-6, 45, 15.4, 0.14, 0, 0.5, 1], [36, 47, 15.2, -0.18, 2, 0.8, -1.1]], back: [[-1.7, 0.6, 2.4, 1.9], [0.4, 0, 2.8, 2.2], [2, -0.6, 2.6, 1.6]], front: [[-2, 0.5, 2.5, 1.5], [-0.5, 0.15, 3.3, 1.9], [1.2, -0.2, 2.2, 1.7], [2.2, -0.62, 3, 1.4]] },
      { spur: [[57, -25.4], [55.6, -19]], w: 3.4, list: [[53, 18, 14, 0.06, 0, 0.4, 0.9], [79, 31, 14.8, -0.2, 1, 0.1, 1]], back: [[-1, 0.4, 2.2, 1.7], [1.2, -0.5, 2.6, 1.7]], front: [[-1.4, 0.55, 2.1, 1.4], [0, 0.05, 2.9, 1.8], [1.5, -0.6, 2.3, 1.3]] },
    ];
    let k = 0;
    for (const { spur, w, list, back, front } of bunches) {
      const [nx, ny] = spur[1];
      cherrySpur(ctx, ...spur, w, 30 + k);
      budScales(ctx, nx, ny - 0.4, back, true);
      for (const [x, y, R, roll, tone, gold, at] of list) {
        k++;
        const [px, py] = cherryFruit(ctx, x, y, R, roll, tone, gold, at, 40 + k, CHERRY_SHINE[k - 1]);
        // え: ふしの 1点から 出て、おもみで たれる。先は くぼみの 中で すこし 太く なる
        const sag = (px - nx) * 0.24;
        stalk(ctx, [[nx + (px - nx) * 0.05, ny + 0.6], [nx + (px - nx) * 0.4 + sag * 0.6, ny + (py - ny) * 0.32], [px - (px - nx) * 0.08 + sag * 0.3, ny + (py - ny) * 0.72], [px, py + R * 0.05]], [2.2, 1.5, 1.4, 2.4], ['#b4cc6a', '#6d9440'], '#3e5a24', 0.4, 20);
      }
      budScales(ctx, nx, ny - 0.8, front, false);
    }
  },
};

// ---------- ブルーベリー（ハイブッシュブルーベリー） ----------
// 下から 立つ ほそい えだが 2つに 分かれ、それぞれの 先に つぶが 7つと 9つ まばらに つく（つるから さがる びっしりの ふさは ブドウ）。
// つぶの 先（えの はんたいがわ）には のこった がくの 輪: あさい 皿の まわりに とがった 先が 5つ、外へ ひらく。はばは つぶの はんぶん くらい。
// これが いちばんの 見分けポイント なので、こちらを むいた もの・ななめ・りんかくから とびだす ものを まぜる。
// 皿の まんなかに 点を おくと 目玉に 見える → 点は おかず、皿は ふちだけ あかるい くぼみに する。
// 色は 青むらさき（白い こなで くすんだ 青）・赤むらさき・みどりを 1つの ふさに まぜる。つぶの えは みじかく、軸から 四方へ 出る
const BERRY_TONE = {
  blue: { skin: ['#6f7fb8', '#4c5a98', '#333f74', '#212a52'], line: '#1a2044', film: '190,204,238', rim: ['#a9b5da', '#3e4878'], pit: ['#2b335f', '#4c578c'] },
  navy: { skin: ['#5d62a0', '#40437e', '#2b2c5c', '#1b1b40'], line: '#16163a', film: '178,188,228', rim: ['#989dc8', '#34366a'], pit: ['#26264e', '#46467a'] },
  red: { skin: ['#c86a8c', '#a03c66', '#782650', '#521638'], line: '#421030', film: '240,204,222', rim: ['#dc9cb2', '#702a4c'], pit: ['#64243f', '#9c4a6a'] },
  blush: { skin: ['#d8c89a', '#d08a86', '#a84e66', '#78304c'], line: '#5c2238', film: '250,232,226', rim: ['#d89a90', '#8a4452'], pit: ['#6e2c3c', '#a85c64'] },
  green: { skin: ['#dbe8a6', '#b4cd78', '#8bab56', '#648540'], line: '#4c6a2c', film: '246,252,226', rim: ['#cfe09a', '#7a9a4a'], pit: ['#6d8a42', '#a0bc68'] },
};

// つぶ 1つ。(tx, ty) = かんむりの むき（-1〜1。0,0 なら 正面、長さ 1 なら よこ＝りんかくの 上）、film = こなの こさ
function berry(ctx, x, y, r, tx, ty, kind, film, seed) {
  const q = seeded(seed);
  const T = BERRY_TONE[kind];
  const d = Math.min(1, Math.hypot(tx, ty));
  const ang = Math.atan2(ty, tx);
  const face = Math.sqrt(1 - d * d); // 正面を むいて いる ぐあい
  const pts = place(ell(0, 0, r * 0.965, r * 1.02, 18), x, y, ang);
  // かんむりの とがった 先（5まい）。根もとは つぶの 上、先は すこし 外へ ひらいて うく
  const c0 = [x + tx * r * 0.93, y + ty * r * 0.93];
  const at = (a, rad, lift) => { // かんむりの 面の 上の 点 → 紙の 上
    const u = Math.cos(a) * rad * face + d * lift;
    const v = Math.sin(a) * rad;
    return [c0[0] + u * Math.cos(ang) - v * Math.sin(ang), c0[1] + u * Math.sin(ang) + v * Math.cos(ang)];
  };
  shape(ctx, pts, rgrad(ctx, x - r * 0.32, y - r * 0.36, r * 1.5, T.skin, x + r * 0.04, y + r * 0.05), T.line, 0.42);
  within(ctx, pts, () => {
    // こな: つやの ない うすい まく。ところどころ こすれて 地の 色が 見える
    ctx.fillStyle = rgrad(ctx, x - r * 0.12, y - r * 0.14, r * 1.04, [film, film, film * 0.96, film * 0.8, film * 0.45, 0].map((v) => `rgba(${T.film},${v})`));
    ctx.fillRect(x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2);
    if (kind === 'blue' || kind === 'navy') {
      const t = q() * TAU;
      for (let m = 0; m < 3; m++) glow(ctx, x + Math.cos(t + m * 0.4) * r * 0.62, y + Math.sin(t + m * 0.4) * r * 0.62, r * (0.36 - m * 0.06), r * (0.3 - m * 0.05), '34,40,88', 0.55);
      glow(ctx, x - r * 0.34, y - r * 0.42, r * 0.42, r * 0.34, '226,234,252', 0.34);
    } else glow(ctx, x - r * 0.34, y - r * 0.42, r * 0.44, r * 0.36, '255,252,240', 0.5);
    edgeShade(ctx, x - r * 0.16, y - r * 0.2, r, r, kind === 'green' ? '52,78,20' : '16,12,44', kind === 'green' ? 0.42 : 0.6, 0.55, 1.22);
    edgeShade(ctx, x - r * 0.12, y - r * 0.2, r, r, T.film, 0.3, 1.0, 1.22);
    // かんむりの まわりの くぼみの かげ
    glow(ctx, c0[0] + r * 0.05, c0[1] + r * 0.07, r * 0.74, r * 0.74, kind === 'green' ? '70,96,30' : '20,18,50', 0.42 * (0.35 + 0.65 * face));
  });
  // こなの つぶつぶ
  const grit = [];
  for (let i = 0; i < 12; i++) {
    const [a, l] = [q() * TAU, Math.sqrt(q()) * r * 0.82];
    grit.push([x + Math.cos(a) * l, y + Math.sin(a) * l, 0.12 + q() * 0.14]);
  }
  dotsOf(ctx, grit, `rgba(${T.film},0.6)`);
  if (d > 0.9) {
    // よこむき: つぶの りんかくから つづく まるい えりが のび、その 先に 高さの ちがう みじかい 先が 3つ。
    // 色は つぶと 同じ 色で、ねもとを こく（白っぽく すると やぶれた 紙や 魚の おに 見える）
    const w = () => 0.95 + q() * 0.1;
    const P = (list) => place(list, x, y, ang, r);
    shape(ctx, P([[0.9, -0.3], [1.17, -0.3], [1.3 * w(), -0.2, 1], [1.17, -0.03], [1.29 * w(), 0.2, 1], [1.16, 0.32], [0.9, 0.3]]), T.skin[3], T.line, 0.28);
    const front = P([[0.8, -0.52], [0.98, -0.42], [1.1, -0.43], [1.3 * w(), -0.5, 1], [1.21, -0.28], [1.17, -0.17], [1.38 * w(), -0.02 + q() * 0.08, 1], [1.18, 0.15], [1.18, 0.25], [1.27 * w(), 0.47, 1], [1.08, 0.4], [0.97, 0.42], [0.8, 0.52], [0.76, 0]]);
    const [a, b] = P([[1.34, -0.1], [0.84, 0.06]]);
    shape(ctx, front, lgrad(ctx, a[0], a[1], b[0], b[1], [T.rim[0], T.skin[0], T.skin[1], T.skin[2]]));
    stroke(ctx, front.slice(0, 13), T.line, 0.36);
    // えりの くびれの かげ
    stroke(ctx, P([[0.95, -0.4], [1.03, 0], [0.95, 0.4]]), kind === 'green' ? 'rgba(60,84,24,0.35)' : 'rgba(14,12,40,0.35)', r * 0.07);
    return;
  }
  // こちらむき: 5つの 先は 1つづきの 輪（1まいずつ はなすと、つぶの 上に 小さな 花を のせた ように 見える）
  const spin = q() * TAU;
  const star = [];
  for (let k = 0; k < 5; k++) {
    const a = spin + (k / 5) * TAU + (q() - 0.5) * 0.2;
    const l = r * (0.57 + q() * 0.12);
    star.push(at(a - 0.6, r * 0.42, 0), at(a - 0.26, r * 0.49, r * 0.08), [...at(a + (q() - 0.5) * 0.14, l, r * 0.2), 1], at(a + 0.26, r * 0.49, r * 0.08));
  }
  const [lx, ly] = [c0[0] - r * 0.5, c0[1] - r * 0.5];
  within(ctx, pts, () => { // かげは つぶの 上だけ（白い 紙へ はみださせない）
    shape(ctx, star.map(([a, b, c]) => (c ? [a + r * 0.06, b + r * 0.09, c] : [a + r * 0.06, b + r * 0.09])), kind === 'green' ? 'rgba(60,84,24,0.3)' : 'rgba(14,12,40,0.4)');
  });
  shape(ctx, star, lgrad(ctx, lx, ly, c0[0] + r * 0.5, c0[1] + r * 0.5, [T.rim[0], T.rim[0], T.skin[0], T.skin[1]]), T.line, 0.32);
  // 皿: 左上の かべは かげ、右下の かべに 光。そこは ひらたく、まんなかに 点は おかない
  const ring = (k, lift) => Array.from({ length: 16 }, (_, i) => at((i / 16) * TAU, r * k, r * lift));
  shape(ctx, ring(0.35, 0.03), lgrad(ctx, c0[0] - r * 0.34, c0[1] - r * 0.34, c0[0] + r * 0.34, c0[1] + r * 0.34, [T.pit[0], T.pit[0], T.pit[1], T.rim[0]]), T.line, 0.28);
  shape(ctx, ring(0.23, -0.02), lgrad(ctx, c0[0] - r * 0.3, c0[1] - r * 0.3, c0[0] + r * 0.3, c0[1] + r * 0.3, [T.pit[0], T.pit[1]]));
}

const BLUE_LEAF = { pos: 0.5, fat: 0.84, slim: 0.94, veins: 6, edge: '#2c5222', vein: 'rgba(220,238,184,0.66)', gloss: 0.26 };
const blueTone = [['#8dbd62', '#5c9a4a', '#3c7638'], ['#74a852', '#4b863e', '#316630'], ['#acc96c', '#7ba850', '#53843c'], ['#c4d6a4', '#a2bc84', '#7f9e68']];

const blueberry = {
  group: 'azalea', level: 1, similar: ['grapeVine'],
  box: [-90, -89, 91, 78],
  draw(ctx) {
    const wood = { fill: ['#b49a72', '#6e5638'], edge: '#3c2e1c', marks: 'rgba(238,222,190,0.45)' };
    const green = ['#b6cc6e', '#75963e'];
    const lf = (from, spine, w, tone, seed, o = {}) => {
      stroke(ctx, [from, spine[0]], '#4c6428', 2);
      stroke(ctx, [from, spine[0]], '#a9bd62', 1.15);
      blade(ctx, spine, w, { ...BLUE_LEAF, tone: blueTone[tone], seed, ...o });
    };
    // うしろの は
    lf([-26, 17], [[-30, 18], [-43, 18], [-57, 24], [-70, 35]], 19, 1, 3, { down: 0.84 });
    lf([-13, 27], [[-17, 30], [-26, 41], [-38, 50], [-52, 54]], 18, 0, 4);
    lf([27, -4], [[31, -4], [45, -6], [59, -2], [74, 8]], 19.5, 1, 5, { up: 0.82 });
    lf([15, 15], [[18, 18], [29, 29], [43, 36], [59, 36]], 18.5, 0, 6);
    lf([3, 46], [[7, 48], [16, 57], [27, 63], [41, 64]], 15, 2, 7);
    lf([15, 14], [[13, 10], [6, -1], [2, -14], [3, -30]], 15, 3, 8, { up: 0.8, vein: 'rgba(120,148,88,0.7)' });
    // えだ: 下の ちゃいろい 木が ふたまたに 分かれ、わかい みどりの えだに なる。ふち線を ぜんぶ 先に ひいて から ぬるので、つぎ目に 線が のこらない
    // （木の まるい はしを 手前に おくと、パチンコの もち手に 見えた）。みどりの えだは 木より ほそく、先へ さらに ほそい
    const shoots = [
      snake([[1.4, 44], [-3, 36], [-13, 27], [-26, 15], [-37, 0], [-43, -18], [-46, -32], [-46, -44]], [4.4, 3.8, 3, 2.3, 1.8, 1.2], 47),
      snake([[2.2, 44], [4.6, 32], [13, 19], [24, 3], [32, -16], [36, -34], [40, -50], [45, -66]], [4.6, 3.9, 3.1, 2.4, 1.8, 1.2], 47),
    ];
    const trunkPts = [[3, 76], [6, 60], [3, 50], [1.8, 42]];
    const trunkW = [7, 6, 5.6, 5.5];
    const T0 = snake(trunkPts, trunkW, 24);
    // つぶ [x, y, 大きさ, かんむりの むき x, y, 色, こな, えの 出る 軸の 高さ（0〜1）]。おく → 手前の じゅんに おく。
    // まんなかの 1つを ほかで かこむと 花や 肉球に 見える → いくつかは かさね、1つは はなれて 下に さげ、大きさも かえる。左右の ふさは つぶの 数も 形も ちがう
    const left = [
      [-49, -53, 9, 0.24, -0.97, 'green', 0.2, 1], [-65, -40, 10.6, -0.78, -0.6, 'navy', 0.42, 0.82], [-29, -45, 8.8, 0.42, -0.4, 'red', 0.3, 0.9],
      [-74, -19, 9.4, -0.99, 0.1, 'blue', 0.55, 0.5], [-49, -31, 11.6, -0.06, -0.14, 'blue', 0.5, 0.7],
      [-32.6, -23, 10.4, 0.34, 0.24, 'blue', 0.56, 0.42], [-59, 0, 10, -0.36, 0.42, 'navy', 0.46, 0.18],
    ];
    const right = [
      [48, -70.4, 9, 0.24, -0.97, 'blue', 0.5, 1], [28, -66, 10.6, -0.5, -0.46, 'blush', 0.2, 0.86], [64, -66, 9.6, 0.8, -0.56, 'navy', 0.45, 0.94],
      [23, -48, 9, -0.99, -0.1, 'navy', 0.5, 0.52], [46, -55, 11.4, -0.1, -0.1, 'blue', 0.54, 0.8], [77, -40, 9, 0.6, -0.78, 'green', 0.2, 0.62],
      [61, -45, 10.6, 0.34, 0.16, 'red', 0.28, 0.66], [35, -36, 11, -0.28, 0.22, 'blue', 0.55, 0.4], [51, -33, 9.8, 0.24, 0.62, 'navy', 0.5, 0.24],
    ];
    // つぶどうしを すこし はなして、みどりの えが 見える ように する（くっつけると、外がわの つぶが ささえの ない 風船に 見えた）。まんなかの つぶを もとに 外へ。
    // ただし ぜんぶを 同じ 間かくで はなすと 分子の もけいに 見える → 左 1つ・右 3つは となりに くっつけて、つぶが よりそう ところと えの 見える ところを まぜる
    for (const [list, mx, my] of [[left, -49, -31], [right, 46, -53]]) for (const b of list) { b[0] = mx + (b[0] - mx) * 1.13; b[1] = my + (b[1] - my) * 1.12; b[2] *= 0.93; }
    [left, right].forEach((list, c) => {
      const A = shoots[c].c;
      for (const [x, y, r, tx, ty, , , t] of list) {
        // えは かんむりの はんたいがわに 入る。軸の ちがう 高さから 出て ゆるく まがる（よこ 1本の まっすぐな 線だと 分子の もけいに 見える）
        const i = Math.round(26 + t * 20);
        const a = A[i];
        const n = A[Math.min(46, i + 2)];
        const e = [x - tx * r * 0.9, y - ty * r * 0.9];
        const l = Math.hypot(e[0] - a[0], e[1] - a[1]);
        stalk(ctx, [a, [a[0] + (n[0] - a[0]) * 0.5 + (e[0] - a[0]) * 0.45, a[1] + (e[1] - a[1]) * 0.45 - l * 0.16], e], [1.7, 1.3, 1.8], green, '#4c6428', 0.35, 9);
      }
    });
    for (const S of shoots) shape(ctx, S.outline, null, '#4c5226', 0.9);
    shape(ctx, T0.outline, null, wood.edge, 1);
    for (const S of shoots) { const [a, b] = [S.up[23], S.down[23]]; shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], green)); }
    cutEnd(ctx, bough(ctx, trunkPts, trunkW, { ...wood, edge: null, seed: 5, n: 24 }), ['#dcc9a0', '#a58c5e'], wood.edge);
    for (const S of shoots) shape(ctx, [...S.up.slice(0, 11), ...S.down.slice(0, 11).reverse()], lgrad(ctx, S.c[0][0], S.c[0][1], S.c[10][0], S.c[10][1], ['rgba(134,108,74,0.95)', 'rgba(142,122,76,0.85)', 'rgba(150,140,72,0.5)', 'rgba(150,160,70,0)']));
    [left, right].forEach((list, c) => list.forEach(([x, y, r, tx, ty, kind, film], i) => berry(ctx, x, y, r, tx, ty, kind, film, 60 + c * 20 + i)));
  },
};

// ---------- カカオ ----------
// みは 木の みきに じかに つく（幹生花・幹生果）。みきの 一部を たてに 描き、太さは み 1つ ぶん より 太く しない（みと みきの どちらも 大きく 見せる ため）。
// み: 長さは はばの 2.1 ばい、まんなかが いちばん 太い。えの ところが みじかい びんの 口の ように くびれ、先は にぶい でっぱり。
// 先を とがらせ、ふちを なめらかに すると、かげ絵で はと 同じ 形に 見えた → ふちを でこぼこに し、まっすぐ 下げ、はは 上で よこへ ほそながく のばす。たての みぞが 10本（5本は ふかく、あいだの 5本は あさい）。
// こちらから 見えるのは はんぶん なので 5〜6本。みぞの あいだの うねは ごつごつした いぼが ある。
// 紙の 上に まっすぐな 線を ならべると ラグビーボールに 見える → まるい 立体の 経度で みぞを きめ、うねの むきと 光で 1すじずつ あかるさを かえる
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixHex = (a, b, t) => { const [p, q] = [hex(a), hex(b)]; return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`; };
const ramp = (cols, t) => { const x = Math.max(0, Math.min(0.9999, t)) * (cols.length - 1); const i = Math.floor(x); return mixHex(cols[i], cols[i + 1], x - i); };
const POD_TONE = {
  gold: { cols: ['#7a5410', '#a8761a', '#d29a26', '#ecbc40', '#f8dc80'], line: '#5e3e0a', dark: '86,54,0', bounce: '255,226,140', wart: ['255,240,170', '120,78,10'] },
  red: { cols: ['#480e14', '#741a1c', '#a43024', '#c84c2e', '#e68456'], line: '#380a0e', dark: '56,4,12', bounce: '248,160,110', wart: ['255,186,140', '84,14,16'] },
  orange: { cols: ['#6c2a0c', '#9c4614', '#cc6c20', '#e6923a', '#f6bc70'], line: '#4e1e08', dark: '92,30,0', bounce: '255,206,130', wart: ['255,222,160', '122,50,10'] },
  green: { cols: ['#30491a', '#4e7028', '#789a3c', '#a0bc58', '#c8da8c'], line: '#26380f', dark: '30,50,10', bounce: '220,236,160', wart: ['230,244,180', '60,84,26'] },
};
const POD_PROF = [0.24, 0.29, 0.5, 0.76, 0.89, 0.965, 1, 1, 0.98, 0.93, 0.85, 0.71, 0.48, 0.21, 0.1];
const podProf = (t) => {
  const n = POD_PROF.length - 1;
  const x = Math.max(0, Math.min(0.9999, t)) * n;
  const i = Math.floor(x);
  const f = x - i;
  const g = (k) => POD_PROF[Math.max(0, Math.min(n, k))];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
};
// みぞ: ふかい 5本（72度おき）と、その あいだの あさい 5本。1 が うねの てっぺん
const furrow = (lon) => {
  const g = (off, w) => { const m = TAU / 5; const d = ((((lon - off) % m) + m * 1.5) % m) - m / 2; return Math.exp(-((d / w) ** 2)); };
  return 1 - 0.15 * g(0, 0.15) - 0.085 * g(TAU / 10, 0.12);
};

// (x, y) = えの つけね、ang = 先の むき、L・W = 長さと はば、spin = みぞの まわりぐあい
function cacaoPod(ctx, x, y, ang, L, W, kind, spin, seed, sag = null, first = 0) { // first = ぬりはじめの 帯（左がわが かくれる みは とばして 描く 時間を へらす）
  const q = seeded(seed);
  const T = POD_TONE[kind];
  const [s1, s2] = [q() * 6, q() * 6];
  const bow = sag ?? (q() - 0.5) * 0.05; // すこし まがる
  const wave = q() * 6;
  const P = (t, lon, k = 1) => {
    const e = Math.min(1, t * 6, (1 - t) * 5); // はしでは みぞが あさい
    // うねは ところどころ もり上がる（りんかくも かたがわ 3つ くらい ゆるく でこぼこに なる）
    const lump = 1 + 0.052 * e * Math.sin(t * 18.5 + wave + lon * 0.9) + 0.014 * Math.sin(t * 31 + s1 + lon * 2) + 0.012 * Math.sin(t * 19 - lon * 3 + s2);
    const r = (W / 2) * podProf(t) * (1 - (1 - furrow(lon + spin)) * (0.35 + 0.65 * e)) * lump * k;
    return [L * t + Math.cos(lon) * r * 0.12, Math.sin(lon) * r + bow * L * Math.sin(PI * t)];
  };
  const [c, sn] = [Math.cos(ang), Math.sin(ang)];
  const A = ([u, v]) => [x + u * c - v * sn, y + u * sn + v * c];
  // りんかく（いちばん 外の 点）
  const N = 30;
  const rim = (sg) => Array.from({ length: N + 1 }, (_, i) => {
    let best = null;
    for (const l of [1.25, 1.4, 1.57, 1.7]) { const p = P(i / N, sg * l); if (!best || p[1] * sg > best[1] * sg) best = p; }
    return A(best);
  });
  const tip = A([L * 1.012, 0]);
  const out = [...rim(-1), tip, ...rim(1).reverse()];
  shape(ctx, out, T.cols[2]);
  // 光: 左上の 手前から。みの まわりの 方向へ なおす
  const side = 0.55 * sn - 0.45 * c; // よこ（v の むき）の 光
  const K = W > 28 ? 27 : 18;
  const F = (lon) => furrow(lon + spin);
  // 帯は りんかくと 同じ 点から 作るので はみださない（切りぬきの 中で 1本ずつ ぬると 2ばい おそい）
  for (let i = first; i < K; i++) {
    const l0 = -1.62 + (i / K) * 3.24;
    const l1 = l0 + 3.24 / K;
    const m = (l0 + l1) / 2;
    const slope = (F(m + 0.03) - F(m - 0.03)) / 0.06 / F(m);
    const a = m - Math.atan(slope);
    const lit = side * Math.sin(a) + 0.72 * Math.cos(a);
    const cav = (1 - F(m)) * 2.1; // みぞの そこは くらい
    const v = 0.12 + lit * 0.86 - cav;
    const strip = [];
    for (let k = 0; k <= 16; k++) strip.push(A(P(k / 16, l0 - 0.03)));
    for (let k = 16; k >= 0; k--) strip.push(A(P(k / 16, l1 + 0.03)));
    ctx.beginPath();
    strip.forEach(([a0, b0], k) => (k ? ctx.lineTo(a0, b0) : ctx.moveTo(a0, b0)));
    ctx.closePath();
    ctx.fillStyle = ramp(T.cols, v);
    ctx.fill();
  }
  within(ctx, out, () => {
    // ごつごつ: うねの 上の いぼ（左上が あかるく 右下が くらい）と、うねを よこぎる しわ
    const [hi, lo] = [[], []];
    const n = Math.round(L * 2.2);
    for (let i = 0; i < n; i++) {
      const lon = (q() - 0.5) * 2.7;
      const t = 0.06 + q() * 0.88;
      if (F(lon) < 0.95 || (first && lon < 0.3)) continue;
      const [px, py] = A(P(t, lon));
      const r = (0.2 + q() ** 2 * 0.56) * (W / 28) * (0.55 + 0.45 * Math.cos(lon));
      lo.push([px + r * 0.45, py + r * 0.5, r]);
      hi.push([px - r * 0.1, py - r * 0.1, r * 0.8]);
    }
    dotsOf(ctx, lo, `rgba(${T.wart[1]},0.26)`);
    dotsOf(ctx, hi, `rgba(${T.wart[0]},0.34)`);
    const wr = [];
    for (let i = 0; i < L * 0.34 && !first; i++) {
      const lon = (q() - 0.5) * 2.5;
      const t = 0.08 + q() * 0.84;
      const d = 0.07 + q() * 0.1;
      wr.push([-1, -0.5, 0, 0.5, 1].map((k) => A(P(t + 0.012 * (1 - k * k) + k * 0.004, lon + d * k))));
    }
    lines(ctx, wr, `rgba(${T.wart[1]},0.2)`, 0.3);
    // ふかい みぞの そこの 線（先へ ほそく あつまる）
    const seam = [];
    for (let k = -3; k <= 3; k++) {
      const lon = (k * TAU) / 5 - spin;
      const l = ((((lon + PI) % TAU) + TAU) % TAU) - PI;
      if (Math.abs(l) < 1.45) seam.push(Array.from({ length: 11 }, (_, i) => A(P(0.05 + i * 0.092, l))));
    }
    lines(ctx, seam, `rgba(${T.dark},0.4)`, W * 0.03);
    // ぜんたいの まるみ（右下の かげ・下の てりかえし）と つや
    // りんかくを すこし 左上へ ずらして 内がわへ ぼかすと、右下の ふちだけ こく なる
    const inset = out.map(([a, b]) => [a - W * 0.035, b - W * 0.05]);
    for (const [w, a] of first ? [[0.24, 0.3]] : [[0.3, 0.1], [0.17, 0.14], [0.07, 0.18]]) shape(ctx, inset, null, `rgba(${T.dark},${a})`, W * w);
    const g = A(P(0.3, side > 0 ? 0.62 : -0.62));
    glow(ctx, g[0], g[1], W * 0.3, W * 0.5, '255,250,226', 0.42);
    glow(ctx, g[0], g[1], W * 0.12, W * 0.24, '255,253,242', 0.4);
    const b = A(P(0.62, side > 0 ? -1.3 : 1.3));
    glow(ctx, b[0], b[1], W * 0.14, W * 0.6, T.bounce, 0.4);
  });
  shape(ctx, out, null, T.line, 0.5);
}

// カカオの 花 1つ（がく 5まいの 白い 星。なかに 小さな きいろっぽい 花びら）。sq = つぶれ、ang = かたむき
function cacaoFlower(ctx, x, y, r, sq, ang, seed) {
  const q = seeded(seed);
  const put = (list) => place(list.map((p) => [p[0], p[1] * sq, ...(p[2] ? [1] : [])]), x, y, ang);
  const spin = q() * TAU;
  for (let k = 0; k < 5; k++) {
    const a = spin + (k / 5) * TAU + (q() - 0.5) * 0.2;
    const l = r * (0.94 + q() * 0.14);
    const pet = put(place([[r * 0.08, -r * 0.1], [l * 0.42, -r * 0.27], [l * 0.76, -r * 0.16], [l, (q() - 0.5) * 0.3, 1], [l * 0.76, r * 0.16], [l * 0.42, r * 0.27], [r * 0.08, r * 0.1]], 0, 0, a));
    shape(ctx, pet, rgrad(ctx, x, y, r, ['#eeb4b4', '#fbe6e2', '#fffdfb', '#fff6f3']), '#a8756c', 0.34); // つけねは うすい ピンク・ふちは すこし こく（白い 紙の 上でも 見える ように）
  }
  for (let k = 0; k < 5; k++) {
    const a = spin + ((k + 0.5) / 5) * TAU;
    shape(ctx, put(place([[r * 0.06, -r * 0.07], [r * 0.34, -r * 0.13], [r * 0.46, 0], [r * 0.34, r * 0.13], [r * 0.06, r * 0.07]], 0, 0, a)), '#f4dc86', '#a88430', 0.22);
  }
  shape(ctx, put(ell(0, 0, r * 0.17, r * 0.17, 10)), '#b05468', '#6e2438', 0.22);
}

// 花の たば: みきの こぶから ほそい えで 出る 花と つぼみ。list = [dx, dy, 大きさ, つぶれ, かたむき]（大きさ 0 = つぼみ）
function flowerCushion(ctx, x, y, list, seed) {
  shape(ctx, place([[-3.4, 0.4], [-2.4, -1.9], [0.4, -2.5], [2.9, -1.5], [3.5, 0.6], [1.8, 2.2], [-1.6, 2.1]], x, y), rgrad(ctx, x - 1, y - 1.2, 4.6, ['#b49e84', '#7e6a56', '#54443a']), '#3a2e26', 0.4);
  for (const [dx, dy] of list) {
    const pts = [[x + dx * 0.12, y + dy * 0.12], [x + dx * 0.55 + dy * 0.1, y + dy * 0.5 - 0.6], [x + dx, y + dy]];
    stroke(ctx, pts, '#6e4a3c', 0.95);
    stroke(ctx, pts, '#d8b498', 0.5);
  }
  list.forEach(([dx, dy, r, sq = 1, a = 0], i) => {
    if (r) cacaoFlower(ctx, x + dx, y + dy, r, sq, a, seed + i);
    else shape(ctx, place([[-0.6, -0.9], [0.7, -1.1], [1.9, 0, 1], [0.7, 1.1], [-0.6, 0.9]], x + dx, y + dy, Math.atan2(dy, dx)), '#fdf0ea', '#a98a80', 0.28);
  });
}

// みき 1本 ぶんの 一部（はい色がかった ちゃいろ。たての こまかい われめ・こぶ・うすい まだら）。上は まっすぐ 切った 切り口
function cacaoTrunk(ctx, seed) {
  const q = seeded(seed);
  const S = snake([[3, 90], [2, 56], [-1.5, 18], [-2, -22], [1.5, -58], [4, -84]], [30, 27.6, 27.4, 26, 26.4, 25], 60);
  // りんかくを すこし でこぼこに（まっすぐだと 角材や パイプに 見える）
  const wob = (list, sg) => list.map(([a, b], i) => [a + sg * (0.5 * Math.sin(i * 0.9) + 0.4 * Math.sin(i * 0.37 + 2) + (q() - 0.5) * 0.5), b]);
  const [L, R] = [wob(S.up, -1), wob(S.down, 1)];
  const flat = (y) => (p) => [p[0], y];
  const out = [[...flat(89.6)(L[0]), 1], ...L.slice(1, -1), [...flat(-84)(L[59]), 1], [...flat(-84)(R[59]), 1], ...R.slice(1, -1).reverse(), [...flat(89.6)(R[0]), 1]];
  const at = (t, v) => { const x = Math.max(0, Math.min(58.999, t * 59)); const i = Math.floor(x); const f = x - i; const g = (A) => [A[i][0] + (A[i + 1][0] - A[i][0]) * f, A[i][1] + (A[i + 1][1] - A[i][1]) * f]; const [a, b] = [g(L), g(R)]; const k = (Math.sin(v * 1.45) / Math.sin(1.45) + 1) / 2; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  shape(ctx, out, lgrad(ctx, -14, 0, 16, 4, ['#8d7a67', '#ab9883', '#a08c76', '#857160', '#6a584a', '#4e4036', '#5c4c40']), '#332820', 0.6);
  within(ctx, out, () => {
    // こい まだら（ぼんやり）と、はい色の 地衣（コケの ような もの）。地衣は ふちの ある 形に する（ぼかすと よごれに 見える）
    for (let i = 0; i < 5; i++) { const [px, py] = at(0.1 + i * 0.19, -0.5 + q()); glow(ctx, px, py, 3 + q() * 3, 6 + q() * 5, '62,46,36', 0.26); }
    const moss = [];
    for (let i = 0; i < 9; i++) {
      const [px, py] = at(0.06 + (i / 9) * 0.88 + q() * 0.05, -0.75 + q() * 1.3);
      const [rx, ry] = [1 + q() * 1.5, 1.5 + q() * 2.4];
      moss.push(ell(px, py, rx, ry, 11).map(([a, b]) => [a + (q() - 0.5) * rx * 0.7, b + (q() - 0.5) * ry * 0.5]));
    }
    ctx.beginPath();
    for (const m of moss) trace(ctx, m, true);
    ctx.fillStyle = 'rgba(178,176,152,0.5)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(96,88,70,0.45)';
    ctx.lineWidth = 0.3;
    ctx.stroke();
    // たての われめ（とぎれ とぎれ。かげの 線の 左に 光の 線）
    const [dk, lt, thin] = [[], [], []];
    for (let i = 0; i < 66; i++) {
      const v = -0.96 + q() * 1.92;
      const t = q() * 0.96;
      const l = 0.015 + q() ** 2 * 0.09;
      const w = (q() - 0.5) * 0.07;
      const seg = [0, 0.35, 0.7, 1].map((k) => at(Math.min(1, t + l * k), v + w * Math.sin(k * 3 + i)));
      (i % 3 ? thin : dk).push(seg);
      if (i % 3 === 0) lt.push(seg.map(([a, b]) => [a - 0.6, b - 0.2]));
    }
    lines(ctx, lt, 'rgba(226,212,190,0.3)', 0.5, 'butt');
    lines(ctx, dk, 'rgba(44,32,24,0.5)', 0.55, 'butt');
    lines(ctx, thin, 'rgba(50,38,28,0.36)', 0.36, 'butt');
    // よこの みじかい すじ
    const cr = [];
    for (let i = 0; i < 18; i++) { const v = -0.9 + q() * 1.8; const t = q(); cr.push([at(t, v), at(t + 0.004, v + 0.06 + q() * 0.14)]); }
    lines(ctx, cr, 'rgba(222,206,182,0.36)', 0.5, 'butt');
    // こぶ（前に 花が ついた あと）: 右下に かげ、左上に ふちの ある もり上がり
    for (let i = 0; i < 7; i++) {
      const [px, py] = at(0.05 + (i / 7) * 0.92 + q() * 0.04, -0.66 + q() * 1.3);
      const r = 1.3 + q() * 1.1;
      glow(ctx, px + r * 0.5, py + r * 0.6, r * 1.9, r * 1.7, '34,24,16', 0.6);
      shape(ctx, ell(px, py, r * 1.05, r * 0.86, 9, q()).map(([a, b]) => [a + (q() - 0.5) * r * 0.3, b + (q() - 0.5) * r * 0.24]), rgrad(ctx, px - r * 0.4, py - r * 0.45, r * 1.7, ['#a8957f', '#86725f', '#5e4e42']), 'rgba(52,40,32,0.6)', 0.3);
    }
    glow(ctx, 3, 90, 20, 10, '30,20,14', 0.3);
  });
  // 上の 切り口（ななめ上から 見た だ円）
  const [a, b] = [L[59], R[59]];
  const cx = (a[0] + b[0]) / 2;
  const rx = (b[0] - a[0]) / 2 + 0.1;
  shape(ctx, ell(cx, -84, rx, 3.5, 24), '#8a7560', '#332820', 0.5);
  shape(ctx, ell(cx, -84.1, rx * 0.9, 2.9, 24), lgrad(ctx, cx - rx, -87, cx + rx, -82, ['#ecd9b4', '#d8bd90', '#bc9c6e']), '#a58258', 0.35);
  for (const k of [0.66, 0.4, 0.16]) shape(ctx, ell(cx + 0.5, -84.1, rx * k, 2.9 * k, 18), null, 'rgba(150,112,70,0.55)', 0.35);
  return at;
}

// みの えは みじかく ふとい 木の えで、みきの こぶから じかに 出る（こぶは えの つけねへ なめらかに つづける）。
// 先は 下へ まがって みの てっぺんへ 入る。to = みの 中の 場所: かならず みを あとから 描いて、えの 先を みの 口で かくす（みの 上に えの 先を のせると、くいに ひっかけた ように 見えた）
function podStem(ctx, from, to, w) {
  const [fx, fy] = from;
  shape(ctx, ell(fx, fy, w * 0.95, w * 1.2, 12), rgrad(ctx, fx - w * 0.4, fy - w * 0.5, w * 1.6, ['#b8a288', '#8d7862', '#5a4a3e']), '#332820', 0.45);
  const st = stalk(ctx, [from, [fx + (to[0] - fx) * 0.36, fy - w * 0.12], [fx + (to[0] - fx) * 0.78, fy + (to[1] - fy) * 0.16], [to[0] + (fx - to[0]) * 0.03, fy + (to[1] - fy) * 0.62], to], [w * 1.9, w * 1.02, w * 0.92, w * 1.04, w * 1.3], ['#ae9672', '#604a34'], '#32251a', 0.45, 18);
  roundStem(ctx, st);
  // えの つけねの 切り口を みきの 色で とかす（線が のこると、くぎで とめた ように 見える）
  const s = Math.sign(to[0] - fx);
  for (const k of [1.12, 1, 0.86, 0.7]) shape(ctx, ell(fx - s * w * 0.5, fy, w * 0.62 * k, w * k, 12), s < 0 ? 'rgba(140,121,101,0.6)' : 'rgba(128,109,90,0.6)');
  glow(ctx, fx + s * w * 0.1, fy - w * 0.1, w * 0.95, w * 0.9, s < 0 ? '150,130,108' : '134,114,92', 1);
}

const cacaoTone = [['#6fa052', '#3f7a3c', '#28562e'], ['#5f9148', '#356c36', '#22492a'], ['#c89a68', '#a8744c', '#80503a']];
const CACAO_LEAF = { pos: 0.44, fat: 0.8, slim: 1.85, veins: 10, edge: '#1f4022', vein: 'rgba(206,230,170,0.62)', gloss: 0.3 };

// わかい 小えだ（みどりがかった ちゃいろ。先へ ほそく なる）と、ふしから たがいちがいに 出る は。
// 切った ふとい えだの まんなかから みじかい みどりの くいが 出て いる 絵は、はを さしこんだ ように 見えた → 大きな はは ほそい わかい 小えだに だけ つける。
// はの えは 両はしが すこし ふくれ、下の はしは 小えだの うしろに かくす（先に はを 描いて、あとから 小えだと ふしを のせる）。
// list = [小えだの どこ（0〜1）, はの 線, はば, 色, たね, blade の おまけ]
function cacaoTwig(ctx, pts, w, list, seed) {
  const S = snake(pts, w, 24);
  const at = (t) => S.c[Math.round(t * 23)];
  for (const [t, spine, width, tone, sd, o = {}] of list) {
    const [a, b] = [at(t), spine[0]];
    const mid = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.08, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.08];
    stalk(ctx, [a, mid, b, [b[0] + (spine[1][0] - b[0]) * 0.12, b[1] + (spine[1][1] - b[1]) * 0.12]], [2.5, 1.8, 1.9, 2.3], ['#b2bd6c', '#6f803c'], '#3c4c22', 0.35, 12);
    blade(ctx, spine, width, { ...CACAO_LEAF, tone: cacaoTone[tone], seed: sd, ...o });
  }
  bough(ctx, pts, w, { fill: ['#a3a070', '#5f5c38'], edge: '#35331f', marks: 'rgba(232,230,196,0.45)', seed, n: 24 });
  // はの つく ふし（はの あとの うすい もり上がり）
  for (const [t] of list) if (t < 0.85) { const [x, y] = at(t); const k = S.wAt(t); glow(ctx, x - k * 0.1, y - k * 0.15, k * 0.62, k * 0.5, '196,192,140', 0.6); }
  // 先の とがった 小さな 芽（きりはなした まるい はしに 見えない ように）
  const [e, d] = [S.c[23], S.c[20]];
  shape(ctx, place([[-1.2, -1], [0.6, -1.15], [3.4, 0, 1], [0.6, 1.15], [-1.2, 1]], e[0], e[1], Math.atan2(e[1] - d[1], e[0] - d[0])), lgrad(ctx, e[0] - 1, e[1] - 1, e[0] + 1, e[1] + 1, ['#b9a06c', '#7a6238']), '#35331f', 0.35);
}

const cacao = {
  group: 'wonderMallow', level: 2, similar: ['bitterMelon', 'pumpkin', 'akebiVine', 'papaya'],
  box: [-96, -104, 90, 92],
  draw(ctx) {
    // 上の は（みより 長く ほそく、先は 長く とがって たれる）。左右 おなじ 高さに 2まいずつ 出すと、ヤシの 木や うでを 広げた 人に 見えた
    // → 左は ななめ上へ のびる 小えだに 3まい、右は ひくい 小えだに 2まい。1まいは わかい 赤みの は
    cacaoTwig(ctx, [[-4, -56], [-15, -65], [-24, -75], [-32, -89]], [5, 4.1, 3.3, 2], [
      [0.42, [[-21, -62], [-35, -61], [-51, -48], [-61, -25]], 15.5, 2, 26, { up: 0.8 }],
      [0.66, [[-29.6, -76], [-44, -77.5], [-66, -68], [-87, -43]], 21, 1, 23, { up: 0.84 }],
      [0.9, [[-36, -92], [-50, -98], [-72, -95], [-95, -76]], 21, 0, 21, { down: 0.9 }],
    ], 11);
    cacaoTwig(ctx, [[8, -58], [18, -63.6], [27, -66], [33, -70.6]], [4.8, 3.7, 2.9, 1.9], [
      [0.64, [[33.6, -63.6], [50, -64], [73, -54], [89, -32]], 20, 0, 24, { down: 0.84 }],
      [0.9, [[36, -74.6], [44, -85], [59, -93], [79, -95]], 17, 1, 22, { up: 0.92 }],
    ], 12);
    cacaoTrunk(ctx, 31);
    const hang = (from, to, w, pod) => { podStem(ctx, from, to, w); cacaoPod(ctx, ...pod); };
    // えを 長く 弓なりに して まっすぐ 下へ さげると、とうだいに つるした ちょうちんに 見えた → えは みじかく、みは 先を 外へ むけて みきから つき出す
    hang([-11, -33], [-26.6, -25.6], 3.7, [-26.2, -27.6, 1.99, 72, 34, 'gold', 0.2, 41]);
    hang([10, -49.4], [25.8, -42.4], 3.6, [25.6, -44.4, 1.2, 63, 30.5, 'red', 0.55, 42]);
    hang([13, 35.6], [27.4, 40.4], 3, [27.2, 38.4, 1.16, 50, 24, 'orange', 0.1, 43]);
    hang([-12, 50.6], [-25, 55.6], 2.3, [-24.8, 54.2, 1.98, 33, 15.4, 'green', 0.4, 44]);
    // 花（みきに じかに。実物は みの 長さの 10ぶんの 1 くらい。それより すこしだけ 大きく）。右の たばは はんぶんを くらい みきの 上に のせて 白さを 見せる
    flowerCushion(ctx, 10.6, 24, [[-6.4, 3.4, 4.3, 0.95, 0.2], [-3.6, -5.8, 4.1, 0.85, -0.4], [4.4, -6.6, 4.2, 0.9, 0.4], [3.4, 5.4, 4.4, 1, 0], [11, 5.6, 4.4, 0.95, 0.3], [10.2, -2.4, 0], [-10, -2.4, 0]], 51);
    flowerCushion(ctx, -2, -8, [[-5.4, 3.4, 4.1, 0.95, 0.2], [2.8, 6, 4.2, 0.85, -0.3], [5.4, -2.4, 3.9, 0.85, 0.8], [-2.8, -4.6, 0]], 55);
  },
};

// 2まいめ: みを たてに 半分に 切った ところ。あつい からの 中に、白い ふわっと した みに つつまれた たねが ならぶ。
// 名前を かくして 見ると、切った みだけを おいた 絵は カボチャ・ウリ・パパイヤ、すべすべの 白い たねは たまご・まゆ・ニンニク・歯に 見えた。
// → (1) 1まいめと 同じ みきを たてて、みは 切った ものも みきに ついた まま（「みきに なる み」＝カカオが 先に 読める）。となりに あかい みを 1つ、うえに はを 1まい。
//   (2) たねは まるい つぶに しない: 長さが はばの 1.8 ばいの アーモンドの 形で、まんなかの ほそい しんから 左右へ ななめに そろって ならぶ（トウモロコシの ように 1れつずつ。実物も しんに ついて ならぶ）。
//       白は すこし きいろい あたたかい 白で、あいだの かげは うす茶ピンク。ひょうめんは たての ほそい せんいと、たねの 中に おさまる 小さな するどい つや（ぼかした 大きな 光は プラスチックの 玉に 見えた）。
//   (3) ナイフで 切れて むらさきの 見える たねは 3つだけ（ばらばらに たくさん まぜると 宝石や ブドウに 見えた）。白い みの わの 中に くすんだ むらさきの アーモンド形、こまかく おれた すじ。
//   (4) かわかした まめは ふちの でこぼこした くすんだ こげちゃに して、すじは ほとんど 描かない（しまの ある つやつやの 茶色は アーモンド）。1つは われて 中の こい チョコレート色が 見える
const SEED = [[-0.5, 0], [-0.44, -0.2], [-0.26, -0.42], [0, -0.5], [0.27, -0.44], [0.45, -0.24], [0.5, 0.02], [0.44, 0.26], [0.25, 0.44], [-0.02, 0.48], [-0.28, 0.38], [-0.45, 0.17]];

// たね 1つ。s = { x, y, a（しんから 外への むき）, l, w, cut }
function pulpSeed(ctx, s, seed) {
  const q = seeded(seed);
  const { x, y, a, l, w, cut } = s;
  const P = (list) => place(list.map(([u, v]) => [u * l, v * w]), x, y, a);
  const bend = (q() - 0.5) * 0.14;
  const pts = P(SEED.map(([u, v]) => [u * (1 + (q() - 0.5) * 0.08), v * (1 + (q() - 0.5) * 0.2) + bend * (1 - 4 * u * u)]));
  shape(ctx, pts.map(([u, v]) => [u + 0.7, v + 1.3]), 'rgba(150,100,82,0.4)');
  shape(ctx, pts, rgrad(ctx, x - w * 0.3, y - w * 0.36, l * 0.78, ['#fffdf7', '#faf3e7', '#f0e4d4', '#d9bfae'], x, y), 'rgba(176,136,116,0.75)', 0.32);
  if (cut) {
    // 切り口: 白い みの わの 中に、たいらな くすんだ むらさき。ほそい すじが おれて たたまれて いる（ふたば）
    const inner = P(SEED.map(([u, v]) => [u * 0.8, v * 0.72 + bend * 0.8 * (1 - 4 * u * u)]));
    shape(ctx, inner, lgrad(ctx, x - w * 0.4, y - w * 0.4, x + w * 0.4, y + w * 0.4, ['#8c6186', '#7a4f74', '#664262']), '#54304e', 0.35);
    within(ctx, inner, () => {
      const folds = [
        [[-0.42, 0], [-0.24, -0.05], [-0.1, 0.05], [0.08, -0.03], [0.24, 0.05], [0.42, 0]], [[-0.2, -0.04], [-0.16, -0.18], [-0.24, -0.3]], [[-0.04, 0.03], [-0.08, 0.18], [0, 0.32]],
        [[0.1, -0.02], [0.08, -0.17], [0.16, -0.32]], [[0.25, 0.04], [0.22, 0.17], [0.28, 0.26]],
      ].map((f) => resample(P(f.map(([u, v]) => [u, v + bend * 0.7 * (1 - 4 * u * u) + (q() - 0.5) * 0.05])), f.length * 3));
      lines(ctx, folds, 'rgba(60,28,56,0.45)', 0.9);
      lines(ctx, folds.map((f) => f.map(([m, n]) => [m - 0.2, n - 0.3])), 'rgba(222,192,212,0.62)', 0.3);
    });
    return;
  }
  // 中の まめが うすく すける（まっ白だと たまごに 見える）・右下の かげの かわりの うすい せんい
  const m = P([[0.06, 0.1 + bend]])[0];
  glow(ctx, m[0], m[1], w * 0.6, w * 0.44, '168,116,128', 0.16);
  const fib = [];
  for (let i = 0; i < 7; i++) {
    const v = -0.34 + i * 0.115 + (q() - 0.5) * 0.05;
    const [u0, u1] = [-0.36 + Math.abs(v) * 0.3 + q() * 0.12, 0.36 - Math.abs(v) * 0.3 - q() * 0.16];
    fib.push(P([0, 0.5, 1].map((t) => { const u = u0 + (u1 - u0) * t; return [u, v * (1 - 1.5 * u * u) + bend * (1 - 4 * u * u)]; })));
  }
  lines(ctx, fib, 'rgba(186,150,122,0.36)', 0.25, 'butt');
  // ぬれた つや: 小さく くっきり、たねの 左上の かたに そって（長さと 場所は 1つずつ かえる）
  const [gu, gl] = [-0.2 + q() * 0.26, 0.05 + q() * 0.07];
  const up = Math.sin(a) * 0.55 - Math.cos(a) * 0.83 < 0 ? -1 : 1; // 紙の 上がわに なる がわ
  const g = (u, v) => [u, up * v + bend * (1 - 4 * u * u)];
  shape(ctx, P([g(gu - gl, 0.24), g(gu, 0.31), g(gu + gl, 0.27), g(gu, 0.23)]), '#ffffff');
}

// かわかした カカオまめ。ひらたい だ円で ふちは でこぼこ、うすい かわは つやが なく まだら
// （こい たての しわを びっしり 入れ、先を とがらせると アーモンドに 見えた）。broken = かわが はがれ、中の ひびわれた こい まめが 見える
const BEAN = [[-0.5, 0.02], [-0.45, -0.24], [-0.26, -0.42], [0.02, -0.47], [0.3, -0.4], [0.46, -0.2], [0.5, 0.04], [0.42, 0.27], [0.2, 0.41], [-0.08, 0.43], [-0.32, 0.36], [-0.46, 0.2]];
function cocoaBean(ctx, x, y, a, l, w, tone, seed, broken = false) {
  const q = seeded(seed);
  const pts = place(BEAN.map(([u, v]) => [u * l * (1 + (q() - 0.5) * 0.08), v * w * 1.1 * (1 + (q() - 0.5) * 0.15)]), x, y, a);
  shape(ctx, ell(x + 1, y + w * 0.38, l * 0.49, w * 0.28, 18, a * 0.5), 'rgba(70,58,44,0.16)');
  shape(ctx, pts, rgrad(ctx, x - w * 0.36, y - w * 0.36, l * 0.92, tone), '#260f07', 0.5);
  within(ctx, pts, () => {
    for (let i = 0; i < 7; i++) glow(ctx, x + (q() - 0.5) * l * 0.95, y + (q() - 0.5) * w * 0.95, 1.2 + q() * 2.4, 1 + q() * 1.6, i % 2 ? '206,150,112' : '46,18,8', 0.34);
    const wr = [];
    for (let i = 0; i < 6; i++) { const [u, v, d] = [(q() - 0.5) * 0.7, (q() - 0.5) * 0.7, (q() - 0.5) * 0.24]; wr.push(place([[u * l, v * w], [(u + 0.06) * l, (v + d) * w], [(u + 0.13) * l, (v + d * 0.6) * w]], x, y, a)); }
    lines(ctx, wr, 'rgba(34,12,4,0.45)', 0.4);
    const pits = Array.from({ length: 16 }, () => { const [m, n] = place([[(q() - 0.5) * l * 0.86, (q() - 0.5) * w * 0.8]], x, y, a)[0]; return [m, n, 0.16 + q() * 0.18]; });
    dotsOf(ctx, pits, 'rgba(230,188,152,0.34)');
    if (broken) {
      const edge = [[-0.02, -0.6], [0.05, -0.32], [-0.08, -0.14], [0.03, 0.04], [-0.09, 0.22], [0.02, 0.6]].map(([u, v]) => [u * l, v * w, 1]);
      const core = place([...edge, [0.6 * l, 0.6 * w, 1], [0.6 * l, -0.6 * w, 1]], x, y, a);
      shape(ctx, core, lgrad(ctx, x, y - w * 0.5, x + l * 0.4, y + w * 0.5, ['#5c2c1e', '#3a180e', '#220b06']), '#d8a47c', 0.7);
      const crack = [[[0.1, -0.3], [0.18, -0.1], [0.14, 0.08], [0.24, 0.3]], [[0.18, -0.1], [0.32, -0.16], [0.42, -0.1]], [[0.14, 0.08], [0.3, 0.1], [0.38, 0.2]], [[0.32, -0.16], [0.3, -0.36]]];
      const c = crack.map((k) => place(k.map(([u, v]) => [u * l, v * w]), x, y, a));
      lines(ctx, c.map((k) => k.map(([m, n]) => [m + 0.5, n + 0.4])), 'rgba(186,116,86,0.6)', 0.45);
      lines(ctx, c, '#140502', 0.6);
    }
    glow(ctx, x - w * 0.24, y - w * 0.26, l * 0.26, w * 0.24, '240,200,166', 0.26);
    edgeShade(ctx, x - w * 0.1, y - w * 0.14, l * 0.54, w * 0.62, '30,10,4', 0.5, 0.5, 1.15);
  });
}

function cacaoCut(ctx) {
  const [X, Y, ang, L, W] = [18.5, -63, 1.355, 136, 62];
  const [c, sn] = [Math.cos(ang), Math.sin(ang)];
  const A = ([u, v]) => [X + u * c - v * sn, Y + u * sn + v * c];
  const TX = -17; // みきの まんなか
  // みきの 上の は（1まいめと 同じ 作り）
  stalk(ctx, [[TX - 6, -66], [-31, -70]], [2.6, 2.2], ['#a8b464', '#6a7e3a'], '#3c4c22', 0.35, 6);
  blade(ctx, [[-30, -70], [-43, -76], [-61, -70], [-77, -50]], 17, { ...CACAO_LEAF, tone: cacaoTone[0], seed: 21, down: 0.9 });
  // みき（1まいめの みきを 小さく）
  ctx.save();
  ctx.translate(TX, -7);
  ctx.scale(0.8, 0.8);
  cacaoTrunk(ctx, 31);
  ctx.restore();
  // 切って いない み
  podStem(ctx, [TX - 8, -47.4], [-42, -40], 3.4);
  cacaoPod(ctx, -41.4, -42, 1.86, 82, 38, 'red', 0.2, 41);
  podStem(ctx, [TX + 10, -65], [19, -60.4], 3.7);
  // 切った み: そとがわの から（右に すこし 見える。みぞと いぼ）
  cacaoPod(ctx, X, Y, ang, L, W * 1.01, 'gold', 0.3, 61, -0.05, 14); // まんなかだけ 右へ ふくらませ、えと 先では 切り口と 1つに あう
  const q = seeded(62);
  // 見えて いる がわの みぞ（かげの 線と、となりの うねの 光）と いぼ
  const back = (k, d = 0) => Array.from({ length: 12 }, (_, i) => { const t = 0.16 + i * 0.066; return A([L * t, -(W / 2) * podProf(t) - 0.05 * L * Math.sin(PI * t) * k + d]); });
  shape(ctx, [...back(0.4, -0.2), ...back(0.2, 0.4).reverse()], 'rgba(86,54,0,0.42)');
  stroke(ctx, back(0.48), 'rgba(255,232,150,0.42)', 0.8);
  const warts = Array.from({ length: 22 }, () => [...back(0.05 + q() * 0.45)[1 + Math.floor(q() * 10)], 0.25 + q() * 0.45]);
  dotsOf(ctx, warts.map(([x, y, r]) => [x + r * 0.4, y + r * 0.5, r]), 'rgba(96,58,4,0.4)');
  dotsOf(ctx, warts, 'rgba(255,240,170,0.5)');
  const prof = (k, t0, t1, n = 26) => {
    const up = [];
    const dn = [];
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      const h = (W / 2) * (k > 0.9 ? podProf(t) : k * podProf(t0 * 0.4 + t * (1 - t0 * 0.4)) * Math.min(1, Math.sqrt(Math.max(0, Math.sin((PI * (t - t0)) / (t1 - t0)))) * 1.35));
      up.push(A([L * t, -h * (1 + (q() - 0.5) * 0.012)]));
      dn.push(A([L * t, h * (1 + (q() - 0.5) * 0.012)]));
    }
    return [...up, ...dn.reverse()];
  };
  const face = prof(1, 0, 1);
  shape(ctx, face, '#d8a02c', '#5e3e0a', 0.55);
  const [m0, m1] = [A([L * 0.4, -W * 0.5]), A([L * 0.5, W * 0.5])];
  const flesh = place(face, 0, 0).map(([u, v]) => { const [mx, my] = A([L * 0.5, 0]); return [mx + (u - mx) * 0.972, my + (v - my) * 0.945]; });
  shape(ctx, flesh, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['#f6e3a6', '#fbf0cc', '#f7e6b8', '#eed394']), 'rgba(168,116,30,0.7)', 0.4);
  const hole = prof(0.8, 0.085, 0.93);
  within(ctx, flesh, () => {
    // からの あつみ: かわの ちかくは きみどりがかり、こまかい すじ
    for (const [w, a] of [[5, 0.14], [2.6, 0.22]]) shape(ctx, flesh, null, `rgba(196,170,60,${a})`, w);
    const fib = [];
    for (let i = 0; i < 64; i++) {
      const t = 0.05 + q() * 0.9;
      const s = q() < 0.5 ? -1 : 1;
      const h = (W / 2) * podProf(t);
      fib.push([A([L * t, s * h * (0.8 + q() * 0.06)]), A([L * (t + 0.004), s * h * (0.89 + q() * 0.05)])]);
    }
    lines(ctx, fib, 'rgba(190,150,70,0.35)', 0.4);
  });
  // からの 中は はしまで 白い わたで うまって いる
  shape(ctx, hole, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['#ead9d2', '#f8f0ec', '#fffaf7']), '#c09a72', 0.5);
  within(ctx, hole, () => {
    shape(ctx, hole.map(([u, v]) => [u + 1.4, v + 2]), null, 'rgba(120,78,70,0.24)', 3);
  });
  // まんなかの ほそい しん（たねの つく ところ）
  const core = Array.from({ length: 9 }, (_, i) => A([L * (0.1 + i * 0.1), Math.sin(i * 1.9) * 0.9]));
  // たね: まんなかの しんから 左右へ、先の ほうへ かたむいて ならぶ。左右は はんぶんずつ ずらし、むきと 大きさは 1つずつ かえる。
  // 切れた たねは 左右の ちがう 高さに 3つだけ（同じ 高さに 2つ ならべると 目に 見える）
  const cut = new Set(['u2', 'd4', 'u7']);
  const seeds = [];
  for (const [name, sg, t0] of [['u', -1, 0.165], ['d', 1, 0.2]]) for (let i = 0; i < 9; i++) {
    const t = t0 + i * 0.081;
    const room = (W / 2) * 0.8 * podProf(0.034 + t * 0.966); // しんから からまでの はば
    const tilt = 1.02 - 0.1 * i / 8 + (q() - 0.5) * 0.36; // しんからの かたむき
    const l = Math.min(25.5, (room * (cut.has(name + i) ? 0.93 : 1.03)) / Math.sin(tilt)) * (0.9 + q() * 0.16);
    const [x, y] = A([L * t + (q() - 0.5) * 2.4, sg * (1.1 + Math.sin(tilt) * l * 0.5)]);
    seeds.push({ x, y, a: ang + sg * tilt, l, w: Math.min(13.6, l * 0.6) * (0.9 + q() * 0.2), cut: cut.has(name + i), t });
  }
  seeds.sort((p, r) => p.t - r.t); // 上から 下へ（下の たねが すこし 手前に かさなる）
  within(ctx, hole, () => {
    shape(ctx, hole, 'rgba(214,176,156,0.55)');
    stroke(ctx, core, 'rgba(150,104,80,0.55)', 2.1);
    stroke(ctx, core, '#f4e6c8', 1.4);
    seeds.forEach((s, i) => pulpSeed(ctx, s, 100 + i));
    // さきと つけねの すきまは 白い わた
    for (const [t, r] of [[0.105, 5], [0.905, 5.5]]) { const [x, y] = A([L * t, 0]); glow(ctx, x, y, r, r, '252,245,234', 0.95); }
    // となりの たねと くっついた わた（ところどころ。ぜんぶ くっきり はなすと、ならべた おもちや たまごに 見える）
    seeds.forEach((s) => { if (q() < 0.25 || seeds.some((o) => o.cut && Math.hypot(o.x - s.x, o.y - s.y) < 17)) return; const u = (q() - 0.4) * 0.6; const [[x, y]] = place([[u * s.l, 0.46 * s.w * Math.sign(Math.cos(s.a) || 1)]], s.x, s.y, s.a); glow(ctx, x, y, s.w * (0.2 + q() * 0.14), s.w * (0.14 + q() * 0.08), '252,246,236', 0.95); });
  });
  // かわかした まめ
  const tone = [['#a86c4a', '#7a4227', '#532616', '#30140a'], ['#96583a', '#6b3620', '#472012', '#280f07'], ['#a4664a', '#74402a', '#4c2215', '#2c1209']];
  cocoaBean(ctx, -63, 52, -0.55, 24, 13.6, tone[0], 161);
  cocoaBean(ctx, -41, 55.5, 0.42, 24, 13.4, tone[1], 162);
  cocoaBean(ctx, -56, 69, 0.1, 25, 14, tone[2], 163, true);
}

// ---------- バオバブ（マダガスカルの アダンソニア・グランディディエリ） ----------
// 木 ぜんたい（木の 形が いちばんの 名物なので「木 ぜんたいは 描かない」の きまりの 例外）。
// みきは つつの ように 上まで ほぼ 同じ 太さ（高さは 太さの 5ばい。実物は 9ばい くらいだが、ずかんの カードで ほそく なりすぎない ように）。
// はだは すべすべで 赤みの ある はい色。えだは てっぺんだけ: みじかく ふとい えだが ほぼ よこへ 出てから 上を むき、2〜3回 ふたまたに
// 分かれて、上が たいらに そろう。はは えだ先に すこしだけ（みどりの かたまりで おおうと キノコや ブロッコリーに、大きな はを 放射に 出すと ヤシに 見える）。
// えだどうしは 線で くぎらない: 1本の えだと その 小えだを ぜんぶ ふち → ぜんぶ 同じ 色 → 光と かげの 帯（はしは ほそく きえる）の じゅんに 描いて、1つづきの 木はだに する。
// 名前を かくして 見ると、同じ 太さの えだ 5本が そろって 出る 絵は ひらいた 手と うで、よこの しわは ひふに 見えた → えだの 太さと 出る 高さを ばらばらに して
// 本数と 小えだを ふやし、みきは よこの しわを やめて 木はだの たての すじと 点の くぼみに する。ねもとの ごく 小さい くさで 大きな 木だと わかる
// （えだ 1本ずつに よこの グラデーションを つけると、またの ところに 太い えだの まるい はしが 見えた）。いちばん 外の えだは みきの ふちと 同じ 線から はじめ、段を 作らない
// えだ 1本を 2回 ふたまたに して、線の ならびに する。tips に えだ先を ためる
function baoLimb(pts, w0, w1, q, tips, top, side) {
  const out = [];
  const wig = (list) => list.map((p, i) => (i > (list.length > 3 ? 1 : 0) && i < list.length - 1 ? [p[0] + (q() - 0.5) * 1.6, p[1] + (q() - 0.5) * 1.6] : p));
  const flat = ([x, y]) => [x, Math.max(top + Math.abs(x) * 0.05 + q() * 2.4, y)]; // てっぺんは たいらに そろう
  // 小えだは 先へ むかって 糸の ように ほそく なり、ふたまたは かたほうが 長く かたほうが みじかい
  // （同じ 太さの まるい 先が 2つずつ そろうと、シカの つのに 見えた）
  // lead = 太い えだの さいごを つぐ 小えだ: べつの えだに せず、太い えだの 線を そのまま のばす（べつに 描くと、太い えだの 先に 段が 見えた）
  const grow = (from, a, len, w, depth, lead = false) => {
    const turn = (-PI / 2 - a) * 0.28;
    const m = [from[0] + Math.cos(a) * len * 0.5, from[1] + Math.sin(a) * len * 0.5];
    const e = flat([m[0] + Math.cos(a + turn) * len * 0.5, m[1] + Math.sin(a + turn) * len * 0.5]);
    const end = depth ? Math.max(0.8, w * 0.5) : 0.4;
    const p = wig([from, m, e]);
    if (lead) { out[0].pts.push(p[1], p[2]); out[0].w.push(w1 * 0.76, end); } else out.push({ pts: p, w: [w, (w + end) * 0.48, end] });
    if (!depth) { tips.push(e); return; }
    const k = q() < 0.5 ? 1 : -1;
    grow(e, a + turn + k * (0.2 + q() * 0.22), len * (0.62 + q() * 0.22), end, depth - 1);
    grow(e, a + turn - k * (0.56 + q() * 0.34), len * (0.34 + q() * 0.2), end * 0.8, depth - 1);
  };
  const c = resample(wig(pts), 11);
  // 太さは 線の 点 1つに 1つずつ（つけねで はやく ほそく なり、あとは ゆっくり）
  const ws = [w0, w0 * 0.8, (w0 + w1) / 2, w1];
  out.push({ pts: [...c], w: c.map((_, i) => { const t = i * 0.3; const k = Math.min(2, Math.floor(t)); return ws[k] + (ws[k + 1] - ws[k]) * (t - k); }) });
  const dir = (i) => Math.atan2(c[i][1] - c[i - 1][1], c[i][0] - c[i - 1][0]);
  const s = q() < 0.5 ? 1 : -1;
  // とちゅうの 小えだ。side = どちらがわへ 出すか（0 = 出さない。となりの 太い えだの 前を よこぎる ものは 出さない）
  side.forEach((k, i) => { if (k) grow(c[i ? 8 : 5], dir(i ? 8 : 5) + k * (0.6 + q() * 0.2), (i ? 8 : 10) + q() * 3, w1 * (i ? 0.7 : 0.8), 1); });
  grow(c[10], dir(10) + s * (0.18 + q() * 0.2), 8 + q() * 3, w1 * 0.84, 1, true);
  grow(c[10], dir(10) - s * (0.5 + q() * 0.24), 5 + q() * 2, w1 * 0.62, 1);
  return out;
}

// えだ 1本ぶん（小えだまで）。fade = みきの 中から はじまる えだ: はじまりを すきとおらせ、みきの 木はだへ とかす
function baoPaint(ctx, list, [light, mid, shade], edge, fade) {
  const S = list.map((l, i) => ({ ...snake(l.pts, l.w, i ? 7 : 26), main: !i }));
  // みきの 中では ふち線を ひかない。いちばん 外の えだ（fade = -1 左・1 右）の 外がわだけは、みきの ふち線の おわる ところから つなぐ
  const from = (s, e, o) => (!fade || !s.main ? 0 : (e[4][0] - o[4][0]) * fade > 1 && Math.abs(fade) === 1 ? 2 : 7);
  const line = (list, color, w) => {
    ctx.beginPath();
    for (const l of list) trace(ctx, l, false);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  line(S.slice(1).flatMap((s) => [s.up, s.down]), edge, 0.75); // 小えだの ふちは ほそく（太いと 先が まるい 棒に 見える）
  const mc = S[0].c;
  // みきへ 入る ところの ふち線は だんだん きえる（きゅうに はじまる こい 線は、みきの 切れ目に 見えた）
  const melt = fade ? lgrad(ctx, mc[4][0], mc[4][1], mc[12][0], mc[12][1], ['rgba(67,48,42,0)', 'rgba(67,48,42,0.4)', edge]) : edge;
  for (const [e, o] of [[S[0].up, S[0].down], [S[0].down, S[0].up]]) { const k = from(S[0], e, o); line([e.slice(k === 7 ? 4 : k)], k === 2 ? edge : melt, 1.1); }
  const m = S[0];
  const fill = fade ? lgrad(ctx, m.c[0][0], m.c[0][1], m.c[9][0], m.c[9][1], [`rgba(${mid},0)`, `rgba(${mid},0.55)`, `rgb(${mid})`]) : `rgb(${mid})`;
  shape(ctx, m.outline, fill);
  multi(ctx, S.slice(1).map((s) => s.outline), `rgb(${mid})`);
  // 光の 帯・かげの 帯。はしで はばが 0 に なるので、つぎ目に 段が 出ない
  const bands = (f0, f1) => S.map((s) => {
    const n = s.up.length;
    const h = n >> 1;
    const flip = s.up[h][1] + s.up[h][0] * 0.6 > s.down[h][1] + s.down[h][0] * 0.6;
    const [a, b] = flip ? [s.down, s.up] : [s.up, s.down];
    const at = (i, f) => [a[i][0] + (b[i][0] - a[i][0]) * f, a[i][1] + (b[i][1] - a[i][1]) * f];
    const [p, r] = [[], []];
    const i0 = s.main ? (fade ? 3 : 0) : 1;
    for (let i = i0; i < n; i++) {
      const t = (i - i0) / (n - 1 - i0);
      const k = Math.min(1, t * (s.main ? 2.4 : 3), (1 - t) * 3) ** 0.8;
      const c = f0 < 0.5 ? f0 : f1;
      p.push(at(i, c + (f0 - c) * k));
      r.push(at(i, c + (f1 - c) * k));
    }
    const out = [...p, ...r.reverse()];
    return flip ? out.reverse() : out; // まわる むきを そろえる（ぎゃくだと かさなった 所が ぬけて 穴に なる）
  });
  multi(ctx, bands(0.04, 0.5), `rgba(${light},0.42)`);
  multi(ctx, bands(0.1, 0.32), `rgba(${light},0.5)`);
  multi(ctx, bands(0.56, 1), `rgba(${shade},0.34)`);
  multi(ctx, bands(0.76, 1), `rgba(${shade},0.42)`);
}

// えだ先の はの たば: まるみの ある 小さな はを よせた やわらかい かたまり（とがった 星形に すると ヒイラギや 紙ふぶきに 見える）
function baoTufts(ctx, list, tones, q) {
  const under = [];
  const groups = [[], [], []];
  for (const [x, y] of list) {
    const r = 1.7 + q() * 1.7;
    under.push(ell(x, y - r * 0.2, r * 0.95, r * 0.66, 9).map(([a, b]) => [a + (q() - 0.5) * r * 0.5, b + (q() - 0.5) * r * 0.4]));
    const n = 8 + Math.floor(q() * 4);
    for (let i = 0; i < n; i++) {
      const a = -PI / 2 + (i / (n - 1) - 0.5) * 4.6 + (q() - 0.5) * 0.4;
      const d = r * (0.3 + q() * 0.72);
      groups[Math.floor(q() * 3)].push(ell(x + Math.cos(a) * d * 1.2, y - r * 0.2 + Math.sin(a) * d * 0.85, r * (0.36 + q() * 0.14), r * (0.22 + q() * 0.1), 7, a));
    }
  }
  for (const u of under) shape(ctx, u, tones[2]);
  groups.forEach((g, i) => multi(ctx, g, tones[i]));
}

const baobab = {
  group: 'wonderMallow', level: 2, similar: ['cacao', 'bananaPlant', 'coconutPalm', 'weepingWillow', 'mangrove'],
  box: [-58, -83, 61, 79],
  draw(ctx) {
    const q = seeded(77);
    const top = -80;
    // [えだの 線, つけねの 太さ, 先の 太さ, とちゅうの 小えだの むき 2つ]。下の えだほど よこへ ねる（てっぺんは たいら）
    const far = [
      [[[-1, -28], [-5, -48], [-4, -58], [-8, -65]], 5.8, 2.4, [0, 1]],
      [[[3, -28], [10, -44], [16, -59], [18, -71]], 5.8, 2.4, [0, 0]],
    ];
    const near = [
      [[[-8, -10], [-8.7, -24], [-17.5, -35], [-31, -39], [-44, -44]], 7.7, 2.8, [1, -1]], [[[8, -10], [8.8, -25], [16, -40.5], [30, -46.4], [45, -53]], 7.7, 2.4, [0, 1]],
      [[[-5, -16], [-7.4, -34], [-17, -48], [-31, -57]], 6, 2.1, [0, 1]], [[[4, -16], [7, -36], [16, -52], [28, -64]], 8, 2.8, [0, 1]],
      [[[-2, -14], [-4, -38], [-9, -54], [-15, -67]], 7.4, 2.6, [0, -1]], [[[2, -14], [3.4, -40], [5, -56], [9, -68]], 5.4, 2, [0, -1]],
      [[[6, -14], [9.4, -28], [20, -36.4], [34, -36]], 5.2, 1.9, [0, 1]],
    ];
    const [farTips, nearTips] = [[], []];
    const farList = far.map(([p, a, b, side]) => baoLimb(p, a, b, q, farTips, top + 2, side));
    const nearList = near.map(([p, a, b, side]) => baoLimb(p, a, b, q, nearTips, top, side));
    // いちばん 下の 左の えだの とちゅうの 小えだ（ふたまたで 3本 ぶん）は 描かない: 上の えだとの すきまに まっすぐ 立って、おれた くいに 見えた
    nearList[0].splice(1, 3);
    nearTips.splice(0, 2);
    // は は えだの 先に だけ、まばらに。先が ほかの えだに かさなって いる ところには つけない（えだの とちゅうに はりついて 見える）
    const free = (list) => {
      // 太い えだ（点が 11 より おおい）は、つないだ 先の 小えだと 分けて はかる（先は ほそいので、はを ちかくに つけて よい）
      const parts = list.flat().flatMap(({ pts, w }) => (pts.length > 11 ? [[pts.slice(0, 11), w[0]], [pts.slice(10), w[10]]] : [[pts, w[0]]]));
      const segs = parts.map(([pts, w]) => ({ end: pts[pts.length - 1], c: resample(pts, 8), r: w * 0.5 + 0.8 }));
      return (tip) => segs.every(({ end, c, r }) => end === tip || c.every(([a, b]) => Math.hypot(a - tip[0], b - tip[1]) > r));
    };
    soilShadow(ctx, -24, 27, 75.5, 2.8);
    for (const l of farList) baoPaint(ctx, l, ['196,172,160', '150,124,114', '78,56,50'], '#43302a', false);
    baoTufts(ctx, farTips.filter(free([...farList, ...nearList])).filter((_, i) => i % 3 === 0), ['#7da653', '#66934a', '#4b773c'], q);
    // みき（上まで ほぼ 同じ 太さ。ねもとは すこしだけ ひろがり、まんなかが わずかに ふくらむ）
    const trunk = [
      [-9.4, -36], [-10.6, -28], [-11.4, -18], [-11.8, 0], [-12.4, 20], [-12.5, 40], [-12.7, 56], [-13.4, 67], [-15.4, 74.4], [-10, 76.2], [-4, 76], [2, 77], [8, 76.2], [12, 76.2],
      [15.8, 74.2], [13.8, 66], [12.8, 54], [12.6, 38], [12.3, 18], [11.9, 0], [11.4, -18], [10.6, -28], [9.4, -36], [4, -31], [0, -29], [-4, -31],
    ];
    ctx.beginPath();
    trace(ctx, trunk.slice(2, 21), false); // かたから 上の ふちは えだの 線に まかせる
    ctx.strokeStyle = '#43302a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    shape(ctx, trunk, lgrad(ctx, -13.4, 0, 14, 0, ['#b39a8f', '#d6c1b6', '#c8aca0', '#b09387', '#92766a', '#6d544b', '#7d655b']));
    within(ctx, trunk, () => {
      // うすい まだら（赤み・白っぽさ）
      for (let i = 0; i < 9; i++) glow(ctx, -12 + q() * 24, -28 + q() * 100, 4 + q() * 4, 6 + q() * 10, ['204,134,108', '236,220,208', '128,92,78'][i % 3], 0.18);
      // 木はだの たての ほそい すじと、点の ような くぼみ（下ほど おおい）。すべすべに 見える ように うすく
      const [bark, barkLt, pit] = [[], [], []];
      for (let i = 0; i < 44; i++) {
        const v = -1.35 + q() * 2.7;
        const y = 74 - q() ** 1.4 * 96;
        const h = 3 + q() * 13;
        const seg = [0, 0.33, 0.66, 1].map((k) => [Math.sin(v) * 12.6 + Math.sin(k * 2 + i) * 0.22, y - h * k]);
        bark.push(seg);
        if (i % 4 === 0) barkLt.push(seg.map(([a, b]) => [a - 0.7, b + 1]));
        if (i % 3 === 0) pit.push([Math.sin(v * 0.9 + 0.2) * 12, y, 0.32 + q() * 0.3]);
      }
      lines(ctx, barkLt, 'rgba(248,236,226,0.16)', 0.6, 'butt');
      lines(ctx, bark, 'rgba(84,54,44,0.24)', 0.3, 'butt');
      dotsOf(ctx, pit, 'rgba(74,46,38,0.42)');
      // たての うすい くぼみ（とぎれる）
      for (const [x, y0, y1] of [[-7, 30, 72], [5, 40, 73]]) {
        glow(ctx, x, (y0 + y1) / 2, 1.8, (y1 - y0) / 2, '96,64,52', 0.13);
        glow(ctx, x - 1.8, (y0 + y1) / 2, 1.5, (y1 - y0) / 2.1, '244,228,216', 0.22);
      }
      glow(ctx, -5.4, 20, 4.4, 56, '252,240,230', 0.36); // 左上からの 光の おび
      glow(ctx, 0, 78, 20, 9, '50,34,28', 0.4);
    });
    // ねもとの 小さな くさ（木の 大きさが わかる。かげ絵を かえない ように ごく ひくく）
    const grass = [[], []];
    for (const [gx, n] of [[-18, 6], [-12.4, 5], [13.6, 6], [19.6, 4]]) for (let i = 0; i < n; i++) {
      const [x0, a, l] = [gx + (q() - 0.5) * 3.4, (q() - 0.5) * 1.5, 2.2 + q() * 2.4];
      grass[i % 2].push([[x0 - 0.36, 76.8], [x0 + Math.sin(a) * l * 0.4 - 0.2, 76.8 - l * 0.6], [x0 + Math.sin(a) * l, 76.8 - Math.cos(a) * l], [x0 + 0.36, 76.8]]);
    }
    multi(ctx, grass[0], '#8a9a4c');
    multi(ctx, grass[1], '#b0ad62');
    nearList.forEach((l, i) => baoPaint(ctx, l, ['228,208,196', '174,149,138', '92,64,56'], '#43302a', [-1, 1, 2, 2, 2, 2, 2][i]));
    baoTufts(ctx, nearTips.filter(free(nearList)).filter((_, i) => i % 5 < 3), ['#96bd62', '#79a850', '#588a42'], q);
  },
};

// ---------- モウセンゴケ ----------
// ねもとから ほそながい えの はが わに なって ひろがり、先に まるい 小さな 皿が つく。皿の ふちと 上に 赤い 毛が はえ、1本ずつの 先に
// すきとおった ねばねばの しずく。毛は ふちの ものほど 長く、まんなかは みじかい。はと はの あいだは 白く あける（はえが つながると コケの かたまりに 見える）。
// 皿の まわりの 毛を 同じ 長さ・同じ 間かくで 出すと 太陽や ウイルス、まんなかに くらい まるを おくと まつげの ある 目に 見える
// → はには むきが ある: えは 先で ひろがって 皿へ なめらかに つづく。めんは みどりで、赤いのは 毛だけ。毛は えの ちかくが みじかく、先の ほうほど 長く、
//   みんな 先へ むかって なびく（実物も 先の ふちの 毛が いちばん 長い）。皿の 上にも しずくの ある みじかい 毛を ちらす。
// 花の くきは はの 毛が なく つるつる。先が くるりと まき、かたがわに だけ 花が ならぶ。花は 白（はなびら 5まい）で、はの 皿より 小さい
const hairShape = (p, w) => { // p = つけね → 先 の 点。先へ ほそく なる 1本の 毛
  const [a, b] = [[], []];
  p.forEach(([x, y], i) => {
    const [m, n] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]];
    const l = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1;
    const h = (w / 2) * (1 - (0.6 * i) / (p.length - 1));
    a.push([x - ((n[1] - m[1]) / l) * h, y + ((n[0] - m[0]) / l) * h]);
    b.push([x + ((n[1] - m[1]) / l) * h, y - ((n[0] - m[0]) / l) * h]);
  });
  return [...a, ...b.reverse()];
};

// しずくの つぶを まとめて 描く。[x, y, r, 毛の むき]。赤い 毛の 先を、すきとおった ねばねばの しずくが つつむ。
// 名前を かくして 見ると、まんまるの ピンクの 玉は「まちばりを さした はりさし」や ウイルスに 見えた → 毛の むきに すこし 長い しずくの 形に して、
// 白い 玉を おかずに 中を すきとおらせる: うすい ふち線・右下の ふちに そった うすい ばら色・左上の 小さな するどい 光 だけで ガラスの ような つゆに 見せる
// （ふとい こい ふちと 白い 中を かさねると まちばりの 頭に なった）。赤い 毛の 先は 中に すける
const DROP = [[-1.45, 0], [-0.45, -0.86], [0.64, -0.86], [1.12, 0], [0.64, 0.86], [-0.45, 0.86]];
function dew(ctx, list) {
  const b = list.map(([x, y, r, a = 0]) => [x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r, a]);
  ctx.beginPath();
  for (const [x, y, r, a] of b) trace(ctx, place(DROP, x, y, a, r), true);
  ctx.fillStyle = 'rgba(253,226,226,0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(184,84,106,0.68)';
  ctx.lineWidth = 0.3;
  ctx.stroke();
  // 右下の ふちに そった 三日月（つゆの 中で まがった 光）
  multi(ctx, b.map(([x, y, r]) => [[0.88, -0.1], [0.6, 0.62], [-0.1, 0.86], [0.4, 0.36]].map(([u, v]) => [x + u * r, y + v * r])), 'rgba(222,112,134,0.62)');
  multi(ctx, list.map(([x, y, r, a = 0]) => place([[-r * 1.2, -r * 0.24], [r * 0.4, 0], [-r * 1.2, r * 0.24]], x, y, a)), 'rgba(200,40,54,0.8)');
  dotsOf(ctx, b.map(([x, y, r]) => [x - r * 0.34, y - r * 0.42, r * 0.27]), '#ffffff');
}

// は 1まい: from = ねもと、(x, y) = 皿の まんなか、R = 皿の 半径、sag = えの そり。sq = 皿の つぶれ（ななめ上から 見た ぶん。小さいほど よこから 見た は）。
// gap = 毛を あける むき（詳細ページの 番号の 線が 毛を けさずに 皿の ふちへ とどく）、pin = かならず 毛を 1本 まっすぐ 出す むき（そこの しずくを 番号で さす）。
// 赤い 玉に 赤い 毛だと、はでは なく ウイルスや イソギンチャクに 見えた → はの めんは 黄みどり だけ（赤いのは 毛だけ）、えは はへ むかって だんだん ひろがって
// まんなかの 脈に つづく。よこの 脈は ごく うすく（はっきり 描くと ふつうの 木の はに 見えた。実物は 毛の 下が ほとんど すべすべ）。
// blush = ふちの うすい 赤み（日の あたった は。まんなかは みどりの まま）。毛は めんの うらから 立ち上がる: 紙の 上では 上へ ずれるので、手前の ふちの 毛は みじかく、おくの 毛は 長く 見える
function sundewLeaf(ctx, from, [x, y], R, sag, sq, tone, seed, { gap = null, pin = null, blush = 0 } = {}) {
  const q = seeded(seed);
  const dx = x - from[0];
  const dy = y - from[1];
  const l = Math.hypot(dx, dy);
  // 皿は えの さいごの むきに まっすぐ つづける
  const knee = [from[0] + dx * 0.62, from[1] + dy * 0.6 - Math.abs(sag) * 0.7];
  const dir = Math.atan2((y - knee[1]) / sq, x - knee[0]);
  const [ux, uy] = [Math.cos(dir), Math.sin(dir)];
  const wide = Math.hypot(uy, ux * sq); // えの はばの むきの つぶれ
  const neck = [x - ux * R * 1.12, y - uy * R * 1.12 * sq];
  const S = stalk(ctx, [from, [from[0] + dx * 0.3 + (dy / l) * sag * 0.2, from[1] + dy * 0.3 - Math.abs(sag) * 0.8], knee, neck], [2.6, 2, 2, 2.5, 3 + 3 * wide], ['#c6d878', '#8a9c48'], '#55642a', 0.4, 22);
  // えの ほそい 毛（しずくは ない）
  const fuzz = [];
  for (let i = 4; i < 18; i++) for (const e of [S.up, S.down]) if (q() < 0.5) { const [c, c2] = [S.c[i], S.c[i + 1]]; const p = e[i]; const [k, m] = [0.7 + q() * 0.8, (q() - 0.3) * 0.5]; fuzz.push([p, [p[0] + (p[0] - c[0]) * k + (c2[0] - c[0]) * m, p[1] + (p[1] - c[1]) * k + (c2[1] - c[1]) * m]]); }
  lines(ctx, fuzz, 'rgba(186,90,64,0.5)', 0.2);
  const put = ([a, r, lift = 0]) => [x + Math.cos(a) * r, y + Math.sin(a) * r * sq - lift];
  const back = dir + PI; // えの つく むき
  const turn = (a) => ((a - back + PI * 5) % TAU) - PI; // えから はかった むき（-PI〜PI。±PI = はの 先）
  const off = (a) => Math.abs(turn(a));
  // 皿の ふち: えの ほうへ くさびの ように ほそまって えに つづく（まるい 板を 棒に さした ように 見せない）
  const pad = Array.from({ length: 28 }, (_, i) => { const a = back + (i / 28) * TAU; return put([a, R * (1 + 0.4 * Math.exp(-((off(a) / 0.36) ** 2)) + 0.03 * Math.sin(a * 3 + seed) + (q() - 0.5) * 0.03)]); });
  const drops = [[], []];
  const [rimH, topH] = [[], []];
  const n = 22; // これより 多いと くっついて 赤い けばに 見える
  const rise = 0.5 * Math.sqrt(1 - sq * sq); // 立ち上がった ぶんが 上へ ずれる わりあい（ねた めんほど 大きい）
  const a0 = pin ?? q();
  for (let i = 0; i < n; i++) {
    const fix = pin !== null && !i;
    const a = a0 + (i / n) * TAU + (fix ? 0 : (q() - 0.5) * 0.14);
    if (off(a) < 0.5 || (gap !== null && Math.abs(((a - gap + PI * 5) % TAU) - PI) < 0.32)) continue;
    const far = off(a) / PI; // 1 = はの 先
    const len = (R * 0.44 + 2.8) * (0.42 + 0.74 * far) * (fix ? 1.05 : 0.7 + q() * 0.62);
    const bend = fix ? 0 : Math.sign(turn(a)) * (1 - far) * 0.34 + (q() - 0.5) * 0.18; // 先の ほうへ なびく
    const up = len * rise * (0.75 + q() * 0.5);
    const pts = [put([a, R * 0.9]), put([a + bend * 0.25, R * 0.97 + len * 0.42, up * 0.3]), put([a + bend, R + len * 0.92, up])];
    rimH.push(hairShape(pts, 1.1));
    drops[0].push([...pts[2], (1.12 + far * 0.32) * (0.78 + q() * 0.56), Math.atan2(pts[2][1] - pts[1][1], pts[2][0] - pts[1][0])]);
  }
  // 皿の 上の 毛: まんなかほど みじかく まっすぐ 立つ。しずくも ずっと 小さい（はの みどりを かくさない）
  for (const [k, m, h] of [[0.74, 9, 0.24], [0.44, 5, 0.1], [0.12, 1, 0]]) {
    for (let i = 0; i < m; i++) {
      const a = (i / m) * TAU + q() * 0.5 + k * 5;
      if (off(a) < 0.34) continue; // えから つづく まんなかの 脈は あける
      const r = R * (k + (q() - 0.5) * 0.12);
      const up = 1.5 + k * 1.1 + q() * 0.9;
      const pts = [put([a, r]), put([a + 0.05, r + R * h * 0.4, up * 0.55]), put([a + 0.1, r + R * h * (0.8 + q() * 0.4), up])];
      topH.push(hairShape(pts, 0.72));
      drops[1].push([...pts[2], (0.5 + k * 0.24) * (0.8 + q() * 0.45), Math.atan2(pts[2][1] - pts[1][1], pts[2][0] - pts[1][0])]);
    }
  }
  multi(ctx, rimH, '#b81f2c');
  // うすい はの あつみ（手前の ふちの うらがわ）。ないと まるい 玉に 見える
  shape(ctx, pad.map(([u, v]) => [u + 0.15, v + 0.75]), '#7d8c3c', '#55642a', 0.35);
  // 皿は あさく くぼむ: 左上の 内がわが こく、右下の 内がわが あかるい（右下を くらく すると 玉に ふくらんで、はりさしに 見える）。ぼかしを かさねず グラデーション 1つで（かるい）
  shape(ctx, pad, lgrad(ctx, x - R * 0.7, y - R * sq, x + R * 0.6, y + R * sq, tone), '#6d7a34', 0.36);
  within(ctx, pad, () => {
    if (blush) edgeShade(ctx, x - ux * R * 0.4, y - uy * R * 0.4 * sq, R * 1.4, R * 1.4 * sq, '196,62,40', blush, 0.46); // えの がわは そめない（つぎ目に 見える）
    // えから つづく 脈（はで ある ことが わかる ように まんなかは はっきり）。よこの 脈は うすく、先へ むかって まがる
    const V = (u, v) => [x + (ux * u - uy * v) * R, y + (uy * u + ux * v) * R * sq];
    const side = [];
    for (const [u, k] of [[-0.62, 0.62], [-0.24, 0.8], [0.16, 0.72]]) for (const sg of [-1, 1]) side.push(resample([V(u, 0), V(u + 0.2, sg * k * 0.5), V(u + 0.5, sg * k)], 7));
    const mid = [V(-1.5, 0), V(-0.7, 0.03), V(0.1, -0.05), V(0.82, 0.02)];
    lines(ctx, side.map((c) => c.map(([a, b]) => [a + 0.25, b + 0.35])), 'rgba(84,104,30,0.15)', 0.5);
    stroke(ctx, mid.map(([a, b]) => [a + 0.3, b + 0.45]), 'rgba(84,104,30,0.4)', 1);
    lines(ctx, side, 'rgba(242,248,196,0.36)', 0.4);
    stroke(ctx, mid, 'rgba(236,244,188,0.8)', 0.7);
    multi(ctx, topH.map((h) => h.map(([a, b]) => [a + 0.5, b + 0.8])), 'rgba(84,70,20,0.26)');
  });
  // えと 皿の つぎ目の ふち線を えの 色で とかす（線が のこると、玉を 棒に さした ように 見える）
  const h = 1.1 + 1.2 * wide;
  const join = (d, k) => { const m = Math.hypot(uy, ux) || 1; return [x - ux * R * d - (uy / m) * h * k, y - uy * R * d * sq + (ux / m) * h * k]; };
  shape(ctx, [join(1.8, -0.5), join(1.45, -0.85), join(1.15, -1), join(0.7, -0.7), join(0.5, 0), join(0.7, 0.7), join(1.15, 1), join(1.45, 0.85), join(1.8, 0.5)], lgrad(ctx, ...join(1.76, 0), ...join(0.56, 0), ['rgba(176,194,98,0)', 'rgba(184,204,102,1)', 'rgba(190,210,108,0.8)', 'rgba(196,214,114,0)']));
  stroke(ctx, [join(1.7, 0), join(1.1, 0), join(0.6, 0)], 'rgba(236,244,188,0.5)', 0.45);
  multi(ctx, topH, '#c42a34');
  dew(ctx, [...drops[1], ...drops[0]]);
}

// 花 1つ（白い 花びら 5まい・みどりの がく・きいろい おしべ）。sq・tilt = よこを むく ぐあい
function sundewFlower(ctx, x, y, r, sq, tilt, seed) {
  const q = seeded(seed);
  const P = (list) => tiltPts(list, x, y, sq, tilt);
  const rot = q() * TAU;
  for (let i = 0; i < 5; i++) shape(ctx, P(place([[0, -r * 0.14], [r * 0.5, -r * 0.2], [r * 0.82, 0, 1], [r * 0.5, r * 0.2], [0, r * 0.14]], x, y, rot + ((i + 0.5) / 5) * TAU)), '#8fae52', '#4c6a2a', 0.3);
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * TAU + (q() - 0.5) * 0.16;
    const l = r * (0.95 + q() * 0.12);
    const pet = P(place(petalPts(l, r * (0.74 + q() * 0.1), { pos: 0.64, base: 0.24 }), x, y, a));
    shape(ctx, pet, rgrad(ctx, x, y, r * 1.05, ['#dfe8c4', '#f8faf2', '#ffffff', '#f0f3f0']), '#8f9d8a', 0.3);
    const v = [-0.34, 0, 0.34].map((d) => P(place([[l * 0.2, 0], [l * 0.55, r * d * 0.42], [l * 0.84, r * d * 0.6]], x, y, a)));
    lines(ctx, v, 'rgba(150,166,146,0.34)', 0.22);
  }
  shape(ctx, P(ell(x, y, r * 0.17, r * 0.17, 10)), '#a9c468', '#5e7c34', 0.25);
  dotsOf(ctx, Array.from({ length: 5 }, (_, i) => { const [p] = P(place([[r * 0.32, 0]], x, y, rot + ((i + 0.5) / 5) * TAU)); return [p[0], p[1], r * 0.09]; }), '#e2a81e');
}

// つぼみ 1つ: c = くきの まんなか、u = 同じ 所の ふち（つぼみの つく がわ）
function sundewBud(ctx, c, u, r) {
  const [vx, vy] = [u[0] - c[0], u[1] - c[1]];
  const m = Math.hypot(vx, vy) || 1;
  const a = Math.atan2(vy, vx);
  const [bx, by] = [c[0] + (vx / m) * 0.6, c[1] + (vy / m) * 0.6];
  shape(ctx, place([[0, -r * 0.2], [r * 0.4, -r * 0.44], [r * 1.05, -r * 0.36], [r * 1.5, 0], [r * 1.05, r * 0.36], [r * 0.4, r * 0.44], [0, r * 0.2]], bx, by, a), lgrad(ctx, bx - r * 0.5, by - r * 0.5, bx + r, by + r, ['#c6d680', '#93ae50', '#6c8a3c']), '#4c6a2a', 0.35);
  shape(ctx, place([[r * 1.02, -r * 0.26], [r * 1.5, 0], [r * 1.02, r * 0.26]], bx, by, a), '#fbfcf6', '#8c9a86', 0.25);
}

// 黄みどり（赤は 毛だけ）。日の あたる かわった 1まいは すこし 黄いろい
const sundewTone = [['#98b44c', '#aec75e', '#c0d672', '#d8e892'], ['#87a744', '#9dbb52', '#b0ca66', '#cce088'], ['#a6ba54', '#bccc66', '#cddb7a', '#e2ec9a']];

// わかい は: まだ ふたつに たたまれて いて、毛と しずくを 内がわに だいて いる
function sundewYoung(ctx, from, [x, y], r, a) {
  stalk(ctx, [from, [from[0] + (x - from[0]) * 0.2, from[1] + (y - from[1]) * 0.6], [x - Math.cos(a) * r, y - Math.sin(a) * r]], [2.1, 1.7, 2.1], ['#c6d878', '#8a9c48'], '#55642a', 0.4, 12);
  const P = (l) => place(l, x, y, a, r);
  const hairs = [-0.7, -0.35, 0, 0.35, 0.7].map((u, i) => P([[u, -0.2], [u * 1.15 + 0.1, -0.75], [u * 1.2 + 0.2, -1.05 - (i % 2) * 0.22]]));
  shape(ctx, P([[-1, 0], [-0.6, -0.5], [0.1, -0.62], [0.8, -0.44], [1.15, 0], [0.7, 0.1], [-0.5, 0.1]]), '#b9503c', '#7a2a22', 0.35);
  multi(ctx, hairs.map((h) => hairShape(h, 0.8)), '#b81f2c');
  dew(ctx, hairs.map((h) => [...h[2], 1.05, a - PI / 2]));
  shape(ctx, P([[-1.05, 0.05], [-0.6, -0.2], [0.1, -0.3], [0.8, -0.24], [1.15, 0], [0.8, 0.46], [0.1, 0.66], [-0.6, 0.46]]), lgrad(ctx, x, y - r * 0.5, x + r * 0.3, y + r * 0.7, ['#d6e486', '#b4ca62', '#8ea84a']), '#55642a', 0.4);
}

const sundew = {
  group: 'droseraceae', level: 2, similar: ['venusFlytrap', 'pitcherPlant'],
  box: [-90, -82, 90, 84],
  draw(ctx) {
    const O = [0, 30];
    // 株 ぜんたいを ななめ上から 見る: はは 手前も よこも 同じ くらい つぶして 地面に ねかせ（まんまるに 正面を むけると、はだけ 紙に はった ように 見えた）、おくの 2まいだけ 立ち上がる。
    // 大きさ・えの 長さ・むきは ばらばらに（同じ 大きさを 同じ 間かくで ならべると かんらん車に 見える）。sq の 小さい ものは よこから 見た は
    const leaves = [
      [-1, -1, [-32, -19], 11.4, 5, 0.8, 1, 201], [1, -1, [36, -14], 10.4, 5, 0.46, 0, 202, { blush: 0.4 }],
      [-1, 0, [-70, 1], 13.2, 8, 0.7, 0, 203, { blush: 0.42 }], [1, 0, [67, 8], 12.4, 7, 0.68, 2, 204, { pin: 0, blush: 0.32 }],
      [-1, 1, [-51, 44], 14.4, 4, 0.72, 2, 205, { gap: PI }], [1, 1, [69, 41], 11, 5, 0.42, 1, 206],
      [-1, 2, [-15, 65], 12.6, 2, 0.78, 0, 207, { blush: 0.38 }], [1, 2, [33, 62], 14.4, 2, 0.74, 1, 208],
    ];
    const leaf = ([dx, dy, at, R, sag, sq, tone, seed, o]) => sundewLeaf(ctx, [O[0] + dx, O[1] + dy], at, R, sag, sq, sundewTone[tone], seed, o);
    // 地面の かげ: 株の 下と、ねて いる はの すぐ 下に ごく うすく（こい 1まいの かげに すると、かげ絵で はの あいだの すきまが うまる）
    glow(ctx, 2, 39, 74, 36, '70,58,44', 0.075);
    for (const [, , [x, y], R, , sq] of leaves.slice(2)) {
      glow(ctx, x + 2, y + R * sq * 0.5 + 4, R * 1.5, R * sq * 1.1, '70,58,44', 0.2);
      stroke(ctx, [[O[0], O[1] + 4], [O[0] + (x - O[0]) * 0.5, O[1] + (y - O[1]) * 0.5 + 2.4], [x - (x - O[0]) * 0.16, y - (y - O[1]) * 0.16 + 4]], 'rgba(70,58,44,0.05)', 2.6);
    }
    leaves.slice(0, 2).forEach(leaf);
    // 花の くき（はの まんなかから 1本。つるつる）
    const flowers = [[-9, -40, 7.4, 0.86, -0.5, 211], [-6, -59, 7.6, 0.96, 0.2, 212], [7, -73, 7, 0.7, 0.3, 213]];
    const axis = [[1, 31], [-2, 6], [0, -20], [1, -42], [6, -58], [15, -67], [25, -66], [29.6, -58], [27, -51]];
    const S = stalk(ctx, axis, [2.6, 2.3, 2.1, 2, 1.8, 1.6, 1.4, 1.2, 0.9], ['#c6d878', '#8a9c48'], '#55642a', 0.4, 48);
    const near = (p) => S.c.reduce((m, c) => (Math.hypot(c[0] - p[0], c[1] - p[1] - 3) < Math.hypot(m[0] - p[0], m[1] - p[1] - 3) ? c : m));
    for (const [x, y] of flowers) { const a = near([x, y]); stalk(ctx, [a, [(a[0] + x) / 2, (a[1] + y) / 2 + 0.8], [x, y]], [1.4, 1.2, 1.5], ['#c6d878', '#8a9c48'], '#55642a', 0.35, 6); }
    // つぼみ（まいた 先へ むかって 小さく なる。花と 同じ 外がわに だけ つく）
    [[37, 4.6], [40.4, 4], [43.2, 3.4], [45.6, 2.8], [47, 2.2]].forEach(([i, r]) => sundewBud(ctx, S.c[Math.floor(i)], S.up[Math.floor(i)], r));
    for (const [x, y, r, sq, tilt, seed] of flowers) sundewFlower(ctx, x, y, r, sq, tilt, seed);
    sundewYoung(ctx, [O[0] + 1, O[1]], [12.5, 6], 4.6, -0.75);
    leaves.slice(2).forEach(leaf); // よこと 手前の は
    sundewBase(ctx, [O[0], O[1] + 1.6], 1);
  },
};

// 2まいめ: は 1まいを とても 大きく。とまった 小さな ハエ 1ぴきへ、ちかくの 毛が ゆっくり まがって のびる ところ。
// とおい がわの 毛は まだ まっすぐ（ぜんぶ まがると、くしゃくしゃの 毛の 玉に 見える）。まがる 毛は ふちから はじまり、しずくは ハエの はね・はら・よこに 1つずつ はなして つける
// 名前を かくして 見ると、まるい 皿に まっすぐな 毛を ぐるりと 立てた 絵は はりさし・ぼうつき あめ・花に 見えた → えは 先で ひろがって すじに なり、はの 中へ つづく。
// ふちの 毛は えの ちかくが みじかく、先の ほうほど 長く、みんな 上へ なびく。しずくは まるい 玉では なく、たれた すきとおる しずく
// （1か所に あつめると ハエも しずくも 見えない 赤い かたまりに なる）。頭・むね・かたほうの はねは かならず あける。ハエは おちついた すがたで、まんなかから ずらして おく（まんなかの くらい まる＋毛は 目に 見える）
const FLY = [8, -13, -2.3]; // ハエの 場所と 頭の むき
function sundewFly(ctx) {
  const [x, y, ang] = FLY;
  const P = (pts) => place(pts, x, y, ang, 1.5);
  const wing = (sg) => P(place([[0, -0.6], [3, -2.3], [7.2, -3.2], [10.6, -2.2], [11.2, 0], [8.6, 1.7], [4, 1.4], [0, 0.6]], 1.2, sg * 1.5, PI - sg * 0.42, 1, sg));
  const legs = [];
  for (const sg of [-1, 1]) for (const l of [[[3.2, 2], [5.4, 3.8], [7, 3.9]], [[1.8, 2.4], [2.2, 4.8], [3.6, 6.2]], [[0.4, 2.1], [-1.6, 4.6], [-2.4, 6.6]]]) legs.push(P(l.map(([u, v]) => [u, v * sg])));
  glow(ctx, x + 1.6, y + 2.6, 12, 10, '90,50,20', 0.34);
  lines(ctx, legs, '#2a2622', 0.8);
  const body = P([[0.8, -2.2], [-2.4, -2.8], [-5.6, -2], [-7.2, 0], [-5.6, 2], [-2.4, 2.8], [0.8, 2.2]]);
  shape(ctx, body, rgrad(ctx, x - 1, y - 2, 13, ['#7a756a', '#4a463e', '#242018']), '#14110d', 0.45);
  within(ctx, body, () => { for (const u of [-1.4, -3.3, -5]) stroke(ctx, P([[u, -3], [u - 0.7, 0], [u, 3]]), 'rgba(16,12,8,0.6)', 0.7); });
  shape(ctx, P([[4.4, 0], [3.8, -1.9], [1.8, -2.6], [-0.4, -2.2], [-1, 0], [-0.4, 2.2], [1.8, 2.6], [3.8, 1.9]]), rgrad(ctx, x + 0.4, y - 3, 7, ['#8a857a', '#55504a', '#2a2620']), '#14110d', 0.45);
  shape(ctx, P([[6.8, 0], [6.5, -1.8], [5.2, -2.5], [4.1, -1.5], [3.9, 0], [4.1, 1.5], [5.2, 2.5], [6.5, 1.8]]), '#3a352e', '#14110d', 0.45);
  for (const sg of [-1, 1]) shape(ctx, P(ell(5.5, sg * 1.7, 1.1, 1, 10)), '#8c3426', '#4a140e', 0.3);
  for (const sg of [-1, 1]) {
    const w = wing(sg);
    shape(ctx, w, 'rgba(226,232,236,0.62)', '#6c6a62', 0.45);
    within(ctx, w, () => { for (const v of [-1.3, -0.1, 0.9]) stroke(ctx, P(place([[0.5, v * 0.2], [5, v], [11, v * 1.5]], 1.2, sg * 1.5, PI - sg * 0.42, 1, sg)), 'rgba(90,88,80,0.7)', 0.3); });
  }
}

// さらに 名前を かくして 見ると、は 1まいだけの 絵は ヘアブラシ・まつげの ある 目・ラケットにも 見えた →
// (1) おなじ ねもとから 出る ちいさな は（まだ 虫を とって いない。毛は まっすぐ）と 花の くきを うしろに 描き、「くさの は 1まい」だと 先に わからせる。
// (2) 毛は ふちの 1れつに しない: ふちから まんなかへ だんだん みじかく、はの めん ぜんたいに はやす（実物も そう）。
// (3) はは よこに すこし ひろい だ円で、ふちを くらく しない（右下へ くらく すると 玉に、まんまるだと ラケットに 見える）。ふちの うらがわを ほそく 見せて うすい はに する
function sundewBehind(ctx) {
  // 地面の かげ（1まいめと 同じ。ないと ねもとが 宙に 浮いて 見える）
  soilShadow(ctx, -44, 14, 75.4, 2.2);
  glow(ctx, -51, 71, 25, 7, '70,58,44', 0.16);
  glow(ctx, 66, 63, 28, 9, '70,58,44', 0.16);
  // 花の くき（1まいめと 同じ 作り。先は 左へ まき、花は 外がわに だけ つく）
  const axis = [[-16, 71], [4, 60], [27, 39], [43, 12], [52, -20], [55, -46], [53, -64], [45, -72], [37, -69], [36, -62]];
  const S = stalk(ctx, axis, [3.4, 3, 2.8, 2.7, 2.5, 2.3, 2, 1.7, 1.3], ['#c6d878', '#8a9c48'], '#55642a', 0.45, 48);
  const flowers = [[70, -24, 10.4, 0.88, 0.5, 212], [69, -48, 10, 0.95, -0.3, 211]];
  for (const [x, y] of flowers) {
    const a = S.c.reduce((m, c) => (Math.hypot(c[0] - x, c[1] - y - 6) < Math.hypot(m[0] - x, m[1] - y - 6) ? c : m));
    stalk(ctx, [a, [(a[0] + x) / 2, (a[1] + y) / 2 + 1.4], [x, y]], [2, 1.7, 2], ['#c6d878', '#8a9c48'], '#55642a', 0.4, 6);
  }
  [[36.6, 5.4], [39.8, 4.8], [42.4, 4], [44.8, 3.3], [46.8, 2.6]].forEach(([i, r]) => sundewBud(ctx, S.c[Math.floor(i)], S.down[Math.floor(i)], r));
  for (const f of flowers) sundewFlower(ctx, ...f);
  // ちいさな は（1まいめの はを そのまま 大きく）
  ctx.save();
  ctx.translate(-16, 71);
  ctx.scale(1.45, 1.45);
  sundewLeaf(ctx, [0, 0], [-25, -8.5], 8.6, 4, 0.7, sundewTone[1], 205);
  sundewLeaf(ctx, [0, 0], [54, -17.5], 11.6, 6, 0.86, sundewTone[0], 204);
  ctx.restore();
}

// はの つけねを つつむ うすい ちゃいろの まく（えが 1点に ささった 棒に 見えない ように）
function sundewBase(ctx, [x, y], k) {
  for (const [a, l] of [[-2.7, 6], [-0.5, 6.4], [-1.9, 7], [-1.1, 6.6], [2.6, 5], [0.5, 5]]) shape(ctx, place([[0, -1.6], [l * 0.5, -1.7], [l, 0, 1], [l * 0.5, 1.7], [0, 1.6]], x, y, a, k), lgrad(ctx, x - 5 * k, y - 5.6 * k, x + 5 * k, y + 3.4 * k, ['#c9b878', '#a4804a', '#7e5530']), '#5a3c22', 0.3);
}

function sundewCatch(ctx) {
  sundewBehind(ctx);
  const q = seeded(221);
  const [cx, cy, R, sq] = [0, -8, 39, 0.89];
  const put = (a, r, lift = 0) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * sq - lift];
  // え
  const S = stalk(ctx, [[-17, 72], [-14, 58], [-10, 46], [-6, 37], [-3.6, 30], [-2.6, 20]], [5.6, 5, 5, 6, 10.5, 18], ['#c6d878', '#8a9c48'], '#55642a', 0.55, 26);
  roundStem(ctx, S, 'rgba(246,250,206,0.24)', 'rgba(96,40,20,0.14)');
  sundewBase(ctx, [-16.4, 72], 1.25);
  const fuzz = [];
  for (let i = 3; i < 16; i++) for (const e of [S.up, S.down]) { if (q() < 0.45) continue; const [c, p] = [S.c[i], e[i]]; const k = 0.8 + q() * 0.9; fuzz.push([p, [p[0] + (p[0] - c[0]) * k, p[1] + (p[1] - c[1]) * k - 1 + q() * 2]]); }
  lines(ctx, fuzz, 'rgba(190,84,70,0.55)', 0.28);
  const pad = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU; return put(a, R * (1 + 0.026 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5) + 0.05 * Math.abs(Math.cos(a)) + 0.13 * Math.exp(-(((a - 1.65) / 0.26) ** 2)))); });
  // 毛 1本（つけねが ふとく、先へ ほそい）と しずく
  const one = (p, w, r, foot = false) => { // foot = つけねが 皿の 上に 見える 毛（切り口を 見せず、皿の 色で まるく ひろがらせる）
    const c = resample(p, 9);
    const [a, b] = [c[8], c[6]];
    const h = hairShape(c, w);
    shape(ctx, h, lgrad(ctx, c[0][0], c[0][1], a[0], a[1], ['#cf6a4a', '#c8303a', '#a81426']), '#74101c', 0.28);
    if (foot) shape(ctx, ell(c[0][0], c[0][1] + w * 0.1, w * 0.72, w * 0.5, 8), '#cf6a4a');
    stroke(ctx, c.slice(1, 8).map(([x, y]) => [x - w * 0.14, y - w * 0.14]), 'rgba(255,190,176,0.55)', w * 0.2);
    const t = Math.atan2(a[1] - b[1], a[0] - b[0]);
    const [bx, by] = [a[0] + Math.cos(t) * r * 0.4, a[1] + Math.sin(t) * r * 0.4];
    // しずくは 1まいめと 同じ 見せ方（毛の むきに 長く、ふちだけ ばら色で 中は すきとおり、赤い 毛の 先が すける）
    const drop = place(DROP, bx, by, t, r);
    shape(ctx, drop, rgrad(ctx, bx - r * 0.2, by - r * 0.26, r * 1.6, ['rgba(255,252,250,0.9)', 'rgba(254,236,232,0.84)', 'rgba(244,190,190,0.86)', 'rgba(206,96,112,0.92)'], bx, by), '#ad4a5e', 0.26);
    shape(ctx, place([[-r * 1.25, -r * 0.24], [-r * 0.3, -r * 0.4], [r * 0.3, 0], [-r * 0.3, r * 0.4], [-r * 1.25, r * 0.24]], a[0], a[1], t), 'rgba(188,30,46,0.82)');
    shape(ctx, ell(bx + r * 0.3, by + r * 0.5, r * 0.4, r * 0.17, 10, -0.6), 'rgba(255,250,248,0.75)');
    shape(ctx, ell(bx - r * 0.34, by - r * 0.44, r * 0.34, r * 0.2, 10, -0.7), '#ffffff');
  };
  // ふちの 毛は 皿の めんから 立ち上がりながら ハエの ほうへ たおれる。th = たおれる 角度（0 = まっすぐ 外、90度 = 立つ、それより 大きいと 内がわへ）。
  // 立った ぶんは 紙の 上では 上へ ずれる。とおい 毛 = 0、よこの 毛 = とちゅうまで、ちかい 毛 = ハエに とどく
  const [fx, fy] = FLY;
  const arc = (a, len, th, sweep = 0) => {
    const out = [];
    let [r, h] = [R * 0.97, 0];
    for (let i = 0; i <= 8; i++) {
      out.push(put(a + sweep * (i / 8) ** 1.6, r, h * 0.62));
      const b = th * Math.min(1, (i + 0.5) / 5);
      r += (Math.cos(b) * len) / 8;
      h += (Math.sin(b) * len) / 8;
    }
    return out;
  };
  const at = (u, v) => place([[u, v]], fx, fy, FLY[2], 1.5)[0]; // ハエの からだの 上の 場所
  // ちかい 毛 [ふちの むき, とどく 所]: はね 2・はら 2・よこ 2
  const reach = [[-0.74, at(3, 9.6)], [-0.42, at(-2.6, 6)], [-0.12, at(-9.6, 6)], [0.18, at(-6.8, 0.4)], [0.48, at(-12.6, 0.8)], [0.78, at(-12, -8)], [1.1, at(-14.6, -17)]];
  const n = 38;
  const late = [];
  for (let i = 0; i < n; i++) {
    const a = -PI + ((i + 0.5) / n) * TAU + (q() - 0.5) * 0.07;
    if (Math.abs(a - 1.68) < 0.42 || (a > -0.86 && a < 1.22)) continue; // えの ところ・ちかい 毛の ところ
    const near = Math.max(0, 1 - Math.abs(Math.abs(a) - 0.95) / 0.85); // ハエに ちかい ほど 1
    // up = えから はかった むき（0 = えの がわ、1 = はの 先）。先の 毛ほど 長く、よこの 毛は 上へ なびく
    const up = Math.abs(((a - 1.65 + PI * 5) % TAU) - PI) / PI;
    const len = (11 + 20 * up) * (0.8 + q() * 0.38);
    const sweep = (Math.cos(a) < 0 ? 1 : -1) * (0.08 + 0.2 * (1 - up)) + (q() - 0.5) * 0.06;
    const h = [arc(a, len, near * (a > 0 ? 0.5 : 1.75) + (q() - 0.5) * 0.24, sweep), 2.3, 1.55 + q() * 0.75];
    if (near > 0.45) late.push([...h, true]); else one(...h);
  }
  for (const [a, end] of reach) {
    // ふちから 立ち上がり、弓なりに ハエへ たおれる
    const b = put(a, R * 0.95);
    const c1 = [b[0] + Math.cos(a) * 5, b[1] + Math.sin(a) * 2 - 9];
    const c2 = [end[0] + (b[0] - end[0]) * 0.42, end[1] + (b[1] - end[1]) * 0.42 - 9];
    const p = Array.from({ length: 9 }, (_, i) => { const [t, m] = [i / 8, 1 - i / 8]; return [0, 1].map((k) => m ** 3 * b[k] + 3 * m * m * t * c1[k] + 3 * m * t * t * c2[k] + t ** 3 * end[k]); });
    late.push([p, 2.1, 2.2 + q() * 0.5, true]);
  }
  shape(ctx, pad.map(([x, y]) => [x + 0.8, y + 1.9]), '#7f8c3c', '#55642a', 0.5); // ふちの うらがわ（うすい はの あつみ）
  shape(ctx, pad, lgrad(ctx, cx - R * 0.8, cy - R, cx + R * 0.5, cy + R, ['#a9c05a', '#b6cb66', '#c4d874', '#d8e68e']), '#75803a', 0.45);
  within(ctx, pad, () => {
    // あさく くぼむ: 左上の ふちの 内がわは かげ、右下の ふちの 内がわは あかるい（玉の ぎゃく）。めんは 黄みどりで、赤みは 毛の つけねに ごく うすく（1まいめと 同じ はに 見える ように）
    glow(ctx, cx - R * 0.6, cy - R * 0.6, R * 0.9, R * 0.6, '86,100,30', 0.3);
    glow(ctx, cx + R * 0.62, cy + R * 0.3, R * 0.6, R * 0.6, '255,250,206', 0.55);
    for (const [u, v, r] of [[0.5, -0.66, 0.4], [-0.72, 0.16, 0.36], [0.1, 0.5, 0.3]]) glow(ctx, cx + R * u, cy + R * v, R * r, R * r * 0.8, '206,120,60', 0.14);
    // えから つづく すじ（まんなかが ふとく、左右へ 分かれて ひろがる）。すじが ないと 皿や うつわに 見える
    const vein = (d) => [[-3, cy + R * 1.1], [cx - 2.4 + d * 9, cy + R * 0.62], [cx + d * 27, cy + R * (0.1 + Math.abs(d) * 0.1)], [cx + d * 36, cy - R * (0.66 - Math.abs(d) * 0.44)]];
    for (const d of [-0.95, -0.5, 0, 0.5, 0.95]) {
      stroke(ctx, vein(d).map(([a, b]) => [a + 0.7, b + 0.7]), `rgba(84,104,30,${d ? 0.16 : 0.34})`, d ? 1.1 : 1.7);
      stroke(ctx, vein(d), `rgba(240,244,184,${d ? 0.34 : 0.7})`, d ? 0.8 : 1.4); // よこの すじは 1まいめと 同じく うすく
    }
  });
  // えと はの つぎ目の ふち線を とかす
  shape(ctx, [[-8.8, 39.6], [-8.4, 34.4], [-10.6, 28], [-13, 20], [-3, 6], [8, 20], [4.4, 28], [-0.4, 34.4], [-4.4, 39.6]], lgrad(ctx, -6, 40, -2, 9, ['rgba(172,190,94,0)', 'rgba(180,200,100,1)', 'rgba(190,210,108,0.9)', 'rgba(196,214,114,0)']));
  // 皿の 上の みじかい 毛（ハエの ところは あける。ちかくの ものは ハエの ほうへ たおれる）
  const short = [];
  for (const [k, m] of [[0.92, 25], [0.76, 21], [0.57, 15], [0.37, 10], [0.14, 4]]) {
    for (let i = 0; i < m; i++) {
      const a = (i / m) * TAU + q() * 0.3 + k * 4;
      const p = put(a, R * (k + (q() - 0.5) * 0.08));
      const d = Math.hypot(p[0] - fx, p[1] - fy);
      const w = at(-7, -4);
      if (d < 17 || Math.hypot(p[0] - w[0], p[1] - w[1]) < 13 || (p[0] > fx + 6 && Math.abs(Math.sin(a)) < 0.86)) continue; // ハエの まわりと、まがる 毛の 下は あける
      const lean = d < 28 ? 0.6 : 0;
      const l = 2.4 + k * k * 9; // ふちに ちかい ほど 長い
      const e = [p[0] + Math.cos(a) * l * 0.7 * (1 - lean) + ((fx - p[0]) / d) * l * lean, p[1] + Math.sin(a) * l * 0.3 * (1 - lean) + ((fy - p[1]) / d) * l * 0.4 * lean - 5.2 - q() * 1.6];
      short.push([[p, [p[0] + (e[0] - p[0]) * 0.32, p[1] + (e[1] - p[1]) * 0.56], e], 1.5, 1.45 + q() * 0.5, true]);
    }
  }
  short.sort((a, b) => a[0][0][1] - b[0][0][1]);
  within(ctx, pad, () => { for (const [p] of short) stroke(ctx, [[p[0][0] + 0.8, p[0][1] + 0.8], [p[2][0] + 1.8, p[2][1] + 4]], 'rgba(116,50,24,0.26)', 1.4); });
  for (const h of short) one(...h);
  sundewFly(ctx);
  // まがった 毛の かげ（皿と ハエの 上に うかんで いる）
  within(ctx, pad, () => { for (const [p] of late) stroke(ctx, p.map(([a, b], i) => [a + 0.6 + (i / p.length) * 2, b + 0.8 + (i / p.length) * 4]), 'rgba(90,36,16,0.26)', 1.6); });
  for (const h of late) one(...h);
}

export const SPECIES = { sweetCherry, blueberry, cacao, baobab, sundew };

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。null = 2まいめの 絵だけで 見える しるし）
export const MARK_POINTS = {
  sweetCherry: [[-77.5, 37], [78.4, 13], [98.6, -66.4]],
  blueberry: [[-69.2, 2.6], [75.4, -74], [59, 36], [88.8, -39]],
  cacao: [[-60.4, 6.8], [47.3, -3.6], [24.4, 30], null],
  baobab: [[-13, 48], [-53.4, -46.6], [12, 16]],
  sundew: [[89.6, 6], [-65, 45], [-14, -60]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
cacao.alt = {
  box: [-78, -80, 78, 80],
  draw: cacaoCut,
  marks: [[3, 56.6, 3]],
};
sundew.alt = {
  box: [-79, -79, 93, 78],
  draw: sundewCatch,
  marks: [[0, -60.4, -8.9]],
};
