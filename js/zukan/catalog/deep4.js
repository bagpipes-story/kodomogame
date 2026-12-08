// catalog/deep4.js — しんかいの ずかん画 その3（v0.24.0）: エビ・カニ・かい・ナマコ・ウミユリ・カイメン・クラゲ・ホヤ 10種。
// なかま（GROUPS）と タブ（ORDERS）は deep.js。registry.js が deep.js〜deep4.js を 1つに まとめる。
// きまり: かわいさより「その種類だと 見分けられる」こと（見分けポイント = i18n/zukan/deep.js の marks の とおりに 描く）。
// 白い カードに 描く（くらい 海の 背景は なし）。白っぽい・すきとおった 生きものは、あおみの はいいろの かげと はっきりした ふちで 形を 出す。
// カニの あし・こうらは うみの ズワイガニ（sea.js）の 組み方、ふしの ある からだの ぬりは fill3d の かさね、すきとおる からだは うすい 色を かさねる。

import {
  PI, sym, ell, shape, stroke, disc, within, both,
  vgrad, lgrad, rgrad, gloss, limb, seeded, fill3d,
  sprinkle, blob, ribbon,
} from '../draw.js';

// ---------- 部品（この ファイルだけ） ----------

// ふちの ある 太い 線: まず ふちの 色で 太く、その 上に 中の 色
function tube(ctx, pts, w, fill, edge, ew = 0.35) {
  stroke(ctx, pts, edge, w + ew * 2);
  stroke(ctx, pts, fill, w);
}

// 上下 対称の 形（上半分 y<=0 → 下へ うつす）
function mirY(half) {
  return half.concat(half.slice(1, -1).reverse().map((p) => (p.length > 2 ? [p[0], -p[1], p[2]] : [p[0], -p[1]])));
}

// カニ・エビの あし（上から）: ふしを つないで、さきは とがった つめ。spot = ふしの 上の 白い まだらの 色
function crabLeg(ctx, pts, w, tone, edge, { spot = null, seed = 1, taper = 0.14 } = {}) {
  const n = pts.length;
  const rnd = seeded(seed);
  for (let i = 0; i < n - 2; i++) {
    const wa = w * (1 - i * taper);
    limb(ctx, pts[i], pts[i + 1], wa, wa * 0.86, tone[1], edge, 0.45);
    stroke(ctx, [[pts[i][0], pts[i][1] - wa * 0.18], [pts[i + 1][0], pts[i + 1][1] - wa * 0.16]], 'rgba(255,240,214,0.3)', wa * 0.2, false);
    if (spot) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dy = pts[i + 1][1] - pts[i][1];
      const l = Math.hypot(dx, dy);
      for (let t = 0.12 + rnd() * 0.1; t < 0.92; t += 0.1 + rnd() * 0.16) {
        const r = wa * (0.2 + rnd() * 0.16);
        shape(ctx, ell(pts[i][0] + dx * t, pts[i][1] + dy * t, r * (1 + rnd() * 0.8), r, 8, Math.atan2(dy, dx)), spot, null);
      }
      if (l < 1) break;
    }
  }
  const a = pts[n - 2];
  const b = pts[n - 1];
  const wd = w * (1 - (n - 2) * taper) * 0.8;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  shape(ctx, [[a[0] - (dy / len) * wd / 2, a[1] + (dx / len) * wd / 2], [b[0], b[1], 1], [a[0] + (dy / len) * wd / 2, a[1] - (dx / len) * wd / 2]], tone[2], edge, 0.4);
  for (let i = 1; i < n - 1; i++) disc(ctx, pts[i][0], pts[i][1], w * (1 - i * taper) * 0.42, tone[1], edge, 0.35);
}

// はさみ（上から）: うで（pts の ふし）→ てのひら → 2本の ゆび。len = ゆびの 長さ、w = てのひらの はば
function pincer(ctx, pts, w, len, tone, edge, { open = 0.22, spot = null, seed = 1 } = {}) {
  const n = pts.length;
  crabLeg(ctx, [...pts.slice(0, n - 1), pts[n - 1]], w, tone, edge, { spot, seed, taper: 0.04 });
  const a = pts[n - 2];
  const b = pts[n - 1];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const P = (u, v) => [b[0] + Math.cos(ang) * u - Math.sin(ang) * v, b[1] + Math.sin(ang) * u + Math.cos(ang) * v];
  // 2本の ゆび（うごく ゆび・うごかない ゆび）
  for (const s of [-1, 1]) {
    const tip = P(len, s * len * open);
    shape(ctx, [P(-w * 0.2, s * w * 0.5), P(len * 0.5, s * (w * 0.42 + len * open * 0.5)), [tip[0], tip[1], 1], P(len * 0.45, s * len * open * 0.25), P(0, s * w * 0.04)], s < 0 ? tone[0] : tone[1], edge, 0.4);
  }
  disc(ctx, b[0], b[1], w * 0.52, tone[1], edge, 0.4);
}

// ---------- ダイオウグソクムシ（上から・あたまが 左） ----------
// 資料の 数字: 20〜40cm。大きな ダンゴムシの 形で、長さは はばの 2〜2.5ばい。せなかは まるく もりあがる。あし 7つい。
// あたまに はなれて つく 三角の 光を はねかえす 目。触角は 2つい（外がわが 長い）。おうぎ形の しっぽ（尾節）の うしろの ふちに みじかい とげの 列。
// うすい ふじ色がかった はいいろ〜クリーム色。上から 見ると 左右対称の 生きもの（そのまま 対称に 描く）
const isoHW = (x) => 25 * Math.sqrt(Math.max(0.06, 1 - ((x + 2) / 66) ** 2));
const giantIsopod = {
  group: 'isopod', level: 1, similar: ['spiderCrab', 'yetiCrab', 'scalyFoot'],
  box: [-70, -37, 70, 37],
  draw(ctx) {
    const edge = '#4a4054';
    const tone = ['#f0ecf4', '#beb2c8', '#74687e'];
    const legC = ['#f4eee8', '#d8ccc6', '#94868c'];
    // 触角（外がわの 長い 1つい と 内がわの みじかい 1つい）
    for (const s of [-1, 1]) {
      tube(ctx, [[-52, s * 6], [-60, s * 13], [-62, s * 22], [-54, s * 31], [-42, s * 35]], 1.5, legC[1], edge, 0.3);
      tube(ctx, [[-55, s * 3], [-62, s * 5], [-67, s * 9]], 1.1, legC[1], edge, 0.3);
    }
    // あし 7つい（からだの わきから 出る とがった あし）
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = -36 + i * 10.4;
        const h = isoHW(x + 5);
        const back = i < 3 ? -1 : 1;
        crabLeg(ctx, [[x + 5, s * (h - 4)], [x + 5 + back * 2, s * (h + 3.4)], [x + 5 + back * 5, s * (h + 7)], [x + 5 + back * 9.6, s * (h + 9.6)]], 3.4, legC, edge, { taper: 0.2 });
      }
    }
    // しっぽ: わきの 板（尾肢）→ おうぎ形の 尾節（うしろの ふちに みじかい とげ）
    for (const s of [-1, 1]) fill3d(ctx, [[45, s * 15], [52, s * 22.6], [60, s * 20.6], [58, s * 14], [50, s * 12]], tone, edge, 0.5);
    for (let k = -5; k <= 5; k++) {
      const a = k * 0.2;
      const bx = 46 + Math.cos(a) * 18.6;
      const by = Math.sin(a) * 15.6;
      shape(ctx, [[bx - 1, by - 1.5], [bx + 3.2 * Math.cos(a), by + 3.2 * Math.sin(a) * 0.8, 1], [bx - 1, by + 1.5]], tone[1], edge, 0.35);
    }
    const telson = mirY([[45, 0], [45, -16.6], [53, -15.6], [60.6, -10.6], [64.6, 0]]);
    fill3d(ctx, telson, tone, edge, 0.55);
    within(ctx, telson, () => {
      stroke(ctx, [[46, 0], [63, 0]], 'rgba(74,64,84,0.4)', 0.8, false);
      stroke(ctx, [[50, -12], [58, -8], [61.6, 0], [58, 8], [50, 12]], 'rgba(255,255,255,0.35)', 1.4);
    });
    // おなかの ほそい ふし 5つ → むねの 板 7まい（うしろから 前へ かさねる）→ あたま
    for (let i = 4; i >= 0; i--) {
      const x0 = 34.6 + i * 2.5;
      const h = isoHW(x0) * 0.93;
      fill3d(ctx, mirY([[x0, 0], [x0, -h], [x0 + 3.6, -h - 0.4, 1], [x0 + 3.2, 0]]), tone, edge, 0.5);
    }
    for (let i = 6; i >= 0; i--) {
      const x0 = -38 + i * 10.4;
      const x1 = x0 + 12.6;
      const plate = mirY([[x0, 0], [x0 + 0.4, -isoHW(x0) * 0.97], [x0 + 6, -isoHW(x0 + 6)], [x1 + 0.6, -isoHW(x1) - 1.6, 1], [x1 - 1.2, -isoHW(x1) * 0.62], [x1, 0]]);
      fill3d(ctx, plate, tone, edge, 0.55, [0.3, 0.26]);
      within(ctx, plate, () => {
        // 板の うしろの ふちの 光と、せなかの まんなかの もりあがり
        stroke(ctx, [[x1 - 2, -isoHW(x1) * 0.6], [x1 - 1, 0], [x1 - 2, isoHW(x1) * 0.6]], 'rgba(255,255,255,0.4)', 1.2);
        stroke(ctx, [[x0 + 1, -4], [x1 - 2, -4]], 'rgba(255,255,255,0.22)', 3, false);
      });
    }
    const head = mirY([[-58, 0], [-56.6, -8], [-50, -15.6], [-40, -19.6], [-36.6, -19], [-37, 0]]);
    fill3d(ctx, head, tone, edge, 0.55);
    // 三角の 目（光を はねかえす。はなれて つく）
    for (const s of [-1, 1]) {
      const eye = [[-53.6, s * 9], [-46, s * 16.6], [-43.6, s * 10.6]];
      shape(ctx, eye, lgrad(ctx, -54, s * 9, -44, s * 16, ['#f4f6f8', '#aab4c2', '#566070']), '#2a2630', 0.5);
      within(ctx, eye, () => sprinkle(ctx, eye, 26, 0.35, 'rgba(40,44,60,0.45)', 2401));
    }
    sprinkle(ctx, mirY([[-56, 0], [-40, -18], [0, -24], [40, -18], [44, 0]]), 220, 0.4, 'rgba(90,78,104,0.28)', 2402);
  },
};

