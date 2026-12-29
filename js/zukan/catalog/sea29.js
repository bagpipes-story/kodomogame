// catalog/sea29.js — うみの ずかん画（v0.57.0 で 足した 21種の うち 3種: ヤリイカ・イイダコ・オワンクラゲ）。
// きまりは sea.js の 先頭と 同じ。どれも 本物の 写真で 体の 比を はかって から 形を 決めた（写真は なぞらない・リポジトリに 入れない）。
// - 名前と 見分けポイントは js/i18n/zukan/sea.js

import {
  PI, ell, trace, shape, stroke, disc, oval, within,
  lgrad, rgrad, resample, seeded, snake, bbox, blob, chain,
} from '../draw.js';

// ---------- 部品 ----------

// 小さな 点を たくさん 打つ（何千こも ある）。60こずつ 1つの パスに まとめる:
// ぜんぶを 1つに すると かさなりを しらべる 手間が ふえて おそい（はかると 60こずつが いちばん はやく、4わり へった）
function dotsAt(ctx, list, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < list.length; i += 60) {
    ctx.beginPath();
    for (let j = i; j < Math.min(list.length, i + 60); j++) {
      const [x, y, r] = list[j];
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, PI * 2);
    }
    ctx.fill();
  }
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
// - 色は とれたての すきとおった クリームいろ（写真で いちばん 多い。ももいろは しんで 時間が たった もの）に、ちゃいろの こまかい てん。
//   地の 色を あかるく のこし、てんを 小さく する（地も てんも こくすると 木の ように 見えた）。てんは せなかの まんなかほど こむ（帯の ふちは 作らず 少しずつ へらす）
// - ひれは うすくて すける。すじは 入れない（魚の ひれに 見える。写真にも ない）。前の ふちから いちばん 広い ところに かけて 赤ちゃいろの ふちどり
// - うで 8本は 1つの たばに そろえ、ながい うで 2本は その あいだから 出る ほそく うすい 色の もの（ひらいた うでは とげの かんむりに 見えた）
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
    const edge = 'rgba(112,78,50,0.88)';
    const rnd = seeded(29101);
    // はば方向の グラデーション（上がわの ふち → 下がわの ふち）
    const across = (u, w, stops) => lgrad(ctx, ...sp(u, -w), ...sp(u, w), stops);

    // ---- うで 8ほん（うしろの もの → 手前の もの）と ながい うで 2ほん。1本ずつ 長さと まがりを かえる。外がわの うでは はばが ひろく、ひれの ような へりが ある ----
    const R = -0.075; // うでの つけね（あたまの 前）
    const armDefs = [
      { s: [[R, -0.03], [-0.145, -0.05], [-0.222, -0.066], [-0.282, -0.052]], w: [6, 5, 3.2, 0.5] },
      { s: [[R, 0.03], [-0.145, 0.05], [-0.215, 0.066], [-0.28, 0.068]], w: [6, 5, 3.2, 0.5] },
      { s: [[R, -0.012], [-0.15, -0.016], [-0.23, -0.022], [-0.318, -0.014]], w: [5.6, 4.8, 3, 0.5] },
      { s: [[R, 0.014], [-0.15, 0.02], [-0.235, 0.024], [-0.306, 0.036]], w: [5.6, 4.8, 3, 0.5] },
      { s: [[R + 0.01, -0.04], [-0.135, -0.068], [-0.21, -0.094], [-0.276, -0.092]], w: [7, 6.6, 4.4, 0.6], keel: -1 },
      { s: [[R + 0.01, 0.042], [-0.135, 0.07], [-0.206, 0.099], [-0.272, 0.107]], w: [7.2, 7, 4.6, 0.6], keel: 1 },
      { s: [[R, -0.022], [-0.145, -0.034], [-0.21, -0.04], [-0.274, -0.034]], w: [5.4, 5, 3.1, 0.5] },
      { s: [[R, 0.02], [-0.145, 0.032], [-0.21, 0.044], [-0.264, 0.05]], w: [5.4, 5, 3.1, 0.5] },
    ];
    const arms = armDefs.map((d) => ({ ...d, A: snake(spAll(d.s), d.w, 26) }));
    const tents = [
      { s: [[R, -0.004], [-0.17, 0.0], [-0.27, 0.006], [-0.35, -0.004], [-0.425, -0.024]], w: [2.2, 1.6, 1.3, 1.3, 1.4, 2, 2, 0.4] },
      { s: [[R, 0.016], [-0.17, 0.03], [-0.265, 0.046], [-0.34, 0.062], [-0.4, 0.064]], w: [2.2, 1.6, 1.3, 1.3, 1.4, 2, 2, 0.4] },
    ].map((d) => snake(spAll(d.s), d.w, 30));
    const head = spAll([[0.03, -0.062], [-0.01, -0.062], [-0.05, -0.066], [-0.078, -0.06], [-0.1, -0.046], [-0.108, 0], [-0.1, 0.048], [-0.078, 0.062], [-0.05, 0.068], [-0.01, 0.064], [0.03, 0.064]]);
    const skin = '#f1e9d5';
    // つけねでは 線を 出さない（あたまと うでが 1つに つながる）
    const K = sp(-0.05, 0);
    const fade = (rgb, a, r0 = 9, r1 = 17) => rgrad(ctx, ...K, r1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`], ...K, r0);

    for (const T of tents) {
      shape(ctx, T.outline, '#f8f3e6', 'rgba(132,102,74,0.75)', 0.4);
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
        dotsAt(ctx, pt, 'rgba(134,66,36,0.55)');
        stroke(ctx, E2.slice(4), fade('255,250,240', 0.7), 1);
      });
      stroke(ctx, [...A.up, A.outline[27], ...A.down.slice().reverse()], fade('112,74,48', 0.85), w[0] > 7 ? 0.5 : 0.42);
    }

    // ---- ひれ: 左右 あわせて 長い ひしがた。手前（下）を すこし 大きく（ななめ上から 見て いる ため） ----
    const finOf = (sd, k) => spAll([[0.38, sd * 0.05], [0.395, sd * 0.098], [0.43, sd * 0.129 * k], [0.472, sd * 0.17 * k], [0.51, sd * 0.206 * k], [0.545, sd * 0.225 * k], [0.582, sd * 0.212 * k], [0.635, sd * 0.158 * k], [0.695, sd * 0.111 * k], [0.77, sd * 0.073 * k], [0.85, sd * 0.045 * k], [0.93, sd * 0.024], [0.98, sd * 0.01], [0.98, 0], [0.7, 0]]);
    for (const [sd, k] of [[-1, 0.98], [1, 1.07]]) {
      const F = finOf(sd, k);
      shape(ctx, F, across(0.55, 0.23, sd < 0 ? ['rgba(242,233,214,0.8)', 'rgba(250,247,238,0.72)', 'rgba(241,234,216,0.9)'] : ['rgba(239,232,213,0.9)', 'rgba(249,246,236,0.72)', 'rgba(241,231,210,0.8)']), null);
      within(ctx, F, () => {
        // 赤ちゃいろの てん: ふちに ちかいほど こむ。いちばん 広い ところの まわりに あつまる
        const outer = resample(F.slice(1, 13), 60);
        const root = resample(spAll([[0.4, sd * 0.09], [0.6, sd * 0.07], [0.8, sd * 0.03], [0.98, 0]]), 60);
        const pt = [];
        for (let i = 0; i < 520; i++) {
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
      ctx.fillStyle = across(-0.05, 0.07, ['rgba(146,116,78,0.3)', 'rgba(255,250,240,0.1)', 'rgba(255,250,240,0)', 'rgba(134,104,68,0.32)']);
      const [x0, y0, x1, y1] = bbox(head);
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      const pt = [];
      for (let i = 0; i < 230; i++) {
        const v = (rnd() + rnd() + rnd() - 1.5) * 0.06;
        pt.push([...sp(-0.112 + rnd() * 0.14, v - 0.004), 0.28 + rnd() * 0.26]);
      }
      dotsAt(ctx, pt, 'rgba(128,68,40,0.62)');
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
        ctx.fillStyle = lgrad(ctx, ...inn, ...out, ['rgba(150,120,84,0.9)', 'rgba(166,166,110,0.75)', 'rgba(176,192,184,0.45)', 'rgba(255,255,255,0.1)', 'rgba(116,124,134,0.6)']);
        ctx.fillRect(c[0] - rx - 2, c[1] - rx - 2, rx * 2 + 4, rx * 2 + 4);
      });
      const q = sp(u - 0.002, v + Math.sign(v) * (near ? 0.009 : 0.013));
      oval(ctx, ...q, near ? 2.1 : 1.8, near ? 1.35 : 0.6, '#17151a', 'rgba(70,78,80,0.55)', 0.4, -SPEAR.a);
      // あたまの はだが 目の 上に うすく かぶさる
      within(ctx, E, () => {
        for (let k = 0; k < 9; k++) oval(ctx, ...sp(u - 0.002, v - Math.sign(v) * 0.05), rx * 1.25 - k * 0.12, ry * 1.06 - k * 0.26, 'rgba(228,216,190,0.2)', null, 0, -SPEAR.a);
      });
      if (near) disc(ctx, q[0] - 0.7, q[1] - 0.45, 0.32, 'rgba(255,255,255,0.85)');
    };
    eyeAt(-0.047, -0.056, 4.7, 2.2, false);
    eyeAt(-0.045, 0.054, 5, 3.2, true);

    shape(ctx, mantle, across(0.2, 0.105, ['#ddd4b8', '#f8f4e7', '#f1ebd6', '#ece4cb', '#f7f2e4', '#d9cfb1']), null);
    within(ctx, mantle, () => {
      // 先へ いくほど 細いので、まるみの かげは 両ふちに そって こまかい 段で 入れる
      // （うすすぎる 色を 何度も かさねると、まるめの ずれで みどりっぽく なる。1だんの こさを 0.04 くらいに する）
      for (let k = 0; k < 7; k++) {
        stroke(ctx, spAll(side(1)), 'rgba(140,116,74,0.04)', 0.8 + k * 1.7);
        stroke(ctx, spAll(side(-1)), 'rgba(140,118,80,0.03)', 0.8 + k * 1.4);
      }
      // せなかの うすい 色: てんの すきまに すこしだけ 色を さす。はばを 少しずつ かえて かさね、帯の ふちを 見せない
      for (let k = 0; k < 8; k++) {
        const f = 0.94 - k * 0.095;
        shape(ctx, spAll([...SPEAR_W.map(([u, w]) => [u, -w * f - w * 0.08]), ...SPEAR_W.map(([u, w]) => [u, w * f - w * 0.08]).reverse()]), 'rgba(176,120,66,0.03)', null);
      }
      // すけて 見える ほね（ペンの ような なんこつ）: ほそい 線だけ
      stroke(ctx, spAll([[0.0, -0.008], [0.5, -0.006], [0.97, 0]]), 'rgba(160,118,76,0.3)', 1.1);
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
          const p = Math.exp(-((d / 0.72) ** 4)) * 0.74 + 0.05;
          if (rnd() > p) continue;
          const q = sp(u + (rnd() - 0.5) * step, v);
          (rnd() < 0.17 ? big : small).push([...q, 0]);
        }
      }
      small.forEach((q) => { q[2] = 0.22 + rnd() * 0.15; });
      big.forEach((q) => { q[2] = 0.38 + rnd() * 0.18; });
      dotsAt(ctx, small, 'rgba(126,72,42,0.68)');
      dotsAt(ctx, big, 'rgba(156,92,54,0.55)');
      // ぬれた つや
      const wet = snake(spAll([[0.05, -0.052], [0.2, -0.056], [0.36, -0.052]]), [0.3, 2, 2.4, 1.8, 0.3], 24);
      shape(ctx, wet.outline, 'rgba(255,255,255,0.4)', null);
      const wet2 = snake(spAll([[0.42, -0.045], [0.55, -0.036], [0.64, -0.028]]), [0.3, 1.3, 1.3, 0.3], 16);
      shape(ctx, wet2.outline, 'rgba(255,255,255,0.32)', null);
    });
    // りんかく: 前は はっきり、ひれの つけねでは うすく（ひれが からだから 生えて 見える ように）
    const along = lgrad(ctx, ...sp(0, 0), ...sp(1, 0), ['rgba(112,78,50,0.9)', 'rgba(112,78,50,0.9)', 'rgba(112,78,50,0.75)', 'rgba(142,108,74,0.32)', 'rgba(142,108,74,0.3)', 'rgba(128,92,60,0.4)', 'rgba(112,78,50,0.85)', 'rgba(112,78,50,0.9)']);
    for (const sd of [-1, 1]) stroke(ctx, [...spAll(side(sd)), sp(1.004, 0)], along, 0.6);
    // 胴の 前の ふち: まんなかが すこし とがって あたまに かぶさる
    stroke(ctx, spAll([[0.001, -0.0905], [-0.008, -0.05], [-0.022, 0.004], [-0.007, 0.05], [0.001, 0.0905]]), 'rgba(112,78,50,0.85)', 0.55);
    stroke(ctx, spAll([[0.006, -0.088], [-0.001, -0.05], [-0.014, 0.004], [0.001, 0.05], [0.006, 0.088]]), 'rgba(255,252,244,0.75)', 0.8);
  },
};

// ---------- イイダコ ----------

// イイダコ（ななめ 前・すこし 上から。あたまが 左、どうが 右うしろ）: すなの うえに ひくく すわる 小さな タコ。
// 写真で はかった 比（目と 目の あいだ = 1）: 目から 金いろの わまで 0.4〜0.65（わは 目の すぐ 外がわ・下）、わの 大きさ 0.14〜0.3、
// わの まわりの くらい もようは わの 1.7ばい、しろっぽい もようは はば 0.44・高さ 0.25。どうの ふくろは 長さ : はば = 1.45 : 1 の たまごがた。
// うでは つけねの 太さが どうの はばの 0.37、つけねは ひろい まくで つながり、先は 糸の ように ほそい。
// - いちばんの しるしは 金いろの わ。ただし 目と 同じ 明るさ・太さに すると「目が 4つ」に 見える ので、わは ほそく にぶい 金に し、
//   まわりを 大きく やわらかく くらくする。目は だいだいの ほそい 三日月と 黒い ひとみで、あたまの 外がわを むく（写真と 同じ。正面を むかせると カエルの 顔に なった）
// - はだは もりあがった 小さい つぶが びっしり。ところどころ 大きめの 白い てん。うでには 長い むきの こい すじ
// - うでは 砂に ねかせる。きゅうばんは ふつう 地めんの がわの ふちに でこぼこで 見えるだけ。めくれた ところだけ 2れつ 見せる
// - マダコ・ミズダコ・ヒョウモンダコは「ふくろが 上・うでを 左右に ひろげた すがた」なので、こちらは ふくろを よこに たおして すわらせ、かげで 分ける
const OC = {
  edge: '#33251c',
  skin: ['#c4af96', '#a28c76', '#807060', '#5f5044', '#463a33'],
  pale: '#efe4d0',
};
// blob の りんかくは 点が とても 多い。何度も ふちを なぞるので 先に へらす
const trim = (pts, n) => resample([...pts, pts[0]], n + 1).slice(0, n);
// どうと あたまの 形は いちどだけ 計算して おぼえる（まぜる 計算が 重い。形は いつも 同じ）
const ocMemo = {};
const once = (key, make) => (ocMemo[key] ??= make());
const ocSkin = (ctx, x = -20, y = -44, r = 128) => rgrad(ctx, x, y, r, OC.skin);
// まんなか K の ちかくでは 出さない 色（うでの つけねに 線や かげを 作らず、からだと 1つに つなぐ）
const ocFade = (ctx, K, r0, r1) => (rgb, a) => rgrad(ctx, ...K, r1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`], ...K, r0);

