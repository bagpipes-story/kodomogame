// catalog/plant12.js — しょくぶつの ずかん画: くだもの（き の リンゴ・ミカン・モモと、はたけの ブドウ。v0.43.0 で 足した 4種）。部品は plant.js。
// 作り方は plant8.js の カキ（実の ついた えだ 1本）と 同じ。なまえあての かんたんで カキ・トマトと いっしょに まるい かげで 出るので、
// 色だけで なく りんかくでも 分かれる ように する:
//   リンゴ ＝ 上の ふかい くぼみと 立った え・かたの はった 形・ぎざぎざの だえんの は
//   ミカン ＝ ひらたい 実と、手前に はんぶん かわを むいて ふさを 見せた 実（はずした ふさ 2つも）
//   モモ ＝ 先の すこし とがった 大きな 実と、ほそながい かまの 形の は
//   ブドウ ＝ まるい つぶの ながい ふさと、きれこみの ある 大きな は・まきひげ
// 写真は 見くらべられなかったので（サイトに つながらないか ことわられた。なおしの ときも 毎回 同じ）、4種とも 文の 資料（実の たて・よこの 比、はの 長さと はば、ふさの 数、
// 花びらの 形・1ふしの 花の 数・おしべの 先の 色・モモの 花の えは 1ミリ くらいで がくの 先は まるい）だけで 決めた。リンゴの 標準和名は セイヨウリンゴ、モモの 属は サクラ属と する 資料に あわせた（ウメと 同じ）。

import { PI, shape, stroke, disc, within, rgrad, lgrad, seeded, ell, resample, trace } from '../draw.js';
import { TAU, place, stalk } from './plant.js';

// ---------- 4種で 使う 部品 ----------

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

// ---------- リンゴ ----------
// み: よこ 1.1 × たて 1（かたが はり、下が すこし ほそい）。上に ふかい くぼみ、そこから ほそい え。
// かわは 赤い 地に こい 赤の ほそい しまが たてに 走り、白っぽい 小さな 点。くぼみの まわりは きみどりが のこる。
// へたの 星（トマト）や 4まいの へた（カキ）は ない。は: だ円（1.6 ばい くらい）で ふちに こまかい ぎざぎざ

const APPLE = [
  [0.03, -0.735], [-0.16, -0.8], [-0.4, -0.9], [-0.68, -0.82], [-0.91, -0.54], [-1, -0.14], [-0.95, 0.24], [-0.79, 0.57], [-0.54, 0.81],
  [-0.27, 0.89], [-0.02, 0.85], [0.24, 0.885], [0.52, 0.8], [0.79, 0.55], [0.96, 0.2], [1.01, -0.16], [0.93, -0.54], [0.7, -0.81], [0.44, -0.885], [0.2, -0.8],
];

// み 1つ。roll = かたむき、side = true なら まよこから 見る（くぼみは りんかくの へこみに だけ 出て、えは 手前の かたの むこうから 出る）。返す: えの つけね
// まよこの みに おしりの かれた がくも 描くと、上の くぼみと 下の がくが いちどに 見えて しまう（1つの 向きからは ありえない）ので 描かない
function appleFruit(ctx, x, y, R, roll, seed, side = false, pale = 0.42) {
  const q = seeded(seed);
  const jag = APPLE.map(([a, b]) => [a * (1 + (q() - 0.5) * 0.02), b * (1 + (q() - 0.5) * 0.015)]);
  const body = place(jag, x, y, roll, R);
  const B = ball(x, y, R * 0.99, R * (side ? 1.04 : 0.88), side ? { pitch: 0.04, roll, dent: R * 0.34, taper: 0.07 } : { pitch: 0.4, roll, dent: R * 0.2, taper: 0.07 });
  const lx = x - R * 0.36;
  const ly = y - R * 0.38;
  shape(ctx, body, rgrad(ctx, lx, ly, R * 1.52, ['#ee5a44', '#dc3430', '#c8222a', '#a81826', '#7c1020'], x + R * 0.05, y + R * 0.08), '#5e0c18', 0.55);
  within(ctx, body, () => {
    // きいろい 地が すける ところ（くぼみの まわり・日の あたらない 右下）
    const pole = B(PI / 2, 0);
    glow(ctx, B(-0.5, 0.95)[0], B(-0.5, 0.95)[1], R * 0.46, R * 0.56, '240,176,74', pale);
    glow(ctx, pole[0], pole[1] + R * 0.02, R * (side ? 0.5 : 0.72), R * (side ? 0.26 : 0.36), '226,196,84', side ? 0.8 : 0.95);
    // しま（えの ほうから おしりへ。長さ・はば・こさを ふぞろいに）
    const sets = [[], [], [], []];
    for (let i = 0; i < 150; i++) {
      const lon = -1.75 + (i / 149) * 3.5 + (q() - 0.5) * 0.05;
      const a = 1.36 - q() ** 1.6 * 1.7;
      const b = Math.max(-1.42, a - 0.3 - q() * 1.3);
      const seg = [];
      for (let k = 0; k <= 5; k++) {
        const p = B(a + ((b - a) * k) / 5, lon + Math.sin(k * 1.3 + i) * 0.012);
        if (p[2] > 0) seg.push(p);
      }
      if (seg.length > 2) sets[i % 4].push(seg);
    }
    lines(ctx, sets[0], 'rgba(112,8,26,0.34)', 0.95, 'butt');
    lines(ctx, sets[1], 'rgba(132,12,28,0.42)', 0.5, 'butt');
    lines(ctx, sets[2], 'rgba(250,150,86,0.3)', 0.55, 'butt');
    lines(ctx, sets[3], 'rgba(150,14,30,0.3)', 1.5, 'butt');
    // 小さな 白っぽい 点（おしりに ちかいほど おおい）
    // 小さい ほうの みは、点が 目だつと イチゴの つぶつぶに 見えるので、すくなく・小さく・うすく する
    const dots = [];
    for (let i = 0; i < (side ? 70 : 120); i++) {
      const p = B(-1.35 + q() ** 1.35 * 2.3, (q() - 0.5) * 2.7);
      if (p[2] > 0.12) dots.push([p[0], p[1], (0.22 + q() * 0.26) * (0.6 + 0.4 * p[2]) * (side ? 0.75 : 1)]);
    }
    dotsOf(ctx, dots, `rgba(255,226,176,${side ? 0.6 : 0.82})`);
    // ふちの かげ（右下ほど こい）と 下の てりかえし
    edgeShade(ctx, x - R * 0.1, y - R * 0.1, R, R * 0.92, '64,2,20', 0.42, 0.55, 1.14);
    edgeShade(ctx, x - R * 0.12, y - R * 0.16, R, R * 0.92, '255,176,140', 0.4, 0.98, 1.2);
    if (side) {
      // りんかくの へこみに そって おちこむ かげと、手前の ふちに あたる 光
      const [d] = place([[0.03, -0.75]], x, y, roll, R);
      glow(ctx, d[0], d[1], R * 0.3, R * 0.12, '70,20,14', 0.6);
      glow(ctx, d[0] + R * 0.02, d[1] + R * 0.15, R * 0.34, R * 0.08, '255,196,130', 0.3);
    } else {
      // くぼみ: おくは くらい みどりちゃ、まわりは きみどり。左上の かべは かげ、右の かべに 光が あたる
      // （ふちまで 色を のこすと、切りぬいた 星を はった ように 見えるので、ふちへ むかって きえる ぼかしだけで 作る）
      ctx.save();
      ctx.translate(pole[0], pole[1] + R * 0.02);
      ctx.scale(1, 0.52);
      ctx.fillStyle = rgrad(ctx, 0, 0, R * 0.46, ['rgba(70,60,20,0.95)', 'rgba(132,126,40,0.86)', 'rgba(184,172,66,0.6)', 'rgba(206,164,66,0.26)', 'rgba(206,120,50,0)']);
      ctx.fillRect(-R * 0.5, -R * 0.5, R, R);
      ctx.restore();
      glow(ctx, pole[0] - R * 0.18, pole[1] - R * 0.05, R * 0.22, R * 0.14, '60,30,14', 0.55);
      // 赤い しまが くぼみの ふちへ ふぞろいに さしこむ
      const ray = [[], []];
      for (let i = 0; i < 46; i++) {
        const lon = (i / 46) * TAU + q() * 0.16;
        const a = PI / 2 - 0.16 - q() * 0.26;
        ray[i % 2].push([B(a, lon), B(a - 0.2, lon + 0.02), B(a - 0.36 - q() * 0.2, lon)]);
      }
      lines(ctx, ray[0], 'rgba(172,30,34,0.36)', 1.1, 'butt');
      lines(ctx, ray[1], 'rgba(150,20,30,0.42)', 0.55, 'butt');
      // てまえの ふちに あたる 光（かさねて ぼかす）
      for (const l of [-0.95, -0.55, -0.15, 0.25, 0.65]) {
        const p = B(PI / 2 - 0.68, l);
        glow(ctx, p[0], p[1], R * 0.2, R * 0.085, '255,186,140', 0.3);
      }
    }
    // つや（たてに ながい ぼんやりした 光。しまが すけて 見える くらいに）
    const g = B(0.5, -0.66);
    glow(ctx, g[0], g[1], R * 0.34, R * 0.46, '255,236,220', 0.5);
    glow(ctx, g[0] - R * 0.02, g[1] - R * 0.04, R * 0.13, R * 0.24, '255,253,248', 0.6);
    glow(ctx, x + R * 0.5, y + R * 0.5, R * 0.3, R * 0.24, '255,150,110', 0.16);
  });
  return B(PI / 2, 0);
}

// teeth = 「こまかい ぎざぎざ」（1まいの 片がわに 27。大きい 歯を すくなく つけると ニレや イラクサの はに 見える）。4つめの 色は はの うら（うすい 灰みどり）
const APPLE_LEAF = { teeth: 27, depth: 0.075, pos: 0.47, fat: 0.78, slim: 1.02, veins: 7, edge: '#26481f', vein: 'rgba(214,234,176,0.72)' };
const appleTone = [['#86b45a', '#5a9142', '#3c7033'], ['#6f9f4e', '#4a7f3b', '#33622e'], ['#a3bd64', '#739a48', '#4f7c3a'], ['#cfdab2', '#b0c390', '#8fa974']];

