// catalog/animal29.js — どうぶつの ずかん画: オコジョ・ニホンイタチ（v0.61.0 で 写真と くらべて はじめから 描きなおした 2種）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - 前の 絵は 2種とも「たるに 太い あし」の 同じ 横向きで、色しか ちがわなかった。どうを 細い くだに、あしを みじかく し、
//   オコジョは 立つ、イタチは せなかを まげて 石を おりる、と しせいから 分けた
// - 写真は 比・もよう・色を たしかめる ためだけに 使い、りんかくは なぞって いない
// - からだを ふくらませて 光を あてる 部品（relief など）は animal21.js と 同じ 考え。あちらは 外へ 出して いないので、
//   ここに 写して「白い 毛の ふち（rim）」と「かげの 下限（floor）」を 足した

import {
  ell, shape, stroke, disc, rgrad, lgrad, seeded, snake, within,
} from '../draw.js';

// ---------- 部品（animal21.js から） ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const css = (r, g, b, a = 1) => `rgba(${Math.round(clamp(r, 0, 255))},${Math.round(clamp(g, 0, 255))},${Math.round(clamp(b, 0, 255))},${a})`;

// 形の 計算は なんど 描いても 同じなので、1かいめに 計算して おぼえて おく（ずかんは 同じ 絵を 小さい 絵・影・詳細で なんども 描く）
const kept = {};
const once = (key, make) => (kept[key] ??= make());

