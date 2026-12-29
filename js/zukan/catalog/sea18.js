// catalog/sea18.js — うみの ずかん画（v0.53.0 で 足した 20種の うち 5種: ホネガイ・スイジガイ・ハナガサクラゲ・サカサクラゲ・イバラカンザシ）。
// きまりは catalog/sea.js の 先頭。
// - かわいさより「その種類だと 見分けられる」こと。見分けポイント（i18n/zukan/sea.js の marks）を 先に 決めて その とおりに 描く
// - なまえあての かげ（こい 1色）だけでも わかる ように、とげ・つの・しょくしゅ・うでは 1本ずつ すきまを あけて りんかくに 出す
// - とげ・つの・うでは つけねを ふとく して からだに かさねる（うかせない）
// - この 5種は 写真を 開けなかった（しらべる サイトに ことわられた）ので、文の 説明と 比率の 数だけで たしかめて ある。写真とは くらべて いない

import {
  PI, ell, shape, stroke, within, vgrad, lgrad, rgrad, seeded, trace, snake,
} from '../draw.js';

// ---------- 部品（いくつかの 種類で 使う） ----------

// 2つの 点の あいだ（t = 0〜1）
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// 2つの 色（#rrggbb）の あいだ
const mixCol = (a, b, t) => {
  const v = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(v(a, i) + (v(b, i) - v(a, i)) * t)).join(',')})`;
};

// 点の ならびを (cx, cy) の まわりに まわす（ctx.rotate は テストの にせの canvas に ない ので 点の ほうを まわす）
function spin(pts, a, cx = 0, cy = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map((p) => {
    const x = p[0] - cx;
    const y = p[1] - cy;
    const q = [cx + x * c - y * s, cy + x * s + y * c];
    return p.length > 2 ? [...q, p[2]] : q;
  });
}

// 線を たくさん 1つの パスで 引く（1本ずつ 引くと おそい）
function lines(ctx, list, color, width) {
  ctx.beginPath();
  for (const l of list) trace(ctx, l, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// 形を たくさん 1つの パスで ぬる（同じ 色の もようを まとめる）
function fills(ctx, list, color) {
  ctx.beginPath();
  for (const l of list) trace(ctx, l, true);
  ctx.fillStyle = color;
  ctx.fill();
}

// みじかい ふさ・毛・ほそい 枝を たくさん 引く。点を まっすぐ つなぐ（曲線の 計算を しない ぶん はやい）。
// はしを まるめるのは りんかくに 出る 線だけ（cap）。中に かくれる 線は まるめない（何百本も あると おそい）
function hairs(ctx, list, color, width, cap = 'butt') {
  ctx.beginPath();
  for (const l of list) {
    ctx.moveTo(l[0][0], l[0][1]);
    for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0], l[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// 小さな 点を たくさん 1つの パスで 打つ。list = [[x, y, r], …]
function dotsAt(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// ぼかした かげ・光: まるい グラデーションを 場所ごとに おく（だんだんの 帯に ならない）
function glow(ctx, x, y, r, rgb, alpha) {
  ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(${rgb},${alpha})`, `rgba(${rgb},${alpha * 0.55})`, `rgba(${rgb},0)`]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// とがった とげ 1本。spine = つけね → さき、widths = 太さ、tone = [光の がわ, まんなか, かげの がわ]。
// つけねは root の 長さだけ すこしずつ すきとおらせて、下の からに とかす（色の ちがう 多角形で つなぐと、パテで はりつけた ように 見えた）。
// ふちの 線も 同じ ところで うすく きえる
function prong(ctx, spine, widths, tone, edge, { width = 0.5, n = 16, root = 2.8, flare = 1.5 } = {}) {
  const S = snake(spine, widths, n);
  const len = S.c.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - S.c[i][0], p[1] - S.c[i][1]), 0);
  const step = len / (n - 1);
  // つけねを ひろげる
  const wide = (E) => E.map((p, i) => mix(S.c[i], p, 1 + (flare - 1) * Math.max(0, 1 - (i * step) / (root * 1.3)) ** 1.5));
  const up = wide(S.up);
  const down = wide(S.down);
  const m = Math.floor(n * 0.3);
  // 光は 左上から: 太さの むきの うち 左上に ちかい がわを あかるく
  const [a, b] = up[m][0] + up[m][1] < down[m][0] + down[m][1] ? [S.up[m], S.down[m]] : [S.down[m], S.up[m]];
  const skin = lgrad(ctx, a[0], a[1], b[0], b[1], tone);
  // うすい 色を かさねて いくと、つけねほど すきとおった なめらかな ぼかしに なる
  const at = (E, d) => {
    const v = Math.min(n - 1.001, d / step);
    return mix(E[Math.floor(v)], E[Math.floor(v) + 1], v - Math.floor(v));
  };
  const k1 = Math.floor(root / step) + 1;
  shape(ctx, [at(up, root), ...up.slice(k1), ...down.slice(k1).reverse(), at(down, root)], skin, null);
  const K = 6;
  ctx.save();
  ctx.fillStyle = skin;
  for (let q = 0; q < K; q++) {
    ctx.globalAlpha = 1 / (K - q);
    ctx.beginPath();
    [at(up, (root * q) / K), at(up, root * 0.6 + (root * 0.4 * q) / K), at(up, root + 0.2), at(down, root + 0.2), at(down, root * 0.6 + (root * 0.4 * q) / K), at(down, (root * q) / K)].forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const line = (d0, col) => {
    const k = Math.floor(d0 / step) + 1;
    lines(ctx, [[at(up, d0), ...up.slice(k)], [at(down, d0), ...down.slice(k)]], col, width);
  };
  line(root * 0.95, edge);
  const soft = edge.replace(')', ',0.35)').replace('rgb(', 'rgba(');
  lines(ctx, [up, down].map((E) => [at(E, root * 0.5), at(E, root * 0.72), at(E, root * 0.95)]), soft, width);
  return S;
}

// ---------- まきがい ----------

// ホネガイ（からを 立てて、口の がわから。12度 かたむける）: 比率は からの 高さ 185 に たいして まるい からと とがった 先が 上の 4わり、
// まっすぐ ほそい くだ（水管）が 下の 6わり。いちばん 長い とげは まるい からの はばと 同じ くらい。
// - とげの 列は 3つ。左と 右の 列は りんかくに 出し、とげと とげの あいだは とげの 太さより ひろく あける（くしの はに 見える）。
//   3つめの 列は 見る 人の ほうへ つきでる ので、くだの まんなかに みじかく つまって 見える
// - くだの いちばん 先は とげが ない。上と まんなかの とげが 長く、下ほど みじかい
// - さかなの ほねだけに 見えない ように、まき（3だん）と 大きな たまご形の 口を はっきり 見せる
// - ホラガイ（なめらかな 高い 円すい）・サザエ（ずんぐり して ふとい つのが 少し）と、「ほそい くだと 長い とげの くし」の かげで 分かれる
const MX = 0.21; // かたむき（12度）
// まるい からと まきを はば 1.22ばい・高さ 1.06ばいに ふくらませる（くだも すこし のばして、ながさの わりあいは かえない）。からが 小さいと、とげと くだが 目だって
// 「あたまの ついた さかなの ほね」に 見えた。からが さきに 目に 入る 大きさに する
const mxFat = ([x, y, c]) => {
  const k = Math.max(0, Math.min(1, (22 - y) / 30));
  const q = [x * (1 + 0.22 * k * k * (3 - 2 * k)), y < 8 ? 8 + (y - 8) * 1.06 : 8 + (y - 8) * 1.09];
  return c ? [...q, c] : q;
};
const mxR = (pts) => spin(pts.map(mxFat), MX, 0, 8);
// まるい からの 左・右の ふち（高さ y → x）。もようと とげの つけねを この 面に そわせる
const MX_L = [[-56, -16.4], [-52.6, -22], [-45, -25.8], [-36, -26.6], [-26, -24], [-15, -18.4], [-5, -12.4], [5, -8], [16, -5.8], [30, -5.1], [50, -4.5], [70, -3.9], [88, -3.2], [98, -2.2]];
const MX_RT = [[-52, 17], [-49, 20.6], [-42, 25], [-32, 26.8], [-20, 25.2], [-9, 21], [0, 15], [8, 9.4], [18, 5.9], [30, 5.1], [50, 4.5], [70, 3.7], [88, 2.8], [98, 1.6]];
const mxX = (tab, y) => {
  for (let i = 0; i < tab.length - 1; i++) if (y <= tab[i + 1][0]) return tab[i][1] + ((tab[i + 1][1] - tab[i][1]) * (Math.max(y, tab[i][0]) - tab[i][0])) / (tab[i + 1][0] - tab[i][0]);
  return tab[tab.length - 1][1];
};
const murexComb = {
  group: 'snail', level: 2, similar: ['turban', 'spiderConch'],
  box: [-60, -92, 82, 106],
  draw(ctx) {
    const edge = 'rgb(92,66,38)';
    const tone = ['#fffaee', '#ead7b2', '#b7966a'];
    const rnd = seeded(18101);
    // ---- からの りんかく（上の まき 3だん → 体層 → くだ） ----
    const shell = mxR([
      [0.6, -86, 1], [-2.6, -82.4], [-4.6, -77.4, 1], [-8.6, -74], [-9.8, -68, 1], [-15.4, -64.6], [-16.4, -56.6, 1],
      ...MX_L.slice(1).map(([y, x]) => [x, y]), [-0.4, 100],
      ...MX_RT.slice().reverse().map(([y, x]) => [x, y]), [16.6, -53, 1], [17, -59], [11, -64.6, 1], [11.2, -70], [6.2, -75, 1], [5.8, -79], [3.4, -83.4],
    ]);
    shape(ctx, shell, lgrad(ctx, -30, -40, 30, -20, ['#fbf2de', '#f0dfbe', '#dcc295', '#bd9b6c']), edge, 0.6);

    const cords = []; // らせんの すじ（3つめの 列の うねの 上にも つづけるので、あとでも 使う）
    within(ctx, shell, () => {
      // 1だんずつの まるみ（ぬいめの 下と 上が かげ。まんなかは 光）
      const seam = [[[-3, -87], [0, -88], [3, -87]], [[-4.6, -77.4], [0, -75], [6.2, -75]], [[-9.8, -68], [0, -64], [11, -64.6]], [[-16.4, -56.6], [0, -51.6], [16.6, -53]]].map(mxR);
      for (let k = 0; k < 3; k++) {
        const [a, b] = [seam[k][1], seam[k + 1][1]];
        shape(ctx, [...seam[k], ...seam[k + 1].slice().reverse()].map((p) => [...p, 0]), lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(96,62,28,0.24)', 'rgba(96,62,28,0)', 'rgba(255,250,236,0.2)', 'rgba(96,62,28,0.04)', 'rgba(96,62,28,0.3)']), null);
      }
      // ぬいめの 線
      lines(ctx, seam.slice(1), 'rgba(84,54,26,0.7)', 0.7);
      // 体層の かげ: ぬいめの 下・右の はし・下の すぼまる ところ
      for (const [x, y, r, a] of [[0, -53, 13, 0.16], [27, -20, 16, 0.24], [22, 2, 18, 0.2], [-16, 2, 14, 0.16], [6, 14, 10, 0.12]]) {
        const [[px, py]] = mxR([[x, y]]);
        glow(ctx, px, py, r, '96,62,28', a);
      }
      const [[gx, gy]] = mxR([[-13, -40]]);
      glow(ctx, gx, gy, 14, '255,253,244', 0.75);
      // らせんの ほそい すじ（うすい ちゃいろ）と、その 上の 光。まるい 面に そって 下へ ふくらむ
      for (let y = -48; y < 12; y += 4.1) {
        const xl = mxX(MX_L, y);
        const xr = mxX(MX_RT, y + 3);
        const L = [];
        for (let i = 0; i <= 6; i++) {
          const u = i / 6;
          L.push([xl + (xr - xl) * (0.5 - Math.cos(u * PI) / 2), y + Math.sin(u * PI) * 3.4 + u * 2.4]);
        }
        cords.push(mxR(L));
      }
      for (const [y, r] of [[-60, 16.4], [-70.4, 10.6]]) cords.push(mxR([[-r, y - 1], [0, y + 3], [r, y + 2]]));
      lines(ctx, cords, 'rgba(158,104,52,0.34)', 1.9); // うすい ちゃいろの 帯
      lines(ctx, cords, 'rgba(140,92,46,0.6)', 0.7);
      lines(ctx, cords.map((l) => l.map(([x, y]) => [x - 0.3, y - 1.1])), 'rgba(255,252,240,0.6)', 0.7);
      // たての ひくい うね（まるい こぶ）: 体層と 上の まきに 少し
      for (const [x, y, h] of [[-19, -42, 6], [-10, -45, 6.6], [-0.6, -46.6, 5], [-10.6, -60.4, 4], [-3.4, -58.6, 4.4], [5, -58, 4.2], [-5.4, -70, 2.8], [1.4, -69, 3]]) {
        const [p] = mxR([[x, y]]);
        glow(ctx, p[0] + h * 0.42, p[1] + 0.8, h * 0.8, '112,74,36', 0.32);
        glow(ctx, p[0] - h * 0.1, p[1] - 0.6, h * 0.7, '255,252,240', 0.75);
      }
      // くだの まるみ（左が 光・右が かげ）
      const tube = (dx, col, w) => stroke(ctx, mxR([[dx * 1.5, 14], [dx * 1.15, 40], [dx, 66], [dx * 0.6, 97]]), col, w);
      tube(3.6, 'rgba(110,74,38,0.3)', 2.6);
      tube(-2.6, 'rgba(255,253,244,0.6)', 1.8);
    });

    // ---- 左と 右の 列（りんかくに 出る とげ） ----
    // [つけねの 高さ, 角度（水平から 上へ、度）, 長さ]。長い とげ 11本ずつ（まるい からの はば 53 と 同じ くらいが いちばん 長い）
    const long = [[85, -4, 13], [73, 0, 22], [60.6, 2, 31], [48, 4, 39], [35, 5, 45], [21.6, 6, 49], [8, 9, 50], [-6, 13, 47], [-20, 20, 42], [-33, 30, 35], [-45.6, 44, 27]];
    const side = (sd, [y, deg, len], w0) => {
      const tab = sd < 0 ? MX_L : MX_RT;
      const x0 = mxX(tab, y) - sd * 2.4; // つけねは からだの 中から
      const a = ((deg + (rnd() - 0.5) * 5) * PI) / 180;
      const L = len * (0.95 + rnd() * 0.1);
      const bend = 0.13 + rnd() * 0.07; // さきは 上（まきの ほう）へ ゆみなりに そる（まっすぐだと さかなの あばらに 見える）
      const p = (t) => [x0 + sd * Math.cos(a) * L * t, y - Math.sin(a) * L * t - bend * L * t * t];
      return prong(ctx, mxR([p(0), p(0.33), p(0.68), p(1)]), [w0 * 1, w0 * 0.72, w0 * 0.52, w0 * 0.36, 0.3], tone, edge, { width: 0.42, n: 24, root: w0 > 3 ? 3 : 1.8 });
    };
    for (const sd of [-1, 1]) {
      // 長い とげの あいだに、3分の1 くらいの みじかい とげを 1本ずつ（本物も 長短が まじる。おなじ 長さだけだと さかなの ほねに 見える）
      for (const [y, deg, len] of [[66.6, 2, 8], [54, 3, 11], [41.6, 5, 14], [28.4, 6, 16], [14.6, 8, 17], [1, 11, 16], [-13, 17, 14], [-26.6, 25, 12]]) side(sd, [y, deg, len], 2.3);
      for (const s of long) side(sd, s, 3.7);
    }
    // 上の まきに のこる 前の とげ
    for (const [x, y, sd, deg, len] of [[-14, -61, -1, 50, 16], [15, -57.6, 1, 48, 15], [-8, -71.6, -1, 58, 9], [9.6, -68.6, 1, 56, 8.6]]) {
      const a = (deg * PI) / 180;
      const p = (t) => [x + sd * Math.cos(a) * len * t, y - Math.sin(a) * len * t];
      prong(ctx, mxR([p(-0.1), p(0.4), p(1)]), [3.2, 1.7, 0.3], tone, edge, { width: 0.4 });
    }

    // ---- 口（まるい からの 右より。大きな たまご形）と 水管の みぞ ----
    const lip = mxR([[4, -46], [11.6, -44], [18, -36], [19.6, -25], [16.4, -14], [10, -5], [5, 4], [3.2, 10], [0.6, 10], [0.4, 2], [-2.8, -8], [-5.6, -20], [-4.6, -34], [-0.6, -43]]);
    shape(ctx, lip.map(([x, y]) => [x + 1, y + 1.2]), 'rgba(96,62,28,0.3)', null);
    shape(ctx, lip, lgrad(ctx, -6, -40, 22, -10, ['#fffdf6', '#fbf1de', '#e6d3b0']), 'rgba(92,66,38,0.75)', 0.45);
    const hole = mxR([[5.4, -41.4], [11, -38.6], [15, -31], [15.4, -22.6], [12.4, -13.4], [7.6, -6], [3.4, 1], [1.4, -5], [-0.8, -14], [-1.6, -25], [0.6, -35.6]]);
    const [h0, h1] = mxR([[-2, -34], [14, -14]]);
    shape(ctx, hole, lgrad(ctx, h0[0], h0[1], h1[0], h1[1], ['#a98871', '#cfb3a0', '#efe1d4', '#fbf3ea']), 'rgba(84,56,34,0.7)', 0.45);
    within(ctx, hole, () => {
      // おくの かげは うすく ぼかす（くろい あなに すると 目や あいた 口に 見える）
      const [[qx, qy]] = mxR([[2, -29]]);
      glow(ctx, qx, qy, 13, '84,54,36', 0.24);
      lines(ctx, [[-32, 13], [-27, 14.4], [-22, 14.4], [-17, 13]].map(([y, x]) => mxR([[x + 3, y], [x - 2.4, y + 0.6]])), 'rgba(255,255,255,0.6)', 0.8);
    });
    // くだの 口の みぞ（口から 先まで つづく ほそい すきま）
    const slit = mxR([[2, 4], [1.8, 30], [1.5, 60], [0.6, 98]]);
    stroke(ctx, slit, 'rgba(84,54,28,0.75)', 1.2);
    stroke(ctx, slit.map(([x, y]) => [x + 1, y]), 'rgba(255,252,240,0.8)', 0.6);

    // ---- 3つめの 列（見る 人の ほうへ つきでる）: からの 左より → くだの 左の 3分の1 へ、1本の まっすぐな 列に 8本。
    //      よこの 列と 見わけられる ように、根もとの 丸く ひろい みじかい 円すいに して、右下へ はっきり かげを おとす。
    //      はの ように ななめ左へ ならべると、バラの とげや ねじれた ひもに 見えた ----
    // [つけねの x, y, さきの むき（よこ・たて）, 長さ]。かたの 1ぽんは うえ・よこへ、下ほど 下へ むく（まるい 面から 外へ むくのを 見る 人の ほうから 見た 形）
    const row3 = [
      [-13, -46.4, -0.86, -0.36, 7.4], [-13.4, -38.4, -0.7, 0.56, 11], [-12.4, -25.6, -0.42, 0.98, 12.6], [-9.8, -12.4, -0.38, 1.04, 12], [-6.2, 0.6, -0.4, 1.06, 10.6],
      [-3.4, 13.4, -0.48, 1.06, 9], [-1.9, 26, -0.52, 1.06, 8.2], [-1.6, 38.6, -0.54, 1.06, 7.8], [-1.4, 51, -0.58, 1.06, 7.2],
    ];
    // とげは からの たての うね（らせんの とちゅうの つぎめ）の 上から 生える。うねは ぬいめの ところで ほそく きえる
    // （おなじ 太さで はじめると、かたに 棒を のせた ように 見えた）。らせんの すじは うねの 上を こえて つづく
    const ribAt = [[-9.6, -53], [-12, -49.6], [-13.2, -44], ...row3.slice(1).map(([x, y]) => [x, y])];
    const ribW = [0.1, 1.5, 3, 3.8, 4, 3.9, 3.6, 3, 2.6, 2.4, 2.2];
    within(ctx, shell, () => {
      const band = (dx, k, col) => shape(ctx, snake(mxR(ribAt.map(([x, y]) => [x + dx, y])), ribW.map((w) => w * k), 40).outline, col, null);
      for (let q = 0; q < 6; q++) band(1.5 - q * 0.06, 1.36 - q * 0.16, 'rgba(96,62,28,0.07)');
      for (let q = 0; q < 6; q++) band(-0.2, 1.1 - q * 0.14, 'rgba(247,232,202,0.2)');
      band(-0.7, 0.3, 'rgba(255,252,242,0.5)');
      const over = [];
      for (let y = -45.4; y < 11; y += 4.1) {
        const x = mxX(ribAt.map(([a, b]) => [b, a]), y);
        const w = y < -40 ? 1.5 : 2.1;
        over.push(mxR([[x - w, y + 0.5], [x - w * 0.5, y - 0.5], [x + w * 0.1, y - 0.8], [x + w * 0.7, y + 0.1], [x + w * 1.2, y + 1]]));
      }
      lines(ctx, over, 'rgba(158,104,52,0.3)', 1.7);
      lines(ctx, over, 'rgba(140,92,46,0.55)', 0.6);
    });
    for (const [x, y, dx, dy, len] of row3) {
      const w = 2.9 + len * 0.13;
      // さきは 見る 人の ほうへ ゆるく そる
      const [a, b, c] = mxR([[x, y], [x + dx * len * 0.36, y + dy * len * 0.44], [x + dx * len, y + dy * len]]);
      // からに おちる ほそい かげ。つけねと 先で ほそく きえる
      shape(ctx, snake([[a[0] + 0.8, a[1] + 0.9], [b[0] + 1.5, b[1] + 1], [c[0] + 2.2, c[1] + 0.7]], [0.4, w * 0.5, w * 0.42, 0.3], 12).outline, 'rgba(84,52,22,0.3)', null);
      prong(ctx, [a, b, c], [w, w * 0.74, w * 0.44, 0.4], tone, edge, { width: 0.42, n: 18, root: len < 8 ? 2.2 : 3.4, flare: 1.4 });
    }
  },
};

// スイジガイ（せなかの がわ。先の とがった まきを 上に）: ふとい つむの 形の からに、ふとい つのが ちょうど 6ぽん。
// 比率: からだ（まきの 先から くだの つけねまで）の 長さ 112 に たいして はば 60（およそ 2:1）、つのは からだの 5〜6わりで 長さは ふぞろい。
// - つのの ならび（せなかから 見た とき）: 外の くちびるから 左へ 4ほん（ななめ上・よこ・よこの 下・ななめ下）、まきの よこから 上へ のびて
//   右へ まがる 1ぽん、下の くだ（水管）が 右へ 大きく まがる 1ぽん。「まきの 上の つのは 左へ まがる」「くだは 左へ むかう」という
//   文（どちらも 口の がわから 見た むき）から、せなかの がわは その 左右を 入れかえた。右がわには つのが ないので、かげが 星に ならない
// - つのは からだと 1本の りんかく（あとから 棒を はりつけない）。つけねが ふとく、先は かぎの ように 上へ まがる
// - せなかは 大きな こぶの 列が 3だん。きいろっぽい しろに こげちゃの まだら（らせんに そって ふぞろい）。つのには たての うねと、ふちからの まだら
// - あし・目は 描かない（カニに 見える ため）。つのが 7ほん いじょうだと クモガイに なる
// - つのは かたい からの つづき: つけねから 4分の3は まっすぐ ふとく、さきだけ かぎの ように まがる。ぜんたいを ゆるく S字に まげて
//   しまの 輪を ならべると、タコの うでに 見えた
const SC_HORNS = [ // くだから 時計まわり（りんかくを なぞる じゅん）
  { l: [[4, 26], [9.4, 45], [19, 58.6], [34, 67.4], [50, 63]], w: [27, 20.6, 15.6, 10.4, 2] }, // くだ
  { l: [[-6, 18], [-23, 35.4], [-39.4, 47.4], [-54, 51.6], [-63.4, 43]], w: [27, 19.6, 15, 10.4, 2] }, // ななめ下
  { l: [[-12, 5], [-36, 11.6], [-55, 14.6], [-70, 10], [-75.6, -3]], w: [25, 19.6, 15.4, 10.6, 2] }, // よこの 下
  { l: [[-12, -7], [-35, -17.6], [-53, -27.6], [-66.6, -38.4], [-66.6, -52]], w: [26, 20.6, 16.2, 11, 2] }, // よこ
  { l: [[-8, -20], [-24, -41], [-37.4, -59.4], [-46, -75], [-40.4, -88]], w: [27, 20.6, 16.2, 11, 2] }, // ななめ上
  { l: [[-1, -26], [-6.4, -47], [-8.6, -65], [-3, -80], [11, -85.6]], w: [24, 18, 14.4, 10, 2] }, // まきの よこから 上へ
];
const SC_N = 22;
// まきは 4だんの 高い 円すい。いちばん 下の だんは はば 32 で、そのまま まるい かた → 体層へ つづく
// （小さな まきを かどに のせると、ひらたい いたや 手に 見えた）。
// みぎの ふちは かたで いちばん ふくらみ（こぶ 2つ）、くだへ むかって なめらかに すぼまる
// 左の ふちは つのの つけねと なだらかに つなぐ（深い きれこみに すると、まきが うしろに はなれて 立つ 円すいに 見えた）
const SC_SPIRE = [[3.6, -49.6], [6.6, -54.2], [7, -59.6, 1], [9.8, -63.2], [10.4, -68.4, 1], [12.8, -71.6], [14.2, -78.4, 1], [16.6, -71.2], [18, -67.2, 1], [21.2, -62.6], [22.4, -57.4, 1], [27.6, -53], [29.4, -47.4, 1], [35, -42.6], [38, -36.6]];
const SC_RIGHT = [[42, -31.4], [45.4, -25.6], [45, -20], [47.2, -13.6], [46.2, -5], [42.4, 5], [36, 15], [27.8, 25], [21, 34]];
const SC_SEAMS = [[[10.4, -68.4], [14, -66.4], [18, -67.2]], [[7, -59.6], [14, -56.2], [22.4, -57.4]], [[3, -50.2], [14, -45.4], [29.4, -47.4]], [[0, -40.6], [7, -36.8], [18, -33.8], [31, -33.8], [41, -30.8]]];
// つのの ふちから となりの つのの ふちへ、向きを そろえた まるい くぼみで つなぐ（角が できると つのを さしこんだ ように 見える）
function scWeb(p, p2, q, q2, h, n = 9) {
  const dir = (a, b) => {
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    return [a[0] + ((a[0] - b[0]) / l) * h, a[1] + ((a[1] - b[1]) / l) * h];
  };
  const c1 = dir(p, p2);
  const c2 = dir(q, q2);
  const out = [];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const m = 1 - t;
    out.push([0, 1].map((k) => m ** 3 * p[k] + 3 * m * m * t * c1[k] + 3 * m * t * t * c2[k] + t ** 3 * q[k]));
  }
  return out;
}
const SC_CUT = [8, 8, 8, 10, 10, 8]; // つのの まの くぼみを どの ふしから はじめるか（つのが よりそう ところは 先の ほうから。V字の きれこみに しない）
let scMemo = null;
// りんかくと つのの 芯（1回だけ 作る。せなかの がわと うらがわで 同じ からを つかう ため）
function scShell() {
  if (scMemo) return scMemo;
  const horns = SC_HORNS.map(({ l, w }) => snake(l, w, SC_N));
  // ふちを すこし でこぼこに（かたい からの うねや のびた あと。つるりと まげると やわらかい うでに 見える）
  const rnd = seeded(18207);
  for (const S of horns) {
    for (const E of [S.up, S.down]) {
      const [a, b] = [rnd() * 6, 1.1 + rnd() * 0.5];
      for (let i = 11; i < SC_N - 2; i++) E[i] = mix(S.c[i], E[i], 1 + 0.075 * Math.sin(i * b + a) + (rnd() - 0.5) * 0.05);
    }
  }
  const K = horns[0].up;
  const pts = [...SC_SPIRE, ...SC_RIGHT, ...scWeb(SC_RIGHT[8], SC_RIGHT[7], K[11], K[12], 7, 6)];
  // つけねの はじめの 点は からだの 中なので りんかくに 入れない
  horns.forEach((S, k) => {
    pts.push(...S.up.slice(k === 0 ? 11 : SC_CUT[k - 1]), ...S.down.slice(SC_CUT[k]).reverse());
    const T = horns[k + 1];
    if (T) pts.push(...scWeb(S.down[SC_CUT[k]], S.down[SC_CUT[k] + 1], T.up[SC_CUT[k]], T.up[SC_CUT[k] + 1], [15, 13, 13, 11, 9][k]));
    else pts.push(...scWeb(S.down[8], S.down[9], SC_SPIRE[0], SC_SPIRE[1], 5, 6));
  });
  scMemo = { horns, shell: pts };
  return scMemo;
}
// からだの 面（体層）の 点。u = 左はし -1 〜 右はし 1、v = 上 0 〜 下 1（らせんに そって 右が すこし 下がる）
const scAt = (u, v) => {
  const x0 = -58 + v * 34;
  const x1 = v < 0.25 ? 39 + 26 * v : 46 - 29 * (v - 0.25) ** 1.5;
  const s = Math.sin((u * PI) / 2);
  return [(x0 + x1) / 2 + ((x1 - x0) / 2) * s, -33 + v * 66 + (1 - s * s) * 3 + s * 4];
};

