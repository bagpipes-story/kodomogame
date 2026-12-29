// catalog/sea14.js — うみの ずかん画（v0.49.0 で 足した 20種の うち 5種: タカラガイ・アコヤガイ・ムールガイ・マテガイ・カブトクラゲ）。
// きまりは catalog/sea.js の 先頭。
// - かわいさより「その種類だと 見分けられる」こと。見分けポイント（i18n/zukan/sea.js の marks）を 先に 決めて その とおりに 描く
// - やわらかい からだ（あし・すいかん・いと）は、から の 口から 出る ように、から より 先に 描いて つけねを から の 下に かくす
// - なまえあての かげ（こい 1色）で なにか わかる ように、水は 描かず、いわは 小さく ひくく うすく
// - ctx.rotate などは 使わない（テストの にせものの ctx に ない）。かたむけたい ときは 点の 計算で かたむける
// - 5種とも 写真は 見られず（写真の ある サイトに つながらなかった）、文の 資料の 比率と 特ちょうだけで 描いた

import {
  PI, ell, trace, shape, stroke, disc, oval, within,
  vgrad, lgrad, rgrad, seeded, bbox, resample,
  sprinkle, snake,
} from '../draw.js';
import { edgeY } from './sea.js';

// ---------- 部品（いくつかの 種類で 使う） ----------

// 点の ならびを (cx, cy) の まわりに a（ラジアン）だけ まわす（ctx.rotate を 使わない ため）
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

// なめらかな とじた りんかくを こまかい 点に する（ふちを ふぞろいに する・上と 下の ふちを しらべる ため）
// 角（3つめが 1）の ところで 切り分けてから 等分する（切らないと 角の となりで 線が 外へ はみ出し、ひげの ような とげに なる）
function dense(pts, n = 120) {
  const s = Math.max(0, pts.findIndex((p) => p[2]));
  const ring = [...pts.slice(s), ...pts.slice(0, s + 1)];
  const len = (l) => l.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);
  const total = len(ring);
  const out = [];
  for (let i = 0; i < ring.length - 1;) {
    let j = i + 1;
    while (j < ring.length - 1 && !ring[j][2]) j++;
    const run = ring.slice(i, j + 1);
    resample(run, Math.max(3, Math.round((n * len(run)) / total) + 1)).slice(0, -1).forEach((p, k) => out.push(k === 0 && ring[i][2] ? [p[0], p[1], 1] : [p[0], p[1]]));
    i = j;
  }
  return out;
}

