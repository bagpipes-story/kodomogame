// catalog/plant13.js — しょくぶつの ずかん画: はたけ・たんぼ（v0.43.0 で 足した 4種）。部品は plant.js、作り方は plant9.js と 同じ。
// バナナと パイナップルは 南の くだもの（木では なく 大きな くさ）、ラッカセイと タマネギは 土の 上と 下を いっしょに 見せる 絵。
// 写真は 今回 ひらけなかった（あみの 設定で 見られない）ので、4種とも 文の しりょう（調べた メモ）を もとに 描いて いる（仕上げの 見なおしも 同じ）。

import { PI, trace, shape, stroke, within, rgrad, lgrad, seeded, ell, resample, snake } from '../draw.js';
import { TAU, place, leaf, soilShadow } from './plant.js';

// たくさんの みじかい 線を 1つの パスで 描く（毛・すじを 1本ずつ stroke すると おそい）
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

// なめらかな 線を なんぼんも 1つの パスで 描く（ながく まがる 線。lines の おれ線だと 大きく した とき かくばる）
function curves(ctx, list, color, w) {
  ctx.beginPath();
  for (const p of list) trace(ctx, p, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// たくさんの 小さな 多角形を 1つの パスで ぬる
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

// 2つの 色（'#rrggbb'）の あいだの 色。み 1つ・は 1まいごとに 色を すこし かえる ため
function mix(a, b, t) {
  const f = (h, i) => parseInt(h.slice(i, i + 2), 16);
  const k = Math.max(0, Math.min(1, t));
  return `#${[1, 3, 5].map((i) => Math.round(f(a, i) + (f(b, i) - f(a, i)) * k).toString(16).padStart(2, '0')).join('')}`;
}

// つつ（snake の 結果）の 中の 点。f = 0 が 光の あたる（左上の）ふち、1 が かげの ふち
function litSide(S) {
  const m = S.c.length >> 1;
  const up = S.up[m][0] + S.up[m][1] <= S.down[m][0] + S.down[m][1];
  const [a, b] = up ? [S.up, S.down] : [S.down, S.up];
  return (i, f) => [a[i][0] + (b[i][0] - a[i][0]) * f, a[i][1] + (b[i][1] - a[i][1]) * f];
}

// つつの 中の たての おび（f0〜f1。i0〜i1 の あいだ）。りんかくの 中に おさまるので 切りぬき（within）が いらない
function strip(at, i0, i1, f0, f1) {
  const a = [];
  const b = [];
  for (let i = i0; i <= i1; i++) {
    const k = Math.sin(((i - i0) / (i1 - i0)) * PI) ** 0.5; // はしは とじる
    const m = (f0 + f1) / 2;
    a.push(at(i, m + (f0 - m) * k));
    b.push(at(i, m + (f1 - m) * k));
  }
  return [...a, ...b.reverse()];
}

// まがった つつ（くき・じく・つつの は）。まがると グラデーション 1つでは 光が ずれるので、
// たての おびを 重ねて「左上が あかるく、右下が くらい」を どこでも たもつ。tone = [あかるい, ふつう, くらい, ふち]
function tube(ctx, pts, widths, tone, { n = 32, edgeW = 0.45, back = true, foot = 0.45, lite = false } = {}) {
  const S = snake(pts, widths, n);
  const at = litSide(S);
  const z = n - 1;
  // foot = はじまりの はしの 出っぱり（じめんに つく ところは 小さく して ひらたく）
  if (foot !== 0.45) S.outline[0] = [S.c[0][0] + (S.outline[0][0] - S.c[0][0]) * (foot / 0.45), S.c[0][1] + (S.outline[0][1] - S.c[0][1]) * (foot / 0.45)];
  shape(ctx, S.outline, tone[1], tone[3], edgeW);
  if (lite) { // ほそい すじは おび 1本で たりる（はやく）
    polys(ctx, [strip(at, 0, z, 0.6, 0.99)], tone[2]);
    polys(ctx, [strip(at, 0, z, 0.1, 0.42)], tone[0]);
    return { ...S, at };
  }
  polys(ctx, [strip(at, 0, z, 0.5, 0.99)], mix(tone[1], tone[2], 0.45));
  polys(ctx, [strip(at, 0, z, 0.7, 0.99)], tone[2]);
  if (back) polys(ctx, [strip(at, 0, z, 0.9, 0.99)], mix(tone[1], tone[2], 0.3)); // かげの ふちの はねかえりの 光
  polys(ctx, [strip(at, 0, z, 0.08, 0.42)], mix(tone[1], tone[0], 0.5));
  polys(ctx, [strip(at, 0, z, 0.15, 0.32)], tone[0]);
  return { ...S, at };
}

// ---------- バナナ ----------
// 1まいめは たれさがる ふさ。じく（ふとい くき）が 上から まがって 下へ たれ、みの だんが 5つ。みは つけねから 外へ 出て、
// 先が 空へ むかって そりかえる（店の バナナと 上下が ぎゃく。いちばん 大事な しるし）。角ばった すじ、先に こげちゃの ちょぼ。
// 上の だんほど 大きく きいろ、下の だんは 小さく みどり。だんの 下は はだかの じくと、あかむらさきの とがった つぼみ。
// 平らに 描くと まつぼっくりや シャンデリアに 見えるので、じくを ぐるりと かこむ みを 立体の 位置で ならべ、うしろ → 手前に 重ねる。
// ふさだけを まんなかに つるすと 左右が そろって まだ シャンデリアに 見えるので、かたがわに とめば（くさの てっぺんに さいごに 出る は。
// ほかの はより ずっと 小さい）を 1まい たらして、草の 一部だと わかる ように する

const RIPE = ['#fdec84', '#f6cf34', '#d99c14'];
const GREEN = ['#d3e07c', '#9dbd48', '#64862a'];
const AXIS = ['#cfe08e', '#8fb350', '#5c8032', '#3a5520'];

// み 1本の 芯（だんの まんなか (x0, y0) から φ の むきへ 出て 上へ まがる）。φ = 0 が 手前、±90° が 左右、180° が むこう
function fingerSpine(x0, y0, phi, { r0, L, a0, a1 }) {
  const front = Math.max(0, Math.cos(phi)) ** 2;
  const pts = [];
  let r = r0;
  let z = 0;
  const N = 10;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = a0 + (a1 - a0) * Math.min(1, t * 1.12);
    if (i) {
      r += (Math.cos(a) * L) / N;
      z += (Math.sin(a) * L) / N;
    }
    // 手前の みは つけねが みの 腹に かくれるので、まがりかどから 描く
    if (t >= front * 0.26) pts.push([x0 + r * Math.sin(phi), y0 - z + r * Math.cos(phi) * 0.16]);
  }
  return { pts, front };
}

// back = じくの むこうの み（ほとんど かくれるので、すじは はぶいて 速く）
function bananaFinger(ctx, pts, W, tone, front, dim, back, ew = 1) {
  const wide = (a, b) => (a + (b - a) * front) * W;
  // よこむきの みは つけねが ほそい え、手前の みは まるい 腹（だから 下の はしも まるい）
  const S = snake(pts, [wide(0.36, 0.5), wide(0.56, 0.86), wide(0.86, 1), W * 1.02, W * 1.02, W, W * 0.96, W * 0.84, W * 0.62, W * 0.3], 15);
  if (front) S.outline[0] = [(S.outline[0][0] + S.c[0][0]) / 2, (S.outline[0][1] + S.c[0][1]) / 2]; // 下の はしを まるく
  const at = litSide(S);
  const [a, b] = [at(7, 0), at(7, 1)];
  // つけねと、うしろの れつの みは となりの みの かげで くらい（色に まぜて、ぬる 回数を へらす）
  const T = tone.map((c, i) => (i < 3 ? mix(c, '#7a5410', dim * 0.3) : c));
  shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], [T[0], T[1], T[1], T[2]]), T[3], 0.42 * ew);
  // 角ばった 面: 光の 面・まんなか・かげの 面の 3つ（さかいに ほそい かどの すじ）
  polys(ctx, [strip(at, 1, 13, 0.08, 0.33)], 'rgba(255,253,214,0.42)');
  if (!back) polys(ctx, [strip(at, 0, 13, 0.68, 0.98)], 'rgba(134,82,8,0.2)');
  if (!back) lines(ctx, [[1, 3, 5, 7, 9, 11, 13].map((i) => at(i, 0.36)), [1, 3, 5, 7, 9, 11, 13].map((i) => at(i, 0.68))], T[4], 0.34 * ew);
  const [p, q] = [S.c[0], S.c[6]];
  polys(ctx, [[S.outline[0], ...S.up.slice(0, 7), ...S.down.slice(0, 7).reverse()]], lgrad(ctx, p[0], p[1], q[0], q[1], ['rgba(110,74,10,0.4)', 'rgba(110,74,10,0)']));
  // 先の こげちゃの ちょぼ（かれた 花の あと）
  const [e, d] = [S.c[14], S.c[12]];
  const an = Math.atan2(e[1] - d[1], e[0] - d[0]);
  polys(ctx, [place([[-W * 0.1, -W * 0.13], [W * 0.1, -W * 0.14], [W * 0.21, -W * 0.08], [W * 0.21, W * 0.08], [W * 0.1, W * 0.14], [-W * 0.1, W * 0.13]], e[0], e[1], an)], '#5c4420', '#33230e', 0.3 * ew);
}

// ふさ ぜんたい。(cx, y) = いちばん 上の だんの つけね、hands = 上から [y の ずれ, 長さ, 太さ, 1れつの みの 数, 色 0〜1（1 = みどり）]
// クイズは まっくろな かげから 見せるので、だんごとに りんかくが 出たり ひっこんだり しないと 大きな 花（カーネーション）に 見える。
// よこの みは まず まよこへ 出てから 上へ まがらせ、上の だんとの あいだを あける。
// lean = だんごとの かたむき（右が さがる 量）。ほんものの だんは じくを まわりながら つくので、ぜんぶ 水平に すると シャンデリアに 見える
function bananaBunch(ctx, cx, y, hands, seed, drawAxis, ew = 1, lean = [0, 0, 0, 0, 0]) {
  const q = seeded(seed);
  const jobs = [];
  hands.forEach(([dy, L, W, n, green], h) => {
    // だんごとに 2れつ（内がわ = 上の れつ、外がわ = 下の れつ。たがいちがい）
    for (const row of [0, 1]) {
      for (let i = 0; i < n; i++) {
        const phi = ((i + (row ? 0.5 : 0.08)) / n - 0.5) * PI * 1.36 + (q() - 0.5) * 0.16 + [-0.1, 0.13, -0.02, 0.16, -0.12][h];
        const seen = Math.cos(phi) > (h ? -0.12 : -0.4); // 下の だんの むこうがわは 上の だんに かくれて 見えない
        const side = Math.abs(Math.sin(phi)) ** 2.2; // 1 = まよこの み
        const rear = Math.max(0, -Math.cos(phi)); // すこし むこうへ 出る み。ひらきを 大きく して、手前の みの 下から 先を 出す
        const len = L * (0.88 + q() * 0.18) * (row ? 1 + side * 0.24 : 0.9 - side * 0.12);
        const g = green + (q() - 0.5) * 0.22;
        const tone = [0, 1, 2].map((c) => mix(mix(RIPE[c], GREEN[c], g), '#a87a12', q() * 0.12));
        tone.push(mix('#8a5e0c', '#46601a', g), green > 0.6 ? 'rgba(70,98,24,0.6)' : 'rgba(150,100,10,0.6)');
        // よこの 下の れつは ひらき、上の れつは つよく まがる（先が 1本ずつ はなれて 見える）
        const { pts, front } = fingerSpine(cx, y + dy + row * L * 0.12 + lean[h] * Math.sin(phi), phi, { r0: L * 0.12, L: len, a0: -0.42 + side * (row ? 0.36 : 0.52) + (q() - 0.5) * 0.18, a1: 1.6 - side * (row ? 0.72 : 0.36) - (row ? rear * 1.1 : 0) + (q() - 0.5) * 0.2 });
        // 2だんめから 下の、よこの 上の れつは はぶく（だんと だんの あいだが うまって、かげで だんが 見えなく なる）
        if (seen && !(h && !row && side > 0.7)) jobs.push({ h, row, d: Math.cos(phi), pts, W: W * (0.92 + q() * 0.16), tone, front, dim: row ? 0 : 0.5 });
      }
    }
  });
  const paint = (list) => list.sort((a, b) => b.h - a.h || a.row - b.row || a.d - b.d).forEach((j) => bananaFinger(ctx, j.pts, j.W, j.tone, j.front, j.dim, j.d < 0, ew));
  paint(jobs.filter((j) => j.d < 0.1)); // むこうがわ
  drawAxis();
  // だんの つけね（みの えが あつまる ふくらみ）。これが ないと みが じくから ういて 見える
  for (let h = hands.length - 1; h >= 0; h--) {
    const [dy, L, W, , green] = hands[h];
    const by = y + dy + L * 0.06;
    const [ca, cb, ce] = [mix('#e6cc58', '#b2cc64', green), mix('#a87c1c', '#5c7c2c', green), mix('#7c5a12', '#46601a', green)];
    shape(ctx, [[cx - L * 0.3, by - W * 0.2], [cx - L * 0.16, by - W * 0.62], [cx + L * 0.16, by - W * 0.6], [cx + L * 0.31, by - W * 0.16], [cx + L * 0.2, by + W * 0.5], [cx, by + W * 0.66], [cx - L * 0.2, by + W * 0.5]], lgrad(ctx, cx - L * 0.2, by - W * 0.4, cx + L * 0.24, by + W * 0.5, [ca, mix(ca, cb, 0.5), cb]), ce, 0.42 * ew);
    paint(jobs.filter((j) => j.h === h && j.d >= 0.1)); // 手前（下の だん → 上の だん）
  }
}

// つぼみ（おばなを つつむ 皮の かさなり）。(x, y) = じくの 先、k = 大きさ、a = かたむき。
// つやの ある しずくに すると ナスに、めくれた 皮を よこへ 出して すきまに 花を ならべると 口を あけた 鳥の 頭（くちばしと 歯）に、
// 皮の 先を ばらばらに ひらくと べつの 花（チューリップ・ハス）に 見える。だから 白い こなを ふいた つやけしの、1つに しまった しずくに して、
// めくれた 皮は じくの うしろに まっすぐ 立て（budBract。じくより 先に 描く）、花は じくを かこむ 小さな だんに する。
// ほんものも 花の たばは みの だんと 同じ つきかたで、小さな バナナの ふさに 見える（つぼみが 同じ ふさの つづきだと わかる）
function budBract(ctx, x, y, k, { a = 0.06, detail = true } = {}) {
  const P = (pts) => place(pts, x, y, a, k);
  const grad = (p0, p1, stops) => lgrad(ctx, ...P([p0])[0], ...P([p1])[0], stops);
  const ew = detail ? 1 : 0.62;
  // うちがわ（くすんだ あか）。先は とがって 左へ ながれる（まるいと 舌に 見える）
  shape(ctx, P([[-6, 2], [-10.6, -3], [-13, -9], [-12.6, -15], [-10, -21.6, 1], [-4.4, -19.4], [1.6, -15.6], [6.4, -10.4], [8.4, -4.6], [7, 2]]), grad([-8, -18], [1, 0], ['#b0586a', '#8e3c4e', '#68283c', '#46182a']), '#3a1626', 0.5 * ew);
  lines(ctx, [[[-6, 0], [-10.2, -8], [-10.4, -19]], [[-3, 0], [-6.6, -9], [-9.6, -19.6]], [[3, 0], [2, -8.4], [-6.4, -19]], [[5.4, -1], [5, -7], [-1, -16]]].map((l) => resample(P(l), 9)), 'rgba(58,14,28,0.4)', 0.34 * ew);
  // まくれた ふち（そとがわの むらさきが 見える）
  shape(ctx, P([[7, 2], [8.4, -4.6], [6.4, -10.4], [1.6, -15.6], [-4.4, -19.4], [-10, -21.6, 1], [-3, -21], [4, -17.8], [9.4, -12], [11.6, -5], [9.6, 1.4]]), grad([-3, -20], [9, -5], ['#c69ab0', '#96526e', '#6a2c48']), '#3a1626', 0.45 * ew);
}

