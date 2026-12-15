// catalog/bird13.js — とりの ずかん画 13（v0.36.0 で 足した 干潟の シギ・チドリ・カモメ・アジサシ・クロサギ 10種）。
// ムナグロ・イソシギ・オバシギ・タシギ・ホウロクシギ・ソリハシセイタカシギ・カモメ・オオセグロカモメ・アジサシ・クロサギ。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。registry.js が bird.js〜 を 1つに まとめる。
// 作り方は OKを もらった 近い 種類を もとに して、体の 比率と すがたを 決めなおした（色だけ かえない）:
//   ムナグロ ← ダイゼン（bird12.js）、イソシギ ← キアシシギ（bird11.js）、オバシギ ← ハマシギ（bird11.js）、
//   タシギ ← チュウシャクシギ・オオソリハシシギ（bird11.js）、ホウロクシギ ← ダイシャクシギ（bird8.js）・チュウシャクシギ、
//   ソリハシセイタカシギ ← セイタカシギ（bird5.js）・アオアシシギ（bird11.js）、カモメ ← ウミネコ（bird8.js）・ユリカモメ（bird4.js）、
//   オオセグロカモメ ← セグロカモメ（bird12.js）、アジサシ ← コアジサシ（bird4.js）、クロサギ ← ゴイサギ・コサギ（bird5.js）・アオサギ（bird2.js）
//   かげ・どろ → あし（すね → かかとの ふし → ふしょ。かかとは うしろへ）→ しっぽ → くちばし（からだより 先に 描いて ねもとを かおの 羽の 下に かくす）
//   → からだ（blob の りんかくに 下地の 色、patch で 色分け、すじ、volume）→ つばさ（foldedWing）→ 目
// シギ・チドリと カモメが すでに たくさん いるので、1種ずつ からだの 形・あたまの 大きさ・くちばし・あしの 長さ・すがた
// （立つ／あるく／かがむ／水に 立つ）を 決めなおし、かげ（シルエット）だけでも 見分けられるかを 確かめた。
// ゲームの なまえあては はじめに 絵を こい かげ（うすい ところも 4ばい こく）で 出す。どろ・水・岩は 小さく うすく 細く して、
// とりの りんかく（くちばし・あし・しっぽ）に かさねない。
// きまり: 描くのは ctx の 道具だけ（ctx.rotate・rect・quadraticCurveTo・arcTo は 使わない）。

import {
  ell, shape, stroke, disc, within, lgrad, rgrad, seeded, furFlow, volume, blob, bbox, resample, dots,
} from '../draw.js';
import {
  frame, feather, tiles, patch, tube, foldedWing, tailFan, beak, shank, groundFoot, shadowAt, birdEye,
} from './bird.js';

// ---------- 部品（この ファイルだけ。bird11.js・bird12.js・bird5.js から 写した もの） ----------

// あし 1本（bird11.js と 同じ。この ファイルでは 上げた あしを 描かないので、ゆびを たたむ 部品は はぶいた）:
// すね（hip → heel）→ かかとの ふし → ふしょ（heel → foot）→ ゆび。w = ふしょの 太さ。hallux = うしろの ゆび。
// knee = かかとの ふしの 半径（w との 比）。smooth = true で ふしを 小さく 下に しき、ふしょの 上の はしを すねの 先の 下に かくす
// （太い あしで ふしを 大きな 円に し、ふしょの 上を 四角く 切ると、人形や ロボットの 玉の 関節に 見えた）
function leg(ctx, hip, heel, foot, w, col, edge, { size = 7, rings = 6, tibia = 1.4, hallux = true, line = 'rgba(60,36,16,0.3)', toeW = w * 0.72, knee = 0.74, smooth = false } = {}) {
  if (smooth) {
    disc(ctx, heel[0] + 0.15, heel[1] + 0.3, w * knee, col, edge, 0.3);
    shank(ctx, heel, foot, w * 1.02, w * 0.88, col, edge, { rings, line });
    shank(ctx, hip, heel, w * tibia, w * 1.02, col, edge, { rings: 0 });
  } else {
    shank(ctx, hip, heel, w * tibia, w, col, edge, { rings: 0 });
    disc(ctx, heel[0] + 0.15, heel[1] + 0.45, w * knee, col, edge, 0.3);
    shank(ctx, [heel[0], heel[1] + 0.8], foot, w * 1.02, w * 0.88, col, edge, { rings, line });
  }
  if (size > 0) groundFoot(ctx, foot[0], foot[1] + 0.45, size, col, edge, { w: toeW, hallux });
}

// シギの くちばし（bird11.js と 同じ）。line = 口の 合わせめ（ねもと → 先）、w0 → w1 = ねもとと 先の ふかさ。上の くちばしが すこし あつい（up）。
// fill = 色（lgrad で ねもと → 先の 色が かわる くちばしも 描ける）、lower = 下の くちばしだけ べつの 色。
// 先は すこし まるい（シギの くちばしの 先は やわらかく、針の ように とがらない）。返り値 = 上下を あわせた 形
function bill(ctx, line, w0, w1, fill, edge, { lower = null, up = 0.56, n = 18, shine = true, nostril = 0.22, pow = 0.8 } = {}) {
  const c = resample(line, n);
  const U = [];
  const D = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l;
    const ny = (b[0] - a[0]) / l;
    const w = w0 + (w1 - w0) * (i / (n - 1)) ** pow;
    // 左へ のびる 線の 右手がわ（nx, ny）が 上。下むきの くちばしでも 上の くちばしが 上がわ（せなかがわ）に くる
    U.push([c[i][0] + nx * w * up, c[i][1] + ny * w * up]);
    D.push([c[i][0] - nx * w * (1 - up), c[i][1] - ny * w * (1 - up)]);
  }
  const e = c[n - 1];
  const p = c[n - 2];
  const L = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1;
  const tip = [e[0] + ((e[0] - p[0]) / L) * w1 * 0.45, e[1] + ((e[1] - p[1]) / L) * w1 * 0.45];
  const upper = [[...U[0], 1], ...U.slice(1), tip, ...c.slice(1, -1).reverse(), [...c[0], 1]];
  const lowerP = [[...c[0], 1], ...c.slice(1, -1), tip, ...D.slice(1).reverse(), [...D[0], 1]];
  const whole = [...U, tip, ...D.slice().reverse()];
  shape(ctx, lowerP, lower ?? fill, null);
  shape(ctx, upper, fill, null);
  within(ctx, whole, () => {
    if (shine) stroke(ctx, U.slice(1, Math.ceil(n * 0.6)).map(([x, y], i) => [x + (c[i + 1][0] - x) * 0.35, y + (c[i + 1][1] - y) * 0.35]), 'rgba(255,255,255,0.22)', w0 * 0.22);
  });
  stroke(ctx, c, 'rgba(10,8,6,0.55)', 0.3);
  shape(ctx, whole, null, edge, 0.35);
  if (nostril) {
    const k = Math.round((n - 1) * nostril);
    const q = [(U[k][0] + c[k][0]) / 2, (U[k][1] + c[k][1]) / 2];
    const r = c[Math.max(0, k - 1)];
    const a = Math.atan2(c[k][1] - r[1], c[k][0] - r[0]);
    shape(ctx, ell(q[0], q[1], w0 * 0.42, w0 * 0.1, 8, a), 'rgba(10,8,6,0.6)', null);
  }
  return { whole, c, U, D };
}

// くちばしの ねもと → 先の 色の かわりかた（くちばしに そった グラデーション）。stops は ねもと → 先
const billGrad = (ctx, a, b, stops) => lgrad(ctx, a[0], a[1], b[0], b[1], stops);

// チドリの くちばし（bird12.js と 同じ）: みじかく、ねもとは やわらかく ほそく、先の かたい ところが すこし ふくらむ（swell）
function ploverBill(ctx, bx, by, len, depth, col, edge, { swell = 0.3, col2 = col } = {}) {
  const h = depth / 2;
  const X = (t) => bx - len * t;
  const upper = [[bx, by - h], [X(0.3), by - h * 0.74], [X(0.58), by - h * 0.56], [X(0.82), by - h * (0.5 + swell)], [X(0.96), by - h * 0.16], [X(1), by + h * 0.2, 1], [X(0.8), by + h * 0.1], [X(0.4), by + h * 0.06], [bx, by + h * 0.12]];
  const lower = [[bx, by + h * 0.12], [X(0.4), by + h * 0.06], [X(0.8), by + h * 0.1], [X(0.98), by + h * 0.24, 1], [X(0.84), by + h * (0.5 + swell * 0.4)], [X(0.5), by + h * 0.48], [X(0.2), by + h * 0.66], [bx, by + h * 0.86]];
  beak(ctx, upper, lower, col, col2, edge, { ew: 0.3 });
  return { upper, lower };
}

// カモメの くちばし（bird12.js と 同じ）: 上は 先が かぎに まがり、下は 先の ちかくに かど（ゴニス）が ある。(bx, by) = ねもとの 合わせめ、len = 長さ、depth = ねもとの ふかさ。
// gonys = かどの 位置（0〜1）、drop = かどの 出っぱり（大きいほど ふかい くちばし）、hook = 上の 先の かぎが 口の 線より 下へ 出る 量（ふかさとの 比）
function gullBill(ctx, bx, by, len, depth, colU, colL, edge, { gonys = 0.72, drop = 0.42, nostril = true, hook = 0.16 } = {}) {
  const h = depth;
  const X = (t) => bx - len * t;
  const hk = h * hook;
  const upper = [[bx, by - h * 0.62], [X(0.4), by - h * 0.48], [X(0.72), by - h * 0.42], [X(0.9), by - h * 0.34], [X(0.975), by - h * 0.18], [X(1), by + h * 0.02], [X(0.995), by + hk * 0.65], [X(0.975), by + hk, 1], [X(0.955), by + hk * 0.6], [X(0.935), by + h * 0.04], [X(0.5), by], [bx, by]];
  const lower = [[bx, by], [X(0.5), by], [X(0.9), by + 0.1], [X(0.965), by + h * 0.12], [X(gonys), by + h * drop, 1], [X(0.4), by + h * 0.34], [bx, by + h * 0.36]];
  beak(ctx, upper, lower, colU, colL, edge, { ew: 0.32, nostril: nostril ? [X(0.3), by - h * 0.22, len * 0.07, h * 0.07] : null });
  return { upper, lower, X };
}

// 長い 初列かざきり（カモメ・アジサシ: つばさの 先が しっぽより うしろへ 出る。bird12.js と 同じ）。foldedWing（nPrim: 0）より 先に よぶ。
// fills = 下（いちばん 長い）から 上への 色。tips = 羽ごとの 白い 先の 長さ（羽の 長さとの 比）。
// mirror = [[羽の 番号, 位置（0〜1）, 長さ, はば（羽の はばとの 比）], ...] で 先の 手前の 白い まど（だ円）。
// まどは その 羽を 描いた すぐ あとに 描く（あとから まとめて 描くと 上に かさなる 羽の 上まで 白く ぬれて、2まいの まどが 1つの しみに なる）
function longPrims(ctx, s, t, d, w, fills, edge, { tips = null, tipCol = '#f6f6f4', mirror = null, fringe = null, from = 0.36, step = 0.1, rise = 0.17 } = {}) {
  const f = frame(s, t);
  const A = (u, v) => f.at(u * f.L, v * d);
  const out = [];
  fills.forEach((fill, k) => {
    const a = A(from, -0.06 - 0.1 * k);
    const b = A(1 - step * k, -0.02 - rise * k);
    const tl = tips ? tips[k] : 0;
    const B = feather(ctx, a, b, w, fill, edge, { tip: 0.35, base: 0.9, fringe, fringeW: 0.35, tipCol: tl ? tipCol : null, tipLen: tl });
    const ms = mirror ? mirror.filter((m) => m[0] === k) : [];
    for (const m of ms) {
      const g = B.f;
      const c = g.at(g.L * (m[1] + m[2] / 2), 0);
      within(ctx, B.pts, () => shape(ctx, ell(c[0], c[1], (g.L * m[2]) / 2, w * 0.5 * (m[3] ?? 0.7), 16, g.ang), tipCol, null));
      shape(ctx, B.pts, null, edge, 0.3);
    }
    out.push(B);
  });
  return out;
}

// 水かきの ある 足（bird12.js と 同じ）。まくを 大きく ひろげ、ゆびを 細く（ゆびが 太いと まくが かくれて 棒の たばに 見える）
function paddle(ctx, x, y, size, fill, edge, { web = fill, claw = 'rgba(40,28,20,0.8)', toe = null } = {}) {
  const s = size;
  const c = (p) => [p[0], p[1], 1];
  const tips = [[x - s * 0.98, y - s * 0.02], [x - s * 1.26, y + s * 0.2], [x - s * 0.74, y + s * 0.4]];
  const mid = (a, b, k) => [(a[0] + b[0]) / 2 + (x - (a[0] + b[0]) / 2) * k, (a[1] + b[1]) / 2 + (y - (a[1] + b[1]) / 2) * k];
  shape(ctx, [c([x + s * 0.05, y - s * 0.04]), c(tips[0]), mid(tips[0], tips[1], 0.14), c(tips[1]), mid(tips[1], tips[2], 0.14), c(tips[2]), [x - s * 0.2, y + s * 0.2]], web, edge, 0.32);
  tube(ctx, [[x, y], [x + s * 0.2, y + s * 0.1]], s * 0.07, fill, edge, 0.22);
  for (const [tx, ty] of tips) {
    tube(ctx, [[x, y], [(x + tx) / 2, (y + ty) / 2 + s * 0.012], [tx, ty]], s * 0.075, toe ?? fill, edge, 0.2);
    stroke(ctx, [[tx, ty], [tx - s * 0.08, ty + s * 0.025]], claw, s * 0.05);
  }
}

// ぬれた どろの 地面: うすい かげと、水が ひかる ほそい 線 1本だけ（地面を ぬると ゲームの かげで からだと くっつく。
// すなつぶ・カニの あな・小石は ゲームの かげで こい 点に なるので 描かない）
function wetMud(ctx, cx, y, rx, { shadow = 0.6, shine = 'rgba(130,150,168,0.32)' } = {}) {
  shadowAt(ctx, cx, y, rx * shadow, 1.4);
  stroke(ctx, [[cx - rx, y + 0.9], [cx - rx * 0.35, y + 0.55], [cx + rx * 0.35, y + 0.85], [cx + rx, y + 0.6]], shine, 0.45);
}

// あさい 水の 面（bird11.js と 同じ）。すねの ところに 細い 線と、あしの まわりの 小さな わ。水を 面で ぬると ゲームの かげで からだと 1つの かたまりに なるので、線だけ
function waterLine(ctx, x0, x1, y, rings = []) {
  stroke(ctx, [[x0, y + 0.3], [x0 + (x1 - x0) * 0.3, y], [x0 + (x1 - x0) * 0.65, y + 0.35], [x1, y + 0.1]], 'rgba(110,150,180,0.42)', 0.5);
  for (const [x, w] of rings) {
    stroke(ctx, [[x - w, y + 0.2], [x - w * 0.5, y + 0.9], [x + w * 0.5, y + 0.9], [x + w, y + 0.2]], 'rgba(100,140,172,0.5)', 0.42);
    stroke(ctx, [[x - w * 1.8, y + 1.4], [x, y + 2.1], [x + w * 1.8, y + 1.4]], 'rgba(100,140,172,0.3)', 0.36);
  }
}

