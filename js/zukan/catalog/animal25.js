// catalog/animal25.js — どうぶつの ずかん画: クーズー・キョン（v0.61.0 で 写真と くらべて はじめから 描きなおし）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - りんかくは 写真で かたの 高さ・どうの 長さと あつみ・くび・あたま・あしの 太さを はかり、その 比で 決めた（数は 種類ごとの コメント）
// - 写真は 形と 色を たしかめる ためだけに 使い、なぞって いない（しせいと むきは 自分で 決めた）
// - クーズーは よこ顔（ほそながい 顔と 後ろへ なびく つのが わかる）、キョンは こちらを むいた 顔（ひたいの 2本の すじと つのの 台が わかる）
// - どちらも あたまは くびへ とけこませる（paintMelt）。ふちを ぐるりと 切ると お面を のせた ように 見える ため
// - relief などの 部品は animal21.js と 同じ 考えかた（ファイルごとに 調整できる ように、うつして 使う）

import {
  PI, ell, shape, stroke, disc, within, rgrad, lgrad, seeded, snake,
} from '../draw.js';

// ---------- 部品 ----------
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
        const w = Array.isArray(W) ? mix(W[Math.floor(at * (W.length - 1) * 0.9999)], W[Math.min(W.length - 1, Math.floor(at * (W.length - 1) * 0.9999) + 1)], (at * (W.length - 1) * 0.9999) % 1) : W;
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
      if (lit[c] !== 1) shade[c] *= 1 + (lit[c] - 1) * smooth((d - 0.72) / 0.26);
    }
  }
  // 明るさを かけた さいごの 色（かげは 青く、日なたは あたたかく）
  for (let c = 0; c < N; c++) {
    if (!shade[c]) continue;
    const t = clamp((shade[c] - 0.45) / 0.6);
    for (let k = 0; k < 3; k++) col[k][c] *= shade[c] * mix(cool[k], warm[k], t);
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
  const [f0, f1, rf] = o.fine ?? [Infinity, Infinity, rh]; // 色が きゅうに かわる ほそい ところ（あし など）だけ、れつを 細かく する（ぜんぶ 細かく すると おそい）
  const rows = [];
  const tol = o.tol ?? 2.2;
  const run = new Float32Array(nx * 3); // いまの れつの 色
  const flush = (y, a, b, h) => { // a〜b ばんめの マスを 1本の グラデーションに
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
    rows.push([y, x0 + a * st, x0 + b * st, stops, h * 2.6, null]);
  };
  let step = rh;
  for (let y = y0; y < y1 + 1; y += step) {
    step = y >= f0 && y < f1 ? rf : rh;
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
      } else if (a >= 0) { flush(y, a, i - 1, step); a = -1; }
    }
    if (a >= 0) flush(y, a, nx - 1, step);
  }
  const mid = [0, 1, 2].map((k) => { let [a, n] = [0, 0]; for (let c = 0; c < N; c += 7) if (mask[c]) { a += col[k][c]; n++; } return a / n; });
  const inside = (x, y) => mask[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] === 1;
  const deep = (x, y) => { const c = Math.floor((y - y0) / st) * nx + Math.floor((x - x0) / st); return mask[c] + mask[c + 1] + mask[c + nx] + mask[c + nx + 1] === 4; }; // ふちから はみ出さない ところ
  return { rows, at, rgb, base: css(...mid), inside, deep, forms, area: [x0, y0, x1, y1], lay: (x, y) => lay[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] };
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
  for (const row of R.rows) {
    const [y, s, e, stops, h] = row;
    if (!row[5]) { // グラデーションは 1かいだけ 作って つかいまわす（顔は ふちを ぼかす ために 何まわりも ぬる）
      row[5] = ctx.createLinearGradient(s, 0, e, 0);
      for (const [t, c] of stops) row[5].addColorStop(t, c);
    }
    ctx.fillStyle = row[5];
    ctx.fillRect(s - 1.6, y - h * 0.2, e - s + 3.2, h); // 下の れつと かさねて すきまを 出さない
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
    const bend = (a - 0.5) * L * 0.14;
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

// けものの 目: くらい 玉の 上を、上まぶたが なだらかな 弓なりに かくした 形。玉が ぜんぶ 見えると ぬいぐるみの ボタンに 見える ため。
// とがった 目がしら・まゆ・下まぶたの ふくろは 描かない（人の 目に 見える）。まぶたの ふちも 線では かこまず、かげだけで 見せる。光は まぶたの すぐ 下に 小さく 1つ。
// flat ＝ 下の ふくらみ、cut ＝ まぶたの ふちの 高さ（どちらも r に たいする 比）、lid ＝ まぶたの 毛の 色、look ＝ よこを 見る むき（光と すける 茶色を ずらす）
function darkEye(ctx, x, y, r, tilt, { flat = 0.92, cut = 0.5, lid = '150,108,74', skin = '30,20,16', halo = 0.5, glow = '92,58,36', look = -0.2 } = {}) {
  const [co, si] = [Math.cos(tilt) * r, Math.sin(tilt) * r];
  const P = (u, v) => [x + u * co - v * si, y + u * si + v * co];
  const eye = (k, v) => [[-1, 0.02], [-0.74, -cut * 0.74], [-0.1, -cut], [0.56, -cut * 0.84], [0.98, -0.04], [0.9, flat * 0.46], [0.52, flat * 0.86], [0, flat], [-0.54, flat * 0.84], [-0.9, flat * 0.46]].map(([a, b]) => P(a * k, b * k + v));
  ctx.fillStyle = rgrad(ctx, ...P(0, 0.1), r * 1.8, [`rgba(${skin},${halo})`, `rgba(${skin},${halo})`, `rgba(${skin},${halo * 0.35})`, `rgba(${skin},0)`]);
  ctx.fillRect(x - r * 1.9, y - r * 1.9, r * 3.8, r * 3.8);
  // 上まぶた: 玉の 上に のる あつみ。うすい 毛の 色の 帯を ぼかして おく
  const lidAt = (v, w, a) => shape(ctx, snake([P(-1.16, 0.0 + v), P(-0.6, -cut * 0.9 + v), P(0.05, -cut * 1.12 + v), P(0.66, -cut * 0.9 + v), P(1.16, -0.02 + v)], [0, w * r, w * r * 1.2, w * r, 0], 18).outline, a);
  for (const w of [0.62, 0.4, 0.2]) lidAt(-0.3, w, `rgba(${lid},0.2)`);
  for (const k of [1.2, 1.1]) shape(ctx, eye(k, 0), `rgba(${skin},0.45)`);
  const ball = eye(1, 0);
  shape(ctx, ball, '#0e0a09');
  within(ctx, ball, () => {
    ctx.fillStyle = rgrad(ctx, ...P(-look, flat * 0.7), r * 0.9, [`rgba(${glow},0.55)`, `rgba(${glow},0.2)`, `rgba(${glow},0)`]); // 下の ほうだけ ちゃ色が すける
    ctx.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
    ctx.fillStyle = rgrad(ctx, ...P(look, 0), r * 0.6, ['rgba(150,164,188,0.24)', 'rgba(150,164,188,0.1)', 'rgba(150,164,188,0)']); // 空の うつりこみは うすく
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    for (const w of [0.7, 0.44]) lidAt(0.02, w, 'rgba(4,3,3,0.5)'); // まぶたの おとす かげ
  });
  disc(ctx, ...P(look - 0.1, -cut + 0.46), r * 0.12, 'rgba(246,248,255,0.85)');
}
// 頭を くびに とけこませて ぬる: 切りぬく 形を 外へ 1まわりずつ ひろげ、外ほど うすく かさねる。
// 顔の りんかくを 1本で 切ると お面を のせた ように 見えるので、くびの がわだけ ふちを ぼかす
function paintMelt(ctx, R, rims) {
  rims.forEach((P, i) => {
    ctx.save();
    ctx.globalAlpha = (i + 1) / rims.length; // 外の まわりから 順に。さいごの 1まわりは すけない
    paintRelief(ctx, { ...R, forms: [P] });
    ctx.restore();
  });
}
// 点の 列 a と b の 間（ぼかす ふちを 何まわりか 作る）
const between = (a, b, t) => a.map((p, i) => [mix(p[0], b[i][0], t), mix(p[1], b[i][1], t)]);
// ふちの やわらかい もよう: 同じ 形を はばを かえて うすく 何まいも かさねる（relief の 色は マス目なので、明るい もようの ななめの ふちが かいだんに 見える ところは こちらで ぬる）
function softLine(ctx, L, w, c, a = 0.3, ks = [1.7, 1.35, 1, 0.65]) {
  for (const k of ks) shape(ctx, snake(L, w.map((v) => v * k), 22).outline, `rgba(${c},${a})`);
}
// 先細りの 毛の たば [x, y, むき, 長さ, いちばん ふとい ところの 太さ, まがり]。根もとも 細くする（太い ままだと 切った おびが ならんで 見えた）
function locks(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, a, l, w, b] of list) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const P = (t, o) => [x + c * l * t - s * (b * t * t + o), y + s * l * t + c * (b * t * t + o)];
    ctx.moveTo(...P(0, -w * 0.12));
    ctx.lineTo(...P(0.35, -w * 0.46));
    ctx.lineTo(...P(0.7, -w * 0.26));
    ctx.lineTo(...P(1, 0));
    ctx.lineTo(...P(0.7, w * 0.26));
    ctx.lineTo(...P(0.35, w * 0.46));
    ctx.lineTo(...P(0, w * 0.12));
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
}
// ---------- 2種で 使う 部品 ----------
// ひづめ: 先の とがった つめが 2つ。ほそい あしに あわせて 小さく 描く（大きいと ブーツを はいた ように 見える）
// (x, y) ＝ じめんに つく まんなか、w ＝ はば、h ＝ 高さ、lean ＝ 上の ふちの よこずれ（あしの かたむきに あわせる）
function hoof(ctx, x, y, w, h, lean, tone, far = false) {
  const [a, b] = [x - w / 2, x + w / 2];
  const t = y - h;
  const c = far ? tone.map((v) => v * 0.72) : tone;
  const g = lgrad(ctx, a, t, b, y, [css(c[0] * 1.5, c[1] * 1.5, c[2] * 1.5), css(...c), css(c[0] * 0.5, c[1] * 0.5, c[2] * 0.5)]);
  shape(ctx, [[x - w * 0.02 + lean, t], [b - w * 0.1 + lean, t + h * 0.06], [b, y - h * 0.3], [b - w * 0.03, y, 1], [x - w * 0.1, y, 1], [x - w * 0.12, y - h * 0.5]], g, css(c[0] * 0.4, c[1] * 0.4, c[2] * 0.4), 0.2);
  shape(ctx, [[a + w * 0.16 + lean, t + h * 0.06], [x + w * 0.04 + lean, t], [x + w * 0.02, y - h * 0.5], [x - w * 0.06, y, 1], [a - w * 0.06, y, 1], [a + w * 0.04, y - h * 0.5]], g, css(c[0] * 0.4, c[1] * 0.4, c[2] * 0.4), 0.2);
  stroke(ctx, [[a + w * 0.24 + lean, t + h * 0.3], [a + w * 0.12, y - h * 0.3]], `rgba(255,244,228,${far ? 0.06 : 0.13})`, w * 0.07);
}
// ひづめの はえぎわに あしの 毛を すこし かぶせる（まっすぐな さかい目は くつに 見える）
function cuffs(ctx, key, list, color, len = 1.7) {
  locks(ctx, once(key, () => list.flatMap(([x0, x1, y], q) => tufts([[x0, y], [x1, y]], 46, 2590 + q, { a: 1.6, spread: 0.5, len, w: 0.3, jit: 0.35 }))), color);
}
// みみ: おわんの 形。うらがわの 毛の 色 → 中の くぼみ → 前の ふちから 中へ のびる 毛。毛は 1本ずつ（ふちを 同じ はばで ぬると 作りものに 見える）
function earCup(ctx, { out, hole, root, tip, back, deep, rim, inner = 190, seed, dim = 1, w = 0.16 }) {
  const c = (v, a = 1) => css(v[0] * dim, v[1] * dim, v[2] * dim, a);
  shape(ctx, out, lgrad(ctx, root[0], root[1], tip[0], tip[1], back.map((v) => c(v))));
  within(ctx, out, () => {
    shape(ctx, hole, lgrad(ctx, root[0], root[1], tip[0], tip[1], deep.map((v) => c(v))));
    const rnd = seeded(seed);
    const H = snake(hole.concat([hole[0]]), [0, 0], 120).c; // ふちを おなじ 間かくで たどる（点の こんだ 先だけ 毛が かたまらない）
    const far = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
    const dir = Math.atan2(tip[1] - root[1], tip[0] - root[0]);
    // なんこつの ひだ（つけねから 先へ、両はしを ほそく して 何まいか かさねる。同じ 太さの 線は 切りこみに 見える）
    for (const [o, l] of [[-0.3, 0.78], [0.02, 0.86], [0.32, 0.74]]) {
      const P = (t, k) => [root[0] + Math.cos(dir + o * k) * far * t, root[1] + Math.sin(dir + o * k) * far * t];
      for (const k of [1, 0.66, 0.34]) shape(ctx, snake([P(0.14, 1.1), P(0.45, 1.2), P(l, 0.7)], [0, far * 0.1 * k, far * 0.08 * k, 0], 14).outline, c(deep[0], 0.24));
    }
    for (const [n, len, k, a] of [[inner, 0.3, 1, 0.55], [inner * 0.6, 0.42, 1, 0.4], [inner * 0.3, 0.3, 0.55, 0.35]]) {
      ctx.beginPath();
      for (let q = 0; q < n; q++) {
        const [x, y] = H[Math.floor(rnd() * H.length)];
        // ふちから 中の ほうへ、先に なびく
        const mx = mix(root[0], tip[0], 0.55);
        const my = mix(root[1], tip[1], 0.55);
        const d = Math.atan2(mix(my - y, Math.sin(dir) * far * 0.5, 0.45), mix(mx - x, Math.cos(dir) * far * 0.5, 0.45)) + (rnd() - 0.5) * 0.6;
        const on = ((x - root[0]) * Math.cos(dir) + (y - root[1]) * Math.sin(dir)) / far;
        const l = far * len * (0.25 + rnd() * 0.75) * clamp(1.25 - on, 0.2); // 先に 近いほど みじかい（ふちを こえて 外へ 出ない）
        ctx.moveTo(x - Math.cos(d) * 0.5, y - Math.sin(d) * 0.5);
        ctx.lineTo(x + Math.cos(d) * l * 0.5, y + Math.sin(d) * l * 0.5);
        ctx.lineTo(x + Math.cos(d + 0.25) * l, y + Math.sin(d + 0.25) * l);
      }
      ctx.strokeStyle = c(rim.map((v) => v * k), a);
      ctx.lineWidth = w;
      ctx.stroke();
    }
  });
}
// 線に そった 毛の たば: L の 上に n本。むき・長さ・太さを 1本ずつ かえる（同じだと くしに 見える）
function tufts(L, n, seed, { a, spread = 0.5, len, w, bend = 0, jit = 0.6 }) {
  const P = dense(L, 12, false);
  const rnd = seeded(seed);
  const val = (v, t) => (Array.isArray(v) ? mix(v[Math.floor(t * (v.length - 1) * 0.999)], v[Math.floor(t * (v.length - 1) * 0.999) + 1], (t * (v.length - 1) * 0.999) % 1) : v);
  return Array.from({ length: n }, () => {
    const t = rnd();
    const [x, y] = P[Math.floor(t * (P.length - 1))];
    const l = val(len, t) * (0.45 + rnd() * 0.75);
    return [x + (rnd() - 0.5) * 2 * jit, y + (rnd() - 0.5) * 2 * jit, val(a, t) + (rnd() - 0.5) * spread, l, w * (0.6 + rnd() * 0.7), (bend + (rnd() - 0.5) * 0.3) * l];
  });
}

