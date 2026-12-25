// catalog/plant25.js — しょくぶつの ずかん画: 花（v0.47.0 で 足した 5種）。部品は plant.js、まがった 面と はの 作り方は plant17.js・plant21.js と 同じ。
//
// sweetPea スイートピー / nemophila ネモフィラ / cockscomb ケイトウ / strelitzia ゴクラクチョウカ / gentian リンドウ
//
// かくにん: 写真の サイトは ひらけなかった ので、5種とも 図鑑や 植物誌の 文（形・はば・数・色）だけで くらべた。写真で くらべた ものは ない。
// どの 絵も、かげだけに しても 花と はが はなれて 見える ように おく。

import { PI, trace, shape, stroke, within, lgrad, rgrad, seeded, resample } from '../draw.js';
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
// tone(u, v, あかるさ, うらか) = 色。every = 色の だんを なんこに 1つ とるか。ease = 先の ほうを どれだけ こまかく するか（まるい 先は 大きく する）、us = くぎりを ぜんぶ きめる とき（長さは nu + 1）
const LIGHT = [-0.46, -0.62, 0.636]; // 光は 左上の 手前から
// 折れ線の 1くぎりを k 等分する（面に そって まがる 脈を なめらかに）
const bent = (v, k) => v.flatMap((p, i) => (i ? Array.from({ length: k }, (_, m) => [v[i - 1][0] + ((p[0] - v[i - 1][0]) * (m + 1)) / k, v[i - 1][1] + ((p[1] - v[i - 1][1]) * (m + 1)) / k]) : [p]));
function sheet(ctx, f, { nu = 12, nv = 20, tone, edge = null, edgeW = 0.4, veins = [], vein = null, veinW = 0.3, from = -1, to = 1, rim = true, folds = [], ease = 1.25, us = null, every = 3 }) {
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
        if ((i - i0) % every && i < i1) continue; // 色の だんは ふつう 3つに 1つで じゅうぶん なめらか（はやい）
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
// ang = よこの 脈が 先へ ながれる ぐあい、wave = ふちの うねり、lite = これより せまい はは 細かい 脈を はぶく、vEnd = 脈の 先が とどく いちばん 先（1 より 小さく すると、かげも 先で かどに なって、大きな はの 先から はみでない）、skip = つけねから 何本めまでの 脈を はぶくか（ほかの はの 下に かくれる ところ）、neck = つけねを ほそい えに する（1 = しない、小さいほど ほそい）、map = さいごに 点を うごかす（ななめに たおした 花の 面に のせる とき）、soft = 小さな はで 脈の かげを はぶく（ごちゃごちゃ させない）
function blade(ctx, spine, w, { teeth = 0, depth = 0.1, even = 1, corners = [], pos = 0.42, fat = 0.8, slim = 1.1, up = 1, down = 1, tone, dark = '18,44,20', edge, edgeW = 0.45, vein, veinW = 0.36, midW = 0.85, veins = 6, puff = 'rgba(240,250,222,0.16)', root = null, ang = 1, wave = 0.02, neck = 1, lite = 13.5, skip = 0, vEnd = 1, net = null, seed = 1, map = null, soft = false }) {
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
  if (!small && !soft) lines(ctx, vs.slice(0, Math.round(veins * 0.75 - skip) * 2).map((l) => l.slice(0, 3).map(([x, y]) => [x + 0.45 * k, y + 0.55 * k])), `rgba(${dark},0.2)`, 1.1 * k, true);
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

// ---------- スイートピー ----------
// 花は 3つの 部品: うしろに たつ はばの ひろい はた（ふちが なみうつ）、その 前に かさなる 小さめの つばさ 2まい、あいだに かくれる 小さな ふね。
// ぜんぶ つけねから おうぎに ひろがる 面なので、1つの 作り方（peaFan）で まげかたと ひろがりだけを かえる。

// 花の むき: yaw = よこを むく、pitch = うえを むく、roll = かたむき。返す (右, 上, 手前) → 画面の [x, y, z]
function turned(cx, cy, s, { yaw = 0, pitch = 0, roll = 0 } = {}) {
  const [cw, sw, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return (x, y, z) => {
    const x1 = x * cw + z * sw, z1 = z * cw - x * sw;
    const y2 = y * cp + z1 * sp, z2 = z1 * cp - y * sp;
    return [cx + s * (x1 * cr + y2 * sr), cy + s * (x1 * sr - y2 * cr), s * z2];
  };
}

// dir = 花びらの むき（0 = まうえ、右まわり）、half = ひろがりの 半分、R = 長さ、round = よこの はしの まるみ、z = [つけねの 高さ, ふくらみ, よこの そりかえり]、wave・n = ふちの なみの 大きさ と 数
function peaFan(ctx, F, { dir = 0, half = 1, R = 1, long = 0, notch = 0, round = 0.3, crease = 0, z = [0, 0, 0], wave = 0.06, n = 4, seed = 1, tone, nu = 9, nv = 26, veins = 4, edge = 'rgba(176,58,112,0.85)', vein = 'rgba(196,66,126,0.3)' }) {
  const q = seeded(seed * 911 + 7);
  const [p1, p2, p3] = [q() * TAU, q() * TAU, q() * TAU];
  const k2 = 0.7 + q() * 0.6;
  const f = (u, v) => {
    const a = dir + v * half;
    // なみは 2つの こまかさを まぜて、おなじ 山が ならばない ように
    const w = Math.sin(v * n * 2.6 + p1) * (0.75 + 0.35 * Math.sin(v * 2 + p3)) + 0.55 * k2 * Math.sin(v * n * 4.7 + p2);
    const r = R * (1 + long * Math.cos(2 * a) - notch * Math.exp(-((v / 0.15) ** 2)) + wave * 0.75 * w) * (1 - round * Math.abs(v) ** 4) * u;
    const up = u ** 2.6;
    return F(Math.sin(a) * r, Math.cos(a) * r + wave * 0.35 * w * up, z[0] + z[1] * Math.sin(u * 2.2) - z[2] * u * u * v * v - crease * Math.exp(-((v / 0.13) ** 2)) * u * (1.2 - u) + wave * 1.5 * w * up);
  };
  const vs = [];
  for (let i = -veins; i <= veins; i++) vs.push([[0.16, i / (veins + 1)], [0.5, i / (veins + 0.8)], [0.86 - 0.05 * Math.abs(i % 2), i / (veins + 0.55)]]);
  sheet(ctx, f, { nu, nv, tone, edge, edgeW: 0.32, veins: vs, vein, veinW: 0.24 });
}

// 花の 色: つけねは 白く、ふちへ むかって ピンク。つばさは はたより うすい
const PEA_BANNER = [[255, 238, 236], [253, 206, 222], [248, 168, 200], [242, 138, 180]];
const PEA_WING = [[255, 250, 246], [255, 236, 240], [252, 208, 222], [246, 178, 202]];
const peaTone = (stops, low = 0.6) => (u, v, k, back) => {
  const c = ramp(stops, u * 0.96);
  const m = low + (1.08 - low) * clamp(0.2 + k * 0.95);
  return [c[0] * (back ? 0.95 : 1) * (0.35 + 0.65 * m), c[1] * m, c[2] * (0.14 + 0.86 * m)];
};

// はた（うしろの 大きな 花びら）は うえの まんなかが くぼみ、2つに わかれて 大きく なみうつ。ふちの なみを こまかく そろえて すじを たくさん ひくと、ホタテの 貝がらに 見えた。
function peaBloom(ctx, x, y, s, { yaw = 0, pitch = 0.1, roll = 0, seed = 1 } = {}) {
  const F = turned(x, y, s, { yaw, pitch, roll });
  peaFan(ctx, F, { dir: 0, half: 2.2, R: 1.08, long: -0.09, notch: 0.26, round: 0.5, crease: 0.34, z: [0, 0.1, 0.3], wave: 0.105, n: 3.9, seed, nv: 24, nu: 6, veins: 3, vein: 'rgba(196,66,126,0.17)', tone: peaTone(PEA_BANNER, 0.72) });
  // はたの まえに つばさが おとす かげ
  const sh = [F(-0.46, -0.04, 0.05), F(-0.4, 0.34, 0.05), F(0, 0.5, 0.05), F(0.4, 0.34, 0.05), F(0.46, -0.04, 0.05), F(0, -0.16, 0.05)];
  const [gx, gy] = F(0, 0.02, 0.1);
  shape(ctx, sh, rgrad(ctx, gx, gy, s * 0.5, ['rgba(170,52,104,0.36)', 'rgba(170,52,104,0.1)', 'rgba(170,52,104,0)']));
  // ふね: つばさの あいだから 先だけ のぞく、まるい 小ぶねの 形（うすい ピンク。白く とがらせると 歯に 見える）
  shape(ctx, [F(-0.1, -0.12, 0.3), F(0.1, -0.12, 0.3), F(0.15, -0.4, 0.5), F(0.07, -0.62, 0.55), F(-0.07, -0.62, 0.55), F(-0.15, -0.4, 0.5)], '#f9cfdc', 'rgba(192,86,128,0.75)', 0.28);
  shape(ctx, [F(-0.18, 0, 0.12), F(0, 0.03, 0.12), F(0.18, 0, 0.12), F(0.18, -0.2, 0.2), F(0, -0.3, 0.3), F(-0.18, -0.2, 0.2)], '#eda6bf'); // のどもとを うめる（はたと つばさの あいだに 白い すきまを 出さない）
  // つばさ 2まい。むこうがわを 先に。のどもとで くっつき、手前の 1まいが 少し 大きく かさなる（おなじ 大きさで よこへ ひらくと、犬の ほおに 見える）
  const far = yaw > 0 ? 1 : -1;
  for (const sg of [far, -far]) {
    const near = sg !== far;
    peaFan(ctx, F, { dir: sg * (near ? 2.62 : 2.42) + 0.05 * Math.sin(seed), half: 0.76, R: near ? 0.78 : 0.7, round: 0.4, z: [0.14, near ? 0.5 : 0.4, 0.2], wave: 0.045, n: 2.3, seed: seed * 3 + sg, nv: 12, nu: 6, veins: 1, tone: peaTone(PEA_WING, 0.74), edge: 'rgba(192,86,128,0.8)', vein: 'rgba(206,96,140,0.18)' });
  }
}

// よこを むいた 花。正面の 花の 面を そのまま よこへ まわすと、つばさが おりかさなって やぶれた 布に 見えたので、よこ顔は べつに 作る:
// うしろへ そった はた → むこうの つばさ → ふね → 手前の つばさ（まるい たまごがた）→ がく。ぜんぶ おなじ のどもと（0, 0）から 出し、がくの 先を 上に かさねて つなぎめを かくす。
// d = 花の むき（-1 = 左）、P(前, 上) = 花の 中の いち、from = 長い くきの どこから 出るか
function peaSide(ctx, x, y, s, d, from, { seed = 1, tip = 0, open = 0 } = {}) {
  const [c, n] = [Math.cos(tip), Math.sin(tip)];
  const P = (a, b, z = 0) => [x + d * s * (a * c + b * n), y - s * (b * c - a * n), z * s];
  // みじかい えは ながい くきの 中から 出て、がくの そこへ（がくより 先に 描く）
  const foot = P(-0.47, -0.17);
  stalk(ctx, [from, [from[0] * 0.55 + foot[0] * 0.45, from[1] * 0.55 + foot[1] * 0.45 + 1.3], foot, P(-0.36, -0.12)], [1.8, 1.8, 1.6, 1.7], ['#a2c67c', '#64924c'], '#3f6a36', 0.35, 16);
  peaFan(ctx, turned(x, y, s, { yaw: d * (0.72 + open), pitch: 0.1, roll: d * (0.04 - tip) }), { half: 1.78, R: 1.13, long: 0.02, notch: 0.13, round: 0.58, crease: 0.2, z: [0, 0.08, 0.34], wave: 0.075, n: 3.4, seed, nv: 20, nu: 6, veins: 3, vein: 'rgba(196,66,126,0.17)', tone: peaTone(PEA_BANNER, 0.72) });
  // 花びら 1まい: のどもとから 出て まるく ふくらむ たまごがた。dir = むき（0 = まえ、＋ = 上）、half = ふくらみ、sag = 先の さがり
  const lobe = (dir, half, R, sag, w) => (u, v) => {
    const a = dir + v * half, l = R * Math.max(0, Math.cos((v * PI) / 2)) ** 0.62 * u * (1 + w * Math.sin(v * 5 + seed));
    return P(Math.cos(a) * l, Math.sin(a) * l - sag * l * l, 0.34 * Math.sin(u * 1.9) * Math.cos(v * 1.45));
  };
  const petal = (f, tone, veins, nv) => sheet(ctx, f, { nu: 6, nv, ease: 1, tone, edge: 'rgba(192,86,128,0.85)', edgeW: 0.32, veins, vein: 'rgba(206,96,140,0.24)', veinW: 0.24 });
  // つばさが はたに おとす かげ
  const [sx, sy] = P(0.3, 0.06);
  shape(ctx, [P(0, 0.05), P(0.12, 0.3), P(0.36, 0.34), P(0.54, 0.2), P(0.5, 0), P(0.1, -0.1)], rgrad(ctx, sx, sy, s * 0.42, ['rgba(170,52,104,0.34)', 'rgba(170,52,104,0.12)', 'rgba(170,52,104,0)']));
  petal(lobe(0.1, 0.62, 0.8, 0.16, 0.03), (u, v, k, b) => mix(peaTone(PEA_WING, 0.74)(u, v, k, b), [226, 138, 172], 0.3), [], 9);
  shape(ctx, [P(0, -0.04), P(0.2, -0.32), P(0.42, -0.5), P(0.62, -0.5), P(0.56, -0.2)], '#f6bfd2', 'rgba(192,86,128,0.8)', 0.3); // ふねは 下に ふちだけ
  const near = lobe(-0.27, 0.74, 0.94, 0.13, 0.035);
  petal(near, peaTone(PEA_WING, 0.74), [-0.42, -0.08, 0.3].map((v) => [[0.3, v * 0.8], [0.6, v], [0.86, v * 1.1]]), 13);
  // がく: よこから 見た カップ。先の とがった 3つが はたと つばさの つけねに かぶさる
  const cup = [P(-0.46, -0.21), P(-0.26, -0.27), P(-0.02, -0.25), [...P(0.2, -0.3), 1], P(0.07, -0.15), P(0.05, -0.11), [...P(0.29, -0.07), 1], P(0.06, 0), P(0.03, 0.04), [...P(0.15, 0.21), 1], P(-0.08, 0.1), P(-0.28, 0.01), P(-0.45, -0.09)];
  const [g0, g1] = [P(-0.2, 0.09), P(-0.14, -0.28)];
  shape(ctx, cup, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['#abd084', '#83b260', '#5c8f49']), '#3f6a36', 0.35);
  curves(ctx, [[P(-0.41, -0.12), P(-0.15, 0.02), P(0.09, 0.15)], [P(-0.42, -0.15), P(-0.1, -0.09), P(0.21, -0.07)], [P(-0.41, -0.18), P(-0.14, -0.21), P(0.13, -0.26)]], 'rgba(63,106,54,0.5)', 0.28);
}

// 正面の 花の みじかい え。ながい くきの 中から 出て、花の うしろへ 入る（花より 先に 描く）
function peaPedicel(ctx, x, y, from, sag = 1.6) {
  stalk(ctx, [from, [from[0] * 0.6 + x * 0.4, from[1] * 0.6 + y * 0.4 + sag], [x, y]], [1.5, 1.8, 1.8], ['#a2c67c', '#64924c'], '#3f6a36', 0.35, 14);
}

// は 1まい = たまごがたの 小さい は 2まい ＋ 先が 3つに わかれる まきひげ。ang = えの むき
const PEA_LEAF = [['#a4cc84', '#74a862', '#4e8650'], ['#90bc76', '#659a58', '#437a48'], ['#b2d690', '#83b46c', '#5a9058']];
function peaLeaf(ctx, x, y, ang, L, { seed = 1, stem = 11, open = [0.95, 0.95], size = [1, 1], curl = 1, tend = 1, pole = null } = {}) {
  const at = (r, t = 0) => [x + Math.cos(ang) * r - Math.sin(ang) * t, y + Math.sin(ang) * r + Math.cos(ang) * t];
  const fork = at(stem);
  // まきひげ: じくの つづきが 3本に わかれて まく（ほそい みどりの つる）
  const T = L * 1.2 * tend;
  const m = at(stem + T * 0.42, curl * 1.2);
  const wind = (p0, a0, len, sg, turns) => {
    const pts = [p0];
    let [px, py] = p0, a = a0;
    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      const st = (len / 22) * (1.5 - t * 1.05);
      a += sg * (0.04 + turns * t * 0.062);
      px += Math.cos(a) * st; py += Math.sin(a) * st;
      pts.push([px, py]);
    }
    return pts;
  };
  const thin = (pts, w0, w1) => { const S = resample(pts, 26); for (const [c, k, d] of [['#4d7a3a', 1.5, 0], ['#9cc470', 0.8, -0.12]]) for (let i = 0; i < 25; i += 5) stroke(ctx, S.slice(i, i + 6).map(([a, b]) => [a + d, b + d]), c, (w0 + ((w1 - w0) * i) / 25) * k); };
  thin(wind(m, ang - curl * 0.55, T * 0.86, -curl, 7.6), 0.62, 0.36);
  thin(wind(m, ang + curl * 0.62, T * 0.74, curl, 8.6), 0.6, 0.34);
  if (pole) {
    // pole(y) = ささえの ぼうの x。まんなかの つるは ぼうに ぐるぐる まきつく（ぼうの うしろに なる ところは 描かない）
    const [y0, y1] = [fork[1] - T * 0.3, fork[1] - T * 1.7], runs = [[fork, [(fork[0] + pole(y0)) / 2 - 1.4, fork[1] - T * 0.16]]];
    for (let i = 0; i <= 70; i++) {
      const f = -PI * 0.5 + (i / 70) * TAU * 3.5, yy = y0 + ((y1 - y0) * i) / 70 - 0.7 * Math.sin(f), front = Math.cos(f) > -0.12;
      if (front) runs[runs.length - 1].push([pole(yy) + 1.75 * Math.sin(f), yy]);
      else if (runs[runs.length - 1].length) runs.push([]);
    }
    const arcs = runs.filter((r) => r.length > 1);
    for (const [c, w] of [['#4d7a3a', 1.25], ['#9cc470', 0.7]]) lines(ctx, arcs, c, w);
  } else thin([fork, at(stem + T * 0.2, curl * 0.8), ...wind(m, ang + curl * 0.05, T * 1.02, curl, 6.6)], 0.84, 0.36);
  // え（うすい ひれが ある）
  stalk(ctx, [[x, y], at(stem * 0.5, 0.4), fork], [2.4, 2, 1.7], ['#b4d490', '#6c9c56'], '#3f6a36', 0.35, 12);
  // 小さい は 2まい（むかいあう）
  for (const sg of [-1, 1]) {
    const i = sg < 0 ? 0 : 1;
    const a = ang + sg * open[i];
    const l = L * size[i];
    const p = (r, t) => [fork[0] + Math.cos(a) * r - Math.sin(a) * t * sg, fork[1] + Math.sin(a) * r + Math.cos(a) * t * sg];
    blade(ctx, [fork, p(l * 0.35, 0.8), p(l * 0.72, 0.2), p(l, -2.2)], l * 0.52, { tone: PEA_LEAF[(seed + i) % 3], dark: '20,56,30', edge: '#33603a', vein: 'rgba(214,234,188,0.62)', puff: 'rgba(240,250,222,0.05)', soft: true, veins: 5, veinW: 0.24, ang: 1.5, pos: 0.44, fat: 0.62, slim: 0.72, midW: 0.85, wave: 0.02, neck: 0.5, lite: 8, up: sg < 0 ? 1 : 0.86, down: sg < 0 ? 0.86 : 1, seed: seed * 5 + i });
  }
}

// たくよう: えの つけねで くきを はさむ 小さな とがった は（上と 下に のびる）。くきとの つなぎめを かくす
function peaStipule(ctx, x, y, sg, k = 1) {
  shape(ctx, [[x - sg * 1.2, y + 0.4], [x + sg * 1.5, y - 2.6 * k], [x + sg * 3.4 * k, y - 7 * k, 1], [x + sg * 3.3 * k, y - 1.4], [x + sg * 2 * k, y + 1.2], [x + sg * 1.7 * k, y + 4.4 * k, 1], [x - sg * 0.6, y + 2.4]], sg < 0 ? '#a6cd82' : '#86b466', '#3f6a36', 0.32);
}

const PEA_STEM = [[-6, 73], [-8, 54], [-6, 40], [0, 26], [5, 13], [4, 4], [1.5, -3], [0, -8]];
const sweetPea = {
  group: 'gardenLegume',
  level: 2,
  similar: ['vetch', 'wisteria'],
  box: [-77, -72, 77, 71],
  draw(ctx) {
    soilShadow(ctx, -26, 26, 67, 2.4);
    ground(ctx, sweetPea.box, 67, () => {
    // ささえの ぼう（ほそい たけ）
    stalk(ctx, [[6, 72], [2, 10], [-1, -64]], [2.5, 2.3, 2.1], ['#dcc496', '#a88a58'], '#7c6238', 0.35, 20);
    // 花の くきは はの つけね（えの すぐ 上）から 出る。はじめは くきに そわせて 中へ かくし、なめらかに わかれさせる
    const pedL = [[-7.2, 53], [-9.4, 44], [-17, 31], [-31, 9], [-40, -14], [-46, -40]];
    const pedR = [[4.4, 16], [6.6, 9.5], [16, 1.5], [30, -11], [40, -28], [46, -50]];
    const [cL, cR] = [pedL, pedR].map((p) => resample(p, 41));
    const front = [
      { x: -22.5, y: -29, s: 17, o: { yaw: 0.42, pitch: 0.1, roll: 0.16, seed: 8 }, from: cL[31] },
      { x: -54, y: -51, s: 20, o: { yaw: -0.12, pitch: 0.12, roll: -0.08, seed: 5 }, from: cL[40] },
      { x: 23.5, y: -38, s: 16.5, o: { yaw: -0.4, pitch: 0.1, roll: -0.16, seed: 21 }, from: cR[31] },
      { x: 55, y: -57, s: 19, o: { yaw: 0.16, pitch: 0.16, roll: 0.08, seed: 17 }, from: cR[40] },
    ];
    for (const b of front) peaPedicel(ctx, b.x, b.y, b.from);
    peaSide(ctx, -59, -8, 19, -1, cL[26], { seed: 3, tip: 0.12 });
    peaSide(ctx, 60, -18, 18.5, 1, cR[25], { seed: 12, tip: -0.02, open: -0.1 });
    for (const p of [pedL, pedR]) stalk(ctx, p, [1.4, 2.4, 2.6, 2.4, 2.1, 1.6], ['#a8ca82', '#64924c'], '#3f6a36', 0.4, 34);
    // は（つけねは くきの うしろ）
    peaLeaf(ctx, -7, 50, -2.98, 27, { seed: 1, curl: 1, stem: 15, open: [0.9, 0.86] });
    peaLeaf(ctx, -4, 41, 0.14, 26, { seed: 2, curl: -1, stem: 26, open: [0.86, 0.8] });
    peaLeaf(ctx, 5.4, 11, -0.07, 22, { seed: 3, curl: 1, stem: 21, open: [0.8, 0.92] });
    // くき: 両がわに うすい ひれが ある。先へ なめらかに ほそく なる
    const S = stalk(ctx, PEA_STEM, [3.9, 3.7, 3.5, 3.2, 2.8, 2.3, 1.8, 1.4], '#b6d694', '#4c7a40', 0.4, 44);
    stalk(ctx, S.c, [1.8, 1.75, 1.65, 1.5, 1.3, 1.1, 0.9, 0.8], ['#8cb868', '#5a8a48'], 'rgba(63,106,54,0.55)', 0.25, 44);
    for (const [x, y, sg, k] of [[-8, 50, -1, 1], [-5.4, 41, 1, 0.95], [5.2, 11, 1, 0.8]]) peaStipule(ctx, x + sg * 0.5, y, sg, k * 0.85);
    peaLeaf(ctx, 0, -7.4, -1.6, 13.5, { seed: 4, curl: 1, stem: 5, tend: 1, open: [1.05, 1.1], pole: (yy) => -1 + (yy + 64) * 0.0406 });
    for (const b of front) peaBloom(ctx, b.x, b.y, b.s, b.o);
    });
  },
};

// ---------- ネモフィラ ----------
// ひくく まるい かぶ。花は あさい おわんで、はばの ひろい 花びら 5まい。まんなかの 白い ところは 花の はばの 4わり。
// オオイヌノフグリ（ほそい えの さきの 4まいの 花びらと こい すじ）と まちがえない ように、花を 大きく かさねて かたまりに し、すじは 描かない。
const NEMO = [[255, 255, 255], [255, 255, 255], [255, 255, 255], [255, 255, 255], [252, 254, 255], [206, 230, 253], [158, 206, 248], [144, 198, 247], [134, 191, 245], [128, 186, 242], [120, 180, 239]];
function nemoBloom(ctx, x, y, R, { axis, rot = 0, seed = 1, cup = 0.4 } = {}) {
  const q = seeded(seed * 733 + 5);
  const F = flowerFrame(x, y, axis);
  const list = [];
  for (let i = 0; i < 5; i++) {
    const phi = rot + (i / 5) * TAU + (q() - 0.5) * 0.07;
    list.push({ phi, k: 0.95 + q() * 0.1, half: 0.67 + q() * 0.05, a: q() * TAU, b: q() * TAU, lift: (q() - 0.5) * 0.1, z: F(1, 0, phi)[2] });
  }
  list.sort((p, r) => p.z - r.z);
  for (const o of list) {
    const f = (u, v) => {
      const w = Math.sin(v * 4.2 + o.a) * 0.6 + 0.4 * Math.sin(v * 9 + o.b);
      const r = R * o.k * u * (1 - 0.3 * Math.abs(v) ** 3.4 + 0.02 * w);
      // ふちは すこし そとへ たおれ、花びら 1まいの 中も あさく くぼむ
      const h = R * ((cup + o.lift) * Math.sin(u * 1.75) + 0.07 * v * v * u - 0.02 * w * u ** 4);
      return F(Math.cos(v * o.half) * r, h, o.phi, Math.sin(v * o.half) * r);
    };
    sheet(ctx, f, {
      // 小さい 花は くぎりを へらす（はやい）
      ...(R > 18 ? { nu: 6, nv: 8, us: [0, 0.24, 0.41, 0.5, 0.62, 0.82, 1] } : { nu: 5, nv: 5, us: [0, 0.38, 0.49, 0.62, 0.82, 1] }), every: 1, edge: 'rgba(72,122,190,0.9)', edgeW: 0.3, // 白から 水いろへ かわる ところ（0.41〜0.62）を こまかく
      tone: (u, v, k) => {
        const c = ramp(NEMO, u + 0.02 * Math.sin(v * 7 + o.b));
        const t = clamp((u - 0.38) * 3); // 白い ところは かげを うすく して、はっきり 白く 見せる
        const m = 0.96 - 0.13 * t + (0.07 + 0.17 * t) * clamp(0.1 + k);
        const side = 1 - 0.1 * v ** 6 * u;
        return [c[0] * m * side * (0.96 + 0.04 * k), c[1] * m * side, c[2] * (0.35 + 0.65 * m)];
      },
      veins: (R > 17 ? [-0.5, -0.17, 0.17, 0.5] : []).map((v) => [[0.5, v * 0.92], [0.68, v], [0.88, v * 1.15]]), vein: 'rgba(70,120,196,0.2)', veinW: 0.2,
    });
  }
  // まんなか: あさい くぼみの かげ、5本の おしべ（先は こい むらさき）、めしべ
  const [mx, my] = F(0, R * 0.03, 0);
  const pit = Array.from({ length: 16 }, (_, i) => F(R * 0.17, R * 0.07, (i / 16) * TAU));
  shape(ctx, pit, rgrad(ctx, mx, my, R * 0.2, ['rgba(132,160,120,0.42)', 'rgba(150,175,180,0.12)', 'rgba(150,175,180,0)']));
  const st = Array.from({ length: 5 }, (_, i) => { const a = rot + ((i + 0.5) / 5) * TAU + (q() - 0.5) * 0.2, d = R * (0.19 + q() * 0.07); return [F(R * 0.03, R * 0.05, a), F(d * 0.6, R * 0.2, a), F(d, R * 0.27, a)]; });
  lines(ctx, st, 'rgba(104,116,158,0.85)', 0.78, true);
  lines(ctx, st, '#f4f3fb', 0.42, true);
  // やくは 小さく、いとの さきに よこむきに つく。大きな 黒い つぶが ばらばらに あると、たねや 虫が のって いる ように 見えた
  for (const l of st) {
    const [a, b] = l[2], ang = Math.atan2(b - l[1][1], a - l[1][0]) + PI / 2 + (q() - 0.5) * 0.9;
    const k = (R / 19) * (0.88 + q() * 0.24);
    shape(ctx, place([[-1.05, 0.1], [-0.5, -0.5], [0.5, -0.5], [1.05, 0.1], [0, 0.42]], a, b, ang, k), '#5f4270', '#38234a', 0.18);
    lines(ctx, [place([[-0.6, -0.12], [0.6, -0.12]], a, b, ang, k)], 'rgba(206,182,216,0.8)', 0.22, true);
  }
  lines(ctx, [[F(0, R * 0.05, 0), F(R * 0.03, R * 0.33, 1)]], '#e8f0dc', 0.7);
}

// とりの はねの ように ふかく きれこんだ は。pairs = 左右の 小さな さきの 数。先は まるい
const NEMO_LEAF = [['#a6cf74', '#79b052', '#548c40'], ['#92c266', '#68a049', '#467c39'], ['#6f9f50', '#4e833e', '#376630']];
function nemoLeaf(ctx, spine, w, { pairs = 4, tone = 0, seed = 1 } = {}) {
  const q = seeded(seed * 577 + 3);
  const B = band(spine, () => 1, 26);
  const len = Math.hypot(B.c[26][0] - B.c[0][0], B.c[26][1] - B.c[0][1]);
  const ribs = [];
  const side = (sg) => {
    const pts = [B.at(0.02, sg * w * 0.045), B.at(0.2, sg * w * 0.05)];
    const step = 0.6 / pairs;
    for (let i = 0; i < pairs; i++) {
      const t = 0.24 + i * step + (q() - 0.5) * 0.02 + (sg > 0 ? 0.012 : 0);
      const h = (w / 2) * (0.72 + 0.4 * Math.sin(((i + 0.8) / pairs) * 2.3)) * (0.86 + q() * 0.26);
      const lean = (h * 0.55) / len; // さきは すこし 前へ かたむく
      const g = step * 0.36;
      pts.push([...B.at(t, sg * w * 0.07), 1], B.at(t + lean * 0.5, sg * h * 0.55), B.at(t + lean * 0.9 + g * 0.1, sg * h * 0.93), B.at(t + lean + g, sg * h), B.at(t + lean + g * 1.75, sg * h * 0.82), B.at(t + lean * 0.5 + g * 2, sg * h * 0.42), [...B.at(t + g * 2.3, sg * w * 0.08), 1]);
      ribs.push([B.at(t + g * 0.3, 0), B.at(t + lean * 0.5 + g, sg * h * 0.45), B.at(t + lean + g, sg * h * 0.86)]);
    }
    return pts;
  };
  const e = w * 0.17;
  const out = [...side(-1), B.at(0.9, -e), B.at(0.97, -e * 0.7), B.at(1, 0), B.at(0.97, e * 0.7), B.at(0.9, e), ...side(1).reverse()];
  const [a, b] = [B.at(0.5, -w * 0.4), B.at(0.5, w * 0.4)];
  const lit = a[0] * 0.5 + a[1] <= b[0] * 0.5 + b[1];
  const [p0, p1] = lit ? [a, b] : [b, a];
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], NEMO_LEAF[tone]), ['#4c7a38', '#3e6c32', '#2c5428'][tone], 0.34);
  lines(ctx, ribs, ['rgba(226,242,190,0.5)', 'rgba(226,242,190,0.5)', 'rgba(206,230,168,0.34)'][tone], 0.3, true);
  if (tone === 2) {
    // おくの はも、光の あたる ふちだけ あかるく。ふちの 線を その場所の 内がわ（はの 中）へ ずらす。ぜんぶ 同じ むきへ ずらすと、右下を むいた ふちで はの 外へ 出て、印刷の ずれに 見えた
    const n = out.length, area = out.reduce((m, [x, y], i) => { const b = out[(i + 1) % n]; return m + x * b[1] - b[0] * y; }, 0);
    const k = area > 0 ? 0.62 : -0.62, runs = [[]];
    for (let i = 0; i < n; i++) {
      const [a, b] = [out[(i - 1 + n) % n], out[(i + 1) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / l) * k, ny = ((b[0] - a[0]) / l) * k; // 内がわの むき
      if (!out[i][2] && nx * 0.5 + ny * 0.86 > 0.1) runs[runs.length - 1].push([out[i][0] + nx, out[i][1] + ny]);
      else if (runs[runs.length - 1].length) runs.push([]);
    }
    curves(ctx, runs.filter((l) => l.length > 1), 'rgba(176,212,130,0.44)', 0.5);
  }
  lines(ctx, [Array.from({ length: 14 }, (_, i) => B.at(0.02 + (i / 13) * 0.94, 0))], 'rgba(232,244,204,0.75)', 0.55, true);
}

