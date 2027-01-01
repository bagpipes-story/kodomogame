// catalog/animal31.js — どうぶつの ずかん画: テングザル・ゲラダヒヒ（v0.61.0 で 写真と くらべて はじめから 描きなおし）
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - まえの 絵は、テングザルの はなが ピンクの ぼうで 口を ふさぎ、ももが 灰色の 箱に なって いた。ゲラダは うでが 体に のせた ぼう、
//   むねの 赤い はだが ネクタイに 見えた。どちらも 体の くみたてから 作りなおした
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
// fade = [y0, y1]: 上の はしを だんだん すきとおらせる（手くび・足くび・くびの つなぎめに 線を 出さない ため）。[y0, y1, 1] なら 下の はし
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
  for (const [y, s, e, stops] of R.rows) {
    const a = seen(y);
    if (a <= 0.01) continue;
    const g = ctx.createLinearGradient(s, 0, e, 0);
    for (const [t, c] of stops) g.addColorStop(t, c);
    ctx.globalAlpha = a < 0.99 ? a * 0.6 : 1; // かさなる 分だけ うすく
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

// ---------- テングザル ----------
// 写真（オトナの オス）で はかった 比（あたまの てっぺん〜すわった しり ＝ 1）→ 絵:
//   あたまの 高さ 0.30 → 0.31、はなの 長さ（目〜先）0.17〜0.20 → 0.21、はなの はば 0.09 → 0.09、おなかの はば 0.44 → 0.46、
//   もも 0.43 → 0.46、すね 0.38〜0.47 → 0.40、うで（ひじから 先、手を のぞく）0.32 → 0.33、すねの 太さ 0.16 から 足くび 0.09。
//   手足が みじかいと ずんぐりした 人形に なるので、ひざを 高く 上げ、うでは ひざの 先へ 出して 手を 垂らす。
// はなは 顔と 同じ はだの 色で、まゆの 下の ほそい 根もとから 先ほど ふとい なすの 形に する（ピンクの ぼうに しない）。
//   影の クイズでも わかる ように、あたまを 左へ むけて はなを りんかくの 外へ 出す。
// 毛の 色の 分かれ目: 帽子 ＝ 赤ちゃ、えりと むね ＝ オレンジがかった クリーム、かた・せなか・わきばら ＝ 赤ちゃ、ひじから 先・あし・しっぽ ＝ 灰白。
const PM_BODY = [
  [6, -78], [16, -76], [22, -66], [28, -57], [32, -46], [34.4, -32], [35.4, -14], [34.6, 4], [32, 18], [28, 28], [20, 34], [8, 35.6], [-4, 34], [-12, 29.6],
  [-21, 24], [-31, 14], [-37.4, 2], [-38.6, -9], [-35, -20.4], [-29, -30], [-27.8, -40], [-26.4, -47.4], [-21, -55], [-16, -66], [-6, -76],
];
const PM_ARM = [
  [15, -60], [23, -60], [30, -53], [34.8, -43], [37.4, -31], [39, -19], [38.8, -8], [36.4, 1], [33, 11], [30, 20], [28.4, 27], [27, 33], [19.6, 32], [19, 25], [20.4, 15], [23, 5], [24.6, -4], [22.6, -14],
  [17.2, -26], [12, -38], [10.4, -50],
];
const PM_LEG = [
  [19, 30], [20.6, 12], [26.6, -4], [38, -15], [48, -20.4], [55.4, -18.6], [59, -12], [58.4, -2], [55, 9], [51.4, 20], [48.8, 28], [47.4, 36], [39, 35], [38.8, 27], [39.8, 17], [40, 6], [33, 15], [27, 27], [21, 33],
];
const PM_COAT = () => relief({
  base: PM_BODY, step: 1.05, row: 0.7, tol: 3, color: [212, 176, 144], contrast: 0.78, ao: 0.08, dim: 0.93, warm: [1.02, 0.99, 0.95], cool: [0.9, 0.88, 0.92],
  over: [
    { pts: PM_LEG, root: [19, 20, 31, 14], lift: 7, out: 1, k: 1, sink: 0.2, relief: [
      { e: [49.6, -14, 6.6, 5.4], h: 1.8 }, { L: [[53, -6], [49.4, 10], [45.6, 28]], w: 1.5, h: 0.9, groove: true }, { L: [[28, 2], [38, -4], [45, -5]], w: 3, h: 0.8, groove: true },
    ] },
    { pts: PM_ARM, root: [17, -66, 24, -32], lift: 12, out: 1, sink: 0.25, relief: [
      { e: [25, -43, 8, 11, -0.2], h: 1.8 }, { e: [33.6, -7, 4.4, 6], h: 1.4 }, { L: [[30, -24], [30, -10], [27, 4], [25, 16]], w: 2, h: 0.9, groove: true },
    ] },
  ],
  relief: [
    { e: [-13, -1, 21, 22, 0.1], h: 13 }, // ふくらんだ おなか
    { e: [-8, -47, 21, 17, -0.1], h: 4 }, // むねの ふさふさの 毛
    { L: [[-31, -29], [-20, -25], [-8, -24], [4, -27], [13, -33]], w: 6, h: 1.5, side: -1, step: 3 }, // むねの 毛が おなかに かぶさる ところ
    { L: [[-21, 21], [-8, 28], [6, 28], [14, 22]], w: 4, h: 2, groove: true },
    { L: [[13, -50], [18, -36], [21, -22], [21.4, -6], [18.4, 8], [16.6, 24]], w: 3, h: 2.6, groove: true }, // うでの 手前の かげ（からだと はなれて 見える）
  ],
  paint: [
    { e: [-12, 0, 21, 25, 0.1], c: [222, 202, 182], a: 0.9, soft: 0.6 },
    { L: [[-35, -14], [-32, 6], [-20, 23], [-2, 32]], w: 5, c: [204, 198, 194], a: 0.75, soft: 0.95 },
    { L: [[-28, -24], [-14, -19], [2, -19], [14, -25]], w: [2, 3.4, 5, 7], c: [184, 178, 178], a: 0.6, soft: 0.95 },
    { L: [[15, -22], [17, -4], [15, 12], [8, 30]], w: 6.4, c: [198, 190, 182], a: 0.9, soft: 0.95 },
    { L: [[33, -48], [37, -22], [36, 2], [31, 24]], w: [8, 10, 10, 8], c: [158, 78, 42], a: 1, soft: 0.5 },
    { L: [[18, -24], [20, -8], [18, 8], [16, 18]], w: [4, 5.6, 5, 2.6], c: [164, 88, 50], a: 0.9, soft: 0.8 }, // わきばらの 赤ちゃ（うでと おなかの あいだ）
    { L: [[27, -54], [29, -40], [32, -22]], w: [9, 13, 11], c: [158, 72, 38], a: 1, soft: 0.5 },
    { L: [[17, -46], [20, -32], [25, -18]], w: 4.4, c: [186, 110, 68], a: 0.7, soft: 0.95 },
    { e: [-9, -41, 21, 13], c: [222, 164, 118], a: 0.9, soft: 0.9 },
    { L: [[-27, -48], [-10, -48], [4, -53], [14, -59], [24, -61], [28, -55]], w: [4.4, 6, 6, 5, 4, 2], c: [230, 184, 142], a: 0.7, soft: 0.95 },
    { L: [[13, 32], [21, 17], [31, 5]], w: 7, c: [196, 192, 190], a: 1, soft: 0.8 },
    { on: 2, L: [[32, -9], [30, 2], [26, 16], [23, 34]], w: 12, c: [184, 182, 187], a: 0.97, soft: 0.8 },
    { on: 1, L: [[12, 30], [30, 4], [50, -14], [49, 10], [43, 38]], w: 14, c: [204, 200, 198], a: 1, soft: 0.5 },
    { on: 1, L: [[20, 32], [32, 14], [40, 2]], w: 4, c: [160, 152, 151], a: 0.7, soft: 0.95 },
  ],
});
const PM_FLOW = flowOf([
  [14, -72, 1.5], [24, -58, 1.1], [-10, -48, 1.8], [-24, -46, 2], [6, -50, 1.3], [-12, -34, 1.7], [-26, -34, 1.9], [-10, -14, 1.7], [-28, -6, 2], [-10, 14, 1.4], [10, 0, 1.5], [24, -40, 1.25], [32, -14, 1.5], [26, 14, 1.8],
  [34, 10, 1.5], [46, -17, 0.2], [28, 2, -0.5], [48, 12, 1.75], [55, -8, 1.6], [34, -30, 1.5],
]);
const PM_FARLEG = [
  [-2, 30], [-12, 33], [-24, 28], [-35, 20], [-43.6, 13], [-45.6, 19], [-46, 28], [-46, 36], [-45.8, 44], [-58.4, 46], [-57.4, 36], [-59.4, 25], [-62.4, 14], [-64.4, 4], [-64.2, -5], [-60, -11.4], [-52, -12.6], [-43, -9], [-33, -3], [-20, 2], [-4, 10],
];
const PM_FARARM = [
  [-14, -56], [-24, -52], [-33, -44.4], [-41, -36.6], [-50, -30], [-59, -24.4], [-66, -20.6], [-70.4, -17], [-69, -10.6], [-62, -11], [-54, -14.8], [-46, -19.4], [-38, -24.6], [-29, -29.4], [-18, -34], [-10, -42],
];
// 手・足: こうに、ふしの ある ゆびを 1本ずつ かさねる。fade で うで・すねに とけこませる（べつの 手を はめた 手ぶくろに 見せない）
const PM_HANDS = {
  // [こう, 親ゆび, ゆび…], fade
  farFoot: [[[-55.4, 33], [-46.8, 33], [-46.2, 41], [-46, 47], [-48, 51.4], [-54, 53.6], [-59.6, 51], [-59.4, 44]], [
    [[[-48.6, 43], [-43.6, 47], [-41.6, 53]], [5, 3.8, 3]],
    [[[-49, 47], [-47.6, 55], [-48, 60], [-48.8, 63.4]], [4.4, 3.8, 3.3, 2.6]], [[[-52.4, 48], [-52, 57], [-52.6, 63], [-53.6, 66.4]], [4.4, 3.8, 3.3, 2.6]], [[[-55.6, 48], [-56, 56], [-57, 61.6], [-58.2, 64.6]], [4.4, 3.7, 3.2, 2.5]], [[[-58, 46], [-59.6, 53], [-61, 58], [-62.2, 60.6]], [4.2, 3.4, 2.9, 2.3]]], [33, 42]],
  nearFoot: [[[39.6, 23], [48.8, 23], [47.8, 31], [50.6, 37], [50, 42], [45, 44.6], [39, 42.6], [37.6, 35], [38.2, 30]], [
    [[[40.6, 33], [35, 36.4], [32.6, 42]], [5, 3.8, 3]],
    [[[41, 38], [39.4, 46], [39.6, 51], [40.4, 54.6]], [4.6, 3.9, 3.4, 2.7]], [[[44, 39], [43.8, 48], [44.4, 53.6], [45.6, 57]], [4.6, 3.9, 3.4, 2.7]], [[[47, 39], [48, 47], [49, 52.4], [50.2, 55.4]], [4.5, 3.8, 3.2, 2.6]], [[[49, 37], [52, 44], [53.4, 48.6], [54.6, 51.4]], [4.2, 3.4, 2.9, 2.3]]], [23, 33]],
  nearHand: [[[20, 20], [30, 20], [28.6, 27], [29.4, 33], [28, 37.6], [21, 38], [17, 34.6], [18.4, 27]], [
    [[[19.4, 30], [15.4, 33.6], [14.4, 37.4]], [3.6, 2.8, 2.2]],
    [[[19.4, 34], [17.2, 40.6], [17.4, 45], [18.4, 48]], [3.8, 3.2, 2.8, 2.2]], [[[22.2, 35], [21, 42.4], [21.4, 47.4], [22.4, 50.6]], [3.8, 3.2, 2.8, 2.2]], [[[25, 35], [25, 42], [25.4, 46.8], [26.2, 49.8]], [3.8, 3.1, 2.7, 2.1]], [[[27.6, 33.6], [28.8, 39.6], [29.2, 43.6], [29.8, 46.4]], [3.6, 2.9, 2.5, 2]]], [20, 30]],
  farHand: [[[-57.6, -19], [-63.4, -20.8], [-71.2, -16], [-74, -10], [-72.6, -5.6], [-66, -4], [-60.6, -7], [-56.6, -12]], [
    [[[-63, -9], [-60, -4.6], [-60, -0.6]], [3.4, 2.7, 2.1]],
    [[[-65.6, -7.6], [-64.6, -0.4], [-64.8, 4.4], [-65.6, 7.6]], [3.7, 3.1, 2.7, 2.1]], [[[-68.6, -8.4], [-69.4, -0.6], [-70, 4.6], [-71, 8]], [3.7, 3.1, 2.7, 2.1]], [[[-71.4, -10], [-73.6, -2.6], [-74.6, 2.4], [-75.8, 5.6]], [3.7, 3, 2.6, 2]], [[[-72.6, -12.6], [-76.8, -6], [-78.4, -1.6], [-79.6, 1.2]], [3.4, 2.7, 2.3, 1.9]]], [-22, -13]],
};
function paw(ctx, id, [base, fingers, fade], { c, dark, dim = 1, nail, hair = 1.8 }) {
  const R = once(id, () => relief({
    base, step: 0.55, row: 0.5, tol: 3, color: c, dim, contrast: 0.66, ao: 0.16, puffs: 12,
    over: fingers.map(([pts, w]) => ({ pts: snake(pts, w, 16).outline, root: [...pts[0], ...pts[1]], lift: 2.2, out: 1, sink: 0.25, k: 0.9 })),
    paint: fingers.flatMap(([pts], i) => [{ on: i + 1, L: pts.slice(1), w: [1.2, 3, 3.4], c: dark, a: 0.88, soft: 0.95 }]),
  }));
  paintRelief(ctx, R, fade);
  drawHairs(ctx, once(`${id}H`, () => hairs(R, 700, 31, () => 1.6, { len: hair, light: 0.3, dark: 0.3, where: (x, y) => (y < fade[1] - 3 ? 0 : y > fade[1] + 8 ? 0.4 : 1) })), 0.16, 0.5);
  for (const [pts, w] of fingers) { // つめと、ふしの しわ
    const [a, b] = pts.slice(-2);
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const r = w[w.length - 1] * 0.34;
    shape(ctx, ell(b[0] - Math.cos(d) * r * 0.3, b[1] - Math.sin(d) * r * 0.3, r * 1.5, r, 10, d), nail);
    stroke(ctx, [[b[0] - r * 0.5, b[1] - r * 0.9], [b[0] - r * 0.3, b[1] + r * 0.2]], 'rgba(220,214,214,0.35)', 0.22);
    const k = pts.length - 2;
    for (const q of [0, 0.5]) { const [x, y] = pts[k]; const u = Math.cos(d); const v = Math.sin(d); stroke(ctx, [[x + u * q - v * w[k] * 0.3, y + v * q + u * w[k] * 0.3], [x + u * (q + 0.25), y + v * (q + 0.25)], [x + u * q + v * w[k] * 0.3, y + v * q - u * w[k] * 0.3]], 'rgba(30,24,24,0.4)', 0.2); }
  }
}
function pmHand(ctx, key, far) {
  const foot = key.endsWith('Foot');
  paw(ctx, `pm${key}`, PM_HANDS[key], {
    c: far ? [162, 158, 161] : foot ? [200, 196, 195] : [184, 182, 187],
    dark: foot ? (far ? [104, 97, 99] : [126, 118, 119]) : far ? [66, 60, 62] : [88, 82, 84],
    dim: far ? 0.93 : 1,
    nail: far ? '#1f1a1a' : '#2b2524',
  });
}
// 顔: 帽子の ような 赤ちゃの 毛、まゆの 下から 垂れる 大きな はな。くびの 毛まで つづけ、下を うすれさせて からだに つなぐ
const PM_HEAD = [
  [-23.4, -80], [-23.8, -86], [-20, -90.6], [-13, -93.2], [-4, -93.8], [5, -91.8], [12, -86.6], [16, -79.6], [18, -73], [21.6, -66], [27, -57], [30, -46], [31.6, -32], [-27, -32], [-27.2, -41], [-26, -47.4], [-22.4, -54], [-22, -59], [-23.4, -66], [-24.4, -74],
];
const PM_NOSE = [
  [-18, -85], [-20.6, -79.8], [-25, -74.6], [-31, -68.4], [-35.6, -62], [-35.8, -56.8], [-31.4, -53.8], [-25, -54.2], [-19.6, -57.6], [-17.4, -64.4], [-16.4, -72], [-14.4, -79], [-14, -85],
];
const PM_FACE = () => relief({
  base: PM_HEAD, step: 0.55, row: 0.45, tol: 2.4, color: [222, 168, 124], contrast: 0.7, ao: 0.13, dim: 0.95, warm: [1.02, 0.99, 0.95], cool: [0.9, 0.86, 0.88], puffs: 22, k: 0.8,
  over: [{ pts: PM_NOSE, root: [-15.4, -86, -19.6, -75], lift: 7.5, out: 1, sink: 0.5, k: 1.3, relief: [{ e: [-29.4, -60.4, 5.6, 5], h: 2 }, { L: [[-17, -82], [-19.6, -74], [-22.6, -68]], w: 1.4, h: 0.5, groove: true }] }],
  relief: [
    { L: [[-25, -85], [-16, -86.6], [-6, -86], [4, -82], [13, -75]], w: 3, h: 1.5, side: -1 }, // 帽子の ふち
    { e: [-8.6, -81.4, 3.6, 2.4, 0.1], h: -1.5 }, { e: [-20.8, -81.8, 2, 2], h: -1.1 },
    { e: [-8, -77.4, 4, 1.4, 0.15], h: 0.8 },
    { e: [-13, -61.4, 8, 5], h: 2.2 }, // 口もと
    { L: [[-26, -55.6], [-18, -52.2], [-9, -52], [1, -54.6]], w: 4.4, h: 1.7, side: -1 }, // あごの 下
    { L: [[-14, -67], [-12, -64], [-11.6, -61.6]], w: 1, h: 0.6, groove: true }, { L: [[-20, -58.6], [-15, -59], [-10.6, -60]], w: 1, h: 1.2, groove: true }, // はなの わきから 口の はしへの しわ
    { e: [-1, -71, 7, 8], h: 1.8 }, // ほお
    { L: [[18, -76], [15, -66], [18, -56]], w: 3, h: 1.2, groove: true },
    
  ],
  paint: [
    { on: 0, L: [[-24, -80], [-14, -79], [-7, -73], [-9, -63], [-18, -58]], w: [5, 5, 6, 6, 5], c: [202, 133, 104], a: 0.95, soft: 0.6 },
    { on: 0, L: [[3, -79], [3, -68], [-2, -60]], w: 5, c: [222, 156, 112], a: 0.8, soft: 0.95 },
    { on: 0, L: [[20, -74], [14, -62], [6, -54], [-8, -50], [-28, -48]], w: 5, c: [238, 204, 166], a: 0.85, soft: 0.95 },
    { on: 0, L: [[31, -46], [32, -32]], w: 6, c: [166, 90, 52], a: 0.9, soft: 0.8 },
    { on: 0, L: [[-28, -41], [0, -40], [22, -42]], w: 9, c: [228, 180, 138], a: 0.9, soft: 0.95 },
    { on: 0, L: [[-25, -90], [-14, -91.4], [-4, -91], [6, -87], [13, -80], [16, -76]], w: [5, 5, 6.4, 7, 5, 2], c: [132, 52, 30], a: 1, soft: 0.45 },
    { on: 0, L: [[-21, -87.4], [-14, -87.6], [-5, -87]], w: 1.4, c: [88, 30, 20], a: 0.6, soft: 0.95 },
    { on: 1, L: [[-16, -86], [-21, -74], [-29, -60]], w: 9, c: [203, 131, 108], a: 1, soft: 0.5 },
    { on: 1, e: [-29.6, -57.6, 5, 4], c: [210, 134, 116], a: 0.8, soft: 0.9 },
  ],
});
const PM_HAIRFLOW = flowOf([[-20, -90, 2.4], [-8, -92, 1.7], [6, -88, 0.7], [14, -80, 0.9], [-2, -84, 0.9], [4, -74, 1.1], [12, -68, 1.1], [0, -62, 1.7], [-10, -56, 1.9], [-24, -50, 2], [20, -60, 1], [26, -48, 1.3], [4, -48, 1.6], [-14, -44, 1.8]]);
function pmFace(ctx, face) {
  // はだの ところ（はな・目の まわり）には 長い 毛を ひかない
  const skin = (x, y) => { const d = Math.min(Math.hypot((x + 14) / 9.6, (y + 69) / 13.4), Math.hypot((x + 28) / 10, (y + 61) / 10)); return y < -85 ? 0.7 : d < 1 ? 0 : 0.5 + clamp((d - 1) * 2) * 0.7; };
  drawHairs(ctx, once('pmFaceHair', () => hairs(face, 4200, 41, PM_HAIRFLOW, { len: 2.4, light: 0.3, dark: 0.3, where: skin, area: [-30, -95, 32, -46] })), 0.18, 0.6);
  // 小さな みみ: 帽子の 毛の うしろの はしに 半分 うもれる
  shape(ctx, [[12.2, -74.6], [12.2, -77.4], [13.8, -79], [15.4, -77.8], [15.2, -75.2], [13.8, -73.4]], lgrad(ctx, 12, -79, 15, -73, ['#9a6552', '#7d4b3c', '#6a3c30']));
  shape(ctx, [[13, -75.4], [13.1, -77.2], [14, -77.8], [14.4, -76.6], [13.9, -75]], '#4c2920');
  const rnd = seeded(42);
  locks(ctx, Array.from({ length: 16 }, () => [11 + rnd() * 1.6, -79.4 + rnd() * 5, 0.9 + (rnd() - 0.5) * 0.5, 2 + rnd() * 1.4, 0.45, 0.2]), 'rgba(122,46,28,0.85)');
  within(ctx, once('pmHeadD', () => dense(PM_HEAD)), () => {
    for (let q = 0; q < 90; q++) { // はだの 小さな しみ・毛あな
      const t = rnd();
      disc(ctx, mix(-17, -31, t) + (rnd() - 0.5) * 7, mix(-80, -57, t) + (rnd() - 0.5) * 4, 0.08 + rnd() * 0.12, 'rgba(120,52,40,0.2)');
    }
    // 口: 大きな はなの うしろから 口の はしまで。はしは 下げて、わらい顔に しない
    stroke(ctx, [[-20, -58.6], [-16.4, -58.9], [-13.2, -59.3], [-11.2, -59.9]], 'rgba(74,30,26,0.7)', 0.5);
    stroke(ctx, [[-18, -57.5], [-15, -57.8], [-12.6, -58.2]], 'rgba(255,214,192,0.3)', 0.5);
    for (const [L, a, w] of [
      
      [[[-12.6, -79.6], [-9, -78], [-5, -78.8]], 0.45, 0.35], [[[-12.4, -78.4], [-8.4, -76.8], [-4.8, -77.6]], 0.2, 0.3], [[[-12, -84], [-8.4, -84.6], [-4.4, -82.8]], 0.45, 0.4], [[[-18.4, -84.4], [-16.6, -83.4], [-14.6, -84.4]], 0.4, 0.35], [[[-18, -82.8], [-16.4, -82], [-14.6, -82.8]], 0.3, 0.3],
    ]) { stroke(ctx, L, `rgba(104,40,30,${a})`, w); stroke(ctx, L.map(([x, y]) => [x + 0.1, y + 0.5]), `rgba(255,216,194,${a * 0.5})`, w); }
  });
  // はなの あな: はなの 下の うら がわに ほそ長く（前からは 少しだけ 見える）
  shape(ctx, [[-20.4, -61], [-19.7, -59.6], [-21.4, -57.2], [-24.4, -55.9], [-24.6, -56.6], [-22, -58.4]], 'rgba(62,22,20,0.72)');
  for (const [x, y, r, tilt, flip] of [[-9, -81, 1.45, 0.08, 1], [-20.9, -81.7, 1.2, -0.08, -1]]) {
    ctx.fillStyle = rgrad(ctx, x, y, r * 2.6, ['rgba(92,34,24,0.5)', 'rgba(92,34,24,0.22)', 'rgba(92,34,24,0)']);
    ctx.fillRect(x - r * 2.2, y - r * 2.6, r * 4.8, r * 5.2);
    beastEye(ctx, x, y, r, tilt, { iris: '#7a4520', flip, open: 0.72, under: 'rgba(246,196,168,0.6)' });
  }
}
export const proboscisMonkey = {
  group: 'monkey', level: 2, similar: ['monkey', 'mandrill', 'gibbon'],
  box: [-86, -96, 72, 105],
  draw(ctx) {
    const tail = once('pmTail', () => relief({ base: snake([[16, 20], [14, 44], [11.6, 62], [10.4, 82], [13, 101]], [9, 7.2, 6.2, 5.4, 4.2], 30).outline, step: 0.8, row: 0.8, color: [212, 208, 206], paint: [{ L: [[16, 30], [14, 47]], w: 7, c: [120, 112, 110], a: 0.7, soft: 0.95 }] }));
    const far = once('pmFar', () => relief({ base: PM_FARLEG, step: 1.2, row: 0.8, tol: 3, color: [180, 176, 177], dim: 0.94, relief: [{ e: [-57, -5, 6, 5], h: 1.4 }, { L: [[-20, 18], [-34, 9], [-46, 2]], w: 3, h: 0.8, groove: true }, { L: [[-57.4, 6], [-54, 22], [-51, 38]], w: 1.5, h: 0.8, groove: true }], paint: [{ L: [[-4, 20], [-24, 16]], w: 12, c: [112, 100, 98], a: 0.75, soft: 0.95 }] }));
    const farA = once('pmFarA', () => relief({ base: PM_FARARM, step: 1.1, row: 0.8, tol: 3, color: [170, 166, 170], dim: 0.92, relief: [{ L: [[-40, -29], [-50, -22], [-60, -16]], w: 1.6, h: 0.8, groove: true }], paint: [{ L: [[-14, -48], [-29, -38]], w: 12, c: [140, 72, 42], a: 0.95, soft: 0.8 }] }));
    const body = once('pm', PM_COAT);
    const face = once('pmFace', PM_FACE);
    paintRelief(ctx, tail);
    drawHairs(ctx, once('pmTailH', () => hairs(tail, 1100, 21, () => 1.6, { len: 2.6, dark: 0.3 }).concat(fringe(tail, 260, 22, () => 1.6, { len: 1.8, out: 0.25 }))), 0.22, 0.6);
    pmBranch(ctx);
    paintRelief(ctx, far);
    drawHairs(ctx, once('pmFarH', () => hairs(far, 2400, 23, flowOf([[-10, 20, 3.5], [-40, 2, 3.5], [-58, -6, 2], [-54, 24, 1.5]]), { len: 2.8 }).concat(fringe(far, 260, 24, flowOf([[-10, 20, 3.5], [-40, 2, 3.5], [-58, -6, 2], [-54, 24, 1.5]]), { len: 1.6, out: 0.3, keep: (x, y) => (y > 36 ? 0 : 1) }))), 0.24, 0.55);
    pmHand(ctx, 'farFoot', true);
    paintRelief(ctx, farA);
    drawHairs(ctx, once('pmFarAH', () => hairs(farA, 1600, 25, () => 2.55, { len: 2.6 }).concat(fringe(farA, 220, 26, () => 2.55, { len: 1.7, out: 0.3, keep: (x) => (x < -57 ? 0 : 1) }))), 0.24, 0.55);
    pmHand(ctx, 'farHand', true);
    paintRelief(ctx, body);
    drawHairs(ctx, once('pmHair', () => hairs(body, 8500, 27, PM_FLOW, { len: 3.2, light: 0.24, dark: 0.22 })), 0.22, 0.5);
    drawHairs(ctx, once('pmFringe', () => fringe(body, 620, 28, PM_FLOW, { len: 2, out: 0.3, keep: (x, y) => (y < -58 ? 0 : 1) }).concat(fringe(body, 300, 29, PM_FLOW, { len: 1.6, out: 0.3, form: 1, keep: (x, y) => (y > 30 || x < 30 ? 0 : 1) }), fringe(body, 420, 30, PM_FLOW, { len: 1.8, out: 0.25, form: 2, keep: (x, y) => (y > 26 || y < -36 ? 0 : 1) }))), 0.26, 0.75);
    pmRuff(ctx);
    pmHand(ctx, 'nearFoot');
    pmHand(ctx, 'nearHand');
    paintRelief(ctx, face, [-55, -41, 1]);
    pmFace(ctx, face);
  },
};
// むねの 毛の すそ: 長い 毛先が はいいろの おなかの 上に ばらばらに かかる
function pmRuff(ctx) {
  const list = once('pmRuff', () => { const rnd = seeded(33); return Array.from({ length: 260 }, () => { const t = rnd(); return [mix(-28, 9, t), -27 - Math.sin(t * PI) * -2.4 - t * 3 + (rnd() - 0.6) * 5, 1.75 - t * 0.3 + (rnd() - 0.5) * 0.5, 3 + rnd() * 4, 0.5, (rnd() - 0.5)]; }); });
  locks(ctx, list.slice(0, 120), 'rgba(226,178,134,0.55)');
  locks(ctx, list.slice(120, 220), 'rgba(246,214,178,0.5)');
  locks(ctx, list.slice(220), 'rgba(150,100,66,0.35)');
}
function pmBranch(ctx) {
  const R = once('pmBranch', () => relief({ base: snake([[-76, 55.6], [-50, 49.6], [-20, 43.8], [8, 39.4], [40, 34.6], [69, 29]], [4.4, 6.6, 7.4, 8, 7.4, 5], 40).outline, step: 0.9, row: 0.6, color: [126, 104, 86], relief: [{ e: [-28, 45, 5, 3], h: 1.6 }, { e: [58, 32, 4, 3], h: 1.4 }], paint: [{ e: [-34, 46, 9, 4], c: [150, 140, 122], a: 0.6, soft: 0.9 }, { e: [62, 31, 8, 4], c: [152, 140, 122], a: 0.5, soft: 0.9 }, { L: [[-44, 48], [-62, 52]], w: 5, c: [70, 56, 48], a: 0.5, soft: 0.95 }, { L: [[-10, 38], [20, 35], [50, 32]], w: 2.6, c: [58, 44, 38], a: 0.7, soft: 0.95 }] }));
  paintRelief(ctx, R);
  drawHairs(ctx, once('pmBark', () => hairs(R, 900, 35, () => -0.09, { len: 4.5, light: 0.3, dark: 0.5 })), 0.35, 0.6);
}

// ---------- ゲラダヒヒ ----------
// 写真（オトナの オス、すわった すがた）で はかった 比（てっぺんの 毛〜じめん ＝ 1）→ 絵:
//   からだの はば 0.75 → 0.78、顔（まゆ〜あご）0.26 → 0.28、顔の はば（まゆ）0.12 → 0.13、目の あいだ 0.06 → 0.06、
//   はなの あな（顔の 上から）0.4 → 0.42、口 0.67 → 0.67、毛から 出る うでの 長さ 0.29 → 0.22、うでの 太さ 0.09 → 0.08。
//   あたまの 毛の はばは 0.42 → 0.55（風で うしろへ ながれて いる ぶん 広い）。
//   赤い はだ: くびれは あごの すぐ 下、下の はばは まゆの はばと 同じ くらい。
// 目の あいだが せまく、顔が ほそ長いのが ゲラダらしさ（目を 大きく はなすと べつの サルに なる）。
// しせいは 草を 食べる ときの すわりかた。かた手を じめんに つき、もう かた手で 草を つまむ。よこ向きで 歩く マントヒヒ・マンドリルと 影でも まちがえない。
const GE_TORSO = [
  [-48, -24], [-28, -28], [-8, -24], [2, 0], [8, 26], [26, 32], [42, 46], [50, 62], [48, 76], [36, 80.6], [18, 81], [2, 80], [-10, 77], [-22, 73], [-34, 74], [-46, 72], [-52, 60], [-53, 36], [-51, 8],
];
const GE_TORSO_COAT = () => relief({
  base: GE_TORSO, step: 1.3, row: 0.9, tol: 3.4, color: [132, 108, 84], contrast: 0.72, ao: 0.09, dim: 0.95, warm: [1.02, 0.99, 0.95], cool: [0.92, 0.88, 0.9],
  relief: [
    { e: [22, 56, 20, 18, 0.5], h: 6 }, // もも
    { e: [-32, 2, 11, 12], h: 3 }, { e: [-28, 42, 16, 18], h: 5 },
    { L: [[0, 34], [-10, 48], [-12, 64], [-6, 78]], w: 5, h: 3.4, side: -1 }, // ももと おなかの さかい
    { e: [-45, 56, 8, 16, 0.1], h: 6 }, { L: [[-36, 36], [-35, 52], [-38, 68]], w: 4, h: 2.6, side: 1 }, // むこうの もも
    { L: [[-36, -12], [-35.4, 0], [-35, 13], [-34, 30]], w: 1.4, h: 1.6, groove: true }, // むねの まんなかの みぞ
  ],
  paint: [
    { e: [-28, 46, 18, 20], c: [92, 72, 58], a: 0.85, soft: 0.8 },
    { e: [-34, 4, 19, 22], c: [150, 144, 140], a: 0.95, soft: 0.6 },
    { L: [[-48, 16], [-36, 22], [-24, 18]], w: 7, c: [214, 208, 202], a: 0.9, soft: 0.95 },
    { L: [[-49, -20], [-52, 0], [-51, 24]], w: 6, c: [42, 34, 32], a: 0.9, soft: 0.95 }, { L: [[-10, -22], [-6, 0], [0, 24], [2, 34]], w: 9, c: [42, 34, 32], a: 0.95, soft: 0.8 },
    { e: [-46, 56, 8, 18, 0.1], c: [150, 124, 96], a: 0.85, soft: 0.8 }, { e: [-22, 66, 13, 12], c: [66, 52, 44], a: 0.85, soft: 0.95 },
    { e: [24, 60, 22, 18, 0.5], c: [158, 132, 102], a: 0.8, soft: 0.8 },
    { L: [[0, 79], [24, 81], [48, 76]], w: 5, c: [104, 82, 62], a: 0.6, soft: 0.95 },
  ],
});
// むねの はだ: くびの 下の えり → ほそい くびれ → 下で ひろがる ハート（すなどけいの 形）。毛の 中に しずんだ はだ
const GE_SKIN = [
  [-54, -24], [-48, -18.6], [-42, -14], [-38, -10], [-36.6, -6.6], [-37.4, -2.4], [-40.4, 2.6], [-44.4, 7.6], [-46.4, 12], [-43, 14], [-37.6, 13.6], [-35, 13], [-32, 13.8], [-27, 13.6], [-23.4, 11.4], [-25.6, 6.6], [-30, 1.4], [-33.4, -3], [-34.4, -6.8], [-31.6, -10.6], [-24, -15], [-15, -21], [-30, -28],
];
const GE_CAPE = [
  [-16, -26], [-4, -44], [16, -46], [34, -32], [47, -12], [57, 10], [62, 32], [60, 50], [50, 57], [38, 55], [29, 44], [20, 32], [8, 22], [-4, 12], [-11, 0], [-16, -14],
];
const GE_CAPE2 = [[-44, -28], [-55, -24], [-63, -8], [-67, 12], [-67, 30], [-61, 38], [-53, 34], [-50, 20], [-50, 4], [-49, -10], [-44, -20]];
const GE_MANE = [
  [-43, -66], [-38, -76], [-28, -82], [-14, -82], [0, -76], [10, -65], [14, -50], [11, -34], [3, -22], [-6, -18], [-18, -22], [-30, -20], [-44, -22], [-52, -28], [-54, -36], [-50, -44], [-45, -54],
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
        const ff = Math.round(tone * (1 + (rnd() - 0.5) * 0.44 * rough) * 9) / 9;
        let [px, py] = [x + u, y + v];
        for (let s = 1; s <= 4; s++) {
          const t = s / 4;
          const k = 1 - t * 0.7;
          const o = B * t * t + wave * Math.sin(t * 5);
          const [nx, ny] = [x + u * k + cd * L * t - sd * o, y + v * k + sd * L * t + cd * o];
          const c = Math.min(n * 3, Math.round((from + (to - from) * (t - 0.08)) * n * 3));
          const key = (c * 64 + Math.round(ff * 9)) * 4 + s - 1;
          let list = sets.get(key);
          if (!list) sets.set(key, list = []);
          list.push(px, py, nx, ny);
          px = nx; py = ny;
        }
      }
    }
    out.push([...sets].map(([key, list]) => {
      const q = (key >> 8) / 3;
      const i = Math.min(n - 1, Math.floor(q));
      const f = ((key >> 2) & 63) / 9;
      return [w * [1.1, 1, 0.8, 0.5][key & 3], css(...[0, 1, 2].map((k) => mix(ramp[i][k], ramp[i + 1][k], q - i) * f)), list];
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
const GE_DARK = [[36, 27, 25], [50, 36, 31], [74, 53, 41], [112, 82, 57], [164, 129, 89], [212, 182, 134]];
const GE_STRAW = [[40, 31, 28], [78, 58, 43], [122, 94, 64], [162, 131, 90], [194, 164, 118], [220, 194, 150]];
const GE_HANDS = {
  farHand: [[[-65.4, 58], [-56, 58], [-55.4, 66], [-56, 72], [-58, 76], [-63, 77.6], [-67.4, 76], [-67.6, 68]], [
    [[[-58, 71], [-54.4, 74.6], [-54.6, 78.4]], [3.8, 3.2, 2.6]],
    [[[-60, 73], [-60.6, 77.4], [-62.6, 80.6]], [4, 3.6, 2.8]], [[[-62.6, 73], [-65, 77], [-68, 80]], [4, 3.6, 2.8]], [[[-64.6, 72], [-68.6, 75.6], [-72.4, 78.4]], [4, 3.5, 2.7]], [[[-65.6, 70], [-70.4, 73], [-74, 75.6]], [3.8, 3.2, 2.5]]], [58, 68]],
  farFoot: [[[-40, 66], [-30, 68], [-31, 74], [-36, 79], [-44, 80], [-49, 77], [-47, 71]], [
    [[[-36, 74], [-33.4, 78], [-35, 81]], [4.2, 3.6, 2.8]],
    [[[-41, 76], [-43, 80], [-46, 82]], [4, 3.6, 2.8]], [[[-44, 75], [-48, 78.6], [-51, 80.6]], [4, 3.5, 2.7]], [[[-46, 73], [-50.4, 76], [-53.4, 78.4]], [3.8, 3.2, 2.5]]], [62, 67]],
  nearFoot: [[[6, 68], [10, 76], [0, 80], [-13, 81], [-22, 79.6], [-23, 75], [-16, 71], [-5, 68]], [
    [[[-11, 73], [-17, 72], [-21.6, 73.6]], [4.4, 3.8, 3]],
    [[[-15, 75], [-22, 75.4], [-27.4, 77.4]], [4.4, 4, 3]], [[[-15, 77], [-22.6, 78], [-28, 80]], [4.4, 4, 3]], [[[-12, 79], [-19, 80.6], [-24.6, 82.2]], [4.2, 3.7, 2.8]]], [60, 66]],
  nearHand: [[[1.6, 50], [13, 50], [10.6, 57], [9, 63], [6, 68], [-0.4, 68.6], [-5, 65], [-3, 58]], [
    [[[-1.6, 60], [-7, 63.6], [-8, 68]], [4, 3.4, 2.7]],
    [[[-2, 65], [-6, 70], [-4.6, 74.4]], [4, 3.6, 2.8]], [[[1, 66], [-2, 72], [-0.6, 76]], [4, 3.6, 2.8]], [[[4, 66], [2.4, 72], [3.4, 75.6]], [4, 3.5, 2.7]], [[[6.8, 64], [6.6, 70], [7, 73.6]], [3.8, 3.2, 2.5]]], [50, 60]],
};
const geHand = (ctx, key, far) => paw(ctx, `ge${key}`, GE_HANDS[key], { c: far ? [44, 38, 38] : [54, 46, 45], dark: far ? [52, 45, 45] : [66, 57, 56], nail: '#8a7c74', dim: far ? 0.9 : 1 });
// 顔: 目の 上に ひさしの ような ほね、みじかく まるい はなさき、はなの あなは うしろへ 下がる。目の 下から はなへ ふかい みぞ
const GE_FACE = [
  [-40.6, -59], [-37, -63.4], [-29, -65], [-21, -62.6], [-16, -56.6], [-15.4, -46], [-17, -36], [-19, -27], [-22.4, -20], [-28.4, -15.8], [-35, -14.8], [-40, -17.6], [-43, -23.6], [-43.8, -29.6], [-44.6, -35.4], [-43.6, -40], [-41.4, -43.8], [-38.4, -46.6], [-37.6, -50.4], [-39.8, -54.6],
];
const GE_SKULL = () => relief({
  base: GE_FACE, step: 0.55, row: 0.5, tol: 2.4, color: [60, 52, 52], contrast: 0.9, ao: 0.16, puffs: 20, warm: [1.08, 1, 0.95], cool: [0.88, 0.88, 0.98],
  relief: [
    { e: [-36, -34, 8, 7.6], h: 7 }, { e: [-35.4, -22.6, 7, 5], h: 4.4 }, // はなさき・あご
    { L: [[-30.4, -58], [-32.8, -50.6], [-37.6, -44.4]], w: 2.4, h: -2.6, groove: true }, // はなすじ
    { e: [-25.4, -60, 6.4, 2, 0.06], h: 4 }, { e: [-36.4, -59, 3.6, 1.8, -0.1], h: 3.2 }, // ひさしの ような まゆの ほね
    { e: [-25.6, -55.6, 4, 2.2], h: -2.4 }, { e: [-35.4, -54.6, 2.4, 2], h: -1.8 },
    { L: [[-28.6, -51.4], [-30.6, -47], [-34, -42.4]], w: 0.9, h: 1.2, groove: true }, { L: [[-25.4, -51], [-28, -46], [-32.8, -41]], w: 0.9, h: 1.1, groove: true }, { L: [[-21.6, -50.6], [-25, -44.4], [-31.4, -39.4]], w: 1, h: 1.1, groove: true },
    { L: [[-44.4, -31], [-39, -31.8], [-33, -31.5], [-27.4, -30.6]], w: 0.9, h: 2.2, groove: true }, // 口
    { e: [-38.4, -42.6, 3.4, 2], h: 1.6 },
    { e: [-22, -39, 4.4, 8], h: -3 }, // こけた ほお
  ],
  paint: [
    { e: [-36, -32, 10, 9], c: [100, 86, 82], a: 0.8, soft: 0.8 }, { e: [-36, -22, 7, 5], c: [88, 76, 74], a: 0.8, soft: 0.9 },
    { L: [[-30.4, -58], [-33, -50], [-37.6, -44.4]], w: 2.4, c: [92, 82, 82], a: 0.7, soft: 0.9 },
    { e: [-25.4, -53, 2.9, 1.2, 0.08], c: [128, 82, 56], a: 0.9, soft: 0.45 }, { e: [-35.2, -52.3, 1.8, 1.1], c: [118, 76, 54], a: 0.9, soft: 0.45 }, // 目の 下の うすい はだ
    { e: [-25.6, -58, 4, 1.2, 0.05], c: [186, 142, 122], a: 0.6, soft: 0.9 }, { e: [-35.8, -57, 2.2, 1.1], c: [176, 134, 116], a: 0.55, soft: 0.9 }, // うすい 色の まぶた
    { L: [[-16, -60], [-15, -46], [-18, -32], [-23, -18]], w: 4.4, c: [26, 21, 22], a: 0.9, soft: 0.95 },
  ],
});
const GE_MANEFLOW = flowOf([ // 顔から 外へ。うしろは 風で 右へ ながれる
  [-43, -68, -1.9], [-34, -80, -1.4], [-20, -82, -0.9], [-4, -78, -0.35], [8, -66, 0.15], [-20, -68, -0.7], [-8, -60, 0], [14, -48, 0.6], [2, -40, 0.7], [-10, -44, 0.35], [6, -26, 1], [-8, -28, 0.9], [-18, -24, 1.3],
  [-48, -40, 2.8], [-52, -30, 2.5], [-46, -24, 2],  [-46, -56, -2.6],
]);
export const gelada = {
  group: 'monkey', level: 3, similar: ['hamadryas', 'mandrill', 'monkey'],
  box: [-80, -94, 104, 86],
  draw(ctx) {
    shape(ctx, ell(2, 81, 74, 2.6, 40), 'rgba(70,58,44,0.14)');
    // しっぽ: 細い つけねから、先の 大きな ふさへ
    shape(ctx, snake([[34, 62], [50, 71], [66, 76], [82, 75.4], [90, 73]], [9, 7, 6, 8, 4], 30).outline, '#7c5f42');
    drawShag(ctx, once('geTailF', () => shag(61, strew(62, snake([[36, 64], [52, 72], [66, 76], [82, 75]], [6, 4.6, 4, 6], 30).outline, 100, (x, y, r) => [x, y, x > 64 ? (r() - 0.56) * 0.7 : 0.4 - (x - 40) * 0.01 + (r() - 0.5) * 0.3, x > 64 ? 17 : 7, 0, 1, 1, 0.25]), GE_DARK, { each: 6, w: 0.34, layers: 3 })));
    const limb = (id, pts, w, c) => { const R = once(id, () => relief({ base: snake(pts, w, 24).outline, step: 1.1, row: 0.8, tol: 3, color: c, contrast: 0.8 })); paintRelief(ctx, R); drawHairs(ctx, once(`${id}H`, () => hairs(R, 1100, 63, () => 1.8, { len: 3.4, light: 1.1, dark: 0.3 }).concat(fringe(R, 240, 64, () => 1.8, { len: 2, out: 0.3, keep: (x, y) => (y > 64 ? 0 : 1) }))), 0.22, 0.6); };
    limb('geFarA', [[-54, 20], [-58, 38], [-60.4, 54], [-61, 68]], [19, 17, 14, 11.4], [44, 38, 38]);
    geHand(ctx, 'farHand', true);
    geHand(ctx, 'farFoot', true);
    const torso = once('geTorso', GE_TORSO_COAT);
    paintRelief(ctx, torso);
    drawHairs(ctx, once('geTorsoH', () => hairs(torso, 3600, 65, flowOf([[-34, 0, 1.6], [-28, 40, 1.6], [20, 44, 1.1], [40, 66, 1.2], [6, 70, 1.9], [-48, 10, 1.6]]), { len: 4.4, light: 0.3, dark: 0.3 }).concat(fringe(torso, 360, 66, () => 1.7, { len: 4, out: 0.3, keep: (x, y) => (y > 66 && y < 76 && x < -6 ? 1 : 0) }))), 0.24, 0.7);
    geChest(ctx);
    // ももの 長い 毛
    drawShag(ctx, once('geThigh', () => shag(67, strew(68, [[2, 44], [20, 36], [40, 46], [50, 62], [46, 72], [14, 73], [4, 62]], 70, (x, y, r) => [x, y, 1.3 + (r() - 0.5) * 0.3, 11, 0, 1, 2, 0.35]).concat(strew(69, [[-51, 36], [-42, 34], [-39, 56], [-44, 68], [-52, 62]], 34, (x, y, r) => [x, y, 1.6 + (r() - 0.5) * 0.3, 10, 0, 1, 1.8, 0.46])), GE_DARK, { each: 7, w: 0.28, layers: 2, to: 0.84, rough: 0.6 })));
    geHand(ctx, 'nearFoot');
    limb('geNearA', [[14, 20], [13.6, 34], [10.6, 48], [6.6, 60]], [21, 18.6, 15, 11.4], [52, 45, 44]);
    geGrass(ctx);
    geHand(ctx, 'nearHand');
    // マント: うでを おおう 長い 毛。かたは こげちゃ、すそは わら色。風で 右へ ながれる
    shape(ctx, GE_CAPE2, '#33261f');
    drawShag(ctx, once('geCape2F', () => shag(71, strew(72, GE_CAPE2, 110, (x, y, r) => [mix(x, -57, 0.16), mix(y, 6, 0.1),  1.66 + (x + 56) * -0.012 + (r() - 0.5) * 0.12, 21, -0.04, 1, 2.2, clamp((y - 6) / 110)]), GE_DARK, { to: 0.8, rough: 0.6, w: 0.3 })));
    shape(ctx, GE_CAPE, lgrad(ctx, 0, -20, 40, 50, ['#2a1f1b', '#3a2a22', '#5a4230']));
    drawShag(ctx, once('geCapeF', () => shag(73, strew(74, GE_CAPE, 320, (x, y, r) => {
      const k = clamp((x + 10) / 66);
      return [mix(x, 24, 0.1), mix(y, 16, 0.1), mix(1.72, 0.95, k) + (r() - 0.5) * 0.14, 26 + k * 8, -0.06 - k * 0.14, 1, 2.8, clamp((x * 0.5 + y - 6) / 130) * 0.8];
    }), GE_DARK, { rough: 0.6, w: 0.31, each: 8, to: 0.9 })));
    // あたまの たてがみ
    shape(ctx, GE_MANE, lgrad(ctx, -40, -70, 14, -30, ['#6d5238', '#5c442f', '#422f23']));
    drawShag(ctx, once('geManeF', () => shag(75, strew(76, GE_MANE, 330, (x, y, r) => {
      if (x > -50 && x < -13 && y > -27) return null; // あごの 下は あける（むねの 赤い はだの 上の えりを かくさない）
      const d = Math.hypot((x + 29) / 15, (y + 42) / 26); // 1 ＝ 顔の ふち
      const back = clamp((x + 8) / 22);
      return [x, y, GE_MANEFLOW(x, y) + (r() - 0.5) * 0.2, (y > -40 && x > -10 ? 27 : x > -12 ? 21 : x < -42 ? 10 : 14), x > -14 ? 0.16 : x < -42 ? 0.24 : 0.1, 1 - back * 0.12 - clamp((-70 - y) / 14) * 0.16, 2.2, clamp(0.42 - Math.abs(d - 1.35) * 0.3 - back * 0.1 + (r() - 0.5) * 0.24)];
    }), GE_STRAW, { w: 0.3, each: 8, rough: 0.8, to: 0.95 })));
    const skull = once('geSkull', GE_SKULL);
    paintRelief(ctx, skull);
    geFace(ctx, skull);
  },
};
// 草: じめんに ほそく すこしだけ。手で つまんだ 草は ゆびの 下へ 出す（草を 食べる サル）
function geGrass(ctx) {
  const list = once('geGrass', () => { const r = seeded(91); return [[1, 73, 16, 7, 5], [-34, 81, 9, 4, 12], [22, 81, 8, 4, 30], [52, 82, 7, 4, 18], [-62, 82, 5, 3, 8]].map(([x, y, n, l, sp]) => Array.from({ length: n }, () => { const a = -1.57 + (r() - 0.5) * 1.1; return [x + (r() - 0.5) * sp, y + (y < 76 ? 9 : 1), a, l * (0.6 + r() * 0.7), 0.9, (r() - 0.5) * 3]; })); });
  list.forEach((v, i) => { locks(ctx, v.slice(0, v.length >> 1), i ? '#7c8a4c' : '#8c9a50'); locks(ctx, v.slice(v.length >> 1), i ? '#a79f5e' : '#b6ad66'); });
}
function geChest(ctx) {
  const R = once('geSkin', () => relief({ base: GE_SKIN, step: 0.7, row: 0.5, color: [190, 82, 84], contrast: 0.5, k: 0.3, relief: [{ L: [[-35.6, -8], [-35.4, 0], [-35.2, 13]], w: 0.9, h: 1.5, groove: true }, { L: [[-48, -17], [-36, -11.4], [-22, -16]], w: 0.7, h: 0.7, groove: true }], paint: [{ e: [-40, 8, 5, 5], c: [216, 116, 108], a: 0.6, soft: 0.9 }, { L: [[-52, -22], [-35, -14], [-16, -22]], w: 5, c: [150, 62, 60], a: 0.6, soft: 0.95 }] }));
  paintRelief(ctx, R);
  const rnd = seeded(81);
  // はだの 上の 白っぽい 細かい すじ
  for (const [x, y] of [[-41, 7], [-39, 10], [-29, 7], [-30, 10.6], [-36.6, 3], [-27, 11], [-43, 11]]) stroke(ctx, Array.from({ length: 5 }, (_, i) => [x - 2 + i * 1 + (rnd() - 0.5) * 0.7, y + (rnd() - 0.5) * 1.6]), 'rgba(246,206,198,0.5)', 0.24);
  // ふちの 白い 毛: はだの ふちに かぶさる（はりつけた リボンに 見せない）
  const P = once('geSkinP', () => dense(GE_SKIN, 9));
  const edge = (n, len, seed) => { const r = seeded(seed); return Array.from({ length: n }, () => { const [x, y] = P[Math.floor((0.05 + r() * 0.86) * P.length)]; const side = x < -35.4 ? -1 : 1; const low = y > 9; const a = low ? 1.57 + (r() - 0.5) * 0.7 : side < 0 ? 2.5 + (r() - 0.5) * 0.6 : 0.64 + (r() - 0.5) * 0.6; return [x - Math.cos(a) * 0.9, y - Math.sin(a) * 0.9, a, len * (0.5 + r() * 0.8), 0.4, (r() - 0.5)]; }); };
  locks(ctx, edge(420, 4, 82), 'rgba(222,216,210,0.75)');
  locks(ctx, edge(160, 3.4, 83), 'rgba(120,108,102,0.5)');
}
function geFace(ctx, skull) {
  within(ctx, once('geFaceP', () => dense(GE_FACE)), () => {
    drawHairs(ctx, once('geFaceH', () => hairs(skull, 1500, 84, flowOf([[-36, -22, 1.8], [-20, -40, 1.2], [-28, -62, -1.4], [-36, -34, 1.9]]), { len: 1.2, light: 0.5, dark: 0.4, where: (x, y) => (y > -28 || y < -60 || x > -24 ? 1 : 0) })), 0.14, 0.5);
    // 目の 下から はなへ ながれる しわ: うねの 光と みぞ
    for (const [L, w] of [[[[-29.6, -51.4], [-31.4, -47.4], [-34.6, -43.2]], 0.5], [[[-27, -51.2], [-29.4, -46.4], [-33.2, -41.8]], 0.6], [[[-23.4, -50.8], [-26.6, -45], [-31.8, -40.2]], 0.5]]) stroke(ctx, L, 'rgba(176,160,158,0.12)', w);
    for (const [L, w] of [[[[-28.4, -51], [-30.4, -46.8], [-33.8, -42.4]], 0.34], [[[-25.2, -50.6], [-27.8, -45.8], [-32.4, -41]], 0.4], [[[-21.4, -50], [-24.8, -44.2], [-31, -39.4]], 0.34], [[[-23.6, -46.4], [-26.4, -43], [-30, -40.6]], 0.24]]) stroke(ctx, L, 'rgba(10,7,8,0.32)', w);
    stroke(ctx, [[-44.2, -31.1], [-39, -31.9], [-33, -31.6], [-27.6, -30.5]], 'rgba(8,6,7,0.85)', 0.5);
    stroke(ctx, [[-43, -30.2], [-38.6, -30.9], [-33, -30.6], [-29, -29.9]], 'rgba(190,176,172,0.3)', 0.4);
  });
  // あごと のどの くろい 毛（赤い はだの 上に かかる）
  const rc = seeded(87);
  locks(ctx, Array.from({ length: 150 }, () => { const t = rc(); return [mix(-41, -17, t), -17.4 + Math.sin(t * PI) * 2.2 - (t > 0.6 ? (t - 0.6) * 13 : 0), 1.9 - t * 0.9 + (rc() - 0.5) * 0.5, 2 + rc() * 3 + t * 3, 0.5, rc() - 0.5]; }), 'rgba(34,27,26,0.85)');
  // はなの あな: はなさきから うしろへ 下がって いる（ゲラダの とくちょう）
  shape(ctx, [[-38.8, -42], [-37.8, -43.8], [-36, -43.9], [-35, -42.6], [-36, -41.4], [-37.8, -41.2]], '#0a0707', 'rgba(150,110,104,0.5)', 0.3);
  shape(ctx, [[-42.4, -41.8], [-41.8, -43], [-40.6, -43.2], [-40.1, -42.2], [-40.9, -41.3]], '#0a0707', 'rgba(150,110,104,0.4)', 0.25);
  for (const [x, y, r, t, f] of [[-25.6, -55.4, 1.5, 0.06, 1], [-35.4, -54.6, 1.15, -0.06, -1]]) {
    beastEye(ctx, x, y, r, t, { iris: '#b06628', flip: f, open: 0.6, under: 'rgba(120,70,46,0.6)' });
    stroke(ctx, [[x - f * r * 1.9, y + r * 0.2], [x - f * r * 0.5, y - r * 1.15], [x + f * r * 1.1, y - r * 1.25], [x + f * r * 2.1, y - r * 0.3]], 'rgba(14,10,10,0.8)', r * 0.4);
  }
  // 顔の まわりの 毛: 顔の ふちの 内がわから 外へ（お面に 見せない）
  drawShag(ctx, once('geRim', () => { const r = seeded(86); const P = dense(GE_FACE, 6); return shag(85, Array.from({ length: 130 }, () => {
    const k = Math.floor(r() * 62);
    const [x, y] = P[k];
    const top = y < -58;
    if (!top && y > -24) return null; // あごの 下は あける
    return [x + (x > -30 ? -0.6 : 0.6), y + (top ? 0.4 : 0), GE_MANEFLOW(x + (x > -30 ? 5 : -5), y) + (r() - 0.5) * 0.3, top ? 9 : 12, x > -30 ? 0.14 : -0.1, 1, 1, top ? 0.1 : 0];
  }).filter(Boolean), GE_STRAW, { each: 7, w: 0.28, layers: 2, to: 0.85 }); }));
}

export const SPECIES = { proboscisMonkey, gelada };
// 見分けポイントの ばしょ（文字の じゅんばんと 同じ）。3つめは ふだを 出す むき（1 ＝ 右、-1 ＝ 左）
export const MARK_POINTS = {
  proboscisMonkey: [[-31, -60, -1], [29, -38, 1], [-14, 2, -1], [11.6, 72, 1]],
  gelada: [[-35, 8, -1], [36, 12, 1], [-41, -35, -1], [84, 75, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
