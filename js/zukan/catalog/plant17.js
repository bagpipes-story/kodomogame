// catalog/plant17.js — しょくぶつの ずかん画: 花（v0.45.0 で 足した 5種）。部品は plant.js、作り方は plant11.js・plant12.js と 同じ。
//
// cyclamen シクラメン / poinsettia ポインセチア / balloonFlower キキョウ / henbitDeadnettle ホトケノザ / skunkCabbage ミズバショウ
//
// かくにん: 写真の サイトは ひらけなかった ので、5種とも 図鑑の 文（形・はば・数・色）だけで くらべた。写真で くらべた ものは ない。
// 花びら・つつみは 1まいずつ まがった 面として 描く（下の sheet。plant11.js の ハイビスカスと 同じ やりかた）。よこむきの キキョウと ホトケノザの 花だけは、見せたい むきを きめて 点で 描く。
// どの 絵も、かげだけに しても 花・つぼみ・つつみが はから はなれて 見える ように おく。

import { PI, trace, shape, stroke, within, lgrad, rgrad, seeded, resample, ell } from '../draw.js';
import { TAU, place, stalk, soilShadow } from './plant.js';

// ---------- 共通の 小さな 道具 ----------

// たくさんの みじかい 線を 1つの パスで 描く（脈・毛を 1本ずつ stroke すると おそい）。fine = はしと かどを まるく しない（はやい）
function lines(ctx, segs, color, w, fine = false) {
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = fine ? 'butt' : 'round';
  ctx.lineJoin = fine ? 'bevel' : 'round';
  ctx.stroke();
}

