// catalog/plant21.js — しょくぶつの ずかん画: 花と ふしぎな しょくぶつ（v0.46.0 で 足した 5種）。部品は plant.js、まがった 面と はの 作り方は plant17.js と 同じ。
//
// mothOrchid コチョウラン / fourOClock オシロイバナ / aloe アロエ（キダチアロエ） / titanArum ショクダイオオコンニャク / waterHyacinth ホテイアオイ
//
// かくにん: 写真の サイトは ひらけなかった ので、5種とも 図鑑や 植物誌の 文（形・はば・数・色）だけで くらべた。写真で くらべた ものは ない。
// どの 絵も、かげだけに しても 花・み・はが はなれて 見える ように おく。

import { PI, trace, shape, within, lgrad, rgrad, vgrad, seeded, resample, snake, ell } from '../draw.js';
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

// ---------- は 1まい ----------
// spine = まんなかの 線（つけね → 先）、w = はば、up・down = 線の 左右の はばの わりあい（かたほうを せまく すると 横を むいた はに なる）。
// teeth・depth・even = ふちの ぎざぎざ（かず・ふかさ・ふぞろい）、corners = [[いち 0〜1, がわ -1/1, 出かた], …] あさい かど、pos = いちばん ひろい 所、fat・slim = つけねがわ・先がわの ほそり、
// tone = [光の がわ, ふつう, かげの がわ]、root = つけねに かさねる 色（[色, どこまで]）、dark = かげの 色、vein = 脈の 色、puff = 脈の あいだの ふくらみの あかるさ、
// ang = よこの 脈が 先へ ながれる ぐあい、wave = ふちの うねり、lite = これより せまい はは 細かい 脈を はぶく、vEnd = 脈の 先が とどく いちばん 先（1 より 小さく すると、かげも 先で かどに なって、大きな はの 先から はみでない）、skip = つけねから 何本めまでの 脈を はぶくか（ほかの はの 下に かくれる ところ）、neck = つけねを ほそい えに する（1 = しない、小さいほど ほそい）、map = さいごに 点を うごかす（ななめに たおした 花の 面に のせる とき）
function blade(ctx, spine, w, { teeth = 0, depth = 0.1, even = 1, corners = [], pos = 0.42, fat = 0.8, slim = 1.1, up = 1, down = 1, tone, dark = '18,44,20', edge, edgeW = 0.45, vein, veinW = 0.36, midW = 0.85, veins = 6, puff = 'rgba(240,250,222,0.16)', root = null, ang = 1, wave = 0.02, neck = 1, lite = 13.5, skip = 0, vEnd = 1, net = null, seed = 1, map = null }) {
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
  if (small) lines(ctx, vs, vein, veinW, true);
  else curves(ctx, vs, vein, veinW);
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
  polys(ctx, [rib(0, 1, 1)], vein);
  return { out, at };
}

// はば wf(t) の おび（つけね → 先）。厚い は・はなびらの 地に する。at(t, v) = 中の 点（v = -1 が 進む むきの 左、1 が 右）、out = りんかく
function band(spine, wf, N = 24, blunt = false) {
  const c = resample(spine, N + 1);
  const nor = c.map((_, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });
  const at = (t, v) => {
    const x = clamp(t) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const f = x - i, h = v * wf(clamp(t));
    return [c[i][0] + (c[i + 1][0] - c[i][0]) * f + (nor[i][0] + (nor[i + 1][0] - nor[i][0]) * f) * h, c[i][1] + (c[i + 1][1] - c[i][1]) * f + (nor[i][1] + (nor[i + 1][1] - nor[i][1]) * f) * h];
  };
  const side = (v, t0 = 0, t1 = 1, n = N) => Array.from({ length: n + 1 }, (_, i) => at(t0 + ((t1 - t0) * i) / n, v));
  const out = [...side(-1).slice(0, -1), blunt ? at(1, 0) : [...at(1, 0), 1], ...side(1).reverse().slice(1)];
  // t0〜t1・v0〜v1 の おび（つや・かげ・みぞ）
  const strip = (v0, v1, t0 = 0, t1 = 1, n = N) => [...side(v0, t0, t1, n), ...side(v1, t0, t1, n).reverse()];
  return { c, at, side, out, strip };
}