// はだの つぶ [x, y, 半径, 明るさ]: 右下に 小さな かげを つけて もりあげる（点だけだと 水玉もように 見えた）
function ocWarts(ctx, list) {
  const lo = [];
  const hi = [];
  for (const q of list) if (q[3] > 0.16) (q[3] > 0.55 ? hi : lo).push(q); // くらい つぶは はだに まぎれて 見えないので 打たない（はやく なる）
  dotsAt(ctx, list.filter((q) => q[3] > 0.32 && q[2] > 0.46).map(([x, y, r]) => [x + r * 0.42, y + r * 0.5, r * 1.12]), 'rgba(38,26,20,0.36)');
  dotsAt(ctx, lo, 'rgba(188,166,136,0.42)');
  dotsAt(ctx, hi, 'rgba(226,208,178,0.55)');
}
// どうの まるみ: ふちへ むかって なめらかに くらく する（太い 線を かさねると 輪の すじが 見えた）
function ocRound(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, ['rgba(40,25,15,0)', 'rgba(40,25,15,0)', 'rgba(40,25,15,0)', 'rgba(40,25,15,0.06)', 'rgba(40,25,15,0.17)', 'rgba(40,25,15,0.31)', 'rgba(40,25,15,0.46)']);
  ctx.fillRect(-rx, -rx * 1.3, rx * 2.2, rx * 2.6);
  ctx.restore();
}
const OC_SPOT = 'rgba(246,240,226,0.82)';
function ocSpots(ctx, list) {
  dotsAt(ctx, list.map(([x, y, r]) => [x + r * 0.35, y + r * 0.45, r * 1.15]), 'rgba(38,26,20,0.3)');
  dotsAt(ctx, list, OC_SPOT);
}