// なめらかな 線を なんぼんも 1つの パスで（はの 脈。おれ線だと 大きく した とき かくばる）
function curves(ctx, list, color, w) {
  ctx.beginPath();
  for (const p of list) trace(ctx, p, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'butt';
  ctx.stroke();
}

// たくさんの 小さな 多角形を 1つの パスで ぬる
function polys(ctx, list, fill, edge = null, w = 0.3) {
  if (!list.length) return;
  ctx.beginPath();
  for (const p of list) {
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
    ctx.lineJoin = 'round';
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

const clamp = (t) => Math.max(0, Math.min(1, t));
// 色 [r, g, b] を まぜる（面の 点ごとに よぶので、ならびの 道具を 使わずに 書いて はやく する）
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// 色の だん（[r, g, b] の ならび）から t（0〜1）の 色を まぜて とる
function ramp(stops, t) {
  const x = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mix(stops[i], stops[i + 1], x - i);
}
const byte = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
const rgb = (c) => `rgb(${byte(c[0])},${byte(c[1])},${byte(c[2])})`;

// ねもとを じめんの 線で そろえて 切る（くきの まるい はしが 見えると、ぬいた ように 見える）。[x0, y0, x1, y1] = はこ、G = じめんの 高さ。
// まっすぐな 辺だけの 四角で 切る（まがった 形で 切ると、中の 絵が ぜんぶ おそく なる）
function ground(ctx, [x0, y0, x1], G, fn) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 - 5, y0 - 5);
  ctx.lineTo(x1 + 5, y0 - 5);
  ctx.lineTo(x1 + 5, G + 0.5);
  ctx.lineTo(x0 - 5, G + 0.5);
  ctx.closePath();
  ctx.clip();
  fn();
  ctx.restore();
}

// ---------- まがった 面 ----------
// 面 f(u, v) → [x, y, z]（z は 手前ほど 大きい）を、つけね（u = 0）から 先（u = 1）への 細い 帯に 分けて、面の むきで あかるさを かえて ぬる。
// 帯の 中は なめらかな グラデーション、ふちの 線は 先に 引いて 内がわを 面で かくす（すきまも はみだしも 出ない）。
// tone(u, v, あかるさ, うらか) = 色。ease = 先の ほうを どれだけ こまかく するか（まるい 先は 大きく する）、us = くぎりを ぜんぶ きめる とき（長さは nu + 1）
const LIGHT = [-0.46, -0.62, 0.636]; // 光は 左上の 手前から
// 折れ線の 1くぎりを k 等分する（面に そって まがる 脈を なめらかに）
const bent = (v, k) => v.flatMap((p, i) => (i ? Array.from({ length: k }, (_, m) => [v[i - 1][0] + ((p[0] - v[i - 1][0]) * (m + 1)) / k, v[i - 1][1] + ((p[1] - v[i - 1][1]) * (m + 1)) / k]) : [p]));
function sheet(ctx, f, { nu = 12, nv = 20, tone, edge = null, edgeW = 0.4, veins = [], vein = null, veinW = 0.3, from = -1, to = 1, rim = true, folds = [], ease = 1.25, us = null }) {
  const vAt = (j) => from + ((to - from) * j) / nv;
  const uAt = us ? (i) => us[i] : (i) => 1 - (1 - i / nu) ** ease; // ふちの ほうを こまかく（ふちは なみうつ）。us = じぶんで きめた くぎり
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
    return row.map((c, i) => { const p = a[i], q = b[i]; return [(p[0] + 2 * c[0] + q[0]) / 4, (p[1] + 2 * c[1] + q[1]) / 4, (p[2] + 2 * c[2] + q[2]) / 4]; });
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
  // 左右の ふち（v = from・to）も 1くぎりを 3つに わけた 点を とる（まがった 花びらの よこが おれ線に 見えない ように）
  const sideOf = (v) => Array.from({ length: nu * 3 + 1 }, (_, k) => { const i = Math.min(nu - 1, Math.floor(k / 3)); return f(uAt(i) + ((uAt(i + 1) - uAt(i)) * (k - i * 3)) / 3, v); });
  const [S0, S1] = [sideOf(from), sideOf(to)];
  if (edge) {
    // ふちの 線は 先に 引き、内がわの 半分は 面で かくす（線と 面の あいだに 白い すきまが 出ない）
    const loop = [];
    if (from === -1) loop.push(...S0);
    else loop.push(P[0][nu]);
    for (let j = 0; j < nv; j++) loop.push(...E[j], P[j + 1][nu]);
    if (to === 1) loop.push(...S1.slice().reverse().slice(1));
    lines(ctx, [loop, ...folds], edge, edgeW * 2, true);
  }
  for (const { j, i0, i1, m, z } of runs) {
    const a = P[j], b = P[j + 1];
    ctx.beginPath();
    ctx.moveTo(a[i0][0], a[i0][1]);
    if (j === 0) for (let i = i0 * 3 + 1; i <= i1 * 3; i++) ctx.lineTo(S0[i][0], S0[i][1]);
    else for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(a[i][0], a[i][1]);
    if (i1 === nu) for (const p of E[j]) ctx.lineTo(p[0], p[1]);
    const last = j === nv - 1;
    if (last) for (let i = i1 * 3; i >= i0 * 3; i--) ctx.lineTo(S1[i][0], S1[i][1]);
    else for (let i = i1; i >= i0; i--) {
      // となりの 帯の 下へ すこし もぐらせる（さかいめに 白い すきまを 出さない）
      const wx = b[i][0] - a[i][0], wy = b[i][1] - a[i][1];
      const e = i === nu ? 0 : 0.4 / (Math.hypot(wx, wy) || 1); // ふちの 先は のばさない（とがった 先が 2つの かどに なる）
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
        if ((i - i0) % 3 && i < i1) continue; // 色の だんは 3つに 1つで じゅうぶん なめらか（はやい）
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

// 花の むき（axis）に あわせた 3つの 方向。返す F(半径, 高さ, まわりの 角度, よこの ずれ) → 画面の [x, y, z]
function flowerFrame(cx, cy, axis, up = [0, -1, 0]) {
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const A = norm(axis);
  const E1 = norm(cross(up, A));
  const E2 = cross(A, E1);
  return (r, h, phi, side = 0) => {
    const c = Math.cos(phi), s = Math.sin(phi);
    const a = c * r - s * side, b = s * r + c * side;
    return [cx + A[0] * h + E1[0] * a + E2[0] * b, cy + A[1] * h + E1[1] * a + E2[1] * b, A[2] * h + E1[2] * a + E2[2] * b];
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
// ---------- は 1まい ----------
// spine = まんなかの 線（つけね → 先）、w = はば、up・down = 線の 左右の はばの わりあい（かたほうを せまく すると 横を むいた はに なる）。
// teeth・depth・even = ふちの ぎざぎざ（かず・ふかさ・ふぞろい）、corners = [[いち 0〜1, がわ -1/1, 出かた], …] あさい かど、pos = いちばん ひろい 所、fat・slim = つけねがわ・先がわの ほそり、
// tone = [光の がわ, ふつう, かげの がわ]、root = つけねに かさねる 色（[色, どこまで]）、turn = つけねの ほうから 色が かわって いる は { at（まんなかの 脈で とどく ところ）, reach（左右の、脈の あいだごとの [とどく はば, たにの ふかさ, 先の かたより]。はばが 1 いじょう = ふちまで）, streaks（脈に そって のびる ほそい あか [何本めの 脈, がわ, どこから, どこまで, 太さ]）, tone, vein・edge（つけね→先の 色） }、dark = かげの 色、vein = 脈の 色、puff = 脈の あいだの ふくらみの あかるさ、
// ang = よこの 脈が 先へ ながれる ぐあい、wave = ふちの うねり、lite = これより せまい はは 細かい 脈を はぶく、vEnd = 脈の 先が とどく いちばん 先（1 より 小さく すると、かげも 先で かどに なって、大きな はの 先から はみでない）、skip = つけねから 何本めまでの 脈を はぶくか（ほかの はの 下に かくれる ところ）、neck = つけねを ほそい えに する（1 = しない、小さいほど ほそい）、map = さいごに 点を うごかす（ななめに たおした 花の 面に のせる とき）
function blade(ctx, spine, w, { teeth = 0, depth = 0.1, even = 1, corners = [], pos = 0.42, fat = 0.8, slim = 1.1, up = 1, down = 1, tone, dark = '18,44,20', edge, edgeW = 0.45, vein, veinW = 0.36, midW = 0.85, veins = 6, puff = 'rgba(240,250,222,0.16)', root = null, turn = null, ang = 1, wave = 0.02, neck = 1, lite = 13.5, skip = 0, vEnd = 1, net = null, seed = 1, map = null }) {
  const q = seeded(seed * 977 + 13);
  const small = w < lite; // 小さい はは 細かい 脈を はぶく（見えない ものに 時間を かけない）
  const N = small ? 14 : 24;
  const c = resample(spine, N + 1);
  const nor = c.map((_, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const [f1, f2] = [q() * 6, q() * 6];
  const prof = (t, sg) => {
    let h = t < pos ? Math.sin(((t / pos) * PI) / 2) ** fat : Math.sin((((1 - t) / (1 - pos)) * PI) / 2) ** slim;
    for (const [at0, side, k] of corners) if (side === sg) h *= 1 + k * (t < at0 ? clamp(1 - (at0 - t) / 0.16) : clamp(1 - (t - at0) / 0.05) - 0.45 * clamp(1 - Math.abs(t - at0 - 0.11) / 0.1));
    if (neck < 1) h *= neck + (1 - neck) * (0.5 - 0.5 * Math.cos(PI * clamp((t - 0.06) / 0.24)));
    return h * (1 + wave * Math.sin(t * 13 + (sg > 0 ? f1 : f2)));
  };
  // t = つけね→先、v = -1〜1（左右の ふち）
  const at = (t, v) => {
    const x = clamp(t) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const f = x - i;
    const h = -v * (w / 2) * prof(clamp(t), v < 0 ? -1 : 1) * (v < 0 ? up : down);
    const p = [c[i][0] + (c[i + 1][0] - c[i][0]) * f + nor[i][0] * h, c[i][1] + (c[i + 1][1] - c[i][1]) * f + nor[i][1] * h];
    return map ? map(p) : p;
  };
  const side = (sg) => {
    const out = [];
    if (teeth) {
      for (let k = 0; k < teeth; k++) {
        const t0 = 0.08 + ((k + (q() - 0.5) * 0.3 * even) / teeth) * 0.88;
        const d = depth * (1 + (q() - 0.5) * 0.6 * even);
        // 歯は 先の ほうへ かたむき、外がわが まるく ふくらむ
        out.push([...at(t0, sg * (1 - d)), 1], at(t0 + 0.42 / teeth, sg * (1 - d * 0.12)), [...at(t0 + 0.74 / teeth, sg * (1 + d * 0.2)), 1]);
      }
      return out;
    }
    const ts = Array.from({ length: small ? 8 : 12 }, (_, i, n = small ? 9 : 13) => (i + 1) / n);
    for (const [t0, sd] of corners) if (sd === sg) ts.push(t0);
    ts.sort((a, b) => a - b);
    for (const t of ts) out.push(corners.some(([t0, sd]) => sd === sg && t0 === t) ? [...at(t, sg), 1] : at(t, sg));
    return out;
  };
  const out = [[...at(0, 0), 1], at(0.03, -1), ...side(-1), [...at(1, 0), 1], ...side(1).reverse(), at(0.03, 1)];
  // 光は 左上から: 左上を むいた がわを あかるく
  const [l0, r0] = [at(0.45, -1), at(0.45, 1)];
  const lit = l0[0] * 0.55 + l0[1] * 0.83 <= r0[0] * 0.55 + r0[1] * 0.83 ? -1 : 1;
  const [p0, p1] = lit < 0 ? [l0, r0] : [r0, l0];
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], tone), edge, edgeW);
  const [b0, b1] = [at(0, 0), at(1, 0)];
  const along2 = (stops, from, to) => lgrad(ctx, b0[0] + (b1[0] - b0[0]) * from, b0[1] + (b1[1] - b0[1]) * from, b0[0] + (b1[0] - b0[0]) * to, b0[1] + (b1[1] - b0[1]) * to, stops);
  if (turn) {
    // あかは つけねから まんなかの 脈に そって のび、よこの 脈と 脈の あいだを 舌の ように ふちへ しみだす。
    // 舌は 長さ・たに・かたむきを 1つずつ かえ、先を まるく する（同じ 三角を ならべると、のこぎりの 歯 = やぶれた あかい はが のって いる ように 見えた）。
    // すきとおる あかを みどりの はに かさねると、下の みどりが すけて いんさつの ずれに 見えた。だから すけない 色で 1まいの はとして ぬりわけ、
    // さかいめには あかと みどりの まざった こい 色を ほそく はさむ（きっぱり 切れた 線に しない）
    const d = 0.8 / (veins + 0.5);
    const on = (t, v, sg) => at(Math.min(1, t + 0.2 * ang * v ** 1.25), sg * v); // よこの 脈に そった いち
    const tongues = (sg, g) => turn.reach[sg < 0 ? 0 : 1].flatMap(([r0, dip, skew = 0.5], i) => {
      const t = 0.06 + i * d, r = r0 + g;
      if (r0 >= 1) return [on(t, 1.06, sg), on(t + d * 0.5, 1.06, sg), on(t + d * (0.8 + g), 0.86, sg)];
      return [on(t, dip + g, sg), on(t + d * (skew - 0.3), r * 0.86, sg), on(t + d * (skew - 0.08), r, sg), on(t + d * (skew + 0.16), r * 0.97, sg), on(t + d * (skew + 0.36), r * 0.78, sg)];
    });
    // よこの 脈に そって みどりの 中へ のびる ほそい あか（何本か だけ。ぬった さかいめが 切りぬきに 見えない ように する）
    const streaks = turn.streaks.map(([i, sg, v0, v1, w0]) => {
      const t = 0.06 + i * d + (sg > 0 ? 0.02 : 0), vs = [0, 0.3, 0.6, 0.85].map((k) => [v0 + (v1 - v0) * k, w0 * (1 - k)]);
      return [...vs.map(([v, h]) => on(t - h, v, sg)), [...on(t, v1, sg), 1], ...vs.map(([v, h]) => on(t + h, v, sg)).reverse()];
    });
    within(ctx, out, () => {
      const red = (g) => [[...at(0, 0), 1], ...tongues(-1, g), at(turn.at + g, 0), ...tongues(1, g).reverse()];
      // さかいめの 帯は 2だん（外は うすく、内は こく）。はばは 1.5 くらい
      for (const [w, ink] of [[3, 'rgba(98,52,34,0.26)'], [1.5, 'rgba(110,34,32,0.5)']]) shape(ctx, red(0), null, ink, w);
      const fill = lgrad(ctx, p0[0], p0[1], p1[0], p1[1], turn.tone);
      for (const l of streaks) shape(ctx, l, 'rgba(204,40,44,0.95)', 'rgba(104,34,32,0.35)', 0.4);
      shape(ctx, red(0), fill);
    });
    shape(ctx, out, null, along2(turn.edge, 0, 1), edgeW);
  }
  // 中の かげと 脈は ふちの 手前で とめる（切りぬかずに 描くので はやい）
  const rim = teeth ? 1 - depth * 0.9 : 0.95;
  const half = [];
  for (let i = 0; i <= 10; i++) half.push(i === 10 && vEnd < 1 ? [...at(1, 0), 1] : at(i / 10, 0));
  for (let i = 10; i >= 0; i--) half.push(at(i / 10, -lit * rim));
  shape(ctx, half, `rgba(${dark},0.17)`);
  if (root) shape(ctx, out, along2([root[0], root[0].replace(/[\d.]+\)$/, '0)')], 0, root[1]));
  const vs = [], puffs = [], fine = [];
  const T = (i) => 0.06 + (i / (veins + 0.5)) * 0.8;
  const V = (t, sg) => [at(t, 0), at(t + 0.05 * ang, sg * 0.3), at(Math.min(vEnd, t + 0.11 * ang), sg * 0.64), at(Math.min(vEnd, t + 0.19 * ang), sg * (rim - 0.03))];
  for (let i = skip; i <= veins; i++) {
    for (const sg of [-1, 1]) {
      const t = T(i) + (q() - 0.5) * 0.03 + (sg > 0 ? 0.02 : 0);
      vs.push(V(t, sg));
      const d = 0.8 / veins; // となりの 脈までの あいだ
      puffs.push([at(t + d * 0.45, sg * 0.1), at(t + 0.06 * ang + d * 0.25, sg * 0.42), at(t + 0.16 * ang + d * 0.2, sg * 0.84), at(t + 0.14 * ang + d * 0.62, sg * 0.8), at(t + 0.06 * ang + d * 0.7, sg * 0.4)]);
      // 脈と 脈を つなぐ 細い あみめ
      if (net && w > 16) for (const k of [0.38, 0.7]) { const m = t + 0.18 * ang * k ** 1.3; fine.push([at(m, sg * k), at(m + d * 0.4, sg * (k + 0.06)), at(m + d * 0.94, sg * (k - 0.01 + q() * 0.06))]); }
    }
  }
  if (!small) polys(ctx, puffs, puff);
  const k = Math.min(1, w / 24);
  if (!small) lines(ctx, vs.slice(0, Math.round(veins * 0.75 - skip) * 2).map((l) => l.slice(0, 3).map(([x, y]) => [x + 0.45 * k, y + 0.55 * k])), `rgba(${dark},0.2)`, 1.1 * k, true);
  if (fine.length) lines(ctx, fine, net, veinW * 0.6, true);
  // 色の かわる はの 脈は、こい あかから うすい みどりへ 1本の まま すこしずつ かわる（べつの 色の 線を つぐと、はが 2まい かさなって 見える）
  const ink = turn ? along2(turn.vein, 0, 1) : vein;
  if (small) lines(ctx, vs, ink, veinW, true);
  else curves(ctx, vs, ink, veinW);
  // まんなかの 脈は つけねで ふとく、先へ なめらかに ほそく なる（かげも 同じ 形。まるい はしの 線で 引くと、とちゅうで 切れて 見える）
  const rib = (k0, k1, wide, dx = 0, dy = 0) => {
    const side = (sg) => Array.from({ length: 12 }, (_, i) => {
      const t = k0 + ((k1 - k0) * i) / 11;
      const m = Math.round(t * N * 0.98);
      const h = sg * midW * wide * (0.72 * (1 - t) ** 0.9 + 0.1);
      const pt = [c[m][0] + nor[m][0] * h, c[m][1] + nor[m][1] * h];
      const r = map ? map(pt) : pt;
      return [r[0] + dx * (1 - t * 0.7), r[1] + dy * (1 - t * 0.7)];
    });
    return [...side(1), ...side(-1).reverse()];
  };
  polys(ctx, [rib(0, 1, 1.35, 0.4, 0.5)], `rgba(${dark},0.3)`);
  polys(ctx, [rib(0, 1, 1)], ink);
  return { out, at };
}

// ---------- シクラメン ----------
// 花びら 1まい: 花の 口（下むき）の ふちから いちど 外へ 出て、すぐ うらがえって 上へ のびる。先へ むかって すこし ねじれる。
// 平らな 花びらを 上へ ならべると チューリップの カップに 見えるので、1まいずつ 開く 角度を かえて りんかくに すきまを あける
const CYC = [[122, 4, 62], [178, 16, 92], [220, 40, 122], [240, 88, 156], [252, 156, 196]];
// sway = Sの 字の ながれ、frill = ふちの なみの 大きさ（1まいずつ かえる。ほのおの ように 見える もと）
function cycPetal(F, L, q, { phi, k = 1, wide = 1, lean = 2.74, twist = 0.5, bend = 0.16, sway = 0, frill = 1 }) {
  const len = L * k;
  const W = L * 0.2 * wide;
  const th = (u) => 0.7 + (lean - 0.7) * clamp(u / 0.15) - bend * clamp((u - 0.45) / 0.55);
  const line = profile(len, th);
  const ph = [q() * 6, q() * 6];
  const half = (u) => (u < 0.6 ? 0.2 + 0.22 * clamp(u / 0.2) + 0.58 * Math.sin((u / 0.6) * PI / 2) ** 1.6 : Math.sqrt(Math.max(0, 1 - ((u - 0.6) / 0.4) ** 2.3)));
  const f = (u, v) => {
    const [r, h] = line(u);
    const a = th(u);
    const w = W * half(u);
    const x = w * v;
    const tw = twist * u * u * 1.2 + 0.12;
    // まんなかの すじが すこし へこみ、よこの ふちは なみうつ
    const dip = Math.abs(v) ** 1.6 * w * -0.24 + Math.sin(u * 7 + ph[0] + v * 1.4) * Math.abs(v) ** 2 * L * 0.022 * frill;
    const n = x * Math.sin(tw) + dip * Math.cos(tw);
    const s = x * Math.cos(tw) - dip * Math.sin(tw) + sway * L * 0.075 * Math.sin((u - 0.1) * PI * 1.75) * clamp((u - 0.1) / 0.3);
    const p = F(L * 0.07 + r + n * Math.cos(a), h - n * Math.sin(a), phi, s);
    return p;
  };
  const veins = [];
  for (let i = -2; i <= 2; i++) veins.push([[0.1, i / 3.2], [0.45, i / 3 + (q() - 0.5) * 0.06], [0.86 - Math.abs(i) * 0.06, i / 3.6]]);
  return { f, veins, z: f(0.55, 0)[2] };
}
// spread = ひらきぐあい（小さいほど 外へ ひろがる）、stretch = 花びらの 長さ、flame = Sの 字に ねじれる 花びらの 番号、
// cover = まんなかの 手前の 花びらが くきの まがりを かくす、hook = くきが のびて くる がわ（右 1・左 -1）と 大きさ
function cycBloom(ctx, x, y, L, { ax = -0.35, turn = 0, seed = 1, root, w = 2.5, spread = 2.84, stretch = 1, flame = [], cover = false, hook = ax < 0 ? 1 : -1 }) {
  const q = seeded(seed * 71 + 5);
  const F = flowerFrame(x, y, [ax, 0.93, 0.26], [0, 0, 1]);
  const list = [];
  for (let i = 0; i < 5; i++) {
    const s = flame.includes(i);
    list.push(cycPetal(F, L * stretch, q, {
      phi: turn + ((i + 0.5) / 5) * TAU + (q() - 0.5) * 0.2,
      k: 0.88 + q() * 0.24, wide: (0.84 + q() * 0.34) / stretch ** 0.5, lean: spread + (q() - 0.5) * 0.24, twist: s ? 1.25 : 0.25 + q() * 0.5, bend: q() * 0.3 - 0.04,
      sway: s ? (i % 2 ? 1 : -1) : (q() - 0.5) * 0.7, frill: s ? 1.9 : 1,
    }));
  }
  list.sort((a, b) => a.z - b.z);
  // 花の つつ（花びらの つけねが あつまった みじかい まるい おわん）。花びらの まえと うしろに 描いて、つけねの かどと すきまを かくす。
  // りんかく = じくに そった 高さごとの はば ＋ 下むきの 口の だ円の 手前がわ
  const [c0, c1] = [F(0, 0, 0), F(0, L, 0)];
  const [dx, dy] = [c1[0] - c0[0], c1[1] - c0[1]];
  const dl = Math.hypot(dx, dy) / L; // じくの 見かけの 長さ（1 = 真横から）
  const C = (r, h) => [c0[0] + dx * h + (dy / dl) * r, c0[1] + dy * h - (dx / dl) * r];
  const lip = (r, h, n, from = 0, to = TAU) => Array.from({ length: n }, (_, i) => { const a = from + ((to - from) * i) / (n - (to === TAU ? 0 : 1)); return C(Math.cos(a) * r, h + Math.sin(a) * r * 0.32); });
  const wall = [[0.17, -0.11], [0.19, -0.05], [0.212, 0], [0.205, 0.05], [0.175, 0.095]];
  const cup = [...wall.map(([r, h]) => C(r, h)), ...lip(0.14, 0.125, 7, 0.35, PI - 0.35), ...wall.slice().reverse().map(([r, h]) => C(-r, h))];
  const [t0, t1] = [C(0, -0.1), C(0, 0.16)];
  shape(ctx, cup, '#8c0648');
  // つけね と 先を こまかく（つけねの おりかえしが あらいと、口の よこに かどが 出る）
  const US = [0, 0.05, 0.1, 0.15, 0.24, 0.35, 0.47, 0.59, 0.7, 0.8, 0.89, 0.96, 1];
  const petal = ({ f, veins }, far) => sheet(ctx, f, {
    nu: 12, nv: far ? 3 : 5, us: US,
    tone: (u, v, k) => {
      const c = ramp(CYC, 0.24 + 0.6 * k + 0.18 * u - (far ? 0.12 : 0));
      return mix([134, 0, 66], c, clamp((u - 0.06) / 0.3) ** 0.8); // つけね（口の まわり）は こい べに色
    },
    edge: 'rgba(126,8,66,0.85)', edgeW: 0.38, veins, vein: 'rgba(150,10,84,0.3)', veinW: 0.28,
  });
  // くき: 下から のびて、花の うしろで つえの えの ように まがり、花の つけね（がく）へ 上から はいる
  const s = Math.sign(hook), m = Math.abs(hook);
  const top = (() => { const p = F(0, -L * (cover ? 0.25 : 0.17), 0); return [p[0], p[1]]; })();
  const stem = () => {
    stalk(ctx, [root, [root[0] + (top[0] + 9 * m * s - root[0]) * 0.55, root[1] + (y - root[1]) * 0.5], [top[0] + 8.6 * m * s, y + 6], [top[0] + 7.6 * m * s, top[1] - 2.6], [top[0] + 4 * m * s, top[1] - 6.4 * m], [top[0] + 0.6 * s, top[1] - 3.6], top], [w * 1.15, w, w * 0.94, w * 0.9, w * 0.9, w * 0.95, w], ['#c88a78', '#8a4a48'], '#5c2a30', 0.4, 44);
    cycCalyx(ctx, top[0], top[1], PI / 2 + s * 0.12, 1);
  };
  // おわんの 手前: 上は 花びらに とけこみ、下の ふちに 口が のぞく
  const front = () => {
    shape(ctx, cup, lgrad(ctx, t0[0], t0[1], t1[0], t1[1], ['rgba(164,8,86,0)', 'rgba(164,8,86,0.85)', '#b00e60', '#930848', '#74022f']));
    curves(ctx, [cup.slice(2, -2)], '#66022f', 0.4);
    shape(ctx, lip(0.128, 0.118, 16), '#7a0238', '#5c022c', 0.35);
    shape(ctx, lip(0.084, 0.122, 12), '#42011f');
  };
  list.slice(0, cover ? 4 : 5).forEach((p, i) => petal(p, i < 3));
  if (cover) { stem(); petal(list[4], false); front(); }
  else { front(); stem(); }
}
// がく: くきの 先が ひろがって、先の とがった 小さな きれが 花の つけねを つつむ（見えるのは 3まい。まんなかが 手前）
function cycCalyx(ctx, x, y, ang, k) {
  const P = (pts) => place(pts, x, y, ang, k);
  const lobe = (b, len, sw) => P([[-1.4, b - 0.9], [1, b * 1.5 - 1.35], [2.8, b * 1.8 + sw * 0.5 - 0.9], [len, b * 2 + sw, 1], [2.8, b * 1.8 + sw * 0.5 + 0.9], [1, b * 1.5 + 1.35], [-1.4, b + 0.9]]);
  const [a, b] = P([[0, 3], [0, -3]]);
  const fill = lgrad(ctx, a[0], a[1], b[0], b[1], ['#a6ac6c', '#828c4e', '#5e6438']);
  for (const [c, l, sw] of [[1.2, 4.8, 0.7], [-1.2, 5.2, -0.6], [0, 5.8, 0.1]]) shape(ctx, lobe(c, l, sw), fill, '#4c3e28', 0.28);
}
// つぼみ: かさを とじた ように ねじれて まいた、先の とがった 形が 下を むいて さがる
function cycBud(ctx, x, y, L, s, root, w = 2) {
  const stem = ['#c88a78', '#8a4a48'];
  const P = (pts) => place(pts, x, y, PI / 2 + s * 0.28);
  const body = P([[0, -L * 0.17], [L * 0.22, -L * 0.25], [L * 0.5, -L * 0.2], [L * 0.8, -L * 0.1], [L, 0.2, 1], [L * 0.8, L * 0.1], [L * 0.5, L * 0.2], [L * 0.22, L * 0.24], [0, L * 0.17]]);
  const [a, b] = P([[L * 0.4, L * 0.24], [L * 0.4, -L * 0.24]]);
  shape(ctx, body, lgrad(ctx, a[0], a[1], b[0], b[1], ['#f490bc', '#d93a80', '#9a0a50']), '#7e0842', 0.4);
  within(ctx, body, () => {
    for (const k of [0, 0.3, 0.58]) {
      const l = P([[L * (k - 0.06), L * 0.26], [L * (k + 0.2), L * 0.06], [L * (k + 0.42), -L * 0.2]]);
      stroke(ctx, l, 'rgba(120,0,60,0.55)', 1);
      stroke(ctx, l.map(([p, r]) => [p - 0.5, r + 0.6]), 'rgba(255,190,216,0.55)', 0.5);
    }
  });
  stalk(ctx, [root, [root[0] + (x + 7 * s - root[0]) * 0.6, root[1] + (y - root[1]) * 0.5], [x + 7 * s, y + 5], [x + 5.6 * s, y - 3.4], [x + 2 * s, y - 4.8], [x, y]], [w * 1.1, w, w, w * 0.95, w * 0.95, w], stem, '#5c2a30', 0.4, 34);
  cycCalyx(ctx, x, y, PI / 2 + s * 0.28, 0.85);
}
// は: ハートがた。ex = つけね→先の むき（長さこみ）、ey = よこの むき（はば こみ）。ななめに ねた はは ex・ey を みじかく する だけで よい。
// 銀色の 帯は ハートの りんかくに そった わ。ふちは ぎざぎざで、脈の ところで みどりに 切れる（ぬりえの 線の ように なめらかに しない）
function cycLeaf(ctx, x, y, ex, ey, { seed = 1, far = 0 } = {}) {
  const q = seeded(seed * 53 + 9);
  const P = (a, b) => [x + ex[0] * a + ey[0] * b, y + ex[1] * a + ey[1] * b];
  // ハートの ふち（角度 → 長さ）。0 = 先、±PI = つけねの くぼみ
  const R = (t) => {
    const a = Math.abs(t);
    const tip = 0.68 + 0.14 * Math.exp(-((a / 0.26) ** 2));
    const lobe = 0.68 - 0.02 * Math.sin(a * 2);
    return a < 0.6 ? tip : lobe * (1 + 0.1 * Math.exp(-(((a - 2.35) / 0.35) ** 2))) * (1 - 0.97 * clamp((a - 2.5) / (PI - 2.5)) ** 1.3);
  };
  const C = 0.3; // くぼみ（えの つく ところ）から まんなかへの きょり
  const at = (t, k) => {
    const r = R(t) * k;
    return P(C + Math.cos(t) * r * 0.98, Math.sin(t) * r * 0.82);
  };
  const out = [];
  const n = 46;
  for (let i = 0; i < n; i++) {
    const t = -PI + ((i + 0.5) / n) * TAU;
    out.push(at(t, 1 + (i % 2 ? 0.017 : -0.01) + (q() - 0.5) * 0.012));
  }
  const root = P(0, 0);
  const full = [...out, [...root, 1]];
  const up = P(0.35, -0.6), dn = P(0.35, 0.6);
  const flip = up[0] * 0.5 + up[1] < dn[0] * 0.5 + dn[1];
  const [a, b] = flip ? [up, dn] : [dn, up];
  shape(ctx, full, lgrad(ctx, a[0], a[1], b[0], b[1], far ? ['#4a7a4c', '#356440', '#254c32'] : ['#5f9656', '#3e7446', '#285236']), '#1a3a24', 0.5);
  // 銀色の 帯: 脈（7本）の あいだごとに 1まいの きれ。内と 外の ふちを ふぞろいに
  const ribs = [-2.5, -1.75, -1.1, -0.5, 0, 0.5, 1.1, 1.75, 2.5];
  const band = [];
  for (let i = 0; i < ribs.length - 1; i++) {
    const [t0, t1] = [ribs[i] + 0.05, ribs[i + 1] - 0.05];
    const o = [], u = [];
    for (let k = 0; k <= 4; k++) {
      const t = t0 + ((t1 - t0) * k) / 4;
      o.push(at(t, 0.84 - (k % 2 ? 0 : 0.045) - q() * 0.05));
      u.push(at(t, 0.44 + (k % 2 ? 0 : 0.06) + q() * 0.06));
    }
    band.push([...o, ...u.reverse()]);
  }
  polys(ctx, band, far ? 'rgba(170,196,176,0.72)' : 'rgba(204,222,206,0.86)', far ? 'rgba(170,196,176,0.35)' : 'rgba(204,222,206,0.42)', 0.9);
  // 光の はんたいがわの 半分を くらく（まんなかの 脈で おれて いる）
  const low = [];
  for (let i = 0; i <= 12; i++) low.push(at((flip ? 1 : -1) * (PI * i) / 12, 0.97));
  shape(ctx, [...low, [...root, 1]], 'rgba(12,40,24,0.17)');
  const v = ribs.map((t) => [root, P(C * 0.55 + Math.cos(t) * 0.1, Math.sin(t) * 0.12), at(t, 0.6), at(t * 0.97, 0.93)]);
  lines(ctx, v, 'rgba(24,58,34,0.4)', 0.95);
  lines(ctx, v, far ? 'rgba(150,184,140,0.5)' : 'rgba(196,218,172,0.75)', 0.42);
  lines(ctx, ribs.slice(1).flatMap((t, i) => { const m = (t + ribs[i]) / 2; return [[at(ribs[i], 0.62), at(m, 0.78), at(m, 0.93)], [at(t, 0.7), at(m, 0.78)]]; }), 'rgba(40,78,50,0.32)', 0.3);
}

const cyclamen = {
  group: 'primrose', level: 2, similar: ['violet', 'tulip'],
  box: [-73, -86, 79, 66],
  draw(ctx) {
    const G = 60;
    soilShadow(ctx, -40, 40, G + 1, 3.2);
    // きゅうこん: つちから 出て いるのは 上の 3ぶんの 1 だけ（note の「ねもとの まるい きゅうこん」）。ひくく 平たい 山で、下は じめんの 線で きえる。
    // ぜんぶの 形と ねを 描くと、じめんに ころがった いもに 見えた。えと くきは ぜんぶ まんなかの 1つの めから 出るので、
    // 山 → めの くぼみ → えと くき → 手前の ふち の じゅんに 描いて、つけねを ふちの 中へ かくす
    const cork = ['#a98a68', '#7d5f45', '#523a2b'];
    const corm = [[-19, G + 1.4, 1], [-16.6, G - 2.4], [-11.6, G - 5.4], [-6.6, G - 7.2], [0, G - 7.8], [6.4, G - 7.4], [12, G - 5], [16.4, G - 2], [19, G + 1.4, 1], [10, G + 2.9], [0, G + 3.3], [-10, G + 2.9]];
    shape(ctx, corm, rgrad(ctx, -7, G - 5, 24, cork), '#3a261a', 0.45);
    shape(ctx, ell(0, G - 6.4, 8.6, 2.5, 18), '#4a2620');
    const lip = () => {
      const near = [[-19, G + 1.4, 1], [-16.6, G - 2.2], [-11.4, G - 4.6], [-8.4, G - 5.6], [-5, G - 4.2], [-1.6, G - 3.4], [2, G - 3.9], [5.4, G - 4.4], [8.4, G - 5.6], [12, G - 4.4], [16.4, G - 1.8], [19, G + 1.4, 1], [10, G + 2.9], [0, G + 3.3], [-10, G + 2.9]];
      shape(ctx, near, rgrad(ctx, -7, G - 5, 24, cork));
      curves(ctx, [near.slice(2, 11)], 'rgba(58,38,26,0.75)', 0.4);
      // 皮の ひび: たてよこに ふぞろい
      lines(ctx, [[[-16, G], [-12, G - 0.8], [-7, G - 0.4], [-3, G - 1]], [[-11, G - 2.6], [-8, G - 2.2], [-5, G - 2.6]], [[-1, G + 1], [4, G + 0.4], [8, G + 1.1]], [[1, G - 1.4], [6, G - 2], [9.4, G - 1.4]], [[10, G - 0.2], [14, G - 0.6], [16, G]]], 'rgba(46,28,16,0.3)', 0.4);
      lines(ctx, [[[-14, G - 1.6], [-10, G - 1.6]], [[-12, G + 0.8], [-8, G + 1]], [[-4, G - 0.2], [0, G]], [[9, G + 0.4], [12.6, G + 0.4]]], 'rgba(222,190,150,0.35)', 0.5);
      // 下は つちの かげに とけこむ
      shape(ctx, near, lgrad(ctx, 0, G - 1, 0, G + 3.4, ['rgba(60,44,34,0)', 'rgba(60,44,34,0.55)']));
    };
    // えの つく ところ（きゅうこんの 上の まんなかに あつまる）
    const pet = (x, y, w = 1.9) => stalk(ctx, [[x * 0.15, G - 4], [x * 0.5, 38 + (y - 20) * 0.2], [x, y]], [w * 1.2, w, w * 0.9], ['#b87a68', '#7c4040'], '#52262a', 0.35, 14);
    const leaf = (x, y, ex, ey, seed, far = 0) => { pet(x, y); cycLeaf(ctx, x, y, ex, ey, { seed, far }); };
    // うしろの は → 花の くき → 手前の は の じゅん。上から 見た わの ように ぐるりと 外へ むく（左右を そろえない）
    leaf(-13, 19, [-10, -15], [20, -8], 1, 1);
    leaf(9, 21, [5, -16], [22, 3], 2, 1);
    leaf(-29, 27, [-21, -11], [11, -18], 3, 1);
    leaf(30, 22, [18, -11], [12, 18], 4, 1);
    cycBud(ctx, 17, -9, 17, -1, [1.6, 55.4]);
    cycBud(ctx, -20, 0, 14, 1, [-2, 55.4]);
    // 5つとも むき・ひらきぐあい・長さを かえる（同じ 花を うつした ように 見せない）
    cycBloom(ctx, -60, 7, 34, { ax: -0.44, turn: 0.75, seed: 3, root: [-5, 55.4], spread: 2.78, flame: [1], hook: 1.15 });
    cycBloom(ctx, 65, 6, 33, { ax: 0.3, turn: 0.1, seed: 9, root: [5.4, 55.4], spread: 2.7, flame: [0, 3], cover: true });
    cycBloom(ctx, -38, -24, 36, { ax: -0.2, turn: 0.55, seed: 5, root: [-3, 55.4], spread: 2.96, stretch: 1.06, flame: [3] });
    cycBloom(ctx, 45, -28, 35, { ax: 0.24, turn: 0.5, seed: 6, root: [3.6, 55.4], spread: 2.84, flame: [2] });
    cycBloom(ctx, 1, -46, 39, { ax: -0.1, turn: 1.05, seed: 7, root: [0, 55.4], w: 2.7, spread: 2.8, flame: [4] });
    const near = [[-38, 35, [-25, 1], [-4, -23], 5], [42, 31, [24, 6], [6, -24], 6], [3, 27, [4, 22], [-27, 3], 7], [-22, 32, [-15, 18], [-23, -11], 8], [27, 36, [18, 14], [-17, 17], 10]];
    for (const [x, y] of near) pet(x, y);
    lip();
    for (const [x, y, ex, ey, seed] of near) cycLeaf(ctx, x, y, ex, ey, { seed });
  },
};

// ---------- ポインセチア ----------
// あかい ところは 花びらでは なく は の なかま なので、みどりの はと まったく 同じ 形（先が とがり、ときどき あさい かど）を 同じ 道具で 描く。
// 長さを そろえて わに ならべると ハイビスカスや おりがみの かざりに 見えるので、長さ・はば・むきを 1まいずつ かえ、すきまの ある ふぞろいの ほしに する
const POI_RED = [['#ec3c36', '#d42430', '#ae1226'], ['#f04a3c', '#dc2a32', '#b81628'], ['#e2302e', '#c81c2c', '#a00e22']];
const POI_GREEN = [['#5c9a50', '#3c7a42', '#285c36'], ['#4f8c4a', '#346e3e', '#234f32'], ['#74ac58', '#4c8a48', '#33683a']];
const poiRed = (seed, o = {}) => ({ tone: POI_RED[seed % 3], dark: '92,0,20', edge: 'rgba(104,4,22,0.95)', vein: 'rgba(120,4,26,0.78)', net: 'rgba(120,4,26,0.34)', puff: 'rgba(255,150,120,0.17)', veins: 6, seed, ...o });
const poiGreen = (seed, o = {}) => ({ tone: POI_GREEN[seed % 3], dark: '10,40,20', edge: '#173c22', vein: 'rgba(196,224,160,0.72)', net: 'rgba(16,52,26,0.3)', puff: 'rgba(226,246,206,0.13)', veins: 6, seed, ...o });
// 色が かわる とちゅうの は（みどりの はが つけねから あかく なる。左右で とどきかたを かえる）
const POI_TURN = {
  at: 0.74, tone: POI_RED[0],
  reach: [[[1.1], [1.1], [0.92, 0.94, 0.44], [0.64, 0.8, 0.6], [0.7, 0.6, 0.46], [0.3, 0.5, 0.5]], [[1.1], [1.1], [0.74, 0.76, 0.56], [0.84, 0.64, 0.44], [0.4, 0.5, 0.6], [0.28, 0.26, 0.42]]],
  streaks: [[3, -1, 0.5, 0.98, 0.03], [5, -1, 0.2, 0.72, 0.026], [4, 1, 0.4, 0.95, 0.03]],
  vein: ['rgba(112,4,26,0.8)', 'rgba(112,4,26,0.8)', 'rgba(112,4,26,0.8)', 'rgba(118,16,32,0.8)', 'rgba(150,84,70,0.8)', 'rgba(190,206,150,0.75)', 'rgba(200,226,166,0.75)'],
  edge: ['#680416', '#680416', '#5e1018', '#2e3420', '#173c22'],
};
// ほし 1つ。list = [むき（度。0 = 右、90 = 下）, 長さ, はば, まがり, 'r'/'g'/'m'（あか・みどり・とちゅう）, かど]。外がわ（長い もの）から じゅんに 描く。
// fine = 脈の あいだの こまかい あみめも 描く（いちばん 手前の ほし だけ）、squash・tilt = ほしの 面の かたむき、droop = 先が 下へ たれる ぐあい
function poiStar(ctx, cx, cy, list, { squash = 1, tilt = 0, droop = 0, k = 1, seed = 1, cups = 10, cupK = 1, deep = 0.62, fine = false }) {
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const map = ([x, y]) => {
    const z = droop * (x * x + y * y);
    const py = y * squash + z;
    return [cx + (x * ct - py * st) * k, cy + (x * st + py * ct) * k];
  };
  list.forEach(([deg, len, w, bend, kind, corners = []], i) => {
    const a = (deg * PI) / 180;
    const pt = (r, s) => [Math.cos(a) * r - Math.sin(a) * s, Math.sin(a) * r + Math.cos(a) * s];
    const spine = [pt(1.2, 0), pt(len * 0.35, bend * 0.25), pt(len * 0.7, bend * 0.7), pt(len, bend * 1.3)];
    const s = seed * 31 + i;
    const base = { map, corners, pos: 0.4 + (i % 3) * 0.03, slim: 1.16 + (i % 4) * 0.05, fat: 0.86, up: 1 - (i % 5 === 2 ? 0.28 : 0), down: 1 - (i % 5 === 4 ? 0.26 : 0), ...(fine ? {} : { net: null, lite: 15.6 }), skip: len > 0.62 * list[0][1] ? 2 : 0 };
    // つけねは となりの はの かげで くらい（はりつけた ように 見えない ため）
    if (kind === 'r') blade(ctx, spine, w, poiRed(s, { ...base, root: [`rgba(96,0,18,${deep})`, 0.5] }));
    else if (kind === 'g') blade(ctx, spine, w, poiGreen(s, { ...base, root: ['rgba(10,34,18,0.6)', 0.62] }));
    else blade(ctx, spine, w, poiGreen(s, { ...base, slim: 1.05, dark: '50,16,20', net: 'rgba(60,16,22,0.26)', root: ['rgba(80,0,16,0.6)', 0.5], turn: POI_TURN }));
  });
  if (cups) poiCups(ctx, map, cups, seed, cupK);
}
// ほんとうの 花: 小さな きみどりの つぼが あつまり、口に あかい おしべ、よこに きいろい みつの うけざらが 1つずつ
// 赤い 点を つぼの 上に 2つ ならべると 目の ある 虫に 見えるので、おしべは かたよった 1つの ふさに する
function poiCups(ctx, map, n, seed, k) {
  const q = seeded(seed * 7 + 3);
  const list = [];
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt((i + 0.35) / n) * 5.6 * k;
    const a = i * 2.4 + q() * 0.4;
    list.push([Math.cos(a) * r, Math.sin(a) * r * 0.94, (1.15 + q() * 0.6) * k, a]);
  }
  list.sort((a, b) => a[1] - b[1]);
  const [mx, my] = map([0, 0]);
  shape(ctx, ell(mx + 0.3, my + 0.6, 6.6 * k, 6.2 * k, 16), 'rgba(84,0,18,0.45)');
  for (const [x, y, r, a] of list) {
    const [px, py] = map([x, y]);
    const c = Math.cos(a), s = Math.sin(a);
    shape(ctx, ell(px, py, r, r * 1.16, 10, q()), rgrad(ctx, px - r * 0.4, py - r * 0.5, r * 1.7, ['#d8e688', '#9cbc48', '#567e2c']), '#38561c', 0.24);
    // 口から 出る おしべ（先が あかと きいろ）: つぼの うちがわに よせた 小さな ふさ
    const bx = px - c * r * 0.42, by = py - s * r * 0.42 - r * 0.3;
    shape(ctx, ell(bx, by, r * 0.4, r * 0.22, 7, q() * 2), '#b8402c');
    // みつの うけざら（きいろい くちびるの 形）。花の あつまりの 外がわを むく
    const gx = px + c * r * 0.85, gy = py + s * r * 0.85;
    const g = r * (0.85 + q() * 0.3);
    shape(ctx, ell(gx, gy, g, g * 0.62, 10, a + PI / 2), '#ffd62e', '#a87408', 0.22);
    shape(ctx, ell(gx + 0.1 * k, gy + 0.1 * k, g * 0.55, g * 0.2, 8, a + PI / 2), '#dba21a');
  }
}

const poinsettia = {
  group: 'spurge', level: 2, similar: ['hibiscus', 'camellia'],
  box: [-74, -68, 74, 68],
  draw(ctx) {
    const G = 62;
    soilShadow(ctx, -20, 26, G + 2, 3);
    const stem = ['#9cbc6a', '#567c3c'];
    const S = (pts, w) => stalk(ctx, pts, w, stem, '#2c4a24', 0.45, 26);
    // はの え は 赤みを おびる
    const hang = (p, leaf0, w, seed, o = {}) => {
      stalk(ctx, [p, [(p[0] + leaf0[0][0]) / 2, (p[1] + leaf0[0][1]) / 2 - 1.2], leaf0[0]], [1.7, 1.5, 1.4], ['#c0605a', '#84323a'], '#54202a', 0.32, 10);
      blade(ctx, leaf0, w, poiGreen(seed, { root: ['rgba(10,34,18,0.3)', 0.3], ...o }));
    };
    // むこうの くきと は
    hang([27, 21], [[20, 16], [15, 9], [13, 1], [14, -7]], 11, 9);
    hang([34, 6], [[41, 0], [52, -4], [63, -5], [72, -3]], 15, 4);
    S([[23, 29], [36, 25], [50, 18]], [2.8, 2.2, 2]);
    S([[3, 51], [14, 40], [26, 24], [36, 0], [42, -26]], [3.8, 3.4, 3, 2.8, 2.6]);
    poiStar(ctx, 53, 17, [
      [-20, 20, 9, 2, 'g'], [70, 21, 10, -2, 'g'], [20, 22, 10, 1, 'g'],
      [-60, 15, 7.4, 1, 'r'], [8, 17, 8, -1, 'r'], [48, 16, 7.6, 1, 'r'], [110, 14, 7, 1, 'r'], [165, 12, 6.6, -1, 'r'], [215, 13, 6.6, 1, 'r'], [-15, 11, 5.6, 0, 'r'], [80, 9, 5, 0, 'r'], [260, 10, 5, 0, 'r'],
    ], { squash: 0.76, tilt: 0.35, seed: 3, cups: 6, cupK: 0.52, deep: 0.4 });
    poiStar(ctx, 42, -35, [
      [30, 31, 15, 3, 'g', [[0.42, 1, 0.24]]], [100, 30, 14, -3, 'g'], [200, 26, 13, 2, 'g'],
      [-88, 29, 13, 2, 'r'], [-42, 28, 13.4, -2, 'r', [[0.4, -1, 0.2]]], [6, 30, 13, 2, 'r'], [58, 26, 12, 2, 'r'], [118, 25, 12, -2, 'r'], [168, 26, 12.6, 2, 'r'], [226, 27, 12, -2, 'r'],
      [-64, 19, 9, 1, 'r'], [-14, 18, 8.6, -1, 'r'], [84, 17, 8.4, 1, 'r'], [146, 16, 8, 1, 'r'], [250, 17, 8, 1, 'r'], [32, 12, 6, 0, 'r'], [200, 11, 5.6, 0, 'r'],
    ], { squash: 0.86, tilt: 0.2, droop: 0.002, seed: 2, cups: 9, cupK: 0.74, deep: 0.5 });
    // 手前の くき（はの えは くきの うしろから 出る。くきの 上に のせると まるい はしが 見えて、はりつけた ように なる）
    hang([4, 50], [[14, 46], [27, 43], [40, 44], [52, 51]], 18, 7, { corners: [[0.38, -1, 0.22]] });
    hang([0, 38], [[-12, 42], [-24, 46], [-36, 49], [-46, 58]], 18, 8);
    ground(ctx, this.box, G, () => {
      const main = S([[2, G + 6], [3.4, 52], [0, 34], [-12, 8]], [5.4, 4.6, 3.7, 3.2]);
      // ねもとは すこし 木の ように ちゃいろく、はの おちた あとが のこる（ポインセチアは くさでは なく 小さな き）
      shape(ctx, main.outline, lgrad(ctx, 0, G, 0, 42, ['rgba(140,112,72,0.85)', 'rgba(140,112,72,0)']));
      lines(ctx, [[[0.6, 57], [2.6, 57.8], [5, 57.2]], [[-1.4, 41], [0.6, 41.7], [2.6, 41]], [[-6.6, 21], [-4.4, 22.2], [-2.6, 21.8]]], 'rgba(60,64,30,0.6)', 0.5);
    });
    poiStar(ctx, -20, -12, [
      [14, 45, 20, 4, 'g'], [62, 47, 21, -4, 'g', [[0.42, 1, 0.22]]], [106, 45, 20, 4, 'g'], [158, 47, 21, 3, 'g', [[0.4, -1, 0.22]]], [205, 48, 19, -3, 'g'], [-60, 40, 17, 3, 'g'],
      [134, 53, 25, -3, 'm'],
      [-96, 42, 18, 3, 'r'], [-34, 40, 18, 3, 'r', [[0.4, 1, 0.2]]], [36, 41, 19, -3, 'r'], [82, 39, 18, 3, 'r', [[0.42, -1, 0.2]]], [180, 43, 19, -2, 'r'], [228, 41, 18, 3, 'r', [[0.38, 1, 0.22]]],
      [-66, 33, 15, -2, 'r'], [2, 34, 15.4, 2, 'r'], [58, 29, 14, 2, 'r'], [112, 31, 15, -2, 'r'], [156, 28, 13.6, 2, 'r'], [204, 30, 14, -2, 'r'],
      [-118, 24, 11, 1, 'r'], [-16, 22, 10, -1, 'r'], [30, 18, 8.6, 1, 'r'], [92, 20, 9.4, 1, 'r'], [176, 17, 8, 1, 'r'], [-60, 16, 7.4, 0, 'r'],
    ], { squash: 0.94, tilt: -0.1, seed: 1, cups: 14, fine: true });
  },
};

// ---------- キキョウ ----------
// 花は 1まいに つながった ひろい つりがねで、ふちだけ 5つに わかれる（5まいの 花びらを ならべると べつの 花に なる）。
// だから まんなかから ふちまで 1つの まがった 面で ぬり、ふちの 長さだけを ほしの 形に かえる
const KIK = [[58, 48, 140], [84, 76, 176], [112, 104, 204], [146, 140, 226], [190, 186, 244]];
function kikyoBloom(ctx, x, y, L, { axis, spin = 0, open = 1.35, flare = 0.2, seed = 1 }) {
  const q = seeded(seed * 37 + 11);
  // 面の つぎめ（a = ±PI）は いつも 花びらの まんなかの こい すじの 下に かくす。花の まわしかたは spin で かえる
  const rot = PI;
  const F = flowerFrame(x, y, axis, [Math.sin(spin), -Math.cos(spin), 0]);
  // つりがねの たての 線: つけねは つつ、そこから ひらき、先は すこし そりかえる
  // 表は 1 より すこし 先まで 作る（1で 止めると、長めの 花びらの 先が まっすぐ 切れた ように なる）
  const MAX = 1.14;
  const line = profile(L * MAX, (t, u = t * MAX) => 0.5 + (open - 0.5) * clamp(u / 0.5) ** 0.8 + flare * clamp((u - 0.5) / 0.5) ** 1.2);
  const long = Array.from({ length: 5 }, () => 0.97 + q() * 0.07);
  const curl = Array.from({ length: 5 }, () => (q() - 0.35) * 0.1);
  const ph = q() * 6;
  const lobe = (a) => {
    const t = (((a - rot) / TAU) * 5 + 50) % 5;
    const i = Math.round(t) % 5;
    return [i, Math.abs(t - Math.round(t)) * 2, t - Math.round(t)]; // [何ばんめ, 0 = 先 〜 1 = 切れこみ, 左右]
  };
  const f = (u, v) => {
    const a = v * PI;
    const [i, s] = lobe(a);
    // 花びらの 先は 1つの とがった 点、切れこみは かどの ない まるい V
    const cut = s > 0.8 ? s - (s - 0.8) ** 2 / 0.4 : s;
    const R = (long[i] + (0.6 - long[i]) * (cut / 0.9) ** 1.04 + 0.03 * Math.max(0, 1 - s / 0.3) ** 1.4) * u;
    const [r, h] = line(R / MAX);
    // 先の まんなかに おりめ（すじ）が とおり、切れこみの ところは うしろへ さがる
    const lift = u * u * L * (0.05 * Math.cos(s * PI) + curl[i] * (1 - s)) + u ** 4 * clamp(s * 4) * L * 0.014 * Math.sin(a * 11 + ph);
    return F(r, h + lift, a);
  };
  // すじ: つけねから 出て、先へ いくほど まんなかへ よる（花びら 1まいに つき 7本）。あいだに 細い えだわかれ
  const path = (i, d, pull, u0, u1) => Array.from({ length: 7 }, (_, k) => { const u = u0 + ((u1 - u0) * k) / 6; return [u, (rot + (i / 5) * TAU) / PI + d * (1 - pull * u ** 2.6)]; });
  const veins = [], fine = [];
  for (let i = 0; i < 5; i++) {
    veins.push(path(i, 0, 0, 0.1, 0.98));
    for (const sg of [-1, 1]) for (const [d, pull, u1] of [[0.058, 0.62, 0.93], [0.114, 0.5, 0.86], [0.168, 0.3, 0.8]]) {
      veins.push(path(i, sg * d, pull, 0.13, u1 + q() * 0.05));
      for (let k = 0; k < 3; k++) {
        const u = 0.32 + k * 0.19 + q() * 0.1;
        const at = (uu, dd) => [uu, (rot + (i / 5) * TAU) / PI + sg * dd * (1 - pull * uu ** 2.6)];
        fine.push([at(u, d - 0.056), at(u + 0.05, d - 0.032), at(u + 0.12, d - 0.002)]);
      }
    }
  }
  const o = {
    nu: 11, ease: 1.15, rim: false,
    tone: (u, v, k, back) => {
      const s = lobe(v * PI)[1];
      const c = ramp(KIK, 0.08 + 0.72 * k + 0.16 * u - 0.08 * s * u);
      // うらは すこし 白っぽい。うちがわは まんなかが うすく、いちばん 奥は かげ
      return back ? mix(c, [168, 166, 220], 0.4) : mix(mix(c, [206, 206, 240], 0.75 * clamp(1 - (u - 0.05) / 0.36)), [92, 88, 160], 0.6 * clamp(1 - u / 0.12));
    },
  };
  // 花びら 1まいを 6つの 帯に わける（先と 切れこみが かならず 帯の さかいに くる → 先が 切れた ように ならない）
  sheet(ctx, f, { ...o, nv: 30 });
  const show = (list) => list.map((l) => l.map(([a, b]) => f(a, b)));
  lines(ctx, show(fine), 'rgba(52,34,140,0.38)', 0.26, true);
  curves(ctx, show(veins), 'rgba(50,30,138,0.7)', 0.46);
  lines(ctx, [Array.from({ length: 91 }, (_, j) => f(1, -1 + j / 45))], 'rgba(48,34,124,0.95)', 0.5);
  return F;
}
// 横から 見た 花。つながった ふくらみ（がくから 半分まで）と、外へ そる 5つの 先を、見せたい むきに きめて 描く。
// 面を 計算で まわすと、真横を むいた 先が 細い とげに 見えて、つりがねだと わからなかった ため。
// 点は [じくに そった 高さ, 左右]。手前の 3まい（そとがわ・白っぽい）の うしろに、むこうの 2まい（うちがわ・こい）が のぞく
function kikyoBell(ctx, x, y, ang, L) {
  const P = (pts) => place(pts.map(([a, b, c]) => (c ? [a * L, b * L, 1] : [a * L, b * L])), x, y, ang);
  const across = (h, stops) => { const [a, b] = P([[h, -0.6], [h - 0.1, 0.6]]); return lgrad(ctx, a[0], a[1], b[0], b[1], stops); };
  const edge = 'rgba(48,34,124,0.95)';
  // むこうの 2まい
  const farL = [0.74, -0.24], farR = [0.72, 0.36];
  shape(ctx, P([[0.42, -0.3], [0.62, -0.36], [0.88, -0.43], [1.09, -0.34, 1], [0.97, -0.17], [0.8, -0.02], [0.75, 0.07], [0.81, 0.17], [0.92, 0.33], [1.0, 0.53, 1], [0.84, 0.56], [0.62, 0.5], [0.4, 0.36]]), across(0.8, ['#7f78cc', '#645cba', '#5148a0']), edge, 0.5);
  const inner = [[farL, [1.09, -0.34]], [farR, [1.0, 0.53]]];
  curves(ctx, inner.map(([m, t]) => P([[0.45, m[1] * 0.7], m, t])), 'rgba(40,24,120,0.85)', 0.55);
  curves(ctx, inner.flatMap(([m, t]) => [-0.12, 0.1].map((d) => P([[0.45, m[1] * 0.7 + d * 0.8], [m[0], m[1] + d], [t[0] - 0.03 - Math.abs(d) * 0.75, t[1] + d * 0.35 - (t[1] - m[1]) * Math.abs(d)]]))), 'rgba(40,24,120,0.5)', 0.32);
  // 口の おくは くらい（ふかい つりがね）
  const [d0, d1] = P([[0.6, 0], [0.88, 0]]);
  shape(ctx, P([[0.42, -0.3], [0.62, -0.36], [0.88, -0.42], [0.95, -0.17], [0.8, -0.02], [0.75, 0.07], [0.81, 0.17], [0.9, 0.33], [0.84, 0.55], [0.62, 0.49], [0.4, 0.36]]), lgrad(ctx, d0[0], d0[1], d1[0], d1[1], ['rgba(34,22,96,0.7)', 'rgba(34,22,96,0)']));
  // 手前: まるい そこ → ふくらんだ かべ → なみうつ 口 → 3つの 先
  const out = P([[-0.02, -0.08], [0.03, -0.2], [0.13, -0.315], [0.27, -0.385], [0.41, -0.435], [0.54, -0.52], [0.67, -0.625], [0.83, -0.7, 1], [0.81, -0.5], [0.73, -0.33], [0.61, -0.225], [0.57, -0.175], [0.6, -0.12], [0.7, -0.07], [0.83, 0.01], [0.95, 0.12, 1], [0.84, 0.21], [0.7, 0.27], [0.595, 0.3], [0.56, 0.345], [0.595, 0.395], [0.7, 0.49], [0.77, 0.66], [0.77, 0.87, 1], [0.61, 0.75], [0.46, 0.58], [0.34, 0.445], [0.2, 0.355], [0.08, 0.24], [-0.01, 0.09]]);
  shape(ctx, out, across(0.4, ['#c3beee', '#a49ee2', '#847cce', '#685eb8']), edge, 0.55);
  const tips = [[[0.4, -0.31], [0.62, -0.42], [0.83, -0.7]], [[0.4, 0.05], [0.62, 0.075], [0.95, 0.12]], [[0.39, 0.34], [0.58, 0.51], [0.77, 0.87]]];
  within(ctx, out, () => {
    // 花びら 1まいずつ、すじの 右がわは すこし くらい（すじで おれた めん）
    polys(ctx, [
      P([[0.02, 0.0], [0.2, -0.24], ...tips[0], [0.81, -0.5], [0.61, -0.225], [0.5, -0.16], [0.25, -0.12]]),
      P([[0.02, 0.02], [0.2, 0.04], ...tips[1], [0.7, 0.27], [0.55, 0.35], [0.3, 0.22]]),
      P([[0.02, 0.06], [0.2, 0.25], ...tips[2], [0.61, 0.75], [0.3, 0.5], [0.0, 0.2]]),
    ], 'rgba(60,46,150,0.2)');
    // つけねは 白っぽく、先は こい
    const [g0, g1] = P([[0, 0], [0.32, 0]]);
    shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['rgba(222,224,244,0.6)', 'rgba(222,224,244,0)']));
    const side = [];
    tips.forEach(([a, m, t], i) => {
      const w = [0.8, 1, 0.75][i];
      for (const d of [-0.19, -0.13, -0.065, 0.065, 0.13, 0.19]) {
        const e = Math.abs(d);
        side.push(P([[0.03, a[1] * 0.25 + d * 0.3], [0.2, a[1] * 0.74 + d * 0.72 * w], [a[0], a[1] + d * w], [m[0] - e * 0.3, m[1] + d * 0.72 * w], [t[0] - (t[0] - m[0]) * (0.12 + e * 3.4), t[1] - (t[1] - m[1]) * (0.12 + e * 3.4) + d * 0.32 * w]]));
      }
    });
    curves(ctx, side, 'rgba(56,38,146,0.45)', 0.32);
    const mid = tips.map(([a, m, t]) => [[0.0, a[1] * 0.2], [0.2, a[1] * 0.76], a, m, t]);
    curves(ctx, mid.map((l) => P(l.map(([a, b]) => [a, b - 0.018]))), 'rgba(236,234,255,0.5)', 0.5);
    curves(ctx, mid.map(P), 'rgba(50,30,138,0.9)', 0.75);
  });
}
// 花の まんなか（さいて しばらく たった 花）: めしべの 先が 5つに ひらいて そり、おしべは しおれて ねて いる
function kikyoHeart(ctx, F, L, rot) {
  const p = (r, h, a) => F(r * L, h * L, a);
  // しおれた おしべは 花びらの つけねに ねて、ゆるく まがり、先に しなびた やくが のこる（長さと まがりを 1本ずつ かえる。
  // 同じ 太さの まっすぐな 線だと、おれた マッチぼうに 見えた）
  for (let i = 0; i < 5; i++) {
    const a = rot + ((i + 0.5) / 5) * TAU + [0.05, -0.12, 0.1, 0, -0.06][i];
    const l = [0.27, 0.22, 0.25, 0.2, 0.28][i], b = [0.34, -0.3, 0.26, 0.38, -0.32][i];
    const c = [p(0.03, 0.14, a), p(l * 0.45, 0.19, a - b * 0.2), p(l * 0.78, 0.23, a + b * 0.35), p(l, 0.25, a + b)];
    stalk(ctx, c, [1.5, 1.1, 0.7, 0.5], ['#efe6c0', '#cdb988'], 'rgba(96,78,70,0.8)', 0.22, 10);
    const an = Math.atan2(c[3][1] - c[2][1], c[3][0] - c[2][0]);
    shape(ctx, place([[-1.1, -0.35], [0.4, -0.62], [1.7, -0.25], [1.8, 0.2], [0.4, 0.5], [-1.1, 0.35]], c[3][0], c[3][1], an), '#d9bf7c', '#8a6c40', 0.22);
  }
  const [b, t] = [p(0, 0.12, 0), p(0, 0.38, 0)];
  stroke(ctx, [b, t], '#5c549c', 2.2);
  stroke(ctx, [b, t], '#d3d4ec', 1.6);
  // めしべの 先: 5つの みじかい きれが ほしの ように そろって ひらき、先が まるく うしろへ まく
  const S = [];
  for (let i = 0; i < 5; i++) {
    const a = rot + ((i + 0.5) / 5) * TAU;
    S.push(p(0.05, 0.42, a - 0.42), p(0.1, 0.43, a - 0.2), p(0.122, 0.4, a), p(0.1, 0.43, a + 0.2), p(0.05, 0.42, a + 0.42), p(0.034, 0.42, a + TAU / 10));
  }
  shape(ctx, S, '#f3f3fb', 'rgba(84,76,150,0.9)', 0.3);
  lines(ctx, Array.from({ length: 5 }, (_, i) => { const a = rot + ((i + 0.5) / 5) * TAU; return [p(0.02, 0.42, a), p(0.095, 0.43, a)]; }), 'rgba(120,114,176,0.6)', 0.25);
}
// ふうせんの つぼみ: 5つの 平たい めんが すじ（ぬいめ）で つながった ふくろ。いちばん ふくらむ「かた」が 上の ほうに あり、
// そこから 5つの めんが 平たく あわさって ひくい 5かくの やねに なる。真横から 描くと イチジクや タマネギに 見えるので、
// ぐっと 上から 見せて（look 0.6〜0.8）、5本の ぬいめが ほしの ように 先の 1点に あつまる ところ（ほかの つぼみや 実には ない 形）を 手前に 出す。
// つけねは ほそく すぼめず（しずくの 形 = イチジク）、すぐ まるく ふくらませ、色は さいた 花と 同じ あかるさに する。
// (x, y) = つけね、ang = むき、W・H = はば・高さ、turn = どの めんが 手前か、look = 上から 見る 角度、tone = [あかるい, ふつう, くらい]、root = つけねの 色
function kikyoBud(ctx, x, y, ang, W, H, { turn = 0.3, look = 0.42, tone, seam, root = null }) {
  const P = (pts) => place(pts, x, y, ang);
  const [cl, sl] = [Math.cos(look), Math.sin(look)];
  const R = (h) => (W / 2) * (h < 0.62 ? 0.24 + 0.76 * Math.sin((h / 0.62) * (PI / 2)) ** 0.62 : h < 0.7 ? 1 - 0.07 * ((h - 0.62) / 0.08) ** 2 : 0.93 * clamp((1 - h) / 0.3) ** 1.08);
  // 5かくの きりくち: かど（ぬいめ）で 出て、めんの まんなかは へこむ
  const pent = (a) => { const s = Math.abs((((a - turn) / TAU) * 5 + 50.5) % 1 - 0.5) * 2; return 0.88 + 0.12 * (1 - s) ** 1.1; };
  const pt = (h, a) => { const r = R(h) * pent(a); return [H * h * cl - Math.cos(a) * r * sl, Math.sin(a) * r]; };
  const seen = (h, a) => H * Math.cos(a) * cl - ((R(Math.min(1, h + 0.01)) - R(Math.max(0, h - 0.01))) / 0.02) * sl > 0; // 面が こちらを むいて いるか
  const hs = [0, 0.05, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.68, 0.74, 0.8, 0.87, 0.94, 1];
  // りんかく = ぜんぶの 点を つつむ 形（むこうの かたも りんかくに なる）
  const all = [];
  for (let k = 0; k < 40; k++) for (const h of hs) all.push(pt(h, (k / 40) * TAU));
  all.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const half = (list) => { const o = []; for (const p of list) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } return o.slice(0, -1); };
  const out = P(resample([...half(all), ...half(all.slice().reverse())], 40).slice(0, -1));
  const [g0, g1] = P([[H * 0.7, -W * 0.5], [H * 0.3, W * 0.5]]);
  const ink = (k) => `rgba(${seam.slice(5, -3)},${k})`;
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], tone), seam, 0.5);
  within(ctx, out, () => {
    const seams = Array.from({ length: 5 }, (_, i) => { const a = turn + (i / 5) * TAU; return Math.atan2(Math.sin(a), Math.cos(a)); });
    const line = (a) => hs.filter((h) => seen(h, a)).map((h) => pt(h, a));
    // めんごとの あかるさ（左上を むいた めんが あかるい）。むこうの めん → 手前の めん
    const faces = seams.map((a) => [a, a + TAU / 10, a + TAU / 5]).sort((p, q) => Math.cos(p[1]) - Math.cos(q[1]));
    for (const [a0, m, a1] of faces) {
      const front = Math.cos(m) > 0.2;
      const from = front ? 0 : 0.6;
      const use = hs.filter((h) => h >= from);
      const [p0, p1] = P([pt(0.7, a0), pt(0.7, a1)]);
      const k = -Math.sin(m) * Math.sin(ang) * -0.55 + (front ? -0.05 : 0.22);
      const face = [...use.map((h) => pt(h, a0)), ...use.map((h) => pt(h, a1)).reverse()];
      const FP = [P(face)];
      polys(ctx, FP, tone[1]);
      polys(ctx, FP, k > 0 ? `rgba(255,255,255,${Math.min(0.32, k * 0.6)})` : ink(Math.min(0.36, -k * 0.6)));
      // めんの まんなかは へこむ: 右の ぬいめの きわが くらい
      polys(ctx, FP, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], ['rgba(255,255,255,0.2)', ink(0.02), ink(0.24)]));
      // めんの すじ（花の すじと 同じ もの）
      curves(ctx, [0.22, 0.4, 0.6, 0.78].map((f) => P(use.slice(1, -2).map((h) => pt(h, a0 + (a1 - a0) * f)))), ink(0.34), 0.28);
    }
    // ふくろ ぜんたいの まるみ（めんごとの あかるさだけだと、けずった 宝石や おりがみに 見える）
    const [h0] = P([[H * 0.62, -W * 0.16 * Math.sign(Math.cos(ang + 0.6) || 1)]]);
    shape(ctx, out, rgrad(ctx, h0[0] - W * 0.12, h0[1] - W * 0.08, W * 0.72, ['rgba(255,255,255,0.24)', 'rgba(255,255,255,0.05)', ink(0.02), ink(0.3)]));
    if (root) { const [r0, r1] = P([[H * 0.02, 0], [H * 0.5, 0]]); shape(ctx, out, lgrad(ctx, r0[0], r0[1], r1[0], r1[1], [root, root.replace(/[\d.]+\)$/, '0)')])); }
    const vis = seams.map(line).filter((l) => l.length > 1);
    curves(ctx, vis.map((l) => P(l.map(([p, r]) => [p - 0.1, r + 0.45]))), ink(0.35), 1);
    curves(ctx, vis.map(P), ink(0.95), 0.6);
    curves(ctx, vis.map((l) => P(l.map(([p, r]) => [p + 0.15, r - 0.5]))), 'rgba(255,255,255,0.5)', 0.4);
  });
}
// がく: くきの 先の 小さな おわんと、ほそく とがった 5つの きれ（見えるのは 3〜4つ）
function kikyoCup(ctx, x, y, ang, W, spread = 1) {
  const P = (pts) => place(pts, x, y, ang);
  const [a, b] = P([[0, -W], [0, W]]);
  const fill = lgrad(ctx, a[0], a[1], b[0], b[1], ['#a4c878', '#6f9f54', '#46733c']);
  for (const [k, l] of [[-1, 0.9], [1, 0.95], [-0.36, 1.1], [0.42, 1.05]]) {
    shape(ctx, P([[0.4, W * k * 0.5 - W * 0.2], [W * 0.8 * l, W * k * (0.72 + 0.2 * spread) - W * 0.12], [W * 1.55 * l, W * k * (0.8 + 0.42 * spread), 1], [W * 0.7 * l, W * k * 0.72 + W * 0.16], [0.4, W * k * 0.5 + W * 0.2]]), fill, '#2c5230', 0.32);
  }
  shape(ctx, P([[-W * 0.9, -W * 0.24], [-W * 0.3, -W * 0.6], [W * 0.34, -W * 0.74], [W * 0.5, 0], [W * 0.34, W * 0.74], [-W * 0.3, W * 0.6], [-W * 0.9, W * 0.24]]), fill, '#2c5230', 0.32);
}