// つぼみ: けの ある みどりの がくに つつまれ、先に 水いろが のぞく
function nemoBud(ctx, x, y, ang, k = 1) {
  const P = (pts) => place(pts, x, y, ang, k);
  shape(ctx, P([[2, -2.2], [6, -2.6], [9.5, 0, 1], [6, 2.6], [2, 2.2]]), '#9ccbf4', '#5a92c8', 0.3);
  shape(ctx, P([[0, -1.4], [3, -3.2], [7.4, -2.5, 1], [5, -0.9], [8.2, 0.3, 1], [4.8, 1.2], [7, 2.8, 1], [3, 3.1], [0, 1.4]]), '#8dbb62', '#47743a', 0.32);
}

const nemophila = {
  group: 'borage',
  level: 2,
  similar: ['speedwell', 'morningGlory', 'pansy'],
  box: [-77, -51, 77, 51],
  draw(ctx) {
    soilShadow(ctx, -56, 56, 45, 3);
    const stem = (p, w = 1.7) => stalk(ctx, p, [w * 1.15, w, w * 0.9], ['#b8d694', '#7ba85c'], '#4d7a3c', 0.32, 18);
    // かぶの ねもと（0, 40）から 外がわへ ひろがる は。奥の は（くらい）→ 花の くき → 手前の は
    const back = [[-58, -4, 17], [-40, -22, 16], [-20, -31, 16], [20, -31, 16], [42, -20, 16], [60, -6, 17], [-7, -17, 18]];
    back.forEach(([ex, ey, w], i) => nemoLeaf(ctx, [[ex * 0.1, 30], [ex * 0.5, ey * 0.5 + 9], [ex, ey]], w, { pairs: i > 5 ? 3 : 4, tone: 2, seed: 10 + i }));
    // 花は はより すこし 上に、たくさん（大きな 花が すこしだけだと、花たばや べつの 青い 花に 見えた）。まんなかの 2つだけ 正面を むく
    const B = [
      { x: -47, y: -22, R: 16.5, o: { axis: [-0.42, -0.45, 0.8], rot: 0.3, seed: 2 } },
      { x: -16, y: -34, R: 15.5, o: { axis: [-0.12, -0.62, 0.77], rot: 0.9, seed: 3 } },
      { x: 17, y: -33, R: 15, o: { axis: [0.2, -0.68, 0.72], rot: 0.5, seed: 12 } },
      { x: 46, y: -21, R: 16.5, o: { axis: [0.42, -0.5, 0.78], rot: 0.1, seed: 4 } },
      { x: -61, y: 11, R: 15, o: { axis: [-0.68, -0.05, 0.74], rot: 0.6, seed: 5 } },
      { x: 62, y: 10, R: 15, o: { axis: [0.7, -0.12, 0.72], rot: 1.1, seed: 6 } },
      { x: 1, y: 29, R: 14.5, o: { axis: [0.1, 0.42, 0.9], rot: 0.45, seed: 7 } },
      { x: -23, y: 3, R: 18.8, o: { axis: [-0.08, -0.1, 1], rot: -PI / 2, seed: 8 } },
      { x: 23, y: 4, R: 18.2, o: { axis: [0.1, -0.04, 1], rot: -PI / 2 + 0.36, seed: 9 } },
    ];
    for (const b of B) stem([[b.x * 0.2, 32], [b.x * 0.75, b.y * 0.6 + 12], [b.x - b.o.axis[0] * 3, b.y + 2]]);
    stem([[24, 28], [58, 2], [67, -21]], 1.3);
    nemoBud(ctx, 66.6, -20, -1.2, 0.95);
    stem([[-26, 26], [-60, -4], [-69, -14]], 1.3);
    nemoBud(ctx, -68, -13, -2.25, 0.85);
    const mid = [[-68, 34, 17], [-46, 44, 17], [-22, 46, 16], [26, 46, 16], [48, 43, 17], [70, 32, 17], [-42, 24, 18], [44, 26, 18]]; // 大きな 花 2つの あいだには はを 立てない（くしの ように 見えた）
    mid.forEach(([ex, ey, w], i) => nemoLeaf(ctx, [[ex * 0.16, 26], [ex * 0.55, ey * 0.55 + 9], [ex, ey]], w, { pairs: Math.abs(ex) < 30 ? 3 : 4, tone: i % 2, seed: 40 + i }));
    for (const b of B) nemoBloom(ctx, b.x, b.y, b.R, b.o);
  },
};