// つのを まわる 波うつ 帯 1本。i = つのの どの ふし、f0〜f1 = はばの どこから どこまで、w = 帯の 太さ。
// はしは やわらかく、はばは ふぞろいに（とがった 三角に すると とげや サメの 歯に 見える）
function hornBand(S, i, f0, f1, w, rnd) {
  const at = (v, f) => {
    const j = Math.max(0, Math.min(SC_N - 1.001, v));
    const k = Math.floor(j);
    return mix(mix(S.up[k], S.up[k + 1], j - k), mix(S.down[k], S.down[k + 1], j - k), f);
  };
  const step = Math.hypot(S.c[12][0] - S.c[11][0], S.c[12][1] - S.c[11][1]); // ふし 1つの 長さ
  const m = 7;
  const a = [];
  const b = [];
  const ph = rnd() * 6;
  for (let q = 0; q <= m; q++) {
    const g = q / m;
    const f = f0 + (f1 - f0) * g;
    const bow = 2.2 * (0.25 - (f - 0.5) ** 2); // まるい つつに そって 先へ ふくらむ
    const h = (w / step) * 0.5 * (0.55 + 0.45 * Math.sin((0.12 + 0.76 * g) * PI)) * (0.75 + 0.5 * rnd());
    const c = i + bow + Math.sin(g * 5 + ph) * 0.16;
    a.push(at(c - h, f));
    b.push(at(c + h, f));
  }
  return [...a, ...b.reverse()];
}

// せなかの こぶ [u, v, はば, 高さ, かたむき]: 3だん、らせんに そって 右へ さがる。かたの 列が いちばん 高く、くだの ほうほど ひくい。形は 1つずつ かえる
const SC_KNOBS = [
  [[-0.24, 0.08, 6.6, 5.2, 0.3], [0.08, 0.13, 10.6, 8, 0.1], [0.43, 0.17, 9.2, 7.4, -0.1], [0.72, 0.22, 5.8, 5.4, 0]],
  [[-0.16, 0.43, 5.2, 4, 0.2], [0.16, 0.46, 8, 5.8, 0.1], [0.5, 0.5, 6.4, 4.8, -0.1], [0.75, 0.54, 3.6, 3.6, 0]],
  [[-0.08, 0.72, 4.2, 2.8, 0.2], [0.22, 0.75, 5.6, 4.2, 0], [0.54, 0.78, 3.8, 3, 0]],
];
// こぶと うねの 高さの ぶん、せなかの 点を 上へ ずらす。らせんの すじも まだらも この 面を とおすと、こぶの 上へ のりあげて つづく
// （すじが こぶの 手前で とまると、小石を のせた ように 見えた）
const SC_PEAKS = SC_KNOBS.flat().map(([u, v, w, h]) => [...scAt(u, v), w * 0.85, w * 0.75, h * 0.42]);
const scLift = ([x, y]) => [x, y - SC_PEAKS.reduce((sum, [a, b, w, d, h]) => sum + h * Math.exp(-(((x - a) / w) ** 2) - ((y - b) / d) ** 2), 0)];