const KIK_BUD = {
  blue: { tone: ['#b4aeee', '#877ed8', '#5a50b0'], seam: 'rgba(52,40,130,1)' },
  pale: { tone: ['#dcdaf6', '#b9b4e6', '#8a84c8'], seam: 'rgba(78,70,150,1)', root: 'rgba(176,206,150,0.95)' },
  green: { tone: ['#d2e6a8', '#a6c87c', '#74a054'], seam: 'rgba(64,104,50,1)' },
};
const balloonFlower = {
  group: 'bellflower', level: 2, similar: ['morningGlory', 'japaneseIris'],
  box: [-62, -76, 74, 60],
  draw(ctx) {
    const G = 54;
    soilShadow(ctx, -20, 26, G + 2, 3);
    const stem = ['#a2c676', '#5f8f48'];
    const S = (pts, w) => stalk(ctx, pts, w, stem, '#2f5a30', 0.42, 28);
    const lf = (spine, w, seed, o = {}) => blade(ctx, spine, w, { teeth: 12, depth: 0.085, even: 0.5, pos: 0.38, fat: 0.82, slim: 1.2, tone: [['#8cba64', '#5c9450', '#3f743f'], ['#7cb05e', '#508a4a', '#376a3a']][seed % 2], edge: '#234a2a', vein: 'rgba(218,238,190,0.72)', veins: 5, seed, root: ['rgba(20,56,28,0.35)', 0.3], ...o });
    const under = { tone: ['#c2d6b8', '#a2be9e', '#7c9e80'], vein: 'rgba(84,120,86,0.6)', edge: '#4c6e50', dark: '40,70,48' };
    // 小さい わき枝（つぼみの え）→ は → くき の じゅん（つけねを くきに かくす）
    S([[-7, 18.2], [-18, 15.1], [-30, 8.4], [-37, 0.8]], [2.4, 2, 1.8, 2]);
    S([[12, 30.2], [26, 25.2], [38, 18.5], [45, 11.8]], [2.2, 1.9, 1.7, 1.8]);
    S([[16, 8.4], [27, 0], [38, -8], [43, -14]], [2.5, 2.1, 1.9, 2.1]);
    lf([[-5, 42], [-14, 37.8], [-25, 36.1], [-36, 38.6]], 13, 1);
    lf([[-6, 28.6], [-15, 30.2], [-24, 34.4], [-30, 42]], 12, 2, { up: 0.6 });
    lf([[-4.8, 8.6], [-11, 4.2], [-20, 2.4], [-28, 5.4]], 10.5, 3);
    lf([[8, 45.4], [18, 41.2], [30, 42], [41, 47.9]], 14, 4);
    lf([[13, 26.9], [23, 27.7], [33, 30.2], [42, 36.1]], 12, 5, { down: 0.7 });
    lf([[-5, 33.6], [0, 26.9], [4, 20.2], [5, 11.8]], 9, 6, under);
    lf([[17, 5], [11, 0], [6, -3], [0, -3]], 8, 7);
    lf([[20, -8], [15, -14], [10, -15], [5, -12]], 7, 8);
    ground(ctx, this.box, G, () => {
      // 花の くきは、下の 花びらの 先では なく 切れこみの うしろへ はいる（先に つくと、花を くきの 先に はった ように 見える）
      S([[-3, G + 6], [-5, 37], [-5.4, 16.8], [-5, 2], [-5.4, -12], [-10, -26], [-19, -36]], [4.4, 4, 3.4, 3, 2.8, 2.6, 2.4]);
      S([[6, G + 6], [10, 38.6], [15, 15.1], [20, -10], [25, -36]], [4.2, 3.8, 3.2, 2.7, 2.3]);
    });
    // つぼみ 3つ（みどりの 小さい もの → うすい もの → 青むらさきの 大きい もの）
    kikyoBud(ctx, 45.6, 11.4, -0.95, 14.5, 15, { turn: 0.24, look: 0.6, ...KIK_BUD.green });
    kikyoCup(ctx, 45.6, 11.4, -0.95, 3.1, 0.7);
    kikyoBud(ctx, -37.4, 0.4, -2.0, 22.5, 20.5, { turn: 0.36, look: 0.74, ...KIK_BUD.pale });
    kikyoCup(ctx, -37.4, 0.4, -2.0, 3.9, 0.8);
    kikyoBud(ctx, 25.4, -37, -1.42, 33.5, 32.5, { turn: 0.56, look: 0.72, ...KIK_BUD.blue });
    kikyoCup(ctx, 25.4, -37, -1.42, 4.9, 0.9);
    // よこむきの 花と 正面の 花
    kikyoBell(ctx, 44, -13, -0.82, 27);
    kikyoCup(ctx, 43.4, -12.4, -0.82, 4, 0.5);
    const F = kikyoBloom(ctx, -21, -38, 32, { axis: [-0.1, -0.12, 0.98], spin: 0.1, open: 1.4 });
    kikyoHeart(ctx, F, 32, PI);
  },
};

