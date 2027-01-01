// catalog/animal22.js — どうぶつの ずかん画: ウマ・ブタ（v0.61.0 で 写真と くらべて はじめから 描きなおした）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - 写真で 比を はかってから 形を 決めた（数は 種類ごとの コメント）。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（むきも しせいも 自分で 決めた）
// - 立体の 出しかた（relief）は animal21.js と 同じ 考え。あの ファイルから 持ってこられないので ここにも おく。
//   ちがいは 3つ: sheen（みじかい 毛の つや）、fade（あしの つけねを 段なしで からだに とけこませる）、
//   ぬりかた（よこの しまを ならべず、小さい 紙に 色の 点を おいて ひきのばす。ななめの さかいに かいだんが 出ない）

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
//  5. 色（paint）に 明るさを かけて マスごとの 色に する。ぬる ときは paintRelief が 1まいの 小さい 絵に して ひきのばす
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
          const end = b.grow ? smooth(at * 1.25) * smooth((1 - at) * 7) : b.open ? 1 : smooth(at * 5) * smooth((1 - at) * 5); // grow: はじめは 見えず、だんだん ふかく なる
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
        const v = Math.min(at, 0.9999) * (W.length - 1); // at ＝ 1 ちょうどだと 1つ 先の はばを 見て、線の はしが 急に 太く なる
        const w = Array.isArray(W) ? mix(W[Math.floor(v)], W[Math.floor(v) + 1], v % 1) : W;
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
  // 色の 点を ならべた 小さい 絵（1マス ＝ 1ドット）。ふちの 外は となりの 色を のばして うめ、切りぬきは paintRelief の りんかくに まかせる
  const dots = () => {
    const px = new Uint8ClampedArray(N * 4);
    const has = new Uint8Array(N);
    let edge = [];
    const put = (c, r, g, b) => { px[c * 4] = r + 0.5; px[c * 4 + 1] = g + 0.5; px[c * 4 + 2] = b + 0.5; px[c * 4 + 3] = 255; has[c] = 1; };
    for (let c = 0; c < N; c++) if (shade[c]) put(c, col[0][c], col[1][c], col[2][c]);
    const round = [-1, 1, -nx, nx];
    for (let c = nx; c < N - nx; c++) if (has[c] && round.some((d) => !has[c + d])) edge.push(c);
    for (let q = 0; q < 4; q++) {
      const next = [];
      for (const c of edge) {
        for (const d of round) {
          const e = c + d;
          if (e < nx || e >= N - nx || has[e]) continue;
          put(e, px[c * 4], px[c * 4 + 1], px[c * 4 + 2]);
          next.push(e);
        }
      }
      edge = next;
    }
    return { px, nx, ny, x: x0 - st / 2, y: y0 - st / 2, st };
  };
  // 絵に できない ところ（Node の テスト）だけで つかう、よこ 1れつの グラデーション（色が まっすぐ かわる ところの 点は はぶく）
  const rh = o.row ?? 0.8;
  const strips = () => {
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
    return rows;
  };
  const mid = [0, 1, 2].map((k) => { let [a, n] = [0, 0]; for (let c = 0; c < N; c += 7) if (mask[c]) { a += col[k][c]; n++; } return a / n; });
  const inside = (x, y) => mask[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] === 1;
  const deep = (x, y) => { const c = Math.floor((y - y0) / st) * nx + Math.floor((x - x0) / st); return mask[c] + mask[c + 1] + mask[c + nx] + mask[c + nx + 1] === 4; }; // ふちから はみ出さない ところ
  return { dots, strips, rh, at, rgb, base: css(...mid), inside, deep, forms, area: [x0, y0, x1, y1], lay: (x, y) => lay[Math.round((y - y0) / st) * nx + Math.round((x - x0) / st)] };
}
// 色の 点を 見えない 小さい キャンバスに うつす（1かいだけ）。作れない ところでは null
function sheetOf(R, ctx) {
  if (R.sheet !== undefined) return R.sheet;
  R.sheet = null;
  if (typeof document !== 'undefined' && typeof ctx.drawImage === 'function') {
    const { px, nx, ny, x, y, st } = R.dots();
    const can = Object.assign(document.createElement('canvas'), { width: nx, height: ny });
    const g = can.getContext('2d');
    if (g) {
      const d = g.createImageData(nx, ny);
      d.data.set(px);
      g.putImageData(d, 0, 0);
      R.sheet = [can, x, y, nx * st, ny * st];
    }
  }
  return R.sheet;
}
// relief の 色を ぬる。りんかくの 形で 切りぬく。
// 小さい 絵を なめらかに ひきのばすので、色が 急に かわる ところ（くつした・うで・みみ）にも かいだんが 出ず、くりかえし 描く ときも はやい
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
  const sheet = sheetOf(R, ctx);
  if (sheet) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(...sheet);
  } else for (const [y, s, e, stops] of R.strips()) {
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
function hairs(R, n, seed, flow, { len = 3, light = 0.16, dark = 0.2, curl = 0.3, where = null, area = R.area } = {}) {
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
    const bend = (a - 0.5) * L * curl; // かたい 毛は curl を 小さく（まん中で 折れて 見えない ように）
    sets.get(key).push(x, y, (x + ex) / 2 - (ey - y) / L * bend, (y + ey) / 2 + (ex - x) / L * bend, ex, ey);
  }
  return rgbKeys(sets);
}
// ふちの 毛: りんかくの 少し 内がわから、毛なみの むきで 外へ すこしだけ 出す（はさみで 切った ような ふちに しない）
function fringe(R, n, seed, flow, { len = 2, form = 0, keep = () => 1, out = 0.5, bright = 0.78 } = {}) {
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
    const f = bright + rnd() * 0.3;
    const tone = (v) => Math.min(255, Math.round((v * f) / 10) * 10); // あらく まるめると ピンクが みどりがかった はいいろに ずれる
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

// けものの 目: くらい 玉が まぶたの 中に おさまる。まんまるの 玉を ぜんぶ 見せると ボタンや ビーズに なるので、
// 上の まぶたが 玉の 上を すこし かくし、その かげが 玉に おちる。光は 1つだけ 小さく。
// 目じりを とがらせたり ふちを こい 線で かこむと 人の 目（おけしょう）に なる。まわりは やわらかい くぼみと あわい ひだだけ
function roundEye(ctx, x, y, rx, ry, tilt, { iris, rim, lid, hollow, fold }) {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const P = (u, v) => [x + u * rx * c - v * ry * s, y + u * rx * s + v * ry * c];
  const R = rx * 2.6;
  ctx.fillStyle = rgrad(ctx, x, y, R, [hollow(0.8), hollow(0.5), hollow(0.16), hollow(0)]);
  ctx.fillRect(x - R, y - R, R * 2, R * 2);
  const ring = (k, top, low) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * PI * 2; return P(Math.cos(a) * k, Math.sin(a) * (Math.sin(a) < 0 ? top : low)); });
  shape(ctx, ring(1.16, 0.92, 1.14), rim);
  const ball = ring(1, 0.74, 0.96); // 上は まぶたで かくれて ひらたい
  shape(ctx, ball, '#0d0908');
  within(ctx, ball, () => {
    const [ix, iy] = P(-0.12, 0.5);
    disc(ctx, ix, iy, rx * 0.95, rgrad(ctx, ix, iy, rx * 0.95, [iris, iris, 'rgba(10,7,6,0)']));
    disc(ctx, ...P(-0.16, 0.02), rx * 0.52, 'rgba(4,3,3,0.75)'); // ひとみは すこし まえを 見る
    stroke(ctx, [P(-1.1, 0.1), P(-0.6, -0.5), P(0.1, -0.66), P(0.8, -0.42), P(1.1, 0.1)], 'rgba(4,2,2,0.6)', ry * 0.5); // まぶたの かげ
  });
  disc(ctx, ...P(-0.34, -0.2), rx * 0.11, 'rgba(255,250,244,0.85)');
  // 上の まぶた: 玉に かぶる ひふの やわらかい ふち
  stroke(ctx, [P(-1.02, -0.22), P(-0.66, -0.74), P(0.04, -0.98), P(0.76, -0.76), P(1.06, -0.24)], lid, ry * 0.32);
  stroke(ctx, [P(-1.05, -1.02), P(-0.4, -1.56), P(0.4, -1.6), P(1.15, -1.1)], fold(0.35), rx * 0.2);
  stroke(ctx, [P(-0.9, 1.3), P(0, 1.62), P(0.9, 1.34)], fold(0.22), rx * 0.26);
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
// 写真（horse/08・09・12・13、あたまは horse/09・horsex/05）で はかった 比 → 絵（き甲の 高さ 114 ＝ 1）:
//   むねの 前〜しり 0.97〜1.06 → 0.98 ／ むねの ふかさ 0.43〜0.47 → 0.43 ／ おなかから 下の あし 0.53〜0.57 → 0.58（すらりと 見せる）
//   わきばらの ふかさ ÷ むねの ふかさ 0.85〜0.90 → 0.87 ／ 手前の すね（けんの ある ところ）0.055〜0.06 → 0.055
//   あたま 0.40〜0.50 → 0.48 ／ ほおの ふかさ ÷ あたま 0.43〜0.48 → 0.47 ／ 顔の まんなか 0.33 ／ 口さき 0.30
//   のどの はば 0.28 → 0.27 ／ くびの まんなか 0.30〜0.34 → 0.30 ／ むねの 前は のどより うしろに ある（くびの 下の 線が ななめに さがる）
// しせい: くびを アーチに して 前あしを 高く 上げる はや足。ささえる 2本は まっすぐ 地面に つき、
//   ロバ・シマウマ・モウコノウマ（4本とも 地面）と かげだけでも 見わけが つく。
// からだつき: ねん土の 人形に 見えない ように、まるい ふくらみを ならべず、長い 線（かたの ほねの 前・うでの うしろ・わきばらの ひだ・ももの うしろ）で 筋肉を 分ける。
//   線は かたがわだけ 暗く、もう かたがわは なだらかに 明るい（ほんものの 短い 毛の 下に 見える 筋肉の ふち）
// 手前の 2本の あしは からだと 1本の りんかくに する。べつの 部品を かさねると、つけねに まるい はしが 見えて さしこんだ おもちゃに なる
// むこうの あしは、ほね（かんせつの ならび）と、どこで まえ・うしろへ どれだけ ふくらむかの 表から 作る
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
const hrsAt = (t, d) => [-55 - 0.63 * t + 0.905 * d, -87 + 0.905 * t + 0.63 * d];
const hrsFace = (list) => list.map(([t, d]) => hrsAt(t, d));
const HRS_BODY = [
  // うなじ → アーチの ある くび → き甲 → せなか → こし → しり
  ...hrsFace([[5, -1.8], [0.6, 0.4]]), [-50.6, -88.4], [-42.4, -86.8], [-32.6, -80], [-22.8, -69], [-13.8, -56.4], [-5.6, -46], [2, -39.4], [9.4, -36.4], [17, -34.4], [26, -31.9], [35.6, -30.8], [45, -31.8], [54, -31.8], [63, -28], [70, -19.8], [73.8, -9.6],
  // しりの うしろ → すね → とび節 → ひづめの 上
  [74.8, 0], [73, 9], [69.8, 17], [67.8, 23.6], [68.4, 28.6], [71, 33.4], [73.6, 37], [73.8, 40], [71.8, 44], [70.4, 49], [69.9, 55], [70.5, 60], [72.2, 63.8], [71, 67], [67, 70], [65.2, 74.8],
  [57, 74.2], [59.6, 70], [62.9, 65.4], [64.3, 60.6], [64.3, 54], [63.8, 48], [62.9, 43], [61, 38], [57, 32.6], [51.6, 27], [46, 21.4], [41.8, 15], [39.2, 8.8],
  // わきばら → おなか → ひじ
  [34, 9], [25, 11.6], [14, 13.6], [2, 14.4], [-7, 14.2], [-12.4, 15],
  // 上げた 前あし（うしろがわ → ひづめの 上 → 前がわ）
  [-16.6, 19.4], [-22.6, 24.2], [-29.4, 28.8], [-35.4, 33], [-38.6, 36.6], [-39.6, 41], [-38.6, 46], [-36.8, 50.6], [-34.8, 53.6], [-34.4, 56.8], [-32.6, 60],
  [-37.8, 63.6], [-40, 59.4], [-41.6, 55.6], [-42.8, 51], [-44.4, 45.6], [-46, 41], [-48.2, 37.4], [-49, 33], [-47.2, 28.4], [-43.6, 23], [-40, 17], [-36.6, 10.6],
  // むね → くびの 下の 線（のどへ むかって まえへ ななめに のびる）→ ほおの かげ
  [-36.6, 4], [-38, -3], [-37.2, -10], [-35, -18], [-35.4, -27], [-37.6, -37], [-40.4, -46], [-43.4, -55], [-50, -64], [-60, -73],
];
// あたま: うなじ → ほおの まるい うしろの ふち → 下あご → くちびる → はなすじ → ひたい
const HRS_HEAD = hrsFace([[-1.6, 3], [-1.4, 9], [0.8, 14.6], [4.4, 18.8], [9, 21.4], [14.4, 22.2], [19.6, 21.2], [24.4, 18.8], [29, 16.4], [33.4, 14.8], [37, 14], [40, 14.2], [43, 15.1], [45.6, 14.5], [47, 12.8], [47.6, 11.3], [49.8, 9.8], [50.7, 6.8], [49.7, 3.4], [46.6, 1], [42, 0.2], [36, 0.4], [30, 0.6], [24, 0.2], [17, -1.2], [11, -2.5], [5, -2.6], [0, -1]]);
// あしの ほね: ひじ → ひざ → けづめの ふし → かんむり。後ろあしは もも → とび節 → けづめの ふし → かんむり
const HRS_J = {
  nf: [[-20, 13], [-44, 34], [-38.6, 54], [-35.2, 61.8]],
  ff: [[-12, 10], [-12.6, 47], [-12.8, 66.6], [-18.4, 74.4]],
  nh: [[54, 0], [67.4, 38.4], [67.2, 62.8], [61.2, 74.5]],
  fh: [[38, 2], [46, 36], [38, 55.6], [39, 64]],
};
const HRS_FORE = [[0, 11, 8], [0.25, 8.8, 9], [0.5, 6.6, 6.6], [0.75, 4.8, 4.4], [0.9, 4.3, 3.8], [1, 4.3, 4], [1.14, 3.4, 3.5], [1.32, 2.4, 3], [1.6, 2.3, 2.9], [1.85, 2.7, 3.2], [2, 3, 4], [2.3, 2.5, 3], [2.7, 2.7, 2.5], [3, 3.2, 3.2]];
const HRS_HIND = [[0, 15, 21], [0.28, 11.6, 16.4], [0.48, 8.4, 12], [0.68, 6, 7.6], [0.87, 4.4, 4.4], [0.98, 4.6, 6.4], [1.1, 3.9, 4.6], [1.3, 2.9, 3.4], [1.65, 2.5, 3], [1.85, 2.8, 3.4], [2, 3.2, 4.2], [2.3, 2.6, 3.1], [2.7, 2.8, 2.6], [3, 3.3, 3.3]];
const HRS_FF = limb(HRS_J.ff, HRS_FORE);
const HRS_FH = limb(HRS_J.fh, HRS_HIND);
const along = (J, s) => { const i = Math.min(J.length - 2, Math.floor(s)); return [mix(J[i][0], J[i + 1][0], s - i), mix(J[i][1], J[i + 1][1], s - i)]; };
const BAY = [106, 53, 34];
const INK = [42, 35, 34];
const points = (J, on, from) => [ // ひざ・とび節から 下の 黒（さかいは ぼかす）
  { on, L: [along(J, from), along(J, from + 0.3)], w: [3, 6], c: [58, 36, 30], a: 0.65, soft: 0.95 },
  { on, L: [along(J, from + 0.26), along(J, 1.1), along(J, 1.6), along(J, 2), along(J, 3)], w: [6, 7, 7, 7, 7], c: INK, a: 0.95, soft: 0.8 },
];
const HRS_COAT = () => relief({
  base: HRS_BODY,
  step: 0.95,
  tol: 3.4,
  puffs: 24,
  color: BAY,
  cool: [0.88, 0.86, 0.92],
  warm: [1.03, 1, 0.96],
  contrast: 0.78,
  ao: 0.07,
  far: 4,
  sheen: { c: [34, 27, 24], p: 7 }, // ひろく よわい 光
  over: [
    { pts: HRS_HEAD, root: [...hrsAt(1, 9), ...hrsAt(8, 13)], lift: 3, out: 1, sink: 0.1, relief: [
      { e: [...hrsAt(13, 13.6), 9, 8], h: 1.2 }, // ほおは 大きく 平ら
      { L: hrsFace([[27, 15.4], [20, 19.2], [14, 20.2], [8, 19], [3.6, 15.6]]), w: 4.6, h: 1.3, side: -1, step: 2.4 }, // ほおの まるい ふち
      { L: hrsFace([[20, 7], [27, 6], [33, 6.6]]), w: 0.9, h: -0.35, groove: true }, // 顔の けっかん
      { L: hrsFace([[14, 8.6], [20, 8.6], [27, 8.2], [33, 7.6]]), w: 3, h: 1.15, side: -1, step: 1.8 }, // ほおぼねの すじ（目の 下から まっすぐ 前へ）
      { L: hrsFace([[24, 17], [22.4, 13.6], [23.6, 10]]), w: 2.4, h: 0.8, side: 1, step: 1.6 }, // ほおの まえの ふち
      { L: hrsFace([[21, 3.4], [29, 3.6], [36, 4]]), w: 2, h: 0.8, groove: true },
      { e: [...hrsAt(13, 2.4), 3.8, 2, 0.96], h: 2.2 }, // 目の うえの ほね
      { e: [...hrsAt(8.6, 6), 3, 2.4], h: -1.6 }, // こめかみ
      { L: hrsFace([[30, 13.4], [35, 11.6], [40, 11]]), w: 2, h: 0.7, groove: true }, // 下あごの すじ
      { e: [...hrsAt(42.8, 4), 4.4, 3.6], h: 1.3 }, // はなの あなの まわり
      { e: [...hrsAt(46.4, 7.8), 3.4, 2.8], h: 0.9 }, // 上くちびる
      { e: [...hrsAt(43.8, 13.4), 3, 2], h: 0.7 }, // 下あご
      { L: hrsFace([[48.2, 11], [44.6, 11.9], [40.8, 12.3]]), w: 0.9, h: 1, groove: true }, // 口
    ] },
  ],
  relief: [
    // くび: たてがみの 下の 太い すじ・のどの みぞ（あごの うしろから むねへ）
    { L: [[-34, -74], [-25, -60], [-15, -47], [-5, -37]], w: 6, h: 1, groove: true },
    { L: [[-39, -50], [-34.6, -38], [-31.6, -26], [-31.4, -14]], w: 2.6, h: 1.5, groove: true },
    { L: [[-30, -56], [-25, -42], [-22, -28]], w: 5, h: 0.9, groove: true },
    // かた: ほねの 板の 前の ふち（き甲 → かたの さき）・まんなかの すじ・うでの うしろの ふかい みぞ
    { L: [[3, -35], [-9, -27], [-20, -16], [-29, -4]], w: 10, h: 1.7, side: -1, step: 4 },
    { L: [[3, -27], [-5, -17], [-14, -7]], w: 3, h: 0.7, groove: true },
    { L: [[11, -24], [8.4, -14], [4, -5], [-2, 2.6], [-9, 9], [-12.6, 14]], w: 12, h: 3, side: 1, step: 4, grow: true },
    { L: [[-6, -5], [-15, 1], [-26, 3]], w: 5, h: 0.8, groove: true }, // うでの 上の きんにくの さかい
    { e: [-32, -3, 5, 5], h: 0.9 }, // かたの さき
    { L: [[-31, 6], [-34, 10], [-38, 12.4]], w: 2.2, h: 0.9, groove: true }, // むねと うでの さかい（みじかい しわ）
    { e: [-12.6, 12.4, 3, 3], h: 1.2 }, // ひじ
    // 前あし: きんにくの あいだ・ひざ・けん
    { L: [[-20, 10], [-28, 18], [-36, 25.4], [-41, 29.6]], w: 1.9, h: 1, groove: true },
    { e: [-45.2, 34, 3.4, 3.6], h: 1.3 }, { L: [[-41.6, 31], [-41, 36], [-41.8, 39]], w: 1, h: 0.6, groove: true },
    { L: [[-41.4, 40], [-40.4, 46], [-38.6, 51]], w: 0.9, h: 1, groove: true },
    { e: [-38.2, 54.4, 2.8, 2.4], h: 1 },
    // どう: あばら・おなかの ななめの すじ・わきばら
    { e: [20, -6, 20, 17], h: 1.1 },
    ...[[13, 0.12], [19, 0.17], [25, 0.15], [30.6, 0.1]].map(([x, h]) => ({ L: [[x + 4, -18], [x + 4.6, -6], [x + 1, 5]], w: 2, h, groove: true })),
    { L: [[-5, 9], [8, 8.6], [22, 5], [34, -1]], w: 3, h: 0.5, side: -1, step: 2.4 }, // おなかの すじ
    { e: [38.6, -13, 4.6, 8, 0.2], h: -1.7 }, // わきばらの くぼみ
    { L: [[38.6, 10], [39.6, 2], [42.6, -6], [46, -13]], w: 10, h: 2.9, side: 1, step: 3 }, // わきばらの ひだ
    { e: [45, -22.4, 4.4, 3.6, 0.5], h: 1.6 }, // こしの かど
    // もも: ひざの さら・きんにくの さかい・うしろの 長い みぞ
    { e: [44.4, 12.6, 4.4, 5, -0.4], h: 1.5 },
    { L: [[49, -18], [53, -8], [55.4, 4], [54.6, 15]], w: 5, h: 1, groove: true },
    { L: [[66, -19], [67.6, -6], [66, 5], [62.6, 15], [61.6, 23]], w: 8, h: 2, side: 1, step: 3 },
    { L: [[-30, 8], [-36, 17], [-42, 25]], w: 0.9, h: -0.4, groove: true }, { L: [[53, 10], [56, 18], [61, 27]], w: 0.9, h: -0.4, groove: true }, // ひふの 下の けっかん
    { L: [[50, 19.4], [56.4, 26.4], [62.2, 34]], w: 1.9, h: 0.9, groove: true }, // すねの きんにくの あいだ
    { L: [[64.8, 23], [67.2, 29], [69.6, 34]], w: 1.5, h: 1.3, groove: true }, // アキレスけんの まえの くぼみ
    { e: [71.6, 37.4, 2, 2.4], h: 1.1 }, { e: [64, 41, 2.6, 3], h: 0.8 }, // とび節
    { L: [[67.8, 44], [67.4, 52], [68, 59]], w: 0.9, h: 1, groove: true }, // けん
    { e: [69.4, 63.4, 2.8, 2.4], h: 1 },
  ],
  paint: [
    { L: [[3, -38], [20, -33], [45, -31.4], [64, -26]], w: 4.4, c: [74, 36, 25], a: 0.6, soft: 0.95 }, // せすじは こい
    // 日の あたる ところは ひとつづきの 帯（かた → あばら → しり）。まるい 光を ならべると ねん土に 見える
    { L: [[-22, -12], [-10, -18], [8, -19], [28, -18], [44, -20], [60, -14]], w: [7, 8, 6, 6, 7, 8], c: [130, 69, 45], a: 0.5, soft: 0.98 },
    { L: [[-36, -66], [-26, -48], [-20, -32]], w: 5, c: [124, 64, 42], a: 0.45, soft: 0.98 },
    { L: [[-9, 15], [10, 14], [32, 9]], w: 6, c: [146, 88, 60], a: 0.45, soft: 0.95 }, // おなかの 下は あわい
    { e: [39, 5, 4, 8, 0.2], c: [146, 86, 58], a: 0.35, soft: 0.95 },
    { L: [[57, 22], [62, 12], [66, 0]], w: 4, c: [84, 40, 27], a: 0.4, soft: 0.98 }, // ももの 内がわ
    { on: 1, e: [...hrsAt(47, 8), 11.6, 11], c: [56, 45, 42], a: 0.92, soft: 0.98 }, // はなづら
    { on: 1, e: [...hrsAt(15.6, 5), 4.8, 3.6], c: [66, 37, 28], a: 0.5, soft: 0.95 },
    { e: [...hrsAt(15, 15), 7.6, 6, 0.9], c: [178, 102, 70], a: 0.75, soft: 0.95 }, // ほおは 平らなので 下まで 明るい
    { L: hrsFace([[17, 24], [10, 23.4], [4.4, 20.8], [0, 16.4]]), w: 1.9, c: [38, 20, 16], a: 0.7, soft: 0.98 }, // ほおが くびに おとす かげ
    ...points(HRS_J.nh, 0, 0.76),
    ...points(HRS_J.nf, 0, 0.72),
    { L: [along(HRS_J.nh, 1.72), along(HRS_J.nh, 2), along(HRS_J.nh, 3)], w: 7, c: [198, 191, 185], a: 1, soft: 0.4 }, // 白い くつした 1本
  ],
});
const HRS_LEGS2 = () => relief({
  base: HRS_FF,
  step: 1,
  tol: 3.4,
  color: BAY,
  cool: [0.9, 0.86, 0.9],
  dim: 0.66,
  contrast: 0.6,
  over: [{ pts: HRS_FH, lift: 0, out: 1 }],
  relief: [
    { L: [[-10.6, 50], [-10.4, 57], [-10.4, 63]], w: 0.9, h: 0.9, groove: true }, { e: [-13.4, 47, 3, 3.4], h: 1 }, { e: [-11.6, 67, 2.8, 2.4], h: 0.9 },
  ],
  paint: [
    { L: [[-20, 6], [-4, 20]], w: 12, c: [50, 26, 20], a: 0.75, soft: 0.95 }, { L: [[28, 2], [50, 16]], w: 14, c: [50, 26, 20], a: 0.75, soft: 0.95 },
    ...points(HRS_J.ff, 0, 0.72), ...points(HRS_J.fh, 1, 0.7),
  ],
});
const HRS_FLOW = flowOf([[-64, -70, 2.2], [-50, -72, 1.9], [-34, -66, 1.5], [-24, -44, 1.9], [-32, -20, 1.7], [-16, -12, 1.5], [0, 0, 0.9], [20, -18, 0.3], [20, 8, 0.15], [44, -22, 0.4], [60, -10, 1.3], [60, 24, 1.1], [68, 50, 1.5], [-30, 18, 2.4], [-43, 42, 1.3]]);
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
const HRS_CREST = dense([[-52, -87.8], [-48, -87.8], [-42.2, -86], [-32.4, -79.2], [-22.6, -68.2], [-13.6, -55.6], [-5.4, -45.2], [2, -38.8], [8, -36.4]], 12, false);
// たてがみ: みみの すぐ うしろから き甲まで、くびの 上の 線に 生え、まず ふわりと うき、すぐ 下へ たれて くびに そう。
// みみの そばと き甲では みじかい（はじめから 長く そろえると かつらに 見える）。束（u）は 長さと むきを すこしだけ ずらす
const hrsMane = (n, seed, w, k = 1) => { const r = seeded(seed); const z = seeded(77); const tuft = Array.from({ length: 31 }, () => [z(), z(), z()]); return Array.from({ length: n }, () => {
  const u = Math.floor(r() * 31);
  const t = clamp((u + 0.5 + (r() - 0.5) * 2.2) / 31);
  const [x, y] = HRS_CREST[Math.floor(t * (HRS_CREST.length - 1))];
  const [p, q, m] = tuft[u];
  const lie = smooth((t - 0.66) / 0.34); // き甲に 近いほど みじかく、せなかに そって ねる
  const l = (8.4 - 4 * t + 17 * Math.sin(Math.min(1, 0.06 + t * 1.02) ** 0.85 * PI)) * (0.8 + p * 0.26) * (0.68 + r() * 0.4) * k * (1 - 0.62 * lie);
  return [x + (r() - 0.5) * 1.4, y - 0.8 + r() * 1.8, 0.75 + q * 0.3 * (1 - lie) + (r() - 0.5) * 0.4 * (1 - lie * 0.5), mix(1.5 - t * 0.16, 0.78, lie) + (m - 0.5) * 0.34 + (r() - 0.5) * 0.2, l, w * (0.6 + r() * 0.7) * (1 - lie * 0.5), 0.22, q * 6 + r() * 0.7, 0.5];
}); };
// 風に うく ほそい 毛: くびの 上の 線から うしろへ ながれる。これが ないと たてがみが はりつけた 布に 見える
const hrsFly = () => { const r = seeded(2227); return Array.from({ length: 40 }, (_, q) => {
  const t = [0.16, 0.3, 0.41, 0.55, 0.68][q % 5] + (r() - 0.5) * 0.05; // 5つの 束だけ（くしの 歯の ように ならべない）
  const [x, y] = HRS_CREST[Math.floor(t * (HRS_CREST.length - 1))];
  const a = 0.34 + t * 0.34 + [0.06, -0.1, 0.1, -0.04, 0.02][q % 5];
  return [x - r() * 2, y + 0.6 - r(), a + (r() - 0.5) * 0.16, a + 0.34 + (r() - 0.5) * 0.3, [13, 10, 15, 11, 12][q % 5] * (0.55 + r() * 0.5), 0.24 + r() * 0.26, 0.3, [0, 2, 4, 1, 3][q % 5] + r() * 0.6, 0.9];
}); };
// しっぽ: 細い つけね（しっぽの ほね）から 出て、しりの すぐ うしろへ おちながら ふくらむ
const hrsTail = (n, seed, w, top = 1) => { const r = seeded(seed); return Array.from({ length: n }, () => {
  const o = (r() * 2 - 1) * top; // -1 ＝ しりの がわ、1 ＝ 外がわ
  const k = Math.sin(o * 9) * 0.5; // 束
  return [62 + r() * 5, -19.4 - o * 1.9 + r() * 1.4, 0.56 - o * 0.42 + (r() - 0.5) * 0.1, 1.38 - o * 0.02 + k * 0.05 + (r() - 0.5) * 0.09, (80 + o * 4) * (0.6 + r() * 0.42 + k * 0.08), w * (0.6 + r() * 0.7), 0.15, 2.4 + o * 0.5 + k + r() * 0.3, 0.38 + o * 0.1];
}); };
// ひづめは 1つ（つまさきの かべが すねの むきに つづく）。flat ＝ 地面に つけて いる。
// 角は なめらかな つめなので、つけねと へいこうな うすい 年の わ だけ。たての すじを 足すと あんだ かごに 見える
function hrsHoof(ctx, J, flat, far) {
  const [p0, p1] = [J[2], J[3]];
  const a = flat ? 0 : 2.2 - Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  const at = (list) => place(list, p1[0], p1[1], a);
  const P = at([[-3.4, -2], [0.6, -2.3], [3.9, -1], [4.5, 2], [4.5, 4.4], [3.6, 5.6], [0, 5.6], [-3.8, 5.6], [-5.3, 5.1], [-5.7, 3.9], [-5.1, 2], [-4.4, 0.2]]);
  const [p, q] = at([[-6, 1], [4.6, 3.4]]);
  shape(ctx, P, lgrad(ctx, p[0], p[1], q[0], q[1], far ? ['#4c4441', '#38302d', '#211b19'] : ['#75695f', '#594e47', '#352d2a']), 'rgba(30,22,20,0.35)', 0.3);
  within(ctx, P, () => {
    for (const [v, k] of [[1.4, 0.05], [3.4, 0.04]]) stroke(ctx, at([[-8, v + 0.5], [-1, v], [6, v + 0.5]]), `rgba(24,17,14,${k})`, 0.7);
    stroke(ctx, at([[-4.4, -1], [0.4, -1.6], [4.2, -0.3]]), far ? 'rgba(112,102,96,0.25)' : 'rgba(190,178,164,0.4)', 0.9); // つけねの 白っぽい ふち
  });
}
export const horse = {
  group: 'horse', level: 1, similar: ['zebra', 'sikaDeer', 'cow'],
  box: [-88, -106, 103, 83],
  draw(ctx) {
    const body = once('hrs', HRS_COAT);
    const legs = once('hrsLegs2', HRS_LEGS2);
    shape(ctx, ell(22, 80, 52, 2.2, 40), 'rgba(70,58,44,0.14)');
    hrsHoof(ctx, HRS_J.ff, true, true);
    hrsHoof(ctx, HRS_J.fh, false, true);
    paintRelief(ctx, legs);
    // しっぽ: 黒い 地 → 1本ずつの 毛 → まがり角だけ 光る（ぜんたいを はいいろに すると 平らな 板に 見えた）
    const shine = lgrad(ctx, 62, -30, 92, 36, ['rgba(120,108,104,0.1)', 'rgba(150,140,140,0.34)', 'rgba(120,108,106,0.24)', 'rgba(104,92,88,0.16)', 'rgba(112,94,84,0.3)']);
    for (const [q, c, w, n, k] of [[0, '#1a1415', 3.2, 70, 1], [1, 'rgba(74,60,57,0.5)', 0.5, 44, 1], [2, 'rgba(10,7,9,0.8)', 0.5, 44, 1], [3, shine, 0.32, 46, 0.95], [4, shine, 0.5, 20, 0.55]]) tresses(ctx, once(`hrsT${q}`, () => hair(hrsTail(n, 2210 + q, w, k))), c);
    hrsHoof(ctx, HRS_J.nh, true, false);
    hrsHoof(ctx, HRS_J.nf, false, false);
    paintRelief(ctx, body);
    // 毛なみ: みじかく 細い 毛を たくさん（長い 毛を まばらに おくと ひっかききずに 見える）。くつしたの ところは ほとんど 見せない
    drawHairs(ctx, once('hrsHair', () => hairs(body, 21000, 2201, HRS_FLOW, { len: 1.5, light: 0.17, dark: 0.2, curl: 0.12, where: (x, y) => (x > 54 && y > 50 ? 0 : x < -38 && y < -48 ? 0.7 : 1) })), 0.13, 0.5);
    hrsEars(ctx);
    const gleam = lgrad(ctx, -40, -62, -16, -74, ['rgba(110,98,94,0.12)', 'rgba(150,140,140,0.42)', 'rgba(110,98,94,0.1)']);
    for (const [q, c, w, n, k] of [[0, '#1b1514', 1.6, 230, 1], [1, 'rgba(78,58,50,0.5)', 0.45, 180, 1.06], [3, gleam, 0.28, 170, 0.9], [2, 'rgba(12,8,9,0.7)', 0.42, 130, 1]]) tresses(ctx, once(`hrsM${q}`, () => hair(hrsMane(n, 2220 + q, w, k))), c);
    tresses(ctx, once('hrsFly', () => hair(hrsFly())), '#2c2221');
    hrsForelock(ctx);
    hrsLook(ctx);
  },
};
// まえがみ: たてがみの つづき。みみの あいだから ひたいへ、先の とがった たばに なって おちる（そろえると ぼうしに 見える）
function hrsForelock(ctx) {
  const make = (n, seed, w) => { const r = seeded(seed); return Array.from({ length: n }, () => {
    const u = Math.floor(r() * 4);
    const o = r() * 2 - 1; // たばの 中の ばしょ。先で まんなかへ よる
    return [-55.4 + u * 1.8 + o * 1.2, -88.2 + r() * 1.6, 2.5 - u * 0.24 + o * 0.1, 2.02 - u * 0.12 + o * 0.16, [13, 17, 12, 8][u] * (0.62 + (1 - Math.abs(o)) * 0.3 + r() * 0.12), w * (0.6 + r() * 0.7), 0.25, u * 2 + r() * 0.3, 0.6];
  }); };
  tresses(ctx, once('hrsF0', () => hair(make(60, 2230, 0.7))), '#1b1514');
  tresses(ctx, once('hrsF1', () => hair(make(30, 2231, 0.24))), 'rgba(128,112,106,0.4)');
  tresses(ctx, once('hrsF2', () => hair(make(24, 2232, 0.3))), 'rgba(12,8,9,0.7)');
}
// みみ: もとは つつ、まんなかで ふくらみ、先は 内へ まがる。2つは あたまの はばだけ はなれ、むきも すこし ちがう（ぴったり ならべると ウサギに 見える）
function hrsEar(ctx, out, hole, far) {
  const [b, a] = [out[0], out[4]];
  shape(ctx, out, lgrad(ctx, b[0], b[1], a[0], a[1], far ? ['#5a2f20', '#4b281b', '#231714'] : ['#87492c', '#733c23', '#2c1b16']), far ? 'rgba(62,34,25,0.7)' : 'rgba(96,52,34,0.7)', 0.2);
  within(ctx, out, () => {
    shape(ctx, hole, lgrad(ctx, b[0], b[1], a[0], a[1], far ? ['#2a1914', '#35201a', '#211613'] : ['#2c1a15', '#4a2d22', '#2c1c17']));
    const r = seeded(far ? 2241 : 2240);
    const H = dense(hole, 6);
    for (const [c, w] of [['rgba(150,110,88,0.4)', 0.13], ['rgba(104,62,44,0.6)', 0.2], ['rgba(20,12,11,0.45)', 0.16]]) { // ふちから なかへ 生える 毛
      ctx.beginPath();
      for (let q = 0; q < 70; q++) {
        const [x, y] = H[Math.floor(r() * H.length)];
        const d = -1.6 + (a[0] - x) * 0.05 + (r() - 0.5) * 0.5;
        const l = 1.2 + r() * 2;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l);
      }
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  });
}
function hrsEars(ctx) {
  const at = (list) => list.map(([x, y]) => [-55 + (x + 50.4) * 1.06, -87.4 + (y + 85.4) * 1.06]);
  hrsEar(ctx, at([[-53.6, -83.4], [-55.6, -87.6], [-57, -91.4], [-57.2, -94.4], [-56, -97], [-53.2, -94.4], [-51, -90.8], [-49.8, -87], [-49.6, -84]]), at([[-54, -86.2], [-55.7, -89.8], [-56.2, -93], [-55.7, -95.4], [-54.3, -92.8], [-53.2, -89.2]]), true);
  hrsEar(ctx, at([[-46.6, -82.4], [-48.1, -86.4], [-48.6, -90.4], [-47.4, -94.8], [-44.2, -98.8], [-42.2, -95.2], [-41, -90.6], [-41, -86.2], [-41.8, -82]]), at([[-45.8, -85], [-47.1, -88.4], [-47.3, -91.6], [-46.4, -94.8], [-44.6, -97.2], [-44, -93.4], [-43.8, -89.2]]), false);
}
// 顔: 目は 顔の よこに つく まるい くらい 玉。口は まっすぐで、はしを 上げない（上げると わらった おもちゃに 見える）
function hrsLook(ctx) {
  const line = (L, c, w) => stroke(ctx, hrsFace(L), c, w);
  // ひたいの 小さな 白い 星
  const r = seeded(2250);
  ctx.beginPath();
  for (let q = 0; q < 190; q++) { const [u, v] = [r() * 2 - 1, r() * 2 - 1]; if (Math.abs(u) + Math.abs(v) > 0.7 + r() * 0.5) continue; const [x, y] = hrsAt(11.6 + u * 2.2, 0 + v * 1.4); ctx.moveTo(x, y); ctx.lineTo(x - 0.4 - r() * 0.3, y + 0.7 + r() * 0.5); }
  ctx.strokeStyle = 'rgba(236,226,214,0.7)';
  ctx.lineWidth = 0.17;
  ctx.stroke();
  const [ex, ey] = hrsAt(15.6, 5);
  roundEye(ctx, ex, ey, 2.05, 1.66, -0.4, { iris: 'rgba(74,40,24,0.8)', rim: '#24130f', lid: 'rgba(66,35,26,0.95)', hollow: (a) => `rgba(40,20,15,${a * 0.75})`, fold: (a) => `rgba(150,100,76,${a * 0.6})` });
  // はなの あな: ななめの しずく形。うえの ふちだけ やわらかく ふくらむ
  const [nx, ny] = hrsAt(44, 5);
  ctx.fillStyle = rgrad(ctx, nx, ny, 4.6, ['rgba(20,13,12,0.6)', 'rgba(20,13,12,0.34)', 'rgba(20,13,12,0)']);
  ctx.fillRect(nx - 5, ny - 5, 10, 10);
  shape(ctx, hrsFace([[40.9, 5.2], [42.4, 3.9], [44.8, 3.2], [46.5, 4], [46.4, 5.4], [44.8, 5.9], [42.6, 5.7]]), lgrad(ctx, ...hrsAt(42, 3), ...hrsAt(45.6, 6.8), ['#0d0908', '#17100f', '#382826']));
  // 口と くちびる
  line([[48.4, 10.9], [46, 11.5], [43.4, 12]], 'rgba(18,12,11,0.7)', 0.34);
  line([[43.4, 12], [41.8, 12.3], [40.2, 12.9]], 'rgba(18,12,11,0.4)', 0.26);
  // あごと 口さきの 短い ひげ（ねもとは りんかくの すぐ 内がわ）
  ctx.beginPath();
  for (let q = 0; q < 16; q++) { const k = r(); const [x, y] = q % 2 ? hrsAt(41 + k * 4, 14 + k * 0.6) : hrsAt(47.4 + k * 2, 11 - k * 1.4); const l = 0.6 + r() * 1; ctx.moveTo(x, y); ctx.lineTo(x - 0.2 - r() * 0.5, y + l); }
  ctx.strokeStyle = 'rgba(40,28,26,0.5)';
  ctx.lineWidth = 0.11;
  ctx.stroke();
}
// ---------- ブタ（ピンクの しろい ブタ。牧場で よく 見る かたち） ----------
// 写真（pigx/04・11・14）で はかった 比 → 絵:
//   どうの ふかさ ÷ はな先〜しり 0.31〜0.33 → 0.37 ／ どうの ふかさ ÷ かたの 高さ 0.61 → 0.63 ／ おなかから 下の あし 0.40 → 0.37
//   はな先〜ほおの うしろ ÷ はな先〜しり 0.20〜0.26 → 0.28（はなの 板が 見える むきなので すこし 長い）／ はなの 板の たて ÷ あたまの 高さ 0.25〜0.30 → 0.29（大きいと せんを はめたように 見える）
//   みみの つけね〜目 ÷ あたまの 長さ 0.15〜0.30 → 0.40（立った みみなので すこし うしろ。うなじまで さげると ウサギに 見える）
//   前あしの つけね 0.20 → 0.20・下 0.10 → 0.09 ／ みみの 長さ 0.27 → 0.32（立てて 目じるしに する ため すこし 大きく） ／ 目の はば ÷ あたまの 高さ 0.05〜0.06 → 0.06
// 顔は すこしだけ こちらへ むける。はなの 板と 2つの あなは 見えるが、目は 手前の 1つだけ:
//   目は あたまの よこに つくので、2つ ならべて 正面に 描くと 人の 顔に 見える。
// 前あしは 歩く とちゅう。つけねは ほおの うしろの ひろい かたで、手くびだけ まげて ひづめを 地面から すこし うかす
// せなかは ゆるい アーチ、もも（ハム）は まるく、ほおの 下は たるむ
// しっぽ: 1まわり 半の わ。つけねから わの 上までは からだと 1本の りんかく（ひふが そのまま ほそく のびる。
// べつに 描いて かさねると、はりがねを さしたように 見える）。太さは 先へ だんだん 細く
const PIG_TAIL = snake([[66, -21], [74, -23], [81, -26], [86.8, -30.8], [89.4, -37.4], [85.8, -42.8], [80.4, -41.8], [78.8, -36], [83, -31], [89.6, -29.6], [94.6, -32.8], [96.6, -37]], [12, 9, 6.4, 5.2, 4.7, 4.4, 4.1, 3.8, 3.3, 2.6, 1.7, 0.7], 60);
const PIG_ROOT = [15, 18, 21, 24, 27, 30, 33];
const PIG_BODY = [
  [-58, -40], [-52, -42.6], [-44, -42.4], [-34, -42.6], [-24, -44.4], [-4, -47.6], [16, -48.6], [36, -47], [53, -42.4], [65, -35.8], [71, -30.6], ...PIG_ROOT.map((k) => PIG_TAIL.outline[k]), ...PIG_ROOT.map((k) => PIG_TAIL.outline[119 - k]).reverse(), [79.9, -18], [81, -12], [80.4, -4], [77, 8],
  [72, 20], [66, 20], [56, 15], [48, 10], [34, 12], [16, 15.6], [-4, 17], [-20, 17], [-32, 16.6], [-41, 13], [-50, 8], [-60, 0], [-66, -12], [-65, -28],
];
// あたま: ひたい → しゃくれた はなすじ → はなの 板の ふち → 下あご → ほおの たるみ → くび
const PIG_HEAD = [
  [-55, -43], [-61, -41.4], [-66.4, -37.4], [-70.2, -32], [-72.8, -26.8], [-75, -22.6], [-78, -19], [-82, -17], [-86, -16.2], [-90, -15.7], [-93.2, -12], [-94.3, -7.2], [-93.2, -2], [-90, 1.6], [-86, 4.6], [-81, 7.8],
  [-76, 10.8], [-70.6, 13.6], [-63.6, 15], [-56, 14], [-49.6, 10], [-45, 2.4], [-42, -8], [-40.6, -20], [-41.4, -32], [-46, -40.6],
];
// みみ: 大きく うすい。目の 上の うしろに 生え、すこし 前へ かたむく。うちがわは くぼみ、光が すけて まんなかが 赤い
const PIG_EARS = {
  near: [[-62.6, -30.4], [-66, -38], [-67.2, -46], [-66, -53.4], [-62.2, -59.6], [-55.6, -56.4], [-50, -49], [-47, -40.4], [-47.2, -32], [-50.6, -26]],
  far: [[-68.4, -28.6], [-73.6, -36.2], [-77.4, -44.2], [-79.2, -52.2], [-77.8, -57.6], [-72, -54.2], [-66.8, -48.2], [-63.2, -42], [-60.4, -35.6]],
};
const PIG_J = {
  nf: [[-29, 2], [-35, 26.4], [-31, 37.2], [-33.6, 42]],
  ff: [[-13, 2], [-12, 28], [-9.8, 40], [-11.4, 45.8]],
  nh: [[56, -8], [72, 26], [73, 40], [71, 46.4]],
  fh: [[42, 0], [45, 27], [38, 38.8], [36, 45]],
};
const PIG_FORE = [[0, 15, 15], [0.3, 13, 12.6], [0.6, 9, 8.8], [0.85, 6, 5.8], [1, 5.8, 5.4], [1.3, 4.5, 4.6], [1.7, 4.2, 4.5], [2, 4.6, 5], [2.5, 4, 4], [3, 3.9, 3.8]];
const PIG_HIND = [[0, 20, 18], [0.35, 16, 14.6], [0.65, 10, 9.4], [0.9, 6.2, 6.2], [1, 5.4, 6.6], [1.25, 4.5, 4.8], [1.7, 4, 4.2], [2, 4.4, 5], [2.5, 3.9, 4], [3, 3.9, 3.8]];
const [PIG_NF, PIG_FF] = [PIG_J.nf, PIG_J.ff].map((J) => limb(J, PIG_FORE));
const [PIG_NH, PIG_FH] = [PIG_J.nh, PIG_J.fh].map((J) => limb(J, PIG_HIND));
const PINK = [233, 192, 182]; // 白に ちかい ピンク（こい さけ色は おもちゃの 色）
const ROSE = [228, 156, 148];
const pigLegPaint = (J, on) => [
  { on, L: [along(J, 0.8), along(J, 1.4), along(J, 2), along(J, 3)], w: [5, 7, 7, 7], c: [226, 178, 166], a: 0.6, soft: 0.95 },
  { on, L: [along(J, 2), along(J, 3)], w: 6, c: [196, 158, 140], a: 0.5, soft: 0.95 }, // 土ぼこり
];
const PIG_SKIN = () => relief({
  base: PIG_BODY,
  step: 1.05,
  row: 0.66,
  tol: 3,
  puffs: 26,
  color: PINK,
  cool: [0.98, 0.86, 0.87], // かげは うすい 赤みの はいいろ（こい 茶色に すると べつの ざいりょうに 見える）
  warm: [1.02, 1, 0.98],
  contrast: 0.48,
  ao: 0.055,
  far: 4,
  sheen: { c: [10, 11, 11], p: 6 },
  over: [
    { pts: PIG_NH, root: [52, 0, 62, 24], lift: 6, out: 1, fade: true, sink: 0.03, relief: [
      { L: [[70, 29], [72.6, 37]], w: 1.4, h: 0.8, groove: true }, { e: [76, 25.6, 3, 3], h: 1.2 }, { e: [76, 40.6, 3, 2.4], h: 0.8 },
    ] },
    { pts: PIG_NF, root: [-28, -8, -32, 13], lift: 7, out: 1, fade: true, sink: 0.03, relief: [
      { e: [-36.4, 26.6, 4.6, 3.6], h: 1.2 }, { L: [[-35, 30], [-32, 36]], w: 1.2, h: 0.7, groove: true }, { e: [-29.6, 38, 3, 2.4], h: 0.8 },
    ] },
    { pts: PIG_HEAD, root: [-40, -14, -60, -12], lift: 9, out: 1, sink: 0.1, relief: [
      { e: [-60.6, 4.4, 9, 9], h: 2.8 }, // ほおの たるみ
      { L: [[-72.6, 11], [-71, 4], [-73, -3]], w: 3, h: 1.4, groove: true }, // ほおの まえの ひだ
      { e: [-64, -12, 8, 5.4], h: 1.3 },
      { L: [[-51, 11], [-48.4, 2], [-50, -9]], w: 4, h: 1.2, groove: true }, // ほおと くびの さかい（やわらかい ひだ）
      { e: [-66.6, -21, 3.4, 2.8], h: -2 }, // 目の くぼみ
      { L: [[-61, -23.6], [-65, -26.4], [-70, -25.2]], w: 2, h: 1.5, groove: false, side: -1, step: 2 }, // 目の 上の ふくらんだ ひだ
      { L: [[-62, -18], [-66.4, -16.6], [-71, -18]], w: 2, h: 1.3, side: 1, step: 2 }, // 目の 下の ふくろ
      { e: [-83, -4, 8, 8, 0.1], h: 1.8 }, // はなづら
      { L: [[-84.6, -18], [-82.6, -11], [-83, -4]], w: 1.5, h: 2.2, groove: true }, { L: [[-80.6, -18.6], [-78.6, -12.6], [-79, -8]], w: 1.4, h: 1.8, groove: true }, { L: [[-76.6, -21], [-74.8, -15.6]], w: 1.3, h: 0.9, groove: true }, // はなの 上の しわ
      { L: [[-88, 2], [-83, 4.4], [-78, 5.8], [-74, 5.8]], w: 1.2, h: 1.3, groove: true }, // 口
      { e: [-80, 8.6, 5, 2.4, 0.4], h: 0.8 }, // 下あご
    ] },
    { pts: PIG_EARS.near, root: [-55.6, -27, -57.6, -41], lift: 6, out: 1, fade: true, k: 0.5, sink: 0.05, relief: [
      { e: [-58.2, -44, 5.4, 11, -0.16], h: -3.2 }, // 耳の くぼみ
      { L: [[-57.6, -33], [-59.2, -43], [-61, -54]], w: 1.8, h: 0.9, groove: true }, { L: [[-53.2, -32], [-53, -41], [-56.6, -51]], w: 1.8, h: 0.8, groove: true },
      { L: [[-64.6, -39], [-65.2, -48], [-61.6, -56.6]], w: 2, h: 1, side: 1 },
    ] },
  ],
  relief: [
    { e: [-26, -12, 13, 18, 0.1], h: 3 }, // かた
    { e: [58, -14, 15, 17], h: 3 }, // ハムの まるみ
    { e: [18, -6, 22, 15], h: 1.6 },
    { L: [[-10, -34], [-9, -14], [-13, 6]], w: 8, h: 1.2, groove: true }, // かたの うしろ
    { L: [[35, 14], [37, 2], [41, -10], [49, -24]], w: 5, h: 1.6, groove: true }, // わきばらの ひだ
    { L: [[-40, -36], [-37.6, -22], [-39, -6]], w: 4, h: 1, groove: true }, { L: [[-33.6, -36], [-31.6, -26], [-33, -14]], w: 4, h: 0.6, groove: true }, // くびの しわ
    { L: [[73, -18], [74, -4], [70, 8]], w: 3, h: 0.9, groove: true },
    // 細い しわは ひふの よる ところ（かたの まえ・ひじ・わきばら）だけ。せなかと おなかは しずかに のこす
    { L: [[-20, -30], [-18.6, -18], [-20, -6]], w: 1.8, h: 0.35, groove: true }, { L: [[-26, 8], [-20, 5], [-14, 7]], w: 1.4, h: 0.5, groove: true }, { L: [[-24, 12], [-18, 9.4], [-12, 11]], w: 1.4, h: 0.4, groove: true },
    { L: [[30, 9], [33, 0], [37, -7]], w: 1.6, h: 0.45, groove: true }, { L: [[26, 9], [29, 2], [32, -3]], w: 1.5, h: 0.3, groove: true },
  ],
  paint: [
    { e: [-58.2, -46, 6.4, 9.6, -0.16], c: [228, 146, 136], a: 0.7, soft: 0.95 },
    { on: 0, L: [[-36, -38], [0, -45], [36, -44], [64, -34]], w: 9, c: [240, 207, 197], a: 0.6, soft: 0.95 },
    { on: 0, L: [[-20, 15], [14, 14], [40, 9]], w: 8, c: [234, 178, 168], a: 0.55, soft: 0.95 },
    { on: 1, e: [60, -10, 14, 12], c: [246, 214, 203], a: 0.5, soft: 0.95 },
    ...pigLegPaint(PIG_J.nh, 1), ...pigLegPaint(PIG_J.nf, 2),
    // ひふの 色の むら（血の 色が すける ところ）: くびの つけね・わき・もも。ぜんぶ 同じ ピンクだと ゴムに 見える
    { on: 0, e: [-38, -26, 6, 9, 0.2], c: [226, 160, 150], a: 0.3, soft: 0.98 }, { on: 0, e: [-12, 2, 9, 6, 0.4], c: [226, 162, 152], a: 0.28, soft: 0.98 }, { on: 0, e: [10, -22, 15, 6, 0.1], c: [226, 176, 166], a: 0.25, soft: 0.98 },
    { on: 0, e: [39, -12, 7, 12, 0.4], c: [224, 160, 150], a: 0.28, soft: 0.98 }, { on: 1, e: [72, -8, 7, 11, -0.1], c: [226, 164, 154], a: 0.3, soft: 0.98 }, { on: 1, e: [75, 26, 4, 4], c: [214, 156, 142], a: 0.4, soft: 0.98 }, { on: 2, e: [-37, 27, 4, 4], c: [214, 156, 142], a: 0.4, soft: 0.98 },
    // かわいた 土ぼこり（おなかの 下と ももの うしろに うすく）
    { on: 0, e: [-4, 9, 14, 4, 0.05], c: [214, 180, 160], a: 0.28, soft: 0.95 }, { on: 0, e: [27, 6, 9, 4, -0.2], c: [214, 180, 160], a: 0.26, soft: 0.95 }, { on: 1, e: [68, 8, 6, 9, -0.2], c: [214, 176, 156], a: 0.3, soft: 0.95 },
    { on: 3, e: [-62, 4, 10, 8], c: [238, 186, 176], a: 0.45, soft: 0.95 },
    { on: 3, e: [-91, -6, 10, 12], c: ROSE, a: 0.75, soft: 0.95 },
    { on: 3, e: [-66.6, -21, 4.4, 3.4], c: [222, 160, 150], a: 0.55, soft: 0.95 },
    { e: [-64, -31, 8, 5.4, -0.7], c: [238, 202, 192], a: 0.35, soft: 0.98 },
    { on: 3, L: [[-82, 9], [-70, 14], [-58, 15]], w: 4, c: [226, 170, 158], a: 0.45, soft: 0.95 },
  ],
});
const PIG_LEGS2 = () => relief({
  base: PIG_FF,
  step: 1.05,
  row: 0.7,
  tol: 3.4,
  color: [226, 184, 174],
  cool: [0.98, 0.88, 0.9],
  dim: 0.86,
  contrast: 0.5,
  over: [{ pts: PIG_FH, lift: 0, out: 1 }],
  paint: [
    { L: [[-20, 4], [-6, 18]], w: 13, c: [176, 122, 116], a: 0.7, soft: 0.95 }, { L: [[30, 2], [50, 14]], w: 14, c: [176, 122, 116], a: 0.7, soft: 0.95 },
    ...pigLegPaint(PIG_J.ff, 0), ...pigLegPaint(PIG_J.fh, 1),
  ],
});
const PIG_FLOW = flowOf([[-86, -10, 0.2], [-68, -36, -0.5], [-62, -10, 0.4], [-54, 6, 0.8], [-40, -38, 0.1], [-57.6, -47, -1.5, 3], [-30, 8, 1.3], [0, -44, 0.1], [20, -10, 0.35], [-20, -6, 0.9], [60, -36, 0.5], [72, -10, 1.3], [50, 4, 1], [72, 30, 1.5], [-34, 28, 1.6], [10, 12, 0.2]]);
// ひづめ: 先の とがった つめが 2つ ならび、うしろの 高い ところに 小さな つめが 2つ。
// ひふから なめらかに つづく 角なので、こい ふちどりや 木めの ような 線は 入れない
function pigHoof(ctx, J, flat, far) {
  const [p0, p1] = [J[2], J[3]];
  const a = flat ? 0 : 1.9 - Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  const at = (list) => place(list, p1[0], p1[1], a);
  const tone = far ? ['#b8988a', '#8d7065', '#64504a'] : ['#dcbfae', '#b8998a', '#86695e'];
  const claw = (list, dim) => { const P = at(list); const [p, q] = at([[-5, -0.6], [4, 5.6]]); shape(ctx, P, lgrad(ctx, p[0], p[1], q[0], q[1], dim ? [tone[1], tone[2], '#574540'] : tone), 'rgba(84,58,50,0.35)', 0.3); return P; };
  claw([[3.4, -6.6], [5, -6.2], [5.8, -4], [4.8, -2.8], [3.4, -3.8]], true);
  claw([[-4.4, -1], [-1.4, -2], [-0.6, 1], [-1.4, 4], [-2.8, 6.2], [-5.6, 6.6], [-7, 6.2], [-6.2, 2.6]], true);
  const P = claw([[-1.8, -1.6], [1.6, -2], [4.4, -1], [4.9, 2], [4.6, 5.4], [3.4, 6.5], [0, 6.6], [-3.4, 6.6], [-4.6, 6.1], [-3.6, 3]], false);
  within(ctx, P, () => stroke(ctx, at([[-3.4, -0.4], [1, -1], [5, 0]]), far ? 'rgba(206,170,156,0.3)' : 'rgba(246,222,210,0.5)', 1.3)); // つけねは ひふの 色に とける
  claw([[5, -6], [6.5, -5.6], [7.2, -3.2], [6, -1.8], [4.8, -3]], false);
}
export const pig = {
  group: 'pig', level: 1, similar: ['boar', 'hippo', 'tapir'],
  box: [-98, -68, 99, 57],
  draw(ctx) {
    const body = once('pig', PIG_SKIN);
    const legs = once('pigLegs2', PIG_LEGS2);
    const far = once('pigEar2', pigEarFar);
    shape(ctx, ell(20, 53, 66, 2.6, 40), 'rgba(70,58,44,0.14)');
    pigHoof(ctx, PIG_J.ff, true, true);
    pigHoof(ctx, PIG_J.fh, true, true);
    paintRelief(ctx, legs);
    paintRelief(ctx, once('pigTail2', pigTailEnd));
    paintRelief(ctx, far);
    pigEarTrim(ctx, far, 0, PIG_EARS.far, [[[-66.4, -37.6], [-71.4, -46.6], [-77, -54.6]], [[-69.4, -42.6], [-73.4, -44.6], [-77.4, -47.6]]], [-65.4, -32.6], 2331, (x, y) => (y > -38 ? 0 : 1));
    pigHoof(ctx, PIG_J.nh, true, false);
    pigHoof(ctx, PIG_J.nf, false, false);
    // おちち（おなかの 下に ならぶ 小さな つぶ）
    for (const [x, y, k] of [[4, 16.4, 1], [13, 16.2, 1], [22, 14.6, 0.9], [31, 12.6, 0.8]]) shape(ctx, [[x - 1.5 * k, y - 1.6], [x + 1.5 * k, y - 1.8], [x + 0.9 * k, y + 1.1 * k], [x - 0.1, y + 1.8 * k], [x - 1 * k, y + 1.1 * k]], lgrad(ctx, x, y - 1.4, x, y + 1.8, ['#c98478', '#dc9488', '#b46a62']));
    paintRelief(ctx, body);
    // かたい 毛（ひふが すける ほど うすいが、白く 光って よく 見える）: みじかい 毛 → 長い 白い 毛 → りんかくの 外へ 出る 毛
    drawHairs(ctx, once('pigHair', () => hairs(body, 6000, 2301, PIG_FLOW, { len: 2.6, light: 0.12, dark: 0.13, curl: 0.08, where: (x, y) => (x > 79 && y < -22 ? 0.3 : 1) })), 0.15, 0.5);
    drawHairs(ctx, once('pigBristle', () => hairs(body, 5200, 2303, PIG_FLOW, { len: 3.6, light: 0.36, dark: 0, curl: 0.1, where: (x, y) => (x > 79 && y < -22 ? 0 : x < -72 ? 0.4 : y < -24 && x > -46 ? 1.3 : 1) })), 0.14, 0.6);
    drawHairs(ctx, once('pigFringe', () => fringe(body, 1100, 2302, PIG_FLOW, { len: 2.4, out: 0.35, bright: 0.98, keep: (x, y) => (y > 30 || (x > 76 && y < -18) ? 0 : x < -58 && y < -27 ? 0.7 : x < -46 && y > -42 ? 0 : 1) })), 0.16, 0.6);
    pigTailHair(ctx);
    pigFace(ctx);
    pigEarTrim(ctx, body, 4, PIG_EARS.near, [[[-58.2, -37], [-59.2, -44], [-59.6, -51], [-61.6, -57]], [[-58.6, -39], [-62.6, -45], [-64.6, -50]], [[-58.2, -42], [-53.6, -46], [-51.6, -50]]], [-55.6, -27], 2332, (x, y) => (y > -37 ? 0 : 1));
  },
};
// しっぽの うしろへ まわる ところ（からだより さきに ぬる）と、ほそい 毛
const pigTailEnd = () => relief({
  base: PIG_TAIL.outline.slice(31, 60).concat(PIG_TAIL.outline.slice(60, 89)).filter((_, i) => i % 2 === 0),
  step: 0.7,
  k: 0.9,
  color: [226, 180, 170],
  cool: [0.98, 0.86, 0.87],
  contrast: 0.5,
});
function pigTailHair(ctx) {
  const r = seeded(2340);
  locks(ctx, Array.from({ length: 60 }, (_, q) => {
    const k = q < 40 ? 12 + Math.floor(r() * 44) : 50 + Math.floor(r() * 7); // 先は 毛の ふさ
    const [[x, y], [u, v]] = [PIG_TAIL.c[k], PIG_TAIL.c[k + 2]];
    return [x + (r() - 0.5) * 2.6, y + (r() - 0.5) * 2.6, Math.atan2(v - y, u - x) + (r() - 0.5) * 0.8, 1.1 + r() * (q < 40 ? 1.2 : 2.4), 0.16, 0.2];
  }), 'rgba(248,226,212,0.75)');
}
const pigEarFar = () => relief({
  base: PIG_EARS.far,
  step: 0.9,
  row: 0.66,
  k: 0.6,
  tol: 3,
  color: [232, 178, 168],
  cool: [0.98, 0.87, 0.88],
  dim: 0.94, // こい 色に すると うしろに はった 葉っぱに 見える
  contrast: 0.5,
  relief: [{ e: [-70.4, -44.6, 4, 9, -0.5], h: -2.4 }, { L: [[-66.4, -36.6], [-71.4, -45.6], [-76.4, -54.6]], w: 2, h: 0.9, groove: true }],
  paint: [{ e: [-70.4, -44.6, 5, 10, -0.5], c: [224, 148, 138], a: 0.6, soft: 0.98 }, { L: [[-72, -29], [-62, -38]], w: 6, c: [236, 190, 178], a: 0.8, soft: 0.98 }], // つけねは ひたいの 色に とける
});
// みみの ほそい けっかんと、ふちの みじかい 毛
function pigEarTrim(ctx, R, form, P, veins, c, seed, keep) {
  within(ctx, P, () => { for (const L of veins) { stroke(ctx, L, 'rgba(176,70,70,0.08)', 1); stroke(ctx, L, 'rgba(170,64,66,0.12)', 0.35); } });
  const flow = (x, y) => Math.atan2(y - c[1], x - c[0]);
  drawHairs(ctx, once(`pigE${seed}`, () => fringe(R, 240, seed, flow, { form, len: 1.3, out: 0.1, keep, bright: 0.9 })), 0.14, 0.55);
}
// 顔: まるく 平らな はなの 板は はなづらの 先が そのまま ひらいた もの（ボタンを はった ように 見せない ため、ふちは 奥の がわだけ やわらかい みぞに する）。
// 目は 小さく くらい 玉が ふくらんだ ひふの 中に うまり、白い まつげが かぶる
function pigFace(ctx) {
  const r = seeded(2350);
  const D = ell(-89.8, -7.2, 4.4, 8.3, 30, 0.13);
  for (const [w, k] of [[3.8, 0.035], [3, 0.04], [2.3, 0.045], [1.6, 0.05], [0.9, 0.08]]) within(ctx, PIG_HEAD, () => stroke(ctx, ell(-89.3, -7.1, 4.5, 8.4, 30, 0.13), `rgba(150,84,78,${k})`, w)); // 板の うしろの やわらかい みぞ
  shape(ctx, D, lgrad(ctx, -94, -14, -86, 4, ['#f2c6bb', '#e6a99e', '#cf8d84']));
  within(ctx, D, () => {
    ctx.fillStyle = rgrad(ctx, -91, -12, 6, ['rgba(255,240,232,0.45)', 'rgba(255,240,232,0.18)', 'rgba(255,240,232,0)']);
    ctx.fillRect(-99, -18, 14, 13);
    for (const [o, c] of [[0.3, 'rgba(255,232,224,0.2)'], [1.1, 'rgba(178,104,96,0.06)']]) stroke(ctx, ell(-89.8, -7.2, 4.4 - o, 8.3 - o, 30, 0.13), c, 0.7); // ふちの 低い うね
    for (let q = 0; q < 110; q++) disc(ctx, -95 + r() * 11, -16 + r() * 20, 0.1 + r() * 0.18, r() < 0.5 ? 'rgba(255,238,230,0.35)' : 'rgba(140,74,68,0.22)');
    for (const [x, y, a] of [[-91.5, -7.4, 0.15], [-87.8, -6.9, -0.02]]) {
      shape(ctx, ell(x + 0.1, y + 0.1, 1.5, 2.5, 20, a), 'rgba(176,98,90,0.4)');
      shape(ctx, ell(x, y, 1.02, 1.85, 20, a), lgrad(ctx, x, y - 2.2, x, y + 2.2, ['#3a1a18', '#5c2c29', '#93544e']));
    }
  });
  // 口: ほおの ひだに きえる みじかい みぞ（はしを 大きく 上げない）
  stroke(ctx, [[-87.4, 2.4], [-83.6, 4.2], [-79.8, 5.5], [-76.4, 5.9]], 'rgba(140,76,72,0.5)', 0.38);
  const [x, y] = [-66.8, -21];
  roundEye(ctx, x, y, 1.85, 1.5, -0.1, { iris: 'rgba(92,62,44,0.7)', rim: '#5a332e', lid: 'rgba(188,122,112,0.95)', hollow: (a) => `rgba(168,96,88,${a * 0.75})`, fold: (a) => `rgba(160,94,86,${a * 0.55})` });
  // 白い まつげ: 上の まぶたから 前・下へ たれる
  ctx.beginPath();
  for (let k = 0; k < 13; k++) { const t = (k + r() * 0.7) / 13; const X = x - 2 + t * 3.8; const Y = y - 0.55 - Math.sin(0.4 + t * 2.3) * 1.05; const l = 0.55 + r() * 0.5; ctx.moveTo(X, Y); ctx.lineTo(X - 0.9 * l + t * 0.5, Y + 0.35 * l); ctx.lineTo(X - 1.3 * l + t * 0.6, Y + 0.95 * l); }
  ctx.strokeStyle = 'rgba(255,244,232,0.7)';
  ctx.lineWidth = 0.1;
  ctx.stroke();
  // あごと はなづらの 短い かたい ひげ
  ctx.beginPath();
  for (let q = 0; q < 40; q++) { const X = -86 + r() * 24; const Y = 7 + (X + 86) * 0.4 - r() * 2; const l = 1.2 + r() * 2.2; ctx.moveTo(X, Y); ctx.lineTo(X - l * 0.3, Y + l * 0.8); }
  ctx.strokeStyle = 'rgba(206,172,156,0.6)';
  ctx.lineWidth = 0.14;
  ctx.stroke();
}

export const SPECIES = { horse, pig };
export const MARK_POINTS = {
  horse: [[-69, -60, -1], [-14, -46, 1], [87, 12, 1], [-33.6, 65.6, -1]],
  pig: [[-89.8, -12.5, -1], [88.6, -34, 1], [56, -10, 1], [-34, 45, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