// ---------- コチョウラン ----------
// 花は 1つずつ 5つの 数で きめる: うしろに ほそい がく 3まい（うえ・ひだりした・みぎした）、その 前に よこへ ひろい 花びら 2まい、まんなかに 3つに わかれた ちいさな くちびる。
// 白い カードの 上でも 形が わかる ように、つけねと 下がわに 灰みどりの かげを つけ、ふちに 灰みどりの 線を ひく。
const MOTH_SEPAL = [[0.05, 0, 1], [0.24, -0.12], [0.5, -0.235], [0.74, -0.24], [0.92, -0.13], [0.99, 0], [0.92, 0.13], [0.74, 0.24], [0.5, 0.235], [0.24, 0.12]];
const MOTH_PETAL = [[0.03, -0.04, 1], [0.13, -0.24], [0.3, -0.5], [0.54, -0.63], [0.79, -0.58], [0.97, -0.36], [1.02, -0.07], [0.92, 0.2], [0.7, 0.36], [0.44, 0.33], [0.22, 0.17], [0.07, 0.06]];
// (x, y) = まんなか、R = はばの はんぶん、yaw = よこむき（＋ = みぎを むく）、roll = 絵の 中での かたむき、cup = 花びらが 手前へ すぼむ ぐあい（さきはじめ）、
// wide = 花びらの よこの ひろさ、frill = ふちの うねり。1つずつ かえる（おなじ 花を ならべると はんこや シールに 見えた）
function mothFlower(ctx, x, y, R, { yaw = 0, roll = 0, seed = 1, cup = 0.16, wide = 1, frill = 1 } = {}) {
  const q = seeded(seed * 131 + 7);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
  // 花の 面は うすい さらの ように 外がわが すこし 手前へ そる（よこを むくと、とおい がわの 花びらが みじかく 見える）
  const M = (p) => {
    const z = cup * (p[0] * p[0] + p[1] * p[1]) + (p[3] ?? 0);
    const a = (p[0] * cy + z * sy) * R, b = p[1] * R;
    const o = [x + a * cr - b * sr, y + a * sr + b * cr];
    if (p[2]) o.push(1);
    return o;
  };
  const W = () => 1 + (q() - 0.5) * 0.1;
  const spin = (pts, a, s = 1) => pts.map((p) => [(p[0] * Math.cos(a) - p[1] * Math.sin(a)) * s, (p[0] * Math.sin(a) + p[1] * Math.cos(a)) * s, p[2]]);
  const O = M([0, 0]);
  const reach = R * (0.92 + q() * 0.2); // 白さの ひろがりも 花ごとに すこし ちがう
  const white = (deep) => rgrad(ctx, O[0], O[1], reach, [deep, '#eaefe3', '#fafbf8', '#ffffff', '#f0f3ec']);
  const edge = '#87957f';
  // すじは つけねから 先へ おうぎの ように ひろがる（とても うすく）
  const rays = (list) => curves(ctx, list.map((l) => l.map(M)), 'rgba(142,160,134,0.36)', 0.24);
  for (const [a, s, fat] of [[-PI / 2 + (q() - 0.5) * 0.3, 0.94 + q() * 0.09, 0.9 + q() * 0.22], [PI / 2 - 0.58 - q() * 0.2, 0.92 + q() * 0.07, 0.9 + q() * 0.2], [PI / 2 + 0.58 + q() * 0.2, 0.92 + q() * 0.07, 0.9 + q() * 0.2]]) {
    const pts = spin(MOTH_SEPAL.map((p) => [p[0], p[1] * W() * fat, p[2]]), a, s);
    shape(ctx, pts.map(M), white('#cbd8bd'), edge, 0.42);
    // がくは 花びらの うしろなので、まんなかがわに 花びらの かげが おちる
    shape(ctx, spin(MOTH_SEPAL.map((p) => [p[0] * 0.72, p[1] * 0.94 * fat, p[2]]), a, s).map(M), rgrad(ctx, O[0], O[1], R * 0.72, ['rgba(104,124,96,0.42)', 'rgba(116,136,108,0.26)', 'rgba(130,150,122,0)']));
    rays([-0.09, 0, 0.09].map((v) => spin([[0.3, v * 0.7], [0.6, v * 1.35], [0.88, v * 0.7]], a, s)));
  }
  for (const sg of yaw >= 0 ? [-1, 1] : [1, -1]) {
    const tip = (q() - 0.5) * 0.26, k = 0.95 + q() * 0.09, tall = 0.93 + q() * 0.15, ph = q() * 6, bend = 1.7 + q() * 0.9;
    // ふちは ゆるく ふぞろいに うねる（まんまるだと 皿や 紙に 見える）
    const flip = (pts) => spin(pts, tip).map((p) => [p[0] * sg * k * wide, p[1] * k * tall, p[2]]);
    const ruff = (p, i) => { const f = p[0] > 0.25 ? 1 + frill * (0.035 * Math.sin(i * bend + ph) + (q() - 0.5) * 0.03) : 1; return [p[0] * f, p[1] * f, p[2]]; };
    const pts = flip(MOTH_PETAL.map(ruff));
    shape(ctx, pts.map(M), white('#c6d4b6'), edge, 0.46);
    // 下の はんぶんの うすい かげ（光は 上から）と、上の ふちの まるみ
    const a = M([0.5 * sg, -0.3]), b = M([0.5 * sg, 0.4]);
    shape(ctx, flip([[0.05, 0.03, 1], [0.35, 0.02], [0.72, 0.0], [0.98, -0.07], [0.88, 0.18], [0.68, 0.33], [0.43, 0.3], [0.22, 0.16], [0.07, 0.06]]).map(M), lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(134,154,126,0)', 'rgba(134,154,126,0.08)', `rgba(112,134,106,${0.26 + q() * 0.16})`]));
    // うねりの やわらかい くぼみ: つけねから 外へ 1すじ（いちは 花びらごとに ちがう）
    const an = -0.62 + q() * 0.6, hw = 0.1 + q() * 0.05, ray = (d, r) => [Math.cos(an + d) * r, Math.sin(an + d) * r];
    shape(ctx, flip([ray(0, 0.26), ray(-hw, 0.6), ray(-hw * 0.7, 0.86), ray(0, 0.9), ray(hw * 0.7, 0.84), ray(hw, 0.58)]).map(M), 'rgba(126,148,118,0.11)');
    rays([[-1.12, 0.6], [-0.86, 0.78], [-0.56, 0.88], [-0.26, 0.92], [0.04, 0.88], [0.32, 0.68]].map(([an, r]) => flip([[Math.cos(an * 0.9) * r * 0.24, Math.sin(an * 0.9) * r * 0.24], [Math.cos(an * 0.96) * r * 0.62, Math.sin(an * 0.96) * r * 0.62], [Math.cos(an) * r * 0.93, Math.sin(an) * r * 0.93]])));
  }
  // くちびる: うしろの かげ → まんなかの いた（下へ のびて 先に 2本の ひげ）→ よこの いた 2まい（うちがわへ まきあがる）→ ずいちゅう。
  // 花の 面より 手前へ とびだして いるので、ななめを むいた 花では むいた ほうへ ずれる
  const lean = (q() - 0.5) * 0.12;
  const L = (pts) => pts.map((p) => M([p[0] * Math.cos(lean) - p[1] * Math.sin(lean), p[0] * Math.sin(lean) + p[1] * Math.cos(lean), p[2], 0.17]));
  shape(ctx, L(ell(0.01, 0.2, 0.25, 0.3, 14)), rgrad(ctx, ...L([[0, 0.2]])[0], R * 0.3, ['rgba(92,108,80,0.5)', 'rgba(92,108,80,0.24)', 'rgba(92,108,80,0)']));
  // まんなかの いたは 白くて、よこへ はりだす うでと まるい 先の「いかり」の 形（とがった だいだい色の 三角に すると、鳥の くちばしに 見えた）
  const curl = 0.08 + q() * 0.07;
  curves(ctx, [[[-0.01, 0.56], [-0.05, 0.66], [-curl - 0.03, 0.65], [-curl - 0.05, 0.58]], [[0.01, 0.56], [0.06, 0.67], [0.24 - curl, 0.65], [0.25 - curl, 0.57]]].map(L), 'rgba(176,150,96,0.85)', 0.32);
  const arm = 0.94 + q() * 0.14;
  const mid = L([[-0.07, 0.1], [-0.06, 0.23], [-0.11 * arm, 0.29], [-0.24 * arm, 0.31, 1], [-0.12 * arm, 0.375], [-0.07, 0.42], [-0.055, 0.54], [0, 0.6], [0.055, 0.54], [0.07, 0.42], [0.12 * arm, 0.375], [0.24 * arm, 0.31, 1], [0.11 * arm, 0.29], [0.06, 0.23], [0.07, 0.1]]);
  const [m0, m1] = L([[0, 0.12], [0, 0.6]]);
  shape(ctx, mid, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['#f3b81c', '#f9d549', '#fdf3c4', '#ffffff', '#f4f3ea']), '#a5a184', 0.3);
  const streak = (pts) => polys(ctx, pts.map(L), '#c2182c');
  for (const sg of [-1, 1]) {
    const lift = 0.94 + q() * 0.14;
    // よこの いたは ななめ上へ ひらく（まっすぐ 立てると ウサギの 耳に 見えた）。つけねの きいろは ふちの 手前で 白へ とける
    const lobe = L([[0.02, 0.17], [0.09, 0.05], [0.17, -0.07], [0.3, -0.16], [0.385, -0.11], [0.375, 0.02], [0.3, 0.14], [0.17, 0.225], [0.05, 0.25]].map((p) => [p[0] * sg * lift, p[1] * lift]));
    const [a, b] = L([[0.04 * sg, 0.2], [0.34 * sg, -0.1]]);
    shape(ctx, lobe, lgrad(ctx, a[0], a[1], b[0], b[1], ['#f2b01a', '#f9d044', '#fdf0b8', '#ffffff', '#f6f6f0']), '#a5a184', 0.3);
    // あかい すじは つけねから おうぎの ように ひろがる 5本（かたまりに すると、2つの 目に 見えた）。長さ・まがりは 1本ずつ ちがう
    const fan = [[-1.08, 0.23], [-0.9, 0.31], [-0.68, 0.35], [-0.43, 0.32], [-0.16, 0.24]];
    streak(fan.map(([an, r]) => {
      const l = r * (0.8 + q() * 0.34), t = an + (q() - 0.5) * 0.1, w = 0.015 + q() * 0.007, c = Math.cos(t), k = Math.sin(t);
      const at = (d, v) => [(0.045 + c * d - k * v) * sg * lift, (0.18 + k * d + c * v) * lift];
      return [at(0.05, -w * 0.5), at(l * 0.5, -w * 1.2), at(l, 0), at(l * 0.5, w * 1.2), at(0.05, w * 0.5)];
    }));
  }
  // まんなかの いたの つけねにも、よこに はしる みじかい あかい すじ（花ごとに 数と いちが ちがう）
  streak(Array.from({ length: 3 }, (_, i) => { const y0 = 0.255 + i * 0.045 + (q() - 0.5) * 0.012, h = 0.07 - i * 0.012 + (q() - 0.5) * 0.03, d = (q() - 0.5) * 0.03; return [[-h, y0 + 0.012 + d], [0, y0 - 0.012], [h, y0 + 0.01 - d], [0, y0 + 0.012]]; }));
  // まんなかの こぶ: 小さい きいろの 2つの もりあがり
  const s = 0.85 + q() * 0.25;
  const knob = L([[-0.05 * s, 0.13], [0.05 * s, 0.13], [0.085 * s, 0.19], [0.055 * s, 0.245], [0, 0.225], [-0.055 * s, 0.245], [-0.085 * s, 0.19]]);
  shape(ctx, knob, lgrad(ctx, knob[0][0], knob[0][1], knob[3][0], knob[3][1], ['#eda51a', '#f9c62c', '#ffe05a']), 'rgba(176,112,20,0.6)', 0.26);
  const col = L([[-0.06, -0.1], [0, -0.14], [0.06, -0.1], [0.075, 0.03], [0.045, 0.13], [0, 0.15], [-0.045, 0.13], [-0.075, 0.03]]);
  const [c0, c1] = L([[-0.07, -0.1], [0.07, 0.12]]);
  shape(ctx, col, lgrad(ctx, c0[0], c0[1], c1[0], c1[1], ['#ffffff', '#f6f3ea', '#d9cfc0']), '#8c8472', 0.36);
}
// つぼみ: うすい みどりの まるい たまご形。がくの あわせめの すじを 入れる
function mothBud(ctx, x, y, ang, len, w) {
  const P = (pts) => place(pts, x, y, ang);
  const out = P([[0, -w * 0.12], [len * 0.2, -w * 0.4], [len * 0.55, -w * 0.5], [len * 0.88, -w * 0.3], [len, 0], [len * 0.88, w * 0.3], [len * 0.55, w * 0.5], [len * 0.2, w * 0.4], [0, w * 0.12]]);
  const [a, b] = [Math.min(...out.map((p) => p[0])), Math.min(...out.map((p) => p[1]))];
  shape(ctx, out, rgrad(ctx, a + w * 0.35, b + w * 0.3, len * 1.05, ['#fbfdf3', '#e4edcd', '#b7ca92', '#94ad6e']), '#6f8652', 0.42);
  curves(ctx, [P([[len * 0.04, 0], [len * 0.5, w * 0.12], [len * 0.97, 0.02]]), P([[len * 0.1, -w * 0.2], [len * 0.5, -w * 0.26], [len * 0.9, -w * 0.1]])], 'rgba(110,136,80,0.55)', 0.32);
}
// は: かわの ように あつくて かたい。すじは まんなかの くぼみ 1本だけ（たての すじを ならべると スズランの は に なる）。厚みは ふちの あかるい おびで 見せる
function mothLeaf(ctx, spine, w, { far = false, face = -1, up = 1, down = 1 } = {}) {
  const wf = (t) => (w / 2) * (t < 0.55 ? 0.34 + 0.66 * Math.sin((t / 0.55) * PI * 0.5) ** 1.2 : Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2.2) ** 0.6);
  const B = band(spine, wf, 28, true);
  const a = (t, v) => B.at(t, v * (v < 0 ? up : down));
  // 先は まるいので、先の ほうほど こまかく 点を とる（あらいと 切った ように かくばる）
  const ts = Array.from({ length: 26 }, (_, i) => 1 - (1 - i / 26) ** 1.9);
  const out = [...ts.map((t) => a(t, -1)), a(1, 0), ...ts.slice().reverse().map((t) => a(t, 1))];
  const st = (v0, v1, t0, t1) => [...Array.from({ length: 13 }, (_, i) => a(t0 + ((t1 - t0) * i) / 12, v0)), ...Array.from({ length: 13 }, (_, i) => a(t1 - ((t1 - t0) * i) / 12, v1))];
  const [p0, p1] = [a(0.5, face), a(0.5, -face)];
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], far ? ['#4c8a45', '#3a7439', '#2b5a2e'] : ['#6fae56', '#4a8f42', '#357537', '#2a6030']), '#234c26', 0.55);
  // まんなかの くぼみ: くぼみの 手前がわは くらく、むこうがわは あかるい
  polys(ctx, [st(0, 0.34 * -face, 0.02, 0.93)], 'rgba(20,60,28,0.16)');
  polys(ctx, [st(0, 0.14 * -face, 0.02, 0.95)], 'rgba(18,54,26,0.28)');
  polys(ctx, [st(0, 0.07 * face, 0.02, 0.94)], 'rgba(206,232,170,0.5)');
  // ぶあつい ふち
  polys(ctx, [st(-face * 0.98, -face * 0.84, 0.12, 0.93)], 'rgba(176,212,140,0.55)');
  // つや: 光の がわに ひろく うすい 光を 2だん
  if (!far) {
    const lens = (v, h, t0, t1) => [-1, 1].flatMap((sg) => Array.from({ length: 11 }, (_, i) => { const k = sg < 0 ? i / 10 : 1 - i / 10; return a(t0 + (t1 - t0) * k, face * (v + sg * h * Math.sin(PI * k) ** 0.7)); }));
    for (const [h, al] of [[0.3, 0.08], [0.22, 0.09], [0.13, 0.12]]) shape(ctx, lens(0.55, h, 0.2 + h * 0.3, 0.9 - h * 0.4), `rgba(240,252,222,${al})`);
  }
  // つけね（かさなる ところ）の かげ
  const [r0, r1] = [a(0, 0), a(0.3, 0)];
  polys(ctx, [st(-0.99, 0.99, 0, 0.3)], lgrad(ctx, r0[0], r0[1], r1[0], r1[1], ['rgba(20,48,22,0.5)', 'rgba(20,48,22,0)']));
}
// ね: 木に はりつく 灰みどりの ふとい ね。先だけ きみどり（この ランは つちや はちが なくても 生きる）。
// つやを つけず、太さを ふぞろいに して、こまかい むらを のせる（おなじ 太さに 光の すじを 入れると、ビニールの くだに 見えた）
function mothRoot(ctx, pts, w, seed) {
  const q = seeded(seed * 47 + 3);
  const S = stalk(ctx, pts, [w * 1.12, ...Array.from({ length: 7 }, (_, i) => w * (1.04 - i * 0.055 + q() * 0.16)), w * 0.56, w * 0.36], ['#d3d9c8', '#a3ad98'], '#77826f', 0.4, 34);
  const n = S.up.length - 1;
  // つけねは はと くきの かげ（くきから 出て いる ことが わかる）
  polys(ctx, [[...S.up.slice(0, 9), ...S.down.slice(0, 9).reverse()]], lgrad(ctx, S.c[1][0], S.c[1][1], S.c[8][0], S.c[8][1], ['rgba(58,72,50,0.72)', 'rgba(58,72,50,0.4)', 'rgba(58,72,50,0)']));
  const at = (t, v) => { const i = Math.round(clamp(t) * n); return [(S.up[i][0] * (1 - v) + S.down[i][0] * (1 + v)) / 2, (S.up[i][1] * (1 - v) + S.down[i][1] * (1 + v)) / 2]; };
  const spots = (k) => Array.from({ length: k }, () => { const p = at(0.04 + q() * 0.78, (q() - 0.5) * 1.5); return [p[0], p[1], w * (0.03 + q() * 0.055)]; });
  dotsOf(ctx, spots(30), 'rgba(236,240,228,0.65)');
  dotsOf(ctx, spots(22), 'rgba(112,126,104,0.34)');
  // 先の きみどりは 6くらいの 長さで すこしずつ まざる
  const k = Math.max(0, n - Math.round((n * 9) / S.c.reduce((l, p, i) => l + (i ? Math.hypot(p[0] - S.c[i - 1][0], p[1] - S.c[i - 1][1]) : 0), 0)));
  const [a, b] = [S.c[k], S.c[n]];
  polys(ctx, [[...S.up.slice(k), ...S.outline.slice(n + 1, S.outline.length - n - 1), ...S.down.slice(k).reverse()]], lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(146,186,84,0)', 'rgba(146,186,84,0.55)', 'rgba(140,182,78,0.92)']));
}
const MOTH_STEM = [[-22, 44], [-31, 18], [-41, -14], [-35, -46], [-8, -68], [30, -66], [60, -46], [75, -20], [79, 0]];
const mothOrchid = {
  group: 'gardenOrchid', level: 2, similar: ['lilyOfValley', 'easterLily'],
  box: [-81, -92, 93, 68],
  draw(ctx) {
    // ねは ぜんぶ、はの すぐ 下の みじかい くきから 出る。くきと はの つけねは あとから 描いて、はしを かくす
    mothRoot(ctx, [[-22, 49], [-38, 53], [-55, 51], [-73, 59]], 4.4, 1);
    mothRoot(ctx, [[-12, 50], [0, 57], [17, 55], [33, 62]], 4.6, 2);
    mothRoot(ctx, [[-19, 50], [-26, 55], [-28, 61], [-38, 65]], 4, 3);
    mothRoot(ctx, [[-15, 50], [-13, 56], [-8, 60], [-1, 65]], 3.6, 4);
    mothRoot(ctx, [[-11, 48], [4, 51], [17, 49], [25, 53]], 3.3, 5);
    shape(ctx, [[-23.4, 44], [-24, 49], [-22, 52.6], [-16.6, 54], [-11.6, 52.4], [-9.8, 48], [-10.4, 44]], lgrad(ctx, -24, 0, -9, 0, ['#cdd6a8', '#a4b57a', '#6f8450']), '#5f7046', 0.4);
    mothLeaf(ctx, [[-15, 46], [-10, 36], [4, 23], [26, 17], [46, 22]], 23, { far: true, up: 0.7 });
    mothLeaf(ctx, [[-17, 45], [-27, 35.6], [-42, 25], [-60, 22], [-76, 30]], 22, { far: true, face: 1, down: 0.75 });
    const S = snake(MOTH_STEM, [3, 2.8, 2.7, 2.5, 2.3, 2.1, 1.8, 1.5, 1.1], 60);
    // 花の えは くきから 左右 こうごに 出て、花は みんな 手前を むくが、2つは ななめ、先の 1つは ひらきはじめ。先の ほうほど あとから さくので すこし 小さい。[くきの 何番目の 点, 花の いち, 大きさ, むきなど]
    const F = [
      [17, -62, -12, 20.6, { yaw: -0.92, roll: -0.1, wide: 1.06 }], [22, -24, -30, 20.4, { yaw: -0.1, roll: 0.1, wide: 0.97, frill: 1.2 }],
      [28, -41, -62, 19.4, { yaw: -0.22, roll: -0.12, wide: 1.04 }], [35, 3, -51, 20.6, { yaw: 0.1, roll: 0.06, frill: 0.8 }],
      [40, 24, -71, 19.6, { yaw: 0.88, roll: -0.08, wide: 1.06 }], [46, 41, -38, 18.6, { yaw: 0.16, roll: 0.16, wide: 0.95, frill: 1.3 }],
      [51, 67, -53, 15.6, { yaw: 0.46, roll: 0.04, cup: 0.42, wide: 0.86, frill: 0.6 }]];
    const buds = [[55, 84, -22, 0.2, 9.5, 8], [57, 68, -10, 2.1, 8, 6.8], [59, 81, 2, 1.2, 6.4, 5]];
    // えは くきより 先に 描いて、つけねを くきの 中に かくす。つけねは くきと おなじ みどり、花の ほうへ うすく なる
    const joint = (n, x, y, w) => {
      const a = S.c[n];
      stalk(ctx, [a, [(a[0] + x) / 2 + 1, (a[1] + y) / 2 - 2.4], [x, y]], w, lgrad(ctx, a[0], a[1], x, y, ['#6d8a45', '#93ad63', '#c3d39b', '#d3dfb4']), '#5f7a42', 0.36, 12);
    };
    for (const [n, x, y, , o] of F) joint(n, x - Math.sin(o.yaw) * 4, y, [2.2, 1.8, 1.8]);
    for (const [n, x, y] of buds) joint(n, x, y, [1.5, 1.2, 1.3]);
    stalk(ctx, MOTH_STEM, [3, 2.8, 2.7, 2.5, 2.3, 2.1, 1.8, 1.5, 1.1], ['#93b062', '#5c7a3c'], '#435c2e', 0.45, 60);
    // ふし: えの つけねごとに 小さな うろこの ような は
    for (const [n, x, y] of [...F, ...buds]) {
      const [a, b] = [S.c[n], S.c[n - 1]], d = Math.atan2(a[1] - b[1], a[0] - b[0]);
      const sg = (a[0] - b[0]) * (y - a[1]) - (a[1] - b[1]) * (x - a[0]) > 0 ? 1 : -1; // えの 出る がわ
      const s = 2.7 * (1 - n * 0.007);
      shape(ctx, place([[-1.15, -0.1 * sg], [-0.4, 0.62 * sg], [0.55, 0.86 * sg], [1.15, 0.72 * sg, 1], [0.5, 0.16 * sg], [-0.2, -0.16 * sg]], a[0], a[1], d, s), lgrad(ctx, a[0] - 1.5, a[1] - 1.5, a[0] + 1.5, a[1] + 1.5, ['#9db86a', '#6b8a45']), '#435c2e', 0.34);
    }
    for (const [, x, y, ang, len, w] of buds) mothBud(ctx, x, y, ang, len, w);
    F.slice().reverse().forEach(([, x, y, R, o], i) => mothFlower(ctx, x, y, R, { ...o, seed: i * 5 + 2 }));
    // 手前の は 2まい。つけねは ふたつおりの さやに なって くきを だき、ひだりの はの さやが みぎの はの つけねに かぶさる。
    // 花の くきは その あわせめから 出る（つけねを まるく とじて 左右から つきあわせると、ちょうネクタイや、ねの 上に おいた べつべつの 部品に 見えた）
    mothLeaf(ctx, [[-15, 47], [-8, 39.6], [8, 33.5], [36, 33], [64, 46]], 26, { up: 0.95, down: 0.9 });
    mothLeaf(ctx, [[-14, 47], [-24, 43], [-40, 37.5], [-58, 39], [-80, 53]], 23, { up: 1, down: 0.8 });
    // ひだりの はの さや: はの 上の ふちから そのまま つづき、みぎの はの つけねの 手前を まわって 下で とじる
    const rim = [[-18.2, 41.2], [-15.6, 42.2], [-12, 41.6], [-8.8, 40.2], [-7, 41.6], [-7.2, 45.2], [-9.8, 49.4], [-14.6, 52], [-20, 51.6], [-25.2, 49.2]];
    shape(ctx, [[-14, 42], [-8.6, 38.6], [-5.2, 40.6], [-5.4, 44.4], [-9, 48]], 'rgba(14,42,20,0.36)');
    shape(ctx, [[-31, 39], [-25, 39.6], ...rim, [-31, 46]], lgrad(ctx, -31, 42, -7, 46, ['rgba(60,122,58,0)', 'rgba(66,130,62,0.95)', '#4f9047', '#417f3f', '#2f6735']));
    curves(ctx, [rim], '#234c26', 0.55);
    curves(ctx, [[[-18, 42.6], [-15.4, 43.3], [-11.8, 42.7], [-9, 41.5]]], 'rgba(206,232,170,0.5)', 0.4);
    curves(ctx, [[[-34, 41.6], [-23, 44.4], [-16, 46.4], [-9.6, 44.8]], [[-31, 44], [-22, 47], [-16, 49.2], [-11.4, 47.8]]], 'rgba(20,56,26,0.26)', 0.35);
  },
};

// ---------- オシロイバナ ----------
// 花: ほそながい つつの 先が 急に ひらいて、ひらたい まるい 面に なる。ふちは 5つに あさく われ、1つずつの まんなかにも 小さな くぼみ。
// 面は 花の むき（axis）に あわせて 3つの 方向で 計算し、よこ向き・ななめ・正面を おなじ 形から 作る（よこ向きの 花で つつの 長さが はっきり 見える ことが ツツジ・アサガオとの ちがい）
const MIRA = [[132, 8, 74], [178, 14, 100], [212, 34, 128], [230, 66, 150], [244, 128, 188]];
function miraFlower(ctx, x, y, ang, L, R, { turn = 0.3, seed = 1, bend = 0.06, front = false, stamen = 1, notch = 1, shut = 0, fan = null } = {}) {
  const q = seeded(seed * 71 + 5);
  // (x, y) = つけね、ang = つつの むき、L = つつの 長さ、R = 面の 半径、turn = どれだけ 手前を むくか（0 = まよこ）、
  // notch = さけめの ふかさ、shut = まだ ひらききらない ぐあい（0〜1）、fan = おしべが そろって かたむく むき（なければ まわりへ ひらく）
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const P = (u, v) => [x + (u * ca - v * sa) * L, y + (u * sa + v * ca) * L];
  const spine = [P(0, 0), P(0.35, bend), P(0.7, bend * 0.8), P(1, 0)];
  const O = P(1, 0);
  const dir = [O[0] - spine[2][0], O[1] - spine[2][1]];
  const dl = Math.hypot(...dir) || 1;
  const F = flowerFrame(O[0], O[1], [(dir[0] / dl) * Math.cos(turn), (dir[1] / dl) * Math.cos(turn), Math.sin(turn)]);
  const f0 = q() * 6, wob = Array.from({ length: 5 }, () => 1 + (q() - 0.5) * 0.08);
  // ふちの 半径: 5つの まるい さけめと、その まんなかの 小さな くぼみ
  const rim = (phi) => {
    const a = (((phi - f0) / TAU) * 5 % 5 + 5) % 5, i = Math.floor(a), s = a - i;
    const lobe = Math.sin(PI * s) ** 0.36, nick = Math.max(0, 1 - Math.abs(s - 0.5) / 0.13);
    return (1.01 - 0.21 * notch * (1 - lobe) - 0.05 * notch * nick) * (wob[i] * (0.5 - 0.5 * Math.cos(TAU * s)) + 0.5 + 0.5 * Math.cos(TAU * s));
  };
  const r0 = 0.15;
  const f = (u, v) => {
    const phi = v * PI, a = ((phi - f0) / TAU) * 5;
    const r = R * (r0 + (rim(phi) * (1 - 0.3 * shut) - r0) * u);
    // つつの 口から ゆるい ラッパに ひらき、ふちは ほとんど ひらたい。さけめごとに うすい ひだ
    const h = R * (-0.34 * (1 - u) ** 2.4 + 0.05 * u * u) + R * (0.045 + 0.05 * shut) * u * Math.cos(TAU * a) + R * 0.42 * shut * u ** 1.5;
    return F(r, h, phi);
  };
  const tube = () => {
    stalk(ctx, spine, [R * 0.2, R * 0.2, R * 0.23, R * 0.27, R * 0.36], '#c21f72', '#7e0f4a', 0.45, 26);
    const B = band(spine, () => R * 0.1, 14);
    polys(ctx, [B.strip(-0.75, -0.1, 0.06, 0.98)], sa < 0 && ca < 0 ? 'rgba(120,8,66,0.22)' : 'rgba(255,196,222,0.4)');
    polys(ctx, [B.strip(0.25, 0.95, 0.02, 0.98)], 'rgba(116,8,64,0.34)');
  };
  const face = () => {
    const ribs = [];
    for (let i = 0; i < 5; i++) for (const d of [-0.14, 0, 0.14]) { const v = (((f0 / TAU + (i + 0.5 + d) / 5) * 2 + 1) % 2 + 2) % 2 - 1; ribs.push([[0.22, v], [0.5, v], [d ? 0.78 : 0.9, v]]); }
    sheet(ctx, f, {
      nu: 6, nv: 35, ease: 1.1, veins: ribs, vein: 'rgba(150,10,84,0.42)', veinW: 0.34, edge: '#8c1254', edgeW: 0.42,
      tone: (u, v, k, back) => {
        // のどは うすい ピンクから きいろ、その まわりは こい 色、ふちへ むかって すこし あかるく
        const c = ramp(MIRA, (back ? 0.3 : 0.42) + 0.42 * (k - 0.55) + 0.16 * u);
        return back ? c : mix([252, 206, 190], c, clamp((u - 0.0) / 0.2));
      },
    });
  };
  // のど: つつの 口は くらい あな（ぬらないと、うしろの つつの 光の すじが すけて 見えた）
  const throat = () => {
    if (turn < 0.7) return; // よこを むいた 花では 手前の 花びらに かくれる
    const hole = Array.from({ length: 18 }, (_, i) => f(0.02, (i / 9) - 1).slice(0, 2));
    const c = F(0, -R * 0.34, 0);
    shape(ctx, hole, rgrad(ctx, c[0], c[1], R * 0.2, ['#6e0c48', '#861356', '#ad2069']), 'rgba(140,18,84,0.55)', 0.3);
  };
  // おしべ 5本と、それより ながい めしべ 1本: ぜんぶ くらい のどの おくから 出て、1本ずつ べつの むき・長さに ゆるく まがる。
  // つけねは のどの 色に とけこませる（はしを 見せると、切った 太い くだを はった ように 見えた）
  const threads = () => {
    if (!stamen) return;
    const c0 = F(0, -R * 0.34, 0);
    const list = [[-0.8, 0.5, 0.34], [0.1, 0.42, 0.2], [0.82, 0.52, 0.34], [-0.36, 0.64, 0.27], [0.46, 0.68, 0.25], [0.04, 0.9, 0.3]].map(([d, h, r], i) => {
      const s = h * (0.94 + q() * 0.12), k = r * (0.9 + q() * 0.2);
      const e = fan === null ? [-1.35, 0.95, 0.2, -0.55, 1.5, -0.12][i] + (q() - 0.5) * 0.24 : fan + d * 1.25 + (q() - 0.5) * 0.12;
      return [F(R * 0.07, -R * 0.33, e), F(R * 0.1, -R * 0.1, e), F(R * k * 0.46, R * s * 0.52, e + 0.1), F(R * k, R * s, e - 0.06)].map((c) => [c[0], c[1]]);
    });
    const fade = (deep, tip) => rgrad(ctx, c0[0], c0[1], R * 0.17, [deep, deep, tip]);
    const [line, fill] = [fade('rgba(110,12,72,0)', '#8c1254'), fade('rgba(134,19,86,0)', '#f79cc6')];
    for (const l of list) { curves(ctx, [l], line, 0.9); curves(ctx, [l], fill, 0.5); } // 1本ずつ ふちを つける（まとめて ぬると、くっついて 1本の 太い くだに なる）
    const end = list.map((l) => l[3]);
    dotsOf(ctx, end.slice(0, 5).map(([a, b], i) => [a, b, 0.86 - (i % 3) * 0.07]), '#8a5a10');
    dotsOf(ctx, end.slice(0, 5).map(([a, b], i) => [a - 0.1, b - 0.12, 0.62 - (i % 3) * 0.06]), '#f7d24a');
    dotsOf(ctx, [[...end[5], 0.72]], '#8c1254'); // めしべの 先は 花と おなじ 色の 小さな たま
    dotsOf(ctx, [[end[5][0] - 0.1, end[5][1] - 0.12, 0.46]], '#f7a6cb');
  };
  if (!front) { tube(); face(); throat(); threads(); } else { threads(); face(); tube(); }
  miraCup(ctx, x, y, ang, R * 0.62, seed);
}
// 花の つけねの みどりの うけざら（さきの とがった 5つの さけめ。花が よこを むいて いる ときは ちいさな コップに 見える）
function miraCup(ctx, x, y, ang, s, seed) {
  const q = seeded(seed * 19 + 3);
  const P = (pts) => place(pts, x, y, ang, s);
  for (const [a, w, l, c] of [[-0.42, 0.2, 0.96, '#5e9040'], [0.42, 0.2, 0.9, '#477a34'], [-0.16, 0.24, 1.08, '#82b456'], [0.15, 0.24, 1.0, '#6da048']]) {
    const k = l * (0.94 + q() * 0.14), C = Math.cos(a), S = Math.sin(a);
    const t = (u, v) => [u * C - v * S - 0.12, u * S + v * C];
    shape(ctx, P([t(-0.1, -0.05), t(0.2, -w), t(0.55, -w * 0.8), [...t(k, 0), 1], t(0.55, w * 0.8), t(0.2, w), t(-0.1, 0.05)]), c, '#335c28', 0.38);
  }
}
// とじた つぼみ: 先の ほうが ふくらんだ ほそながい こんぼう。ねじれて たたまれた ひだ
function miraBud(ctx, x, y, ang, L, w, seed = 1) {
  const c = [[0, 0], [L * 0.4, w * 0.14], [L * 0.75, w * 0.1], [L, 0]];
  const pts = place(c, x, y, ang);
  stalk(ctx, pts, [w * 0.44, w * 0.46, w * 0.62, w, w * 0.92, w * 0.3], ['#ec62a2', '#a90f60'], '#7e0f4a', 0.42, 24);
  curves(ctx, [-0.2, 0.12].map((k) => place([[L * 0.5, w * (k * 0.5 + 0.1)], [L * 0.76, w * (k + 0.1)], [L * 0.99, w * k * 0.2]], x, y, ang)), 'rgba(104,6,58,0.55)', 0.36);
  miraCup(ctx, x, y, ang, w * 1.35, seed);
}
// くろい み: まるい たまご形。5本の ふとい うねが つけねから 先まで 切れずに とおり、うねの あいだに ふぞろいな しわ。
// （うねに まるい いぼを ならべると、つぶの あつまった クロイチゴや クワの みに 見えた。つぶでは なく「すじ」で 見せる）
// (x, y) = つけね、ang = 先の むき、r = はばの はんぶん。big = 2まいめの 大きい 絵（しわを こまかく）
const NUT_L = 2.35;
const nutHalf = (t) => Math.sin(PI * clamp(t) ** 0.86) ** 0.56 * (0.62 + 0.46 * (1 - t) + 0.06 * Math.sin(t * 3)) * (0.86 + 0.14 * clamp(t / 0.16));
function miraNut(ctx, x, y, ang, r, seed = 1, big = false) {
  const q = seeded(seed * 37 + 11);
  const P = (pts) => place(pts, x, y, ang, r);
  const n = big ? 18 : 12, f1 = q() * 6, f2 = q() * 6;
  // りんかく: いちばん 外の うねが そのまま ふちに なる（ゆるい でこぼこだけ）
  const side = (sg) => Array.from({ length: n - 1 }, (_, i) => { const t = (i + 1) / n; return [t * NUT_L, sg * nutHalf(t) * (1 + 0.022 * Math.sin(t * 21 + (sg < 0 ? f1 : f2)))]; });
  const out = P([[0, 0], ...side(-1), [NUT_L * 1.02, -0.1], [NUT_L * 1.02, 0.1], ...side(1).reverse()]);
  const [cx, cy] = P([[NUT_L * 0.45, 0]])[0];
  shape(ctx, out, rgrad(ctx, cx - r * 0.4, cy - r * 0.5, r * 1.9, ['#554d49', '#352f2d', '#221e1d', '#151212']), '#0c0a0a', big ? 0.55 : 0.4);
  const at = (t, th) => [t * NUT_L, Math.sin(th) * nutHalf(t) * 0.985];
  const ribs = [-1.24, -0.52, 0.2, 0.92];
  const rows = big ? 11 : 4;
  const sideLit = Math.sin(ang) * 0.46 - Math.cos(ang) * 0.62 > 0 ? 1 : -1; // うねの どちらの かたに 光が あたるか
  within(ctx, out, () => {
    // うねの あいだの しわ: よこに はしる みじかい もりあがり。長さ・ふとさ・かたむきは ふぞろい
    const dark = [], lit = [];
    ribs.forEach((th, k) => {
      const m = ribs[k + 1] ?? 1.62;
      for (let i = 0; i < rows; i++) {
        const t = 0.1 + (0.8 * (i + 0.5 + (q() - 0.5) * 0.7)) / rows, sk = (q() - 0.5) * 0.09;
        const a = th + (m - th) * (0.2 + q() * 0.16), b = th + (m - th) * (0.6 + q() * 0.24);
        dark.push(P([at(t - sk, a), at(t + 0.018, (a + b) / 2), at(t + sk, b)]));
        lit.push(P([at(t - sk - 0.03, a), at(t - 0.012, (a + b) / 2), at(t + sk - 0.03, b)]));
      }
    });
    curves(ctx, dark, 'rgba(0,0,0,0.5)', r * (big ? 0.07 : 0.1));
    curves(ctx, lit, `rgba(168,156,148,${big ? 0.34 : 0.26})`, r * (big ? 0.05 : 0.07));
    // うね: つけねと 先で ほそく、まんなかで ふとい 帯。光の がわの かたを あかるく
    const rib = (th, w, d = 0) => {
      const sd = (sg) => Array.from({ length: 13 }, (_, i) => { const t = 0.03 + (0.94 * i) / 12; const h = w * (0.5 + 0.5 * Math.sin(PI * t)) * (1 + 0.16 * Math.sin(t * 27 + th * 9)); const c = at(t, th); return [c[0], c[1] + d + sg * h]; });
      return P([...sd(-1), ...sd(1).reverse()]);
    };
    polys(ctx, ribs.map((th) => rib(th, 0.13, -sideLit * 0.09)), 'rgba(0,0,0,0.5)');
    polys(ctx, ribs.map((th) => rib(th, 0.1)), '#4b4440');
    polys(ctx, ribs.map((th) => rib(th, 0.042, sideLit * 0.035)), 'rgba(196,184,174,0.46)');
    // 右下は くらく、いちばん 下の ふちに てりかえし
    shape(ctx, out, rgrad(ctx, cx - r * 0.3, cy - r * 0.42, r * 1.7, ['rgba(255,255,255,0.1)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.3)', 'rgba(140,136,150,0.3)']));
  });
  // 先の ちいさな でっぱり（花の つつが とれた あと）
  shape(ctx, P(ell(NUT_L * 1.0, 0, 0.1, 0.17, 10)), '#5c524b', '#0c0a0a', 0.3);
}
// みを のせる ひらいた うけざら（正面〜ななめから 見た みどりの ほし形）。みより すこし 大きく ひろがり、みどりが かならず 見える
function miraSaucer(ctx, x, y, ang, r, seed = 1, big = false) {
  const q = seeded(seed * 23 + 9);
  for (const [a, l, w] of [[-1.32, 1.9, 0.62], [1.36, 1.9, 0.62], [-0.72, 2.2, 0.7], [0.78, 2.15, 0.7], [0.04, 2.0, 0.72]]) {
    const k = l * (0.94 + q() * 0.12);
    const pts = place([[0, -w * 0.4], [k * 0.4, -w], [k * 0.72, -w * 0.62], [k, 0, 1], [k * 0.72, w * 0.62], [k * 0.4, w], [0, w * 0.4]], x, y, ang + a, r);
    const [e] = place([[k, 0]], x, y, ang + a, r);
    shape(ctx, pts, lgrad(ctx, x, y, e[0], e[1], ['#5d8c3c', '#8fc060', '#a6d072']), '#345c28', big ? 0.6 : 0.42);
    curves(ctx, [[-0.4, 0.3], [0, 0], [0.4, 0.3]].map(([v]) => place([[k * 0.12, v * w * 0.5], [k * 0.5, v * w], [k * 0.86, v * w * 0.3]], x, y, ang + a, r)), 'rgba(226,244,188,0.7)', big ? 0.45 : 0.3);
  }
}
// は: つけねが ひろい（ハートに ちかい）たまご形で、先が ほそく とがる。ふちは ぎざぎざに しない
function miraLeaf(ctx, x, y, ang, L, w, { bow = 0.12, seed = 1, far = false, up = 1, down = 1, pet = 0.16 } = {}) {
  const P = (pts) => place(pts, x, y, ang, L);
  const spine = P([[pet, 0], [pet + 0.3, -bow * 0.5], [pet + 0.62, -bow * 0.4], [1 + pet, bow * 0.7]]);
  stalk(ctx, P([[0, 0], [pet * 0.6, 0.0], [pet + 0.05, -0.01]]), [1.5, 1.4, 1.3], ['#9cc46c', '#6a9446'], '#3a6230', 0.36, 8);
  return blade(ctx, spine, w, { pos: 0.24, fat: 0.36, slim: 1.02, up, down, tone: far ? ['#5f9a48', '#48833c', '#386c34'] : [['#92c866', '#66a64a', '#468439'], ['#86be5e', '#5c9c46', '#3f7a36'], ['#9ccc6c', '#70ae50', '#4c8a3c']][seed % 3], dark: '20,54,22', edge: '#2d5a28', edgeW: 0.42, vein: 'rgba(226,242,190,0.75)', veinW: 0.32, midW: 0.8, veins: 5, ang: 1.5, wave: 0.025, lite: 10, puff: 'rgba(240,252,214,0.16)', root: ['rgba(28,66,26,0.34)', 0.3], seed });
}
const fourOClock = {
  group: 'mirabilis', level: 2, similar: ['azalea', 'morningGlory', 'balsam'],
  box: [-94, -97, 102, 65],
  draw(ctx) {
    const G = 58;
    const stem = (pts, w) => { stalk(ctx, pts, w, ['#a6cc74', '#658f42'], '#3a6230', 0.45, 30); };
    // ふしは ふくらんで、すこし あかい
    const node = (x, y, r) => shape(ctx, ell(x, y, r, r * 0.72, 12), rgrad(ctx, x - r * 0.3, y - r * 0.4, r * 1.6, ['#b4d07e', '#93a45c', '#87784a']), '#4a6234', 0.36);
    soilShadow(ctx, -30, 32, G + 2, 3);
    // 左の えだは たかく、右の えだは ひくく（左右 そっくりだと しょくだいに 見える）
    const [A, B, C, D] = [[-27, -13], [5, -10], [33, 2], [1.8, 34]];
    // うしろの は（向かいあって 2まいずつ）
    miraLeaf(ctx, ...A, -1.72, 24, 16, { seed: 4, far: true });
    miraLeaf(ctx, ...C, -0.95, 24, 17, { seed: 5, far: true, bow: -0.1 });
    miraLeaf(ctx, ...B, -0.62, 22, 15, { seed: 6, far: true });
    miraLeaf(ctx, ...B, -2.6, 22, 15, { seed: 7, far: true });
    ground(ctx, this.box, G, () => {
      // えだは ふしで ふたまたに わかれながら ひろがる（1本の くきに そって 花が ならぶ ホウセンカとの ちがい）
      stem([A, [-37, -20], [-43, -31]], [2.8, 2.5, 2.2]);
      stem([A, [-25, -26], [-17, -38]], [2.8, 2.5, 2.1]);
      stem([B, [2, -24], [8, -40]], [2.8, 2.4, 2]);
      stem([C, [43, -5], [50, -16]], [2.8, 2.5, 2.2]);
      stem([C, [31, -14], [35, -27]], [2.8, 2.4, 2]);
      stem([A, [-41, -10], [-54, -11]], [2.2, 1.9, 1.7]);
      stem([C, [47, 8], [59, 8]], [2.2, 1.9, 1.7]);
      stem([B, [14, -14], [19, -23]], [2, 1.8, 1.6]);
      stem([[2, 62], [1, 46], D], [5.6, 5.2, 4.8]);
      stem([D, [-13, 12], A], [4.2, 3.6, 3]);
      stem([D, [7, 12], B], [4, 3.6, 3]);
      stem([D, [18, 21], C], [4.2, 3.6, 3]);
    });
    node(...D, 3.3); node(...A, 2.3); node(...B, 2.2); node(...C, 2.3);
    // つぼみ
    miraBud(ctx, -43, -31, -1.72, 23, 5.8, 1);
    miraBud(ctx, 50, -16, -1.35, 19, 5.2, 2);
    miraBud(ctx, 8, -40, -2.15, 15, 4.4, 3);
    // 花
    miraFlower(ctx, -42, -31, -2.86, 35.5, 17.6, { turn: 0.36, seed: 1 });
    miraFlower(ctx, 49.5, -16, -0.3, 34.5, 17.6, { turn: 0.32, seed: 2, bend: -0.06 });
    miraFlower(ctx, -17, -38, -1.95, 27, 16.4, { turn: 0.95, seed: 3, notch: 1.35, fan: 2.2 });
    miraFlower(ctx, 35, -27, -0.98, 30, 15.6, { turn: 0.5, seed: 4, bend: -0.06, notch: 0.8 });
    miraFlower(ctx, 8, -40, -1.4, 29, 15, { turn: 0.62, seed: 5, notch: 1.15, shut: 1, fan: 0.4 }); // ひらきかけ
    // み: ひらいた うけざらに 1つずつ
    miraSaucer(ctx, -54, -10, 2.6, 5.4, 1); miraNut(ctx, -52.4, -11, 2.75, 5.2, 1);
    miraSaucer(ctx, 58, 8, 0.35, 5.4, 2); miraNut(ctx, 56.6, 7.4, 0.2, 5.2, 2);
    miraSaucer(ctx, 19, -22, -1.0, 4.6, 3); miraNut(ctx, 18.4, -20.8, -1.0, 4.5, 3);
    // 手前の は
    miraLeaf(ctx, ...A, 2.3, 31, 21, { seed: 0 });
    miraLeaf(ctx, ...C, 0.95, 31, 21, { seed: 1, bow: -0.12 });
    miraLeaf(ctx, ...B, 2.1, 25, 17, { seed: 2 });
    miraLeaf(ctx, ...B, 0.8, 26, 17, { seed: 3, bow: -0.1 });
    miraLeaf(ctx, ...D, 2.8, 41, 26, { seed: 3 });
    miraLeaf(ctx, ...D, 0.24, 37, 24, { seed: 4, bow: -0.12 });
  },
};

// ---------- アロエ（キダチアロエ） ----------
// は 1まい: あつい 肉の つるぎ。つけねが いちばん ふとく、先へ ずっと ほそって とがる。上の 面は くぼみ（とい の よう）、下の 面は まるく ふくらむ。
// 厚みは「くぼんだ 上の 面」と、その 手前の ふちの 下に のぞく「まるい 下の 面（くらい おび）」で 見せる。とげは かならず ふちに ならべる（面の まんなかに ならべると もようや いぼに 見えた）。
// face = くぼんだ 面が 見える がわ（-1 = 進む むきの 左）、roll = 上の 面が どれだけ 見えるか（0 = せだけが 見える、1 = 正面）、clasp = つけねを ひろく まるく して くきを だく（うちがわの は）、
// lap = 手前へ まがって たれる は（まがった 背の ところが うちがわの はの つけねに かぶさる）、
// melt = その つけねを ひろく して しんを だかせ、ふちの 線ごと くらい すきまへ とかす（まるく とじた はしが 2つ ならぶと、上に おいた ちょうネクタイに 見えた）
const ALOE = {
  near: { back: ['#b4cfa2', '#86ab82', '#5f8a68', '#476f56'], top: ['#5a8a6a', '#7faa85'], edge: '#2f5644' },
  mid: { back: ['#9fc096', '#769f7a', '#547f62', '#3f664f'], top: ['#4e7a60', '#73a07c'], edge: '#2c5040' },
  far: { back: ['#83a585', '#648a6e', '#4c7459', '#3c604c'], top: ['#446d56', '#5f8d6c'], edge: '#2c4c3e' },
};
function aloeLeaf(ctx, spine, w, { face = -1, roll = 0.78, tone = 'mid', seed = 1, teeth = 10, clasp = false, lap = false, melt = false } = {}) {
  const q = seeded(seed * 53 + 17);
  const T = ALOE[tone];
  const wf = (t) => (w / 2) * (0.86 + 0.2 * Math.sin(PI * clamp(t / 0.5)) - 0.12 * t + (clasp || lap ? 0.12 * (1 - clamp(t / 0.3)) ** 1.5 : 0) + (melt ? 0.16 * (1 - clamp(t / 0.3)) ** 1.4 : 0)) * (1 - t ** 2.3) ** 0.95 + 0.12;
  const B = band(spine, wf, 26);
  const crest = 1 - 2 * roll; // 上の 面と 下の 面の さかい（手前の ふち）
  const v = (k) => face * k;
  const [p0, p1] = [B.at(0.35, -1), B.at(0.35, 1)];
  // 光は 左上から: 上を むいた がわを あかるく
  const up = p0[0] * 0.5 + p0[1] * 0.86 < p1[0] * 0.5 + p1[1] * 0.86;
  const [g0, g1] = up ? [p0, p1] : [p1, p0];
  // つけねは まるく とじる（まっすぐ 切ると、紙の おびを はった ように 見えた）
  const [b0, b1] = [B.at(0, 0), B.at(0.08, 0)], bl = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]) || 1;
  const heel = (k) => { const p = B.at(0, k), h = (wf(0) * (lap ? 0.5 : clasp ? 0.45 : 0.8) * Math.sqrt(1 - k * k)) / bl; return [p[0] - (b1[0] - b0[0]) * h, p[1] - (b1[1] - b0[1]) * h]; };
  const out = [...B.out, heel(0.75), heel(0.3), heel(-0.3), heel(-0.75)];
  // とげ。三角の ねもとは ひろく、先は はの 先の ほうへ かたむく
  const spikes = (k, size, lift, slant = 0.012) => Array.from({ length: teeth }, (_, i) => {
    const t = 0.12 + (0.8 * (i + 0.5 + (q() - 0.5) * 0.35)) / teeth;
    const s = (size * (1 - t * 0.55) * (0.75 + q() * 0.5)) / wf(t), d = 0.02;
    return [B.at(t - d, v(k)), B.at(t + d * 1.1 + slant, v(k + lift * s)), B.at(t + d, v(k))];
  });
  const spikeFill = tone === 'far' ? '#c9d3ae' : '#f0eecb';
  // むこうの ふちの とげは 先に 描いて はの うしろへ。せが 見える はは 両がわの りんかくだけ
  const outer = spikes(0.95, w * 0.24, 1);
  if (roll < 0.2) outer.push(...spikes(-0.95, w * 0.22, -1));
  // かぶさる ところの ほそい すきまの かげ
  if (lap && !melt) shape(ctx, [B.at(0.14, -0.9), B.at(0.05, -1.1), ...[-0.95, -0.6, 0, 0.6, 0.95].map((k) => { const p = heel(k * 0.98); return [p[0] - (b1[0] - b0[0]) / bl, p[1] - (b1[1] - b0[1]) / bl]; }), B.at(0.05, 1.1), B.at(0.14, 0.9)], 'rgba(14,30,26,0.42)');
  polys(ctx, outer, spikeFill, '#6d7a52', 0.3);
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], T.back), melt ? null : T.edge, 0.5);
  if (melt) { // ふちの 線は つけねで すきまと 同じ くらい 色に なって とける
    const [a, b] = [heel(0), B.at(0.24, 0)];
    shape(ctx, out, null, lgrad(ctx, a[0], a[1], b[0], b[1], ['#1f3a2f', '#213d32', '#27493c', T.edge]), 0.5);
  }
  if (roll > 0.2) {
    // 下の 面: 手前の ふちの 下に のぞく くらい おび
    polys(ctx, [B.strip(v(-1), v(crest), 0, 0.96)], 'rgba(22,48,38,0.4)');
    if (w > 7) polys(ctx, [B.strip(v(-1), v(-0.86), 0.05, 0.92)], 'rgba(196,222,200,0.22)');
    // 上の 面（くぼみ）: まんなかが いちばん くらい
    const n = 12;
    shape(ctx, [...B.side(v(0.97), 0, 0.985, n), ...B.side(v(crest), 0, 0.985, n).reverse()], lgrad(ctx, g0[0], g0[1], g1[0], g1[1], T.top));
    const m = (crest + 1) / 2, h = (1 - crest) / 2;
    if (tone !== 'far' && w > 7) polys(ctx, [B.strip(v(m - h * 0.45), v(m + h * 0.55), 0, 0.93)], 'rgba(22,52,42,0.13)');
    if (w > 7) polys(ctx, [B.strip(v(m - h * 0.16), v(m + h * 0.3), 0, 0.9)], 'rgba(22,52,42,0.15)');
    // むこうの ふちの うちがわ（光を うける）
    if (w > 7) polys(ctx, [B.strip(v(0.72), v(0.92), 0.08, 0.92)], 'rgba(222,240,212,0.2)');
    // 手前の ふち: 厚みの 見える あかるい 線と、そこから 下の おびへ かかる 小さい とげ
    polys(ctx, [B.strip(v(crest - 0.05), v(crest + 0.08), 0, 0.97)], 'rgba(226,240,204,0.62)');
    polys(ctx, spikes(crest, w * 0.17, -1, 0.03), spikeFill, '#5d6c48', 0.26);
  } else {
    // せ: まるい ふくらみの にぶい 光（ろうを ひいた よう）と、下の ふちの てりかえし
    if (w > 6) polys(ctx, [B.strip(-1, -0.8, 0.05, 0.92), B.strip(0.8, 1, 0.05, 0.92)], 'rgba(214,234,210,0.16)');
    for (const [a, al] of [[0.34, 0.1], [0.18, 0.13]]) {
      const sd = (sg) => Array.from({ length: 9 }, (_, i) => B.at(0.06 + 0.09 * i, v(0.15 + sg * a * Math.sin((PI * (i + 0.4)) / 8.8)))); // 両はしは ほそく きえる
      shape(ctx, [...sd(-1), ...sd(1).reverse()], `rgba(244,252,236,${al})`);
    }
  }
  // つけねの かさなりの かげ（まんなかへ むかって くらく とける）
  const [r0, r1] = [heel(0), B.at(clasp ? 0.62 : melt ? 0.2 : 0.3, 0)];
  shape(ctx, melt ? out : [...B.side(-1, 0, 0.5, 6), ...B.side(1, 0, 0.5, 6).reverse(), heel(0.6), heel(-0.6)], lgrad(ctx, r0[0], r0[1], r1[0], r1[1], melt ? ['rgba(31,58,47,1)', 'rgba(28,54,44,0.74)', 'rgba(26,50,42,0.3)', 'rgba(24,48,40,0.08)', 'rgba(20,42,34,0)'] : lap ? ['rgba(20,42,34,0.3)', 'rgba(20,42,34,0)', 'rgba(20,42,34,0)', 'rgba(20,42,34,0)'] : ['rgba(20,42,34,0.86)', 'rgba(20,42,34,0.42)', 'rgba(20,42,34,0)', 'rgba(20,42,34,0)']));
  // 先は すこし あかちゃいろ
  polys(ctx, [B.strip(-1, 1, 0.93, 1)], 'rgba(168,112,70,0.55)');
}
// くき: はの おちた あとの わが だんだんに のこる 灰ちゃいろの みき。はだかの まま 見せる（じめんから じかに はが 出る パイナップルとの ちがい）
function aloeTrunk(ctx, spine, w0, w1, rings, seed) {
  const q = seeded(seed * 29 + 3);
  const B = band(spine, (t) => ((w0 + (w1 - w0) * t) / 2) * (1 + 0.3 * Math.exp(-t / 0.05)), 26, true);
  const [a, b] = [B.at(0.5, -1), B.at(0.5, 1)];
  const L = a[0] < b[0] ? [a, b] : [b, a];
  shape(ctx, B.out, lgrad(ctx, L[0][0], L[0][1], L[1][0], L[1][1], ['#cdbfa2', '#b09c7c', '#8d7a5e', '#6d5c46']), '#51432f', 0.55);
  const dark = [], lit = [], nick = [];
  for (let i = 0; i < rings; i++) {
    const t = 0.03 + (0.94 * (i + (q() - 0.5) * 0.4)) / rings, d = (q() - 0.5) * 0.03;
    const l = [-1, -0.5, 0, 0.5, 1].map((v) => B.at(t + d * v - 0.02 * (1 - v * v), v * 0.99));
    dark.push(l);
    lit.push(l.map(([x, y]) => [x - 0.2, y + 0.75]));
    if (q() < 0.8) { const v = -0.6 + q() * 1.1; nick.push([B.at(t + 0.004, v), B.at(t + 0.02, v + 0.12), B.at(t + 0.004, v + 0.28)]); }
  }
  within(ctx, B.out, () => {
    curves(ctx, dark, 'rgba(70,56,38,0.72)', 0.6);
    curves(ctx, lit, 'rgba(240,230,206,0.5)', 0.5);
  });
  polys(ctx, nick, 'rgba(70,56,38,0.4)');
}
// ほ: はだかの くきの 先に、つつの 花が うろこの ように かさなって さがる。下は ひらいて 下むき、まんなかは よこむき、上は まだ つぼみで 上を むき、先は すきまなく あつまって とがる。
// 上むきの つぼみは 上から 下へ、さがる 花は 下から 上へ 描く（どちらも となりの 花が つけねを かくす）。[x0, y0] → [x1, y1] = じく、w = いちばん ひろい 所の はば
function aloeSpike(ctx, foot, x0, y0, x1, y1, w, seed) {
  const q = seeded(seed * 97 + 1);
  stalk(ctx, [foot, [(foot[0] + x0) / 2 - 0.8, (foot[1] + y0) / 2], [x0, y0], [x1, y1]], [3.8, 3.4, 3, 1.6], ['#b8c08a', '#7f8c5c'], '#55613e', 0.45, 30);
  const H = Math.hypot(x1 - x0, y1 - y0);
  // じくの 上の ほうは 花と おなじ 色に そまる（みどりの ままだと、つぼみの すきまに 白く 見えた）
  curves(ctx, [[[x0 + (x1 - x0) * 0.4, y0 + (y1 - y0) * 0.4], [x1, y1]]], '#c04a22', 4);
  // むき（＋ = 下）: ひらいた 花は さがり、まんなかで よこ、つぼみは 上へ
  const TURN = [[0, 1.16], [0.25, 0.92], [0.42, 0.66], [0.56, 0.34], [0.68, -0.02], [0.78, -0.42], [0.88, -0.86], [1, -1.2]];
  const SPLIT = 0.6;
  const list = [];
  for (let d = 0, r = 0; d <= H; r++) {
    const t = d / H;
    const n = t < 0.45 ? 7 : t < 0.9 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const th = -1.5 + (3 * (i + (r % 2) * 0.5 + (q() - 0.5) * 0.4)) / (n - 0.5);
      if (Math.abs(th) < 1.55) list.push({ t: clamp(t + ((q() - 0.5) * 2.2) / H), th, z: (t > SPLIT ? -1000 - r * 10 : r * 10) + (1.6 - Math.abs(th)) * 5 });
    }
    // むきの かわる ところは 手前の つぼみを 足して じくを かくす
    if (t > 0.5 && t < 0.86) for (const th of [-0.34, 0.3]) list.push({ t: t + 0.012, th: th + (q() - 0.5) * 0.3, z: t > SPLIT ? -999 - r * 10 : r * 10 + 9 });
    // さらに 1だん、わの あいだに はさむ（むきと 大きさが 1だんずつ かわって、上と 下が 2つの 部品に 見えない）
    if (t > 0.6 && t < 0.88) for (const th of [-1.25, -0.72, 0.08, 0.66, 1.2]) list.push({ t: t + 0.026 + (q() - 0.5) * 0.012, th: th + (q() - 0.5) * 0.26, z: -1005 - r * 10 + (1.6 - Math.abs(th)) * 5 });
    d += w * (t < 0.45 ? 0.218 - 0.1 * t : 0.118); // むきの かわる ところは つめる（あいだに くらい じくが 見えると、すりきれた ブラシに 見えた）
  }
  for (const [t, th] of [[1, -0.3], [1, 0.35], [0.985, 0.04]]) list.push({ t, th, z: -5000 }); // 先を とじる
  list.sort((a, b) => a.z - b.z);
  for (const { t, th } of list) {
    const cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t;
    const s = Math.sin(th), side = Math.abs(s);
    const young = clamp((t - 0.55) / 0.45);
    const drop = curveAt(TURN, t) + (q() - 0.5) * 0.2;
    const len = w * (0.58 - 0.12 * t - 0.2 * young) * (0.88 + q() * 0.24);
    const fat = w * (0.066 - 0.012 * t - 0.006 * young) * (0.9 + q() * 0.2);
    const bx = cx + s * w * 0.06 * (1 - young * 0.4), by = cy;
    const dx = s * Math.max(0.25, Math.cos(drop)) * len, dy = Math.sin(drop) * len + (1 - side) * len * 0.12 * (1 - 2 * young);
    const lenV = Math.max(Math.hypot(dx, dy), len * (0.42 + 0.2 * clamp(1 - Math.abs(t - 0.64) / 0.2))), ang = Math.atan2(dy, dx);
    // つつは ほそながく、つけねの えが すこし 弓なり。先の ほうへ わずかに ふくらむ
    const sag = (s > 0 ? 1 : -1) * Math.cos(drop) * -0.1;
    const P = (pts) => place(pts.map(([u, v, k]) => [u, v + sag * Math.sin((PI * u) / lenV) * lenV * -1, k]), bx, by, ang);
    const open = t < 0.56;
    const out = P([[0, -fat * 0.3], [lenV * 0.22, -fat * 0.62], [lenV * 0.6, -fat], [lenV * 0.93, -fat * (open ? 0.86 : 0.55)], ...(open ? [[lenV * 1.02, -fat * 1.05, 1], [lenV * 1.0, 0], [lenV * 1.02, fat * 1.05, 1]] : [[lenV, 0]]), [lenV * 0.93, fat * (open ? 0.86 : 0.55)], [lenV * 0.6, fat], [lenV * 0.22, fat * 0.62], [0, fat * 0.3]]);
    const shade = clamp(0.36 + 0.5 * s + (q() - 0.5) * 0.4);
    const c = mix(mix([246, 122, 58], [204, 56, 28], shade), [196, 62, 34], 0.6 * young);
    const up = Math.cos(ang) >= 0 ? -1 : 1;
    const [a, b] = P([[lenV * 0.5, up * fat], [lenV * 0.5, -up * fat]]);
    shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], [rgb(mix(c, [255, 206, 140], 0.4)), rgb(c), rgb(mix(c, [112, 18, 14], 0.45))]), '#8a2814', 0.32);
    // つけねは となりの 花の かげで くらい（かさなりが わかる）
    if (young < 0.45) polys(ctx, [P([[0, -fat * 0.3], [lenV * 0.22, -fat * 0.6], [lenV * 0.36, 0], [lenV * 0.22, fat * 0.6], [0, fat * 0.3]])], 'rgba(110,16,12,0.3)');
    // ひらいた 口と つぼみの 先は うすい きみどり
    if (open) polys(ctx, [P([[lenV * 0.93, -fat * 0.8], [lenV * 1.02, -fat, 1], [lenV * 1.0, 0], [lenV * 1.02, fat, 1], [lenV * 0.93, fat * 0.8]])], '#f0d98c');
    else polys(ctx, [P([[lenV * 0.74, -fat * 0.66], [lenV * 0.93, -fat * 0.4], [lenV * 1.0, 0], [lenV * 0.93, fat * 0.4], [lenV * 0.74, fat * 0.66], [lenV * 0.8, 0]])], '#bcc070'); // さきが きみどりの つぼみと わかる 大きさに（赤一色だと ほのおに 見えた）
    if (open && side > 0.45 && q() < 0.6) { const m = P([[lenV, 0], [lenV * 1.12, (q() - 0.5) * fat]]); curves(ctx, [m], '#d9a83c', 0.36); dotsOf(ctx, [[m[1][0], m[1][1], 0.36]], '#8a4218'); }
  }
}
const aloe = {
  group: 'asphodel', level: 2, similar: ['pineapple', 'barrelCactus'],
  box: [-75, -98, 81, 65],
  draw(ctx) {
    const G = 60;
    soilShadow(ctx, -26, 30, G + 1.6, 3);
    // はの まんなかの 線を、つけね・むき（度。0 = みぎ、-90 = うえ）・長さ・たれぐあいで きめる
    const L = (x, y, deg, len, w, sag, o) => {
      const a = (deg * PI) / 180, c = Math.cos(a) * len, k = Math.sin(a) * len;
      aloeLeaf(ctx, [[x, y], [x + c * 0.32, y + k * 0.4 + sag * 0.02], [x + c * 0.68, y + k * 0.8 + sag * 0.32], [x + c, y + k + sag]], w, o);
    };
    const [X, Y] = [5, 14]; // うえの かぶの しん
    ground(ctx, this.box, G, () => {
      // よこえだ: みきの 下の ほうから 左へ 出て、先に 小さい かぶ
      aloeTrunk(ctx, [[2, 53], [-12, 50], [-24, 46], [-31, 38]], 5.4, 4.6, 8, 5);
      aloeTrunk(ctx, [[1, 66], [2, 46], [3, 30], [X, Y]], 11, 9.5, 15, 2);
    });
    // むこうがわの は（上へ のびて 外へ そる）
    const far = { tone: 'far' }, near = { tone: 'near' };
    L(X, Y, -128, 50, 7.6, 8, { ...far, face: 1, roll: 0.72, seed: 1 });
    L(X, Y, -50, 50, 7.6, 8, { ...far, face: -1, roll: 0.72, seed: 2 });
    L(X, Y, -106, 42, 7, 3, { ...far, face: 1, roll: 0.7, seed: 3 });
    L(X, Y, -70, 40, 7, 3, { ...far, face: -1, roll: 0.7, seed: 4 });
    aloeSpike(ctx, [X + 1, Y], 23, -33, 28.5, -68, 23, 2);
    aloeSpike(ctx, [X, Y], -8, -42, -12, -88, 28, 1);
    // よこへ ひろがる は
    L(X, Y, -152, 60, 9, 15, { face: 1, roll: 0.76, seed: 5 });
    L(X, Y, -28, 60, 9, 15, { face: -1, roll: 0.76, seed: 6 });
    L(X, Y, -138, 44, 8.4, 5, { face: 1, roll: 0.8, seed: 7 });
    L(X, Y, -40, 45, 8.4, 6, { face: -1, roll: 0.8, seed: 8 });
    L(X, Y, 178, 62, 9.4, 17, { face: 1, roll: 0.78, seed: 9 });
    L(X, Y, -4, 61, 9.4, 21, { face: -1, roll: 0.78, seed: 10 });
    // うちがわの わかい は: さきに 描く。つけねは このあとの 手前の はの 下へ かくれる
    // （まるい つけねを ぜんぶ 見せて いちばん 上に のせると、かぶの 上に チューリップの つぼみを はった ように 見えた）
    L(X - 1.6, Y + 1, -122, 32, 8.4, 3, { ...near, face: 1, roll: 0, seed: 13, clasp: true, teeth: 8 });
    L(X + 1.8, Y + 1, -60, 33, 8.4, 3, { ...near, face: -1, roll: 0, seed: 14, clasp: true, teeth: 8 });
    L(X - 0.4, Y, -99, 26, 7, 1, { ...near, face: 1, roll: 0, seed: 17, clasp: true, teeth: 7 });
    L(X + 1.2, Y, -79, 20, 6.4, 0, { ...near, face: -1, roll: 0, seed: 18, clasp: true, teeth: 6 });
    L(X - 1, Y, 160, 46, 9.2, 13, { ...near, face: 1, roll: 0.8, seed: 11 });
    L(X + 1, Y, 24, 48, 9.2, 13, { ...near, face: -1, roll: 0.8, seed: 12 });
    // 手前の は: こちらへ まがって たれる（まるい せ が こちらを むく）
    shape(ctx, ell(X + 0.4, Y + 1.4, 10, 10, 20), rgrad(ctx, X + 0.4, Y + 1.4, 10, ['rgba(24,46,38,0.7)', 'rgba(24,46,38,0.42)', 'rgba(24,46,38,0.12)', 'rgba(24,46,38,0)'])); // うちがわの はの つけねも 同じ かげへ しずむ
    shape(ctx, [[X - 7.6, Y + 0.4], [X - 5, Y - 1.8], [X, Y - 2.8], [X + 5.4, Y - 2], [X + 8.4, Y + 0.4], [X + 4, Y + 5], [X, Y + 9], [X - 3.4, Y + 5]], '#1f3a2f'); // つけねと つけねの あいだの くらい すきま
    L(X + 0.2, Y + 4, 97, 14, 7, 1, { ...near, face: 1, roll: 0, seed: 19, teeth: 6 });
    L(X - 2.6, Y + 0.6, 134, 34, 8.8, 7, { ...near, face: 1, roll: 0, seed: 15, teeth: 8, lap: true, melt: true });
    L(X + 2.9, Y + 0.2, 55, 34, 9, 5, { ...near, face: -1, roll: 0, seed: 16, teeth: 8, lap: true, melt: true });
    // よこえだの 小さい かぶ
    const [x, y] = [-31, 38];
    for (const [deg, len, w, sag, o] of [[-118, 25, 5.4, 4, { ...far, face: 1 }], [-62, 24, 5.4, 4, { ...far, face: -1 }], [-155, 31, 6, 8, { face: 1 }], [-26, 25, 6, 7, { face: -1 }], [-114, 18, 5.2, 1, { ...near, face: 1, roll: 0, clasp: true }], [-66, 17, 5.2, 1, { ...near, face: -1, roll: 0, clasp: true }], [-92, 15, 4.8, 0, { ...near, face: 1, roll: 0, clasp: true }], [176, 30, 6.2, 9, { ...near, face: 1 }], [6, 22, 6.2, 8, { ...near, face: -1 }], [128, 13, 4.6, 3, { ...near, face: 1, roll: 0, lap: true }], [58, 12, 4.8, 2, { ...near, face: -1, roll: 0, lap: true }]]) L(x, y, deg, len, w, sag, { teeth: 7, seed: Math.round(deg + 200), ...o });
  },
};