// ---------- タカアシガニ（オス・上から。あしを ひろげる） ----------
// もと: ズワイガニ（sea.js）の 上から 見た 組み方。こうらを 小さな なし形に、あしを とても 長く した。
// 資料の 数字: こうらの はば 〜40cm、あしを ひろげると 3m いじょう。こうらは 前へ 細く なる なし形で いぼと みじかい とげ、目の あいだに 2本の みじかい つの。
// あしは 10本（はさみ 1つい・あるく あし 4つい）。おとなの オスは はさみの あしが あるく あしより 長い。オレンジ色で、あしに 白い まだら。
// あしは 1本ずつ ちがう 角度に まげる（放射状の 星に しない）
const spiderCrab = {
  group: 'crab', level: 1, similar: ['yetiCrab', 'giantIsopod', 'scalyFoot'],
  box: [-78, -64, 80, 60],
  draw(ctx) {
    const edge = '#5a2208';
    const tone = ['#f8b070', '#ea7a2c', '#9a3e0e'];
    const spot = 'rgba(255,246,230,0.92)';
    const legs = [
      [[9, 11], [25, 27], [29, 32], [36, 45], [31, 56]],
      [[12, 5], [41, 10], [48, 13], [62, 31], [60, 48]],
      [[12, 0], [46, -14], [53, -15], [72, 3], [77, 22]],
      [[10, -6], [34, -30], [40, -34], [63, -24], [74, -8]],
      [[-9, 11], [-21, 29], [-24, 34], [-26, 47], [-17, 56]],
      [[-12, 5], [-37, 16], [-43, 20], [-54, 37], [-48, 52]],
      [[-12, 0], [-43, -7], [-50, -7], [-69, 11], [-72, 30]],
      [[-10, -6], [-30, -33], [-35, -38], [-59, -35], [-74, -22]],
    ];
    legs.forEach((p, i) => crabLeg(ctx, p, 4, tone, edge, { spot, seed: 2410 + i, taper: 0.1 }));
    // オスの 長い はさみの あし（前へ）
    pincer(ctx, [[6, -13], [19, -37], [21, -43], [11, -56]], 4.4, 9, tone, edge, { spot, seed: 2420 });
    pincer(ctx, [[-6, -13], [-21, -33], [-24, -39], [-16, -54]], 4.4, 9, tone, edge, { spot, seed: 2421 });
    // 目
    both(ctx, () => {
      stroke(ctx, [[3.6, -15], [5.4, -18.6]], tone[2], 1.4, false);
      disc(ctx, 5.6, -19, 1.3, '#1a0e06');
    });
    // こうら（小さな なし形。いぼと みじかい とげ、2本の みじかい つの）
    const shell = sym([[0, -17], [1.2, -22.6, 1], [3, -17.4], [6.6, -12], [10.6, -3.6], [12.6, 5], [9.6, 12.6], [0, 15.4]]);
    fill3d(ctx, shell, tone, edge, 0.6, [0.3, 0.3]);
    within(ctx, shell, () => {
      both(ctx, () => {
        stroke(ctx, [[2.6, -9], [4.4, -2], [2.6, 5]], 'rgba(90,34,8,0.5)', 0.7);
        stroke(ctx, [[4.4, -2], [9.6, -3.6]], 'rgba(90,34,8,0.4)', 0.6);
      });
      stroke(ctx, [[-4, 5], [0, 6.4], [4, 5]], 'rgba(90,34,8,0.45)', 0.6);
    });
    sprinkle(ctx, shell, 60, 0.7, 'rgba(110,44,10,0.55)', 2422);
    sprinkle(ctx, shell, 50, 0.5, 'rgba(255,236,200,0.6)', 2423);
    both(ctx, () => { for (const [x, y] of [[8.6, -8], [11.6, -1], [12.6, 6], [10.6, 11]]) shape(ctx, [[x - 0.8, y - 0.9], [x + 1.8, y, 1], [x - 0.8, y + 0.9]], tone[1], edge, 0.3); });
    gloss(ctx, shell, -4, -5, 8, 0.26);
  },
};