// 何本もの 線を 1つの パスで 引く（1本ずつ stroke すると おそい）
function lines(ctx, list, color, width) {
  ctx.beginPath();
  for (const l of list) trace(ctx, l, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// ぼかした 色の しみ（しんじゅの 光・から の 色の むら）
function glow(ctx, x, y, r, rgb, a) {
  ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.55})`, `rgba(${rgb},0)`]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ふちの たかさを 先に 表に して おく（てんを 1つ 置く たびに りんかくを 端から しらべると おそい）
function yTable(line, x0, x1) {
  const n = Math.ceil(x1 - x0) + 1;
  const ys = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) ys[i] = edgeY(line, Math.min(x1, x0 + i));
  return (x) => {
    const t = Math.max(0, Math.min(n - 1, x - x0));
    const i = Math.floor(t);
    return ys[i] + (ys[i + 1] - ys[i]) * (t - i);
  };
}

// ---------- タカラガイ（ホシダカラ） ----------

// ほしの ような てん: 大きさ・こさ・かたちを 1つずつ かえる。まるい せなかに そって はしほど つぶれる（at が 位置と つぶれかたを 返す）。
// 下の だんに 青みの ある うすい てん、上に こい てん（ふちは 赤ちゃの ぼかし）。from = こい てんの 列
function starSpots(ctx, spots, deep) {
  for (const [x, y, r, sx, sy, rot] of deep) oval(ctx, x, y, r * sx, r * sy, 'rgba(112,116,140,0.42)', null, 0, rot);
  for (const [x, y, r, sx, sy, rot] of spots) oval(ctx, x, y, r * sx * 1.42, r * sy * 1.42, 'rgba(196,118,52,0.26)', null, 0, rot);
  for (const [x, y, r, sx, sy, rot, k] of spots) {
    oval(ctx, x, y, r * sx * 1.14, r * sy * 1.14, 'rgba(120,66,34,0.62)', null, 0, rot);
    // 2つの だ円を ずらして かさねる（まん丸の シールに しない）
    const col = k > 0.72 ? '#5c3420' : k > 0.35 ? '#36211a' : '#241a1a';
    oval(ctx, x, y, r * sx * 0.92, r * sy * 0.9, col, null, 0, rot);
    oval(ctx, x + r * sx * (k - 0.5) * 0.5, y + r * sy * (0.5 - k) * 0.4, r * sx * 0.8, r * sy * 0.82, col, null, 0, rot);
  }
}

// 1まいめ: いきて いる すがた。左へ はう。よこから・すこし ななめ上（24度 くらい）から 見る。から の ながさ 170・たかさ 88
// （じっさいの から は ながさ 85 : はば 57 : たかさ 45ミリ。すこし 上から 見ると、おくゆきの 分だけ たかく 見えて ながさの 半分 あまり）。
// - 絵の ほとんどを から に する。やわらかい からだを 大きく 描くと、から を せおった カタツムリや ふくろに 入った たまごに 見えた
// - まくは ほとんど 下へ ひっこめた ところ。から の 下の ふちに うすい ひだが のこるだけ（から の たかさの 1わり あまり）
// - から の かげは ただの たまごに しない: まえ（左）が ほそく、うしろよりが いちばん 高い。りょうはしは みぞの ある くちびるが すこし つきでる。
//   うしろの はしは あしから すこし うかせ、「あしの 上に のった まるい から」が かげだけで わかる ように する（つなげると カメに 見えた）
const CW_TOP = [ // せなかの りんかく（まえ → うしろ）。わきを ふくらませる（まっすぐ のぼらせると 先の とがった 山に 見えた）
  [-84, 21], [-83.4, 15.4], [-81, 7.6], [-76, -3], [-68, -14.6], [-56, -26.2], [-39.6, -36.2], [-19, -43], [4, -46.6], [27, -45.6], [46.6, -40], [62.6, -30], [74, -16], [79.8, -2], [81.8, 7.4], [83.2, 13], [85.2, 17],
];
const CW_BOTTOM = [ // 下の ふち（うしろ → まえ）
  [86, 20.6], [84.6, 24.6], [79, 30], [64, 36], [40, 39.2], [8, 40.4], [-26, 39.6], [-53, 37], [-71, 32.6], [-80.6, 28.8], [-83.4, 25.4],
];
const CW_SHELL = [...CW_TOP, ...CW_BOTTOM];

// から の 面の 上の 点。q = まえ→うしろ（0〜π）、a = 手前の 下（−90°）〜 いちばん はば広い ところ（0）〜 むこうの りんかく（90°）。
// てん・雲もよう・つやを ぜんぶ この 面に のせる（平らな 紙に まるを 並べると、はしの てんが つぶれず たまごの 絵や テントウムシに 見えた）
const cwX = (q) => 0.8 - 81.8 * Math.cos(q);
function cowrieDome() {
  const top = yTable(resample(CW_TOP, 48), -80, 81);
  const bot = yTable(resample(CW_BOTTOM, 40).reverse().filter(([x], i, l) => !i || x > l[i - 1][0]), -80, 81);
  return (q, a) => {
    const x = cwX(q);
    const [t, b] = [top(x), bot(x)];
    const mid = b - (b - t) * 0.33;
    const s = Math.sin(a);
    return [x, s > 0 ? mid - (mid - t) * s : mid - (b - mid) * s];
  };
}

// 面の 上の ゆがんだ まる（w = かたちの くせ）。はしへ いくほど つぶれ、むきも 面に そう。c = まんなか、rim = ふちの 点、
// h・j = にじみの ひろさと かたより（どの てんも 同じ はばの わで かこむと、はんこや シールに 見えた）
function domeSpot(at, { q, a, r, w }) {
  const lq = Math.hypot(82 * Math.sin(q), 44 * Math.cos(q)); // 前後へ 1ラジアンの 長さ
  // まわりへ 1ラジアンの 長さ。いちばん はば広い ところ（a = 0）より 下は 見える たかさが 半分しか ないので、その分 ひろげて つなぐ
  // （そのままだと、そこを さかいに きゅうに ひらたい てんが よこに ならび、しまもように 見えた）
  const la = (17 + 34 * Math.sin(q)) * (0.56 + 0.44 * Math.min(1, Math.max(0, (a + 0.2) / 0.5)));
  const n = r > 3.2 ? 8 : 6;
  const c = at(q, a);
  const tilt = (w - 0.5) * 0.36;
  const rim = [];
  for (let i = 0; i < n; i++) {
    const g = (i / n) * PI * 2;
    const m = r * (1 + 0.07 * Math.sin(g * 2 + w * 9) + 0.05 * Math.sin(g * 3 + w * 23));
    const [u, v] = [m * Math.cos(g), m * Math.sin(g)];
    rim.push(at(Math.min(PI - 0.04, Math.max(0.04, q + (u + v * tilt * 0.4) / lq)), Math.min(1.5, a + (v + u * tilt) / la)));
  }
  return { c, rim, r, h: 0.75 + ((w * 7) % 1) * 0.85, j: [Math.cos(w * 40) * r * 0.16, Math.sin(w * 40) * r * 0.13] };
}

// おおくの てんを 1つの パスで ぬる（k = 大きさの 倍率、halo = にじみ）。かさなった ところも こく ならず、とけあった しみに なる。
// 形は 1かいだけ 計算し、にじみと しんは 倍率だけ かえて 使いまわす（だんごとに 計算すると 描く じかんが 2ばいに なった）
function fillSpots(ctx, list, k, color, halo = false) {
  ctx.beginPath();
  for (const { c, rim, h, j } of list) {
    const m = halo ? 1 + (k - 1) * h : k;
    const [x, y] = halo ? [c[0] + j[0] * (k - 1) * 2, c[1] + j[1] * (k - 1) * 2] : c;
    trace(ctx, rim.map((p) => [x + (p[0] - c[0]) * m, y + (p[1] - c[1]) * m]));
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// せなかの すじの 場所（面の 上の a）。てんは ここを よける
const cwLine = (q) => 0.88 + 0.045 * Math.sin(q * 3.4 + 0.4) + 0.022 * Math.sin(q * 9.5) + 0.01 * Math.sin(q * 23);

// まくの 下の ふち（うしろ → まえ）
const CW_HEM = [[83, 25.4], [80.6, 29.4], [75, 33.8], [62, 38.2], [40, 41.4], [8, 42.8], [-26, 42], [-54, 39.4], [-70, 36], [-80, 31.6]];

// 面・てん・まくの 形は いつも 同じなので、はじめて 描く ときに 1かいだけ 計算して とって おく（毎回 まき直すと、描く じかんの 4ぶんの1を 使って いた）
let cwParts = null;
function cowrieParts() {
  if (cwParts) return cwParts;
  const at = cowrieDome();
  // てんを まく。すじの 上は あけ、下は 小さく すくなく、白い ふちへ ふぞろいに きえる
  const strew = (sd, tries, gap, rOf, room) => {
    const rnd = seeded(sd);
    const out = [];
    for (let i = 0; i < tries; i++) {
      const q = Math.acos(1 - 2 * (0.012 + rnd() * 0.976)); // 面の 上で かたよらない ように
      const a = -1.05 + rnd() * 2.5;
      let r = rOf(rnd());
      if (a < 0) { r = Math.min(r * (1 + a * 0.35), 4.4 + a * 2.4); if (rnd() < 0.1 - a * 0.8) continue; }
      const [k, w] = [rnd(), rnd()];
      if (Math.abs(a - cwLine(q)) * 44 < r * room + 1.2) continue;
      const near = gap * (rnd() < 0.16 ? 0.72 : 1); // ときどき となりと くっつく
      const p = [-82 * Math.cos(q), (a < 0 ? 27 : 46) * Math.sin(q) * Math.sin(a), 46 * Math.sin(q) * Math.cos(a)];
      if (out.some((o) => (o.p[0] - p[0]) ** 2 + (o.p[1] - p[1]) ** 2 + (o.p[2] - p[2]) ** 2 < ((o.r + r) * near) ** 2)) continue;
      out.push({ q, a, r, k, w, p });
    }
    return out;
  };
  const deep = strew(1431, 260, 1.02, (k) => 2.4 + k * 3.4, 0.6);
  const spots = strew(1427, 900, 1.14, (k) => 1.6 + k * k * 4.6, 1.1);
  const pick = (list, test) => list.filter((s) => s.a < 1.37 && test(s)).map((s) => domeSpot(at, s));
  const faint = (s) => s.a < -0.3 && s.k * 0.7 - s.a > 0.86; // 下の 白い ところへ うすれる てん
  // まくの 上の ふち: ところどころ 高く のぼる（同じ たかさに そろえると、はりついた 帯や おわんの ふちに 見えた）
  const lowY = yTable([...CW_HEM].reverse(), -80, 83);
  const hump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const mTop = [];
  for (let i = 0; i <= 62; i++) {
    const x = -78 + i * 2.58;
    const h = 5.6 + 4.6 * hump(x, -44, 17) + 2.2 * hump(x, -6, 12) + 5 * hump(x, 36, 19) + 2.4 * hump(x, 66, 8)
      + 0.9 * Math.sin(x * 0.19) + 0.7 * Math.sin(x * 0.43 + 2) + 0.35 * Math.sin(x * 0.97);
    mTop.push([x, lowY(x) - h * Math.min(1, 0.35 + Math.min(x + 90, 84 - x) / 30)]);
  }
  cwParts = {
    at, lowY, mTop,
    blue: pick(deep, (s) => s.k > 0.4),
    tan: pick(deep, (s) => s.k <= 0.4),
    faint: pick(spots, faint),
    pale: pick(spots, (s) => !faint(s) && s.k > 0.78),
    dark: pick(spots, (s) => !faint(s) && s.k <= 0.78),
  };
  return cwParts;
}

const cowrie = {
  group: 'snail', level: 2, similar: ['turban', 'tritonTrumpet', 'abalone', 'ivoryShell'],
  box: [-120, -49, 98, 55],
  draw(ctx) {
    const softE = '#54483e';
    const { at, lowY, mTop, blue, tan, faint, pale, dark } = cowrieParts();
    const mottle = (pts, n, sd, x0, x1, y0, y1, s = 1) => { // はだの まだら（こげちゃと クリームいろ。大きさも むきも ふぞろい）
      const rnd = seeded(sd);
      const [dk, lt] = [[], []];
      for (let i = 0; i < n; i++) {
        const [x, y] = [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)];
        const r = (0.5 + rnd() * rnd() * 2.6) * s;
        (rnd() > 0.45 ? dk : lt).push([x, y, r * (1.2 + rnd()), r * 0.6, (rnd() - 0.5) * 0.9]);
      }
      within(ctx, pts, () => [[dk, 'rgba(62,50,42,0.3)'], [lt, 'rgba(244,236,218,0.42)']].forEach(([list, color]) => {
        ctx.beginPath();
        for (const [x, y, rx, ry, rot] of list) {
          ctx.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
          ctx.ellipse(x, y, rx, ry, rot, 0, PI * 2);
        }
        ctx.fillStyle = color;
        ctx.fill();
      }));
    };
    // ---- やわらかい からだ（から より 先に 描いて、つけねを から の 下に かくす）----
    // むこうがわの しょっかく: ほそい むちの ように 前へ ねかせる（上へ 立てると カタツムリの つのに 見えた）
    shape(ctx, snake([[-80, 33], [-89.6, 30], [-98.6, 26.4], [-106, 21.4], [-111, 15]], [4.4, 3.5, 2.6, 1.7, 0.7], 26).outline, lgrad(ctx, -84, 0, -111, 0, ['#7f7266', '#94877a', '#b9ad9c']), softE, 0.45);
    // あし: から の 下から ひろがる 1つづきの にく。うしろは から より すこしだけ 長く、まるく おわる（長く とがらせると カタツムリの しっぽに 見えた）。
    // 前は はなさきより すこし 前まで のばす（はなさきと おなじ 長さに すると、2まいの くちびるの ある トカゲの かおに 見えた）
    const foot = [[-60, 28], [-76, 36], [-87, 41.4], [-95, 44.6], [-100.8, 46.8], [-102, 49.2], [-98, 51.4], [-88, 52], [-76, 50.8], [-63, 52.4], [-47, 51.6], [-31, 53.2], [-13, 51.9], [5, 53.4], [22, 52], [40, 53], [56, 51.2], [70, 51.6], [82, 49.8], [91, 48.2], [95.8, 45.8], [95, 43.6], [89.6, 41.6], [83.6, 38.6], [79, 34.4], [74, 28], [0, 34]];
    shape(ctx, foot, vgrad(ctx, 36, 53, ['#83766a', '#968979', '#b3a693', '#cbbfac']), softE, 0.45);
    mottle(foot, 90, 1407, -100, 95, 40, 53.4, 0.62);
    within(ctx, foot, () => {
      // から と まくの 落とす かげ: まんなかほど こく、下へも りょうはしへも とける（こい 帯で 切ると、から が 板の 上に ういて 見えた）
      for (const [k, a] of [[1, 0.13], [0.72, 0.13], [0.45, 0.2]]) shape(ctx, snake([[-82, 37], [-54, 41.2], [-20, 43.4], [16, 44], [48, 42.2], [70, 37.4], [84, 32]], [1, 6, 11, 12, 11, 7, 1].map((v) => v * k), 26).outline, `rgba(52,40,32,${a})`, null);
      // にくの たるみ: ふちの なみに そって ぼんやり（すじを 線で 引くと、はっぱの すじに 見えた）
      for (const [x, y, w] of [[-70, 47.6, 7], [-39, 48.6, 9], [-4, 49, 8], [31, 48.8, 10], [63, 47.6, 7]]) shape(ctx, [[x - w, y - 1], [x - w * 0.2, y - 2.6], [x + w, y - 1.2], [x + w * 0.5, y + 1.2], [x - w * 0.5, y + 1.4]], 'rgba(244,236,220,0.2)', null);
      // ふちの あつみ（上は 光り、下は かげ）
      stroke(ctx, foot.slice(5, 22).map(([x, y]) => [x, y - 2.1]), 'rgba(250,244,230,0.5)', 1);
      stroke(ctx, foot.slice(5, 22).map(([x, y]) => [x, y - 0.2]), 'rgba(84,68,56,0.4)', 1.5);
    });
    // あたま: まくの 下から のぞく、みじかく まるい はなさきと 手前の しょっかく。
    // ふちの 線を 先に まとめて 引き、あとから 色で うめて 1つの 形に つなぐ（べつべつに ふちどると、ついた くだに 見えた）
    const head = [[-54, 29], [-68, 28], [-78, 29], [-86, 31.6], [-91.6, 35.2], [-94.8, 39.4], [-94.8, 43], [-91.4, 45.4], [-85, 46], [-76, 45], [-66, 42], [-54, 38]];
    const feeler = snake([[-75, 35.6], [-84, 35], [-94.6, 33], [-105.6, 29.6], [-114, 24.8], [-119.4, 18.8]], [6.4, 5.2, 3.6, 2.6, 1.7, 0.7], 30).outline;
    shape(ctx, head, null, softE, 0.9);
    shape(ctx, feeler, null, softE, 0.9);
    shape(ctx, head, lgrad(ctx, -92, 32, -82, 48, ['#c9bdaa', '#aea08e', '#7d7064']), null);
    mottle(head, 30, 1411, -96, -60, 30, 47, 0.5);
    within(ctx, head, () => {
      glow(ctx, -90, 39.6, 5.4, '255,250,238', 0.42); // ぬれた てり
      // しょっかくの 下の かげと、まくの 下へ 入る ところの くびれ（口の ような 線は 引かない: わらった かおに 見えた）
      stroke(ctx, [[-94, 36], [-87, 39.4], [-80, 40.4], [-73, 39.4]], 'rgba(62,50,42,0.16)', 3);
      ctx.fillStyle = lgrad(ctx, -83, 36, -68, 40, ['rgba(52,40,32,0)', 'rgba(52,40,32,0.4)']);
      ctx.fillRect(-84, 28, 30, 20);
    });
    shape(ctx, feeler, lgrad(ctx, -119, 0, -73, 0, ['#e6dccb', '#d4c9b7', '#c4b8a5', 'rgba(190,177,158,0)']), null);
    // 目は はなさきでは なく、しょっかくの つけねの 外がわの ふくらみに
    oval(ctx, -84.6, 37.3, 2.7, 2.1, '#c2b6a3', null, 0, 0.15);
    stroke(ctx, [[-87.4, 37.4], [-86, 39], [-83.8, 39.4], [-82, 38.4]], 'rgba(62,50,42,0.5)', 0.45);
    disc(ctx, -85, 37.2, 1.05, '#1b1512');
    disc(ctx, -85.3, 36.9, 0.26, 'rgba(255,255,255,0.75)');

    // ---- から ----
    shape(ctx, CW_SHELL, vgrad(ctx, -47, 41, ['#e8d5ba', '#f0e6d8', '#eae9e8', '#eeedea', '#faf6ee', '#fffdf8']), null);
    within(ctx, CW_SHELL, () => {
      // 地の むら: 青みの はいいろと、あたたかい オレンジちゃの 雲
      for (const [x, y, r, rgb, a] of [[-34, 2, 40, '146,162,190', 0.36], [32, 8, 46, '146,162,190', 0.4],
        [-48, -20, 30, '214,142,70', 0.4], [-2, -38, 36, '214,142,70', 0.46], [44, -32, 34, '208,130,60', 0.46], [68, 6, 20, '214,142,70', 0.26]]) glow(ctx, x, y, r, rgb, a);
      // ふかい ところの うすい てん（青みの はいいろ・うす茶）→ 上の こい てん。まわりは 赤ちゃに にじむ
      fillSpots(ctx, blue, 0.95, 'rgba(108,113,142,0.32)');
      fillSpots(ctx, [...tan, ...faint], 1, 'rgba(170,108,62,0.36)');
      const all = [...pale, ...dark];
      const big = all.filter((s) => s.r > 2.7); // 小さい てんの うすい にじみは 見えないので、大きい てんだけ（描く じかんを へらす）
      fillSpots(ctx, big, 1.6, 'rgba(204,126,60,0.18)', true);
      fillSpots(ctx, all, 1.36, 'rgba(188,106,48,0.27)', true);
      fillSpots(ctx, all, 1.12, 'rgba(118,62,32,0.56)', true);
      fillSpots(ctx, faint, 0.7, 'rgba(110,62,36,0.5)');
      fillSpots(ctx, pale, 0.94, '#6b3d22');
      fillSpots(ctx, dark, 0.95, '#3c251a');
      fillSpots(ctx, dark.filter((s) => s.r > 3), 0.74, '#271a15');
      // せなかの すじ（左右の まくの ふちが 出あう ところ）。はばも こさも かえて ゆらし、ところどころ うすれ、りょうはしの 手前で 消す
      // （はばが 同じ こい 帯に すると、ぬった リボンや かごの もち手に 見えた）
      const ln = [];
      for (let i = 0; i <= 38; i++) {
        const q = 0.42 + (i / 38) * 2.34;
        const [x, y] = at(q, cwLine(q));
        ln.push([x, y, 0.46 + 0.2 * Math.sin(q * 9) + 0.12 * Math.sin(q * 21)]);
      }
      for (const [k, rgb, a] of [[5, '206,122,62', 0.2], [2.4, '190,96,44', 0.36], [1, '156,66,28', 0.88]]) {
        const c = (t) => `rgba(${rgb},${a * t})`;
        shape(ctx, [...ln.map(([x, y, w]) => [x, y - w * k]), ...ln.map(([x, y, w]) => [x, y + w * k]).reverse()], lgrad(ctx, ln[0][0], 0, ln[38][0], 0, [c(0), c(0.7), c(1), c(0.62), c(1), c(0.95), c(0.55), c(0.95), c(0)]), null);
      }
      // まるみ: むこうへ まわりこむ ふちは こく、下は 白く ふくらんで から まくの かげへ
      ctx.fillStyle = vgrad(ctx, 14, 41, ['rgba(255,252,244,0)', 'rgba(255,252,244,0.34)', 'rgba(120,96,74,0.26)']);
      ctx.fillRect(-84, 14, 171, 28);
      for (const [w, a] of [[14, 0.08], [5, 0.13]]) shape(ctx, CW_SHELL, null, `rgba(84,52,30,${a})`, w);
      // つや: ぬれた 焼きものの ような 光。まるみに そって まがり、しんから まわりへ とけ、下の てんが すける
      // （ふちの はっきりした 白い 1まいや まどの 形は、はりつけた シールや ガラスの おきものに 見えた）
      const shine = (path, w, list) => {
        const l = path.map(([q, a]) => at(q, a));
        for (const [k, al] of list) shape(ctx, snake(l, w.map((v) => v * k), 9).outline, `rgba(255,255,255,${al})`);
      };
      glow(ctx, -36, -14, 34, '255,255,255', 0.34);
      shine([[0.6, 0.22], [0.7, 0.4], [0.86, 0.52], [1.08, 0.6], [1.36, 0.64]], [1.4, 6, 8.4, 6.2, 1.4], [[1.7, 0.12], [1.35, 0.16], [1, 0.26], [0.72, 0.36], [0.44, 0.44], [0.2, 0.4]]);
      // かたの ひろい てり・うしろの まるみの ほそい てり・下の ゆかの 照りかえし（どれも よわい）
      shine([[1.42, 0.66], [1.8, 0.66], [2.2, 0.56]], [0.4, 8, 0.4], [[1, 0.12]]);
      shine([[2.6, 0.6], [2.72, 0.36], [2.78, 0.06]], [0.8, 4, 0.8], [[1.4, 0.16], [0.7, 0.32]]);
      shine([[1.5, -0.5], [1.95, -0.5], [2.45, -0.42]], [1, 4.4, 1], [[1.5, 0.12], [0.9, 0.2]]);
    });
    // ふちの 線は 光の あたる 上ほど うすい 茶（ぜんぶ こい 線で かこむと まんがに 見えた）
    shape(ctx, CW_SHELL, null, vgrad(ctx, -47, 40, ['#94694a', '#7a563c', '#65472f']), 0.55);
    // うしろの みぞ: あつみの ある くちびるが まるく 出て、内がわが うすく かげる（こい くさびに すると、くちばしに 見えた）
    stroke(ctx, [[80.4, 10], [81.6, 15], [81, 19.4], [77.6, 22.4]], 'rgba(96,66,44,0.16)', 2.6);
    stroke(ctx, [[82, 13.6], [82.2, 17.4], [80.6, 20.4]], 'rgba(84,56,36,0.34)', 0.7);
    stroke(ctx, [[84, 17.4], [84.4, 20.8], [82.6, 24]], 'rgba(255,253,246,0.8)', 1);

    // ---- まく: 下の ふちに のこった うすい ひだ ----
    // 上ほど すけて 下の てんが 見える。下は あしの かげへ とけこむ（こい 1色で 下の ふちを 太い 線に すると、おわんや ふくろに 入って 見えた）
    const band = [...mTop, ...CW_HEM];
    for (const [d, w, a] of [[1.6, 4, 0.07], [0.6, 2, 0.13]]) stroke(ctx, mTop.slice(1, -1).map(([x, y]) => [x + 0.4, y - d]), `rgba(70,46,28,${a})`, w); // から に おちる かげ
    shape(ctx, band, vgrad(ctx, 26, 43, ['rgba(196,184,164,0.2)', 'rgba(186,172,151,0.42)', 'rgba(162,148,129,0.74)', 'rgba(126,112,96,0.95)']), null);
    mottle(band, 96, 1441, -82, 84, 22, 43, 0.62);
    within(ctx, band, () => {
      // うすい ひだの たるみ（ほそい 線を ならべると、ひっかききずに 見えたので、ひろく うすい かげだけ）
      for (const [x, w] of [[-59, 5], [-31, 7], [-13, 4], [20, 6], [51, 5], [68, 4]]) stroke(ctx, [[x, lowY(x) - 10], [x + 1.4, lowY(x) - 5], [x + 4, lowY(x)]], 'rgba(74,58,46,0.1)', w);
      stroke(ctx, CW_HEM.map(([x, y]) => [x, y - 1.6]), 'rgba(250,244,230,0.3)', 1.2);
    });
    // 上の ふちは うすい ひかりだけ（こい 線で ふちどると、はりついた 帯に 見えた）
    stroke(ctx, mTop, 'rgba(96,80,66,0.42)', 0.35);
    stroke(ctx, mTop.map(([x, y]) => [x, y + 0.7]), 'rgba(252,246,232,0.55)', 0.8);
    stroke(ctx, CW_HEM.slice(1, -1), 'rgba(64,55,47,0.34)', 0.45);
    // すいかん: まくの 前の はしが もちあがって まるまった みじかい くだ。から の まえの みぞに そい、前へ ゆるく まがる
    // （まっすぐな くだを ふとい 線で ふちどると 切った パイプに、口を ひろげると ラッパや イソギンチャクに 見えた）
    const si = snake([[-50, 35.4], [-62, 34], [-73, 31], [-81, 26.4], [-86.8, 20.8], [-90.8, 15]], [3, 8, 10, 9.2, 8, 8], 26);
    const siBody = si.outline;
    shape(ctx, siBody, lgrad(ctx, -92, 12, -54, 35, ['#cfc4b1', '#bdb09c', '#aa9c88', 'rgba(168,155,135,0.75)', 'rgba(168,155,135,0)']), null);
    mottle(siBody, 34, 1471, -97, -60, 8, 36, 0.5);
    // 下がわの かげと 上の ひかりで まるい くだに。まるめた ひだの 合わせめが 口から つけねへ ほそく 消える
    stroke(ctx, si.up.slice(6, 24).map(([x, y]) => [x + 1.6, y - 1.2]), 'rgba(70,56,46,0.2)', 2.8);
    stroke(ctx, si.down.slice(8, 24).map(([x, y]) => [x - 1.3, y + 1]), 'rgba(252,246,232,0.42)', 1.3);
    shape(ctx, snake([[-89.8, 17.4], [-86, 22.4], [-80, 27.2], [-71, 31.2]], [0.9, 0.7, 0.5, 0.1], 12).outline, 'rgba(70,56,46,0.42)', null);
    stroke(ctx, si.up.slice(7), softE, 0.45);
    stroke(ctx, si.down.slice(12), softE, 0.45);
    stroke(ctx, si.down.slice(6, 13), 'rgba(84,72,62,0.4)', 0.4);
    // 口: うすい ふちが 手前で かさなって まるまる。ふちに ごく みじかい ふさ。中は やわらかく くらい（くらい あなを ぐるりと ふちどると、切った パイプに 見えた）
    const lipFar = [[-94.6, 17], [-95, 15], [-93.3, 12.8], [-90.8, 11.3], [-88.4, 11.1], [-87.3, 12.5]];
    const lipNear = [[-87.3, 12.5], [-88, 14], [-89.6, 14.9], [-90.9, 15.3], [-91.9, 16.7], [-93.4, 17.6], [-94.6, 17]];
    const fringe = [[-94.8, 15.6, -0.6, -0.1], [-94.5, 14, -0.4, -0.4], [-93.5, 13, -0.6, -0.8], [-92.3, 12.1, -0.2, -0.5], [-90.9, 11.4, -0.2, -0.9], [-89.5, 11.1, 0.1, -0.5], [-88.2, 11.3, 0.3, -0.7]];
    for (const [x, y, dx, dy] of fringe) shape(ctx, snake([[x - dx, y - dy], [x + dx * 0.5, y + dy * 0.5], [x + dx, y + dy]], [2.2, 1.6, 0.9], 6).outline, '#cfc4b1', 'rgba(84,72,62,0.35)', 0.25);
    shape(ctx, [...lipFar, ...lipNear.slice(1, -1)], lgrad(ctx, -93, 12.6, -89, 17.4, ['#b3a591', '#8f8071', '#6c5d51']), null);
    stroke(ctx, lipFar.map(([x, y]) => [x + 0.3, y + 0.4]), 'rgba(236,226,208,0.8)', 0.8);
    stroke(ctx, lipNear, '#dfd5c3', 0.6);
    stroke(ctx, lipNear.map(([x, y]) => [x + 0.7, y + 1.1]), 'rgba(84,72,62,0.22)', 0.9);
    // とっき: みじかく やわらかい にくの ゆび。まくの 面の あちこちから 生え、つけねは まくの 色の まま ふくらみ、先へ ほそく なり、先だけ 白っぽい。
    // 長さも むきも ばらばら、ときどき えだわかれ（おなじ 太さで ふちどると、ミミズや とげや 歯に 見えた）
    const rnd = seeded(1487);
    const topY = yTable(mTop, -77, 80);
    const pins = [];
    for (const [x0, d] of [[-58, 0], [-54, 3], [-46, 0], [-41, 1], [-38, 6], [-29, 0], [-18, 0], [-14.6, 3], [-5, 0], [6, 1], [14, 0], [17, 4], [27, 0], [32, 1], [35.4, 6], [42, 0], [53, 0], [56, 3], [66, 0], [72, 0]]) {
      const x = x0 + (rnd() - 0.5) * 2;
      const y = topY(x) + 1.2 + d;
      const l = 2.6 + rnd() * rnd() * 6.2;
      const dx = l * ((rnd() - 0.5) * 0.9 + x / 120);
      const c = (rnd() - 0.5) * 1.8; // しなり
      const wd = 0.85 + rnd() * 0.4;
      const mid = [x + dx * 0.45 + c, y - l * 0.5];
      pins.push([x, y, x + dx, y - l, snake([[x, y + 0.9], [x + dx * 0.2 + c * 0.6, y - l * 0.25], mid, [x + dx + c * 0.4, y - l]], [2.3 * wd, 1.3 * wd, 0.95 * wd, 0.45], 9).outline]);
      if (l > 5) pins.push([x, y, x + dx, y - l, snake([mid, [mid[0] + (c > 0 ? 1 : -1) * 1.1, mid[1] - l * 0.16], [mid[0] + (c > 0 ? 1 : -1) * 1.7, mid[1] - l * 0.34]], [0.8, 0.7, 0.4], 5).outline]);
    }
    for (const [x, y, x1, y1, o] of pins) {
      shape(ctx, o, lgrad(ctx, x, y + 0.8, x1, y1, ['rgba(172,158,137,0)', 'rgba(180,166,145,0.9)', '#ddd1bd', '#fffdf6']), null);
    }
    // かげがわだけ ほそく（ぐるりと ふちどると、つのや つめに 見えた）
    lines(ctx, pins.map(([, , , , o]) => o.slice(4, 8)), 'rgba(84,68,56,0.42)', 0.3);
  },
};

// 2まいめ: うらがわ。から を ねかせて 口を 見せる（はば ÷ ながさ = 57 : 85）。口は から の はしから はしまで つづく ほそい みぞで、うしろの はしで すこし まがる。
// から を 3ぶんの1 くらい ころがして、てんの ある まるい せなかを 左に 半分 ちかく 見せる
// （うらの 白い 面を まっすぐ 見せて まんなかに 口を 置くと、歯の ならんだ 口・コーヒーまめ・ラグビーボールに 見え、せなかの 絵と 同じ かいだと わからなかった）。
// 口は よこ向きに すると わらった 口に 見えるので、たてに 近く かたむける
const CW_BASE = [
  [-68.6, 9.4], [-70, 6.4], [-72.2, 3.6], [-72, -1], [-69.4, -7], [-64, -17], [-55, -30], [-41, -43], [-22, -52.4], [2, -56.6], [26, -55], [47, -46.4], [62, -32], [70, -15.4], [74, -3.4], [75, 2], [73.6, 6], [71.6, 9.6], [72, 13], [72, 16.4], [69.6, 20.6], [64, 25.4], [52, 32.6], [32, 38.4], [8, 40], [-16, 37.6], [-38, 32], [-56, 24.4], [-65, 19], [-69.4, 15.4], [-69.4, 12.4],
];
const cwSlit = (t) => { // t = 0（まえ）〜 1（うしろ）→ みぞの まんなかと 半分の はば（まえの ほうが すこし ひろい）
  const x = -69 + t * 141;
  return [x, 13.4 + 6.4 * Math.sin(t * PI * 0.94) + (t > 0.84 ? -((t - 0.84) ** 2) * 190 : 0), 3.9 - 1.5 * t + (t < 0.1 ? (0.1 - t) * 14 : 0) + (t > 0.94 ? (t - 0.94) * 14 : 0)];
};

function cowrieBase(ctx) {
  const A = (-66 * PI) / 180;
  const M = (pts) => spin(pts, A);
  const outline = M(CW_BASE);
  shape(ctx, outline, rgrad(ctx, 6, -6, 90, ['#ffffff', '#fbf8f1', '#f1e9dc', '#d6c5ad']), '#5a4634', 0.8);
  within(ctx, outline, () => {
    const rnd = seeded(1453);
    const D = dense(CW_BASE, 90);
    const topY = D.filter(([x, y]) => y < 0 && x > -71.6);
    const topAt = yTable(topY, -70, 73);
    // 右の ふち: せなかから まわりこんだ てんが すこしだけ
    const rimS = [];
    D.forEach(([x, y], i) => {
      if (y < 12 || Math.abs(x) > 56 || rnd() < 0.34) return;
      const k = 0.985 - rnd() * 0.07;
      const n = D[(i + 1) % D.length];
      const [px, py] = M([[x * k, y * k]])[0];
      rimS.push([px, py, 1.5 + rnd() * 2, 1, 0.6, Math.atan2(n[1] - y, n[0] - x) + A, rnd()]);
    });
    starSpots(ctx, rimS, []);
    // ---- せなかから わきばらへ まわりこむ まるい 面（1まいめと 同じ 地の 色・てん・つや）----
    const E = (x) => -9 + 5 * (x / 66) ** 2 - 3.4 * Math.sin((x + 20) * 0.05); // 白い うらとの さかい（ゆるく なみうつ）
    const flank = [];
    for (let i = 0; i <= 30; i++) flank.push([-69 + i * 4.7, topAt(-69 + i * 4.7) - 3]);
    const inner = [];
    for (let i = 0; i <= 30; i++) inner.push([-69 + i * 4.7, Math.max(topAt(-69 + i * 4.7) + 1, E(-69 + i * 4.7))]);
    const side = M([...flank, ...[...inner].reverse()]);
    const [f0, f1] = M([[0, -57], [0, -8]]);
    shape(ctx, side, lgrad(ctx, f0[0], f0[1], f1[0], f1[1], ['#cda273', '#dcc3a0', '#dfdad4', '#e6e4e2', '#fbf8f1']), null);
    within(ctx, side, () => {
      for (const [x, y, r, rgb, a] of [[-34, -34, 24, '150,164,190', 0.42], [26, -30, 28, '150,164,190', 0.42], [-4, -48, 26, '206,140,72', 0.42], [52, -34, 20, '206,140,72', 0.34]]) glow(ctx, ...M([[x, y]])[0], r, rgb, a);
      const put = ({ u, v, r, k, w }) => {
        const x = -62 + u * 126;
        const t = topAt(x);
        const y = t + (E(x) - t) * v;
        const slope = Math.atan2(topAt(Math.min(72, x + 3)) - topAt(x - 3), 6) * (1 - v);
        // まるみ: りんかくに ちかい ほど つぶれる。うらの 白い 面に ちかい ほど 小さい
        return [...M([[x, y]])[0], r * (1 - 0.36 * v * v), 0.95 + w * 0.2, 0.42 + 0.56 * Math.sin(Math.min(1, v * 1.3 + 0.08) * PI * 0.5), A + slope, k];
      };
      const far = (gap, tries, rOf, sd) => { // 間かくは この 面の 長さと はばで はかる
        const q = seeded(sd);
        const out = [];
        for (let i = 0; i < tries; i++) {
          const c = { u: q(), v: q() * 0.97, r: rOf(q()), k: q(), w: q() };
          if (!out.some((o) => Math.hypot((o.u - c.u) * 126, (o.v - c.v) * 44) < (o.r + c.r) * gap)) out.push(c);
        }
        return out.map(put);
      };
      starSpots(ctx, far(1.1, 330, (k) => 2 + k * k * 3.8, 1459), far(1.08, 110, (k) => 2.6 + k * 2.6, 1463));
      // せなかの つや
      shape(ctx, M([[-38, -34], [-26, -41], [-10, -45.6], [6, -46], [18, -43.6], [6, -42], [-10, -40.6], [-24, -35.4], [-35, -29]]), 'rgba(255,255,255,0.82)', null);
      shape(ctx, M([[27, -42], [34, -39.4], [39, -35.4], [33, -36.6], [27.6, -39]]), 'rgba(255,255,255,0.6)', null);
    });
    // さかいは はっきりした 線に せず、白く あつい うわぐすりが てんの はしに かぶさる ように ぼかす
    for (const [w, a] of [[9, 0.2], [6, 0.3], [3, 0.4]]) stroke(ctx, M(inner.slice(2, -2).map(([x, y]) => [x, y + 3])), `rgba(255,253,247,${a})`, w);
    for (const k of [16, 10, 5]) shape(ctx, outline, null, 'rgba(110,80,50,0.08)', k);
    // みぞの りょうがわの くぼみ（ふくらんだ 白い 面が みぞへ 下がる）
    const mid = [];
    for (let i = 0; i <= 20; i++) { const [x, y] = cwSlit(i / 20); mid.push([x, y]); }
    for (const [w, a] of [[30, 0.035], [23, 0.045], [16, 0.055]]) stroke(ctx, M(mid), `rgba(140,108,76,${a})`, w);
    // みぞ: 口びるの ふちが こまかく なみうつ 1つの 形（は は 口びると つながった 白い うね。1本ずつ べつの 白い 棒で 描くと、
    // 入れ歯や ファスナーに 見えた）。うねの あいだの ほそい みぞは うすちゃいろで、外へ のびて きえる
    const lip = (sd) => {
      const N = sd > 0 ? 25 : 22;
      const edge = [];
      const grooves = [];
      const ts = Array.from({ length: N }, (_, i) => 0.05 + ((i + (rnd() - 0.5) * 0.34) / (N - 1)) * 0.9);
      ts.forEach((t, i) => {
        const [x, y, h] = cwSlit(t);
        const reach = 0.3 + rnd() * 0.16; // は の 先が みぞの まんなかへ どこまで 出るか
        const tw = 1.5 + rnd() * 0.3; // は の 先は まるく たいら（1点に すると いなずまや のこぎりに 見えた）
        edge.push([x - tw, y + sd * h * (reach + 0.12)], [x + tw, y + sd * h * (reach + 0.12)]);
        if (i === N - 1) return;
        const [gx, gy, gh] = cwSlit((t + ts[i + 1]) / 2);
        edge.push([gx, gy + sd * gh * (1 + rnd() * 0.16)]);
        const l = (sd > 0 ? 7.4 : 4.8) * (0.62 + 0.5 * Math.sin(t * PI)) + rnd() * 1.8;
        const fan = (t - 0.5) * 4.6 + (rnd() - 0.5) * 0.9;
        grooves.push([[gx, gy + sd * gh], [gx + fan * 0.4, gy + sd * (gh + l * 0.5)], [gx + fan, gy + sd * (gh + l)], 0.62 + rnd() * 0.3]);
      });
      return { edge, grooves };
    };
    const [L, R] = [lip(-1), lip(1)];
    for (const { grooves } of [L, R]) {
      for (const [a, b, c, w] of grooves) {
        shape(ctx, M([[a[0] - w, a[1]], [b[0] - w * 0.55, b[1]], [c[0], c[1], 1], [b[0] + w * 0.55, b[1]], [a[0] + w, a[1]]]), 'rgba(176,136,98,0.5)', null);
      }
    }
    const e0 = cwSlit(0);
    const e1 = cwSlit(1);
    shape(ctx, M([[e0[0] - 4, e0[1], 1], [e0[0], e0[1] - e0[2]], ...L.edge, [e1[0], e1[1] - e1[2]], [e1[0] + 4, e1[1], 1], [e1[0], e1[1] + e1[2]], ...[...R.edge].reverse(), [e0[0], e0[1] + e0[2]]]), '#3a261b', 'rgba(150,112,78,0.7)', 0.6);
    // うらの 白い 面の つや（右の 口びるの ふくらみ）
    shape(ctx, M([[8, 34.4], [24, 33.4], [38, 29.6], [44, 26], [36, 27.4], [22, 30.6], [8, 32]]), 'rgba(255,255,255,0.95)', null);
  });
  shape(ctx, outline, null, '#5a4634', 0.8);
}

// ---------- アコヤガイ ----------

// 1まいめ: ひらいた ところ。から 1まいの 形（x = よこ、d = ちょうつがいからの きょり）。はば 107・高さ 97（資料: 高さ 7.5・長さ 7センチで ほぼ 同じ）。
// 左が うしろ。まっすぐな ちょうつがいは はばの 0.9ばいで、はしの みみは 小さく みじかい（とがらせると とげに 見えた）。いちばん ひろいのは ちょうつがいの すこし 下
// （みみの 下を 深く くぼませると、2まい ならんだ とき まんなかが くびれて ピーナッツ・砂時計の かげに なった）。
// 角の まるい 四角で、うしろの 下の 角は まるく ながす（角ばらせると、ななめから 見た とき 左の はしが とがって ムールガイや たての 形に 見えた）
const PO_VALVE = [
  [-48.6, 0, 1], [-49.6, 3], [-48.4, 7.6], [-50.4, 15], [-53.2, 27], [-54.2, 41], [-53.4, 56], [-50, 70.6], [-42.6, 83.2], [-30.6, 92], [-13, 96.4], [6, 97], [24, 95.4], [38.6, 88.8], [48, 77], [52.4, 62], [53.6, 47], [53, 32], [50.8, 20], [47.8, 12], [47.8, 7.4], [51.8, 4.6], [52.6, 0, 1],
];
const PO_MID = [-1, 46];
const PO_EVEN = dense(PO_VALVE, 72); // なんども 使うので 1かいだけ 計算して おく
// ふちからの 入りぐあい（0 = まんなか、1 = ふち）と、皿の ふかさ
const poR = (x, d) => Math.min(1, ((Math.abs(x + 1) / 52) ** 2.6 + (Math.abs(d - 47) / 50) ** 2.6) ** (1 / 2.6));
// 2まいの から を ほんとうに 104度 ひらいて、左ななめ 上から 見た 計算に する。
// （まっすぐ 前から 見ると 2まいが たてに 積み重なって ピーナッツ・びん・けしょうの コンパクトの かげに なり、
//   すこしだけ ふっても（27度）いすや ふたの ある いれものの かげに 見えた。42度 ふると 左に 口が Vの 字に あき、右に ちょうつがいの
//   角（みみ）が 出て、かげ だけで「ひらいた 二まいがい」に 見える。47度より ふると 上の から が ほそく なり、四角い 形が わからなく なった）
// z = から の 面から 内がわへの 高さ
const poCam = (open, side) => {
  const [a, yaw, el, roll] = [open, 42, 44, -1].map((v) => (v * PI) / 180);
  const [ca, sa, cy, sy, ce, se, cr, sr] = [Math.cos(a), Math.sin(a), Math.cos(yaw), Math.sin(yaw), Math.cos(el), Math.sin(el), Math.cos(roll), Math.sin(roll)];
  return (x, d, z = 0) => {
    const v = d * ca - z * side * sa;
    const h = d * sa + z * side * ca;
    const w = x * sy + v * cy;
    const k = 250 / (250 - w * ce - h * se); // 手前ほど すこし 大きい
    const [X, Y] = [(x * cy - v * sy) * k, (w * se - h * ce) * k];
    return [X * cr - Y * sr, X * sr + Y * cr];
  };
};
const poLow = poCam(0, 1);
const poUp = poCam(104, -1);
const poDip = (x, d, deep) => -deep * (1 - poR(x, d) ** 2.4);
// ふちから 内がわへ w だけ 入った 形（ちょうつがいの がわは 少しだけ。しんじゅそうを ちょうつがいの 近くまで とどかせる）
const poIn = (pts, w) => pts.map(([x, d]) => {
  const t = Math.min(1, Math.max(0, d / 34));
  const l = Math.hypot(x - PO_MID[0], d - PO_MID[1]) || 1;
  const s = t * t * (3 - 2 * t);
  const m = typeof w === 'function' ? w(x, d) : w;
  // よこは ちょうつがいの きわでも 半分は のこす（みみが 白いままだと 紙の 角に、ふちが 急に ほそくなると しんじゅそうが くびれて 見えた）
  return [x - ((x - PO_MID[0]) / l) * m * (0.55 + 0.45 * s), d - ((d - PO_MID[1]) / l) * m * (0.14 + 0.86 * s)];
});
// うすい かわが かさなった ふち: ゆるい うねりに、ところどころ 小さな 欠けと めくれ（そろった ぎざぎざに すると クッキー・歯車に 見えた）
// 1かい 計算した ふちは おぼえて おく（描く たびに やり直すと 時間を くう）
const poRims = new Map();
const poRim = (seed, amp, n = 100) => {
  const key = `${seed}/${amp}/${n}`;
  if (poRims.has(key)) return poRims.get(key);
  const rnd = seeded(seed);
  let left = 5;
  let v = 0;
  let step = 0;
  const line = dense(PO_VALVE, n).map(([x, d, c], i) => {
    if (left-- <= 0) { left = 3 + Math.floor(rnd() * rnd() * 15); v = rnd() * 1.3; step = -(0.03 + rnd() * 0.08); }
    v += step;
    const l = Math.hypot(x - PO_MID[0], d - PO_MID[1]) || 1;
    const m = amp * Math.min(1, Math.max(0, (d - 10) / 26)) * (v + 0.5 * Math.sin(i * 0.2 + seed) + (rnd() - 0.5) * 0.4);
    const q = [x + ((x - PO_MID[0]) / l) * m, d + ((d - PO_MID[1]) / l) * m];
    return c ? [...q, 1] : q;
  });
  poRims.set(key, line);
  return line;
};

// 外がわの かわの 重なりは みみの ところで 1まいに そろえる（ずれたままだと、みみの 下に ほそい とげが ならんだ）
const poTaper = (d) => Math.min(1, Math.max(0, (d - 5) / 26));
// ふちの うすい すじ: [PO_EVEN の 何番めから, はんぶんの はば, 内がわへ のびる 長さ]
const poRays = [[9.6, 1.6, 1], [12.3, 0.7, 0.6], [14.6, 2.6, 0.9], [19.7, 1, 0.8], [21.3, 0.6, 0.5], [24.4, 3.4, 1], [29.6, 1.2, 0.9], [34.4, 2.8, 0.8], [36.6, 0.7, 0.6], [41.2, 1.3, 0.8], [45.6, 3, 1], [50.2, 1.6, 0.7], [52, 0.6, 0.6], [57, 2, 1], [61, 0.9, 0.8]];
// 貝柱の 切り口。上の から の あとも 同じ 点で 描く（1つの 貝柱が 2まいを つないで いたので、ちょうつがいを はさんで 同じ ところに ある）
const PO_MUSCLE = [[-13, 27.4], [-5.4, 28.6], [-0.6, 34.6], [-0.4, 42], [-4.6, 48.4], [-12, 50.8], [-19.4, 48.8], [-23.8, 42.6], [-23.4, 35], [-19.4, 29.4]];

const pearlOyster = {
  group: 'bivalve', level: 2, similar: ['shell', 'hardclam', 'mussel'],
  box: [-101, -108, 69, 92],
  draw(ctx) {
    const edge = 'rgba(34,22,16,0.8)';
    const flat = (pts, F, z = 0) => pts.map(([x, d, c]) => (c ? [...F(x, d, z), 1] : F(x, d, z)));
    const dish = (pts, F, deep, up = 0) => pts.map(([x, d]) => F(x, d, poDip(x, d, deep) + up));
    const drop = (pts, k) => pts.map(([x, y]) => [x + k * 0.55, y + k]);
    // ぬれた つや・うすい 色の おび: 両はしが ほそく 消える 帯（線で 引くと はしが 切れて テープに 見えた）
    const gleam = (pts, w, c) => shape(ctx, snake(pts, [0.05, w * 0.7, w, w * 0.7, 0.05], 10).outline, c, null);

    // ---- 台に おちる ほそい かげ（下の から の 重さ。はみ出すと かげの 形が くずれるので ごく ほそく）----
    shape(ctx, PO_EVEN.map(([x, d]) => { const q = poLow(x, d); return [q[0] + 1.1 * poTaper(d), q[1] + 3.8 * poTaper(d) + 1]; }), 'rgba(60,50,64,0.13)', null);

    // ちょうつがいに そった かげ。グラデーションの むきを 画面の ちょうつがいに 直角に する（ずれると かげの はしが 線に なって 見えた）
    const [ha, hb] = [poLow(-47, 0), poLow(50, 0)];
    const hl = Math.hypot(hb[0] - ha[0], hb[1] - ha[1]);
    const fold = (pts, h, rgb, a) => {
      const [nx, ny] = [(-(hb[1] - ha[1]) / hl) * h, ((hb[0] - ha[0]) / hl) * h];
      shape(ctx, pts, lgrad(ctx, ...ha, ha[0] + nx, ha[1] + ny, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.42})`, `rgba(${rgb},${a * 0.12})`, `rgba(${rgb},0)`]), null);
    };

    // ---- から 1まいの 内がわ（黒っぽい こげちゃの ふち → しんじゅそう）----
    const half = (F, deep, seed, base, tones, bands, light) => {
      const rim = flat(poRim(seed, 1.8), F);
      // ふちの うすい あつみ: 下に うすい かわが 1〜2まい のぞく（下の から は 手前の ふちが 見えるので 2まい）
      const leaf = (n, z, c) => shape(ctx, poRim(seed + n, 1.9).map(([x, d, k]) => { const q = F(x, d, -z * poTaper(d)); return k ? [...q, 1] : q; }), c, edge, 0.35);
      if (F === poLow) leaf(31, 3.3, '#5f4838');
      leaf(F === poLow ? 15 : 9, 1.8, '#6e5644');
      shape(ctx, rim, '#503c2f', edge, 0.35);
      within(ctx, rim, () => {
        // ふちは ぜんたいが つやの ある 黒っぽい こげちゃ。いちばん 外だけ うすい かわの 先が すこし 明るい
        // （明るい ちゃいろの 帯を ひろく とると、木の 皮・木の はこの ふちに 見えた）
        shape(ctx, flat(poIn(poRim(seed + 21, 1.7, 66), 1.3), F), '#432f24', null);
        shape(ctx, flat(poIn(poRim(seed + 5, 1.2, 66), 3), F), '#2f2019', null);
        // うすい ほうしゃの すじ: 殻の いただきから ふちへ。長さの ちがう 3まいを かさねて、内がわの はしを ぼかす
        // （1まいの さんかくだと、くさびや テープを はった ように 見えた）
        for (const [k, q, a] of [[2.4, 1, 0.045], [1.7, 0.75, 0.06], [0.9, 0.5, 0.08]]) {
          ctx.beginPath();
          for (const [i, w, l] of poRays) {
            const f = Math.floor(i);
            const [p, n] = [PO_EVEN[f], PO_EVEN[f + 1]];
            const m = [p[0] + (n[0] - p[0]) * (i - f), p[1] + (n[1] - p[1]) * (i - f)];
            const e = Math.hypot(n[0] - p[0], n[1] - p[1]);
            const [tx, ty] = [((n[0] - p[0]) / e) * w * k, ((n[1] - p[1]) / e) * w * k];
            const [[ax, ay]] = poIn([m], 11 * l * q);
            const [[bx, by]] = poIn([m], -3);
            trace(ctx, [[...F(ax - tx * 0.3, ay - ty * 0.3), 1], [...F(bx - tx, by - ty), 1], [...F(bx + tx, by + ty), 1], [...F(ax + tx * 0.3, ay + ty * 0.3), 1]]);
          }
          ctx.fillStyle = `rgba(206,164,116,${a})`;
          ctx.fill();
        }
        // かさなった かわの 先（みじかく とぎれた 線。ぐるりと つなぐと 木目に 見えた）
        const flakes = [[9, 12, 1.8], [18, 21, 1.5], [24, 28, 1.3], [32, 35, 2], [38, 42, 1.4], [45, 47, 2.2], [51, 54, 1.6], [57, 60, 1.8]].map(([i, j, w]) => flat(poIn(PO_EVEN.slice(i, j), (x, d) => w + 0.7 * Math.sin(x * 0.4 + d * 0.3 + seed)), F));
        lines(ctx, flakes.map((l) => drop(l, 0.5)), 'rgba(14,8,5,0.34)', 0.5);
        lines(ctx, flakes, 'rgba(206,164,120,0.26)', 0.3);
        // こげちゃ → しんじゅそう: 青みの ある はいいろを とおって やわらかく とけこませる（ちゃいろの まま うすめると、火の あかりや 毛皮の ふちに 見えた）
        const wavy = (w) => (x, d) => w + (d > 24 ? 0.6 * Math.sin(x * 0.11 + d * 0.05 + seed) + 0.4 * Math.sin(x * 0.27 - d * 0.13) : 0);
        const melt = [[6, 'rgba(70,56,54,0.5)'], [7, 'rgba(100,88,92,0.5)'], [7.9, 'rgba(134,125,134,0.55)'], [8.8, 'rgba(170,165,176,0.6)'], [9.6, 'rgba(204,203,212,0.65)']];
        for (const [w, c] of melt) shape(ctx, dish(poIn(PO_EVEN, wavy(w)), F, deep), c, null);
        const nac = dish(poIn(PO_EVEN, wavy(10.4)), F, deep);
        const [x0, y0, x1, y1] = bbox(nac);
        shape(ctx, nac, lgrad(ctx, x0, y0, x1, y1, base), null);
        within(ctx, nac, () => {
          for (const [x, d, r, rgb, a] of tones) glow(ctx, ...F(x, d, poDip(x, d, deep)), r, rgb, a);
          // にじ色は、育った むきに そう ほそい 帯の きれはしを ずらして 流す（まるい しみだけだと パステルの ゆめの 絵に、輪に つなげると CD に 見えた）
          for (const [i, j, w, rgb, a] of bands) {
            const l = dish(poIn(PO_EVEN.slice(i, j), (x, d) => w + 1.6 * Math.sin(x * 0.07 + d * 0.06 + w)), F, deep);
            for (const k of [8, 5.4, 2.8]) gleam(l, k, `rgba(${rgb},${a * 0.16})`);
          }
          // 皿の かげり（平らだと かがみに 見えた）
          shape(ctx, nac.map(([x, y]) => [x + 1.4, y + 1.6]), null, 'rgba(84,82,112,0.09)', 8);
          light(nac);
        });
        // ふちの ぬれた つや
        for (const [i, j, w, al] of light.wet) gleam(flat(poIn(PO_EVEN.slice(i, j), 4.4), F), w, `rgba(255,236,216,${al})`);
      });
    };

    // ---- 上の から（からっぽ）----
    const upLight = () => {
      // 貝柱の あと（うっすら くもった 形。りんかくを 引くと まるい まどに 見えた）
      for (const k of [1.06, 1, 0.94]) shape(ctx, dish(PO_MUSCLE.map(([x, d]) => [-12 + (x + 12) * k, 39 + (d - 39) * k]), poUp, 9), 'rgba(116,122,158,0.045)', null);
      gleam(dish([[-23, 46], [-17, 51.4], [-9, 51.6], [-2, 46]], poUp, 9), 0.5, 'rgba(255,255,255,0.75)');
      // しんじゅそうの てり: 光の つぶを 曲がった 線に そって つなげて、ふちの はっきりしない 光の おびに する
      // （ふちの ある 白い 形を 置くと、ガラスや かがみの てかりに 見えた）
      for (const [x, d, r, a] of [[33, 32, 15, 0.45], [35, 50, 16, 0.55], [28, 68, 15, 0.45]]) glow(ctx, ...poUp(x, d, poDip(x, d, 9)), r, '255,255,255', a);
      gleam(dish([[39.4, 28], [41, 44], [38, 60], [30, 72]], poUp, 9), 0.7, 'rgba(255,255,255,0.8)');
      gleam(dish([[-41, 30], [-41.4, 46], [-37, 62]], poUp, 9), 0.6, 'rgba(255,255,255,0.7)');
      // ちょうつがいの おくの かげ
      fold(flat([[-54, -1, 1], [-54, 60, 1], [54, 60, 1], [54, -1, 1]], poUp), -30, '70,64,90', 0.42);
    };
    upLight.wet = [[14, 27, 1.5, 0.2], [16, 24, 0.6, 0.4], [36, 46, 1.2, 0.14]];
    half(poUp, 9, 1503, ['#dfe5ea', '#f6f7f8', '#e9ecf0', '#d3d9e2'], [
      [-34, 30, 30, '244,172,204', 0.52], [6, 22, 26, '166,222,208', 0.5], [34, 24, 28, '178,196,240', 0.5],
      [-34, 64, 26, '170,216,224', 0.4], [-8, 84, 26, '244,180,208', 0.44], [28, 82, 26, '166,224,194', 0.5], [2, 60, 26, '255,255,255', 0.7],
    ], [
      [14, 27, 18, '240,150,190', 0.5], [17, 33, 24, '140,214,190', 0.5], [27, 41, 17, '150,176,240', 0.45], [31, 44, 23, '242,160,196', 0.42], [42, 53, 16, '136,212,196', 0.42],
    ], upLight);

    // ---- 下の から ----
    const lowLight = () => {};
    lowLight.wet = [[14, 27, 1.5, 0.18], [29, 44, 1.7, 0.2], [32, 41, 0.7, 0.4], [48, 55, 1, 0.16]];
    half(poLow, 12, 1511, ['#cfd5de', '#e4e8ec', '#f4f5f6', '#e9ebf0'], [
      [-44, 36, 22, '172,214,230', 0.6], [-36, 74, 22, '246,176,206', 0.6], [0, 88, 22, '170,226,200', 0.6],
      [32, 78, 22, '176,196,244', 0.6], [46, 46, 22, '246,176,206', 0.55],
    ], [[14, 24, 12.6, '140,200,224', 0.5], [22, 32, 12.4, '240,150,190', 0.5], [30, 42, 12.6, '130,212,184', 0.5], [40, 50, 12.4, '150,172,240', 0.5], [48, 58, 12.6, '242,156,194', 0.5]], lowLight);

    // ---- み: うすい まくが しんじゅそうの 上に ひろがり、まんなかへ いくほど あつい。その 上に えら → 内ぞう → 貝柱 ----
    const D = (x, d, up) => poLow(x, d, poDip(x, d, 12) + up);
    const body = dense([[-35, 5], [-40, 11], [-42.6, 23], [-43.4, 38], [-41.8, 53], [-36.4, 66], [-27, 75.6], [-14, 81.2], [1, 82.6], [15, 80.8], [27, 75], [36, 65.6], [41.2, 53], [42.6, 39], [42, 25], [39, 12], [33.6, 5], [10, 3.6], [-14, 3.6]], 150);
    // ふちの ひだ: はばも ふくらみも ふぞろい（そろえると パイの 皮や びんの ふたに 見えた）
    const ph = (i) => i * 0.4 + 2.3 * Math.sin(i * 0.13) + 1.2 * Math.sin(i * 0.31 + 1);
    const wave = (i) => (Math.abs(Math.sin(ph(i))) ** 0.7) * (1.3 + 0.7 * Math.sin(i * 0.23 + 2)) - 0.9 + 0.9 * Math.sin(i * 0.17 + 2);
    const ruff = (w, up, amp) => body.map(([x, d], i) => {
      const l = Math.hypot(x, d - 40) || 1;
      const k = Math.min(1, Math.max(0, (d - 5) / 14));
      const v = (w + wave(i) * amp) * k;
      return D(x + (x / l) * v, d + ((d - 40) / l) * v, up);
    });
    const frill = ruff(0.4, 0.8, 1);
    shape(ctx, drop(frill, 1.3), 'rgba(52,46,72,0.2)', null);
    // まくは ふちほど うすく すけて、下の しんじゅそうの 色が うつる（ふちまで 同じ クリーム色に すると、皿に のせた クッキー・めだまやきに 見えた）
    shape(ctx, frill, 'rgba(146,122,104,0.8)', 'rgba(74,54,42,0.7)', 0.35);
    const root = ruff(-9, 1.6, 0.1);
    const mix = (i, k) => [frill[i][0] + (root[i][0] - frill[i][0]) * k, frill[i][1] + (root[i][1] - frill[i][1]) * k];
    // ふちの くろちゃの すじ: 長さも あいだも ばらばらに、内がわへ 消える（同じ 長さを ならべると ぬいめ・こげた ふさに 見えた）
    const rnd = seeded(1571);
    const streaks = [];
    for (let i = 2; i < body.length - 2; i += 1 + Math.floor(rnd() * 2.4)) if (body[i][1] > 9) streaks.push([i, 0.14 + 0.5 * rnd() * rnd() + 0.16 * Math.abs(Math.sin(i * 0.21)), 0.25 + rnd() * 0.5]);
    for (const [k, a] of [[1, 0.2], [0.55, 0.34]]) {
      ctx.beginPath();
      for (const [i, l, w] of streaks) {
        const [p, q, n] = [mix(i, 0), mix(i, l * k), frill[i + 1]];
        const [tx, ty] = [(n[0] - p[0]) * w, (n[1] - p[1]) * w];
        trace(ctx, [[p[0] - tx, p[1] - ty, 1], [p[0] + tx, p[1] + ty, 1], [...q, 1]]);
      }
      ctx.fillStyle = `rgba(66,46,36,${a})`;
      ctx.fill();
    }
    // クリーム色の みへ、5だんで とけこませる
    [[-2.4, 0.55, 0.3], [-4, 0.42, 0.36], [-5.8, 0.3, 0.42], [-7.8, 0.2, 0.5], [-10, 0.1, 0.6]].forEach(([w, amp, a]) => shape(ctx, ruff(w, 1.6, amp).filter((_, i) => i % 2 === 0), `rgba(243,232,214,${a})`, null));
    // ひだの 谷から 内がわへ のびる しわ
    const dips = [];
    for (let i = 3; i < body.length - 3; i++) if (body[i][1] > 10 && Math.floor(ph(i) / PI) !== Math.floor(ph(i - 1) / PI)) dips.push([i, 0.5 + 0.6 * rnd()]);
    for (const [w, a] of [[1.7, 0.1], [0.8, 0.14]]) {
      ctx.beginPath();
      for (const [i, l] of dips) {
        const [p, q, m, n] = [mix(i, -0.02), mix(i + (i % 2 ? 1 : -1), l * 1.3), mix(i, l * 0.6), frill[i + 1]];
        const e = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1;
        const [tx, ty] = [((n[0] - p[0]) / e) * w, ((n[1] - p[1]) / e) * w];
        trace(ctx, [[p[0] - tx, p[1] - ty, 1], [m[0] - tx * 0.6, m[1] - ty * 0.6], [...q, 1], [m[0] + tx * 0.6, m[1] + ty * 0.6], [p[0] + tx, p[1] + ty, 1]]);
      }
      ctx.fillStyle = `rgba(104,74,56,${a})`;
      ctx.fill();
    }

    within(ctx, ruff(-2, 1.6, 0.4), () => {
      // えら: 前（右）の ちょうつがいの 近くから 下を まわって うしろ（左）へ とどく やわらかい 三日月が 3まい かさなる。
      // 貝柱や しんじゅで とぎれさせず、内がわだけを 内ぞうの 下へ 入れる
      const T = Array.from({ length: 81 }, (_, i) => i / 80);
      const gill = (k0, wd, up, c0, s) => {
        const P = (t, k) => { const a = -0.42 + 3.86 * t; return D(-1 + Math.cos(a) * 35 * k, 36 + Math.sin(a) * 36 * k, up); };
        const w = (t) => wd * (0.1 + 0.9 * Math.sin(t * PI) ** 0.55);
        const out = (t) => k0 - 0.1 * (1 - Math.sin(t * PI) ** 0.5) + 0.01 * Math.sin(t * 23 + s) + 0.006 * Math.sin(t * 61 + s * 2);
        const o = T.map((t) => P(t, out(t)));
        const n = T.map((t) => P(t, out(t) - w(t)));
        const half2 = (l) => l.filter((_, i) => i % 2 === 0); // 面と ふちは 点を 半分に（見た目は 同じで はやい）
        const back = half2(n).reverse();
        shape(ctx, [...half2(o).map(([x, y]) => [x - 0.2, y + 1.5]), ...back], 'rgba(112,78,60,0.26)', null);
        shape(ctx, [...half2(o), ...back], c0, null);
        // ほそい すじは 1本ずつ すこし かたむきを かえる
        const rib = (i) => { const j = Math.min(80, Math.max(0, i + Math.round(Math.sin(i * 0.7 + s) * 0.7))); return [o[i], n[j]]; };
        const all = T.map((_, i) => i).slice(3, -3);
        lines(ctx, all.map(rib), 'rgba(130,96,80,0.28)', 0.4);
        stroke(ctx, half2(o), 'rgba(255,248,238,0.5)', 0.4);
      };
      gill(0.98, 0.2, 2.4, '#c9b4a3', 1);
      gill(0.86, 0.2, 3.2, '#d3bfae', 3);
      gill(0.74, 0.3, 4, '#dccbba', 5);
      // 内ぞう: ちょうつがいの 下の ふっくらした かたまり。ふちは 線で かこまず、3だんで えらの つけねへ とけこませる
      const G = [[-27, 5.4], [-29.6, 12], [-29, 22], [-24.6, 29], [-15, 33], [-3, 41], [4, 48], [13, 51], [21.6, 47.6], [27, 39.6], [28.4, 29], [27.6, 18], [23.6, 9], [14, 5], [-6, 4.6]];
      const gut = (k, up) => G.map(([x, d]) => D(k * x, 5 + (d - 5) * k, up));
      shape(ctx, drop(gut(1, 4.6), 1.7), 'rgba(108,76,52,0.1)', null);
      shape(ctx, drop(gut(1, 4.6), 0.8), 'rgba(108,76,52,0.13)', null);
      shape(ctx, gut(1, 4.6), 'rgba(236,222,200,0.8)', null);
      shape(ctx, gut(0.965, 5.2), 'rgba(240,226,202,0.8)', null);
      shape(ctx, gut(0.92, 5.8), lgrad(ctx, ...D(-14, 4, 6), ...D(14, 50, 6), ['#dcc8a2', '#ead9b9', '#f3e7cf', '#eedfc4']), null);
      within(ctx, gut(0.97, 5.2), () => {
        // 緑がかった 茶いろの ちゅうちょうせん（食べた ものを こなす ところ）が、クリーム色の かわを とおして すけて 見える。
        // しみを ずらして かさね、さかいを ふぞろいに する（1つの まるい しみだと もくめ・こげめに 見えた）
        for (const [x, d, r, rgb, a] of [[3, 12, 17, '112,88,50', 0.55], [-13, 13, 12, '122,92,56', 0.42], [16, 17, 12, '124,96,58', 0.45], [7, 26, 10, '132,100,62', 0.4], [12, 41, 11, '255,251,240', 0.55]]) glow(ctx, ...D(x, d, 6), r, rgb, a);
        // やわらかい しわと ほそい くだ
        for (const [l, w] of [[[[-21, 12], [-16, 19], [-6, 24], [3, 32]], 0.9], [[[23, 15], [23, 26], [18, 35], [9, 40]], 1], [[[1, 9], [6, 16], [7, 25]], 0.7]]) {
          gleam(l.map(([x, d]) => D(x, d, 6)), w, 'rgba(112,78,46,0.2)');
          gleam(l.map(([x, d]) => D(x + 0.8, d + 1, 6)), w * 0.7, 'rgba(255,246,226,0.34)');
        }
      });
      gleam([[15, 47.4], [21, 43.6], [25, 36]].map(([x, d]) => D(x, d, 6)), 0.9, 'rgba(255,255,250,0.5)');
      gleam([[-25, 13], [-25, 20], [-21, 26]].map(([x, d]) => D(x, d, 6)), 0.6, 'rgba(255,255,250,0.55)');
      // 貝柱: 内ぞうの うしろに うまった 肉。まわりの みが すこし もり上がって かげに なる
      // （下に かげを おとすと 上に のせた たまごや ボタンに、つやつやに 光らせると 2つめの しんじゅに 見えた）
      const M = (k, up = 5) => PO_MUSCLE.map(([x, d]) => D(-12 + (x + 12) * k, 39 + (d - 39) * k, up));
      shape(ctx, M(1.16), 'rgba(238,224,202,0.75)', null);
      shape(ctx, M(1.08), 'rgba(150,114,82,0.15)', null);
      const mus = M(1);
      shape(ctx, mus, lgrad(ctx, ...D(-24, 34, 5), ...D(0, 44, 5), ['#efe6d8', '#eadfcd', '#e0d1ba', '#d8c6ab']), 'rgba(140,104,74,0.18)', 0.35);
      within(ctx, mus, () => {
        // うしろがわの 小さな 三日月だけ 白く にごる（はやく とじる 肉と、とじ つづける 肉の 2つに 分かれて いる）
        shape(ctx, [[-10, 53], [-14, 48.6], [-18.6, 44], [-19.6, 37.6], [-17.6, 31], [-15, 25], [-28, 26], [-30, 44], [-20, 54]].map(([x, d]) => D(x, d, 5)), 'rgba(252,248,240,0.85)', 'rgba(150,116,84,0.2)', 0.4);
        // きんにくの ほそい すじ
        lines(ctx, Array.from({ length: 15 }, (_, i) => { const x = -23 + i * 1.7; return [[x, 25], [x + 1.4 + Math.sin(i * 2.1) * 0.5, 38], [x + 0.4, 53]].map(([a, b]) => D(a, b, 5)); }), 'rgba(150,116,84,0.13)', 0.35);
        shape(ctx, mus, null, 'rgba(140,104,72,0.14)', 2.6);
      });
      gleam([[-7, 30.4], [-2.6, 34.4], [-2, 40]].map(([x, d]) => D(x, d, 5)), 0.5, 'rgba(255,255,252,0.5)');
      // えらの ぬれた てり
      for (const l of [[[-34, 34], [-33, 46], [-28, 56]], [[-18, 66], [-8, 70], [2, 71]], [[26, 60], [31, 51], [33, 42]]]) gleam(l.map(([x, d]) => D(x, d, 4)), 0.6, 'rgba(255,255,252,0.6)');
    });

    // ちょうつがいの かげが みの おくにも おちる（なしだと みが まっすぐ 切れて 見えた）
    fold(flat([[-47, 0.6, 1], [49, 0.6, 1], [47.6, 7, 1], [47, 12, 1], [40, 30, 1], [-42, 30, 1], [-46, 10, 1]], poLow), 15, '62,42,32', 0.55);

    // ---- しんじゅ: まくの ひだに すわる ----
    const [px, py] = D(15, 66, 7);
    const pr = 8;
    glow(ctx, px + 1, py + 1.6, pr * 2, '84,54,50', 0.62);
    oval(ctx, px + 1.2, py + 3, pr * 1.04, pr * 0.86, 'rgba(70,44,44,0.42)');
    disc(ctx, px, py, pr, rgrad(ctx, px - 2.4, py - 2.8, pr * 1.75, ['#fffdfb', '#f8f0ee', '#e8dadc', '#a493a0']), 'rgba(120,98,110,0.7)', 0.3);
    within(ctx, ell(px, py, pr, pr, 24), () => {
      glow(ctx, px + 2.4, py + 1, 7, '246,184,200', 0.32);
      glow(ctx, px - 4.6, py + 3.4, 6, '178,214,220', 0.34);
      // まわりの みの 色が 下の ふちに うつる
      gleam([[px - 4.6, py + 5.4], [px, py + 7], [px + 4.6, py + 5.2], [px + 6.8, py + 1]], 0.9, 'rgba(255,236,214,0.7)');
    });
    oval(ctx, px - 2.5, py - 2.9, 2, 1.4, 'rgba(255,255,255,0.98)', null, 0, -0.6);
    // しんじゅの 手前に まくの ひだが すこし かぶさる（玉を 上に 置いた だけに 見えない ように）
    // 上の ふちだけ はっきり、下は まくへ 消える（三日月の 形に 切ると、皿や 月に のって 見えた）
    const lip = [[-16, 1, 1], [-11.4, 3.8], [-6.4, 5.9], [-0.8, 6.7], [4.4, 5.9], [8.4, 3.4], [12.6, -1, 1], [13.4, 4], [9, 9.4], [2, 12.6], [-6.6, 11.8], [-12.6, 7]].map(([x, y, c]) => (c ? [px + x, py + y, 1] : [px + x, py + y]));
    gleam(lip.slice(0, 7).map(([x, y]) => [x, y - 0.5]), 0.9, 'rgba(96,64,54,0.3)');
    shape(ctx, lip, lgrad(ctx, px - 1, py + 3, px + 1.4, py + 12, ['#eee1cf', 'rgba(232,217,198,0.9)', 'rgba(228,212,192,0.45)', 'rgba(228,212,192,0)']), null);
    gleam(lip.slice(1, 6).map(([x, y]) => [x, y + 0.5]), 0.4, 'rgba(255,255,250,0.7)');

    // ---- ちょうつがい: まっすぐで、まんなかに あつみの ある こげちゃの じん帯（2まいを つなぐ ゴムの ような すじ）。黒い すきまに すると きかいの ちょうつがいに 見えた ----
    stroke(ctx, flat([[-47.6, 0], [51.8, 0]], poLow), '#3d2a20', 1.1);
    shape(ctx, flat([[-38, 0, 1], [-24, 1.8], [2, 2.5], [24, 1.7], [38, 0, 1], [22, -1.3], [0, -1.9], [-24, -1.2]], poLow), lgrad(ctx, ...poLow(0, -2), ...poLow(0, 2.6), ['#6d4c36', '#4b3122', '#2e1d15']), 'rgba(36,22,15,0.8)', 0.35);
    gleam(flat([[-30, -0.5], [0, -0.9], [30, -0.4]], poLow), 0.35, 'rgba(226,188,146,0.7)');
  },
};