// 水の 中の あしの 色（あしの 色に 水の あおみの はいいろを まぜた、すける ことの ない 色。すきとおらせると ゆびの ふちが 二重に すける）
function inWater(hex, t = 0.4, water = '#c8d4dc') {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(hex, i) * (1 - t) + p(water, i) * t).toString(16).padStart(2, '0')).join('')}`;
}

// 白い おなかの かげ（あおみの はいいろ）
const coolShade = 'rgba(150,164,184,0.3)';

// 値 か (x, y) => 値 の どちらでも うけとる
const val = (v, x, y) => (typeof v === 'function' ? v(x, y) : v);

// 点が 形の 中に あるか（羽を 1まいずつ 置く ときに、まんなかが 形の 外の 羽を はぶく）
function insidePts(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// こまかい すじ（bird11.js と 同じ）。羽の ながれ（dir）に そろえて ほぼ 平行に ならべ、まじわらせない
// （むきを ばらばらに すると ひっかき傷・ひげ・「#」の 字に 見える）。len を みじかく すると 小さな 点に なる
function streaks(ctx, pts, cell, len, dir, color, seed, { width = 0.3, dens = 1, spread = 0.1 } = {}) {
  const r = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  within(ctx, pts, () => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    let row = 0;
    for (let y = y0; y <= y1; y += cell * 0.9) {
      const off = (row++ % 2) * cell * 0.5;
      for (let x = x0 - off; x <= x1; x += cell) {
        const cx = x + (r() - 0.5) * cell * 0.6;
        const cy = y + (r() - 0.5) * cell * 0.5;
        const keep = r() < val(dens, cx, cy);
        const a = val(dir, cx, cy) + (r() - 0.5) * spread;
        const l = val(len, cx, cy) * (0.6 + r() * 0.7);
        if (!keep) continue;
        const dx = Math.cos(a) * l * 0.5;
        const dy = Math.sin(a) * l * 0.5;
        ctx.moveTo(cx - dx, cy - dy);
        ctx.lineTo(cx + dx, cy + dy);
      }
    }
    ctx.stroke();
  });
}

// ふちどりの ある 羽を かさねる（bird11.js と 同じ。せなか・かた・おおい羽の うろこもよう）。
// 羽 1まいを ふちの 色で ぬり、その 中に まんなかの 色を ひとまわり 小さく かさねる（羽の 先に 弧を 1本 ひくだけだと あみに 見える）。
// 列の 間・羽の 大きさ・ふちの はばは 1まいずつ かえて、そろった あみめに しない。うしろの 羽から 描いて 前の 羽を 上に かさねる。
// centre・fringe = まんなかと ふちの 色（(x, y, rnd) => 色 でも よい）、fw = ふちの はば（step との 比の 最小・最大）、spear = まんなかの 先の とがり
function fringed(ctx, pts, step, dir, centre, fringe, seed, { fw = [0.14, 0.24], size = [0.85, 1.2], long = 1.2, spear = 0.4, line = null } = {}) {
  const r = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  const list = [];
  for (let y = y0 - step * 0.6; y < y1 + step * 0.6; y += step * (0.46 + r() * 0.26)) {
    let x = x0 - step * (0.6 + r() * 0.6);
    while (x < x1 + step * 0.6) {
      const s = step * (size[0] + r() * (size[1] - size[0]));
      const cx = x + (r() - 0.5) * step * 0.24;
      const cy = y + (r() - 0.5) * step * 0.3;
      const a = val(dir, cx, cy);
      list.push([cx, cy, a, s, fw[0] + r() * (fw[1] - fw[0]), r(), cx * Math.cos(a) + cy * Math.sin(a)]);
      x += s * (0.7 + r() * 0.22);
    }
  }
  list.sort((p, q) => q[6] - p[6]);
  for (const [cx, cy, a, s, m0, k] of list) {
    if (!insidePts(pts, cx, cy)) continue;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const P = (u, v) => [cx + c * u - sn * v, cy + sn * u + c * v];
    const h = s * 0.5;
    const l = s * 0.62 * long;
    const m = s * m0;
    const hi = h - m;
    const li = l - m * 1.3;
    const rk = seeded(Math.floor(k * 1e6));
    shape(ctx, [P(-l * 0.7, -h * 0.7), P(0, -h), P(l * 0.72, -h * 0.72), P(l, 0), P(l * 0.72, h * 0.72), P(0, h), P(-l * 0.7, h * 0.7)], typeof fringe === 'function' ? fringe(cx, cy, rk) : fringe, line, 0.2);
    const sh = 0.72 - spear * 0.22;
    const tip = P(li, 0);
    if (spear >= 0.3) tip.push(1);
    shape(ctx, [P(-l * 0.7, -h * 0.66), P(-l * 0.08, -hi), P(li * sh, -hi * (0.72 - spear * 0.3)), tip, P(li * sh, hi * (0.72 - spear * 0.3)), P(-l * 0.08, hi), P(-l * 0.7, h * 0.66)], typeof centre === 'function' ? centre(cx, cy, rk) : centre, null);
  }
}

// 形の 左の ふち（前の りんかく）の 高さ y での x（もようを からだの 前の 線に そわせる ため）。見つからない ときは null
function frontX(pts, y) {
  let best = null;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) === (yj > y)) continue;
    const x = xi + ((xj - xi) * (y - yi)) / (yj - yi);
    if (best == null || x < best) best = x;
  }
  return best;
}

// 羽の 先が かさなる ふち（bird12.js と 同じ）。x0 → x1 を 長さの ふぞろいな 弧で つなぐ。y(x) = ふちの 高さ、up = 弧の 高さ（－で 上へ ふくらむ）。
// 同じ 長さの 弧を ならべると ぎざぎざの 型ぬきや レースに 見えるので、長さと 高さを 1つずつ かえる
function featherEdge(x0, x1, y, up, seed, { step = 4 } = {}) {
  const r = seeded(seed);
  const out = [];
  let x = x0;
  while (x1 - x > step * 0.4) {
    const xe = Math.min(x1, x + step * (0.7 + r() * 0.6));
    out.push([x, y(x), 1]);
    out.push([(x + xe) / 2, y((x + xe) / 2) + up * (0.6 + r() * 0.7)]);
    x = xe;
  }
  out.push([x1, y(x1), 1]);
  return out;
}

// featherEdge を まがった 線 pts（はじめ → おわり）に そわせた もの。up > 0 で 進む むきの 右手がわ（画面で）へ 弧が ふくらむ
// （featherEdge と 同じ むき: 左 → 右へ 進む 線なら ＋で 下へ）。たてや ななめの さかい（くびと せなかの さかい など）に 使う
function featherPath(pts, up, seed, { step = 4 } = {}) {
  const r = seeded(seed);
  const c = resample(pts, 40);
  const cum = [0];
  for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  const L = cum[cum.length - 1];
  // 線の 上の 長さ s の 点と、そこでの 右手がわの むき
  const at = (s) => {
    let i = 1;
    while (i < c.length - 1 && cum[i] < s) i++;
    const [ax, ay] = c[i - 1];
    const [bx, by] = c[i];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    const t = Math.min(1, Math.max(0, (s - cum[i - 1]) / l));
    return [ax + (bx - ax) * t, ay + (by - ay) * t, -(by - ay) / l, (bx - ax) / l];
  };
  const out = [];
  let s = 0;
  while (L - s > step * 0.4) {
    const se = Math.min(L, s + step * (0.7 + r() * 0.6));
    const p = at(s);
    const m = at((s + se) / 2);
    const k = up * (0.6 + r() * 0.7);
    out.push([p[0], p[1], 1], [m[0] + m[2] * k, m[1] + m[3] * k]);
    s = se;
  }
  const e = at(L);
  out.push([e[0], e[1], 1]);
  return out;
}

// やわらかい しみ（bird12.js と 同じ）: pts = [[x, y, 半径, こさ], ...] の まるい ぼかしを かさねる。
// hard = 1 で まんなかを こく ぬりつぶし、ふちだけ みじかく ぼかす（羽の もようの 点。0 は もや）
function smudge(ctx, rgb, pts, hard = 0) {
  const k1 = 0.55 + 0.4 * hard;
  const k2 = 0.18 + 0.5 * hard;
  for (const [x, y, r, a] of pts) shape(ctx, ell(x, y, r, r, 18), rgrad(ctx, x, y, r, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * k1})`, `rgba(${rgb},${a * k2})`, `rgba(${rgb},0)`]), null);
}

// きりこみの ある 羽を かさねる（bird11.js の チュウシャクシギと 同じ 組み方）。ならべかたは bird.js の tiles と 同じ（うしろの 羽から、まんなかが 形の 中の 羽だけ）。
// 1まいずつ: 羽 → まんなかの こい ところ（core）→ 羽の 先の ほうの 両がわの ふちに 小さな きりこみ（notch）を 1〜2対。
// きりこみは かならず ふちに 置き、まんなかの こい ところには 置かない（羽の 上に ばらまくと ごまや ごはんつぶを ふりかけた ように 見え、
// こい 楕円の 中の 白い 点は 小さな 目に 見える）。nr = きりこみの 大きさ（step との 比）
function notchedTiles(ctx, pts, step, dir, fill, fringe, core, notch, seed, { w = 0.4, long = 1, jitter = 0.25, nr = 0.1 } = {}) {
  const r = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  const list = [];
  let row = 0;
  for (let y = y0 - step; y < y1 + step; y += step * 0.6) {
    const off = (row++ % 2) * step * 0.42;
    for (let x = x0 - step + off; x < x1 + step; x += step * 0.84) {
      const cx = x + (r() - 0.5) * step * jitter;
      const cy = y + (r() - 0.5) * step * jitter;
      const a = val(dir, cx, cy);
      list.push([cx, cy, a, cx * Math.cos(a) + cy * Math.sin(a), r()]);
    }
  }
  list.sort((p, q) => q[3] - p[3]);
  const h = step * 0.5;
  const l = step * 0.62 * long;
  let i = 0;
  for (const [cx, cy, a, , k] of list) {
    if (!insidePts(pts, cx, cy)) continue;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const P = (u, v) => [cx + c * u - sn * v, cy + sn * u + c * v];
    const tipArc = [P(0, -h), P(l * 0.72, -h * 0.72), P(l, 0), P(l * 0.72, h * 0.72), P(0, h)];
    shape(ctx, [P(-l * 0.7, -h * 0.7), ...tipArc, P(-l * 0.7, h * 0.7)], typeof fill === 'function' ? fill(cx, cy, i) : fill, null);
    if (core) shape(ctx, [P(-l * 0.5, -h * 0.3), P(l * 0.3, -h * 0.4), P(l * 0.7, 0), P(l * 0.3, h * 0.4), P(-l * 0.5, h * 0.3)], core, null);
    if (fringe) stroke(ctx, tipArc, fringe, w);
    const rk = seeded(Math.floor(k * 1e6));
    const spots = [[0.56 + rk() * 0.08, 0.66]];
    if (rk() < 0.6) spots.push([0.24 + rk() * 0.1, 0.8]);
    for (const [u, v] of spots) {
      for (const side of [-1, 1]) {
        if (rk() < 0.12) continue;
        const [nx, ny] = P(l * u, side * h * v);
        shape(ctx, ell(nx, ny, step * (nr + rk() * nr * 0.35), step * nr * 0.66, 8, a), typeof notch === 'function' ? notch(rk) : notch, null);
      }
    }
    i++;
  }
}

// まっすぐな 短剣形の くちばし（サギ。bird5.js と 同じ）。(bx, by) = ねもとの まんなか、len = 長さ、depth = ねもとの ふかさ、drop = 先が 下がる 量
function dagger(ctx, bx, by, len, depth, colU, colL, edge, { drop = len * 0.1, gape = null, nostril = true } = {}) {
  const tx = bx - len;
  const ty = by + drop;
  const h = depth / 2;
  const mid = (t, off) => [bx - len * t, by + drop * t + off];
  const upper = [[bx, by - h], mid(0.45, -h * 0.6), [tx, ty, 1], mid(0.45, h * 0.14), [bx, by + h * 0.22]];
  const lower = [[bx, by + h * 0.22], mid(0.45, h * 0.14), [tx, ty, 1], mid(0.45, h * 0.62), [bx, by + h]];
  beak(ctx, upper, lower, colU, colL, edge, { nostril: nostril ? [bx - len * 0.2, by - h * 0.28, Math.max(0.9, len * 0.06), 0.4] : null, gape });
  return { tx, ty };
}

// くちばしの ふちの 色（くろい くちばし）
const edge0 = '#050506';

// ---------- ムナグロ（オスの なつ羽。ぬれた どろの ふちに すっと 立つ。真横・左むき） ----------
// もと: ダイゼン（bird12.js）。全長 24cm で ダイゼン（29cm・ずんぐり）より 小さく ほっそり、あたまも 小さい。
// くびを のばし、むねを 上げて 立つ（あたりを うかがう すがた。ダイゼンは からだを 水平に して じっと 立つ）。
// くちばしは みじかく 細い くろ（あたまの 半分 ほど）。あしは チドリに しては 長い くろっぽい はいいろ（すねも 見える）。
// 色: せなか・あたまの てっぺん・おおい羽・三列かざきりは くろい 羽に 金色の 点と ふち（ダイゼンは 銀色）。
// おでこから 目の 上を とおり、くびの よこを 下って わきに そって おしりの 下まで つづく 白い ふち。
// かお・のど・むね・おなかは まっくろ（あしの あいだまで）。わきの 白い 帯には くろい しまが すこし。おしりの 下は 白に くろい もよう
const GOLDEN_PARTS = [
  { e: [-19, -20.4, 7, 6.6] },
  { c: [-17.6, -15.6, 5.6, -10, -5, 8.6], k: 3 },
  { e: [-7, 1, 11, 10.2] },
  { e: [6, 1, 22, 10.6, 0.12] },
  { c: [16, 3, 7.6, 34, 9.4, 2.6] },
  { e: [4, 9.6, 6, 3.8] },
];
const goldenPlover = {
  group: 'plover', level: 3, similar: ['greyPlover', 'dunlin'],
  box: [-36, -28, 44, 38],
  draw(ctx) {
    const black = '#141416';
    const legC = '#34363a';
    const legE = '#0e0f10';
    // 金色の 点の ある くろい 羽（金の 羽が ところどころ 多い。同じ もようが ならぶと シールや バーコードに 見える）
    const centre = (x, y, i) => (i % 5 === 2 ? '#2a2418' : '#17171a');
    const gold = (r) => ['#e2b43a', '#d6a42e', '#ecc458', '#c8962a'][Math.floor(r() * 4)];
    const body = blob(GOLDEN_PARTS, { k: 5, step: 0.8 });
    wetMud(ctx, 4, 36.6, 30, { shadow: 0.62 });
    // あし（くろっぽい はいいろ。すねも 見える。むこうは 半歩 うしろ・くらい 色）
    leg(ctx, [9.6, 9.6], [12.8, 21.4], [10.6, 35.6], 1.55, '#26282c', legE, { size: 6.6, rings: 7, hallux: false, toeW: 1.05, tibia: 1.45 });
    leg(ctx, [2.6, 10], [5, 21.8], [1, 35.8], 1.6, legC, legE, { size: 7, rings: 7, hallux: false, toeW: 1.1, tibia: 1.45 });
    // しっぽ（くろっぽい ちゃいろに うすい 金の しま。ほとんど つばさの 下）
    tailFan(ctx, [26, 5.4], 0.3, 11, 3.8, 3, '#2a2620', 'rgba(20,18,14,0.6)', { fan: 0.07, tip: 0.6, bands: [[0.4, 0.5, '#8a7440'], [0.7, 0.8, '#8a7440']] });
    // くちばし（みじかく 細い くろ）。からだより 先に 描いて、ねもとを かおの 羽の 下に もぐらせる
    ploverBill(ctx, -24.6, -19.6, 8.2, 2.8, '#141416', edge0, { swell: 0.14, col2: '#1c1c1e' });
    shape(ctx, body, lgrad(ctx, -20, -26, 14, 16, ['#ffffff', '#f6f6f4', '#e0e0dc']), null);
    // かお・のど・むね・おなかの くろ。上の ふちは 目の 上 → くびの よこ → わきの 下（白い ふちを のこす）。
    // わきでは つばさの 下の ふちより 2〜3 下で 止め、白い 帯を おしりの 下まで のこす
    // わきの ふちは くろい 羽の 先の ふぞろいな 弧の ならび（白い 帯へ すこし 食いこむ ＝ わきの くろい しま）。
    // 白の 中に はなれた くろい 点を 置くと ゲームの かげで ごみや 米つぶに 見え、とがった 羽の 先は とげに 見えた
    const flankEdge = featherEdge(-6.4, 22, (x) => (x < 0 ? 1.4 + (x + 6.4) * 0.53 : 4.8 + x * 0.25 + Math.max(0, x - 16) * 0.12), -0.9, 1305, { step: 3.4 });
    const belly = [[-27, -21.4], [-23.4, -22.6], [-20.4, -22.6], [-18, -21.2], [-16.2, -18.6], [-14.8, -14.4], [-13.6, -9], [-11.2, -3.8], ...flankEdge,
      [21.4, 12.6], [12, 16], [-6, 16], [-24, 6], [-30, -12]];
    patch(ctx, body, belly, black, 0.45);
    // あたまの てっぺん〜うなじ〜せなか（くろに 金の 点）。白い まゆの 上で 止める
    const back = [[-25.8, -24], [-23.4, -27.6], [-18.4, -29], [-12.6, -27.6], [-9.6, -22], [-5, -15.6], [2, -12.6], [14, -10.4], [28, -5], [40, 4], [32, 8], [18, 4.6], [6, 1.2], [-1.6, -2.6], [-5.4, -7.6], [-8, -13.4], [-10.8, -19.4], [-14, -23.2], [-17.6, -25], [-21.4, -25.2], [-24.4, -24.6]];
    patch(ctx, body, back, '#1c1b1c', 0.35);
    within(ctx, body, () => {
      // 羽 1まいずつ: くろい 羽の ふちに 金色の きりこみ（点）。金の ふちで 羽を ぐるりと かこむと、ヒョウの もようや あみに 見えた
      within(ctx, back, () => notchedTiles(ctx, back, 3.1, (x) => (x < -10 ? 0.2 : 0.3 + x * 0.004), centre, null, null, gold, 1301, { long: 1.15, nr: 0.22 }));
      // くろい 羽の すじと つや（ぬりつぶした 黒い 板に しない）。目の まわり 2.6 には 入れない
      // （目の わの 下から すじが 1本 たれると、なみだの あとに 見えた）
      const noEye = [[-36, -28], [-22.2, -28], ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (Math.PI * i) / 8; return [-19.6 + Math.cos(a) * 2.6, -20.8 + Math.sin(a) * 2.6]; }), [-17, -28], [44, -28], [44, 38], [-36, 38]];
      within(ctx, noEye, () => furFlow(ctx, belly, 70, 1.8, (x) => (x < -12 ? 1.3 : 0.6), 'rgba(110,110,116,0.2)', 1302, 0.24));
    });
    volume(ctx, body, { dark: 0.1, wide: 3, light: 0.06 });
    shape(ctx, body, null, '#3a3a3c', 0.5);
    // つばさ（おおい羽・三列かざきりは くろに 金の ふち。長い 三列かざきりが 初列の ほとんどを おおい、先は しっぽの 先を すこし こえる）
    const W = foldedWing(ctx, [-6, -0.6], [36.4, 8.6], 11, {
      prim: '#18181a', primFringe: 'rgba(170,150,110,0.45)',
      sec: '#1e1d1c', secFringe: 'rgba(220,180,80,0.6)',
      tert: '#1c1b1a', tertFringe: 'rgba(214,170,62,0.62)',
      great: '#1e1d1c', greatFringe: 'rgba(230,186,70,0.95)',
      median: '#1c1b1a', medianFringe: 'rgba(230,186,70,0.95)',
      lesser: '#222120', lesserLine: 'rgba(220,176,70,0.75)',
      edge: 'rgba(8,8,10,0.6)',
    }, { nPrim: 4, nSec: 3, primProj: 0.16, seed: 1303 });
    within(ctx, W.outline, () => notchedTiles(ctx, [W.A(-0.02, -0.98), W.A(0.5, -0.98), W.A(0.5, 0.06), W.A(-0.02, 0.06)], 3.4, W.f.ang + 0.25, centre, null, null, gold, 1304, { long: 1.2, nr: 0.22 }));
    birdEye(ctx, -19.6, -20.8, 1.75, { iris: '#140e0a', rim: 'rgba(120,120,124,0.6)' });
  },
};