// ---------- ショクダイオオコンニャク ----------
// 大きな つつみ: 1まいの はが ぐるりと まるまった、ひだの ある つりがね（さかさの かさ）。下は ふくらんだ つつ、上は 外へ ひろがり、ふちは なみうって すこし そりかえる。
// うちがわ（こい あかむらさき）が 前からも 見える ように、すこし 上から 見た むきに する。
// 描く じゅん: みどりの そとの かべ → 赤い 口（ふちの 線と ぬりは おなじ 点の ならび 1つ。べつべつに 作ると、線の 外へ 赤い かどが はみだして やぶれた 紙に 見えた）→ 口の 中 → ほ（手前の ふちから 上だけ）
// (x, y) = ねもと、H = ほの 先までの 高さ
const curveAt = (list, t) => {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const g = (k) => { const a = list[Math.max(0, k - 1)], b = list[Math.min(list.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const [t0, v0] = list[i], [t1, v1] = list[i + 1];
  const d = t1 - t0, k = clamp((t - t0) / d), k2 = k * k, k3 = k2 * k;
  return v0 * (2 * k3 - 3 * k2 + 1) + g(i) * d * (k3 - 2 * k2 + k) + v1 * (3 * k2 - 2 * k3) + g(i + 1) * d * (k3 - k2);
};
// 半径と 高さ（ほの 高さを 1 と して）。下は つつ、上で つりがねの ように ひらく
const TITAN_RAD = [[0, 0.06], [0.1, 0.082], [0.24, 0.112], [0.42, 0.147], [0.58, 0.177], [0.73, 0.216], [0.87, 0.268], [1, 0.315]];
const TITAN_HEI = [[0, 0.0], [0.1, 0.03], [0.24, 0.105], [0.42, 0.215], [0.58, 0.312], [0.73, 0.386], [0.87, 0.418], [1, 0.416]];
function titanFlower(ctx, x, y, H, seed = 1) {
  const q = seeded(seed * 41 + 7);
  const ce = Math.cos(0.36), se = Math.sin(0.36);
  const S = (X, Y, Z) => [x + X * H, y - (Y * ce - Z * se) * H, (Z * ce + Y * se) * H];
  const N = 19; // ひだの かず
  const [f1, f2, f3] = [q() * 6, q() * 6, q() * 6];
  const seam = 0.56; // かさなりの ふちが 口に 出る むき（0 = 手前、＋ = 右）
  // むきごとに ひだの はば・ふかさと ふちの なみを かえる（おなじ ひだを ならべると カップケーキの 紙に 見える）
  // よこでは ふちが たてに 走って つまるので、なみの かずを へらす（つめると ギザギザの ほしに 見えた）
  const shift = (phi) => 0.2 * Math.sin(phi * 2) + 0.06 * Math.sin(phi * 3 + f1) + 0.035 * Math.sin(phi * 5 + f2);
  const deep = (phi) => 0.8 + 0.3 * Math.sin(phi * 2 + f3) + 0.25 * Math.sin(phi * 4 + f1);
  // u = 下 0 → ふち 1、phi = むき
  const f = (u, dir) => {
    const phi = dir > PI ? dir - TAU : dir; // -π〜π に そろえる（そろえないと、はの 先の ところだけ ひだが とぎれて、むじの きれを はった ように 見えた）
    const a = deep(phi), wave = N * (phi + shift(phi));
    const lip = clamp((u - 0.62) / 0.38) ** 2, c = Math.cos(phi), calm = 0.25 + 0.75 * c * c;
    // かさなり: 左の はしが 手前に かぶさり、右の はしは その 下へ もぐる（ふちに だんが できる）
    const d = phi - seam, step = d < 0 ? 0.034 * clamp(1 + d / 0.5) ** 1.5 : -0.02 * clamp(1 - d / 0.35);
    const r = curveAt(TITAN_RAD, u) * (1 + (0.022 * clamp(u / 0.2) * (1 - lip * (1 - calm)) + 0.034 * lip * (0.1 + 0.9 * calm)) * Math.cos(wave) * a + 0.016 * lip * (1 - calm) * Math.sin(phi * 9 + 0.6) + 0.045 * lip * Math.sin(phi * 3 + f2)) + step * lip + 0.06 * Math.exp(-(((phi + 2.33) / 0.17) ** 2)) * lip;
    // ふちの 上下の なみは よこで 小さく する（よこでは ふちが たてに 走るので、大きな なみだと 線が おりかえして まるまって しまう）。手前は たれ、むこうは 立つ
    // はの 先: かさなりの はんたいがわ（おくの 左）で 1か所だけ とがって 立つ。1まいの はが まいた ものと わかる（まんまるの 口だと カップや 花びんに 見えた）
    const e = phi + 2.35, apex = lip * Math.exp(-((e / 0.17) ** 2));
    const h = curveAt(TITAN_HEI, u) + 0.06 * apex + lip * (calm * (0.0095 * Math.cos(wave + 0.6) * a + 0.012 * Math.sin(phi * 2 + f1) + 0.009 * Math.sin(phi * 5 + f3)) - 0.024 * c - step * 0.4);
    return S(Math.sin(phi) * r, h, c * r);
  };
  // ひだの いち: k ばんめの 山（half = 0）と 谷（half = 0.5）の むき
  const at = (k, half) => { const goal = ((k + half) / N) * TAU; let p = goal; for (let i = 0; i < 8; i++) p = goal - shift(p); return p; };
  // むき phi の まわりの おび（下 u0 → 上 u1 で はばが ひろがる）
  const pleat = (phi, w0, w1, u0, u1, n = 7) => {
    const side = (sg) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return f(u0 + (u1 - u0) * t, phi + sg * (w0 + (w1 - w0) * t)); });
    return [...side(-1), ...side(1).reverse()];
  };
  // くき: みじかくて ふとい。いもは つちの 中なので 見えない。うすい まだら
  titanSheaths(ctx, x, y + 8, 1, false);
  titanStalk(ctx, [[x + 0.4, y + 11], [x - 0.3, y + 5], [x, y - 3]], [17.5, 16, 15.5], seed + 3, 13);

  // そとの かべ
  const us = Array.from({ length: 15 }, (_, i) => (i / 14) * 0.85);
  const flank = (sg) => us.map((u) => { const p = f(u, (sg * PI) / 2); return [p[0] + sg * 0.55 * Math.sin(u * 23 + sg), p[1]]; });
  const wall = [...flank(-1), ...flank(1).reverse(), f(0.0, 0.8), f(0.0, 0), f(0.0, -0.8)];
  const [wl, wr] = [f(0.6, -PI / 2)[0], f(0.6, PI / 2)[0]];
  shape(ctx, wall, lgrad(ctx, wl, 0, wr, 0, ['#94b069', '#b3cb80', '#9dba6a', '#779650', '#5b7a40', '#6b8850']), '#47632f', 0.6);
  within(ctx, wall, () => {
    // ひだ: 山（あかるい）と 谷（くらい）を はばの ある 面で。上へ いくほど ひろがって ふちの なみに つづく
    const w = PI / N;
    const lit = [], dim = [], core = [];
    for (let k = -6; k <= 6; k++) {
      const [top, low] = [at(k, 0), at(k, 0.5)];
      if (Math.abs(top) < 1.6) lit.push(pleat(top - 0.25 * w, 0.18 * w, (0.36 + q() * 0.2) * w, 0.05, 0.94));
      if (Math.abs(low) < 1.6) { const b = 0.36 + q() * 0.3; dim.push(pleat(low, 0.2 * w, b * w, 0.03, 0.95)); core.push(pleat(low + 0.1 * w, 0.06 * w, b * 0.45 * w, 0.03, 0.95)); }
    }
    polys(ctx, lit, 'rgba(236,246,196,0.34)');
    polys(ctx, dim, 'rgba(44,72,26,0.26)');
    polys(ctx, core, 'rgba(38,62,22,0.34)');
    // うすい クリーム色の はんてん（下の ほうに おおい）
    dotsOf(ctx, Array.from({ length: 190 }, () => { const p = f(0.03 + q() ** 1.4 * 0.66, -1.4 + q() * 2.8); return [p[0], p[1], 0.18 + q() * q() * 0.55]; }), 'rgba(244,246,212,0.6)');
    // かさなり: 左がわの はしが 上に のり、その 右に やわらかい かげが おちる
    const rim0 = (u) => seam + 0.42 * (1 - u) ** 1.5;
    const line = Array.from({ length: 16 }, (_, i) => f(0.02 + (i / 15) * 0.95, rim0(0.02 + (i / 15) * 0.95)));
    const beside = (d) => line.map((p, i) => [p[0] + d * (0.5 + i / 22), p[1]]);
    for (const [d, al] of [[6.5, 0.12], [4.2, 0.16], [2.2, 0.26]]) polys(ctx, [[...line, ...beside(d).reverse()]], `rgba(30,50,18,${al})`);
    polys(ctx, [[...line, ...beside(-2.6).reverse()]], 'rgba(232,244,190,0.42)');
    curves(ctx, [line], '#4d6a2e', 0.6);
    // ふちの ちかくは あかむらさきを おび、かぶさる ふちの かげで くらい
    const [r0, r1] = [f(0.6, 0)[1], f(0.94, 0)[1]];
    shape(ctx, wall, lgrad(ctx, 0, r0, 0, r1, ['rgba(118,40,58,0)', 'rgba(118,40,58,0.2)', 'rgba(96,26,44,0.62)']));
  });

  // 口の ふち: ぬりと 線を おなじ 点で。
  // かさなりの 手前の はしは まるく おわり、右の はしは その 下から 出て くる（はしを とがらせて すきまを あけると、やぶれた 紙に 見えた）
  const rim = [];
  const [tx, ty] = f(1, seam - 1e-4), hem = [[-3.5, -0.35], [-2.1, -1.35], [-1.55, -3.1]].map(([a, b]) => [tx + a, ty + b]); // まるい はし
  const under = f(1, seam + 0.06).slice(0, 2); // 右の はしが もぐる ところ
  for (let i = 0; i < 250; i++) {
    const phi = -PI + (i / 250) * TAU;
    if (phi > seam && phi - TAU / 250 <= seam) rim.push(...hem, [...under, 1]);
    if (phi < seam - 0.1 || phi > seam + 0.09) rim.push(f(1, phi).slice(0, 2));
  }
  const mouthU = 0.85;
  const mouth = (a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => f(mouthU, a + ((b - a) * i) / n).slice(0, 2));
  // 手前の ふちの かげが みどりの かべに おちる
  within(ctx, wall, () => shape(ctx, rim.map(([a, b]) => [a * 0.99, b + 2.6]), 'rgba(40,20,20,0.3)'));
  const [top, bottom] = [f(1, PI)[1], f(1, 0)[1]];
  shape(ctx, rim, lgrad(ctx, x - H * 0.2, top, x + H * 0.16, bottom, ['#a83a58', '#8f2745', '#7f1d3a', '#96304c']), '#4a1626', 0.6);
  // 口の 中が 見える ところ: むこうは ふちまで、手前は そりかえりの てっぺんまで
  const back = [];
  for (let i = 0; i <= 80; i++) back.push(f(0.985, 1.75 + (i / 80) * (TAU - 3.5)).slice(0, 2));
  const inside = [...back, ...mouth(-1.7, 1.7)];
  within(ctx, rim, () => within(ctx, inside, () => {
    const w = PI / N, lit = [], dim = [], core = [];
    for (let k = 4; k <= N - 4; k++) {
      lit.push(pleat(at(k, 0) + 0.1 * w, 0.2 * w, (0.34 + q() * 0.24) * w, 0.3, 1));
      const b = 0.3 + q() * 0.28;
      dim.push(pleat(at(k, 0.5), 0.3 * w, b * w, 0.3, 0.99));
      core.push(pleat(at(k, 0.5), 0.1 * w, 0.09 * w, 0.3, 0.96));
    }
    polys(ctx, lit, 'rgba(214,92,118,0.24)');
    polys(ctx, dim, 'rgba(58,6,26,0.34)');
    polys(ctx, core, 'rgba(46,4,20,0.5)');
    // おくへ いくほど くらい
    shape(ctx, inside, lgrad(ctx, 0, top + 3, 0, f(mouthU, 0)[1], ['rgba(50,6,22,0)', 'rgba(50,6,22,0.3)', 'rgba(38,4,16,0.72)']));
    const [bx, by] = S(0, 0.32, 0);
    shape(ctx, ell(bx + 3, by - 4, H * 0.14, H * 0.09, 20), rgrad(ctx, bx + 3, by - 4, H * 0.14, ['rgba(26,2,10,0.65)', 'rgba(26,2,10,0.35)', 'rgba(26,2,10,0)']));
  }));
  // 手前の そりかえり: ふちの なみに あわせた 山と 谷
  const lit = [], dim = [];
  for (let k = -7; k <= 7; k++) {
    const w = PI / N, [a, b] = [at(k, 0), at(k, 0.5)];
    if (Math.abs(a) < 1.9) lit.push(pleat(a - 0.2 * w, 0.2 * w, (0.42 + q() * 0.2) * w, mouthU + 0.01, 0.99, 3));
    if (Math.abs(b) < 1.9 && Math.abs(b - seam) > 0.12) dim.push(pleat(b, 0.12 * w, (0.3 + q() * 0.2) * w, mouthU + 0.01, 0.985, 3));
  }
  within(ctx, rim, () => {
    polys(ctx, lit, 'rgba(226,112,136,0.3)');
    polys(ctx, dim, 'rgba(56,6,24,0.36)');
  });
  curves(ctx, [mouth(-1.7, 1.7)], 'rgba(70,10,32,0.6)', 0.4);
  // だんの つづき: うえに のった はしの 線が 口の 中へ 入って いき、右の はしに やわらかい かげを おとす
  const fold = [hem[1], hem[2], under, [under[0] - 1.5, under[1] - 1.1], f(mouthU, seam + 1e-4).slice(0, 2)];
  within(ctx, rim, () => { for (const [d, al] of [[4.6, 0.16], [2.9, 0.2], [1.4, 0.26]]) shape(ctx, [...fold.slice(1), ...fold.slice(1).map(([a, b], i) => [a + d * (1 - i * 0.12), b - d * 0.16]).reverse()], `rgba(40,4,16,${al})`); });
  curves(ctx, [fold], '#4a1626', 0.55);

  // ほ: 手前の ふちより 上だけ（つけねは つつみの 中に かくれる）
  ctx.save();
  ctx.beginPath();
  const lipLine = mouth(-1.2, 1.2, 24);
  ctx.moveTo(lipLine[0][0], y - H * 1.09);
  for (const p of lipLine) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(lipLine[24][0], y - H * 1.09);
  ctx.closePath();
  ctx.clip();
  titanSpadix(ctx, S, H, seed);
  // つけねは まるく すぼまって 口の おくへ しずむ: 手前の ふちに ちかいほど くらい かげ（まっすぐ 切れて 見えると、ふちに 立てた ろうそくに なる）
  const sink = lipLine.slice(3, 22);
  for (const [d, al] of [[11, 0.3], [6.5, 0.38], [3, 0.45]]) shape(ctx, [...sink.map(([a, b]) => [a, b + 1]), ...sink.slice().reverse().map(([a, b], i) => [a, b - d * Math.sin((PI * (i + 0.6)) / 19.2) ** 0.6])], lgrad(ctx, 0, sink[9][1], 0, sink[9][1] - d, [`rgba(44,6,20,${al})`, `rgba(44,6,20,${al * 0.7})`, 'rgba(44,6,20,0)']));
  ctx.restore();
  titanSheaths(ctx, x, y + 8, 1, true);
}
// ほ: 高い ふとい ぼう。先は まるく にぶく、下の ほうが ふとい。灰きいろで、こまかい たての しわと あさい くぼみが あり、りんかくも まっすぐでは ない
function titanSpadix(ctx, S, H, seed) {
  const q = seeded(seed * 17 + 5);
  const f1 = q() * 6, f2 = q() * 6;
  const wid = [[0, 0.03], [0.14, 0.036], [0.21, 0.066], [0.31, 0.0805], [0.5, 0.0695], [0.72, 0.054], [0.86, 0.043], [0.95, 0.0325], [1, 0.012]];
  const lean = (t) => 0.024 * Math.sin(t * 3.4 + 0.3) - 0.007; // すこし まがって 立つ（まっすぐな ぼうだと ろうそくに 見えた）
  const at = (t, v) => {
    const w = curveAt(wid, t) * (1 + 0.05 * Math.sin(t * 15 + (v < 0 ? f1 : f2)) * Math.abs(v) + 0.026 * Math.sin(t * 37 + (v < 0 ? f2 : f1)) * Math.abs(v));
    const p = S(lean(t) + v * w, 0.13 + t * 0.94, 0.02);
    return [p[0], p[1] + (1 - v * v) * -0.6];
  };
  const n = 34;
  const ts = Array.from({ length: n }, (_, i) => 1 - (1 - i / (n - 1)) ** 1.25);
  const out = [...ts.map((t) => at(t, -1)), at(1, 0), ...ts.slice().reverse().map((t) => at(t, 1))];
  const [a, b] = [at(0.4, -1), at(0.4, 1)];
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], ['#cfc673', '#e6dd94', '#d5c974', '#b3a552', '#8c803f', '#a0955a']), '#625a2c', 0.55);
  // 上は きいろっぽく あかるく、下は つつみの かげで くらい
  const [y0, y1] = [at(1, 0)[1], at(0, 0)[1]];
  shape(ctx, out, vgrad(ctx, y0, y1, ['rgba(250,240,190,0.28)', 'rgba(250,240,190,0.06)', 'rgba(110,90,50,0.06)', 'rgba(86,52,44,0.5)']));
  // しわ: たてに ながれる みじかい くぼみ。長さも 向きも ふぞろい（まっすぐな すじを そろえると パンや ろうそくに 見える）
  const dark = [], lit = [], pit = [];
  for (let i = 0; i < 74; i++) {
    const t = 0.2 + q() * 0.72, v = -0.86 + q() * 1.72, l = 0.05 + q() * 0.14, d = (q() - 0.5) * 0.16;
    const s = [0, 0.33, 0.66, 1].map((k) => at(Math.min(0.985, t + l * k), Math.max(-0.95, Math.min(0.95, v + d * Math.sin(k * 3) - v * 0.06 * k))));
    dark.push(s);
    lit.push(s.map(([px, py]) => [px - 0.5, py]));
  }
  // たての あさい くぼみ（大きな うねり）: 3本だけ、ぼんやりと
  for (const [v, t0, t1, al] of [[-0.34, 0.2, 0.6, 0.15], [0.3, 0.34, 0.88, 0.19], [0.64, 0.15, 0.66, 0.15], [0.0, 0.62, 0.97, 0.13], [0.02, 0.17, 0.42, 0.12]]) for (const h of [0.13, 0.07]) {
    const side = (sg) => Array.from({ length: 9 }, (_, i) => { const k = i / 8; return at(t0 + (t1 - t0) * k, v + 0.06 * Math.sin(k * 5) + sg * h * Math.sin(PI * k)); });
    shape(ctx, [...side(-1), ...side(1).reverse()], `rgba(112,88,44,${al})`);
  }
  for (let i = 0; i < 46; i++) { const t = 0.2 + q() * 0.76, v = -0.85 + q() * 1.7; const p = at(t, v); pit.push(place(ell(0, 0, 0.4 + q() * 0.6, 0.22 + q() * 0.2, 6), p[0], p[1], q() * 0.6 - 0.3)); }
  curves(ctx, lit, 'rgba(255,250,222,0.34)', 0.4);
  curves(ctx, dark, 'rgba(122,100,54,0.34)', 0.36);
  polys(ctx, pit, 'rgba(120,98,56,0.32)');
}
// ねもとを だく さやの は（めが 出る ときに くるんで いた もの。花の ときも はの ときも ねもとに のこる）。赤みの ある うすちゃいろに まだら。
// これが ないと、つつみは コップ、はの えは 木の みきに 見えた。front = 手前の 2まい
const SHEATH = [
  { a: [[-1, 5], [-9, -5], [-17, -14], [-23, -25]], w: 14, f: 0 }, { a: [[2, 5], [10, -5], [17, -13], [21, -21]], w: 13, f: 0 },
  { a: [[-2, 6], [-7, -5], [-11, -12], [-14, -19]], w: 14, f: 1 }, { a: [[4, 6], [7.6, -3], [10.5, -9], [12.5, -16]], w: 12.5, f: 1 },
];
function titanSheaths(ctx, x, y, k, front) {
  const q = seeded(front ? 61 : 62);
  for (const { a, w, f } of SHEATH) {
    if (!!f !== front) continue;
    const B = band(a.map(([u, v]) => [x + u * k, y + v * k]), (t) => (w * k / 2) * (0.92 + 0.3 * Math.sin(PI * Math.min(1, t * 1.5))) * (1 - t ** 2.4) ** 0.9, 18);
    const [p0, p1] = [B.at(0.4, -1), B.at(0.4, 1)];
    const [l, r] = p0[0] < p1[0] ? [p0, p1] : [p1, p0];
    shape(ctx, B.out, lgrad(ctx, l[0], l[1], r[0], r[1], front ? ['#d9b9a0', '#c39a83', '#9b7263'] : ['#b8927e', '#9d7566', '#7c584e']), '#5d4038', 0.5);
    curves(ctx, [-0.7, -0.42, -0.14, 0.14, 0.42, 0.7].map((v) => B.side(v + (q() - 0.5) * 0.1, 0.02, 0.86 + q() * 0.08, 8)), 'rgba(92,58,48,0.38)', 0.32);
    dotsOf(ctx, Array.from({ length: 16 }, () => [...B.at(0.08 + q() * 0.72, -0.8 + q() * 1.6), 0.22 + q() * 0.5]), 'rgba(240,226,204,0.6)');
    polys(ctx, [B.strip(0.45, 0.97, 0, 0.9)], 'rgba(70,40,34,0.16)');
  }
}
// くき・はの え: みどりに うすい まだら（こけや 地衣の ように 見える まるい もよう）。木の かわの すじは 描かない
function titanStalk(ctx, spine, widths, seed, count, edge = '#34502a', blot = 1) {
  const q = seeded(seed * 59 + 3);
  const S = stalk(ctx, spine, widths, ['#9dbb68', '#4f7038'], edge, 0.55, 40);
  const n = S.up.length - 1;
  const at = (t, v) => { const i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i; const u = [S.up[i][0] + (S.up[i + 1][0] - S.up[i][0]) * f, S.up[i][1] + (S.up[i + 1][1] - S.up[i][1]) * f], d = [S.down[i][0] + (S.down[i + 1][0] - S.down[i][0]) * f, S.down[i][1] + (S.down[i + 1][1] - S.down[i][1]) * f]; return [(u[0] + d[0]) / 2 + ((d[0] - u[0]) / 2) * v, (u[1] + d[1]) / 2 + ((d[1] - u[1]) / 2) * v]; };
  const pale = [], small = [];
  for (let i = 0; i < count; i++) {
    const v = -0.86 + q() * 1.72, t = 0.03 + (0.94 * (i + q())) / count;
    const p = at(t, v), r = widths[0] * blot * (0.045 + q() * 0.085), flat = Math.sqrt(1 - v * v * 0.8);
    pale.push(ell(p[0], p[1], r * flat, r * (0.8 + q() * 0.7), 8).map(([a, b]) => [a + (q() - 0.5) * r * 0.3, b + (q() - 0.5) * r * 0.3]));
    if (q() < 0.8) { const s = at(0.03 + q() * 0.94, -0.85 + q() * 1.7); small.push([s[0], s[1], r * 0.28]); }
  }
  polys(ctx, pale, 'rgba(226,234,190,0.72)');
  dotsOf(ctx, small, 'rgba(226,234,190,0.62)');
  // まるみ: 右は くらく、左上に うすい 光
  const k = (v0, v1) => [...Array.from({ length: 12 }, (_, i) => at(i / 11, v0)), ...Array.from({ length: 12 }, (_, i) => at(1 - i / 11, v1))];
  polys(ctx, [k(0.35, 0.97)], 'rgba(28,50,24,0.2)');
  polys(ctx, [k(0.68, 0.97)], 'rgba(28,50,24,0.2)');
  polys(ctx, [k(-0.72, -0.42)], 'rgba(250,254,230,0.16)');
  return { at };
}
const titanArum = {
  group: 'wonderArum', level: 2, similar: ['skunkCabbage', 'rafflesia', 'taro'],
  box: [-44, -92, 45, 67],
  draw(ctx) {
    const G = 62;
    soilShadow(ctx, -30, 32, G + 1, 3.6);
    ground(ctx, this.box, G, () => titanFlower(ctx, 0, 54, 134, 1));
  },
};