// ---------- クーズー（オス） ----------
// 写真 kudu/02・04・07・10・12・16 で はかった 比。かたの 高さ 1 に たいして（ほんもの → 絵）:
//   どうの 長さ（むね〜しり）0.93〜1.0 → 1.0、むねの あつみ 0.47〜0.49 → 0.49、こしの 前の くびれ 0.35〜0.42 → 0.37、かたの こぶは くびの つけねの くぼみより 0.05 高い、
//   くびの まんなか 0.25〜0.32 → 0.28、あたまの 長さ 0.27〜0.30 → 0.28、みみ 0.14〜0.18 → 0.17（45度くらいに 立つ）、すね 0.05〜0.06 → 0.05、とび節の 高さ 0.33 → 0.33、
//   つのの たての 高さ 0.38〜0.45 → 0.45（後ろへ ななめに ねる）、つのの つけねの 太さは あたまの 長さの 0.23〜0.26 → 0.24、しっぽの 太さ 0.04 → 0.04。
//   あたまの 長さ 1 に たいして: はなさきの あつみ 0.22〜0.28 → 0.26、目の ところの あつみ 0.48〜0.52 → 0.53。
// 顔は ほぼ よこ顔に する: ほそながい 顔・後ろへ なびく つの・大きな みみが いちどに 見え、かげ絵でも クーズーと わかる ため。
const KUD_BODY = [
  // うなじ → くび → かたの 前の くぼみ → かたの こぶ → せなか → しり
  [-54, -31.2], [-48.4, -27.6], [-42, -22], [-35, -16.8], [-28, -13], [-22, -12], [-16, -13.8], [-9, -16.8], [-1, -17.4], [6, -15], [14, -11.4], [25, -8.4], [40, -6.8], [54, -7.4], [64, -5.2], [70.6, 0.6], [74, 9.6], [74.6, 20], [73.4, 29],
  // うしろあし: もも → とび節（うしろへ とがる）→ まっすぐな 下の あし → けづめの ふし → ほそい つなぎ
  [71.8, 38], [71.6, 46], [74, 54], [77.4, 59.4], [77, 64.4], [74, 71], [72, 79], [71.8, 85], [72.6, 88.6], [70.4, 92], [68.8, 96, 1], [63, 96, 1],
  [65, 91.4], [65.4, 88], [66.8, 82], [68, 74], [69.2, 67], [67.4, 61], [61.4, 54.4], [54.4, 47.8], [48.6, 42], [43, 37.6],
  // おなか → ひじ → まえあし（ひざの ふくらみ → ほそい すね → ふし → つなぎ）
  [32, 36.4], [17, 37.6], [4, 39.4], [-4.8, 42], [-9, 47.6], [-11.4, 53.4], [-13, 58.4], [-13, 62.6], [-12.8, 66.2], [-13.8, 70.4], [-14.8, 76], [-14.6, 82], [-13.7, 86.8], [-13.8, 89.2], [-15, 92.2], [-16, 96, 1], [-21.8, 96, 1],
  [-20.6, 91.6], [-20.8, 88], [-20, 83], [-20, 76], [-20.6, 70.6], [-22.2, 66], [-22.6, 62], [-21.8, 57.6], [-22.8, 52], [-25, 45.6], [-26, 40],
  // むね → のど
  [-29.4, 35.6], [-34, 28.6], [-39, 20.6], [-44.4, 12.4], [-50, 4.2], [-54.6, -3.8], [-58, -10.8], [-60, -18],
];
const KUD_TAIL = snake([[64, -2], [70, 1.4], [74, 8.6], [75.8, 18], [75.6, 28], [74.8, 37]], [4, 4.6, 4.8, 4.8, 4.6, 3], 26).outline;
// わきの 白い たてじま: 太さも 間も 長さも ばらばら。うしろの ものほど 下が 前へ ながれる（写真 02・16）
const KUD_STRIPES = [
  [[8.4, -11.6], [9.6, 2], [9.6, 15], [8.4, 26], 0.85], [[16.8, -8.6], [18.2, 5], [18.4, 18], [17, 32], 1.1], [[25, -4.6], [26.8, 5], [27, 14], [25.8, 23], 0.75],
  [[33.6, -5], [35.6, 6], [35.4, 18], [33, 31], 1.1], [[42.6, -5.6], [44.4, 4], [43.8, 15], [41, 27], 0.9], [[50.4, -6.6], [52.4, 3], [51.6, 12], [48.8, 21], 0.75], [[58, -6.2], [60.6, 2], [60.4, 11], [57.8, 20], 0.95], [[64.6, -4], [67.4, 2], [68, 8], [66.6, 15], 0.65],
];
const KUD_COAT = () => relief({
  base: KUD_BODY,
  step: 1.45,
  row: 0.9,
  fine: [42, 96, 0.6],
  tol: 3.2,
  puffs: 17,
  color: [146, 131, 116],
  cool: [0.9, 0.9, 0.98],
  warm: [1.05, 1.01, 0.95],
  contrast: 0.62,
  over: [
    { pts: [[46, -3], [58, -6], [67, -2], [72, 9], [72.6, 24], [70, 40], [72, 53], [63.6, 52], [54, 42], [46.6, 29], [43, 12]], root: [68, 58, 60, 30], rise: 0.5, k2: 0.2 }, // こし・もも
    { pts: KUD_TAIL, root: [64, -5, 72, 10], lift: 7, out: 1, k: 1.2 }, // しっぽ
    // かたから うで: かたの ほね（こぶの すぐ 下）→ かたの 先（くびの 前の ほう）→ ひじ。からだの つつに 足を さした ように 見せない
    { pts: [[-4, -10], [2, -2], [3, 10], [1, 21], [-3, 30], [-8, 38], [-11.6, 45], [-14.4, 53], [-17.4, 57], [-20, 52], [-22, 45], [-24.6, 38], [-29, 31], [-31.6, 24], [-30.4, 14], [-25, 4], [-16, -7]], root: [-8, -14, -15, 14], rise: 0.25, k2: 0.5 },
  ],
  relief: [
    { e: [-12, 2, 5, 15, 0.42], h: 1.5 }, { e: [-26, 24, 6.4, 6, -0.3], h: 2 }, { e: [-9, 29, 6.4, 8, 0.5], h: 1.7 }, // かたの ほね・かたの 先・うでの うしろの きんにく
    { L: [[-10, -8], [-17, 6], [-23.6, 18]], w: 1.8, h: 0.7, groove: true }, // かたの ほねの みね
    { L: [[-22, 31], [-15.4, 27.6], [-9, 20]], w: 2.4, h: 0.8, groove: true }, // うでの つけねの くぼみ
    { L: [[-20, 42], [-17.6, 50], [-17.4, 57]], w: 1.3, h: 0.6, groove: true }, // 前うでの すじ
    { e: [26, 15, 22, 15], h: 2.4 }, { e: [62, 12, 9, 13], h: 2 }, { e: [60, 32, 8, 12, 0.3], h: 1.6 },
    { e: [-13, 40, 5, 7], h: 1.2 }, // ひじ
    { L: [[5, -6], [8, 10], [5.4, 26], [-2, 40]], w: 4.6, h: 1.2, groove: true }, // かたの うしろ
    { L: [[50, 41], [45.6, 30], [45.6, 14]], w: 4.8, h: 2.1, groove: true }, { L: [[46, 2], [53, 6], [63, 6]], w: 2.6, h: 0.8, groove: true }, { e: [49, -2, 4, 2.6, 0.3], h: 0.9 }, { L: [[69, 42], [65, 30], [67, 16]], w: 2.4, h: 0.9, groove: true }, // わきばらの くぼみ・こしの ほね・ももの すじ
    { L: [[-21, -10], [-28, 3], [-34, 16], [-34, 27]], w: 3.6, h: 1.3, groove: true }, { L: [[-29, -11], [-34, 0], [-38.6, 12]], w: 1.5, h: 0.5, groove: true }, { L: [[-35, -14], [-39, -3], [-43, 8]], w: 1.4, h: 0.35, groove: true }, // くびと かたの さかいと、くびの つけねの しわ
    { L: [[-49, -16], [-48, -6], [-42, 7]], w: 4, h: 0.8, groove: true }, { L: [[30, 37], [38, 29], [41, 17], [38, 4]], w: 4, h: 0.5, groove: true },
    ...[13, 20, 27].map((x) => ({ L: [[x, 2], [x + 3.4, 16], [x + 1.4, 31]], w: 2, h: 0.55, groove: true })), // うすく あばら
    { e: [-18, 62.4, 4, 4], h: 1.3 }, { e: [74, 59.6, 3, 3], h: 1.1 }, // ひざ・とび節
    { L: [[-15.6, 70], [-16.2, 78], [-16, 86]], w: 1, h: 0.7, groove: true }, { L: [[72.2, 64], [70.8, 74], [69.4, 85]], w: 1, h: 0.7, groove: true }, // けんの みぞ
    { e: [-16.6, 88.4, 3, 2], h: 1 }, { e: [69.2, 88.2, 3, 2], h: 1 }, // けづめの ふし
    { L: [[69, 54], [66, 44], [66, 32]], w: 2.4, h: 0.8, groove: true },
  ],
  paint: [
    { L: [[-51, -27], [-33, -14.4], [-20, -10], [-6, -14.6], [14, -8.6], [52, -5.6]], w: 6, c: [118, 98, 80], a: 0.5, soft: 0.95 }, // せなかは こい
    { L: [[-53, -18], [-44, -6], [-33, 10]], w: [10, 12, 10], c: [134, 126, 118], a: 0.9, soft: 0.95 }, // くびは はいいろ（年とった オスほど 青みの はいいろ）
    { e: [-12, 12, 14, 20], c: [141, 131, 121], a: 0.75, soft: 0.95 },
    { e: [34, 8, 26, 13], c: [160, 138, 115], a: 0.5, soft: 0.95 }, { e: [64, 16, 8, 16], c: [158, 134, 110], a: 0.4, soft: 0.95 },
    { L: [[-4, 42], [20, 37], [44, 35.6]], w: 2.6, c: [112, 94, 80], a: 0.4, soft: 0.95 }, // おなかの 下
    { L: [[-19.4, 64], [-17.6, 78], [-18, 96]], w: 7, c: [176, 149, 120], a: 0.9, soft: 0.6 }, { L: [[66, 50], [73, 61], [69, 96]], w: [5, 6, 7], c: [174, 147, 118], a: 0.9, soft: 0.7 }, // ひざから 下は 明るい 黄ちゃ
    { L: [[-20.4, 46], [-19.2, 53.6], [-19.4, 60]], w: [0.8, 4, 4], c: [70, 57, 49], a: 0.9, soft: 0.95 }, // ひざの すぐ 上の くろっぽい ところ（オスの しるし）
    { L: [[-13.4, 56], [-13, 68], [-14.8, 86]], w: [0.8, 1.6, 1.2], c: [220, 203, 182], a: 0.6, soft: 0.95 }, { L: [[50, 41], [58, 48.6], [66.6, 62], [67, 84]], w: [2.4, 2.4, 1.6, 1.2], c: [222, 206, 186], a: 0.6, soft: 0.95 }, // 内がわは 白っぽい
    { e: [-16.8, 91.4, 5, 2.2], c: [112, 88, 68], a: 0.6, soft: 0.9 }, { e: [69, 91.4, 5, 2.2], c: [112, 88, 68], a: 0.6, soft: 0.9 },
    { L: [[-58, -10], [-53, -2], [-44, 11], [-34, 28]], w: [5, 4, 4, 4], c: [92, 79, 70], a: 0.65, soft: 0.95 }, // のどの ふさの つけねの かげ
    { L: [[-60, -14], [-50, -14.6], [-45.6, -20]], w: [5, 4.4, 2], c: [82, 71, 63], a: 0.75, soft: 0.95 }, // あごと ほおの 下の かげ（あたまが 前に 出て 見える）
    { on: 2, L: [[68, -2], [75, 10], [76, 36]], w: [3, 3, 3.4], c: [126, 102, 82], a: 0.7, soft: 0.8 },
    { on: 2, L: [[73.4, 9], [73.6, 20], [73.2, 33]], w: [0.4, 1.4, 1.5], c: [236, 226, 210], a: 0.9, soft: 0.6 }, // しっぽの うらは 白い
  ],
});
const KUD_FORE2 = [[-46, 12, 1], [-43.4, 26], [-42, 38], [-43.4, 47], [-45.2, 54], [-47.4, 59.4], [-47.8, 64], [-47.4, 68], [-49.6, 74.6], [-51.6, 81], [-53.8, 86.4], [-54.2, 89.6], [-57.2, 93.8, 1], [-51.8, 95.2, 1], [-48.6, 90.4], [-47.4, 87], [-46.4, 82], [-43.6, 75], [-41, 68.4], [-39, 64.6], [-38.6, 60], [-36.4, 54], [-33, 45], [-27, 35], [-21, 24, 1]];
const KUD_HIND2 = [[37, 14, 1], [38, 30], [42.4, 38], [48, 46], [53, 53], [54.8, 60], [53, 68], [50.6, 76], [48.8, 83], [47.4, 87], [46.8, 90], [43.8, 93.8, 1], [49.4, 94.2, 1], [52.8, 90], [54.2, 86], [55, 81], [57.4, 74], [61, 66], [63, 60], [62, 54], [60, 46], [60, 36], [65, 14, 1]];
const KUD_LEGS2 = () => relief({
  base: [...KUD_FORE2, ...KUD_HIND2],
  step: 1.25,
  row: 0.7,
  tol: 3.2,
  color: [132, 112, 94],
  dim: 0.8,
  contrast: 0.7,
  cool: [0.9, 0.9, 0.98],
  relief: [{ e: [-44, 62, 4, 3.8], h: 1.3 }, { e: [60, 59, 3, 3], h: 1 }, { L: [[-43, 69], [-47, 79], [-50, 88]], w: 1, h: 0.6, groove: true }, { L: [[58.6, 65], [54.6, 76], [52, 87]], w: 1, h: 0.6, groove: true }],
  paint: [
    { L: [[-37, 22], [-38.4, 44]], w: 12, c: [74, 62, 54], a: 0.75, soft: 0.95 }, { L: [[49, 24], [56, 46]], w: 13, c: [84, 70, 60], a: 0.75, soft: 0.95 },
    { L: [[-43, 64], [-53, 96]], w: 6, c: [176, 147, 117], a: 0.9, soft: 0.6 }, { L: [[59, 58], [49, 94]], w: 6, c: [174, 145, 115], a: 0.9, soft: 0.6 },
    { L: [[-41, 46], [-43, 57]], w: [5, 4], c: [66, 54, 47], a: 0.8, soft: 0.8 },
    { e: [-51.4, 90, 5, 2.2], c: [104, 82, 64], a: 0.6, soft: 0.9 }, { e: [50, 89.4, 5, 2.2], c: [104, 82, 64], a: 0.6, soft: 0.9 },
  ],
});
// 顔は「はなさきから うなじへ u、ひたいの ほうへ v」の ものさしで かき、ここで ななめに おく（長さと あつみの 比を 写真と くらべやすい。1.06 ＝ 顔ぜんたいの 大きさ）
const KUD_TILT = 0.42;
const KH = (u, v) => [-83.6 + (u * Math.cos(KUD_TILT) - v * Math.sin(KUD_TILT)) * 1.06, -12 - (u * Math.sin(KUD_TILT) + v * Math.cos(KUD_TILT)) * 1.06];
const kh = (list) => list.map(([u, v]) => KH(u, v));
const khE = (u, v, a, b, rot = 0) => [...KH(u, v), a, b, rot - KUD_TILT];
// 前の ふち（はな → ひたい）と 下の ふち（ほお → あご → くち）。間の くびの がわは とけこませる
const KUD_TOP = [[-0.5, -0.6], [-0.2, 0.8], [0.7, 1.9], [2.6, 2.5], [6, 2.9], [10, 3.8], [14, 5], [17.4, 6.5], [20.4, 7.8], [24, 8.2], [28, 7.2]];
const KUD_JAW = [[22.6, -8.9], [18, -8.3], [13, -7.2], [9, -6.2], [5.8, -5.6], [3.4, -5.4], [1.5, -4.8], [0.9, -3.4], [0.5, -2.4], [-0.4, -1.8]];
const KUD_RIM = [[30.4, 3.4], [30.6, -1], [29.4, -5.2], [26.6, -8]]; // ほおの うしろ（ぼかす ふちの 内がわ）
const KUD_RIMO = [[34.4, 2.4], [38, -2], [35, -7.4], [28, -9.6]];
const KUD_SKULL = () => relief({
  base: kh([...KUD_TOP, [33, 5], [40, 3], [42, -5], [37, -13], [29, -13.6], ...KUD_JAW]),
  step: 0.6,
  row: 0.6,
  tol: 3.2,
  puffs: 34,
  color: [134, 120, 106],
  cool: [0.9, 0.9, 0.98],
  warm: [1.05, 1.01, 0.95],
  contrast: 0.72,
  ao: 0.1,
  relief: [
    { e: khE(3, -0.6, 3.4, 2.6), h: 1 }, // はなづら
    { e: khE(21.6, 4.8, 4.6, 1.5, -0.1), h: 1 }, // 目の 上の ほね
    { e: khE(20.6, 1.4, 2.8, 2.2), h: -0.9 }, // 目の くぼみ
    { e: khE(24.4, -3.8, 5, 4.4), h: 1.3 }, // ほお
    { L: kh([[19.6, -1.6], [14, -2], [8, -1.9]]), w: 1.6, h: 0.7, groove: true }, // ほおぼねの 下
    { L: kh([[0.2, -2.3], [3.4, -2.7], [6.6, -2.9], [9.4, -2.6]]), w: 0.5, h: 0.8, groove: true }, // 口
    { L: kh([[29.6, 2], [30.2, -3], [27.4, -7.6], [22, -9]]), w: 2, h: 0.9, groove: true }, // ほおと くびの さかい
  ],
  paint: [
    { L: kh([[27, 6.4], [20, 6.4], [13, 3.6]]), w: [3.4, 3, 2], c: [86, 70, 58], a: 0.9, soft: 0.8 }, // ひたい
    { L: kh([[12, 2.6], [6, 1.4], [2, 0.6]]), w: [2.6, 2.4, 2], c: [80, 65, 56], a: 0.9, soft: 0.8 }, // はなすじ
    { L: kh([[18.6, -1.6], [12, -1.4], [7, -0.8]]), w: [2.6, 2.6, 2], c: [98, 82, 70], a: 0.85, soft: 0.9 }, // ほおの 前は こい
    { e: khE(25.4, -2, 4.6, 5), c: [152, 138, 124], a: 0.7, soft: 0.95 }, // 目の うしろから くびへ つづく はいいろ
    { L: kh([[17, -6.4], [10, -5]]), w: [2.4, 1.6], c: [124, 107, 92], a: 0.7, soft: 0.95 },
    { L: kh([[18, -8.4], [12, -6.8], [6, -5.4]]), w: [1.6, 1.2, 0.8], c: [82, 69, 60], a: 0.7, soft: 0.95 }, // あごの 下
    { L: kh([[1.2, -4.2], [4, -4.6], [7.4, -4.4]]), w: [1.1, 1.1, 0.4], c: [242, 236, 226], a: 0.7, soft: 0.95 }, // あご
    { L: kh([[0, -1.5], [3, -1.6], [6.4, -2]]), w: [0.8, 0.8, 0.4], c: [244, 238, 228], a: 0.6, soft: 0.95 }, // 上くちびる
    // 目の あいだの 白い すじ: 目がしらから はなすじへ 下りながら 太くなり、むこうの 目へ 上がる 短い うでが ふちに のぞく（上から 見ると Vの字）
    { L: kh([[18.2, 1.9], [15.6, 2.2], [13, 2.5], [11, 3]]), w: [0.4, 0.7, 0.95, 1], c: [226, 214, 200], a: 0.45, soft: 0.95 },
    { L: kh([[11, 3], [12.4, 4.2], [14, 5]]), w: [1, 0.7, 0.4], c: [226, 214, 200], a: 0.4, soft: 0.95 },
    { e: khE(20.8, 3.6, 2.6, 0.7, -0.1), c: [176, 160, 142], a: 0.6, soft: 0.95 }, { e: khE(21, -1, 2.4, 0.7), c: [184, 168, 150], a: 0.6, soft: 0.95 }, // 目の まわりの うすい 毛
  ],
});
const KUD_FLOW = flowOf([
  [-49, -21, 0.9], [-30, -12, 0.8], [-46, -2, 1.3], [-36, 18, 1.2], [-12, 10, 1.1], [-14, 34, 1.4], [14, 0, 0.4], [24, 20, 0.7], [28, 36, 0.5], [56, 0, 0.5], [64, 16, 1.2], [56, 36, 1.1], [69, 48, 1.3], [-17, 60, 1.6], [-16, 85, 1.6], [71, 75, 1.8], [75, 20, 1.6],
]);
const KUD_FACEFLOW = flowOf([[2, 1, -0.2], [12, 3, -0.3], [22, 6, -0.5], [12, -4, 0.2], [22, -5, 0.5], [28, 0, 0.1], [36, -2, 0.7], [4, -4, 0.2]].map(([u, v, a]) => [...KH(u, v), a]));
// らせんの つの。後ろへ ななめに のびる じくの まわりを まわる「3つの 向きの ある 形」として 計算する（平らな 線を くねらせると 針金に 見え、どこが 手前か わからない）。
//   じくが 45度 くらいに ねて いるので、つのは「上へ → 後ろへ → 上へ → 後ろへ」と かいだんの ように のびる（写真 02・07・12）。
// きれの 形は しずく形: 角（りょう）が 1本 あり、つのと いっしょに まわって いく（クーズーの つのの いちばんの とくちょう）。
// ぬりは つのを よこぎる 細い おびを 根もとから 先へ ならべ、おびの 中を 明るさの グラデーションに する（マスごとに ぬると あみ目の かごに 見えた）
const spiralHorn = ({ at, to, side, R, w0, turns }) => {
  const n = 120;
  const m = 24;
  const len = Math.hypot(to[0], to[1]);
  const [ax, ay] = [to[0] / len, to[1] / len];
  const [ex, ey] = [ay, -ax]; // じくに まっすぐ、前うえの むき
  const swing = (t) => 2 * PI * turns * t ** 1.2;
  const mid = (t) => { // まん中の 線（z ＝ 手前）
    const r = R * smooth(t / 0.2 + 0.12) * (1 - 0.42 * t);
    const s = Math.sin(swing(t)) * r;
    return [at[0] + to[0] * t + ex * s, at[1] + to[1] * t + ey * s, (1 - Math.cos(swing(t))) * r * side * 0.9];
  };
  const keel = Array.from({ length: m }, (_, q) => { const a = (q / m) * 2 * PI - 0.7; return Math.atan2(Math.sin(a), Math.cos(a)); });
  const ring = keel.map((k, q) => { const g = 0.94 + 0.3 * Math.exp(-((k / 0.4) ** 2)); const a = (q / m) * 2 * PI; return [Math.cos(a) * g, Math.sin(a) * g]; });
  const norm = ring.map((_, q) => { const [a, b] = [ring[(q + m - 1) % m], ring[(q + 1) % m]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const bands = [];
  let along = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [c, a, b] = [mid(t), mid(Math.max(0, t - 0.006)), mid(Math.min(1, t + 0.006))];
    let T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...T);
    along += (l / (t === 0 || t === 1 ? 0.006 : 0.012)) / n;
    T = T.map((v) => v / l);
    const [s, k] = [Math.sin(swing(t)), -Math.cos(swing(t)) * side];
    const r = [ex * s, ey * s, k];
    const d = r[0] * T[0] + r[1] * T[1] + r[2] * T[2];
    let U = r.map((v, q) => v - T[q] * d);
    const ul = Math.hypot(...U);
    U = U.map((v) => v / ul);
    const V = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]].map((v) => v * side);
    const tl = Math.hypot(T[0], T[1]) || 1;
    const [px, py] = [-T[1] / tl, T[0] / tl]; // おびの はばの むき
    const w = w0 * (1 - t ** 1.9) * (1 - 0.12 * t) + 0.3;
    const tip = smooth((t - 0.95) / 0.03); // 先だけ すりへって ぞうげ色
    const f = smooth(t / 0.7);
    const tone = [[118, 88, 232], [104, 77, 214], [88, 67, 180]].map(([p, q, e]) => mix(mix(p, q, f), e, tip));
    const rings = 1 + Math.sin(along * 2.3 + Math.sin(along * 0.7)) * 0.06 * clamp(1 - t * 3.4); // 根もとだけ うすい よこの わ
    const near = [];
    let [lo, hi] = [0, 0];
    for (let q = 0; q < m; q++) {
      const o = [0, 1].map((e) => (U[e] * ring[q][0] + V[e] * ring[q][1]) * w);
      const x = o[0] * px + o[1] * py;
      lo = Math.min(lo, x); hi = Math.max(hi, x);
      const N = [0, 1, 2].map((e) => U[e] * norm[q][0] + V[e] * norm[q][1]);
      if (N[2] < -0.12) continue; // うらがわは 描かない
      const lit = Math.max(0, -0.48 * N[0] - 0.62 * N[1] + 0.62 * N[2]);
      const sheen = Math.max(0, -0.27 * N[0] - 0.35 * N[1] + 0.9 * N[2]) ** 9 * 20;
      const v = (0.36 + 0.78 * lit) * rings * (1 + 0.42 * Math.exp(-((keel[q] / 0.3) ** 2)) - 0.16 * Math.exp(-(((Math.abs(keel[q]) - 0.62) / 0.26) ** 2))) * mix(0.62, 1, smooth(t / 0.06));
      near.push([x, css(...tone.map((h) => h * v + sheen))]);
    }
    near.sort((p, q) => p[0] - q[0]);
    bands.push({ c, z: c[2], a: [c[0] + px * lo, c[1] + py * lo], b: [c[0] + px * hi, c[1] + py * hi], stops: near.map(([x, h]) => [(x - lo) / (hi - lo), h]) });
  }
  return bands;
};
function drawHorn(ctx, B) {
  for (let i = 0; i < B.length - 1; i++) {
    const [p, q] = [B[i], B[Math.min(B.length - 1, i + 2)]]; // 1つ先の おびまで かさねて すきまの 線を 出さない
    const g = ctx.createLinearGradient(p.a[0], p.a[1], p.b[0], p.b[1]);
    for (const [t, c] of p.stops) g.addColorStop(t, c);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p.a[0], p.a[1]);
    ctx.lineTo(p.b[0], p.b[1]);
    ctx.lineTo(q.b[0], q.b[1]);
    ctx.lineTo(q.a[0], q.a[1]);
    ctx.closePath();
    ctx.fill();
  }
}
// わきの しまは うすい 線を 3まい かさねて ふちを ぼかし、そのあとで からだの 毛を 上から かける（毛の 中の もように 見える。白い 線だけを おくと チョークの 落書きに 見えた）
function kudStripes(ctx) {
  const sets = once('kudStripe', () => {
    const rnd = seeded(2504);
    const wide = [2.3, 1.5, 0.8].map((k) => KUD_STRIPES.map((s) => snake(s.slice(0, 4), [0.3, 0.9, 0.7, 1, 0.8, 0.9, 0.6, 0.1].map((w) => w * s[4] * k * (0.85 + rnd() * 0.3)), 24).outline));
    const fine = KUD_STRIPES.flatMap((s) => {
      const P = dense(s.slice(0, 4), 30, false);
      return Array.from({ length: 46 }, () => {
        const t = rnd() * 0.9;
        const [x, y] = P[Math.floor(t * (P.length - 1))];
        return [x + (rnd() - 0.5) * s[4] * 0.8, y + (rnd() - 0.5), 1.5 + (rnd() - 0.5) * 0.4, 1.4 + rnd() * 1.4, 0.28, 0];
      });
    });
    return [wide, fine, KUD_STRIPES.map((s) => [s[0][1], s[3][1]])];
  });
  // 下の はしは すっと きえる（ぷつりと 切れると はりつけた ひもに 見える）
  sets[0].forEach((list, i) => list.forEach((P, q) => {
    const c = (a) => `rgba(238,229,214,${[0.2, 0.34, 0.5][i] * a})`;
    shape(ctx, P, lgrad(ctx, 0, sets[2][q][0], 0, sets[2][q][1], [c(0.7), c(1), c(1), c(0.8), c(0)]));
  }));
  locks(ctx, sets[1], 'rgba(242,234,220,0.5)');
}
export const kudu = {
  group: 'bovid', level: 2, similar: ['eland', 'bongo', 'gemsbok'],
  box: [-87, -91, 81, 103],
  draw(ctx) {
    const body = once('kud', KUD_COAT);
    const legs = once('kudLegs2', KUD_LEGS2);
    const skull = once('kudSkull', KUD_SKULL);
    const hornN = once('kudHN', () => spiralHorn({ at: [-59.4, -28.4], to: [48, -52], side: 1, R: 5.2, w0: 3.2, turns: 2.2 }));
    const hornF = once('kudHF', () => spiralHorn({ at: [-65.4, -24.4], to: [23, -57.6], side: -1, R: 5, w0: 3, turns: 2.2 }));
    shape(ctx, ell(8, 99, 70, 2.4, 40), 'rgba(70,58,44,0.13)');
    // むこうがわの あし
    hoof(ctx, -56, 98, 7, 4.8, 1.4, [58, 48, 42], true);
    hoof(ctx, 45.4, 97.2, 7, 4.8, 1.2, [58, 48, 42], true);
    paintRelief(ctx, legs);
    drawHairs(ctx, once('kudLegHair', () => hairs(legs, 1700, 2501, () => 1.7, { len: 2 })), 0.2, 0.5);
    hoof(ctx, -19.8, 100.6, 7.2, 5.6, 0.9, [62, 50, 43]);
    hoof(ctx, 65, 100.6, 7.2, 5.6, 0.9, [62, 50, 43]);
    paintRelief(ctx, body);
    kudStripes(ctx);
    drawHairs(ctx, once('kudHair', () => hairs(body, 9200, 2502, KUD_FLOW, { len: 2, light: 0.2, dark: 0.18 })), 0.15, 0.5);
    drawHairs(ctx, once('kudFringe', () => fringe(body, 640, 2503, KUD_FLOW, { len: 1.3, out: 0.25, keep: (x, y) => (y > 88 || (x < -38 && y < 30) || (y > 34 && x > -14 && x < 56) ? 0 : 1) })), 0.22, 0.8);
    cuffs(ctx, 'kudCuff', [[-21.4, -16.4, 95.2], [63.4, 68.4, 95.2]], 'rgba(126,100,77,0.9)');
    kudCrest(ctx);
    kudTail(ctx);
    kudThroat(ctx);
    kudEarFar(ctx);
    drawHorn(ctx, hornF);
    kudLook(ctx, skull);
    earCup(ctx, KUD_EARN);
    within(ctx, KUD_EARN.out, () => { for (const w of [2.2, 1.2]) shape(ctx, snake(KUD_EARP([[0.3, 0.165], [0.46, 0.22], [0.64, 0.222], [0.8, 0.155], [0.93, 0.06], [0.99, -0.02]]), [0, 0.5 * w, 0.7 * w, 0.7 * w, 0.6 * w, 0.2], 20).outline, 'rgba(78,62,52,0.45)'); }); // 上の ふちだけ こい
    // みみの つけねに 毛を かぶせる（はりつけた 耳に 見せない）
    const fluff = once('kudEarRoot', () => [
      tufts(kh([[29, 2.6], [30.6, 0.6], [32.4, -1.6]]), 110, 2523, { a: [-0.9, -0.55, -0.2], spread: 0.6, len: 4, w: 0.42, jit: 1 }),
      tufts(kh([[30, 0.6], [31, -1.4], [32.6, -3.4]]), 110, 2525, { a: [-0.7, -0.5, -0.3], spread: 0.6, len: 4.4, w: 0.42, jit: 1.1 }),
      tufts(kh([[29.6, 2], [31, 0], [33, -1.6]]), 70, 2524, { a: [-0.9, -0.5, -0.1], spread: 0.6, len: 3.6, w: 0.34, jit: 0.9 }),
    ]);
    locks(ctx, fluff[0], 'rgba(128,112,98,0.85)');
    locks(ctx, fluff[1], 'rgba(146,130,115,0.8)');
    locks(ctx, fluff[2], 'rgba(178,162,144,0.6)');
    drawHorn(ctx, hornN);
    kudHornRoot(ctx);
  },
};
// みみ: とても 大きな、先の とがった 木の葉の 形。つのの うしろから ななめ 後ろ上へ 立つ（写真 06・07・12）。つけねは ほそい くき（太いと はりつけた スプーンに 見える）。
// 「つけねから 先へ s、前の ふちの ほうへ o」（どちらも 長さ 1 に たいする 比）で 形を 決め、ここで たてる
const kudEar = (x, y, turn, size, wide = 1) => (list) => list.map(([s, o]) => [x + (s * Math.cos(turn) + o * wide * Math.sin(turn)) * size, y + (s * Math.sin(turn) - o * wide * Math.cos(turn)) * size]);
const KUD_EARP = kudEar(-54, -24, -0.7, 19.8);
const KUD_EARN = {
  out: KUD_EARP([[-0.02, 0.02], [0.12, 0.08], [0.28, 0.17], [0.46, 0.235], [0.64, 0.235], [0.8, 0.17], [0.92, 0.08], [1, -0.02], [0.92, -0.12], [0.78, -0.2], [0.6, -0.25], [0.42, -0.24], [0.26, -0.17], [0.1, -0.08], [-0.02, -0.02]]),
  hole: KUD_EARP([[0.13, 0.03], [0.28, 0.12], [0.46, 0.195], [0.64, 0.2], [0.79, 0.14], [0.9, 0.05], [0.94, -0.02], [0.85, -0.07], [0.7, -0.12], [0.54, -0.15], [0.38, -0.13], [0.24, -0.07]]),
  root: KUD_EARP([[0.1, 0]])[0], tip: KUD_EARP([[0.97, 0.01]])[0],
  back: [[138, 120, 104], [126, 108, 93], [98, 80, 68]], deep: [[74, 50, 43], [146, 104, 90], [196, 160, 142]], rim: [240, 231, 218], seed: 2521, inner: 230,
};
// むこうの みみ: うらがわ（ちゃ色の 毛）が 見える
const KUD_EARFP = kudEar(-56, -25.4, -1.02, 16.6, 0.9);
function kudEarFar(ctx) {
  const P = KUD_EARFP([[0, 0.06], [0.2, 0.13], [0.42, 0.22], [0.62, 0.23], [0.8, 0.15], [0.93, 0.06], [1, -0.02], [0.9, -0.12], [0.74, -0.2], [0.54, -0.23], [0.3, -0.16], [0, -0.07]]);
  const [[ax, ay], [bx, by]] = KUD_EARFP([[0.5, 0.3], [0.5, -0.3]]);
  shape(ctx, P, lgrad(ctx, ax, ay, bx, by, ['#a08a76', '#86705f', '#5f4d42']));
  within(ctx, P, () => {
    const set = once('kudEarFar', () => [0, 1].map((q) => tufts(KUD_EARFP([[0.05, 0], [0.35, 0.06], [0.7, 0.02], [0.95, 0]]), 90, 2525 + q, { a: -1.02, spread: 0.3, len: 3, w: 0.22, jit: 3 })));
    locks(ctx, set[0], 'rgba(74,58,48,0.5)');
    locks(ctx, set[1], 'rgba(190,172,152,0.4)');
    stroke(ctx, KUD_EARFP([[0.5, 0.235], [0.64, 0.225], [0.8, 0.14], [0.94, 0.04]]), 'rgba(226,214,198,0.5)', 0.5); // 前の ふちの 白っぽい 毛
  });
}
// うなじから かたの こぶまでの 立った たてがみ と、せなかの 白っぽい 毛
function kudCrest(ctx) {
  const P = [[-48, -27], [-41.4, -21], [-33.6, -15.4], [-27, -12], [-21, -11.4], [-14.4, -13.8], [-7, -16.6], [0, -16.6], [7, -13.8], [15, -9.8]];
  const set = once('kudCrest', () => [
    tufts(P, 420, 2531, { a: [-0.3, -0.25, -0.3, -0.5, -0.9, -1.05, -0.8, -0.35, 0, 0.3], spread: 0.5, len: [3.4, 4.6, 4.6, 4, 4, 5.4, 6.4, 6.4, 5, 3], w: 0.42, bend: 0.2, jit: 0.5 }),
    tufts(P, 340, 2532, { a: [-0.2, -0.15, -0.2, -0.4, -0.8, -0.95, -0.7, -0.25, 0.1, 0.3], spread: 0.5, len: [3, 4, 4, 3.4, 3.4, 4.8, 5.8, 5.8, 4.4, 2.4], w: 0.28, bend: 0.2, jit: 0.5 }),
    tufts([[9, -12.4], [18, -8.6], [30, -6], [44, -5.6], [55, -6.6], [64, -4.6]], 150, 2533, { a: [0.3, 0.2, 0, -0.1, 0.1, 0.5], spread: 0.45, len: [5, 4, 2.6, 2.4, 2.8, 2.4], w: 0.36, jit: 0.7 }),
  ]);
  locks(ctx, set[0], 'rgba(84,65,52,0.85)');
  locks(ctx, set[1], 'rgba(176,146,114,0.75)');
  locks(ctx, set[2], 'rgba(232,221,204,0.5)');
}
// しっぽ: 上は 茶、うらの ふちは 白、先は くろい ふさ。おしりに そって まっすぐ たれる
function kudTail(ctx) {
  const set = once('kudTail', () => [
    tufts([[69, -2], [74, 6], [76.4, 16], [76.2, 30]], 70, 2541, { a: [0.7, 1.3, 1.6, 1.65], spread: 0.25, len: [3, 4, 5, 5], w: 0.5, jit: 0.8 }),
    tufts([[73.6, 12], [73.8, 22], [73.4, 32]], 40, 2542, { a: [1.5, 1.6, 1.7], spread: 0.25, len: 4, w: 0.4, jit: 0.4 }),
    tufts([[75.2, 31], [74.8, 37]], 60, 2543, { a: 1.65, spread: 0.3, len: 7.4, w: 0.8, jit: 1.1 }),
  ]);
  locks(ctx, set[2], '#2e2420');
  locks(ctx, set[0], 'rgba(122,98,79,0.7)');
  locks(ctx, set[1], 'rgba(242,234,222,0.75)');
}
// のどの たてがみ: あごから むねまで たれる 長い 毛。根もとは 白っぽく、先は くろっぽい
function kudThroat(ctx) {
  const P = [[-60.4, -14.6], [-57.4, -7], [-52.6, 1.4], [-46.6, 10], [-40, 19.4], [-33.6, 28.6]];
  const set = once('kudThroat', () => [
    tufts(P, 300, 2551, { a: [1.95, 1.88, 1.8, 1.7, 1.6, 1.5], spread: 0.36, len: [6, 10, 14.4, 16.4, 15, 9], w: 0.62, bend: 0.06, jit: 1.5 }),
    tufts(P, 420, 2552, { a: [1.85, 1.8, 1.75, 1.65, 1.55, 1.45], spread: 0.4, len: [5, 8, 11, 12, 11, 7], w: 0.36, bend: 0.06, jit: 2 }),
    tufts(P, 320, 2553, { a: [1.9, 1.85, 1.8, 1.7, 1.6, 1.5], spread: 0.4, len: [6, 10, 13, 14, 13, 8], w: 0.26, bend: 0.06, jit: 2 }),
  ]);
  // 下地: 毛の たばの すきまから 白い 紙が 見えない ように、くびの ふちに やわらかい かげを しく
  shape(ctx, snake(P.map(([x, y]) => [x + 0.6, y + 0.6]), [2.4, 4, 5, 5, 4, 2], 24).outline, 'rgba(92,76,66,0.9)');
  locks(ctx, set[0], 'rgba(74,59,50,0.9)');
  locks(ctx, set[1], 'rgba(216,203,187,0.62)');
  locks(ctx, set[2], 'rgba(124,102,84,0.7)');
}
function kudLook(ctx, skull) {
  const rims = once('kudRims', () => [1, 0.75, 0.5, 0.25, 0].map((t) => dense(kh([...KUD_TOP, ...between(KUD_RIM, KUD_RIMO, t), ...KUD_JAW]))));
  paintMelt(ctx, skull, rims);
  within(ctx, rims[2], () => {
    // 白い もよう: 目の あいだの すじ（むこうの 目へ 上がる うでが ふちに のぞく）・ほおの てん・くちびると あご。そのあと ふちを 毛で くずす
    softLine(ctx, kh([[18.4, 1.9], [15.6, 2.2], [13, 2.5], [10.6, 3.1]]), [0.3, 1, 1.5, 1.1], '244,237,227', 0.34);
    softLine(ctx, kh([[11.4, 2.8], [12.6, 4.1], [14, 5]]), [0.8, 1, 0.4], '238,230,218', 0.26);
    for (const [u, v, r, a] of [[21.5, -4.3, 1.9, 0.8], [16.9, -5.7, 1.5, 0.6]]) {
      const [x, y] = KH(u, v);
      ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(242,234,222,${a})`, `rgba(242,234,222,${a * 0.75})`, 'rgba(242,234,222,0)']);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    softLine(ctx, kh([[0.4, -1.5], [2.6, -1.6], [5, -1.9], [8, -2.3]]), [0.9, 1.1, 0.6, 0], '244,238,228', 0.24);
    softLine(ctx, kh([[0.8, -3.9], [2.8, -4.4], [5.4, -4.6], [9.4, -4.9]]), [1.4, 1.9, 1.2, 0], '242,236,226', 0.26);
    drawHairs(ctx, once('kudFaceHair', () => hairs(skull, 3600, 2561, KUD_FACEFLOW, { len: 1.3, light: 0.26, dark: 0.24 })), 0.12, 0.55);
    const set = once('kudWhite', () => [
      tufts(kh([[18, 1.9], [15, 2.2], [11.4, 2.9]]), 150, 2562, { a: [-0.5, -0.4, -0.3], spread: 0.6, len: [0.7, 1.2, 1.5], w: 0.2, jit: 0.7 }),
      tufts(kh([[20.6, -3.4], [21.8, -5]]), 46, 2564, { a: 0.4, spread: 0.5, len: 1.2, w: 0.18, jit: 0.6 }),
      tufts(kh([[16, -5.4], [17, -6]]), 20, 2565, { a: 0.3, spread: 0.5, len: 1, w: 0.16, jit: 0.5 }),
    ]);
    for (const s of set) locks(ctx, s, 'rgba(248,242,232,0.7)');
    // はな: くろい ひふは あなの まわりだけ。上は はなすじの 毛に とける（ふちの ある まるい はなに すると イヌに 見える）
    const [nx, ny] = KH(1.7, 0.3);
    ctx.fillStyle = rgrad(ctx, nx, ny, 3.2, ['rgba(38,29,27,0.95)', 'rgba(40,31,28,0.8)', 'rgba(44,34,31,0)']);
    ctx.fillRect(nx - 4, ny - 4, 8, 8);
    shape(ctx, kh([[1.3, 0.8], [2.1, 1.1], [2.8, 0.6], [2.6, 0], [2, 0.1], [1.5, 0.3]]), '#080505');
    stroke(ctx, kh([[1.4, 1.5], [2.4, 1.8], [3.4, 1.1]]), 'rgba(206,192,184,0.22)', 0.45);
    stroke(ctx, kh([[0.1, -2.4], [3.4, -2.8], [6.6, -3], [9, -2.7]]), 'rgba(40,28,24,0.75)', 0.3); // 口の はしは 上げない（わらい顔に なる）
  });
  darkEye(ctx, ...KH(20.6, 1.5), 1.65, -0.16, { flat: 0.66, cut: 0.52, lid: '176,158,140', look: -0.3 });
}
// つのの 根もとに ひたいの 毛を かぶせる（さしこんだ ぼうに 見せない）
function kudHornRoot(ctx) {
  const set = once('kudHornRoot', () => [
    tufts(kh([[20.8, 7], [24, 5], [27.4, 3.4], [30.6, 3.4]]), 300, 2571, { a: [-1.6, -1.5, -1.2, -0.8], spread: 0.6, len: 2.6, w: 0.32, jit: 1 }),
    tufts(kh([[21, 6.8], [24, 4.8], [27.4, 3.2], [30.6, 3.2]]), 150, 2572, { a: [-1.6, -1.5, -1.2, -0.8], spread: 0.6, len: 2.4, w: 0.24, jit: 1 }),
  ]);
  const back = once('kudHornBack', () => tufts([[-60.6, -26.6], [-58.4, -26.2], [-56, -25.6]], 90, 2573, { a: [-1.4, -1.1, -0.9], spread: 0.6, len: 3.2, w: 0.5, jit: 0.8 })); // つのと みみの 間も 毛で ふさがって いる
  locks(ctx, back, 'rgba(116,99,85,0.95)');
  locks(ctx, set[0], 'rgba(98,81,67,0.75)');
  locks(ctx, set[1], 'rgba(146,124,104,0.7)');
}

// ---------- キョン（オス） ----------
// 写真 muntjac/06・07・16（オス）、08・10・15 で はかった 比。こしの 高さ 1 に たいして（ほんもの → 絵）:
//   どうの 長さ 1.0〜1.1 → 1.07、どうの あつみ 0.56〜0.60 → 0.56、おなかから 下 0.40〜0.42 → 0.42、かたは こしより すこし 低い 0.92 → 0.92、
//   あたま（あご〜ひたい）0.36〜0.38 → 0.36、目の 高さは かたより 0.17〜0.25 上 → 0.17、目の ところの はば 0.27 → 0.27、
//   つのの 台 長さ 0.10〜0.14・はば 0.07〜0.08 → 0.11・0.08、つの 0.06〜0.10 → 0.10、みみ 0.17〜0.19 → 0.18、くび 0.30〜0.35 → 0.33、すね 0.055〜0.06 → 0.055、しっぽ 0.36〜0.47 → 0.41。
// イヌ くらいの 小さな シカ: せなかが 丸く、こしが 高く、くびは みじかく 太く、ももは 大きい。
// しせいは 「そっと 1歩」: 前あしを まげて 上げ、顔を こちらへ むける（まっ正面では なく すこし 左。むこうがわは せまく 描く）。ひたいの 2本の すじが つのの 台まで つづく ところを 見せる ため。
const MUN_BODY = [
  // うなじ → かた → 丸い せなか → しり
  [-43, -68], [-36.4, -67.6], [-32.2, -60.6], [-28, -54], [-22.4, -49.2], [-15.4, -46.2], [-5.4, -45.4], [7, -48], [22, -52], [37, -53.4], [50, -50.8], [61, -43.4], [68.4, -32.4], [71.6, -20], [71, -8], [69, 2],
  // うしろあし: おしりから とび節まで 1本の 線で つづく 大きな もも
  [68.4, 8.6], [70, 13.4], [73, 17.4], [72.4, 22], [69.6, 28.4], [67.4, 35], [67, 38.8], [67.8, 41.4], [65.8, 44], [63.8, 47, 1], [58.6, 47, 1], [60, 43.4], [60.6, 39.8], [62, 33.6], [63.4, 26.8], [62.2, 21], [58, 16], [51.4, 12.2], [44, 9.2], [37, 6.4],
  // おなか → ひじ → 前あし（ひざの ふくらみ → ほそい すね → ふし）
  [29, 4.8], [20, 6], [9, 8.2], [-1, 10], [-6, 14], [-8.6, 18.6], [-9.8, 22.4], [-9.2, 25.8], [-10.8, 29.6], [-12, 34], [-11.6, 38], [-10.4, 40.8], [-11.8, 43.8], [-13.6, 47, 1], [-18.8, 47, 1], [-17.6, 43.2], [-17.4, 40], [-17.2, 34.6], [-17.6, 30], [-19, 26.4], [-19, 22.6], [-19, 17.6], [-21.4, 11.6], [-25, 6.6],
  // むね → のど
  [-30, 2.6], [-36.4, -4], [-41.4, -12.6], [-45, -22], [-48.6, -31.6], [-52, -40], [-54.4, -48], [-54, -56], [-49.6, -62],
];
const MUN_TAIL = [[58, -42], [64.6, -39.4], [70.4, -33], [74.4, -25], [76.6, -16], [77.2, -8], [76.6, -2], [75.2, 2], [73.2, -2.6], [71, -9.4], [68, -18], [64, -26.6], [58.6, -34]];
const MUN_COAT = () => relief({
  base: MUN_BODY,
  step: 1.2,
  row: 0.7,
  fine: [4, 48, 0.55],
  tol: 3.2,
  puffs: 22,
  color: [128, 92, 67],
  cool: [0.98, 0.9, 0.88],
  warm: [1.04, 1, 0.95],
  contrast: 0.64,
  over: [
    { pts: MUN_TAIL, root: [60, -42, 72, -18], lift: 7, out: 0.9, k: 1 }, // しっぽ: おしりの 手前に かさね、つけねは せなかに とけこませる
  ],
  relief: [
    { e: [-10, -20, 10, 17, 0.25], h: 2.6 }, { e: [-13, 4, 7, 10, 0.1], h: 1.8 }, { e: [-30, -14, 10, 13, -0.4], h: 2 }, { e: [20, -22, 20, 18], h: 2.4 }, // かた・むね・おなか
    { e: [55, -22, 12, 18, -0.1], h: 2.8 }, { e: [54, 0, 11, 10, 0.5], h: 2.4 }, // こし・もも
    { L: [[36, 7], [35, -3], [38, -16], [44, -28]], w: 6.4, h: 2.9, groove: true }, // ももの 前の くぼみ
    { L: [[2, 8], [5, -4], [5, -18], [-1, -32]], w: 5, h: 2, groove: true }, // かたの うしろ
    { e: [-16, -26, 4.6, 13, 0.5], h: 1.7 }, { e: [-7, -4, 6, 7, 0.5], h: 1.5 }, { L: [[-9, -38], [-17, -24], [-25, -12]], w: 1.8, h: 0.6, groove: true }, // かたの ほねと その みね・うでの うしろ
    { L: [[-26, 2], [-18, -2], [-10, -9]], w: 2.4, h: 0.7, groove: true }, // うでの つけねの くぼみ
    ...[14, 21, 28].map((x) => ({ L: [[x, -36], [x + 3, -22], [x + 0.6, -7]], w: 2, h: 0.4, groove: true })), // うすく あばら
    { L: [[46, -42], [52, -33], [61, -27]], w: 2.6, h: 0.6, groove: true }, // こしの ほねの 下
    { L: [[63, 12], [57, 3], [55, -8]], w: 2.2, h: 0.8, groove: true }, { L: [[-16.4, 12], [-14.6, 19]], w: 1.2, h: 0.6, groove: true }, // ももの うしろの すじ・前うでの すじ
    { L: [[-30, -48], [-30, -34], [-27, -18]], w: 5, h: 1.1, groove: true }, { L: [[-25, 5], [-23, -4], [-24, -14]], w: 3.4, h: 0.9, groove: true },
    { L: [[66, 9], [63.4, 2], [64, -8]], w: 2.4, h: 0.7, groove: true },
    { e: [-14.4, 24.4, 3.4, 3.2], h: 1.3 }, { e: [70, 17, 3, 3], h: 1.2 }, // ひざ・とび節
    { e: [-13.8, 40.4, 2.6, 1.8], h: 0.9 }, { e: [64.2, 40, 2.6, 1.8], h: 0.9 },
    { L: [[67, 22], [65.4, 31], [64, 38]], w: 0.9, h: 0.6, groove: true }, { L: [[-13.8, 29.4], [-14.2, 38]], w: 0.9, h: 0.5, groove: true },
  ],
  paint: [
    { L: [[-28, -52], [-6, -44], [22, -50], [46, -50], [62, -40]], w: 9, c: [92, 64, 49], a: 0.6, soft: 0.95 }, // せなかは こい
    { e: [20, -20, 26, 14], c: [144, 105, 77], a: 0.5, soft: 0.95 }, { e: [55, -18, 13, 20], c: [140, 98, 68], a: 0.5, soft: 0.95 },
    { L: [[-45, -56], [-42, -42], [-36, -22]], w: [13, 13, 9], c: [162, 112, 73], a: 0.85, soft: 0.95 }, // くびは 明るい きつね色
    { L: [[-53, -44], [-48.6, -31], [-44, -17], [-35, -1]], w: [5, 4.8, 4.6, 4], c: [226, 198, 160], a: 0.8, soft: 0.95 }, // のど・むねは うすい 色
    { L: [[-8, 11], [10, 8.6], [30, 4], [46, 8]], w: [2, 2.8, 2.6, 1.4], c: [226, 186, 146], a: 0.6, soft: 0.95 }, // おなか
    { L: [[-15, 2], [-14.4, 18], [-14.4, 46]], w: [6, 6.4, 6], c: [86, 61, 50], a: 0.85, soft: 0.95 }, { L: [[62, 10], [68, 17], [64, 46]], w: [5, 6, 6], c: [92, 65, 52], a: 0.85, soft: 0.95 }, // あしは くらい ちゃ
    { L: [[46, 9.6], [55, 13.6], [62, 20]], w: [1.6, 1.8, 1], c: [204, 158, 118], a: 0.4, soft: 0.95 },
    { L: [[-55, -41], [-47, -40], [-40, -46], [-37, -54]], w: [5, 6, 5, 3], c: [112, 70, 45], a: 0.7, soft: 0.95 }, // あごの 下の かげ
    { L: [[61, -40], [67, -30], [69, -16]], w: [3, 5, 5], c: [150, 92, 56], a: 0.5, soft: 0.95 }, // つけねの まわりから だんだん くり色に
    { on: 1, L: [[68, -31], [72.4, -20], [75, -8]], w: [3.6, 5, 5], c: [160, 97, 58], a: 0.8, soft: 0.95 },
    { on: 1, L: [[73.2, -3.4], [75, 0.6]], w: [1.2, 2.4], c: [240, 231, 218], a: 0.85, soft: 0.95 },
  ],
});
const MUN_FORE2 = [[-36, -10, 1], [-40, 0], [-42, 7.4], [-45.4, 13.4], [-48.2, 18], [-47.6, 22.4], [-43.6, 26.8], [-40, 31.6], [-37.8, 35.6], [-36.6, 39.4, 1], [-32, 37.4, 1], [-33.4, 33.8], [-35.6, 29], [-38.6, 24.4], [-40.6, 20], [-37.4, 14.4], [-32, 8.4], [-26, 2], [-20, -6, 1]];
const MUN_HIND2 = [[26, -14, 1], [28, -1], [33, 7], [39.6, 13.4], [42.6, 17.8], [42, 22], [38, 28], [34, 34.4], [32, 38.6], [30.6, 41], [27.2, 44.6, 1], [32.6, 46, 1], [36.2, 41.8], [37.6, 38], [42, 31], [47.4, 24], [49.8, 19], [50, 12], [52, 4], [56, -14, 1]];
const MUN_LEGS2 = () => relief({
  base: [...MUN_FORE2, ...MUN_HIND2],
  step: 1,
  row: 0.5,
  tol: 3,
  color: [106, 73, 56],
  dim: 0.82,
  contrast: 0.68,
  cool: [0.98, 0.9, 0.88],
  relief: [{ e: [-45.2, 18.4, 3.2, 3.2], h: 1.6 }, { e: [47.4, 17, 3, 3], h: 1.4 }, { e: [-36.4, 5, 2.6, 6, 0.6], h: 1.1 }, { L: [[-32.6, 3], [-39, 13]], w: 1, h: 0.7, groove: true }, { L: [[-43, 23], [-38, 30.6], [-34.8, 37]], w: 1, h: 0.9, groove: true }, { L: [[46, 22], [39.6, 32], [35.4, 39]], w: 1, h: 1, groove: true }, { L: [[37, 2], [45, 12]], w: 1.4, h: 0.8, groove: true }, { e: [34, 39.6, 2, 1.6], h: 0.8 }, { e: [-35.6, 36.4, 2, 1.6], h: 0.8 }],
  paint: [
    { L: [[-30, -6], [-36, 3]], w: 9, c: [64, 41, 31], a: 0.75, soft: 0.95 }, { L: [[34, -6], [44, 8]], w: 11, c: [68, 43, 33], a: 0.7, soft: 0.95 },
    { L: [[-45, 15], [-44, 23], [-34.6, 38]], w: 5, c: [86, 58, 46], a: 0.7, soft: 0.95 }, { L: [[47, 18], [32, 44]], w: 5, c: [88, 59, 46], a: 0.7, soft: 0.95 },
    { L: [[36, 7.6], [43, 13.6]], w: 1.6, c: [200, 164, 128], a: 0.45, soft: 0.95 },
  ],
});
// 顔。つのの 台（毛の はえた ほね）も ひたいから 1つの りんかくで のばす（べつの 形に すると つけねに 線が 出て、さした ぼうに 見えた）。
// 台は ほそめに して 間を あける（太いと 顔と 1つに つながって、Yの字の ぱちんこに 見えた）
const MUN_TOPLINE = [[-66.2, -76.2], [-62.8, -77.4], [-59.4, -76.4], [-56.8, -80.4], [-54.8, -84.6], [-53.2, -87.2], [-50.4, -87.4], [-48.4, -85.4], [-48.4, -81], [-48.8, -76.6], [-48, -72]];
const MUN_RIM = [[-47, -67], [-47.2, -61], [-49.2, -55], [-52.2, -50], [-55.4, -46]]; // ほおの うしろ（くびへ ぼかす）
const MUN_RIMO = [[-44.6, -66.6], [-41.4, -58], [-41.6, -49.4], [-46, -43.4], [-53, -41.4]];
const MUN_CHIN = [[-57.4, -42.8], [-60.2, -41], [-64.2, -40.8], [-67.4, -42.6], [-68.9, -46.4], [-69.8, -52.4], [-72, -58.4], [-74, -63.8], [-74.6, -68.4], [-73.8, -72.4], [-73.8, -76], [-75.4, -80.4], [-76.6, -84.4], [-76, -86.8], [-73.6, -87.4], [-71.6, -85], [-69.2, -80.4]];
const MUN_HEAD = () => relief({
  base: [...MUN_TOPLINE, [-42, -70], [-36, -62], [-36, -48], [-44, -38], [-53, -38], ...MUN_CHIN],
  step: 0.6,
  row: 0.5,
  tol: 3,
  puffs: 40,
  color: [164, 115, 76],
  cool: [0.96, 0.9, 0.88],
  warm: [1.05, 1, 0.94],
  contrast: 0.72,
  ao: 0.1,
  relief: [
    { L: [[-62.8, -72], [-63.6, -61], [-63.4, -49]], w: 5, h: 1.6, open: true, side: 1, step: 5 },
    { e: [-63, -58, 4.6, 9], h: 1.6 }, // はなすじ
    { e: [-63.2, -47, 5.2, 4.2], h: 1.7 }, // はなづら
    { e: [-70.6, -66, 2.4, 2.8], h: -0.8 }, { e: [-54.4, -65.6, 3, 2.9], h: -0.8 }, // 目の くぼみ
    { e: [-71.4, -71, 3, 2, -0.5], h: 0.9 }, { e: [-52.6, -71.2, 4, 2.2, 0.5], h: 1.1 }, // 台の ねもとの ほね
    { e: [-51.4, -56, 4, 6.6, 0.3], h: 1.1 }, { e: [-71, -56, 2.2, 5], h: 0.7 }, // ほお
    { L: [[-56.6, -63.4], [-57.6, -60.6], [-57.4, -57.8]], w: 1, h: 1, groove: true }, { L: [[-69, -63.8], [-68.4, -61], [-68.6, -58.4]], w: 0.8, h: 0.9, groove: true }, // 目の 下の においの ふくろ
    { L: [[-47, -64], [-47.6, -56], [-52, -48], [-57, -43]], w: 3, h: 0.9, groove: true }, // ほおと くびの さかい
  ],
  paint: [
    { L: [[-63.4, -65], [-63.6, -56], [-63.4, -48]], w: [5, 4.2, 4.2], c: [98, 78, 72], a: 0.9, soft: 0.85 }, // はなすじは くらい はいちゃ
    { e: [-62.8, -73.2, 3.6, 5.6], c: [200, 158, 112], a: 0.85, soft: 0.7 }, // すじに はさまれた ひたいは 明るい
    // ひたいの 2本の くろい すじ: 目の あいだから つのの 台の 内がわの ふちへ、V字に のびる
    { L: [[-64, -61], [-66.4, -69], [-68.8, -75.6], [-71.4, -81], [-73, -85]], w: [0.2, 1, 1.3, 1.3, 0.7], c: [40, 26, 20], a: 0.7, soft: 0.95 },
    { L: [[-62.4, -61], [-59.6, -69], [-57, -75.6], [-54.6, -81], [-52.6, -85]], w: [0.2, 1.1, 1.5, 1.6, 0.8], c: [40, 26, 20], a: 0.7, soft: 0.95 },
    { L: [[-56.4, -64], [-57.4, -61.4], [-57.6, -58.4]], w: [0.8, 0.9, 0.3], c: [46, 30, 25], a: 0.85, soft: 0.9 }, { L: [[-69.4, -64.2], [-68.8, -61.6], [-68.6, -59]], w: [0.7, 0.8, 0.3], c: [46, 30, 25], a: 0.85, soft: 0.9 }, // においの ふくろ（目がしらから）
    { e: [-70.8, -65.8, 2.8, 3], c: [108, 74, 54], a: 0.6, soft: 0.95 }, { e: [-54.4, -65.4, 3.6, 3.2], c: [108, 74, 54], a: 0.6, soft: 0.95 },
    { e: [-50, -58, 4, 8, 0.2], c: [174, 126, 86], a: 0.6, soft: 0.95 }, { e: [-71.6, -57, 2.4, 6], c: [168, 120, 82], a: 0.5, soft: 0.95 },
    { L: [[-68.6, -47.6], [-67, -43.4], [-62.8, -41.6], [-58.4, -43.4], [-56.4, -47.6]], w: [0.8, 1.9, 2.4, 2, 0.8], c: [236, 214, 186], a: 0.7, soft: 0.95 }, // 口の まわりは 白い
    { L: [[-47, -62], [-48.6, -53], [-54, -45]], w: 2, c: [134, 88, 56], a: 0.35, soft: 0.95 },
  ],
});
const MUN_FLOW = flowOf([
  [-48, -56, 1.2], [-38, -44, 1.1], [-50, -34, 1.2], [-38, -10, 1.3], [-12, -30, 0.9], [-12, -2, 1.3], [14, -44, 0.3], [20, -22, 0.5], [18, 2, 0.4], [50, -44, 0.7], [56, -22, 1.1], [48, 2, 1], [62, 8, 1.3], [-14, 26, 1.6], [67, 26, 1.8], [-14, 44, 1.7], [64, 44, 1.7], [74, -18, 1.35], [75, -6, 1.5],
]);
const MUN_FACEFLOW = flowOf([[-63, -75, -1.57], [-63, -68, -1.57], [-63, -55, -1.5], [-71, -64, -2.4], [-54, -64, -0.5], [-50, -56, 0.8], [-44, -56, 1], [-48, -46, 1.3], [-72, -56, 2.2], [-74, -81, -2], [-51, -81, -1.2], [-66, -43, 2.4], [-59, -43, 0.9]]);
const MUN_EARN = {
  out: [[-48.4, -65.8], [-44.4, -65.8], [-40.2, -68.4], [-36.8, -72.8], [-35.4, -78], [-36.6, -81.8], [-40.2, -82], [-44.2, -79], [-47.4, -74.6], [-49.2, -70]],
  hole: [[-46.6, -67.6], [-43.8, -67.6], [-40.6, -69.8], [-38, -73.6], [-36.8, -78], [-37.8, -80.4], [-40.4, -80.4], [-43.4, -77.8], [-46, -74], [-47.4, -70.4]],
  root: [-48, -68], tip: [-36.8, -81], back: [[154, 106, 69], [136, 95, 65], [100, 73, 55]], deep: [[108, 70, 58], [180, 138, 122], [214, 184, 170]], rim: [246, 238, 226], seed: 2621, inner: 170,
};
const MUN_EARF = {
  out: [[-74, -66.4], [-77.6, -66.4], [-81.6, -69], [-85, -73.4], [-86.4, -78.4], [-85.2, -82], [-81.8, -82.2], [-78, -79.2], [-75, -74.8], [-73.4, -70.4]],
  hole: [[-75.6, -68.2], [-78.2, -68.2], [-81.2, -70.4], [-83.8, -74.2], [-85, -78.4], [-84, -80.6], [-81.6, -80.6], [-78.8, -78], [-76.4, -74.2], [-75, -70.8]],
  root: [-74.6, -68.4], tip: [-85, -81.2], back: [[144, 99, 64], [128, 90, 62], [92, 68, 52]], deep: [[102, 66, 56], [170, 128, 114], [204, 174, 160]], rim: [240, 230, 218], seed: 2622, inner: 160, dim: 0.95,
};
const MUN_AT = [9.5, 4, 1.04];
export const muntjac = {
  group: 'deer', level: 3, similar: ['sikaDeer', 'mouseDeer', 'serow'],
  box: [-83, -99, 80, 54],
  draw(ctx) {
    const body = once('mun', MUN_COAT);
    const legs = once('munLegs2', MUN_LEGS2);
    const head = once('munHead', MUN_HEAD);
    shape(ctx, ell(24, 50.4, 48, 2, 40), 'rgba(70,58,44,0.13)');
    const nail = [46, 37, 33];
    hoof(ctx, 29.4, 49, 6.2, 4.6, 1.2, nail, true);
    paintRelief(ctx, legs);
    drawHairs(ctx, once('munLegHair', () => hairs(legs, 1500, 2601, () => 1.9, { len: 1.8 })), 0.2, 0.5);
    munLifted(ctx);
    hoof(ctx, -17, 51.4, 6, 5.2, 0.8, nail);
    hoof(ctx, 60.2, 51.4, 6, 5.2, 0.8, nail);
    paintRelief(ctx, body);
    drawHairs(ctx, once('munHair', () => hairs(body, 11500, 2602, MUN_FLOW, { len: 2, light: 0.34, dark: 0.34 })), 0.16, 0.6);
    drawHairs(ctx, once('munFringe', () => fringe(body, 800, 2603, MUN_FLOW, { len: 1.5, out: 0.25, keep: (x, y) => (y > 40 ? 0 : y > 4 ? 0.45 : 1) })), 0.22, 0.8);
    cuffs(ctx, 'munCuff', [[-18.4, -14, 46.2], [59, 63.4, 46.2]], 'rgba(92,62,47,0.95)', 1.5);
    munTail(ctx);
    // 顔と みみは その 場所の ものさしで かき、ここで かたの ほうへ よせる（くびを みじかく 見せる。1.04 ＝ からだに たいする あたまの 大きさ）
    ctx.save();
    ctx.translate(MUN_AT[0], MUN_AT[1]);
    ctx.scale(MUN_AT[2], MUN_AT[2]);
    earCup(ctx, MUN_EARF);
    earCup(ctx, MUN_EARN);
    munLook(ctx, head);
    ctx.restore();
  },
};
// しっぽ: 上は くり色で はばが 広く、うらと ふちは 白い。ふだんは おしりに ぴたりと つけて たらす
function munTail(ctx) {
  // 白: つけねの 近くから 前の ふちに そって ほそく はじまり、しっぽと 同じ むきの まま 先の 白い 毛に なる（先だけに 白い ふでを つけると さした はねに 見える）
  const edge = [[64.4, -26], [68, -17.6], [70.8, -10], [73, -3.6]];
  const set = once('munTailHair', () => [
    tufts(edge, 130, 2611, { a: [1.1, 1.2, 1.25, 1.35], spread: 0.16, len: [1.6, 2.6, 3.4, 4.4], w: 0.3, jit: 0.35 }),
    tufts([[72.4, -4.6], [74.6, -3.4], [76.2, -4]], 120, 2614, { a: [1.3, 1.4, 1.52], spread: 0.26, len: [3.6, 4.8, 3.6], w: 0.36, jit: 0.9 }),
    tufts([[63, -38], [69.6, -31], [74, -22], [76, -11]], 170, 2612, { a: [0.75, 0.95, 1.2, 1.4], spread: 0.24, len: [2.4, 3, 3.6, 4], w: 0.3, jit: 1.1 }),
    tufts([[64, -33], [69, -24], [73, -12]], 120, 2613, { a: [0.95, 1.15, 1.35], spread: 0.3, len: 3.2, w: 0.26, jit: 2 }),
    tufts([[72.6, -11], [75, -9.6], [76.6, -10.6]], 90, 2615, { a: [1.3, 1.42, 1.5], spread: 0.2, len: [4.6, 6.4, 5], w: 0.32, jit: 1.5 }), // くり色は まん中が いちばん 長く、とがって おわる
  ]);
  softLine(ctx, [...edge, [75, 1]], [0, 0.4, 0.9, 1.7, 2.2], '242,234,221', 0.3);
  locks(ctx, set[1].map(([x, y, a, l, w, c]) => [x + 0.3, y + 0.3, a, l, w * 1.1, c]), 'rgba(196,176,154,0.75)'); // 白い 紙の 上でも 白い 毛の 先が 見える ように、下に すこし こい 毛を しく
  locks(ctx, set[1], 'rgba(248,242,232,0.85)');
  locks(ctx, set[0], 'rgba(246,239,228,0.8)');
  locks(ctx, set[2], 'rgba(132,80,48,0.55)');
  locks(ctx, set[3], 'rgba(204,140,94,0.35)');
  locks(ctx, set[4], 'rgba(150,90,54,0.7)');
}
// 上げた 前あしの ひづめ: 力が ぬけて 下を むき、2つに わかれる
function munLifted(ctx) {
  const P = (u, v) => [-34.4 + u * 0.9 + v * 0.36, 38 - u * 0.36 + v * 0.93]; // u ＝ はば、v ＝ 先の ほうへ
  const g = lgrad(ctx, -37.4, 38, -31.4, 44, ['#4a3a33', '#2c221e', '#15100e']);
  shape(ctx, [P(0.1, -0.4), P(2.4, 0), P(2.9, 2.2), P(2, 5, 0), P(0.2, 3)], g, '#120d0b', 0.2);
  shape(ctx, [P(-2.5, 0), P(0.4, -0.4), P(0.5, 2.8), P(-0.6, 5.6), P(-2.7, 2.6)], g, '#120d0b', 0.2);
  shape(ctx, [P(2.1, -3.2), P(3, -2.6), P(2.9, -1.6), P(2.2, -1.7)], '#2a201c'); // けづめ
}
// つの: 台の 上の みじかい 1本。先が 内へ かぎに まがる。根もとは 台の 毛に うもれる
function munAntler(ctx, main, seed) {
  const [x, y] = main[0];
  const A = snake(main, [2.7, 2.3, 1.9, 1.4, 0.35], 30).outline;
  shape(ctx, A, lgrad(ctx, x, y, main[3][0], main[3][1], ['#6f5745', '#a68d74', '#d8c8ae', '#ebe0ca']), 'rgba(70,50,36,0.55)', 0.18);
  within(ctx, A, () => {
    const C = snake(main, [1, 1], 30).c;
    stroke(ctx, C.map(([a, b]) => [a + 0.7, b + 0.2]), 'rgba(70,48,34,0.3)', 0.9);
    const rnd = seeded(seed);
    for (let q = 0; q < 14; q++) { const k = Math.floor(rnd() * 16); const o = (rnd() - 0.5) * 1.8; stroke(ctx, [[C[k][0] + o, C[k][1]], [C[k + 5][0] + o * 0.8, C[k + 5][1]]], 'rgba(84,60,42,0.3)', 0.16); } // 根もとの みぞ
  });
}
function munLook(ctx, head) {
  const rims = once('munRims', () => [1, 0.8, 0.6, 0.4, 0.2, 0].map((t) => dense([...MUN_TOPLINE, ...between(MUN_RIM, MUN_RIMO, t), ...MUN_CHIN])));
  paintMelt(ctx, head, rims);
  within(ctx, rims[1], () => {
    drawHairs(ctx, once('munFaceHair', () => hairs(head, 7600, 2631, MUN_FACEFLOW, { len: 1.5, light: 0.28, dark: 0.26, where: (x, y) => (y > -51 && x > -69 && x < -58 ? 0 : 1) })), 0.13, 0.6);
    // 口の まわりの 白い 毛: 上くちびるの 両わきと あご
    softLine(ctx, [[-68.8, -47.8], [-68.2, -45], [-66, -43.2]], [0.5, 2, 1.3], '238,222,198', 0.2);
    softLine(ctx, [[-57.2, -48.4], [-57.8, -45.2], [-60.4, -43.2]], [0.4, 2, 1.3], '238,222,198', 0.18);
    softLine(ctx, [[-67.4, -42.4], [-63.4, -41.2], [-58.4, -42.4]], [1, 2.6, 1.2], '238,224,202', 0.24);
    locks(ctx, once('munChin', () => tufts([[-67.4, -43.2], [-63.2, -42.6], [-58.4, -43]], 90, 2636, { a: [1.9, 1.57, 1.2], spread: 0.6, len: 1.5, w: 0.2, jit: 0.6 })), 'rgba(176,152,128,0.5)');
    // はな: ぬれた はいむらさきの ひふ。あなは 左右に ひらく
    const pad = [[-68, -47.2], [-67.4, -49.6], [-65.4, -51.2], [-63, -51.6], [-60.6, -51], [-58.6, -49.4], [-58, -47], [-59.2, -45.2], [-61.4, -44.6], [-63.2, -44], [-65, -44.4], [-67, -45.2]];
    ctx.fillStyle = rgrad(ctx, -63.2, -50.6, 7, ['rgba(70,54,52,0.5)', 'rgba(70,54,52,0.25)', 'rgba(70,54,52,0)']);
    ctx.fillRect(-71, -58, 16, 14);
    shape(ctx, pad, lgrad(ctx, -64.6, -51.8, -62.4, -44, ['rgba(84,70,72,0)', 'rgba(86,74,77,0.95)', '#594c4f', '#2e2628'])); // 上の ふちは はなすじに とける（まるい 玉の はなは イヌに 見える）
    within(ctx, pad, () => {
      ctx.fillStyle = rgrad(ctx, -64.6, -49, 4, ['rgba(214,210,222,0.26)', 'rgba(214,210,222,0.1)', 'rgba(214,210,222,0)']);
      ctx.fillRect(-69, -53, 10, 9);
      const rnd = seeded(2632);
      for (let q = 0; q < 110; q++) disc(ctx, -69 + rnd() * 12, -50 + rnd() * 6, 0.07 + rnd() * 0.08, rnd() < 0.5 ? 'rgba(236,232,242,0.16)' : 'rgba(0,0,0,0.28)');
      stroke(ctx, [[-63.2, -47.2], [-63.4, -44]], 'rgba(14,10,11,0.8)', 0.3);
    });
    shape(ctx, [[-67.6, -47], [-66.9, -48.5], [-65.8, -48], [-65.4, -46.6], [-66.2, -46], [-67.1, -46]], '#0b0809');
    shape(ctx, [[-58.5, -46.8], [-59.5, -48.4], [-60.8, -47.8], [-61.3, -46.3], [-60.4, -45.7], [-59.2, -45.8]], '#0b0809');
    shape(ctx, snake([[-67.8, -42.5], [-66, -43], [-63.3, -43.7], [-60.4, -43], [-58, -42.5]], [0, 0.32, 0.5, 0.34, 0], 24).outline, 'rgba(44,28,24,0.8)'); // 口: はなの 下から 左右へ すこし 下がる ほそい すきま（はしを 上げると わらい顔、まっすぐだと 人の 口に なる）
    // ひたいの すじ: なめらかな 形を うすく かさねてから、毛で ふちを くずす（よこの れつで ぬるだけだと、ななめの ふちが かいだんに 見える）
    for (const k of [1.5, 1.2, 0.85]) {
      for (const [L, w] of [[[[-64.4, -62.5], [-66.5, -69], [-68.8, -75.6], [-71.4, -81], [-73.2, -85.6]], [0, 2, 2.6, 2.7, 1.4]], [[[-62.2, -62.5], [-59.5, -69], [-57, -75.6], [-54.6, -81], [-52.4, -85.6]], [0, 2.3, 3, 3.2, 1.6]]]) shape(ctx, snake(L, w.map((v) => v * k), 22).outline, 'rgba(30,19,14,0.36)');
    }
    const vee = once('munVee', () => [[[-65.2, -65], [-66.8, -70], [-68.8, -75.6], [-71.4, -81], [-73.2, -85.4]], [[-61.4, -65], [-59.4, -70], [-57, -75.6], [-54.6, -81], [-52.4, -85.4]]].flatMap((L, q) => tufts(L, 240, 2635 + q, { a: q ? -1.15 : -1.95, spread: 0.6, len: 2, w: 0.2, jit: 1.25 })));
    locks(ctx, vee, 'rgba(28,18,13,0.65)');
  });
  // きば: 上くちびるの 下から 出て、あごに そって ねる。根もとは くちびるの 毛に かくれ、顔の りんかくの 中に おさまる（外へ 出すと はりつけた きばに 見える）
  for (const [L, w] of [[[[-66.3, -43.6], [-66.7, -42.8], [-66.3, -41.9], [-65.4, -41.3]], [0.6, 0.75, 0.55, 0]], [[[-59.7, -44.1], [-59, -42.9], [-59.1, -41.6], [-60, -40.7]], [0.8, 0.95, 0.7, 0]]]) {
    within(ctx, rims[1], () => { for (const k of [2.2, 1.5]) shape(ctx, snake(L.map(([x, y]) => [x + 0.2, y + 0.2]), w.map((v) => v * k), 14).outline, 'rgba(92,62,46,0.2)'); }); // まわりの やわらかい かげ（線で かこまない）
    shape(ctx, snake(L, w, 14).outline, lgrad(ctx, ...L[0], ...L[3], ['#d8c8a8', '#f8f1e2', '#fffdf6']));
  }
  locks(ctx, once('munLip', () => tufts([[-69, -45.6], [-67.2, -44.4]], 20, 2633, { a: 1.8, spread: 0.5, len: 1.3, w: 0.24, jit: 0.2 }).concat(tufts([[-59, -44.6], [-56.8, -46]], 24, 2634, { a: 1.3, spread: 0.5, len: 1.4, w: 0.24, jit: 0.2 }))), 'rgba(240,229,211,0.9)');
  // ひげ
  for (const [x, y, dx, dy] of [[-68.4, -45.8, -4, 2.6], [-68.8, -46.8, -5, 0.8], [-58, -45.6, 5, 3.2], [-57.6, -46.6, 6, 1.2]]) stroke(ctx, [[x, y], [x + dx * 0.55, y + dy * 0.35], [x + dx, y + dy]], 'rgba(60,42,34,0.3)', 0.12);
  // 目: 顔の よこの はしに つき、すこし 外へ もり上がる。むこうの 目は ほそく 見える
  darkEye(ctx, -70.9, -65.8, 1.5, 0.12, { flat: 1, cut: 0.74, lid: '176,124,84', look: -0.25 });
  darkEye(ctx, -54.6, -65.4, 1.9, 0.08, { flat: 0.84, cut: 0.66, lid: '190,134,90', look: -0.25 });
  munAntler(ctx, [[-74.9, -87], [-76, -89.4], [-76.5, -91.4], [-76, -93.6], [-74.6, -95]], 2641);
  munAntler(ctx, [[-51, -87.2], [-49.7, -90], [-49.2, -92.4], [-49.9, -94.8], [-51.5, -96.4]], 2642);
  const top = once('munTop', () => [
    // 台の てっぺんの 毛（つのの 根もとを つつむ）
    tufts([[-76.2, -84.4], [-75, -86], [-73.4, -86.2], [-71.9, -84.8]], 130, 2643, { a: [-1.8, -1.68, -1.5, -1.35], spread: 0.5, len: 3, w: 0.3, jit: 0.5 }),
    tufts([[-53.2, -85.4], [-51.6, -86.8], [-49.6, -86.4], [-48.5, -84.2]], 130, 2644, { a: [-1.8, -1.64, -1.46, -1.35], spread: 0.5, len: 3.2, w: 0.3, jit: 0.5 }),
    tufts([[-66, -75.8], [-62.8, -76.8], [-59.6, -76]], 110, 2645, { a: [-1.8, -1.57, -1.3], spread: 0.6, len: 1.8, w: 0.22, jit: 0.6 }),
    // ほおから くびへ 流れる 毛と、みみの つけね
    tufts([[-49.8, -65.6], [-48.4, -61], [-47.2, -55], [-49, -49], [-53, -44.6]], 330, 2646, { a: [0.7, 0.8, 1, 1.3, 1.6], spread: 0.5, len: 3, w: 0.24, jit: 1.8 }),
    tufts([[-49.8, -65.6], [-48.4, -61], [-47.2, -55], [-49, -49], [-53, -44.6]], 220, 2647, { a: [0.7, 0.8, 1, 1.3, 1.6], spread: 0.5, len: 2.8, w: 0.2, jit: 1.8 }),
  ]);
  // 台の てっぺんは こい 毛の 上に 明るい 毛を 手前へ ずらして かさね、つのの はえぎわを うずめる
  for (const q of [0, 1]) {
    locks(ctx, top[q], '#8a5b39');
    locks(ctx, top[q].map(([x, y, a, l, w, b]) => [x + 0.2, y + 1.5, a, l * 0.85, w * 0.7, b]), '#b57c4d');
  }
  locks(ctx, top[2], 'rgba(196,154,110,0.8)');
  locks(ctx, top[3], 'rgba(164,112,72,0.5)');
  locks(ctx, top[4], 'rgba(204,152,104,0.4)');
}

export const SPECIES = { kudu, muntjac };
export const MARK_POINTS = {
  kudu: [[-34.5, -56, 1], [36, 8, 1], [-50, 10, -1], [-72, -20, -1]],
  muntjac: [[40, -53, 1], [-42.4, -88, 1], [-59.6, -40, -1], [-65.8, -83, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