function bananaBud(ctx, x, y, k, seed, { a = 0.06, detail = true } = {}) {
  const q = seeded(seed);
  const P = (pts) => place(pts, x, y, a, k);
  const grad = (p0, p1, stops) => lgrad(ctx, ...P([p0])[0], ...P([p1])[0], stops);
  const edge = '#3a1626';
  const rim = 'rgba(232,200,212,0.75)'; // 皮の ふちの うすい あつみ
  const ew = detail ? 1 : 0.62;
  // いちばん 中の 皮（先だけ のぞく）
  shape(ctx, P([[-6.4, 12], [-6.2, 20], [-3.8, 26.6], [0.8, 33, 1], [4.6, 26.6], [6.8, 20], [6.4, 12]]), grad([-5, 20], [6, 24], ['#b8607a', '#92405c', '#642440']), edge, 0.45 * ew);
  // かさなる 皮: 左 → 右 → 手前。先の 高さは すこしずつ ずれるが、りんかくは 1つの しずくの まま（ひらくと べつの 花に 見える）
  const bracts = [
    [[[-1, -2.4], [-7, 0.2], [-11.2, 5.6], [-12.2, 12.2], [-10.4, 19], [-6.6, 24.8], [-2.4, 29.2, 1], [2, 21], [3, 8]], ['#b88298', '#93506c', '#74344f', '#5c2540']],
    [[[1, -2.4], [7.2, 0.4], [11.2, 5.8], [12.2, 12.2], [10.9, 18.6], [7.8, 24], [4.4, 27.6, 1], [2.4, 23], [0.4, 16], [-0.6, 8]], ['#96526e', '#7c3a56', '#5c2440', '#421a2e']],
    [[[-4, -2.6], [-8.4, 2.6], [-9.2, 9.4], [-6.8, 16], [-0.8, 23.4, 1], [5.2, 18.6], [8.2, 11.4], [8, 3.6], [4, -2.6]], ['#c08ea2', '#9c5a76', '#823e5a', '#6a2c48']],
  ];
  for (const [pts, tone] of bracts) {
    const xs = pts.map((p) => p[0]);
    shape(ctx, P(pts), grad([Math.min(...xs), 6], [Math.max(...xs), 14], tone), edge, 0.5 * ew);
  }
  // 皮の たての すじ（つけね → 先へ よる）と、ふちの うすい 線
  const veins = [[-10.4, 8, -9.6, 18.6, -4, 26.6], [10.4, 8, 9.6, 17, 5.6, 25], [9.2, 11, 8, 18, 4.8, 25]].map(([x0, y0, x1, y1, x2, y2]) => P([[x0, y0], [x1, y1], [x2, y2]]));
  for (const u of [-0.8, -0.5, -0.24, 0.02, 0.28, 0.54, 0.8]) veins.push(resample(P([[u * 4, -2], [u * 8.2, 4.4], [u * 8.4, 10], [u * 5.6 - 0.2, 17], [-0.6 + u * 1, 22.4]]), 9));
  lines(ctx, veins, 'rgba(58,18,38,0.3)', 0.32 * ew);
  lines(ctx, [P([[-8.9, 4], [-8.7, 9.6], [-6.4, 15.8], [-1, 22.6]]), P([[7.9, 5], [7.8, 11.2], [4.9, 18.2], [-0.4, 22.6]]), P([[4.1, 26.6], [3.2, 24.8], [2.5, 23]])].map((l) => resample(l, 10)), rim, 0.45 * ew);
  // 白い こな（ひろく うすく。ほそい 白い すじに すると つやに 見える）
  shape(ctx, P([[-6.4, 5], [-2, 3.4], [2.4, 5], [3, 10], [0, 15.6], [-3.6, 13], [-6.8, 9]]), 'rgba(226,212,224,0.2)');
  shape(ctx, P([[-11, 9], [-9.8, 8], [-9.4, 13], [-8.6, 18], [-10.4, 15]]), 'rgba(226,212,224,0.24)');
  // 花の だん: じくを ぐるりと かこむ 2れつ。みの だんと 同じ ように 外へ 出てから 上へ そる（下へ ならべると 歯や 虫の あしに 見える）。
  // 1本ずつ 長さ・そり・太さが ちがう クリームいろの つつで、先は きいろ
  const jobs = [];
  for (const row of [0, 1]) {
    const n = detail ? (row ? 11 : 10) : (row ? 5 : 6);
    for (let i = 0; i < n; i++) {
      const phi = ((i + (row ? 0.5 : 0.1) + (q() - 0.5) * 0.7) / n - 0.5) * PI * (row ? 1.02 : 1.2);
      const side = Math.abs(Math.sin(phi));
      jobs.push({ row, phi, d: Math.cos(phi), L: (row ? 12 : 13.4) * (0.8 + q() * 0.38), a0: -0.4 + (q() - 0.5) * 0.3, a1: (row ? 1.15 : 1.5) - side * (row ? 0.75 : 0.4) + (q() - 0.5) * 0.3 });
    }
  }
  jobs.sort((m, n) => m.row - n.row || m.d - n.d);
  let pad = false;
  for (const j of jobs) {
    if (j.row && !pad) { // 花の つけねの ふくらみ（みの だんと 同じ。これが ないと 花が ういて 見える）
      pad = true;
      shape(ctx, P([[-6.4, -2.4], [-3, -4], [3, -4], [6.4, -2.4], [4.4, 0.4], [0, 1.5], [-4.4, 0.4]]), grad([-5, -3], [5, 1], ['#e8e6b4', '#c2c47c', '#8c9450']), '#6a7040', 0.36 * ew);
    }
    const w = (detail ? 2.5 : 3.3) * (0.85 + q() * 0.3);
    const { pts } = fingerSpine(0, j.row * 1.8 - 2.2, j.phi, { r0: 3, L: j.L, a0: j.a0, a1: j.a1 });
    const S = snake(P(pts), [w * 0.7 * k, w * 0.86 * k, w * 0.94 * k, w * k, w * 0.8 * k], 9);
    const [l, r] = [S.up[4], S.down[4]].sort((m, n) => m[0] - n[0]);
    const tint = mix('#fdf8e2', '#ecdcaa', q() * 0.6 + (j.row ? 0 : 0.4));
    shape(ctx, S.outline, detail ? lgrad(ctx, l[0], l[1], r[0], r[1], [mix(tint, '#ffffff', 0.4), tint, mix(tint, '#b99a58', 0.5)]) : tint, '#8a6f38', 0.34 * ew);
    // 先だけ きいろい 花びら（ふちどりを つけて とがらせると えんぴつに 見えるので、まるく、ふちは うすく）
    const e = S.c[8];
    const [ex, ey] = [e[0] - S.c[7][0], e[1] - S.c[7][1]];
    polys(ctx, [[S.up[7], S.up[8], [e[0] + ex * 0.42, e[1] + ey * 0.42], S.down[8], S.down[7], [e[0] - ex * 1.5, e[1] - ey * 1.5]]], mix('#f3cf62', '#dd9f30', q()), 'rgba(150,104,36,0.55)', 0.22 * ew);
  }
}

// は の え（つけねの がわ）: ふさの じくの うしろを とおって、右の 先で 切る。えを じくの ところで おわらせると、じくから 鳥の はねが
// 生えた ように 見える。じくの むこうへ つづけて「ふさと おなじ くさから 切りとった、べつの は」だと わかる ように する。
// えは 上が みぞに なった といの 形（切り口は Uの 字。まるい じくの 切り口と 見くらべられる）。
// 右に 出る ぶんは みじかく: じくと おなじ くらい 長いと、2本の えだを ばってんに くんだ ように 見える
function bananaPetiole(ctx) {
  const tone = ['#dbe89c', '#a9c164', '#74903f', '#46601f'];
  const S = tube(ctx, [[21.4, -69.4], [16.8, -71.8], [11.4, -74], [5, -76.4]], [7.2, 7, 6.6, 6], tone, { n: 20, edgeW: 0.45, foot: 0, lite: true });
  polys(ctx, [strip(S.at, 0, 19, 0.01, 0.17)], '#66823a'); // みぞの 中（むこうの ふちの かげ）
  curves(ctx, [[1, 5, 10, 14, 19].map((i) => S.at(i, 0.18))], '#eef4c4', 0.42); // 手前の ふち
  curves(ctx, [0.48, 0.68].map((f, k) => [2 + k * 3, 7, 11, 16].map((i) => S.at(i, f))), 'rgba(70,96,31,0.4)', 0.28);
  // じくの かげ（じくに ちかいほど こい）
  const [p, r] = [S.at(13, 0.5), S.at(5, 0.5)];
  polys(ctx, [strip(S.at, 3, 19, 0.02, 0.98)], lgrad(ctx, p[0], p[1], r[0], r[1], ['rgba(44,66,22,0.5)', 'rgba(44,66,22,0.24)', 'rgba(44,66,22,0)']));
  const [u, d] = [S.at(0, 0), S.at(0, 1)];
  const a = Math.atan2(d[1] - u[1], d[0] - u[0]);
  const face = (pts) => place(pts, S.c[0][0], S.c[0][1], a, 0.94); // 0.94 = えの はばに そろえる（大きいと ふたの ように はみだす）
  shape(ctx, face(ell(0, 0, 4.15, 1.9, 22)), '#e6ecc0', tone[3], 0.42);
  shape(ctx, face([[-3.72, -0.7, 1], [-2.5, -0.6], [-1.2, -0.34], [-0.8, 0.1], [-1.4, 0.5], [-2.5, 0.7], [-3.72, 0.7, 1]]), '#7f9a4a', tone[3], 0.3); // Uの 字の くぼみ
  curves(ctx, [face([[-2.2, 1.24], [0.6, 1.2], [2.6, 0.3], [2.2, -0.7], [0.4, -1.2], [-1.8, -1.2]])], 'rgba(90,120,50,0.5)', 0.28);
}

const bananaPlant = {
  group: 'banana', level: 1, similar: ['pineapple', 'corn', 'coconutPalm', 'strelitzia'],
  box: [-91, -94, 44, 85],
  draw(ctx) {
    const q = seeded(1303);
    // は 1まい: ふさの 左へ たれる。みの 先と はなして おく（かげで バナナの だんが かくれない ように）
    bananaPetiole(ctx);
    bananaLeaf(ctx, [[6.6, -75.4], [-10, -80.8], [-32, -83], [-53, -73], [-67, -48], [-72, -12], [-71, 20]], 19, { up: 0.9, down: 0.82, torn: 0.3, tone: ['#93c456', '#5f9e40', '#3f7c34', '#2a5727'], seed: 1341 });
    budBract(ctx, 5.4, 54, 0.88, { a: -0.08 });
    const hands = [[0, 36, 7.5, 8, 0], [19, 34, 7.1, 8, 0.03], [36.4, 30, 6.6, 7, 0.16], [51, 26, 6, 7, 0.5], [63, 21, 5.2, 6, 0.88]];
    bananaBunch(ctx, 0, -43, hands, 1301, () => {
      // じくは まがりはじめで 切る（ぐるりと まげて 描くと、かさや つえの 持ち手に 見える）
      const S = tube(ctx, [[15.4, -83.4], [8.4, -77], [2.4, -67], [0, -53], [0, -10], [0.4, 24], [3.4, 44], [6, 58]], [10.4, 10, 9.4, 8.6, 7.6, 6.4, 5.6, 5], AXIS, { n: 56, edgeW: 0.5, foot: 0 });
      // じくの 切り口（くきの とちゅうで 切った 標本。うすい 色の だえん。はばは じくと ぴったり）
      const [u, d] = [S.up[0], S.down[0]];
      const a = Math.atan2(d[1] - u[1], d[0] - u[0]);
      const face = ell(S.c[0][0], S.c[0][1], 5.2, 2.5, 18, a);
      shape(ctx, face, '#e6ecc0', AXIS[3], 0.45);
      shape(ctx, ell(S.c[0][0], S.c[0][1], 3, 1.2, 14, a), '#cfdc9c', 'rgba(90,120,50,0.5)', 0.3);
      // だんの 下の はだかの じく: 花が おちた あと（よこむきの あさい すじ。長さは ふぞろい、下の ふちが あかるい）
      const scars = [];
      for (let i = 0; i < 7; i++) {
        const j = 44.4 + i * 1.5 + q() * 0.5;
        const f0 = [0.06, 0.4, 0.16, 0.5, 0.05, 0.3, 0.1][i];
        const f1 = f0 + 0.3 + q() * 0.2;
        const m = Math.min(54, Math.round(j));
        const [p, r] = [S.at(m, f0), S.at(m, Math.min(0.96, f1))];
        scars.push([0, 0.25, 0.5, 0.75, 1].map((k) => [p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k + Math.sin(k * PI) * 0.36]));
      }
      lines(ctx, scars.map((l) => l.map(([x, y]) => [x, y + 0.55])), 'rgba(226,238,170,0.8)', 0.4);
      lines(ctx, scars, 'rgba(66,82,32,0.7)', 0.42);
    }, 1, [4, -4.4, 3.6, -3.4, 2.4]);
    bananaBud(ctx, 5.4, 54, 0.88, 1302, { a: -0.08 });
  },
};

