// catalog/sea23.js — うみの ずかん画（v0.56.0 で 足した 20種の うち 2種: ハナイカ・サクラガイ）。
// きまりは catalog/sea.js の 先頭。
// - 2種とも 描く 前に 写真で 体の 比を はかり、その 数を それぞれの 絵の 上に 書いた（文の 説明だけで 描くと 本物から はなれる ため）
// - 写真は 形・比・色を 確かめる ためだけに 使い、りんかくは なぞって いない。むきも かまえも この 絵の ために きめた

import {
  PI, ell, trace, shape, stroke, disc, oval, within, vgrad, hgrad, lgrad, rgrad, seeded, resample, snake,
} from '../draw.js';

// ---------- 部品 ----------

// ふちの ぼけた むら（すこしずつ 小さく して うすく かさねる。1回で ぬると シールを はった ように 見える）
function cloud(ctx, pts, rgb, alpha, steps = 7, shrink = 0.5) {
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x / pts.length;
    cy += y / pts.length;
  }
  ctx.fillStyle = `rgba(${rgb},${alpha / steps * 1.5})`;
  for (let i = 0; i < steps; i++) {
    const k = 1.12 - (shrink * i) / steps;
    ctx.beginPath();
    trace(ctx, pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]), true);
    ctx.fill();
  }
}

// 小さな つぶ 1つ（1つの 絵に 何千も 打つので、円より 軽い 多角形に する。小さい ものは 五角形でも 円に 見える）
const gon = (n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * PI * 2), Math.sin((i / n) * PI * 2)]);
const GON5 = gon(5);
const GON9 = gon(9);
function addDot(ctx, x, y, r) {
  const g = r > 1.1 ? GON9 : GON5;
  ctx.moveTo(x + r, y);
  for (let i = 1; i < g.length; i++) ctx.lineTo(x + g[i][0] * r, y + g[i][1] * r);
  ctx.closePath();
}

// こまかい 点を 1つの パスで ちらす（はこの 中。ところどころ 大きさを かえる）
function specks(ctx, [x0, y0, x1, y1], count, r, color, seed) {
  const rnd = seeded(seed);
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    addDot(ctx, x, y, r * (0.5 + rnd()));
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// 小さな むらを まんなかほど こく 集める（イカの 皮の 色は こまかい つぶの あつまり。1まいの 形で ぬると 絵の具の しみに 見える）
function mottle(ctx, cx, cy, rx, ry, count, rgb, alpha, seed, rot = 0, r = 1.3) {
  const rnd = seeded(seed);
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  // 1回めは 小さく こく、2・3回めは 数を へらして 大きく うすく（ふちが ふわっと する）
  for (let pass = 0; pass < 3; pass++) {
    ctx.beginPath();
    for (let i = 0; i < (count * 0.72) / (1 + pass); i++) {
      const u = (rnd() + rnd() + rnd() - 1.5) * 1.25 * rx;
      const v = (rnd() + rnd() + rnd() - 1.5) * 1.25 * ry;
      const q = r * (0.25 + rnd() * rnd() * 1.1) * (1 + pass * 1.1);
      const x = cx + u * c - v * s;
      const y = cy + u * s + v * c;
      addDot(ctx, x, y, q);
    }
    ctx.fillStyle = `rgba(${rgb},${alpha * [0.66, 0.34, 0.17][pass]})`;
    ctx.fill();
  }
}

// 足もとの すな（ひくく うすく。クイズの かげで 体と くっついて 見えない ように、はしは ほそく きえる）
function sandBed(ctx, x0, x1, y, h, seed) {
  const rnd = seeded(seed);
  const top = [];
  const n = 13;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    top.push([x0 + (x1 - x0) * t, y - Math.sin(PI * t) ** 0.6 * h * (0.42 + rnd() * 0.16)]);
  }
  const low = top.slice(1, -1).reverse().map(([x], i) => [x, y + Math.sin((PI * (i + 1)) / n) ** 0.6 * h * 0.5]);
  const bed = top.concat(low);
  shape(ctx, bed, vgrad(ctx, y - h / 2, y + h / 2, ['#e9dcc0', '#d9c8a4', '#c3ae86']));
  within(ctx, bed, () => {
    const box = [x0, y - h / 2, x1, y + h / 2];
    specks(ctx, box, 150, 0.62, 'rgba(255,250,236,0.75)', seed + 1);
    specks(ctx, box, 110, 0.55, 'rgba(120,92,58,0.5)', seed + 2);
    specks(ctx, box, 34, 0.6, 'rgba(70,58,50,0.5)', seed + 3);
  });
}

// ---------- ハナイカ ----------
// 写真で はかった 比（13 = 横から 歩く すがた・10 = ななめ上から・08 = 横・03 = じみな 色）:
//   どう : あたま＋うで = 1 : 0.95（13。うでを 前へ のばした とき）。どうの 高さ（すなまで）÷ 長さ = 0.72（13）、はば ÷ 長さ = 0.65（10）
//   目の はば ÷ どうの 長さ = 0.12（13・03）。目は えり（どうの 前の ふち）の すぐ 前、あたまの まんなかの 高さ
//   せなかの でっぱりは 片がわ 3まい: 前から 小・中・大。大は つけねの はば 0.36・高さ 0.2（どうの 長さを 1と して）。
//   絵は カードの 大きさでも 数えられる ように すこしだけ 大きい（0.4・0.25）
//   きいろい すじは どうの まんなかの 高さから うしろへ 上がる（13）。太さ 0.05
//   すなに つく うでは ひらたい 葉の 形で、長さ 0.6・はば 0.22（13）
// りゅう・ゾウに 見えない ように: うでを 2本だけ 立てると つの、1本だけ のばすと はなに なる。
// むこうがわも 入れて 8本を おうぎに ひらき、うちがわの きゅうばんを 見せて「イカの うで」に する

