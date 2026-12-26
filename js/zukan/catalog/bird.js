// catalog/bird.js — とりの ずかん画（v0.22.0。別冊05 §3）。48種＝バランスゲームと 同じ ID（ずかんの 記録を 消さない ため）。
// むずかしい・おとなの なまえあてと その ずかんで 使う。かんたん・ふつうは いままでの つみきの 絵。
// この ファイルは なかま（GROUPS）・タブ（ORDERS）と、とりを 描く 共通の 部品。絵は bird2.js〜bird6.js（はじめの 48種）と bird7.js〜bird10.js（v0.22.2 で 足した 32種）と bird11.js・bird12.js（v0.35.0 で 足した 干潟の 鳥 など 20種）と bird13.js・bird14.js（v0.36.0 で 足した 干潟と その まわりの 鳥 20種）と bird15.js・bird16.js（v0.37.0 で 足した 日本で 見られる 鳥 20種）と bird17.js〜bird20.js（v0.48.0 で 足した 世界の 人気の 鳥 20種）と bird21.js〜bird24.js（v0.52.0 で 足した 20種）。
// きまり（むし・うみ・どうぶつと 同じ）:
// - かわいさより「その種類だと 見分けられる」こと。見分けポイントを 先に 決めて その とおりに 描く
// - 真横から（左むき）。えだに とまる・地面や 浅い 水に 立つ・水に うかぶ など、その とりの ふだんの すがた
// - からだは ひとつづきの りんかく（blob）。つばさは はねの ならび（おおい羽・かざきり羽）を 1まいずつ かさねる
// - オスと メスで ちがう 種類は オス。きせつで 羽の 色が かわる 種類は、文字の ファイルに どの きせつかを 書く
// - 口は とじる。目は 実物の 色と 大きさ（白目や 大きな 光の 玉は 描かない）

import {
  PI, ell, shape, stroke, disc, within, vgrad, seeded,
} from '../draw.js';

// GROUPS = タブの 中の 見出し（科）、ORDERS = タブ（目 くらいの 大きな なかま）。分類の「目」は 種類ごとに 文字の ファイルで 持つ
export const GROUPS = [
  'sparrow', 'crow', 'whiteEye', 'tit', 'longTailedTit', 'starling', 'wagtail', 'flycatcher', 'swallow', 'warbler', 'reedWarbler', 'bulbul', 'shrike', 'paradise',
  'lark', 'thrush', 'bunting', 'finch', 'monarch',
  'kingfisher', 'roller', 'woodpecker',
  'duck', 'grebe',
  'gull', 'plover', 'oystercatcher', 'stilt', 'snipe', 'auk',
  'penguin', 'albatross',
  'heron', 'ibis', 'stork', 'shoebill', 'pelican', 'cormorant',
  'crane', 'rail', 'flamingo',
  'pheasant',
  'osprey', 'hawk', 'falcon', 'secretarybird', 'owl',
  'pigeon', 'cuckoo', 'parrot', 'toucan',
  'kiwi', 'cassowary', 'emu',
  // v0.48.0
  'waxbill', 'hummingbird', 'trogon', 'hornbill', 'hoopoe', 'booby', 'frigatebird', 'condor', 'barnOwl', 'cockatoo', 'kakapo',
  // v0.52.0
  'nuthatch', 'weaver', 'lyrebird', 'frogmouth', 'hoatzin', 'guineafowl',
];
// v0.22.2: 80種に ふやし、タブを 2つ 足した（ペンギン・アホウドリ／ハト・インコ・オオハシ）
export const ORDERS = [
  { key: 'songbird', groups: ['sparrow', 'crow', 'whiteEye', 'tit', 'longTailedTit', 'starling', 'wagtail', 'flycatcher', 'swallow', 'warbler', 'reedWarbler', 'bulbul', 'shrike', 'paradise', 'lyrebird', 'lark', 'thrush', 'bunting', 'finch', 'waxbill', 'weaver', 'monarch', 'nuthatch'] },
  { key: 'kingfisher', groups: ['kingfisher', 'roller', 'woodpecker', 'hummingbird', 'frogmouth', 'trogon', 'hornbill', 'hoopoe'] },
  { key: 'waterfowl', groups: ['duck', 'grebe'] },
  { key: 'shore', groups: ['gull', 'plover', 'oystercatcher', 'stilt', 'snipe', 'auk'] },
  { key: 'seabird', groups: ['penguin', 'albatross', 'booby', 'frigatebird'] },
  { key: 'heron', groups: ['heron', 'ibis', 'stork', 'shoebill', 'pelican', 'cormorant'] },
  { key: 'crane', groups: ['crane', 'rail', 'flamingo'] },
  { key: 'pheasant', groups: ['pheasant', 'guineafowl'] },
  { key: 'raptor', groups: ['osprey', 'hawk', 'condor', 'falcon', 'secretarybird', 'owl', 'barnOwl'] },
  { key: 'parrot', groups: ['pigeon', 'cuckoo', 'hoatzin', 'parrot', 'cockatoo', 'kakapo', 'toucan'] },
  { key: 'ratite', groups: ['kiwi', 'cassowary', 'emu'] },
];