// ---------- ホテイアオイ ----------
// は 1まい = うきぶくろの ように ふくらんだ え ＋ つやの ある まるっこい は。えは つけねで ほそく、水の 上で たまご形に ふくらみ、また ほそく なって はに つづく
// （ふくらみから すぐ はを 出すと タマネギに 見える。えの ほそい ところを かならず 見せる）。
// spine = えの 線（つけね → はの つけね）、fat = ふくらみの はば、at = ふくらみの いち（0〜1）、[ang, L, W] = はの むき・長さ・はば、turn = はの かたがわの せまさ（よこを むいた は）
function floatStalk(ctx, spine, fat, at = 0.5, { long = 0.3, neck = 2.6, tone = 1, seed = 1 } = {}) {
  const q = seeded(seed * 43 + 9);
  const wf = (t) => { const d = (t - at) / (t < at ? long * 0.9 : long * 1.15); return (neck * (1.15 - 0.3 * t) + (fat - neck) * Math.max(0, 1 - d * d) ** 0.8) / 2; };
  const B = band(spine, wf, 30, true);
  const m = B.at(at, 0), r = fat * 0.95;
  // まるみ: 左上が あかるく、右下は くらく、下の ふちに 水の てりかえし
  shape(ctx, B.out, rgrad(ctx, m[0] - fat * 0.2, m[1] - fat * 0.26, r * 1.25, tone ? ['#e6f3ba', '#c2de88', '#9cc666', '#7fab54'] : ['#c6dc92', '#9fc46c', '#79a64e', '#57863c']), '#466f30', 0.5);
  within(ctx, B.out, () => {
    // たての ほそい すじ（ふくらみに そって まがる）
    // 中は 空気の つぶで いっぱいの スポンジ: たての すじは えの ほそい ところだけに して、ふくらみは こまかい つぶつぶに（ふくらみまで すじを 通すと タマネギに 見えた）
    curves(ctx, [-0.6, -0.2, 0.24, 0.64].flatMap((v) => [[0.03, Math.max(0.08, at - long * 0.62)], [Math.min(0.94, at + long * 0.8), 0.97]].map(([a, b]) => B.side(v + (q() - 0.5) * 0.1, a, b, 6))), 'rgba(84,126,54,0.3)', 0.3);
    dotsOf(ctx, Array.from({ length: 46 }, () => { const a = q() * TAU, k = Math.sqrt(q()); return [...B.at(clamp(at + Math.sin(a) * k * long * 0.95), Math.cos(a) * k * 0.92), 0.16 + q() * 0.24]; }), 'rgba(92,136,58,0.32)');
    shape(ctx, B.out, rgrad(ctx, m[0] - fat * 0.14, m[1] - fat * 0.2, fat * 0.95, ['rgba(60,100,40,0)', 'rgba(60,100,40,0)', 'rgba(52,92,38,0.3)', 'rgba(200,226,180,0.12)']));
  });
  // つやは 小さく ぼんやり（大きな 白い まるを つけると、どれも おなじ プラスチックの 玉に 見えた）。いちは 1つずつ すこし ちがう
  const [hx, hy] = [m[0] - fat * (0.14 + q() * 0.08), m[1] - fat * (0.17 + q() * 0.08)];
  if (tone) shape(ctx, ell(hx, hy, fat * 0.24, fat * 0.24, 12), rgrad(ctx, hx, hy, fat * 0.24, ['rgba(252,255,232,0.4)', 'rgba(252,255,232,0.16)', 'rgba(252,255,232,0)']));
}
function roundBlade(ctx, x, y, ang, L, W, { near = 1, far = 1, tone = 1, curl = 0.05, sheen = [0.5, 0.3, 0.85, 1], seed = 1 } = {}) {
  const q = seeded(seed * 61 + 31);
  // u = つけね 0 → 先 1、v = -1〜1。いちばん ひろい 所は まんなかより すこし 下。つけねは まるく えへ つづき（まっすぐ 切ると どんぐりや ライムに 見えた）、先は まるい
  const f1 = q() * 6, f2 = q() * 6;
  const prof = (u) => (u < 0.46 ? 0.05 + 0.95 * Math.sin(((u / 0.46) * PI) / 2) ** 0.78 : Math.cos((((u - 0.46) / 0.54) * PI) / 2) ** 0.52);
  const P = (u, v) => place([[u * L, v * (W / 2) * prof(clamp(u)) * (v < 0 ? near : far) * (1 + 0.03 * Math.abs(v) ** 3 * Math.sin(u * 9 + (v < 0 ? f1 : f2))) + curl * L * Math.sin(PI * u)]], x, y, ang)[0];
  const us = [0.01, 0.04, 0.1, 0.2, 0.32, 0.46, 0.6, 0.73, 0.84, 0.92, 0.97];
  const out = [...us.map((u) => P(u, -1)), P(1.0, 0), ...us.slice().reverse().map((u) => P(u, 1))];
  const [a, b] = [P(0.45, -1), P(0.45, 1)];
  const lit = a[0] * 0.5 + a[1] * 0.86 < b[0] * 0.5 + b[1] * 0.86 ? -1 : 1;
  const [g0, g1] = lit < 0 ? [a, b] : [b, a];
  const line = (v, u0, u1) => Array.from({ length: 9 }, (_, i) => P(u0 + ((u1 - u0) * i) / 8, v));
  const half = (v0, v1, u0, u1) => [...line(v0, u0, u1), ...line(v1, u0, u1).reverse()];
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], tone ? ['#7cc24f', '#64b045', '#4b9b3d', '#3f8a39'] : ['#559a42', '#458a3b', '#397a35', '#306a31']), '#24532a', 0.52);
  // まんなかの すじで 浅く おれて いる: かげの がわの はんぶんを ひと色 くらく（ぜんたいを まるく ぼかすと、ライムや ふうせんの 玉に 見えた）
  shape(ctx, half(0, lit * -0.985, 0.01, 0.985), tone ? 'rgba(16,72,32,0.2)' : 'rgba(12,54,26,0.18)');
  shape(ctx, half(0, lit * -0.3, 0.02, 0.96), 'rgba(12,60,28,0.14)');
  // つや: すじの カーブに そって ながれる やわらかい 光（ふちの はっきりした 白い かたちを はると、プラスチックの まどに 見えた）。
  // sheen = [よこの いち, はじまり, おわり, つよさ]。はごとに かえて、うしろの はには つけない。すじは この あとに 描いて、光を わける
  if (tone && sheen[3]) {
    const [v0, u0, u1, k] = sheen, [s0, s1] = [P(u0, lit * v0), P(u1, lit * v0)];
    for (const h of [0.3, 0.22, 0.14, 0.07]) {
      const sd = (sg) => Array.from({ length: 11 }, (_, i) => { const t = i / 10; return P(u0 + (u1 - u0) * t, lit * Math.min(0.97, v0 + sg * h * (0.35 + 0.65 * Math.sin(PI * t)))); });
      shape(ctx, [...sd(-1), ...sd(1).reverse()], lgrad(ctx, s0[0], s0[1], s1[0], s1[1], ['rgba(240,255,214,0)', `rgba(240,255,214,${0.1 * k})`, `rgba(244,255,226,${0.13 * k})`, 'rgba(240,255,214,0)']));
    }
  }
  // すじは つけねから 先へ、ふちと おなじ カーブで ならんで はしる（まんなかの 1本から 羽の ように 出る はとは ちがう）
  curves(ctx, [-0.82, -0.62, -0.42, -0.22, 0.22, 0.42, 0.62, 0.82].map((v) => line(v, 0.05, 0.9)), tone ? 'rgba(206,238,164,0.3)' : 'rgba(196,228,160,0.18)', 0.28);
  curves(ctx, [line(0, 0.02, 0.8)], tone ? 'rgba(214,242,172,0.6)' : 'rgba(196,228,160,0.4)', 0.5);
  // ふちの うすい てりかえし（あつみ）
  curves(ctx, [line(-lit * 0.93, 0.12, 0.9)], 'rgba(196,232,160,0.4)', 0.5);
  // つけねは えの うすい みどりへ つづく
  const [r0, r1] = [P(0, 0), P(0.26, 0)];
  shape(ctx, half(-0.5, 0.5, 0.01, 0.26), lgrad(ctx, r0[0], r0[1], r1[0], r1[1], ['rgba(206,230,146,0.75)', 'rgba(190,220,130,0)']));
}
// 花: うすむらさきの 6まい（うえの しるしつき 1まい ＋ むじ 5まい）。うえの 1まいが いちばん 大きく、こい むらさきの わの まんなかに きいろい しるし。
// (x, y) = まんなか、R = 半径、yaw = よこむき、roll = かたむき、cup = ろうとの ふかさ、tint = 色の こさ、mark = しるしの 大きさ、fan = おしべの むき
function lilacFlower(ctx, x, y, R, { yaw = 0, roll = 0, seed = 1, cup = 0.34, tint = 0, mark = 1, fan = 0 } = {}) {
  const q = seeded(seed * 83 + 21);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
  // 浅い ろうと形: 外へ いくほど 手前に ひらく
  const M = ([px, py, k]) => {
    const z = cup * Math.hypot(px, py) - 0.2;
    const a = (px * cy + z * sy) * R, b = py * R;
    const o = [x + a * cr - b * sr, y + a * sr + b * cr];
    if (k) o.push(1);
    return o;
  };
  const O = M([0, 0]);
  const C = (c) => rgb(mix(c, [128, 98, 190], tint));
  // よこを むいた 花は うしろに ほそい つつが 見える
  if (Math.abs(yaw) > 0.8) {
    const B = (d, e) => [O[0] - Math.sign(yaw) * d * R * cr - e * R * sr, O[1] - Math.sign(yaw) * d * R * sr + e * R * cr];
    stalk(ctx, [B(1.02, 0.2), B(0.55, 0.06), O], [R * 0.17, R * 0.2, R * 0.36], ['#c3b0e0', '#8a70b6'], '#7c62a4', 0.4, 14);
  }
  const tep = (a, len, w) => {
    const c = Math.cos(a), s = Math.sin(a), e = (q() - 0.5) * 0.16, g = (q() - 0.5) * 0.12;
    const T = (pts) => pts.map(([u, v, k]) => M([(u * c - v * s) * len, (u * s + v * c) * len, k]));
    const pts = T([[0.02, -w * 0.12], [0.24, -w * 0.4], [0.5, -w * 0.9], [0.74, -w * (1 + e)], [0.92, -w * (0.62 + g)], [1.0 + g * 0.3, -w * 0.1 + e * 0.3], [0.955 - g * 0.2, w * 0.52], [0.76, w * (1 - e)], [0.5, w * 0.88], [0.24, w * 0.4], [0.02, w * 0.12]]);
    shape(ctx, pts, rgrad(ctx, O[0], O[1], R * len, [C([142, 112, 186]), C([183, 160, 218]), C([210, 193, 236]), C([226, 215, 245]), C([211, 197, 236])]), '#7c62a4', 0.42);
    // 重なりと 下がわの かげ
    shape(ctx, T([[0.1, 0], [0.5, w * 0.1], [0.96, w * 0.06], [0.955, w * 0.5], [0.76, w * (0.98 - e)], [0.5, w * 0.84], [0.24, w * 0.34]]), 'rgba(110,80,160,0.14)');
    curves(ctx, [-0.5, -0.24, 0, 0.24, 0.5].map((v) => T([[0.2, v * w * 0.6], [0.55, v * w * 1.25], [0.9, v * w * 1.05]])), 'rgba(122,90,172,0.42)', 0.26);
    return T;
  };
  // むじの 5まい: 上の よこ 2まい → 下の よこ 2まい → まんなかの 下 1まい
  for (const [a, l, w] of [[-PI / 2 + 1.05, 0.93, 0.42], [-PI / 2 - 1.05, 0.93, 0.42], [PI / 2 - 0.98, 0.95, 0.4], [PI / 2 + 0.98, 0.95, 0.4], [PI / 2, 0.98, 0.37]]) tep(a + (q() - 0.5) * 0.12, l * (0.94 + q() * 0.12), w * (0.95 + q() * 0.1));
  const T = tep(-PI / 2 + (q() - 0.5) * 0.12, 1.08, 0.46);
  // しるし: こい むらさきの ぼけた わ → きいろ（下の ほそい ふぞろいな しずく形。ふちどりを つけた ひしがたを そろえると、目や パンジーに 見えた）
  const [c0] = T([[0.56, 0]]);
  shape(ctx, T([[0.16, 0], [0.32, -0.15], [0.56, -0.25], [0.78, -0.19], [0.93, 0], [0.78, 0.19], [0.56, 0.25], [0.32, 0.15]]), rgrad(ctx, c0[0], c0[1], R * 0.42, ['rgba(96,62,170,0.9)', 'rgba(100,68,174,0.72)', 'rgba(120,88,190,0.06)']));
  const m = mark, j = () => (q() - 0.5) * 0.05, dx = j();
  const drop = (k) => T([[0.6 - 0.23 * k * m, dx * 0.5], [0.56, -0.085 * k * m + j()], [0.66, -0.125 * k * m + j() * 0.5], [0.6 + 0.16 * k * m, dx - 0.05 * k], [0.6 + 0.15 * k * m + j() * 0.6, dx + 0.05 * k], [0.66, 0.12 * k * m + j() * 0.5], [0.55, 0.08 * k * m + j()]]);
  shape(ctx, drop(1.12), 'rgba(246,206,70,0.55)');
  shape(ctx, drop(0.92), rgrad(ctx, ...T([[0.66, 0]])[0], R * 0.26, ['#ffe04c', '#fbcf22', '#f3bd2a']));
  // のどの かげと、とびだす おしべ
  shape(ctx, ell(O[0], O[1], R * 0.15, R * 0.17, 10), rgrad(ctx, O[0], O[1], R * 0.18, ['rgba(72,44,120,0.75)', 'rgba(72,44,120,0)']));
  const st = [[0.13, 0.32], [-0.1, 0.38], [0.02, 0.46]].map(([a, b]) => { const u = a + fan + (q() - 0.5) * 0.14, v = b * (0.84 + q() * 0.3); return [O, M([u * 0.4, v * 0.6]), M([u, v])]; });
  curves(ctx, st, '#7a5aa8', 0.6);
  curves(ctx, st, '#eadff8', 0.32);
  dotsOf(ctx, st.map((l) => [...l[2], R * 0.042]), '#5a4a86');
}
// ほの 先の つぼみ: ほそい つつの 先が ふくらんで とがる。open で ひらきかけ（花びらが すこし ほどける）
function lilacBud(ctx, x, y, ang, L, w, open = 0) {
  const P = (pts) => place(pts, x, y, ang);
  const [p0, p1] = P([[0, 0], [L, 0]]);
  const pet = (a, l, h, deep) => shape(ctx, P(place([[L * 0.2, -h * 0.2], [l * 0.55, -h * 0.5], [l * 0.85, -h * 0.42], [l, 0, 1], [l * 0.85, h * 0.42], [l * 0.55, h * 0.5], [L * 0.2, h * 0.2]], 0, 0, a)), lgrad(ctx, p0[0], p0[1], p1[0], p1[1], deep ? ['#8468b0', '#a48cce', '#b9a4dc'] : ['#9a80c4', '#c2aee4', '#ddd0f3']), '#7c62a4', 0.4);
  if (open) { pet(-0.62 * open, L * 0.98, w * 0.8, 1); pet(0.66 * open, L * 0.94, w * 0.8, 1); pet(0.1, L * 1.02, w * 0.9, 1); }
  stalk(ctx, P([[0, 0], [L * 0.2, 0], [L * 0.44, 0]]), [w * 0.3, w * 0.34, w * 0.56], ['#b9b6cc', '#84788f'], '#6f6488', 0.38, 10);
  if (open) { pet(-0.3 * open, L * 0.98, w * 0.76, 0); pet(0.36 * open, L * 0.9, w * 0.74, 0); } else { pet(0.05, L, w * 1.02, 1); pet(-0.09, L * 0.97, w * 0.74, 0); }
}
// ね: 1本ずつが 羽の ような ほそい 毛を もつ。くろっぽい むらさき〜ちゃいろの ねを なんぼんも かさねて ふさにする（線だけだと 水に たれた 糸に 見える）
function featherRoots(ctx, x, y, n, depth, spread, seed) {
  const q = seeded(seed * 67 + 5);
  const col = [['rgba(120,104,124,0.42)', '#7c6880'], ['rgba(84,66,92,0.44)', '#5c4862'], ['rgba(58,44,64,0.5)', '#3e2f46']];
  for (let layer = 0; layer < 3; layer++) {
    const hairs = [], cores = [];
    for (let i = 0; i < n; i++) {
      const k = ((i + 0.5 + (q() - 0.5) * 0.8) / n) * 2 - 1;
      const len = depth * (1 - 0.3 * Math.abs(k) ** 1.6) * (0.56 + q() * 0.46) * (1 - layer * 0.03);
      const x0 = x + k * 8, end = k * spread + (q() - 0.5) * 9, wav = (q() - 0.5) * 9, ph = q() * 6;
      const pt = (t) => [x0 + (end - (x0 - x)) * t ** 0.75 + wav * Math.sin(t * 4.2 + ph) * t, y + len * t];
      const m = 11;
      cores.push(Array.from({ length: m + 1 }, (_, j) => pt(j / m)));
      // 毛は 下へ ながれて たれる（まっすぐ 横に 出すと、マツや ブラシに 見えた）
      const hs = Math.round(len * 1.12);
      for (let j = 3; j < hs; j++) {
        const t = j / hs, p = pt(t);
        const l = (1.4 + 3.4 * Math.sin(PI * Math.min(1, 0.12 + t * 0.8)) ** 0.8) * (0.6 + q() * 0.7);
        const s = j % 2 ? 1 : -1;
        hairs.push([p, [p[0] + s * l * 0.42, p[1] + l * 0.36], [p[0] + s * l * (0.56 + q() * 0.14), p[1] + l * 0.98]]);
      }
    }
    lines(ctx, hairs, col[layer][0], 0.4, true);
    curves(ctx, cores, col[layer][1], 0.46);
  }
}
const waterHyacinth = {
  group: 'pickerelweed', level: 2, similar: ['hyacinth', 'lotus', 'japaneseIris', 'giantWaterLily'],
  box: [-85, -98, 84, 66],
  draw(ctx) {
    const W = 8; // 水の 面
    // 水の 線: うすく ほそく、ところどころ きれる（ふとい 帯に すると かげだけの 絵で ぼうに 見える）
    for (const [a, b, d, al] of [[-84, -16, 0, 0.75], [16, 82, 0.5, 0.75], [-72, -46, 3.4, 0.4], [44, 68, 3.8, 0.4]]) {
      const n = 14, up = [], dn = [];
      for (let i = 0; i <= n; i++) { const t = i / n, px = a + (b - a) * t, py = W + d + Math.sin(px * 0.19 + d) * 0.7, h = 0.85 * Math.sin(PI * t) ** 0.5; up.push([px, py - h]); dn.push([px, py + h]); }
      shape(ctx, [...up, ...dn.reverse()], `rgba(112,178,214,${al})`);
    }
    featherRoots(ctx, 0, W + 3, 10, 57, 26, 1); // すそを ひろげ、長さも ばらばらに（まっすぐ そろえると ほうきに 見えた）
    const leafOf = (spine, fat, at, ang, L, B, o = {}) => {
      floatStalk(ctx, spine, fat, at, o);
      roundBlade(ctx, ...spine[spine.length - 1], ang, L, B, o);
    };
    // 5つの えの つけねを たばねる 短い しん（ねも ここから でる。えと えの あいだに すきまを 出さない）
    shape(ctx, [[-10, 9], [0, 6], [11, 9], [9, 15], [0, 17], [-9, 15]], '#8db45e', '#466f30', 0.4);
    // うしろの は: えは 手前の えの かげに かくれる（見せると ふくらみの あいだが うまって、かげだけの 絵で かぞえられない）
    leafOf([[-2, 12], [-15, 1], [-30, -13], [-47, -30]], 8, 0.34, -2.05, 27, 27, { tone: 0, seed: 3, far: 0.88, long: 0.2 });
    leafOf([[3, 12], [17, 1], [33, -14], [44, -35]], 8, 0.34, -1.35, 27, 28, { tone: 0, seed: 2, long: 0.2 });
    // 花の ほ: みじかく、まばら。花は 7つ ひらき、先に ひらきかけと つぼみ（ヒヤシンスの ように びっしり 円柱に つめない）。
    // えを 先に 描いて じくの 中に つけねを かくす。じくは つぼみの あいだを とおって 先まで 見える
    const bloom = [[14.5, -81, 9.4, { yaw: 0.35, roll: 0.2, tint: 0.16, mark: 0.85, fan: 0.06 }], [25, -64, 11, { yaw: 1.05, roll: 0.14, cup: 0.55, mark: 0.9 }], [-17.5, -67, 11.2, { yaw: -1.08, roll: -0.12, cup: 0.55, tint: 0.08, mark: 0.9 }], [2.4, -70, 11.6, { yaw: 0.06, roll: -0.05, mark: 1.08, fan: 0.05 }], [20, -45, 10.2, { yaw: 0.52, roll: 0.2, tint: 0.1, mark: 1, fan: 0.1 }], [-13, -46, 11.4, { yaw: -0.44, roll: -0.2, fan: -0.12 }], [5, -52, 11.9, { yaw: 0.14, roll: 0.07, mark: 1.15, tint: 0.04, fan: -0.04 }]];
    for (const [x, y, r, o] of bloom) {
      const bx = o.cup ? x - Math.sign(o.yaw) * r * 1.1 : x; // よこを むいた 花は つつの うしろへ
      const sx = 4.3 + 2.6 * clamp((y + 69) / 30); // その 高さの じくの まんなか
      stalk(ctx, [[sx, y + 11], [sx + (bx - sx) * 0.5, y + 6], [bx, y + (o.cup ? 0.5 : 1)]], [2.2, 1.8, 1.9], ['#b6cf86', '#84a25e'], '#5d7348', 0.36, 8);
    }
    stalk(ctx, [[3.6, -72], [-1, -77], [-6, -81]], [2, 1.7, 1.6], ['#b6cf86', '#84a25e'], '#5d7348', 0.36, 8);
    stalk(ctx, [[4, 12], [7.8, -8], [7.4, -28], [4.8, -54], [4.2, -74], [4.4, -87]], [4.6, 4.3, 4, 3.4, 2.4, 1.7], ['#b6d67c', '#6f9c48'], '#466f30', 0.48, 30);
    lilacBud(ctx, 4.4, -86, -1.42, 12.5, 4.6);
    lilacBud(ctx, -5, -80.4, -2.2, 14, 7, 1);
    bloom.forEach(([x, y, r, o], i) => lilacFlower(ctx, x, y, r, { ...o, seed: i * 7 + 5 }));
    // 手前の は: ふくらみを おうぎの ように ひろげ、あいだに 白い すきまを あける。ふくらみの 上に ほそい えを 見せてから はを つける（かげだけに しても たまご形が 5つ かぞえられる）
    // 左右を そっくりに しない: 高さ・ふくらみの 大きさ・はの むきを 1つずつ かえ、まんなかの 1まいは よこを むく（そこから 花の くきが 下まで 見える。かくすと 花が 宙に ういて 見えた）
    leafOf([[4, 12], [23, 10], [43, 2], [59, -13]], 14.6, 0.4, -0.7, 29, 28, { seed: 5, near: 0.95, far: 0.9, long: 0.215, sheen: [0.6, 0.22, 0.8, 1] });
    leafOf([[-3, 12], [-21, 13], [-39, 9.4], [-58, -0.6]], 12.6, 0.4, 3.36, 26, 23, { seed: 6, long: 0.19, near: 0.8, sheen: [0.42, 0.36, 0.95, 0.7] });
    leafOf([[3, 12], [15, 3], [27, -9], [36, -24]], 13.4, 0.47, -1.1, 28, 30, { seed: 7, long: 0.25, sheen: [0.36, 0.3, 0.95, 1.15] });
    leafOf([[-2, 12], [-14, 2], [-25, -11], [-32, -27]], 14.2, 0.45, -1.95, 28, 28, { seed: 8, long: 0.26, far: 0.86, sheen: [0.66, 0.14, 0.7, 0.85] });
    leafOf([[0, 14], [-1.6, 3], [-3.6, -8], [-7, -22]], 12.4, 0.4, -1.8, 23, 19, { seed: 9, long: 0.25, near: 0.92, far: 0.3, curl: 0.09, sheen: [0.5, 0.2, 0.8, 0.8] });
    // しんの 手前の うすい さや: えの つけねを だいて かくす（はしが 見えると、くだを つないだ ように 見える）
    const sheath = [[-9, 12.6], [-5.5, 11], [-3, 12.2], [0.6, 10.2], [4, 12.2], [6.5, 10.8], [10, 12.4], [8.4, 15.4], [0.4, 17.2], [-7.6, 15.6]];
    shape(ctx, sheath, lgrad(ctx, -6, 9, 5, 18, ['#b4d47e', '#8fb85e', '#6b9646']), '#466f30', 0.42);
    curves(ctx, [[[-5, 12.4], [-3.4, 14.4], [-3, 16]], [[1, 11.6], [1.2, 14], [0.8, 16.4]], [[6, 12], [5, 14.2], [4.4, 16]]], 'rgba(70,111,48,0.45)', 0.35);
  },
};