const spiderConch = {
  group: 'snail', level: 3, similar: ['tritonTrumpet', 'turban'],
  box: [-80, -92, 56, 76],
  draw(ctx) {
    const edge = '#4a3420';
    const rnd = seeded(18201);
    const { horns, shell } = scShell();
    shape(ctx, shell, lgrad(ctx, -60, -70, 40, 60, ['#fffaea', '#f8edd0', '#ecdab2', '#d6bd90']), null);
    within(ctx, shell, () => {
      // ---- つの: まるい つつの かげ（右下の ふち）と 光（左上）、たての うね ----
      horns.forEach((S) => {
        const [mx, my] = S.c[10];
        const lit = (e) => e[10][0] + e[10][1] < mx + my;
        const [L, D] = lit(S.up) ? [S.up, S.down] : [S.down, S.up];
        for (let i = 5; i < SC_N; i += 2) {
          const w = Math.hypot(D[i][0] - L[i][0], D[i][1] - L[i][1]);
          const p = mix(L[i], D[i], 1.02);
          glow(ctx, p[0], p[1], w * 0.62, '120,80,40', 0.3);
          const q = mix(L[i], D[i], 0.24);
          glow(ctx, q[0], q[1], w * 0.4, '255,255,248', 0.5);
        }
        const rib = (f, d) => S.up.map((p, i) => mix(p, S.down[i], f + d)).slice(f === 0.5 ? 4 : 6, SC_N - 3);
        lines(ctx, [0.26, 0.5, 0.74].map((f) => rib(f, 0)), 'rgba(118,78,40,0.4)', 0.7);
        lines(ctx, [0.26, 0.5, 0.74].map((f) => rib(f, -0.08)), 'rgba(255,255,248,0.65)', 1);
      });
      // ---- からだの まるみ ----
      for (const [x, y, r, a] of [[49, 4, 32, 0.36], [34, 30, 18, 0.24], [48, -24, 16, 0.26], [31, -46, 11, 0.24], [23, -60, 8, 0.2], [-14, 34, 16, 0.12]]) glow(ctx, x, y, r, '104,68,34', a);
      glow(ctx, -4, -16, 24, '255,255,248', 0.6);
      // らせんの ひくい すじ
      const cords = [];
      for (let k = 1; k < 19; k++) {
        const dv = (rnd() - 0.5) * 0.012;
        cords.push(Array.from({ length: 27 }, (_, i) => scLift(scAt(-0.5 + (i / 26) * 1.5, k / 19 + dv))));
      }
      // ---- まきの ぬいめ と 上の まきの かげ。いちばん 下の ぬいめは らせんの 線に なって 体層へ つづく ----
      const seams = SC_SEAMS;
      lines(ctx, seams.map((l) => l.map(([x, y]) => [x, y + 1.8])), 'rgba(90,56,26,0.26)', 3.2);
      lines(ctx, seams, 'rgba(74,46,22,0.7)', 0.8);
      // ---- せなかの こぶ 3だん: 列ごとに 1本の もりあがった うね。その うえが ところどころ 高く なって こぶに なる ----
      SC_KNOBS.forEach((row, r) => {
        const ends = [row[0], row[row.length - 1]];
        const v = (u) => ends[0][1] + ((ends[1][1] - ends[0][1]) * (u - ends[0][0])) / (ends[1][0] - ends[0][0]);
        const line = (dy) => Array.from({ length: 13 }, (_, i) => -0.42 + (i / 12) * 1.42).map((u) => scAt(u, v(u))).map(([x, y]) => [x, y + dy]);
        const w = [6.4, 5, 3.6][r];
        const ws = [0.2, 0.5, 0.9, 1, 1, 1, 0.9, 0.7];
        for (let q = 0; q < 6; q++) {
          const k = 1.5 - q * 0.21;
          shape(ctx, snake(line(w * 0.62), ws.map((e) => e * w * k), 14).outline, 'rgba(98,60,26,0.066)', null);
          shape(ctx, snake(line(-w * 0.2), ws.map((e) => e * w * k), 14).outline, 'rgba(255,248,228,0.12)', null);
        }
        // こぶ: ふちの 線は ひかない。すそから てっぺんへ、うすい かさねを 少しずつ 小さくして もりあげる（左上が 光・右下が かげ）。
        // かどの ある 1まいの 形に ふちの かげを つけると、なめらかな 小石や 木の実を のせた ように 見えた
        for (const [u, v0, w0, h0, tilt] of row) {
          const [x, y] = scAt(u, v0);
          const form = Array.from({ length: 9 }, (_, i) => [(i / 9) * PI * 2, 0.86 + 0.1 * (i % 2) + rnd() * 0.18]);
          const hill = (cx, cy, k, fill) => shape(ctx, spin(form.map(([a, m]) => [cx + Math.cos(a) * w0 * k * m, cy + Math.sin(a) * h0 * k * m]), tilt + 0.14, cx, cy), fill, null);
          for (let q = 0; q < 6; q++) hill(x + w0 * 0.17, y + h0 * 0.36, 1.17 - q * 0.056, `rgba(84,48,18,${0.066 + h0 * 0.0082})`);
          const skin = lgrad(ctx, x - w0 * 0.6, y - h0 * 0.9, x + w0 * 0.5, y + h0 * 0.95, ['rgba(255,251,238,0.23)', 'rgba(254,246,226,0.27)', 'rgba(248,232,198,0.3)', 'rgba(222,190,138,0.27)', 'rgba(178,132,80,0.19)']);
          // となりの こぶへ なだらかに つづく すそ
          for (let q = 0; q < 5; q++) shape(ctx, ell(x, y - h0 * 0.1, w0 * (1.75 - q * 0.18), h0 * (0.9 - q * 0.08), 10, 0.12), 'rgba(253,243,218,0.14)', null);
          for (let q = 0; q < 7; q++) hill(x, y, 1.16 - q * 0.05, skin);
          for (let q = 0; q < 6; q++) hill(x - w0 * (0.12 + q * 0.016), y - h0 * (0.2 + q * 0.026), 0.72 - q * 0.1, `rgba(255,253,245,${h0 > 7 ? 0.32 : 0.22})`);
        }
      });
      lines(ctx, cords, 'rgba(122,80,40,0.36)', 0.45);
      lines(ctx, cords.map((l) => l.map(([x, y]) => [x, y + 0.6])), 'rgba(255,252,240,0.3)', 0.5);
      // みぎの ふちの かたの こぶ・上の まきの 小さな こぶ
      for (const [x, y, r] of [[43, -26, 4.4], [43.6, -13.4, 4.6], [6, -42.4, 3.2], [15, -40.2, 3.8], [25, -40.2, 3.6], [33.6, -39.6, 2.8], [8.6, -53.4, 2.2], [15.4, -51.6, 2.6], [22.8, -52.4, 2.3], [11, -62.4, 1.5], [16.2, -62, 1.7]]) {
        glow(ctx, x + r * 0.4, y + r * 0.6, r * 1.2, '84,50,22', 0.38);
        glow(ctx, x - r * 0.2, y - r * 0.2, r * 0.95, '255,250,232', 0.95);
      }
      // ---- こげちゃの まだら: こぶの 上も こえて、らせんに そって とぎれとぎれの すじに つながる（同じ 点を ばらまかない） ----
      const tones = [[], [], []];
      // かたの 列の 大きな こぶ 2つは、てっぺんに 太い まだらを のせない（ほそい すじは のこす。太い まだらが かさなると こぶより さざ波に 見えた）
      const crowns = SC_KNOBS[0].slice(1, 3).map(([u, v, w, h]) => [...scAt(u, v), w, h]);
      const bald = ([x, y]) => crowns.some(([a, b, w, h]) => ((x - a) / (w * 0.95)) ** 2 + ((y - b + h * 0.1) / (h * 1.12)) ** 2 < 1);
      const scX = (u, v) => scLift(scAt(Math.max(-1.1, Math.min(1.1, u)), v));
      for (let k = 0; k < 21; k++) {
        const v0 = -0.16 + (k / 20) * 1.24 + (rnd() - 0.5) * 0.03;
        // 1すじ: 長い・みじかい きれはしが つづく。ところどころ 太く なり、2つに われる
        for (let u = -0.62 + rnd() * 0.12; u < 1.02;) {
          const fore = 0.35 + 0.65 * Math.cos((u * PI) / 2);
          const du = (0.035 + rnd() ** 2.4 * 0.19) * (v0 > 0.8 ? 1.3 : 1);
          if (rnd() < 0.66) {
            const th = (0.4 + rnd() ** 1.5 * 1.15) * (0.7 + 0.3 * fore);
            const m = 6;
            const up = [];
            const dn = [];
            for (let i = 0; i <= m; i++) {
              const f = i / m;
              const [x, y] = scX(u + du * f, v0 + (Math.sin((u + du * f) * 9 + k * 1.7) + 0.8 * Math.sin((u + du * f) * 23 + k)) * 0.011);
              const h = th * Math.sin((0.04 + 0.92 * f) * PI) ** 0.7 * (0.7 + rnd() * 0.5);
              up.push([x, y - h]);
              dn.push([x, y + h]);
            }
            const patch = [...up, ...dn.reverse()];
            const tone = tones[Math.floor(rnd() * 3)];
            if (th < 0.6 || !bald(up[3])) tone.push(patch);
          }
          u += du + 0.02 + rnd() ** 1.6 * 0.13;
        }
      }
      // まきの 上の まだら
      for (const [x, y, a] of [[5, -45.6, 1.7], [11.6, -43, 2.2], [20, -43.4, 1.9], [29, -42.4, 2.1], [34.4, -38, 1.5], [10.6, -38.6, 1.5], [22, -37, 2], [7.6, -56, 1.2], [12.4, -53.6, 1.6], [19, -54.4, 1.5], [24.6, -50.6, 1.4], [14, -49, 1.4], [10.4, -64.6, 0.9], [14, -63.6, 1.1], [18, -61, 1], [13, -71.4, 0.7], [15, -69.4, 0.7]]) tones[Math.floor(rnd() * 3)].push(ell(x, y, a, a * 0.42, 7, 0.1 + rnd() * 0.3));
      // つのの しま: わたりきる もの・とちゅうで 切れる もの・2つに われる もの
      horns.forEach((S) => {
        const band = (i, f0, f1, w) => tones[Math.floor(rnd() * 3)].push(hornBand(S, i, f0, f1, w, rnd));
        for (let i = 6.4 + rnd(); i < SC_N - 2.2; i += 1.5 + rnd() * 1.5) {
          const w = 0.9 + rnd() * 1.7;
          const q = rnd();
          // つのを ぐるりと まわる 輪は 描かない（輪が ならぶと タコの うでに 見えた）。ふちから とちゅうまでの まだらだけ
          if (q < 0.4) band(i, -0.04, 0.24 + rnd() * 0.24, w);
          else if (q < 0.8) band(i, 0.52 + rnd() * 0.24, 1.04, w);
          else band(i, 0.24 + rnd() * 0.12, 0.6 + rnd() * 0.12, w * 0.8);
        }
      });
      ['rgba(74,42,20,0.8)', 'rgba(104,64,32,0.78)', 'rgba(140,92,48,0.72)'].forEach((c, i) => fills(ctx, tones[i], c));
      // つのの あいだの くぼみの かげ（くちびるが 波うつ）
      for (const [x, y] of [[-22, 24], [-26, 3], [-22, -20]]) glow(ctx, x, y, 9, '104,68,34', 0.24);
    });
    shape(ctx, shell, null, edge, 0.75);
  },
};

// スイジガイの うらがわ（2まいめ）: 同じ からを うらがえすので 左右が 入れかわり、つのは 右に 4ほん・上と 下の つのは 左へ まがる。
// まんなかに ほそ長い 口。外の くちびると 内がわの かべは つやの ある ピンクで、ふちへ むかって クリーム色に もどる。くちびるに ほそい すじ。
// ピンクが 赤いと きずに 見えるので、うすい ピンクに して 白い つやを のせる
const spiderConchUnder = {
  box: [-56, -92, 80, 76],
  draw(ctx) {
    const edge = '#4a3420';
    const rnd = seeded(18211);
    const flip = (l) => l.map((p) => (p.length > 2 ? [-p[0], p[1], p[2]] : [-p[0], p[1]]));
    const { horns: H, shell: S0 } = scShell();
    const horns = H.map((S) => ({ c: flip(S.c), up: flip(S.up), down: flip(S.down) }));
    const shell = flip(S0);
    shape(ctx, shell, lgrad(ctx, -40, -70, 70, 60, ['#fffaea', '#faf0d8', '#f0e0bc', '#dcc497']), null);
    // 口: 上の つのの みぞ → まんなか → くだの みぞ まで つづく 1本の ほそ長い すきま（はばは ほぼ 同じ）。
    // 両はしを とがらせた 木の葉形に して まわりを 同じ はばの ピンクで かこむと、口や きずに 見えるので しない
    const slit = snake([[7.4, -62], [5, -46], [2.4, -32], [4.4, -16], [6, 0], [3.4, 16], [-3, 29], [-7.4, 42], [-15, 56], [-29, 65]], [0.8, 2.2, 4.4, 5.6, 6, 5.8, 5, 4, 2.6, 0.6], 40);
    within(ctx, shell, () => {
      for (const S of horns) {
        const [mx, my] = S.c[10];
        const lit = S.up[10][0] + S.up[10][1] < mx + my;
        const [L, D] = lit ? [S.up, S.down] : [S.down, S.up];
        for (let i = 5; i < SC_N; i += 2) {
          const w = Math.hypot(D[i][0] - L[i][0], D[i][1] - L[i][1]);
          const p = mix(L[i], D[i], 1.02);
          glow(ctx, p[0], p[1], w * 0.62, '120,80,40', 0.28);
          const q = mix(L[i], D[i], 0.26);
          glow(ctx, q[0], q[1], w * 0.4, '255,255,250', 0.55);
        }
      }
      // うらがわの つのは まんなかに みぞが あり、ふちだけに うすい しま
      lines(ctx, horns.map((S) => S.c.slice(7, SC_N - 2)), 'rgba(150,104,66,0.4)', 1);
      lines(ctx, horns.map((S) => S.c.slice(7, SC_N - 2).map(([x, y]) => [x + 0.9, y + 0.8])), 'rgba(255,255,248,0.6)', 0.8);
      const bars = [];
      for (const S of horns) {
        for (let i = 7 + rnd(); i < SC_N - 2.4; i += 1.5 + rnd() * 1.5) {
          const w = 0.8 + rnd() * 1.3;
          const reach = 0.24 + rnd() * 0.16;
          bars.push(rnd() < 0.5 ? hornBand(S, i, -0.04, reach, w, rnd) : hornBand(S, i, 1 - reach, 1.04, w, rnd));
        }
      }
      for (const [x, y, a] of [[-30, -41, 1.9], [-20, -43.4, 1.8], [-10, -42.6, 1.6], [-33, -37, 1.4], [-16, -38, 1.7], [-22, -53, 1.5], [-15, -51.4, 1.4], [-10, -54.4, 1.2], [-12, -63, 1], [-16.6, -61.6, 1]]) bars.push(ell(x, y, a, a * 0.42, 7, -0.2));
      fills(ctx, bars, 'rgba(118,74,38,0.62)');
      // 左の ふくらみ（体層）の まるみと、らせんの うすい すじ・まだら
      for (const [x, y, r, a] of [[-53, -4, 26, 0.42], [-46, 16, 22, 0.36], [-44, -26, 15, 0.26], [-30, -46, 11, 0.24], [30, 36, 14, 0.12], [20, -40, 12, 0.14]]) glow(ctx, x, y, r, '104,68,34', a);
      glow(ctx, -22, -14, 14, '255,254,244', 0.7);
      // らせんの すじ: まるい 面に そって まがり、かべの 手前で うすく きえる（まっすぐ 切れると いたに 見える）
      const cords = [];
      for (let y = -31; y < 27; y += 4.6) cords.push([[-48, y - 5], [-39, y - 1.6], [-27, y + 0.8], [-18, y + 1.8], [-12 + rnd() * 4, y + 1.8]]);
      lines(ctx, cords, lgrad(ctx, -34, 0, -9, 0, ['rgba(140,98,54,0.42)', 'rgba(140,98,54,0.26)', 'rgba(140,98,54,0)']), 0.6);
      // せなかの こぶが よこから のぞく（1まいめと 同じ ところ）
      for (const [x, y, q] of [[-40, -25, 5], [-42, -13, 5.2], [-39.6, 0, 4.4], [-33, 12, 3.6]]) {
        glow(ctx, x + q * 0.4, y + q * 0.8, q * 1.5, '84,50,22', 0.3);
        glow(ctx, x + q * 0.2, y - q * 0.3, q * 1.1, '255,250,232', 0.8);
      }
      const spots = [];
      for (let i = 0; i < 64; i++) {
        const y = -36 + rnd() * 62;
        const x = -45 + rnd() ** 1.3 * 25 + Math.max(0, y - 5) * 0.45;
        const a = 0.8 + rnd() ** 1.6 * 2.6;
        const b = 0.35 + rnd() * 0.5;
        spots.push(spin(ell(x, y, a, b, 7), 0.3 - (x + 37) * 0.012, x, y));
      }
      fills(ctx, spots, 'rgba(98,58,28,0.66)');
      // まきの ぬいめ
      const seams = SC_SEAMS.map(flip);
      lines(ctx, seams.map((l) => l.map(([x, y]) => [x, y + 1.6])), 'rgba(90,56,26,0.25)', 3);
      lines(ctx, seams, 'rgba(74,46,22,0.75)', 0.8);
      // ピンク: 右の くちびるは つのの つけねへ むかって クリーム色に とける。左の かべは ほそい おび
      for (const [x, y, r, a] of [[16, -30, 15, 0.8], [22, -14, 17, 0.85], [23, 4, 16, 0.85], [15, 20, 15, 0.8], [5, 34, 12, 0.7], [8, -42, 9, 0.6], [28, -26, 11, 0.4], [33, -4, 11, 0.35], [28, 18, 11, 0.35]]) glow(ctx, x, y, r, '248,184,162', a * 0.82);
      const wall = [...slit.c.slice(9, 31), ...slit.c.slice(9, 31).reverse().map(([x, y], i) => [x - 11.6 * Math.sin((i / 21) * PI) ** 0.7, y])];
      shape(ctx, wall, lgrad(ctx, -9, 0, 5, 1, ['#fdeadb', '#fbd9c6', '#f6c0ac']), 'rgba(176,112,92,0.3)', 0.4);
      // くちびるの ほそい すじ: 口の 中から はじまり、こまかく ならんで 外へ とけて きえる。
      // 白く みじかい 線を ならべると ぬいめに 見えるので、すこし こい ピンクの 長い 線に、うすい 光を そえるだけに する
      const lirae = [];
      for (let i = 8; i < 32; i += 0.62) {
        const j = Math.floor(i);
        const [x, y] = mix(slit.c[j], slit.c[j + 1], i - j);
        const f = (i - 19) / 12;
        const L = 10 + rnd() * 6;
        lirae.push([[x + 1.6, y - f * 0.4], [x + 1.6 + L * 0.5, y + f * L * 0.12], [x + 1.6 + L, y + f * L * 0.34]]);
      }
      // 外へ うすく: 長い 線 ＋ つけねの 半分だけの 線を かさねる
      lines(ctx, lirae, 'rgba(204,134,108,0.2)', 0.45);
      lines(ctx, lirae.map((l) => [l[0], l[1]]), 'rgba(190,120,94,0.26)', 0.5);
      lines(ctx, lirae.map((l) => [[l[0][0] + 2, l[0][1] - 0.7], [l[1][0], l[1][1] - 0.7]]), 'rgba(255,240,234,0.42)', 0.4);
      // すきま: 右の くちびるが 上に かぶさり、左の かべへ かげを おとす。おくは あたたかい うすちゃの ピンク（赤ぐろいと きずに 見える）
      shape(ctx, slit.outline.map(([x, y]) => [x - 0.9, y + 0.3]), 'rgba(190,146,116,0.35)', null);
      shape(ctx, slit.outline, lgrad(ctx, -2, 0, 9, 1, ['#d9b79c', '#b48d74', '#84614c']), null);
      within(ctx, slit.outline, () => lines(ctx, lirae.map((l) => [[l[0][0] - 2, l[0][1]], [l[0][0] + 2, l[0][1]]]), 'rgba(236,190,172,0.4)', 0.5));
      stroke(ctx, slit.down.slice(3, 36), 'rgba(150,96,78,0.4)', 0.5);
      stroke(ctx, slit.up.slice(3, 36).map(([x, y]) => [x + 1.2, y]), 'rgba(255,246,238,0.85)', 2.2); // かたい くちびるの あつみ（せともののような つや）
      stroke(ctx, slit.up.slice(3, 36).map(([x, y]) => [x - 0.5, y]), 'rgba(124,84,62,0.55)', 0.5);
      // つやの 白い すじ
      shape(ctx, snake([[-1.4, -15], [-2.2, -2], [-3.6, 13]], [0.3, 1.2, 1.4, 1, 0.3], 14).outline, 'rgba(255,255,255,0.8)', null);
      shape(ctx, snake([[23, -22], [27.6, -8], [26, 7]], [0.3, 2.6, 3.6, 2.4, 0.3], 14).outline, 'rgba(255,255,255,0.85)', null);
    });
    shape(ctx, shell, null, edge, 0.75);
  },
};

// ---------- クラゲ ----------