// うで 1ぽん。A = snake の 形。side = きゅうばんの がわ（'up' | 'down'）、from = ふちの でこぼこの はじまり、
// open = [[t, 0〜1], …] うらがわが どれだけ こちらを むくか（はばの わりあい）。めくれた ところだけ 2れつの きゅうばんが 見える
function ocArm(ctx, A, { side = 'down', from = 0.25, open = [[0, 0]], seed = 1, skin, fade, K = null, bare = 21, shade = 0 }) {
  const rnd = seeded(seed);
  const M = A.c.length;
  const E = A[side];
  const D = side === 'up' ? A.down : A.up;
  const ds = Math.hypot(A.c[2][0] - A.c[1][0], A.c[2][1] - A.c[1][1]) || 1;
  // i = 芯に そった 場所、v = はば（＋1 きゅうばんの ふち ← 0 → −1 せなかの ふち）
  const P = (i, v) => {
    const a = Math.max(0, Math.min(M - 2, Math.floor(i)));
    const k = i - a;
    const S = v < 0 ? D : E;
    const f = Math.abs(v);
    const q = (j, m) => A.c[j][m] + (S[j][m] - A.c[j][m]) * f;
    return [q(a, 0) + (q(a + 1, 0) - q(a, 0)) * k, q(a, 1) + (q(a + 1, 1) - q(a, 1)) * k];
  };
  const wAt = (i) => A.wAt(i / (M - 1));
  const oAt = (i) => table(open, i / (M - 1));
  // 帯: v の はんい a(i)〜b(i) を ぬる 形
  const strip = (i0, i1, a, b, skip = 6) => {
    const x = [];
    const y = [];
    for (let i = i0; ; i = Math.min(i1, i + skip)) {
      x.push(P(i, a(i)));
      y.push(P(i, b(i)));
      if (i >= i1) break;
    }
    return [...x, ...y.reverse()];
  };

  // ふちの きゅうばん: りんかくから 半分だけ はみだす ので、はだより 先に 描く
  const cups = [];
  for (let i = from * (M - 1); i < M - 1.5;) {
    const w = wAt(i);
    const r = Math.max(0.3, w * 0.17 * Math.min(1, 0.35 + (i / (M - 1) - from) * 6));
    cups.push([...P(i, 1 - (r * 0.35) / (w / 2)), r]);
    i += (Math.max(0.42, r) * 2.3) / ds;
  }
  dotsAt(ctx, cups.map(([x, y, r]) => [x, y, r + 0.17]), 'rgb(120,98,78)');
  dotsAt(ctx, cups, '#eadfca');
  shape(ctx, A.outline, skin, null);

  // うでに そった こい すじ（せなかの まんなかは 明るい）。はばを かえて かさね、ふちを 見せない
  const dark = fade('40,26,24', 0.19);
  for (let k = 0; k < 2; k++) shape(ctx, strip(0, M - 2, () => 0.15 + k * 0.14, () => 0.84 - k * 0.13), dark, null);
  shape(ctx, strip(0, M - 2, () => -0.45, () => -0.8), fade('40,26,24', 0.14), null);
  // つぶ: うでに そって ならべる（ふちほど 小さい）
  const g = [];
  for (let i = 2; i < M - 3; i += Math.max(0.5, 1.9 / ds)) {
    const n = Math.max(1, Math.round(wAt(i) / 1.9));
    for (let j = 0; j < n; j++) {
      const f = ((j + 0.5 + (rnd() - 0.5) * 0.7) / n) * 2 - 1;
      const v = Math.sin((f * PI) / 2) * 0.9;
      const q = P(i + rnd() * 0.8, v);
      if (v > 0.9 - 2 * oAt(i)) continue;
      if (K && Math.hypot(q[0] - K[0], q[1] - K[1]) < bare + rnd() * 10) continue; // つけねの つぶは あとで からだと いっしょに 打つ
      const band = v > 0.15 && v < 0.85 ? 0.32 : 0;
      g.push([...q, (0.36 + rnd() * 0.3) * (1.1 - Math.abs(v) * 0.4), rnd() + 0.28 - band - Math.abs(v) * 0.15]);
    }
  }
  ocWarts(ctx, g);
  // まるみ: 紙の 下がわの ふちへ 少しずつ くらく、上がわに あわい 光
  const mid = Math.floor(M * 0.4);
  const s = E[mid][1] > D[mid][1] ? 1 : -1;
  const low = fade('30,18,12', 0.18);
  for (let k = 1; k <= 3; k++) shape(ctx, strip(0, M - 1, () => s, () => s * (1 - k * 0.34)), low, null);
  const rim = fade('30,18,12', 0.1);
  shape(ctx, strip(0, M - 1, () => -s, () => -s * 0.8), rim, null);
  const hl = Array.from({ length: 9 }, (_, i) => P((i * (M - 9)) / 8, -s * 0.45));
  shape(ctx, snake(hl, [0.2, A.wAt(0.2) * 0.2, A.wAt(0.5) * 0.2, 0.2], 14).outline, fade('252,240,214', 0.15), null);
  // めくれた うらがわ: うすい はだと 2れつ たがいちがいの きゅうばん
  if (open.some((q) => q[1] > 0)) {
    shape(ctx, strip(0, M - 1, () => 1, (i) => 1 - 2 * oAt(i), 2), OC.pale, null);
    stroke(ctx, Array.from({ length: M }, (_, i) => i).filter((i) => oAt(i) > 0.04).map((i) => P(i, 1 - 2 * oAt(i))), 'rgba(60,40,28,0.55)', 0.45);
    const row = [];
    let k = 0;
    for (let i = 2; i < M - 2;) {
      const o = oAt(i);
      const w = wAt(i);
      const r = Math.min(w * 0.15, w * o * 0.25);
      if (r > 0.18) row.push([...P(i, 1 - 2 * o * (k % 2 ? 0.27 : 0.73)), r]);
      k++;
      i += (Math.max(0.42, r) * 1.2) / ds;
    }
    dotsAt(ctx, row.map(([x, y, r]) => [x + r * 0.12, y + r * 0.16, r + 0.16]), 'rgba(122,96,76,0.85)');
    dotsAt(ctx, row, '#fffaf0');
    dotsAt(ctx, row.filter((q) => q[2] > 0.5).map(([x, y, r]) => [x, y, r * 0.42]), 'rgba(150,118,92,0.6)');
  }
  if (shade) shape(ctx, A.outline, `rgba(34,24,20,${shade})`, null);
  stroke(ctx, [...A.up, A.outline[M + 1], ...A.down.slice().reverse()], fade('46,32,24', 0.95), 0.45);
}

