// catalog/plant14.js — しょくぶつの ずかん画: やさい（v0.45.0 で 足した 5種）。部品は plant.js、作り方は plant9.js・plant13.js と 同じ。
// いま いる 80種と かげでも 色でも まちがわない ように、種類ごとに「りんかくの 主役」を 1つ きめて ある:
//   キャベツ ＝ つるつるの まるい たまが、ひくく ひろがる 青みどりの 大きな はの 上に 出る（フキノトウは とがった つつみと 花・土が ある）
//   ブロッコリー ＝ もこもこの かたまりが ふとい くきに もちあげられ、ほそながい はが 左右に はなれて 立つ
//   ピーマン ＝ 角ばって でこぼこの みどりの 実 3つと、たてに きった 半分（ナスは ながい むらさきの 実）
//   オクラ ＝ まっすぐな くきに、つのの ように 上を むく さや
//   エダマメ ＝ まっすぐな くきに かたまって つく、まめの 数だけ ふくらんだ 毛の ある さや
// 写真は 5種とも 見くらべられなかった（さがした サイトに つながらないか、ことわられた）。文の しりょう（調べた メモの 比率・形・色、
// オクラの はの 大きさと きれこみ、ダイズの さやの はじけかた）だけで 決めて いる。

import { PI, trace, shape, stroke, disc, within, rgrad, lgrad, seeded, ell, resample, snake } from '../draw.js';
import { TAU, place, soilShadow } from './plant.js';

// ---------- 5種で 使う 部品 ----------

// たくさんの 線を 1つの パスで 描く（脈・毛を 1本ずつ stroke すると おそい）。fine = はしを まるく しない（はやい）
function lines(ctx, segs, color, w, fine = false) {
  if (!segs.length) return;
  ctx.beginPath();
  for (const s of segs) {
    if (!s.length) continue;
    ctx.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = fine ? 'butt' : 'round';
  ctx.lineJoin = fine ? 'bevel' : 'round';
  ctx.stroke();
}

// たくさんの 小さな 形を 1つの パスで ぬる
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

// ぼんやり した 光・かげ（たてと よこの 大きさを かえられる）。rgbText = '255,255,255'
function glow(ctx, x, y, rx, ry, rgbText, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [1, 0.62, 0.2, 0].map((k) => `rgba(${rgbText},${a * k})`));
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

const clamp = (t) => Math.max(0, Math.min(1, t));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
// 色の だん（stops）から t（0〜1）の 色
function ramp(stops, t) {
  const x = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mix(stops[i], stops[i + 1], x - i);
}

// ---- まがった 面（オクラの 花びら） ----
// うすい 花びらは「まがった 面」で できて いる。1まいを 1つの グラデーションで ぬると 紙を きりぬいた ように 見えるので、
// 面 S(t, v) → [x, y, z]（t = つけね→先、v = -1〜1 の よこ、z は 手前ほど 大きい）で 形を きめ、面の むきで あかるさを かえる（ハイビスカスの 花びらと 同じ 考え方。はに 使うと おそいので、はは blade・paintLeaf）。
// v の むきに nv 本の ほそながい 帯に 分け、帯の 中は なめらかな グラデーション。おくの 帯から ぬる。
// step = 色の だんを 何点おきに おくか（とびとびで じゅうぶん なめらか。はやい）
// tone(t, v, k, back) → [r, g, b]。k = 光の あたりぐあい（-1〜1）、back = うらがわを 見て いる
const LIGHT = [-0.46, -0.62, 0.636]; // 光は 左上の 手前から
function skin(ctx, S, { nu = 12, nv = 16, tone, edge = null, edgeW = 0.4, dense = 1.5, face = 1, from = -1, to = 1, step = Math.max(2, Math.round(nu / 7)), openB = false }) {
  const tAt = (i) => 1 - (1 - i / nu) ** dense; // 先の ほうを こまかく（まるい 先が かどばらない）
  const vAt = (j) => from + ((to - from) * j) / nv;
  const P = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => S(tAt(i), vAt(j))));
  const sign = [];
  const raw = P.map((row, j) => {
    sign.push([]);
    return row.map((p, i) => {
      const a = row[Math.max(0, i - 1)], b = row[Math.min(nu, i + 1)];
      const c = P[Math.max(0, j - 1)][i], d = P[Math.min(nv, j + 1)][i];
      let [t0, t1, t2] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      if (t0 * t0 + t1 * t1 + t2 * t2 < 1e-4) { // 先や つけねは はばが 0 なので、1つ 手前の 面の むきを 使う
        const m = i < nu / 2 ? i + 1 : i - 1;
        const e = P[Math.max(0, j - 1)][m], f = P[Math.min(nv, j + 1)][m];
        [t0, t1, t2] = [f[0] - e[0], f[1] - e[1], f[2] - e[2]];
      }
      const s0 = b[0] - a[0], s1 = b[1] - a[1], s2 = b[2] - a[2];
      const n0 = s1 * t2 - s2 * t1, n1 = s2 * t0 - s0 * t2, n2 = s0 * t1 - s1 * t0;
      const k = ((n0 * LIGHT[0] + n1 * LIGHT[1] + n2 * LIGHT[2]) / (Math.hypot(n0, n1, n2) || 1)) * (n2 < 0 ? -1 : 1);
      const back = n2 * face < 0;
      sign[j].push(back);
      return tone(tAt(i), vAt(j), k, back);
    });
  });
  for (const row of raw) row[nu] = row[nu - 1]; // 先の 1点は 面の むきが きまらない（黒い しみに なる）
  // となりの 帯と すこし まぜる（帯ごとの 色の だんを 目だたせない）
  const C = raw.map((row, j) => {
    const a = raw[Math.max(0, j - 1)], b = raw[Math.min(nv, j + 1)];
    return row.map((c, i) => [0, 1, 2].map((m) => (a[i][m] + 2 * c[m] + b[i][m]) / 4));
  });
  const runs = [];
  for (let j = 0; j < nv; j++) {
    const m = P[j].map((p, i) => [(p[0] + P[j + 1][i][0]) / 2, (p[1] + P[j + 1][i][1]) / 2]);
    let i0 = 0;
    for (let i = 1; i <= nu; i++) { // 画面で おりかえす 帯（ふちが まくれた ところ）は そこで 切る
      const turn = i < nu && i > i0 && (m[i + 1][0] - m[i][0]) * (m[i][0] - m[i0][0]) + (m[i + 1][1] - m[i][1]) * (m[i][1] - m[i0][1]) < 0;
      if (!turn && i < nu) continue;
      let z = 0;
      for (let k = i0; k <= i; k++) z += P[j][k][2];
      runs.push({ j, i0, i1: i, m, z: z / (i - i0 + 1) });
      i0 = i;
    }
  }
  // りんかくに なる ふち（v = はし）だけ 点を 3ばいに して、なみうつ ふちを なめらかに
  const fine = (j) => { const o = []; for (let i = 0; i < nu * 3; i++) o.push(i % 3 ? S(tAt(i / 3), vAt(j)) : P[j][i / 3]); o.push(P[j][nu]); return o; };
  const rimA = fine(0), rimB = fine(nv);
  if (edge) {
    // ふちの 線は 先に 引き、内がわの 半分は 面で かくす。めくれて おりかえす ところ（fold）も りんかくに なる
    // openB = 面の とちゅう（v = to）は ふちでは ないので 線を 引かない（花びらが 2まいに われて 見える）
    const segs = [openB ? rimA : [...rimA, ...rimB.slice().reverse(), rimA[0]]];
    for (const { j, i0 } of runs) if (i0 > 0) segs.push([P[j][i0], P[j + 1][i0]]);
    lines(ctx, segs, edge, edgeW * 2, true);
  }
  runs.sort((p, q) => p.z - q.z);
  for (const { j, i0, i1, m } of runs) {
    const a = P[j], b = P[j + 1];
    ctx.beginPath();
    ctx.moveTo(a[i0][0], a[i0][1]);
    if (j === 0) for (let i = i0 * 3 + 1; i <= i1 * 3; i++) ctx.lineTo(rimA[i][0], rimA[i][1]);
    else for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(a[i][0], a[i][1]);
    const last = j === nv - 1;
    if (last) for (let i = i1 * 3; i >= i0 * 3; i--) ctx.lineTo(rimB[i][0], rimB[i][1]);
    else for (let i = i1; i >= i0; i--) {
      // となりの 帯の 下へ すこし もぐらせる（さかいめに 白い すきまを 出さない）
      const wx = b[i][0] - a[i][0], wy = b[i][1] - a[i][1];
      const e = 0.4 / (Math.hypot(wx, wy) || 1);
      ctx.lineTo(b[i][0] + wx * e, b[i][1] + wy * e);
    }
    ctx.closePath();
    const [x0, y0] = m[i0], [x1, y1] = m[i1];
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
    const col = (i) => rgb(mix(C[j][i], C[j + 1][i], 0.5));
    if (l2 < 0.4) ctx.fillStyle = col((i0 + i1) >> 1);
    else {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      let t = 0;
      for (let i = i0; i <= i1; i++) {
        if ((i - i0) % step && i < i1) continue;
        t = i === i0 ? 0 : i === i1 ? 1 : Math.min(1, Math.max(t, ((m[i][0] - x0) * dx + (m[i][1] - y0) * dy) / l2));
        g.addColorStop(t, col(i));
      }
      ctx.fillStyle = g;
    }
    ctx.fill();
  }
  const flat = sign.flat();
  const most = flat.filter(Boolean).length > flat.length / 2; // ほとんど うらが 見えて いる か
  // その 点が、はの いちばん ひろく 見えて いる がわか（まくれて かくれた ところに 脈を 描かない ため）
  const seen = (t, v) => {
    const i = Math.round((1 - (1 - clamp(t)) ** (1 / dense)) * nu);
    const j = Math.max(0, Math.min(nv, Math.round(((v - from) / (to - from)) * nv)));
    return sign[j][i] === most;
  };
  return { P, rims: [rimA, rimB], seen, most };
}

// はの はばの かたち（半分の はば）: p = いちばん ひろい 所、a0 = つけねの ふとさ、f = つけねがわ、s = 先がわの とがり（1 = まるい、2 = とがる）
const widthOf = (W, { p = 0.55, a0 = 0, f = 1, s = 1 } = {}) => (t) => W * (t < p
  ? Math.sin((PI / 2) * (a0 + (1 - a0) * (t / p))) ** f
  : (1 - ((t - p) / (1 - p)) ** 2) ** (s / 2));

// さきへ ほそく なる すじ（脈・かれた はしなど）。pts = 芯の 点、w0→w1 = 太さ。まるい はしは つけない（先は とがって きえる）
function taper(pts, w0, w1 = 0.05) {
  const a = [], b = [];
  const n = pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const p = pts[Math.max(0, i - 1)], r = pts[Math.min(n, i + 1)];
    const dx = r[0] - p[0], dy = r[1] - p[1], l = Math.hypot(dx, dy) || 1;
    const h = ((w0 + (w1 - w0) * (i / n)) / 2) * (i ? 1 : 0.7);
    a.push([pts[i][0] + (dy / l) * h, pts[i][1] - (dx / l) * h]);
    b.push([pts[i][0] - (dy / l) * h, pts[i][1] + (dx / l) * h]);
  }
  return [...a, ...b.reverse()];
}

// ---- 大きな は（キャベツ・ブロッコリー・ピーマン） ----
// はは「まんなかの 線」と「はば」で 決める: S(t, v) → [x, y]（t = つけね→先、v = -1（すすむ むきの 左）〜1）。
// 立体から うつすと 先が とがったり ふちが ぎざぎざに 切れたり したので、見える 形を そのまま 決める ことに した。
// up・down = 左と 右の はばの わりあい（せまい ほうが むこうへ かたむいて 見える）、wave = ふちの うねり
function blade(mid, half, { up = 1, down = 1, wave = 0.05, waves = 2.6, seed = 1 } = {}) {
  const q = seeded(seed * 71 + 3);
  const ph = [q() * 6, q() * 6, q() * 6, q() * 6];
  const n = 32;
  const c = resample(mid, n + 1);
  const m = c.map((_, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; });
  let len = 0;
  for (let i = 1; i <= n; i++) len += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
  const S = (t, v) => {
    const x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
    const g = v < 0 ? 0 : 1;
    const h = half(clamp(t)) * (g ? down : up);
    const w = v * h * (1 + Math.abs(v) ** 3 * (wave * Math.sin(t * waves * TAU + ph[g]) + wave * 0.5 * Math.sin(t * waves * 2.3 * TAU + ph[g + 2])));
    return [c[i][0] + (c[i + 1][0] - c[i][0]) * f + (m[i][0] + (m[i + 1][0] - m[i][0]) * f) * w, c[i][1] + (c[i + 1][1] - c[i][1]) * f + (m[i][1] + (m[i + 1][1] - m[i][1]) * f) * w];
  };
  return Object.assign(S, { len, half });
}

// りんかく: 左の ふち（つけね→先）と 右の ふち。先の ほうを こまかく（まるい 先が かどばらない）。
const RIM = 20;
const rimOf = (S, v, n = RIM) => Array.from({ length: n + 1 }, (_, i) => S(1 - (1 - i / n) ** 1.5, v));

// は 1まい。pal = 色の くみ。脈の あいだの 1つずつの 面が すこし ふくらむ ように、わきの 脈と 脈の あいだを 1つの なめらかな グラデーションに する
// （四角い かげを はりつけると、かみの つぎはぎに 見える）。
// bare = つけねから ここまでは ふちの 線を 引かない（つけねの 切り口を 見せない）、dim = くらく、warm = つけねの うすい 色、
// ribs = わきの 脈の 対の 数、mid = まんなかの 太さ、rise = 脈が 先へ かたむく ぐあい、net = あみめの こさ、
// lips = [がわ, t0, t1, はば]（ふちが まくれて うらが 見える ところ）
const RIB_F = Array.from({ length: 7 }, (_, i) => i / 6);
const TIP_F = [0, 0.3, 0.6, 0.85, 1];
function paintLeaf(ctx, S, { pal, seed = 1, bare = 0.2, dim = 0, warm = 0.5, ribs = 5, mid = 3, rise = 0.8, start = 0.08, end = 0.8, ribW = 1, net = 1, lips = [], puff = 1, reach = 0.97, thin = 0.05, back = false } = {}) {
  const q = seeded(seed * 17 + 1);
  const L = rimOf(S, -1), R = rimOf(S, 1);
  const out = [...L, ...R.slice(0, -1).reverse()];
  const cut = Math.round(RIM * (1 - (1 - bare) ** (1 / 1.5)));
  const col = back ? pal.under : pal.top;
  // ふちの 線は 先に 引いて 内がわの 半分を 面で かくす。先で とぎれないので とげが 出ない
  stroke(ctx, [...L.slice(cut), ...R.slice(cut, -1).reverse()], pal.edge, 0.8);
  const [a, b] = [S(0.5, -1), S(0.5, 1)];
  const lit = a[0] + a[1] * 1.3 < b[0] + b[1] * 1.3; // 左の ふちが 光の がわ か
  const [g0, g1] = lit ? [a, b] : [b, a];
  shape(ctx, out, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], [0.74, 0.6, 0.46, 0.36].map((k) => rgb(ramp(col, k - dim)))));
  // ここから 下は どれも 面の 上の 点（v が -1〜1）だけで できて いて はみださない。切りぬき（clip）は おそいので 使わない
  // まんなかの 脈で 右と 左が おれて いる: 光と はんたいの 半分は すじの きわが くらい
  const axis = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => S(t, 0));
  const c = S(0.5, 0);
  for (const [side, on] of [[lit ? R : L, 0], [lit ? L : R, 1]]) {
    const e = side[RIM >> 1];
    polys(ctx, [[...axis, ...side.slice().reverse()]], lgrad(ctx, c[0], c[1], e[0], e[1], on ? [`rgba(${pal.lightA},0)`, `rgba(${pal.lightA},0.2)`] : [`rgba(${pal.shadeA},0.3)`, `rgba(${pal.shadeA},0.02)`]));
  }
  const line = [], fork = [], fine = [];
  for (const sg of [-1, 1]) {
    const wide = S.half(0.5) / S.len; // 脈は 45〜60どで 出て、先へ まがる
    const row = [];
    for (let i = 0; i < ribs; i++) {
      const t0 = start + ((i + (sg > 0 ? 0.42 : 0) + (q() - 0.5) * 0.34) / ribs) * (end - start);
      const d = rise * wide * (0.85 + q() * 0.3) * (1 - t0 * 0.3);
      const at = (f) => [Math.min(0.985, t0 + d * (0.6 * f + 0.4 * f * f)), sg * f * reach];
      row.push({ t0, at, pts: RIB_F.map((f) => S(...at(f))), w: ribW * (1.15 - t0 * 0.7) });
    }
    // 脈の あいだの ふくらみ
    row.forEach((r, i) => {
      const nx = row[i + 1];
      // さいごの 1つは はの 先まで: ふちと まんなかの 脈で かこむ（とちゅうで 切ると、まっすぐな かどの ある 面が すけて ガラスに 見える）
      const far = nx ? nx.pts : TIP_F.map((f) => S(r.t0 + (1 - r.t0) * f, 0)).concat(TIP_F.slice(0, -1).reverse().map((f) => S(r.at(1)[0] + (1 - r.at(1)[0]) * f, sg * reach)));
      const [p, n] = [r.pts[4], nx ? far[4] : S(1, 0)];
      const flip = p[0] + p[1] * 1.3 > n[0] + n[1] * 1.3;
      const [s, e] = flip ? [n, p] : [p, n];
      if (puff) polys(ctx, [[...r.pts, ...far.slice().reverse()]], lgrad(ctx, s[0], s[1], e[0], e[1], [`rgba(${pal.lightA},0)`, `rgba(${pal.lightA},${0.2 * puff})`, `rgba(${pal.lightA},${0.06 * puff})`, `rgba(${pal.shadeA},${(nx ? 0.2 : 0.1) * puff})`]));
      // ふちの 近くで 1回 ふたまたに わかれる
      const f0 = 0.5 + q() * 0.16, m = r.at(f0);
      const f1 = [Math.min(0.985, m[0] + (0.1 + q() * 0.05) * (0.6 + wide)), sg * Math.min(reach, f0 + 0.24 + q() * 0.08)];
      fork.push(taper([0, 0.33, 0.67, 1].map((g) => S(m[0] + (f1[0] - m[0]) * g + 0.05 * g * (1 - g), m[1] + (f1[1] - m[1]) * g)), r.w * 0.5, 0.1));
      // こまかい あみめ: かならず 脈から 出て となりの 脈に つく
      if (nx && net) for (let k = 0; k < 3; k++) {
        const f = 0.2 + (k + q() * 0.7) * 0.24;
        const [u, v] = [r.at(f), nx.at(clamp(f - 0.1 + q() * 0.16))];
        fine.push([S(...u), S((u[0] + v[0]) / 2 + (q() - 0.5) * 0.02, (u[1] + v[1]) / 2 + sg * (0.03 + q() * 0.06)), S(...v)]);
      }
      line.push(taper(r.pts, r.w, 0.14));
    });
    // はの 先: 脈が いきなり なくならない ように、ほそい 脈 1本と あみめを たす（らんすうは べつに して、ほかの 脈の ならびを かえない）
    if (net) {
      const p2 = seeded(seed * 29 + sg), z = row[ribs - 1], t1 = z.t0 + (1 - z.t0) * 0.42;
      const at = (f) => [Math.min(0.985, t1 + (1 - t1) * (0.5 * f + 0.3 * f * f)), sg * f * 0.86];
      fork.push(taper(RIB_F.map((f) => S(...at(f))), z.w * 0.55, 0.1));
      for (let k = 0; k < 4; k++) {
        const f = 0.16 + (k + p2() * 0.6) * 0.2, [u, v] = [z.at(f), at(clamp(f - 0.08 + p2() * 0.14))];
        fine.push([S(...u), S((u[0] + v[0]) / 2 + (p2() - 0.5) * 0.02, (u[1] + v[1]) / 2 + sg * 0.05), S(...v)]);
      }
      for (let k = 0; k < 2; k++) { const u = at(0.3 + k * 0.32 + p2() * 0.1); fine.push([S(...u), S((u[0] + 0.99) / 2, u[1] * 0.72), S(0.95 + k * 0.03, u[1] * (0.4 + k * 0.1))]); }
    }
  }
  // つけねは うすい 色（太い すじが あつまる）、先の ほうは すこし くらい
  if (warm) {
    // まるい グラデーションは まっすぐな グラデーションの 何ばいも おそいので、大きな 面には つかわない
    const o = S(0, 0), e = S(0.5, 0);
    const near = L.findIndex((_, i) => 1 - (1 - i / RIM) ** 1.5 > 0.5) + 1;
    polys(ctx, [[...L.slice(0, near), ...R.slice(0, near).reverse()]], lgrad(ctx, o[0], o[1], e[0], e[1], [`rgba(${pal.base},${warm})`, `rgba(${pal.base},${warm * 0.45})`, `rgba(${pal.base},0)`]));
  }
  if (net) lines(ctx, fine, `rgba(${pal.netA},${0.3 * net})`, 0.24, true);
  const off = (l, d) => l.map(([x, y]) => [x + d, y + d * 1.2]);
  const all = [...line, ...fork];
  polys(ctx, all.map((l) => off(l, 0.42)), `rgba(${pal.shadeA},0.3)`);
  polys(ctx, all, pal.rib);
  const main = taper(Array.from({ length: 13 }, (_, i) => S((i / 12) * 0.985, 0)), mid, thin);
  // すじの かげは はの 面の ある ところ だけ（はばの せまい えの ところで 描くと、白い 紙の 上に 灰色が はみだす）
  let i0 = 0;
  while (i0 < 6 && S.half((i0 / 12) * 0.985) < mid * 0.5 + 0.9) i0++;
  polys(ctx, [off([...main.slice(i0, 13), ...main.slice(13, 26 - i0)], 0.6)], `rgba(${pal.shadeA},0.34)`);
  polys(ctx, [main], pal.rib);
  { const [c0, c1] = [rimOf(S, -0.965, 16), rimOf(S, 0.965, 16)], k = Math.round((cut / RIM) * 16); lines(ctx, [[...c0.slice(k, -1), ...c1.slice(k, -1).reverse()]], pal.rim, 0.45, true); } // あつい はの ふちの 光
  // まくれた ふち: うすい 色の うらが 見え、下に かげが おちる
  for (const [sg, t0, t1, w] of lips) {
    const F = Array.from({ length: 13 }, (_, i) => i / 12);
    const outer = F.map((f) => S(t0 + (t1 - t0) * f, sg * (1 + 0.05 * Math.sin(f * PI))));
    const inner = F.map((f) => S(t0 + (t1 - t0) * f, sg * (1 - w * Math.sin(f * PI) ** 0.8 * (0.85 + 0.15 * Math.sin(f * 9 + seed)))));
    const lip = [...outer, ...inner.slice(1, -1).reverse()];
    for (const k of [2.4, 1.2]) stroke(ctx, inner.slice(2, -2), `rgba(${pal.shadeA},0.2)`, k);
    const [p, n] = [outer[6], inner[6]];
    shape(ctx, lip, lgrad(ctx, p[0], p[1], n[0], n[1], [0.5, 0.82, 0.66].map((k) => rgb(ramp(pal.under, k - dim)))), pal.edge, 0.34);
  }
  return out;
}