// ---------- ホトケノザ ----------
// はの「だん」が 名物。じくの ない はんぶんの まるい はが 2まい、くきを はさんで 向かいあい、上から 見ると 1まいの まるい お皿の ようになる。
// 2まいの さかいめ（手前と むこう）を あけて、1まいの 皿に 見えない ように する。だんと だんの あいだは くきだけ（すきまが ないと シソの ほに 見える）
// (x, y) = くきの とおる 点、R = はの 長さ、lean = だんの かたむき、sg = 右 1・左 -1、sq = 上から 見た つぶれ
function henbitLeaf(ctx, x, y, R, sg, { lean = 0, sq = 0.46, seed = 1, dark = 0, bow = 0.2 }) {
  const q = seeded(seed * 41 + 7);
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  // a = はの 中の むき（-1.42〜1.42。0 = よこ。+ が 手前）、k = つけね 0 → ふち 1。ふちは すこし たれる
  const P = (a, k) => {
    const r = R * k * (0.97 + 0.05 * Math.cos(a));
    const px = sg * (Math.cos(a) * r + R * 0.03);
    const z = R * (0.13 * Math.sin(Math.min(1, k * 1.5) * PI * 0.5) - bow * k ** 2.4);
    const py = Math.sin(a) * r * sq - z;
    return [x + px * c - py * s, y + px * s + py * c];
  };
  // まるい なみの ふち: 山 7つ。1つずつ 大きさが ちがう
  const span = 1.5;
  const n = 7;
  const cuts = [-span];
  for (let i = 1; i < n; i++) cuts.push(-span + (2 * span * (i + (q() - 0.5) * 0.36)) / n);
  cuts.push(span);
  const rim = [];
  for (let i = 0; i < n; i++) {
    const [a0, a1] = [cuts[i], cuts[i + 1]];
    const big = 1.0 + (q() - 0.5) * 0.09;
    if (i) rim.push([...P(a0, 0.84 + q() * 0.03), 1]);
    for (const [t, k] of [[0.18, 0.955], [0.5, 1], [0.82, 0.955]]) rim.push(P(a0 + (a1 - a0) * t, big * k * (i === 0 || i === n - 1 ? 0.97 : 1)));
  }
  const out = [[...P(-span * 1.02, 0.06), 1], P(-span, 0.6), ...rim, P(span, 0.6), [...P(span * 1.02, 0.06), 1]];
  const [g0, g1] = [P(-1.2, 0.9), P(1.1, 0.95)];
  const tone = dark ? ['#5c8a4c', '#4a7842', '#3a6438'] : sg < 0 ? ['#8cba66', '#6ca052', '#4f8444'] : ['#7eae5c', '#5e944a', '#44783c'];
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], tone), '#28502a', 0.42);
  // 脈は つけねから おうぎの ように 山へ のびる。あいだは ちりめんの ように ふくらむ
  const mids = cuts.slice(0, -1).map((a, i) => (a + cuts[i + 1]) / 2);
  const puff = [], shade = [];
  for (let i = 0; i < n; i++) {
    const [a0, a1] = [cuts[i], cuts[i + 1]];
    puff.push([P(mids[i] - 0.03, 0.4), P(a0 + (a1 - a0) * 0.2, 0.64), P(a0 + (a1 - a0) * 0.24, 0.84), P(mids[i] - 0.03, 0.88)]);
    shade.push([P(a1 - 0.03, 0.42), P(a1 - (a1 - a0) * 0.22, 0.7), P(a1 - 0.02, 0.8), P(a1 + (a1 - a0) * 0.12, 0.66)]);
  }
  polys(ctx, puff, 'rgba(226,244,190,0.24)');
  polys(ctx, shade, 'rgba(18,56,24,0.17)');
  const v = mids.map((a) => [P(a * 0.6, 0.1), P(a * 0.92, 0.44), P(a, 0.9)]);
  curves(ctx, v.map((l) => l.map(([p, r]) => [p + 0.25, r + 0.35])), 'rgba(20,56,26,0.3)', 0.7);
  curves(ctx, v, 'rgba(216,236,176,0.7)', 0.36);
  lines(ctx, mids.flatMap((a, i) => [[P(a * 0.97, 0.58), P(cuts[i + 1], 0.76)], [P(a * 0.96, 0.54), P(cuts[i] + 0.02, 0.72)], [P(a, 0.72), P(cuts[i + 1] - 0.04, 0.88)]]), 'rgba(24,64,28,0.32)', 0.28);
}
const henbitTier = (ctx, x, y, R, o) => { henbitLeaf(ctx, x, y, R, -1, o); henbitLeaf(ctx, x, y, R * (o.k ?? 0.96), 1, { ...o, seed: o.seed + 50 }); };