// ハナガサクラゲ（よこ・すこし 上から。かさを 15度 かたむけて うく）: ガラスの ような すきとおった まるい かさ（高さは はばの 半分）。
// - いちばんの しるし: みじかい こん棒の しょくしゅが かさの そとがわの 面にも ふちにも 生える（本物は 200ぽん いじょう。50ぽん くらいに まとめた）。
//   りんかくから 1本ずつ とびださせて、かげが ミズクラゲ（つるりと した おわん）に ならない ように した。長さ・太さ・まがりは 1本ずつ かえる
//   （そろえると マッチや めんぼうに 見える）。先に 丸い つやを 入れない（まち針の 玉に 見える）
// - みじかい しょくしゅの 色は、つけねが くろっぽく、つぎに きみどり、先が むらさき〜ピンク（250の 絵でも 色が 面で 見える 太さ）
// - かさは ほとんど 白。ふちの ほうだけ 青はいいろ。むこうがわの ふち・すじ・しょくしゅが すけて 見える（青く ぬりつぶすと ヘルメットに 見えた）
// - くろっぽい すじ（ほそい くだ）が てっぺんから ふちへ ならぶ
// - なかに うすい だいだい〜ピンクの 十字: てっぺんから 4本の くだが ふちまで のび、その とちゅうに ひだの リボン。口は みじかい
//   （とちゅうで 切ると 小さな 人の うでと あしに、太い おびに すると ベーコンや エビに 見えた）
// - ふちの 長い しょくしゅは 8本。のびた もの 4本と、くるくる まいた もの 4本（大きさと まきかたは 1本ずつ ちがう）
// - アカクラゲ（ちゃいろの 太い すじ・長い 糸の たば）、ミズクラゲ（4つの わ）、カツオノエボシ（うきぶくろ）と ちがう
const FH = { a: 0.26, cy: -14, R: 47, H: 47, e: 0.28 };
// かさの 面の 場所。u = てっぺん 0 → ふち 1、th = まわりの 角度（0 が 手前、PI が むこう）、k = 中へ ちぢめる
function fhAt(u, th, k = 1) {
  const a = u * 1.66;
  const rad = FH.R * Math.sin(a) ** 0.9 * k;
  const x = rad * Math.sin(th);
  const y = FH.cy - FH.H * Math.cos(a) * k + rad * Math.cos(th) * FH.e;
  return spin([[x, y]], FH.a, 0, FH.cy)[0];
}
// みじかい こん棒の しょくしゅ 1本。p = つけね、a = むき、L = 長さ、w = 先の 太さ、bend = まがり。
// 柄は ほそく、先へ むかって ゆるく ふくらみ、はしは 丸く すぼまる。つけねは ほそい まま かさの 面に つき、こい 点と 小さな かげを おく
// （つけねを ふとく ぼかすと、かさの 上に ういた いもむしや くすりの つぶに 見えた）
function club(ctx, p, a, L, w, bend, far = false) {
  if (!far) {
    glow(ctx, p[0] + 0.4, p[1] + 0.8, w * 0.5, '40,44,62', 0.36);
    dotsAt(ctx, [[p[0], p[1], w * 0.17]], 'rgba(48,32,42,0.95)'); // 柄と 同じ 太さ（大きいと まち針の 頭に 見えた）
  }
  const q = (t) => [p[0] + Math.cos(a + bend * t) * L * t, p[1] + Math.sin(a + bend * t) * L * t];
  const S = snake([q(0), q(0.14), q(0.4), q(0.7), q(1)], [w * 0.34, w * 0.36, w * 0.4, w * 0.56, w * 0.76, w * 0.98, w * 0.94, w * 0.7], 16);
  const e = S.c[15];
  const a1 = Math.atan2(e[1] - S.c[13][1], e[0] - S.c[13][0]);
  const cap = [-0.8, 0, 0.8].map((d) => [e[0] + Math.cos(a1 + d) * w * 0.36, e[1] + Math.sin(a1 + d) * w * 0.36]);
  const g = ctx.createLinearGradient(...S.c[0], e[0] + Math.cos(a1) * w * 0.3, e[1] + Math.sin(a1) * w * 0.3);
  const cols = far
    ? [[0, 'rgba(120,108,124,0)'], [0.25, 'rgba(120,106,126,0.5)'], [0.5, 'rgba(200,204,140,0.55)'], [0.72, 'rgba(214,150,206,0.6)'], [1, 'rgba(200,130,190,0.6)']]
    : [[0, '#36262f'], [0.34, '#533c44'], [0.45, '#8b8440'], [0.56, '#cfcf66'], [0.66, '#dcc48e'], [0.76, '#d77fc8'], [0.9, '#c659b6'], [1, '#a9479f']];
  for (const [t, c] of cols) g.addColorStop(t, c);
  shape(ctx, [...S.up, ...cap, ...S.down.slice().reverse()], g, null);
  stroke(ctx, [...S.up.slice(far ? 3 : 0), ...cap, ...S.down.slice(far ? 3 : 0).reverse()], far ? 'rgba(130,116,140,0.35)' : 'rgba(78,42,76,0.65)', 0.35);
  // まるみ: 左がわに ほそい 光（点に しない）
  if (!far) stroke(ctx, (S.up[8][0] < S.down[8][0] ? S.up : S.down).slice(7, 14).map((p2, i) => mix(p2, S.c[i + 7], 0.45)), 'rgba(255,246,255,0.5)', w * 0.16);
}
const flowerHatJelly = {
  group: 'jelly', level: 2, similar: ['jellyfish', 'seaNettle', 'manofwar', 'crystalJelly'],
  box: [-68, -77, 68, 64],
  draw(ctx) {
    const edge = '#6f8398';
    const rnd = seeded(18301);
    const jit = (v) => (rnd() - 0.5) * v;
    // 面から 外への むき（かさの まんなかから）
    const c0 = fhAt(1, 0, 0);
    const out = (p) => Math.atan2(p[1] - (c0[1] + 6), p[0] - c0[0]);

    // ---- ふちの 長い しょくしゅ: 8本。つけねは かさの ふちの 内がわ（かさは あとから 上に 描くので、かならず つながって 見える）。
    //      のびた ものと まいた ものを まぜ、まきかたは 1本ずつ 変える: ちいさく きつく まいた うずまき・はんぶん ほどけた もの・
    //      ふちの すぐ 下まで ちぢんだ もの・大きな らせん（同じ ばねを ならべると 金ぞくの ばねに 見えた） ----
    const PALE = '#f1e4ed';
    const LINE = '#86708d';
    const thread = (s2, len, dx, ph, w = 1.7) => {
      const p = fhAt(0.95, s2 * 1.5);
      const pts = Array.from({ length: 12 }, (_, i) => i / 11).map((t) => [p[0] + dx * t + Math.sin(ph + t * 6.6) * (0.8 + t * 3.6) - Math.sin(ph) * 0.8, p[1] - 1 + len * t]);
      shape(ctx, snake(pts, [w, w * 0.88, w * 0.76, w * 0.62, w * 0.44, 0.4], 40).outline, PALE, LINE, 0.42);
    };
    // まいた もの: stem = まきはじめまで、r0 → r1 = わの 大きさ、turns = まき数、drop = [わの まんなかの うごき]、flat = わの つぶれ、tail = ほどけた しっぽ、side = わが 左右 どちらに できるか、loose = まきごとの 大きさと あいだの ふぞろい
    const coil = (s2, { stem, lean = 0, r0, r1, turns, drop = [0, 0], flat = 0.6, tail = 0, side = 1, w = 1.5, loose = 0 }) => {
      const p = fhAt(0.95, s2 * 1.5);
      const pts = [];
      for (let i = 0; i < 5; i++) pts.push([p[0] + lean * (i / 5) + Math.sin(i * 1.3) * 0.7, p[1] - 1 + (stem * i) / 5]);
      const c = [p[0] + lean - side * r0, p[1] - 1 + stem];
      const m = Math.round(turns * 14);
      for (let i = 0; i <= m; i++) {
        const t = i / m;
        const a = t * turns * PI * 2;
        const r = (r0 + (r1 - r0) * t ** 0.8) * (1 + loose * Math.sin(a * 0.62 + 0.6));
        pts.push([c[0] + side * Math.cos(a) * r + drop[0] * t, c[1] + Math.sin(a) * r * flat + drop[1] * (t + loose * 0.3 * Math.sin(t * PI * 2))]);
      }
      const e = pts[pts.length - 1];
      for (let i = 1; i <= 7 && tail; i++) pts.push([e[0] + Math.sin(i * 0.8) * tail * 0.12, e[1] + (tail * i) / 7]);
      const n = 60 + Math.round(turns * 14);
      const S = snake(pts, [w, w, w * 0.9, w * 0.8, w * 0.4], n);
      // まきの かさなりが わかる ように 1ふしずつ ふち → 中の じゅん
      for (let i = 0; i < n - 1; i += 3) {
        const seg = S.c.slice(Math.max(0, i - 1), Math.min(n, i + 5));
        const q = S.wAt(i / (n - 1));
        hairs(ctx, [seg], LINE, q + 0.7, i >= n - 4 ? 'round' : 'butt');
        hairs(ctx, [seg], PALE, q - 0.15, 'round');
      }
    };
    thread(-0.9, 40, -6, 0.6);
    coil(-0.68, { stem: 20, lean: 1, r0: 6.2, r1: 1.2, turns: 1.8, flat: 0.92, drop: [0.6, -0.4], w: 1.3 });
    thread(-0.45, 57, 4, 2.2);
    coil(-0.14, { stem: 8, lean: 1, r0: 5, r1: 2.6, turns: 2, flat: 0.74, drop: [3, 13], tail: 21, side: -1 });
    thread(0.14, 52, -3, 4);
    coil(0.5, { stem: 6, lean: 2.4, r0: 3.7, r1: 1.9, turns: 2, drop: [-0.4, 10.5], flat: 0.8, tail: 8, w: 1.3, loose: 0.2 }); // きつく そろえて まくと 小さな 金ぞくの ばねに 見えた
    thread(0.62, 55, 6, 5.4);
    coil(0.86, { stem: 9, lean: 2, r0: 6.2, r1: 2.2, turns: 3, drop: [3.4, 21], flat: 0.7, side: -1 });

    // ---- かさ: ほとんど 白い ガラス ----
    const dome = [];
    for (let i = 0; i <= 24; i++) dome.push(fhAt(1 - i / 24, -PI / 2));
    for (let i = 1; i <= 24; i++) dome.push(fhAt(i / 24, PI / 2));
    const rim = [];
    for (let i = 1; i < 30; i++) rim.push(fhAt(1, PI / 2 - (i / 30) * PI));
    const bell = [...dome, ...rim];
    const ribs = []; // 手前の すじ [角度, はじまり]。面の しょくしゅは この 線の 上から 生やす
    const loop = (u, k = 1) => Array.from({ length: 40 }, (_, i) => fhAt(u, (i / 40) * PI * 2, k));
    shape(ctx, bell, lgrad(ctx, -34, -52, 30, 10, ['#fafdff', '#f1f7fb', '#e8f0f7', '#dbe7f0']), null);
    within(ctx, bell, () => {
      const spoke = (th, u0, col, w) => {
        const L = [];
        for (let i = 0; i <= 8; i++) L.push(fhAt(u0 + (0.99 - u0) * (i / 8), th));
        shape(ctx, snake(L, [0.2, w * 0.7, w, w, w * 0.9], 18).outline, col, null);
      };
      const N = 44;
      // むこうがわ: すじ・ふち・しょくしゅが ガラスごしに うすく 見える
      for (let k = 0; k < N; k++) {
        const th = (k / N) * PI * 2 + jit(0.05);
        if (Math.cos(th) < 0) spoke(th, k % 2 ? 0.5 : 0.16, 'rgba(84,80,102,0.24)', 0.5);
      }
      for (let i = 0; i < 9; i++) {
        const th = PI + (i - 4) * 0.31 + jit(0.1);
        club(ctx, fhAt(1, th), PI / 2 + FH.a - Math.sin(th) * 0.5 + jit(0.5), 6 + rnd() * 5, 2.4, jit(0.8), true);
      }
      // まるい 口: むこうの ふちと、ふちの 内がわの うすい まく
      shape(ctx, loop(1), 'rgba(140,166,190,0.16)', null);
      shape(ctx, loop(0.97, 0.9), 'rgba(250,253,255,0.6)', 'rgba(110,132,156,0.4)', 0.4);
      stroke(ctx, [...loop(1), fhAt(1, 0)], 'rgba(96,118,144,0.55)', 0.6);

      // ---- うすい だいだい〜ピンクの 十字（生殖腺）: てっぺんから 4本の ほそい くだが かさの うらを ふちの わまで のび、
      //      その とちゅうに こまかい ひだの リボンが つく。4本とも ふちまで のばして かさの つくりに 見せる
      //      （とちゅうで 切れた 4本と 長い 口の くだに すると、ドームの 中の 小さな 人の うでと あしに 見えた） ----
      const canal = (th, front, ph) => {
        const L = [];
        for (let i = 0; i <= 9; i++) L.push(fhAt(0.04 + (i / 9) * 0.95, th, 0.93));
        const S = snake(L, [2.6, 4.2, 5.4, 6.2, 6.4, 5.6, 3.6, 1.6, 0.8, 0.8].map((w) => w * (front ? 1.15 : 0.85)), 60);
        // ひだ: リボンが こまかく おりかえす（左右の ふちが かわりばんこに ふくらむ。大きさは ふぞろい）
        const wob = (E, sd) => E.map((p, i) => mix(S.c[i], p, 0.75 + 0.42 * Math.sin(i * 1.05 + sd + 0.9 * Math.sin(i * 0.23 + ph))));
        const [u, d] = [wob(S.up, ph), wob(S.down, ph + PI)];
        const a = front ? 1 : 0.6;
        shape(ctx, [...u.slice(0, 48), ...d.slice(0, 48).reverse()], `rgba(251,212,192,${0.88 * a})`, `rgba(216,142,116,${0.75 * a})`, 0.4);
        const fr = [];
        for (let i = 1; i < 46; i += 2) fr.push([mix(S.c[i], u[i], 0.8), mix(S.c[i + 1], d[i + 1], 0.8)]);
        hairs(ctx, fr, `rgba(222,146,120,${0.5 * a})`, 0.45);
        lines(ctx, [S.c], `rgba(255,246,240,${0.85 * a})`, front ? 0.9 : 0.6);
        lines(ctx, [S.c.slice(46)], `rgba(222,160,138,${0.6 * a})`, 0.7);
      };
      canal(PI - 0.78, false, 0.4);
      canal(-PI + 0.78, false, 2);
      // 口: 十字の まんなかから さがる みじかい ラッパ形（はばの ひろい ひだの 口。長くしない）
      const top = fhAt(0.05, 0, 0.9);
      const [ux, uy] = [Math.sin(-FH.a), Math.cos(FH.a)]; // かさの じくの むき（下へ）
      const mp = (x, y) => [top[0] + x * uy + y * ux, top[1] - x * ux + y * uy];
      shape(ctx, [mp(-5, -1), mp(-4.4, 5), mp(-6.6, 9), mp(-4.6, 10.8), mp(-2.4, 9.6), mp(0, 11.4), mp(2.4, 9.8), mp(4.6, 10.8), mp(6.6, 8.6), mp(4.4, 5), mp(5, -1)], 'rgba(253,230,218,0.6)', 'rgba(216,142,116,0.35)', 0.4);
      canal(0.78, true, 1.1);
      canal(-0.78, true, 3.2);

      // 手前の すじ（見分けポイント。こく はっきり）
      for (let k = 0; k < N; k++) {
        const th = (k / N) * PI * 2 + jit(0.05);
        if (Math.cos(th) < 0) continue;
        const u0 = k % 2 ? 0.46 + jit(0.1) : 0.12;
        ribs.push([th > PI ? th - PI * 2 : th, u0, 0]);
        spoke(th, u0, k % 2 ? 'rgba(62,48,62,0.6)' : 'rgba(44,32,44,0.82)', k % 2 ? 0.45 : 0.68);
      }
      // ガラスの まるみ: ふちから 7 くらいの はばだけ 青はいいろに
      for (let k = 0; k < 18; k++) shape(ctx, bell, null, 'rgba(84,116,148,0.036)', 0.8 + k * 0.85);
      glow(ctx, -14, -44, 20, '255,255,255', 0.45);
      const shine = (u0, du, th, w, al) => {
        const L = [];
        for (let i = 0; i <= 8; i++) L.push(fhAt(u0 - i * du, th));
        shape(ctx, snake(L, [0.3, w * 0.8, w, w * 0.8, 0.3], 20).outline, `rgba(255,255,255,${al})`, null);
      };
      shine(0.8, 0.062, -1.12, 3.4, 0.9);
      shine(0.9, 0.05, 1.28, 1.8, 0.7);
    });
    shape(ctx, bell, null, edge, 0.7);
    // ふちの うすい まく: 手前の ふちが 下へ まるく さがる
    const front = [fhAt(1, PI / 2), ...rim, fhAt(1, -PI / 2)];
    stroke(ctx, front, 'rgba(255,255,255,0.85)', 1.3);
    stroke(ctx, front.map(([x, y]) => [x, y + 0.9]), edge, 0.6);

    // ---- みじかい しょくしゅ。先が となりと かさならない ように、近すぎる ものは 描かない ----
    const tips = [];
    const put = (p, a, L, w, bend, gap = 1.9) => {
      const t = [p[0] + Math.cos(a + bend) * L, p[1] + Math.sin(a + bend) * L];
      if (tips.some((q) => Math.hypot(q[0] - t[0], q[1] - t[1]) < w * gap)) return;
      tips.push(t);
      club(ctx, p, a, L, w, bend);
    };
    // りんかく（ドームの 左右と 上）: 1本ずつ はなして とびださせる
    for (const [t, L, w] of [[0.03, 15, 3.4], [0.1, 9, 2.8], [0.165, 16, 3.7], [0.23, 11, 3], [0.295, 15, 3.5], [0.36, 8, 2.7], [0.42, 13, 3.4], [0.49, 9.4, 2.9], [0.55, 14, 3.5], [0.62, 8.6, 2.8], [0.685, 15.4, 3.6], [0.75, 10, 2.9], [0.815, 16.6, 3.7], [0.875, 10.4, 3], [0.94, 16, 3.5], [0.99, 9, 2.8]]) {
      const u = Math.abs(1 - t * 2);
      const sd = t < 0.5 ? -1 : 1;
      const p = fhAt(u, (sd * PI) / 2);
      put(p, out(p) + jit(0.3), L, w, -sd * (0.1 + u * 0.35 + rnd() * 0.6)); // 先は 上へ ゆるく そる
    }
    // ふち（手前）: 下と 外へ ひらく。まいた しょくしゅの ところは あける
    for (const [s, L, w] of [[-0.82, 13, 3.4], [-0.45, 14.6, 3.5], [-0.31, 8.6, 2.7], [-0.19, 13, 3.3], [0.14, 12.4, 3.4], [0.25, 8, 2.7], [0.34, 13, 3.4], [0.73, 9.6, 2.8], [0.86, 15, 3.5]]) {
      const p = fhAt(1, s * PI * 0.5);
      put(p, PI / 2 + FH.a - s * 1.0 + jit(0.3), L, w, -s * 0.5 + jit(0.6), 1.6);
    }
    // 面の 上（手前）: 1本ずつ こい すじの 上に つけ、かさの まんなかから 外へ まっすぐ むける。見る 人の ほうを むく まんなかほど みじかく 見える
    // （すじから はなれて ばらばらの むきに すると、ガラスの 上に ういた つぶに 見えた）
    const onRib = (u, th0, len, w) => {
      // 1ぽんの すじに つづけて ならべない（くきに ついた めの ように 見える）
      const far = (b) => Math.abs(b[0] - th0) + b[2] * 0.22;
      const rib = ribs.filter(([, u0]) => u > u0 + 0.06).sort((a, b) => far(a) - far(b))[0];
      rib[2]++;
      const [th] = rib;
      const p = fhAt(u, th);
      const o = fhAt(u, th, 1 + len / FH.R);
      const L = Math.max(w * 2.1, Math.hypot(o[0] - p[0], o[1] - p[1]));
      const dir = Math.atan2(o[1] - p[1], o[0] - p[0]) + jit(0.2);
      const mid = [p[0] + Math.cos(dir) * L * 0.5, p[1] + Math.sin(dir) * L * 0.5];
      if (tips.some((q) => Math.hypot(q[0] - mid[0], q[1] - mid[1]) < w * 2) || dome.some((q) => Math.hypot(q[0] - mid[0], q[1] - mid[1]) < 4.5)) return; // となりや りんかくの 1ぽんと まじわらせない
      put(p, dir, L, w, (Math.sin(th) > 0 ? -1 : 1) * (0.1 + rnd() * 0.4), 2.1);
    };
    for (const [u, list] of [[0.42, [-1.1, -0.36, 0.5, 1.2]], [0.66, [-1.2, -0.66, 0, 0.5, 1]], [0.86, [-1.2, -0.5, 0.24, 0.8]]]) {
      for (const th of list) onRib(u + jit(0.06), th, 12 + rnd() * 3, 2.8 + rnd() * 0.8);
    }
    for (const [u, list] of [[0.22, [-0.9, 0.9]], [0.54, [-0.8, 0.1, 0.9]], [0.76, [-0.95, -0.32, 0.3, 0.76]], [0.93, [-0.86, -0.12, 0.5, 1.1]]]) {
      for (const th of list) onRib(u + jit(0.05), th, 9 + rnd() * 3, 2.2 + rnd() * 0.5);
    }
  },
};

