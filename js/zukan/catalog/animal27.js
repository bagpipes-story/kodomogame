// catalog/animal27.js — どうぶつの ずかん画: カラカル・フォッサ（v0.61.0 で 写真と くらべて はじめから 描きなおし）
// - 「たるに 4本の 柱」の からだだと、ライオンの メスや 木の おもちゃに 見える。だから 写真で 比を はかり、その 種類だけの りんかくを 作る
// - しせいも なかまと かえる: カラカルは かた足を あげた しのび足で 顔を こちらへ、フォッサは ほそい 枝を あたまから おりて くる ところ
//   （どちらも 耳・しっぽ・足が 白い 地に ぬけて、クイズの かげでも わかる）
// - 顔だけを 円い お面の ように のせない: くびを あたまと いっしょに 作って からだへ とけこませ、ほおの 毛を くびに かぶせる
// - 写真は 形・比・色を たしかめる ためだけに 使い、りんかくは なぞって いない
// - ねんどの ように ふくらませて 光を あてる 部品（relief など）は animal21.js と 同じ 作り（あちらは export して いないので ここにも おく）

import {
  PI, ell, shape, stroke, disc, within, rgrad, lgrad, seeded, snake,
} from '../draw.js';

// ---------- 部品（2つの 種類で 使う） ----------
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
//  0. fade = [すきとおる ところ, はっきり する ところ]。くびの 下を からだへ とけこませ、あたまを かたに はった ように 見せない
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
  const low = new Float32Array(N); // 地面からの てりかえし: おなかの 白い 毛が かげで はいいろに しずまない いちばん 下の 明るさ
  for (const p of o.paint ?? []) {
    const put = (c, a) => {
      if (!mask[c] || (p.on != null && lay[c] !== p.on) || a <= 0) return;
      for (let k = 0; k < 3; k++) col[k][c] = mix(col[k][c], p.c[k], a);
      if (p.wet) lit[c] = mix(lit[c], p.wet, a);
      if (p.low) low[c] = mix(low[c], p.low, a);
    };
    const soft = p.soft ?? 0.5;
    if (p.L) {
      const L = dense(p.L, 3, false);
      const W = p.w;
      const wide = Math.max(...(Array.isArray(W) ? W : [W]));
      lineBox(L, wide * (1 + soft), mask, (c, d, side, t) => {
        const at = Math.min(t, 0.9999); // 線の おわりで 太さが とちゅうの 値に もどり、四角い しみに なるのを ふせぐ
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
      if (low[c] > shade[c]) shade[c] = mix(shade[c], low[c], 0.8);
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
  const rows = [];
  const tol = o.tol ?? 2.2;
  const run = new Float32Array(nx * 4); // いまの れつの 色と こさ
  const veil = o.fade ? (x, y) => { const [ax, ay, bx, by] = o.fade; return smooth(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)); } : null;
  const flush = (y, a, b) => { // a〜b ばんめの マスを 1本の グラデーションに
    if (b - a < 1) return;
    const stops = [];
    const put = (i) => stops.push([(i - a) / (b - a), `rgba(${(run[i * 4] + 0.5) | 0},${(run[i * 4 + 1] + 0.5) | 0},${(run[i * 4 + 2] + 0.5) | 0},${veil ? (run[i * 4 + 3] / 255).toFixed(3) : 1})`]);
    put(a);
    let from = a;
    for (let e = a + 2; e <= b; e++) {
      let ok = e - from < 11;
      for (let k = from + 1; ok && k < e; k++) {
        const t = (k - from) / (e - from);
        for (let q = 0; q < 4; q++) if (Math.abs(run[from * 4 + q] + (run[e * 4 + q] - run[from * 4 + q]) * t - run[k * 4 + q]) > tol) { ok = false; break; }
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
        for (let k = 0; k < 3; k++) run[i * 4 + k] = (col[k][c] * p + col[k][d] * q) / (p + q);
        if (veil) run[i * 4 + 3] = 255 * veil(x0 + i * st, y) ** 1.6;
      } else if (a >= 0) { flush(y, a, i - 1); a = -1; }
    }
    if (a >= 0) flush(y, a, nx - 1);
  }
  const mid = [0, 1, 2].map((k) => { let [a, n] = [0, 0]; for (let c = 0; c < N; c += 7) if (mask[c]) { a += col[k][c]; n++; } return a / n; });
  const inside = (x, y) => mask[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] === 1;
  const deep = (x, y) => { const c = Math.floor((y - y0) / st) * nx + Math.floor((x - x0) / st); return mask[c] + mask[c + 1] + mask[c + nx] + mask[c + nx + 1] === 4; }; // ふちから はみ出さない ところ
  return { rows, rh, at, rgb, veil, base: css(...mid), inside, deep, forms, area: [x0, y0, x1, y1], lay: (x, y) => lay[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] };
}
// relief の 色を ぬる。りんかくの 形で 切りぬく
function paintRelief(ctx, R) {
  const trail = (list) => {
    ctx.beginPath();
    for (const P of list) {
      // むきを そろえる（むきが ちがう 形を かさねると 穴が あく）
      let s = 0;
      for (let i = 0, k = P.length - 1; i < P.length; k = i++) s += (P[k][0] - P[i][0]) * (P[k][1] + P[i][1]);
      const Q = s > 0 ? P : P.slice().reverse();
      Q.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
      ctx.closePath();
    }
  };
  ctx.save();
  trail(R.veil ? R.forms.slice(1) : R.forms); // とけこむ くびには 下地を ぬらない
  ctx.fillStyle = R.base; // 下地（小さい カードでは 1れつが 1ドットより ほそく、下地が ないと うしろの あしが すけて 見える）
  ctx.fill();
  trail(R.forms);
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
    if (R.veil && R.veil(x, y) < 0.25 + a * 0.6) continue;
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

// 先細りの 毛の たば [x, y, むき, 長さ, 根もとの 太さ, まがり]
function locks(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, a, l, w, b] of list) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const P = (t, o) => [x + c * l * t - s * (b * t * t + o), y + s * l * t + c * (b * t * t + o)];
    ctx.moveTo(...P(0, -w / 2));
    ctx.lineTo(...P(0.35, -w * 0.46));
    ctx.lineTo(...P(0.7, -w * 0.26));
    ctx.lineTo(...P(1, 0));
    ctx.lineTo(...P(0.7, w * 0.26));
    ctx.lineTo(...P(0.35, w * 0.46));
    ctx.lineTo(...P(0, w / 2));
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
}
// 目: まるい 目玉を うすい くろい ふちで かこむだけ。細い つりあがった 形・まゆげ・ひとの ような 白目は 描かない（人の 顔や おこった 顔に 見える ため）。
// lid ＝ 上まぶたが かぶさる 量、duct ＝ 目がしら（はなの ほうへ すこし とがる）、look ＝ ひとみの よる むき。光の 点は 1つだけ
function beastEye(ctx, x, y, rx, ry, { iris, rim = '#1c1310', duct = null, lid = 0.15, pupil = 0.55, look = 0 }) {
  const edge = ell(x, y, rx, ry, 20).map(([u, v]) => [u, v < y ? y + (v - y) * (1 - lid * (1 - ((u - x) / rx) ** 2 * 0.4)) : v]);
  ctx.fillStyle = rgrad(ctx, x, y, rx * 1.7, ['rgba(40,24,18,0.6)', 'rgba(40,24,18,0.5)', 'rgba(40,24,18,0)']); // まぶたの ふちは まわりの 毛へ やわらかく きえる
  ctx.fillRect(x - rx * 2, y - rx * 2, rx * 4, rx * 4);
  if (duct) { const s = duct[0] < x ? 1 : -1; shape(ctx, [[duct[0], duct[1]], [x - s * rx * 0.86, y - ry * 0.3], [x - s * rx * 0.3, y + ry * 0.9]], rim); }
  shape(ctx, edge, rim, rim, rx * 0.2);
  within(ctx, edge, () => {
    const ix = x + look * rx;
    const r = Math.max(rx, ry);
    disc(ctx, ix, y, r, rgrad(ctx, ix, y + r * 0.25, r * 1.1, iris));
    disc(ctx, ix, y - ry * 0.04, ry * pupil, '#0a0707');
    ctx.fillStyle = lgrad(ctx, x, y - ry, x, y + ry * 0.35, ['rgba(14,8,5,0.9)', 'rgba(14,8,5,0.42)', 'rgba(14,8,5,0)']); // 上まぶたの かげ
    ctx.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
    disc(ctx, ix - rx * 0.24, y - ry * 0.3, r * 0.13, 'rgba(255,255,255,0.75)');
  });
}

// ゆび [根もと x, y, むき, 長さ, はば]: 根もとは すきとおって 足の こうに とけこみ、先は まるい。下がわだけ すこし くらく（ふちどりや ふとい みぞは、手ぶくろや つめに 見えた）
function pawToes(ctx, list, [hi, mid, lo], claws = false) {
  for (const [x, y, a, l, w] of list) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const P = (u, v) => [x + c * u * l - s * v * w, y + s * u * l + c * v * w];
    const T = [P(0, -0.4), P(0.45, -0.5), P(0.82, -0.4), P(1, 0), P(0.82, 0.4), P(0.45, 0.5), P(0, 0.4)];
    if (claws) { // 半分 しまえる 白っぽい つめ。先だけ みじかく 見せる
      const [p, q, r, e] = [P(0.86, -0.2), P(0.86, 0.14), P(1.08, 0.1), P(1.26, 0.16)];
      shape(ctx, [p, [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], [e[0], e[1] + 0.5, 1], q], '#b9a58c', 'rgba(60,42,34,0.55)', 0.14);
    }
    const [g0, g1] = [P(0, 0), P(1, 0)];
    shape(ctx, T, lgrad(ctx, g0[0], g0[1], g1[0], g1[1], [css(...mid, 0), css(...mid, 0.7), css(...hi), css(...mid)]));
    within(ctx, T, () => {
      const d = Math.abs(c) < 0.5 ? [[P(0.4, -0.5), P(0.9, -0.44)], [P(0.4, 0.5), P(0.9, 0.44)], [P(0.96, -0.4), P(0.96, 0.4)]] : [[P(0.35, c < 0 ? -0.5 : 0.5), P(0.8, c < 0 ? -0.44 : 0.44), P(1, 0)]];
      for (const L of d) { stroke(ctx, L, css(...lo, 0.2), w * 0.34); stroke(ctx, L, css(...lo, 0.36), w * 0.12); }
    });
  }
}