const appleTree = {
  group: 'rose', level: 1, similar: ['peachTree', 'persimmon', 'tomato', 'pomegranate', 'mango'],
  box: [-96, -89, 100, 50],
  draw(ctx) {
    const bark = { fill: ['#a3937f', '#5c4c40'], edge: '#2e241c' };
    // は 1まい。from = えだの ふし、spine = まんなかの 線（つけね → 先）。えは はの 長さの 4ぶんの 1 くらい
    const lf = (from, spine, w, tone, seed, o = {}) => {
      const [a, b] = [spine[0], spine[1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const pet = [from, [(from[0] + a[0]) / 2 + (b[1] - a[1]) / l * 0.8, (from[1] + a[1]) / 2 - (b[0] - a[0]) / l * 0.8], [a[0] + ((b[0] - a[0]) / l) * 1.5, a[1] + ((b[1] - a[1]) / l) * 1.5]];
      stroke(ctx, pet, '#3f5a28', 2.2);
      stroke(ctx, pet, '#a3b364', 1.25);
      blade(ctx, spine, w, { ...APPLE_LEAF, tone: appleTone[tone], seed, ...o });
    };
    // うしろの は: みの つく みじかい えだ（ふし）から 大きさ・むき・ねじれの ちがう 2〜3まいが まとまって 出る
    // （同じ 大きさの はを 同じ 間かくで ならべると かざりに 見える）。はは みの はばと 同じ くらいの 長さ
    lf([-12, -42], [[-23, -52], [-38, -65], [-56, -73], [-78, -73]], 36, 0, 3, { up: 0.94 });
    lf([-10, -43], [[-13, -56], [-13, -67], [-9, -78], [-1, -87]], 19, 3, 11, { up: 0.75, vein: 'rgba(120,148,88,0.75)' });
    lf([-6, -43], [[5, -52], [19, -63], [36, -69], [56, -68]], 34, 2, 4, { down: 0.88 });
    lf([47, -40], [[58, -49], [70, -59], [84, -65], [100, -66]], 27, 1, 5, { up: 0.88 });
    lf([50, -36], [[63, -39], [75, -36.5], [86, -27], [95, -11]], 30, 0, 8, { up: 0.74, down: 0.9 });
    // 下の えだの は（1まいずつ）
    lf([-62, 8], [[-70, -3], [-80, -16], [-87, -32], [-88, -51]], 34, 1, 6, { up: 0.86 });
    lf([-68, 19], [[-60, 21], [-52, 25], [-46, 34], [-43, 47]], 20, 0, 9, { down: 0.76 });
    // みの つく ふしくれた みじかい えだ と、弓なりに しなった えだ（ふしで すこし ふくらむ。左下から 立ちあがる ように すると、
    // えだが まよこに 走る カキと かげが 分かれる）
    bough(ctx, [[-10, -40], [-6, -35], [-5, -28]], [5.6, 4.8, 5.6], { ...bark, seed: 8, n: 10 });
    bough(ctx, [[45, -38], [50, -34], [51, -28]], [4.4, 3.8, 4.5], { ...bark, seed: 9, n: 10 });
    bough(ctx, [[-83, 47], [-73, 28], [-61, 8], [-51, -9], [-38, -24], [-22, -35], [-8, -40], [18, -42], [44, -38], [63, -29]], [9.4, 8.6, 8.8, 7.2, 7.4, 6, 6.6, 5, 4.8, 2.4], { ...bark, wood: ['#d8c39c', '#a88a62'], seed: 7, n: 48 });
    // み（右の みが すこし 小さく、まよこ向き。左の みは 上を すこし こちらへ たおす）と え（くぼみの おくから 出て、つけねは かげに きえる）
    const pedicel = (pts, w) => stalk(ctx, pts, w, ['#a88654', '#64482a'], '#2e1e10', 0.45, 14);
    pedicel([[51, -29], [52.5, -22], [53, -13]], [2.6, 1.9, 1.9]);
    appleFruit(ctx, 57, 5, 24.5, -0.2, 21, true, 0.8);
    const [sx, sy] = appleFruit(ctx, -4, 13, 33, 0.08, 22);
    pedicel([[-5, -28], [-2.6, -20], [sx + 0.6, sy + 1]], [3.2, 2, 2.3]);
    glow(ctx, sx + 0.6, sy + 1.6, 4.4, 2.6, '58,46,14', 1);
  },
};

// ---------- ミカン（ウンシュウミカン） ----------
// み: よこ 1.3 × たて 1 の ひらたい 玉。うすい かわに 小さな くぼみ（油の つぶ）が びっしり。上に 小さな みどりの へた と みじかい え。
// てまえの 1つは はんぶん むいた ところ。名前を かくして 見て もらって 直した こと:
//   ・かわを ぜんぶ ひらいて 白い うちがわを 四方へ 出すと スイレンの 花に 見えた → 下がわの かわは くぼみの ある オレンジの おわんの まま のこし、
//     むけた かわは 左右に 大きさを かえて 2まい だけ たらす（うしろに 立てると かげで 耳の ある どうぶつに なる）
//   ・すじの ある 玉は 小さな カボチャに 見えた → ふさを 2つ はずして くさび形に あけ、たいらな がわと 白い しんを 見せる（ふさが 1つずつ とれるのは ミカンだけ）
//   ・はずした ふさは、へこんだ がわを 上に すると わらった 口に、まるめて かさねると エビに 見えた → せなかを 上に して、2つを 同じ むきに ならべる
// 枝の 実だけだと カキと 色も かげも そっくりに なる ため、むいた 実を かならず いっしょに 描く。
// は: 先と つけねの とがった ながい だ円（2.3 ばい）で つやつやの こい みどり。ふちは ほぼ なめらか。えだも みどり

const MIKAN_SKIN = ['#ffd878', '#fdb83e', '#f6991f', '#e57d12', '#c25e0a'];

// かわの 小さな くぼみ。玉の ひょうめんに ほぼ 同じ 間かくで ならべて ずらす（ふちほど つまって 見える）
function pores(ctx, B, n, r, seed) {
  const q = seeded(seed);
  const pit = [];
  const lip = [];
  for (let i = 0; i < n; i++) {
    const v = 1 - ((i + 0.5) / n) * 2;
    const p = B(Math.asin(Math.max(-1, Math.min(1, v + (q() - 0.5) * 0.02))), i * 2.39996 + (q() - 0.5) * 0.06);
    if (p[2] < 0.1) continue;
    const k = r * (0.62 + q() * 0.6) * (0.55 + 0.45 * p[2]);
    pit.push([p[0], p[1], k]);
    lip.push([p[0] + k * 0.7, p[1] + k * 0.75, k * 0.8]);
  }
  dotsOf(ctx, lip, 'rgba(255,232,168,0.5)');
  dotsOf(ctx, pit, 'rgba(186,82,6,0.55)');
}

function mikanFruit(ctx, x, y, R, roll, seed) {
  const q = seeded(seed);
  const pitch = 0.42;
  const ry = R * 0.77;
  const H = Math.hypot(ry * Math.cos(pitch), R * Math.sin(pitch));
  const B = ball(x, y, R, ry, { pitch, roll, dent: R * 0.06 });
  // りんかく: ひらたい だ円の 上を すこし おさえ、かたを はらせる
  const pts = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    const [c, sn] = [Math.cos(a), Math.sin(a)];
    const k = 1 + 0.012 * Math.cos(4 * a + PI) - (sn < -0.9 ? 0.03 : 0) + (q() - 0.5) * 0.012;
    pts.push([c * R * k, sn * H * k]);
  }
  const body = place(pts, x, y, roll);
  shape(ctx, body, rgrad(ctx, x - R * 0.36, y - H * 0.4, R * 1.5, MIKAN_SKIN, x + R * 0.04, y + H * 0.06), '#9a4a08', 0.5);
  const top = B(PI / 2, 0);
  within(ctx, body, () => {
    // へたの まわりの あさい くぼみと、そこから 出る ゆるい ひだ
    glow(ctx, top[0], top[1] + R * 0.02, R * 0.34, R * 0.17, '176,84,8', 0.42);
    glow(ctx, x - R * 0.36, y - H * 0.34, R * 0.46, H * 0.44, '255,248,214', 0.5);
    const folds = [];
    for (let i = 0; i < 11; i++) {
      const lon = (i / 11) * TAU + q() * 0.3;
      folds.push([1.34, 1.2, 1.06 - q() * 0.14].map((l) => B(l, lon)));
    }
    lines(ctx, folds, 'rgba(180,84,8,0.26)', 0.8);
    pores(ctx, B, 1300, 0.36, seed + 5);
    edgeShade(ctx, x - R * 0.09, y - H * 0.1, R, H, '140,50,0', 0.4, 0.55, 1.13);
    edgeShade(ctx, x - R * 0.1, y - H * 0.16, R, H, '255,222,140', 0.42, 0.98, 1.2);
  });
  // へた: 小さな みどりの ボタン（5つの 小さな 先）
  const cal = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU + 0.5;
    const [r0, r1] = [R * 0.135, R * (0.2 + q() * 0.035)];
    for (const [d, r] of [[-0.42, r0], [0, r1], [0.42, r0]]) cal.push([top[0] + Math.cos(a + d) * r, top[1] + Math.sin(a + d) * r * 0.62, ...(d ? [] : [1])]);
  }
  shape(ctx, cal.map(([a, b, c]) => (c ? [a + 0.5, b + 0.9, c] : [a + 0.5, b + 0.9])), 'rgba(130,54,0,0.4)');
  shape(ctx, cal, lgrad(ctx, top[0] - 4, top[1] - 3, top[0] + 4, top[1] + 3, ['#b9d070', '#86a84c', '#5c7e32']), '#35491a', 0.45);
  return top;
}

// むいた かわ 1まい。az = のびる むき（0 = てまえ）、path = [[まんなかからの きょり, 高さ], …]（底 → 先）、w = はばの はんぶん。
// さきが 立ちあがって こちらに そとがわ（オレンジ）を 見せる ところ から 先は、色を かえて べつの 形で ぬる
function peelFlap(ctx, x, y, pitch, { az, path, w, end = 0.4, root = 0.4, seed }, pass) {
  const q = seeded(seed);
  const [sp, cp, sa, ca] = [Math.sin(pitch), Math.cos(pitch), Math.sin(az), Math.cos(az)];
  const N = 16;
  const c = resample(path, N + 1);
  const at = (i, v) => {
    const t = i / N;
    const hw = w * (root + (1 - root) * Math.sin(Math.min(1, t / 0.56) * (PI / 2)) ** 1.1) * (t > 0.56 ? 1 - (1 - end) * ((t - 0.56) / 0.44) ** 1.7 : 1);
    const [r, h] = c[i];
    const d = hw * v;
    const X = r * sa + d * ca;
    const Z = r * ca - d * sa;
    return [x + X, y + Z * sp - (h + (d * d) / (w * 5)) * cp];
  };
  // こちらに 見えて いるのは うちがわ か（芯の むきと はばの むきの 外積の 符号）
  let split = N;
  for (let i = N; i > 2; i--) {
    const [a, b, l, r] = [at(i - 1, 0), at(i, 0), at(i, -1), at(i, 1)];
    if ((b[0] - a[0]) * (r[1] - l[1]) - (b[1] - a[1]) * (r[0] - l[0]) < 0) break;
    split = i - 1;
  }
  const jag = (list) => list.map((p) => [p[0] + (q() - 0.5) * 1.1, p[1] + (q() - 0.5) * 0.8]);
  const part = (i0, i1, tip) => {
    const L = [];
    const Rr = [];
    for (let i = i0; i <= i1; i++) { L.push(at(i, -1)); Rr.push(at(i, 1)); }
    // おりめ（かわの はら）は、よこにも まるまって いるので 下へ ふくらむ
    const belly = tip && i0 > 0 ? [0.75, 0.4, 0, -0.4, -0.75].map((v) => at(i0, v)).map(([a, b]) => [a, b + 0.4]) : [];
    const mid = tip ? [-0.55, 0, 0.5].map((v) => at(i1, v)).map(([a, b], k) => { const [e, f] = [at(i1, 0), at(i1 - 1, 0)]; const m = [0.9, 0.2, 1.1][k] * (0.5 + q() * 0.8) - (k === seed % 3 ? 0.7 : 0); return [a + (e[0] - f[0]) * m, b + (e[1] - f[1]) * m]; }) : [];
    const [ls, rs] = [jag(L), jag(Rr.reverse())];
    if (belly.length) { ls[0].push(1); rs[rs.length - 1].push(1); }
    else if (!tip) { ls[ls.length - 1].push(1); rs[0].push(1); }
    return [...ls, ...jag(mid), ...rs, ...belly];
  };
  const inner = part(0, split, split === N);
  if (pass === 0) {
    // そとがわの オレンジが ふちに のぞく（かわの あつみ）→ うちがわの 白
    if (split === N) shape(ctx, inner.map(([a, b]) => [a + (a - x) * 0.04, b + (b - y) * 0.04 + 1.3]), '#ee8a18', '#a85208', 0.5);
    const [m0, m1] = [at(2, 0), at(split, 0)];
    shape(ctx, inner, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['#e9cf9c', '#fbeed0', '#fffaf0', '#fff4dc']), '#d9a052', 0.4);
    within(ctx, inner, () => {
      // うちがわの やわらかい すじ（ふさが あたって いた あと）
      const f = [];
      for (let k = 0; k < 6; k++) {
        const v = -0.75 + k * 0.28 + q() * 0.16;
        const s0 = 4 + Math.floor(q() * 4);
        const seg = [];
        for (let i = s0; i <= Math.min(split, s0 + 5 + Math.floor(q() * 5)); i++) seg.push(at(i, v));
        if (seg.length > 1) f.push(seg);
      }
      lines(ctx, f, 'rgba(222,186,126,0.3)', 0.9);
    });
  } else if (split < N) {
    const outer = part(split, N, true);
    const [m0, m1] = [at(split, 0), at(N, 0)];
    shape(ctx, outer, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['#d86e0c', '#f5981f', '#fdb540']), '#9a4a08', 0.5);
    within(ctx, outer, () => {
      const [pit, lip] = [[], []];
      // 行と 列を すこし ずらして ならべる（ばらばらに まくと かたまって よごれに 見える）
      for (let j = 0; j < 11; j++) {
        for (let k = 0; k < 17; k++) {
          const i = split + ((j + q() * 0.7) / 11) * (N - split);
          const i0 = Math.min(N - 1, Math.floor(i));
          const v = ((k + (j % 2) * 0.5 + q() * 0.4) / 17) * 2 - 1;
          const [p0, p1] = [at(i0, v), at(i0 + 1, v)];
          const r = 0.24 + q() * 0.16;
          const px = [p0[0] + (p1[0] - p0[0]) * (i - i0), p0[1] + (p1[1] - p0[1]) * (i - i0)];
          pit.push([...px, r]);
          lip.push([px[0] + r * 0.7, px[1] + r * 0.7, r * 0.8]);
        }
      }
      dotsOf(ctx, lip, 'rgba(255,232,168,0.5)');
      dotsOf(ctx, pit, 'rgba(186,82,6,0.55)');
    });
  }
}