// から の ふちを うすい かわが かさなった ように ふぞろいに する（ちょうつがいの がわは まっすぐな まま）
function frayed(valve, amp, seed, m = 130) {
  const rnd = seeded(seed);
  const D = dense(valve, m);
  const c = [0, 46];
  let n = 0;
  return D.map((p) => {
    const [x, y] = p;
    if (y < 14) return p;
    n = n <= 0 ? 3 + Math.floor(rnd() * 9) : n - 1;
    const k = n === 0 ? -0.5 : 0.15 + rnd() * 0.3;
    const l = Math.hypot(x - c[0], y - c[1]);
    const s = 1 + (amp * k * Math.min(1, (y - 14) / 30)) / l;
    return [c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s];
  });
}

// とじた から の 形。1まいめと 同じ まっすぐな ちょうつがいと、左（前）の 小さな みみ。いただき（ひくい こぶ）は ちょうつがいの まえ 3ぶんの1。
// うしろの 上の 角は みみに せず、そのまま わきへ まっすぐ つづける（りょうがわに みみを つけると ホタテに 見えた）
const PO_CLOSED = [
  [-42, 0, 1], [-43, 5], [-39.6, 10.4, 1], [-45.6, 19], [-50.6, 32], [-52, 47], [-49, 63], [-40, 77], [-25, 87], [-5, 91.6], [18, 91], [38, 84.6], [51, 71], [56.6, 55], [57.4, 39], [55.4, 22], [53, 9], [53, 0, 1], [30, -0.8], [8, -1.6], [-5, -3.4], [-13, -5.6], [-20, -5.4], [-27, -2], [-33, -0.4],
];