// 金いろの わ: 大きく やわらかい こげちゃの もようの まんなかに、ほそく にぶい 金の わ。わは 本物の ように すこし ふぞろい
function goldRing(ctx, x, y, rx, ry, rot) {
  for (let k = 0; k < 10; k++) oval(ctx, x, y, rx * (2.2 - k * 0.11), ry * (2.05 - k * 0.1), 'rgba(24,16,16,0.165)', null, 0, rot);
  const ring = ell(x, y, rx, ry, 26, rot).map(([a, b], i) => [a + Math.sin(i * 2.6) * 0.1, b + Math.cos(i * 1.9) * 0.1]);
  shape(ctx, ring, null, '#7d5a28', 0.8);
  shape(ctx, ring, null, '#c99c4c', 0.48);
}

// 目: もりあがった はだの こぶの 外がわ よりに、上が だいだい・下が 黒い ひとみの ほそい 目。sd = −1 むこう（左。ほそく 見える）/ 1 手前（右）。
// dim = 1 くらい ところ: ひとみが ひろがり、目も すこし 大きく あく（からの 中。ほそい ままだと おこった 顔に 見えた）。
// 目じりは 外へ すこし さげる（内がわへ さげると おこった 顔に 見えた）
function ocEye(ctx, head, x, y, sd, dim = 0) {
  const ra = sd < 0 ? 3.1 : 4;
  const rb = (sd < 0 ? 2.15 : 2.55) * (1 + dim * 0.28);
  const t0 = sd < 0 ? 0.3 : 0.2;
  const at = (a, b) => [x + sd * (a * Math.cos(t0) - b * Math.sin(t0)), y + a * Math.sin(t0) + b * Math.cos(t0)]; // a = 外むき、b = 下むき
  within(ctx, head, () => {
    // こぶ: 灰いろがかった うすい はだ。ふちは 作らず あたまに とかす。上と 下に しわ
    const m = at(-1.4, -0.6);
    glow(ctx, m[0], m[1], 8, '212,206,192', 0.6);
    for (const [k, a] of [[0, 0.42], [1.5, 0.24]]) {
      stroke(ctx, [at(-4.6 - k * 0.5, 0.6), at(-3, -2.4 - k * 0.7), at(0.2, -3.5 - k * 0.8), at(3.2, -2.4 - k * 0.5), at(4.8 + k * 0.3, 0.6)], `rgba(50,36,30,${a})`, 0.45);
    }
    stroke(ctx, [at(-3.8, 2), at(-0.4, 3.5), at(3.4, 2.7)], 'rgba(50,36,30,0.36)', 0.45);
  });
  const E = [[-1, 0.12], [-0.72, -0.56], [-0.2, -0.98], [0.36, -0.9], [0.8, -0.42], [1, 0.2], [0.66, 0.72], [0.1, 0.94], [-0.52, 0.72]].map(([a, b]) => at(a * ra, b * rb));
  shape(ctx, E, '#dd9230', '#2a1d16', 0.65);
  within(ctx, E, () => {
    ctx.fillStyle = lgrad(ctx, ...at(0, -rb), ...at(0, rb), ['rgba(120,62,18,0.75)', 'rgba(255,196,92,0.3)', 'rgba(222,140,44,0)', 'rgba(60,40,30,0.8)']);
    ctx.fillRect(x - 5, y - 5, 10, 10);
    shape(ctx, [[-0.86, 0.26], [-0.4, -0.08 - dim * 0.4], [0.3, -0.1 - dim * 0.4], [0.88, 0.3], [0.4, 0.66 + dim * 0.1], [-0.4, 0.66 + dim * 0.1]].map(([a, b]) => at(a * ra, b * rb)), '#0d0a0b', null);
  });
  if (sd > 0) disc(ctx, x - 1.1, y - 0.75, 0.34, 'rgba(255,255,255,0.8)');
}

// 目・しろっぽい もよう・金いろの わ（2まいの 絵で 同じ ならび）
function ocFace(ctx, head, dim = 0) {
  const rnd = seeded(29250);
  within(ctx, head, () => {
    goldRing(ctx, -30.4, -17.6, 1.9, 2.7, 0.45);
    goldRing(ctx, 5.8, -17.6, 2.5, 2.9, -0.3);
  });
  ocEye(ctx, head, -23.7, -26.7, -1, dim);
  ocEye(ctx, head, -1.4, -26.6, 1, dim);
  const bar = [[-17.8, -27.8, 1], [-15.4, -29.9], [-12.4, -30.5], [-9.6, -29.6], [-7.4, -27.2, 1], [-9.4, -25.6], [-12.4, -25], [-15.4, -25.8]].map(([x, y, k]) => (k ? [x, y - 0.5, 1] : [x, y - 0.5]));
  shape(ctx, bar, '#f1e8d6', 'rgba(70,50,36,0.35)', 0.4);
  within(ctx, bar, () => dotsAt(ctx, Array.from({ length: 50 }, () => [-18 + rnd() * 11, -31.5 + rnd() * 7, 0.13 + rnd() * 0.14]), 'rgba(120,94,72,0.6)'));
}

// すな: 広く しくと かげの クイズで うでが かくれるので、うすい かげと まばらな つぶだけ
function ocSand(ctx, spots, seed) {
  const rnd = seeded(seed);
  for (const [x, y, rx, ry] of spots) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = rgrad(ctx, 0, 0, rx, ['rgba(150,112,56,0.075)', 'rgba(150,112,56,0.07)', 'rgba(150,112,56,0.045)', 'rgba(150,112,56,0)']);
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
  const g = [[], [], []];
  for (const [x, y, rx, ry] of spots) for (let i = 0; i < rx * 2.1; i++) {
    const a = rnd() * PI * 2;
    const q = Math.sqrt(rnd()) * 0.86;
    g[i % 3].push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, 0.16 + rnd() * 0.26]);
  }
  ['rgba(168,136,92,0.8)', 'rgba(222,200,158,0.95)', 'rgba(196,164,116,0.85)'].forEach((c, i) => dotsAt(ctx, g[i], c));
}
// うでの 下の かげ（砂に ついて いる しるし）
function ocContact(ctx, arms) {
  for (const { A, side = 'down' } of arms) {
    const pts = A.c.map(([x, y], i) => [x + 1, y + A.wAt(i / (A.c.length - 1)) * 0.5]).filter((_, i) => i > 10 && i % 3 === 0);
    for (const w of [4.8, 2.8]) stroke(ctx, pts, 'rgba(92,62,30,0.055)', w);
  }
}