// ---------- ケイトウ ----------
// とさかは 1まいの ひろい おうぎ。下の ほうは なめらかな ビロードの 面で、うえの ふちだけが くねくねと おりたたまれる（ぜんぶに しわを かくと のうみそや サンゴに 見える）。
// ふちを 1まいずつの ひだ（花びらの 形）で ならべたら カーネーションや ラッパの 花に 見えた。ほんものの ふちは はしから はしまで つづいた 1本の あつい ふちが
// 手前と おくへ ヘアピンの ように おりかえした もの なので、その 1本の 線を 先に 作り、手前の おりかえしと おくの おりかえしに 分けて 描く。
const CREST = [[78, 0, 24], [128, 6, 36], [176, 14, 46], [212, 28, 58], [234, 56, 78], [246, 106, 114]];
const CREST_H = 51;
// おうぎの 面: v = よこ（-1〜1）、u = つけね → ふち（0〜1）。よこの はしは ラッパの ように そらせず、まっすぐ ひらいて 先で すこし たれる
function crestFan(x, y, foot) {
  return (v, u) => {
    const a = v * 0.42, b = v * 0.9 + 1e-6, len = CREST_H * (1 - 0.06 * v * v);
    return [x + foot * v * (1 + 0.25 * u) + (len * (Math.cos(a) - Math.cos(a + b * u))) / b, y - (len * (Math.sin(a + b * u) - Math.sin(a))) / b];
  };
}
function crest(ctx, x, y, foot, seed) {
  const q = seeded(seed);
  const f = crestFan(x, y, foot);
  const run = (g, n) => Array.from({ length: n + 1 }, (_, i) => g(i / n));
  const red = (t, a = 1) => { const m = ramp(CREST, t); return `rgba(${byte(m[0])},${byte(m[1])},${byte(m[2])},${a})`; };
  // ---- くねくねの ふち ----
  // 1本の 線を ヘアピンの ように 上（おく）と 下（手前）へ おりかえし、ぎっしり つめる。みねは 細く あかるく、あいだの 谷へ なだらかに くらく なる
  // （同じ 太さの くだに かげの 線を つけると ソーセージに 見える。ふちどりを せず、太い くらい 線から 細い あかるい 線へ かさねて ビロードの みねに する）
  const line = [];
  const n = 27; // きすう: はじめも おわりも 手前への おりかえしで、右の はしだけ こぶに ならない
  const wid = Array.from({ length: n }, (_, i) => (0.7 + q() * 0.6) * [0.45, 0.62, 0.85][Math.min(2, i, n - 1 - i)] * (Math.min(i, n - 1 - i) > 2 ? 1.18 : 1));
  const all = wid.reduce((p, c) => p + c, 0);
  const apex = []; // 手前へ おりかえした ところ（下の 面へ つづく みねを 描く）
  let v0 = -1.0;
  for (let i = 0; i < n; i++) {
    const dv = (wid[i] / all) * 2, sg = i % 2 ? 1 : -1;
    const d = (sg > 0 ? 8.6 : 7.6) * (0.68 + q() * 0.44) * (1 - 0.6 * Math.abs(v0 + dv / 2) ** 4); // りょうはしは だんだん 小さく して、おうぎの ふちへ しまう
    const [lean, p, h] = [(q() - 0.5) * 0.9, q() * TAU, 0.08 + q() * 0.16];
    for (let j = 0; j < 12; j++) {
      const t = j / 12, S = Math.sin(t * PI), g = S ** 0.75;
      line.push([v0 + dv * t - Math.sin(2 * t * PI) * dv * 0.24 + lean * dv * g * S, sg * d * (g + h * S * Math.sin(3 * t * PI + p))]);
    }
    if (sg < 0) apex.push([v0 + dv * 0.5, dv * 0.5, d]);
    v0 += dv;
  }
  const P = line.map(([v, h], i) => {
    const a = f(Math.max(-1.02, Math.min(1.02, v)), 1), b = f(v, 0.97), l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const w = 0.42 * Math.sin(i * 1.9) + 0.34 * Math.sin(i * 2.9 + 2); // こまかい ちぢれ
    return [a[0] + ((a[0] - b[0]) / l) * h + w, a[1] + ((a[1] - b[1]) / l) * h + w * 0.6];
  });
  // りょうはしの おりかえしは 線も ほそく して、おうぎの ふちへ すっと 入れる
  const m = P.length;
  // 右の さいごの おりかえしは 下へ むけず、おうぎの よこの ふちに そって 細く きえさせる（下へ むけると 小さな 玉が ぶらさがって 見えた）
  for (let i = 1; i <= 12; i++) {
    const s = i / 12, e = f(0.965 + 0.03 * s, 0.965 - 0.2 * s), g = Math.min(1, s * 2.2), p = P[m - 13];
    P[m - 13 + i] = [p[0] + (e[0] - p[0]) * g, p[1] + (e[1] - p[1]) * g];
  }
  const parts = [[0.55, [0, 13]], [0.78, [12, 25], [m - 25, m - 12]], [1, [24, m - 24]], ...Array.from({ length: 12 }, (_, i) => [0.74 - i * 0.06, [m - 13 + i, m - 11 + i]])].map(([k, ...at]) => [k, at.map(([a, b]) => P.slice(a, b))]);
  const ridge = (dx, dy, color, w) => { for (const [k, ls] of parts) lines(ctx, ls.map((l) => l.map(([a, b]) => [a + dx, b + dy])), color, w * k); };
  ridge(0, 0, '#7c0c26', 6.5); // ふちどりは 面より 先に ひく: 上がわだけに のこり、下がわは 面に かくれる（ぜんぶの まわりに 線が あると、面に のせた ソーセージに 見えた）
  // ---- なめらかな 面 ----
  const [xl, xr] = [x - 40, x + 40];
  const skin = (a) => lgrad(ctx, xl, y - 34, xr, y - 20, [0.6, 0.68, 0.58, 0.46, 0.3].map((k) => red(k, a)));
  const slice = (u0, u1) => [f(-1, u0), f(-1, u1), f(1, u1), f(1, u0)];
  for (let i = 0; i < 9; i++) polys(ctx, [slice(i * 0.018, (i + 1) * 0.018)], skin((i + 1) / 10)); // 下の はしは うすく して くきと つなぐ（わっかに 見せない）
  for (const [u0, w] of [[0.06, 0.35], [0.12, 0.6], [0.18, 0.9]]) curves(ctx, [-1, 1].map((v) => run((t) => f(v, u0 + (0.96 - u0) * t), 12)), '#7a1226', w); // ふちの 線は 下で ほそく して、くきの ふちへ つなぐ
  const flank = [...run((t) => f(-1, 0.16 + 0.8 * t), 12), ...run((t) => f(-1 + 2 * t, 0.96), 22), ...run((t) => f(1, 0.96 - 0.8 * t), 12)];
  for (const i of [0, flank.length - 1]) flank[i] = [...flank[i], 1]; // 下の かどを まるめない（外へ はみだして くきの よこに 色が つく）
  polys(ctx, [flank], skin(1));
  within(ctx, flank, () => {
    ctx.fillStyle = lgrad(ctx, 0, y - 6, 0, y - 30, ['rgba(236,140,146,0)', 'rgba(230,120,132,0.36)', 'rgba(220,90,106,0.18)', 'rgba(210,60,80,0)']);
    ctx.fillRect(x - 60, y - 60, 120, 64);
  });
  // ふちの おりかえしから 下へ きえる ゆるい くぼみ と ふくらみ（ながさも 間も ふぞろい。そろえると プリーツの スカートに 見える）
  const dip = (v, w, u0, color) => { const c = run((t) => 0.98 - (0.98 - u0) * t, 10); polys(ctx, [[...c.map((u, i) => f(v - w * (1 - i / 10) ** 1.3, u)), ...c.map((u, i) => f(v + w * (1 - i / 10) ** 1.3, u)).reverse()]], color); };
  for (const [v, u0] of [[-0.86, 0.6], [-0.55, 0.42], [-0.3, 0.56], [0.12, 0.38], [0.36, 0.55], [0.7, 0.46], [0.9, 0.62]]) for (const [w, a] of [[0.1, 0.06], [0.06, 0.07], [0.03, 0.07]]) dip(v, w, u0, `rgba(84,0,22,${a})`);
  for (const [v, u0] of [[-0.7, 0.45], [-0.12, 0.42], [0.52, 0.5]]) for (const [w, a] of [[0.11, 0.06], [0.05, 0.07]]) dip(v, w, u0, `rgba(255,124,120,${a})`);

  // 色は 左上が あかるく 右が くらい
  const tintA = (k, a) => lgrad(ctx, x - 50, y - 50, x + 50, y - 20, [k + 0.04, k + 0.07, k, k - 0.06, k - 0.14].map((t) => red(t, a)));
  const tint = (k) => lgrad(ctx, x - 50, y - 50, x + 50, y - 20, [k + 0.04, k + 0.07, k, k - 0.06, k - 0.14].map((t) => red(t)));
  within(ctx, flank, () => { for (const [dy, w] of [[1.6, 7], [3.2, 7.8]]) ridge(0.4, dy, 'rgba(84,0,22,0.13)', w); }); // 面へ おとす かげ（白い 地には 出さない）
  polys(ctx, [[...run((t) => f(-0.88 + 1.76 * t, 1.08), 24), ...run((t) => f(0.88 - 1.76 * t, 0.92), 24)]], red(0.02)); // 谷の いちばん おく
  for (const [w, k, o] of [[5.6, 0.17, 0], [4.7, 0.32, 0.08], [3.7, 0.44, 0.18], [2.6, 0.54, 0.31], [1.3, 0.64, 0.46]]) ridge(-o * 0.6, -o, tint(k), w);
  // 手前の おりかえしは 下の 面へ そのまま きえて いく（ひだが 面から つづいて はえて いる ように）
  for (const [a, b, c] of [[1.5, 0.55, 0.5], [0.85, 1, 0.52]]) {
    polys(ctx, apex.map(([v, h, d], i) => {
      const u0 = 0.97 - (d - 3.4) / CREST_H, u1 = 1 - (1 - (0.6 + 0.13 * Math.sin(i * 2.3))) * b - 0.12;
      const side = (sg) => run((t) => f(Math.max(-1, Math.min(1, v + sg * h * 0.62 * a * (1 - t) ** 0.8 * (t < 0.12 ? 0.3 + 5.8 * t : 1))), u0 + (u1 - u0) * t), 9);
      return [...side(-1), ...side(1).reverse()];
    }), tintA(0.6, c));
  }
  // みねを よこぎる こまかい ちぢれ（つるつるの くだに 見せない。ほんものの ふちは ちいさく きざまれた ビロード）
  const crimp = [[], []];
  for (let i = 14; i < m - 14; i++) {
    const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l;
    for (const sg of [-1, 1]) {
      const [x0, y0, r0, r1] = [a[0] - 0.2, a[1] - 0.3, 0.5 + q() * 0.7, 1.5 + q()];
      crimp[q() < 0.6 ? 0 : 1].push([[x0 + sg * nx * r0, y0 + sg * ny * r0], [x0 + sg * nx * r1, y0 + sg * ny * r1]]);
    }
  }
  lines(ctx, crimp[0], 'rgba(110,0,30,0.24)', 0.5, true);
  lines(ctx, crimp[1], 'rgba(255,130,124,0.2)', 0.42, true);
  // みねの けば
  const hair = [[], []];
  for (let i = 0; i < 150; i++) { const c = P[24 + Math.floor(q() * (m - 48))], a = q() * TAU, r = q() * 2.6, h = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; hair[i % 2].push([h, [h[0] + (q() - 0.5) * 0.5, h[1] + 0.5 + q() * 0.5]]); }
  lines(ctx, hair[0], 'rgba(255,160,150,0.4)', 0.26, true);
  lines(ctx, hair[1], 'rgba(96,0,24,0.4)', 0.26, true);
  return f;
}