// いろの 組（bright = あざやかな とき、calm = じみな とき）
const BRIGHT = {
  body: ['#80463b', '#64302b', '#472022', '#30151a'],
  belly: ['#6b3323', '#54251f', '#3a181a'],
  rgb: '86,42,36',
  flapTip: '#a5614a', flapMid: '#6c342c', rim: '232,178,128',
  far: ['#7c4438', '#4b2324'],
  edge: '#2a1214',
};
const CALM = {
  body: ['#c48a4c', '#a8693a', '#87502f', '#653a26'],
  belly: ['#a06c40', '#8a5a38', '#6e4630'],
  rgb: '168,105,58',
  flapTip: '#d9a765', flapMid: '#b07440', rim: '244,212,150',
  far: ['#bd8447', '#83512f'],
  edge: '#54301f',
};

// せなかの 皮の でっぱり。1まいずつ 立てると ゆびに 見える ので、1本の うねの ところどころが とがって 立つ 形に する（10・08 の 写真）。
// peaks = [まんなか x, つけねの y, つけねの はば, 高さ, うしろへの かたむき]。下は すきとおらせて 体に とけこませる
function crest(ctx, peaks, c, { far = false, h = 1, depth = 9, tips = null } = {}) {
  const top = [];
  for (const [x, y, w, hh, lean] of peaks) {
    const t = hh * h;
    top.push(
      [x - w * 0.5, y], [x - w * 0.27, y - t * 0.2], [x - w * 0.14 + lean * 0.5, y - t * 0.62],
      [x + lean - w * 0.075, y - t * 0.92], [x + lean + w * 0.01, y - t], [x + lean + w * 0.08, y - t * 0.9],
      [x + w * 0.14 + lean * 0.7, y - t * 0.6], [x + w * 0.22 + lean * 0.1, y - t * 0.2], [x + w * 0.5, y + 0.6],
    );
  }
  peaks.forEach(([x, y, w, hh, lean], k) => {
    const pts = top.slice(k * 9, k * 9 + 9);
    const t = hh * h;
    const base = [[x + w * 0.42, y + depth * 0.5], [x, y + depth], [x - w * 0.42, y + depth * 0.5]];
    shape(ctx, pts.concat(base), lgrad(ctx, x + lean, y - t, x, y + depth, [
      tips?.[k] ?? (far ? c.far[0] : c.flapTip), far ? c.far[0] : c.flapMid, far ? c.far[1] : `rgba(${c.rgb},0.45)`, `rgba(${c.rgb},0)`,
    ]), far ? c.edge : null, 0.6);
    // あかるく すける ふち（下へ むかって きえる）。そのあとで うしろがわの 面を かげに して、ぐるっと 同じ ふちどりに しない
    within(ctx, pts.concat(base), () => {
      shape(ctx, pts.concat(base), null, vgrad(ctx, y - t, y, [`rgba(${c.rim},${far ? 0.55 : 0.95})`, `rgba(${c.rim},${far ? 0.2 : 0.55})`, `rgba(${c.rim},0)`]), far ? 1.6 : 2.4);
      shape(ctx, [[x + lean + w * 0.05, y - t * 1.05], [x + w * 0.5 + lean, y - t], [x + w * 0.6, y], [x + w * 0.2, y + depth * 0.4], [x + w * 0.08, y - t * 0.2], [x + lean * 0.5 + w * 0.05, y - t * 0.6]], vgrad(ctx, y - t, y + depth * 0.4, ['rgba(26,6,10,0.4)', 'rgba(26,6,10,0.3)', 'rgba(26,6,10,0)']));
    });
  });
}

// どうの ふちの すじの 芯（えりの 下から うしろの はしへ すこし 上がる）
const RIDGE = [[3, 8], [22, 9], [46, 5], [70, -2], [90, -12], [103, -25]];