// 大きな は 1まい（オールの 形）。pts = つけね → 先の まんなかの すじ、W = はばの はんぶん、
// up・down = 見えて いる はばの わりあい（ななめから 見ると かたがわが ほそく 見える）、torn = さけめの おおさ。
// よこの 脈に そって ふちから さける（風で さける。ヤシの はの ように はじめから 分かれては いない）
function bananaLeaf(ctx, pts, W, { up = 1, down = 1, torn = 0.6, tone, seed }) {
  const q = seeded(seed);
  const n = 41;
  const S = snake(pts, [1, 1], n);
  const prof = (t) => (t < 0.12 ? 0 : t < 0.36 ? Math.sin(((t - 0.12) / 0.24) * (PI / 2)) ** 0.7 : t < 0.7 ? 1 - 0.05 * ((t - 0.36) / 0.34) : 0.95 * Math.max(0, Math.cos((((t - 0.7) / 0.3) * PI) / 2)) ** 0.62); // t = 1 で わずかに 負に なり、点が 消えるのを ふせぐ
  const at = (t, sg, f) => { // t = すじの 位置、f = 0（すじ）〜 1（ふち）。脈は 先の ほうへ すこし かたむく
    const x = Math.max(0, Math.min(1, t)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(x));
    const k = x - i;
    const c = [S.c[i][0] + (S.c[i + 1][0] - S.c[i][0]) * k, S.c[i][1] + (S.c[i + 1][1] - S.c[i][1]) * k];
    const e = sg < 0 ? S.up[i] : S.down[i];
    const nx = (e[0] - S.c[i][0]) * 2;
    const ny = (e[1] - S.c[i][1]) * 2;
    const h = W * (sg < 0 ? up : down) * prof(t) * f;
    // 先へ かたむく 分 ＋ ふちほど 下へ たれる 分
    return [c[0] + nx * h + (S.c[i + 1][0] - S.c[i][0]) * h * 0.24, c[1] + ny * h + (S.c[i + 1][1] - S.c[i][1]) * h * 0.24 + h * f * 0.16];
  };
  for (const sg of [1, -1]) {
    const edge = [];
    const cuts = [];
    const veins = []; // よこの 脈は さけめと さけめの あいだに ひく（だから 切りぬき（within）が いらず、はやい）
    let t = 0.13;
    let long = 1; // ふちの 出っぱり。さけた ところでだけ かわる（どこでも かえると、ヤシの はや 鳥の はねの ような ぎざぎざに 見える）
    while (t < 0.97) {
      const step = 0.035 + q() * 0.075;
      const t1 = Math.min(0.985, t + step);
      edge.push(at(t + 0.006, sg, long), at((t + t1) / 2, sg, long * 1.01), at(t1 - 0.004, sg, long));
      const nv = step > 0.075 ? 3 : step > 0.05 ? 2 : 1;
      if (t > 0.15) for (let k = 0; k < nv; k++) {
        const tt = t + ((t1 - t) * (k + 0.5)) / nv;
        veins.push([at(tt, sg, 0.04), at(tt, sg, 0.5), at(tt, sg, 0.92)]);
      }
      if (t1 < 0.87 && q() < torn) {
        const depth = q() < 0.4 ? 0.12 + q() * 0.25 : 0.4 + q() * 0.4; // すじの 近くまで さけた ところと、あさい ところ
        const g = 0.012 + q() * 0.016;
        const v = at(t1 + g * 0.4, sg, depth);
        edge.push([v[0], v[1], 1]);
        cuts.push([v, at(t1, sg, depth * 0.3)]);
        t = t1 + g;
        long = 0.94 + q() * 0.1;
      } else t = t1;
    }
    // まんなかの すじに そって つけねへ もどる（まっすぐ とじると、まがった はで すじの むこうまで ぬって しまう）
    for (let k = 0; k <= 9; k++) edge.push(at(1 - k * 0.1, sg, 0));
    const lit = at(0.5, sg, 1)[1] < at(0.5, sg, 0)[1]; // 上を むく がわが あかるい
    const [a, b] = [at(0.5, sg, 0), at(0.5, sg, 1)];
    shape(ctx, edge, lgrad(ctx, a[0], a[1], b[0], b[1], lit ? [tone[1], tone[0]] : [tone[2], tone[1]]), tone[3], 0.35);
    lines(ctx, veins, lit ? 'rgba(40,96,36,0.32)' : 'rgba(210,236,170,0.28)', 0.28);
    lines(ctx, cuts, tone[3], 0.25);
  }
  // まんなかの ふとい すじ（うすい きみどり。つけねほど ふとい）
  tube(ctx, S.c.filter((_, i) => i % 4 === 0 && i < 39), [W * 0.3, W * 0.24, W * 0.17, W * 0.11, W * 0.03], ['#eef4c0', '#c6d886', '#8cab50', '#4c7030'], { n: 18, edgeW: 0.3, lite: true });
}

// 2まいめ: くさ ぜんたい。みきに 見える ところは はの つけねが まいて かさなった もの（木の 皮や えだは ない）。
// ふとく ちゃいろく すると ヤシの 木に 見えるので、高さの 1/5 より ほそく、なめらかな みどりの 筒に し、
// つけねの ふちが ななめに まきあがって そのまま はの えに なる ところを 見せる
function bananaWhole(ctx) {
  const G = 62;
  soilShadow(ctx, -26, 24, G + 3, 2.8);
  const near = ['#9ccb5e', '#69a646', '#478438', '#2c5a28'];
  const mid = ['#86ba54', '#5a963e', '#3e7834', '#285224'];
  const far = ['#6ea24a', '#4c8438', '#386c30', '#264c22'];
  const old = ['#c8a868', '#a08048', '#7c6034', '#5a4222'];
  // は: つけねから 上へ ひらく（ふんすいの 形）。ほそい はを ぐるりと たらすと ヤシの 木に 見えるので、はばを ひろく、
  // さけめを すくなく して、1まいずつ オールの 形が 見える ように はなす
  bananaLeaf(ctx, [[0, -8], [-8, -28], [-21, -46], [-38, -60], [-56, -67]], 13, { up: 1, down: 0.86, tone: far, seed: 1321, torn: 0.2 });
  bananaLeaf(ctx, [[1, -8], [11, -30], [26, -48], [44, -60], [62, -64]], 13, { up: 0.94, down: 0.92, tone: far, seed: 1322, torn: 0.22 });
  bananaLeaf(ctx, [[-1, -4], [-17, -19], [-40, -27], [-60, -22], [-75, -7]], 13, { up: 0.86, down: 1, tone: mid, seed: 1323, torn: 0.4 });
  bananaLeaf(ctx, [[2, -4], [19, -22], [42, -32], [63, -29], [79, -15]], 13, { up: 1, down: 0.76, tone: mid, seed: 1324, torn: 0.4 });
  // かれた ふるい は: みきに そって だらりと たれ、しわくちゃに おれて いる（わかい めとは はなして おく。くっつくと はたきに 見える）
  shape(ctx, [[-3, -3], [-7, -4.4], [-10.4, -1], [-12.4, 5], [-14.6, 8, 1], [-13.2, 11], [-14, 16.4, 1], [-11.4, 15.4], [-10.8, 21], [-8.6, 25, 1], [-8, 18.6], [-5.4, 20.4, 1], [-5.8, 12], [-4, 6]], lgrad(ctx, -14, 4, -4, 14, [old[0], old[1], old[2]]), old[3], 0.4);
  shape(ctx, [[-9.6, 1], [-7.6, 6], [-8.8, 12], [-7.8, 18], [-6, 12], [-6.4, 4]], 'rgba(84,58,26,0.42)');
  lines(ctx, [[[-6, -3], [-9.6, 1.6], [-10.6, 9], [-9.4, 20]], [[-11.6, 5], [-13, 8]], [[-7.6, 8], [-6.2, 17]], [[-8.6, 5], [-6.6, 8]]].map((l) => resample(l, 8)), 'rgba(74,50,22,0.55)', 0.32);
  lines(ctx, [resample([[-2, -3], [-6.4, -3.4], [-10, 1.4], [-11, 9], [-9.6, 20]], 12)], '#d8bc86', 0.8); // まんなかの すじ（は だと わかる ように）
  // ねもとの わかい め（みきの ねもとに くっついて 出て、そとへ かたむく）
  bananaLeaf(ctx, [[-12.4, G - 10], [-17.6, G - 22], [-26, G - 29]], 3.4, { tone: near, seed: 1331, torn: 0.1 });
  bananaLeaf(ctx, [[-12, G - 10], [-13.8, G - 22], [-14.4, G - 34]], 3, { up: 1, down: 0.8, tone: mid, seed: 1334, torn: 0.1 });
  tube(ctx, [[-8.4, G + 2], [-11.4, G - 8], [-13.4, G - 20]], [5, 4, 1], ['#cfe08e', '#98b856', '#648434', '#3a5520'], { n: 12, edgeW: 0.4, foot: 0.1 });
  // みきに 見える はの つけねの たば（下が すこし ふくらむ）
  const TONE = ['#dbe89c', '#a9c164', '#74903f', '#46601f'];
  const pseudo = [[[0.6, G + 3], [0, 42], [0, 14], [0.6, -9]], [14, 12.6, 11, 9.4]];
  const S = tube(ctx, ...pseudo, TONE, { n: 40, edgeW: 0.5, foot: 0.05 });
  // まんなかの は（まっすぐ 立つ）
  bananaLeaf(ctx, [[-0.6, 2], [-1.2, -26], [-5, -50], [-11, -76]], 13, { up: 1, down: 0.86, tone: near, seed: 1326, torn: 0.12 });
  bananaLeaf(ctx, [[1.6, 2], [6, -24], [13, -46], [24, -69]], 12, { up: 0.76, down: 1, tone: mid, seed: 1327, torn: 0.2 });
  // ふさと つぼみ（はの えの まんなかから 出て、よこへ まがって たれる）
  const hands = [[0, 20, 4.3, 7, 0], [10.4, 18.8, 4.1, 7, 0.05], [19.8, 16, 3.7, 6, 0.26], [27, 12.4, 3.1, 6, 0.8]];
  budBract(ctx, 34.6, 43.4, 0.42, { a: 0, detail: false });
  bananaBunch(ctx, 34, 0, hands, 1329, () => {
    tube(ctx, [[0.8, 4], [3.4, -10], [14, -18.6], [28, -16.4], [34, -5], [34, 10], [34.6, 43.4]], [5, 5, 4.8, 4.5, 4.1, 3.5, 2.6], AXIS, { n: 34, edgeW: 0.4 });
  }, 0.68, [2, -2.2, 1.8, -1.4, 0]);
  bananaBud(ctx, 34.6, 43.4, 0.42, 1331, { a: 0, detail: false });
  // 手前へ たれる は（左）
  bananaLeaf(ctx, [[-1.8, 3], [-8, -7], [-24, -11], [-42, 1], [-54, 24]], 12.4, { up: 0.84, down: 1, tone: near, seed: 1328, torn: 0.4 });
  // 手前の つけね: えの ねもとを Vの 字の ふちで つつむ（はも ふさの じくも、まいた つけねの 中から 出て くる）
  const collar = [[-10, G + 8], [-8, -2], [-5.4, -7.4, 1], [-3.2, 0.4], [0.2, 6.6, 1], [3.2, 0], [5.4, -9, 1], [8, -2], [10, G + 8]];
  within(ctx, collar, () => tube(ctx, ...pseudo, TONE, { n: 40, edgeW: 0.5, foot: 0.05 }));
  lines(ctx, [resample([[-5, -6.6], [-3.2, 0.4], [0.2, 6.6]], 10), resample([[5.2, -8], [3.2, 0], [0.2, 6.6]], 10)], TONE[3], 0.5);
  within(ctx, S.outline, () => {
    // まきついた つけねの ふち: ねもとから ななめに まきあがり、左右 かわりばんこに はの えへ つづく。ふちの 下がわに うすい かげ
    // （線どうしを まじわらせると あみの かごに 見えるので、したに かくれる ふちは うえの ふちで とめる）
    const wraps = [[[3, 1.02], [12, 0.86], [21, 0.52], [29, 0.2], [37, 0]], [[21, 0.52], [26, 0.66], [31, 0.86], [36, 1.02]], [[0, 0.62], [4, 0.44], [9, 0.18], [13, -0.02]], [[0, 0.7], [6, 0.76], [11, 0.88]]];
    wraps.forEach((w, k) => {
      const l = resample(w.map(([i, f]) => S.at(Math.min(39, Math.round(i)), f)), 14);
      const sg = k % 2 ? 1 : -1; // かげの おちる がわ
      shape(ctx, [...l, ...l.slice().reverse().map(([x, y], j, arr) => [x + sg * 2.6 * Math.sin((j / (arr.length - 1)) * PI) ** 0.6, y + 1.4])], 'rgba(62,84,30,0.3)');
      stroke(ctx, l, 'rgba(62,82,28,0.85)', 0.5);
      stroke(ctx, l.map(([x, y]) => [x - sg * 0.55, y]), 'rgba(236,244,190,0.55)', 0.35);
    });
    // ねもとの ふるい つけねだけ すこし ちゃいろ
    shape(ctx, [S.at(0, -0.1), S.at(6, -0.1), S.at(12, 0.02), S.at(8, 0.2), S.at(4, 0.5), S.at(0, 0.64)], lgrad(ctx, -7, G - 16, 0, G + 2, ['rgba(176,146,84,0.75)', 'rgba(142,108,56,0.9)']), 'rgba(84,62,26,0.7)', 0.35);
  });
  // かれて めくれた ほそい かわ（みきの ふちに そって たれ、先だけ りんかくから はなれる）
  for (const [pts, c] of [
    [[[-5.6, 22, 1], [-4.6, 32], [-5, 42], [-7.4, 50], [-10.4, 53.6, 1], [-8.4, 46], [-6.9, 36], [-6.2, 28]], 0], [[[5.8, 30, 1], [4.8, 40], [5.4, 49], [7.6, 55], [10, 57.4, 1], [8.4, 50], [7, 42], [6.4, 35]], 1],
  ]) {
    shape(ctx, pts, lgrad(ctx, pts[0][0], pts[0][1], pts[4][0], pts[4][1], c ? ['#a69052', '#8a6636'] : ['#c2ac68', '#9c7a42']), '#5e4622', 0.35);
    stroke(ctx, [[(pts[1][0] + pts[7][0]) / 2, pts[1][1] - 2], [(pts[2][0] + pts[6][0]) / 2, pts[2][1] - 3], [(pts[3][0] + pts[5][0]) / 2, pts[3][1] - 1]], 'rgba(84,60,26,0.5)', 0.3);
  }
}

// ---------- パイナップル ----------
// じめんから ぐるりと ひろがる けんの ような は（はいみどり・かたい・まんなかが みぞ・ふちに 小さな とげ）の まんなかに、
// ふとい みじかい くきが 立ち、みが 1つ。みは たるの 形で、六角の 目が らせんに ならぶ。てっぺんに かんむりの は。
// 目を 同じ 大きさの うろこで 重ねると まつぼっくりに、ますめに すると しゅりゅうだんに 見える。らせんの ならび（5・8・13 本の すじ）を
// たるの 面に まきつけて、左右と 上下の はしの 目が ほそく 小さく 見える ように する

const GOLDEN = PI * (3 - Math.sqrt(5)); // となりの 目までの 角度（ほんものの パイナップルも この 角度で ならぶ）

// 目 1つの 六角の 形（中心からの ずれ）。となりの 目（5つ・8つ・13 さきの 目）との まんなかの 線で かこむと、すきまなく ならぶ
function eyeHexagon(R, H, N) {
  const near = (k) => {
    let t = (k * GOLDEN) % TAU;
    if (t > PI) t -= TAU;
    return [t * R, (k * H) / N];
  };
  const [a, b, c] = [near(5), near(8), near(13)];
  const neg = (p) => [-p[0], -p[1]];
  const ring = [a, c, b, neg(a), neg(c), neg(b)];
  return ring.map((p, i) => {
    const r = ring[(i + 1) % 6];
    const d = 2 * (p[0] * r[1] - p[1] * r[0]);
    const pp = p[0] ** 2 + p[1] ** 2;
    const rr = r[0] ** 2 + r[1] ** 2;
    return [(r[1] * pp - p[1] * rr) / d, (p[0] * rr - r[0] * pp) / d];
  });
}