// ---------- イソシギ（おとな。水べの どろに 立ち、おしりを 上げて ふる。真横・左むき） ----------
// もと: キアシシギ（bird11.js）。全長 20cm で キアシシギ（25cm）より 小さい。からだは よこに 長く、あたまを すこし 下げ、
// おしり（しっぽ）を 上へ もちあげる（いつも おしりを 上下に ふる くせ）。しっぽは 長く、たたんだ つばさの 先より はっきり うしろへ 出る。
// あしは みじかい くすんだ きみどり（キアシシギの あざやかな きいろ・ソリハシシギの オレンジと ちがう）。くちばしは まっすぐで あたまと 同じ くらい。
// 色: せなか・つばさは みどりがかった ちゃいろ（オリーブ）で、おおい羽・三列かざきりに こまかい こい しまと うすい ふち。
// むねの よこに はいいろがかった ちゃいろの もよう（こまかい すじ）。むねの まんなか・おなかは まっ白。
// 見分けの 決め手: おなかの 白が、むねの もようと つばさの かどの あいだを 上へ くいこむ（白い くさび）。
// 白い まゆ（みじかい）・目を とおる こい 線・白い アイリング
const CSAND_PARTS = [
  { e: [-19.4, -4.2, 5.4, 4.6, 0.12] },
  { c: [-16.4, -2.6, 4.2, -8, -1.6, 6.8], k: 3 },
  { e: [3, -0.6, 18.4, 8, -0.12] },
  { e: [-6, 2.2, 9.6, 7.6] },
  { c: [14, -3, 5.6, 26, -7, 1.4] },
  { e: [8, 4.4, 7, 3.6, -0.2] },
];
const commonSandpiper = {
  group: 'snipe', level: 2, similar: ['tattler', 'terekSandpiper'],
  box: [-38, -14, 38, 19],
  draw(ctx) {
    const edge = '#4a4232';
    const olive = '#7e7456';
    const legC = '#a4a464';
    const legE = '#4a4a1e';
    const body = blob(CSAND_PARTS, { k: 4.4, step: 0.6 });
    // 水べの ぬれた どろ（細い 線と 小さな かげ。石や 岩を ぬると ゲームの かげで 台に のせた 人形に 見える）。
    // はなれた 水の さざなみの 線は ゲームの かげで うかんだ「＝」に なったので 描かない
    wetMud(ctx, 3, 16.2, 20, { shadow: 0.62 });
    // あし（みじかい くすんだ きみどり。むこうは 半歩 うしろ・くらい 色）
    leg(ctx, [6.6, 5], [9.4, 9.6], [7.8, 15.6], 1.15, '#8a8c52', legE, { size: 5, rings: 4, toeW: 0.72, line: 'rgba(70,70,20,0.35)' });
    leg(ctx, [0.6, 5.4], [3, 10], [-0.4, 15.8], 1.2, legC, legE, { size: 5.4, rings: 4, toeW: 0.76, line: 'rgba(70,70,20,0.35)' });
    // しっぽ（長い。オリーブちゃいろで 先の 手前が すこし こい。おしりと いっしょに 上へ）。3まいの 羽の ねもとを 上下に ひろげ、
    // 先を まんなかの 1まいに あつめて、先へ ほそる くさび形に する（同じ はばの つつに こい 帯と クリームの まるい 先を つけると、
    // フィルターつきの たばこや 棒に 見えた。羽を おうぎに ひろげると 3本の ゆびや ほうきに 見えた）
    {
      const tf = frame([19, -5.8], [33.2, -9.3]);
      const T = (u, v) => tf.at(u * tf.L, v);
      for (const [b, t, w, col] of [[T(0, 2), T(0.86, 0.7), 2.8, '#82785a'], [T(0, -2), T(0.88, -0.6), 2.8, '#6e654a'], [T(0, 0), T(1, 0), 2.6, '#786e52']]) {
        feather(ctx, b, t, w, col, 'rgba(50,44,30,0.55)', { tip: 0.4, base: 0.9, bands: [[0.62, 0.88, 'rgba(48,40,26,0.22)']] });
      }
    }
    // くちばし（まっすぐ。くらい ちゃいろで、下の ねもとは うすい）。からだより 先に 描いて、ねもとを かおの 羽の 下に かくす
    const line = [[-24, -3.2], [-28, -2.6], [-31.4, -2], [-34.4, -1.4]];
    bill(ctx, line, 2.3, 0.85, '#3a352e', '#141210', { lower: billGrad(ctx, line[0], line[3], ['#9a9270', '#6e6850', '#3a352e', '#3a352e']), nostril: 0.26 });
    shape(ctx, body, lgrad(ctx, -20, -10, 16, 12, ['#ffffff', '#f7f7f5', '#e2e2de']), null);
    // あたまの てっぺん〜うなじ〜せなか（オリーブちゃいろ）。むねの もようと つながる まえに くびの よこで 白を のこす
    const back = [[-25, -5.4], [-23.4, -9.4], [-18, -10.6], [-13, -8.4], [-6, -9.6], [6, -10.6], [20, -10.6], [30, -12], [28, -6], [18, -3], [6, -1.2], [-2, -2.6], [-5.6, -4.6], [-9.6, -5], [-14, -5.6], [-18.6, -6.6], [-22.4, -6.2]];
    patch(ctx, body, back, olive, 0.7);
    // むねの よこの もよう（はいいろがかった ちゃいろ。のどは 白く のこす）。うしろの ふちは つばさの かどより 4 前で 止めて、
    // その あいだに おなかの 白が 上へ くいこむ くさびを のこす（250 の はばでも 白い 面に 見える はば）
    // 下の ふちは 羽の 先の ふぞろいな 弧（なめらかな 線で かこむと、むねに はった かどの まるい シールや よだれかけに 見えた）。
    // 上は くびの よこで はばひろく、下へ 細く なって むねの 前の ふちに とける（りんかくに そった 半分の えり）
    const breastLow = featherEdge(-21.6, -7.4, (x) => 1.6 + (x + 21.6) * 0.18 - Math.max(0, x + 11) * 0.5, 0.9, 1316, { step: 2.6 }).reverse();
    // 色は せなかと ほぼ 同じ（すこし はいいろっぽい）で、上は くびの よこの ちゃいろに そのまま つながる（白い すきまで 切ると、はった シールに 見えた）
    const breast = [[-21.6, -1.8], [-19, -4.4], [-14, -6.6], [-9.6, -6.6], [-7.6, -4.6], [-7, -2.4], [-7.2, -0.2], ...breastLow];
    patch(ctx, body, breast, '#8c8268', 0.6);
    within(ctx, body, () => {
      // むねの もようの こまかい すじ（羽の ながれに そって うしろ下へ）
      streaks(ctx, breast, 1.05, 0.9, (x) => 1.1 - x * 0.02, 'rgba(70,60,42,0.38)', 1311, { width: 0.22, spread: 0.08, dens: 0.5 });
      // あたまの こまかい すじ（あたまは うろこの 羽を 置かず、すじだけ。うなじまで）
      streaks(ctx, [[-25, -5.6], [-21, -9.6], [-14, -9.4], [-8.6, -9.6], [-9, -5.4], [-12, -5.8], [-18, -6.4]], 0.8, 1, 0.1, 'rgba(60,52,34,0.5)', 1312, { width: 0.22, dens: 0.6 });
      // みじかい 白い まゆ（目の 前〜すこし うしろ）と 目を とおる こい 線
      stroke(ctx, [[-24.8, -6.4], [-22.6, -7.2], [-19.4, -7.2], [-17, -6.4]], 'rgba(250,250,248,0.95)', 1.1);
      shape(ctx, [[-25, -4.6], [-22.6, -5.2], [-19.8, -5.4], [-16.6, -5], [-14.6, -4.2], [-16.8, -3.6], [-20, -4], [-22.8, -3.8], [-24.8, -3.6]], '#5a5040', null);
      // せなか: オリーブちゃいろの 羽に こまかい こい しま
      // （こい ふちを はっきり ならべると 魚の うろこに 見えたので、しまは うすく 細く）。
      // うろこの 羽は うなじより うしろだけ（あたままで 置くと 魚の あたまの ように うろこが ならび、てっぺんの 線も でこぼこに なった）
      within(ctx, [[-11, -14], [34, -14], [34, 2], [-5, 2], [-8.4, -5]], () => tiles(ctx, back, 3.2, (x) => 0.2 + x * 0.006, (x, y, i) => (i % 3 ? '#7e7456' : '#776d50'), 'rgba(48,40,26,0.26)', 1313, { w: 0.26, long: 1.2 }));
      shape(ctx, [[-2, 5], [12, 4.4], [24, -2.4], [22, 2.6], [8, 8]], coolShade, null);
    });
    volume(ctx, body, { dark: 0.1, wide: 2.6, light: 0.05 });
    shape(ctx, body, null, edge, 0.45);
    // つばさ（オリーブちゃいろ。三列かざきりに こい しまと うすい ふち。先は しっぽの まんなか くらいで おわる）
    // （つばさの はばを ひろく とると、おおい羽が せなかの 線より 上に 出て こぶに なった）
    const wingS = [-3.6, -0.6];
    const wingT = [25.4, -6.6];
    const W = foldedWing(ctx, wingS, wingT, 7.4, {
      prim: '#3e3a2e', primFringe: 'rgba(160,150,124,0.4)',
      sec: '#5e5640', secFringe: 'rgba(200,188,156,0.6)',
      tert: '#766c50', tertFringe: 'rgba(214,200,164,0.85)',
      edge: 'rgba(48,40,26,0.5)',
    }, { nPrim: 4, nSec: 3, nGreat: 0, nMedian: 0, lesser: false, primProj: 0.14, seed: 1314 });
    // おおい羽: オリーブちゃいろに こい しまと うすい ふち（1まいずつ 大きさを かえて しきつめる）
    // （1まいずつ こい ふちで かこむと、うろこの よろいや まつぼっくりに 見えたので、しまも ふちも うすく 細く）
    within(ctx, W.outline, () => tiles(ctx, [W.A(-0.04, -1), W.A(0.62, -1), W.A(0.62, 0.1), W.A(-0.04, 0.1)], 3.2, W.f.ang + 0.2, (x, y, i) => (i % 3 === 0 ? '#7a7052' : '#80765a'), 'rgba(52,44,28,0.26)', 1315, { w: 0.24, long: 1.25 }));
    within(ctx, W.outline, () => tiles(ctx, [W.A(-0.04, -1), W.A(0.62, -1), W.A(0.62, 0.1), W.A(-0.04, 0.1)], 3.2, W.f.ang + 0.2, 'rgba(0,0,0,0)', 'rgba(222,210,176,0.4)', 1315, { w: 0.18, long: 1.05 }));
    // 目（くらい。白い アイリング）
    birdEye(ctx, -20.6, -4.8, 1.15, { iris: '#120e0a', ring: { color: 'rgba(250,250,248,0.95)', w: 0.4 } });
  },
};

