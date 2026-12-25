// catalog/plant11.js — しょくぶつの ずかん画: のはらの くさばな・かだん・にわの はな（v0.43.0 で 足した 7種）。部品は plant.js。
//
// rapeBlossom ナノハナ / wildThistle アザミ / butterburBud フキノトウ / lavender ラベンダー /
// hibiscus ハイビスカス / chineseLantern ホオズキ / japaneseIris ハナショウブ
//
// かくにん: 写真は 手に 入らなかった（しらべた サイトが どれも ひらけない）ので、7種とも 図鑑の 文（形・はば・数・色）だけで くらべた
// （名前を かくした テストや 絵の 先生の 指てきの あとに 直した ところも、写真では なく 文だけ）。
// 大きな 花びらの 花（hibiscus・japaneseIris）は 1まいずつ まがった 面として 描く（下の sheet）。フキノトウの つつみ（butterburBud）も 1まいずつ まがった 面だが、
// ななめ 上から 見た うら おもてと かさなりが いるので、立体で 計算する べつの 道具（budScale）を つかう。
// まえに「リアリティに かける」と 言われたのは おなじ 形の くりかえしだったので、花びら・は・とげ・つぼみは 1つずつ 長さ・むき・はば・こさを かえて ある。

import { PI, shape, stroke, disc, rgrad, lgrad, within, seeded, trace, resample, ell, snake } from '../draw.js';
import { TAU, place, tiltPts, stalk, soilShadow } from './plant.js';

// ---------- 共通の 小さな 道具 ----------

// たくさんの みじかい 線を 1つの パスで 描く（毛・脈を 1本ずつ stroke すると おそい）
// fine = 花びらの 脈など 細かい 線を たくさん ひく とき（はしと かどを まるく しない ので はやい。細いので 見た目は 同じ）
function lines(ctx, segs, color, w, fine = false) {
  ctx.beginPath();
  for (const seg of segs) {
    ctx.moveTo(seg[0][0], seg[0][1]);
    for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i][0], seg[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = fine ? 'butt' : 'round';
  ctx.lineJoin = fine ? 'bevel' : 'round';
  ctx.stroke();
}

// まっすぐな 辺の 小さな 形を まとめて ぬる（小さい ほしや ぎざぎざは 曲線に しない ほうが はやい）
function flat(ctx, polys, fill, edge = null, w = 0.3) {
  if (!polys.length) return;
  ctx.beginPath();
  for (const p of polys) {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.lineJoin = 'bevel';
    ctx.stroke();
  }
}

// たくさんの 小さな 形を 1つの パスで ぬる
function multi(ctx, polys, fill, edge = null, w = 0.3) {
  if (!polys.length) return;
  ctx.beginPath();
  for (const p of polys) trace(ctx, p, true);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.lineJoin = 'bevel';
    ctx.stroke();
  }
}

// たくさんの 小さな まるを 1つの パスで
function dotsOf(ctx, list, fill) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

const along = (p, a, d) => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d];
const clamp = (t) => Math.max(0, Math.min(1, t));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// 色の だん（[r, g, b] の ならび）から t（0〜1）の 色を まぜて とる
function ramp(stops, t) {
  const x = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mix(stops[i], stops[i + 1], x - i);
}
const rgb = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;

// ふちの ぎざぎざが 1つずつ ちがう は（plant.js の leaf は ぎざぎざの 大きさが そろう ので、はの 大きい 種類は これで 描く）。
// (x, y) = つけね、teeth = かたがわの 数、smooth = つけねから どこまで ぎざぎざが ないか、depth = ぎざぎざの ふかさ、bend = そり、
// palm = つけねから 太い 脈が 3本、soft = ひくい なみの ふち、sheen = つやの つよさ、turn = 0〜1（かたがわだけ せまく: ななめに 向いた は）。返す: { out, at(t, v), tip }
function toothedLeaf(ctx, x, y, ang, len, w, { flip = 1, teeth = 8, smooth = 0, depth = 0.12, pos = 0.4, bend = 0.08, seed = 1, fill, edge, edgeW = 0.5, vein, veins = 5, veinW = 0.5, palm = false, turn = 0, blunt = 1.05, sheen = 0, soft = false }) {
  const q = seeded(seed);
  const prof = (t) => Math.sin((PI / 2) * clamp(t < pos ? t / pos : (1 - t) / (1 - pos))) ** (t < pos ? 0.7 : blunt);
  const sway = 0.02 + q() * 0.02;
  const yMid = (t) => len * (bend * t * t + sway * Math.sin(t * 5));
  const half = (t, v) => (w / 2) * prof(t) * (v < 0 ? 1 - turn : 1);
  const P = (pts) => place(pts, x, y, ang, 1, flip);
  const side = (sg) => {
    const out = [];
    for (let i = 1; i < 5; i++) { const t = (smooth * i) / 5; if (smooth) out.push([len * t, yMid(t) + sg * half(t, sg)]); }
    let t = Math.max(0.05, smooth);
    const step = (0.96 - t) / teeth;
    for (let k = 0; k < teeth; k++) {
      const s = step * (0.8 + q() * 0.4);
      const d = depth * (0.65 + q() * 0.7);
      if (soft) {
        // ひくい さんかくの なみ（先の ほうへ かたむく）。なおかくの だんに すると、われた ガラスの ように 見える
        out.push([len * t, yMid(t) + sg * half(t, sg) * (1 - d)]);
        const e = Math.min(0.97, t + s * 0.72);
        out.push([len * (t + s * 0.36), yMid(t + s * 0.36) + sg * half(t + s * 0.36, sg) * (1 - d * 0.35)]);
        out.push([len * (e + 0.014), yMid(e) + sg * half(e, sg) * (1.03 + q() * 0.04), 1]);
        t = Math.min(0.96, t + s);
        continue;
      }
      out.push([len * (t + 0.004), yMid(t) + sg * half(t, sg) * (1 - d), 1]);
      out.push([len * (t + s * 0.4), yMid(t + s * 0.4) + sg * half(t + s * 0.4, sg) * (1 - d * 0.35)]);
      const e = Math.min(0.975, t + s * 0.86);
      out.push([len * (e + 0.012), yMid(e) + sg * half(e, sg) * (1.02 + q() * 0.03), 1]);
      t = Math.min(0.96, t + s);
    }
    return out;
  };
  const out = P([[0, 0, 1], ...side(-1), [len, yMid(1), 1], ...side(1).reverse()]);
  const at = (t, v) => P([[len * t, yMid(t) + v * half(t, v)]])[0];
  const [a, b] = [at(0.45, -1), at(0.45, 1)];
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], fill), edge, edgeW);
  within(ctx, out, () => {
    // まんなかの 脈から 片がわを すこし くらく（脈の ところで 2つに おれて いる）
    const low = Array.from({ length: 9 }, (_, i) => at(i / 8, 0));
    shape(ctx, [...low, ...Array.from({ length: 9 }, (_, i) => at(1 - i / 8, 1.3))], 'rgba(10,40,16,0.13)');
    // つや: 光の がわの 半分に、ぼけた あかるい 帯（ふちの はっきりした 白い 形を のせると シールに 見える）
    if (sheen) {
      const [m0, m1] = [at(0.5, 0), at(0.5, -1)];
      shape(ctx, [...low, ...Array.from({ length: 9 }, (_, i) => at(1 - i / 8, -1.2))], lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['rgba(238,252,228,0)', `rgba(238,252,228,${sheen * 0.4})`, `rgba(238,252,228,${sheen})`, `rgba(238,252,228,${sheen * 0.3})`, 'rgba(238,252,228,0)']));
    }
    // よこの 脈は かならず まんなかの 脈の 上から はじめる（はなれると ういて 見える）
    const side1 = [];
    const root = palm ? 0.2 : 0.06;
    for (const sg of [-1, 1]) {
      for (let i = 0; i < veins; i++) {
        const t = root + ((i + (sg > 0 ? 0.35 : 0)) / veins) * (0.8 - root) + (q() - 0.5) * 0.03;
        side1.push([at(t, 0), at(t + 0.07, sg * 0.42), at(Math.min(0.97, t + 0.18), sg * 0.92)]);
      }
      if (palm) stroke(ctx, [at(0.015, 0), at(0.1, sg * 0.3), at(0.24, sg * 0.56), at(0.46, sg * 0.8)], vein, veinW * 1.05);
    }
    lines(ctx, side1, vein, veinW * 0.62);
    stroke(ctx, low, vein, veinW * 1.5);
  });
  return { out, at, tip: at(1, 0) };
}

// ねもとを じめんの 線で そろえて 切る（はや くきの まるい はしが じめんの 上に 見えると、ぬいた ネギの ように なる）。[x0, y0, x1] = はこの 左・上・右
const aboveGround = (ctx, [x0, y0, x1], G, fn) => within(ctx, [[x0, y0, 1], [x1, y0, 1], [x1, G, 1], [40, G + 0.4], [0, G + 2.4], [-40, G + 0.4], [x0, G, 1]], fn);

// ---------- まがった 面（大きな 花びら・つつみ） ----------
// ハイビスカスと ハナショウブの 花びらは はばが ひろく、なみうって まがる。1まいを 1つの グラデーションで ぬると
// 紙を きりぬいた ように 見えるので、花びらを 立体の 面 f(u, v) → [x, y, z]（z は 手前ほど 大きい）で きめ、面の むきで あかるさを かえる。
// はじめは 四角い ますごとに ぬったが、ますの かどが 見えて「おりがみ」に なり、ふちの 線からも はみだした。
// いまは つけねから 先への ほそながい 帯（v の むきに nv 本）に 分け、帯の 中は なめらかな グラデーションで ぬる
// （帯の さかいめは 花びらの 脈の むきと 同じ なので めだたない）。ふちの 線は 帯と まったく 同じ 点で 引く（はみださない）。
// u = つけね(0)→ふち(1)、v = -1〜1（よこ）。veins = [[u, v], …] の 線の ならび。from〜to で よこの 一部だけを ぬりなおせる。folds = 面が むこうへ まわりこむ ところの りんかく（ふちが ないので べつに わたす）
const LIGHT = [-0.46, -0.62, 0.636]; // 光は 左上の 手前から
// 折れ線の 1くぎりを k 等分する（面に そって まがる 脈を なめらかに）
const bent = (v, k) => v.flatMap((p, i) => (i ? Array.from({ length: k }, (_, m) => [v[i - 1][0] + ((p[0] - v[i - 1][0]) * (m + 1)) / k, v[i - 1][1] + ((p[1] - v[i - 1][1]) * (m + 1)) / k]) : [p]));
function sheet(ctx, f, { nu = 12, nv = 20, tone, edge = null, edgeW = 0.4, veins = [], vein = null, veinW = 0.3, from = -1, to = 1, rim = true, folds = [] }) {
  const vAt = (j) => from + ((to - from) * j) / nv;
  const uAt = (i) => 1 - (1 - i / nu) ** 1.25; // ふちの ほうを こまかく（ふちは なみうつ）
  const P = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => f(uAt(i), vAt(j))));
  // 点ごとの 面の むき（となりの 点から）→ 色。帯の 中で なめらかに つながる
  const raw = P.map((row, j) => row.map((p, i) => {
    const a = row[Math.max(0, i - 1)], b = row[Math.min(nu, i + 1)];
    const c = P[Math.max(0, j - 1)][i], d = P[Math.min(nv, j + 1)][i];
    const s0 = b[0] - a[0], s1 = b[1] - a[1], s2 = b[2] - a[2];
    const t0 = d[0] - c[0], t1 = d[1] - c[1], t2 = d[2] - c[2];
    const n0 = s1 * t2 - s2 * t1, n1 = s2 * t0 - s0 * t2, n2 = s0 * t1 - s1 * t0;
    const back = n2 < 0; // うらがわを 見て いる
    const k = ((n0 * LIGHT[0] + n1 * LIGHT[1] + n2 * LIGHT[2]) / (Math.hypot(n0, n1, n2) || 1)) * (back ? -1 : 1);
    return tone(uAt(i), vAt(j), k, back);
  }));
  // となりの 帯と すこし まぜる（帯ごとの 色の だんを 目だたせない）
  const C = raw.map((row, j) => {
    const a = raw[Math.max(0, j - 1)], b = raw[Math.min(nv, j + 1)];
    return row.map((c, i) => [0, 1, 2].map((m) => (a[i][m] + 2 * c[m] + b[i][m]) / 4));
  });
  const runs = [];
  for (let j = 0; j < nv; j++) {
    const m = P[j].map((p, i) => [(p[0] + P[j + 1][i][0]) / 2, (p[1] + P[j + 1][i][1]) / 2]);
    // 画面で おりかえす 帯（ふちが まくれた ところ）は、そこで 切って 奥から 順に ぬる
    let i0 = 0;
    for (let i = 1; i <= nu; i++) {
      const turn = i < nu && i > i0 && (m[i + 1][0] - m[i][0]) * (m[i][0] - m[i0][0]) + (m[i + 1][1] - m[i][1]) * (m[i][1] - m[i0][1]) < 0;
      if (!turn && i < nu) continue;
      let z = 0;
      for (let k = i0; k <= i; k++) z += P[j][k][2];
      runs.push({ j, i0, i1: i, m, z: z / (i - i0 + 1) });
      i0 = i;
    }
  }
  runs.sort((p, q) => p.z - q.z);
  // ふちは 帯 1本に つき あいだの 点も とる（なみうつ ふちが かどばった 線に ならない ように）
  const E = Array.from({ length: nv }, (_, j) => [1 / 3, 2 / 3].map((k) => f(1, vAt(j + k))));
  if (edge) {
    // ふちの 線は 先に 引き、内がわの 半分は 面で かくす（線と 面の あいだに 白い すきまが 出ない）
    const loop = [];
    if (from === -1) loop.push(...P[0]);
    else loop.push(P[0][nu]);
    for (let j = 0; j < nv; j++) loop.push(...E[j], P[j + 1][nu]);
    if (to === 1) loop.push(...[...P[nv]].reverse().slice(1));
    lines(ctx, [loop, ...folds], edge, edgeW * 2, true);
  }
  for (const { j, i0, i1, m, z } of runs) {
    const a = P[j], b = P[j + 1];
    ctx.beginPath();
    ctx.moveTo(a[i0][0], a[i0][1]);
    for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(a[i][0], a[i][1]);
    if (i1 === nu) for (const p of E[j]) ctx.lineTo(p[0], p[1]);
    const last = j === nv - 1;
    for (let i = i1; i >= i0; i--) {
      // となりの 帯の 下へ すこし もぐらせる（さかいめに 白い すきまを 出さない）
      const wx = b[i][0] - a[i][0], wy = b[i][1] - a[i][1];
      const e = last ? 0 : 0.4 / (Math.hypot(wx, wy) || 1);
      ctx.lineTo(b[i][0] + wx * e, b[i][1] + wy * e);
    }
    ctx.closePath();
    const [x0, y0] = m[i0], [x1, y1] = m[i1];
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
    const col = (i) => rgb(mix(C[j][i], C[j + 1][i], 0.5));
    if (l2 < 0.4) ctx.fillStyle = col(i1);
    else {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      let t = 0;
      for (let i = i0; i <= i1; i++) {
        if ((i - i0) % 2 && i < i1) continue; // 色の だんは 1つ おきで じゅうぶん なめらか（はやい）
        t = i === i0 ? 0 : i === i1 ? 1 : Math.min(1, Math.max(t, ((m[i][0] - x0) * dx + (m[i][1] - y0) * dy) / l2));
        g.addColorStop(t, col(i));
      }
      ctx.fillStyle = g;
    }
    ctx.fill();
  }
  if (vein) lines(ctx, veins.map((v) => bent(v, 3).map(([a, b]) => f(a, b))), vein, veinW, true);
  // まくれて 手前に 来た ふちの 線（面の 上に 見える）
  if (edge && rim) {
    const over = [];
    for (const { j, i0, i1 } of runs) if (i0 > 0 && i1 === nu) over.push([P[j][nu], ...E[j], P[j + 1][nu]]);
    if (over.length) lines(ctx, over, edge, edgeW);
  }
}

// 花びら 1まいを ひらたく ひろげた 形。ふち（u = 1）の ぜんぶが 1本の まるい 線に なり、v は つけねから その 線への おうぎの むき
// （まえの 作りは 先の 1点に あつまる 形だったので、先が とがって ひろい まるい 花びらに ならなかった）。
// 返す at(u, v) = [先への きょり（len が 1）, よこの ずれ（W = はんぶんの はば）, ふちの 角度]
// c = いちばん ひろい 高さ（0〜1）、sweep = ふちが どこまで まわりこむか、claw = つけねの はば（fade = 先へ きえる はやさ）、point = 先の とがり、pinch = つけねの くびれ
function fan(W, { c = 0.6, sweep = 2.05, claw = 0.12, point = 0, pinch = 1.15, fade = 2 } = {}) {
  return (u, v) => {
    const th = v * sweep;
    const s = Math.sin(th);
    const y = c + (1 - c) * Math.cos(th);
    const x = s * (1 - point * Math.max(0, Math.cos(th)) ** 2);
    return [u * y, W * (x * u ** pinch + claw * v * (1 - u) ** fade), th];
  };
}

// 花の むき（axis）に あわせた 3つの 方向。place3(半径, 高さ, まわりの 角度, よこの ずれ) → 画面の [x, y, z]
function flowerFrame(cx, cy, axis, up = [0, -1, 0]) {
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const A = norm(axis);
  const E1 = norm(cross(up, A));
  const E2 = cross(A, E1);
  return (r, h, phi, side = 0) => {
    const c = Math.cos(phi), s = Math.sin(phi);
    const p = [0, 1, 2].map((i) => A[i] * h + (E1[i] * c + E2[i] * s) * r + (-E1[i] * s + E2[i] * c) * side);
    return [cx + p[0], cy + p[1], p[2]];
  };
}

// 花びらの まんなかの 線: 花の じくから はかった かたむき th(u) を つみあげて、[半径, 高さ] の 表に する
function profile(L, th, n = 40) {
  const R = [0], H = [0];
  for (let i = 1; i <= n; i++) {
    const a = th((i - 0.5) / n);
    R.push(R[i - 1] + (Math.sin(a) * L) / n);
    H.push(H[i - 1] + (Math.cos(a) * L) / n);
  }
  return (u) => {
    const x = clamp(u) * n;
    const i = Math.min(n - 1, Math.floor(x));
    return [R[i] + (R[i + 1] - R[i]) * (x - i), H[i] + (H[i + 1] - H[i]) * (x - i)];
  };
}
// ---------- ハイビスカス（ブッソウゲ） ----------
// 花びら 5まいは はばが ひろく、となりの 1まいに かぶさる（風車の ような かさなり）。1まいずつ まるい 先が 外へ 出て、
// ふちは ふぞろいに なみうつ（ふちを なめらかに つなげると、かげが じゃがいもに、色が 赤い ぬのや ぼうしに 見えた）。のどは こい 赤。
// まんなかから 1本の ながい はしら（おしべの つつ）が つきでて、先の ほうに きいろい おしべ、いちばん 先に 5つの 赤い めしべの たま。
// 花を ななめに むけて、はしらの 先が 花びらの あいだから 白い ところへ 出る ように する（赤い 花びらの 上だと はしらが 見えない）
function hibiscusBloom(ctx, cx, cy, L, axis, rot, seed) {
  const q = seeded(seed);
  const F = flowerFrame(cx, cy, axis);
  const cols = { dark: [92, 2, 18], low: [138, 8, 22], mid: [206, 22, 32], high: [234, 50, 48], shine: [250, 122, 100] };
  const list = [];
  for (let i = 0; i < 5; i++) {
    const phi = rot + (i / 5) * TAU + (q() - 0.5) * 0.12;
    const len = L * (0.93 + q() * 0.13);
    const W = L * (0.44 + q() * 0.055);
    const open = 1.5 + (q() - 0.5) * 0.16;
    const line = profile(len, (u) => 0.4 + (open - 0.4) * clamp(u / 0.4) ** 0.7 + 0.3 * clamp((u - 0.62) / 0.38) ** 1.4);
    const plan = fan(W, { c: 0.56 + q() * 0.05, sweep: 2.0, claw: 0.17, pinch: 1.05 });
    const ph = [q() * 6, q() * 6, q() * 6, q() * 6];
    const n = 5 + q() * 2; // なみの こまかさ（1まいごとに ちがう）
    const f = (u, v) => {
      const [a, x, th] = plan(u, v);
      const [r, h] = line(a);
      const e = u ** 5;
      // ふちの なみ: 大きい うねり ＋ こまかい ちぢれ。りんかくも すこし でこぼこ させる
      const wave = u * u * L * (0.05 * Math.sin(th * 2.3 + ph[0]) + 0.012 * Math.sin(u * 7 + th * 2 + ph[2])) + e * L * (0.052 * Math.sin(th * n + ph[1]) + 0.022 * Math.sin(th * n * 2.3 + ph[3]));
      const rag = e * L * (0.026 * Math.sin(th * n + ph[1] + 1.1) + 0.014 * Math.sin(th * n * 1.9 + ph[2]));
      return F(r + rag * Math.cos(th), h + wave + u * u * 0.09 * L * (x / W) ** 2 + x * 0.13 * u, phi, x + rag * Math.sin(th));
    };
    const veins = [];
    for (let k = -6; k <= 6; k++) {
      const v = k / 7 + (q() - 0.5) * 0.05;
      veins.push([[0.12, v], [0.55, v], [0.9 - q() * 0.1, v]]);
      veins.push([[0.42 + q() * 0.1, v], [0.68, v + 0.045], [0.95 - q() * 0.06, v + 0.07]]);
    }
    list.push([f, {
      tone: (u, v, k, back) => {
        // 花は 右（光の はんたいがわ）を むくので、そのままだと くらい 赤に しずむ。うすい 花びらは 光を とおすので 下じきを あかるく する
        const c = ramp([cols.low, [180, 14, 28], cols.mid, cols.high, cols.shine], 0.36 + 0.64 * k + 0.12 * (u - 0.5) + (back ? 0.16 : 0));
        const under = 1 - 0.4 * clamp((-v - 0.2) / 0.55) * clamp(1.5 - u); // となりの 花びらの 下に なる がわは かげ
        return mix(cols.dark, c.map((x) => x * under), clamp((u - 0.04) / 0.34) ** 0.75);
      },
      edge: 'rgba(118,6,20,0.9)', edgeW: 0.42, veins, vein: 'rgba(112,2,18,0.26)', veinW: 0.28, nu: 12, nv: 24,
    }]);
  }
  // どの 花びらも +v の がわで となりに かぶさる。さいごの 1まいは はじめの 花びらの かぶさる がわだけを もう いちど ぬる
  for (const [f, o] of [...list].reverse()) sheet(ctx, f, o);
  const [f4, o4] = list[4];
  sheet(ctx, f4, { ...o4, from: 0, nv: 12, veins: o4.veins.filter((v) => v[0][1] > 0) });
  return F;
}