// ---------- サカサクラゲ ----------
// よこから（ななめ上から）の 絵と ま上からの 絵を、おなじ 立体の 点（X 右・Y 手前・Z 上）から つくる。
// なぜ: 平らな 絵として かさと うでを べつべつに 描くと「おわんに 入れた レタス」「お皿の 上の ヒトデ」に 見えた。
// 1つの 立体を 見る 高さだけ かえて うつせば、うでの つけねが 1つの まんなかに あつまり、かさも 平たい まま すじが つながる。
// - かさ: はば 150 の ひらたい やわらかい 円ばん。18の ゆるい 波（1つずつ もちあがり方が ちがう）に、ちいさな 弁が 4まいずつ。
//   大きな 弁だけだと 貝がらや パイの ふちに 見えた。色は まんなかだけ ちゃいろ、外がわは すきとおった 青白い ゼリーの 色へ
//   （ぜんぶ ちゃいろだと イソギンチャクや 料理の 皿に 見えた）
// - うで: 8ほん。つけね → 4〜5ほんの わき枝 → 小枝。芯は つけねがわで 見え、先ほど ちぢれた ふさに かくれる
//   よこからの 絵では むこうと よこの 5ほんを 高く 立てて、花たばの ように すきまを あけて ひらく
//   （芯を ぜんぶ 上に のせると シカの つの・葉の すじ、ぜんぶ かくすと ポップコーンの かたまりに 見えた）
// - ふさ: ふちどりを しないで、ほそく まるい ひだを 光の むきで 色わけして かさね、まわりに ぼんやりした もやを おく（ふちどると 1つずつ ビスケットに 見えた）
// - うでの くきから、ひらたい へら形の かざり（付属器。白・うすい 青）が すこしだけ はえる。ふちに 糸の しょくしゅは 描かない（本物に ない）
const UD_N = 18; // ふちの 波の 数
const UD_LAP = 4; // 波 1つに ならぶ ちいさな 弁の 数
const udWarp = (a) => 0.24 * Math.sin(a * 2 + 1) + 0.16 * Math.sin(a * 5 + 0.4); // 波の はばを ふぞろいに
const udAng = (k) => { // 波の 番号 → むき（むきが 番号に ゆがみで かかるので 3回 くりかえして もどす）
  let a = (k / UD_N) * PI * 2;
  for (let i = 0; i < 3; i++) a = ((k - udWarp(a)) / UD_N) * PI * 2;
  return a;
};
// かさの 形: R = 半径、lift = もちあがる ところ [むき, はば, たかさ]、up = 波の そりの 大きさ
function udBell({ R, lift = [], up = 2.4, wob = 0.02, lobe = 1 }) {
  const bent = (k) => Math.sin(k * 2.4 + 0.6) * 0.6 + Math.sin(k * 5.1 + 2) * 0.55;
  const rim = (k) => {
    const a = udAng(k);
    const f = k - Math.floor(k);
    const n = ((Math.floor(k) % UD_N) + UD_N) % UD_N;
    const b = (0.5 - 0.5 * Math.cos(2 * PI * f)) ** 0.8 * (n ? 1 : 0.4); // かどの ない なだらかな 波（とがった 切れこみだと パイの ふちに 見える）
    let r = R * (1 + wob * Math.sin(a * 2 + 0.5) + wob * 0.8 * Math.sin(a * 3 + 2)) * (0.95 + (0.032 + 0.018 * bent(n + 3)) * b * lobe);
    let z = 3 + 1.6 * Math.sin(a * 2 + 2.2) + 1.1 * Math.sin(a * 5) + up * b * bent(n);
    for (const [c, w, h] of lift) {
      const d = Math.atan2(Math.sin(a - c), Math.cos(a - c)) / w;
      const g = Math.exp(-d * d);
      z += h * g;
      r *= 1 - 0.0045 * h * g;
    }
    return [a, r, z];
  };
  // ふちの ちいさな 弁（まるい せと あさい くぼみ）。面の いちばん 外がわ だけに きかせる
  const lap = (k) => 0.012 * (Math.abs(Math.sin(k * UD_LAP * PI)) ** 0.9 - 0.4) * (0.8 + 0.35 * Math.sin(Math.floor(k * UD_LAP) * 2.3));
  return {
    rim,
    // 面の 点: k = 波の 番号（こまかく）、t = まんなか 0 → ふち 1
    at: (k, t) => { const [a, r0, z] = rim(k); const r = r0 * (1 + lap(k) * t ** 8); return [Math.cos(a) * r * t, Math.sin(a) * r * t, z * t ** 4]; },
  };
}

// うで 1本の 立体。path = [[まんなかからの きょり, たかさ, むきの ずれ], …]
const v3 = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (v) => { const h = Math.hypot(...v) || 1; return [v[0] / h, v[1] / h, v[2] / h]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix3 = (C, t) => { const n = C.length - 1; const i = Math.min(n - 1, Math.floor(t * n)); return v3(C[i], v3(C[i + 1], C[i], -1), t * n - i); };
const cr = (P, t) => { // とおる 点を なめらかに つなぐ
  const n = P.length - 1;
  const i = Math.min(n - 1, Math.floor(t * n));
  const u = t * n - i;
  const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(n, i + 2)]];
  return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3));
};
// forks = わき枝 [bare からの ずれ, 長さの わりあい]。twist = 枝わかれの 面を 芯の まわりに まわす
// （よこへ のびる うでは そのままだと 枝が 手前と むこうに わかれて、見る 人には 1本の 棒に 見える）
const UD_FORKS = [[0, 1], [0.13, 0.94], [0.26, 0.8], [0.39, 0.64], [0.51, 0.5]];
function udArm({ a, path, seed, w = 9, side = 21, bare = 0.21, fine = 1, forks = UD_FORKS, twist = 0, paddles = [], sg = seed % 2 ? 1 : -1 }) {
  const rnd = seeded(seed);
  for (let i = 0; i < 5; i++) rnd();
  const jit = (v) => (rnd() - 0.5) * 2 * v;
  const P = path.map(([r, z, d = 0]) => [Math.cos(a + d) * r, Math.sin(a + d) * r, z]);
  const stems = [];
  const tufts = [];
  const frame = (C, i) => {
    const T = unit(v3(C[Math.min(C.length - 1, i + 1)], C[Math.max(0, i - 1)], -1));
    const S = unit(cross(T, [0, 0, 1]));
    const U = cross(S, T);
    if (!twist) return [T, S, U];
    const [c, q] = [Math.cos(twist), Math.sin(twist)];
    return [T, v3(v3([0, 0, 0], S, c), U, q), v3(v3([0, 0, 0], U, c), S, -q)];
  };
  // ふさ: 枝の りょうわきから 外へ ひらく 小さな ひだの 扇。from = わきの ふさの はじまり、top = 上がわ（芯を かくす）ふさの はじまり。
  // つけねがわは まばらで 大きく、先ほど こまかく つまる（同じ 大きさが ならぶと ポップコーンに 見える）
  const cover = (C, W, from, top, size) => {
    const n = C.length - 1;
    const len = C.slice(1).reduce((s, p, i) => s + Math.hypot(...v3(p, C[i], -1)), 0);
    const put = (p, d, r, t) => tufts.push([p, v3(p, unit(d), r), r, rnd() * 6.28, t]);
    for (const s of [-1, 1, 0]) {
      let t = (s ? from : top) + rnd() * 0.06;
      while (t < 1) {
        const [T, S, U] = frame(C, Math.min(n, Math.round(t * n)));
        const wd = (W[0] + (W[1] - W[0]) * t) * 0.5;
        const r = size * (1.15 - 0.45 * t) * (0.6 + rnd() * 0.8) * Math.min(1, 0.6 + (t - from) * 2.5);
        const p = v3(v3(mix3(C, t), S, s * wd * 0.75), U, (s ? 0.35 : 0.9) * wd);
        put(p, s ? v3(v3(v3([0, 0, 0], S, s), T, 0.45 + jit(0.45)), U, 0.3 + jit(0.4)) : v3(v3(U, T, 0.5 + jit(0.6)), S, jit(0.8)), s ? r : r * 0.85, t);
        t += (r * (s ? 1.18 : 1.9)) / len;
      }
    }
    const [T, S] = frame(C, n);
    for (const j of [-0.8, 0, 0.8]) put(C[n], v3(T, S, j), size * 0.8, 1);
  };
  // 枝: もとの 枝の t の ところから、わき s へ
  const branch = (C, t, s, L, wd, lvl) => {
    const i = Math.round(t * (C.length - 1));
    const [T, S, U] = frame(C, i);
    const g = 0.92 + jit(0.16);
    const d = unit(v3(v3([T[0] * Math.cos(g), T[1] * Math.cos(g), T[2] * Math.cos(g)], S, s * Math.sin(g)), U, 0.1 + jit(0.16)));
    const e = unit(v3(v3(d, T, 0.8 + jit(0.3)), U, jit(0.3)));
    const Q = [];
    for (let j = 0; j <= 6; j++) {
      const u = j / 6;
      Q.push(v3(v3(C[i], d, L * u * (1 - u * 0.5)), e, L * 0.5 * u * u));
    }
    const W = [wd, wd * 0.4];
    stems.push([Q, W, lvl]);
    if (lvl < 2 && L > 13) {
      branch(Q, 0.44 + jit(0.08), s, L * 0.5, wd * 0.62, 2);
      branch(Q, 0.64 + jit(0.08), -s, L * 0.44, wd * 0.6, 2);
    }
    cover(Q, W, lvl < 2 ? 0.2 : 0.14, lvl < 2 ? 0.66 : 0.4, (lvl < 2 ? 3.7 : 3.2) * fine);
  };
  const low = forks === UD_FORKS ? 0 : 0.2; // 高く 立つ うでは、枝わかれより 下の くきにも ふさを つける（はだかの くきは 木の みきに 見えた）
  const C = [];
  for (let j = 0; j <= 20; j++) C.push(cr(P, j / 20));
  const W = [w, w * 0.3];
  stems.push([C, W, 0]);
  // わき枝は 左右 かわるがわる。先ほど みじかい
  forks.forEach(([t, k], j) => branch(C, bare + t + jit(0.025), j % 2 ? -sg : sg, side * k * (0.92 + rnd() * 0.16), w * (0.52 - j * 0.05), 1));
  cover(C, W, bare - 0.05 - low, bare + (forks === UD_FORKS ? 0.4 : 0.1), 3.7 * fine);
  // かざり: [芯の どこから, わきの むき, ながさ, はば, 青いか, まがり]
  const flaps = paddles.map(([t, s, L, wd, blue, bend]) => {
    const [T, S, U] = frame(C, Math.round(t * 20));
    return [v3(v3(mix3(C, t), U, 1.5), S, s * w * 0.4), unit(v3(v3(v3([0, 0, 0], T, 0.7), S, s * 0.95), U, 0.6)), L * 1.35, wd, blue, bend];
  });
  return { C, stems, tufts, flaps, tall: forks !== UD_FORKS };
}

// 小さな まるい 形を たくさん 1つの パスで ぬる。list = [はじめの 点, 曲線の 6つの 数, …]（ひだ 1つ = 曲線 1本: 点を ならべるより まるくて はやい）。
// closePath を よばない（ぬりは ひとりでに とじる。1つの パスで 何百回も とじると、とじる たびに おそく なる）
function chips(ctx, list, color, dx = 0, dy = 0) {
  if (!list.length) return;
  ctx.beginPath();
  for (const l of list) {
    ctx.moveTo(l[0][0] + dx, l[0][1] + dy);
    for (let i = 1; i < l.length; i++) { const q = l[i]; ctx.bezierCurveTo(q[0] + dx, q[1] + dy, q[2] + dx, q[3] + dy, q[4] + dx, q[5] + dy); }
  }
  ctx.fillStyle = color;
  ctx.fill();
}
// fills と 同じ（なめらかな 形を まとめて ぬる）。とじないので はやい
function blobs(ctx, list, color) {
  ctx.beginPath();
  for (const l of list) trace(ctx, [...l, l[0]], false);
  ctx.fillStyle = color;
  ctx.fill();
}
// かげの 台 → ひだの かげ → 光 → ひだの 先。ちゃいろ・みどりっぽい
const UD_SKIN = [['rgba(120,99,53,0.7)', '#8f7843', '#a28a54', '#b7a16c', '#cab78a', 'rgba(251,244,222,0.6)'], ['rgba(108,100,54,0.7)', '#837a45', '#988e56', '#ada46d', '#c2ba8b', 'rgba(249,245,224,0.6)']];

