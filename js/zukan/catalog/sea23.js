// catalog/sea23.js — うみの ずかん画（v0.56.0 で 足した 20種の うち 2種: ハナイカ・サクラガイ）。
// きまりは catalog/sea.js の 先頭。
// - 2種とも 描く 前に 写真で 体の 比を はかり、その 数を それぞれの 絵の 上に 書いた（文の 説明だけで 描くと 本物から はなれる ため）
// - 写真は 形・比・色を 確かめる ためだけに 使い、りんかくは なぞって いない。むきも かまえも この 絵の ために きめた

import {
  PI, trace, shape, stroke, disc, oval, within, vgrad, lgrad, rgrad, seeded, resample, snake,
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

// 小さな つぶ 1つ（1つの 絵に 何千も 打つので、円より 軽い 多角形に する。ごく 小さい ものは 四角形でも 円に 見える）
const gon = (n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * PI * 2), Math.sin((i / n) * PI * 2)]);
const GON5 = gon(5);
const GON4 = gon(4);
const GON8 = gon(8);
function addDot(ctx, x, y, r) {
  const g = r > 1.1 ? GON8 : r > 0.55 ? GON5 : GON4;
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
    for (let i = 0; i < (count * 0.58) / (1 + pass); i++) {
      const u = (rnd() + rnd() + rnd() - 1.5) * 1.25 * rx;
      const v = (rnd() + rnd() + rnd() - 1.5) * 1.25 * ry;
      const q = r * (0.25 + rnd() * rnd() * 1.1) * (1 + pass * 1.1);
      const x = cx + u * c - v * s;
      const y = cy + u * s + v * c;
      addDot(ctx, x, y, q);
    }
    ctx.fillStyle = `rgba(${rgb},${alpha * [0.72, 0.38, 0.19][pass]})`;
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
// 写真で はかった 比（どうの 長さ ＝ えりから うしろの とがりまで ＝ 1）。13・08 = 横から 歩く すがた、10 = ななめ上、03・04 = じみな とき:
//   あたま＋うで 0.95（13）。どうの 高さ（すなまで）0.72（13）。あたまの 高さは えりの ところで 0.54 と どうに ちかく、くびれない（13・03）
//   目の はば 0.12。目から えりまで 0.19、目は あたまの まんなかより すこし 下（13）
//   うで: たてて いるのは 2本だけで 長さ 0.6〜0.75（13・08）。のこりは そろえて ひくく 前へ のばす。はば 0.15 と 太く ひらたい
//   せなかの 皮の ひだは 片がわ 2つ（大）＋ 前に 小さいのが 1つ。高さ 0.13〜0.16、つけねの はばは 0.3 で、となりと なだらかに つながる（13・10）。
//   じみな ときは 0.09 くらいに ちぢむ（03）
//   うしろの とがりは 長さ 0.2・つけねの 太さ 0.1（13）。きいろい すじは どうの まんなかの 高さから とがりの 下へ（13）
//   すなに つく いちばん 下の うでは ひらたい 葉の 形で 長さ 0.6・はば 0.25（13・03）
// タコに 見えない ように: うでを おうぎに ひらかない・きゅうばんを 見せない・あたまを どうの えりに ふかく うめる。
// りゅうに 見えない ように: ひだは 1まいずつ 立てず 1本の うねに して さきを まるめ、目の 上の ひだは ひくく まるく する

// 線に そった 小さな むら（mottle を なんども よぶと ぬる 回数が ふえて おそい。1本ぶんを 3回で ぬる）。spots = [x, y, よこの はば]
function mottleLine(ctx, spots, ry, count, rgb, alpha, seed, r = 1) {
  const rnd = seeded(seed);
  for (let pass = 0; pass < 3; pass++) {
    ctx.beginPath();
    for (const [x, y, rx] of spots) {
      for (let i = 0; i < (count * 0.62) / (1 + pass); i++) {
        const u = (rnd() + rnd() + rnd() - 1.5) * 1.25 * rx;
        const v = (rnd() + rnd() + rnd() - 1.5) * 1.25 * ry;
        addDot(ctx, x + u, y + v, r * (0.25 + rnd() * rnd() * 1.1) * (1 + pass * 1.1));
      }
    }
    ctx.fillStyle = `rgba(${rgb},${alpha * [0.72, 0.38, 0.19][pass]})`;
    ctx.fill();
  }
}

// いろの 組（bright = あざやかな とき、calm = じみな とき）
const BRIGHT = {
  body: ['#87503f', '#6b362c', '#4d2622', '#36191b'],
  belly: ['#6f3725', '#5a2a20', '#3f1c19'],
  skin: '#74402f', skinRgb: '107,54,43', tip: '#8d4f38', rim: '236,160,84',
  dark: '34,10,12', light: '255,214,184', edge: '#2c1413', edgeRgb: '44,18,18',
  foot: ['#5f2f26', '#44201d', '#2a1316'], farFoot: ['#432120', '#2f1618'],
  hem: '204,190,206',
};
const CALM = {
  body: ['#cb8c42', '#b06c30', '#8b4f29', '#663a24'],
  belly: ['#a0683f', '#8d5b41', '#734b3c'],
  skin: '#b47234', skinRgb: '176,108,48', tip: '#cb8c3e', rim: '240,196,104',
  dark: '64,28,16', light: '255,220,150', edge: '#5a3420', edgeRgb: '84,48,28',
  foot: ['#b06f34', '#8f5527', '#633a20'], farFoot: ['#7d4c2a', '#5b3722'],
  hem: '222,196,178',
};

// うねの 線: たに → 山 → たに … の 点を、くぼんだ 坂と まるい さきで つなぐ（とがった 三角に すると つのや サメの ひれに 見える）。
// 山 = [x, y]。坂は コサインの 山を すこし 細めた 形。h = 山の 高さの わりあい（じみな ときは ひくい）。1つの 山は 10点で、さきは 5ばんめ
const SLOPE = [-0.74, -0.52, -0.32, -0.15, 0, 0.15, 0.32, 0.52, 0.74];
function ridge(nodes, h) {
  const out = [nodes[0]];
  for (let i = 1; i < nodes.length - 1; i += 2) {
    const a = nodes[i - 1];
    const b = nodes[i + 1];
    const [tx, ty] = nodes[i];
    for (const u of SLOPE) {
      const p = u < 0 ? a : b;
      const x = tx + (p[0] - tx) * Math.abs(u);
      const base = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
      const top = a[1] + ((b[1] - a[1]) * (tx - a[0])) / (b[0] - a[0]);
      out.push([x, base + (ty - top) * h * (0.5 + 0.5 * Math.cos(PI * u)) ** 1.5]);
    }
    out.push(b);
  }
  return out;
}

// どうの ふちの すじの 芯（えりの 下から うしろの とがりの 下へ 上がる）
const RIDGE = [[2, 5], [15, 3.6], [33, -0.6], [53, -7.4], [74, -16.4], [94, -26]];

// どう。1つの ふっくらした たまごがた: 下がわ → 上がわ（むこうの ひだも りんかくに ふくめる）→ てまえの うね → もよう
function flamMantle(ctx, c, h, bright) {
  // 下がわ: すなに ふれる ふちは あさい こぶが 6つ
  const belly = [
    [8, -8], [44, -10], [84, -22], [97, -28], [97, -18], [94.6, -6], [90, 6], [84.4, 16], [78, 23.4], [71, 27.4], [65, 31], [57, 32.4], [50, 35.2], [42, 34.4], [34, 35.8],
    [26, 34.8], [18, 35.8], [10, 34.6], [2, 33.6], [-2, 26], [1, 16], [4, 5],
  ];
  shape(ctx, belly, vgrad(ctx, -14, 36, c.belly), c.edge, 0.55);
  within(ctx, belly, () => {
    if (bright) {
      // だいだいの まるい むら（13・08 では おなかの こぶの 上に ある）
      mottle(ctx, 40, 16, 34, 9, 180, '28,8,10', 0.42, 15, -0.12, 1.2);
      mottle(ctx, 66, 14, 20, 12, 170, '190,112,72', 0.3, 16, -0.5, 1);
      [[76, 15, 3.2, 5.4, 84], [65, 23, 2.6, 4, 40], [54, 26, 3.6, 5, 70], [31, 28, 4.4, 3.4, 50], [15, 30, 3, 2.6, 26], [47, 11, 5.4, 2, 36], [79, -3, 5, 2.2, 36]].forEach(([x, y, rx, ry, n], i) => {
        ctx.fillStyle = rgrad(ctx, x, y, rx * 1.5, ['rgba(226,140,58,0.62)', 'rgba(214,122,52,0.3)', 'rgba(214,122,52,0)']);
        ctx.fillRect(x - 8, y - 8, 16, 16);
        mottle(ctx, x, y, rx, ry, n, i % 2 ? '248,206,150' : '244,170,84', 0.55, 5 + i, 0, 0.9);
      });
    } else {
      mottle(ctx, 66, 16, 18, 9, 170, '226,200,184', 0.4, 5);
      mottle(ctx, 28, 24, 18, 7, 170, '226,200,184', 0.36, 7);
      mottle(ctx, 46, 22, 26, 8, 120, '70,34,26', 0.3, 9);
    }
    specks(ctx, [0, -10, 98, 36], 170, 0.42, `rgba(${c.light},0.26)`, 21);
    // まるみ: ひれの かげに なる 上と、すなに つく 下を くらく
    ctx.fillStyle = vgrad(ctx, 12, 37, [`rgba(${c.dark},0)`, `rgba(${c.dark},0.1)`, `rgba(${c.dark},0.45)`]);
    ctx.fillRect(-6, 12, 110, 26);
    ctx.fillStyle = lgrad(ctx, -4, 0, 12, 0, [`rgba(${c.dark},0.45)`, `rgba(${c.dark},0)`]);
    ctx.fillRect(-6, -10, 20, 48);
  });

  // 上がわ。むこうがわの ひだは りんかくの つづき（べつの 形を のせると とげを さした ように 見える）
  const farTop = ridge([[-7, -36], [2, -41], [10, -39], [24, -54], [41, -42.5], [59, -56.5], [78, -38.5]], h);
  const tail = [[88, -33], [96, -34.5], [102.5, -38.2], [106.4, -38.4], [106.6, -35], [103, -28.4], [97, -21]];
  const back = farTop.concat(tail, [[88, -20], [73, -12], [53, -3.4], [33, 3], [15, 7], [2, 8.6], [3.4, 2], [3.6, -8], [1.6, -22], [-2, -30.5]]);
  shape(ctx, back, rgrad(ctx, 34, -30, 80, c.body), c.edge, 0.55);
  // てまえの うね: 上の ふちだけ はっきり、下は すきとおって 体に とけこむ
  const near = ridge([[4, -23], [12, -31.5], [20, -27.5], [35.5, -42.5], [54, -31], [73, -45.5], [89, -33]], h);
  const nearPts = near.concat(tail.slice(1), [[82, -16], [58, -10], [34, -9], [14, -10], [5, -16]]);
  within(ctx, back, () => {
    // むこうの ひだと せなかは すこし くらい（てまえの うねが 前に 出る）
    ctx.fillStyle = vgrad(ctx, -58, -26, [`rgba(${c.dark},0.12)`, `rgba(${c.dark},0.26)`, `rgba(${c.dark},0.32)`]);
    ctx.fillRect(-8, -60, 120, 40);
  });
  shape(ctx, nearPts, vgrad(ctx, -46, -9, [c.tip, c.skin, c.skin, `rgba(${c.skinRgb},0.55)`, `rgba(${c.skinRgb},0)`]));

  const skin = () => {
    if (bright) {
      mottle(ctx, 27, -8, 13, 10, 150, '26,6,12', 0.6, 41);
      mottle(ctx, 76, -16, 12, 8, 170, '26,6,12', 0.6, 43, -0.3);
      mottle(ctx, 50, -34, 26, 5, 130, '26,6,12', 0.4, 45);
      mottle(ctx, 13, -17, 8, 9, 190, '240,226,222', 0.42, 31, 0.3, 0.8);
      mottle(ctx, 40, -28, 16, 7, 150, '232,196,176', 0.3, 35, -0.05, 0.8);
      mottle(ctx, 80, -28, 10, 5, 110, '232,196,176', 0.3, 37, 0.1, 0.8);
    } else {
      // じみな とき: こい 波の 形の おびが せなかから わきへ（03）。こまかい つぶを 線に そって ならべる（1まいの 形で ぬると しま紙に なる）
      const waves = [
        [[15, -40], [17, -29], [10, -18], [12, -6], [17, 5]],
        [[41, -42], [43, -30], [34, -19], [33, -8], [38, 4]],
        [[66, -42], [68, -31], [60, -20], [57, -10], [60, 0]],
        [[88, -33], [86, -24], [78, -16], [76, -8]],
      ];
      waves.forEach((w, k) => {
        mottleLine(ctx, resample(w, 9).map(([x, y]) => [x, y, 6.6 - k * 0.6]), 4.5, 28, '58,24,16', 0.78, 131 + k, 1.1);
        mottleLine(ctx, resample(w, 7).map(([x, y]) => [x + 13, y + 1, 4.5]), 4, 20, '244,206,140', 0.36, 231 + k, 0.9);
      });
    }
    specks(ctx, [-6, -58, 107, 12], 270, 0.34, `rgba(${c.light},0.32)`, 51);
    specks(ctx, [-6, -58, 107, 12], 210, 0.38, `rgba(${c.dark},0.32)`, 53);
  };
  within(ctx, back, () => {
    skin();
    // まるみ: わきばらの 上が うすく 光り、下と えりの きわは くらい
    ctx.fillStyle = rgrad(ctx, 44, -23, 30, [`rgba(255,232,214,${bright ? 0.2 : 0.18})`, 'rgba(255,232,214,0)']);
    ctx.fillRect(12, -52, 64, 58);
    ctx.fillStyle = lgrad(ctx, 42, -16, 48, 8, [`rgba(${c.dark},0)`, `rgba(${c.dark},0.34)`]);
    ctx.fillRect(-8, -30, 116, 44);
    ctx.fillStyle = lgrad(ctx, 0, 0, 13, 0, [`rgba(${c.dark},0.42)`, `rgba(${c.dark},0)`]);
    ctx.fillRect(-8, -46, 22, 60);
    // うしろの とがりは 赤むらさき（13）
    if (bright) {
      ctx.fillStyle = lgrad(ctx, 90, -28, 106, -38, ['rgba(150,28,62,0)', 'rgba(150,28,62,0.75)', 'rgba(120,16,52,0.95)']);
      ctx.fillRect(86, -44, 24, 28);
    }
  });
  // てまえの うねの 山が せなかの 線より 上へ 出る ところにも 同じ つぶ
  within(ctx, nearPts, () => specks(ctx, [4, -48, 94, -28], 90, 0.36, `rgba(${c.dark},0.3)`, 57));
  // うねの ふち: りんかくは ほそく。あかるい 色は 山の さきの まわりだけ（ぜんぶに 引くと かたい へりに 見える）
  stroke(ctx, near, `rgba(${c.edgeRgb},0.75)`, 0.55);
  for (const [line, al] of [[farTop, 0.62], [near, 0.9]]) {
    for (let i = 5; i < line.length; i += 10) {
      const top = line.slice(i - 1, i + 2).map(([x, y]) => [x, y + 0.75]);
      const wide = line.slice(i - 2, i + 3).map(([x, y]) => [x, y + 0.8]);
      stroke(ctx, wide, `rgba(${c.rim},${al * 0.28})`, 1);
      stroke(ctx, top, `rgba(${c.rim},${al * 0.5})`, 0.8);
    }
  }

  if (bright) {
    // 横はらの 白っぽい しみ。きいろい すじの 上に すわる ひろい しずくで、上は 白く 下は ふじ色（13・10・08 に いつも ある）。
    // ふちは つぶで ぼかす（はっきり ぬると さじや ほねに 見える）
    const spot = [[59, -26], [64.5, -23.5], [65, -18], [60.5, -12.4], [52, -8.6], [42, -5], [31, -2], [38, -6.5], [43.5, -11.5], [48.5, -18], [53, -24]];
    cloud(ctx, spot, '214,170,178', 0.95, 9, 0.3);
    mottle(ctx, 57, -20, 7, 5.4, 190, '250,236,232', 0.62, 55, -0.6, 0.8);
    mottle(ctx, 49, -11.5, 10, 4, 150, '236,204,208', 0.5, 56, -0.5, 0.8);
    mottle(ctx, 46, -7.6, 9, 2, 80, '120,60,72', 0.35, 58, -0.4, 0.7);
  }

  // ひれ: すじの すぐ 下に ついた うすい ひだ。はばは どこも 0.08 で、うしろの とがりの 下で きえる
  const line = resample(RIDGE, 40);
  const hem = line.map(([x, y], i) => {
    const t = i / 39;
    const w = 8.4 * Math.min(1, t * 9 + 0.15) * Math.min(1, (1 - t) * 4) + Math.sin(i * 1.15) * 0.5 * Math.min(1, (1 - t) * 5);
    return [x + w * 0.24, y + 1 + w * 0.97];
  });
  const hemPts = line.map(([x, y]) => [x, y + 1]).concat(hem.slice().reverse());
  cloud(ctx, hemPts.map(([x, y]) => [x + 0.5, y + 2.4]), c.dark, 0.2, 5, 0.12);
  shape(ctx, hemPts, `rgba(${c.hem},${bright ? 0.2 : 0.26})`);
  within(ctx, hemPts, () => {
    ctx.beginPath();
    for (let i = 2; i < 38; i++) {
      ctx.moveTo(line[i][0], line[i][1] + 2);
      ctx.lineTo(hem[i][0], hem[i][1]);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  });
  stroke(ctx, hem.slice(1, 37), `rgba(${c.hem},0.4)`, 0.45);

  // きいろい すじ（ふちを ぎざぎざに。まっすぐ そろうと リボンに 見える）
  const rnd = seeded(61);
  if (bright) {
    const up = [];
    const lo = [];
    line.forEach(([x, y], i) => {
      const t = i / 39;
      const w = Math.sin(PI * Math.min(1, t * 0.96 + 0.05)) ** 0.5 * 2.2 + 0.3;
      up.push([x, y - w * (0.7 + rnd() * 0.6)]);
      lo.push([x + 0.6, y + w * (0.5 + rnd() * 0.9)]);
    });
    const band = up.concat(lo.reverse());
    shape(ctx, band, lgrad(ctx, 0, 8, 96, -22, ['#c98a1e', '#f0c42c', '#fbdc48', '#efbf2e', '#d9922c']));
    within(ctx, band, () => specks(ctx, [0, -26, 98, 14], 80, 0.55, 'rgba(120,58,20,0.45)', 63));
  }
  mottleLine(ctx, line.filter((_, i) => i % 2 === 0 && i < 37).map(([x, y]) => [x, y - 1, 4]), bright ? 3 : 2.6, bright ? 9 : 24, bright ? '250,206,60' : '236,182,54', bright ? 0.65 : 0.75, 301, bright ? 0.8 : 0.95);
}

// 目: ぎんいろの 目玉に、上の ふちが ゆるく なみうつ くろい ひとみ（イカの とくちょう。03・04）。
// ぎざぎざの W に すると 歯や おこった 目に 見える ので、大きく まるく ぬる
function flamEye(ctx, x, y, c) {
  // まわりの 皮の もりあがり
  ctx.fillStyle = rgrad(ctx, x, y, 11, [`rgba(${c.dark},0.55)`, `rgba(${c.dark},0.3)`, `rgba(${c.dark},0)`]);
  ctx.fillRect(x - 11, y - 11, 22, 22);
  oval(ctx, x, y, 6, 5.5, `rgba(${c.edgeRgb},0.95)`);
  oval(ctx, x, y, 5.3, 4.8, rgrad(ctx, x - 1.6, y - 2, 7.4, ['#e2ded2', '#b9b2a4', '#7c7368']));
  const w = [
    [x - 4.2, y - 0.8], [x - 3, y - 2.1], [x - 1.4, y - 1.6], [x + 0.1, y - 1], [x + 1.6, y - 1.6], [x + 3.1, y - 2], [x + 4.2, y - 0.7],
    [x + 3.7, y + 1.7], [x + 2, y + 2.9], [x, y + 3.2], [x - 2, y + 2.8], [x - 3.8, y + 1.6],
  ];
  shape(ctx, w, '#0d090b');
  disc(ctx, x - 2, y - 1.1, 0.8, 'rgba(255,255,255,0.9)');
  // 上の まぶた（水平に ちかい ゆるい 線）
  stroke(ctx, [[x - 6, y - 0.6], [x - 3.6, y - 4], [x, y - 5.2], [x + 3.6, y - 4], [x + 6, y - 0.6]], c.skin, 1.5);
  stroke(ctx, [[x - 5.6, y + 1.6], [x - 3, y + 4.6], [x, y + 5.4], [x + 3, y + 4.6], [x + 5.6, y + 1.6]], c.skin, 1.1);
}

// 目の 上の 皮の ひだ。ひくく まるい 山で、下は あたまの 皮に とけこむ（とがらせると つのに 見える）
function browFlap(ctx, x, y, w, hh, c) {
  const line = ridge([[x - w / 2, y], [x, y - hh], [x + w / 2, y + 0.6]], 1);
  const pts = line.concat([[x + w * 0.3, y + 3.4], [x, y + 4.4], [x - w * 0.3, y + 3]]);
  shape(ctx, pts, vgrad(ctx, y - hh, y + 4, [c.tip, c.skin, `rgba(${c.skinRgb},0)`]));
  // うしろに うすい かげを おとすだけで ふち線は 引かない（線で かこむと まゆげや つのに 見える）
  stroke(ctx, line.slice(2, 9).map(([a, b]) => [a + 0.5, b - 0.3]), `rgba(${c.dark},0.3)`, 0.7);
  stroke(ctx, line.slice(3, 8).map(([a, b]) => [a, b + 0.8]), `rgba(${c.rim},0.3)`, 1);
}

// うで 1本。spine = つけね→さき。はばの ひろい ひらたい へら。
// stops = つけね→さき の 色（つけねは すきとおらせて あたまの 皮に つなぐ）。pale = まるまった さきで すこしだけ 見える うちがわ（1 = 進む むきの 左、-1 = 右）
function blade(ctx, spine, widths, stops, c, { pale = 0, open = 9, seed = 111 } = {}) {
  const s = snake(spine, widths, 32);
  const a = s.c[0];
  const b = s.c[31];
  shape(ctx, s.outline, lgrad(ctx, a[0], a[1], b[0], b[1], stops));
  within(ctx, s.outline, () => {
    const xs = s.outline.map((p) => p[0]);
    const ys = s.outline.map((p) => p[1]);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    // 下がわを くらく、上がわの まんなかに ほそい 光（まるみ）
    const lowSide = a[0] > b[0] && Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) * 0.4 ? s.up : s.down;
    const side = lowSide === s.up ? s.down : s.up;
    ctx.beginPath();
    trace(ctx, lowSide.slice(7), false);
    // 線の はじまりは すきとおらせる（いきなり はじまると つけねに 四角い はしが 見える）
    const fade = (rgb, al) => lgrad(ctx, a[0], a[1], b[0], b[1], [`rgba(${rgb},0)`, `rgba(${rgb},0)`, `rgba(${rgb},${al})`, `rgba(${rgb},${al})`, `rgba(${rgb},${al})`]);
    ctx.strokeStyle = fade(c.dark, 0.1);
    for (const w of [8, 6.4, 4.8, 3.2, 1.8]) {
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.beginPath();
    trace(ctx, s.c.slice(3, 30).map(([x, y], i) => [x + (side[i + 3][0] - x) * 0.45, y + (side[i + 3][1] - y) * 0.45]), false);
    ctx.strokeStyle = fade('255,222,206', 0.04);
    ctx.lineCap = 'butt';
    for (const w of [7, 5.6, 4.2, 2.8, 1.4]) {
      ctx.lineWidth = w;
      ctx.stroke();
    }
    // 皮の むら（1色の ままだと ゴムや つのに 見える）
    for (const k of [0, 1]) mottleLine(ctx, s.c.filter((_, i) => i > 6 && i < 30 && i % 6 === 1 + k * 3).map(([x, y]) => [x, y, 4.6]), 4.2, 17, k ? c.dark : c.light, c === CALM ? 0.36 : 0.24, seed + 20 + k);
    specks(ctx, box, 90, 0.35, `rgba(${c.light},0.36)`, seed);
    specks(ctx, box, 80, 0.4, `rgba(${c.dark},0.34)`, seed + 2);
    if (pale) {
      const rim = pale > 0 ? s.up : s.down;
      const strip = rim.slice(20, 31);
      for (let i = 30; i >= 20; i--) {
        const k = 0.5 * Math.sin((PI * (i - 20)) / 10) ** 0.7;
        strip.push([rim[i][0] + (s.c[i][0] - rim[i][0]) * k, rim[i][1] + (s.c[i][1] - rim[i][1]) * k]);
      }
      shape(ctx, strip, 'rgba(240,216,206,0.85)');
    }
  });
  // ふちの 線は あたまの 外へ 出た ところから（つけねに 線が あると はりつけた ように 見える）
  stroke(ctx, s.up.slice(open).concat([s.outline[33]], s.down.slice(open).reverse()), `rgba(${c.edgeRgb},0.75)`, 0.55);
  return s;
}

// うでの つけねの 下ぬり。あたまより 先に ぬり、すきとおらせた つけねの うしろに 白い すきまを 出さない
const armRoot = (ctx, spine, widths, c) => shape(ctx, snake(spine, widths, 32).outline, c.skin);

// すなに つく ひらたい うで（いちばん 下の 1対）。あたまの 下から 出て 前の すなへ のびる うすい 葉。
// あたまと えりより 先に 描いて 上の ふちを かくす（ぜんぶ 見せると くつや 貝に 見える）
const FOOT = [[4, 2], [-20, 0], [-36, 6], [-49, 14], [-60, 23], [-69, 30.5], [-71, 34], [-63, 36.8], [-51, 36.2], [-37, 37.6], [-23, 36.6], [-10, 37.4], [-1, 34], [4, 24]];
function footArm(ctx, c, bright, far) {
  const pts = far ? FOOT.map(([x, y]) => [x * 0.9 - 24, y * 0.96 + 0.6]) : FOOT;
  shape(ctx, pts, vgrad(ctx, 4, 37, far ? c.farFoot : c.foot));
  within(ctx, pts, () => {
    // 下の ふちは くろっぽく ふとい ふちどり（はばの 1/4）。ふぞろいな まだらで（03・13）
    const low = far ? pts.slice(4, 13) : pts.slice(4, 14);
    mottleLine(ctx, resample(low, far ? 9 : 13).map(([x, y]) => [x, y - 1.5, 4.6]), 3.4, 30, bright ? '24,8,14' : '44,20,12', bright ? 0.72 : 0.8, 171, 1.2);
    // うすい すじが つけねから ふちへ ひらく（うでの 皮の しわ）
    const o = far ? [-34, 2] : [-10, 2];
    [[-60, 35, 1.8, 5], [-47, 36, 2.6, 4], [-36, 34, 1.4, 7], [-23, 38, 2.8, 4.4], [-8, 33, 1.8, 7.5]].forEach(([x, y, w, len], i) => {
      const ex = far ? x * 0.9 - 24 : x;
      const k = 0.86;
      mottle(ctx, o[0] + (ex - o[0]) * k, o[1] + (y - o[1]) * k, w, len, far ? 26 : 56, bright ? '250,220,204' : '244,184,96', (bright ? 0.62 : 0.5) * (far ? 0.6 : 1), 71 + i, Math.atan2(o[0] - ex, y - o[1]), 0.9);
    });
    specks(ctx, [-90, 0, 6, 38], 130, 0.33, `rgba(${c.light},0.32)`, 81);
    // 上は あたまの かげ
    ctx.fillStyle = lgrad(ctx, -22, 8, -28, 27, [`rgba(${c.dark},0.6)`, `rgba(${c.dark},0)`]);
    ctx.fillRect(-94, -2, 100, 40);
  });
  stroke(ctx, pts.slice(3, 14), bright ? 'rgba(196,172,184,0.65)' : `rgba(${c.edgeRgb},0.7)`, 0.55);
}

// あたま。どうの えりに ふかく うまった ひろい かたまり（上の 線は どうの せなかと 同じ 高さで つづく）
const FLAM_HEAD = [
  [6, -30], [-6, -35.6], [-18, -35.4], [-30, -31.5], [-41, -25], [-50, -16], [-56, -5], [-56, 6], [-48, 14], [-36, 18], [-22, 20], [-8, 19.6], [6, 16], [9, -8],
];
function flamHead(ctx, c, bright) {
  shape(ctx, FLAM_HEAD, rgrad(ctx, -20, -18, 48, c.body));
  // ふちの 線は えりの 上から うでの つけねまで（前には 引かない。引くと あたまが 玉に なる）
  stroke(ctx, FLAM_HEAD.slice(0, 5), c.edge, 0.55);
  stroke(ctx, FLAM_HEAD.slice(8, 12), `rgba(${c.edgeRgb},0.55)`, 0.5);
  within(ctx, FLAM_HEAD, () => {
    if (bright) {
      mottle(ctx, -38, 4, 9, 6, 120, '244,186,52', 0.6, 93, 0.1);
      mottle(ctx, -17, 7, 2.2, 6, 80, '244,150,56', 0.8, 95, 0.1);
      mottle(ctx, -14, -28, 10, 4, 120, '236,208,200', 0.36, 97, 0, 0.8);
      mottle(ctx, -30, -17, 8, 5, 90, '232,176,160', 0.34, 99, 0.5, 0.8);
      mottle(ctx, -4, -6, 4, 12, 90, '26,6,12', 0.42, 96);
      mottle(ctx, -44, -10, 7, 7, 80, '26,6,12', 0.35, 98);
    } else {
      mottle(ctx, -30, -6, 20, 14, 170, '70,32,18', 0.42, 89, 0, 0.9);
      mottle(ctx, -24, 9, 14, 7, 190, '238,176,88', 0.46, 91);
      mottle(ctx, -36, -14, 11, 9, 170, '238,176,88', 0.4, 93);
      mottle(ctx, -14, -26, 11, 6, 120, '80,40,24', 0.4, 95);
      mottle(ctx, -46, 2, 7, 9, 80, '80,40,24', 0.3, 97);
    }
    specks(ctx, [-56, -36, 8, 20], 240, 0.32, `rgba(${c.light},0.4)`, 101);
    specks(ctx, [-56, -36, 8, 20], 180, 0.36, `rgba(${c.dark},0.32)`, 103);
    ctx.fillStyle = rgrad(ctx, -24, -24, 20, ['rgba(255,232,214,0.16)', 'rgba(255,232,214,0)']);
    ctx.fillRect(-44, -44, 40, 40);
    ctx.fillStyle = vgrad(ctx, 2, 20, [`rgba(${c.dark},0)`, `rgba(${c.dark},0.36)`]);
    ctx.fillRect(-58, 2, 68, 20);
    ctx.fillStyle = lgrad(ctx, -9, 0, 3, 0, [`rgba(${c.dark},0)`, `rgba(${c.dark},0.5)`]);
    ctx.fillRect(-9, -36, 20, 58);
  });
}

// えり: どうの 前の ふちが あたまに かぶさる。うすい ふちが 1本 だけ
function collar(ctx, bright) {
  stroke(ctx, [[-6.4, -35.4], [-1.8, -30.3], [1.8, -22], [3.8, -8], [3.6, 2], [2, 10], [0.4, 17]], bright ? 'rgba(226,178,166,0.5)' : 'rgba(244,214,176,0.6)', 0.75);
}

const flamboyantCuttlefish = {
  group: 'cephalopod',
  level: 3,
  similar: ['cuttlefish', 'blueringedoctopus', 'nudibranch'],
  box: [-100, -78, 109, 42],
  draw(ctx) {
    const c = BRIGHT;
    sandBed(ctx, -82, 88, 36.5, 8, 3);
    const root = 'rgba(107,54,43,0)';
    const red = [root, '#6b362c', '#8c3a3a', '#b8285c', '#a81a54', '#8a1546'];
    footArm(ctx, c, true, true);
    // むこうがわの うで: 前へ のばした 1本と、たてた 1本（色を すこし しずめる）
    blade(ctx, [[-34, 4], [-58, 5], [-77, 5], [-91, 9], [-97, 17]], [20, 18, 17, 14, 7], ['#4d2622', '#4f2726', '#582a2b', '#8c2a48', '#9c1f4e', '#861545'], c, { seed: 121 });
    footArm(ctx, c, true, false);
    // たてた 2本は S字に ゆるく くねらせ、さきを 前へ まるめる（まっすぐ 立てて さきを とがらせると うしの つのに 見える）
    const tall = [[[-20, -11], [-31, -23], [-37, -36], [-37, -49], [-42, -60], [-53, -67], [-62, -63], [-60, -57]], [28, 22, 17, 16, 15, 11, 6.5, 3]];
    const low = [[[-36, -3], [-54, -10], [-69, -16], [-82, -25], [-90, -36], [-87, -45], [-80, -43]], [24, 20, 17, 15.5, 12, 7, 3]];
    armRoot(ctx, ...tall, c);
    armRoot(ctx, ...low, c);
    flamHead(ctx, c, true);
    flamMantle(ctx, c, 1, true);
    collar(ctx, true);
    blade(ctx, ...tall, red, c, { pale: 1, seed: 125, open: 8 });
    blade(ctx, ...low, red, c, { pale: -1, seed: 123, open: 9 });
    // いちばん てまえの うでは きいろで、さきだけ 赤むらさき（13・05）
    blade(ctx, [[-30, 8], [-50, 12], [-68, 17], [-81, 21], [-90, 21]], [22, 19, 17, 14, 7], ['rgba(200,140,44,0)', '#b9782c', '#e9b534', '#e8b03a', '#bc2f5a', '#981a4c'], c, { seed: 127, open: 9 });
    browFlap(ctx, -19.5, -12.5, 17, 5, c);
    flamEye(ctx, -18, -5, c);
  },
};

// ---------- サクラガイ ----------
// 写真で はかった 比（10・11 = すなの 上に ひらいた すがた・01 = 標本・02・07 = 1まいの りんかく・06 = 色）:
//   1まいの 高さ ÷ 長さ = 0.58（02 0.55・07 0.60・01 0.63）
//   とがった ところ（からの つけね）は せまい はしから 0.38 の ところ（01 0.36・02 0.40・07 0.37）。せまい はしは ななめに 切った ような かど、ひろい はしは まるい
//   じん帯は つけねの すぐ となり、せまい はしの がわの ふちに そう ほそい おびで、長さ 0.13・はば 0.05（01・06）。こい オリーブ茶
//   2まいの 長い じくの ひらきは 45度くらい（01 37度・10 40度）
// ちょうちょ・うさぎの みみに 見えない ように: 2まいを 左右に 立てず、てまえの 1まいを よこに ねかせ、
// むこうの 1まいは ちょうつがいの ところで 下に すこし かさなる。すなに ねて いるので ぜんたいを たてに 0.85 に ちぢめる

// 1まいの りんかく（つけね = (0, 0)、u＋ = まるい はし、u− = せまい はし、v = ふちの がわ）
const VALVE = [
  [0, 0], [-8, 3], [-20, 10], [-31, 18.5], [-37.4, 26.5], [-37.6, 33], [-32, 40.5], [-21, 48.6], [-7, 55], [10, 57.8],
  [28, 56], [45, 49.6], [57, 39.6], [62, 28], [58.6, 17], [49, 9], [35, 3.6], [19, 0.6], [6, -0.8],
];

// せいちょうの 線の 色（s = つけね 0 → ふち 1）。つけねが いちばん うすく、きれめ なく ふちへ さくら色に なる。ふちは うすく すける
const PINK = [[0, 249, 233, 229], [0.2, 247, 224, 221], [0.42, 242, 201, 203], [0.64, 235, 172, 182], [0.84, 227, 146, 163], [0.93, 236, 172, 184], [1, 247, 222, 224]];
function pinkAt(s, k) {
  let i = 0;
  while (i < PINK.length - 2 && s > PINK[i + 1][0]) i++;
  const a = PINK[i];
  const b = PINK[i + 1];
  const t = (s - a[0]) / (b[0] - a[0]);
  return `rgb(${[1, 2, 3].map((j) => Math.round((a[j] + (b[j] - a[j]) * t) * k)).join(',')})`;
}

// 1まい。o = つけねの 位置、deg = 長い じくの かたむき（＋ = まるい はしが 上がる）、up = ふちが 1 むこう・-1 てまえ
const FLAT = 0.85;
function placeValve({ o, deg, up }) {
  const a = (deg * PI) / 180;
  const cs = Math.cos(a);
  const sn = Math.sin(a);
  return ([u, v]) => [o[0] - cs * u + up * sn * v, o[1] + (-sn * u - up * cs * v) * FLAT];
}

// からの 下の すな。りんかくを 右下へ ずらした ふぞろいな ふちで、からの かげも ここに おとす
function sandUnder(ctx, valve, seed) {
  const at = placeValve(valve);
  const rnd = seeded(seed);
  const pts = resample(VALVE.concat([VALVE[0]]).map(at), 40).slice(0, -1).map(([x, y]) => [x + 1.2 + rnd() * 1.8, y + 3.4 + rnd() * 2]);
  const ys = pts.map((p) => p[1]);
  const xs = pts.map((p) => p[0]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  shape(ctx, pts, '#e4d6b8');
  within(ctx, pts, () => {
    specks(ctx, box, 150, 0.62, 'rgba(255,250,236,0.75)', seed + 1);
    specks(ctx, box, 120, 0.55, 'rgba(120,92,58,0.5)', seed + 2);
    // かげは 8だんで うすく（だんが 見えない ように）
    const line = VALVE.map(at).map(([x, y]) => [x + 0.6, y + 1.2]);
    ctx.strokeStyle = 'rgba(104,72,52,0.075)';
    ctx.beginPath();
    trace(ctx, line, true);
    for (let w = 8; w > 1; w -= 0.8) {
      ctx.lineWidth = w;
      ctx.stroke();
    }
  });
}

function cherryValve(ctx, valve) {
  const { up, seed, dim } = valve;
  const at = placeValve(valve);
  const ring = (k) => VALVE.map(([u, v]) => at([u * k, v * k]));
  const pts = ring(1);
  const rnd = seeded(seed);
  // ふちの 厚み（下がわに ずらした こい 1まい）。うすい 貝なので 1.5 だけ
  shape(ctx, pts.map(([x, y]) => [x + 0.5, y + 1.5]), '#d3949f', '#b06f7c', 0.5);
  shape(ctx, pts, pinkAt(1, 1), '#c07f8d', 0.5);
  within(ctx, pts, () => {
    // つけねを まんなかに 少しずつ 小さく かさねる（こまかい だんなので 帯に 見えない）。明るさの ゆらぎは つけねほど 弱く する（たまねぎの 輪に 見えない）
    const n = 46;
    let wob = 0;
    for (let i = n - 1; i > 0; i--) {
      const k = (i / n) ** 0.85;
      wob = wob * 0.55 + (rnd() - 0.5) * 0.05 * Math.min(1, k * 1.3);
      shape(ctx, ring(k), pinkAt(k, 1 + wob));
    }
    // まるみ: まんなかが もりあがり、てまえの ふちへ くらく なる
    const [cx, cy] = at([10, 27]);
    ctx.fillStyle = rgrad(ctx, cx - 10, cy - 12, 62, ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.05)', 'rgba(150,60,90,0.05)', `rgba(140,56,84,${dim})`]);
    ctx.fillRect(cx - 90, cy - 90, 180, 180);
    // せまい はしの がわは 白っぽく ぬける（02・07・11）
    const [px, py] = at([-31, 25]);
    ctx.fillStyle = rgrad(ctx, px, py, 24, ['rgba(255,250,246,0.55)', 'rgba(255,250,246,0.22)', 'rgba(255,250,246,0)']);
    ctx.fillRect(px - 24, py - 24, 48, 48);
    // つけねから せまい はしへ 走る うすい かげの すじ（11・06。ここで からが すこし おれる）
    const ray = rgrad(ctx, ...at([0, 0]), 40, ['rgba(196,96,122,0)', 'rgba(196,96,122,0.02)', 'rgba(196,96,122,0.04)', 'rgba(196,96,122,0.04)']);
    for (const w of [1, 0.8, 0.6, 0.4, 0.2]) shape(ctx, [[-1, 1, 1], [-13 - 3 * w, 21], [-24 - 6 * w, 46], [-24 + 7 * w, 50], [-11 + 4 * w, 23]].map((q) => at(q).concat(q[2] ?? [])), ray);
    // ほそい すじ（ふちに 平行）。つけねの ちかくまで うすく つづく。間かくも こさも そろえない
    let k = 0.09;
    while (k < 0.985) {
      const w = 0.2 + rnd() * 0.32;
      const dark = rnd() > 0.42;
      const soft = Math.min(1, 0.12 + k * 1.05);
      stroke(ctx, ring(k).slice(2, 16), dark ? `rgba(176,78,108,${(0.07 + rnd() * 0.24) * soft})` : `rgba(255,246,246,${(0.16 + rnd() * 0.32) * soft})`, w);
      k += 0.009 + rnd() * 0.016;
    }
    // つやの 光: すじに そって きれぎれに 光る（06。まるい 白い 光に すると つめや プラスチックに 見える）
    const lit = up > 0 ? [10, 16] : [11, 17];
    for (let j = 0; j < 28; j++) {
      const r = 0.55 + 0.38 * (j / 28);
      const line = resample(ring(r).slice(lit[0], lit[1]), 40);
      const from = 12 + Math.floor(rnd() * 7);
      const len = 5 + Math.floor(rnd() * 9);
      const alpha = 0.1 + rnd() * 0.18;
      // 両はしを ほそく きえさせる（かさねて まんなかだけ こく）
      for (const cutEnd of [0, 1, 2]) if (len > cutEnd * 2 + 1) stroke(ctx, line.slice(from + cutEnd, from + len - cutEnd), `rgba(255,255,255,${alpha})`, 0.45);
    }
    const [gx, gy] = at([44, 27]);
    ctx.fillStyle = rgrad(ctx, gx, gy, 18, ['rgba(255,255,255,0.42)', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0)']);
    ctx.fillRect(gx - 18, gy - 18, 36, 36);
  });
  // ふちの うちがわの うすい 線（すける ふち）
  for (const [kk, i0, i1] of [[0.99, 5, 15], [0.98, 7, 14], [0.965, 8, 13]]) stroke(ctx, ring(kk).slice(i0, i1), 'rgba(255,250,248,0.35)', 0.9);
}

const cherryShell = {
  group: 'bivalve',
  level: 2,
  similar: ['manilaclam', 'hardclam', 'shell'],
  box: [-62, -56, 54, 56],
  draw(ctx) {
    const far = { o: [2, 1.5], deg: 36, up: 1, seed: 11, dim: 0.3 };
    const near = { o: [0, 3.6], deg: -12, up: -1, seed: 5, dim: 0.24 };
    // すなは からの 下から すこしだけ のぞかせる（どちらの 1まいも ねて いる ことが わかり、かげの 形も からの まま）
    sandUnder(ctx, far, 31);
    sandUnder(ctx, near, 23);
    // ちょうつがいの じん帯: つけねの すぐ となりで、2まいの ふちの あいだに ねる ほそい おび。
    // からより 先に 描いて、ふちの すきまに だけ 見せる（上に のせると 木の くさびに 見える）
    const lig = [[1, 1], [8, 2], [15, 3.4], [21, 4.6], [23.4, 6.2], [23, 8.6], [20, 10], [11, 9.4], [4, 6]];
    shape(ctx, lig, lgrad(ctx, 2, 2, 18, 9, ['#9a7a42', '#80622f', '#66502a']), 'rgba(70,52,24,0.4)', 0.4);
    stroke(ctx, [[10, 5], [16, 5.8], [22, 7]], 'rgba(214,180,110,0.4)', 0.6);
    // むこうの 1まいと てまえの 1まい（つけねの ところで すこし かさなる）
    cherryValve(ctx, far);
    cherryValve(ctx, near);
    // からの 下の はしに かかる すなつぶ
    const rnd = seeded(77);
    resample(VALVE.slice(7, 13).map(placeValve(near)), 20).forEach(([x, y], i) => {
      disc(ctx, x + rnd() * 2, y - 0.4 + rnd() * 3, 0.45 + rnd() * 0.6, ['#efe4cc', '#cdb68c', '#a98c62', '#f7f0e0'][i % 4]);
    });
  },
};

export const SPECIES = { flamboyantCuttlefish, cherryShell };
export const MARK_POINTS = {
  flamboyantCuttlefish: [[-82, -25, -1], [73, -42], [56, -12, 1], [-36, 28, -1]],
  cherryShell: [[20, -30], [-4, 9], [40, 26], [-34, 38]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめ: じみな いろの とき（03・04 の 写真）。どう・あたま・すなに つく うで・大きさは 1まいめと 同じで、いろと ひだの 高さだけ かわる。
// たてて いた うでは おろして ほかの うでと そろえ、前の すなへ ななめに おろす（1本だけ さきが 前へ 出る。03）。
// 白い しみと 赤い うでさきは 出ない。きいろい すじは つぶで うすく のこる
flamboyantCuttlefish.alt = {
  box: [-100, -56, 109, 42],
  draw(ctx) {
    const c = CALM;
    sandBed(ctx, -82, 88, 36.5, 8, 13);
    const root = 'rgba(176,108,48,0)';
    const farStops = ['#7e4d2c', '#8f5a32', '#a86f3c', '#a06636', '#7a4726'];
    const stops = [root, '#a86a32', '#b37234', '#b97a38', '#a66630', '#754424'];
    footArm(ctx, c, false, true);
    blade(ctx, [[-46, -5], [-62, -3], [-76, -4], [-88, -9.5], [-97, -14]], [18, 17, 12, 8, 3], farStops, c, { seed: 121 });
    footArm(ctx, c, false, false);
    // そろえた うでは 3本。さきの 長さを ずらし、すこし はね上げる（2本だと くちばしや ワニの 口に 見える）
    const up = [[[-28, -11], [-50, -8.5], [-66, 0.5], [-77, 12], [-86, 20], [-92, 18.5]], [26, 23.5, 19.5, 14.5, 8, 3]];
    armRoot(ctx, ...up, c);
    flamHead(ctx, c, false);
    flamMantle(ctx, c, 0.6, false);
    collar(ctx, false);
    blade(ctx, ...up, stops, c, { seed: 123, open: 6 });
    blade(ctx, [[-28, 1], [-48, 4], [-62, 11], [-73, 20.5], [-81, 27], [-87, 26]], [22, 20, 18, 14, 8, 3], stops, c, { seed: 125, open: 10 });
    blade(ctx, [[-26, 11], [-42, 14], [-54, 21], [-63, 29], [-71, 34], [-77, 33.5]], [20, 18, 15, 11, 7, 3], stops, c, { seed: 127, open: 10 });
    browFlap(ctx, -19.5, -12.5, 17, 4, c);
    flamEye(ctx, -18, -5, c);
  },
  marks: [[1, 73, -36], [3, -36, 28]],
};