// はしら（おしべの つつ ＋ めしべ）: のどから 出て、先へ むかって ゆるく 上へ そる。色は 花びらと 同じ 赤で、つけねは のどの 赤に とけこむ
// （うすい ピンクの ぼうを のせると、マッチや へらの ように 見えた）。つけねを とうめいに ぼかすと 花びらに のせた ぼうに 見えるので、こい 赤の のどから 出る ところまで ぬる。先 半ぶんに きいろい おしべが 長さの ちがう 糸で ぐるりと つく
function hibiscusColumn(ctx, F, L, seed) {
  const q = seeded(seed);
  const at = (t) => { const p = F(0, L * t, 0); return [p[0], p[1] - L * 0.22 * t ** 2]; };
  const axis = Array.from({ length: 9 }, (_, i) => at(0.005 + (i / 8) * 0.995)); // のどの いちばん こい ところから はじめる（とちゅうから 見えると、花びらに ぼうを のせた ように 見える）
  // 花びらに おちる かげ（はしらが 花びらから うき出て 見える）
  for (const w of [2.6, 1.5]) shape(ctx, snake(axis.slice(0, 6).map(([x, y], i) => [x + i * 0.2, y + 0.8 + i * 0.75]), [w, w * 1.6, w * 1.3, 0.2], 14).outline, 'rgba(70,0,12,0.2)');
  const back = [];
  const front = [];
  for (let i = 0; i < 74; i++) {
    const t = 0.4 + 0.56 * (i / 74) ** 0.8; // 先の ほうほど こむ
    const p = at(t);
    const n = at(t + 0.02);
    const dir = Math.atan2(n[1] - p[1], n[0] - p[0]);
    const spin = i * 2.4 + q() * 0.6; // はしらの まわりを らせんに
    const r = (6.3 - t * 2.4) * (0.6 + q() * 0.6);
    const lean = 0.25 + q() * 0.6;
    const e = [p[0] + Math.cos(dir) * r * lean - Math.sin(dir) * Math.sin(spin) * r, p[1] + Math.sin(dir) * r * lean + Math.cos(dir) * Math.sin(spin) * r];
    (Math.cos(spin) < 0 ? back : front).push([p, e, dir + (q() - 0.5) * 2, 0.6 + q() * 0.2]);
  }
  // やくは まるい つぶでは なく、糸の 先に よこむきに つく 小さな まめの 形（つぶを そろえると トウモロコシに 見える）
  const anthers = (list, dark) => {
    lines(ctx, list.map(([a, b]) => [a, b]), dark ? '#c04a40' : '#ff9d84', 0.3);
    const beans = list.map(([, b, a, s]) => place([[-1.5, 0.35], [-0.9, -0.8], [0, -0.5], [0.9, -0.8], [1.5, 0.35], [0, 0.9]], b[0], b[1], a, s));
    multi(ctx, beans.filter((_, i) => i % 3 === 0), dark ? '#d59a14' : '#f4bc22', '#a8700c', 0.14);
    multi(ctx, beans.filter((_, i) => i % 3), dark ? '#e6b024' : '#ffde48', '#b07a10', 0.14);
  };
  anthers(back, true);
  const S = snake(axis, [2.4, 2.8, 2.4, 2.1, 1.9, 1.7], 26);
  const [a, b] = [axis[0], axis[8]];
  shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], ['#5c0212', '#9c1222', '#c0202e', '#d8323a', '#dc383e', '#d8323a']), lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(58,0,8,0.4)', '#5c0410', '#7a0a18']), 0.36);
  stroke(ctx, S.up.slice(3, 24).map(([x, y], i) => [x + (S.c[i + 3][0] - x) * 0.45, y + (S.c[i + 3][1] - y) * 0.45]), lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(255,140,120,0.1)', 'rgba(255,160,140,0.75)', 'rgba(255,176,156,0.75)']), 0.5);
  anthers(front, false);
  // めしべの 先（5つに わかれて、まるい 赤い たま）。長さも ひらきかたも そろえない
  const tip = axis[8];
  const d = Math.atan2(tip[1] - axis[7][1], tip[0] - axis[7][0]);
  for (const [k, l, r] of [[-1.05, 4.6, 0.9], [1.0, 4.2, 0.95], [-0.5, 6.6, 1.0], [0.42, 5.6, 0.85], [0.02, 7.6, 0.95]]) {
    const e = along(tip, d + k, l);
    stroke(ctx, [along(tip, d, -0.4), along(tip, d + k * 0.55, l * 0.5), e], '#c8323a', 0.55);
    disc(ctx, e[0], e[1], r, rgrad(ctx, e[0] - 0.3, e[1] - 0.4, r * 1.3, ['#e8484e', '#b00e22', '#820818']), '#6a0614', 0.16);
  }
}

// つやの ある は。ふちの ぎざぎざは あらく、先の ほうの 3ぶんの 2に だけ（つけねの ほうは なめらか）
function hibiscusLeaf(ctx, x, y, ang, len, w, flip, far = false) {
  return toothedLeaf(ctx, x, y, ang, len, w, {
    flip, teeth: 6, smooth: 0.28, depth: 0.12, pos: 0.36, bend: 0.12, seed: Math.round(len * 7 + ang * 10), sheen: far ? 0.16 : 0.34,
    fill: far ? ['#4f8c48', '#3a7440', '#285a34'] : ['#5fa24e', '#3a8040', '#23582c'], edge: '#143618', vein: 'rgba(182,218,150,0.6)', veins: 5, palm: true,
  });
}

// つぼみ: かさを まいた ように 花びらが ねじれて とじた、先の とがった 形。下に みどりの がく（5つの とがり）と 小さな ほそい は
function hibiscusBud(ctx, x, y, ang, s) {
  const P = (pts) => place(pts, x, y, ang, s);
  const body = P([[4, -4], [10, -5.6], [18, -5], [25, -2.6], [29, 0.4, 1], [24, 3.2], [17, 5.2], [10, 5.4], [4, 4]]);
  const [a, b] = P([[14, -6], [14, 6]]);
  shape(ctx, body, lgrad(ctx, a[0], a[1], b[0], b[1], ['#f0504c', '#cc1c2a', '#8c0a1a']), '#6a0614', 0.45);
  within(ctx, body, () => {
    for (const [y0, y1] of [[-5, 2.6], [-1.6, 4.4]]) {
      const l = P([[6, y0], [13, y0 * 0.6 + y1 * 0.1], [21, y1 * 0.7], [28, 0.6]]);
      stroke(ctx, l, 'rgba(90,2,16,0.5)', 1.6 * s);
      stroke(ctx, l, 'rgba(255,150,130,0.45)', 0.4);
    }
  });
  hibiscusCup(ctx, x, y, ang, s);
}

// がく（つつの 先が 5つに とがる）と、つけねの 小さな ほそい は
function hibiscusCup(ctx, x, y, ang, s) {
  const P = (pts) => place(pts, x, y, ang, s);
  const [a, b] = P([[8, -6], [8, 6]]);
  const cal = P([[-1, -2.4], [3, -4.8], [8, -5.8], [13.5, -5.8, 1], [10, -3.4], [15, -1.2, 1], [10.4, 1], [14.4, 4.4, 1], [8, 5.6], [3, 4.8], [-1, 2.4]]);
  shape(ctx, cal, lgrad(ctx, a[0], a[1], b[0], b[1], ['#a4cc74', '#6a9c48', '#45763a']), '#2c5626', 0.45);
  lines(ctx, [P([[0, -1.4], [6, -3], [12, -4.8]]), P([[0, 0], [7, -0.6], [14, -1.2]]), P([[0, 1.4], [6, 2.8], [13, 4]])], 'rgba(40,84,34,0.5)', 0.35);
  for (const [a0, l] of [[-1.25, 6.4], [1.2, 6], [-0.75, 7.6], [0.7, 7.2], [-0.2, 7]]) multi(ctx, [P(place([[0, -0.7], [l * 0.5, -0.9], [l, 0, 1], [l * 0.5, 0.8], [0, 0.7]], -0.6, 0, a0))], '#7fae58', '#2c5626', 0.35);
}

// えだ: ねもとは 木の いろで、先へ ほそく みどりに かわり、そのまま わかい めに つづく（まるい はしで おわると、ぼうに 見える）。
// ふし（nodes = 0〜1 の いち）は すこし ふくらみ、はの おちた あと（三日月の かたち）と、皮の 小さな つぶが ある
function hibiscusTwig(ctx, pts, w0, w1, nodes, seed) {
  const q = seeded(seed);
  const widths = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return (w0 + (w1 - w0) * t ** 0.9) * (1 + nodes.reduce((m, n) => m + 0.3 * Math.exp(-(((t - n) / 0.022) ** 2)), 0) + 0.03 * Math.sin(i * 2.1)); });
  const S = stalk(ctx, pts, widths, ['#b4b084', '#8a8660', '#5c5a3c'], '#38401f', 0.45, 54);
  const [a, b] = [S.c[14], S.c[46]];
  shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(134,178,88,0)', 'rgba(134,178,88,0.7)', '#8fbc60']), '#38501f', 0.3);
  const on = (i, k) => [S.c[i][0] + (S.up[i][0] - S.c[i][0]) * k, S.c[i][1] + (S.up[i][1] - S.c[i][1]) * k];
  // きった 口（まるい はしの ままだと 棒に 見える）
  shape(ctx, ell(S.c[0][0] - 0.3, S.c[0][1] + 0.2, 1.1, w0 * 0.46, 14, Math.atan2(S.c[1][1] - S.c[0][1], S.c[1][0] - S.c[0][0])), '#e4dcb4', '#4c4528', 0.35);
  // 皮の たての すじと つぶ（ねもとの ほうだけ）
  lines(ctx, Array.from({ length: 9 }, () => { const i = 1 + Math.floor(q() * 20), k = (q() - 0.5) * 1.3; return [0, 1, 2, 3].map((m) => on(i + m, k + m * 0.04)); }), 'rgba(58,54,32,0.42)', 0.26, true);
  dotsOf(ctx, Array.from({ length: 15 }, () => [...on(2 + Math.floor(q() * 24), (q() - 0.45) * 1.3), 0.2 + q() * 0.2]), 'rgba(236,232,204,0.75)');
  for (const n of nodes.slice(0, 3)) {
    const i = Math.round(n * 53) - 1;
    const d = Math.atan2(S.c[i + 1][1] - S.c[i][1], S.c[i + 1][0] - S.c[i][0]);
    const p = on(i, -0.15 + q() * 0.4);
    shape(ctx, place([[-0.5, -1], [0.55, -0.7], [0.7, 0], [0.55, 0.7], [-0.5, 1], [0, 0]], p[0], p[1], d, 0.95), '#d8cfa6', '#5a5232', 0.22);
  }
}

const hibiscus = {
  group: 'mallow', level: 2, similar: ['azalea', 'camellia', 'spiderLily', 'okra', 'poinsettia'],
  box: [-84, -51, 78, 61],
  draw(ctx) {
    const stem = ['#9cc06a', '#5e8a42'];
    const petiole = (a, b, w = 2) => stalk(ctx, [a, [(a[0] + b[0]) / 2 - 0.8, (a[1] + b[1]) / 2], b], [w, w * 0.85, w * 0.78], stem, '#2c5626', 0.4, 8);
    // うしろの は・はの え・つぼみの え・花の えは、えだより 先に 描く（つけねを えだに かくす）。はは ふしごとに 左右 たがいちがい。
    // つぼみと 花は、かならず じぶんの はの つけね（上がわの わき）から 出る。
    // 花の すぐ 下に は を おかない（かげが 花と 1つの かたまりに なって、花びらの 形が 見えなく なる）
    hibiscusLeaf(ctx, -50, 46.5, 0.2, 30, 17, -1, true);
    petiole([-58, 42], [-50, 46.5]);
    hibiscusLeaf(ctx, -36, 5, -1.68, 42, 25, 1, true);
    petiole([-32, 17], [-36, 5]);
    petiole([-49, 34.5], [-58, 30.5]);
    petiole([-40, 27], [-31, 32.5]);
    stalk(ctx, [[-47.5, 33], [-54.5, 21], [-58, 7]], [2.4, 2.1, 2.4], stem, '#2c5626', 0.45, 12);
    // 花の え: ほそい みどり（花が 木の えだに じかに ささると、ぼうの 先の うちわに 見える）
    stalk(ctx, [[-39.5, 26.5], [-27, 21.5], [-14, 15], [-6, 9]], [2.4, 2, 2, 2.3], stem, '#2c5626', 0.45, 18);
    // えだの 先の わかい は（まだ 小さく、あかるい みどり）
    const young = (x, y, a, len, w, flip) => toothedLeaf(ctx, x, y, a, len, w, { flip, teeth: 4, smooth: 0.3, depth: 0.1, pos: 0.38, bend: 0.16, seed: Math.round(len * 9), sheen: 0.2, fill: ['#a4cc70', '#7bb052', '#5a8f42'], edge: '#335c26', edgeW: 0.4, vein: 'rgba(226,242,190,0.7)', veins: 4, veinW: 0.4 });
    young(-24.6, 4.4, -0.42, 13, 6.4, 1);
    hibiscusTwig(ctx, [[-77, 57], [-58, 42], [-42, 29], [-32, 17], [-25, 5], [-22, -0.5]], 4.9, 1, [0.12, 0.31, 0.44, 0.56, 0.7, 0.86], 9);
    young(-22.1, -0.2, -1.2, 12, 4.8, -1);
    hibiscusBud(ctx, -58, 6, -1.68, 1.02);
    hibiscusLeaf(ctx, -31, 32.5, 0.62, 35, 21, -1);
    hibiscusLeaf(ctx, -58, 30.5, PI + 0.06, 26, 16, -1);
    hibiscusCup(ctx, -9, 11.5, -0.62, 1.05);
    const F = hibiscusBloom(ctx, 22, -8, 41, [0.66, 0.03, 0.75], 0, 7);
    hibiscusColumn(ctx, F, 77, 5);
  },
};

// ---------- ハナショウブ ----------
// 花: 外の 花びら 3まいは はばが ひろく、いちど よこへ 出てから したへ たれる。つけねに きいろい すじ（カキツバタは 白、アヤメは あみめ）。
// 内の 花びら 3まいは 小さく ほそく 立つ。まんなかに 花びらの ような めしべの うで 3本が、きいろい すじの はじまりに かぶさる。
// すこし 上から 見て、花を ななめ（左）へ まわす。まっ正面に して 左右を そろえると、まんなかの しろい ところが 口、すじが 目の
// ように ならび、ランの 花や むらさきの ドレスの 人に 見えた。きいろい すじは 3まいとも 見える ように 大きく（アヤメ・カキツバタとの ちがいは ここだけ）。
// よこの 2まいは 本当の むき（120ど）だと うらがわしか 見えず、ぼうしの つばの ように なるので、すこし 手前へ まわして おもてを 見せる
const IRIS = [[50, 18, 90], [82, 34, 138], [114, 58, 176], [146, 92, 206], [186, 146, 230]];
function irisBloom(ctx, cx, cy, L, seed) {
  const q = seeded(seed);
  const F = flowerFrame(cx, cy, [0.02, -0.82, 0.57], [0, 0, 1]);
  const front = PI / 2 + 0.34;
  // 外の 花びら（たれる）。roll = 面を 手前へ ねじる ぶん、ripple = ふちの なみの 大きさ、
  // belly = 左右の よこの ふちの ふくらみ（つけねから まっすぐ のびると、はさみで 切った 紙に 見える）
  const fall = (phi, k, W, droop, roll, out = 0.95, stripe = 0.2, ripple = 1, belly = [0, 0]) => {
    const len = L * k;
    const line = profile(len, (u) => out + (droop - out) * clamp((u - 0.06) / 0.62) ** (out > 1 ? 1.5 : 0.9));
    const plan = fan(W, { c: 0.6, sweep: 2.05, claw: 0.26, pinch: 1.0 });
    const ph = [q() * 6, q() * 6, q() * 6];
    const f = (u, v) => {
      const [a, x, th] = plan(u, v);
      const [r, h] = line(a);
      const e = u ** 4 * ripple;
      const side = belly[v < 0 ? 0 : 1] * W * Math.abs(v) ** 3 * Math.sign(v) * (Math.sin(PI * u) + 0.16 * Math.sin(PI * u * 3.2));
      const wave = u * u * len * 0.035 * Math.sin(th * 2.1 + ph[0]) + e * len * (0.03 * Math.sin(th * 4.6 + ph[1]) + 0.01 * Math.sin(th * 10 + ph[2]));
      const rag = e * len * 0.014 * Math.sin(th * 5.2 + ph[2]);
      // まんなかの 脈が すこし へこみ、ふちは たれる
      return F(r + wave * 0.7 + rag * Math.cos(th), h + wave * 0.5 - x * roll * u - (x * x) / (W * 7), phi, x + side + rag * Math.sin(th));
    };
    const veins = [];
    for (let i = -7; i <= 7; i++) {
      const v = i / 8 + (q() - 0.5) * 0.04;
      veins.push([[0.24, v], [0.6, v], [0.92 - q() * 0.12, v]]);
      veins.push([[0.46 + q() * 0.08, v], [0.7, v + 0.03], [0.95 - q() * 0.08, v + 0.05]]);
    }
    sheet(ctx, f, {
      tone: (u, v, s, back) => {
        const c = ramp(IRIS, 0.12 + 0.82 * s + (back ? -0.06 : 0));
        return mix(c, [52, 20, 100], clamp(1.25 - u * 2) * clamp(1.6 - Math.abs(v) * 1.4) * 0.6); // すじの まわりは こい むらさき
      },
      edge: 'rgba(48,18,92,0.85)', veins, vein: 'rgba(40,12,84,0.32)', veinW: 0.32, nu: 14, nv: 22,
    });
    // きいろい すじ: つけねから 花びらの 3ぶんの 1 ほどの、やりの 先の 形（いちど ふくらんで 先が とがる）
    const at = (u, w) => f(u, Math.asin(clamp(Math.abs(w) / (W * u))) * Math.sign(w) / 2.05);
    const wide = (t) => W * stripe * (0.62 + 0.38 * Math.sin(PI * clamp(t * 1.7))) * (1 - t ** 1.7) ** 0.8;
    const side = (sg) => Array.from({ length: 10 }, (_, i) => { const t = i / 9; return at(0.13 + t * 0.44, sg * wide(t)); });
    const [a, b] = [at(0.13, 0), at(0.57, 0)];
    const patch = [...side(1), ...side(-1).reverse().slice(1)];
    shape(ctx, patch, lgrad(ctx, a[0], a[1], b[0], b[1], ['#eca80c', '#ffcf1c', '#ffe03c', '#ffe552']), 'rgba(150,84,20,0.8)', 0.32);
    lines(ctx, [-0.42, 0, 0.42].map((w) => [0.1, 0.34, 0.62, w ? 0.7 : 0.9].map((t) => at(0.13 + t * 0.44, w * wide(t)))), 'rgba(196,122,0,0.5)', 0.34);
  };
  // 内の 花びら（小さな さじの 形で 立つ。よこむきの うすい 紙に ならない ように、面を こちらへ むける）
  const standard = (phi, len, W, lean) => {
    const [c0, c1] = [F(0, 0, phi), F(Math.sin(lean) * len, Math.cos(lean) * len, phi)];
    const dir = Math.atan2(c1[1] - c0[1], c1[0] - c0[0]);
    const nx = -Math.sin(dir), ny = Math.cos(dir);
    const line = profile(len, (u) => lean + 0.1 - 0.3 * u + 0.5 * clamp((u - 0.7) / 0.3));
    const plan = fan(W, { c: 0.66, sweep: 2.1, claw: 0.3, pinch: 1.3, point: 0.12 });
    sheet(ctx, (u, v) => {
      const [a, x] = plan(u, v);
      const [r, h] = line(a);
      const p = F(r, h, phi);
      return [p[0] + nx * x, p[1] + ny * x, p[2] - (x * x) / (W * 1.6) + x * 0.25];
    }, { nu: 9, nv: 8, tone: (u, v, s) => ramp(IRIS, 0.34 + 0.6 * s), edge: 'rgba(48,18,92,0.85)', edgeW: 0.38, veins: [-0.6, -0.3, 0, 0.3, 0.6].map((v) => [[0.2, v], [0.9 - Math.abs(v) * 0.1, v]]), vein: 'rgba(40,12,84,0.34)' });
  };
  // めしべの うで: 花びらと 同じ むらさきを うすくした 小さな 花びらの 形。外へ のびて すじの はじまりに かぶさり、先は 2つに 分かれて 上へ そる
  // （白っぽい 四角い 帯に すると、歯や えりの ように 見えた）
  const arm = (phi, len, W) => {
    const line = profile(len, (u) => 0.6 + 0.95 * clamp(u / 0.5) - 0.5 * clamp((u - 0.8) / 0.2));
    const p = (t, x) => { const [r, h] = line(Math.min(1, t)); return F(r + Math.max(0, t - 1) * len, h + Math.max(0, t - 1) * len * 0.5 - x * x * 0.4, phi, x * W); };
    const half = [[0, 0.46], [0.28, 0.6], [0.55, 0.8], [0.78, 1], [0.95, 1.1], [1.1, 0.98], [1.17, 0.64], [1.12, 0.3], [0.97, 0.05]];
    const out = [...half.map(([t, x]) => p(t, x)), ...half.slice(0, -1).reverse().map(([t, x]) => p(t, -x))];
    shape(ctx, out.map(([x, y]) => [x + 0.5, y + 1.6]), 'rgba(28,8,64,0.32)');
    const [a, b] = [p(0.05, 0), p(1.2, 0)];
    shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], ['#7e54b8', '#a57ed4', '#cbaeea', '#dcc6f4']), 'rgba(66,28,118,0.95)', 0.36);
    // まんなかは もりあがる（こい すじ）。光の はんたいがわの 半分を くらく
    const right = p(0.7, 1)[0] > p(0.7, -1)[0] ? 1 : -1;
    shape(ctx, [...[0, 0.3, 0.6, 0.98].map((t) => p(t, 0)), ...half.slice(0, -1).reverse().map(([t, x]) => p(t, x * right))], 'rgba(70,28,130,0.2)');
    lines(ctx, [[0.05, 0.3, 0.6, 0.94].map((t) => p(t, 0)), ...[-0.42, 0.42].map((x) => [p(0.2, x), p(0.6, x * 1.2), p(1.05, x * 1.5)])], 'rgba(92,48,156,0.55)', 0.3);
  };
  // 奥 → 手前の じゅん。となりどうしの 大きさ・たれかた・かたむきを すこしずつ かえる
  standard(front + PI + 0.1, 26, 5.2, 0.24);
  fall(front + 1.74, 1.1, 20.6, 2.33, -0.5, 1.22, 0.2, 0.4, [0.35, 0.2]);
  fall(front - 1.62, 1.14, 20, 2.62, 0.5, 1.22, 0.2, 0.7, [0.2, 0.2]);
  arm(front + 1.74, 13.5, 4);
  arm(front - 1.62, 13.5, 4.2);
  fall(front + 0.04, 1.2, 19.5, 2.7, 0.04, 0.95, 0.19);
  standard(front + 0.72, 16.5, 3, 1.02);
  standard(front - 0.86, 20, 3.5, 0.72);
  arm(front + 0.04, 14, 4.5);
}

