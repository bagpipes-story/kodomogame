// catalog/animal29.js — どうぶつの ずかん画: オコジョ・ニホンイタチ（v0.61.0 で 写真と くらべて はじめから 描きなおした 2種）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - 2種とも 細い くだの ような どうと みじかい あしで、色だけ かえると 見わけが つかない。オコジョは まっすぐ 立ち、
//   イタチは むねを 低く して 前へ のびる 横すがた、と しせいから 分ける
// - 顔は まるい 黒い 目だけで 見せる。まぶた・まゆの 線を 足すと 人の 顔に なるので、まぶたは かげだけに する
// - 写真は 比・もよう・色を たしかめる ためだけに 使い、りんかくは なぞって いない
// - からだを ふくらませて 光を あてる 部品（relief など）は animal21.js と 同じ 考え。あちらは 外へ 出して いないので、
//   ここに 写して「白い 毛の ふち（rim）」と「かげの 下限（floor）」「日なたの 上限（top）」を 足した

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
        const q = Math.min(at, 0.9999) * (W.length - 1); // ちょうど 1の ところで ひとつ 前の 太さへ とばない ように
        const w = Array.isArray(W) ? mix(W[Math.floor(q)], W[Math.floor(q) + 1], q % 1) : W;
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
      if (o.top && shade[c] > o.top * 0.7) shade[c] = o.top * (1 - 0.3 * Math.exp(-(shade[c] / o.top - 0.7) / 0.3)); // 白い 毛の 日なたを まっ白に とばさない（まるみが 消えて せとものに 見える）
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
// 近い 色は 1つの 束に まとめて 1回で ひく。束の 色は 丸めた 数では なく さいしょの 1本の 本当の 色（丸めた 数だと 白い 毛に みどりや ももいろが まじる）
function bundle(sets, c, pts) {
  const k = ((c[0] >> 4) << 16) | ((c[1] >> 4) << 8) | (c[2] >> 4);
  let b = sets.get(k);
  if (!b) sets.set(k, b = [c.map((v) => Math.round(Math.min(255, v))).join(','), []]);
  b[1].push(...pts);
}
// 毛: 1本ずつ その 場所の 色を すこし 明るく・暗く して 描く（同じ 色を まとめて 1回で ひくので 数千本でも はやい）
// tint: 毛の 色を あとから かえる（白い 毛の 灰青と クリーム、うなじで まざる 2色の 毛）。
// join: この 部分（もも など）は からだと ひとつづきと みなす。さかいで 毛を とめると、毛の ない すじが おびの ように 見える
function hairs(R, n, seed, flow, { len = 3, light = 0.16, dark = 0.2, where = null, area = R.area, tint = null, join = 0 } = {}) {
  const layer = (x, y) => { const q = R.lay(x, y); return q === join ? 0 : q; };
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
    if (!R.deep(ex, ey) || layer(ex, ey) !== layer(x, y)) continue;
    if (!R.at(x, y)) continue;
    const f = c > 0.5 ? 1 + light * (c - 0.3) * 1.6 : 1 - dark * (0.7 - c) * 1.6;
    const bend = (a - 0.5) * L * 0.3;
    let col = R.rgb.map((v) => v * f);
    if (tint) col = tint(col, f, b, x, y);
    bundle(sets, col, [x, y, (x + ex) / 2 - (ey - y) / L * bend, (y + ey) / 2 + (ex - x) / L * bend, ex, ey]);
  }
  return [...sets.values()];
}
// ふちの 毛: りんかくの 少し 内がわから、毛なみの むきで 外へ すこしだけ 出す（はさみで 切った ような ふちに しない）
function fringe(R, n, seed, flow, { len = 2, form = 0, keep = () => 1, out = 0.5, inset = 0.9 } = {}) { // inset: 毛の 根もとの ふかさ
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
    const [x, y] = [mix(a[0], b[0], t) - nx * inset, mix(a[1], b[1], t) - ny * inset];
    const L = len * (0.5 + rnd() * 0.9) * keep(x, y);
    if (L < 0.3 || !R.at(x - nx * 0.8, y - ny * 0.8)) continue;
    const d = flow(x, y) + (rnd() - 0.5) * 0.5;
    const [ux, uy] = [Math.cos(d) + nx * out, Math.sin(d) + ny * out];
    const f = 0.78 + rnd() * 0.3;
    bundle(sets, R.rgb.map((v) => v * f), [x, y, x + ux * L * 0.5, y + uy * L * 0.5, x + ux * L - nx * L * 0.12, y + uy * L - ny * L * 0.12]);
  }
  return [...sets.values()];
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
// イタチの なかまの 目: 黒く まるい 玉の 上を、うわまぶたが すこし かくす。まんまるの 玉を そのまま 置くと ぬいぐるみの ボタンに 見える。
// 白目・まゆ・目がしらの 線は 描かない（人の 目に 見えて しまう）。まぶたは 玉の 上へ おちる やわらかい かげで 見せ、ひかりは 小さく 1つだけ
function beadEye(ctx, H, u, v, r, side, { lid = '#171011', soft = '110,98,110', a = 0.3, sx = 1 } = {}) {
  const P = (p, q) => H(u + p * r * sx * side, v + q * r);
  const [x, y] = P(0, 0);
  const R = Math.hypot(P(0, 1)[0] - x, P(0, 1)[1] - y);
  puffOf(ctx, x, y, R * 2, soft, a);
  const o = [P(-1, 0.12), P(-0.8, -0.42), P(-0.1, -0.72), P(0.66, -0.56), P(1, 0.04), P(0.72, 0.7), P(-0.02, 0.96), P(-0.76, 0.74)];
  shape(ctx, o, rgrad(ctx, x - R * 0.05, y + R * 0.45, R * 1.15, ['#4a3730', '#211716', '#0a0709']), lid, R * 0.14);
  within(ctx, o, () => stroke(ctx, [P(-1.05, 0.02), P(-0.74, -0.5), P(-0.06, -0.76), P(0.7, -0.6), P(1.05, -0.04)], 'rgba(6,4,5,0.55)', R * 0.5)); // うわまぶたの かげ
  disc(ctx, x - R * 0.3, y - R * 0.2, R * 0.13, 'rgba(255,255,255,0.85)');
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
// ゆび: 根もとは 足の 毛の 中、先は まるい。[x, y, むき, 長さ, 太さ ]。ふちは 下がわだけ くらく（ぜんぶ 囲むと ソーセージに 見える）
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
// 写真（立って いる もの 5まい）で はかった 比 → この 絵: せの 高さ ÷ みみを 入れた 頭の はば 4.0〜4.6 → 4.1、
//   くびの 太さ ÷ 頭の はば 0.6〜0.85 → 0.7（ほおの 下で いちど 細く する。同じ 太さだと 1本の まくらに 見える）、むね 0.9〜1.1 → 0.95、こしの くびれ 0.9〜1.05 → 0.9、
//   しりと もも ÷ くびれ 1.2〜1.3 → 1.25（ここだけ まるく ふくらませる）、ももの 高さ ÷ せの 高さ 0.22〜0.3 → 0.3、後ろ足の うら ÷ せの 高さ 0.16〜0.2 → 0.2、
//   うで（ひじから ゆび先）÷ 頭の はば 0.7〜0.8 → 0.8、目の 大きさ 0.10〜0.13 → 0.105、はなの はば 0.16 → 0.16、しっぽの くろい ところは 先の 3〜4わり。
// 立って まわりを 見る しせい: せなかは くび・こしで へこみ、かた・しりで ふくらむ ゆるい S字。まげた ももと 長く ひらたい 足の うらに おもさが のる。
//   うでは 2本とも むねの 前で ひじを まげ、手くびから 先を だらりと 下げる。しっぽは せぼねの つづきとして 地面に ねかせる。
// 白い 紙に 白い 毛なので、線で かこまず、右下の 青い かげ・むねの クリーム色・ふちの うすい 青（rim）で 形を 出す。
const SH = headAt(-9, -158, 22, 0.03);
const STOAT_TAIL = snake([[36, -11], [50, -7], [64, -5.4], [76, -5.4], [87, -7.2], [97.4, -10.4], [106.6, -14.4]], [18, 12.4, 10.6, 10.6, 11.6, 10.8, 7, 2], 11);
const STOAT_BODY = [
  // 口の 下 → むこうの ほお → むこうの みみ → ひたい → 手前の みみ → ほお
  SH(-0.69, 0.9), SH(-0.78, 0.7), SH(-0.88, 0.48), SH(-0.93, 0.22), SH(-0.91, -0.06), SH(-1.0, -0.28), SH(-1.03, -0.56), SH(-0.86, -0.8), SH(-0.62, -0.75), SH(-0.44, -0.68),
  SH(-0.16, -0.73), SH(0.15, -0.74), SH(0.42, -0.69), SH(0.6, -0.78), SH(0.87, -0.83), SH(1.06, -0.6), SH(1.03, -0.26), SH(0.92, 0), SH(0.94, 0.3), SH(0.88, 0.6), SH(0.79, 0.88),
  // くびの うしろ → かた → こしの くびれ → まるい しり（S字に うねらせる。まっすぐだと まくらに 見える）
  [6.6, -131], [8, -122], [12.8, -111], [16.6, -99], [17.8, -87], [18.2, -75], [20, -63.6], [25, -52.6], [31.2, -41], [34.8, -29], [36.8, -18.4],
  // しっぽ: せぼねの つづきとして、しりの りんかくから そのまま のばす（べつの 形を うしろに おくと さしこんだ ように 見える）
  ...STOAT_TAIL.up.slice(1), [108.8, -15.4], ...STOAT_TAIL.down.slice(1).reverse(),
  // また → おなか → むね → のど
  [22, -1.6], [6, -3], [-2, -14], [-9.4, -28], [-13.4, -42], [-16, -54], [-19.4, -65], [-23, -76], [-26.6, -87], [-28.8, -98], [-28.6, -109], [-26.2, -120], [-24.2, -131],
];
const STOAT_LEG = [[-9, -42.6], [-4.6, -49.6], [2, -55.4], [11, -56], [20, -48.4], [28.6, -38], [33, -26.6], [32, -13.6], [25.6, -3.6], [17, 0.6], [2, 1.2], [-14, 1.2], [-25, 0.8], [-29, -1.4], [-26.4, -4.8], [-17, -7.2], [-9.2, -9.8], [-9, -13.6], [-13.6, -19], [-16, -26], [-13.4, -34.6]];
const STOAT_LEG2 = [[-12, -46], [2, -40], [6, -14], [-2, -4], [-18, -2], [-32, -1.8], [-41, -2.2], [-43.4, -4.8], [-39, -7.8], [-29.4, -9.8], [-22, -12.6], [-20.6, -16.6], [-23.6, -21.8], [-25.4, -28], [-23.8, -35.4], [-18.8, -42]];
const STOAT_ARM = snake([[2.4, -116], [7.4, -104], [7.6, -93], [-1, -85.6], [-11.4, -81], [-17, -72]], [10, 15.4, 16.4, 13, 10.4, 9.2, 7], 22).outline;
const STOAT_ARM2 = snake([[-17.6, -109], [-24, -101], [-31.6, -94.6], [-39.4, -89], [-43, -79]], [10, 14, 12.6, 10.4, 9.6, 8], 20).outline;
const STOAT_FLOW = flowOf([
  [-18.5, -150, 0.6, 0.6], [-0.1, -158, 0.5, 0.6], [-9.6, -168, -0.5, 0.6], [1, -140, 1.2], [-20, -130, 1.6], [3, -122, 1.3], [-18.4, -112, 1.55], [-20, -96, 1.5], [14, -96, 1.4], [-9, -66, 1.25], [14, -70, 1.3], [-4, -48, 1.3],
  [22, -50, 1.15], [33, -34, 1.35], [10, -34, 1.9], [-8, -34, 1.9], [26, -14, 1.9], [0, -16, 1.9], [2, -4, 2.9], [44, -12, 0.5], [60, -6, 0.05], [80, -6, -0.1], [100, -11, -0.4], [7, -106, 1.5], [3.5, -90, 2.3], [-10, -82, 2.5], [-29, -98, 2.3], [-40, -86, 1.9],
]);
const SNOW = { rim: { c: [176, 188, 210], a: 0.6, h: 5 }, color: [255, 254, 251], cool: [0.93, 0.965, 1.045], warm: [1, 0.997, 0.985], contrast: 0.74, ao: 0.036, dim: 0.985, floor: 0.75, top: 1.03 };
const STOAT_COAT = () => relief({
  ...SNOW,
  base: STOAT_BODY,
  step: 1.2,
  row: 0.6,
  tol: 1.8,
  over: [
    { pts: STOAT_LEG, root: [7, -60, 0, -41], lift: 9, out: 1, sink: 0.06, relief: [
      { e: [2, -30, 11, 12, 0.3], h: 2.6 }, { L: [[21, -8], [4, -8], [-9, -8.6]], w: 2, h: 0.9, groove: true }, { e: [27, -8, 4, 5], h: 1 },
    ] },
    { pts: STOAT_ARM, root: [3, -118, 6.6, -95], lift: 21, sink: 0.3, relief: [{ e: [8, -96, 6, 8], h: 1.6 }, { e: [-16, -75, 4, 4.6], h: 0.8 }] },
    { pts: STOAT_ARM2, root: [-16, -113, -27, -98], lift: 13, out: 1, sink: 0.3, relief: [{ e: [-29, -97, 5, 6], h: 1.2 }, { e: [-42, -83, 4, 4.6], h: 0.8 }] },
  ],
  relief: [
    { e: [...SH(-0.3, 0.44), 7.4, 6.6], h: 6 }, // はなづら
    { e: [...SH(-0.28, 0.1), 3.4, 7], h: 0.9 }, // はなすじ
    { e: [...SH(0.5, 0.34), 7, 7], h: 1.4 }, // ほお
    { e: [...SH(0.16, 0.04), 4.6, 4.4], h: -2.4 }, { e: [...SH(-0.62, 0.04), 3.6, 4], h: -2.2 }, // 目の くぼみ
    { L: [SH(-0.9, 0.62), SH(-0.5, 0.96), SH(0.1, 1.02), SH(0.66, 0.86), SH(0.98, 0.5)], w: 6, h: 3.4, groove: true }, // あごの 下の かげ
    { e: [-11.7, -106, 11, 13], h: 2.4 }, // むね
    { L: [[-10.6, -128], [-12.4, -112], [-14.2, -96]], w: 3.4, h: 0.6, groove: true },
    { L: [[-10, -72], [-2, -62], [6, -60]], w: 6, h: 0.9, groove: true }, // わきばら
  ],
  paint: [
    { on: 0, L: [[-16.6, -128], [-17.4, -106], [-15, -84], [-10.4, -66], [-8, -52]], w: [6, 9, 9, 8, 6], c: [255, 248, 231], a: 0.6, soft: 0.95 }, // むねと おなかは すこし クリーム色（冬毛でも 黄みが のこる）
    { on: 0, L: [[12, -84], [1, -78], [-9, -73]], w: [1, 3, 3], c: [214, 219, 232], a: 0.5, soft: 0.95 }, { on: 0, L: [[-12, -101], [-22, -92], [-27, -84]], w: 3.2, c: [214, 219, 233], a: 0.4, soft: 0.95 }, // うでが むねと どうに おとす かげ
    { on: 1, e: [16, -34, 14, 17], c: [252, 246, 230], a: 0.5, soft: 0.95 },
    { on: 0, L: [[-15, -28], [-12.6, -36.4], [-8.4, -44.4]], w: [3, 3.4, 2.4], c: [198, 208, 229], a: 0.6, soft: 1 }, { L: [[-14.6, -33], [-12.4, -40], [-8.4, -47], [-2.6, -53.4], [4, -58.4]], w: [2.6, 3.2, 3.2, 2.6, 0.8], c: [204, 212, 231], a: 0.6, soft: 1 }, { on: 1, L: [[-8, -10.6], [4, -9.4], [18, -9]], w: [1.6, 2.2, 1], c: [212, 217, 230], a: 0.55, soft: 1 }, // まげた ももの まえの かげ: おなかの がわだけ 青く しずめて、ももを まるく うかせる
    { on: 0, L: [[82, -6], [89, -7.6], [97.4, -10.4], [109, -15.6]], w: [6, 9, 9, 8], c: [34, 31, 36], a: 1, soft: 0.3 }, // しっぽの 先の 3わりだけ くろい
    { on: 3, L: [[-33, -94], [-40, -88], [-43.6, -78]], w: 8, c: [236, 240, 249], a: 0.7, soft: 0.95 }, // むこうの うでは うすい 青の かげだけ
  ],
});
const snowFar = (base, paint = [], more = {}) => relief({ ...SNOW, base, step: 1.3, row: 0.8, color: [246, 247, 250], dim: 0.96, rim: { c: [170, 181, 203], a: 0.45, h: 2.6 }, paint, ...more });
// 白い 毛は 日なたで 灰青と クリームの 細い 毛、かげで 明るい 毛が 見える（ぜんぶ 同じ 白だと やきものに 見える）
const snowTint = (c, f, b) => (c[0] < 190 ? c.map((v) => v * (f > 1 ? 1.22 : 0.8)) : f > 1 ? [255, 254, 250] : b > 0.5 ? [c[0] * 0.955, c[1] * 0.975, c[2] * 1.03] : [c[0] * 1, c[1] * 0.965, c[2] * 0.9]);
const faceFlow = (P) => flowOf([[...P(-0.3, 0.5), 0.9], [...P(-0.3, 0), -1.5], [...P(0.1, -0.5), -1.1], [...P(-0.6, -0.4), -2], [...P(0.5, 0.2), 0.2], [...P(0.4, 0.6), 0.8], [...P(-0.75, 0.3), 2.4], [...P(0.7, -0.2), -0.5]]);
// 冬の 手足: 毛が ゆびの さきまで かぶさり、ゆびは 浅い みぞで 分かれる だけ。うすももの ゆび先と 小さな つめが 少し 見える
function furToes(ctx, seed, list, far = false) {
  const [no, hi, lo] = far ? ['rgba(234,238,247,0)', '#e9edf5', '#e3e6ef'] : ['rgba(246,246,246,0)', '#f6f5f4', '#efedee']; // 根もとは すきとおらせて 手の こうの 毛に とける
  for (const [x, y, a, l, w] of list) {
    const [co, si] = [Math.cos(a), Math.sin(a)];
    const e = [x + co * l, y + si * l];
    claws(ctx, [[e[0] - co * 0.4, e[1] - si * 0.4, a, 1.3, w * 0.24]], '#9c8680');
    const o = snake([[x, y], [x + Math.cos(a - 0.15) * l * 0.55, y + Math.sin(a - 0.15) * l * 0.55], e], [w, w, w * 0.96, w * 0.62], 10);
    shape(ctx, o.outline, lgrad(ctx, x, y, ...e, [no, hi, lo, lo, '#e8d8d4']));
    stroke(ctx, (co < 0 ? o.up : o.down).slice(4), 'rgba(140,138,160,0.4)', 0.26);
  }
  for (const [c, n, lw] of [['rgba(255,254,251,0.85)', 9, 0.2], ['rgba(164,166,186,0.4)', 4, 0.13]]) {
    strands(ctx, seed + n, list.length * n, (u, v, w) => { const t = list[(u * list.length) | 0]; const d = t[2]; const q = (v - 0.15) * t[3] * 0.75; const s = ((w * 7.3) % 1 - 0.5) * t[4]; return [t[0] + Math.cos(d) * q - Math.sin(d) * s, t[1] + Math.sin(d) * q + Math.cos(d) * s, d + (w - 0.5) * 0.5, 1 + w * 1.1]; }, c, lw);
  }
}
function stoatFace(ctx, near) {
  const P = SH;
  onCoat(ctx, near, () => {
    // 白い 顔を かげで 起こす: 横の 面・はなすじの わき・あごの 下（平らな お面に しない）
    for (const [u, v, r, a] of [[0.72, 0.42, 9, 0.12], [0.02, 0.24, 4.6, 0.22], [-0.58, 0.24, 2.8, 0.2], [0.18, -0.16, 4, 0.1], [0.5, -0.5, 4, 0.12], [-0.62, -0.5, 3.4, 0.12]]) puffOf(ctx, ...P(u, v), r, '122,134,164', a);
    puffOf(ctx, ...P(-0.3, 0.5), 5.4, '255,255,255', 0.35); // ふくらんだ 口もと
  });
  drawHairs(ctx, once('stoatHeadHair', () => hairs(near, 4200, 606, faceFlow(P), { len: 1.7, light: 0.06, dark: 0.13, tint: snowTint, area: [-32.1, -178, 12, -136] })), 0.16, 0.55);
  onCoat(ctx, near, () => {
    weaselEar(ctx, P, [[0.58, -0.34], [0.62, -0.6], [0.76, -0.73], [0.92, -0.6], [0.93, -0.34], [0.78, -0.14]], 32, ['#b9a0a2', '#cdb7b6', '#f4efee'], 'rgba(255,255,255,0.6)', 1);
    weaselEar(ctx, P, [[-0.68, -0.34], [-0.68, -0.58], [-0.8, -0.68], [-0.93, -0.56], [-0.93, -0.32], [-0.82, -0.18]], 31, ['#b39da2', '#c4b0b3', '#eeecef'], 'rgba(250,250,255,0.6)', -1);
  });
  beadEye(ctx, SH, 0.18, 0.02, 0.105, 1);
  beadEye(ctx, SH, -0.61, 0.02, 0.1, -1, { sx: 0.86 });
  weaselNose(ctx, P, -0.31, 0.42, ['#8a6864', '#664645', '#3c2829']);
  // 口: 短く 下がりぎみ（わらい顔に しない）
  stroke(ctx, [P(-0.31, 0.54), P(-0.31, 0.6)], 'rgba(120,98,104,0.6)', 0.34);
  stroke(ctx, [P(-0.48, 0.625), P(-0.41, 0.625), P(-0.31, 0.6), P(-0.2, 0.63), P(-0.11, 0.64)], 'rgba(120,104,114,0.4)', 0.36);
  // ひげ: 長さも むきも ばらばら。ほおから はみ出す
  for (const [u, v, a, b, c] of [[-0.1, 0.42, 1.12, 0.3, -0.08], [-0.08, 0.46, 1.2, 0.56, -0.1], [-0.1, 0.5, 1.0, 0.84, -0.08], [-0.14, 0.53, 0.62, 0.98, -0.02], [-0.06, 0.4, 0.86, 0.12, -0.06], [-0.5, 0.42, -1.2, 0.26, -0.07], [-0.5, 0.46, -1.3, 0.52, -0.08], [-0.5, 0.5, -1.1, 0.78, -0.06]]) {
    stroke(ctx, [P(u, v), P((u + a) / 2, (v + b) / 2 + c), P(a, b)], 'rgba(126,126,142,0.5)', 0.18);
  }
}
export const stoat = {
  group: 'weasel', level: 2, similar: ['eurasianOtter', 'arcticFox', 'badger'],
  box: [-50, -180, 112, 6],
  draw(ctx) {
    const near = once('stoat', STOAT_COAT);
    const leg = once('stoatLeg', () => snowFar(STOAT_LEG2));
    shape(ctx, ell(28, 1, 78, 3, 40), 'rgba(84,104,140,0.13)');
    furToes(ctx, 624, [[-35, -6, 3.1, 7, 2.6], [-34.4, -2.9, 3.12, 7.4, 2.5], [-35.6, -4.4, 3.1, 8.2, 2.8]], true);
    paintRelief(ctx, leg);
    drawHairs(ctx, once('stoatLegHair', () => hairs(leg, 900, 613, () => 2.5, { len: 2.2, light: 0.1, dark: 0.13, tint: snowTint }).concat(fringe(leg, 200, 616, () => 2.5, { len: 1.3, out: 0.3 }))), 0.22, 0.6);
    paintRelief(ctx, near);
    drawHairs(ctx, once('stoatHair', () => hairs(near, 18000, 601, STOAT_FLOW, { join: 1, len: 2.5, light: 0.1, dark: 0.15, tint: snowTint, where: (x, y) => (y < -142 ? 0 : 1) })), 0.18, 0.6);
    // しっぽの 先: 黒い 毛は ふちの うすい 青（rim）が かぶると はい色に 見えるので、こい 毛を もう 1かい かさねる
    drawHairs(ctx, once('stoatTip', () => hairs(near, 1100, 615, STOAT_FLOW, { len: 4, tint: (c, f) => (c[0] < 165 ? [34 * f, 31 * f, 37 * f] : c), area: [74, -24, 112, 2] })), 0.42, 0.6);
    drawHairs(ctx, once('stoatFringe', () => [0, 2, 3].flatMap((form) => fringe(near, form ? 300 : 1300, 602 + form, STOAT_FLOW, { form, len: 1.6, out: 0.3, keep: (x, y) => (y < -142 ? 0.5 : x > 76 ? 1.6 : y > -4 ? 0 : x > 36 ? 1.3 : 1) }))), 0.24, 0.7);
    furToes(ctx, 627, [[-19.4, -74, 2.0, 6.4, 3], [-15.2, -73.4, 1.56, 6.6, 3], [-17.4, -73.6, 1.8, 7.8, 3.3]]);
    furToes(ctx, 628, [[-45, -82.6, 2.0, 5.8, 2.9], [-40.8, -82, 1.54, 6, 2.9], [-43, -82.2, 1.8, 7, 3.1]], true);
    furToes(ctx, 629, [[-19, -5, 3.2, 7, 2.8], [-20.4, -1.3, 3.12, 5.6, 2.6], [-19.4, -2.9, 3.12, 8.4, 3.1]]);
    stoatFace(ctx, near);
  },
};

// ---------- ニホンイタチ ----------
// 写真（道を わたる 横すがた・地面を かぎながら のびる もの・ふちで ふり返る もの・砂利道に 立つ もの）で はかった 比 → この 絵:
//   はな〜しり ÷ どうの 太さ 5.2〜5.5 → 5.6、しっぽ ÷ はな〜しり 0.41〜0.5 → 0.47、しっぽの いちばん 太い ところ ÷ どう 0.38〜0.5 → 0.43、
//   おなかの 下の あし ÷ どう 0.5〜0.6 → 0.6、くび ÷ どう 0.65〜0.7 → 0.7、はな先〜みみの うしろ ÷ どう 1.0〜1.1 → 1.15（顔が 小さい カードでも 読める ように すこしだけ 大きい）。
// 頭（はな先〜みみの うしろを 1と する。0 は はな先）: 目 0.40〜0.43 → 0.41、目の ところの 頭の 高さ 0.47〜0.52 → 0.5、みみの ところ 0.62〜0.7 → 0.66、
//   目の 半径 0.055〜0.06 → 0.056、みみの 高さ 0.25〜0.3 → 0.3。
// 顔は 横むき: 正面の まるい 顔に すると 目が 2つ 前に ならんで、サルや クマの 子に 見える。ひくい くさびの 頭と 前へ 出た 口さきは 横から いちばん よく わかる。
// しせい: むねを 低く して 前へ のび、くびを 立てて えものを うかがう。まっすぐな せなかで あたまを 前へ 出す テン・カワウソ・マングース、立つ オコジョと りんかくで わかれる。
// 色は こがねがかった 茶（黄色や だいだいに 近づけると 冬の テンに 見える）。しっぽも テンの ような 太い ふさに しないで、先へ 細く する。
const WH = headAt(-104, -54.6, 35, -0.16);
const WEASEL_BODY = [
  // はな先 → 口さきの 上 → ひたい → ひらたい 頭の てっぺん
  WH(0, 0.02), WH(0.015, -0.045), WH(0.07, -0.085), WH(0.17, -0.115), WH(0.29, -0.175), WH(0.41, -0.25), WH(0.55, -0.305), WH(0.72, -0.325), WH(0.88, -0.305), WH(1.04, -0.245),
  // くび → 低い かた → ゆるい アーチの こし → しり
  [-60.8, -59.6], [-54, -53.2], [-46, -48], [-35, -45.2], [-17, -45.4], [2, -48.4], [17, -51], [31, -50.4], [43, -46.2], [54, -40.4],
  // しっぽ（せなかの 線が そのまま のびて さがる。なかほどが すこし 太く、先は 細い）
  [66, -35.2], [80, -31], [94, -27.8], [107, -26], [118.6, -26], [126.4, -26.6], [129, -25.4], [123.4, -19.8], [111, -15.8], [96, -15.2], [81, -18], [68, -22.8], [58, -27.2], [55, -23],
  // ももの 下 → おなか → むね → のど
  [44, -19.6], [32, -21], [18, -22.2], [3, -20.6], [-14, -18], [-32, -16], [-46, -15.6], [-56, -17.8], [-63.6, -23], [-69, -31], [-73.4, -38.4], [-78.6, -43.6],
  // あご → 口の 下
  WH(0.6, 0.315), WH(0.47, 0.28), WH(0.34, 0.235), WH(0.2, 0.19), WH(0.1, 0.16), WH(0.045, 0.125), WH(0.035, 0.085),
];
// 手前の 後ろあし: おし出した ところ（太い もも → 前へ 出る ひざ → うしろへ とがる かかと → 長い 足）
const WEASEL_LEG = [[22, -36], [30, -46], [43, -46], [53.4, -38], [56.6, -28], [57, -20.6], [61.2, -14.6], [62.6, -10.4], [59.4, -6.4], [53.6, -2.8], [47, -0.2], [39.4, 0.4], [36.4, -1.4], [39, -3.8], [45.4, -5.2], [50, -8.4], [51, -11.6], [45.4, -14], [35, -15.6], [26.2, -18.8], [21.6, -26]];
const WEASEL_LEG2 = [[12, -34], [32, -36], [38, -26], [33, -18.4], [28.4, -13.4], [27.8, -9.4], [24.4, -5.6], [17, -2.2], [9, -0.4], [2.4, -0.3], [0, -1.8], [3, -3.6], [9, -4.8], [14.6, -7.6], [16.8, -11], [12.6, -17], [8.6, -25]];
const WEASEL_ARM = [[-60, -36], [-51, -43], [-40.6, -38.4], [-36.6, -28], [-37.4, -19.6], [-41.6, -13.6], [-44.6, -8.6], [-46.6, -4], [-50.4, -0.5], [-55.6, 0.4], [-60, 0], [-61, -2], [-58, -4.4], [-54.6, -6.8], [-52.6, -11], [-51.6, -16], [-55.4, -21], [-61, -28]];
const WEASEL_ARM2 = snake([[-57, -29], [-67, -22.4], [-74.4, -15.8], [-80.4, -9.2], [-85, -4], [-90.6, -2]], [19, 15, 10.8, 8.2, 6.6, 5.6, 4.2], 20).outline;
const WEASEL_FLOW = flowOf([
  [-70, -55, 0.55], [-62, -49, 0.6], [-54, -43, 0.5], [-38, -40, 0.15], [-14, -40, -0.03], [12, -43, -0.02], [32, -44, 0.3], [48, -38, 0.75],
  [-70, -38, 1], [-62, -27, 0.8], [-46, -30, 1.1], [-44, -18, 1.9], [-52, -6, 2.5], [-30, -20, 0.05], [-14, -24, 0.06], [14, -26, 0], [34, -32, 0.9], [46, -24, 1.1], [57, -14, 1.9], [46, -3, 2.9], [62, -32, 0.4], [78, -26, 0.3], [95, -23, 0.15], [112, -22.5, 0.05], [126, -25, -0.1],
]);
const WEASEL_COAT = () => relief({
  base: WEASEL_BODY,
  step: 1.3,
  row: 0.62,
  tol: 3,
  color: [144, 98, 62],
  cool: [0.92, 0.86, 0.88],
  warm: [1.03, 1, 0.94],
  contrast: 0.78,
  over: [
    { pts: WEASEL_LEG, root: [36, -49, 38, -27], lift: 6, out: 1, sink: 0.25, relief: [
      { e: [36, -30, 9, 8, -0.4], h: 2.2 }, { e: [59, -11, 2.8, 3], h: 1.2 }, { L: [[50, -37], [52.6, -27], [53.4, -18]], w: 2.4, h: 1.1, groove: true }, { L: [[53, -12], [50, -6.4], [43, -3.6]], w: 1.3, h: 0.5, groove: true },
    ] },
    { pts: WEASEL_ARM, root: [-51, -45, -47, -23], lift: 6, out: 1, sink: 0.25, relief: [{ e: [-47.6, -31, 7, 8, 0.3], h: 2 }, { e: [-40.6, -20, 3.4, 4], h: 1 }, { L: [[-47, -22], [-49, -11]], w: 2.4, h: 0.7, groove: true }] },
  ],
  relief: [
    { e: [...WH(0.13, 0.05), 3.4, 2.8, -0.2], h: 1.3 }, { e: [...WH(0.6, 0.1), 6.4, 5], h: 1.7 }, { L: [WH(0.16, -0.05), WH(0.3, -0.1), WH(0.46, -0.17)], w: 2.4, h: 0.9 }, // 口さき・ほおの 筋肉・はなすじ
    { e: [...WH(0.41, -0.02), 3, 2.6], h: -1.7 }, { L: [WH(0.28, 0.02), WH(0.4, 0.1), WH(0.52, 0.16)], w: 2, h: 0.8, groove: true }, // 目の くぼみ・目の 下
    { L: [WH(0.4, 0.34), WH(0.66, 0.37), WH(0.86, 0.26), WH(0.98, 0.08)], w: 4.4, h: 1.5, groove: true }, // あごの うしろの かげ
    { L: [[-69, -58], [-61, -47], [-55, -38]], w: 4, h: 1, groove: true }, { L: [[-73, -46], [-67, -36], [-60, -27]], w: 4, h: 1 }, // くびの 長い 筋
    { e: [-46, -42, 8, 5, 0.3], h: 2.6 }, { L: [[-37, -45], [-32, -36], [-34, -23]], w: 3.8, h: 1.7, groove: true }, // かたの ほね
    { L: [[-29, -41.6], [-4, -43.4], [22, -46]], w: 4, h: 1.2 }, { L: [[-27, -31], [-4, -33], [20, -34]], w: 3.6, h: 1.1, groove: true }, // せなかの 筋と わきばらの あいだ
    { L: [[-22, -40], [-18, -31], [-21, -22]], w: 2.6, h: 0.9, groove: true }, { L: [[-10, -40], [-6, -31], [-9, -22]], w: 2.6, h: 0.9, groove: true }, { L: [[2, -42], [6, -32], [4, -23]], w: 2.6, h: 0.9, groove: true }, // のびた わきばらに うすく 出る ほね
    { L: [[24, -48], [19, -37], [20, -24]], w: 4, h: 1.6, groove: true }, { e: [42, -42, 8, 5, 0.5], h: 1.6 }, { L: [[50, -42], [57, -35], [57, -27]], w: 3.4, h: 1.6, groove: true }, // こしの ほね・しっぽの つけね
  ],
  paint: [
    { L: [[-66, -62], [-55, -53], [-36, -47], [-4, -48.6], [26, -51], [46, -45], [66, -35], [96, -28], [128, -26]], w: [7, 7, 7, 7, 7, 7, 5, 4, 3], c: [92, 60, 39], a: 0.9, soft: 0.95 }, // せなかの まんなかは こい
    { on: 0, L: [[-54, -21], [-34, -19], [-4, -21], [18, -23]], w: [5, 5, 5, 4], c: [188, 142, 92], a: 0.75, soft: 0.95 },
    { on: 1, L: [[57, -12], [50, -5], [38, -2]], w: [3.4, 4, 4], c: [92, 62, 46], a: 0.85, soft: 0.9 },
    { on: 2, L: [[-48, -13], [-50, -5], [-61, -1]], w: [4, 4.4, 4.4], c: [94, 64, 48], a: 0.85, soft: 0.9 },
    { L: [WH(0.1, -0.05), WH(0.5, -0.12), WH(0.9, -0.1), [-64, -50]], w: [7, 10, 11, 8], c: [113, 83, 62], a: 0.9, soft: 0.8 }, // 頭は すこし はいいろの 茶。くびで 体の 色へ とける
    { e: [...WH(0.63, 0.1), 5, 4.4], c: [176, 142, 110], a: 0.6, soft: 0.95 }, // めんの うしろの ほおは 白っぽい 毛が まじる
    { L: [WH(0.4, 0.22), WH(0.62, 0.26), [-74, -40], [-66, -28], [-56, -20]], w: [4, 5.4, 6, 6, 5], c: [208, 184, 150], a: 0.9, soft: 0.95 }, { L: [WH(0.05, 0.1), WH(0.18, 0.16), WH(0.34, 0.22)], w: [3, 3, 2], c: [250, 242, 230], a: 1, soft: 0.6 }, // ほおの 下から のどは うすい
  ],
});
// 頭と くびで 2色の 毛が まじる（さかいの 線を 出さない）
const weaselTint = (c, f, b, x, y) => {
  const near = Math.exp(-(((x + 65) / 12) ** 2));
  if (((b * 91) % 1) > near * 0.4) return c;
  const t = x < -65 ? [150, 102, 62] : [138, 106, 80];
  return c.map((v, k) => mix(v, t[k] * f * (y < -54 ? 0.86 : 1), 0.55));
};
const WEASEL_TOE = { c: ['#7f5b46', '#6a4938', '#472f25'], edge: 'rgba(40,26,20,0.55)', claw: '#3c2c24', cl: 1.7 };
const WEASEL_TOE2 = { ...WEASEL_TOE, c: ['#6f5140', '#5c4132', '#402b22'] };
const weaselFar = (base, paint) => relief({ base, step: 1.4, row: 0.5, color: [124, 82, 48], cool: [0.9, 0.86, 0.92], dim: 0.84, contrast: 0.7, paint });
// まるく ひくい みみ: 外がわは 頭と 同じ 毛、ふちは 細く 明るく、くぼみは くらく、あたまの がわから うすい 毛が かぶさる。下は 毛で 頭へ とける
function lowEar(ctx, P, u, v, rx, ry, out, seed, far) {
  const E = (a, b, k = 1) => P(u + a * rx * k, v + b * ry * k);
  const o = [[-1, 0.3], [-0.86, -0.5], [-0.34, -0.94], [0.3, -0.98], [0.86, -0.56], [1, 0.16], [0.62, 0.86], [-0.5, 0.96]].map(([a, b]) => E(a * out, b));
  const [cx, cy] = E(0, 0);
  const r = Math.hypot(E(1, 0)[0] - cx, E(1, 0)[1] - cy);
  shape(ctx, o, lgrad(ctx, ...E(0, -1), ...E(0, 0.95), far ? ['#7d604c', '#674d3d', '#5b4335'] : ['#94705a', '#75553f', '#6d4f3a']));
  within(ctx, o, () => {
    const c = [[-0.62, 0.5], [-0.56, -0.3], [-0.1, -0.68], [0.4, -0.62], [0.74, -0.14], [0.66, 0.44], [0.1, 0.8]].map(([a, b]) => E(a * out, b));
    shape(ctx, c, lgrad(ctx, ...E(0.8 * out, -0.6), ...E(-0.7 * out, 0.7), ['#432d25', '#553c2f', '#6d4f3c']));
    puffOf(ctx, ...E(out * 0.42, 0), r * 0.7, '36,24,20', 0.42);
    for (const [q, n, w] of [['rgba(164,128,98,0.6)', 46, 0.17], ['rgba(84,62,48,0.5)', 24, 0.13]]) strands(ctx, seed + n, n, (a, b, k) => [...E(out * mix(-0.9, 0.1, a), mix(0.95, -0.4, b)), -1.57 + out * (0.35 + k * 0.7), 1 + k * 1.5], q, w);
  });
  strands(ctx, seed + 1, 60, (a, b, k) => { const t = -3 + a * 2.9; return [...E(Math.cos(t) * 0.97, Math.sin(t) * 0.95), t * 0.5 - 0.8 + (k - 0.5) * 0.7, 0.35 + k * 0.5]; }, far ? 'rgba(122,94,74,0.85)' : 'rgba(176,138,106,0.85)', 0.16);
}
const WEASEL_FACE_FLOW = flowOf([[...WH(0.05, -0.05), -0.4], [...WH(0.3, -0.15), -0.55], [...WH(0.55, -0.24), -0.35], [...WH(0.8, -0.28), 0], [...WH(0.3, 0.06), 0.1], [...WH(0.5, 0.06), 0.1], [...WH(0.7, 0.06), 0.25], [...WH(0.2, 0.15), 0.35], [...WH(0.45, 0.24), 0.45], [...WH(0.7, 0.28), 0.7]]);
function weaselFace(ctx, near) {
  const P = WH;
  drawHairs(ctx, once('weaselHeadHair', () => hairs(near, 5200, 656, WEASEL_FACE_FLOW, { len: 2, light: 0.3, dark: 0.3, tint: weaselTint, area: [-105, -76, -66, -38] })), 0.17, 0.62);
  onCoat(ctx, near, () => {
    // 口さきの 上から 目の まわり、口の かどの うしろまで ひとつづきの こげちゃの めん。うしろの ふちは ほおの 毛へ とける
    const M = dense([[0.03, -0.07], [0.14, -0.13], [0.28, -0.17], [0.4, -0.16], [0.48, -0.1], [0.51, -0.01], [0.48, 0.08], [0.42, 0.16], [0.33, 0.19], [0.26, 0.13], [0.19, 0.06], [0.1, 0.02]].map(([u, v]) => P(u, v)), 4);
    shape(ctx, M, 'rgba(50,33,28,0.3)');
    for (const [u, v, r, a] of [[0.4, -0.02, 4.6, 0.75], [0.3, 0.02, 4, 0.7], [0.2, -0.05, 3.2, 0.75], [0.1, -0.05, 2.4, 0.7], [0.34, 0.12, 3, 0.8], [0.28, -0.08, 3.2, 0.6], [0.46, 0.04, 3, 0.35]]) puffOf(ctx, ...P(u, v), r, '36,23,20', a);
    puffOf(ctx, ...P(0.6, 0.2), 4.4, '190,154,116', 0.4); // あごの かどの かげを 黒く しずませない
    for (const [seed, c, w, k] of [[44, 'rgba(50,34,28,0.55)', 0.17, 1], [46, 'rgba(160,128,102,0.45)', 0.14, 0.7]]) {
      strands(ctx, seed, 380, (u, v, t) => { const q = M[(u * M.length) | 0]; const d = WEASEL_FACE_FLOW(q[0], q[1]); return [q[0] - Math.cos(d) * v * 2, q[1] - Math.sin(d) * v * 2, d + (t - 0.5) * 0.8, k * (0.7 + t * 2.1)]; }, c, w);
    }
    strands(ctx, 43, 260, (u, v, w) => { const [x, y] = P(mix(0.1, 0.5, u), mix(-0.14, 0.14, v)); return [x, y, WEASEL_FACE_FLOW(x, y) + (w - 0.5) * 0.5, 0.7 + w]; }, 'rgba(150,112,90,0.3)', 0.13);
    // 口の まわりの 白: はなの すぐ うしろの 上くちびると 下あご
    for (const [u, v, r, a] of [[0.045, 0.085, 1.5, 1], [0.085, 0.07, 1.9, 1], [0.15, 0.09, 1.9, 1], [0.21, 0.125, 1.5, 0.9], [0.06, 0.135, 2, 1], [0.1, 0.15, 2.2, 1], [0.14, 0.165, 2.2, 1], [0.18, 0.18, 2.2, 1], [0.22, 0.19, 2.2, 1], [0.27, 0.21, 2.4, 1], [0.36, 0.24, 2.6, 0.85], [0.48, 0.27, 2.8, 0.55]]) puffOf(ctx, ...P(u, v), r, '250,244,233', a);
    strands(ctx, 45, 130, (u, v, w) => { const [x, y] = P(mix(0.09, 0.24, u), mix(0.05, 0.1, v) + u * 0.04); return [x, y, 0.15 + w * 0.5, 0.7 + w * 0.9]; }, 'rgba(255,250,240,0.75)', 0.16);
    strands(ctx, 47, 130, (u, v, w) => { const [x, y] = P(mix(0.1, 0.5, u), mix(0.15, 0.2, v) + u * 0.08); return [x, y, 0.2 + w * 0.6, 0.8 + w]; }, 'rgba(255,250,240,0.6)', 0.16);
  });
  beadEye(ctx, WH, 0.41, -0.025, 0.058, -1, { soft: '20,12,12', a: 0.45, sx: 1.04 });
  // はな: 口さきの 先に のる しめった ひふ。横からは 前へ まるく 出て、あなが 1つ 見える
  const N = [[-0.018, 0.005], [-0.008, -0.045], [0.03, -0.072], [0.07, -0.058], [0.082, -0.015], [0.066, 0.025], [0.036, 0.048], [0.002, 0.042]].map(([u, v]) => P(u, v));
  shape(ctx, N, lgrad(ctx, ...P(0.03, -0.07), ...P(0.03, 0.05), ['#8a645b', '#5f4039', '#352120']));
  within(ctx, N, () => shape(ctx, [P(0.018, 0.0), P(0.034, -0.02), P(0.06, -0.016), P(0.066, 0.006), P(0.044, 0.014)], '#170d0e'));
  puffOf(ctx, ...P(0.012, -0.03), 0.9, '255,232,224', 0.5);
  stroke(ctx, [P(0.03, 0.05), P(0.045, 0.085), P(0.1, 0.108), P(0.17, 0.132), P(0.235, 0.152), P(0.28, 0.152)], 'rgba(58,38,34,0.75)', 0.34); // 口: 短く、かどは さがりぎみ（わらい顔に しない）
  // ひげ: 口さきから うしろへ ながれる
  for (const [u, v, a, b, c] of [[0.14, 0.035, 0.66, 0.17, -0.05], [0.16, 0.05, 0.64, 0.29, -0.05], [0.17, 0.07, 0.55, 0.39, -0.05], [0.14, 0.075, 0.4, 0.42, -0.04], [0.12, 0.02, 0.56, 0.08, -0.05]]) {
    stroke(ctx, [P(u, v), P((u + a) / 2, (v + b) / 2 + c), P(a, b)], 'rgba(40,28,24,0.5)', 0.13);
  }
  onCoat(ctx, near, () => puffOf(ctx, ...P(0.99, -0.14), 4.6, '40,26,18', 0.4)); // みみの うしろの かげ
  lowEar(ctx, P, 0.85, -0.22, 0.13, 0.155, 1, 42, false);
  // つけねは 頭の 毛に うまる（みみの 下の 毛が うしろ上へ のびて、ふちを ばらばらに かくす）
  const [ex, ey] = P(0.84, -0.1);
  drawHairs(ctx, once('weaselEarRoot', () => hairs(near, 420, 657, (x) => -0.8 + (x - ex) * 0.1, { len: 2.6, light: 0.25, dark: 0.3, where: (x, y) => (1 - ((x - ex) / 8) ** 2) * (1.25 - 0.38 * (y - ey + 0.6)), area: [ex - 6, ey - 0.6, ex + 5.4, ey + 2.2] })), 0.2, 0.85);
}
export const japaneseWeasel = {
  group: 'weasel', level: 2, similar: ['stoat', 'marten', 'smallClawedOtter'],
  box: [-106, -77, 131, 4],
  draw(ctx) {
    const near = once('weasel', WEASEL_COAT);
    const leg = once('weaselLeg', () => weaselFar(WEASEL_LEG2, [{ L: [[28, -10], [18, -4], [0, -1.6]], w: 4.4, c: [78, 54, 42], a: 0.85, soft: 0.9 }, { L: [[10, -34], [34, -28]], w: 8, c: [70, 44, 27], a: 0.75, soft: 0.95 }]));
    const arm = once('weaselArm', () => weaselFar(WEASEL_ARM2, [{ L: [[-81, -9], [-92, -1.6]], w: 4.4, c: [80, 56, 44], a: 0.85, soft: 0.9 }, { L: [[-65, -31], [-56, -19]], w: 7, c: [72, 46, 29], a: 0.7, soft: 0.95 }]));
    shape(ctx, ell(-12, 1, 84, 2.8, 40), 'rgba(60,50,40,0.13)');
    for (const [x, w] of [[-54, 9], [-86, 8], [49, 12], [13, 13]]) shape(ctx, ell(x, 0.7, w, 1.4, 24), 'rgba(50,38,28,0.2)'); // 足の 下の かげ（4本とも 同じ 地面に のる）
    weaselPaws(ctx, [[3.4, -3.2, 2.82, 5, 1.5], [2.6, -2.3, 2.98, 6.4, 1.6], [2.8, -1.3, 3.12, 6.4, 1.6], [4, -0.6, 3.26, 5.2, 1.5]], WEASEL_TOE2);
    paintRelief(ctx, leg);
    const legFlow = flowOf([[24, -28, 1.5], [23, -12, 2], [8, -3, 3]]);
    drawHairs(ctx, once('weaselLegHair', () => hairs(leg, 1700, 661, legFlow, { len: 2.3, light: 0.34, dark: 0.34 }).concat(fringe(leg, 420, 663, legFlow, { len: 0.9, out: 0.2, keep: (x, y) => (y > -3 ? 0 : 1) }))), 0.2, 0.6);
    weaselPaws(ctx, [[-88.2, -3.3, 2.82, 4.8, 1.5], [-89, -2.3, 2.98, 6, 1.6], [-88.6, -1.3, 3.12, 6, 1.6], [-87, -0.6, 3.26, 5, 1.5]], WEASEL_TOE2);
    paintRelief(ctx, arm);
    drawHairs(ctx, once('weaselArmHair', () => hairs(arm, 1700, 662, () => 2.35, { len: 2.3, light: 0.34, dark: 0.34 }).concat(fringe(arm, 320, 664, () => 2.2, { len: 0.9, out: 0.2, keep: (x, y) => (y > -5 ? 0 : 1) }))), 0.2, 0.6);
    lowEar(ctx, WH, 0.64, -0.3, 0.1, 0.125, -1, 41, true); // むこうの みみは 頭の うしろから のぞく
    paintRelief(ctx, near);
    drawHairs(ctx, once('weaselHair', () => hairs(near, 17000, 651, WEASEL_FLOW, { join: 1, len: 3, light: 0.3, dark: 0.4, tint: weaselTint, where: (x, y) => (x < -69 && y < -43 ? 0 : 1) })), 0.21, 0.6);
    // さし毛の たば: 長い 毛が まばらに まとまって、日の あたる ところで 光る
    drawHairs(ctx, once('weaselLocks', () => hairs(near, 2800, 653, WEASEL_FLOW, { join: 1, len: 4.6, light: 0.5, dark: 0.6, where: (x, y) => (x < -64 || y > -14 ? 0 : 1) })), 0.36, 0.36);
    drawHairs(ctx, once('weaselFringe', () => [0, 1, 2].flatMap((form) => fringe(near, form ? 420 : 2300, 652 + form, (x, y) => (x < -70 && y < -42 ? WEASEL_FACE_FLOW(x, y) : WEASEL_FLOW(x, y)), { form, len: form ? 0.7 : 1.3, out: form ? 0.15 : 0.3, keep: (x, y) => (x < -94 ? 0.3 : x < -56 ? 0.6 : y > -4 ? 0 : x < -28 && y > -26 ? 0.4 : x > 60 ? 2.1 : 1) }))), 0.2, 0.8);
    weaselPaws(ctx, [[-58.2, -3.6, 2.8, 4.8, 1.7], [-59, -2.6, 2.97, 6, 1.8], [-58.8, -1.4, 3.12, 6, 1.8], [-57, -0.6, 3.28, 5, 1.7]], WEASEL_TOE);
    weaselPaws(ctx, [[39, -3.5, 2.82, 5, 1.7], [38, -2.5, 2.98, 6.6, 1.8], [38.2, -1.4, 3.12, 6.6, 1.8], [40, -0.6, 3.28, 5.4, 1.7]], WEASEL_TOE);
    weaselFace(ctx, near);
  },
};
// 足: ゆびの 根もとへ 足の 毛を かぶせる
function weaselPaws(ctx, list, o) {
  toes(ctx, list, o);
  const [x, y] = [list[1][0], list[1][1]];
  for (const [c, w, n] of [['rgba(104,72,54,0.8)', 0.2, 36], ['rgba(62,42,33,0.55)', 0.16, 26], ['rgba(154,116,86,0.45)', 0.13, 24]]) strands(ctx, 671 + n, n, (u, v, k) => [x + mix(0, 5, u), y + mix(-1.3, 1.6, v), 3 + (k - 0.5) * 0.6, 1.2 + k * 1.4], c, w);
}

export const SPECIES = { stoat, japaneseWeasel };
export const MARK_POINTS = {
  stoat: [[9, -68, 1], [93, -9.4, 1], [-8, -28, -1], [8.6, -168.4, 1]],
  japaneseWeasel: [[-46, -18, -1], [14, -40, 1], [-97, -58, -1], [96, -21, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