export const SPECIES = {};

// ====================== とりを 描く 部品 ======================
// どの 部品も 回転（ctx.rotate）を 使わず、点を 計算して 描く（テストの にせキャンバスが 回転を 知らない ため）

// a → b を じくに した ものさし。at(u, v): u = じくに そった きょり、v = じくの 右手がわ（じくが 右むきなら 下）への きょり
export function frame(a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  return { L, ang: Math.atan2(dy, dx), at: (u, v) => [a[0] + ux * u - uy * v, a[1] + uy * u + ux * v] };
}

// はね 1まいの 形（a = ねもと、b = 先）。w = いちばん 広い はば、tip = 先の まるさ（0 とがる 〜 1 まるい）、bend = まがり（＋で 右手がわへ ふくらむ）
export function blade(a, b, w, { tip = 0.5, base = 0.6, bend = 0 } = {}) {
  const f = frame(a, b);
  const prof = [[0, base * 0.5], [0.22, 0.5], [0.6, 0.5], [0.84, 0.5 * (0.5 + 0.5 * tip)], [0.955, 0.5 * tip * 0.8 + 0.04]];
  const up = prof.map(([t, h]) => f.at(t * f.L, -h * w + bend * Math.sin(PI * t)));
  const dn = prof.map(([t, h]) => f.at(t * f.L, h * w + bend * Math.sin(PI * t))).reverse();
  return { pts: [...up, f.at(f.L, 0), ...dn], up, dn, f };
}

// はね 1まいを ぬる。fringe = ふちの あかるい 色（はねの ふちどり）、shaft = じくの 線の 色、tipCol = 先だけ 色を かえる（つばさの 帯）
export function feather(ctx, a, b, w, fill, edge, { tip = 0.5, base = 0.6, bend = 0, fringe = null, fringeW = 0.5, shaft = null, tipCol = null, tipLen = 0.22, ew = 0.3, bands = null } = {}) {
  const B = blade(a, b, w, { tip, base, bend });
  shape(ctx, B.pts, fill, null);
  if (tipCol || fringe || bands) {
    within(ctx, B.pts, () => {
      // bands = [[はじまり, おわり, 色], …]（ねもと 0 〜 先 1）。はねを よこぎる 帯（タカ・キジの しっぽ）
      if (bands) for (const [t0, t1, col] of bands) shape(ctx, [B.f.at(B.f.L * t0, -w), B.f.at(B.f.L * t1, -w), B.f.at(B.f.L * t1, w), B.f.at(B.f.L * t0, w)], col, null);
      if (fringe) stroke(ctx, B.pts, fringe, fringeW * 2);
      if (tipCol) {
        const f = B.f;
        shape(ctx, [f.at(f.L * (1 - tipLen), -w), f.at(f.L * 1.05, -w), f.at(f.L * 1.05, w), f.at(f.L * (1 - tipLen), w)], tipCol, null);
      }
    });
  }
  if (shaft) stroke(ctx, [B.f.at(B.f.L * 0.06, 0), B.f.at(B.f.L * 0.5, bend * 0.9), B.f.at(B.f.L * 0.94, 0)], shaft, 0.28);
  if (edge) shape(ctx, B.pts, null, edge, ew);
  return B;
}