// 2まいめ: とじた ところ。左の から を 外から 見て、ちょうつがいの 上に むこうの から と じん帯を ほそく のぞかせる
// （手前の 1まいだけを 描くと、上の まっすぐな ふちが 切れた あと・おれた あとに 見えた）。
// 外がわは こい ちゃいろの 地に くろっぽい ほうしゃの すじ（県の 魚介の 見分け方の 資料: ヒノキの 皮の よう・ほそい うろこの ような とっき・黒い ほうしゃの もよう）。
// うすい かわは すべすべの うすい いたに し、ふちだけ うろこの ように ささくれさせる。ぜんぶを ごつごつに すると 木の 皮や キノコに 見えた。
// すじは 色だけで うねに せず、とぎれさせる（そろった うねに すると ホタテに 見えた）
function pearlClosed(ctx) {
  const edge = '#33231a';
  // ちょうつがいを ほぼ よこ（すこし 右上がり）に して、いわの 上に おさまりよく 立たせる
  const F = (x, d) => spin([[x * 1.04 + (d - 40) * 0.08 + 6, (d - 48) * 1.0 - 2]], -0.13)[0];
  const map = (pts) => pts.map(([x, d, c]) => (c ? [...F(x, d), 1] : F(x, d)));
  // ---- いわ（から の 左の うしろ。から は まえの ふちを ぴったり つけて いる）----
  const rock = [[-76, 34, 1], [-79, 20, 1], [-76, 6, 1], [-70, -6, 1], [-61, -13, 1], [-50, -14, 1], [-38, -4, 1], [-20, 24, 1], [-24, 38, 1], [-38, 43, 1], [-60, 42, 1]];
  shape(ctx, rock, lgrad(ctx, -72, -8, -40, 46, ['#e2dfd8', '#cbc7be', '#a9a59b']), '#7c7972', 0.6);
  within(ctx, rock, () => {
    shape(ctx, [[-70, -7, 1], [-61, -14, 1], [-50, -15, 1], [-40, -4, 1], [-54, -1, 1], [-66, 1, 1]], 'rgba(248,246,240,0.65)', null);
    shape(ctx, [[-54, -1, 1], [-57, 18, 1], [-52, 46, 1], [-10, 48, 1], [-30, 0, 1]], 'rgba(110,106,98,0.22)', null);
    lines(ctx, [[[-66, 1], [-68, 16], [-63, 28], [-64, 42]], [[-79, 18], [-68, 17]]], 'rgba(100,96,88,0.4)', 0.6);
  });
  sprinkle(ctx, rock, 70, 0.7, 'rgba(90,86,80,0.4)', 1553);
  sprinkle(ctx, rock, 40, 0.7, 'rgba(250,248,242,0.6)', 1559);
  // から が いわに おとす かげ（ないと、から が いわの まえに ういて 見えた）
  within(ctx, rock, () => {
    const side = map([[-40, 9], [-46, 19], [-51, 32], [-52.6, 47], [-49.6, 63], [-41, 77], [-30, 86]]);
    for (const [w, a] of [[13, 0.1], [9, 0.12], [5, 0.18]]) stroke(ctx, side, `rgba(44,38,34,${a})`, w);
  });
  // ---- いと: みみの 下の きれこみから 出て、すぐ よこの いわへ みじかく ひろがる。長さは ふぞろい。先は 小さな まるい すいつき
  // （ながい たばを 下へ まっすぐ たらすと、草・ほうき・いきものの あしに 見えた）----
  const rnd = seeded(1567);
  const th = [];
  const s0 = F(-36, 10);
  for (let i = 0; i < 14; i++) {
    const j = (i * 5) % 14;
    const e = [-71 + j * 1.75 + rnd() * 1.4, -7 + Math.abs(j - 9) * 0.5 + rnd() * rnd() * 17];
    const [dx, dy] = [e[0] - s0[0], e[1] - s0[1]];
    th.push([s0, [s0[0] + dx * 0.4, s0[1] + dy * 0.2 + rnd() * 2], [s0[0] + dx * 0.8 + (rnd() - 0.5) * 3, s0[1] + dy * 0.62], e]);
  }
  lines(ctx, th, '#3b2f1a', 0.6);
  lines(ctx, th, '#8a7844', 0.3);
  for (const l of th) oval(ctx, l[3][0], l[3][1], 0.6, 0.4, '#75653a', '#3b2f1a', 0.2);
  // ---- むこうの から と じん帯（ちょうつがいの 上に ほそく 見える）----
  shape(ctx, map([[-41, 1, 1], [-41.6, -3, 1], [-32, -3.8], [-26, -5.6], [-18, -9.4], [-9, -9.4], [2, -6.4], [20, -4.8], [40, -4.4], [52.4, -3.8, 1], [54.6, 2, 1], [20, 4], [-20, 3]]), lgrad(ctx, ...F(0, -9), ...F(0, 1), ['#9a7c58', '#6f523c', '#3a281e']), edge, 0.6);
  // じん帯: 2まいの から を ちょうつがいの はしから はしまで つなぐ 茶色の おび（ここを くらい すきまに すると、口の あいた ふくろに 見えた）
  shape(ctx, map([[-14, -5.6, 1], [-4, -5], [10, -3.7], [28, -2.9], [51.6, -2, 1], [52.4, 1, 1], [28, 1], [6, 0.6], [-10, -2, 1]]), lgrad(ctx, ...F(10, -5), ...F(10, 1), ['#7a5535', '#94683f', '#5d3f28']), '#2c1b11', 0.45);
  lines(ctx, [map([[-6, -3.6], [10, -2.5], [30, -1.7], [50, -1]])], 'rgba(44,26,14,0.45)', 0.4);
  // ---- から ----
  const outer = frayed(PO_CLOSED, 2.2, 1571, 100);
  shape(ctx, map(outer).map(([x, y, c]) => (c ? [x + 1.2, y + 1.8, 1] : [x + 1.2, y + 1.8])), '#4e3627', edge, 0.6);
  const rim = map(outer);
  const U = [-17, -3]; // から の いただき（ここから 大きく なる）
  shape(ctx, rim, rgrad(ctx, ...F(-8, 30), 74, ['#b39a68', '#9a7f54', '#7d6044', '#5e4234']), edge, 0.8);
  const R = seeded(1583);
  const O = F(U[0], U[1]);
  // うすい かわ 1まい。k = 大きさ（1 が から の ふち）
  const layer = (k, amp, seed) => frayed(PO_CLOSED, amp, seed, 62).map(([x, d]) => [...F(U[0] * (1 - k) + x * k, U[1] * (1 - k) + d * k), 0, d]);
  const ks = [0.95, 0.885, 0.83, 0.735, 0.655, 0.55, 0.43, 0.29];
  const tone = ['#6f5040', '#84684a', '#775a46', '#927750', '#86694c', '#9e8458', '#a88f60', '#b8a272'];
  // ほうしゃの こい すじの むき（ちょうつがいの いただきから。間かく・はばは ふぞろい）
  const rays = [[-0.95, 0.05], [-0.62, 0.085], [-0.3, 0.05], [-0.06, 0.09], [0.24, 0.06], [0.44, 0.045], [0.72, 0.085], [0.95, 0.05]];
  ks.forEach((k, i) => {
    const L = layer(k, 2.6 - i * 0.16, 1600 + i * 7);
    const [c0, c1] = [F(U[0], 0), F(6, 92 * k)];
    shape(ctx, L.map(([x, y]) => [x + 0.5, y + 1.4]), 'rgba(34,20,12,0.45)', null);
    shape(ctx, L, lgrad(ctx, c0[0], c0[1], c1[0], c1[1], ['#a88c62', tone[i], tone[i]]), null);
    // すじは かわ 1まいごとに 少しずれて とぎれる
    const next = ks[i + 1] ?? 0.12;
    for (const [a, w] of i > 5 ? [] : rays) { // いただきの まわりは すれて すじが 見えない
      if (R() < 0.22) continue;
      const da = a + (R() - 0.5) * 0.07;
      const P = (t, q) => { // いただきから q の むき、から の ふちまでの わりあい t
        const m = L.reduce((b, p) => { const e = Math.abs(Math.atan2(p[0] - O[0], p[1] - O[1]) - q); return p[3] > 8 && e < b[0] ? [e, p] : b; }, [9, L[40]])[1];
        return [O[0] + (m[0] - O[0]) * t, O[1] + (m[1] - O[1]) * t];
      };
      const r0 = (next / k) * 0.97;
      const o = [P(r0, da - w * 0.7), P((r0 + 1) / 2, da - w), P(0.985, da - w * 0.8), P(0.985, da + w * 0.8), P((r0 + 1) / 2, da + w), P(r0, da + w * 0.7)];
      shape(ctx, o, `rgba(46,26,24,${0.16 + R() * 0.2})`, null);
    }
    stroke(ctx, L.filter((p) => p[3] > 6), 'rgba(230,206,162,0.16)', 0.45);
    stroke(ctx, L.filter((p) => p[3] > 34), 'rgba(234,212,172,0.5)', 0.5);
    // ふちから たおれる ひらたい うろこ: 外の かわほど 多く、内がわは すべすべ
    if (i > 5) return;
    for (let n = 8 + Math.floor(R() * 4); n < L.length - 6; n += 3 + Math.floor(R() * (3 + i * 1.6))) {
      // ふちに そって よこに 長い うすい かけら。先は ふぞろいに とがる（まるく すると 小石を はりつけた ように 見えた）
      const m = 1 + Math.floor(R() * 1.8);
      const seg = L.slice(n - m, n + m + 1);
      const last = seg[seg.length - 1];
      if (i === 0 && L[n][3] < 66) continue; // いちばん 外の かわの よこでは、かけらが から の りんかくから とび出す
      if (L[n][1] < F(0, 26)[1] || Math.hypot(last[0] - seg[0][0], last[1] - seg[0][1]) > 14 * m) continue;
      const tips = [];
      for (let q = seg.length - 1; q >= 0; q--) {
        const [x, y] = seg[q];
        const l = Math.hypot(x - O[0], y - O[1]) || 1;
        const h = q === 0 || q === seg.length - 1 ? 0.2 : (1 + R() * 2.4) * (0.6 + k * 0.4);
        tips.push([x + ((x - O[0]) / l) * h, y + ((y - O[1]) / l) * h, 1]);
      }
      const f = [...seg.map(([x, y]) => [x - (x - O[0]) * 0.012, y - (y - O[1]) * 0.012]), ...tips];
      shape(ctx, f.map(([x, y, q]) => (q ? [x + 0.4, y + 1.1, 1] : [x + 0.4, y + 1.1])), 'rgba(34,20,12,0.45)', null);
      shape(ctx, f, R() > 0.75 ? '#a78d62' : tone[Math.min(7, i + 1)], 'rgba(236,214,174,0.4)', 0.3);
    }
  });
  // みどりちゃ・むらさきちゃの 色の むらと、まるい ふくらみの つや（ひろく やわらかい 光。これで いたや 皮では なく ふくらんだ から に 見える）
  glow(ctx, ...F(-24, 58), 22, '104,116,66', 0.42);
  glow(ctx, ...F(30, 40), 22, '116,70,92', 0.36);
  glow(ctx, ...F(8, 70), 18, '104,112,66', 0.34);
  glow(ctx, ...F(-10, 28), 26, '255,246,222', 0.42);
  within(ctx, rim, () => {
    for (const k of [13, 6]) shape(ctx, map(PO_CLOSED), null, 'rgba(30,16,10,0.13)', k);
  });
  // ちょうつがいの ふち
  stroke(ctx, map([[-39, 1.6], [-30, 1]]), 'rgba(236,212,172,0.6)', 0.8);
  stroke(ctx, map([[0, 0.6], [16, 1], [34, 1.2], [51, 1.6]]), 'rgba(240,218,178,0.7)', 0.8);
}