// ---------- ゴエモンコシオリエビ（上から・あたまが 上） ----------
// 資料の 数字: こうら 5cm くらい。こうらは 平たい だえん。しっぽは おなかの 下に おりたたむ（上からは うしろの はしが 少し 見える）。
// 太い はさみ 1つい と、見える あるく あしは 3つい（4つい目は 小さく かくれる）。小さな 三角の ひたいの とげ。目は 小さい。
// むねと はさみの 内がわに びっしり 毛（毛に つく 菌を たべる）。からだは 白〜クリーム色、毛は 菌で はいいろ〜ちゃいろっぽく 見える
const yetiCrab = {
  group: 'crab', level: 3, similar: ['spiderCrab', 'giantIsopod', 'scalyFoot'],
  box: [-58, -62, 58, 50],
  draw(ctx) {
    const edge = '#6a6052';
    const tone = ['#ffffff', '#ece6d8', '#b4aa98'];
    const hairC = 'rgba(136,120,96,0.85)';
    // 毛の ふさ（形の ふちに そって 外へ はえる。からだ・はさみより 先に 描いて、ねもとが かくれる ように）
    const hairAlong = (line, len, ang, seed, n = 3) => {
      const r = seeded(seed);
      ctx.beginPath();
      for (let i = 0; i < line.length - 1; i++) {
        const [x0, y0] = line[i];
        const [x1, y1] = line[i + 1];
        const steps = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.1));
        for (let k = 0; k < steps; k++) {
          for (let j = 0; j < n; j++) {
            const t = (k + r()) / steps;
            const a = ang + (r() - 0.5) * 0.9;
            const l = len * (0.55 + r() * 0.6);
            const x = x0 + (x1 - x0) * t;
            const y = y0 + (y1 - y0) * t;
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          }
        }
      }
      ctx.strokeStyle = hairC;
      ctx.lineWidth = 0.4;
      ctx.lineCap = 'round';
      ctx.stroke();
    };
    // あるく あし 3つい（左右で 角度を かえる）
    const legs = [
      [[15, 12], [30, 23], [34, 28], [37, 39], [32, 47]],
      [[18, 4], [38, 8], [44, 11], [52, 24], [50, 35]],
      [[17, -4], [37, -9], [43, -8], [54, 3], [56, 14]],
      [[-15, 12], [-28, 25], [-31, 30], [-31, 41], [-24, 47]],
      [[-18, 4], [-36, 11], [-42, 15], [-49, 28], [-45, 38]],
      [[-17, -4], [-38, -6], [-44, -4], [-54, 8], [-55, 19]],
    ];
    legs.forEach((p) => crabLeg(ctx, p, 5.4, tone, edge, { taper: 0.14 }));
    // むねの 毛（こうらの 前の わきから はみ出す）と はさみの 内がわの 毛
    hairAlong([[4, -22], [10, -20], [15, -15], [18, -8]], 5, -0.9, 2431);
    hairAlong([[-4, -22], [-10, -20], [-15, -15], [-18, -8]], 5, PI + 0.9, 2432);
    hairAlong([[16, -17], [21, -27], [21, -39], [17, -50]], 5.4, PI - 0.2, 2433, 4);
    hairAlong([[-16, -17], [-22, -26], [-23, -37], [-20, -48]], 5.4, 0.2, 2434, 4);
    // 太い はさみ（前へ。左右で 少し ちがう）
    pincer(ctx, [[13, -13], [25, -24], [26, -31], [23, -43]], 7.4, 13, tone, edge, { open: 0.2 });
    pincer(ctx, [[-13, -13], [-26, -23], [-28, -30], [-26, -41]], 7.4, 13, tone, edge, { open: 0.24 });
    // おりたたんだ しっぽ（こうらの うしろに 少し 見える）
    const tail = sym([[0, 17], [9, 17.6], [11, 22], [7, 26.4], [0, 27.6]]);
    fill3d(ctx, tail, tone, edge, 0.5);
    within(ctx, tail, () => { for (const y of [20.6, 23.6]) stroke(ctx, [[-10, y], [0, y + 0.8], [10, y]], 'rgba(106,96,82,0.45)', 0.6); });
    // こうら（平たい だえん。小さな 三角の ひたいの とげ）
    const shell = sym([[0, -27, 1], [2.6, -22.6], [8, -20.6], [15, -15.6], [18.6, -5], [18.6, 8], [13.6, 17.6], [0, 20.6]]);
    fill3d(ctx, shell, tone, edge, 0.6, [0.3, 0.3]);
    within(ctx, shell, () => {
      both(ctx, () => {
        stroke(ctx, [[3, -12], [9, -8], [16, -9]], 'rgba(106,96,82,0.45)', 0.7);
        stroke(ctx, [[4, -3], [10, 2], [16.6, 2]], 'rgba(106,96,82,0.35)', 0.6);
        stroke(ctx, [[5, 9], [10, 12], [14.6, 11.6]], 'rgba(106,96,82,0.3)', 0.6);
      });
      shape(ctx, shell, null, 'rgba(120,130,150,0.14)', 5);
    });
    both(ctx, () => disc(ctx, 4.6, -22.4, 1.1, '#3a3028', 'rgba(255,255,255,0.6)', 0.3));
    gloss(ctx, shell, -6, -6, 10, 0.3);
  },
};

// ---------- スケーリーフット（ウロコフネタマガイ。よこから・左むき） ----------
// 資料の 数字: から 4cm くらい。まるい まきがいで、まきの 先は ひくく、口が 大きい。
// あしの わきを 何百まいもの 硫化鉄の うろこが おおう。うろこは まるい 板で、かわらや 魚の うろこの ように ずれて かさなり、
// あしの まるみに そって 列に ならぶ（上の 列ほど 大きく、あしの うらへ 小さく なる）。
// あしの 肉は あかい（見えるのは 前の あたまと、うろこの 下の ほそい ふちだけ）。あたまに みじかい 触手 2本、目は ない。
// からも うろこも くろい 金属の 色（鉄の 多い 場所の もの）。
// まえの 絵は うろこが とがった 三角の ならびで 歯に 見えた → まるい 板を ずらして かさね、から を 少し 小さく した
const SCALY_ROWS = [
  // y = 列の 高さ、h = うろこの 半分の 高さ、x1 = 列の うしろの はし（前の はしは あたまの うしろの ななめの さかい）
  { y: 26.2, h: 2.1, x1: 41 },
  { y: 22.8, h: 2.4, x1: 45 },
  { y: 19.2, h: 2.7, x1: 47 },
  { y: 15.4, h: 3, x1: 47 },
  { y: 11.4, h: 3.3, x1: 45 },
  { y: 7.2, h: 3.6, x1: 41 },
  { y: 3, h: 3.9, x1: 36 },
];
// からの うずまきの ぬいめ（まきの 先から 外へ ひろがる。まきは 少なく、さいごの まきが 大きい）
const SCALY_SPIRAL = (() => {
  const out = [];
  const [ox, oy] = [21, -19];
  for (let d = -330; d <= 206; d += 8) {
    const r = 25 * Math.exp(0.27 * ((d - 206) * PI) / 180);
    out.push([ox + Math.cos((d * PI) / 180) * r, oy + Math.sin((d * PI) / 180) * r]);
  }
  return out;
})();
const scalyFoot = {
  group: 'snail', level: 3, similar: ['giantIsopod', 'yetiCrab', 'spiderCrab'],
  box: [-55, -36, 51, 32],
  draw(ctx) {
    const edge = '#0c0c10';
    const redEdge = '#5a100c';
    // あたまの みじかい 触手 2本（あたまより 先に 描いて、ねもとを かくす）
    shape(ctx, ribbon([[-43, 8], [-47, 0], [-52, -6.4]], [2.8, 2.2, 1.4], { n: 12 }), '#e0553e', redEdge, 0.4);
    shape(ctx, ribbon([[-38, 6], [-40, -2], [-43.6, -8.6]], [2.6, 2, 1.3], { n: 12 }), '#d84a36', redEdge, 0.4);
    // あかい あし（前の あたまと、うらの ふち）
    const foot = [[-53, 15], [-51, 8.6], [-45.6, 4.4], [-36, 2.6], [-20, 1.8], [6, 1.4], [28, 2.8], [41, 7.6], [48, 15], [47, 22], [40, 27.6], [26, 30], [-28, 30.4], [-42, 28.6], [-50, 23.6]];
    shape(ctx, foot, lgrad(ctx, -52, 6, -26, 30, ['#f48068', '#dc4a32', '#a6261a']), redEdge, 0.55);
    gloss(ctx, foot, -47, 10, 9, 0.45);
    // うろこ: うらに ちかい 列から 上の 列へ、列の 中は うしろから 前へ かさねる
    // （前と 上の うろこが、うしろと 下の うろこに のる → 見えるのは どれも うしろ下の まるい ふち。かわら・魚の うろこと 同じ）。
    // 前の はしは あたまの うしろの ななめの さかいで、さいごに 描く 前の うろこは まるごと 見せる（切り口を 出さない）
    const rnd = seeded(2441);
    const tones = [['#141418', '#2c2e36', '#5e626e', '#24262c'], ['#121216', '#26282f', '#50545f', '#202228'], ['#16161b', '#32343c', '#6c707c', '#282a30']];
    within(ctx, foot, () => {
      SCALY_ROWS.forEach((row, j) => {
        const step = row.h * 2.05;
        const front = -31 - (row.y - 3) * 0.26 + row.h * 1.1;
        const xs = [];
        for (let x = front + (j % 2) * step * 0.5; x <= row.x1; x += step) xs.push(x);
        for (const x0 of xs.reverse()) {
          const x = x0 + (rnd() - 0.5) * 0.7;
          const y = row.y + (rnd() - 0.5) * 0.5;
          const h = row.h * (0.92 + rnd() * 0.16);
          const rx = h * 1.34;
          const ry = h * 1.02;
          const a = 0.34 + (rnd() - 0.5) * 0.24;
          const c = Math.cos(a);
          const s = Math.sin(a);
          const tone = tones[Math.floor(rnd() * 3)];
          // うろこの 板: かくれる ねもと（前上）は くらく、見える ふち（うしろ下）へ むけて 金属の 光
          shape(ctx, ell(x, y, rx, ry, 18, a), lgrad(ctx, x - c * rx * 0.7 + s * ry * 0.5, y - s * rx * 0.7 - c * ry * 0.5, x + c * rx * 0.5 - s * ry * 0.7, y + s * rx * 0.5 + c * ry * 0.7, tone), '#040406', 0.4);
          // ふちの すぐ 内がわの ほそい 光（板の ふちの まるみ）
          const P = (u, v) => [x + c * rx * u - s * ry * v, y + s * rx * u + c * ry * v];
          stroke(ctx, [P(-0.3, 0.78), P(0.3, 0.74), P(0.72, 0.42)], 'rgba(222,228,244,0.5)', 0.45);
        }
      });
    });
    // から（まるい まきがい。まきの 先は うしろの 上で ひくい。くろい 金属の つや）
    const shell = [[-15, 7.6], [-19, -2], [-18, -13], [-12, -23.4], [-2, -30], [10, -33.4], [21, -34], [29.6, -31], [35, -24], [37.4, -14], [36, -4], [30, 4], [19, 8.6], [4, 9.6]];
    fill3d(ctx, shell, ['#a8acb8', '#3c3e48', '#0c0c12'], edge, 0.65, [0.3, 0.24]);
    within(ctx, shell, () => {
      // うずまきの ぬいめ（くらい 線）と、すぐ 外がわの まきの ふちの 光
      stroke(ctx, SCALY_SPIRAL.map(([x, y]) => [x + 0.9, y + 0.9]), 'rgba(200,208,226,0.3)', 1);
      stroke(ctx, SCALY_SPIRAL, 'rgba(0,0,0,0.7)', 0.9);
      // せいちょうの すじ（口の ふちと ならぶ 弓なりの すじ。数は 少なく、こさは ふぞろい）
      for (const [x, al] of [[-8, 0.3], [6, 0.2], [18, 0.26]]) {
        stroke(ctx, [[x + 4, -26], [x - 0.6, -12], [x - 2, 0], [x - 1.4, 10]], `rgba(0,0,0,${al})`, 0.55);
        stroke(ctx, [[x + 4.8, -26], [x + 0.2, -12], [x - 1.2, 0], [x - 0.6, 10]], `rgba(200,206,222,${al * 0.5})`, 0.5);
      }
      // 金属の つや（上の まるみに そった 光の 帯）
      stroke(ctx, [[-14, -12], [-8, -22], [3, -28.6], [16, -30.6]], 'rgba(232,238,252,0.38)', 3);
      stroke(ctx, [[33, -20], [33.6, -10], [29.6, -1]], 'rgba(170,180,200,0.22)', 2);
    });
    sprinkle(ctx, shell, 50, 0.45, 'rgba(160,120,84,0.28)', 2442);
    gloss(ctx, shell, -4, -20, 15, 0.38);
  },
};