// ふさ（10こ）の 玉。上の まんなかから 下へ 1つずつ ふくらんだ くし形。むこうがわ から 描く
// taken = はずした ふさの 数。そこは くさび形に あき、りょうどなりの ふさの たいらな がわが 見える
function mikanSegments(ctx, x, y, R, pitch, seed, start, taken) {
  const q = seeded(seed);
  const n = 10;
  const ry = R * 0.8;
  const B = ball(x, y, R, ry, { pitch, dent: R * 0.1 });
  const cuts = [];
  let sum = 0;
  for (let i = 0; i < n; i++) { cuts.push(sum); sum += 0.82 + q() * 0.36; }
  const lon = (i) => ((i === n ? sum : cuts[i]) / sum) * TAU + start;
  // あいた ところの おく（かわの うちがわの 白）と、りょうどなりの ふさの がわ（しんから そとへ ひらく はんげつ）
  const wall = (l, tone, sg) => {
    const F = (r, h) => [x + r * R * Math.sin(l), y + r * R * Math.cos(l) * Math.sin(pitch) - h * ry * Math.cos(pitch)];
    const pts = [F(0.05, 0.8)];
    for (let t = 1.3; t > -1.5; t -= 0.2) pts.push(F(Math.cos(t), Math.sin(t)));
    pts.push(F(0.05, -0.8));
    const [a, b] = [F(0.05, 0.1), F(1, 0.1)];
    shape(ctx, pts, lgrad(ctx, a[0], a[1], b[0], b[1], tone), '#b96414', 0.5);
    within(ctx, pts, () => {
      // しんの がわから せなかへ ひらく しずく形の つぶ（同じ 太さの 線を ならべると ぬいめに 見える）
      const [deep, lite] = [[], []];
      for (let i = 0; i < 15; i++) {
        const t = 1.25 - i * 0.175 + (q() - 0.5) * 0.09;
        const [k0, k1, d] = [0.24 + q() * 0.22, 0.76 + q() * 0.16, 0.045 + q() * 0.03];
        const sac = (o, r0, r1, w) => [[r0, 0], [r0 + (r1 - r0) * 0.6, w], [r1 - 0.03, w * 0.8], [r1, 0], [r1 - 0.03, -w * 0.8], [r0 + (r1 - r0) * 0.6, -w]].map(([k, v]) => F(k * Math.cos(t + o + v), k * Math.sin(t + o + v)));
        deep.push(sac(0, k0, k1, d));
        if (q() < 0.7) lite.push(sac(0.02 * sg, k0 + 0.2, k1 - 0.06, d * 0.45));
      }
      multi(ctx, deep, 'rgba(214,100,8,0.24)');
      multi(ctx, lite, 'rgba(255,238,184,0.42)');
      // しんに そった 白い すじ
      stroke(ctx, [F(0.1, 0.5), F(0.3, 0.42), F(0.46, 0.1)], 'rgba(255,250,236,0.7)', 0.5);
      stroke(ctx, [F(0.1, 0.1), F(0.28, -0.08), F(0.42, -0.3)], 'rgba(255,250,236,0.7)', 0.5);
    });
  };
  if (taken) {
    const [g0, g1] = [lon(0), lon(taken)];
    const hole = [B(PI / 2, 0)];
    for (let k = 0; k <= 6; k++) hole.push(B(-0.2, g0 + ((g1 - g0) * k) / 6));
    shape(ctx, hole, '#d9a865');
    wall(g0, ['#f3b050', '#f0982c', '#d97a14'], -1);
    wall(g1, ['#fbc264', '#ffcd76', '#f6a43a'], 1);
    // 白い しん（下ほど ほそく、ふちは けばだつ。まっすぐな 白い 帯だと プラスチックの 柱に 見える）。
    // しんから 出る すじは 3本だけ、うす皮に そって たれさがる（6本を 左右へ よこに 出すと、小えだや さかなの ほねに 見えた）
    const H = ry * Math.cos(pitch);
    const [cl, cr] = [[], []];
    for (let k = 0; k <= 9; k++) {
      const h = 0.88 - k * 0.2;
      const w = 1.8 - k * 0.18;
      const c0 = x + 0.5 * Math.sin(k * 0.8);
      cl.push([c0 - w * (0.72 + q() * 0.6), y - h * H]);
      cr.push([c0 + w * (0.72 + q() * 0.6), y - (h + 0.05) * H]);
    }
    shape(ctx, [...cl, ...cr.slice().reverse()], lgrad(ctx, x - 1.8, y, x + 1.8, y, ['#fffaee', '#fbf0d8', '#dccaa8']), 'rgba(186,130,66,0.6)', 0.28);
    for (const [k, sg, l, dy, over] of [[2, 1, 2.8, 8.4, 0.9], [5, 1, 3, 6, 0.5], [6, -1, 1.1, 4.4, 0.4]]) {
      const [px, py] = (sg > 0 ? cr : cl)[k];
      const f = [[px - sg * over, py - 1.1], [px + sg * l * 0.36, py + dy * 0.16 + (q() - 0.5) * 0.5], [px + sg * l * (0.72 + q() * 0.12), py + dy * 0.52], [px + sg * l, py + dy]];
      stroke(ctx, f.slice(0, 3).map(([m, h]) => [m + 0.2, h + 0.3]), 'rgba(150,84,20,0.26)', 0.42);
      stroke(ctx, f, '#fff6e2', 0.36);
    }
  }
  const segs = [];
  for (let i = taken; i < n; i++) {
    const [a, b] = [lon(i), lon(i + 1)];
    segs.push({ a, b, m: (a + b) / 2, i });
  }
  segs.sort((s, t) => Math.cos(s.m) - Math.cos(t.m));
  const out = (p, k) => [x + (p[0] - x) * k, y + (p[1] - y) * k];
  const edge = (l) => {
    const pts = [];
    for (let t = PI / 2 - 0.12; t > -1.3; t -= 0.17) {
      const p = B(t, l);
      if (p[2] < 0) break;
      pts.push(p);
    }
    return pts;
  };
  for (const s of segs) {
    const [L, Rr] = [edge(s.a), edge(s.b)];
    const lat = (l) => { let t = PI / 2; while (t > -1.4 && B(t, l)[2] > 0) t -= 0.04; return t; };
    const arc = [];
    for (let k = 0; k <= 6; k++) {
      const l = s.a + ((s.b - s.a) * (k + 0.5)) / 7;
      arc.push(out(B(lat(l) + 0.03, l), 0.985 + 0.07 * Math.sin(((k + 0.5) / 7) * PI)));
    }
    const pts = [...L, ...arc, ...Rr.reverse()];
    const c0 = B(0.75, s.a + 0.06);
    const c1 = B(0.75, s.b - 0.06);
    const light = -Math.sin(s.m) * 0.5 - Math.cos(s.m) * 0.35; // 左・むこうを むいた ふさほど あかるい
    const tone = light > 0.2 ? ['#f3a13a', '#ffcf72', '#fbb548', '#ea8d22'] : light > -0.35 ? ['#ea9028', '#fdbb52', '#f7a234', '#de7c16'] : ['#dc7e18', '#f8a93e', '#ee9026', '#cc6a0e'];
    shape(ctx, pts, lgrad(ctx, c0[0], c0[1], c1[0], c1[1], tone), '#a9550c', 0.55);
    within(ctx, pts, () => {
      // うす皮の 白っぽい くもりと、すけて 見える つぶの たての すじ
      const juice = [];
      const net = [];
      for (let k = 0; k < 9; k++) {
        const l = s.a + (s.b - s.a) * (0.12 + q() * 0.76);
        const t0 = 1.2 - q() * 1.2;
        juice.push([0, 0.12, 0.24].map((d) => B(t0 - d, l)));
      }
      lines(ctx, juice, 'rgba(222,112,10,0.2)', 1, 'butt');
      glow(ctx, ...B(0.6, s.m - 0.1).slice(0, 2), R * 0.2, R * 0.24, '255,246,214', 0.42);
      // 白い すじ（まんなかから えだ分かれして おりる）。点を となりと ならして から なめらかに つなぐ（そのまま 直線で つなぐと かくかく おれて、はり金に 見える）
      for (let k = 0; k < 2; k++) {
        let l = s.a + (s.b - s.a) * (k ? 0.72 : 0.3) + (q() - 0.5) * 0.14;
        let path = [];
        const forks = [];
        const stop = 0.1 - q() * 0.9;
        for (let t = 1.42; t > stop; t -= 0.16) {
          const p = B(t, l);
          const seen = p[2] > 0.04; // うらへ まわる ところで とめる（つづけると ふちで はりの ように おりかえす）
          if (seen) path.push(p);
          l += (q() - 0.5) * 0.1;
          if (q() < 0.2) {
            const sg = q() < 0.5 ? -1 : 1;
            const twig = [B(t - 0.09, l + sg * 0.035), B(t - 0.19, l + sg * 0.1), B(t - 0.27, l + sg * 0.13)];
            if (seen && twig[2][2] > 0.04) forks.push([path.length - 1, twig]);
          }
        }
        if (path.length < 3) continue;
        for (let pass = 0; pass < 2; pass++) path = path.map((p, i) => (path[i - 1] && path[i + 1] ? [0, 1].map((d) => (path[i - 1][d] + 2 * p[d] + path[i + 1][d]) / 4) : p));
        net.push(resample(path, 20), ...forks.filter(([i]) => i < path.length - 1).map(([i, twig]) => resample([path[i], ...twig], 8))); // 先の はしからは えだを 出さない（1本の おれた 線に 見える）
      }
      lines(ctx, net, 'rgba(255,250,236,0.72)', 0.38, 'butt');
    });
    // ふさと ふさの さかいの 白い うす皮
    lines(ctx, [edge(s.a).map((p) => [p[0], p[1]])], 'rgba(255,244,222,0.9)', 0.6);
  }
  // まんなかの 白い しん（ふさの 先が あつまる ところ）
  const top = B(PI / 2, 0);
  const hub = [];
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * TAU + q() * 0.2;
    const al = Math.atan2(Math.cos(a), Math.sin(a) / Math.sin(pitch)); // この 線の むき（lon）。ふさを はずした ところには ひかない
    if (taken && [0, TAU, -TAU].some((o) => al + o > lon(0) - 0.05 && al + o < lon(taken) + 0.05)) continue;
    const r = R * (0.12 + q() * 0.14);
    hub.push([[top[0], top[1] + 0.6], [top[0] + Math.cos(a) * r, top[1] + 0.6 + Math.sin(a) * r * 0.72]]);
  }
  lines(ctx, hub, 'rgba(255,248,232,0.95)', 0.8);
  shape(ctx, ell(top[0], top[1] + 0.8, R * 0.05, R * 0.035, 8), 'rgba(190,120,50,0.75)');
}

