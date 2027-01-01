// catalog/animal31.js — どうぶつの ずかん画: テングザル・ゲラダヒヒ
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - サルは 人に にて いるので、目を アーモンド形に したり まゆげや アイラインを ひくと すぐ「人の きぐるみ」に 見える。
//   目は まるく（orb）、表情は ほねの 形（まゆの ひさし・はなさき）で 出す
// - 手と 足は べつの 形に する（足は 長い うらと はなれた 親ゆび）。うで・すねの りんかくを 手の こう・足の うらまで つづけ、つなぎめを 出さない
// - 写真で 比を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに ある。写真は たしかめる ためだけに 使い、りんかくは なぞって いない
// - からだは ねんどの ように ふくらませて 光を あてる（relief。animal21.js と 同じ しくみ）。長い たてがみは 毛の たばを 下から かさねる（shag）
import { PI, ell, shape, stroke, disc, within, rgrad, lgrad, seeded, snake } from '../draw.js';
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
        const q = Math.min(at, 0.9999) * (W.length - 1); // ちょうど 1 だと ひとつ 前の 太さに もどって しまう ので、すこし 手前で とめる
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
      if (lit[c] !== 1) shade[c] *= 1 + (lit[c] - 1) * smooth((d - 0.72) / 0.26);
    }
  }
  // 明るさを かけた さいごの 色（かげは 青く、日なたは あたたかく）
  for (let c = 0; c < N; c++) {
    if (!shade[c]) continue;
    const t = clamp((shade[c] - 0.45) / 0.6);
    for (let k = 0; k < 3; k++) col[k][c] *= shade[c] * mix(cool[k], warm[k], t);
  }
  // ふちの 外がわ 1マスを となりの 色で うめる（ななめの ふちに 下地の 色が ほそく のぞかない。となりの 指の 中へは はみ出さない）
  const rim = [];
  for (let c = nx + 1; c < N - nx - 1; c++) {
    if (shade[c] || !(shade[c - 1] || shade[c + 1] || shade[c - nx] || shade[c + nx] || shade[c - nx - 1] || shade[c - nx + 1] || shade[c + nx - 1] || shade[c + nx + 1])) continue;
    let w = 0;
    for (let dy = -nx; dy <= nx; dy += nx) {
      for (let d = c + dy - 1; d <= c + dy + 1; d++) if (mask[d] && shade[d]) { for (let k = 0; k < 3; k++) col[k][c] = (w ? col[k][c] : 0) + col[k][d]; w++; }
    }
    if (!w) continue;
    for (let k = 0; k < 3; k++) col[k][c] /= w;
    rim.push(c);
  }
  for (const c of rim) shade[c] = 1;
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
  return { rows, rh, pad: st * 0.4, at, rgb, base: css(...mid), inside, deep, forms, area: [x0, y0, x1, y1], lay: (x, y) => lay[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] };
}
// relief の 色を ぬる。りんかくの 形で 切りぬく
// fade = [y0, y1]: 上の はしを だんだん すきとおらせる（手くび・足くび・くびの つなぎめに 線を 出さない ため）。[y0, y1, 1] なら 下の はし
// fade = (x, y) => 0〜1 の 関数なら、ななめにも うすれさせる（あたまを えりから からだへ とけこませる ため）
function paintRelief(ctx, R, fade = null) {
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
  const seen = (y) => { if (!fade) return 1; const t = smooth((y - fade[0]) / (fade[1] - fade[0])); return fade[2] ? 1 - t : t; };
  if (!fade) {
    ctx.fillStyle = R.base; // 下地（小さい カードでは 1れつが 1ドットより ほそく、下地が ないと うしろの あしが すけて 見える）
    ctx.fill();
  }
  ctx.clip();
  if (typeof fade === 'function') {
    for (const [y, s, e, stops] of R.rows) {
      const g = ctx.createLinearGradient(s, 0, e, 0);
      for (const [t, c] of stops) { const a = clamp(fade(s + (e - s) * t, y)); g.addColorStop(t, `rgba(${c.slice(4, -1)},${(1 - Math.sqrt(1 - a)).toFixed(3)})`); } // れつは 2かい かさなるので、2かいで ちょうど a に なる うすさ
      ctx.fillStyle = g;
      ctx.fillRect(s - R.pad, y - R.rh * 0.5, e - s + R.pad * 2, R.rh * 1.9);
    }
    ctx.restore();
    return;
  }
  for (const [y, s, e, stops] of R.rows) {
    const a = seen(y);
    if (a <= 0.01) continue;
    const g = ctx.createLinearGradient(s, 0, e, 0);
    for (const [t, c] of stops) g.addColorStop(t, c);
    ctx.globalAlpha = a < 0.99 ? a * 0.6 : 1; // かさなる 分だけ うすく
    ctx.fillStyle = g;
    ctx.fillRect(s - R.pad, y - R.rh * 0.5, e - s + R.pad * 2, R.rh * 1.9); // 下の れつと かさねて すきまを 出さない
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
// 毛の 色を まとめる: 明るさだけ step ごとに そろえ、色みは もとの まま（3色を べつべつに 丸めると、くらい 毛が みどりや むらさきに なる）
function toneKey([r, g, b], f, step) {
  const v = clamp(Math.round((r * f) / step) * step, step, 255);
  const part = (c) => Math.min(255, Math.round((Math.round((c / Math.max(1, r)) * 16) / 16) * v));
  return v * 65536 + part(g) * 256 + part(b);
}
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
    const key = toneKey(R.rgb, f, 16);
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
    const key = toneKey(R.rgb, f, 20);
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

// ---------- サルの 目 ----------
// まんまるの 玉を ぜんぶ 見せると ボタンに、両はしを とがらせたり 黒い ふちを 太く すると 人の 目に なる。
// そこで こい 色の まるい 目の 上を、やわらかい 上まぶたで 1/5 ほど かくし、ひとみを むいている ほう（左）へ よせて、光は 小さく 1つだけに する。
// sq = よこの つぶれ（むこうがわの 目は ほそく 見える）、fold = まぶたの ひだの 色、look = ひとみの よせかた
function orb(ctx, x, y, r, { sq = 1, iris = '#5e3518', deep = '#1c0d08', fold = '110,48,34', look = -0.16 } = {}) {
  const X = (u) => x + u * r * sq;
  const Y = (v) => y + v * r;
  ctx.fillStyle = rgrad(ctx, x, y, r * 2, [`rgba(${fold},0.5)`, `rgba(${fold},0.42)`, `rgba(${fold},0.12)`, `rgba(${fold},0)`]); // くぼみの やわらかい かげ
  ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  const ball = [[X(-1.02), Y(0.02)], [X(-0.84), Y(-0.46)], [X(-0.36), Y(-0.7)], [X(0.26), Y(-0.72)], [X(0.8), Y(-0.46)], [X(1.04), Y(0.04)], [X(0.84), Y(0.58)], [X(0.32), Y(0.9)], [X(-0.3), Y(0.9)], [X(-0.82), Y(0.58)]];
  shape(ctx, ball, deep, `rgba(${fold},0.8)`, r * 0.12);
  within(ctx, ball, () => {
    disc(ctx, X(look), y + r * 0.06, r * 0.98, rgrad(ctx, X(look) + r * 0.2, y + r * 0.44, r * 1.1, [iris, iris, deep]));
    disc(ctx, X(look), y + r * 0.02, r * 0.52, '#070404');
    ctx.fillStyle = lgrad(ctx, x, y - r * 0.8, x, y + r * 0.2, ['rgba(12,5,4,0.95)', 'rgba(12,5,4,0.75)', 'rgba(12,5,4,0)']); // 上まぶたが おとす かげ
    ctx.fillRect(x - r * 1.3, y - r * 1.1, r * 2.6, r * 1.4);
    disc(ctx, X(look - 0.24), y - r * 0.2, r * 0.13, 'rgba(255,250,244,0.8)');
  });
  stroke(ctx, [[X(-1), Y(-0.5)], [X(-0.5), Y(-0.96)], [X(0.2), Y(-1.06)], [X(0.9), Y(-0.74)]], `rgba(${fold},0.3)`, r * 0.3); // まぶたの あつみ
}
// ---------- テングザル ----------
// しせい: えだの 上を 4本足で あるく よこむき。まえは おなかを 見せて えだに こしかけた しせいで、手を ひざに のせた「きぐるみの おじいさん」に 見えた。
//   すわる・えだを つかんで すわる・4本足で あるく の 3つを 影に して くらべ、250px でも まっ先に「サル」と わかり、
//   はな・たれた おなか・しろっぽい こしと あし・ながい しっぽが ぜんぶ りんかくの 外に 出る 4本足を えらんだ。
// 写真（オトナの オス）で はかった 比 → 絵:
//   あたまの 高さ（てっぺん〜あご）÷ からだ（かた〜しり）0.44〜0.50 → 0.49、目は てっぺんから 0.27 → 0.33（ひたいが とても ひくい）、
//   はなの 長さ（目〜先）÷ あたまの 高さ 0.57〜0.74 → 0.75（はなの 大きな オス）、目の あいだ ÷ あたまの 高さ 0.28 → 0.26、
//   上うで 0.28 ・ひじ〜手くび 0.33（すわった 高さ ＝ 1）→ 0.27・0.32、足の うら 0.27〜0.31 → 0.29、しっぽは からだより 長い。
// くびは くびれさせない。ほおの うしろから むねまで 明るい えりの 毛が つづき、その うしろから 赤ちゃの せなかが はじまる。
// おなかは 4本足でも 下へ まるく たれる（葉を こなす 大きな い）。
const PM_BODY = [
  [-54, -67], [-43, -63], [-30, -58.6], [-14, -58], [4, -59], [22, -57.6], [39, -52.6], [53, -44.6], [61.6, -35], [65.6, -22], [63, -9], [55, 1], [44, 8.5], [33, 16.9], [22, 25.8], [9, 33], [-4, 35.4], [-17, 31.8], [-28, 22.9], [-36, 10.2], [-42, -2], [-50, -12], [-59, -20], [-67, -28], [-68, -41], [-63, -57],
];
const PM_LEG = [
  [30, -39], [43, -42.6], [55, -39], [63, -31], [66, -20], [64.4, -9], [59.6, 1], [55.4, 9], [54.4, 16.2], [57.4, 24.6], [62, 34.2], [66.4, 43.8], [69.4, 50.6], [69.4, 57.6], [63.6, 63], [54, 64.4], [44.6, 64.4], [39, 62.2], [39.2, 57.8], [43, 54], [47, 50.4], [44.6, 47], [39, 42.1], [30, 34.7], [23, 28.2], [18.6, 19.8], [17.4, 7.8], [18, -5], [20, -19], [23.6, -31],
];
const PM_ARM = [
  [-44, -49], [-32, -53], [-20.6, -47.6], [-14, -36], [-13, -22], [-14.4, -9], [-15.4, 0.6], [-18.6, 11.4], [-22.8, 24.6], [-26.4, 36.6], [-28.4, 46], [-28.2, 51], [-29.4, 56], [-34.6, 60.4], [-42, 61.4], [-47, 59], [-45.4, 54.4], [-41.6, 50], [-39.4, 44.6], [-38.4, 34.2], [-36.8, 21], [-35.4, 7.8], [-36.4, -4], [-40, -16], [-44.6, -28], [-47, -40],
];
const PM_FARARM = [
  [-60, -31], [-46, -29], [-38, -15], [-43, 0], [-51, 13.3], [-59, 25.8], [-66.4, 37.3], [-71.8, 46], [-72.4, 51], [-74.6, 56.8], [-81, 59.8], [-88, 60], [-91.4, 56.8], [-88, 52], [-84.2, 47], [-81.4, 41.6], [-77, 33.7], [-71.6, 21], [-68, 8.5], [-67.4, -4], [-65, -17],
];
const PM_FARLEG = [
  [36, -7], [54, -17], [65, -9], [68, 2], [71.6, 12.6], [78.4, 23.4], [85, 33], [90.6, 41.9], [94, 50], [93.2, 56.6], [87, 61.4], [78, 62.8], [71, 62.6], [68.2, 58.8], [70, 54.6], [73.6, 51], [70, 47.8], [61, 41.9], [50, 34.2], [40, 22.2],
];
const PM_COAT = () => relief({
  base: PM_BODY, step: 1.56, row: 0.8, tol: 4.4, color: [160, 90, 54], contrast: 0.74, ao: 0.075, dim: 0.97, warm: [1.02, 0.99, 0.95], cool: [0.88, 0.85, 0.86],
  over: [
    { pts: PM_LEG, root: [34, -43, 42, -15], lift: 9, out: 1, k: 1.05, sink: 0.3, relief: [
      { e: [44, -19, 15, 17], h: 3 }, { e: [26, 19.8, 6, 6], h: 1.6 }, { L: [[56, 7.8], [48, 15], [38, 17.4]], w: 2.6, h: 1, groove: true }, // もも・ひざ・ひざの うら
      { e: [52, 30.6, 9, 5, 0.85], h: 1.4 }, { L: [[36, 30.6], [48, 41.4], [60, 53]], w: 2, h: 0.9, groove: true }, { L: [[24, -25], [23, -7], [25, 7.8]], w: 3, h: 0.8, groove: true }, // ふくらはぎ・すねの ほね
    ] },
    { pts: PM_ARM, root: [-36, -57, -29, -27], lift: 11, out: 1, sink: 0.3, k: 1.05, relief: [
      { e: [-30, -33, 10, 11], h: 2 }, { e: [-20, -1, 5, 6], h: 1.4 }, { L: [[-37, -21], [-31, -11], [-27, -1]], w: 2.2, h: 1, groove: true }, // かた・ひじ・筋肉の さかい
      { L: [[-24, 5.4], [-30, 24.6], [-34, 46]], w: 1.9, h: 1, groove: true }, { e: [-31, 12.6, 4, 9, 0.2], h: 1 },
    ] },
  ],
  relief: [
    { e: [-4, 10.2, 27, 17], h: 9 }, // たれた おなか
    { L: [[18, -22], [14, -10], [13, 3], [18, 22.2]], w: 4, h: 2, groove: true }, // わきばらと ももの さかい
    { L: [[-12, -41], [-9, -23], [-10, -5], [-16, 15]], w: 4, h: 3, groove: true }, // うでの うしろの かげ
    { e: [0, -37, 17, 13], h: 2 }, { e: [-56, -25, 11, 12], h: 3 },
    { L: [[-52, -9], [-44, -3], [-37, 10.2]], w: 3, h: 1.4, groove: true },
  ],
  paint: [
    { on: 0, L: [[-20, -57], [-6, -57], [10, -57], [32, -53], [50, -43]], w: [8, 12, 13, 12, 8], c: [118, 58, 36], a: 0.9, soft: 0.9 }, // せなかの まんなかが いちばん こい
    { on: 0, L: [[-30, -4], [-14, 1], [4, 1], [20, -3]], w: 6, c: [186, 136, 100], a: 0.8, soft: 0.95 },
    { on: 0, L: [[-44, 3], [-22, 19.8], [-2, 23.4], [18, 17.4], [36, 7.8]], w: [10, 13, 14, 12, 8], c: [226, 208, 188], a: 1, soft: 0.8 }, // おなかは 灰色がかった クリーム
    { on: 0, L: [[-30, 27], [-14, 34.2], [2, 36.6], [18, 30.6]], w: 4, c: [190, 174, 160], a: 0.4, soft: 0.95 },
    { on: 0, L: [[-62, -49], [-58, -29], [-48, -13], [-40, -1]], w: [14, 14, 11, 6], c: [226, 172, 120], a: 1, soft: 0.8 }, // えりと むね
    { L: [[-28, -59], [-26, -46], [-27, -32]], w: [6, 7, 7], c: [186, 114, 70], a: 0.75, soft: 0.95 }, { L: [[-46, -65], [-39, -57], [-37, -42]], w: [6, 7, 6], c: [214, 158, 106], a: 0.9, soft: 0.95 }, // くびの うしろの 明るい 帯
    { on: 0, L: [[64, -41], [60, -23], [64, -7], [56, 3]], w: [9, 11, 10, 8], c: [224, 217, 210], a: 1, soft: 0.6 }, // しっぽの つけねの 白い こし
    { on: 2, L: [[-36, -51], [-32, -35], [-28, -19], [-25, -5]], w: [9, 14, 13, 8], c: [174, 96, 56], a: 1, soft: 0.95 },
    { on: 2, L: [[-44, -47], [-42, -31], [-38, -15]], w: [6, 6, 4], c: [216, 158, 106], a: 0.8, soft: 0.95 },
    { on: 2, L: [[-26, -8], [-28, 4], [-31, 14]], w: [9, 10, 9], c: [180, 142, 112], a: 0.9, soft: 0.95 }, // ひじの あたりで 赤ちゃが すこしずつ 灰色に なる
    { on: 2, L: [[-27, 15], [-30, 24], [-34, 40], [-36, 54]], w: [8, 11, 12, 13], c: [172, 160, 154], a: 1, soft: 0.95 },
    { on: 2, e: [-38, 57, 10, 7], c: [158, 147, 142], a: 1, soft: 0.95 },
    { L: [[52, -32], [46, -18], [38, -4]], w: [13, 16, 15], c: [198, 185, 177], a: 1, soft: 0.95 }, // ももと せなかの さかいを ぼかす ため、ここだけ 両方に かける
    { on: 1, L: [[46, -14], [36, 3], [30, 19.8], [46, 36.6], [64, 54]], w: [16, 18, 18, 16, 16], c: [186, 173, 167], a: 1, soft: 0.7 },
    { on: 1, L: [[66, 56], [54, 59], [40, 60]], w: 8, c: [168, 156, 150], a: 1, soft: 0.95 },
    { on: 1, L: [[62, -2], [56, 10], [58, 24], [66, 42]], w: [5, 6, 6, 6], c: [178, 165, 159], a: 1, soft: 0.8 }, // あしの うしろの ふち
    { L: [[24, -38], [34, -43], [46, -45]], w: [7, 7, 5], c: [162, 88, 52], a: 0.75, soft: 0.95 }, // ももの 上は せなかの 赤ちゃが うすれて 灰色に なる
    { L: [[22, -30], [20, -14], [18, 2]], w: 5, c: [190, 136, 100], a: 0.7, soft: 0.95 },
    { on: 1, L: [[64, -31], [65, -17], [62, -5], [57, 5.4]], w: 6, c: [228, 222, 216], a: 0.95, soft: 0.9 },
    { on: 1, L: [[54, 10.2], [46, 17.4], [36, 21]], w: 3.6, c: [136, 126, 124], a: 0.6, soft: 0.95 },
    { e: [17, 14, 3.4, 11, -0.1], c: [120, 104, 96], a: 0.5, soft: 0.95 }, // ももが おなかに おとす かげ
    { on: 1, L: [[34, 35.4], [46, 47], [58, 57]], w: 3.6, c: [140, 131, 130], a: 0.6, soft: 0.95 },
  ],
});
const PM_FLOW = flowOf([
  [-60, -47, 1.3], [-56, -27, 1.3], [-46, -11, 1.1], [-42, -61, 0.5], [-26, -57, 0.15], [0, -57, 0.1], [26, -54, 0.3], [48, -45, 0.7], [-6, -41, 0.5], [14, -39, 0.55], [-4, -21, 0.8], [8, -21, 0.85], [-4, 1, 0.7], [-28, 10.2, 0.8], [0, 27, 0.2], [20, 19.8, -0.2], [62, -27, 1.6],
  [-36, -43, 1.3], [-26, -37, 1.3], [-28, -15, 1.35], [-24, 1, 1.6], [-30, 24.6, 1.85], [-34, 48, 1.7],
  [42, -31, 1.1], [56, -25, 1.5], [30, -13, 1.5], [46, -7, 1.6], [26, 12.6, 1.5], [40, 10.2, 1.4], [32, 29.4, 0.8], [50, 34.2, 0.9], [62, 50, 0.9],
]);
// 手と 足: 手は えだの 上に こうを のせ、4本の ゆびを まえから 手前へ まわして つかむ。足は かかとから つまさきまでが 長く、親ゆびだけ はなれて えだを はさむ。
// fade で うで・すねに とけこませる（べつの 手を はめた 手ぶくろに 見せない）。[こう, ゆび…, fade, 毛の むき]
const PM_HANDS = {
  farHand: [[[-81.4, 44], [-73, 45], [-73.2, 51], [-75, 56.4], [-81, 59.4], [-88, 59.6], [-91, 56.6], [-87.6, 52], [-84, 47.4]], [
    [[[-77, 55], [-77.6, 60], [-80.4, 64]], [4, 3.5, 2.6]],
    [[[-87, 55], [-93, 56], [-98, 59], [-100.6, 63.4]], [3.8, 3.6, 3.1, 2.4]], [[[-86, 57], [-91.4, 59], [-95.4, 62.6], [-96.6, 67]], [4, 3.6, 3.1, 2.4]], [[[-84, 58], [-88.4, 61], [-91, 65], [-91.2, 69]], [4, 3.6, 3, 2.4]]], [43, 53], 2],
  nearHand: [[[-39, 46], [-29, 46], [-28.8, 51], [-29.8, 55.6], [-34.6, 60], [-42, 61], [-46.6, 58.6], [-45, 54], [-41, 49]], [
    [[[-31.6, 55], [-31, 61], [-33.4, 66]], [4.6, 4, 2.8]],
    [[[-43, 56], [-49.6, 56.8], [-55, 59.8], [-58, 64.6]], [4.3, 4, 3.4, 2.5]], [[[-42, 58], [-48, 60.4], [-52.4, 64.6], [-54, 69.4]], [4.5, 4.1, 3.5, 2.6]], [[[-40, 59], [-44.8, 62.8], [-47.8, 67.4], [-48.4, 72]], [4.5, 4, 3.4, 2.6]], [[[-37.6, 59], [-41, 63.6], [-42.6, 68], [-42.4, 72]], [4.2, 3.7, 3.1, 2.4]]], [43, 54], 1.8],
  farFoot: [[[74, 51], [84, 49], [92, 51], [92.4, 56.6], [87, 61], [78, 62.4], [71, 62.4], [68.4, 58.6], [70.2, 54.8]], [
    [[[77, 59], [74, 64], [75, 69]], [4.8, 4.2, 3]],
    [[[72, 58], [65.4, 57.6], [60, 59.6], [56.6, 64]], [4, 3.6, 3.1, 2.4]], [[[72, 60.4], [66, 61.4], [61.6, 64.6], [60, 69]], [4.2, 3.7, 3.1, 2.4]], [[[74, 61], [69.6, 64], [66.6, 68], [66, 72]], [4, 3.5, 3, 2.3]]], [42, 58], 2.2],
  nearFoot: [[[47.6, 50], [60, 49], [68, 52], [68.6, 57.6], [63.4, 62.4], [54, 64], [44.6, 64], [39.4, 62], [39.6, 57.8], [43.2, 54.2]], [
    [[[50, 61], [46.4, 67], [47.6, 73]], [6, 5.2, 3.6]],
    [[[43, 59], [35.4, 58], [29, 59.6], [24.6, 64]], [4.4, 4.1, 3.5, 2.6]], [[[43, 61.4], [35.6, 62], [30, 65], [27.4, 70]], [4.6, 4.2, 3.6, 2.7]], [[[44, 63], [38, 65.4], [33.6, 69.4], [32.4, 74]], [4.5, 4, 3.4, 2.6]], [[[46, 64], [41.6, 67.4], [39, 71.4], [38.8, 75.4]], [4.1, 3.6, 3.1, 2.4]]], [42, 60], 2.4],
};
function paw(ctx, id, [base, fingers, fade, flow = 1.6], { c, dark, dim = 1, nail, hair = 1.8, n = 480, melt = null }) {
  const R = once(id, () => relief({
    base, step: 0.72, row: 0.46, tol: 4, color: c, dim, contrast: 0.62, ao: 0.15, puffs: 12,
    over: fingers.map(([pts, w]) => ({ pts: snake(pts, w, 14).outline, root: [...pts[0], ...pts[1]], lift: 2, out: 1, sink: 0.25, k: 0.9 })),
    paint: fingers.flatMap(([pts], i) => [{ on: i + 1, L: pts.slice(1), w: [1.4, 3, 3.4], c: dark, a: 0.75, soft: 0.95 }]),
  }));
  paintRelief(ctx, R, melt ?? fade);
  const seen = (x, y) => { return (y - fade[0]) / (fade[1] - fade[0]) < 0.6 ? 0 : 1; };
  drawHairs(ctx, once(`${id}H`, () => hairs(R, n, 31, () => flow, { len: hair, light: 0.3, dark: 0.3, where: seen })), 0.17, 0.5);
  for (const [pts, w] of fingers) { // つめと、ふしの しわ
    const [a, b] = pts.slice(-2);
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const r = w[w.length - 1] * 0.34;
    shape(ctx, ell(b[0] - Math.cos(d) * r * 0.1, b[1] - Math.sin(d) * r * 0.1, r * 0.95, r * 0.66, 10, d), nail);
    const k = pts.length - 2;
    for (const q of [0, 0.5]) { const [x, y] = pts[k]; const u = Math.cos(d); const v = Math.sin(d); stroke(ctx, [[x + u * q - v * w[k] * 0.3, y + v * q + u * w[k] * 0.3], [x + u * (q + 0.25), y + v * (q + 0.25)], [x + u * q + v * w[k] * 0.3, y + v * q - u * w[k] * 0.3]], 'rgba(30,24,24,0.35)', 0.2); }
  }
}
// うで・すねの りんかくは こうと かかとまで つづけて あり、その 上へ 手足の 細かい 形を つまさきの むきに だんだん 出す（手くび・足くびに さかいの 線を 出さない）: [はじまり x, y, むき x, y, 長さ]
const PM_MELT = { nearFoot: [50, 50, -0.8, 0.5, 9], farFoot: [78, 51, -0.8, 0.5, 9], nearHand: [-34, 48, -0.45, 0.9, 8], farHand: [-78, 47, -0.5, 0.86, 8] };
function pmHand(ctx, key, far) {
  const foot = key.endsWith('Foot');
  paw(ctx, `pm${key}`, PM_HANDS[key], {
    c: far ? [140, 130, 126] : foot ? [164, 153, 147] : [156, 145, 140],
    dark: foot ? (far ? [92, 85, 86] : [108, 100, 100]) : far ? [88, 82, 84] : [100, 93, 96],
    dim: far ? 0.94 : 1,
    melt: (x, y) => { const [mx, my, u, v, l] = PM_MELT[key]; return smooth(((x - mx) * u + (y - my) * v) / l); },
    nail: far ? '#3a3332' : '#453d3b',
  });
}
// 顔: ひたいは とても ひくく、赤ちゃの 毛が まゆの すぐ 上から はえて うしろ頭へ ねる。ほおの うしろと あごの 下は 明るい えりの 毛。
// はなは 両目の あいだから はじまり、むこうの 目の 下を とおって 口の 前へ たれる（ほおの 前に べつに つけると ゴムの はなに 見える）。
// あたまの 形は くびれずに えりへ つづき、うしろ下を ななめに うすれさせて からだに とけこませる
const PM_HEAD = [
  [-91.4, -66], [-89.4, -72], [-83, -77], [-73, -79.6], [-61, -78.4], [-50.6, -73.6], [-42, -66.6], [-33, -60.4], [-24, -54], [-20, -39], [-24, -23], [-34, -10], [-43, -7], [-51, -14], [-59, -20.6], [-67.6, -24.8], [-76, -26.6], [-83.6, -27], [-89.4, -30.4], [-91, -36], [-89.6, -44], [-89.6, -52], [-91.4, -59],
];
const PM_NOSE = [
  [-82, -69], [-85.6, -62.6], [-91, -57.4], [-97.4, -51], [-103.6, -43], [-107, -34.4], [-105.2, -26.8], [-99, -23.4], [-92.4, -25.4], [-87.6, -31], [-84, -37.4], [-80, -44], [-77, -51], [-76, -58], [-77.4, -65],
];
const PM_FADE = (x, y) => 1 - smooth(((x + 46) * 0.66 + (y + 39) * 0.75) / 15);
const PM_FACE = () => relief({
  base: PM_HEAD, step: 0.82, row: 0.46, tol: 3.8, color: [212, 150, 98], contrast: 0.66, ao: 0.1, dim: 0.95, warm: [1.02, 0.99, 0.95], cool: [0.9, 0.84, 0.85], puffs: 22, k: 0.8,
  over: [{ pts: PM_NOSE, root: [-76, -61, -91, -42], lift: 5, out: 1, sink: 0.45, k: 1.15, relief: [{ e: [-98, -34, 6, 6], h: 2 }] }], // root を ななめに して、まゆの あいだと ほおから なだらかに もり上げる
  relief: [
    { L: [[-91, -65.6], [-86, -66.8], [-79, -66.6], [-72, -66.4], [-64, -62.6]], w: 2.8, h: 2.6, side: -1, step: 2.4 }, // まゆの ほねの ひさし
    { e: [-73, -61.6, 4.4, 3.4], h: -2.4 }, { e: [-87, -63, 2.8, 3], h: -1.5 }, // 目の くぼみ
    { e: [-68.6, -56.4, 6, 2.6, 0.2], h: 1.3 }, // ほおぼね
    { e: [-83, -40, 7.6, 4.6], h: 3 }, { e: [-83, -31.4, 7, 3], h: 2.2 }, // 口もと・あご
    { L: [[-77, -47], [-74, -43], [-72.6, -38], [-73.6, -32]], w: 2.6, h: 0.8, groove: true }, // はなさきと ほおの さかい（口もとが 前へ 出る）
    { L: [[-66, -26], [-61, -35], [-58, -47], [-57, -59]], w: 4.4, h: 1.3, side: 1, step: 3 }, // ほおの うしろの えりが もり上がる
    { e: [-50, -47, 10, 13], h: 2 },
  ],
  paint: [
    { on: 0, L: [[-58, -62], [-58, -47], [-64, -33], [-74, -26]], w: [5, 7, 7, 5], c: [232, 190, 142], a: 0.95, soft: 0.9 }, // ほおの うしろから あごの 下へ まわる 明るい えり
    { on: 0, L: [[-50, -65], [-46, -49], [-50, -29], [-58, -19]], w: [5, 7, 7, 5], c: [216, 156, 102], a: 0.7, soft: 0.95 },
    { on: 0, L: [[-88, -62], [-78, -62], [-70, -59], [-68, -49], [-72, -39], [-84, -35]], w: [5, 6, 6, 6, 6, 5], c: [192, 112, 80], a: 1, soft: 0.9 }, // はだ
    { on: 0, e: [-78, -49, 9, 12], c: [188, 108, 78], a: 1, soft: 0.6 }, { on: 0, e: [-88, -57, 6, 5], c: [184, 104, 76], a: 1, soft: 0.8 },
    { on: 0, L: [[-65, -60], [-64, -50], [-67, -40], [-73, -32]], w: [4, 5.4, 5, 3], c: [206, 142, 94], a: 0.85, soft: 0.95 }, // ほおの うしろ半分は オレンジの 毛（はだは はなと 目の まわりだけ）
    { on: 0, L: [[-91, -36], [-84, -38], [-77, -39]], w: 2.6, c: [150, 80, 58], a: 0.6, soft: 0.95 }, // はなが 口もとへ おとす かげ
    { on: 0, L: [[-90, -33], [-83, -32], [-77, -32]], w: 3.6, c: [184, 108, 80], a: 1, soft: 0.8 }, // 口の 下にも はだが つづく
    { on: 0, L: [[-86, -26.6], [-78, -26.4], [-70, -25.6], [-60, -20]], w: [1.6, 2.4, 3, 3], c: [255, 222, 180], a: 0.9, soft: 0.95 }, // あごの 白っぽい ひげ
    { on: 0, L: [[-90, -70.6], [-80, -73], [-67, -73.6], [-56, -70.4], [-49, -65]], w: [3, 4.4, 5, 4.4, 3], c: [112, 47, 29], a: 1, soft: 0.95 },
    { on: 0, L: [[-72, -71.4], [-62, -68.6], [-54, -63.6]], w: [3, 3.2, 1.6], c: [126, 56, 34], a: 0.75, soft: 0.95 }, // こい 毛は こめかみまで 下りる（ひたいの 上だけだと ぼうしに 見える）
    { on: 0, L: [[-58, -75], [-48, -68], [-40, -60], [-34, -52]], w: [4.4, 4.8, 4.6, 4], c: [158, 80, 46], a: 0.85, soft: 0.95 }, // うしろ頭の 赤ちゃは だんだん うすれる
    { on: 0, e: [-72.8, -62, 5.4, 3.8], c: [136, 70, 50], a: 0.85, soft: 0.95 }, { on: 0, e: [-87, -63, 3.4, 3.4], c: [142, 74, 54], a: 0.8, soft: 0.95 },
    { on: 1, L: [[-80, -66], [-88, -54], [-98, -37]], w: 13, c: [184, 106, 78], a: 1, soft: 0.5 },
    { on: 1, e: [-99, -33, 6, 5.4], c: [192, 114, 90], a: 0.8, soft: 0.9 },
    { on: 1, L: [[-78, -56], [-81, -47], [-87, -37]], w: 2.6, c: [164, 88, 64], a: 0.5, soft: 0.95 },
  ],
});
const PM_HAIRFLOW = flowOf([[-88, -70, -0.7], [-78, -75, -0.15], [-66, -76, 0.15], [-54, -73, 0.5], [-46, -65, 0.7], [-62, -67, 0.4], [-60, -55, 0.9], [-60, -41, 1.2], [-68, -31, 1.2], [-80, -28, 1.5], [-48, -51, 1], [-50, -31, 1.2], [-40, -41, 0.9], [-36, -21, 1.1]]);
function pmFace(ctx, face) {
  // はだの ところ（はな・目の まわり）には 長い 毛を ひかず、ほおの はしへ むかって だんだん 長く する（はだと 毛の さかいを 線に しない）。えりの うしろ下は からだの 毛に まかせて うすれさせる
  const skin = (x, y) => { const d = Math.min(Math.hypot((x + 81) / 12, (y + 49) / 18), Math.hypot((x + 97) / 12, (y + 38) / 15)); return PM_FADE(x, y) < 0.5 ? 0 : y < -69 ? 0.8 : d < 0.62 ? 0 : 0.3 + clamp((d - 0.62) * 1.5) * 0.9; };
  drawHairs(ctx, once('pmFaceHair', () => hairs(face, 3800, 41, PM_HAIRFLOW, { len: 2.9, light: 0.26, dark: 0.24, where: skin, area: [-92, -81, -30, -7] }).concat(fringe(face, 460, 44, PM_HAIRFLOW, { len: 2.2, out: 0.35, keep: (x, y) => ((x < -88 && y > -66) || x > -40 ? 0 : y > -36 ? 0.45 : 1) }))), 0.18, 0.6);
  // はなと ほおの はだ: ごく みじかい 毛と うすい まだら（ゴムの ように つるつるに 見せない）
  drawHairs(ctx, once('pmNoseH', () => hairs(face, 1300, 45, flowOf([[-82, -63, 2], [-90, -55, 2.2], [-100, -37, 1.9], [-74, -49, 1.3], [-80, -39, 1.5]]), { len: 0.9, light: 0.24, dark: 0.26, where: (x, y) => (Math.min(Math.hypot((x + 77) / 11, (y + 49) / 15), Math.hypot((x + 96) / 11, (y + 39) / 15)) < 1 ? 1 : 0), area: [-106, -66, -66, -24] })), 0.17, 0.5);
  pmEar(ctx);
  const rnd = seeded(42);
  // ひたいの 毛の はえぎわ: まゆの 上から うしろへ ねた 短い 毛が、ふぞろいに はだへ のぞく（まっすぐな ふちは ぼうしに 見える）
  const line = [[-90.4, -67.6], [-85, -69], [-78, -69], [-71, -68.6], [-64, -65.4], [-58, -62.4], [-53, -60]];
  const edge = (n, back, len) => Array.from({ length: n }, () => {
    const q = rnd() * (line.length - 1.001);
    const [a, b] = [line[Math.floor(q)], line[Math.floor(q) + 1]];
    const [x, y] = [mix(a[0], b[0], q % 1), mix(a[1], b[1], q % 1)];
    const down = rnd() < back; // 一部は まゆの 上へ みじかく たれる
    return [x + (rnd() - 0.5) * 2, y + (rnd() - 0.62) * 5, down ? 1.5 + rnd() * 0.8 : PM_HAIRFLOW(x, y) + (rnd() - 0.5) * 0.7, len * (0.4 + rnd() * 0.9) * (down ? 0.6 : 1), 0.26, (rnd() - 0.5) * 0.5];
  });
  locks(ctx, edge(260, 0.25, 3), 'rgba(112,46,28,0.34)');
  locks(ctx, edge(200, 0.2, 3), 'rgba(190,104,64,0.34)');
  // 口: 大きな はなの うしろから 口の はしまで。はしを 下げると ふきげんな おじいさんに 見えるので、すこし 上げて やわらかく きえさせる
  stroke(ctx, [[-90, -35.5], [-85.6, -35.5], [-80.8, -36.2], [-77, -37.6], [-75, -39]], lgrad(ctx, -84, 0, -75, 0, ['rgba(84,34,28,0.42)', 'rgba(96,42,32,0.3)', 'rgba(110,50,38,0)']), 0.7);
  stroke(ctx, [[-90, -35.5], [-87, -35.4], [-83.6, -35.7]], lgrad(ctx, -90, 0, -83.4, 0, ['rgba(60,24,22,0.5)', 'rgba(70,28,24,0.4)', 'rgba(84,34,28,0)']), 0.95); // はなの かげに 入る ところは 太く（1本の 同じ 太さの 線は かいた 口に 見える）
  // はなの よこから 口もとへ 下りる こまかい しわ
  for (const [x, y, l] of [[-78.4, -47, 8], [-76, -48, 10], [-73.6, -47, 10], [-71.4, -44.6, 8]]) stroke(ctx, [[x, y], [x + 0.9, y + l * 0.5], [x + 0.2, y + l]], 'rgba(110,50,38,0.24)', 0.36);
  // はなの あな: はなの 下の うら がわに ほそ長く
  shape(ctx, [[-89.6, -32], [-89.4, -30.4], [-91.6, -27.8], [-95, -26.2], [-95.2, -27.2], [-92.2, -29.2]], 'rgba(84,32,28,0.6)');
  // 目の まわりの かげが 顔の 外の 白い 紙へ にじまない ように、顔の 中だけに 描く
  within(ctx, PM_HEAD, () => { for (const [x, y, r, sq] of [[-73.3, -61.4, 3, 1.02], [-87, -62.4, 2.55, 0.76]]) {
    ctx.fillStyle = rgrad(ctx, x, y, r * 2.6, ['rgba(96,42,32,0.4)', 'rgba(96,42,32,0.24)', 'rgba(96,42,32,0)']);
    ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
    orb(ctx, x, y, r, { sq, iris: '#80481f', fold: '104,46,34' });
  } });
}
// みみ: えりの 毛に 半分 うもれる。小さすぎると ボタンに、ふちが ぐるりと 閉じると あなに 見えたので、
//   上と うしろの ふちだけを 見せ、前と 下は 毛で かくす
function pmEar(ctx) {
  shape(ctx, [[-49.6, -55], [-50, -59.4], [-48.2, -62.8], [-44.8, -63.4], [-42.2, -60.8], [-42, -57], [-44.2, -54], [-47.2, -53.4]], lgrad(ctx, -51, -64, -42, -53, ['#d29a78', '#b9805f', '#a06c4c']));
  disc(ctx, -46.6, -58, 4.4, rgrad(ctx, -46.9, -58.2, 4.2, ['rgba(104,58,42,0.72)', 'rgba(120,70,50,0.42)', 'rgba(140,86,62,0)']));
  const ear = seeded(46);
  const tuft = (n, x, y, w, h, a, c) => locks(ctx, Array.from({ length: n }, () => [x + ear() * w, y + ear() * h, a + ear() * 0.7, 2.4 + ear() * 2.6, 0.42, 0.25]), c);
  tuft(46, -52, -62.6, 3, 8.6, 0.15, 'rgba(214,156,104,0.75)'); // ほおの 毛が 前の ふちに かぶさる
  tuft(40, -49.6, -55.6, 7, 2.6, 0.5, 'rgba(208,160,112,0.75)'); // 下の ふち
  tuft(16, -49, -64.6, 5.6, 1.6, 0.5, 'rgba(172,84,46,0.6)'); // あたまの 毛
}
// しっぽ: からだと 同じ くらい 長い。しりから 上へ 弓なりに 出て、えだの むこうへ たれる
const PM_TAIL = [[56, -33], [67, -42], [80, -48], [94, -44], [106, -30], [111.6, -10], [111, 14], [107.6, 38], [107, 60], [113, 77]];
export const proboscisMonkey = {
  group: 'monkey', level: 2, similar: ['monkey', 'mandrill', 'gibbon'],
  box: [-119, -83, 119, 82],
  draw(ctx) {
    const tail = once('pmTail', () => relief({ base: snake(PM_TAIL, [11, 9.6, 8.6, 8, 7.6, 7.2, 6.8, 6.4, 5.8, 4.4], 34).outline, step: 1.45, row: 1, tol: 3.6, color: [210, 203, 197], cool: [0.9, 0.88, 0.9], contrast: 0.66, paint: [{ L: [[56, -28], [66, -32]], w: 6, c: [190, 176, 166], a: 0.6, soft: 0.95 }] }));
    const far = once('pmFar', () => relief({ base: PM_FARLEG, step: 1.6, row: 0.9, tol: 4, color: [150, 140, 135], cool: [0.88, 0.85, 0.87], dim: 0.9, contrast: 0.66, relief: [{ L: [[62, 30], [74, 40], [86, 52]], w: 2, h: 1, groove: true }, { e: [74, 28, 8, 4, 0.8], h: 1.2 }], paint: [{ L: [[40, 6], [54, 14], [60, 26]], w: 11, c: [104, 95, 93], a: 0.8, soft: 0.95 }] }));
    const farA = once('pmFarA', () => relief({ base: PM_FARARM, step: 1.6, row: 0.9, tol: 4, color: [148, 138, 133], cool: [0.88, 0.85, 0.87], dim: 0.92, contrast: 0.66, relief: [{ L: [[-50, 2], [-60, 18], [-74, 42]], w: 1.9, h: 1, groove: true }], paint: [{ L: [[-48, -22], [-54, -6], [-58, 8]], w: [13, 13, 9], c: [142, 78, 48], a: 0.95, soft: 0.95 }] }));
    const body = once('pm', PM_COAT);
    const face = once('pmFace', PM_FACE);
    const along = once('pmTailF', () => flowOf(PM_TAIL.slice(0, -1).map(([x, y], i) => [x, y, Math.atan2(PM_TAIL[i + 1][1] - y, PM_TAIL[i + 1][0] - x)])));
    paintRelief(ctx, tail);
    drawHairs(ctx, once('pmTailH', () => hairs(tail, 2200, 21, along, { len: 2.6, dark: 0.26 }).concat(fringe(tail, 480, 22, along, { len: 1.8, out: 0.25 }))), 0.22, 0.6);
    pmBranch(ctx);
    paintRelief(ctx, far);
    const farFlow = flowOf([[50, 0, 1.4], [56, 20, 1.2], [70, 32, 0.8], [88, 48, 0.9]]);
    drawHairs(ctx, once('pmFarH', () => hairs(far, 1100, 23, farFlow, { len: 2.8 }).concat(fringe(far, 260, 24, farFlow, { len: 1.6, out: 0.3, keep: (x, y) => (y > 50 ? 0 : 1) }))), 0.24, 0.55);
    pmHand(ctx, 'farFoot', true);
    paintRelief(ctx, farA);
    const armFlow = flowOf([[-52, -14, 1.6], [-56, 6, 1.8], [-64, 24, 2], [-76, 46, 2]]);
    drawHairs(ctx, once('pmFarAH', () => hairs(farA, 1100, 25, armFlow, { len: 2.6 }).concat(fringe(farA, 240, 26, armFlow, { len: 1.7, out: 0.3, keep: (x, y) => (y > 46 ? 0 : 1) }))), 0.24, 0.55);
    pmHand(ctx, 'farHand', true);
    paintRelief(ctx, body);
    drawHairs(ctx, once('pmHair', () => hairs(body, 5200, 27, PM_FLOW, { len: 3.2, light: 0.24, dark: 0.22 })), 0.22, 0.5);
    drawHairs(ctx, once('pmLong', () => hairs(body, 2600, 36, PM_FLOW, { len: 6, light: 0.34, dark: 0.34, where: (x, y) => (y < 10 && x < 30 ? 1 : 0.55) })), 0.3, 0.4);
    drawHairs(ctx, once('pmFringe', () => fringe(body, 700, 28, PM_FLOW, { len: 2.2, out: 0.3, keep: (x, y) => (y > 20 ? 0.6 : 1) }).concat(fringe(body, 460, 29, PM_FLOW, { len: 1.5, out: 0.2, form: 1, keep: (x, y) => (y > 50 ? 0 : 1) }), fringe(body, 420, 30, PM_FLOW, { len: 1.8, out: 0.25, form: 2, keep: (x, y) => (y > 46 ? 0 : 1) }))), 0.26, 0.75);
    // うで・あしは 毛なみの 向きが わかる ように、長めの 明るい 毛と 暗い 毛を 足す（なめらかな ままだと 石こうに 見える）
    drawHairs(ctx, once('pmLimb', () => hairs(body, 3400, 39, PM_FLOW, { len: 4.4, light: 0.32, dark: 0.4, where: (x, y) => ((x > 18 && y > -30) || (y > 4 && x < -12) ? 1 : 0), area: [-48, -34, 72, 54] })), 0.22, 0.5);
    pmHand(ctx, 'nearFoot');
    pmHand(ctx, 'nearHand');
    paintRelief(ctx, face, PM_FADE);
    pmFace(ctx, face);
    pmRuff(ctx);
  },
};
// えりの 毛の すそ: 長さの ちがう 毛先が かたと むねの 上に ばらばらに かかる（そろえると よだれかけに 見える）
function pmRuff(ctx) {
  const list = once('pmRuff', () => { const rnd = seeded(33); return Array.from({ length: 620 }, () => { const t = rnd(); return [mix(-33, -55, t) + (rnd() - 0.5) * 13, mix(-56, -16, t) + (rnd() - 0.5) * (4 + t * 6), mix(0.5, 1.25, t) + (rnd() - 0.5) * 0.5, 3 + rnd() * 6, 0.36, (rnd() - 0.5) * 1.4]; }); });
  locks(ctx, list.slice(0, 260), 'rgba(222,164,110,0.34)');
  locks(ctx, list.slice(260, 480), 'rgba(244,208,160,0.3)');
  locks(ctx, list.slice(480), 'rgba(150,86,52,0.24)');
}
// えだ: あるく 足の 下に ほぼ よこに のびる
function pmBranch(ctx) {
  const mid = [[-115, 61], [-88, 63.4], [-50, 64.4], [-8, 65], [34, 68.6], [68, 69], [99, 72.4]];
  const R = once('pmBranch', () => relief({ base: snake(mid, [6, 10, 11.4, 12, 12, 10.6, 7], 32).outline, step: 1.5, row: 1, tol: 4, color: [128, 106, 88], contrast: 0.72, relief: [{ e: [-16, 63, 5, 3], h: 1.8 }, { e: [6, 68, 5, 3.4], h: 1.4 }], paint: [{ e: [-14, 65, 9, 4], c: [150, 140, 122], a: 0.6, soft: 0.9 }, { e: [84, 69, 8, 4], c: [152, 140, 122], a: 0.5, soft: 0.9 }, { L: [[-96, 60], [-74, 59]], w: 3, c: [60, 47, 41], a: 0.6, soft: 0.95 }, { L: [[-52, 60], [-28, 60]], w: 3, c: [56, 43, 38], a: 0.7, soft: 0.95 }, { L: [[28, 64], [64, 64.6]], w: 3, c: [56, 43, 38], a: 0.7, soft: 0.95 }, { L: [[66, 64], [92, 65]], w: 2.6, c: [64, 50, 44], a: 0.6, soft: 0.95 }] }));
  paintRelief(ctx, R);
  drawHairs(ctx, once('pmBark', () => hairs(R, 1200, 35, flowOf([[-90, 63, 0.06], [-20, 64, 0.02], [30, 68, 0.06], [90, 71, 0.1]]), { len: 4.5, light: 0.3, dark: 0.5 })), 0.35, 0.45);
}

// ---------- ゲラダヒヒ ----------
// 写真（オトナの オス、すわった すがた）で はかった 比（てっぺんの 毛〜じめん ＝ 1）→ 絵:
//   からだの はば 0.75 → 0.80、顔（まゆ〜あご）0.26〜0.30 → 0.29、目の あいだ 0.06 → 0.06、うでの 太さ 0.09 → 0.09。
//   顔の 中（たて ＝ 1）: はなの あな 0.40〜0.43 → 0.43、口 0.67〜0.72 → 0.73。まゆの はば 1 に たいして くびれ 0.7 → 0.8、はなさき 0.8〜1.0 → 1.07。
//   赤い はだ: 下の はばは 顔の はばの 0.85〜1.15 → 1.08、のどの えりは 0.75〜1 → 1、あいだの 帯の 太さは 下の はばの 0.08〜0.12 → 0.12。しっぽ: あたま〜しりの 0.6〜0.7 → 0.7（ふさは 先の 1/4 だけ）。
// 顔は「まゆの ほねが 出て、はなすじが 細く くびれ、その 下で まるい はなさきが ふくらむ」。上から 下まで 同じ はばに すると 木の お面に 見える。
// あごと かたの まわりは ほぼ 黒、ほおの 毛は わら色。この さが ないと 顔と むねの 赤が しずむ。
// しせいは 草を 食べる ときの すわりかた。むこうの うでは からだから はなして じめんに つき、しっぽは 右へ のばす（影の クイズで あたま・うで・しっぽが 分かれて 見える）。両ひざは 前に 立て、あいだの おなかは おくで くらく する。
const GE_TORSO = [
  [-50, -24], [-30, -28], [-8, -24], [2, 0], [8, 26], [26, 32], [42, 46], [50, 62], [48, 76], [36, 80.6], [18, 80], [2, 77], [-10, 74.6], [-22, 73], [-34, 74], [-44, 70], [-49, 58], [-52.4, 36], [-55, 8],
];
const GE_TORSO_COAT = () => relief({
  base: GE_TORSO, step: 1.6, row: 1.1, tol: 3.6, color: [140, 116, 90], contrast: 0.66, ao: 0.08, dim: 0.97, warm: [1.02, 0.99, 0.95], cool: [0.92, 0.88, 0.9],
  relief: [
    { e: [-34, 4, 15, 16], h: 4 }, { e: [-24, 48, 13, 16], h: 5 }, // むね・おなか
    { L: [[-25, 30], [-24, 46], [-24, 70]], w: 2.4, h: 0.8, groove: true }, // おなかの まんなかの すじ
  ],
  paint: [
    { e: [-25, 54, 16, 22], c: [104, 84, 66], a: 0.95, soft: 0.8 },
    { e: [-25, 44, 9, 10], c: [126, 105, 84], a: 0.6, soft: 0.95 },
    { L: [[-34, 42], [-33, 58], [-36, 72]], w: 4.4, c: [54, 42, 35], a: 0.85, soft: 0.95 }, { L: [[-14, 40], [-16, 56], [-12, 72]], w: 4.6, c: [54, 42, 35], a: 0.85, soft: 0.95 }, // ひざの かげ（おなかは 両ひざの おくに ある）
    { L: [[-36, 72], [-22, 74], [-8, 74]], w: 3.4, c: [44, 35, 30], a: 0.8, soft: 0.95 },
    { e: [-34, 8, 24, 26], c: [172, 165, 160], a: 1, soft: 0.5 },
    { e: [-34, 30, 15, 8], c: [214, 209, 204], a: 0.9, soft: 0.95 },
    { L: [[-56, -28], [-44, -28], [-30, -30]], w: 6, c: [40, 32, 30], a: 1, soft: 0.6 }, { L: [[-54, -22], [-58, 0], [-57, 26]], w: 6, c: [40, 32, 30], a: 0.9, soft: 0.95 }, { L: [[-10, -24], [-4, 0], [2, 24], [4, 34]], w: 8, c: [40, 32, 30], a: 0.95, soft: 0.8 },
  ],
});
// 足: すわると ひざが 両がわに 立ち、すねが まっすぐ 下りて 足くびで 細く なる。ももは うでの うしろを まわって しりへ つづく。
//   1まいの 長い 毛で おおうと スカートを はいた ように 見えるので、ひざの 丸み・すね・ももの 3つを 光と みぞで 分ける
const GE_FARLEG = [
  [-45, 31], [-51.6, 34], [-56.8, 41], [-59, 50], [-57, 58], [-52.4, 65], [-48.6, 70], [-46.4, 75], [-36.8, 75], [-36, 69], [-34.6, 61], [-32.4, 52], [-31.6, 42], [-34, 34], [-39, 31],
];
const GE_NEARLEG = [
  [-4, 28], [-10.6, 31], [-15, 38], [-16.8, 47], [-15.8, 56], [-12.8, 63], [-10.8, 68], [-10, 72.6], [1.6, 73], [4.6, 69], [10, 74], [22, 79], [38, 80], [50, 75.6], [52, 62], [45, 48], [31, 38], [15, 31], [4, 28],
];
const GE_LEGCOLOR = [142, 119, 94];
const GE_LEGFLOW = flowOf([[-46, 34, 2], [-54, 46, 1.7], [-50, 64, 1.3], [-38, 50, 1.5], [-5, 32, 1.7], [-12, 46, 1.7], [-8, 64, 1.4], [2, 50, 1.5], [14, 40, 1], [30, 46, 0.9], [26, 70, 1], [46, 66, 1.3]]);
const geLeg = (ctx, id, pts, o, n, lit) => { // lit ＝ ひざの 日なたの はし（かげの 毛を 白い むねの 上に 立てると、よごれに 見える）
  const R = once(id, () => relief({ base: pts, step: 1.4, row: 0.8, tol: 3.8, color: GE_LEGCOLOR, contrast: 0.8, ao: 0.09, warm: [1.02, 0.99, 0.95], cool: [0.9, 0.88, 0.92], ...o }));
  paintRelief(ctx, R);
  drawHairs(ctx, once(`${id}H`, () => hairs(R, n, 97, GE_LEGFLOW, { len: 5, light: 0.3, dark: 0.42 }).concat(fringe(R, n >> 3, 98, GE_LEGFLOW, { len: 4.4, out: 0.22, keep: (x, y) => (y > 74 ? 0 : 1) }), fringe(R, n >> 2, 96, GE_LEGFLOW, { len: 4, out: -0.3, keep: (x, y) => (y < 50 ? 1 : 0) }), fringe(R, n >> 2, 95, () => -1.2, { len: 2.4, out: 0.5, keep: (x, y) => (y < 42 && x < lit ? 1 : 0) }))), 0.27, 0.8);
  // 足くびに かぶさる 毛: 長さを そろえない
  drawHairs(ctx, once(`${id}A`, () => fringe(R, 620, 99, GE_LEGFLOW, { len: 5.4, out: 0.16, keep: (x, y) => (y > 66 && x < lit ? 0.4 + (Math.sin(x * 2.1) + 1) * 0.4 : 0) })), 0.27, 0.9);
};
// むねの はだ: のどを まわる えり → ほそい 帯 → 下で ひろがる ハート。上から 下まで とぎれない 1まいの はだ（帯が 切れると ちょうネクタイに 見える）
const GE_SKIN = [
  [-53, -20], [-50, -13.6], [-44, -8], [-39, -4.4], [-36.8, -0.4], [-36.6, 3.4], [-38, 7.6], [-41.6, 12.4], [-46.4, 17.8], [-50, 22.6], [-51, 25.4], [-48, 27], [-42, 27.4], [-36.6, 27.2], [-34.2, 26.4], [-31.4, 27.4], [-25, 28], [-18.4, 27.2], [-15.8, 25.2],
  [-17.4, 21.6], [-22.4, 15.6], [-28, 9.8], [-31.6, 5.4], [-32.4, 2], [-31.8, -1.4], [-28.6, -4.8], [-23.6, -7.8], [-18, -12.8], [-14.4, -19], [-32, -24],
];
const GE_CAPE = [
  [-14, -28], [-2, -44], [16, -46], [34, -32], [47, -12], [56, 8], [60, 28], [58, 44], [49, 52], [38, 51], [29, 42], [21, 32], [9, 24], [-1, 14], [-7, 2], [-12, -14],
];
const GE_CAPE2 = [[-46, -25], [-57, -23], [-67, -9], [-73, 9], [-74.6, 25], [-70, 33], [-63, 31], [-58, 20], [-56, 6], [-55, -8], [-48, -17]];
const GE_MANE = [
  [-41, -58], [-40, -66], [-34, -76], [-25, -82], [-12, -83], [1, -78], [12, -66], [17, -51], [13, -37], [4, -30], [-6, -33], [-13, -40], [-19, -46], [-24, -54], [-32, -60],
];
// 長い 毛の たば: 1つの たばの 毛は 先で あつまり、ゆるく なみうつ。根もと・中ほど・先で 色を かえ、下の だんから 順に かさねる
// clumps = [x, y, むき, 長さ, まがり, 明るさ, 根もとの ひろがり, 色の はじまり 0〜1]
function shag(seed, clumps, ramp, { each = 8, w = 0.34, layers = 5, to = 1, rough = 1 } = {}) {
  const rnd = seeded(seed);
  const sorted = clumps.slice().sort((a, b) => b[1] - a[1]);
  const out = [];
  const size = Math.ceil(sorted.length / layers);
  const n = ramp.length - 1;
  for (let g = 0; g < sorted.length; g += size) {
    const sets = new Map();
    for (const [x, y, a, l, bend = 0, f = 1, sp = 3, from = 0] of sorted.slice(g, g + size)) {
      const wave = (rnd() - 0.5) * 0.16 * rough * l;
      const tone = f * (0.86 + rnd() * 0.28);
      for (let q = 0; q < each; q++) {
        const [u, v] = [(rnd() - 0.5) * 2 * sp, (rnd() - 0.5) * 2 * sp];
        const L = l * (0.6 + rnd() * 0.55);
        const wild = rnd() < 0.12 ? 2.4 : 1; // はぐれた 毛
        const d = a + (rnd() - 0.5) * 0.2 * wild;
        const [cd, sd] = [Math.cos(d), Math.sin(d)];
        const B = bend * L + (rnd() - 0.5) * L * 0.14 * wild;
        const ff = Math.round(tone * (1 + (rnd() - 0.5) * 0.44 * rough) * 7) / 7;
        let [px, py] = [x + u, y + v];
        for (let s = 1; s <= 3; s++) { // 1本を 3つに わけて まげる（4つに しても 見た目は かわらず、時間だけ かかる）
          const t = s / 3;
          const k = 1 - t * 0.7;
          const o = B * t * t + wave * Math.sin(t * 5);
          const [nx, ny] = [x + u * k + cd * L * t - sd * o, y + v * k + sd * L * t + cd * o];
          const c = Math.min(n * 2, Math.round((from + (to - from) * (t - 0.1)) * n * 2));
          const key = (c * 64 + Math.round(ff * 7)) * 4 + s - 1;
          let list = sets.get(key);
          if (!list) sets.set(key, list = []);
          list.push(px, py, nx, ny);
          px = nx; py = ny;
        }
      }
    }
    out.push([...sets].map(([key, list]) => {
      const q = (key >> 8) / 2;
      const i = Math.min(n - 1, Math.floor(q));
      const f = ((key >> 2) & 63) / 7;
      return [w * [1.06, 0.95, 0.6][key & 3], css(...[0, 1, 2].map((k) => mix(ramp[i][k], ramp[i + 1][k], q - i) * f)), list];
    }));
  }
  return out;
}
function drawShag(ctx, S) {
  ctx.lineCap = 'butt';
  for (const layer of S) {
    for (const [w, c, L] of layer) {
      ctx.beginPath();
      for (let i = 0; i < L.length; i += 4) { ctx.moveTo(L[i], L[i + 1]); ctx.lineTo(L[i + 2], L[i + 3]); }
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  }
}
// 太さ w は 0.29 まで: ずかんの 大きさで 1ドットを こえると、ひく 時間が 3ばいに なる。ふさふさに したい ときは 本数（each）を ふやす
// 形の 中に たばの 根もとを ちらす
function strew(seed, pts, n, make) {
  const rnd = seeded(seed);
  const P = dense(pts, 5);
  const [xs, ys] = [P.map((p) => p[0]), P.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const out = [];
  for (let t = 0; out.length < n && t < n * 9; t++) {
    const [x, y] = [mix(x0, x1, (t * 0.7548777 + 0.3) % 1) + rnd() - 0.5, mix(y0, y1, (t * 0.5698403 + 0.6) % 1) + rnd() - 0.5]; // まんべんなく ちらす（らんすうだけだと はげた ところが できる）
    let c = false;
    for (let i = 0, k = P.length - 1; i < P.length; k = i++) if ((P[i][1] > y) !== (P[k][1] > y) && x < P[i][0] + ((y - P[i][1]) / (P[k][1] - P[i][1])) * (P[k][0] - P[i][0])) c = !c;
    if (c) { const v = make(x, y, rnd); if (v) out.push(v); }
  }
  return out;
}
// りんかくに そって 毛を 立てる（かたの ふちを 紙を 切った ように しない）
function hem(seed, line, n, a, len) {
  const r = seeded(seed);
  const L = dense(line, 8, false);
  return Array.from({ length: n }, () => { const [x, y] = L[Math.floor(r() * L.length)]; return [x, y, a + (r() - 0.5) * 0.5, len * (0.7 + r() * 0.6), 0, 1, 1.4, 0.05 + r() * 0.1]; });
}
const GE_DARK = [[32, 24, 23], [44, 32, 29], [70, 50, 40], [112, 82, 58], [166, 132, 92], [214, 186, 140]];
const GE_STRAW = [[40, 31, 28], [84, 63, 46], [134, 104, 71], [176, 145, 102], [208, 180, 134], [234, 212, 172]];
const GE_HANDS = {
  farHand: [[[-79, 55], [-69.4, 55], [-69.6, 64], [-70.4, 71], [-72.6, 75.6], [-78, 77.4], [-82.6, 76], [-82.4, 66], [-80.8, 60]], [
    [[[-72.6, 70], [-68.6, 74], [-69, 78.4]], [4.2, 3.6, 2.8]],
    [[[-74.6, 73], [-75.4, 77.6], [-77.6, 80.8]], [4.3, 3.8, 2.9]], [[[-77.4, 73], [-79.8, 77], [-83, 80]], [4.3, 3.8, 2.9]], [[[-79.6, 72], [-83.6, 75.6], [-87, 78.4]], [4.2, 3.6, 2.8]], [[[-80.8, 70], [-85.4, 72.8], [-88.6, 75.6]], [3.9, 3.3, 2.6]]], [55, 62]],
  farFoot: [[[-44, 66], [-33, 68], [-34, 74], [-39, 78.6], [-47, 80], [-53, 77.6], [-51, 71.6]], [
    [[[-40, 75], [-38.6, 79], [-41, 81.6]], [4.6, 4, 3]],
    [[[-45, 76], [-47.6, 79.8], [-50.6, 81.8]], [4.3, 3.8, 2.9]], [[[-48.4, 75.4], [-52.4, 78.6], [-55.6, 80.4]], [4.2, 3.7, 2.8]], [[[-50.4, 73.6], [-55, 76.2], [-58.2, 78.4]], [4, 3.4, 2.6]]], [63, 68]],
  nearFoot: [[[-10, 61], [3, 61], [5.4, 69], [4, 75.6], [-4, 79.4], [-16, 80.6], [-26, 79.6], [-27.6, 76], [-22, 72.6], [-14.6, 69]], [
    [[[-16, 73.4], [-21.4, 72.6], [-26, 74.4]], [5, 4.3, 3.2]],
    [[[-20, 75.4], [-27, 75.8], [-32.4, 77.8]], [4.7, 4.2, 3.1]], [[[-20, 77.4], [-27.6, 78.4], [-33, 80.4]], [4.6, 4.1, 3.1]], [[[-17, 79], [-24, 80.8], [-29.4, 82.4]], [4.3, 3.7, 2.8]]], [61, 67]],
  nearHand: [[[12, 58], [22.8, 58], [22.8, 66], [23.6, 72.6], [19, 76], [12.6, 76.4], [8.8, 72.4], [11.4, 66]], [
    [[[11.8, 69], [8, 73], [7.8, 77.6]], [4.3, 3.7, 2.8]],
    [[[13.6, 73], [12, 78], [10.6, 81]], [4.3, 3.9, 3]], [[[16.8, 73.6], [16.8, 78.6], [16, 81.8]], [4.4, 3.9, 3]], [[[19.8, 73], [21.4, 77.6], [21.6, 80.8]], [4.3, 3.8, 2.9]], [[[22, 71], [25.4, 74.6], [27, 77.8]], [4, 3.4, 2.6]]], [58, 65]],
};
const geHand = (ctx, key, far) => paw(ctx, `ge${key}`, GE_HANDS[key], { c: far ? [46, 40, 40] : [56, 48, 47], dark: far ? [56, 49, 49] : [70, 61, 60], nail: '#8a7c74', dim: far ? 0.9 : 1 });
// 顔: 目の 上に ひさしの ような ほね、細い はなすじ、まるく ふくらむ はなさき（上の はしに はなの あな）、ふかい あご。目の 下から はなへ 深い みぞ
const GE_FACE = [
  [-42.6, -57], [-40.4, -62.4], [-33.4, -65.2], [-25.6, -64.8], [-19.6, -61.8], [-17, -56.4], [-18.8, -50.4], [-23, -45.4], [-24.2, -41], [-22.4, -36.4], [-21.2, -30.6], [-22.4, -24.4], [-26, -18.8], [-31.4, -15.2], [-37.4, -14.2], [-42.6, -16.2], [-45.6, -20.4], [-46.8, -25], [-47, -28.2], [-49, -31.4], [-49.6, -35.4], [-48.8, -39.4], [-46.8, -42.8], [-44.4, -45.6], [-42, -49], [-41.6, -52.8],
];
const GE_SKULL = () => relief({
  base: GE_FACE, step: 0.72, row: 0.42, tol: 2.8, color: [62, 53, 52], contrast: 0.78, ao: 0.12, puffs: 20, k: 0.85, warm: [1.06, 1, 0.95], cool: [0.9, 0.88, 0.95],
  relief: [
    { e: [-36.6, -34, 12, 7.4], h: 6 }, { e: [-41, -43, 4.6, 2.6, 0.1], h: 2.4 }, { e: [-35, -21, 10, 5], h: 4.6 }, // ひろい 上くちびる・はなの つけね・あご（1つの 玉に すると ゴムの お面に 見える）
    { L: [[-41.4, -41.4], [-42.6, -36], [-43, -30]], w: 1.1, h: 0.8, groove: true }, { L: [[-35.4, -41.4], [-32, -37.6], [-28.6, -32]], w: 1.6, h: 1, groove: true }, // はなの 下の すじ・はなさきと ほおの さかい
    { L: [[-31, -58], [-34.4, -50], [-41, -43]], w: 3, h: -3, groove: true }, // はなすじ
    { e: [-26.4, -60, 7.4, 2.4, 0.08], h: 5.4 }, { e: [-37.6, -59.6, 4.4, 2, -0.12], h: 4 }, // ひさしの ような まゆの ほね
    { e: [-27, -53.6, 5, 3], h: -2.6 }, { e: [-37.4, -53.2, 2.8, 2.6], h: -2 },
    { L: [[-29.4, -50], [-32.4, -46], [-36.6, -42.4]], w: 0.9, h: 1.5, groove: true }, { L: [[-26.6, -49.6], [-30, -44.8], [-34.8, -41.6]], w: 0.9, h: 1.5, groove: true }, { L: [[-24, -48.8], [-27.4, -44], [-32.4, -40.6]], w: 0.9, h: 1.4, groove: true }, { L: [[-21.4, -47], [-24.6, -42.6], [-29.6, -39]], w: 1, h: 1.1, groove: true },
    { L: [[-47.6, -27.8], [-41, -27.9], [-34, -28.6], [-28.4, -28.6], [-25, -27.4]], w: 1.1, h: 2.4, groove: true }, // 口
    { e: [-22.6, -44, 4, 4.6], h: -3 }, // はなさきの 上で くびれる ほお
    { e: [-42, -42.4, 4, 2], h: 1.6 },
  ],
  paint: [
    { e: [-37, -34.6, 11.4, 8], c: [104, 90, 86], a: 0.9, soft: 0.8 }, { e: [-34, -20, 11, 5], c: [92, 80, 77], a: 0.85, soft: 0.9 },
    { L: [[-31, -58], [-34.4, -50], [-41, -43]], w: 2.8, c: [92, 82, 81], a: 0.7, soft: 0.9 },
    { L: [[-17, -58], [-20, -49], [-23, -42], [-21, -30], [-25, -19]], w: 3.2, c: [28, 22, 23], a: 0.85, soft: 0.95 },
  ],
});
const GE_MANEFLOW = flowOf([ // 顔から 外へ。うしろは 風で 右へ ながれる。あごの 下へは むけない（黒い ところを のこす）
  [-41, -66, -2.2], [-36, -78, -1.6], [-22, -82, -1], [-4, -78, -0.35], [8, -66, 0.15], [-20, -68, -0.8], [-8, -60, -0.05], [14, -48, 0.6], [4, -40, 0.5], [-10, -46, 0.22], [8, -30, 0.8], [-18, -46, 0.2], [-45, -56, -2.9],
]);
// しっぽ: 細い えだの ような ところが 長く、ふさは 先の 1/4 だけ。じめんを はって 先で もち上がる
const GE_TAIL = [[34, 64], [54, 73], [76, 77], [98, 74.6], [116, 67.4], [131, 57.6]];
export const gelada = {
  group: 'monkey', level: 3, similar: ['hamadryas', 'mandrill', 'monkey'],
  box: [-92, -99, 149, 86],
  draw(ctx) {
    shape(ctx, ell(-2, 81, 82, 2.6, 40), 'rgba(70,58,44,0.14)');
    const along = once('geTailD', () => flowOf(GE_TAIL.slice(0, -1).map(([x, y], i) => [x, y, Math.atan2(GE_TAIL[i + 1][1] - y, GE_TAIL[i + 1][0] - x)])));
    const stem = once('geTail', () => relief({ base: snake(GE_TAIL, [9, 7.4, 6.6, 6.2, 6.6, 3], 28).outline, step: 1.4, row: 1, tol: 3.4, color: [148, 118, 84], contrast: 0.7, paint: [{ L: [[108, 71], [120, 65], [131, 57]], w: 7, c: [96, 72, 52], a: 0.9, soft: 0.95 }, { L: [[40, 67], [60, 75]], w: 8, c: [84, 64, 48], a: 0.8, soft: 0.95 }] }));
    paintRelief(ctx, stem);
    drawHairs(ctx, once('geTailH', () => hairs(stem, 1200, 60, along, { len: 4, light: 0.3, dark: 0.34 }).concat(fringe(stem, 420, 59, along, { len: 3.2, out: 0.25, keep: (x) => (x > 112 ? 0 : 1) }))), 0.26, 0.75);
    drawShag(ctx, once('geTailF', () => shag(61, strew(62, snake([[98, 74.4], [112, 69], [128, 60]], [4, 6, 6], 24).outline, 84, (x, y, r) => [x, y, along(x, y) + (r() - 0.5) * 0.6 + (x > 122 ? 0.1 : 0), mix(9, 17, clamp((x - 98) / 16)), -0.1, 1, 1.5, 0.56 - clamp((x - 98) / 26) * 0.24]), GE_DARK, { each: 7, w: 0.29, layers: 3, to: 0.74 })));
    const limb = (id, pts, w, c) => { const R = once(id, () => relief({ base: snake(pts, w, 24).outline, step: 1.4, row: 1, tol: 3.4, color: c, contrast: 0.7 })); paintRelief(ctx, R); drawHairs(ctx, once(`${id}H`, () => hairs(R, 800, 63, () => 1.8, { len: 3.4, light: 0.9, dark: 0.3 }).concat(fringe(R, 240, 64, () => 1.8, { len: 2, out: 0.3, keep: (x, y) => (y > 62 ? 0 : 1) }))), 0.22, 0.6); };
    limb('geFarA', [[-62, 14], [-67, 34], [-73, 50], [-76, 65]], [19, 18, 15.6, 12.4], [46, 40, 40]);
    geHand(ctx, 'farHand', true);
    const torso = once('geTorso', GE_TORSO_COAT);
    paintRelief(ctx, torso);
    drawHairs(ctx, once('geTorsoH', () => hairs(torso, 1300, 65, flowOf([[-34, 0, 1.6], [-50, 10, 2], [-18, 10, 1.2], [-28, 40, 1.6], [-10, 66, 1.9], [-36, 66, 1.3]]), { len: 3.4, light: 0.3, dark: 0.3, area: [-58, -28, 8, 78] }).concat(hairs(torso, 1500, 90, () => 1.57, { len: 2.6, light: 0.5, dark: 0.34, area: [-40, 32, -8, 76] }), fringe(torso, 300, 66, () => 1.7, { len: 3.4, out: 0.3, keep: (x, y) => (y > 66 && y < 76 && x < -6 ? 1 : 0) }))), 0.24, 0.7);
    geChest(ctx);
    geHand(ctx, 'farFoot', true);
    geHand(ctx, 'nearFoot');
    geLeg(ctx, 'geFarL', GE_FARLEG, { dim: 0.9, relief: [{ e: [-46, 38, 8, 7], h: 3.4 }, { e: [-46, 54, 7, 12], h: 2.4 }, { L: [[-52, 44], [-50, 56], [-46, 68]], w: 2.2, h: 1.2, groove: true }], paint: [{ e: [-47, 37, 9, 6], c: [166, 143, 116], a: 0.7, soft: 0.95 }, { L: [[-33, 38], [-33, 54], [-37, 72]], w: 3.4, c: [88, 69, 54], a: 0.8, soft: 0.95 }, { L: [[-50, 72], [-34, 74]], w: 3, c: [74, 58, 47], a: 0.8, soft: 0.95 }] }, 1400, -38);
    geLeg(ctx, 'geNearL', GE_NEARLEG, { relief: [{ e: [-5, 36, 9, 7], h: 4 }, { e: [-6, 52, 7, 13], h: 3 }, { L: [[7, 34], [5.6, 46], [4.6, 58], [3.6, 72]], w: 3, h: 4, groove: true }, { e: [28, 58, 16, 13, 0.5], h: 5 }, { L: [[-12, 42], [-10, 54], [-7, 66]], w: 2.4, h: 1.2, groove: true }], paint: [{ e: [-6, 35, 10, 6], c: [170, 147, 119], a: 0.75, soft: 0.95 }, { L: [[7, 36], [5.6, 50], [4, 70]], w: 3.6, c: [80, 62, 49], a: 0.85, soft: 0.95 }, { L: [[2, 46], [1, 58], [0, 70]], w: 3, c: [112, 90, 70], a: 0.6, soft: 0.95 }, { L: [[-12, 71], [2, 72]], w: 3, c: [84, 66, 52], a: 0.8, soft: 0.95 }, { L: [[8, 76], [26, 80], [48, 76]], w: 5, c: [96, 76, 58], a: 0.7, soft: 0.95 }] }, 2500, 2);
    limb('geNearA', [[16, 16], [18.6, 34], [18.4, 50], [17, 67]], [22, 19, 15.6, 11.8], [54, 47, 46]);
    geHand(ctx, 'nearHand');
    geGrass(ctx);
    // マント: うでを おおう 長い 毛。かたと 上うでは ほぼ 黒、うしろと すそは わら色。風で 右へ ながれる
    shape(ctx, GE_CAPE2, '#271d1b');
    drawShag(ctx, once('geCape2F', () => shag(71, strew(72, GE_CAPE2, 84, (x, y, r) => [mix(x, -64, 0.16), mix(y, 4, 0.1), 1.72 + (x + 64) * -0.012 + (r() - 0.5) * 0.12, 19, -0.04, 1, 2.2, clamp((y - 6) / 130)]).concat(hem(93, [[-47, -25], [-57, -23.4], [-66.6, -10], [-72.6, 8]], 30, 2.35, 9)), GE_DARK, { to: 0.54, rough: 0.6, w: 0.29, each: 9 })));
    shape(ctx, GE_CAPE, lgrad(ctx, 0, -20, 46, 40, ['#241a18', '#30221d', '#5a4230']));
    const cape = (x, y, r) => {
      const k = clamp((x + 10) / 66);
      return [mix(x, 24, 0.1), mix(y, 16, 0.1), mix(1.72, 1, k) + (r() - 0.5) * 0.14, 25 + k * 6, -0.06 - k * 0.14, 1, 2.8, clamp((x * 0.9 + y * 0.5 - 24) / 110) * 0.75];
    };
    drawShag(ctx, once('geCapeF', () => { // うしろ（わら色の 毛先）を 先に、かた・上うで（黒い）を あとに かさねる
      const all = strew(74, GE_CAPE, 275, cape).concat(hem(94, [[26, -40], [40, -24], [50, -6], [57.4, 12], [60.4, 30]], 34, 1.15, 13));
      return shag(73, all.filter((c) => c[0] > 27), GE_DARK, { rough: 0.6, w: 0.29, each: 9, to: 0.92, layers: 3 }).concat(shag(77, all.filter((c) => c[0] <= 27), GE_DARK, { rough: 0.6, w: 0.29, each: 9, to: 0.5, layers: 3 }));
    }));
    // あごの 横から かたへ: ほぼ 黒い 毛
    shape(ctx, [[-26, -46], [-10, -46], [6, -36], [8, -14], [-6, -12], [-16, -20], [-26, -22]], '#211817');
    drawShag(ctx, once('geJaw', () => shag(78, strew(79, [[-22, -46], [-10, -44], [4, -34], [12, -22], [6, -10], [-8, -10], [-15, -16], [-19, -26]], 70, (x, y, r) => [x, y, mix(1.5, 0.9, clamp((x + 18) / 26)) + (r() - 0.5) * 0.3, 11, 0, 1, 2, 0]), GE_DARK, { rough: 0.6, each: 7, layers: 2, to: 0.36 })));
    // あたまの たてがみ
    shape(ctx, GE_MANE, lgrad(ctx, -40, -70, 14, -30, ['#7a5f42', '#6a5036', '#4a3527']));
    drawShag(ctx, once('geManeF', () => shag(75, strew(76, GE_MANE, 285, (x, y, r) => {
      const d = Math.hypot((x + 29) / 15, (y + 42) / 26); // 1 ＝ 顔の ふち
      const back = clamp((x + 4) / 22);
      return [x, y, GE_MANEFLOW(x, y) + (r() - 0.5) * 0.2, (y > -44 && x > -8 ? 26 : x > -12 ? 24 : x < -36 ? 10 : 17), x > -14 ? 0.16 : x < -38 ? 0.1 : 0.1, 1 - back * 0.14 - clamp((-72 - y) / 12) * 0.2, 2.2, clamp(0.5 - Math.abs(d - 1.35) * 0.3 - back * 0.14 + (r() - 0.5) * 0.24)];
    }), GE_STRAW, { w: 0.29, each: 9, rough: 0.8, to: 0.97 })));
    // むこうの ほおの 毛: まゆと はなさきの あいだから みじかく のぞく（はなさきは 毛より 前へ 出す）
    drawShag(ctx, once('geFarCheek', () => shag(95, strew(96, [[-45, -66], [-37, -68], [-38, -52], [-44, -51]], 26, (x, y, r) => [x, y, PI - 0.3 - (y + 46) * 0.03 + (r() - 0.5) * 0.4, 8, 0.1, 1, 1.5, 0.3]), GE_STRAW, { w: 0.29, each: 9, layers: 2, to: 0.95 })));
    const skull = once('geSkull', GE_SKULL);
    paintRelief(ctx, skull);
    geFace(ctx, skull);
  },
};
// 草: じめんに ほそく すこしだけ（草を 食べる サル）。手と 足の あいだには おかない（ゆびが かぞえられなく なる）
function geGrass(ctx) {
  const list = once('geGrass', () => { const r = seeded(91); return [[-62, 82, 7, 4, 7], [36, 82, 9, 4.4, 14], [58, 82, 6, 4, 12], [-8, 83, 5, 2.6, 8]].map(([x, y, n, l, sp]) => Array.from({ length: n }, () => { const a = -1.57 + (r() - 0.5) * 1.1; return [x + (r() - 0.5) * sp, y + 1, a, l * (0.6 + r() * 0.7), 0.9, (r() - 0.5) * 3]; })); });
  list.forEach((v) => { locks(ctx, v.slice(0, v.length >> 1), '#7c8a4c'); locks(ctx, v.slice(v.length >> 1), '#a79f5e'); });
}
function geChest(ctx) {
  const P = once('geSkinP', () => dense(GE_SKIN, 9));
  // むねの 白っぽい 毛: 毛の すじで まわりの 色へ つなぐ（ふきつけた ような ぼけた ふちに しない）
  drawShag(ctx, once('geBib', () => shag(88, strew(89, [[-54, -8], [-46, -6], [-38, 2], [-31, 2], [-18, -10], [-8, -8], [-4, 12], [-4, 28], [-14, 36], [-34, 40], [-50, 34], [-55, 16]], 118, (x, y, r) => {
    const out = clamp((Math.hypot((x + 34) / 22, (y - 12) / 26) - 0.66) * 2.4);
    return [x, y, 1.57 - clamp((x + 34) / 20, -1, 1) * 0.7 + (r() - 0.5) * 0.3, 5 + (y > 24 ? 4 : 0), 0, 1 - out * 0.24, 1.8, 0.24 + (y > 22 ? 0.3 : 0) - out * 0.24];
  }), [[96, 86, 82], [140, 131, 126], [184, 177, 172], [222, 217, 212], [246, 243, 239]], { each: 8, w: 0.27, layers: 2, rough: 0.5 })));
  drawHairs(ctx, once('geBibH', () => hairs(once('geTorso', GE_TORSO_COAT), 900, 94, flowOf([[-44, 0, 1.9], [-24, 0, 1.2], [-50, 20, 1.9], [-14, 20, 1.1]]), { len: 3, light: 0.4, dark: 0.3, area: [-52, -14, -12, 30] })), 0.24, 0.7);
  const R = once('geSkin', () => relief({
    base: GE_SKIN, step: 0.85, row: 0.5, tol: 3, color: [196, 88, 86], contrast: 0.5, ao: 0.09, k: 0.34, warm: [1.01, 0.99, 0.97], cool: [0.94, 0.86, 0.9],
    relief: [
      { L: [[-34.6, -9], [-34.5, 0], [-34.4, 12], [-34.2, 27.4]], w: 0.8, h: 1.2, groove: true }, // まんなかの みぞは えりから 下まで つづく
      { e: [-42, 22, 7, 4], h: 0.7 }, { e: [-25.6, 22, 7, 4], h: 0.7 }, // ほぼ 平ら（ふくらませると おしりに 見える）
      { L: [[-49, -14.6], [-41, -9.4], [-33, -8], [-25, -9.8], [-17.6, -15]], w: 0.9, h: 1, groove: true }, { L: [[-46, -10.6], [-39, -6], [-33, -4.8], [-27, -6.4], [-21.6, -10.4]], w: 0.8, h: 0.8, groove: true }, // のどの よこじわ
      { L: [[-46, 21.6], [-41.4, 17.4], [-37.4, 11]], w: 0.9, h: 0.55, groove: true }, { L: [[-21.4, 21.8], [-26.6, 17], [-31, 11]], w: 0.9, h: 0.55, groove: true },
    ],
    paint: [
      { L: GE_SKIN.slice(0, 29), w: 1.5, c: [150, 52, 54], a: 0.6, soft: 0.95 }, // 毛の 中に しずむ ふち
      { e: [-41.6, 20, 5.4, 4.6], c: [210, 110, 104], a: 0.7, soft: 0.95 }, { e: [-26, 20.6, 5.4, 4.6], c: [204, 102, 97], a: 0.6, soft: 0.95 },
      { L: [[-34.2, -6], [-34.2, 7]], w: 1.6, c: [202, 94, 90], a: 0.7, soft: 0.95 },
      { L: [[-53, -20], [-34, -14], [-15, -19]], w: 5, c: [128, 46, 48], a: 0.75, soft: 0.95 },
    ],
  }));
  paintRelief(ctx, R);
  const rnd = seeded(81);
  // はだの 上の 白っぽい 細かい すじ（かわいた うすい 皮。みじかく ふぞろいに）
  for (const [x, y] of [[-44, 19], [-41, 23.6], [-27, 17.6], [-24, 23], [-39, 14], [-45.6, 23], [-41, -8], [-28, -9]]) { const h = 0.5 + rnd() * 0.6; stroke(ctx, Array.from({ length: 5 }, (_, i) => [x - 1.4 + i * 0.7 + (rnd() - 0.5) * 0.6, y + (rnd() - 0.5) * 1.5 * h + i * 0.2 * (rnd() - 0.5)]), 'rgba(250,214,204,0.3)', 0.2); }
  // ふちの 白い 毛: はだの ふちに かぶさる（はりつけた 布に 見せない）
  const edge = (n, len, seed) => { const r = seeded(seed); return Array.from({ length: n }, () => {
    const i = Math.floor((0.03 + r() * 0.88) * P.length);
    const [x, y] = P[i];
    const [a, b] = [P[(i + 3) % P.length], P[(i - 3 + P.length) % P.length]];
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const [ox, oy] = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; // 毛の ほうへ むく
    const g = Math.atan2(oy * 0.45 + 1, ox * 0.6) + (r() - 0.5) * 0.9; // 毛の 中から 生えて 下へ ねる。はだの ほうへ 立てると とげに 見える
    const o = mix(-0.25, 1.5, r());
    const over = r() < 0.16 ? 1.5 : 0.85; // ところどころ 1本だけ 長く はだに かかる
    return [x + ox * o, y + oy * o - 0.5, g, len * (0.45 + r() * 0.6) * over * (y > -4 && y < 8 ? 0.7 : 1), 0.24, (r() - 0.5) * 0.7];
  }); };
  locks(ctx, once('geEdge', () => edge(820, 3.3, 82)), 'rgba(238,232,227,0.6)');
  locks(ctx, once('geEdge2', () => edge(260, 3, 83)), 'rgba(150,134,128,0.45)');
}
function geFace(ctx, skull) {
  within(ctx, once('geFaceP', () => dense(GE_FACE)), () => {
    drawHairs(ctx, once('geFaceH', () => hairs(skull, 1300, 84, flowOf([[-36, -20, 1.8], [-20, -40, 1.2], [-28, -62, -1.4], [-36, -34, 1.9]]), { len: 1.3, light: 0.4, dark: 0.35, where: (x, y) => (y > -27 || y < -60 || x > -24 ? 1 : 0.5) })), 0.15, 0.45);
    // 目の 下から はなへ ながれる しわ: うねの 光と みぞ
    const folds = [[[-30, -50.4], [-32.8, -46.2], [-36.4, -43.4]], [[-27.2, -49.8], [-30, -45.4], [-34.8, -42]], [[-25.2, -49.4], [-27.6, -45], [-31, -41.8]], [[-22.4, -47.8], [-25.4, -43.2], [-30.4, -39.6]], [[-20.6, -44.8], [-23.6, -41], [-27, -38.6]]];
    folds.forEach((L, i) => {
      stroke(ctx, L, `rgba(8,5,6,${0.2 + (i % 2) * 0.1})`, 0.24 + (i % 2) * 0.12);
      stroke(ctx, L.slice(0, 2 + (i % 2)).map(([x, y]) => [x - 0.7, y - 0.4]), 'rgba(196,178,172,0.1)', 0.4);
    });
    // はなの 下と 上くちびるの ごく 細い ちりめんじわ（つるつるの ゴムに 見せない）
    const q = seeded(87);
    for (let i = 0; i < 60; i++) {
      const [x, y] = [mix(-48, -27, q()), mix(-40.4, -30.4, q())];
      const a = mix(1.75, 0.95, (x + 48) / 21) + (q() - 0.5) * 0.3;
      const l = 0.6 + q() * 1.2;
      stroke(ctx, [[x, y], [x + Math.cos(a) * l * 0.5 + (q() - 0.5) * 0.3, y + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l, y + Math.sin(a) * l]], i % 3 ? 'rgba(14,9,9,0.13)' : 'rgba(206,186,178,0.09)', 0.16 + q() * 0.12);
    }
    stroke(ctx, [[-47.4, -27.8], [-41, -27.9], [-34, -28.5], [-28.6, -28.5], [-25.4, -27.5]], 'rgba(10,7,8,0.72)', 0.42);
    stroke(ctx, [[-25, -29.4], [-24.2, -27.4], [-24.9, -25.2]], 'rgba(10,7,8,0.3)', 0.4); // 口の はしの ひだ
    // あごと くちびるの 白っぽい みじかい 毛
    locks(ctx, Array.from({ length: 150 }, () => { const x = mix(-46, -25, q()); return [x, mix(-26.6, -15.4, Math.sqrt(q())), 1.5 + (q() - 0.5) * 0.8, 0.7 + q() * 0.9, 0.16, 0.1]; }), 'rgba(206,194,188,0.34)');
  });
  // はなの あな: はなさきの 先では なく、上の はしの 少し おくに 2つ（ゲラダの とくちょう）。まるい 点に せず、よこに ねた しずく形
  shape(ctx, [[-41.2, -42.7], [-40.7, -43.9], [-39.2, -44.3], [-37.8, -43.5], [-37.6, -42.5], [-38.8, -42.6], [-40, -42]], '#130d0c');
  shape(ctx, [[-45.3, -42.7], [-45, -43.6], [-44, -44.1], [-43, -43.5], [-43, -42.5], [-44.2, -42.1]], '#130d0c');
  stroke(ctx, [[-41.2, -44], [-39.4, -45], [-37.4, -44.2]], 'rgba(190,170,164,0.2)', 0.5);
  // 目の 下の うすい さけ色の はだ: まゆの ほねの かげから 下へ にじむ（輪に すると 目を むいて 見える）
  for (const [x, y, rx, ry] of [[-27, -52.3, 3.7, 2.7], [-37.6, -52, 2.5, 2.4]]) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
    disc(ctx, 0, 0, rx * 1.2, rgrad(ctx, 0, rx * 0.1, rx * 1.2, ['rgba(196,126,92,1)', 'rgba(188,118,86,0.96)', 'rgba(140,84,62,0.7)', 'rgba(80,54,48,0)']));
    ctx.restore();
    ctx.fillStyle = rgrad(ctx, x, y - ry * 1.3, rx * 1.3, ['rgba(20,15,16,0.95)', 'rgba(20,15,16,0.8)', 'rgba(20,15,16,0)']); // まゆの ほねの かげ（まゆげの 線は ひかない）
    ctx.fillRect(x - rx * 1.3, y - ry * 3.2, rx * 2.6, ry * 3.9);
  }
  orb(ctx, -27.2, -53.2, 1.5, { sq: 1.08, iris: '#6b3915', deep: '#140a07', fold: '48,24,18' });
  orb(ctx, -37.8, -52.8, 1.36, { sq: 0.86, iris: '#6b3915', deep: '#140a07', fold: '48,24,18' });
  // 顔の まわりの 毛: 顔の ふちの 内がわから 外へ（お面に 見せない）。まゆの 上は みじかい わら色、ほお から 下は 黒い 毛
  const rim = (seed, n, k0, k1, ramp, len, to) => shag(seed, Array.from({ length: n }, (_, i) => {
    const r = seeded(seed * 100 + i);
    const [x, y] = once('geFaceR', () => dense(GE_FACE, 6))[Math.floor(mix(k0, k1, (i + r()) / n))];
    const low = y > -47;
    return [x + (x > -30 ? -0.5 : 0.6), y + (y < -59 ? 0.4 : 0), (low ? 0.75 : GE_MANEFLOW(x + (x > -30 ? 5 : -5), y)) + (r() - 0.5) * 0.4, len * (0.7 + r() * 0.5), x > -30 ? 0.14 : -0.1, 1, 1, 0];
  }), ramp, { each: 7, w: 0.28, layers: 2, to });
  drawShag(ctx, once('geRim', () => rim(85, 46, 38, 72, GE_DARK, 7, 0.34).concat(rim(86, 74, 1, 40, GE_STRAW, 8, 0.7))));
}

export const SPECIES = { proboscisMonkey, gelada };
// 見分けポイントの ばしょ（文字の じゅんばんと 同じ）。3つめは ふだを 出す むき（1 ＝ 右、-1 ＝ 左）
export const MARK_POINTS = {
  proboscisMonkey: [[-100, -35, -1], [12, -48, 1], [-4, 22, -1], [111, 10, 1]],
  gelada: [[-42, 20, -1], [40, 20, 1], [-43, -35, -1], [130, 58, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