// ---------- センジュナマコ（よこから・左むき。どろの 上に ねそべって あるく） ----------
// 資料の 数字: 8cm くらい。ふっくらした すきとおる パンの ような からだが どろの 上に ねそべる（はらと どろの すきまは からだの あつみの 5分の1 くらい）。
// 下の わきに 5〜7ついの 大きな 管足（みじかく 太い、少し 先ぼそりの あし。先を どろに つけて 1れつに ならぶ。むこうがわの あしは うすく あいだから のぞく）。
// はらは たいら、うしろが まるく 高く、前の はしは ひくく ずんぐり（はなの よう）。口は 前の 下で、みじかい 触手の わが どろに つく。
// せなかに 長い とっき（前に 2つい・うしろに 1つい。ねもとは 太い）。すきとおった ももいろ（ふちほど うすい）。腸が うっすら すける。
// まえの 絵は からだが 高く うき、長い あしが ぶらさがって ピンクの クラゲに 見えた → からだを どろの すぐ 上に おろし、あしを みじかく 太く した
const SEAPIG_MUD = 19.6; // どろの 面（あしの 先が つく 高さ）
// てまえの 管足: [つけね x, 先 x]。つけねは はらの すぐ 上、先の まるい あしうらが どろの 面に つく
const SEAPIG_NEAR = [[-25, -26.6], [-14, -14.8], [-3, -2.6], [8, 8.8], [18.6, 20], [27.6, 29.6]];
// むこうがわの 管足（てまえの あいだ。少し 高い ところで どろに つく）
const SEAPIG_FAR = [-19.6, -8.6, 2.6, 13.4, 23.4];
const SEAPIG_BODY = [
  { e: [6, -5, 30, 19] }, // まん中（いちばん あつい ところ）
  { e: [15, -7, 19.6, 17], k: 6 }, // うしろの まるく 高い ところ
  { e: [19, 3, 15, 10], k: 6 }, // うしろの 下（はらを うしろまで たいらに。かどは まるく）
  { e: [-10, -4, 18, 15], k: 7 }, // おでこ（前へ ゆるく ひくく なる）
  { e: [-22, 3, 16, 10.6], k: 7 }, // 前の はし（ひくく ずんぐりした はな）
  { p: [[-70, 12.6], [70, 11.4], [70, 40], [-70, 40]], cut: true, k: 4 }, // はらを たいらに けずる
  // てまえの 管足（はらを けずった あとに つなぐ）
  ...SEAPIG_NEAR.map(([x, t]) => ({ c: [x, 8.6, 4.4, t, SEAPIG_MUD - 3, 3], k: 2.4 })),
];
// せなかの とっき: ねもと → 先（ねもとは からだで かくれる）、w = ねもとの 太さ
const SEAPIG_PAPILLAE = [
  { pts: [[-16, -12], [-19.6, -24.6], [-25, -33.6], [-31.6, -38.6]], w: 6.8 },
  { pts: [[-4, -17], [-5.6, -29], [-9.6, -38], [-15.6, -44]], w: 6.6 },
  { pts: [[22, -18], [24.6, -27.6], [29, -33.6], [35, -36.6]], w: 5.8 },
];
const seaPig = {
  group: 'seaCucumber', level: 2, similar: ['swimmingSeaCucumber', 'predatoryTunicate', 'crownJelly'],
  box: [-45, -46, 43, 25],
  draw(ctx) {
    const edge = '#a8647a';
    const far = '#f3d0d8';
    // どろの 海の そこ（からだの すぐ 下に うすく ひろがる）と、はらの 下の かげ
    shape(ctx, ell(-1, 21, 43, 3, 28), 'rgba(176,160,140,0.32)', null);
    shape(ctx, ell(2, 20.2, 36, 1.6, 24), 'rgba(140,118,100,0.22)', null);
    // むこうがわの とっき（うすい 色。からだの うしろ）
    for (const { pts, w } of SEAPIG_PAPILLAE) shape(ctx, ribbon(pts.map(([x, y]) => [x + 4, y + 1.6]), [w * 0.9, w * 0.58, w * 0.32, w * 0.14]), far, edge, 0.4);
    // むこうがわの 管足（てまえの あしの あいだから のぞく。どろに つく 先は 少し 高い）
    for (const x of SEAPIG_FAR) {
      limb(ctx, [x, 8], [x + 0.6, SEAPIG_MUD - 3.8], 8, 5.4, far, edge, 0.4);
      shape(ctx, ell(x + 0.6, SEAPIG_MUD - 0.7, 2.6, 0.7, 12), 'rgba(140,118,100,0.22)', null);
    }
    // てまえの とっき（ねもとは 太く、先へ 細い）
    for (const { pts, w } of SEAPIG_PAPILLAE) {
      shape(ctx, ribbon(pts, [w, w * 0.62, w * 0.34, w * 0.15]), lgrad(ctx, pts[0][0], pts[0][1], pts[3][0], pts[3][1], ['#f4bccb', '#f8d2da', '#fbe2e7']), edge, 0.45);
      stroke(ctx, pts.slice(0, 3).map(([x, y]) => [x - 1.1, y]), 'rgba(255,255,255,0.55)', 1);
    }
    // 口の まわりの みじかい 触手の わ（はなの 下で どろに つく。からだより 先に 描いて ねもとを かくす）
    for (const [x, y, a, l] of [[-36, 8.6, 196, 4], [-36, 11.4, 172, 4.6], [-34.4, 13.4, 146, 4.8], [-31.4, 14.2, 120, 4.6], [-28, 14.4, 100, 4.2]]) {
      const r = (a * PI) / 180;
      const t = [x + Math.cos(r) * l, Math.min(SEAPIG_MUD - 1.4, y + Math.sin(r) * l)];
      limb(ctx, [x, y], t, 3.2, 2.8, '#f2b6c4', edge, 0.4);
      shape(ctx, ell(t[0], t[1], 1.7, 2.4, 12, r), '#f7cad4', edge, 0.35);
    }
    // からだと てまえの 管足（1本の りんかく。あしの つけねに つなぎめを 出さない）
    const body = blob(SEAPIG_BODY, { k: 6, step: 0.8 });
    shape(ctx, body, '#fde2e8', null);
    within(ctx, body, () => {
      // まん中ほど こい ももいろ（ふちは うすく すきとおる）。うしろの 高い ところが いちばん あつい
      for (const [x, y, r] of [[-22, 2, 12], [-4, -5, 16], [14, -7, 17]]) {
        shape(ctx, ell(x, y, r, r, 20), rgrad(ctx, x, y, r, ['rgba(236,146,166,0.6)', 'rgba(240,166,184,0.32)', 'rgba(246,190,204,0)']), null);
      }
      // すけて 見える 腸（口から うしろへ。うすく ぼんやり）
      stroke(ctx, [[-34, 8], [-24, 5.6], [-12, 6.6], [0, 4.4], [12, 5.6], [24, 2.6], [32, -1]], 'rgba(196,112,112,0.1)', 3);
      // てまえの 管足: 少し こい ももいろ、前がわに 光、うしろがわに かげ
      for (const [x, t] of SEAPIG_NEAR) {
        const y1 = SEAPIG_MUD - 3;
        shape(ctx, ell((x + t) / 2, 14.6, 3.4, 4.6, 14), rgrad(ctx, (x + t) / 2, 14.6, 5, ['rgba(236,150,170,0.42)', 'rgba(240,170,188,0)']), null);
        stroke(ctx, [[x - 2.4, 12.6], [(x + t) / 2 - 2.3, 15], [t - 1.8, y1 + 0.6]], 'rgba(255,255,255,0.6)', 1.2);
        stroke(ctx, [[x + 2.8, 12.6], [(x + t) / 2 + 2.6, 15], [t + 2, y1 + 0.4]], 'rgba(200,110,134,0.3)', 1.6);
      }
      // はらの 下がわの うすい かげ（ねそべった おもみ）
      stroke(ctx, [[-30, 12.4], [-10, 12.8], [12, 12.2], [30, 10]], 'rgba(200,110,134,0.1)', 3);
      // せなかの 光
      stroke(ctx, [[-31, -4], [-18, -15.6], [0, -21.6], [18, -22.6], [31, -15]], 'rgba(255,255,255,0.6)', 2.6);
    });
    shape(ctx, body, null, edge, 0.6);
    // あしうらの 下の 小さな かげ（どろに ついて いる）
    for (const [, t] of SEAPIG_NEAR) shape(ctx, ell(t, SEAPIG_MUD + 0.3, 3.4, 0.8, 12), 'rgba(130,108,92,0.3)', null);
  },
};