// 1つ はずした ふさ（よこむき）。せなかは まるく、しんの がわは すこし へこみ、かたほうの はしが とがる。
// 同じ 間かくの こい 線を ならべて 太い 線で かこむと ぎょうざや パンに 見えた → しんの がわから せなかへ ひらく しずく形の つぶを、長さ・はば・こさを ふぞろいに すかせる
function mikanPiece(ctx, x, y, r, roll, seed, under = null) {
  const q = seeded(seed);
  const P = (pts) => place(pts, x, y, roll, r);
  const pts = P([[-0.98, -0.12], [-0.91, 0.17], [-0.58, 0.46], [-0.05, 0.585], [0.48, 0.5], [0.86, 0.23], [1.07, -0.14, 1], [0.9, -0.2], [0.6, -0.17], [0.2, -0.11], [-0.2, -0.115], [-0.6, -0.2], [-0.88, -0.25]]);
  const [a, b] = P([[-0.1, -0.35], [0.1, 0.5]]).sort((m, n) => m[0] * 0.4 + m[1] - n[0] * 0.4 - n[1]); // 光は いつも 左上から
  shape(ctx, pts, lgrad(ctx, a[0], a[1], b[0], b[1], ['#ffd98a', '#fdbd54', '#f5a236', '#e58a20']), '#d07a1c', 0.3);
  within(ctx, pts, () => {
    // つぶ 1つ: しんの がわが ほそく、せなかの がわが まるい。u = ならび（はしほど ねる）、k0・k1 = しんの がわ → せなかの どこから どこまで
    const sac = (u, k0, k1, w) => {
      const [bx, by, tx, ty] = [u * 0.7, -0.17, u * 0.98, 0.53 * Math.sqrt(Math.max(0, 1 - (u / 1.04) ** 2))];
      const at = (k) => [bx + (tx - bx) * k, by + (ty - by) * k];
      const l = Math.hypot(tx - bx, ty - by) || 1;
      const [nx, ny] = [-(ty - by) / l, (tx - bx) / l];
      const at2 = (k, d) => { const [m, n] = at(k0 + (k1 - k0) * k); return [m + nx * d * w, n + ny * d * w]; };
      return P([[...at2(0, 0), 1], at2(0.45, 0.6), at2(0.8, 1), at2(1, 0.45), at2(1, -0.45), at2(0.8, -1), at2(0.45, -0.6)]);
    };
    const [deep, mid, lite, gap] = [[], [], [], []];
    const n = 17;
    for (let i = 0; i < n; i++) {
      const u = -0.93 + (i / (n - 1)) * 1.9 + (q() - 0.5) * 0.07;
      const k0 = 0.06 + q() * 0.3;
      const k1 = 0.72 + q() * 0.24;
      const w = 0.036 + q() * 0.02;
      (q() < 0.4 ? deep : mid).push(sac(u, k0, k1, w));
      if (q() < 0.62) lite.push(sac(u - 0.012, k0 + 0.24, k1 - 0.1 - q() * 0.1, w * 0.5));
      if (q() < 0.4) gap.push(sac(u + 0.055, 0.5 + q() * 0.14, 0.95, 0.02));
    }
    multi(ctx, mid, 'rgba(236,128,16,0.2)');
    multi(ctx, deep, 'rgba(222,104,8,0.27)');
    multi(ctx, gap, 'rgba(196,84,4,0.16)');
    multi(ctx, lite, 'rgba(255,236,176,0.42)');
    // うす皮の 白っぽい くもりと、せなかの まるみの かげ
    glow(ctx, ...P([[-0.34, 0.26]])[0], r * 0.42, r * 0.2, '255,248,222', 0.5);
    stroke(ctx, P([[-0.6, -0.2], [-0.2, -0.12], [0.2, -0.12], [0.6, -0.18], [0.94, -0.2]]), 'rgba(178,76,4,0.16)', r * 0.13);
    // しんの がわの うす皮と、とりのこした 白い すじ
    stroke(ctx, P([[-0.9, -0.22], [-0.6, -0.175], [-0.2, -0.095], [0.2, -0.09], [0.6, -0.15], [0.98, -0.165]]), 'rgba(255,248,228,0.95)', 0.6);
    for (const t of [[[-0.7, -0.19], [-0.61, -0.04], [-0.66, 0.12], [-0.58, 0.26]], [[0.06, -0.1], [0.15, 0.03], [0.12, 0.2]], [[0.5, -0.15], [0.64, -0.02], [0.67, 0.12], [0.77, 0.2]]]) stroke(ctx, P(t), 'rgba(255,250,236,0.85)', 0.38);
    if (under) glow(ctx, under[0], under[1], r * 1.2, r * 0.86, '150,62,0', 0.85); // 手前の ふさの かげ
  });
}

// はんぶん むいた み。下がわの かわは ついた まま（くぼみの ある オレンジの おわん）、上は むけて ふさが 見え、むいた かわは ふちから つながって たれる。
// かわを ぜんぶ ひらいて 白い うちがわを 四方へ 出すと スイレンの 花、ふさの 玉だけ 見せると カボチャに 見えた
function peeledMikan(ctx, x, y) {
  const q = seeded(77);
  const pitch = 0.6;
  const [R, ry] = [28, 21.6];
  const H = Math.hypot(ry * Math.cos(pitch), R * Math.sin(pitch));
  const B = ball(x, y, R, ry, { pitch });
  const back = { az: 4.92, path: [[22, -4], [28, -1], [34, -3], [38, -8], [40, -14]], w: 17.5, root: 0.95, end: 0.72, seed: 42 };
  const side = { az: 1.24, path: [[22, -3], [30, 1.5], [39, 0], [46, -7], [49, -15]], w: 19, root: 0.98, end: 0.62, seed: 43 };
  peelFlap(ctx, x, y, pitch, back, 0);
  peelFlap(ctx, x, y, pitch, back, 1);
  peelFlap(ctx, x, y, pitch, side, 0);
  mikanSegments(ctx, x, y - 2.6, 25, pitch, 51, -0.34, 2);
  // のこった かわ。ふちは 手で ちぎった ふぞろいな ぎざぎざ
  const rim = [];
  for (let k = 0; k <= 22; k++) {
    const l = -1.4 + (k / 22) * 2.75;
    // 右は たれた かわの つけねへ さけて おり、左は 立った かわへ つながって 上がる
    const tear = l > 0.8 ? -Math.min(1, (l - 0.8) / 0.5) * 0.36 : l < -1 ? -Math.min(1, (-1 - l) / 0.5) * 0.3 : 0;
    rim.push(B(0.13 + 0.13 * Math.sin(l * 2.3 + 1.1) + 0.05 * Math.sin(l * 7.3) + (q() - 0.5) * 0.06 + tear, l).slice(0, 2));
  }
  const under = [];
  const a0 = Math.asin((rim[22][1] - y) / H);
  const a1 = PI - Math.asin((rim[0][1] - y) / H);
  for (let k = 0; k <= 18; k++) under.push([x + Math.cos(a0 + ((a1 - a0) * k) / 18) * R, y + Math.sin(a0 + ((a1 - a0) * k) / 18) * H]);
  // かわの あつみ（白い わた）→ そとがわ
  shape(ctx, [...rim.map(([a, b], k) => [a, b - (2 + 0.7 * Math.sin(k * 1.7)) * (k > 18 || k < 3 ? 0.45 : 1)]), ...rim.slice().reverse()], '#fff3d8', '#d9a052', 0.4);
  const cup = [...rim, ...under];
  shape(ctx, cup, rgrad(ctx, x - R * 0.36, y - H * 0.2, R * 1.5, MIKAN_SKIN, x + R * 0.04, y + H * 0.1), '#9a4a08', 0.5);
  within(ctx, cup, () => {
    glow(ctx, x - R * 0.42, y + H * 0.42, R * 0.4, H * 0.3, '255,240,190', 0.45);
    pores(ctx, B, 1300, 0.36, 83);
    edgeShade(ctx, x - R * 0.09, y - H * 0.1, R, H, '140,50,0', 0.4, 0.55, 1.13);
    edgeShade(ctx, x - R * 0.1, y - H * 0.16, R, H, '255,222,140', 0.42, 0.98, 1.2);
  });
  peelFlap(ctx, x, y, pitch, side, 1);
}

const mandarin = {
  group: 'citrus', level: 1, similar: ['persimmon', 'appleTree', 'kiwifruit', 'loquat'],
  box: [-95, -82, 103, 55],
  draw(ctx) {
    const green = ['#a9c26a', '#5f8238'];
    // は 1まい。node = えだの ふし、a = 出る むき、rest = まんなかの 線の つづき。えは みじかく、ほそい つばさが あり、はとの つなぎめに くびれ
    // （えを 太く こい ふちで かこむと、豆や つぼみが はさまって いる ように 見える）
    const lf = (node, a, rest, w, seed, o = {}) => {
      const P = (pts) => place(pts, node[0], node[1], a);
      const base = P([[8.2, 0]])[0];
      const L = blade(ctx, [base, ...rest], w, { pos: 0.48, fat: 1, slim: 1.1, veins: 7, gloss: 0.3, tone: ['#57984a', '#2f7539', '#1b4f29'], dark: '8,36,18', edge: '#12331a', vein: 'rgba(176,214,146,0.6)', seed, ...o });
      shape(ctx, P([[-1, -0.6], [2.4, -0.8], [5.8, -1.25], [7.6, -0.9], [8.5, -0.3], [8.5, 0.3], [7.6, 0.9], [5.8, 1.25], [2.4, 0.8], [-1, 0.6]]), '#4c8a42', '#1f4a22', 0.25);
      stroke(ctx, P([[-0.6, 0], [4, 0], [8, 0]]), 'rgba(196,220,150,0.8)', 0.5);
      stroke(ctx, P([[8.3, -0.8], [8.5, 0], [8.3, 0.8]]), '#1f4a22', 0.35);
      return L;
    };
    // うしろの は（たがいちがいに つく）
    lf([58, -47], -0.85, [[76, -65], [90, -67], [101, -58]], 20, 3, { down: 0.9 });
    lf([28, -46], -2.0, [[16, -65], [2, -75], [-22, -78]], 22, 4, { down: 0.88 });
    lf([-14, -38], -2.45, [[-38, -56], [-62, -66], [-89, -63]], 24, 5);
    lf([-33, -26], 3.05, [[-60, -29], [-80, -18], [-93, 6]], 23, 6, { up: 0.82 });
    lf([36, -47], 0.75, [[53, -34], [64, -31], [78, -25]], 17, 7, { up: 0.8 });
    // えだ（みどり。先に みが つく）
    const twig = stalk(ctx, [[86, -41], [54, -47], [22, -45], [-6, -40], [-26, -32], [-35, -22], [-37, -10]], [4.6, 4, 3.5, 3.1, 2.7, 2.4, 2.8], green, '#33491f', 0.5, 36);
    roundStem(ctx, twig, 'rgba(226,240,176,0.26)', 'rgba(24,52,16,0.2)');
    cutEnd(ctx, twig, ['#e6ecc4', '#a3b878'], '#3d5a26');
    mikanFruit(ctx, -37, 8, 28, -0.06, 31);
    stalk(ctx, [[-34.6, -23], [-37, -15], [-37.6, -9.6]], [2.4, 2.4, 3], green, '#33491f', 0.45, 10);
    peeledMikan(ctx, 47, 8);
    // はずした ふさ 2つ（あいた ところの ぶん）。せなかを 上に して ねかせる（へこんだ がわを 上に すると、わらった 口に 見える）
    mikanPiece(ctx, -7, 40.5, 15.5, 2.98, 62, [-10, 45]);
    mikanPiece(ctx, -11, 47, 16, 2.86, 61);
  },
};

// ---------- モモ ----------
// み: ほぼ まるくて 先が すこし とがる。えの くぼみから 1ぽんの あさい みぞが おり、先の ほうで きえる。クリームいろの 地に 日の あたる がわが ピンク。
// かわは とても みじかい 毛で おおわれて つやが なく、ふちが 白っぽく かすむ。
// 名前を かくして 見て もらったら「おしり」「ハート」「ぬいぐるみ」と いわれたので、つぎの 4つを まもる:
//   1. みぞは 右へ よせて まげ、先まで とどかせない（まんなかを 上から 下まで わると おしりに 見える）。谷は せまく、ピンクは みぞを こえて つづける
//      （みぞの 左右で 色が かわると 2つの ほおに 見える）。2つめの 実は みぞを もっと 横へ まわす
//   2. 上の くぼみは りんかくに ほとんど 出さず、くぼみの 口を りんかくの 内がわに かげで 見せる（ふかい くぼみ ＋ とがった 先 ＝ ハート）
//   3. ピンクは はだ色に せず、きいろい クリームの 地に こい べに色が すじと そばかすで にじむ（本物の かわの 色づき）
//   4. ふちの 毛は ごく みじかく びっしり（長い 毛を まばらに 立てると ぬいぐるみに 見える）
//   5. 2つとも 大きく して、くぼみから 出た みじかい えで えだに さげる（えが えだに かくれると うしろに おいた 実に、1つを 小さく すると アンズや ウメの 実に 見えた）
// は: ほそながい（4.5 ばい）かまの 形で 先が 長く とがり、たれる。実の はばより 長く する

// 先は くびれさせず ゆるく すぼめる（くびれた 小さな 先は、まるい 実では 乳首に、下の はんぶん ぜんたいを ほそく すると さかさの タマネギに 見える）
const PEACH = [
  [0.09, -0.845], [-0.1, -0.885], [-0.37, -0.905], [-0.69, -0.75], [-0.93, -0.41], [-1.02, -0.02], [-0.97, 0.36], [-0.79, 0.67], [-0.51, 0.885],
  [-0.21, 1.0], [0.05, 1.062], [0.25, 0.99], [0.5, 0.865], [0.78, 0.61], [0.96, 0.27], [1.01, -0.1], [0.92, -0.46], [0.69, -0.765], [0.42, -0.9], [0.24, -0.88],
];