// けんの ような は: まっすぐで ひらたく、まんなかに もりあがった すじ（あかるい 線と その となりの かげ）
function swordLeaf(ctx, pts, w, far = false, rib = 0.1) {
  const S = stalk(ctx, pts, [w * 0.86, w, w, w * 0.94, w * 0.84, w * 0.68, w * 0.4, 0.3], far ? ['#5f9850', '#437a3e'] : ['#8cc062', '#5f9f4a', '#47823c'], '#2c5a24', 0.34, 30);
  const line = (k, i0, i1) => S.c.slice(i0, i1).map(([x, y], i) => [x + (S.up[i + i0][0] - x) * k, y + (S.up[i + i0][1] - y) * k]);
  shape(ctx, [...line(0, 0, 29), ...line(-0.96, 0, 29).reverse()], 'rgba(20,60,20,0.17)');
  if (!far) lines(ctx, [line(0.6, 1, 24), line(-0.6, 1, 24)], 'rgba(30,76,28,0.22)', 0.28);
  stroke(ctx, line(-0.16, 1, 28), 'rgba(18,56,20,0.62)', far ? 0.45 : w * rib * 0.9);
  stroke(ctx, line(0.06, 0, 28), far ? 'rgba(186,218,152,0.6)' : 'rgba(200,228,156,0.9)', far ? 0.45 : w * rib);
  return S;
}

const japaneseIris = {
  group: 'iris', level: 2, similar: ['violet', 'narcissus', 'easterLily', 'balloonFlower'],
  box: [-62, -65, 62, 65],
  draw(ctx) {
    const G = 60;
    soilShadow(ctx, -20, 24, G + 1, 3);
    const stem = ['#a6cc78', '#6c9c4c'];
    const C = [-15, -41];
    aboveGround(ctx, this.box, G, () => {
      // むこうの は（ねもとは ひらたい おうぎに かさなる）
      swordLeaf(ctx, [[3, G + 4], [14, 20], [22, -18]], 4.2, true);
      swordLeaf(ctx, [[-3, G + 4], [-15, 28], [-28, 0]], 4, true);
      swordLeaf(ctx, [[7, G + 4], [20, 18], [36, -26]], 4.3, true);
      // 花の くき 2本
      stalk(ctx, [[0, G + 4], [-5, 26], [-12, -8], [-15, -30]], [4, 3.6, 3.2, 3.2], stem, '#34602c', 0.45, 24);
      stalk(ctx, [[8, G + 4], [24, 28], [42, 4], [47, -8]], [3.2, 2.8, 2.4, 2.6], stem, '#34602c', 0.45, 24);
    });
    // つぼみ（まいた むらさきの 花びら）と、それを つつむ みどりの さや
    const bud = (pts) => place(pts, 47, -7, -1.2);
    shape(ctx, bud([[4, -2], [10, -3.4], [17, -3], [25, -0.4, 1], [17, 2.6], [10, 3.2], [4, 2]]), lgrad(ctx, 47, -21, 56, -17, ['#8a5cc8', '#5a2c9c', '#38166c']), '#2c1058', 0.45);
    lines(ctx, [bud([[9, -2.6], [15, -0.8], [22, 0]]), bud([[9, 1.8], [14, 2], [20, 1]])], 'rgba(28,8,64,0.6)', 0.5);
    shape(ctx, bud([[-3, -1.6], [2, -3.4], [8, -3.2], [15, -2.6, 1], [9, 0.4], [3, 2.6], [-3, 1.6]]), lgrad(ctx, 45, -11, 53, -8, ['#b4d684', '#7caa56']), '#34602c', 0.42);
    shape(ctx, bud([[-3.4, -0.6], [2, -1.2], [7, 1], [10.6, 3.6, 1], [4, 3.8], [-3, 1.9]]), '#8cb862', '#34602c', 0.42);
    // 花の 下の さや 2まい（先が くきから はなれる。まるく ふくらむと きゅうこんの ように 見えるので ほそく）
    shape(ctx, [[-9.6, 13], [-12.6, 4], [-15.4, -8], [-18.6, -24, 1], [-12, -14], [-8.6, 10]], lgrad(ctx, -16, -4, -9, -5, ['#b8da88', '#84b05c']), '#34602c', 0.42);
    shape(ctx, [[-8.6, 15], [-9.6, 3], [-11, -10], [-8.6, -24, 1], [-7.6, -8], [-7, 6], [-7, 14]], lgrad(ctx, -12, -2, -6, -3, ['#9cc46e', '#648e44']), '#34602c', 0.42);
    irisBloom(ctx, C[0], C[1], 40, 3);
    // 手前の は（すじが よく 見える ように はばを 広く）
    aboveGround(ctx, this.box, G, () => {
      swordLeaf(ctx, [[-6, G + 4], [-26, 30], [-52, -2]], 4.8, false, 0.14);
      swordLeaf(ctx, [[10, G + 4], [30, 36], [57, 12]], 4.4);
      swordLeaf(ctx, [[5, G + 4], [16, 10], [27, -46]], 5, false, 0.13);
      swordLeaf(ctx, [[-2, G + 4], [-8, 40], [-15, 21]], 4.6);
      swordLeaf(ctx, [[2, G + 4], [4, 30], [6, -2]], 5);
    });
  },
};

// ---------- フキノトウ（フキ） ----------
// はるの はじめ、葉より 先に じめんから じかに 出る つぼみ。みちを あるく 子どもが しゃがんで 見る 高さ（ななめ 上、40度）から 描く。
// まえは あつくて つるつるの つつみが 3〜7まいで、キャベツ・カリフラワー・アーティチョーク・チンゲンサイに 見えた。そこで:
// (1) つつみは うすい 1まいの 面を 立体で まげて、上から 見た ときの うら おもて・光・かさなりを 計算で 出す（形・はば・かたむき・ふちの なみは 1まいずつ ちがう）、
// (2) 脈は つけねから 先まで ほぼ まっすぐ ならび、よこの ものは とちゅうで ふちに きえる。脈の かたがわに ほそい かげ（ひだ）を つける
//     （ぜんぶ 先の 1点に あつめると おうぎや 切り紙に、ひだが ないと ろうの ような はに 見えた）、
// (3) まんなかの 花は みどりの とがった 片の おわんに クリーム色の つつの 花が つまった ボタンの あつまり（まるい 白い 玉に しない。あいだに みどりを のこす）、
// (4) 手前の つつみは まだ 立って 花の 下を だき、むこうは 花より 高く 立ち、よこの 2まいだけ たおれる（ぜんぶ 同じように ひらくと レタスや ハスの 花に 見えた）、
// (5) となりに、すこし 口が あいて 中の みどりの つぼみが のぞく わかい ものを ならべる（ぴったり とじると タケノコや アーティチョークに 見えた）

// つぼみの 場所と 見おろす 角度（となりの つぼみは むこうへ すこし かたむいて いるので、よこからに 近い）
const budAt = (x, y, view) => [x, y, Math.sin(view), Math.cos(view)];
// 立体の 点 [右, 手前, 上] → [画面の x, 画面の y, 目への 近さ]
const budEye = (O, x, y, z) => [O[0] + x, O[1] + y * O[2] - z * O[3], y * O[3] + z * O[2]];
const BUD_LIGHT = [-0.52, -0.56, 0.645]; // 左上の 手前から（画面の むきで）
// つつみの 色（くらい → あかるい）。IN = うちがわ（花の がわ。白っぽい）、OUT = そとがわ（きみどりが こい）
const SCALE_IN = [[122, 148, 62], [178, 200, 100], [212, 226, 132], [231, 239, 166], [245, 248, 208]];
const SCALE_OUT = [[92, 126, 42], [150, 184, 72], [194, 217, 102], [222, 236, 144], [241, 247, 192]];
const SCALE_U = [0, 0.1, 0.2, 0.31, 0.42, 0.53, 0.64, 0.74, 0.83, 0.9, 0.95, 0.985, 1];
const SCALE_V = [-1, -0.74, -0.38, 0, 0.38, 0.74, 1];

// 折れ線の 点の あいだに 1つずつ おぎなう（曲線の 線で ひくより はやく、大きく 出しても かくかく しない）
const soften = (p) => p.flatMap((b, i) => {
  const c = p[i + 1];
  if (!c || Math.abs(b[0] - c[0]) + Math.abs(b[1] - c[1]) < 1.6) return [b];
  const a = p[i - 1] ?? b, d = p[i + 2] ?? c;
  return [b, [(9 * (b[0] + c[0]) - a[0] - d[0]) / 16, (9 * (b[1] + c[1]) - a[1] - d[1]) / 16]];
});

// つつみ 1まい。O = つぼみの まんなか（画面）、phi = どちらへ ひらくか（0 = 右、PI/2 = 手前）、r0・z0 = つけねの 場所、
// L = 長さ、W = はんぶんの はば、el = [つけね, まんなか, 先] の かたむき（0 = ねて いる、PI/2 = まっすぐ 立つ、それより 大きいと まんなかへ たおれる）、
// cup = よこの まるみの 半径（小さいほど まく）、ball = つぼみに まきつく（まんなかからの はなれに あわせた まるみ）、m・b0・tip = いちばん ひろい 高さ・つけねの はば・先の とがりかた、
// roll・sway = ねじれ・よこへの ながれ、wave = ふちの なみ、red = 先と ふちの 赤むらさき、dry = 先の かれた 茶色、pale = つけねの 白っぽさ、dull = 外の ふるい つつみの くすみ、
// n = 脈の 数、deep = つけねの あかるさ、from = なん番めの ますから ぬるか（ほかの つつみに かくれる つけねは ぬらない）、
// hair = うぶ毛、near・wide = 大きく 見える つつみ（そうで ない ものは 点と 線を へらす。はやい）、cast = かげを おとす（白い 紙の 上に おちる ものは つけない。きりぬいて はったように 見えた）
// 面は あらい あみ（12×6ます）で 計算し、脈は その あいだを つないで 出す（1点ずつ 計算すると おそい）
function budScale(ctx, O, { phi, r0, z0 = 0, L, W, el, cup = [1, 1.6], wave = 1, red = 0.4, dry = 0.4, n = 12, seed = 1, m = 0.46, b0 = 0.6, tip = 0.75, sway = 0, roll = 0, ball = 0, deep = 0.42, from = 0, pale = 0, dull = 0, hair = 0, near = true, cast = true, wide = n > 11 }) {
  const q = seeded(seed * 7919 + 13);
  for (let i = 0; i < 3; i++) q();
  const U = SCALE_U, V = SCALE_V, NU = U.length, NV = V.length;
  const [cp, sp] = [Math.cos(phi), Math.sin(phi)];
  const bow = (u) => el[0] * (1 - u) * (1 - 2 * u) + el[1] * 4 * u * (1 - u) + el[2] * u * (2 * u - 1);
  const ph = Array.from({ length: 8 }, () => q() * 6.3);
  // 左右で はばも いちばん ひろい 高さも ちがう
  const sides = [0, 1].map(() => ({ m: m + (q() - 0.5) * 0.14, w: 0.92 + q() * 0.16, p: 1.1 + q() * 0.3, r: tip + (q() - 0.5) * 0.12 }));
  const half = (u, s) => { const k = sides[s]; return k.w * (u < k.m ? b0 + (1 - b0) * Math.sin((PI / 2) * (u / k.m)) : Math.max(0, Math.cos((PI / 2) * ((u - k.m) / (1 - k.m)) ** k.p)) ** k.r); };
  let r = r0, z = z0, pu = 0;
  const grid = U.map((u) => {
    const e0 = bow((u + pu) / 2);
    r += L * (u - pu) * Math.cos(e0); z += L * (u - pu) * Math.sin(e0); pu = u;
    const e = bow(u), ce = Math.cos(e), se = Math.sin(e);
    const R = ball ? Math.max(5, r * ball) : W * (cup[0] + (cup[1] - cup[0]) * u);
    const g = roll * u, cg = Math.cos(g), sg = Math.sin(g);
    // 左右ごとの はんぶんの はばと、ふちの でこぼこ・なみ
    const hs = [half(u, 0), half(u, 1)];
    const rag = [0, 1].map((s) => 1 + u * (0.05 * Math.sin(u * 7 + ph[s]) + 0.03 * Math.sin(u * 13 + ph[2 + s]) + (q() - 0.5) * 0.07));
    const ruffle = [0, 1].map((s) => 0.16 * u * Math.sin(u * 10 + ph[4 + s]));
    return V.map((v) => {
      const s = v < 0 ? 0 : 1, av = Math.abs(v);
      const h = av === 1 ? hs[s] * rag[s] : hs[s];
      const th = (v * h * W) / R;
      // 面からの 高さ: まるみ ＋ ふちの なみ ＋ くしゃっと した しわ
      const up0 = R * (1 - Math.cos(th)) + W * h * (wave * (av * av * av * ruffle[s] + 0.045 * Math.sin(u * 9 + v * 4 + ph[6]) + 0.035 * Math.sin(v * 6 - u * 6 + ph[7])));
      const lat0 = R * Math.sin(th);
      const up = up0 * cg + lat0 * sg, lat = lat0 * cg - up0 * sg + sway * u * u;
      const rr = r - se * up;
      return budEye(O, rr * cp - lat * sp, rr * sp + lat * cp, z + ce * up);
    });
  });
  // 1ますごとの 面の むき → うら おもてと あかるさ
  const cell = V.slice(1).map((_, j) => U.slice(1).map((_, i) => {
    const a = grid[i][j], b = grid[i + 1][j + 1], c = grid[i][j + 1], d = grid[i + 1][j];
    const p0 = b[0] - a[0], p1 = b[1] - a[1], p2 = b[2] - a[2], t0 = d[0] - c[0], t1 = d[1] - c[1], t2 = d[2] - c[2];
    const nx = p1 * t2 - p2 * t1, ny = p2 * t0 - p0 * t2, nz = p0 * t1 - p1 * t0;
    const eye = nz > 0 ? 1 : -1, face = -eye; // 1 = うちがわが 見える、-1 = そとがわ
    const lit = (eye * (nx * BUD_LIGHT[0] + ny * BUD_LIGHT[1] + nz * BUD_LIGHT[2])) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    const dim = face > 0 ? 0.52 : 0.5; // うすいので、光の あたらない がわも すけて 少し あかるい（うちがわは うしろから 光が とおる）
    return [face, lit > 0 ? dim + (0.92 - dim) * lit : dim - 0.16 * lit];
  }));
  // 同じ むきの ますを たてに つないだ 帯
  const runs = [];
  for (let j = 0; j < NV - 1; j++) for (let i = from; i < NU - 1;) {
    let k = i, dep = 0;
    while (k < NU - 1 && cell[j][k][0] === cell[j][i][0]) { dep += grid[k][j][2] + grid[k + 1][j + 1][2]; k++; }
    runs.push({ j, i0: i, i1: k, face: cell[j][i][0], dep });
    i = k;
  }
  // となりあう 同じ 長さの 帯は 1つに まとめる（点が へって はやい）
  const bands = (g) => g.reduce((l, x) => { const p = l.find((p) => p.j1 === x.j && p.i0 === x.i0 && p.i1 === x.i1); if (p) p.j1++; else l.push({ ...x, j1: x.j + 1 }); return l; }, []);
  const groups = [1, -1].map((f) => { const g = runs.filter((x) => x.face === f); const c = g.reduce((s, x) => s + x.i1 - x.i0, 0); return { face: f, g, c, dep: g.reduce((s, x) => s + x.dep, 0) / (c || 1) }; }).filter((g) => g.c > 1).sort((a, b) => a.dep - b.dep);
  const across = [grid[4][NV - 1][0] - grid[4][0][0], grid[4][NV - 1][1] - grid[4][0][1]];
  const away = across[0] * 0.68 + across[1] * 0.73 > 0 ? 1 : -1; // 脈の どちらがわが かげに なるか
  // ほそい 線を ほそながい 形に する（線で ひくより はやく、脈は はしへ いくほど 細く きえる）
  const al = Math.hypot(...across) || 1;
  const thread = (l, w, thin) => {
    const out = l.slice(), m = l.length;
    for (let k = m - 1; k >= 0; k--) { const t = (w * (thin ? Math.sin((PI * (k + 0.4)) / (m - 0.2)) ** 0.6 : 1)) / al; out.push([l[k][0] + across[0] * t, l[k][1] + across[1] * t]); }
    return out;
  };
  // 脈の 通り道: つけねから 先まで ほぼ まっすぐ ならび、よこの ものは とちゅうで ふちに きえる（ぜんぶ 先に あつめると おうぎの ように 見えた）
  const shrink = U.map((u) => { const h = (half(u, 0) + half(u, 1)) / 2; return h > 0.02 ? h ** -0.34 : 9; });
  const at = (i, v) => { let j = 0; while (j < NV - 2 && V[j + 1] < v) j++; const f = (v - V[j]) / (V[j + 1] - V[j]), a = grid[i][j], b = grid[i][j + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, j]; };
  for (const { face, g } of groups) {
    // うら おもての どちらか だけが 見えて いる ときは りんかく 1つ（なめらかな 線）、おれて いる ときは 帯の あつまり
    const whole = g.length === NV - 1 && g.every((x) => x.i1 - x.i0 === NU - 1 - from);
    const polys = whole ? [[...grid.slice(from).map((l) => l[0]), ...grid.slice(from).map((l) => l[NV - 1]).reverse().slice(1)]]
      : bands(g).map(({ j, j1, i0, i1 }) => { const a = [], b = []; for (let k = i0; k <= i1; k++) { a.push(grid[k][j]); b.push(grid[k][j1]); } return [...a, ...b.reverse()]; });
    // ふちは 点の あいだを 1つずつ おぎなって なめらかに する（曲線の 線を なんども ひくより はやい）。帯の かどは とがらせる
    const rims = polys.map((p) => {
      const l = p.length, out = [];
      const corner = (i) => !whole && (i % (l / 2) === 0 || (i + 1) % (l / 2) === 0);
      for (let i = 0; i < l; i++) {
        const o = p[(i + l - 1) % l], b = p[i], c = p[(i + 1) % l], d = p[(i + 2) % l];
        out.push(b);
        const x = corner(i) ? b : o, y = corner((i + 1) % l) ? c : d;
        if (Math.abs(b[0] - c[0]) + Math.abs(b[1] - c[1]) > (near ? 1.6 : 3) && !(corner(i) && corner((i + 1) % l))) out.push([(9 * (b[0] + c[0]) - x[0] - y[0]) / 16, (9 * (b[1] + c[1]) - x[1] - y[1]) / 16]);
      }
      return out;
    });
    const path = (dx = 0, dy = 0, more = false) => {
      if (!more) ctx.beginPath();
      for (const p of rims) {
        ctx.moveTo(p[0][0] + dx, p[0][1] + dy);
        for (let k = 1; k < p.length; k++) ctx.lineTo(p[k][0] + dx, p[k][1] + dy);
        ctx.closePath();
      }
    };
    // 下の つつみに おちる かげ
    if (cast) {
      path(0.6, 1.3);
      ctx.fillStyle = 'rgba(48,66,16,0.25)';
      ctx.fill();
    }
    // ふちの 線: 少し ずらした 形を さきに しく（線で ひくより はやい）
    path(-0.13, -0.17);
    if (!cast) path(0.13, 0.15, true);
    ctx.fillStyle = face > 0 ? '#8c9a54' : '#768744';
    ctx.fill();
    // たての 色: つけねは ほかの つつみの かげで くらく、先は 赤むらさき・かれた 茶色
    const i0 = Math.min(...g.map((x) => x.i0)), i1 = Math.max(...g.map((x) => x.i1));
    const a = grid[i0][3], b = grid[i1][3];
    const D = [b[0] - a[0], b[1] - a[1]], dd = D[0] ** 2 + D[1] ** 2 || 1;
    const grd = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    const tone = face > 0 ? SCALE_IN : SCALE_OUT;
    const flush = red * (face > 0 ? 0.7 : 1);
    let last = 0;
    for (let i = i0; i < i1; i++) {
      if (i > i0 && ![3, 6, 8, 10].includes(i)) continue;
      const u = (U[i] + U[i + 1]) / 2, c = grid[i][3], d = grid[i + 1][3];
      const lit = (cell[1][i][1] + cell[2][i][1] + cell[3][i][1] + cell[4][i][1]) / 4;
      let col = ramp(tone, lit * (deep + (1 - deep) * clamp(u / 0.6)) + 0.05);
      if (pale) col = mix(col, [240, 240, 208], pale * clamp(1 - u / 0.62));
      if (dull) col = mix(col, [148, 146, 92], dull * 0.45);
      col = mix(col, face > 0 ? [186, 118, 118] : [158, 94, 100], flush * 0.6 * clamp((u - 0.6) / 0.4) ** 1.5);
      if (u > 0.86) col = mix(col, [138, 100, 66], dry * clamp((u - 0.84) / 0.12));
      last = Math.max(last, clamp((((c[0] + d[0]) / 2 - a[0]) * D[0] + ((c[1] + d[1]) / 2 - a[1]) * D[1]) / dd));
      grd.addColorStop(last, rgb(col));
    }
    path();
    ctx.fillStyle = grd;
    ctx.fill();
    // よこの まるみ
    const k = Math.min(i1 - 1, Math.max(i0, 4)), s0 = grid[k][0], s1 = grid[k][NV - 1];
    const mid = (cell[2][k][1] + cell[3][k][1]) / 2;
    if (near && Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) > 3 && Math.abs(cell[0][k][1] - mid) + Math.abs(cell[NV - 2][k][1] - mid) > 0.3) {
      const g2 = ctx.createLinearGradient(s0[0], s0[1], s1[0], s1[1]);
      cell.forEach((c, j) => { if (j === 1 || j === 4) return; const d = (c[k][1] + c[Math.min(NU - 2, k + 2)][1]) / 2 - mid; g2.addColorStop((V[j] + V[j + 1] + 2) / 4, d < 0 ? `rgba(82,104,34,${Math.min(0.6, -d * 1.9)})` : `rgba(252,253,224,${Math.min(0.6, d * 1.9)})`); });
      ctx.fillStyle = g2;
      ctx.fill();
    }
    // ふちの 赤むらさき（先の ほうほど ひろい）と、光が すける うすい ふち
    const blush = [], edge = [];
    for (const x of g) if ((x.j === 0 || x.j === NV - 2) && x.i1 - x.i0 > 2) {
      const [o, t] = x.j ? [NV - 1, NV - 2] : [0, 1], lo = Math.max(4, x.i0), out = [], inn = [], rim = [];
      for (let k = Math.max(2, x.i0); k <= x.i1; k++) rim.push(mix(grid[k][o], grid[k][t], 0.1));
      if (rim.length > 2) edge.push(near ? soften(rim) : rim);
      if (x.i1 - lo < 2) continue;
      for (let k = lo; k <= x.i1; k++) { out.push(grid[k][o]); inn.push(mix(grid[k][o], grid[k][t], 0.95 * clamp((k - lo) / (NU - 1 - lo)) ** 0.8)); }
      blush.push([...soften(out), ...soften(inn).reverse()]);
    }
    if (flush > 0.4) flat(ctx, blush, `rgba(150,84,98,${(0.36 * flush).toFixed(2)})`);
    // 脈と ひだ: 脈の 線は あかるく、光と はんたいがわは くらい。はばは 1本ずつ ゆれ、はしへ いくほど 細い
    // lite = ふつうの 脈、fine = あいだの ごく ほそい 脈
    const fold = [], lite = [], fine = [], step = near ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const c = -0.9 + (1.8 * (i + 0.5)) / n + (q() - 0.5) * 0.1;
      const w = (1.15 / n) * (0.7 + q() * 0.6) * away, h = q() * 6, end = Math.min(i1, NU - 2 - Math.floor(q() * 3)), major = i % 2 === 0 || q() > 0.6;
      let l = [], sh = [];
      for (let k = Math.max(1, i0); ; k += step) {
        const v = k > end ? 9 : c * shrink[k];
        const stop = v > 0.95 || v < -0.95;
        if (!stop) {
          const p = at(k, v);
          if (cell[p[2]][Math.min(k, NU - 2)][0] === face) { l.push(p); sh.push(at(k, Math.max(-0.98, Math.min(0.98, v + w * shrink[k])))); continue; }
        }
        const m = l.length;
        if (m > 2) {
          const s = wide ? soften(l) : l, f = l.slice();
          for (let d = m - 1; d >= 0; d--) { const t = Math.sin((PI * (d + 0.35)) / (m - 0.3)) ** 0.7 * (0.75 + 0.25 * Math.sin(d * 1.3 + h)), a = l[d], b = sh[d]; f.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
          fold.push(f);
          if (major) lite.push(s);
          else if (wide) fine.push(s.slice(0, Math.ceil(s.length * 0.8)));
        }
        if (stop) break;
        l = []; sh = [];
      }
    }
    flat(ctx, fold, face > 0 ? 'rgba(104,128,44,0.24)' : 'rgba(84,112,32,0.26)');
    flat(ctx, [...lite.map((l) => thread(l, 0.3, true)), ...fine.map((l) => thread(l, 0.17, true)), ...edge.map((l) => thread(l, 0.26, false))], 'rgba(252,253,224,0.6)');
    if (hair) {
      // うぶ毛: ふちに ごく みじかく（大きく 見た ときだけ わかる こさ）
      const tuft = [];
      for (const e of edge) for (let k = 1; k < e.length; k++) {
        const [x0, y0] = e[k - 1], [x1, y1] = e[k], d = Math.hypot(x1 - x0, y1 - y0) || 1, s = e === edge[0] ? 1 : -1;
        for (let m = 0; m < 2; m++) { const f = (m + q()) / 2, X = x0 + (x1 - x0) * f, Y = y0 + (y1 - y0) * f, h = 0.2 + q() * 0.42, t = (q() - 0.3) * 0.4; tuft.push([[X, Y], [X + s * ((y1 - y0) / d) * h + ((x1 - x0) / d) * t, Y - s * ((x1 - x0) / d) * h + ((y1 - y0) / d) * t]]); }
      }
      lines(ctx, tuft, 'rgba(248,248,226,0.7)', 0.09, true);
    }
  }
}