// ---------- カラカル ----------
// 写真（よこ向きの 1まいと、こちらを 見て 立つ 3まい）で はかった 比 → 絵:
//   かたの 高さ 1 に たいして こしの 高さ 1.07〜1.14 → 1.07、むね〜しり 1.24〜1.58 → 1.30、どうの ふかさ 0.50〜0.53 → 0.50、
//   顔の はば 0.27〜0.35 → 0.33、あごの 高さは かたと 同じ、あたまの てっぺんは かたより 0.3 上、みみ（ふさ こみ）0.28〜0.33 → 0.36、
//   手くびの 太さ 0.12〜0.14 → 0.12、まえあしの 先の はば 0.14〜0.2 → 0.18、しっぽの 先は とび節の すこし 上。
//   顔は はば 1 に 高さ 0.9、目の はば 0.18〜0.21 → 0.19、はなの はば 0.2、ひげの つけねの くろい ところ 0.17。
// 首を 立てて 顔を かたより 上に おく（あたまが かたの 高さに うまると、ピューマの からだに ねこの 顔を のせた ように 見える）。
// こしが かたより 高いのが この 種類の とくちょう（ジャンプの ための 長い うしろあし）。
const CAR_AT = [-66, -117.4, 0.53]; // あたまの まんなかと 大きさ
const CAR_BODY = [
  // くび（あたまの うしろに かくれる）→ うなじ → かた（けんこうこつが すこし 出る）→ せなか → こし（いちばん 高い）→ しり
  [-73, -107], [-68, -119], [-59, -124], [-52, -119.6], [-45.6, -112], [-38, -105.6], [-28, -102.2], [-15, -100.2], [-1, -100], [9.3, -101.4], [18.1, -104], [30, -106.4], [42, -106.6], [53, -102.2], [60.4, -94], [64, -82], [64, -69],
  // うしろあし（うしろ）: もも → すね → とび節 → 足
  [61.4, -56], [59.6, -47], [61.4, -39.4], [66.4, -33], [70.6, -28.4], [71, -24], [67.6, -15.4], [64.8, -8.4], [64.2, -3.4], [61.6, -0.6], [56, 0.2], [50, 0], [46.8, -2], [47, -5], [50.6, -8.2], [55.4, -13.4], [58.2, -20.6],
  // うしろあし（前）: すね → ひざ → わきばらの ひだ
  [57.6, -27.4], [52.4, -34.6], [45, -41.6], [38, -49], [32, -56], [25.6, -61.8],
  // おなか → ひじ → まえあし
  [16.9, -61.2], [10, -57.6], [2.8, -54.2], [-7.4, -51.8], [-15, -50.8], [-20.4, -50.4], [-24.4, -43.6], [-28, -33], [-30.4, -23], [-30, -17], [-31.4, -11], [-30.6, -6], [-31, -2], [-34, 0], [-40, 0.4], [-45.4, -0.2], [-47.8, -2.6], [-46.8, -6.2], [-43.6, -10],
  [-42.4, -15], [-41.4, -22], [-42.8, -32], [-45.4, -43], [-49.6, -52.4], [-56.4, -61], [-62.8, -71], [-67, -83], [-70, -95],
];
const CAR_TAIL = snake([[46, -102.6], [57, -98.6], [67, -90], [73, -78], [75.4, -65], [77, -53], [80.4, -43.6], [84.2, -38.6], [87.2, -36]], [4, 7.6, 8.8, 8.6, 8.2, 8, 7.8, 7, 4.4], 38).outline;
const CAR_COAT = () => relief({
  base: CAR_BODY,
  step: 1.4,
  row: 0.75,
  tol: 3,
  color: [170, 117, 80],
  cool: [0.94, 0.87, 0.85],
  warm: [1.04, 1.02, 0.99],
  contrast: 0.7,
  over: [
    { pts: CAR_TAIL, root: [52, -101, 74, -86], lift: 5, out: 1, k: 1.3 },
  ],
  relief: [
    { e: [-31, -86, 7.6, 15, 0.35], h: 4.4 }, // けんこうこつ
    { e: [-31, -62, 7.6, 10, -0.1], h: 3.2 }, { L: [[-22, -92], [-20, -76], [-26, -64]], w: 3.4, h: 0.9, groove: true }, // うでの うしろの きんにく
    { e: [-55, -78, 7, 13, -0.3], h: 2 }, // むね
    { L: [[-15, -91], [-12, -76], [-14, -62], [-20, -50]], w: 5.4, h: 2.6, groove: true }, // かたの うしろ
    { L: [[-44, -104], [-45, -88], [-46, -70]], w: 5, h: 1.3, groove: true }, // くびと かたの さかい
    { e: [3.6, -79, 19, 14], h: 2 }, // あばら
    { L: [[23, -99], [19, -84], [20, -66]], w: 9, h: 2, groove: true }, // わきばら
    { e: [42, -77, 14, 21, 0.25], h: 4.6 }, { e: [37, -64, 8, 11, 0.5], h: 2 }, // ももの きんにく
    { L: [[54, -90], [52.6, -76], [54, -58]], w: 4.4, h: 1.3, groove: true },
    { e: [37, -53, 6, 5], h: 1.4 }, // ひざ
    { L: [[60, -38], [64, -29], [62, -15]], w: 1.6, h: 1.2, groove: true }, // けんの みぞ
    { L: [[-34.6, -44], [-36.4, -32], [-35.4, -18]], w: 1.8, h: 0.8, groove: true },
    { e: [-35.6, -16, 4.4, 4], h: 1 }, { e: [67.4, -27.6, 3.4, 3.4], h: 1.3 },
    { L: [[23, -84], [24, -74], [27, -64], [32, -56]], w: 2.4, h: 1, groove: true }, // ももの 前の うすい ひだ
    { L: [[-48.6, -8], [-38, -9.6], [-30, -8]], w: 3, h: 1, groove: true }, // 手くびと 足さきの さかい
  ],
  paint: [
    { L: [[-50, -116], [-28, -101], [0, -98], [18.1, -103], [40, -107], [60, -97]], w: 9, c: [138, 86, 58], a: 0.55, soft: 0.95 }, // せなかは こい
    { on: 0, e: [3.6, -76, 21, 9, -0.1], c: [188, 133, 96], a: 0.5, soft: 0.95 },
    { on: 0, e: [-31, -74, 9, 14], c: [188, 131, 92], a: 0.4, soft: 0.95 },
    { e: [43, -77, 12, 18], c: [184, 125, 86], a: 0.4, soft: 0.95 },
    { on: 0, L: [[-70, -100], [-63, -80], [-52, -60], [-47, -50]], w: [5, 7, 6, 3], c: [242, 210, 170], low: 0.9, a: 0.75, soft: 0.95 }, // むね
    { on: 0, L: [[-18, -50.6], [-4, -52.6], [8, -57], [14.8, -61]], w: [3, 5, 5, 2], c: [246, 220, 184], low: 0.98, a: 0.84, soft: 0.95 }, // おなか
    { L: [[-13, -80], [-15, -66], [-21, -50]], w: [0.5, 2.6, 1.8], c: [112, 66, 44], a: 0.34, soft: 0.95 }, { L: [[23, -82], [24.4, -73], [31, -57]], w: [0.5, 2.4, 1.8], c: [112, 66, 44], a: 0.34, soft: 0.95 },
    { on: 0, L: [[-46, -44], [-42.6, -28], [-43, -8]], w: 4, c: [224, 182, 140], a: 0.65, soft: 0.95 }, // うでの 前は うすい
    { L: [[-46, -2], [-32, -2]], w: 4.6, c: [226, 188, 150], a: 0.65, soft: 0.9 },
    { L: [[47, -2], [63, -3]], w: 4.6, c: [226, 188, 150], a: 0.65, soft: 0.9 },
    { L: [[36, -49], [51, -35], [58, -22], [54, -9]], w: 3.2, c: [224, 182, 142], a: 0.6, soft: 0.95 },
  ],
});
// おくの まえあし: 前へ のばして、そっと 地面に おろす ところ（しのび足）。4本が 柱に ならばない
const CAR_FORE2 = [[-56, -82, 1], [-62, -67], [-67, -54.6], [-72.6, -43.4], [-77.8, -33.6], [-81, -25.6], [-82.6, -18.6], [-86, -13], [-89.4, -9], [-90.2, -5.4], [-87, -3], [-80.6, -2.8], [-75, -4.4], [-73, -8.6], [-72.8, -14], [-70.6, -21.6], [-66.4, -29], [-60, -38], [-52, -47], [-45, -56], [-39, -66], [-41, -80, 1]];
const CAR_HIND2 = [[18.1, -72, 1], [14.1, -61], [12.7, -52], [14.1, -44], [17.6, -36.6], [19, -29], [16.5, -20.6], [12.9, -13.4], [9.6, -9.6], [7.3, -6.4], [7.6, -3.2], [10.3, -2], [14.8, -2.2], [18.3, -5.4], [20.4, -12], [24.6, -19.6], [29, -26], [30.4, -31], [29.4, -37], [32, -44], [39, -52], [48, -62, 1]];
const carFar = (pts, relief1, paint) => relief({ base: pts, step: 1.3, row: 0.7, tol: 3, color: [162, 103, 69], cool: [0.96, 0.89, 0.87], dim: 0.84, relief: relief1, paint });
const CAR_FLOW = flowOf([[-52, -116, 0.8], [-30, -97, 0.3], [-1, -94, 0.05], [20, -100, -0.05], [54, -97, 0.7], [62, -74, 1.5], [-64, -92, 1.3], [-54, -72, 1.1], [-32, -76, 1.2], [-34, -50, 1.5], [-36, -20, 1.6], [-38, -2, 2.8], [-1, -70, 0.35], [11.3, -72, 0.25], [9.3, -58, 0.4], [32, -80, 0.8], [42, -60, 1.2], [47, -42, 0.9], [64, -24, 1.8], [54, -4, 2.8], [72, -80, 1.2], [76, -58, 1.5], [82, -42, 0.9]]);
const CAR_TOE = [[236, 196, 152], [220, 174, 132], [128, 80, 56]];
const CAR_TOE2 = [[178, 128, 94], [160, 110, 78], [82, 48, 36]];
// あたま（自分の めもり。あとで ちぢめて のせる）: はば 62 に 高さ 56
const CAR_SKULL = [
  [-23, -17.6], [-13, -22.6], [-1, -24.4], [11, -23.6], [22.6, -19.4], [30.6, -11], [34.6, -1], [35, 8], [31, 16.4], [24, 22.6], [14.6, 27.4], [6, 31.4], [-2.4, 33.6], [-10.4, 32.4], [-15.8, 27.4], [-19.4, 20.4], [-23.8, 12], [-27, 2.4], [-27.4, -8],
];
const toHead = ([tx, ty, s], list) => list.map(([x, y]) => [(x - tx) / s, (y - ty) / s]);
// あたまと くびを ひとつの ねんどで 作る。くびの 下の ほうは すきとおって からだへ とけこむ（顔を かたに はった ように しない）
const CAR_HEAD = () => relief({
  base: toHead(CAR_AT, [[-73, -107], [-68, -119], [-59, -124], [-52, -119.6], [-45.6, -112], [-38, -105.2], [-34.6, -102], [-33, -92], [-40, -80], [-52, -72], [-62.4, -70], [-67, -83], [-70, -95]]),
  fade: [...toHead(CAR_AT, [[-44, -99.8], [-50, -108.9]]).flat()],
  over: [{ pts: CAR_SKULL, lift: 5, out: 1, sink: 0.6, root: [37, 29, 21, 11], relief: [
    { L: [[-5, -14], [-6.6, 0], [-7.6, 11]], w: 5, h: 2.2 }, { L: [[-7.6, 11], [-6.6, 0], [-5, -14]], w: 5, h: 2.2 }, // はなすじ
    { e: [-13.6, 18.4, 5, 5.6], h: 2.6 }, { e: [2, 18.4, 8, 6.4, 0.15], h: 3.2 }, // ふくらんだ くちもと
    { e: [24, 6, 8, 10], h: 2.2 }, { e: [-24, 5, 4, 8], h: 1.2 }, // ほお
    { L: [[13, 8], [16, 16], [13.6, 25]], w: 3.8, h: 1.5, groove: true }, // くちもとと ほおの さかい
    { e: [-18, -0.6, 5.4, 5], h: -1.8 }, { e: [9.6, -1, 7.4, 6], h: -2 }, // 目の くぼみ
    { e: [-6, 28.8, 6, 3.4], h: 1.8 }, // あご
  ] }],
  step: 1.15,
  row: 0.7,
  tol: 2.4,
  color: [172, 122, 86],
  cool: [0.96, 0.89, 0.84],
  warm: [1.04, 1.02, 0.98],
  contrast: 0.68,
  far: 4,
  relief: [{ e: [6, 46, 13, 24, -0.3], h: 2 }],
  paint: [
    { on: 0, L: [[22, -14], [44, 4], [62, 26]], w: 12, c: [138, 86, 58], a: 0.5, soft: 0.95 },
    { on: 0, L: [[-10, 34], [-7, 56], [2, 80]], w: [10, 13, 15], c: [242, 210, 170], low: 0.72, a: 0.78, soft: 0.95 }, // のどは 白っぽい
    { on: 0, L: [[-14, 31], [2, 35], [18, 30], [32, 18], [38, 6]], w: [5, 7.5, 7.5, 6, 3], c: [104, 62, 42], a: 0.62, soft: 0.95 }, // あごの 下の やわらかい かげ
    { on: 1, e: [2, -19, 25, 8], c: [146, 94, 66], a: 0.5, soft: 0.95 },
    { on: 1, e: [26, 12, 10, 13], c: [202, 156, 118], a: 0.5, soft: 0.95 },
    { on: 1, L: [[-6, -8], [-7, 7]], w: 4, c: [196, 134, 92], a: 0.6, soft: 0.95 },
    { on: 1, L: [[-17.6, 20], [-13, 26.8], [-5, 30.6], [6, 28.6], [18, 22.6]], w: [3.6, 6, 6.6, 6, 3], c: [244, 232, 214], low: 0.72, a: 0.95, soft: 0.8 }, // あご・くちもとの 白
    { on: 1, e: [-14.4, 18, 4.6, 5.4], c: [244, 234, 220], a: 0.85, soft: 0.8 }, { on: 1, e: [3, 18.6, 9, 6.6, 0.1], c: [244, 234, 220], a: 0.85, soft: 0.8 },
    { on: 1, e: [-19, 6, 4.8, 2.4], c: [243, 230, 210], a: 0.8, soft: 0.95 }, { on: 1, e: [11, 6.8, 7.4, 2.8, -0.1], c: [243, 230, 210], a: 0.85, soft: 0.95 }, // 目の 下の 白
    { on: 1, e: [-12, -5.6, 2.2, 5.2, 0.15], c: [243, 230, 210], a: 0.85, soft: 0.9 }, { on: 1, e: [1.8, -6.2, 2.8, 5.8, -0.2], c: [243, 230, 210], a: 0.85, soft: 0.9 }, // 目がしらの 上の 白
  ],
});
// みみの ふさ: 細い 長い 毛の たば。根もとは 立ち、先は そとへ たれる
function carTuft(ctx, x, y, a, seed, side) {
  const rnd = seeded(seed);
  const make = (n, l, w) => Array.from({ length: n }, () => { const q = (rnd() - 0.5); return [x + q * 2.4 - Math.cos(a) * 5 * rnd(), y + Math.abs(q) * 2 - Math.sin(a) * 5 * rnd(), a + q * 0.42, l * (0.55 + rnd() * 0.5), w, side * (5 + rnd() * 6)]; });
  locks(ctx, make(26, 22, 1.3), '#17110f');
  locks(ctx, make(12, 18, 0.5), 'rgba(96,86,82,0.6)');
}
const CAR_EARL = [[-26.5, -10], [-33, -22], [-38.6, -36], [-42, -50, 1], [-33, -43.6], [-21, -32], [-9, -20]];
const CAR_EARR = [[7, -20], [12, -32], [19.6, -46], [29, -58, 1], [35.6, -47], [39, -34], [38.4, -21], [33.4, -6]];
function carEar(ctx, out, hole, seed, near) {
  shape(ctx, out, near ? lgrad(ctx, 20, -10, 34, -56, ['#5a4438', '#2b2422', '#191413']) : lgrad(ctx, -16, -16, -42, -50, ['#4a3a32', '#2c2624', '#171312']));
  within(ctx, out, () => {
    const rnd = seeded(seed);
    const b = (n, make, c, w) => { ctx.beginPath(); for (let q = 0; q < n; q++) { const [x, y, d, l] = make(rnd(), rnd(), rnd()); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l); } ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
    // くろい せなかがわの つや（銀色の 毛が まじる）
    const [x0, x1] = near ? [6, 40] : [-44, -6];
    b(260, (u, v, w) => [mix(x0, x1, u), mix(-58, -8, v), near ? -1.1 + w * 0.4 : -2.2 + w * 0.4, 2.5 + v * 2], 'rgba(170,162,158,0.28)', 0.3);
    shape(ctx, hole, near ? lgrad(ctx, 20, -10, 30, -50, ['#5a403a', '#94776c', '#a5928a']) : lgrad(ctx, -24, -14, -40, -46, ['#8d7468', '#b7a498', '#8d7f78']));
    within(ctx, hole, () => {
      if (near) { ctx.fillStyle = rgrad(ctx, 26, -17, 13, ['rgba(38,22,18,0.75)', 'rgba(46,28,24,0.4)', 'rgba(60,40,36,0)']); ctx.fillRect(8, -34, 32, 32); }
      // うちがわの 長い 白い 毛: 前の ふちから うしろ上へ
      const from = near ? (u) => [mix(9, 27, u), mix(-20, -50, u)] : (u) => [mix(-20, -40, u), mix(-15, -45, u)];
      b(190, (u, v, w) => { const [x, y] = from(u); return [x + v * 3, y + v * 2, near ? -0.75 + w * 0.5 : -2.3 - w * 0.5, 5 + v * 7]; }, 'rgba(238,230,220,0.6)', 0.42);
      b(90, (u, v, w) => { const [x, y] = from(u); return [x + v * 9 * (near ? 1 : -0.4), y + 3 + v * 4, near ? -0.9 + w * 0.5 : -2.2 - w * 0.5, 4 + v * 5]; }, 'rgba(90,66,58,0.5)', 0.4);
    });
  });
}
function carHead(ctx) {
  const H = once('carHead', CAR_HEAD);
  carTuft(ctx, -41.4, -49, -2.35, 711, -1);
  carEar(ctx, CAR_EARL, [[-25, -9], [-32, -22], [-37.6, -35], [-40.6, -46], [-33, -34], [-27, -24], [-20, -14]], 712, false);
  carTuft(ctx, 28.8, -57, -1.2, 713, 1);
  carEar(ctx, CAR_EARR, [[10, -18], [15, -32], [21.6, -44], [28.4, -52], [32, -42], [33.6, -31], [32, -19], [28, -6]], 714, true);
  paintRelief(ctx, H);
  const F = flowOf([[-6, 12, -1.5], [-6, -8, -1.55], [-16, -10, -2.1], [8, -12, -1.1], [26, -10, -0.5], [28, 8, 0.5], [20, 20, 0.9], [-24, 4, 2.6], [-20, 18, 2], [2, 20, 0.7], [-14, 20, 2.3], [-5, 30, 1.5], [44, 10, 0.8], [30, 34, 1.1], [4, 46, 1.4], [-6, 60, 1.4], [30, 60, 1]]);
  drawHairs(ctx, once('carHeadHair', () => hairs(H, 7600, 721, F, { len: 2.4, light: 0.22, dark: 0.28 })), 0.3, 0.55);
  // ほおの 毛を くびへ かぶせる（顔の りんかくを お面の ように 切らない）。あごの 下は みじかく
  drawHairs(ctx, once('carRim', () => fringe(H, 900, 723, flowOf([[-12, -24, -1.9], [12, -24, -1.1], [34, -4, 0.3], [30, 18, 0.8], [14, 28, 1], [-2, 33, 1.4], [-16, 28, 2], [-27, 4, 2.6], [-25, -14, -2.6]]), { form: 1, len: 2.6, out: 0.05, keep: (x, y) => (x > 28 && y < 8 ? 0.5 : x > 8 && y > -4 ? 1.4 : y > 20 ? 0.8 : 0.5) })), 0.32, 0.7);
  const root = once('carRoot', () => { const rnd = seeded(724); return Array.from({ length: 300 }, (_, q) => { const right = q % 5 > 1; const t = rnd(); const x = right ? mix(7, 33.4, t) : mix(-27, -9, t); const y = (right ? mix(-21, -7, t ** 1.5) : mix(-12, -21.6, t)) + rnd() * 3; return [x, y, (right ? mix(-1.3, -0.8, t) : mix(-2.7, -1.9, t)) + (rnd() - 0.5) * 0.5, 2.4 + rnd() * 4, 0.45, (rnd() - 0.5) * 1.4]; }); });
  locks(ctx, root.slice(0, 120), 'rgba(154,100,68,0.85)'); locks(ctx, root.slice(120, 210), 'rgba(112,70,48,0.7)'); locks(ctx, root.slice(210), 'rgba(206,158,118,0.75)');
  within(ctx, CAR_SKULL, () => {
    const rnd = seeded(722);
    const strands = (n, L, w0, w1, dir, len, c, w) => { // 線 L に そった 毛の たば（べた ぬりの 線に しない）
      const P = dense(L, 8, false);
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      for (let q = 0; q < n * 3; q++) { // 3かいに 分けて かさねる（まんなかほど こく、ふちは うすい）
        if (q % n === 0) ctx.beginPath();
        const t = rnd();
        const [x, y] = P[Math.floor(t * (P.length - 1))];
        const o = (rnd() + rnd() - 1) * mix(w0, w1, t) * Math.sin((0.08 + 0.84 * t) * PI); // 両はしと ふちを うすく
        const d = dir + (rnd() - 0.5) * 0.6;
        const l = len * (0.5 + rnd());
        ctx.moveTo(x + o, y);
        ctx.lineTo(x + o + Math.cos(d) * l, y + Math.sin(d) * l);
        if (q % n === n - 1) ctx.stroke();
      }
    };
    const ink = 'rgba(40,26,20,0.42)';
    // 目の 上の くろい すじ（左右 1本ずつ、ひたいへ のぼる）・ひたいの まんなかの うすい すじ。目より 弱く（目が さきに 見える ように）
    strands(70, [[-16.8, -8], [-15.6, -13.4], [-13.6, -19]], 3.2, 2.2, -1.3, 2.6, ink, 0.3);
    strands(90, [[8.4, -10.4], [7.6, -15.4], [5.4, -22]], 4.2, 2.8, -1.7, 2.8, ink, 0.32);
    strands(34, [[-8.8, -9], [-7.8, -21]], 2.6, 2.6, -1.55, 2.8, 'rgba(74,44,30,0.13)', 0.36);
    strands(34, [[-1.4, -11], [-1.6, -22]], 2.6, 2.6, -1.55, 2.8, 'rgba(74,44,30,0.13)', 0.36);
    // 目がしらから はなの よこへ
    strands(80, [[-13.4, 1.6], [-12.6, 6], [-12.4, 12]], 2.4, 3, 1.6, 2.2, ink, 0.4);
    strands(100, [[3.2, 1.6], [0.8, 6], [-0.8, 12]], 2.8, 3.6, 1.9, 2.4, ink, 0.42);
    // ひげの つけねの くろい 毛: 上くちびるの ふくらみの ななめの だ円の 中に 4れつ。れつの あいだに 白い 毛が すこし のこる
    for (const [x, y, rx, ry, a] of [[7.6, 18.2, 6.4, 4.2, 0.4], [-16.8, 17.4, 2.8, 4, 0]]) shape(ctx, ell(x, y, rx, ry, 16, a), rgrad(ctx, x, y, rx, ['rgba(38,24,18,0.46)', 'rgba(38,24,18,0.34)', 'rgba(38,24,18,0)']));
    for (const [L, n] of [[[[3.6, 15], [7, 14.8], [11.4, 16.4]], 44], [[[3.4, 17], [7.6, 17.2], [12.6, 19.2]], 54], [[[4, 19.2], [8, 19.6], [12.4, 21.6]], 44], [[[6, 21.4], [8.8, 21.9], [11.2, 22.9]], 20]]) strands(n, L, 2, 2, 0.35, 1.8, 'rgba(26,17,14,0.4)', 0.34);
    for (const L of [[[-14.8, 14.8], [-18, 15.2]], [[-14.8, 17.2], [-18.8, 17.8]], [[-14.8, 19.6], [-17.8, 20.4]]]) strands(26, L, 1.9, 1.9, 2.8, 1.5, 'rgba(26,17,14,0.4)', 0.34);
    // はな: くろ茶の 毛の ない ひふ（上が ひろい さんかく）
    const pad = [[-13.4, 11.4], [-11, 9.8], [-7.2, 9.3], [-3, 9.6], [0.2, 11.2], [-0.4, 14], [-3.4, 16.6], [-6.4, 18.8], [-9.6, 16.8], [-12.8, 14]];
    shape(ctx, pad, lgrad(ctx, -7, 9, -6.6, 18.8, ['#54413b', '#2f2320', '#1a1311']), 'rgba(30,18,15,0.5)', 0.5);
    shape(ctx, [[-12.6, 13], [-11, 12.7], [-9.6, 14.6], [-10.6, 15.2]], '#080505');
    shape(ctx, [[-0.9, 12.7], [-2.8, 12.5], [-4.3, 14.6], [-3, 15.4]], '#080505');
    // 口（みじかく まっすぐ。わらい顔にも おこり顔にも しない）
    stroke(ctx, [[-6.5, 18.6], [-6.6, 21.8]], 'rgba(44,26,22,0.8)', 0.6);
    stroke(ctx, [[-14.6, 24.4], [-12, 24], [-9.2, 23.1], [-6.6, 21.9], [-2.6, 23.6], [2, 24.8], [6, 25.6]], 'rgba(56,34,28,0.7)', 0.55);
  });
  beastEye(ctx, -18.2, -0.8, 4, 3.9, { iris: ['#b7a262', '#857843', '#3d361c'], duct: [-13.6, 2.6], lid: 0.3, pupil: 0.56, look: 0.14 });
  beastEye(ctx, 9.6, -1.6, 5.3, 4.6, { iris: ['#b7a262', '#857843', '#3d361c'], duct: [3.4, 2.5], lid: 0.34, pupil: 0.55, look: -0.08 });
  // ひげ
  for (const [x, y, dx, dy] of [[10, 17, 25, -2], [11, 19.6, 26, 4], [10.4, 22, 22, 10]]) stroke(ctx, [[x, y], [x + dx * 0.5, y + dy * 0.3], [x + dx, y + dy]], 'rgba(255,250,242,0.7)', 0.3);
  for (const [x, y, dx, dy] of [[-18, 16, -14, -2], [-18.6, 18.6, -15, 4], [-17.6, 21, -11, 9]]) stroke(ctx, [[x, y], [x + dx * 0.5, y + dy * 0.3], [x + dx, y + dy]], 'rgba(96,82,74,0.5)', 0.3);
}
export const caracal = {
  group: 'cat', level: 3, similar: ['lynx', 'serval', 'puma'],
  box: [-99, -162, 92, 5],
  draw(ctx) {
    shape(ctx, ell(-9, -0.6, 77, 3, 44), 'rgba(70,58,44,0.14)');
    const [f2, h2, body] = [
      once('carF2', () => carFar(CAR_FORE2, [{ L: [[-48, -64], [-58, -48], [-71, -32]], w: 3, h: 0.6, groove: true }, { e: [-77, -21, 4, 4], h: 1 }], [{ L: [[-68, -52], [-80, -28], [-86, -8]], w: 3, c: [210, 168, 130], a: 0.55, soft: 0.95 }, { L: [[-48, -60], [-58, -44]], w: 6, c: [118, 72, 50], a: 0.55, soft: 0.95 }])),
      once('carH2', () => carFar(CAR_HIND2, [{ e: [27.4, -28, 3.4, 3.4], h: 1.2 }, { L: [[21, -44], [24.4, -32], [18.1, -16]], w: 1.8, h: 0.9, groove: true }], [{ e: [28, -57, 16, 10], c: [112, 68, 48], a: 0.7, soft: 0.95 }, { L: [[14.8, -48], [19, -33], [14.8, -17], [8.7, -6]], w: 3.2, c: [214, 174, 136], a: 0.55, soft: 0.95 }])),
      once('carB', CAR_COAT)];
    for (const [k, R, s] of [['carFH1', f2, 731], ['carFH2', h2, 732]]) {
      paintRelief(ctx, R);
      drawHairs(ctx, once(k, () => hairs(R, 1500, s, () => 1.7, { len: 1.8, light: 0.3, dark: 0.3 })), 0.16, 0.6);
      drawHairs(ctx, once(`${k}b`, () => hairs(R, 500, s + 5, () => 1.8, { len: 2.4, light: 0.26, dark: 0.26 })), 0.36, 0.26);
    }
    // ゆびは まるい こぶが 4つ。つめは 引っこめて あるくので 出さない
    pawToes(ctx, [[-76, -6.4, 1.5, 4.3, 4], [-87, -7.6, 1.9, 4.3, 4.2], [-80, -7, 1.6, 4.9, 4.6], [-83.8, -7.2, 1.7, 5.1, 4.6]], CAR_TOE2);
    pawToes(ctx, [[16.4, -6.2, 1.5, 4.1, 3.8], [9, -7, 1.9, 4.1, 4], [13.5, -6.6, 1.6, 4.7, 4.4], [11, -6.8, 1.7, 4.9, 4.4]], CAR_TOE2);
    paintRelief(ctx, body);
    drawHairs(ctx, once('carHair2', () => hairs(body, 2600, 704, CAR_FLOW, { len: 2.5, light: 0.18, dark: 0.2 })), 0.34, 0.24); // カードの 大きさでも 毛なみが 見える 太さの 毛
    drawHairs(ctx, once('carHair', () => hairs(body, 8000, 701, CAR_FLOW, { len: 1.9, light: 0.26, dark: 0.3 })), 0.16, 0.6);
    // おなかの 白い 毛: わきばらの 赤茶と 毛の 長さで まざる（まっすぐな さかいめに しない）
    const bel = once('carBelly', () => { const rnd = seeded(703); const P = dense([[-14, -51.4], [-2, -53.2], [8.7, -57.4], [20, -61.6]], 12, false); return Array.from({ length: 420 }, () => { const t = rnd(); const [x, y] = P[Math.floor(t * (P.length - 1))]; const k = rnd() ** 1.4 * 8 * (0.4 + Math.sin(t * PI) * 0.6); return [x, y - k + 0.6, 0.45 - t * 0.5 + rnd() * 0.5, (1.6 + rnd() * 1.6) * (k < 2 ? 0.7 : 1), 0.3, (rnd() - 0.3) * 0.8]; }); });
    within(ctx, CAR_BODY, () => {
      locks(ctx, bel.slice(0, 220), 'rgba(222,186,150,0.28)');
      locks(ctx, bel.slice(220, 330), 'rgba(252,232,202,0.3)');
      locks(ctx, bel.slice(330), 'rgba(160,112,82,0.3)');
    });
    drawHairs(ctx, once('carFringe', () => fringe(body, 520, 702, CAR_FLOW, { len: 1.6, out: 0.2, keep: (x, y) => (y > -44 ? 0.3 : 0.6) })), 0.24, 0.75);
    pawToes(ctx, [[-32.6, -4, 1.45, 4.5, 4.4], [-45, -5, 1.95, 4.7, 4.6], [-36.8, -4.4, 1.55, 5.3, 5], [-41.2, -4.6, 1.7, 5.5, 5]], CAR_TOE);
    pawToes(ctx, [[62, -4, 1.45, 4.3, 4.2], [49.6, -4.6, 1.95, 4.3, 4.4], [57.8, -4.2, 1.55, 4.9, 4.8], [53.4, -4.4, 1.7, 5.1, 4.8]], CAR_TOE);
    ctx.save();
    ctx.translate(CAR_AT[0], CAR_AT[1]);
    ctx.scale(CAR_AT[2], CAR_AT[2]);
    carHead(ctx);
    ctx.restore();
  },
};