export const SPECIES = { mothOrchid, fourOClock, aloe, titanArum, waterHyacinth };

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。null = 2まいめの 絵だけで 見える しるし）。
// よこから 引く 線が 花や みを かくさない ように、それぞれの ところの 外がわの はしに 置く
export const MARK_POINTS = {
  mothOrchid: [[-77, -17], [-34.5, 10], [69, -53], [63, 44]],
  fourOClock: [[-76, -50], [69, 8], [-40, 49], null],
  aloe: [[66, 31], [-36, -3.5], [-21, -62], [34.5, -41]],
  titanArum: [[9, -45], [-36, 11], [41, 1], null],
  waterHyacinth: [[-37, 11.5], [19.3, -86.8], [19, 40], [80, -28]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
// オシロイバナの みを わった ところ: 名前の もとに なった 白い こなは くろい みの 中に かくれて いる。
// 左に 花と はと みの ついた えだ、右に その みの ところを 大きく した まる。大きい みだけを ならべると、クロイチゴ・トリュフ・おにぎりに 見えた
// （花が 1つも なく、大きさも わからなかった から）。まるの 中は、おなじ えだの うけざらに のった まるごとの みと、たてに わった み。
const MIRA_LENS = { x: 34, y: 0, r: 54 };
// たてに わった み の 切り口: うすい くろい から の 中に 白い こなが いっぱい。から を あつく すると チョコや トリュフに、
// われ口を ぎざぎざに すると たまごに 見えたので、からは うすく、りんかくは みの 形の まま
function miraHalf(ctx, x, y, ang, r, seed) {
  const q = seeded(seed * 29 + 5);
  const P = (pts) => place(pts, x, y, ang, r);
  // 外がわの うねの ところが 5つの かどに すこし 出る
  const ring = (k) => {
    const n = 14, d = 1 - k, ts = Array.from({ length: n - 1 }, (_, i) => 0.5 - 0.5 * Math.cos((PI * (i + 1)) / n));
    const sd = (sg) => ts.map((t) => [NUT_L * (d * 0.42 + t * (1 - d)), sg * (nutHalf(t) - d) * (1 + 0.02 * Math.sin(t * 19 + sg))]);
    return P([[NUT_L * d * 0.42, 0], ...sd(-1), [NUT_L * (1 - d * 0.58) + 0.02, 0], ...sd(1).reverse()]);
  };
  // からの あつみ（手前の 下に まるい そとがわが すこし 見える）
  // 切り口の 下に うねの ある くろい そとがわを ひろく 見せる（白い 面だけだと おにぎりに 見えた）
  const low = (t, k) => P([[0.03 + t * NUT_L * 0.99, nutHalf(t) * (1 - k * 0.04) + 0.5 * k * Math.sin(PI * clamp(t * 0.96 + 0.02)) ** 0.8]])[0];
  const line = (k) => Array.from({ length: 15 }, (_, i) => low(i / 14, k));
  const back = [...line(0), ...line(1).reverse()];
  shape(ctx, back, '#221e1d', '#0c0a0a', 0.5);
  polys(ctx, [[...line(0.4), ...line(0.56).reverse()], [...line(0.84), ...line(0.96).reverse()]], '#4b4440');
  curves(ctx, [line(0.44), line(0.87)], 'rgba(196,184,174,0.5)', 0.5);
  curves(ctx, Array.from({ length: 9 }, (_, i) => { const t = 0.14 + i * 0.09; return [low(t, 0.62), low(t + 0.02, 0.7), low(t + 0.01, 0.8)]; }), 'rgba(168,156,148,0.4)', 0.6);
  shape(ctx, P(ell(NUT_L * 1.0, 0.06, 0.1, 0.16, 10)), '#5c524b', '#0c0a0a', 0.3);
  shape(ctx, ring(1.0), '#1f1a19', '#0c0a0a', 0.5);
  shape(ctx, ring(0.935), '#c2ab8a', null);
  const face = ring(0.905);
  const c = P([[NUT_L * 0.5, 0]])[0];
  shape(ctx, face, lgrad(ctx, c[0] - r, c[1] - r, c[0] + r * 0.9, c[1] + r, ['#ffffff', '#fffdf8', '#f3ede1']), 'rgba(150,130,100,0.6)', 0.3);
  // ほろほろの こな: あさい くぼみを ばらばらに ならべる（大きな くぼみ 1つと ひびに すると、ココナツや かいがらに 見えた）
  const dent = (n, r0, k) => Array.from({ length: n }, () => { const t = 0.12 + q() * 0.76, v = (q() * 2 - 1) * nutHalf(t) * 0.78; return ell(...P([[t * NUT_L, v]])[0], r0 * (0.5 + q()), r0 * k * (0.5 + q()), 7, q() * 3); });
  within(ctx, face, () => {
    polys(ctx, dent(14, 2.2, 0.6), 'rgba(210,200,178,0.13)');
    polys(ctx, dent(60, 0.2, 1), 'rgba(150,134,104,0.4)');
    polys(ctx, dent(12, 0.5, 0.8), 'rgba(176,162,132,0.4)');
  });
}
fourOClock.alt = {
  box: [-90, -56, 90, 56],
  draw(ctx) {
    const q = seeded(77);
    // 左の えだ: 2まいずつ 向かいあう は、ながい つつの 花 2つ、つぼみ、うけざらに のった み 2つ。花を みより 大きく（みだけが 目立つと、なんの 絵か わからない）
    const stem = (pts, w) => stalk(ctx, pts, w, ['#a6cc74', '#658f42'], '#3a6230', 0.45, 24);
    const N = [-58, 22], K = [-64, -1], fork = [-40, 11];
    miraLeaf(ctx, ...N, -0.42, 21, 13, { seed: 6, far: true, bow: -0.1 });
    stem([fork, [-37, 7], [-37.6, 3]], [1.7, 1.6, 1.5]);
    stem([fork, [-34, 10], [-30, 8.4]], [1.7, 1.6, 1.5]);
    stem([N, [-49, 15], fork], [2.4, 2.1, 1.8]);
    stem([K, [-70, -5], [-73, -9]], [2.2, 2, 1.9]);
    stem([K, [-58, -6], [-55, -11]], [2.2, 2, 1.9]);
    stem([N, [-62, 10], K], [2.8, 2.6, 2.4]);
    ground(ctx, this.box, 53, () => stem([[-56, 58], [-56, 38], N], [3.6, 3.4, 3])); // 切った えだの はしは まっすぐに
    miraBud(ctx, ...K, -1.62, 17, 4.6, 2);
    miraFlower(ctx, -73, -9, -1.3, 27, 16, { turn: 0.72, seed: 1, fan: 5.2, bend: -0.08 });
    miraFlower(ctx, -55, -11, -0.62, 30, 15.5, { turn: 0.36, seed: 4, bend: -0.06, fan: 5.8 });
    shape(ctx, ell(...K, 2.1, 1.6, 12), '#93a45c', '#4a6234', 0.36);
    shape(ctx, ell(...N, 2.6, 2, 12), '#93a45c', '#4a6234', 0.36);
    miraLeaf(ctx, ...N, 2.85, 27, 17, { seed: 4 });
    miraLeaf(ctx, ...N, 0.8, 28, 17, { seed: 0, bow: -0.12 });
    for (const [x, y, a, n] of [[-37.8, 3.4, -1.75, 1], [-30.4, 8.6, -0.35, 2]]) { miraSaucer(ctx, x, y, a, 3, n); miraNut(ctx, x, y, a, 2.9, n); }
    // 小さな まる → 大きな まる
    const ring = '#8f98a6', [sx, sy, sr] = [-34, 3.6, 11.4];
    const { x: X, y: Y, r: R } = MIRA_LENS;
    lines(ctx, [[[sx + 1.4, sy - sr], [X - 37, Y - 39.4]], [[sx + 1.4, sy + sr], [X - 43, Y + 32.6]]], ring, 0.7);
    const lens = ell(X, Y, R, R, 64);
    shape(ctx, lens, '#ffffff', null);
    within(ctx, lens, () => {
      // みは 2つとも えだの うけざらに のせた まま 見せる。みだけを ころがすと、まるごとは かぶとむしや チョコ、わった みは ココナツや かいがらに 見えた
      const big = (pts, w) => stalk(ctx, pts, w, ['#a6cc74', '#658f42'], '#3a6230', 0.6, 20);
      const [A, B] = [[9, 1], [42, 17]];
      big([[13, 28], [9, 16], A], [6.4, 5.8, 5.6]);
      big([[13, 28], [28, 28], B], [6.4, 5.8, 5.6]);
      big([[-26, 48], [-4, 38], [13, 28]], [8.4, 7.8, 7.2]);
      shape(ctx, ell(13, 28, 4.6, 3.9, 14), rgrad(ctx, 11.6, 26.4, 7, ['#b4d07e', '#93a45c', '#87784a']), '#4a6234', 0.5);
      miraSaucer(ctx, ...A, -1.62, 15.5, 5, true);
      miraNut(ctx, A[0], A[1] - 0.6, -1.62, 14.6, 8, true);
      miraSaucer(ctx, ...B, -0.42, 17, 6, true);
      miraHalf(ctx, B[0] - 1, B[1] + 0.4, -0.42, 16.4, 3);
      // こぼれた こな: 黒い からと うけざらの みどりの 上に のせる（白い カードの 上では 白い こなが 見えない）
      const at = (pts) => place(pts, ...B, -0.42, 16.4);
      // 切り口の 白い ところから、くろい ふちを こえて 1か所で 下へ ほろほろ こぼれる つぶ。ふちの ちかくに 多く、下ほど 少ない（ひとつづきの 形に すると、とけた ロウに 見えた）
      const grains = (n, k, size) => Array.from({ length: n }, () => { const d = q() ** k, t = 0.5 + (q() + q() - 1) * (0.34 - 0.1 * d); return [...at([[t * NUT_L, nutHalf(t) * 0.84 + d * 0.74]])[0], size * (0.45 + q() * 0.8) * (1 - d * 0.35)]; });
      const lumps = grains(40, 2.6, 0.8);
      const chips = lumps.map(([a, b, r]) => { const n = 5 + Math.floor(q() * 3), s0 = q() * 6; return Array.from({ length: n }, (_, i) => { const e = s0 + (i / n) * TAU, k = r * (0.7 + q() * 0.7); return [a + Math.cos(e) * k, b + Math.sin(e) * k * 0.8]; }); });
      polys(ctx, chips.map((l) => l.map(([a, b]) => [a + 0.2, b + 0.35])), 'rgba(40,40,30,0.4)');
      polys(ctx, chips, '#fbf7ec');
      dotsOf(ctx, grains(230, 2.2, 0.4), '#fffdf6');
    });
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.strokeStyle = '#5f6875';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    shape(ctx, lens, null, ring, 1.3);
  },
  marks: [[0, -80, -38], [1, 22, -20], [3, 66, 8]],
};

// ショクダイオオコンニャクの は（花の ない とき）: じめんから 1本の ふとい えが 立ち、てっぺんで 3つに わかれて ひろがる。これで 1まいの は。
// 花と おなじ 場所・おなじ じめんの 高さに 立てる（おなじ いもから、花の かわりに 出て くる）。
// 小さな はを たくさん こんもり つけたり、うでを 長く 見せたり すると、ただの 木に 見えた。木では なく「大きな 1まいの は」に 見せる ために:
// (1) ななめ上から 見て、3つに さけた ひらたい はの 面を ぜんぶ 見せる。(2) うすい みどりの えだ（はの まんなかの 脈に あたる）を はの 上に 描き、1つの ところから 3本に わかれるのが 見える。
// (3) 小さな はは 大きく 少なく、つけねは えだの ひれに つづく。(4) えは みどりで、下から 上へ ほそる。ねもとに さやの は、土の 下に いもを 見せる（v0.46.0 の なおし。えだと はだけでは 木か パパイヤに 見えた）。
const TITAN_TOP = { x: 1, y: -27, w: 78, tilt: 0.7 }; // 3つに わかれる ところ・はの 半径・たての つぶれ（ななめ上から 見る）
// はの 面の 上の 点 (u, v)（半径 1、v = 手前）→ 画面。まんなかが すこし 高く、はしは たれる
const titanTop = (u, v) => { const r2 = u * u + v * v, T = TITAN_TOP; return [T.x + u * T.w, T.y + v * T.w * T.tilt - 5 + 12 * r2]; };
// 小葉 1まい: 面の 上で (u, v) から ang の むきへ 長さ L。先は きゅうに ほそく とがる（雨の しずくが おちる 先）
function titanLeaflet(ctx, u, v, ang, L, w, bend, tone) {
  const c = place([[0, 0], [0.33, bend * 0.6], [0.68, bend * 0.7], [1, -bend * 0.1]], u, v, ang, L);
  const B0 = band(c, (t) => (w / 2) * (0.16 + 0.84 * Math.sin((PI / 2) * clamp(t / 0.44)) ** 0.9) * (t < 0.44 ? 1 : Math.cos((PI / 2) * clamp((t - 0.44) / 0.56) ** 1.25) ** 0.95), 16);
  const M = (list) => list.map((p) => { const o = titanTop(p[0], p[1]); if (p[2]) o.push(1); return o; });
  const at = (t, k) => M([B0.at(t, k)])[0];
  const [a, b] = [at(0.45, -1), at(0.45, 1)];
  const lit = a[0] * 0.5 + a[1] * 0.86 < b[0] * 0.5 + b[1] * 0.86 ? -1 : 1;
  const [g0, g1] = lit < 0 ? [a, b] : [b, a];
  shape(ctx, M(B0.out), lgrad(ctx, g0[0], g0[1], g1[0], g1[1], tone[0]), tone[1], 0.42);
  polys(ctx, [M(B0.strip(0, -lit * 0.95, 0.02, 0.97))], 'rgba(16,52,24,0.2)');
  polys(ctx, [M(B0.strip(lit * 0.3, lit * 0.72, 0.2, 0.7))], 'rgba(240,252,220,0.2)'); // つや
  const vs = [];
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const t = 0.08 + i * 0.115; vs.push([at(t, 0), at(t + 0.035, s * 0.45), at(t + 0.09, s * 0.88)]); }
  curves(ctx, vs, 'rgba(214,236,176,0.42)', 0.26);
  curves(ctx, [M(B0.side(0, 0, 0.94, 8))], 'rgba(222,240,184,0.85)', 0.6);
}
// 土の 線（うすい 帯。上と 下を 分ける ためだけ）
function soilLine(ctx, x0, x1, y) {
  const n = 22, up = [], dn = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, h = Math.sin(PI * t) ** 0.4; up.push([x, y - 0.6 + Math.sin(i * 1.7) * 0.6 - 0.8 * h]); dn.push([x, y + 0.4 + Math.sin(i * 2.3 + 1) * 0.6 + 1.8 * h]); }
  shape(ctx, [...up, ...dn.reverse()], 'rgba(150,120,90,0.5)');
}
// 土の 下の 大きな いも（コンニャクいも）: ひらたい まるで、うえの くぼみから めが 出て、ねは めの まわりから よこへ のびる。
// えが 1つの いもから 出て いる ところを 見せると、木では なく「いもから 出た 1まいの は」と わかる
function titanCorm(ctx, x, y, w, h) {
  const q = seeded(88);
  // ねは いもの 上の かたから 1本ずつ べつの ところで 出て、よこから 下へ まがって たれる（長さは ばらばら）
  // 左右を そっくりに しない・ふとい 弓なりに しない（クモや カニの あしに 見えた）。ほそく、くねらせて、うしろの ものから
  for (const [a, l, d0, wav, wd] of [[-2.02, 26, 0.3, 0.5, 1.5], [-1.2, 21, 0.5, -0.6, 1.4], [-2.3, 33, 0.16, -0.5, 1.9], [-0.94, 34, 0.3, 0.55, 1.9], [-2.5, 19, 0.6, 0.6, 1.5], [-0.72, 24, 0.12, -0.5, 1.6], [-2.72, 27, 0.42, -0.4, 1.7], [-0.46, 17, 0.7, 0.5, 1.4], [-2.95, 14, 0.8, 0.5, 1.3], [-0.2, 23, 0.55, -0.55, 1.6]]) {
    const c = Math.cos(a), sg = Math.sign(c), pts = [[x + c * w * 0.9, y + Math.sin(a) * h * 0.86]], ph = q() * 6;
    for (let i = 0, d = d0; i < 8; i++) { d += 0.1 + Math.cos(i * 1.3 + ph) * wav * 0.5; const [px, py] = pts[i]; pts.push([px + (sg * Math.cos(d) * l) / 8, py + (Math.sin(d) * l) / 8]); }
    stalk(ctx, pts, [wd, wd * 0.86, wd * 0.62, 0.3], ['#efe2c8', '#c9b28c'], '#8d7450', 0.3, 18);
  }
  const out = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU, c = Math.cos(a), k = Math.sin(a); const m = 1 + (q() - 0.5) * 0.035; return [x + c * w * m, y + (k < 0 ? k * h * (1 - 0.12 * Math.exp(-((c / 0.3) ** 2))) : k * h * 0.96) * m]; });
  shape(ctx, out, rgrad(ctx, x - w * 0.36, y - h * 0.5, w * 1.35, ['#cfa980', '#b28a62', '#8d6846', '#6a4c34']), '#4e3726', 0.55);
  within(ctx, out, () => {
    // めを とりまく うすい わと、こまかい いぼ・すじ
    curves(ctx, [0.36, 0.56, 0.78, 0.95].flatMap((k) => [[0, 0.3 + q() * 0.16], [0.52 + q() * 0.1, 1]].map(([a0, a1]) => Array.from({ length: 8 }, (_, i) => { const a = PI * (a0 + ((a1 - a0) * i) / 7); return [x - Math.cos(a) * w * k * 1.02, y - h * 0.92 + Math.sin(a) * h * k * 1.62 + (q() - 0.5) * 0.9]; }))), 'rgba(84,56,34,0.26)', 0.42);
    polys(ctx, Array.from({ length: 34 }, () => { const a = q() * TAU, k = Math.sqrt(q()) * 0.92; return ell(x + Math.cos(a) * w * k, y + Math.sin(a) * h * k, 0.7 + q() * 1.1, 0.4 + q() * 0.6, 7); }), 'rgba(78,52,32,0.3)');
    dotsOf(ctx, Array.from({ length: 40 }, () => { const a = q() * TAU, k = Math.sqrt(q()) * 0.9; return [x + Math.cos(a) * w * k, y + Math.sin(a) * h * k, 0.2 + q() * 0.35]; }), 'rgba(240,216,180,0.4)');
    shape(ctx, out, rgrad(ctx, x - w * 0.25, y - h * 0.45, w * 1.25, ['rgba(60,36,20,0)', 'rgba(60,36,20,0)', 'rgba(60,36,20,0.22)', 'rgba(210,180,150,0.18)']));
  });
  return out;
}
titanArum.alt = {
  box: [-83, -92, 85, 101],
  draw(ctx) {
    const G = 62, q = seeded(5);
    const T = {
      far: [['#6aa850', '#4d8a42', '#386e37'], '#28502a'],
      mid: [['#82bc5a', '#5a9a49', '#407c3a'], '#2a5529'],
      near: [['#98cc6a', '#68a84c', '#488844'], '#2d5a2a'],
    };
    const ribs = [];
    // 1つの えだ: [むき, はじまり r, おわり r, まがり] の 両がわに 小葉。先に 1まい
    const twig = (p0, p1, bow, w0, sides, size, tone) => {
      const [dx, dy] = [p1[0] - p0[0], p1[1] - p0[1]];
      const pt = (t) => [p0[0] + dx * t - dy * bow * Math.sin(PI * t), p0[1] + dy * t + dx * bow * Math.sin(PI * t)];
      const line = Array.from({ length: 7 }, (_, i) => pt(i / 6));
      const fin = band(line, (t) => size * 0.13 * Math.sin(PI * clamp(0.12 + t * 0.8)), 12);
      shape(ctx, fin.out.map((p) => titanTop(p[0], p[1])), tone[0][1], tone[1], 0.36);
      for (const [t, s, k] of sides) {
        const p = pt(t), b = pt(t - 0.05), c = pt(t + 0.05);
        const d = s * (1.02 - 0.3 * t + (q() - 0.5) * 0.2);
        titanLeaflet(ctx, p[0], p[1], Math.atan2(c[1] - b[1], c[0] - b[0]) + d, size * k * (0.9 + q() * 0.2), size * (0.43 + q() * 0.06), (s || 1) * -0.1, tone);
      }
      ribs.push([line, w0]);
    };
    const P = (a, r) => [Math.sin(a) * r, Math.cos(a) * r]; // a = 0 が 手前
    const E = [[0.2, -1, 0.7], [0.24, 1, 0.74], [0.5, -1, 0.96], [0.54, 1, 0.98], [0.8, -1, 0.9], [0.82, 1, 0.88], [1, 0, 1]];
    const frond = (a, sp, r1, size, tone) => {
      const f = P(a, 0.3);
      twig([0, 0], f, 0, 4.6, [[0.3, -1, 0.56], [0.3, 1, 0.56], [0.78, -1, 0.72], [0.78, 1, 0.72]], size, tone);
      const far = Math.cos(a - sp) < Math.cos(a + sp) ? [-1, 1] : [1, -1]; // おくの えだから 先に
      for (const s of far) twig(f, P(a + s * sp, r1 * (0.97 + q() * 0.06)), s * 0.07, 3, E.map(([t, k, l]) => [t, k * s, l]), size, tone);
    };
    // 3つは ぐるりと おなじ くらいの あいだで、正面からは すこし ずらす（左右 そっくりに すると、うでを ひろげた 人形に 見えた）
    frond(PI - 0.2, 0.5, 0.72, 0.37, T.far);
    // えは おくの はより 手前、左右の はより うしろ。てっぺんで うでと おなじ 太さに なり、そのまま 3本に つづく
    const pole = () => titanStalk(ctx, [[0.6, 68], [-2.4, 40], [-2.6, 10], [0, -18], titanTop(0, 0)], [14, 12.4, 10.6, 8.6, 5.4], 9, 58, '#34502a', 1.35);
    // 土の 線は いちばん うしろ。いもは 土の 中、えと さやの はは いもの てっぺんから 出て 線を つきぬける
    // （線を 手前に かさねると、くきに テープを まいた ように 見え、いもは べつに おいた ジャガイモに 見えた）
    soilLine(ctx, -62, 63, G + 0.4);
    // おくの さやは いもより 先に 描く: つけねが いもの かたの うしろへ かくれる（手前で 切ると、いもとの あいだに 白い すきまが 見えた）
    titanSheaths(ctx, 0, G + 3, 0.98, false);
    const corm = titanCorm(ctx, 0, G + 20, 29, 18);
    const seat = Array.from({ length: 13 }, (_, i) => { const t = -1 + i / 6; return [t * 13.4, G + 3.4 + 4.6 * Math.sqrt(1 - t * t)]; }); // さやの つけねが いもに つく 線
    within(ctx, corm, () => shape(ctx, ell(0, G + 6.4, 17, 5.6, 20), rgrad(ctx, 0, G + 6.4, 17, ['rgba(58,36,22,0.7)', 'rgba(58,36,22,0.34)', 'rgba(58,36,22,0)'])));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-40, -45);
    for (const p of [[-40, G + 3], ...seat, [40, G + 3], [40, -45]]) ctx.lineTo(p[0], p[1]);
    ctx.clip();
    pole();
    titanSheaths(ctx, 0, G + 3, 0.98, true);
    ctx.restore();
    curves(ctx, [seat.slice(1, 12)], '#4e3726', 0.55);
    curves(ctx, [seat.slice(1, 12).map(([a, b]) => [a * 1.16, b + 1.7])], 'rgba(78,52,32,0.4)', 0.4); // つけねを かこむ わ
    frond(-1.22, 0.54, 0.74, 0.385, T.near);
    frond(1.0, 0.48, 0.72, 0.375, T.mid);
    // うすい みどりの えだを はの 上に: まんなかから 3本 → それぞれ 2本。先に ふちを ぜんぶ 引いて、つなぎめに 線を 出さない
    const paths = ribs.map(([l, w]) => [l.map((p) => titanTop(p[0], p[1])), w]);
    for (const [l, w] of paths) stalk(ctx, l, [w + 0.8, w * 0.8 + 0.8, w * 0.34 + 0.8], '#3c6030', null, 0, 16);
    for (const [l, w] of paths) stalk(ctx, l, [w, w * 0.8, w * 0.34], ['#c6de92', '#8db45e'], null, 0, 16);
  },
  marks: [[3, -60, -34]],
};