// 花の ボタン 1つ（頭花）: みどりの とがった 片の おわんに、クリーム色の 小さな つつの 花が たばに なって つまる（ごく 小さい ひげそりブラシ）。
// p = 場所、A = 花の むき（[右, 下, 目の ほう]）、s = 大きさ、open = 0（とじた みどりの つぼみ）〜1、dark = ここから くらい がわの 色に する（あつまり ぜんたいも まるく 見せる）、few = 小さく 出す ときは 片を へらす（6まい）
function butterburHead(ctx, { p: [x, y], s, A, open, dark, few }, q) {
  const l = Math.hypot(A[0], A[2]) || 1;
  const E = [A[2] / l, 0, -A[0] / l];
  const F = [A[1] * E[2], A[2] * E[0] - A[0] * E[2], -A[1] * E[0]];
  // じくの まわりの 角度 a、じくからの はなれ rho、高さ h
  const dir = (a) => { const c = Math.cos(a) * s, d = Math.sin(a) * s; return [E[0] * c + F[0] * d, F[1] * d, E[2] * c + F[2] * d]; };
  const on = (d, rho, h) => [x + d[0] * rho + A[0] * h * s, y + d[1] * rho + A[1] * h * s, d[2] * rho + A[2] * h * s];
  const round = Array.from({ length: 12 }, (_, i) => dir((i / 12) * TAU));
  const ring = (rho, h) => round.map((d) => on(d, rho, h));
  flat(ctx, [ring(1.14, 0.3).map(([a, b]) => [a + s * 0.15, b + s * 0.27])], 'rgba(38,56,14,0.42)');
  if (!open) flat(ctx, [ring(0.92, 0.5)], '#86a64a');
  const nb = open ? 11 : few ? 6 : 8, a0 = q() * 6;
  const back = [], front = [];
  for (let i = 0; i < nb; i++) {
    const a = a0 + (i / nb) * TAU + (q() - 0.5) * 0.2, w = open ? 0.27 : 3.4 / nb;
    const r1 = 0.1 + open * 1.08 + q() * 0.14, h1 = 1.14 - open * 0.28 + q() * 0.18;
    const mid = [[0.72, 0], [1.0, 0.36], [open ? 1.05 : 0.86, open ? 0.64 : 0.78], [r1 * 0.72 + 0.26, h1 * 0.76 + 0.16]];
    const m = dir(a), side = (sg) => mid.map(([rho, h], k) => on(dir(a + sg * w * [0.9, 1.05, 0.86, 0.5][k]), rho, h));
    const lit = (-m[0] * 0.5 - m[1] * 0.6) / s, toEye = m[2] / s;
    (toEye > 0.2 || !open ? front : back).push({ f: [...side(-1), on(m, r1, h1), ...side(1).reverse()], mid: [...mid.slice(1).map(([rho, h]) => on(m, rho, h)), on(m, r1, h1 - 0.05)], lit, toEye });
  }
  const put = (list) => {
    const rim = A[2] < 0.12 ? null : 'rgba(74,98,38,0.75)';
    flat(ctx, list.map((b) => b.f), '#94b255', rim, 0.15);
    flat(ctx, list.filter((b) => b.lit > 0.05).map((b) => b.f), '#bdd57c', rim, 0.15);
    if (list === front && rim) lines(ctx, list.map((b) => b.mid), 'rgba(228,240,174,0.55)', 0.15, true);
  };
  put(back);
  if (open) {
    const full = open > 0.7;
    flat(ctx, [ring(0.95, 0.72)], full ? '#a8aa6a' : '#9db058');
    // つつの 花: 外がわから じゅんに ひらく。ひらいた ものは つつの 先が 5つに さけ、まんなかは まだ まるい つぼみ
    const side = A[2] < 0.42, nf = side ? 14 : full ? 26 : 18, reach = full ? 0.98 : 0.8;
    const tuft = [];
    for (let i = 0; i < nf; i++) {
      const a = i * 2.39996 + a0, k = Math.sqrt((i + 0.5) / nf), rho = reach * k * (0.95 + q() * 0.1);
      const d = dir(a), shade = (d[0] * 0.5 + d[1] * 0.62) / s + (q() - 0.5) * 0.5;
      tuft.push({ a: on(d, rho * 0.86, 0.74), b: on(d, rho * 1.04, 1.12 - rho * rho * 0.36 + q() * 0.1), star: full && k > 0.45 && q() > 0.15, sh: shade > dark, w: (0.9 + q() * 0.25) * (side ? 1.2 : 1), t: q() * 1.2 });
    }
    tuft.sort((u, v) => u.b[2] - v.b[2]);
    const L5 = Array.from({ length: 10 }, (_, i) => dir((i / 10) * TAU));
    const tube = ({ a, b }, w, o = 0) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = ((b[0] - a[0]) / d) * w, v = ((b[1] - a[1]) / d) * w, x = o * 0.5;
      return [[a[0] - v * 0.7 + x, a[1] + u * 0.7 + o], [b[0] - v + x, b[1] + u + o], [b[0] + u * 0.8 + x, b[1] + v * 0.8 + o], [b[0] + v + x, b[1] - u + o], [a[0] + v * 0.7 + x, a[1] - u * 0.7 + o]];
    };
    // さけた 先は 花の むきへ すこし おきる（たいらな ほしだと、よこを むいた ボタンで 白い 線に つぶれた）
    const star = ({ b, w, t }, k0, k1) => L5.map((d, i) => { const e = L5[(i + 1) % 10], k = (i % 2 ? k1 : k0) * w, up = i % 2 ? -0.04 * s : 0.1 * s; return [b[0] + (d[0] + (e[0] - d[0]) * t) * k + A[0] * up, b[1] + (d[1] + (e[1] - d[1]) * t) * k + A[1] * up]; });
    const knob = ({ b, w }, k, o = 0) => [1, 3, 5, 7, 9].flatMap((i) => (o ? [i] : [i, (i + 1) % 10])).map((i) => [b[0] + L5[i][0] * k * w + o * 0.5, b[1] + L5[i][1] * k * w + o]);
    // かげ → つつ → まんなかの まるい つぼみ → ひらいた 花（かげがわ・ひかりがわ）。1色ずつ まとめて ぬる（花 1つずつ ぬると おそい）
    const buds = tuft.filter((t) => !t.star), stars = tuft.filter((t) => t.star);
    flat(ctx, [...buds.map((t) => knob(t, 0.17, s * 0.05)), ...stars.map((t) => knob(t, 0.22, s * 0.05))], full ? 'rgba(118,122,58,0.75)' : 'rgba(104,122,48,0.7)');
    flat(ctx, tuft.map((t) => tube(t, s * 0.09)), full ? '#dcdab0' : '#c2cf8c');
    flat(ctx, buds.map((t) => knob(t, 0.125)), full ? '#e6e7bc' : '#dbe4ab');
    for (const sh of [true, false]) flat(ctx, stars.filter((t) => t.sh === sh).map((t) => star(t, 0.215, 0.12)), sh ? '#e9e4c4' : '#fcf9e8');
    if (!side) flat(ctx, tuft.filter((t) => t.star && !t.sh).map(({ b: [m, n] }) => [[m - s * 0.05, n], [m, n - s * 0.05], [m + s * 0.05, n], [m, n + s * 0.05]]), '#cfcb8e');
    // 花から 出る 糸の ような めしべ
    if (!side) lines(ctx, tuft.filter((t, i) => t.star && i % 4 === 0).map(({ a, b }) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (s * 0.13) / d; return [b, [b[0] + (b[0] - a[0]) * k + s * 0.03, b[1] + (b[1] - a[1]) * k - s * 0.05]]; }), 'rgba(255,253,240,0.95)', s * 0.03, true);
  }
  put(front);
}

// 花の あつまり: まるい ドームに ボタンが ぎっしり。まんなか（てっぺん）ほど 小さく、まだ みどりの つぼみ。
// hidden = 手前の つつみに かくれる ところ（描かない。はやい）
function butterburDome(ctx, O, R, H, z0, n, s, seed, hidden = () => false) {
  const q = seeded(seed);
  const P = (a, t, k = 1) => budEye(O, Math.cos(a) * Math.sin(t) * R * k, Math.sin(a) * Math.sin(t) * R * k, z0 + Math.cos(t) * H * k);
  const c = budEye(O, 0, 0, z0 + H * 0.25);
  flat(ctx, [ell(c[0] + 0.5, c[1] - 1, R * 1.15, R * 1.12, 20), ell(c[0], c[1], R * 0.9, R * 0.84, 20).reverse()], rgrad(ctx, c[0] + 0.5, c[1] - 1, R * 1.14, ['rgba(60,82,18,0.45)', 'rgba(60,82,18,0.2)', 'rgba(60,82,18,0)'], c[0] + 0.5, c[1] - 1, R * 0.86)); // まわりの つつみに おちる かげ
  flat(ctx, [ell(c[0], c[1], R * 0.98, R * 0.92, 24)], '#5e7a32');
  const heads = [], stem = [];
  for (let i = 0; i < n; i++) {
    const t = Math.acos(1 - ((i + 0.3) / n) ** 1.12 * 1.05), a = i * 2.39996 + (q() - 0.5) * 0.3;
    const p = P(a, t);
    const N = budEye([0, 0, O[2], O[3]], (Math.cos(a) * Math.sin(t)) / R, (Math.sin(a) * Math.sin(t)) / R, Math.cos(t) / H);
    const l = Math.hypot(...N);
    if (N[2] / l < -0.04 || hidden(p[0] - O[0], p[1] - O[1])) continue;
    stem.push([P(a, t * 0.8, 0.5), P(a, t, 0.86)]);
    heads.push({ p: P(a, t, i < 5 ? 0.95 : 0.86 + q() * 0.05), dep: p[2], A: N.map((v) => v / l), s: s * (i < 6 ? 0.72 + i * 0.045 : 0.94 + q() * 0.16), open: i < 3 ? 0 : i < 6 ? 0.45 : 1, dark: 0.3 - 0.45 * ((p[0] - c[0]) * 0.5 + (p[1] - c[1]) * 0.6) / R });
  }
  lines(ctx, stem, '#8fac56', 1.8, true); // すきまに 見える みじかい え
  heads.sort((a, b) => a.dep - b.dep);
  for (const h of heads) butterburHead(ctx, h, q);
}

// じめん。list = [x, y, よこの 半径, たての 半径, かたまりの 数, かたまりの 大きさ]。
// near = false: 2つの つぼみが いっしょに 生えて いる 土（べつべつの まるい 土に すると、うえきばちや さらに 見えた）。
// near = true: つぼみの あとに 描いて ねもとを うめる 土（つぼみの 下の はしが 見えると、つんで きて おいた ものに 見える）
function butterburGround(ctx, list, near, seed) {
  const q = seeded(seed);
  if (!near) {
    const blob = (k, w) => list.map(([x, y, rx, ry]) => Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU, r = k + (q() - 0.5) * w; return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; }));
    multi(ctx, blob(1.08, 0.06), 'rgba(96,76,54,0.13)');
    multi(ctx, blob(0.98, 0.12), '#c6ab88');
    multi(ctx, blob(0.86, 0.14), '#ab8a64');
  } else for (const [x, y, rx, ry] of list) {
    // もりあがった 土が ねもとを うめる
    const e = Array.from({ length: 23 }, (_, i) => { const a = 0.3 + (i / 22) * (PI - 0.6), k = Math.sin((i / 22) * PI) ** 0.6; return [a, 1.12 - (0.18 + q() * 0.13) * k, 1.12 + 0.22 * k]; });
    const at = (a, k) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
    const top = e.map(([a, k]) => at(a, k));
    shape(ctx, [...top, ...e.map(([a, , k]) => at(a, k)).reverse()], '#ab8a64');
    shape(ctx, [...top, ...e.map(([a, k]) => at(a, k + 0.02 + 0.09 * q() * Math.sin(a))).reverse()], '#c9ad88');
  }
  if (!near) {
    // 冬の あいだに かれた 草の は（ほそく とがる）
    const blade = [[-50, 24.6, -42, 29.4, -30, 30.4, 0.8], [-44, 33, -36, 29.8, -25, 32, 0.6], [12, 30.4, 20, 27, 31, 30.4, 0.8], [24, 25.4, 17, 28.2, 5, 28.2, 0.6]].map(([a, b, c, d, e, f, w]) => {
      const mid = Array.from({ length: 8 }, (_, i) => { const t = i / 7, k = 1 - t; return [a * k * k + 2 * c * k * t + e * t * t, b * k * k + 2 * d * k * t + f * t * t]; });
      return [...mid.map(([x, y], i) => [x, y - w * Math.sin(PI * (i + 1) / 9) * 0.5]), ...mid.map(([x, y], i) => [x, y + w * Math.sin(PI * (i + 1) / 9) * 0.5]).reverse()];
    });
    flat(ctx, blade.map((p) => p.map(([x, y]) => [x + 0.2, y + 0.55])), 'rgba(84,54,28,0.45)');
    flat(ctx, blade, '#dcc795');
  }
  const clod = [[], [], []], under = [];
  for (const [x, y, rx, ry, n, big] of list) for (let i = 0; i < n; i++) {
    const a = near ? 0.15 + 2.84 * q() : TAU * q(), d = near ? 0.94 + q() * 0.18 : 0.55 + 0.5 * Math.sqrt(q());
    const c = [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d];
    const r = 0.4 + q() ** 2 * big, k = 5 + Math.floor(q() * 3), b = q() * 6;
    const g = Array.from({ length: k }, (_, j) => { const h = r * (0.75 + q() * 0.45); return [c[0] + Math.cos(b + (j / k) * TAU) * h * 1.2, c[1] + Math.sin(b + (j / k) * TAU) * h * 0.85]; });
    clod[Math.floor(q() * 3)].push(g);
    under.push(g.map(([m, l]) => [m + 0.25, l + 0.5]));
  }
  multi(ctx, under, 'rgba(84,54,28,0.42)');
  ['#a07b52', '#b8946d', '#ccb08a'].forEach((c, i) => multi(ctx, clod[i], c));
}

const butterburBud = {
  group: 'fieldAster', level: 2, similar: ['bambooShoot', 'horsetail', 'cabbage'],
  box: [-56, -31, 61, 36],
  draw(ctx) {
    const D = PI / 180;
    // つつみ: [ひらく むき（度）, つけね, 高さ, 長さ, はば, かたむき 3つ（度）, そのほか]。k = ぜんたいの 大きさ
    const put = (o, k, list) => list.forEach(([a, r0, z0, L, W, e0, e1, e2, x], i) => budScale(ctx, o, { phi: a * D, r0: r0 * k, z0: z0 * k, L: L * k, W: W * k, el: [e0 * D, e1 * D, e2 * D], seed: Math.round(a) + 400 + i, ...x }));
    // ---- 主役: ひらきかけ。よこに たおれた つつみ → むこうに 立つ つつみ → 花 → 手前の つつみ
    const O = budAt(-15, 19, 0.7), P = budAt(43, 23, 0.56);
    butterburGround(ctx, [[-14, 25, 38, 9, 30, 1.4], [42, 25.5, 18, 7.2, 16, 1.3], [15, 26.5, 30, 5.6, 8, 1]], false, 3);
    const K = 1.12;
    const low = { cast: false, near: false, n: 10, b0: 0.85, deep: 0.3, from: 1 };
    put(O, K, [
      [174, 14, 1, 27, 11, 44, 40, 10, { ...low, red: 1, dull: 0.5, wave: 2, roll: 0.25, tip: 0.7 }],
      [4, 14, 1, 25, 11, 46, 36, 16, { ...low, red: 1, dull: 0.4, wave: 2, tip: 0.7 }],
    ]);
    const back = { near: false, n: 9, from: 3, wave: 2, tip: 0.56, m: 0.44, cup: [1.1, 2] };
    put(O, K, [
      [-94, 14, 2, 39, 12, 68, 84, 78, { ...back, red: 0.5, sway: -4 }],
      [-134, 14, 2, 41, 11, 64, 78, 66, { ...back, red: 0.7, roll: 0.15, sway: 3, tip: 0.66 }],
      [-46, 14, 2, 38, 13, 64, 80, 40, { ...back, red: 0.8, roll: -0.12, sway: -2, wave: 2.6 }],
      [-166, 14, 2, 33, 11, 54, 70, 50, { ...back, cast: false, red: 0.8, roll: 0.2 }],
      [-14, 14, 2, 32, 10, 56, 70, 44, { ...back, cast: false, red: 0.8, roll: -0.2, tip: 0.66 }],
    ]);
    put(O, K, [
      [-114, 15, 4, 36, 11, 78, 92, 92, { ...back, red: 0.5, pale: 0.3 }],
      [-68, 15, 4, 37, 10, 78, 92, 90, { ...back, red: 0.6, pale: 0.3, tip: 0.66 }],
    ]);
    butterburDome(ctx, O, 18 * K, 18 * K, 20 * K, 23, 5.55 * K, 5, (x, y) => y > 0);
    const f = { ball: 1.05, wave: 1.3, deep: 0.6, pale: 0.6, tip: 0.66 };
    put(O, K, [
      [104, 14, 0, 27, 11, 48, 88, 88, { ...f, red: 0.6 }],
      [64, 14, 0, 29, 11, 46, 86, 80, { ...f, red: 0.9 }],
      [146, 14, 0, 31, 11, 48, 84, 76, { ...f, n: 10, red: 1 }],
      [24, 15, 0, 30, 11, 46, 82, 72, { ...f, n: 10, red: 1, dull: 0.2 }],
      [112, 15, 0, 23, 12, 42, 82, 66, { ...f, red: 1, dull: 0.2, sway: 4, hair: 1 }],
      [72, 15, 0, 20, 12, 42, 82, 74, { ...f, red: 0.8, dull: 0.4, sway: -2, tip: 0.8, hair: 1 }],
      [160, 15, 0, 20, 11, 42, 74, 56, { ...f, n: 9, red: 1, dull: 0.4, hair: 1 }],
    ]);
    // ---- となり: 口が あきはじめた わかい つぼみ
    const wrap = { n: 9, ball: 1.05, wave: 1, b0: 0.8, m: 0.4, tip: 0.85, deep: 0.5, pale: 0.6 };
    const top = { ...wrap, near: false, b0: 0.95, m: 0.2, n: 7 };
    put(P, 1, [
      [-104, 11, 10, 22, 12, 80, 98, 118, { ...top, red: 0.8, tip: 0.7 }],
      [-24, 11, 9, 23, 12, 80, 100, 122, { ...top, red: 0.6, tip: 0.8 }],
      [-164, 11, 9, 22, 11, 78, 98, 116, { ...top, red: 0.7, tip: 0.7 }],
    ]);
    flat(ctx, [ell(P[0], P[1] - 14.5, 9.4, 5, 18)], '#4f6c28');
    const r = seeded(12);
    for (const [x, y, z, s] of [[0.5, -5, 21.5, 4.4], [-6, -2, 20, 4.4], [6.4, -1.5, 19.5, 4.4], [-1.2, 3, 21, 5]]) butterburHead(ctx, { p: budEye(P, x, y, z), s, A: [x * 0.05, -0.62 + y * 0.04, 0.78], open: 0, few: true }, r);
    put(P, 1, [
      [150, 9, 0, 31, 12, 60, 90, 116, { ...wrap, red: 0.9, sway: -2 }],
      [66, 9, 0, 33, 13, 60, 92, 126, { ...wrap, red: 0.8, sway: 3, roll: 0.15 }],
      [24, 10, 0, 28, 13, 58, 86, 112, { ...wrap, cast: false, red: 1, sway: 3 }],
      [116, 10, 0, 25, 13, 56, 86, 118, { ...wrap, red: 1, sway: -3 }],
    ]);
    butterburGround(ctx, [[-15, 19, 21, 11, 14, 1.4], [43, 21.6, 13, 5.4, 12, 1.3]], true, 21);
  },
};