// 花: とても ほそながい つつが 立ち、先だけ ゆるく ひろがって 上下の くちびるに ひらく。
// 上くちびる（かぶと）は つつの せなかの 線を そのまま つづけて 立つ。先を 下へ まくと とりの くちばしや タツノオトシゴに 見える。
// 下くちびるは 口の ふちの はばぜんたいから 出る（1点で つけると はった シールに 見える）。
// 同じ 花の ならびに 見えない ように、むきを 4つ 描きわける: side = よこ ななめ前、front = ななめ前（てんてんが 見える）、back = うしろ（毛の ある かぶとだけ）、young = ひらきかけ。
// (x, y) = つけね、ang = つつの むき（-PI/2 = まうえ）、L = 長さ、face = くちが 右 1・左 -1、lipK = 下くちびるの 大きさ、
// drop = 下くちびるを 口の ところで 下へ まげる 角度（まっすぐ 立つ 花は、まげないと 下くちびるが 横を むいて となりの つつを かくす）
const HEN = ['#f096ca', '#d653a2', '#a42a7a'];
const HEN_EDGE = '#7a1458';
const HEN_LIP = ['#fdeef6', '#f6c6e2', '#e288c0']; // のどの ちかくは 白く、先へ むかって べに色（ぜんぶ 同じ ピンクだと したに 見える）
const HEN_IN = ['#d97ab6', '#c25aa2', '#9c3480']; // かぶとの うちがわ（黒く すると 生きものの 口に 見えるので、花びらの うらの 色に する）
function henbitFlower(ctx, x, y, ang, L, face, seed, lipK = 1, type = 'side', drop = 0) {
  const q = seeded(seed * 17 + 3);
  const b = (q() - 0.35) * 0.09; // つつの まがり（花ごとに かえる）
  const bow = (a) => b * Math.sin(clamp(a / 0.8) * PI);
  const P = (pts) => place(pts.map(([a, c, z]) => (z ? [a * L, (c + bow(a)) * L, 1] : [a * L, (c + bow(a)) * L])), x, y, ang, 1, face);
  const grad = (a, c, list) => { const [t0, t1] = P([a, c]); return lgrad(ctx, t0[0], t0[1], t1[0], t1[1], list); };
  const pink = grad([0.7, -0.1], [0.7, 0.12], face > 0 ? HEN : HEN.slice().reverse());
  // つつの 左右の ふち（t0 → t1 の 高さ。どの むきの 花も 同じ つつ）
  const left = [[0, -0.045], [0.2, -0.042], [0.42, -0.046], [0.6, -0.062]];
  const right = [[0.6, 0.062], [0.42, 0.046], [0.2, 0.042], [0, 0.045]];
  // かぶとの せなかの みじかい 毛（りんかくの 点から 外へ）
  const hairs = (arc, len) => {
    const c = arc.reduce((m, r) => [m[0] + r[0] / arc.length, m[1] + r[1] / arc.length], [0, 0]);
    const seg = resample(arc, 18).map((r) => { const l = Math.hypot(r[0] - c[0], r[1] - c[1]) || 1; const k = (len * (0.7 + q() * 0.6)) / l; return P([r, [r[0] + (r[0] - c[0]) * k, r[1] + (r[1] - c[1]) * k + 0.008]]); });
    lines(ctx, seg, 'rgba(150,30,100,0.55)', 0.2, true);
  };
  const spots = (list, k) => dotsOf(ctx, P(list).map(([px, py], i) => [px, py, L * k * (0.8 + ((i * 7) % 5) * 0.12)]), '#8a1050');
  const sheen = (list) => curves(ctx, [P(list)], face > 0 ? 'rgba(255,226,243,0.6)' : 'rgba(255,218,240,0.35)', 0.5);
  const k = lipK;
  // おしべの さき（かぶとの 下に あつまる オレンジの つぶ）。これと、白っぽく ひろがる 花びらが「花」に 見える もと。
  // はなして 2つ ならべると 目に 見えるので、くっつけて 1つの ふさに する
  const anthers = (a, c) => {
    curves(ctx, [P([[a - 0.13, c - 0.01], [a - 0.06, c - 0.012], [a, c]]), P([[a - 0.13, c + 0.012], [a - 0.06, c + 0.012], [a - 0.02, c + 0.02]])], '#fbe6f2', 0.45);
    for (const [da, dc, z] of [[-0.024, 0.02, 0.019], [0.004, 0.012, 0.021], [0.002, -0.012, 0.02]]) { const [[px, py]] = P([[a + da, c + dc]]); shape(ctx, ell(px, py, z * L, z * L * 0.7, 8, ang), '#e88a2c', '#8c4210', 0.18); }
  };
  if (type === 'side') {
    const [cd, sd] = [Math.cos(drop) * k, Math.sin(drop) * k];
    const M = (list) => list.map(([a, c, z]) => [0.74 + (a - 0.74) * cd - (c - 0.06) * sd, 0.06 + (a - 0.74) * sd + (c - 0.06) * cd, z]);
    // ま横から 描くと、かぶとが 頭・下くちびるが したに 見えて ヘビや とりに なる。だから どの 花も すこし 手前へ まわし、
    // かぶとは 立った 1まいの 花びら（うちがわの うすい 色が 見える）、下くちびるは それより 大きい 2またの 花びらに する
    const back = [[0.68, -0.076], [0.79, -0.1], [0.91, -0.102], [1.0, -0.07], [1.045, -0.012]];
    shape(ctx, P([...left, ...back, [1.024, 0.03, 1], [1.02, 0.075], [0.95, 0.104], [0.85, 0.102], [0.74, 0.092], ...right]), pink, HEN_EDGE, 0.34);
    shape(ctx, P([[1.0, 0.026], [0.94, -0.006], [0.84, -0.018], [0.74, -0.01], [0.71, 0.04], [0.74, 0.082], [0.84, 0.088], [0.93, 0.088], [0.985, 0.066]]), grad([1.0, 0.03], [0.72, 0.03], HEN_IN), HEN_EDGE, 0.22);
    curves(ctx, [P([[0.78, -0.022], [0.86, -0.026], [0.95, -0.01], [1.004, 0.024]])], 'rgba(255,222,241,0.85)', 0.5);
    curves(ctx, [P([[0.1, 0.004], [0.4, 0.008], [0.62, 0.0]])], 'rgba(130,20,90,0.35)', 0.3);
    anthers(0.915, 0.036);
    const lip = P(M([[0.775, -0.045], [0.79, 0.03], [0.8, 0.1], [0.845, 0.165], [0.845, 0.235], [0.795, 0.28], [0.735, 0.268], [0.705, 0.228, 1], [0.665, 0.275], [0.595, 0.265], [0.55, 0.2], [0.565, 0.13], [0.615, 0.075], [0.62, 0.02], [0.655, -0.045], [0.715, -0.07]]));
    shape(ctx, lip, grad([0.76, 0.0], [0.69, 0.28], HEN_LIP), HEN_EDGE, 0.3);
    curves(ctx, [[[0.75, 0.03], [0.73, 0.12], [0.712, 0.21]], [[0.76, 0.05], [0.785, 0.13], [0.8, 0.2]], [[0.71, 0.04], [0.665, 0.12], [0.63, 0.19]]].map((l) => P(M(l))), 'rgba(170,50,130,0.4)', 0.32);
    spots(M([[0.755, -0.01], [0.725, 0.02], [0.69, 0.0], [0.765, 0.055], [0.74, 0.075], [0.7, 0.07], [0.665, 0.05], [0.775, 0.115], [0.75, 0.145], [0.69, 0.125], [0.645, 0.115], [0.8, 0.165], [0.67, 0.18], [0.765, 0.2], [0.62, 0.165]]), 0.0095 * k);
    sheen([[0.2, -0.022], [0.5, -0.03], [0.7, -0.058], [0.86, -0.082], [0.95, -0.068]]);
    hairs(back, 0.026);
  } else if (type === 'front') {
    // ななめ前: 立った かぶとの 花びらと、口の はばいっぱいから 手前へ ひろがる 下くちびる。
    // 真正面・黒い 口・ほそく たれる 下くちびる・よこの まる に すると、したを 出した 生きものの かおに なる。だから 横へ むけ、
    // 下くちびるは かぶとより ひろい、まんなかの ふかく くぼんだ ハートの 花びらに して、てんてんは のどから 先へ ちらす
    const M = (list) => list.map(([a, c, z]) => [0.76 + (a - 0.76) * k, 0.03 + (c - 0.03) * k, z]);
    const back = [[0.72, -0.1], [0.84, -0.13], [0.95, -0.126], [1.04, -0.078], [1.072, -0.015]];
    shape(ctx, P([...left, [0.67, -0.08], ...back, [1.048, 0.03, 1], [1.058, 0.075], [1.0, 0.13], [0.88, 0.15], [0.75, 0.125], ...right]), pink, HEN_EDGE, 0.34);
    curves(ctx, [P([[0.1, 0], [0.4, 0.004], [0.55, 0.01]])], 'rgba(130,20,90,0.35)', 0.3);
    sheen([[0.16, -0.02], [0.45, -0.024], [0.66, -0.055], [0.86, -0.112], [0.98, -0.09]]);
    // かぶとの うちがわ（花びらの うら）。まんなかに おれめ
    shape(ctx, P([[1.022, 0.026], [0.97, -0.024], [0.87, -0.044], [0.76, -0.04], [0.74, 0.03], [0.76, 0.105], [0.87, 0.128], [0.97, 0.112], [1.015, 0.07]]), grad([1.02, 0.03], [0.74, 0.03], HEN_IN), HEN_EDGE, 0.24);
    curves(ctx, [P([[0.8, -0.049], [0.89, -0.048], [0.98, -0.026], [1.03, 0.022]])], 'rgba(255,222,241,0.85)', 0.55);
    curves(ctx, [P([[0.8, 0.09], [0.9, 0.098]])], 'rgba(120,16,84,0.35)', 0.35);
    anthers(0.925, 0.04);
    const lip = P(M([[0.805, -0.085], [0.8, 0.02], [0.79, 0.11], [0.8, 0.17], [0.75, 0.205], [0.71, 0.195], [0.7, 0.25], [0.625, 0.285], [0.535, 0.24], [0.515, 0.155], [0.55, 0.085], [0.6, 0.043, 1], [0.535, 0.005], [0.485, -0.075], [0.51, -0.16], [0.59, -0.2], [0.665, -0.165], [0.685, -0.118], [0.73, -0.145], [0.785, -0.13]]));
    shape(ctx, lip, grad([0.8, 0.03], [0.53, 0.05], HEN_LIP), HEN_EDGE, 0.32);
    // のどから 先へ ひろがる すじ（花びらに 見える もと）
    curves(ctx, [[[0.77, 0.03], [0.7, 0.042], [0.63, 0.044]], [[0.77, -0.02], [0.66, -0.06], [0.55, -0.095]], [[0.75, -0.045], [0.66, -0.11], [0.59, -0.15]], [[0.77, 0.08], [0.67, 0.135], [0.58, 0.175]], [[0.75, 0.1], [0.7, 0.165], [0.64, 0.225]], [[0.76, -0.05], [0.735, -0.105]], [[0.76, 0.11], [0.75, 0.165]]].map((l) => P(M(l))), 'rgba(170,50,130,0.42)', 0.35);
    spots(M([[0.775, -0.03], [0.775, 0.06], [0.755, 0.01], [0.75, 0.1], [0.735, -0.05], [0.73, 0.055], [0.715, -0.01], [0.71, 0.11], [0.69, 0.03], [0.685, -0.055], [0.68, 0.14], [0.665, 0.08], [0.655, -0.015], [0.645, -0.085], [0.635, 0.13], [0.625, -0.045], [0.605, 0.175], [0.6, -0.1]]), 0.0105 * k);
    hairs(back.slice(1), 0.02);
  } else if (type === 'back') {
    // うしろ: かぶとの せなかだけ。下くちびるは むこうがわに すこし のぞく
    shape(ctx, P([[0.8, 0.05], [0.83, 0.14], [0.77, 0.185], [0.7, 0.17], [0.67, 0.12], [0.7, 0.05]]), '#eeb2d6', HEN_EDGE, 0.28);
    spots([[0.78, 0.145], [0.735, 0.15], [0.71, 0.118]], 0.012);
    const back = [[0.74, -0.095], [0.86, -0.115], [0.96, -0.085], [1.03, -0.01], [1.0, 0.07], [0.91, 0.115], [0.78, 0.1]];
    shape(ctx, P([...left, ...back, ...right]), pink, HEN_EDGE, 0.34);
    curves(ctx, [-0.05, 0.005, 0.055].map((c) => P([[0.4, c * 0.4], [0.7, c * 0.9], [0.86, c], [0.97, c * 0.7]])), 'rgba(130,20,90,0.33)', 0.3);
    sheen([[0.2, -0.02], [0.55, -0.03], [0.78, -0.066], [0.92, -0.06]]);
    const fuzz = [];
    for (let i = 0; i < 16; i++) { const a = 0.76 + q() * 0.22, c = (q() - 0.5) * 0.15; fuzz.push(P([[a, c], [a + 0.035, c * 1.15]])); }
    lines(ctx, fuzz, 'rgba(255,224,242,0.6)', 0.2, true);
    hairs(back, 0.02);
  } else {
    // ひらきかけ: かぶとが まだ 下くちびるを だいて とじて いる
    const back = [[0.72, -0.075], [0.84, -0.095], [0.95, -0.07], [1.01, 0.0], [0.99, 0.07]];
    shape(ctx, P([[0.74, 0.04], [0.86, 0.07], [0.92, 0.105], [0.86, 0.145], [0.77, 0.125]]), '#eeb2d6', HEN_EDGE, 0.28);
    shape(ctx, P([...left, ...back, [0.93, 0.105], [0.86, 0.09], [0.76, 0.1], ...right]), grad([0.7, -0.1], [0.7, 0.12], face > 0 ? ['#e27ab8', '#c23a8e', '#8e1a66'] : ['#8e1a66', '#c23a8e', '#e27ab8']), HEN_EDGE, 0.34);
    curves(ctx, [P([[0.7, 0.05], [0.84, 0.045], [0.94, 0.07]])], 'rgba(110,14,76,0.45)', 0.4);
    sheen([[0.2, -0.02], [0.55, -0.028], [0.78, -0.058], [0.92, -0.03]]);
    hairs(back, 0.018);
  }
}
// ひらかない つぼみ: こい べにむらさきの こんぼう。左上に 光、下は がくの かげ
function henbitBud(ctx, x, y, ang, L) {
  const P = (pts) => place(pts, x, y, ang);
  const out = P([[0, -L * 0.1], [L * 0.45, -L * 0.115], [L * 0.76, -L * 0.18], [L * 0.94, -L * 0.13], [L, L * 0.01], [L * 0.93, L * 0.14], [L * 0.76, L * 0.18], [L * 0.45, L * 0.115], [0, L * 0.1]]);
  const [h, r] = P([[L * 0.82, -L * 0.07], [L * 0.2, 0]]);
  shape(ctx, out, rgrad(ctx, h[0] - L * 0.04, h[1] - L * 0.03, L * 0.75, ['#ec7fc0', '#c02c88', '#7c1052']), '#5e0a40', 0.3);
  shape(ctx, P([[L * 0.6, -L * 0.09], [L * 0.8, -L * 0.12], [L * 0.9, -L * 0.05], [L * 0.76, -L * 0.055]]), 'rgba(255,220,240,0.42)');
  stroke(ctx, [r, P([[L * 0.7, L * 0.03]])[0]], 'rgba(90,8,60,0.4)', 0.3);
}
function henbitCalyx(ctx, x, y, ang, k = 1) {
  const P = (pts) => place(pts, x, y, ang, k);
  const [a, b] = P([[2, -1.4], [2, 1.4]]);
  shape(ctx, P([[-0.6, -0.8], [1.6, -1.3], [3.2, -1.35], [5.6, -1.9, 1], [3.8, -0.6], [6, 0, 1], [3.8, 0.6], [5.6, 1.9, 1], [3.2, 1.35], [1.6, 1.3], [-0.6, 0.8]]), lgrad(ctx, a[0], a[1], b[0], b[1], ['#a0c076', '#6a9450']), '#3c5c30', 0.28);
}
// くき: 四角いので、よこの めんが 2つ 見える（あかるい めんと くらい めんの さかいに かど）
// seat = はの お皿の まんなかから 出る くき。下の はしには ふちの 線を ひかず、2まいの はが であう ところの 小さな かげに とけこませる
// （はしに 線が あると、パイプを さした ように 見える）
function henbitStem(ctx, pts, w, seat = false) {
  if (seat) shape(ctx, ell(pts[0][0], pts[0][1] + 0.5, w * 1.0, w * 0.42, 12), 'rgba(24,40,20,0.5)');
  const S = stalk(ctx, pts, [w, w], ['#b8a07c', '#a5806e'], null, 0, 12);
  const rib = S.c.map((p, i) => [p[0] + (S.down[i][0] - p[0]) * -0.16, p[1] + (S.down[i][1] - p[1]) * -0.16]);
  polys(ctx, [[...rib, ...S.down.slice().reverse()]], 'rgba(104,40,66,0.5)');
  if (seat) {
    const [r, n] = [S.c[0], S.c[3]];
    shape(ctx, S.outline, lgrad(ctx, r[0], r[1] + 0.8, n[0], n[1], ['rgba(38,44,26,0.75)', 'rgba(38,44,26,0)']));
  }
  curves(ctx, [rib], 'rgba(238,214,196,0.7)', 0.35);
  lines(ctx, [S.up.slice(seat ? 1 : 0), S.down.slice(seat ? 1 : 0)], '#5a3040', 0.38);
}