// 上の はが 下の はに おとす ぼけた かげ（紙には おとさない）: 先に 描いた は（under）の 中だけに ぬる
function castShade(ctx, under, pts, rgbText, a = 0.14, wide = [4.4, 2]) {
  if (!under.length) return;
  ctx.save();
  ctx.beginPath();
  for (const p of under) { ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i += 2) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); }
  ctx.clip();
  const l = pts.map(([x, y]) => [x + 0.8, y + 1.2]);
  for (const w of wide) lines(ctx, [l], `rgba(${rgbText},${a})`, w, true);
  ctx.restore();
}

// ---------- キャベツ ----------
// まんなかに つるつるの まるい たま。はが 右から 左から かさなって まいて いる ので、おもてに まがった はの ふちが 2〜3本 とおり、
// 下から 白い 太い すじが おうぎに ひろがる。まわりは 大きな 青みどりの は（こなを ふいた ような 灰色がかった 色）が ひくく 外へ ねる。
// フキノトウに 見えない ため: たまの 上の 半分には はの 先を 1まいも かけない、はの 先は まるく（とがらせない）、土も 花も 描かない。
// レタスに 見えない ため: ふちは 大きな ゆるい なみ だけ（こまかい フリルに しない）。
// 「はちに 入れた ボール」に 見えない ため: 外の はは 1まいずつ はなれて ねかせ、たまの 下は きみどりの は 3まいで だく（外の はの つけねも ここに かくれる）

const KALE = [[44, 84, 74], [70, 118, 102], [100, 148, 130], [136, 176, 156], [184, 210, 192]]; // 外の はの おもて（こなを ふいた 青みどり）
const KALE_BACK = [[96, 134, 112], [132, 168, 142], [162, 192, 166], [192, 214, 188], [216, 230, 210]]; // うらは しろっぽい
const WAXY = { top: KALE, under: KALE_BACK, base: '176,204,152', edge: '#35574c', rib: '#e4eed8', rim: 'rgba(220,236,220,0.45)', lightA: '214,234,218', shadeA: '18,54,46', netA: '226,240,224' };
const HEAD = [[112, 150, 66], [152, 188, 98], [186, 214, 134], [208, 229, 162], [232, 243, 200]]; // たま（きみどり）
const HUG = { ...WAXY, top: [[66, 104, 62], [98, 140, 86], [130, 168, 108], [160, 192, 132], [196, 218, 164]], under: [[108, 144, 96], [142, 176, 124], [172, 200, 150], [200, 220, 178], [222, 234, 204]], base: '206,222,166', edge: '#46653f', lightA: '226,240,200', shadeA: '30,60,30' }; // たまを だく は（青みどりから きみどりへ かわる ところ）

// たまを つつむ は 1まい: まるい 面の 上に はりついて いる。b = つけねの 場所（中心からの むき）、d = まんなかの すじの むき。
// うらへ まわった ところは りんかくの 上に よせる
// たまの りんかく: まんまるだと ガラス玉や ボールに 見えるので、上を すこし 平らに、かたを はらせて いびつに する
const HEAD_SQ = 0.9;
const lumpy = (x, y) => { const a = Math.atan2(y, x); return 1 + 0.012 * Math.cos(4 * a + 0.5) + 0.008 * Math.sin(3 * a + 1.1) + 0.008 * Math.sin(7 * a); };
function wrapLeaf([cx, cy, R], b0, d0, len, half, sq = HEAD_SQ) {
  const b = unit(b0), d = ortho(d0, b);
  const c = [b[1] * d[2] - b[2] * d[1], b[2] * d[0] - b[0] * d[2], b[0] * d[1] - b[1] * d[0]];
  const at = (t, v) => {
    const x = v * half(t), y = t * len;
    const rho = Math.hypot(x, y) / R, th = Math.atan2(x, y);
    const [cr, sr, ct, st] = [Math.cos(rho), Math.sin(rho), Math.cos(th), Math.sin(th)];
    return [0, 1, 2].map((i) => b[i] * cr + (d[i] * ct + c[i] * st) * sr);
  };
  const S = (t, v) => {
    const [x, y, z] = at(t, v);
    const f = (z < 0 ? R / (Math.hypot(x, y) || 1) : R) * lumpy(x, y);
    return [cx + x * f, cy + y * f * sq];
  };
  return Object.assign(S, { len, half, z: (t, v) => at(t, v)[2] });
}
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const ortho = (d, b) => { const k = d[0] * b[0] + d[1] * b[1] + d[2] * b[2]; return unit(d.map((x, i) => x - b[i] * k)); };

function cabbageHead(ctx, cx, cy, R) {
  // 1まいずつは まっすぐな グラデーションで ぬり、まるみの 光と かげは さいごに 1回だけ かさねる（まるい グラデーションは おそい）
  const ball = (d) => lgrad(ctx, cx - R * 0.7, cy - R * 0.6, cx + R * 0.75, cy + R * 0.7, [0.66, 0.56, 0.4].map((k) => rgb(ramp(HEAD, k + d))));
  const round = (k = 1) => Array.from({ length: 60 }, (_, i) => { const x = Math.cos((i / 60) * TAU), y = Math.sin((i / 60) * TAU), m = R * k * lumpy(x, y); return [cx + x * m, cy + y * m * HEAD_SQ]; });
  // うしろの はの ふち: たまから すこし はなれて なみうつ（りんかくが 1本の 円に ならず、はが まいて いる ことが わかる）
  for (const [a0, a1, m, ph] of [[2.75, 4.5, 2.7, 0.4], [4.95, 6.7, 3.2, 2.1]]) {
    const F = Array.from({ length: 25 }, (_, i) => i / 24);
    const rim = F.map((f) => { const a = a0 + (a1 - a0) * f, x = Math.cos(a), y = Math.sin(a), e = R * lumpy(x, y) + m * Math.sin(f * PI) ** 0.7 * (0.78 + 0.3 * Math.sin(f * 9 + ph)); return [cx + x * e, cy + y * e * HEAD_SQ]; });
    polys(ctx, [[...rim, [cx, cy]]], lgrad(ctx, cx - R, cy - R, cx + R, cy + R * 0.6, ['#bfd98c', '#a3c472', '#86aa58']), '#5f7f42', 0.6);
    lines(ctx, [rim.slice(2, -2).map(([x, y]) => [x + (cx - x) * 0.025, y + (cy - y) * 0.025])], 'rgba(240,248,214,0.8)', 0.6);
  }
  shape(ctx, round(1.004), ball(0), '#6d8c46', 0.55);
  // [つけね, すじの むき, 長さ, 半分の はば, 色の あかるさ]。はの ふちが ずれて かさなるので、まんまるの ガラス玉には 見えない
  const wraps = [
    [[0.5, 0.7, 0.35], [-0.55, -1, 0.1], 2.5, 1.12, 0.05, 31],
    [[-0.62, 0.72, 0.2], [0.5, -0.8, 0.8], 2.3, 1.2, 0, 32],
    [[0.34, 0.86, 0.42], [0.1, -0.6, 1], 1.9, 1.16, -0.04, 33],
  ];
  for (const [b0, d0, len, w, dd, seed] of wraps) {
    const S = wrapLeaf([cx, cy, R], b0, d0, len * R, widthOf(w * R, { p: 0.56, a0: 0.24, f: 0.8, s: 1 }));
    const rim = [...rimOf(S, -1), ...rimOf(S, 1).slice(0, -1).reverse()];
    // こちらがわに 見えて いる ふち だけ（むこうへ まわった ところは りんかくの 線と かさなる）
    const seen = [];
    for (let i = 0; i <= 40; i++) { const f = i / 40, t = 1 - Math.abs(2 * f - 1) ** 1.6, v = f < 0.5 ? -1 : 1; if (S.z(t, v) > 0.3) seen.push(S(t, v)); }
    lines(ctx, [seen.map(([x, y]) => [x + 0.9, y + 1.1]).filter(([x, y]) => Math.hypot(x - cx, (y - cy) / HEAD_SQ) < R * 0.97 - 1.5)], 'rgba(58,88,20,0.2)', 3, true); // 下の はに おとす かげ
    polys(ctx, [rim], ball(dd));
    const o = S(0.04, 0), e = S(0.45, 0);
    polys(ctx, [rim], lgrad(ctx, o[0], o[1], e[0], e[1], ['rgba(240,246,214,0.7)', 'rgba(240,246,214,0.25)', 'rgba(240,246,214,0)']));
    headVeins(ctx, S, seed);
    lines(ctx, [seen], '#6f9044', 0.6);
    lines(ctx, [seen.map(([x, y]) => [x + (o[0] - x) * 0.022, y + (o[1] - y) * 0.022])], 'rgba(248,252,226,0.75)', 0.6); // あつみの 光
  }
  // 光は よわく ひろく（1点に つよく 光らせると ガラスに 見える。キャベツの 上は ろうの ような にぶい つや）
  polys(ctx, [round()], rgrad(ctx, cx - R * 0.36, cy - R * 0.42, R * 1.5, ['rgba(255,255,244,0.3)', 'rgba(255,255,240,0.14)', 'rgba(120,160,60,0)', 'rgba(56,88,30,0.14)', 'rgba(48,78,28,0.42)']));
}
// たまの はの 脈: つけねの 太い すじから おうぎに ひろがり、先で わかれて ほそく なる
function headVeins(ctx, S, seed) {
  const q = seeded(seed * 17 + 5);
  const see = (l) => { const o = []; for (const [t, v] of l) { if (S.z(t, v) < 0.04) break; o.push(S(t, v)); } return o; };
  const thick = [], fork = [], net = [];
  for (const sg of [-1, 1]) {
    const row = Array.from({ length: 6 }, (_, i) => { const t0 = 0.03 + ((i + (sg > 0 ? 0.4 : 0) + (q() - 0.5) * 0.3) / 6) * 0.62, d = (0.42 + q() * 0.12) * (1 - t0 * 0.5); return (f) => [Math.min(0.98, t0 + d * (0.66 * f + 0.34 * f * f)), sg * f * 0.96]; });
    row.forEach((at, i) => {
      const p = see(RIB_F.map(at));
      if (p.length > 2) thick.push(taper(p, 1.05 - i * 0.1, 0.16));
      const f = 0.42 + q() * 0.14, m = at(f), e = [Math.min(0.98, m[0] + 0.12), sg * Math.min(0.96, Math.abs(m[1]) + 0.2)];
      const k = see([0, 0.25, 0.5, 0.75, 1].map((g) => [m[0] + (e[0] - m[0]) * g + 0.04 * g * (1 - g), m[1] + (e[1] - m[1]) * g]));
      if (k.length > 2) fork.push(taper(k, 0.5, 0.1));
      if (row[i + 1]) for (let j = 0; j < 3; j++) { const g = 0.2 + (j + q() * 0.6) * 0.25; const [u, w] = [at(g), row[i + 1](clamp(g - 0.12 + q() * 0.2))]; const l = see([u, [(u[0] + w[0]) / 2, (u[1] + w[1]) / 2 + sg * 0.05], w]); if (l.length > 2) net.push(l); }
    });
  }
  const main = see(Array.from({ length: 15 }, (_, i) => [(i / 14) * 0.96, 0]));
  lines(ctx, net, 'rgba(244,249,222,0.4)', 0.3, true);
  const all = [...thick, ...fork, ...(main.length > 2 ? [taper(main, 2.9, 0.2)] : [])];
  polys(ctx, all.map((l) => l.map(([x, y]) => [x + 0.4, y + 0.5])), 'rgba(84,120,40,0.26)');
  polys(ctx, all, 'rgba(243,248,222,0.95)');
}

// 外の は（おくから）: [まんなかの 線, 半分の はば, 形の 数, 描きかた]。先の まるい はしが 1まいずつ りんかくに 出る ように、
// 長さと むきを ずらし、となりの 先との あいだに Vの 字の すきまを あける（ひとつながりの はしだと ぼうしや 雲の かげに 見える）。
// 手前の 4まいは はばを ひろく、ふちを 大きく うねらせて かさねる（おなじ ほそさで ならべると うちわや しゃもじに 見える）
const CABBAGE_LEAVES = [
  [[[-8, 4], [-24, -2], [-38, -9], [-52, -15]], 10.5, { up: 0.95, down: 1, seed: 1 }, { dim: 0.1, mid: 2.6, lips: [[-1, 0.5, 0.98, 0.3]] }],
  [[[8, 4], [24, -4], [37, -12], [48, -21]], 10, { up: 1, down: 0.9, seed: 2 }, { dim: 0.1, mid: 2.6 }],
  [[[8, 6], [32, 2], [53, -1], [71, 0]], 11.5, { up: 1, down: 0.95, seed: 4 }, { dim: 0.03, mid: 3 }],
  [[[-8, 6], [-32, 6], [-54, 7], [-74, 14]], 12, { up: 1, down: 0.95, seed: 3 }, { dim: 0.03, mid: 3 }],
  [[[6, 8], [28, 14], [46, 21], [64, 31]], 13.4, { up: 0.98, down: 1, wave: 0.1, waves: 2.6, seed: 6 }, { mid: 3.4 }],
  [[[-6, 8], [-22, 17], [-35, 27], [-47, 39]], 13.8, { up: 1, down: 1, wave: 0.09, waves: 2.4, seed: 5 }, { mid: 3.4, lips: [[1, 0.55, 1, 0.22]] }],
  [[[3, 9], [13, 19], [23, 30], [32, 43]], 13, { up: 1, down: 1, wave: 0.085, waves: 2, seed: 8 }, { mid: 3.8 }],
  [[[-1, 9], [-4, 19], [-7, 31], [-9, 46.5]], 14.6, { up: 0.96, down: 1.06, wave: 0.085, waves: 2.3, seed: 9 }, { mid: 4.2 }],
];

