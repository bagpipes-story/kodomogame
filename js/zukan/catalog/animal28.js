// catalog/animal28.js — どうぶつの ずかん画（2種: シママングース・トノサマガエル）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// マングースは 棒の あし・たるの どうに、カエルの こまくと なきぶくろは はりつけた ボタンに 見えやすいので、つなぎめと 太さの かわりかたに 気を つける。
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
    const rag = p.rag ?? 0; // もようの ふちを ふぞろいに する（きれいな だ円や おびの ままだと、シールを はった ように 見える）
    const fq = p.fq ?? 0.3;
    if (p.L) {
      const L = dense(p.L, 3, false);
      const W = p.w;
      const wide = Math.max(...(Array.isArray(W) ? W : [W]));
      lineBox(L, wide * (1 + soft) * (1 + rag), mask, (c, d0, side, at0) => {
        const at = Math.min(at0, 0.9999); // ちょうど 1 だと 1つ 前の 太さに もどり、線の はしが 四角い だんに なる
        const d = rag ? d0 / (1 + rag * 2 * (noise((c % nx) * st * fq + 40, Math.floor(c / nx) * st * fq + 40) - 0.5)) : d0;
        const w = Array.isArray(W) ? mix(W[Math.floor(at * (W.length - 1))], W[Math.floor(at * (W.length - 1)) + 1], (at * (W.length - 1)) % 1) : W;
        put(c, (p.a ?? 1) * smooth((1 + soft - d / Math.max(0.01, w)) / (2 * soft)) * (p.fade ? smooth((1 - at) / p.fade) : 1)); // fade ＝ さいごの この わりあいで うすく きえる（しまの 下の はし）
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
function hairs(R, n, seed, flow, { len = 3, light = 0.16, dark = 0.2, where = null, calm = null, area = R.area } = {}) { // calm ＝ 場所ごとの めだちかた（顔は 毛が みじかく しずかに）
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
    const k = calm ? calm(x, y) : 1;
    const f = c > 0.5 ? 1 + light * k * (c - 0.3) * 1.6 : 1 - dark * k * (0.7 - c) * 1.6;
    const tone = (v) => Math.min(255, Math.round((v * f) / 7) * 7);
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
    const tone = (v) => Math.min(255, Math.round((v * f) / 10) * 10);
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

// けものの 目: くらい 玉の 上を、上まぶたの やわらかい かげが ななめに かくす。目がしらは はなの ほうへ ほそく のびる。
// まんまるの 玉に 光を つけると ボタンや ぬいぐるみの 目に、まゆや 目じりの 線を 引くと 人の 目に 見える
function beastEye(ctx, x, y, r, tilt, { iris = '#3a2216', rim = '#1c100c', lid = '120,92,74' } = {}) {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const P = (u, v) => [x + (u * c - v * s) * r, y + (u * s + v * c) * r];
  const open = (k) => [P(-1.4 * k, 0.34), P(-0.84 * k, -0.4 * k), P(-0.1, -0.76 * k), P(0.7 * k, -0.6 * k), P(1.12 * k, 0.04), P(0.82 * k, 0.64 * k), P(0.06, 0.9 * k), P(-0.8 * k, 0.68 * k)];
  for (const [k, a] of [[1.54, 0.05], [1.44, 0.06], [1.34, 0.08], [1.24, 0.12], [1.14, 0.2], [1.06, 0.4]]) shape(ctx, open(k), `rgba(40,24,18,${a})`); // まぶたの ふちの くらい はだ（だんだん とける）
  const O = open(1);
  shape(ctx, O, rim);
  within(ctx, O, () => {
    disc(ctx, x + r * 0.06, y + r * 0.1, r * 0.92, rgrad(ctx, x + r * 0.16, y + r * 0.42, r * 0.95, [iris, iris, '#150c08']));
    disc(ctx, x + r * 0.02, y + r * 0.06, r * 0.5, '#080505');
    const [p, q] = [P(0, -0.8), P(0.06, 0.36)];
    ctx.fillStyle = lgrad(ctx, p[0], p[1], q[0], q[1], ['rgba(12,7,5,0.95)', 'rgba(12,7,5,0.6)', 'rgba(12,7,5,0)']); // 上まぶたが 玉に おとす かげ
    ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  });
  const g = P(-0.24, -0.16);
  disc(ctx, g[0], g[1], r * 0.12, 'rgba(255,255,255,0.78)');
  stroke(ctx, [P(-0.9, -0.62), P(-0.1, -1.02), P(0.84, -0.8)], `rgba(${lid},0.4)`, r * 0.26); // 上まぶたの あつみ（はだと 同じ 色）
}
// ---------- シママングース ----------
// 写真で はかった 比（かたの 高さ ＝ 1）: どう（むね〜しり）1.3、どうの 太さ 0.55、あしの どうから 下 0.49、あし首の 太さ 0.11、せなかの もり上がりは かたより 0.05 高い だけ、
//   しっぽ 0.9、はなさき〜みみの うしろ 0.45、みみの 高さ 0.14。
//   この 絵 → 1.36、0.56、0.48、0.11、0.06、0.93、0.52、0.16（小さい 絵でも 顔が わかる ように、あたまだけ すこし 大きい。あしは これより 長く 太いと 子グマに 見える）。
// 立って 見はる しせいは、影に すると ミーアキャットと 見分けが つかない。
// ひくく ながい からだで 手前の まえあしを 上げて 小走りする しせいなら、しま・とがった はな・しっぽ・ながい つめが ぜんぶ 見える。
// せなかを 高く 丸めると クマや ハナグマに 見えるので、ほぼ たいらに する。
const MON_BODY = [
  // はな → ひたい → くび → せなか → しり
  [-90, -28.6], [-88.6, -31.4], [-84.6, -33.2], [-79.4, -37], [-73.6, -40.8], [-67, -43], [-60, -43.6], [-52.6, -41.6], [-45, -38.4], [-36, -36], [-26, -36], [-13, -37.8],
  [2, -40], [17, -41.2], [31, -39.8], [43.6, -34.4], [53, -25.6], [60, -15],
  // しっぽ（上がわ → 先 → 下がわ）
  [66.4, -4.4], [74.4, 6.4], [85, 16], [98, 22.8], [112, 26.6], [123.6, 27.4], [112, 30.6], [97, 30], [83, 25.8], [71.4, 18.4], [62, 11],
  // おなか → むね → のど → あご
  [52, 7], [40, 3.4], [27, 1.6], [12, 2.4], [-4, 4.8], [-18, 7], [-31, 7], [-41.6, 1.6], [-48.6, -7], [-54, -15], [-61, -20.4], [-69, -22], [-77, -22], [-83.6, -22.6], [-87.6, -24.8],
];
// あしは ひざ・かかと・手くびで 太さを かえる（同じ 太さの 柱に すると、クマの 子に 見える）
const MON_HIND = [
  [25, -12], [23, -3], [25.4, 5.2], [31, 11.6], [38.2, 17], [43.8, 22.2], [46.2, 27.4], [45.8, 32], [43.2, 35.6], [39.8, 37.6], [37.8, 40.2], [39.2, 42], [44.6, 42.6], [51, 41.8],
  [53.4, 38.6], [53.6, 33.4], [55, 28.5], [57.8, 24], [57.8, 17.6], [57.4, 7.6], [59.4, -4], [57, -17], [46, -25], [34, -22],
];
const MON_HIND2 = [[44, -6], [20, -6], [13.8, 1], [14.6, 7.6], [18, 14.7], [22.2, 21.5], [23.4, 27], [21.4, 31.6], [15.2, 34.7], [8.8, 36.6], [5, 38.6], [6.6, 40.4], [13, 40.6], [24.4, 40], [29.8, 37.5], [31.6, 32.5], [31.2, 26], [33.2, 18.7], [38, 10.4]];
const MON_FORE2 = [[-41, -4, 1], [-40.2, 5.8], [-38.2, 14.1], [-36.4, 22.4], [-35.3, 29.8], [-35.8, 34.4], [-38, 37], [-39.2, 39.3], [-36, 40.7], [-29, 40.6], [-26.7, 36.6], [-26.9, 29.8], [-26.4, 22.4], [-23.9, 13.2], [-18, 4, 1]];
const MON_FORE = [[-38, -20], [-40, -9.6], [-39, -0.4], [-42, 5.8], [-47.6, 9.4], [-53, 12.8], [-56.8, 16.6], [-58.8, 21], [-60.4, 25.2], [-59.2, 28], [-56, 28.2], [-53.2, 25], [-50.8, 20.6], [-44.6, 16.8], [-36.4, 13.6], [-27, 9.6], [-20, 3.4], [-16, -7], [-15, -19], [-21, -28], [-32, -28]];
// しま 13本: かたの うしろから しっぽの つけねまで。せなかの まるみに そって おうぎに ひらき、どうの 太さの はんぶんで 毛に まぎれて きえる（長さ・太さ・間かくを ふぞろいに）
const MON_BANDS = [
  // [せなかの 点, わきばらの 点, まがり, 太さ, こさ]
  [[-14.6, -37.6], [-11, -27], 0.8, 1, 0.34], [[-8.6, -38.6], [-4.6, -24], 1, 1.15, 0.5], [[-2.4, -39.4], [2.6, -19.6], 1.2, 1.35, 0.7], [[4, -40.4], [9.6, -21], 1.4, 1.5, 0.86], [[10.2, -41], [17, -15.6], 1.6, 1.65, 0.96],
  [[16.6, -41.3], [24, -18.4], 1.8, 1.6, 1], [[22.8, -41], [31.4, -14.4], 2, 1.7, 1], [[29, -40.3], [37.4, -16.6], 2.1, 1.6, 1], [[35.2, -38.4], [43, -11], 2.1, 1.55, 1], [[41.2, -35.6], [47, -12.6], 1.9, 1.4, 0.96],
  [[46.8, -31.6], [51, -6], 1.6, 1.35, 0.92], [[51.8, -26.8], [54.6, -4], 1.2, 1.2, 0.84], [[56.4, -20.8], [57.8, 0], 0.9, 1.1, 0.72], [[60.8, -13.8], [61, 3], 0.6, 1, 0.52],
];
const monBand = ([a, b, q]) => { const at = (t, k) => [mix(a[0], b[0], t) + q * k, mix(a[1], b[1], t)]; return [[a[0] - 0.4, a[1] - 1.2], at(0.3, 0.7), at(0.62, 1), [b[0], b[1]]]; };
const MON_COAT = () => relief({
  base: MON_BODY,
  step: 1.15,
  row: 0.5,
  tol: 2.4,
  color: [136, 121, 105],
  cool: [0.94, 0.88, 0.86],
  warm: [1.03, 1, 0.95],
  contrast: 0.62,
  over: [
    { pts: MON_HIND, root: [45, -17, 41, 11], lift: 10, out: 1, sink: 0.14, relief: [
      { e: [33, 3, 9, 10, 0.5], h: 1.7 }, { e: [44, -4, 11, 11], h: 1.2 },
      { L: [[56, 16.6], [54.3, 25], [51.2, 33.4]], w: 1.6, h: 1, groove: true }, // けんの みぞ
      { e: [46.6, 39, 4.6, 2.8], h: 0.8 },
    ] },
    { pts: MON_FORE, root: [-27, -26, -27, 0], lift: 12, out: 1, sink: 0.2, relief: [
      { e: [-28, -11, 7, 9], h: 2 }, { e: [-27, 4, 5, 5], h: 1.2 }, { L: [[-36, 6.6], [-44, 11.2], [-51.4, 15.8]], w: 1.8, h: 0.6, groove: true },
      { e: [-55, 17.8, 3.2, 2.8], h: 0.7 }, // 手くび
    ] },
  ],
  relief: [
    { e: [-29, -23, 11, 12], h: 2.8 }, // かた
    { e: [44, -20, 13, 12, 0.5], h: 2.2 }, // こし
    { e: [10, -12, 26, 11], h: 1.8 },
    { L: [[-9, -30], [-8, -14], [-12, 2]], w: 6, h: 1.4, groove: true }, // かたの うしろ
    { L: [[24, 2], [22, -8], [26, -18]], w: 5, h: 1.5, groove: true }, // わきばらの ひだ
    { L: [[-47, -37], [-51, -28], [-52, -18]], w: 6, h: 1.3, side: -1, step: 3 }, // ほおと くびの さかい
    { L: [[-44, -12], [-38, -4], [-36, 4]], w: 4, h: 1.2, groove: true },
    { e: [-84, -27.4, 5, 3.6], h: 1 }, // くちもと
    { e: [-64, -29, 8, 6], h: 1.5 }, // ほお
    { L: [[-87, -26], [-82, -25.4], [-77, -25]], w: 0.9, h: 0.9, groove: true }, // 口
    { L: [[61, -6], [58, 4], [60, 12]], w: 5, h: 1.2, side: -1 }, // しっぽの つけね
  ],
  paint: [
    { L: [[-52, -40], [-34, -35], [-10, -38], [18, -40], [40, -35]], w: 8, c: [120, 106, 92], a: 0.45, soft: 0.95, rag: 0.2 }, // せなかの まんなかは くらい
    { on: 0, L: [[-30, 2], [-8, -3], [14, -5], [36, 0]], w: 9, c: [166, 145, 120], a: 0.6, soft: 0.95 }, // わきばら・おなかは うすい
    { on: 0, L: [[-48, -14], [-38, -2], [-26, 5]], w: 6, c: [158, 128, 100], a: 0.5, soft: 0.95 },
    // しまの あいだは ごましおの 毛より 少しだけ うすい 茶。クリームいろに すると トラや シマウマの もように 見える
    ...MON_BANDS.slice(2).map((b) => ({ L: monBand([b[0], [mix(b[0][0], b[1][0], 0.8), mix(b[0][1], b[1][1], 0.8)], b[2]]).map(([x, y]) => [x - 3.1, y]), w: [1.9, 1.9, 1.6, 1.2], c: [166, 146, 122], a: 0.5 * b[4], soft: 0.9, rag: 0.3, fade: 0.6 })),
    ...MON_BANDS.map((b) => ({ L: monBand(b), w: [b[3], b[3] * 1.05, b[3] * 0.9, b[3] * 0.7], c: [70, 54, 45], a: 0.5 * b[4], soft: 0.8, rag: 0.4, fq: 0.42, fade: 0.5 })),
    ...MON_BANDS.map((b) => ({ L: monBand([b[0], [mix(b[0][0], b[1][0], 0.95), mix(b[0][1], b[1][1], 0.95)], b[2] * 0.95]), w: [b[3], b[3] * 1.1, b[3], b[3] * 0.7], c: [50, 38, 32], a: 0.88 * b[4], soft: 0.55, rag: 0.42, fq: 0.42, fade: 0.55 })), // 上の ほうだけ こい（下の はしを きえる ように）
    { on: 1, e: [40, 8, 14, 12, 0.6], c: [156, 131, 105], a: 0.5, soft: 0.95 },
    { on: 1, L: [[44, 17], [50, 28], [48, 37], [36, 41.8]], w: 8, c: [128, 102, 82], a: 0.8, soft: 0.95 }, // あし先は 赤みの ある 茶。くらく しすぎると 柱に 見える
    { on: 1, L: [[48, 42.6], [35, 42.6]], w: 3.4, c: [84, 64, 52], a: 0.6, soft: 0.95 },
    { on: 2, L: [[-36, 7.6], [-46, 12.2], [-53.4, 17]], w: 8, c: [130, 104, 84], a: 0.75, soft: 0.95 },
    { on: 2, L: [[-56, 22.6], [-58, 29.4]], w: 5, c: [82, 62, 50], a: 0.8, soft: 0.95 },
    { on: 0, L: [[-44, 0], [-34, 7], [-20, 8]], w: 5, c: [100, 82, 66], a: 0.5, soft: 0.95 },
    { L: [[64, 4], [80, 18], [98, 26]], w: 7, c: [126, 106, 86], a: 0.6, soft: 0.95 },
    { L: [[100, 27], [124, 29]], w: 8, c: [46, 35, 30], a: 0.95, soft: 0.95 }, // しっぽの 先
    // 顔: はなづらは 毛が みじかく 赤みの ある 茶、ほおは はいいろ
    { e: [-62, -35, 11, 9], c: [134, 121, 106], a: 0.6, soft: 0.95 },
    { L: [[-88, -28], [-80, -30.6], [-72, -35]], w: [4.4, 5, 4], c: [136, 102, 82], a: 0.8, soft: 0.95 },
    { L: [[-88, -24.4], [-78, -23.4], [-68, -23.6], [-60, -22]], w: 2.6, c: [184, 142, 106], a: 0.75, soft: 0.9 }, // 下あごは うすい だいだい
    { L: [[-87, -31.6], [-80, -35]], w: 1.6, c: [96, 76, 66], a: 0.5, soft: 0.95 },
    { e: [-74.4, -33.4, 4, 3.4, -0.3], c: [112, 84, 68], a: 0.55, soft: 0.95 },
  ],
});
const monFar = (pts, relief1, paint) => relief({ base: pts, step: 1.4, row: 0.9, tol: 3.2, color: [136, 110, 88], cool: [0.94, 0.88, 0.86], dim: 0.78, relief: relief1, paint });
const MON_FLOW = flowOf([
  [-84, -30, 0.1], [-74, -38, -0.5], [-62, -40, 0.1], [-66, -28, 0.3], [-50, -30, 0.6], [-46, -12, 1.1], [-30, -30, 0.5], [-28, -8, 1.2], [-6, -36, 0.1], [0, -14, 0.35], [22, -38, 0.25], [24, -10, 0.45], [10, 3, 0.3],
  [44, -30, 0.8], [44, -8, 1], [34, 8, 0.9], [56, -16, 1.05], [52, 28, 1.7], [42, 43, 2.9], [66, 4, 1], [84, 19, 0.7], [104, 27, 0.2], [-44, 12, 2.6], [-57, 24, 1.9],
]);
// 前足の つめは ほる ための 道具: 少し 長く、手のひらの ほうへ まがる、くらい 角の 色。ゆびを そろえて 重ね、ほぼ 平行に 出す（先を おうぎに ひらいたり 外へ そらせたり すると フォークに 見える）
function monPaw(ctx, toes, far) {
  for (const [x, y, a, l, c, w = 2.6] of toes) {
    const e = [x + Math.cos(a) * l, y + Math.sin(a) * l];
    const q = a - 0.06;
    const p1 = [e[0] + Math.cos(q) * c * 0.5, e[1] + Math.sin(q) * c * 0.5];
    const p2 = [p1[0] + Math.cos(q - 0.5) * c * 0.5, p1[1] + Math.sin(q - 0.5) * c * 0.5];
    shape(ctx, snake([[e[0] - Math.cos(a), e[1] - Math.sin(a)], p1, p2], [w * 0.46, w * 0.36, 0.22], 10).outline, lgrad(ctx, e[0], e[1], p2[0], p2[1], far ? ['#3a2e28', '#5c4d41'] : ['#4a3a30', '#5c4a3c', '#96836c']));
    // ゆび: つけねは 足の こうの 色に とけ、先だけ くらい
    const T = snake([[x, y], [mix(x, e[0], 0.35), mix(y, e[1], 0.35)], [mix(x, e[0], 0.75), mix(y, e[1], 0.75)], e], [w * 0.9, w, w * 1.04, w * 0.66], 12).outline;
    const [t0, t1, t2] = far ? ['rgba(84,65,52,0)', 'rgba(74,57,46,0.9)', '#3b2c24'] : ['rgba(112,88,71,0)', 'rgba(104,81,66,0.95)', '#57433a'];
    shape(ctx, T, lgrad(ctx, x, y, e[0], e[1], [t0, t1, t2]), lgrad(ctx, x, y, e[0], e[1], ['rgba(40,28,22,0)', 'rgba(40,28,22,0.5)', 'rgba(40,28,22,0.6)']), 0.2);
    if (!far) stroke(ctx, [[mix(x, e[0], 0.35) - 0.3, mix(y, e[1], 0.35) - w * 0.2], [mix(x, e[0], 0.8) - 0.3, mix(y, e[1], 0.8) - w * 0.2]], 'rgba(206,176,148,0.1)', w * 0.4);
  }
}
// みみ: 頭の わきに ねた、ひくい 半月の 耳。うしろの ふちは はばが ひろく 頭と 同じ 毛、くらい くぼみは 前の ほそい すきまだけ
// （中に すじを ならべると 手の ひらに、まるい わに すると くまの ぬいぐるみの 耳に 見える）
const MON_EAR = () => relief({
  base: [[-60.6, -39.8], [-58.4, -42.6], [-54.8, -43.6], [-51.2, -42], [-49.4, -38.2], [-49.8, -33.6], [-52.2, -30.8], [-55, -31.2], [-58, -34.4]],
  step: 0.45, row: 0.3, tol: 2.4, far: 4, ao: 0.16, contrast: 0.6, k: 0.8,
  color: [149, 131, 112], cool: [0.94, 0.88, 0.86],
  relief: [
    { e: [-57, -37.4, 2.1, 4.2, -0.22], h: -2.4 },
    { L: [[-59.4, -40.6], [-56.6, -41.2], [-54.4, -38.6], [-54.2, -35]], w: 1.3, h: 0.7, groove: false, side: 1 },
  ],
  paint: [
    { L: [[-57.6, -41.4], [-53.4, -41], [-52.4, -36.4], [-54, -32.6]], w: 1.7, c: [150, 122, 101], a: 0.7, soft: 0.95 }, // ふちの うちがわは 毛が うすく、はだの 赤みが 出る
    { e: [-57, -37.2, 1.5, 3.5, -0.22], c: [46, 32, 27], a: 0.95, soft: 0.85 },
    { L: [[-59.4, -38.2], [-57.6, -38.6], [-56, -37.8]], w: 0.5, c: [118, 92, 76], a: 0.8, soft: 0.95 }, // くぼみの 中の ひだは 1本だけ
  ],
});
function monEar(ctx) {
  const R = once('monEarR', MON_EAR);
  drawHairs(ctx, [['70,55,46', strand(2812, 90, (u, v) => [-52 + u * 3.4, -38 + v * 9, 0.8 + u * 0.4, 1.8])]], 0.26, 0.3); // 耳が くびに おとす かげ
  paintRelief(ctx, R);
  drawHairs(ctx, once('monEarH', () => hairs(R, 900, 2811, (x, y) => (x > -54 ? 1.1 - (y + 38) * 0.05 : 0.3), { len: 1.2, light: 0.24, dark: 0.24, where: (x, y) => (Math.hypot((x + 57) / 2.4, (y + 37.2) / 4.6) < 1 ? 0 : 1) })), 0.15, 0.6);
  // 前と 下の つけねに 頭の 毛を かぶせる（耳の さかいめを かくす）
  drawHairs(ctx, [
    ['164,145,124', strand(2814, 120, (u, v) => [-64 + u * 7 + v * 2.6, -41 + u * 10.4, 0.1 + v * 0.55, 1.9])],
    ['132,113,96', strand(2815, 90, (u, v) => [-64 + u * 7 + v * 2.6, -41 + u * 10.4, 0.1 + v * 0.55, 1.8])],
  ], 0.17, 0.7);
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
  box: [-94, -48, 127, 48],
  draw(ctx) {
    const coat = once('mon', MON_COAT);
    const h2 = once('monH2', () => monFar(MON_HIND2, [{ e: [23, 9, 8, 9, 0.5], h: 1.4 }, { L: [[30, 20.6], [29.8, 28], [26.4, 35.4]], w: 1.5, h: 0.8, groove: true }], [
      { L: [[42, -2], [16, 3]], w: 7, c: [72, 56, 46], a: 0.75, soft: 0.95 }, { L: [[18, 37.2], [3, 40.2]], w: 3, c: [84, 64, 52], a: 0.8, soft: 0.95 },
    ]));
    const f2 = once('monF2', () => monFar(MON_FORE2, [{ e: [-33, 8, 6, 8], h: 1.2 }, { L: [[-29.2, 17.8], [-29.8, 27], [-30, 34.4]], w: 1.4, h: 0.7, groove: true }], [
      { L: [[-40, 3], [-22, 7]], w: 7, c: [72, 56, 46], a: 0.75, soft: 0.95 }, { L: [[-38, 39.3], [-29, 39.3]], w: 3, c: [84, 64, 52], a: 0.8, soft: 0.95 },
    ]));
    shape(ctx, ell(12, 42.2, 62, 2.3, 40), 'rgba(70,58,44,0.13)');
    // むこうの みみ（ひたいの 上に 少しだけ 見える）
    shape(ctx, [[-69.4, -40.4], [-68.8, -42.8], [-66.6, -44.1], [-63.8, -43.8], [-61.6, -41.6]], lgrad(ctx, -68, -46, -63, -41, ['#8a705b', '#64503f']));
    for (const [k, R, s] of [['monH2h', h2, 2801], ['monF2h', f2, 2802]]) {
      paintRelief(ctx, R);
      drawHairs(ctx, once(k, () => hairs(R, 1500, s, (x, y) => (k === 'monF2h' ? 1.6 : y > 31.5 ? 2.8 : 1.25), { len: 2.2, light: 0.3, dark: 0.26 })
        .concat(fringe(R, 260, s + 20, () => 1.4, { len: 1.1, out: 0.3, keep: (x, y) => (y < 8 || y > 35 ? 0 : 1) }))), 0.22, 0.6);
    }
    monPaw(ctx, [[10.4, 37.4, 2.9, 6.2, 1.8, 2], [7.8, 38.5, 2.9, 5.4, 1.9, 2.1], [9.4, 39.7, 3.06, 6.2, 1.8, 2.1]], true);
    monPaw(ctx, [[-35, 37, 2.78, 5.8, 2.4, 1.9], [-36.2, 38, 2.84, 5.8, 2.6, 2.1], [-34.6, 39.5, 3.02, 6.2, 2.5, 2.2]], true);
    paintRelief(ctx, coat);
    // あらい さしげ: 先の 白い 毛と こい 毛が まじる（ごましおの 毛なみ）。しまの 上では しまの 色の まま 長く ひいて、ふちを ぎざぎざに
    drawHairs(ctx, once('monHair', () => hairs(coat, 19000, 2803, MON_FLOW, { len: 3, light: 0.38, dark: 0.5, calm: (x, y) => (x < -46 && y < -16 ? 0.42 + clamp((x + 70) / 30) * 0.4 : x < 70 ? 1 : 0.8), where: (x, y) => (x < -50 && y < -18 ? 0.34 + clamp((x + 88) / 90) * 0.5 : x < -40 && y > 8 ? 0.6 : y > 18 && x < 62 ? 0.6 : x > -12 && y < 0 && x < 66 ? 0.72 : 1) })), 0.2, 0.62);
    drawHairs(ctx, once('monTip', () => hairs(coat, 5200, 2804, MON_FLOW, { len: 1.3, light: 0.72, dark: 0, where: (x, y) => (x < -62 && y < -18 ? 0 : x < -50 ? 0.6 : y > 18 && x < 62 ? 0.5 : 1) })), 0.22, 0.55);
    drawHairs(ctx, once('monEdge', () => fringe(coat, 900, 2805, MON_FLOW, { len: 2.2, out: 0.2, keep: (x, y) => (x < -70 || (y > -2 && x < 56) ? 0 : x < -46 && y < -14 ? 0.5 : 1) })
      .concat(fringe(coat, 420, 2806, MON_FLOW, { len: 1.5, out: 0.25, form: 1, keep: (x, y) => (y > 39 || (y < 12 && x < 55) ? 0 : 1) }))
      .concat(fringe(coat, 300, 2807, MON_FLOW, { len: 1.3, out: 0.25, form: 2, keep: (x, y) => (y < 4 || x < -54 ? 0 : 1) }))), 0.24, 0.8);
    // おなかの 毛: みじかく 細い 毛を たくさん、うしろへ ねかせる（長い 毛を まばらに 出すと、くしの 歯に 見える）
    drawHairs(ctx, once('monBelly', () => fringe(coat, 3000, 2808, MON_FLOW, { len: 1.7, out: 0.45, keep: (x, y) => (y > -2 && x > -40 && x < 56 ? 0.5 + 0.7 * noise(x * 0.3, 5) : 0) })), 0.17, 0.8);
    monPaw(ctx, [[-55, 23.4, 1.6, 4.6, 1.4, 2], [-58.4, 23, 1.94, 5.2, 2.9, 2], [-56.2, 23.8, 1.7, 5.8, 3.1, 2.2], [-57.5, 23.8, 1.83, 6, 3.4, 2.2]], false);
    monPaw(ctx, [[41.8, 38, 2.74, 4.8, 1.9, 2], [41, 39.5, 2.86, 5.6, 2, 2.2], [42.6, 41, 3.02, 6.2, 2, 2.3]], false);
    monEar(ctx);
    monFace(ctx, coat);
  },
};
function monFace(ctx, coat) {
  // はな: ぬれた こげ茶の ひふ。わきに あかみの ある あな
  shape(ctx, [[-90.5, -28.9], [-89.9, -30.7], [-88, -31.5], [-86.5, -30.9], [-86, -29.3], [-86.9, -27.9], [-89.2, -27.1]], lgrad(ctx, -88, -31.6, -87.4, -27, ['#8a6c60', '#5a3b33', '#38221d']));
  shape(ctx, [[-88.3, -29], [-87.2, -29.8], [-86.4, -29.2], [-87.2, -28.4]], '#1a0f0d');
  stroke(ctx, [[-89.4, -30.1], [-88, -30.8]], 'rgba(255,236,224,0.09)', 0.8);
  stroke(ctx, [[-88, -26.8], [-85, -25.9], [-81.4, -25.5]], 'rgba(48,30,24,0.75)', 0.42);
  stroke(ctx, [[-81.8, -25.5], [-78.4, -25.4], [-76.4, -25.2]], 'rgba(60,40,32,0.45)', 0.36); // 口の おくは うすく（くっきり のばすと 笑った 口に 見える）
  beastEye(ctx, -74.6, -33.7, 1.44, -0.2, { iris: '#4e2b16' });
  for (const [x, y, dx, dy] of [[-83, -28, -5, 4.6], [-81.6, -27, -3, 6.4], [-80.4, -28.4, -7.4, 2.4], [-79, -27, 0.6, 6]]) stroke(ctx, [[x, y], [x + dx * 0.55, y + dy * 0.4], [x + dx, y + dy]], 'rgba(44,32,27,0.55)', 0.17);
}

// ---------- トノサマガエル ----------
// 写真で はかった 比（はなさき〜おしり ＝ 1）: あたま（はなさき〜こまくの うしろ）0.37、目の 直径は あたまの 0.28、こまくは 目の 0.65、どうの 太さ 0.4〜0.46、
//   すね 0.5、ももの 太さ 0.2、まえあしの 太さ 0.1、むこうの うしろあしが せなかの むこうに 見える はば 0.06〜0.1。せなかの かたむき 25〜40度。
//   この 絵 → 0.34、0.28、0.68、0.42、0.5、0.2、0.1、0.07、28度。足（かかと〜いちばん 長い ゆび）は 写真では ちぢんで 0.45〜0.55 に 見えるが、水かきを ひろげて 見せる ため 0.67。
// なく オス: 前を 起こして 水ぎわに すわり、口の はしの うしろから 左右 2つの なきぶくろが ふくらむ。すこし 上から 見るので、
//   まんなかの すじ・りょうがわの もり上がった すじ・むこうの 目の もり上がりまで 見える。
//   むこうの ふくろも 口の はしに あるので、よこから 見ると のどに かくれて 前の ふちだけが 出る（あごの 下に まるごと 描くと、はりつけた 玉に 見える）。
const FR_BODY = [
  // はな → ひたい → むこうの 目 → せなか → こしの かど → おしり
  [-78, -46.4], [-76.6, -50], [-72, -53], [-66, -55.4], [-61.8, -57.6], [-59, -61.4], [-55.4, -64.4], [-51, -65], [-47, -62.8], [-43.6, -60], [-37, -58.8], [-25, -55.2], [-11, -49.8], [2, -44.6], [14, -40], [25, -34.6],
  [36, -27], [46.6, -17.6], [56, -7], [64, 3.6], [69.4, 13], [70.4, 19.6], [65, 24],
  // おなか → むね → のど → 下あご
  [50, 26], [30, 32], [10, 37], [-6, 32], [-16, 23], [-23, 12], [-29.6, 2], [-38, -8.6], [-49, -19], [-61, -28.4], [-70.4, -36.4], [-76.4, -42],
];
// 手前の もも: ひざが 前・こしが うしろ。すねは べつの 形に して 下に おき、くっきり 2つに 折れて 見せる（1つの かたまりだと あしに 見えない）
const FR_LEG = [
  [68, 13], [61, 7.4], [52.6, 4], [42, 3], [31, 5], [19.6, 9.6], [9.4, 17], [0.8, 25.8], [-4.4, 34.4], [-4.4, 40.6], [0, 43.8], [9, 43], [21, 39.8], [35, 35.6], [49, 32.2], [61, 29.2], [69.6, 25], [71.6, 18.6],
];
const FR_SHANK = [[-3.6, 36], [-5, 42], [-1.6, 47.4], [7, 50.2], [20, 50.4], [34, 48.4], [48, 45.8], [61, 43.8], [72.4, 42], [79.4, 38.4], [81.2, 32], [78, 26.4], [70, 23], [54, 23], [30, 28], [10, 33]];
const FR_ARM = snake([[-10, -6], [-8.4, 5], [-5, 14], [-5.4, 22.6], [-11, 30.6], [-18, 37.6], [-23.4, 42]], [26, 23.6, 19.6, 17, 14, 10.4, 8.4], 22).outline;
const FR_ARM2 = snake([[-30, -2], [-33.6, 8], [-35.4, 17], [-40.4, 26], [-47, 33], [-52.6, 37.6]], [18, 15.6, 13.4, 11.4, 9, 7], 18).outline;
// むこうの うしろあし: 折りたたんだ ももと すねが、こしの むこうに ほそく 見える だけ（大きく 出すと 2つめの こぶに 見える）。
// 下の はしは 手前の すねの うしろまで つづける（とちゅうで まるく おわると、宙に ういた 切りかぶに 見える）
const FR_LEG2 = [[40, -9], [44, -17], [48.6, -20.8], [54.8, -20.6], [60.8, -15.2], [66.6, -6.4], [72, 3], [76.4, 11], [79.6, 18], [80.8, 24.6], [79.6, 31], [74, 34], [66, 26], [56, 11], [46, -1]];
// なきぶくろ: 口の はしの 皮が のびて ふくらむ。上の つけねは くちびるの すじの 下に かくれ、うでに あたる 右下は すこし ひらたい
const FR_SAC = [[-30.6, -23.6], [-33.6, -17.4], [-34, -9.4], [-31, -1.6], [-25, 2.8], [-18, 3.4], [-11.6, 0.4], [-8, -5.4], [-7.4, -12], [-9.4, -17.6], [-14.6, -22], [-22, -25]];
const FR_SAC2 = [[-34, -16], [-39.4, -11.4], [-41.6, -5.4], [-40.2, 0.6], [-35.4, 4.4], [-29, 4.6], [-24, 1], [-24, -12]];
const FR_CREASE2 = [[46, -17.4], [52.4, -14.4], [58.4, -7.6], [64, 1], [69, 9.8], [73.2, 18.4], [75, 26]];
const FR_DARK = [36, 32, 24];
// くろい まだら [どの 部分, 中心, よこ, たて, かたむき]。大きさも 形も ふぞろいに
const FR_BLOTS = [
  // せなか（まんなかの すじの 手前）。大きな まだらの そばに 小さい ものを 置き、ところどころ つなげる
  [0, -29, -49.6, 5, 1.6, 0.4], [0, -17, -43.8, 6.6, 2.4, 0.45], [0, -9.6, -38.6, 3.6, 2.2, 0.8], [0, -1, -35.6, 4.6, 3, 0.4], [0, 9, -30.6, 6.2, 2.5, 0.5], [0, 19.4, -25.6, 4.4, 3.2, 0.5], [0, 28.4, -18.4, 5.2, 2.6, 0.7], [0, 37.4, -12, 3.8, 3, 0.8], [0, 44.6, -4.6, 3.8, 2.2, 0.8], [0, 53, 1.4, 2.6, 1.6, 0.8],
  // すじの むこう
  [0, -23, -53.6, 5.6, 1.1, 0.35], [0, -9, -47.8, 5.8, 1.2, 0.4], [0, 4.6, -42.2, 4, 1.3, 0.42], [0, 16, -37.4, 5.6, 1.3, 0.46], [0, 29, -30, 4.6, 1.5, 0.66], [0, 39.6, -21.4, 4.4, 1.5, 0.76], [0, 50, -11.2, 4, 1.4, 0.84], [0, 58.6, -0.8, 3.4, 1.2, 0.9],
  // わき
  [0, -6, -25.6, 4.2, 3, 0.6], [0, 2, -19.6, 5.2, 3.2, 0.6], [0, 13, -12.6, 4.4, 4, 0.4], [0, 23, -6.6, 4.4, 2.6, 0.5], [0, 5, -6.8, 2.8, 4.6, 0.4], [0, 14, -0.4, 3.4, 2.2, 0.2], [0, 32.4, -1.4, 3, 1.5, 0.3], [0, 2.4, 6, 2, 2.6, 0.3], [0, 9.6, 8, 2.2, 1.5, 0], [0, -4.4, -14, 2, 2.6, 0.2],
  // もも（よこおび。すねの おびと ならぶ）
  [1, 10, 24.4, 2.6, 5, -0.5], [1, 6, 36.6, 2.7, 4.6, 0.2], [1, 20.4, 17.6, 3, 5.6, -0.3], [1, 20, 32.6, 3.2, 5, 0.1], [1, 32.4, 11.6, 3.4, 5.6, -0.1], [1, 33.4, 26.6, 3.4, 6.6, 0.05], [1, 45.6, 9.6, 3.4, 5, 0.1], [1, 46.6, 23.6, 3.2, 6.2, -0.05], [1, 57.6, 12.6, 3, 4.6, -0.1], [1, 59, 23.4, 2.6, 3.8, -0.2], [1, 26.6, 24, 1.6, 2, 0.3], [1, 39.8, 18.6, 1.7, 1.8, 0], [1, 1.2, 33, 1.4, 2, 0.3],
  // うで
  [2, -3.4, 4, 3.4, 2.2, 0.9], [2, -3.6, 15, 3.2, 5, 0.1], [2, -11.6, 28.6, 2.9, 4.2, 0.9], [2, -13, 13, 1.5, 2.2, 0], [2, -18.6, 37, 1.5, 2.6, 0.8],
];
const FR_BLOTS1 = [[0, 5.4, 46.4, 3, 3.2, 0.2], [0, 19.6, 44.8, 3.6, 4.4, 0.15], [0, 33.6, 42, 3.8, 4.8, 0.1], [0, 47.4, 39.4, 3.6, 5, 0.05], [0, 60.6, 36.6, 3.4, 5.4, 0], [0, 72.4, 33.6, 3, 5.4, 0], [0, 27, 47, 1.7, 1.2, 0], [0, 54.4, 42, 1.6, 1.1, 0]];
const FR_BLOTS2 = [[0, 58.4, -14.2, 1.7, 3, -0.98], [0, 64.8, -4.8, 1.8, 3, -0.98], [0, 70, 4, 1.8, 3, -0.98], [0, 74.6, 12.4, 1.7, 2.8, -1.05], [0, 78, 20.6, 1.5, 2.4, -1.2]];
const FR_BLOTS3 = [[0, -33.6, 13, 4.6, 2.5, 0.1], [0, -39.4, 25, 3.6, 2.3, 0.5], [0, -36.4, 19, 1.4, 1.8, 0], [0, -46.4, 32, 1.8, 2, 0.4]];
// まんなかの すじは せぼねの 上を、はなさきから おしりの はしまで とおる。よこの すじは それと 平行に、ももに かくれるまで つづく（とちゅうで とがって おわると、はりつけた リボンに 見える）
const FR_MID = [[-77, -48.4], [-70, -51.4], [-61, -54.4], [-51, -56.8], [-41, -56.4], [-30, -53], [-15, -47], [0, -41], [14, -35.8], [26, -29.4], [36.6, -21.6], [46.6, -12.4], [55.6, -2], [62.4, 7], [67.4, 15.4], [70, 20.6]];
const FR_FOLD = [[-37.6, -44.4], [-30, -43.6], [-19, -39.4], [-7, -33.4], [6, -27], [18, -20.6], [29, -13.6], [38, -6.4], [45.6, 1], [51, 7]];
// しめった はだの ねんど。手前の すねも 同じ 光・同じ はだに する ため、どうと おなじ 決まりで つくる
const frWet = (o) => relief({
  step: 1, row: 0.54, tol: 4, color: [126, 144, 62], cool: [0.9, 0.96, 0.86], warm: [1.03, 1.02, 0.94], contrast: 0.56, dim: 0.95, ao: 0.085, ...o,
});
const FR_SKIN = () => frWet({
  base: FR_BODY,
  // わきは つぶつぶ、ももの うしろは こまかい しわ、せなかの まんなか・のど・うで・ふくろは なめらか（どこも 同じ ざらざらに しない）
  rough: (x, y, l) => ((noise(x * 0.8, y * 0.8 + l * 9) - 0.5) * (l === 2 ? 0.14 : l ? 0.2 + 0.4 * smooth((x - 34) / 24) : x < -38 ? 0.12 : 0.22 + 0.42 * smooth((y + 34 - x * 0.55) / 14)) + (noise(x * 0.22 + 7, y * 0.22) - 0.5) * 0.5),
  gleam: (x, y) => 0.07 + 0.1 * smooth(noise(x * 0.16 + 3, y * 0.16) * 2.4 - 0.6), // ひろく やわらかい つやだけ（小さい 白い てんは ビニールに 見える）
  over: [
    { pts: FR_LEG, root: [78, 6, 66, 14], lift: 13, out: 1, sink: 0.3, k: 1.05, relief: [
      { e: [26, 16, 15, 7, -0.55], h: 2.2 }, { e: [44, 14, 12, 7], h: 1.2 }, { e: [4, 36, 7, 7], h: 1.2 },
      { L: [[4, 30], [20, 24.6], [38, 21], [56, 18]], w: 5, h: 0.8, groove: true }, // ももの 筋肉の さかい
    ] },
    { pts: FR_ARM, root: [-13, -14, -7, 13], lift: 11, out: 1, sink: 0.18, relief: [
      { e: [-6, 17, 6, 6], h: 1.4 }, { L: [[-10, 27], [-15, 34], [-20, 41]], w: 2, h: 0.8, groove: true },
    ] },
  ],
  relief: [
    { e: [-46.6, -49.6, 10.4, 9.6], h: 3.4 }, // 目の もり上がり
    { e: [-53, -61, 5, 3.4], h: 1.2 },
    { L: FR_FOLD, w: 2, h: 2.4, side: 0, open: true }, // りょうがわの すじ（もり上がり）
    { e: [16, -30, 15, 6, 0.5], h: 1.6 }, { e: [44, -10, 11, 6, 0.8], h: 1.8 }, // こしの ほね
    { L: [[-36, -57], [-26, -53], [-12, -47], [10, -39]], w: 4, h: 0.7, groove: true },
    { L: [[-77, -43.4], [-66, -37.4], [-52, -30], [-38, -23.6], [-31, -20.6]], w: 1.3, h: 1.6, groove: true }, // 口
    { L: [[-60, -37], [-47, -30.6], [-35, -26], [-26, -25.4], [-18, -23.4], [-10.6, -17]], w: 2.6, h: 2, side: 0, open: true }, // 口の はしから うでへ のびる すじ
    { e: [-44, -17, 12, 5, 0.75], h: 1.8 }, // のども いっしょに すこし ふくらむ
    { e: [4, 6, 14, 18, 0.5], h: 2.6 }, // ふくらんだ わきばら
    { L: [[5, 2], [7, 12], [5, 22]], w: 4, h: 1, groove: true }, // うでの うしろ
  ],
  paint: [
    // 地の 色: せなかの まんなかは オリーブ、わきは きみどり、おなかは 白
    { L: [[-60, -56], [-30, -52], [10, -36], [40, -14], [62, 12]], w: 10, c: [108, 118, 54], a: 0.75, soft: 0.9 },
    { on: 0, L: [[-24, -26], [-4, -14], [16, 0], [30, 6]], w: 11, c: [158, 168, 82], a: 0.8, soft: 0.8 },
    { on: 0, L: [[-66, -32], [-48, -19], [-32, -4], [-18, 16], [0, 34], [30, 40]], w: [4, 6, 10, 11, 7, 6], c: [232, 228, 208], a: 0.96, soft: 0.7, rag: 0.2 }, // のど・むね・おなか
    { on: 0, L: [[-4, 16], [12, 22]], w: 6, c: [176, 178, 108], a: 0.5, soft: 0.95, rag: 0.3 },
    { on: 1, e: [34, 22, 44, 28], c: [140, 140, 74], a: 0.75, soft: 0.6 }, // あしは せなかより 茶いろっぽい
    { on: 1, L: [[0, 40], [22, 36], [50, 29], [66, 25]], w: 4, c: [112, 110, 60], a: 0.6, soft: 0.95 }, // 下の ふちは まわりこんで かげる
    { on: 2, L: [[-14, 2], [-12, 18], [-16, 34], [-24, 46]], w: 5, c: [206, 204, 168], a: 0.8, soft: 0.8 },
    { on: 2, L: [[-23, -4], [-20.4, 4], [-17.6, 11], [-14.6, 18], [-13, 25]], w: [5, 5, 4.4, 3.4, 2], c: [224, 220, 194], a: 0.95, soft: 0.95 }, // むねの 白を うでの まえの ふちまで つづける（部分の さかいめで 色が かわると、ぎざぎざの 線に 見える）
    // すじ（ここでは ふちを ぼかした 下地だけ。はっきりした ふちは あとで 線で 重ねる）
    { on: 0, L: FR_MID, w: 1.2, c: [190, 200, 116], a: 0.7, soft: 0.95 },
    { on: 0, L: FR_FOLD, w: 1.2, c: [186, 166, 108], a: 0.7, soft: 0.9 },
    // 顔: はなから 目を とおる くろい おび、白い うわくちびる
    { on: 0, L: [[-75, -47.6], [-66, -49], [-56, -49]], w: [1, 1.9, 2.4], c: [84, 74, 40], a: 0.7, soft: 0.8 },
    { on: 0, L: [[-38, -42], [-31, -37], [-22, -30]], w: [3, 6, 3], c: [92, 82, 44], a: 0.75, soft: 0.8 }, // こまくの まわりの こい ところ
    { on: 0, L: [[-76, -44.6], [-62, -38], [-48, -31.6], [-36, -26.6], [-27, -25.6], [-18, -23.2], [-11, -17]], w: 1.3, c: [214, 210, 160], a: 0.8, soft: 0.9 },
    { on: 0, L: [[-76, -42.6], [-62, -34.6], [-46, -26.4], [-34, -21.4]], w: [0.8, 1.2, 1.3, 1], c: [206, 198, 150], a: 0.8, soft: 0.6 },
    { on: 0, L: [[-12, -18], [-6, -12], [-4, -3]], w: 4, c: [128, 130, 70], a: 0.6, soft: 0.95 },
  ],
});
const FR_SHIN = () => frWet({
  base: FR_SHANK,
  color: [144, 143, 78],
  k: 0.95,
  rough: (x, y) => (noise(x * 0.8 + 30, y * 0.8) - 0.5) * 0.3 + (noise(x * 0.22 + 7, y * 0.22) - 0.5) * 0.5,
  gleam: (x, y) => 0.06 + 0.08 * smooth(noise(x * 0.16 + 3, y * 0.16) * 2.4 - 0.6),
  relief: [{ e: [26, 42, 22, 5, -0.14], h: 1.6 }, { L: [[62, 43], [70, 38], [77, 30]], w: 2, h: 0.9, groove: true }],
  paint: [
    { L: [[-2, 46], [30, 49], [72, 41]], w: 4, c: [184, 177, 120], a: 0.7, soft: 0.95 },
    { L: [[0, 44], [10, 44], [21, 40.8], [35, 36.6], [49, 33.2], [61, 30.2], [70, 26]], w: 3.4, c: [50, 50, 24], a: 0.9, soft: 0.95 }, // ももが おとす かげ。ここが 折り目に 見える
  ],
});
const frFar = (pts, relief1, paint, dim = 0.82) => relief({
  base: pts, step: 1.25, row: 0.85, tol: 4.5, color: [128, 136, 70], cool: [0.9, 0.95, 0.86], dim, relief: relief1, paint,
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
// まだら 1つずつを、ゆがんだ 形の 線で 重ねる（明るさの マスで ぬると、ふちが 階段に 見える）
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
// もよう: ふちの はっきりした まだらを 1つずつ 線の 形で 重ねる（明るさの マスで ぬると、ふちが 階段に 見える）
function frPattern(ctx, R) {
  const ink = (c, x, y, a) => { const f = clamp(R.sh(x, y), 0.3, 1.25); return css(c[0] * f, c[1] * f, c[2] * f, a); };
  frBlots(ctx, R, 'frogBlots', FR_BLOTS);
  ctx.save(); // すじは ももの むこうへ かくれる
  ctx.beginPath();
  for (const P of [[[-84, -72], [88, -72], [88, 76], [-84, 76]], dense(FR_LEG)]) { P.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.closePath(); }
  ctx.clip('evenodd');
  // すじ: 1本の 形に して、よこむきの グラデーションで 場所ごとの 明るさを かける（短く 切って つなぐと つぎめが 見える）
  const ribbon = (key, L, W, c, a, rough = 0.16, out = 0) => { // out ＝ さいごの この わりあいで すける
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
    for (const [t, f] of tones) g.addColorStop(clamp(t), css(c[0] * f, c[1] * f, c[2] * f, out ? a * smooth((1 - t) / out) : a));
    ctx.beginPath();
    Q.forEach(([x, y], k) => ctx[k ? 'lineTo' : 'moveTo'](x, y));
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  };
  ribbon('frR1', [[-75.8, -48.2], [-70, -49.2], [-63, -49.6], [-55, -49.4]], [0.2, 1.1, 1.6, 2], [74, 62, 36], 0.9, 0.3); // はなから 目へ
  // こまくの まわりの こい ところ（目の うしろから うでの 上まで 1つの 形）
  shape(ctx, [[-40.4, -43], [-36, -43], [-30, -42], [-23, -38.8], [-16.4, -34.4], [-11, -29], [-9.2, -25], [-11.6, -23.8], [-16.4, -26.8], [-22, -29.2], [-29, -29.4], [-35.6, -31.4], [-39.8, -36.4]], lgrad(ctx, -38, -42, -12, -22, ['#55482a', '#4b3c22', '#2d281a']), 'rgba(70,62,30,0.4)', 0.6);
  ribbon('frR4', [[-20, -37.4], [-8, -31.6], [5, -25], [17, -18.6], [28, -11.6], [37, -4.4], [45, 3.4], [50, 8.6]], [0.6, 1.1, 0.7, 1.2, 0.7, 1, 0.8, 0.8], FR_DARK, 0.8, 0.6); // もり上がった すじの 下の くろい ふち
  ribbon('frFold', FR_FOLD, [0.3, 1.2, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5], [204, 180, 124], 0.95, 0.22);
  stroke(ctx, FR_FOLD.slice(1, 9).map(([x, y]) => [x + 0.3, y - 0.7]), 'rgba(255,246,214,0.22)', 0.6); // もり上がりの 上の 光
  ribbon('frMid', FR_MID, [0.3, 1, 1.3, 1.5, 1.6, 1.7, 1.7, 1.8, 1.8, 1.8, 1.7, 1.7, 1.6, 1.6, 1.4, 1.2], [206, 213, 138], 0.95, 0.24);
  ctx.restore();
  frSac1(ctx);
  ribbon('frLip', [[-77, -45], [-64, -38.6], [-50, -32], [-38, -27], [-29, -26.4], [-20, -25.2], [-12.2, -20.9], [-7.2, -15.4]], [0.3, 1.2, 1.5, 1.5, 1.4, 1.5, 1.4, 1.1], [230, 224, 184], 0.94, 0.16, 0.34); // ふくろの 上の ふちに そって はだに きえる（とがった はしが のこると、玉に はった テープに 見える）
  ribbon('frMouth', [[-77.4, -43.8], [-66, -37.6], [-52, -30.2], [-38, -23.9], [-31.6, -21.6]], [0.2, 0.36, 0.42, 0.42, 0.15], [58, 46, 28], 0.95);
  for (const [x, y, rx, ry, k] of [[-66.6, -43.4, 2, 0.7, 1], [-59, -40, 2.6, 0.9, 2], [-51, -37.2, 1.7, 0.8, 3], [-44, -34, 1.9, 0.7, 4]]) shape(ctx, ell(x, y, rx, ry, 9, 0.45).map(([u, v], i) => [u + noise(i, k) - 0.5, v + (noise(i + 9, k) - 0.5) * 0.6]), ink([64, 56, 30], x, y, 0.85));
  // つぶつぶの はだと 小さい ぬれた 光（わきと せなかに 多い）
  const dots = once('frogDots', () => {
    const rnd = seeded(2841);
    const [d, l, w] = [[], [], []];
    const inSac = (x, y) => ((x + 20.8) / 13.4) ** 2 + ((y + 10.6) / 14.2) ** 2 < 1;
    for (let q = 0; q < 3800; q++) {
      const [x, y] = [-60 + rnd() * 130, -62 + rnd() * 104];
      const k = rnd();
      if (!R.deep(x, y) || inSac(x, y) || (k > 0.3 && noise(x * 0.07 + 11, y * 0.07) + clamp((y + 30 - x * 0.5) / 60, -0.2, 0.2) < 0.5)) continue; // つぶは わきと もものうしろに あつめる
      const f = R.sh(x, y);
      if (k < 0.42) d.push(x, y, 0.16 + rnd() * 0.24);
      else if (k < 0.9) l.push(x - 0.1, y - 0.14, 0.12 + rnd() * 0.2);
      else if (f > 0.98 && k > 0.97) w.push(x, y, 0.14 + rnd() * 0.2);
    }
    return [[d, 'rgba(40,42,16,0.26)'], [l, 'rgba(238,240,176,0.3)'], [w, 'rgba(255,255,236,0.4)']];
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
  box: [-82, -69, 86, 74],
  draw(ctx) {
    const skin = once('frog', FR_SKIN);
    const leg2 = once('frogL2', () => frFar(FR_LEG2, [{ L: FR_CREASE2, w: 1.8, h: 2.2, groove: true, open: true }], [ // ももと すねの 折り目
      { L: [[42, -11], [52, -1], [62, 13]], w: 4.4, c: [58, 60, 32], a: 0.8, soft: 0.95 },
      { L: [[66, 25], [74, 27], [83, 30]], w: 5, c: [46, 48, 26], a: 0.85, soft: 0.95 }, // 手前の すねの うしろは かげ
    ], 0.72));
    const arm2 = once('frogA2', () => frFar(FR_ARM2, [{ e: [-35, 16, 5, 6], h: 1.2 }], [
      { L: [[-28, -4], [-32, 8]], w: 10, c: [70, 70, 46], a: 0.75, soft: 0.95 }, { L: [[-40, 14], [-46, 30], [-56, 38]], w: 4, c: [190, 188, 146], a: 0.7, soft: 0.9 },
    ]));
    // 水ぎわ: ほそい 線だけ
    shape(ctx, ell(26, 53, 58, 5, 40), 'rgba(60,66,44,0.13)');
    shape(ctx, ell(-44, 45, 26, 3.6, 30), 'rgba(60,66,44,0.1)');
    for (const [x0, x1, y, a] of [[-80, -52, 52.6, 0.5], [-72, -28, 60, 0.42], [34, 88, 61, 0.4], [-58, -30, 67, 0.34]]) stroke(ctx, [[x0, y], [mix(x0, x1, 0.3), y + 0.9], [mix(x0, x1, 0.65), y - 0.5], [x1, y + 0.3]], `rgba(96,140,164,${a})`, 0.6);
    paintRelief(ctx, leg2);
    frBlots(ctx, leg2, 'frogB2', FR_BLOTS2);
    within(ctx, FR_LEG2, () => { for (const [w, a] of [[4, 0.07], [3.2, 0.08], [2.4, 0.1], [1.7, 0.12], [1.1, 0.18], [0.6, 0.3]]) stroke(ctx, FR_CREASE2, `rgba(24,26,10,${a})`, w); }); // ももと すねの 折り目
    frHand(ctx, [[-71, 37.6, 0.6], [-74.6, 41.6, 0.6], [-68.4, 45.4], [-58, 47]], [-52, 38.4], 3.7, true);
    paintRelief(ctx, arm2);
    frBlots(ctx, arm2, 'frogB3', FR_BLOTS3);
    frSac2(ctx);
    frFoot(ctx);
    const shin = once('frogShin', FR_SHIN);
    paintRelief(ctx, shin);
    frBlots(ctx, shin, 'frogB1', FR_BLOTS1);
    paintRelief(ctx, skin);
    frHand(ctx, [[-44.6, 41.4, 0.8], [-48, 46.4, 0.8], [-41.4, 51.4, 0.3], [-29.4, 53.4]], [-23.6, 43], 4.4, false);
    frPattern(ctx, skin);
    frSkinBits(ctx);
    frEye(ctx);
  },
};
// むこうの なきぶくろ: むこうの 口の はしに つくので、のどの 下に 前の ふちだけ 出る。手前より くらく、ひかりは ひろく よわく
function frSac2(ctx) {
  const R = once('frogS2', () => relief({
    base: FR_SAC2, step: 0.9, row: 0.6, tol: 3, color: [184, 181, 168], cool: [0.9, 0.93, 0.94], dim: 0.84, contrast: 0.5, k: 0.9,
    paint: [{ L: [[-34, -18], [-31, -7], [-25, 4]], w: 5, c: [96, 94, 74], a: 0.85, soft: 0.95 }], // のどが おとす かげ
  }));
  paintRelief(ctx, R);
}
// 手前の なきぶくろ: うすく のびた はいいろっぽい 白の 皮。上の つけねは のど・ほおの 皮の 色を かぶせて、口の はしから ふくらんだ ように つなぐ。
// ふちの 線・血の すじ・白い 光は 入れない（ガラスの 玉に 見える ため）
function frSac1(ctx) {
  for (const [w, a] of [[5, 0.07], [3.4, 0.08], [2, 0.1], [0.9, 0.14]]) stroke(ctx, FR_SAC.slice(2, 10).map(([x, y]) => [x + 0.5, y + 0.7]), `rgba(66,64,38,${a})`, w); // むねと うでに おとす やわらかい かげ
  const R = once('frogS1', () => relief({
    base: FR_SAC, step: 0.7, row: 0.45, tol: 2, color: [203, 200, 184], cool: [0.93, 0.95, 0.92], warm: [1.01, 1, 0.97], contrast: 0.4, dim: 0.97, k: 0.95, far: 5, puffs: 30,
    rough: (x, y) => (noise(x * 0.24 + 5, y * 0.16 + 3) - 0.5) * 0.9 * smooth((-4 - y) / 14) + (noise(x * 0.8 + 9, y * 0.8) - 0.5) * 0.16, // のびた 皮の やわらかい うねり。つけねほど 大きい
    relief: [
      { L: [[-33, -20], [-24, -19.4], [-12, -17]], w: 5, h: 1.3, groove: true }, // つけねで 少し くびれる
      // つけねで よった 皮の ひだ: 長さも 間も ばらばらで、ふくらむ ほうへ ひらいて きえる（同じ 長さで ならべると くしの 歯に 見える）
      ...[[[-31, -21], [-32.2, -15], [-31.6, -8.6]], [[-27.6, -22.6], [-28.6, -17.4], [-28.4, -14]], [[-24.6, -23.4], [-24.9, -16], [-24, -8.4]], [[-20, -23], [-19.4, -18], [-18.6, -14.8]], [[-17, -21.8], [-15.4, -15.6], [-14.2, -7.4]], [[-13, -19.6], [-11.4, -15.6], [-10.4, -11.6]]]
        .map((L, i) => ({ L, w: i % 2 ? 0.9 : 1.3, h: i % 2 ? 0.7 : 1.15, groove: true })),
      { L: [[-31.6, -5], [-26, -0.6], [-18, 0.4], [-11.6, -3.4]], w: 2, h: 0.35, groove: true },
    ],
    paint: [
      { e: [-20, -6, 8, 7], c: [188, 187, 178], a: 0.8, soft: 0.95 }, // いちばん のびた まんなかは うすくて はいいろ
      { L: [[-30, -2], [-20, 3], [-9, -4]], w: 3.4, c: [184, 178, 152], a: 0.75, soft: 0.95 },
      { L: [[-34, -20], [-24, -22.6], [-9, -16]], w: 8, c: [178, 180, 126], a: 0.75, soft: 0.95, rag: 0.3, fq: 0.24 }, // つけねは のどの 皮の きみどりが のこる
      { L: [[-34, -23], [-24, -25], [-9, -18.6]], w: 4.4, c: [146, 154, 84], a: 0.85, soft: 0.95, rag: 0.3 },
      { L: [[-34, -24], [-35, -12]], w: 3, c: [220, 218, 190], a: 0.7, soft: 0.95 },
    ],
  }));
  paintRelief(ctx, R);
  // 前の 上の ふちは のどの 皮と つながるので、のどの 色を ぼかして かぶせ、ふちを けす
  for (const [w, a] of [[6, 0.14], [4.4, 0.2], [2.8, 0.26], [1.4, 0.3]]) stroke(ctx, [[-31.2, -21], [-33.4, -17.6], [-34.4, -12.4], [-34.2, -7]], `rgba(208,204,178,${a})`, w);
  // 皮の 小さい しみ: つけねに 多く、はった ところには ほとんど ない
  const rnd = seeded(2853);
  for (let q = 0; q < 70; q++) {
    const [x, t] = [-32 + rnd() * 22, rnd()];
    const y = -21 + t * t * 20;
    if (R.deep(x, y)) disc(ctx, x, y, 0.12 + rnd() * 0.18, `rgba(92,92,52,${0.34 - t * 0.2})`);
  }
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
  }), [25, 60], [33, 56.6]];
  shape(ctx, web, lgrad(ctx, 34, 50, -8, 60, ['#5c5c3a', '#85805c', '#a79a78']), 'rgba(66,58,36,0.6)', 0.3);
  within(ctx, web, () => {
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4]]) for (const q of [0.3, 0.6]) stroke(ctx, [1, 2, 3].map((k) => [mix(toes[a][k][0], toes[b][k][0], q), mix(toes[a][k][1], toes[b][k][1], q)]), 'rgba(84,74,42,0.3)', 0.25);
  });
  // 足の こう（かかと → ゆびの つけね）。もようは ふぞろいの まだら（わに すると しっぽに 見える）
  const F = [[75, 36], [81.6, 35.4], [83.6, 39], [80, 43], [68, 47], [55, 50.4], [43, 53.8], [34, 57.4], [26, 59], [21, 56.6], [22.6, 50], [38, 46.4], [58, 41.6]];
  shape(ctx, F, lgrad(ctx, 50, 44, 53, 57, ['#84863f', '#7c7b41', '#4a4828']), 'rgba(50,48,26,0.35)', 0.25);
  within(ctx, F, () => {
    for (const P of [[[71, 42], [75, 41.4], [74.6, 45.4], [70, 46.6]], [[56, 46], [61, 45], [61.6, 48.6], [57, 50]], [[42, 49.6], [46, 48.8], [47, 52.4], [42.6, 54]], [[32, 51.4], [35, 51.4], [34.6, 55], [31.4, 55]]]) shape(ctx, P, 'rgba(40,36,25,0.88)');
    ctx.fillStyle = lgrad(ctx, 52, 44, 54, 51, ['rgba(30,30,14,0.55)', 'rgba(30,30,14,0)']); // すねが おとす かげ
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
  // むこうの 目: もり上がりの 前の ふちに、まぶたの 下から 目が すこしだけ のぞく
  const B = [[-60.2, -58.8], [-59.3, -61], [-57.6, -62.5], [-56.2, -61.8], [-56.4, -59.8], [-58.2, -58.3]];
  shape(ctx, B, lgrad(ctx, -60.2, -61, -56.6, -59.8, ['#a9853a', '#3a270f', '#0d0a06']), 'rgba(58,56,26,0.7)', 0.5);
  for (const [w, a] of [[1.6, 0.35], [0.9, 0.7]]) stroke(ctx, [[-59.2, -61.8], [-57.4, -63.2], [-55.2, -62.2], [-55.6, -59.6], [-57.6, -57.8]], `rgba(126,140,66,${a})`, w); // まぶたの ふちは まわりの はだと おなじ 色
}

export const SPECIES = { bandedMongoose, frog };
// 印の 場所（もじの じゅんばんと 同じ 数）。3つめは 名前を だす がわ
export const MARK_POINTS = {
  bandedMongoose: [[24, -31, 1], [-89, -29.4, -1], [90, 21, 1], [-59.6, 31.6, -1]],
  frog: [[26, -29.4, 1], [29, -13.6, 1], [-23.4, -7, -1], [0, 57.6, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