// seam = みぞを 右の はしへ よせる ぐあい（実ごとに むきを かえる。1 = ななめ前、1.6 = ほとんど 横）、bar = すぐ 上を とおる えだの 線（かげを 実に おとす）
function peachFruit(ctx, x, y, R, roll, seed, seam, bar) {
  const q = seeded(seed);
  const jag = PEACH.map(([a, b]) => [a * (1 + (q() - 0.5) * 0.02), b * (1 + (q() - 0.5) * 0.012)]);
  const body = place(jag, x, y, roll, R);
  const U = (list) => place(list, x, y, roll, R);
  shape(ctx, body, rgrad(ctx, x - R * 0.3, y - R * 0.36, R * 1.6, ['#fffaea', '#fdf3d6', '#fbe6c6', '#f6cfb0', '#e8a798'], x, y + R * 0.05));
  within(ctx, body, () => {
    // 日の あたる がわの べに色（さかいめを ぼかして かさねる）。みぞを こえて 右の ほおにも かける
    // （みぞで 色が きりかわると、ピンクの 実と クリームいろの 実が 2つ かさなって 見える）。クリームいろは くぼみの まわりと 右の はしに のこす
    for (const [a, b, rx, ry, c, k] of [
      [-0.36, 0.26, 1.2, 1.1, '242,112,134', 0.74], [-0.72, 0.06, 0.9, 0.96, '216,46,90', 0.66], [-0.44, 0.6, 0.76, 0.56, '208,42,84', 0.48], [0.4, 0.5, 0.66, 0.6, '228,78,104', 0.56],
      [-0.56, -0.44, 0.52, 0.44, '216,58,92', 0.42], [0.1, 0.8, 0.7, 0.38, '208,50,86', 0.4], [0.72, 0.02, 0.4, 0.6, '240,120,130', 0.4],
    ]) {
      const [p] = U([[a, b]]);
      glow(ctx, p[0], p[1], rx * R, ry * R, c, k);
    }
    // 色づきの すじ と そばかす（えの ほうから 先へ。べに色の さかいめで にじむ。はっきり した つぶに すると よごれに 見えるので ごく うすく）
    const B = ball(x, y, R, R * 0.98, { pitch: 0.2, roll });
    const streak = [[], [], []];
    for (let i = 0; i < 96; i++) {
      const lon = -1.45 + q() ** 1.25 * 2.5;
      const t0 = 1.05 - q() * 1.5;
      const l = 0.3 + q() * 0.55;
      // 1本ずつ 両はしの ほそい 形に する（同じ 太さの 線だと 切り口が しかくく 見える）
      const h = [0.03, 0.016, 0.022][i % 3] * (0.7 + q() * 0.6);
      const seg = [[0, 0], [0.45, h], [1, 0], [0.5, -h]].map(([k, d]) => B(t0 - l * k, lon + d));
      if (seg.every((p) => p[2] > 0.04)) streak[i % 3].push(seg);
    }
    multi(ctx, streak[0], 'rgba(200,36,76,0.055)');
    multi(ctx, streak[1], 'rgba(204,40,78,0.075)');
    multi(ctx, streak[2], 'rgba(255,234,204,0.09)');
    const dabs = [[], []];
    for (let i = 0; i < 190; i++) {
      const p = B(1.1 - q() * 2.4, -1.4 + (q() + q()) * 1.3);
      if (p[2] > 0.05) dabs[i % 2].push([p[0], p[1], 0.16 + q() * 0.26]);
    }
    dotsOf(ctx, dabs[0], 'rgba(190,28,70,0.13)');
    dotsOf(ctx, dabs[1], 'rgba(255,238,206,0.2)');
    // みぞ: 線では なく、左の ほおが おちこむ やわらかい かげと、右の ほおの はしに あたる 光で 見せる。えの ちかくが ふかく、下へ いくほど きえる
    const G = [[0.12, -0.74], [0.3, -0.62], [0.45, -0.36], [0.52, 0], [0.49, 0.34], [0.38, 0.64]].map(([a, b2]) => [0.09 + (a - 0.09) * seam, b2]);
    for (const [i, [a, b2]] of resample(G, 9).entries()) {
      const deep = (1 - i / 8) ** 0.7;
      const [l] = U([[a - 0.1, b2]]);
      const [r] = U([[a + 0.12, b2]]);
      glow(ctx, l[0], l[1], R * 0.2, R * 0.24, '180,40,70', 0.36 * deep);
      glow(ctx, r[0], r[1], R * 0.11, R * 0.22, '255,240,222', 0.42 * deep);
    }
    // みぞの 底。ほそく うすい かげを、すこしずつ はばと 長さを かえて 何まいも かさね、ふちと 先を ぼかす
    // （こい 三日月 1まいで 描くと、切りこみや ぬった 線に 見える。おれて いる 感じは 左の ほおの かげに まかせる）
    const g = resample(U(G), 40);
    const furrow = (i1, k, color) => {
      const [Lw, Rw] = [[], []];
      for (let i = 0; i <= i1; i++) {
        const w = R * k * (1 - i / (i1 + 1)) ** 1.1 * (0.55 + 0.45 * Math.min(1, i / 5));
        Lw.push([g[i][0] - w, g[i][1]]);
        Rw.push([g[i][0] + w * 0.6, g[i][1]]);
      }
      shape(ctx, [...Lw, ...Rw.reverse()], color);
    };
    for (let i = 0; i < 7; i++) furrow(33 - i * 2, 0.074 - i * 0.0075, `rgba(170,46,74,${0.066 - i * 0.002})`);
    // えの くぼみ（てまえの かたの むこうへ おちこむ かげ）
    // 上を すこし こちらへ たおし、くぼみの 口（だ円）を りんかくの 内がわに 見せる。えだの うしろに かくれず、くぼみから えが 出て つりさがって いるのが わかる
    const [pit] = U([[0.09, -0.74]]);
    glow(ctx, pit[0], pit[1] - R * 0.02, R * 0.4, R * 0.2, '250,232,170', 0.8);
    glow(ctx, pit[0], pit[1], R * 0.27, R * 0.13, '124,72,34', 0.95);
    glow(ctx, pit[0] - R * 0.05, pit[1] - R * 0.02, R * 0.15, R * 0.075, '74,40,18', 0.9);
    // まるみ（つやは 出さない: ひろく うすい 光と、右下の やわらかい かげ だけ）
    glow(ctx, x - R * 0.34, y - R * 0.42, R * 0.6, R * 0.54, '255,246,226', 0.34);
    edgeShade(ctx, x - R * 0.12, y - R * 0.14, R, R, '176,54,78', 0.32, 0.55, 1.2);
    // うぶげ: ふちの 内がわが 白っぽく かすむ（ビロードの ような ふち。りんかくに そわせる。べに色の ほおの 上で 白く 見える）
    const inner = body.map(([a, b]) => [x + (a - x) * 0.985, y + (b - y) * 0.985]);
    for (let k = 1; k <= 6; k++) stroke(ctx, [...inner, inner[0], inner[1]], `rgba(255,240,234,${0.06 + k * 0.018})`, R * (0.24 - k * 0.034));
    // ほおの うぶげ（ごく みじかく びっしり。ふちほど おおい。となりの 毛と 同じ ほうへ ねる）
    const down = [];
    for (let i = 0; i < 290; i++) {
      const a = i < 150 ? PI * (0.5 + q() * 0.6) : q() * TAU; // 印の ある 左下を こく
      const d = R * (1.0 - q() ** 1.7 * 0.34);
      const p = [x + Math.cos(a) * d, y + Math.sin(a) * d];
      const t = a + 0.45 + 0.25 * Math.sin(a * 2 + 1) + (q() - 0.5) * 0.4;
      const l = 0.4 + q() * 0.5;
      down.push([p, [p[0] + Math.cos(t) * l, p[1] + Math.sin(t) * l]]);
    }
    lines(ctx, down, 'rgba(255,248,240,0.55)', 0.24, 'butt');
    for (const w of [8.4, 6]) stroke(ctx, bar.map(([a, b]) => [a - 0.5, b + 1.4]), 'rgba(132,56,44,0.15)', w);
  });
  // りんかくは こい 線で かこまず、うすい 線の 外へ ごく みじかい 毛を びっしり はやす（白い 紙の 上でも 見える うすい ピンク茶）。
  // むきは となりと そろえて ねかせる（まっすぐ 外へ 立てると とげに 見える）
  shape(ctx, body, null, 'rgba(196,104,92,0.42)', 0.36);
  const ring = resample([...body, body[0]], 330);
  const fuzz = [[], []];
  for (let i = 0; i < 329; i++) {
    const [a, b] = [ring[i], ring[i + 1]];
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]) + PI / 2 + 0.55 * Math.sin(i * 0.04 + seed) + (q() - 0.5) * 0.3;
    const l = 0.5 + q() * 0.42;
    fuzz[i % 2].push([[a[0] - Math.cos(t) * 0.3, a[1] - Math.sin(t) * 0.3], [a[0] + Math.cos(t) * l, a[1] + Math.sin(t) * l]]);
  }
  lines(ctx, fuzz[0], 'rgba(206,130,116,0.5)', 0.26, 'butt');
  lines(ctx, fuzz[1], 'rgba(230,182,160,0.75)', 0.36, 'butt');
}

const peachTone = [['#a4c462', '#73a146', '#4f8138'], ['#86ae52', '#5e8f40', '#416f32'], ['#b9d078', '#86ae50', '#5f8f40']];
const peachLeaf = (ctx, spine, w, tone, seed, o = {}) => blade(ctx, spine, w, {
  teeth: 22, depth: 0.07, pos: 0.42, fat: 0.95, slim: 1.35, veins: 9, gloss: 0.13, tone: peachTone[tone], edge: '#36561f', vein: 'rgba(226,238,176,0.66)', seed, edgeW: 0.45, ...o,
});
const peachBark = { fill: ['#b0907a', '#6e4a3c'], edge: '#33201a', marks: 'rgba(226,200,176,0.55)', wood: ['#dcc09c', '#a87e5c'] };

// えだは 2まいの 絵（なつの み・はるの はな）で 同じ もの（形・太さ・むき）を つかう。きりかえた とき「同じ えだの はると なつ」と わかる
const PEACH_BOUGH = [[-80, -60], [-60, -50], [-40, -43], [-14, -33], [10, -21], [34, -9.5], [56, -1], [74, 6], [82, 11]];
const PEACH_THICK = [8, 7.4, 6.2, 6.4, 5, 5, 4, 3, 1.8];
const PEACH_BOX = [-94, -77, 103, 59];

const peachTree = {
  group: 'rose', level: 1, similar: ['appleTree', 'ume', 'cherry', 'mango', 'loquat'],
  box: PEACH_BOX,
  draw(ctx) {
    const lf = (spine, w, tone, seed, o) => {
      const [[a, b], [c, d]] = spine;
      const l = Math.hypot(c - a, d - b);
      const base = [a + ((c - a) / l) * 4, b + ((d - b) / l) * 4];
      stroke(ctx, [[a, b], base], '#4c5f24', 1.9);
      stroke(ctx, [[a, b], base], '#a3b45e', 1.1);
      peachLeaf(ctx, [base, ...spine.slice(1)], w, tone, seed, o);
    };
    // うしろの は（ふしから 2〜3まい ずつ。長く のびて 先が たれる）
    lf([[-46, -46], [-34, -60], [-12, -68], [17, -62]], 14.5, 1, 61);
    lf([[4, -24], [18, -41], [42, -51], [70, -46]], 15, 0, 62);
    lf([[8, -23], [27, -32], [46, -33], [66, -23]], 11.5, 2, 68, { up: 0.8 });
    lf([[42, -8], [57, -22], [77, -24], [97, -8]], 13.5, 1, 63);
    lf([[-54, -48], [-66, -30], [-71, -4], [-66, 26]], 14.5, 0, 64);
    lf([[-60, -51], [-77, -42], [-88, -24], [-90, 0]], 12.5, 1, 65);
    // えだ。先は 右の みを とおりこして のびる（みの うしろで 切れると、はが みから 生えて いる ように 見える）
    lf([[80, 10], [90, 19], [94, 36], [87, 57]], 13, 0, 66);
    // み（モモの えは とても みじかく、実の かたが えだに ふれる くらい。長い えを くらい あなに さすと 棒を さした ように 見える）。
    // かたの はしだけ えだの うしろに 入れ、えだの かげを 実に おとす。くぼみと みじかい えは かならず えだの 下に 見せる（ぜんぶ かくすと、うしろに おいた 実に 見える）
    const hang = (x, y, R, roll, seed, seam, end) => {
      peachFruit(ctx, x, y, R, roll, seed, seam, PEACH_BOUGH.slice(2, 8));
      const [root] = place([[0.09, -0.74]], x, y, roll, R);
      const S = stalk(ctx, [end, [(end[0] + root[0]) / 2 - 0.3, (end[1] + root[1]) / 2], [root[0], root[1] - 1.5]], [6.6, 5, 4.4], ['#a88a5c', '#6e563a'], '#5a4230', 0.32, 10);
      roundStem(ctx, S);
      // えの さきは くぼみの かげに しずみ、手前の ふちに かくれる（まるい はしが 見えると くぎに 見える）
      glow(ctx, root[0], root[1] + 0.2, 4.6, 2.2, '112,74,40', 0.9);
      glow(ctx, root[0] + 0.2, root[1] + 3, 5.4, 2.7, '244,206,166', 1);
    };
    hang(43.3, 24.2, 28.3, 0.18, 72, 1.35, [50.3, -1.6]);
    hang(-23.4, 0.2, 34, 0.28, 71, 1, [-11.8, -31]);
    bough(ctx, PEACH_BOUGH, PEACH_THICK, { ...peachBark, seed: 67 });
  },
};

