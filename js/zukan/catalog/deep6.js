// catalog/deep6.js — しんかいの ずかん画 その5（v0.29.0）: イカ・タコ・エビ・カニ・ウミグモ・ハオリムシ・テヅルモヅル・ヒカリボヤ 10種。
// なかま（GROUPS）と タブ（ORDERS）は deep.js。registry.js が deep.js〜deep6.js を 1つに まとめる。
// もと: イカ＝deep3.js の ダイオウイカ（うでは snake、胴と ひれは mirrorY）、タコ＝deep3.js の メンダコ・コウモリダコ（ひとつづきの はだ・つなぎめの 線を 出さない）、
//       カニ＝deep4.js の タカアシガニ（tkSeg・tkLeg・tkChela を この ファイルに うつした）と うみの ズワイガニ（sea.js。あしを よこへ ひろげる ならべ方）、
//       エビ＝うみの クルマエビ（sea4.js。ふしの ある おなか）、たつ もの＝deep4.js の トリノアシ・カイロウドウケツ、ホヤ＝deep4.js の オオグチボヤ（すきとおる ゼリー）。
// きまり（v0.24〜v0.28 で 学んだ こと）:
// - かわいさより「その種類だと 見分けられる」こと。かげ（シルエット）と 見分けポイント（i18n/zukan/deep.js の marks）が 小さな カードでも 見える ように
// - もとの 種類の 色を かえる だけに しない（からだの 比率・かげを 種類ごとに 決めて、コメントに 数字を 書く）
// - イカ・エビは 真横（左むき）、カニ・ウミグモは 上から。目は おだやかに。白い カードに 描く（くらい 海は 描かない）
// - ひかる ところは 小さな あかるい 点と うすい ぼかし。色の ちがいは 線では なく ぬった 面で 見せる。もようは ふぞろいに
// - うで・あし・ひれは かならず からだに つける（すきまや うかんだ 部品を 作らない）。回転（ctx.rotate）と ctx.rect は 使わない（テストの にせキャンバスに ない）

import {
  PI, sym, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, gloss, limb, seeded, fill3d, sprinkle, volume, snake,
} from '../draw.js';
import { mirrorY } from './sea.js';

// ---------- 部品（この ファイルだけ） ----------

// ひかる 点（発光器。deep3.js の glow から うつした）: うすい ぼかしの 中に あかるい 点。白い 背景でも 見える ように ほそい ふちを つける
function glow(ctx, x, y, r, { halo = 2.6, color = '#eafcff', ring = 'rgba(60,150,190,0.7)', tint = '110,200,235' } = {}) {
  ctx.fillStyle = rgrad(ctx, x, y, r * halo, [`rgba(${tint},0.5)`, `rgba(${tint},0.18)`, `rgba(${tint},0)`]);
  ctx.beginPath();
  ctx.arc(x, y, r * halo, 0, PI * 2);
  ctx.fill();
  disc(ctx, x, y, r, color, ring, Math.max(0.2, r * 0.22));
  disc(ctx, x - r * 0.25, y - r * 0.28, r * 0.3, 'rgba(255,255,255,0.95)');
}

// 形の 中に あるか（deep3.js の inside から うつした。点や いぼを からだの 中だけに 置く ため）
function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// まわして うごかす（deep3.js の turner から うつした。回転は キャンバスでは なく 点で 計算する。テストの にせキャンバスが 回転を 知らない ため）
const turner = (cx, cy, ang, ox = 0, oy = 0) => {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const T = (x, y) => [cx + ox + (x - cx) * c - (y - cy) * s, cy + oy + (x - cx) * s + (y - cy) * c];
  T.all = (pts) => pts.map((p) => (p.length > 2 ? [...T(p[0], p[1]), p[2]] : T(p[0], p[1])));
  return T;
};

// イカの うで 1本の 芯: つけね b から a0 度（180 ＝ 左）へ、1だんごとに bend 度 まがる（deep3.js の ダイオウイカの spineOf を みじかく した）
function armSpine(b, a0, bend, L, steps = 8) {
  const out = [b];
  let [x, y] = b;
  for (let i = 1; i <= steps; i++) {
    const a = ((a0 + bend * i) * PI) / 180;
    x += (Math.cos(a) * L) / steps;
    y += (Math.sin(a) * L) / steps;
    out.push([x, y]);
  }
  return out;
}

// 芯の 上の 点（t = 0〜1。snake の c を 使う）と、そこから ふちへの はば
function onSnake(A, t, side = 0) {
  const n = A.c.length;
  const i = Math.max(0, Math.min(n - 1, Math.round(t * (n - 1))));
  const e = side > 0 ? A.down[i] : A.up[i];
  const f = Math.abs(side);
  return [A.c[i][0] + (e[0] - A.c[i][0]) * f, A.c[i][1] + (e[1] - A.c[i][1]) * f];
}

// かぎづめ（きゅうばんが かわった かぎ）: ねもと p から n の むきへ 出て、先は d の むきへ まがる。こい あめ色で 先が とがる
function hook(ctx, p, n, d, s) {
  const [x, y] = p;
  const tip = [x + n[0] * s * 0.95 + d[0] * s * 0.55, y + n[1] * s * 0.95 + d[1] * s * 0.55];
  const pts = [
    [x - d[0] * s * 0.42, y - d[1] * s * 0.42],
    [x + n[0] * s * 0.7 - d[0] * s * 0.12, y + n[1] * s * 0.7 - d[1] * s * 0.12],
    [tip[0], tip[1], 1],
    [x + n[0] * s * 0.42 + d[0] * s * 0.26, y + n[1] * s * 0.42 + d[1] * s * 0.26],
    [x + d[0] * s * 0.36, y + d[1] * s * 0.36],
  ];
  shape(ctx, pts, lgrad(ctx, x, y, tip[0], tip[1], ['#7a4a2c', '#3a1c10', '#160a06']), 'rgba(20,8,4,0.85)', 0.25);
  stroke(ctx, [[x + n[0] * s * 0.2 - d[0] * s * 0.2, y + n[1] * s * 0.2 - d[1] * s * 0.2], [x + n[0] * s * 0.62, y + n[1] * s * 0.62]], 'rgba(255,214,170,0.45)', s * 0.14);
}

// イカの うで 1本を ぬる。ふちの 線は つけね K の まわり（r0〜r1）で 消す（うでが あたまに ささった ぼうに 見えず、つながって 見える ように。
// deep3.js の ダイオウイカの drawArm と 同じ 考え）。rgb = ふちの 色（'r,g,b'）、far = むこうがわの うでを くらく する こさ
function squidArm(ctx, A, { fill, rgb, K, r0, r1, far = 0, lw = 0.45, dots = null }) {
  shape(ctx, A.outline, fill, null);
  if (far) shape(ctx, A.outline, `rgba(50,8,6,${far})`, null);
  if (dots) dots(A.outline);
  within(ctx, A.outline, () => {
    stroke(ctx, A.up, 'rgba(255,214,196,0.26)', 1.2); // 上の ふちに 光
    stroke(ctx, A.down, 'rgba(60,8,6,0.22)', 1.6); // 下の ふちに かげ
  });
  const fade = rgrad(ctx, K[0], K[1], r1, [`rgba(${rgb},0)`, `rgba(${rgb},0.95)`], K[0], K[1], r0);
  stroke(ctx, [...A.up, A.outline[A.up.length + 1], ...A.down.slice().reverse()], fade, lw);
}

// うでの ふちに そって かぎづめを ふぞろいに ならべる（t0〜t1 の あいだ。side = どちらの ふちか。大きさも 間かくも すこしずつ かえる）
function hooksAlong(ctx, A, t0, t1, side, size, seed) {
  const r = seeded(seed);
  const n = A.c.length;
  let t = t0 + r() * 0.03;
  let row = 0;
  while (t < t1) {
    const i = Math.max(1, Math.min(n - 2, Math.round(t * (n - 1))));
    const f = row % 2 ? 0.7 : 0.95;
    const p = onSnake(A, i / (n - 1), side * f);
    const e = side > 0 ? A.down[i] : A.up[i];
    const nx = e[0] - A.c[i][0];
    const ny = e[1] - A.c[i][1];
    const nl = Math.hypot(nx, ny) || 1;
    const dx = A.c[i - 1][0] - A.c[i + 1][0];
    const dy = A.c[i - 1][1] - A.c[i + 1][1];
    const dl = Math.hypot(dx, dy) || 1;
    hook(ctx, p, [nx / nl, ny / nl], [dx / dl, dy / dl], size * (0.78 + r() * 0.4) * (row % 2 ? 0.8 : 1));
    t += 0.05 + r() * 0.05;
    row++;
  }
}

// ---------- カニの あし（deep4.js の タカアシガニの tkSeg・tkDactyl・tkLeg・tkChela から うつした。白い まだらは なし、先の 色を かえられる ように した） ----------

// ふし 1つ（a → b。太さ wa → wb）の りんかく。まんなかが すこし ふくらみ、両はしは まるい
function tkSeg(a, b, wa, wb, swell = 0.07) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const nx = -uy;
  const ny = ux;
  const side = (s) => {
    const out = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const w = ((wa + (wb - wa) * t) * (1 + swell * Math.sin(PI * t))) / 2;
      out.push([a[0] + dx * t + nx * w * s, a[1] + dy * t + ny * w * s]);
    }
    return out;
  };
  const pts = [...side(1), [b[0] + ux * wb * 0.3, b[1] + uy * wb * 0.3], ...side(-1).reverse(), [a[0] - ux * wa * 0.2, a[1] - uy * wa * 0.2]];
  return { pts, ux, uy, nx, ny, l };
}

// 細く とがった つめ（あしの 先の ふし）。curl = まがる 強さ（＋で n の むき）。C.tip = 先の こい 色（'r,g,b'）
function tkDactyl(ctx, a, b, w, C, curl) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const nx = -uy;
  const ny = ux;
  const m = [a[0] + dx * 0.55 + nx * curl * l, a[1] + dy * 0.55 + ny * curl * l];
  const pts = [
    [a[0] + (nx * w) / 2, a[1] + (ny * w) / 2], [m[0] + nx * w * 0.28, m[1] + ny * w * 0.28], [b[0], b[1], 1],
    [m[0] - nx * w * 0.28, m[1] - ny * w * 0.28], [a[0] - (nx * w) / 2, a[1] - (ny * w) / 2], [a[0] - ux * w * 0.25, a[1] - uy * w * 0.25],
  ];
  shape(ctx, pts, C.base, null);
  within(ctx, pts, () => {
    ctx.fillStyle = lgrad(ctx, a[0], a[1], b[0], b[1], [`rgba(${C.tip},0)`, `rgba(${C.tip},0.25)`, `rgba(${C.tip},0.8)`]);
    ctx.fillRect(Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3, Math.abs(dx) + 6, Math.abs(dy) + 6);
    stroke(ctx, [[a[0] + nx * w * 0.12, a[1] + ny * w * 0.12], [m[0] + nx * w * 0.08, m[1] + ny * w * 0.08]], C.hi, w * 0.26);
  });
  shape(ctx, pts, null, C.edge, 0.4);
}

// はさみ（a0 → a が てのひら。ゆびは a から のびる）。ゆびは てのひらより 短く、つけねは てのひらと 同じくらい 太い。すこし ひらく
function tkChela(ctx, a0, a, w, len, C, curl) {
  const dx = a[0] - a0[0];
  const dy = a[1] - a0[1];
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const nx = -uy;
  const ny = ux;
  const P = (u, v) => [a[0] + ux * u + nx * v, a[1] + uy * u + ny * v];
  const bend = curl * len * 5;
  for (const s of [1, -1]) {
    // 外の ふちは ゆるく まるく、先は 内へ まがって とがる。内の ふち（かみあう ところ）は まっすぐに ちかい
    const pts = [P(-1, s * w * 0.5), P(len * 0.35, s * w * 0.5 + bend * 0.2), P(len * 0.72, s * w * 0.34 + bend * 0.6), [...P(len, s * 0.12 + bend), 1], P(len * 0.7, s * 0.3 + bend * 0.5), P(len * 0.3, s * 0.32 + bend * 0.15), P(0, s * 0.15)];
    shape(ctx, pts, s > 0 ? C.finger : C.finger2, null);
    within(ctx, pts, () => {
      const [tx, ty] = P(len, s * 0.12 + bend);
      ctx.fillStyle = rgrad(ctx, tx, ty, len * 0.5, [`rgba(${C.tip},0.75)`, `rgba(${C.tip},0.3)`, `rgba(${C.tip},0)`]);
      ctx.fillRect(tx - len, ty - len, len * 2, len * 2);
      stroke(ctx, [P(0, s * w * 0.3), P(len * 0.5, s * w * 0.28 + bend * 0.3)], C.hi, w * 0.16);
    });
    shape(ctx, pts, null, C.edge, 0.38);
  }
  // ゆびの かみあう ところの 小さな 歯
  for (const u of [0.3, 0.5, 0.68]) {
    for (const s of [1, -1]) {
      const [x, y] = P(len * u, s * 0.3 + bend * u * 0.6);
      disc(ctx, x, y, 0.22, 'rgba(255,240,220,0.9)');
    }
  }
}

// ひらいた はさみ（上から。a0 → a が てのひら、ゆびは a から のびる）。2本の ゆびの あいだを すこし あけて 背景が 見える ように する
// （ゆびが 1つの とがった 円すいに くっついて 見えない ように。deep6 で 足した）。
// w ＝ ゆびの ねもとの はば（2本 あわせて）、len ＝ ゆびの 長さ、gap ＝ 先の すきま（はんぶん）、blunt ＝ 先を まるく する か、teeth ＝ かみあわせの 歯の 数
function openChela(ctx, a0, a, w, len, C, { gap = 1, blunt = false, teeth = 3, toothR = 0.07, curl = 0 } = {}) {
  const dx = a[0] - a0[0];
  const dy = a[1] - a0[1];
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const nx = -uy;
  const ny = ux;
  const P = (u, v, k) => (k ? [a[0] + ux * u + nx * v, a[1] + uy * u + ny * v, 1] : [a[0] + ux * u + nx * v, a[1] + uy * u + ny * v]);
  const g = (u) => 0.04 * w + (gap - 0.04 * w) * Math.max(0, u / len) ** 1.2; // すきまの はんぶん（ねもとで ほぼ 0 → 先で gap）
  for (const s of [1, -1]) {
    const bend = s < 0 ? curl * len : 0; // うごく ゆびは 先が すこし 内へ まがる
    const tip = blunt
      ? [P(len * 0.84, s * (g(len) + 0.26 * w)), P(len * 1.02, s * (g(len) + 0.12 * w) - bend * 0.3), P(len * 0.94, s * g(len) - bend * 0.3)]
      : [P(len * 0.78, s * (g(len) + 0.2 * w)), P(len * 1.04, s * (g(len) * 0.6) - bend, 1), P(len * 0.88, s * g(len) - bend * 0.5)];
    // かみあわせがわ（すきまに むく ふち）は なめらかに。歯は あとで まるい こぶと して のせる
    const pts = [P(-1, s * 0.5 * w), P(len * 0.3, s * 0.49 * w), P(len * 0.62, s * 0.4 * w), ...tip, P(len * 0.6, s * g(len * 0.6)), P(len * 0.25, s * g(len * 0.25)), P(-1, s * 0.04 * w)];
    shape(ctx, pts, s > 0 ? C.finger : C.finger2, null);
    within(ctx, pts, () => {
      const [tx, ty] = P(len, s * (g(len) + 0.1 * w));
      ctx.fillStyle = rgrad(ctx, tx, ty, len * 0.75, [`rgba(${C.tip},0.75)`, `rgba(${C.tip},0.3)`, `rgba(${C.tip},0)`]);
      ctx.fillRect(tx - len * 1.5, ty - len * 1.5, len * 3, len * 3);
      stroke(ctx, [P(0, s * w * 0.36), P(len * 0.55, s * w * 0.32)], C.hi, w * 0.12);
    });
    shape(ctx, pts, null, C.edge, 0.38);
    // 歯: ゆびの ふちに 半分 でる まるい こぶ（ふぞろいな 大きさ・間かく）
    for (let k = 0; k < teeth; k++) {
      const u = len * (0.22 + (0.6 * (k + 0.3 * (k % 2))) / teeth);
      const rr = toothR * w * (k % 2 ? 0.85 : 1.1);
      const [x, y] = P(u, s * (g(u) + (blunt ? rr * 0.4 : -rr * 0.2))); // こぶの 中心は ゆびの 中（すきまへは ひくく でる だけ）
      if (blunt) {
        // ゆびと 同じ 色で ぬり、ふちの 線は すきまがわ だけ（ゆびから はなれた 玉に 見えない ように）
        disc(ctx, x, y, rr, s > 0 ? C.finger : C.finger2);
        const th = Math.atan2(-s * ny, -s * nx);
        ctx.beginPath();
        ctx.arc(x, y, rr, th - PI * 0.36, th + PI * 0.36);
        ctx.strokeStyle = C.edge;
        ctx.lineWidth = 0.3;
        ctx.stroke();
      } else disc(ctx, x, y, rr * 0.5, 'rgba(255,240,220,0.95)', C.edge, 0.15);
    }
  }
}