const henbitDeadnettle = {
  group: 'fieldSage', level: 2, similar: ['milkVetch', 'lavender', 'salvia'],
  box: [-68, -72, 72, 64],
  draw(ctx) {
    const G = 58;
    soilShadow(ctx, -26, 28, G + 2, 3);
    // したの は（長い えの さきの 小さな まるい ハート）
    const low = (p, x, y, ang, R, seed) => {
      stalk(ctx, [p, [(p[0] + x) / 2, (p[1] + y) / 2 - 1.5], [x, y]], [1.4, 1.2, 1.1], ['#a8906a', '#74604c'], '#4c3a34', 0.3, 10);
      henbitHeart(ctx, x, y, ang, R, seed);
    };
    // 1本の くき: nodes = [[x, y, はの 大きさ, 花の ならび], …] を 下から じゅんに。花の ならび = [むき（まうえからの ずれ）, 長さ, くちの むき, 下くちびるの 大きさ, 見える むき, 下くちびるの まげ]
    const shoot = (root, nodes, w, seed, top = false) => {
      let at = root;
      nodes.forEach(([x, y, R, fl = [], buds = []], i) => {
        henbitStem(ctx, [at, [(at[0] + x) / 2 + (i % 2 ? 0.7 : -0.7), (at[1] + y) / 2], [x, y]], w * (1 - i * 0.12), i > 0 || top);
        const lean = Math.atan2(x - at[0], at[1] - y) * 0.6;
        henbitTier(ctx, x, y, R, { lean, sq: 0.47 + (i % 2) * 0.05, seed: seed * 10 + i, bow: 0.1 + ((i + seed) % 3) * 0.04 });
        const all = [...fl.map(([d, L, face, lipK, type, drop], j) => ({ d, L, face, lipK, type, drop, j })), ...buds.map(([d, L]) => ({ d, L, bud: true }))].sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
        const place0 = ({ d }) => [x + Math.sin(d) * R * 0.3, y - R * 0.05 + (Math.cos(d * 5) - 0.6) * 0.8, -PI / 2 + d * 0.62 + lean * 0.4];
        for (const f of all) {
          const [fx, fy, a] = place0(f);
          if (f.bud) henbitBud(ctx, fx, fy, a, f.L);
          else henbitFlower(ctx, fx, fy, a, f.L, f.face, seed * 7 + i * 3 + f.j, f.lipK, f.type, f.drop);
        }
        for (const f of all) { const [fx, fy, a] = place0(f); henbitCalyx(ctx, fx, fy, a, f.bud ? 0.8 : 1); }
        at = [x, y - 1];
      });
    };
    // えの もとは まんなかの くきの うしろに かくす（はしが 見えると、くきから はなれて ういて 見える）
    low([0, 55.5], -27, 51, PI + 0.1, 7.5, 1);
    low([0, 56], 30, 52, -0.05, 8, 2);
    low([0, 55], 12, 47, -0.5, 6, 3);
    ground(ctx, this.box, G, () => {
      shoot([-4, G + 4], [[-23, 33, 12.5], [-35, 7, 15, [[-0.75, 20, -1, 1.05], [0.6, 21, 1, 1, 'young']], [[-0.25, 9], [0.2, 7]]]], 3.2, 1);
      shoot([5, G + 4], [[25, 35, 12.5], [37, 12, 15, [[-0.6, 20, -1, 1, 'back'], [0.75, 20, 1, 1.1]], [[0.1, 9.5], [0.4, 7]]]], 3.2, 2);
      shoot([0, G + 4], [[0, 19, 15]], 3.5, 3);
    });
    shoot([-35, 6], [[-43, -17, 13.5, [[-1.02, 23, -1, 1.1], [-0.22, 27, -1, 1, 'front'], [0.55, 24, 1, 0.95]], [[-0.6, 9], [0.1, 11], [0.9, 8]]]], 2.8, 4, true);
    shoot([37, 11], [[46, -11, 13.5, [[-0.6, 23, -1, 1], [0.15, 26, 1, 1, 'back'], [0.9, 22, 1, 1.15]], [[-0.25, 10], [0.5, 8.5]]]], 2.8, 5, true);
    shoot([0, 18], [[1, -8, 17, [[-0.85, 22, -1, 1.1], [0.85, 21, 1, 1, 'young']], [[-0.3, 10], [0.25, 8], [0.55, 9]]], [2, -33, 15, [[-1.05, 27, -1, 1.1], [-0.5, 31, -1, 1, 'back'], [0.06, 34, 1, 1.02, 'side', 0.75], [0.92, 31, 1, 1, 'front']], [[-0.75, 10], [-0.24, 12], [0.4, 13], [1.05, 9]]]], 3.2, 6, true);
  },
};
// したの は: まるい ハート。ふちは まるい なみ
function henbitHeart(ctx, x, y, ang, R, seed) {
  const q = seeded(seed * 29 + 1);
  const pts = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const t = -PI + ((i + 0.5) / n) * TAU;
    const notch = 1 - 0.75 * clamp((Math.abs(t) - 2.5) / 0.64);
    pts.push([R * 0.62 + Math.cos(t) * R * notch * (i % 2 ? 1.04 : 0.93) * (0.97 + q() * 0.06), Math.sin(t) * R * notch * (i % 2 ? 1.04 : 0.93)]);
  }
  const P = (l) => place(l, x, y, ang, 1, 0.72);
  const out = P([[0, 0, 1], ...pts]);
  const [a, b] = P([[R, -R], [R, R]]);
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], ['#86b460', '#629850', '#467a40']), '#28502a', 0.4);
  curves(ctx, [-1.5, -0.8, 0, 0.8, 1.5].map((t) => P([[0, 0], [R * 0.4 + Math.cos(t) * R * 0.3, Math.sin(t) * R * 0.36], [R * 0.62 + Math.cos(t) * R * 0.85, Math.sin(t) * R * 0.85]])), 'rgba(216,236,176,0.65)', 0.36);
}