// 花（はる）。花びら 5まいは つけねが ほそく、たてに ながい たまご形（長さ 1〜1.7 × はば 0.9〜1.2センチ）で、先が すこし とがる（サクラの ように われない）。
// 名前を かくして 見て もらったら ウメと いわれたので、ウメに にる ところ（まるい 花びらが すきまなく かさなる・長い おしべの 先が ぜんぶ きいろ・
// こい 赤の がく・玉の ような つぼみ）を 資料の 数と 色に あわせて 直した: 花びらの つけねに すきま、おしべは みじかめで 先は 赤むらさき
// （ひらいて こなの 出た ものだけ きいろ）、がくは みどりに 赤みが さす、つぼみは 先の とがった たまご形。
// サクラ・ウメより はっきり こい ピンク（うすいと まっさきに サクラと いわれる）。えは ほとんど なく、1つの ふしの はの めを はさんで 2つ ならんで つく。
// s = こちらを むいて いる ぐあい（1 = 正面、0.3 = ほとんど 横）、face = 花の むいて いる 画面の 向き、cup = 花びらの 立ちあがり。
// 花の 面を 立体の まま たおして うつすので、横むきの 花は おしべと むこうの 花びらが 前へ つき出て、手前の 花びらは うらを 見せる
function peachFlower(ctx, x, y, r, { rot = 0, s = 1, face = 0, cup = 0.18, seed = 1 }) {
  const q = seeded(seed);
  const [c, sn, n] = [Math.cos(face), Math.sin(face), Math.sqrt(1 - s * s)];
  // a = 花の よこ、b = むいて いる 向き、h = 花の 面からの 高さ
  const T = (pts, h = null) => pts.map((p) => {
    const d = p[1] * s + (h ?? (cup * (p[0] * p[0] + p[1] * p[1])) / r) * n;
    return [x - p[0] * sn + d * c, y + p[0] * c + d * sn, ...(p[2] ? [1] : [])];
  });
  // がく（赤い みじかい つつと、花びらの あいだに のぞく 5つの 片）
  if (n > 0.3) {
    const tube = [[-0.13, -0.5], [-0.24, -0.34], [-0.26, -0.1], [0, 0.02], [0.26, -0.1], [0.24, -0.34], [0.13, -0.5]].map(([a, h]) => T([[a * r, 0]], h * r)[0]);
    shape(ctx, tube, lgrad(ctx, (tube[0][0] + tube[6][0]) / 2, (tube[0][1] + tube[6][1]) / 2, tube[3][0], tube[3][1], ['#a3b066', '#b98a70', '#b4566c']), '#5e2c34', 0.35);
  }
  for (let k = 0; k < 5; k++) {
    shape(ctx, T(place([[0, -r * 0.14], [r * 0.34, -r * 0.16], [r * 0.56, 0], [r * 0.34, r * 0.16], [0, r * 0.14]], 0, 0, rot + ((k + 0.5) / 5) * TAU)), k % 2 ? '#a9985e' : '#b4566c', '#6a3a30', 0.35);
  }
  const blunt = Math.floor(q() * 5); // 1まいだけ 先を まるめに（ぜんぶ 同じに とがらせると ききょうの ような 星に 見える）。
  // ほかの 花びらも 先の 手前まで はばを のこし、とがりは 小さく する（ほそく 長く とがらせると 紙で 切った 星、これより まるく すると ウメに 見える）
  const petal = (k) => {
    const a = rot + (k / 5) * TAU + (q() - 0.5) * 0.16;
    const L = r * (1 + (q() - 0.5) * 0.18);
    const h = r * 0.435 * (1 + (q() - 0.5) * 0.2);
    const w = 1 + (q() - 0.5) * 0.16; // 左右で はばを すこし かえる
    const j = () => 1 + (q() - 0.5) * 0.08; // ふちの ゆるい 波
    const tip = k === blunt ? 1.02 : 1.08 + q() * 0.04;
    const local = [
      [0.02 * L, -h * 0.12], [0.16 * L, -h * 0.3], [0.34 * L, -h * 0.8 * w * j()], [0.55 * L, -h * w * j()], [0.76 * L * j(), -h * 0.97 * w], [0.93 * L, -h * 0.56],
      [tip * L, h * (q() - 0.5) * 0.16], [0.93 * L * j(), h * 0.56], [0.76 * L, h * 0.97 * j()], [0.54 * L, h * 1.01 * j()], [0.34 * L, h * 0.8], [0.16 * L, h * 0.3], [0.02 * L, h * 0.12],
    ];
    const P = (list) => T(place(list, 0, 0, a));
    const pts = P(local);
    const [c0, c1] = P([[0, 0], [L, 0]]);
    const back = s < 0.5 && Math.sin(a) < -0.2; // こちらへ うらを 見せる 手前の 花びら
    const tone = back ? ['#b42e64', '#d65384', '#e4769d', '#ec8cae'] : [['#bf2462', '#de4f86', '#ea72a0', '#f08db3'], ['#b81f5b', '#d8467e', '#e66898', '#ed84ab'], ['#c42c69', '#e35c90', '#ee80aa', '#f39abd']][Math.floor(q() * 3)];
    shape(ctx, pts, lgrad(ctx, c0[0], c0[1], c1[0], c1[1], tone), 'rgba(176,52,100,0.8)', 0.4);
    within(ctx, pts, () => {
      // となりの 花びらの かげ と、ふちの やわらかい あかるみ（白い 帯を のせると プラスチックの つやに 見える）
      stroke(ctx, pts, 'rgba(255,226,236,0.22)', r * 0.13);
      stroke(ctx, P([[0.1 * L, h * 0.4], [0.42 * L, h * 0.98], [0.66 * L, h * 1.04]]), 'rgba(160,30,84,0.16)', r * 0.14);
      // ほそい 脈（本数・長さは ふぞろい。ふちの 手前で きえる）
      const v = [];
      const m = 3 + Math.floor(q() * 5);
      for (let i = 0; i < m; i++) {
        const f = ((i + 0.5 + (q() - 0.5) * 0.5) / m) * 1.5 - 0.75;
        const e = 0.56 + q() * 0.26 - Math.abs(f) * 0.12;
        v.push(P([[0.1 * L, f * h * 0.2], [0.5 * e * L + 0.08 * L, f * h * 0.76], [e * L, f * h * 1.02]]));
      }
      lines(ctx, v, 'rgba(190,40,100,0.2)', 0.38, 'butt');
    });
  };
  const near = (k) => s < 0.5 && Math.sin(rot + (k / 5) * TAU) < -0.2;
  const order = [0, 2, 4, 1, 3];
  for (const k of order.filter((i) => !near(i))) petal(k);
  // おしべ（うすい ピンクの ほそい 糸と、きいろい 先）
  const [o] = T([[0, 0]]);
  glow(ctx, o[0], o[1], r * 0.34, r * 0.34 * Math.max(0.5, s), '178,30,88', 0.75);
  const fil = [];
  const tips = [[], []]; // 赤むらさき・きいろ
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU + q() * 0.24;
    const l = r * (0.14 + q() * 0.33);
    const up = r * (0.3 + q() * 0.18);
    const [m] = T([[Math.cos(a + 0.1) * l * 0.5, Math.sin(a + 0.1) * l * 0.5]], up * 0.55);
    const [t] = T([[Math.cos(a) * l, Math.sin(a) * l]], up);
    fil.push([o, m, t]);
    tips[i % 4 === 1 ? 1 : 0].push([t[0], t[1], 0.36 + q() * 0.18]);
  }
  lines(ctx, fil, 'rgba(255,214,228,0.95)', 0.42, 'butt');
  lines(ctx, fil, 'rgba(190,40,96,0.35)', 0.2, 'butt');
  dotsOf(ctx, tips.flat().map(([a, b, d]) => [a + 0.12, b + 0.16, d + 0.1]), 'rgba(96,14,40,0.7)');
  dotsOf(ctx, tips[0], '#a82a4e');
  dotsOf(ctx, tips[1], '#e6b548');
  for (const k of order.filter(near)) petal(k);
}

// つぼみ。(x, y) = えだに つく ところ、ang = むき。open = 0（まるい かたい つぼみ）〜 1（ひらきかけ）。
// 先の とがった たまご形（まるい 玉に すると ウメの つぼみ）。がくは 1つの ぎざぎざの おわんに すると ドングリや チューリップに 見えた →
// 先の まるい みじかい がくを 3まい、すこしずつ ずらして かさねる（みどりに 赤茶が さす）。つけねに 芽の うろこを 2まい のこす
function peachBud(ctx, x, y, ang, r, open, seed) {
  const q = seeded(seed);
  const P = (pts) => place(pts, x, y, ang, r);
  const petal = (a, l, h, tone) => {
    const c = P(place([[0, 0], [l, 0]], 0.24, 0, a));
    const j = (q() - 0.5) * 0.1;
    const pts = P(place([[0, -h * 0.42], [l * 0.24, -h * 0.94], [l * 0.5, -h * (1 + j)], [l * 0.8, -h * 0.66], [l * 1.07, h * j], [l * 0.8, h * 0.68], [l * 0.48, h * (1 - j)], [l * 0.24, h * 0.92], [0, h * 0.42]], 0.24, 0, a));
    shape(ctx, pts, lgrad(ctx, c[0][0], c[0][1], c[1][0], c[1][1], tone), 'rgba(168,42,92,0.7)', 0.3);
    within(ctx, pts, () => {
      stroke(ctx, P(place([[l * 0.1, h * 0.7], [l * 0.55, h * 1.02], [l * 0.95, h * 0.55]], 0.24, 0, a)), 'rgba(160,30,84,0.2)', r * 0.18);
      stroke(ctx, P(place([[l * 0.4, -h * 0.5], [l * 0.66, -h * 0.5], [l * 0.9, -h * 0.24]], 0.24, 0, a)), 'rgba(255,228,238,0.3)', r * 0.12);
    });
  };
  const [deep, pale] = [['#b83068', '#d85688', '#e6769f'], ['#c43e74', '#e2688f', '#f092b2']];
  petal(-0.14 - open * 0.42, 0.7 + q() * 0.08, 0.3 + open * 0.08, deep);
  petal(0.18 + open * 0.42, 0.7 + q() * 0.08, 0.3 + open * 0.08, deep);
  petal((q() - 0.5) * 0.3, 0.76 + open * 0.06, 0.32 + open * 0.05, pale);
  // がく: 両わき → 手前の じゅんに かさねる。長さ・むき・色を かえる
  for (const [a, l, h, tone] of [
    [-0.56 - open * 0.24, 0.38, 0.14, ['#99a65c', '#a8745a', '#94464c']], [0.6 + open * 0.24, 0.35, 0.14, ['#8d9a52', '#9c684e', '#883e46']], [0.05 + (q() - 0.5) * 0.24, 0.4, 0.165, ['#aeb86a', '#b98a66', '#a85658']],
  ]) {
    const L = l * (0.92 + q() * 0.16);
    const pts = P(place([[-0.02, -h * 0.5], [L * 0.4, -h], [L * 0.8, -h * 0.82], [L, 0], [L * 0.8, h * 0.82], [L * 0.4, h], [-0.02, h * 0.5]], 0.06, 0, a));
    const c = P(place([[0, 0], [L, 0]], 0.06, 0, a));
    shape(ctx, pts, lgrad(ctx, c[0][0], c[0][1], c[1][0], c[1][1], tone), 'rgba(84,36,36,0.75)', 0.22);
  }
  for (const [sg, tone] of [[-1, '#6e4634'], [1, '#855642']]) {
    shape(ctx, P([[-0.08, -sg * 0.02], [-0.06, sg * 0.13], [0.06, sg * 0.15], [0.14, sg * 0.05], [0.09, -sg * 0.03]]), tone, 'rgba(50,28,20,0.7)', 0.2);
  }
}

// ---------- ブドウ（巨峰の なかま） ----------
// ふさ: かたが はって 先が ほそい 円すい（長さは はばの 1.5 ばい）。つぶは ほぼ まるく（たて 1.08 × よこ 1）、ふさの 長さの 6〜7ぶんの 1。
// 色は 黒っぽい むらさきで、白っぽい こな（ブルーム）が うすく つき、こすれた ところだけ 地の 色が 見える（つよい つやは ナスの しるしなので 出さない）。
// こなは つやの 光と まちがえない ように、左上の まるい 光では なく、つぶの ほとんどを おおう つやの ない うすい まく に して、指や となりの つぶで こすれた あとを ぬく。
// 1つずつ 大きさ・色・こなの つきかたを かえ、おくの つぶ → 手前の つぶの じゅんに 影を おとしながら かさねる（同じ 玉を ならべると ふうせんや カエルの たまごに 見える）。
// は: 3つ（〜5つ）に あさく 分かれた てのひら形で、ふちに あらい ぎざぎざ。まきひげは ふたまたに 分かれて 先が まく

