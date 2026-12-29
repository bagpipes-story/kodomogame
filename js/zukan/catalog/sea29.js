// catalog/sea29.js — うみの ずかん画（v0.57.0 で 足した 21種の うち 3種: ヤリイカ・イイダコ・オワンクラゲ）。
// きまりは sea.js の 先頭と 同じ。どれも 本物の 写真で 体の 比を はかって から 形を 決めた（写真は なぞらない・リポジトリに 入れない）。
// - 名前と 見分けポイントは js/i18n/zukan/sea.js

import {
  PI, ell, trace, shape, stroke, disc, oval, within,
  lgrad, rgrad, resample, seeded, snake, bbox, blob, chain,
} from '../draw.js';

// ---------- 部品 ----------

// 小さな 点を たくさん 1つの パスで 打つ（1つずつ ぬったり 多角形で 描いたり すると、命令の 数が ふえて おそい。何千こも ある）
function dotsAt(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// 線を たくさん 1つの パスで 引く
function lines(ctx, list, color, width, cap = 'round') {
  ctx.beginPath();
  for (const l of list) trace(ctx, l, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// ぼかした かげ・光（まるい グラデーション）
function glow(ctx, x, y, r, rgb, alpha) {
  ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(${rgb},${alpha})`, `rgba(${rgb},${alpha * 0.55})`, `rgba(${rgb},${alpha * 0.16})`, `rgba(${rgb},0)`]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// 表 [[t, 値], …] の あいだを なめらかに よむ（からだの 太さ など）
function table(tab, t) {
  if (t <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (t <= tab[i][0]) {
      const k = (t - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]);
      return tab[i - 1][1] + (tab[i][1] - tab[i - 1][1]) * k;
    }
  }
  return tab[tab.length - 1][1];
}

// ---------- ヤリイカ ----------

// ヤリイカ（すこし ななめ上から・あたまが 左下、胴の 先が 右上）: やりの ほ の ように とがった すがた。
// 写真で はかった 比（胴の 長さ = 1）: 胴の はば 0.19〜0.21（前の 半分は ほとんど 同じ 太さ、うしろは まっすぐ 細く なる）、
// ひれは 先から 0.6 の ところで はじまり、いちばん 広い ところは 先から 0.46、左右 あわせて 0.46。うしろの ふちは ほそい へりに なって 先まで つづく。
// あたまの はば 0.14・長さ 0.1、うで 0.25（とても みじかい）、ながい うで 2本は ほそく、うでより すこし 長いだけ。
// - スルメイカ（先だけの みじかい ひれ・せなかの こい すじ・長い うで・まよこ）と ちがう ように: ななめに おき、ひれを 長く、すじは 入れない
// - 色は 生きて いる ときの すきとおった クリームいろ。こまかい ちゃいろの てんが せなかの まんなかほど こむ（帯の ふちは 作らず 少しずつ へらす）
// - ひれは うすくて すける。前の ふちから いちばん 広い ところに かけて 赤ちゃいろの ふちどり
const SPEAR = { L: 128, a: 0.43, ox: -42, oy: 26 };
// 胴に そった 場所（u = 胴の 前の ふち 0 → 先 1、うでは マイナス。v = はば。＋が 手前＝下がわ）を 紙の 上の 点に
const sp = (u, v) => {
  const c = Math.cos(SPEAR.a);
  const s = Math.sin(SPEAR.a);
  const x = u * SPEAR.L;
  const y = v * SPEAR.L;
  return [SPEAR.ox + x * c + y * s, SPEAR.oy - x * s + y * c];
};
const spAll = (list) => list.map(([u, v, k]) => (k ? [...sp(u, v), 1] : sp(u, v)));
const SPEAR_W = [[0.001, 0.0905], [0.012, 0.0955], [0.04, 0.0965], [0.12, 0.101], [0.24, 0.1045], [0.34, 0.103], [0.44, 0.095], [0.54, 0.081], [0.64, 0.064], [0.74, 0.0475], [0.84, 0.032], [0.92, 0.0195], [0.97, 0.0115], [0.993, 0.005]];
const spearSquid = {
  group: 'cephalopod', level: 2, similar: ['bigfinReefSquid', 'cuttlefish', 'nautilus'],
  box: [-95, -31, 76, 63],
  draw(ctx) {
    const edge = 'rgba(112,72,48,0.9)';
    const rnd = seeded(29101);
    // はば方向の グラデーション（上がわの ふち → 下がわの ふち）
    const across = (u, w, stops) => lgrad(ctx, ...sp(u, -w), ...sp(u, w), stops);

    // ---- うで 8ほん（うしろの もの → 手前の もの）と ながい うで 2ほん。1本ずつ 長さと まがりを かえる。外がわの うでは はばが ひろく、ひれの ような へりが ある ----
    const R = -0.075; // うでの つけね（あたまの 前）
    const armDefs = [
      { s: [[R, -0.036], [-0.145, -0.06], [-0.215, -0.082], [-0.276, -0.112]], w: [6, 4.8, 2.8, 0.7] },
      { s: [[R, 0.036], [-0.145, 0.054], [-0.21, 0.082], [-0.268, 0.12]], w: [6, 4.8, 2.8, 0.7] },
      { s: [[R, -0.03], [-0.15, -0.05], [-0.225, -0.05], [-0.292, -0.066]], w: [6, 4.8, 2.8, 0.7] },
      { s: [[R, 0.026], [-0.15, 0.036], [-0.225, 0.052], [-0.3, 0.05]], w: [6, 4.8, 2.8, 0.7] },
      { s: [[R, -0.012], [-0.15, -0.02], [-0.22, -0.014], [-0.285, -0.022]], w: [5.4, 4.4, 2.4, 0.6] },
      { s: [[R, 0.01], [-0.15, 0.008], [-0.22, 0.018], [-0.29, 0.012]], w: [5.4, 4.4, 2.4, 0.6] },
      { s: [[R + 0.01, -0.044], [-0.135, -0.078], [-0.21, -0.112], [-0.292, -0.166]], w: [7.6, 8.2, 5.4, 0.8], keel: -1 },
      { s: [[R + 0.01, 0.044], [-0.135, 0.076], [-0.205, 0.122], [-0.27, 0.186]], w: [7.8, 8.8, 5.6, 0.8], keel: 1 },
    ];
    const arms = armDefs.map((d) => ({ ...d, A: snake(spAll(d.s), d.w, 26) }));
    const tents = [
      { s: [[R, -0.006], [-0.17, -0.01], [-0.27, -0.036], [-0.35, -0.048], [-0.425, -0.05]], w: [2.4, 1.7, 1.4, 1.4, 1.5, 2.3, 2.3, 0.6] },
      { s: [[R, 0.014], [-0.17, 0.034], [-0.265, 0.068], [-0.34, 0.1], [-0.405, 0.12]], w: [2.4, 1.7, 1.4, 1.4, 1.5, 2.3, 2.3, 0.6] },
    ].map((d) => snake(spAll(d.s), d.w, 30));
    const head = spAll([[0.03, -0.062], [-0.01, -0.062], [-0.05, -0.066], [-0.078, -0.06], [-0.1, -0.046], [-0.108, 0], [-0.1, 0.048], [-0.078, 0.062], [-0.05, 0.068], [-0.01, 0.064], [0.03, 0.064]]);
    const skin = '#f1e4cd';
    // つけねでは 線を 出さない（あたまと うでが 1つに つながる）
    const K = sp(-0.05, 0);
    const fade = (rgb, a, r0 = 9, r1 = 17) => rgrad(ctx, ...K, r1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`], ...K, r0);

    for (const T of tents) {
      shape(ctx, T.outline, '#efdfcb', edge, 0.45);
      dotsAt(ctx, T.c.slice(20, 29).map(([x, y], i) => [x + (i % 2 ? 0.4 : -0.4), y + (i % 2 ? -0.3 : 0.3), 0.36]), 'rgba(150,104,80,0.6)');
    }
    for (const pts of [head, ...arms.map((a) => a.A.outline)]) shape(ctx, pts, null, edge, 0.75);
    for (const { A, keel, w } of arms) {
      shape(ctx, A.outline, skin, null);
      within(ctx, A.outline, () => {
        const E = keel === 1 ? A.up : A.down; // うでは 左へ のびるので、芯の「右がわ」が 紙の 上がわ
        const E2 = keel === 1 ? A.down : A.up;
        if (keel) {
          // 外がわの へり: 赤ちゃいろ（写真の いちばん 目だつ 色）。うちがわへ 点に ほどける
          const red = fade('156,58,24', 0.115, 11, 24);
          for (let k = 1; k <= 12; k++) {
            const inner = E.map((e, i) => [e[0] + (A.c[i][0] - e[0]) * k * 0.115, e[1] + (A.c[i][1] - e[1]) * k * 0.115]);
            shape(ctx, [...E, ...inner.reverse()], red, null);
          }
        }
        const pt = [];
        for (let i = 3; i < 25; i++) for (let k = 0; k < (keel ? 6 : 4); k++) {
          const g = rnd() ** 1.3;
          const f = 1 - g * 1.5;
          pt.push([E[i][0] + (A.c[i][0] - E[i][0]) * (1 - f) + (rnd() - 0.5) * 1.6, E[i][1] + (A.c[i][1] - E[i][1]) * (1 - f) + (rnd() - 0.5) * 1.6, 0.28 + rnd() * 0.2]);
        }
        dotsAt(ctx, pt, 'rgba(120,56,30,0.62)');
        stroke(ctx, E2.slice(4), fade('255,250,240', 0.7), 1);
      });
      stroke(ctx, [...A.up, A.outline[27], ...A.down.slice().reverse()], fade('112,66,44', 0.85), w[0] > 7 ? 0.5 : 0.42);
    }

    // ---- ひれ: 左右 あわせて 長い ひしがた。手前（下）を すこし 大きく（ななめ上から 見て いる ため） ----
    const finOf = (sd, k) => spAll([[0.38, sd * 0.05], [0.395, sd * 0.098], [0.43, sd * 0.129 * k], [0.472, sd * 0.17 * k], [0.51, sd * 0.206 * k], [0.545, sd * 0.225 * k], [0.582, sd * 0.212 * k], [0.635, sd * 0.158 * k], [0.695, sd * 0.111 * k], [0.77, sd * 0.073 * k], [0.85, sd * 0.045 * k], [0.93, sd * 0.024], [0.98, sd * 0.01], [0.98, 0], [0.7, 0]]);
    for (const [sd, k] of [[-1, 0.98], [1, 1.07]]) {
      const F = finOf(sd, k);
      shape(ctx, F, across(0.55, 0.23, sd < 0 ? ['rgba(240,226,208,0.8)', 'rgba(248,243,233,0.75)', 'rgba(240,231,214,0.9)'] : ['rgba(238,228,210,0.9)', 'rgba(247,241,230,0.75)', 'rgba(238,222,202,0.8)']), null);
      within(ctx, F, () => {
        // ひれの すじ: つけねから ふちへ おうぎに ひらく
        const rays = [];
        for (let i = 0; i < 22; i++) {
          const t = i / 21;
          const u = 0.43 + t * 0.4;
          rays.push([sp(u - 0.01, sd * 0.05), sp(u, sd * table([[0.43, 0.128], [0.51, 0.205], [0.55, 0.222], [0.6, 0.19], [0.695, 0.111], [0.85, 0.045]], u) * k)]);
        }
        lines(ctx, rays, 'rgba(150,104,76,0.17)', 0.4);
        // 赤ちゃいろの てん: ふちに ちかいほど こむ。いちばん 広い ところの まわりに あつまる
        const outer = resample(F.slice(1, 13), 60);
        const root = resample(spAll([[0.4, sd * 0.09], [0.6, sd * 0.07], [0.8, sd * 0.03], [0.98, 0]]), 60);
        const pt = [];
        for (let i = 0; i < 640; i++) {
          const j = Math.floor(rnd() ** 1.1 * 58);
          const d = rnd() ** 3.6 * (0.9 - j * 0.004);
          pt.push([outer[j][0] + (root[j][0] - outer[j][0]) * d + (rnd() - 0.5), outer[j][1] + (root[j][1] - outer[j][1]) * d + (rnd() - 0.5), 0.22 + rnd() * 0.22]);
        }
        dotsAt(ctx, pt, 'rgba(158,72,34,0.62)');
        for (const [w, a] of [[7, 0.05], [5, 0.07], [3.4, 0.1], [2, 0.16]]) stroke(ctx, outer.slice(2, 34), `rgba(176,78,34,${a})`, w);
        stroke(ctx, outer.slice(30), 'rgba(150,96,66,0.12)', 3);
      });
      stroke(ctx, F.slice(1, 13), 'rgba(146,72,40,0.85)', 0.55);
    }

    // ---- 胴 ----
    const side = (sd) => SPEAR_W.map(([u, w]) => [u, sd * w]);
    const mantle = [...spAll(side(-1)), [...sp(1.004, 0), 1], ...spAll(side(1).reverse()), ...spAll([[-0.002, 0.092], [-0.006, 0.05], [-0.022, 0.004], [-0.008, -0.05], [-0.002, -0.092]])];
    // あたま（胴の 前の ふちの 下へ 入る）
    shape(ctx, head, skin, null);
    within(ctx, head, () => {
      ctx.fillStyle = across(-0.05, 0.07, ['rgba(150,110,80,0.32)', 'rgba(255,246,228,0.1)', 'rgba(255,246,228,0)', 'rgba(140,96,70,0.34)']);
      const [x0, y0, x1, y1] = bbox(head);
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      const pt = [];
      for (let i = 0; i < 300; i++) {
        const v = (rnd() + rnd() + rnd() - 1.5) * 0.06;
        pt.push([...sp(-0.112 + rnd() * 0.14, v - 0.004), 0.28 + rnd() * 0.26]);
      }
      dotsAt(ctx, pt, 'rgba(112,58,30,0.7)');
      stroke(ctx, spAll([[-0.004, -0.1], [-0.022, 0], [-0.004, 0.1]]), 'rgba(90,52,34,0.35)', 3.4); // 胴の ふちの かげ
    });

    // ---- 目: あたまの よこに 大きく つく。銀と みどりに 光る まくに くろい ひとみ。手前は まるごと、むこうは ふちだけ 見える ----
    const eyeAt = (u, v, rx, ry, near) => {
      const E = ell(...sp(u, v), rx, ry, 22, -SPEAR.a);
      // ふちの 線は 外がわだけ（あたまの がわは はだに うもれる。まるごと ふちどると はめこんだ 玉に 見える）
      shape(ctx, E, near ? '#dfe6e2' : '#c9d3cc', lgrad(ctx, ...sp(u, v - Math.sign(v) * 0.03), ...sp(u, v + Math.sign(v) * 0.02), ['rgba(74,58,50,0)', 'rgba(74,58,50,0.5)', 'rgba(74,58,50,0.95)']), 0.5);
      within(ctx, E, () => {
        const c = sp(u, v);
        const inn = sp(u, v - Math.sign(v) * 0.05);
        const out = sp(u, v + Math.sign(v) * 0.045);
        ctx.fillStyle = lgrad(ctx, ...inn, ...out, ['rgba(104,100,40,0.95)', 'rgba(158,164,78,0.85)', 'rgba(170,196,172,0.4)', 'rgba(255,255,255,0.15)', 'rgba(120,130,138,0.5)']);
        ctx.fillRect(c[0] - rx - 2, c[1] - rx - 2, rx * 2 + 4, rx * 2 + 4);
      });
      const q = sp(u - 0.002, v + Math.sign(v) * (near ? 0.012 : 0.016));
      oval(ctx, ...q, near ? 2.5 : 2.2, near ? 1.6 : 0.9, '#0d0c10', 'rgba(60,70,70,0.6)', 0.35, -SPEAR.a);
      // あたまの はだが 目の 上に うすく かぶさる
      within(ctx, E, () => {
        for (let k = 0; k < 9; k++) oval(ctx, ...sp(u - 0.002, v - Math.sign(v) * 0.05), rx * 1.25 - k * 0.12, ry * 1.06 - k * 0.26, 'rgba(222,200,164,0.2)', null, 0, -SPEAR.a);
      });
      disc(ctx, q[0] - 0.7, q[1] - (near ? 0.5 : 0.1), 0.4, 'rgba(255,255,255,0.92)');
    };
    eyeAt(-0.047, -0.06, 5.2, 2.6, false);
    eyeAt(-0.045, 0.059, 5.4, 3.5, true);

    shape(ctx, mantle, across(0.2, 0.105, ['#e9dfcb', '#f8f2e4', '#f4e8d2', '#f0e2c9', '#f7efe0', '#ece0cc']), null);
    within(ctx, mantle, () => {
      // 先へ いくほど 細いので、まるみの かげは 両ふちに そって こまかい 段で 入れる
      // （うすすぎる 色を 何度も かさねると、まるめの ずれで みどりっぽく なる。1だんの こさを 0.04 くらいに する）
      for (let k = 0; k < 7; k++) {
        stroke(ctx, spAll(side(1)), 'rgba(156,110,76,0.034)', 0.8 + k * 1.7);
        stroke(ctx, spAll(side(-1)), 'rgba(160,118,86,0.026)', 0.8 + k * 1.4);
      }
      // せなかの うすい 色: てんの すきまに すこしだけ 色を さす。はばを 少しずつ かえて かさね、帯の ふちを 見せない
      for (let k = 0; k < 8; k++) {
        const f = 0.94 - k * 0.095;
        shape(ctx, spAll([...SPEAR_W.map(([u, w]) => [u, -w * f - w * 0.08]), ...SPEAR_W.map(([u, w]) => [u, w * f - w * 0.08]).reverse()]), 'rgba(176,112,66,0.036)', null);
      }
      // すけて 見える ほね（ペンの ような なんこつ）: ほそい 線だけ
      stroke(ctx, spAll([[0.0, -0.008], [0.5, -0.006], [0.97, 0]]), 'rgba(176,130,74,0.4)', 1.1);
      stroke(ctx, spAll([[0.02, -0.013], [0.5, -0.01], [0.9, -0.002]]), 'rgba(255,250,236,0.5)', 0.5);
      // こまかい てん: 細かい ますめに 1つずつ ずらして 打つ（ばらまくと かたよって しみに 見える）。せなかの まんなかほど こむ
      const small = [];
      const big = [];
      const step = 0.0063;
      for (let i = 0; i < 1 / step; i++) {
        const u = i * step;
        const w = table(SPEAR_W, u);
        const n = Math.max(2, Math.round((w * 2) / step));
        for (let j = 0; j < n; j++) {
          const v = -w + ((j + rnd()) / n) * w * 2;
          const d = Math.abs(v / w + 0.1); // 帯の まんなかは すこし 上（ななめ上から 見て いる）
          const p = Math.exp(-((d / 0.72) ** 4)) * 0.96 + 0.05;
          if (rnd() > p) continue;
          const q = sp(u + (rnd() - 0.5) * step, v);
          (rnd() < 0.17 ? big : small).push([...q, 0]);
        }
      }
      small.forEach((q) => { q[2] = 0.22 + rnd() * 0.15; });
      big.forEach((q) => { q[2] = 0.38 + rnd() * 0.18; });
      dotsAt(ctx, small, 'rgba(108,62,34,0.8)');
      dotsAt(ctx, big, 'rgba(146,82,44,0.7)');
      // ぬれた つや
      const wet = snake(spAll([[0.05, -0.052], [0.2, -0.056], [0.36, -0.052]]), [0.3, 2, 2.4, 1.8, 0.3], 24);
      shape(ctx, wet.outline, 'rgba(255,255,255,0.4)', null);
      const wet2 = snake(spAll([[0.42, -0.045], [0.55, -0.036], [0.64, -0.028]]), [0.3, 1.3, 1.3, 0.3], 16);
      shape(ctx, wet2.outline, 'rgba(255,255,255,0.32)', null);
    });
    // りんかく: 前は はっきり、ひれの つけねでは うすく（ひれが からだから 生えて 見える ように）
    const along = lgrad(ctx, ...sp(0, 0), ...sp(1, 0), ['rgba(112,72,48,0.9)', 'rgba(112,72,48,0.9)', 'rgba(112,72,48,0.75)', 'rgba(140,96,66,0.32)', 'rgba(140,96,66,0.3)', 'rgba(130,86,58,0.4)', 'rgba(112,72,48,0.85)', 'rgba(112,72,48,0.9)']);
    for (const sd of [-1, 1]) stroke(ctx, [...spAll(side(sd)), sp(1.004, 0)], along, 0.6);
    // 胴の 前の ふち: まんなかが すこし とがって あたまに かぶさる
    stroke(ctx, spAll([[0.001, -0.0905], [-0.008, -0.05], [-0.022, 0.004], [-0.007, 0.05], [0.001, 0.0905]]), 'rgba(112,72,48,0.85)', 0.55);
    stroke(ctx, spAll([[0.006, -0.088], [-0.001, -0.05], [-0.014, 0.004], [0.001, 0.05], [0.006, 0.088]]), 'rgba(255,252,244,0.75)', 0.8);
  },
};