// たまを 下から だく は（よこ 2まい → 手前）
const CABBAGE_CUPS = [
  [[[-3, 15], [-16, 11], [-26, 1], [-30, -13]], 11, { up: 0.7, down: 1.1, seed: 21 }, { mid: 3.2, ribs: 5, lips: [[-1, 0.5, 1, 0.34]] }],
  [[[4, 15], [18, 10], [27, 0], [31, -11]], 11, { up: 1.1, down: 0.7, seed: 22 }, { mid: 3.2, ribs: 5, lips: [[1, 0.55, 1, 0.34]] }],
  [[[4, 18], [1.6, 11], [-1.4, 3], [-5, -5]], 20.5, { up: 0.92, down: 1.04, wave: 0.025, seed: 24 }, { mid: 4.4, ribs: 6, rise: 0.55, start: 0, end: 0.8 }],
];

const cabbage = {
  group: 'cropMustard', level: 1, similar: ['butterburBud', 'broccoli', 'marimo'],
  box: [-75, -45, 72, 47],
  draw(ctx) {
    soilShadow(ctx, -46, 50, 34, 7);
    const done = [];
    const put = (S, o) => { const pts = [...rimOf(S, -1), ...rimOf(S, 1).slice(0, -1).reverse()]; castShade(ctx, done.slice(-2), pts, WAXY.shadeA, 0.2, [3]); done.push(paintLeaf(ctx, S, o)); };
    // いちばん おくの 2まいは こまかい あみめと ふくらみを はぶく（ほとんど かくれて いて、時間だけ かかる）
    CABBAGE_LEAVES.forEach(([mid, W, shp, o], i) => {
      put(blade(mid, widthOf(W, { p: 0.7, a0: 0.24, f: 0.95, s: 0.95 }), { wave: 0.075, waves: 2.2, ...shp }), { pal: WAXY, seed: shp.seed, ribs: 5, ribW: 1.15, bare: 0.3, net: i < 2 ? 0 : 1, puff: i < 2 ? 0 : 1, ...o });
      if (i === 1) { cabbageHead(ctx, 0, -17.5, 26.5); done.push(ell(0, -17.5, 26.5, 23.8, 20).reverse()); }
    });
    // 下から たまを だく は: はの つけねを ぜんぶ この 下に かくす
    glow(ctx, 0, 12, 34, 9, '20,48,40', 0.4);
    for (const [mid, W, shp, o] of CABBAGE_CUPS) put(blade(mid, widthOf(W, { p: 0.62, a0: 0, f: 0.55, s: 0.85 }), { wave: 0.05, ...shp }), { pal: HUG, seed: shp.seed, bare: 0, warm: 0.7, rise: 1.1, start: 0.04, ...o });
  },
};

// つつの 形の くき・え。まがっても 左上が あかるく 右下が くらい ように、たての 帯を かさねる。tone = [あかるい, ふつう, くらい, ふち]（[r, g, b]）
function pipe(ctx, pts, widths, tone, { n = 26, edgeW = 0.45, foot = 0.45, fade = 0 } = {}) {
  const S = snake(pts, widths, n);
  const z = n - 1;
  if (foot !== 0.45) S.outline[0] = [S.c[0][0] + (S.outline[0][0] - S.c[0][0]) * (foot / 0.45), S.c[0][1] + (S.outline[0][1] - S.c[0][1]) * (foot / 0.45)];
  const m = n >> 1;
  const up = S.up[m][0] + S.up[m][1] <= S.down[m][0] + S.down[m][1];
  const [A, B] = up ? [S.up, S.down] : [S.down, S.up];
  const at = (i, f) => [A[i][0] + (B[i][0] - A[i][0]) * f, A[i][1] + (B[i][1] - A[i][1]) * f];
  const i0 = Math.round(fade * 0.6);
  const band = (f0, f1) => {
    const a = [], b = [];
    for (let i = i0; i <= z; i++) {
      const k = Math.sin(((i - i0) / (z - i0)) * PI) ** 0.4;
      const h = (f0 + f1) / 2;
      a.push(at(i, h + (f0 - h) * k));
      b.push(at(i, h + (f1 - h) * k));
    }
    return [...a, ...b.reverse()];
  };
  // fade = つけねを ふとい くきの 中へ とけこませる 長さ（点の 数）。線で とめると つぎたした 管に 見える
  const soft = (c) => { const [p, r] = [S.c[0], S.c[fade]]; const v = c.map(Math.round).join(','); return lgrad(ctx, p[0], p[1], r[0], r[1], [`rgba(${v},0)`, `rgba(${v},0)`, `rgba(${v},1)`]); };
  shape(ctx, S.outline, fade ? soft(tone[1]) : rgb(tone[1]), fade ? soft(tone[3]) : rgb(tone[3]), edgeW);
  polys(ctx, [band(0.52, 0.98)], rgb(mix(tone[1], tone[2], 0.45)));
  polys(ctx, [band(0.72, 0.98)], rgb(tone[2]));
  polys(ctx, [band(0.08, 0.44)], rgb(mix(tone[1], tone[0], 0.5)));
  polys(ctx, [band(0.15, 0.33)], rgb(tone[0]));
  return { ...S, at };
}

// ---------- ブロッコリー ----------
// ふとい うすみどりの くきが 上で 5本に わかれ、その 先に つぼみの かたまり。かたまりは 大きさの ちがう 10この 山で できて いて、
// 1つの 山は さらに 小さな 山の あつまり、小さな 山は 1つぶずつの つぼみ（1ミリ くらい）の あつまり。3だんで 描くと ほんものの でこぼこに なる
// （1だんだけの 丸だと 木・雲・アフロの かみに 見える）。はは ほそながく、ねもとに えが あって、左右に はなれて 立つ。
// くきの わかれめを かくさない ように、手前の は 1まいは 下へ たれる

const BUDS = [[20, 50, 40], [34, 76, 54], [54, 102, 66], [84, 134, 82], [128, 170, 108]];
const PALE = [[222, 234, 196], [184, 208, 148], [132, 164, 98], [74, 104, 56]];
const DOME = [0, -26, 38, 38]; // 中心と、よこ・たての はんけい
// 山: [x, y, はんけい, 手前ぐあい]（おくから）
const CLUMPS = [[-14.4, -49.9, 13.2, 0], [15.0, -50.8, 13.2, 0], [-28.2, -36.1, 12.2, 0.3], [28.2, -37.0, 12.7, 0.3], [0.0, -54.2, 14.3, 0.4], [-12.6, -39.6, 13.8, 0.7], [13.8, -39.6, 14.8, 0.7], [-21.6, -26.7, 11.7, 0.9], [22.8, -26.2, 12.2, 0.9], [0.6, -28.4, 13.8, 1]];

const lit = (n) => n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];

// つぼみの 山を まとめて 描く。list = [x, y, はんけい, …]（おくから）、grain = 1つぶの 大きさ、fresh = ひらく まえの 黄みどりに ちかづける わりあい
function budClumps(ctx, list, seed, [dx, dy, rx, ry] = DOME, grain = 0.76, fresh = 0) {
  const q = seeded(seed);
  const G = PI * (3 - Math.sqrt(5));
  list.forEach(([x, y, r], ci) => {
    const front = list.slice(ci + 1);
    const nd = unit([(x - dx) / rx, (y - dy) / ry, 0.55]); // かたまり ぜんたいの 面の むき
    const base = [];
    const tiers = Array.from({ length: 7 }, () => []);
    const mounds = []; // もう 描いた（手前の）小さな 山
    const n = Math.round(9 + r * 0.5);
    const spin = q() * 6;
    for (let k = 0; k < n; k++) { // 小さな 山
      const z = 1 - ((k + 0.5) / n) * 1.05;
      const rr = Math.sqrt(Math.max(0, 1 - z * z));
      const a = spin + k * G + (q() - 0.5) * 0.3;
      const ns = [Math.cos(a) * rr, Math.sin(a) * rr, z];
      const s = r * (0.31 + q() * 0.1);
      const [px, py] = [x + ns[0] * r * 0.76, y + ns[1] * r * 0.76];
      base.push(ell(px, py, s * 1.02, s * 1.02, 12));
      const m = Math.round((s / grain) ** 2 * 1.15);
      for (let b = 0; b < m; b++) {
        const bz = 1 - (b + 0.5) / m;
        const br = Math.sqrt(1 - bz * bz);
        const t = b * G + k;
        const nb = [Math.cos(t) * br, Math.sin(t) * br, bz];
        const [bx, by] = [px + nb[0] * s, py + nb[1] * s];
        // 手前の 山に かくれる つぶは 描かない（ほとんどの 時間は つぶの 数で きまる）
        if (front.some(([fx, fy, fr]) => (bx - fx) ** 2 + (by - fy) ** 2 < (fr * 0.88) ** 2)) continue;
        if (mounds.some(([fx, fy, fr]) => (bx - fx) ** 2 + (by - fy) ** 2 < (fr * 0.9) ** 2)) continue;
        const tone = 0.2 + 0.26 * lit(nb) + 0.32 * lit(ns) + 0.3 * lit(nd) - 0.26 * (1 - bz) ** 2 + (q() - 0.5) * 0.2;
        tiers[Math.max(0, Math.min(6, Math.floor(clamp(tone) * 7)))].push([bx + (q() - 0.5) * 0.3, by + (q() - 0.5) * 0.3, grain * (0.74 + q() * 0.42)]);
      }
      mounds.push([px, py, s]);
    }
    polys(ctx, [ell(x, y, r * 0.84, r * 0.84, 16), ...base], rgb(mix(mix(BUDS[0], BUDS[1], 0.3), [96, 130, 56], fresh)));
    tiers.forEach((t, i) => {
      if (!t.length) return;
      ctx.beginPath();
      // つぶは 8角形（この 大きさでは 丸と 見わけられず、丸より はやい）
      for (const [a, b, c] of t) { const h = c * 0.41, k = c * 0.95, e = c; ctx.moveTo(a + k, b - h); ctx.lineTo(a + k, b + h); ctx.lineTo(a + h, b + e); ctx.lineTo(a - h, b + e); ctx.lineTo(a - k, b + h); ctx.lineTo(a - k, b - h); ctx.lineTo(a - h, b - e); ctx.lineTo(a + h, b - e); ctx.closePath(); }
      ctx.fillStyle = rgb(mix(ramp(BUDS, 0.06 + i * 0.155), [168, 192, 84], fresh * (0.5 + i * 0.1)));
      ctx.fill();
    });
  });
}

// は 1まい: つけねに えと、えの 上の 小さな まるい きれはし
const broccoliHalf = (W) => { const u = widthOf(1, { p: 0.52, a0: 0, f: 1.05, s: 0.95 }); return (t) => 1.5 + (t < 0.17 ? 0 : (W - 1.5) * u((t - 0.17) / 0.83)) + W * 0.17 * Math.exp(-(((t - 0.145) / 0.03) ** 2)) - 1.5 * clamp((t - 0.9) / 0.1) ** 2; };
function broccoliLeaf(ctx, [mid, W, shp, o]) {
  const S = blade(mid, broccoliHalf(W), { wave: 0.07, waves: 2.8, ...shp });
  paintLeaf(ctx, S, { pal: WAXY, seed: shp.seed, ribs: 7, mid: 3, rise: 0.75, start: 0.2, end: 0.86, ribW: 0.8, bare: 0.01, warm: 0.4, ...o });
}
// 左右で 高さ・長さ・むきを ずらして、らせんに つく ように する（そろえると マークの ように 見える）。
// 右上の はは、くきの わかれめより 下に おさめる（わかれめの 右を あけて おく）
const BROCCOLI_LEAVES = [ // [まんなかの 線, 半分の はば, 形の 数, 描きかた]
  [[[-3, 27], [-24, 6], [-46, -13], [-66, -16]], 12, { up: 0.8, down: 1.05, seed: 41 }, { dim: 0.08 }],
  [[[3, 21], [24, 7], [44, 2], [61, 8]], 11, { up: 1, down: 0.95, seed: 42 }, { dim: 0.07, lips: [[-1, 0.52, 0.97, 0.36]] }],
  [[[-4, 40], [-28, 24], [-52, 17], [-71, 28]], 12, { up: 1, down: 0.95, seed: 43 }, {}],
  [[[4, 45], [26, 32], [50, 28], [72, 39]], 12.5, { up: 0.72, down: 1.05, seed: 44 }, { back: true, dim: 0.12 }],
  [[[-4, 53], [-19, 49], [-37, 49], [-51, 58]], 9.5, { up: 1, down: 0.85, seed: 45 }, { ribs: 6 }],
  [[[4, 55], [17, 54], [30, 55], [42, 61]], 8, { up: 1, down: 0.8, seed: 46 }, { ribs: 5, dim: 0.05 }],
];
// 手前の は: くきの おもてから 出て 左下へ たれる。えと まんなかの すじは 1本の つづき（べつべつに 描くと、つのを はりつけた ように 見える）。
// はの 面は えの とちゅうから 右と 左 おなじ ように なめらかに ひろがる
const BROCCOLI_FRONT = [[1.4, 29], [-0.6, 38], [-7, 49], [-20, 62]];
function broccoliFront(ctx) {
  const wide = widthOf(1, { p: 0.6, a0: 0, f: 1.25, s: 1 });
  const all = resample(BROCCOLI_FRONT, 26), c = all.slice(0, 25);
  const S = blade(all.slice(4), (t) => 0.3 + 9.8 * wide(t), { up: 1, down: 0.92, wave: 0.05, waves: 2.2, seed: 47 }); // はの 面は えの 下から
  // くきに おちる かげ（はの 右がわ）
  const [ra, rb] = [rimOf(S, -1), rimOf(S, 1)], pick = ra[4][0] > rb[4][0] ? ra : rb;
  for (const [w, a] of [[4.6, 0.06], [2.6, 0.1]]) stroke(ctx, [...c.slice(3, 6).map(([x, y]) => [x + 2.2, y + 0.4]), ...pick.slice(2, 8).map(([x, y]) => [x + 0.8, y + 0.8])], `rgba(40,70,44,${a})`, w);
  paintLeaf(ctx, S, { pal: WAXY, seed: 47, ribs: 5, mid: 0.6, rise: 0.7, start: 0.1, end: 0.84, ribW: 0.8, bare: 0.01, warm: 0.4 });
  const rib = taper(c, 5.4, 0.5), n = 25;
  const [p, e] = [c[0], c[9]];
  const fadeTo = (k, text) => lgrad(ctx, p[0], p[1], e[0], e[1], [0, 0.55, 1, 1].map((v) => `rgba(${text},${v * k})`));
  polys(ctx, [rib.map(([x, y]) => [x + 0.7, y + 0.7]).filter((_, i) => i > 9 && i < n * 2 - 10)], 'rgba(18,54,46,0.32)');
  lines(ctx, [rib.slice(0, 8), rib.slice(-8)], fadeTo(1, '92,120,66'), 0.8); // りんかくは はの 面より 上の えの ところ だけ
  polys(ctx, [rib], fadeTo(1, '228,238,216'));
  const mid = (f, i0, i1) => { const o = []; for (let i = i0; i <= i1; i++) o.push([rib[i][0] + (rib[n * 2 - 1 - i][0] - rib[i][0]) * f, rib[i][1] + (rib[n * 2 - 1 - i][1] - rib[i][1]) * f]); return o; };
  const dark = rib[4][0] > rib[n * 2 - 5][0] ? 0.18 : 0.82; // 右がわは すこし くらい（ふとい えの まるみ）
  polys(ctx, [taper(mid(dark, 1, 13), 1.5, 0.2)], fadeTo(0.55, '150,180,128'));
}
// 枝わかれ: [くきの 中の x, 先の x, 先の y, 太さ]
const BROCCOLI_FORK = [[-4, -26, -24, 5], [4, 27, -23, 5], [-2.6, -13, -23, 5.6], [2.8, 14, -22, 5.6], [0, 0.8, -22, 6.2]];
function broccoliStem(ctx, tops) {
  pipe(ctx, [[0.5, 61], [-0.4, 40], [0, 20], [0, 6]], [10, 10.5, 11.5, 12.5], PALE, { foot: 0.1 });
  for (const [x0, x1, y1, w] of tops) pipe(ctx, [[x0 * 0.55, 19], [x0, 6], [(x0 + x1) / 2 + (x1 - x0) * 0.16, (5 + y1) / 2 - 1], [x1, y1]], [w * 1.1, w, w * 0.85, w * 0.9], PALE, { n: 16, foot: 0, fade: 6 });
}

const broccoli = {
  group: 'cropMustard', level: 1, similar: ['cabbage', 'rapeBlossom', 'butterburBud'],
  box: [-73, -78, 73, 66],
  draw(ctx) {
    soilShadow(ctx, -30, 30, 61.5, 3);
    BROCCOLI_LEAVES.forEach((l) => broccoliLeaf(ctx, l));
    broccoliStem(ctx, BROCCOLI_FORK);
    budClumps(ctx, CLUMPS, 401);
    broccoliFront(ctx);
  },
};