// trace と 同じ まがりかたで、点を こまかく した りんかく（ぬる 形と 計算の 形を そろえる ため）
function dense(pts, n = 7, closed = true) {
  const m = pts.length;
  const tan = pts.map((p, i) => {
    if (p[2]) return [0, 0];
    const a = pts[closed ? (i - 1 + m) % m : Math.max(0, i - 1)];
    const b = pts[closed ? (i + 1) % m : Math.min(m - 1, i + 1)];
    return [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
  });
  const out = [];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [p, q, s, e] = [pts[i], pts[(i + 1) % m], tan[i], tan[(i + 1) % m]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const h = t * t * (3 - 2 * t);
      out.push([
        p[0] + (q[0] - p[0]) * h + s[0] * t * (1 - t) * (1 - t) - e[0] * t * t * (1 - t),
        p[1] + (q[1] - p[1]) * h + s[1] * t * (1 - t) * (1 - t) - e[1] * t * t * (1 - t),
      ]);
    }
  }
  if (!closed) out.push(pts[m - 1]);
  return out;
}
// からだを ふくらませて 光を あてる。いちばん 大事な 部品:
//  1. りんかくの 中を、まくを ふくらませる ように もり上げる（ふちは 低く、まんなかほど 高い。細い あしは 円い ぼうに なる）
//  2. over = 手前に かさなる 部分（うで など）。root の ところでは 高さを からだに とけこませ、つなぎめを 出さない
//  3. bumps = 筋肉の もり上がり、folds = 片がわだけ 高く なる ひだ（ももと おなかの さかい など）
//  4. 高さの かたむきから 明るさを 出し、まわりより ひくい ところ（うでの かげ・しわ）を くらく する
//  5. 色（paint）に 明るさを かけて、よこ 1れつずつの グラデーションとして おぼえる（1点ずつ ぬるより ずっと はやく、だんも 見えない）
function relief(o) {
  const st = o.step ?? 1;
  const forms = [o.base, ...(o.over ?? []).map((v) => v.pts)].map((p) => dense(p));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const P of forms) for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 -= 2; y0 -= 2;
  const nx = Math.ceil((x1 + 2 - x0) / st) + 1;
  const ny = Math.ceil((y1 + 2 - y0) / st) + 1;
  const N = nx * ny;
  // りんかくの 中の マス（よこ 1れつずつ ふちと まじわる ところを しらべる）
  const maskOf = (P) => {
    const m = new Uint8Array(N);
    for (let j = 0; j < ny; j++) {
      const y = y0 + j * st + 0.0007;
      const xs = [];
      for (let i = 0, k = P.length - 1; i < P.length; k = i++) {
        if ((P[i][1] > y) !== (P[k][1] > y)) xs.push(P[i][0] + ((y - P[i][1]) / (P[k][1] - P[i][1])) * (P[k][0] - P[i][0]));
      }
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2) {
        for (let i = Math.max(0, Math.ceil((xs[q] - x0) / st)); i < nx && x0 + i * st < xs[q + 1]; i++) m[j * nx + i] = 1;
      }
    }
    return m;
  };
  // まくを ふくらませる（まわりの 4つの 平均より すこし 高く する ことを くりかえす）。
  // さきに 2ばい あらい マスで おおまかに ふくらませ、細かい マスでは 仕上げだけ する（はじめから 細かく くりかえすと、ここだけで 半分の 時間が かかる）
  const press = (m, u, w, add, times, over) => {
    const cells = [];
    for (let c = 0; c < m.length; c++) if (m[c]) cells.push(c);
    const n = cells.length;
    for (let it = 0; it < times; it++) {
      for (let q = 0; q < n; q++) {
        const c = cells[it % 2 ? n - 1 - q : q];
        u[c] += over * ((u[c - 1] + u[c + 1] + u[c - w] + u[c + w]) * 0.25 + add - u[c]);
      }
    }
  };
  const puff = (m, k = 1) => {
    const w = (nx >> 1) + 2;
    const h = (ny >> 1) + 2;
    const m2 = new Uint8Array(w * h);
    const u2 = new Float32Array(w * h);
    for (let j = 1; 2 * j < ny; j++) for (let i = 1; 2 * i < nx; i++) m2[j * w + i] = m[2 * j * nx + 2 * i];
    press(m2, u2, w, st * st * 2, o.puffs ?? 16, 1.8);
    const u = new Float32Array(N);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const c = j * nx + i;
        if (!m[c]) continue;
        const a = (j >> 1) * w + (i >> 1);
        const [p, q] = [a + (i & 1), a + (j & 1) * w];
        u[c] = (u2[a] + u2[p] + u2[q] + u2[q + (i & 1)]) * 0.25;
      }
    }
    press(m, u, nx, st * st * 0.5, 5, 1.2);
    for (let c = 0; c < N; c++) if (m[c]) u[c] = (Math.sqrt(Math.max(0, u[c]) + 1.4) - 1.18) * k;
    return u;
  };
  const near = (px, py, r, fn) => { // (px, py) の まわりの マスだけ
    for (let j = Math.max(0, Math.floor((py - r - y0) / st)); j <= Math.min(ny - 1, (py + r - y0) / st); j++) {
      for (let i = Math.max(0, Math.floor((px - r - x0) / st)); i <= Math.min(nx - 1, (px + r - x0) / st); i++) fn(j * nx + i, x0 + i * st, y0 + j * st);
    }
  };
  // 折れ線 L から r より 近い マスに fn(マス, きょり, 線の 右(+)か 左(-)か, 線の どこ 0〜1)。線の 1本ずつの まわりだけ しらべる
  const [nearD, nearS, nearT] = [new Float32Array(N), new Int8Array(N), new Float32Array(N)];
  const lineBox = (L, r, m, fn) => { // m ＝ 計算する マス（からだの 外は とばす）
    const seen = [];
    const n = L.length - 1;
    for (let k = 0; k < n; k++) {
      const ax = L[k][0];
      const ay = L[k][1];
      const ex = L[k + 1][0] - ax;
      const ey = L[k + 1][1] - ay;
      const l2 = ex * ex + ey * ey || 1;
      const i1 = Math.min(nx - 1, (Math.max(ax, ax + ex) + r - x0) / st);
      const j1 = Math.min(ny - 1, (Math.max(ay, ay + ey) + r - y0) / st);
      const i0 = Math.max(0, Math.floor((Math.min(ax, ax + ex) - r - x0) / st));
      for (let j = Math.max(0, Math.floor((Math.min(ay, ay + ey) - r - y0) / st)); j <= j1; j++) {
        const y = y0 + j * st - ay;
        for (let i = i0; i <= i1; i++) {
          const c = j * nx + i;
          if (!m[c]) continue;
          const x = x0 + i * st - ax;
          let t = (x * ex + y * ey) / l2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const dx = x - ex * t;
          const dy = y - ey * t;
          const d = dx * dx + dy * dy + 1e-6;
          if (d > r * r) continue;
          if (!nearD[c]) seen.push(c);
          else if (d >= nearD[c]) continue;
          nearD[c] = d;
          nearS[c] = ex * dy - ey * dx >= 0 ? 1 : -1;
          nearT[c] = (k + t) / n;
        }
      }
    }
    for (let q = 0; q < seen.length; q++) { const c = seen[q]; fn(c, Math.sqrt(nearD[c]), nearS[c], nearT[c]); nearD[c] = 0; }
  };
  const mask = maskOf(forms[0]);
  const H = puff(mask, o.k ?? 1);
  const lay = new Uint8Array(N); // どの 部分が いちばん 手前か（色を 部分ごとに ぬる ため）
  const carve = (list, dst, m) => {
    for (const b of list ?? []) {
      if (b.L) { // ひだ: 線の 片がわが h だけ 高く、はなれると もとに もどる
        const L = dense(b.L, 3, false);
        lineBox(L, b.w * 2.1, m, (c, d, side, at) => {
          const end = b.open ? 1 : smooth(at * 5) * smooth((1 - at) * 5);
          const s = side * (b.side ?? 1);
          const e = b.step ?? 1.6;
          const f = b.groove ? -Math.exp(-((d / b.w) ** 2)) : Math.exp(-((d / b.w) ** 1.6)) * smooth((s * d) / (2 * e) + 0.5);
          dst[c] += b.h * end * f;
        });
      } else {
        const [cx, cy, rx, ry, rot = 0] = b.e;
        const [co, si] = [Math.cos(rot), Math.sin(rot)];
        near(cx, cy, Math.max(rx, ry) * 1.9, (c, x, y) => {
          if (!m[c]) return;
          const u = ((x - cx) * co + (y - cy) * si) / rx;
          const v = ((y - cy) * co - (x - cx) * si) / ry;
          const q = u * u + v * v;
          if (q < 4) dst[c] += b.h * Math.exp(-q * 1.3); // とおくは ほぼ 0 なので 計算しない
        });
      }
    }
  };
  carve(o.relief, H, mask);
  (o.over ?? []).forEach((v, q) => {
    const m = maskOf(forms[q + 1]);
    const z = puff(m, v.k ?? 1);
    carve(v.relief, z, m);
    const [ax, ay, bx, by] = v.root ?? [0, 0, 0, 0];
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    for (let c = 0; c < N; c++) {
      if (!m[c]) continue;
      const x = x0 + (c % nx) * st;
      const y = y0 + Math.floor(c / nx) * st;
      const w = l2 ? smooth(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2) : 1;
      if (v.rise != null) H[c] += (v.rise + z[c] * (v.k2 ?? 0.45)) * w; // からだの 中の 大きな 筋肉（もも）: いまの 高さに のせる
      else if (mask[c]) H[c] = mix(H[c] + z[c] * (v.sink ?? 0.35), Math.max(H[c], v.lift + z[c]), w);
      else H[c] = v.lift * (v.out ?? 0.5) + z[c]; // out: 1 ＝ からだの 外へ 出ても 高さが かわらない（あしの とちゅうに 線を 出さない）
      mask[c] = 1;
      if (w > 0.5) lay[c] = q + 1;
    }
  });
  // 色: base の 色に、やわらかい ふちの だ円・線を 順に かさねる
  const col = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  for (let k = 0; k < 3; k++) col[k].fill(o.color[k]);
  const lit = new Float32Array(N).fill(1); // ぬれた つや（鼻など）用の 強さ
  for (const p of o.paint ?? []) {
    const put = (c, a) => {
      if (!mask[c] || (p.on != null && lay[c] !== p.on) || a <= 0) return;
      for (let k = 0; k < 3; k++) col[k][c] = mix(col[k][c], p.c[k], a);
      if (p.wet) lit[c] = mix(lit[c], p.wet, a);
    };
    const soft = p.soft ?? 0.5;
    if (p.L) {
      const L = dense(p.L, 3, false);
      const W = p.w;
      const wide = Math.max(...(Array.isArray(W) ? W : [W]));
      lineBox(L, wide * (1 + soft), mask, (c, d, side, at) => {
        const w = Array.isArray(W) ? mix(W[Math.floor(at * (W.length - 1) * 0.9999)], W[Math.min(W.length - 1, Math.floor(at * (W.length - 1) * 0.9999) + 1)], (at * (W.length - 1)) % 1) : W;
        put(c, (p.a ?? 1) * smooth((1 + soft - d / Math.max(0.01, w)) / (2 * soft)));
      });
    } else {
      const [cx, cy, rx, ry, rot = 0] = p.e;
      const [co, si, far2] = [Math.cos(rot), Math.sin(rot), (1 + soft) * (1 + soft)];
      near(cx, cy, Math.max(rx, ry) * (1 + soft), (c, x, y) => {
        const u = ((x - cx) * co + (y - cy) * si) / rx;
        const v = ((y - cy) * co - (x - cx) * si) / ry;
        const q = u * u + v * v;
        if (q < far2) put(c, (p.a ?? 1) * smooth((1 + soft - Math.sqrt(q)) / (2 * soft)));
      });
    }
  }
  // まわりより ひくい ところを さがす ため、ひろく ぼかした 高さ
  const blur = (src, r) => {
    const t = new Float32Array(N);
    const out = new Float32Array(N);
    const n = 2 * r + 1;
    for (let j = 0; j < ny; j++) {
      let s = 0;
      for (let i = -r; i < nx; i++) { s += (i + r < nx ? src[j * nx + i + r] : 0) - (i - r - 1 >= 0 ? src[j * nx + i - r - 1] : 0); if (i >= 0) t[j * nx + i] = s / n; }
    }
    for (let i = 0; i < nx; i++) {
      let s = 0;
      for (let j = -r; j < ny; j++) { s += (j + r < ny ? t[(j + r) * nx + i] : 0) - (j - r - 1 >= 0 ? t[(j - r - 1) * nx + i] : 0); if (j >= 0) out[j * nx + i] = s / n; }
    }
    return out;
  };
  const wide = blur(blur(H, o.far ?? 3), o.far ?? 3);
  // ふちの 外を となりの 高さで うめる（ふちの ところで ぎざぎざの 明るさに ならない）
  const S = blur(H, 1);
  const [lx, ly, lz] = o.light ?? [-0.46, -0.66, 0.6];
  const dim = o.dim ?? 1;
  const [kd, ka, warm] = [o.contrast ?? 0.62, o.ao ?? 0.075, o.warm ?? [1.02, 1, 0.95]];
  const cool = o.cool ?? [0.86, 0.9, 1.04]; // かげの 色みは すこし 青く
  const shade = new Float32Array(N);
  for (let j = 1; j < ny - 1; j++) {
    for (let i = 1; i < nx - 1; i++) {
      const c = j * nx + i;
      if (!mask[c]) continue;
      let gx = (S[c + 1] - S[c - 1]) / (2 * st);
      let gy = (S[c + nx] - S[c - nx]) / (2 * st);
      const g = Math.sqrt(gx * gx + gy * gy);
      if (g > 1.6) { gx *= 1.6 / g; gy *= 1.6 / g; }
      const l = Math.sqrt(gx * gx + gy * gy + 1);
      const d = (-gx * lx - gy * ly + lz) / l;
      const ao = clamp(1 - Math.max(0, wide[c] - H[c]) * ka, 0.42, 1);
      shade[c] = (1 - kd + kd * 1.42 * clamp(d * 0.62 + 0.38)) * ao * dim;
      if (o.floor && shade[c] < o.floor + 0.2) { const t = Math.max(0, shade[c] - o.floor + 0.2) / 0.4; shade[c] = o.floor + 0.2 * t * t; } // 白い 毛の かげは 黒く しずまない
      if (lit[c] !== 1) shade[c] *= 1 + (lit[c] - 1) * smooth((d - 0.72) / 0.26);
    }
  }
  // 明るさを かけた さいごの 色（かげは 青く、日なたは あたたかく）
  for (let c = 0; c < N; c++) {
    if (!shade[c]) continue;
    const t = clamp((shade[c] - 0.45) / 0.6);
    for (let k = 0; k < 3; k++) col[k][c] *= shade[c] * mix(cool[k], warm[k], t);
  }
  // rim: 白い 毛の りんかくを、はい色の 線では なく うすい 青い かげで まわりの 白から うかせる（ふちほど 低い ことを 使う）
  if (o.rim) {
    for (let c = 0; c < N; c++) {
      if (!shade[c]) continue;
      const t = Math.exp(-((H[c] / o.rim.h) ** 2)) * o.rim.a;
      for (let k = 0; k < 3; k++) col[k][c] = mix(col[k][c], o.rim.c[k], t);
    }
  }
  // (x, y) の 色を rgb に 入れる（からだの 外なら false）
  const rgb = [0, 0, 0];
  const at = (x, y) => {
    const i = clamp((x - x0) / st, 0, nx - 1.001);
    const j = clamp((y - y0) / st, 0, ny - 1.001);
    const i0 = Math.floor(i);
    const j0 = Math.floor(j);
    let w = 0;
    rgb[0] = rgb[1] = rgb[2] = 0;
    for (let n = 0; n < 4; n++) {
      const c = (j0 + (n >> 1)) * nx + i0 + (n & 1);
      if (!shade[c]) continue;
      const q = (n & 1 ? i - i0 : 1 - i + i0) * (n >> 1 ? j - j0 : 1 - j + j0);
      for (let k = 0; k < 3; k++) rgb[k] += col[k][c] * q;
      w += q;
    }
    if (w < 0.02) return false;
    for (let k = 0; k < 3; k++) rgb[k] /= w;
    return true;
  };
  // よこ 1れつの グラデーション（色が まっすぐ かわる ところの 点は はぶく）
  const rh = o.row ?? 0.6;
  const rows = [];
  const tol = o.tol ?? 2.2;
  const run = new Float32Array(nx * 3); // いまの れつの 色
  const flush = (y, a, b) => { // a〜b ばんめの マスを 1本の グラデーションに
    if (b - a < 1) return;
    const stops = [];
    const put = (i) => stops.push([(i - a) / (b - a), `rgb(${(run[i * 3] + 0.5) | 0},${(run[i * 3 + 1] + 0.5) | 0},${(run[i * 3 + 2] + 0.5) | 0})`]);
    put(a);
    let from = a;
    for (let e = a + 2; e <= b; e++) {
      let ok = e - from < 11;
      for (let k = from + 1; ok && k < e; k++) {
        const t = (k - from) / (e - from);
        for (let q = 0; q < 3; q++) if (Math.abs(run[from * 3 + q] + (run[e * 3 + q] - run[from * 3 + q]) * t - run[k * 3 + q]) > tol) { ok = false; break; }
      }
      if (!ok) { from = e - 1; put(from); }
    }
    put(b);
    rows.push([y, x0 + a * st, x0 + b * st, stops]);
  };
  for (let y = y0; y < y1 + 1; y += rh) {
    let a = -1;
    const j = clamp((y - y0) / st, 0, ny - 1.001);
    const up = Math.floor(j) * nx;
    const fr = j - Math.floor(j);
    for (let i = 0; i < nx; i++) {
      const c = up + i; // うえと したの マスを まぜる
      const d = c + nx;
      const p = shade[c] ? 1 - fr : 0;
      const q = shade[d] ? fr : 0;
      if (p + q > 0.02) {
        if (a < 0) a = i;
        for (let k = 0; k < 3; k++) run[i * 3 + k] = (col[k][c] * p + col[k][d] * q) / (p + q);
      } else if (a >= 0) { flush(y, a, i - 1); a = -1; }
    }
    if (a >= 0) flush(y, a, nx - 1);
  }
  const mid = [0, 1, 2].map((k) => { let [a, n] = [0, 0]; for (let c = 0; c < N; c += 7) if (mask[c]) { a += col[k][c]; n++; } return a / n; });
  const inside = (x, y) => mask[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] === 1;
  const deep = (x, y) => { const c = Math.floor((y - y0) / st) * nx + Math.floor((x - x0) / st); return mask[c] + mask[c + 1] + mask[c + nx] + mask[c + nx + 1] === 4; }; // ふちから はみ出さない ところ
  return { rows, rh, at, rgb, base: css(...mid), inside, deep, forms, area: [x0, y0, x1, y1], lay: (x, y) => lay[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] };
}
// relief の 色を ぬる。りんかくの 形で 切りぬく
function paintRelief(ctx, R) {
  ctx.save();
  ctx.beginPath();
  for (const P of R.forms) {
    // むきを そろえる（むきが ちがう 形を かさねると 穴が あく）
    let s = 0;
    for (let i = 0, k = P.length - 1; i < P.length; k = i++) s += (P[k][0] - P[i][0]) * (P[k][1] + P[i][1]);
    const Q = s > 0 ? P : P.slice().reverse();
    Q.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
    ctx.closePath();
  }
  ctx.fillStyle = R.base; // 下地（小さい カードでは 1れつが 1ドットより ほそく、下地が ないと うしろの あしが すけて 見える）
  ctx.fill();
  ctx.clip();
  for (const [y, s, e, stops] of R.rows) {
    const g = ctx.createLinearGradient(s, 0, e, 0);
    for (const [t, c] of stops) g.addColorStop(t, c);
    ctx.fillStyle = g;
    ctx.fillRect(s - 1.6, y - R.rh * 0.5, e - s + 3.2, R.rh * 2.6); // 下の れつと かさねて すきまを 出さない
  }
  ctx.restore();
}
// むき: いくつかの 場所で 決めた 角度を、近さで まぜる（毛なみが からだに そって なめらかに かわる）
function flowOf(list) {
  const V = list.map(([x, y, a, w = 1]) => [x, y, Math.cos(a), Math.sin(a), w]);
  return (x, y) => {
    let u = 0;
    let v = 0;
    for (const p of V) {
      const d = (x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1]) + 6;
      const q = p[4] / (d * Math.sqrt(d));
      u += p[2] * q;
      v += p[3] * q;
    }
    return Math.atan2(v, u);
  };
}
const rgbKeys = (sets) => [...sets].map(([k, list]) => [`${k >> 16},${(k >> 8) & 255},${k & 255}`, list]);
// 毛: 1本ずつ その 場所の 色を すこし 明るく・暗く して 描く（同じ 色を まとめて 1回で ひくので 数千本でも はやい）
function hairs(R, n, seed, flow, { len = 3, light = 0.16, dark = 0.2, where = null, area = R.area } = {}) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = area;
  const sets = new Map();
  for (let q = 0; q < n; q++) {
    const x = x0 + (x1 - x0) * rnd();
    const y = y0 + (y1 - y0) * rnd();
    if (!R.deep(x, y)) continue;
    const a = rnd();
    const b = rnd();
    const c = rnd();
    const L = len * (0.6 + a * 0.8) * (where ? where(x, y) : 1);
    if (L < 0.4) continue;
    const d = flow(x, y) + (b - 0.5) * 0.4;
    const ex = x + Math.cos(d) * L;
    const ey = y + Math.sin(d) * L;
    if (!R.deep(ex, ey) || R.lay(ex, ey) !== R.lay(x, y)) continue;
    if (!R.at(x, y)) continue;
    const f = c > 0.5 ? 1 + light * (c - 0.3) * 1.6 : 1 - dark * (0.7 - c) * 1.6;
    const tone = (v) => Math.min(255, Math.round((v * f) / 16) * 16);
    const key = tone(R.rgb[0]) * 65536 + tone(R.rgb[1]) * 256 + tone(R.rgb[2]);
    if (!sets.has(key)) sets.set(key, []);
    const bend = (a - 0.5) * L * 0.3;
    sets.get(key).push(x, y, (x + ex) / 2 - (ey - y) / L * bend, (y + ey) / 2 + (ex - x) / L * bend, ex, ey);
  }
  return rgbKeys(sets);
}
// ふちの 毛: りんかくの 少し 内がわから、毛なみの むきで 外へ すこしだけ 出す（はさみで 切った ような ふちに しない）
function fringe(R, n, seed, flow, { len = 2, form = 0, keep = () => 1, out = 0.5 } = {}) {
  const P = R.forms[form];
  let s = 0;
  for (let i = 0, k = P.length - 1; i < P.length; k = i++) s += (P[k][0] - P[i][0]) * (P[k][1] + P[i][1]);
  const turn = s > 0 ? 1 : -1;
  const rnd = seeded(seed);
  const sets = new Map();
  for (let q = 0; q < n; q++) {
    const i = Math.floor(rnd() * P.length);
    const [a, b] = [P[i], P[(i + 1) % P.length]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = rnd();
    const [nx, ny] = [((b[1] - a[1]) / l) * turn, (-(b[0] - a[0]) / l) * turn]; // 外むき
    const [x, y] = [mix(a[0], b[0], t) - nx * 0.9, mix(a[1], b[1], t) - ny * 0.9];
    const L = len * (0.5 + rnd() * 0.9) * keep(x, y);
    if (L < 0.3 || !R.at(x - nx * 0.8, y - ny * 0.8)) continue;
    const d = flow(x, y) + (rnd() - 0.5) * 0.5;
    const [ux, uy] = [Math.cos(d) + nx * out, Math.sin(d) + ny * out];
    const f = 0.78 + rnd() * 0.3;
    const tone = (v) => Math.min(255, Math.round((v * f) / 20) * 20);
    const key = tone(R.rgb[0]) * 65536 + tone(R.rgb[1]) * 256 + tone(R.rgb[2]);
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(x, y, x + ux * L * 0.5, y + uy * L * 0.5, x + ux * L - nx * L * 0.12, y + uy * L - ny * L * 0.12);
  }
  return rgbKeys(sets);
}
function drawHairs(ctx, sets, width, alpha = 1) {
  ctx.lineCap = 'round';
  ctx.lineWidth = width;
  for (const [c, list] of sets) {
    ctx.beginPath();
    for (let i = 0; i < list.length; i += 6) { ctx.moveTo(list[i], list[i + 1]); ctx.lineTo(list[i + 2], list[i + 3]); ctx.lineTo(list[i + 4], list[i + 5]); }
    ctx.strokeStyle = `rgba(${c},${alpha})`;
    ctx.stroke();
  }
}
// 頭の ものさし: (cx, cy) を まんなか、r を「みみを 入れた はばの 半分」、a を かたむきに して、写真で はかった 比の まま 点を おける
const headAt = (cx, cy, r, a) => { const [c, s] = [Math.cos(a) * r, Math.sin(a) * r]; return (u, v) => [cx + u * c - v * s, cy + u * s + v * c]; };
// たくさんの 細い 毛を 1回で ひく
function strands(ctx, seed, n, make, c, w) {
  const rnd = seeded(seed);
  ctx.beginPath();
  for (let q = 0; q < n; q++) {
    const [x, y, d, l] = make(rnd(), rnd(), rnd());
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l);
  }
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.stroke();
}
function puffOf(ctx, x, y, r, c, a) { // ふちの ない やわらかい ぼかし
  ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(${c},${a})`, `rgba(${c},${a * 0.8})`, `rgba(${c},${a * 0.3})`, `rgba(${c},0)`]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// イタチの なかまの 目: 黒い ビーズの ような まるい 玉。白目も わくの 線も なく、目がしらだけ 少し とがる（太い わくを つけると 人形の 目に なる）
function beadEye(ctx, H, u, v, r, side, { lid = '#171011', soft = '110,98,110', a = 0.3, sx = 1 } = {}) {
  const P = (p, q) => H(u + p * r * sx * side, v + q * r);
  const [x, y] = P(0, 0);
  const R = Math.hypot(P(0, 1)[0] - x, P(0, 1)[1] - y);
  puffOf(ctx, x, y, R * 2.1, soft, a);
  const o = [P(-1.26, 0.34), P(-0.84, -0.54), P(-0.1, -0.94), P(0.7, -0.74), P(1.06, 0.02), P(0.72, 0.72), P(-0.04, 0.96), P(-0.8, 0.76)];
  shape(ctx, o, rgrad(ctx, x + R * 0.1, y + R * 0.45, R * 1.1, ['#3c2c27', '#1a1213', '#0a0709']), lid, R * 0.14);
  stroke(ctx, [P(-1.2, 0.02), P(-0.7, -0.86), P(0, -1.2), P(0.8, -0.96)], `rgba(${soft},${a + 0.15})`, R * 0.16); // 上まぶたの かげ
  disc(ctx, x - R * 0.3, y - R * 0.42, R * 0.17, 'rgba(255,255,255,0.9)');
  stroke(ctx, [P(-0.3, 0.6), P(0.1, 0.66), P(0.5, 0.46)], 'rgba(170,190,216,0.28)', R * 0.16); // 下から の てりかえし
}
// はな: 毛の ない しめった ひふ。あなは 横へ ひらいた コンマの 形
function weaselNose(ctx, P, x, y, c) {
  const Q = (a, b) => P(x + a, y + b);
  const o = [Q(-0.17, -0.02), Q(-0.1, -0.105), Q(0.02, -0.115), Q(0.13, -0.085), Q(0.165, 0), Q(0.11, 0.075), Q(0.02, 0.125), Q(-0.09, 0.085)];
  shape(ctx, o, lgrad(ctx, ...Q(0, -0.12), ...Q(0, 0.13), c));
  within(ctx, o, () => {
    shape(ctx, [Q(-0.15, 0.03), Q(-0.12, -0.02), Q(-0.07, -0.005), Q(-0.075, 0.045), Q(-0.12, 0.055)], '#170d0e');
    shape(ctx, [Q(0.14, 0.02), Q(0.11, -0.025), Q(0.055, -0.005), Q(0.065, 0.045), Q(0.11, 0.05)], '#170d0e');
    stroke(ctx, [Q(-0.005, 0), Q(0.005, 0.12)], 'rgba(20,10,10,0.55)', 0.3);
  });
  const [gx, gy] = Q(-0.02, -0.06);
  puffOf(ctx, gx, gy, 1.5, '255,236,230', 0.4);
}
// みみ: くぼみは 外の ふちの 内がわほど くらく、あたまの がわは 毛に とける。あたまの がわから うすい 毛が くぼみへ かぶさる
function weaselEar(ctx, P, o, seed, c, hair, out) {
  const Q = o.map(([u, v]) => P(u, v));
  shape(ctx, Q, lgrad(ctx, Q[4][0], Q[4][1], Q[0][0] - out * 1.5, Q[0][1], c));
  within(ctx, Q, () => {
    const [x, y] = Q[5];
    puffOf(ctx, x + out, y - 1, 4.6, '60,38,40', 0.3);
    for (const [w, n] of [[0.2, 90], [0.11, 120]]) strands(ctx, seed + n, n, (u, v, k) => [mix(Q[0][0], Q[5][0], u * 0.7) + (Q[1][0] - Q[0][0]) * v, mix(Q[5][1] + 1, Q[2][1] + 1, v), -1.5 + out * (0.3 + k * 0.75), 1.6 + k * 2.4], hair, w);
  });
}
// からだの 形で 切りぬいて 顔を ぬる（ぼかした かげが 白い 紙へ はみ出さない）
function onCoat(ctx, R, fn) {
  ctx.save();
  ctx.beginPath();
  R.forms[0].forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  ctx.closePath();
  ctx.clip();
  fn();
  ctx.restore();
}
// つめ: こい 色の 細く まがった つめを 1本ずつ
function claws(ctx, list, color) {
  for (const [x, y, a, l, w] of list) shape(ctx, snake([[x, y], [x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55], [x + Math.cos(a - 0.3) * l, y + Math.sin(a - 0.3) * l]], [w, w * 0.75, 0.2], 8).outline, color);
}
// ゆび: 根もとは 足の 毛の 中、先は まるい。[x, y, むき, 長さ, 太さ ]。ふちは 下がわだけ くらく（ぜんぶ 囲むと ソーセージに 見えた）
function toes(ctx, list, { c, edge, claw, cl = 2.4 }) {
  for (const [x, y, a, l, w] of list) {
    const [co, si] = [Math.cos(a), Math.sin(a)];
    const e = [x + co * l, y + si * l];
    const k = [x + Math.cos(a - 0.2) * l * 0.55, y + Math.sin(a - 0.2) * l * 0.55]; // ゆびの ふし（すこし もち上がる）
    claws(ctx, [[e[0] - co * 0.3, e[1] - si * 0.3, a, cl, w * 0.46]], claw);
    const o = snake([[x, y], k, e], [w * 0.8, w * 0.86, w * 0.98, w * 0.8], 10);
    shape(ctx, o.outline, lgrad(ctx, x, y - w * 0.5, x + co * 0.4, y + w * 0.6, c));
    stroke(ctx, (co < 0 ? o.up : o.down).slice(1), edge, 0.3);
  }
}

// ---------- オコジョ（冬毛） ----------
// 写真（冬の 白い 毛で 立って いる もの 4まい）で はかった 比 → この 絵: せの 高さ ÷ みみを 入れた 頭の はば 3.7〜4.3 → 4.0、
//   くびの 太さ ÷ 頭の はば 0.82 → 0.75、むね 0.9〜1.1 → 0.88、こし 1.1 → 0.95（やせて 見える ほうに よせた。太いと プレーリードッグに 見える）、
//   目の 大きさ ÷ 頭の はば 0.12 → 0.11、はなの はば 0.16 → 0.16、しっぽ ÷ 頭と どう 0.35〜0.48 → 0.40、くろい ところは しっぽの 先の 4わり。
// 立って まわりを 見る しせい: どうは まっすぐな 柱に せず、むねを 前・こしを うしろへ 出した ゆるい S の 字。
// 白い 紙に 白い 毛なので、線で かこまず、右下の 青い かげ・むねの クリーム色・ふちの うすい 青（rim）で 形を 出す。
const SH = headAt(-15, -159.5, 21.4, 0.03);
const STOAT_BODY = [
  // 口の 下 → むこうの ほお → むこうの みみ → ひたい → 手前の みみ → ほお
  SH(-0.68, 0.88), SH(-0.76, 0.7), SH(-0.87, 0.48), SH(-0.93, 0.22), SH(-0.91, -0.06), SH(-1.02, -0.28), SH(-1.04, -0.56), SH(-0.86, -0.79), SH(-0.62, -0.73), SH(-0.46, -0.63),
  SH(-0.18, -0.66), SH(0.15, -0.67), SH(0.43, -0.64), SH(0.61, -0.77), SH(0.88, -0.83), SH(1.08, -0.6), SH(1.05, -0.26), SH(0.91, 0), SH(0.92, 0.3), SH(0.85, 0.6), SH(0.77, 0.9),
  // くびの うしろ → せなか（S の 字に ゆるく まがる）→ しり → かかと
  [3.8, -132], [5.2, -120], [7, -107], [9.4, -94], [13.6, -80], [20, -65], [27, -50], [33, -36], [35.4, -23], [32, -9], [24, -1.4],
  // また → おなか → むね → のど
  [8, -2], [0, -8], [-3, -20], [-5, -32], [-9.6, -44], [-16, -56], [-22.4, -69], [-27, -82], [-30.4, -95], [-32, -108], [-31.6, -120], [-30, -131],
];
const STOAT_LEG = [[9, -44], [22, -49], [31, -42], [35.6, -29], [35, -16], [31, -6], [28, -0.6], [20, 1], [6, 1], [-8, 1.2], [-15, 0], [-15, -3.8], [-8, -6.8], [0, -9], [2.6, -12.4], [-2, -18], [-4.6, -26], [-1, -36]];
const STOAT_LEG2 = [[-4, -30], [10, -30], [14, -12], [8, -4], [-6, -3.4], [-19, -2.6], [-27, -3.4], [-27.6, -7], [-20, -9.8], [-11, -11.6], [-7, -15], [-8, -22]];
const STOAT_ARM = snake([[-4, -113], [1.4, -101], [2.6, -91], [-1.6, -81], [-7.6, -73], [-11, -64]], [17, 19, 17, 13.4, 10.4, 9.6, 8.6], 20).outline;
const STOAT_ARM2 = snake([[-21, -109], [-30, -101], [-36, -92], [-39, -83], [-41.6, -74]], [17, 15, 12.6, 10, 9, 8], 18).outline;
const STOAT_TAIL = snake([[22, -12], [36, -7], [50, -5.4], [64, -7.4], [77, -12.6], [88, -21.4], [95, -31]], [13, 11, 10.4, 10.6, 12.6, 12, 8, 1.6], 30).outline;
const STOAT_FLOW = flowOf([
  [-22, -150, 0.6, 0.6], [-4, -158, 0.5, 0.6], [-14, -168, -0.5, 0.6], [-4, -140, 1.2], [-24, -130, 1.5], [0, -115, 1.3], [-24, -100, 1.3], [10, -90, 1.25], [-8, -66, 1.1], [18, -60, 1.2], [4, -40, 1.2],
  [28, -36, 1.4], [30, -14, 1.9], [0, -14, 1.7], [6, -4, 2.9], [0, -98, 1.5], [0, -84, 2.1], [-10, -72, 2.1],
]);
const SNOW = { rim: { c: [172, 184, 206], a: 0.75, h: 7 }, color: [255, 254, 250], cool: [0.93, 0.97, 1.06], warm: [1.01, 1, 0.98], contrast: 0.86, ao: 0.03, dim: 0.955, floor: 0.66 };
const STOAT_COAT = () => relief({
  ...SNOW,
  base: STOAT_BODY,
  step: 1.2,
  row: 0.6,
  tol: 2.4,
  over: [
    { pts: STOAT_LEG, root: [26, -50, 18, -30], lift: 6, out: 1, sink: 0.3, relief: [
      { e: [12, -28, 8, 11, 0.2], h: 2 }, { L: [[24, -6], [8, -5], [-6, -2.6]], w: 1.4, h: 0.6, groove: true }, { e: [28, -7, 4, 5], h: 1 },
    ] },
    { pts: STOAT_ARM, root: [-3, -116, 1, -92], lift: 20, sink: 0.3, relief: [{ e: [3, -95, 6, 8], h: 1.4 }, { L: [[-11.6, -66], [-10.4, -60]], w: 0.9, h: 0.8, groove: true }] },
  ],
  relief: [
    { e: [...SH(-0.3, 0.44), 7.4, 6.6], h: 6 }, // はなづら
    { e: [...SH(-0.28, 0.1), 3.4, 7], h: 0.9 }, // はなすじ
    { e: [...SH(0.5, 0.34), 7, 7], h: 1.4 }, // ほお
    { e: [...SH(0.16, 0.04), 4.6, 4.4], h: -2.6 }, { e: [...SH(-0.62, 0.04), 3.6, 4], h: -2.4 }, // 目の くぼみ
    { L: [SH(-0.86, 0.66), SH(-0.5, 0.92), SH(0.1, 0.96), SH(0.7, 0.8), SH(0.96, 0.5)], w: 5, h: 5, groove: true }, // あごの 下の かげ
    { e: [-14, -104, 11, 13], h: 2.2 }, // むね
    { L: [[-12, -126], [-15, -110], [-14, -94]], w: 3.4, h: 0.5, groove: true },
    { e: [20, -74, 9, 15, -0.3], h: 1.2 },
    { L: [[-2, -74], [5, -60], [10, -48]], w: 6, h: 1, groove: true }, // わきばら
  ],
  paint: [
    { L: [[-22, -128], [-20, -106], [-12, -84], [-2, -62], [4, -44]], w: [6, 9, 9, 8, 6], c: [255, 248, 226], a: 0.7, soft: 0.95 }, // むねと おなかは すこし クリーム色（冬毛でも 黄みが のこる）
    { on: 1, L: [[22, -2], [-10, -2]], w: 5, c: [238, 226, 214], a: 0.7, soft: 0.9 },
    { on: 2, L: [[-8, -76], [-13, -67]], w: 6, c: [240, 228, 216], a: 0.7, soft: 0.9 },
  ],
});
const STOAT_TOE = { c: ['#ffffff', '#f3eeec', '#dcd5d6'], edge: 'rgba(140,134,150,0.6)', claw: '#8f7a76', cl: 2.4 };
const snowFar = (base, paint = [], more = {}) => relief({ ...SNOW, base, step: 1.3, row: 0.8, color: [226, 231, 243], dim: 0.93, rim: { c: [160, 172, 196], a: 0.6, h: 2.6 }, paint, ...more });
const faceFlow = (P) => flowOf([[...P(-0.3, 0.5), 0.9], [...P(-0.3, 0), -1.5], [...P(0.1, -0.5), -1.1], [...P(-0.6, -0.4), -2], [...P(0.5, 0.2), 0.2], [...P(0.4, 0.6), 0.8], [...P(-0.75, 0.3), 2.4], [...P(0.7, -0.2), -0.5]]);
function stoatFace(ctx, near) {
  const P = SH;
  drawHairs(ctx, once('stoatHeadHair', () => hairs(near, 2600, 606, faceFlow(P), { len: 1.9, light: 0.06, dark: 0.09, area: [-37, -178, 8, -138] })), 0.18, 0.5);
  onCoat(ctx, near, () => {
    // 白い 顔を かげで 起こす: 横の 面・はなすじの わき・あごの 下（平らな お面に しない）
    for (const [u, v, r, a] of [[0.72, 0.42, 9, 0.2], [0.3, 0.66, 7, 0.14], [0.02, 0.24, 4.6, 0.3], [-0.58, 0.24, 2.8, 0.26], [0.18, -0.16, 4, 0.14], [-0.2, 0.9, 7, 0.16], [0.3, 0.92, 7, 0.16], [-0.62, 0.84, 4.6, 0.2], [0.5, -0.5, 4, 0.16], [-0.62, -0.5, 3.4, 0.16]]) puffOf(ctx, ...P(u, v), r, '122,134,164', a);
    puffOf(ctx, ...P(-0.3, 0.5), 5.4, '255,255,255', 0.5); // ふくらんだ 口もと
    weaselEar(ctx, P, [[0.6, -0.34], [0.64, -0.6], [0.78, -0.72], [0.94, -0.6], [0.95, -0.34], [0.8, -0.14]], 32, ['#b9a0a2', '#cdb7b6', '#f4efee'], 'rgba(255,255,255,0.6)', 1);
    weaselEar(ctx, P, [[-0.68, -0.34], [-0.68, -0.58], [-0.8, -0.68], [-0.94, -0.56], [-0.94, -0.32], [-0.82, -0.18]], 31, ['#b39da2', '#c4b0b3', '#eeecef'], 'rgba(250,250,255,0.6)', -1);
  });
  beadEye(ctx, SH, 0.18, 0.02, 0.116, 1);
  beadEye(ctx, SH, -0.61, 0.02, 0.11, -1, { sx: 0.82 });
  weaselNose(ctx, P, -0.31, 0.42, ['#93706c', '#664645', '#3c2829']);
  // 口: 短く 下がりぎみ（わらい顔に しない）
  stroke(ctx, [P(-0.31, 0.54), P(-0.31, 0.6)], 'rgba(120,98,104,0.6)', 0.34);
  stroke(ctx, [P(-0.5, 0.615), P(-0.41, 0.625), P(-0.31, 0.6), P(-0.19, 0.63), P(-0.08, 0.63)], 'rgba(120,104,114,0.45)', 0.42);
  // ひげ: 長さも むきも ばらばら。ほおから はみ出す
  for (const [u, v, a, b, c] of [[-0.1, 0.42, 1.12, 0.3, -0.08], [-0.08, 0.46, 1.2, 0.56, -0.1], [-0.1, 0.5, 1.0, 0.84, -0.08], [-0.14, 0.53, 0.62, 0.98, -0.02], [-0.06, 0.4, 0.86, 0.12, -0.06], [-0.5, 0.42, -1.2, 0.26, -0.07], [-0.5, 0.46, -1.3, 0.52, -0.08], [-0.5, 0.5, -1.1, 0.78, -0.06]]) {
    stroke(ctx, [P(u, v), P((u + a) / 2, (v + b) / 2 + c), P(a, b)], 'rgba(126,126,142,0.55)', 0.2);
  }
}
export const stoat = {
  group: 'weasel', level: 2, similar: ['eurasianOtter', 'arcticFox', 'badger'],
  box: [-50, -180, 100, 6],
  draw(ctx) {
    const near = once('stoat', STOAT_COAT);
    const leg = once('stoatLeg', () => snowFar(STOAT_LEG2));
    const arm = once('stoatArm', () => snowFar(STOAT_ARM2));
    const tail = once('stoatTail', () => snowFar(STOAT_TAIL, [
      { L: [[66, -8], [78, -13], [89, -22], [96, -32]], w: [5, 9, 9, 7], c: [34, 31, 36], a: 1, soft: 0.3 },
    ], { color: [252, 252, 252], dim: 0.96, rim: { c: [172, 184, 206], a: 0.6, h: 2.6 } }));
    shape(ctx, ell(26, 1, 68, 3.4, 40), 'rgba(84,104,140,0.13)');
    paintRelief(ctx, tail);
    drawHairs(ctx, once('stoatTailHair', () => hairs(tail, 1500, 611, flowOf([[30, -8, 0], [60, -7, 0], [80, -14, -0.6], [92, -26, -0.95]]), { len: 4, light: 0.3, dark: 0.07 })), 0.28, 0.6);
    drawHairs(ctx, once('stoatTailFringe', () => fringe(tail, 520, 612, flowOf([[30, -8, 0], [60, -7, 0], [80, -14, -0.6], [92, -26, -0.95]]), { len: 3.2, out: 0.35, keep: (x) => (x < 34 ? 0 : x > 66 ? 1.3 : 0.5) })), 0.3, 0.7);
    toes(ctx, [[-22, -6.4, 3, 6.4, 2.6], [-22, -4.8, 3.06, 7.4, 2.6], [-21, -3.4, 3.12, 6.8, 2.4]], { ...STOAT_TOE, c: ['#eef1f8', '#d2d7e5'] });
    paintRelief(ctx, leg);
    drawHairs(ctx, once('stoatLegHair', () => hairs(leg, 700, 613, () => 2.9, { len: 2.6, light: 0.1, dark: 0.12 })), 0.26, 0.6);
    toes(ctx, [[-44, -75, 2, 5.4, 2.4], [-42.6, -74.6, 1.85, 7, 2.5], [-40.6, -74.6, 1.68, 7, 2.5], [-38.8, -75.4, 1.5, 5.6, 2.3]], { ...STOAT_TOE, c: ['#eff1f7', '#d5d8e4'] });
    paintRelief(ctx, arm);
    drawHairs(ctx, once('stoatArmHair', () => hairs(arm, 1100, 614, () => 1.9, { len: 3, light: 0.1, dark: 0.14 }).concat(fringe(arm, 260, 615, () => 1.9, { len: 1.6, out: 0.3, keep: (x, y) => (y > -78 ? 0 : 1) }))), 0.28, 0.7);
    paintRelief(ctx, near);
    drawHairs(ctx, once('stoatHair', () => hairs(near, 7000, 601, STOAT_FLOW, { len: 3.4, light: 0.1, dark: 0.13, where: (x, y) => (y < -142 ? 0 : 1) })), 0.26, 0.6);
    drawHairs(ctx, once('stoatFringe', () => fringe(near, 1300, 602, STOAT_FLOW, { len: 1.8, out: 0.3, keep: (x, y) => (y < -142 ? 0.5 : 1) })), 0.28, 0.7);
    toes(ctx, [[-13.4, -65.4, 2, 5.4, 2.4], [-12, -64.8, 1.86, 7, 2.5], [-10, -64.8, 1.7, 7, 2.5], [-8.2, -65.6, 1.5, 5.4, 2.3]], STOAT_TOE);
    toes(ctx, [[-9.6, -5.4, 3.2, 6.6, 2.6], [-10.4, -3.8, 3.1, 7.8, 2.7], [-9.6, -1.9, 3.06, 7.8, 2.6], [-6, -0.3, 3.08, 6.6, 2.3]], STOAT_TOE);
    // 足の うらがわまで 毛が はえる（雪の 上を あるく 冬の 足）: ゆびの 根もとへ 毛を かぶせる
    strands(ctx, 621, 46, (u, v, w) => [mix(-13.6, -7.6, u), mix(-68, -64.6, v), 1.8 + (w - 0.5) * 0.7, 2 + w * 1.6], 'rgba(255,253,250,0.75)', 0.22);
    strands(ctx, 622, 60, (u, v, w) => [mix(-11, -4, u), mix(-6.4, -0.6, v), 3.1 + (w - 0.5) * 0.6, 2 + w * 1.8], 'rgba(255,253,250,0.75)', 0.22);
    strands(ctx, 623, 26, (u, v, w) => [mix(-11, -4, u), mix(-6.4, -0.6, v), 3.1 + (w - 0.5) * 0.6, 1.6 + w * 1.6], 'rgba(170,164,178,0.4)', 0.14);
    stoatFace(ctx, near);
  },
};

// ---------- ニホンイタチ ----------
// 写真（ふちを おりる もの・道を わたる もの・川の 石に 立つ もの）で はかった 比 → この 絵: はな〜しり ÷ どうの 太さ 4.9 → 5.0、
//   しっぽ ÷ はな〜しり 0.41〜0.45 → 0.42、しっぽの 太さ ÷ どう 0.45〜0.62 → 0.55、おなかの 下の あし ÷ どう 0.5〜0.8 → 0.6、
//   頭の はば ÷ どう 0.75〜0.85 → 1.0（顔の めんが 小さい カードでも 読める ように すこしだけ 大きい）。
// 石から おりる ところ: せなかを 弓の ように まげて 長い どうを 見せ、前あしを 出し、頭を 低く して こちらを うかがう。
//   テン・カワウソ（まっすぐな せなか）、オコジョ（立つ）とは りんかくで わかる。
const WH = headAt(-83.4, -42.6, 16.2, 0.2);
const WEASEL_BODY = [
  WH(-0.28, 0.99), WH(-0.52, 0.94), WH(-0.68, 0.74), WH(-0.76, 0.44), WH(-0.9, 0.06), WH(-1.02, -0.26), WH(-1.04, -0.56), WH(-0.86, -0.76), WH(-0.6, -0.7),
  WH(-0.2, -0.82), WH(0.2, -0.82), WH(0.5, -0.74), WH(0.7, -0.86), WH(0.96, -0.74), WH(1.08, -0.46),
  // くび → アーチの せなか → しり
  [-60, -47.6], [-53, -49], [-44, -54], [-31, -61.4], [-16, -68], [1, -71.4], [18, -70.4], [34, -65], [46, -57], [55, -49.6],
  // しっぽ（なかほどが いちばん 太い）
  [63, -47], [75, -47.6], [88, -44.6], [101, -38.4], [112, -31], [119.6, -23.4], [119, -19], [110, -17.4], [98, -18.6], [87, -23.6], [75, -28.6], [65, -30], [59, -28],
  // しりの 下 → おなか → むね → のど
  [54, -24], [38, -30], [23, -35.6], [8, -38], [-8, -36.4], [-22, -31.4], [-34, -25.4], [-42, -21.4], [-52, -19.6], [-62, -21.6], [-70, -26], [-78, -30],
];
const WEASEL_LEG = [[28, -46], [43, -51], [55, -44], [60.2, -33], [58.8, -23], [55, -15.4], [52, -9.2], [46.6, -5.6], [36, -5.2], [27, -5.2], [23, -6.6], [24, -11], [32, -13], [38.4, -16.4], [38, -20.4], [29, -23.6], [21, -29], [20, -38]];
const WEASEL_LEG2 = [[10, -38], [32, -42], [36, -30], [31, -20], [28, -13.6], [25, -8], [18, -6.2], [8, -5.8], [0, -5.8], [-3.6, -7.4], [-1, -11.4], [6, -13.4], [11, -16.4], [10, -20.6], [5, -27]];
const WEASEL_ARM = [[-58, -38], [-46, -44], [-34.6, -38], [-31.4, -28], [-35.6, -20], [-39.4, -14.4], [-40.6, -8.6], [-41.4, -3], [-45, 0], [-51, 0.4], [-56.6, 0], [-58, -3.4], [-55, -6.8], [-52.4, -10.4], [-53, -16], [-56, -22.6], [-59.4, -30]];
const WEASEL_ARM2 = snake([[-56, -30], [-66, -21], [-73, -13.4], [-78, -7.6], [-83.6, -4.6]], [19, 15, 12, 10, 9, 8.4], 18).outline;
const WEASEL_FLOW = flowOf([
  [-62, -38, 0.2], [-44, -41, -0.3], [-26, -53, -0.45], [-2, -57, -0.1], [20, -57, 0.35], [42, -48, 0.8], [66, -38, 0.1], [89, -33, 0.5], [113, -22, 0.55], [-46, -28, 1], [-48, -14, 1.7], [-52, -3, 2.8], [34, -37, 1], [48, -26, 1.6], [53, -14, 1.9], [30, -8, 3], [0, -41, 0.1], [-60, -25, 0.5],
]);
const WEASEL_COAT = () => relief({
  base: WEASEL_BODY,
  step: 1.45,
  row: 0.72,
  tol: 3,
  color: [170, 104, 52],
  cool: [0.9, 0.84, 0.9],
  warm: [1.06, 1, 0.92],
  contrast: 0.74,
  over: [
    { pts: WEASEL_LEG, root: [46, -53, 40, -29], lift: 7, out: 1, sink: 0.3, relief: [
      { e: [34, -31, 9, 9, -0.3], h: 2.6 }, { e: [54, -12, 3.4, 4.4], h: 1.4 }, { L: [[50, -38], [51, -26], [47, -17]], w: 2.6, h: 1.2, groove: true }, { L: [[44, -14], [47, -9], [40, -7]], w: 1.4, h: 0.7, groove: true },
    ] },
    { pts: WEASEL_ARM, root: [-44, -47, -44, -25], lift: 7, out: 1, sink: 0.3, relief: [{ e: [-44, -32, 8, 8], h: 2.2 }, { L: [[-46, -24], [-46, -12]], w: 2.6, h: 0.8, groove: true }] },
  ],
  relief: [
    { e: [...WH(-0.34, 0.5), 5.8, 5.8], h: 4.6 }, { e: [...WH(0.46, 0.3), 5.8, 5.8], h: 2 }, { e: [...WH(-0.25, 0.1), 2.6, 5.4], h: 1.6 },
    { e: [...WH(0.12, 0.12), 3.4, 3.2], h: -2 }, { e: [...WH(-0.62, 0.12), 2.8, 3], h: -2 },
    { L: [WH(-0.3, 1.04), WH(0.2, 0.98), WH(0.7, 0.74), WH(1.05, 0.24), WH(1.16, -0.3)], w: 4, h: 2.4, groove: true }, // あたまと くびの さかい
    { e: [6, -57, 18, 8], h: 1.4 }, { e: [47, -41, 8, 8], h: 1.6 }, { e: [-44, -45, 9, 6], h: 1.6 },
    { L: [[-30, -53], [-25, -41], [-28, -29]], w: 4, h: 2, groove: true }, { L: [[20, -59], [18, -47], [22, -35]], w: 4, h: 1.8, groove: true },
    { L: [[56, -48], [60, -40], [59, -30]], w: 3, h: 1.4, groove: true }, { L: [[-4, -65], [0, -53], [-2, -41]], w: 5, h: 0.8, groove: true },
  ],
  paint: [
    { L: [[-56, -48], [-34, -60], [0, -71], [32, -66], [54, -50]], w: 7, c: [126, 70, 32], a: 0.7, soft: 0.95 }, // せなかの まんなかは こい
    { on: 0, L: [[-34, -28], [-22, -34], [4, -41], [22, -38]], w: [4, 6, 6, 5], c: [220, 160, 92], a: 0.75, soft: 0.95 },
    { L: [[-78, -30], [-67, -27], [-58, -25]], w: [6, 7, 5], c: [232, 200, 150], a: 0.8, soft: 0.95 }, // のどは うすい
    { on: 0, L: [[68, -38], [92, -33], [122, -20]], w: 5, c: [192, 112, 52], a: 0.5, soft: 0.95 },
    { on: 1, L: [[51, -19], [49, -9], [20, -7]], w: [5, 6, 6], c: [106, 74, 58], a: 0.85, soft: 0.8 },
    { on: 2, L: [[-46, -16], [-47, -6], [-60, -2]], w: [5, 6, 6], c: [106, 74, 58], a: 0.85, soft: 0.8 },
    { e: [...WH(-0.4, -0.04), 27, 26], c: [142, 114, 96], a: 0.95, soft: 0.42 }, // あたまは はいちゃ
    { L: [WH(0.9, 0.5), WH(0.5, 0.75), WH(0, 0.95), WH(-0.4, 0.95)], w: 4.8, c: [238, 222, 198], a: 0.95, soft: 0.8 },
    { e: [...WH(0.62, 0.36), 5.4, 6.4], c: [216, 196, 172], a: 0.9, soft: 0.9 }, // ほおは 白っぽい
  ],
});
const WEASEL_TOE = { c: ['#b48e78', '#8f6a56', '#5c4034'], edge: 'rgba(36,22,18,0.75)', claw: '#2e211c', cl: 3.2 };
const WEASEL_TOE2 = { ...WEASEL_TOE, c: ['#6c5045', '#4a332b', '#33231e'] };
const weaselFar = (base, paint) => relief({ base, step: 1.5, row: 0.9, color: [136, 80, 42], cool: [0.9, 0.86, 0.92], dim: 0.78, paint });
function weaselFace(ctx, near) {
  const P = WH;
  drawHairs(ctx, once('weaselHeadHair', () => hairs(near, 4200, 656, faceFlow(P), { len: 2.2, light: 0.3, dark: 0.26, area: [-106, -64, -62, -22] })), 0.18, 0.65);
  onCoat(ctx, near, () => {
    // めの まわりから はなの わきへ こげちゃの めん。ふちは 毛で ぎざぎざに する
    const M = dense([[-0.76, 0.1], [-0.68, 0], [-0.56, -0.04], [-0.44, -0.12], [-0.34, -0.02], [-0.2, -0.02], [-0.06, -0.13], [0.06, -0.06], [0.2, -0.02], [0.32, 0.1], [0.38, 0.28], [0.36, 0.44], [0.24, 0.58], [0.08, 0.54], [-0.1, 0.4], [-0.33, 0.4], [-0.52, 0.42], [-0.62, 0.56], [-0.7, 0.42]].map(([u, v]) => P(u, v)), 4);
    shape(ctx, M, 'rgba(62,46,44,0.62)', 'rgba(62,46,44,0.2)', 1.6);
    for (const [u, v, r, a] of [[0.1, 0.16, 4.4, 0.6], [-0.58, 0.16, 3.6, 0.6], [0.14, 0.4, 4, 0.6], [-0.06, 0.34, 3, 0.5], [-0.6, 0.36, 2.8, 0.5]]) puffOf(ctx, ...P(u, v), r * 0.92, '40,28,28', a);
    for (const [seed, c, w, k] of [[44, 'rgba(62,46,44,0.5)', 0.18, 1], [46, 'rgba(190,164,142,0.4)', 0.14, 0.6]]) {
      strands(ctx, seed, 420, (u, v, t) => { const q = M[(u * M.length) | 0]; const [cx, cy] = P(-0.18, 0.26); const d = Math.atan2(q[1] - cy, q[0] - cx); return [q[0] - Math.cos(d) * v * 1.4, q[1] - Math.sin(d) * v * 1.4, d + (t - 0.5) * 1.1, k * (0.7 + t * 1.2)]; }, c, w);
    }
    strands(ctx, 43, 260, (u, v, w) => { const [x, y] = P(mix(-0.7, 0.34, u), mix(0.02, 0.5, v)); return [x, y, (u > 0.45 ? 0.3 : 2.6) + w, 0.7 + w]; }, 'rgba(140,112,100,0.28)', 0.13);
    // 口の まわりの 白（はなの 両わきで 上がる）
    for (const [u, v, r, a] of [[-0.05, 0.6, 3.2, 1], [-0.58, 0.6, 2.4, 1], [-0.34, 0.8, 4, 1], [0.04, 0.78, 3, 0.95], [-0.2, 0.9, 3.4, 0.9], [-0.5, 0.82, 2.6, 0.95], [0.26, 0.82, 4, 0.6], [0.5, 0.74, 4.4, 0.4]]) puffOf(ctx, ...P(u, v), r * 0.92, '252,247,238', a);
    strands(ctx, 45, 130, (u, v, w) => { const [x, y] = P(mix(-0.1, 0.16, u), mix(0.56, 0.8, v)); return [x, y, 0.1 + w * 0.9, 0.9 + w * 1.4]; }, 'rgba(255,251,244,0.7)', 0.2);
    weaselEar(ctx, P, [[0.64, -0.38], [0.68, -0.62], [0.82, -0.74], [0.97, -0.62], [0.97, -0.38], [0.83, -0.2]], 42, ['#4e3830', '#6b4f42', '#a08066'], 'rgba(224,198,168,0.42)', 1);
    weaselEar(ctx, P, [[-0.7, -0.32], [-0.7, -0.52], [-0.82, -0.63], [-0.94, -0.52], [-0.94, -0.32], [-0.82, -0.2]], 41, ['#463430', '#5e463c', '#8e7058'], 'rgba(214,188,160,0.36)', -1);
  });
  beadEye(ctx, WH, 0.1, 0.12, 0.098, 1, { soft: '30,20,20', a: 0.5 });
  beadEye(ctx, WH, -0.58, 0.12, 0.092, -1, { sx: 0.82, soft: '30,20,20', a: 0.5 });
  weaselNose(ctx, P, -0.33, 0.56, ['#b0827c', '#805450', '#4c302f']);
  stroke(ctx, [P(-0.33, 0.68), P(-0.33, 0.75)], 'rgba(70,46,44,0.7)', 0.3);
  stroke(ctx, [P(-0.5, 0.765), P(-0.42, 0.775), P(-0.33, 0.75), P(-0.2, 0.78), P(-0.08, 0.775)], 'rgba(80,56,54,0.55)', 0.36);
  for (const [u, v, a, b, c] of [[-0.1, 0.56, 0.98, 0.5, -0.06], [-0.1, 0.6, 1, 0.78, -0.06], [-0.12, 0.64, 0.74, 1.04, -0.02], [-0.54, 0.56, -1.14, 0.42, -0.06], [-0.54, 0.6, -1.14, 0.68, -0.06], [-0.54, 0.64, -0.98, 0.9, -0.03]]) {
    stroke(ctx, [P(u, v), P((u + a) / 2, (v + b) / 2 + c), P(a, b)], 'rgba(60,44,40,0.55)', 0.18);
  }
}
export const japaneseWeasel = {
  group: 'weasel', level: 2, similar: ['stoat', 'marten', 'smallClawedOtter'],
  box: [-104, -77, 124, 5],
  draw(ctx) {
    const near = once('weasel', WEASEL_COAT);
    const leg = once('weaselLeg', () => weaselFar(WEASEL_LEG2, [{ L: [[18, -18], [16, -10], [-6, -9]], w: 6, c: [92, 64, 50], a: 0.85, soft: 0.8 }, { L: [[10, -42], [28, -32]], w: 8, c: [84, 46, 26], a: 0.7, soft: 0.95 }]));
    const arm = once('weaselArm', () => weaselFar(WEASEL_ARM2, [{ L: [[-70, -15], [-86, -4]], w: 7, c: [92, 64, 50], a: 0.85, soft: 0.8 }]));
    // 川べの 平たい 石（うすく ひくく: かげの クイズで からだの 形を じゃまを しない）
    const stone = [[-15, -0.6], [-12, -3], [-5, -4.8], [8, -5.8], [24, -5.2], [40, -5.6], [53, -5], [60, -2.8], [61, -0.4], [50, 0.9], [20, 1.2], [-10, 0.9]];
    shape(ctx, stone, lgrad(ctx, 0, -6.4, 0, 2.6, ['#d3d1c9', '#aeaca5', '#85847f', '#75746f']));
    within(ctx, stone, () => {
      const rnd = seeded(690);
      for (let q = 0; q < 150; q++) { const t = rnd(); disc(ctx, mix(-22, 72, rnd()), mix(-5.6, 2, t), 0.12 + rnd() * 0.34, rnd() > 0.4 ? 'rgba(70,68,64,0.28)' : 'rgba(240,238,230,0.3)'); }
      stroke(ctx, [[2, -5.6], [5, -3], [3.6, 0], [6, 3]], 'rgba(60,58,54,0.4)', 0.4);
      puffOf(ctx, 40, -5, 9, '60,46,36', 0.35); // 足の 下の かげ
      puffOf(ctx, 26, -5, 8, '60,46,36', 0.35);
      puffOf(ctx, 4, -5, 8, '60,46,36', 0.3);
    });
    shape(ctx, ell(-56, 1.2, 36, 2.4, 30), 'rgba(60,50,40,0.13)');
    toes(ctx, [[2, -10.6, 2.96, 7.4, 2.2], [0.6, -9.4, 3.02, 8.6, 2.3], [0.4, -7.8, 3.08, 8.8, 2.3], [2, -6.4, 3.12, 8, 2.2]], WEASEL_TOE2);
    paintRelief(ctx, leg);
    drawHairs(ctx, once('weaselLegHair', () => hairs(leg, 900, 661, flowOf([[22, -34, 1.3], [20, -16, 1.9], [4, -9, 3]]), { len: 3 })), 0.28, 0.6);
    toes(ctx, [[-81, -7.4, 2.96, 7.4, 2.2], [-82, -5.6, 2.8, 8.4, 2.3], [-81.4, -3.8, 2.62, 7.6, 2.3], [-79, -2.6, 2.36, 5.8, 2.1]], WEASEL_TOE2);
    paintRelief(ctx, arm);
    drawHairs(ctx, once('weaselArmHair', () => hairs(arm, 900, 662, () => 2.3, { len: 3 })), 0.28, 0.6);
    paintRelief(ctx, near);
    drawHairs(ctx, once('weaselHair', () => hairs(near, 8000, 651, WEASEL_FLOW, { len: 4.4, light: 0.3, dark: 0.34, where: (x) => (x < -66 ? 0 : 1) })), 0.3, 0.6);
    // さし毛の たば: 長い 毛が まばらに まとまって、日の あたる ところで 光る
    drawHairs(ctx, once('weaselLocks', () => hairs(near, 1500, 653, WEASEL_FLOW, { len: 6.4, light: 0.5, dark: 0.55, where: (x, y) => (x < -60 || y > -14 ? 0 : 1) })), 0.5, 0.34);
    drawHairs(ctx, once('weaselFringe', () => fringe(near, 1500, 652, WEASEL_FLOW, { len: 2.8, out: 0.5, keep: (x, y) => (x < -76 ? 0.12 : x < -60 && y < -36 ? 0.25 : x > 56 ? 1.45 : 1) })), 0.28, 0.85);
    toes(ctx, [[-51.6, -6, 2.98, 8.4, 2.3], [-52.8, -4.2, 3, 9.6, 2.4], [-52.4, -2.2, 3.04, 9.4, 2.4], [-49.6, -0.6, 3.04, 7.8, 2.2]], WEASEL_TOE);
    toes(ctx, [[27.4, -11, 3, 8.6, 2.3], [26, -9.6, 3.04, 10, 2.4], [26, -7.8, 3.08, 10, 2.4], [28.6, -6.2, 3.1, 8.4, 2.2]], WEASEL_TOE);
    for (const [c, w, n] of [['rgba(138,98,74,0.8)', 0.22, 46], ['rgba(74,50,40,0.6)', 0.18, 34], ['rgba(190,142,104,0.45)', 0.14, 30]]) { // ゆびの 根もとへ 足の 毛を かぶせる
      strands(ctx, 671 + n, n, (u, v, k) => [mix(-53.6, -47, u), mix(-7.4, -0.6, v), 2.98 + (k - 0.5) * 0.6, 1.8 + k * 1.8], c, w);
      strands(ctx, 681 + n, n, (u, v, k) => [mix(25.4, 32, u), mix(-12, -6, v), 3.02 + (k - 0.5) * 0.6, 1.8 + k * 1.8], c, w);
    }
    weaselFace(ctx, near);
  },
};

export const SPECIES = { stoat, japaneseWeasel };
export const MARK_POINTS = {
  stoat: [[17, -66, 1], [86, -22, 1], [-4, -40, -1], [3, -168, 1]],
  japaneseWeasel: [[-44, -20, -1], [20, -62, 1], [-95.4, -37.6, -1], [92, -33, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
