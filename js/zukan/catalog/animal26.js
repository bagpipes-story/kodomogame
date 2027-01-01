// catalog/animal26.js — どうぶつの ずかん画: メガネグマ・ナマケグマ（v0.61.0 で 写真と くらべて はじめから 描きなおし）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - クマ 5種を みんな「よこむきで あるく たる」に すると、かげ絵で 見わけられない。
//   メガネグマは ななめの 枝を 4本あしで のぼって ふりむく すがた、ナマケグマは あたまを 下げて こちらへ あるいて くる すがたに して かえる
// - 写真で 比を はかってから 形を 決めた（数は 種類ごとの コメント）。写真は たしかめる ためだけに 使い、りんかくは なぞって いない
// - からだは animal21.js と おなじ ねんどの 部品（relief）で もり上げ、その 上に 毛を かさねる。
//   メガネグマは みじかく つやの ある 毛、ナマケグマは 長く ぼさぼさの 毛。ここが おなじだと 顔だけ ちがう おなじ クマに 見える。
//   くろい 毛は かげの 差が 出にくい ので、毛の たば（locks）ごとに 明るい がわと くらい がわを つけて 長い 毛の 重なりを 見せる

import {
  ell, shape, stroke, disc, rgrad, lgrad, seeded, snake,
} from '../draw.js';