const OC_W = [15.4, 14, 12.2, 10.2, 8.2, 6.3, 4.6, 3, 1.6, 0.3];
const oceanOctopus = {
  group: 'cephalopod', level: 3, similar: ['blueringedoctopus', 'cuttlefish', 'flamboyantCuttlefish'],
  box: [-85, -48, 84, 41],
  draw(ctx) {
    const skin = ocSkin(ctx);
    const K = [-12, -6];
    const fade = ocFade(ctx, K, 18, 34);
    const rnd = seeded(29201);
    const arm = (spine, k = 1, M = 44) => snake(spine, OC_W.map((w) => w * k), M);

    // ---- うで 8ほん: 1本ずつ むき・長さ・まがりを かえる ----
    const back = [
      { A: arm([[-20, -14], [-36, -24], [-52, -29], [-65, -26], [-70, -18]], 0.72), side: 'up', from: 0.3 }, // むこうの 左
      { A: arm([[18, -10], [42, -5], [62, -6], [75, -11], [84, -8]], 0.74), side: 'down', from: 0.4 }, // むこうの 右（どうの うしろ）
    ];
    const front = [
      { A: arm([[-24, -8], [-44, -9], [-60, -5], [-72, -5], [-80, 1], [-81, 9], [-75, 14]], 0.9), side: 'up', from: 0.24 },
      { A: arm([[4, -6], [22, 5], [40, 8], [57, 4], [69, 5], [76, 11], [84, 15]], 0.95), side: 'down', from: 0.22 },
      { A: arm([[-22, -3], [-39, 5], [-54, 11], [-62, 18], [-59, 26], [-50, 27], [-44, 22], [-47, 17]], 0.98), side: 'up', from: 0.2, open: [[0.42, 0], [0.62, 0.7], [1, 0.8]] },
      { A: arm([[-2, 0], [10, 13], [24, 20], [38, 20], [49, 26], [60, 34], [71, 33]], 1), side: 'down', from: 0.22 },
      { A: arm([[-18, 1], [-27, 16], [-40, 28], [-54, 32], [-68, 31], [-80, 36]], 1), side: 'up', from: 0.24 },
      { A: arm([[-9, 2], [-5, 17], [-6, 27], [1, 34], [12, 37], [22, 35], [27, 38]], 0.96), side: 'up', from: 0.24, open: [[0.36, 0], [0.56, 0.5], [0.74, 0.3], [0.9, 0]] },
    ];
    ocSand(ctx, [[-2, 28, 78, 13], [-58, 0, 30, 9], [62, 4, 26, 9]], 29280);
    ocContact(ctx, [...back, ...front]);

    for (const a of back) {
      shape(ctx, a.A.outline, null, OC.edge, 0.75);
      ocArm(ctx, a.A, { ...a, skin, fade, seed: 29210 + Math.round(a.A.c[16][0]), shade: 0.12 });
    }

    // ---- どう（ふくろ）: うしろへ ふくらむ たまごがた。首の ところで すこしだけ くびれる ----
    const mant = once('mantMain', () => trim(blob([{ e: [36, -26.5, 27, 18.6, -0.12] }, { e: [48, -28, 17, 14.4, -0.1] }, { c: [-6, -23, 9, 22, -25, 14.6] }], { k: 10 }), 44));
    shape(ctx, mant, skin, OC.edge, 0.75);
    within(ctx, mant, () => {
      // こい まだら（写真の どうは まんなかが こく、ふちが 明るい）
      for (const [x, y, r, a] of [[36, -34, 17, 0.26], [54, -28, 14, 0.24], [26, -20, 12, 0.2], [60, -36, 9, 0.18], [44, -15, 10, 0.16]]) glow(ctx, x, y, r, '46,30,24', a);
      // つぶ: まるい 面に そって（ふちほど つまる）
      const g = [];
      for (let i = 0; i < 480; i++) {
        const q = Math.sqrt((i + 0.5) / 480);
        const a = i * 2.39996 + rnd() * 0.3;
        const k = Math.sin((q * PI) / 2);
        const x = Math.cos(a) * 33 * k;
        const y = Math.sin(a) * 20 * k;
        g.push([35 + x + y * 0.1, -26.5 + y - x * 0.12, (0.5 + rnd() * 0.36) * (1.08 - 0.5 * k), rnd() + 0.2 - k * 0.2]);
      }
      for (let i = 0; i < 60; i++) g.push([3 + rnd() * 20, -36 + rnd() * 20, 0.42 + rnd() * 0.36, rnd() + 0.1]);
      ocWarts(ctx, g);
      ocSpots(ctx, [[25, -37, 0.8], [37, -40, 1], [51, -39, 0.7], [44, -30, 1.1], [58, -29, 0.8], [32, -28, 0.7], [61, -20, 0.9], [48, -19, 0.7], [37, -15, 0.8], [56, -41, 0.6]]);
      ocRound(ctx, 21, -27.2, 44, 20.8);
      ctx.fillStyle = lgrad(ctx, 34, -46, 42, -6, ['rgba(255,244,218,0.2)', 'rgba(255,244,218,0)', 'rgba(20,12,8,0)', 'rgba(20,12,8,0.36)']);
      ctx.fillRect(-20, -50, 92, 46);
      glow(ctx, 30, -38, 14, '255,246,224', 0.22);
      // うらがわは 色が うすい（写真の どうの 下の ほうは クリームいろ）
      for (const [x, y, r] of [[24, -9, 11], [36, -7, 12], [49, -9, 10]]) glow(ctx, x, y, r, '240,216,186', 0.34);
    });

    // ---- あたま と うでの つけねの まく: 1つの なめらかな 形。うでの つけねも いっしょに とかす ----
    const roots = front.flatMap(({ A }) => chain([0.02, 0.14, 0.27].map((t) => { const i = Math.round(t * 43); return [...A.c[i], A.wAt(t) * 0.47]; }), 8));
    const head = once('headMain', () => trim(blob([{ e: [-12.5, -24, 14, 7.6, 0] }, { e: [-13, -10, 25, 13.4, 0] }, { e: [-11, 3, 25, 11, 0] }, { e: [-23, -27.4, 4.4, 4, -0.2], k: 4 }, { e: [-2.4, -27.4, 5, 4.2, 0.2], k: 4 }, { c: [-2, -21, 8, 9, -22, 7] }, ...roots], { k: 9 }), 96));
    // どうとの さかいの 上の ほうは 線を けす（くびの うしろで どうへ なめらかに つづく）
    shape(ctx, head, null, rgrad(ctx, 10, -32, 17, ['rgba(46,32,24,0)', 'rgba(46,32,24,0)', 'rgba(46,32,24,0.5)', OC.edge]), 0.75);
    for (const a of front) shape(ctx, a.A.outline, null, OC.edge, 0.75);
    shape(ctx, head, skin, null);
    within(ctx, head, () => ocWarts(ctx, Array.from({ length: 240 }, () => [-52 + rnd() * 84, -14 + rnd() * 42, 0.36 + rnd() * 0.32, rnd() * 0.8]).filter(([x, y]) => Math.hypot(x - K[0], (y - K[1]) * 0.85) > 23)));
    front.forEach((a, i) => ocArm(ctx, a.A, { ...a, skin, fade, K, seed: 29230 + i }));
    within(ctx, head, () => {
      const R = (x, y) => Math.hypot(x - K[0], (y - K[1]) * 0.85);
      // うでへ つづく こい すじ と あいだの くぼみ
      for (const { A } of front) for (const w of [4.8, 2.6]) stroke(ctx, [2, 5, 8, 11].map((i) => [A.c[i][0], A.c[i][1] + 1]), 'rgba(40,26,24,0.07)', w);
      for (const [x, y, r, a] of [[-14, 7, 12, 0.18], [-34, -4, 9, 0.16], [8, -3, 11, 0.2], [-1, 12, 9, 0.14], [-14, -14, 12, 0.14]]) glow(ctx, x, y, r, '34,22,18', a);
      const g = [];
      for (let y = -34; y < 32; y += 2.08) for (let x = -50; x < 34; x += 2.08) {
        const q = [x + (rnd() - 0.5) * 1.5, y + (rnd() - 0.5) * 1.5];
        if (R(...q) > 22 + rnd() * 10 && !(q[1] < -16 && q[0] < 12)) continue;
        g.push([...q, 0.44 + rnd() * 0.36, rnd() + 0.14 - (y + 10) * 0.005]);
      }
      ocWarts(ctx, g);
      ocSpots(ctx, [[-28, -6, 0.9], [-17, -8, 0.8], [-6, -4, 1], [-22, 5, 0.8], [1, 5, 0.8], [11, -4, 0.8], [-12, -18, 0.7], [-36, 1, 0.8], [15, 8, 0.8]]);
      // あたまの まるみ: 上は 明るく、どうの 下がわ（右）は くびれの かげ
      glow(ctx, -13, -18, 15, '255,242,216', 0.16);
      glow(ctx, 19, -14, 10, '30,18,12', 0.4);
    });

    ocFace(ctx, head);
  },
};