// ---------- イイダコ ----------

// イイダコ（ななめ 前・すこし 上から。あたまが 左、どうが 右うしろ）: すなの うえに ひくく すわる 小さな タコ。
// 写真で はかった 比: どうの ふくろは 長さ : はば = 1.45 : 1 の たまごがた、あたま（目の ある ところ）は それより 細い。
// うでは つけねの 太さが どうの はばの 3ぶんの1、長さは どうの 2〜3ばい（マダコより みじかめ）。つけねは ひろい まくで つながる。
// - いちばんの しるし: 目の したの まくに、こげちゃの まるい もようと 金いろの わ。左右 1つずつ。写真より すこし 大きく 明るく（250の 絵でも 見える ように）
// - 目と 目の あいだに しろっぽい よこながの もよう。目は あたまの 上に もりあがり、上がわが だいだいいろ、ひとみは よこながの 黒
// - はだは、こい ちゃいろの あみの 目に うすい いろの まるい つぶが びっしり。ところどころ 大きめの 白い てん
// - マダコ・ミズダコ・ヒョウモンダコは「ふくろが 上・うでを 左右に ひろげた すがた」なので、こちらは ふくろを よこに たおして すわらせ、かげで 分ける
const OC = {
  edge: '#2a1b10',
  skin: ['#bda084', '#977a60', '#755a45', '#563f31', '#3f2d24'],
  pale: '#f3e8d2',
};
// blob の りんかくは 点が とても 多い。何度も ふちを なぞるので 先に へらす
const trim = (pts, n) => resample([...pts, pts[0]], n + 1).slice(0, n);
const ocSkin = (ctx, x = -18, y = -44, r = 124) => rgrad(ctx, x, y, r, OC.skin);
// まんなか K の ちかくでは 出さない 色（うでの つけねに 線や かげを 作らず、からだと 1つに つなぐ）
const ocFade = (ctx, K, r0, r1) => (rgb, a) => rgrad(ctx, ...K, r1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`], ...K, r0);

// はだの つぶ: 場所 at(u, v) に ふぞろいな ますめで うすい つぶを おく。明るい ところほど 大きく 明るい
function ocGrains(ctx, list) {
  const lo = [];
  const hi = [];
  list.forEach(([x, y, r, b]) => (b > 0.5 ? hi : lo).push([x, y, r]));
  dotsAt(ctx, lo, 'rgba(212,186,150,0.36)');
  dotsAt(ctx, hi, 'rgba(238,219,186,0.55)');
}

// うで 1ぽん。A = snake の 形。under = きゅうばんの 見える がわ（'up' | 'down'）、from = 見えはじめ（0〜1）
function ocArm(ctx, A, { under = null, from = 0.4, open = 0.75, seed = 1, skin, fade, grain = 1, K = null }) {
  const rnd = seeded(seed);
  const M = A.c.length;
  const ds = Math.hypot(A.c[2][0] - A.c[1][0], A.c[2][1] - A.c[1][1]) || 1;
  const at = (L2, i) => {
    const a = Math.max(0, Math.min(M - 2, Math.floor(i)));
    const k = i - a;
    return [L2[a][0] + (L2[a + 1][0] - L2[a][0]) * k, L2[a][1] + (L2[a + 1][1] - L2[a][1]) * k];
  };
  const E = under === 'up' ? A.up : A.down;
  const i0 = from * (M - 1);
  const grow = (i) => Math.min(1, Math.max(0, (i - i0) / (M * 0.2)));
  // きゅうばん（ふちの れつ）: りんかくから すこし はみだす ので、はだより 先に 描く
  const cups = [];
  if (under) {
    for (let i = i0 + 2; i < M - 3;) {
      const w = A.wAt(i / (M - 1));
      const r = Math.max(0.34, w * 0.15 * grow(i));
      const c = at(A.c, i);
      const e = at(E, i);
      cups.push([c[0] + (e[0] - c[0]) * 0.94, c[1] + (e[1] - c[1]) * 0.94, r]);
      i += (r * 2.15) / ds;
    }
    dotsAt(ctx, cups.map(([x, y, r]) => [x, y, r + 0.16]), 'rgb(116,90,64)');
    dotsAt(ctx, cups, '#efe3cc');
  }
  shape(ctx, A.outline, skin, null);
  // ここから 先は どれも りんかくの 内がわに おさまる 点だけで 描く（切りぬきは おもいので 使わない）
  // つぶ: うでに そって ならべる（ふちほど 小さい）
  const g = [];
  for (let i = 2; i < M - 2; i += Math.max(0.6, 1.8 / ds)) {
    const w = A.wAt(i / (M - 1));
    const n = Math.max(1, Math.round(w / 1.7));
    for (let j = 0; j < n; j++) {
      const f = ((j + 0.5 + (rnd() - 0.5) * 0.7) / n) * 2 - 1;
      const c = at(A.c, i + rnd());
      const e = at(f > 0 ? A.up : A.down, i + rnd() * 0.5);
      const k = Math.sin((Math.abs(f) * PI) / 2) * 0.9;
      if (K && Math.hypot(c[0] - K[0], c[1] - K[1]) < 20 + rnd() * 12) continue; // つけねの つぶは あとで からだと いっしょに 打つ
      g.push([c[0] + (e[0] - c[0]) * k, c[1] + (e[1] - c[1]) * k, (0.37 + rnd() * 0.31) * grain * (1.1 - k * 0.45), rnd() + 0.15 - k * 0.3]);
    }
  }
  ocGrains(ctx, g);
  // まるみ: 下がわの ふちへ 少しずつ くらく、上がわに あわい 光
  const lowIsDown = A.down[Math.floor(M * 0.5)][1] > A.up[Math.floor(M * 0.5)][1];
  const [hiE, loE] = lowIsDown ? [A.up, A.down] : [A.down, A.up];
  const dark = fade('34,18,10', 0.16);
  for (let k = 1; k <= 4; k++) {
    const inner = loE.map((e, i) => [e[0] + (A.c[i][0] - e[0]) * k * 0.29, e[1] + (A.c[i][1] - e[1]) * k * 0.29]);
    shape(ctx, [...loE, ...inner.reverse()], dark, null);
  }
  const rimD = fade('34,18,10', 0.12);
  for (let k = 1; k <= 2; k++) {
    const inner = hiE.map((e, i) => [e[0] + (A.c[i][0] - e[0]) * k * 0.14, e[1] + (A.c[i][1] - e[1]) * k * 0.14]);
    shape(ctx, [...hiE, ...inner.reverse()], rimD, null);
  }
  const hl = hiE.map((e, i) => [e[0] + (A.c[i][0] - e[0]) * 0.52, e[1] + (A.c[i][1] - e[1]) * 0.52]);
  for (const w of [3.2, 1.5]) stroke(ctx, hl.slice(0, M - 6), fade('250,232,196', 0.11), w);
  if (under) {
    // うらがわの あかるい 帯: はば 0 から 少しずつ ひらく。なかの れつの きゅうばん
    const inner = [];
    const outer = [];
    for (let i = Math.floor(i0); i < M; i++) {
      const f = 1 - open * grow(i);
      inner.push([A.c[i][0] + (E[i][0] - A.c[i][0]) * f, A.c[i][1] + (E[i][1] - A.c[i][1]) * f]);
      outer.push(E[i]);
    }
    shape(ctx, [...outer, ...inner.slice().reverse()], OC.pale, null);
    stroke(ctx, inner, 'rgba(70,46,28,0.5)', 0.45);
    const row = [];
    for (let i = i0 + 3; i < M - 4;) {
      const w = A.wAt(i / (M - 1));
      const r = Math.max(0.26, w * 0.115 * grow(i));
      const c = at(A.c, i);
      const e = at(E, i);
      const f = 1 - open * grow(i) * 0.52;
      row.push([c[0] + (e[0] - c[0]) * f, c[1] + (e[1] - c[1]) * f, r]);
      i += (r * 2.5) / ds;
    }
    dotsAt(ctx, row.map(([x, y, r]) => [x, y, r + 0.15]), 'rgb(146,114,84)');
    dotsAt(ctx, row, '#fffaf0');
    dotsAt(ctx, row.filter((q) => q[2] > 0.6).map(([x, y, r]) => [x, y, r * 0.4]), 'rgba(150,112,80,0.6)');
  }
  stroke(ctx, [...A.up, A.outline[M + 1], ...A.down.slice().reverse()], fade('42,27,16', 0.95), 0.5);
  dotsAt(ctx, cups.filter((q) => q[2] > 0.7).map(([x, y, r]) => [x, y, r * 0.42]), 'rgba(150,112,80,0.45)');
}

// 金いろの わ: こげちゃの まるい もようの まんなかに 細い わ。rot = 面の かたむき。わは 本物の ように すこし ふぞろい
function goldRing(ctx, x, y, rx, ry, rot) {
  for (let k = 0; k < 8; k++) oval(ctx, x, y, rx * (1.22 - k * 0.045), ry * (1.22 - k * 0.045), 'rgba(24,14,12,0.2)', null, 0, rot);
  oval(ctx, x, y, rx * 0.9, ry * 0.9, '#1d1213', null, 0, rot);
  const ring = (f) => ell(x, y, rx * f, ry * f, 26, rot).map(([a, b], i) => [a + Math.sin(i * 2.6) * 0.09, b + Math.cos(i * 1.9) * 0.09]);
  shape(ctx, ring(0.57), null, '#c07a1c', rx * 0.3);
  shape(ctx, ring(0.57), null, '#f3b93a', rx * 0.2);
  stroke(ctx, ring(0.59).slice(13, 22), '#ffe694', rx * 0.09);
}

// 目: もりあがった はだの こぶに、上が だいだい・下は くらい 目。ひとみは よこながの 黒
function ocEye(ctx, x, y, k, skin, { rot = 0, far = false } = {}) {
  const at = (a, b) => [x + (a * Math.cos(rot) - b * Math.sin(rot)) * k, y + (a * Math.sin(rot) + b * Math.cos(rot)) * k];
  const bump = [[-7.4, 3.6], [-6.6, -1.4], [-3.8, -5], [0.4, -6.2], [4.4, -4.8], [6.8, -1.2], [7.2, 3.6], [3.6, 6], [-3.4, 6]].map((p) => at(...p));
  shape(ctx, bump, skin, null);
  within(ctx, bump, () => {
    ctx.fillStyle = lgrad(ctx, ...at(-3, -6), ...at(2, 6), ['rgba(222,206,176,0.62)', 'rgba(190,172,140,0.32)', 'rgba(60,40,26,0)', 'rgba(40,26,18,0)']);
    ctx.fillRect(x - 10 * k, y - 10 * k, 20 * k, 20 * k);
    const rnd = seeded(29260 + Math.round(x));
    ocGrains(ctx, Array.from({ length: 46 }, () => [...at((rnd() - 0.5) * 14, (rnd() - 0.55) * 12), 0.4 + rnd() * 0.3, rnd()]));
  });
  stroke(ctx, [[-7.4, 3.4], [-6.6, -1.4], [-3.8, -5], [0.4, -6.2], [4.4, -4.8], [6.8, -1.2], [7.2, 3.4]].map((p) => at(...p)), lgrad(ctx, ...at(0, -3), ...at(0, 3.6), ['rgba(42,27,16,0.85)', 'rgba(42,27,16,0)']), 0.5);
  const E = ell(0, 0, 4, 2.9, 22).map(([a, b]) => at(a, b + (b < 0 ? 0.1 : -0.1)));
  shape(ctx, E, '#e79a24', 'rgba(34,20,12,0.95)', 0.55);
  within(ctx, E, () => {
    ctx.fillStyle = lgrad(ctx, ...at(0, -3), ...at(0, 3), ['rgba(140,70,12,0.55)', 'rgba(255,206,96,0.35)', 'rgba(120,84,50,0.25)', 'rgba(70,50,40,0.85)']);
    ctx.fillRect(x - 6 * k, y - 6 * k, 12 * k, 12 * k);
    shape(ctx, [[-3.4, 0.5], [-1.6, -0.55], [1.6, -0.55], [3.4, 0.5], [1.7, 1.55], [-1.7, 1.55]].map((p) => at(...p)), '#0e0a0a', null);
  });
  disc(ctx, ...at(-1.5, -0.9), 0.55 * k, `rgba(255,255,255,${far ? 0.7 : 0.9})`);
}

// 目・しろっぽい もよう・金いろの わ（2まいの 絵で 同じ ならび。dy = 下へ ずらす 量）。
// 写真では 左右の 目は ふくろの はばの 半分くらいに よって ならび、わは 目より 外がわに ある
function ocFace(ctx, skin, head, dy) {
  const rnd = seeded(29250);
  ocEye(ctx, -16.4, -34.5 + dy, 0.74, skin, { rot: -0.16, far: true });
  ocEye(ctx, 2.6, -34.4 + dy, 0.88, skin, { rot: 0.14 });
  const bar = [[-12.2, -35.6], [-9.8, -38.2], [-6.6, -38.6], [-3.9, -37.6], [-2.4, -35.4], [-4.6, -33.2], [-7.2, -32.7], [-10.2, -33.4]].map(([x, y]) => [x, y + dy]);
  shape(ctx, bar, '#f4e9d0', 'rgba(70,48,32,0.4)', 0.5);
  within(ctx, bar, () => dotsAt(ctx, Array.from({ length: 34 }, () => [-13 + rnd() * 11, -39 + rnd() * 7 + dy, 0.2 + rnd() * 0.16]), 'rgba(140,104,72,0.5)'));
  goldRing(ctx, 9.4, -15 + dy, 5.1, 6.1, 0.35);
  within(ctx, head, () => goldRing(ctx, -23.6, -12.6 + dy, 3.8, 5.6, 0.34));
}

// すな: ひくい レンズの 形。ふちは つぶに ほどける（まっすぐな 線に すると おぼんに 見える）
function ocSand(ctx, cx, cy, rx, ry, seed) {
  const rnd = seeded(seed);
  const pts = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * PI * 2;
    return [cx + Math.cos(a) * rx * (0.93 + rnd() * 0.09), cy + Math.sin(a) * ry * (0.86 + rnd() * 0.2)];
  });
  shape(ctx, pts, lgrad(ctx, 0, cy - ry, 0, cy + ry, ['#e6d6b4', '#d9c498', '#c8b083']), null);
  const g = [[], [], []];
  for (let i = 0; i < 330; i++) {
    const a = rnd() * PI * 2;
    const q = Math.sqrt(rnd()) * 1.03;
    g[i % 3].push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, 0.25 + rnd() * 0.4]);
  }
  ['rgba(120,92,58,0.55)', 'rgba(255,248,226,0.8)', 'rgba(170,134,88,0.7)'].forEach((c, i) => dotsAt(ctx, g[i], c));
}

const OC_W = [13, 11.6, 9.8, 8, 6.4, 5, 3.8, 2.7, 1.8, 1];
const oceanOctopus = {
  group: 'cephalopod', level: 3, similar: ['blueringedoctopus', 'cuttlefish', 'flamboyantCuttlefish'],
  box: [-83, -49, 82, 41],
  draw(ctx) {
    const skin = ocSkin(ctx);
    const K = [-10, -2];
    const fade = ocFade(ctx, K, 17, 32);
    const rnd = seeded(29201);
    // うでの 長さは つけねから 0.88ばい（この タコは うでが みじかめ）
    const arm = (spine, k = 1, M = 48) => snake(spine.map(([x, y]) => [spine[0][0] + (x - spine[0][0]) * 0.88, spine[0][1] + (y - spine[0][1]) * 0.9]), OC_W.map((w) => w * k), M);

    // ---- うで 8ほん: 1本ずつ むき・まがり・うらがわの 見えかたを かえる ----
    const back = [
      { A: arm([[-20, -16], [-38, -20], [-54, -15], [-68, -16], [-77, -26], [-72, -35], [-64, -32]], 0.78), under: 'up', from: 0.5 }, // むこうの 左
      { A: arm([[16, -6], [40, -4], [62, -6], [78, -9], [88, -18], [86, -28], [79, -27]], 0.76), under: 'up', from: 0.55 }, // むこうの 右（どうの うしろ）
    ];
    const front = [
      { A: arm([[-20, -6], [-38, 1], [-55, 9], [-72, 9], [-85, 1], [-84, -9], [-76, -9]], 0.95), under: 'down', from: 0.24 },
      { A: arm([[8, -6], [24, 5], [42, 9], [60, 5], [74, 6], [84, 14], [88, 24]], 0.92), under: 'down', from: 0.2 },
      { A: arm([[-17, 0], [-33, 11], [-50, 18], [-68, 17], [-81, 23], [-90, 34]], 1), under: 'up', from: 0.42, open: 0.9 },
      { A: arm([[4, 0], [20, 13], [38, 19], [57, 17], [71, 22], [73, 33], [63, 37], [58, 31]], 1), under: 'down', from: 0.22 },
      { A: arm([[-12, 2], [-22, 17], [-34, 28], [-49, 32], [-61, 39], [-72, 36]], 1), under: 'down', from: 0.3 },
      { A: arm([[-3, 2], [3, 18], [14, 30], [30, 32], [43, 38], [54, 34]], 1), under: 'up', from: 0.4, open: 0.8 },
    ];
    // すな: うでの 下に ひくく 少しだけ（ひろく しくと かげの ときに うでが かくれる）
    ocSand(ctx, -7, 35, 60, 3.4, 29280);
    // よこへ のびた うでの 下にも、ふちに そって ほそく（うでが 宙に ういて 見えない ように）
    front.slice(0, 4).forEach(({ A }, n) => {
      const low = [];
      const bits = [[], []];
      for (let i = 19; i < [35, 48, 48, 42][n]; i++) {
        const [a, b] = [A.up[i], A.down[i]];
        const q = a[1] > b[1] ? a : b;
        low.push([q[0], q[1] + 0.5]);
        for (let k = 0; k < 5; k++) bits[k % 2].push([q[0] + (rnd() - 0.5) * 3, q[1] + 0.6 + rnd() * 1.3, 0.2 + rnd() * 0.24]);
      }
      stroke(ctx, low, '#dcc89e', 2.8);
      dotsAt(ctx, bits[0], 'rgba(204,176,128,0.95)');
      dotsAt(ctx, bits[1], 'rgba(150,120,82,0.7)');
    });

    for (const a of back) {
      shape(ctx, a.A.outline, null, OC.edge, 0.8);
      ocArm(ctx, a.A, { ...a, skin, fade, seed: 29210 + Math.round(a.A.c[16][0]), grain: 0.85 });
      shape(ctx, a.A.outline, 'rgba(30,20,14,0.14)', null);
    }

    // ---- どう（ふくろ）: うしろへ ふくらむ たまごがた ----
    const mant = trim(blob([{ e: [41, -28, 27.5, 19.6, -0.14] }, { e: [28, -26, 20, 16, 0] }, { c: [16, -25, 13.6, 2, -24, 12] }], { k: 9 }), 72);
    shape(ctx, mant, skin, OC.edge, 0.8);
    within(ctx, mant, () => {
      // こい まだら（写真の どうは まんなかが こく、ふちが 明るい）
      for (const [x, y, r, a] of [[34, -36, 16, 0.3], [52, -28, 14, 0.3], [30, -20, 11, 0.24], [60, -36, 9, 0.24], [44, -14, 9, 0.2]]) glow(ctx, x, y, r, '44,26,16', a);
      // つぶ: まるい 面に そって（ふちほど つまる）
      const g = [];
      for (let i = 0; i < 1000; i++) {
        const q = Math.sqrt((i + 0.5) / 1000);
        const a = i * 2.39996 + rnd() * 0.3;
        const k = Math.sin((q * PI) / 2);
        const x = Math.cos(a) * 32 * k;
        const y = Math.sin(a) * 20 * k;
        g.push([36 + x + y * 0.12, -26.5 + y - x * 0.12, (0.48 + rnd() * 0.34) * (1.08 - 0.5 * k), rnd() + 0.2 - k * 0.2]);
      }
      ocGrains(ctx, g);
      dotsAt(ctx, [[24, -38, 0.9], [37, -41, 1.1], [51, -38, 0.8], [43, -30, 1.2], [58, -29, 0.9], [31, -28, 0.8], [62, -20, 1], [48, -19, 0.8], [36, -15, 0.9], [55, -42, 0.7]], 'rgba(250,240,216,0.85)');
      for (let k = 0; k < 8; k++) stroke(ctx, mant, 'rgba(40,20,8,0.075)', 1 + k * 2.3);
      ctx.fillStyle = lgrad(ctx, 34, -46, 42, -6, ['rgba(255,240,206,0.2)', 'rgba(255,240,206,0)', 'rgba(20,12,8,0)', 'rgba(20,12,8,0.4)']);
      ctx.fillRect(0, -50, 72, 46);
      glow(ctx, 30, -38, 14, '255,242,212', 0.22);
      // うらがわは 色が うすい（写真の どうの 下の ほうは クリームいろ）
      for (const [x, y, r] of [[22, -9, 11], [34, -7, 12], [47, -8, 10]]) glow(ctx, x, y, r, '238,206,172', 0.3);
    });

    // ---- あたま と うでの つけねの まく: 1つの なめらかな 形。うでの つけねも いっしょに とかす ----
    const roots = front.flatMap(({ A }) => chain([[...A.c[2], 6.2], [...A.c[8], 5.9], [...A.c[14], 4.6]], 9));
    const head = trim(blob([{ e: [-6.5, -27, 12.5, 11, 0.05] }, { e: [-9, -11, 16.5, 13, 0] }, { e: [-7, 9, 25, 12, 0] }, { e: [-16, -33.4, 5, 4.2, -0.16], k: 3 }, { e: [2.4, -32.6, 6, 4.8, 0.14], k: 3 }, { c: [0, -26, 9, 6, -25, 9] }, ...roots], { k: 9 }), 130);
    // どうとの さかいの 上の ほうは 線を けす（くびの うしろで どうへ なめらかに つづく）
    shape(ctx, head, null, rgrad(ctx, 14, -39, 18, ['rgba(42,27,16,0)', 'rgba(42,27,16,0)', 'rgba(42,27,16,0.5)', OC.edge]), 0.8);
    for (const a of front) shape(ctx, a.A.outline, null, OC.edge, 0.8);
    shape(ctx, head, skin, null);
    within(ctx, head, () => ocGrains(ctx, Array.from({ length: 700 }, () => [-60 + rnd() * 108, -16 + rnd() * 48, 0.34 + rnd() * 0.3, rnd() * 0.8]).filter(([x, y]) => Math.hypot(x - K[0], (y - K[1]) * 0.8) > 25)));
    front.forEach((a, i) => ocArm(ctx, a.A, { ...a, skin, fade, K, seed: 29230 + i }));
    within(ctx, head, () => {
      const R = (x, y) => Math.hypot(x - K[0], (y - K[1]) * 0.8);
      for (const [x, y, r, a] of [[-14, 4, 12, 0.22], [-32, -8, 11, 0.2], [8, -8, 13, 0.3], [-4, 14, 11, 0.16], [-24, -14, 10, 0.24]]) glow(ctx, x, y, r, '34,20,16', a);
      const g = [];
      for (let y = -42; y < 32; y += 1.95) for (let x = -46; x < 34; x += 1.95) {
        const q = [x + (rnd() - 0.5) * 1.5, y + (rnd() - 0.5) * 1.5];
        if (R(...q) > 24 + rnd() * 12 && q[1] > -14) continue;
        g.push([...q, 0.44 + rnd() * 0.35, rnd() + 0.1 - (y + 10) * 0.005]);
      }
      ocGrains(ctx, g);
      dotsAt(ctx, [[-30, -4, 1], [-16, -6, 0.9], [-5, 0, 1.1], [-20, 8, 0.9], [2, 9, 0.8], [12, 2, 1], [-9, -19, 0.8], [-34, 6, 0.8], [18, 12, 0.8]], 'rgba(250,240,216,0.85)');
      // あたまの まるみ: 上は 明るく、どうの がわ（右）は くびれの かげ
      glow(ctx, -12, -20, 15, '255,238,206', 0.2);
      glow(ctx, 18, -21, 12, '30,18,12', 0.4);
    });

    ocFace(ctx, skin, head, 0);
  },
};

// 2まいめ: 二枚貝の からに かくれる。上の からを ふたの ように もちあげ、目と 金いろの わと うでだけ 見せる。
// - 上の からは うちがわ（しろい）を 見せる。こい ちゃいろの タコの うしろが 白く なり、目と わが いちばん よく 見える
// - 下の からは そとがわ（せいちょうの すじ）を 見せ、うでが ふちを こえて かかる（きゅうばんで からを おさえる）
// - 上の からは 右の うしろの ちょうつがいで つながり、左へ ひらく（まっすぐ 立てると けしょう品の 入れものに 見える）
const SHELL_RIM = { x: 0, y: 4.5, rx: 65, ry: 11.5, tilt: -0.03 };
const rimAt = (t) => { // t = 0 左はし → 1 右はし（手前の ふち）
  const a = PI - t * PI;
  const wave = 0.75 * Math.abs(Math.sin(t * PI * 24)) * Math.sin(a); // うねの ところで すこし でこぼこ
  return [SHELL_RIM.x + Math.cos(a) * SHELL_RIM.rx, SHELL_RIM.y + Math.sin(a) * SHELL_RIM.ry + wave + Math.cos(a) * SHELL_RIM.rx * SHELL_RIM.tilt];
};
const SHELL_LOW = [[-65, 6.5], [-64.4, 17], [-56, 30], [-43, 38.6], [-26, 44], [-6, 46.4], [16, 45], [36, 39.6], [51, 31], [61.6, 18], [65, 2.5]];
const SHELL_TOP0 = [[52, 7], [59, -1], [62.4, -11], [59, -23.6], [49, -35.4], [32, -45.4], [10, -51.6], [-14, -53], [-37, -49], [-55.4, -39.6], [-67, -26.6], [-71, -12], [-68, 0], [-60, 8], [-30, 15], [20, 15]];
// 上の からの ふちも うねの 先で 小さく 波うつ
const SHELL_TOP = resample([...SHELL_TOP0, SHELL_TOP0[0]], 181).slice(0, 180).map(([x, y], i) => {
  const k = 1 + (y < 2 ? 0.0085 * Math.abs(Math.sin((i / 180) * PI * 46)) : 0);
  return [-4 + (x + 4) * k, 2 + (y - 2) * k];
});
const oceanOctopusShell = {
  box: [-75, -54, 71, 50],
  draw(ctx) {
    const skin = ocSkin(ctx, -14, -44, 112);
    const K = [-6, -2];
    const fade = ocFade(ctx, K, 17, 30);
    const rnd = seeded(29301);
    ocSand(ctx, -1, 44.6, 60, 4.4, 29302);

    // ---- 上の から（うちがわ） ----
    const c0 = [30, 6];
    const inTop = (f) => SHELL_TOP.map(([x, y]) => [c0[0] + (x - c0[0]) * f, c0[1] + (y - c0[1]) * f]);
    shape(ctx, SHELL_TOP, lgrad(ctx, -60, -50, 50, 0, ['#c9ae86', '#b08f66', '#8d6d4b']), '#4a3524', 0.8);
    shape(ctx, inTop(0.978), null, 'rgba(84,58,36,0.4)', 0.4);
    const inside = inTop(0.955);
    shape(ctx, inside, rgrad(ctx, -34, -44, 96, ['#fffdf8', '#f7f1e8', '#e9ded6', '#cdbcb8', '#a8959a']), 'rgba(96,72,54,0.75)', 0.5);
    within(ctx, inside, () => {
      // なみうつ つや: ふちに そった うすい わ
      for (const [f, a] of [[0.93, 0.3], [0.88, 0.16], [0.8, 0.12], [0.7, 0.1]]) shape(ctx, inTop(f), null, `rgba(150,122,118,${a})`, 0.6);
      shape(ctx, inTop(0.9), null, 'rgba(255,255,255,0.7)', 1.6);
      glow(ctx, 44, -14, 30, '132,96,128', 0.3); // ちょうつがいの ちかくは うすむらさき
      glow(ctx, 6, 0, 60, '52,34,30', 0.75); // おくは かげ
      glow(ctx, 30, 6, 40, '40,26,24', 0.5);
    });

    // ---- 下の からの うちがわ（むこうの ふち） ----
    const back = [];
    for (let i = 0; i <= 24; i++) { const [x, y] = rimAt(i / 24); back.push([x, 2 * (SHELL_RIM.y + x * SHELL_RIM.tilt) - y]); }
    const mouth = [...back, ...Array.from({ length: 23 }, (_, i) => rimAt(1 - (i + 1) / 24))];
    shape(ctx, mouth, lgrad(ctx, 0, -3, 0, 21, ['#5a4640', '#8d776c', '#c9b8a8']), 'rgba(74,53,36,0.8)', 0.6);

    // ---- タコ: からだは からの なか。どうは 目の うしろに ちぢめて いる ----
    const arm = (spine, k = 1) => snake(spine, OC_W.map((w) => w * k), 46);
    const up = [
      { A: arm([[-20, -4], [-37, -6], [-51, -14], [-60, -26], [-70, -30], [-73, -23], [-68, -20]], 0.8), under: 'up', from: 0.42, open: 0.85 },
      { A: arm([[8, -4], [27, -7], [44, -13], [55, -22], [63, -25], [66, -18], [61, -14]], 0.8), under: 'down', from: 0.42, open: 0.85 },
    ];
    const over = [
      { A: arm([[-20, 2], [-33, 9], [-44, 17], [-51, 27], [-46, 35], [-39, 33], [-40, 28]], 0.92), under: 'up', from: 0.42, open: 0.85 },
      { A: arm([[8, 2], [23, 9], [35, 15], [43, 25], [38, 34], [31, 33], [31, 28]], 0.92), under: 'down', from: 0.4, open: 0.85 },
      { A: arm([[-9, 4], [-14, 14], [-20, 24], [-19, 34], [-10, 38], [-5, 33]], 0.94), under: 'up', from: 0.36, open: 0.85 },
      { A: arm([[-1, 4], [6, 14], [11, 23], [8, 32], [14, 39], [21, 38]], 0.9), under: 'down', from: 0.5, open: 0.7 },
    ];
    const mant = trim(blob([{ e: [20, -19, 24, 17, -0.1] }, { c: [2, -19, 13, 16, -20, 13] }], { k: 8 }), 72);
    shape(ctx, mant, skin, OC.edge, 0.8);
    within(ctx, mant, () => {
      const g = [];
      for (let i = 0; i < 900; i++) {
        const k = Math.sin((Math.sqrt((i + 0.5) / 900) * PI) / 2);
        const a = i * 2.39996 + rnd() * 0.3;
        g.push([18 + Math.cos(a) * 27 * k, -19 + Math.sin(a) * 18 * k, (0.4 + rnd() * 0.3) * (1.08 - 0.5 * k), rnd() + 0.1 - k * 0.2]);
      }
      ocGrains(ctx, g);
      dotsAt(ctx, [[22, -30, 0.9], [33, -25, 1], [28, -17, 0.8], [38, -16, 0.8], [15, -33, 0.7]], 'rgba(250,240,216,0.85)');
      for (let k = 0; k < 8; k++) stroke(ctx, mant, 'rgba(40,20,8,0.075)', 1 + k * 2.2);
      glow(ctx, 26, -6, 24, '30,18,12', 0.45);
      glow(ctx, 16, -30, 12, '255,242,212', 0.2);
    });
    const all = [...up, ...over];
    const roots = all.flatMap(({ A }) => chain([[...A.c[2], 5.4], [...A.c[9], 5.2], [...A.c[15], 4.3]], 8));
    const head = trim(blob([{ e: [-6.5, -23, 12.5, 11, 0.05] }, { e: [-7, -7, 17, 14, 0] }, { e: [-16, -29.4, 5, 4.2, -0.16], k: 3 }, { e: [2.4, -28.6, 6, 4.8, 0.14], k: 3 }, ...roots], { k: 9 }), 130);
    shape(ctx, head, null, rgrad(ctx, 14, -34, 18, ['rgba(42,27,16,0)', 'rgba(42,27,16,0)', 'rgba(42,27,16,0.5)', OC.edge]), 0.8);
    const texture = () => within(ctx, head, () => {
      const g = [];
      for (let y = -38; y < 34; y += 1.95) for (let x = -44; x < 34; x += 1.95) {
        const q = [x + (rnd() - 0.5) * 1.5, y + (rnd() - 0.5) * 1.5];
        if (Math.hypot(q[0] - K[0], (q[1] - K[1]) * 0.9) > 22 + rnd() * 10 && q[1] > -10) continue;
        g.push([...q, 0.44 + rnd() * 0.35, rnd() + 0.1 - (y + 10) * 0.005]);
      }
      ocGrains(ctx, g);
      dotsAt(ctx, [[-27, -1, 0.9], [-15, -4, 0.9], [-4, 1, 1.1], [-9, -15, 0.8], [12, 4, 0.9], [-19, 9, 0.8]], 'rgba(250,240,216,0.85)');
      for (const [x, y, r, a] of [[-10, 9, 14, 0.24], [10, -4, 12, 0.24], [-26, -5, 10, 0.18], [16, -18, 11, 0.34]]) glow(ctx, x, y, r, '34,20,14', a);
      glow(ctx, -11, -17, 14, '255,238,206', 0.2);
    });
    for (const a of up) shape(ctx, a.A.outline, null, OC.edge, 0.8);
    shape(ctx, head, skin, null); // ここは 下じき。はだの つぶと うでは 下の からを 描いた あとに かさねる

    // ---- 下の からの そとがわ ----
    const N = 96;
    const low = resample(SHELL_LOW, N + 1);
    const front = Array.from({ length: N + 1 }, (_, i) => rimAt(i / N));
    const at = (t, f) => { // t = 左 → 右、f = ふち 0 → そこ 1
      const v = Math.min(N - 0.001, Math.max(0, t * N));
      const i = Math.floor(v);
      const k = v - i;
      const a = [front[i][0] + (front[i + 1][0] - front[i][0]) * k, front[i][1] + (front[i + 1][1] - front[i][1]) * k];
      const b = [low[i][0] + (low[i + 1][0] - low[i][0]) * k, low[i][1] + (low[i + 1][1] - low[i][1]) * k];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    const valve = [...front, ...low.slice().reverse().slice(1, -1)];
    shape(ctx, valve, rgrad(ctx, -26, 12, 94, ['#f8f1e2', '#ece0c8', '#d3bf9d', '#a18463']), '#4a3524', 0.8);
    within(ctx, valve, () => {
      // せいちょうの すじは 3本だけ（たくさん 引くと 木の うつわに 見えた）
      for (const [f, a] of [[0.24, 0.3], [0.5, 0.36], [0.72, 0.3]]) {
        const ln = (d) => Array.from({ length: 31 }, (_, i) => at(i / 30, f + d + 0.012 * Math.sin(i * 1.3)));
        shape(ctx, [...ln(0), ...ln(0.06).reverse()], `rgba(150,108,70,${a * 0.5})`, null);
        stroke(ctx, ln(0), `rgba(104,72,46,${a})`, 0.5);
      }
      // ふとい うね（アカガイの なかまの から）: そこへ むかって あつまる。みぞは こく、うねの せは 明るく
      const RIB = 24;
      const rib = (t, w) => {
        const L = Array.from({ length: 9 }, (_, i) => [i / 8, 0.5 + (t - 0.5) * (1 - 0.34 * (i / 8) ** 1.4)]);
        return [...L.map(([f, q]) => at(q - w * (1 - f * 0.45), f * 1.02)), ...L.map(([f, q]) => at(q + w * (1 - f * 0.45), f * 1.02)).reverse()];
      };
      // 同じ こさの うねは まとめて 1回で ぬる
      const ribs = (d, w, color) => {
        ctx.beginPath();
        for (let k = 0; k <= RIB; k++) trace(ctx, rib((k + d) / RIB, w), true);
        ctx.fillStyle = color;
        ctx.fill();
      };
      ribs(0, 0.0105, 'rgba(104,70,42,0.18)');
      ribs(0, 0.0055, 'rgba(96,64,38,0.3)');
      ribs(0.45, 0.009, 'rgba(255,252,242,0.24)');
      ribs(0.45, 0.0045, 'rgba(255,252,242,0.34)');
      for (const [x, y, r, a] of [[52, 34, 30, 0.4], [10, 48, 30, 0.34], [-40, 46, 22, 0.22], [34, 46, 26, 0.3]]) glow(ctx, x, y, r, '66,42,26', a);
      glow(ctx, -34, 20, 18, '255,252,240', 0.4);
    });
    stroke(ctx, front, '#fbf4e4', 1.5); // ふちの あつみ
    stroke(ctx, front.map(([x, y]) => [x, y + 0.9]), 'rgba(74,53,36,0.6)', 0.4);

    // ---- ふちを こえて かかる うで ----
    within(ctx, valve, () => { for (const { A } of over) for (const w of [0.6, 1.6, 2.6, 3.6]) stroke(ctx, A.c.slice(10).map(([x, y], i) => [x + 0.9, y + 1.1 + i * 0.01]), 'rgba(50,30,18,0.12)', w + 2.4); });
    for (const a of over) shape(ctx, a.A.outline, null, OC.edge, 0.8);
    const cut = [[-60, -50], [70, -50], ...front.slice().reverse().map(([x, y]) => [x, y - 1])];
    within(ctx, cut.map((q) => [...q, 1]), () => { shape(ctx, head, skin, null); });
    up.forEach((a, i) => ocArm(ctx, a.A, { ...a, skin, fade, K, seed: 29310 + i }));
    over.forEach((a, i) => ocArm(ctx, a.A, { ...a, skin, fade, K, seed: 29320 + i }));
    within(ctx, cut.map((q) => [...q, 1]), texture);

    ocFace(ctx, skin, head, 4);
  },
};

// ---------- オワンクラゲ ----------

// オワンクラゲ（よこの すこし 下から。右あがりに かたむけて うく）: ふせた おわんの なかを のぞく すがた。
// 写真で はかった 比（かさの はば = 1）: 高さ 0.45、いぶくろの まるい ところ 0.45〜0.5、下から 見た ときの 口の まるは たて 0.5。
// 上の 半分は あつい すきとおった ゼリーで、うすい 内がわの まく（すじの ある ところ）は その 下に ひくく ある。
// 下から 見るので、手前の ふちが 上に、むこうの ふちが 下に 見える（手前の しょくしゅは 口の まるの まえに たれる）。
// 1つの 立体の 点（半径 r・むき th・高さ z）を 紙に うつして 描く: すじ・ふち・しょくしゅが 同じ 面に のり、ばらばらに ならない
// - ほそい すじは 100ぽん。いぶくろの ふちから かさの ふちまで まっすぐ、同じ くらいの 間かくで
// - 白い カードの 上でも 見える ように、中は 青みの はいいろ、すじは 白＋となりに 青い 線、りんかくと ふちは すこし こく
// - ミズクラゲ（まよこ・4つの わ・下に 4本の うで）、ハナガサクラゲ（外がわの 色つきの しょくしゅ）と ちがう: わも うでも 色も ない
const CJ = { R: 68, H: 59, sin: 0.47, cos: 0.883, tilt: -0.17, st: 0.45, zs: 19 };
const cjAt = (rr, th, z) => {
  const x = rr * Math.sin(th);
  const y = -z * CJ.cos - rr * Math.cos(th) * CJ.sin;
  const c = Math.cos(CJ.tilt);
  const s = Math.sin(CJ.tilt);
  return [x * c - y * s, x * s + y * c];
};
// ふちは まんまるに せず ゆるく 波うつ（およぐ とき ふちが しなる）
const cjRim = (th, k = 1) => cjAt(CJ.R * k * (1 + 0.012 * Math.sin(3 * th + 0.6) + 0.01 * Math.sin(5 * th + 2)), th, 2.6 * Math.sin(2 * th + 0.8) + 1.3 * Math.sin(5 * th));
// 内がわの まく: q = 0 いぶくろの ふち → 1 かさの ふち
const cjSub = (q, th) => {
  if (q >= 1) return cjRim(th);
  const e = cjRim(th);
  const f = cjAt(CJ.R, th, 0);
  const p = cjAt(CJ.R * (CJ.st + (1 - CJ.st) * q), th, CJ.zs * (1 - q ** 2.4));
  return [p[0] + (e[0] - f[0]) * q * q, p[1] + (e[1] - f[1]) * q * q];
};
// ゼリーの 外がわ: a = 0 てっぺん → PI/2 ふち。まるみは 上が ひろい おわん
const cjOut = (a, th) => {
  const p = cjAt(CJ.R * Math.sin(a) ** 0.86, th, CJ.H * Math.cos(a) ** 1.06);
  const k = Math.sin(a) ** 6;
  const e = cjRim(th);
  const f = cjAt(CJ.R, th, 0);
  return [p[0] + (e[0] - f[0]) * k, p[1] + (e[1] - f[1]) * k];
};
const CJ_N = 100;
let cjCache = null;
// 形は いちどだけ 計算して おぼえる（2まいの 絵で 同じ 形を 使う）
function cjShape() {
  if (cjCache) return cjCache;
  const rnd = seeded(29401);
  const loop = (fn, n = 72) => Array.from({ length: n }, (_, i) => fn((i / n) * PI * 2));
  const mouth = loop((th) => cjRim(th), 90);
  // かさ ぜんたいの りんかく: ゼリーの 面の いちばん 外がわ。むき ごとに まんなかから いちばん 遠い 点を とる
  const mid = cjAt(0, 0, CJ.H * 0.25);
  const far = new Array(96).fill(null);
  const put = (p) => {
    const a = Math.atan2(p[1] - mid[1], p[0] - mid[0]);
    const b = Math.floor(((a + PI) / (PI * 2)) * 96) % 96;
    const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]);
    if (!far[b] || d > far[b][2]) far[b] = [p[0], p[1], d];
  };
  for (let i = 0; i <= 60; i++) for (let j = 0; j < 180; j++) put(cjOut(((i / 60) * PI) / 2, (j / 180) * PI * 2));
  const bell = resample([...far.filter(Boolean), far.find(Boolean)].map(([x, y]) => [x, y]), 80).slice(0, 79);
  // すじ
  const ribs = [];
  for (let k = 0; k < CJ_N; k++) {
    const th = ((k + 0.5 + (rnd() - 0.5) * 0.3) / CJ_N) * PI * 2;
    ribs.push({ th, pts: Array.from({ length: 9 }, (_, i) => { const p = cjSub(i / 8, th); return [p[0] + Math.sin(i * 1.4 + k) * 0.14, p[1]]; }) });
  }
  // みじかい しょくしゅ: ふちから 下へ たれ、先が ゆるく まがる
  const fringe = [];
  for (let k = 0; k < 250; k++) {
    const th = ((k + rnd() * 0.8) / 250) * PI * 2;
    const p = cjRim(th);
    const L = (Math.cos(th) > 0.1 ? 3.6 : 5) + rnd() ** 2.2 * 9;
    const sway = (rnd() - 0.5) * 2.6 + Math.sin(th) * 1.6;
    const cu = (rnd() - 0.5) * 3;
    fringe.push({ th, pts: [p, [p[0] + sway * 0.25, p[1] + L * 0.35], [p[0] + sway * 0.7 + cu * 0.3, p[1] + L * 0.72], [p[0] + sway + cu, p[1] + L]] });
  }
  // 長い しょくしゅ: かみの けの ように ほそい。長さも ながれも ちがう
  const long = [[-2.55, 46, 5], [-2.36, 68, 14], [-2.44, 57, 4], [-2.72, 60, 9], [-2.9, 32, 12], [2.96, 70, 12], [2.9, 62, 22], [2.8, 48, 26], [-3.08, 58, 3], [2.62, 38, 13], [2.45, 64, 18], [2.38, 58, 9], [2.2, 44, 12], [2.05, 28, 14], [-2.1, 40, 3], [-1.85, 54, 10], [-1.92, 34, 0], [1.78, 40, 6]].map(([th, L, dx], k) => {
    const p = cjRim(th);
    const am = 1.6 + rnd() * 2.4;
    const ph = rnd() * 6;
    return Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [p[0] + dx * 0.9 * t ** 1.5 + Math.sin(ph + t * (4 + (k % 3))) * am * t, p[1] + L * 0.74 * t]; });
  });
  // 口: いぶくろの まんなかから ほそく さがり、すそが カーテンの ように ひろがる。すその 先は ほそく さける。
  // すそは 2つの かたまり（左・右）に 分かれ、長さは そろえない（4本に 分けて 同じ 長さに すると 鳥の 足に 見えた）
  const top = cjAt(0, 0, CJ.zs);
  const lips = [];
  for (const [side, spine, w, n] of [
    [1, [[1, -1], [1.6, 6], [5, 12], [10.6, 16.4], [15.8, 18.4]], [4.4, 3, 4, 8.4, 12.6], 13],
    [-1, [[0, -1], [0.2, 7], [-1.2, 14], [-4.4, 20], [-7, 25]], [5, 3.4, 5, 10, 13.6], 14],
  ]) {
    const S = snake(spine.map(([x, y]) => [top[0] + x, top[1] + y]), w, 22);
    const [a, b, c, d] = [S.up[21], S.down[21], S.c[21], S.c[17]];
    const ul = Math.hypot(c[0] - d[0], c[1] - d[1]) || 1;
    const [ux, uy] = [(c[0] - d[0]) / ul, (c[1] - d[1]) / ul];
    const hem = [];
    const folds = [];
    const hairs = [];
    for (let i = 0; i <= n * 2; i++) {
      const t = i / (n * 2);
      const e = 2.6 * Math.sin(t * PI) + 1.3 * Math.sin(t * 13 + side * 2) + (i % 2 ? 0.45 : -0.35);
      const q = [a[0] + (b[0] - a[0]) * t + ux * e, a[1] + (b[1] - a[1]) * t + uy * e];
      hem.push(q);
      if (i % 2) hairs.push([q, [q[0] + ux * 1.4 + (rnd() - 0.5), q[1] + uy * 1.4], [q[0] + ux * (1.8 + rnd() * 2.2) + (rnd() - 0.5) * 1.2, q[1] + uy * (1.8 + rnd() * 2.2) + rnd()]]);
      if (i % 4 === 2) folds.push([S.c[8 + Math.round(rnd() * 3)], [(S.c[15][0] * 2 + q[0]) / 3 + (S.up[15][0] - S.down[15][0]) * (0.5 - t) * 0.5, (S.c[15][1] * 2 + q[1]) / 3 + (S.up[15][1] - S.down[15][1]) * (0.5 - t) * 0.5], q]);
    }
    lips.push({ pts: [...S.up.slice(0, 20), ...hem, ...S.down.slice(0, 20).reverse()], folds, hairs, c: S.c });
  }
  const stomach = loop((th) => cjAt(CJ.R * CJ.st * (1 + 0.02 * Math.sin(4 * th)), th, CJ.zs), 48);
  cjCache = { mouth, bell, ribs, fringe, long, lips, stomach, top };
  return cjCache;
}

// C = 色の くみ。白い カード用と、くらやみ用
const CJ_DAY = {
  jelly: ['#f7fafc', '#ebf2f7', '#dce7ef', '#c9d9e5'], edge: 'rgba(84,112,138,0.95)', band: 'rgba(255,255,255,0.5)', rimShade: 'rgba(76,114,150,0.06)',
  inside: ['#e2ecf3', '#c8d8e4', '#a6bfd1'], rib: 'rgba(255,255,255,0.95)', ribLine: 'rgba(66,98,130,0.6)', near: 'rgba(78,116,152,0.42)',
  stomach: ['rgba(250,253,255,0.95)', 'rgba(226,238,247,0.9)', 'rgba(188,210,228,0.85)'], stomachEdge: 'rgba(76,108,140,0.6)', fold: 'rgba(110,144,174,0.3)',
  lip: '#fdfeff', lipRGB: '252,254,255', lipA: 0.98, lipLineRGB: '70,100,132', foldShade: 'rgba(104,140,172,0.15)', lipLine: 'rgba(70,104,140,0.85)', hair: '#7493ad', hairW: 0.62, thread: 'rgba(84,114,142,0.9)', cord: '#fbfdff', shine: 0.95,
};
const CJ_NIGHT = {
  jelly: ['rgba(120,170,214,0.3)', 'rgba(84,134,184,0.22)', 'rgba(60,104,156,0.2)', 'rgba(96,150,200,0.3)'], edge: 'rgba(150,196,230,0.75)', band: 'rgba(150,196,230,0.12)', rimShade: 'rgba(150,200,240,0.03)',
  inside: ['rgba(44,84,130,0.5)', 'rgba(26,58,98,0.55)', 'rgba(20,48,84,0.55)'], rib: 'rgba(160,204,234,0.55)', ribLine: 'rgba(6,18,38,0.4)', near: 'rgba(150,196,230,0.2)',
  stomach: ['rgba(150,190,222,0.34)', 'rgba(110,156,198,0.26)', 'rgba(90,136,182,0.24)'], stomachEdge: 'rgba(160,204,234,0.45)', fold: 'rgba(170,210,236,0.2)',
  lip: 'rgba(196,222,240,0.85)', lipRGB: '186,214,234', lipA: 0.8, lipLineRGB: '60,100,142', foldShade: 'rgba(50,92,138,0.2)', lipLine: 'rgba(40,76,116,0.7)', hair: 'rgba(120,170,204,0.7)', hairW: 0.55, thread: 'rgba(130,176,210,0.5)', cord: 'rgba(170,214,236,0.8)', shine: 0.35,
};
function crystalBell(ctx, C, tail = 1) {
  const { mouth, bell, ribs, fringe, long, lips, stomach, top } = cjShape();
  const isNear = (th) => Math.cos(th) > 0;
  // むこうの ふちの しょくしゅ（下に たれる）
  lines(ctx, long.map((l) => l.map((q, i) => (tail !== 1 ? [l[0][0] + (q[0] - l[0][0]) * tail, l[0][1] + (q[1] - l[0][1]) * tail] : q))), C.thread, 0.5);
  lines(ctx, fringe.filter((f) => !isNear(f.th)).map((f) => f.pts), C.hair, C.hairW);

  // かさ: すきとおった ゼリー
  const [x0, y0, x1, y1] = bbox(bell);
  shape(ctx, bell, lgrad(ctx, -34, y0, 26, y1, C.jelly), null);
  within(ctx, bell, () => {
    // あつい ゼリーの まるみ: ふちへ 少しずつ こく
    for (let k = 0; k < 10; k++) shape(ctx, bell, null, C.rimShade, 1.4 + k * 2);
    // ゼリーごしに 見える 手前の すじ（内がわの まくの もりあがり）
    const crest = [];
    const nearRibs = [];
    for (let i = 0; i <= 50; i++) {
      const th = -PI / 2 + (i / 50) * PI;
      const L = Array.from({ length: 11 }, (_, k) => cjSub(k / 10, th));
      const m = L.reduce((q, p, k) => (p[1] < L[q][1] ? k : q), 0);
      crest.push(L[m]);
      if (m < 10 && Math.abs(th) < 1.05) nearRibs.push(L.slice(m));
    }
    shape(ctx, [...crest, ...Array.from({ length: 31 }, (_, i) => cjRim(PI / 2 - (i / 30) * PI))], C.band, null);
    lines(ctx, nearRibs, C.near, 0.45);
    stroke(ctx, crest, C.near, 0.5);
    // つや
    const arc = (a, t0, t1) => Array.from({ length: 13 }, (_, i) => cjOut(a, t0 + ((t1 - t0) * i) / 12));
    for (const [a, t0, t1, w, al] of [[1.02, -1.12, -0.35, 3.6, 0.8], [0.62, -1.0, 0.2, 2, 0.55], [1.2, 0.72, 1.2, 2.2, 0.6]]) shape(ctx, snake(arc(a, t0, t1), [0.3, w * 0.8, w, w * 0.7, 0.3], 26).outline, `rgba(255,255,255,${al * C.shine})`, null);
  });
  shape(ctx, bell, null, C.edge, 0.7);

  // かさの なか（下から のぞいた ところ）
  const b = bbox(mouth);
  shape(ctx, mouth, lgrad(ctx, 0, b[1], 0, b[3], C.inside), null);
  within(ctx, mouth, () => {
    const L = ribs.map((r) => r.pts);
    lines(ctx, L.map((l) => l.map(([x, y]) => [x + 0.52, y + 0.2])), C.ribLine, 0.55);
    lines(ctx, L, C.rib, 0.78);
    // いぶくろ: うすい まるい まく
    shape(ctx, stomach, rgrad(ctx, top[0] - 8, top[1] - 4, 36, C.stomach), C.stomachEdge, 0.6);
    within(ctx, stomach, () => {
      const f = [];
      for (let i = 0; i < 9; i++) { const th = (i / 9) * PI * 2 + 0.3 * Math.sin(i * 2.7); f.push([0.04, 0.3, 0.5 + 0.12 * Math.sin(i * 2.3)].map((q, k) => cjAt(CJ.R * CJ.st * q, th + k * 0.16, CJ.zs))); }
      lines(ctx, f, C.fold, 0.7); // 口へ あつまる あわい ひだ
    });
    // むこうの ふちの 内がわの かげ
    stroke(ctx, mouth, C.near, 2.6);
  });
  // 口（上の つけねは いぶくろの まくに とける）
  for (const l of lips) {
    const fadeTop = (rgb, al) => lgrad(ctx, 0, top[1] - 1, 0, top[1] + 9, [`rgba(${rgb},0)`, `rgba(${rgb},${al * 0.75})`, `rgba(${rgb},${al})`]);
    lines(ctx, l.hairs, C.lipLine, 0.6);
    lines(ctx, l.hairs, C.lip, 0.3);
    shape(ctx, l.pts, fadeTop(C.lipRGB, C.lipA), fadeTop(C.lipLineRGB, 0.85), 0.45);
    within(ctx, l.pts, () => {
      lines(ctx, l.folds.map((f) => f.map(([x, y]) => [x + 0.5, y])), C.foldShade, 1.5);
      lines(ctx, l.folds, C.foldShade, 0.5);
    });
  }
  // ふち: 白い ほそい おびと こい 線
  shape(ctx, mouth, null, C.edge, 2);
  shape(ctx, mouth, null, C.cord, 1.15);
  // 手前の ふちの しょくしゅ（口の まるの 前に たれる）
  const nearF = fringe.filter((f) => isNear(f.th)).map((f) => f.pts);
  lines(ctx, nearF.map((l) => l.map(([x, y]) => [x + 0.34, y + 0.1])), C.hair, C.hairW);
  lines(ctx, nearF, C.cord, 0.55);
}

const crystalJelly = {
  group: 'jelly', level: 2, similar: ['jellyfish', 'flowerHatJelly', 'combJelly'],
  box: [-73, -63, 74, 79],
  draw(ctx) {
    crystalBell(ctx, CJ_DAY);
  },
};

// 2まいめ: くらやみで ふちだけが みどりに ひかる（かさ ぜんたいは 光らない）。
// 夜の 青は まるい ぼかしで 白い カードへ とかす（四角い 黒を しくと カードから 切りはなされる）
const crystalJellyGlow = {
  box: [-95, -89, 95, 101],
  draw(ctx) {
    const cy = 6;
    const R = 95;
    const g = ctx.createRadialGradient(0, cy, 0, 0, cy, R);
    for (const [t, a] of [[0, 1], [0.62, 1], [0.7, 0.96], [0.77, 0.84], [0.84, 0.6], [0.9, 0.34], [0.95, 0.13], [1, 0]]) g.addColorStop(t, `rgba(${Math.round(16 - t * 6)},${Math.round(40 - t * 16)},${Math.round(76 - t * 26)},${a})`);
    disc(ctx, 0, cy, R, g);
    crystalBell(ctx, CJ_NIGHT, 0.8);
    const { mouth } = cjShape();
    // 光: ぼんやりした わ → 小さな 光の つぶ
    for (const [w, a] of [[15, 0.045], [11, 0.06], [8, 0.08], [5.4, 0.12], [3.4, 0.22]]) shape(ctx, mouth, null, `rgba(70,255,140,${a})`, w);
    shape(ctx, mouth, null, 'rgba(110,255,160,0.75)', 1.2);
    const rnd = seeded(29480);
    const spots = Array.from({ length: 92 }, (_, i) => { const p = cjRim(((i + rnd() * 0.5) / 92) * PI * 2); return [p[0], p[1], 0.75 + rnd() * 0.5]; });
    dotsAt(ctx, spots.map(([x, y, q]) => [x, y, q * 1.9]), 'rgba(80,255,140,0.35)');
    dotsAt(ctx, spots, '#a8ffc4');
    dotsAt(ctx, spots.map(([x, y, q]) => [x, y, q * 0.45]), '#f2fff4');
  },
};

// ---------- まとめ ----------

export const SPECIES = { spearSquid, oceanOctopus, crystalJelly };
export const MARK_POINTS = {
  spearSquid: [sp(0.95, 0), sp(0.56, 0.15), sp(-0.2, 0.09), sp(0.27, -0.03)],
  oceanOctopus: [[-23.6, -12.6], [-7.2, -37.7], [44, -30], [40, 18]],
  crystalJelly: [[-34, -44], [-36, 14], [30, 36], [11, 0]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
oceanOctopus.alt = { ...oceanOctopusShell, marks: [[0, -23.6, -8.6], [1, -7.2, -33.7], [2, 28, -22, 1]] };
crystalJelly.alt = { ...crystalJellyGlow, marks: [[0, -28, -44], [2, 30, 38]] };
