// catalog/sea20.js — うみの ずかん画（v0.56.0 で 足す 分）: ホンソメワケベラ・チョウチョウウオ・ルリスズメダイ・ハタタテハゼ・ツバメウオ。きまりは catalog/sea.js の 先頭。
// - 5種とも 描く 前に 写真で 体の 比を はかった（文だけで 描くと ずんぐりした べつの 魚に なる ため）。比は 種類ごとの コメントに のこす。写真は なぞらず、アプリにも 入れない
// - 5ひきとも サンゴしょうの 魚なので、りんかくを はっきり 分けた: 細い 葉巻／まるい 円ばん／たまご形／旗を 立てた 細い 体／上下に 帆を はった 高い 体
// - からだと 背びれ・尾びれは 1本の りんかくで いちどに ぬる（べつの 形を はると、つけねに さかいめの 線が 出て シールに 見えた）

import {
  PI, ell, shape, stroke, disc, within, vgrad, hgrad, lgrad, rgrad, seeded, resample, snake,
} from '../draw.js';
import { edgeY } from './sea.js';

// ---------- 部品 ----------

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// よこむきで 決めた 点を、せぼねの まがり（bend）→ 大きさ s → かたむき deg（プラスで 頭が 左上）→ 場所 の じゅんに うつす
function pose({ deg = 0, x: ox = 0, y: oy = 0, s = 1, bend = () => 0, cx = 0 } = {}) {
  const c = Math.cos((deg * PI) / 180) * s;
  const n = Math.sin((deg * PI) / 180) * s;
  const at = (p) => {
    const [x, y] = [p[0] - cx, p[1] + bend(p[0])];
    return [x * c - y * n + ox, x * n + y * c + oy, ...(p[2] ? [1] : [])];
  };
  const all = (list) => list.map(at);
  all.at = at;
  all.s = s;
  return all;
}

// せなかの 線と おなかの 線から からだの 座標を 作る。at(x, v) = v が 0（せなか）〜1（おなか）の 点、line(v) = 頭から 尾への 線
function frame(top, bot, put) {
  const T = resample(top, 70);
  const B = resample(bot, 70);
  const at = (x, v) => {
    const a = edgeY(T, x);
    return put.at([x, a + (edgeY(B, x) - a) * v]);
  };
  const line = (v, x0, x1, n = 24) => Array.from({ length: n }, (_, i) => at(x0 + ((x1 - x0) * i) / (n - 1), typeof v === 'function' ? v(x0 + ((x1 - x0) * i) / (n - 1)) : v));
  return { at, line, T, B, top: T.map(put.at), bot: B.map(put.at) };
}

// 線の 上の x0〜x1 を n 点に（ひれの つけねを からだの ふちに そわせる）。dy = からだの 中へ しずめる 量
const along = (line, x0, x1, n, dy = 0) => Array.from({ length: n }, (_, i) => {
  const x = x0 + ((x1 - x0) * i) / (n - 1);
  return [x, edgeY(line, x) + dy];
});

// ぼんやりした 光や かげの 線（ふちを ぼかす。だんが 見えない ように こまかく かさねる）
function glow(ctx, line, w, rgb, alpha, n = 10) {
  for (let k = 1; k <= n; k++) stroke(ctx, line, `rgba(${rgb},${(alpha / n).toFixed(4)})`, (w * k) / n);
}

// ふちへ むかって くらく なる まるみ（20だん。だんが 少ないと ふちに 平行な 線が 見える）
function softEdge(ctx, pts, wide, dark, rgb = '0,0,0', n = 20) {
  within(ctx, pts, () => {
    for (let i = 1; i <= n; i++) shape(ctx, pts, null, `rgba(${rgb},${(dark / n).toFixed(4)})`, (wide * 2 * i) / n);
  });
}

// ふちの 線: 太さが 少しずつ かわる 1本の 線（どこも 同じ 太さだと 切りぬいた シールに 見える）。両はしは 細く きえる
function rim(ctx, line, w, color, ends = 0.25) {
  const L = resample(line, 60);
  const W = L.map((_, i) => w * (0.82 + 0.18 * Math.sin(i * 0.31)) * Math.min(1, ends + Math.min(i, 59 - i) / 9));
  shape(ctx, snake(L, W, 60).outline, color, null);
}

// ぼかした だ円（光・かげ・もよう）
function haze(ctx, x, y, rx, ry, rgb, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${alpha})`, `rgba(${rgb},${alpha * 0.72})`, `rgba(${rgb},${alpha * 0.25})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// ひれ。base・tip は 同じ むきに ならべる。つけねには 線を 引かず、からだの 色（root）を ひれの 中へ ぼかして のばす ＝ からだから 生えて 見える。
// spines = 前から 何本が とげか、notch = とげの あいだの まくの へこみ、bow = すじの まがり、fork = すじの 先を 2つに 分ける
function softFin(ctx, base, tip, { fill, root = null, rootW = 4, n = 14, ray = 'rgba(0,0,0,0.3)', rayW = 0.4, light = 'rgba(255,255,255,0.25)', edge = null, edgeW = 0.55, spines = 0, notch = 0, bow = 0, fork = false, over = null, from = 0 }) {
  const B = resample(base, n);
  const T = resample(tip, n);
  const rimPts = [];
  for (let i = 0; i < n; i++) {
    const sharp = notch && i <= spines;
    rimPts.push(sharp ? [T[i][0], T[i][1], 1] : T[i]);
    if (sharp && i < spines) rimPts.push(mix(mix(T[i], T[i + 1], 0.55), mix(B[i], B[i + 1], 0.55), notch));
  }
  const pts = [...B, ...rimPts.slice().reverse()];
  shape(ctx, pts, fill, null);
  within(ctx, pts, () => {
    if (root) glow(ctx, B, rootW * 2, root, 0.95, 12);
    for (let i = 0; i < n; i++) {
      const a = from ? mix(B[i], T[i], from) : B[i];
      const m = mix(B[i], T[i], 0.55);
      const mid = [m[0] - (T[i][1] - B[i][1]) * bow, m[1] + (T[i][0] - B[i][0]) * bow];
      if (light && i < n - 1) {
        const m2 = mix(mid, mix(B[i + 1], T[i + 1], 0.55), 0.5);
        stroke(ctx, [mix(a, m2, 0.35), m2, mix(T[i], T[i + 1], 0.5)], light, rayW * 1.6);
      }
      if (i < spines) stroke(ctx, [a, mid, T[i]], ray, rayW * 1.9);
      else if (fork) {
        const f = mix(mid, T[i], 0.25);
        stroke(ctx, [a, mid, f], ray, rayW);
        for (const d of [-1, 1]) stroke(ctx, [f, mix(T[i], T[Math.max(0, Math.min(n - 1, i + d))], 0.26)], ray, rayW * 0.75);
      } else stroke(ctx, [a, mid, T[i]], ray, rayW);
    }
    over?.(B, T);
  });
  if (edge) stroke(ctx, [mix(B[0], T[0], from), ...rimPts, mix(B[n - 1], T[n - 1], from)], edge, edgeW);
  return pts;
}