// ---------- ユメナマコ（よこから・左むき。前を 少し 上げて およぐ） ----------
// 資料の 数字: 6〜25cm。すきとおった ワインレッド〜ももいろの、やわらかい ふくろの ような からだ。
// 前に 大きな 水かきの まく（口の まわりの とっきが くっついて できた ずきん。ほそい すじで ささえ、ふちは うすく すきとおる）。
// うしろの 上に 小さな ひさし（ひだ）。口は 前の 下で、みじかい 触手の わ。どろを 食べるので 腸が こい ちゃいろの くだに 見え、ぐるっと まがって すける。
// まんなかが こく、ふちほど うすい（すきとおる）。あるく あしは ない。
// まえの 絵は まくと ひだが 左右に ならんで つつみ紙の あめ（ちょうネクタイ）に 見えた → まくを 前の 上の 大きな ずきんに、ひだは うしろの 上だけに した
const SSC_ROT = 0.2;
// からだの 中の 位置（s = 前うしろ、n = せなか(-)〜はら(+)）→ 絵の 座標
const sscAt = (s, n) => [8 + s * Math.cos(SSC_ROT) - n * Math.sin(SSC_ROT), 8 + s * Math.sin(SSC_ROT) + n * Math.cos(SSC_ROT)];
const rayPt = (o, a, l) => [o[0] + Math.cos((a * PI) / 180) * l, o[1] + Math.sin((a * PI) / 180) * l];
// すじを 放射状に ならべた まく: すじの 先が 少し 出て、あいだの ふちは なめらかに 中へ たるむ（水かき）
function webFan(o, rays, sag, start, end) {
  const pts = [start];
  for (let i = 0; i < rays.length - 1; i++) {
    const [a0, l0] = rays[i];
    const [a1, l1] = rays[i + 1];
    for (let k = 0; k < 4; k++) {
      const f = k / 4;
      pts.push(rayPt(o, a0 + (a1 - a0) * f, (l0 + (l1 - l0) * f) * (1 - sag * Math.sin(PI * f) ** 2)));
    }
  }
  const [aL, lL] = rays[rays.length - 1];
  pts.push(rayPt(o, aL, lL), end);
  return pts;
}
// [角度（度）, 長さ]。まくは 上から 前の 下まで、いちばん 長いのは 前の 上
const SSC_VEIL_O = [-6, 0];
const SSC_VEIL = [[-72, 22], [-92, 29], [-112, 34], [-132, 37], [-152, 36], [-171, 33], [-190, 28], [-208, 22]];
const SSC_BRIM_O = [30, 6];
const SSC_BRIM = [[-100, 8.6], [-75, 11], [-50, 11], [-25, 9.4], [0, 7]];
const SSC_PARTS = [
  { e: [8, 8, 27, 15, SSC_ROT] },
  { p: webFan(SSC_VEIL_O, SSC_VEIL, 0.1, [4, -2], [-14, 10]), k: 5 },
  { p: webFan(SSC_BRIM_O, SSC_BRIM, 0.12, [24, 8], [32, 12]), k: 3 },
];
const swimmingSeaCucumber = {
  group: 'seaCucumber', level: 3, similar: ['seaPig', 'crownJelly', 'predatoryTunicate'],
  box: [-40, -33, 40, 26],
  draw(ctx) {
    const edge = '#701c36';
    // 口の まわりの みじかい 触手（からだの 前の 下に 小さな ふさ。からだより 先に 描いて ねもとを かくす）
    for (const [s, n, a, l] of [[-23.6, 7.6, 190, 2.8], [-22.4, 9.6, 176, 3], [-20.6, 11.4, 162, 3], [-18.4, 12.8, 150, 2.6]]) {
      const b = sscAt(s, n);
      const t = rayPt(b, a, l);
      limb(ctx, b, t, 2.2, 1.6, '#f0a8b6', edge, 0.3);
    }
    // からだ・まく・ひだを 1つの りんかくに（つなぎめを 出さない）
    const out = blob(SSC_PARTS, { k: 5, step: 0.8 });
    shape(ctx, out, rgrad(ctx, 6, 6, 50, ['#ea8ea2', '#f4b8c4', '#fbe0e6']), null);
    within(ctx, out, () => {
      // まくと ひだを ささえる ほそい すじ（からだの ふちから 先へ）
      for (const [a, l] of SSC_VEIL) stroke(ctx, [rayPt(SSC_VEIL_O, a, 12), rayPt(SSC_VEIL_O, a + 1.5, l * 0.6), rayPt(SSC_VEIL_O, a, l - 0.6)], 'rgba(160,44,76,0.38)', 0.9);
      for (const [a, l] of SSC_BRIM) stroke(ctx, [rayPt(SSC_BRIM_O, a, 4), rayPt(SSC_BRIM_O, a, l - 0.6)], 'rgba(160,44,76,0.38)', 0.8);
      // からだの まん中は こい ワインレッド（ぼんやりした まるを ななめに 3つ かさねる）
      for (const [s, r, al] of [[-12, 13, 0.6], [3, 15, 0.7], [17, 12, 0.6]]) {
        const [x, y] = sscAt(s, 1);
        shape(ctx, ell(x, y, r, r, 20), rgrad(ctx, x, y, r, [`rgba(136,22,52,${al})`, `rgba(160,40,70,${al * 0.6})`, 'rgba(190,70,98,0)']), null);
      }
      // すけて 見える 腸（どろが つまった ちゃいろの くだ。口から うしろへ いき、上で 前へ もどって、また うしろへ。ところどころ 太さが かわる）
      const gut = [[-21, 7], [-14, 9.4], [-6, 9], [2, 10.4], [9, 8.4], [14.6, 5.6], [16, 1.6], [12, -2.6], [5, -3.6], [-2, -5], [-8, -3.6], [-11.6, -0.6], [-9.6, 3], [-3, 3.4], [4, 2], [11, 3.4], [18, 2.6], [24, 4.6]].map(([s, n]) => sscAt(s, n));
      stroke(ctx, gut, 'rgba(110,32,26,0.62)', 2.6);
      stroke(ctx, gut.slice(2, 9), 'rgba(96,26,20,0.4)', 3.4);
      stroke(ctx, gut, 'rgba(196,104,74,0.45)', 0.9);
      // くだの 中の どろの つぶ
      const gr = seeded(2445);
      for (let i = 1; i < gut.length - 1; i++) disc(ctx, gut[i][0] + (gr() - 0.5) * 1.4, gut[i][1] + (gr() - 0.5) * 1.4, 0.45 + gr() * 0.3, 'rgba(70,20,16,0.5)');
      // ふちの すきとおり
      shape(ctx, out, null, 'rgba(255,238,242,0.55)', 3);
      // せなかの 光
      stroke(ctx, [sscAt(-10, -11.4), sscAt(4, -13.2), sscAt(18, -10.6)], 'rgba(255,236,240,0.5)', 2.4);
    });
    shape(ctx, out, null, edge, 0.6);
  },
};