// なつの は（2まいめの 絵）: ねもとから 1まいずつ べつに 出る ながい え。はは まるい じんぞう形で、えの つく ところが ふかく きれこむ。
// ハスの はと まちがえられたので、ちがいを 3つ 大きく 出す: (1) えは まんなかでは なく つけねの よりに つき、そこへ むかって V字の きれこみが 白く あく
// （まえは えが きれこみに かさなって、きれこみが 見えなかった。はを すこし まわして えの よこに あける）、(2) まんなかの 1本が いちばん 太い 脈
// （ぜんぶ 同じ 太さの 脈を 車の わの ように 出すと スイレンに 見えた）、(3) ふちは ふぞろいな ぎざぎざ、めんは しわで でこぼこ。
// えは たての みぞが ある ふとい くき。うすい みどりで、ねもとが 赤みを おびる
function butterburStalk(ctx, root, x, y, w = 4.4) {
  const pts = [root, [root[0] * 0.8 + x * 0.2, root[1] * 0.66 + y * 0.34], [root[0] * 0.35 + x * 0.65, root[1] * 0.3 + y * 0.7], [x, y]];
  const S = stalk(ctx, pts, [w, w * 0.88, w * 0.76, w * 0.66], ['#d6e6aa', '#a2c678', '#6c9648'], '#466e30', 0.45, 26);
  const line = (k, i0, i1) => S.c.slice(i0, i1).map(([a, b], i) => [a + (S.up[i + i0][0] - a) * k, b + (S.up[i + i0][1] - b) * k]);
  shape(ctx, S.outline, lgrad(ctx, root[0], root[1], S.c[9][0], S.c[9][1], ['rgba(168,72,84,0.5)', 'rgba(168,80,84,0.16)', 'rgba(168,80,84,0)']));
  lines(ctx, [-0.62, -0.2, 0.22, 0.62].map((k) => line(k, 1, 25)), 'rgba(74,112,48,0.55)', 0.38);
  lines(ctx, [-0.42, 0.02].map((k) => line(k, 1, 25)), 'rgba(238,246,208,0.55)', 0.34);
}
// 脈の むき（まんなかの 脈 = 0 から はかった 角度）と 太さ
const BUTTERBUR_VEINS = [[0, 1.5], [0.6, 1.0], [-0.64, 1.05], [1.2, 0.85], [-1.24, 0.8], [1.86, 0.62], [-1.9, 0.66], [2.46, 0.45], [-2.44, 0.45]];
// notch = きれこみの むき（flowerFrame の まわりの 角度。PI/2 = 手前）、cup = ふちの たれかた
function butterburLeaf(ctx, x, y, R, axis, seed, { notch = PI / 2, cup = 1 } = {}) {
  const q = seeded(seed);
  const F = flowerFrame(x, y, axis, [0, 0, 1]);
  const ph = [q() * 6, q() * 6];
  // きれこみの はんぶんの 角度: おくは ひろく（U字）、ふちの 近くで せまく なる（左右の 耳が まるく ふくらんで むかいあう。まっすぐな 辺で 切ると 切った ケーキに 見えた）
  const D0 = 0.17;
  const gap = (u) => D0 + 0.62 * Math.max(0, 1 - u) ** 1.6;
  // えの つけねから ふちまで: 先の ほうへ ながく、つけねの 耳は みじかく まるい
  const RHO = [[D0, 0.5], [0.24, 0.63], [0.36, 0.74], [0.54, 0.81], [0.8, 0.84], [1.1, 0.85], [1.6, 0.88], [2.2, 0.98], [2.75, 1.08], [PI, 1.13]];
  const rhoAt = (d) => { let i = 1; while (i < RHO.length - 1 && RHO[i][0] < d) i++; const [[a, m], [b, n]] = [RHO[i - 1], RHO[i]]; return m + (n - m) * clamp((d - a) / (b - a)); };
  // 脈の はしで ふちが すこし つきでる（まんまるに しない）
  const corner = (g) => Math.max(...BUTTERBUR_VEINS.map(([a, w]) => Math.max(0, 1 - Math.abs(g - a) / 0.26) * (0.03 + w * 0.02)));
  const f = (u, v, tooth = 1) => {
    const g = (1 - Math.abs(v)) * -1 * Math.sign(v || 1); // v = 0 が まんなかの 脈、±1 が きれこみの ふち
    const a = (Math.sign(v || 1) + g) * (PI - D0); // まんなかの 脈からの 角度
    const d = PI - Math.abs(a);
    const rho = R * rhoAt(d) * (1 + corner(a));
    const phi = notch + PI + (a * (PI - gap(u))) / (PI - D0);
    const fold = 0.05 * u * Math.cos(a * 10.2); // 脈と 脈の あいだが ふくらむ しわ
    const h = R * (cup * (0.14 * u - 0.27 * u * u) + fold + 0.06 * u * u * Math.sin(phi * 2 + ph[0]) + 0.024 * u * u * Math.sin(phi * 7 + ph[1]));
    return F(rho * u * tooth, h, phi);
  };
  const rim = [];
  const n = 54;
  for (let i = 0; i < n; i++) {
    // のこぎりの 歯 1つ = みじかい 立ちあがり ＋ ながい 坂（大きい 歯と 小さい 歯を まぜる）
    const v0 = -1 + (2 * (i + 0.1 + q() * 0.3)) / n;
    const big = i % 3 === 1 ? 0.055 : 0.028;
    for (const [dv, t] of [[0, 1 - big * (0.6 + q() * 0.6)], [0.34, 1 - big * 0.2], [0.62, 1.012 + big * 0.4]]) { const p = f(1, Math.min(1, v0 + (dv * 2) / n), t); rim.push([p[0], p[1], 1]); }
  }
  const C = f(0, 0);
  const cut = (sg) => [0.25, 0.5, 0.72, 0.88].map((u) => { const p = f(u, sg); return [p[0], p[1]]; });
  const out = [[C[0], C[1]], ...cut(-1), ...rim, ...cut(1).reverse()];
  flat(ctx, [out], '#5f9a44');
  within(ctx, out, () => {
    const V = BUTTERBUR_VEINS.map(([a, w]) => [a / (PI - D0), w]);
    // よこの 脈は かならず 太い 脈の 上の 点から はじめ、ぜんぶ ふちへ むかう。1ど だけ ふたまたに なり、ほそい つなぎは 両はしが かならず 脈に つく
    // （むきの ばらばらな 線を ちらすと、ひっかききずや ひびに 見えた）
    const fork = [];
    const net = [];
    const S = [...V].sort((m, n) => m[0] - n[0]);
    const on = (l, t) => { const i = Math.min(l.length - 2, Math.floor(t * (l.length - 1))), k = t * (l.length - 1) - i; return [l[i][0] + (l[i + 1][0] - l[i][0]) * k, l[i][1] + (l[i + 1][1] - l[i][1]) * k]; };
    for (let j = 0; j <= S.length; j++) {
      const [va, vb] = [j ? S[j - 1][0] : -1, j < S.length ? S[j][0] : 1];
      const dv = vb - va;
      const branch = (v0, sg, u0) => [[u0, v0], [u0 + 0.05, v0 + sg * dv * 0.17], [Math.min(0.96, u0 + 0.12), v0 + sg * dv * 0.32], [Math.min(0.98, u0 + 0.22), v0 + sg * dv * 0.43]];
      const count = 3;
      const rows = Array.from({ length: count }, (_, i) => {
        const u0 = 0.2 + (i / count) * 0.66 + q() * 0.05;
        return [j ? branch(va, 1, u0) : null, j < S.length ? branch(vb, -1, u0 + 0.05 + q() * 0.04) : null];
      });
      rows.forEach(([a, b]) => {
        for (const [l, sg] of [[a, 1], [b, -1]]) {
          if (!l) continue;
          fork.push(l);
          const m = on(l, 0.42);
          if (m[0] < 0.8) net.push([m, [m[0] + 0.07, m[1] + sg * dv * 0.01], [m[0] + 0.15, m[1] - sg * dv * 0.03]]);
        }
        if (a && b) net.push([on(a, 0.86), on(b, 0.8)]);
      });
    }
    sheet(ctx, f, {
      nu: 6, nv: 30,
      tone: (u, v, k, back) => ramp([[34, 84, 36], [56, 118, 46], [82, 148, 58], [114, 176, 78], [156, 204, 114]], 0.08 + 0.9 * k + (back ? 0.18 : 0)),
      veins: fork, vein: 'rgba(214,238,176,0.62)', veinW: 0.42,
    });
    lines(ctx, net.map((v) => v.map(([a, b]) => f(a, b))), 'rgba(214,238,176,0.4)', 0.22, true);
    // 太い 脈: 先へ ほそく なる
    for (const [v, w] of V) {
      const p = bent([[0, v], [0.45, v], [0.93, v]], 5).map(([a, b]) => f(a, b));
      const wd = w * (R / 29);
      shape(ctx, snake(p.map(([a, b]) => [a + 0.3, b + 0.4]), [wd * 1.5, wd, wd * 0.12], 14).outline, 'rgba(24,66,26,0.35)');
      shape(ctx, snake(p, [wd * 1.4, wd * 0.95, wd * 0.08], 14).outline, '#dcecb4');
    }
  });
  lines(ctx, [[...out, out[0]]], '#2f5e26', 0.5, true);
}


// ---------- ホオズキ ----------
// ふくろ（がくが ふくらんだ もの）: 上が まるく（えの ところが すこし くぼむ）、下は 1つの とがりに すぼむ。たての すじは ぜんぶで 10本。
// かみの ように うすく つやが ない。光が すける ので、まんなかは あかるく、かみが かさなる ふちと すじの そばは こい。
// ふくろの 面: t = 上(0)→下の 先(1)、a = まわりの 角度（0 = 正面、±PI/2 = りんかく）→ ふくろの 中の 点。
// よこはばの 表 LANTERN: かたは まるく、4わりの 高さで いちばん ふくらみ、8わりまで まるいまま、さいごは うちがわへ そって ほそい 先に なる
// （上を たいらに、わきを まっすぐに すると カットした ほうせきや ききゅうに、上の まんなかを ふかく くぼませると ハートに 見えた）。thin = はば の ばい、hook = 先の まがり
const LANTERN = [[0, 0.06], [0.015, 0.26], [0.045, 0.5], [0.09, 0.71], [0.15, 0.86], [0.22, 0.95], [0.3, 0.99], [0.38, 1], [0.46, 0.985], [0.54, 0.94], [0.62, 0.86], [0.7, 0.73], [0.77, 0.575], [0.835, 0.4], [0.89, 0.25], [0.94, 0.13], [1, 0.03]];
function lanternShape(x, y, w, h, tilt, seed, { hook = 0, dent = 0.055 } = {}) {
  const q = seeded(seed);
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const fat = [0.95 + q() * 0.1, 0.95 + q() * 0.1]; // 左右の ふくらみを すこし かえる
  const hw = (t) => {
    let i = 1;
    while (i < LANTERN.length - 1 && LANTERN[i][0] < t) i++;
    const [[t0, w0], [t1, w1]] = [LANTERN[i - 1], LANTERN[i]];
    return w0 + ((w1 - w0) * (t - t0)) / (t1 - t0);
  };
  return (t, a) => {
    const s = Math.sin(a);
    const lift = dent * Math.sin(PI * clamp(t / 0.34) ** 0.62) * (0.35 + 0.65 * Math.abs(s)); // かたが えの つけねより もりあがる
    const px = (w / 2) * hw(clamp(t)) * (1 + 0.014 * Math.sin(t * 11 + seed * 2 + s * 2)) * s * fat[s < 0 ? 0 : 1] + w * hook * t ** 4;
    const py = h * (t - lift) + h * 0.05 * Math.cos(a) * Math.sin(PI * t); // すこし 下から 見上げるので、手前の すじは 下へ ふくらむ
    return [x + px * ct - py * st, y + px * st + py * ct];
  };
}
// 色: [ふくろ（まんなか → ふち）, ふち, かげ, ひかり, つけねの がわに のこる みどりの 3だん]
const RIPE = [['#ffc05a', '#ff9632', '#f8701a', '#de4c0c'], '#a83608', 'rgba(188,44,0,', 'rgba(255,232,160,', ['rgba(232,196,84,0.6)', 'rgba(240,176,70,0.2)', 'rgba(240,176,70,0)']];
const HALF = [['#ffd074', '#ffac40', '#f98a22', '#e0620f'], '#9a5a12', 'rgba(170,70,0,', 'rgba(255,240,176,', ['rgba(150,190,78,0.95)', 'rgba(176,200,84,0.72)', 'rgba(220,196,80,0)']];
const UNRIPE = [['#eef0a2', '#cddc78', '#a0c04e', '#74983a'], '#56782a', 'rgba(70,104,24,', 'rgba(250,252,200,', ['rgba(150,190,80,0.6)', 'rgba(150,190,80,0.2)', 'rgba(150,190,80,0)']];
// 紙の ように 見せる: すじ（りょうがわから つまんだ かど）で 面が かくっと おれる。すじの 左は 光が あたって あかるく、右は かげ。
// すじと すじの あいだを まんなかだけ ふくらんで あかるく すると、カボチャや カキの ような おもい みに 見えた。
// 中は からっぽ なので、光が すけて、上の ほうに まるい みの かげが うっすら うつる
function lantern(ctx, x, y, w, h, tilt, phase, seed, [fill, edge, dark, light, cap] = RIPE, o = {}) {
  const q = seeded(seed * 31);
  const at = lanternShape(x, y, w, h, tilt, seed, o);
  const ts = [0, 0.02, 0.05, 0.1, 0.17, 0.26, 0.36, 0.46, 0.56, 0.66, 0.75, 0.83, 0.9, 0.955, 1];
  const rim = [...ts.map((t) => at(t, -PI / 2)), ...ts.slice(0, -1).reverse().map((t) => at(t, PI / 2))];
  rim[14].push(1);
  const c = at(0.62, -0.2);
  // 先は 5まいの がくの 先が とじた ところ（ほそい とがりが すこし ばらける）
  const tip = at(1, 0);
  const down = Math.atan2(tip[1] - at(0.9, 0)[1], tip[0] - at(0.9, 0)[0]);
  flat(ctx, [-0.5, 0.05, 0.6].map((k) => { const b = along(tip, down, -h * 0.05); return [along(b, down + PI / 2, w * 0.034), along(tip, down + k, h * (0.022 + q() * 0.02)), along(b, down - PI / 2, w * 0.034)]; }), fill[2], edge, 0.3);
  shape(ctx, rim, rgrad(ctx, c[0], c[1], h * 0.66, fill), edge, 0.5);
  // 見える すじ（まわりの 角度。1本ずつ すこし ずらす）
  const ribs = [];
  for (let k = -3; k <= 3; k++) { const a = phase + k * (PI / 5) + (q() - 0.5) * 0.1; if (Math.abs(a) < 1.42) ribs.push(a); }
  within(ctx, rim, () => {
    const [m0, m1] = [at(0, 0), at(0.58, 0)];
    ctx.fillStyle = lgrad(ctx, m0[0], m0[1], m1[0], m1[1], cap);
    ctx.fillRect(x - w, y - h * 0.2, w * 2, h * 1.4);
    const b = at(0.3, 0.1);
    disc(ctx, b[0], b[1], w * 0.27, rgrad(ctx, b[0], b[1], w * 0.27, [`${dark}0.26)`, `${dark}0.24)`, `${dark}0.16)`, `${dark}0)`])); // 中の みの かげ
    const all = [-PI / 2, ...ribs, PI / 2];
    const net = [[], [], []];
    for (let i = 0; i < all.length - 1; i++) {
      const [a, b2] = [all[i], all[i + 1]];
      const poly = [...ts.map((t) => at(t, a)), ...ts.slice(1, -1).reverse().map((t) => at(t, b2))];
      const [l, r] = [at(0.4, a), at(0.4, b2)];
      const right = clamp((a + b2) / 2 / 1.6 + 0.4); // 光の はんたいがわ ほど くらい
      shape(ctx, poly, lgrad(ctx, l[0], l[1], r[0], r[1] + 0.01, [`${dark}${0.3 + right * 0.2})`, `${dark}${0.08 + right * 0.18})`, `${light}${0.2 - right * 0.18})`, `${light}${0.62 - right * 0.42})`]));
      calyxVeins(at, a, b2, seed * 7 + i, { rows: 6, split: 2, min: 2.6 }).forEach((v, k) => net[k].push(...v));
    }
    lines(ctx, [...net[1], ...net[2]], `${dark}0.3)`, 0.2, true);
    lines(ctx, net[0], `${dark}0.5)`, 0.3, true);
    for (const a of ribs) {
      const l = ts.map((t) => at(t, a));
      stroke(ctx, l.map(([px, py]) => [px - 0.42, py]), `${light}0.7)`, 0.42);
      stroke(ctx, l, `${dark}0.75)`, 0.42);
    }
  });
  return at;
}

// は: はばの ひろい たまごがたで、先が とがる。ふちは ふかい ぎざぎざに せず、すこし なみうつ だけ（ふかく すると ヒイラギや シソに 見えた）
// LEAF = [ぎざぎざの 数, つけねの なめらかな ところ, ふかさ, はば, いちばん ひろい 所, そり] を 1まいごとに かえる（おなじ りんかくの 大きさちがいだと、はんこに 見えた）
const HOZUKI_LEAF = [[5, 0.16, 0.12, 0.59, 0.36, 0.3], [3, 0.3, 0.1, 0.55, 0.42, 0.2], [4, 0.2, 0.08, 0.6, 0.38, 0.08], [6, 0.26, 0.11, 0.68, 0.3, 0.14], [3, 0.36, 0.13, 0.6, 0.36, 0.26], [4, 0.24, 0.09, 0.6, 0.36, 0.16]];
function hozukiLeaf(ctx, x, y, ang, len, flip, seed, kind = 5, o = {}) {
  const [teeth, smooth, depth, wide, pos, bend] = HOZUKI_LEAF[kind];
  return toothedLeaf(ctx, x, y, ang, len, len * wide, {
    flip, teeth, smooth, depth, pos, bend, seed, blunt: 1.15, soft: true,
    fill: ['#9acb70', '#6eab54', '#4a8442'], edge: '#2c5a2c', vein: 'rgba(224,242,190,0.8)', veins: kind % 2 ? 6 : 5, veinW: 0.62, sheen: 0.14, ...o,
  });
}
// くき・はの え・ふくろの え（2まいの 絵で 同じ もの）
const HOZUKI_STEM = [['#b2d08a', '#74a050'], '#3a6630'];
function hozukiPetiole(ctx, a, b, w = 2.1) {
  stalk(ctx, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.9], b], [w, w * 0.8, w * 0.75], ...HOZUKI_STEM, 0.4, 8);
}
// ふくろの えは はの つけねから 出て、すぐ 下へ まがる
function hozukiHang(ctx, [nx, ny], [x, y], color = HOZUKI_STEM) {
  return stalk(ctx, [[nx, ny + 0.6], [nx + (x - nx) * 0.45, ny - 0.4 + (y - ny) * 0.02], [nx + (x - nx) * 0.88, ny + (y - ny) * 0.3], [x, y + 0.8]], [1.6, 1.4, 1.5, 2.2], ...color, 0.38, 14);
}

// 花: 5まいの 花びらでは なく、1まいに つながった ひらたい 花。はばの ひろい かどが 5つ ある（クリーム色。まんなかは みどりがかる）。
// はの つけねから みじかい えで さがり、60ど ほど うつむく（まっ正面に むけて 茎の てっぺんに つけると、紙の ワッペンに 見えた）。
// (x, y) = 花の まんなか、lean = 花の むきの よこへの かたむき。うらの みどりの がくは、むこう（上）に のぞく
function hozukiFlower(ctx, x, y, r, lean = 0.28) {
  const T = (pts) => tiltPts(pts, x, y, 0.56, -lean);
  const back = (d) => [x - Math.sin(lean) * d, y - Math.cos(lean) * d]; // 花の じくを うしろへ d
  const [k0, k1] = [back(r * 0.86), back(r * 0.2)];
  // うらがわの つつと、5つに とがる みどりの がく
  shape(ctx, [along(k0, -lean, -r * 0.2), along(k1, -lean, -r * 0.62), along(k1, -lean, r * 0.62), along(k0, -lean, r * 0.2)], '#e2e6b8', '#9aa06c', 0.3);
  const cup = [[-0.24, -0.1], [-0.4, 0.2], [-0.42, 0.52, 1], [-0.2, 0.3], [-0.02, 0.56, 1], [0.18, 0.3], [0.4, 0.5, 1], [0.38, 0.18], [0.22, -0.12], [0, -0.2]];
  shape(ctx, place(cup, k0[0], k0[1], -lean, r), lgrad(ctx, k0[0] - r * 0.4, 0, k0[0] + r * 0.4, 0, ['#b4d684', '#7fae56', '#5a8c40']), '#3a6630', 0.3);
  const star = [];
  for (let i = 0; i < 5; i++) {
    const a = 0.42 + (i / 5) * TAU + [0.05, -0.06, 0.03, 0.07, -0.05][i];
    for (const [d, l, c] of [[-0.63, 0.8], [-0.3, 0.92], [0, 1.08 + (i % 3) * 0.05, 1], [0.3, 0.9]]) star.push([x + Math.cos(a + d) * l * r, y + Math.sin(a + d) * l * r, ...(c ? [1] : [])]);
  }
  const ring = (d, o = 0) => Array.from({ length: 5 }, (_, i) => { const a = 0.42 + ((i + o) / 5) * TAU; return [x + Math.cos(a) * d * r, y + Math.sin(a) * d * r]; });
  shape(ctx, T(star), rgrad(ctx, x, y, r * 1.1, ['#cfdc94', '#eef0c8', '#fbf9e4', '#f0edcc']), '#9aa06c', 0.36);
  lines(ctx, ring(0.92).map((p) => T([[x + (p[0] - x) * 0.3, y + (p[1] - y) * 0.3], p])), 'rgba(150,160,96,0.6)', 0.28);
  shape(ctx, T(ell(x, y, r * 0.32, r * 0.32, 12)), '#b4c874', '#8ca050', 0.2);
  // おしべは 花の むき（下）へ つきでる
  const out = ([px, py]) => [px + Math.sin(lean) * r * 0.24, py + Math.cos(lean) * r * 0.24];
  const heads = T(ring(0.3, 0.5)).map(out).sort((m, n) => m[1] - n[1]);
  lines(ctx, heads.map((p) => [[x, y], p]), '#8ca050', 0.4);
  for (const p of heads) shape(ctx, ell(p[0], p[1], r * 0.09, r * 0.14, 10, -lean), '#e4bd3a', '#a07c14', 0.16);
}