// ---------- ムールガイ（ムラサキイガイ） ----------

// から 1まいの 形（u = とがった 先からの きょり、v = よこ。＋ が まっすぐな はら がわ）。ながさ 100・はば 51（資料: ながさは はばの 2ばい くらい）。
// はら がわは ほぼ まっすぐ、せ がわは 半分の ところに かどの ある まるい かた、むこうの はしは ひろく まるい
const MU_SHELL = [
  [-1.4, -1.6], [1, 2.4], [9, 6.6], [24, 10.4], [42, 13.4], [60, 16.2], [76, 17.8], [88, 15.6], [96.4, 9], [100, -1], [98.6, -12], [92, -22], [81, -29.4], [67, -33.4], [54, -33.6], [42, -29.4], [28, -20.4], [14, -11], [4, -5.4],
];

// から を おく: b = 先の 場所、deg = まっすぐ 上から 右へ たおす 角度、s = 大きさ、m = −1 で うらがえし（はら がわが 左）
function muPlace(b, deg, s, m) {
  const a = (deg * PI) / 180;
  const [ux, uy] = [Math.sin(a), -Math.cos(a)];
  const [vx, vy] = [Math.cos(a) * m, Math.sin(a) * m];
  return (u, v) => [b[0] + (ux * u + vx * v) * s, b[1] + (uy * u + vy * v) * s];
}