// 花 1つ: うすい レモン色の 花びら 4まいが 十字。1まいは ながい たまご形で、つけねが ほそい。[x, y, 大きさ, むき, ひらたさ, かたむき, おくか]
function broccoliFlower(ctx, x, y, r, rot, squash, tilt, far, q) {
  const [co, sn] = [Math.cos(tilt), Math.sin(tilt)];
  const at = (u, v) => { const [px, py] = [u * r, v * r * squash]; return [x + px * co - py * sn, y + px * sn + py * co]; };
  const petal = (a, l, w) => [[0.08, 0.05], [0.42, w * 0.6], [0.74, w], [0.96, w * 0.62], [1.02, 0], [0.97, -w * 0.66], [0.72, -w], [0.4, -w * 0.6], [0.08, -0.05]].map(([u, v]) => at((u * Math.cos(a) - v * Math.sin(a)) * l, (u * Math.sin(a) + v * Math.cos(a)) * l));
  const arms = [0, 1, 2, 3].map((i) => [rot + i * PI / 2 + (q() - 0.5) * 0.3, 0.94 + q() * 0.14, 0.37 + q() * 0.07]);
  ctx.beginPath();
  for (const [a, l, w] of arms) trace(ctx, petal(a, l, w), true);
  ctx.fillStyle = rgrad(ctx, x, y, r * 1.05, far ? ['#dcc540', '#ecd44e', '#f2de5c', '#f4e36a'] : ['#e2d052', '#f5e76e', '#fbf192', '#fdf6b4']);
  ctx.fill();
  ctx.strokeStyle = far ? '#c4ad3e' : '#c9b64e';
  ctx.lineWidth = 0.24;
  ctx.stroke();
  // 花びらの まんなかの すじ
  lines(ctx, arms.map(([a, l]) => [at(Math.cos(a) * 0.3 * l, Math.sin(a) * 0.3 * l), at(Math.cos(a) * 0.8 * l, Math.sin(a) * 0.8 * l)]), 'rgba(186,162,46,0.4)', 0.2);
  // おしべ: ながい 4本と みじかい 2本（ほそい 糸の 先に ちいさな 黄色い ふくろ）
  const st = [[0.6, 0.4], [1.02, 0.42], [2.12, 0.41], [2.56, 0.39], [3.9, 0.27], [5.5, 0.26]].map(([a, l]) => [a + rot, l]);
  lines(ctx, st.map(([a, l]) => [[x, y], at(Math.cos(a) * l, Math.sin(a) * l)]), '#c3cb6c', 0.26);
  lines(ctx, st.map(([a, l]) => [at(Math.cos(a) * (l - 0.03), Math.sin(a) * (l - 0.03)), at(Math.cos(a) * (l + 0.1), Math.sin(a) * (l + 0.1))]), '#e3b42e', 0.5);
  disc(ctx, x, y, r * 0.09, '#9cb452');
}
// とじた 小さな つぼみ（たまご形。うすい きみどり、ひらく まえは 先が 黄色い）
function broccoliBud(ctx, x, y, s, a, yellow) {
  const e = ell(x, y, 1.15 * s, 1.75 * s, 12, a);
  shape(ctx, e, lgrad(ctx, x - s, y - s * 1.4, x + s, y + s * 1.4, yellow ? ['#eee27e', '#cdd06a', '#9ab450'] : ['#c6d886', '#a0bc5e', '#7a9a44']), '#6d8a3c', 0.22);
}

// 2まいめ: とらずに おくと、かたまりの えだが のびて ほどけ、つぼみが ひらいて 黄色い 花に なる。くき・は・ねもとの つぼみは 1まいめと 同じ。
// ナノハナに 見えない ため: ふとい 枝わかれの くきと 大きな は、とじた ままの こい みどりの 山を 半分 のこす。ほそながい さやは 描かない。
// 花が すきまなく ならぶと 花たばや ぼうしに 見えるので、のびた うすい みどりの えだを はっきり 見せる。
// とじた 山が そのままで 花だけ べつに 立つと「べつの 花を さした」ように 見える。だから どの えだの 先にも こい みどりの つぼみの 山を のせ、
// その 山の まわりから 花が ひらいて いく ように する（小さく かたい 山 → 花の 出はじめ → 花が おおい 山、の じゅんばんが 1まいで わかる）
const BOLTS = [ // [先の x, y, 花の かず, 先の つぼみの 山の 大きさ, おく]
  [-48, -49, 5, 3.2, 0], [-32, -66, 3, 5.2, 1], [-13, -78, 6, 3.4, 1], [4, -57, 0, 7.6, 0], [21, -77, 5, 3.8, 1], [33, -57, 2, 6.2, 0], [50, -49, 5, 3.2, 0],
];
function broccoliBloom(ctx) {
  const q = seeded(431);
  soilShadow(ctx, -30, 30, 61.5, 3);
  BROCCOLI_LEAVES.forEach((l) => broccoliLeaf(ctx, l));
  broccoliStem(ctx, BROCCOLI_FORK);
  const DARK = [0, -26, 40, 26];
  budClumps(ctx, [[-10, -36, 9.4, 0], [10.5, -35, 9.2, 0]], 402, DARK);
  const sprays = BOLTS.map(([x, y, n, m, far]) => {
    const c = resample([[x * 0.4, -24], [x * 0.62 + (q() - 0.5) * 2, (y - 26) / 2], [x + (q() - 0.5) * 1.5, y + 3]], 14);
    pipe(ctx, c, [3.2, 2.6, 1.8], [[214, 230, 172], [176, 204, 126], [128, 162, 88], [84, 114, 60]], { n: 14, edgeW: 0.3 });
    return { x, y: y + 2, n, m, far, c };
  });
  budClumps(ctx, [[-27, -28, 8.8, 1], [27.5, -27, 8.4, 1], [-13.6, -23.5, 7.8, 1], [14, -22.5, 8.2, 1], [0.4, -26, 9.6, 1]], 403, DARK);
  const flowers = [], buds = [], twigs = [], tips = [];
  for (const { x, y, n, m, far, c } of sprays) {
    const spin = q() * 6;
    for (let k = 0; k < n; k++) { // 花は 山の まわりの 下の ほうから ひらく。つぼみの 山は 上の まんなかに のこり、花の 十字を かくさない
      const a = -0.35 + ((k + 0.5) / n) * (PI + 0.7) + (q() - 0.5) * 0.24;
      const d = m + 5.4 + (k % 2) * 1.6 + q() * 0.8;
      const p = [x + Math.cos(a) * d * 1.05, y + 0.6 + Math.sin(a) * d * 0.86];
      twigs.push([c[9 + Math.floor(q() * 3)], p]);
      flowers.push({ p, r: 5.6 + q() * 1.1, rot: q() * 1.5, sq: 0.62 + q() * 0.3, tilt: Math.cos(a) * 0.7, far: Math.sin(a) < 0.35 });
    }
    for (const [u, v, g] of [[-0.62, 0.3, 0.6], [0.64, 0.24, 0.56], [-0.3, -0.34, 0.62], [0.34, -0.3, 0.6], [0.02, 0.2, 0.66]]) {
      const p = [x + u * m, y - 1 + v * m, g * m];
      twigs.push([[c[10][0], c[10][1]], p]);
      tips.push(p);
    }
    for (let k = 0; k < 5; k++) { // ひらく まえの ふくらんだ つぼみ（山と 花の あいだ）
      const a = spin + 0.5 + k * 1.26, p = [x + Math.cos(a) * (m + 0.7), y - 0.4 + Math.sin(a) * (m + 0.2) * 0.85];
      twigs.push([[x, y + 1], p]);
      buds.push([p, 0.95 + q() * 0.3, a + PI / 2, k % 5 > 1 && n > 0]);
    }
  }
  lines(ctx, twigs, '#86a656', 0.9);
  lines(ctx, twigs, '#c2d88e', 0.45);
  flowers.sort((a, b) => (a.far ? 0 : 1) - (b.far ? 0 : 1) || a.p[1] - b.p[1]);
  const bloom = (f) => broccoliFlower(ctx, f.p[0], f.p[1], f.r, f.rot, f.sq, f.tilt, f.far, q);
  flowers.filter((f) => f.far).forEach(bloom);
  for (const [p, sz, a, yellow] of buds) broccoliBud(ctx, p[0], p[1], sz, a, yellow);
  // 花の まわりの 山は すこし 黄みどり（まっ黒だと 花の まんなかの 目に 見える）
  budClumps(ctx, tips, 404, [0, -62, 60, 34], 0.95, 0.42);
  flowers.filter((f) => !f.far).forEach(bloom);
  broccoliFront(ctx);
}

// ---------- ピーマン ----------
// 実は「たての ふくらみ」が 3〜4本 あつまった 角ばった 形: かたが はって、まんなかの えの まわりが くぼみ、下は ふくらみごとに
// 長さが ちがって でこぼこに おわる。まるい みどりの 玉に すると 青い トマトや リンゴ、ほそながくすると トウガラシに 見える。
// へたは 角の ある うすい ふた（ナスの ような とがった 片に しない）、えは 太く まがる。くきも えも みどり（ナスは むらさき）。
// きった 半分は 実と 同じ 大きさで 手前に おく: うすい かべ・ひろい すきま・えの がわだけに かたまる 白い たね

const LEAF_GREEN = {
  top: [[30, 74, 34], [48, 106, 44], [74, 138, 56], [106, 168, 76], [152, 200, 112]], under: [[84, 124, 72], [122, 160, 98], [158, 188, 126], [186, 208, 152], [208, 224, 178]],
  base: '150,192,104', edge: '#2c5426', rib: '#cfe3a2', rim: 'rgba(206,232,168,0.4)', lightA: '206,234,150', shadeA: '14,52,18', netA: '206,230,160',
};
const GREEN_STEM = [[190, 216, 134], [132, 176, 82], [84, 130, 52], [48, 84, 34]];

// 実は たての ふくらみを おくから 手前へ かさねる。ふくらみごとに ふちの 線を 引くと キュウリの たばに 見えるので、
// 線は 外がわの りんかくだけに して、さかいは ぼけた みぞ（かたと 下の はしで ふかく、どうの まんなかで あさい）に する。
// (x, y) = えの つけね、ang = 下の むき（0 = まっすぐ 下）、L = 長さ、W = はば、
// lobes = [よこの 位置, 半分の はば, かたの 高さ, 下の はし]（W/2・L に たいする わりあい。おく → 手前）
// bend = どうの まがり。同じ 型を 3つ ならべると はんこに 見えるので、1つずつ ふくらみの 数・はば・まがり・かたむきを かえる
function pepperFruit(ctx, x, y, ang, L, W, lobes, seed, bend = 0) {
  const q = seeded(seed);
  const h = W / 2;
  const P = (pts) => place(pts.map(([u, v, k]) => (k ? [u + bend * L * (v / L) ** 2, v, 1] : [u + bend * L * (v / L) ** 2, v])), x, y, ang);
  // むこうの かた（くぼみの おくの ふち）
  shape(ctx, P([[-h * 0.62, L * 0.09], [-h * 0.5, -L * 0.035], [-h * 0.16, -L * 0.055], [h * 0.2, -L * 0.03], [h * 0.5, -L * 0.05], [h * 0.68, L * 0.08]]), '#2c6c2e', '#1b4a1c', 0.42);
  shape(ctx, P(ell(0, L * 0.04, h * 0.6, L * 0.07, 16)), '#1c4f20');
  const parts = lobes.map(([c, w, top, end], i) => {
    const wob = 0.96 + q() * 0.08;
    const T = [[0, 0.1], [0.012, 0.44], [0.05, 0.72], [0.12, 0.92], [0.24, 1], [0.42, 1 * wob], [0.6, 0.95], [0.76, 0.89], [0.87, 0.76], [0.94, 0.56], [0.985, 0.28]];
    const lean = (t) => c * h * (1 - 0.16 * Math.max(0, t - 0.55) / 0.45 - 0.2 * Math.max(0, 0.14 - t) / 0.14); // 上と 下で まんなかへ よる
    const at = (t, v) => { let k = 0; while (k < T.length - 2 && T[k + 1][0] < t) k++; const f = clamp((t - T[k][0]) / (T[k + 1][0] - T[k][0])); return [lean(t) + v * w * h * (T[k][1] + (T[k + 1][1] - T[k][1]) * f), L * (top + (end - top) * t)]; };
    const out = P([...T.map(([t]) => at(t, -1)), at(1, 0), ...T.map(([t]) => at(t, 1)).reverse()]);
    return { c, w, top, end, at, out, i };
  });
  for (const { out } of parts) shape(ctx, out, null, '#1b4a1c', 0.9);
  parts.forEach(({ c, w, top, end, at, out, i }) => {
    const [a, b] = P([at(0.4, -1), at(0.4, 1)]);
    const side = c < -0.2 ? 0 : c > 0.2 ? 2 : 1; // 左の ふくらみほど 光が あたる
    const tone = [
      ['#3f8f3a', '#5aa648', '#46983e', '#388432', '#2a6c2c'],
      ['#2f7a30', '#4c9c40', '#3f9238', '#2f7c30', '#23652a'],
      ['#27702a', '#3a8a38', '#2f7c32', '#1f5c24', '#3b7e3a'],
    ][side];
    shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], tone), lgrad(ctx, a[0], a[1], b[0], b[1], tone), 0.3);
    // みぞ: 手前の ふくらみの わきに おちる ぼけた かげ。先に 描いた ふくらみの 中だけに おとす（紙に もれない）
    const under = parts.slice(0, i).map((p) => p.out);
    castShade(ctx, under, out, '12,50,18', 0.13, [5, 3.8, 2.7, 1.7, 0.8]);
    // 上は 光、下は かげ。下の ふちだけ 地面からの てりかえし
    const [u, d] = P([[c * h, L * top], [c * h, L * end]]);
    shape(ctx, out, lgrad(ctx, u[0], u[1], d[0], d[1], ['rgba(150,210,110,0.34)', 'rgba(150,210,110,0.06)', 'rgba(10,50,16,0)', 'rgba(10,50,16,0.12)', 'rgba(10,46,16,0.34)', 'rgba(110,170,84,0.22)']));
    // つや: ふくらみの せに そって うつる 光。とちゅうで とぎれ、ながさも はばも ふくらみごとに ちがう（ふちは ぼかす）
    const k = [1, 0.78, 0.42][side];
    const cutAt = 0.36 + q() * 0.14, low = 0.62 + q() * 0.14;
    for (const [t0, t1, s] of [[0.09 + q() * 0.03, cutAt, 1], [cutAt + 0.05, low, 0.62]]) {
      const line = P([0, 0.25, 0.5, 0.75, 1].map((f) => { const t = t0 + (t1 - t0) * f; return at(t, -0.3 - 0.2 * Math.sin(t * PI)); }));
      for (const [m, al] of [[0.44, 0.08], [0.32, 0.1], [0.21, 0.14], [0.11, 0.24]]) shape(ctx, snake(line, [0.05, 0.7, 1, 0.75, 0.05].map((z) => z * m * w * h * (s < 1 ? 0.8 : 1)), 12).outline, `rgba(246,255,232,${al * k * s})`);
    }
    // 右下の ふちの てりかえし
    if (side) { const e = P([0.5, 0.64, 0.78, 0.9].map((t) => at(t, 0.8))); for (const [z, al] of [[2, 0.1], [1.2, 0.12], [0.6, 0.12]]) shape(ctx, snake(e, [0.05, z * 0.8, z, 0.05], 10).outline, `rgba(170,214,130,${al})`); }
  });
  // へた: かたの くぼみに のる、角の ある ひくい ふた
  const cap = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.2;
    const rr = W * (i % 2 ? 0.26 : 0.3 + q() * 0.035);
    cap.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.36 + 0.5 + Math.max(0, Math.sin(a)) * (i % 2 ? 0.2 : 0.9), ...(i % 2 ? [] : [1])]);
  }
  const lid = P(cap);
  shape(ctx, lid.map(([a, b]) => [a + 0.4, b + 0.7]), 'rgba(10,40,12,0.4)');
  shape(ctx, lid, lgrad(ctx, x - W * 0.26, y - W * 0.1, x + W * 0.26, y + W * 0.1, ['#c6de90', '#94bd5c', '#68943e']), '#355c24', 0.36);
  lines(ctx, lid.filter((_, i) => i % 2 === 0).map(([a, b]) => [[x + (a - x) * 0.4, y + (b - y) * 0.4], [x + (a - x) * 0.8, y + (b - y) * 0.8]]), 'rgba(58,96,34,0.4)', 0.3);
}

// え: 太く まがって、へたの ところで ひろがる
const pepperStalk = (ctx, pts, w = 2.7) => pipe(ctx, pts, [w * 0.9, w * 0.9, w, w * 1.15, w * 1.7], GREEN_STEM, { n: 22, edgeW: 0.4 });

// は: 先が すっと のびて とがる たまごがた。つけねは ほそい え
function pepperLeaf(ctx, mid, W, shp, o = {}) {
  const u = widthOf(1, { p: 0.36, a0: 0.02, f: 1.1, s: 2.5 });
  const half = (t) => 0.62 * (1 - t) + (t < 0.13 ? 0 : W * u((t - 0.13) / 0.87));
  paintLeaf(ctx, blade(mid, half, { wave: 0.04, waves: 1.7, ...shp }), { pal: LEAF_GREEN, seed: shp.seed, bare: 0.08, ribs: 5, mid: 1.15, start: 0.18, end: 0.8, rise: 0.75, ribW: 0.5, warm: 0.3, net: 0.5, puff: 1.2, ...o });
}

// 花: 白い 花びら 6まいが つけねで つながった 小さな 星。まんなかに みじかい 青みの 灰色の おしべ
function pepperFlower(ctx, x, y, r, rot, squash, tilt) {
  const T = (pts) => pts.map(([u, v]) => { const [px, py] = [u * r, v * r * squash]; return [x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt)]; });
  const star = [];
  for (let i = 0; i < 6; i++) {
    const a = rot + (i / 6) * TAU;
    const l = 0.95 + ((i * 7) % 5) * 0.03;
    star.push([Math.cos(a - 0.52) * 0.5, Math.sin(a - 0.52) * 0.5, 1], [Math.cos(a - 0.3) * 0.78, Math.sin(a - 0.3) * 0.78], [Math.cos(a) * l, Math.sin(a) * l], [Math.cos(a + 0.3) * 0.78, Math.sin(a + 0.3) * 0.78]);
  }
  const pts = T(star).map((p, i) => (star[i][2] ? [...p, 1] : p));
  shape(ctx, pts, rgrad(ctx, x, y, r, ['#cfdcae', '#e6ecd6', '#fdfefa', '#eef1e6']), '#8d9a80', 0.3);
  // 右下の 花びらは うすい 灰みどりの かげ（白い 紙の 上でも 花びらが 見える）
  for (let i = 0; i < 6; i++) { const a = rot + (i / 6) * TAU; polys(ctx, [T([[Math.cos(a) * 0.2, Math.sin(a) * 0.2], [Math.cos(a) * 0.88, Math.sin(a) * 0.88], [Math.cos(a + 0.34) * 0.74, Math.sin(a + 0.34) * 0.74], [Math.cos(a + 0.5) * 0.46, Math.sin(a + 0.5) * 0.46]])], `rgba(120,142,104,${0.16 + 0.16 * Math.max(0, Math.cos(a - 0.8))})`); }
  lines(ctx, Array.from({ length: 6 }, (_, i) => { const a = rot + (i / 6) * TAU; return T([[Math.cos(a) * 0.3, Math.sin(a) * 0.3], [Math.cos(a) * 0.84, Math.sin(a) * 0.84]]); }), 'rgba(140,150,128,0.5)', 0.3);
  for (let i = 0; i < 6; i++) {
    const a = rot + ((i + 0.5) / 6) * TAU;
    const [p] = T([[Math.cos(a) * 0.27, Math.sin(a) * 0.27]]);
    shape(ctx, ell(p[0], p[1], r * 0.13, r * 0.085, 8, a), '#8b93ae', '#535a74', 0.2);
  }
  disc(ctx, x, y, r * 0.11, '#dfe39a', '#8f9450', 0.2);
}