const chineseLantern = {
  group: 'gardenNightshade', level: 2, similar: ['tomato', 'persimmon', 'balloonVine'],
  box: [-68, -87, 70, 62],
  draw(ctx) {
    const G = 58;
    soilShadow(ctx, -24, 24, G + 1, 2.8);
    // ふくろだけが 大きいと ほんものの ちょうちん・カボチャ・ふうせんに 見えるので、はを ふくろの 1.4ばいの 長さに（ほんものと 同じ）して、
    // ふくろは かならず はの つけねの 下に つるす（「はの ある くさに なる ふくろ」が さきに 目に 入る）。
    // かげの ときに ふくろが はっぱに まぎれない よう、はは 外の 上へ、ふくろは くきの 近くへ わけ、ふくろの 先の まわりを あける。
    // ふし 1つ = [ふしの x, y, はの えの 先 x, y, はの むき, はの 長さ, ふくろの x, y, はば, 高さ, かたむき, すじの ずれ, 色, 形]
    const nodes = [
      [0.8, 14, 19, 5.5, -0.2, 48, 20.5, 22, 30.5, 34.5, -0.05, 0.1, RIPE, { hook: 0.05 }],
      [-0.7, -12, -17, -22, PI + 0.34, 47, -21, -5, 30.5, 34.5, 0.07, -0.24, RIPE, {}],
      [0.7, -47, 14, -53.5, -0.2, 42, 19, -40.5, 27.5, 31.5, -0.06, 0.26, HALF, { hook: -0.09 }],
      [-0.4, -58, -9, -65, PI + 0.42, 32, -12.5, -53, 14, 18, 0.08, 0.05, UNRIPE, {}],
    ];
    // はの え・ふくろの えは くきより 先に 描く（つけねを くきに かくす）
    for (const [nx, ny, lx, ly, , , x, y] of nodes) {
      hozukiPetiole(ctx, [nx, ny], [lx, ly]);
      hozukiHang(ctx, [nx, ny], [x, y]);
    }
    hozukiPetiole(ctx, [0.3, 45], [-12, 43.5]);
    hozukiPetiole(ctx, [0.2, -70], [4, -74.5], 1.4);
    aboveGround(ctx, this.box, G, () => stalk(ctx, [[0, G + 5], [0.4, 40], ...nodes.map(([x, y]) => [x, y]), [0.4, -74]], [4.8, 4.4, 3.8, 2.8, 2.1, 1.3], ...HOZUKI_STEM, 0.5, 48));
    // てっぺんの わかい は と、はの つけねから さがる 花
    hozukiLeaf(ctx, 0.2, -73.5, -2.1, 13, 1, 72, 1);
    hozukiLeaf(ctx, 4, -74.5, -0.42, 21, 1, 73, 3);
    stalk(ctx, [[0.6, -69.6], [7, -73.4], [13.4, -73.2], [15.8, -69.6]], [1.2, 1, 1, 1.3], ...HOZUKI_STEM, 0.35, 12);
    hozukiFlower(ctx, 17.4, -64, 6.6);
    // は: 1まいは ななめに むいて はばが せまく 見え（2ばん目の turn）、1まいは 先が たれる（0ばん目）
    hozukiLeaf(ctx, -12, 43.5, PI + 0.1, 40, -1, 71, 4, { turn: 0.25, fill: ['#82b860', '#5e9c4a', '#437c3e'] });
    nodes.forEach(([, , lx, ly, a, len], i) => hozukiLeaf(ctx, lx, ly, a, len, Math.cos(a) > 0 ? 1 : -1, 60 + i, i, i === 2 ? { turn: 0.62, fill: ['#86bd62', '#62a04c', '#437c3e'] } : {}));
    // ふくろ（下から じゅんに 赤く なる。むき・はば・先の まがりを 1つずつ かえる）
    nodes.forEach(([, , , , , , x, y, w, h, tilt, phase, tone, o], i) => lantern(ctx, x, y, w, h, tilt, phase, 3 + i * 2, tone, o));
  },
};

// ふくろの 脈。ふくろは がく（はの なかま）なので、はと 同じ 脈が ある: たての すじ（a と b）の 両がわから ななめ下へ よこの 脈が 出て、
// すじと すじの まんなかの ほそい 脈で であう（はの 主脈と 側脈の 形）。その あいだを、T字に つきあたる 線で なんども わけて、こまかい あみに する。
// まえは 六角形の ますを ならべたので、ステンドグラス・カメの こうら・キリンの もようや、鳥かごの ような 人の 作った ものに 見えた。
// rows = よこの 脈の 数、split = こまかく わける 回数、min = これより 小さい ますは わけない。返す: [よこの 脈, こまかい 脈, …]（だんごとに ほそく する）
function calyxVeins(at, a, b, seed, { rows, split, min }) {
  const q = seeded(seed);
  const P = (s, t) => at(clamp(t), a + (b - a) * s);
  const out = Array.from({ length: split + 1 }, () => []);
  const ph = q() * 6;
  const mid = (t) => 0.5 + 0.09 * Math.sin(t * 8 + ph) + 0.03 * Math.sin(t * 23); // まんなかの ほそい 脈
  out[0].push(Array.from({ length: 17 }, (_, i) => { const t = 0.03 + i * 0.058; return P(mid(t), t); }));
  for (const [side, off] of [[0, 0], [1, 0.45]]) {
    // よこの 脈 r: すじの 上の 高さ t0 から、まんなかの 脈の 上の 高さ t1 へ、しだいに 下へ まがる
    const V = Array.from({ length: rows + 1 }, (_, r) => {
      const t0 = 0.02 + 0.92 * clamp((r + off * (r < rows ? 1 : 0) + (q() - 0.5) * 0.3) / rows);
      return [t0, Math.min(0.98, t0 + (0.05 + q() * 0.03) * (r < rows ? 1 : 0.4))];
    });
    V.forEach(([t0, t1], r) => {
      // となりあう 2本の あいだの 点: u = すじ(0)→まんなか(1)、v = 上の 脈(0)→下の 脈(1)
      const next = V[r + 1] ?? [t0, t1];
      const pt = (u, v) => {
        const h0 = t0 + (next[0] - t0) * v, h1 = t1 + (next[1] - t1) * v;
        const t = h0 + (h1 - h0) * u ** 1.7;
        return P(side + (mid(t) - side) * u, t);
      };
      if (r || side) out[0].push([0, 0.35, 0.7, 1].map((u) => pt(u, 0)));
      if (r === rows) return;
      const size = (m, n) => Math.hypot(m[0] - n[0], m[1] - n[1]);
      const W = size(pt(0, 0.5), pt(1, 0.5)), H = size(pt(0.5, 0), pt(0.5, 1));
      const cut = (u0, u1, v0, v1, level) => {
        const w = (u1 - u0) * W, h = (v1 - v0) * H;
        if (level > split || Math.max(w, h) < min) return;
        const k = 0.34 + q() * 0.32, e = (q() - 0.5) * 0.07;
        if (w > h) {
          const c = u0 + (u1 - u0) * k, d = (u1 - u0) * e;
          out[level].push([pt(c - d, v0), pt(c + d, v1)]);
          cut(u0, c, v0, v1, level + 1);
          cut(c, u1, v0, v1, level + 1);
        } else {
          const c = v0 + (v1 - v0) * k, d = (v1 - v0) * e;
          out[level].push([pt(u0, c - d), pt((u0 + u1) / 2, c), pt(u1, c + d)]);
          cut(u0, u1, v0, c, level + 1);
          cut(u0, u1, c, v1, level + 1);
        }
      };
      cut(0, 1, 0, 1, 1);
    });
  }
  return out;
}

// ---------- ラベンダー ----------
// ねもとは ほそい しろっぽい みどりの はが しげり、はの ない ほそい くきが たばに なって 立つ。くき 1本に ほは 1つ。
// ほは、むらさきの 小さな つつ（がく）が 5〜7だんの わに なって つき、だんと だんの あいだに すきまが ある。1つ 下に はなれた だんも ある。
// ところどころに うすい むらさきの 小さな 花が ひらく（ぜんぶ 同じ 形の たまを つむと ムギや ふでに 見える）
// ほ 1本: b = ほの つけね、dir = のびる むき、L = 長さ、R = はんぶんの はば、tiers = だんの 数、lone = 1つ 下に はなれた だんの きょり（0 = なし）。
// だんの あいだ（先ほど つまる。ところどころ 大きく あく）・大きさ・つつの 数と むきを 1本ずつ かえる
// （どの ほにも 同じ 数の だんと 同じ はなれた だんを つけると、はんこを おした ように 見えた）
const LAV = [['#8a72d0', '#6a50b8', '#4c3694'], ['#a08edc', '#8470c8', '#6c58b0']]; // [手前の ほ, むこうの ほ] の つつの 色（光の がわ → かげ）
function lavenderSpike(ctx, b, dir, L, R, tiers, lone, seed, far) {
  const q = seeded(seed);
  const at = (d, s) => [b[0] + Math.cos(dir) * d - Math.sin(dir) * s, b[1] + Math.sin(dir) * d + Math.cos(dir) * s];
  const gaps = Array.from({ length: tiers - 1 }, (_, k) => (1.25 - (k / tiers) * 0.6) * (0.78 + q() * 0.3 + (q() > 0.76 ? 0.42 : 0)));
  const sum = gaps.reduce((m, g) => m + g, 0) + 0.55;
  const pos = [0];
  for (const g of gaps) pos.push(pos[pos.length - 1] + g / sum);
  const rings = [...(lone ? [[-lone, 1.05]] : []), ...pos.map((t, k) => [t, (gaps[k] ?? 0.6) / sum])];
  // つつ（がく）の 形: かたの まるい ほそい たる。角ばった くさびに すると、カットした ほうせきに 見えた
  const barrel = (l, w) => [[0, -w * 0.45], [l * 0.18, -w * 0.84], [l * 0.45, -w], [l * 0.74, -w * 0.95], [l * 0.92, -w * 0.66], [l, -w * 0.2], [l, w * 0.2], [l * 0.92, w * 0.66], [l * 0.74, w * 0.95], [l * 0.45, w], [l * 0.18, w * 0.84], [0, w * 0.45]];
  const flowers = [];
  rings.forEach(([t, gap], n) => {
    const k = lone ? n - 1 : n;
    const last = k === tiers - 1;
    const size = R * (k < 0 ? 0.56 + q() * 0.2 : last ? 0.55 : 0.74 + 0.32 * Math.sin(PI * clamp(0.22 + t * 0.72))) * (0.86 + q() * 0.26);
    const len = k < 0 ? 4.4 + q() : Math.min(L * 0.24, Math.max(L * 0.12, L * gap * 0.98)) * (0.9 + q() * 0.2);
    const m = last ? 3 : (k < 0 ? 4 : 5) + Math.floor(q() * 2.4);
    const lean = (q() - 0.5) * 0.16; // だんごとに すこし かたむく
    // はしの つつ → 手前の つつ の じゅんに かさねる。となりどうしは べつの 組に 分ける（同じ 組だと 線が すけて 見える）。tones = 色 3つ、lit・dim・ribs = まるみ（光の がわ・かげの がわ）と たての すじ
    const layers = [0, 1, 2, 3].map(() => ({ tones: [[], [], []], lit: [], dim: [], ribs: [] }));
    for (let i = 0; i < m; i++) {
      const u = -1 + (2 * (i + 0.5)) / m + (q() - 0.5) * 0.24;
      const side = Math.abs(u) > 0.5 ? 0 : 1;
      const p = at(t * L + (q() - 0.5) * 1.1 - (1 - Math.abs(u)) * 0.7 + lean * u * size, u * size * 0.34);
      const a = dir + u * (0.74 + q() * 0.36) + lean;
      const l = len * (0.76 + q() * 0.46);
      const w = size * 0.25 * (0.86 + q() * 0.3);
      const P = (pts) => place(pts, p[0], p[1], a);
      const Y = layers[side * 2 + (i % 2)];
      Y.tones[Math.min(2, Math.max(0, Math.floor((u + 1) * 1.25 + q() * 0.6)))].push(P(barrel(l, w)));
      if (!far) {
        const up = Math.sin(a) * 0.46 - Math.cos(a) * 0.62 > 0 ? w : -w; // 光の あたる がわ
        Y.lit.push(P([[l * 0.1, up * 0.6], [l * 0.45, up * 0.86], [l * 0.86, up * 0.6], [l * 0.86, up * 0.2], [l * 0.1, up * 0.1]]));
        Y.dim.push(P([[l * 0.06, -up * 0.56], [l * 0.45, -up * 0.96], [l * 0.88, -up * 0.72], [l * 0.9, -up * 0.34], [l * 0.1, -up * 0.2]]));
        for (const k of side ? [-0.55, -0.02, 0.5] : [-0.3, 0.32]) Y.ribs.push(P([[l * 0.08, k * w * 0.8], [l * 0.45, k * w * 1.06], [l * 0.92, k * w * 0.8]]));
      }
      if (k >= 0 && !last && q() < (side ? 0.13 : 0.38)) flowers.push([along(p, a, l * 0.92), a, size * 0.42 * (0.85 + q() * 0.3), q() - 0.5]);
    }
    for (const Y of layers) {
      if (!Y.tones.some((t) => t.length)) continue;
      Y.tones.forEach((polys, i) => flat(ctx, polys, LAV[far ? 1 : 0][i]));
      flat(ctx, Y.lit, 'rgba(190,170,242,0.34)');
      flat(ctx, Y.dim, 'rgba(38,20,96,0.24)');
      lines(ctx, Y.ribs, 'rgba(44,24,104,0.42)', 0.15, true);
      flat(ctx, Y.tones.flat(), null, 'rgba(44,26,98,0.5)', far ? 0.16 : 0.2); // ふちは まとめて 1かいで（はやい）
    }
  });
  lavenderFlowers(ctx, flowers, dir, far);
}

// ひらいた 花: がくの 口から みじかい つつが のび、先が 上 2まい・下 3まいの くちびるに われる。
// すけた 花びらを 5まい かさねると、小さな キャベツや バラに 見えたので、花 1つを 1つの 形で ぬる（ふちは 外がわ だけ。はやい）
// 花の まんなかから 見た 形: [むき, きょり]（上の 2まいは 大きく、下の 3まいは 小さい。あいだは へこむ）
const LAV_LIP = [[0.3, 0.6], [0.62, 1.1], [1.06, 1.08], [1.46, 0.6], [1.84, 1.06], [2.34, 1.02], [2.78, 0.5], [3.24, 0.86], [3.66, 0.82], [4.06, 0.5], [4.46, 1.0], [4.96, 0.98], [5.34, 0.5], [5.68, 0.84], [6.08, 0.82]];
function lavenderFlowers(ctx, list, dir, far) {
  const lips = [], tubes = [], throat = [], crease = [];
  for (const [[x, y], a, r, k] of list) {
    const P = (pts) => place(pts, x, y, a, 1, Math.sin(dir - a) < 0 ? -1 : 1); // ほの 先の がわが 上の くちびる
    const c = r * 0.7; // つつの 先（花の まんなか）
    const at = (g, d) => [c + Math.cos(g + k * 0.3) * d * r * 0.76, Math.sin(g + k * 0.3) * d * r];
    tubes.push(P([[-r * 0.1, -r * 0.2], [c, -r * 0.3], [c, r * 0.3], [-r * 0.1, r * 0.2]]));
    lips.push(P(LAV_LIP.map(([g, d], i) => at(g, d * (1 + 0.1 * Math.sin(i * 1.7 + k * 40))))));
    for (const g of [0.86, 2.14, 4.74]) crease.push(P([at(g, 0.2), at(g, 0.72)]));
    throat.push([...P([[c, 0]])[0], r * 0.16]);
  }
  const edge = far ? '#a08cd0' : '#8266c2';
  flat(ctx, tubes, far ? '#c4b8ea' : '#b29ce6', edge, 0.18);
  multi(ctx, lips, far ? '#d6ccf4' : '#cab8f5', edge, 0.18);
  lines(ctx, crease, 'rgba(122,92,188,0.45)', 0.14, true);
  dotsOf(ctx, throat, far ? '#8f7ac4' : '#6a4cae');
}

const lavender = {
  group: 'sage', level: 2, similar: ['hyacinth', 'salvia', 'wisteria'],
  box: [-70, -61, 68, 60],
  draw(ctx) {
    const G = 54;
    const q = seeded(77);
    soilShadow(ctx, -34, 34, G + 1, 3.4);
    // くき: [ほの つけねの x, y, ねもとの x, 手前か, ほの 長さ, はんぶんの はば, だんの 数, はなれた だんの きょり（ほの 長さに たいして。0 = なし）]
    const stems = [
      [-45, -10, -8, 0, 20, 3.9, 5, 0], [-19, -37, -5, 0, 19, 3.6, 5, 0.4], [5, -35, 0, 0, 21, 3.9, 6, 0], [29, -39, 5, 0, 19, 3.7, 5, 0], [48, -5, 9, 0, 18, 3.8, 5, 0.32], [-32, 12, -7, 0, 11, 3.2, 3, 0],
      [-51, 4, -10, 1, 23, 4.8, 5, 0], [-29, -13, -6, 1, 30, 5.2, 7, 0.24], [-8, -25, -2, 1, 34, 5.4, 7, 0], [17, -19, 3, 1, 27, 5.1, 6, 0.36], [36, -10, 7, 1, 29, 5, 7, 0], [51, 11, 11, 1, 20, 4.7, 5, 0.3], [17, 8, 4, 1, 12, 4, 4, 0],
    ];
    const draw = (front) => {
      for (const [i, [x, y, x0, f, L, R, tiers, lone]] of stems.entries()) {
        if (f !== front) continue;
        const pts = [[x0, G - 4], [x0 + (x - x0) * 0.36 + (q() - 0.5) * 2, G - 4 + (y - G + 4) * 0.46], [x, y]];
        const S = resample(pts, 20);
        const dir = Math.atan2(S[19][1] - S[16][1], S[19][0] - S[16][0]) + (q() - 0.5) * 0.12;
        const tip = along(S[19], dir, L * 0.9);
        stalk(ctx, [...pts, tip], front ? [1.9, 1.6, 1.4, 1] : [1.5, 1.3, 1.1, 0.8], front ? ['#b4c696', '#7e9668'] : '#93a87e', front ? '#566a46' : '#70845e', 0.32, 24);
        lavenderSpike(ctx, S[19], dir, L, R, tiers, lone, 90 + i, !front);
      }
    };
    draw(0);
    draw(1);
    lavenderLeaves(ctx, G, q);
  },
};
// ねもとの は: とても ほそながく（長さが はばの 12ばい くらい）、先は とがる。1つの えだに 2まいずつ むかいあって つく。
// （みじかく はばの ある は だと、オリーブや セージの はに 見え、ふとく 先の まるい はを たばねると ハリネズミに 見えた）。
// 高い えだ 6本は まっすぐ 上へ 立ち、くきと は の 対が 1だんずつ 見える。ひくい えだは 手前で ねもとを かくす。つけねは じめんの 線で 切る
function lavenderLeaves(ctx, G, q) {
  // かさなりの じゅんに 描く。1つの えだの は を まとめて ぬる。w = はの はば
  const shoot = ({ x, a, l, n, len0, open, tone, tall }) => {
    const root = [x, G + 2];
    const c = resample([root, along(root, a - 0.1, l * 0.5), along(root, a, l)], 13);
    const [light, dark] = [['#93a88c', '#738a6e'], ['#aec2a4', '#88a082'], ['#c6d5ba', '#9cb292']][tone];
    if (tall) { lines(ctx, [c], '#5a6c4c', 1.15); lines(ctx, [c], '#93a478', 0.8); } else lines(ctx, [c], '#7c8a64', 0.9);
    const blades = [[], []];
    const mids = [];
    for (let k = 0; k < n; k++) {
      const p = c[tall ? 3 + Math.round((k * 9) / (n - 0.4)) : 1 + Math.round((k * 9) / n)];
      for (const sg of [-1, 1]) {
        const d = a + sg * (open - (k / n) * open * 0.55 + (q() - 0.5) * 0.2);
        const len = len0 * (1 - (k / n) * (tall ? 0.5 : 0.2)) * (0.82 + q() * 0.32);
        const w = 0.56 + q() * 0.16;
        const b = sg * (0.4 + q() * 1.5);
        blades[sg < 0 ? 0 : 1].push(place([[0, -w * 0.5], [len * 0.28, -w - b * 0.25], [len * 0.62, -w * 0.92 - b * 0.7], [len * 0.88, -w * 0.5 - b * 1.05], [len, -b * 1.25], [len * 0.88, w * 0.5 - b * 1.05], [len * 0.62, w * 0.92 - b * 0.7], [len * 0.28, w - b * 0.25], [0, w * 0.5]], p[0], p[1], d));
        mids.push(place([[0.6, 0], [len * 0.35, -b * 0.3], [len * 0.68, -b * 0.75], [len * 0.9, -b * 1.05]], p[0], p[1], d));
      }
    }
    flat(ctx, blades[0], light, '#5c6e54', 0.17);
    flat(ctx, blades[1], dark, '#5c6e54', 0.17);
    lines(ctx, mids, 'rgba(238,246,226,0.55)', 0.24, true);
  };
  const low = Array.from({ length: 15 }, (_, i) => {
    const front = i > 8;
    const u = front ? ((i - 9) / 5) * 2 - 1 : (i / 8) * 2 - 1;
    return { x: u * (front ? 15 : 17) + (q() - 0.5) * 3, a: -PI / 2 + u * (front ? 0.85 : 0.95) + (q() - 0.5) * 0.24, l: front ? 8 + q() * 4 : 18 - Math.abs(u) * 5 + q() * 4, n: front ? 3 : 4, len0: 15.5, open: 0.62, tone: Math.floor(q() * 3) };
  });
  aboveGround(ctx, [-70, -61, 68], G, () => {
    low.slice(0, 9).forEach(shoot);
    // [ねもとの x, かたむき, 高さ]（高さも あいだも そろえない）
    [[-19, -0.34, 32], [13, 0.2, 38], [-3, 0.02, 34], [22, 0.44, 30], [-10, -0.14, 40], [5, 0.1, 27]].forEach(([x, k, l], i) => shoot({ x, a: -PI / 2 + k, l, n: 6, len0: 12.5, open: 0.66, tone: [1, 2, 0, 1, 2, 1][i], tall: true }));
    low.slice(9).forEach(shoot);
  });
}