// あし 1本（上から）。J = 関節の 点（つけね → … → 先）、W = 関節ごとの 太さ（J より 1つ 少ない）。
// 先の ふしから 描いて、つけねがわの ふしが 上に かさなる（つなぎめに うすい 色の まく）。last = 'dactyl'（つめ）か 'chela'（はさみ）。
// flat = 平たい あし（ふしの まんなかに うすい すじ。ズワイガニの なかまの ひらたい あし）
function tkLeg(ctx, J, W, C, { last = 'dactyl', curl = 0.05, fingers = 5.6, flat = 0, palm = 0.07, collar = true, swellM = 0.07, open = null } = {}) {
  const n = J.length;
  if (last === 'dactyl') tkDactyl(ctx, J[n - 2], J[n - 1], W[n - 2] * 0.95, C, curl);
  else if (open) openChela(ctx, J[n - 2], J[n - 1], W[n - 2], fingers, C, open);
  else tkChela(ctx, J[n - 2], J[n - 1], W[n - 2], fingers, C, curl);
  for (let i = n - 3; i >= 0; i--) {
    const a = J[i];
    const b = J[i + 1];
    const s = tkSeg(a, b, W[i], W[i + 1], last === 'chela' && i === n - 3 ? palm : i === 1 ? swellM : 0.07); // palm = てのひらの ふくらみ、swellM = 長い ふし（長節）の ふくらみ
    // つなぎめの まく（この ふしの 先から すこし のぞく。collar = false なら 描かない）
    const wj = W[i + 1];
    if (collar && !(last === 'chela' && i === n - 3)) shape(ctx, ell(b[0] + s.ux * wj * 0.3, b[1] + s.uy * wj * 0.3, wj * 0.2, wj * 0.32, 12, Math.atan2(s.uy, s.ux)), C.membrane, C.edge, 0.25);
    shape(ctx, s.pts, C.base, null);
    within(ctx, s.pts, () => {
      const w = (W[i] + W[i + 1]) / 2;
      const isFlat = flat && s.l > w * 2.5;
      // まるみ: 光（左上）の あたる ふちを あかるく、反対がわの ふちを くらく。平たい ふしは ふちの 細い 面だけ（まんなかは 平らな 1色）
      for (const sd of [1, -1]) {
        const lit = -(s.nx * sd * 0.55 + s.ny * sd * 0.83);
        const e0 = [a[0] + s.nx * sd * W[i] * 0.5, a[1] + s.ny * sd * W[i] * 0.5];
        const e1 = [b[0] + s.nx * sd * W[i + 1] * 0.5, b[1] + s.ny * sd * W[i + 1] * 0.5];
        if (lit > 0.15) stroke(ctx, [e0, e1], C.hi, w * (isFlat ? 0.28 : 0.5), false);
        else if (lit < -0.15) {
          stroke(ctx, [e0, e1], C.lo, w * (isFlat ? 0.5 : 0.95), false);
          stroke(ctx, [e0, e1], C.lo2, w * (isFlat ? 0.22 : 0.4), false);
        }
      }
      const ls = Math.sign(-(s.nx * 0.55 + s.ny * 0.83)) || 1; // 光の あたる がわ
      const line = (off, from, to) => [[a[0] + s.ux * s.l * from + s.nx * off * w, a[1] + s.uy * s.l * from + s.ny * off * w], [b[0] - s.ux * s.l * to + s.nx * off * w, b[1] - s.uy * s.l * to + s.ny * off * w]];
      if (isFlat) {
        // 平たい あし（長い ふし）: まるい つつの 光は 出さず、かげがわの ふちに そって 細い かどの 線（平たい 板の ふち）
        stroke(ctx, line(-ls * 0.27, 0.08, 0.06), C.lo2, Math.max(0.3, w * 0.08 * flat), false);
        stroke(ctx, line(-ls * 0.2, 0.1, 0.08), C.hi, Math.max(0.22, w * 0.06), false);
      } else {
        // せなかがわの 細い 光（つつの まるみ）
        stroke(ctx, line(ls * 0.2, 0.1, 0.08), C.shine, w * 0.14, false);
      }
    });
    shape(ctx, s.pts, null, C.edge, 0.42);
  }
}

// あしの 関節の 点: つけねと、[長さ, 角度（度。0 ＝ 右、＋ ＝ 下）] の 列（deep4.js の タカアシガニの joints と 同じ）
function joints(base, segs) {
  const J = [base];
  let [x, y] = base;
  for (const [l, a] of segs) {
    x += Math.cos((a * PI) / 180) * l;
    y += Math.sin((a * PI) / 180) * l;
    J.push([x, y]);
  }
  return J;
}

// 右がわの あしの 指定から 左がわを 作る（角度を うつして、ふしごとに すこし ずらす。ぴったり 対称の 標本の 形に しない）
function mirrorLeg(l, tw) {
  return { ...l, base: [-l.base[0], l.base[1]], segs: l.segs.map(([len, a], k) => [len, 180 - a + (tw[k] ?? 0)]), curl: -(l.curl ?? 0.05) };
}

// ---------- イカ・タコ ----------

// ホタルイカ（よこから すこし 上を 見た すがた・左むき。もとは deep3.js の ダイオウイカ）
// 資料の 数字: 胴（外とう膜）6〜7cm。ここでは 胴 76（えり −15 → 先 61）・胴の 高さ 23.6（胴の 長さの 0.31。ずんぐりした 円すい）。
// ひれは 胴の うしろ 40%（x 30 → 62。ここでは 長さ 32）に ひしがた。いちばん ひろい かどは ひれの まんなか（x 45）。
// 目は 大きい（さしわたし 12.4 ＝ 胴の 長さの 0.16）。うで 8本は みじかく（胴の 0.4 ＝ 30）、まとまって 前へ のびる（ひらきは ±12）。しょくわん 2本は うでより すこし 長く 細い（42）。
// いちばん 下（4ばんめ）の 2本の うでの 先に 大きな 発光器が 3つずつ（くろい 色素に つつまれた つぶ。ひかると あおく 強い）。
// からだは すきとおり、あかちゃいろ〜むらさきの 色素の つぶが びっしり。おなかがわ（胴・あたま・うで）に あおく ひかる 小さな 点が たくさん、目の 下に 大きめの 点が 5つ
const FF_ARMS = [
  // [つけね, むき（度。180 ＝ 左）, まがり, 長さ, むこうがわか, いちばん 下（4ばんめ）か]。うでは まとまって 前へ のびる（ひろげると ほうきや クモに 見える）
  [[-28, -4.2], 188, -0.4, 29, true, false],
  [[-28.4, -1.4], 183, 0.2, 31, true, false],
  [[-28.4, 1.6], 177, 0.4, 31, true, false],
  [[-28, 4.4], 172, 0.3, 30, true, true],
  [[-29, -5.2], 191, -0.6, 29, false, false],
  [[-29.8, -2.2], 185, -0.2, 32, false, false],
  [[-29.8, 1.4], 179, 0.5, 32, false, false],
  [[-29.2, 4.8], 169, 0.9, 31, false, true],
];
const FF_W = [3.8, 3.4, 2.9, 2.3, 1.7, 1.15, 0.7];
const fireflySquid = {
  group: 'squid', level: 1, similar: ['bobtailSquid', 'strawberrySquid', 'giantSquid', 'diamondSquid'],
  box: [-70, -18, 63, 18],
  draw(ctx) {
    const edge = '#6e2a26';
    const skin = lgrad(ctx, 0, -13, 0, 13, ['#b0645a', '#c47a6c', '#d8988a', '#eebcae']); // せなかは 色素が こく、おなかは すける
    const armSkin = lgrad(ctx, -70, -10, -30, 14, ['#c88274', '#b86c60', '#d29486']);
    const dots = (pts, n, seed) => {
      sprinkle(ctx, pts, n, 0.55, 'rgba(120,38,32,0.5)', seed);
      sprinkle(ctx, pts, Math.round(n * 0.4), 0.8, 'rgba(100,36,76,0.32)', seed + 1);
    };
    // あおく ひかる 小さな 点（白い カードでも 見える ように あおい ふち）
    const blue = { halo: 3, color: '#e6f6ff', ring: 'rgba(40,110,210,0.85)', tint: '80,160,255' };
    const arms = FF_ARMS.map(([b, a0, bend, L, far, fourth]) => ({ A: snake(armSpine(b, a0, bend, L), FF_W, 36), far, fourth }));
    // しょくわん（ほそく、先が すこし ひろがる）
    const TW = [1.7, 1.2, 1.05, 1, 1, 1, 1.1, 1.9, 2.5, 2.1, 0.9];
    const tents = [
      snake([[-27, -1.6], [-38, -4.6], [-48, -7.6], [-57, -9.6], [-64, -10.4], [-70, -9.4]], TW, 48),
      snake([[-27, 2.4], [-38, 5.8], [-48, 9], [-57, 11.4], [-64, 12.4], [-69, 11.6]], TW, 48),
    ];
    // ひれ（ひしがた 2まい。上から すこし 見て いるので 上と 下に 見える）
    const fins = mirrorY([[62.6, 0, 1], [56, -6], [49, -12.4], [45, -16.6, 1], [39, -12.6], [33, -7.6], [29, -3.6], [28, 0, 1]]);
    // 胴（えり → 先。円すいで、先は ひれの 中で とがる）
    const mantle = [[-15, -10.6], [-6, -11.8], [4, -11.8], [14, -11], [24, -9.4], [34, -7], [44, -4.6], [52, -2.6], [61, 0, 1], [52, 2.8], [44, 5.2], [34, 7.8], [24, 10.2], [14, 11.6], [4, 12.2], [-6, 12], [-15, 11], [-16.4, 5.4], [-16.8, 0], [-16.4, -5.4]];
    const head = [[-17, -8], [-22, -9], [-27, -8.4], [-30.6, -5.6], [-31.6, 0], [-30.6, 5.4], [-27, 8.4], [-21, 9.4], [-15, 8.6], [-14, 0]];
    const funnel = [[-16, 7.4], [-20, 9.6], [-24.4, 10.6], [-25.4, 12.2], [-19, 12.4], [-15, 10.6]];
    // うで 1本: ぬり・色素の つぶ・ふちの 線（むこうがわは くらく）
    const drawArm = ({ A, far, fourth }, seed) => {
      squidArm(ctx, A, { fill: armSkin, rgb: '110,42,38', K: [-29, 0], r0: 3, r1: 7, far: far ? 0.2 : 0, lw: 0.4, dots: (pts) => dots(pts, 26, seed) });
      // 4ばんめの うでの 先の 発光器 3つ（くろい つぶ。まわりに 強い あおい 光の ぼかし）
      if (fourth) {
        for (const t of [0.74, 0.84, 0.94]) {
          const [x, y] = onSnake(A, t);
          const r = far ? 1.25 : 1.5;
          ctx.fillStyle = rgrad(ctx, x, y, r * 3.4, ['rgba(90,170,255,0.55)', 'rgba(90,170,255,0.18)', 'rgba(90,170,255,0)']);
          ctx.beginPath();
          ctx.arc(x, y, r * 3.4, 0, PI * 2);
          ctx.fill();
          disc(ctx, x, y, r, rgrad(ctx, x - r * 0.3, y - r * 0.3, r * 1.2, ['#3a3a4c', '#0c0c14']), 'rgba(30,70,150,0.9)', 0.3);
          disc(ctx, x - r * 0.35, y - r * 0.35, r * 0.3, 'rgba(200,230,255,0.9)');
        }
      }
    };
    // ① むこうがわの うで・しょくわん
    arms.forEach((a, k) => { if (a.far) drawArm(a, 3100 + k * 3); });
    tents.forEach((t, k) => {
      squidArm(ctx, t, { fill: armSkin, rgb: '110,42,38', K: [-29, 0], r0: 3, r1: 7, far: 0.1, lw: 0.35, dots: (pts) => sprinkle(ctx, pts, 26, 0.45, 'rgba(120,38,32,0.5)', 3130 + k) });
    });
    // ② ひれ（すきとおって うすい。胴の 下に しく）
    shape(ctx, fins, lgrad(ctx, 30, -16, 60, 16, ['rgba(214,150,136,0.92)', 'rgba(226,170,156,0.9)', 'rgba(240,200,188,0.9)']), null);
    within(ctx, fins, () => {
      dots(fins, 120, 3140);
      // ひれの こまかい すじ（ひれの ねもとから 外へ）
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) stroke(ctx, [[31 + k * 4.4, s * 2], [36 + k * 3.8, s * (15 - Math.abs(k - 3) * 1.8)]], 'rgba(130,60,50,0.16)', 0.4, false);
    });
    volume(ctx, fins, { dark: 0.12, wide: 2.4 });
    shape(ctx, fins, null, edge, 0.45);
    // ③ 胴（すきとおる。中の 内ぞうが うっすら 見える）
    shape(ctx, mantle, skin, null);
    within(ctx, mantle, () => {
      shape(ctx, ell(18, 1, 22, 5.6, 20, -0.04), 'rgba(110,40,36,0.16)', null);
      stroke(ctx, [[-14, -9.6], [10, -10.2], [36, -6.2], [56, -1.4]], 'rgba(255,236,228,0.35)', 2.2); // せなかの 光
    });
    dots(mantle, 360, 3150);
    volume(ctx, mantle, { dark: 0.16, wide: 3.4, light: 0.1 });
    gloss(ctx, mantle, -2, -8, 18, 0.28);
    shape(ctx, mantle, null, edge, 0.5);
    // ④ あたま・ろうと
    shape(ctx, funnel, '#dca092', edge, 0.4);
    shape(ctx, head, lgrad(ctx, 0, -9, 0, 9, ['#b86e62', '#cc8878', '#e6b0a2']), null);
    dots(head, 50, 3160);
    volume(ctx, head, { dark: 0.12, wide: 2.4 });
    shape(ctx, head, null, edge, 0.45);
    stroke(ctx, [[-15.2, -9.6], [-14.2, 0], [-15.2, 9.8]], 'rgba(255,230,220,0.4)', 0.8); // えりの ふち
    // ⑤ 大きな 目（ぎんいろの 目に 大きな まるい ひとみ）
    const [ex, ey] = [-23, -1.4];
    disc(ctx, ex, ey, 6.2, rgrad(ctx, ex - 2, ey - 2, 8, ['#d29080', '#a65a4c']), 'rgba(90,30,24,0.6)', 0.35);
    disc(ctx, ex, ey, 5.2, rgrad(ctx, ex - 1.6, ey - 1.8, 6.4, ['#f4f6f6', '#c8d0d4', '#808c94']), 'rgba(40,24,24,0.8)', 0.4);
    disc(ctx, ex + 0.2, ey + 0.2, 3.5, '#0e0a0c');
    disc(ctx, ex - 1.3, ey - 1.4, 1, 'rgba(255,255,255,0.9)');
    // ⑥ 手前の うで（つけねは まとまった ふくらみ。うでが あたまに ささった ぼうに 見えない ように）
    shape(ctx, ell(-31.2, 0.4, 3.6, 6.8, 16), armSkin, null);
    arms.forEach((a, k) => { if (!a.far) drawArm(a, 3170 + k * 3); });
    // ⑦ あおく ひかる 点（おなかがわ。胴の 下 半分・あたまの 下・うでの 下がわ）。ならべずに ちらす
    const r = seeded(3190);
    for (let i = 0; i < 70; i++) {
      const x = -14 + r() * 70;
      const y = 1.5 + r() * 11;
      if (inside(mantle, x, y) && y > 2 + (x - 10) * 0.02) glow(ctx, x, y, 0.42 + r() * 0.22, blue);
    }
    for (let i = 0; i < 9; i++) glow(ctx, -29 + r() * 13, 4.6 + r() * 4, 0.42 + r() * 0.2, blue);
    arms.forEach((a, k) => {
      if (a.far) return;
      for (const t of [0.12 + k * 0.03, 0.3 + r() * 0.1, 0.5 + r() * 0.1]) glow(ctx, ...onSnake(a.A, t, 0.45), 0.4 + r() * 0.15, blue);
    });
    // 目の 下の 大きめの 5つ
    for (let k = 0; k < 5; k++) {
      const a = ((150 - k * 30) * PI) / 180;
      glow(ctx, ex + Math.cos(a) * 7.2, ey + Math.sin(a) * 7.2 * 0.9 + 0.6, 0.85, blue);
    }
  },
};