function pineappleFruit(ctx, cx, cy, R, H, seed) {
  const q = seeded(seed);
  const N = 84;
  const hex = eyeHexagon(R, H, N);
  const half = (v) => R * Math.max(0, 1 - Math.min(1, Math.abs(v)) ** 3.2) ** 0.42 * (1 + v * 0.05); // 下が すこし ふとい たる
  const at = (th, v, out = 0) => [cx + (half(v) + out) * Math.sin(th), cy + (v * H) / 2 + half(v) * Math.cos(th) * 0.13]; // すこし 上から 見る
  const body = [];
  for (let i = 0; i <= 14; i++) body.push(at(-PI / 2, -1 + (2 * i) / 14));
  for (let i = 14; i >= 0; i--) body.push(at(PI / 2, -1 + (2 * i) / 14));
  // 目と 目の あいだの みぞ（下地）
  shape(ctx, body, lgrad(ctx, cx - R, 0, cx + R, 0, ['#9a6a1c', '#7c5016', '#5a3810']), '#5a3a12', 0.5);
  const tips = [];
  const fibers = [];
  const edgeTips = [];
  const lights = [[], [], []];
  const bracts = [];
  const eyes = [];
  for (let i = 0; i < N; i++) {
    let th = (i * GOLDEN) % TAU;
    if (th > PI) th -= TAU;
    if (Math.abs(th) > PI * 0.56) continue;
    eyes.push([th, -1 + (2 * (i + 0.5)) / N]);
  }
  for (const [th, v] of eyes) {
    const k = 0.9 + q() * 0.05;
    // E(x, y) = 目の 中の 点（x, y は 目の 中心からの ずれ）を たるの 面へ
    const E = (x, y) => at(Math.max(-PI * 0.52, Math.min(PI * 0.52, th + x / R)), Math.max(-0.995, Math.min(0.995, v + (y * 2) / H)));
    const cell = hex.map(([x, y]) => E(x * k, y * k));
    // 色: 下は だいだい、まんなかは こがね、上は すこし みどり。1つずつ ちがう
    const j = v + (q() - 0.5) * 0.34;
    const base = j > 0 ? mix('#f6bc34', '#ea8c22', j * 1.05) : mix('#f6bc34', '#b8b048', (-j) ** 1.6 * 0.95);
    const sh = Math.max(0, Math.sin(th)) ** 2 * 0.42 + Math.max(0, -Math.sin(th)) ** 3 * 0.16 + Math.max(0, v - 0.55) * 0.3;
    shape(ctx, cell, mix(base, '#7a4210', sh), 'rgba(96,58,14,0.75)', 0.35);
    // ふくらみの 光（左上）と、下がわの かれた 皮（はばの ひろい うろこ。先は 上を むき、ほそい とげに なる）
    lights[th > 0.9 ? 0 : sh > 0.12 ? 1 : 2].push([E(-3.5, -0.4), E(-2.6, -2.2), E(-0.4, -3.4), E(1.5, -2.7), E(0.2, -2.1), E(-1.8, -1.2)]);
    const w = 0.86 + q() * 0.26;
    const up = -0.9 - q() * 0.9;
    const lean = (q() - 0.5) * 1.1;
    const bract = mix(mix('#e0a244', '#c9b27c', q() * 0.75), '#6a3c12', sh * 0.9);
    bracts.push([[E(-3.6 * w, 1.9), E(-1.7, 0.7), [...E(lean * 0.6, up), 1], E(1.8, 0.6), E(3.6 * w, 1.6), E(2.3, 3.2), E(0, 4), E(-2.4, 3.3)], bract]);
    fibers.push([E(-1.8 * w, 2.6), E(-0.6, 1), E(lean * 0.5, up + 0.6)], [E(1.8 * w, 2.5), E(0.7, 1), E(lean * 0.5, up + 0.6)]);
    tips.push([E(-0.62, up + 1.7), E(-0.3 + lean * 0.7, up - 0.2), E(lean * 1.2, up - 1.5 - q() * 0.8), E(0.34 + lean * 0.6, up), E(0.66, up + 1.7)]);
    if (Math.abs(th) > 1.18 && Math.abs(v) < 0.86) {
      // よこから 見た とげ（りんかくが すこし でこぼこに なる）
      const s = Math.sign(th);
      edgeTips.push([at(s * 1.5, v + 0.06, -0.6), at(s * 1.5, v - 0.03, 0.6), at(s * 1.5, v - 0.07, 0.6 + q() * 0.7), at(s * 1.5, v - 0.05, -0.4)]);
    }
  }
  // 光は 3だんに まとめて 1回ずつ ぬる（目ごとに ぬると おそい）
  lights.forEach((list, i) => {
    ctx.beginPath();
    list.forEach((p) => trace(ctx, p));
    ctx.fillStyle = ['rgba(255,248,206,0.16)', 'rgba(255,248,206,0.38)', 'rgba(255,248,206,0.5)'][i];
    ctx.fill();
  });
  for (const [p, c] of bracts) shape(ctx, p, c, 'rgba(120,72,24,0.55)', 0.25);
  lines(ctx, fibers, 'rgba(110,64,20,0.4)', 0.22);
  polys(ctx, tips, '#6e4418', 'rgba(60,34,10,0.5)', 0.18);
  polys(ctx, edgeTips, '#8a5c22', 'rgba(70,40,12,0.7)', 0.25);
  // たるの まるみ（左上の 光・右の かげ・右はしの はねかえり）
  shape(ctx, body, lgrad(ctx, cx - R, cy - R * 0.4, cx + R, cy + R * 0.4, ['rgba(255,244,190,0.05)', 'rgba(255,244,190,0.24)', 'rgba(255,240,180,0)', 'rgba(96,48,6,0.2)', 'rgba(96,48,6,0.34)', 'rgba(150,90,20,0.16)']));
  return { at, half };
}

// けんの 形の は 1まい（pts = つけね → 先）。まんなかが みぞに なるので、光の がわと かげの がわの 2色に 分かれる
function swordLeaf(ctx, pts, W, tone, { seed = 1, teeth = 0, n = 16, base = null, dry = false } = {}) {
  const q = seeded(seed);
  const S = snake(pts, [W * 0.92, W, W * 0.94, W * 0.84, W * 0.7, W * 0.52, W * 0.3, 0.1], n);
  const at = litSide(S);
  if (teeth) {
    // ふちの 小さな とげ（先の ほうへ かたむく。大きさ・間は ふぞろい）
    // さきの ほうの 1/3 に まばらに、ほかは たまに 1本（びっしり ならべると アロエに 見える）
    const t = [];
    for (const [e, o] of [[S.up, S.down], [S.down, S.up]]) for (let i = 4; i < n - 3; i++) {
      if (q() > (i > n * 0.6 ? 0.5 : 0.07)) continue;
      const dx = e[i][0] - o[i][0];
      const dy = e[i][1] - o[i][1];
      const d = Math.hypot(dx, dy) || 1;
      const l = teeth * (0.7 + q() * 0.6);
      const f = q() * 0.6;
      const b = [e[i][0] + (e[i + 1][0] - e[i][0]) * f, e[i][1] + (e[i + 1][1] - e[i][1]) * f];
      const c = [e[i][0] + (e[i + 1][0] - e[i][0]) * (f + 0.34), e[i][1] + (e[i + 1][1] - e[i][1]) * (f + 0.34)];
      const g = [e[i][0] + (e[i + 1][0] - e[i][0]) * (f + 0.62) + (dx / d) * l, e[i][1] + (e[i + 1][1] - e[i][1]) * (f + 0.62) + (dy / d) * l];
      t.push([b, g, c]);
    }
    polys(ctx, t, '#80795a', '#6b6048', 0.22);
  }
  shape(ctx, S.outline, tone[1], tone[3], 0.42);
  const z = n - 2;
  const mid = 0.5 + (q() - 0.5) * 0.12;
  polys(ctx, [strip(at, 0, z, mid, 0.99)], tone[2]);
  polys(ctx, [strip(at, 0, z, 0.06, 0.3)], tone[0]);
  polys(ctx, [strip(at, 1, z - 1, mid - 0.05, mid + 0.06)], mix(tone[0], '#ffffff', 0.25)); // みぞの そこの うすい すじ
  if (base) {
    const [p, r] = [S.c[0], S.c[Math.round(n * 0.4)]];
    shape(ctx, S.outline, lgrad(ctx, p[0], p[1], r[0], r[1], [base, base.replace(/[\d.]+\)$/, '0)')]));
  }
  if (dry) { // かれて ちゃいろに なった 先
    const k = Math.round(n * 0.74);
    const [p, r] = [S.c[k], S.c[k + 2]];
    shape(ctx, [...S.up.slice(k), S.c[n - 1], ...S.down.slice(k).reverse()], lgrad(ctx, p[0], p[1], r[0], r[1], ['rgba(176,138,84,0)', 'rgba(170,130,76,0.95)']));
  }
  return S;
}

// かぶから 出る は の 芯。φ = むき（0 が 手前）、e0 = つけねの 立ちかた、droop = 先へ いくほど ねる 量、el = 見おろす 角度
function rosetteSpine(cx, cy, phi, L, e0, droop, el, r0 = 2) {
  const pts = [];
  let r = r0;
  let z = 0;
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    const a = e0 - droop * t * t;
    if (i) {
      r += (Math.cos(a) * L) / 7;
      z += (Math.sin(a) * L) / 7;
    }
    pts.push([cx + r * Math.sin(phi), cy - z * Math.cos(el) + r * Math.cos(phi) * Math.sin(el)]);
  }
  return pts;
}

// 手前へ つきでる は（ちぢんで、はばが ひろく みじかく 見える）。まんなかの みぞが よく 見える。
// root = つけねの かげの 色と こさ。かぶの まんなかから こちらへ のびる は は、つけねを かぶの まんなかの 暗がり（ROOT）と 同じ 色に して
// とけこませる（つけねに ふちや 切れこみが 見えると、ちぎった はを のせた ように 見える）
const ROOT = '48,74,58';
function frontSword(ctx, pts, W, tone, root = ['rgba(40,62,44,0.5)', 'rgba(40,62,44,0)']) {
  const S = snake(pts, [W * 0.9, W, W * 0.92, W * 0.72, W * 0.42, 0.1], 16);
  const at = litSide(S);
  shape(ctx, S.outline, tone[1], tone[3], 0.42);
  polys(ctx, [strip(at, 0, 14, 0.52, 0.97)], tone[2]);
  polys(ctx, [strip(at, 0, 14, 0.06, 0.34)], tone[0]);
  polys(ctx, [strip(at, 1, 14, 0.45, 0.55)], mix(tone[0], '#ffffff', 0.3));
  const [p, r] = [S.c[0], S.c[8]];
  shape(ctx, S.outline, lgrad(ctx, p[0], p[1], r[0], r[1], root));
}

const SWORD = ['#b6cdb0', '#86a78a', '#5d8068', '#33503f'];
const SWORD_FAR = ['#8fac90', '#678a70', '#4a6b58', '#2c4738'];

const pineapple = {
  group: 'pineapple', level: 1, similar: ['bananaPlant', 'corn', 'aloe'],
  box: [-81, -62, 81, 56],
  draw(ctx) {
    const q = seeded(1351);
    const BY = 42; // かぶの まんなか（はの つけね）
    soilShadow(ctx, -46, 46, BY + 8, 4.6);
    const tint = (t) => t.map((c, i) => (i < 3 ? mix(c, q() < 0.35 ? '#a88078' : '#7fae74', q() * 0.28) : c));
    // [φ（度。0 が 手前）, 長さ, 立ちかた（度）, たれ（度）, はば]。ほそく 長く かたい けんの 形（みじかく ふとく すると アロエに 見える）
    const back = [
      [168, 62, 78, 22, 6.2], [-160, 60, 76, 26, 6.2], [140, 74, 66, 30, 6.6], [-138, 78, 68, 28, 6.6], [122, 86, 56, 36, 7], [-120, 84, 54, 38, 7],
      [104, 88, 46, 36, 7.2], [-106, 90, 44, 40, 7.2], [94, 84, 33, 30, 7.2], [-92, 86, 34, 34, 7.2],
    ];
    // 左右を おなじに すると ちょうネクタイを 重ねたように 見えるので、むき・長さ・たれかたを 左右で かえ、
    // まんなかで 2まいが つきあわない ように 手前へ のびる は（ちぢんで 見える）で つなぎめを かくす
    const front = [
      [82, 86, 24, 24, 7.2], [-77, 78, 19, 28, 7.2], [68, 64, 50, 70, 6.6], [-64, 72, 41, 78, 6.8], [61, 70, 17, 30, 7], [-54, 76, 25, 50, 7],
      [44, 66, 24, 52, 6.8], [-35, 56, 30, 64, 6.6], [-49, 33, 60, 40, 5.6], [29, 44, 30, 60, 6.6],
    ];
    const sword = ([phi, L, e, d, W], tone) => swordLeaf(ctx, rosetteSpine(0, BY, (phi * PI) / 180 + (q() - 0.5) * 0.1, L * (0.95 + q() * 0.1), (e * PI) / 180, (d * PI) / 180, 0.36), W * (0.92 + q() * 0.16), tint(tone), { seed: 1452 + Math.round(phi), teeth: Math.abs(phi) > 50 ? 0.42 : 0, base: 'rgba(40,62,44,0.42)', dry: phi === -64 || phi === 122 });
    for (const b of back) sword(b, SWORD_FAR);
    // みを ささえる ふとい くきと、くきの 小さな は（高さを ずらして 3まい）
    for (const [y, phi, L, e, W] of [[24, 98, 20, 44, 4.4], [22, -84, 15, 56, 4]]) {
      swordLeaf(ctx, rosetteSpine(0, y, (phi * PI) / 180, L, (e * PI) / 180, 0.4, 0.3, 2.6), W, tint(SWORD), { seed: 1480 + phi, n: 12 });
    }
    tube(ctx, [[0, BY - 4], [0.4, 30], [0, 14]], [8, 7.4, 8], ['#c4d49a', '#93ac6c', '#647e4c', '#3c5030'], { n: 14, edgeW: 0.45 });
    const inner = tint(SWORD);
    for (const f of front) sword(f, SWORD);
    // かぶの まんなかの 暗がり: くきも はも ここから 出る
    ctx.fillStyle = rgrad(ctx, 1, 37.6, 8, [`rgba(${ROOT},1)`, `rgba(${ROOT},0.9)`, `rgba(${ROOT},0)`]);
    ctx.fillRect(-7, 29.6, 16, 16);
    // こちらへ のびる 2まい（長さと むきを かえる）: 暗がりから 出て、まがった ところが いちばん あかるく、手前へ たれる
    const root = [`rgba(${ROOT},1)`, `rgba(${ROOT},0.6)`, `rgba(${ROOT},0.12)`, `rgba(${ROOT},0)`];
    frontSword(ctx, [[3.4, 37], [6.8, 41], [10.8, 45.2], [16, 49.6]], 5.8, tint(SWORD), root);
    frontSword(ctx, [[-1, 36.4], [-3.2, 42.4], [-6.2, 49], [-10.8, 56]], 7.6, tint(SWORD), root);
    // くきに そって 立つ 内がわの は（2まいの つけねの 上に かさなり、これも 暗がりから 出る）
    frontSword(ctx, [[0, 39.4], [-1, 31.4], [-2.8, 23.6], [-6, 17]], 5.4, inner, root);
    pineappleFruit(ctx, 0, -8, 17.4, 50, 1390);
    // かんむりの は: そとがわは みじかく そりかえり、まんなかは 立つ。むこう → 手前
    const crown = [];
    for (let i = 0; i < 28; i++) {
      const u = i / 28;
      let phi = (i * GOLDEN + 0.4) % TAU;
      if (phi > PI) phi -= TAU;
      if (u < 0.6 && Math.abs(phi) < 0.6) phi = (phi < 0 ? -1 : 1) * (0.6 + Math.abs(phi)); // まっすぐ こちらを むく は は まるまって 見えるので よける
      crown.push([phi, 13 + u * 18 + q() * 3.4, 0.5 + u * 1.02, 0.9 - u * 0.7, 4.8 - u * 1.1, u]);
    }
    crown.sort((a, b) => (Math.cos(a[0]) < 0 ? 0 : 1) - (Math.cos(b[0]) < 0 ? 0 : 1) || (Math.cos(a[0]) < 0 ? a[5] - b[5] : b[5] - a[5]));
    for (const [phi, L, e, d, W] of crown) {
      swordLeaf(ctx, rosetteSpine(0, -31, phi, L, e, d, 0.3, 1.6), W, tint(Math.cos(phi) < 0 ? SWORD_FAR : SWORD), { seed: 1500 + Math.round(phi * 7), n: 10, base: Math.cos(phi) < 0 ? null : 'rgba(40,62,44,0.4)' });
    }
    // まんなかの みじかい は 1まいで、いちばん 下の 2まいの つなぎめを かくす
    frontSword(ctx, [[0.2, -31], [0.8, -35], [2, -39.6], [4.6, -44.6]], 4.7, tint(SWORD));
  },
};

// ---------- ラッカセイ ----------
// 土の 上と 下を いっしょに 見せる 絵。花が さいた あと、ほそい え（子房柄）が 下へ のびて 土に もぐり、その 先に さやが できる。
// だから さやは「ね」では なく、上の くきから おりて くる えの 先に つける（ジャガイモは 土の 中の くきの 先、サツマイモは ね）。
// えが 土へ 入る ところが よく 見える ように、くきと 土の 線の あいだを あける。はは かならず 4まい 1くみ（先の 1まいは ない）