// 2まいめ: 二枚貝の からに かくれる。ちょうつがいを おくに、口を こちらへ すこし ななめに むけた 貝の なかから、かおの 前だけ のぞかせる。
// - 大きな タコが 小さな からに のって うでを よこへ 出すと、おどして いる ように 見えた。からを 大きく（はばは 目の あいだの 5.5ばい）、
//   タコは なかに: 上の からは 37度だけ あけ、どうは おくの かげの なか、うで 5本の 先は 手前の ふちに そって ねかせ、のこりの 3本は なかに ちぢめる
// - からは 1つの 立体（ちょうつがい・から頂・まるい ふち）として 組み、上下を ちょうつがいで つなぐ。長さ : 高さ : 1まいの ふくらみ = 1 : 0.72 : 0.22 の ハマグリがた。
//   もようは から頂を まんなかに した せいちょうの すじと おび、うすい ちゃいろの すじ。たての ふとい うねは つけない（かごの あみ目に 見えた）
// - うちがわは 上も 下も 同じ しろい 色（下だけ こげちゃに すると つぼに 見えた）。ふちには あつみを つける
const SH = { H: 81, L: 112, D: 25, psi: 1.38, phi: 0.42, hx: 9, hy: -9 };
// からの 点（a = ちょうつがいに そった むき、b = ちょうつがいから はらの ふちへ、d = ふくらみ）を 紙に うつす。open = ひらく 角度
function shAt(open, sgn, [a, b, d]) {
  const o = [-Math.cos(SH.psi), 0, Math.sin(SH.psi)];
  const h = [Math.sin(SH.psi), 0, Math.cos(SH.psi)];
  const c = Math.cos(open);
  const s = Math.sin(open);
  // ふくらみの むき: 下の からは 下、上の からは うしろ
  const X = h[0] * a + o[0] * (c * b + sgn * s * d);
  const Y = s * b - sgn * c * d;
  const Z = h[2] * a + o[2] * (c * b + sgn * s * d);
  return [SH.hx + X, SH.hy - Y * Math.cos(SH.phi) + Z * Math.sin(SH.phi)];
}
// からの ふち（th = 0 → 2PI）: 前が まるく うしろが すこし のびた ハマグリがた
const shRim = (th) => {
  const c = Math.cos(th);
  const s = Math.sin(th);
  const a = (SH.L / 2) * (Math.sign(c) * Math.abs(c) ** 0.94) + (s < 0 ? 0 : 3 * s);
  const top = s < 0 ? 0.46 * Math.abs(s) ** 1.02 : 0.54 * s ** 0.92;
  return [a, SH.H * (0.46 + (s < 0 ? -top : top))];
};
// せいちょうの すじ: から頂 U を まんなかに ふちを ちぢめた 形。k = 1 ふち → 0 から頂
const SH_U = [-5, 2.5];
// まんなかから ふちまでの きょり（むき ごと）。ふちで ふくらみが ちょうど 0 に なる ように 使う
const SH_C = [0, SH.H * 0.46];
const SH_R = (() => {
  const t = new Array(121).fill(0);
  for (let i = 0; i < 1440; i++) {
    const [a, b] = shRim((i / 1440) * PI * 2);
    const j = Math.round(((Math.atan2(b - SH_C[1], a - SH_C[0]) + PI) / (PI * 2)) * 120);
    t[j] = Math.max(t[j], Math.hypot(a - SH_C[0], b - SH_C[1]));
  }
  t[0] = t[120] = Math.max(t[0], t[120]);
  return t;
})();
const shPt = (k, th) => {
  const [ra, rb] = shRim(th);
  const a = SH_U[0] + (ra - SH_U[0]) * k;
  const b = SH_U[1] + (rb - SH_U[1]) * k;
  const g = ((Math.atan2(b - SH_C[1], a - SH_C[0]) + PI) / (PI * 2)) * 120;
  const j = Math.min(119, Math.floor(g));
  const q = Math.min(1, Math.hypot(a - SH_C[0], b - SH_C[1]) / (SH_R[j] + (SH_R[j + 1] - SH_R[j]) * (g - j)));
  return [a, b, k >= 1 ? 0 : SH.D * (1 - q ** 2.4) ** 0.62];
};
const shLoop = (open, sgn, k, n = 60) => Array.from({ length: n }, (_, i) => shAt(open, sgn, shPt(k, (i / n) * PI * 2)));
// せいちょうの すじ（ふちほど こまかい）・こい おび・から頂からの すじ。上と 下は 1つの 貝なので 同じ もよう
const SH_LINES = [0.985, 0.965, 0.94, 0.915, 0.885, 0.85, 0.815, 0.775, 0.73, 0.68, 0.625, 0.565, 0.5, 0.43, 0.35];
const SH_BANDS = [0.95, 0.865, 0.75, 0.6];
const SH_RAYS = [[2.75, 0.1, 0.07], [2.25, 0.13, 0.08], [1.75, 0.07, 0.07], [1.3, 0.12, 0.07], [0.8, 0.08, 0.07], [0.35, 0.1, 0.06]];
// からの 形は いちどだけ 計算して おぼえる（描く たびに 計算すると おそい）
let shCache = null;
function shShape() {
  if (shCache) return shCache;
  const LOW = 0.06; // 下の からの ひらき（ほぼ すなに ねる）
  const TOP = 0.7; // 上の からの ひらき（下の からとの あいだは 37度）
  // からの 外がわの りんかく: ふちと ふくらみの いちばん 外（点の 外まわりを つなぐ）
  const hull = (pts) => {
    const p = pts.slice().sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    const cr = (o, u, v) => (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]);
    const half = (L) => { const r = []; for (const q of L) { while (r.length > 1 && cr(r[r.length - 2], r[r.length - 1], q) <= 0) r.pop(); r.push(q); } r.pop(); return r; };
    return [...half(p), ...half(p.reverse())];
  };
  const bodyOf = (open, sgn) => trim(hull([1, 0.985, 0.96, 0.93, 0.9, 0.85, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2].flatMap((k) => shLoop(open, sgn, k, 48))), 60);
  // からの 面が こちらを むいて いる か（むこうがわの すじまで 描くと あみ目に 見えた）
  const turn = (open, sgn, k, th) => {
    const p = shAt(open, sgn, shPt(k, th));
    const u = shAt(open, sgn, shPt(k - 0.02, th));
    const v = shAt(open, sgn, shPt(k, th + 0.05));
    return (u[0] - p[0]) * (v[1] - p[1]) - (u[1] - p[1]) * (v[0] - p[0]);
  };
  const facing = (open, sgn, k, th) => turn(open, sgn, k, th) * turn(open, sgn, 0.97, PI / 2) > 0;
  // せいちょうの すじ: こちらから 見える ところだけの 線
  const rings = (open, sgn, ks) => ks.flatMap((k) => {
    const out = [];
    let run = [];
    for (let i = -9; i <= 45; i++) {
      const th = (i / 36) * PI * 2;
      if (i < 45 && facing(open, sgn, k, th)) run.push(shAt(open, sgn, shPt(k, th)));
      else {
        if (run.length > 2) out.push(run);
        run = [];
      }
      if (i > 27 && !run.length) break;
    }
    return out;
  });
  // から頂から ふちへ ひろがる うすい ちゃいろの すじ（はばは そろえない）
  const rays = (open, sgn, list) => list.flatMap(([th, w, a]) => [1, 0.75, 0.5].map((q) => {
    const ks = Array.from({ length: 10 }, (_, i) => 1 - i * 0.075).filter((k) => facing(open, sgn, k, th));
    const side = (d) => ks.map((k, i) => shAt(open, sgn, shPt(k, th + d * w * q * (0.75 + 0.25 * Math.sin(i * 1.1 + th * 5)))));
    return ks.length > 2 ? { pts: [...side(-1), ...side(1).reverse()].map((p, i, l) => (i && i < l.length - 1 ? p : [...p, 1])), a } : null;
  })).filter(Boolean);
  // 下の からの 手前の ふち（左はし → 右はし）
  const lowRim = shLoop(LOW, 1, 1);
  const li = lowRim.reduce((q, p, i) => (p[0] < lowRim[q][0] ? i : q), 0);
  const ri = lowRim.reduce((q, p, i) => (p[0] > lowRim[q][0] ? i : q), 0);
  const walk = (i, j, d) => { const r = []; for (let k = i; ; k = (k + d + 60) % 60) { r.push(lowRim[k]); if (k === j) return r; } };
  const [w1, w2] = [walk(li, ri, 1), walk(li, ri, -1)];
  shCache = {
    lowRim, topRim: shLoop(TOP, -1, 1),
    front: w1[Math.floor(w1.length / 2)][1] > w2[Math.floor(w2.length / 2)][1] ? w1 : w2,
    lowBody: bodyOf(LOW, 1), topBody: bodyOf(TOP, -1),
    lowRings: rings(LOW, 1, SH_LINES), topRings: rings(TOP, -1, SH_LINES),
    lowBands: rings(LOW, 1, SH_BANDS), topBands: rings(TOP, -1, SH_BANDS),
    lowRays: rays(LOW, 1, SH_RAYS), topRays: rays(TOP, -1, SH_RAYS),
  };
  return shCache;
}
// 先は 1まいめより まるく のこす（とがらせると つめに 見えた）
const OS_W = [15.4, 14, 12, 9.8, 7.8, 6.1, 4.8, 3.7, 2.8, 1.5];
// タコの ざひょう（1まいめと 同じ 大きさの かお）を からの なかへ うつす: k = ちぢめる わりあい、x・y = おく 場所
const OS = { k: 0.92, x: 5, y: 21.3 };
const oceanOctopusShell = {
  box: [-58, -47, 58, 36],
  draw(ctx) {
    const skin = ocSkin(ctx, -22, -40, 112);
    const K = [-12, -5];
    const fade = ocFade(ctx, K, 14, 28);
    const rnd = seeded(29301);
    const line = '#6b5641';
    const S = shShape();
    // からの 外がわ: はだの 色 → うすい すじ → せいちょうの おびと すじ → まるみの かげ
    const outside = (body, tone, raysOf, bands, ringsOf, dim) => {
      shape(ctx, body, tone, line, 0.7);
      within(ctx, body, () => {
        for (const q of raysOf) shape(ctx, q.pts, `rgba(140,100,66,${q.a})`, null);
        for (const w of [3.2, 2.1, 1]) lines(ctx, bands, 'rgba(128,92,60,0.07)', w);
        lines(ctx, ringsOf, 'rgba(112,82,56,0.3)', 0.38);
        for (const [x, y, r, a] of dim) glow(ctx, x, y, r, '66,44,28', a);
      });
    };
    ocSand(ctx, [[0, 32, 58, 8]], 29302);
    // からの 下の かげ
    ctx.save();
    ctx.translate(2, 31);
    ctx.scale(1, 0.16);
    glow(ctx, 0, 0, 48, '92,62,30', 0.34);
    ctx.restore();

    // ---- 上の から: 外がわ と、下から 見える うちがわ（てんじょう） ----
    outside(S.topBody, lgrad(ctx, -26, -56, 40, -16, ['#fcf6ea', '#efe3cd', '#d9c5a6', '#bda27e']), S.topRays, S.topBands, S.topRings, [[52, -14, 26, 0.3]]);
    shape(ctx, S.topRim, lgrad(ctx, -6, -36, 2, -8, ['#f3ece2', '#d9cec2', '#a4968a', '#7d6e63']), null);
    within(ctx, S.topRim, () => {
      glow(ctx, 6, -10, 34, '52,38,32', 0.5);
      shape(ctx, S.topRim, null, 'rgba(107,86,65,0.55)', 4.4); // ふちの あつみ（うちがわへ だけ）
      shape(ctx, S.topRim, null, '#fbf6ec', 3.6);
    });
    shape(ctx, S.topRim, null, line, 0.6);

    // ---- 下の からの うちがわ: 上と 同じ しろい 色（こげちゃに すると つぼに 見えた）。おくと タコの まわりだけ かげ ----
    shape(ctx, S.lowRim, lgrad(ctx, 0, -10, 0, 20, ['#8f8175', '#b9ada0', '#ddd3c7', '#f2ebe0']), line, 0.7);
    within(ctx, S.lowRim, () => {
      glow(ctx, 2, -6, 40, '52,38,32', 0.5);
      glow(ctx, -5, 14, 34, '66,48,38', 0.4);
      shape(ctx, S.lowRim, null, 'rgba(107,86,65,0.55)', 4.4);
      shape(ctx, S.lowRim, null, '#fbf6ec', 3.6);
    });

    // ---- タコ ----
    ctx.save();
    ctx.translate(OS.x, OS.y);
    ctx.scale(OS.k, OS.k);
    const toO = ([x, y]) => [(x - OS.x) / OS.k, (y - OS.y) / OS.k];
    const front = S.front.map(toO);
    const lowBody = S.lowBody.map(toO);
    const rimY = (x) => table(front, x);
    const R = (x, d) => [x, rimY(x) + d]; // からの ふちの 上の 点（d = ふちから 下へ）
    const arm = (spine, k = 1) => snake(spine, OS_W.map((w) => w * k), 40);
    // ちぢめた うで（からの なか。かげで くらい）
    const back = [
      { A: arm([[22, -20], [35, -22], [46, -20], [53, -14], [51, -7], [46, -1]], 0.5), side: 'down', from: 0.4 },
      { A: arm([[8, -14], [22, -17], [34, -15], [40, -9], [37, -2], [30, 1]], 0.6), side: 'down', from: 0.4 },
      { A: arm([[-30, -14], [-42, -17], [-51, -14], [-54, -8], [-48, -2]], 0.58), side: 'up', from: 0.4 },
    ];
    // ふちに のせた うで: からだから 前へ のび、先は ふちに そって ねる。きゅうばんで ふちを そっと おさえる
    // （ふちから 下へ たらすと かぎづめに 見えた）
    const over = [
      { A: arm([[-22, -9], [-33, -9], R(-42, -2), R(-49, 0.5), R(-55, 0.5), R(-60, 0.5)], 0.66), side: 'up', from: 0.34 },
      { A: arm([[5, -10], [17, -9], R(27, -2.5), R(35, 0), R(41, 0.5), R(46.5, 0)], 0.68), side: 'down', from: 0.34 },
      { A: arm([[-17, -9], [-24, -6], R(-29, 1.5), R(-35, 4), R(-41, 5), R(-46.5, 4)], 0.72), side: 'up', from: 0.44 },
      { A: arm([[-3, -9], [4, -5], R(11, 1.5), R(18, 4), R(25, 5), R(31, 3.6)], 0.74), side: 'down', from: 0.44, open: [[0.55, 0], [0.75, 0.42], [1, 0.6]] },
      { A: arm([[-9, -9], R(-5.5, -0.5), R(-3, 5), R(2, 8.4), R(8, 9.4), R(13.5, 8.2)], 0.68), side: 'down', from: 0.52, bare: 4 }, // うらの きゅうばんは 見せない（かおの 下に ならぶと わらった 口と はに 見えた）
    ];
    for (const a of back) {
      shape(ctx, a.A.outline, null, OC.edge, 0.75);
      ocArm(ctx, a.A, { ...a, skin, fade, seed: 29310 + Math.round(a.A.c[16][0]), shade: 0.3 });
    }
    const mant = once('mantShell', () => trim(blob([{ e: [14, -25, 19, 12.5, -0.1] }, { c: [2, -20, 9, 11, -22, 10.6] }], { k: 8 }), 42));
    shape(ctx, mant, skin, OC.edge, 0.75);
    within(ctx, mant, () => {
      const g = [];
      for (let i = 0; i < 230; i++) {
        const k = Math.sin((Math.sqrt((i + 0.5) / 230) * PI) / 2);
        const a = i * 2.39996 + rnd() * 0.3;
        g.push([13 + Math.cos(a) * 22 * k, -24.5 + Math.sin(a) * 13.5 * k, (0.5 + rnd() * 0.36) * (1.08 - 0.5 * k), rnd() + 0.1 - k * 0.2]);
      }
      ocWarts(ctx, g);
      ocRound(ctx, 7, -25, 28, 14);
      ctx.fillStyle = 'rgba(38,26,22,0.5)'; // おくの かげの なか
      ctx.fillRect(-20, -45, 70, 50);
    });
    const roots = over.flatMap(({ A }) => chain([0.02, 0.14, 0.27].map((t) => { const i = Math.round(t * 39); return [...A.c[i], A.wAt(t) * 0.47]; }), 8));
    const head = once('headShell', () => trim(blob([{ e: [-12.5, -24, 14, 7.6, 0] }, { e: [-13, -14, 21.4, 11, 0] }, { e: [-10, -11, 20, 6, 0] }, { e: [-23, -27.4, 4.4, 4, -0.2], k: 4 }, { e: [-2.4, -27.4, 5, 4.2, 0.2], k: 4 }, { c: [-2, -21, 8, 7, -21, 7] }, ...roots], { k: 8 }), 90));
    ctx.restore();

    // ---- 下の からの 手前の かべ: からだの 下の ほうを かくす。その 上から うでの 先が ふちを こえる ----
    const F = S.front;
    const wall = [[-62, 41], [-62, F[0][1]], ...F, [62, F[F.length - 1][1]], [62, 41]].map((q) => [...q, 1]);
    within(ctx, wall, () => outside(S.lowBody, rgrad(ctx, -18, 12, 80, ['#fcf6ea', '#efe3cd', '#d9c5a6', '#b2946e']), S.lowRays, S.lowBands, S.lowRings, [[34, 36, 30, 0.34], [4, 42, 30, 0.34], [-34, 34, 20, 0.2]]));
    within(ctx, S.lowRim, () => { // 手前の ふちは 中の うでより 手前なので もういちど
      stroke(ctx, F, 'rgba(107,86,65,0.55)', 4.4);
      stroke(ctx, F, '#fbf6ec', 3.6);
    });
    stroke(ctx, F, line, 0.6);

    ctx.save();
    ctx.translate(OS.x, OS.y);
    ctx.scale(OS.k, OS.k);
    within(ctx, lowBody, () => {
      for (const w of [0.5, 2, 3.5]) stroke(ctx, [[-32, -2], [-21, -0.6], [-10, 0.4], [1, 0.4], [12, -1]].map(([x, y]) => [x + 0.8, y]), 'rgba(50,30,18,0.09)', w + 2);
      for (const { A } of over) for (const w of [3.4, 4.7, 6, 7.3]) stroke(ctx, A.c.filter((_, i) => i > 14 && i < 37 && i % 3 === 0).map(([x, y]) => [x + 0.8, y + 1]), 'rgba(50,30,18,0.07)', w);
    });
    for (const a of over) shape(ctx, a.A.outline, null, OC.edge, 0.75);
    shape(ctx, head, null, rgrad(ctx, 10, -32, 17, ['rgba(46,32,24,0)', 'rgba(46,32,24,0)', 'rgba(46,32,24,0.5)', OC.edge]), 0.75);
    shape(ctx, head, skin, null); // うでの あいだの まくも ふちに そっと のる（ふちで まっすぐ 切ると 切り紙に 見えた）
    over.forEach((a, i) => ocArm(ctx, a.A, { ...a, skin, fade: ocFade(ctx, K, 13, 26), K, bare: a.bare ?? 10, seed: 29320 + i }));
    within(ctx, head, () => {
      const g = [];
      for (let y = -34; y < 14; y += 2.08) for (let x = -42; x < 24; x += 2.08) {
        const q = [x + (rnd() - 0.5) * 1.5, y + (rnd() - 0.5) * 1.5];
        if (Math.hypot(q[0] - K[0], (q[1] - K[1]) * 0.9) > 19 + rnd() * 8 && !(q[1] < -14 && q[0] < 12)) continue;
        g.push([...q, 0.44 + rnd() * 0.36, rnd() + 0.14 - (y + 10) * 0.005]);
      }
      ocWarts(ctx, g);
      ocSpots(ctx, [[-27, -6, 0.9], [-16, -8, 0.8], [-5, -4, 1], [-10, -17, 0.7], [10, -3, 0.8], [-21, -3, 0.8]]);
      for (const [x, y, r, a] of [[-10, 4, 11, 0.12], [9, -4, 10, 0.2], [-29, -3, 9, 0.16], [18, -14, 10, 0.36]]) glow(ctx, x, y, r, '34,20,14', a);
      glow(ctx, -12, -18, 14, '255,242,216', 0.16);
    });
    ocFace(ctx, head, 0.65);
    ctx.restore();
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
  oceanOctopus: [[-30.4, -17.6, -1], [-12.4, -30.2, -1], [44, -30], [38, 19]],
  crystalJelly: [[-34, -44], [-36, 14], [30, 36], [11, 0]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
const osAt = (x, y) => [OS.x + x * OS.k, OS.y + y * OS.k]; // タコの ざひょう → 紙
oceanOctopus.alt = { ...oceanOctopusShell, marks: [[0, ...osAt(-30.4, -17.6), -1], [1, ...osAt(-12.4, -30.2), -1], [2, ...osAt(3, -7), 1]] };
crystalJelly.alt = { ...crystalJellyGlow, marks: [[0, -28, -44], [2, 30, 38]] };