const GRAPE_TONE = [
  ['#6e60a2', '#4c3a80', '#33235c', '#20133e'], ['#6a5a9c', '#483270', '#301e52', '#1e1038'], ['#7c5c8c', '#603468', '#42204e', '#2a1236'], ['#6864a4', '#423c80', '#2c2660', '#1a1640'],
];

// つぶの ならび: 円すいの おもてに 列ごとに ずらして おく。back = おくの 列（すきまから 見える くらい つぶ）
function grapeSpots(cx, y0, y1, half, r0, seed) {
  const q = seeded(seed);
  const wAt = (t) => half * (t < 0.2 ? 0.66 + 0.34 * Math.sin((t / 0.2) * (PI / 2)) : 1 - 0.82 * ((t - 0.2) / 0.8) ** 1.25);
  const list = [];
  for (const back of [true, false]) {
    const rows = 10;
    for (let j = 0; j < rows; j++) {
      const t = (j + (back ? 0.45 : 0)) / (rows - 1);
      if (t > 1) continue;
      const hw = wAt(t) * (back ? 0.92 : 1);
      const n = Math.max(1, Math.round((hw * 2.35) / (r0 * 1.62)));
      for (let k = 0; k < n; k++) {
        const f = n === 1 ? (q() - 0.5) * 0.4 : ((k + (j % 2 ? 0.28 : -0.28) * (n > 2 ? 1 : 0) + 0.5 + (q() - 0.5) * 0.3) / n) * 2 - 1;
        const phi = Math.max(-1.25, Math.min(1.25, f * 1.32));
        list.push({
          x: cx + Math.sin(phi) * hw + (t - 0.4) * 3 + (q() - 0.5) * 1.6,
          y: y0 + (y1 - y0) * t + (q() - 0.5) * 3.4 + (1 - Math.cos(phi)) * -2,
          z: (back ? -2 : 0) + Math.cos(phi) + (q() - 0.5) * 0.5,
          r: r0 * (0.88 + q() * 0.24) * (t > 0.86 ? 0.9 : 1),
          back,
        });
      }
    }
  }
  // ふさの えが 分かれる ところを かくす 上の つぶ（ないと、左右の えが かごの 持ち手に 見える）
  list.push({ x: cx + 5, y: y0 + 4.5, z: -2, r: r0, back: true, keep: true });
  list.push({ x: cx - 4, y: y0 - 5, z: 1.15, r: r0 * 1.02 }, { x: cx + 9.5, y: y0 - 3.4, z: 1.05, r: r0 * 0.94 });
  // 見分けポイント 2 の つぶ: こなの まくと、こすれて 地の 色が 見える あとの 両方が わかる 手前の つぶ
  list.push({ x: cx + 5, y: y0 + 56.5, z: 1.3, r: r0 * 1.02, full: true });
  list.sort((a, b) => a.z - b.z);
  // 手前の つぶに すっかり かくれる ものは 描かない（はやく する ため）
  const hidden = (b, i) => [...ell(b.x, b.y, b.r * 0.96, b.r, 10), [b.x, b.y]].every(([px, py]) => list.some((o, j) => j > i && Math.hypot(px - o.x, py - o.y) < o.r * 0.98));
  return list.filter((b, i) => b.keep || !hidden(b, i));
}

function grapeBunch(ctx, list, seed) {
  const q = seeded(seed);
  const grit = [];
  // 手前の つぶが おとす 影は、影を うける つぶの 中だけに 描く（白い 紙の 上に はみださない。ふさ ぜんたいの 形で 切りぬくより はやい）
  const shades = (x, y, r, i) => list.forEach((o, j) => {
    const [sx, sy] = [o.x + o.r * 0.16, o.y + o.r * 0.22];
    if (j <= i || Math.hypot(sx - x, sy - y) > r + o.r * 1.25) return;
    ctx.fillStyle = rgrad(ctx, sx, sy, o.r * 1.5, ['rgba(14,6,30,0.8)', 'rgba(14,6,30,0.5)', 'rgba(14,6,30,0)'], sx, sy, o.r * 0.8);
    const [x0, y0, x1, y1] = [Math.max(x - r, sx - o.r * 1.5), Math.max(y - r * 1.12, sy - o.r * 1.5), Math.min(x + r, sx + o.r * 1.5), Math.min(y + r * 1.12, sy + o.r * 1.5)];
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  });
  list.forEach(({ x, y, r, back, full }, i) => {
    const pick = q() < 0.2 ? 2 : [0, 1, 3][Math.floor(q() * 3)];
    const tone = GRAPE_TONE[full ? 1 : pick];
    const a = (q() - 0.5) * 0.7;
    const pts = ell(x, y, r, r * (1.04 + q() * 0.08), 16, a);
    shape(ctx, pts, rgrad(ctx, x - r * 0.3, y - r * 0.34, r * 1.5, tone, x + r * 0.05, y + r * 0.05), '#170d2c', 0.4);
    if (back) {
      shape(ctx, pts, 'rgba(18,8,38,0.6)');
      return;
    }
    // こなの つきかた: 6ぶんの 1 は ほとんど ぜんぶ、7ぶんの 1 は ほとんど とれて いる
    const u = q();
    const open = !list.some((o, j) => j > i && Math.hypot(x - o.x, y - o.y) < o.r * 0.9); // まんなかが 見えて いる つぶ だけ くわしく
    const film = full ? 0.55 : u < 0.2 ? 0.72 : u > 0.86 ? 0.16 : 0.48 + q() * 0.13;
    within(ctx, pts, () => {
      // 白い こなの まく（まんなかから ふちの 手前まで ほとんど 同じ こさ）と、うすい むら
      ctx.fillStyle = rgrad(ctx, x - r * 0.1, y - r * 0.12, r * 1.03, [film * 0.94, film * 0.97, film, film, film * 0.98, film * 0.9, film * 0.62, 0].map((v) => `rgba(202,210,236,${v})`));
      ctx.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
      if (open) glow(ctx, x + (q() - 0.6) * r * 1.1, y + (q() - 0.6) * r * 1.1, r * (0.34 + q() * 0.3), r * (0.26 + q() * 0.2), full || q() < 0.6 ? '226,232,248' : '92,78,146', film * (full ? 0.2 : 0.4));
      // まるみの かげ（右下）。となりの つぶに ふれる ふちは、まくが とどかずに 地の 色が のこる
      edgeShade(ctx, x - r * 0.18, y - r * 0.22, r, r * 1.08, '26,12,56', 0.55, 0.62, 1.26);
      // こすれて 地の 色が 見える ところ 1つ（ふちの ちかくを 指で なでた ような まがった あと。ふちの ある 形で ぬると きずに、
      // 2つ ならぶと 目に 見えるので、ぼかしを 弓なりに つなげて 1つだけ）
      if (open && !full && film < 0.62 && q() < 0.75) {
        const t = -0.9 + q() * 3.6;
        const d = r * (0.46 + q() * 0.18);
        for (let m = 0; m < 2; m++) {
          const u2 = t + m * (0.5 + q() * 0.2);
          const w = r * (m ? 0.3 + q() * 0.14 : 0.46);
          glow(ctx, x + Math.cos(u2) * d, y + Math.sin(u2) * d, w, w * 0.92, '38,20,70', 0.72);
        }
      }
      if (full) {
        // 印の つぶだけ こなを こくすると、となりから ういて 真珠や ピンポン玉に 見えた → こなの こさは となりと そろえ、右下に こすれた あとを 1つ 見せる
        glow(ctx, x + r * 0.42, y + r * 0.2, r * 0.46, r * 0.44, '38,20,70', 0.8);
        glow(ctx, x + r * 0.2, y + r * 0.52, r * 0.38, r * 0.3, '38,20,70', 0.7);
      }
      shades(x, y, r, i);
    });
    // こなの つぶつぶ（手前の つぶに かくれる ものは のぞき、さいごに まとめて 打つ）
    if (film > 0.3) {
      for (let m = 0; m < 9; m++) {
        const p = [x + (q() - 0.55) * r * 1.4, y + (q() - 0.55) * r * 1.4, 0.12 + q() * 0.16];
        if (Math.hypot(p[0] - x, p[1] - y) < r * 0.86 && !list.some((o, j) => j > i && Math.hypot(p[0] - o.x, p[1] - o.y) < o.r * 1.12)) grit.push(p);
      }
    }
    // 花の あとの 小さな 点（いくつかの つぶ だけ）
    if (i % 4 === 1) disc(ctx, x + r * (q() - 0.4) * 0.6, y + r * 0.72, 0.42, 'rgba(120,84,60,0.9)');
  });
  dotsOf(ctx, grit, 'rgba(236,240,252,0.42)');
}

// は: (x, y) = えが つく ところ、ang = まんなかの 先の むき、R = 大きさ。up・down = 左右の はばの わりあい（ねじれた は）
const GRAPE_ENV = [[0, 1], [0.2, 0.87], [0.42, 0.68], [0.62, 0.81], [0.8, 0.92], [1, 0.83], [1.24, 0.67], [1.45, 0.72], [1.64, 0.79], [1.9, 0.72], [2.2, 0.65], [2.5, 0.57], [2.8, 0.42], [3.2, 0.2]];
function grapeLeaf(ctx, x, y, ang, R, { up = 1, down = 1, tone, seed }) {
  const q = seeded(seed);
  const env = (th) => {
    let i = 0;
    while (i < GRAPE_ENV.length - 2 && GRAPE_ENV[i + 1][0] < th) i++;
    const [[a, r0], [b, r1]] = [GRAPE_ENV[i], GRAPE_ENV[i + 1]];
    return r0 + ((r1 - r0) * (th - a)) / (b - a);
  };
  const P = (list) => place(list.map((p) => [p[0], p[1] * (p[1] < 0 ? up : down), ...(p[2] ? [1] : [])]), x, y, ang, R);
  const pol = (th, r, c) => [Math.cos(th) * r, Math.sin(th) * r, ...(c ? [1] : [])];
  const tips = [0.18, 0.35, 0.58, 0.81, 1, 1.17, 1.42, 1.66, 1.9, 2.15, 2.42, 2.72];
  const side = (sg) => {
    const out = [];
    let prev = 0;
    for (const t of tips) {
      const th = t + (q() - 0.5) * 0.05;
      const big = t === 0.81 || t === 1.66;
      const no = prev + (th - prev) * (0.42 + q() * 0.12);
      out.push(pol(sg * no, env(no) * (0.86 + q() * 0.05), 1));
      // 歯の 外がわは すこし ふくらむ
      out.push(pol(sg * (no + (th - no) * 0.6), env(no) * 0.985));
      out.push(pol(sg * th, env(th) * (big ? 1.1 : 1.03 + q() * 0.05), 1));
      prev = th;
    }
    out.push(pol(sg * 2.9, 0.27), pol(sg * 2.86, 0.12));
    return out;
  };
  const pts = P([[0.02, 0, 1], ...side(-1).reverse(), pol(0, 1.05, 1), ...side(1)]);
  const [g0] = P([[0.35, 0]]);
  shape(ctx, pts, rgrad(ctx, g0[0] - R * 0.5, g0[1] - R * 0.6, R * 1.75, tone), '#274b1f', 0.5);
  within(ctx, pts, () => {
    const main = [];
    const sub = [];
    for (const [th, l] of [[0, 1], [-0.81, 0.92], [0.81, 0.92], [-1.68, 0.72], [1.68, 0.72], [-2.36, 0.5], [2.36, 0.5]]) {
      const bend = th * 0.05;
      const at = (f) => pol(th + bend * f, l * f);
      main.push(P([0, 0.35, 0.7, 1].map(at)));
      // 小さい はと つけねの 小さい 脈は 枝を すくなく
      for (const f of l < 0.6 ? [0.3, 0.58, 0.84] : R < 30 ? [0.3, 0.55, 0.8] : [0.24, 0.4, 0.56, 0.72, 0.86]) {
        for (const sg of [-1, 1]) {
          const [a, b] = at(f + (sg > 0 ? 0.05 : 0));
          const t = th + sg * (0.72 - f * 0.14);
          const m = l * (0.5 - f * 0.34);
          sub.push(P([[a, b], [a + Math.cos(t) * m * 0.55, b + Math.sin(t) * m * 0.55], [a + Math.cos(t - sg * 0.14) * m, b + Math.sin(t - sg * 0.14) * m]]));
        }
      }
    }
    // 脈の 左上は 光、右下は かげ（はの 面が 脈の あいだで ふくらんで 見える）
    const off = (list, dx, dy) => list.map((l) => l.map(([a, b]) => [a + dx, b + dy]));
    lines(ctx, off(sub, 0.9, 1), 'rgba(20,52,20,0.15)', 2, 'butt');
    lines(ctx, off(sub, -1.1, -1.2), 'rgba(236,250,200,0.15)', 2, 'butt');
    lines(ctx, off(main, 0.9, 1), 'rgba(20,52,20,0.2)', 2.2);
    lines(ctx, off(main, -1, -1.1), 'rgba(236,250,200,0.16)', 1.8);
    lines(ctx, sub, 'rgba(222,236,176,0.5)', 0.4, 'butt');
    lines(ctx, main, 'rgba(230,240,186,0.85)', 0.85);
    lines(ctx, main.map((l) => l.slice(0, 2)), 'rgba(230,240,186,0.85)', 1.3);
    const [e] = P([[0.5, 0.75 * (down < 1 ? 0.6 : 1)]]);
    glow(ctx, e[0], e[1], R * 0.6, R * 0.6, '16,46,18', 0.2);
  });
  return pts;
}