// ---------- オバシギ（なつ羽。ぬれた どろの 上を あるく。真横・左むき） ----------
// もと: ハマシギ（bird11.js）。全長 28cm で ハマシギ（21cm）より ずっと 大きく、むねの あつい ずんぐりした からだに 小さな あたま。
// あたまを 上げて あるく（ハマシギは あたまを 下げて どろを つつく）。つばさの 先は しっぽの 先と 同じ くらい。
// くちばしは くろく、あたまより すこし 長い。ねもとは 太めで まっすぐ、先だけ ほんの すこし 下へ まがる。あしは みじかい くろっぽい はいいろ。
// 色（なつ）: あたま・くびは 白っぽく こまかい こい すじ。むねに くろい まだらが びっしり あつまって 黒っぽい 帯に なる
// （ハマシギは おなかが くろい）。わきに ちらばる くろい「く」の字の もよう。おなか・おしりの 下は 白。
// かたの 羽は あかちゃいろと くろ（見分けポイント）。せなかは くろっぽく 白い ふち、おおい羽は はいいろで うすい ふち
const KNOT_PARTS = [
  { e: [-21.4, -7.6, 5.6, 5.1, 0.1] },
  { c: [-18.4, -5, 4.8, -9.6, -0.6, 8.4], k: 3 },
  { e: [-6.4, 2.6, 11.4, 10.6] },
  { e: [6, 1.4, 21, 11.4, -0.06] },
  { c: [18, -0.4, 7, 31.4, -3, 2] },
  { e: [8, 9.4, 7.4, 4.6] },
];
const greatKnot = {
  group: 'snipe', level: 3, similar: ['dunlin', 'tattler'],
  box: [-42, -15, 38, 27],
  draw(ctx) {
    const edge = '#3a342e';
    const legC = '#3c4044';
    const legE = '#121416';
    const body = blob(KNOT_PARTS, { k: 4.6, step: 0.6 });
    wetMud(ctx, 3, 24.6, 28, { shadow: 0.66 });
    // あし（みじかい くろっぽい はいいろ。あるく とちゅう: てまえは 前へ ふみだし、むこうは うしろで かかとを 上げて ゆびの 先で ける）
    leg(ctx, [9.6, 10], [14.4, 15.2], [17.4, 24], 1.35, '#2c3034', legE, { size: 5.4, rings: 5, tibia: 1.35, toeW: 0.82 });
    leg(ctx, [2.4, 10.6], [5.2, 16], [-2.4, 24.2], 1.4, legC, legE, { size: 6, rings: 5, tibia: 1.35, toeW: 0.86 });
    // しっぽ（はいいろがかった ちゃいろ。つばさの 先に ほとんど かくれる）
    tailFan(ctx, [24, -3], -0.04, 11, 3.4, 3, '#6a6460', 'rgba(36,30,26,0.6)', { fan: 0.06, tip: 0.5 });
    // くちばし（くろ。あたまより すこし 長く、ねもとが 太め。先だけ すこし 下へ）。からだより 先に 描いて ねもとを かおの 羽の 下に かくす
    bill(ctx, [[-25.8, -6.6], [-30.2, -5.8], [-34.4, -5], [-37.8, -4.2], [-39.8, -3.3]], 2.9, 0.9, '#1c1a18', '#080706', { nostril: 0.2, pow: 0.9 });
    shape(ctx, body, lgrad(ctx, -20, -12, 16, 16, ['#ffffff', '#f6f5f2', '#dedcd8']), null);
    // せなかの 下地（くろっぽい はいいろ）
    const back = [[-14.6, -9.6], [-8, -9.4], [2, -10.8], [14, -10.4], [26, -7], [33, -3.6], [28, -1.4], [16, -2.4], [4, -2], [-6, -0.6], [-11, -3.6]];
    patch(ctx, body, back, '#3a3836', 0.6);
    within(ctx, body, () => {
      // あたま・くび: 白っぽい 地に こまかい こい すじ（てっぺん・うなじ・うしろくびは こく つめて、かお・のどは その 半分）。
      // すじが まばらだと あたまが まっ白に 見え、むねの まだらだけが よごれの ように うく（本物は あたま・くびが はいいろに 見える ほど すじが こい）
      // のど・くびの 前も あたまと 同じ すじを 下へ つづけ、むねの まだらへ なだらかに うつす
      // （のどの すぐ 下から まるい 点を ちらすと、名前を かくした 絵の テストで「よごれ」「ひふの ぶつぶつ」に 見えた）
      streaks(ctx, [[-27.6, -8.6], [-24, -12.6], [-17, -12.6], [-12, -9], [-9, -4], [-9.4, 0.6], [-13, 1.8], [-18, 1.2], [-22.6, -1.4], [-26, -4]], 0.8,
        (x, y) => (y < -10.6 ? 1.1 : y > -3 ? 1.15 : 0.8), (x, y) => (y < -10 ? 0.12 : y > -3 ? 1.3 : 1.1), 'rgba(40,36,32,0.6)', 1321,
        { width: 0.24, spread: 0.08, dens: (x, y) => (y < -10.4 ? 1 : y > -3 ? 0.8 : x > -18 ? 0.88 : 0.5) });
      // うすい まゆ と 目先の こい 線
      stroke(ctx, [[-26.8, -9.6], [-23.6, -10.4], [-20, -10]], 'rgba(252,252,250,0.85)', 0.8);
      stroke(ctx, [[-26.6, -7.6], [-23.4, -7.8]], 'rgba(60,54,48,0.5)', 0.7);
      // せなか: くろっぽい 羽に 白っぽい ふち
      fringed(ctx, back, 3.2, (x) => 0.1 + x * 0.004, (x, y, r) => (r() < 0.3 ? '#2a2826' : '#1e1c1b'), (x, y, r) => (r() < 0.5 ? '#b8b4ae' : '#cac6c0'), 1322, { fw: [0.12, 0.2], long: 1.25, spear: 0.35 });
      shape(ctx, [[-2, 10], [14, 9.6], [28, 2], [26, 7], [8, 13]], coolShade, null);
    });
    // むねの くろい まだら（見分けポイント）: のどでは なく むねの 前の りんかくに そった 帯（くびの つけね → おなかの 上。りんかくから 内へ 7 ほど）。
    // 上の はしは のどの すじから つづく たて長の 小さな しずく、むねの まんなかで 大きな まるい 点に なって 前の ふちでは となりと ふれあい、
    // くろい 帯に 見える。うしろ（つばさの ほう）と 下へ むけて 小さく まばらに なる。1つずつ 大きさ・むきを かえる。
    // （点を 大きく かさねて まるい かたまりに し、下に すみいろの もやを しくと、250 の はばで インクの しみ・あぶらの よごれ・きずに 見えた。
    // かどの まるい 黒い 面を 置くと、はった シールや よだれかけに 見える。
    // 同じ 大きさの 小さな 点を のどの すぐ 下から ちらすと、名前を かくした 絵の テストで「よごれ」「ひふの ぶつぶつ」に 見えた）
    within(ctx, body, () => {
      const r = seeded(1323);
      const spots = [];
      for (let k = 0; k < 3400 && spots.length < 190; k++) {
        const y = -1.4 + r() * 14.2;
        const fx = frontX(body, y);
        if (fx == null) continue;
        // りんかくより すこし 外から はじめて、りんかくで 切れる 点も 作る（帯が りんかくまで とどく）
        const x = fx - 0.6 + r() * 8.4;
        // d = りんかくからの ふかさ（0 = 前の ふち、1 = 帯の 内がわの はし）。上下の はしでは 帯を 細く して とじる
        const d = (x - fx) / 7;
        const ty = y < 1.6 ? (y + 1.4) / 3 : y > 9.4 ? (12.8 - y) / 3.4 : 1;
        const keep = (d < 0.45 ? 1 : d < 0.75 ? 0.8 : d < 1 ? 0.36 : 0) * Math.min(1, Math.max(0, ty));
        if (r() > keep) continue;
        const t1 = Math.min(1, Math.max(0, ty));
        const sz = Math.min(1.4, Math.max(0.5, (0.78 + r() * 0.38) * (1.14 - Math.max(0, d) * 0.42) * (0.6 + 0.4 * t1)));
        // 前の ふちの こい ところは となりと ふれあう まで つめ（帯に なる）、内がわは かさならない（白い すきまが のこる）
        if (spots.some(([px, py, ps]) => Math.hypot(px - x, py - y) < (ps + sz) * (d < 0.3 ? 0.7 : d < 0.5 ? 0.84 : 1.02))) continue;
        spots.push([x, y, sz, r(), t1]);
      }
      for (const [x, y, sz, q, t1] of spots) {
        const a = (q - 0.5) * 0.7;
        // まだらは 羽の 先の 少し よこに ひろい まるい 点（1つずつ ふちを すこし ゆがめる）。きりこみの ある 形は インクの しぶきや すすに 見えた。
        // 上の 先を とがらせ たて長に すると、しずくや 雨つぶに 見えた。上の はし（のどの すじに 近い ところ）だけ すこし たて長に して、
        // すじから 点へ なだらかに かわる
        const sx = 0.8 + 0.3 * t1;
        const sy = 1.08 - 0.2 * t1;
        const rq = seeded(Math.floor(q * 1e6));
        const sp = Array.from({ length: 9 }, (_, i) => { const t = (i / 9) * Math.PI * 2; const k = 0.86 + rq() * 0.24; return [Math.cos(t) * k, Math.sin(t) * k]; });
        shape(ctx, sp.map(([u0, v0]) => { const u = u0 * sx; const v = v0 * sy; return [x + (u * Math.cos(a) - v * Math.sin(a)) * sz, y + (u * Math.sin(a) + v * Math.cos(a)) * sz]; }), q < 0.3 ? '#2a2624' : '#141312', null);
      }
      // わき（つばさの 下）の くろい「く」の字（見分けに なる なつ羽の しるし）: まるい 点では なく、前へ とがる 小さな「く」の字を
      // 2列に ふぞろいに ならべ、うしろへ 小さく まばらに する（まるい 点を 白の 上に ならべると、ハエ・よごれ・しずくに 見えた。
      // 「V」を 上むきに すると とおくを とぶ 鳥の マークに 見えるので、前むきの「く」に する）
      const rc = seeded(1327);
      for (const [x, y] of [[-0.8, 4.2], [4.4, 5.8], [9.2, 3.9], [15.8, 5.4], [21.6, 4.2], [1.4, 8.8], [7.2, 9.8], [12.8, 8.2], [19.2, 8.6], [-2.6, 11.2]]) {
        const s = 1.12 - (x / 22) * 0.4 + (rc() - 0.5) * 0.2;
        const jx = x + (rc() - 0.5) * 1.2;
        const jy = y + (rc() - 0.5) * 0.8;
        const a = -0.2 + (rc() - 0.5) * 0.8;
        // op = ひらきかた（1つずつ かえる。そろえると 同じ 記号の 列に 見える）
        const op = 0.7 + rc() * 0.55;
        const P = (u, v) => [jx + (u * Math.cos(a) - v * op * Math.sin(a)) * s, jy + (u * Math.sin(a) + v * op * Math.cos(a)) * s];
        // 羽の 先の もようなので、前の かどを 太く、うでの 先へ すこし 細る 矢じりの 形を 1つの 面で ぬる。
        // うでの 長さと 太さは 上と 下・1つずつで かえる
        // （同じ 太さの 線で 同じ 形を ならべると、印刷した「<」の 記号の 列に 見え、かどに まるい 点を たすと 玉の ついた 記号に なった。
        // うでの 先を 針の ように 細く すると とげや チェックの 印に 見えた）
        const u1 = 0.78 + rc() * 0.34;
        const u2 = 0.6 + rc() * 0.32;
        const v1 = 0.88 + rc() * 0.2;
        const v2 = 0.7 + rc() * 0.18;
        const t = 0.48 + rc() * 0.12;
        const col = rc() < 0.3 ? 'rgba(46,42,39,0.9)' : 'rgba(26,24,22,0.92)';
        // うでの 先の 4点は かど（なめらかに つなぐと 先が くるりと まるまって、かぎや コンマに 見えた）
        const C = (p) => [...p, 1];
        shape(ctx, [C(P(u1, -v1)), P(0.02, -0.6), P(-0.7, 0), P(0.04, 0.52), C(P(u2, v2)),
          C(P(u2 - 0.04, v2 - t)), P(0.36, 0.16), C(P(0.12 + t * 0.3, 0)), P(0.36, -0.2), C(P(u1 - 0.04, -v1 + t))], col, null);
      }
    });
    volume(ctx, body, { dark: 0.1, wide: 2.8, light: 0.06 });
    shape(ctx, body, null, edge, 0.45);
    // つばさ（三列かざきりは くろっぽく 白っぽい ふち。初列かざきりの 先は しっぽの 先と 同じ くらい）
    const W = foldedWing(ctx, [-4, 0.6], [35.4, -2.2], 10.6, {
      prim: '#242220', primFringe: 'rgba(160,154,146,0.45)',
      sec: '#55504a', secFringe: 'rgba(214,208,198,0.7)',
      tert: '#2c2826', tertFringe: 'rgba(214,208,198,0.85)',
      edge: 'rgba(30,26,22,0.55)',
    }, { nPrim: 4, nSec: 3, nGreat: 0, nMedian: 0, lesser: false, primProj: 0.18, seed: 1324 });
    // おおい羽（はいいろに うすい ふち）
    within(ctx, W.outline, () => fringed(ctx, [[-5, 1.6], [-3, -5], [10, -7], [20, -5.4], [20, 0.6], [6, 2.4]], 3, -0.12, (x, y, r) => (r() < 0.5 ? '#7a7670' : '#706c66'), 'rgba(226,222,214,0.95)', 1325, { fw: [0.1, 0.16], long: 1.2, spear: 0.1 }));
    // かたの 羽（見分けポイント）: あかちゃいろの 羽に くろい やりの 形の まんなか。つばさの 前 半分の 上に かかる。
    // あかちゃいろの ふちを ひろく、くろい まんなかを 細く とがらせて、250 の はばでも かたに あかちゃいろの 面が 見える ように する
    // （ふちが 細いと、くろい 羽を かこむ オレンジの 輪が ならんで ドーナツの くさりに 見えた）
    // （かたの 羽を つばさの ほとんどに ひろげて あかるい オレンジに すると、250 の はばで せなかが オレンジに 見え、ハマシギと 同じに なった。
    // そこで あかちゃいろを こく して かたの 上 半分に とどめ、下に はいいろの おおい羽の 帯を のこす。4わりは くろい まんなかに 細い あかちゃいろの ふち）
    within(ctx, body, () => fringed(ctx, [[0, -5.4], [3, -8.8], [12, -9.4], [20, -7.8], [21, -5.4], [14, -4], [6, -3.4], [1, -3.6]], 3.4, 0.1,
      (x, y, r) => (r() < 0.25 ? '#3a2416' : '#1a1410'), (x, y, r) => ['#a4552a', '#9a4c26', '#b0602e', '#a85a2c'][Math.floor(r() * 4)], 1326, { fw: [0.15, 0.42], size: [0.9, 1.3], long: 1.3, spear: 0.55 }));
    birdEye(ctx, -22, -8.2, 1.2, { iris: '#140e0a' });
  },
};