// 土の 線（plant9.js と 同じ うすい 帯）
function soilBand(ctx, x0, x1, y, color = 'rgba(150,112,72,0.42)', h = 3.2) {
  const top = [];
  const bot = [];
  for (let i = 0; i <= 16; i++) {
    const x = x0 + (i / 16) * (x1 - x0);
    top.push([x, y + Math.sin(i * 1.7) * 0.7]);
    bot.push([x, y + h + Math.sin(i * 2.3 + 1) * 0.9]);
  }
  shape(ctx, [...top, ...bot.reverse()], color);
}

// は 1くみ（pts = えの 芯。くき → 先）。先と、その すこし 手前に 2まいずつ むかいあう。
// えは くきより 先に（peanutPetiole）描いて つけねを くきに かくし、はは くきの あとに 描く（えを くきの 上に のせると つぎたした 管に 見える）
function peanutPetiole(ctx, c) {
  stroke(ctx, c, '#4a7430', 1.5);
  stroke(ctx, c, '#a4c668', 0.8);
}
function peanutLeaf(ctx, c, size, seed, tone, squash = 1) {
  const q = seeded(seed);
  const ang = (i) => Math.atan2(c[Math.min(14, i + 1)][1] - c[i - 1][1], c[Math.min(14, i + 1)][0] - c[i - 1][0]);
  // [芯の 位置, ひらき, 大きさ]: 手前の 対は よこへ、先の 対は ななめ前へ。
  // 4まいが 1つの 点から 出て まるいと よつばの クローバーに 見えるので、対と 対の あいだの えを 見せ、すこし ながい まるに する
  for (const [i, open, k] of [[7, 1.2, 0.94], [14, 0.6, 1]]) for (const sg of [-1, 1]) {
    const a = ang(i) + sg * (open + (q() - 0.5) * 0.24);
    const l = size * k * (0.92 + q() * 0.16);
    const L = leaf(ctx, c[i][0], c[i][1], a, l, l * (0.52 + q() * 0.07) * squash, {
      pos: 0.58, tip: 0, round: 0.62, edgeW: 0.45, bend: sg * (0.03 + q() * 0.08), flip: sg, fill: tone, edge: '#2f5a26', vein: null,
    });
    // よこの 脈は 先の 手前で おわらせる（先まで 入れると、さいごの 対が くっついて わに 見える）
    lines(ctx, [0.1, 0.23, 0.36, 0.49, 0.61].flatMap((t) => [-1, 1].map((v) => [L.at(t, 0), L.at(t + 0.08, v * 0.46), L.at(t + 0.17, v * 0.88)])), 'rgba(222,240,184,0.42)', 0.3);
    lines(ctx, [[0, 0.2, 0.4, 0.6, 0.8, 0.95].map((t) => L.at(t, 0))], 'rgba(226,242,190,0.62)', 0.5);
  }
}

const PEA_NEAR = ['#a6d068', '#74ad48', '#4d883a'];
const PEA_MID = ['#8fbe5a', '#639c44', '#457d38'];
const PEA_FAR = ['#74a64c', '#50863c', '#3a6c34'];

// 花（マメの 花 = ちょうの ような 形）を ななめ よこから: うしろに 立つ まるい 大きな 花びら（旗）と、そこから 前へ つきでて
// 2まいが ぴったり 合わさる 花びら（つばさ）。正面から 描いて 下に 2まい ならべると パンジーに 見える。
// face = つきでる むき（1 = 右、-1 = 左）
function peanutFlower(ctx, x, y, r, tilt, face = 1) {
  const P = (pts) => place(pts.map(([u, v, c]) => (c ? [u * face, v, c] : [u * face, v])), x, y, tilt, r);
  // がく（つつの 先の みどりの うけざら）
  shape(ctx, P([[-0.36, 0.1], [-0.5, 0.42], [-0.16, 0.66], [0.2, 0.62], [0.36, 0.3], [0.1, 0.06]]), '#8fb454', '#4f7a30', 0.35);
  // 旗: はばの ほうが ひろい まる。上の まんなかが すこし へこみ、うしろへ そる（左右で 見える はばが ちがう）
  const flag = P([[0.1, 0.34], [-0.42, 0.28], [-0.92, 0], [-1.16, -0.46], [-1, -0.92], [-0.58, -1.18], [-0.16, -1.16], [0.04, -1.04], [0.24, -1.14], [0.6, -1.02], [0.8, -0.62], [0.68, -0.14], [0.36, 0.22]]);
  shape(ctx, flag, rgrad(ctx, ...P([[0.1, 0.08]])[0], r * 1.4, ['#ef921c', '#f8ba26', '#fbd034', '#fde062', '#fde67c']), '#b07808', 0.4);
  // だいだいの すじは つけねの 近くだけ、ほそく（ふとく 長くすると 貝がらに 見える）
  lines(ctx, [-1.25, -0.92, -0.6, -0.3, 0, 0.32].map((a, i) => P([[0.06 + Math.sin(a) * 0.12, 0.02 - Math.cos(a) * 0.1], [Math.sin(a) * 0.4, -0.02 - Math.cos(a) * 0.36], [Math.sin(a) * (0.7 + (i % 2) * 0.12), -0.02 - Math.cos(a) * (0.66 + (i % 2) * 0.12)]])), 'rgba(198,86,10,0.5)', 0.24);
  shape(ctx, P([[0.04, -1.04], [-0.02, -0.7], [0.02, -0.3], [0.1, -0.3], [0.1, -0.7]]), 'rgba(176,104,4,0.28)'); // まんなかの おりめ
  // つばさ: むこうの 1まいが すこし のぞき、手前の 1まいが かぶさる。旗と おなじ 黄色で ななめ下へ つきだす
  // （だいだい色で まよこへ 出すと あひるの くちばしに 見える）
  const F = (pts) => P(place(pts, 0.02, 0.02, 0.62));
  shape(ctx, F([[0.02, -0.12], [0.4, -0.46], [0.92, -0.46], [1.24, -0.14], [1.2, 0.2], [0.6, 0.2]]), '#eeb02a', '#a86c06', 0.35);
  const wing = F([[-0.02, 0.1], [0.2, -0.22], [0.64, -0.32], [1.08, -0.14], [1.28, 0.22], [1.08, 0.52], [0.66, 0.58], [0.24, 0.42]]);
  shape(ctx, wing, lgrad(ctx, ...F([[0.9, -0.5]])[0], ...F([[0.5, 0.66]])[0], ['#ffeb8c', '#fdd546', '#f0b428']), '#a86c06', 0.42);
  lines(ctx, [F([[0.1, 0.08], [0.5, -0.1], [1, -0.04]]), F([[0.12, 0.16], [0.56, 0.12], [1.1, 0.18]]), F([[0.16, 0.26], [0.54, 0.34], [0.94, 0.4]])], 'rgba(196,118,8,0.4)', 0.24);
}

// まよこから 見た 花: 旗は はばが 半分に ちぢんで 見え、まっすぐ 立って 先だけ うしろへ そる。つばさは 前の ななめ下へ つきでる
// （旗を うしろへ たおすと、つばさと つながって バナナや エビに 見える）
function peanutFlowerSide(ctx, x, y, r, tilt, face = 1) {
  const P = (pts) => place(pts.map(([u, v, c]) => (c ? [u * face, v, c] : [u * face, v])), x, y, tilt, r);
  shape(ctx, P([[-0.36, 0.06], [-0.42, 0.4], [-0.1, 0.66], [0.24, 0.52], [0.3, 0.16], [0, 0]]), '#8fb454', '#4f7a30', 0.3);
  // 旗の うらがわ（こい 色）と、おもての ほそく 見える ところ
  shape(ctx, P([[0.04, 0.3], [-0.36, 0.06], [-0.6, -0.42], [-0.7, -0.88], [-0.82, -1.18], [-0.62, -1.44], [-0.1, -1.4], [0.32, -0.98], [0.4, -0.46], [0.3, 0.06]]), lgrad(ctx, ...P([[-0.7, -0.6]])[0], ...P([[0.3, -0.7]])[0], ['#e09a1a', '#f3ba2c', '#fbd23e']), '#a86c06', 0.36);
  shape(ctx, P([[0.2, 0.02], [-0.06, -0.4], [-0.18, -0.9], [-0.44, -1.32], [-0.06, -1.28], [0.26, -0.94], [0.33, -0.46], [0.27, 0]]), '#fde580');
  curves(ctx, [P([[0.18, -0.06], [0.04, -0.46], [-0.02, -0.84]]), P([[0.22, -0.1], [0.18, -0.5], [0.12, -0.9]])], 'rgba(198,86,10,0.5)', 0.22);
  const F = (pts) => P(place(pts, 0.04, 0.02, 0.44));
  shape(ctx, F([[-0.02, 0.1], [0.2, -0.24], [0.66, -0.36], [1.12, -0.2], [1.36, 0.14], [1.2, 0.46], [0.74, 0.54], [0.26, 0.4]]), lgrad(ctx, ...F([[0.7, -0.4]])[0], ...F([[0.5, 0.6]])[0], ['#ffeb8c', '#fdd546', '#eeae22']), '#a86c06', 0.36);
  curves(ctx, [F([[0.1, 0.08], [0.54, -0.12], [1.08, -0.02]]), F([[0.14, 0.18], [0.6, 0.12], [1.14, 0.2]])], 'rgba(196,118,8,0.42)', 0.22);
}

// しぼんだ 花: 1日で とじて かれた ちゃいろっぽい きいろに なり、しわに なって たれる（この 花の つけねから、つぎに えが のびる）。
// あざやかな だいだいに すると、小さい 絵で 虫や つめに 見えるので、かわいた 花びらの くすんだ 色に する
function peanutFlowerFaded(ctx, x, y, r, tilt, face = 1) {
  const P = (pts) => place(pts.map(([u, v, c]) => (c ? [u * face, v, c] : [u * face, v])), x, y, tilt, r);
  shape(ctx, P([[0, -0.06], [0.4, -0.18], [0.86, 0.02], [1.22, 0.42], [1.5, 0.98], [1.44, 1.42, 1], [1.2, 1.24], [1.08, 1.56, 1], [0.86, 1.2], [0.6, 1.3, 1], [0.5, 0.86], [0.2, 0.46]]), lgrad(ctx, ...P([[1, 0]])[0], ...P([[0.4, 1]])[0], ['#e8bd62', '#cf9440', '#a26a2c']), '#7a4d1c', 0.35);
  curves(ctx, [P([[0.2, 0.06], [0.7, 0.34], [1.02, 0.8], [1.2, 1.2]]), P([[0.24, 0.24], [0.62, 0.6], [0.84, 1.14]]), P([[0.6, 0], [1.04, 0.4], [1.34, 1]])], 'rgba(132,60,10,0.5)', 0.26);
  shape(ctx, P([[-0.26, -0.18], [0.06, -0.34], [0.42, -0.16], [0.54, 0.16, 1], [0.24, 0.12], [0.2, 0.46, 1], [-0.06, 0.24]]), '#94b45c', '#4f7a30', 0.3);
}

// さや 1つ。(x, y) = えの つく はし、ang = のびる むき、L = 長さ、W = いちばん ふとい ところ。
// りんかくは 2つの まめの ふくらみ ＋ まんなかの くびれ ＋ 先の 小さな くちばし。ひょうめんは たての うねと よこの さんが 作る あみめの くぼみ
function peanutPod(ctx, x, y, ang, L, W, bend, seed, pale = 0, waist = 0.66) {
  const q = seeded(seed);
  const prof = [[0, 0.16], [0.05, 0.5], [0.14, 0.82], [0.26, 0.94], [0.38, waist + 0.16], [0.48, waist], [0.58, waist + 0.1], [0.7, 0.98], [0.82, 1], [0.92, 0.76], [0.98, 0.36]];
  const jig = prof.map(() => [1 + (q() - 0.5) * 0.07, 1 + (q() - 0.5) * 0.07]);
  const yMid = (t) => bend * L * Math.sin(t * PI);
  const hAt = (t) => {
    for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) return prof[i - 1][1] + ((prof[i][1] - prof[i - 1][1]) * (t - prof[i - 1][0])) / (prof[i][0] - prof[i - 1][0]);
    return 0.3;
  };
  const P = (pts) => place(pts, x, y, ang);
  const at = (t, v) => P([[L * t, yMid(t) + (W / 2) * hAt(t) * v]])[0];
  const up = prof.map(([t, h], i) => [L * t, yMid(t) - (W / 2) * h * jig[i][0]]);
  const down = prof.map(([t, h], i) => [L * t, yMid(t) + (W / 2) * h * jig[i][1]]).reverse();
  const body = P([...up, [L * 1.03, yMid(1) + W * 0.16], ...down]);
  const tone = ['#f8e6b8', '#ebcd90', '#d2a868', '#ab7d46'].map((c) => mix(c, '#f4eed2', pale));
  const [ax, ay] = at(0.5, -1.4);
  const [bx, by] = at(0.5, 1.4);
  const flip = ax + ay * 2 > bx + by * 2; // 光は いつも 上から
  shape(ctx, body, flip ? lgrad(ctx, bx, by, ax, ay, tone) : lgrad(ctx, ax, ay, bx, by, tone), mix('#6e4a24', '#a89468', pale), 0.55);
  // あみめ: たての うねの あいだに くぼみ（四角っぽい まる）を たがいちがいに。はしの れつは ほそく。
  // わかい さやにも うすく 入れる（すべすべに たての すじだけだと 虫の ようちゅうに 見える）
  const pits = [];
  const lips = [];
  const rows = [-0.86, -0.56, -0.2, 0.2, 0.56, 0.86];
  for (let r = 0; r < 5; r++) {
    const v0 = rows[r] + 0.045;
    const v1 = rows[r + 1] - 0.045;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const t0 = 0.07 + ((i + (r % 2) * 0.5) / n) * 0.86 + (q() - 0.5) * 0.02;
      const t1 = t0 + 0.092 + q() * 0.02;
      if (t1 > 0.97) continue;
      const s = (t1 - t0) * 0.24;
      const m = (v0 + v1) / 2;
      const j = (q() - 0.5) * 0.07;
      const pit = [at(t0, m), at(t0 + s, v0 + j), at(t1 - s, v0 + j), at(t1, m), at(t1 - s, v1 + j), at(t0 + s, v1 + j)];
      pits.push(pit);
      lips.push(flip ? [pit[1], pit[2], pit[3]] : [pit[5], pit[4], pit[3]]); // くぼみの 下の ふちに 光が あたる
    }
  }
  polys(ctx, pits, `rgba(116,74,32,${0.42 - pale * 0.26})`);
  lines(ctx, lips, 'rgba(255,240,200,0.6)', 0.4);
  lines(ctx, rows.slice(1, 5).map((v) => [0.04, 0.16, 0.28, 0.4, 0.5, 0.6, 0.72, 0.84, 0.96].map((t) => at(t, v + (q() - 0.5) * 0.05))), `rgba(140,96,48,${0.6 - pale * 0.3})`, 0.38);
}