// 立体の うで → ぬる ための 部品（うつした 点・かさなりの 順・あかるさ）。1ど つくったら とって おく（絵は いつも 同じ）
function udProject(arm, see, light) {
  const raw = arm.tufts.map(([p, q, r, h, t]) => ({ p: see.p(p), q: see.p(q), r, h, t, d: see.d(q) })).sort((a, b) => b.d - a.d);
  // 手前の ふさに ほとんど かくれる ふさは はぶく（見た目は 同じで はやい）
  const T = [];
  for (const t of raw) if (!T.some((o) => Math.hypot(o.q[0] - t.q[0], o.q[1] - t.q[1]) < o.r * 0.78)) T.push(t);
  const [d0, d1] = [Math.min(...T.map((t) => t.d)), Math.max(...T.map((t) => t.d))];
  const LAY = 2;
  const layers = Array.from({ length: LAY }, () => ({ soft: [], base: [], tip: [], tone: [[], [], [], []] }));
  const [twigs, flaps] = [[], []];
  const li = (d) => Math.max(0, Math.min(LAY - 1, Math.floor(((d - d0) / (d1 - d0 + 0.01)) * LAY)));
  // うでの まんなかの 線からの ずれ（左上がわ = 光、右下がわ = かげ）で うで ぜんたいの まるみを 出す
  const axis = arm.C.map(see.p);
  const lit = (t) => {
    let [best, a] = [1e9, axis[0]];
    for (const p of axis) { const h = Math.hypot(p[0] - t[0], p[1] - t[1]); if (h < best) [best, a] = [h, p]; }
    return ((a[0] - t[0]) * 0.5 + (a[1] - t[1]) * 0.85) / 13;
  };
  // ふさ 1つ = 外へ ひらく ほそい ゆび形の ひだの 扇（6〜8本）。見る 人の ほうを むく ふさは まるく ひらく。
  // 先の われた はばの ある ひだに こい かげを つけると、かたい 葉（ブロッコリー・サンゴ）に 見えた。
  // ほそく まるい ひだを うすい 色の 台に かさねると、水に ゆれる やわらかい へりに 見える
  const puff = (L, t, lum, near) => {
    const [vx, vy] = [t.q[0] - t.p[0], t.q[1] - t.p[1]];
    const face = Math.hypot(vx, vy) / t.r; // 1 = 横むき、0 = こちらむき
    const open = face > 0.45 ? 1.05 + (1 - face) * 1.6 : PI * 0.88;
    const h0 = Math.atan2(vy, vx);
    const n = t.r > 2.5 ? 7 : 5;
    const [ox, oy] = [t.p[0] + vx * 0.1, t.p[1] + vy * 0.1];
    const hem = [[ox, oy]];
    for (let i = 0; i < n; i++) {
      const e = (i / (n - 1)) * 2 - 1;
      const h = h0 + e * open + Math.sin(i * 2.7 + t.h * 3) * 0.16;
      const len = t.r * (i % 2 ? 0.94 : 1.2) * (1 - 0.14 * Math.abs(e) + 0.2 * Math.sin(i * 4.1 + t.h * 5)) * (0.75 + 0.25 * face);
      const [cx, cy] = [Math.cos(h), Math.sin(h)];
      const w = 0.44 + t.r * 0.08 + 0.07 * Math.sin(i * 1.9 + t.h * 7);
      const bend = 0.5 * Math.sin(i * 1.3 + t.h * 4);
      const pt = (u, v) => [ox + cx * len * u - cy * w * v, oy + cy * len * u + cx * w * v];
      const tip = pt(0.8, 0);
      if (near.some((o) => Math.hypot(o.m[0] - tip[0], o.m[1] - tip[1]) < o.r * 0.84)) continue; // 手前の ふさに かくれる ひだ
      const q = lum - cx * 0.6 - cy * 0.9 + Math.sin(i * 3.3 + t.h) * 0.35;
      L.tone[Math.max(0, Math.min(3, Math.floor(q - 0.35)))].push([pt(0.12, 0), [...pt(1.32, -3.2 + bend), ...pt(1.32, 3.2 + bend), ...pt(0.12, 0)]]);
      if (q > (i % 2 ? 2.2 : 1.5)) L.tip.push([pt(0.55, bend * 0.4), [...pt(1.24, -2.3 + bend), ...pt(1.24, 2.3 + bend), ...pt(0.55, bend * 0.4)]]);
    }
    // 台: ひだの 扇の 根もとを つつむ、3つ こぶの やわらかい 形（ひだの 先は 台から 出して、へりを けばだたせる）
    for (let i = -1; i < 2; i++) {
      const g = open * 0.36;
      const at = (h, u) => [ox + Math.cos(h) * t.r * u, oy + Math.sin(h) * t.r * u];
      const c = h0 + i * open * 0.74;
      const f = 0.8 + 0.2 * face;
      hem.push([...at(c - g * 1.25, 1.32 * f), ...at(c + g * 1.25, 1.32 * f), ...(i < 1 ? at(c + open * 0.37, 0.76 * f) : [ox, oy])]);
    }
    L.base.push(hem);
    const [mx, my] = mix(t.p, t.q, 0.6);
    if (!L.soft.some((o) => Math.hypot(o[0] - mx, o[1] - my) < 3.9)) L.soft.push([mx, my, 3.8]); // ちかい ものは 1つで まにあう（はやく する）
  };
  T.forEach((t) => { t.m = mix(t.p, t.q, 0.5); });
  T.forEach((t, i) => {
    const f = (t.d - d0) / (d1 - d0);
    puff(layers[li(t.d)], t, 1.35 + light + f * 1 + lit(t.q) * 1.3 + t.t * 0.4 + Math.sin(t.h * 5) * 0.45, T.slice(0, i));
  });
  for (const [C, W, lvl] of arm.stems) {
    if (lvl < 2) continue; // 太い つけねと 大きな 枝は さきに まとめて ぬって ある（udRoots）
    twigs.push(snake(C.map(see.p), [W[0], (W[0] + W[1]) / 2, W[1]], 5).outline);
  }
  for (const [p, d, L, wd, blue, bend] of arm.flaps) {
    const S0 = unit(cross(d, [0, 0.8, 0.6]));
    const sp = [0, 0.3, 0.65, 1].map((u) => see.p(v3(v3(p, d, L * u), S0, bend * L * Math.sin(u * 2.4) * 0.4)));
    // ひらたい リボンの へら: はばが すこし うねる（つるりと した しずく形だと 水てきに 見える）
    const W = [3.4, 2.3, 2.1, 2.5, 3.3, 3.7, 4.4, 4.2, 2.6]; // つけねは くきへ なだらかに ひろがる
    const S = snake(sp, W.map((v) => v * wd), 10);
    flaps.push({
      blue,
      outline: S.outline,
      wide: snake(sp, W.map((v) => v * wd + 0.5), 10).outline,
      a: sp[0],
      b: sp[3],
      side: [...S.c.slice(3, 9), ...S.down.slice(3, 9).reverse()],
      gloss: S.c.slice(3, 9).map((_, i) => mix(S.up[i + 3], S.down[i + 3], 0.38)),
    });
  }
  return { layers, twigs, flaps };
}
// おなじ 色で かさならない うで どうしを 1つに まとめる（ぬる 回数を へらす）
const udMerge = (list) => ({
  layers: list[0].layers.map((_, i) => ({ soft: list.flatMap((A) => A.layers[i].soft), base: list.flatMap((A) => A.layers[i].base), tip: list.flatMap((A) => A.layers[i].tip), tone: [0, 1, 2, 3].map((q) => list.flatMap((A) => A.layers[i].tone[q])) })),
  twigs: list.flatMap((A) => A.twigs),
  flaps: list.flatMap((A) => A.flaps),
});

// うで 2ほん 1組を ぬる。far = 遠さ（うすく つめたい 色に する）。奥の 段から: かげ → ひだ（くらい 色 → あかるい 色）
function udPaintArm(ctx, { layers, twigs, flaps }, { far = 0, skin = 0 } = {}) {
  const c = (col) => (far && col[0] === '#' ? mixCol(col, '#dfe3d6', far) : col);
  const tone = UD_SKIN[skin].map(c);
  blobs(ctx, twigs, c('#d6ccaa'));
  layers.forEach((L) => {
    // ふさの まわりの ぼんやりした もや: 細い ひだの あいだを すきとおった 色で うめて、ぬれた ゼリーの やわらかさを 出す
    for (const [x, y, q] of L.soft) glow(ctx, x, y, q, skin ? '160,154,100' : '172,148,94', 0.42);
    chips(ctx, L.base, tone[0], 0.15, 0.3);
    L.tone.forEach((l, i) => chips(ctx, l, tone[i + 1]));
    chips(ctx, L.tip, tone[5]);
  });
  // かざりは さいごに 描き、つけねを くきの 色から とかす（ふさの 下から 先だけ 出すと、うでに ついて いない ものに 見えた）
  for (const f of flaps) {
    const g = (list) => lgrad(ctx, ...f.a, ...f.b, list);
    shape(ctx, f.wide, g(['rgba(128,132,112,0)', 'rgba(128,132,112,0.35)', 'rgba(118,132,128,0.8)', 'rgba(118,132,128,0.8)']), null);
    shape(ctx, f.outline, g(['rgba(226,221,198,0.5)', '#e9e6d6', ...(f.blue ? ['#dfe9e8', '#cfe0e4'] : ['#f3f3ea', '#f6f7f3'])]), null);
    blobs(ctx, [f.side], 'rgba(130,146,140,0.2)');
    lines(ctx, [f.gloss], 'rgba(255,255,255,0.7)', 0.4);
  }
}
// うでの かげ: かさの 面に おちる やわらかい かげ（まんなかと 手前ほど こい）。これが ないと うでが 皿の 上に ういて 見える
const udShade = (arms, see) => [24, 17, 10].map((w) => arms.map((A) => snake(A.C.slice(0, A.tall ? 9 : 17).filter((_, i) => i % 4 === 0).map((p) => see.p([p[0] + 1.5, p[1] + 2, 1])), [w * 0.7, w, w, w * 0.7, w * 0.3], 6).outline));
// 太い つけね 8ほんと 大きな 枝: 1つの かたまりに ぬる（1本ずつ ふちどると、さした くきに 見える）
function udRootShapes(arms, see) {
  // 先は ふさに かくれる ところで とめる。g = ふちの こい 線の ぶん ふとらせる（線を 引くより はやい）
  const tube = (C, W, n, cut, g = 0) => snake(C.slice(0, cut).map(see.p), W.map((w) => w + g), n);
  const tubes = (g) => arms.flatMap((A) => A.stems.filter((s) => s[2] < 2).map(([C, W, lvl]) => (lvl
    ? tube(C, [W[0], (W[0] + W[1]) / 2, W[1] * 0.7], 6, 7, g)
    : tube(C, [W[0] * 0.8, W[0] * 0.96, W[0] * 0.9, W[0] * 0.7, W[1]], 14, 20, g))));
  return { main: tubes(0).filter((s) => s.c.length > 6), all: tubes(0).filter((s) => s.c.length <= 6).map((s) => s.outline), wide: tubes(1.1).filter((s) => s.c.length > 6).map((s) => s.outline) };
}
function udRoots(ctx, { main, all, wide }, see, hub) {
  const [hx, hy] = see.p([0, 0, hub[1]]);
  blobs(ctx, wide, 'rgba(150,146,112,0.75)');
  blobs(ctx, all, '#d9d3b8');
  for (const s of main) {
    // まるみ: 右下を くらく、左上を あかるく（太さの むきの グラデーション）
    const [a, b] = s.up[5][0] + s.up[5][1] < s.down[5][0] + s.down[5][1] ? [s.up[5], s.down[5]] : [s.down[5], s.up[5]];
    shape(ctx, s.outline, lgrad(ctx, a[0], a[1], b[0], b[1], ['#dddac5', '#f4f3e8', '#e6e4d2', '#d0ccb2', '#b4ae8c']), null);
  }
  // つけねの たての ひだ（つるつるの 棒だと 指や ヒトデに 見える）
  hairs(ctx, main.flatMap((s, j) => [0.3, 0.52, 0.72].map((u, i) => s.c.slice(2, 10).map((_, n) => mix(s.up[n + 2], s.down[n + 2], u + 0.06 * Math.sin(n * 1.6 + i * 2 + j))))), 'rgba(150,140,100,0.22)', 0.4);
  glow(ctx, hx - 0.6, hy - 0.6, hub[0], '235,232,215', 1);
}
// かさの 面の もよう（どちらの 絵も 同じ つくり方）。形を さきに 計算して とって おき、ぬる ときは 色ごとに まとめる
function udSkinShapes(B, see, rnd) {
  const all = (n, fn) => Array.from({ length: n }, (_, k) => fn(k));
  // k の むきへ のびる 先ほそりの すじ。t0 → t1、h = ふちがわの はばの 半分
  const ray = (k, t0, t1, h, ph = 0, end = 0.6) => {
    const [L, Q] = [[], []];
    for (let i = 0; i <= 4; i++) {
      const u = i / 4;
      const m = k + 0.05 * Math.sin(ph + u * 5) * (1 - u);
      const g = h * u ** 1.1 * (1 + 0.16 * Math.sin(ph * 2 + i * 1.9)) * (i === 4 ? end : 1);
      L.push(see.p(B.at(m - g, t0 + (t1 - t0) * u)));
      Q.unshift(see.p(B.at(m + g, t0 + (t1 - t0) * u)));
    }
    return [...L, ...Q];
  };
  // 波と 波の あいだの くぼみ（やわらかい かげ。つよいと 貝がらの うねに 見える）
  const dip = all(UD_N, (k) => ray(k, 0.55, 0.94, 0.24, k, 0.8));
  // しろい すじ: 波の せを ふちまで。はばの ちがう 2まいを うすく かさねて へりを ぼかす（1まいで くっきり 切ると お皿の えがらに 見える）。
  // 長い すじの あいだに みじかい すじと しろい だ円が 輪に ならぶ
  const st = all(UD_N, () => [(rnd() - 0.5) * 0.14, 0.46 + rnd() * 0.16, 0.75 + rnd() * 0.5, rnd() * 6]);
  const white = [0.22, 0.11].map((h) => all(UD_N, (k) => ray(k + 0.5 + st[k][0], st[k][1], 0.965, h * st[k][2], st[k][3])));
  const short = all(UD_N, (k) => ray(k + st[k][0] * 0.6, 0.76 + (st[k][1] - 0.46) * 0.5, 0.965, 0.08 * st[(k + 5) % UD_N][2], st[k][3]));
  const spots = all(UD_N * 2, (i) => {
    const [o, , s, ph] = st[Math.floor(i / 2)];
    const [e, u, f] = [i / 2 + 0.25 + o * 0.5, 0.845 + 0.018 * Math.sin(ph + i), (i % 2 ? 0.75 : 1) * (0.8 + 0.39 * s)];
    return [0, 1, 2, 3, 4, 5].map((j) => see.p(B.at(e + Math.cos((j * PI) / 3) * 0.075 * f, u + Math.sin((j * PI) / 3) * 0.036 * f)));
  });
  // はだに すむ そうるいの こい つぶつぶ
  const grain = all(170, () => [...see.p(B.at(rnd() * UD_N, 0.45 + rnd() * 0.52)), 0.2 + rnd() * 0.3]);
  // ほそい くだ（すいかん）: まんなかから ふちへ。すきとおった からだの 中が 見える
  const canal = all(UD_N * 3, (k) => [0.42 + rnd() * 0.2, 0.68, 0.82, 0.96].map((t, i) => see.p(B.at(k / 3 + 0.17 + 0.05 * Math.sin(k * 2 + i * 1.7), t))));
  const rim = all(UD_N * UD_LAP * 2, (i) => see.p(B.at((i + 0.02) / (UD_LAP * 2), 1)));
  // ふちの すきとおった 帯の 内がわの 線
  const band = [0.965, 0.91].map((t) => all(UD_N * 2, (i) => see.p(B.at(UD_N - i / 2, t))));
  // ぬれた ゼリーの つや: 波の せに ごく みじかく（ぜんぶには つけない: そろうと やきものに 見える）
  const wet = [[0.55, 0.2, 0.93], [3.45, 0.24, 0.94], [7.5, 0.18, 0.93], [10.5, 0.24, 0.93], [12.55, 0.2, 0.94], [16.45, 0.18, 0.94]]
    .map(([k, w, t]) => snake([-1, -0.4, 0.3, 1].map((u) => see.p(B.at(k + u * w, t - 0.01 * u * u))), [0.1, 0.7, 0.9, 0.5, 0.1], 8).outline);
  return { dip, white, short, grain, spots, canal, rim, band, wet };
}
function udSkin(ctx, S) {
  blobs(ctx, S.dip, 'rgba(84,104,104,0.13)');
  hairs(ctx, S.canal, 'rgba(246,248,240,0.45)', 0.4);
  S.white.forEach((l, i) => blobs(ctx, l, `rgba(255,255,252,${[0.42, 0.72][i]})`));
  blobs(ctx, S.short, 'rgba(255,255,252,0.62)');
  ctx.beginPath();
  for (const [x, y, e] of S.grain) {
    ctx.moveTo(x - e * 1.3, y);
    ctx.lineTo(x, y - e);
    ctx.lineTo(x + e * 1.3, y);
    ctx.lineTo(x, y + e);
  }
  ctx.fillStyle = 'rgba(98,86,46,0.24)';
  ctx.fill();
  blobs(ctx, S.spots, 'rgba(255,255,252,0.9)');
}
// ふちへ むかって すきとおる: 輪を かさねて うすく する（ふとい 線を きりぬきの 中で 引くと おそい）
function udMargin(ctx, S) {
  for (const l of S.band) {
    ctx.beginPath();
    trace(ctx, S.rim, true);
    trace(ctx, l, true);
    ctx.fillStyle = 'rgba(240,247,250,0.42)';
    ctx.fill();
  }
  blobs(ctx, S.wet, 'rgba(255,255,255,0.7)');
}
const UD_JELLY = ['#83723c', '#8e7e46', '#9d9159', '#b0ab7f', '#bdc6b8', '#cbd9d9', '#dee9eb'];
const udCache = new Map();
const udOnce = (key, make) => { if (!udCache.has(key)) udCache.set(key, make()); return udCache.get(key); };

