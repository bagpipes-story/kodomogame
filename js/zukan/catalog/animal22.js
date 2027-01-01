// catalog/animal22.js — どうぶつの ずかん画: ウマ・ブタ（v0.61.0 で 写真と くらべて はじめから 描きなおした）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - 前の 絵は どちらも「くいに のせた たる」に 見えた。写真で 比を はかってから 形を 決めた（数は 種類ごとの コメント）。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（むきも しせいも 自分で 決めた）
// - 立体の 出しかた（relief）は animal21.js と 同じ 考え。あの ファイルから 持ってこられないので ここにも おく。
//   ちがいは sheen（みじかい 毛の つや）と fade（あしの つけねを 段なしで からだに とけこませる）の 2つ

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
      else H[c] = v.lift * (v.out ?? 0.5) * (v.fade ? w : 1) + z[c]; // out: 1 ＝ からだの 外へ 出ても 高さが かわらない（あしの とちゅうに 線を 出さない）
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
  const glow = o.sheen ? new Float32Array(N) : null; // みじかい 毛の つや: 光の ほうを むいた ところにだけ、空の 色を たす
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
      if (glow) glow[c] = Math.max(0, (-gx * -0.257 - gy * -0.369 + 0.894) / l) ** o.sheen.p * ao;
    }
  }
  // 明るさを かけた さいごの 色（かげは 青く、日なたは あたたかく）
  for (let c = 0; c < N; c++) {
    if (!shade[c]) continue;
    const t = clamp((shade[c] - 0.45) / 0.6);
    for (let k = 0; k < 3; k++) col[k][c] = col[k][c] * shade[c] * mix(cool[k], warm[k], t) + (glow ? glow[c] * o.sheen.c[k] : 0);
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

// けものの 目: くらい 玉に、上の まぶたの かげ・うすい 下まぶた・小さい 光。白目は 描かない（まんがの 目に なる ため）
function beastEye(ctx, x, y, r, tilt, { iris = '#3a2216', lid = '#1c100c', under = 'rgba(214,176,146,0.6)', open = 0.74, flip = 1 } = {}) {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const P = (u, v) => [x + (u * c * flip - v * s) * r, y + (u * s * flip + v * c) * r];
  // 目がしら（はなの ほう、u=-1.4）は 細く とがり、目じりは まるめ
  const slit = [P(-1.5, 0.42), P(-0.86, -open * 0.62), P(0, -open), P(0.86, -open * 0.52), P(1.2, 0.1), P(0.7, open * 0.7), P(-0.1, open * 0.86), P(-0.9, open * 0.62)];
  shape(ctx, slit, '#0e0908', lid, r * 0.3);
  within(ctx, slit, () => {
    const [ix, iy] = P(-0.04, 0);
    disc(ctx, ix, iy, r * 0.98, rgrad(ctx, ix, iy + r * 0.3, r, [iris, iris, '#120a08']));
    disc(ctx, ix, iy, r * 0.52, '#070505');
    ctx.fillStyle = lgrad(ctx, ix, iy - r * 0.9, ix, iy + r * 0.5, ['rgba(0,0,0,0.75)', 'rgba(0,0,0,0)']);
    ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    disc(ctx, ix - r * 0.32, iy - r * 0.26, r * 0.15, 'rgba(255,255,255,0.85)');
    disc(ctx, ix + r * 0.4, iy + r * 0.4, r * 0.14, 'rgba(170,190,220,0.45)');
  });
  stroke(ctx, [P(-1.55, 0.42), P(-0.86, -open * 0.72), P(0, -open * 1.12), P(0.9, -open * 0.62), P(1.5, 0.05)], lid, r * 0.24);
  stroke(ctx, [P(-1.1, open * 0.86), P(-0.1, open * 1.32), P(0.9, open * 1)], under, r * 0.24);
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
// ---------- ウマ（かげの サラブレッド） ----------
// 写真（horse/08・09・12・13、あたまは horsex/05・08）で はかった 比 → 絵（かたの 高さ ＝ 1）:
//   どうの 長さ 1.0〜1.1 → 1.02 ／ むねの ふかさ 0.45（サラブレッドに 近い 09）→ 0.47 ／ ひじから 下の あし 0.55 → 0.54
//   あたま 0.40〜0.45 → 0.43 ／ くび 0.60〜0.63 → 0.63 ／ くびの まんなかの はば 0.32 → 0.28 ／ みみ ÷ あたま 0.28〜0.36 → 0.31
//   うでの 上 0.13・前の すね 0.055・とび節 0.11・うしろの すね 0.065 → 0.15・0.046・0.10・0.050（すこし 細く して、かるい 足どりに）
// 前の 絵は くびが 細く、たてがみは くし、ひづめは まるい こぶだった。
//   こんどは くびを アーチに して 前あしを 高く 上げる はや足。ささえる 2本は まっすぐ 地面に つき、
//   ロバ・シマウマ・モウコノウマ（4本とも 地面）と かげだけでも 見わけが つく
// ほね（かんせつの ならび）と、ほねの どこで まえ・うしろへ どれだけ ふくらむかの 表から あしの りんかくを 作る。
// 4本の あしを べつべつに 描くと、太さと 足の 大きさが そろわず 作りものに 見える ため
function limb(J, prof) {
  const A = J.slice(1).map((p, i) => Math.atan2(p[1] - J[i][1], p[0] - J[i][0]));
  const turn = (a, b, k) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; };
  const front = [];
  const back = [];
  for (const [s, f, b] of prof) {
    const i = Math.min(J.length - 2, Math.floor(s));
    const t = s - i;
    const [x, y] = [mix(J[i][0], J[i + 1][0], t), mix(J[i][1], J[i + 1][1], t)];
    let a = A[i];
    if (t < 0.2 && i > 0) a = turn(A[i], A[i - 1], 0.5 - t * 2.5);
    else if (t > 0.8 && i < A.length - 1) a = turn(A[i], A[i + 1], 0.5 - (1 - t) * 2.5);
    front.push([x - Math.sin(a) * f, y + Math.cos(a) * f]);
    back.push([x + Math.sin(a) * b, y - Math.cos(a) * b]);
  }
  return [...front, ...back.reverse()];
}
// 部品を (x, y) へ おく（a ＝ つま先を 下げる むき）
const place = (pts, x, y, a = 0, k = 1) => { const [c, s] = [Math.cos(a), Math.sin(a)]; return pts.map(([u, v, w]) => [x + (u * c + v * s) * k, y + (-u * s + v * c) * k, ...(w ? [w] : [])]); };

// あたまは「うなじから はなさきへ t、ひたいの 線から あごへ d」の ものさしで 置く（目・はな・口の ならびが くずれない）
const hrsAt = (t, d) => [-47 - 0.615 * t + 0.788 * d, -84 + 0.788 * t + 0.615 * d];
const hrsFace = (list) => list.map(([t, d]) => hrsAt(t, d));
const HRS_BODY = [
  // うなじ → アーチの ある くび → き甲 → せなか → しり
  [-44, -84.6], [-36.8, -82.8], [-27, -76.8], [-18, -67], [-10.6, -54.4], [-4.6, -42.8], [3, -34.4], [12, -29.8], [24, -27.4], [36, -29], [47, -31.6], [57.6, -29.6], [65.6, -22.4], [70, -11], [70.2, 0],
  [67.4, 9], [64.4, 20], [60.5, 30], [55, 31], [50, 24], [45, 15], [39, 8.4], [30, 10.6], [17, 15], [2, 17.4], [-12, 18], [-20, 20.6], [-30, 19.4], [-38.4, 9.6], [-42.2, 0], [-40.2, -11.6], [-37, -24], [-37, -36], [-38, -44.4], [-38.8, -52],
  // ほお → あご → くちびる → はなすじ → ひたい
  ...hrsFace([[15, 20.8], [20, 18.6], [26, 15.6], [32, 13.8], [36.6, 13.4], [40, 14.9], [43.6, 14.8], [46, 12.8], [46.8, 10.4], [48.4, 7.6], [47.6, 4], [44.6, 1.2], [40, 0.4], [36, 1], [30, 1], [24, 0.2], [17, -1.4], [11, -2.7], [5, -2.6]]),
];
// まえあしの ほね: ひじ → ひざ → けづめの ふし → かんむり。後ろあしは もも → とび節 → けづめの ふし → かんむり
const HRS_J = {
  nf: [[-19, 8], [-46.6, 27], [-42, 46], [-36.6, 53.4]],
  ff: [[-15, 10], [-17, 45], [-17.4, 63.6], [-23, 71]],
  nh: [[47, -4], [60.4, 39], [65.6, 63], [60.6, 71]],
  fh: [[42, 0], [45, 36], [37, 55], [37.6, 63]],
};
const HRS_FORE = [[0, 11, 10], [0.3, 8.8, 8], [0.6, 6, 4.8], [0.85, 4.1, 3.6], [1, 4.3, 4.1], [1.16, 3.3, 3.5], [1.35, 2.3, 3], [1.6, 2.2, 2.9], [1.85, 2.6, 3.2], [2, 3, 4], [2.3, 2.6, 3], [2.7, 2.7, 2.5], [3, 3.2, 3.2]];
const HRS_HIND = [[0, 15, 21], [0.28, 12.4, 17.6], [0.48, 9.4, 13.4], [0.68, 6.6, 8.2], [0.87, 4.6, 4.6], [0.98, 4.8, 6], [1.1, 4, 4.8], [1.3, 3, 3.5], [1.65, 2.5, 3.1], [1.85, 2.8, 3.4], [2, 3.2, 4.2], [2.3, 2.7, 3.1], [2.7, 2.8, 2.6], [3, 3.3, 3.3]];
const HRS_NF = limb(HRS_J.nf, HRS_FORE);
const HRS_FF = limb(HRS_J.ff, HRS_FORE);
const HRS_NH = limb(HRS_J.nh, HRS_HIND);
const HRS_FH = limb(HRS_J.fh, HRS_HIND);
const along = (J, s) => { const i = Math.min(J.length - 2, Math.floor(s)); return [mix(J[i][0], J[i + 1][0], s - i), mix(J[i][1], J[i + 1][1], s - i)]; };
const BAY = [128, 60, 35];
const INK = [46, 38, 39];
const points = (J, on, from) => [ // ひざ・とび節から 下の 黒（さかいは ぼかす）
  { on, L: [along(J, from), along(J, from + 0.25)], w: [3, 6], c: INK, a: 0.55, soft: 0.95 },
  { on, L: [along(J, from + 0.22), along(J, 1.1), along(J, 1.6), along(J, 2), along(J, 3)], w: [6, 7, 7, 7, 7], c: INK, a: 0.96, soft: 0.6 },
];
const HRS_COAT = () => relief({
  base: HRS_BODY,
  step: 1.1,
  row: 0.66,
  tol: 3,
  puffs: 26,
  color: BAY,
  cool: [0.92, 0.84, 0.86],
  warm: [1.03, 1, 0.97],
  contrast: 0.8,
  ao: 0.07,
  far: 4,
  sheen: { c: [70, 82, 104], p: 22 },
  over: [
    { pts: HRS_NH, root: [44, 7, 57, 32], lift: 5, out: 1, fade: true, sink: 0.04, relief: [
      { L: [[58, 20], [62, 30], [62, 38]], w: 1.6, h: 1, groove: true }, // アキレスけんの まえの くぼみ
      { e: [63.4, 38, 2.6, 2.4], h: 1.2 }, // とび節の かど
      { L: [[61.4, 43], [64, 52], [65.6, 60]], w: 1, h: 0.9, groove: true }, // けん
      { e: [66, 63.4, 3, 2.2], h: 0.9 },
    ] },
    { pts: HRS_NF, root: [-14, 2, -30, 17], lift: 7, out: 1, fade: true, sink: 0.04, relief: [
      { L: [[-20, 16], [-32, 21], [-42, 26]], w: 1.8, h: 1.1, groove: true }, // うでの きんにくの あいだ
      { e: [-46.6, 27.6, 3.4, 3], h: 1.3 }, // ひざ
      { L: [[-43.6, 31], [-41.6, 38], [-40, 45]], w: 0.9, h: 0.9, groove: true },
      { e: [-41, 46.4, 2.8, 2.4], h: 0.9 },
    ] },
  ],
  relief: [
    { e: [-13, -2, 11, 13, 0.5], h: 2.8 }, // うでの つけねの きんにく
    { e: [-29, 2, 9, 9], h: 2.2 }, // むね
    { e: [-13, -21, 8, 16, -0.62], h: 1.7 }, // かた
    { L: [[5, -28], [2, -12], [-4, 4], [-8, 14]], w: 4.6, h: 1.9, groove: true }, // かたの うしろ
    { L: [[-4, -38], [-17, -29], [-30, -14]], w: 4, h: 1.8, groove: true }, // くびと かたの さかい
    { L: [[-22, -24], [-20, -12], [-26, -2]], w: 4, h: 0.6, groove: true },
    { L: [[-36, -50], [-33.6, -40], [-31, -24]], w: 2.6, h: 1.8, groove: true }, // のどの みぞ
    { L: [[-28, -70], [-22, -56], [-14, -42]], w: 6, h: 1, groove: true },
    { e: [22, -4, 17, 14], h: 1.4 }, // あばら
    ...[[9, 0.4], [15, 0.45], [21, 0.4], [27, 0.3]].map(([x, h]) => ({ L: [[x + 2, -17], [x + 3, -4], [x - 1, 9]], w: 1.8, h, groove: true })),
    { e: [39, -6, 4, 11, 0.35], h: -2.6 }, // わきばらの くぼみ
    { e: [41, -20, 4.4, 4], h: 2.2 }, // こしの かど
    { e: [56, -13, 10, 13, -0.2], h: 3 }, // しり
    { L: [[63, -21], [64, -6], [60.6, 8], [60, 18]], w: 2.4, h: 1.8, groove: true }, // もものうしろの みぞ
    { L: [[50, -16], [52, -4], [51, 8]], w: 4, h: 1, groove: true },
    { e: [44, 6, 5, 6], h: 1.8 }, // ひざの さら（わきばらの 下）
    // あたま
    { L: hrsFace([[24, 15.6], [18, 19], [12.4, 21], [6.6, 20.4], [1, 16.6], [-1, 11]]), w: 3.2, h: 4.4, side: -1 }, // ほおの まるい ふち
    { L: hrsFace([[18, 9], [25, 8.4], [33, 7.4]]), w: 1.5, h: 1.3, side: -1 }, // ほおぼねの すじ
    { L: hrsFace([[20, 4.4], [28, 4], [36, 4.4]]), w: 1.6, h: 0.9, groove: true },
    { e: [...hrsAt(12.6, 3), 3.6, 2, -0.7], h: 1.7 }, // 目の うえの ほね
    { e: [...hrsAt(16, 4.6), 2.6, 2], h: 0.9 },
    { e: [...hrsAt(9, 6), 2.6, 2], h: -1.4 }, // こめかみ
    { e: [...hrsAt(42.4, 4), 4, 3.4], h: 1.6 }, // はなの あなの まわり
    { e: [...hrsAt(45, 7.6), 3, 2.4], h: 0.9 },
    { L: hrsFace([[47, 10.4], [43, 10.5], [38.4, 10.2]]), w: 0.9, h: 1.3, groove: true }, // 口
  ],
  paint: [
    { L: [[3, -33], [24, -26], [47, -30], [62, -24]], w: 8, c: [104, 46, 26], a: 0.6, soft: 0.95 }, // せなかは こい
    { L: [[-8, 17], [8, 18], [30, 11]], w: 6, c: [160, 88, 52], a: 0.4, soft: 0.95 },
    { e: [...hrsAt(45, 7), 9, 9], c: [58, 46, 44], a: 0.92, soft: 0.95 }, // はなづら
    { L: hrsFace([[17, 20.6], [11, 22.6], [5, 21.6], [0, 17.6]]), w: 1.8, c: [52, 24, 18], a: 0.6, soft: 0.95 }, // ほおが くびに おとす かげ
    { e: [...hrsAt(15.5, 4.6), 4, 3], c: [66, 34, 26], a: 0.65, soft: 0.9 },
    ...points(HRS_J.nh, 1, 0.72),
    ...points(HRS_J.nf, 2, 0.55),
    { on: 1, L: [along(HRS_J.nh, 1.72), along(HRS_J.nh, 2), along(HRS_J.nh, 3)], w: 7, c: [206, 197, 192], a: 1, soft: 0.5 }, // 白い くつした 1本
  ],
});
const HRS_LEGS2 = () => relief({
  base: HRS_FF,
  step: 1.1,
  row: 0.8,
  tol: 3.4,
  color: BAY,
  cool: [0.92, 0.84, 0.86],
  dim: 0.66,
  over: [{ pts: HRS_FH, lift: 0, out: 1 }],
  sheen: { c: [50, 52, 62], p: 16 },
  paint: [
    { L: [[-20, 6], [-12, 22]], w: 12, c: [60, 28, 20], a: 0.7, soft: 0.95 }, { L: [[30, 0], [50, 14]], w: 14, c: [60, 28, 20], a: 0.7, soft: 0.95 },
    ...points(HRS_J.ff, 0, 0.55), ...points(HRS_J.fh, 1, 0.72),
  ],
});
const HRS_FLOW = flowOf([[-60, -70, 2.2], [-46, -72, 1.9], [-30, -66, 1.6], [-20, -40, 1.9], [-16, -10, 1.5], [0, 0, 0.8], [20, -18, 0.3], [20, 8, 0.15], [44, -22, 0.4], [60, -10, 1.3], [60, 24, 1.5], [62, 50, 1.5], [-30, 18, 2.4], [-43, 38, 1.4]]);
// 長い 毛 1本: [x, y, はじめの むき, おわりの むき, 長さ, 太さ, なみ, なみの ずれ, まがり おわる ところ]。根もとから 先へ 細くなる。
// 形の 計算は 1かいだけ（hair で まとめて 点の 列に して おぼえ、tresses で ぬる）
const hair = (list) => list.map(([x0, y0, a0, a1, len, w, wave, ph, turn = 0.5]) => {
  const n = len > 50 ? 20 : 9;
  const up = [];
  const dn = [];
  let [x, y] = [x0, y0];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const a = a0 + (a1 - a0) * smooth(t / turn) + Math.sin(ph + t * 7) * wave * t;
    const r = w * 0.5 * Math.min(1, 0.5 + t * 3) * (1 - t ** 2.2);
    up.push([x + Math.sin(a) * r, y - Math.cos(a) * r]);
    if (k < n) dn.push([x - Math.sin(a) * r, y + Math.cos(a) * r]);
    x += Math.cos(a) * (len / n);
    y += Math.sin(a) * (len / n);
  }
  return up.concat(dn.reverse());
});
function tresses(ctx, list, color) {
  ctx.beginPath();
  for (const P of list) {
    ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
}
const HRS_CREST = dense([[-39, -83], [-35.4, -81.6], [-27, -76.2], [-18, -66.4], [-10.6, -53.8], [-4.6, -42.4], [1, -36]], 12, false);
// たてがみ: くびの 上の 線から 手前へ たれ、歩く 風で すこし うしろへ ながれる。fly の ぶんは くびの うしろへ なびく。
// 束（u）ごとに むきと 長さを そろえ、その 中で 1本ずつ ずらす（ぜんぶ ばらばらだと ほうきに、ぜんぶ そろえると くしに 見える）
const hrsMane = (n, seed, w, fly) => { const r = seeded(seed); const z = seeded(77); const tuft = Array.from({ length: 23 }, () => [z(), z(), z()]); return Array.from({ length: n }, () => {
  const u = Math.floor(r() * 23);
  const t = clamp((u + 0.5 + (r() - 0.5) * 1.5) / 23);
  const [x, y] = HRS_CREST[Math.floor(t * (HRS_CREST.length - 1))];
  const l = (6 + 23 * Math.sin(Math.min(1, 0.05 + t) ** 0.9 * PI)) * (0.72 + tuft[u][0] * 0.34) * (0.75 + r() * 0.35);
  const k = tuft[u];
  return r() < fly ? [x - 0.6, y + 1, 0.05 + k[1] * 0.35 + r() * 0.2, 1.15 + k[2] * 0.3 + r() * 0.15, l * 0.72, w * (0.5 + r() * 0.6), 0.3, k[2] * 6 + r() * 0.5, 0.7]
    : [x + (r() - 0.5), y + 0.2 + r() * 1.4, 1.5 + k[1] * 0.5 + (r() - 0.5) * 0.3, 0.9 + k[2] * 0.5 + (r() - 0.5) * 0.2, l, w * (0.6 + r() * 0.7), 0.3, k[1] * 6 + r() * 0.7, 0.9];
}); };
const hrsTail = (n, seed, w, top = 1) => { const r = seeded(seed); return Array.from({ length: n }, () => {
  const o = (r() * 2 - 1) * top; // -1 ＝ しりの がわ、1 ＝ 外がわ
  const k = Math.sin(o * 9) * 0.5; // 束
  return [61 + o * 1.2, -22.4 - o * 3, 0.1 - o * 0.5, 1.36 + o * 0.1 + k * 0.07 + (r() - 0.5) * 0.1, (82 + o * 8) * (0.6 + r() * 0.42 + k * 0.1), w * (0.6 + r() * 0.7), 0.17, 2.4 + o * 0.5 + k + r() * 0.3, 0.36 + o * 0.06];
}); };
// ひづめは 1つ（つまさきの かべが すねの むきに つづく）。flat ＝ 地面に つけて いる
function hrsHoof(ctx, J, flat, far) {
  const [p0, p1] = [J[2], J[3]];
  const a = flat ? 0 : 2.2 - Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  const at = (list) => place(list, p1[0] + (flat ? 0 : Math.cos(a - 2.2) * -0.4), p1[1], a);
  const P = at([[-3.2, -1.8], [0.6, -2.1], [3.7, -0.9], [5, 5.6, 1], [-6.8, 5.6, 1]]);
  const [p, q] = at([[-5, 1], [5, 3]]);
  shape(ctx, P, lgrad(ctx, p[0], p[1], q[0], q[1], far ? ['#4a4340', '#2f2927', '#171312'] : ['#8d8073', '#5a5047', '#2a2421']), 'rgba(20,15,14,0.6)', 0.35);
  within(ctx, P, () => { // たての すじと 年の わ
    for (let k = 0; k < 9; k++) stroke(ctx, at([[-3 + k * 0.8, -1.6], [-6.4 + k * 1.35, 5.6]]), k % 2 ? 'rgba(20,14,12,0.16)' : 'rgba(210,196,180,0.1)', 0.3);
    for (const v of [1, 2.6, 4]) stroke(ctx, at([[-7, v + 0.3], [0, v], [6, v + 0.1]]), 'rgba(18,13,11,0.12)', 0.4);
    stroke(ctx, at([[-3.6, -1], [0.4, -1.3], [4, -0.2]]), far ? 'rgba(120,110,104,0.3)' : 'rgba(206,194,180,0.5)', 0.6); // つけねの 白っぽい ふち
  });
}
export const horse = {
  group: 'horse', level: 1, similar: ['zebra', 'sikaDeer', 'cow'],
  box: [-82, -101, 100, 79],
  draw(ctx) {
    const body = once('hrs', HRS_COAT);
    const legs = once('hrsLegs2', HRS_LEGS2);
    shape(ctx, ell(20, 76.6, 52, 2.2, 40), 'rgba(70,58,44,0.14)');
    hrsHoof(ctx, HRS_J.ff, true, true);
    hrsHoof(ctx, HRS_J.fh, false, true);
    paintRelief(ctx, legs);
    // しっぽ: 黒い 地 → 1本ずつの 毛 → まがり角だけ 光る（ぜんたいを はいいろに すると 平らな 板に 見えた）
    const shine = lgrad(ctx, 62, -30, 94, 36, ['rgba(150,150,166,0)', 'rgba(172,172,190,0.36)', 'rgba(140,138,152,0.26)', 'rgba(120,114,122,0.16)', 'rgba(140,134,142,0.34)']);
    for (const [q, c, w, n, k] of [[0, '#1a1415', 3, 90, 1], [1, 'rgba(74,60,57,0.5)', 0.5, 60, 1], [2, 'rgba(10,7,9,0.8)', 0.5, 60, 1], [3, shine, 0.3, 64, 0.95], [4, shine, 0.5, 26, 0.55]]) tresses(ctx, once(`hrsT${q}`, () => hair(hrsTail(n, 2210 + q, w, k))), c);
    hrsHoof(ctx, HRS_J.nh, true, false);
    hrsHoof(ctx, HRS_J.nf, false, false);
    paintRelief(ctx, body);
    drawHairs(ctx, once('hrsHair', () => hairs(body, 9000, 2201, HRS_FLOW, { len: 2, light: 0.2, dark: 0.2, where: (x, y) => (x < -38 && y < -55 ? 0.55 : 1) })), 0.18, 0.45);
    hrsLook(ctx);
    const gleam = lgrad(ctx, -44, -66, -14, -74, ['rgba(120,114,122,0.15)', 'rgba(164,162,178,0.5)', 'rgba(120,114,122,0.12)']);
    for (const [q, c, w, n] of [[0, '#1a1415', 2, 170], [1, 'rgba(66,52,49,0.55)', 0.5, 190], [3, gleam, 0.28, 190], [2, 'rgba(12,8,10,0.75)', 0.45, 130]]) tresses(ctx, once(`hrsM${q}`, () => hair(hrsMane(n, 2220 + q, w, q === 3 ? 0 : 0.16))), c);
    hrsForelock(ctx);
  },
};
// まえがみ: みみの あいだから ひたいへ、先の とがった たばに なって おちる（そろえると ぼうしに 見えた）
function hrsForelock(ctx) {
  const make = (n, seed, w) => { const r = seeded(seed); return Array.from({ length: n }, () => {
    const u = Math.floor(r() * 4);
    const o = r() * 2 - 1; // たばの 中の ばしょ。先で まんなかへ よる
    return [-49.2 + u * 1.5 + o * 1.1, -84 + r() * 1.4, 2.6 - u * 0.22 + o * 0.1, 1.94 - u * 0.1 + o * 0.16, [15, 19, 13, 9][u] * (0.62 + (1 - Math.abs(o)) * 0.3 + r() * 0.12), w * (0.6 + r() * 0.7), 0.25, u * 2 + r() * 0.3, 0.6];
  }); };
  tresses(ctx, once('hrsF0', () => hair(make(40, 2230, 0.8))), '#1a1415');
  tresses(ctx, once('hrsF1', () => hair(make(22, 2231, 0.22))), 'rgba(150,146,158,0.34)');
  tresses(ctx, once('hrsF2', () => hair(make(20, 2232, 0.3))), 'rgba(12,8,10,0.8)');
}
// みみ: うしろは くり色、ふちと 先は 黒。うちがわは くぼみに 細い 毛
function hrsEar(ctx, out, hole, far) {
  const [b, a] = [out[0], out[3]];
  shape(ctx, out, lgrad(ctx, b[0], b[1], a[0], a[1], far ? ['#5d2d1e', '#4a2519', '#1c1211'] : ['#8c4629', '#75391f', '#2a1714']), 'rgba(24,14,13,0.75)', 0.45);
  within(ctx, out, () => {
    shape(ctx, hole, lgrad(ctx, b[0], b[1], a[0], a[1], far ? ['#1f110e', '#2c1813', '#1c1110'] : ['#21120f', '#3d221a', '#2a1815']));
    const r = seeded(far ? 2241 : 2240);
    const H = dense(hole, 6);
    for (const [c, w] of [['rgba(170,128,104,0.5)', 0.14], ['rgba(20,12,11,0.5)', 0.16]]) {
      ctx.beginPath();
      for (let q = 0; q < 90; q++) {
        const [x, y] = H[Math.floor(r() * H.length)];
        const d = -1.6 + (a[0] - x) * 0.06 + (r() - 0.5) * 0.7;
        const l = 1.4 + r() * 2.2;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l);
      }
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  });
}
// 顔: ほりの ふかい ほそ長い 顔。目は くらく 大きく、はなの あなは だ円の くぼみ、くちびるは やわらかい 線
function hrsLook(ctx) {
  ctx.save();
  ctx.translate(-45, -82); // みみが 長いと ロバに 見えるので、つけねを うごかさずに 小さく する
  ctx.scale(0.84, 0.84);
  ctx.translate(48, 88);
  hrsEar(ctx, [[-54, -88.6], [-57.2, -94], [-58, -99.6], [-56.4, -103.6], [-52.6, -99.4], [-50.4, -93], [-50, -89]], [[-54, -90], [-56.4, -95], [-57, -100], [-56.2, -102.4], [-54.4, -98], [-53, -92]], true);
  hrsEar(ctx, [[-50.6, -87.6], [-52.8, -94], [-52.4, -100.6], [-49.4, -105.4], [-45.8, -101], [-44.2, -94.6], [-44.8, -88]], [[-50.4, -89.4], [-51.8, -95], [-51.3, -100.4], [-49.6, -103.8], [-48.2, -99.6], [-48, -93]], false);
  ctx.restore();
  const line = (L, c, w) => stroke(ctx, hrsFace(L), c, w);
  // ひたいの 小さな 白い 星
  const r = seeded(2250);
  ctx.beginPath();
  for (let q = 0; q < 70; q++) { const [x, y] = hrsAt(8.6 + r() * 3.6, -1.9 + r() * 2.2); ctx.moveTo(x, y); ctx.lineTo(x - 0.7 - r() * 0.5, y + 1.2 + r() * 0.6); }
  ctx.strokeStyle = 'rgba(244,238,230,0.8)';
  ctx.lineWidth = 0.3;
  ctx.stroke();
  // 目
  const [ex, ey] = hrsAt(15.8, 4.7);
  ctx.fillStyle = rgrad(ctx, ex, ey, 5, ['rgba(26,12,10,0.75)', 'rgba(26,12,10,0.35)', 'rgba(26,12,10,0)']);
  ctx.fillRect(ex - 5, ey - 5, 10, 10);
  beastEye(ctx, ex, ey, 2, -0.62, { iris: '#35190f', open: 0.8, under: 'rgba(196,140,110,0.4)' });
  line([[12.4, 4.4], [13.6, 1.9], [16, 1.5]], 'rgba(30,14,12,0.55)', 0.4);
  line([[11.4, 4.6], [12.8, 1.1], [15.8, 0.5]], 'rgba(214,160,130,0.35)', 0.4);
  line([[17, 7.6], [15, 7.8], [13.4, 7]], 'rgba(30,14,12,0.35)', 0.35);
  // 顔の けっかん
  line([[22, 7.6], [26, 6], [31, 5.8], [35, 4.6]], 'rgba(226,170,140,0.09)', 0.8);
  line([[22, 8.2], [26, 6.7], [31, 6.5], [35, 5.3]], 'rgba(40,18,14,0.1)', 0.6);
  // はなの あな
  shape(ctx, hrsFace([[39.6, 2.6], [42.4, 1.7], [45.2, 2.8], [46, 5.2], [44.6, 7.4], [42.2, 7], [41.2, 5.2]]), lgrad(ctx, ...hrsAt(40, 2), ...hrsAt(45.5, 7), ['rgba(150,132,126,0.1)', 'rgba(150,132,126,0.45)']));
  shape(ctx, hrsFace([[40.4, 3.1], [42.6, 2.5], [44.8, 3.5], [45.2, 5.2], [44.2, 6.6], [42.5, 6.2], [41.7, 4.8]]), lgrad(ctx, ...hrsAt(41, 2), ...hrsAt(45, 7), ['#0b0707', '#120b0b', '#3a2422']));
  // 口と くちびる
  line([[47.4, 10.2], [45, 10.9], [42, 10.9], [38.6, 10.2], [36.8, 9]], 'rgba(12,8,8,0.9)', 0.5);
  line([[46.6, 9.2], [43.6, 9.7], [40.6, 9.6]], 'rgba(190,172,164,0.26)', 0.6);
  line([[45.8, 12], [43.4, 12.6], [40.6, 12.4]], 'rgba(190,172,164,0.22)', 0.6);
  // あごと はなの 短い ひげ
  ctx.beginPath();
  for (let q = 0; q < 16; q++) { const [x, y] = hrsAt(39 + r() * 7.4, 13.4 + r() * 0.8); const l = 1 + r() * 2; ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.7) * 1.6, y + l); }
  ctx.strokeStyle = 'rgba(40,28,26,0.55)';
  ctx.lineWidth = 0.13;
  ctx.stroke();
}
// ---------- ブタ（ピンクの しろい ブタ。牧場で よく 見る かたち） ----------
// 写真（pigx/11・14・04、あたまの むきは pigx/10）で はかった 比 → 絵:
//   どうの ふかさ ÷ かたの 高さ 0.61 → 0.63 ／ おなかから 下の あし 0.40 → 0.37 ／ どうの ふかさ ÷ はな先〜しり 0.33 → 0.35
//   前あしの 下の 太さ 0.10 → 0.09 ／ みみの 長さ 0.27 → 0.32（立てて 目じるしに する ため すこし 大きく）／ はなの 板の たて ÷ あたまの 高さ 0.3 → 0.31 ／ 目〜はな先 ÷ あたまの 高さ 0.75 → 0.72
// 前の 絵は はなが アリクイの ように 長く、からだは ソーセージ、あしは くいだった。
//   こんどは 前あしを 上げて 歩く ところ。顔は ななめ前へ むけ、はなの 板と 2つの あなが 見える ように した。
//   せなかは ゆるい アーチ、もも（ハム）は まるく、ほおの 下は たるむ。毛は うすく、光の あたる ところだけ 白く 見える
const PIG_BODY = [
  [-60, -41], [-54, -48], [-45, -50], [-39, -45], [-33, -43], [-24, -44.6], [-4, -47.6], [16, -48.6], [36, -47], [54, -42], [68, -33], [77.4, -20], [80, -5], [77, 8],
  [72, 20], [66, 20], [56, 15], [48, 10], [34, 12], [16, 15.6], [-4, 17], [-22, 16.4], [-34, 14.6], [-43, 9], [-54, 4], [-64, -4], [-69, -16], [-66, -30],
];
const PIG_HEAD = [
  [-57, -43.4], [-65, -42], [-71.6, -37.6], [-76, -31.6], [-78.6, -26], [-81.2, -20.4], [-86, -16], [-92, -13.4], [-98, -12], [-101.6, -7], [-101, -0.6], [-97, 3.4], [-91, 4.6], [-87, 6.8], [-79, 8.8],
  [-69, 10.4], [-58, 10.2], [-48, 6], [-41, -2], [-38, -12], [-38.6, -24], [-40, -36], [-42, -46], [-50, -50],
];
// みみ: 大きく うすい。うちがわは くぼみ、光が すけて まんなかが 赤い
const PIG_EARS = {
  near: [[-57.6, -38], [-59.5, -45.2], [-58.8, -52.9], [-53.9, -60], [-46.7, -64.5], [-38.6, -66.4], [-35.8, -61], [-35.8, -52.4], [-38.1, -43.4], [-41, -35.6], [-45, -29]],
  far: [[-72, -36], [-76.5, -41.6], [-80.1, -48.8], [-81.5, -56.5], [-80.2, -61.8], [-74.3, -57.8], [-68.5, -51.5], [-64.8, -45.2], [-63.5, -40.7]],
};
const PIG_J = {
  nf: [[-32, -2], [-47, 20], [-46.4, 33.6], [-41.4, 40.6]],
  ff: [[-20, 2], [-16, 28], [-12, 40], [-14.6, 45]],
  nh: [[57, -8], [71, 25], [76.6, 40], [73, 46.4]],
  fh: [[46, 0], [48, 27], [40, 38.6], [36.6, 44.6]],
};
const PIG_FORE = [[0, 14, 13], [0.35, 11, 10], [0.7, 7.4, 6.2], [1, 6, 5.6], [1.3, 4.6, 4.8], [1.7, 4.2, 4.5], [2, 4.6, 5], [2.5, 4, 4], [3, 3.9, 3.8]];
const PIG_HIND = [[0, 20, 18], [0.35, 16, 14.6], [0.65, 10, 9.4], [0.9, 6.2, 6.2], [1, 5.4, 6.6], [1.25, 4.5, 4.8], [1.7, 4, 4.2], [2, 4.4, 5], [2.5, 3.9, 4], [3, 3.9, 3.8]];
const [PIG_NF, PIG_FF] = [PIG_J.nf, PIG_J.ff].map((J) => limb(J, PIG_FORE));
const [PIG_NH, PIG_FH] = [PIG_J.nh, PIG_J.fh].map((J) => limb(J, PIG_HIND));
const PINK = [236, 182, 172];
const ROSE = [222, 138, 130];
const pigLegPaint = (J, on) => [
  { on, L: [along(J, 0.8), along(J, 1.4), along(J, 2), along(J, 3)], w: [5, 7, 7, 7], c: [214, 154, 138], a: 0.6, soft: 0.95 },
  { on, L: [along(J, 2), along(J, 3)], w: 6, c: [186, 140, 118], a: 0.5, soft: 0.95 }, // 土ぼこり
];
const PIG_SKIN = () => relief({
  base: PIG_BODY,
  step: 1.05,
  row: 0.66,
  tol: 3,
  puffs: 26,
  color: PINK,
  cool: [1.08, 0.83, 0.8], // かげは 赤みに（血の 色が すける ひふ）
  warm: [1.03, 1, 0.99],
  contrast: 0.58,
  ao: 0.045,
  far: 4,
  sheen: { c: [22, 26, 30], p: 12 },
  over: [
    { pts: PIG_NH, root: [54, 0, 64, 24], lift: 6, out: 1, fade: true, sink: 0.03, relief: [
      { L: [[70, 27], [74, 36]], w: 1.4, h: 0.8, groove: true }, { e: [75, 24, 3, 3], h: 1 }, { e: [77.6, 40, 3, 2.4], h: 0.8 },
    ] },
    { pts: PIG_NF, root: [-26, -2, -38, 14], lift: 7, out: 1, fade: true, sink: 0.03, relief: [
      { e: [-47.6, 20.6, 4.6, 3.6], h: 1.2 }, { L: [[-47, 24], [-45.4, 32]], w: 1.2, h: 0.7, groove: true }, { e: [-45, 34, 3, 2.4], h: 0.8 },
    ] },
    { pts: PIG_HEAD, root: [-41, -26, -54, -17], lift: 9, out: 1, sink: 0.05, relief: [
      { e: [-55, -1, 9, 7], h: 2.4 }, // ほおの たるみ
      { e: [-64, -14, 8, 6], h: 1.2 },
      { L: [[-47, 6], [-45, -4], [-47, -13]], w: 3, h: 0.9, groove: true },
      { e: [-63, -28.6, 5, 2.2, 0.1], h: 1 }, // まゆ
      { e: [-64, -23.4, 3.2, 2.2], h: -1 }, { e: [-78, -25.4, 2, 2], h: -0.6 },
      { e: [-91, -5, 9, 6, 0.1], h: 2.2 }, // はなづら
      { L: [[-76, -20], [-79, -11], [-78, -2]], w: 3.4, h: 1, groove: true }, // はなづらの うしろの くびれ
      { L: [[-91.6, -13], [-89.6, -8.4], [-89.4, -3]], w: 1, h: 1, groove: true }, { L: [[-88, -14.4], [-86, -9.6]], w: 1, h: 0.7, groove: true }, { L: [[-84.6, -16.4], [-82.6, -11.6]], w: 1, h: 0.6, groove: true }, // はなの 上の しわ
      { L: [[-95, 4], [-87, 4.4], [-79.4, 3], [-73.6, -0.6]], w: 1, h: 1.5, groove: true }, // 口
      { e: [-72.6, -2.6, 3, 2.6], h: 0.8 }, // 口の はしの ふくらみ
      { L: [[-59, -21], [-61.4, -18.6], [-66, -18.6]], w: 1, h: 0.7, groove: true }, // 目の 下の ふくろ
    ] },
    { pts: PIG_EARS.near, root: [-46, -35, -52, -55], lift: 6, out: 1, fade: true, k: 0.5, sink: 0.05, relief: [
      { e: [-49, -51, 6.4, 12, 0.35], h: -3.4 }, // 耳の くぼみ
      { L: [[-52, -38], [-51, -50], [-45, -61]], w: 1.8, h: 1.1, groove: true }, { L: [[-46, -36], [-43, -48], [-39.6, -60]], w: 1.8, h: 1, groove: true },
      { L: [[-60, -48], [-57.6, -56], [-49, -63.4]], w: 2, h: 1, side: 1 },
    ] },
  ],
  relief: [
    { e: [-22, -12, 13, 17, 0.2], h: 3 }, // かた
    { e: [58, -14, 15, 17], h: 3.4 }, // ハムの まるみ
    { e: [18, -6, 22, 15], h: 1.8 },
    { L: [[-8, -34], [-5, -14], [-10, 6]], w: 8, h: 1.2, groove: true },
    { L: [[35, 14], [37, 2], [41, -10], [49, -24]], w: 5, h: 1.7, groove: true }, // わきばらの ひだ
    { L: [[-34, -34], [-31, -18], [-33, -2]], w: 3, h: 1.4, groove: true }, { L: [[-27, -36], [-25, -22], [-26, -8]], w: 3, h: 0.7, groove: true }, // くびの しわ
    { L: [[73, -18], [74, -4], [70, 8]], w: 3, h: 0.9, groove: true },
  ],
  paint: [
    { e: [-48.6, -54, 7.6, 11, 0.35], c: [224, 122, 110], a: 0.74, soft: 0.95 },
    { on: 0, L: [[-36, -40], [0, -46], [36, -45], [64, -35]], w: 8, c: [245, 203, 193], a: 0.6, soft: 0.95 },
    { on: 0, L: [[-20, 14], [14, 14], [40, 9]], w: 8, c: [226, 160, 146], a: 0.6, soft: 0.95 },
    { on: 0, L: [[-44, -14], [-38, 4], [-28, 14]], w: 7, c: [204, 128, 116], a: 0.5, soft: 0.95 }, // あたまの うしろの かげ
    { on: 1, e: [60, -10, 14, 12], c: [242, 196, 182], a: 0.5, soft: 0.95 },
    ...pigLegPaint(PIG_J.nh, 1), ...pigLegPaint(PIG_J.nf, 2),
    // かわいた 土ぼこり（おなかの 下と ももの うしろに うすく）
    { on: 0, e: [-6, 9, 14, 4, 0.05], c: [202, 158, 134], a: 0.3, soft: 0.95 }, { on: 0, e: [27, 6, 9, 4, -0.2], c: [204, 160, 136], a: 0.28, soft: 0.95 }, { on: 1, e: [68, 8, 6, 9, -0.2], c: [206, 158, 134], a: 0.34, soft: 0.95 },
    { on: 0, e: [-18, 2, 6, 5], c: [208, 164, 140], a: 0.25, soft: 0.95 },
    { on: 3, e: [-56, 0, 9, 8], c: [232, 158, 148], a: 0.5, soft: 0.95 },
    { on: 3, e: [-95, -5, 10, 10], c: ROSE, a: 0.7, soft: 0.95 },
    { on: 3, e: [-64, -23.4, 4, 2.8], c: [206, 130, 122], a: 0.55, soft: 0.95 },
    { on: 3, e: [-62, -38, 9, 5], c: [242, 200, 186], a: 0.5, soft: 0.95 },
    { on: 3, L: [[-80, 7], [-68, 10.6], [-56, 10.6]], w: 3, c: [214, 148, 134], a: 0.5, soft: 0.95 },
  ],
});
const PIG_LEGS2 = () => relief({
  base: PIG_FF,
  step: 1.05,
  row: 0.7,
  tol: 3.4,
  color: [214, 150, 138],
  cool: [1, 0.84, 0.82],
  dim: 0.84,
  over: [{ pts: PIG_FH, lift: 0, out: 1 }],
  paint: [
    { L: [[-24, 4], [-12, 18]], w: 13, c: [150, 86, 80], a: 0.75, soft: 0.95 }, { L: [[34, 2], [54, 14]], w: 14, c: [150, 86, 80], a: 0.75, soft: 0.95 },
    ...pigLegPaint(PIG_J.ff, 0), ...pigLegPaint(PIG_J.fh, 1),
  ],
});
const PIG_FLOW = flowOf([[-86, -10, 0.2], [-70, -36, -0.4], [-62, -10, 0.4], [-50, 4, 0.9], [-40, -38, 0.1], [0, -44, 0.1], [20, -10, 0.35], [-20, -6, 0.9], [60, -36, 0.5], [72, -10, 1.3], [50, 4, 1], [72, 30, 1.5], [-42, 28, 1.6], [10, 12, 0.2]]);
// ひづめ: 先の とがった つめが 2つ ならび、うしろの 高い ところに 小さな つめが 2つ
function pigHoof(ctx, J, flat, far) {
  const [p0, p1] = [J[2], J[3]];
  const a = flat ? 0 : 1.9 - Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  const at = (list) => place(list, p1[0], p1[1], a);
  const tone = far ? ['#a87e6e', '#7c5a4e', '#54392f'] : ['#dcb6a2', '#b58d7a', '#86614f'];
  const claw = (list, dim) => { const P = at(list); const [p, q] = at([[-6, 0], [5, 5]]); shape(ctx, P, lgrad(ctx, p[0], p[1], q[0], q[1], dim ? tone.slice(1).concat('#3c2821') : tone), 'rgba(70,40,34,0.75)', 0.4); return P; };
  claw([[3.2, -7.4], [5.4, -7], [6.4, -4], [5, -2.6], [3.2, -4]], true);
  claw([[-4.9, -0.8], [-1.4, -1.9], [-0.6, 1], [-1.6, 4], [-3, 6.4], [-7.4, 6.5, 1], [-6.6, 2.6]], true);
  const P = claw([[-1.6, -1.5], [2, -1.9], [4.9, -0.8], [5.3, 2.6], [5, 6.6, 1], [-3.4, 6.6, 1], [-2.6, 2.6]], false);
  within(ctx, P, () => { for (const v of [0.8, 2.8, 4.6]) stroke(ctx, at([[-4, v + 0.4], [1, v], [6, v + 0.2]]), 'rgba(80,46,38,0.2)', 0.35); });
  claw([[5.4, -6.6], [7.2, -6], [7.9, -3.2], [6.4, -1.6], [4.9, -3]], false);
}
export const pig = {
  group: 'pig', level: 1, similar: ['boar', 'hippo', 'tapir'],
  box: [-105, -69, 99, 57],
  draw(ctx) {
    const body = once('pig', PIG_SKIN);
    const legs = once('pigLegs2', PIG_LEGS2);
    const far = once('pigEar2', pigEarFar);
    shape(ctx, ell(20, 53, 66, 2.6, 40), 'rgba(70,58,44,0.14)');
    pigHoof(ctx, PIG_J.ff, true, true);
    pigHoof(ctx, PIG_J.fh, true, true);
    paintRelief(ctx, legs);
    pigTail(ctx);
    paintRelief(ctx, far);
    pigEarTrim(ctx, far, 0, PIG_EARS.far, [[[-69, -43], [-74, -51], [-80, -60]], [[-72, -48], [-76, -50], [-80, -52]]], [-68, -38], 2331, (x, y) => (y > -44 ? 0 : 1));
    pigHoof(ctx, PIG_J.nh, true, false);
    pigHoof(ctx, PIG_J.nf, false, false);
    // おちち（おなかの 下に ならぶ 小さな つぶ）
    for (const [x, y, k] of [[4, 16.4, 1], [13, 16.2, 1], [22, 14.6, 0.9], [31, 12.6, 0.8]]) shape(ctx, [[x - 1.5 * k, y - 1.6], [x + 1.5 * k, y - 1.8], [x + 0.9 * k, y + 1.1 * k], [x - 0.1, y + 1.8 * k], [x - 1 * k, y + 1.1 * k]], lgrad(ctx, x, y - 1.4, x, y + 1.8, ['#c98478', '#dc9488', '#b46a62']));
    paintRelief(ctx, body);
    drawHairs(ctx, once('pigHair', () => hairs(body, 7000, 2301, PIG_FLOW, { len: 3, light: 0.3, dark: 0.1 })), 0.16, 0.5);
    drawHairs(ctx, once('pigFringe', () => fringe(body, 700, 2302, PIG_FLOW, { len: 1.5, out: 0.25, keep: (x, y) => (y > 30 || (x < -56 && y > -40) ? 0 : 1) })), 0.16, 0.6);
    // みみの 前の つけね: みぞが くらく なりすぎて よごれに 見えるので、ひふの 色を うすく かさねる
    ctx.fillStyle = rgrad(ctx, -60, -38.4, 4.6, ['rgba(244,204,194,0.85)', 'rgba(244,204,194,0.55)', 'rgba(240,194,184,0)']);
    ctx.fillRect(-64.6, -43, 9.2, 9.2);
    pigFace(ctx);
    pigEarTrim(ctx, body, 4, PIG_EARS.near, [[[-51.6, -47], [-50, -53], [-46, -59], [-40, -66]], [[-51, -46], [-55, -52], [-57, -57]], [[-49, -53], [-43, -56], [-38, -61]]], [-47, -34], 2332, (x, y) => (y > -46 ? 0 : 1));
  },
};
// まきまきの しっぽ: 1まわり 半の わ。うしろの ほうを さきに、手前に かさなる ほうを あとに 描く
function pigTail(ctx) {
  const L = [[74, -24.6], [81, -27.4], [87.6, -31.4], [89, -37.6], [84.6, -41.2], [80.4, -38.2], [81.4, -32.6], [87.6, -30], [94, -32.4], [96.6, -38]];
  const S = snake(L, [6.4, 4.8, 3.9, 3.5, 3.3, 3.1, 2.8, 2.4, 1.8, 0.7], 60);
  const part = (a, b) => S.outline.slice(a, b).concat(S.outline.slice(120 - b, 120 - a));
  for (const [a, b] of [[30, 60], [0, 34]]) {
    const P = part(a, b);
    shape(ctx, P, lgrad(ctx, 84, -44, 86, -24, ['#eeb5a8', '#dc978a', '#b66e66']), 'rgba(140,74,68,0.6)', 0.4);
    within(ctx, P, () => stroke(ctx, S.c.slice(a, b).map(([x, y]) => [x - 0.5, y - 0.8]), 'rgba(255,230,220,0.4)', 0.8));
  }
  const r = seeded(2340);
  locks(ctx, Array.from({ length: 26 }, () => { const [x, y] = S.c[20 + Math.floor(r() * 39)]; return [x, y, -1.2 + (r() - 0.5) * 2.4, 1.3 + r(), 0.3, 0.3]; }), 'rgba(226,176,158,0.8)');
}
const pigEarFar = () => relief({
  base: PIG_EARS.far,
  step: 0.9,
  row: 0.66,
  k: 0.6,
  tol: 3,
  color: [220, 148, 138],
  cool: [1.04, 0.84, 0.82],
  dim: 0.92,
  relief: [{ e: [-74, -50, 4, 8, -0.5], h: -2.6 }, { L: [[-69, -42], [-74, -51], [-79, -59]], w: 2, h: 1, groove: true }],
  paint: [{ e: [-74, -50, 5, 9, -0.5], c: [208, 108, 100], a: 0.75, soft: 0.95 }],
});
// みみの ほそい けっかんと、ふちの みじかい 毛
function pigEarTrim(ctx, R, form, P, veins, c, seed, keep) {
  within(ctx, P, () => { for (const L of veins) { stroke(ctx, L, 'rgba(176,70,70,0.1)', 1); stroke(ctx, L, 'rgba(170,64,66,0.16)', 0.35); } });
  const flow = (x, y) => Math.atan2(y - c[1], x - c[0]);
  drawHairs(ctx, once(`pigE${seed}`, () => fringe(R, 240, seed, flow, { form, len: 1.3, out: 0.1, keep })), 0.14, 0.55);
}
// 顔: まるく 平らな はなの 板と、その うしろの しわ、上がった 口の はし、うすい まつげの 小さな 目
function pigFace(ctx) {
  const r = seeded(2350);
  const D = ell(-98, -4.2, 5.6, 8.6, 30, 0.14);
  shape(ctx, D, lgrad(ctx, -103, -11, -94, 4, ['#f3beb2', '#e39b90', '#c97e75']), 'rgba(140,72,66,0.55)', 0.45);
  within(ctx, D, () => {
    ctx.fillStyle = rgrad(ctx, -99.6, -8.6, 5, ['rgba(255,240,234,0.65)', 'rgba(255,240,234,0.2)', 'rgba(255,240,234,0)']);
    ctx.fillRect(-106, -14, 14, 12);
    stroke(ctx, ell(-98, -4.2, 4.8, 7.8, 24, 0.14), 'rgba(170,92,84,0.22)', 0.9); // ふちの 低い うね
    for (let q = 0; q < 90; q++) disc(ctx, -104 + r() * 12, -13 + r() * 18, 0.1 + r() * 0.16, r() < 0.5 ? 'rgba(255,236,230,0.3)' : 'rgba(130,62,58,0.24)');
    for (const [x, y, a] of [[-100.5, -4.4, 0.2], [-95.9, -3.8, -0.06]]) {
      shape(ctx, ell(x + 0.2, y + 0.2, 1.75, 2.9, 20, a), 'rgba(160,82,76,0.5)');
      shape(ctx, ell(x, y, 1.25, 2.3, 20, a), lgrad(ctx, x, y - 2.4, x, y + 2.4, ['#3c1716', '#5a2624', '#8a4642']));
      stroke(ctx, [[x - 0.9, y + 2.3], [x + 0.3, y + 2.9], [x + 1.3, y + 1.9]], 'rgba(255,226,218,0.55)', 0.35);
    }
  });
  stroke(ctx, [[-94.4, 4], [-90.4, 4.9], [-86, 4.7], [-81, 3.6], [-77.4, 2], [-75.4, 0.2]], 'rgba(120,54,52,0.75)', 0.5);
  stroke(ctx, [[-88, 5.8], [-83, 5.6], [-78.4, 3.8]], 'rgba(255,232,224,0.35)', 0.6);
  for (const [x, y, q, tilt, flip] of [[-64, -23.2, 1.7, 0.2, 1], [-76.8, -24.8, 1.35, -0.24, -1]]) {
    beastEye(ctx, x, y, q, tilt, { iris: '#5a3a26', lid: '#7c443c', under: 'rgba(246,206,196,0.5)', flip, open: 0.92 });
    // うすい 色の まつげ（ほそく みじかく。くっきり 描くと おけしょうした 人の 目に 見える）
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const t = k / 7; const X = x + (t * 2.3 - 1.3) * q * flip; const Y = y - Math.sin(0.5 + t * 2.1) * q * 0.66; ctx.moveTo(X, Y); ctx.lineTo(X + (t - 0.9) * 1.1 * flip, Y + 0.5 + (r() - 0.5) * 0.3); }
    ctx.strokeStyle = 'rgba(250,226,206,0.75)';
    ctx.lineWidth = 0.13;
    ctx.stroke();
    within(ctx, PIG_HEAD, () => { for (const [o, a] of [[1.5, 0.2], [2.1, 0.12]]) stroke(ctx, [[x - 2 * q * flip, y - 0.1 * q], [x - 0.4 * q * flip, y - o * q], [x + 1.8 * q * flip, y - (o - 0.7) * q]], `rgba(160,86,80,${a})`, 0.6); });
  }
  // あごと はなづらの 短い かたい ひげ
  ctx.beginPath();
  for (let q = 0; q < 30; q++) { const [x, y] = [-92 + r() * 20, 5.6 + r() * 2.4]; const l = 1.2 + r() * 2.4; ctx.moveTo(x, y); ctx.lineTo(x - l * 0.5, y + l * 0.7); }
  ctx.strokeStyle = 'rgba(190,140,124,0.55)';
  ctx.lineWidth = 0.14;
  ctx.stroke();
}

export const SPECIES = { horse, pig };
export const MARK_POINTS = {
  horse: [[-60, -62, -1], [-10, -48, 1], [88, 4, 1], [-33, 57, -1]],
  pig: [[-98, -8, -1], [88, -37, 1], [54, -8, 1], [-38, 44, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