// ---------- トリノアシ（ウミユリの なかま。よこから・立つ） ----------
// 資料の 数字: くき 40cm くらい、うでは その 半分。くきは ふしが あり、ところどころに かぎの ような 巻枝（まきえだ）が 5本ずつ わに なって つく。
// かんむりは 口の まわりに 羽の ような うでが たくさん（40〜60本）。おわんの ように ひらき、ながれへ むけて かたむける。クリーム色〜うすい きいろ。動物
const seaLily = {
  group: 'seaLily', level: 2, similar: ['glassSponge', 'predatoryTunicate', 'crownJelly'],
  box: [-46, -68, 42, 68],
  draw(ctx) {
    const edge = '#7a6630';
    const tone = ['#fdf6dc', '#ead89c', '#b09a56'];
    // 岩（くきの ねもと）
    const rock = [[-22, 66, 1], [-16, 58], [-4, 55], [10, 56], [20, 60], [24, 66, 1]];
    shape(ctx, rock, vgrad(ctx, 55, 67, ['#b4b0a8', '#8e8a82', '#66625c']), 'rgba(50,48,44,0.75)', 0.45);
    // くきの しん（下から 上へ ゆるく まがる）
    const stem = (t) => [4 - 7 * t + 5 * Math.sin(t * PI), 58 - 66 * t];
    // 巻枝（かぎの ような まきえだ。ふしごとの わ）
    for (let k = 0; k < 6; k++) {
      const [x, y] = stem(0.06 + k * 0.16);
      for (const s of [-1, 1]) {
        tube(ctx, [[x, y], [x + s * 6, y + 1], [x + s * 9.6, y + 5], [x + s * 7.6, y + 8.4]], 1.5, tone[1], edge, 0.3);
        tube(ctx, [[x, y + 1], [x + s * 3.4, y + 4.4], [x + s * 3, y + 8]], 1.3, tone[2], edge, 0.3);
      }
    }
    // くき（ふしの ある つつ）
    const N = 30;
    for (let i = 0; i < N; i++) {
      const a = stem(i / N);
      const b = stem((i + 1) / N);
      limb(ctx, a, b, 4.2, 4.2, i % 2 ? tone[1] : tone[0], edge, 0.35);
    }
    // かんむり: 羽の ような うで（おわんの ように ひらき、左へ かたむく）。うしろの うでから 描く
    const [cx, cy] = stem(1);
    const arms = 15;
    const rnd = seeded(2451);
    const order = [];
    for (let i = 0; i < arms; i++) order.push(i);
    order.sort((p, q) => Math.abs(q - 7) - Math.abs(p - 7));
    for (const i of order.reverse()) {
      const k = i / (arms - 1);
      const a = -PI * (0.97 - 0.86 * k) - 0.16;
      const L = 50 + (rnd() - 0.5) * 8 - Math.abs(k - 0.5) * 10;
      const curl = (k - 0.45) * 16;
      const pt = (t) => {
        const bend = Math.sin(t * PI * 0.9) * curl * -1;
        return [cx + Math.cos(a) * L * t - Math.sin(a) * bend * t, cy + Math.sin(a) * L * t + Math.cos(a) * bend * t];
      };
      // 羽枝（うでの 両がわに ならぶ 細い えだ）
      ctx.beginPath();
      for (let j = 1; j <= 15; j++) {
        const t = j / 16;
        const [x, y] = pt(t);
        const [x2, y2] = pt(t + 0.02);
        const d = Math.atan2(y2 - y, x2 - x);
        const l = 6.4 * (1 - t * 0.55);
        for (const s of [-1, 1]) {
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(d + s * 0.95) * l, y + Math.sin(d + s * 0.95) * l);
        }
      }
      ctx.strokeStyle = 'rgba(150,128,64,0.9)';
      ctx.lineWidth = 0.7;
      ctx.lineCap = 'round';
      ctx.stroke();
      const spine = [];
      for (let j = 0; j <= 8; j++) spine.push(pt(j / 8));
      tube(ctx, spine, 1.9, i % 2 ? tone[1] : tone[0], edge, 0.3);
    }
    // がく（うでの つけねの 小さな おわん）
    fill3d(ctx, [[cx - 6, cy - 3], [cx + 6, cy - 3.6], [cx + 4.4, cy + 4], [cx, cy + 6], [cx - 4, cy + 4]], tone, edge, 0.5);
  },
};

