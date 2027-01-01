// catalog/animal27.js — どうぶつの ずかん画: カラカル・フォッサ（v0.61.0 で 写真と くらべて はじめから 描きなおし）
// - まえの 絵は 2種とも「たるに 4本の 柱」で、ライオンの メスや 木の おもちゃに 見えた。写真で 比を はかり、りんかくを その 種類だけの 形で 作りなおした
// - しせいも なかまと かえる: カラカルは かた足を あげた しのび足で 顔を こちらへ、フォッサは ほそい 枝を あたまから おりて くる ところ
//   （どちらも 耳・しっぽ・足が 白い 地に ぬけて、クイズの かげでも わかる）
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
// 目: くろい ふちどりの 中に、ひとみの まわりの 色が 見える にくしょくの けものの 目。上まぶたの かげを 虹彩に おとし、白目は 描かない（まんがの 目に なる ため）
function wildEye(ctx, x, y, r, tilt, { iris, rim = '#1a100c', pupil = 0.5, open = 0.7, flip = 1, px = 0 } = {}) {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const P = (u, v) => [x + (u * c * flip - v * s) * r, y + (u * s * flip + v * c) * r];
  const slit = [P(-1.5, 0.5), P(-0.9, -open * 0.5), P(-0.1, -open), P(0.8, -open * 0.66), P(1.28, 0), P(0.8, open * 0.66), P(0, open * 0.95), P(-0.86, open * 0.78)];
  shape(ctx, slit, rim, rim, r * 0.42);
  within(ctx, slit, () => {
    const [ix, iy] = P(px, 0);
    disc(ctx, ix, iy, r * 1.06, rgrad(ctx, ix, iy + r * 0.35, r * 1.2, iris));
    disc(ctx, ix, iy - r * 0.04, r * pupil, '#080606');
    ctx.fillStyle = lgrad(ctx, ix, iy - r * 0.95, ix, iy + r * 0.2, ['rgba(10,5,2,0.85)', 'rgba(10,5,2,0.35)', 'rgba(10,5,2,0)']);
    ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    disc(ctx, ix - r * 0.34, iy - r * 0.34, r * 0.16, 'rgba(255,255,255,0.85)');
    disc(ctx, ix + r * 0.36, iy + r * 0.44, r * 0.18, 'rgba(210,220,235,0.3)');
  });
}