const peanut = {
  group: 'cropLegume', level: 2, similar: ['potato', 'sweetPotato', 'edamame'],
  box: [-64, -64, 65, 61],
  draw(ctx) {
    const q = seeded(1601);
    const Y = 8; // 土の 線
    soilBand(ctx, -62, 62, Y);
    // ---- 土の 中: ほそい ね（まんなかへ まっすぐ）と、小さな つぶ（こんりゅう）
    const side = [];
    const nod = [];
    const main = resample([[0, Y - 2], [0.8, 22], [-0.8, 40], [1, 58]], 24);
    // よこの ねは 出る 間・長さ・まがりを ふぞろいに（そろえると くしの 歯に 見える）
    for (let i = 4; i < 23; i += 1) {
      const sg = q() < 0.5 ? 1 : -1;
      const l = (14 - i * 0.36) * (0.45 + q() * 0.8);
      const drop = 1 + q() * 6;
      const m = [main[i][0] + sg * l * 0.5, main[i][1] + drop * 0.24];
      const e = [main[i][0] + sg * l, main[i][1] + drop];
      side.push(resample([main[i], m, e], 6));
      if (q() < 0.7) side.push(resample([m, [m[0] + sg * 1.6, m[1] + 1.6], [m[0] + sg * (1.4 + q() * 2), m[1] + 3 + q() * 3]], 5));
      if (q() < 0.42) nod.push([side[side.length - 1][3], 0.8 + q() * 0.6]);
      if (q() < 0.2) nod.push([m, 0.7 + q() * 0.5]);
    }
    lines(ctx, side, '#b49a76', 0.42);
    tube(ctx, [[0, Y - 2], [0.8, 22], [-0.8, 40], [1, 58]], [3.6, 2.6, 1.6, 0.5], ['#efe0bc', '#d6bf92', '#ae9264', '#7e6440'], { n: 20, edgeW: 0.35 });
    polys(ctx, nod.map(([p, r]) => ell(p[0], p[1], r, r * 0.92, 12)), '#e2c3a4', '#94704e', 0.25);

    // ---- くきの 芯: ねもとから 5本。左右を おなじに すると しょくだいに 見えるので、長さ・高さ・まがりを ぜんぶ かえる。
    // よこの 2本は じめんの すぐ 上を はい（左は 長く ひくい、右は のぼって いく）、えは ここから 土へ おりる
    const lowPts = [[[-1.5, Y], [-11, -2.4], [-28, -4.6], [-49, -8.4]], [[1.5, Y], [10, -4.6], [26, -9], [47, -15.6]]];
    const midPts = [[[-1, Y], [-7, -7], [-15, -20], [-27, -33.6]], [[1, Y], [8, -10], [14.6, -23], [25, -36]], [[0, Y + 1], [0.4, -12], [3.6, -28], [2.6, -43]]];
    const low = lowPts.map((p) => resample(p, 22));
    const mid = midPts.map((p) => resample(p, 22));

    // ---- は: くきに そって たがいちがいに。[くき, 芯の 位置, とちゅうの 点, 先, 大きさ, 色, ちぢみ, おく か]
    const leaves = [
      [mid[0], 12, [-25, -19], [-35, -24], 11, PEA_FAR, 0.92, 1], // おく: くきの とちゅう
      [mid[2], 11, [-4, -27], [-11, -36], 11, PEA_FAR, 0.9, 1],
      [mid[2], 14, [9, -38], [17, -45.6], 11.6, PEA_FAR, 0.95, 1],
      [mid[1], 12, [22, -24], [32, -25.6], 11, PEA_MID, 0.94, 1],
      [low[0], 14, [-36.6, -12], [-42.6, -17.6], 8.8, PEA_MID, 0.62, 1], // すこし よこを むく わかい は
      [mid[0], 20, [-30, -39], [-34, -44], 13, PEA_NEAR, 1, 0], // 手前: くきの 先（4まいが 数えられる ように はなす）
      [mid[1], 20, [31, -40], [39.6, -42], 13.6, PEA_NEAR, 1, 0],
      [mid[2], 20, [2.4, -48], [4.4, -53], 12.6, PEA_NEAR, 1, 0],
      [low[0], 20, [-51.6, -10.6], [-55, -14], 10.6, PEA_NEAR, 0.92, 0],
      [low[1], 20, [51, -17.6], [55, -21], 11, PEA_NEAR, 0.95, 0],
    ];
    const cs = leaves.map(([st, i, m, e]) => resample([st[i], m, e], 15));
    leaves.forEach(([, , , , size, tone, sq, far], i) => {
      if (!far) return;
      peanutPetiole(ctx, cs[i]);
      peanutLeaf(ctx, cs[i], size, 1611 + i, tone, sq);
    });
    leaves.forEach(([, , , , , , , far], i) => far || peanutPetiole(ctx, cs[i]));

    // ---- え（くきの ふしから 土へ）と さや。えは ほかの さやの うしろを 通さない（くしに さした ように 見える）。
    // [くきの 点, 土へ 入る x, さやの はし, さやの むき, 長さ, 太さ, そり, うすさ, くびれ]
    const pods = [
      [low[0][15], -38, [-38, 18.4], PI - 0.56, 25, 10.6, -0.05, 0, 0.5],
      [low[0][5], -14, [-15, 39], PI - 0.16, 26, 11, 0.06, 0, 0.54],
      [low[1][3], 9, [9.6, 17], 0.42, 14.6, 6.6, 0.04, 0.5, 0.46],
      [low[1][19], 50.4, [51, 20], PI - 0.12, 22, 9.8, 0.05, 0, 0.5],
      [low[1][10], 26, [26, 37], 0.34, 27, 11.4, -0.05, 0, 0.46],
    ];
    const peg = (pts, w0) => {
      // くきの 近くは みどり、下へ いくほど すこし 赤むらさき、土の 中は うすい 色。
      // ぜんたいを むらさきに すると 電気の コードや ミミズに 見えるので、みどりを のこして くきの つづきに 見せる
      const c = resample(pts, 16);
      const tint = (stops) => lgrad(ctx, 0, c[0][1], 0, Y + 5, stops);
      stroke(ctx, c, tint(['#4f7430', '#5e6c38', '#745848', '#7a5250', '#8a6a4c']), w0);
      stroke(ctx, c, tint(['#a9cc6c', '#b0be78', '#bd9c84', '#bf9088', '#ead6b4']), w0 * 0.56);
      return c;
    };
    for (const [from, gx, tip, a] of pods) {
      const end = [tip[0] + Math.cos(a) * 1.6, tip[1] + Math.sin(a) * 1.6]; // さやの 中まで のばす（はしが 横に はみださない）
      peg([from, [from[0] + (gx - from[0]) * 0.7, (from[1] + Y) / 2 - 1], [gx, Y + 2], [(gx + end[0]) / 2 + (gx - end[0]) * 0.3, (Y + end[1]) / 2], end], 1.7);
    }
    // まだ 空中の え と、いま 土へ 入る え。先へ なめらかに ほそく とがる（こい 色の つぶを つけると コードの さしこみに 見える）
    for (const pts of [[low[1][14], [34.8, -7], [36, -1], [36.2, 4.4]], [low[0][10], [-26, -1], [-27, 7], [-26.8, 15.6]]]) {
      const S = snake(pts, [1.8, 1.8, 1.7, 1.5, 0.2], 18);
      shape(ctx, S.outline, lgrad(ctx, 0, pts[0][1], 0, pts[3][1], ['#9cbf62', '#a6ac6c', '#b18a7c', '#a8707a']), '#5f5236', 0.4);
      lines(ctx, [S.c.slice(1, 14).map(([x, y]) => [x - 0.3, y])], 'rgba(255,246,226,0.5)', 0.4);
    }
    pods.forEach(([, , end, a, L, W, bend, pale, waist], i) => peanutPod(ctx, end[0], end[1], a, L, W, bend, 1620 + i, pale, waist));

    // 花は はの つけねに、ほそい つつの 上に さく（つつの 下は くきに かくす）。ほんものは 小さい はの 1/3〜1/2 しか ない。
    // 同じ むきで ならべると シールに 見えるので、ななめ・まよこ・しぼんだ 花に する。[つけね x, y, 花の x, y, 大きさ, かたむき, むき, 描きかた]
    const flowers = [
      [...mid[1][5], 14.6, -14, 4.4, 0.1, 1, peanutFlower], [...mid[0][4], -13, -13.4, 4.3, 0.14, -1, peanutFlowerSide], [...low[0][11], -29.6, -12.6, 3.7, 0.1, -1, peanutFlowerFaded],
      [...low[1][10], 31.8, -17.6, 4.1, -0.24, -1, peanutFlower],
    ];
    for (const [x0, y0, x, y, r] of flowers) {
      const l = [[x0, y0], [(x0 + x) / 2 + 0.8, (y0 + y) / 2 - 0.6], [x, y + r * 0.4]];
      stroke(ctx, l, '#5e8436', 1.4);
      stroke(ctx, l, '#c2d888', 0.75);
    }
    // ---- くき（先は はの えと おなじ 太さまで ほそく なる）
    const green = ['#c6dc8a', '#8fb454', '#628a3c', '#46702c'];
    const stem = (pts, w) => tube(ctx, pts, w, green, { n: 22, edgeW: 0.4 });
    lowPts.forEach((p) => stem(p, [3.6, 3.2, 2.5, 1.3]));
    stem(midPts[0], [3.6, 3, 2.4, 1.3]);
    stem(midPts[1], [3.8, 3.2, 2.5, 1.3]);
    stem(midPts[2], [4.4, 3.8, 2.8, 1.3]);
    // ふしの たくよう（えの つけねを つつむ 小さな とがった は）
    for (const [i, [st, k, m]] of leaves.entries()) {
      const p = st[k];
      const a = Math.atan2(m[1] - p[1], m[0] - p[0]);
      const back = Math.atan2(st[k - 1][1] - p[1], st[k - 1][0] - p[0]);
      const o = [p[0] + Math.cos(back) * 1.2, p[1] + Math.sin(back) * 1.2];
      for (const d of [0.34, -0.42]) shape(ctx, place([[0, -0.75], [1.8, -0.8], [4 + (i % 3) * 0.5, 0, 1], [1.8, 0.7], [0, 0.75]], o[0], o[1], a + d), d > 0 ? '#86ae52' : '#a9ca70', '#46702c', 0.3);
    }

    // ---- 手前の は
    leaves.forEach(([, , , , size, tone, sq, far], i) => far || peanutLeaf(ctx, cs[i], size, 1611 + i, tone, sq));
    // ---- 花
    for (const [, , x, y, r, t, face, draw] of flowers) draw(ctx, x, y, r, t, face);
  },
};

// ---------- タマネギ ----------
// 土の 線の 上に 半分 出た まるい 玉（かわいた うすい ちゃいろの かわ。たての ほそい すじ・めくれた かわ）。くびは ほそく、
// 青みどりの つつの は（中は から。ふくらんで 先が とがる）が 左右の 2れつに 出る。1〜2本は とちゅうで おれて たおれる（とりいれの あいず）。
// 下は みじかい 白い ひげね。はは 平たく しない（平たいと ヒヤシンスや ニラ、スイセンに 見える）

const TUBE = ['#bfdcc0', '#7fae8a', '#4f7f62', '#2f5744'];
const TUBE_FAR = ['#9cc0a2', '#699a78', '#446f58', '#2c5040'];

// つつの は 1本。W = 下の ふくらみの 太さ。白っぽい こなを ふいた 青みどり
function onionLeaf(ctx, pts, W, far, seed) {
  const S = tube(ctx, pts, [W * 0.66, W * 0.86, W, W, W * 0.92, W * 0.78, W * 0.6, W * 0.4, W * 0.08], far ? TUBE_FAR : TUBE, { n: 34, edgeW: 0.42 });
  const q = seeded(seed);
  // たての ほそい すじ（はの ながれ）
  lines(ctx, [0.24, 0.46, 0.62, 0.8].map((f) => {
    const a = 1 + Math.floor(q() * 4);
    const g = f + (q() - 0.5) * 0.05;
    const l = [];
    for (let i = a; i < 31; i++) l.push(S.at(i, g)); // こまかく（とばすと、おれまがる ところで すじが 外へ 出る）
    return l;
  }), 'rgba(38,84,60,0.28)', 0.3);
  return S;
}

// はの つけね（くびを つつむ さや）1まい。S = はの つつ、sg = はの でる がわ（-1 = 左）、side = くびの ふち（下 → はの そとがわへ つづく）、
// mouth = さやの 口（はの うちがわの つけね → くびの むこうがわへ ななめに おりる）、low = 下の はし、veins = たての すじ [くびの 点たち, はの 中の はばの 位置]。
// くびを 1まいの 帯で かくすと「さやに さしこんだ は」に 見えるので、ふちの 線は かならず はの りんかくへ そのまま つなげ、
// 左右の つけねの 口を きものの えりの ように かさねる（ほんものも はが 左右 かわりばんこに 出て、下の はが 上の はを つつむ）
function onionSheath(ctx, S, sg, side, mouth, low, veins) {
  const [out, inn] = sg < 0 ? [S.up, S.down] : [S.down, S.up];
  const mid = (i, f) => [out[i][0] + (inn[i][0] - out[i][0]) * f, out[i][1] + (inn[i][1] - out[i][1]) * f];
  const lip = [inn[9], inn[7], inn[6], ...mouth];
  // 口の 上に おちる かげ（中の はの ねもとが くらく なり、つつまれて 見える）
  const l = resample(lip.slice(1), 14);
  for (const [h, c] of [[3, 'rgba(30,66,48,0.16)'], [1.7, 'rgba(30,66,48,0.26)']]) polys(ctx, [[...l, ...l.map(([x, y], i) => [x - sg * 0.3, y - h * Math.sin((i / 13) * PI) ** 0.7]).reverse()]], c);
  const [a, b] = [mid(9, 0.5), [0, side[0][1] + 1.6]];
  shape(ctx, [...low, ...side, out[4], out[6], [...out[9], 1], [...lip[0], 1], ...lip.slice(1)], lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(127,174,138,0)', 'rgba(150,192,150,0.62)', '#c0d5a6', '#d8dea9', '#e0d295', '#dcb468', 'rgba(218,166,86,0)']));
  // かげの がわ（右）と、たての すじ（はの すじへ つづく）
  if (sg > 0) shape(ctx, [side[0], ...side.slice(1), out[4], out[6], mid(6, 0.4), mid(4, 0.42), [side[1][0] - 1.8, side[1][1]]], 'rgba(74,106,58,0.26)');
  const edge = lgrad(ctx, a[0], a[1], b[0], b[1], [TUBE[3], TUBE[3], '#4c6a44', '#66713e', '#7c6a34', 'rgba(124,90,44,0.5)']);
  curves(ctx, veins.map(([p, f]) => [...p, mid(4, f), mid(6, f), mid(9, f)]), 'rgba(70,104,62,0.4)', 0.32);
  curves(ctx, [l.slice(1, 11).map(([x, y]) => [x + sg * 0.3, y + 0.62])], 'rgba(240,246,214,0.6)', 0.4); // うすい ふちの 光
  curves(ctx, [lip, [...side, out[4], out[6], out[9]]], edge, 0.42);
}

// 玉の りんかく（左右 おなじ）。上は くびへ すぼまり、下は 平たい ねもと
function bulbOutline(cx, cy, R, H, neck, neckH) {
  const half = [
    [neck, -H - neckH], [neck * 1.12, -H * 0.98], [neck * 1.7, -H * 0.82], [R * 0.66, -H * 0.56], [R * 0.93, -H * 0.2],
    [R, H * 0.12], [R * 0.93, H * 0.44], [R * 0.7, H * 0.74], [R * 0.36, H * 0.94], [R * 0.12, H],
  ];
  return [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [cx + x, cy + y]);
}

// ひげね（白い 糸の ような たくさんの ね）。はんいは (cx, y) から 下へ
function onionRoots(ctx, cx, y, w, len, n, seed) {
  const q = seeded(seed);
  const segs = [];
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1;
    const l = len * (0.55 + q() * 0.55) * (1 - Math.abs(u) * 0.2);
    const a = PI / 2 - u * 0.95 + (q() - 0.5) * 0.3;
    const x0 = cx + u * w * 0.5;
    const wob = (q() - 0.5) * 5;
    segs.push(resample([[x0, y], [x0 + Math.cos(a) * l * 0.4 + wob * 0.3, y + Math.sin(a) * l * 0.42], [x0 + Math.cos(a) * l * 0.72 - wob * 0.4, y + Math.sin(a) * l * 0.74], [x0 + Math.cos(a) * l * 0.95 + wob * 0.5, y + Math.sin(a) * l]], 9));
  }
  lines(ctx, segs, '#a8987a', 0.95); // 白い かみの 上でも 見える ように こい ふち
  lines(ctx, segs, '#fbf7ea', 0.5);
}