// ---------- フォッサ ----------
// 写真（よこ向き・こちらを 見る 4まい・枝の 上）で はかった 比 → 絵:
//   かたの 高さ 1 に たいして どうの 長さ 2.0 → 1.9、どうの ふかさ ひじの うしろ 0.57・おなか 0.6〜0.7・ももの 前 0.6 → 0.58・0.53・0.49（くびれない 長い つつ。枝を おりるので すこし のびて ほそい）、
//   くびの 太さ 0.48 → 0.5、顔の はば 0.40 → 0.42、手くび 0.18〜0.20 → 0.19、足の うら（かかと〜ゆび）0.4〜0.45 → 0.5、しっぽは あたまと どうを あわせた 長さの 0.9 → 0.84、根もと 0.24 で だんだん 細く。
//   顔は はば 1 に 高さ 1.22、はなの 高さの はば 0.54〜0.61 → 0.57（くさび形）、目の はば 0.17〜0.20 → 0.20、はな 0.33 → 0.31、みみ 0.4（そとへ 30〜45ど ひらく）。
// ほそい 枝を あたまから おりて くる ところ: この 動物の いちばんの とくいわざで、ピューマ・マングース・イタチの どれとも かげが ちがう。
// うしろあしは ひざ → すね → かかと と おれて、足の うらを ぜんぶ 枝に つける（この 種類の あるきかた。もものまま 足に つながると ふとい まりに 見えた）。
const FOS_AT = [-84, -9, 0.445]; // あたまの まんなかと 大きさ
const FOS_BODY = [
  // くび → かた → せなか → こし → しっぽの つけね
  [-76, -19], [-70, -22.4], [-60, -24], [-50, -24], [-40, -23.4], [-26, -23.6], [-12, -25.6], [2, -29], [16, -33.4], [28, -37], [38, -39.6], [47, -40.4], [54, -38.6], [58, -32], [58.6, -25],
  // うしろあし: ももの うしろ → すねの うしろ → かかと → 枝に つけた 足の うら → ゆびの つけね
  [56, -17], [51, -10.4], [47.2, -5], [47.8, 0], [51, 5], [54.6, 9.8], [53.4, 13.6], [48.6, 15.6], [42, 17.6], [35, 19.6], [29.4, 20.6], [26, 20], [25.4, 17.2], [28.6, 14.6], [34.6, 12.2], [38.4, 8.8],
  // すねの 前 → ひざの 下
  [37.6, 4.8], [33.6, 1.2], [27.8, -1], [22, -2.2], [17.4, -4.2],
  // おなか
  [10, -1.4], [0, 3.2], [-10, 7.2], [-18, 9.6], [-23.6, 11.8],
  // まえあし
  [-27.4, 15.4], [-31, 20.6], [-35, 26], [-38.6, 31], [-40.4, 35.4], [-43.6, 38.2], [-48.6, 39.2], [-52.6, 38.4], [-53.8, 35.6], [-52.4, 32], [-50, 28], [-48.4, 23], [-48.8, 17],
  // むね → のど
  [-52, 13], [-57.6, 9], [-64, 7], [-72, 5.4], [-78, 0],
];
const FOS_TAIL = snake([[34, -33], [47, -33.8], [58, -37.6], [69, -45], [80, -53], [91, -56.4], [100.6, -51.6], [106.4, -41], [108.4, -28], [107.4, -14], [107.2, -1], [109.4, 9], [113.4, 16.4]], [8, 13.6, 14.6, 12.8, 11.4, 10.4, 9.8, 9.2, 8.6, 8.2, 7.8, 7, 5.6], 60).outline;
const FOS_COAT = () => relief({
  base: FOS_BODY,
  step: 1.3,
  row: 0.6,
  tol: 2.8,
  color: [142, 98, 67],
  cool: [0.92, 0.89, 0.89],
  warm: [1.05, 1.01, 0.95],
  contrast: 0.76,
  over: [{ pts: FOS_TAIL, root: [34, -32, 64, -42], lift: 2, out: 1, sink: 0.12, k: 1.3 }],
  relief: [
    { e: [-41, -5, 9, 14, 0.3], h: 3 }, { e: [-37, 13, 7, 8, 0.3], h: 1.8 }, // かた・うで
    { L: [[-28, -18], [-25, -5], [-27, 9]], w: 5, h: 1.8, groove: true },
    { L: [[-56, -21], [-56, -8], [-52, 7]], w: 4.4, h: 1, groove: true }, // くびと かた
    { e: [-4, -11, 19, 10, -0.15], h: 2 },
    { e: [42, -24, 11, 13, 0.5], h: 3.6 }, { e: [27, -11, 7, 6, 0.6], h: 2.4 }, // もも・ひざ
    { L: [[22, -33], [16, -20], [17, -7]], w: 6, h: 1.5, groove: true },
    { L: [[52, -12], [45, -8.4], [38, -6], [31, -5]], w: 3, h: 1.4, groove: true }, // ももと すねの さかい
    { e: [51, 9, 4, 4.4], h: 1.8 }, { L: [[46, -1], [49, 5], [52, 9]], w: 1.5, h: 0.5, groove: true }, // かかと
    { L: [[38, 9.6], [44, 9.6], [50, 11.6]], w: 2, h: 1, groove: true }, // すねと 足の こう
    { L: [[-45, 20], [-44, 28], [-47, 35]], w: 2, h: 0.7, groove: true },
  ],
  paint: [
    { L: [[-76, -18], [-50, -22], [-24, -22], [4, -28], [28, -36], [50, -39], [66, -46]], w: [7, 9, 10, 10, 10, 9, 5], c: [92, 72, 61], a: 0.84, soft: 0.95 }, // せなかは はいいろがかった こげ茶
    { on: 0, e: [-40, -3, 9, 11], c: [156, 104, 68], a: 0.5, soft: 0.95 }, { on: 0, e: [41, -21, 12, 11], c: [158, 104, 66], a: 0.5, soft: 0.95 },
    { on: 0, L: [[-76, 0], [-64, 2.6], [-53, 10], [-47, 15]], w: [6, 7.4, 7, 3], c: [222, 172, 114], low: 0.94, a: 0.86, soft: 0.95 }, // のど・むねは うすい 黄ちゃ
    { on: 0, L: [[-26, 9], [-12, 5], [2, 0], [14, -4.6], [26, -9]], w: [4, 7, 7, 5, 0.6], c: [222, 172, 114], low: 0.94, a: 0.86, soft: 0.95 }, // おなか
    { on: 0, L: [[-36, 21], [-44, 31], [-50, 37]], w: 7, c: [106, 76, 60], a: 0.66, soft: 0.95 }, { on: 0, L: [[43, -2], [51, 9], [40, 15], [29, 18]], w: [1, 5, 5, 5], c: [108, 76, 58], a: 0.66, soft: 0.95 }, // あし先は こい
    { on: 1, L: [[60, -40], [80, -54], [92, -57], [104, -48], [108, -28], [110, 0]], w: 3.4, c: [92, 68, 56], a: 0.55, soft: 0.95 },
  ],
});
const FOS_FLOW = flowOf([[-70, -18, 0.05], [-50, -20, 0], [-20, -20, -0.15], [6, -26, -0.3], [34, -36, -0.25], [52, -36, -0.3], [55, -24, 1.2], [-62, 0, 0.6], [-40, 0, 1.4], [-42, 22, 2], [-46, 34, 2.4], [0, -6, -0.25], [-12, 4, -0.2], [12, -6, -0.3], [38, -18, 1.2], [28, -6, 1.1], [44, 0, 0.9], [40, 11, 2.8], [66, -44, -0.6], [82, -55, -0.5], [100, -52, 0.8], [106, -34, 1.5], [109, -8, 1.3]]);
// えだの まんなかの 線（左下 → 右上）。足は みんな この 上に のる
const FOS_BRANCH = [[-104, 49.6], [-82, 47], [-56, 43], [-30, 36.4], [-4, 30], [22, 23.6], [46, 17.4], [68, 10], [88, 2]];
function fosBranch(ctx) {
  const [S, lines, spots] = once('fosBr', () => {
    const S0 = snake(FOS_BRANCH, [5, 6, 6.6, 7, 7.2, 7, 7.6, 7.4, 6.4], 70);
    const rnd = seeded(841);
    const wob = (list, d) => list.map(([x, y], k) => [x, y + (Math.sin(k * 0.9) * 0.24 + (rnd() - 0.5) * 0.34) * d]);
    const at = (i, o) => { const k = Math.min(68, Math.floor(i)); const f = i - k; const m = (a, b) => [mix(a[0], b[0], f), mix(a[1], b[1], f)]; const [u, d] = [m(S0.up[k], S0.up[k + 1]), m(S0.down[k], S0.down[k + 1])]; return [mix(u[0], d[0], o), mix(u[1], d[1], o)]; };
    const L = [[], []];
    for (let q = 0; q < 190; q++) { const [i, o, n] = [rnd() * 62, 0.04 + rnd() * 0.92, 1.4 + rnd() * 5]; const P = [0, 0.33, 0.66, 1].map((t) => at(Math.min(68.9, i + t * n), clamp(o + (rnd() - 0.5) * 0.09, 0.03, 0.97))); L[q % 3 ? 0 : 1].push(P); }
    const sp = Array.from({ length: 9 }, () => { const [x, y] = at(rnd() * 66, 0.1 + rnd() * 0.5); return [x, y, 0.4 + rnd() * 0.6]; });
    return [[...wob(S0.up, 1), ...wob(S0.down, 1).reverse()], L, sp];
  });
  shape(ctx, S, lgrad(ctx, -6, 26, -1, 37, ['#b09c84', '#8d7860', '#54433a']));
  within(ctx, S, () => {
    stroke(ctx, FOS_BRANCH.map(([x, y]) => [x + 1, y + 3.4]), 'rgba(44,32,28,0.4)', 2.6); // 下がわの かげ
    stroke(ctx, FOS_BRANCH.map(([x, y]) => [x, y - 2.2]), 'rgba(224,208,184,0.3)', 1.6);
    for (const [q, c, w] of [[0, 'rgba(50,36,28,0.42)', 0.24], [1, 'rgba(220,204,180,0.3)', 0.24]]) { ctx.beginPath(); for (const P of lines[q]) P.forEach(([x, y], k) => ctx[k ? 'lineTo' : 'moveTo'](x, y)); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
    for (const [x, y, q] of spots) shape(ctx, ell(x, y, q * 1.5, q * 0.7, 9, -0.3), 'rgba(176,186,160,0.35)');
    // からだの おとす かげ
    for (const [x, y, q] of [[-46, 41, 11], [40, 20, 13], [-82, 47, 9], [62, 12, 10], [-10, 31, 16]]) { ctx.fillStyle = rgrad(ctx, x, y, q, ['rgba(30,20,16,0.42)', 'rgba(30,20,16,0)']); ctx.fillRect(x - q, y - q, q * 2, q * 2); }
  });
  for (const [x, y, q] of [[-103, 49.5, 2.3], [88.4, 1.8, 2.9]]) shape(ctx, ell(x, y, q * 0.55, q, 14, -0.25), '#a8937a', 'rgba(70,52,40,0.7)', 0.4); // おれ口
}
const FOS_FORE2 = [[-58, -10, 1], [-62, 4], [-66.6, 13], [-72, 21], [-77.6, 28], [-82, 33.4], [-86, 37.6], [-87.6, 41], [-85.4, 43.6], [-80.4, 44], [-75.4, 42], [-72.4, 37.4], [-68.6, 31], [-62.8, 25], [-55, 20], [-48, 15], [-44, -2, 1]];
const FOS_HIND2 = [[42, -30, 1], [52, -22], [59, -16], [65.4, -10.6], [70, -5], [73, 0.6], [72.4, 4.6], [68, 6.8], [61, 9], [54, 11.2], [50, 11.8], [48.8, 9.2], [52.4, 6], [57.4, 3], [59.4, -0.6], [55, -5], [46, -9.6], [38, -13], [34, -22, 1]];
const fosFar = (pts, relief1, paint) => relief({ base: pts, step: 1.2, row: 0.6, tol: 2.6, color: [114, 80, 60], cool: [0.92, 0.88, 0.88], dim: 0.84, relief: relief1, paint });
// あたま（自分の めもり。あとで ちぢめて のせる）: 目の ところが いちばん ひろく、はなへ むかって くさび形に せまく なる
const FOS_SKULL = [
  [-15.6, -28.6], [-5, -31.4], [8, -30], [19, -24.6], [26, -14], [28.2, -2], [25.4, 8], [18.6, 16.4], [11.4, 23], [6, 29], [0.4, 34.8], [-5.2, 38.6], [-11.8, 39.4], [-16.8, 36.8], [-20.4, 31], [-22.6, 24], [-25, 15.6], [-28.2, 7], [-29.6, -3], [-28, -14.6], [-23.4, -23.4],
];
const FOS_HEAD = () => relief({
  base: toHead(FOS_AT, [[-76, -19], [-70, -22.4], [-60, -24], [-51, -23.6], [-45, -20], [-44, -6], [-48, 8], [-54, 11], [-57.6, 9], [-64, 7], [-72, 5.4], [-78, 0]]),
  fade: [...toHead(FOS_AT, [[-51, -5], [-65, -8]]).flat()],
  over: [{ pts: FOS_SKULL, lift: 5, out: 1, sink: 0.6, root: [34, 14, 20, 6], relief: [
    { L: [[-5, -18], [-9, 0], [-12, 18]], w: 6.4, h: 2.4 }, { L: [[-12, 18], [-9, 0], [-5, -18]], w: 6.4, h: 2.4 }, // はなすじ
    { e: [-9, 28, 10.6, 8], h: 4.6 }, { e: [-10, 37, 7, 3], h: 1.6 }, // はなづら・あご
    { e: [20, 4, 7, 8], h: 2 },
    { e: [8.4, 0, 7.4, 6.4], h: -2.2 }, { e: [-21, -1, 6, 6], h: -2 }, // 目の くぼみ
    { e: [9, -10, 7.6, 3, 0.2], h: 1.5 }, { e: [-21, -11, 5, 2.6, -0.2], h: 1.3 },
    { L: [[3, 8], [4, 18], [3, 27]], w: 4.4, h: 2.4, groove: true }, { L: [[-21, 10], [-22, 18], [-21.6, 24]], w: 2.6, h: 1, groove: true }, // はなづらの よこの かげ
  ] }],
  step: 1.25,
  row: 0.7,
  tol: 2.4,
  color: [122, 91, 72],
  cool: [0.92, 0.88, 0.92],
  warm: [1.05, 1.01, 0.96],
  contrast: 0.64,
  far: 4,
  paint: [
    { on: 0, L: [[14, -24], [44, -32], [80, -36]], w: [14, 20, 24], c: [92, 72, 61], a: 0.84, soft: 0.95 },
    { on: 0, L: [[2, 34], [34, 30], [64, 42]], w: [13, 17, 17], c: [222, 172, 114], low: 0.9, a: 0.86, soft: 0.95 },
    { on: 0, L: [[-12, 40], [4, 42], [18, 30], [30, 16], [34, 0]], w: [5, 7, 7.4, 6, 3], c: [74, 50, 40], a: 0.6, soft: 0.95 }, // あごの 下の やわらかい かげ
    { on: 1, e: [-2, -21, 24, 9], c: [96, 74, 63], a: 0.55, soft: 0.95 },
    { on: 1, L: [[-6, -10], [-9, 6], [-12, 18]], w: 6, c: [122, 102, 94], a: 0.6, soft: 0.95 }, // はなすじは はいちゃ
    { on: 1, e: [21, 7, 8, 11], c: [162, 108, 70], a: 0.7, soft: 0.95 }, { on: 1, e: [-26, 8, 4, 8], c: [154, 104, 70], a: 0.55, soft: 0.95 }, // ほおは すこし 赤い
    { on: 1, e: [9.4, -9.6, 6.6, 2.6, 0.05], c: [178, 146, 120], a: 0.5, soft: 0.95 }, { on: 1, e: [-21, -10.2, 4.8, 2.4, -0.05], c: [170, 140, 116], a: 0.5, soft: 0.95 }, // 目の 上の うすい 毛
    { on: 1, L: [[-19, 33], [-13.6, 36.6], [-6, 36.6], [0, 32.6]], w: [2.6, 4.2, 4.4, 2.6], c: [204, 184, 166], low: 0.7, a: 0.85, soft: 0.95 }, // あご
    { on: 1, e: [0, 26, 6, 6], c: [158, 134, 116], a: 0.6, soft: 0.95 }, { on: 1, L: [[6, 8], [8, 18], [6, 28]], w: 3, c: [84, 60, 50], a: 0.45, soft: 0.95 },
    { on: 1, e: [8.4, 0, 8.4, 7.4], c: [72, 52, 44], a: 0.45, soft: 0.95 }, { on: 1, e: [-21, -1, 7, 7], c: [72, 52, 44], a: 0.55, soft: 0.95 },
  ],
});
// みみ: まるく 大きく、あたまの よこから そとへ ひらく（まっすぐ 上に 立てると こぐまや ねずみに 見えた）
const FOS_EARR = [[11, -27], [15.6, -36.6], [23.6, -44], [33.6, -45.8], [41.4, -40.6], [43.6, -31], [39.6, -21.6], [32.6, -14.6], [25, -9]];
const FOS_EARL = [[-12.6, -27.4], [-16.6, -36.4], [-23.8, -42.8], [-32.6, -43.4], [-39, -37.4], [-40, -28.4], [-35.6, -19.8], [-27, -12]];
function fosEar(ctx, out, hole, pit, seed, near) {
  const s = near ? 1 : -1;
  shape(ctx, out, rgrad(ctx, pit[0], pit[1], 34, near ? ['#6c4a3a', '#8d6752', '#9c765e'] : ['#5c4034', '#785846', '#886752'])); // ふちの 線は ひかない（下の 毛で ふちを 作る）
  within(ctx, out, () => {
    shape(ctx, hole, rgrad(ctx, pit[0], pit[1], 26, ['#2e1a16', '#5c3832', '#90645a', '#a67e70']));
    const rnd = seeded(seed);
    const brush = (n, make, c, w) => { ctx.beginPath(); for (let q = 0; q < n; q++) { const [x, y, d, l] = make(rnd(), rnd(), rnd()); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l); } ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
    // 前の ふちから うちがわへ かぶさる 毛、ふちの みじかい 毛
    brush(170, (u, v, w) => [pit[0] - s * (9 - v * 6), pit[1] + 5 - u * 22, (near ? -0.7 : -2.44) + (w - 0.5) * 0.7, 3 + v * 5], 'rgba(204,166,134,0.55)', 0.4);
    brush(90, (u, v, w) => [pit[0] - s * (8 - v * 8), pit[1] + 6 - u * 18, (near ? -0.7 : -2.44) + (w - 0.5) * 0.7, 3 + v * 4], 'rgba(58,34,28,0.5)', 0.4);
    const E = dense(out, 8);
    brush(420, (u, v, w) => { const [x, y] = E[Math.floor(u * E.length)]; return [x, y, Math.atan2(pit[1] - 6 - y, pit[0] + s * 4 - x) + (w - 0.5) * 1.6, 1.4 + v * 1.8]; }, near ? 'rgba(208,172,142,0.6)' : 'rgba(174,138,112,0.6)', 0.34);
  });
}
function fosHead(ctx) {
  const H = once('fosHead', FOS_HEAD);
  fosEar(ctx, FOS_EARL, [[-16, -25], [-20, -35], [-26, -40], [-33, -40.6], [-36.8, -35.6], [-36.6, -28], [-32, -20], [-26, -13]], [-25, -21], 811, false);
  paintRelief(ctx, H);
  fosEar(ctx, FOS_EARR, [[14, -25], [19, -35], [26, -41.4], [33.6, -42.6], [39, -37.6], [40, -30.4], [36, -22], [28, -12]], [25, -20], 812, true);
  const F = flowOf([[-12, 12, -1.4], [-8, -10, -1.5], [-22, -12, -2.1], [10, -14, -1], [24, -8, -0.3], [24, 10, 0.5], [12, 24, 0.8], [-26, 10, 2.4], [-21, 28, 2], [-2, 33, 1.1], [-12, 37, 1.6], [46, -20, 0.05], [44, 20, 0.6], [70, 0, 0.3], [20, 38, 0.7]]);
  drawHairs(ctx, once('fosHeadHair', () => hairs(H, 6800, 821, F, { len: 2, light: 0.3, dark: 0.32 })), 0.26, 0.58);
  drawHairs(ctx, once('fosRim', () => fringe(H, 760, 823, flowOf([[-12, -30, -2], [10, -30, -1], [28, -4, 0.3], [20, 18, 0.8], [6, 34, 1.2], [-10, 40, 1.6], [-22, 34, 2.2], [-29, 4, 2.4], [-26, -18, -2.7]]), { form: 1, len: 2, out: 0.05, keep: (x, y) => (x > 12 && y > -8 ? 1.5 : 0.6) })), 0.3, 0.7);
  const root = once('fosRoot', () => { const rnd = seeded(824); return Array.from({ length: 240 }, (_, q) => { const right = q % 5 > 1; const t = rnd(); const x = right ? mix(10, 28, t) : mix(-27, -13, t); const y = (right ? mix(-28, -9, t ** 1.3) : mix(-13, -28, t)) + rnd() * 3; return [x, y, (right ? mix(-1.2, -0.3, t) : mix(-2.7, -1.9, t)) + (rnd() - 0.5) * 0.5, 2 + rnd() * 3.6, 0.42, (rnd() - 0.5) * 1.2]; }); });
  locks(ctx, root.slice(0, 110), 'rgba(112,84,68,0.85)'); locks(ctx, root.slice(110, 170), 'rgba(74,54,46,0.75)'); locks(ctx, root.slice(170), 'rgba(180,144,118,0.65)');
  within(ctx, FOS_SKULL, () => {
    const rnd = seeded(822);
    for (let q = 0; q < 26; q++) disc(ctx, mix(0, 7, rnd()), mix(25, 31, rnd()), 0.34, 'rgba(40,26,22,0.55)'); // ひげの つけね
    // はな: 毛の ない 大きい くろっぽい ひふ。つやは うすく ひろく（ガラスの ような 白い 点に しない）
    const pad = [[-20.6, 24.6], [-19, 20.4], [-14.4, 18], [-8, 18.2], [-3.6, 20.8], [-2.6, 25], [-5.2, 29], [-10.8, 31.6], [-16.6, 30.8], [-19.8, 28]];
    shape(ctx, pad, lgrad(ctx, -13, 17.6, -10, 32, ['#6a5d5e', '#423839', '#231c1d']), 'rgba(34,24,23,0.55)', 0.6);
    within(ctx, pad, () => {
      for (let q = 0; q < 120; q++) disc(ctx, mix(-21, -3, rnd()), mix(18, 32, rnd()), 0.2 + rnd() * 0.16, rnd() < 0.5 ? 'rgba(232,226,228,0.13)' : 'rgba(0,0,0,0.26)');
      ctx.fillStyle = rgrad(ctx, -13, 20.4, 6, ['rgba(222,212,212,0.28)', 'rgba(222,212,212,0)']);
      ctx.fillRect(-20, 15, 14, 12);
      stroke(ctx, [[-12.4, 24], [-12, 28], [-11.6, 32]], 'rgba(14,10,10,0.7)', 0.7);
    });
    shape(ctx, [[-19.6, 25.2], [-18, 23.6], [-15.9, 24.6], [-15.7, 26.8], [-17, 27.5], [-18, 26.4]], '#080606');
    shape(ctx, [[-4, 25], [-6, 23.3], [-8.8, 24.3], [-9.3, 26.7], [-7.8, 27.8], [-6.4, 26.6]], '#080606');
    stroke(ctx, [[-11.6, 31.8], [-11.6, 33.6]], 'rgba(30,20,19,0.8)', 0.7);
    stroke(ctx, [[-19.4, 34], [-15.6, 34.2], [-11.6, 33.6], [-7.4, 34.2], [-3.6, 34], [-1, 34.4]], 'rgba(30,20,19,0.75)', 0.7); // 口は みじかく まっすぐ
  });
  beastEye(ctx, -21, -0.8, 4.3, 4.6, { iris: ['#c98f42', '#9a662c', '#402612'], lid: 0.1, pupil: 0.48, look: 0.12 });
  beastEye(ctx, 8.4, 0, 5.3, 5.1, { iris: ['#c98f42', '#9a662c', '#402612'], lid: 0.1, pupil: 0.48, look: -0.06 });
  for (const [x, y, dx, dy] of [[4, 26, 34, 1], [5, 28, 36, 9], [4, 30, 30, 17], [2, 31, 20, 21]]) stroke(ctx, [[x, y], [x + dx * 0.5, y + dy * 0.28], [x + dx, y + dy]], 'rgba(238,218,194,0.65)', 0.32);
  for (const [x, y, dx, dy] of [[-22, 27, -20, 0], [-22.4, 28.6, -22, 8], [-21.6, 30, -16, 15]]) stroke(ctx, [[x, y], [x + dx * 0.5, y + dy * 0.28], [x + dx, y + dy]], 'rgba(74,54,46,0.6)', 0.3);
}
// 足の こうの 毛を ゆびの 根もとに かぶせる（ゆびを あとから さした ように 見せない）
function fosInstep(ctx, x, y, a, wide, seed) {
  const rnd = seeded(seed);
  const list = Array.from({ length: 80 }, () => { const o = (rnd() - 0.5) * wide; return [x - Math.sin(a) * o + rnd() * 2.6, y + Math.cos(a) * o - rnd() * 1, a + (rnd() - 0.5) * 0.4, 1.6 + rnd() * 1.8, 0.32, (rnd() - 0.5) * 0.5]; });
  locks(ctx, list.slice(0, 48), 'rgba(150,114,90,0.4)');
  locks(ctx, list.slice(48), 'rgba(88,62,50,0.34)');
}
const FOS_TOE = [[146, 106, 79], [122, 86, 64], [58, 38, 30]];
const FOS_TOE2 = [[112, 80, 61], [92, 63, 48], [44, 29, 24]];
export const fossa = {
  group: 'fossa', level: 3, similar: ['puma', 'civet', 'eurasianOtter'],
  box: [-107, -63, 118, 54],
  draw(ctx) {
    fosBranch(ctx);
    paintRelief(ctx, once('fosF2', () => fosFar(FOS_FORE2, [{ L: [[-58, 6], [-68, 22], [-77, 35]], w: 3, h: 0.8, groove: true }, { e: [-58, 6, 7, 7], h: 1.6 }], [{ e: [-54, 12, 14, 9], c: [72, 48, 42], a: 0.75, soft: 0.95 }, { L: [[-66, 14], [-79, 31], [-86, 39]], w: 3, c: [146, 108, 86], a: 0.45, soft: 0.95 }])));
    paintRelief(ctx, once('fosH2', () => fosFar(FOS_HIND2, [{ e: [69, 0, 4, 4], h: 1.2 }, { L: [[57, 6], [63, 4], [69, 4.4]], w: 1.8, h: 0.7, groove: true }], [{ e: [48, -18, 12, 8], c: [66, 44, 40], a: 0.8, soft: 0.95 }])));
    for (const [k, v] of [['fosF2', 803], ['fosH2', 804]]) drawHairs(ctx, once(`${k}h`, () => hairs(kept[k], 1300, v, () => 2.3, { len: 1.6, light: 0.3, dark: 0.3 })), 0.14, 0.55);
    pawToes(ctx, [[-83, 38.4, PI - 0.3, 6, 3.4], [-82.4, 40.2, PI - 0.5, 6.6, 3.8], [-80.4, 41.2, PI - 0.85, 5.6, 3.8], [-78.4, 40.2, PI - 1.15, 5, 3.6]], FOS_TOE2, true);
    pawToes(ctx, [[53, 8, PI - 0.3, 5.4, 3.4], [52, 9.6, PI - 0.55, 5, 3.4]], FOS_TOE2, true);
    const body = once('fosB', FOS_COAT);
    paintRelief(ctx, body);
    // せなかには はいいろの さし毛
    const grey = once('fosGrey', () => { const rnd = seeded(805); const P = dense([[-56, -21], [-36, -20], [-12, -22], [10, -28], [32, -35], [46, -37]], 10, false); return Array.from({ length: 620 }, () => { const [x, y] = P[Math.floor(rnd() * (P.length - 1))]; const [u, v] = [x + rnd() * 3, y + rnd() ** 1.5 * 15 - 2]; return [u, v, FOS_FLOW(u, v) + (rnd() - 0.5) * 0.4, 1.6 + rnd() * 1.6, 0.22, (rnd() - 0.5) * 0.6]; }).filter(([x, y]) => body.deep(x, y)); });
    drawHairs(ctx, once('fosHair2', () => hairs(body, 2800, 806, FOS_FLOW, { len: 2.5, light: 0.28, dark: 0.3 })), 0.34, 0.28); // カードの 大きさでも 毛なみが 見える 太さの 毛
    locks(ctx, grey, 'rgba(186,166,146,0.26)');
    drawHairs(ctx, once('fosHair', () => hairs(body, 8000, 801, FOS_FLOW, { len: 1.8, light: 0.3, dark: 0.3 })), 0.14, 0.6);
    drawHairs(ctx, once('fosFringe', () => fringe(body, 520, 802, FOS_FLOW, { len: 1, out: 0.05 })), 0.18, 0.7);
    pawToes(ctx, [[-49.4, 34.2, PI - 0.3, 6, 3.6], [-49, 36, PI - 0.5, 6.8, 4], [-47.4, 36.8, PI - 0.85, 5.8, 4], [-45.6, 35.6, PI - 1.15, 5, 3.8]], FOS_TOE, true);
    pawToes(ctx, [[30, 16, PI - 0.3, 5.8, 3.4], [30.4, 17.6, PI - 0.5, 6.6, 3.8], [31.6, 18.2, PI - 0.85, 5.4, 3.8], [34.4, 18, PI - 1.2, 4.2, 3.6]], FOS_TOE, true);
    fosInstep(ctx, -45.4, 33, 2.4, 5.6, 851);
    fosInstep(ctx, 35.4, 15.6, 2.7, 4.4, 852);
    ctx.save();
    ctx.translate(FOS_AT[0], FOS_AT[1]);
    ctx.scale(FOS_AT[2], FOS_AT[2]);
    fosHead(ctx);
    ctx.restore();
  },
};

export const SPECIES = { caracal, fossa };
export const MARK_POINTS = {
  caracal: [[-46, -152, 1], [14, -84, 1], [65.5, -27, 1], [-74, -126, -1]],
  fossa: [[98, -53, 1], [0, -14, 1], [-98, -24, -1], [51, 8, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