const upsideDownJelly = {
  group: 'jelly', level: 2, similar: ['jellyfish', 'spottedjelly', 'nomuraJellyfish'],
  box: [-77, -83, 77, 43.6],
  draw(ctx) {
    // 35度 上から 見る: 奥ゆきは 0.57ばい、高さは 0.82ばいに うつる
    const y = (p) => p[1] * 0.57 - p[2] * 0.82;
    const see = { y, p: (p) => [p[0], y(p)], d: (p) => p[1] * 0.8 + p[2] * 0.6 };
    const B = udBell({ R: 76, lift: [[3.6, 0.42, 10], [0.75, 0.32, 7]], up: 4, lobe: 1.4 });
    const skin = udOnce('sideSkin', () => udSkinShapes(B, see, seeded(18401)));
    const { rim } = skin;
    // ---- かさの 外がわ（下）: ふちの すぐ下に 見える やわらかい あつみ。波に そって まるく まわりこむ ----
    const low = (k, g = 1) => { // g = 1 で いちばん 下の へり
      const [a, r] = B.rim(k);
      const f = Math.max(0, Math.sin(a)) ** 0.9; // よこへ まわるほど うすく
      const q = see.p(B.at(k, 1));
      // うしろがわでは 面の 下に かくす（ふちの くぼみから はみだして 見えない ように）
      return mix(q, mix([q[0] * 0.95, q[1] * 0.95], [Math.cos(a) * r * 0.965, Math.sin(a) * r * 0.56 + 3 * f - 1.7], Math.max(0, Math.min(1, Math.sin(a) * 4))), g);
    };
    const under = Array.from({ length: UD_N * 4 }, (_, i) => low(i / 4));
    shape(ctx, under, vgrad(ctx, 8, 46, ['#cbd8d6', '#c6d4d4', '#e6eef0']), 'rgba(126,148,152,0.6)', 0.35);
    // しろい すじは ふちを こえて 外がわへ つづく（1つの からだに 見せる）
    blobs(ctx, Array.from({ length: UD_N }, (_, k) => k + 0.5).filter((k) => Math.sin(udAng(k)) > 0.1).map((k) => [low(k - 0.17, 0), low(k + 0.17, 0), low(k + 0.12, 0.6), low(k, 0.88), low(k - 0.12, 0.6)]), 'rgba(255,255,253,0.6)');
    // ---- かさの 内がわ（上の 面） ----
    ctx.save();
    ctx.scale(1, 0.62);
    shape(ctx, rim.map((p) => [p[0], p[1] / 0.62]), rgrad(ctx, -4, -4, 80, UD_JELLY), null);
    ctx.restore();
    // もようは ふちの 中に おさまる 形なので、きりぬき（おそい）は 使わない
    udSkin(ctx, skin);
    udMargin(ctx, skin);
    shape(ctx, rim, null, 'rgba(122,146,150,0.75)', 0.35);
    // ---- うで 8ほん: むこう → よこ → 手前 ----
    const { shade, arms } = udOnce('side', () => {
      // 色の おなじ 2ほんずつ（かさならない 組）を いっしょに ぬる
      // むこうと よこの うでは 立ちあがって 花たばの ように ひらく。上の ほうで 枝わかれし、下は ほそい くきだけに して、
      // うでと うでの あいだに すきまを あける（ぜんぶ ふさで うめると、かげが イソギンチャクと 同じ 丸い かたまりに なった）
      const tall = { side: 27, bare: 0.3, fine: 0.98, forks: [[0, 0.8], [0.13, 1], [0.27, 0.95], [0.4, 0.75], [0.53, 0.55]] };
      const pairs = [
        [{ far: 0.12 }, // むこう
          { a: -1.3, path: [[4, 7], [11, 22, 0.06], [20, 41, 0.14], [32, 55, 0.1], [50, 58, 0.12]], w: 8, seed: 18412, ...tall, side: 20, sg: 1 },
          { a: -2.16, path: [[4, 7], [13, 22, -0.1], [25, 39, -0.18], [41, 50, -0.12], [60, 50, -0.16]], w: 8, seed: 18411, ...tall, side: 20, sg: -1 }],
        [{ far: 0.04, skin: 1 }, // ななめ むこう
          { a: -0.56, path: [[4, 7], [16, 19, 0.06], [31, 34, 0.12], [48, 43, 0.08], [67, 41, 0.02]], seed: 18414, ...tall, side: 24 },
          { a: -2.92, path: [[4, 7], [18, 16, -0.06], [34, 33, -0.1], [52, 41, -0.06], [70, 40, -0.02]], seed: 18413, ...tall, side: 22, paddles: [[0.42, -1, 12, 1, true, 0.35]] }],
        [{}, // よこ
          { a: 0.16, path: [[4, 7], [20, 13, 0.1], [38, 22, 0.08], [56, 32, 0], [73, 33, -0.04]], seed: 18416, ...tall, twist: 0.8, paddles: [[0.5, -1, 12, 0.95, false, 0.4]] },
          { a: 2.58, path: [[4, 7], [18, 11], [33, 15, -0.04], [47, 15, 0.02], [60, 10, 0.1]], seed: 18415 }],
        [{ skin: 1 }, // 手前
          { a: 0.94, path: [[4, 7], [18, 11], [34, 16], [49, 16, 0.04], [62, 11, 0.1]], seed: 18418, paddles: [[0.62, 1, 13, 1, true, -0.3]] },
          { a: 1.76, path: [[4, 7], [18, 10], [35, 15, 0.03], [52, 15, 0.02], [67, 9, -0.06]], seed: 18417 }],
      ].map(([q, ...two]) => [q, two.map((o) => udArm({ w: 8.2, side: 24, fine: 0.92, ...o }))]);
      return { shade: udShade(pairs.flatMap((g) => g[1]), see), arms: pairs.map(([q, two]) => [udMerge(two.map((A) => udProject(A, see, 0))), q, udRootShapes(two, see)]) };
    });
    shade.forEach((l) => blobs(ctx, l, 'rgba(74,72,44,0.12)'));
    for (const [A, q, roots] of arms) {
      udRoots(ctx, roots, see, [11, 9]);
      udPaintArm(ctx, A, q);
    }
  },
};

// サカサクラゲを ま上から（2まいめ）: かさの 円ばんの 3分の2を、枝わかれした うで 8ほんの ふさが レースの ように おおう。
// 45度ずつを すこし くずす（まっすぐ そろえると 雪の けっしょうに 見える）。つけねの 8ほんは 数えられる ように ふさを つけない
const UD_PAD = [[[0.6, 1, 13, 1, false, 0.3]], [], [[0.62, -1, 14, 1, true, 0.3]], [[0.55, 1, 11, 0.85, false, -0.3]], [], [[0.6, -1, 13, 1, false, -0.3]], [], [[0.6, -1, 13, 0.9, true, 0.3]]];
const upsideDownJellyTop = {
  box: [-71, -71, 72, 71],
  draw(ctx) {
    const rnd = seeded(18451);
    const see = { y: (p) => p[1], p: (p) => [p[0], p[1]], d: (p) => p[2] * 0.6 + Math.hypot(p[0], p[1]) * 0.1 };
    const B = udBell({ R: 72, up: 0, wob: 0.022 });
    const skin = udOnce('topSkin', () => udSkinShapes(B, see, seeded(18451)));
    const { rim } = skin;
    shape(ctx, rim, rgrad(ctx, -4, -4, 76, UD_JELLY), null);
    udSkin(ctx, skin);
    udMargin(ctx, skin);
    shape(ctx, rim, null, 'rgba(118,142,146,0.85)', 0.5);
    const { shade, arms } = udOnce('top', () => {
      const list = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * PI * 2 + 0.2 + (k % 2 ? -0.03 : 0.03) + (rnd() - 0.5) * 0.06;
        const b = (rnd() - 0.5) * 0.2;
        const L = 54 + rnd() * 5;
        list.push(udArm({ a, path: [[4, 7], [L * 0.32, 10, b * 0.3], [L * 0.58, 13, b], [L * 0.8, 13, b * 0.6], [L, 9, -b * 0.3]], seed: 18461 + k, w: 11, side: 22, bare: 0.22, fine: 0.94, paddles: UD_PAD[k] }));
      }
      return { shade: udShade(list, see), arms: [0, 1, 2, 3].map((k) => [udMerge([udProject(list[k], see, 0.5), udProject(list[k + 4], see, 0.5)]), { skin: k % 2 }, udRootShapes([list[k], list[k + 4]], see)]) };
    });
    shade.forEach((l) => blobs(ctx, l, 'rgba(74,72,44,0.11)'));
    for (const [A, q, roots] of arms) {
      udRoots(ctx, roots, see, [11, 7]);
      udPaintArm(ctx, A, q);
    }
  },
};

// ---------- ゴカイの なかま ----------

// イバラカンザシの えら 1つ（らせん）。b = いちばん 下の だんの まんなか、t = てっぺん、R = 下の だんの 半径、flip = 左右（-1 / 1）。
// ほそい じくの まわりを、1まいの 羽の 帯が 6かい まわりながら のぼる。下ほど 広く、上へ すぼまって とがる。
// - 帯は 羽の 形の 糸（鰓糸）を 1本ずつ ならべて つくる。糸には 両がわに こまかい 毛（羽枝）が はえて いて、すきまから 光が とおる
//   （面で ぬると 赤い サンゴや 五重の塔に、まっすぐな 線だけで うめると ブラシや 布の フリルに 見えた）
// - 色は 糸の つけねから 先まで なめらかに かわる（色の 帯を 3つ かさねたら、しまもようの スカートに 見えた）
// - だんどうしは すこし かさなり、じくは ほとんど かくれる（じくが 長く 見えると 木の みきに 見えた）
const smooth = (x) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
const clear = (c, a) => (c[0] === '#' ? mixCol(c, c, 0) : c).replace('rgb(', 'rgba(').replace(')', `,${a})`);
const CT_E = 0.52; // 見おろす 角度（sin）
function gillCone(ctx, { b, t, R, k, flip, pal, seed, lift = 0.07, turns = 6, bow = 0, fold = 0 }) {
  const [dark, base, light, white, stalk] = pal;
  const rnd = seeded(seed);
  const small = k < 0.6;
  const [dx, dy] = [t[0] - b[0], t[1] - b[1]];
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / len, dx / len]; // じくに 直角（右むき）
  const [p1, p2, p3] = [rnd() * 6, rnd() * 6, rnd() * 6];
  // m = 何まわりめか → じくの どこか（0〜1）。上ほど つまる。だんの 間かくは すこし ふぞろい（左右の えらを 判こに しない）
  const lv = (m) => {
    const q = Math.max(0, Math.min(1, m / turns));
    return 1 - (1 - q) ** 1.3 + 0.012 * Math.sin(q * 15 + p1) * q * (1 - q) * 4;
  };
  const axis = (s) => {
    const h = 4 * bow * s * (1 - s);
    return [b[0] + dx * s + nx * h, b[1] + dy * s + ny * h];
  };
  const rad = (s) => R * (1 - 0.93 * s ** 1.25) * (1 + 0.03 * Math.sin(s * 11 + p2));
  const tilt = Math.atan2(dx, -dy) * 0.5;
  const [ca, sa] = [Math.cos(tilt), Math.sin(tilt)];
  const put = (c, x, y) => [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca];
  // m まわりめの 糸の つけね・長さ・むき。帯は 手前では ゆるく、じくの うしろで おおく のぼる（ずっと 同じ かたむきだと ねじに 見えた）
  const root = (m, w = 1) => {
    const f = m - Math.floor(m);
    const s = lv(m - f + (f < 0.5 ? f * 0.6 : 0.3 + 0.7 * smooth((f - 0.5) * 2)));
    const a = f * PI * 2;
    const [cs, sn] = [Math.cos(a), Math.sin(a)];
    const begin = 0.35 + 0.65 * smooth((m + 0.45) * (fold ? 0.55 : 1.6)); // 帯の はじまりは せまく（切りっぱなしの 布に しない）
    const inner = 1 - 0.3 * Math.max(0, -cs) * (1 - s) ** 1.8; // となりの えらとの あいだは 糸が みじかい
    return { c: axis(s), r: rad(s) * begin * inner * w, cs, sn, s };
  };
  // 糸の 上の 点（u = 0 つけね 〜 1 先）。すこし 上へ そり、bend だけ よこへ ながれる
  const on = (o, u, bend = 0.12) => {
    const d = bend * u * u;
    const q = o.sn + o.cs * d;
    const up = lift + 0.4 * o.s ** 3 + fold;
    return put(o.c, (o.cs - o.sn * d) * flip * o.r * u * (1 - fold * 0.3), o.r * (q * u * (q > 0 ? CT_E : CT_E * 0.76) - up * u * u));
  };
  const wave = (m) => 1 + 0.028 * Math.sin(m * 21 + p3) + 0.022 * Math.sin(m * 47 + p1);
  // 帯の 1きれ。sec の まえの 半分が 手前、あとの 半分が じくの うしろ
  const piece = (m0, m1, back) => {
    const mid = root((m0 + m1) / 2);
    const side = mid.cs * flip; // -1 = 左（光の がわ）
    const lit = (back ? 0.12 : 0.55) - side * (back ? 0.18 : 0.4);
    // 色は じくから 糸の 先までの まるい グラデーション（糸 1本ずつが つけねから 先へ なめらかに かわる）
    const tip = on(mid, 1);
    const L = Math.max(1.4 * k, Math.hypot(tip[0] - mid.c[0], tip[1] - mid.c[1]) * 1.03);
    const g = (list) => rgrad(ctx, mid.c[0], mid.c[1], L, list);
    // うしろの 半分は 上の だんの かげ（手前の ふちが あかるく 前へ 出て、うずを まいて 見える）
    const deep = mixCol(dark, base, back ? 0 : 0.1 + lit * 0.2);
    const body = mixCol(dark, base, back ? 0.3 + lit * 0.4 : 0.72 + lit * 0.28);
    const pale = mixCol(base, light, back ? lit * 0.5 : 0.25 + lit * 0.75);
    const hem = mixCol(light, white, back ? 0.1 + lit * 0.5 : 0.6 + lit * 0.4);
    // うすい まく: おくの 糸が すきまを うめて 見える ところ。先へ いくほど すきとおる
    const N = small ? 4 : 3;
    ctx.beginPath();
    const E = [];
    for (let i = 0; i <= N; i++) E.push(root(m0 + ((m1 - m0) * i) / N, wave(m0 + ((m1 - m0) * i) / N)));
    E.forEach((o, i) => (i ? ctx.lineTo(...on(o, 0.04)) : ctx.moveTo(...on(o, 0.04))));
    for (let i = N; i >= 0; i--) ctx.lineTo(...on(E[i], 0.95));
    ctx.closePath();
    ctx.fillStyle = g([clear(deep, 0.95), clear(deep, 0.9), clear(mixCol(dark, base, back ? 0.1 : 0.5), back ? 0.9 : 0.78), clear(mixCol(base, light, back ? 0 : 0.45), 0.6), clear(hem, 0.52), clear(hem, 0.12)]);
    ctx.fill();
    // 糸と 毛
    const rows = [];
    const down = [];
    const gap = (small ? 1.25 : 1.66) * (back && !small ? 1.35 : 1);
    for (let m = m0 + rnd() * 0.004; m < m1;) {
      const odd = rnd();
      const o = root(m, wave(m) * (0.94 + rnd() * 0.08) * (odd < 0.05 ? 0.86 : 1));
      const bend = 0.12 + (rnd() - 0.5) * 0.12 + (odd > 0.94 ? 0.14 : 0); // ときどき 1本だけ よこへ ながれる
      rows.push([on(o, back ? 0.3 : small ? 0.24 : 0.06, bend), on(o, 0.55, bend), on(o, back ? 0.95 : 1, bend)]);
      // 羽枝（糸の 両がわの こまかい 毛）: 中ほどは まくの 色に まかせ、りんかくに 出る 先だけ 1本ずつ ひらく（ぜんぶに はやすと おそい）
      const h = (small ? 1.7 : 1.9) * k * Math.min(1, 0.4 + (o.r / k) * 0.05);
      const [tx, ty] = [-o.sn * flip * h * 0.5, o.cs * CT_E * h * 0.5];
      const c = on(o, 0.84, bend);
      const e = on(o, 1.03, bend);
      const j = rnd() * 0.4;
      const q = mix(c, e, 0.6 + j);
      if (!small && !back) down.push([c, [e[0] + tx * j, e[1] + ty * j]]);
      if (!small || !back) down.push([[c[0] + tx, c[1] + ty], [e[0] + tx * 1.5, e[1] + ty * 1.5]]);
      if (!small) down.push([[c[0] - tx, c[1] - ty], [q[0] - tx * 1.4, q[1] - ty * 1.4]]);
      m += (gap / (Math.max(2 * k, o.r) * (0.45 + 0.55 * Math.abs(o.sn)) * PI * 2)) * (0.75 + rnd() * 0.5);
    }
    if (back || small) { // うしろと 小さい えらは、まくの グラデーションの 上に すきとおる 1色の 線で たりる（色の ちがう 線を つなぐと 棒の つぎめが 見えた）
      hairs(ctx, rows, clear(back ? mixCol(base, light, small ? 0.3 : 0.15 + lit * 0.5) : pale, back ? 0.62 : 0.8), small ? 0.34 : 0.4);
    } else {
      hairs(ctx, rows, g([deep, mixCol(dark, base, 0.6), mixCol(base, light, lit * 0.35), pale, mixCol(light, white, 0.1 + lit * 0.35), hem]), 0.5);
    }
    hairs(ctx, down, hem, small ? 0.36 : 0.32);
  };
  const turn = (n, back) => {
    const SEC = small || n > 2 ? 4 : 8; // 1まわりを いくつに 分けて 光を かえるか（大きい だんで あらいと、折り紙の 面に 見えた）
    for (let q = back ? SEC / 2 : 0; q < (back ? SEC : SEC / 2); q++) {
      const m0 = n + q / SEC;
      if (m0 > -0.46 && m0 < turns - 0.04) piece(m0, Math.min(turns - 0.001, m0 + 1 / SEC + 0.006), back);
    }
  };
  // じくの 1ふし: だんの あいだに すこしだけ のぞく。上の だんの かげで 上ほど くらい
  const stem = (n) => {
    const S = [0, 0.4, 0.8, 1.2].map((q) => lv(Math.min(turns - 0.4, n + q)));
    const w = (s) => R * 0.036 * (1 - 0.7 * s) + 0.1 * k;
    const edge = (d) => S.map((s) => { const c = axis(s); return [c[0] + nx * d * w(s), c[1] + ny * d * w(s)]; });
    const [l, r] = [edge(-1), edge(1)];
    ctx.beginPath();
    [...l, ...r.reverse()].forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.closePath();
    ctx.fillStyle = lgrad(ctx, ...l[1], ...r[2], stalk);
    ctx.fill();
  };
  // てっぺん: ふさが すぼまって とがる
  const top = () => {
    const [p, q] = [axis(0.92), axis(1.03)];
    const tuft = [-2, -1, 0, 1, 2].map((i) => [p, [q[0] + nx * i * 0.5 * k, q[1] + ny * i * 0.5 * k + Math.abs(i) * 1.1 * k]]);
    hairs(ctx, tuft, mixCol(base, light, 0.3), 0.5 * k);
    hairs(ctx, tuft.map(([v, c]) => [mix(v, c, 0.65), c]), mixCol(light, white, 0.6), 0.42 * k);
  };
  return { turn, stem, top, turns };
}

// 2つの えらを 下の だんから いっしょに かさねる（かたほうを ぜんぶ 描いてから もう かたほうを のせると、まんなかに まっすぐな 切れめが 出た）
function gillPair(ctx, cones) {
  for (let n = -1; n < cones[0].turns; n++) { // -1 = 帯の はじまり（じくの うしろ）
    for (const c of cones) c.turn(n, true);
    if (n < 0) continue;
    for (const c of cones) c.stem(n);
    for (const c of cones) c.turn(n, false);
  }
  for (const c of cones) c.top();
}