// ---------- タシギ（おとな。たんぼや 草の はえた 水べの どろに かがむ。真横・左むき） ----------
// もと: チュウシャクシギ・オオソリハシシギ（bird11.js）。全長 27cm（くちばし 6.5cm を ふくむ）。からだは まるく ずんぐり、くびは みじかく 太い。
// あしは みじかい くすんだ きみどりで、ひざを まげて ひくく かがむ（チュウシャクシギの ような 長い あしで 立たない）。
// くちばしは とても 長く まっすぐ（あたまの 2.4ばい）で、ななめ 下へ むける。目は あたまの 高く うしろ寄りに ある。
// 色: あたまに こい ちゃいろと クリームいろの たての しま（てっぺんの まんなかに クリームの 線、その 両がわに こい 線、
// クリームの まゆ、目を とおる こい 線、ほおの こい 線）。せなかは こい ちゃいろに クリームいろの 太い たての すじ（2本）。
// くび・むねは きつね色に こい すじ、わきは ちゃいろの よこじま、おなかは 白。しっぽは みじかく 先に あかちゃいろの 帯
const SNIPE_PARTS = [
  { e: [-16.6, -9.6, 6.6, 6, -0.08] },
  // かおの 前を くちばしの ねもとへ すこし すぼめる（まるい あたまの まんなかから くちばしが 出ると、名前を かくした 絵の テストで
  // 「かおに ささった 棒・はし」に 見えた。ひたいと あごの 羽が くちばしの ねもとを つつむ 形に する）
  { e: [-21.4, -7.8, 3.6, 2.8, 0.48] },
  { c: [-13.6, -6, 5.6, -5, -0.6, 9.2], k: 3.4 },
  { e: [-3.6, 3.4, 10.8, 10] },
  { e: [7, 2.4, 17, 11.4, -0.04] },
  { c: [17, 0.4, 7, 29, -0.8, 2.6] },
  { e: [6, 10.4, 7, 4] },
];
const commonSnipe = {
  group: 'snipe', level: 3, similar: ['whimbrel', 'godwit'],
  box: [-50, -17, 36, 24],
  draw(ctx) {
    const edge = '#3a2c1c';
    const legC = '#9a9e6a';
    const legE = '#40421e';
    const cream = '#ecd9a4';
    const dark = '#2e2216';
    const body = blob(SNIPE_PARTS, { k: 4.6, step: 0.6 });
    // ぬれた どろは うすい かげと ほそい 線だけ（水べの 草を 2むら 置くと、ゲームの かげで とりの 両がわに こい ほうきや フォークが 立った）
    wetMud(ctx, 2, 22.2, 24, { shadow: 0.7 });
    // あし（みじかい くすんだ きみどり。ひざ（かかと）を まげて かがむ。むこうは 半歩 うしろ・くらい 色）
    leg(ctx, [8.4, 11], [13.4, 15.6], [10.4, 21.6], 1.3, '#868a58', legE, { size: 6.4, rings: 4, tibia: 1.4, toeW: 0.8, line: 'rgba(60,60,20,0.35)' });
    leg(ctx, [2.4, 11.6], [7, 16.2], [2.6, 21.8], 1.35, legC, legE, { size: 6.8, rings: 4, tibia: 1.4, toeW: 0.84, line: 'rgba(60,60,20,0.35)' });
    // しっぽ（みじかい。先に あかちゃいろの 帯と うすい 先）
    tailFan(ctx, [22, -1.6], 0.08, 10, 3.4, 3, '#5a4430', 'rgba(40,28,16,0.6)', { fan: 0.08, tip: 0.6, bands: [[0.6, 0.86, '#b2602c']], tipCol: '#e6d6b0', tipLen: 0.1 });
    // くちばし（とても 長く まっすぐ。ななめ 下 28°。ねもとは はいいろがかった ちゃいろ、先は くろっぽく、先は すこし ふくらんで まるい）。
    // からだより 先に 描いて ねもとを かおの 羽の 下に かくす
    // （ねもとを ふかく して、色は ねもとの かおに 近い ちゃいろから 先の くろっぽい 色へ なだらかに。同じ 太さで 先だけ くろいと えんぴつに 見える）
    // ねもとの 色は かおの クリームに 近い ピンクがかった はだいろ（本物も ねもとは ピンクっぽい ちゃいろ）。木の えだの ような
    // くすんだ ちゃいろで ねもとから 先まで ぬると、名前を かくした 絵の テストで「えだを くわえて いる」と 見えた。
    // ねもとを かおの 高さの 3ぶんの 1 ほどに ふかく して すぐ 細らせ、くちばしが かおから 生えて いる ように する。
    // 長さは あたまの 2.2ばい（長すぎると くわえた 棒に 見える）。くろっぽいのは 先の 3わり だけ
    // （つやの 白い 線と まっくろな ふちで ぬると、ぬりの はしに 見えた。つやを けし、ふちは こげちゃ。上の くちばしに そって
    //  はなの みぞの ほそい すじ、先の ふくらみに 小さな くぼみの 点を 入れて、生きた くちばしに する）
    const line = [[-21.4, -7.6], [-29.6, -3.33], [-37.6, 0.84], [-44, 4.17], [-48.4, 6.46]];
    // ふかさは ねもとの 3ぶんの 1で すばやく 細り、そこから 先までは ほぼ 同じ 太さで、先は まるく すこし ふくらむ
    // （先まで 同じ ちょうしで 細く とがらせると はしの 形に なる）
    const BL = bill(ctx, line, 4.8, 2.1, billGrad(ctx, line[0], line[4], ['#c4a692', '#b09482', '#8c7464', '#4e4034', '#342a22']), 'rgba(74,52,36,0.95)',
      { lower: billGrad(ctx, line[0], line[4], ['#dcc0a8', '#c4a892', '#98826e', '#4e4034', '#342a22']), nostril: 0.07, up: 0.54, pow: 0.42, shine: false });
    stroke(ctx, BL.U.slice(1, 12).map(([x, y], i) => [x + (BL.c[i + 1][0] - x) * 0.4, y + (BL.c[i + 1][1] - y) * 0.4]), 'rgba(70,48,32,0.4)', 0.24);
    dots(ctx, [[-45.4, 4.2], [-46.2, 4.7], [-45.9, 5.3], [-46.9, 5.4], [-44.8, 4.8], [-47.2, 6]], 0.13, 'rgba(20,14,10,0.35)');
    shape(ctx, body, lgrad(ctx, -20, -14, 16, 16, ['#f2e4c2', '#e4d0a4', '#c8b088']), null);
    // おなか（白）
    patch(ctx, body, [[-4, 9.6], [6, 8.4], [16, 9], [22, 7], [20, 14], [6, 16], [-6, 14]], '#f8f6f0', 1.6);
    // せなかの 下地（こい ちゃいろ）
    const back = [[-12, -8], [-4, -9.2], [8, -9.4], [20, -6.6], [28, -2.4], [24, 0.6], [12, -0.4], [0, -0.6], [-8, -3]];
    patch(ctx, body, back, dark, 0.6);
    within(ctx, body, () => {
      // くび・むねの こい すじ（きつね色の 地に。みじかく 下ほど まばら。長い すじを びっしり ならべると 毛や 雨に 見えた）
      streaks(ctx, [[-22, -4], [-12, -6], [-6, -4], [-2, 4], [-6, 10], [-14, 9], [-20, 4]], 1.1, 0.95, (x) => 1.2 - x * 0.015, 'rgba(70,46,24,0.5)', 1331, { width: 0.34, spread: 0.1, dens: (x, y) => 0.7 - Math.max(0, y - 3) * 0.08 });
      // わきの ちゃいろの よこじま: からだの まるみに そった 列に、みじかい 弧を 長さと 間を ふぞろいに ならべる（下の 白い おなかへ うすれる）。
      // 1本ずつ ばらばらに 置くと うかんだ まゆげや ぬいめに 見えた
      const r = seeded(1332);
      // 白い おなかの 上の ふちで 止める（おなかは 白い まま）
      within(ctx, [[-6, 1], [28, -3], [28, 6], [22, 6.4], [16, 8.4], [6, 7.8], [-4, 9]], () => {
      for (let y = 3.2; y < 13; y += 1.5 + r() * 0.4) {
        let x = -3 + r() * 2;
        const fade = Math.max(0, 1 - (y - 3) / 9.5);
        while (x < 25) {
          const l = 1.4 + r() * 1.3;
          const yy = y + (x - 8) * (x - 8) * 0.004 - Math.max(0, x - 14) * 0.3 + (r() - 0.5) * 0.3;
          if (r() < 0.8) stroke(ctx, [[x, yy], [x + l * 0.5, yy + 0.4], [x + l, yy + 0.05]], `rgba(84,56,30,${(0.58 * fade).toFixed(2)})`, 0.46);
          x += l + 0.5 + r() * 0.8;
        }
      }
      });
      // せなか: こい ちゃいろの 羽に あかちゃいろの ふち
      fringed(ctx, back, 3.2, (x) => 0.12 + x * 0.004, (x, y, r) => (r() < 0.3 ? '#3a2a1a' : dark), (x, y, r) => (r() < 0.5 ? '#74492a' : '#663f22'), 1333, { fw: [0.12, 0.2], long: 1.3, spear: 0.4 });
      // せなかの クリームいろの 太い たての すじ（2本。うなじから こしへ、からだの まるみに そって）。1本は とちゅうで 羽の 先の きれめで とぎれる
      // すじは かた羽の 外の ふちの クリームが ならんだ もの: 下の ふちを 羽の 先の ふぞろいな 弧に する（まっすぐな ふちだと はった テープに 見えた）
      for (const [x0, x1, yt, w, seed] of [[-9.6, 25, (x) => -8.6 + (x + 9.6) * (x + 9.6) * 0.0016 + Math.max(0, x - 8) * 0.2, 1.9, 1337], [-6.6, 18.6, (x) => -4.8 + Math.max(0, x - 6) * 0.14, 1.7, 1338]]) {
        const low = featherEdge(x0 + 1.4, x1 - 1, (x) => yt(x) + w, 0.55, seed, { step: 3 }).reverse();
        shape(ctx, [[x0, yt(x0) + w * 0.6, 1], ...resample([[x0 + 1.4, yt(x0 + 1.4)], [(x0 + x1) / 2, yt((x0 + x1) / 2)], [x1 - 1, yt(x1 - 1)]], 8), [x1, yt(x1) + w * 0.5, 1], ...low], cream, null);
      }
    });
    // あたまの しま（見分けポイント）: 上から クリーム（てっぺんの まんなか）→ こい ちゃいろ → クリームの まゆ → 目を とおる こい 線 → ほおの こい 線。
    // しまは あたまの まるみに そって うしろへ ながれ、うなじで せなかの こい 色に とける。250 の はばでも 帯に 見える 太さ
    // こい てっぺん（目の 上で 止めて、その 下に クリームの まゆを のこす）
    patch(ctx, body, [[-23.6, -11], [-21.6, -15.2], [-16.4, -17], [-10.6, -15.6], [-7.6, -11.6], [-10.6, -13], [-14.6, -14.2], [-18.4, -13.8], [-21.6, -12.4]], dark, 0.25);
    within(ctx, body, () => {
      stroke(ctx, [[-21.6, -15.4], [-17.6, -16.6], [-13, -16.2], [-9.6, -14.4]], 'rgba(236,217,164,0.95)', 1.1);
      // 目先の こい 線: くちばしの ねもとから 目まで のぼり、目の すぐ うしろで おわる（目は この 線の 上の はし。まゆは 地の クリームを のこす）
      // （くちばしの ねもとの 上の はしまで とどかせる。とちゅうで 切れると くちばしが かおと べつの ものに 見える）
      shape(ctx, [[-25.6, -8.4], [-23, -9.8], [-20.6, -10.8], [-17.6, -11.8], [-15, -12.8], [-12.6, -12.6], [-12.2, -11.2], [-14.6, -10.6], [-17.6, -9.6], [-20.6, -8.6], [-23.4, -7.6], [-25.4, -7.2]], dark, null);
      // ほおの こい 線（口の はしから 目の 下を うしろへ）
      shape(ctx, [[-23, -5.8], [-21, -6.2], [-18, -6.8], [-14.6, -7.4], [-11.6, -6.8], [-13.6, -5.6], [-17.4, -5], [-20.4, -4.6], [-22.6, -4.8]], 'rgba(60,40,22,0.85)', null);
      // 口の 線を かおの 羽の 中へ すこし のばす（くちばしの 合わせめが 口の はしに つながる）
      stroke(ctx, [[-25.4, -6], [-23.4, -6.8], [-21.8, -7.2]], 'rgba(60,40,24,0.55)', 0.3);
    });
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.06 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ（おおい羽・三列かざきりは ちゃいろに こい よこじまと きつね色の ふち。先は しっぽの つけね くらい）
    const W = foldedWing(ctx, [-3, 0.6], [26, 0.4], 9.4, {
      prim: '#2e2418', primFringe: 'rgba(170,150,116,0.45)',
      sec: '#5a4430', secFringe: 'rgba(222,200,156,0.7)',
      tert: '#6a5034', tertFringe: 'rgba(232,212,166,0.9)',
      edge: 'rgba(40,28,16,0.55)',
    }, { nPrim: 3, nSec: 3, nGreat: 0, nMedian: 0, lesser: false, primProj: 0.1, seed: 1334 });
    // 三列かざきり・おおい羽の こい よこじま（羽の ならびに そって ふぞろいに）
    within(ctx, W.outline, () => {
      fringed(ctx, [[-3, 1], [-1, -6], [12, -7.6], [22, -5], [24, -1], [10, 1.6]], 3, 0.08, (x, y, r) => (r() < 0.5 ? '#664c32' : '#5a422a'), (x, y, r) => (r() < 0.5 ? '#d8bc88' : '#cdb07c'), 1335, { fw: [0.12, 0.2], long: 1.3, spear: 0.2 });
      const r = seeded(1336);
      for (let k = 0; k < 22; k++) {
        const x = -1 + r() * 25;
        const y = -6 + r() * 7;
        stroke(ctx, [[x, y], [x + 0.6, y + 1.1], [x + 0.4, y + 2]], 'rgba(40,28,16,0.55)', 0.42);
      }
    });
    // かたの 羽の 外の ふちの クリームいろ（つばさの 上に かかる 3本目の すじ）
    within(ctx, body, () => shape(ctx, [[-2, -0.4, 1], [6, -1.4], [14, -1.2], [20.6, 0, 1], [14, 0.4], [6, 0.4]], cream, null));
    // 目（大きく くらい。あたまの 高く うしろ寄り）
    birdEye(ctx, -14.4, -12, 1.3, { iris: '#140e0a' });
  },
};