const onion = {
  group: 'onion', level: 1, similar: ['hyacinth', 'radish', 'turnip'],
  box: [-57, -87, 57, 66],
  draw(ctx) {
    const q = seeded(1701);
    // 玉を 大きく・はを みじかくすると、だいどころで めの 出た タマネギか アロエに 見えるので、はは 玉の 2ばいより 長い ほそい つつに
    const cx = 0, cy = 30, R = 23.6, H = 20;
    const Y = 32; // 土の 線（玉の まんなか）
    const top = cy - H - 5; // くびの 下
    const Z = (pts) => pts.map((p) => [p[0] * 0.874, cy + p[1] * 0.874, ...p.slice(2)]); // 玉の 大きさに 合わせる（玉の まんなかから）
    const K = (pts) => pts.map((p) => [p[0] * 0.874, top + p[1] * 0.874, ...p.slice(2)]); // くびの 大きさに（くびの 下から）
    // ---- むこうの は
    onionLeaf(ctx, [[0.2, top], [-8, -14], [-20, -42], [-33, -63]], 4.9, true, 1702);
    onionLeaf(ctx, [[2, top + 4], [7, -20], [15.6, -50], [21, -77]], 4.7, true, 1703);
    soilBand(ctx, -56, 56, Y, 'rgba(150,112,72,0.46)', 4);
    onionRoots(ctx, cx, cy + H - 1.6, 8, 16, 21, 1704);
    // ---- 玉
    const body = bulbOutline(cx, cy, R, H, 4.1, 4);
    shape(ctx, body, rgrad(ctx, cx - R * 0.36, cy - H * 0.34, R * 1.75, ['#f3c877', '#dc9c48', '#bd7430', '#94501e', '#6e3814']), '#5e3010', 0.6);
    within(ctx, body, () => {
      // たての すじ: くびから 下の ねもとへ、玉の まるみに そって（はしほど つまる）
      const ribs = [];
      const fine = [];
      for (let i = 0; i < 27; i++) {
        const u = Math.sin((-1 + (2 * (i + 0.5)) / 27) * PI * 0.5 + (q() - 0.5) * 0.07);
        const p = [[cx + u * 4.8, cy - H - 5], [cx + u * 6.4, cy - H * 0.94], [cx + u * R * 0.68, cy - H * 0.56], [cx + u * R * 0.99, cy + H * 0.1], [cx + u * R * 0.72, cy + H * 0.72], [cx + u * R * 0.14, cy + H]];
        if (i % 3) fine.push(resample(p, 14).slice(Math.floor(q() * 4), 14 - Math.floor(q() * 5)));
        else ribs.push(p);
      }
      lines(ctx, fine, 'rgba(112,58,18,0.34)', 0.32);
      curves(ctx, ribs, 'rgba(104,50,14,0.55)', 0.5);
      // くびの ところは 白っぽい みどり（はの つけね）
      ctx.fillStyle = lgrad(ctx, 0, cy - H - 6, 0, cy - H * 0.5, ['rgba(218,226,176,0.95)', 'rgba(224,204,136,0.7)', 'rgba(222,180,100,0)']);
      ctx.fillRect(cx - R, cy - H - 7, R * 2, H * 0.9);
      // つや（かわいた かわなので 弱く ひろく）
      ctx.fillStyle = rgrad(ctx, cx + 1, cy - 8, 13, ['rgba(255,240,200,0.42)', 'rgba(255,240,200,0.16)', 'rgba(255,240,200,0)']);
      ctx.fillRect(cx - 13, cy - 22, 28, 28);
      // 土の 中の 半分は すこし くらい
      ctx.fillStyle = lgrad(ctx, 0, Y - 2, 0, Y + 9, ['rgba(96,60,30,0)', 'rgba(96,60,30,0.24)']);
      ctx.fillRect(cx - R - 1, Y - 2, R * 2 + 2, H + 8);
      // かわいた かわの やぶれめ: 左の かたの うすい かわが たてに さけて、下の つやの ある あかるい そうが ほそながく 見える
      const bare = Z([[-6.4, -21], [-8.4, -17, 1], [-8, -13], [-11, -9.6, 1], [-10.6, -4], [-13.4, 0, 1], [-13, 6], [-15.6, 11, 1], [-17.4, 7], [-19.6, 1], [-19, -5], [-16.6, -11], [-12.4, -16.4]]);
      shape(ctx, bare, lgrad(ctx, -18, cy, -7, cy - 5, ['#e6ae5e', '#fae2a8', '#f2cc88']), 'rgba(104,52,16,0.8)', 0.45);
      lines(ctx, [[[-9.4, -16], [-13.4, -8], [-15.6, 0], [-15.4, 8]], [[-11.4, -16], [-16.4, -8], [-17.8, 0], [-17, 6]]].map((l) => resample(Z(l), 10)), 'rgba(160,98,40,0.42)', 0.35);
    });
    // やぶれた かわの ふち: 玉に そって すこしだけ 外へ めくれる（大きく つきだすと かれはや しっぽに 見える）
    const curl = Z([[-12.4, -16.4], [-16.6, -11], [-19, -5], [-19.6, 1], [-17.4, 7], [-15.6, 11, 1], [-19.4, 9.4], [-22.4, 5.4, 1], [-23.4, 1.6], [-26.2, -1.6, 1], [-25, -5.6], [-25.6, -9.4, 1], [-21.4, -11.6], [-18, -15, 1]]);
    shape(ctx, curl, lgrad(ctx, -23, cy - 6, -15, cy, ['#e8bc76', '#d9a25a', '#a8682e']), '#5e3010', 0.45);
    lines(ctx, [[[-14.4, -15], [-19.6, -9], [-21.6, -3], [-20.6, 4]], [[-17.6, -13], [-22.4, -8.4], [-23.8, -3.4], [-22.4, 2.6]]].map((l) => resample(Z(l), 9)), 'rgba(110,56,18,0.42)', 0.32);

    // ---- くびから 出る は（左右の 2れつ）。くびは はの つけねが まいて かさなった もの。中の は → そとの はの じゅんに 重ねる
    onionLeaf(ctx, [[2, top - 1.6], [10.6, -16], [27, -44], [38, -69]], 5.6, false, 1706);
    onionLeaf(ctx, [[-1, top - 1.6], [-3.4, -24], [-8.6, -56], [-11, -85]], 6, false, 1707);
    // 先が おれて とれた は: 口が まるく あいて、つつの 中が からっぽなのが 見える
    // （ぎざぎざの 小さな さけめに すると、何が 描いて あるのか わからない）
    const S = tube(ctx, [[0.6, top - 1.6], [2, -14], [4.6, -32], [7, -43]], [4.4, 5.8, 6.6, 7], TUBE, { n: 26, edgeW: 0.42, foot: 0.45 });
    lines(ctx, [0.3, 0.6, 0.8].map((f) => [2, 7, 12, 17, 22].map((i) => S.at(i, f))), 'rgba(38,84,60,0.28)', 0.3);
    const [e0, e1] = [S.c[22], S.c[25]];
    const dir = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]);
    const ea = dir + PI / 2 + 0.14; // 口は すこし ななめ
    const [ex, ey] = [e1[0] + Math.cos(dir) * 0.5, e1[1] + Math.sin(dir) * 0.5]; // つつの まるい はしを 口で かくす
    shape(ctx, ell(ex, ey, 3.75, 2.3, 26, ea), '#d9ebcf', TUBE[3], 0.42);
    const hole = ell(ex, ey - 0.1, 2.8, 1.5, 22, ea);
    shape(ctx, hole, lgrad(ctx, ex - 2, ey - 1.6, ex + 1.6, ey + 1.8, ['#2c4f3e', '#47735a', '#86ae88']), 'rgba(47,87,68,0.8)', 0.3);
    const bent = onionLeaf(ctx, [[2.6, top], [12, -10], [29, -28], [40, -27], [47.4, -8], [52.6, 13]], 5.3, false, 1708); // とちゅうで おれて たおれる
    onionSheath(ctx, bent, 1, [[4.9, 9.4], [4.8, 6.4], [5.3, 4.4]], [[4.6, -4.4], [1.6, -2], [-2, -0.6]], [[-3, 6], [-3, 11]], [[[[2.4, 8], [2.8, 4]], 0.72], [[[3.8, 8.6], [4, 5]], 0.36]]);
    const outer = onionLeaf(ctx, [[-2, top], [-9.6, -12], [-29, -34], [-53, -48]], 5.3, false, 1705);
    onionSheath(ctx, outer, -1, [[-4.9, 9.4], [-4.8, 6.2], [-5, 3.2]], [[-1.9, -2.2], [1.2, 1.4], [5, 4.6]], [[4.5, 8.4], [3, 11], [-3, 11]], [[[[-3, 10], [-3, 5]], 0.32], [[[-0.6, 10.4], [-0.8, 5]], 0.7]]);
    curves(ctx, [[[1.4, 10.4], [1.5, 6], [0.9, 2.4]], [[3.4, 9.6], [3.5, 6.8], [3, 4.4]]], 'rgba(70,104,62,0.4)', 0.32);
    curves(ctx, [[[5, 4.6], [4.8, 6.4], [4.9, 9.4]]], '#7c6a34', 0.42); // つけねの むこうの ふち
    // くびの 下に のこる かわいた かわの きれはし
    const rag = K([[-6.2, 6.4], [-5.8, 3], [-4.4, 0.6, 1], [-3.6, 4], [-1.6, 2.4, 1], [-0.6, 6], [1.6, 4, 1], [3, 6.4], [5, 1.4, 1], [5.8, 4], [6.2, 6.4]]);
    shape(ctx, [...rag, ...K([[4, 11], [-4, 11]])], lgrad(ctx, 0, top + 1, 0, top + 9.6, ['#d8a862', 'rgba(214,158,82,0.8)', 'rgba(206,146,70,0)']));
    lines(ctx, [rag], 'rgba(110,62,22,0.7)', 0.35);
  },
};

// 2まいめ: きった ところ。左は たてに 半分（はの つけねが なんまいも つつみあい、下の 平たい くきで つながる）、右は よこに きった わ。
// 白い カードの 上の 白い 玉なので、そうの さかいを ほそい 線と うすい かげで 見せる。みどりを こくすると キャベツや キュウリに、
// とがった まんなかを 1本だけ みどりに ぬると ろうそくの ほのおに 見えるので、身は 白、まんなかの めは 大きさの ちがう 2つに する
const FLESH_LINE = '#a9a886'; // そうの さかい（みどりより 灰色に ちかい）
const FLESH_EDGE = '#8f8e6c';

// はずれた わ 1つ（りょうりで よく 見る オニオンリング）。r = そとの はんけい、wall = 身の あつさ、h = 高さ。
// かべを うすく し、大きさの ちがう わを 重ねる（あつい わ 1つだけだと うでわや テープに 見える）
function onionHoop(ctx, x, y, r, wall, h, sq, ph) {
  const hoop = (rr, dy = 0) => Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * TAU;
    const k = 1 + 0.05 * Math.sin(a * 2 + ph) + 0.035 * Math.sin(a * 3 + ph * 2);
    return [x + Math.cos(a) * rr * k, y + dy + Math.sin(a) * rr * k * sq];
  });
  const ri = r - wall;
  const [ho, hi, hol, hil] = [hoop(r), hoop(ri), hoop(r, h), hoop(ri, h)];
  shape(ctx, [...hi.slice(20), ...hil.slice(20).reverse()], lgrad(ctx, x - r, 0, x + r, 0, ['#d5d5b6', '#eceada', '#f8f7ee']), FLESH_LINE, 0.35); // 中の むこうがわの かべ
  polys(ctx, [[...ho, ...hi.slice().reverse()]], lgrad(ctx, x - r, y - r * sq, x + r, y + r * sq, ['#ffffff', '#fdfdf7', '#eeedda']));
  shape(ctx, [...ho.slice(0, 21), ...hol.slice(0, 21).reverse()], lgrad(ctx, x - r, 0, x + r, 0, ['#fefef9', '#f3f2e2', '#d3d2b2']), FLESH_EDGE, 0.42); // そとの 手前の かべ
  lines(ctx, [ho, hi], FLESH_EDGE, 0.42);
  lines(ctx, [hoop(r - 0.7).slice(1, 40)], 'rgba(196,200,150,0.75)', 0.4); // すけた うすい まく
}