// たてに きった 半分。かべは うすく、中は ひろい すきま。白い しんは えの がわから さがり、ひらたい まるい たねが びっしり つく
function pepperHalf(ctx, x, y, ang, L, W, seed) {
  const q = seeded(seed);
  const P = (pts) => place(pts, x, y, ang);
  const h = W / 2;
  const outer = [[0, 1.6], [-h * 0.34, -0.6], [-h * 0.78, -0.4], [-h * 1.0, L * 0.12], [-h * 1.04, L * 0.32], [-h * 0.98, L * 0.55], [-h * 0.9, L * 0.76], [-h * 0.68, L * 0.95], [-h * 0.34, L * 0.99], [-h * 0.06, L * 0.915], [h * 0.26, L * 1.02], [h * 0.64, L * 0.99], [h * 0.88, L * 0.82], [h * 0.98, L * 0.58], [h * 1.02, L * 0.34], [h * 0.98, L * 0.12], [h * 0.74, -0.5], [h * 0.32, -0.6]];
  const mid = [0, L * 0.5];
  const inset = (d) => outer.map(([a, b]) => { const l = Math.hypot(a - mid[0], (b - mid[1]) * 0.7) || 1; return [a - ((a - mid[0]) / l) * d, b - (((b - mid[1]) * 0.7) / l) * d * 1.2]; });
  const [a, b] = P([[-h, 0], [h, L]]);
  shape(ctx, P(outer), lgrad(ctx, a[0], a[1], b[0], b[1], ['#5aa648', '#388a36', '#246a28']), '#1b4a1c', 0.4);
  shape(ctx, P(inset(0.7)), lgrad(ctx, a[0], a[1], b[0], b[1], ['#d8eaaa', '#c2dc8c', '#aece74']));
  // 中の すきま: くぼんで いるので 左上の かべの かげが おち、右下に 光が あたる（線で かこむと ふちが 2本に 見える）
  const hollow = P(inset(2.6));
  shape(ctx, hollow, lgrad(ctx, a[0], a[1], b[0], b[1], ['#86ac54', '#a6c66e', '#c6dc94', '#dcebb4']));
  within(ctx, hollow, () => {
    for (const [z, al] of [[6, 0.1], [3.6, 0.14], [1.6, 0.18]]) shape(ctx, hollow.map(([u, v]) => [u + 0.7, v + 1]), null, `rgba(62,98,30,${al})`, z);
    // むこうの かべの たての みぞ（おもての ふくらみの さかいめ）と、そこを とおる 白い すじ
    for (const [m, k] of [[-0.32, 1], [0.36, 0.9]]) {
      const l = P([[m * h * 0.5, L * 0.2], [m * h * 1.15, L * 0.45], [m * h * 1.25, L * 0.7], [m * h * 0.5, L * 0.93]]);
      stroke(ctx, l.map(([u, v]) => [u + 0.8, v + 0.6]), 'rgba(84,120,40,0.3)', 2.4 * k);
      stroke(ctx, l, '#e6efc8', 1.5 * k);
      stroke(ctx, l.map(([u, v]) => [u - 0.35, v - 0.2]), '#f7fae8', 0.6 * k);
    }
  });
  // へたの 切り口（みどりの うすい ふたの 左右）
  shape(ctx, P([[-h * 0.52, 1.3], [-h * 0.36, -1.5], [-1.6, -2.3], [1.8, -2.3], [h * 0.36, -1.5], [h * 0.52, 1.3], [0, 2]]), '#8db556', '#355c24', 0.36);
  // えと しんは ひとつづき: えの 白っぽい しんが そのまま 下がって、たねの つく だいざに ひろがる
  const core = [[1.9, -9.2], [-0.8, -7], [-1.9, -3], [-2.1, 0.6], [-h * 0.3, 2.6], [-h * 0.5, L * 0.15], [-h * 0.47, L * 0.27], [-h * 0.25, L * 0.39], [h * 0.02, L * 0.46], [h * 0.3, L * 0.37], [h * 0.5, L * 0.25], [h * 0.48, L * 0.13], [h * 0.3, 2.6], [2.1, 0.6], [1.9, -2.6], [2.6, -5], [4.4, -6.6]];
  shape(ctx, P(core.slice(3, 14).map(([u, v]) => [u + 0.9, v + 1.2])), 'rgba(66,98,30,0.3)');
  shape(ctx, P(core), lgrad(ctx, a[0], a[1], b[0], b[1], ['#f8faE6', '#f1f3dc', '#dbe2ba']), '#b9c290', 0.26);
  for (const l of [[[1.9, -9.2], [-0.8, -7], [-1.9, -3], [-2.1, 0.8]], [[4.4, -6.6], [2.6, -5], [1.9, -2.6], [2.1, 0.8]]]) { stroke(ctx, P(l), '#3f6e2c', 1); stroke(ctx, P(l), '#7fae50', 0.6); } // えの うすい かわ
  lines(ctx, [P([[1.8, -6.6], [0.2, -3.4], [0, 1], [0.2, L * 0.14]]), P([[0.8, -6], [-0.8, -3], [-1, 1], [-1.6, L * 0.12]])], 'rgba(150,166,104,0.4)', 0.3);
  // たね: 上と まんなかに おおく、下の ほうは まばら。大きさ・むき・ひらたさを ばらばらに（そろえると トウモロコシに 見える）
  const seeds = [];
  for (let i = 0; i < 40; i++) {
    const t = Math.sqrt((i + 0.5) / 40) * (0.88 + q() * 0.24), w = i * 2.4 + q() * 0.4;
    const p = [Math.cos(w) * t * h * 0.6, L * 0.225 + Math.sin(w) * t * L * 0.215 - Math.abs(Math.cos(w)) * t * L * 0.03];
    if (p[1] < L * 0.07 || (p[1] > L * 0.3 && q() < 0.4)) continue;
    seeds.push([p, 0.9 + q() * 0.6, q() * 3, 0.45 + q() * 0.5]);
  }
  seeds.sort((m, n) => m[0][1] - n[0][1]);
  for (const [p, r, w, f] of seeds) {
    const [[u, v]] = P([p]);
    shape(ctx, ell(u + 0.3, v + 0.5, r, r * f, 9, w), 'rgba(110,112,62,0.34)');
    shape(ctx, ell(u, v, r, r * f, 10, w), '#fefbee', '#d3c99c', 0.15);
    if (f > 0.6) shape(ctx, ell(u + 0.15, v + 0.12, r * 0.42, r * f * 0.38, 8, w), 'rgba(222,212,168,0.5)');
  }
}

const bellPepper = {
  group: 'nightshade', level: 1, similar: ['eggplant', 'cucumber', 'tomato', 'chiliPepper'],
  box: [-62, -70, 64, 66],
  draw(ctx) {
    soilShadow(ctx, -26, 58, 60.5, 3.2);
    // おくの は
    pepperLeaf(ctx, [[-19, -19], [-17, -31], [-12, -43], [-12, -56]], 9.5, { up: 1, down: 0.9, seed: 61 }, { dim: 0.12 });
    pepperLeaf(ctx, [[15, -33], [21, -44], [28, -54], [30, -66]], 9, { up: 0.75, down: 1, seed: 62 }, { dim: 0.1 });
    pepperLeaf(ctx, [[-26.6, -32], [-37, -41], [-49, -45], [-61, -40]], 9.5, { up: 0.85, down: 1, seed: 63 });
    pepperLeaf(ctx, [[-7.4, 45], [-19, 39], [-33, 40], [-47, 49]], 10.5, { up: 0.85, down: 1, seed: 67 });
    // 花の え
    pipe(ctx, [[37.5, -34.4], [45, -35.2], [52, -31.5], [53.4, -25]], [1.2, 1.1, 1.1], GREEN_STEM, { n: 14, edgeW: 0.3, foot: 0 }); // つけねは えだの 中（はの ふし）に かくす
    // 実の えと よこの えだ・くき（えの つけねは くきに かくす）
    pepperFruit(ctx, -37, -8, 0.13, 36, 21.5, [[0.5, 0.5, -0.03, 0.93], [-0.5, 0.5, -0.045, 0.98], [0.06, 0.5, 0.02, 1.03]], 71, 0.08);
    pepperFruit(ctx, 32, -16, -0.17, 35, 23, [[-0.6, 0.4, -0.04, 0.92], [0.62, 0.38, -0.03, 0.96], [-0.24, 0.4, 0.015, 1.01], [0.26, 0.4, 0.01, 0.95]], 72);
    pepperFruit(ctx, 11.5, 13, 0.02, 31, 24, [[-0.52, 0.47, -0.03, 0.94], [0.54, 0.45, -0.045, 1.02], [0.06, 0.45, 0.01, 0.97]], 73, -0.05);
    pepperStalk(ctx, [[-17, -15], [-28, -21], [-36, -18], [-37, -8.2]]);
    pepperStalk(ctx, [[14, -26.4], [24, -29], [31, -25], [32, -16.6]]);
    pepperStalk(ctx, [[-6, 12], [3, 4], [9.6, 4], [11.5, 12.4]]);
    pipe(ctx, [[13, -25.6], [26, -31.2], [41, -35.4]], [2, 1.8, 1], GREEN_STEM, { n: 14, foot: 0 });
    // くき: まんなかで Yの 字に わかれる。左の えだの つけねは、右へ つづく くきで かくす
    // 左の 花の えは えだより 先に 描いて、つけねを えだの 中に かくす（上に のせて ぼかすと、花が 宙に ういて 見えた）
    pipe(ctx, [[-20.4, -20], [-20.6, -27], [-17.6, -34], [-15, -33]], [1.5, 1.2, 1.1], GREEN_STEM, { n: 16, edgeW: 0.3, foot: 0 });
    pipe(ctx, [[-6, 7], [-12, -8], [-22, -22], [-28.6, -37]], [3.8, 3, 2.4, 1], GREEN_STEM, { n: 20 });
    pipe(ctx, [[-7, 61], [-8.4, 40], [-7, 20], [-5, 4], [2, -11], [13, -26], [17.4, -41]], [5, 4.6, 4.2, 3.9, 3.1, 2.4, 1], GREEN_STEM, { n: 40, foot: 0.1 });
    // 手前の は: えだの 先に えを かさねて、えだが そのまま はの えに つづいて 見える ように する
    pepperLeaf(ctx, [[-28, -34.5], [-30, -47], [-27.5, -59], [-22.5, -70]], 10, { up: 1, down: 0.95, seed: 64 });
    pepperLeaf(ctx, [[17, -38.4], [15, -49], [9.5, -59], [2, -68]], 9, { up: 1, down: 0.85, seed: 65 });
    pepperLeaf(ctx, [[40.2, -35.4], [47, -41], [56, -45], [65, -42]], 8, { up: 1, down: 0.8, seed: 66 });
    pepperHalf(ctx, 45.5, 26, 0.2, 35, 22, 74);
    // 花: 1つは こい はの 上（白が よく 見える）、1つは りんかくの 外に はなす
    pepperFlower(ctx, -14.6, -32.6, 5.4, 0.1, 0.8, -0.3);
    pepperFlower(ctx, 53.8, -20.6, 6.4, 0.3, 0.92, 0.3);
  },
};

// ---------- オクラ ----------
// まっすぐな くき 1本。さやは はの つけねから 1つずつ、みじかい 太い えの 先に つのの ように 上を むいて 立つ（キュウリは たれさがる）。
// さやは 5本の うねが ある 細長い 形で、つけねの ちかくが いちばん 太く、先は すこし まがって とがる。
// 花は うすい レモン色で まんなかだけ こい あかむらさき。おしべの はしらは みじかく 花の 中に おさまる（ハイビスカスは 赤く、はしらが 長く つきでる）。
// はは てのひらの ように 深く きれこむ。さやの かげに かからない ように、長い えで 外へ 出す

const OKRA = [[214, 232, 160], [150, 196, 96], [108, 164, 68], [72, 124, 48], [48, 92, 36]]; // あかるい → くらい
const OKRA_STEM = [[204, 218, 142], [148, 184, 92], [100, 138, 62], [60, 92, 40]];

// さや 1本。(x, y) = つけね、ang = のびる むき、bend = 先の まがり
function okraPod(ctx, x, y, ang, L, W, bend, seed, down = 1) {
  const q = seeded(seed);
  const spine = place([[0, 0], [L * 0.3, bend * L * 0.02], [L * 0.62, bend * L * 0.05], [L * 0.86, bend * L * 0.13], [L, bend * L * 0.23]], x, y, ang);
  const prof = [0.72, 0.94, 1, 0.98, 0.93, 0.86, 0.78, 0.68, 0.57, 0.44, 0.3, 0.17, 0.05];
  const S = snake(spine, prof.map((v) => v * W), 40);
  const m = 14;
  const left = S.up[m][0] + S.up[m][1] <= S.down[m][0] + S.down[m][1];
  const [A, B] = left ? [S.up, S.down] : [S.down, S.up];
  const at = (i, f) => [A[i][0] + (B[i][0] - A[i][0]) * f, A[i][1] + (B[i][1] - A[i][1]) * f];
  const strip = (f0, f1, i0 = 0, i1 = 39) => { const a = [], b = []; for (let i = i0; i <= i1; i++) { a.push(at(i, f0)); b.push(at(i, f1)); } return [...a, ...b.reverse()]; };
  // うぶ毛: ごく みじかく、さやの 先の ほうへ ねる。ならびは ふぞろい（まっすぐ 立つ 毛を そろえると ケムシや ぬい目に 見える）
  const hair = [];
  if (down) for (let i = 3; i < 37; i++) for (const E of [A, B]) {
    if (q() < 0.4) continue;
    const f = q(), p = [E[i][0] + (E[i + 1][0] - E[i][0]) * f, E[i][1] + (E[i + 1][1] - E[i][1]) * f];
    const d = Math.hypot(E[i][0] - S.c[i][0], E[i][1] - S.c[i][1]) || 1, g = Math.hypot(E[i + 1][0] - E[i][0], E[i + 1][1] - E[i][1]) || 1;
    const l = 0.42 + q() * 0.4, m = 0.5 + q() * 0.5;
    hair.push([p, [p[0] + (((E[i][0] - S.c[i][0]) / d) * m + (E[i + 1][0] - E[i][0]) / g) * l, p[1] + (((E[i][1] - S.c[i][1]) / d) * m + (E[i + 1][1] - E[i][1]) / g) * l]]);
  }
  lines(ctx, hair, 'rgba(176,198,140,0.6)', 0.2, true);
  shape(ctx, S.outline, rgb(OKRA[2]), '#355f26', 0.42);
  // うねの 面: 光の がわから 4つ。うねの せで 明るく、みぞで 暗い
  const cuts = [0, 0.2, 0.52, 0.82, 1];
  const face = [[1, 1.7], [0.85, 2.5], [1.7, 3.2], [2.9, 3.6]];
  face.forEach(([a, b], k) => {
    const w = cuts[k + 1] - cuts[k];
    for (let j = 0; j < 4; j++) polys(ctx, [strip(cuts[k] + (w * j) / 4, cuts[k] + (w * (j + 1)) / 4 + (k === 3 && j === 3 ? 0 : 0.02))], rgb(ramp(OKRA, (a + ((b - a) * j) / 3) / 4)));
  });
  // うねの せの 光（つけねと 先で きえる）と、みぞの 線
  for (const [k, al] of [[1, 0.7], [2, 0.62], [3, 0.3]]) {
    const f = cuts[k];
    lines(ctx, [Array.from({ length: 36 }, (_, i) => at(i + 1, f + 0.03))], `rgba(236,246,196,${al})`, 0.5);
    lines(ctx, [Array.from({ length: 36 }, (_, i) => at(i + 1, f - 0.03))], 'rgba(40,84,30,0.5)', 0.42);
  }
  polys(ctx, [strip(0.93, 0.995, 1, 36)], 'rgba(170,206,120,0.5)'); // 下の ふちの てりかえし
  // つや: 明るい うねの 面に 細長く（りょうはしは 細く きえる）
  for (const [m, al] of [[0.075, 0.16], [0.04, 0.26]]) {
    const up = [], low = [];
    for (let i = 4; i <= 28; i++) { const w = m * Math.sin(((i - 4) / 24) * PI) ** 0.7; up.push(at(i, 0.36 - w)); low.push(at(i, 0.36 + w)); }
    polys(ctx, [[...up, ...low.reverse()]], `rgba(255,255,240,${al})`);
  }
  // 先は すこし きいろっぽく かれる
  const tip = S.outline[41];
  disc(ctx, tip[0], tip[1], 0.5, '#8a7a3a');
  if (down) okraCap(ctx, x, y, ang, W);
}
// つけね: えが そのまま ひろがって さやに つづく。花の ついて いた あとに、ほそい でこぼこの すじが 1本 のこる
// （花の がくは 花と いっしょに おちるので、とがりは ない。ふとい わに すると ホースの 口金に 見える）
// thick = 大きく 描く とき。えと つけねは okraStem で 1本の つづきの 形に して あるので、すじ だけ
const okraStem = (ctx, pts, W) => pipe(ctx, pts, [0.74, 0.72, 0.6, 0.48, 0.41, 0.37, 0.35].map((v) => v * W), [[206, 226, 148], [146, 188, 92], [96, 142, 60], [58, 94, 40]], { n: 24, foot: 0 });
function okraCap(ctx, x, y, ang, W, thick = false) {
  const P = (l) => place(l, x, y, ang, W);
  const [a, b] = P([[0, -0.36], [0, 0.36]]);
  const [g0, g1] = a[0] + a[1] <= b[0] + b[1] ? [a, b] : [b, a];
  const cone = [[-0.36, -0.2], [-0.28, -0.215], [-0.12, -0.29], [0.01, -0.365], [0.07, -0.2], [0.05, 0.02], [0.08, 0.2], [0.01, 0.365], [-0.12, 0.29], [-0.28, 0.215], [-0.36, 0.2]];
  if (!thick) {
    polys(ctx, [P([...cone.slice(1, 10)])], lgrad(ctx, g0[0], g0[1], g1[0], g1[1], ['#c0da88', '#96c062', '#5f9040']));
    lines(ctx, [P(cone.slice(1, 4)), P(cone.slice(7, 10))], '#3f6a2a', 0.4);
  }
  if (thick) for (const v of [-0.17, 0.05, 0.23]) lines(ctx, [P([[0.02, v], [-0.13, v * 0.86], [-0.26, v * 0.62]])], `rgba(${v < 0 ? '226,240,178' : '52,92,36'},0.4)`, 0.5); // さやの うねは つけねの 上まで つづく（とぎれると ねじの ふたに 見える）
  stroke(ctx, P(cone.slice(3, 8)), '#47762f', 0.42);
  stroke(ctx, P(cone.slice(3, 8).map(([u, v]) => [u - 0.035, v * 0.96])), 'rgba(226,240,178,0.7)', 0.35);
}