// ---------- アザミ（ノアザミ） ----------
// 花: ひらたい 花びらは なく、赤むらさきの ほそい つつの 花が 100本 いじょう あつまる。1本ずつ 長さ・そり・こさを かえ、
// 半分の たまの 面に 先を ちらす（同じ 長さを おうぎに ならべると ひげそりブラシや バドミントンの はねに 見える）。
// その 下は まるい みどりの たま（総苞）。先の とがった ほそい うろこが ぴったり かさなり、すこし ねばって 光る
// 花の あたま 1つ。(x, y) = くきの 先、R = みどりの たまの はんぶんの はば、ang = かたむき、open = 花の ひらきかた（0 = つぼみ）
function thistleHead(ctx, x, y, R, ang, open, seed) {
  const q = seeded(seed);
  const P = (pts) => place(pts, x, y, ang, R);
  // ---- つつの 花
  const neck = -1.5;
  const L = 1.75;
  const list = [];
  const n = open ? 104 : 24;
  for (let i = 0; i < n; i++) {
    const th = Math.acos(1 - ((i + 0.5) / n) * (open ? 0.86 : 0.1)) * (0.92 + q() * 0.16);
    const ph = i * 2.39996 + q() * 0.6;
    const d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; // よこ・上・手前
    const l = L * (0.78 + q() * 0.32) * (open || 0.5);
    list.push({ d, l, z: d[2], t: q() });
  }
  list.sort((a, b) => a.z - b.z);
  const layers = 4;
  for (let g = 0; g < layers; g++) {
    const part = list.slice(Math.floor((g / layers) * n), Math.floor(((g + 1) / layers) * n));
    const tones = [[], [], []];
    const lobes = [];
    const styles = [];
    const tips = [];
    for (const { d, l, z, t } of part) {
      const b = [d[0] * 0.58, neck + 0.12 + z * 0.14];
      const e = [d[0] * l * 1.02 + d[0] * 0.3, neck - d[1] * l + z * 0.34 * l]; // すこし 上から 見る
      const m = [b[0] + (e[0] - b[0]) * 0.36, b[1] + (e[1] - b[1]) * 0.6]; // はじめは 立ち、先で 外へ そる
      const a = Math.atan2(e[1] - m[1], e[0] - m[0]) + (t - 0.5) * 0.3;
      const nx = -Math.sin(a), ny = Math.cos(a);
      const w0 = 0.02, w1 = 0.046;
      const neckP = [m[0] + (e[0] - m[0]) * 0.6, m[1] + (e[1] - m[1]) * 0.6];
      tones[Math.min(2, Math.floor(t * 3))].push(P([[b[0] - w0, b[1]], [m[0] + nx * w0, m[1] + ny * w0], [neckP[0] + nx * w1, neckP[1] + ny * w1], along(neckP, a, 0.1), [neckP[0] - nx * w1, neckP[1] - ny * w1], [m[0] - nx * w0, m[1] - ny * w0], [b[0] + w0, b[1]]]));
      // つつの 先は 3〜5本の ほそい 糸に 分かれる（長さも ひらきかたも ちがう。同じ はばの 帯で 切ると、きざんだ 紙に 見えた）
      const k = 3 + Math.floor(t * 7.9) % 3;
      for (let i = 0; i < k; i++) {
        const o = (i / (k - 1) - 0.5) * (0.9 + t * 0.5);
        lobes.push(P([neckP, along(neckP, a + o * 0.5, 0.16), along(neckP, a + o * 0.9 + (t - 0.5) * 0.2, 0.32 + ((t * 13 + i * 0.37) % 1) * 0.2)]));
      }
      if (t > 0.55 && open) {
        const s0 = along(e, a + 0.05, 0.04), s1 = along(e, a + (t - 0.75) * 0.6, 0.26 + (t - 0.55) * 0.3);
        styles.push(P([neckP, s0, s1]));
        tips.push([...P([s1])[0], R * 0.028]);
      }
    }
    // 奥は こく、手前ほど あかるい
    const f = g / (layers - 1);
    const cols = [[[96, 22, 88], [120, 34, 108], [146, 48, 130]], [[168, 48, 146], [196, 74, 168], [224, 116, 196]]];
    const col = [0, 1, 2].map((i) => rgb(mix(cols[0][i], cols[1][i], f)));
    lines(ctx, lobes, col[1], R * 0.029);
    tones.forEach((polys, i) => flat(ctx, polys, col[i], 'rgba(92,16,80,0.5)', R * 0.012));
    lines(ctx, styles, f > 0.5 ? '#eebfe2' : '#c98abf', R * 0.026, true);
    dotsOf(ctx, tips, '#7a2470');
  }
  // ---- みどりの たま
  const ball = P([[-0.34, 0.02], [-0.72, -0.16], [-0.98, -0.52], [-0.98, -0.92], [-0.82, -1.28], [-0.66, -1.56], [0, -1.5], [0.66, -1.56], [0.82, -1.28], [0.98, -0.92], [0.98, -0.52], [0.72, -0.16], [0.34, 0.02], [0, 0.08]]);
  const c = P([[-0.34, -1.0]])[0];
  shape(ctx, ball, rgrad(ctx, c[0], c[1], R * 1.6, ['#86a858', '#5c8440', '#3c5e30', '#2c4626']), '#22381e', 0.4);
  // うろこ: 上の だんから 先に 描き、下の だんが 上の だんの つけねを かくす
  const wide = (v) => { const t = clamp(v / 1.56); return 0.98 * Math.sin(PI * clamp(0.13 + t * 0.62)) ** 0.7 * (t > 0.72 ? 1 - (t - 0.72) * 0.55 : 1); };
  const shine = [];
  // とても ほそい（長さが はばの 4ばい）うろこを こまかく、下は 小さく 上ほど 大きく。先の とげは すこし 外へ うく。
  // （はばの ある うろこを こい 線で ふちどると、アーティチョークや まつぼっくりに 見えた）
  let v = 0.02;
  const rows = Array.from({ length: 7 }, (_, r) => { const len = 0.34 + r * 0.04; const at = v; v += 0.13 + r * 0.02; return [at, len, 10 + (r % 2) + (r > 2 ? 3 : 0)]; });
  for (let row = 6; row >= 0; row--) {
    const [y0, len0, m] = rows[row];
    const dark = [];
    const lite = [];
    const mids = [];
    const spines = [];
    for (let i = 0; i < m; i++) {
      const a = (-1 + (2 * (i + 0.5)) / m) * 1.46 + (q() - 0.5) * 0.13;
      const sn = Math.sin(a), k = Math.cos(a);
      const y = y0 + (q() - 0.5) * 0.04;
      const len = len0 * (0.88 + q() * 0.26);
      const hw = len0 * 0.165 * (0.4 + 0.6 * k) * (0.9 + q() * 0.22);
      const lean = (q() - 0.5) * 0.07;
      const p0 = [sn * wide(y) * 0.98, -y + 0.04 + 0.1 * (1 - k)];
      const p1 = [sn * wide(y + len) * 1.0 + sn * 0.02 + lean, -y - len * (0.98 - 0.06 * k)];
      const mx = (p0[0] + p1[0]) / 2 + sn * 0.04, my = (p0[1] + p1[1]) / 2 + len * 0.08;
      const poly = P([[p0[0] - hw * 0.9, p0[1]], [mx - hw, my], [p1[0], p1[1], 1], [mx + hw, my], [p0[0] + hw * 0.9, p0[1]]]);
      (sn * 0.7 + q() * 0.5 > 0.3 ? dark : lite).push(poly);
      mids.push(P([[p0[0], p0[1] - len * 0.25], [mx, my], p1]));
      spines.push(P([p1, [p1[0] + sn * (0.07 + q() * 0.05) + (q() - 0.5) * 0.04, p1[1] - 0.05 - q() * 0.05]]));
      if (row > 1 && sn < -0.1 && k > 0.35 && q() > 0.4) shine.push(P([[mx - hw * 0.5, my + 0.06], [mx - hw * 0.3, my - 0.07]]));
    }
    multi(ctx, lite, rgb(mix([118, 160, 80], [124, 146, 92], row / 6)), '#3a5a2c', 0.2);
    multi(ctx, dark, rgb(mix([84, 124, 60], [98, 106, 76], row / 6)), '#2e4a24', 0.2);
    lines(ctx, mids, 'rgba(214,230,170,0.7)', R * 0.022, true);
    lines(ctx, spines, '#8a7044', R * 0.02, true);
  }
  lines(ctx, shine, 'rgba(246,255,226,0.7)', R * 0.04);
}

// は: まんなかの 脈まで 半分くらいの ところまで、ひろい V字に きれこむ（でっぱりの あいだに 白が 見える。ほそい すきまだと
// きれこみの ない ヒイラギや アロエの はに 見えた）。でっぱりは 1つずつ 大きさが ちがい、2〜3この 歯が あって、いちばん 先の とげだけ 長い
function thistleLeaf(ctx, x, y, ang, len, w, { lobes = 6, flip = 1, bend = 0.16, squash = 1, far = false, seed = 1, spike = 1 } = {}) {
  const q = seeded(seed);
  const mid = (t) => [len * t, len * bend * t * t + len * 0.02 * Math.sin(t * 7)];
  const env = (t) => (w / 2) * (0.42 + 0.58 * Math.sin(PI * clamp(0.08 + t * 0.94)) ** 0.8) * (1 - 0.5 * clamp((t - 0.6) / 0.4) ** 1.4);
  const spines = [];
  const veins = [];
  const P = (pts) => place(pts, x, y, ang, 1, flip * squash);
  const side = (sg) => {
    const out = [[len * 0.02, sg * w * 0.09]];
    let t = 0.035 + (sg > 0 ? 0.03 : 0);
    const T = 0.93 - t;
    const share = Array.from({ length: lobes }, (_, k) => (1.16 - (k / lobes) * 0.34) * (0.82 + q() * 0.36));
    const sum = share.reduce((a, b) => a + b, 0);
    for (let k = 0; k < lobes; k++) {
      const step = (share[k] / sum) * T;
      const h = 0.84 + q() * 0.32;
      const at = (dt, v, tip) => { const u = Math.min(0.99, t + dt * step); const m = mid(u); return [m[0], m[1] + sg * env(u) * v, ...(tip ? [1] : [])]; };
      // とげは でっぱりの 脈の むきに のびる（むきを きめうちに すると、あとから さした つまようじに 見えた）
      const spine = (p, from, l) => spines.push([p, Math.atan2(p[1] - from[1], p[0] - from[0]), l * spike * (0.8 + q() * 0.4)]);
      const [b, d, f] = [at(0.17, 0.72 * h, 1), at(0.64 + q() * 0.1, 1.16 * h, 1), at(0.78, 0.74 * h, 1)];
      out.push(at(0, 0.36), at(0.1, 0.44), b, at(0.32, 0.8 * h), d, at(0.62, 0.8 * h), f, at(0.72, 0.52), at(0.86, 0.38));
      const root = at(0.36, 0.42);
      spine(b, root, 0.9);
      spine(d, root, 2.4);
      spine(f, at(0.5, 0.42), 0.9);
      veins.push([mid(t + step * 0.06), at(0.34, 0.42), d]);
      t += step;
    }
    return out;
  };
  const up = side(-1);
  const down = side(1);
  const tip = mid(1.03);
  const m9 = mid(0.94);
  spines.push([tip, Math.atan2(tip[1] - m9[1], tip[0] - m9[0]), 2.6 * spike]);
  down.reverse();
  const out = P([[0, 0, 1], ...up, [...tip, 1], ...down]);
  const [g0, g1] = P([[len * 0.45, -w * 0.5], [len * 0.45, w * 0.5]]);
  // とげ（はの ふちから 外へ。ほそい 三角）。はの みどりで はじまり、先へ わらの 色に かわる（はっきりした 色と ふとい ふちで 描くと、つけた ように 見えた）。
  // k = どこから 先を ぬるか（0 = つけねから、1 = 先）
  const thorn = (k) => spines.map(([p, a, l]) => { const c = Math.cos(a), sn = Math.sin(a), hw = (0.2 + l * 0.055) * (1 - k * 0.8), d = -0.7 + (l + 0.7) * k; return P([[p[0] + c * d - sn * hw, p[1] + sn * d + c * hw], [p[0] + c * l, p[1] + sn * l], [p[0] + c * d + sn * hw, p[1] + sn * d - c * hw]]); });
  flat(ctx, thorn(0), far ? '#6f8f4c' : '#84a458', 'rgba(74,84,36,0.75)', 0.16);
  flat(ctx, thorn(0.42), '#cfc284');
  flat(ctx, thorn(0.66), '#efe2b0');
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], far ? ['#5c8c4a', '#497a3e', '#3a6634'] : ['#86b464', '#5e9248', '#41733a']), '#274c24', 0.42);
  // 下 半分を すこし くらく（まんなかの 脈で おれて いる）。はみださない 形なので 切りぬき（clip）は つかわない（おそい）
  const m = Array.from({ length: 11 }, (_, i) => mid(i / 10));
  shape(ctx, P([...m, ...down]), 'rgba(16,48,20,0.13)');
  lines(ctx, veins.map(P), 'rgba(222,236,196,0.55)', 0.42);
  stroke(ctx, P(m), far ? 'rgba(206,226,176,0.7)' : '#dcebbe', len > 30 ? 1.1 : 0.7);
}

const wildThistle = {
  group: 'fieldAster', level: 2, similar: ['cocklebur', 'milkVetch', 'carnation'],
  box: [-61, -67, 61, 65],
  draw(ctx) {
    const G = 56;
    soilShadow(ctx, -32, 32, G + 1, 3.4);
    const stem = ['#a8c486', '#66904e'];
    const edge = '#34562c';
    // くきの むこうの は（ねもとから 外へ そる）
    thistleLeaf(ctx, 1, G - 3, -0.74, 50, 24, { seed: 32, bend: 0.42, far: true });
    // えだと くき（たての すじ・しろい 毛）
    aboveGround(ctx, this.box, G, () => {
      const q = seeded(5);
      const hair = [];
      const hairy = (S) => { for (let i = 1; i < S.c.length - 1; i++) for (const [e, sg] of [[S.up[i], 1], [S.down[i], -1]]) if (q() > 0.3) hair.push([e, along(e, -PI / 2 + Math.sign(e[0] - S.c[i][0]) * (0.5 + q() * 0.6), 0.9 + q() * 1.1)]); };
      hairy(stalk(ctx, [[-1, 17], [13, 9], [27, -1], [33, -10]], [3, 2.7, 2.4, 2.6], stem, edge, 0.45, 20));
      hairy(stalk(ctx, [[-2, 2], [-14, -4], [-25, -13], [-29, -21]], [2.7, 2.4, 2.1, 2.3], stem, edge, 0.45, 20));
      const S = stalk(ctx, [[0, G + 4], [0.6, 34], [-1, 10], [-4, -20]], [5, 4.4, 3.8, 3.4], stem, edge, 0.5, 40);
      lines(ctx, [-0.45, 0.02, 0.5].map((k) => S.c.slice(1, 38).map(([x, y], i) => [x + (S.up[i + 1][0] - x) * k, y + (S.up[i + 1][1] - y) * k])), 'rgba(52,92,40,0.45)', 0.4);
      hairy(S);
      // 毛は くきの ふちの 線の 上から ななめ 上へ（くきから はなれた みじかい 線に しない）
      lines(ctx, hair, 'rgba(128,144,108,0.8)', 0.2, true);
    });
    // は は 1まいずつ たがいちがい（高さ・長さ・むきを ぜんぶ かえる。左右 おなじ 高さに ならべると ひげや のこぎりに 見えた）
    thistleLeaf(ctx, -1.8, 5.5, PI + 0.42, 27, 11, { flip: -1, seed: 23, lobes: 4, bend: 0.24, squash: 0.8, spike: 0.75 }); // すこし 横を むいた は
    thistleLeaf(ctx, 1.2, 17, -0.1, 41, 20, { seed: 21, lobes: 5, bend: 0.2 }); // さきが たれる
    thistleLeaf(ctx, -1.4, 33, PI + 0.6, 42, 22, { flip: -1, seed: 22, lobes: 5, bend: 0.16 }); // 上へ のびる
    thistleLeaf(ctx, -1, G - 3, PI + 0.36, 57, 24, { flip: -1, seed: 31, bend: 0.2 });
    thistleHead(ctx, -29.4, -20, 6.2, -0.24, 0, 41);
    thistleHead(ctx, 33.6, -9, 8.6, 0.24, 1.1, 42);
    thistleHead(ctx, -4.2, -19, 11.8, -0.05, 1.12, 43);
  },
};


// ---------- ナノハナ（セイヨウアブラナ） ----------
// 花: まるい さじの 形の 花びら 4まいが 十字に ひらく（あいだに ほそい がくが のぞく）。おしべ 6本（ながい 4本・みじかい 2本）。
// くきの 先に、つぼみを まんなかの 上に して 花が まるく あつまる。花が おわった ところは 下から じゅんに ほそながい さやに なる。
// はは しろっぽい あおみどり。上の はは えが なく、つけねの まるい 耳が くきを つつむ
// under = 先に 描いた 花の 花びら（かげは その 上に だけ おとす。白い 紙に かげが つくと、はった シールに 見える）
function rapeFlower(ctx, x, y, r, rot, squash, tilt, seed, under, back = false) {
  const q = seeded(seed);
  const T = (pts) => tiltPts(pts, x, y, squash, tilt);
  const petalsOf = [0, 1, 2, 3].map((i) => {
    const a = rot + (i * PI) / 2 + (q() - 0.5) * 0.14;
    const l = r * (0.94 + q() * 0.12);
    const w = r * (0.74 + q() * 0.09);
    const k = (q() - 0.5) * 0.1;
    const f = (pts) => T(place(pts, x, y, a));
    // つけねは ほそく、先は まるい さじの 形（左右と 先の へこみを すこし かえる）
    return { a, l, w, f, pts: f([[l * 0.04, -w * 0.08], [l * 0.3, -w * 0.17], [l * 0.52, -w * (0.42 + k)], [l * 0.76, -w * 0.5], [l * 0.95, -w * 0.32], [l * (0.985 - Math.abs(k) * 0.4), w * k], [l * 0.95, w * 0.34], [l * 0.74, w * 0.5], [l * 0.5, w * (0.4 - k)], [l * 0.3, w * 0.17], [l * 0.04, w * 0.08]]) };
  }).sort((m, n) => Math.sin(m.a) - Math.sin(n.a));
  // 手前の 花は うしろの 花に かげを おとす（かげが ないと きいろい かたまりに なり、4まいの 十字が 見えない）
  const near = back ? [] : under.filter((p) => Math.hypot(p[5][0] - x, p[5][1] - y) < r * 1.7);
  if (near.length) {
    // かげは 小さいので、切りぬきも かげも まっすぐな 辺で よい（まるい 辺だと 2ばい かかる）
    ctx.save();
    ctx.beginPath();
    for (const p of near) p.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.clip();
    flat(ctx, petalsOf.map((p) => p.pts.map(([px, py]) => [px + 0.5, py + 1.3])), 'rgba(122,84,0,0.36)');
    ctx.restore();
  }
  under.push(...petalsOf.map((p) => p.pts));
  // がく（花びらの あいだから のぞく きみどりの ほそい 片）
  multi(ctx, [0, 1, 2, 3].map((i) => T(place([[0, -r * 0.07], [r * 0.3, -r * 0.08], [r * 0.5, 0, 1], [r * 0.3, r * 0.08], [0, r * 0.07]], x, y, rot + PI / 4 + (i * PI) / 2 + (q() - 0.5) * 0.1))), '#bccb52', '#7d8a2a', 0.25);
  const veins = [];
  // 花びらどうしは かさならないので、光の あたる 2まいと あたらない 2まいを それぞれ まとめて ぬる（1まいずつより はやい）
  const lit = (p) => Math.cos(p.a) + Math.sin(p.a) < 0.2;
  const tone = (c) => rgrad(ctx, x, y, r, c);
  multi(ctx, petalsOf.filter((p) => !lit(p)).map((p) => p.pts), tone(back ? ['#c89206', '#dcac0c', '#ecc41c', '#f4d236'] : ['#cc9808', '#f4ce12', '#fde232', '#fff066']), '#ae860a', 0.32);
  multi(ctx, petalsOf.filter(lit).map((p) => p.pts), tone(back ? ['#ce980a', '#e4b610', '#f2cc22', '#f8da42'] : ['#dba60a', '#fadc1c', '#fff052', '#fff796']), '#ae860a', 0.32);
  for (const { l, w, f } of petalsOf) for (const v of back ? [-0.2, 0.2] : [-0.26, 0, 0.26]) veins.push(f([[l * 0.3, w * v * 0.36], [l * 0.58, w * v * 0.9], [l * (0.84 - Math.abs(v) * 0.2), w * v * 1.15]]));
  lines(ctx, veins, 'rgba(190,136,4,0.4)', 0.26, true);
  // おしべ 6本（ながい 4本が めしべを かこみ、みじかい 2本は よこへ ひらく）。先の やくは たてに ほそながい つぶ
  const fil = [];
  const anth = [];
  for (let i = 0; i < 6; i++) {
    const long = i < 4;
    const a = (long ? rot + PI / 4 + (i * PI) / 2 : rot + (i - 4) * PI) + (q() - 0.5) * 0.3;
    const l = r * (long ? 0.19 : 0.27);
    const e = T([[x + Math.cos(a) * l, y + Math.sin(a) * l]])[0];
    e[1] -= r * (long ? 0.1 : 0.03); // おしべは 手前へ 立つので すこし 上へ
    fil.push([[x + Math.cos(a) * r * 0.05, y], e]);
    anth.push(place([[-r * 0.075, 0], [-r * 0.04, -r * 0.042], [r * 0.045, -r * 0.042], [r * 0.085, 0], [r * 0.045, r * 0.042], [-r * 0.04, r * 0.042]], e[0], e[1], -PI / 2 + Math.cos(a) * 0.7));
  }
  lines(ctx, fil, '#c3cc5c', r * 0.034);
  flat(ctx, anth, '#ffe23c', '#a8840e', 0.18);
  shape(ctx, [[x - r * 0.045, y + r * 0.06], [x - r * 0.05, y - r * 0.12], [x, y - r * 0.17], [x + r * 0.05, y - r * 0.12], [x + r * 0.045, y + r * 0.06]], '#a6c24a', '#5e7a22', 0.2);
}