function cockLeaf(ctx, x, y, ang, L, w, { bow = 0.1, seed = 1, far = 0, up = 1, down = 1 } = {}) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const p = (r, t) => [x + c * r - s * t, y + s * r + c * t];
  return blade(ctx, [[x, y], p(L * 0.3, -bow * L * 0.7), p(L * 0.68, -bow * L * 0.75), p(L, bow * L * 0.5)], w, {
    tone: far ? ['#6f9c4c', '#4e7f3c', '#386430'] : [['#9cc866', '#6aa348', '#467e38'], ['#8fbe5e', '#5f9a44', '#3f7434']][seed % 2], dark: '24,50,18', edge: '#2f5a28',
    vein: 'rgba(206,92,92,0.62)', veins: 7, pos: 0.36, fat: 0.85, slim: 1.25, neck: 0.3, midW: 0.85, veinW: 0.26, up, down, seed, wave: 0.03,
  });
}

const cockscomb = {
  group: 'amaranth',
  level: 2,
  similar: ['carnation', 'salvia', 'broccoli'],
  box: [-58, -78, 58, 77],
  draw(ctx) {
    soilShadow(ctx, -26, 26, 73, 2.6);
    const X = (y) => 1.5 * Math.sin(y * 0.03); // くきの ゆるい まがり
    // おくの は
    cockLeaf(ctx, X(30), 36, -0.36, 49, 13, { seed: 5, far: 1, bow: 0.08 });
    cockLeaf(ctx, X(8), 22, -2.7, 46, 12, { seed: 6, far: 1, bow: -0.08 });
    // 手前の は（たがいちがい）と、とさかの すぐ 下の ちいさな は。つけねは くきの うしろに かくす
    cockLeaf(ctx, X(58), 58, -2.9, 53, 14, { seed: 1, bow: -0.12 });
    cockLeaf(ctx, X(47), 48, -0.16, 53, 14, { seed: 2, bow: 0.13, down: 0.8 });
    cockLeaf(ctx, X(32), 38, -2.62, 51, 13, { seed: 3, bow: -0.1, up: 0.82 });
    cockLeaf(ctx, X(18), 22, -0.56, 46, 12, { seed: 4, bow: 0.1 });
    cockLeaf(ctx, X(0) + 2, -2, -0.62, 28, 6.5, { seed: 8, bow: 0.1 });
    ground(ctx, cockscomb.box, 73, () => {
    // くき: ひらたくて、とさかへ むかって ひろがる。たての すじ
    const ys = [76, 50, 30, 12, 0, -10, -20];
    const S = stalk(ctx, ys.map((y) => [X(y), y]), [8, 8.4, 9.4, 11.6, 15, 20.5, 26], ['#b4cc7c', '#6c8e48'], '#4a5a2a', 0.45, 44);
    within(ctx, S.outline, () => {
      const at = (i, v) => [S.c[i][0] + ((S.up[i][0] - S.down[i][0]) / 2) * v, S.c[i][1]];
      const run = (v, k) => Array.from({ length: 15 }, (_, m) => at(m * 3, v + k * Math.sin(m * 0.9)));
      for (const [v, w, c] of [[-0.74, 1.3, 'rgba(186,60,70,0.55)'], [-0.36, 1, 'rgba(226,236,170,0.7)'], [-0.12, 1.5, 'rgba(180,54,66,0.6)'], [0.2, 1, 'rgba(214,228,156,0.6)'], [0.46, 1.6, 'rgba(160,44,60,0.6)'], [0.78, 1.5, 'rgba(120,34,48,0.5)']]) lines(ctx, [run(v, 0.03)], c, w);
      ctx.fillStyle = lgrad(ctx, 0, 12, 0, -14, ['rgba(196,36,60,0)', 'rgba(196,36,60,0.7)']);
      ctx.fillRect(-20, -22, 40, 34);
    });
    });
    // とさか
    const f = crest(ctx, X(-10), -6, 9.2, 58);
    // ビロードの こまかい たての けば
    const q = seeded(31);
    const nap = [[], []];
    for (let i = 0; i < 260; i++) { const v = -0.96 + q() * 1.92, u = 0.1 + q() * 0.66, a = f(v, u), b = f(v, u + 0.04 + q() * 0.04); nap[i % 2].push([[a[0], a[1]], [b[0], b[1]]]); }
    lines(ctx, nap[0], 'rgba(96,0,22,0.26)', 0.36, true);
    lines(ctx, nap[1], 'rgba(255,150,150,0.24)', 0.34, true);
    // 下の ほうの ちいさな 花（うすい ピンクの うろこの ような つぶ）
    const bits = [[], []];
    for (let r = 0; r < 6; r++) {
      const n = 9 + r * 2;
      for (let i = 0; i < n; i++) {
        const t = 0.04 + ((i + 0.5 + (q() - 0.5) * 0.7 + (r % 2) * 0.4) / (n + 0.4)) * 0.92;
        const [px, py] = f(t * 2 - 1, 0.05 + r * 0.055 + (q() - 0.5) * 0.06);
        const k = 0.7 + q() * 0.45, a = (t - 0.5) * 1.5 + (q() - 0.5) * 0.5;
        bits[(i + r) % 2].push(place([[0, 1.5], [-0.75, 0.2], [-0.2, -1.9], [0.5, -1.5], [0.75, 0.3]], px, py, a, k));
      }
    }
    polys(ctx, bits[0], '#ee8a94', 'rgba(130,16,40,0.6)', 0.22);
    polys(ctx, bits[1], '#d95f70', 'rgba(130,16,40,0.6)', 0.22);
  },
};