// ---------- カイロウドウケツ（よこから・立つ） ----------
// 資料の 数字: 10〜30cm。少し まがった つつで、上が 広い。白い ガラスの あみめ（四角い あみめに ななめの うね）。上に あなの あいた ふた。
// ねもとに ガラスの せんいの ふさ（どろに ささる）。中に ふつう 2ひきの 小さな エビ（ドウケツエビ）が すむ。白〜すきとおった ガラスの 色
const glassSponge = {
  group: 'sponge', level: 3, similar: ['seaLily', 'predatoryTunicate', 'crownJelly'],
  box: [-23, -67, 27, 70],
  draw(ctx) {
    const edge = '#6c7e92';
    // つつの しん（下から 上へ 少し まがる）と はば
    const axis = (t) => [2 - 6 * t + 7 * Math.sin(t * PI), 50 - 104 * t];
    const half = (t) => 8.4 + 9 * t;
    const L = [];
    const R = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const [x, y] = axis(t);
      L.push([x - half(t), y]);
      R.push([x + half(t), y]);
    }
    const tubeShape = [...L, ...R.reverse()];
    // ねもとの ガラスの ふさ（細い せんいが ひろがる）
    const r = seeded(2461);
    ctx.beginPath();
    for (let i = 0; i < 46; i++) {
      const x0 = -5 + r() * 14;
      const sp = (x0 - 2) * 2.6 + (r() - 0.5) * 6;
      ctx.moveTo(x0, 49);
      ctx.bezierCurveTo(x0 + sp * 0.2, 56, x0 + sp * 0.7, 62, x0 + sp, 66 + r() * 3);
    }
    ctx.strokeStyle = 'rgba(108,126,146,0.75)';
    ctx.lineWidth = 0.45;
    ctx.stroke();
    // つつ（あおみの はいいろの かげで 形を 出す）
    shape(ctx, tubeShape, lgrad(ctx, -20, 0, 20, 0, ['#c2d0de', '#f4f8fb', '#ffffff', '#dfe8f0', '#aebccc']), null);
    within(ctx, tubeShape, () => {
      // 中に すむ 2ひきの 小さな エビ（あみめの むこうに すけて 見える）
      for (const [sx, sy, fl] of [[-2, 4, 1], [4, -14, -1]]) {
        const P = (u, v) => [sx + fl * u, sy + v];
        shape(ctx, [P(-7, -1), P(-3, -3.4), P(3, -3), P(7, 0), P(8.6, 4), P(5, 3), P(2, 1.6), P(-3, 1.6), P(-6.6, 1)], 'rgba(238,150,130,0.8)', 'rgba(150,70,60,0.7)', 0.4);
        stroke(ctx, [P(-6.6, -1), P(-12, -5), P(-15, -3)], 'rgba(150,70,60,0.7)', 0.4);
        stroke(ctx, [P(-6.6, 0), P(-12, 2), P(-15, 6)], 'rgba(150,70,60,0.7)', 0.4);
        for (const u of [-3, -0.6, 1.8]) stroke(ctx, [P(u, 1.6), P(u - 1, 5)], 'rgba(150,70,60,0.6)', 0.4, false);
        disc(ctx, P(-5, -1)[0], P(-5, -1)[1], 0.6, '#3a2020');
      }
      // ガラスの あみめ: たての すじ・わ・ななめの うね
      ctx.beginPath();
      for (let k = -3; k <= 3; k++) {
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const [x, y] = axis(t);
          const px = x + half(t) * (k / 3.5);
          if (i === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
      }
      for (let i = 1; i < 26; i++) {
        const t = i / 26;
        const [x, y] = axis(t);
        ctx.moveTo(x - half(t), y + 1.2);
        ctx.bezierCurveTo(x - half(t) * 0.4, y + 3, x + half(t) * 0.4, y + 3, x + half(t), y + 1.2);
      }
      ctx.strokeStyle = 'rgba(96,116,140,0.7)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.beginPath();
      // ななめの うねは つつの 中（t が 0〜1）の ぶんだけ 引く（はみ出した ぶんは 見えないが、絵の 大きさの けいさんに 入って しまう ため）
      for (let i = -6; i < 28; i += 2) {
        const t0 = i / 26;
        const t1 = (i + 7) / 26;
        const u0 = Math.max(0, -t0 / (t1 - t0));
        const u1 = Math.min(1, (1 - t0) / (t1 - t0));
        if (u1 <= u0) continue;
        for (const s of [-1, 1]) {
          const at = (u) => {
            const t = t0 + (t1 - t0) * u;
            const [x, y] = axis(t);
            return [x + s * half(t) * (2 * u - 1), y];
          };
          const [ax, ay] = at(u0);
          const [bx, by] = at(u1);
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,140,164,0.35)';
      ctx.lineWidth = 0.35;
      ctx.stroke();
    });
    shape(ctx, tubeShape, null, edge, 0.6);
    // うえの あなの あいた ふた（まるく もりあがる あみ）
    const [tx, ty] = axis(1);
    const cap = [[tx - 17.6, ty], [tx - 14, ty - 7], [tx - 5, ty - 11.6], [tx + 6, ty - 11], [tx + 14.6, ty - 6], [tx + 17.6, ty], [tx + 9, ty + 3], [tx - 9, ty + 3]];
    shape(ctx, cap, lgrad(ctx, tx - 16, ty - 10, tx + 14, ty + 2, ['#ffffff', '#e4ecf3', '#b6c4d4']), edge, 0.6);
    within(ctx, cap, () => {
      const rr = seeded(2462);
      for (let i = 0; i < 26; i++) disc(ctx, tx - 14 + rr() * 28, ty - 9.6 + rr() * 10, 0.9 + rr() * 0.6, 'rgba(96,116,140,0.6)');
    });
    stroke(ctx, [[tx - 17.6, ty], [tx - 8, ty + 3], [tx + 8, ty + 3], [tx + 17.6, ty]], edge, 0.6);
  },
};

// ---------- ムラサキカムリクラゲ（ななめ上から） ----------
// 資料の 数字: かさ 15cm くらい。平たい 円ばんに ふかい わの みぞ（かんむりの よう）。ふちに まるい ひだ（縁弁）の わ。
// 触手は ふつう 22本で かたく 外へ のび、1本だけ ずっと 長く 太い。こい あか〜あかむらさきで まんなかが いちばん こく、ふちは うすく すきとおる
const crownJelly = {
  group: 'jelly', level: 3, similar: ['predatoryTunicate', 'swimmingSeaCucumber', 'seaPig'],
  box: [-56, -36, 56, 64],
  draw(ctx) {
    const edge = '#4a0c2e';
    const cx = -2;
    const cy = -6;
    const RX = 40;
    const RY = 17;
    const tent = (a, len, w, col) => {
      const x = cx + Math.cos(a) * RX * 0.86;
      const y = cy + Math.sin(a) * RY * 0.86;
      const ex = cx + Math.cos(a) * (RX + len);
      const ey = cy + Math.sin(a) * (RY + len * 0.62) + len * 0.34;
      limb(ctx, [x, y], [ex, ey], w, w * 0.4, col, edge, 0.35);
    };
    // むこうがわの 触手（かさの うしろから 出る）
    for (let i = 0; i < 9; i++) tent(PI + 0.24 + i * 0.33, 13, 2.2, '#8a2a56');
    // 1本だけ とても 長く 太い 触手（下へ ゆるく まがって のびる）
    tube(ctx, [[cx + 22, cy + 10], [cx + 34, cy + 26], [cx + 36, cy + 44], [cx + 26, cy + 58], [cx + 12, cy + 66]], 3.4, '#9c3260', edge, 0.4);
    // ふちの まるい ひだ（縁弁）: うすく すきとおる
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * PI * 2 + 0.1;
      const lx = cx + Math.cos(a) * (RX + 1.6);
      const ly = cy + Math.sin(a) * (RY + 1.6) + 2.4;
      shape(ctx, ell(lx, ly, 6.6, 4 + Math.max(0, Math.sin(a)) * 2.4, 14), 'rgba(214,130,170,0.85)', edge, 0.4);
    }
    // てまえの 触手（外へ かたく のびる）
    for (let i = 0; i < 11; i++) tent(0.12 + i * 0.29, 15, 2.4, '#a03a68');
    // かさの 外がわの わ
    const outer = ell(cx, cy, RX, RY, 36);
    shape(ctx, outer, rgrad(ctx, cx - 8, cy - 6, RX, ['#d86a98', '#a22e62', '#5e1238']), edge, 0.55);
    within(ctx, outer, () => {
      // ほうしゃ状の すじ
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * PI * 2;
        stroke(ctx, [[cx + Math.cos(a) * 25, cy - 3 + Math.sin(a) * 10.6], [cx + Math.cos(a) * RX, cy + Math.sin(a) * RY]], 'rgba(60,8,36,0.4)', 0.6, false);
      }
      shape(ctx, outer, null, 'rgba(255,200,224,0.3)', 3);
    });
    // かんむりの みぞ（ふかい わ）
    const groove = ell(cx, cy - 3, 26.6, 11.4, 30);
    shape(ctx, groove, '#3c0826', null);
    // まんなかの もりあがり（かんむり）
    const dome = [[cx - 23, cy - 6], [cx - 20, cy - 16], [cx - 10, cy - 24], [cx + 3, cy - 26], [cx + 15, cy - 21], [cx + 22, cy - 12], [cx + 23, cy - 5], [cx + 14, cy + 2.6], [cx, cy + 5], [cx - 14, cy + 2.6]];
    shape(ctx, dome, rgrad(ctx, cx - 6, cy - 16, 28, ['#b8447a', '#7c1c4c', '#3c0a28']), edge, 0.55);
    within(ctx, dome, () => {
      stroke(ctx, [[cx - 15, cy - 16], [cx - 4, cy - 22], [cx + 8, cy - 21]], 'rgba(255,200,224,0.4)', 3);
      for (let i = 0; i < 8; i++) {
        const a = PI * (0.1 + i * 0.115);
        stroke(ctx, [[cx + Math.cos(a) * 6, cy - 12 + Math.sin(a) * 3], [cx + Math.cos(a) * 23, cy - 4 + Math.sin(a) * 9]], 'rgba(40,6,24,0.3)', 0.6, false);
      }
    });
  },
};