// ---------- カラカル ----------
// 写真（よこ向きの 1まいと、こちらを 見て 立つ 2まい）で はかった 比 → 絵:
//   かたの 高さ 1 に たいして こしの 高さ 1.14 → 1.10、むね〜しり 1.34〜1.5 → 1.46、どうの ふかさ 0.50 → 0.48、おなかから 下の あし 0.48 → 0.53、
//   顔の はば 0.28 → 0.29、みみ（ふさ こみ）0.20〜0.31 → 0.28、手くびの 太さ 0.12〜0.14 → 0.12、しっぽの 先は とび節の すこし 上。
//   顔は はば 1 に 高さ 0.9、目の はば 0.19、はなの はば 0.2、口の はしの くろい ところ 0.15。
// 「ライオンの メスのような かたまり」に 見えた ので、あしを どうの ふかさと 同じだけ 長く 出し、おなかを うしろへ むけて 引きあげた。
// こしが かたより 高いのが この 種類の とくちょう（ジャンプの ための 長い うしろあし）。
const CAR_BODY = [
  // くびの うしろ → かた（けんこうこつが すこし 出る）→ せなか → こし（いちばん 高い）→ しり
  [-73, -97], [-68, -109], [-56, -111], [-46, -106], [-36, -100.6], [-24, -99], [-12, -97.6], [3, -97.4], [14.2, -99.6], [26.2, -103.6], [42, -107], [56, -107], [68, -102], [76, -93], [79, -80], [78, -66],
  // うしろあし（うしろ）: ふくらはぎ → とび節 → 足
  [74.4, -54], [73.6, -45.6], [77, -38], [82.6, -31.6], [86.8, -27], [86.4, -21.6], [82.6, -13.6], [79.8, -7], [79.4, -2.4], [76.4, 0.5], [69, 1.3], [61.6, 1.2], [57.4, -1.2], [58.6, -5], [63.6, -8.8], [68.6, -14], [71.6, -20.4],
  // うしろあし（前）: すね → ひざ → わきばらの ひだ
  [70.6, -27], [65, -34], [57, -41.6], [49, -49.6], [42, -57], [36, -63],
  // おなか → ひじ → まえあし
  [27.1, -63.6], [17.6, -60], [8.1, -56.4], [-3.1, -53.4], [-11, -52], [-17, -52], [-21.2, -44], [-24.6, -33], [-26.2, -22.6], [-25.4, -13], [-22.8, -7], [-22, -1.6], [-26, 1.2], [-35, 1.5], [-42.6, 0.9], [-44.8, -2.4], [-42.4, -6.6], [-38.4, -10.6],
  [-37, -20], [-37.8, -31], [-40, -43], [-45.6, -52.6], [-53.6, -60], [-63, -69.6], [-71, -84],
];
const CAR_TAIL = snake([[64, -101], [77, -98], [86, -87], [89.6, -73], [90, -59], [93, -47], [99, -38.6]], [6, 9.6, 9.6, 9, 8.8, 8.4, 5], 34).outline;
const CAR_COAT = () => relief({
  base: CAR_BODY,
  step: 1.45,
  row: 0.75,
  tol: 3,
  color: [168, 113, 76],
  cool: [0.94, 0.86, 0.84],
  warm: [1.05, 1.02, 0.98],
  contrast: 0.74,
  over: [
    { pts: CAR_TAIL, root: [70, -100, 94, -89], lift: 6, out: 1, k: 1.3 },
  ],
  relief: [
    { e: [-28, -82, 9, 15, 0.3], h: 4 }, // けんこうこつ
    { e: [-27, -61, 8, 10, -0.2], h: 3 }, // うでの うしろの きんにく
    { e: [-36, -66, 5, 11, -0.1], h: 1.4 },
    { e: [-54, -78, 8, 13, 0.4], h: 2.4 }, // むね
    { L: [[-13, -90], [-10, -76], [-12, -62], [-17, -50]], w: 4.4, h: 3, groove: true }, // かたの うしろ
    { L: [[-46, -96], [-42, -82], [-42, -66]], w: 4, h: 1.8, groove: true }, // くびと かたの さかい
    { e: [8.8, -78, 20, 14], h: 2 }, // あばら
    { L: [[-0.3, -66], [1.3, -76], [4.5, -84]], w: 2.4, h: 0.5, groove: true }, { L: [[6.7, -62], [8.8, -73], [11.5, -82]], w: 2.4, h: 0.5, groove: true }, { L: [[12.8, -60], [15.5, -71], [18.3, -80]], w: 2.4, h: 0.45, groove: true },
    { L: [[36, -98], [31, -84], [33, -66]], w: 9, h: 2.4, groove: true }, // わきばら
    { e: [56, -76, 15, 22, 0.25], h: 5 }, { e: [50, -66, 8, 11, 0.5], h: 2 }, // ももの きんにく
    { L: [[68, -92], [66, -76], [68, -58]], w: 4, h: 1.6, groove: true },
    { e: [48, -56, 6, 6], h: 1.6 }, // ひざ
    { L: [[75, -38], [79.6, -28], [77.4, -14]], w: 1.6, h: 1.3, groove: true }, // けんの みぞ
    { L: [[-31, -46], [-32.6, -32], [-31, -16]], w: 1.6, h: 0.8, groove: true },
    { e: [-31, -15, 4, 4], h: 1 }, { e: [82.4, -27, 3.6, 3.6], h: 1.4 },
    { L: [[-9.6, -80], [-11.6, -68], [-14.4, -58], [-18, -50]], w: 1.5, h: 1.3, groove: true }, { L: [[36, -84], [36.4, -76], [38.6, -67], [42.6, -58]], w: 1.5, h: 1.3, groove: true }, // ひじの うしろと ももの 前の 細い ひだ
    // ゆび（1本ずつ まるく）
    { e: [-39.4, -2.2, 2.4, 2.4], h: 1.2 }, { e: [-34, -1.6, 2.6, 2.8], h: 1.4 }, { e: [-28.4, -2, 2.6, 2.8], h: 1.2 },
    { e: [61.4, -1.6, 2.4, 2.4], h: 1.2 }, { e: [67, -1.4, 2.6, 2.8], h: 1.4 }, { e: [72.6, -2, 2.6, 2.8], h: 1.2 },
  ],
  paint: [
    { L: [[-54, -109], [-30, -99], [-0.3, -97], [24.5, -102], [52, -107], [74, -98]], w: 9, c: [134, 80, 54], a: 0.6, soft: 0.95 }, // せなかは こい
    { on: 0, e: [7.4, -74, 22, 9, -0.1], c: [186, 128, 92], a: 0.5, soft: 0.95 },
    { on: 0, e: [-28, -74, 9, 14], c: [186, 126, 88], a: 0.4, soft: 0.95 },
    { e: [56, -76, 12, 18], c: [182, 120, 82], a: 0.45, soft: 0.95 },
    { on: 0, L: [[-68, -86], [-56, -68], [-46, -56]], w: [6, 7, 5], c: [244, 208, 164], low: 0.86, a: 0.8, soft: 0.95 }, // むね
    { on: 0, L: [[-16, -53], [3, -55.6], [16.9, -60.4], [30, -65]], w: [4, 6, 5.4, 1.6], c: [244, 210, 168], low: 0.86, a: 0.9, soft: 0.95 }, // おなか
    { L: [[-9.6, -80], [-12, -67], [-18.6, -49]], w: [0.4, 1.9, 1.2], c: [92, 50, 32], a: 0.5, soft: 0.95 }, { L: [[36, -84], [36.6, -75], [43, -58]], w: [0.4, 1.9, 1.2], c: [92, 50, 32], a: 0.5, soft: 0.95 },
    { on: 0, L: [[-43, -46], [-38, -28], [-38.6, -6]], w: 4, c: [222, 176, 134], a: 0.75, soft: 0.95 }, // うでの 前は うすい
    { L: [[-42, -1], [-24, -1]], w: 5, c: [224, 184, 146], a: 0.7, soft: 0.9 },
    { L: [[58, -1], [78, -2]], w: 5, c: [224, 184, 146], a: 0.7, soft: 0.9 },
    { L: [[46, -50], [62, -35], [71, -22], [66, -9]], w: 3.4, c: [224, 178, 138], a: 0.65, soft: 0.95 },
    { on: 1, L: [[72, -94], [81, -84], [85, -70]], w: 3, c: [120, 66, 42], a: 0.4, soft: 0.95 },
  ],
});
// おくの まえあし: 前へ のばして、そっと 地面に おろす ところ（しのび足）。4本が 柱に ならばない
const CAR_FORE2 = [[-62, -82, 1], [-67.6, -68], [-71, -56], [-76, -45], [-82, -35], [-86.4, -26.6], [-88.4, -20], [-92, -14.6], [-95, -9.6], [-95.4, -5.6], [-92, -3.4], [-86, -3.6], [-81.4, -6.4], [-78.6, -11], [-77, -17.6], [-74.4, -25], [-67.6, -35], [-58, -45], [-48, -54], [-40, -64], [-44, -80, 1]];
const CAR_HIND2 = [[26.2, -72, 1], [23.3, -60], [24, -50], [27.5, -41], [29.6, -33], [27.1, -25], [22, -17], [17.3, -11.4], [13.1, -8.8], [11.2, -5.4], [12.8, -3], [18.3, -2.4], [24.5, -3], [28.1, -7.6], [31.6, -15], [36.6, -22.6], [40.2, -29], [41, -35.4], [44.6, -43], [52, -51], [58, -62, 1]];
const carFar = (pts, relief1, paint) => relief({ base: pts, step: 1.4, row: 0.7, tol: 3, color: [160, 98, 64], cool: [0.96, 0.88, 0.86], dim: 0.82, relief: relief1, paint });
const CAR_FLOW = flowOf([[-58, -104, 0.3], [-30, -94, 0.3], [-0.3, -92, 0.05], [30, -100, -0.05], [68, -98, 0.7], [76, -74, 1.5], [-56, -76, 1], [-30, -76, 1.2], [-30, -50, 1.5], [-30, -20, 1.6], [-32, -2, 2.8], [-0.3, -70, 0.35], [16.9, -72, 0.25], [14.2, -58, 0.5], [44, -80, 0.8], [56, -60, 1.2], [60, -42, 0.9], [78, -24, 1.7], [68, -4, 2.8], [88, -84, 1], [90, -60, 1.6], [96, -42, 1]]);
// あし先: ゆびを 1本ずつ まるく（上が 明るい こぶ）、あいだは 下ほど ひろい くらい みぞ。線だけだと うわばきに 見えた
function toes(ctx, form, list, y, h, w, dark) {
  within(ctx, form, () => {
    for (const x of list) {
      const P = [[x - w * 0.5, y - h * 0.3], [x - w * 0.38, y - h * 0.8], [x + w * 0.06, y - h], [x + w * 0.46, y - h * 0.74], [x + w * 0.52, y - h * 0.26], [x + w * 0.3, y], [x - w * 0.3, y]];
      shape(ctx, P, rgrad(ctx, x - w * 0.1, y - h * 0.66, h * 0.9, dark ? ['rgba(196,136,98,0.55)', 'rgba(150,92,62,0.3)', 'rgba(60,30,20,0.35)'] : ['rgba(255,222,180,0.7)', 'rgba(232,178,130,0.35)', 'rgba(110,62,38,0.42)']));
    }
  });
  const gaps = list.slice(1).map((x, k) => [(x + list[k]) / 2 + 0.1, y - 0.1, -PI / 2 + 0.12, h * 0.86, 1.1, 0.7]);
  locks(ctx, gaps, dark ? 'rgba(38,18,12,0.75)' : 'rgba(66,32,20,0.75)');
}
// あたま（自分の めもり。あとで ちぢめて のせる）: 幅 62 に 高さ 56
const CAR_SKULL = [
  [-23, -17.6], [-13, -22.4], [-1, -24.2], [11, -23.4], [22.6, -19], [30.6, -11], [34.6, -1], [35.4, 8], [32, 17], [25, 24], [15, 28.4], [5, 32], [-4, 33.6], [-11.6, 32], [-17, 26.6], [-21, 19.4], [-25, 11], [-27.4, 2], [-27.6, -8],
];
const CAR_HEAD = () => relief({
  base: CAR_SKULL,
  step: 1.1,
  row: 0.7,
  tol: 2.4,
  color: [170, 119, 83],
  cool: [0.96, 0.89, 0.84],
  warm: [1.05, 1.01, 0.96],
  far: 4,
  relief: [
    { L: [[-5, -14], [-6.4, 0], [-7.4, 12]], w: 4.6, h: 2.6, groove: false }, { L: [[-7.4, 12], [-6.4, 0], [-5, -14]], w: 4.6, h: 2.6, groove: false }, // はなすじ
    { e: [-13.4, 18.6, 5.4, 6], h: 2.8 }, { e: [1, 18.6, 7.4, 6.6], h: 3.2 }, // ふくらんだ くちもと
    { e: [24, 6, 8, 10], h: 2.4 }, { e: [-24, 6, 4, 8], h: 1.4 }, // ほお
    { L: [[12, 8], [15.6, 16], [14, 25]], w: 3.4, h: 2, groove: true }, // くちもとと ほおの さかい
    { e: [-17.4, 0, 5, 4], h: -2 }, { e: [9.4, -1.4, 6.4, 4.6], h: -2.4 }, // 目の くぼみ
    { e: [-18, -7.6, 5, 2.4, -0.2], h: 1.8 }, { e: [10, -9.6, 7, 2.6, 0.15], h: 2 }, // まゆ
    { e: [-6, 28.6, 5, 3], h: 1.8 }, // あご
    { L: [[-4, -24], [-4.6, -12]], w: 3, h: 0.9, groove: true },
  ],
  paint: [
    { e: [2, -18, 24, 8], c: [140, 88, 62], a: 0.55, soft: 0.95 },
    { e: [25, 14, 10, 12], c: [198, 150, 112], a: 0.55, soft: 0.95 },
    { L: [[-6, -6], [-7, 8]], w: 3.4, c: [192, 124, 80], a: 0.7, soft: 0.9 },
    { L: [[-19, 21], [-14, 27.6], [-5, 31], [6, 29], [17, 24]], w: [4, 6, 6.4, 6, 3], c: [244, 230, 210], low: 0.84, a: 0.95, soft: 0.7 }, // あご・くちもとの 白
    { e: [-14.6, 18.6, 4.6, 5], c: [244, 234, 220], a: 0.9, soft: 0.7 }, { e: [2, 19, 8, 6], c: [244, 234, 220], a: 0.9, soft: 0.7 },
    { e: [-17.6, 4.6, 4.6, 2.8], c: [242, 228, 208], a: 0.85, soft: 0.8 }, { e: [10.4, 4.4, 7, 3.2, -0.1], c: [242, 228, 208], a: 0.85, soft: 0.8 }, // 目の 下の 白
    { e: [-11.6, -5.4, 1.8, 4.6, 0.1], c: [240, 224, 204], a: 0.8, soft: 0.8 }, { e: [1.4, -6.4, 2.2, 5, -0.1], c: [240, 224, 204], a: 0.75, soft: 0.8 }, // 目がしらの 上の 白
  ],
});
// みみの ふさ: 細い 長い 毛の たば。根もとは 立ち、先は そとへ たれる
function carTuft(ctx, x, y, a, seed, side) {
  const rnd = seeded(seed);
  const make = (n, l, w) => Array.from({ length: n }, () => { const q = (rnd() - 0.5); return [x + q * 2.4 - Math.cos(a) * 5 * rnd(), y + Math.abs(q) * 2 - Math.sin(a) * 5 * rnd(), a + q * 0.42, l * (0.55 + rnd() * 0.5), w, side * (5 + rnd() * 6)]; });
  locks(ctx, make(26, 24, 1.3), '#17110f');
  locks(ctx, make(12, 20, 0.5), 'rgba(96,86,82,0.6)');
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
    shape(ctx, hole, near ? lgrad(ctx, 20, -10, 30, -50, ['#4a3430', '#8a6c62', '#9c8880']) : lgrad(ctx, -24, -14, -40, -46, ['#8d7468', '#b7a498', '#8d7f78']));
    within(ctx, hole, () => {
      if (near) { ctx.fillStyle = rgrad(ctx, 26, -17, 13, ['rgba(30,16,14,0.85)', 'rgba(40,22,20,0.5)', 'rgba(60,40,36,0)']); ctx.fillRect(8, -34, 32, 32); }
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
  // ふちの 毛: 顔の りんかくを お面の ように 切らない。みみの つけねには あたまの 毛を かぶせる
  drawHairs(ctx, once('carRim', () => fringe(H, 620, 723, flowOf([[-12, -24, -1.9], [12, -24, -1.1], [34, -4, 0.2], [30, 20, 0.9], [4, 33, 1.5], [-16, 28, 2.2], [-27, 4, 2.9], [-25, -14, -2.6]]), { len: 1.7, out: 0.1 })), 0.3, 0.8);
  const root = once('carRoot', () => { const rnd = seeded(724); return Array.from({ length: 300 }, (_, q) => { const right = q % 5 > 1; const t = rnd(); const x = right ? mix(7, 35, t) : mix(-27, -9, t); const y = (right ? mix(-21, -7, t ** 1.5) : mix(-12, -21.6, t)) + rnd() * 3; return [x, y, (right ? mix(-1.3, -0.35, t) : mix(-2.7, -1.9, t)) + (rnd() - 0.5) * 0.5, 2.4 + rnd() * 4, 0.45, (rnd() - 0.5) * 1.4]; }); });
  locks(ctx, root.slice(0, 120), 'rgba(150,94,62,0.9)'); locks(ctx, root.slice(120, 210), 'rgba(104,62,42,0.8)'); locks(ctx, root.slice(210), 'rgba(206,154,112,0.8)');
  within(ctx, CAR_SKULL, () => {
    const F = flowOf([[-6, 12, -1.5], [-6, -8, -1.55], [-16, -10, -2.1], [8, -12, -1.1], [26, -10, -0.5], [28, 8, 0.3], [20, 20, 0.7], [-24, 4, 2.8], [-20, 18, 2.2], [2, 20, 0.7], [-14, 20, 2.3], [-5, 30, 1.5]]);
    drawHairs(ctx, once('carHeadHair', () => hairs(H, 3600, 721, F, { len: 2.4, light: 0.24, dark: 0.3 })), 0.3, 0.6);
    const rnd = seeded(722);
    const strands = (n, L, w0, w1, dir, len, c, w) => { // 線 L に そった 毛の たば（べた ぬりの 線に しない）
      const P = dense(L, 8, false);
      ctx.beginPath();
      for (let q = 0; q < n; q++) {
        const t = rnd();
        const [x, y] = P[Math.floor(t * (P.length - 1))];
        const o = (rnd() - 0.5) * mix(w0, w1, t) * Math.sin((0.05 + 0.9 * t) * PI) * 1.25; // 両はしを 細く
        const d = dir + (rnd() - 0.5) * 0.6;
        const l = len * (0.5 + rnd());
        ctx.moveTo(x + o, y);
        ctx.lineTo(x + o + Math.cos(d) * l, y + Math.sin(d) * l);
      }
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    const ink = 'rgba(28,17,13,0.66)';
    // 目の 上の くろい すじ（左右 1本ずつ、ひたいへ のぼる）・ひたいの まんなかの 細い すじ
    strands(210, [[-16.6, -5.4], [-15.4, -11], [-13.6, -17]], 3.6, 2, -1.3, 1.9, ink, 0.34);
    strands(260, [[7.4, -7.4], [7, -13], [5.4, -20]], 4.6, 2.6, -1.7, 2, ink, 0.36);
    strands(50, [[-5, -11], [-4.4, -20]], 1.6, 1.6, -1.55, 2.4, 'rgba(50,28,18,0.5)', 0.4);
    // 目がしらから はなの よこへ
    strands(210, [[-12.6, 1.6], [-11.8, 6], [-11.4, 11]], 1.8, 2, 1.6, 1.8, ink, 0.42);
    strands(270, [[2, 1.4], [0.6, 6], [-0.6, 11.4]], 2.2, 2.6, 1.8, 2, ink, 0.45);
    // 口もとの くろい はん（ひげの つけね）
    for (const [x, y, rx, ry, n] of [[7.6, 18.6, 5, 4.2, 230], [-18, 19, 2.6, 3.8, 110]]) {
      ctx.fillStyle = rgrad(ctx, x, y, rx, ['rgba(24,16,14,0.75)', 'rgba(24,16,14,0.5)', 'rgba(24,16,14,0)']);
      ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
      ctx.beginPath();
      for (let q = 0; q < n; q++) { const [a, r] = [rnd() * 6.283, Math.sqrt(rnd())]; const [u, v] = [x + Math.cos(a) * r * rx, y + Math.sin(a) * r * ry]; const d = F(u, v) + (rnd() - 0.5) * 0.5; ctx.moveTo(u, v); ctx.lineTo(u + Math.cos(d) * 1.7, v + Math.sin(d) * 1.7); }
      ctx.strokeStyle = 'rgba(22,15,13,0.75)';
      ctx.lineWidth = 0.45;
      ctx.stroke();
    }
    for (const [x, y] of [[1, 16.4], [3.6, 15.6], [2, 19.6], [4.6, 22], [-14.6, 16.6], [-14, 19.6]]) disc(ctx, x, y, 0.5, 'rgba(40,26,22,0.8)');
    // はな: くろ茶の 毛の ない ひふ
    const pad = [[-13, 11.6], [-10.6, 10.2], [-7, 9.8], [-3, 10], [-0.2, 11.4], [-0.6, 14], [-3.4, 16.4], [-6.2, 18.4], [-9.4, 16.6], [-12.6, 14]];
    shape(ctx, pad, lgrad(ctx, -7, 9.4, -6.6, 18.6, ['#6a524b', '#33241f', '#1d1412']), 'rgba(24,14,12,0.6)', 0.4);
    shape(ctx, [[-12.2, 13], [-10.6, 12.8], [-9.4, 14.6], [-10.4, 15.2]], '#080505');
    shape(ctx, [[-1, 12.8], [-2.8, 12.6], [-4.2, 14.6], [-3, 15.4]], '#080505');
    stroke(ctx, [[-10.4, 11], [-7, 10.6], [-3.4, 10.9]], 'rgba(255,240,232,0.35)', 0.7);
    // 口（はしを 下げる。わらい顔に しない）
    stroke(ctx, [[-6.4, 18.2], [-6.5, 21.6]], 'rgba(36,20,17,0.85)', 0.7);
    stroke(ctx, [[-17.6, 24.6], [-14, 24], [-10, 22.8], [-6.5, 21.6], [-1.6, 23.4], [4, 24.6], [10.6, 24.8], [14.6, 26.6]], 'rgba(36,20,17,0.85)', 0.75);
  });
  wildEye(ctx, -17.4, -0.8, 3.3, 0.2, { iris: ['#c4a95c', '#8d8444', '#40381c'], flip: -1, px: 0.12, open: 0.58, pupil: 0.44 });
  wildEye(ctx, 9.6, -2, 4.1, -0.24, { iris: ['#c4a95c', '#8d8444', '#40381c'], open: 0.6, pupil: 0.44, px: -0.05 });
  // ひげ
  for (const [x, y, dx, dy] of [[9, 18, 24, -3], [9.4, 19.6, 26, 3], [8, 21, 22, 9]]) stroke(ctx, [[x, y], [x + dx * 0.5, y + dy * 0.3], [x + dx, y + dy]], 'rgba(255,250,242,0.75)', 0.32);
  for (const [x, y, dx, dy] of [[-18.6, 18.4, -15, -2], [-18.8, 20, -16, 4], [-18, 21.6, -12, 9]]) stroke(ctx, [[x, y], [x + dx * 0.5, y + dy * 0.3], [x + dx, y + dy]], 'rgba(96,82,74,0.55)', 0.3);
}
const caracal = {
  group: 'cat', level: 3, similar: ['lynx', 'serval', 'puma'],
  box: [-99, -144, 104, 5],
  draw(ctx) {
    shape(ctx, ell(-4, -0.8, 84, 3, 44), 'rgba(70,58,44,0.14)');
    const [f2, h2, body] = [
      once('carF2', () => carFar(CAR_FORE2, [{ L: [[-50, -64], [-60, -48], [-74, -32]], w: 3, h: 0.6, groove: true }, { e: [-82, -22, 4, 4], h: 1.2 }, { e: [-92.4, -6.6, 2.4, 2.4], h: 1.1 }, { e: [-87.4, -6, 2.4, 2.6], h: 1.1 }], [{ L: [[-72, -52], [-85, -28], [-92, -8]], w: 3, c: [206, 160, 122], a: 0.6, soft: 0.95 }, { L: [[-52, -58], [-62, -42]], w: 5, c: [120, 70, 46], a: 0.5, soft: 0.95 }])),
      once('carH2', () => carFar(CAR_HIND2, [{ e: [37, -29, 3.6, 3.6], h: 1.2 }, { L: [[32, -46], [35, -32], [27.1, -16]], w: 1.8, h: 1, groove: true }, { e: [13.9, -5.4, 2.4, 2.2], h: 1 }, { e: [17.6, -5, 2.4, 2.4], h: 1 }], [{ e: [36, -56, 14, 9], c: [112, 64, 44], a: 0.75, soft: 0.95 }, { L: [[26.2, -46], [29, -32], [22.8, -16], [12.8, -6]], w: 3.4, c: [212, 168, 130], a: 0.6, soft: 0.95 }])),
      once('carB', CAR_COAT)];
    for (const [k, R, s] of [['carFH1', f2, 731], ['carFH2', h2, 732]]) {
      paintRelief(ctx, R);
      drawHairs(ctx, once(k, () => hairs(R, 1500, s, () => 1.7, { len: 1.8, light: 0.3, dark: 0.3 })), 0.16, 0.6);
      drawHairs(ctx, once(`${k}b`, () => hairs(R, 500, s + 5, () => 1.8, { len: 2.8, light: 0.3, dark: 0.3 })), 0.4, 0.3);
    }
    toes(ctx, CAR_FORE2, [-92.6, -88.4, -84.4], -3.8, 5.2, 4.3, true);
    toes(ctx, CAR_HIND2, [12.4, 16.4, 20.6], -2.8, 5, 4.2, true);
    paintRelief(ctx, body);
    drawHairs(ctx, once('carHair2', () => hairs(body, 2600, 704, CAR_FLOW, { len: 3.4, light: 0.26, dark: 0.3 })), 0.42, 0.3); // カードの 大きさでも 毛なみが 見える 太さの 毛
    drawHairs(ctx, once('carHair', () => hairs(body, 8000, 701, CAR_FLOW, { len: 2, light: 0.26, dark: 0.3 })), 0.16, 0.6);
    // おなかの 白い 毛: かげの 中でも 白さが のこる（はいいろに しずむと よごれに 見えた）。うすい はんてんを すこし
    const bel = once('carBelly', () => { const rnd = seeded(703); const P = dense([[-9, -53.4], [3, -55.4], [17, -60.4], [31, -64.4]], 12, false); return Array.from({ length: 420 }, () => { const t = rnd(); const [x, y] = P[Math.floor(t * (P.length - 1))]; const k = rnd() ** 1.6 * 8 * (0.5 + Math.sin(t * PI) * 0.6); return [x, y - k + 0.6, 0.35 - t * 0.5 + rnd() * 0.5, (1.8 + rnd() * 2) * (k < 2 ? 0.7 : 1), 0.34, (rnd() - 0.3) * 0.8]; }); });
    within(ctx, CAR_BODY, () => {
      locks(ctx, bel.slice(0, 260), 'rgba(214,176,140,0.3)');
      locks(ctx, bel.slice(260, 360), 'rgba(255,244,228,0.24)');
      for (const [x, y, q] of [[-8, -54, 0.9], [-1, -56.4, 0.8], [6, -55, 1], [12, -60, 0.8], [18, -61, 0.9], [1, -60, 0.6], [24, -64, 0.7]]) disc(ctx, x, y, q * 1.3, rgrad(ctx, x, y, q * 1.3, ['rgba(140,84,54,0.4)', 'rgba(140,84,54,0)']));
      locks(ctx, bel.slice(360), 'rgba(150,104,76,0.35)');
    });
    drawHairs(ctx, once('carFringe', () => fringe(body, 520, 702, CAR_FLOW, { len: 1.8, out: 0.25, keep: (x, y) => (y > -44 ? 0.3 : 0.6) })), 0.24, 0.75);
    toes(ctx, CAR_BODY, [-41.2, -36, -30.6, -25.8], 1.3, 6.2, 5.2, false);
    toes(ctx, CAR_BODY, [59.8, 64.6, 69.8, 74.8], 1.2, 5.8, 5, false);
    within(ctx, CAR_BODY, () => { // あたまの おとす かげ（くびから うかせない）
      ctx.fillStyle = rgrad(ctx, -60, -96, 21, ['rgba(70,40,26,0.6)', 'rgba(70,40,26,0.42)', 'rgba(70,40,26,0)']);
      ctx.fillRect(-84, -120, 46, 48);
    });
    ctx.save();
    ctx.translate(-65, -104);
    ctx.scale(0.45, 0.45);
    carHead(ctx);
    ctx.restore();
  },
};

// ---------- フォッサ ----------
// 写真（よこ向き・こちらを 見る 4まい・枝の 上）で はかった 比 → 絵:
//   かたの 高さ 1 に たいして どうの 長さ 2.1 → 2.3（おりる ときは からだが のびる）、どうの ふかさ 0.64 → 0.60、顔の はば 0.40 → 0.43・高さ 0.49 → 0.54、手くび 0.20 → 0.22、
//   しっぽは あたまと どうを あわせた 長さの 0.9 → 0.87、根もと 0.22・先 0.17（さいごまで ほとんど 細く ならない）。
//   みみは 顔の はばの 0.36 で まるく、目の はばは 0.16、はなは 0.28 と 大きい。うしろあしは 足の うらを 半分 つけて 立つ（足の 長さ 0.42）。
// ほそい 枝を あたまから おりて くる ところ: この 動物の いちばんの とくいわざで、ピューマ・マングース・イタチの どれとも かげが ちがう。
const FOS_BODY = [
  // くび → かた → せなか（S字に うねる）→ こし → しっぽの つけね
  [-67, -11], [-57, -16], [-46, -17.4], [-34, -18.6], [-21, -19], [-8, -21], [6, -25.6], [18, -32], [29, -38], [40, -41], [50, -38.6], [56.4, -31], [56.4, -22],
  // うしろあし: うしろの ふち → かかと → 枝に つけた 足
  [52.4, -14.6], [46.6, -9.6], [43.6, -5.6], [44.8, -0.4], [44, 4.6], [40, 7.6], [33, 9.4], [26, 11.6], [20, 13.2], [15.6, 12.8], [14.6, 9.6], [18, 6.4], [24, 3], [28, -1],
  // すね → ひざ
  [27, -5], [22, -9], [17, -12],
  // おなか
  [9, -6.4], [-2, 0], [-13, 6.4], [-21, 11],
  // まえあし
  [-25, 14], [-27.4, 18.6], [-32.4, 23], [-36.6, 27], [-38.6, 31], [-42, 34.4], [-48, 36.6], [-53, 37], [-54.4, 34], [-51.4, 30.4], [-47.8, 26.4], [-46, 21.6], [-46.4, 17],
  // むね
  [-51, 15], [-59, 13.6], [-68, 9.6], [-73, 0],
];
const FOS_TAIL = snake([[46, -34], [57, -39], [68, -47.6], [80, -56.4], [92, -59], [102, -53], [107.4, -41], [108.6, -27], [108, -14], [109.4, -4], [113, 4.6]], [9, 12.4, 11, 10.2, 9.6, 9.4, 9.2, 9, 9, 8.6, 5.4], 60).outline;
const FOS_COAT = () => relief({
  base: FOS_BODY,
  step: 1.1,
  row: 0.6,
  tol: 2.8,
  color: [130, 90, 68],
  cool: [0.9, 0.84, 0.88],
  warm: [1.06, 1, 0.92],
  contrast: 0.76,
  over: [{ pts: FOS_TAIL, root: [46, -35, 62, -42], lift: 5, out: 1, k: 1.3 }],
  relief: [
    { e: [-37, -3, 8, 12, 0.25], h: 3.2 }, { e: [-34, 12, 7, 7, 0.3], h: 2 }, // かた・うで
    { L: [[-24, -13], [-21, -3], [-23, 7]], w: 4, h: 2, groove: true },
    { L: [[-51, -15], [-51, -4], [-47, 8]], w: 3.4, h: 1.6, groove: true }, // くびと かた
    { e: [-3, -13, 16, 8, -0.15], h: 1.8 },
    { e: [39, -24, 12, 15, 0.5], h: 4.4 }, { e: [27, -12, 8, 7, 0.3], h: 2.2 }, // もも・ひざ
    { L: [[18, -30], [14, -20], [16, -12]], w: 5, h: 2, groove: true },
    { L: [[-20, -12], [-19.6, 0], [-23.4, 13]], w: 1.4, h: 1.2, groove: true }, { L: [[20, -28], [16.6, -20], [19, -11]], w: 1.4, h: 1.2, groove: true },
    { L: [[46, -14], [40, -5], [36, 2]], w: 1.8, h: 1, groove: true },
  ],
  paint: [
    { L: [[-20, -12], [-19.6, 0], [-23.4, 13]], w: [0.4, 1.7, 1.1], c: [62, 36, 32], a: 0.5, soft: 0.95 }, { L: [[20, -28], [16.6, -20], [19, -11]], w: [0.4, 1.7, 1.1], c: [62, 36, 32], a: 0.5, soft: 0.95 },
    { L: [[-60, -14], [-36, -17], [-8, -20], [18, -31], [40, -40], [56, -32]], w: 8.4, c: [88, 62, 60], a: 0.72, soft: 0.95 }, // せなかは むらさきがかった こげ茶
    { e: [-36, -2, 8, 10], c: [154, 104, 72], a: 0.55, soft: 0.95 }, { e: [38, -22, 11, 12], c: [160, 106, 70], a: 0.55, soft: 0.95 }, { e: [0, -12, 16, 5, -0.2], c: [150, 104, 78], a: 0.45, soft: 0.95 },
    { on: 0, L: [[-67, 1], [-55, 10], [-46, 15]], w: 4, c: [196, 140, 92], a: 0.7, soft: 0.95 },
    { on: 0, L: [[-23, 9], [-8, 2.4], [8, -7]], w: 4, c: [186, 134, 92], low: 0.56, a: 0.75, soft: 0.95 }, // おなかは うすい 黄ちゃ
  ],
});
const FOS_FLOW = flowOf([[-60, -18, 0.1], [-30, -20, 0.1], [0, -20, -0.15], [30, -34, -0.4], [52, -32, 0.8], [-36, 0, 1.5], [-40, 20, 2], [0, -6, -0.2], [36, -16, 1.2], [24, 0, 2.2], [20, 10, 2.7], [60, -42, -0.7], [82, -58, -0.6], [104, -56, 0.9], [106, -34, 2], [92, -26, 3.1]]);
// えだの まんなかの 線（左下 → 右上）。足は みんな この 上に のる
const FOS_BRANCH = [[-100, 45.6], [-80, 43.4], [-56, 40], [-30, 32.6], [-4, 21.6], [22, 15.4], [48, 8], [68, -1.6], [88, -9]];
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
  shape(ctx, S, lgrad(ctx, -6, 17, 1, 28, ['#b09c84', '#8d7860', '#54433a']));
  within(ctx, S, () => {
    for (const P of [-3.4]) stroke(ctx, FOS_BRANCH.map(([x, y]) => [x + 1, y - P]), 'rgba(44,32,28,0.4)', 2.6); // 下がわの かげ
    stroke(ctx, FOS_BRANCH.map(([x, y]) => [x, y - 2.2]), 'rgba(224,208,184,0.3)', 1.6);
    for (const [q, c, w] of [[0, 'rgba(50,36,28,0.42)', 0.24], [1, 'rgba(220,204,180,0.3)', 0.24]]) { ctx.beginPath(); for (const P of lines[q]) P.forEach(([x, y], k) => ctx[k ? 'lineTo' : 'moveTo'](x, y)); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
    for (const [x, y, q] of spots) shape(ctx, ell(x, y, q * 1.5, q * 0.7, 9, -0.3), 'rgba(176,186,160,0.35)');
    // からだの おとす かげ
    for (const [x, y, q] of [[-42, 36, 12], [24, 14, 12], [-84, 44, 8], [50, 8, 7], [-10, 24, 14]]) { ctx.fillStyle = rgrad(ctx, x, y, q, ['rgba(30,20,16,0.42)', 'rgba(30,20,16,0)']); ctx.fillRect(x - q, y - q, q * 2, q * 2); }
  });
  for (const [x, y, q] of [[-99, 45.5, 2.3], [88.4, -9.2, 2.9]]) shape(ctx, ell(x, y, q * 0.55, q, 14, -0.25), '#a8937a', 'rgba(70,52,40,0.7)', 0.4); // おれ口
}
const FOS_FORE2 = [[-60, -8, 1], [-65, 5], [-69, 13], [-75, 20], [-81, 26], [-86, 30], [-92, 35], [-94.6, 39], [-92, 41.6], [-85, 41], [-78, 38.6], [-73.6, 34], [-70, 27], [-64, 22], [-56, 18], [-48, 14], [-44, -2, 1]];
const FOS_HIND2 = [[40, -28, 1], [50, -20], [56, -14], [61.6, -10], [63.8, -5.4], [60.4, -1.2], [54, 1.6], [47.6, 4], [43, 5], [41.6, 1.4], [44.4, -2], [48, -6], [46, -12], [38, -16], [32, -20, 1]];
const fosFar = (pts, relief1, paint) => relief({ base: pts, step: 1.3, row: 0.6, tol: 2.6, color: [112, 72, 56], cool: [0.9, 0.84, 0.88], dim: 0.82, relief: relief1, paint });
// あたま（自分の めもり。あとで ちぢめて のせる）: イヌの ような みじかい はなづら・大きい はな・まるい みみ
const FOS_SKULL = [
  [-16, -29], [-5, -32.4], [8, -30.6], [19, -24], [26, -12], [28.4, 1], [26, 13], [19.6, 22], [11, 29], [4, 35], [-4, 39], [-12.4, 39.8], [-19.6, 37], [-24.4, 31], [-26.6, 22], [-28.4, 11], [-29.6, -2], [-28, -15], [-23.4, -24],
];
const FOS_HEAD = () => relief({
  base: FOS_SKULL,
  step: 1.1,
  row: 0.7,
  tol: 2.4,
  color: [128, 90, 70],
  cool: [0.9, 0.86, 0.9],
  warm: [1.06, 1.01, 0.95],
  far: 4,
  relief: [
    { L: [[-5, -20], [-10, 0], [-13, 20]], w: 6, h: 2.2 }, { L: [[-13, 20], [-10, 0], [-5, -20]], w: 6, h: 2.2 }, // はなすじ
    { e: [-13, 29, 12, 8], h: 3.4 }, // はなづら
    { e: [20, 8, 7, 9], h: 2 },
    { e: [7.6, 1, 7, 5.4], h: -2.6 }, { e: [-22, -1, 5, 5], h: -2.2 }, // 目の くぼみ
    { e: [9, -8, 7.6, 3, 0.2], h: 2 }, { e: [-21, -9.6, 5, 2.6, -0.2], h: 1.8 }, // まゆ
    { L: [[4, 12], [3, 21], [0, 29]], w: 3.4, h: 1.5, groove: true },
  ],
  paint: [
    { e: [-2, -22, 24, 9], c: [104, 70, 58], a: 0.6, soft: 0.95 },
    { L: [[-6, -12], [-11, 8], [-13, 24]], w: 7, c: [106, 84, 78], a: 0.7, soft: 0.95 }, // はなすじは はいちゃ
    { e: [20, 10, 9, 12], c: [162, 108, 72], a: 0.7, soft: 0.95 }, // ほおは 赤茶
    { e: [9, -9, 7, 2.6, 0.2], c: [170, 126, 98], a: 0.6, soft: 0.95 }, { e: [-21, -10.4, 4.6, 2.4, -0.2], c: [166, 122, 96], a: 0.6, soft: 0.95 }, // まゆの うすい 毛
    { L: [[-25, 28], [-20, 35], [-11, 38], [-1, 35], [7, 29]], w: [3, 4.4, 5, 4.4, 3], c: [186, 158, 138], a: 0.8, soft: 0.95 }, // くちびる・あご
    { e: [7.6, 1, 8.6, 6.6], c: [66, 44, 38], a: 0.6, soft: 0.9 }, { e: [-22.4, -1, 6.4, 6], c: [66, 44, 38], a: 0.6, soft: 0.9 },
  ],
});
const FOS_EARR = [[10, -25], [13.6, -35], [20.6, -43.6], [29.6, -46.4], [37, -42], [39.4, -33], [36.6, -23], [30.6, -14], [24, -9]];
const FOS_EARL = [[-12, -27], [-14, -35.6], [-20, -43], [-28, -45], [-34.4, -40.6], [-36.4, -32], [-33.6, -23], [-27, -13]];
function fosEar(ctx, out, hole, pit, seed, near) {
  const s = near ? 1 : -1;
  shape(ctx, out, rgrad(ctx, pit[0], pit[1], 34, near ? ['#6e4636', '#94644c', '#a5785c'] : ['#5e3c30', '#7c5240', '#8d644e'])); // ふちの 線は ひかない（下の 毛で ふちを 作る）
  within(ctx, out, () => {
    shape(ctx, hole, rgrad(ctx, pit[0], pit[1], 26, ['#2a1714', '#5a3530', '#96655a', '#b08374']));
    const rnd = seeded(seed);
    const brush = (n, make, c, w) => { ctx.beginPath(); for (let q = 0; q < n; q++) { const [x, y, d, l] = make(rnd(), rnd(), rnd()); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l); } ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
    // 前の ふちから うちがわへ かぶさる 毛、ふちの みじかい 毛
    brush(150, (u, v, w) => [pit[0] - s * (9 - v * 6), pit[1] + 5 - u * 22, (near ? -0.9 : -2.24) + (w - 0.5) * 0.7, 3 + v * 5], 'rgba(206,162,128,0.55)', 0.4);
    brush(90, (u, v, w) => [pit[0] - s * (8 - v * 8), pit[1] + 6 - u * 18, (near ? -0.9 : -2.24) + (w - 0.5) * 0.7, 3 + v * 4], 'rgba(58,32,26,0.5)', 0.4);
    const E = dense(out, 8);
    brush(420, (u, v, w) => { const [x, y] = E[Math.floor(u * E.length)]; return [x, y, Math.atan2(pit[1] - 6 - y, pit[0] - x) + (w - 0.5) * 1.6, 1.4 + v * 1.8]; }, near ? 'rgba(210,168,134,0.6)' : 'rgba(176,134,106,0.6)', 0.34);
  });
}
function fosHead(ctx) {
  const H = once('fosHead', FOS_HEAD);
  fosEar(ctx, FOS_EARL, [[-15, -25], [-17, -34.6], [-22, -40.6], [-28, -41.6], [-32, -38], [-33, -31], [-30, -22], [-26, -14]], [-23, -22], 811, false);
  fosEar(ctx, FOS_EARR, [[13, -24], [17, -34], [23, -41], [29.6, -43], [34.6, -39], [36, -32], [33, -23], [27, -12]], [24, -21], 812, true);
  paintRelief(ctx, H);
  drawHairs(ctx, once('fosRim', () => fringe(H, 560, 823, flowOf([[-12, -30, -2], [10, -30, -1], [28, -4, 0.3], [22, 20, 1.1], [0, 38, 1.9], [-22, 34, 2.4], [-29, 4, 2.6], [-26, -18, -2.7]]), { len: 1.5, out: 0.1 })), 0.3, 0.8);
  const root = once('fosRoot', () => { const rnd = seeded(824); return Array.from({ length: 240 }, (_, q) => { const right = q % 5 > 1; const t = rnd(); const x = right ? mix(9, 27, t) : mix(-27, -13, t); const y = (right ? mix(-28, -9, t ** 1.3) : mix(-15, -28, t)) + rnd() * 3; return [x, y, (right ? mix(-1.4, -0.5, t) : mix(-2.5, -1.8, t)) + (rnd() - 0.5) * 0.5, 2 + rnd() * 3.6, 0.42, (rnd() - 0.5) * 1.2]; }); });
  locks(ctx, root.slice(0, 110), 'rgba(112,76,58,0.9)'); locks(ctx, root.slice(110, 170), 'rgba(70,46,38,0.8)'); locks(ctx, root.slice(170), 'rgba(182,136,106,0.7)');
  within(ctx, FOS_SKULL, () => {
    const F = flowOf([[-12, 14, -1.4], [-8, -10, -1.5], [-22, -12, -2.1], [10, -14, -1], [24, -8, -0.3], [24, 12, 0.5], [10, 26, 0.9], [-26, 10, 2.6], [-22, 28, 2.1], [-4, 32, 1.2], [-12, 37, 1.7]]);
    drawHairs(ctx, once('fosHeadHair', () => hairs(H, 4200, 821, F, { len: 2, light: 0.34, dark: 0.34 })), 0.26, 0.6);
    const rnd = seeded(822);
    for (let q = 0; q < 26; q++) disc(ctx, mix(-1, 6, rnd()), mix(25, 31, rnd()), 0.34, 'rgba(40,26,22,0.6)'); // ひげの つけね
    // はな: 毛の ない 大きい はいいろの ひふ
    const pad = [[-22.6, 24.4], [-20.6, 20.6], [-15.6, 18.6], [-9.6, 19], [-5, 21.6], [-4, 25.6], [-7, 29.6], [-12.6, 32], [-18.4, 31], [-21.8, 28]];
    shape(ctx, pad, lgrad(ctx, -14, 18, -12, 32, ['#8a7f82', '#4f474b', '#2a2427']), 'rgba(30,22,22,0.7)', 0.6);
    within(ctx, pad, () => {
      for (let q = 0; q < 120; q++) disc(ctx, mix(-23, -4, rnd()), mix(18, 32, rnd()), 0.2 + rnd() * 0.16, rnd() < 0.5 ? 'rgba(232,232,240,0.2)' : 'rgba(0,0,0,0.28)');
      stroke(ctx, [[-19, 20.6], [-14.6, 19.8], [-10, 20.2]], 'rgba(255,255,255,0.45)', 1);
      stroke(ctx, [[-14.4, 23.4], [-14, 28], [-13.6, 32]], 'rgba(14,10,12,0.75)', 0.7);
    });
    shape(ctx, [[-21.6, 25.4], [-20, 23.8], [-17.8, 24.8], [-17.6, 27], [-19, 27.8], [-20, 26.6]], '#080607');
    shape(ctx, [[-5.4, 25.4], [-7.4, 23.6], [-10.4, 24.6], [-11, 27], [-9.4, 28.2], [-8, 27]], '#080607');
    stroke(ctx, [[-13.4, 32], [-13.4, 33.8]], 'rgba(28,18,18,0.85)', 0.7);
    stroke(ctx, [[-22.6, 34], [-18, 34.4], [-13.4, 33.8], [-7, 34], [-1, 32], [3.6, 29.6]], 'rgba(28,18,18,0.8)', 0.75);
  });
  wildEye(ctx, 7.6, 1.2, 4.1, -0.12, { iris: ['#d19a48', '#a56c2c', '#4a2c14'], rim: '#171014', open: 0.9, pupil: 0.38 });
  wildEye(ctx, -22.2, -0.8, 3.5, 0.12, { iris: ['#d19a48', '#a56c2c', '#4a2c14'], rim: '#171014', open: 0.9, pupil: 0.38, flip: -1, px: 0.1 });
  for (const [x, y, dx, dy] of [[2, 27, 34, 2], [3, 28.6, 36, 10], [2, 30, 30, 18], [0, 31, 20, 22]]) stroke(ctx, [[x, y], [x + dx * 0.5, y + dy * 0.28], [x + dx, y + dy]], 'rgba(238,214,186,0.75)', 0.34);
  for (const [x, y, dx, dy] of [[-24, 27, -22, 0], [-24.4, 28.6, -24, 8], [-23.6, 30, -18, 15]]) stroke(ctx, [[x, y], [x + dx * 0.5, y + dy * 0.28], [x + dx, y + dy]], 'rgba(74,52,44,0.7)', 0.32);
}
// ゆび: はばの ひろい 足の 先に ゆびを 1本ずつ。つめは 半分 しまえる つくりなので、うすい 色の 先だけ みじかく 見せて 枝に かける
function fosToes(ctx, list, far) {
  for (const [x, y, a, l, w] of list) {
    const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
    shape(ctx, snake([[e[0] - Math.cos(a) * 1.2, e[1] - Math.sin(a) * 1.2 - 0.3], [e[0] + Math.cos(a - 0.3) * 1.2, e[1] + Math.sin(a - 0.3) * 1.2], [e[0] + Math.cos(a - 1) * 2.4, e[1] + Math.sin(a - 1) * 2.6]], [1.3, 1.1, 0.3], 8).outline, far ? '#8a7a68' : '#cdbda4', 'rgba(50,34,26,0.6)', 0.18);
    shape(ctx, snake([[x - Math.cos(a) * 2, y - Math.sin(a) * 2], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 - 0.3], e], [w * 0.7, w, w * 0.82], 10).outline, lgrad(ctx, x, y - w * 0.6, x + 1, y + w * 0.7, far ? ['#70483a', '#4c3029', '#33201c'] : ['#ab7350', '#885640', '#54342a']));
    stroke(ctx, [[x - Math.cos(a) * 1, y + w * 0.44], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + w * 0.46], [x + Math.cos(a) * l * 0.8, y + Math.sin(a) * l * 0.8 + w * 0.42]], 'rgba(34,18,14,0.5)', 0.28);
  }
}
// 足の こうの 毛を ゆびの 根もとに かぶせる（ゆびを あとから さした ように 見せない）
function fosInstep(ctx, x, y, a, wide, seed) {
  const rnd = seeded(seed);
  const list = Array.from({ length: 70 }, () => { const o = (rnd() - 0.5) * wide; return [x - Math.sin(a) * o + rnd() * 2.6, y + Math.cos(a) * o - rnd() * 1, a + (rnd() - 0.5) * 0.4, 1.8 + rnd() * 2, 0.36, (rnd() - 0.5) * 0.5]; });
  locks(ctx, list.slice(0, 44), 'rgba(150,100,70,0.5)');
  locks(ctx, list.slice(44), 'rgba(96,58,44,0.34)');
}
const fossa = {
  group: 'fossa', level: 3, similar: ['puma', 'civet', 'eurasianOtter'],
  box: [-103, -66, 115, 50],
  draw(ctx) {
    fosBranch(ctx);
    paintRelief(ctx, once('fosF2', () => fosFar(FOS_FORE2, [{ L: [[-58, 6], [-70, 22], [-80, 34]], w: 3, h: 0.8, groove: true }, { e: [-60, 6, 7, 7], h: 1.6 }], [{ e: [-54, 9, 12, 8], c: [66, 40, 36], a: 0.8, soft: 0.95 }, { L: [[-68, 14], [-82, 30], [-91, 37]], w: 3, c: [140, 94, 72], a: 0.5, soft: 0.95 }])));
    paintRelief(ctx, once('fosH2', () => fosFar(FOS_HIND2, [{ e: [58, -6, 3, 3], h: 1 }], [{ e: [46, -18, 10, 7], c: [62, 38, 34], a: 0.85, soft: 0.95 }])));
    for (const [k, v] of [['fosF2', 803], ['fosH2', 804]]) drawHairs(ctx, once(`${k}h`, () => hairs(kept[k], 1300, v, () => 2.3, { len: 1.6, light: 0.3, dark: 0.3 })), 0.14, 0.55);
    fosToes(ctx, [[-83, 37.4, 2.7, 4.4, 3.2], [-85.6, 36.6, 2.72, 5.4, 3.4], [-87.4, 35, 2.76, 5.2, 3.2]], true);
    fosToes(ctx, [[49, 1, 2.8, 4, 3], [47.4, 0, 2.84, 4.6, 3]], true);
    const body = once('fosB', FOS_COAT);
    paintRelief(ctx, body);
    // せなかには はいいろの さし毛（むらさきがかった つや）
    const grey = once('fosGrey', () => { const rnd = seeded(805); const P = dense([[-58, -12], [-36, -15], [-10, -17], [16, -27], [34, -36], [42, -37]], 10, false); return Array.from({ length: 560 }, () => { const [x, y] = P[Math.floor(rnd() * (P.length - 1))]; const [u, v] = [x + rnd() * 3, y + rnd() ** 1.5 * 13 - 2]; return [u, v, FOS_FLOW(u, v) + (rnd() - 0.5) * 0.4, 1.8 + rnd() * 2, 0.24, (rnd() - 0.5) * 0.6]; }).filter(([x, y]) => body.deep(x, y)); });
    drawHairs(ctx, once('fosHair2', () => hairs(body, 2600, 806, FOS_FLOW, { len: 3, light: 0.34, dark: 0.34 })), 0.38, 0.32); // カードの 大きさでも 毛なみが 見える 太さの 毛
    locks(ctx, grey, 'rgba(196,172,166,0.34)');
    drawHairs(ctx, once('fosHair', () => hairs(body, 8000, 801, FOS_FLOW, { len: 1.9, light: 0.3, dark: 0.3 })), 0.14, 0.6);
    drawHairs(ctx, once('fosFringe', () => fringe(body, 460, 802, FOS_FLOW, { len: 0.9, out: 0.05 })), 0.18, 0.7);
    fosToes(ctx, [[-44.6, 33.4, 2.72, 4.6, 3.6], [-46.6, 32.6, 2.74, 5.6, 3.8], [-48, 31, 2.78, 5.6, 3.6], [-48.8, 29.2, 2.86, 4.6, 3.2]], false);
    fosToes(ctx, [[22, 10.6, 2.8, 4.4, 3.4], [20, 10, 2.8, 5.4, 3.6], [18.6, 8.6, 2.86, 5.4, 3.4], [18.4, 7, 2.94, 4.2, 3]], false);
    fosInstep(ctx, -44.6, 30.6, 2.76, 7, 851);
    fosInstep(ctx, 23, 8, 2.84, 6, 852);
    ctx.save();
    ctx.translate(-71, -7);
    ctx.scale(0.4, 0.4);
    fosHead(ctx);
    ctx.restore();
  },
};

export const SPECIES = { caracal, fossa };
export const MARK_POINTS = {
  caracal: [[-85, -126, -1], [14, -84, 1], [77, -36, 1], [-72, -109, -1]],
  fossa: [[97, -57, 1], [38, -24, 1], [-82, -21, -1], [41, 5, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