function muShell(ctx, P, seed, shine) {
  const edge = '#0e0f1c';
  const map = (pts) => pts.map(([u, v]) => P(u, v));
  const pts = map(MU_SHELL);
  const [ax, ay] = P(0, 0);
  const [bx, by] = P(100, -6);
  shape(ctx, pts, lgrad(ctx, ax, ay, bx, by, ['#7e7396', '#4b4670', '#2e3158', '#242a4c', '#1c2240']), edge, 0.8);
  within(ctx, pts, () => {
    // まるみ: はら がわと ふちは くらく、せの かたから 先へ むかう いちばん 高い ところが 青く 光る
    const [cx, cy] = P(58, -10);
    const [dx, dy] = P(58, 18);
    const s = Math.hypot(dx - cx, dy - cy) / 28;
    glow(ctx, ...P(66, -14), 34 * s, '92,112,176', 0.5);
    glow(ctx, ...P(38, -8), 24 * s, '116,104,168', 0.4);
    // 成長の 線: とがった 先を まんなかに した 形が すこしずつ 大きく なる（とびとびに こい 線）
    const rnd = seeded(seed);
    const fine = [];
    const bold = [];
    for (let k = 0.24; k < 0.985; k += 0.026 + rnd() * 0.05) (rnd() > 0.76 ? bold : fine).push(map(MU_SHELL.slice(2, 17).map(([u, v]) => [u * k, v * k])));
    lines(ctx, fine, 'rgba(150,164,220,0.16)', 0.5);
    lines(ctx, bold, 'rgba(6,8,24,0.55)', 1);
    lines(ctx, bold.map((l) => l.map(([x, y]) => [x - 0.8, y + 0.4])), 'rgba(160,172,226,0.26)', 0.6);
    // 先の ちかくは すれて うすむらさき〜ちゃいろ
    glow(ctx, ...P(9, 0), 17 * s, '178,160,178', 0.7);
    glow(ctx, ...P(20, 3), 15 * s, '150,118,104', 0.45);
    for (const k of [12, 7, 3]) shape(ctx, pts, null, 'rgba(4,6,20,0.17)', k * s);
    // つや: ぬれた から の ひろい 光。ふちは ぼかす（はっきりした 同じ 形を 3つに つけると プラスチックに 見えた）
    for (const l of shine) {
      const q = map(l);
      for (const [w, a] of [[5, 0.06], [3.2, 0.08], [1.6, 0.1]]) shape(ctx, q, null, `rgba(206,220,255,${a})`, w * s);
      shape(ctx, q, 'rgba(214,226,255,0.36)', null);
    }
    stroke(ctx, map([[30, 8.6], [50, 11.8], [72, 14.4], [84, 12.6]]), 'rgba(140,156,214,0.42)', 1.4 * s);
  });
  return pts;
}

// ムールガイ: 大きな 1こ が 手前で いわに そって ねて、うしろに 2こ が べつべつの ところから、べつの むきに 立つ
// （3この 先を 1か所に あつめて ひらくと、花びら・チョウや こうちゅうの はねに 見えた）。とがった 先は 3つとも 下で、いわに つく。
// 左の 1こは 口を すこし あけ、2まいの から の あいだから 中の み（オレンジ〜クリームいろ。ふちは こい むらさきちゃの ひだ）が 見える。
// いわは うすく ひくく（山もりの いわは フジツボ・カメノテと 同じ かげに なる）
const mussel = {
  group: 'bivalve', level: 2, similar: ['pacificOyster', 'manilaclam', 'hardclam', 'surfClam'],
  box: [-113, -58, 78, 56],
  draw(ctx) {
    // ---- いわ ----
    const rock = [[-90, 47], [-84, 41], [-73, 37.6], [-60, 38.6], [-46, 40], [-28, 41], [-8, 40], [12, 41.4], [32, 40.6], [50, 42.4], [64, 43], [72, 47], [66, 51], [46, 53], [22, 52.4], [-4, 54], [-32, 53.4], [-60, 53.6], [-80, 52]];
    const rockFace = () => {
      shape(ctx, rock, vgrad(ctx, 38, 54, ['#d9d6ce', '#bfbbb2', '#a19d94']), '#7c7972', 0.6);
      sprinkle(ctx, rock, 70, 0.7, 'rgba(90,86,80,0.4)', 1603);
      sprinkle(ctx, rock, 50, 0.7, 'rgba(250,248,242,0.55)', 1607);
    };
    rockFace();
    // いと（足糸）: すきまの 1か所から おうぎの ように ひろがり、いわに ついた ところだけ 小さく ひらたい
    // （ふとく ふちどって 先を まるい つぶに すると、小えだや 木の 根に 見えた。だから ほそく、ふちは うすく、色は こい ちゃいろ）
    const threads = ([sx, sy], ends) => {
      const list = ends.map(([ex, ey, sag, bend], i) => {
        const [dx, dy] = [ex - sx, ey - sy];
        const o = ((i * 5) % 7) * 0.4 - 1.2; // 出口でも 1本ずつ すこし ずらす（1点に かさねると 黒い 玉に なる）
        return [[sx + o, sy], [sx + o + dx * 0.34 + bend, sy + dy * 0.36 + sag], [sx + dx * 0.72 - bend * 0.7, sy + dy * 0.76 + sag * 0.8], [ex, ey]];
      });
      for (const [, , , [x, y]] of list) oval(ctx, x, y, 1, 0.42, '#8a5a26', 'rgba(70,42,16,0.5)', 0.2);
      lines(ctx, list, 'rgba(66,40,16,0.8)', 0.78);
      lines(ctx, list, '#a06a2a', 0.46);
    };
    // ---- うしろの まんなか: 下の ほうが 手前の から の うしろに かくれる ----
    muShell(ctx, muPlace([-24, 40], -1, 0.96, 1), 1621, [[[44, -20], [54, -25.4], [66, -26.4], [78, -23.6], [67, -22], [55, -20.4]]]);
    // ---- 左: 口を すこし あけて いる。むこうの から → み → 手前の から の 順に かさねる ----
    const at = [-76, 44];
    const PL = muPlace(at, -9, 0.78, -1);
    const PLb = muPlace([at[0] - 0.6, at[1] + 0.4], -20, 0.78, -1);
    shape(ctx, MU_SHELL.map(([u, v]) => PLb(u, v)), lgrad(ctx, -100, 0, -60, 30, ['#2a2e50', '#565478']), '#0e0f1c', 0.7);
    shape(ctx, MU_SHELL.map(([u, v]) => PLb(u * 0.965, v * 0.9)), lgrad(ctx, -96, -30, -70, 40, ['#e4e2ee', '#b9b4cc', '#7d769a']), null); // むこうの から の 内がわ（しんじゅ色）
    const mid = muPlace([at[0] - 0.4, at[1] + 0.2], -15.6, 0.78, -1);
    const lip = resample(MU_SHELL.slice(2, 14).map(([u, v]) => [u, v]), 60).map(([u, v], i) => {
      const k = 0.97 + 0.016 * Math.sin(i * 1.2) + 0.01 * Math.sin(i * 2.1 + 1);
      return [u * k, v * k];
    });
    const fl = lip.map(([u, v]) => mid(u, v));
    shape(ctx, [[...mid(5, 4.4), 1], ...fl, mid(60, -14), mid(20, -2)], lgrad(ctx, -98, 0, -74, 10, ['#e9a765', '#f1c48e', '#d98d48']), '#8a4a1e', 0.4);
    stroke(ctx, lip.map(([u, v]) => mid(u * 0.955, v * 0.86)), 'rgba(255,240,214,0.6)', 1.1);
    // ひだの しわは まばらに（同じ 間かくで ならべると ファスナーに 見えた）
    lines(ctx, [4, 9, 11, 17, 22, 24, 31, 35, 42, 45, 52].map((i) => [fl[i], mid(lip[i][0] * 0.95, lip[i][1] * (0.72 + (i % 3) * 0.07))]), 'rgba(140,76,34,0.3)', 0.4);
    stroke(ctx, [mid(3, 4), ...fl], '#4b2c3a', 1.4); // ふちの こい ひだ
    muShell(ctx, PL, 1613, [[[62, -26], [74, -25.4], [84, -20.4], [90, -13], [82, -16.6], [73, -20.6]], [[40, -19], [49, -23], [48, -20]]]);
    // ---- 手前の 大きな 1こ: とがった 先を 左下に して ねる ----
    const base = [-48, 41];
    const PF = muPlace(base, 70, 1.3, 1);
    const PFb = (u, v) => { const [x, y] = PF(u, v); return [x + 1.2, y + 2.4]; };
    shape(ctx, MU_SHELL.map(([u, v]) => PFb(u, v)), '#2a2844', '#0e0f1c', 0.7);
    shape(ctx, [PF(20, 8), PF(28, 12.6), PF(40, 15), PF(50, 15.4), PF(40, 9)], '#0a0810', null);
    // いとは まっすぐな ふちの すきま（2まいの から の あいだ）から 出る。ねもとは 手前の から の うらに かくす
    // （ねもとが 見えて まっすぐに ひらくと、ほうきに 見えた）。[先の x, y, たるみ, まがり]
    threads(PF(40, 11), [
      [-25, 48.6, 0.8, 0.3], [-14.6, 47.2, 0.3, -0.4], [-19, 51.2, 0.6, 0.4], [-10, 49.8, 0.4, -0.5], [-6.4, 51.8, 0.3, 0.3], [-3, 47.8, 0.1, -0.3], [0.6, 51.2, 0, 0.4],
      [7, 49.4, 0, -0.3], [13, 51.6, 0.1, 0.4], [15.6, 48, 0.2, -0.4], [23.6, 51, 0.4, 0.3], [27.4, 47.8, 0.4, -0.4], [37.6, 45.6, 0.5, 0.3], [34, 50.2, 0.8, -0.3], [46.6, 47.4, 1.1, 0.4],
    ]);
    muShell(ctx, PF, 1637, [[[34, -17], [46, -23.8], [59, -27.6], [70, -27.4], [64, -24], [50, -20.6]], [[78, -24], [86, -18.6], [91, -11], [85, -14.4], [79, -20]]]);
    // 先は いわの くぼみに はまって いる: 手前の いわを もう いちど 同じ もように 重ねて 先を かくし、まわりに かげを おとす
    // （べつの 色の かたまりを 前に おくと、から を はりつけた ように 見えた）
    const crest = [[-94, 45], [-86, 44.6], [-80, 42.8], [-74.4, 42], [-68, 43], [-60, 43], [-54, 41.2], [-47.6, 40.2], [-42, 42.4], [-36, 45.6], [-30, 48.6], [-25, 51]];
    within(ctx, [[-94, 57, 1], ...crest, [-23, 57, 1]], () => {
      rockFace();
      // かげは 先の ところで いちばん こく、りょうわきへ ほそく きえる
      for (const [x, y, l, r, dr] of [[-74.6, 42, 9, 10, 1.4], [-47.6, 40.2, 8, 22, 10]]) {
        for (const [h, a] of [[4.4, 0.12], [2.8, 0.16], [1.4, 0.26]]) shape(ctx, [[x - l, y + 2, 1], [x - l * 0.4, y - 1], [x, y - 2], [x + r * 0.4, y + dr * 0.2 - 1], [x + r, y + dr, 1], [x + r * 0.4, y + dr * 0.4 + h * 0.8], [x, y + h], [x - l * 0.5, y + 1 + h * 0.6]], `rgba(40,36,40,${a})`, null);
      }
    });
  },
};

// ---------- マテガイ ----------

// から は ながさ 138・見える はば 19 くらい（資料: ながさは はばの 7.5〜8ばい）。せ がわ（ちょうつがいの がわ）を すこし 上に 見せて、
// 2まいの から が ぴったり とじた ほそい あわせめと、あしの はしに ちかい こい茶の じん帯を 描く
// （はら がわを ひらいて 見せると、からが 2本の 板に わかれて、わった 竹や さや に 見えた）
const RZ_A = (15 * PI) / 180;
const RZ_L = 69; // から の 半分の ながさ
const RZ_S = -6.6; // あわせめの 高さ

const rzMap = (T, pts) => pts.map((p) => (p[2] ? [...T(p[0], p[1]), 1] : T(p[0], p[1])));
const rzGrad = (ctx, T, y0, y1, cols) => lgrad(ctx, ...T(0, y0), ...T(0, y1), cols);
const RZ_EDGE = '#4a3a1c';

// むこうの から: せ の がわに ほそく 見える。りょうはしだけ 手前の から から すこし はなれる（からの はしは いつも あいて いる）
function razorFar(ctx, T) {
  const L = RZ_L;
  const S = RZ_S;
  const pts = rzMap(T, [[-L + 1.4, S + 6, 1], [-L + 0.2, S], [-L + 1, -8.6], [-L + 4, -9.8], [-L + 12, -10.1], [-L / 2, -10.2], [0, -10.2], [L / 2, -10.2], [L - 10, -10], [L - 3, -9.4], [L - 0.6, -8], [L - 0.6, S], [L - 1.6, S + 6, 1]]);
  shape(ctx, pts, rzGrad(ctx, T, -10.2, S + 1, ['#a08446', '#cdb473', '#b3944f']), RZ_EDGE, 0.7);
}

// 手前の から（x = 左 すいかんの はし 〜 右 あしの はし、y = −6 〜 9.8）。T = 画面へ うつす 関数（かたむける・立てる）
// 成長の 線は、ちょうつがいの 角（右上）から 大きく なって いった から の ふちの あと。はら がわを 走って きて、左で まるく まがり、せ へ 上がる。
// まがり角を つないだ ななめの さかいで 地の 色が かわる（長い 平行な 線だけに すると 竹や 木の 木目に 見えた）
function razorNear(ctx, T, seed) {
  const L = RZ_L;
  const S = RZ_S;
  const M = (pts) => rzMap(T, pts);
  // せ の がわの 角は 四角く（まるくすると、2本の 棒を ならべた ように 見えた）
  const P = M([[-L + 0.4, S, 1], [-L - 0.6, S + 3], [-L - 1.3, 0], [-L - 1.3, 4], [-L - 0.4, 7.4], [-L + 2.4, 9.4], [-L + 10, 9.9], [-L / 2, 10], [0, 10], [L / 2, 9.9], [L - 9, 9.6], [L - 2.6, 8.5], [L + 0.2, 5.4], [L + 0.8, 1], [L + 0.2, -3], [L - 0.8, S, 1], [L / 2, S], [0, S], [-L / 2, S]]);
  shape(ctx, P, rzGrad(ctx, T, S, 10, ['#d3bd7e', '#f0e3b4', '#e8d69e', '#d3b672', '#b99c5e', '#957a45']), RZ_EDGE, 0.6);
  within(ctx, P, () => {
    const rnd = seeded(seed);
    const U = [L - 4, S];
    // k = その ときの から の 大きさ（1 が いま）→ まがり角の 場所
    const corner = (k) => [U[0] - (2 * L - 3) * k, S + 15.8 * k ** 0.72];
    const D = Array.from({ length: 11 }, (_, i) => corner(i / 10));
    shape(ctx, M([...D, [-L - 4, 14, 1], [L + 4, 14, 1], [L + 4, S - 2, 1]]), 'rgba(134,78,22,0.25)', null);
    for (const [w, a] of [[5, 0.1], [2.6, 0.14]]) stroke(ctx, M(D.map(([x, y]) => [x + 1, y + 0.6])), `rgba(122,68,18,${a})`, w);
    stroke(ctx, M(D), 'rgba(255,246,210,0.4)', 0.7);
    const fine = [];
    const bold = [];
    const long = [];
    for (let k = 0.17; k < 0.985; k += 0.018 + rnd() * 0.05 * (1.15 - k)) {
      const [x, y] = corner(k);
      const h = y - S;
      const run = Math.min(U[0] - x - 3, 9 + rnd() * 16);
      // まがり角は まるく、せ へ 上がる ところは から の はしと おなじ ように すこし ふくらむ
      const ring = [[x + run, y + 0.5], [x + 5, y + 0.3], [x + 1.2, y - h * 0.16], [x - 0.9, y - h * 0.5], [x + 0.8, S + 0.6]];
      (rnd() > 0.74 ? bold : fine).push(M(ring));
      if (rnd() > 0.62) long.push(M([[x + run - 2, y + 0.5], [x + run + 14 + rnd() * 22, y + 0.7]]));
    }
    lines(ctx, fine, 'rgba(104,70,24,0.2)', 0.45);
    lines(ctx, long, 'rgba(104,70,24,0.12)', 0.45);
    lines(ctx, bold, 'rgba(96,58,18,0.42)', 0.75);
    lines(ctx, bold.map((l) => l.map(([x, y]) => [x + 0.7, y - 0.1])), 'rgba(255,246,212,0.35)', 0.5);
    // みどりがかった ところ・こい 茶の しみ（ふぞろい）
    for (const [x, y, r, rgb, a] of [[-44, 5, 17, '128,122,50', 0.3], [-8, 7, 15, '120,70,24', 0.26], [30, 3, 18, '130,76,26', 0.22], [54, 6, 12, '96,54,18', 0.24]]) glow(ctx, ...T(x, y), r, rgb, a);
    // すれて 皮が はげた 白い ところ（いちばん 古い ちょうつがいの 角の ちかく）
    shape(ctx, M([[L - 2, -2.4], [L - 6, -4], [L - 14, -4.6], [L - 22, -4], [L - 27, -4.4], [L - 20, -2.6], [L - 15, -2.8], [L - 9, -0.6], [L - 4, 0.4]]), 'rgba(252,247,232,0.42)', null);
    // つや: まるみに そう 1本の ひろい 光（ふちは ぼかす）
    for (const [x, y, r, a] of [[-52, -1.4, 9, 0.5], [-38, -2, 10, 0.5], [-22, -2, 9, 0.42], [16, -1.4, 9, 0.3]]) glow(ctx, ...T(x, y), r, '255,253,238', a);
    shape(ctx, M([[-L + 10, -0.6], [-50, -2.6], [-36, -3.2], [-20, -2.6], [-34, -1.5], [-50, -0.4]]), 'rgba(255,255,248,0.75)', null);
    shape(ctx, M([[4, -2.8], [14, -3.2], [24, -2.4], [14, -1.8]]), 'rgba(255,255,248,0.5)', null);
    for (const k of [3.6, 1.8]) shape(ctx, P, null, 'rgba(60,40,10,0.13)', k);
  });
  // から の はしの うすい あつみ（白い 地が 見える）
  stroke(ctx, M([[-L + 0.8, S + 1.2], [-L + 0.2, S + 4], [-L - 0.4, 3.4], [-L + 0.6, 7]]), 'rgba(255,250,234,0.85)', 0.8);
  stroke(ctx, M([[L - 1, S + 1.4], [L - 0.1, 0], [L - 0.4, 4.8], [L - 2.8, 7.6]]), 'rgba(255,250,234,0.85)', 0.8);
  // とじた あわせめ: ほそい こい 線。じん帯（2まいを つなぐ こい茶の すじ）は あしの はしの ちかくだけ
  stroke(ctx, M([[-L + 0.8, S - 0.1], [-L / 2, S - 0.1], [0, S - 0.1], [L - 8, S - 0.1]]), '#3a2a12', 0.8);
  shape(ctx, M([[L - 6, S - 0.2], [L - 11, S - 1.5], [L - 20, S - 1.5], [L - 28, S - 0.1], [L - 20, S + 0.9], [L - 11, S + 1]]), '#4b2c14', '#2c1a0b', 0.4);
  stroke(ctx, M([[L - 11, S - 0.6], [L - 21, S - 0.6]]), 'rgba(214,160,104,0.6)', 0.5);
}