// ---------- ミズバショウ ----------
// 白い つつみは 1まいの はが まるまった もの: 下は くきを ぐるりと つつむ つつ、上は 前が ひらいた ふねの 形で、先が とがって すこし 前へ かぶさる。
// 花びらの ように 平らに 描くと ドクダミや ユリに、口まで まいた つつに すると カラーに 見えるので、まるまった 1まいの 面を 計算で まげる。
// 白い カードの 上でも 形が わかる ように、うちがわの かげを 灰みどりで つけ、ふちに 灰みどりの 線を ひく
const HOOD = [[172, 187, 164], [214, 223, 208], [236, 241, 232], [249, 251, 247], [255, 255, 254]];
// (x, y) = ねもと、H = 高さ、fade = しおれぐあい（0 = さきたて）、yaw = ひらいた がわの むき（0 = 正面、+ = 右）、tilt = 絵の 中での かたむき、wide = はば、open = どれだけ ひらくか
function skunkHood(ctx, x, y, H, { yaw = 0.4, tilt = 0, wide = 1, open = 1, hook = 0.13, seed = 1, lapT = 0.3, lapV = 0.55, fade = 0, foot = 0, club = {} }) {
  const q = seeded(seed * 61 + 3);
  const side = yaw > 1.2, small = H < 70; // 小さい 花は 面を あらく（見えない こまかさに 時間を かけない）
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(0.2), sp = Math.sin(0.2), ct = Math.cos(tilt), st = Math.sin(tilt);
  // つつみの 中の 点（X = よこ、Y = 上、Z = 手前）→ 画面
  // fit = [もとの まんなか, のばす わりあい, おきなおす まんなか]（横の いちを 高さごとに 合わせる。下の row で きめる）
  const S = (X, Y, Z, fit = null) => {
    const b = -X * sy + Z * cy;
    let a = X * cy + Z * sy;
    if (fit) a = fit[2] + (a - fit[0]) * fit[1];
    const px = a * H, py = (-Y * cp + b * sp) * H;
    return [x + px * ct - py * st, y + px * st + py * ct, (b * cp + Y * sp) * H];
  };
  // 表の あいだを なめらかに（まっすぐ つなぐと ふちが かくばり、紙を おった ように 見える）
  const tab = (list, t) => {
    let i = 0;
    while (i < list.length - 2 && t > list[i + 1][0]) i++;
    const g = (k) => { const a = list[Math.max(0, k - 1)], b = list[Math.min(list.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
    const [t0, v0] = list[i], [t1, v1] = list[i + 1];
    const d = t1 - t0, k = clamp((t - t0) / d), k2 = k * k, k3 = k2 * k;
    return v0 * (2 * k3 - 3 * k2 + 1) + g(i) * d * (k3 - 2 * k2 + k) + v1 * (3 * k2 - 2 * k3) + g(i + 1) * d * (k3 - k2);
  };
  const half = [[0, 3.3], [0.1, 3.15], [0.22, 2.5], [0.34, 1.9], [0.5, 1.56], [0.75, 1.35], [1, 1.1]];
  // 正面から 見た はば（はんぶん）。いちばん ひろい 所は まんなかより すこし 下、先は ゆるく くびれて とがる
  // つけねの つつは ふとい（ほそい えに すると スパティフィラムや カラーに 見える。ミズバショウは じめんから すぐ ふとく たちあがる）
  const rad = [[0, 0.1], [0.1, 0.102], [0.19, 0.13], [0.29, 0.2], [0.4, 0.252], [0.52, 0.272], [0.64, 0.258], [0.76, 0.21], [0.87, 0.128], [0.945, 0.052], [1, 0.003]];
  const lipOut = (t) => clamp((t - 0.2) / 0.25) * clamp((1 - t) / 0.3); // ふちが そとへ そりかえる 高さ
  const [f1, f2] = [q() * 6, q() * 6];
  // せなかは うしろへ そり、先は 前へ かぶさる
  const arch = (t) => -0.05 * Math.sin(PI * clamp(t * 0.9)) + hook * clamp((t - 0.72) / 0.28) ** 1.6;
  const X = (t, v, al, r0) => {
    // ふちは すこし 外へ そりかえり、ゆるく なみうつ
    const e = Math.abs(v) ** 5 * lipOut(t);
    const r = r0 * (1 + 0.16 * e + 0.05 * e * Math.sin(t * 15 + (v < 0 ? f1 : f2)));
    return [0.035 * t * t + Math.sin(v * al) * r + Math.sign(v) * e * 0.012, -Math.cos(v * al) * r * 0.92 + arch(t)]; // 先は すこし よこへ ながれる（左右 そっくりに しない）
  };
  // 同じ 高さの 表は 1回だけ ひく（面の 点は 同じ 高さで よこに ならぶ）
  const memo = new Map();
  const row = (t) => {
    let m = memo.get(t);
    if (!m) {
      const al = tab(half, t) / (t > 0.2 ? open ** 0.5 : 1);
      const W = tab(rad, t) * wide * (t > 0.16 ? 1 + (open - 1) * clamp((t - 0.16) / 0.3) : 1);
      m = [al, W, null];
      if (!side) {
        // まるまった 面は、上は ふち・下は せなかの まるみが りんかくに なり、入れかわる 高さで 角が 出る（紙の たこに 見えた）。
        // そこで 画面で 見える 左右の はしを、いつも なめらかな 表の はばに 合わせて のばす
        let lo = Infinity, hi = -Infinity;
        for (let i = -8; i <= 8; i++) { const [x0, z0] = X(t, i / 8, al, W); const a = x0 * cy + z0 * sy; if (a < lo) lo = a; if (a > hi) hi = a; }
        m[2] = [(lo + hi) / 2, (2 * W) / (hi - lo), 0.035 * t * t + (arch(t) - 0.12 * Math.sin(PI * clamp(t)) ** 1.5) * sy];
      }
      memo.set(t, m);
    }
    return m;
  };
  const f = (t, v) => {
    const [al, r0, fit] = row(t);
    const [x0, z0] = X(t, v, al, r0);
    return S(x0, t, z0, fit);
  };
  const veins = [];
  for (let i = -6; i <= 6; i += side || small ? 2 : 1) veins.push(Array.from({ length: 13 }, (_, k) => [0.03 + (0.9 - Math.abs(i) * 0.012) * (k / 12), i / 7.2]));
  const o = {
    nu: small ? 12 : side ? 16 : 19, nv: small ? 8 : 12, ease: 1.02, veins, vein: 'rgba(126,152,112,0.42)', veinW: 0.34, edge: fade ? '#97a082' : '#7d9078', edgeW: 0.5,
    tone: (t, v, k, back) => {
      // うちがわの おくは かげ、ふちは 光を とおして 白い。そとがわ（back）は 白く、下へ いくほど きみどり
      const deep = 0.3 * (1 - Math.abs(v)) ** 1.6 * clamp(1.25 - t * 1.1);
      const c = ramp(HOOD, 0.54 + 0.8 * k - (back ? 0.02 : deep));
      const base = mix([150, 186, 104], c, 0.12 + 0.88 * clamp((t - 0.02) / 0.3) ** 0.8);
      if (!fade) return base;
      // しおれはじめ: ぜんたいが うすい きみどりを おび、先と ふちだけ ちゃいろく かれる
      const dry = clamp((t - 0.72) / 0.28) ** 1.3 + 0.7 * clamp((Math.abs(v) - 0.76) / 0.24) * clamp((t - 0.35) / 0.3);
      return mix(mix(base, [206, 220, 160], 0.34 * fade), [176, 142, 88], clamp(dry) * Math.min(1, 0.7 * fade));
    },
  };
  // 横から 見る ときは、むこうの かべ（うちがわ）→ ほ → 手前の かべ（そとがわ）の じゅん。ほが つつみの 前へ 出て 見える
  const part = (from, to, nv) => sheet(ctx, f, { ...o, nv, from, to, veins: veins.filter((l) => l[0][1] >= from && l[0][1] <= to) });
  if (side) part(0, 1, 5);
  else sheet(ctx, f, o);
  // せなかの りんかく（面が むこうへ まわりこむ ところ。白い カードの 上で 形が きえない ように 線で しめす）
  const outer = [-1, 1].map((sg) => Array.from({ length: 27 }, (_, i) => {
    const t = i / 26;
    // いちばん 外の 点を あらく さがし、となりとの 山なりから 本当の 頂点を 出す（あらい ままだと りんかくが かくばる）
    const xs = Array.from({ length: 17 }, (_, k) => f(t, (k - 8) / 8)[0] * sg);
    const k = xs.indexOf(Math.max(...xs));
    const curve = k > 0 && k < 16 ? xs[k - 1] - 2 * xs[k] + xs[k + 1] : 0;
    return f(t, (k - 8 + (curve < 0 ? (xs[k - 1] - xs[k + 1]) / (2 * curve) : 0)) / 8);
  }));
  // ほ（ぼう）: つつみの まんなかに 立つ。つつみの かげが すこし うしろに おちる
  const { from = 0.25, to = 0.77, w = 0.13, lean = 0.02, z = 0.03, out = 0 } = club;
  const spine = [0.06, from, (from + to) / 2, to].map((t) => S(lean * (t - from) * 2, t, z * clamp((t - 0.05) / 0.2) + out * (t - from)));
  // 横むきの むこうの ふちの 線は ほの うしろ（あとから 引くと ほを 線が よこぎる）
  if (side) curves(ctx, [outer[1]], o.edge, 0.55);
  skunkClub(ctx, spine, w * H, seed);
  // ねもとの まるい ふち（つつの 手前がわ）。まっすぐ 切らずに、つつが じめんに たつ ように 見せる
  const base = () => {
    if (!foot) return;
    const ring = Array.from({ length: 41 }, (_, i) => f(0, i / 20 - 1)).sort((a, b) => a[0] - b[0]);
    const [l, m] = [ring[0], ring[40]];
    const under = ring.filter((p, i) => i % 40 === 0 || p[1] > l[1] + ((m[1] - l[1]) * (p[0] - l[0])) / (m[0] - l[0]) + 0.3);
    const [cx, w] = [(l[0] + m[0]) / 2, (m[0] - l[0]) / 2];
    const depth = Math.max(...under.map((p) => p[1])) - (l[1] + m[1]) / 2;
    const arc = Array.from({ length: 13 }, (_, i) => { const a = PI - (i / 12) * PI; return [cx + Math.cos(a) * w, (l[1] + m[1]) / 2 + Math.sin(a) * depth * 1.15 + (Math.cos(a) * (m[1] - l[1])) / 2]; });
    polys(ctx, [arc], lgrad(ctx, l[0], l[1], m[0], m[1], fade ? ['#c4cf98', '#b4c486', '#a2b574'] : ['#b2cd8c', '#a8c67e', '#9abb70']));
    // 下の ふちには 線を 引かず、さいごの 5 くらいを こい みどりへ しずめる（ふちを 線で かこむと、つくえに 立てた 紙コップに 見えた）
    const [y0, y1] = [(l[1] + m[1]) / 2 - 5.5, (l[1] + m[1]) / 2 + depth];
    const [a, b] = [arc[0], arc[12]];
    polys(ctx, [[[a[0], y0], ...arc, [b[0], y0]]], lgrad(ctx, 0, y0, 0, y1, ['rgba(92,128,62,0)', 'rgba(92,128,62,0.32)', 'rgba(74,104,50,0.72)']));
  };
  if (side) {
    part(-1, 0, 5);
    curves(ctx, [outer[0]], o.edge, 0.55);
    base();
    return;
  }
  // 手前に まわりこむ 下の ところを もういちど（ほの えを つつむ）
  const near = yaw >= 0 ? -1 : 1;
  const cut = f(lapT, near);
  // lapV = むこうがわの ひれの はじまり（右を むいた 花なら 右。よこを むくほど 1 に 近づける。小さいと おくの 面まで 手前に 出て、ほの えを かくす）
  const lap = () => { part(-1, yaw < 0 ? -lapV : -0.55, 3); part(yaw < 0 ? 0.55 : lapV, 1, 3); };
  // 切る 線は 花の かたむきに あわせる（たおれた 花を よこに 切ると、まえの ひだに まっすぐな 線が 出る）
  const R = (a, b) => [cut[0] + a * ct - b * st, cut[1] + a * st + b * ct];
  ctx.save();
  polys(ctx, [[R(near * H * 0.16, -5), R(-near * H * 0.55, -5), R(-near * H * 0.55, H * 0.34), R(near * H * 0.16, H * 0.34)]], null);
  ctx.clip();
  lap();
  ctx.restore();
  curves(ctx, outer, o.edge, 0.55);
  base();
}
// ほ: 小さな 花が びっしり ならぶ、先の まるい ふとい ぼう（先を ほそく すると トウモロコシに なる）。
// 粒を 大きく くっきり 描くと トウモロコシや キュウリに 見えるので、地は うすい きみどり、花は とても 小さく 地と 近い 色で びっしり ならべ、
// ところどころに うすい きいろの おしべの 点を ちらす。りんかくにも 花の 小さな でこぼこを 出す（つるつるの つつに しない）。
function skunkClub(ctx, spine, W, seed) {
  const q = seeded(seed * 13 + 1);
  const [foot, a, m, b] = spine;
  stalk(ctx, [foot, a, m], [W * 0.6, W * 0.6, W * 0.56], ['#e2ecc0', '#a9c47c'], '#6a8748', 0.4, 12);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const P = (pts) => place(pts, a[0], a[1], ang);
  // ほの 下に おちる かげ（えの 上）
  const [s0, s1] = P([[0, 0], [-W * 0.7, 0]]);
  shape(ctx, P([[W * 0.2, -W * 0.28], [-W * 0.4, -W * 0.27], [-W * 0.7, 0], [-W * 0.4, W * 0.27], [W * 0.2, W * 0.28]]), lgrad(ctx, s0[0], s0[1], s1[0], s1[1], ['rgba(70,92,36,0.5)', 'rgba(70,92,36,0)']));
  // t = 下→上、th = まわりの 角度。先は まるい ドーム
  const dome = Math.min(0.42, (W * 0.55) / L);
  const rad = (t) => (W / 2) * (1 - 0.07 * clamp((t - 0.3) / 0.7) ** 1.3) * (t < 0.1 ? 0.3 + 0.7 * Math.sqrt(1 - (1 - t / 0.1) ** 2) : t < 1 - dome ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 1 + dome) / dome) ** 2.1)));
  const pt = (t, th) => [t * L - Math.cos(th) * W * 0.04, Math.sin(th) * rad(t)];
  const rows = Math.max(7, Math.round(L / (W * (W < 9 ? 0.15 : 0.1)))); // 小さい ほは 花を あらく
  const n = rows * 2;
  const rimOf = (sg) => Array.from({ length: n - 1 }, (_, i) => { const t = 0.004 + 0.992 * (0.5 - 0.5 * Math.cos((PI * i) / (n - 2))); const p = pt(t, (sg * PI) / 2); return [p[0], p[1] + sg * W * (i % 2 ? 0.007 : -0.004)]; });
  const out = P([[0, 0], ...rimOf(-1), [L, 0], ...rimOf(1).reverse()]);
  const [g0, g1] = P([[L * 0.5, -W / 2], [L * 0.5, W / 2]]);
  const G = (list) => lgrad(ctx, g0[0], g0[1], g1[0], g1[1], list);
  shape(ctx, out, G(['#aecb68', '#bcd676', '#9dbf5a', '#769c44']), '#557a30', 0.45);
  const tones = ['rgba(204,224,138,0.7)', 'rgba(190,214,122,0.7)', 'rgba(166,196,98,0.7)'];
  const heads = [[], [], []], dots = [];
  const step = 0.28;
  const K = Math.ceil(1.3 / step);
  // 花は 数百こ あるので、place を 1つずつ よばずに じかに まわす（はやい）
  const [ca, sa] = [Math.cos(ang), Math.sin(ang)];
  const at = (u, v) => [a[0] + u * ca - v * sa, a[1] + u * sa + v * ca];
  for (let j = 0; j < rows; j++) {
    const t = 0.03 + (0.95 * (j + 0.5)) / rows;
    for (let k = -K; k <= K; k++) {
      const th = (k + (j % 2) * 0.5 - 0.25) * step + (q() - 0.5) * 0.05;
      if (Math.abs(th) > 1.32) continue;
      const [px, py] = pt(t, th);
      const h = W * 0.05 * (0.85 + q() * 0.3), w = rad(t) * step * 0.42 * Math.cos(th) * (0.85 + q() * 0.3);
      heads[Math.min(2, Math.floor(clamp((th + 1.3) / 2.6) * 1.7 + q() * 1.1))].push([at(px - h, py - w * 0.4), at(px - h, py + w * 0.4), at(px, py + w), at(px + h, py + w * 0.4), at(px + h, py - w * 0.4), at(px, py - w)]);
      if (q() < 0.3) dots.push([...at(px + (q() - 0.5) * h, py + (q() - 0.5) * w), W * (0.02 + q() * 0.012)]);
    }
  }
  heads.forEach((h, i) => polys(ctx, h, tones[i]));
  // つぶは とても 小さいので、まるでは なく ひし形で ぬる（まるを 百こ 描くより ずっと はやく、見た目は 同じ）
  const speck = ([x, y, r]) => [[x - r * 1.2, y], [x, y - r * 1.2], [x + r * 1.2, y], [x, y + r * 1.2]];
  polys(ctx, dots.map(speck), '#fffbd2');
  // まるみ: 左上に 光、右の ふちへ むかって くらく、いちばん ふちは てりかえし
  shape(ctx, out, G(['rgba(80,106,36,0.2)', 'rgba(255,255,226,0.22)', 'rgba(60,84,24,0)', 'rgba(58,82,24,0.3)', 'rgba(60,84,30,0.14)']));
}
// は: ながい だえんで つやが あり、まんなかに ふとい うすい みどりの すじ。よこの 脈は 先へ ながれる（フキの まるい はとは まったく ちがう 形）
function skunkLeaf(ctx, spine, w, seed, o = {}) {
  const tone = o.far ? ['#6fa24e', '#558a42', '#3f7038'] : [['#9ccc62', '#6eac48', '#4a8638'], ['#8cc058', '#62a042', '#437c36']][seed % 2];
  const B = blade(ctx, spine, w, { pos: 0.5, fat: 0.62, slim: 0.92, tone, dark: '18,56,20', edge: '#2c5a26', vein: 'rgba(222,240,178,0.7)', veinW: 0.34, midW: 1.5, veins: 9, ang: 1.5, puff: 'rgba(240,252,214,0.15)', root: ['rgba(216,234,170,0.75)', 0.22], wave: 0.022, seed, ...o });
  // ぬれた ような つや（光の がわの 半分に ほそながく）
  const sg = o.shine ?? -1;
  if (!o.far) shape(ctx, [[0.3, 0.4], [0.45, 0.62], [0.62, 0.66], [0.8, 0.5], [0.66, 0.46], [0.48, 0.42]].map(([t, v]) => B.at(t, v * sg)), 'rgba(250,255,238,0.2)');
  return B;
}
// まいた わかい は（やりの ように 立つ）
// ねもとの みじかい さや: 花の くきの 下を 前から つつむ うすい きみどりの は。いちばん ひろい ところは じめんで、そこから まっすぐ 先へ ほそる
// （よこを ふくらませると、タマネギや イチジクの 実を ならべた ように 見えた）。[x0, x1] = じめんの はば、y = じめんの 高さ、[tx, ty] = 先
function skunkSheath(ctx, x0, x1, y, tx, ty) {
  // k = 左の ふち 0 → 右の ふち 1、t = じめん 0 → 先 1
  const at = (k, t) => { const w = 1 - t ** 1.7, m = x0 + (x1 - x0) * 0.5; return [m + (tx - m) * t ** 1.25 + (k - 0.5) * (x1 - x0) * w, y + (ty - y) * t + (1 - t) * Math.sqrt(k * (1 - k)) * 5.6]; };
  const side = (k) => [0, 0.2, 0.4, 0.6, 0.78, 0.91].map((t) => at(k, t));
  const tip = [tx, ty, 1];
  const out = [...side(0), tip, ...side(1).reverse(), ...[0.95, 0.8, 0.5, 0.2, 0.05].map((k) => at(k, 0))];
  shape(ctx, out, lgrad(ctx, x0, y, x1, y, ['#dfeac6', '#cfe0b0', '#b4cd90']));
  shape(ctx, out, lgrad(ctx, 0, y - 6, 0, y + 1.6, ['rgba(92,128,62,0)', 'rgba(92,128,62,0.32)', 'rgba(74,104,50,0.72)']));
  curves(ctx, [0.2, 0.42, 0.64, 0.84].map((k) => [0.12, 0.35, 0.6, 0.82].map((t) => at(k, t))), 'rgba(98,136,74,0.55)', 0.32);
  curves(ctx, [[...side(0), [tx, ty, 1], ...side(1).reverse()]], lgrad(ctx, 0, ty, 0, y, ['#7d9078', '#7d9078', 'rgba(125,144,120,0)']), 0.5);
}
function skunkSpear(ctx, pts, w) {
  const S = stalk(ctx, pts, [w * 0.7, w, w * 1.05, w * 0.8, w * 0.3, 0.3], ['#a8d26c', '#5c9640'], '#2c5a26', 0.42, 24);
  const l = S.c.map((p, i) => { const k = -0.5 + (i / 23) * 0.9; return [p[0] + (S.up[i][0] - p[0]) * k, p[1] + (S.up[i][1] - p[1]) * k]; });
  polys(ctx, [[...l.slice(0, 23), ...S.down.slice(0, 23).reverse()]], 'rgba(30,76,30,0.22)');
  curves(ctx, [l.slice(0, 23)], 'rgba(40,84,34,0.75)', 0.45);
}