// は: ハートがたの つけねから、はばの ひろい 5つの 片が 手を ひろげた ように 出る。きれこみは はの 半分 くらいまで。
// 片は 1点に とがり、ふちの あらい ぎざぎざは 先へ いくほど 小さい（先を 四角く おわらせると、はさみで 切った ように 見える）。
// 片を ほそく とがらせて まっすぐな すじに すると、ツタや モミジ、かげでは 星に 見える。
// (x, y) = えの つく ところ、ang = まんなかの 片の むき、R = まんなかの 片の 長さ、up・down = 上下の はば、long = 長さの つぶれ（たれた は）、
// teeth = ぎざぎざの 山の ばしょ、bite = きざみの ふかさ（わかい 小さな はは 少なく あさい）
function okraLeaf(ctx, x, y, ang, R, { up = 1, down = 1, long = 1, dim = 0, seed = 1, teeth = [0.47, 0.65, 0.81], bite = 1 } = {}) {
  const q = seeded(seed);
  const lobes = [[-2.12, 0.71, 0.26], [-1.04, 0.92, 0.3], [0, 1.12, 0.34], [1.04, 0.92, 0.31], [2.12, 0.71, 0.26]].map(([a, l, w]) => [a + (q() - 0.5) * 0.14, l * (0.94 + q() * 0.12), w * (0.94 + q() * 0.12), (q() - 0.5) * 0.3]);
  const P = (list) => place(list.map((p) => [p[0] * long, p[1] * (p[1] < 0 ? up : down), ...(p[2] ? [1] : [])]), x, y, ang, R);
  // 片の 中の 点（t = つけね→先、v = よこ）。まんなかの すじは 外へ すこし まがる
  const on = ([a, l, , c], t, v) => { const b = a * (1 + 0.1 * t * t) + c * t * t * 0.6; return [Math.cos(b) * l * t - Math.sin(b) * v, Math.sin(b) * l * t + Math.cos(b) * v]; };
  const wide = (w, t) => 1.24 * w * (t < 0.4 ? 0.86 + 0.14 * Math.sin((t / 0.4) * PI / 2) : clamp((1 - t) / 0.6));
  const out = [[-0.02, 0, 1]];
  const dips = lobes.slice(1).map((L, k) => [(lobes[k][0] + L[0]) / 2, ((lobes[k][1] + L[1]) / 2) * (0.58 + q() * 0.06)]); // 片と 片の あいだの きれこみ（むき、ふかさ）
  // となりの 片に かさなる ぎざぎざは つかわない（ふちの 線が わに なる）
  const free = (k, sg) => (p) => { const d = dips[sg < 0 ? k - 1 : k]; return !d || (Math.hypot(p[0], p[1]) > d[1] * 0.8 && sg * (d[0] - Math.atan2(p[1], p[0])) > 0.05); };
  lobes.forEach((L, k) => {
    // 山は はばの ひろい 三角を 片がわに 3つ まで。谷は まるく あさい（こまかく ふかく きざむと、やぶれた はや とげの ある 星に 見える）
    // （えの わきの ふちは つけねの まるみに つづくので、さいしょの 山を はぶく）
    const edge = (sg) => teeth.slice(teeth.length > 1 && k === 2 + 2 * sg ? 1 : 0).flatMap((t) => {
      const g = t + (q() - 0.5) * 0.04, m = 0.96 + q() * 0.08, v = g - 0.085;
      const tooth = [on(L, v, sg * wide(L[2], v) * (1 - 0.08 * bite)), [...on(L, g + 0.015, sg * wide(L[2], g) * m * (1 + 0.09 * bite)), 1]];
      return free(k, sg)(tooth[1]) ? tooth.filter(free(k, sg)) : [];
    });
    if (k === 0) out.push([-0.2, -0.14], on(L, 0.42, -L[2] * 0.8));
    out.push(...edge(-1), [...on(L, 1.05, 0), 1], ...edge(1).reverse());
    if (k < 4) out.push([Math.cos(dips[k][0]) * dips[k][1], Math.sin(dips[k][0]) * dips[k][1]]); else out.push(on(L, 0.42, L[2] * 0.8), [-0.2, 0.14]);
  });
  const pts = P(out);
  const tone = [[166, 202, 110], [120, 172, 78], [84, 142, 60], [58, 112, 48]].map((c) => rgb(mix(c, [40, 84, 42], dim)));
  const [x0, y0, x1, y1] = pts.reduce((m, [a, b]) => [Math.min(m[0], a), Math.min(m[1], b), Math.max(m[2], a), Math.max(m[3], b)], [1e9, 1e9, -1e9, -1e9]);
  shape(ctx, pts, lgrad(ctx, x0 + (x1 - x0) * 0.15, y0, x1 - (x1 - x0) * 0.15, y1, tone), '#2c5426', 0.42);
  const F = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const main = [], sub = [], twig = [];
  lobes.forEach((L, k5) => {
    const axis = F.map((t) => on(L, t * 1.03, 0));
    main.push(taper(P(axis), R * 0.045, 0.12));
    const sg = P([on(L, 0.5, 0.2)])[0][1] > P([on(L, 0.5, -0.2)])[0][1] ? 1 : -1; // 下の がわは くらい
    for (const s2 of [-1, 1]) {
      const rows = [0.2, 0.36, 0.52, 0.68].map((f, i) => {
        const g = f + (s2 > 0 ? 0.05 : 0) + (q() - 0.5) * 0.05, e = Math.min(0.97, g + 0.17 + q() * 0.05), m = Math.min(wide(L[2], e) * (i ? 0.84 : k5 === 2 * s2 + 2 ? 0.34 : 0.6), L[1] * e * 0.46);
        const at = (u) => on(L, g + (e - g) * (0.7 * u + 0.3 * u * u), s2 * m * u);
        return { at, p: P([0, 0.25, 0.5, 0.75, 1].map(at)) };
      });
      rows.forEach(({ at, p }, i) => {
        // 脈と 脈の あいだの ふくらみ（なめらかな 光と かげ）
        const far = rows[i + 1] ? rows[i + 1].p : P([on(L, 0.8, 0), on(L, 0.97, s2 * L[2] * 0.12)]);
        const [m, n] = [p[2], far[Math.min(2, far.length - 1)]];
        const [c, d] = m[0] + m[1] * 1.3 > n[0] + n[1] * 1.3 ? [n, m] : [m, n];
        const k = s2 === sg ? 0.3 : 0.14;
        polys(ctx, [[...p, ...far.slice().reverse()]], lgrad(ctx, c[0], c[1], d[0], d[1], [`rgba(18,56,22,${k * 0.35})`, `rgba(222,240,170,${0.3 - k * 0.6})`, `rgba(18,56,22,${k})`]));
        sub.push(taper(p, R * 0.018, 0.1));
        if (i < 3) { const h = 0.55 + q() * 0.12, o = at(h), e2 = at(1), v = [(e2[0] - o[0]) * 0.8, (e2[1] - o[1]) * 0.8], c2 = Math.cos(0.7 * s2), s3 = Math.sin(0.7 * s2); twig.push(P([o, [o[0] + (v[0] * c2 + v[1] * s3) * 0.8, o[1] + (v[1] * c2 - v[0] * s3) * 0.8]])); }
      });
    }
  });
  lines(ctx, twig, 'rgba(216,234,164,0.5)', 0.24);
  const off = (l) => l.map(([a, b]) => [a + 0.4, b + 0.5]);
  polys(ctx, [...sub, ...main].map(off), 'rgba(18,56,22,0.26)');
  polys(ctx, sub, 'rgba(214,232,160,0.85)');
  polys(ctx, main, '#dcebac');
}

// 花: 5まいの まるい 花びらが 風車の ように かさなる 浅い カップ。axis = 花の むき
const LEMON = [[196, 178, 92], [230, 216, 138], [246, 236, 172], [252, 247, 206], [255, 253, 232]];
function okraFlower(ctx, cx, cy, L, axis, rot, seed) {
  const q = seeded(seed);
  const A = unit(axis);
  const E1 = ortho([1, 0, 0], A);
  const E2 = [A[1] * E1[2] - A[2] * E1[1], A[2] * E1[0] - A[0] * E1[2], A[0] * E1[1] - A[1] * E1[0]];
  const F = (r, h, phi, side) => {
    const [c, s] = [Math.cos(phi), Math.sin(phi)];
    const p = [0, 1, 2].map((i) => A[i] * h + (E1[i] * c + E2[i] * s) * r + (E2[i] * c - E1[i] * s) * side);
    return [cx + p[0], cy + p[1], p[2]];
  };
  const petal = (i) => {
    const phi = rot + (i / 5) * TAU + (q() - 0.5) * 0.12;
    const l = L * (0.95 + q() * 0.1);
    const half = widthOf(L * (0.47 + q() * 0.05), { p: 0.64, a0: 0.06, f: 1.1, s: 1.15 });
    const [a, b] = [q() * 6, q() * 6];
    const S = (t, v) => {
      const r = l * (0.42 * t + 0.5 * t * t);
      const h = l * (0.62 * t - 0.2 * t * t - 0.12 * t ** 4);
      const x = v * half(t);
      const e = 1 - (1 - v * v) * (1 - t ** 6);
      return F(r, h + 0.11 * x * (0.4 + t) + (x * x * 0.2) / L + e * e * L * 0.045 * Math.sin(v * 5 + t * 7 + a), phi, x);
    };
    const tone = (t, v, k, back) => {
      const c = ramp(LEMON, 0.2 + 0.74 * k + (back ? 0.12 : 0));
      const eye = clamp((0.53 - 0.07 * v * v + 0.03 * Math.sin(v * 11 + b) - t) / 0.13); // 花びらの まんなかほど 先へ のび、ふちは ぼける（まっすぐ 切ると 風車の もように 見える）
      return mix(mix(c, [226, 190, 140], 0.4 * clamp((0.57 - t) / 0.16)), ramp([[62, 6, 30], [110, 16, 48], [146, 34, 66]], 0.2 + 0.8 * k), eye);
    };
    return { S, tone };
  };
  const list = [0, 1, 2, 3, 4].map(petal);
  const put = ({ S, tone }, to = 1) => {
    skin(ctx, S, { nu: 15, nv: to > 0 ? 12 : 6, to, tone, edge: '#a89650', edgeW: 0.32, dense: 1.5, step: 2, openB: to < 1 });
    const vs = [];
    for (let k = -5; k <= 5; k++) { const v = k / 5.6; if (v < to - 0.1) vs.push(Array.from({ length: 9 }, (_, m) => S(0.46 + (0.48 - Math.abs(k % 2) * 0.08) * (m / 8), v * (1 + 0.05 * (m / 8))))); }
    lines(ctx, vs, 'rgba(176,158,80,0.36)', 0.22, true);
  };
  list.forEach((p) => put(p));
  put(list[0], 0); // さいしょの 花びらの さいごの 1まいに かさなる がわを もう いちど（ぐるりと 1まいずつ かさなり、5まいとも つけねの 赤が 見える）
  // みじかい はしら: クリーム色の おしべと、先の こい 赤の めしべ
  const o = F(0, L * 0.02, 0, 0), e = F(0, L * 0.42, 0, 0);
  pipe(ctx, [o, [(o[0] + e[0]) / 2, (o[1] + e[1]) / 2], e], [L * 0.1, L * 0.11, L * 0.08], [[250, 240, 190], [236, 214, 140], [200, 166, 90], [120, 70, 50]], { n: 10, edgeW: 0.25 });
  for (let i = 0; i < 26; i++) {
    const p = F(L * (0.07 + q() * 0.05), L * (0.12 + 0.3 * (i / 26)), i * 2.4, 0);
    shape(ctx, ell(p[0], p[1], L * 0.034, L * 0.027, 8, i), i % 3 ? '#fbf0b4' : '#e6cf7a', '#a8883c', 0.16);
  }
  for (let i = 0; i < 5; i++) { const p = F(L * 0.045, L * 0.47, i * 1.257, 0); disc(ctx, p[0], p[1], L * 0.036, '#8c1838', '#560a1e', 0.16); }
}

// つぼみ: 先の とがった たまごの 形に、ほそい 総ほう（つつの まわりの 糸の ような は）
function okraBud(ctx, x, y, ang, s) {
  const P = (pts) => place(pts, x, y, ang, s);
  const [a, b] = P([[5, -4], [5, 4]]);
  shape(ctx, P([[0, -1.6], [3, -3.1], [7, -2.7], [11.5, 0.2, 1], [7, 2.7], [3, 3.1], [0, 1.6]]), lgrad(ctx, a[0], a[1], b[0], b[1], ['#d2e49a', '#9cc264', '#6a9842']), '#3f6a2a', 0.4);
  lines(ctx, [P([[1, -0.6], [5, -1.1], [10.4, 0]]), P([[1, 1], [5, 1.4], [10, 0.5]])], 'rgba(60,100,38,0.5)', 0.35);
  for (const [t, l] of [[-0.75, 6], [-0.34, 7.4], [0.12, 6.8], [0.6, 6.6], [1, 5.4]]) polys(ctx, [P(place([[-0.6, -0.4], [l * 0.6, -0.45], [l, 0], [l * 0.6, 0.35], [-0.6, 0.4]], 0, 0, t))], '#8fb65a', '#3f6a2a', 0.26);
}

const okra = {
  group: 'cropMallow', level: 1, similar: ['cucumber', 'hibiscus', 'bellPepper', 'chiliPepper', 'broadBean'],
  box: [-79, -82, 79, 70],
  draw(ctx) {
    soilShadow(ctx, -22, 24, 61.6, 3);
    // は: 下の 2まいは さやより ずっと 大きい。長い えで 外へ 出し、さやの かげに かからない ように する。
    // 右下は たれて みじかく 見え、左は ひらいて 見える（おなじ はを 4まい ならべない）
    const petiole = (pts, w = 1) => pipe(ctx, pts, [2.6 * w, 2 * w, 1.7 * w], [[210, 214, 146], [168, 184, 100], [128, 130, 70], [74, 86, 40]], { n: 16, edgeW: 0.36 });
    petiole([[4.2, -45], [14, -52], [25, -62]], 0.6); // くきの 右の へりから（左へ つきぬけると 切り株が 出る）
    okraLeaf(ctx, 25, -62, -0.85, 13, { up: 0.9, down: 0.8, seed: 85, teeth: [0.66], bite: 0.7 });
    petiole([[1, 14], [20, 7], [39, 2]]);
    okraLeaf(ctx, 39, 2, -0.3, 27, { up: 0.82, down: 0.86, dim: 0.1, seed: 81 });
    petiole([[0, 48], [17, 40], [33, 41]]);
    okraLeaf(ctx, 33, 41, 0.12, 37, { up: 0.72, down: 0.62, long: 1.02, seed: 83 });
    petiole([[0, 44], [-18, 35], [-37, 34]]);
    okraLeaf(ctx, -37, 34, PI - 0.1, 37, { up: 0.88, down: 0.94, seed: 84 });
    // さやの え・花の え・つぼみ → くき → さや（つけねは くきに かくす）
    const peg = (pts, w = 3) => pipe(ctx, pts, [w, w, w * 1.25], OKRA_STEM, { n: 10, edgeW: 0.38 });
    peg([[0, 31], [-5, 29], [-8.8, 23]]);
    peg([[0, 16], [6, 14], [9.8, 7.4]]);
    peg([[1, -2], [-5, -4], [-9.6, -10.4]]);
    peg([[1.6, -20], [6, -22], [9.8, -28.4]], 2.3);
    peg([[2.6, -36], [0, -41], [-3, -50]], 2.2);
    okraBud(ctx, 6, -55, -0.5, 0.95);
    okraBud(ctx, 6.4, -59, -1.9, 0.8);
    pipe(ctx, [[0.6, 62], [-0.6, 42], [0.4, 20], [0.6, -4], [2, -24], [3.8, -44], [7, -61]], [5.6, 5.2, 4.7, 4, 3.1, 2.3, 1.4], OKRA_STEM, { n: 40, foot: 0.1 });
    okraBud(ctx, 6.8, -60, -1.1, 1);
    okraPod(ctx, -8.8, 23, -PI / 2 - 0.27, 46, 9.8, -1, 91);
    okraPod(ctx, 9.8, 7.4, -PI / 2 + 0.27, 45, 9.6, 1, 92);
    okraPod(ctx, -9.6, -10.4, -PI / 2 - 0.42, 34, 8.2, -0.9, 93);
    okraPod(ctx, 9.8, -28.4, -PI / 2 + 0.42, 24, 6.2, 0.9, 94);
    okraFlower(ctx, -7, -61, 18, [-0.32, -0.04, 0.94], 0.3, 95);
  },
};