// すいかん: みじかく 太い 1本の くだ（つくしの ふしの ような ちゃいろの わ）。水を すう くだと はく くだが 1本に くっついて いて、
// 先の たいらな 面に 大小 2つの あなが ならぶ（先を 2つに わけると、ひづめや 2本の ゆびに 見えた。
// あなを 同じ 大きさの まん丸に すると 目や ぶたの はなに 見えるので、大きさを かえて ほそ長く する）。len = 出て いる ながさ
function razorSiphon(ctx, T, len, seed) {
  const L = RZ_L;
  const edge = '#6b5238';
  // 先へ いくほど すこし まがる
  const M = (pts) => pts.map((p) => { const q = T(p[0], p[1] - 0.009 * Math.min(0, p[0] + L) ** 2); return p[2] ? [...q, 1] : q; });
  const X = (k) => -L - len * k;
  // わの みぞの ところで ごく あさく くびれる（ふかく くびれさせると いも虫に 見えた）
  const rings = [0.22, 0.43, 0.62, 0.79];
  const half = (k) => 6.8 - 0.5 * Math.abs(k) - rings.reduce((a, r) => a + 0.2 * Math.exp(-(((k - r) / 0.05) ** 2)), 0);
  const ks = Array.from({ length: 25 }, (_, i) => -0.15 + (i / 24) * 1.15);
  const mid = 1.2;
  const P = M([[X(-0.2), mid - 7, 1], ...ks.map((k) => [X(k), mid - half(k)]), [X(1.06), mid - 5.4], [X(1.1), mid - 2.8], [X(1.09), mid - 0.2], [X(1.105), mid + 2.6], [X(1.065), mid + 5.5], ...ks.map((k) => [X(k), mid + half(k)]).reverse(), [X(-0.2), mid + 7, 1]]);
  shape(ctx, P, lgrad(ctx, ...T(-L, -6), ...T(-L, 8), ['#efe2c6', '#fdf7e9', '#efe0c1', '#bfa57a']), edge, 0.65);
  within(ctx, P, () => {
    const arc = (k, b) => M([[X(k), mid - 8], [X(k) - b, mid - 3.6], [X(k) - b * 1.3, mid], [X(k) - b, mid + 3.6], [X(k), mid + 8]]);
    rings.forEach((r, i) => {
      stroke(ctx, arc(r - 0.05, 1.3), `rgba(146,88,46,${[0.36, 0.22, 0.32, 0.26][i]})`, [2.8, 1.8, 2.4, 1.6][i]);
      stroke(ctx, arc(r, 1.3), 'rgba(104,70,40,0.38)', 0.5);
      stroke(ctx, arc(r + 0.035, 1.3), 'rgba(255,252,240,0.45)', 0.6);
    });
    const rnd = seeded(seed);
    for (let i = 0; i < 70; i++) {
      const v = rnd() * 2 - 1;
      const [x, y] = M([[X(rnd() * 0.93), mid + v * 6]])[0];
      oval(ctx, x, y, 0.35 + rnd() * 0.6, 0.3 + rnd() * 0.4, `rgba(112,66,34,${0.3 + rnd() * 0.35})`);
    }
    // 先の たいらな 面と、ならんだ 2つの あな
    shape(ctx, M(ell(X(1.01), mid, 2.1, 5.9, 20)), 'rgba(250,241,221,0.92)', 'rgba(140,100,62,0.4)', 0.4);
    for (const [y, rx, ry] of [[mid - 2.7, 0.75, 1.5], [mid + 2.1, 0.95, 2.2]]) {
      shape(ctx, M(ell(X(1.025), y, rx + 0.55, ry + 0.6, 16)), 'rgba(168,112,70,0.5)', null);
      shape(ctx, M(ell(X(1.025), y, rx, ry, 16)), '#4c3020', null);
    }
    // から の 口の かげ
    ctx.fillStyle = lgrad(ctx, ...T(-L - 5, 0), ...T(-L, 0), ['rgba(70,46,20,0)', 'rgba(70,46,20,0.5)']);
    const [qx0, qy0, qx1, qy1] = bbox(M([[-L - 5, -9], [-L + 9, -9], [-L + 9, 9], [-L - 5, 9]]));
    ctx.fillRect(qx0, qy0, qx1 - qx0, qy1 - qy0);
  });
  shape(ctx, P, null, edge, 0.65);
}

// 1まいめ: ぜんたい。すこし 右下がりに かたむける。左上の はしから みじかい すいかん、右下の はしから 大きな あし。
// むこうの から → やわらかい からだ → 手前の から の じゅんに 重ねて、2まいの あいだから 出て くる ように 見せる
// （はしに まるい 口の わを 描くと、切った パイプに あしを さした ように 見えた）
const razorClam = {
  group: 'bivalve', level: 2, similar: ['hardclam', 'manilaclam', 'mussel'],
  box: [-90, -34, 120, 51],
  draw(ctx) {
    const T = (x, y) => spin([[x, y]], RZ_A)[0];
    const L = RZ_L;
    razorFar(ctx, T);
    razorSiphon(ctx, T, 20, 1709);
    // ---- あし: から の ながさの 40%（56）。から の 口 いっぱいの 太さで 出て、先へ ゆっくり ふくらみ、にぶく とがる 舌の 形。
    // （まんなかを きゅうに くびれさせて 先を 玉に すると、ほねや さじに 見えた。同じ 太さで 弓なりに すると、しっぽや ナイフの 柄に 見えた）----
    const bend = (x, y) => { const q = Math.max(0, x - L); return T(x, y + 0.0085 * q ** 2 - 0.00009 * q ** 3); };
    const M = (pts) => pts.map((p) => (p[2] ? [...bend(p[0], p[1]), 1] : bend(p[0], p[1])));
    const foot = M([[L - 12, 1], [L - 10, -4.4], [L - 1, -5.4], [L + 4, -6.8], [L + 12, -7], [L + 20, -6.6], [L + 27, -7], [L + 34, -8.4], [L + 41, -8.8], [L + 47.6, -7.6], [L + 53, -4.4], [L + 55.8, 0], [L + 55, 4.2], [L + 50, 8.2], [L + 42, 9.8], [L + 34, 9.2], [L + 27, 7.6], [L + 20, 7], [L + 12, 7.4], [L + 4, 7.6], [L - 1, 7], [L - 10, 6.4]]);
    const [ax, ay] = bend(L + 28, -8);
    const [bx, by] = bend(L + 28, 10);
    shape(ctx, foot, lgrad(ctx, ax, ay, bx, by, ['#fffdf6', '#fcf5e8', '#eee2cc', '#cfbc9e']), '#7d6a50', 0.7);
    within(ctx, foot, () => {
      // やわらかい 肉の まるみ。ももいろに しない（ゆびや 人の あしに 見えた）
      for (const k of [8, 5.5, 3.5, 1.8]) shape(ctx, foot, null, 'rgba(158,128,88,0.09)', k);
      // しわ: つけねの ちかくに ゆるい まがった みぞが 3本だけ（みじかい 線を たくさん 重ねると ぬいめに 見えた）
      for (const [x, y, l] of [[8.6, -6.8, 8.4], [15, 7.4, -7.6], [21.6, -6.8, 7]]) {
        for (const [w, a] of [[1.5, 0.12], [0.6, 0.2]]) shape(ctx, M([[L + x - w * 0.7, y, 1], [L + x + 1.6 - w * 0.5, y + l * 0.5], [L + x + 1.5, y + l, 1], [L + x + 1.8 + w * 0.5, y + l * 0.5], [L + x + w * 0.7, y, 1]]), `rgba(150,118,76,${a})`, null);
      }
      glow(ctx, ...bend(L + 42, -3), 10, '255,255,252', 0.85);
      glow(ctx, ...bend(L + 26, -3), 7, '255,255,252', 0.6);
      // から の 口の かげ
      ctx.fillStyle = lgrad(ctx, ...T(L - 1, 0), ...T(L + 7, 0), ['rgba(70,46,20,0.6)', 'rgba(80,54,24,0)']);
      ctx.fillRect(L - 16, -20, 40, 60);
    });
    razorNear(ctx, T, 1717);
  },
};

// 2まいめ: すなの あなから ぴょこんと 出た ところ（しおひがりの けしき）。すいかんの はしが 上。から の 半分くらいが すなの 上。
// 2まいの から は ほぼ 同じ はばに し、上が ひらいて まくと すいかんが 見える。ななめに かたむける（まっすぐ 立てると えんとつや 竹の くいに 見えた）
// 人の 手や 道具は 描かず、あなの まわりに しおの つぶを すこし だけ
function razorPop(ctx) {
  // ---- すな ----（ふちを まっすぐな だ円に すると お皿や パンケーキに 見えたので、入り江の ように でこぼこ させ、うすく する）
  const sand = [[-60, 50], [-52, 46], [-41, 45.4], [-33, 41.6], [-20, 40.6], [-8, 38.6], [10, 38.4], [22, 40.4], [33, 40], [44, 43.6], [56, 44.6], [64, 48.6], [58, 52], [46, 53], [38, 57], [22, 58], [8, 60.6], [-12, 59.4], [-26, 60], [-38, 56], [-52, 55]];
  shape(ctx, sand, vgrad(ctx, 38, 61, ['#ddceb2', '#cdbb9a', '#b9a583']), '#a08c68', 0.5);
  within(ctx, sand, () => {
    // なみの あとの ひくい すじ（ふぞろい）
    lines(ctx, [[[-56, 50], [-44, 48.4], [-30, 49.8], [-22, 48.6]], [[24, 45], [36, 46.6], [50, 46], [60, 48.6]], [[-46, 54.4], [-28, 56], [-10, 55.4]], [[18, 56.6], [34, 54], [48, 50.6]], [[-34, 44.6], [-24, 43.6], [-16, 44]]], 'rgba(124,104,72,0.4)', 0.9);
    lines(ctx, [[[-56, 51.2], [-44, 49.6], [-30, 51], [-22, 49.8]], [[24, 46.2], [36, 47.8], [50, 47.2]], [[-46, 55.6], [-28, 57.2], [-10, 56.6]]], 'rgba(255,248,228,0.6)', 0.9);
    sprinkle(ctx, sand, 130, 0.5, 'rgba(96,76,48,0.4)', 1721);
    sprinkle(ctx, sand, 90, 0.5, 'rgba(255,250,234,0.6)', 1723);
  });
  // あな（ひしがたに ちかい だ円。ふちは もり上がった すな）
  const hole = [[-19, 49.6], [-9, 44.6], [3, 43.6], [14, 45.6], [21, 50], [13, 54.8], [1, 56.4], [-11, 54.4]];
  const bank = dense(hole.map(([x, y]) => [1 + (x - 1) * 1.3, 50 + (y - 50) * 1.34]), 40).map(([x, y], i) => [x + 1.1 * Math.sin(i * 1.9), y + 0.7 * Math.sin(i * 2.7 + 1)]);
  shape(ctx, bank, 'rgba(216,198,164,0.97)', 'rgba(126,104,70,0.6)', 0.5);
  shape(ctx, hole, vgrad(ctx, 43, 57, ['#3a2a18', '#5c4529']), '#4a371f', 0.5);
  // ---- からだ: 左へ すこし たおれて 立つ。下の 半分は あなの 中 ----
  // T: から の 左（すいかん）が 上に くる ように 立てる
  const a = (77 * PI) / 180;
  // （あなの おくの 見えない ところは 18 で 止める。はこの 外まで 描かない ため）
  const T = (x, y) => { const [p, q] = spin([[Math.min(18, x) * 1.14, -y * 1.14]], a)[0]; return [p + 1.4, q + 44]; };
  const L0 = RZ_L + 2;
  ctx.save();
  // あなの 手前の ふちより 下は 見えない（あなの 形の 下半分までを 出して 切る）
  ctx.beginPath();
  trace(ctx, [[-62, -61, 1], [60, -61, 1], [60, 50, 1], [21, 50, 1], [13, 54.4], [1, 56], [-11, 54], [-19, 49.6, 1], [-62, 50, 1]], true);
  ctx.clip();
  razorFar(ctx, T);
  razorSiphon(ctx, T, 21, 1733);
  razorNear(ctx, T, 1741);
  // ぬれた すなが 下の ほうに つく・あなの かげ
  within(ctx, [[-L0, -10, 1], [L0, -10, 1], [L0, 10, 1], [-L0, 10, 1]].map((p) => [...T(p[0], p[1]), 1]), () => {
    ctx.fillStyle = vgrad(ctx, 40, 55, ['rgba(50,34,16,0)', 'rgba(50,34,16,0.62)']);
    ctx.fillRect(-20, 40, 40, 16);
    // ぬれた すなの かたまり（から の 下の ほうに ふぞろいに）
    const q = seeded(1747);
    for (let i = 0; i < 90; i++) {
      const u = q() ** 1.7;
      const [x, y] = T(4 - u * 34, -9.6 + q() * 19.2);
      oval(ctx, x, y, 0.35 + q() * 0.6, 0.3 + q() * 0.4, ['#b09a70', '#d8c59e', '#97805a'][i % 3]);
    }
  });
  ctx.restore();
  // 手前の ふちの すなの つぶ（から と すなの さかいを なじませる）（とびちる すなや 水の つぶは 描かない。雨・なみだ・画面の ごみに 見えた）
  const rnd = seeded(1751);
  for (let i = 0; i < 26; i++) disc(ctx, -16 + rnd() * 36, 55.6 + rnd() * 2.6 - Math.abs(i - 13) * 0.16, 0.5 + rnd() * 0.7, rnd() > 0.5 ? '#a48c62' : '#e2d2ae');
  // しお: あなの まわりに まばらに ころがる 角の まるい つぶ（しかくい 白い 紙を 1か所に あつめると、紙くず・さとう・画面の きずに 見えた）
  for (let i = 0; i < 34; i++) {
    const t = -0.5 + rnd() * 2.2;
    const k = 1.36 + rnd() * rnd() * 0.75;
    const [x, y] = [1 + Math.cos(t) * 20 * k, 50 + Math.sin(t) * 6.4 * Math.min(1.42, k)];
    const q = 0.55 + rnd() * 0.5;
    oval(ctx, x + 0.3, y + 0.4, q, q * 0.7, 'rgba(90,72,44,0.45)');
    oval(ctx, x, y, q, q * 0.8, '#fdfefe', 'rgba(150,160,176,0.6)', 0.15, t);
  }
}

// ---------- カブトクラゲ ----------

// 比率: たかさ 112・はば 96（たてに すこし 長い）。上の 6わりが からだ、下の 4わりが 左右の ひらひら（そでの ような 葉）。
// - さきに 黒い かげだけで 形を きめた。ひらひらを 下へ まっすぐ のばして あいだを ふかく あけると ズボン・犬の 耳・歯の 根に、
//   つけねで くびれさせて 先を かさねると カニの はさみに 見えた。わきを 1本の なめらかな 線で つなぎ（ひらひらの ところで ほんの すこし 外へ ひらく）、下の はしだけ 内へ すぼめる
//   （かおの ところが あいた かぶとの 形。すきまは ひらひら 1まいより せまく、上は まるい アーチ）。下の ふちは ゆるく なみうたせる
//   （まっすぐで なめらかだと、かたい 歯や ガラスの うつわに 見えた）
// - すこし 左の ひらひらの 中が のぞける 向きから 見た ことに する。左は 手前の まくの むこうに 内がわが 見え、右は 手前の まくが
//   むこうの まくを かくす。左右を かがみに うつした ように そろえると 道具（ヘルメット・ヘッドホン）に 見えた
// - 水の 色は しかない。かげで 1つの かたまりに なる ため。すきとおる からだは まんなかほど 白く、ふちほど こい 青はいいろ ＋ 白い 光
// - 櫛の 列は 8れつ: 手前の 4れつは こく、むこうの 4れつは すけて うすい。向きを すこし まわして いるので、
//   むこうの 列は 手前の 列の あいだに 見える（ぴったり 重ねると 4れつに 見えた）。長い 列は みじかい 列の 2ばい くらい
const CJ_R = [ // てっぺんの くぼみ → 右わき → 右の ひらひら → 口の よこ
  [0, -54], [4.6, -55.9], [13.4, -55], [23, -50.2], [30.4, -41.8], [35.2, -31], [37.8, -18.6], [39.6, -6], [42, 5], [45.4, 15.4], [47.8, 25.6], [47, 35], [43, 43], [37.8, 48.6], [31.8, 52], [25.6, 54.8], [19, 56], [12.6, 55.6], [7.4, 52.6], [4.8, 46.4], [6, 38.8], [9, 31.6], [10.6, 24.6], [9.4, 18.8], [5, 16.4],
];
const CJ_L = [ // 口の よこ → 左の ひらひら → 左わき
  [-5, 16.2], [-9.8, 18.6], [-11.6, 24], [-10.8, 31], [-7.8, 38], [-4.8, 45], [-5, 50.6], [-9.2, 54.2], [-15.4, 55.2], [-22, 54], [-28.4, 51.8], [-34.6, 48.4], [-40.4, 42.6], [-45.6, 35], [-48, 25.6], [-46.4, 15.4], [-42.6, 5], [-40, -6.4], [-38.2, -19], [-35.2, -31.4], [-30.2, -42.2], [-22.8, -50.4], [-13.4, -55.2], [-4.6, -56],
];
const CJ_OUT = [...CJ_R, [0, 17.6], ...CJ_L]; // まんなかの [0, 17.6] は 口（すこし 下へ ふくらむ くちびる）
const cjW = (pts) => spin(pts, 0.15);

// 櫛の 列の みち。k = 正面から どれだけ よこか（-1〜1）、z = 手前なら ＋・むこうなら －（上から すこし のぞくので、手前の 列は 下へ ふくらむ）。
// into = 下の はしで 口の ほうへ よる 強さ（みじかい 列は 経線の ように 口へ あつまる）
const CJ_SIDE = resample(CJ_R.slice(1, 14), 46);
const cjPath = (k, z, y0, y1, into = 0) => CJ_SIDE.filter(([, y]) => y > y0 && y < y1).map(([x, y]) => [x * k * (1 - into * Math.max(0, (y + 30) / 36) ** 2), y + 3.4 + z * x * 0.13]);