// ---------- 部品（animal21.js と おなじ。あちらは 外に 出して いない ので 写した） ----------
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
        const u = Math.min(at, 0.9999) * (W.length - 1); // 0.9999 まで: ちょうど 1 だと 線の さいごの 太さが となりの 数に とぶ
        const w = Array.isArray(W) ? mix(W[Math.floor(u)], W[Math.floor(u) + 1], u % 1) : W;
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
  const rows = [];
  const tol = o.tol ?? 2.2;
  const run = new Float32Array(nx * 3); // いまの れつの 色
  // fade(x, y) ＝ こさ 0〜1。あたまと くびを べつべつに 計算しても、くびの ほうの ふちを うすく とかせば、はった お面に ならない（れつが 2.6まい かさなるので その ぶん うすく する）
  const veil = (x, y) => (1 - (1 - clamp(o.fade(x, y))) ** 0.4).toFixed(2);
  const flush = (y, a, b) => { // a〜b ばんめの マスを 1本の グラデーションに
    if (b - a < 1) return;
    const stops = [];
    const put = (i) => stops.push([(i - a) / (b - a), `rgba(${(run[i * 3] + 0.5) | 0},${(run[i * 3 + 1] + 0.5) | 0},${(run[i * 3 + 2] + 0.5) | 0},${o.fade ? veil(x0 + i * st, y) : 1})`]);
    put(a);
    let from = a;
    for (let e = a + 2; e <= b; e++) {
      let ok = e - from < (o.fade ? 5 : 11);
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
  return { rows, rh, at, rgb, base: o.fade ? 'rgba(0,0,0,0)' : css(...mid), inside, deep, forms, area: [x0, y0, x1, y1], lay: (x, y) => lay[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] };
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

// クマの 目: くらい 玉の 上を まぶたの 毛が おおい、うわまぶたの かげが 玉に おちる（玉が まるごと 見えると ガラスの ビーズに なる）。
// とがった 目じり・まゆ・白目を 描くと 人の 目に 見えるので、ほそい ふちと ごく 小さい 光だけ。look ＝ よこを 見る むき
function bearEye(ctx, x, y, r, { iris = '#52321e', lid = '#232228', look = -0.16, tilt = 0.06 } = {}) {
  const arc = (k, h, n = 9) => Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * 2 - 1; return [x + t * r * k, y + t * r * tilt - (1 - t * t) * r * h]; });
  disc(ctx, x, y, r * 1.7, rgrad(ctx, x, y, r * 1.7, ['rgba(12,9,9,0.92)', 'rgba(14,11,11,0.72)', 'rgba(20,16,16,0)'])); // 目の まわりの 黒い ひふ
  disc(ctx, x, y, r, rgrad(ctx, x + r * look * 0.5, y + r * 0.4, r, [iris, iris, '#0d0706']));
  disc(ctx, x + r * look, y - r * 0.02, r * 0.56, '#050303');
  stroke(ctx, arc(0.86, -0.92), 'rgba(126,108,98,0.42)', r * 0.13); // 下の ふちは しめった 細い 線だけ
  stroke(ctx, arc(1.02, 0.5), 'rgba(4,3,3,0.5)', r * 0.4); // まぶたが おとす かげ
  shape(ctx, [...arc(1.16, 0.68), ...arc(1.3, 1.4).reverse()], lgrad(ctx, x, y - r * 1.35, x, y - r * 0.5, [lid, lid, '#0c0a0b']));
  disc(ctx, x + r * (look - 0.2), y - r * 0.26, r * 0.22, 'rgba(255,255,255,0.9)');
}
// 足さき: A から B へ ゆびを n本 ならべる。ふちは ゆびごとに まるく ふくらみ、ゆびの あいだに みぞ、先から つめ（平らな ふちだと 長ぐつに 見える）
function pawOf([ax, ay], [bx, by], n, h, [nx, ny], claw = []) {
  const at = (t, o) => [ax + (bx - ax) * t + nx * o, ay + (by - ay) * t + ny * o];
  const edge = [];
  const grooves = [];
  const claws = [];
  const toes = []; // ゆびの 上の つや（ゆびが 1本ずつ 見える）
  for (let k = 0; k < n; k++) {
    const big = h * (1 - Math.abs(k - (n - 1) / 2) * 0.1); // まんなかの ゆびほど 前へ 出る
    edge.push(at((k + 0.02) / n, 0), at((k + 0.24) / n, big * 0.8), at((k + 0.52) / n, big), at((k + 0.8) / n, big * 0.76));
    if (k) grooves.push({ L: [at(k / n, -h * 1.9), at(k / n, -h * 0.6), at(k / n, h * 0.6)], w: 1, h: 1.9, groove: true, open: true });
    const r = Math.hypot(bx - ax, by - ay) / n;
    grooves.push({ e: [...at((k + 0.5) / n, -h * 0.15), r * 0.52, h * 0.8, Math.atan2(by - ay, bx - ax)], h: 1.5 }); // ゆびの ふくらみ
    toes.push({ e: [...at((k + 0.4) / n, h * 0.1), r * 0.3, h * 0.62, Math.atan2(by - ay, bx - ax)], c: [92, 88, 92], a: 0.6, soft: 0.95 });
    const [x, y] = at((k + 0.5) / n, big * 0.62);
    claws.push([x, y, claw[0] - k * (claw[3] ?? 0.1) + [0.03, -0.07, 0.05, -0.02, 0.09][k], claw[1] * (k === n - 1 ? 0.84 : [0.92, 1.03, 1, 0.94, 1][k]), claw[2], -0.9]); // 長さと むきを すこしずつ かえる（きっちり そろうと くしに 見える）
  }
  edge.push([bx, by]);
  return { edge, grooves, claws, toes };
}
// なめらかな でたらめ（0〜1）。毛の むきと 明るさを かたまりで かえて、むらの ある 本ものの 毛なみに する（1本ずつ でたらめに すると、ざらざらの 布に 見える）
const lump = (seed) => {
  const rnd = seeded(seed);
  const T = Array.from({ length: 1024 }, rnd);
  const g = (i, j) => T[((i * 57 + j * 131) % 1024 + 1024) % 1024];
  return (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [smooth(x - i), smooth(y - j)];
    return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v);
  };
};
// 毛の たば: 根もとで 数本が ならび、先で 1つに あつまる。たばの 左上がわは 明るく、右下がわは くらい。
// 下（先の ほう）の たばから 先に 描くので、上の たばが 下の たばに かぶさる ＝ 長い 毛の かさなり。
// 根もとは かならず からだの 中に おく（ういた 毛を 出さない）。len(x, y) が 0 の ところには 生やさない（顔・足さき）
function locks(R, n, seed, flow, { len, wide = 1.5, strands = 6, spread = 0.5, sheen = 0.3, key = (x, y) => -y, area = R.area, on = null, rim = 0, lean = 0.4, sag = 0, tint = [12, 13, 17], deepen = 0.56 }) {
  const rnd = seeded(seed);
  const [wave, tone] = [lump(seed + 1), lump(seed + 2)];
  const [x0, y0, x1, y1] = area;
  const list = [];
  const edges = R.forms.flatMap((P) => {
    let s = 0;
    for (let i = 0, k = P.length - 1; i < P.length; k = i++) s += (P[k][0] - P[i][0]) * (P[k][1] + P[i][1]);
    return P.map((a, i) => { const b = P[(i + 1) % P.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * (s > 0 ? 1 : -1) || 1; return [a[0], a[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  });
  for (let q = 0; q < n + rim; q++) {
    let x = x0 + (x1 - x0) * rnd();
    let y = y0 + (y1 - y0) * rnd();
    let out = null;
    if (q >= n) { // ふちの たば: りんかくの すぐ 内がわから 生やす（つるんと した はだかの ふちを のこさない）
      out = edges[Math.floor(rnd() * edges.length)];
      const into = 1.6 + rnd() * 2.4;
      [x, y] = [out[0] - out[2] * into, out[1] - out[3] * into];
    }
    const [r1, r2, r3] = [rnd(), rnd(), rnd()];
    if (!R.deep(x, y) || (on && !on(R.lay(x, y)))) continue;
    const L = len(x, y) * (0.65 + r1 * 0.7);
    if (L < 0.8 || !R.at(x, y)) continue;
    let d = flow(x, y);
    if (out) d = Math.atan2(Math.sin(d) + out[3] * lean, Math.cos(d) + out[2] * lean);
    d += (wave(x / 9, y / 9) - 0.5) * 0.9 + (r2 - 0.5) * spread;
    const bend = (r3 - 0.5) * 0.5;
    const base = [R.rgb[0], R.rgb[1], R.rgb[2]];
    const f0 = 0.74 + tone(x / 7, y / 7) * 0.46;
    const [ux, uy] = [Math.cos(d), Math.sin(d)];
    const [vx, vy] = [Math.cos(d + bend) * (1 - sag), mix(Math.sin(d + bend), 1, sag)]; // sag ＝ 先が おもみで たれる ぐあい（まっすぐだと はりに 見える）
    const w = wide * (0.7 + r2 * 0.6);
    const parts = [[], [], []];
    for (let s = 0; s < strands; s++) {
      const t = ((s + 0.5) / strands) * 2 - 1;
      const [a, b] = [rnd(), rnd()];
      const l = L * (1.14 - Math.abs(t) * 0.24 - a * 0.5); // まんなかの 毛ほど 長い ＝ 先が とがる
      const lam = t * (uy * 0.46 - ux * 0.66) + (b - 0.5) * 0.9;
      const ax = x - uy * t * w - ux * b * L * 0.32;
      const ay = y + ux * t * w - uy * b * L * 0.32;
      const mx = ax + ux * l * 0.5 + uy * t * w * 0.25;
      const my = ay + uy * l * 0.5 - ux * t * w * 0.25;
      const ex = x + ux * l * 0.5 + vx * l * 0.5 - uy * (t * w * 0.28 + (a - 0.5) * 0.8);
      const ey = y + uy * l * 0.5 + vy * l * 0.5 + ux * (t * w * 0.28 + (a - 0.5) * 0.8);
      parts[lam > 0.28 ? 2 : lam < -0.25 ? 0 : 1].push(ax, ay, mx, my, ex, ey);
    }
    const hue = (f, add) => {
      const c3 = base.map((v, k) => v * f * f0 + add * tint[k]);
      const m = Math.round(c3[1] / 7) * 7; // 明るさを 7だんずつに まとめる（色みは こまかく のこす。色ごとに まとめると、むらさきや みどりの 毛が まじる）
      return c3.map((v) => Math.round(clamp(m + Math.round((v - c3[1]) / 3) * 3, 0, 255))).join();
    };
    list.push([key(x, y), [hue(deepen, 0), parts[0]], [hue(0.95, 0.2), parts[1]], [hue(1.25 + sheen, 1), parts[2]]]);
  }
  list.sort((a, b) => a[0] - b[0]);
  // となりどうしの 90たばずつを 1だんに して、同じ 色を 1回で ぬる（たばごとに ぬると ぬる 回数が 1万を こえて おそい）。
  // だんの 中は くらい → 明るい の 順なので、たばの 立体は のこる
  const steps = [];
  for (let i = 0; i < list.length; i += 90) {
    for (let k = 1; k <= 3; k++) {
      const same = new Map();
      for (let q = i; q < Math.min(list.length, i + 90); q++) {
        const [c, P] = list[q][k];
        if (!P.length) continue;
        const to = same.get(c);
        if (to) for (let z = 0; z < P.length; z++) to.push(P[z]);
        else same.set(c, P);
      }
      for (const [c, P] of same) steps.push([`rgb(${c})`, P]);
    }
  }
  return steps;
}
// 1本ずつは とても 細い 線（画面で 1ドットより 細い 線は、ブラウザが とくべつに はやく 描ける。太い 線や ぬった 形だと 8ばい かかった）。
// 太さは 本数で 出す: 根もとで ひろがり 先で あつまるので、たばの 先は しぜんに とがる
function drawLocks(ctx, steps, width = 0.2) {
  ctx.lineWidth = width;
  ctx.lineCap = 'butt';
  for (const [c, P] of steps) {
    ctx.beginPath();
    for (let i = 0; i < P.length; i += 6) { ctx.moveTo(P[i], P[i + 1]); ctx.lineTo(P[i + 2], P[i + 3]); ctx.lineTo(P[i + 4], P[i + 5]); }
    ctx.strokeStyle = c;
    ctx.stroke();
  }
}
// つめ: まがった つのの ような もの。上の すじを 明るく、根もとと 下を くらく（平らな バナナに しない）
function bearClaws(ctx, list, [dark, body, light]) {
  for (const [x, y, a, l, w, bend = 0.9] of list) {
    const P = [[x, y]];
    for (let k = 1; k <= 4; k++) { const d = a + bend * (k / 4 - 0.3); P.push([P[k - 1][0] + Math.cos(d) * l * 0.25, P[k - 1][1] + Math.sin(d) * l * 0.25]); }
    const e = P[4];
    const C = snake(P, [w * 0.9, w, w * 0.92, w * 0.7, w * 0.34], 14);
    shape(ctx, C.outline, lgrad(ctx, x, y, e[0], e[1], [dark, body, body, light]), dark, w * 0.09);
    const s = Math.cos(a) * 0.66 - Math.sin(a) * -0.46 > 0 ? 1 : -1; // 光の くる がわ
    stroke(ctx, C.c.slice(2, 11).map(([p, q], i) => { const [n1, n2] = C.c[i + 3]; const h = Math.hypot(n1 - p, n2 - q) || 1; return [p + ((n2 - q) / h) * s * w * 0.18, q - ((n1 - p) / h) * s * w * 0.18]; }), light, w * 0.15);
  }
}

// ---------- メガネグマ ----------
// 写真（ななめ前の たちすがた・木の 上・すわった すがた）で はかった 比 → 絵:
//   あたまの はば ÷ かたの 高さ 0.39 → 0.48（子どもが 顔を 見わけられる ように 少し 大きく）、目の あいだ ÷ 頭の はば 0.37 → 0.39、目〜はな ÷ 頭の 高さ 0.30〜0.34 → 0.31、
//   口の ところの はなづらの はば 0.31〜0.39 → 0.41、はなの はば 0.14〜0.18 → 0.16、みみの はば 0.19〜0.23 → 0.22、おなかの 下の あし ÷ かたの 高さ 0.35〜0.40 → 0.38。
// 木のぼりの クマなので、ななめの ふとい 枝を 4本あしで のぼり、こちらを ふりむく すがた。
// よこむきで 地面を あるく ほかの クマとは、あがった あたまと ななめの からだ・枝で かげ絵でも 見わけられる。
// 毛は みじかく つやの ある くろ（ナマケグマの ぼさぼさの 毛と はっきり かえる）。めがねは 目の 上の 弓だけで、ほおは くろい（ほおまで うすい 色に すると パンダに 見える）
const spbTop = (x) => 42 + 0.4 * x; // 枝の 上の ふち。足は みな ここに のせる
const SPB_TRUNK = [[-107, -3, 1], [-101, -0.6], [-88, 7], [-66, 15.4], [-44, 23], [-18, 35], [8, 45.6], [34, 55], [60, 66], [84, 75.4], [97, 79, 1], [103, 84, 1], [99, 87, 1], [104, 92, 1], [98.6, 95, 1], [100, 101.6, 1], [88, 99], [66, 90.6], [44, 80.6], [20, 71.4], [2, 64.6], [-14, 56.6], [-36, 46], [-58, 37], [-76, 28.6], [-92, 20], [-102, 12, 1], [-99, 7, 1], [-106, 4, 1]];
const SPB_BODY = [
  // くびの うしろ → かた → せなか → こし → みじかい しっぽ → もも → おなか → むね → のど
  [-46, -84], [-34, -87], [-20, -81], [-4, -72.6], [14, -62.6], [30, -54], [46, -47], [62, -39], [75, -28], [84, -14], [88, -6], [92, 0], [93.4, 7], [91.4, 12.4], [88, 13], [88, 20], [80, 30], [66, 26],
  [52, 19], [34, 13.4], [16, 7], [-2, 0], [-18, -7], [-34, -11], [-48, -12], [-62, -17], [-70, -26], [-73, -42], [-66, -64],
];
// 手前の まえあし: 大きな かた → ひじ → 手くびで すこし 細く → 枝に かぶせた ひろい 手
const SPB_PAW = {
  arm: pawOf([-49.6, 19], [-22, 35], 5, 4.4, [-0.5, 0.86], [2.35, 7.4, 2.3, 0.12]),
  leg: pawOf([52, 60.6], [78, 75.6], 5, 4, [-0.5, 0.86], [2.3, 6.4, 2.1, 0.1]),
  arm2: pawOf([-95, 2], [-77, 11], 4, 3.8, [-0.45, 0.89], [2.3, 6, 1.9, 0.1]),
  leg2: pawOf([13, 46], [32, 55.6], 4, 3.4, [-0.45, 0.89], [2.2, 5.6, 1.8, 0.1]),
};
const SPB_ARM = [
  [-34, -46], [-18, -56], [-2, -48], [6, -32], [3.6, -16], [-3.6, -3], [-9.6, 8], [-13.4, 17], [-15, 24], [-14.4, 30], [-17, 35],
  ...SPB_PAW.arm.edge.slice().reverse(), [-48.6, 14.6], [-42, 10.6], [-37.6, 5], [-36.4, -6], [-38, -20], [-38, -34],
];
const SPB_LEG = [
  [56, -36], [70, -32], [82, -18], [89, -2], [91, 12], [90, 26], [86.4, 39], [84.4, 49], [86.6, 58], [89.4, 67], [88.4, 75], [84, 78.6],
  ...SPB_PAW.leg.edge.slice().reverse(), [53.4, 56.6], [60, 52], [64, 46], [64.4, 38], [60, 28], [51, 18], [45, 4], [45, -14], [49, -28],
];
const SPB_ARM2 = [[-44, -32], [-60, -36], [-70, -28], [-74, -16], [-77.6, -7], [-84, -2.4], [-91, -1], ...SPB_PAW.arm2.edge, [-70, 12.6], [-64.6, 8], [-60, 0], [-55, -7], [-46, -16]];
const SPB_LEG2 = [[24, 0], [50, 4], [54, 18], [49.6, 30], [44, 39], [42, 47], [41.6, 54], [37, 57.6], ...SPB_PAW.leg2.edge.slice().reverse(), [15, 42.6], [21, 39], [25.6, 32], [25, 20], [21, 10]];
const SPB_COAT = [39, 39, 44];
const spbPart = (o) => relief({ step: 1.9, row: 1.1, tol: 3.4, color: SPB_COAT, cool: [0.84, 0.9, 1.06], warm: [1.02, 1.01, 1.0], contrast: 0.9, far: 4, ...o });
const SPB_MAIN = () => spbPart({
  base: SPB_BODY,
  over: [
    { pts: SPB_LEG, root: [58, -30, 66, 22], lift: 9, out: 1, relief: [
      { e: [66, 0, 16, 18], h: 3 }, { e: [74, 34, 8, 10], h: 1.4 }, { e: [84, 52, 5, 7], h: 1.2 }, { e: [68, 62, 12, 6, 0.45], h: 1.8 }, ...SPB_PAW.leg.grooves,
    ] },
    { pts: SPB_ARM, root: [-10, -58, -14, -14], lift: 13, out: 1, relief: [
      { e: [-16, -32, 14, 15], h: 3.4 }, { e: [-24, 2, 9, 12, 0.3], h: 1.8 }, { L: [[-34, -18], [-30, -4], [-31, 8]], w: 4, h: 0.9, groove: true }, { e: [-33, 22, 12, 7, 0.45], h: 2 }, ...SPB_PAW.arm.grooves,
    ] },
  ],
  relief: [
    { e: [-6, -60, 20, 10, 0.5], h: 2.6 }, { e: [26, -30, 20, 18, 0.4], h: 2.4 }, { L: [[6, -62], [12, -42], [10, -20], [4, -4]], w: 6, h: 1.8, groove: true }, { e: [-56, -24, 12, 12], h: 2 },
    { L: [[44, -44], [42, -22], [44, 0]], w: 6, h: 1.4, groove: true },
  ],
  paint: [
    // つや: 左上からの 光で せなか・かた・ももが 青みの はいいろに 光る（ひろく やわらかく）
    { on: 0, L: [[-10, -66], [20, -50], [50, -36], [72, -22]], w: 9, c: [84, 89, 106], a: 0.62, soft: 0.95 }, { e: [-16, -26, 11, 17], c: [78, 81, 96], a: 0.5, soft: 0.95 }, { on: 2, L: [[-28, -8], [-27, 8], [-36, 20]], w: 5, c: [74, 77, 90], a: 0.5, soft: 0.95 },
    { e: [60, -8, 11, 20, -0.2], c: [78, 82, 98], a: 0.55, soft: 0.95 }, { on: 1, L: [[72, 36], [72, 52], [58, 62]], w: 5, c: [72, 74, 86], a: 0.45, soft: 0.95 },
    { on: 0, L: [[6, -30], [8, -10], [0, 4]], w: 8, c: [22, 22, 27], a: 0.8, soft: 0.95 }, { on: 0, L: [[44, -20], [42, 0], [50, 16]], w: 7, c: [24, 24, 29], a: 0.7, soft: 0.95 }, { on: 0, L: [[4, 4], [30, 12], [60, 22]], w: 5, c: [22, 22, 26], a: 0.7, soft: 0.95 },
    { on: 0, L: [[-40, -12], [-42, -28], [-32, -40]], w: 8, c: [20, 20, 25], a: 0.8, soft: 0.95 }, // あごの 下と わきの かげ
    // のどから むねへ つづく うすい きいろ（あごの 毛から つづき、先は 細く とぎれる）
    { on: 0, L: [[-60, -38], [-57, -28], [-53, -18], [-51, -11]], w: [9, 7, 4, 1], c: [122, 96, 66], a: 0.85, soft: 0.95 }, { on: 0, L: [[-62, -40], [-59, -31], [-56, -23]], w: [8, 5.6, 1.6], c: [208, 180, 128], a: 0.94, soft: 0.85 },
  ],
});
const SPB_FLOW = flowOf([
  [-20, -76, 0.45], [10, -62, 0.5], [40, -48, 0.45], [68, -32, 0.8], [84, -12, 1.2], [91, 2, 1.1], [0, -40, 0.9], [26, -24, 0.75], [30, 4, 0.9], [60, -14, 1.2], [76, 6, 1.5], [60, 22, 1.5], [74, 40, 1.7], [86, 50, 1.6], [60, 62, 2.7], [80, 70, 2.5],
  [-20, -40, 1.3], [-10, -14, 1.7], [-26, 6, 1.7], [-22, 24, 1.8], [-42, 26, 2.5], [-58, -28, 1.6], [-54, -12, 1.6], [-44, -24, 1.5], [-68, -40, 1.7],
]);
// あたま: よこへ はり出した くろい ほお、ひらたい ひたい。はなづらは 左下へ つき出て、むこうの ほおの 線より 外へ 出る。右は くびの 毛に とける
const SPB_HEAD = [
  [-56, -95], [-66, -92.6], [-74, -86], [-78.6, -76], [-80, -66], [-77.6, -58], [-72, -51], [-68, -42], [-60, -35.6], [-49, -32.6], [-38, -28], [-24, -27], [-11, -35], [-4, -48], [-5, -61], [-13, -70], [-24, -77], [-34.6, -85], [-45, -93],
];
// はなづら: 目の あいだから まっすぐ さがる 短い はこ。はばは 頭の 4わり（ほおまで ふくらませると 人や 犬の 顔に なる）
const SPB_SNOUT = [[-63.4, -64], [-69.6, -58], [-75.4, -52.4], [-78.8, -47.4], [-79, -43], [-76.6, -39.8], [-71, -38.4], [-64.6, -37.4], [-58.6, -38.2], [-55.8, -42], [-55.8, -47], [-57.2, -52], [-59.2, -58], [-60.6, -63.6]];
// あご: 小さく、はなより うしろ。下は すぐ のどの 毛に かくれる
const SPB_CHIN = [[-75.6, -41.6], [-75.4, -38], [-72.4, -35], [-67, -33.6], [-61.6, -34], [-58.4, -37.4], [-60, -42], [-68, -43]];
const SPB_CREAM = [212, 198, 165]; // 光が あたると 1.2ばい 明るく なるので ひかえめに（白く とぶと きみどりに 見える）
const spbHeadD = (x, y) => Math.hypot((x + 54) / 27, (y + 64) / 31);
const SPB_FACE = () => relief({
  base: SPB_HEAD, step: 0.92, row: 0.48, tol: 3, color: [45, 45, 52], cool: [0.86, 0.9, 1.04], warm: [1.03, 1.01, 0.98], contrast: 0.84, ao: 0.1, k: 0.95, puffs: 22,
  fade: (x, y) => (x > -50 ? 1 - smooth((spbHeadD(x, y) - 0.98) / 0.5) : 1),
  over: [{ pts: SPB_CHIN, lift: 3, sink: 0.3, out: 0.9 }, { pts: SPB_SNOUT, root: [-59, -64, -64, -52], lift: 8.5, sink: 0.3, out: 0.9, relief: [
    { e: [-66, -55, 3.6, 9, 0.6], h: 2 }, { L: [[-60, -56], [-60, -48], [-61, -40]], w: 3, h: 1.4, groove: true, open: true }, // 上の 面と よこの 面の かど
  ] }],
  relief: [
    { e: [-70.6, -73, 5, 3.4, -0.3], h: 2 }, { e: [-46.6, -73, 7, 3.6, 0.16], h: 2.4 }, { e: [-68.6, -66.4, 3.6, 3.4], h: -2 }, { e: [-48.6, -66, 4, 3.6], h: -2.2 }, // まゆの 骨と 目の くぼみ
    { e: [-38, -58, 9, 12], h: 3 }, { e: [-75, -60, 4, 8], h: 1.6 }, { e: [-54, -86, 14, 7], h: 1.6 }, { L: [[-60, -92], [-59, -82], [-59, -74]], w: 3.6, h: 0.8, groove: true },
  ],
  paint: [
    { e: [-44, -84, 12, 7, 0.3], c: [78, 82, 97], a: 0.45, soft: 0.95 }, { e: [-34, -56, 9, 13], c: [72, 75, 89], a: 0.55, soft: 0.95 },
    // めがね: 目の 上の 弓 2本が はなすじで つながる。右と 左は ちがう 形（1とうずつ ちがう）。目じりの ほうは 切れる
    { L: [[-60, -69.6], [-63, -75.6], [-68, -78.6], [-73, -76.6], [-76, -71]], w: [1.6, 2.4, 2.7, 2, 0.6], c: SPB_CREAM, a: 0.97, soft: 0.6 },
    { L: [[-58, -69.6], [-55.6, -76], [-50, -80], [-43, -79], [-38, -74], [-36.6, -69]], w: [1.6, 2.6, 3, 2.6, 1.7, 0.5], c: SPB_CREAM, a: 0.97, soft: 0.6 },
    { L: [[-59, -71], [-60.8, -64], [-64.4, -56]], w: [1.7, 2, 3.4], c: [208, 193, 163], a: 0.96, soft: 0.7 },
    // ほおの 下から のどへ（はなづらの うしろだけ。上の ほおは くろい まま）
    { L: [[-58, -46], [-51, -42.6], [-47, -37], [-50, -30]], w: [2, 2.6, 4.4, 5], c: [200, 175, 128], a: 0.94, soft: 0.8 }, { e: [-54, -37, 6, 5.4], c: [188, 163, 120], a: 0.92, soft: 0.8 }, { L: [[-70, -33.6], [-60, -33], [-53, -32]], w: 3.4, c: [204, 180, 134], a: 0.92, soft: 0.7 },
    { on: 1, e: [-67, -38, 12, 6], c: [150, 131, 113], a: 0.95, soft: 0.5 },
    { on: 2, e: [-68, -44.6, 15, 12.6, 0.5], c: [196, 177, 154], a: 0.97, soft: 0.5 }, { on: 2, L: [[-62.4, -60], [-67, -53]], w: 3, c: [208, 194, 170], a: 0.7, soft: 0.95 },
    { on: 2, L: [[-58.4, -56], [-55.8, -48], [-57, -40]], w: [1.6, 3.2, 3.6], c: [116, 98, 86], a: 0.7, soft: 0.95 }, // よこの 面は かげ（ここを くらく しないと 平らな お面に なる）
    { on: 2, e: [-73, -44, 7.6, 5.6], c: [158, 132, 118], a: 0.5, soft: 0.95 }, { on: 2, L: [[-77, -40.4], [-70, -38.6], [-62, -38]], w: 1.5, c: [112, 90, 80], a: 0.6, soft: 0.95 },
  ],
});
const SPB_HFLOW = flowOf([
  [-62, -52, -1.2], [-59, -70, -1.5], [-58, -88, -1.2], [-70, -84, -2.4], [-77, -72, 2.6], [-77, -60, 1.9], [-46, -86, -0.5], [-34, -80, 0.2], [-24, -70, 0.6], [-34, -62, 0.7], [-38, -48, 1], [-20, -46, 1], [-48, -40, 1.4], [-58, -34, 1.7],
  [-68, -50, 2.4], [-54, -52, 0.7], [-66, -76, -2.1], [-50, -76, -0.9],
]);
// 小さく まるい 耳。下の 4わりは 頭の 毛に うもれる（上に のせた だけだと ぬいぐるみの 耳に なる）
const SPB_EARS = [
  [[-66.5, -85.5], [-71.8, -81.7], [-76.3, -84.0], [-78.3, -89.0], [-76.3, -93.5], [-71.8, -94.6], [-67.5, -92.1]],
  [[-42.9, -87.8], [-41.4, -93.4], [-37.0, -96.2], [-32.3, -94.3], [-30.6, -89.3], [-32.5, -84.1], [-37.7, -81.1], [-42.2, -83.3]],
];
function spbEar(ctx, k) {
  const R = once('spbEar' + k, () => relief({ base: SPB_EARS[k], step: 1.1, row: 0.8, tol: 3.2, color: [48, 48, 55], contrast: 0.84, cool: [0.86, 0.9, 1.04] }));
  const [cx, cy] = k ? [-37.2, -87.6] : [-73, -87.6];
  paintRelief(ctx, R);
  shape(ctx, ell(cx, cy, k ? 3.6 : 2.9, 4, 18), rgrad(ctx, cx, cy, 4, ['rgba(20,16,17,0.95)', 'rgba(20,17,18,0.8)', 'rgba(26,24,26,0)']));
  drawLocks(ctx, once('spbEarL' + k, () => locks(R, 50, 740 + k, (x, y) => Math.atan2(y - cy, x - cx) + (k ? 0.5 : -0.5), { len: (x, y) => (Math.hypot(x - cx, y - cy) < 3.4 ? 0 : 1.7), rim: 90, wide: 0.8, strands: 10, lean: 0.1, sheen: 0 })));
}
// 耳の 根もとに 頭の 毛が かぶさる（頭の ふちで すぱっと 切れると、うしろに 立てた 板に 見える）
function spbTuft(ctx) {
  drawHairs(ctx, once('spbTuft', () => { const r = seeded(745); return ['36,36,43', '58,60,70', '80,83,97'].map((c) => [c, Array.from({ length: 64 }).flatMap((_, i) => { const t = r(); const k = i % 5 > 1; const [x, y, a] = k ? [mix(-42.5, -30.6, t) + r() * 1.4 - 1.2, mix(-91.4, -81.6, t) + r() * 1.4 - 0.2, -0.75] : [mix(-65, -74.6, t) + r() * 1.2, mix(-91.8, -82, t) + r() * 1.4, -2.2]; const d = a + (r() - 0.5) * 0.7; const l = 1.8 + r() * 2.2; return [x, y, x + Math.cos(d) * l * 0.5, y + Math.sin(d) * l * 0.5, x + Math.cos(d + 0.2) * l, y + Math.sin(d + 0.2) * l]; })]); }), 0.3, 0.9);
}
function bark(ctx) {
  const R = once('spbBark', () => {
    const r = seeded(700);
    const along = (t) => { const x = mix(-100, 96, t); return [x, spbTop(x) + mix(6, 11, t), 0.38]; }; // 枝の まんなか
    const cracks = Array.from({ length: 34 }, () => {
      const t = r();
      const [x, y, a] = along(t);
      const [v, l] = [(r() - 0.5) * mix(9, 18, t), 6 + r() * 13];
      return { L: [[x, y + v], [x + l * 0.5, y + v + Math.sin(a) * l * 0.5 + r() - 0.5], [x + l, y + v + Math.sin(a) * l + r() * 1.4]], w: 0.8 + r() * 0.8, h: 1 + r() * 1.6, groove: true };
    });
    return relief({
      base: SPB_TRUNK, step: 1.7, row: 0.9, tol: 3.4, color: [134, 116, 97], contrast: 0.95, cool: [0.88, 0.9, 1],
      relief: [...cracks, { e: [0, 54, 6, 4.4, 0.4], h: 3 }, { e: [0, 54, 2.4, 1.8, 0.4], h: -3.4 }],
      paint: [
        ...Array.from({ length: 26 }, () => { const t = r(); const [x, y] = along(t); return { e: [x, y + (r() - 0.5) * 14, 3 + r() * 6, 1 + r() * 1.6, 0.4], c: r() < 0.5 ? [98, 82, 68] : [176, 164, 146], a: 0.3 + r() * 0.3, soft: 0.9 }; }),
        { L: [[-98, 16], [-58, 35], [-14, 55], [44, 79], [94, 99]], w: 4.4, c: [70, 57, 49], a: 0.78, soft: 0.95 },
        { L: [[-14, 38], [6, 47]], w: 3, c: [104, 118, 58], a: 0.75, soft: 0.8 },
        // 足と からだの かげが 枝に おちる
        ...[[-38, 32, 22], [72, 74, 24], [-84, 14, 16], [28, 58, 20]].map(([x, y, w]) => ({ e: [x + 3, y, w, 6, 0.38], c: [44, 36, 32], a: 0.7, soft: 0.95 })),
      ],
    });
  });
  paintRelief(ctx, R);
  drawHairs(ctx, once('spbBarkHair', () => hairs(R, 1500, 711, () => 0.39, { len: 7, light: 0.3, dark: 0.6 })), 0.35, 0.65);
  // こけ: みじかい 毛の ような 緑。枝の 上がわに、こい ところと うすい ところを つくって ちらす（1か所に かためると 人工の しばふに 見える）
  drawHairs(ctx, once('spbMoss', () => { const r = seeded(712); return ['92,104,52', '122,130,70', '70,80,42'].map((c) => [c, Array.from({ length: 170 }).flatMap(() => { const u = r(); const x = u < 0.5 ? mix(-17, 11, (r() + r()) / 2) : u < 0.75 ? mix(-76, -46, (r() + r()) / 2) : mix(38, 56, r()); const d = r() * r(); const y = spbTop(x) + 1 + d * 11; const a = -1.57 + (r() - 0.5) * 2; const l = (0.7 + r() * 1.3) * (1 - d * 0.5); return [x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.4) * l, y + Math.sin(a + 0.4) * l]; })]); }), 0.36, 0.8);
}
function spbFace(ctx) {
  const H = once('spbHead', SPB_FACE);
  paintRelief(ctx, H);
  drawHairs(ctx, once('spbHeadHair', () => hairs(H, 4200, 721, SPB_HFLOW, { len: 2.6, light: 0.4, dark: 0.34, where: (x, y) => { const d = Math.hypot((x + 67.6) / 12, (y + 47) / 12); return d < 1 ? 0.32 : clamp(d * 0.62, 0.4, 1.2); } })), 0.26, 0.75);
  // ほお・くびの 毛: みじかく、くびへ むかって ながれる（わに そって さか立てると ナマケグマの たてがみに なる）
  drawLocks(ctx, once('spbRuff', () => locks(H, 900, 722, SPB_HFLOW, { rim: 200, lean: 0.15, len: (x, y) => { const d = spbHeadD(x, y); return d > 0.62 && !(x < -50 && y > -60) && (d < 1.12 || x < -50) ? (y < -84 ? 2.2 : 3.4) * smooth((d - 0.62) / 0.2) : 0; }, wide: 1, strands: 9, deepen: 0.72, sheen: 0.04, key: (x, y) => -spbHeadD(x, y) })));
  // あごの 下から のどへ 毛が たれる（あたまの 下の ふちを 線で 切らない）
  drawLocks(ctx, once('spbChin', () => locks(H, 300, 724, (x) => 1.57 + (x + 56) * -0.02, { area: [-73, -41, -39, -28], rim: 260, lean: 0.1, len: (x, y) => (x > -73 && x < -38 && y > -38.5 && (y > -35 || x > -57) ? 4.4 : 0), wide: 0.9, strands: 9, spread: 0.4, deepen: 0.8, sheen: 0 })));
  // はな: はなづらの 先に つく くろく しめった ひふ。あなは よこへ さける
  const NX = -73.6; // はなの まんなか（顔の まんなかより 左 ＝ はなづらが こちらへ つき出て いる）
  shape(ctx, [[NX - 4.1, -47.4], [NX - 2.9, -49.4], [NX - 0.2, -50.1], [NX + 3, -49.3], [NX + 4.5, -47.2], [NX + 4, -44.9], [NX + 2.1, -43.6], [NX - 0.1, -43.3], [NX - 2.2, -43.7], [NX - 3.9, -45.2]], lgrad(ctx, NX - 1, -50, NX, -43, ['#70625f', '#3d3334', '#1b1516']));
  for (const s of [-1, 1]) shape(ctx, [[NX + s * 0.8, -45.8], [NX + s * 1.6, -47], [NX + s * 2.7, -46.9], [NX + s * 3.5, -45.7], [NX + s * 2.5, -45.7], [NX + s * 1.6, -44.9]], '#060404');
  // 口: はなの すぐ 下の みじかい 線。うしろへ すこし 下がって はなづらの かげに きえる（長くして はしを 上げると わらった 人の 口に なる）
  stroke(ctx, [[NX, -43.2], [NX + 0.2, -40.4]], 'rgba(40,27,24,0.6)', 0.5);
  stroke(ctx, [[NX - 2.6, -39.7], [NX + 0.2, -40.4], [NX + 3.2, -39.6]], 'rgba(34,23,22,0.85)', 0.62);
  stroke(ctx, [[NX + 3, -39.7], [NX + 6, -38.9], [NX + 8.6, -38.2]], 'rgba(34,23,22,0.55)', 0.46);
  spbTuft(ctx);
  // ほおの くろい 毛が はなづらの ふちに かかる（うすい 色と くろの さかいを 線で 切らない）
  drawHairs(ctx, once('spbCheek', () => { const r = seeded(746); return ['34,34,40', '48,49,57'].map((c) => [c, Array.from({ length: 62 }).flatMap((_, i) => { const t = r(); const far = i % 3 === 0; const x = (far ? mix(-67, -73.6, t) : mix(-59.8, -55.4, t ** 0.9)) + r() * 1.7 - 0.7; const y = far ? mix(-59.4, -54.4, t) + r() * 0.8 - 0.9 : mix(-60, -47, t); const a = (far ? 2.3 : 1.1) + (r() - 0.5) * 0.8; const l = 1.1 + r() * 1.1; return [x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a - 0.2) * l, y + Math.sin(a - 0.2) * l]; })]); }), 0.26, 0.85);
  bearEye(ctx, -69.4, -66.2, 1.7);
  bearEye(ctx, -48.8, -65.4, 1.9);
}
const CLAW = ['#171110', '#4a3c34', '#a08c78'];
export const spectacledBear = {
  group: 'bear', level: 2, similar: ['blackBear', 'sunBear', 'bear'],
  box: [-109, -102, 106, 104],
  draw(ctx) {
    const arm2 = once('spbArm2', () => spbPart({ base: SPB_ARM2, step: 1.8, dim: 0.8, relief: [{ e: [-68, -14, 9, 12, 0.3], h: 2 }, { e: [-88, 6, 9, 5, 0.3], h: 1.4 }, ...SPB_PAW.arm2.grooves], paint: [{ L: [[-46, -26], [-66, -28], [-60, -12]], w: 9, c: [18, 18, 22], a: 0.85, soft: 0.95 }] }));
    const leg2 = once('spbLeg2', () => spbPart({ base: SPB_LEG2, step: 1.8, dim: 0.74, relief: [{ e: [38, 24, 9, 12], h: 2 }, { e: [22, 50, 10, 5, 0.4], h: 1.4 }, ...SPB_PAW.leg2.grooves], paint: [{ L: [[24, 8], [52, 14]], w: 11, c: [16, 16, 20], a: 0.9, soft: 0.95 }] }));
    const main = once('spbMain', SPB_MAIN);
    bark(ctx);
    const far = { strands: 9, deepen: 0.7, sheen: 0.14, wide: 1.1, lean: 0.25 };
    bearClaws(ctx, SPB_PAW.arm2.claws, CLAW);
    paintRelief(ctx, arm2);
    drawLocks(ctx, once('spbArm2L', () => locks(arm2, 300, 732, flowOf([[-60, -24, 1.9], [-72, -8, 2], [-88, 6, 2.7]]), { ...far, rim: 170, len: (x, y) => (x < -76 && y > -4 ? 1.6 : 3.4) })));
    bearClaws(ctx, SPB_PAW.leg2.claws, CLAW);
    paintRelief(ctx, leg2);
    drawLocks(ctx, once('spbLeg2L', () => locks(leg2, 260, 731, () => 1.75, { ...far, rim: 150, len: (x, y) => (y > 40 ? 1.6 : 3.4) })));
    spbEar(ctx, 0);
    paintRelief(ctx, main);
    drawHairs(ctx, once('spbHair', () => hairs(main, 5200, 733, SPB_FLOW, { len: 4.6, light: 0.3, dark: 0.36 })), 0.26, 0.6);
    const coat = (x, y) => (y > spbTop(x) - 12 ? 1.8 : spbHeadD(x, y) < 0.9 ? 0 : x > 86 && y < 14 && y > -4 ? 5 : 4);
    drawLocks(ctx, once('spbL', () => locks(main, 2600, 734, SPB_FLOW, { len: coat, rim: 700, lean: 0.18, wide: 1.2, strands: 8, spread: 0.3, deepen: 0.74, sheen: 0.06 })));
    bearClaws(ctx, SPB_PAW.arm.claws, CLAW);
    bearClaws(ctx, SPB_PAW.leg.claws, CLAW);
    // のどの うすい 毛は 下へ 流れ、くろい 毛と 先で まざる
    drawLocks(ctx, once('spbBib', () => locks(main, 420, 735, SPB_FLOW, { area: [-70, -40, -42, -8], len: () => 4.6, wide: 0.9, strands: 9, spread: 0.45, deepen: 0.78, sheen: 0 })));
    spbEar(ctx, 1);
    spbFace(ctx);
  },
};

// ---------- ナマケグマ ----------
// 写真（ななめ前から あるいて くる おとな 5まい）で はかった 比 → 絵:
//   おなかの 下の あし ÷ かたの 高さ 0.38〜0.45 → 0.39、たてがみを のぞいた 顔の はば 0.32 → 0.30、目〜くちびる ÷ 顔の はば 0.72 → 0.72、はなづらの はば 0.47 → 0.48、下くちびる ÷ はなづらの はば 0.55〜0.65 → 0.57、目の あいだ 0.37 → 0.40、
//   毛を 入れた みみの はば ÷ 頭の はば 0.40〜0.47 → 0.44、つめ（7〜8センチ）÷ かたの 高さ 0.10 → 0.08。
// ななめ前から 見た すがたで、顔・むねの V・つめを いちどに 見せる。あたまは かたより 低く、上げた 前足は 手くびから 内むきに たれる（この クマの 歩きかた）。
// あしは 長く、あいだに 白い すきまを あける（おなかを 下げると、みじかい くいに のった 玉に 見える）
const SLB_PAW = {
  fore: pawOf([-18, 72], [5, 80], 5, 4.8, [-0.5, 0.86], [2.72, 12, 3, 0.07]),
  lift: pawOf([-40.6, 50.6], [-64, 61], 5, 5, [0.4, 0.92], [1.02, 11.6, 2.7, -0.07]),
  hind: pawOf([63, 67.6], [80, 73], 4, 2.6, [-0.4, 0.9], [2.66, 6.8, 2.2, 0.06]),
  hind2: pawOf([29, 60.6], [43, 66.6], 4, 2.4, [-0.4, 0.9], [2.6, 5.8, 1.9, 0.06]),
};
const SLB_BODY = [
  [-50, -62], [-40, -74], [-26, -79], [-8, -84], [12, -88], [34, -86], [54, -78], [72, -63], [84, -45], [91, -24], [93, -4], [94, 14], [95, 30], [96.6, 43], [94, 53], [93, 62], [95, 68], [90, 72], [78, 73], [67, 72], [63, 68], [66, 62], [70, 54], [70, 43], [66, 31], [58, 18], [50, 7],
  [38, 4], [24, 8], [8, 13], [-8, 17], [-24, 17], [-40, 13], [-50, 6], [-57, -4], [-62, -18], [-62, -36], [-54, -50],
];
const SLB_FORE = [
  [-14, -34], [0, -44], [18, -42], [31, -26], [36, -6], [36, 10], [33, 26], [29, 40], [25, 51], [23.6, 60], [25.6, 68], [24, 76], [15, 80], [6, 81.6],
  ...SLB_PAW.fore.edge.slice().reverse(), [-15, 69], [-8, 64.6], [-2, 59], [0.6, 50], [0, 38], [-4, 24], [-10, 8], [-15, -14],
];
// 上げた 前足: うでを 前へ ふり出し、手くびで おれて ひろい 手が うしろ下へ たれる。ゆびの 先から つめが 出る
// （うでを まっすぐ 切って つめを ならべると、くまでに 見える）
const SLB_LIFT = [
  [-38, -12], [-35, 4], [-37, 17], [-42.6, 27], [-46.6, 33.6], [-44.8, 39], [-40.8, 44.6], ...SLB_PAW.lift.edge, [-68.6, 55], [-73.4, 47], [-75.6, 38], [-75.4, 27], [-73.6, 14], [-69, 3], [-60, -6], [-48, -14],
];
const SLB_HIND2 = [[62, -4], [63, 14], [59, 30], [55, 42], [54.6, 52], [56, 60], [52, 65.6], [42, 67.6], ...SLB_PAW.hind2.edge.slice().reverse(), [33, 55.6], [37, 49], [37.4, 40], [35, 26], [31, 12], [33, -4]];
const SLB_COAT = [38, 37, 40];
const slbPart = (o) => relief({ step: 2.1, row: 1.1, tol: 3.8, color: SLB_COAT, cool: [0.88, 0.91, 1.02], warm: [1.03, 1, 0.97], contrast: 0.9, ...o });
const SLB_MAIN = () => slbPart({
  base: SLB_BODY,
  over: [
    { pts: [[70, -40], [84, -38], [91, -20], [93, 0], [94, 14], [95, 30], [96.6, 43], [94, 53], [93, 62], [95, 68], [90, 72], [80, 73], ...SLB_PAW.hind.edge.slice().reverse(), [66, 62], [70, 54], [70, 43], [66, 31], [57, 16], [51, 0], [56, -24]], root: [72, -46, 78, -4], rise: 2, k2: 0.5, relief: [{ e: [88, 42, 6, 9], h: 1.6 }, { e: [76, 66, 10, 5], h: 1.4 }, ...SLB_PAW.hind.grooves] },
    { pts: SLB_LIFT, root: [-36, -16, -46, 12], lift: 8, out: 1, relief: [{ e: [-57, 12, 10, 14, 0.3], h: 2.4 }, { L: [[-76, 33], [-62, 36], [-46, 34]], w: 4, h: 1.8, groove: true }, { e: [-60, 46, 13, 8, -0.42], h: 3 }, ...SLB_PAW.lift.grooves] },
    { pts: SLB_FORE, root: [6, -50, 8, 2], lift: 13, out: 1, relief: [{ e: [10, -18, 14, 16], h: 3 }, { e: [18, 16, 9, 18, 0.2], h: 2.4 }, { e: [14, 48, 7, 8], h: 1 }, { e: [6, 68, 12, 6, 0.3], h: 2 }, ...SLB_PAW.fore.grooves] },
  ],
  relief: [
    { e: [14, -68, 22, 12, 0.1], h: 4 }, { e: [56, -36, 18, 22], h: 2.6 }, { L: [[40, -74], [46, -48], [42, -20], [44, 2]], w: 7, h: 2.2, groove: true }, { e: [-24, 2, 14, 12], h: 3 },
  ],
  paint: [
    { L: [[-20, -76], [14, -84], [52, -74], [80, -48]], w: 9, c: [72, 73, 82], a: 0.5, soft: 0.95 }, { e: [58, -32, 15, 20], c: [64, 65, 73], a: 0.5, soft: 0.95 }, { e: [12, -14, 12, 22], c: [68, 69, 77], a: 0.5, soft: 0.95 }, { on: 3, L: [[14, 30], [12, 54], [4, 68]], w: 6, c: [62, 62, 69], a: 0.45, soft: 0.95 },
    { on: 3, L: [[-16, 72], [6, 79]], w: 5, c: [60, 57, 60], a: 0.6, soft: 0.95 }, { on: 2, L: [[-72, 42], [-64, 52], [-50, 48]], w: 6, c: [66, 64, 68], a: 0.7, soft: 0.95 }, ...SLB_PAW.lift.toes, ...SLB_PAW.fore.toes, ...SLB_PAW.hind.toes,
    { on: 0, L: [[38, -40], [44, -12], [38, 6]], w: 7, c: [20, 18, 20], a: 0.7, soft: 0.95 }, { on: 0, L: [[-58, -24], [-30, -14], [-10, -16]], w: 9, c: [18, 16, 18], a: 0.8, soft: 0.95 },
    { on: 0, L: [[-7, 0], [-5, 10], [0, 16]], w: 4, c: [18, 16, 18], a: 0.7, soft: 0.95 },
    // むねの もよう: ほそく、下で とがる V（左右で 太さと 長さが ちがう）
    { L: [[-40.6, -10], [-38.6, -3], [-34, 3], [-27.4, 9]], w: [0.8, 1.6, 1.6, 0.6], c: [170, 152, 116], a: 0.8, soft: 0.9 }, { L: [[-12, -11], [-15.4, -2], [-21, 4], [-26.6, 9]], w: [0.6, 1.4, 1.6, 0.6], c: [170, 152, 116], a: 0.8, soft: 0.9 },
  ],
});
const SLB_FLOW = flowOf([
  [-30, -70, 0.1], [-8, -80, 0.4], [20, -82, 0.6], [50, -74, 0.8], [76, -52, 1.1], [90, -20, 1.4], [92, 20, 1.6], [84, 50, 1.7], [60, -30, 1.3], [40, -50, 1.1], [46, 0, 1.5], [20, 16, 1.5], [10, -30, 1.3], [16, 4, 1.5], [10, 40, 1.75], [6, 64, 2.1],
  [-10, 74, 2.7], [-34, -4, 1.3], [-18, -4, 1.9], [-26, 10, 1.55], [-46, 6, 1.8], [-58, 18, 1.8], [-62, 38, 1.5], [-56, 50, 1.15], [-60, -20, 2.1], [-56, -44, 2.6],
]);
const SLB_HEAD = [
  [-54, -75.6], [-64, -73.6], [-72, -67], [-77, -57], [-77.6, -47], [-74.6, -39], [-70, -28], [-64, -17], [-54, -12.6], [-44, -13], [-32, -14], [-18, -20], [-8, -32], [-6, -46], [-13, -60], [-27, -70], [-42, -75],
];
// 長い はなづらは べつの 部分として 手前に 重ねる（むこうの ほおの 線より 外へ 出て、こちらへ つき出て 見える）
const SLB_SNOUT = [[-63, -45], [-69.4, -37], [-73, -27], [-75, -17], [-75.2, -11.4], [-73.8, -7.4], [-71, -7], [-67.4, -8.2], [-63.6, -6.6], [-59.6, -5.8], [-55.6, -7.6], [-52.8, -12.4], [-51.6, -19], [-52, -29], [-55, -38], [-58, -45]];
// 下くちびる: はなづらより せまく、まえへ すこし 出て たれる（これを のばして アリを すう）。はなづらより ひろい あごに すると むっつりした 人の 口に 見える
const SLB_LIP = [[-72.8, -9], [-73.6, -5.4], [-72.4, -1.4], [-68.8, 1.2], [-64.8, 0.6], [-61.8, -2.2], [-59.8, -6], [-60, -9], [-66, -11]];
const slbHeadD = (x, y) => Math.hypot((x + 52) / 26, (y + 45) / 31);
const SLB_FACE = () => relief({
  base: SLB_HEAD, step: 0.95, row: 0.5, tol: 3, color: [38, 37, 41], cool: [0.88, 0.91, 1.02], warm: [1.03, 1.01, 0.98], contrast: 0.8, ao: 0.1, k: 0.9, puffs: 22,
  fade: (x, y) => (x > -46 ? 1 - smooth((slbHeadD(x, y) - 0.96) / 0.5) : 1) * (x > -52 ? smooth((-13 - y) / 9) : 1),
  over: [{ pts: SLB_LIP, lift: 8, sink: 0.3, out: 0.9 }, { pts: SLB_SNOUT, root: [-58, -45, -62, -28], lift: 12, sink: 0.3, out: 0.9, relief: [
    { e: [-63, -30, 4.6, 12, 0.14], h: 2.2 }, { e: [-65, -12, 9, 6], h: 2 }, { L: [[-53, -38], [-54.6, -24], [-56, -9]], w: 3.4, h: 1.4, groove: true, open: true }, // 上の 面と よこの 面の かど
    { L: [[-69, -25], [-63, -26], [-56, -24]], w: 1.1, h: 0.45, groove: true }, { L: [[-70, -21.6], [-63, -22.6], [-55, -20]], w: 1.1, h: 0.45, groove: true },
  ] }],
  relief: [
    { e: [-71, -48, 4.6, 2.8, 0.2], h: 1.8 }, { e: [-49.6, -49, 7, 3.2, -0.2], h: 2.4 }, { e: [-70.4, -42, 3, 2.8], h: -1.6 }, { e: [-50, -42.4, 3.8, 3.2], h: -2 },
    { e: [-37, -40, 9, 12], h: 2.6 }, { e: [-54, -63, 13, 9], h: 1.8 },
  ],
  paint: [
    { e: [-50, -64, 14, 9], c: [66, 67, 76], a: 0.5, soft: 0.95 }, { e: [-36, -42, 7, 10], c: [56, 56, 63], a: 0.45, soft: 0.95 },
    // ひたいの まんなかまで 入りこむ しろっぽい ひふ
    { L: [[-59.4, -58], [-60.4, -50], [-61, -42], [-62, -34]], w: [1.4, 4, 6.6, 7], c: [200, 189, 172], a: 0.96, soft: 0.45 },
    { on: 1, e: [-67, -4, 10, 8], c: [104, 92, 91], a: 0.97, soft: 0.3 }, { on: 1, L: [[-73, -1], [-67, 1.4], [-60.6, -3.6]], w: 2, c: [66, 58, 59], a: 0.75, soft: 0.95 },
    { on: 2, L: [[-61, -44], [-62, -30], [-64, -14]], w: [8, 13, 15], c: [196, 185, 170], a: 0.97, soft: 0.35 },
    { on: 2, e: [-63, -27, 6, 10], c: [166, 160, 156], a: 0.5, soft: 0.95 },
    { on: 2, L: [[-55, -40], [-51.6, -30], [-52.4, -16], [-57, -6]], w: [1, 3.4, 4.6, 2.6], c: [86, 76, 72], a: 0.85, soft: 0.9 }, // よこの 面の かげ。くろい ほおとの さかいを はっきり 見せる
    { on: 2, e: [-67, -10.6, 9, 4.6], c: [128, 112, 108], a: 0.6, soft: 0.95 },
  ],
});
const SLB_HFLOW = flowOf([
  [-60, -50, -1.6], [-60, -66, -1.6], [-70, -66, -2.4], [-76, -54, 2.6], [-75, -42, 2], [-46, -68, -0.6], [-34, -62, 0.1], [-26, -48, 0.7], [-30, -32, 1.1], [-42, -22, 1.4], [-20, -36, 1], [-48, -52, -0.7], [-44, -42, 0.3], [-46, -32, 1], [-62, -26, 1.5],
]);
// みみ: たれぎみの みみたぶの ふちから、長い 毛が ぜんぶ 外・うしろへ 流れる（まんなかから まわりじゅうへ 生やすと 毛糸の 玉に なる）
const slbEar = (o) => relief({ base: o, step: 1.4, row: 1, tol: 3.2, color: [38, 36, 40], contrast: 0.84, cool: [0.86, 0.9, 1.04] });
const SLB_EAR1 = [[-33, -58], [-34, -67], [-29.6, -74], [-22, -74.6], [-16.6, -68], [-17.6, -59.6], [-25, -54]];
const SLB_EAR2 = [[-69, -57], [-75, -54.6], [-81, -57.4], [-83.6, -63.6], [-80.6, -70.4], [-74, -72.4], [-68, -68]];
function slbEarOne(ctx, k) {
  const R = once('slbEar' + k, () => slbEar(k ? SLB_EAR1 : SLB_EAR2));
  const [cx, cy, s] = k ? [-25, -64.4, 1] : [-76, -63.6, -1];
  paintRelief(ctx, R);
  shape(ctx, ell(cx, cy, 4.6, 5.8, 16), rgrad(ctx, cx, cy, 6, ['rgba(10,8,9,0.95)', 'rgba(14,11,12,0.7)', 'rgba(18,15,16,0)']));
  const flow = (x, y) => { const a = mix(-0.75, 1.15, clamp((y - cy + 10) / 20)); return s > 0 ? a : Math.PI - a; };
  // 顔に ちかい がわは みじかく、外がわほど 長い
  const len = (x, y) => mix(2.4, 9.6, smooth(((x - cx) * s + 7) / 12));
  drawLocks(ctx, once('slbEarL' + k, () => locks(R, 190, 751 + k, flow, { len, rim: 150, lean: 0.1, wide: 1.5, strands: 11, spread: 0.35, sag: 0.35, sheen: 0.12, key: (x) => -x * s })));
}
function slbHead(ctx) {
  const H = once('slbHead', SLB_FACE);
  slbEarOne(ctx, 0);
  paintRelief(ctx, H);
  drawHairs(ctx, once('slbHeadHair', () => hairs(H, 3200, 761, SLB_HFLOW, { len: 3, light: 0.4, dark: 0.34, where: (x, y) => (x < -50 && y > -38 ? 0.25 : 1) })), 0.26, 0.75);
  slbEarOne(ctx, 1);
  drawLocks(ctx, once('slbRuff', () => locks(H, 820, 762, SLB_HFLOW, {
    len: (x, y) => { const d = slbHeadD(x, y); return d < 0.7 || d > 1.2 || (x < -48 && y > -36) || (x < -66 && y > -44) ? 0 : (y < -62 ? 5 : 8) * smooth((d - 0.64) / 0.3); }, wide: 1.4, strands: 11, rim: 130, lean: 0.15, spread: 0.35, sag: 0.3, sheen: 0.12, key: (x, y) => -slbHeadD(x, y),
  })));
  // ほおの くろい みじかい 毛が はなづらの よこの ふちに かぶさる（なめらかな 線の ままだと つつを はった ように 見える）
  drawHairs(ctx, once('slbCheek', () => { const r = seeded(763); return ['24,22,25', '46,45,51', '33,31,35'].map((c) => [c, Array.from({ length: 66 }).flatMap(() => { const t = r(); const x = mix(-54.4, -51.4, Math.sin(Math.min(1, t * 1.25) * 1.57)) - Math.max(0, t - 0.75) * 9 + 2.4 - r() * 2.2; const y = mix(-36, -9, t); const a = 1.25 + r() * 0.6; const l = 1.8 + r() * 2; return [x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a - 0.2) * l, y + Math.sin(a - 0.2) * l]; })]); }), 0.3, 0.85);
  // 口: はなの すぐ 下だけが すこし ひらき、下くちびるが さじの ように 前へ 出る。よこへ 長い 線は ひかない（ながい 線に すると ふきげんな 人の 口に 見える）
  shape(ctx, [[-72.4, -6], [-70.6, -7.3], [-67.4, -8.2], [-64, -7], [-60.6, -5.6], [-63.6, -5.4], [-67.4, -6], [-70.6, -5.5]], lgrad(ctx, 0, -8.2, 0, -5.4, ['#150f10', '#1a1112', '#42292a']));
  stroke(ctx, [[-70.8, -4.8], [-67.4, -5.2], [-64, -4.6]], 'rgba(190,140,134,0.34)', 0.7);
  for (const [x, y, h] of [[-70, -2.6, 2], [-67.4, -2.6, 2.6], [-64.8, -2.8, 2]]) stroke(ctx, [[x, y], [x + 0.3, y + h]], 'rgba(50,38,38,0.35)', 0.3); // たてじわ
  // 上くちびると はな（はなの 下が すぐ やわらかい 上くちびる）
  const NX = -67.6;
  shape(ctx, [[NX - 7, -15.6], [NX - 5.4, -18.6], [NX - 0.6, -20], [NX + 4.6, -19], [NX + 7.4, -16], [NX + 6.8, -12.6], [NX + 3.6, -10.6], [NX - 0.2, -9.6], [NX - 3.6, -10.4], [NX - 6.6, -12.4]], lgrad(ctx, NX - 1, -20, NX, -9.6, ['#6b6164', '#3a3134', '#1a1517']));
  for (const s of [-1, 1]) shape(ctx, [[NX + s * 1.2, -13.6], [NX + s * 2.6, -15.8], [NX + s * 4.6, -15.6], [NX + s * 6, -13.6], [NX + s * 4.2, -13.8], [NX + s * 2.6, -12.4]], '#060404');
  stroke(ctx, [[NX, -15], [NX, -9.8]], 'rgba(10,7,7,0.45)', 0.5);
  bearEye(ctx, -70.2, -42, 1.5, { lid: '#1f1d20' });
  bearEye(ctx, -50.4, -42.4, 1.75, { lid: '#1f1d20' });
}
const IVORY = ['#665440', '#d9caa8', '#f3ead4'];
export const slothBear = {
  group: 'bear', level: 3, similar: ['blackBear', 'sunBear', 'spectacledBear'],
  box: [-98, -94, 103, 88],
  draw(ctx) {
    const main = once('slbMain', SLB_MAIN);
    const hind = once('slbHind', () => slbPart({ base: SLB_HIND2, step: 1.9, dim: 0.74, relief: [{ e: [46, 34, 8, 12], h: 2 }, ...SLB_PAW.hind2.grooves], paint: [{ L: [[32, 0], [60, 6]], w: 13, c: [14, 12, 14], a: 0.9, soft: 0.95 }] }));
    shape(ctx, ell(14, 77.6, 86, 5.4, 40, -0.075), 'rgba(70,58,44,0.13)'); // おくの あしほど 上に つくので、かげも かたむける（まっすぐだと うしろあしが ういて 見えた）
    paintRelief(ctx, hind);
    bearClaws(ctx, SLB_PAW.hind2.claws, IVORY);
    drawLocks(ctx, once('slbHindL', () => locks(hind, 300, 741, () => 1.65, { rim: 130, lean: 0.25, strands: 10, sag: 0.3, sheen: 0.1, len: (x, y) => (y > 52 ? 2 : 7), wide: 1.4 })));
    paintRelief(ctx, main);
    // 毛は やわらかい たばが からだに そって 下へ 流れる。かたの たてがみが いちばん 長く、足さきは みじかい
    const len = (x, y) => (slbHeadD(x, y) < 0.9 ? 0 : y > 66 || (x < -40 && y > 42) ? 1.5 : y > 54 ? 3.6 : y > 42 ? 5.5 : x < -6 && x > -46 && y > -16 && y < 9 ? 3.4 : x < -38 && y > 24 ? (y < 36 ? 7 : 4) : y > 8 && x < 64 && x > -40 ? 2.4 + 5.4 * Math.sin(x * 0.29 + 1) ** 2 : x < -20 && y > -16 ? 7 : x < 36 && y < -14 ? 14 : 10.5);
    drawLocks(ctx, once('slbL', () => locks(main, 2050, 742, SLB_FLOW, { rim: 680, lean: 0.24, len, wide: 1.9, strands: 10, spread: 0.36, sag: 0.3, sheen: 0.24, deepen: 0.56 })));
    // うでの 先と 足の こうは みじかい 毛を こまかく（長い たばだけだと はげた ところが できる）
    drawHairs(ctx, once('slbShort', () => hairs(main, 2600, 745, SLB_FLOW, { area: [-78, 30, 100, 86], len: 3.4, light: 0.5, dark: 0.4 })), 0.3, 0.7);
    // せなかの ふち: 長い 毛が ねて かさなる（つるんと した 線だと ゴムに 見え、立てすぎると ヤマアラシに 見える）
    drawLocks(ctx, once('slbMane', () => locks(main, 0, 743, SLB_FLOW, { rim: 520, lean: 0.3, len: (x, y) => (x > -30 && y < 10 ? (x < 50 ? 10 : 7.5) : 0), wide: 1.8, strands: 11, spread: 0.35, sag: 0.1, sheen: 0.1 })));
    // むねの もようの 上にも 毛を かさねて、ふちを 毛の 線に する
    drawLocks(ctx, once('slbBib', () => locks(main, 260, 744, SLB_FLOW, { area: [-45, -14, -8, 15], len: () => 4.6, wide: 0.8, strands: 9, spread: 0.5, deepen: 0.74, sheen: 0 })));
    // もようは うすい 毛と くろい 毛の まじった 帯。上の はしは まばらに きえる（ふちの そろった 帯だと 首わに 見える）
    drawHairs(ctx, once('slbV', () => { const r = seeded(746); return [['138,122,94', 210], ['206,189,152', 210], ['178,160,124', 200], ['62,57,54', 90]].map(([c, n]) => [c, Array.from({ length: n }).flatMap(() => { const left = r() < 0.55; const t = r() ** 0.66; const o = (r() + r() - 1) * (1 + 1.9 * Math.sin(Math.min(1, t * 1.1) * 3)); const x = (left ? mix(-41.4, -28.6, t ** 1.5) : mix(-11.4, -25.4, t ** 1.2)) + o; const y = (left ? mix(-11, 7.4, t) : mix(-12, 6, t)) + r() * 2; const a = (left ? 1.3 : 1.85) + (r() - 0.5) * 0.5; const l = 2.4 + r() * 3.4; return [x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.1) * l, y + Math.sin(a + 0.1) * l]; })]); }), 0.19, 0.8);
    // つめの 根もとに ゆびの みじかい 毛が かぶさる（毛が ないと つめを さした ように 見える）
    const paw = (x, y) => (x < -38 && y > 40) || (x > -22 && x < 27 && y > 64);
    for (const k of ['hind', 'fore', 'lift']) bearClaws(ctx, SLB_PAW[k].claws, IVORY);
    drawLocks(ctx, once('slbPaw', () => locks(main, 1200, 747, SLB_FLOW, { area: [-78, 40, 28, 84], rim: 1700, lean: 0.1, len: (x, y) => (paw(x, y) ? 2.3 : 0), wide: 0.8, strands: 8, spread: 0.5, deepen: 0.7, sheen: 0.3 })));
    slbHead(ctx);
  },
};

export const SPECIES = { spectacledBear, slothBear };
export const MARK_POINTS = {
  spectacledBear: [[-41, -76, 1], [30, -10, 1], [-54, -20, -1], [-35.6, -91.4, 1]],
  slothBear: [[40, -60, 1], [-60, -24, -1], [-59.6, 67.4, -1], [-20, 4, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
