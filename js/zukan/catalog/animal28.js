// catalog/animal28.js — どうぶつの ずかん画（v0.61.0 で はじめから 描きなおした 2種: シママングース・トノサマガエル）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// まえの 絵は マングースが 棒の あしに たるを のせた 形で、しまは おしりだけの くし、カエルの こまくと なきぶくろは はりつけた ボタンに 見えた。
// - 写真で あたま・どう・しっぽ・あしの 比を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに ある。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（しせいも むきも 自分で 決めた）
// - からだを ねんどの ように ふくらませてから 光を あてる（下の relief）。もようも その 中で ぬるので、からだの まるみに そって 明るさが かわる

import {
  PI, ell, shape, stroke, disc, within, rgrad, lgrad, seeded, snake,
} from '../draw.js';
import { noise } from '../relief.js';

// ---------- 部品（animal21.js の ねんどの 道具を うつして、ぎざぎざの もよう rag・こまかい でこぼこ rough・ぬれた つや gleam を 足した もの） ----------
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
  if (o.rough) for (let c = 0; c < N; c++) if (mask[c]) H[c] += o.rough(x0 + (c % nx) * st, y0 + Math.floor(c / nx) * st, lay[c]);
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
    const rag = p.rag ?? 0; // もようの ふちを ふぞろいに する（きれいな だ円や おびの ままだと、シールを はった ように 見えた）
    const fq = p.fq ?? 0.3;
    if (p.L) {
      const L = dense(p.L, 3, false);
      const W = p.w;
      const wide = Math.max(...(Array.isArray(W) ? W : [W]));
      lineBox(L, wide * (1 + soft) * (1 + rag), mask, (c, d0, side, at) => {
        const d = rag ? d0 / (1 + rag * 2 * (noise((c % nx) * st * fq + 40, Math.floor(c / nx) * st * fq + 40) - 0.5)) : d0;
        const w = Array.isArray(W) ? mix(W[Math.floor(at * (W.length - 1) * 0.9999)], W[Math.min(W.length - 1, Math.floor(at * (W.length - 1) * 0.9999) + 1)], (at * (W.length - 1)) % 1) : W;
        put(c, (p.a ?? 1) * smooth((1 + soft - d / Math.max(0.01, w)) / (2 * soft)));
      });
    } else {
      const [cx, cy, rx, ry, rot = 0] = p.e;
      const [co, si, far2] = [Math.cos(rot), Math.sin(rot), (1 + soft) * (1 + soft)];
      near(cx, cy, Math.max(rx, ry) * (1 + soft) * (1 + rag), (c, x, y) => {
        const u = ((x - cx) * co + (y - cy) * si) / rx;
        const v = ((y - cy) * co - (x - cx) * si) / ry;
        const k = rag ? 1 / (1 + rag * 2 * (noise(x * fq + 60, y * fq + 60) - 0.5)) : 1;
        const q = (u * u + v * v) * k * k;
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
  const S = o.crisp ? H : blur(H, 1);
  const wetAt = o.gleam ? new Float32Array(N) : null;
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
      if (wetAt) wetAt[c] = Math.max(0, (gx * 0.257 + gy * 0.369 + 0.894) / l) ** 26 * o.gleam(x0 + i * st, y0 + j * st, lay[c]);
      const ao = clamp(1 - Math.max(0, wide[c] - H[c]) * ka, 0.42, 1);
      shade[c] = (1 - kd + kd * 1.42 * clamp(d * 0.62 + 0.38)) * ao * dim;
      if (lit[c] !== 1) shade[c] *= 1 + (lit[c] - 1) * smooth((d - 0.72) / 0.26);
    }
  }
  // 明るさを かけた さいごの 色（かげは 青く、日なたは あたたかく）
  for (let c = 0; c < N; c++) {
    if (!shade[c]) continue;
    const t = clamp((shade[c] - 0.45) / 0.6);
    for (let k = 0; k < 3; k++) col[k][c] = col[k][c] * shade[c] * mix(cool[k], warm[k], t) + (wetAt ? wetAt[c] * (250 - k * 4) : 0);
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
  const sh = (x, y) => { const c = Math.round((y - y0) / st) * nx + Math.round((x - x0) / st); return shade[c] || shade[c + 1] || shade[c - 1] || shade[c + nx] || shade[c - nx] || 0.6; }; // その 場所の 明るさ（あとから 線で 描く もように かける）
  return { rows, rh, at, rgb, sh, base: css(...mid), inside, deep, forms, area: [x0, y0, x1, y1], lay: (x, y) => lay[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] };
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
    const tone = (v) => Math.min(255, Math.round((v * f) / 12) * 12);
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
// ---------- シママングース ----------
// 写真で はかった 比（はなさき〜みみの うしろ ＝ 1）: かたの 高さ 2.2、どう（むね〜しり）2.9、どうの 太さ 1.2、しっぽ 2.0、
//   しっぽの つけね 0.45、あしの どうから 下 1.1、まえあしの 太さ 0.3、みみの 高さ 0.35、目は はなさきから 0.42 の ところ。
//   この 絵 → 2.1、2.6、1.2、2.0、0.45、1.1、0.27、0.33、0.38（小さい 絵でも 顔が わかる ように、あたまだけ すこし 大きい）。
// 立って 見はる しせいも 考えたが、影に すると ミーアキャットと 見分けが つかなかった。
// せなかを 丸く もり上げて あるき、手前の まえあしを 上げる しせいなら、しま・とがった はな・しっぽ・ながい つめが ぜんぶ 見える。
const MON_BODY = [
  // はな → ひたい → くび → せなか → しり
  [-90, -28.6], [-88.6, -31.4], [-84.6, -33.4], [-79.4, -37.6], [-73.6, -41.6], [-67, -43.8], [-60, -44.2], [-52.6, -42], [-45, -38.2], [-36, -36.2], [-26, -37.6], [-13, -42.4],
  [2, -47.4], [17, -49.6], [31, -47.4], [43.6, -41], [53, -31.6], [60, -20.4],
  // しっぽ（上がわ → 先 → 下がわ）
  [66.6, -7.6], [74.4, 4.8], [85, 16], [98, 24.4], [112, 29.6], [123, 31], [111, 33], [97, 31.4], [83, 26.4], [71.4, 19], [62, 11],
  // おなか → むね → のど → あご
  [52, 8], [40, 4.4], [27, 1.4], [12, 1.6], [-4, 4.2], [-18, 7.6], [-31, 7.6], [-41.6, 1.6], [-48.6, -7], [-54, -15], [-61, -20.4], [-69, -22], [-77, -22], [-83.6, -22.6], [-87.6, -24.8],
];
const MON_HIND = [
  [22, -14], [20.6, -4], [23, 6], [28.4, 14.6], [36, 21.4], [43.6, 27.6], [46.2, 34], [43.4, 40.4], [37, 44.4], [32.6, 47.6], [33.4, 50], [43, 50.4], [51.4, 49.6],
  [55.2, 44.6], [56.6, 37.4], [59.2, 30.4], [60.6, 24], [58.8, 15], [59.4, 4], [60.4, -8], [57, -22], [46, -32], [32, -28],
];
const MON_HIND2 = [[46, -6], [20, -4], [9.6, 5], [8, 15], [12.6, 24], [18, 31], [18, 37], [11, 42], [3, 44.4], [-2.4, 46.8], [0, 48.6], [12, 48.4], [24, 47.8], [29.6, 44.4], [31, 37.6], [31, 30], [36, 21], [46, 12]];
const MON_FORE2 = [[-42, -4, 1], [-41.4, 7], [-39.8, 17], [-38, 27], [-37, 36], [-38.4, 41.6], [-43, 45], [-45, 47.6], [-38, 48.6], [-28.6, 48], [-26.6, 43], [-27, 34], [-26.6, 25], [-24, 14], [-18, 4, 1]];
const MON_FORE = [[-38, -22], [-40, -10], [-38.6, 0], [-41.6, 6.8], [-48.4, 11.6], [-54.8, 16.6], [-59.4, 22.4], [-61.4, 27.8], [-58.6, 30.8], [-53.6, 29.2], [-49.6, 24.8], [-44, 20.8], [-35.4, 16.8], [-26, 11.6], [-19.4, 4], [-15.4, -7], [-14.4, -20], [-21, -30], [-32, -30]];
// しま 12本: かたの うしろから しっぽの つけねまで。せなかの まるみに そって おうぎに ひらき、わきばらで きえる（長さ・太さ・間かくを ふぞろいに）
const MON_BANDS = [
  // [せなかの 点, わきばらの 点, まがり, 太さ, こさ]
  [[-15.6, -42.2], [-11, -27], 1, 1.1, 0.4], [[-9.4, -44.2], [-4.6, -22], 1.2, 1.3, 0.58], [[-3, -46.4], [3.4, -13.4], 1.4, 1.5, 0.78], [[3.8, -48.4], [10.2, -15.6], 1.7, 1.7, 0.92], [[10.8, -49.4], [19, -7], 2, 1.85, 0.97],
  [[18, -49.8], [27, -12.4], 2.3, 1.75, 1], [[25, -49], [36, -7.4], 2.5, 1.85, 1], [[32, -47.4], [41.8, -10.6], 2.8, 1.75, 1], [[38.8, -44.2], [48, -3.6], 2.6, 1.6, 1], [[45.2, -39.8], [51.4, -6], 2.2, 1.45, 0.96],
[[51, -33.9], [54.4, 1], 1.8, 1.35, 0.94], [[55.9, -27.4], [57.6, 4], 1.4, 1.2, 0.88], [[60.3, -20], [60.4, 6], 1, 1.1, 0.8], [[64.4, -12], [63, 8], 0.8, 1.1, 0.62],
];
const monBand = ([a, b, q]) => { const at = (t, k) => [mix(a[0], b[0], t) + q * k, mix(a[1], b[1], t)]; return [[a[0] - 0.4, a[1] - 1.2], at(0.3, 0.7), at(0.62, 1), [b[0], b[1]]]; };
const MON_COAT = () => relief({
  base: MON_BODY,
  step: 1.3,
  row: 0.62,
  tol: 3,
  color: [141, 126, 109],
  cool: [0.94, 0.88, 0.86],
  warm: [1.03, 1, 0.95],
  contrast: 0.66,
  over: [
    { pts: MON_HIND, root: [44, -26, 42, 2], lift: 11, out: 1, sink: 0.14, relief: [
      { e: [30, 4, 9, 10, 0.5], h: 2.6 }, { e: [44, -6, 11, 12], h: 1.8 },
      { L: [[57.6, 18], [56, 28], [52.6, 38]], w: 1.8, h: 1.2, groove: true }, // けんの みぞ
      { e: [48, 46, 5, 3], h: 1 },
    ] },
    { pts: MON_FORE, root: [-27, -28, -27, 0], lift: 13, out: 1, sink: 0.2, relief: [
      { e: [-28, -12, 7, 9], h: 2.2 }, { e: [-27, 5, 5, 5], h: 1.2 }, { L: [[-36, 8], [-44, 14], [-52, 20]], w: 2, h: 0.7, groove: true },
    ] },
  ],
  relief: [
    { e: [-29, -24, 11, 12], h: 3 }, // かた
    { e: [44, -24, 13, 13, 0.5], h: 2.4 }, // こし
    { e: [10, -12, 24, 12], h: 2.4 },
    { L: [[-9, -32], [-8, -14], [-12, 2]], w: 6, h: 1.8, groove: true }, // かたの うしろ
    { L: [[23, 2], [21, -10], [25, -22]], w: 5, h: 1.8, groove: true }, // わきばらの ひだ
    { L: [[-47, -37], [-51, -28], [-52, -18]], w: 5, h: 1.6, side: -1 }, // ほおと くびの さかい
    { L: [[-44, -12], [-38, -4], [-36, 4]], w: 4, h: 1.2, groove: true },
    { e: [-84, -27.4, 5, 3.6], h: 1 }, // くちもと
    { e: [-73, -37.6, 5, 2.4, -0.6], h: 0.9 }, // まゆ
    { e: [-64, -29, 8, 6], h: 1.5 }, // ほお
    { L: [[-87, -26], [-82, -25.4], [-77, -25]], w: 0.9, h: 0.9, groove: true }, // 口
    { L: [[60, -10], [57, 2], [59, 12]], w: 5, h: 1.4, side: -1 }, // しっぽの つけね
  ],
  paint: [
    { L: [[-52, -40], [-34, -36], [-10, -43], [18, -48], [40, -41]], w: 8, c: [118, 104, 91], a: 0.45, soft: 0.95, rag: 0.2 }, // せなかの まんなかは くらい
    { on: 0, L: [[-30, 2], [-8, -4], [14, -6], [36, 0]], w: 9, c: [168, 146, 120], a: 0.6, soft: 0.95 }, // わきばら・おなかは うすい
    { on: 0, L: [[-48, -14], [-38, -2], [-26, 5]], w: 6, c: [158, 128, 100], a: 0.5, soft: 0.95 },
    // しまの あいだの うすい 毛（あいだを 明るく しないと、しまが よごれに 見える）
    ...MON_BANDS.slice(2).map((b, i) => ({ L: monBand(b).map(([x, y]) => [x - 3.4, y]), w: [2, 2, 1.4, 0.1], c: i > 5 ? [226, 200, 168] : [192, 170, 142], a: 0.84 * b[4], soft: 0.5, rag: 0.3 })),
    ...MON_BANDS.map((b) => ({ L: monBand(b), w: [b[3], b[3] * 1.05, b[3] * 0.8, 0.05], c: [62, 46, 38], a: 0.6 * b[4], soft: 0.5, rag: 0.45, fq: 0.42 })),
    ...MON_BANDS.map((b) => ({ L: monBand([b[0], [mix(b[0][0], b[1][0], 0.72), mix(b[0][1], b[1][1], 0.72)], b[2] * 0.8]), w: [b[3], b[3] * 1.1, b[3] * 0.9, 0.05], c: [46, 34, 29], a: 0.9 * b[4], soft: 0.4, rag: 0.42, fq: 0.42 })), // 上の ほうだけ こい（下の はしを きえる ように）
    { on: 1, e: [40, 10, 14, 12, 0.6], c: [156, 130, 104], a: 0.5, soft: 0.95 },
    { on: 1, L: [[46, 22], [51, 34], [48, 44], [34, 49]], w: 9, c: [98, 76, 60], a: 0.8, soft: 0.9 },
    { on: 1, L: [[50, 48], [33, 49]], w: 4, c: [62, 46, 38], a: 0.8, soft: 0.8 },
    { on: 2, L: [[-36, 9], [-46, 15], [-54, 22]], w: 8, c: [98, 78, 62], a: 0.75, soft: 0.9 },
    { on: 2, L: [[-53, 21], [-60, 29]], w: 6, c: [56, 42, 35], a: 0.85, soft: 0.8 },
    { on: 0, L: [[-44, 0], [-34, 8], [-20, 8]], w: 5, c: [92, 74, 60], a: 0.55, soft: 0.95 },
    { L: [[64, 2], [80, 18], [98, 28]], w: 7, c: [122, 102, 82], a: 0.6, soft: 0.95 },
    { L: [[98, 28], [124, 31.4]], w: 8, c: [44, 33, 28], a: 0.95, soft: 0.95 }, // しっぽの 先
    // 顔: はなづらは 毛が みじかく 赤みの ある 茶、ほおは はいいろ
    { e: [-62, -35, 11, 9], c: [132, 120, 106], a: 0.6, soft: 0.9 },
    { L: [[-88, -28], [-80, -30.6], [-72, -35]], w: [4.4, 5, 4], c: [134, 98, 78], a: 0.85, soft: 0.8 },
    { L: [[-88, -24.4], [-78, -23.4], [-68, -23.6], [-60, -22]], w: 2.6, c: [184, 142, 106], a: 0.8, soft: 0.8 }, // 下あごは うすい だいだい
    { L: [[-87, -31.8], [-80, -35.6]], w: 1.6, c: [96, 76, 66], a: 0.6, soft: 0.9 },
    { e: [-74.2, -34, 3.4, 2.6, -0.3], c: [100, 74, 60], a: 0.65, soft: 0.8 },
  ],
});
const monFar = (pts, relief1, paint) => relief({ base: pts, step: 1.4, row: 0.9, tol: 3.2, color: [112, 92, 75], cool: [0.94, 0.88, 0.86], dim: 0.76, relief: relief1, paint });
const MON_FLOW = flowOf([
  [-84, -30, 0.1], [-74, -38, -0.5], [-62, -40, 0.1], [-66, -28, 0.3], [-50, -30, 0.6], [-46, -12, 1.1], [-30, -30, 0.5], [-28, -8, 1.2], [-6, -36, 0.1], [0, -14, 0.35], [22, -44, 0.2], [24, -10, 0.5],
  [44, -36, 0.75], [44, -10, 1], [34, 8, 1], [56, -20, 1.05], [54, 30, 1.6], [42, 46, PI], [66, 2, 1], [84, 20, 0.7], [104, 28, 0.25], [-44, 14, 2.5], [-56, 24, 2.3],
]);
// 前足の つめは ほる ための 道具: 長く 少しだけ まがり、うすい 角の 色。つけねに みじかい ゆびを 1本ずつ
function monPaw(ctx, toes, far) {
  for (const [x, y, a, l, c, w = 3] of toes) {
    const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
    const q = a - 0.12;
    const p1 = [e[0] + Math.cos(q) * c * 0.5, e[1] + Math.sin(q) * c * 0.5];
    const p2 = [p1[0] + Math.cos(q - 0.34) * c * 0.5, p1[1] + Math.sin(q - 0.34) * c * 0.5];
    shape(ctx, snake([[e[0] - Math.cos(a), e[1] - Math.sin(a)], p1, p2], [w * 0.52, w * 0.42, 0.3], 10).outline, lgrad(ctx, e[0], e[1], p2[0], p2[1], far ? ['#3a2e28', '#6a5a4c'] : ['#6a5544', '#c2ae92']), far ? '#221a17' : '#4a3a30', 0.14);
    shape(ctx, snake([[x, y], [(x + e[0]) / 2, (y + e[1]) / 2], e], [w, w * 0.95, w * 0.72], 10).outline, lgrad(ctx, x - 1, y - w / 2, x + 1, y + w / 2, far ? ['#4c3a30', '#2a1f1a'] : ['#715646', '#35271f']), '#2a1e18', 0.14);
  }
}
// みみ: 頭の わきに ねた、ひくい 耳。ひろい うしろの ふちは 頭と 同じ 毛で、くらい 中は 前の ほそい すきまだけ（まるい わに すると くまの ぬいぐるみの 耳に 見えた）
function monEar(ctx) {
  const E = [[-60.8, -40.6], [-59, -44], [-55, -45.2], [-50.8, -43.4], [-48.6, -38.6], [-49, -33.8], [-51.4, -31], [-54.2, -31.4], [-56.4, -34.8]];
  drawHairs(ctx, [['62,48,40', strand(2812, 60, (u, v) => [-52.4 + u * 3.4, -37 + v * 8, 0.6 + u * 0.4, 2.2])]], 0.3, 0.45); // 耳が くびに おとす かげ
  shape(ctx, E, lgrad(ctx, -59, -47, -50, -32, ['#a48c74', '#957c65', '#6c5544']));
  within(ctx, E, () => {
    shape(ctx, [[-59.8, -39.8], [-58.4, -41.8], [-56.6, -41.4], [-55.4, -38.6], [-54.8, -34.8], [-55.6, -32.6], [-57.8, -35.6]], lgrad(ctx, -59, -43, -54, -34, ['#5a4338', '#2e201b', '#4a362c']));
    stroke(ctx, [[-59.4, -39.4], [-57.8, -39], [-56.2, -39.4]], '#8f745f', 0.9);
    stroke(ctx, [[-58, -37.6], [-56.6, -37], [-55.2, -37.4]], '#7d6250', 0.8);
    drawHairs(ctx, [
      ['206,188,164', strand(2811, 130, (u, v) => { const t = -2.3 + u * 3.9; return [-54.4 + Math.cos(t) * (2.6 + v * 2.4), -38 + Math.sin(t) * (4.4 + v * 2), 0.5 + Math.sin(t) * 0.9, 1.3]; })],
      ['66,50,41', strand(2813, 110, (u, v) => { const t = -2.1 + u * 3.7; return [-54.4 + Math.cos(t) * (1.8 + v * 3.2), -38 + Math.sin(t) * (3.6 + v * 2.8), 0.5 + Math.sin(t) * 0.9, 1.3]; })],
    ], 0.17, 0.55);
  });
  // 前の つけねに 頭の 毛を かぶせる
  drawHairs(ctx, [['150,132,112', strand(2814, 70, (u, v) => [-62 + u * 4 + v, -40.4 + u * 8.6, -0.1 + v * 0.5, 2.6])], ['92,76,64', strand(2815, 50, (u, v) => [-62 + u * 4 + v, -40.4 + u * 8.6, -0.1 + v * 0.5, 2.4])]], 0.2, 0.75);
}
// 毛を 1本ずつ じぶんで おく: make(u, v) → [x, y, むき, 長さ]
function strand(seed, n, make) {
  const rnd = seeded(seed);
  const out = [];
  for (let q = 0; q < n; q++) {
    const [x, y, a, l0] = make(rnd(), rnd());
    const l = l0 * (0.6 + rnd() * 0.7);
    const b = a + (rnd() - 0.5) * 0.5;
    out.push(x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(b) * l, y + Math.sin(b) * l);
  }
  return out;
}
export const bandedMongoose = {
  group: 'mongoose', level: 3, similar: ['meerkat', 'japaneseWeasel', 'civet'],
  box: [-94, -54, 127, 54],
  draw(ctx) {
    const coat = once('mon', MON_COAT);
    const h2 = once('monH2', () => monFar(MON_HIND2, [{ e: [20, 12, 8, 9, 0.5], h: 2 }, { L: [[29, 27], [28, 36], [24, 42]], w: 1.6, h: 1, groove: true }], [
      { L: [[40, -2], [24, 4]], w: 10, c: [56, 43, 36], a: 0.8, soft: 0.95 }, { L: [[20, 34], [22, 42], [0, 47]], w: 7, c: [72, 54, 44], a: 0.8, soft: 0.9 },
    ]));
    const f2 = once('monF2', () => monFar(MON_FORE2, [{ e: [-34, 8, 6, 8], h: 1.4 }, { L: [[-29.6, 20], [-30, 32], [-30, 40]], w: 1.6, h: 0.8, groove: true }], [
      { L: [[-40, 2], [-22, 6]], w: 9, c: [56, 43, 36], a: 0.8, soft: 0.95 }, { L: [[-32, 26], [-33, 44]], w: 8, c: [66, 50, 41], a: 0.85, soft: 0.9 },
    ]));
    shape(ctx, ell(12, 49.6, 66, 2.6, 40), 'rgba(70,58,44,0.13)');
    // むこうの みみ（ひたいの 上に 少しだけ 見える）
    shape(ctx, [[-69.4, -41], [-69, -44], [-66.6, -45.5], [-63.8, -45], [-61.6, -42]], lgrad(ctx, -68, -47, -63, -42, ['#8a705b', '#64503f']));
    monPaw(ctx, [[2, 44.4, 2.7, 3, 2.6], [1.6, 46, 2.9, 3.4, 2.8], [3.4, 47.2, 3.05, 3.4, 2.6], [8, 47.6, 3.1, 3, 2.2]], true);
    monPaw(ctx, [[-42, 44.2, 2.6, 3, 5], [-42.4, 45.8, 2.85, 3.4, 5.4], [-40, 47.2, 3, 3.6, 5], [-34.6, 47.6, 3.1, 3.2, 4.2]], true);
    for (const [k, R, s] of [['monH2h', h2, 2801], ['monF2h', f2, 2802]]) {
      paintRelief(ctx, R);
      drawHairs(ctx, once(k, () => hairs(R, 1500, s, () => (k === 'monH2h' ? 1.5 : 1.7), { len: 2.4, light: 0.3, dark: 0.3 })), 0.24, 0.6);
    }
    monPaw(ctx, [[-60.6, 25.6, 2.5, 3, 6.2, 2.7], [-60.2, 27.8, 2.22, 4.2, 7.6, 3], [-58, 29.4, 1.98, 4.4, 7.8, 3.1], [-55, 29.2, 1.72, 3.8, 7, 2.9], [-52.6, 26.8, 1.4, 2.2, 4.6, 2.3]], false);
    paintRelief(ctx, coat);
    // あらい さしげ: 先の 白い 毛と こい 毛が まじる（ごましおの 毛なみ）。しまの 上では しまの 色の まま 長く ひいて、ふちを ぎざぎざに
    drawHairs(ctx, once('monHair', () => hairs(coat, 15000, 2803, MON_FLOW, { len: 3.6, light: 0.3, dark: 0.34, where: (x, y) => (x < -50 && y < -18 ? 0.34 + clamp((x + 88) / 90) * 0.5 : x < -40 && y > 8 ? 0.6 : y > 20 && x < 64 ? 0.6 : x > -12 && y < 0 && x < 66 ? 0.72 : 1) })), 0.25, 0.6);
    drawHairs(ctx, once('monTip', () => hairs(coat, 5200, 2804, MON_FLOW, { len: 1.5, light: 0.75, dark: 0, where: (x, y) => (x < -72 && y < -18 ? 0 : x < -50 ? 0.6 : 1) })), 0.24, 0.6);
    drawHairs(ctx, once('monEdge', () => fringe(coat, 1300, 2805, MON_FLOW, { len: 2.8, out: 0.25, keep: (x, y) => (x < -70 ? 0 : x < -46 && y < -14 ? 0.4 : y > 0 && x < 30 ? 0.35 + 0.8 * noise(x * 0.25, 3) : 1) })
      .concat(fringe(coat, 420, 2806, MON_FLOW, { len: 2, out: 0.25, form: 1, keep: (x, y) => (y > 46 || (y < 14 && x < 56) ? 0 : 1) }))
      .concat(fringe(coat, 300, 2807, MON_FLOW, { len: 1.7, out: 0.25, form: 2, keep: (x, y) => (y < 4 || x < -56 ? 0 : 1) }))), 0.28, 0.85);
    monPaw(ctx, [[38.4, 46.2, 2.8, 3.4, 2.8], [36.6, 47.6, 2.95, 3.6, 3], [38.4, 49, 3.05, 3.8, 2.8], [43, 49.4, 3.1, 3.2, 2.4]], false);
    monEar(ctx);
    monFace(ctx, coat);
  },
};
function monFace(ctx, coat) {
  // はな: ぬれた こげ茶の ひふ。わきに あかみの ある あな
  shape(ctx, [[-90.5, -28.9], [-89.9, -30.7], [-88, -31.5], [-86.5, -30.9], [-86, -29.3], [-86.9, -27.9], [-89.2, -27.1]], lgrad(ctx, -88, -31.6, -87.4, -27, ['#8a6c60', '#5a3b33', '#38221d']));
  shape(ctx, [[-88.3, -29], [-87.2, -29.8], [-86.4, -29.2], [-87.2, -28.4]], '#1a0f0d');
  stroke(ctx, [[-89.4, -30.2], [-88, -30.9]], 'rgba(255,255,255,0.32)', 0.4);
  stroke(ctx, [[-88.2, -26.8], [-85, -25.9], [-81, -25.4], [-77.6, -25.3], [-75.4, -24.9]], 'rgba(48,30,24,0.8)', 0.5);
  beastEye(ctx, -74.6, -34.2, 1.62, -0.24, { iris: '#7a3f16', open: 0.72, under: 'rgba(206,164,130,0.7)' });
  for (const [x, y, dx, dy] of [[-83, -28, -5, 4.6], [-81.6, -27, -3, 6.4], [-80.4, -28.4, -7.4, 2.4], [-79, -27, 0.6, 6]]) stroke(ctx, [[x, y], [x + dx * 0.55, y + dy * 0.4], [x + dx, y + dy]], 'rgba(44,32,27,0.55)', 0.17);
}

// ---------- トノサマガエル ----------
// 写真で はかった 比（はなさき〜おしり ＝ 1）: あたま（はなさき〜こまくの うしろ）0.37、目の 直径は あたまの 0.28、こまくは 目の 0.65、どうの 太さ 0.4〜0.46、
//   すね 0.5、まえあしの 太さ 0.1。せなかの かたむき 25〜40度。
//   この 絵 → 0.34、0.28、0.68、0.42、0.5、0.1、27度。足（かかと〜いちばん 長い ゆび）は 写真では ちぢんで 0.45〜0.55 に 見えるが、水かきを ひろげて 見せる ため 0.67。
// なく オス: 前を 起こして 水ぎわに すわり、口の はしの うしろから 左右 2つの なきぶくろが ふくらむ。すこし 上から 見るので、
//   まんなかの すじ・りょうがわの もり上がった すじ・むこうの 目の もり上がりまで 見える。
const FR_BODY = [
  // はな → ひたい → むこうの 目 → せなか → こしの かど → おしり
  [-78, -46.4], [-76.6, -50], [-72, -53], [-66, -55.6], [-61, -59.6], [-57.4, -65.4], [-52, -68.6], [-45.6, -67.8], [-41, -63.4], [-35.4, -60], [-25, -56.4], [-11, -50.4], [2, -44.8], [14, -39.8], [25, -34.4],
  [35.4, -25.6], [46, -13], [57, 1], [65, 14], [69, 25], [64, 35],
  // おなか → むね → のど → 下あご
  [46, 41], [26, 41], [8, 39], [-6, 33], [-16, 23], [-23, 12], [-29, 2], [-37, -8], [-48, -18], [-60, -28], [-70, -36.4], [-76.4, -42],
];
// 手前の うしろあし（もも＋すね）: おりたたむと、ひざが 前・かかとが うしろに くる 大きな 2だんの かたまり
const FR_LEG = [
  [64, 3], [55, -5], [43, -7], [30, -3.6], [18, 4.4], [7, 14.6], [-1, 25.4], [-5.4, 35], [-4.4, 43], [2, 47.8], [13, 49.4], [28, 48], [44, 45], [59, 42.6], [72, 41.4], [79.6, 37.4], [81.4, 29], [78.6, 19], [72, 10],
];
const FR_ARM = snake([[-10, -6], [-8.4, 5], [-5, 14], [-5.4, 22.6], [-11, 30.6], [-18, 37.6], [-23.4, 42]], [26, 23.6, 19.6, 17, 14, 10.4, 8.4], 22).outline;
const FR_ARM2 = snake([[-30, -2], [-33.6, 8], [-35.4, 17], [-40.4, 26], [-47, 33], [-52.6, 37.6]], [18, 15.6, 13.4, 11.4, 9, 7], 18).outline;
const FR_LEG2 = [[40, -14], [48, -22.6], [59, -24.6], [71, -18], [80.6, -6], [86, 8], [87.6, 21], [85, 32], [79, 39], [70, 42], [60, 34], [46, 10]];
const FR_SAC = [-20.6, -7.4, 14.2];
const FR_SAC2 = [-47.6, -11.8, 12.4];
const FR_DARK = [36, 32, 24];
// くろい まだら [どの 部分, 中心, よこ, たて, かたむき]。大きさも 形も ふぞろいに
const FR_BLOTS = [
  // せなか（まんなかの すじの 手前）。大きな まだらの そばに 小さい ものを 置き、ところどころ つなげる
  [0, -29, -48.6, 5, 1.7, 0.4], [0, -17, -42.4, 6.6, 2.5, 0.5], [0, -10.4, -37.4, 3.6, 2.2, 0.9], [0, -1, -34, 4.6, 3.3, 0.4], [0, 8.6, -28.6, 6.4, 2.5, 0.5], [0, 19, -22.4, 4.6, 3.6, 0.6], [0, 27.6, -14, 5.2, 2.6, 0.9], [0, 35.4, -5, 3.6, 2.6, 0.9],
  // すじの むこう
  [0, -23, -54.4, 5.6, 1.4, 0.4], [0, -9, -48, 5.8, 1.6, 0.47], [0, 4, -41.8, 4, 1.8, 0.5], [0, 14.6, -36.6, 5.8, 1.7, 0.55], [0, 27, -28.6, 4.6, 2, 0.66], [0, 37.4, -19, 4.6, 1.9, 0.8], [0, 46.4, -8.6, 4, 1.7, 0.92],
  // わき
  [0, -7, -25.6, 4.2, 3.2, 0.7], [0, 1, -19.6, 5.4, 3.4, 0.9], [0, 12, -11.4, 4.4, 5, 0.3], [0, 7.4, -15.8, 3.4, 1.8, 0.7], [0, 22, -5, 4, 2.6, 0.7], [0, 2.4, -5.4, 2.8, 4.8, 0.4], [0, 10.6, 2, 3, 2.2, 0], [0, 1.4, 8, 2, 2.6, 0.3], [0, -5.2, -14, 2, 2.8, 0.2],
  // もも・すね（帯に ならぶ まだら）
  [1, 26, 5, 3, 7, -0.42], [1, 39.6, 2.6, 3.7, 9, -0.2], [1, 45, 9, 3.4, 2.8, 0], [1, 14, 16, 2.6, 5.4, -0.6], [1, 55, 4, 3.1, 8, -0.24], [1, 67, 11, 2.5, 5.6, -0.4], [1, 31.6, 15, 2, 2.4, 0.2], [1, 4, 25, 1.7, 2.2, 0.3],
  [1, 5.6, 39.6, 3, 6, 0.3], [1, 19, 36, 3.5, 7.8, 0.2], [1, 34, 33, 3.8, 8.2, 0.12], [1, 28, 41, 3, 1.8, 0], [1, 49, 31, 3.3, 8, 0.02], [1, 62.6, 30, 3.4, 7.4, -0.08], [1, 74, 30.4, 2.2, 5.6, 0.1],
  // うで
  [2, -5, 1, 4, 2.4, 0.9], [2, -3.6, 15, 3.2, 5, 0.1], [2, -11.6, 28.6, 2.9, 4.2, 0.9], [2, -13, 13, 1.5, 2.2, 0], [2, -18.6, 37, 1.5, 2.6, 0.8],
];
const FR_BLOTS2 = [[0, 58, -19, 2.9, 6.6, -0.3], [0, 70, -11.4, 3, 8.4, 0.2], [0, 77.6, 2, 7, 2.9, -0.25], [0, 66, 4, 3, 5, 0.3], [0, 80, 15, 6.6, 2.7, -0.15], [0, 80, 27.4, 6.4, 2.6, 0.1], [0, 73, 20.6, 2.4, 2, 0], [0, 76, 36, 5, 1.9, -0.3]];
const FR_BLOTS3 = [[0, -33.6, 13, 4.6, 2.5, 0.1], [0, -39.4, 25, 3.6, 2.3, 0.5], [0, -36.4, 19, 1.4, 1.8, 0], [0, -46.4, 32, 1.8, 2, 0.4]];
const FR_MID = [[-77, -48.6], [-70, -51.6], [-61, -54.6], [-52, -57], [-42, -56.4], [-31, -52.6], [-15, -45.4], [0, -38.4], [14, -31.6], [26, -24], [36, -14.6], [44, -5], [49.6, 3]];
const FR_FOLD = [[-37.6, -44.4], [-30, -43.4], [-20, -39.4], [-8, -32.6], [5, -25], [18, -17], [27, -9.8], [33.6, -3.4]];
const FR_SKIN = () => relief({
  base: FR_BODY,
  step: 1.1,
  row: 0.66,
  tol: 5,
  color: [126, 144, 62],
  cool: [0.9, 0.96, 0.86],
  warm: [1.03, 1.02, 0.94],
  contrast: 0.56,
  dim: 0.95,
  ao: 0.085,
  // しめった はだ: せなかは こまかい しわ、わきは つぶつぶ、のどと おなかは なめらか
  rough: (x, y, l) => (l === 3 ? 0 : (noise(x * 0.8, y * 0.8 + l * 9) - 0.5) * (l ? 0.3 : x < -38 ? 0.16 : 0.55) + (noise(x * 0.22 + 7, y * 0.22) - 0.5) * 0.6),
  gleam: (x, y, l) => (l === 3 ? 0.1 : 0.1 + 0.16 * smooth(noise(x * 0.4 + 3, y * 0.4) * 2.4 - 0.6)),
  over: [
    { pts: FR_LEG, root: [67, -13, 46, 15], lift: 13, out: 1, sink: 0.3, k: 1.05, relief: [
      { L: [[-5, 33], [6, 29.4], [20, 23.4], [38, 18.6], [56, 17], [71, 19.6], [82, 27]], w: 3.2, h: 2.8, groove: true }, // ももと すねの あいだ
      { e: [27, 9, 15, 8, -0.6], h: 2.6 }, { e: [34, 33, 26, 7, -0.16], h: 2 }, { e: [4, 39, 7, 7], h: 1.4 },
    ] },
    { pts: FR_ARM, root: [-13, -14, -7, 13], lift: 11, out: 1, sink: 0.18, relief: [
      { e: [-6, 17, 6, 6], h: 1.4 }, { L: [[-10, 27], [-15, 34], [-20, 41]], w: 2, h: 0.8, groove: true },
    ] },
    // なきぶくろ: あごの はしの 皮が のびて ふくらむ。上の つけねでは からだの 高さに とける（はりつけた ボタンに 見せない）
    { pts: ell(...FR_SAC.slice(0, 2), FR_SAC[2], FR_SAC[2] * 0.96, 18), root: [-25, -23, -21.6, -10], lift: 17, out: 1, sink: 0.55, k: 1.15 },
  ],
  relief: [
    { e: [-46.6, -49.6, 10.4, 9.6], h: 3.6 }, // 目の もり上がり
    { e: [-50.6, -64, 7, 4.4], h: 1.6 },
    { L: FR_FOLD, w: 2, h: 2.6, side: 0, open: true }, // りょうがわの すじ（下で groove に しない: もり上がり）
    { e: [14, -30, 14, 7, 0.55], h: 2 }, { e: [40, -10, 9, 7, 0.8], h: 2 }, // こしの ほね
    { L: [[-36, -58], [-26, -53], [-12, -46]], w: 4, h: 0.8, groove: true },
    { L: [[-77, -43.4], [-66, -37.4], [-52, -30], [-38, -23.6], [-29, -20.6]], w: 1.3, h: 1.6, groove: true }, // 口
    { L: [[-60, -37], [-47, -30.6], [-35, -26], [-26, -25.4], [-18, -23.4], [-10.6, -17]], w: 2.6, h: 2, side: 0, open: true }, // 口の はしから うでへ のびる すじ
    { e: [0, 8, 14, 20, 0.5], h: 3 }, // ふくらんだ わきばら
    { L: [[5, 2], [7, 12], [5, 22]], w: 4, h: 1, groove: true }, // うでの うしろ
  ],
  paint: [
    // 地の 色: せなかの まんなかは オリーブ、わきは きみどり、おなかは 白
    { L: [[-60, -56], [-30, -52], [10, -34], [40, -8], [58, 14]], w: 10, c: [108, 118, 54], a: 0.75, soft: 0.9 },
    { on: 0, L: [[-24, -26], [-4, -12], [14, 6], [26, 20]], w: 12, c: [158, 168, 82], a: 0.8, soft: 0.8 },
    { on: 0, L: [[-66, -32], [-48, -19], [-32, -4], [-18, 16], [2, 34], [34, 40]], w: [4, 6, 10, 12, 11, 10], c: [232, 228, 208], a: 0.96, soft: 0.7, rag: 0.2 }, // のど・むね・おなか
    { on: 0, L: [[-4, 18], [14, 26]], w: 7, c: [206, 204, 160], a: 0.6, soft: 0.95, rag: 0.3 },
    { on: 1, e: [36, 24, 44, 32], c: [140, 140, 74], a: 0.75, soft: 0.6 }, // あしは せなかより 茶いろっぽい
    { on: 1, L: [[0, 43], [30, 44], [70, 38]], w: 6, c: [182, 174, 114], a: 0.7, soft: 0.9 },
    { on: 1, L: [[-3, 38], [8, 28], [26, 20]], w: 5, c: [158, 160, 84], a: 0.5, soft: 0.95 },
    { on: 2, L: [[-14, 2], [-12, 18], [-16, 34], [-24, 46]], w: 5, c: [206, 204, 168], a: 0.8, soft: 0.8 },
    // すじ（ここでは ふちを ぼかした 下地だけ。はっきりした ふちは あとで 線で 重ねる）
    { on: 0, L: FR_MID, w: 1.2, c: [190, 200, 116], a: 0.7, soft: 0.95 },
    { on: 0, L: FR_FOLD, w: 1.2, c: [186, 166, 108], a: 0.7, soft: 0.9 },
    // 顔: はなから 目を とおる くろい おび、白い うわくちびる
    { on: 0, L: [[-75, -47.6], [-66, -49], [-56, -49]], w: [1, 1.9, 2.4], c: [84, 74, 40], a: 0.7, soft: 0.8 },
    { on: 0, L: [[-38, -42], [-31, -37], [-22, -30]], w: [3, 6, 3], c: [92, 82, 44], a: 0.75, soft: 0.8 }, // こまくの まわりの こい ところ
    { on: 0, L: [[-76, -44.6], [-62, -38], [-48, -31.6], [-36, -26.6], [-27, -25.6], [-18, -23.2], [-11, -17]], w: 1.3, c: [214, 210, 160], a: 0.8, soft: 0.9 },
    { on: 0, L: [[-76, -42.6], [-62, -34.6], [-46, -26.4], [-34, -21.4]], w: [0.8, 1.2, 1.3, 1], c: [206, 198, 150], a: 0.8, soft: 0.6 },
    { on: 0, L: [[-30, -21], [-20, -20], [-9, -15], [-5, -6]], w: 4, c: [112, 110, 62], a: 0.75, soft: 0.9 }, // ふくろの まわりで のびた ひふ（明るいと きいろく 光って 見えた）
    // なきぶくろ: うすい はいしろ。つけねは くちびるの 皮の 色から つながる
    { on: 3, e: [-20.6, -7.4, 17, 17], c: [190, 190, 181], a: 1, soft: 0.1 },
    { on: 3, e: [-21.6, -20.6, 12, 5.4, 0.15], c: [132, 130, 84], a: 0.9, soft: 0.95 },
    { on: 3, e: [-14, 1, 9, 6, -0.7], c: [176, 178, 176], a: 0.6, soft: 0.95 },
  ],
});
const frFar = (pts, relief1, paint) => relief({
  base: pts, step: 1.25, row: 0.85, tol: 4.5, color: [124, 136, 66], cool: [0.9, 0.95, 0.86], dim: 0.78, relief: relief1, paint,
  rough: (x, y) => (noise(x * 0.5, y * 0.5) - 0.5) * 0.6, gleam: () => 0.06,
});
// ゆび 1本: くらい ふち → はだの 色 → 上の うすい 光。ふしで すこし 太く する
function frDigit(ctx, pts, w, far, foot = false) {
  const S = snake(pts, [foot ? w * 0.5 : w, w * 0.8, w * 0.92, w * 0.62, w * 0.34], 20).outline;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  shape(ctx, S, lgrad(ctx, a[0], a[1], b[0], b[1], far ? ['#767a46', '#8b8a58', '#9c9768'] : foot ? ['#74753f', '#8f8d55', '#a9a170', '#bfb488'] : ['#8f9054', '#a9a46e', '#c2b88c']),
    foot ? lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(56,54,28,0)', 'rgba(60,56,30,0.5)', 'rgba(66,62,34,0.65)', 'rgba(70,66,38,0.65)']) : far ? 'rgba(48,48,26,0.6)' : 'rgba(70,66,38,0.65)', 0.22); // 足の ゆびの つけねは こうに とけこませる
  stroke(ctx, (foot ? pts.slice(1) : pts).map(([x, y]) => [x - 0.1, y - w * 0.16]), far ? 'rgba(220,218,176,0.16)' : 'rgba(255,252,226,0.3)', w * 0.26);
}
// 手（前足の ゆびは 4本。水かきは ない）
function frHand(ctx, tips, root, w, far) {
  shape(ctx, ell(root[0] - 1.4, root[1] + 0.5, w * 1.05, w * 0.72, 14, 0.5), far ? '#6f7342' : '#90905a', far ? 'rgba(48,48,26,0.5)' : 'rgba(70,66,38,0.5)', 0.22);
  tips.forEach(([x, y, k = 0], i) => {
    const r = [root[0] - 2.4 + Math.abs(i - 1) * 0.9, root[1] + (i - 1.3) * 1.15];
    const m = (t, q = 0) => [mix(r[0], x, t), mix(r[1], y, t) - q];
    frDigit(ctx, [r, m(0.34, 0.9 + k), m(0.62, 1.1 + k), m(0.84, 0.4 + k * 0.5), [x, y]], w, far);
  });
}
// 目: 金いろの にじと、よこに 長い ひとみ。上は まぶたの ひふが かぶさり、うすい ふちどりが まわる
function frEye(ctx) {
  const [x, y] = [-47.4, -49.2];
  ctx.fillStyle = rgrad(ctx, x, y + 0.6, 10.4, ['rgba(34,30,16,0.8)', 'rgba(34,30,16,0.75)', 'rgba(34,30,16,0.5)', 'rgba(34,30,16,0)']);
  ctx.fillRect(x - 11, y - 10, 22, 22);
  const O = ell(x, y, 7.5, 7.1, 22, 0.1);
  shape(ctx, O, lgrad(ctx, x - 5, y - 6, x + 4, y + 7, ['#8f8a4c', '#c9bf80', '#e6deaa']));
  const I = ell(x - 0.2, y, 6.6, 6.2, 22, 0.1);
  shape(ctx, I, rgrad(ctx, x - 0.4, y, 6.8, ['#b98a34', '#c79a3e', '#a87a2c', '#5b3d18']), '#20160a', 0.45);
  within(ctx, I, () => {
    // 金いろに こい 点が ちり、まんなかを よこに くらい 帯が とおる
    const rnd = seeded(2831);
    for (const [c, n] of [['rgba(247,214,120,0.75)', 110], ['rgba(60,36,14,0.6)', 120]]) {
      ctx.beginPath();
      for (let q = 0; q < n; q++) {
        const t = rnd() * PI * 2;
        const a = 3.4 + rnd() * 2.8;
        const [u, v] = [x - 0.2 + Math.cos(t) * a, y + Math.sin(t) * a * 0.94];
        ctx.moveTo(u, v);
        ctx.lineTo(u + (rnd() - 0.5) * 0.7, v + (rnd() - 0.5) * 0.5);
      }
      ctx.strokeStyle = c;
      ctx.lineWidth = 0.3;
      ctx.stroke();
    }
    ctx.fillStyle = lgrad(ctx, x, y - 1.8, x, y + 2, ['rgba(50,28,10,0)', 'rgba(50,28,10,0.6)', 'rgba(50,28,10,0)']);
    ctx.fillRect(x - 7, y - 1.8, 14, 3.8);
    shape(ctx, ell(x - 0.4, y + 0.1, 4.3, 2.75, 20, 0.1), '#090705', 'rgba(238,200,104,0.8)', 0.34);
    ctx.fillStyle = lgrad(ctx, x, y - 6.4, x, y - 0.6, ['rgba(12,8,4,0.8)', 'rgba(12,8,4,0)']);
    ctx.fillRect(x - 8, y - 8, 16, 8);
    shape(ctx, ell(x - 2.3, y - 2, 1.1, 0.8, 12, -0.5), 'rgba(255,255,255,0.88)');
    shape(ctx, ell(x + 1.8, y + 3.5, 1.8, 0.5, 12, -0.3), 'rgba(214,226,240,0.3)');
  });
  // 上まぶた: 目の もり上がりの はだが そのまま かぶさる（べつの ぼうしに 見せない ため、うすい かげと ふちだけ）
  shape(ctx, [[-55.4, -49.6], [-54, -53.8], [-49.4, -56.6], [-43.6, -55.6], [-40, -51.6], [-39.6, -47.8], [-41.4, -51], [-44.6, -53.4], [-48.6, -54.3], [-52.6, -52.8]], lgrad(ctx, -54, -57, -41, -50, ['#8d9a4e', '#727c3a', '#4a5026']));
  stroke(ctx, [[-52.6, -54.9], [-49, -56.4], [-45.4, -56]], 'rgba(255,255,236,0.34)', 0.6);
}
// まだら 1つずつを、ゆがんだ 形の 線で 重ねる（明るさの マスで ぬると、ふちが 階段に 見えた）
function frBlots(ctx, R, key, list) {
  const shapes = once(key, () => list.map(([on, x, y, rx, ry, rot], i) => {
    const [c, s] = [Math.cos(rot), Math.sin(rot)];
    return Array.from({ length: 18 }, (_, k) => {
      const t = (k / 18) * PI * 2;
      const r = 0.5 + noise(i * 7.3 + Math.cos(t) * 1.9 + 20, i * 3.1 + Math.sin(t) * 1.9 + 20);
      let [u, v] = [Math.cos(t) * rx * r, Math.sin(t) * ry * r];
      [u, v] = [u * c - v * s, u * s + v * c];
      for (let n = 0; n < 9 && !(R.deep(x + u * 1.06, y + v * 1.06) && R.lay(x + u * 1.06, y + v * 1.06) === on); n++) { u *= 0.86; v *= 0.86; } // となりの 部分へ はみ出さない
      return [x + u, y + v];
    });
  }));
  shapes.forEach((P, i) => {
    const [, x, y, rx] = list[i];
    const ink = (px, py, k, a) => { const f = clamp(R.sh(px, py), 0.35, 1.2) * k; return css(FR_DARK[0] * f, FR_DARK[1] * f, FR_DARK[2] * f, a); };
    shape(ctx, P, lgrad(ctx, x - rx, y - rx, x + rx, y + rx, [ink(x - rx, y - 1, 1.5, 0.93), ink(x, y, 1, 0.95), ink(x + rx, y + 1, 1, 0.95)]), ink(x, y, 1.9, 0.5), 0.5);
  });
}
// もよう: ふちの はっきりした まだらを 1つずつ 線の 形で 重ねる（明るさの マスで ぬると、ふちが 階段に 見えた）
function frPattern(ctx, R) {
  const ink = (c, x, y, a) => { const f = clamp(R.sh(x, y), 0.3, 1.25); return css(c[0] * f, c[1] * f, c[2] * f, a); };
  frBlots(ctx, R, 'frogBlots', FR_BLOTS);
  // すじ: 1本の 形に して、よこむきの グラデーションで 場所ごとの 明るさを かける（短く 切って つなぐと つぎめが 見えた）
  const ribbon = (key, L, W, c, a, rough = 0.16) => {
    const [Q, tones, x0, x1] = once(key, () => {
      const P = dense(L, 6, false);
      const n = P.length - 1;
      const side = (k) => P.map((m, i) => {
        const [p, q] = [P[Math.max(0, i - 1)], P[Math.min(n, i + 1)]];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const at = (i / n) * (W.length - 1);
        const w = mix(W[Math.floor(at)], W[Math.min(W.length - 1, Math.floor(at) + 1)], at % 1) * (1 + rough * 2 * (noise(i * 0.45 + k * 9 + 15, k * 4 + 9) - 0.5));
        return [m[0] - ((q[1] - p[1]) / l) * w * k, m[1] + ((q[0] - p[0]) / l) * w * k];
      });
      const t = Array.from({ length: 11 }, (_, i) => { const m = P[Math.round((i / 10) * n)]; return [(m[0] - P[0][0]) / (P[n][0] - P[0][0]), clamp((R.sh(...m) + R.sh(m[0] + 2, m[1] + 1) + R.sh(m[0] - 2, m[1] - 1)) / 3, 0.4, 1.06)]; });
      return [side(-1).concat(side(1).reverse()), t, P[0][0], P[n][0]];
    });
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    for (const [t, f] of tones) g.addColorStop(clamp(t), css(c[0] * f, c[1] * f, c[2] * f, a));
    ctx.beginPath();
    Q.forEach(([x, y], k) => ctx[k ? 'lineTo' : 'moveTo'](x, y));
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  };
  ribbon('frR1', [[-75.8, -48.2], [-70, -49.2], [-63, -49.6], [-55, -49.4]], [0.2, 1.1, 1.6, 2], [74, 62, 36], 0.9, 0.3); // はなから 目へ
  // こまくの まわりの こい ところ（目の うしろから うでの 上まで 1つの 形）
  shape(ctx, [[-40.4, -43], [-36, -43], [-30, -42], [-23, -38.8], [-16.4, -34.4], [-11, -29], [-9.6, -23], [-12.6, -20.4], [-16.6, -25.4], [-22, -29], [-29, -29.4], [-35.6, -31.4], [-39.8, -36.4]], lgrad(ctx, -38, -42, -12, -22, ['#55482a', '#4b3c22', '#2d281a']), 'rgba(70,62,30,0.4)', 0.6);
  ribbon('frR4', [[-20, -37.2], [-8, -30.2], [5, -22.6], [18, -14.6], [26, -7.8], [32, -2]], [0.6, 1.1, 0.7, 1.2, 0.8, 0.1], FR_DARK, 0.8, 0.6); // もり上がった すじの 下の くろい ふち
  ribbon('frFold', FR_FOLD, [0.3, 1.3, 1.6, 1.6, 1.6, 1.5, 1.2, 0.2], [212, 186, 128], 0.95);
  stroke(ctx, FR_FOLD.slice(1, 7).map(([x, y]) => [x + 0.3, y - 0.7]), 'rgba(255,246,214,0.35)', 0.5); // もり上がりの 上の 光
  ribbon('frMid', FR_MID, [0.3, 1, 1.3, 1.5, 1.6, 1.7, 1.8, 1.8, 1.8, 1.7, 1.5, 1.1, 0.1], [214, 219, 146], 0.95);
  ribbon('frLip', [[-77, -45], [-64, -38.6], [-50, -32], [-38, -26.8], [-28, -25.4], [-19, -23.4], [-11, -17.6]], [0.3, 1.2, 1.5, 1.5, 1.4, 1.6, 0.4], [230, 224, 184], 0.94);
  ribbon('frMouth', [[-77.4, -43.8], [-66, -37.6], [-52, -30.2], [-38, -23.9], [-30, -21.2]], [0.2, 0.36, 0.42, 0.42, 0.2], [58, 46, 28], 0.95);
  for (const [x, y, rx, ry, k] of [[-66.6, -43.4, 2, 0.7, 1], [-59, -40, 2.6, 0.9, 2], [-51, -37.2, 1.7, 0.8, 3], [-44, -34, 1.9, 0.7, 4]]) shape(ctx, ell(x, y, rx, ry, 9, 0.45).map(([u, v], i) => [u + noise(i, k) - 0.5, v + (noise(i + 9, k) - 0.5) * 0.6]), ink([64, 56, 30], x, y, 0.85));
  // つぶつぶの はだと 小さい ぬれた 光（わきと せなかに 多い）
  const dots = once('frogDots', () => {
    const rnd = seeded(2841);
    const [d, l, w] = [[], [], []];
    for (let q = 0; q < 3400; q++) {
      const [x, y] = [-60 + rnd() * 140, -66 + rnd() * 118];
      const k = rnd();
      if (!R.deep(x, y) || R.lay(x, y) === 3) continue;
      const f = R.sh(x, y);
      if (k < 0.42) d.push(x, y, 0.16 + rnd() * 0.24);
      else if (k < 0.9) l.push(x - 0.1, y - 0.14, 0.12 + rnd() * 0.2);
      else if (f > 0.98) w.push(x, y, 0.16 + rnd() * 0.32);
    }
    return [[d, 'rgba(40,42,16,0.26)'], [l, 'rgba(238,240,176,0.3)'], [w, 'rgba(255,255,255,0.55)']];
  });
  for (const [list, c] of dots) {
    ctx.beginPath();
    for (let i = 0; i < list.length; i += 3) { ctx.moveTo(list[i] + list[i + 2] * 1.3, list[i + 1]); ctx.ellipse(list[i], list[i + 1], list[i + 2] * 1.3, list[i + 2] * 0.8, 0.5, 0, PI * 2); }
    ctx.fillStyle = c;
    ctx.fill();
  }
}
export const frog = {
  group: 'frog', level: 2, similar: ['crocodile', 'snake'],
  box: [-82, -72, 91, 74],
  draw(ctx) {
    const skin = once('frog', FR_SKIN);
    const leg2 = once('frogL2', () => frFar(FR_LEG2, [{ e: [68, 2, 10, 16, -0.4], h: 2 }, { L: [[56, -20], [66, -4], [70, 18]], w: 3, h: 1.6, groove: true }], [
      { L: [[46, -14], [56, 6], [66, 30]], w: 8, c: [60, 62, 34], a: 0.7, soft: 0.95 },
    ]));
    const arm2 = once('frogA2', () => frFar(FR_ARM2, [{ e: [-35, 16, 5, 6], h: 1.2 }], [
      { L: [[-28, -4], [-32, 8]], w: 10, c: [70, 70, 46], a: 0.75, soft: 0.95 }, { L: [[-40, 14], [-46, 30], [-56, 38]], w: 4, c: [190, 188, 146], a: 0.7, soft: 0.9 },
    ]));
    // 水ぎわ: ほそい 線だけ
    shape(ctx, ell(26, 53, 58, 5, 40), 'rgba(60,66,44,0.13)');
    shape(ctx, ell(-44, 45, 26, 3.6, 30), 'rgba(60,66,44,0.1)');
    for (const [x0, x1, y, a] of [[-80, -52, 52.6, 0.5], [-72, -28, 60, 0.42], [34, 88, 61, 0.4], [-58, -30, 67, 0.34]]) stroke(ctx, [[x0, y], [mix(x0, x1, 0.3), y + 0.9], [mix(x0, x1, 0.65), y - 0.5], [x1, y + 0.3]], `rgba(96,140,164,${a})`, 0.6);
    paintRelief(ctx, leg2);
    frBlots(ctx, leg2, 'frogB2', FR_BLOTS2);
    frHand(ctx, [[-71, 37.6, 0.6], [-74.6, 41.6, 0.6], [-68.4, 45.4], [-58, 47]], [-52, 38.4], 3.7, true);
    paintRelief(ctx, arm2);
    frBlots(ctx, arm2, 'frogB3', FR_BLOTS3);
    frSac2(ctx);
    frFoot(ctx);
    paintRelief(ctx, skin);
    frHand(ctx, [[-44.6, 41.4, 0.8], [-48, 46.4, 0.8], [-41.4, 51.4, 0.3], [-29.4, 53.4]], [-23.6, 43], 4.4, false);
    frPattern(ctx, skin);
    frSkinBits(ctx);
    frEye(ctx);
  },
};
// むこうの なきぶくろ: のどの むこうから ふくらんで 見える。手前より くらく、光は 上だけ
function frSac2(ctx) {
  const [x, y, r] = FR_SAC2;
  const P = ell(x, y, r, r * 0.97, 20);
  shape(ctx, P, rgrad(ctx, x - 5, y - 2, r * 1.5, ['#cbc9bd', '#b6b4a8', '#908f84', '#706f66']), 'rgba(92,92,82,0.35)', 0.3);
  within(ctx, P, () => {
    ctx.fillStyle = lgrad(ctx, x + r, y - r, x - r * 0.2, y + r * 0.1, ['rgba(54,52,38,0.75)', 'rgba(54,52,38,0)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  for (const L of [[[x - 2, y - 5], [x - 5, y], [x - 4, y + 6]], [[x - 5, y], [x - 9, y + 3]]]) stroke(ctx, L, 'rgba(120,92,88,0.28)', 0.3);
  shape(ctx, ell(x - 7, y - 1.4, 1.5, 0.9, 12, -0.8), 'rgba(255,255,255,0.45)');
}
// うしろ足: かかとから 前へ のびる 長い 足と 5本の ゆび、そのあいだの ひろい 水かき
function frFoot(ctx) {
  const toes = [ // 内がわ → 外がわ。4ばんめが いちばん 長い
    [[28, 50], [17, 49.8], [8, 49.6], [-1, 50.4], [-7.4, 52.4]],
    [[28, 51], [14, 52], [2, 52.8], [-9, 54.6], [-17, 57.4]],
    [[29, 52], [15, 55], [2, 57.6], [-11, 60.6], [-21.6, 64]],
    [[30, 53], [19, 58], [9, 61.6], [-1.4, 65.2], [-10.4, 69]],
    [[33, 53.6], [25, 59], [18.4, 62.8], [11, 66.6], [4, 70.4]],
  ];
  // 水かき: ゆびさきの 間が くぼむ うすい まく
  const web = [[34, 49], ...[0, 1, 2, 3, 4].flatMap((i) => {
    const t = toes[i];
    const a = [mix(t[3][0], t[4][0], 0.5), mix(t[3][1], t[4][1], 0.5), 1];
    if (i === 4) return [a];
    const n = toes[i + 1];
    return [a, [(t[3][0] + n[3][0]) / 2 + 4.4, (t[3][1] + n[3][1]) / 2 - 0.4]];
  }), [27, 62], [40, 56]];
  shape(ctx, web, lgrad(ctx, 34, 50, -8, 60, ['#5c5c3a', '#85805c', '#a79a78']), 'rgba(66,58,36,0.6)', 0.3);
  within(ctx, web, () => {
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4]]) for (const q of [0.3, 0.6]) stroke(ctx, [1, 2, 3].map((k) => [mix(toes[a][k][0], toes[b][k][0], q), mix(toes[a][k][1], toes[b][k][1], q)]), 'rgba(84,74,42,0.3)', 0.25);
  });
  // 足の こう（かかと → ゆびの つけね）。もようは ふぞろいの まだら（わに すると しっぽに 見えた）
  const F = [[82, 32], [84.6, 38], [80.6, 44.4], [68, 49], [55, 53], [42, 57], [31, 59.4], [22, 58], [22.6, 51], [40, 44], [60, 38]];
  shape(ctx, F, lgrad(ctx, 50, 44, 53, 57, ['#84863f', '#7c7b41', '#4a4828']), 'rgba(50,48,26,0.35)', 0.25);
  within(ctx, F, () => {
    for (const P of [[[70, 42], [75, 41.6], [75.6, 47.4], [70.6, 48.6], [68, 45.4]], [[58, 45], [63, 46], [62, 49.4], [57.6, 49.6], [55.4, 47.4]], [[44, 50], [49.4, 50], [51.4, 54.4], [45, 56.8], [42.4, 53.4]], [[34, 50.4], [37.6, 51.6], [36, 55], [32, 54.6]]]) shape(ctx, P, 'rgba(40,36,25,0.88)');
    ctx.fillStyle = lgrad(ctx, 52, 41, 55.4, 51, ['rgba(30,30,14,0.6)', 'rgba(30,30,14,0)']); // すねが おとす かげ
    ctx.fillRect(22, 28, 66, 34);
    const rnd = seeded(2847);
    for (const c of ['rgba(36,36,16,0.3)', 'rgba(236,234,170,0.3)']) for (let q = 0; q < 60; q++) { const x = 26 + rnd() * 58; disc(ctx, x, 59 - (x - 26) * 0.36 - rnd() * 9, 0.14 + rnd() * 0.16, c); }
  });
  for (const t of toes) frDigit(ctx, t, 3.5, false, true);
}
function frSkinBits(ctx) {
  // こまく: はだと 同じ 高さの うすい まく。ほそい ふちと、まんなかの くぼみだけ（つやの ある 玉に しない）
  const [tx, ty] = [-30.2, -35.4];
  const T = ell(tx, ty, 4.9, 5.2, 20, 0.35);
  shape(ctx, T, lgrad(ctx, tx - 3, ty - 5, tx + 3, ty + 5, ['#5a4127', '#7f5d39', '#96724a']));
  within(ctx, T, () => {
    ctx.fillStyle = rgrad(ctx, tx + 0.4, ty + 0.4, 2.6, ['rgba(60,42,26,0.4)', 'rgba(60,42,26,0)']);
    ctx.fillRect(tx - 5, ty - 5, 10, 10);
  });
  shape(ctx, T, null, 'rgba(190,164,106,0.5)', 0.5);
  stroke(ctx, [[tx - 4.2, ty + 2.4], [tx - 4.5, ty - 0.6], [tx - 3, ty - 3.8], [tx + 0.4, ty - 4.8]], 'rgba(34,24,14,0.4)', 0.8);
  // はなの あな
  shape(ctx, [[-71.4, -49.4], [-69.6, -50.4], [-68.4, -49.6], [-69.8, -48.8]], '#15110a');
  stroke(ctx, [[-71.6, -50.2], [-69.6, -51.2], [-67.8, -50.4]], 'rgba(226,226,170,0.6)', 0.45);
  // なきぶくろの うすい まく: むこうが すける あかるい ふち・ほそい 血の すじ・ぬれた 光
  const [x, y, r] = FR_SAC;
  stroke(ctx, Array.from({ length: 15 }, (_, i) => { const t = -0.62 + (i / 14) * 4.1; return [x + Math.cos(t) * (r - 0.1), y + Math.sin(t) * (r * 0.96 - 0.1)]; }), 'rgba(104,104,92,0.5)', 0.5); // 下と よこの ふちだけ（上は ひふに つながるので 線を 引かない）
  within(ctx, ell(x, y, r, r * 0.96, 18), () => {
    ctx.fillStyle = rgrad(ctx, x - 3, y - 3, r * 1.2, ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0)', 'rgba(70,72,70,0.28)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = rgrad(ctx, x + 5, y + 8, 7, ['rgba(255,252,240,0.4)', 'rgba(255,252,240,0)']); // うらから もれる 光
    ctx.fillRect(x - 3, y, 16, 15);
    for (const L of [[[x - 3, y - 12], [x - 6, y - 5], [x - 5, y + 3], [x - 8, y + 8]], [[x + 3, y - 12], [x + 5, y - 5], [x + 3, y + 2], [x + 6, y + 8]], [[x + 5, y - 5], [x + 9, y - 1], [x + 10, y + 3]], [[x - 6, y - 5], [x - 10, y - 2], [x - 11, y + 3]]]) stroke(ctx, L, 'rgba(146,110,104,0.3)', 0.3);
    for (let i = 0; i < 5; i++) stroke(ctx, [[x - 7 + i * 3.4, y - r * 0.95], [x - 8 + i * 4, y - r * 0.74], [x - 8.6 + i * 4.4, y - r * 0.55]], 'rgba(96,88,60,0.26)', 0.35); // つけねで よる しわ
    shape(ctx, ell(x - 6, y - 4, 2.2, 1.2, 14, -0.8), 'rgba(255,255,255,0.4)');
    shape(ctx, ell(x - 1.4, y - 7.6, 0.9, 0.6, 10, -0.4), 'rgba(255,255,255,0.6)');
  });
}

export const SPECIES = { bandedMongoose, frog };
// 印の 場所（もじの じゅんばんと 同じ 数）。3つめは 名前を だす がわ
export const MARK_POINTS = {
  bandedMongoose: [[27, -36, 1], [-89, -29.4, -1], [90, 23, 1], [-59, 36, -1]],
  frog: [[0, -38.4, 1], [18, -17, 1], [-20, -2, -1], [0, 57.6, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