// ---------- ホウロクシギ（おとな。ぬれた どろを あるき、くちばしの 先で どろを さぐる。真横・左むき） ----------
// もと: ダイシャクシギ（bird8.js）の からだ・あし と チュウシャクシギ（bird11.js）の きりこみの ある 羽。全長 62cm で 日本に くる シギで いちばん 大きい。
// くちばしは あたまの 3ばい ほどで、先まで 同じ ちょうしで 大きく 下へ まがる（この ずかんの シギで いちばん 長い）。
// ダイシャクシギと 同じ 立った 絵に すると かげが 同じに なるので、からだを 前へ かたむけ、くびを 前下へ のばし、
// 下へ まがった くちばしの 先を どろに とどかせて あるく すがたに した（てまえの あしを 前へ、むこうの あしは うしろで かかとが うく）。
// 色: ぜんしんが あたたかい きつね色がかった ちゃいろ（ダイシャクシギより こく ちゃいろっぽい）。おなか・おしりの 下も 白く ならず、
// くびから むね・おなか・わき・おしりの 下まで こい ちゃいろの すじが つづく（ダイシャクシギは おなかと おしりの 下が 白）。
// せなか・つばさは こい ちゃいろの 羽に きつね色の きりこみ。のどは 白っぽく、うすい まゆ。くちばしは くらく 下の ねもとが ピンクがかる。
// あしは あおみの ある はいいろ。しっぽは ちゃいろに こい しま
// （せなかを たいらに して おしりを 高く すると、つくえや 丸太に 見えたので、せなかは かたから おしりへ ゆるく 下がる 弧に した）
const FECURLEW_PARTS = [
  // あたまは まるく（小さく ほそい あたまに くびの ふくらみが つくと ヘビや トカゲの あたまに 見えた）。のどの 下に くぼみを 作らない
  // （ダイシャクシギ（7.8）より 小さく する: あたまが 大きいと くちばしが みじかく 見える。くちばしは ダイシャクシギより 長いのが この 種の しるし）
  { e: [-37.2, 4.3, 7.4, 6.6, -0.22] },
  { c: [-33, 3, 6.2, -21, -3.4, 7.8], k: 4.6 },
  { e: [-11, 3.4, 12.8, 12.2] },
  { e: [7, -0.6, 27, 13, -0.07] },
  { c: [24, -3, 8, 42, -4.4, 3] },
  // おなか: むねから あしの つけねまで 1つの ゆるい 弧で つなぐ（小さく すると あしの 前に だんが できた）
  { e: [3.4, 9.8, 10, 5.2] },
];
const farEasternCurlew = {
  group: 'snipe', level: 3, similar: ['curlew', 'whimbrel'],
  box: [-78, -24, 48, 46],
  draw(ctx) {
    const edge = '#40301e';
    const legC = '#8496a8';
    const legE = '#3a4656';
    const notch = 'rgba(222,190,140,0.92)';
    const body = blob(FECURLEW_PARTS, { k: 5, step: 0.9 });
    // ぬれた どろは うすい かげと ほそい 線だけ。くちばしの 先の 下に 小さな わを 描くと、ゲームの かげで くちばしの 下に うかぶ
    // くろい「にっこり」の 線に なったので 描かない（カニや 石も 置かない）
    wetMud(ctx, 4, 42.4, 34, { shadow: 0.62 });
    // あし（あおみの ある はいいろ。てまえの あしを 前へ ふみだし、むこうの あしは うしろで かかとが うく）
    leg(ctx, [10, 9], [17.4, 24.4], [20.6, 41.8], 2.1, '#6e7e8e', legE, { size: 8, rings: 7, tibia: 1.5 });
    leg(ctx, [1.6, 10], [4.4, 25.4], [-6.4, 42], 2.2, legC, legE, { size: 8.6, rings: 7, tibia: 1.5 });
    // しっぽ（ちゃいろに うすい こい しま。白い こしは ない）。からだから 3 ほど 出して 先を ほそく まるく
    // （長く 出して 先を 四角く し、こい しまを はっきり つけると、おしりに しまの 棒が ささった ように 見えた）
    tailFan(ctx, [34, -5.4], -0.02, 11.6, 4, 3, '#a68660', 'rgba(60,44,26,0.6)', { fan: 0.05, tip: 0.4, bands: [[0.3, 0.42, 'rgba(90,68,48,0.45)'], [0.56, 0.68, 'rgba(90,68,48,0.45)'], [0.8, 0.9, 'rgba(90,68,48,0.4)']] });
    // くちばし（あたまの 3ばい いじょう。この セットの シギで いちばん 長い: ダイシャクシギ（43）より 長い 46。
    // 先まで 同じ ちょうしで 下へ まがり、先は 前下（70ど）を むいて どろに とどく。くらく、下の ねもとは ピンクがかる）。
    // （下へ 深く まげて 長さを かせぐと、先が あしの ほうへ もどって かぎに 見えた。前へ のばして まがりかたを そろえる）
    // まがりは ねもと（前下 24ど）から 先（前下 57ど）まで 同じ ちょうしの 1つの 弧。先を ほぼ 真下へ むけて どろに つけると、
    // 名前を かくした 絵の テストで「かぎ」「まがった ストロー」に 見えたので、先は どろの 上で 前下を むかせる。
    // ねもとは ふかく（かおの 高さの 3ぶんの 1 いじょう）、先へ なだらかに 細らせる（同じ 太さの くだに しない）。
    // 色も ねもとの ピンク（下の くちばし）と ちゃいろ（上の くちばし）から 先の くろっぽい 色へ ゆっくり かえ、上に つやを とおす
    // からだより 先に 描いて、ねもとを かおの 羽の 下に かくす
    const line = [[-42, 7.6], [-47.2, 10.1], [-52.1, 13], [-56.9, 16.3], [-61.4, 19.9], [-65.6, 23.8], [-69.5, 28], [-73.1, 32.4], [-76.4, 37.2]];
    bill(ctx, line, 5, 1.05, billGrad(ctx, line[0], line[8], ['#5c4838', '#3e3228', '#2c241c', '#221a14']), '#1c1612',
      { lower: billGrad(ctx, line[0], line[8], ['#dca494', '#c88e7e', '#8c6656', '#3a2e24', '#261e18']), nostril: 0.07, up: 0.55, n: 28, pow: 0.7 });
    // からだ: 下地は あたたかい きつね色がかった ちゃいろ（おなか・おしりの 下も 同じ 色で、白く しない）
    shape(ctx, body, lgrad(ctx, -30, -20, 24, 20, ['#d6b68a', '#c4a272', '#a8865c']), null);
    // せなかの 下地（こい ちゃいろ）
    const back = [[-22, -7], [-10, -12.6], [6, -15], [24, -13.4], [40, -9], [46, -4], [30, -0.6], [14, -0.4], [-2, -1.4], [-14, -0.4]];
    patch(ctx, body, back, '#4e3a26', 1);
    within(ctx, body, () => {
      // のどの 白っぽい ところ と うすい まゆ
      // （大きく こく すると、口から たれた よだれに 見えた）
      shape(ctx, ell(-39.2, 9.2, 2.2, 1.3, 14, -0.4), 'rgba(242,230,206,0.45)', null);
      stroke(ctx, [[-43.2, 1], [-39.6, -0.6], [-35.4, -0.8]], 'rgba(240,224,190,0.7)', 0.9);
      // あたま・くび・むね・おなか・わき・おしりの 下: こい ちゃいろの たての すじ。
      // おなかと おしりの 下も すじを つづける（見分けポイント。すこし まばらに、みじかく）。羽の ながれに そって ほぼ 平行
      // すじの むきは 羽の ながれ: あたま・くびでは くびに そって（くちばし → うなじ）、むねでは 下へ、わき・おなかでは うしろ下へ。
      // （くびを よこぎる むきに すると ひっかき傷や 雨に 見えた）。むきは なめらかに かえる（2つの ところで ぱっと かえると、
      // その さかいに たての ぬいめが できた）
      const ease = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const flow = (x) => -0.4 + 1.65 * ease(x, -32, -14) - 0.75 * ease(x, -10, 6);
      streaks(ctx, [[-46, 0], [-36, -4], [-24, -6], [-12, -4], [-2, 2], [10, 4], [30, -2], [46, -6], [44, 4], [26, 12], [8, 16], [-10, 18], [-24, 12], [-36, 12], [-44, 10]], 1.05, (x) => (x < -22 ? 1.2 : 1.3), flow, 'rgba(78,54,30,0.56)', 1341,
        { width: 0.3, spread: 0.1, dens: (x, y) => (x < -30 ? 0.5 : x < -6 ? 0.7 : 0.46) });
      // せなか: こい ちゃいろの 羽の ふちに きつね色の きりこみ（羽の 先の ほうの 両がわの ふちに 小さな 点が 対に ならぶ）
      notchedTiles(ctx, back, 5, (x) => 0.1 + x * 0.004, (x, y, i) => (i % 3 ? '#4a3622' : '#58422c'), 'rgba(190,156,112,0.55)', '#30241a', notch, 1342, { w: 0.42, long: 1.15 });
    });
    volume(ctx, body, { dark: 0.1, wide: 3.8, light: 0.06 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ: こい ちゃいろの 羽に きつね色の きりこみ
    foldedWing(ctx, [-12, 1.6], [38.6, 0], 12.2, {
      prim: '#2e241a', primFringe: 'rgba(170,150,116,0.55)',
      sec: '#4e3e2a', secFringe: 'rgba(222,196,150,0.8)',
      tert: '#5a4630', tertFringe: 'rgba(230,204,158,0.9)',
      edge: 'rgba(40,28,16,0.55)',
    }, { nPrim: 3, nSec: 3, nGreat: 0, nMedian: 0, lesser: false, primProj: 0.14, seed: 1343 });
    within(ctx, body, () => notchedTiles(ctx, [[-14, -4], [4, -8], [14, -4.6], [12, 5], [-10, 5]], 5.2, 0.16, (x, y, i) => (i % 2 ? '#5a4630' : '#4e3d2a'), 'rgba(190,156,112,0.55)', '#33271a', notch, 1344, { w: 0.42, long: 1.15 }));
    birdEye(ctx, -38.4, 1.6, 1.55, { iris: '#1e140c' });
  },
};

// ---------- ソリハシセイタカシギ（おとな。あさい 水に 立つ。真横・左むき） ----------
// もと: セイタカシギ（bird5.js）の 立ちかたと アオアシシギ（bird11.js）の 水に 立つ あし。全長 43cm で セイタカシギ（37cm）より 大きく、
// くびは 太く 長め、からだは 水平。あしは 長いが セイタカシギ ほどの 竹馬には しない。
// くちばしは 細く くろく、ねもとから 先まで ずっと 上へ そる（見分けポイント。セイタカシギは まっすぐ）。あたまの 1.8ばい。
// 色: 白い からだに、おでこ（くちばしの すぐ 上）から あたまの てっぺん・うしろくびまで くろい ぼうし。
// たたんだ つばさに くろい 帯が 3本: かたの 羽の すじ（つばさの 上の ふち）・おおい羽の 帯・初列かざきり（つばさの 先）。
// のこりは 白（セイタカシギは せなか・つばさが ぜんぶ くろい）。あしは あおみの ある はいいろ（セイタカシギは ピンク）。目は くらい あかちゃいろ
const AVOCET_PARTS = [
  { e: [-21.4, -27.4, 6.2, 5.4, -0.05] },
  { c: [-19.4, -23.6, 3.6, -15.6, -14, 4], k: 2.4 },
  { c: [-15.6, -14, 4, -9.6, -3, 6.6], k: 3 },
  { e: [4, -0.6, 21, 9.4, 0.05] },
  // むね: くびの 前の 線から なめらかに ふくらむ（とけあう はばが せまいと、のどと むねの さかいに かどが できて くびが おれて 見えた）
  { e: [-5.6, 1.4, 9.4, 8.2], k: 7 },
  { c: [15, 0, 6.4, 31, 1.4, 2.2] },
  { e: [6, 6.4, 6, 3.6] },
];
const avocet = {
  group: 'stilt', level: 3, similar: ['sandpiper', 'oystercatcher'],
  box: [-48, -35, 38, 48],
  draw(ctx) {
    const black = '#151618';
    const legC = '#7f9bb2';
    const legE = '#34465a';
    const body = blob(AVOCET_PARTS, { k: 3.6, step: 0.6 });
    // 長い あし（あおみの ある はいいろ。すね → かかとの ふし → ふしょ。水の 下は 水の 色を まぜた うすい 色で、むこうの あしから）
    const WL = 39;
    for (const [hip, heel, foot, col] of [[[9.6, 6], [14.4, 23.6], [13.4, 45], '#6c879e'], [[3.6, 6.6], [7.4, 24.2], [1.6, 45.4], legC]]) {
      const f = frame(heel, foot);
      const at = (y) => f.at(((y - heel[1]) / (foot[1] - heel[1])) * f.L, 0);
      leg(ctx, hip, heel, at(WL), 1.55, col, legE, { size: 0, rings: 8, tibia: 1.3, line: 'rgba(30,44,60,0.3)' });
      shank(ctx, at(WL), foot, 1.5, 1.4, inWater(col, 0.55), inWater(legE, 0.6), { rings: 0 });
      groundFoot(ctx, foot[0], foot[1] + 0.4, 7.4, inWater(col, 0.55), inWater(legE, 0.6), { w: 1, claw: inWater('#202830', 0.62), hallux: false });
    }
    waterLine(ctx, -24, 30, WL, [[2.2, 2.2], [13.5, 2.1]]);
    // しっぽ（白。みじかく、つばさの 先に かくれる）
    tailFan(ctx, [22, 1.4], 0.08, 10, 3.6, 3, '#eef1f4', 'rgba(90,100,114,0.55)', { fan: 0.08, tip: 0.6 });
    // くちばし（細く くろく、ねもとから 先まで 上へ そる）。からだより 先に 描いて、ねもとを かおの 羽の 下に かくす。
    // 先は 細く するが 針に しない（シギの くちばしの 先は まるい）。
    // そりは ねもとから 先まで 同じ まがりかたの 1つの 弧（ねもとを すこし 下げてから 先で 上へ はねると、まんなかが たるんで
    // 名前を かくした 絵の テストで「おれた・まがった くちばし」に 見えた）。ねもとは ふかく、先へ むけて なだらかに 細る
    const line = [[-26.2, -26.2], [-29.7, -26.4], [-33.1, -27.1], [-36.4, -28.3], [-39.5, -29.8], [-42.4, -31.8], [-45, -34.2]];
    bill(ctx, line, 2.5, 0.55, '#18181a', '#060607', { nostril: 0.12, up: 0.5, pow: 0.75, n: 22 });
    const bodyFill = lgrad(ctx, -20, -30, 14, 10, ['#ffffff', '#f6f7f9', '#dde3ea']);
    shape(ctx, body, bodyFill, null);
    patch(ctx, body, [[-8, 4], [6, 6], [20, 5], [28, 6], [8, 11], [-6, 9]], 'rgba(132,150,178,0.3)', 2.4);
    // くろい ぼうし: おでこ（くちばしの すぐ 上）→ あたまの てっぺん → うしろくび → くびの つけね。下の ふちは 目の すぐ 下を とおる
    // うしろくびの くろは くびの うしろの りんかくに そって せなかの はじまりまで おり、そこで 細く おわる
    // （くびの まんなかを むねの よこへ おろすと、くびの つけねで 白に かこまれた くろい すじに なった）
    patch(ctx, body, [[-27.6, -27.6], [-26.4, -31.6], [-21.4, -33.6], [-16.4, -31.6], [-14, -26.4], [-12.2, -20], [-9, -14.6], [-6, -12.4], [-3.4, -11.4], [-5, -9.2, 1],
      [-8, -9.6], [-11.2, -11.8], [-13.6, -15], [-15.4, -19], [-16.8, -21], [-18.8, -25.4], [-21.4, -26.4], [-24.4, -26.4], [-27, -26.4]], black, 0.35);
    within(ctx, body, () => {
      furFlow(ctx, [[-26, -30], [-20, -33], [-15, -28], [-10, -15], [-6, -12], [-12, -12], [-17, -22], [-22, -28]], 30, 1.4, 1.1, 'rgba(110,116,128,0.25)', 1351, 0.22);
      furFlow(ctx, [[-14, -6], [6, -2], [20, 2], [16, 8], [-8, 8]], 40, 2.2, 0.4, 'rgba(150,160,176,0.26)', 1352, 0.24);
    });
    volume(ctx, body, { dark: 0.11, wide: 2.8, light: 0.04 });
    shape(ctx, body, null, '#5a6470', 0.5);
    // つばさ: 初列かざきりは くろ（つばさの 先の 帯）。おおい羽・三列かざきりは 白。
    // 白い おおい羽は 1まいずつ 描かない。次列・三列かざきりは からだと 同じ グラデーションで ぬって からだに なじませる
    // （白い 羽 1まいずつに 色と ふちを つけると、からだの かげより 白い 羽が くろい 帯の 上・あいだ・下から
    // 白い カプセルの ように のぞき、せなかに はった 白い くすりや ばんそうこうに 見えた。すける 白に すると
    // 下の くろい 初列かざきりが はいいろに すけて、帯の うしろに よごれが できた）。
    // 羽の 重なりは あとで うすい 羽の 先の 弧を 4本 ひくだけに する
    foldedWing(ctx, [-5.4, -1.6], [34, 1.6], 9.4, {
      prim: '#141517', primFringe: 'rgba(110,116,124,0.4)',
      sec: bodyFill, secFringe: 'rgba(150,162,178,0.1)',
      tert: bodyFill, tertFringe: 'rgba(150,162,178,0.1)',
      edge: 'rgba(70,80,94,0.12)',
      // 小おおい羽は 描かない（白い 地に うすい うろこの 円が のり、うしろくびの くろい すじの 先に かさなって、かたに ゴルフボールや わたを のせた ように 見えた）
    }, { nPrim: 4, nSec: 3, nGreat: 0, nMedian: 0, primProj: 0.26, seed: 1353, lesser: false });
    within(ctx, body, () => {
      for (const arc of [[[0.4, -9.4], [2.2, -8.7], [3.4, -7.6]], [[9.4, -9.2], [11.4, -8.6], [12.6, -7.6]], [[3.6, -0.4], [5.6, 0.3], [6.8, 1.5]], [[13.4, 0.4], [15.2, 1.1], [16.2, 2.2]]]) {
        stroke(ctx, arc, 'rgba(140,152,170,0.34)', 0.32);
      }
    });
    // くろい 帯 2本（かたの 羽の すじ と おおい羽の 帯）。あいだに 白を のこして ほぼ 平行に うしろへ ながす
    // （2本を くっつけると せなか ぜんたいが くろく なり、セイタカシギに 見えた）。下の ふちは 羽の 先の ふぞろいな 弧。
    // 前の はしは はばを 7 ほどで 細く して とがらせ、下の ふちの 羽の 先を とがりの 近くまで つづける
    // （前の はしを まるく とじると、先の まるい 黒い 帯が 2本 ならんで イモムシに 見えた）
    const band = (top, w, x0, x1, seed) => {
      const wid = (x) => w * Math.min(1, 0.1 + 0.9 * Math.max(0, (x - x0) / 7));
      const low = featherEdge(x0 + 1, x1 - 2, (x) => top(x) + wid(x), 0.6, seed, { step: 3 }).reverse();
      return [[x0 - 1.2, top(x0) + w * 0.12, 1], ...resample([[x0, top(x0)], [(x0 + x1) / 2, top((x0 + x1) / 2)], [x1 - 2, top(x1 - 2)]], 8), [x1, top(x1) + w * 0.6, 1], ...low];
    };
    // かたの 羽の すじ: くびの つけねから つばさの 上の ふちに そって 三列かざきりの 上まで
    const scap = band((x) => -8.2 + (x + 8) * 0.05 + (x + 8) * (x + 8) * 0.0012, 2.6, -8.6, 25, 1354);
    // おおい羽の 帯: つばさの かどから うしろ下へ、つばさの まんなかを ななめに よこぎる
    const cov = band((x) => -4.2 + (x + 4) * 0.12, 2.8, -4.6, 17, 1356);
    within(ctx, body, () => {
      for (const [pts, seed] of [[scap, 1355], [cov, 1357]]) {
        shape(ctx, pts, black, null);
        // 帯の 中の 羽の ふちは ごく うすく（はっきり させると、ふしの ある からだに 見えて イモムシらしさが ます）
        within(ctx, pts, () => tiles(ctx, pts, 3.6, 0.08, (x, y, i) => (i % 2 ? '#18191b' : '#202124'), 'rgba(110,116,126,0.2)', seed, { w: 0.28, long: 1.7 }));
      }
    });
    birdEye(ctx, -22, -27.2, 1.3, { iris: '#5a1c14', pupil: 0.5 });
  },
};

// ---------- カモメ（おとなの 冬羽。ぬれた すなを あるく。真横・左むき） ----------
// もと: ウミネコ（bird8.js）・ユリカモメ（bird4.js）の からだ。全長 45cm で ウミネコと 同じ くらい だが、やさしい かお つきの 小がらな カモメ。
// あたまは まるく、おでこが 立つ。くちばしは ほそく みじかく（あたまの 0.9ばい）、かどは ほとんど 出ない。目は くろっぽく、かおが やさしく 見える。
// すがた: ほかの カモメ（立ちどまって 水平・セグロカモメは 立ち姿）と かげでも 分けられる ように、ぬれた すなを あるく とちゅう（あしを 前後に ひらく）。
// 色: あたま・むね・おなか・しっぽは 白、あたまの てっぺん・目の まわり・うなじに ちゃいろの こまかい すじ（冬）。せなか・つばさは 中くらいの はいいろ
// （セグロカモメより こく、ウミネコより ずっと うすい）。三列かざきりの 先に 白い 三日月。つばさの 先は くろく、大きな 白い 点（見分けポイント）。
// くちばしと あしは きみどりがかった きいろ（ウミネコは あざやかな きいろ）。くちばしに あかい 点や くろと あかの 先は ない（冬は うすい くろずんだ 帯が かすかに）
const COMMON_GULL_PARTS = [
  { e: [-27.4, -22.8, 9, 8.8, -0.05] },
  { c: [-25.4, -17.4, 7.2, -18, -4, 10] },
  { e: [4, 0.6, 28, 13, -0.1] },
  // むねは ひくく たらさない（いちばん ひくい ところは あしの つけねの 近く。むねが 下へ ふくらむと ハトむねに 見えた）
  { e: [-12.4, 2, 13.4, 11.5] },
  { c: [23, -4.4, 7.4, 40, -8.6, 2.8] },
  { e: [4, 11.4, 7, 4.2] },
];
const commonGull = {
  group: 'gull', level: 2, similar: ['blackTailedGull', 'vegaGull', 'gull'],
  box: [-48, -33, 66, 33],
  draw(ctx) {
    const edge = '#7a8492';
    const legC = '#c2c25c';
    const legE = '#585a1e';
    const grey = '#939eab';
    const body = blob(COMMON_GULL_PARTS, { k: 5, step: 0.9 });
    wetMud(ctx, 4, 30, 30, { shadow: 0.56 });
    // あし（きみどりがかった きいろ。水かき）。あるく とちゅうの 大きな ふみだし: 2本とも 水かきを 地面に つけ、
    // 手前の あしは ふしょを 前へ たおし、むこうの あしは うしろへ のこす（あしを ひらいた かげで、あしを そろえて 立つ ほかの カモメと 分ける）。
    // （手前の あしを 上げて ゆびを たたむと、名前を かくした 絵の テストで「けがを した あし」に 見えた。上げた あしは 描かない）
    leg(ctx, [9, 9.4], [12.6, 17.2], [17.2, 29.4], 2.2, '#a6a850', legE, { size: 0, rings: 5, tibia: 1.5, line: 'rgba(60,60,20,0.3)' });
    paddle(ctx, 17.2, 30, 9, '#a6a850', legE, { web: '#9ea04a' });
    leg(ctx, [2, 9.4], [4.4, 17.2], [-1.6, 29.4], 2.3, legC, legE, { size: 0, rings: 5, tibia: 1.5, line: 'rgba(60,60,20,0.3)' });
    paddle(ctx, -1.6, 30, 9.6, legC, legE, { web: '#b6b654' });
    // しっぽ（白。くろい 帯は ない: ウミネコとの ちがい）
    tailFan(ctx, [36, -7.4], -0.12, 14, 4.4, 3, '#f6f8fa', 'rgba(110,124,144,0.6)', { fan: 0.08, tip: 0.6 });
    // くちばし（ほそく みじかい きみどりがかった きいろ。かどは ほとんど 出ない）。からだより 先に 描いて ねもとを かおの 羽の 下に かくす
    const B = gullBill(ctx, -34.4, -21.2, 10.4, 3.9, lgrad(ctx, -34, -24, -45, -20, ['#cfd06a', '#d8d466']), '#ccca62', '#5c5a1c', { gonys: 0.72, drop: 0.3, hook: 0.12 });
    // 冬の かすかな くろずんだ 帯（先の ちかく。こく すると ウミネコの くろい 帯に 見えるので うすく）
    for (const m of [B.upper, B.lower]) within(ctx, m, () => shape(ctx, [[B.X(0.7), -27], [B.X(0.84), -27], [B.X(0.84), -15], [B.X(0.7), -15]], 'rgba(90,90,50,0.28)', null));
    shape(ctx, body, lgrad(ctx, -20, -32, 20, 16, ['#ffffff', '#f5f7f9', '#dde3ea']), null);
    within(ctx, body, () => shape(ctx, [[-26, 5], [-10, 12.6], [10, 13], [34, 2], [46, -6], [46, 20], [-30, 20]], coolShade, null));
    // せなか（中くらいの はいいろ）
    patch(ctx, body, [[-17, -10.6], [-7, -14.4], [12, -15], [30, -11.6], [40, -10], [38, -3.6], [20, -1.6], [-4, 0.4], [-14, -3]], grey, 1.4);
    // 冬の すじ: あたまの てっぺん・目の まわり・うなじに、うすい ちゃいろの もやと みじかい こまかい すじ。うなじで こく、のど・むねには 入れない
    within(ctx, body, () => {
      smudge(ctx, '140,116,96', [[-30.6, -24.6, 3.6, 0.2], [-25.4, -25.4, 4.6, 0.14], [-19.6, -20, 5, 0.2], [-16.4, -14, 5, 0.2], [-14.6, -8.4, 4.4, 0.12]]);
      const hood = [[-33.6, -28.6], [-27.6, -31.8], [-21, -29.4], [-16.4, -22], [-13, -13], [-12.4, -6.4], [-15.4, -8], [-19, -14], [-23.6, -19.4], [-28.4, -21.4], [-32.4, -22.6]];
      // すじは 細く うすく 羽の ながれに そわせ、たくさん かさねて もやに とかす（太い すじを まばらに ならべると ぬいめや 点線に 見えた）
      furFlow(ctx, hood, 150, 1.1, (x) => (x < -24 ? 0.5 : 1.25), 'rgba(122,96,74,0.3)', 1401, 0.26, 0.3);
      furFlow(ctx, hood.filter(([x]) => x > -24), 60, 1.6, 1.25, 'rgba(110,86,66,0.3)', 1403, 0.3, 0.25);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.6, light: 0.06 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ: 初列かざきりは くろで しっぽより うしろへ 出る。白い 先と、外の 2まいに 大きな 白い 点（だ円。羽の はばの 大半）。
    // 白い 点と 白い 先の あいだに くろい 帯を のこす（くっつくと 白い 先が ふくらんだ 1つの 玉に 見えた）
    longPrims(ctx, [-8, 3.4], [62, -14], 12.6, 4.6, ['#18181a', '#1c1c1e', '#202022', '#242426'], 'rgba(0,0,0,0.6)', {
      tips: [0.1, 0.085, 0.09, 0.075], mirror: [[0, 0.62, 0.13, 0.86], [1, 0.63, 0.11, 0.8]], fringe: 'rgba(110,114,122,0.5)',
    });
    // おおい羽・三列かざきりは からだの 形の 中だけに 描く（つばさの かどが せなかの 線から 出ると、ゲームの かげで せなかに こぶが できる）
    within(ctx, body, () => foldedWing(ctx, [-8, 3.4], [62, -14], 12.6, {
      sec: '#8a95a2', secFringe: 'rgba(250,250,250,0.95)',
      tert: '#8e99a6', tertFringe: 'rgba(252,252,252,1)',
      great: grey, greatFringe: 'rgba(226,232,238,0.7)',
      median: '#97a2ae', medianFringe: 'rgba(226,232,238,0.65)',
      lesser: '#96a1ad', lesserLine: 'rgba(50,62,80,0.13)',
      edge: 'rgba(50,62,80,0.5)',
    }, { nPrim: 0, nSec: 3, nGreat: 6, nMedian: 5, primProj: 0.4, seed: 1402 }));
    // 目（くろっぽい ちゃいろ。うすい 目では なく くらい 目で、やさしい かおに なる）
    birdEye(ctx, -30.4, -24.2, 1.45, { iris: '#2a1a12', pupil: 0.5, rim: 'rgba(70,60,56,0.9)' });
  },
};

// ---------- オオセグロカモメ（おとな、あたまの 白い すがた。かたい すなに むねを はって 立つ。真横・左むき） ----------
// もと: セグロカモメ（bird12.js）。全長 61cm で 同じ くらい だが、むねが ぶあつく、くびが 太く、あしは みじかく 太い（セグロカモメは あしが 長い）。
// あたまは 大きく てっぺんが ひらたい。くちばしは 太く ふかい きいろで、下の くちばしの かど（ゴニス）に 小さな あかい 点。
// 目は 小さな うすい きいろで、まわりに ピンクがかった あかい わ（かおは おだやかに）。
// 色: あたま・むね・おなか・しっぽは 白。せなか・つばさは とても こい くろっぽい はいいろ（ウミネコより ずっと こい: 見分けポイント）。
// たたんだ つばさの ふちに 太い 白い おび（見分けポイント）: 三列かざきりの 先の 白い 三日月と、つばさの 下の ふちの 次列かざきりの 白い 先（スカート）。
// つばさの 先は くろく、しっぽより すこし うしろへ 出る（セグロカモメより みじかい）。あしは ピンク。
// すがた: むねを 立て、せなかから しっぽへ 下がる（セグロカモメは からだが 水平で しっぽが 上がる）。かげでも 見分けられる
const SLATY_PARTS = [
  { e: [-24.4, -29.6, 10.6, 8.8, -0.1] },
  { c: [-21.4, -22.6, 10.8, -11, -6, 14.6] },
  { e: [-9, 0.6, 17.4, 17] },
  { e: [7, 4.4, 28, 14.8, 0.36] },
  { c: [22, 10, 9.4, 41, 20.4, 3.6] },
  { e: [3, 15.6, 9, 6] },
];
// 先の 白い 羽を かさねる（三列かざきり・次列かざきり）。list = [[ねもと, 先, はば], ...]（描く じゅん）。
// 羽を 1まい 描く たびに、その 羽の 中だけ 白い ところ（region。羽の 列 ぜんたいで 1つの 形）を ぬる。
// こう すると 白い 先が となりの 羽と つながって 1本の 三日月・おびに なり、羽の さかいめは 細い 線で のこる
// （羽ごとに 先を 白く すると 白い 歯や ピアノの けんばんが ならんだ ように 見えた）
// edge は 羽ごとの 色の 列でも よい（白い ところで 羽の ふちの 線が 何本も ならぶと 紙を かさねた ように 見えるので、下の 1まい だけ こく する ときに 使う）
function tippedStack(ctx, list, fill, edge, region, white, { tip = 0.7 } = {}) {
  list.forEach(([a, b, w], i) => {
    const B = feather(ctx, a, b, w, fill, null, { tip, base: 0.9 });
    within(ctx, B.pts, () => shape(ctx, region, white, null));
    shape(ctx, B.pts, null, Array.isArray(edge) ? edge[i] : edge, 0.3);
  });
}
const slatyBackedGull = {
  group: 'gull', level: 3, similar: ['vegaGull', 'blackTailedGull', 'commonGull'],
  box: [-56, -37, 62, 36],
  draw(ctx) {
    const edge = '#6e7886';
    const pink = '#eaa4aa';
    const pinkE = '#86464c';
    const slate = '#434b57';
    const white = '#f6f7f8';
    const body = blob(SLATY_PARTS, { k: 5, step: 0.9 });
    // かたい すなは うすい かげと ほそい 線だけ（岸壁の かどや 石を 描くと ゲームの かげで 足もとが ひとかたまりに なる）
    wetMud(ctx, 4, 35.6, 28, { shadow: 0.62, shine: 'rgba(150,150,150,0.3)' });
    // あし（ピンク。みじかく 太い。かかとは うしろ。水かき）。かかとの ふしは ふしょより すこし 太い くらいに して、
    // 上に すねを 1 ほど 長く 見せる（ふしが 玉に ならず、足くびに 見える）
    for (const [dx, sx, col, web] of [[8, 1.4, '#cc8a90', '#c08088'], [0, 0, pink, '#e29aa2']]) {
      leg(ctx, [1 + dx, 17], [4.8 + dx, 25.4], [1 + dx + sx, 34.8], 3.3, col, pinkE, { size: 0, rings: 4, tibia: 1.4, line: 'rgba(110,50,56,0.3)', knee: 0.55, smooth: true });
      paddle(ctx, 1 + dx + sx, 35.4, 12.8 - dx * 0.14, col, pinkE, { web });
    }
    // しっぽ（白。からだの 線に そって うしろ下へ）
    tailFan(ctx, [34, 14.6], 0.36, 13, 5, 4, '#f6f8fa', 'rgba(110,124,144,0.6)', { fan: 0.08, tip: 0.6 });
    // くちばし（太く ふかい きいろ。下の くちばしの かどの すぐ うしろに 小さな あかい 点）。からだより 先に 描いて ねもとを かおの 羽の 下に もぐらせる。
    // あかい 点は 下の ふちに のる くっきりした 横長の だ円で、下の ふちで 切れる（セグロカモメと 同じ。くちばしの 面に ぬった もように 見える）。
    // かどの いちばん 下に つきでる ところは きいろの まま のこし（たれた しずくの 形に しない）、上は 口の 線から はなす。
    // 色は 血の 赤より すこし だいだいに よせ、まわりに ごく ほそい だいだいの ふちで きいろと なじませる（太い ふちは まとや シールに 見える）。
    // 先の かぎは 白っぽく して、きいろ・赤・白っぽい 先の 3つの 色の くちばしに する。
    // これまでに なおした こと: 大きく すると 口から たれた 血（セグロカモメ）。かどに 大きく かかると「血」や「くわえた たべもの」。
    // 面の まんなかに うかせて こい ふちと つやを つけると「きず」（v0.36.0 の 2どめの 名前を かくした 絵の テスト）。ぼかすと 血の しみ
    const B = gullBill(ctx, -32.4, -28, 16.4, 6.8, lgrad(ctx, -34, -33, -49, -26, ['#f2d040', '#eec434']), '#ecc030', '#6a5410', { gonys: 0.78, drop: 0.6, hook: 0.2 });
    within(ctx, B.lower, () => {
      shape(ctx, ell(B.X(0.665), -24.98, 2.02, 1.52, 18, -0.12), 'rgba(236,122,46,0.45)', null);
      shape(ctx, ell(B.X(0.665), -24.96, 1.86, 1.38, 18, -0.12), '#e4522a', null);
    });
    within(ctx, B.upper, () => shape(ctx, [[B.X(0.9), -33], [B.X(1.1), -33], [B.X(1.1), -24], [B.X(0.93), -24]], lgrad(ctx, B.X(0.88), 0, B.X(1), 0, ['rgba(246,236,190,0)', 'rgba(246,236,190,0.7)']), null));
    shape(ctx, B.lower, null, '#6a5410', 0.32);
    shape(ctx, body, lgrad(ctx, -20, -38, 20, 22, ['#ffffff', '#f5f7f9', '#dde3ea']), null);
    within(ctx, body, () => shape(ctx, [[-26, 10], [-10, 18], [10, 21], [30, 20], [46, 24], [46, 30], [-30, 30]], coolShade, null));
    // せなか（とても こい くろっぽい はいいろ）。くびの つけねから しっぽの つけねまで、くびの 白と はっきり わかれる。
    // 前の ふち（うしろくびの つけね → つばさの かた）は、白い くびの 羽の 先が 小さく ふぞろいに かさなる 線（featherPath）。
    // ぼかしは かけない（ぼかすと こい はいいろと 白が まざった うすい はいいろの わが でき、はりつけた 盾に 見えた。
    // 0.4 の ぼかしでも 細い わが のこった。羽の 先の 弧が ふちを やわらげるので、ぼかしは いらない）。
    // 上の はしは せなかの りんかくの 外から はじめ、くびの つけねから こい 色を りんかくに とどかせる
    // （とどかないと 白い せなかに こい つばさを のせた ように 見え、見分けポイント 1 の「せなか」に ならない）。
    // 下の はしは つばさの かど（小おおい羽）の 下まで のばす（とどかないと、小おおい羽の ふちの ぼかしが 白の 上に のって、
    // つばさの かどに うすい はいいろの 三日月の ふちどりが できた）
    const front = featherPath([[-4.6, -22.4], [-7.4, -18.2], [-10, -13.6], [-11, -9], [-9.8, -5], [-8, -1.4], [-6.6, 2.4]], 0.36, 1412, { step: 2.4 });
    patch(ctx, body, [...front, [-2, 4.4], [3, 4.6], [8, 5], [26, 10], [40, 16], [42, 8.6], [28, -2], [14, -11.6], [4, -17.4], [-2.6, -21.6]], slate, 0);
    volume(ctx, body, { dark: 0.1, wide: 4, light: 0.06 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ: 初列かざきり（くろ。小さな 白い 先）→ 次列かざきり → 三列かざきり（どちらも こい はいいろに 太い 白い 先）→ おおい羽（foldedWing）。
    // 次列かざきりは おおい羽の 下の ふちより 下まで のばし、白い 先を ならべて つばさの 下の ふちの 白い おび（スカート）に する。
    // 三列かざきりは 先を すこしずつ うしろへ ずらして かさね、白い 先を つなげて 三日月に する（先を 大きく ずらすと 白い 歯が ならんだ ように 見えた）
    // つばさの かど（小おおい羽）が せなかの 線より 上に 出ないように S を 下げる（出ると ゲームの かげで せなかに こぶが できた）
    const S = [-6, 0];
    const T = [58, 23.4];
    const d = 16.8;
    longPrims(ctx, S, T, d, 5.4, ['#141416', '#18181a', '#1c1c1e', '#202022'], 'rgba(0,0,0,0.6)', { tips: [0.06, 0.05, 0.065, 0.045], fringe: 'rgba(90,94,102,0.5)' });
    const wf = frame(S, T);
    const A = (u, v) => wf.at(u * wf.L, v * d);
    const wEdge = 'rgba(20,24,32,0.5)';
    // 次列・三列かざきり・おおい羽は からだの 形の 中だけに 描く（せなかの 線から 出ると ゲームの かげで せなかが ぎざぎざに なった）
    within(ctx, body, () => {
      // 次列かざきり: おおい羽の 下から 下へ のぞく ところが 白い おび（region の 上の ふちは なめらかな 線）
      const secs = [];
      // 羽の 先は ほぼ 同じ ところで 上下に かさね、先の ずれを 小さく する（ずらすと 白い ゆびが ならんだ ように 見えた）
      for (let i = 0; i < 5; i++) {
        const k = i / 4;
        secs.push([A(0.12 + 0.04 * k, 0.2 - 0.2 * k), A(0.44 + 0.12 * k, 0.4 - 0.32 * k), d * 0.3]);
      }
      const secEdge = ['rgba(104,116,134,0.65)', ...Array(4).fill('rgba(140,150,166,0.32)')];
      tippedStack(ctx, secs, '#3c444f', secEdge, [A(0.1, 0.3), A(0.3, 0.26), A(0.42, 0.12), A(0.5, -0.04), A(0.58, -0.14), A(0.8, 0.2), A(0.6, 0.9), A(0.1, 0.9)], white);
      // 三列かざきり: 先の 白い 三日月（region の 内がわの ふちは ゆるい 弧）
      const terts = [];
      for (let i = 2; i >= 0; i--) {
        const k = i / 2;
        terts.push([A(0.18 + 0.04 * k, -0.66 + 0.28 * k), A(0.52 + 0.06 * k, -0.56 + 0.42 * k), d * 0.42]);
      }
      tippedStack(ctx, terts, '#3e4651', wEdge, [A(0.47, -0.95), A(0.48, -0.6), A(0.5, -0.3), A(0.53, -0.08), A(0.56, 0.1), A(0.8, 0.1), A(0.8, -0.95)], white, { tip: 0.8 });
      foldedWing(ctx, S, T, d, {
        great: slate, greatFringe: 'rgba(110,120,134,0.14)',
        median: '#47505c', medianFringe: 'rgba(110,120,134,0.12)',
        lesser: '#464f5b', lesserLine: 'rgba(14,18,26,0.12)',
        edge: 'rgba(20,24,32,0.2)',
      }, { nPrim: 0, nSec: 0, nTert: 0, nGreat: 5, nMedian: 4, primProj: 0.4, seed: 1411 });
    });
    // 目（小さな うすい きいろ。まわりに ピンクがかった あかい わ。上に まゆの ひさしの かげ）
    birdEye(ctx, -27.6, -31.6, 1.15, { iris: '#f0e2a0', pupil: 0.5, ring: { color: '#d8566c', w: 0.42 } });
    stroke(ctx, [[-30, -33.4], [-27.6, -34], [-25.2, -33.4]], 'rgba(110,120,134,0.45)', 0.6);
  },
};

// ---------- アジサシ（おとなの 夏羽。すなの 州に 立つ。真横・左むき） ----------
// もと: コアジサシ（bird4.js）。全長 35cm で コアジサシ（25cm）より ひとまわり 大きく、あしも すこし 長い。
// すがた: コアジサシ（からだを ねかせて ひくく うずくまる）と かげでも 分けられる ように、むねを おこして くびを 見せ、あたまを 上げて 立つ。
// くちばしは ほそく とがり、あたまより すこし 長く、くろい（日本を とおる なかまは くちばし・あしが くろっぽい）。
// 色: くちばしの ねもと（おでこ）から あたまの てっぺん・うなじまで くろい ぼうし（白い おでこは ない: コアジサシとの ちがい）。
// ほお・のどは 白。せなか・つばさは うすい はいいろ、むね・おなかにも うすい はいいろの もや。つばさの 先は こい はいいろ。
// しっぽは 白く ふかく 2つに わかれ、外がわの 長い 羽（えんび）は つばさの 先 くらいまで とどく。あしは みじかく くろっぽい
const COMMON_TERN_PARTS = [
  { e: [-25.6, -19.4, 8, 6.9, -0.08] },
  { c: [-23, -14.6, 6.4, -14, -4, 9.2] },
  { e: [-9.6, 0, 12.4, 11] },
  { e: [6, 3, 26, 10, 0.14] },
  { c: [21, 6.6, 6.2, 37, 10.4, 2.4] },
];
const commonTern = {
  group: 'gull', level: 3, similar: ['tern', 'saundersGull'],
  box: [-50, -28, 66, 26],
  draw(ctx) {
    const edge = '#7a8492';
    const legC = '#3c2826';
    const legE = '#140c0a';
    const pale = '#b6c0ca';
    const body = blob(COMMON_TERN_PARTS, { k: 4.6, step: 0.8 });
    wetMud(ctx, 1, 23.6, 24, { shadow: 0.6, shine: 'rgba(170,160,140,0.35)' });
    // あし（みじかく くろっぽい。コアジサシより すこし 長い。かかとは うしろ）
    leg(ctx, [5.6, 10.6], [8, 15.2], [5.4, 23], 1.5, '#2e201e', legE, { size: 0, rings: 3, tibia: 1.5, line: 'rgba(0,0,0,0.3)' });
    paddle(ctx, 5.4, 23.5, 6, '#2e201e', legE);
    leg(ctx, [-1, 10.4], [1.4, 15], [-1.6, 23], 1.6, legC, legE, { size: 0, rings: 3, tibia: 1.5, line: 'rgba(0,0,0,0.3)' });
    paddle(ctx, -1.6, 23.5, 6.6, legC, legE, { web: '#34221f' });
    // しっぽ（ふかく 2つに わかれ、外の 長い 羽が つばさの 先まで）。ごく うすい はいいろに すこし こい ふち
    // （まっ白に すると 白い 地に とけて、250 の はばで 2本の V が 見えなかった）
    tailFan(ctx, [31, 8.4], 0.2, 33, 3.2, 4, '#e2e7ec', 'rgba(90,104,122,0.8)', { fan: 0.12, tip: 0.2, lens: [1, 0.46, 0.42, 0.92] });
    // くちばし（ほそく とがった くろ）。からだより 先に 描いて ねもとを かおの 羽の 下に かくす
    // ねもとの ふかさは 4.2（ふかく すると 太い くぎや とげに 見えた）
    const up = [[-31.6, -21], [-36, -20.2], [-41.6, -19], [-48.4, -17.2, 1], [-41.4, -17.9], [-36, -18.4], [-31.8, -18.6]];
    const lo = [[-31.8, -18.6], [-36, -18.4], [-41.4, -17.9], [-48, -17, 1], [-42, -16.6], [-36.4, -16.7], [-32, -16.8]];
    beak(ctx, up, lo, lgrad(ctx, -32, -22, -48, -17, ['#2a2424', '#121112']), '#1c1818', edge0, { nostril: [-35.6, -19.6, 0.9, 0.22], ew: 0.3 });
    within(ctx, up, () => stroke(ctx, [[-33, -20.4], [-40, -19.2], [-45, -17.9]], 'rgba(255,255,255,0.18)', 0.4));
    shape(ctx, body, lgrad(ctx, -20, -26, 20, 16, ['#ffffff', '#f2f4f6', '#d8dee6']), null);
    // むね・おなかの うすい はいいろの もや（のどは 白い まま）
    // （こく すると せなかと 同じ 色に なって からだ ぜんぶが はいいろの かたまりに 見えた）
    patch(ctx, body, [[-18, 0], [-10, 3], [0, 7], [16, 10], [30, 10], [30, 18], [-24, 18]], 'rgba(184,194,206,0.32)', 4);
    within(ctx, body, () => shape(ctx, [[-20, 6], [-6, 11], [12, 13], [30, 10], [40, 10], [40, 20], [-24, 20]], coolShade, null));
    // せなか（うすい はいいろ）
    patch(ctx, body, [[-14, -7.6], [-4, -9.6], [12, -6], [28, 0.6], [38, 6], [36, 10], [18, 6], [-2, 2], [-12, -2]], pale, 1.4);
    // くろい ぼうし: くちばしの ねもと（おでこ）→ あたまの てっぺん → うなじ。下の ふちは 目の すぐ 下を とおって うなじへ
    // うしろの ふちは りんかくの 外まで ぬって（body の 中だけ ぬれる）、うなじの 線に そって くびの うしろで 細く おわる
    // （りんかくの 内がわで まるく 止めると、うしろに 白い すきまが のこって ヘルメット・かつら・シールに 見えた）
    patch(ctx, body, [[-32.8, -21.6], [-31, -25], [-26, -27.2], [-20, -27.6], [-15, -24.5], [-13.2, -18.4], [-12.2, -15.4], [-14.4, -14.6, 1], [-16.4, -15.6],
      [-18.6, -16.6], [-22.6, -17.2], [-26.6, -17.8], [-30.4, -18.4], [-32.4, -19]], '#121214', 0.4);
    within(ctx, body, () => furFlow(ctx, [[-32, -22], [-26, -27], [-18, -24], [-14, -16], [-24, -18], [-31, -19]], 40, 1.3, 0.3, 'rgba(70,74,84,0.3)', 1421, 0.22));
    volume(ctx, body, { dark: 0.1, wide: 3, light: 0.06 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ: 初列かざきりは 長く、しっぽの 先 くらいまで。外の 羽ほど こい はいいろ
    longPrims(ctx, [-6, -2.6], [62, 14.6], 10, 3.8, ['#3a424c', '#68717c', '#808a95', '#959fa9'], 'rgba(30,34,42,0.55)', { fringe: 'rgba(226,230,236,0.55)', rise: 0.15 });
    // おおい羽は からだの 形の 中だけ（つばさの かどが せなかから 出ると ゲームの かげで こぶに なる）
    within(ctx, body, () => foldedWing(ctx, [-6, -2.6], [62, 14.6], 10, {
      sec: '#aab4be', secFringe: 'rgba(250,250,250,0.9)',
      tert: '#b0bac4', tertFringe: 'rgba(250,250,250,0.9)',
      great: pale, greatFringe: 'rgba(236,240,244,0.7)',
      median: '#bac4ce', medianFringe: 'rgba(236,240,244,0.7)',
      lesser: '#b8c2cc', lesserLine: 'rgba(90,104,122,0.1)',
      edge: 'rgba(70,82,98,0.5)',
    }, { nPrim: 0, nSec: 3, nGreat: 6, nMedian: 5, primProj: 0.42, seed: 1422 }));
    birdEye(ctx, -27, -20.6, 1.35, { iris: '#140e0a', rim: 'rgba(40,40,44,0.9)' });
  },
};

// ---------- クロサギ（くろい すがたの おとな。ぬれた ひらたい 岩の ふちで ひくく かがむ。真横・左むき） ----------
// もと: ゴイサギ（bird5.js）の ずんぐりした からだと 短剣形の くちばし、コサギ（bird5.js）・アオサギ（bird2.js）の あしの 組み方。
// 全長 62cm。サギと しては ずんぐりして、くびは ふつうの 長さ だが 太く、ちぢめて いる ので みじかく 見える。あしは サギと しては みじかい。
// すがた: からだを ほぼ 水平に ねかせ、くびを ちぢめて（S字に たたむ）、あたまを 前へ すこし 下げて 水を のぞきこむ（見分けポイント）。
// コサギ・アオサギ（長い あしで すっと 立つ）、ゴイサギ（えだに まるく とまる）と かげでも 分けられる。
// くちばしは 太く 長い 短剣形（あたまの 1.3ばい。コサギより ぶあつい）で、きいろっぽい ちゃいろ（上は こく、下は うすい）。
// 色: からだ ぜんぶが こい すすけた はいいろ（すこし あおみ）。目は きいろ。あごの 白い すじ（ある とりと ない とりが いる）は
// 口の 線の 下に 白く 出ると 口を あけて わらって いる ように 見えたので 描かない。あしは きみどり（ゆびは すこし きいろい）。
// 足もとの ぬれた 岩は うすい かげと 水の ひかる 細い 線 1本だけ（岩や 岩だなを ぬると、ゲームの かげで からだと 1つに なったり 板に 見えたり する）。
// サギらしさ: ひらたい あたまから くちばしへ まっすぐ つづく 線・うなじの くぼみ・のどの 下の S字の ふくらみ・とがって うしろへ 出る つばさの 先
const REEF_PARTS = [
  // あたまは ほそながく てっぺんが ひらたい。おでこは くちばしの 上の 線に そのまま つづく
  // （あたまを まるく 高く すると、まるい あたまが からだに のった クイナや カラスに 見えた）
  { c: [-32.4, -11.3, 2.5, -24.8, -12.5, 3.9], k: 2 },
  // うなじ: あたまの うしろから 下へ 細く くぼむ（ちぢめた くびの うしろがわ）
  { c: [-23, -10.6, 3.4, -21.4, -3.4, 4.2], k: 3 },
  // あご → のど（ないと くちばしの 下に 口の ような 切れこみが できた）。のどは いちど うしろへ ひっこむ
  { c: [-30.8, -9.6, 2.2, -27, -4.6, 3.2], k: 1.6 },
  // のどの 下の ふくらみ（たたんだ S字の くびの 前の まがりかど。前下へ 太く 出る）→ むね
  { e: [-28.4, 0.6, 5.6, 5, 0.3], k: 2.4 },
  { c: [-26.6, 2, 4.8, -14, 3, 9], k: 3 },
  { e: [-8.6, 2.6, 11, 9.4] },
  // どう: うしろへ ほそく なり、おしりは まるい かたまりに しない（つばさの 先が とがって うしろへ 出る）
  { e: [6, 1.8, 21.6, 8.6, 0.12] },
  { c: [18, 4.6, 6.2, 33, 8.8, 1.5] },
  { e: [4, 9.4, 8, 4.2] },
];
const reefHeron = {
  group: 'heron', level: 3, similar: ['greyHeron', 'nightHeron', 'littleEgret'],
  box: [-54, -19, 42, 29],
  draw(ctx) {
    const edge = '#262a32';
    const legC = '#a4ae46';
    const legE = '#44500e';
    const toeC = '#c2bc48';
    const body = blob(REEF_PARTS, { k: 4.4, step: 0.8 });
    // ぬれた 岩の 上: うすい かげと 水が ひかる ほそい 線 1本だけ
    // （岩だなを 面で ぬると、ゲームの かげで 足もとの 長い 板や スケートボードに 見えた。はなれた 水の 線は こい 点線に なった）
    wetMud(ctx, 3, 24.2, 16, { shadow: 0.9 });
    // あし（みじかい きみどり。かがむ ので かかとを まげ、ふしょは すこし 前へ）。ゆびは 細く（太いと バナナの ふさに 見えた）
    leg(ctx, [7, 8], [11.6, 15.4], [8.6, 23.8], 2.1, '#8e9a3c', legE, { size: 0, rings: 4, tibia: 1.5, line: 'rgba(40,46,10,0.35)' });
    groundFoot(ctx, 8.6, 24.1, 8.6, '#aaa63e', legE, { w: 1 });
    leg(ctx, [-0.6, 8.6], [3.6, 15.8], [0, 23.8], 2.2, legC, legE, { size: 0, rings: 4, tibia: 1.5, line: 'rgba(40,46,10,0.35)' });
    groundFoot(ctx, 0, 24.1, 9.2, toeC, legE, { w: 1.05 });
    // しっぽ（みじかい。からだと 同じ はいいろ。すこし 下へ。つばさの 先より 前で おわる）
    tailFan(ctx, [26, 6.4], 0.34, 8.6, 4, 3, '#3e4652', 'rgba(20,24,30,0.6)', { fan: 0.08, tip: 0.5 });
    // くちばし（太く 長い 短剣形。上は こい ちゃいろ、下は きいろっぽい）。からだより 先に 描いて ねもとを かおの 羽の 下に もぐらせる。
    // 先を すこし 下げて 水を のぞきこむ
    dagger(ctx, -34, -10, 19.6, 5.4, lgrad(ctx, -40, -14, -40, -8, ['#8a6a3a', '#a8864a']), '#d2b25c', '#3e2c12', { drop: 5.4, gape: [[-34, -9.2], [-30.6, -9]] });
    // からだ（こい すすけた はいいろ、すこし あおみ。上ほど すこし あかるい）
    shape(ctx, body, lgrad(ctx, -10, -16, 0, 14, ['#5c6676', '#4a5361', '#3c4450']), null);
    within(ctx, body, () => {
      furFlow(ctx, [[-36, -17], [-22, -17], [-16, -8], [-22, -6], [-30, -8]], 24, 1.8, 0.4, 'rgba(120,132,150,0.2)', 1431, 0.26);
      furFlow(ctx, [[-30, -8], [-18, -8], [-4, -4], [-2, 10], [-14, 12], [-28, 4]], 36, 2.2, 1.2, 'rgba(110,122,140,0.18)', 1432, 0.28);
      furFlow(ctx, [[-4, 6], [20, 6], [30, 12], [4, 12]], 30, 2.4, 0.2, 'rgba(20,24,30,0.25)', 1433, 0.3);
    });
    volume(ctx, body, { dark: 0.14, wide: 3.4, light: 0.05 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ（からだと 同じ こい はいいろ。羽の ふちを すこし あかるく して 羽の かさなりを 見せる）。
    // 初列かざきりの 先は とがって からだと しっぽより うしろへ 出る（サギの うしろすがた。まるい おしりに しない）
    foldedWing(ctx, [-4.6, 2.2], [38.6, 5.6], 9.2, {
      prim: '#363d48', primFringe: 'rgba(110,120,136,0.45)',
      sec: '#3c4450', secFringe: 'rgba(110,120,136,0.45)',
      tert: '#444c58', tertFringe: 'rgba(120,130,146,0.5)',
      great: '#4a5361', greatFringe: 'rgba(124,134,150,0.5)',
      median: '#4e5765', medianFringe: 'rgba(124,134,150,0.45)',
      lesser: '#505a68', lesserLine: 'rgba(20,24,30,0.2)',
      edge: 'rgba(16,20,26,0.5)',
    }, { nPrim: 3, nSec: 4, primProj: 0.22, seed: 1434 });
    // 目の 前の はだ（きみどりがかった きいろ）: くちばしの ねもとから 目まで の 小さな くさび。ふちは ぼかさない（ぼかすと よごれに 見えた）
    patch(ctx, body, [[-35, -12.9, 1], [-32.4, -13.5], [-30.9, -13.3], [-30.4, -12.5, 1], [-31.2, -11.8], [-33.2, -11.1], [-35, -10.6, 1]], '#9a9c50', 0.1);
    birdEye(ctx, -29.6, -12.6, 1.35, { iris: '#f0d040', pupil: 0.5 });
  },
};

export const SPECIES = {
  goldenPlover,
  commonSandpiper,
  greatKnot,
  commonSnipe,
  farEasternCurlew,
  avocet,
  commonGull,
  slatyBackedGull,
  commonTern,
  reefHeron,
};

// 見分けポイントの 印の 場所（i18n/zukan/bird.js の marks と 同じ 数・同じ じゅん。描いた ところの 上）
export const MARK_POINTS = {
  goldenPlover: [[10, -6], [-12, 4], [-11.8, -15], [4, 28]],
  commonSandpiper: [[-5.2, 0.6], [-12, 0], [12, -6], [4, 12]],
  greatKnot: [[-15.4, 5.2], [10, -6.4], [-34, -4.6], [2, 19.6]],
  commonSnipe: [[-36, 0], [-18.6, -12.2], [6, -6.4], [6, 19]],
  farEasternCurlew: [[-59, 18], [-2, 12], [24, 4]],
  avocet: [[-38, -25], [-17, -26], [8, -2], [6.2, 32]],
  commonGull: [[-40, -21], [-28, -27], [1.2, 24], [50, -9]],
  slatyBackedGull: [[10, 2], [5, 27], [-43.4, -25.2], [30.4, 6]],
  commonTern: [[-42, -18.6], [-24, -24], [56, 16], [2, 19]],
  reefHeron: [[10, 6], [-42, -8], [2.2, 19], [-25, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