// ---------- ゴクラクチョウカ ----------
// 花の あたまは、くきの さきで よこへ おれまがった ながい つつみ（くちばしの よう）と、その うえに おうぎに たつ 花 2つ。
// 花 1つ ＝ オレンジの がく 3まい ＋ あおい や 1本。鳥の 目や はねに 見える ものは 足さない。
const SEPAL = [['#ffc864', '#fb9a26', '#e06c10'], ['#ffd070', '#ffa630', '#ea7a14'], ['#f9b048', '#f0861c', '#cc5c0e']];

// がく 1まい: うすく 中おれの ある、さきの とがった ほそながい 面。a = まうえからの むき（右が ＋）
function strelSepal(ctx, x, y, a, L, w, { tone = 0, bow = 0.06, seed = 1, fold = 0.12 } = {}) {
  const P = (t, v) => { const h = -L * t, k = (bow * L) * Math.sin(t * PI) + v; return [x + Math.cos(a) * k - Math.sin(a) * h, y + Math.sin(a) * k + Math.cos(a) * h]; };
  const q = seeded(seed * 379 + 1);
  const prof = (t) => (w / 2) * (0.2 + 0.8 * Math.sin(Math.min(1, t / 0.5) * PI / 2) ** 1.3) * (t > 0.5 ? Math.cos(((t - 0.5) / 0.5) * PI / 2) ** 0.8 : 1);
  const [k1, k2] = [0.93 + q() * 0.14, 0.93 + q() * 0.14];
  const col = (sg, k, t0 = 0, t1 = 1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n; return P(t, sg * k * prof(t) * (sg < 0 ? k1 : k2)); });
  const mid = (t) => fold * w * Math.sin(t * PI);
  const crease = Array.from({ length: 13 }, (_, i) => P(i / 12, mid(i / 12)));
  const L0 = col(-1, 1).slice(0, -1), R0 = col(1, 1).slice(0, -1).reverse();
  const out = [...L0, [...P(1, 0), 1], ...R0];
  const [g0, g1] = [P(0.5, -w / 2), P(0.5, w / 2)];
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], SEPAL[tone]), '#a8480a', 0.45);
  // 中おれの むこうがわは くらい
  shape(ctx, [...crease, ...col(1, 0.97, 0, 0.98).reverse()], 'rgba(170,62,0,0.2)');
  const ln = [];
  for (const k of [-0.72, -0.44, -0.16, 0.42, 0.7]) ln.push(Array.from({ length: 11 }, (_, i) => { const t = 0.08 + (i / 10) * 0.82; return P(t, (k < 0 ? k * k1 : k * k2) * prof(t)); }));
  lines(ctx, ln, 'rgba(190,84,6,0.34)', 0.3, true);
  lines(ctx, [crease], 'rgba(150,58,0,0.6)', 0.4, true);
  // つけねの かげ
  const [b0, b1] = [P(0, 0), P(0.4, 0)];
  shape(ctx, out, lgrad(ctx, b0[0], b0[1], b1[0], b1[1], ['rgba(150,46,0,0.5)', 'rgba(150,46,0,0)']));
}