// うろこ: からだの 線に そって ならべる。1まいずつ こさを 3だんに ばらつかせ、ところどころ 消す（同じ 弧を しきつめると れんがの かべや あみに 見えた）
function scaleRows(ctx, clip, at, { x0, x1, rows, size, rgb, a = 0.3, light = null, width = 0.35, seed = 1, drop = 0.08, v0 = 0, v1 = 1, taper = () => 1 }) {
  const rnd = seeded(seed);
  const bins = [[], [], []];
  for (let j = 0; j < rows; j++) {
    const v = v0 + ((v1 - v0) * (j + 0.5)) / rows;
    for (let x = x0 + (j % 2 ? size / 2 : 0); x < x1; x += size * taper(x)) { // taper = 細い ところほど うろこも 小さい
      if (rnd() < drop) continue;
      const p = at(x + (rnd() - 0.5) * size * 0.12, v);
      const q = at(x + 1, v);
      const o = at(x, v);
      bins[Math.floor(rnd() * 3)].push([p[0], p[1], Math.atan2(q[1] - o[1], q[0] - o[0]), taper(x)]);
    }
  }
  const pass = (list, r, half, back, style, w) => {
    ctx.beginPath();
    for (const [x, y, d, k] of list) {
      const [cx, cy] = [x - Math.cos(d) * back * k, y - Math.sin(d) * back * k];
      ctx.moveTo(cx + r * k * Math.cos(d - half), cy + r * k * Math.sin(d - half));
      ctx.arc(cx, cy, r * k, d - half, d + half);
    }
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  within(ctx, clip, () => {
    bins.forEach((b, i) => {
      if (light) pass(b, size * 0.5, 0.8, size * 0.22, `rgba(${light},${(0.5 + i * 0.25).toFixed(2)})`, width * 1.3);
      pass(b, size * 0.56, 1.1, 0, `rgba(${rgb},${(a * (0.55 + i * 0.225)).toFixed(3)})`, width);
    });
  });
}

// かまの ような 細長い ひれ（ツバメウオの はらびれ）: 芯と 太さで 決め、すじは たてに そわせる。先は とがって きえる
function blade(ctx, spine, widths, { rgb, ray, edge, edgeW = 0.6, front = null }) {
  const S = snake(spine, widths, 40);
  const pts = [...S.up, spine[spine.length - 1], ...S.down.slice().reverse()];
  // つけねは すきとおらせて からだへ とけこませる（四角い はしが 見えると さしこんだ 部品に 見えた）
  const [a, b] = [spine[0], S.c[14]];
  shape(ctx, pts, lgrad(ctx, ...a, ...b, [`rgba(${rgb},0)`, `rgba(${rgb},0.8)`, `rgba(${rgb},1)`]), null);
  within(ctx, pts, () => {
    glow(ctx, S.down.slice(8), 3, '0,0,0', 0.16);
    if (front) shape(ctx, snake(S.down.slice(3), [0.3, 1.6, 1.8, 1.4, 0.8, 0.4], 30).outline, front, null); // 前の ふちの 色
    for (const k of [0.16, 0.34, 0.52, 0.7, 0.86]) stroke(ctx, S.up.map((p, i) => mix(p, S.down[i], k)).slice(7, 35 - Math.round(k * 5)), ray, 0.4);
  });
  const E = [...S.up.slice(7), spine[spine.length - 1], ...S.down.slice(7).reverse()]; // つけねには 線を 引かない
  rim(ctx, E, edgeW, edge, 0.2);
}

// 目: こうさいに うちから そとへの 色、上は まぶたの かげで くらい。光は 小さく 1つ（白い わで かこむと まんがの 目に なる）
function fishEye(ctx, x, y, r, { iris, pr = 0.6, socket = '0,0,0', socketA = 0.3, ring = 'rgba(0,0,0,0.65)', look = 0 }) {
  for (let i = 1; i <= 8; i++) disc(ctx, x, y, r * (1 + i * 0.045), `rgba(${socket},${(socketA / 8).toFixed(4)})`);
  disc(ctx, x, y, r, rgrad(ctx, x, y + r * 0.15, r, iris, x, y + r * 0.15, r * pr * 0.8), ring, r * 0.1);
  within(ctx, ell(x, y, r, r, 18), () => {
    ctx.fillStyle = vgrad(ctx, y - r, y + r, ['rgba(0,0,0,0.42)', 'rgba(0,0,0,0.05)', 'rgba(255,255,255,0.14)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    disc(ctx, x + look * r, y, r * pr, rgrad(ctx, x, y + r * 0.3, r * pr * 1.3, ['#1d2026', '#07080a', '#050506']));
  });
  disc(ctx, x - r * 0.26, y - r * 0.3, r * 0.15, 'rgba(255,255,255,0.88)');
}

// ---------- ホンソメワケベラ ----------
// はかった 写真: 09（真横）・12（ひれと 尾が 開く）・06（色）。全長を 1 として、からだの 高さ 0.18、尾の つけね 0.11、尾の 高さ 0.16、
// 目の まんなか 0.09・さしわたし 0.03、おびの 太さ 目で 0.025 → まんなか 0.06 → 尾 0.12、背びれ 0.25〜0.8。
// まっすぐ 水平だと サンマや コバンザメと かわらない ぼうに 見えるので、写真の ように せなかを ゆるく まげて すこし 頭を 上げた
const CW_L = 170;
const CW_TOP = [[0, -1.3], [3.5, -2.8], [9, -5], [17, -8.2], [27, -11.4], [39, -13.9], [54, -15.4], [70, -15.4], [90, -13.9], [110, -11.6], [125, -10], [137, -9.5], [148, -10.6], [159, -12.4], [169.5, -14.4]];
const CW_BOT = [[0.6, 1.5], [4, 3.2], [10, 6.2], [18, 9.6], [28, 12.6], [40, 14.6], [55, 15.4], [72, 15], [90, 13.4], [110, 11.2], [125, 9.8], [137, 9.5], [148, 11], [159, 13], [168, 14.8]];
// おび: 口さきから 目を とおり、尾の はしまで だんだん 太く なる [x, まんなかの y, 太さ]
const CW_BAND = [[0, 0.2, 2.2], [6, -0.6, 3], [15, -1.6, 4.4], [27, -3.4, 5.6], [42, -4.4, 7.2], [60, -4.6, 9], [82, -3.6, 10.8], [106, -2.2, 12.2], [126, -1.1, 13], [138, -0.5, 13.4], [150, -0.1, 14.8], [160, 0, 16.6], [172, 0, 18.4]];

function wrasse(ctx, put) {
  const s = put.s;
  const F = frame(CW_TOP, CW_BOT, put);
  const P = (list) => put(list);
  // 尾の うしろの ふちは ほぼ まっすぐ（すじの 先で ごく わずかに でこぼこ する）
  const rear = P([[170, -14.2, 1], [169.7, -8], [169.9, -2], [169.4, 4], [169.2, 10], [168.4, 14.9, 1]]);
  const body = [...F.top.slice(0, -1), ...rear, ...F.bot.slice(0, -1).reverse()];
  const px = (x) => put.at([x, 0]);
  const g = (stops) => lgrad(ctx, ...px(0), ...px(CW_L), stops);
  const edge = 'rgba(22,34,66,0.85)';

  // 背びれ（ひくく 長い 1まい）・しりびれ。すきとおる うす青で、ふちに あかるい 青、つけねに こい すじ
  const dBase = along(CW_TOP, 41, 137, 24, 1.4);
  const dH = [[0, 2.5], [6, 4.8], [20, 5.6], [60, 6.2], [84, 6.4], [92, 4.6], [97, 1.2]];
  const dTip = dBase.map(([x, y], i) => [x + 2 + i * 0.12, y - 1.4 - edgeY(dH, x - 41)]);
  softFin(ctx, P(dBase), P(dTip), { fill: g(['#8a94a8', '#8a94a8', '#7c98c4', '#5c94de', '#4a90ea', '#4a90ea']), root: '34,46,84', rootW: 3.4 * s, n: 30, ray: 'rgba(16,30,80,0.36)', rayW: 0.28 * s, light: 'rgba(226,242,255,0.34)', edge: 'rgba(38,84,176,0.75)', edgeW: 0.5 * s, spines: 9, notch: 0.1 });
  const aBase = along(CW_BOT, 82, 136, 16, -1.4);
  const aH = [[0, 2], [6, 5.4], [30, 6], [46, 5.4], [54, 1.4]];
  const aTip = aBase.map(([x, y], i) => [x + 2.4 + i * 0.16, y + 1.4 + edgeY(aH, x - 82)]);
  softFin(ctx, P(aBase), P(aTip), { fill: 'rgba(158,204,246,0.8)', root: '52,84,150', rootW: 2.6 * s, n: 20, ray: 'rgba(20,50,120,0.32)', rayW: 0.28 * s, light: 'rgba(255,255,255,0.5)', edge: 'rgba(60,116,200,0.75)', edgeW: 0.45 * s });
  // はらびれ（むこうがわは うすく）
  for (const [dx, tone] of [[5, 'rgba(206,214,220,0.75)'], [0, 'rgba(236,240,240,0.95)']]) {
    softFin(ctx, P([[41 + dx, 13], [46.5 + dx, 13.6]]), P([[48.6 + dx, 24.6], [50.4 + dx, 22.6], [50.8 + dx, 19]]), { fill: tone, root: '240,238,230', rootW: 3 * s, n: 5, ray: 'rgba(90,110,140,0.45)', rayW: 0.3 * s, edge: 'rgba(110,128,156,0.8)', edgeW: 0.4 * s });
  }

  // からだ: おびより 上は 前が きいろっぽい ちゃいろ、下は 前が 白っぽい。どちらも うしろへ むかって あざやかな 青に なる
  const upper = [...F.top, ...P([[173, -16], [173, 0.2]]), ...P(CW_BAND.map(([x, y]) => [x, y])).reverse()];
  shape(ctx, body, g(['#f2ecd8', '#f6f2e6', '#f7f5ee', '#eef3f6', '#c2defa', '#6db2fb', '#3288f4', '#2a7cf0', '#4aa4ff', '#62b8ff']), null);
  within(ctx, body, () => {
    shape(ctx, upper, g(['#a8935e', '#b39a5a', '#ae9a66', '#aaa28c', '#a2b0c4', '#7fb2ee', '#4fa2fb', '#3f97fa', '#54acff', '#6cc0ff']), null);
    // せなかは すこし くらく、おなかの うしろは 青が こく（まるみ）
    glow(ctx, F.line(0, 8, 84), 8 * s, '50,44,40', 0.3);
    glow(ctx, F.line(0, 78, 138), 5 * s, '10,50,150', 0.4);
    glow(ctx, F.line(1, 90, 138), 7 * s, '16,80,210', 0.3);
    glow(ctx, F.line(0.14, 30, 100), 3 * s, '255,250,226', 0.3);
  });
  scaleRows(ctx, body, F.at, { x0: 40, x1: 140, rows: 15, size: 2.5, rgb: '40,60,110', a: 0.2, width: 0.25 * s, seed: 2011, drop: 0.2 });
  within(ctx, body, () => {
    // おび。ふちは うろこ 1まい分ずつ わずかに ゆれる（定規で 引いた ような 線に しない）
    const r = seeded(2012);
    const C = resample(CW_BAND.map(([x, y]) => [x, y]), 80);
    const wAt = CW_BAND.map(([x, , w]) => [x, w]);
    const up = C.map(([x, y]) => [x, y - edgeY(wAt, x) / 2 - (r() - 0.5) * 0.4]);
    const lo = C.map(([x, y]) => [x, y + edgeY(wAt, x) / 2 + (r() - 0.5) * 0.4]);
    const band = P([...up, ...lo.reverse()]);
    shape(ctx, band, g(['#3a2f28', '#241f1e', '#17161a', '#101016', '#0b0c14', '#0a0c18', '#0b0e1e']), null);
    within(ctx, band, () => { for (const [a, b] of [[22, 96], [30, 112], [40, 128], [52, 142]]) glow(ctx, F.line((x) => 0.27 + x * 0.0004, a, b), 2.6 * s, '255,255,255', 0.05, 3); }); // ぬれた はだの てり
    // 尾: すじは おびの 中では うすい 青、上下の ふちは ひかる みずいろ
    const tr = [];
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      tr.push(P([[139 + 5 * Math.abs(Math.sin(i * 2.3)), -8 + 16 * t], [155, -11.2 + 22.8 * t], [171, -14.4 + 29.4 * t]]));
    }
    tr.forEach((l, i) => stroke(ctx, l, i > 1 && i < 11 ? 'rgba(120,150,214,0.22)' : 'rgba(16,60,160,0.4)', 0.4 * s));
    for (const l of [[[132, -9.2], [141, -9.3], [150, -10.2], [160, -11.8], [171, -13.8]], [[132, 9.2], [141, 9.3], [150, 10.6], [160, 12.4], [170, 14.3]]]) shape(ctx, snake(P(l), [0.1, 1, 1.9, 2.1, 1.8].map((w) => w * s), 24).outline, 'rgba(150,220,255,0.9)', null);
    // えらぶた: うしろの ふちの かげと 細い 光
    const gill = P([[33.4, -1], [36, 3], [36.4, 7.4], [34, 11], [29, 12.4]]);
    glow(ctx, gill, 2.6 * s, '90,80,60', 0.45);
    stroke(ctx, P([[32.6, -0.6], [35, 3], [35.4, 7.2], [33.2, 10.4]]), 'rgba(255,255,255,0.6)', 0.6 * s);
    glow(ctx, P([[20, 3.4], [21.4, 6.6], [25, 9]]), 1.6 * s, '120,106,76', 0.28);
    // 口: ほそい 口さきの 切れめ。くちびるは すこし あつい
    stroke(ctx, P([[-0.6, 0.3], [2.4, 0.7], [5, 1.6]]), 'rgba(20,14,12,0.9)', 0.6 * s);
    stroke(ctx, P([[0.8, 1.6], [3.4, 2.3], [5.4, 3.4]]), 'rgba(120,96,70,0.6)', 0.4 * s);
  });
  softEdge(ctx, body, 3.6 * s, 0.26, '20,30,70');
  // せなかと おなかの ふち。ひれの つけねの ところは 線を ひかない（線が あると ひれが 切りばりに 見える）
  const cut = (L, a, b) => P(L.filter(([x]) => x >= a && x <= b));
  for (const [L, a, b] of [[F.T, 0, 44], [F.T, 133, 169], [F.B, 0, 84], [F.B, 133, 168]]) rim(ctx, cut(L, a, b), 0.75 * s, edge, 0.35);
  stroke(ctx, rear, 'rgba(24,60,140,0.85)', 0.6 * s);
  stroke(ctx, [F.top[1], F.top[0], F.bot[0], F.bot[1]], edge, 0.7 * s);
  // むなびれ（すきとおる 小さな うちわ）
  softFin(ctx, P([[39, 2.4], [39.6, 7]]), P([[51, 0.6], [55.6, 3.4], [56.6, 7.6], [54, 11.6], [49, 12.6]]), { fill: 'rgba(255,255,255,0.28)', n: 9, ray: 'rgba(90,100,130,0.5)', rayW: 0.32 * s, light: 'rgba(255,255,255,0.5)', edge: 'rgba(110,122,150,0.55)', edgeW: 0.4 * s, from: 0.12 });
  const [ex, ey] = put.at([15.4, -1.7]);
  fishEye(ctx, ex, ey, 2.75 * s, { iris: ['#c9b783', '#8f7a48', '#3a2f1c'], pr: 0.64, socket: '20,16,14', socketA: 0.3 });
}

const cleanerWrasse = {
  group: 'perch', level: 2, similar: ['bluetang', 'fireGoby', 'mandarinfish'],
  box: [-86, -32, 86, 32],
  draw(ctx) {
    wrasse(ctx, pose({ cx: 85, deg: 7, y: -2, bend: (x) => 7 * ((x - 74) / 85) ** 2 }));
  },
};

// 2まいめ: 大きな 魚の ほおを そうじ。写真 03（ほおに くっつく）・12（むこうの 灰色の 魚の あたま）を 見て、ワケベラは 相手の 1/3 より 少し 大きい くらい。
// 相手は ずかんに いない ねずみいろの 魚に して、もようも 強い 色も つけない（主役は ワケベラ）。前半分だけ 描き、うしろは ぼかして けす
const CL_TOP = [[-79, 6], [-76, -1], [-70, -8], [-61, -17], [-49, -26.6], [-34, -35], [-16, -41], [6, -44.6], [30, -45], [54, -43], [79, -39]];
const CL_BOT = [[-74, 13.6], [-69, 18], [-60, 24.4], [-48, 31], [-32, 37], [-12, 41], [10, 43], [32, 42.6], [56, 40], [79, 36]];
function client(ctx) {
  const F = frame(CL_TOP, CL_BOT, pose());
  const mouth = [[-73.4, 9.4], [-67, 9.4], [-60.6, 11.6]];
  const body = [...F.top, ...F.bot.slice().reverse(), [-76.4, 13.4], [-74.6, 11.4], [-66, 10.8], [-60.6, 11.6], [-66.6, 8.6], [-75, 9], [-78.6, 8.2]];
  const edge = 'rgba(70,72,74,0.8)';
  const spine = along(CL_TOP, -24, 78, 21, 2);
  const tip = spine.map(([x, y], i) => [x + 6, y - 2 - Math.min(13, 3 + i * 2.4)]);
  softFin(ctx, spine, tip, { fill: 'rgba(150,148,138,0.92)', root: '128,128,120', rootW: 5, n: 21, ray: 'rgba(60,58,54,0.4)', rayW: 0.45, spines: 20, notch: 0.16, edge, edgeW: 0.5 });
  softFin(ctx, [[-30, 35], [-17, 38]], [[-14, 62], [-6, 58], [-2, 50]], { fill: 'rgba(178,174,162,0.95)', root: '196,192,178', rootW: 7, n: 8, ray: 'rgba(70,66,60,0.4)', edge, spines: 1 });
  shape(ctx, body, vgrad(ctx, -46, 44, ['#7e8280', '#949690', '#aaa89c', '#c0bcac', '#d4d0c2', '#dedacd']), null);
  within(ctx, body, () => {
    haze(ctx, -20, -16, 60, 20, '255,255,246', 0.22);
    haze(ctx, -58, 2, 16, 12, '190,160,96', 0.3); // 口もとと ほおは すこし きいろい
  });
  scaleRows(ctx, [[-27, -48], [82, -48], [82, 48], [-34, 48], [-24, 30], [-19, 10], [-20, -10]], F.at, { x0: -30, x1: 78, rows: 21, size: 4.3, rgb: '64,62,54', a: 0.42, light: null, width: 0.42, drop: 0.12, seed: 2021, v0: 0.03, v1: 0.95 });
  within(ctx, body, () => {
    // えらぶた: 前の 骨の かどと、うしろの ふち
    glow(ctx, [[-43, -8], [-39.4, 4], [-40, 16], [-47, 25]], 3.4, '70,64,54', 0.36);
    const gill = [[-27, -22], [-20.6, -10], [-18.6, 3], [-21, 16], [-28, 28], [-38, 34]];
    glow(ctx, gill, 5, '60,56,48', 0.5);
    stroke(ctx, gill.map(([x, y]) => [x - 1.4, y]), 'rgba(244,242,230,0.6)', 0.9);
    glow(ctx, [[-61, -7], [-65, 1], [-62, 7]], 2.2, '70,60,50', 0.24);
  });
  softEdge(ctx, body, 11, 0.32, '40,40,44');
  rim(ctx, F.top, 0.9, edge);
  rim(ctx, F.bot, 0.9, edge);
  // 口: 上下の くちびるの あいだに 白い 地が 見える。中は くらい すじだけ
  stroke(ctx, [[-79, 6.2], [-78.6, 8.2], [-75, 9], ...mouth.slice(1)], 'rgba(70,56,48,0.85)', 0.8);
  stroke(ctx, [[-60.6, 11.6], [-66, 10.8], [-74.6, 11.4], [-76.4, 13.4], [-74, 14.4]], 'rgba(70,56,48,0.85)', 0.8);
  dots2(ctx, [[-68, -4.4], [-66, -6.4]], 0.7, 'rgba(50,46,42,0.6)');
  fishEye(ctx, -49, -9.6, 5.7, { iris: ['#e8dcb4', '#c2b48a', '#6e6450'], pr: 0.52, socket: '60,56,50', socketA: 0.35 });
}
const dots2 = (ctx, list, r, color) => list.forEach(([x, y]) => disc(ctx, x, y, r, color));

const cleaning = {
  box: [-81, -58, 78, 62],
  draw(ctx) {
    client(ctx);
    // うしろを ぼかして けす
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = hgrad(ctx, 30, 78, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.85)', 'rgba(0,0,0,1)']);
    ctx.fillRect(30, -70, 90, 140);
    ctx.restore();
    // ワケベラ: 口さきが えらぶたの ふちに ふれる
    const put = pose({ cx: 0, deg: 22, s: 0.56, x: -21, y: 5, bend: (x) => 6 * ((x - 80) / 85) ** 2 });
    glow(ctx, put([[10, 11], [36, 18], [66, 19], [92, 17]]), 8, '50,48,44', 0.24); // 相手の からだに おちる うすい かげ
    wrasse(ctx, put);
  },
};

// ---------- チョウチョウウオ ----------
// はかった 写真: 10（真横・せびれの とげを 立てた すがた）・03（真横）・02（色と 肩の つぶつぶ）。全長を 1 として、ひれを いれた 高さ 0.68、
// 口さき〜目の まんなか 0.13、目の さしわたし 0.065、黒い おび 0.10、白い おび 0.065、尾の つけね 0.09、尾 0.16。口さきは まんなかより 低い（下から 4わり）。
// せびれ・しりびれの うしろは まるく はりだし、尾の つけねとの あいだに ふかい きれこみが ある（ここが 丸い おさらと ちがう ところ）。長い 糸は ない（ツノダシとの ちがい）
const BF_FRONT = [[-75.4, 11.6], [-74.6, 9.4], [-70.5, 6.8], [-64.6, 1.4], [-58.6, -7.4], [-52.6, -18], [-47.4, -28], [-43, -35.6]];
const BF_BACK = [[-34, -43.4], [-22, -49.4], [-8, -53], [7, -54], [21, -51.4], [33, -44.4], [42, -34], [46.8, -22.6], [46.6, -11.6], [43, -4.4]];
const BF_TAIL = [[41.6, -1, 1], [46, -1.2], [53, -3.4], [61, -7.6], [70.6, -11.8, 1], [72.8, -5], [73.4, 4], [72.6, 13], [70, 20.8, 1], [61, 16.8], [53, 13.4], [46, 12], [41.6, 12.4, 1]];
const BF_UNDER = [[45.4, 16.6], [50.4, 23], [51.6, 31], [48.6, 38.6], [40, 43.8], [27, 46.4], [11, 47.8], [-6, 47.6], [-22, 45], [-36, 39.4], [-48, 31.4], [-58, 23.4], [-66.6, 17.8], [-73, 14.8], [-75.2, 13.6]];

const butterflyfish = {
  group: 'perch', level: 2, similar: ['moorishidol', 'emperorAngelfish', 'clownTriggerfish'],
  box: [-77, -58, 76, 55],
  draw(ctx) {
    const body = [...BF_FRONT, ...BF_BACK, ...BF_TAIL, ...BF_UNDER];
    // 前の せびれ: みじかい とげが 1本ずつ 頭を 出す（まくは とげの さきより 低い）
    const sBase = resample([[-41.4, -37.2], ...BF_BACK.slice(0, 4)], 24);
    const sTip = sBase.map(([x, y], i) => [x + 1.6 + i * 0.06, y - [3.6, 6.6, 7.6, 7.4, 6.8, 5.9, 4.9, 3.9, 2.9, 1.9, 0.9, -0.6][Math.min(11, Math.floor(i / 2))]]);
    softFin(ctx, sBase.map(([x, y]) => [x + 1, y + 3]), sTip, { fill: vgrad(ctx, -60, -34, ['#8a5a1c', '#b67e22', '#cf9a2c']), root: '142,92,30', rootW: 3, n: 13, spines: 12, notch: 0.42, ray: 'rgba(70,36,8,0.7)', rayW: 0.5, light: null, edge: 'rgba(64,34,10,0.85)', edgeW: 0.6 });

    // せなかは ちゃいろ、わきばらから 下は はっきり きいろ
    shape(ctx, body, vgrad(ctx, -55, 48, ['#8d5f1c', '#9c6c1e', '#b17f22', '#c89526', '#dcab2a', '#eabc30', '#f2c838', '#f0c436']), null);
    within(ctx, body, () => {
      haze(ctx, -28, -26, 34, 30, '66,34,12', 0.62); // 白い おびの すぐ うしろの 肩は こい こげちゃ
      haze(ctx, 6, -48, 46, 16, '84,46,14', 0.34);
      haze(ctx, 2, 26, 44, 24, '255,222,84', 0.34);
    });
    // ほそい すじ: うろこの 列に そう ちゃいろの 線（定規の 線では なく、太さが ゆれ、はしは 細く きえる。太い つぶを つなぐと イモムシの 列に 見えた）。
    // 下の 列は うしろへ 上がり、上の 列は せなかに そって まがる。尾の つけねへ むかって 間が せまく なる
    const row = (k) => {
      const u = k / 20;
      return (x) => {
        const t = (x + 36) / 80;
        const front = -41 + 84 * u;
        return front + (-32 + 64 * u - front) * t - Math.sin(Math.max(0, Math.min(1, t)) * PI) * (7.5 - 13 * u);
      };
    };
    const rnd = seeded(2031);
    within(ctx, body, () => {
      for (let k = 1; k < 20; k++) {
        const f = row(k);
        const start = (k < 11 ? 3 - k * 2.2 : -35 + (k - 11) * 1.4) + rnd() * 4;
        const cut = rnd() < 0.4 ? start + 12 + rnd() * 30 : 0; // 5本に 2本は とちゅうで 1かい とぎれる
        for (const [a, b] of cut ? [[start, cut], [cut + 2.6, 45]] : [[start, 45]]) {
          const n = Math.max(4, Math.round((b - a) / 2.2));
          const L = Array.from({ length: n }, (_, i) => {
            const x = a + ((b - a) * i) / (n - 1);
            return [x, f(x) + (rnd() - 0.5) * 0.35];
          });
          const W = L.map((_, i) => (0.95 + rnd() * 0.5) * Math.min(1, 0.12 + i / 4, 0.12 + (n - 1 - i) / 6));
          shape(ctx, snake(L, W, n * 2).outline, `rgba(100,50,12,${(0.5 + rnd() * 0.14).toFixed(2)})`, null);
        }
      }
      // 肩では すじの かわりに 小さな きいろい つぶが ならぶ（うろこ 1まいに 1つ）
      ctx.fillStyle = 'rgba(240,196,78,0.6)';
      ctx.beginPath();
      for (let k = 0; k < 13; k++) {
        const f = row(k + 0.5);
        for (let x = -34 + (k % 2) * 1.1 + rnd() * 0.6; x < 14 - k * 2.1; x += 2.3) {
          const r = (0.3 + rnd() * 0.24) * Math.min(1, (16 - k * 2.1 - x) / 14);
          const [px, py] = [x + (rnd() - 0.5) * 0.7, f(x) + (rnd() - 0.5) * 0.8];
          ctx.moveTo(px + r, py);
          ctx.arc(px, py, r, 0, PI * 2);
        }
      }
      ctx.fill();
    });
    const flat = (x, v) => [x, -50 + 96 * v - Math.sin(((x + 36) / 80) * PI) * 6 * (1 - 1.6 * v)];
    scaleRows(ctx, body, flat, { x0: -33, x1: 44, rows: 36, size: 2.7, rgb: '86,44,8', a: 0.2, width: 0.26, seed: 2032, drop: 0.14 });
    within(ctx, body, () => {
      // せびれ・しりびれの うしろ: ひれの すじは うろこの ない ふちの ちかくだけに 見える
      const D = resample(BF_BACK, 34).slice(8);
      const A = resample([[41.6, 12.4], ...BF_UNDER.slice(0, 8)], 30);
      for (const [L, cx, cy] of [[D, 6, -14], [A, 6, 12]]) L.forEach((p, i) => {
        const q = mix(p, [cx, cy], 0.3 + 0.08 * Math.sin(i * 1.7));
        stroke(ctx, [q, mix(p, q, 0.5), p], `rgba(96,52,12,${(0.13 + 0.1 * Math.abs(Math.sin(i * 2.1))).toFixed(2)})`, 0.36);
      });
      // ひれの ふち: 黒い ふちの 内がわに きいろの 線
      const dEdge = [...BF_BACK.slice(2), BF_TAIL[0]];
      const aEdge = [BF_TAIL[12], ...BF_UNDER.slice(0, 7)];
      for (const e of [dEdge, aEdge]) {
        glow(ctx, e, 7.6, '246,200,52', 0.8, 12);
        const W = resample(e, 40);
        shape(ctx, snake(W, W.map((_, i) => 2.8 * Math.min(1, 0.05 + Math.min(i / 20, (39 - i) / 6))), 40).outline, '#22140a', null);
      }
      // 尾: きいろい つけね → こい ほそい おび → すきとおる 白い ふち
      const tail = (x) => [[x - 2.4, -16], [x + 0.6, -6], [x + 1.8, 4.4], [x + 0.6, 15], [x - 2.4, 25]];
      shape(ctx, [[53, -14], [53, 26], [78, 26], [78, -16]].map((p) => [...p, 1]), hgrad(ctx, 42, 62, ['rgba(222,158,34,0)', 'rgba(232,166,34,0.9)', '#e8a21e']), null);
      shape(ctx, [...tail(64.4), [80, 25, 1], [80, -16, 1]], hgrad(ctx, 62, 74, ['#e9e6da', '#f2f1ea', '#e6e8e6']), null);
      stroke(ctx, tail(63), '#3a200c', 2.6);
      glow(ctx, tail(60.8), 3, '120,60,10', 0.35);
      for (let i = 0; i < 15; i++) {
        const t = i / 14;
        const a = [48 + 4 * Math.abs(Math.sin(i * 2.3)), -0.4 + 11.4 * t];
        const b = [60, -5.6 + 20 * t];
        stroke(ctx, [a, b, [74, -12.4 + 33.6 * t]], 'rgba(90,60,24,0.34)', 0.38);
      }
    });
    // 顔: 口さきは うす紫の はいいろ、黒い おび、すぐ うしろの まっ白な おび
    within(ctx, body, () => {
      const black = [[-43.4, -39], [-47.2, -30], [-53.6, -17.6], [-60, -5.6], [-63.6, 3], [-64, 10], [-61, 17], [-55.4, 24], [-48.6, 31], [-41, 40], [-37.4, 40], [-41, 30], [-45, 18], [-46.4, 6], [-45, -8], [-41.4, -22], [-37.6, -34], [-38, -41]];
      const white = [[-40.6, -42], [-37.6, -40], [-34.6, -30], [-34.8, -20], [-37, -8], [-37.4, 3], [-36, 13], [-34, 22], [-31.6, 31], [-30, 41], [-34, 44], [-41, 38], [-45.4, 28], [-48, 16], [-48.4, 4], [-47, -9], [-43.8, -22], [-41.2, -33]];
      shape(ctx, [[-80, -30], [-44, -44], [-46, 10], [-38, 46], [-80, 40]].map((p) => [...p, 1]), lgrad(ctx, -76, 14, -50, 6, ['#6c6470', '#9a92a0', '#bdb7c2', '#cbc6cc']), null);
      haze(ctx, -62, 17, 12, 6, '236,232,236', 0.6); // あごの 下は 白っぽい
      shape(ctx, white, vgrad(ctx, -40, 42, ['#e9e6dc', '#ffffff', '#ffffff', '#f4efdc']), null);
      for (const n of [3, 4, 5]) glow(ctx, [[-35, -44], [-32, -24], [-34, -8], [-34.4, 4], [-32, 14]].slice(0, n), 3.6, '60,30,10', 0.14, 6); // 白い おびと 肩の さかいは 少し こい
      shape(ctx, white, vgrad(ctx, -40, 42, ['#e9e6dc', '#ffffff', '#ffffff', '#f4efdc']), null);
      shape(ctx, black, hgrad(ctx, -64, -40, ['#2c2024', '#171013', '#120d0f', '#1c1313']), null);
      glow(ctx, [[-52, -14], [-56.6, -4]], 4, '120,104,120', 0.2);
      // えらぶたの うしろの ふちは 白い おびの 中に うすく
      glow(ctx, [[-38.4, 0], [-37, 9], [-38.6, 18], [-42.4, 25]], 1.6, '120,110,96', 0.4);
      stroke(ctx, [[-75.8, 12.3], [-73.4, 12.1], [-71.4, 12.5]], 'rgba(40,28,34,0.85)', 0.6);
      disc(ctx, -65.8, 4.6, 0.55, 'rgba(50,40,50,0.6)');
    });
    softEdge(ctx, body, 9, 0.22, '60,24,0');
    within(ctx, body, () => haze(ctx, -8, -4, 40, 26, '255,240,180', 0.16));
    const edge = 'rgba(58,32,12,0.85)';
    rim(ctx, BF_FRONT, 0.8, 'rgba(44,32,36,0.85)', 0.6);
    rim(ctx, [...BF_BACK.slice(4), BF_TAIL[0]], 0.7, edge, 0.4);
    rim(ctx, BF_UNDER.slice(6), 0.75, edge, 0.5);
    rim(ctx, [BF_TAIL[12], ...BF_UNDER.slice(0, 8)], 0.7, edge, 0.4);
    stroke(ctx, BF_TAIL.slice(4, 9), 'rgba(120,112,96,0.8)', 0.5);
    for (const L of [BF_TAIL.slice(0, 5), BF_TAIL.slice(8)]) rim(ctx, L, 0.7, 'rgba(120,76,20,0.85)', 0.5);
    // はらびれ: おなかに そって うしろへ ながれる あざやかな きいろ
    softFin(ctx, [[-28, 39.8], [-19, 42.6]], [[1, 55], [2.4, 52.8], [0.6, 50], [-3, 48]], { fill: '#f8cc22', root: '240,196,54', rootW: 4, n: 7, spines: 1, ray: 'rgba(170,104,0,0.5)', rayW: 0.4, light: 'rgba(255,244,170,0.5)', edge: 'rgba(150,96,8,0.85)', edgeW: 0.5, from: 0.16 });
    // むなびれ: すきとおって すじだけ 見える。つけねに だいだいの しみ
    haze(ctx, -28.6, 15.4, 5.4, 5, '232,130,22', 0.75);
    softFin(ctx, [[-28.6, 10.8], [-28.4, 19]], [[-17, 2.4], [-9.6, 5.4], [-6.4, 13], [-8.4, 21], [-15.6, 25.4]], { fill: 'rgba(255,226,130,0.16)', n: 12, ray: 'rgba(92,50,10,0.4)', rayW: 0.36, light: 'rgba(255,240,190,0.28)', edge: 'rgba(110,64,16,0.4)', edgeW: 0.4, from: 0.14 });
    fishEye(ctx, -55.6, 5.6, 4.7, { iris: ['#6a5a52', '#46393a', '#2a2024'], pr: 0.66, socket: '90,80,96', socketA: 0.4, ring: 'rgba(120,106,112,0.75)' });
  },
};

// ---------- ルリスズメダイ ----------
// はかった 写真: 03（真横・ひれを ひらく）・04（頭の もよう・ひれの 先）・05（目の すじ と 黒い 点）。全長を 1 として、からだの 高さ 0.36、ひれを いれて 0.5、
// 目の まんなか 0.10・さしわたし 0.07、せびれ 0.24〜0.77（とげ 13本）、しりびれ 0.5〜0.77、尾の つけね 0.12、尾の 高さ 0.26。
// 日本の オスは 尾も 青い（オレンジの 尾は 外国の もの）。ナンヨウハギと まちがえない ように、黒い もようも きいろも 入れず、うろこの こまかい つぶだけで 見せる
const SD_TOP = [[-70, 0.6], [-68.9, -3.4], [-65.4, -8.6], [-59.4, -13.8], [-51, -18.4], [-41, -21.9], [-28, -24.4], [-14, -25.5], [0, -24.8], [13, -22], [25, -17.2], [34, -12.4], [41, -9.4], [48, -9], [56, -12.6], [62, -15.8], [66.4, -17.2]];
const SD_BOT = [[-69.6, 3], [-67.6, 7], [-62.6, 12], [-54.6, 17], [-44.6, 21], [-32, 24.2], [-18, 25.5], [-4, 25], [9, 22], [21, 17.6], [31, 13], [40, 9.8], [48, 9.4], [56, 12.6], [61.6, 15.6], [65.8, 16.8]];

const sapphireDevil = {
  group: 'perch', level: 2, similar: ['clownfish', 'fireGoby', 'mandarinfish'],
  box: [-72, -38, 73, 41],
  draw(ctx) {
    const F = frame(SD_TOP, SD_BOT, pose());
    const rear = [[70, -16.2], [72, -12.4], [71.8, -6.6], [70.2, -1.6], [70, 2], [71.4, 7], [71.6, 12], [69.4, 16]]; // 尾は まんなかが ごく 浅く へこむ
    const body = [...F.top, ...rear, ...F.bot.slice().reverse()];
    const edge = 'rgba(12,24,96,0.9)';
    // せびれ: 前は みじかい とげの ぎざぎざ、うしろは 三角に とがって 尾の つけねの 上まで のびる
    const dBase = along(SD_TOP, -36, 39, 28, 2.4);
    const dTip = [[-34.6, -25], [-30, -29.8], [-22, -33.4], [-11, -35.4], [1, -35], [12, -32.8], [22, -29.8], [32, -26.6], [42, -23], [51, -18.8], [57.4, -15], [51, -13.4], [45, -11]];
    softFin(ctx, dBase, dTip, { fill: hgrad(ctx, -40, 56, ['#2fa4fc', '#2a98fa', '#2486f4', '#1c66dc', '#154aae']), root: '30,124,244', rootW: 5, n: 27, spines: 13, notch: 0.24, ray: 'rgba(8,24,110,0.5)', rayW: 0.42, light: 'rgba(110,206,255,0.5)', edge: 'rgba(12,26,104,0.9)', edgeW: 0.65 });
    // しりびれ・はらびれ
    const aBase = along(SD_BOT, 2, 38, 18, -2.4);
    const aTip = [[4, 27.4], [9, 31], [17, 33.2], [28, 33], [40, 30.8], [51.6, 27.4], [49.4, 22], [46, 16.4], [43, 12]];
    softFin(ctx, aBase, aTip, { fill: hgrad(ctx, 0, 50, ['#40b0fc', '#2f9af8', '#2276e6', '#184eb8']), root: '30,124,244', rootW: 5, n: 18, ray: 'rgba(8,24,110,0.45)', rayW: 0.42, light: 'rgba(120,214,255,0.45)', edge: 'rgba(12,26,104,0.9)', edgeW: 0.6 });
    softFin(ctx, [[-31, 21.6], [-21, 23.4]], [[-10.6, 41], [-9.8, 37], [-10.4, 32], [-13.4, 27.6]], { fill: '#46b0fc', root: '34,130,244', rootW: 5, n: 8, spines: 1, ray: 'rgba(8,24,110,0.45)', rayW: 0.4, light: 'rgba(150,226,255,0.5)', edge: 'rgba(12,26,104,0.85)', edgeW: 0.55 });

    shape(ctx, body, vgrad(ctx, -26, 26, ['#1b63e4', '#1f82f8', '#229eff', '#26aaff', '#2094fc', '#1f7cf2', '#1c62de']), null);
    within(ctx, body, () => {
      haze(ctx, -20, -8, 46, 13, '120,226,255', 0.6); // ぬれた うろこの かがやき
      haze(ctx, 22, 2, 30, 10, '70,170,255', 0.3);
      haze(ctx, 16, 20, 40, 12, '18,40,170', 0.4);
      ctx.fillStyle = hgrad(ctx, 30, 72, ['rgba(26,92,220,0)', 'rgba(24,84,208,0.4)', 'rgba(18,60,176,0.75)']);
      ctx.fillRect(30, -20, 44, 40);
    });
    // うろこの あみめと、うろこ 1まいごとの うすい 点（うしろへ いくほど はっきり）
    const skinClip = [[-40, -40], [50, -40], [56, -4], [57, 3], [50, 40], [-46, 40], [-42, 18], [-37, 8], [-37, -4], [-42, -14], [-50, -20]].map((p) => [...p, 1]);
    within(ctx, body, () => {
      scaleRows(ctx, skinClip, F.at, { x0: -52, x1: 56, rows: 15, size: 3.7, rgb: '8,30,140', a: 0.4, light: null, width: 0.42, seed: 2041, drop: 0.05, taper: (x) => (x < 8 ? 1 : 1 - (x - 8) * 0.0115) });
      const rnd = seeded(2042);
      ctx.fillStyle = 'rgba(178,230,255,0.7)';
      ctx.beginPath();
      for (let j = 3; j < 15; j++) for (let x = -30 + (j % 2) * 1.85; x < 44; x += 3.7) {
        const k = (x + 34) / 60 + (j - 9) * 0.05;
        if (rnd() > k) continue;
        const [px, py] = F.at(x + rnd() * 0.5, (j + 0.5) / 15);
        const q = 0.24 + rnd() * 0.2;
        ctx.moveTo(px + q, py);
        ctx.arc(px, py, q, 0, PI * 2);
      }
      ctx.fill();
      // えらの うしろの 上がわ: こまかい 黒い 点（うろこの ならびに そう。大きさは ばらばら）
      ctx.fillStyle = '#071040';
      ctx.beginPath();
      for (let j = 2; j < 9; j++) for (let x = -36 + (j % 2) * 1.85; x < -4; x += 3.7) {
        const [px, py] = F.at(x + (rnd() - 0.5) * 0.7, (j + 0.5) / 15);
        const q = (0.7 + rnd() * 0.28) * Math.max(0, 1 - Math.hypot((x + 32) / 30, (j - 4.4) / 5.4) ** 2);
        if (q < 0.3) continue;
        ctx.moveTo(px + q, py);
        ctx.ellipse(px, py, q, q * 0.88, 0.3, 0, PI * 2);
      }
      ctx.fill();
      // 尾の すじ
      for (let i = 0; i < 15; i++) {
        const t = i / 14;
        const a = [44 + 3 * Math.abs(Math.sin(i * 2.1)), -7.6 + 15.4 * t];
        const m = [57, -11 + 22 * t];
        stroke(ctx, [a, m, [72, -17 + 33 * t]], 'rgba(6,22,104,0.5)', 0.42);
        if (i < 14) stroke(ctx, [[52, -8.6 + 17.6 * (t + 0.035)], [71, -16 + 33 * (t + 0.035)]], 'rgba(110,200,255,0.4)', 0.55);
      }
    });
    within(ctx, body, () => {
      // 頭: えらぶた・ほおの うすい 線・目を とおる 黒い すじ
      const gill = [[-41.6, -12.6], [-37.4, -4.6], [-36.4, 3.4], [-38.4, 11], [-43.6, 17.4], [-51, 19]];
      glow(ctx, gill, 4.4, '8,24,120', 0.55);
      stroke(ctx, gill.map(([x, y]) => [x - 1.1, y]), 'rgba(130,216,255,0.5)', 0.6);
      for (const l of [[[-65, 3.6], [-59, 5.6], [-52, 5], [-46.6, 1.4]], [[-63.6, 7], [-57, 10], [-49.6, 9.4], [-43.4, 5]], [[-58.6, 12], [-52, 13.8], [-46, 12.2]]]) {
        glow(ctx, l, 2, '10,50,170', 0.3);
        stroke(ctx, l, 'rgba(136,224,255,0.5)', 0.55);
      }
      const band = [[-69.6, -0.8], [-65.6, -2.8], [-60, -4.6], [-55.6, -5.2], [-50, -5.6], [-45.4, -6.6], [-41.6, -8.4]];
      shape(ctx, snake(band, [1.7, 2.2, 2.4, 2.4, 2.2, 1.7, 0.7], 30).outline, '#060c30', null);
      for (const [x, y, q] of [[-38.4, -9.4, 0.95], [-34.8, -10.4, 0.85]]) disc(ctx, x, y, q, '#071040');
      stroke(ctx, [[-70, 1.2], [-67.8, 1.3], [-66, 1.9]], 'rgba(4,10,50,0.85)', 0.65); // 口
            disc(ctx, -65.6, -4.9, 0.45, '#081048');
    });
    softEdge(ctx, body, 6, 0.3, '6,14,90');
    rim(ctx, F.T.filter(([x]) => x <= -34), 0.8, edge, 0.5);
    rim(ctx, F.T.filter(([x]) => x >= 37), 0.75, edge, 0.3);
    rim(ctx, F.B.filter(([x]) => x <= 5), 0.75, edge, 0.5);
    rim(ctx, F.B.filter(([x]) => x >= 36), 0.75, edge, 0.3);
    stroke(ctx, [F.top[69], ...rear, F.bot[69]], edge, 0.8);
    stroke(ctx, [F.top[1], F.top[0], F.bot[0], F.bot[1]], edge, 0.8);
    // むなびれ: すきとおる 青。つけねだけ すこし こい
    softFin(ctx, [[-34.4, 3.4], [-33.6, 11]], [[-20, 0.6], [-9.6, 3], [-5.4, 7.6], [-8, 12.6], [-17, 16.6]], { fill: 'rgba(60,150,246,0.42)', n: 13, ray: 'rgba(8,28,130,0.5)', rayW: 0.38, light: 'rgba(170,232,255,0.4)', edge: 'rgba(8,28,130,0.55)', edgeW: 0.45, from: 0.08 });
    fishEye(ctx, -56, -5, 4.7, { iris: ['#1c3f86', '#2f86e0', '#6fd0ff'], pr: 0.6, socket: '8,20,110', socketA: 0.4, ring: 'rgba(8,20,90,0.8)' });
  },
};

// ---------- ハタタテハゼ ----------
// はかった 写真: 04（真横・比）・10（色と 旗）・01（うしろの ひれを ひらく）・05（かお）。全長を 1 として、からだの 高さ 0.19（頭から 尾の つけねまで ほぼ 同じ）、
// 目の まんなか 0.10・さしわたし 0.07、旗の つけね 0.28・長さ 0.5、うしろの せびれと しりびれ 0.46〜0.86、はらびれ 0.17、尾の 高さ 0.17。
// 海の そこの すこし 上に うかぶ すがた。頭を すこし 上げる。下に ひくい 砂と 小石だけを おく（はなれて いる ことが わかる ように）
const FG_TOP = [[0, -1], [1.4, -4.4], [4.6, -8.4], [10, -11.8], [18, -13.8], [30, -14.6], [46, -15], [62, -15], [80, -14.4], [98, -13], [114, -11.4], [126, -10.6], [134, -11.4], [143, -13.2], [150, -13.6]];
const FG_BOT = [[0.6, 2.2], [3.4, 5.4], [8, 8.4], [16, 11.2], [27, 13.2], [42, 14.4], [60, 14.8], [80, 14.4], [98, 13], [114, 11.4], [126, 10.6], [134, 11.4], [143, 13.2], [149, 13.8]];

const fireGoby = {
  group: 'goby', level: 3, similar: ['mudskipper', 'mandarinfish', 'clownfish'],
  box: [-80, -74, 80, 54],
  draw(ctx) {
    const put = pose({ cx: 76, deg: 9, x: 0, y: 2, bend: (x) => (x > 60 ? 5 * ((x - 60) / 95) ** 2 : 0) });
    const F = frame(FG_TOP, FG_BOT, put);
    const P = put;
    const rear = P([[154, -10.4], [156, -5], [156.4, 0.4], [155.8, 6], [153.6, 11]]);
    const body = [...F.top, ...rear, ...F.bot.slice().reverse()];
    const hx = (stops) => lgrad(ctx, ...P.at([0, 0]), ...P.at([156, 0]), stops);
    // 砂と 小石（ひくく うすく。からだとは はなす）
    const rnd = seeded(2051);
    const sand = [[-66, 52.4], [-54, 50.6], [-42, 49.8], [-28, 50.4], [-12, 49.2], [2, 50], [14, 49], [30, 49.6], [44, 51.2], [54, 52.6], [36, 53.4], [6, 54], [-26, 54], [-52, 53.4]];
    shape(ctx, sand, hgrad(ctx, -66, 54, ['rgba(222,208,178,0)', '#dfd1b2', '#e6dac0', '#dfd1b2', 'rgba(222,208,178,0)']), null);
    within(ctx, sand, () => { for (let i = 0; i < 60; i++) disc(ctx, -52 + rnd() * 94, 50 + rnd() * 3.6, 0.22 + rnd() * 0.2, i % 2 ? 'rgba(128,104,76,0.5)' : 'rgba(255,255,255,0.6)'); });
    for (const [x, y, q, c] of [[-41, 50.4, 2.8, '#cbb6ae'], [-35.4, 51.4, 1.7, '#b8a59a'], [17, 50.4, 2, '#c9b8a4'], [22.6, 50.6, 3.2, '#c2a9a6'], [29, 51.6, 1.5, '#bfae96'], [-9, 51.4, 1.3, '#bfae96']]) {
      const pts = Array.from({ length: 8 }, (_, i) => [x + Math.cos((i / 8) * PI * 2) * q * (0.85 + rnd() * 0.4), y + Math.sin((i / 8) * PI * 2) * q * 0.62 * (0.85 + rnd() * 0.4)]);
      shape(ctx, pts, lgrad(ctx, x - q, y - q, x + q, y + q, ['#efe4da', c, '#94837a']), 'rgba(110,94,84,0.6)', 0.35);
    }

    // むこうがわの はらびれ
    const pelvic = (dx, fill) => softFin(ctx, P([[25 + dx, 11.4], [30 + dx, 12.6]]), P([[31 + dx, 29], [36.4 + dx, 37.6], [36.6 + dx, 30], [35 + dx, 21]]), { fill, root: '238,240,232', rootW: 3.4, n: 6, ray: 'rgba(110,130,110,0.45)', rayW: 0.35, light: 'rgba(255,255,255,0.4)', edge: 'rgba(122,136,122,0.85)', edgeW: 0.45 });
    pelvic(5, '#d3ddcc');

    // うしろの せびれ・しりびれ: 上下で むかいあう ひくく 長い ひれ。だいだい → こい 赤で、まんなかに オリーブいろの すじ
    const long = (line, x0, x1, dir, stops, hs) => {
      const base = along(line, x0, x1, 24, -dir * 2.2);
      const tip = base.map(([x, y], i) => [x + 2 + i * 0.34, y + dir * (2.2 + edgeY(hs, i / 23))]);
      softFin(ctx, P(base), P(tip), {
        fill: lgrad(ctx, ...P.at([x0, 0]), ...P.at([x1 + 8, 0]), stops), n: 26, ray: 'rgba(110,30,6,0.32)', rayW: 0.4, light: 'rgba(255,226,150,0.28)', edge: 'rgba(104,24,10,0.85)', edgeW: 0.6,
        over: (B, T) => {
          const mid = B.map((b, i) => mix(b, T[i], 0.62));
          stroke(ctx, mid.slice(5), 'rgba(54,40,20,0.7)', 0.95);
          stroke(ctx, T, 'rgba(120,20,8,0.5)', 1.6);
        },
      });
    };
    long(FG_TOP, 73, 133, -1, ['#f3dcae', '#f4a657', '#ea6a2a', '#c4381a', '#7a1a12'], [[0, 1.6], [0.12, 7.4], [0.4, 10.4], [0.75, 10.8], [0.92, 9.4], [1, 5.4]]);
    long(FG_BOT, 71, 132, 1, ['#f6d79a', '#f2ac3e', '#ea7a28', '#c8431c', '#7a1a12'], [[0, 1.6], [0.12, 7], [0.4, 9.8], [0.75, 10], [0.92, 8.8], [1, 5]]);

    // 旗: まえの せびれの 前の すじが 1本に まとまって 長く のび、うしろへ しなう。うしろの 低い ところは うすい つぶつぶ
    const front = [[43, -13], [45.6, -24], [50, -37], [57, -50.4], [66.4, -62.4], [77, -71.6], [87.6, -78]];
    const back = [[87.6, -78, 1], [76.4, -69.4], [67.6, -59.4], [60.6, -47.6], [56.8, -36], [56.2, -26], [59.4, -21.4], [65, -20.4], [70.4, -19.4], [71.6, -14.6], [70, -12.6]];
    const flag = P([...front.slice(0, -1), ...back]);
    shape(ctx, flag, lgrad(ctx, ...P.at([46, -14]), ...P.at([84, -76]), ['#eef0ea', '#e9efdf', '#eef2e6', '#f6f8f2']), null);
    within(ctx, flag, () => {
      glow(ctx, P(along(FG_TOP, 40, 74, 10, 0)), 6, '240,240,236', 0.9);
      for (let i = 0; i < 6; i++) stroke(ctx, P([[46 + i * 2.6, -14], [48.6 + i * 1.8, -30 + i], [56 + i * 0.9, -47 + i * 1.6], [70 + i * 0.5, -65 + i * 1.2]]), 'rgba(120,140,120,0.35)', 0.4);
      for (let i = 0; i < 5; i++) stroke(ctx, P([[60 + i * 2.6, -13], [62.4 + i * 2.6, -22]]), 'rgba(120,140,120,0.4)', 0.4);
      for (const [x, y] of [[58, -18.4], [60.6, -17], [62, -19.4], [64.4, -17.6], [66.6, -19], [68.4, -17], [57, -21.4], [55, -18], [53.6, -21.4], [56.2, -24.6], [53, -25.6]]) disc(ctx, ...P.at([x, y]), 0.5, 'rgba(196,186,120,0.9)');
    });
    stroke(ctx, flag.slice(6, 16), 'rgba(110,126,112,0.8)', 0.55);
    shape(ctx, snake(P(front), [1.2, 1.4, 1.3, 1.1, 0.9, 0.7, 0.3], 40).outline, 'rgba(142,52,34,0.95)', null); // 前の ふちは 赤ちゃいろ
    stroke(ctx, P(front.map(([x, y]) => [x + 1.4, y + 0.6])).slice(0, 5), 'rgba(170,150,214,0.45)', 0.7);

    // からだ: かおは きいろ、前は 白、まんなかで とけて だいだい → 赤 → くらい 赤
    shape(ctx, body, hx(['#d3d45c', '#dfe08a', '#f0f0de', '#f5f4f3', '#f5f2f4', '#f7efec', '#f9dfcc', '#f6b182', '#ee7a3c', '#dc4a1e', '#b42a16', '#7c1812', '#5a1210', '#6e1712', '#8a2016', '#7a1a14']), null);
    within(ctx, body, () => {
      haze(ctx, ...P.at([4, -2]), 16, 13, '196,206,60', 0.42); // 口もと・ほおの きいろ
      glow(ctx, F.line(0.03, 26, 70), 6, '150,150,176', 0.32);
      glow(ctx, F.line(0.97, 24, 74), 8, '150,146,170', 0.4); // 白い おなかも まるく 見える ように 下は すこし 紫の かげ
      glow(ctx, F.line(0.98, 84, 128), 6, '90,10,6', 0.4);
      for (const [a, b] of [[76, 100], [82, 110], [88, 120]]) glow(ctx, F.line(0.3, a, b), 6, '255,196,140', 0.08, 8);
      // あたまの 上の むらさきの 線
      shape(ctx, snake(F.line(0.035, 8, 41), [0.5, 1.8, 2.1, 1.9, 1.3, 0.5], 30).outline, 'rgba(156,126,208,0.78)', null);
    });
    scaleRows(ctx, body, F.at, { x0: 44, x1: 130, rows: 15, size: 2.5, rgb: '96,40,30', a: 0.15, width: 0.24, seed: 2052, drop: 0.25 });
    within(ctx, body, () => {
      // 尾: くらい 赤に 黒っぽい すじが 2本、うしろへ ひらく
      for (let i = 0; i < 13; i++) {
        const t = i / 12;
        stroke(ctx, P([[128 + 5 * Math.abs(Math.sin(i * 2.2)), -9 + 18 * t], [143, -11.4 + 23 * t], [157, -13 + 26.4 * t]]), i % 2 ? 'rgba(226,92,50,0.34)' : 'rgba(40,6,6,0.4)', 0.45);
      }
      for (const L of [[[126, -8], [138, -8.4], [150, -9.6], [157, -10.4]], [[126, 8], [138, 8.2], [150, 9.4], [157, 10.2]]]) shape(ctx, snake(P(L), [0.4, 2, 2.4, 2], 20).outline, 'rgba(28,10,10,0.72)', null);
      // えらぶた・ほお
      const gill = P([[31, -7.6], [34, -1.6], [33.6, 5], [29.6, 9.8], [23.6, 11.6]]);
      glow(ctx, gill, 2.8, '140,130,150', 0.5);
      stroke(ctx, P([[30, -7], [32.8, -1.4], [32.4, 4.8], [28.8, 9]]), 'rgba(255,255,255,0.75)', 0.6);
      glow(ctx, P([[20.4, 3], [18, 6.4], [13, 8.4]]), 2, '150,150,90', 0.3);
      for (const [x, y] of [[24, -2], [26.4, 0.4], [25, 2.6], [28, -4], [22.8, 5.6]]) disc(ctx, ...P.at([x, y]), 0.45, 'rgba(168,130,206,0.65)');
      // 口: 小さく 上を むく
      stroke(ctx, P([[0.4, -0.9], [3, 0.8], [6, 2.2]]), 'rgba(96,92,30,0.95)', 0.75);
      stroke(ctx, P([[2, 3], [4.8, 4.4]]), 'rgba(120,116,40,0.5)', 0.5);
      disc(ctx, ...P.at([5.4, -5.4]), 0.5, 'rgba(100,96,40,0.7)');
    });
    softEdge(ctx, body, 5, 0.2, '60,40,60');
    const edges = (L, a, b) => P(L.filter(([x]) => x >= a && x <= b));
    const pale = 'rgba(120,114,120,0.9)';
    rim(ctx, edges(FG_TOP, 0, 46), 0.75, 'rgba(110,108,84,0.9)', 0.5);
    rim(ctx, edges(FG_BOT, 0, 74), 0.75, pale, 0.5);
    rim(ctx, edges(FG_TOP, 126, 150), 0.7, 'rgba(60,10,8,0.9)', 0.3);
    rim(ctx, edges(FG_BOT, 126, 149), 0.7, 'rgba(60,10,8,0.9)', 0.3);
    stroke(ctx, [F.top[69], ...rear, F.bot[69]], 'rgba(48,8,8,0.9)', 0.75);
    stroke(ctx, [F.top[2], F.top[0], F.bot[0], F.bot[2]], 'rgba(110,108,60,0.9)', 0.75);
    pelvic(0, '#eef2e4');
    softFin(ctx, P([[37, -1.4], [37.4, 5.6]]), P([[49, -5.4], [58, -1.6], [61, 4], [57.6, 9.6], [49, 12]]), { fill: 'rgba(255,255,255,0.3)', n: 12, ray: 'rgba(120,120,140,0.42)', rayW: 0.35, light: 'rgba(255,255,255,0.5)', edge: 'rgba(130,130,150,0.5)', edgeW: 0.4, from: 0.1 });
    const [ex, ey] = P.at([15.4, -3.6]);
    fishEye(ctx, ex, ey, 5.3, { iris: ['#cfd2e6', '#bdb2de', '#7a68a8'], pr: 0.6, socket: '120,120,70', socketA: 0.3, ring: 'rgba(70,60,90,0.8)' });
  },
};

// ---------- ツバメウオ ----------
// はかった 写真: 05（右の 大きい 1ぴき。真横）・12（真横・おび）・03（黒い もん・はらびれ）。尾を のぞいた 長さを 1 として、ひれを いれた 高さ 1.3（全長と ほぼ 同じ）、
// 目の まんなか 0.13・さしわたし 0.07、口は 高さの 下から 4わり、尾の つけね 0.14・高さ 0.5・長さ 0.29、はらびれ 0.4。
// せびれは おでこから まっすぐ つづいて 上がり、うしろよりの まるい てっぺんから 尾の つけねへ すとんと おちる（三角の ツノダシ・長まるの イシダイとの ちがい）
const LB_FACE = [[-73.6, 16.4], [-75, 13.6], [-74.8, 10.6], [-74.4, 4], [-72.6, -5], [-68.8, -16], [-62.4, -27.4], [-53.4, -38.4], [-42, -48.2]];
const LB_BACK = [[-29, -57], [-15.4, -65], [-2, -72], [10, -77], [20, -79], [28, -76], [33.4, -67.6], [36.4, -55], [37.8, -41], [37.4, -28], [36.2, -18], [35.4, -10.4]];
const LB_TAIL = [[36, -8, 1], [41, -8], [48, -11], [57, -17.6], [66, -25], [72.6, -31.6, 1], [70.4, -19], [69.4, -7], [69.6, 6], [71, 18], [72, 30.4, 1], [64, 23.6], [55, 17.4], [47.6, 13], [41, 11], [36, 11.2, 1]];
const LB_UNDER = [[36.6, 15.4], [39.6, 26], [43.4, 39], [45, 51], [43.6, 60.4], [38, 65.6], [29, 66.4], [17, 63.8], [4, 59], [-9, 53], [-22, 48], [-34, 43.6], [-46, 38], [-57, 31.4], [-66, 24.6], [-72.2, 19]];
// うろこの ある からだ（ひれを のぞいた まるい ところ）の ふち。ここから 外は ひれの すじに なる
const LB_CORE = [[-36, -44], [-20, -50], [-4, -51], [12, -46], [25, -33], [33, -17], [36, 1], [33, 18], [24, 34], [10, 46], [-6, 51]];

const longfinBatfish = {
  group: 'perch', level: 3, similar: ['moorishidol', 'emperorAngelfish', 'barredKnifejaw'],
  box: [-77, -81, 75, 77],
  draw(ctx) {
    const body = [...LB_FACE, ...LB_BACK, ...LB_TAIL, ...LB_UNDER];
    const edge = 'rgba(44,38,32,0.9)';
    // むこうがわの はらびれ
    const pelvic = (spine, w, rgb, a) => blade(ctx, spine, w, { rgb, ray: 'rgba(150,92,0,0.4)', edge: `rgba(126,82,8,${a})` });
    pelvic([[-34, 30], [-29.8, 47], [-25.6, 59], [-21.4, 68], [-17.6, 76]], [8, 11, 9.6, 6, 0.3], '208,152,24', 0.85);

    shape(ctx, body, vgrad(ctx, -80, 67, ['#7f786c', '#988f80', '#ada494', '#c0b8a8', '#cdc6b7', '#d3ccbe', '#c9c0ae', '#aea48f', '#8f8570']), null);
    within(ctx, body, () => {
      haze(ctx, -30, 0, 40, 38, '244,240,230', 0.42); // 銀いろの てり
      haze(ctx, 14, 6, 30, 34, '236,230,216', 0.24);
      // ひれは ふちへ むかって こく なる
      const T = resample(LB_BACK.slice(0), 40);
      const U = resample([LB_TAIL[15], ...LB_UNDER.slice(0, 10)], 40);
      for (const L of [T, U]) glow(ctx, L, 34, '0,0,0', 0.42, 16); // 黒を 重ねる（茶色を うすく 何度も 重ねると 色が ずれて 赤っぽく なった）
      // たての おび（ふちは ぼける）。1本めは 目を、2本めは むなびれの つけねを とおる。3本めは ひろく うすい
      const bar = (line, w, a) => {
        const L = resample(line, 24);
        const n = 14;
        for (let i = 1; i <= n; i++) shape(ctx, snake(L, w.map((v) => v * (0.62 + (0.62 * i) / n)), 26).outline, `rgba(0,0,0,${(a / n).toFixed(4)})`, null);
      };
      bar([[14, -70], [7, -54], [3, -30], [2, 0], [5, 28], [12, 56]], [20, 23, 24, 23, 20, 17], 0.3);
      bar([[-20, -66], [-26, -48], [-30, -24], [-31, 0], [-30, 22], [-26, 50]], [18, 18, 17.6, 16.4, 14.4, 11], 0.66);
      bar([[-46, -48], [-53, -30], [-57.4, -12], [-58.6, 4], [-56.6, 16], [-51, 34]], [8, 10, 11.4, 11, 9.4, 7], 0.66);
    });
    // うろこは とても こまかい。からだの まるい ところだけ
    const core = [...LB_CORE, [-24, 45], [-40, 34], [-45, 14], [-44, -8], [-44, -28]];
    const grid = (x, v) => [x, -54 + 108 * v + Math.sin(((x + 45) / 82) * PI) * 5 * (2 * v - 1)];
    scaleRows(ctx, core, grid, { x0: -46, x1: 37, rows: 38, size: 2.9, rgb: '60,52,44', a: 0.24, width: 0.26, seed: 2061, drop: 0.16 });
    within(ctx, body, () => {
      // ひれの すじ: からだの ふちから おうぎに ひろがる。長さと こさは 少しずつ かえる
      const D = resample(LB_BACK, 46);
      const A = resample([LB_TAIL[15], ...LB_UNDER.slice(0, 11)], 40);
      const C = resample(LB_CORE, 90);
      const near = (L, i0, i1) => L.forEach((p, i) => {
        const q = C[Math.round(i0 + ((i1 - i0) * i) / (L.length - 1))];
        const a = mix(q, p, 0.05 + 0.1 * Math.abs(Math.sin(i * 2.3)));
        const m = mix(a, p, 0.5);
        stroke(ctx, [a, [m[0] - (p[1] - a[1]) * 0.05, m[1] + (p[0] - a[0]) * 0.05], p], `rgba(40,34,28,${(0.2 + 0.1 * Math.abs(Math.sin(i * 1.3))).toFixed(2)})`, 0.42);
      });
      near(D, 2, 48);
      near(A, 51, 88);
      glow(ctx, LB_CORE.slice(1), 9, '0,0,0', 0.05); // からだと ひれの さかいは ごく うすい かげだけ
      // 尾の すじ
      ctx.fillStyle = hgrad(ctx, 40, 72, ['rgba(90,80,66,0)', 'rgba(90,80,66,0.3)', 'rgba(70,62,50,0.55)']);
      ctx.fillRect(40, -34, 34, 68);
      for (let i = 0; i < 17; i++) {
        const t = i / 16;
        stroke(ctx, [[41 + 4 * Math.abs(Math.sin(i * 2.2)), -7 + 17 * t], [55, -14.6 + 30 * t], [72, -30.6 + 60 * t]], 'rgba(44,38,30,0.36)', 0.42);
        if (i < 16) stroke(ctx, [[52, -10 + 22 * (t + 0.03)], [70, -28 + 57 * (t + 0.03)]], 'rgba(240,232,206,0.22)', 0.5);
      }
      // ひれの 黒い ふち（細く）
      for (const e of [LB_BACK, [LB_TAIL[15], ...LB_UNDER.slice(0, 9)]]) {
        const W = resample(e, 44);
        shape(ctx, snake(W, W.map((_, i) => 2.4 * Math.min(1, 0.05 + Math.min(i / 18, (43 - i) / 6))), 44).outline, '#26201a', null);
      }
      // えらぶた・ほお
      const gill = [[-45.6, -8], [-42.4, 0], [-42, 9], [-45, 17.4], [-51, 22.6]];
      glow(ctx, gill, 3.6, '40,34,28', 0.5);
      stroke(ctx, gill.map(([x, y]) => [x - 1.3, y]), 'rgba(250,246,234,0.4)', 0.7);
      glow(ctx, [[-52, 8], [-54.4, 14], [-60, 17.4]], 2.4, '60,52,44', 0.24);
      // 口: 小さく 低い ところに ある。くちびるは 白っぽい
      haze(ctx, -72, 13.4, 6, 4.4, '246,240,230', 0.8);
      stroke(ctx, [[-75, 13.2], [-72.6, 12.9], [-70.4, 13]], 'rgba(60,46,40,0.9)', 0.7);
      stroke(ctx, [[-73.4, 16], [-70.6, 16.2], [-68.4, 15.6]], 'rgba(90,76,64,0.45)', 0.5);
      for (const [x, y] of [[-68.4, 0.4], [-67.4, -1.6]]) disc(ctx, x, y, 0.55, 'rgba(50,42,36,0.75)');
    });
    softEdge(ctx, body, 8, 0.24, '40,32,24');
    rim(ctx, LB_FACE, 0.85, edge, 0.6);
    rim(ctx, [LB_FACE[8], ...LB_BACK], 0.75, edge, 0.4);
    rim(ctx, [LB_TAIL[15], ...LB_UNDER, LB_FACE[0]], 0.8, edge, 0.5);
    for (const L of [LB_TAIL.slice(0, 6), LB_TAIL.slice(10)]) rim(ctx, L, 0.75, edge, 0.4);
    stroke(ctx, LB_TAIL.slice(5, 11), 'rgba(40,34,28,0.85)', 0.8);
    // 黒い もん（この 魚の しるし）: むなびれの 下、はらびれの つけねの うしろ。大きさは 目と 同じ くらいで、ふちは すこし ぎざぎざ
    const spot = [[-25, 31], [-23.4, 27.8], [-20.6, 27], [-17.4, 26], [-14, 26.8], [-12.8, 29.6], [-14.2, 32.4], [-17.4, 33.6], [-20.6, 35.4], [-24, 34]];
    for (let i = 1; i <= 6; i++) shape(ctx, spot, null, 'rgba(20,16,14,0.1)', i * 0.5);
    shape(ctx, spot, '#15110f', null);
    pelvic([[-39, 26], [-29.6, 44], [-19.4, 56], [-8.6, 64.6], [3.6, 71.4]], [8, 11.6, 10.6, 6.8, 0.3], '243,190,28', 0.9);
    // むなびれ: 小さく まるい。すきとおる きいろ
    softFin(ctx, [[-33.4, 5.6], [-32.6, 14.6]], [[-21, 1.6], [-13, 4.4], [-10, 10.4], [-13.4, 16], [-21.6, 18.4]], { fill: lgrad(ctx, -34, 8, -13, 12, ['rgba(196,168,92,0)', 'rgba(200,172,96,0.55)', 'rgba(204,180,110,0.55)']), n: 14, ray: 'rgba(64,50,22,0.32)', rayW: 0.36, light: 'rgba(255,244,200,0.22)', edge: 'rgba(84,66,30,0.5)', edgeW: 0.45, from: 0.2 });
    fishEye(ctx, -58.6, 1.4, 4.5, { iris: ['#c8b27c', '#96825a', '#4c4032'], pr: 0.58, socket: '24,18,14', socketA: 0.35 });
  },
};

// 2まいめ: ちいさい ころ。写真 14（まんなかの 1ぴき）で はかった 比: ひれを いれた 高さは 体の 長さの 約 4ばい、せびれの はばは 高さの 0.15、しりびれは うしろななめ下へ、
// はらびれは 高さの 0.33 の 細い おび。体は こげちゃで、うすい ピンクがかった たての おびが 2〜3本、ひれの 前の ふちは だいだいいろ。尾は すきとおって めだたない
const LY_BEND = (list) => list.map(([x, y]) => [x + 15 * (Math.max(0, -y - 24) / 70) ** 2, y]); // せびれは 先ほど うしろへ しなう（まっすぐ 立てると 指に 見えた）
const LY_BODY = LY_BEND([[-19, 5], [-18.6, 1], [-17, -8], [-14.6, -20], [-12, -34], [-9.6, -50], [-7.6, -66], [-5, -79], [-1.4, -89], [3.4, -93.6], [8.6, -92], [12, -84], [13, -74], [14.4, -63], [14, -52], [15.4, -41], [15, -30], [16, -18], [17.4, -7],
  [18, 6], [21.4, 16], [28, 27], [36, 38.4], [43.4, 47], [47, 53.4], [44.4, 57.4], [37, 56], [28.6, 49.4], [20, 40.6], [12, 30.6], [5, 23], [-1.6, 18.8], [-8, 17], [-14, 13.6], [-18, 9]]);
const young = {
  box: [-23, -96, 52, 68],
  draw(ctx) {
    const edge = 'rgba(28,18,14,0.9)';
    // 尾: すきとおる 小さな うちわ
    softFin(ctx, [[16, -7], [16.4, 6]], [[27, -11.6], [31, -9.6], [32.6, -2], [32, 6], [28, 11]], { fill: 'rgba(206,202,192,0.3)', root: '60,46,40', rootW: 2.6, n: 11, ray: 'rgba(120,110,100,0.4)', rayW: 0.3, edge: 'rgba(130,122,114,0.45)', edgeW: 0.35 });
    const strap = (spine, w, rgb) => blade(ctx, spine, w, { rgb, ray: 'rgba(196,140,104,0.22)', edge, edgeW: 0.55, front: 'rgba(196,112,58,0.85)' });
    strap([[-9, 0], [-1.6, 21], [9, 40], [20, 53], [30, 62.6]], [7, 6.6, 6, 5, 2.4, 0.4], '62,48,42');
    shape(ctx, LY_BODY, lgrad(ctx, -14, 0, 20, 6, ['#4a382f', '#3a2b25', '#2b201b', '#241a16']), null);
    within(ctx, LY_BODY, () => {
      // うすい おび: 目の うしろ・わきばら（せびれと しりびれの 中まで のびて きえる）
      const stripe = (line, w, a) => {
        const L = resample(LY_BEND(line), 40);
        for (let i = 1; i <= 10; i++) shape(ctx, snake(L, w.map((v) => v * (0.5 + 0.07 * i)), 40).outline, `rgba(220,184,164,${a / 10})`, null);
      };
      stripe([[-9.4, -30], [-10.4, -18], [-10.6, -4], [-9.4, 8], [-7.4, 16]], [0.6, 2.6, 3, 2.8, 1.4], 1.5);
      stripe([[1.4, -84], [0.6, -66], [0, -48], [0.4, -30], [1.6, -12], [3.4, 4], [7.4, 18], [15, 31], [26, 44]], [0.6, 3, 5, 7, 8.4, 8, 6, 3.4, 0.6], 1.6);
      // 口もとも うすい
      haze(ctx, -18.6, 6, 5, 4, '214,180,160', 0.7);
      // ひれの すじ
      const T = resample(LY_BODY.slice(7, 20), 30);
      T.forEach(([x, y], i) => stroke(ctx, [[x - 8 - 2 * Math.sin(i * 2.1), y + 8], [x - 4, y + 3.4], [x, y]], 'rgba(160,120,98,0.24)', 0.4));
      for (let i = 0; i < 12; i++) stroke(ctx, [[17 + i * 1.7, 19 + i * 2.5], [22 + i * 1.8, 22.6 + i * 2.6], [27 + i * 1.9, 24 + i * 2.7]], 'rgba(150,110,90,0.22)', 0.4);
      // 前の ふちは だいだいいろ
      for (const L of [LY_BODY.slice(3, 10), LY_BODY.slice(27, 35)]) shape(ctx, snake(L, [0.4, 1.6, 2, 1.8, 1.2, 0.3], 30).outline, 'rgba(206,120,62,0.8)', null);
      // えらぶた・口
      glow(ctx, [[-8.6, -2], [-7, 3], [-7.8, 8], [-10.4, 11.4]], 1.8, '0,0,0', 0.4);
      stroke(ctx, [[-19, 5.4], [-17.4, 5.2], [-16, 5.6]], 'rgba(30,18,14,0.9)', 0.5);
    });
    scaleRows(ctx, LY_BODY, (x, v) => [x, -26 + 50 * v], { x0: -8, x1: 16, rows: 30, size: 1.7, rgb: '0,0,0', a: 0.22, width: 0.2, seed: 2071, drop: 0.2 });
    softEdge(ctx, LY_BODY, 4, 0.3);
    shape(ctx, LY_BODY, null, edge, 0.55);
    softFin(ctx, [[-4.6, 1.6], [-4.4, 6.4]], [[2, -0.6], [5, 3], [4.6, 7.6], [1, 9.8]], { fill: 'rgba(240,226,210,0.35)', n: 9, ray: 'rgba(60,40,30,0.4)', rayW: 0.28, light: null, edge: 'rgba(60,40,30,0.4)', edgeW: 0.3, from: 0.1 });
    strap([[-14.6, 1], [-8.6, 21], [0.6, 40], [12, 54], [23.6, 65.4]], [7.6, 7, 6.4, 5.4, 2.6, 0.4], '44,33,28');
    fishEye(ctx, -14, 0, 2.5, { iris: ['#c9a878', '#8c6c48', '#46342a'], pr: 0.6, socketA: 0.4 });
  },
};

export const SPECIES = { cleanerWrasse, butterflyfish, sapphireDevil, fireGoby, longfinBatfish };

// 見分けポイントの 印の 場所（marks の じゅんに 1つずつ、描いた ところの 上。3つめの 数は 番号を 出す がわ: 右 1・左 -1）
export const MARK_POINTS = {
  cleanerWrasse: [[12, -2], [31, 10], [84, 13], [-79, -8]],
  butterflyfish: [[-46, -14], [10, 12], [-73, 11, -1], [14, -46]],
  sapphireDevil: [[12, 6], [-65, -2.8], [-20, -12, 1], [-44, 21, -1]],
  fireGoby: [[-16, -39], [4, 3], [-69, -7], [36, 12]],
  longfinBatfish: [[20, -60], [-24, 62], [-28, -28], [-19, 30]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵。marks は [見分けポイントの 番号（0から）, x, y]。4つめ（とがる あたま）は 線が 大きな 魚の 顔を よこぎるので 出さない
cleanerWrasse.alt = { ...cleaning, marks: [[0, 20, 16], [1, 39, 31], [2, 66, 42]] };
// ちいさい ころは はらびれが 黒っぽく、おなかの もんも まだ 見えないので、その 2つの 印は 出さない
longfinBatfish.alt = { ...young, marks: [[0, 6, -70], [2, -4, 14]] };