// きった 口: うねが 5本なので 角の まるい ほしの 形。中は 5つの へやに 分かれ、それぞれに まるい 白い たね。ぬめりで ぬれて ひかる。
// 花びらや ヒトデに 見えない ため: ふちに みどりの かわと あつみ、中に 白い しきりと へや を 描く。T = 面の 点（まんなかから、はんけい 1）を 画面へ うつす
const starR = (a) => 0.8 + 0.2 * (0.5 + 0.5 * Math.cos(5 * a)) ** 1.5;
function okraStar(ctx, T, R, seed) {
  const q = seeded(seed);
  const odd = Math.floor(q() * 5), odd2 = (odd + 2 + Math.floor(q() * 2)) % 5; // たねが 1つだけの へや（まい回 ちがう ところ）
  const ring = (k, n = 50) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return T(Math.cos(a) * starR(a) * k, Math.sin(a) * starR(a) * k); });
  const [a, b] = [T(-0.8, -0.8), T(0.8, 0.8)];
  shape(ctx, ring(1), lgrad(ctx, a[0], a[1], b[0], b[1], ['#8fc05c', '#6ba044', '#4c8034']), '#355f26', 0.45);
  shape(ctx, ring(0.93), lgrad(ctx, a[0], a[1], b[0], b[1], ['#e8f2c4', '#d3e6a0', '#b8d480']));
  shape(ctx, ring(0.86), lgrad(ctx, a[0], a[1], b[0], b[1], ['#f2f7da', '#e4efc0', '#d0e2a2']), 'rgba(150,184,96,0.5)', 0.3);
  for (let i = 0; i < 5; i++) {
    const c = (i / 5) * TAU;
    const w = 0.92 + q() * 0.16;
    const X = (u, v) => T(Math.cos(c) * u - Math.sin(c) * v * w, Math.sin(c) * u + Math.cos(c) * v * w);
    const cell = [[0.17, 0], [0.32, -0.15], [0.52, -0.245], [0.68, -0.2], [0.755, 0], [0.68, 0.2], [0.52, 0.245], [0.32, 0.15]].map(([u, v]) => X(u, v));
    shape(ctx, cell, lgrad(ctx, a[0], a[1], b[0], b[1], ['#94b85e', '#b0cc7c', '#cfe2a0']), 'rgba(98,134,56,0.75)', 0.34);
    // たね（1つか 2つ。ならびを ふぞろいに）と、ぬめりの つや
    const flip = q() < 0.5 ? -1 : 1;
    const seeds = i === odd || i === odd2 ? [[0.47 + q() * 0.1, (q() - 0.5) * 0.12, 0.13 + q() * 0.025]] : [[0.55 + q() * 0.05, flip * (-0.085 - q() * 0.025), 0.105 + q() * 0.02], [0.42 + q() * 0.07, flip * (0.07 + q() * 0.03), 0.095 + q() * 0.02]];
    for (const [u, v, r] of seeds) {
      const [x, y] = X(u, v);
      // たまごの 形で、とがった ほうを まんなかへ むける（まんまるで ひかると 真珠に 見える）。かわいた 色で つやは つけない
      const o = T(0, 0), [dx, dy] = [Math.cos(c) , Math.sin(c)];
      const e = Array.from({ length: 16 }, (_, k) => { const m = Math.cos((k / 16) * TAU) * r * 1.2, n = Math.sin((k / 16) * TAU) * r * (0.94 + 0.2 * Math.cos((k / 16) * TAU)); const p = T(m * dx - n * dy, m * dy + n * dx); return [x + p[0] - o[0], y + p[1] - o[1]]; });
      shape(ctx, e.map(([m, n]) => [m + 0.5, n + 0.7]), 'rgba(74,104,40,0.4)');
      shape(ctx, e, lgrad(ctx, x - r * R, y - r * R, x + r * R, y + r * R, ['#fbf8e6', '#f4efd6', '#dcd6b4']), '#a3a078', 0.32);
      lines(ctx, [[e[7], e[8], e[9]]], 'rgba(150,140,96,0.8)', 0.5);
    }
    lines(ctx, [[X(0.3, -0.11), X(0.42, -0.165), X(0.54, -0.195)]], 'rgba(255,255,255,0.8)', 0.5);
  }
  // まんなかの 白い しん
  shape(ctx, Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * TAU; const r = 0.13 - 0.04 * Math.cos(5 * t); return T(Math.cos(t) * r, Math.sin(t) * r); }), '#f8faea', 'rgba(160,186,110,0.7)', 0.28);
  // ぬれた つや（左上の ふちに そって）
  lines(ctx, [Array.from({ length: 9 }, (_, i) => { const t = -2.75 + i * 0.13; return T(Math.cos(t) * starR(t) * 0.8, Math.sin(t) * starR(t) * 0.8); })], 'rgba(255,255,255,0.85)', 0.8);
}
// thick = [x, y] あつみの むき（立って いる わぎりは よこ、ねて いる わぎりは 下）
function okraSlice(ctx, cx, cy, R, rot, squash, tilt, thick, seed) {
  const T = (k) => (u, v) => {
    const [x, y] = [(u * Math.cos(rot) - v * Math.sin(rot)) * R, (u * Math.sin(rot) + v * Math.cos(rot)) * R * squash];
    return [cx + x * Math.cos(tilt) - y * Math.sin(tilt) + thick[0] * k, cy + x * Math.sin(tilt) + y * Math.cos(tilt) + thick[1] * k];
  };
  const at = (d, k = 1) => Array.from({ length: 50 }, (_, i) => { const a = (i / 50) * TAU; return T(d)(Math.cos(a) * starR(a) * k, Math.sin(a) * starR(a) * k); });
  soilShadow(ctx, cx - R * 0.7, cx + R * 0.8 + thick[0], cy + R * 0.9 + thick[1] * 0.6, 2);
  // あつみ（かわの がわ）: 下へ ずらした 形を かさねる
  for (const k of [1, 0.75, 0.5, 0.25]) shape(ctx, at(k), k === 1 ? '#4c8034' : '#5f963e', k === 1 ? '#355f26' : null, 0.45);
  okraStar(ctx, T(0), R, seed);
}
// 半分に きった さや: きり口（ほしの 形）を そのまま おくへ のばして からだに する。うねの 線は かならず ほしの かどから 出る。
// (x, y) = きり口の まんなか、R = はんけい、k = きり口の よこの つぶれ、len = へたまでの 長さ、phi = ほしの むき
function okraHalf(ctx, x, y, R, k, len, phi, seed) {
  const T = (u, v) => [x + (u * Math.cos(phi) - v * Math.sin(phi)) * R * k, y + (u * Math.sin(phi) + v * Math.cos(phi)) * R];
  const at = (b, s) => { // b = まわりの むき（-90ど = 上、0 = 手前、90ど = 下）、s = 0（きり口）〜1（へた）
    const m = (starR(b - phi) + (0.9 - starR(b - phi)) * 0.7 * s ** 3) * (1 + 0.02 * Math.sin(s * PI) - 0.08 * s ** 2 - 0.24 * s ** 7);
    return [x + s * len + Math.cos(b) * R * k * m * (1 - 0.85 * s ** 3), y - 1.2 * s * s + Math.sin(b) * R * m];
  };
  // からだの 上と 下の りんかくは、ほしの いちばん 外の かどから はじめる（ほかの ところから はじめると、かどが からだから はみだして 見える）
  const horns = [0, 1, 2, 3, 4].map((j) => ((phi + (j * TAU) / 5 + PI) % TAU) - PI);
  const top = horns.reduce((m, b) => (Math.sin(b) < Math.sin(m) ? b : m)), low = horns.reduce((m, b) => (Math.sin(b) > Math.sin(m) ? b : m));
  const N = 40, ss = [0, 0.2, 0.4, 0.6, 0.76, 0.87, 0.94, 1];
  const B = Array.from({ length: N + 1 }, (_, i) => top + (i / N) * (low - top));
  const rows = B.map((b) => ss.map((s) => at(b, s)));
  polys(ctx, B.slice(0, N).map((_, i) => [...rows[i], ...rows[i + 1].slice().reverse()]), rgb(OKRA[2]), '#355f26', 1); // りんかく（内がわは 上から ぬって かくす）
  for (let i = 0; i < N; i++) {
    // 面の むき（ほしの へりの かたむき）で 明るさを かえる
    const m = (b) => [Math.cos(b) * starR(b - phi), Math.sin(b) * starR(b - phi)];
    const [u0, u1] = [m(B[i]), m(B[i + 1])];
    const n = unit([u1[1] - u0[1], -(u1[0] - u0[0]), 0]);
    const lightness = 0.5 + 0.5 * (-n[1] * 0.78 + n[0] * 0.5);
    const c = rgb(ramp(OKRA, 0.84 - lightness * 0.6 - (starR((B[i] + B[i + 1]) / 2 - phi) - 0.88) * 1.7));
    polys(ctx, [[...rows[i], ...rows[i + 1].slice().reverse()]], c, c, 0.2); // おなじ 色の ふちで、さかいめの 白い すじを ふさぐ
  }
  for (const b of horns) { // うねの せ（かど）の 光と、わきの みぞの かげ
    if (b < top - 0.01 || b > low + 0.01) continue;
    const e = b === top ? 0.1 : b === low ? -0.1 : 0;
    lines(ctx, [ss.slice(0, 7).map((s) => at(b + e, s))], 'rgba(236,246,196,0.8)', b === low ? 0.4 : 0.7);
    if (b < low) lines(ctx, [ss.slice(0, 7).map((s) => at(b + 0.6, s))], 'rgba(34,74,26,0.45)', 0.7);
    if (!e) lines(ctx, [ss.slice(0, 7).map((s) => at(b + 0.13, s))], 'rgba(34,74,26,0.3)', 0.5);
  }
  polys(ctx, [taper([0.03, 0.3, 0.6, 0.86].map((s) => at(low - 0.3, s)), 0.9, 0.5)], 'rgba(180,212,130,0.4)'); // 下の てりかえし
  okraStem(ctx, [[x + len - 0.6, y - 1.2], [x + len + 3.6, y - 1.4], [x + len + 8, y - 1.9], [x + len + 12.6, y - 3]], R * 1.62);
  okraCap(ctx, x + len - 0.6, y - 1.2, PI - 0.03, R * 1.66, true);
  okraStar(ctx, T, R * 0.985, seed);
}
function okraCut(ctx) {
  // 上: まるごと 1本
  soilShadow(ctx, -46, 50, -16.4, 2.4);
  okraPod(ctx, 43, -31, PI - 0.02, 103, 23, -1, 191, 0);
  okraStem(ctx, [[42.4, -31], [47.6, -31.4], [53.2, -32.8], [59.4, -35.2]], 22.4);
  okraCap(ctx, 43, -31, PI - 0.02, 23, true);
  shape(ctx, ell(61.2, -35.9, 1.9, 4, 14, -0.37), '#e2ebbc', '#5a7e38', 0.4);
  // 下: きった さやと、そこから 左へ 1まいずつ たおれて いく わぎり。わぎりは きり口と おなじ 大きさに して ならべる
  // （大きさの ちがう ほしを ばらばらに ちらすと クッキーや ボタンに 見える）
  soilShadow(ctx, 14, 58, 25, 2.4);
  okraHalf(ctx, 13.5, 10.5, 13.2, 0.6, 39, 0.5, 193);
  shape(ctx, ell(67, 7, 1.9, 3.9, 14, -0.24), '#e2ebbc', '#5a7e38', 0.4);
  okraSlice(ctx, -8.5, 11.5, 14, 1.4, 0.66, PI / 2 + 0.06, [3.2, 0.4], 194);
  okraSlice(ctx, -26, 15, 14.4, 0.95, 0.82, PI / 2 + 0.2, [2.8, 0.9], 208);
  okraSlice(ctx, -45.5, 21, 15.4, -1.45, 0.95, 0.06, [1.4, 2.2], 223);
}

// ---------- エダマメ ----------
// ダイズの わかい さやが エダマメ。まっすぐ 立つ くきの ふしに、毛の はえた さやが 2〜3本ずつ かたまって つく。
// さやの 中の まめが 2つか 3つ、りんかくまで ふくらむ（カラスノエンドウの さやは ほそく 平らで、まきひげが ある。ラッカセイの さやは 土の 中）。
// はは 先の とがった たまごがたの 小さな は 3まいで 1くみ。さやを かくさない ように 上と よこの 外がわに だけ つける。
// 2まいめ（あき）は おなじ くき・おなじ さやの 場所の まま、はを おとして かわいた 茶色に する（かわる ところだけ かえる）

const POD_GREEN = { ramp: [[222, 240, 162], [178, 214, 108], [140, 186, 76], [104, 150, 56], [74, 114, 42]], line: '#4a7a2a', hair: 'rgba(168,176,112,0.8)', fuzz: 'rgba(240,248,200,0.55)', cap: ['#c4dc8c', '#8fb85a', '#648e3c'], seam: 'rgba(70,112,38,0.55)' };
const POD_DRY = { ramp: [[232, 208, 156], [204, 170, 110], [174, 136, 80], [136, 100, 56], [98, 70, 38]], line: '#694a26', hair: 'rgba(150,112,62,0.85)', fuzz: 'rgba(250,232,190,0.5)', cap: ['#c8a872', '#9c7a48', '#6e5230'], seam: 'rgba(84,56,26,0.6)' };

// さや 1本。(x, y) = つけね、ang = むき、bend = そり、n = まめの かず。open = すこし ひらいて 中の まめが 見える
function beanPod(ctx, x, y, ang, L, W, bend, n, seed, C, open = false) {
  const q = seeded(seed);
  const spine = place([[0, 0], [L * 0.25, bend * L * 0.07], [L * 0.5, bend * L * 0.1], [L * 0.76, bend * L * 0.06], [L, -bend * L * 0.07]], x, y, ang);
  const beans = Array.from({ length: n }, (_, k) => ({ t: 0.13 + ((k + 0.5) / n) * 0.72 + (q() - 0.5) * 0.03, g: 0.94 + q() * 0.14 }));
  const prof = Array.from({ length: 37 }, (_, i) => {
    const t = i / 36;
    let b = 0;
    for (const { t: c, g } of beans) b = Math.max(b, g * Math.exp(-(((t - c) / (0.265 / n)) ** 2)));
    const body = t < 0.12 ? 0.3 + (t / 0.12) * 0.3 : t > 0.84 ? Math.max(0.04, 0.6 * (1 - ((t - 0.84) / 0.16) ** 0.72)) : 0.6; // まめと まめの あいだは ゆるく くびれる（ふかく くびらせると ケムシの ふしや ラッカセイの からに 見える。ほんものは ひらたい さやが まめの ところだけ ふくらむ）
    return W * (body + 0.4 * b * (t > 0.9 ? 0.3 : 1));
  });
  const S = snake(spine, prof, 44);
  const m = 22;
  const lit = S.up[m][0] + S.up[m][1] <= S.down[m][0] + S.down[m][1];
  const [A, B] = lit ? [S.up, S.down] : [S.down, S.up];
  const at = (i, f) => [A[i][0] + (B[i][0] - A[i][0]) * f, A[i][1] + (B[i][1] - A[i][1]) * f];
  const strip = (f0, f1, i0 = 0, i1 = S.up.length - 1) => { const a = [], b = []; for (let i = i0; i <= i1; i++) { a.push(at(i, f0)); b.push(at(i, f1)); } return [...a, ...b.reverse()]; };
  const N = S.up.length - 1;
  const hair = [];
  for (let i = 2; i < N - 1; i++) for (const E of [A, B]) {
    const f = q();
    const p = [E[i][0] + (E[i + 1][0] - E[i][0]) * f, E[i][1] + (E[i + 1][1] - E[i][1]) * f];
    const d = Math.hypot(p[0] - S.c[i][0], p[1] - S.c[i][1]) || 1;
    const l = 0.4 + q() * 0.6; // ながく 太い 毛に すると ケムシに 見え、シルエットの ふくらみも うまる
    const [ux, uy] = [(p[0] - S.c[i][0]) / d, (p[1] - S.c[i][1]) / d];
    hair.push([p, [p[0] + ux * l + (q() - 0.5) * 0.9, p[1] + uy * l + (q() - 0.5) * 0.9]]);
  }
  lines(ctx, hair, C.hair, 0.22, true);
  shape(ctx, S.outline, rgb(C.ramp[2]), C.line, 0.42);
  within(ctx, S.outline, () => {
    const K = 10;
    for (let k = 0; k < K; k++) polys(ctx, [strip(k / K, (k + 1.1) / K)], rgb(ramp(C.ramp, [0.5, 0.36, 0.3, 0.34, 0.42, 0.52, 0.62, 0.74, 0.84, 0.74][k])));
    // まめの ふくらみ: 1つずつ 光と かげ。あいだの くぼみは くらい
    beans.forEach(({ t, g }) => {
      const c = at(Math.round(t * N), 0.5);
      const r = W * 0.6 * g;
      const hi = at(Math.round(t * N), 0.3);
      ctx.fillStyle = rgrad(ctx, hi[0] - r * 0.2, hi[1] - r * 0.2, r * 1.9, [`rgba(${C.ramp[0]},0.95)`, `rgba(${C.ramp[0]},0.5)`, `rgba(${C.ramp[1]},0.1)`, `rgba(${C.ramp[4]},0.0)`]);
      trace(ctx, ell(c[0], c[1], r * 1.25, r * 1.25, 20)); ctx.fill();
      const lo = at(Math.round(t * N), 0.86);
      glow(ctx, lo[0], lo[1], r * 0.8, r * 0.5, C.ramp[4].join(','), 0.32);
    });
    for (let k = 0; k <= n; k++) {
      const t = k === 0 ? 0.1 : k === n ? 0.88 : (beans[k - 1].t + beans[k].t) / 2;
      const i = Math.round(t * N);
      const a = at(i, 0.1), b = at(i, 1);
      lines(ctx, [[a, at(Math.min(N, i + 1), 0.5), b]], `rgba(${C.ramp[4]},0.07)`, W * 0.34);
      lines(ctx, [[at(i, 0.3), at(Math.min(N, i + 1), 0.6), at(i, 0.95)]], `rgba(${C.ramp[4]},0.1)`, W * 0.14);
    }
    // 表面の 毛
    const fz = [], fd = [];
    for (let k = 0; k < 44; k++) {
      const i = 2 + Math.floor(q() * (N - 5)), p = at(i, 0.08 + q() * 0.86), e = at(Math.min(N, i + 1), 0.5), o = at(i, 0.5);
      const l = 0.9 + q() * 0.7, d = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1;
      (k % 3 ? fz : fd).push([p, [p[0] + ((e[0] - o[0]) / d) * l + (q() - 0.5) * 0.7, p[1] + ((e[1] - o[1]) / d) * l + (q() - 0.5) * 0.7]]);
    }
    lines(ctx, fz, C.fuzz, 0.2, true);
    lines(ctx, fd, `rgba(${C.ramp[4]},0.3)`, 0.18, true);
  });
  // あわせめ（上の ふちに そう すじ）
  lines(ctx, [Array.from({ length: N - 3 }, (_, i) => at(i + 2, 0.1))], C.seam, 0.4);
  if (open) {
    const mouth = [];
    const [i0, i1] = [Math.round(N * 0.1), Math.round(N * 0.88)];
    for (let i = i0; i <= i1; i++) mouth.push(at(i, 0.46 - 0.33 * Math.sin(((i - i0) / (i1 - i0)) * PI) ** 0.6));
    for (let i = i1; i >= i0; i--) mouth.push(at(i, 0.46 + 0.4 * Math.sin(((i - i0) / (i1 - i0)) * PI) ** 0.6));
    shape(ctx, mouth, '#e6f0c0', C.line, 0.4);
    within(ctx, mouth, () => { lines(ctx, [mouth.slice(0, i1 - i0)], 'rgba(74,104,40,0.4)', 1.6); });
    // まめ: さやの むきに ながい ひらたい だ円（まんまるに ならべると エンドウに 見える）。下の はしは さやの ふちに かくれる
    within(ctx, mouth, () => beans.forEach(({ t }, k) => {
      const i = Math.round(t * N), c = at(i, 0.54 + (q() - 0.5) * 0.05), e = at(i + 2, 0.54);
      greenBean(ctx, c[0], c[1], W * (0.44 + q() * 0.06), W * (0.33 + q() * 0.03), Math.atan2(e[1] - c[1], e[0] - c[0]) + (k - 1) * 0.1 + (q() - 0.5) * 0.12);
    }));
    stroke(ctx, mouth.slice(i1 - i0 + 1), C.line, 0.4);
  }
  // へた: 小さな うけざらと とがった 5まいの うちの 3まい
  shape(ctx, place([[-1.4, -0.7], [0.2, -W * 0.2], [1.5, -W * 0.3], [2.7, -W * 0.36, 1], [1.9, -W * 0.12], [3, 0, 1], [1.9, W * 0.14], [2.6, W * 0.36, 1], [1.4, W * 0.3], [0.2, W * 0.2], [-1.4, 0.7]], x, y, ang), lgrad(ctx, A[3][0], A[3][1], B[3][0], B[3][1], C.cap), C.line, 0.34);
}
// さやの 中の みどりの まめ（ひらたい だ円。つやの すくない うすい きみどり）
function greenBean(ctx, x, y, rx, ry, a) {
  const e = ell(x, y, rx, ry, 18, a);
  shape(ctx, e.map(([u, v]) => [u + 0.3, v + 0.5]), 'rgba(58,92,28,0.5)');
  shape(ctx, e, rgrad(ctx, x - rx * 0.3, y - ry * 0.45, rx * 1.35, ['#eaf6b8', '#d2e896', '#b0d06c', '#86ae48', '#9cc05c']), '#5f8636', 0.34);
  glow(ctx, x - rx * 0.34, y - ry * 0.42, rx * 0.3, ry * 0.22, '255,255,236', 0.6);
}