function onionCut(ctx) {
  const q = seeded(1721);
  const SKIN = '#b4702c';
  // ---- 左: たての 半分
  const cx = -35, cy = 4, R = 31, H = 30;
  onionRoots(ctx, cx, cy + H + 0.4, 9, 12, 20, 1722);
  // くびの 先の かれた かわの きれはし: うすい かみの ような ほそい ひもが よじれて、先は とがったり おれまがったり（ふとい まるい 先だと ゆびに 見える）
  const T = cy - H;
  const dry = [
    [[[-4.8, -2], [-5.6, -8], [-9, -13], [-13.4, -14.6]], 2.4], [[[-3.6, -3], [-4.6, -10], [-3.4, -15], [-6, -20]], 2.6], [[[4.8, -2], [5.4, -7], [9.4, -10.6], [12, -8]], 2.4],
    [[[3.8, -3], [4, -9], [1.2, -14], [1.8, -21.4]], 2.8], [[[-1.6, -4], [0.4, -10], [5.4, -14.6], [7.4, -19]], 2.6], [[[1.4, -4], [-0.6, -9], [-1.4, -13], [-3, -16.6]], 2.2], [[[4.4, -3], [6, -8], [7, -12.4], [11, -15]], 1.7],
  ];
  // うしろに のこる かわいた かわ: きり口の まわりから はみでて、ふちは やぶれて いる（たての すじが 見える ちゃいろの 面）。くびの 上も やぶれて ふぞろい
  const C = (pts) => pts.map((p) => [cx + p[0], cy + p[1], ...p.slice(2)]);
  const back = C([[-4.4, -38.6, 1], [-6, -34.6], [-6.8, -30.4], [-12, -26.6], [-21.4, -20.6], [-29.4, -11.6], [-32.4, -2], [-32.8, 6], [-31.4, 13.6], [-28, 20], [-21.4, 26.2], [-12, 30.6], [0, 32.4], [12, 30.8], [19, 28], [25.4, 26.6, 1], [27.4, 21.8], [33.4, 17.4, 1], [32.8, 10], [33.2, 2], [32, -5], [28.8, -12.4], [21.4, -20.8], [12.4, -26.6], [6.8, -30.4], [6, -34], [5, -37, 1], [3.4, -36.4], [2.2, -39.4, 1], [0.6, -36.8], [-1.4, -39, 1], [-2.8, -36.8]]);
  shape(ctx, back, lgrad(ctx, cx - R, cy - 10, cx + R, cy + 14, ['#e3aa5e', '#cc8840', SKIN, '#94541f']), '#5e3010', 0.5);
  lines(ctx, [[[-30.4, -8], [-32, 0], [-31.6, 9]], [[32, 0], [32, 8], [30.6, 15]], [[31.4, 15.6], [27, 21], [20.6, 26.4]], [[29.6, 16], [25, 21.6], [18, 26.8]], [[-27.6, 19], [-20, 25.8], [-10, 30.4]], [[-23, -18.6], [-28.6, -11]], [[23, -18.6], [28.4, -11]]].map((l) => resample(C(l), 9)), 'rgba(98,50,16,0.5)', 0.35);
  // ひも 1本。front = きり口の 手前に かかる もの: つけねは うすく きえて、くびの そうの つづきに 見える
  const strand = ([pts, w], i, front) => {
    const S = snake(pts.map(([x, y]) => [cx + x, T + y]), [w, w * 0.92, w * 1.05, w * 0.6, w * 0.34, 0.08], 14);
    const [c0, c1] = [S.up[7], S.down[7]];
    const [t0, t1] = [['#d29a56', '#e6bf82', '#cb9350', '#e2b878', '#c4874a', '#dcae6c', '#b87a3e'][i], ['#a4662c', '#c08040', '#9a5c26', '#b87436', '#8e5220', '#a86a32', '#96582a'][i]];
    const [p, r] = [S.c[0], S.c[6]];
    const fade = (c) => lgrad(ctx, p[0], p[1], r[0], r[1], [`${c}00`, c, c]);
    shape(ctx, S.outline, front ? fade(mix(t0, t1, 0.3)) : lgrad(ctx, c0[0], c0[1], c1[0], c1[1], [t0, t1]), front ? fade('#8a5626') : '#8a5626', 0.26);
    const at = litSide(S);
    curves(ctx, [0.3, 0.55, 0.78].map((f) => [0, 3, 6, 9, 11].map((k) => at(k, f))), front ? fade('#8a5626') : 'rgba(98,52,18,0.42)', 0.22);
    curves(ctx, [[front ? 5 : 1, 7, 10].map((k) => at(k, 0.12))], 'rgba(255,232,190,0.7)', 0.35);
  };
  const inFront = [1, 4, 6]; // のこりは きり口の うしろ
  dry.forEach((d, i) => inFront.includes(i) || strand(d, i, false));
  // そう 1まいの かたがわ（k = はばの わりあい、sg = 左右。くび → ねもと）。どの そうも 下は ねもとの 平たい くきから 出て、上は ほそく なって
  // くびまで のびる。上は とじない（とじると 四角い はこを 重ねた めいろに 見える）。くびの 中で かれて きえる
  // （とちゅうで とがって おわらせると ほのおに 見える）
  const rib = (k, i, sg) => {
    const w = R * (k + (i ? sg * 0.012 * ((i * 7) % 5 - 2) : 0)); // 左右で すこし ちがう あつさ
    const nx = 5 * (1 - i * 0.155);
    return [
      [sg * nx * 0.94, -H - [5, 3.4, 5.2, 2.8, 4.4, 2.2][i]], [sg * (nx + 0.5), -H * (0.98 - i * 0.02)], [sg * (w * 0.34 + 1), -H * (0.8 - i * 0.055)], [sg * w * 0.74, -H * (0.51 - i * 0.045)], [sg * w * 0.96, -H * (0.12 - i * 0.02)],
      [sg * w, H * 0.18], [sg * w * 0.92, H * 0.47], [sg * (w * (i ? 0.62 : 0.7) + 1), H * (0.76 - i * 0.01)], ...(i ? [] : [[sg * R * 0.37, H * 0.93]]), [sg * 7.4 * k ** 0.6, H * (i ? 0.9 : 0.98)],
    ];
  };
  const ks = [0.98, 0.86, 0.73, 0.6, 0.47, 0.35];
  const tones = [['#ffffff', '#f1f0df'], ['#fefefa', '#eceada'], ['#ffffff', '#f0f0dd'], ['#fdfdf6', '#eae9d2'], ['#fefef6', '#eeeed6'], ['#fcfcf0', '#ebebcf']];
  const seams = [];
  const films = [];
  ks.forEach((k, i) => {
    const face = (sg) => rib(k, i, sg).map(([x, y]) => [x, Math.max(y, -H - 3)]); // 身の 白は くびの 下まで
    shape(ctx, C([...face(1), ...face(-1).reverse()]), lgrad(ctx, cx - R * k, cy - H * 0.4, cx + R * k, cy + H * 0.6, [tones[i][0], tones[i][0], tones[i][1]]));
    for (const sg of [-1, 1]) {
      seams.push(C(rib(k, i, sg)));
      films.push(C(rib(k - 0.024, i, sg)));
    }
  });
  // さかいの すぐ 内がわの すけた うすい まくと、そうの さかいの 線（上は くびの かれた ちゃいろに、下は ねもとの くきに うもれて きえる）
  films.forEach((l) => stroke(ctx, l, 'rgba(206,210,160,0.6)', 0.7));
  seams.forEach((l, i) => stroke(ctx, l, i > 1 ? FLESH_LINE : '#a87a44', i > 1 ? 0.55 : 0.45));
  // くびは かれて いく: 白い 身が 上へ いくほど うすちゃに なり、かわいた かわに とけこむ（はばは 身の はしまで。ほそいと よこに 白い 点が のこる）
  shape(ctx, C([[-5, -36.2], [-5.9, -31.6], [-6.1, -29.4], [-7.9, -26.8], [-14, -22], [0, -21], [14, -22], [7.9, -26.8], [6.1, -29.4], [5.8, -31.6], [5, -35], [2.6, -37], [0.4, -35.4], [-1.8, -37]]), lgrad(ctx, 0, cy - H - 7, 0, cy - H + 8, ['#bf8444', '#cf9f60', 'rgba(222,190,132,0.75)', 'rgba(236,224,184,0)']));
  // くびの かれた しわ（そうの つづき。長さは ふぞろい）
  curves(ctx, [[[0.5, -35], [0.4, -31], [1.1, -25.4]], [[2, -36.4], [1.9, -31.6], [3, -26.8]], [[3.2, -34.4], [3.4, -30.4], [5.4, -25.6]]].map(C), 'rgba(116,68,26,0.5)', 0.36);
  for (const i of inFront) strand([[[dry[i][0][0][0] * 0.9, 4.4], ...dry[i][0]], dry[i][1]], i, true);
  // そうの 中の たての ほそい すじ
  const fine = [];
  for (const k of [0.92, 0.8, 0.765, 0.65, 0.51]) for (const sg of [-1, 1]) {
    fine.push(resample(C([[sg * R * k * 0.84, -H * 0.32], [sg * R * k, H * 0.1], [sg * R * k * 0.93, H * 0.42], [sg * R * k * 0.7, H * 0.68]]), 10));
  }
  lines(ctx, fine, 'rgba(182,180,140,0.45)', 0.3);
  // まんなかの め 2つ（大きいのと 小さいの）。わかい はが 2〜3まい かさなり、先は まるく、くびの ほうへ ほそく のびる
  const bud = (x, w, top, lean, tone, n) => {
    for (let j = 0; j < n; j++) {
      const f = 1 - j * (0.9 / n);
      const t = top * (1 - j * 0.16);
      const y1 = H * 0.86;
      const L = (v, sg) => [x + lean * Math.max(0, (y1 - v) / (y1 - top)) ** 1.6 + sg, v];
      const side = (sg) => [[-0.05, 0.42], [0.06, 0.6], [0.2, 0.86], [0.36, 1], [0.54, 0.86], [0.72, 0.5], [0.88, 0.24], [0.97, 0.13]].map(([h, m]) => L(y1 + (t - y1) * h, sg * w * f * m));
      shape(ctx, C([...side(-1), ...side(1).reverse()]), lgrad(ctx, cx + x - w, 0, cx + x + w, 0, [tone[j], mix(tone[j], '#cdd29a', 0.3)]), j ? '#b9ba88' : FLESH_LINE, 0.4);
    }
  };
  bud(4.6, 3.3, -9, -2.8, ['#fbfbec', '#f4f5d8', '#eaedbe'], 3);
  bud(-2.6, 4.6, -25, 2, ['#fdfdf2', '#f7f8de', '#eef0c6', '#e4e8ae'], 4);
  // ねもとの 平たい くき: そうは ぜんぶ ここから 出る。ふちどりで かこむと ボタンを のせたように 見えるので、上の ふちは そうの あしもとに
  // とけこませ、下の ふちは かわの りんかくに そわせる（ひくい くさび形）
  shape(ctx, C([[-6.8, H * 0.86], [-2.4, H * 0.77], [2.4, H * 0.77], [6.8, H * 0.86], [10.4, 28.6], [9.4, 31.1, 1], [4.6, 31.9], [0, 32.1], [-4.6, 31.9], [-9.4, 31.1, 1], [-10.4, 28.6]]), lgrad(ctx, 0, cy + H * 0.76, 0, cy + H + 2.4, ['rgba(246,241,214,0)', 'rgba(244,238,208,0.9)', '#efe4bd', '#e0c990', '#c29a5e']));
  curves(ctx, [[[-5.4, 28.8], [-2.2, 28], [2, 28.2], [4.8, 28.9]], [[-3.4, 30.2], [0.6, 29.8], [6, 30.3]]].map(C), 'rgba(176,140,84,0.4)', 0.32);

  // ---- 右: よこに きった わ（ななめ上から）。水けの ある 白い あつい わと、まんなかの め。
  // かわを あつく・放射の すじを 入れると まるたの きりくちに、わを ずらして すきまを あけると うずまきに 見える。だから かわは うすい 紙の ように し、
  // わは おなじ まんなかで ふぞろいの あつさ、いちばん 中は 大きさの ちがう 2つの めに 分かれる（ほんものの タマネギに よく ある）
  const sx = 34, sy = -8, sq = 0.82, D = 2.4;
  const ring = (r, wob, dx = 0, dy = 0, ex = 1, n = 30) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const k = 1 + wob * (0.5 * Math.sin(a * 2 + r * 0.7) + 0.32 * Math.sin(a * 3 + r * 1.3) + 0.18 * Math.sin(a * 5 + r));
      out.push([sx + dx + Math.cos(a) * r * k * ex, sy + dy + Math.sin(a) * r * k * sq]);
    }
    return out;
  };
  const SR = 26;
  const skin = ring(SR, 0.03);
  shape(ctx, [...skin.slice(0, 16), ...skin.slice(0, 16).reverse().map(([x, y]) => [x, y + D])], lgrad(ctx, sx - SR, 0, sx + SR, 0, ['#ecc07c', '#d79c50', '#a8642a']), '#7a461a', 0.45); // よこの めん = ちゃいろの かわ
  shape(ctx, skin, '#e9e8d2', SKIN, 0.7);
  // かわの はがれた きれはし（右上。うすい 紙）
  shape(ctx, [[sx + 16.4, sy - 16.8], [sx + 21, sy - 16.4, 1], [sx + 23, sy - 13.2], [sx + 27, sy - 10.6, 1], [sx + 26.8, sy - 5], [sx + 25.8, sy], [sx + 23.8, sy - 7.4], [sx + 20.4, sy - 13]], lgrad(ctx, sx + 18, sy - 16, sx + 27, sy - 4, ['#e8b870', '#c07c38']), '#7a461a', 0.38);
  const wet = [['#ffffff', '#fdfdf8', '#efeedd'], ['#ffffff', '#fcfcf4', '#ecebd6'], ['#ffffff', '#fcfcf3', '#ebead2'], ['#ffffff', '#fbfbee', '#e8e8ca']];
  // [外の はんけい, ゆがみ, ずれ x, y, まくの 太さ]
  [[25.3, 0.03, 0, 0, 0.3], [20.9, 0.036, 0.2, 0.1, 0.8], [16.7, 0.045, 0.1, -0.1, 0.55], [12.7, 0.05, 0.3, 0, 0.8]].forEach(([r, wob, dx, dy, m], i) => {
    if (i) shape(ctx, ring(r, wob, dx, dy), '#dfe0ba', FLESH_LINE, 0.42); // うすい まく
    shape(ctx, ring(r - m, wob * 1.2, dx + 0.12 * (i % 2 ? 1 : -1), dy - 0.12), lgrad(ctx, sx - r * 0.8, sy - r * 0.7, sx + r * 0.8, sy + r * 0.7, wet[i]), i ? 'rgba(178,178,136,0.6)' : null, 0.3);
  });
  // わの まるみ（内がわの ふちに よる うすい かげと、左上の ぬれた つや）
  const arc = (r, a0, a1, w, dx = 0, dy = 0) => {
    const o = [];
    const n = 12;
    for (let i = 0; i <= n; i++) o.push([sx + dx + Math.cos(a0 + ((a1 - a0) * i) / n) * r, sy + dy + Math.sin(a0 + ((a1 - a0) * i) / n) * r * sq]);
    for (let i = n; i >= 0; i--) {
      const k = r - w * Math.sin((i / n) * PI);
      o.push([sx + dx + Math.cos(a0 + ((a1 - a0) * i) / n) * k, sy + dy + Math.sin(a0 + ((a1 - a0) * i) / n) * k * sq]);
    }
    return o;
  };
  polys(ctx, [arc(24.6, 0.1, 1.7, 1.5), arc(19.8, -0.3, 1.2, 1.3, 0.2), arc(15.8, 0.2, 1.8, 1.2), arc(24.2, 2.3, 3.2, 1), arc(11.6, 0.5, 2, 1, 0.3)], 'rgba(196,196,150,0.32)');
  polys(ctx, [arc(24.2, 3.5, 4.5, 1.5), arc(19.4, 3.7, 4.9, 1.3, 0.2), arc(15.2, 3.4, 4.3, 1), arc(24, 5.2, 5.6, 1.1)], 'rgba(255,255,255,0.95)');
  // まんなか: 大きい め（たまご形の わが 3つ）に、小さい めが よりそう
  const core = (r, wob, dx, dy, ex, c, e) => shape(ctx, ring(r, wob, dx, dy, ex, 22), lgrad(ctx, sx + dx - r, sy + dy - r, sx + dx + r, sy + dy + r, c), e, 0.38);
  core(8.7, 0.06, 0.2, 0.1, 1.06, ['#fefef6', '#f0f0d6'], FLESH_LINE);
  core(5.9, 0.1, -2.2, -0.6, 0.94, ['#fcfcec', '#eef0cc'], '#b0b27c');
  core(3.5, 0.14, -2.5, -0.7, 0.9, ['#f4f6d4', '#e4e9b0'], '#b0b27c');
  core(1.5, 0.2, -2.6, -0.8, 0.8, ['#e4e9a8', '#cdd688'], '#a4aa68');
  core(2.5, 0.16, 5.4, 1.6, 0.74, ['#f8f9e2', '#e6eabc'], '#b0b27c');

  // ---- はずれた わ（大きさの ちがう 3つ。大きい わの 中に ひとまわり 小さい わが かさなる）
  onionHoop(ctx, 45.4, 31.6, 16, 2.5, 2.8, 0.74, 0.6);
  onionHoop(ctx, 43, 31, 10.8, 2, 2.6, 0.72, 2.2);
  onionHoop(ctx, 22, 37.4, 8, 1.8, 2.3, 0.74, 4);
  // みずみずしい つや（たての 半分）
  shape(ctx, [[cx - 24, cy - 5], [cx - 19, cy - 12], [cx - 15, cy - 15], [cx - 20, cy - 6], [cx - 23, cy + 4]], 'rgba(255,255,255,0.7)');
}

export const SPECIES = {
  bananaPlant,
  pineapple,
  peanut,
  onion,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。null = 2まいめの 絵だけで 見える しるし）
export const MARK_POINTS = {
  bananaPlant: [[29, -47], [18, -5], [6, 68], null],
  pineapple: [[0, -48], [2, -18], [-56, 17], [5, 7]],
  peanut: [[38.7, 40.1], [49.6, 0], [31.6, -19.8], [-35, -46]],
  onion: [[13, 21], [-20, 26], [-29, -34], [0, 58], null],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ。のこりの しるし も 見える） ----------
bananaPlant.alt = {
  box: [-80, -78, 83, 71],
  draw: bananaWhole,
  marks: [[1, 35, 12], [2, 34.6, 51], [3, -46, -57]],
};
onion.alt = {
  box: [-69, -48, 65, 49],
  draw: onionCut,
  marks: [[1, -56, -16], [3, -35, 41], [4, -53, 8]],
};