// ダイオウホウズキイカ（よこから すこし 上を 見た すがた・左むき。もとは deep3.js の ダイオウイカ。ダイオウイカより ずっと ずんぐり）
// 資料の 数字（テパパ博物館の 標本）: 胴 2.5m・ぜんぶで 4.2m。ここでは 胴 104（えり −8 → 先 96）・ぜんぶ 186 で 胴は 0.56。
// 胴は たる形で 太い（高さ 42 ＝ 胴の 長さの 0.4。ダイオウイカは 0.26）。ひれは 胴の うしろ 半分に 大きく まるく ひろがる（2まいで ハート形。はば 72）。
// 目は どうぶつで いちばん 大きい（27cm）→ ここでは ぎんいろの 目の さしわたし 24（胴の 高さの 0.55。ダイオウイカより はっきり 大きく）。目の まわりは うでの つけねに かくさない。
// うで 8本は 太く みじかい（長さ 44 ＝ 胴の 0.42。ダイオウイカは 胴と 同じ くらい）。しょくわん 2本は うでより すこし 長い だけ（58）で、先に こん棒。
// しょくわんは うでの たばの 中を まえ・すこし 下へ のび、こん棒は 外へ まげない（はさみに 見えない ように）。
// うでの まんなかと しょくわんの こん棒に かぎづめが ならぶ（この イカだけの とくちょう）。色は こい あか〜えんじ色で つやは すくない。
// 生きた おとなの 写真は ない（2025年の 動画は すきとおった 子ども）ので、標本の 形と 色で 描く
const CS_ARMS = [
  // [つけね, むき（度）, まがり, 長さ, むこうがわか, かぎを ならべる ふち]。うでは ひらかず、まえへ ゆるく まとまって のびる（ひらきは ±12°。
  // ひろげると かぎの ならぶ うでが 口を あけた つめに 見える）
  [[-35.4, -7], 192, -0.2, 38, true, 0],
  [[-36.6, -2.6], 184, -0.6, 44, true, 0],
  [[-36.6, 2.4], 178, 0.6, 42, true, 0],
  [[-35.4, 7], 171, 0.2, 39, true, 0],
  [[-36, -9], 196, -0.9, 41, false, 1],
  [[-38, -3.6], 187, 0.3, 46, false, 1],
  [[-38, 3.2], 177, -0.2, 44, false, -1],
  [[-36, 8.8], 166, 0.9, 40, false, -1],
];
const CS_W = [9.6, 8.6, 7.2, 5.8, 4.4, 3, 1.6];
const colossalSquid = {
  group: 'squid', level: 2, similar: ['ghostSquid', 'giantSquid', 'fireflySquid', 'diamondSquid'],
  box: [-98, -38, 101, 38],
  draw(ctx) {
    const edge = '#3c0c0a';
    const skin = lgrad(ctx, 0, -24, 0, 24, ['#8e2a1e', '#a53c28', '#b44e34', '#c46a50']);
    const armSkin = lgrad(ctx, -80, -20, -30, 20, ['#b04a34', '#9a3424', '#b85840']);
    const matte = (pts, n, seed) => {
      sprinkle(ctx, pts, n, 0.6, 'rgba(80,14,10,0.42)', seed);
      sprinkle(ctx, pts, Math.round(n * 0.35), 0.5, 'rgba(240,170,140,0.22)', seed + 1);
    };
    const arms = CS_ARMS.map(([b, a0, bend, L, far, side]) => ({ A: snake(armSpine(b, a0, bend, L), CS_W, 40), far, side }));
    // しょくわん（うでより すこし 長い だけ。先の こん棒は ひろく）
    const TW = [4.2, 3.2, 2.8, 2.6, 2.6, 2.8, 4.6, 6.6, 7, 5.6, 2.4];
    const tents = [
      snake([[-35, -2], [-50, -3.6], [-65, -3.8], [-79, -2.4], [-89, -0.6], [-96, 0.6]], TW, 60),
      snake([[-35, 4], [-50, 7.4], [-64, 10.6], [-77, 13.2], [-87, 14.6], [-94, 15]], TW, 60),
    ];
    // ひれ（2まいで ハート形。まえの かどが まるく 大きい）
    const fins = mirrorY([[100.6, 0, 1], [98, -7], [93, -17], [86, -27], [78, -33.6], [69, -36.6], [60, -35], [53, -29], [49, -20], [47.6, -10], [48.4, -3], [50, 0, 1]]);
    // 胴（たる形。えりの ところも 太い）
    const mantle = [[-8, -17.6], [4, -20], [18, -21.6], [32, -21.6], [46, -20.2], [60, -17], [72, -12.6], [82, -7.8], [90, -3.6], [96, 0, 1], [90, 3.8], [82, 8.4], [72, 13.6], [60, 18.4], [46, 21.6], [32, 22.6], [18, 22.4], [4, 21], [-8, 18.4], [-10.6, 9], [-11.4, 0], [-10.6, -9]];
    const head = [[-9, -16.8], [-17, -18.4], [-26, -17.6], [-33.4, -13.4], [-38.4, -5], [-38.4, 4.6], [-34, 13], [-26, 17.8], [-16, 18.6], [-8.6, 16.4], [-7, 0]]; // 大きな 目が はいる ように 大きく
    const funnel = [[-10, 14.6], [-18, 17.6], [-25, 19.2], [-26.4, 21.6], [-16, 22.2], [-9, 19.4]];
    const drawArm = ({ A, far, side }, seed) => {
      squidArm(ctx, A, { fill: armSkin, rgb: '60,12,10', K: [-35, 0], r0: 6, r1: 13, far: far ? 0.3 : 0, lw: 0.55, dots: (pts) => matte(pts, 60, seed) });
      if (!side) return;
      // うちがわの きゅうばん（小さく、2れつ ちぐはぐに）
      within(ctx, A.outline, () => {
        const r = seeded(seed + 7);
        for (let i = 3; i < 37; i += 2) {
          const [x, y] = onSnake(A, i / 39, side * (i % 4 === 1 ? 0.35 : 0.62));
          disc(ctx, x, y, Math.max(0.3, A.wAt(i / 39) * (0.07 + r() * 0.04)), '#dfa08a', 'rgba(90,24,16,0.5)', 0.2);
        }
      });
      // かぎづめ（うでの まんなかの あたり。ふちから 外へ 出て、先は うでの つけねがわへ まがる）
      hooksAlong(ctx, A, 0.26, 0.74, side, 3.1, seed + 9);
    };
    // ① むこうがわの うで・しょくわん
    arms.forEach((a, k) => { if (a.far) drawArm(a, 3200 + k * 3); });
    tents.forEach((t, k) => {
      squidArm(ctx, t, { fill: armSkin, rgb: '60,12,10', K: [-35, 0], r0: 6, r1: 13, far: 0.12, lw: 0.5, dots: (pts) => matte(pts, 70, 3230 + k * 2) });
      // こん棒の かぎづめ（こん棒の うちがわに ふぞろいに）
      hooksAlong(ctx, t, 0.66, 0.92, k === 0 ? 1 : -1, 3.2, 3236 + k);
    });
    // ② ひれ（胴の 下に しく。大きく まるい）
    shape(ctx, fins, lgrad(ctx, 50, -36, 96, 36, ['#a8442e', '#b25038', '#c2644a']), null);
    within(ctx, fins, () => {
      matte(fins, 260, 3240);
      for (const s of [-1, 1]) for (let k = 0; k < 9; k++) stroke(ctx, [[51 + k * 5.2, s * 3], [54 + k * 4.6, s * (35 - Math.abs(k - 3) * 2.6)]], 'rgba(70,12,8,0.14)', 0.5, false);
    });
    volume(ctx, fins, { dark: 0.16, wide: 4 });
    shape(ctx, fins, null, edge, 0.55);
    // ③ 胴
    shape(ctx, mantle, skin, null);
    within(ctx, mantle, () => {
      stroke(ctx, [[-6, -17], [20, -19.6], [50, -17], [80, -7], [94, -1]], 'rgba(255,200,170,0.22)', 3.4); // せなかの 光
      stroke(ctx, [[-4, 19], [30, 21], [64, 16], [88, 5]], 'rgba(60,6,4,0.18)', 4); // おなかの かげ
    });
    matte(mantle, 520, 3250);
    volume(ctx, mantle, { dark: 0.2, wide: 5.4, light: 0.08 });
    gloss(ctx, mantle, 12, -12, 26, 0.12);
    shape(ctx, mantle, null, edge, 0.6);
    // ④ あたま・ろうと
    shape(ctx, funnel, '#b0503a', edge, 0.45);
    shape(ctx, head, lgrad(ctx, 0, -16, 0, 16, ['#9a3424', '#ac4632', '#bc5e46']), null);
    matte(head, 90, 3260);
    volume(ctx, head, { dark: 0.16, wide: 3.4 });
    shape(ctx, head, null, edge, 0.5);
    stroke(ctx, [[-8.4, -16.6], [-6.8, 0], [-8.4, 17.4]], 'rgba(255,200,176,0.3)', 1.1); // えりの ふち
    // ⑤ とても 大きな 目（まぶたの ふくらみ → ぎんいろの 目 → 大きな ひとみ）
    const [ex, ey] = [-21.4, -0.6];
    disc(ctx, ex + 0.4, ey + 0.5, 14, 'rgba(60,8,6,0.35)');
    disc(ctx, ex, ey, 13.8, rgrad(ctx, ex - 3.4, ey - 4.2, 16, ['#c2624a', '#922e20', '#5e140e']), 'rgba(50,8,6,0.7)', 0.45);
    disc(ctx, ex, ey, 12, rgrad(ctx, ex - 3, ey - 3.4, 14, ['#eef0f0', '#b8c2c8', '#6c7880']), 'rgba(30,16,16,0.85)', 0.45);
    disc(ctx, ex + 0.3, ey + 0.3, 8, '#0c0808');
    disc(ctx, ex - 2.6, ey - 2.8, 2, 'rgba(255,255,255,0.9)');
    disc(ctx, ex + 2.8, ey + 2.6, 0.7, 'rgba(255,255,255,0.5)');
    // ⑥ 手前の うで（つけねは まとまった 太い ふくらみ）
    shape(ctx, ell(-37.6, 0, 4.4, 12, 18), armSkin, null);
    arms.forEach((a, k) => { if (!a.far) drawArm(a, 3270 + k * 3); });
  },
};