// あおい や: 2まいの 花びらが まんなかで あわさった もの。ほそい もとから、よこに やわらかい みみ（花びらの はば）が 出て、先は ほそく のびる。
// みみを するどい かえしに し、まっすぐな ふちと 白い つやの 線で かくと、花びらでは なく ダーツや 矢の 道具に 見えたので、まるみの ある みみ・ゆるい なみの ふち・中おれの めくれで 花びらに する
function strelArrow(ctx, x, y, a, L, w, k = 1) {
  const bend = (t) => 0.035 * L * Math.sin(t * PI) * (a > 0 ? 1 : -1); // ほんの すこし そる
  const P = (pts) => pts.map(([t, v, c]) => { const h = -L * t, m = v + bend(t); const o = [x + Math.cos(a) * m - Math.sin(a) * h, y + Math.sin(a) * m + Math.cos(a) * h]; if (c) o.push(c); return o; });
  const h = w / 2;
  // めしべの 先（ほそく、花びらの 先から すこしだけ のぞく。うす紫）
  polys(ctx, [P([[0.92, -0.9 * k], [1.02, -0.55 * k], [1.1, 0], [1.02, 0.55 * k], [0.92, 0.9 * k]])], '#cfcdea', '#7f86bc', 0.3 * k);
  const L0 = [[0, -1.5 * k], [0.24, -1.7 * k], [0.4, -2.1 * k], [0.405, -h * 0.56], [0.39, -h * 0.88], [0.44, -h * 1.02], [0.54, -h * 0.93], [0.63, -h * 0.76], [0.74, -h * 0.6], [0.86, -h * 0.34], [0.95, -h * 0.16]];
  const R0 = [[0.95, h * 0.18], [0.86, h * 0.4], [0.74, h * 0.56], [0.64, h * 0.8], [0.55, h * 0.9], [0.46, h * 0.98], [0.415, h * 0.82], [0.425, h * 0.5], [0.42, 2.1 * k], [0.24, 1.7 * k], [0, 1.5 * k]];
  const out = P([...L0, [1, 0, 1], ...R0]);
  const [g0, g1] = P([[0.6, -h], [0.6, h]]);
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['#5f88ee', '#4a74ea', '#2f55d2', '#2340b0']), '#182c80', 0.4 * k);
  // むこうの 花びら（中おれの かげ）と、つけねの むらさき
  shape(ctx, P([[0.03, 0.1], [0.4, 0.3 * k], [0.7, 0.5 * k], [1, 0, 1], ...R0.map(([t, v]) => [t, v * 0.95])]), 'rgba(20,28,120,0.26)');
  const [b0, b1] = P([[0, 0], [0.5, 0]]);
  shape(ctx, out, lgrad(ctx, b0[0], b0[1], b1[0], b1[1], ['rgba(70,40,140,0.4)', 'rgba(70,40,140,0)']));
  // 花びらの すじ（みみから 先へ ながれる）
  const vs = [];
  for (const sg of [-1, 1]) for (const v of [0.3, 0.55, 0.78]) vs.push(P([[0.44 + v * 0.02, sg * h * v], [0.56, sg * h * v * 0.86], [0.7, sg * h * v * 0.6], [0.84, sg * h * v * 0.32]]));
  curves(ctx, vs, 'rgba(18,34,120,0.3)', 0.32 * k);
  // あわせめ: 2まいが かさなる ところは 線では なく ほそい めくれ
  shape(ctx, P([[0.05, -0.5 * k], [0.4, -0.9 * k], [0.66, -1.3 * k], [0.97, -0.1 * k], [0.66, 0.35 * k], [0.4, 0.2 * k]]), 'rgba(150,176,250,0.55)');
  curves(ctx, [P([[0.04, 0.1], [0.4, 0.3 * k], [0.66, 0.45 * k], [0.98, 0]])], 'rgba(16,26,104,0.7)', 0.42 * k);
}

// くき ＋ つつみ: 1本の つづいた おびで 描く（おれまがりで つなぎめを 出さない）。spine = 下 → くちばしの 先、bend = おれまがりの いち（0〜1）
// よこの 切りくちごとに 色を きめて 細く 分けて ぬるので、くきの みどりから つつみの 色へ なめらかに かわる
const BEAK_STEM = [[88, 124, 76], [128, 164, 104], [150, 184, 122], [178, 204, 146], [160, 190, 128]]; // 右下 → 左上
const BEAK_BRACT = [[86, 118, 88], [128, 160, 120], [158, 178, 140], [184, 100, 112], [178, 44, 84]];
function strelBeak(ctx, { spine, wf, bend, dir }, k = 1, n = 60) {
  const B = band(spine, wf, n); // りんかくと 色の おびを おなじ くぎりに する（ちがうと、まがりの 外がわに うすい すきまが 出る）
  const rim = [B.side(-1), B.side(1)];
  curves(ctx, rim, '#43583a', 0.8 * k);
  polys(ctx, [B.out], '#98b67a'); // 下ぬり: かくっと おれる ところで 帯の あいだに 白い すきまを 出さない
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, t = (t0 + t1) / 2;
    const m = clamp((t - bend + 0.03) / 0.2);
    const mm = m * m * (3 - 2 * m);
    const flush = 0.3 * Math.exp(-(((t - bend - 0.13) / 0.1) ** 2)); // つけねの 赤み
    const over = Math.min(1, t1 + 0.006);
    const [a, b] = [B.at(t, -1), B.at(t, 1)];
    const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    // くきは 左（v = -1）が あかるく、つつみは 上（くちばしが 左なら v = 1、右なら v = -1）が 赤むらさき
    for (let j = 0; j < 5; j++) g.addColorStop([0, 0.26, 0.55, 0.78, 1][j], rgb(mix(mix(BEAK_STEM[4 - j], BEAK_BRACT[dir < 0 ? j : 4 - j], mm), [176, 60, 86], flush)));
    ctx.beginPath();
    [B.at(t0, -1), B.at(over, -1), B.at(over, 1), B.at(t0, 1)].forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  }
  curves(ctx, rim, '#43583a', 0.62 * k); // まがりの 外がわで 面と ふちの 線の あいだに のこる うすい すきまを とじる
  // すじは つつみの ながさの むき、つやは うすく
  const L = (v, f, t) => Array.from({ length: 22 }, (_, i) => B.at(f + ((t - f) * i) / 21, v * -dir));
  const e = bend;
  lines(ctx, [L(-0.72, e + 0.02, 0.97), L(-0.44, e, 0.96), L(-0.16, e - 0.02, 0.95), L(0.12, e, 0.93), L(-0.5, 0, e - 0.12), L(0.05, 0, e - 0.08), L(0.55, 0, e - 0.1)], 'rgba(62,88,58,0.26)', 0.32 * k, true);
  // つやは りょうはしが ほそく きえる 形（線で 引くと まるい はしが 見える）
  const sheen = (v, h, f, t) => { const p = (i, sg) => { const u = i / 16; return B.at(f + (t - f) * u, (v + sg * h * Math.sin(u * PI)) * -dir); }; return [...Array.from({ length: 17 }, (_, i) => p(i, 1)), ...Array.from({ length: 17 }, (_, i) => p(16 - i, -1))]; };
  polys(ctx, [sheen(-0.26, 0.13, e + 0.06, 0.93)], 'rgba(244,250,230,0.24)');
  polys(ctx, [sheen(0.62, 0.08, e + 0.06, 0.96)], 'rgba(255,190,200,0.3)');
  return B;
}

// 花の あたま ぜんぶ。(x, y) = おれまがりの ところ、k = 大きさ、foot = くきの 下の はし、dir = -1 で くちばしが 左
// つつみは くきから かくっと おれ、すこし 上を むく。なだらかに まげて 先を 下げると、つるの くびと くちばしに 見えた
// 花は つつみの 上の ふちの われめから 出る。おれまがりの 角から 出すと、角に はりつけた ように 見えるので、つけねは 角より 先に おき、ふちの 下へ かくす
const STREL_FAN = [
  // [むき, 長さ, はば, 色, そり]・bx = つけねの x: うしろの 花 → まえの 花
  { bx: -5, sep: [[0.63, 60, 14, 2, 0.07], [0.4, 70, 14.5, 0, 0.05], [0.13, 73, 14, 1, -0.03]], arrow: [-0.12, 58, 13] },
  { bx: -19.5, sep: [[-0.3, 65, 13.5, 2, 0.04], [-0.95, 55, 13, 0, -0.07], [-0.6, 69, 14.5, 1, 0.05]], arrow: [-1.17, 56, 13.5] },
];
// 2まいめの 絵の ほかの 2本: 3本とも 同じ 形だと はんこに 見えるので、さきはじめ（花 1つ）と、花の ひらきかたの ちがう ものを まぜる
const STREL_YOUNG = [{ bx: -9, sep: [[0.36, 57, 14, 2, 0.06], [-0.42, 55, 13.5, 0, -0.05], [-0.02, 68, 14.5, 1, 0.03]], arrow: [-0.86, 56, 13.5] }];
const STREL_WIDE = [
  { bx: -4, sep: [[0.82, 54, 13, 1, 0.09], [0.5, 63, 14.5, 2, 0.04], [0.28, 74, 13.5, 0, -0.05]], arrow: [0.02, 61, 13] },
  { bx: -21, sep: [[-0.16, 71, 14, 0, 0.05], [-0.8, 60, 13.5, 2, -0.05], [-0.46, 62, 14, 1, 0.06]], arrow: [-1.05, 60, 13.5] },
];
function strelHead(ctx, x, y, k, foot, { dir = -1, lift = 0, tail = [], fan = STREL_FAN, lean = false } = {}) {
  const c = Math.cos(lift), s = Math.sin(lift);
  const M = ([a, b]) => [x + k * -dir * (a * c + b * s), y + k * (b * c - a * s)];
  for (const [i, o] of fan.entries()) {
    const [bx, by] = M([o.bx, -0.6]);
    const A = (a) => -dir * (a - lift);
    o.sep.forEach(([a, L, w, tone, bow], j) => strelSepal(ctx, bx, by, A(a), L * k, w * k, { tone, bow: -dir * bow, seed: i * 7 + j + 1, fold: -dir * 0.12 }));
    strelArrow(ctx, bx, by, A(o.arrow[0]), o.arrow[1] * k, o.arrow[2] * k, k);
  }
  // おれまがり J の 下は、くきの むきに まっすぐ つなぐ（ここで くねると とりの くびに 見える）
  const J = M([2.9, 9.4]), T = tail.length ? tail[tail.length - 1] : foot, jl = Math.hypot(T[0] - J[0], T[1] - J[1]);
  const below = (d) => [J[0] + ((T[0] - J[0]) * d * k) / jl, J[1] + ((T[1] - J[1]) * d * k) / jl];
  // lean = ななめに 立つ くき: くきの 線を そのまま のばして、つつみの 線と まじわる 角 C を まるめる（まっすぐ 立つ くきの 角を つかうと、下に ふしの ような こぶが 出た）
  const [E, E2] = [M([-7, 0.8]), M([-13, 0.4])];
  const [ux, uy, vx, vy] = [J[0] - T[0], J[1] - T[1], E2[0] - E[0], E2[1] - E[1]];
  const h = ((E[0] - J[0]) * vy - (E[1] - J[1]) * vx) / (ux * vy - uy * vx), C = [J[0] + ux * h, J[1] + uy * h];
  const turn = lean ? [...[0.25, 0.5, 0.75].map((t) => [0, 1].map((i) => J[i] * (1 - t) ** 2 + 2 * C[i] * t * (1 - t) + E[i] * t * t)), E] : [[2, 4.8], [-0.8, 2], [-5.6, 0.9]].map(M);
  const spine = [foot, ...tail, below(27), below(11), J, ...turn, ...[[-13, 0.4], [-34, -1], [-60, -3], [-91, -7]].map(M)];
  // 太さ: くきは おなじ 太さ、おれまがりから つつみへ ふくらみ、先は はりの ように
  const len = resample(spine, 121), [mx, my] = M([0.8, 3.2]);
  const far = len.map((p) => Math.hypot(p[0] - mx, p[1] - my));
  const bend = far.indexOf(Math.min(...far)) / 120;
  const wf = (t) => {
    if (t < bend) return k * (3.7 + 3 * clamp((t - bend * 0.62) / (bend * 0.38)) ** 1.6);
    const u = (t - bend) / (1 - bend);
    return k * (0.35 + 7.4 * (1 - u) ** 0.82 * (0.86 + 0.68 * u));
  };
  return { spine, wf, bend, dir };
}