// ---------- オオグチボヤ（よこから。口は 左むき） ----------
// 資料の 数字: からだ 13cm くらい、くきを ふくめて 15〜25cm。岩から のびる ほそく しなやかな くきの 上に、ふうせんの ような すきとおった ふくろ。
// 前の 大きな 入水孔が 上と 下の はばの ひろい まるい くちびるに なり、二まいがいの ように 少し ひらく（中は うすい ももいろがかった 白で、つくりが うっすら 見える）。
// 上に 小さな やわらかい 出水孔（みじかい でっぱり）。白っぽい〜うすい あおみの はいいろで ゼリーの よう。目は ない。口を ながれへ むけて ひらいて まつ。
// まえの 絵は つつの 口と えんとつで 機械（ドライヤー）に 見えた → ふくろと くちびるを まるく やわらかく、出水孔は 小さな でっぱりに した。こわく しない（にっこり わらった 口）
const PT_SAC = [
  { e: [12, -6, 26, 24, -0.1] }, // うしろの ふくろ
  { e: [-13, -16, 27, 13.6, -0.14], k: 8 }, // うわくちびる（まるく はばの ひろい ふた）
  { e: [-13, 5, 26, 13, 0.14], k: 8 }, // したくちびる
  { e: [28, -14, 10, 11], k: 6 }, // ふうせんの 少し いびつな ふくらみ
  { c: [16, -24, 6.4, 20, -34, 3.6], k: 4 }, // 出水孔（みじかい やわらかい でっぱり）
  { c: [13, 14, 6, 13, 22, 3.4], k: 5 }, // くきの つけね
  { p: [[-60, -15], [-60, 7], [-32, -4.6]], cut: true, k: 1.5 }, // 2まいの くちびるの あいだ（かげ絵でも 口が わかる ように 少し ひらく）
];
// くちびるの うちがわの ふち（前 → 口の おく）。おくの かどが 上がって、にっこり わらった 口に 見える
const PT_LIP_UP = [[-42, -9.8], [-32, -9.4], [-20, -8.8], [-9, -9.6], [-1, -11.8]];
const PT_LIP_LO = [[-1, -11.8], [-7, -5.4], [-17, -0.2], [-29, 2.4], [-38, 2.2], [-42.4, 0.2]];
const predatoryTunicate = {
  group: 'tunicate', level: 2, similar: ['crownJelly', 'glassSponge', 'seaPig'],
  box: [-48, -40, 41, 63],
  draw(ctx) {
    const edge = '#6c8098';
    // 岩
    const rock = [[-24, 62, 1], [-18, 53], [-4, 49], [12, 50], [24, 55], [30, 62, 1]];
    shape(ctx, rock, vgrad(ctx, 49, 63, ['#b4b0a8', '#8e8a82', '#66625c']), 'rgba(50,48,44,0.75)', 0.45);
    within(ctx, rock, () => sprinkle(ctx, rock, 40, 0.5, 'rgba(230,228,216,0.45)', 2471));
    // ほそく しなやかな くき（岩に すいつく ねもとは 少し ひろがる）
    const stalk = ribbon([[5, 51.6], [9, 44], [14, 34], [13.6, 24], [13, 16]], [9, 5, 4.4, 4.6, 5.4]);
    shape(ctx, stalk, lgrad(ctx, 4, 30, 18, 34, ['#f4f8fb', '#d8e4ee', '#a8bccc']), edge, 0.55);
    // ふくろ（ふうせんの ような 1つの りんかく。2まいの くちびる・出水孔・くきの つけねも いっしょ）
    const sac = blob(PT_SAC, { k: 6, step: 0.7 });
    shape(ctx, sac, lgrad(ctx, -34, -36, 40, 26, ['#ffffff', '#eef4f8', '#d4e0ea', '#aabcce']), null);
    within(ctx, sac, () => {
      // 中に うっすら 見える つくり（だいだい色の 腸の かたまり。ぼんやり）
      shape(ctx, ell(20, 5, 9, 10.6, 18, 0.3), rgrad(ctx, 20, 5, 11, ['rgba(232,160,112,0.32)', 'rgba(236,176,130,0.16)', 'rgba(240,190,150,0)']), null);
      // くちびるの あいだ（口の 中: おくほど こい ももいろがかった 白、うすい ひだ）
      const lens = [...PT_LIP_UP, ...PT_LIP_LO.slice(1)];
      shape(ctx, lens, rgrad(ctx, -2, -10, 42, ['#e8a4ac', '#f4c8cc', '#fbe2e0', '#fff2f0']), null);
      within(ctx, lens, () => {
        for (let k = 0; k < 6; k++) stroke(ctx, [[-2, -10.6], [-20 - k * 3, -10 + k * 2.6], [-46, -10 + k * 2.6]], 'rgba(214,140,150,0.3)', 0.7);
        // おくの のど（いちばん くらい）
        shape(ctx, ell(-4, -9, 6, 3, 12, -0.5), rgrad(ctx, -3, -9.6, 6, ['rgba(196,112,124,0.5)', 'rgba(210,140,150,0)']), null);
      });
      // くちびるの まるい ふち（まいた ような あつみ: 外がわの うすい かげ → 白い ふち）
      for (const [d, w, a] of [[3.6, 6, 0.06], [3.2, 4, 0.07]]) {
        stroke(ctx, PT_LIP_UP.map(([x, y]) => [x, y - d]), `rgba(120,145,175,${a})`, w);
        stroke(ctx, PT_LIP_LO.map(([x, y]) => [x, y + d]), `rgba(120,145,175,${a})`, w);
      }
      stroke(ctx, PT_LIP_UP.map(([x, y]) => [x, y - 1.2]), 'rgba(255,255,255,0.95)', 3.4);
      stroke(ctx, PT_LIP_LO.map(([x, y]) => [x, y + 1.3]), 'rgba(255,255,255,0.95)', 3.6);
      // すきとおった ゼリーの ふち（あおみの はいいろの かげを ふちへ かさねる）
      for (const w of [14, 11, 8, 5.4, 3]) shape(ctx, sac, null, 'rgba(96,124,156,0.04)', w);
      stroke(ctx, PT_LIP_UP, edge, 0.55);
      stroke(ctx, PT_LIP_LO, edge, 0.55);
    });
    // 出水孔の 小さな あな
    shape(ctx, ell(20.4, -36.8, 2.4, 1.1, 12, -0.3), 'rgba(110,132,158,0.6)', edge, 0.35);
    gloss(ctx, sac, 2, -28, 18, 0.65);
    shape(ctx, sac, null, edge, 0.6);
  },
};

export const SPECIES = {
  giantIsopod,
  spiderCrab,
  yetiCrab,
  scalyFoot,
  seaPig,
  swimmingSeaCucumber,
  seaLily,
  glassSponge,
  crownJelly,
  predatoryTunicate,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  giantIsopod: [[0, -8], [-48, -12], [10, 30], [60, 8]],
  spiderCrab: [[62, 30], [0, 0], [-56, -34], [12, -58]],
  yetiCrab: [[18, -34], [0, 0], [0, 23], [50, 30]],
  scalyFoot: [[12, 20], [8, -16], [-46, 14]],
  seaPig: [[-2.6, 15], [-7, -32], [0, -4], [27, -10]],
  swimmingSeaCucumber: [[-24, -20], [20, 1], [13.6, 5.5], [15, 22]],
  seaLily: [[4, 30], [-8, 44], [-30, -40], [0, -36]],
  glassSponge: [[11, 26], [4, 62], [-2, 4], [-4, -60]],
  crownJelly: [[-2, -18], [32, 44], [-20, -4], [40, 14]],
  predatoryTunicate: [[-26, -4], [13.6, 36], [20, -14]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
