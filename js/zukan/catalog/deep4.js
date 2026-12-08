// catalog/deep4.js — しんかいの ずかん画 その3（v0.24.0）: エビ・カニ・かい・ナマコ・ウミユリ・カイメン・クラゲ・ホヤ 10種。
// なかま（GROUPS）と タブ（ORDERS）は deep.js。registry.js が deep.js〜deep4.js を 1つに まとめる。
// きまり: かわいさより「その種類だと 見分けられる」こと（見分けポイント = i18n/zukan/deep.js の marks の とおりに 描く）。
// 白い カードに 描く（くらい 海の 背景は なし）。白っぽい・すきとおった 生きものは、あおみの はいいろの かげと はっきりした ふちで 形を 出す。
// カニの あし・こうらは うみの ズワイガニ（sea.js）の 組み方、ふしの ある からだの ぬりは fill3d の かさね、すきとおる からだは うすい 色を かさねる。

import {
  PI, sym, ell, shape, stroke, disc, within, both,
  vgrad, lgrad, rgrad, gloss, limb, seeded, fill3d, bbox,
  sprinkle, volume, blob, chain,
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

// いろいろな 向き・大きさの まだら（そろえない）
function blotches(ctx, pts, count, r, color, seed) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  within(ctx, pts, () => {
    for (let i = 0; i < count; i++) {
      const x = x0 + rnd() * (x1 - x0);
      const y = y0 + rnd() * (y1 - y0);
      shape(ctx, ell(x, y, r * (0.5 + rnd()), r * (0.4 + rnd() * 0.7), 10, rnd() * PI), color, null);
    }
  });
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
// 資料の 数字: から 4cm くらい。まるい まきがいで まきは 少なく、口が 大きい。あしの わきを 何百まいもの うろこが かわらの ように おおう（硫化鉄）。
// あしの 肉は あかい。からも うろこも くろい 金属の 色（鉄の 多い 場所の もの）。目は ない
const scalyFoot = {
  group: 'snail', level: 3, similar: ['giantIsopod', 'yetiCrab', 'spiderCrab'],
  box: [-54, -42, 50, 34],
  draw(ctx) {
    const edge = '#0c0c10';
    const steel = ['#8a8e9a', '#34363e', '#0a0a0e'];
    // あかい からだ（あたまと あしの うら）
    const flesh = [[-50, 15], [-47, 8], [-38, 5], [-20, 6], [30, 8], [44, 16], [46, 25], [38, 30.6], [-30, 31], [-44, 27], [-50, 21]];
    shape(ctx, flesh, vgrad(ctx, 4, 32, ['#f0705c', '#d8402e', '#9a2018']), '#5a100c', 0.55);
    // しょっかく（みじかい 2本）
    tube(ctx, [[-45, 9], [-50, 3], [-52, -3]], 1.8, '#e2553e', '#5a100c', 0.3);
    tube(ctx, [[-41, 7], [-44, 0], [-44, -6]], 1.8, '#e2553e', '#5a100c', 0.3);
    // あしの わきの うろこ（下の 列から 上へ かさねる。かわらの ように）
    const r = seeded(2441);
    for (let row = 3; row >= 0; row--) {
      const y = 8.6 + row * 5;
      const off = (row % 2) * 3.2;
      for (let x = -32 - row * 2 + off; x < 40 + row * 1.4; x += 6.4) {
        const jx = x + (r() - 0.5) * 1.2;
        const w = 3.5 + r() * 0.6;
        const h = 7 + r() * 1.4;
        fill3d(ctx, [[jx - w, y - 1], [jx + w, y - 1], [jx + w * 0.86, y + h * 0.6], [jx + (r() - 0.5), y + h, 1], [jx - w * 0.86, y + h * 0.6]], steel, edge, 0.4, [0.3, 0.2]);
        stroke(ctx, [[jx - w * 0.5, y + 0.6], [jx - w * 0.3, y + h * 0.6]], 'rgba(220,226,240,0.35)', 0.6, false);
      }
    }
    // から（まるい。くろい 金属。まきの 線と せいちょうの すじ）
    const shell = [[-22, 6], [-27, -8], [-22, -24], [-8, -36], [10, -39], [28, -32], [40, -17], [41, 0], [32, 9], [10, 10], [-10, 9]];
    fill3d(ctx, shell, ['#9a9eaa', '#3a3c46', '#0c0c12'], edge, 0.65, [0.34, 0.26]);
    within(ctx, shell, () => {
      // まきの さかい（うずまき）
      stroke(ctx, [[-24, -4], [-10, -14], [8, -16], [22, -10], [28, 0], [24, 8]], 'rgba(0,0,0,0.6)', 0.9);
      stroke(ctx, [[8, -16], [12, -24], [22, -26], [30, -20], [30, -12], [22, -10]], 'rgba(0,0,0,0.55)', 0.8);
      stroke(ctx, [[18, -22], [22, -22.6], [24.6, -19.6], [22, -17]], 'rgba(0,0,0,0.5)', 0.7);
      // せいちょうの すじ
      for (let k = 0; k < 9; k++) stroke(ctx, [[-22 + k * 4.4, -2 - k * 0.6], [-16 + k * 4.4, 3], [-12 + k * 4.4, 9]], 'rgba(200,206,220,0.16)', 0.6);
      stroke(ctx, [[-16, -22], [-4, -31], [12, -34], [26, -28]], 'rgba(230,236,250,0.3)', 2.4);
    });
    sprinkle(ctx, shell, 90, 0.5, 'rgba(160,110,70,0.35)', 2442);
    gloss(ctx, shell, -6, -22, 16, 0.4);
  },
};

// ---------- センジュナマコ（よこから・左むき。あるく） ----------
// 資料の 数字: 8cm くらい。コブタの ような まるい だえん。下の わきに 5〜7ついの 大きな 管足（あしの ように つかって あるく）。
// せなかに 3つい ほどの 触角の ような 長い とっき（前に 2つい・うしろに 1つい）。口は 前の 下で、みじかい 触手の わ。
// すきとおった ももいろがかった 白〜うすい ももいろ。中の 腸が うっすら すける
const SEAPIG_BODY = [
  { e: [0, -2, 35, 18.4, 0.03] },
  { e: [-24, 1, 14, 13.6] },
  { e: [22, -1, 15, 14.6] },
];
const seaPig = {
  group: 'seaCucumber', level: 2, similar: ['swimmingSeaCucumber', 'predatoryTunicate', 'crownJelly'],
  box: [-44, -46, 42, 32],
  draw(ctx) {
    const edge = '#a2606e';
    const pink = ['#fdeef0', '#f8ccd4', '#e09aa8'];
    // むこうがわの 管足（うすい 色）
    for (const x of [-18, -6, 6, 18]) limb(ctx, [x + 3, 10], [x + 4, 25], 7, 5, '#eebcc6', edge, 0.4);
    // せなかの 長い とっき（先へ 細く なる）
    for (const [a, b, c] of [[[-17, -17], [-23, -30], [-31, -41]], [[-7, -19], [-9, -33], [-14, -44]], [[19, -16], [26, -27], [35, -35]], [[10, -19], [13, -30], [19, -39]]]) {
      limb(ctx, a, b, 5, 3, pink[1], edge, 0.4);
      limb(ctx, b, c, 3, 1.4, pink[1], edge, 0.4);
    }
    // からだ
    const body = blob(SEAPIG_BODY, { k: 6, step: 0.8 });
    shape(ctx, body, lgrad(ctx, -20, -20, 16, 18, pink), null);
    within(ctx, body, () => {
      // すけて 見える 腸（うすい ちゃいろの 管）
      stroke(ctx, [[-22, 2], [-10, -4], [2, 2], [12, -4], [22, 1], [28, 6]], 'rgba(196,140,120,0.4)', 5);
      stroke(ctx, [[-22, 2], [-10, -4], [2, 2], [12, -4], [22, 1], [28, 6]], 'rgba(170,110,96,0.3)', 1.4);
      // はだの うすい すじ（わ）
      for (let x = -28; x < 34; x += 7) stroke(ctx, [[x, -18], [x + 1.6, 0], [x, 16]], 'rgba(214,150,164,0.25)', 0.6);
      stroke(ctx, [[-26, -9], [-8, -15], [12, -15], [28, -9]], 'rgba(255,255,255,0.6)', 3);
    });
    volume(ctx, body, { dark: 0.12, wide: 4, light: 0.12 });
    shape(ctx, body, null, edge, 0.55);
    // 口の まわりの みじかい 触手（前の 下）
    for (const [x, y] of [[-36, 9], [-33.6, 12.4], [-30, 14.4], [-26.4, 15]]) limb(ctx, [x + 2, y - 3], [x, y + 1.6], 3, 2.2, pink[1], edge, 0.35);
    // てまえの 大きな 管足（あしの ように あるく。5本）
    for (const [x, lean] of [[-22, -2], [-11, 1.6], [0, -1.6], [11, 2], [22, -1]]) {
      limb(ctx, [x, 11], [x + lean, 26.6], 8.4, 6, pink[1], edge, 0.45);
      stroke(ctx, [[x - 1.6, 13], [x + lean - 1.2, 24]], 'rgba(255,255,255,0.5)', 1.4, false);
      shape(ctx, ell(x + lean, 27.6, 3.4, 1.4, 12), '#e6a4b2', edge, 0.35);
    }
    // 小さな 目の ような 点は ない（ナマコには 目が ない）
  },
};

// ---------- ユメナマコ（よこから・左むき。およぐ） ----------
// 資料の 数字: 6〜25cm。たるの 形の からだ。前に 水かきの ような まく（ひらひらさせて およぐ）、うしろに 小さな ひだ。
// 口は 下で、触手の わ。ももいろ〜ワインレッドで すきとおり、ぐるぐるの 腸が すけて 見える。あるく あしは ない
const swimmingSeaCucumber = {
  group: 'seaCucumber', level: 3, similar: ['seaPig', 'crownJelly', 'predatoryTunicate'],
  box: [-54, -36, 52, 32],
  draw(ctx) {
    const edge = '#6a1830';
    const red = ['#f6a8b4', '#cc4a64', '#86203a'];
    // まく（前の 大きな まく。ほねの ような すじが 先へ のびる）
    const veil = [[-12, -14], [-26, -30], [-40, -33], [-50, -24], [-53, -8], [-49, 8], [-40, 20], [-28, 24], [-14, 18]];
    shape(ctx, veil, 'rgba(226,110,134,0.55)', edge, 0.5);
    within(ctx, veil, () => {
      for (const [x, y] of [[-27, -30], [-40, -32], [-49, -23], [-52, -8], [-48, 8], [-39, 19], [-28, 23]]) {
        stroke(ctx, [[-13, 2], [x, y]], 'rgba(134,32,58,0.6)', 1.6, false);
        stroke(ctx, [[-13, 2], [x, y]], 'rgba(255,200,210,0.4)', 0.5, false);
      }
      shape(ctx, veil, null, 'rgba(255,220,226,0.4)', 2.4);
    });
    // うしろの 小さな ひだ
    const frill = [[26, -4], [38, -12], [47, -6], [50, 6], [45, 18], [36, 22], [28, 14]];
    shape(ctx, frill, 'rgba(226,110,134,0.55)', edge, 0.5);
    within(ctx, frill, () => { for (const [x, y] of [[38, -11], [46, -5], [49, 6], [44, 17], [36, 21]]) stroke(ctx, [[27, 5], [x, y]], 'rgba(134,32,58,0.55)', 1.3, false); });
    // たるの 形の からだ
    const body = ell(6, 3, 27, 17.6, 28, -0.12);
    shape(ctx, body, lgrad(ctx, -10, -14, 20, 20, red), null);
    within(ctx, body, () => {
      // すけて 見える ぐるぐるの 腸
      const gut = [[-10, 2], [-2, -6], [8, -8], [16, -2], [14, 7], [4, 10], [-2, 4], [4, -1], [10, 2], [8, 6]];
      stroke(ctx, gut, 'rgba(90,16,36,0.6)', 4);
      stroke(ctx, gut, 'rgba(230,150,120,0.6)', 1.6);
      stroke(ctx, [[-12, -8], [4, -12], [22, -8]], 'rgba(255,230,236,0.5)', 3);
    });
    volume(ctx, body, { dark: 0.14, wide: 4, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // 口の 下の 触手の わ（小さい）
    for (const [x, y] of [[-14, 15], [-10, 18.4], [-5, 20.4], [0, 21]]) limb(ctx, [x + 1, y - 3], [x - 1, y + 2.6], 3, 2, red[0], edge, 0.35);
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
  box: [-28, -68, 28, 70],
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
      for (let i = -6; i < 28; i += 2) {
        for (const s of [-1, 1]) {
          const t0 = i / 26;
          const t1 = (i + 7) / 26;
          const [x0, y0] = axis(Math.max(0, Math.min(1, t0)));
          const [x1, y1] = axis(Math.max(0, Math.min(1, t1)));
          ctx.moveTo(x0 - s * half(Math.max(0, t0)), y0 + (t0 < 0 ? -t0 * 104 : 0));
          ctx.lineTo(x1 + s * half(Math.min(1, t1)), y1 - (t1 > 1 ? (t1 - 1) * 104 : 0));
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

// ---------- オオグチボヤ（ななめ前から。口は 左むき） ----------
// 資料の 数字: からだ 13cm くらい、くきを ふくめて 15〜25cm。岩に ついた みじかい くきの 上に、上と 下の くちびるの ある 大きな 口の ような あな（入水孔）。
// 上に 小さな 出水孔。すきとおった 白っぽい〜うすい あおみの はいいろで、ゼリーの よう。中の つくりが うっすら 見える。口を ながれへ むけて ひらく
const predatoryTunicate = {
  group: 'tunicate', level: 2, similar: ['crownJelly', 'glassSponge', 'seaPig'],
  box: [-48, -46, 46, 64],
  draw(ctx) {
    const edge = '#6c8098';
    const jelly = ['#fbfdfe', '#dde8f0', '#a6b8ca'];
    // 岩
    const rock = [[-30, 62, 1], [-22, 51], [-6, 46], [14, 47], [30, 53], [38, 62, 1]];
    shape(ctx, rock, vgrad(ctx, 46, 63, ['#b4b0a8', '#8e8a82', '#66625c']), 'rgba(50,48,44,0.75)', 0.45);
    within(ctx, rock, () => sprinkle(ctx, rock, 40, 0.5, 'rgba(230,228,216,0.45)', 2471));
    // みじかい くき（岩から のびる）
    const stalk = [[2, 48], [1, 38], [3, 28], [9, 24], [17, 27], [15, 38], [14, 48]];
    shape(ctx, stalk, lgrad(ctx, 0, 30, 18, 46, jelly), edge, 0.55);
    // 出水孔（上の 小さな つつ）
    const siphon = [[12, -33], [13, -42], [18, -44.6], [24, -42], [24, -31]];
    shape(ctx, siphon, lgrad(ctx, 12, -44, 24, -32, jelly), edge, 0.5);
    shape(ctx, ell(18.4, -42.6, 4.4, 1.7, 14), 'rgba(110,130,154,0.6)', edge, 0.35);
    // からだ（ゼリーの ふくろ。うしろが まるく、前が 大きく ひらく）
    const body = [[-42, -22], [-30, -33], [-10, -38], [12, -36], [30, -26], [40, -8], [38, 12], [26, 26], [8, 32], [-14, 30], [-34, 22], [-44, 10], [-36, -4]];
    shape(ctx, body, lgrad(ctx, -30, -34, 30, 28, jelly), null);
    // 口の 中（おく ほど くらい あおみの はいいろ）
    const mouth = [[-40, -19], [-26, -27], [-8, -28], [8, -20], [14, -4], [8, 13], [-8, 22], [-28, 20], [-41, 9], [-30, -5]];
    within(ctx, body, () => {
      shape(ctx, mouth, rgrad(ctx, -4, -4, 34, ['#5e7690', '#8ca2b8', '#c6d4e0']), null);
      // おくに うっすら 見える 中の つくり（うすい だいだい色）
      shape(ctx, ell(22, 4, 9, 13, 16, 0.2), 'rgba(236,180,140,0.5)', null);
      stroke(ctx, [[18, -8], [26, 0], [22, 12]], 'rgba(214,150,110,0.5)', 1.4);
      // 口の おくへ むかう うすい すじ
      for (let k = 0; k < 7; k++) stroke(ctx, [[-36 + k * 3.4, -17 + k * 0.6], [-14 + k * 2.6, -8 + k * 1.2], [2, -3 + (k - 3) * 2.4]], 'rgba(255,255,255,0.22)', 0.7);
    });
    // 上と 下の くちびる（あつい ふち）
    stroke(ctx, [[-40, -19], [-26, -27], [-8, -28], [8, -20], [14, -4]], edge, 5.6);
    stroke(ctx, [[-40, -19], [-26, -27], [-8, -28], [8, -20], [14, -4]], '#f4f8fb', 4.4);
    stroke(ctx, [[14, -4], [8, 13], [-8, 22], [-28, 20], [-41, 9]], edge, 6.4);
    stroke(ctx, [[14, -4], [8, 13], [-8, 22], [-28, 20], [-41, 9]], '#eef4f8', 5.2);
    stroke(ctx, [[-38, -18.6], [-26, -25.6], [-8, -26.6], [6, -19.6]], 'rgba(255,255,255,0.9)', 1.2);
    volume(ctx, body, { dark: 0.1, wide: 5, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    gloss(ctx, body, 8, -28, 14, 0.5);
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
  scalyFoot: [[4, 18], [8, -20], [-46, 14]],
  seaPig: [[0, 22], [-12, -40], [10, -6], [22, 0]],
  swimmingSeaCucumber: [[-42, -10], [16, -8], [6, 2], [8, 20]],
  seaLily: [[4, 30], [-8, 44], [-30, -40], [0, -36]],
  glassSponge: [[2, 10], [4, 62], [-2, 4], [-4, -60]],
  crownJelly: [[-2, -18], [32, 44], [-20, -4], [40, 14]],
  predatoryTunicate: [[-14, -4], [9, 36], [28, -14]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