// くしいたの 列: みちに そって ほそい 棒を こまかく つめて ならべる。w = 棒の はば（まんなか）、a = こさ、
// lit = 光の あたる ところ [はじまり, おわり, はじめの 色, おわりの 色, つよさ]（場所は 0〜1、色は CJ_HUE の 番号）。
// ほとんどは 銀色の 白で、光の あたる ところだけ 赤→きいろ→みどり→青→むらさき に かわる。
// （ぜんぶを 同じ こさの にじ色に すると 電球の テープや ファスナーに、同じ 長さの 色を くりかえすと ビーズに 見えた）
// 棒の 場所と 色は いつも 同じなので、よみこみの ときに 1どだけ 計算する（描く たびに 計算すると おそい）
const CJ_HUE = [354, 378, 402, 432, 498, 546, 574, 606, 640]; // 赤・だいだい・きいろ・きみどり・みどり・水色・青・あおむらさき・むらさき（角度で 等分すると みどりばかりに なる）
function combRow(path, step, w, a, lit, ph) {
  const s = cjW(path);
  let len = 0;
  for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  const n = Math.round(len / step);
  const c = resample(s, n);
  const row = { a, silver: [[], []], color: [], up: [], down: [] };
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = c[Math.max(0, i - 1)];
    const q = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const ux = (q[0] - p[0]) / l;
    const uy = (q[1] - p[1]) / l;
    // 上と 下の はしへ だんだん ほそく なる。長さと あいだを すこし ふぞろいに する（毛の たば なので）
    const taper = Math.min(1, 0.22 + 0.78 * Math.sin(Math.min(1, t / 0.34) * 1.571), 0.16 + 0.84 * Math.sin(Math.min(1, (1 - t) / 0.42) * 1.571));
    const h = (w / 2) * taper * (1 + 0.05 * Math.sin(i * 2.3 + ph) + 0.05 * Math.sin(i * 0.9 + ph));
    const slip = 0.13 * Math.sin(i * 1.3 + ph * 2);
    const x = c[i][0] + ux * slip;
    const y = c[i][1] + uy * slip;
    if (i % 6 === 0 || i === n - 1) {
      row.up.push([x - uy * h * 1.06, y + ux * h * 1.06]);
      row.down.unshift([x + uy * h * 1.06, y - ux * h * 1.06]);
    }
    // 棒は からだの まるみに そって すこし 下へ ふくらむ
    const bar = [[x - uy * h, y + ux * h], [x + ux * h * 0.2, y + uy * h * 0.2], [x + uy * h, y - ux * h]];
    let sat = 0;
    let hue = 0;
    for (const [t0, t1, h0, h1, str] of lit) {
      const d = (t - t0) / (t1 - t0);
      if (d < 0 || d > 1) continue;
      const v = Math.min(7.99, h0 + d * (h1 - h0));
      hue = (CJ_HUE[v | 0] + (CJ_HUE[(v | 0) + 1] - CJ_HUE[v | 0]) * (v % 1)) % 360;
      // 光の はしは じわっと きえる。1本ずつの 明るさも そろえない
      sat = str * Math.min(1, 4.5 * d, 3 * (1 - d)) * (hue > 75 && hue < 165 ? 0.8 : 1) * (0.82 + 0.18 * Math.sin(i * 1.7 + 2 * Math.sin(i * 0.6 + ph)));
    }
    if (sat < 0.05) row.silver[Math.sin(i * 0.31 + ph) + 0.7 * Math.sin(i * 2.1) > 0.1 ? 0 : 1].push(bar);
    else row.color.push([bar, `hsla(${hue.toFixed(0)},${(34 + 60 * sat).toFixed(0)}%,${(93 - sat * (hue > 45 && hue < 190 ? 46 : 35)).toFixed(0)}%,${a})`]);
  }
  return row;
}
function drawComb(ctx, { a, silver, color, up, down }) {
  // 下じきの うすい みぞ: 白い くしいたが 白い 紙の 上でも 見える ように
  shape(ctx, [...up, ...down], `rgba(92,130,172,${0.3 * a})`, null);
  const bars = (list, tone) => {
    ctx.beginPath();
    for (const b of list) b.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); // みじかい 棒なので 直線で 足りる（なめらかな 線の 計算は おそい）
    ctx.strokeStyle = tone;
    ctx.stroke();
  };
  ctx.lineWidth = 0.46;
  ctx.lineCap = 'round';
  bars(silver[0], `rgba(253,254,255,${a})`);
  bars(silver[1], `rgba(214,226,241,${a})`);
  ctx.lineWidth = 0.62;
  for (const [b, tone] of color) bars([b], tone);
}
const CJ_FAR = [ // むこうの 4れつ（うすく つづけて 見せる）
  combRow(cjPath(-0.92, -0.3, -47, 32), 1.1, 1.6, 0.5, [[0.16, 0.4, 5, 8, 0.6], [0.56, 0.86, 1, 5, 0.6]], 1),
  combRow(cjPath(-0.47, -0.5, -52, 0, 0.4), 1.1, 2, 0.5, [[0.3, 0.8, 2, 7, 0.55]], 2),
  combRow(cjPath(0.16, -0.5, -52, 0, 0.4), 1.1, 2.1, 0.5, [[0.14, 0.52, 4, 8, 0.55]], 3),
  combRow(cjPath(0.7, -0.3, -47, 31), 1.1, 1.8, 0.5, [[0.2, 0.44, 5, 8, 0.55], [0.62, 0.92, 0, 5, 0.55]], 4),
];
const CJ_NEAR = [ // 手前の 4れつ: 長い・みじかい・みじかい・長い
  combRow(cjPath(-0.72, 0.5, -54, 36), 0.72, 3.1, 1, [[0.1, 0.37, 0, 7, 0.95], [0.47, 0.56, 5.4, 8, 0.6], [0.66, 0.9, 1, 6, 0.8]], 0),
  combRow(cjPath(-0.24, 0.8, -54.6, 4, 0.12), 0.72, 3.2, 1, [[0.16, 0.34, 5, 8, 0.72], [0.45, 0.88, 0, 6.6, 0.95]], 1.4),
  combRow(cjPath(0.45, 0.7, -54.6, 4, 0.34), 0.72, 3.1, 1, [[0.13, 0.56, 0.4, 8, 0.95], [0.74, 0.93, 2, 5, 0.6]], 2.6),
  combRow(cjPath(0.87, 0.3, -53, 38), 0.72, 2.3, 1, [[0.13, 0.25, 5, 8, 0.65], [0.36, 0.7, 0, 7.6, 0.95], [0.84, 0.95, 6, 8, 0.5]], 3.9),
];

const combJelly = {
  group: 'combJellies', level: 2, similar: ['jellyfish', 'clione', 'spottedjelly', 'crystalJelly'],
  box: [-53, -60, 46, 61],
  draw(ctx) {
    const body = cjW(CJ_OUT);
    const inkA = lgrad(ctx, -34, -44, 34, 44, ['#86a8c8', '#6188ae', '#507499']); // 光の くる 左上は うすく、右下は こく
    const P = (x, y) => cjW([[x, y]])[0];
    // ---- ぜんたいの すきとおった ゼリー ----（ひらひらは 下の ふちほど うすく すける）
    shape(ctx, body, lgrad(ctx, ...P(0, -56), ...P(0, 56), ['#e3eef7', '#f1f7fb', '#eaf3f9', '#e6f0f8', '#f3f8fc']), null);
    within(ctx, body, () => {
      // ゼリーの あつみ: ふちへ いくほど こい（口の がわには つけない。すきまの まわりにも つけると うきわに 見えた）
      const outer = cjW([...CJ_L.slice(10), ...CJ_R.slice(0, 15)]);
      for (let k = 2; k < 30; k += 2.2) stroke(ctx, outer, 'rgba(56,113,170,0.0354)', k);
    });
    for (const r of CJ_FAR) drawComb(ctx, r);
    within(ctx, body, () => {
      // 胃: 口から 上へ ほそく なる 1つの やわらかい くだ（ふちを とじて 白く ぬると ネクタイに、はっきりした 三角に すると ナイフに 見えたので、
      // すこし 白く にごった 色と うすい かげだけ）。下の はしの ほそい すじが 口
      const gut = [[-5.6, 17], [-3.4, 9], [-2.7, -3], [-2.3, -15], [-1.2, -25], [0, -28.6], [1, -25], [1.9, -15], [2.3, -3], [3.2, 9], [5.4, 17]];
      const g = [...P(0, 18), ...P(0, -29)];
      shape(ctx, cjW(gut.map(([x, y]) => [x * 1.35, y])), lgrad(ctx, ...g, ['rgba(84,126,172,0.12)', 'rgba(84,126,172,0.1)', 'rgba(84,126,172,0.08)']), null);
      shape(ctx, cjW(gut), lgrad(ctx, ...g, ['rgba(250,252,254,0.8)', 'rgba(250,252,254,0.5)', 'rgba(250,252,254,0.35)']), null);
      const soft = lgrad(ctx, ...g, ['rgba(72,112,156,0)', 'rgba(72,112,156,0.16)', 'rgba(72,112,156,0.26)']);
      lines(ctx, [cjW(gut.slice(0, 6)), cjW(gut.slice(5))], soft, 0.42);
      stroke(ctx, cjW([[-3.4, 16], [0, 16.7], [3.4, 16]]), 'rgba(66,104,148,0.4)', 0.6);
      // くだから 列へ つながる ほそい くだ と、みじかい 列の 下の はしから 口の よこの リボンへ つづく くだ（うすく）
      lines(ctx, [[[0, -28], [0, -40], [0, -51]], [[0, -29], [-8, -32], [-18, -31], [-25.6, -27]], [[0, -29], [-3, -31.4], [-8, -30]], [[0, -29], [7, -32], [15.4, -29.6]], [[0, -29], [12, -35], [24, -34], [31.4, -27]]].map(cjW), 'rgba(72,112,156,0.22)', 0.5);
    });
    // ---- ひらひら ----
    // 手前の まくの ふちは 下で りんかくに とけこませる（先で 上へ まわすと ステッキや スリッパの つま先に 見えた）
    const nearL = [[-9.4, 14.4], [-14.4, 19], [-17.8, 25.8], [-18.6, 33.4], [-16.8, 40.6], [-14.4, 47], [-15.4, 51.6], [-19.6, 54.4]];
    within(ctx, body, () => {
      // 左: カップの 内がわ（手前の まくの むこうに のぞく おくの まく）。手前の ふちに 近いほど かげ
      const cup = cjW([...nearL, ...CJ_L.slice(0, 9).reverse()]);
      shape(ctx, cup, lgrad(ctx, ...P(-19, 34), ...P(-5, 30), ['rgba(66,110,158,0.28)', 'rgba(96,138,182,0.15)', 'rgba(150,184,214,0.05)']), null);
      // うすい すじ（きん肉）: ひらひらの つけねから ふちへ、まくの まるみに そって ひろがり、両はしで きえる
      const mus = [];
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        const b = Math.sin(i * 2.1) * 1.4;
        mus.push([[-16 - 20 * u, 14 - 9 * u], [-22 - 19.6 * u, 25 - 5 * u + b], [-23 - 19 * u, 37 - 4 * u + b], [-18 - 17 * u, 51 - 8 * u]]);
        mus.push([[14 + 22 * u, 14 - 9 * u], [17.6 + 24 * u, 25 - 5 * u + b], [16 + 25 * u, 38 - 5 * u + b], [11.6 + 23 * u, 52 - 9 * u]]);
      }
      const fade = lgrad(ctx, ...P(0, 9), ...P(0, 54), ['rgba(80,122,168,0)', 'rgba(80,122,168,0)', 'rgba(80,122,168,0.13)', 'rgba(80,122,168,0.13)', 'rgba(80,122,168,0)']);
      lines(ctx, mus.map(cjW), fade, 0.4);
      // 長い 列の 下から つづく くだ: ひらひらの 中を まるく まわって 口の ほうへ もどる
      lines(ctx, [[[-32.6, 38], [-30.4, 44], [-25.6, 45.4], [-22.6, 40], [-23.4, 31], [-21, 21], [-14.6, 14]], [[37.6, 40], [33, 46], [25.4, 47.6], [20.8, 42], [21.4, 32], [18.6, 21], [13, 14]]].map(cjW), 'rgba(72,112,156,0.13)', 0.5);
      // 右: 手前の まくごしに すける むこうの まくの ふち（うすい）
      const farR = cjW([[11, 15], [15.4, 21], [16.8, 28.6], [14.2, 37], [11.6, 44.4], [12.4, 50], [16.6, 54]]);
      for (const [k, q] of [[3, 0.04], [0.5, 0.24]]) stroke(ctx, farR, `rgba(66,104,146,${q})`, k);
      // 左: 手前の まくの ふち ＋ おりかえしの 白い 光
      shape(ctx, snake(cjW(nearL.slice(0, 7).map(([x, y]) => [x - 1, y - 0.5])), [0.1, 1.4, 1.5, 1.4, 0.1], 20).outline, 'rgba(255,255,255,0.9)', null);
      for (const m of [0, 1, 2]) stroke(ctx, cjW(nearL.slice(m, 8 - m)), 'rgba(62,100,142,0.32)', 0.5);
      // 下の ふちの うすい まく: ふちの 内がわの 白い 光（両はしを ほそく。同じ 太さの 線だと はりつけた テープに 見えた）
      const rim = (l, w) => shape(ctx, snake(cjW(l), [0.1, w, w, w, 0.1], 26).outline, 'rgba(255,255,255,0.85)', null);
      rim(CJ_R.slice(12, 23).map(([x, y]) => [x + (y > 48 ? 0 : 1.1), y - (y > 44 ? 1.2 : 0)]), 1.5);
      rim(CJ_L.slice(6, 14).map(([x, y]) => [x + 0.4, y - 1.2]), 1.4);
    });
    // ---- 白い 光 ----（左上から。はしの くっきりした 白い かけらは プラスチックに 見えたので、うすい 光を かさねて ぼかす。くっきりした 点は 2つだけ）
    within(ctx, body, () => {
      const soft = (l, w, q) => { for (const k of [1, 0.7, 0.42]) shape(ctx, snake(cjW(l), [0.1, 0.7, 1, 0.8, 0.1].map((v) => v * w * k), 14).outline, `rgba(255,255,255,${q})`, null); };
      soft([[-35, -18], [-32, -31], [-25.6, -42], [-17, -49.6]], 6, 0.34);
      soft([[-42.6, 10], [-45, 22], [-42.4, 34], [-36, 43]], 3.6, 0.34);
      soft([[34.6, -24], [37, -10], [38.8, 3]], 2.2, 0.3);
      soft([[45, 18], [45, 30], [39.6, 41]], 2.8, 0.3);
      stroke(ctx, cjW([[-31.4, -32.4], [-28.6, -38]]), 'rgba(255,255,255,0.95)', 1.5);
      stroke(ctx, cjW([[-44.6, 23], [-44.2, 26.6]]), 'rgba(255,255,255,0.95)', 1.1);
    });
    // ---- 口の よこの 4まいの 小さな リボン ----（みじかい 列の 下の はしから 生えて すきまへ たれる。先は まるく。とがらせると 虫の あしに 見えた）
    const leaf = (l, w, a, ink, hair) => {
      const o = snake(cjW(l), w, 18);
      const [p, q] = cjW([l[0], l[l.length - 1]]);
      const tone = (rgb, m) => lgrad(ctx, ...p, ...q, [`rgba(${rgb},0)`, `rgba(${rgb},${m})`, `rgba(${rgb},${m})`]);
      shape(ctx, o.outline, tone('232,241,249', a), null);
      const line = tone('66,102,142', ink);
      stroke(ctx, [...o.up, o.outline[19], ...o.down.slice().reverse()], line, 0.45);
      // かたがわの ふちの うすい 毛の 帯（1本ずつ 描くと まつげ・虫の あし・ほねの 手に 見えたので、白い 1本の 光に まとめる）
      stroke(ctx, (hair > 0 ? o.up : o.down).slice(6, 17).map(([x, y], i) => [x + (o.c[i + 6][0] - x) * 0.45, y + (o.c[i + 6][1] - y) * 0.45]), `rgba(255,255,255,${a})`, 0.9);
    };
    leaf([[4.6, 10], [6, 15], [6, 19.4], [4.8, 23]], [2.4, 3.6, 3.7, 3.4, 2.6], 0.7, 0.26, -1);
    leaf([[-4.6, 10], [-6.2, 15], [-6.4, 19], [-5.6, 22.4]], [2.4, 3.6, 3.7, 3.4, 2.6], 0.7, 0.26, 1);
    // ---- ふち ----（あつい 上と 右は 太く、うすい ひらひらと 口の まわりは 細く）
    shape(ctx, body, null, inkA, 0.45);
    for (const [i, j, w] of [[36, 13, 0.56], [39, 11, 0.66], [43, 9, 0.78]]) stroke(ctx, cjW([...CJ_OUT.slice(i), ...CJ_OUT.slice(0, j)]), inkA, w);
    // 手前の 2まいは 口の ふちの 線より 手前
    leaf([[13, 6], [13.4, 12.6], [12.4, 18.6], [9.6, 24], [8.6, 29.4]], [2.4, 4.2, 4.9, 4.8, 4.2, 3.2], 0.9, 0.42, -1);
    leaf([[-9.6, 7], [-12.8, 13], [-12.8, 19], [-10.4, 24.6], [-9.4, 30]], [2.4, 4.2, 4.9, 4.8, 4.2, 3.2], 0.9, 0.42, 1);
    for (const r of CJ_NEAR) drawComb(ctx, r);
    // てっぺんの くぼみの 小さな つぶ（つりあいを 感じる ところ）
    disc(ctx, ...P(0, -51.6), 0.8, '#f4f8fc', '#5d7da0', 0.35);
  },
};

// ---------- とうろく ----------

export const SPECIES = { cowrie, pearlOyster, mussel, razorClam, combJelly };

export const MARK_POINTS = {
  cowrie: [[48.2, 16.8], null, [-43.6, -13.3], [16.8, -33]],
  pearlOyster: [[26, -36], [-42.6, 53.6], null, null],
  mussel: [[-37, 35], [42, -2], [10, 45], [-74, 49]],
  razorClam: [[-34, -10], [-8, 0], [108, 38], [-78, -21]],
  combJelly: [[-22.0, -28.2], [10.8, -8], [19, 40], [-9.8, 3.4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵。そこでしか 見えない 見分けポイントは [しるしの 番号, x, y] で 置く（上の MARK_POINTS では null）
cowrie.alt = { box: [-59, -72, 53, 70], draw: cowrieBase, marks: [[1, 14, 12]] };
pearlOyster.alt = { box: [-81, -62, 70, 46], draw: pearlClosed, marks: [[2, 20, -55], [3, 36, 26]] };
razorClam.alt = { box: [-62, -61, 66, 62], draw: razorPop, marks: [[1, 1, 14], [3, -20, -47]] };