// まきひげ（ふといもとから ふたまたに 分かれ、それぞれの 先が ばねの ように まく）。
// まがりぐあいを 0 から すこしずつ 強く しながら 前へ すすめて 線を 作る（まっすぐな 足に わを つぎたすと、つなぎめに こぶが できて はりがねに 見える）。
// from = 分かれめ、ang = むき、lead = まきはじめるまでの 長さ、loops・r = まきの 数と 大きさ、turn = まく むき
function grapeTendril(ctx, root, legs) {
  const all = [root];
  for (const { from, ang, lead, loops, r, turn } of legs) {
    const total = lead * 1.6 + loops * TAU * r * 0.86;
    const n = 20 + loops * 16;
    const ds = total / n;
    const pts = [[0, 0]];
    let [px, py, th] = [0, 0, -0.35 * turn];
    for (let i = 1; i <= n; i++) {
      const sNow = i * ds;
      const k = Math.max(0, Math.min(1, (sNow - lead * 0.3) / (lead * 1.3)));
      const e = k * k * (3 - 2 * k);
      th += ((e * ds) / (r * (1 - 0.42 * (sNow / total)))) * turn;
      px += (Math.cos(th) + 0.4 * e) * ds;
      py += Math.sin(th) * ds;
      pts.push([px, py]);
    }
    all.push(place(pts, from[0], from[1], ang));
  }
  all.forEach((l, i) => stroke(ctx, l, '#4c5c22', i ? 1.7 : 2.4));
  all.forEach((l, i) => stroke(ctx, l, i ? '#a9b858' : '#a4a658', i ? 0.95 : 1.5));
}

let spots = null; // つぶの ならび（いつも 同じ なので、さいしょに 1回だけ 計算する）

const grapeVine = {
  group: 'grape', level: 1, similar: ['wisteria', 'cucumber', 'blueberry', 'figTree'],
  box: [-92, -67, 98, 56],
  draw(ctx) {
    const near = ['#a2cb68', '#6fa64a', '#4d843b', '#37682f'];
    const far = ['#8fb85c', '#619444', '#447638', '#315c2c'];
    const petiole = (pts, w = 2.3) => { stroke(ctx, pts, '#4a3a24', w); stroke(ctx, pts, '#b08a5a', w * 0.6); };
    // 右上の わかい は（すこし 横を むく）
    petiole([[60, -55], [68, -58], [76, -53]], 1.9);
    grapeLeaf(ctx, 76, -53, 0.95, 25, { up: 0.95, down: 0.62, tone: far, seed: 121 });
    // まきひげ
    grapeTendril(ctx, [[50, -52], [57, -38], [64, -22]], [
      { from: [64, -22], ang: 1.78, lead: 12, loops: 3, r: 4.6, turn: -1 },
      { from: [64, -22], ang: 0.72, lead: 11, loops: 2.6, r: 4, turn: 1 },
    ]);
    // ふさの え（わかれて つぶへ）と ふさ
    spots ??= grapeSpots(22, -29, 47, 27, 7, 131);
    const green = ['#b9c670', '#76883c'];
    stalk(ctx, [[16, -51], [21, -42], [22, -28]], [3.4, 2.8, 2.6], green, '#48551f', 0.45, 12);
    for (const [ex, ey, up] of [[4, -25, 1], [35, -25, 3.4], [13, -28, 0]]) stalk(ctx, [[20.6, -42], [(21 + ex) / 2, (-42 + ey) / 2 - up], [ex, ey]], [2.2, 1.7, 1.4], green, '#48551f', 0.4, 8);
    grapeBunch(ctx, spots, 141);
    // 大きな はの え（つるの 下がわの ふしから 出る。つるの 上に のせると 棒を おいた ように 見えるので、つるより さきに 描く）
    petiole([[-30, -54], [-37, -49], [-45, -38], [-51, -15]], 2.8);
    // つる（木に なった ちゃいろの つる。かわが たてに はがれる）
    const V = bough(ctx, [[-83, -46], [-62, -49], [-44, -53], [-30, -55], [-12, -52], [13, -52], [32, -54], [50, -54], [62, -55.4]], [6.8, 6.2, 6, 7.4, 5.4, 6.8, 4.6, 5.2, 2], { fill: ['#b48e66', '#6b472e'], edge: '#33200f', marks: 'rgba(236,212,176,0.4)', wood: ['#dcc096', '#a07a50'], seed: 151, n: 46 });
    const peel = [];
    for (let i = 3; i < 40; i += 4) {
      const f = 0.25 + ((i * 7) % 5) * 0.12;
      peel.push([i, i + 2, i + 5].map((m, k) => [V.up[m][0] + (V.down[m][0] - V.up[m][0]) * (f + k * 0.04), V.up[m][1] + (V.down[m][1] - V.up[m][1]) * (f + k * 0.04)]));
    }
    lines(ctx, peel, 'rgba(44,24,10,0.5)', 0.55);
    lines(ctx, peel.map((l) => l.map(([a, c]) => [a, c + 0.6])), 'rgba(236,206,164,0.4)', 0.5);
    // 大きな は（ふさの むかいがわ。正面）
    grapeLeaf(ctx, -51, -15, 1.68, 46, { up: 0.92, down: 0.94, tone: near, seed: 122 });
  },
};

export const SPECIES = {
  appleTree,
  mandarin,
  peachTree,
  grapeVine,
};

export const MARK_POINTS = {
  appleTree: [[64, -4, 1], [-3, -18], [-24, 15], [-56, -66]],
  mandarin: [[62, 1], [-22, 6], [-42, 24], [-37, -9]],
  peachTree: [[61.1, 15.4, 1], [-36, 4], [-38, 27], [-68, -10], null],
  grapeVine: [[24, 45, 1], [28, 28, 1], [-54, 6], [80, -8]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
// はるの 花: みと 花は いっしょに つかない ので べつの 絵に する。えだ・はこ（大きさ）は 1まいめと 同じ。
// ひなまつりの ころの モモは はが ないか、でたばかり。1まいめと 同じ 長さの はを そえると、こい ピンクの 花に そだった はで キョウチクトウや ツツジに 見えた。
// けれど はが まったく ないと まっさきに サクラと いわれる → 花と 花の あいだから、まんなかの 脈で 二つに おれた ほそい わかば（きみどりで 先が あかがね色）を
// 1ふしに 1〜2まい、ななめ 上・外へ のぞかせる（はの めと 花が いっしょに 見えるのは サクラ・ウメに ない しるし）。
// 花は えだに じかに つく（えは 1ミリ くらい）。えが 花びらの 外に 見えると サクラの しるし「ながい えの さきに はな」に なって しまう。
// 1つの ふしの 2つの 花は、はの めを はさんで えだの 上がわと 下がわに ならぶ
peachTree.alt = {
  box: [-94, -79, 103, 41], // よこは 1まいめと 同じ（画面の 上の 大きさが 同じに なる）。みが ない ぶん たてを つめる
  draw(ctx) {
    const c = resample(PEACH_BOUGH, 101);
    // えだの t（0 = ねもと 〜 1 = 先）の ところと、そこから 出る 向き（side = -1 が 上がわ・1 が 下がわ、lean = 先の ほうへの かたむき）
    const node = (t) => c[Math.round(t * 100)];
    const out = (t, side, lean) => {
      const [a, b] = [c[Math.max(0, Math.round(t * 100) - 3)], c[Math.min(100, Math.round(t * 100) + 3)]];
      return Math.atan2(b[1] - a[1], b[0] - a[0]) + side * (PI / 2 - lean);
    };
    // えだの ふち（めや つぼみは ここから 出る。inset = ふちから 内がわへ 入れる 長さ）
    const skin = (t, a, inset) => {
      const [x, y] = node(t);
      const i = t * (PEACH_THICK.length - 1);
      const j = Math.min(PEACH_THICK.length - 2, Math.floor(i));
      const h = (PEACH_THICK[j] + (PEACH_THICK[j + 1] - PEACH_THICK[j]) * (i - j)) / 2 - inset;
      return [x + Math.cos(a) * h, y + Math.sin(a) * h];
    };
    // わかば。二つおりなので むこうの はんぶんは ほそく のぞく だけ（up・down）。bend = そりかえり
    const lf = ([t, side, lean, l, w, seed, bend = 0.16]) => {
      const a = out(t, side, lean);
      const [x, y] = skin(t, a, 1);
      const p = (k, d) => [x + Math.cos(a - side * d) * l * k, y + Math.sin(a - side * d) * l * k];
      const L = peachLeaf(ctx, [[x, y], p(0.35, -bend), p(0.7, -bend * 0.4), p(1, bend)], w, 2, seed, {
        teeth: 11, depth: 0.09, veins: 5, pos: 0.38, tone: ['#cfdc84', '#a9c258', '#86a63e'], edge: '#6a7a2c', edgeW: 0.32, vein: 'rgba(240,244,196,0.7)', dark: '60,70,16', gloss: 0.1, ...(side < 0 ? { up: 1, down: 0.42 } : { up: 0.42, down: 1 }),
      });
      const [m0, m1] = [L.at(0.34, 0), L.at(1, 0)];
      shape(ctx, L.out, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['rgba(176,104,52,0)', 'rgba(176,100,50,0.34)', 'rgba(158,78,46,0.72)']));
      // つけねの めの うろこ
      shape(ctx, place([[-0.6, -1.3], [1, -1.4], [2.3, 0], [1, 1.4], [-0.6, 1.3]], x, y, a), '#8a5a42', 'rgba(50,28,20,0.7)', 0.25);
    };
    // 花 [えだの t, がわ, かたむき, えだからの きょり, 大きさ, むき]。おくの 花 → 手前の 花の じゅん
    const flowers = [
      [0.165, 1, 0.1, 11, 15.5, { rot: 0.2, s: 0.66, seed: 103 }], [0.19, -1, 0, 12.5, 17, { rot: 0.5, s: 0.96, seed: 101 }],
      [0.44, -1, 0.05, 11, 15.5, { rot: 1.15, s: 0.62, seed: 102 }], [0.405, 1, 0, 12.5, 17.5, { rot: 0.86, s: 0.97, seed: 104 }],
      [0.635, 1, 0, 11, 15, { rot: 0.72, s: 0.64, seed: 106 }], [0.65, -1, 0, 12.5, 17, { rot: 0.1, s: 0.98, seed: 105 }],
      [0.845, 1, 0, 12, 16, { rot: 0.95, s: 0.86, seed: 107 }],
    ];
    // わかば [t, がわ, かたむき, 長さ, はば, 種, そり]
    for (const l of [
      [0.3, -1, -0.1, 18, 5.6, 82, 0.05], [0.31, -1, 0.4, 28, 8, 81], [0.52, 1, 0.1, 28, 8, 84], [0.785, -1, 0.3, 25, 7.4, 85, 0.1], [0.735, 1, 0.15, 22, 6.4, 86, -0.14],
      [0.985, -1, 1.0, 21, 6.2, 91], [0.985, 1, 0.75, 26, 7, 90, -0.12],
    ]) lf(l);
    bough(ctx, PEACH_BOUGH, PEACH_THICK, { ...peachBark, seed: 67 });
    for (const [t, side, lean, r, open, seed] of [[0.055, 1, -0.1, 9.8, 0.2, 91], [0.07, -1, 0.1, 8.6, 0, 96], [0.9, -1, 0.3, 10, 0.5, 92], [0.945, -1, 0.3, 8.6, 0.1, 93]]) {
      const a = out(t, side, lean);
      const [x, y] = skin(t, a, 1);
      peachBud(ctx, x, y, a, r, open, seed);
    }
    for (const [t, side, lean, d, r, o] of flowers) {
      const a = out(t, side, lean);
      const [x, y] = node(t);
      peachFlower(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r, { face: a, ...o });
    }
  },
  marks: [[4, -14.5, -10]],
};