// 花の あつまり: flowers = [x, y, r, むき, つぶれ, かたむき]（奥から じゅん）、(ax, ay) = えだの 先（花の じくの はじまり）、buds = つぼみの まんなか。
// 花の えは えだの 先から 上の じくに そって 1本ずつ 出る（えだの 先より 下から 出すと、花の 下に きりかぶの ような ぼうが のこる）
function rapeCluster(ctx, ax, ay, flowers, [bx, by, n], seed) {
  const q = seeded(seed);
  const axis = (t) => [ax + (bx - ax) * t, ay + (by + 4 - ay) * t];
  stalk(ctx, [axis(0), axis(0.5), axis(1)], [2, 1.7, 1.1], ['#bcd6a0', '#86ae76'], '#3f6a48', 0.4, 8);
  const stalks = flowers.map(([x, y], i) => { const p = axis(0.06 + (1 - i / flowers.length) * 0.6); return resample([p, [p[0] + (x - p[0]) * 0.55, p[1] + (y - p[1]) * 0.4 + 0.8], [x, y]], 7); });
  lines(ctx, stalks, '#4e7a44', 1.1);
  lines(ctx, stalks, '#a4c47c', 0.62);
  const under = [];
  const half = Math.floor(flowers.length * 0.58);
  flowers.slice(0, half).forEach((f, i) => rapeFlower(ctx, ...f, seed * 10 + i, under, true));
  // つぼみ（きみどり。大きい ものほど 先に きいろが のぞく。まんなかほど 小さい）
  const list = [];
  for (let i = 0; i < n; i++) {
    const d = 0.35 + Math.sqrt(i) * 2.2;
    const a = i * 2.4 + 0.6;
    list.push({ x: bx + Math.cos(a) * d * 1.2, y: by + Math.sin(a) * d * 0.62 + d * 0.34, s: 1.65 + Math.sqrt(i) * 0.32, a: -PI / 2 + Math.cos(a) * 0.55 + (q() - 0.5) * 0.2 });
  }
  list.sort((m, k) => m.y - k.y);
  // つぼみの えも 1本ずつ（あいだが すける ほそさに する。ふといと みどりの くさびに なる）
  const thin = list.map((b, i) => { const p = axis(0.62 + (i / n) * 0.36); return [p, [(p[0] + b.x) / 2 + (b.x - p[0]) * 0.16, (p[1] + b.y) / 2 + 0.6], [b.x, b.y + 0.8]]; });
  lines(ctx, thin, '#5f8a4a', 0.52);
  lines(ctx, thin, '#a9c981', 0.24);
  for (const b of list) {
    const P = (pts) => place(pts, b.x, b.y, b.a, b.s);
    if (b.s > 2.2) shape(ctx, P([[0.4, -0.6], [1.5, -0.62], [2.1, 0], [1.5, 0.62], [0.4, 0.6]]), '#f6cf1a', '#a88208', 0.28);
    shape(ctx, P([[-0.7, 0], [-0.3, -0.62], [0.6, -0.8], [1.5, -0.42], [1.75, 0], [1.5, 0.42], [0.6, 0.8], [-0.3, 0.62]]), lgrad(ctx, b.x - b.s, b.y, b.x + b.s, b.y, ['#dfe88a', '#bccf58', '#8ea63a']), '#647a28', 0.3);
    stroke(ctx, P([[-0.3, 0], [1.5, 0]]), 'rgba(100,122,40,0.55)', 0.25);
  }
  flowers.slice(half).forEach((f, i) => rapeFlower(ctx, ...f, seed * 10 + 50 + i, under));
}

// さや: ほそながい つつ（長さは はばの 12ばい くらい）。先は ほそい くちばしに なり、ななめ 上を むく。下の さやほど ながい。
// list = [つけねの 高さ, みぎ(1)か ひだり(-1), むき（水平から 上へ）, えの 長さ, さやの 長さ]。
// くきより 先に 描いて、えの つけねを くきの 中に かくす（くきの 上に まるい はしが のると はりつけた ように 見える）
function rapePods(ctx, cx, list, seed) {
  const q = seeded(seed);
  for (const [y, sg, up, el, L] of list) {
    const D = (a, d, p) => along(p, sg > 0 ? -a : PI + a, d);
    const p = [cx(y), y];
    const e = D(up - 0.12, el, p);
    const st = [p, D(up - 0.3, el * 0.55, p), e];
    stroke(ctx, st, '#4e7a44', 1.15);
    stroke(ctx, st, '#a4c47c', 0.62);
    const b = 0.03 + q() * 0.13; // そりかたも 1本ずつ
    const S = stalk(ctx, [e, D(up + 0.02, L * 0.35, e), D(up + 0.02 + b * 0.5, L * 0.7, e), D(up + b, L, e)], [1.3, 2.2, 2.4, 2.4, 2.3, 1.9, 0.8, 0.4], ['#c0d892', '#90b562', '#648c44'], '#446a34', 0.36, 22);
    // まんなかの 線（2つに われる さかいめ）と、たねの ふくらみの あかるい ところ
    lines(ctx, [S.c.slice(1, 18)], 'rgba(70,108,48,0.5)', 0.26, true);
    lines(ctx, Array.from({ length: 6 }, (_, i) => { const k = 2 + Math.round(i * 2.5 + q()); return S.c.slice(k, k + 2).map(([x, yy], m) => [x + (S.up[k + m][0] - x) * 0.45 * sg, yy + (S.up[k + m][1] - yy) * 0.45 * sg]); }), 'rgba(238,248,212,0.6)', 0.4);
  }
}

// は: しろい こなを ふいた あおみどり。clasp = つけねの 耳が くきを つつむ（上の は）。
// 下の は（clasp = false）は えが あり、先に 大きな たまご形、つけねの ほうに 小さな まるい でっぱりが 2〜3対（つけねほど 小さい。
// 同じ 四角い でっぱりを ならべると、ジグソーパズルや いもむしの あしに 見えた）
function rapeLeaf(ctx, x, y, ang, len, w, { flip = 1, bend = 0.14, clasp = false, seed = 1, far = false } = {}) {
  const q = seeded(seed);
  const mid = (t) => [len * t, len * (bend * t * t + 0.018 * Math.sin(t * 6))];
  const P = (pts) => place(pts, x, y, ang, 1, flip);
  // かたがわの はば（はんぶんの はばに たいする わりあい）。脈も 同じ 形に そわせる
  const T0 = 0.4; // 下の はの 大きな まるい ところの はじまり
  const wide = clasp ? (t) => 0.86 * (1 - clamp((t - 0.3) / 0.7) ** 1.7) + 0.02 : (t) => (t < T0 ? 0.24 : Math.sin(PI * clamp(0.16 + ((t - T0) / (1 - T0)) * 0.84)) ** 0.7);
  const side = (sg) => {
    const pts = [];
    const put = (t, v) => { const m = mid(t); pts.push([m[0], m[1] + sg * v * w * 0.5]); };
    if (clasp) {
      // 耳: くきの むこうがわまで まわりこむ まるい でっぱり
      pts.push([-w * 0.1, sg * w * 0.12], [-w * 0.24, sg * w * 0.34], [-w * 0.06, sg * w * 0.55]);
      put(0.12, 0.92);
      put(0.24, 0.84);
    } else {
      put(0.05, 0.1);
      const n = sg > 0 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const f = k / (n - 1);
        const t = (sg > 0 ? 0.09 : 0.12) + f * 0.22 + q() * 0.02, h = 0.3 + f * 0.36 + q() * 0.1, d = (sg > 0 ? 0.024 : 0.037) + f * 0.013;
        put(t - d, 0.12 + f * 0.1);
        put(t - d * 0.4, h * 0.74);
        put(t + d * 0.7, h);
        put(t + d * 1.5, h * 0.8);
        put(t + d * 1.7, 0.2 + f * 0.12);
      }
    }
    const t0 = clasp ? 0.36 : T0 + 0.02;
    const n = clasp ? 6 : 8;
    for (let i = 0; i < n; i++) {
      const t = t0 + ((i + 0.5) / n) * (0.985 - t0);
      put(t, wide(t) * (1 + (i % 2 ? 0.05 : -0.05) * (clasp ? 0.6 : 1) + (q() - 0.5) * 0.06));
    }
    return pts;
  };
  const up = side(-1);
  const down = side(1).reverse();
  const out = P([...(clasp ? [[0, 0]] : [[0, 0, 1]]), ...up, clasp ? [...mid(1), 1] : mid(0.995), ...down]);
  const [a, b] = P([[len * 0.4, -w * 0.5], [len * 0.4, w * 0.5]]);
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], far ? ['#a6c8a8', '#7fa88a', '#5f8c74'] : ['#c0dabb', '#90b89a', '#6a987e']), '#3f6852', 0.42);
  const m = Array.from({ length: 10 }, (_, i) => mid(i / 9));
  shape(ctx, P([...m, ...down]), 'rgba(24,64,50,0.1)');
  const veins = [];
  for (const sg of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const t = (clasp ? 0.12 : T0) + i * (clasp ? 0.15 : 0.1) + (sg > 0 ? 0.03 : 0);
      const e = Math.min(0.97, t + 0.1);
      const v = sg * w * 0.5 * wide(e) * 0.8;
      const [p, r1] = [mid(t), mid(e)];
      veins.push(P([p, [(p[0] + r1[0]) / 2, (p[1] + r1[1]) / 2 + v * 0.6], [r1[0], r1[1] + v]]));
    }
  }
  lines(ctx, veins, 'rgba(238,248,232,0.6)', 0.42);
  stroke(ctx, P(m.slice(0, 9)), '#e2f0d8', 1.05);
}

const rapeBlossom = {
  group: 'mustard', level: 1, similar: ['shepherdsPurse', 'radish', 'broccoli'],
  box: [-70, -76, 70, 61],
  draw(ctx) {
    const G = 56;
    soilShadow(ctx, -24, 24, G + 1, 3);
    const stem = ['#bcd6a0', '#86ae76'];
    const edge = '#3f6a48';
    const cx = (y) => 0.4 + 0.5 * Math.sin(y * 0.07);
    // 下の は（たがいちがいに 出るので、左右で 高さ・大きさ・むきを かえる。そろえると もんしょうの ように 見えた）
    rapeLeaf(ctx, 1, 47, -0.12, 41, 15.5, { seed: 4, far: true, bend: 0.3 });
    rapeLeaf(ctx, -1, 54, PI + 0.16, 49, 21, { flip: -1, seed: 3, far: true, bend: 0.12 });
    aboveGround(ctx, this.box, G, () => {
      stalk(ctx, [[0.5, 25], [22, 19], [43, 7], [51, -9]], [2.9, 2.6, 2.3, 2], stem, edge, 0.45, 22);
      stalk(ctx, [[0, 36], [-24, 30], [-45, 18], [-52, 4]], [2.9, 2.6, 2.3, 2], stem, edge, 0.45, 22);
      // さや（花と わきの えだの あいだの 白い ところに、1本ずつ はなして 出す。ここが この 草の めじるし）
      rapePods(ctx, cx, [[23, -1, 0.56, 9, 29], [16, 1, 0.5, 9, 33], [13, -1, 0.7, 8, 31], [9.5, 1, 0.7, 8, 29], [1.5, -1, 0.6, 9, 27], [-2, 1, 0.58, 8, 24], [-7, -1, 0.8, 6, 18]], 6);
      stalk(ctx, [[0, G + 4], ...[34, 14, -8, -26].map((y) => [cx(y), y]), [0, -36]], [4.8, 4.2, 3.6, 3, 2.3], stem, edge, 0.5, 40);
    });
    // くきの 手前に 出た さや 1本（ぜんぶ 左右に ふり分けると はしごに 見える）
    rapePods(ctx, (y) => cx(y) + 1.2, [[20, -1, 1.2, 6, 25]], 9);
    // くきを つつむ は（わきの えだの つけねに 1まいずつ。高さを たがいちがいに、ななめ 上へ）
    rapeLeaf(ctx, 0.6, 30, -0.12, 37, 12.5, { clasp: true, seed: 8, bend: 0.02 });
    rapeLeaf(ctx, -0.4, 41, PI + 0.2, 40, 13.5, { clasp: true, flip: -1, seed: 9, bend: 0.05 });
    // 花の あつまり: わきの えだ 2つ → まんなか（うしろの 花を すきまに つめて、花の かたまりに する）
    rapeCluster(ctx, 51, -9, [[42, -20, 7, 0.5, 0.66, -0.5], [60, -21, 7, 0.2, 0.66, 0.5], [51, -22, 7, 0.9, 0.72, 0], [39, -9, 8, 0.7, 0.86, -0.8], [62, -10, 7.6, 0.3, 0.86, 0.9], [51, -10, 10.4, 0.8, 0.97, 0.1]], [51, -28, 8], 21);
    rapeCluster(ctx, -52, 4, [[-60, -7, 7, 0.4, 0.66, -0.6], [-44, -8, 7, 0.1, 0.66, 0.5], [-62, 4, 7.6, 0.3, 0.86, -0.9], [-40, 4, 7.8, 0.7, 0.86, 0.9], [-52, 2, 10.4, 0.76, 0.97, 0.1]], [-52.5, -14, 7], 22);
    rapeCluster(ctx, 0, -36, [
      // 左右を そろえない（まんなかに まっ正面の 花、両がわに おなじ 花を おくと、もんしょうに 見えた）。3〜4この 花は ななめ 横を むく
      [-11, -58, 8, 0.4, 0.5, -0.5], [8, -60, 8.6, 0.1, 0.62, 0.3], [-21, -51, 9.2, 0.8, 0.66, -0.8], [18, -55.5, 8.6, 0.3, 0.7, 0.6], [-29, -42, 8.6, 0.3, 0.56, -1.2], [27.5, -48, 9.2, 0.9, 0.78, 1.0],
      [-12, -47.5, 9.4, 0.1, 0.84, 0.1], [9, -48, 8.6, 0.6, 0.62, -0.3], [-1.5, -51.5, 9.8, 0.55, 0.78, 0.2],
      [-24, -31, 11.4, 0.35, 0.86, -0.8], [28, -32, 10.6, 0.1, 0.66, 1.0], [-15.5, -41, 11, 0.7, 0.9, -0.4], [16, -39.5, 12.6, 0.95, 0.95, 0.35], [-4, -28, 13.2, 0.72, 0.96, -0.15],
    ], [1, -66, 11], 23);
  },
};


export const SPECIES = { rapeBlossom, wildThistle, butterburBud, lavender, hibiscus, chineseLantern, japaneseIris };

export const MARK_POINTS = {
  rapeBlossom: [[-8.8, -20.5], [12, -61], [26, 3.2], [1.6, 30]],
  wildThistle: [[-5, -50], [-38.6, 32.8], [-5, -29]],
  butterburBud: [[42, 17], [-19, 18.5], [-18.5, -2], null],
  lavender: [[-10, -40], [-37, 15.8], [27, 40], [7, 20]],
  hibiscus: [[37, -8.8], [18, 18], [62, -14.5], [-36.5, -14]],
  chineseLantern: [[24, 38], [-20.4, -8], [-26, 10], [46, 3], null],
  japaneseIris: [[-28, -15], [6.4, -36.6], [-42, 9], [21.5, -14]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

butterburBud.alt = {
  box: [-68, -51, 67, 63],
  draw(ctx) {
    const G = 58;
    soilShadow(ctx, -30, 34, G + 1, 3.6);
    // えは 1本ずつ べつの ところから 出る（1かしょに たばねると、3本に 分かれた 1つの 草に 見える）
    aboveGround(ctx, this.box, G, () => {
      butterburStalk(ctx, [-20, G + 4], -39, 2, 4.4);
      butterburStalk(ctx, [20, G + 4], 43, 8, 4.2);
      butterburStalk(ctx, [2, G + 4], 4, -26, 5);
    });
    butterburLeaf(ctx, -39, 2, 27, [-0.3, -0.66, 0.69], 4, { notch: PI / 2 - 0.62 });
    butterburLeaf(ctx, 43, 8, 23.5, [0.3, -0.6, 0.74], 9, { notch: PI / 2 + 0.7, cup: 0.9 });
    butterburLeaf(ctx, 4, -26, 31, [0.05, -0.6, 0.8], 2, { notch: PI / 2 + 0.5 });
  },
  marks: [[3, 12, -36]],
};

// 2まいめ: 秋の おわり、ふくろの かみの ところが くさって なくなり、脈の あみだけに なった もの（すかしほおずき）と、中の まるい 赤い み。
// ふくろ 1つだけを 大きく 描くと、鳥かご・あみの かばん・あかり・ステンドグラスに 見えた。
// そこで 1まいめと 同じ くきに つけ、となりに まだ かみの のこる オレンジの ふくろと はを 描く（「この ふくろが あみに なった」と わかる）。
// すけて いるのが わかる ように、むこうがわの 脈も あみごしに 見せる。あみの 中に 見えるのは みだけ
chineseLantern.alt = {
  box: [-54, -66, 77, 62],
  draw(ctx) {
    const top0 = [27, -46], low0 = [32, -4];
    const X = -13, Y = -34, W = 76, H = 90;
    // ---- くきと、となりの ふくろ
    hozukiPetiole(ctx, top0, [39, -51], 2.8);
    hozukiPetiole(ctx, low0, [43, -10.5], 2.6);
    hozukiHang(ctx, low0, [54, 8]);
    const dry = [['#dcc08a', '#a07c46'], '#5e4220'];
    const S = hozukiHang(ctx, top0, [X, Y], dry);
    // くきは 上も 下も つづきを ななめに 切った ところ（まるい はしの ままだと 棒に 見える）
    within(ctx, [[20, -60, 1], [32, -64.5, 1], [42, -64.5, 1], [42, 56.4, 1], [26, 61.2, 1], [20, 61.2, 1]], () => {
      stalk(ctx, [[33.1, 64], [33.4, 30], low0, [29, -26], top0, [26.9, -66]], [5, 4.8, 4.5, 4.2, 3.9, 3.4], ...HOZUKI_STEM, 0.5, 40);
    });
    shape(ctx, ell(33.1, 59, 2.6, 0.9, 12, -0.29), '#dbe8b8', HOZUKI_STEM[1], 0.4);
    shape(ctx, ell(26.9, -62.6, 1.9, 0.7, 12, -0.36), '#dbe8b8', HOZUKI_STEM[1], 0.35);
    // は は くきの 右の あいた ところに だけ つける（あみの うしろに おくと、ふくろの 中に はが 入って いる ように 見えた）
    hozukiLeaf(ctx, 39, -51, 0.06, 38, 1, 62, 2);
    hozukiLeaf(ctx, 43, -10.5, -0.3, 33, 1, 64, 3, { turn: 0.2, fill: ['#8cc166', '#64a24e', '#447e40'] });
    lantern(ctx, 54, 8, 36, 42, -0.06, 0.12, 5, RIPE, { hook: 0.04 });
    // ---- あみに なった ふくろ
    const at = lanternShape(X, Y, W, H, 0.05, 3, { hook: 0.03 });
    const back = (t, a) => at(t, PI - a); // むこうがわの 面
    const ts = [0, 0.012, 0.03, 0.055, 0.09, 0.13, 0.18, 0.24, 0.31, 0.39, 0.47, 0.55, 0.63, 0.7, 0.77, 0.83, 0.88, 0.925, 0.965, 1]; // かたと 先は まがりが きついので こまかく
    const side = (a) => ts.map((t) => at(t, a));
    const rim = [...side(-PI / 2), ...side(PI / 2).slice(1, -1).reverse()];
    // あみの うすい 色（まんなかは ほとんど すけて、ふちは 脈が かさなって こい）
    shape(ctx, rim, rgrad(ctx, X - 4, Y + 42, 52, ['rgba(255,250,236,0.35)', 'rgba(250,236,206,0.42)', 'rgba(226,186,122,0.6)']));
    const phase = 0.14;
    const ribs = [];
    for (let k = -2; k <= 2; k++) ribs.push(phase + k * (PI / 5) + [0.03, -0.04, 0.02, 0.05, -0.03][k + 2]);
    const all = [-PI / 2, ...ribs, PI / 2];
    // むこうがわの あみ（うすく）
    const far = [];
    for (let i = 0; i < all.length - 1; i++) far.push(...calyxVeins(back, -all[i + 1] + 0.1, -all[i] + 0.1, 40 + i, { rows: 7, split: 1, min: 4 }).flat());
    lines(ctx, far, 'rgba(178,140,84,0.4)', 0.3, true);
    for (const a of ribs) stroke(ctx, side(PI - a - 0.3), 'rgba(170,128,72,0.5)', 0.8);
    // み: えの つけねの すぐ 下に じかに つく（ながい ぼうで つるすと、ペンダントの あかりに 見える）
    const top = at(0, 0);
    const R = 14;
    const bx = top[0] + 1, by = top[1] + 3 + R;
    const ball = ell(bx, by, R, R * 0.97, 28);
    shape(ctx, ball, rgrad(ctx, bx - 5, by - 6, R * 1.7, ['#ff8e5a', '#ee5028', '#d02c18', '#98140e']), '#7a0c0a', 0.5);
    within(ctx, ball, () => {
      ctx.fillStyle = rgrad(ctx, bx - 5, by - 5.4, 6, ['rgba(255,226,196,0.75)', 'rgba(255,200,160,0.28)', 'rgba(255,180,140,0)']); // つやは ぼかす（はっきりした 白い 点は ビー玉や トマトに 見える）
      ctx.fillRect(bx - R, by - R, R * 2, R * 2);
      ctx.fillStyle = rgrad(ctx, bx + 5, by + 15, 9, ['rgba(255,150,104,0.5)', 'rgba(255,130,90,0)']); // 下の ふちの はねかえりの 光
      ctx.fillRect(bx - R, by - R, R * 2, R * 2);
      shape(ctx, ell(bx, by - R + 1.4, 7, 2.4, 14), 'rgba(110,16,8,0.45)'); // つけねの くぼみの かげ
    });
    shape(ctx, ell(bx - 0.5, top[1] + 2, 4.6, 1.5, 14), '#e2cc94', '#8a6636', 0.4); // うすい いろの ざ
    // まだ のこって いる オレンジの かわ: かたから 下へ うすく きえる（ますごとに そめると ステンドグラスや サッカーボールに 見える）
    within(ctx, rim, () => {
      const [m0, m1] = [at(0.02, 0), at(0.5, 0)];
      for (const sg of [-1, 1]) {
        const c = at(0.2, sg * 1.15);
        ctx.fillStyle = rgrad(ctx, c[0], c[1], 25, ['rgba(238,116,34,0.8)', 'rgba(242,136,52,0.5)', 'rgba(246,170,92,0)']);
        ctx.fillRect(X - W, Y - 8, W * 2, H);
      }
      const e = at(0.97, 0);
      ctx.fillStyle = rgrad(ctx, e[0], e[1], 15, ['rgba(238,120,40,0.75)', 'rgba(244,150,70,0.3)', 'rgba(246,170,92,0)']);
      ctx.fillRect(e[0] - 15, e[1] - 15, 30, 30);
    });
    // 手前の あみ（みの 前を とおる）。太い 順に すじ → よこの 脈 → こまかい 脈
    const net = [[], [], [], [], []];
    for (let i = 0; i < all.length - 1; i++) calyxVeins(at, all[i], all[i + 1], 7 + i, { rows: 8, split: 4, min: 2.4 }).forEach((v, k) => net[k].push(...v));
    lines(ctx, [...net[3], ...net[4]], 'rgba(150,104,50,0.6)', 0.2, true);
    lines(ctx, [...net[1], ...net[2]], 'rgba(146,98,44,0.75)', 0.3, true);
    lines(ctx, net[0], '#9a6a32', 0.5, true);
    for (const a of ribs) {
      const l = ts.map((t) => at(t, a + 0.015 * Math.sin(t * 9)));
      stroke(ctx, l, '#855422', 1.05);
      stroke(ctx, l.map(([x, y]) => [x - 0.2, y]), '#d9a35a', 0.5);
    }
    shape(ctx, rim, null, '#7e5628', 1.1);
    shape(ctx, rim, null, '#c89c5c', 0.45);
    // かれた えの しわ
    lines(ctx, [-0.35, 0.3].map((k) => S.c.slice(1, 13).map(([x, y], i) => [x + (S.up[i + 1][0] - x) * k, y + (S.up[i + 1][1] - y) * k])), 'rgba(84,58,26,0.6)', 0.28);
  },
  marks: [[0, 57, 30], [2, -33.5, 14], [4, -9, -14]],
};