// は: ながい えの さきの、かいの ような（ボートを こぐ 道具の）あつい は。まんなかの すじが 白っぽく ふとい。バナナの ように さけない
const STREL_LEAF = [['#a3c08e', '#6f9a72', '#4a7559'], ['#8fb082', '#618c68', '#406a52'], ['#7b9e74', '#53795c', '#375c48']];
function strelLeaf(ctx, pet, spine, w, { tone = 0, seed = 1, up = 1, down = 1, k = 1, pw = 4.6, foot = 1.1, fine = true, back = false } = {}) {
  stalk(ctx, [...pet, spine[0], spine[1]], [pw * foot, pw, pw * 0.8, pw * 0.45].map((v) => v * k), ['#a9c38c', '#5f8658'], '#35553c', 0.42 * k, 26);
  const B = blade(ctx, spine, w, { tone: back ? ['#c3d6ae', '#9dbb94', '#7a9c7c'] : STREL_LEAF[tone], dark: '16,44,34', edge: '#2c4d3a', edgeW: 0.45 * Math.max(0.6, k), vein: 'rgba(216,232,200,0.42)', veins: 1, skip: 9, pos: 0.46, fat: 0.56, slim: 0.6, midW: 0.4, wave: 0.02, up, down, seed, puff: 'rgba(236,246,226,0.09)', lite: 5 }); // ふちが ほぼ まっすぐ ならぶ ながまるの は（レンズの 形だと ふつうの 花の はに 見える）
  // よこの 脈は こまかく、まっすぐ、たくさん（バナナと おなじ なかまの しるし）
  const vs = [], n = fine ? 26 : 12;
  for (let i = 1; i < n; i++) for (const sg of [-1, 1]) { const t = 0.03 + (i / n) * 0.9; vs.push([B.at(t, 0), B.at(t + 0.025, sg * 0.45), B.at(Math.min(0.985, t + 0.06), sg * 0.95)]); }
  curves(ctx, vs, 'rgba(24,62,44,0.24)', 0.34 * k);
  curves(ctx, vs.filter((_, i) => i % 6 < 2).map((l) => l.map(([x, y]) => [x - 0.3 * k, y - 0.4 * k])), 'rgba(232,244,220,0.3)', 0.5 * k);
  // まんなかの 白っぽい すじ（つけねで ふとく、先で 細い）。えとは 色を 分け、つけねで とかす
  const rib = (h0, dx, dy) => { const S = [], T = []; const side = band(spine, () => 1, 24); for (let i = 0; i <= 16; i++) { const t = 0.02 + (i / 16) * 0.95, h = h0 * (1 - t) ** 0.8 + 0.1; const p = side.at(t, h), r = side.at(t, -h); S.push([p[0] + dx, p[1] + dy]); T.push([r[0] + dx, r[1] + dy]); } return [...S, ...T.reverse()]; };
  const [a, b] = [B.at(0.02, 0), B.at(0.22, 0)];
  const R = Math.max(w * (back ? 0.062 : 0.05), 0.9 * k);
  shape(ctx, rib(R * 1.24, 0.35 * k, 0.55 * k), 'rgba(20,50,36,0.32)');
  shape(ctx, rib(R, 0, 0), lgrad(ctx, a[0], a[1], b[0], b[1], ['#9cb884', '#dfe6bc', '#f2f3d2']), 'rgba(110,136,92,0.7)', 0.2 * k);
  return B;
}

// くきを つつむ さや（つけねは くきを だき、先は とがって すこし はなれる）。とりの くびには ない、草の くきの しるし
function strelSheath(ctx, spine, w, k = 1) {
  const B = band(spine, (t) => w * (t < 0.55 ? 1 : Math.cos(((t - 0.55) / 0.45) * PI / 2) ** 0.75), 26);
  const [a, b] = [B.at(0.4, -1), B.at(0.4, 1)];
  shape(ctx, B.out, lgrad(ctx, a[0], a[1], b[0], b[1], ['#c3d2a0', '#94b27e', '#6d9168', '#55785a']), '#3f5a3e', 0.45 * k);
  curves(ctx, [-0.6, -0.25, 0.12, 0.5].map((v) => B.side(v, 0, 0.93, 12)), 'rgba(52,84,56,0.32)', 0.34 * k);
  polys(ctx, [B.strip(0.8, 0.98, 0.2, 0.97, 16)], 'rgba(158,72,84,0.35)'); // かさなった ふちは 赤茶いろ
}

const strelitzia = {
  group: 'birdOfParadise',
  level: 3,
  similar: ['bananaPlant', 'mothOrchid'],
  box: [-82, -77, 92, 82],
  draw(ctx) {
    ground(ctx, strelitzia.box, 81, () => {
    // は 3まい: くちばしより ながく、ずっと はばの ひろい 大きな は。えは 花の くきと べつべつに 下の はしまで のばす（くきから えだわかれした はに 見せない）
    strelLeaf(ctx, [[37, 85], [41, 74]], [[46, 60], [55, 33], [69, 3], [88, -42]], 41, { tone: 0, seed: 2, up: 0.84, down: 1 });
    strelLeaf(ctx, [[8, 85], [5, 78]], [[-3, 68], [-25, 49], [-50, 34], [-82, 25]], 44, { tone: 1, seed: 5, up: 1, down: 0.84 });
    strelLeaf(ctx, [[42.5, 85], [47, 81]], [[53, 77], [65, 67], [77, 60], [90, 56]], 20, { tone: 2, seed: 9, up: 1, down: 0.8, pw: 4 });
    const H = strelHead(ctx, 12, -1, 1, [21, 85], { tail: [[18.4, 54]], lift: -0.15 });
    strelBeak(ctx, H, 1, 90);
    strelSheath(ctx, [[21, 86], [19.8, 72], [18, 56], [12.6, 41]], 5.2);
    });
  },
};

// ---------- リンドウ ----------
// 花は うえを むいた ほそい つりがね（ながさは はばの 2ばい あまり）。くちは 5つに とがり、とがりの あいだに 小さな ひだの 先が ある。
// つつを ぐるりと 1しゅうの 面で 描くので、手前の かべの むこうに 花の 中が 見える。ひらたい 星には しない（キキョウと まちがえる）。
// 下の 3ぶんの1は うすい あおみどりに ぬける（1つ 1つの つつが かぞえられる ように）
const GENT_OUT = [[190, 208, 166], [186, 206, 182], [176, 194, 212], [142, 152, 222], [92, 90, 206], [72, 64, 188], [76, 68, 194], [96, 88, 212]];
const GENT_IN = [[92, 86, 168], [128, 124, 206], [168, 164, 232], [142, 136, 224]];
// shade = あかるさ（おくの 花は 小さく＝こい、手前は 大きく＝あかるい）、nv = 帯の かず（phase の くぎりが 5 × ひだの 数に あう こと。小さい 花は 30）
function gentBell(ctx, x, y, axis, L, { phase = 0, seed = 1, open = 1, spots = false, shade = 1, nv = 40 } = {}) {
  const q = seeded(seed * 463 + 9);
  const F = flowerFrame(x, y, axis, [0, 0, 1]);
  // 手前（z が いちばん 大きい）の むきを v = 0 に、つなぎめを うしろに
  let phi0 = 0, best = -Infinity;
  for (let i = 0; i < 72; i++) { const z = F(1, 0, (i / 72) * TAU)[2]; if (z > best) { best = z; phi0 = (i / 72) * TAU; } }
  const lobes = Array.from({ length: 5 }, () => [0.94 + q() * 0.14, (q() - 0.5) * 0.05]);
  // くちの 高さ: 大きな とがり（w = 0.5）と、あいだの ひだの 小さな とがり（w = 0）。phase は 1/8 きざみ（面の くぎりが とがりの 先に あう）
  const rim = (v) => {
    const s = ((v + 1) / 2) * 5 + phase + 5;
    const w = s - Math.floor(s), k = lobes[Math.floor(s + 1e-6) % 5];
    if (w < 0.125 || w > 0.875) return { len: 0.79 + 0.05 * (1 - Math.min(w, 1 - w) / 0.125), lobe: 0, out: 0 };
    const t = 1 - Math.abs(w - 0.5) / 0.375;
    return { len: 0.79 + 0.21 * k[0] * t ** 0.9, lobe: t, out: k[1] };
  };
  const rad = (h) => 0.045 + 0.13 * Math.sin(Math.min(1, h / 0.56) * PI * 0.5) ** 1.3 + open * 0.3 * Math.max(0, h - 0.72) ** 1.2;
  const f = (u, v) => {
    const m = rim(v);
    const h = u * m.len;
    // ひだの ところは すこし 内へ くぼむ（つつの たての みぞ）
    const dent = 1 - 0.07 * (1 - m.lobe) * clamp((h - 0.2) / 0.4);
    const bend = open * 0.035 * m.lobe * clamp((h - 0.82) / 0.18) ** 2;
    return F((rad(h) * dent + bend + m.out * clamp((h - 0.75) / 0.25)) * L, (h - bend * 0.5) * L, phi0 + v * PI);
  };
  const seg = Array.from({ length: 12 }, (_, i) => ((i / 2 - phase + 1) / 5) * 2 - 1).filter((v) => Math.abs(v) < 0.5);
  // 画面での 花の じく（ax, ay）と、よこ（nx, ny）
  const [o, e] = [f(0, 0), F(0, L, 0)];
  const al = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1;
  const [ax, ay] = [(e[0] - o[0]) / al, (e[1] - o[1]) / al], [nx, ny] = [-ay, ax];
  const across = (p) => (p[0] - o[0]) * nx + (p[1] - o[1]) * ny, along = (p) => (p[0] - o[0]) * ax + (p[1] - o[1]) * ay;
  // 先に つつの りんかくを ぬって おく（面の おびと ふちの 線の あいだに 白い すきまを 出さない）。
  // 面と 同じ 点の うち いちばん 外に 見える ものを つなぐ（べつの 点で 作ると りんかくが 2じゅうに 見える）
  const outer = (sg, u) => { let m = null; for (let j = 0; j <= nv; j++) { const p = f(u, -1 + (2 * j) / nv); if (!m || across(p) * sg > across(m) * sg) m = p; } return m; };
  const edges = [1, -1].map((sg) => Array.from({ length: 11 }, (_, i) => outer(sg, (i / 10) * 0.86)));
  const [w0, w1] = [f(0.1, 0), f(0.7, 0)];
  polys(ctx, [[...edges[0].slice(0, 9), ...edges[1].slice(0, 9).reverse()]], lgrad(ctx, w0[0], w0[1], w1[0], w1[1], ['#93a59c', '#7074b4', '#4440a0']));
  curves(ctx, edges, '#2e2878', 0.7);
  sheet(ctx, f, {
    nu: 6, nv, ease: 1.2, edge: '#2e2878', edgeW: 0.34,
    tone: (u, v, k, back) => {
      const m = rim(v);
      const h = u * m.len;
      const inside = !back;
      const c = inside ? ramp(GENT_IN, (h - 0.3) / 0.7) : ramp(GENT_OUT, h);
      const s = (inside ? 0.8 + 0.24 * clamp(k) : 0.56 + 0.66 * clamp(0.1 + k)) * shade; // 左の ふちは あかるく、右は くらく
      const groove = inside ? 1 : 1 - 0.13 * (1 - m.lobe) ** 2 * clamp(h * 2);
      return [c[0] * s * groove, c[1] * s * groove, c[2] * (0.24 + 0.76 * s) * groove];
    },
    // つつの たての すじ（とがりの まんなかと みぞ）
    veins: seg.map((v) => [[0.12, v], [0.5, v], [0.95, v]]), vein: 'rgba(38,30,120,0.55)', veinW: 0.34,
  });
  if (spots) {
    // 中の ちいさな 茶いろの てん。手前の ふちより 上に 見える むこうの かべだけ（花びらの 外がわに 出ると よごれに 見える）
    const lip = Array.from({ length: 41 }, (_, i) => f(1, -0.6 + i * 0.03)).map((p) => [across(p), along(p)]);
    const list = [];
    for (let i = 0; i < 70; i++) {
      const v = (q() < 0.5 ? -1 : 1) * (0.6 + q() * 0.4), p = f(0.66 + q() * 0.26, v), r = 0.22 + q() * 0.24;
      if (lip.every(([c, h]) => Math.abs(c - across(p)) > L * 0.03 || h < along(p) - 0.9)) list.push([p[0], p[1], r]);
    }
    dotsOf(ctx, list, 'rgba(96,66,92,0.7)');
  }
  return F;
}

// がく: みどりの 小さい カップと、ほそく とがる 5本（手前の 3本が 見える）
function gentCup(ctx, x, y, a, L, seed) {
  const q = seeded(seed * 91 + 2);
  const P = (pts) => place(pts, x, y, a, L);
  const j = () => (q() - 0.5) * 0.04;
  shape(ctx, P([[-0.03, -0.05], [0.08, -0.1], [0.15, -0.112], [0.33 + j(), -0.2 + j(), 1], [0.215, -0.085], [0.2, -0.06], [0.22, -0.035], [0.37 + j(), 0.008 + j(), 1], [0.22, 0.04], [0.2, 0.062], [0.215, 0.088], [0.32 + j(), 0.19 + j(), 1], [0.15, 0.112], [0.08, 0.1], [-0.03, 0.05]]),
    lgrad(ctx, ...P([[0.1, -0.12]])[0], ...P([[0.1, 0.12]])[0], ['#94c06a', '#5f944c', '#3f7040']), '#2c5230', 0.36);
  lines(ctx, [P([[0.03, -0.03], [0.16, -0.095], [0.27, -0.16]]), P([[0.02, 0.005], [0.31, 0.005]]), P([[0.03, 0.035], [0.16, 0.098], [0.27, 0.155]])], 'rgba(214,234,176,0.5)', 0.3, true);
}