// イバラカンザシの 1ぴき。(x0, y0) = あなの まんなか、k = 大きさ、lean = からだ ぜんたいの かたむき、hide = 半分 ひっこんだ すがた。
// 白い くだの 口 → やわらかい えり → 2つに わかれる くび → えら 2つ、が ひとつづき（えらだけを 地面に 立てると 2本の 木に 見えた）
function treeWorm(ctx, x0, y0, k, pal, seed, { hide = false, lean = 0, tall = 1 } = {}) {
  const [dark, base, light, white, , skin] = pal;
  const at = (x, y) => [x0 + x * k, y0 + y * k];
  const P = (x, y) => spin([at(x, y)], lean, x0, y0)[0];
  const hair = Math.max(0.28, 0.42 * k);
  const rnd = seeded(seed + 7);
  // ---- くだの 口: サンゴに うまった 石灰の くだ。ざらざらの うすい ふちだけが のぞく（あつい ふちに すると、おいた せとものの 皿に 見えた） ----
  const RX = 13.2;
  const RY = 4.9;
  const ring = (rx, ry, rough) => ell(0, 0, rx, ry, 26).map(([x, y]) => at(x + (rnd() - 0.5) * rough, y + (rnd() - 0.5) * rough * 0.6));
  shape(ctx, ring(RX + 0.9, RY + 0.9, 0.7), lgrad(ctx, ...at(-RX, -3), ...at(RX, 4), ['#fffdf6', '#f1eadb', '#c9bb9c']), 'rgba(120,98,64,0.5)', hair * 0.8);
  shape(ctx, ring(RX - 1, RY - 0.8, 0.35), lgrad(ctx, ...at(-8, -4), ...at(6, 5), ['#170d0c', '#2f1d18', '#5d4536']), 'rgba(80,60,40,0.6)', hair * 0.7);
  // 手前の ふち。右の とげは ふちが そのまま 三角に のびた もの（この なかまの くだの しるし）
  const lip = () => {
    const pts = [[-RX - 0.6, -0.4], [-RX + 1.2, 0.8], [-7, 3.3], [0, 4.2], [6.6, 3.4], [10.8, 1.2], [13, -2], [16.6, -7, 1], [15.6, -0.8], [13.6, 2.6], [7.4, 5.2], [0, 6.1], [-7.4, 5.1], [-RX + 0.8, 2.6]];
    shape(ctx, pts.map(([x, y, c]) => [...at(x + (c ? 0 : (rnd() - 0.5) * 0.5), y + (c ? 0 : (rnd() - 0.5) * 0.35)), c]), lgrad(ctx, ...at(-RX, 0), ...at(RX + 3, 0), ['#fffefa', '#f8f2e4', '#d3c5a6']), 'rgba(120,98,64,0.6)', hair * 0.75);
  };
  // サンゴの 肉が くだの 外がわへ はい上がる（ふちが ぜんぶ 見えると、サンゴの 上に のせた うつわに 見えた）
  const over = () => {
    const edge = [[-15, -0.6, 1], [-13.2, 2], [-10.6, 4], [-7, 4.9], [-3.4, 5.8], [1, 5.5], [5, 5.6], [8.6, 4.4], [11.4, 3.5], [13.6, 1.4], [15.6, -0.8, 1]].map(([x, y, c]) => [...at(x, y), c]);
    const low = [[15.4, 2.8], [11.4, 6.2], [5, 8.3], [-4, 8.4], [-11, 6.3], [-15, 2.8]].map(([x, y]) => at(x, y));
    shape(ctx, [...edge, ...low], vgrad(ctx, at(0, 0)[1], at(0, 8.4)[1], ['#efe6c8', 'rgba(236,226,194,0.95)', 'rgba(230,218,182,0)']), null);
    lines(ctx, [edge], 'rgba(112,88,50,0.55)', hair * 0.7);
  };
  const cone = (sd, o) => gillCone(ctx, { k, flip: sd, pal, seed: seed + sd, ...o });
  // ---- ふた（イバラの かんざし）: かたほうの えらの つけねから 出る ほそい えの 先の、うすい まるい ふた。上に 枝わかれした 石灰の とげ ----
  const operculum = (cx, cy, stalk) => {
    const c = P(cx, cy);
    if (stalk) {
      const S = snake(stalk.map(([x, y]) => P(x, y)), [2.5 * k, 1.7 * k, 1.8 * k, 3.6 * k], 14);
      shape(ctx, S.outline, lgrad(ctx, ...P(stalk[1][0] - 1.6, 0), ...P(stalk[1][0] + 1.4, 0.6), [skin[0], skin[1], skin[2]]), clear(dark, 0.6), hair * 0.6);
    }
    const lid = ell(c[0], c[1], 5.2 * k, 2.1 * k, 18, 0.2);
    shape(ctx, lid.map(([x, y]) => [x - 0.1 * k, y + 0.8 * k]), '#a98a64', 'rgba(110,82,50,0.9)', hair * 0.6);
    shape(ctx, lid, lgrad(ctx, ...P(cx - 5, cy - 2), ...P(cx + 5, cy + 2), ['#fffcf3', '#efe4cd', '#cbb38c']), 'rgba(124,96,62,0.9)', hair * 0.6);
    // とげは 長さも むきも ふぞろい（そろえると シカの つのの かざりに 見えた）
    const horns = [];
    for (const [x, y, d, l] of [[-3.4, -0.8, -0.72, 4.4], [-1, -0.5, -0.2, 5.8], [1.4, -0.1, 0.22, 4.9], [3.5, 0.8, 0.8, 4.6]]) {
      const q = (u, s) => P(cx + x + Math.sin(d + s) * l * u, cy + y - Math.cos(d + s) * l * u);
      horns.push([q(0, 0), q(0.5, 0.06), q(1, -0.2)], [q(0.42, 0.04), q(0.86, 0.5)]);
      if (l > 5) horns.push([q(0.62, 0), q(0.98, -0.55)]);
    }
    lines(ctx, horns, 'rgba(112,84,52,0.95)', 0.95 * k);
    lines(ctx, horns, '#fdf5e2', 0.55 * k);
  };

  if (hide) {
    // えらを すぼめて あなへ しずむ とちゅう。手前の ふちより 上だけに 描く（あなの 中は かくれる）
    within(ctx, [at(-36, -60), at(36, -60), [...at(36, 0), 1], [...at(RX - 1.6, 0.6), 1], at(7, 3), at(0, 3.9), at(-7, 3), [...at(-RX + 1.6, 0.6), 1], [...at(-36, 0), 1]], () => {
      gillPair(ctx, [-1, 1].map((sd) => cone(sd, { b: P(sd * 6.8, 3), t: P(sd * 13.4, -40 - sd * 1.6), R: 17 * k, fold: 0.24, turns: 5 })));
    });
    // 2つの えらの つけねを つつむ 1つの やわらかい えり: あなの 中の 1つの からだから 出て いると わかる ように、いちばん 手前に かぶせる
    // （えらだけだと、あなに べつべつに さした 2本の 木に 見えた）
    const sock = [[-10.2, -7], [-7.2, -8], [-4, -5.6], [0, -3.4], [4, -5.6], [7.2, -8], [10.2, -7], [9.2, -2.8], [8.4, 1.4], [5, 3.7], [0, 4.2], [-5, 3.7], [-8.4, 1.4], [-9.2, -2.8]].map(([x, y]) => P(x, y));
    shape(ctx, sock, vgrad(ctx, P(0, -7)[1], P(0, 4)[1], [skin[0], skin[1], mixCol(dark, base, 0.55)]), clear(dark, 0.7), hair * 0.8);
    lines(ctx, [-7, -4.4, -1.6, 1.6, 4.4, 7].map((x) => [P(x * 0.86, 2.6), P(x * 0.96, -1.6), P(x * 1.12, -4.8)]), clear(dark, 0.35), hair * 0.7);
    operculum(-1.6, -3.4, [[1.6, 3.4], [1.4, 1.4], [0, -1], [-1.2, -2.8]]);
    lip();
    over();
    return;
  }
  // ---- えりと くび: 1つの やわらかい からだが あなの 中から 出て、2つに わかれて そのまま えらの じくに なる ----
  const frill = ell(0, 0.6, 9.4, 3.1, 30).map(([x, y], i) => P(x * (1 + 0.05 * Math.sin(i * 2.6)), y + 0.35 * Math.cos(i * 2.6)));
  shape(ctx, frill, lgrad(ctx, ...P(-9, -2), ...P(9, 3), [mixCol(light, white, 0.45), mixCol(base, light, 0.75), mixCol(dark, base, 0.7)]), clear(dark, 0.55), hair * 0.6);
  const half = [[2, -8.4], [5.2, -11], [8.8, -14.6], [11.6, -20, 1], [14, -20, 1], [13, -14.6], [10.6, -8.4], [8.2, -3.6], [7.4, 1.4]];
  const neck = [[0, -7.4], ...half, [0, 3.2], ...half.map(([x, y, c]) => [-x, y, c]).reverse()].map(([x, y, c]) => [...P(x, y), c]);
  shape(ctx, neck, vgrad(ctx, P(0, -21)[1], P(0, 3)[1], [mixCol(dark, base, 0.8), skin[1], mixCol(skin[1], skin[1], 0), mixCol(dark, base, 0.6)]), clear(dark, 0.7), hair * 0.6);
  if (k > 0.6) within(ctx, neck, () => {
    glow(ctx, ...P(-9, -9), 6 * k, '255,226,206', 0.55); // 左上の 光
    glow(ctx, ...P(5, -5), 6 * k, '255,220,200', 0.28);
    glow(ctx, ...P(12, -7), 7 * k, '90,8,14', 0.4);
    glow(ctx, ...P(0, 3), 8 * k, '60,6,10', 0.5);
    // じくへ つづく たての すじ
    lines(ctx, [-1, 1].flatMap((d) => [0, 1, 2].map((i) => [P(d * (2 + i * 2), 1), P(d * (4 + i * 1.9), -6.4), P(d * (9 + i * 1.7), -14)])), clear(dark, 0.32), 0.35);
  });
  gillPair(ctx, [
    cone(-1, { b: P(-12.6, -19.4), t: P(-25, -77 * tall), R: 23.4 * k, bow: 1.6 * k }),
    cone(1, { b: P(12.6, -18.8), t: P(26, -73 * tall), R: 23 * k, bow: -2 * k }),
  ]);
  operculum(-2.4, -10.6, [[4, 1.6], [4.2, -3], [1.2, -6.4], [-1.9, -9.8]]);
  lip();
  over();
}

// イバラカンザシ（よこ・すこし 上から）: 生きた サンゴ（ひくい まるい ドーム）に うまった くだの 口から、えらだけを 出して いる。
// - 手前に 大きな 1ぴき。えら 2つは つけねが くっつく ほど ちかく、先だけ 22度 ひらく（はなすと 2本の 木や つのに 見えた）
// - おくに 青（ひらいた すがた）と きいろ（半分 ひっこんだ すがた）の 小さな 1ぴきずつ。大きさと かたむきを かえる（ちぢめた うつしに しない）
// - サンゴは ひくく、うすい 色で、こまかい あなだけ（主役は えら。サンゴと まちがえない ように 枝は 出さない）
const CT_DOME = [[-70.2, 18.6], [-69, 16.8], [-65, 13.4], [-58, 10.8], [-49, 7.7], [-39, 5.4], [-28, 4.2], [-15, 2.4], [0, 2.3], [14, 2.7], [26, 3.4], [37, 5.5], [47.5, 7.2], [57, 10.1], [64.5, 13.7], [69, 16.3], [70.2, 18.8], [67.8, 22], [61.4, 23.4], [54, 23], [46, 24.9], [37, 25], [28, 26.6], [16, 26.8], [6, 28], [-5.4, 27.3], [-16, 27.9], [-26, 26.2], [-37, 26], [-45, 24.2], [-54, 24], [-62, 22.4], [-67.8, 21.6]];
// すみか（莢）の 形: ちいさな 星（6つの しきりが 内へ 出る）
const CT_STAR = ell(0, 0, 1, 1, 12).map(([x, y], i) => (i % 2 ? [x * 0.76, y * 0.76] : [x, y]));
const CT_CUP = ell(0, 0, 0.9, 0.9, 6);
const christmasTreeWorm = {
  group: 'fanWorm', level: 3, similar: ['seaanemone', 'seasquirt'],
  box: [-70.5, -73.5, 70.5, 28],
  draw(ctx) {
    const rnd = seeded(18501);
    shape(ctx, CT_DOME, rgrad(ctx, -28, 0, 106, ['#fefaea', '#f8f0d6', '#eadeb6', '#c4b17c']), 'rgba(140,118,72,0.55)', 0.4);
    within(ctx, CT_DOME, () => {
      // ひくい こぶと 色の むら（ぜんぶ 同じ 色だと パンに 見えた）
      for (const [x, y, r, rgb, a] of [[-36, 9, 17, '255,253,240', 0.6], [-22, 16, 15, '190,170,106', 0.32], [32, 9, 15, '255,250,230', 0.5], [44, 19, 15, '150,128,74', 0.26]]) glow(ctx, x, y, r, rgb, a);
      // サンゴの はだ: 1つ 1つの すみか（あさい 星の 形の くぼみ）。左上が かげ、右下の ふちに 光。上と はしほど つぶれて つまる
      for (let j = 0, v = 0.1; v < 1.46; j++) {
        const face = Math.sin(v); // 0 = ドームの てっぺん（よこから 見える）、1 = 正面
        const shine = [];
        ctx.beginPath(); // 1段ずつ ぬる（ぜんぶを 1つの パスに すると とても おそい）
        for (let i = 0; i < 56; i++) {
          const h = ((i + (j % 2) * 0.5 + (rnd() - 0.5) * 0.42) / 56 - 0.5) * PI * 1.02;
          const x = 72 * Math.sin(h);
          const y = 31 - 30 * Math.cos(v) + 19 * (1 - Math.cos(h)) * Math.cos(v) + (rnd() - 0.5) * (0.15 + 0.6 * face);
          if ((x / 15.5) ** 2 + ((y - 12) / 6.6) ** 2 < 1) continue; // くだの まわりは サンゴの 肉が もりあがる
          const q = 0.8 + rnd() * 0.4;
          const rx = 1.36 * Math.max(0.3, Math.cos(h)) * q;
          const ry = (0.26 + 0.78 * face) * q;
          const a = rnd() * 0.5;
          (face > 0.6 ? CT_STAR : CT_CUP).forEach(([p, s], n) => ctx[n ? 'lineTo' : 'moveTo'](x + (p + s * a) * rx, y + (s - p * a) * ry));
          ctx.closePath();
          if (face > 0.35) shine.push([[x + rx * 1.15, y + ry * 0.2], [x + rx * 0.7, y + ry * 1.05], [x - rx * 0.2, y + ry * 1.2]]);
        }
        ctx.fillStyle = 'rgba(150,118,62,0.27)';
        ctx.fill();
        hairs(ctx, shine, 'rgba(255,254,244,0.6)', 0.36);
        v += 0.05 + 0.044 * face;
      }
      // ドームの まるみ: 下と 右が かげ
      ctx.fillStyle = vgrad(ctx, 10, 29, ['rgba(96,74,40,0)', 'rgba(96,74,40,0.1)', 'rgba(84,62,32,0.42)']);
      ctx.fillRect(-80, 0, 160, 34);
      glow(ctx, 69, 17, 30, '92,70,38', 0.24);
      // えらの おとす かげ（光は 左上。かげは 右下へ）
      for (const [x, y, q, a] of [[16, 12, 30, 0.32], [-18, 9, 14, 0.18], [-47, 15, 10, 0.32], [55, 16, 11, 0.32]]) glow(ctx, x, y, q, '92,66,40', a);
      // くだの まわりに もりあがる サンゴの 肉: 左上が あかるく、右下に かげ
      glow(ctx, 5, 18, 16, '110,86,46', 0.4);
      glow(ctx, -11, 14, 9, '255,251,232', 0.7);
    });
    treeWorm(ctx, -50.6, 13, 0.38, ['#122c70', '#2a60c0', '#78b0ee', '#f2f8ff', ['#8ea0c8', '#5a74b0', '#2a3f7c'], ['#c4d8f4', '#6d9ade', '#2f58a8']], 18511, { lean: -0.1, tall: 0.92 });
    treeWorm(ctx, 51.4, 13.4, 0.46, ['#8e5206', '#e39a18', '#ffd25c', '#fffbe8', ['#f4cf80', '#d29a3c', '#8a5c1c'], ['#fff0c0', '#f0c25c', '#b87818']], 18521, { hide: true, lean: 0.08 });
    treeWorm(ctx, 0, 11, 1.08, ['#5c0814', '#c21f2a', '#f0705c', '#fff3e2', ['#d9684a', '#a82a28', '#5c1018'], ['#ffd8c6', '#ee8470', '#b8343a']], 18531);
  },
};

export const SPECIES = {
  murexComb,
  spiderConch,
  flowerHatJelly,
  upsideDownJelly,
  christmasTreeWorm,
};
export const MARK_POINTS = {
  christmasTreeWorm: [[-27, -46], [31, -33], [-57, 1], [-10.6, 12.6]],
  upsideDownJelly: [[22, 40.6], [-21.5, -65], [68, 3], [-40, 15]],
  flowerHatJelly: [[-45.4, -28.5], [42.5, -56.4], [-16, -11], [-5.6, 12.6]],
  spiderConch: [[-46, 13], [-67, -46], [6, -14.5], [12, 24]],
  murexComb: [[46, -3], [-14, 82], [-8.4, -26], [4, -50]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
spiderConch.alt = { ...spiderConchUnder, marks: [[0, 46, 13], [1, 67, -46]] };
upsideDownJelly.alt = { ...upsideDownJellyTop, marks: [[1, 29, 34], [3, -57, 18]] };