// どう（下がわ → ひれ → 上がわ → でっぱり → もよう の じゅんに かさねる）
function flamMantle(ctx, c, flapH, bright) {
  // 下がわ: おなかの 皮が 2つの こぶに なって すなに つく（うでと あわせて あしの かわりに なる）
  const belly = bright ? [
    [0, -6], [40, -10], [86, -18], [100, -22], [100, -11], [95, 1], [88, 13], [83, 24], [79, 33.5], [73, 32], [67, 35.5], [60, 32],
    [54, 30], [46, 31.5], [39, 35.5], [31, 33], [23, 35.5], [14, 31], [4, 21], [-3, 6],
  ] : [
    // じみな ときは うしろを うかせて、下がわは なだらかな たまごがた（03）。前の こぶ だけ すなに つく
    [0, -6], [40, -10], [86, -18], [100, -22], [100, -11], [93, 2], [80, 14], [66, 22], [56, 28], [48, 34], [40, 33], [32, 35.5], [22, 33], [12, 32], [4, 22], [-3, 6],
  ];
  shape(ctx, belly, vgrad(ctx, -14, 36, c.belly), c.edge, 0.6);
  within(ctx, belly, () => {
    ctx.fillStyle = rgrad(ctx, 52, -6, 66, ['rgba(255,220,180,0)', 'rgba(20,6,8,0.05)', 'rgba(20,6,8,0.42)']);
    ctx.fillRect(-10, -20, 120, 60);
    if (bright) {
      mottle(ctx, 72, 20, 6, 8, 102, '244,166,70', 0.8, 5, 0.2);
      mottle(ctx, 36, 17, 10, 4, 102, '232,144,58', 0.6, 7, -0.2);
      mottle(ctx, 24, 28, 6, 4, 57, '246,204,170', 0.6, 9);
      mottle(ctx, 53, 23, 8, 4, 68, '206,116,64', 0.5, 13);
    } else {
      mottle(ctx, 72, 20, 14, 8, 150, '214,184,150', 0.4, 5);
      mottle(ctx, 28, 21, 18, 8, 170, '214,184,150', 0.38, 7);
    }
    // ひだ（皮の しわ）が 下の ふちへ むかう
    if (bright) for (const [x, x1, w] of [[12, 15, 1.6], [27, 28, 1.8], [44, 44, 1.6], [60, 64, 1.8], [75, 78, 1.6]]) stroke(ctx, [[x, 16], [x1 - 1, 25], [x1, 36]], 'rgba(18,4,8,0.28)', w);
    specks(ctx, [0, -10, 100, 36], 220, 0.45, bright ? 'rgba(255,200,150,0.22)' : 'rgba(90,50,30,0.35)', 21);
  });

  // むこうがわの でっぱり（せなかの 線の うしろから 出す）
  crest(ctx, [[17, -36, 20, 12, 2], [46, -39, 32, 19, 5], [78, -32.5, 30, 20, 8]], c, { far: true, h: flapH, depth: 4 });

  // 上がわ
  const back = [
    [-4, -31], [8, -38], [26, -42.5], [48, -44], [70, -41], [88, -34.5], [99, -28], [102, -23],
    [96, -15], [84, -7], [66, 1], [44, 7], [22, 11], [5, 11], [-1, 2], [-4, -14],
  ];
  shape(ctx, back, rgrad(ctx, 34, -34, 86, c.body), c.edge, 0.6);
  within(ctx, back, () => {
    if (bright) {
      // こい しみを 先に、その うえに 白い こまかい もや（えりの うしろと せなか。13・10 の 写真）
      mottle(ctx, 32, -7, 12, 11, 187, '26,6,12', 0.6, 41);
      mottle(ctx, 73, -14, 13, 9, 187, '26,6,12', 0.6, 43, -0.3);
      mottle(ctx, 58, -36, 16, 4, 102, '26,6,12', 0.45, 45);
      mottle(ctx, 13, -15, 11, 14, 357, '240,226,222', 0.55, 31, 0.3, 1);
      mottle(ctx, 40, -34, 20, 5, 221, '226,190,172', 0.42, 35, -0.05, 0.9);
      mottle(ctx, 78, -29, 15, 4, 153, '226,190,172', 0.4, 37, 0.25, 0.9);
      mottle(ctx, 91, -18, 8, 6, 153, '242,226,220', 0.5, 39, -0.6, 0.9);
    } else {
      // じみな とき: こい 波の 形の おびが 上から 下へ（03 の 写真）
      // おびは こまかい つぶを 波の 線に そって ならべて 作る（1まいの 形で ぬると 紙を はった しまに なる）
      const waves = [
        [[20, -42], [22, -30], [16, -18], [17, -6], [23, 6]],
        [[46, -44], [47, -31], [39, -19], [38, -8], [43, 3]],
        [[72, -41], [73, -30], [65, -20], [62, -10], [65, 0]],
        [[93, -31], [90, -22], [83, -16], [80, -8]],
      ];
      waves.forEach((w, k) => {
        resample(w, 9).forEach(([x, y], i) => mottle(ctx, x, y, 7 - k * 0.6, 4.5, 36, '58,24,16', 0.72, 131 + k * 17 + i, 0, 1.2));
        resample(w, 8).forEach(([x, y], i) => mottle(ctx, x + 13, y + 1, 4.5, 4, 20, '244,206,140', 0.42, 231 + k * 17 + i, 0, 1));
      });
    }
    specks(ctx, [-4, -46, 104, 12], 340, 0.33, bright ? 'rgba(250,214,196,0.24)' : 'rgba(255,220,150,0.38)', 51);
    specks(ctx, [-4, -46, 104, 12], 280, 0.38, 'rgba(24,6,10,0.28)', 53);
    // まるみ: 上は うすく 光り、えりの きわと 下は くらい
    ctx.fillStyle = rgrad(ctx, 40, -33, 30, [`rgba(255,236,226,${bright ? 0.22 : 0.12})`, 'rgba(255,236,226,0)']);
    ctx.fillRect(10, -46, 62, 34);
    ctx.fillStyle = lgrad(ctx, 44, -14, 50, 8, ['rgba(20,4,8,0)', 'rgba(20,4,8,0.34)']);
    ctx.fillRect(-6, -46, 112, 60);
    ctx.fillStyle = lgrad(ctx, -4, 0, 16, -2, ['rgba(20,4,8,0.4)', 'rgba(20,4,8,0)']);
    ctx.fillRect(-6, -46, 24, 60);
  });

  if (bright) {
    // 横はらの 大きな 白い しみ。しずくの 形で、下の はしは きいろい すじに つづく（10・13・08 の 写真に いつも ある）
    const spot = [[55, -21], [61, -19], [63.5, -13], [60, -6.5], [54, -1], [45, 3], [33, 6.4], [39, 0.5], [43, -5], [45.5, -11], [49, -17]];
    cloud(ctx, spot, '248,234,232', 1.5, 8, 0.22);
    mottle(ctx, 53, -10, 13, 12, 190, '250,238,236', 0.75, 55, -0.7, 0.9);
    cloud(ctx, [[59, -8], [57, -2], [48, 2], [42, 3], [48, -3], [53, -7]], '150,84,96', 0.7);
    mottle(ctx, 52, -2, 9, 4, 80, '120,60,72', 0.5, 57, -0.5, 0.8);
  }

  // きいろい すじ（下の ふちを ぎざぎざに。まっすぐ そろうと リボンに 見える）
  const mid = resample(RIDGE, 34);
  const rnd = seeded(61);
  const up = [];
  const lo = [];
  mid.forEach(([x, y], i) => {
    const t = i / (mid.length - 1);
    const w = Math.sin(PI * Math.min(1, t * 1.1 + 0.08)) ** 0.5 * 2.5 + 0.5;
    up.push([x, y - w * (0.75 + rnd() * 0.5)]);
    lo.push([x + 0.6, y + w * (0.6 + rnd() * 0.9)]);
  });
  const band = up.concat(lo.reverse());
  if (bright) {
    shape(ctx, band, lgrad(ctx, 0, 8, 100, -20, ['#d9a21c', '#f7cf2c', '#ffe04a', '#eebb26', '#dba02a']));
    within(ctx, band, () => specks(ctx, [0, -28, 104, 14], 70, 0.6, 'rgba(120,58,20,0.45)', 63));
  }
  // すじの まわりに きいろい つぶを ちらす（じみな ときは つぶだけ。帯で 引くと ふねの へりに 見える）
  mid.forEach(([x, y], i) => {
    if (i % 2 === 0 && i < 31) mottle(ctx, x, y - 1, 4, bright ? 3.4 : 2.6, bright ? 9 : 22, bright ? '250,206,60' : '232,180,58', bright ? 0.7 : 0.75, 301 + i, 0, bright ? 0.8 : 1);
  });

  // ひれ: すじの すぐ 下から 出る すきとおった ひだ。体の うしろまで まわる
  const fin = [];
  resample(RIDGE.concat([[104, -29]]), 26).forEach(([x, y]) => fin.push([x, y + 2]));
  const wave = resample([
    [105, -31], [109, -24], [106, -15], [105, -7], [97, -2], [93, 3], [85, 3], [79, 8], [71, 7], [65, 12], [57, 10], [50, 14], [42, 12.5], [34, 17], [26, 14.5], [18, 17], [10, 14.5], [4, 11],
  ], 52);
  const finPts = fin.concat(wave);
  shape(ctx, finPts, lgrad(ctx, 50, 2, 58, 18, bright
    ? ['rgba(214,190,206,0.26)', 'rgba(222,204,220,0.42)', 'rgba(232,220,234,0.62)']
    : ['rgba(206,170,140,0.26)', 'rgba(214,184,158,0.32)', 'rgba(228,206,186,0.5)']));
  stroke(ctx, wave, bright ? 'rgba(170,146,166,0.7)' : 'rgba(176,150,128,0.7)', 0.5);
  // ひだの すじ（すじの 線から 外へ ひらく）
  ctx.beginPath();
  for (let i = 1; i < 24; i++) {
    const a = fin[i];
    const b = wave[Math.round((1 - i / 25) * 51)];
    ctx.moveTo(a[0] + (b[0] - a[0]) * 0.25, a[1] + (b[1] - a[1]) * 0.25);
    const k = 0.62 + 0.3 * Math.sin(i * 2.3) ** 2;
    ctx.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // てまえの でっぱり（前から 小・中・大）と、うしろの はし
  crest(ctx, [[93, -21, 18, 14, 13]], c, { h: flapH, depth: 3, tips: bright ? ['#a32a4e'] : null });
  crest(ctx, [[7, -26, 15, 9, 0], [28, -27, 32, 22, 3], [66, -25, 46, 27, 10]], c, { h: flapH });
}

// 目: ぎんいろの 目玉に、W の 形の くろい ひとみ（イカの とくちょう）。上に 皮の つのが 2つ
function flamEye(ctx, x, y, c, bright) {
  oval(ctx, x, y, 6.6, 5.9, bright ? '#2a1216' : '#5d3420', null, 0, -0.1);
  oval(ctx, x, y, 5.6, 4.9, rgrad(ctx, x - 1.6, y - 2, 7.4, ['#dcd6c8', '#b3aa98', '#756b60']), null, 0, -0.1);
  const w = [
    [x - 4.6, y - 1.6], [x - 3.2, y - 1.9], [x - 1.7, y + 0.5], [x, y - 1], [x + 1.7, y + 0.5], [x + 3.2, y - 1.9], [x + 4.6, y - 1.6],
    [x + 3.7, y + 2], [x + 1.7, y + 3], [x, y + 1.7], [x - 1.7, y + 3], [x - 3.7, y + 2],
  ];
  shape(ctx, w, '#0d090b');
  disc(ctx, x - 2.5, y + 0.9, 0.62, 'rgba(255,255,255,0.85)');
  // 上と 下から 皮の まぶたが すこし かぶさる（まるの ままだと ボタンの 目に なる）
  shape(ctx, [[x - 7, y + 0.4], [x - 5, y - 4.4], [x, y - 6.2], [x + 5, y - 4.6], [x + 7, y], [x + 4, y - 2.6], [x, y - 3.4], [x - 4, y - 2.5]], c.flapMid);
  shape(ctx, [[x - 6.4, y + 1.6], [x - 3, y + 4.2], [x + 1, y + 4.5], [x + 6.4, y + 1.4], [x + 4, y + 5.6], [x, y + 6.6], [x - 4.4, y + 5.4]], c.flapMid);
}

// うで 1本。spine = つけね→さき。平たい は（ブレード）の 形: まんなかで 広く、さきは とがる。
// inner = うちがわの 面（うすい 色に きゅうばん）を 見せる がわ（1 = 進む むきの 左、-1 = 右、0 = 見せない）
function blade(ctx, spine, widths, stops, { inner = 0, edge = 'rgba(42,16,20,0.75)', suck = 9, pale = '#ecd9d2', from = 0.3 } = {}) {
  const s = snake(spine, widths, 30);
  const a = s.c[0];
  const b = s.c[29];
  // 色は つけね→さき。まがった うででも さきの 色が さきに 来る ように、まっすぐ むすんだ 向きで かける
  shape(ctx, s.outline, lgrad(ctx, a[0], a[1], b[0], b[1], stops));
  within(ctx, s.outline, () => {
    // 下がわを くらく、上がわに ほそい 光（まるみ）
    ctx.beginPath();
    trace(ctx, s.down.slice(4), false);
    ctx.strokeStyle = 'rgba(30,6,12,0.12)';
    for (const w of [6, 4.6, 3.2, 1.8]) {
      ctx.lineWidth = w;
      ctx.stroke();
    }
    // すじと つぶ（1色の ままだと ゴムの くだに 見える）
    ctx.beginPath();
    for (const k of [0.25, 0.5, -0.1]) trace(ctx, s.c.slice(3, 27).map(([x, y], i) => [x + (s.up[i + 3][0] - x) * k, y + (s.up[i + 3][1] - y) * k]), false);
    ctx.strokeStyle = 'rgba(255,226,214,0.2)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    const xs = s.outline.map((p) => p[0]);
    const ys = s.outline.map((p) => p[1]);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    specks(ctx, box, 110, 0.36, 'rgba(255,226,206,0.34)', 111);
    specks(ctx, box, 100, 0.4, 'rgba(48,8,20,0.34)', 113);
    if (inner) {
      const rim = inner > 0 ? s.up : s.down;
      const i0 = Math.round(from * 29);
      const strip = [];
      for (let i = i0; i < 30; i++) strip.push(rim[i]);
      for (let i = 29; i >= i0; i--) {
        const k = 0.95 * Math.sin((PI * (i - i0)) / (29 - i0)) ** 0.5;
        strip.push([rim[i][0] + (s.c[i][0] - rim[i][0]) * k, rim[i][1] + (s.c[i][1] - rim[i][1]) * k]);
      }
      shape(ctx, strip, pale, 'rgba(90,30,44,0.45)', 0.5);
      for (let j = 0; j < suck; j++) {
        const i = Math.min(28, Math.round(i0 + 1.6 + ((28 - i0) * j) / suck));
        const r = 1.35 * (1 - (0.55 * j) / suck);
        disc(ctx, rim[i][0] + (s.c[i][0] - rim[i][0]) * 0.48, rim[i][1] + (s.c[i][1] - rim[i][1]) * 0.48, r, 'rgba(255,250,244,0.95)', 'rgba(120,56,70,0.7)', 0.4);
      }
    }
  });
  // ふちの 線は つけねを のぞいて（つけねに 線が あると はりつけた ように 見える）
  const k = 9;
  stroke(ctx, s.up.slice(k).concat([s.outline[31]], s.down.slice(k).reverse()), edge, 0.6);
  return s;
}

// すなに つく ひらたい うで（いちばん 下の 1対）。葉の 形で、下の ふちが ひらひらする
function footArm(ctx, pts, c, bright, far) {
  shape(ctx, pts, vgrad(ctx, 6, 36, bright ? (far ? ['#48221f', '#33171a'] : ['#6a342a', '#40191b', '#281014']) : (far ? ['#8d5a34', '#6d4429'] : ['#b27a43', '#8d5932', '#6b4128'])));
  within(ctx, pts, () => {
    if (!far) {
      const streaks = [[-48, 29, 2.4, 6, 0.9], [-36, 28, 2.4, 8, 0.6], [-22, 30, 2.2, 7, 0.2], [-9, 27, 2.2, 8, -0.3], [-30, 17, 8, 2, -0.3]];
      streaks.forEach(([x, y, rx, ry, r], i) => mottle(ctx, x, y, rx, ry, 75, bright ? '250,222,204' : '236,190,116', bright ? 0.75 : 0.6, 71 + i, r, 1));
      specks(ctx, [-66, 6, 6, 38], 120, 0.32, 'rgba(255,214,180,0.35)', 81);
    }
  });
  stroke(ctx, pts.slice(1, -2), bright ? 'rgba(206,178,186,0.8)' : 'rgba(84,48,28,0.8)', 0.7);
}

// あたま（どうの えりの 中から 出る。えりの かげで さかいめを つける）
const FLAM_HEAD = [
  [4, -30], [-5, -35], [-15, -36], [-26, -35], [-37, -30], [-44, -23], [-52, -18], [-58, -8], [-51, -3], [-57, 4], [-44, 14], [-26, 17], [-10, 17], [3, 12], [6, -8],
];
function flamHead(ctx, c, bright) {
  shape(ctx, FLAM_HEAD, rgrad(ctx, -18, -22, 48, c.body));
  // ふちの 線は えりの 上から うでの つけねまで（前には 引かない。引くと あたまが 玉に なる）
  stroke(ctx, FLAM_HEAD.slice(0, 4), c.edge, 0.7);
  within(ctx, FLAM_HEAD, () => {
    if (bright) {
      mottle(ctx, -31, -21, 4, 10, 136, '250,200,44', 1, 91, 0.6);
      mottle(ctx, -34, 5, 12, 4, 153, '250,200,44', 1, 93, 0.05);
      mottle(ctx, -7, 5, 2.4, 8, 85, '244,150,56', 0.85, 95, 0.1);
      mottle(ctx, -14, -29, 9, 4, 119, '236,208,200', 0.5, 97, 0, 0.9);
      mottle(ctx, -36, -8, 7, 6, 119, '236,208,200', 0.45, 99, 0, 0.9);
    } else {
      mottle(ctx, -24, 6, 14, 8, 187, '232,172,88', 0.5, 91);
      mottle(ctx, -30, -20, 10, 9, 153, '232,172,88', 0.45, 93);
      mottle(ctx, -8, -24, 7, 8, 102, '80,40,24', 0.4, 95);
    }
    specks(ctx, [-50, -36, 6, 18], 260, 0.3, bright ? 'rgba(255,220,190,0.35)' : 'rgba(255,214,140,0.45)', 101);
    specks(ctx, [-50, -36, 6, 18], 200, 0.34, 'rgba(24,6,10,0.32)', 103);
    ctx.fillStyle = hgrad(ctx, -9, 5, ['rgba(20,4,8,0)', 'rgba(20,4,8,0.45)']);
    ctx.fillRect(-9, -36, 16, 56);
  });
  // えり: どうの 前の ふちが あたまに かぶさる。うすい ふちが 1本 見える（13・10・03）
  stroke(ctx, [[-1, -33.5], [4.6, -26], [6.2, -14], [5.6, -1], [2.6, 9]], bright ? 'rgba(216,184,196,0.75)' : 'rgba(240,212,176,0.7)', 0.9);
}

const flamboyantCuttlefish = {
  group: 'cephalopod',
  level: 3,
  similar: ['cuttlefish', 'blueringedoctopus', 'nudibranch'],
  box: [-102, -83, 111, 42],
  draw(ctx) {
    const c = BRIGHT;
    sandBed(ctx, -84, 104, 36, 9, 3);
    const farStops = ['#4a2224', '#6a2a34', '#a02650', '#8a1f48'];
    const stops = ['rgba(98,46,38,0)', '#74382f', '#9c4440', '#c22a62', '#a81c55'];
    // むこうがわの うで（色を すこし しずめる）
    footArm(ctx, [[-30, 6], [-50, 10], [-68, 17], [-80, 25], [-83, 32], [-76, 36], [-62, 36], [-44, 34], [-28, 26]], c, true, true);
    blade(ctx, [[-24, -22], [-44, -40], [-55, -57], [-55, -71], [-46, -76]], [15, 16, 15, 9, 2.6], farStops, { inner: 1, suck: 7, pale: '#d9bfc0' });
    blade(ctx, [[-32, -14], [-58, -30], [-76, -42], [-91, -45], [-97, -36]], [15, 16, 15, 9, 2.6], farStops, { inner: -1, suck: 7, pale: '#d9bfc0' });
    flamMantle(ctx, c, 1, true);
    flamHead(ctx, c, true);
    // てまえの うで
    blade(ctx, [[-20, -22], [-32, -42], [-36, -60], [-29, -76], [-17, -78]], [19, 18, 16, 9, 2.6], stops, { inner: -1, suck: 0, from: 0.62 });
    blade(ctx, [[-30, -8], [-56, -14], [-78, -20], [-95, -16], [-99, -5]], [20, 19, 17, 10, 2.8], stops, { inner: -1, suck: 8 });
    blade(ctx, [[-30, 4], [-54, 9], [-75, 15], [-92, 13], [-97, 4]], [19, 18, 16, 10, 2.8], ['rgba(98,46,38,0)', '#c98a2c', '#f0c23a', '#cf3a62', '#a81c55'], { inner: 1, suck: 8, from: 0.45 });
    footArm(ctx, [[-2, 8], [-22, 9], [-42, 14], [-58, 22], [-66, 31], [-60, 36], [-50, 34.5], [-40, 37.5], [-29, 35.5], [-18, 38], [-7, 35], [1, 28], [4, 16]], c, true, false);
    // 目の 上の つの
    crest(ctx, [[-25, -13, 13, 11, -2], [-9, -14, 14, 13, 3]], c, { depth: 4 });
    flamEye(ctx, -17, -8, c, true);
  },
};

// ---------- サクラガイ ----------
// 写真で はかった 比（11 = 開いた すがた・01 = ま上から・07・02 = 1まいの りんかく・06 = 色）:
//   1まいの 高さ ÷ 長さ = 0.62（02 0.55・07 0.60・01 0.63・14 0.62）
//   とがった ところ（からの つけね）は せまい はしから 0.37 の ところ（01・07）。じん帯は その せまい はしの がわで、長さ 0.15
//   開いた ときの 2まいの むきは たてから 左 52度・右 14度（11。右は ななめに 立って はばが 0.8 に 見える）。ここでは 53度と 27度
// 花びら・ちょうちょ・つめに 見えない ように: 2まいを かがみの ように そろえず、ふちの 厚み・ちょうつがいの じん帯・
// つけねから ふえた すじ（年りんの ような せいちょうの 線）を はっきり 出す

// 1まいの りんかく（つけね = (0, 0)、u＋ = まるい はし、u− = せまい はし、v = ふちの がわ）
const VALVE = [
  [0, 0], [-8, 3.4], [-19, 11.5], [-30, 23.5], [-37, 35], [-37.4, 42.5], [-30, 49.5], [-15, 56.5], [4, 60],
  [23, 58.5], [41, 51.5], [54.5, 40.5], [62, 28], [63, 16.5], [56, 7.6], [43, 1.6], [27, -2], [12, -3], [4, -2.2],
];

// せいちょうの 線の 色（s = つけね 0 → ふち 1）。つけねは 白っぽく、なかほどから ふちへ さくら色、ふちは うすく すける
const PINK = [[0, 248, 236, 230], [0.24, 246, 219, 216], [0.45, 241, 187, 192], [0.66, 235, 162, 175], [0.84, 226, 142, 160], [0.93, 236, 172, 184], [1, 247, 222, 224]];
function pinkAt(s, k) {
  let i = 0;
  while (i < PINK.length - 2 && s > PINK[i + 1][0]) i++;
  const a = PINK[i];
  const b = PINK[i + 1];
  const t = (s - a[0]) / (b[0] - a[0]);
  return `rgb(${[1, 2, 3].map((j) => Math.round((a[j] + (b[j] - a[j]) * t) * k)).join(',')})`;
}

// 1まい。o = つけねの 位置、deg = たてから かたむける 角度、side = -1 左・1 右、sv = はばの ちぢみ（ななめに 立つ ぶん）
function cherryValve(ctx, { o, deg, side, su = 1, sv = 1, seed, dim }) {
  const a = (deg * PI) / 180;
  const at = ([u, v]) => [o[0] + side * (Math.sin(a) * u * su + Math.cos(a) * v * sv), o[1] - Math.cos(a) * u * su + Math.sin(a) * v * sv];
  const ring = (k) => VALVE.map(([u, v]) => at([u * k, v * k]));
  const pts = ring(1);
  const rnd = seeded(seed);
  // ふちの 厚み（下がわに ずらした こい 1まい）。うすい 貝なので 1.6 だけ
  shape(ctx, pts.map(([x, y]) => [x + 0.7, y + 1.7]), '#d3949f', '#b06f7c', 0.5);
  shape(ctx, pts, pinkAt(1, 1), '#c07f8d', 0.55);
  within(ctx, pts, () => {
    // つけねを まんなかに 少しずつ 小さく かさねる（こまかい だんなので 帯に 見えない）。明るさを ふぞろいに ゆらして しまを 作る
    const n = 54;
    let wob = 0;
    for (let i = n - 1; i > 0; i--) {
      const k = (i / n) ** 0.8;
      wob = wob * 0.55 + (rnd() - 0.5) * 0.05;
      shape(ctx, ring(k), pinkAt(k, 1 + wob));
    }
    // まるみと かげ
    const [cx, cy] = at([14, 26]);
    ctx.fillStyle = rgrad(ctx, cx - 12, cy - 14, 62, ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.06)', 'rgba(150,60,90,0.05)', `rgba(140,56,84,${dim})`]);
    ctx.fillRect(cx - 90, cy - 90, 180, 180);
    // せまい はしと 上の ふちは 白っぽく ぬける（02・07）
    const [px, py] = at([-24, 18]);
    ctx.fillStyle = rgrad(ctx, px, py, 24, ['rgba(255,250,246,0.62)', 'rgba(255,250,246,0)']);
    ctx.fillRect(px - 24, py - 24, 48, 48);
    const [qx, qy] = at([2, 5]);
    ctx.fillStyle = rgrad(ctx, qx, qy, 30, ['rgba(255,251,246,0.85)', 'rgba(255,250,244,0.4)', 'rgba(255,250,244,0)']);
    ctx.fillRect(qx - 30, qy - 30, 60, 60);
    // ほそい すじ（ふちに 平行）。間かくも こさも そろえない
    let k = 0.27;
    while (k < 0.985) {
      const w = 0.22 + rnd() * 0.32;
      const dark = rnd() > 0.42;
      stroke(ctx, ring(k).slice(2, 16), dark ? `rgba(176,78,108,${(0.08 + rnd() * 0.24) * Math.min(1, 0.3 + k)})` : `rgba(255,246,246,${0.16 + rnd() * 0.34})`, w);
      k += 0.009 + rnd() * 0.016;
    }
    // つやの 光: すじに そって きれぎれに 光る（06。まるい 白い 光に すると つめや プラスチックに 見える）
    for (let j = 0; j < 34; j++) {
      const r = 0.55 + 0.38 * (j / 34);
      const line = resample(ring(r).slice(9, 16), 40);
      const from = 12 + Math.floor(rnd() * 7);
      const len = 5 + Math.floor(rnd() * 9);
      const alpha = 0.1 + rnd() * 0.2;
      // 両はしを ほそく きえさせる（かさねて まんなかだけ こく）
      for (const cutEnd of [0, 1, 2]) if (len > cutEnd * 2 + 1) stroke(ctx, line.slice(from + cutEnd, from + len - cutEnd), `rgba(255,255,255,${alpha})`, 0.45);
    }
    const [gx, gy] = at([40, 38]);
    ctx.fillStyle = rgrad(ctx, gx, gy, 17, ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0)']);
    ctx.fillRect(gx - 17, gy - 17, 34, 34);
  });
  // ふちの うちがわの うすい 線（すける ふち）
  for (const [k, i0, i1] of [[0.99, 5, 14], [0.98, 7, 13], [0.965, 8, 12]]) stroke(ctx, ring(k).slice(i0, i1), 'rgba(255,250,248,0.35)', 1);
  return at;
}

const cherryShell = {
  group: 'bivalve',
  level: 2,
  similar: ['manilaclam', 'hardclam', 'shell'],
  box: [-70, -55, 72, 64],
  draw(ctx) {
    sandBed(ctx, -60, 70, 54.5, 16, 23);
    // すなに おちる かげ
    cloud(ctx, ell(8, 55.5, 32, 3.8, 18), '110,78,56', 0.42, 8, 0.8);
    const L = cherryValve(ctx, { o: [0, 0], deg: 53, side: -1, seed: 5, dim: 0.24 });
    const R = cherryValve(ctx, { o: [10, -2], deg: 27, side: 1, su: 1.02, sv: 0.8, seed: 11, dim: 0.32 });
    // ちょうつがい: 2まいの あいだの じん帯（こはく色の 皮）。両がわの ふちに さわらせる
    const lig = [L([-3.5, 1]), L([-8, 3.6]), L([-15, 8.6]), R([-15, 8.6]), R([-8, 3.6]), R([-3.5, 1])];
    shape(ctx, lig, hgrad(ctx, 0, 13, ['#a87638', '#c89a58', '#b98644', '#94642e']), 'rgba(110,72,32,0.55)', 0.5);
    within(ctx, lig, () => {
      for (const x of [3.6, 5.6, 7.6]) stroke(ctx, [[x, 0], [x + 0.8, 6], [x * 0.5 + 3.6, 14]], 'rgba(92,56,22,0.22)', 0.6);
    });
    // からの 下の はしに かかる すなつぶ
    const rnd = seeded(77);
    for (let i = 0; i < 26; i++) disc(ctx, -26 + rnd() * 62, 57 + rnd() * 5, 0.5 + rnd() * 0.7, ['#efe4cc', '#cdb68c', '#a98c62', '#f7f0e0'][i % 4]);
  },
};

export const SPECIES = { flamboyantCuttlefish, cherryShell };
export const MARK_POINTS = {
  flamboyantCuttlefish: [[-83, -16.5, -1], [78, -41], [56, -11, 1], [-36, 26, -1]],
  cherryShell: [[40, -30], [-7, 0], [4, 50], [-52, 22]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめ: じみな いろの とき（03・04 の 写真）。うでを そろえて 前の すなへ むけ、せなかの でっぱりを ひくく する。
// 白い しみと 赤い うでさきは 出ない。きいろい すじは うすく のこる
flamboyantCuttlefish.alt = {
  box: [-100, -53, 111, 42],
  draw(ctx) {
    const c = CALM;
    sandBed(ctx, -92, 104, 36, 9, 13);
    const farStops = ['#7a4a2a', '#8a5630', '#a06a3a', '#7e4c2a'];
    const stops = ['rgba(150,92,50,0)', '#a5683a', '#bb7d42', '#c08648', '#8e5830'];
    footArm(ctx, [[-30, 6], [-50, 10], [-68, 17], [-78, 25], [-80, 32], [-74, 36], [-62, 36], [-44, 34], [-28, 26]], c, false, true);
    blade(ctx, [[-30, -20], [-54, -28], [-74, -28], [-88, -35], [-94, -44]], [20, 18, 14, 8, 2.2], farStops, { edge: 'rgba(84,48,28,0.8)' });
    flamMantle(ctx, c, 0.6, false);
    flamHead(ctx, c, false);
    blade(ctx, [[-24, -13], [-50, -16], [-70, -9], [-86, 3], [-97, 5]], [24, 23, 19, 10, 2.4], stops, { edge: 'rgba(84,48,28,0.8)' });
    blade(ctx, [[-26, -1], [-49, 2], [-66, 11], [-77, 22], [-86, 24]], [24, 22, 18, 10, 2.4], stops, { edge: 'rgba(84,48,28,0.8)' });
    blade(ctx, [[-24, 7], [-43, 12], [-56, 20], [-64, 30], [-73, 34]], [22, 21, 17, 9, 2.4], stops, { edge: 'rgba(84,48,28,0.8)' });
    footArm(ctx, [[-2, 8], [-22, 9], [-42, 14], [-57, 22], [-64, 31], [-58, 36], [-49, 34.5], [-40, 37.5], [-29, 35.5], [-18, 38], [-7, 35], [1, 28], [4, 16]], c, false, false);
    crest(ctx, [[-26, -13, 15, 5, -2], [-8, -14, 17, 7, 3]], c, { depth: 4 });
    flamEye(ctx, -17, -8, c, false);
  },
  marks: [[1, 77, -33], [3, -36, 26]],
};