// 小さな は 1まい: 先の とがった たまごがた。まんなかの 脈で かるく おれる
const BEAN_LEAF = { ...LEAF_GREEN, top: [[52, 100, 48], [74, 130, 58], [104, 160, 76], [138, 188, 100], [176, 212, 136]], edge: '#2f5e2a', rib: '#cfe4a4', base: '120,166,82' };
const BEAN_LEAF_OLD = { top: [[150, 112, 48], [196, 156, 68], [224, 190, 94], [240, 216, 130], [250, 236, 170]], under: [[190, 156, 84], [212, 182, 108], [228, 204, 136], [240, 222, 164], [248, 236, 194]], base: '168,140,62', edge: '#7a5c28', rib: '#f8eebc', rim: 'rgba(255,244,196,0.4)', lightA: '255,246,196', shadeA: '122,80,22', netA: '252,240,190' };
function beanLeaflet(ctx, x, y, ang, L, w, bend, seed, C = BEAN_LEAF, o = {}) {
  const mid = place([[0, 0], [L * 0.33, bend * L * 0.7], [L * 0.66, bend * L * 0.9], [L, bend * L * 0.3]], x, y, ang);
  const u = widthOf(L * w * 0.5, { p: 0.36, a0: 0, f: 0.72, s: 1.75 });
  paintLeaf(ctx, blade(mid, u, { wave: 0.03, waves: 1.4, seed, up: o.up, down: o.down }), { pal: C, seed, bare: 0, ribs: 5, mid: 0.8, start: 0.06, end: 0.76, rise: 0.7, ribW: 0.32, warm: 0.3, net: 0, puff: 0.8, dim: o.dim ?? 0, back: o.back });
}
// 3まいで 1くみ: よこの 2まいは むかいあい、まんなかの 1まいは 自分の えの 先に つく。1まいは むこうへ かたむいて ほそく 見える
function trefoil(ctx, x, y, ang, L, w3, seed, C = BEAN_LEAF, stem = OKRA_STEM) {
  const q = seeded(seed);
  const e = [x + Math.cos(ang) * L * 0.36, y + Math.sin(ang) * L * 0.36];
  pipe(ctx, [[x - Math.cos(ang), y - Math.sin(ang)], [(x + e[0]) / 2, (y + e[1]) / 2], e], [1.4, 1.2, 0.9], stem, { n: 8, edgeW: 0.3 });
  beanLeaflet(ctx, x, y, ang - 1.3 + (q() - 0.5) * 0.3, L * (0.86 + q() * 0.12), w3[0], 0.07, seed + 1, C, { up: 0.62, down: 1, dim: 0.06 });
  beanLeaflet(ctx, x, y, ang + 1.3 + (q() - 0.5) * 0.3, L * (0.86 + q() * 0.12), w3[2], -0.07, seed + 2, C, { up: 1, down: 0.9 });
  beanLeaflet(ctx, e[0], e[1], ang + (q() - 0.5) * 0.2, L * 1.06, w3[1], (q() - 0.5) * 0.14, seed + 3, C);
}

// さやの ふさ（1まいめと 2まいめで おなじ）: はの つけねの ふしに 2〜3本ずつ、1つの 点から ひろがって さがる。
// くきの 左右に 1本ずつ よこへ ならべると はしごや さかなの ほねに 見えるので、4つの ふさに まとめ、あいだに くきを 見せる。
// [ふしの x, y, [[むき, 長さ, はば, そり, まめの かず], ...（おくから）]]。むき 0 = 右、PI/2 = 下
const BEAN_CLUSTERS = [
  [-0.6, -22, [[PI - 1.2, 26, 8.6, 1, 2], [PI - 0.52, 34, 9, 1, 3]]],
  [1.4, -9, [[0.04, 32, 8.8, -0.8, 3], [1.24, 30, 8.6, -1, 3], [0.62, 37, 10, -1, 3]]],
  [-0.8, 13, [[PI - 0.14, 31, 8.6, 0.9, 2], [PI - 1.28, 30, 8.6, 0.8, 3], [PI - 0.7, 37, 9.2, 1, 3]]],
  [1.4, 30, [[1.22, 26, 8.2, -0.7, 2], [0.12, 35, 9, -1, 3], [0.68, 33, 9, -1, 2]]],
];
const BEAN_PODS = BEAN_CLUSTERS.flatMap(([x, y, list]) => list.map(([a, ...rest], i) => [x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.4 + i * 0.3, a, ...rest]));
const OPEN_POD = 4; // 1まいめで 中の まめが 見える さや
const SPLIT_PODS = [2, 9]; // 2まいめで はじけて いる さや
// くきは ねもとから 先まで 1本で ほそく なる。top = 先の 形（なつは はの えに つづき、あきは かれた ほそい 先）
const BEAN_STEM = [[0.4, 62], [0, 48], [0.8, 26], [-0.6, 13], [0.9, -3], [-0.3, -14], [1.4, -30], [1.4, -42]];
function beanStem(ctx, tone, dry) {
  pipe(ctx, [...BEAN_STEM, dry ? [0.4, -51] : [2.4, -53]], [5.4, 5, 4.5, 4, 3.4, 2.8, 2.2, 1.7, dry ? 0.4 : 1.2], tone, { n: 48, foot: 0.1 });
  // ふし（はと さやの つく ところ）の あと
  const nodes = [[0.2, 44, 2.4], [0.8, 30.5, 2.1], [-0.4, 13.5, 1.9], [0.8, -8.5, 1.5], [0.3, -21.5, 1.2], ...(dry ? [[1.4, -33, 0.9], [1.4, -41.5, 0.7]] : [[1.4, -33, 0.9]])];
  lines(ctx, nodes.map(([x, y, r]) => [[x - r, y - 0.5], [x, y + 0.5], [x + r, y - 0.5]]), rgb(tone[2]), 0.6);
  if (dry) for (const [x, y] of [[2.1, -33.6], [0.7, -42]]) shape(ctx, ell(x, y, 0.55, 0.8, 10), '#e2c894', rgb(tone[3]), 0.25); // はの おちた あと
}
function beanBranch(ctx, tone) {
  BEAN_PODS.forEach(([x, y, a]) => pipe(ctx, [[x * 0.3, y - 0.6], [x, y], [x + Math.cos(a) * 3, y + Math.sin(a) * 3]], [1.8, 1.5, 1.5], tone, { n: 8, edgeW: 0.3 }));
}
const BEAN_DRY_STEM = [[214, 186, 134], [184, 148, 96], [138, 106, 62], [92, 68, 38]];

const edamame = {
  group: 'cropLegume', level: 1, similar: ['peanut', 'vetch', 'broadBean'],
  box: [-74, -85, 77, 66],
  draw(ctx) {
    soilShadow(ctx, -24, 26, 61.6, 3);
    const petiole = (pts) => pipe(ctx, pts, [2, 1.7, 1.5], OKRA_STEM, { n: 14, edgeW: 0.34 });
    petiole([[0, -21], [-15, -33], [-29, -41]]);
    petiole([[1, -8], [17, -25], [31, -35]]);
    beanStem(ctx, OKRA_STEM);
    trefoil(ctx, -29, -41, PI + 0.3, 28, [0.8, 0.74, 0.62], 301);
    trefoil(ctx, 31, -35, -0.2, 28, [0.76, 0.74, 0.7], 311);
    trefoil(ctx, 2.4, -53, -PI / 2 + 0.06, 21, [0.7, 0.68, 0.66], 321);
    beanBranch(ctx, OKRA_STEM);
    BEAN_PODS.forEach(([x, y, a, L, W, b, n], k) => beanPod(ctx, x + Math.cos(a) * 3, y + Math.sin(a) * 3, a, L * (k === OPEN_POD ? 1.08 : 1), W * (k === OPEN_POD ? 1.22 : 1), b, n, 401 + k, POD_GREEN, k === OPEN_POD)); // ひらいた さやは すこし 大きく（中の まめが 小さな 絵でも 見える）
  },
};

// はじけた さや: 2まいの うすい からが つけねで つながった まま、先から Vの 字に ひらく。1まいずつ すこし ねじれ、
// うちがわ（うすい クリーム色。まめの あった くぼみ）が つけねから 先まで 見えて、そとがわの 茶色は へりが 裏がえる ところ だけに 見える。
// 色を とちゅうで きりかえると えんぴつや くちべにに 見えるので、よこに 切る 線は 引かない
function splitPod(ctx, x, y, ang, L, W, seed, wide) { // wide = ひらきぐあい（1 = すっかり ひらいて いる）
  const q = seeded(seed);
  [[-1, 0.34 * wide], [1, 0.3 * wide]].forEach(([sg, spread], k) => {
    const spine = place([[0, 0], [L * 0.24, sg * L * spread * 0.34], [L * 0.5, sg * L * spread * 0.86], [L * 0.76, sg * L * spread * 1.2], [L * (0.98 - k * 0.05), sg * L * spread * 1.22]], x, y, ang);
    const S = snake(spine, [0.24, 0.5, 0.74, 0.64, 0.78, 0.64, 0.74, 0.56, 0.32, 0.03].map((v) => v * W), 36);
    const N = S.up.length - 1;
    const [A, B] = sg < 0 ? [S.up, S.down] : [S.down, S.up]; // A = そとがわの へり
    const at = (i, f) => [A[i][0] + (B[i][0] - A[i][0]) * f, A[i][1] + (B[i][1] - A[i][1]) * f];
    const [a, b] = [at(14, 0), at(14, 1)];
    shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], ['#f4e8c6', '#ead8a8', '#cdb078']), POD_DRY.line, 0.42);
    // まめの あった くぼみ（3つ。ふちが あかるく、中は かげ）
    [0.25, 0.5, 0.74].forEach((t, j) => {
      const i = Math.round(t * N), c = at(i, 0.58), e = at(i + 1, 0.58), h = Math.atan2(e[1] - c[1], e[0] - c[0]);
      const r = W * (0.34 - j * 0.02);
      shape(ctx, ell(c[0], c[1], r * 1.25, r * 0.74, 16, h), lgrad(ctx, c[0] - r * 0.6, c[1] - r * 0.7, c[0] + r * 0.6, c[1] + r * 0.7, ['rgba(128,92,48,0.7)', 'rgba(176,138,84,0.45)', 'rgba(250,240,212,0.5)']));
    });
    lines(ctx, [Array.from({ length: N - 5 }, (_, i) => at(i + 3, 0.93))], 'rgba(255,248,222,0.85)', 0.45); // うすい からの ふち
    // からに まだ のこって いる まめ。2まいの からは もとは 1本の さやなので、右と 左で おなじ くぼみに 入れず、あわせて 3つまで（からっぽだと はねや くちばしに 見える。まめが ならんで いれば さやだと わかる）。
    // 裏がえった へりより 先に 描き、かげも つけて、くぼみに はまって 見える ように する
    const left = (wide === 1 ? [[0.5], [0.26, 0.73]] : [[0.5], [0.27, 0.72]])[k].map((j) => [...at(Math.round(j * N), 0.55), W * (0.33 - j * 0.04 + q() * 0.02)]);
    within(ctx, S.outline, () => left.forEach(([u, v, r]) => glow(ctx, u + r * 0.24, v + r * 0.3, r * 1.5, r * 1.4, '84,56,24', 0.6)));
    for (const [u, v, r] of left) yellowBean(ctx, u, v, r, 0.4 + ang, false);
    // 裏がえった へり: 先へ いくほど ひろく（ねじれ）
    const roll = [], F = (i) => 0.1 + 0.16 * Math.sin((i / N) * PI) ** 2 + 0.3 * clamp((i / N - 0.6) / 0.36) ** 1.4;
    for (let i = 1; i <= N; i++) roll.push(at(i, 0));
    for (let i = N; i >= 1; i--) roll.push(at(i, F(i)));
    lines(ctx, [Array.from({ length: N - 2 }, (_, i) => at(i + 2, F(i + 2) + 0.05))], 'rgba(96,66,30,0.3)', 0.9, true);
    shape(ctx, roll, lgrad(ctx, a[0], a[1], b[0], b[1], sg < 0 ? ['#d8b87e', '#b8925a', '#96703e'] : ['#8e6a3a', '#b08a52', '#c8a468']), POD_DRY.line, 0.3);
    const hair = [];
    for (let j = 0; j < 26; j++) { const i = 3 + Math.floor(q() * (N - 5)), p = at(i, 0), c = S.c[i], d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, l = 0.4 + q() * 0.6; hair.push([p, [p[0] + ((p[0] - c[0]) / d) * l + (q() - 0.5) * 0.7, p[1] + ((p[1] - c[1]) / d) * l + (q() - 0.5) * 0.7]]); }
    lines(ctx, hair, POD_DRY.hair, 0.22, true);
  });
  shape(ctx, place([[-1.4, -0.7], [0.4, -W * 0.22], [2.4, -W * 0.28, 1], [2, 0], [2.4, W * 0.28, 1], [0.4, W * 0.22], [-1.4, 0.7]], x, y, ang), POD_DRY.cap[1], POD_DRY.line, 0.34);
}
// かわいた まめ（ダイズ）: まるくて つるつる、うすい きいろ。へそ（さやに ついて いた あと）が ある
function yellowBean(ctx, x, y, r, a, eye = true) {
  const e = ell(x, y, r * 1.06, r * 0.96, 22, a);
  shape(ctx, e, rgrad(ctx, x - r * 0.36, y - r * 0.44, r * 1.75, ['#fcf3d0', '#f3e2a8', '#e8cf86', '#caa860', '#dcc084']), '#94733a', 0.36);
  if (eye) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    shape(ctx, ell(x + c * r * 0.5 - s * r * 0.1, y + s * r * 0.5 + c * r * 0.1, r * 0.1, r * 0.3, 14, a), '#c8a468', '#a07c44', 0.24);
  }
  glow(ctx, x - r * 0.36, y - r * 0.44, r * 0.3, r * 0.24, '255,253,240', 0.85);
}

const FALLEN = [[24, 60.4, 3.9, 0.4], [34.6, 56.8, 4.1, 2.2], [36.4, 64, 4, 5.2], [46.4, 60.2, 4.2, 1.2], [56.4, 56.6, 3.9, 3.6], [58.6, 63.6, 4.1, 0.2], [-28, 61.6, 4, 2.9]];
function edamameAutumn(ctx) {
  soilShadow(ctx, -34, 66, 62.4, 4.2);
  pipe(ctx, [[0, -21], [-15, -33], [-29, -41]], [2, 1.7, 1.5], BEAN_DRY_STEM, { n: 14, edgeW: 0.34 });
  beanStem(ctx, BEAN_DRY_STEM, true);
  trefoil(ctx, -29, -41, PI + 0.3, 28, [0.8, 0.74, 0.62], 301, BEAN_LEAF_OLD, BEAN_DRY_STEM); // さいごに のこった きいろい は
  beanBranch(ctx, BEAN_DRY_STEM);
  BEAN_PODS.forEach(([x, y, a, L, W, b, n], k) => {
    const [px, py] = [x + Math.cos(a) * 3, y + Math.sin(a) * 3];
    if (!SPLIT_PODS.includes(k)) beanPod(ctx, px, py, a, L, W, b, n, 401 + k, POD_DRY);
  });
  // はじけた さやは いちばん 手前に（ひらいた うちがわを ほかの さやで かくさない）
  SPLIT_PODS.forEach((k, i) => { const [x, y, a, L, W] = BEAN_PODS[k]; splitPod(ctx, x + Math.cos(a) * 3, y + Math.sin(a) * 3, a - [0.26, 0.12][i], L * 1.06, W * 1.05, 501 + k, [1, 0.66][i]); });
  for (const [x, y, r, a] of FALLEN) { shape(ctx, ell(x + 1.2, y + r * 0.72, r * 1.1, r * 0.34, 18), 'rgba(80,60,34,0.28)'); yellowBean(ctx, x, y, r, a); }
}

export const SPECIES = { cabbage, broccoli, bellPepper, okra, edamame };
export const MARK_POINTS = {
  cabbage: [[-21, -33], [-73, 11], [48, 22.7], [71, -2]],
  broccoli: [[40, -38], [19, -11.6], [-64, -14], null],
  bellPepper: [[-47, 8], [-38.6, -14], [51, 33], [59.6, -20.6]],
  okra: [[28.5, -26.5], [-24, -62], null, [70, 44]],
  edamame: [[-33, 17.5], [30, 9], [64, -43], null],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
broccoli.alt = {
  box: [-73, -82, 73, 66],
  draw: broccoliBloom,
  marks: [[1, 18.6, -11], [2, -66, 20], [3, 62, -37]],
};
okra.alt = {
  box: [-63, -45, 68, 40],
  draw: okraCut,
  marks: [[2, -59.4, 17]],
};
edamame.alt = {
  box: [-74, -85, 77, 66],
  draw: edamameAutumn,
  marks: [[1, -27, 13.5], [3, 59, 56.4]],
};