// ジュウモンジダコ（ダンボオクトパス。前から すこし 上を 見た すがた。そこの 上に うかぶ。もとは deep3.js の メンダコの まくの 描き方）
// 資料の 数字: 20〜30cm。あたまと 胴は 1つの まるい ドーム（ベルの 形。ここでは はば 52・高さ 58）。メンダコの ような 平たい パンケーキでは ない。
// 胴の 上の 左右に 耳の ような 大きな ひれ（長さ 31 ＝ 胴の 高さの 0.55。メンダコの 小さな ひれの 3ばい）。ひれを はばたいて およぐ。
// 8本の うでは 先の 近くまで まくで つながり、ドームの 下で ひらいた かさ（スカート）の ように 下へ ひろがる（はば 116）。
// うでの うら（口がわ）には きゅうばんが 1れつ、その 両がわに ほそい ひげ（触毛）が ならぶ → まいた うでの 先で 見せる。
// まいた うでは まくの 中の いちばん 外の うでの すじが そのまま ふちから 出て まく（べつの 部品を はりつけた ように 見せない）。ひげは 小さな カードでも 見える 長さ・太さに する。
// 目は 大きめ。色は すきとおった うすい ピンク〜もも色（ゼリーの よう）
const DUMBO_RIM = { y: 33, rx: 53, ry: 8.4 };
const dumboAt = (th, k = 1) => {
  // かさの ふち（th = まわりの 角度。うでの 先は 22.5°＋45°ごと。うでの あいだは 上へ くぼむ）
  let u = ((th - PI / 8) / (PI / 4)) % 1;
  if (u < 0) u += 1;
  const sag = 5.6 * Math.sin(PI * u) ** 1.3 * k;
  return [Math.cos(th) * DUMBO_RIM.rx * (1 - 0.03 * Math.sin(PI * u)), DUMBO_RIM.y + Math.sin(th) * DUMBO_RIM.ry - sag];
};
const dumboOctopus = {
  group: 'octopus', level: 2, similar: ['flapjackOctopus', 'vampireSquid'],
  box: [-78, -57, 78, 48],
  draw(ctx) {
    const edge = '#b0604c';
    const rgbE = '176,96,76';
    // かさ（まく）の りんかく: ドームの 下 → 左の よこ → 前の ふち → 右の よこ
    const rim0 = [-dumboAt(PI)[0], dumboAt(PI)[1]]; // ふちの 線の 右はし（左右 同じ）
    const side = (s) => {
      const out = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        out.push([s * (21 + (rim0[0] - 21) * t ** 0.9 + 7.6 * Math.sin(PI * t) ** 0.9 * (1 - t * 0.45)), -26 + (rim0[1] + 26) * t]); // ドームの 下に もぐって はじまる（ドームが すけても 白が 見えない ように）。かさの ように すこし 外へ ふくらみ、下の はしは ふちの 線の はじまりに ぴったり つながる（くいちがうと かぎの ような でっぱりに 見える）
      }
      return out;
    };
    const rimF = [];
    for (let i = 0; i <= 64; i++) rimF.push(dumboAt(PI - (i / 64) * PI));
    const web = [...side(-1), ...rimF.slice(1, -1), ...side(1).reverse()];
    // うでの 先: 手前の まんなかの 2本は ふちから すこし 出る（あいだの まくは 上へ くぼむ）。手前の いちばん 外の 2本は まくの 中の すじが
    // そのまま ふちから 出て 外・上へ まき あがり、口がわを 見せる（③）。おくの うでは かさの むこうで 見えない。
    // 先は ふちの むき（下・すこし 外）へ まっすぐ のびる（よこへ まげると かぎづめに 見える）
    const frontArms = [22.5, 67.5, 112.5, 157.5].map((d) => (d * PI) / 180);
    const tips = frontArms.slice(1, 3).map((th) => {
      const [x, y] = dumboAt(th, 0);
      const lean = x / 53;
      return snake([[x * 0.98, y - 4], [x + lean * 0.9, y + 0.4], [x + lean * 2, y + 3.4], [x + lean * 2.8, y + 5.4]], [4.6, 3.6, 2, 0.6], 16);
    });
    // ① 耳の ような ひれ（ドームの うしろから 出る。ねもとが ほそく、先が ひろい しゃもじ形）
    const ear = (s, ang, L) => {
      const T = turner(0, 0, ang, s * 19, -31);
      const pts = T.all([[0, -4.4], [L * 0.25, -5.4], [L * 0.5, -8.6], [L * 0.75, -10.4], [L * 0.94, -8], [L, -2], [L * 0.97, 4.4], [L * 0.82, 9], [L * 0.58, 9], [L * 0.3, 5.6], [0, 4.4]]);
      shape(ctx, pts, lgrad(ctx, ...T(0, 0), ...T(L, 0), ['#e8a490', '#f2bca8', 'rgba(248,212,198,0.95)']), null);
      within(ctx, pts, () => {
        stroke(ctx, T.all([[0, 0], [L * 0.45, -0.4], [L * 0.8, -0.2]]), 'rgba(176,90,70,0.32)', 1.6); // ひれを ささえる なんこつ
        for (let k = 0; k < 7; k++) stroke(ctx, T.all([[L * (0.36 + k * 0.08), -0.4], [L * (0.42 + k * 0.08), k % 2 ? -9 : 8.6]]), 'rgba(176,90,70,0.12)', 0.5, false);
        shape(ctx, pts, null, 'rgba(255,240,232,0.5)', 2.4); // ふちは うすく すける
      });
      volume(ctx, pts, { dark: 0.08, wide: 2.4, light: 0.1 });
      shape(ctx, pts, null, edge, 0.55);
      return T;
    };
    ear(1, -0.36, 33);
    ear(-1, PI + 0.22, 31);
    // ② まいて うら（口がわ）を 見せる うでの 先 2本（手前の いちばん 外の うで）。かさの かど（ふちの はし rim0 と うでの 先 th の あいだ）が
    // そのまま うでの ねもとに なり、外へ 出て すぐ 上へ まき あがる（まくは うでの 両わきに つく ので、まくの ふちが うでの ふちに つながる）。
    // まくより 先に 描いて、ねもとを まくの 下に かくす。まくの ふちの 線も ここでは 引かない（べつの 部品を はりつけた ように 見せない）。
    // まきの 外がわが 口がわ: きゅうばんが 1れつ、その 両がわに ひげ（触毛）が 1本ずつ（外の ひげは うでの ふちから 白地へ 出る）
    const corner = (s) => {
      const a = [s * rim0[0], rim0[1]];
      const b = dumboAt(s < 0 ? frontArms[3] : frontArms[0], 0);
      return { a, b, B: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
    };
    for (const s of [-1, 1]) {
      const { B } = corner(s);
      const [x, y] = B;
      const k = 1.2; // まきの 大きさ
      const C = snake([[x - s * 5.6, y - 4.6], [x, y], ...[[4.4, 3.6], [9.6, 5.6], [14.8, 4.8], [18.6, 1.2], [19.8, -4], [18, -9], [13.6, -11.2], [9.4, -9.6], [8, -5.4], [10, -2.4], [12.8, -3.2]].map(([u, v]) => [x + s * u * k, y + v * k])],
        [9.6, 8.6, 6, 4.8, 4.2, 3.6, 3, 2.5, 2, 1.6, 1.25, 0.9, 0.6], 56);
      const oral = s < 0 ? C.up : C.down; // まきの 外がわ（中心から はなれる がわ）が 口がわ
      const sideO = s < 0 ? -1 : 1; // onSnake の 口がわの むき
      shape(ctx, C.outline, lgrad(ctx, x - s * 3, y - 3, x + s * 18, y + 4, ['#f2c0ab', '#eeb4a0', '#f2bea9', '#f6cbb8']), null); // ねもとは まくと 同じ 色（さかいめを 見せない）
      within(ctx, C.outline, () => {
        stroke(ctx, (s < 0 ? C.down : C.up).slice(8), 'rgba(176,90,70,0.3)', 1.8); // まきの 内がわの かげ
        stroke(ctx, oral.slice(8), 'rgba(255,236,226,0.75)', 2.6); // 口がわの うすい 帯
      });
      stroke(ctx, [...C.up.slice(4), C.outline[C.up.length + 1], ...C.down.slice(4).reverse()], edge, 0.5);
      // ひげ（きゅうばんの 両がわに 1本ずつ。外がわの ひげは うでの ふちから 外へ 出て、内がわの ひげは はだの 上に ねる）
      ctx.beginPath();
      const suckers = [];
      for (let i = 10; i < 50; i += 2) {
        const t = i / 55;
        const e = oral[i];
        const cc = C.c[i];
        const nl = Math.hypot(e[0] - cc[0], e[1] - cc[1]) || 1;
        const nx = (e[0] - cc[0]) / nl; // 口がわへの むき
        const ny = (e[1] - cc[1]) / nl;
        const tx = C.c[i + 1][0] - C.c[i - 1][0];
        const ty = C.c[i + 1][1] - C.c[i - 1][1];
        const tl = Math.hypot(tx, ty) || 1;
        const len = 2.5 * (i % 4 ? 0.85 : 1) * Math.min(1, C.wAt(t) / 2.2);
        suckers.push([onSnake(C, t, sideO * 0.55), C.wAt(t)]);
        const o = onSnake(C, t, sideO * 0.86); // 外の ひげ: ふちの すこし 内から 外へ（すこし 先がわへ ねかせる）
        ctx.moveTo(o[0], o[1]);
        ctx.lineTo(o[0] + nx * len + (tx / tl) * len * 0.35, o[1] + ny * len + (ty / tl) * len * 0.35);
        const q = onSnake(C, t, sideO * 0.28); // 内の ひげ: きゅうばんの 内がわから うでの まんなかへ
        ctx.moveTo(q[0], q[1]);
        ctx.lineTo(q[0] - nx * len * 0.7 + (tx / tl) * len * 0.4, q[1] - ny * len * 0.7 + (ty / tl) * len * 0.4);
      }
      ctx.strokeStyle = 'rgba(160,70,55,0.8)';
      ctx.lineWidth = 0.7;
      ctx.lineCap = 'round';
      ctx.stroke();
      for (const [[px, py], w] of suckers) disc(ctx, px, py, Math.max(0.45, w * 0.17), '#fbe6dc', 'rgba(190,104,84,0.75)', 0.25);
    }
    // ③ かさ（まく）。ドームの 下が こく、ふちへ うすく すける
    for (const t of tips) {
      shape(ctx, t.outline, '#eaa894', null);
      stroke(ctx, [...t.up, t.outline[t.up.length + 1], ...t.down.slice().reverse()], edge, 0.4);
    }
    shape(ctx, web, lgrad(ctx, -40, -6, 30, 44, ['#f4c6b2', '#eeb39e', '#e49e88', '#d88c78']), null);
    within(ctx, web, () => {
      ctx.fillStyle = vgrad(ctx, 4, 44, ['rgba(200,110,90,0.14)', 'rgba(255,255,255,0)', 'rgba(255,236,228,0.35)']);
      ctx.fillRect(-64, -16, 128, 62);
      // うでの すじ（まくの 下の うで。ドームの 下から ふちの 先へ ふくらんで のびる）
      for (const th of frontArms) {
        const c = Math.cos(th);
        const a = [c * 12, 2];
        const m = [c * 34, 16 + Math.sin(th) * 3];
        const b = th === frontArms[0] || th === frontArms[3] ? corner(Math.sign(c)).B : dumboAt(th, 0); // 外の 2本の すじは かどの まいた うでへ つづく
        const hi = c < 0 ? 0.42 : 0.28;
        stroke(ctx, [a, m, b].map(([x, y]) => [x + 1.2, y + 0.6]), lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(170,80,62,0)', 'rgba(170,80,62,0.22)', 'rgba(170,80,62,0.14)']), 3.4);
        stroke(ctx, [a, m, b], lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(255,226,214,0)', `rgba(255,226,214,${hi})`, 'rgba(255,226,214,0.24)']), 2);
      }
      sprinkle(ctx, web, 140, 0.45, 'rgba(190,96,76,0.16)', 3300);
      // すきとおる ふち（ドームの 下の さかいと、まいた うでの ねもとの かどには 引かない）
      for (const L of [side(-1).slice(3, -2), rimF.slice(10, -10), side(1).slice(3, -2)]) stroke(ctx, L, 'rgba(255,240,234,0.34)', 4);
    });
    // ふちの 線: かど（まいた うでの ねもと）では 切る
    stroke(ctx, side(-1).slice(3, -1), edge, 0.55);
    stroke(ctx, rimF.slice(9, -9), edge, 0.55);
    stroke(ctx, side(1).slice(3, -1), edge, 0.55);
    // ④ ドーム（あたまと 胴が 1つ）: 下の ねもとは まくへ すけて つながる（さかいに 線を 出さない）
    const dome = [[-21.6, 2], [-24.6, -10], [-26, -22], [-25, -34], [-21, -44.6], [-13, -52], [0, -55], [13, -52], [21, -44.6], [25, -34], [26, -22], [24.6, -10], [21.6, 2], [11, 5.6], [0, 6.4], [-11, 5.6]];
    shape(ctx, dome, vgrad(ctx, -55, 6, ['#f0b8a2', '#eeb29c', '#e8a690', 'rgba(232,160,138,0.85)', 'rgba(232,160,138,0)']), null);
    within(ctx, dome, () => {
      ctx.fillStyle = rgrad(ctx, -9, -38, 26, ['rgba(255,236,226,0.6)', 'rgba(255,236,226,0)']);
      ctx.fillRect(-28, -56, 56, 40);
      ctx.fillStyle = rgrad(ctx, 16, -20, 24, ['rgba(176,84,62,0.2)', 'rgba(176,84,62,0)']);
      ctx.fillRect(-28, -56, 56, 62);
      sprinkle(ctx, dome.slice(0, 13), 70, 0.42, 'rgba(190,96,76,0.18)', 3310);
    });
    const domeFade = vgrad(ctx, -55, 6, [`rgba(${rgbE},0.95)`, `rgba(${rgbE},0.95)`, `rgba(${rgbE},0.8)`, `rgba(${rgbE},0)`]);
    stroke(ctx, dome.slice(0, 13), domeFade, 0.6);
    // ⑤ 目（ドームの 下の 左右。大きめで おだやか）
    for (const sx of [-1, 1]) {
      const x = sx * 12.6;
      const y = -9;
      disc(ctx, x, y, 5.2, rgrad(ctx, x - 1.6, y - 2, 6, ['#f6c4b0', '#e49a84', '#cc7c66']), 'rgba(170,80,60,0.45)', 0.35);
      disc(ctx, x, y + 0.2, 3.6, rgrad(ctx, x - 1, y - 1, 4.4, ['#5a3a36', '#1a0e0e']), 'rgba(60,24,20,0.9)', 0.3);
      disc(ctx, x - 1.1, y - 0.9, 0.9, 'rgba(255,255,255,0.9)');
      stroke(ctx, [[x - 4.6, y - 1.6], [x, y - 4.8], [x + 4.6, y - 1.6]], 'rgba(170,80,60,0.5)', 0.55); // まぶたの ふち
    }
  },
};

// ---------- エビ・カニ ----------

// いぼ（上から 見た 小さな もりあがり: かげ → いぼ → 先の 光。deep4.js の タカアシガニの bump と 同じ）
function bump(ctx, x, y, r, base, shade, hi) {
  disc(ctx, x + r * 0.22, y + r * 0.26, r, shade);
  disc(ctx, x - r * 0.06, y - r * 0.08, r * 0.8, base);
  disc(ctx, x - r * 0.3, y - r * 0.34, r * 0.32, hi);
}

// ベニズワイガニ（オス・上から。うみの ズワイガニ（sea.js）と 同じ ならべ方で、見くらべられる ように）
// 資料の 数字: オスの こうら はば 13〜17cm。こうらは まるみの ある 三角で、はばが 長さより すこし ひろい（ここでは はば 46.8・長さ 45.6）。
// ズワイガニより うしろの 左右（えらの ところ）が 外へ ふくらみ、せなかは うしろへ きゅうに 下がる（上からは うしろの はしが くらく 見える）。
// こうらの よこの ふちに つぶつぶが ならび、その 列の うしろの はしに とげが 1本。目の あいだに みじかい つの 2本。
// はさみの あし 1つい（オスは 大きめ。てのひらの はば 6.4。ゆびの あいだは すこし あいて 背景が 見える）と、ほそながく 平たい あるく あし 4つい（ズワイガニより ほそい: あしの はば ÷ こうらの はば ＝ 0.07。ズワイガニは 0.079）。
// あるく あし 1本 ＝ こうらの はばの 2ばい（あしを ひろげた はば ÷ こうらの はば ＝ 4.8。ズワイガニは 4.6）。長い ふしは まるい つつでは なく 平たい 板（ふちに かどの 線）。生きて いる ときから からだ じゅう あざやかな だいだいあか（ズワイガニは 生きて いる とき きいろっぽい ちゃいろ）
const RSC_LEGS = [
  { base: [19.6, -6.6], segs: [[5, -16], [36, -20], [7, -4], [26, 14], [15, 32]], W: [4.4, 4.2, 3.5, 3.2, 2.5], curl: -0.05 },
  { base: [22.4, -0.4], segs: [[5, 0], [40, -5], [7, 8], [27, 26], [15, 44]], W: [4.5, 4.3, 3.6, 3.3, 2.6], curl: -0.05 },
  { base: [22.2, 6.4], segs: [[5, 16], [36, 12], [7, 27], [25, 45], [14, 60]], W: [4.4, 4.2, 3.5, 3.2, 2.5], curl: -0.05 },
  { base: [18.6, 12.6], segs: [[4.6, 34], [29, 31], [6, 47], [20, 64], [12, 80]], W: [4.0, 3.8, 3.2, 2.9, 2.2], curl: -0.04 },
];
const RSC_TWEAK = [[0, -3, 4, 7, 8], [0, 3, -4, -5, -7], [0, -2, 4, 6, 5], [0, 3, -3, -5, -6]];
const redSnowCrab = {
  group: 'crab', level: 2, similar: ['carrierCrab', 'spiderCrab', 'chestnutKingCrab'],
  box: [-106, -52, 108, 63],
  draw(ctx) {
    const C = {
      edge: '#5a1206',
      base: '#ec5430',
      hi: 'rgba(255,200,166,0.45)',
      lo: 'rgba(150,24,6,0.32)',
      lo2: 'rgba(110,16,4,0.35)',
      shine: 'rgba(255,232,214,0.5)',
      membrane: '#f48a60',
      finger: '#f6a07a',
      finger2: '#e87e56',
      tip: '120,20,6',
    };
    // あるく あし（うしろの あしから 描く。前の あしが 上に かさなる）
    for (let i = 3; i >= 0; i--) {
      const L = mirrorLeg(RSC_LEGS[i], RSC_TWEAK[i]);
      tkLeg(ctx, joints(L.base, L.segs), L.W, C, { curl: L.curl, flat: 1 });
      tkLeg(ctx, joints(RSC_LEGS[i].base, RSC_LEGS[i].segs), RSC_LEGS[i].W, C, { curl: RSC_LEGS[i].curl, flat: 1 });
    }
    // はさみの あし（オス。前へ のばして 先を すこし 内へ。あるく あしより みじかい）
    for (const sd of [1, -1]) {
      const J = joints([sd * 13.6, -13], [[4, sd > 0 ? -60 : -120], [13, sd > 0 ? -38 : -144], [5, sd > 0 ? -76 : -104], [12, sd > 0 ? -104 : -78]]);
      const e = J[4];
      const d = [e[0] - J[3][0], e[1] - J[3][1]];
      tkLeg(ctx, [...J, [e[0] + d[0] * 0.01, e[1] + d[1] * 0.01]], [5.4, 5.4, 5.8, 6.8, 7], C, { last: 'chela', fingers: 8.4, open: { gap: 1.1, teeth: 3, toothR: 0.1, curl: sd * 0.04 } });
    }
    // 目（前の かどの くぼみに みじかい えで つく）
    for (const sd of [1, -1]) {
      stroke(ctx, [[sd * 4.6, -19.6], [sd * 5.8, -21.6]], C.edge, 1.8, false);
      stroke(ctx, [[sd * 4.6, -19.6], [sd * 5.8, -21.6]], '#f07a4a', 1.1, false);
      disc(ctx, sd * 6.1, -22.2, 1.15, '#2a0c06', 'rgba(255,200,170,0.5)', 0.25);
      disc(ctx, sd * 5.8, -22.6, 0.32, 'rgba(255,255,255,0.7)');
    }
    // こうら（まるみの ある 三角。うしろの 左右が 外へ ふくらむ）
    const half = [[0, -20.8], [1.4, -24.6, 1], [2.9, -21.2], [4.6, -19.8], [7.2, -20.2], [8.8, -18], [11.8, -15.2], [16, -11.2], [20.2, -5.8], [22.9, 0.2], [23.4, 6.2], [21.8, 11.8], [17.6, 16.6], [10.8, 19.8], [0, 21]];
    const cara = sym(half);
    shape(ctx, cara, rgrad(ctx, -5, -7, 30, ['#ff8e5e', '#f2603a', '#d8401e', '#a82a10']), null);
    within(ctx, cara, () => {
      // ふくらみ（胃の ところ・左右の えらの ところ・心ぞうの ところ）の 光
      for (const [x, y, r, al] of [[-1, -10, 6, 0.3], [-13, 4, 8, 0.34], [12, 4, 8, 0.16], [0, 7, 4.4, 0.2]]) {
        ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(255,226,196,${al})`, 'rgba(255,226,196,0)']);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // うしろの はしは きゅうに 下がる（くらい 帯）
      ctx.fillStyle = vgrad(ctx, 8, 22, ['rgba(110,20,6,0)', 'rgba(110,20,6,0.35)']);
      ctx.fillRect(-24, 8, 48, 14);
      // みぞ（H の 形と、えらの ところの さかい）
      const groove = (pts, w = 0.8) => {
        stroke(ctx, pts.map(([x, y]) => [x + 0.35, y + 0.5]), 'rgba(255,214,186,0.28)', 0.5);
        stroke(ctx, pts, 'rgba(110,22,6,0.45)', w);
      };
      for (const sd of [1, -1]) {
        groove([[sd * 7.6, -12.6], [sd * 5.4, -5.6], [sd * 3.6, -1.4]]);
        groove([[sd * 3.6, -1.4], [sd * 4.4, 4.6], [sd * 3.6, 10.6]], 0.7);
        groove([[sd * 5.4, -5.6], [sd * 11, -6.6], [sd * 16, -4.2]], 0.6);
      }
      groove([[-3.6, -1.4], [0, -0.6], [3.6, -1.4]], 0.6);
      sprinkle(ctx, cara, 60, 0.32, 'rgba(255,220,196,0.4)', 3400);
      sprinkle(ctx, cara, 40, 0.3, 'rgba(120,24,6,0.35)', 3401);
    });
    volume(ctx, cara, { dark: 0.2, wide: 2.6, light: 0.06 });
    shape(ctx, cara, null, C.edge, 0.6);
    // こうらの 上の 小さな いぼ（ズワイガニより すくなく 小さい）
    const rb = seeded(3402);
    const tub = (x, y, r) => bump(ctx, x, y, r, '#f6724a', 'rgba(110,24,6,0.45)', 'rgba(255,236,220,0.85)');
    for (const [x, y, r] of [[0, -15, 0.6], [-2.4, -11.6, 0.55], [2.4, -11.6, 0.55], [0, -8, 0.65], [0, 3, 0.7], [-1.6, 6.6, 0.55], [1.6, 6.6, 0.55], [0, 13.6, 0.5]]) tub(x + (rb() - 0.5) * 0.6, y + (rb() - 0.5) * 0.6, r);
    for (const sd of [1, -1]) {
      for (const [x, y, r] of [[9, -8.6, 0.6], [13, -2, 0.7], [17.4, 2.4, 0.6], [10.6, 3.6, 0.65], [15, 8.6, 0.6], [9.6, 11.6, 0.55], [12.6, -11.2, 0.5]]) tub(sd * (x + (rb() - 0.5) * 0.8), y + (rb() - 0.5) * 0.8, r);
    }
    // よこの ふちの つぶつぶ（ふちに そって ふぞろいに。列の うしろの はしに とげ 1本）
    for (const sd of [1, -1]) {
      const edgeLine = half.slice(5, 11);
      let t = 0.04;
      while (t < 0.97) {
        const f = t * (edgeLine.length - 1);
        const i = Math.min(edgeLine.length - 2, Math.floor(f));
        const u = f - i;
        const x = edgeLine[i][0] + (edgeLine[i + 1][0] - edgeLine[i][0]) * u;
        const y = edgeLine[i][1] + (edgeLine[i + 1][1] - edgeLine[i][1]) * u;
        const big = rb() < 0.45;
        bump(ctx, sd * (x - 0.4 - rb() * 0.7), y + (rb() - 0.5) * 0.6, big ? 1.1 + rb() * 0.35 : 0.65 + rb() * 0.25, '#f46a40', 'rgba(110,24,6,0.6)', 'rgba(255,236,220,0.9)');
        t += big ? 0.075 + rb() * 0.04 : 0.045 + rb() * 0.03;
      }
      shape(ctx, [[sd * 22.6, 4.2], [sd * 26.6, 7.6, 1], [sd * 22.8, 8.4]], '#f06038', C.edge, 0.4);
    }
    gloss(ctx, cara, -7, -9, 12, 0.22);
  },
};

// ユノハナガニ（オス・上から。もとは deep4.js の タカアシガニの あしの 描き方と、白い カニ（ゴエモンコシオリエビ）の はいいろの かげ）
// 資料の 数字: こうら はば 4〜5cm。こうらは かどの まるい 四角で、はばが 長さより すこし ひろい（ここでは はば 44・長さ 36.6）。
// 平たく なめらかで、色の ない まっしろ〜クリーム色（白い カードでも 形が わかる ように うすい はいいろの かげと ふちを つける）。
// 目は 小さく なって うもれ、目の えが 見えない（前の くぼみに 小さな うすい ふくらみが あるだけ）。
// はさみは 太く がっしり（右が すこし 大きい）。ゆびは みじかく、かみあわせに まるい 歯、先は うすい ちゃいろ。
// あるく あしは ほどほどに 長く（こうらの はばの 1.1ばい）平たくて、ふちに こまかい 毛
const VENT_LEGS = [
  { base: [19, -9], segs: [[4, -26], [19, -28], [5, -6], [13, 18], [9, 40]], W: [4.6, 4.4, 3.8, 3.4, 2.6], curl: -0.05 },
  { base: [21, -2], segs: [[4, -4], [21, -8], [5, 14], [14, 34], [9, 56]], W: [4.8, 4.6, 4.0, 3.6, 2.7], curl: -0.05 },
  { base: [21, 5], segs: [[4, 14], [20, 12], [5, 32], [13, 50], [8, 70]], W: [4.6, 4.4, 3.8, 3.4, 2.6], curl: -0.05 },
  { base: [18, 11.6], segs: [[4, 34], [16, 34], [4.5, 52], [11, 68], [7, 86]], W: [4.2, 4.0, 3.4, 3.0, 2.3], curl: -0.04 },
];
const VENT_TWEAK = [[0, 4, -3, -6, -6], [0, -3, 4, 6, 7], [0, 3, -4, -6, -5], [0, -2, 3, 5, 6]];
const ventCrab = {
  group: 'ventCrab', level: 3, similar: ['yetiCrab', 'redSnowCrab', 'kiwaCrab'],
  box: [-68, -47, 68, 45],
  draw(ctx) {
    // 色の ない からだ: 白〜クリーム色。かげは あたたかい うすい はいいろ（つやの 強い 白だと プラスチックに 見える ので 光は ひかえめ）
    const C = {
      edge: '#8a8070',
      base: '#f3ecdc',
      hi: 'rgba(255,252,244,0.5)',
      lo: 'rgba(140,128,108,0.22)',
      lo2: 'rgba(120,110,92,0.16)',
      shine: 'rgba(255,253,248,0.4)',
      membrane: '#e6decc',
      finger: '#f2eadb',
      finger2: '#e6dccb',
      tip: '150,108,68',
    };
    // ふちの こまかい 毛（あしを ぬる 前に 描いて、ねもとを あしで かくす）
    const hairs = (J, seed) => {
      const r = seeded(seed);
      ctx.beginPath();
      for (let i = 1; i < J.length - 1; i++) {
        const [ax, ay] = J[i];
        const [bx, by] = J[i + 1];
        const l = Math.hypot(bx - ax, by - ay) || 1;
        const ux = (bx - ax) / l;
        const uy = (by - ay) / l;
        const half = 1.8 - i * 0.2; // あしの はばの 半分（毛は ふちから すこし だけ 出る）
        for (let t = 0.12 + r() * 0.08; t < 0.94; t += 0.08 + r() * 0.06) {
          for (const sd of [1, -1]) {
            if (r() < 0.4) continue;
            const x = ax + (bx - ax) * t;
            const y = ay + (by - ay) * t;
            const h = 0.7 + r() * 0.8;
            ctx.moveTo(x, y);
            ctx.lineTo(x - uy * sd * (half + h) + ux * h * 0.7, y + ux * sd * (half + h) + uy * h * 0.7);
          }
        }
      }
      ctx.strokeStyle = 'rgba(150,140,118,0.6)';
      ctx.lineWidth = 0.28;
      ctx.lineCap = 'round';
      ctx.stroke();
    };
    for (let i = 3; i >= 0; i--) {
      const L = mirrorLeg(VENT_LEGS[i], VENT_TWEAK[i]);
      const JL = joints(L.base, L.segs);
      const JR = joints(VENT_LEGS[i].base, VENT_LEGS[i].segs);
      hairs(JL, 3500 + i * 2);
      hairs(JR, 3501 + i * 2);
      tkLeg(ctx, JL, L.W, C, { curl: L.curl, flat: 0.9, collar: false, swellM: 0.2 });
      tkLeg(ctx, JR, VENT_LEGS[i].W, C, { curl: VENT_LEGS[i].curl, flat: 0.9, collar: false, swellM: 0.2 });
    }
    // 太い はさみあし（前で うちがわへ まげる）。もも（長節）と うで（腕節）は かどの ない まるい つつ（かくばった 板に すると プラスチックの ブロックに 見える）。
    // てのひら（前節）は 太いが すこし ひらたい まめ形（はば 10.4。こうらの 4分の1）、先は 細く なって ゆびへ つづく。
    // ゆびは 見えて いる てのひら（まるい はしを ふくめて 長さ 15〜17）の 4わり 5ぶ（2本の あいだに 白い すきまが 見える。かみあわせに まるい 歯、先は うすい ちゃいろ）。
    // これより みじかいと 小さな カードで こぶに しか 見えない。
    // 右の はさみ（絵の 右）は 左より 1わり 3ぶ 大きい（てのひら はば 11.8）
    const roundSeg = (a, b, wa, wb, swell) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      const ux = dx / l;
      const uy = dy / l;
      const nx = -uy;
      const ny = ux;
      const W = (t) => ((wa + (wb - wa) * t) * (1 + swell * Math.sin(PI * t))) / 2;
      const side = (sg) => {
        const out = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          out.push([a[0] + dx * t + nx * W(t) * sg, a[1] + dy * t + ny * W(t) * sg]);
        }
        return out;
      };
      const cap = (p, r, f0) => {
        const out = [];
        for (let i = 1; i < 6; i++) {
          const f = f0 - (i * PI) / 6;
          out.push([p[0] + (ux * Math.cos(f) + nx * Math.sin(f)) * r, p[1] + (uy * Math.cos(f) + ny * Math.sin(f)) * r]);
        }
        return out;
      };
      const pts = [...side(1), ...cap(b, wb / 2, PI / 2), ...side(-1).reverse(), ...cap(a, wa / 2, -PI / 2)];
      shape(ctx, pts, lgrad(ctx, a[0] - 4, a[1] - 4, b[0] + 4, b[1] + 4, ['#fbf6ea', '#f3ecdc', '#e8dfcc']), null);
      within(ctx, pts, () => {
        const lit = -(nx * 0.55 + ny * 0.83) > 0 ? 1 : -1; // 光（左上）の あたる がわ
        const line = (sg, f) => side(sg).map(([x, y], i) => [x - nx * sg * W(i / 8) * (1 - f), y - ny * sg * W(i / 8) * (1 - f)]);
        stroke(ctx, line(-lit, 0.78), 'rgba(140,128,108,0.3)', Math.max(wa, wb) * 0.42); // かげがわ
        stroke(ctx, line(lit, 0.62), 'rgba(255,252,244,0.75)', Math.max(wa, wb) * 0.2); // 光の すじ
      });
      shape(ctx, pts, null, C.edge, 0.45);
      return { ux, uy, nx, ny };
    };
    const cheliped = (base, segs, W, palmW, fingerK) => {
      const J = joints(base, segs);
      roundSeg(J[0], J[1], W[0], W[1], 0.05); // つけね
      roundSeg(J[1], J[2], W[1], W[2], 0.16); // もも（長節）
      roundSeg(J[2], J[3], W[2], W[3], 0.12); // うで（腕節。みじかく まるい）
      const pl = Math.hypot(J[4][0] - J[3][0], J[4][1] - J[3][1]);
      // ゆび（てのひらの 先から。てのひらの 下に もぐらせず、上に 描いて すきまを 見せる）
      const P = roundSeg(J[3], J[4], palmW * 0.8, palmW * 0.7, 0.3); // てのひら（まんなかが ふくらむ まめ形）
      // てのひらの 上の ゆるい すじ（はさみの かど）
      stroke(ctx, [0.15, 0.5, 0.85].map((t) => [J[3][0] + (J[4][0] - J[3][0]) * t + P.nx * palmW * 0.22, J[3][1] + (J[4][1] - J[3][1]) * t + P.ny * palmW * 0.22]), 'rgba(140,128,108,0.28)', 0.4);
      openChela(ctx, J[3], [J[4][0] - P.ux * 0.8, J[4][1] - P.uy * 0.8], palmW * 0.84, pl * fingerK, C, { gap: palmW * 0.2, blunt: true, teeth: 3, toothR: 0.07 });
      return J;
    };
    cheliped([-14, -14], [[4, -128], [9, -114], [5.2, -98], [10.6, -40]], [6.2, 7.2, 8, 8.6], 10.4, 0.7);
    cheliped([14, -14], [[4.4, -52], [9.8, -66], [5.8, -82], [11.8, -142]], [7, 8.2, 9, 9.8], 11.8, 0.7);
    // こうら（かどの まるい 四角。平たく なめらか）
    const half = [[0, -16.2], [2.6, -16.8], [4.8, -17.8], [6.2, -16.4], [8.6, -16.6], [10.4, -17.8], [14, -17.6], [18, -15.8], [20.8, -12], [22, -5], [22.2, 3], [21, 10], [17.6, 15.4], [11, 18.4], [0, 19.2]];
    const cara = sym(half);
    fill3d(ctx, cara, ['#fffaf0', '#f3ecdc', '#cec4b0'], null, 0.6, [0.3, 0.3]);
    within(ctx, cara, () => {
      // うすい みぞ（H の 形）と、えらの ところの ゆるい ふくらみ
      const groove = (pts, w = 0.6) => {
        stroke(ctx, pts.map(([x, y]) => [x + 0.3, y + 0.45]), 'rgba(255,255,255,0.9)', 0.6);
        stroke(ctx, pts, 'rgba(130,118,98,0.32)', w);
      };
      for (const sd of [1, -1]) {
        groove([[sd * 7, -11], [sd * 5, -4.6], [sd * 3.4, -1]]);
        groove([[sd * 3.4, -1], [sd * 4, 5], [sd * 3.4, 10]], 0.5);
        groove([[sd * 5, -4.6], [sd * 11.6, -5.6], [sd * 16.4, -3]], 0.45);
      }
      groove([[-3.4, -1], [0, -0.3], [3.4, -1]], 0.45);
      // ふちへ むかう あおみの はいいろの かげ（白い 形を 白い カードから うかせる）
      shape(ctx, cara, null, 'rgba(130,118,96,0.12)', 6);
      shape(ctx, cara, null, 'rgba(130,118,96,0.12)', 3);
      sprinkle(ctx, cara, 40, 0.3, 'rgba(150,150,160,0.25)', 3510);
    });
    gloss(ctx, cara, -7, -7, 14, 0.3);
    shape(ctx, cara, null, C.edge, 0.6);
    // うもれた 目（前の くぼみの 小さな うすい ふくらみ。目の えも くろい 目も ない）
    for (const sd of [1, -1]) {
      shape(ctx, ell(sd * 6.6, -16.2, 1.3, 0.8, 12), 'rgba(236,232,224,0.9)', 'rgba(140,136,126,0.35)', 0.3);
      stroke(ctx, [[sd * 5.6, -15.2], [sd * 7.6, -15.2]], 'rgba(130,128,120,0.25)', 0.4);
    }
  },
};

// サクラエビ（真横・左むき。およぐ すがた。もとは うみの クルマエビ（sea4.js）の ふしの ある おなか）
// 資料の 数字: 4〜5cm。からだは 細く、よこに 平たい。あたまと むねの こうらは みじかい（からだの 長さの 0.32。ここでは 32 ÷ 100）。
// つの（額角）は とても みじかい 三角（クルマエビの 長い つのと ちがう）。目は くろく、みじかい えの 先に つく。
// 2ばんめの 触角は 赤く 細く とても 長い（からだの 2〜3ばい）→ からだの 上を うしろへ 大きく ながして カードを よこぎらせる。
// あるく あしは 細く、前の 3ついは 長い・うしろの 2ついは みじかく 小さい。おなかの 下に およぐ あし、おの 先に 小さな おうぎ。
// からだは すきとおり、赤い 小さな 点（色素）が びっしり あって さくら色に 見える（あたまと あしは こい あか）。
// おなかがわに 発光器が 160こ くらい → 小さな うすい あおの 点を おなかに そって ならべる（同じ 間かくに しない）
const sakuraShrimp = {
  group: 'crab', level: 1, similar: ['scampi', 'barrelShrimp', 'yetiCrab', 'botanShrimp'],
  box: [-63, -31, 96, 33],
  draw(ctx) {
    const edge = '#a8404a';
    const red = '#d83846';
    const pinkBody = (y0, y1) => vgrad(ctx, y0, y1, ['rgba(242,166,172,0.95)', 'rgba(246,184,188,0.93)', 'rgba(250,206,208,0.9)']);
    const reds = (pts, n, seed, r = 0.42) => {
      sprinkle(ctx, pts, n, r, 'rgba(214,40,52,0.62)', seed);
      sprinkle(ctx, pts, Math.round(n * 0.3), r * 1.5, 'rgba(226,70,82,0.35)', seed + 1);
    };
    // ① 長い 触角（からだの 上を うしろへ。いちばん 先に 描いて からだの 下に もぐらせる）。
    // せなかの 12〜20 上を ひくく ながれ、おの おうぎの ずっと うしろまで のびる。2本は 弧の 高さも まがり方も 先の 場所も ちがう
    // （1本は 高く ゆるい 弧で うしろへ、もう 1本は ひくく おの うしろ・下へ たれる）。先へ いくほど 細く、先は 毛の ように 細い。
    // 2本 そろった 高い 弧に すると かごの 持ち手や わに 見える
    const feeler = (spine, w0, col) => {
      const F = snake(spine, [w0, w0 * 0.9, w0 * 0.75, w0 * 0.58, w0 * 0.42, w0 * 0.28, w0 * 0.12], 90);
      shape(ctx, F.outline, col, null);
    };
    feeler([[-38, -1], [-46.6, -7.4], [-51, -16], [-45, -24], [-30, -28.4], [-6, -29.6], [20, -28.4], [46, -25], [68, -19.4], [84, -12.6], [95, -6]], 1.05, 'rgba(196,30,44,0.92)');
    feeler([[-37, 0.4], [-44.6, -3.6], [-47.6, -10.6], [-41, -17.4], [-25, -20.6], [-2, -20.6], [21, -18], [41, -12], [57, -3.4], [69, 7], [78, 18.6], [84, 31]], 0.9, 'rgba(210,50,62,0.88)');
    // みじかい 第1触角（前へ 2本）と 触角の つけねの うすい 板
    stroke(ctx, [[-38, -3], [-48, -5.4], [-58, -4.4], [-62, -2]], 'rgba(204,48,60,0.85)', 0.5);
    stroke(ctx, [[-38, -3], [-47, -2.4], [-55, 0.6]], 'rgba(204,48,60,0.8)', 0.45);
    shape(ctx, [[-36.6, -0.8], [-44, -1.6], [-49.6, -0.4, 1], [-44, 1.2], [-36.6, 2]], 'rgba(252,214,214,0.9)', edge, 0.35);
    // ② あし（むこうがわ: うすく。前の 3ついは 長く、うしろの 2ついは 小さい）
    // およいで いる ときの あし: ふしごとに すこし まがり、先は うしろ（右）へ ながれる。細く うすい あか（太く こいと 触角より 目立って しまう）
    const legs = [
      [[-31, 5], [-33.6, 14.4], [-31.4, 24], [-28, 30.4]],
      [[-26, 6.4], [-27.8, 16.4], [-25, 25.8], [-21.6, 31.6]],
      [[-21, 7], [-21.6, 17], [-18.4, 26.2], [-15, 31.4]],
      [[-15.6, 7.4], [-14.8, 12.6], [-12.2, 16.2]],
      [[-11, 7.4], [-9.8, 11.2], [-7.8, 13.4]],
    ];
    for (const L of legs) stroke(ctx, L.map(([x, y]) => [x + 2.6, y - 0.6]), 'rgba(226,120,130,0.5)', 0.5);
    // あごあし（いちばん 前。長い）
    stroke(ctx, [[-34, 4], [-41, 10.6], [-47.6, 16], [-51, 21]], 'rgba(226,120,130,0.5)', 0.5);
    // ③ おなか（6つの ふし。うしろが ゆるく 下へ まがる）
    const N = 60;
    const A = snake([[-8, -1.4], [6, -2.4], [20, -1], [32, 2.4], [42, 7.4], [50, 13.4]], [16, 15, 13.4, 11, 8.4, 6.2], N);
    // およぐ あし（おなかの ふし 1〜5 の 下。ほそく、ふちに 毛）
    for (let k = 0; k < 5; k++) {
      const i = Math.round(((k + 0.55) / 6) * (N - 1));
      const b = A.down[i];
      const tip = [b[0] + 3 - k * 0.3, b[1] + 8.4 - k * 0.8];
      const tip2 = [b[0] + 6 - k * 0.4, b[1] + 7.4 - k * 0.8];
      stroke(ctx, [b, tip], 'rgba(222,110,120,0.8)', 0.8);
      stroke(ctx, [[b[0] + 1, b[1]], tip2], 'rgba(222,110,120,0.65)', 0.6);
      ctx.beginPath();
      for (let j = 1; j <= 4; j++) {
        const x = b[0] + (tip[0] - b[0]) * (j / 5);
        const y = b[1] + (tip[1] - b[1]) * (j / 5);
        ctx.moveTo(x, y);
        ctx.lineTo(x + 1.4, y + 0.5);
      }
      ctx.strokeStyle = 'rgba(222,130,140,0.5)';
      ctx.lineWidth = 0.25;
      ctx.stroke();
    }
    // おの 先（まんなかの 細い 板と 左右の 小さな ひれ。すきとおる）
    const e = A.c[N - 1];
    const fanA = [[e[0] - 3, e[1] - 2], [e[0] + 1, e[1] + 5], [e[0] + 3, e[1] + 11.6, 1], [e[0] + 6.6, e[1] + 9], [e[0] + 5, e[1] + 1]];
    const fanB = [[e[0] - 1, e[1] - 3], [e[0] + 5, e[1] + 2], [e[0] + 10, e[1] + 7.6, 1], [e[0] + 10.6, e[1] + 3], [e[0] + 5, e[1] - 2.6]];
    for (const f of [fanB, fanA]) {
      shape(ctx, f, 'rgba(250,206,206,0.85)', edge, 0.4);
      within(ctx, f, () => reds(f, 16, 3600 + f.length));
    }
    shape(ctx, [[e[0] - 2, e[1] - 2.6], [e[0] + 4, e[1] + 3], [e[0] + 7, e[1] + 6.6, 1], [e[0] + 5.6, e[1] + 1.2], [e[0] + 1, e[1] - 3]], 'rgba(244,180,182,0.95)', edge, 0.35);
    // おなかの ふし
    const cut = [0, 0.2, 0.36, 0.52, 0.67, 0.81, 1].map((t) => Math.round(t * (N - 1)));
    shape(ctx, A.outline, pinkBody(-10, 14), null);
    within(ctx, A.outline, () => {
      reds(A.outline, 330, 3610);
      // すけて 見える 腸（細い くだ）
      stroke(ctx, A.c.map(([x, y]) => [x, y - 1.2]), 'rgba(190,80,92,0.22)', 1.6);
      for (let k = 1; k < 6; k++) {
        const i = cut[k];
        const u = A.up[i];
        const d = A.down[i];
        stroke(ctx, [u, [(u[0] + d[0]) / 2 - 1.6, (u[1] + d[1]) / 2], d], 'rgba(168,64,74,0.55)', 0.5);
        stroke(ctx, [[u[0] + 0.8, u[1]], [(u[0] + d[0]) / 2 - 0.8, (u[1] + d[1]) / 2], [d[0] + 0.8, d[1]]], 'rgba(255,240,240,0.5)', 0.6);
      }
      stroke(ctx, A.up, 'rgba(255,244,244,0.6)', 2); // せなかの 光
    });
    volume(ctx, A.outline, { dark: 0.08, wide: 3, light: 0.08 });
    stroke(ctx, [...A.up, A.outline[N + 1], ...A.down.slice().reverse()], edge, 0.5);
    // ④ あたまと むねの こうら（みじかい）と みじかい つの
    const cara = [[-36, -6.4], [-30, -8.8], [-20, -9.8], [-10, -9.6], [-3.2, -8.8], [-4.8, -3.6], [-5.6, 1.6], [-4.4, 6.8], [-12, 8], [-24, 8], [-32, 6.4], [-37.2, 2.8], [-37.8, -2]];
    // みじかい つの（額角。目の 上に 小さな 三角が 出る だけ。ねもとは こうらで かくす）
    shape(ctx, [[-30, -8], [-37, -9.4], [-41.4, -10.6, 1], [-37.6, -7.4], [-31, -5]], 'rgba(238,140,148,0.95)', edge, 0.4);
    shape(ctx, cara, pinkBody(-10, 8), null);
    within(ctx, cara, () => {
      // あたまは 赤い 点が こい（さくら色より あかい）
      ctx.fillStyle = rgrad(ctx, -30, -1, 22, ['rgba(220,60,70,0.35)', 'rgba(220,60,70,0.08)']);
      ctx.fillRect(-40, -12, 40, 22);
      reds(cara, 260, 3620, 0.45);
      shape(ctx, ell(-18, 0, 9, 4.6, 16, 0.1), 'rgba(170,70,80,0.2)', null); // すけて 見える 中み
      stroke(ctx, [[-34, -7], [-20, -9], [-6, -8]], 'rgba(255,244,244,0.6)', 1.6);
      stroke(ctx, [[-22, -9.6], [-19, -2], [-21, 7.6]], 'rgba(168,64,74,0.3)', 0.5); // こうらの みぞ
    });
    volume(ctx, cara, { dark: 0.08, wide: 3, light: 0.08 });
    shape(ctx, cara, null, edge, 0.55);
    // ⑤ 手前の あし（細く、うすい あか。ふしの ところで すこし まがる）
    const legEdge = 'rgba(176,70,82,0.75)';
    const legRed = '#ea7a84';
    stroke(ctx, [[-33, 4.6], [-40, 11], [-46.6, 16.6], [-50.4, 21.6]], legEdge, 0.78);
    stroke(ctx, [[-33, 4.6], [-40, 11], [-46.6, 16.6], [-50.4, 21.6]], legRed, 0.42);
    for (const L of legs) {
      stroke(ctx, L, legEdge, 0.8, false);
      stroke(ctx, L, legRed, 0.46, false);
      for (const p of L.slice(1, -1)) disc(ctx, p[0], p[1], 0.36, '#f0a0a8', legEdge, 0.18);
    }
    // ⑥ 目（みじかい えの 先の くろい 目）
    stroke(ctx, [[-35, -3.4], [-39.4, -4.6]], edge, 2.4);
    stroke(ctx, [[-35, -3.4], [-39.4, -4.6]], '#f09aa0', 1.6);
    disc(ctx, -41, -5, 2.7, rgrad(ctx, -41.8, -5.8, 3, ['#3a2a2c', '#060404']), 'rgba(60,10,16,0.9)', 0.3);
    disc(ctx, -41.9, -5.9, 0.7, 'rgba(255,255,255,0.85)');
    // ⑦ おなかがわの ひかる 点（こうらの 下の ふちと おなかの 下の ふちに そって、間かくを すこしずつ かえる）
    const pale = { halo: 2.8, color: '#f4fbff', ring: 'rgba(50,120,210,0.9)', tint: '110,180,250' };
    const r = seeded(3630);
    for (let x = -33; x < -6; x += 2.2 + r() * 1.6) glow(ctx, x, 6.6 + (x + 20) * 0.01 - r() * 0.8, 0.62 + r() * 0.18, pale);
    for (let i = 2; i < N - 6; i += 2 + Math.round(r() * 2)) {
      const [x, y] = onSnake(A, i / (N - 1), 0.78 + r() * 0.1);
      glow(ctx, x, y, 0.58 + r() * 0.18, pale);
    }
  },
};

// ---------- ウミグモ・ハオリムシ・テヅルモヅル・ホヤ ----------

// オオウミグモ（上から。あしを まわりに ひろげる。くちは 上。もとは deep4.js の タカアシガニの あしの ならべ方を ずっと 細く した もの）
// 資料の 数字: あしを ひろげると 50〜70cm。どうは くちを ふくめて 5〜7cm しか なく、ぼうの ように 細い（ここでは くち 15・どう 15・はら 3、はば 3.5）。
// あし 8本は ふしの ある とても 長い 細い あし（1本 ＝ 109。どうの 7ばい。実物は 8〜10ばい だが、カードで くちが 見える ように どうを すこし 大きく した）。ふしは 3つの みじかい 底節 → もも → すね 2つ → 先の 小さな ふし → つめ。
// まえに 長い つつの くち（吻）。どうの 前に 小さな 目の こぶ（くわしく わからないので 小さく）。
// くちの ねもとに 細い ひげ（触肢）1つい と、たまごを もつ あし（担卵肢）1つい（どちらも 歩く あしより ずっと みじかい）。はさみ（鋏肢）は ない。
// 色は あかい だいだい〜あか。ふしの つなぎめは すこし うすい 色。オスは たまごを 担卵肢に もつが、まぎらわしいので たまごの ない すがた
const SEA_SPIDER_LEGS = [
  [[3.4, -4.2], -62, [0, 0, 0, 16, 16, -4, 14, 10]],
  [[3.8, 0.9], -30, [0, 0, 0, 10, 14, -6, 14, 10]],
  [[3.8, 5.9], 16, [0, 0, 0, 6, 12, -6, 14, 10]],
  [[3.4, 10.6], 40, [0, 0, 0, -2, 6, -8, 12, 10]],
];
const SEA_SPIDER_SEG = [1.6, 1.6, 2, 31, 30, 31, 4, 6, 3]; // 底節 3つ・もも・すね 2つ・ふ節・前ふ節・つめ
const SEA_SPIDER_W = [2.8, 2.7, 2.6, 2.6, 2.2, 1.85, 1.4, 1.15, 0.85, 0.3];
const seaSpider = {
  group: 'seaSpider', level: 2, similar: ['spiderCrab', 'basketStar'],
  box: [-107, -67, 108, 80],
  draw(ctx) {
    const edge = '#6e1a08';
    const legC = '#e0522c';
    const jointC = '#f6a476';
    const tw = [[0, 0, 0, 3, -2, 4, 0, 0], [0, 0, 0, -3, 2, -4, 0, 0], [0, 0, 0, 2, -3, 3, 0, 0], [0, 0, 0, -2, 3, -2, 0, 0]];
    // あし 1本の 関節（つけね → つめの 先）
    const legJ = (base, a0, bends, sd, k) => {
      const J = [base];
      let [x, y] = base;
      let a = a0;
      SEA_SPIDER_SEG.forEach((l, i) => {
        a += (bends[i] ?? 0) + (sd < 0 ? tw[k][i] ?? 0 : 0);
        const r = (a * PI) / 180;
        x += Math.cos(r) * l * sd;
        y += Math.sin(r) * l;
        J.push([x, y]);
      });
      return J;
    };
    const drawLeg = (J) => {
      // ふし（先から つけねへ。つけねがわが 上に かさなる）
      for (let i = J.length - 2; i >= 0; i--) {
        const a = J[i];
        const b = J[i + 1];
        const wa = SEA_SPIDER_W[i];
        const wb = SEA_SPIDER_W[i + 1];
        if (i === J.length - 2) {
          // つめ（細く とがる。すこし まがる）
          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          shape(ctx, [[a[0] - dy * 0.14, a[1] + dx * 0.14], [a[0] + dx * 0.6 - dy * 0.12, a[1] + dy * 0.6 + dx * 0.12], [b[0], b[1], 1], [a[0] + dy * 0.14, a[1] - dx * 0.14]], '#a83418', edge, 0.3);
          continue;
        }
        limb(ctx, a, b, wa, wb, legC, edge, 0.4);
        // まるみの 光（ふしの 上がわ）
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        const s = dy / l > 0 ? -1 : 1;
        stroke(ctx, [[a[0] + dx * 0.12 - (dy / l) * wa * 0.2 * s, a[1] + dy * 0.12 + (dx / l) * wa * 0.2 * s], [b[0] - dx * 0.1 - (dy / l) * wb * 0.2 * s, b[1] - dy * 0.1 + (dx / l) * wb * 0.2 * s]], 'rgba(255,214,186,0.55)', Math.max(0.3, wa * 0.26), false);
      }
      // ふしの つなぎめ（すこし ふくらんで うすい 色）
      for (let i = 3; i < J.length - 2; i++) disc(ctx, J[i][0], J[i][1], SEA_SPIDER_W[i] * 0.7, jointC, edge, 0.3);
    };
    // ① あし 8本（うしろの あしから）
    for (let k = 3; k >= 0; k--) {
      const [b, a0, bends] = SEA_SPIDER_LEGS[k];
      for (const sd of [-1, 1]) drawLeg(legJ([b[0] * sd, b[1]], a0, bends, sd, k));
    }
    // まんなかの からだは 1.25ばいで 描く（小さな カードでも くちと どうが 見える ように。それでも あしの 9分の1）
    ctx.save();
    ctx.scale(1.25, 1.25);
    // ② たまごを もつ あし（担卵肢。どうの 前の わきから 出て、先は くるりと まく。たまごは なし）
    for (const sd of [-1, 1]) {
      const ov = [[sd * 2, -3], [sd * 8, -6], [sd * 14, -5], [sd * 18.6, -1], [sd * 19, 3.6], [sd * 16.4, 6], [sd * 13.6, 4.4], [sd * 14, 1.6]];
      stroke(ctx, ov, edge, 1.7);
      stroke(ctx, ov, '#ea7048', 1);
    }
    // ③ ひげ（触肢。くちの ねもとから 前へ。細く ふしが ある）
    for (const sd of [-1, 1]) {
      const pa = [[sd * 1.6, -4.4], [sd * 5, -9], [sd * 8.4, -15], [sd * 10, -21], [sd * 10.6, -26.4], [sd * 9.6, -30.6]];
      stroke(ctx, pa, edge, 1.9);
      stroke(ctx, pa, '#ea7048', 1.15);
      for (const p of pa.slice(1, -1)) disc(ctx, p[0], p[1], 0.75, jointC, edge, 0.25);
    }
    // ④ どう（ぼうの ように 細い。ふしごとに 左右へ あしの 出る こぶ）と 小さな はら
    const trunk = sym([[0, -4.6], [1.4, -4.4], [3.6, -3.8, 1], [3.8, -2.4], [1.6, -1.4], [1.4, 0], [3.8, 0.2, 1], [3.9, 1.6], [1.6, 2.6], [1.4, 3.8], [3.8, 4], [3.9, 5.4, 1], [1.6, 6.6], [1.4, 7.6], [3.6, 7.8, 1], [3.6, 9.2], [1.4, 10.2], [1, 12.4], [0.7, 14.6], [0, 15]]);
    shape(ctx, trunk, lgrad(ctx, -4, -4, 4, 14, ['#ec6a3c', '#d24622', '#a8301a']), edge, 0.45);
    stroke(ctx, [[-0.4, -3.6], [-0.5, 12.6]], 'rgba(255,214,186,0.5)', 0.6);
    for (const y of [-1.4, 2.6, 6.6, 10.2]) stroke(ctx, [[-1.4, y], [1.4, y]], 'rgba(110,26,8,0.5)', 0.3);
    // 目の こぶ（どうの 前の 上）
    disc(ctx, 0, -2.4, 1.05, '#f08458', edge, 0.3);
    disc(ctx, -0.3, -2.7, 0.35, 'rgba(255,236,220,0.9)');
    // ⑤ 長い つつの くち（吻。前へ まっすぐ。どうと 同じ くらいの 長さ 20。ねもとの すこし 先が いちばん 太く、先へ すこし 細く なり、先は まるく 小さな くち）
    const pro = sym([[0, -24], [0.9, -23.8], [1.6, -23], [1.95, -21], [2.15, -16], [2.35, -10], [2.3, -6.8], [1.8, -4.6], [0, -4]]);
    shape(ctx, pro, lgrad(ctx, -2.4, -24, 2.4, -4, ['#f08050', '#d84a26', '#b0361c']), edge, 0.45);
    stroke(ctx, [[-0.8, -22.4], [-1, -14], [-1.1, -6]], 'rgba(255,220,196,0.55)', 0.6);
    for (const y of [-18.6, -11.4]) stroke(ctx, [[-2, y], [0, y + 0.3], [2, y]], 'rgba(110,26,8,0.3)', 0.3); // つつの かすかな ふし
    disc(ctx, 0, -23.4, 0.45, '#5a1206');
    ctx.restore();
  },
};

// サツマハオリムシ（よこから。そこから たばに なって のびる 6本。もとは deep4.js の トリノアシ・カイロウドウケツ（そこから たつ もの）と 岩）
// 資料の 数字: チューブは 1m くらいまで、はばは 1cm くらい（長さ ÷ はば ＝ 100）。カードに おさめる ため 長さを ちぢめ、長さ ÷ はば ＝ 25 くらいの 細さを のこす。
// チューブは 白っぽい〜うすい ベージュで、ねもとほど ちゃいろく こい。上の ほうは えりの ような わ（じょうごを かさねた ような ひらいた ふち）が ふぞろいに ならぶ。
// チューブの 先から あざやかな 血の あかの えら（細い ひだが たばに なった 筆の ような ふさ。ヘモグロビンで あかい）が 出る。口も おなかも ない ので、あたまや 目は 描かない。
// ねもとは どろの もりあがりに ちらばって からみあい（2本が 下の 3分の1で こうさする）、ほとんどが 同じ むき（右）へ ゆるく かたむいた たばに なる。
// 1点から おうぎに ひろがると マッチの たばや 手の ゆびに 見える ので、ねもとは ばらばらに し、まっすぐな 放射に しない
const TW_TUBES = [
  // [芯（ねもと → 先）, ねもとの はば, 先の はば, おくか]。右へ 10〜25° かたむく ものが 多く、A だけ 左へ。上の 半分で ゆるい S字。
  // 高さも ばらばら（B が いちばん 高く 先は y −64、E が いちばん ひくく y −18）
  [[[-26, 61], [-27, 40], [-31, 18], [-37, -4], [-40, -22], [-37, -36], [-39, -46]], 3.2, 4.8, true], // A（左へ）
  [[[-5, 61], [-5, 38], [-2, 12], [4, -12], [8, -32], [5, -48], [9, -64]], 3.4, 5.2, true], // B（いちばん 高い）
  [[[27, 61], [29, 42], [34, 20], [41, -2], [47, -20], [46, -34], [51, -44]], 3.2, 4.8, true], // F
  [[[-16, 62], [-9, 44], [0, 24], [10, 4], [18, -14], [19, -26], [25, -38]], 3.4, 5.2, false], // C（D と こうさ）
  [[[9, 62], [3, 46], [-4, 28], [-6, 8], [-4, -10], [-7, -22], [-4, -32]], 3.4, 5, false], // D（C と こうさ）
  [[[18, 62], [21, 48], [26, 30], [32, 14], [38, 0], [38, -8], [42, -18]], 3, 4.4, false], // E（いちばん ひくい）
];
const tubeWorm = {
  group: 'tubeWorm', level: 2, similar: ['seaLily', 'glassSponge'],
  box: [-48, -80, 62, 69],
  draw(ctx) {
    const edge = '#7a6a4c';
    const r = seeded(3701);
    TW_TUBES.forEach(([spine, w0, w1, back], k) => {
      const N = 48;
      const T = snake(spine, [w0, (w0 + w1) / 2, w1, w1], N);
      const [bx, by] = spine[0];
      const [tx, ty] = spine[spine.length - 1];
      const tubeFill = lgrad(ctx, bx, by, tx, ty, ['#8c7650', '#b8a57e', '#e2d6b8', '#f4eedc', '#faf6ea']);
      // ① チューブ（ねもとは ちゃいろ → 上は 白っぽい ベージュ。ねもとは あとで どろに うもれる）
      shape(ctx, T.outline, tubeFill, null);
      within(ctx, T.outline, () => {
        // まるい つつの かげ（右がわ）と 光（左がわ）
        stroke(ctx, T.down, 'rgba(90,74,44,0.3)', w1 * 0.8);
        stroke(ctx, T.up, 'rgba(255,255,250,0.7)', w1 * 0.35);
        // ねもとの こまかい すじ（チューブの そだった あと）
        for (let i = 2; i < N * 0.5; i += 2 + Math.round(r() * 2)) stroke(ctx, [T.up[i], T.down[i]], 'rgba(90,70,40,0.3)', 0.35);
        if (back) shape(ctx, T.outline, 'rgba(80,70,50,0.14)', null);
      });
      stroke(ctx, [...T.up, T.outline[N + 1], ...T.down.slice().reverse()], edge, 0.45);
      // ② えりの ような わ（じょうごを かさねた ような ひらいた ふち）。上の 4わりに 多く、下の ほうにも 1〜2こ。
      // 間かくは ふぞろい（ひろい ところは せまい ところの 2ばい ほど）、ひらきは チューブの 1.2〜1.8ばい（同じ わの ならびに 見えない ように）。
      // 色は チューブと 同じで、ふちに すこし こい 線（べつの 白い 円ばんに 見えない ように）。下の じょうごを あとから 描いて、上の じょうごの ねもとに かさねる
      const collars = [];
      for (let q = 0; q < 1 + (k % 2); q++) collars.push([0.34 + q * 0.12 + r() * 0.05, 1.2 + r() * 0.25, (r() - 0.5) * 0.14]);
      let t = 0.6 + r() * 0.05;
      while (t < 0.94) {
        collars.push([t, 1.2 + r() * 0.6, (r() - 0.5) * 0.14]);
        t += r() < 0.4 ? 0.075 + r() * 0.025 : 0.034 + r() * 0.012;
      }
      collars.sort((p, q) => q[0] - p[0]);
      for (const [tc, fl, tilt] of collars) {
        const i = Math.round(tc * (N - 1));
        const j = Math.min(N - 1, i + 2);
        const c0 = T.c[i];
        const c1 = T.c[j];
        const ax = c1[0] - c0[0];
        const ay = c1[1] - c0[1];
        const al = Math.hypot(ax, ay) || 1;
        const nx = -ay / al;
        const ny = ax / al;
        const hw = Math.hypot(T.up[i][0] - c0[0], T.up[i][1] - c0[1]); // チューブの はばの 半分
        const sg0 = Math.sign((T.up[i][0] - c0[0]) * nx + (T.up[i][1] - c0[1]) * ny) || 1; // up がわが n の どちらむきか（ふちの 左右を チューブの ふちに あわせる）
        const lw = hw * fl * sg0;
        // ふちの だ円（すこし 上から 見る。かたむきを つける）
        const lip = (sg) => [c1[0] + nx * lw * sg + (ax / al) * tilt * lw * sg, c1[1] + ny * lw * sg + (ay / al) * tilt * lw * sg];
        const L = lip(1);
        const R = lip(-1);
        const funnel = [[...T.up[i], 1], [L[0], L[1], 1], [(L[0] + R[0]) / 2 + (ax / al) * 0.9, (L[1] + R[1]) / 2 + (ay / al) * 0.9], [R[0], R[1], 1], [...T.down[i], 1]]; // かどは とがらせる（なめらかに すると じょうごの 線から はみだす）
        shape(ctx, funnel, tubeFill, null);
        within(ctx, funnel, () => {
          stroke(ctx, [T.down[i], R], 'rgba(90,74,44,0.32)', hw * 0.9); // 右がわの かげ
          stroke(ctx, [T.up[i], L], 'rgba(255,255,250,0.6)', hw * 0.4);
          if (back) shape(ctx, funnel, 'rgba(80,70,50,0.14)', null);
        });
        stroke(ctx, [T.up[i], L], edge, 0.35);
        stroke(ctx, [T.down[i], R], edge, 0.35);
        // ふち（うすい ふちの 線。ひらいた じょうごの 口）
        stroke(ctx, [L, [(L[0] + R[0]) / 2 + (ax / al) * 0.9 - nx * 0.2, (L[1] + R[1]) / 2 + (ay / al) * 0.9 - ny * 0.2], R], '#8a7654', 0.5);
      }
      // ③ あかい えら（先の あなから 出る 筆の ような ふさ）。はばは チューブの 先の 1.8ばい、高さは はばより 高い。
      // 細い ひだを 1本ずつ ならべて、ふちは ひだの 先が ふぞろいに 出る（なめらかな ドームに すると マッチの 頭に 見える）。2〜3本は 外へ はみだす
      const n = T.c.length;
      const dx = T.c[n - 1][0] - T.c[n - 4][0];
      const dy = T.c[n - 1][1] - T.c[n - 4][1];
      const dl = Math.hypot(dx, dy) || 1;
      const ux = dx / dl;
      const uy = dy / dl;
      const P = (a, b) => [tx + ux * a - uy * b, ty + uy * a + ux * b];
      const H = w1 * 2.5; // ふさの 高さ
      const half = w1 * 0.9; // ふさの はばの 半分（はば ＝ チューブの 1.8ばい）
      // ふさの なかみ（ひだの あいだから 白が すけない ように、ひだの 先より ひくい ところまで ぬる）
      const core = [P(-0.6, -w1 * 0.44), P(H * 0.3, -half * 0.82), P(H * 0.6, -half * 0.7), P(H * 0.7, 0), P(H * 0.6, half * 0.7), P(H * 0.3, half * 0.82), P(-0.6, w1 * 0.44)];
      shape(ctx, core, lgrad(ctx, ...P(0, 0), ...P(H, 0), ['#9a0a18', '#c41826', '#de3236']), null);
      const fils = [];
      const NF = 30;
      for (let q = 0; q < NF; q++) {
        const f = (q / (NF - 1)) * 2 - 1 + (r() - 0.5) * 0.08;
        const stray = q === 3 + (k % 5) || q === NF - 5 + (k % 3) || q === 14 + (k % 4); // はみだす ひだ（ふさごとに ちがう 場所）
        const reach = H * (stray ? 1.06 + r() * 0.14 : 0.7 + r() * 0.32 - 0.18 * f * f);
        const tipB = f * half * (stray ? 1.3 : 0.95 + r() * 0.15) + (r() - 0.5) * 0.8;
        const b0 = f * w1 * 0.34;
        fils.push([P(-0.2, b0), P(reach * 0.5, b0 + (tipB - b0) * 0.72), P(reach, tipB)]);
      }
      const filPath = () => {
        ctx.beginPath();
        for (const [a0, m, e] of fils) {
          ctx.moveTo(a0[0], a0[1]);
          ctx.lineTo(m[0], m[1]);
          ctx.lineTo(e[0], e[1]);
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      };
      filPath();
      ctx.strokeStyle = '#8a0a14'; // ひだの ふち（こい あか）。細く して 本数を ふやす（太いと 指や 手ぶくろに 見える）
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.strokeStyle = '#d6232e';
      ctx.lineWidth = 0.45;
      ctx.stroke();
      // ひだの 光（左がわ だけ。左上から 光）
      ctx.beginPath();
      for (const [a0, m, e] of fils.slice(0, 12)) {
        ctx.moveTo(m[0] - uy * 0.25, m[1] + ux * 0.25);
        ctx.lineTo(e[0] - uy * 0.25, e[1] + ux * 0.25);
      }
      ctx.strokeStyle = 'rgba(255,150,140,0.5)';
      ctx.lineWidth = 0.25;
      ctx.stroke();
      // チューブの 口（ふさの ねもとの 前がわの ふち）
      stroke(ctx, [P(-0.4, -w1 * 0.55), P(0.5, 0), P(-0.4, w1 * 0.55)], '#f2ead6', 0.9);
      stroke(ctx, [P(-0.4, -w1 * 0.55), P(0.5, 0), P(-0.4, w1 * 0.55)], 'rgba(122,106,76,0.7)', 0.3);
    });
    // ④ そこの どろ（チューブの あとに 描いて、ねもとを どろの 中へ うめる。チューブの まわりは すこし もりあがる）
    const mud = [[-47, 69, 1], [-41, 64.8], [-34, 61.6], [-27, 58.8], [-20, 58.2], [-12, 57], [-6, 56.2], [1, 56.6], [8, 56.4], [15, 57.2], [22, 57.4], [29, 58.6], [36, 61.4], [43, 65], [48, 69, 1]];
    shape(ctx, mud, vgrad(ctx, 55, 69, ['#bcb4a4', '#968e7e', '#6e685c']), null);
    within(ctx, mud, () => {
      sprinkle(ctx, mud, 60, 0.5, 'rgba(240,236,224,0.45)', 3700);
      // チューブが 入る ところの まわりの くぼみの かげ
      for (const [x, y] of [[-26, 59.8], [-16, 58.4], [-5, 57.4], [9, 57.6], [18, 58.2], [27, 59.6]]) shape(ctx, ell(x, y, 2.6, 0.8, 12), 'rgba(80,72,60,0.3)', null);
    });
    stroke(ctx, mud.slice(1, -1), 'rgba(60,56,48,0.7)', 0.45);
  },
};

// テヅルモヅル（真上から 見た すがた。図鑑の 標本の 絵と 同じ 見かた）
// 資料の 数字: うでを ひろげると 70cm、まんなかの からだ（盤）は 14cm くらい。ここでは 絵の はば 約 92・盤の はば 約 19（1/5）。
// よこから 見た かごの 形は「木・カリフラワー・おかの 上の しげみ」に 見えたので やめた。
// その前の 上から 見た 絵は 同じ うずまきが まるく とじた わ（「レモンの わぎり・とりの す」）に 見えたので、つぎの ように かえた:
// - 盤は 小さめの まるい 五角形。うでの つけねの 左右に ふくらんだ すじ（ろっ骨の ような 板）が 2本ずつ（5くみ）。
//   くみの 2本は 細い みぞを はさんで ならび、くみと くみの あいだは ひろく くぼむ。中心の 1点には あつめず、中心の 点も 描かない（車の ホイールに 見えない ように）。
//   すじは 中心がわが 細く ふちが 太い・色は 盤に 近い（はばの そろった つやつやの 棒は ホイールの スポークや 錠剤に 見えた）
// - うで 5本は 72° おきに 太い まま 出て、すぐ 2つに 分かれ、また 2つ…と 6回 分かれて 細く なる（実物は 何十回）。
//   うでごとに おうぎ（かたがわ 31°）の 中に ひろがり、盤の 近くでは となりの うでとの あいだに 白い すきまを のこす（星の かげに なる）。
//   おうぎの はしの えだは みじかく、はやく 分かれるのを やめる → 外がわの りんかくは 5つの まるい ふくらみ（まるい わに しない）
// - 先は くるくる まく。大きさ・まく むき・まく 回数を ばらばらに し、いくつかは かぎ（半まわり）の まま。
//   とちゅうで 分かれるのを やめた えだも 先を まくので、うずまきは ふちだけに ならばない
// - 細い えだは くねって となりの えだと かさなり、あみの ように 見える（いくつかを もう一度 上に 描いて 上下に からませる）。
//   ぜんぶ 6回 分けると 先が つまって カリフラワーの かたまりに なるので、5回めで 半分ちかくは やめる
// - うでの 長さ・まがりかたは 1本ずつ すこし ちがう。色は うすい だいだい がかった ちゃいろ。えだの 右下に かげ、左上に 光
// 3回めの 見なおし（「うで 1本ずつが 木に 見える・上の うでは 立ち木」「金の かざり・鉄の 細工みたい」）で かえた こと:
// - 星ぜんたいを 16° まわした（まっすぐ 上を むく うでを なくす）。えだは ぜんぶ くねらせ、2〜3だんめ から 先を となりの えだと
//   入れちがわせて かさねる（内がわ 3分の2 が きれいな Y の 分かれめ だけに ならない）。分かれめ までを みじかく して 早く こまかく する
// - まきは 1だん 細い 太さで 描き、大きさは 太さに あわせる（太い まま 大きく まくと 点の ある 玉・「@」・鉄の かざりに 見えた）
// はやさ: えだは だんごと・色ごとに 1つの パスに まとめて 描く（えだごとの グラデーションは 使わない）
const BS = { R: 10, half: 31, twistR: 40 }; // 盤の 半径・うで 1本の おうぎの かたがわの はば（度）・ねじれが 効く きょり
const BS_ARMS = [
  // [出る むき（度。−90 ＝ 上。まっすぐ 上は 立ち木に 見えたので 16° ずらす）, 長さの 倍率, うで ぜんたいの まがり（度。外へ いくほど まがる）, たねの 数]
  [-74, 1.03, 9, 3815],
  [-1, 0.93, -6, 3827],
  [71, 0.97, 8, 3841],
  [144, 1.04, -9, 3853],
  [215, 1.06, 5, 3865],
];
const BS_LEN = [7.8, 4.4, 5.0, 5.8, 6.4, 6.6, 5.4]; // 分かれる までの 長さ（中心からの きょりの ふえる 分。1つめは 盤の 中から 盤の すぐ 外まで）
const BS_W = [3.6, 2.6, 1.9, 1.38, 1.0, 0.74, 0.56]; // 太さ（分かれる たびに 細く）
const BS_SPR = [0, 32, 30, 25, 27, 38, 42]; // 分かれた 2本の ひらき（かたがわ・度）。3〜4だんめは せまく して となりの えだと かさねる
const BS_STOP = [0, 0, 0, 0.12, 0.22, 0.45, 1]; // そこで 分かれるのを やめて 先を まく わりあい
// 着く ところの 角度の ずれ（自分の おうぎの はばに 対する わりあい）。2だんめ から すこし、3だんめ から 大きく となりの えだの 先と 入れちがい、あみめに なる
// （ずれが ないと 内がわ 3分の2 が きれいな Y の 分かれめ だけに なり、うで 1本 ずつが「木」に 見えた）
const BS_JIT = [0, 0, 0.6, 1.2, 1.6, 1.6, 1.0];
const BS_WIG = [0.4, 1.5, 1.8, 2.1, 2.4, 2.4, 2.0]; // 細い えだの くねり（ひかえの 点を よこへ ずらす はばの 最大）
// だんごとの 色（太い ほど すこし こい）。うすい だいだい がかった ちゃいろ（白っぽい ベージュだと 金の かざりに 見えた）。
// となりの だんとの 色の 差は 小さく（差が 大きいと 分かれめが 管の つぎめの 「ふし」に 見えた）
const BS_COL = ['#d4ab78', '#d8b17e', '#dcb684', '#e0bb8a', '#e3c090', '#e6c596', '#e8c99c'];
let bsGeo = null; // えだの 形（はじめて 描く ときに つくる）
const basketStar = {
  group: 'basketStar', level: 2, similar: ['redCoral', 'seaLily', 'seaSpider'],
  box: [-44, -46, 47, 47],
  draw(ctx) {
    const edge = '#88603a';
    const D2R = PI / 180;
    const LAST = BS_LEN.length - 1;
    // えだの 形は いつも 同じ（たねで きまる）なので、1回 つくって とっておく（2回め からは 描く だけ）
    const { lv, over } = (bsGeo ??= (() => {
      const lv = BS_LEN.map(() => []); // だんごとの えだ（5本の うで ぜんぶ）
      const over = BS_LEN.map(() => []); // もう一度 上に 描く 細い えだ（からみあい）。もとの だんの 太さ・色で 描くので だんごとに 分ける
      const cand = []; // からみあいの こうほ（うでを ぜんぶ 描いてから 始まる ところを えらぶ）
      // えだ 1本 ＝ { b: 3次ベジェの 4点, c: 先の まき（円弧の 列） }。点を こまかく ならべると 線の つなぎめの 計算が おもいので、
      // えだは ベジェ 1本・まきは 半円を つないだ うずまき（半まわり ごとに 中心を ずらして 半径を ちぢめる）で 描く
      // 先の まき。sg ＝ まく むき、R ＝ 大きさ、turn ＝ まく 角度（ラジアン）、shrink ＝ さいごに 半径が へる わりあい
      const curl = ([, , [x0, y0], [x, y]], sg, R, turn, shrink) => {
        const dl = Math.hypot(x - x0, y - y0) || 1;
        const nx = (-(y - y0) / dl) * sg;
        const ny = ((x - x0) / dl) * sg;
        const m = turn / PI; // 半まわりの 数
        const f = m > 1 ? (1 - shrink) ** (1 / m) : 1;
        let [cx, cy, r] = [x + nx * R, y + ny * R, R];
        let a = Math.atan2(-ny, -nx);
        const arcs = [];
        for (let left = turn; left > 0.05; left -= PI) {
          const sw = Math.min(PI, left) * sg;
          arcs.push([cx, cy, r, a, a + sw, sg < 0]);
          a += sw;
          const r2 = r * f;
          cx += Math.cos(a) * (r - r2);
          cy += Math.sin(a) * (r - r2);
          r = r2;
        }
        return arcs;
      };
      // ベジェを t で 2つに 分けた 後ろがわ（からみあいで 上に 描く ぶん。分かれめの 近くは 描かない）
      const tail = ([p0, p1, p2, p3], t) => {
        const L = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const q0 = L(p0, p1);
        const q1 = L(p1, p2);
        const q2 = L(p2, p3);
        const r1 = L(q1, q2);
        return [L(L(q0, q1), r1), r1, q2, p3];
      };
      // ベジェの t での 速さ ÷ 弦の 長さ（1 に 近いほど なめらか。0 に 近いと とがった 折れめ）
      const speed = ([p0, p1, p2, p3], t) => {
        const u = 1 - t;
        const d = [0, 1].map((i) => 3 * (u * u * (p1[i] - p0[i]) + 2 * u * t * (p2[i] - p1[i]) + t * t * (p3[i] - p2[i])));
        return Math.hypot(d[0], d[1]) / (Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) || 1);
      };
      // うで 1本（くりかえし 2つに 分かれる）。えだは おうぎの 中の 角度の はんい [th0, th1] を 2つに 分けあって のびる
      const growArm = ([phiD, k, bendD, seed]) => {
        const rnd = seeded(seed);
        const phi = phiD * D2R;
        const half = BS.half * D2R;
        const bend = bendD * D2R;
        const grow = (level, p, dir, th0, th1, r0) => {
          const thC = (th0 + th1) / 2;
          const rel = (thC - phi) / half; // おうぎの まんなか 0 → はし ±1
          let inc = BS_LEN[level] * (level ? k * (0.86 + rnd() * 0.28) : 1);
          if (level >= 2) inc *= 1 - 0.34 * rel * rel; // はしの えだは みじかく（りんかくを 5つの ふくらみに）
          const r1 = r0 + inc;
          const jit = BS_JIT[level] * (rnd() - 0.5) * (th1 - th0); // 着く ところを となりの えだの ほうへ ずらす（入れちがって かさなる）
          const th = thC + jit + bend * Math.max(0, r1 - BS.R) / BS.twistR;
          const p1 = [Math.cos(th) * r1, Math.sin(th) * r1];
          const L = Math.hypot(p1[0] - p[0], p1[1] - p[1]);
          const d1 = th + (rnd() - 0.5) * 0.5;
          // 出る むき dir・着く むき d1 の ベジェ。細い えだは つるの ように すこし くねる（ひかえの 点を よこへ ずらす）。
          // 3本に 1本は 2つの ひかえの 点を 反対へ ずらして S の 字に（となりの えだを 2回 またぐ）
          // くねりは 長さの 3わり まで（S の 字は 2わり。大きすぎると とちゅうに とがった 折れめが でき、からみあいの 線が そこで ずれた）
          const wig = (rnd() - 0.5) * 2 * Math.min(BS_WIG[level], L * 0.3);
          const wig2 = level >= 1 && rnd() < 0.3 ? -Math.sign(wig) * Math.min(Math.abs(wig) * 0.8, L * 0.2) : wig;
          const [sx, sy] = [-Math.sin(th), Math.cos(th)];
          const b = [p, [p[0] + Math.cos(dir) * L * 0.38 + sx * wig, p[1] + Math.sin(dir) * L * 0.38 + sy * wig], [p1[0] - Math.cos(d1) * L * 0.23 + sx * wig2, p1[1] - Math.sin(d1) * L * 0.23 + sy * wig2], p1];
          const [ex, ey] = p1;
          const endDir = Math.atan2(ey - b[2][1], ex - b[2][0]);
          if (level === LAST || (level >= 3 && rnd() < BS_STOP[level] * (0.5 + Math.abs(rel)))) { // おうぎの はしほど やめやすい
            // 先の まき: とちゅうで やめた えだは 大きく、いちばん 先は 小さく。5つに 1つは かぎ（半まわり）の まま
            // （まきの すきまが 線の 太さより せまいと つぶれて 点に 見えるので、細い 先は 1まわり まで・やめた えだは 大きく 1まわり〜1まわり半）
            const big = level < LAST - 1;
            const hook = rnd() < 0.18;
            // 大きさは 太さに あわせる（3だんめ 1.4〜1.8、4だんめ 1.15〜1.6。大きく そろった うずは 鉄の かざりに 見えた）
            const R = big ? BS_W[level] * 0.55 + 0.6 + rnd() * 0.45 : level < LAST ? 1.0 + rnd() * 0.45 : 0.7 + rnd() * 0.35;
            const turn = hook ? 2.2 + rnd() * 0.8 : big ? 6.4 + rnd() * 2.4 : 4.2 + rnd() * 2.4;
            // まきは 1だん 細い 太さで 描く（先へ 細く なる。太い まま まくと すきまが つぶれて「点の ある 玉」に 見えた）。
            // まきの 前の ベジェは 長さ 0（まきの 1つめの 円弧は えだの 先から 始まるので つながる）
            const ck = Math.min(level + 1, LAST);
            const cl = { b: [p1, p1, p1, p1], c: curl(b, rnd() < 0.5 ? -1 : 1, R, turn, big ? 0.58 : 0.45) };
            const br = ck === level ? { b, c: cl.c } : { b, c: [] };
            lv[level].push(br);
            if (ck !== level) lv[ck].push(cl);
            if (level >= 4 && rnd() < (Math.abs(rel) > 0.5 ? 0.6 : 0.35)) cand.push({ level, br, cl: ck !== level ? cl : null });
            return;
          }
          lv[level].push({ b, c: [] });
          const split = th0 + (th1 - th0) * (0.38 + rnd() * 0.24);
          const spr = BS_SPR[level + 1] * D2R * (0.8 + rnd() * 0.4);
          grow(level + 1, [ex, ey], endDir - spr, th0, split, r1);
          grow(level + 1, [ex, ey], endDir + spr, split, th1, r1);
        };
        const r0 = BS.R * 0.5;
        grow(0, [Math.cos(phi) * r0, Math.sin(phi) * r0], phi, phi - half, phi + half, r0);
      };
      BS_ARMS.forEach(growArm);
      // からみあいの えだを 上に 描きはじめる ところ（t）を えらぶ。ほかの えだの 上から 始めると 切りっぱなしの 先の ふちが
      // その えだの 中に こい くさび として 見えるので、まわりに ほかの えだが ない ところ（白い 上）から 始める。
      // 線が ゆっくり まがる ところ（とがった 折れめ）からも 始めない。
      // ほかの えだは 2×2 の ます（52×52）に 点を いれて 近くの ますだけ さがす（はじめの 1回だけ。点は ます ごとに [x, y, はば, えだの 番号] の ならび）
      const NC = 52;
      const gi = (v) => Math.min(NC - 1, Math.max(0, Math.floor(v / 2) + NC / 2));
      const G = Array.from({ length: NC * NC }, () => []);
      const bez = ([p0, p1, p2, p3], t, i) => {
        const u = 1 - t;
        return u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i];
      };
      const ids = new Map();
      lv.forEach((list, k) => list.forEach((br) => {
        const id = ids.size;
        ids.set(br, id);
        const add = (x, y, r) => G[gi(x) * NC + gi(y)].push(x, y, r + BS_W[k] / 2, id);
        if (br.c.length && br.b[0] === br.b[3]) add(br.c[0][0], br.c[0][1], br.c[0][2]); // まきだけの えだ: いちばん 外の 円
        else for (let i = 0; i <= 6; i++) add(bez(br.b, i / 6, 0), bez(br.b, i / 6, 1), 0);
      }));
      const clear = (x, y, w, a, b) => {
        const cx = gi(x);
        const cy = gi(y);
        for (let i = Math.max(0, cx - 2); i <= Math.min(NC - 1, cx + 2); i++) {
          for (let j = Math.max(0, cy - 2); j <= Math.min(NC - 1, cy + 2); j++) {
            const c = G[i * NC + j];
            for (let n = 0; n < c.length; n += 4) {
              if (c[n + 3] !== a && c[n + 3] !== b && Math.hypot(c[n] - x, c[n + 1] - y) < c[n + 2] + w / 2 + 0.6) return false;
            }
          }
        }
        return true;
      };
      for (const { level, br, cl } of cand) {
        const a = ids.get(br);
        const b = cl ? ids.get(cl) : -1;
        const t = [0.45, 0.55, 0.35, 0.65].find((t) => speed(br.b, t) > 0.6 && clear(bez(br.b, t, 0), bez(br.b, t, 1), BS_W[level], a, b));
        if (t === undefined) continue;
        over[level].push({ b: tail(br.b, t), c: br.c });
        if (cl) over[level + 1].push(cl);
      }
      return { lv, over };
    })());
    // えだの 列を 1つの パスに（dx, dy ＝ ずらす 分）
    // かげ・光の 線（dx, dy で ずらす）は まきを 入れない（まきの 中で ずらすと 内がわに こい わが できて「@」に 見えた）
    const path = (list, dx = 0, dy = 0) => {
      ctx.beginPath();
      for (const { b, c } of list) {
        ctx.moveTo(b[0][0] + dx, b[0][1] + dy);
        ctx.bezierCurveTo(b[1][0] + dx, b[1][1] + dy, b[2][0] + dx, b[2][1] + dy, b[3][0] + dx, b[3][1] + dy);
        if (!dx) for (const [x, y, r, a0, a1, ccw] of c) ctx.arc(x, y, r, a0, a1, ccw);
      }
    };
    const line = (list, color, w, dx = 0, dy = 0) => {
      path(list, dx, dy);
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // ① うで: ふちの 線を ぜんぶ 先に（分かれめに つなぎめの 線を 出さない）→ 太い だんから 色・右下の かげ・左上の 光
    lv.forEach((list, k) => line(list, edge, BS_W[k] + (k < 4 ? 0.7 : 0.5)));
    lv.forEach((list, k) => {
      const w = BS_W[k];
      line(list, BS_COL[k], w);
      // かげと 光の 線は 先を まるく しない（分かれめで まるい 先が かさなると 管の つぎめの「ふし」に 見えた）
      ctx.lineCap = 'butt';
      if (k < 4) line(list, 'rgba(130,86,42,0.3)', w * 0.42, w * 0.2, w * 0.24);
      if (k < 3) line(list, 'rgba(255,248,230,0.42)', w * 0.22, -w * 0.18, -w * 0.21);
      ctx.lineCap = 'round';
    });
    // ② からみあい: 細い えだの いくつかを もう一度 上に 描く（となりの うでの えだの 上を とおり、あみめに 見せる）。
    // もとの えだと 同じ 太さ・色で（いちばん 細い 太さで 描くと、4だんめの えだの 上では ふちの 色が ぬりを ぜんぶ かくし、こい「@」の わに 見えた）。
    // 先は ふちも ぬりも 切りっぱなし（とちゅうから 始まる ところに 線や まるい こぶを 出さない。下の えだと 同じ 太さなので つぎめは 見えない）。
    // ふちを ぜんぶ 先に（えだと その 先の 細い まきの つなぎめに ふちの 線を 出さない）
    ctx.lineCap = 'butt';
    over.forEach((list, k) => list.length && line(list, edge, BS_W[k] + 0.5));
    over.forEach((list, k) => list.length && line(list, BS_COL[k], BS_W[k]));
    ctx.lineCap = 'round';
    // ③ 盤（まるい 五角形。かどが うでの つけね）
    const disc0 = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * PI * 2;
      let m = 0;
      for (const [phiD] of BS_ARMS) m = Math.max(m, Math.cos(a - phiD * D2R));
      const r = BS.R * (0.9 + 0.12 * m ** 6);
      disc0.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    // 盤の かげ（右下。うでより すこし もりあがる）。ずらしを 大きく こく すると 白い すきまに はいいろの 三日月の よごれが 出た
    shape(ctx, disc0.map(([x, y]) => [x + 0.35, y + 0.45]), 'rgba(110,72,34,0.14)', null);
    shape(ctx, disc0, rgrad(ctx, -3, -3.5, BS.R * 1.6, ['#d3aa76', '#bf955f', '#a27646']), edge, 0.55);
    // こまかい つぶ（はだ）。1つの パスに まとめて ぬる。すじの 上にも まく（すじが はめこんだ 部品で なく からだの もりあがりに 見える）
    const grains = (n, seed, color) => {
      const gr = seeded(seed);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = gr() * PI * 2;
        const r = Math.sqrt(gr()) * BS.R;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        ctx.moveTo(x + 0.2, y);
        ctx.arc(x, y, 0.12 + gr() * 0.14, 0, PI * 2);
      }
      ctx.fillStyle = color;
      ctx.fill();
    };
    within(ctx, disc0, () => {
      grains(70, 3802, 'rgba(110,76,38,0.28)');
      // くみと くみの あいだ（うでと うでの あいだ）は すこし くぼんで くらい（すじの くみが うきあがって 見える）
      for (const [phiD] of BS_ARMS) {
        const a = (phiD + 36) * D2R;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const V = (r, w) => [c * r - s * w, s * r + c * w];
        shape(ctx, [V(2.4, 0), V(5, -1.7), V(8.6, -2.9), V(11, -3.3), V(11, 3.3), V(8.6, 2.9), V(5, 1.7)], 'rgba(116,82,42,0.11)', null);
        shape(ctx, [V(3.4, 0), V(5.4, -1.1), V(8.6, -2), V(11, -2.4), V(11, 2.4), V(8.6, 2), V(5.4, 1.1)], 'rgba(116,82,42,0.11)', null); // 2まいで ふちを ぼかす
      }
      // ふくらんだ すじ（実物の 「放射楯」）: うでの つけねの 左右に 2本ずつ。くみの 2本は 細い みぞを はさんで ならぶ（くみが ひとまとまりに 見える）。
      // 中心がわは 細く、ふちへ いくほど 太い（はばの そろった つやつやの 棒だと ホイールの スポークや 「||」の 錠剤に 見えた）。
      // 色は 盤に 近く、左上の がわが すこし あかるく 右下が くらい ＋ 右下に うすい かげ
      for (const [phiD] of BS_ARMS) {
        const c = Math.cos(phiD * D2R);
        const s = Math.sin(phiD * D2R);
        const ls = s - c > 0 ? 1 : -1; // w ＞ 0 の がわが 左上を むくか
        for (const sg of [-1, 1]) {
          const P = (r, w) => {
            const off = sg * (0.9 + (r - 4) * 0.1) + w * (0.5 + Math.max(0, r - 4) * 0.11); // 半分の はば r＝4 で 0.5 → r＝10.4 で 1.2
            return [c * r - s * off, s * r + c * off];
          };
          const rib = [P(10.6, -1), P(8.6, -1), P(6.6, -1), P(4.8, -1), P(4.0, -0.85), P(3.5, 0), P(4.0, 0.85), P(4.8, 1), P(6.6, 1), P(8.6, 1), P(10.6, 1)];
          shape(ctx, rib.map(([x, y]) => [x + 0.3, y + 0.36]), 'rgba(92,60,26,0.26)', null); // ふくらみの かげ（右下）
          shape(ctx, rib, lgrad(ctx, ...P(7.5, ls), ...P(7.5, -ls), ['#e2bf8c', '#cfa56e', '#b28653']), 'rgba(116,80,40,0.5)', 0.3);
          stroke(ctx, [P(9.8, ls * 0.45), P(7.4, ls * 0.45), P(5.2, ls * 0.3)], 'rgba(255,248,230,0.3)', 0.4); // 光（左上の がわ）
        }
      }
      grains(26, 3817, 'rgba(110,76,38,0.2)');
    });
    shape(ctx, disc0, null, edge, 0.55);
  },
};

// ヒカリボヤ（よこから。すこし ななめに して ひらいた はしの あなが 見える ように。もとは deep4.js の オオグチボヤ（すきとおる ゼリー）と deep3.js の glow）
// 資料の 数字: 長さ 10〜60cm、はば 4〜6cm（長さ ÷ はば ＝ 5〜10）。ここでは 長さ 150・はば 16 → 32（ひらいた がわが ふとい つつ。長さ ÷ はば ＝ 4.7〜9.4）。
// 1cm に ならない 小さな 生きもの（個虫）が 何百〜何千と あつまった つつで、かたほうの はしは まるく とじ、もう かたほうに 大きな あなが 1つ。
// おもての 全部に 個虫の 先の 小さな いぼと やわらかい とげが びっしり（キュウリの はだの よう）→ りんかくにも とげを 出す。
// すきとおった うすい ピンク〜白っぽい ゼリー。さわると あおみどりに 強く ひかる（ひかる 点と うすい ぼかし。背景は 白の まま）
const PYRO = { L: 150, W0: 8, W1: 16, ang: -0.3 };
const pyroW = (u) => {
  // つつの 半分の はば（とじた はしは まるく、ひらいた がわへ ふとく なる）
  const t = u / PYRO.L;
  const base = PYRO.W0 + (PYRO.W1 - PYRO.W0) * t ** 0.9;
  return base * Math.sqrt(Math.min(1, u / 9)) ** 0.9;
};
const pyrosome = {
  group: 'tunicate', level: 3, similar: ['predatoryTunicate', 'barrelShrimp', 'crownJelly'],
  box: [-73, -38, 79, 29],
  draw(ctx) {
    const edge = '#a8707c';
    const T = turner(0, 0, PYRO.ang, 0, 0);
    const at = (u, v) => T(u - PYRO.L / 2, v);
    const r = seeded(3900);
    // りんかく: 上の ふち（とじた はし → あな）に やわらかい とげ、あなの ふち（外がわ 半分）、下の ふち
    // ふちの やわらかい とげ（間かくも 高さも ばらばら。のこぎりの 歯の ように そろえない）
    const edgeLine = (sd) => {
      const out = [];
      let u = 0.6;
      while (u <= PYRO.L - 1.5) {
        const w = pyroW(u);
        out.push(at(u, sd * w));
        const gap = 2.2 + r() * 2.6;
        if (u > 5 && r() < 0.92) {
          const sp = 0.9 + r() * 1.6; // やわらかい とげ（先は まるい）
          out.push(at(u + gap * (0.35 + r() * 0.3), sd * (pyroW(u + gap / 2) + sp)));
        }
        u += gap;
      }
      return out;
    };
    const top = edgeLine(-1);
    const bot = edgeLine(1);
    const RX = PYRO.W1 * 0.36; // ななめから 見た あなの はば（よこに つぶれた だ円）
    const rimOut = [];
    for (let i = 1; i < 12; i++) {
      const a = -PI / 2 + (i / 12) * PI;
      rimOut.push(at(PYRO.L + Math.cos(a) * RX, Math.sin(a) * PYRO.W1));
    }
    const body = [at(0, 0), ...top, ...rimOut, ...bot.slice().reverse()];
    // ① からだ（すきとおった うすい ピンク。下がわ・右下ほど こい）
    const [ax, ay] = at(0, -PYRO.W1);
    const [bx, by] = at(0, PYRO.W1);
    shape(ctx, body, lgrad(ctx, ax + 40, ay - 10, bx + 40, by + 10, ['rgba(255,236,236,0.95)', 'rgba(250,208,212,0.93)', 'rgba(238,178,190,0.93)', 'rgba(212,138,156,0.95)']), null);
    within(ctx, body, () => {
      // 中の からっぽの つつが うっすら すける（まんなかが すこし こい おび）
      const inner = [];
      for (let u = 10; u <= PYRO.L; u += 6) inner.push(at(u, 0));
      stroke(ctx, inner, 'rgba(200,120,140,0.12)', PYRO.W1 * 0.9);
      // 個虫の いぼ（ふぞろいに びっしり。からだと 同じ すきとおった ピンクで、右下に うすい かげ・左上に 小さな 光だけ。白い 玉に しない）
      for (let i = 0; i < 230; i++) {
        const u = 4 + r() * (PYRO.L - 6);
        const v = (r() * 2 - 1) * 0.94;
        const w = pyroW(u);
        const [x, y] = at(u, v * w);
        const s = (0.8 + r() * 0.6) * (0.55 + 0.45 * Math.sqrt(1 - v * v));
        disc(ctx, x + s * 0.28, y + s * 0.36, s, 'rgba(184,104,126,0.22)');
        disc(ctx, x - s * 0.06, y - s * 0.08, s * 0.84, 'rgba(250,206,214,0.62)');
        disc(ctx, x - s * 0.32, y - s * 0.36, s * 0.24, 'rgba(255,248,248,0.75)');
      }
      // つつの まるみ（上が あかるく、下に かげ）
      const lit = [];
      const dark = [];
      for (let u = 6; u <= PYRO.L; u += 6) {
        lit.push(at(u, -pyroW(u) * 0.55));
        dark.push(at(u, pyroW(u) * 0.85));
      }
      stroke(ctx, lit, 'rgba(255,255,255,0.32)', 3.4);
      stroke(ctx, dark, 'rgba(150,80,100,0.16)', 5);
      shape(ctx, body, null, 'rgba(255,246,246,0.4)', 2.4); // すきとおる ふち
    });
    shape(ctx, body, null, edge, 0.5);
    // ② ひらいた あな（中の かべが 見える。おくほど こい）
    const rim = ell(...at(PYRO.L, 0), RX, PYRO.W1, 36, PYRO.ang);
    const [ox, oy] = at(PYRO.L, 0);
    shape(ctx, rim, rgrad(ctx, ox + 1.5, oy + 2, PYRO.W1, ['rgba(176,90,112,0.85)', 'rgba(206,130,148,0.8)', 'rgba(236,184,192,0.8)']), null);
    within(ctx, rim, () => {
      // 中の かべの いぼ（小さく うすく）
      for (let i = 0; i < 26; i++) {
        const a = r() * PI * 2;
        const k = 0.45 + r() * 0.45;
        const [x, y] = [ox + Math.cos(PYRO.ang) * Math.cos(a) * RX * k - Math.sin(PYRO.ang) * Math.sin(a) * PYRO.W1 * k, oy + Math.sin(PYRO.ang) * Math.cos(a) * RX * k + Math.cos(PYRO.ang) * Math.sin(a) * PYRO.W1 * k];
        disc(ctx, x, y, 0.55, 'rgba(255,220,226,0.6)');
      }
    });
    shape(ctx, rim, null, 'rgba(255,248,248,0.9)', 1.6); // あなの ふちの あつみ（白っぽい）
    shape(ctx, rim, null, edge, 0.5);
    // ③ あおみどりの ひかり（やわらかい 点と うすい ぼかし。かたい ふちは つけない）。つつ ぜんたいに ちらし、まんなかほど 多い
    const soft = (x, y, rr) => {
      ctx.fillStyle = rgrad(ctx, x, y, rr * 3.4, ['rgba(60,220,180,0.42)', 'rgba(60,220,180,0.14)', 'rgba(60,220,180,0)']);
      ctx.beginPath();
      ctx.arc(x, y, rr * 3.4, 0, PI * 2);
      ctx.fill();
      disc(ctx, x, y, rr, rgrad(ctx, x, y, rr, ['#f4fffb', '#bff5e4', 'rgba(110,226,196,0.9)']));
    };
    for (let i = 0; i < 46; i++) {
      const u = 8 + (PYRO.L - 14) * (i % 3 ? (r() + r()) / 2 : r()); // 3つに 2つは まんなかに よる
      const v = (r() * 2 - 1) * 0.8;
      const [x, y] = at(u, v * pyroW(u));
      soft(x, y, 0.65 + r() * 0.4);
    }
    soft(10, -2, 0.95); // 見分けポイントの 印の ところにも 1つ
  },
};

export const SPECIES = {
  fireflySquid,
  dumboOctopus,
  colossalSquid,
  redSnowCrab,
  sakuraShrimp,
  ventCrab,
  seaSpider,
  tubeWorm,
  basketStar,
  pyrosome,
};

// 見分けポイントの 印の 場所（i18n/zukan/deep.js の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  fireflySquid: [[-55, 8], [24, 8], [6, -6], [47, -12]],
  dumboOctopus: [[34, -37], [-28, 22], [-62, 39], [0, -34]],
  colossalSquid: [[-21.4, -0.6], [-60, -9], [30, 0], [70, -28]],
  redSnowCrab: [[-2, -6], [-50, -3], [15, 6], [20, -5]],
  sakuraShrimp: [[8, -4], [20, -28.4], [14, 4.4], [-41, -5]],
  ventCrab: [[-8, 4], [6.6, -16.4], [17, 10], [17, -36]],
  seaSpider: [[41, -39], [0, 6], [0, -19], [-20, 23]],
  tubeWorm: [[-3, 12], [10, -70], [7, -44], [2, 50]],
  basketStar: [[-10.6, -7.5], [35.8, 8.2], [3.4, -7.3], [-28.3, 27]],
  pyrosome: [[72, -22], [-20, 8], [10, -2], [-50, 14]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