const skunkCabbage = {
  group: 'arum', level: 2, similar: ['dokudami', 'easterLily'],
  box: [-79, -57, 87, 67],
  draw(ctx) {
    const G = 60;
    soilShadow(ctx, -64, 76, G + 2, 3.6);
    // わかい はは つつみと いっしょに 出る。はばが ひろく、先は まるみが あって みじかく とがる（ほそながく 先を のばすと スパティフィラムの は に なる）。
    // ねもとは となりの 花の くきの うしろに かくす（じめんの 線で まっすぐ 切ると、切りぬいた 紙を 立てた ように 見えた）
    const wide = { slim: 0.66, pos: 0.56 };
    skunkLeaf(ctx, [[-27, G], [-48, 36], [-64, 10], [-72, -18]], 25, 4, wide);
    skunkLeaf(ctx, [[-28, G], [-46, 50], [-60, 42], [-74, 40]], 14, 6, wide);
    skunkLeaf(ctx, [[46, G], [59, 47], [69, 33], [77, 14]], 21, 5, wide);
    // よこを むいた 花: ほは つつみの 中に 立ち、上の はんぶんが 手前の ふちから 出る（ほを 外へ はなすと、べつの ぼうを さした ように 見える）
    skunkHood(ctx, 43, G - 0.4, 90, { yaw: 1.24, tilt: 0.02, wide: 1.12, open: 1, hook: 0.05, seed: 2, foot: 1, club: { from: 0.2, to: 0.64, w: 0.132, lean: 0, z: 0, out: 0.17 } });
    skunkSheath(ctx, 41, 55.4, G + 0.6, 53.2, G - 15);
    skunkHood(ctx, -22, G + 0.6, 112, { yaw: 0.34, tilt: -0.05, wide: 1.04, open: 1.06, seed: 1, foot: 1, club: { from: 0.26, to: 0.68, w: 0.116 } });
    skunkSheath(ctx, -21, -8.2, G + 1.4, -11.6, G - 8);
    skunkSheath(ctx, -33, -15, G + 1.6, -31, G - 17);
    // ひらきはじめの 小さい 花: ねもとから つぎつぎに 出る（じめんから じかに 花が 出る ところが、えの ながい カラーとの ちがい）
    skunkHood(ctx, 17, G + 1.6, 44, { yaw: 0.45, tilt: -0.04, wide: 0.82, open: 0.95, hook: 0.16, seed: 4, lapV: 0.8, foot: 1, club: { from: 0.3, to: 0.62, w: 0.135 } });
    skunkSheath(ctx, 14.2, 20.8, G + 1.2, 14, G - 6);
  },
};

export const SPECIES = { cyclamen, poinsettia, balloonFlower, henbitDeadnettle, skunkCabbage };

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。null = 2まいめの 絵だけで 見える しるし）。
// よこから 引く 線が 花や つぼみを かくさない ように、それぞれの ところの 外がわの はしに 置く
export const MARK_POINTS = {
  cyclamen: [[-18.5, -74], [-57, 36], [73, 7], [-7, 53]],
  poinsettia: [[-61, -5], [45, -35], [-61, -20], [62, -6]],
  balloonFlower: [[42, -50], [-40, -55], [-33, -40.8], [40.5, 48]],
  henbitDeadnettle: [[36, 39.5], [-60.5, -34], [49, 14], [22.5, -51]],
  skunkCabbage: [[-45.5, -27], [55.4, 6], [-72.5, 2], null],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
// なつの ミズバショウ: 名前の もとに なった とても 大きな はが 立つ。おなじ かぶ なので ねもとの 場所と かげは 1まいめと そろえる。
// ねもとには、しおれはじめた さいごの 花を のこす（白い つつみが ないと 何の は か わからず、ギボウシや 野菜に 見えた。
// ちゃいろに かれた つつみと みどりの ほ だけに すると、皮の ついた トウモロコシに 見えた）。
// 花は 1まいめより ずっと 小さく 見える = はが それだけ 大きく なった しるし
skunkCabbage.alt = {
  box: [-76, -86, 80, 66],
  draw(ctx) {
    const G = 60;
    soilShadow(ctx, -48, 56, G + 2, 3.8);
    // は 1まい = ふとく 白っぽい さや（え）＋ は。さやは まんなかの 1つの かぶへ むかって かさなり、下は まるく じめんに はいる
    // （ぜんぶ おなじ 高さで まっすぐ 切ると、ほそく 切った 紙を ならべた ように 見えた）。
    // よこの 脈は まんなかの すじから 羽の ように 出る（先まで ならんで 走る 線に すると ギボウシの は に なる）
    const big = (spine, w, seed, o = {}) => {
      skunkLeaf(ctx, spine, w, seed, { midW: 3.4, neck: 0.34, fat: 0.5, veins: 11, skip: 2, ang: 0.8, vEnd: 0.95, wave: 0.03, slim: 0.72, pos: 0.54, ...o });
      // さやは はの つけねに かさねて、上の ほうで はの 色へ とけこませる（さかいめを 線で くぎると、はを さしこんだ ように 見える）
      const l = o.sheathL ?? 40, b = o.sheath ?? 5.4;
      const c = resample(spine, 32).filter((p, i, a) => a.slice(1, i + 1).reduce((d, q, k) => d + Math.hypot(q[0] - a[k][0], q[1] - a[k][1]), 0) < l);
      const n = c.length - 1;
      const side = (sg) => c.map((p, i) => { const [q0, q1] = [c[Math.max(0, i - 1)], c[Math.min(n, i + 1)]]; const d = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1; const h = sg * b * (0.66 + 0.34 * Math.sin(clamp(i / n / 0.3) * PI * 0.5) - 0.52 * clamp((i / n - 0.3) / 0.7)); return [p[0] - ((q1[1] - q0[1]) / d) * h, p[1] + ((q1[0] - q0[0]) / d) * h]; });
      const [u, v] = [side(-1), side(1)];
      const fade = (list) => lgrad(ctx, c[0][0], c[0][1], c[n][0], c[n][1], list);
      const foot = [(u[0][0] + v[0][0]) / 2 - (c[1][0] - c[0][0]) * 0.6, Math.max(u[0][1], v[0][1]) + 1.2];
      shape(ctx, [foot, ...u, ...v.slice().reverse()], fade(o.far ? ['#a9c47e', '#96b86c', 'rgba(140,176,100,0)'] : ['#cadc9e', '#b4d084', 'rgba(164,200,112,0)']));
      curves(ctx, [[...u.slice(0, n - 1).reverse(), foot, ...v.slice(0, n - 1)]], fade(['#6c8c4c', '#5c7e40', 'rgba(92,126,64,0)']), 0.45);
      curves(ctx, [-0.5, 0.5].map((k) => c.slice(1, n - 1).map((p, i) => { const e = k < 0 ? u[i + 1] : v[i + 1]; return [p[0] + (e[0] - p[0]) * 0.55, p[1] + (e[1] - p[1]) * 0.55]; })), fade(['rgba(88,126,58,0.5)', 'rgba(88,126,58,0.4)', 'rgba(88,126,58,0)']), 0.35);
    };
    big([[1, G - 3], [-4, 18], [-14, -30], [-18, -84]], 43, 1, { far: true });
    big([[7, G - 3], [17, 18], [33, -26], [40, -77]], 41, 2, { far: true });
    big([[-4.6, G + 0.4], [-10, 42], [-23, 18], [-49, -14], [-66, -48]], 39, 3);
    big([[12.6, G + 0.4], [18, 42], [32, 20], [60, -4], [78, -33]], 37, 4);
    big([[9, G - 2], [23, 44], [44, 34], [62, 32], [80, 39]], 25, 8, { up: 0.75, sheath: 4.4, sheathL: 26 });
    big([[-1, G - 2], [-17, 43], [-39, 31], [-58, 28], [-76, 34]], 26, 7, { sheath: 4.4, sheathL: 26 });
    // さいごの 花: しおれて よこへ たおれ、つけねは 手前の はの うしろに かくれる（手前に まっすぐ 立てると、はった シールや ニンニクに 見えた）
    skunkHood(ctx, 0.6, G - 5, 60, { yaw: 0.5, lapV: 0.9, tilt: -0.62, wide: 0.86, open: 0.86, hook: 0.34, seed: 1, fade: 1.3, club: { from: 0.27, to: 0.68, w: 0.125 } });
    // 2つめは ずっと 小さく、もっと かれて 低く たおれて いる（左右 そっくりだと 動物の みみに 見える）
    skunkHood(ctx, 8.4, G - 5, 42, { yaw: -0.6, lapV: 0.9, tilt: 0.95, wide: 0.84, open: 0.84, hook: 0.36, seed: 6, fade: 1.8, club: { from: 0.27, to: 0.66, w: 0.125 } });
    big([[4, G + 1.6], [7, 26], [11, -14], [5, -60]], 42, 6, { sheath: 6 });
  },
  marks: [[3, -65, -26]],
};