// は: えが なく、くきを だく。先が ながく とがり、たての すじが 3本
const GENT_LEAF = [['#7fb061', '#4f8a4a', '#2f6439'], ['#72a45a', '#477f45', '#2b5b36'], ['#5f924f', '#3c703f', '#264f31']];
function gentLeaf(ctx, x, y, ang, L, w, { tone = 0, seed = 1, bow = 0.12, up = 1, down = 1 } = {}) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const p = (r, t) => [x + c * r - s * t, y + s * r + c * t];
  const B = blade(ctx, [[x, y], p(L * 0.3, -bow * L * 0.55), p(L * 0.68, -bow * L * 0.6), p(L, bow * L * 0.7)], w, { tone: GENT_LEAF[tone], dark: '12,40,24', edge: '#1f4528', vein: 'rgba(206,230,176,0.7)', veins: 1, skip: 9, pos: 0.32, fat: 0.62, slim: 1.2, midW: 0.8, wave: 0.02, up, down, seed, lite: 5 });
  const run = (v) => Array.from({ length: 12 }, (_, i) => { const t = 0.03 + (i / 11) * 0.88; return B.at(t, v * Math.sin(Math.min(1, t * 2.2) * PI / 2)); });
  lines(ctx, [run(-0.52), run(0.52)].map((l) => l.map(([a, b]) => [a + 0.3, b + 0.4])), 'rgba(12,40,24,0.35)', 0.6, true);
  lines(ctx, [run(-0.52), run(0.52)], 'rgba(206,230,176,0.62)', 0.42, true);
  return B;
}

const gentian = {
  group: 'gentianFamily',
  level: 3,
  similar: ['balloonFlower', 'morningGlory'],
  box: [-58, -78, 58, 77],
  draw(ctx) {
    soilShadow(ctx, -24, 24, 71, 2.5);
    const STEM = [[6, 76], [4, 52], [0, 26], [-2, 6], [-0.6, -11]];
    // つりがね 1つ: a = まうえからの むき、z = 手前へ かたむける ぐあい
    const bell = (x, y, a, L, z, o) => { gentBell(ctx, x, y, [Math.sin(a), -Math.cos(a), z], L, o); gentCup(ctx, x, y, a - PI / 2, L * (0.88 - z * 0.12), o.seed); };
    // くきの 先の 花 5つ: ほそい つつを 上へ むけて よせる（ふとくて 大きく ひらくと ホタルブクロや キキョウに 見えた）。
    // リンドウの 花には えが ほとんど ない。ながい えの 先に つけると かさの ほねに 見えたので、がくを いちばん 上の はの すぐ 中に あつめる。
    // むきと つけねの 高さを ずらし、つつは もとの ほうだけ となりと かさね、先の ほうに 白い V の すきまを のこす（かげだけに しても 花の 数が わかる）
    const TOP = [
      { x: -7.6, y: -27, a: -0.49, L: 50, z: -0.02, o: { phase: 0.5, seed: 11, open: 0.6, shade: 0.9, nv: 30 } },
      { x: 8.6, y: -26, a: 0.55, L: 46, z: 0.1, o: { phase: 1 / 3, seed: 17, open: 0.65, shade: 0.98, nv: 30 } },
      { x: 11, y: -17.5, a: 1.16, L: 43, z: 0.08, o: { phase: 1 / 3, seed: 14, open: 0.7, shade: 0.92, nv: 30 } },
      { x: -11, y: -18.5, a: -1.13, L: 45, z: 0.1, o: { phase: 0.5, seed: 13, open: 0.75, shade: 1.04, nv: 30 } },
      { x: 0.8, y: -20.5, a: 0.03, L: 49, z: 0.5, o: { phase: 0.5, seed: 15, spots: true, open: 1.05, shade: 1.12 } }, // まんなかは 手前へ かたむけ、5つの とがりと 中の てんを 見せる
    ];
    ground(ctx, gentian.box, 71, () => {
      // おくを むく は（1だん ごとに むきが 90ど かわるので、ほそく 見える 対が ある）
      gentLeaf(ctx, 3, 52, -2.4, 32, 10, { tone: 2, seed: 3, bow: -0.08, up: 0.6 });
      gentLeaf(ctx, 3, 52, -0.68, 30, 10, { tone: 2, seed: 4, bow: 0.1, down: 0.6 });
      gentLeaf(ctx, 5, 65, -2.86, 42, 13, { tone: 0, seed: 1, bow: -0.09 });
      gentLeaf(ctx, 4, 63, -0.34, 39, 12.5, { tone: 1, seed: 2, bow: 0.08 });
      gentLeaf(ctx, 1, 38, -3.0, 48, 13.5, { tone: 1, seed: 5, bow: -0.1 });
      gentLeaf(ctx, 1, 37, 0.06, 45, 13, { tone: 0, seed: 6, bow: 0.14 });
      gentLeaf(ctx, -2, 16, 3.12, 44, 12.5, { tone: 0, seed: 7, bow: -0.13 });
      gentLeaf(ctx, -2, 16, 0.0, 46, 13, { tone: 1, seed: 8, bow: 0.1 });
      // はの つけねの 花（はの うえに 立つ。つけねは くきの 中へ かくす）
      bell(-2, 13, -0.92, 35, 0.1, { phase: 0.5, seed: 6, open: 0.7, nv: 30 });
      bell(-1, 12, 0.98, 36, 0.12, { phase: 2 / 3, seed: 7, open: 0.8, nv: 30 });
      bell(1.2, 35, 0.8, 34, 0.14, { phase: 1 / 3, seed: 8, open: 0.6, nv: 30 });
      for (const b of TOP) stalk(ctx, [[-0.4, -12.5], [b.x * 0.4, b.y * 0.5 - 6.5], [b.x, b.y], [b.x + Math.sin(b.a) * 2, b.y - Math.cos(b.a) * 2]], [3.4, 3.2, 3, 3], ['#9ab870', '#5c8248'], '#33522c', 0.36, 12);
      stalk(ctx, STEM, [5, 4.7, 4.4, 4.1, 3.6], ['#a08a6a', '#6e4a48'], '#46302c', 0.42, 30);
      stalk(ctx, STEM.map(([a, b]) => [a - 0.9, b]), [1.2, 1.2, 1.1, 1, 0.8], 'rgba(196,204,140,0.55)', null, 0, 20);
      shape(ctx, [[-6, -17], [0, -23], [6.5, -17], [3, -11.5], [-3.5, -11.5]], '#4f7f42'); // がくと がくの あいだの おく（白い すきまを 出さない）
      for (const b of TOP) bell(b.x, b.y, b.a, b.L, b.z, b.o);
      // 花の すぐ 下の 小さな は 1くみ（花の えの わかれめを つつむ）
      gentLeaf(ctx, 0.2, -11.5, -2.98, 29, 9, { tone: 1, seed: 9, bow: -0.14 });
      gentLeaf(ctx, -1, -11.5, -0.18, 27, 9, { tone: 0, seed: 10, bow: 0.14 });
    });
  },
};

export const SPECIES = { sweetPea, nemophila, cockscomb, strelitzia, gentian };

export const MARK_POINTS = {
  sweetPea: [[-70, -46], [-29.5, 13], [41.5, -5], [-45, 36]],
  nemophila: [[-61, -23], [65, 10], [71, 33.5], [-73, 14]],
  cockscomb: [[-29.5, -28.5], [44, -49], [-9, -2], [54, 43.5]],
  strelitzia: [[27.4, -66], [-49.5, -31.5], [-71, -17.5], [84.5, -23]],
  gentian: [[-52, -28], [38, -57], [-31, 1], [45.5, 43]],
};

for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
// ゴクラクチョウカの かぶ ぜんたい: みきは なく、ながい えの はが じめんから じかに おうぎに 立つ（バナナは みきの 先に はが つく）。花の あたまは はと おなじ 高さ。
// tip = 先の まがり（＋ = 外へ たれる）、b = はの とちゅうの ふくらみ（まんなかの すじを ゆるく まげる）
function strelLeafFrom(ctx, x, a, S, L, w, o = {}) {
  const { bow = 0.12, tip = 0, b = 0 } = o;
  const dir = (r, k) => [x + Math.sin(a) * r + Math.cos(a) * k, 72 - Math.cos(a) * r + Math.sin(a) * k];
  const sg = Math.sign(a) || 1;
  const at = (r, k = 0) => dir(r, sg * (bow * S * (r / (S + L)) ** 2 * 1.4 + k));
  strelLeaf(ctx, [at(0), at(S * 0.35), at(S * 0.7)], [at(S), at(S + L * 0.33, b), at(S + L * 0.68, b * 0.8 + tip * 0.3), at(S + L * (1 - Math.abs(tip) * 0.006), tip)], w, { k: 0.6, pw: 4.6, foot: 2, fine: false, ...o });
}
strelitzia.alt = {
  box: [-90, -73, 93, 77],
  draw(ctx) {
    soilShadow(ctx, -34, 34, 73, 3);
    ground(ctx, strelitzia.alt.box, 73, () => {
      // おく → 手前。長さ・はば・むきを 1まいずつ かえる（同じ 形を まわして ならべると、いたを さした ように 見える）。
      // up・down の かたほうを せまく = 横を むいて おりたたまれた は、back = うらが 見える（うすい 色）、tip = 先が たれる
      const put = (list, n) => { for (const [x, a, S, L, w, o] of list) strelLeafFrom(ctx, x, a, S, L, w, { ...o, seed: Math.round(a * 100) + n }); };
      put([
        [0, 0.02, 44, 54, 23, { tone: 2, up: 0.8, down: 1, b: 1.5 }],
        [-2, -0.24, 42, 50, 23, { tone: 2, up: 1, down: 0.5, b: 2 }],
        [4, 0.27, 38, 48, 22, { back: true, up: 0.86, down: 1, b: -1.5 }],
        [-6, -0.8, 38, 56, 24, { tone: 1, up: 1, down: 0.8, b: 2, tip: 5 }],
        [8, 0.78, 40, 54, 24, { tone: 1, up: 0.42, down: 1, b: 2.5, tip: 2 }],
      ], 90);
      // 花は 3本: 高さと むきを かえ、くきは まっすぐ（2本を せなかあわせに すると、2わの つるに 見えた）
      const heads = [
        { x: -45, y: -17, k: 0.4, foot: [-5, 80], o: { dir: -1, lift: -0.1, tail: [[-21, 40]], fan: STREL_WIDE, lean: true } },
        { x: 50, y: -10, k: 0.38, foot: [7, 80], o: { dir: 1, lift: -0.2, tail: [[26, 42]], fan: STREL_YOUNG, lean: true } },
        { x: -4, y: -38, k: 0.44, foot: [0, 80], o: { dir: 1, lift: -0.12, tail: [[-3, 40], [-7, 0]] } },
      ];
      for (const h of heads) strelBeak(ctx, strelHead(ctx, h.x, h.y, h.k, h.foot, h.o), h.k * 1.1, 90);
      put([
        [-9, -1.13, 32, 52, 23, { tone: 0, up: 1, down: 0.78, b: 1.5, tip: 3 }],
        [10, 1.1, 34, 54, 24, { tone: 0, up: 0.82, down: 1, b: 3, tip: 11 }],
        [-3, -0.4, 22, 42, 20, { tone: 1, up: 1, down: 0.8, b: 1 }],
        [3, 0.17, 20, 43, 21, { tone: 0, up: 0.84, down: 1, b: 1 }],
      ], 190);
    });
  },
  marks: [[0, -11.5, -67], [1, 22, -49.5], [2, -75, -20], [3, -79.2, 16.8]],
};