// うろこの ように かさなる 小さな はね（おおい羽・むね・せなか）。形 pts の 中に、先が dir（ラジアン。(x, y) => 角度 でも よい）を むく 弧を ならべる。
// step = はね 1まいの 大きさ。1つの パスに まとめて 1回で 線を ひく（数が 多くても 重く ならない）
export function scales(ctx, pts, step, dir, color, seed, { w = 0.35, fill = null, jitter = 0.3 } = {}) {
  const r = seeded(seed);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  within(ctx, pts, () => {
    ctx.beginPath();
    let row = 0;
    for (let y = y0 - step; y < y1 + step; y += step * 0.78) {
      const off = (row++ % 2) * step * 0.5;
      for (let x = x0 - step + off; x < x1 + step; x += step) {
        const cx = x + (r() - 0.5) * step * jitter;
        const cy = y + (r() - 0.5) * step * jitter;
        const a = typeof dir === 'function' ? dir(cx, cy) : dir;
        const c = Math.cos(a);
        const s = Math.sin(a);
        // 先（dir の むき）が まるい U字。ねもとは ひらく
        const h = step * 0.46;
        const l = step * 0.5;
        const P = (u, v) => [cx + c * u - s * v, cy + s * u + c * v];
        const p0 = P(-l * 0.5, -h);
        const p1 = P(l * 0.9, -h * 0.9);
        const p2 = P(l * 0.9, h * 0.9);
        const p3 = P(-l * 0.5, h);
        ctx.moveTo(p0[0], p0[1]);
        ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
      }
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  });
}

// かわらの ように かさなる 羽（カモの うろこもよう・キジの むね・フクロウの せなか など、1まいずつ 色の ある 羽）。
// 形 pts の 中に、先が dir（ラジアン。(x, y) => 角度 でも よい）を むく 羽を ならべ、うしろの ものから 描いて 前の 羽が 上に かさなる ように する。
// fill = 羽の 色（(x, y, i) => 色 でも よい）、fringe = 先の ふちどりの 色、core = まんなかの こい すじ（じくの もよう）の 色、long = たて長さ（1 で まるい）
export function tiles(ctx, pts, step, dir, fill, fringe, seed, { w = 0.45, long = 1, core = null, jitter = 0.25, edge = null } = {}) {
  const r = seeded(seed);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const list = [];
  let row = 0;
  for (let y = y0 - step; y < y1 + step; y += step * 0.6) {
    const off = (row++ % 2) * step * 0.42;
    for (let x = x0 - step + off; x < x1 + step; x += step * 0.84) {
      const cx = x + (r() - 0.5) * step * jitter;
      const cy = y + (r() - 0.5) * step * jitter;
      const a = typeof dir === 'function' ? dir(cx, cy) : dir;
      list.push([cx, cy, a, cx * Math.cos(a) + cy * Math.sin(a)]);
    }
  }
  list.sort((p, q) => q[3] - p[3]);
  const h = step * 0.5;
  const l = step * 0.62 * long;
  // まんなかが 形の 中に ある 羽だけを まるごと 描く（形で 切りとると ふちが まっすぐに なり、はりつけた 板に 見える）。
  // からだの 外へ はみ出させたく ない ときは、よぶ がわで within(ctx, body, …) に 入れる
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  let i = 0;
  for (const [cx, cy, a] of list) {
    if (!inside(cx, cy)) continue;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const P = (u, v) => [cx + c * u - sn * v, cy + sn * u + c * v];
    const tipArc = [P(0, -h), P(l * 0.72, -h * 0.72), P(l, 0), P(l * 0.72, h * 0.72), P(0, h)];
    shape(ctx, [P(-l * 0.7, -h * 0.7), ...tipArc, P(-l * 0.7, h * 0.7)], typeof fill === 'function' ? fill(cx, cy, i) : fill, edge, 0.25);
    if (core) shape(ctx, [P(-l * 0.5, -h * 0.3), P(l * 0.3, -h * 0.42), P(l * 0.74, 0), P(l * 0.3, h * 0.42), P(-l * 0.5, h * 0.3)], core, null);
    if (fringe) stroke(ctx, tipArc, fringe, w);
    i++;
  }
}

// 色の ぬり分け（むねの 色・ほおの もよう など）。body の 中だけに ぬり、soft > 0 なら さかいを 羽の ように ぼかす
export function patch(ctx, body, pts, color, soft = 0) {
  within(ctx, body, () => {
    shape(ctx, pts, color, null);
    if (soft > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      shape(ctx, pts, null, color, soft * 2);
      shape(ctx, pts, null, color, soft);
      ctx.restore();
    }
  });
}

// よこじま（タカの むね など）。形 pts の 中に、y0 → y1 へ gap おきに なみうつ 細い 線を ひく。slope = 線の かたむき（x が 1 ふえる ごとの y）
export function bars(ctx, pts, y0, y1, gap, color, w, seed, { slope = 0, wave = 0.6, seg = 7, x0 = -80, x1 = 80 } = {}) {
  const r = seeded(seed);
  within(ctx, pts, () => {
    ctx.beginPath();
    for (let y = y0; y < y1; y += gap) {
      let x = x0 + r() * seg;
      // 1本の 線を みじかい 弧（羽 1まいぶん）に 分ける。弧の あいだに すこし すきま
      while (x < x1) {
        const l = seg * (0.8 + r() * 0.4);
        const ya = y + slope * x + (r() - 0.5) * wave;
        const yb = y + slope * (x + l) + (r() - 0.5) * wave;
        ctx.moveTo(x, ya);
        ctx.bezierCurveTo(x + l * 0.3, ya + wave, x + l * 0.7, yb + wave, x + l, yb);
        x += l + seg * 0.12;
      }
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  });
}

// ふちの ある 太い 線（あし・ゆび）。まず ふちの 色で 太く、その 上に 中の 色で 細く ひく
export function tube(ctx, pts, w, fill, edge, ew = 0.35) {
  if (edge) stroke(ctx, pts, edge, w + ew * 2);
  stroke(ctx, pts, fill, w);
}

// たたんだ つばさ（真横）。s = つばさの かど（前。むねの よこ）、t = かざきり羽の 先（うしろ下）。d = つばさの はば。
// ならび（上から 見える じゅん）: 小おおい羽（うろこ）→ 中おおい羽の 列 → 大おおい羽の 列 → 三列かざきり（3まい・上がわ）
// → 次列かざきり（下がわに ならぶ 線）→ 初列かざきり（先へ つき出る とがった はね）。うしろの ものから 先に 描く。
// 色は なかまごとに: c.prim / c.sec / c.tert / c.great / c.median / c.lesser（＋ それぞれ の Fringe・Tip）。edge = はねの ふちの 線
// 返り値 = つばさ ぜんたいの 形（かげ・もようを 中に 描く とき用）と ものさし
export function foldedWing(ctx, s, t, d, c, {
  nPrim = 5, nSec = 5, nTert = 3, nGreat = 7, nMedian = 6,
  primProj = 0.3, // 初列かざきりが 三列かざきりより 先へ 出る 長さ（つばさの 長さ との 比）
  seed = 1, lesser = true, scaleStep = null,
} = {}) {
  const f = frame(s, t);
  const L = f.L;
  const A = (u, v) => f.at(u * L, v * d);
  const edge = c.edge ?? 'rgba(40,30,24,0.6)';
  const outline = [A(-0.03, -0.3), A(0.04, -0.94), A(0.3, -1.0), A(0.6, -0.74), A(0.82 - primProj * 0.6, -0.4), A(1 - primProj * 0.5, -0.2), A(1, -0.02), A(0.8, 0.05), A(0.5, 0.1), A(0.22, 0.12), A(0.03, 0.06)];
  // 初列かざきり: いちばん 長い ものが 下（つばさの 先）。短い ものほど 上に かさなる
  for (let i = 0; i < nPrim; i++) {
    const k = i / Math.max(1, nPrim - 1);
    const tipU = 1 - primProj * 0.85 * k;
    feather(ctx, A(0.36, -0.06 - 0.1 * k), A(tipU, -0.04 - 0.2 * k), d * 0.2, c.prim, edge, { tip: 0.3, fringe: c.primFringe, fringeW: 0.35, base: 0.9 });
  }
  // 次列かざきり: 下がわに ならぶ（先は 三列かざきりの 下から のぞく）
  for (let i = 0; i < nSec; i++) {
    const k = i / Math.max(1, nSec - 1);
    feather(ctx, A(0.2, 0.04 - 0.14 * k), A(0.86 - primProj - 0.06 * k, -0.0 - 0.24 * k), d * 0.2, c.sec ?? c.prim, edge, { tip: 0.55, fringe: c.secFringe, fringeW: 0.4, base: 0.9 });
  }
  // 三列かざきり: 上がわの 大きな はね（下の ものから）
  for (let i = nTert - 1; i >= 0; i--) {
    const k = i / Math.max(1, nTert - 1);
    feather(ctx, A(0.2, -0.62 + 0.2 * k), A(0.9 - primProj - 0.12 * (1 - k), -0.56 + 0.26 * k), d * 0.32, c.tert ?? c.sec ?? c.prim, edge, { tip: 0.75, fringe: c.tertFringe, fringeW: 0.55, base: 0.9 });
  }
  // 大おおい羽の 列（下の ものから。先に 色を つけると つばさの 帯に なる）
  for (let i = nGreat - 1; i >= 0; i--) {
    const k = i / Math.max(1, nGreat - 1);
    const v = -0.88 + 0.98 * k;
    feather(ctx, A(0.2 - 0.05 * k, v * 0.95), A(0.46 - 0.08 * k, v + 0.1), d * 0.22, c.great ?? c.sec ?? c.prim, edge, { tip: 0.85, fringe: c.greatFringe, tipCol: c.greatTip, tipLen: c.greatTipLen ?? 0.3, base: 0.9 });
  }
  // 中おおい羽の 列
  for (let i = nMedian - 1; i >= 0; i--) {
    const k = i / Math.max(1, nMedian - 1);
    const v = -0.86 + 0.88 * k;
    feather(ctx, A(0.1 - 0.03 * k, v * 0.92), A(0.26 - 0.05 * k, v + 0.08), d * 0.2, c.median ?? c.great ?? c.prim, edge, { tip: 0.9, fringe: c.medianFringe, tipCol: c.medianTip, tipLen: c.medianTipLen ?? 0.36, base: 0.9 });
  }
  // 小おおい羽: かどの うろこ。ふちの 線は ひかず、前と 上は せなか・むねの 色に なじませる
  const lesserPts = [A(-0.03, -0.5), A(0.03, -0.9), A(0.12, -0.96), A(0.17, -0.5), A(0.12, -0.02), A(0.02, 0.05), A(-0.04, -0.2)];
  if (lesser) {
    const col = c.lesser ?? c.median ?? c.great ?? c.prim;
    shape(ctx, lesserPts, col, null);
    ctx.save();
    ctx.globalAlpha = 0.4;
    shape(ctx, lesserPts, null, col, d * 0.09);
    ctx.restore();
    scales(ctx, lesserPts, scaleStep ?? d * 0.17, f.ang + 0.2, c.lesserLine ?? edge, seed, { w: 0.28 });
  }
  return { f, A, outline, lesserPts };
}

// しっぽの はね。base = つけね、ang = のびる むき（ラジアン）、len = 長さ、w = 1まいの はば、n = 見える まい数、fan = ひらき（ラジアン）。
// 下の（むこうの）ものから 描く。notch > 0 で まんなかの はねを みじかく（えんび・M字）、round > 0 で 外の はねを みじかく（まるい 尾）
export function tailFan(ctx, base, ang, len, w, n, fill, edge, { fan = 0.12, tip = 0.6, fringe = null, shaft = null, lens = null, colors = null, tipCol = null, tipLen = 0.2, bands = null } = {}) {
  for (let i = n - 1; i >= 0; i--) {
    const k = n === 1 ? 0 : i / (n - 1);
    const a = ang + fan * (k - 0.5) * 2;
    const l = len * (lens ? lens[i] : 1);
    const b = [base[0] + Math.cos(a) * l, base[1] + Math.sin(a) * l];
    feather(ctx, base, b, w, colors ? colors[i] : fill, edge, { tip, fringe, shaft, tipCol, tipLen, bands, base: 0.7 });
  }
}

// くちばし。upper / lower = 上・下の くちばしの 形（点の 列。ねもと → 先 → ねもと）。合わせめ（口の 線）は 上の くちばしの 下の ふち。
// opt.nostril = [x, y, rx, ry]（はなの あな）、opt.gape = 口の 線の 点の 列（かおの 中まで のびる 口角）、opt.shine = 上の つやの 線
export function beak(ctx, upper, lower, fillU, fillL, edge, { nostril = null, gape = null, shine = null, ew = 0.35 } = {}) {
  if (lower) shape(ctx, lower, fillL ?? fillU, edge, ew);
  shape(ctx, upper, fillU, edge, ew);
  if (shine) within(ctx, upper, () => stroke(ctx, shine, 'rgba(255,255,255,0.35)', 0.8));
  if (gape) stroke(ctx, gape, edge, ew);
  if (nostril) shape(ctx, ell(nostril[0], nostril[1], nostril[2], nostril[3], 10), 'rgba(20,14,10,0.7)', null);
}

// うろこの ある あし（ふしょ）。a → b、太さ wa → wb。よこの すじで うろこを 出す
export function shank(ctx, a, b, wa, wb, fill, edge, { rings = 6, ew = 0.35, line = 'rgba(60,36,16,0.35)' } = {}) {
  const f = frame(a, b);
  const pts = [f.at(0, -wa / 2), f.at(f.L, -wb / 2), f.at(f.L + wb * 0.3, 0), f.at(f.L, wb / 2), f.at(0, wa / 2)];
  shape(ctx, pts.map((p, i) => (i === 2 ? p : [p[0], p[1], 1])), fill, edge, ew);
  for (let k = 1; k < rings; k++) {
    const u = (f.L * k) / rings;
    const w = (wa + ((wb - wa) * k) / rings) * 0.42;
    stroke(ctx, [f.at(u, -w), f.at(u + 0.4, 0), f.at(u, w)], line, 0.28);
  }
}

// えだを つかむ 足（真横）。(x, y) = あしくび（えだの 上の ふちの すぐ 上）。size = ゆびの 長さ。前へ 3本・うしろへ 1本、つめは えだに そって 下へ
export function perchFoot(ctx, x, y, size, fill, edge, { claw = 'rgba(40,28,20,0.9)', w = size * 0.24, back = true, drop = 0.4 } = {}) {
  const s = size;
  const toe = (dx, dy) => {
    const tx = x + s * dx;
    const ty = y + s * drop * dy;
    // つめ（ゆびの 先から えだに そって 下へ まがる）を 先に、ゆびを 上に
    stroke(ctx, [[tx, ty - s * 0.02], [tx + (dx < 0 ? -1 : 1) * s * 0.07, ty + s * 0.16], [tx + (dx < 0 ? 1 : -1) * s * 0.03, ty + s * 0.32]], claw, w * 0.5);
    tube(ctx, [[x, y], [x + s * dx * 0.55, y - s * 0.03], [tx, ty]], w, fill, edge);
  };
  if (back) toe(0.72, 0.8);
  toe(-0.6, 0.95);
  toe(-0.92, 1);
  toe(-1.22, 0.8);
}

// 地面に 立つ 足（真横）。(x, y) = あしくび（地面の すぐ 上）。前へ 3本（まんなかが 長い）・うしろへ 1本（hallux = false で なし）
export function groundFoot(ctx, x, y, size, fill, edge, { claw = 'rgba(40,28,20,0.9)', w = size * 0.2, hallux = true, lift = 0 } = {}) {
  const s = size;
  const toe = (dx, dy) => {
    tube(ctx, [[x, y], [x + s * dx * 0.5, y + s * (dy * 0.5 + 0.06)], [x + s * dx, y + s * dy]], w, fill, edge);
    stroke(ctx, [[x + s * dx, y + s * dy], [x + s * (dx + (dx < 0 ? -0.2 : 0.2)), y + s * (dy + 0.06)]], claw, w * 0.5);
  };
  if (hallux) toe(0.55, 0.1 - lift);
  toe(-0.9, -0.02);
  toe(-1.25, 0.14);
  toe(-0.8, 0.3);
}

// 水かきの ある 足（カモ・カモメ・ウ・ペリカン）。(x, y) = あしくび（地面の すぐ 上）。真横から 見るので、前へ のびる 3本の ゆびと その あいだの まくが
// 平たい 三角に 見える。まくを 先に ぬり、ゆびを 上に 細く ひく。back = うしろの 小さな ゆび
export function webFoot(ctx, x, y, size, fill, edge, { web = null, claw = 'rgba(40,28,20,0.8)', w = size * 0.075, back = true } = {}) {
  const s = size;
  const c = (p) => [p[0], p[1], 1];
  // まくを 広く、ゆびを 細く（ゆびが 太いと まくが かくれて 棒の たばに 見える）
  const tips = [[x - s * 0.98, y - s * 0.02], [x - s * 1.26, y + s * 0.2], [x - s * 0.74, y + s * 0.4]];
  const mid = (a, b2, k) => [(a[0] + b2[0]) / 2 + (x - (a[0] + b2[0]) / 2) * k, (a[1] + b2[1]) / 2 + (y - (a[1] + b2[1]) / 2) * k];
  shape(ctx, [c([x + s * 0.05, y - s * 0.04]), c(tips[0]), mid(tips[0], tips[1], 0.14), c(tips[1]), mid(tips[1], tips[2], 0.14), c(tips[2]), [x - s * 0.2, y + s * 0.2]], web ?? fill, edge, 0.32);
  if (back) tube(ctx, [[x, y], [x + s * 0.2, y + s * 0.1]], w * 0.9, fill, edge, 0.22);
  for (const [tx, ty] of tips) {
    tube(ctx, [[x, y], [(x + tx) / 2, (y + ty) / 2 + s * 0.012], [tx, ty]], w, fill, edge, 0.2);
    stroke(ctx, [[tx, ty], [tx - s * 0.08, ty + s * 0.025]], claw, s * 0.05);
  }
}

// とまり木（えだ）。(x0, y0) → (x1, y1)、太さ r0 → r1。木の はだの すじと 上の ひかり
export function perch(ctx, x0, y0, x1, y1, r0, r1, seed, { stops = ['#a08460', '#7c5e3e', '#58402a'], edge = 'rgba(50,32,18,0.8)' } = {}) {
  const f = frame([x0, y0], [x1, y1]);
  const c = (p) => [p[0], p[1], 1];
  const pts = [c(f.at(0, -r0)), f.at(f.L * 0.5, -(r0 + r1) / 2 * 1.04), c(f.at(f.L, -r1)), f.at(f.L + r1 * 0.35, 0), c(f.at(f.L, r1)), f.at(f.L * 0.5, (r0 + r1) / 2 * 1.04), c(f.at(0, r0)), f.at(-r0 * 0.35, 0)];
  const yTop = Math.min(y0, y1) - Math.max(r0, r1);
  const yBot = Math.max(y0, y1) + Math.max(r0, r1);
  shape(ctx, pts, vgrad(ctx, yTop, yBot, stops), edge, 0.45);
  within(ctx, pts, () => {
    const r = seeded(seed);
    for (let k = 0; k < 14; k++) {
      const u = r() * f.L;
      const v = (r() - 0.5) * (r0 + r1) * 0.6;
      const l = 4 + r() * 6;
      stroke(ctx, [f.at(u, v), f.at(u + l, v + (r() - 0.5) * 0.6)], 'rgba(50,32,18,0.35)', 0.35, false);
    }
    stroke(ctx, [f.at(0, -r0 * 0.55), f.at(f.L, -r1 * 0.5)], 'rgba(255,240,210,0.22)', 0.9);
  });
  return pts;
}

// あしもとの うすい かげ（地面に 立つ とり）
export const shadowAt = (ctx, x, y, rx, ry = rx * 0.1) => shape(ctx, ell(x, y, rx, ry, 28), 'rgba(70,58,44,0.14)', null);

// とりの 目: こうさい（ひとみの まわり）の 色・まわりの わ（アイリング）。r = 目の 半径。ring = { color, w }（メジロの 白い わ・コチドリの きいろい わ）
export function birdEye(ctx, x, y, r, { iris = '#1a120c', pupil = 0.55, ring = null, rim = 'rgba(10,8,6,0.85)' } = {}) {
  if (ring) disc(ctx, x, y, r + ring.w, ring.color, ring.edge ?? null, 0.25);
  disc(ctx, x, y, r, iris, rim, Math.max(0.2, r * 0.14));
  disc(ctx, x, y, r * pupil, '#060504');
  disc(ctx, x - r * 0.3, y - r * 0.34, r * 0.2, 'rgba(255,255,255,0.85)');
}
