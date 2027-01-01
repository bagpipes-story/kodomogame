// catalog/animal23.js — どうぶつの ずかん画: カバ・クロサイ（v0.61.0 で 写真と くらべて はじめから 描きなおし）
// 2ひきとも 毛の ない 大きな けもの。絵の いのちは かさなりでは なく、ひふの 大きな ひだ・骨の こぶ・やわらかい 光（こまかい ひびを からだ じゅうに 入れると かわいた どろに 見える）
// - 写真で かたの 高さ・どう・あたま・あし・つのの 比を はかってから 形を 決めた（数は 種類ごとの コメント）。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（むきも しせいも 自分で 決めた）
// - からだを ねんどの ように ふくらませて から 光を あてる（relief）。この 部品は animal21.js と 同じ もの
//   （むこうは 外から 使えない ように なって いるので、ここに 写した）

import {
  PI, ell, shape, stroke, disc, within, rgrad, lgrad, seeded, snake,
} from '../draw.js';

// ---------- 部品（2つの 種類で 使う。animal21.js から 写した ねんどの 部品） ----------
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
        const v = Math.min(at, 0.9999) * (W.length - 1); // 線の さいごで 1つ 前の 太さに もどらない ように 1 より すこし 手前で とめる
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
// けものの 目: 黒い 玉の 上の 1/3 は、いつも うわまぶたに かくれて いる。まるごと 見せると ボタンを はりつけた ように 見え、にらんで いる 顔に なる。
//   まぶたの ふちの まるい かげ・前（左）へ よせた ひとみ・小さい 光 1つ だけで 作る。両はしは とがらせず、まゆも 引かない（人の 顔に なる）
function roundEye(ctx, x, y, r, { iris = '#3b2417', rim = '#20120f', lid = '#6b5a52', ring = null } = {}) {
  if (ring) { ctx.fillStyle = rgrad(ctx, x, y, r * 2.1, [ring, ring, ring.replace(/[\d.]+\)$/, '0)')]); disc(ctx, x, y, r * 2.1, ctx.fillStyle); } // まぶたの ふくらみ。まわりの ひふへ とける
  const ball = ell(x, y, r * 1.14, r * 1.02, 24, 0.12);
  const edge = (d) => [[x - r * 1.5, y + r * (0.12 + d)], [x - r * 0.8, y - r * (0.34 - d)], [x - r * 0.1, y - r * (0.5 - d)], [x + r * 0.7, y - r * (0.3 - d)], [x + r * 1.5, y + r * (0.22 + d)]];
  shape(ctx, ball, rim);
  within(ctx, ball, () => {
    disc(ctx, x - r * 0.06, y + r * 0.02, r * 0.95, rgrad(ctx, x + r * 0.1, y + r * 0.5, r * 1.1, [iris, iris, '#120a08']));
    disc(ctx, x - r * 0.16, y, r * 0.5, '#060404');
    for (const [w, a] of [[1.1, 0.25], [0.7, 0.35], [0.36, 0.5]]) stroke(ctx, edge(0.06), `rgba(8,4,4,${a})`, r * w); // まぶたの おとす かげ
    shape(ctx, [[x - r * 1.5, y - r * 1.6, 1], ...edge(0), [x + r * 1.5, y - r * 1.6, 1]], lid);
  });
  stroke(ctx, edge(0).slice(1, 4), 'rgba(16,9,9,0.55)', r * 0.13);
  stroke(ctx, [[x - r * 1.16, y - r * 0.3], [x - r * 0.75, y - r * 0.84], [x, y - r * 1.06], [x + r * 0.8, y - r * 0.8], [x + r * 1.2, y - r * 0.2]], 'rgba(20,11,11,0.3)', r * 0.16); // まぶたの おりめ
  stroke(ctx, [[x - r * 0.8, y + r * 0.84], [x, y + r * 1.1], [x + r * 0.86, y + r * 0.8]], 'rgba(238,214,200,0.22)', r * 0.16); // したまぶたの ぬれた ふち
  disc(ctx, x - r * 0.42, y - r * 0.12, r * 0.13, 'rgba(255,255,255,0.85)');
}

// ---------- はだかの ひふ（カバ・クロサイで 使う） ----------
// 大きい しわ: くらい 線の すぐ 下（光の あたる がわ）に うすい 線を そえて、へこみに 見せる。まんなかが 太く 両はしは きえる
function wrinkle(ctx, list, { dark = 'rgba(28,18,24,0.5)', light = 'rgba(236,216,210,0.22)', w = 0.6, fine = 4 } = {}) {
  for (const [d, c] of [[0.55, light], [0, dark]]) {
    ctx.beginPath();
    for (const L of list) {
      const P = dense(L, fine, false);
      const n = P.length - 1;
      const at = (i, s) => { const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(n, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const h = s * w * 0.5 * Math.sin((i / n) * PI) ** 0.7; return [P[i][0] + d * w * 0.9 - ((b[1] - a[1]) / l) * h, P[i][1] + d * w * 1.8 + ((b[0] - a[0]) / l) * h]; };
      for (let i = 0; i <= n; i++) ctx[i ? 'lineTo' : 'moveTo'](...at(i, 1));
      for (let i = n; i >= 0; i--) ctx.lineTo(...at(i, -1));
      ctx.closePath();
    }
    ctx.fillStyle = c;
    ctx.fill();
  }
}
// 細かい しわの たば: 線 A から 線 B まで すこしずつ うつる 線を、とぎれとぎれに 引く。
//   しわは ひふの おれる ところ（くび・わき・ひざ・はなづら）にだけ 集める。からだ じゅうに 入れると かわいた どろに 見える
const creases = (seed, list) => { const rnd = seeded(seed); return list.flatMap(([A, B, n]) => Array.from({ length: n }, (_, q) => {
  const [t, a, l] = [(q + 0.5 + (rnd() - 0.5) * 0.7) / n, rnd() * 0.5, 0.35 + rnd() * 0.45];
  const P = A.map(([x, y], i) => [mix(x, B[i][0], t), mix(y, B[i][1], t)]);
  const at = (s) => { const v = clamp(s, 0, 0.999) * (P.length - 1); const k = Math.floor(v); return [mix(P[k][0], P[k + 1][0], v - k) + (rnd() - 0.5) * 0.5, mix(P[k][1], P[k + 1][1], v - k) + (rnd() - 0.5) * 0.5]; };
  return [at(a), at(a + l * 0.33), at(a + l * 0.67), at(Math.min(1, a + l))];
})); };
// ふぞろいな しみ・どろの かけら: [x, y, よこの ひろがり, たての ひろがり, 数, 大きさ, かたむき] の まわりに ちらす。まんなかほど 多い
const flecks = (seed, list, flat = 0.6) => { const rnd = seeded(seed); return list.flatMap(([x, y, w, h, n, size, rot = 0]) => Array.from({ length: n }, () => {
  const [a, d, r] = [rnd() * 6.3, rnd() ** 0.7, size * (0.25 + rnd() ** 2.4 * 0.95)];
  const [u, v] = [Math.cos(a) * d * w, Math.sin(a) * d * h];
  const [c, s] = [Math.cos(rot), Math.sin(rot)];
  return [x + u * c - v * s, y + u * s + v * c, r * (0.7 + rnd() * 0.7), r * flat * (0.6 + rnd() * 0.6), rot + (rnd() - 0.5) * 0.9];
})); };
// ふちの ちぎれた かけら（カバの くろい ぶち・サイの かわいた どろ）: まるい 点や すける 円を ならべると こけや あわに 見えるので、
//   でこぼこの 多角形を 1まいずつ 不とうめいに 近い 色で おく。[x, y, よこ, たて, かたむき, でこぼこの 強さ]
const torn = (seed, list) => { const rnd = seeded(seed); return list.map(([x, y, rx, ry, rot = 0, rough = 0.4]) => {
  const n = Math.round(clamp(7 + Math.max(rx, ry) * 5, 7, 64));
  const [c, s, p, q] = [Math.cos(rot), Math.sin(rot), rnd() * 6.3, rnd() * 6.3];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * PI * 2;
    const k = 1 + rough * (0.5 * Math.sin(a * 3 + p) + 0.4 * Math.sin(a * 5 + q) + (rnd() - 0.5) * 1.1);
    const [u, v] = [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
    return [x + u * c - v * s, y + u * s + v * c];
  });
}); };
function chips(ctx, list, color, [dx, dy] = [0, 0]) {
  ctx.beginPath();
  for (const P of list) { P.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); ctx.closePath(); }
  ctx.fillStyle = color;
  ctx.fill();
}
// ひろい ところの うすい むら: 平らな 1色の ままだと ゴムの おもちゃに 見えるので、こい ところと うすい ところを ほんの すこし まぜる
const mottle = (seed, n, [x0, y0, x1, y1], dark, pale) => { const rnd = seeded(seed); return Array.from({ length: n }, () => ({ e: [mix(x0, x1, rnd()), mix(y0, y1, rnd()), 3 + rnd() * 6, 2 + rnd() * 4, rnd() * 3], c: rnd() < 0.55 ? dark : pale, a: 0.1 + rnd() * 0.16, soft: 0.8 })); };
function dabs(ctx, list, color, R) {
  ctx.beginPath();
  for (const [x, y, rx, ry, a] of list) { if (R && !R.deep(x, y)) continue; ctx.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); ctx.ellipse(x, y, rx, ry, a, 0, PI * 2); }
  ctx.fillStyle = color;
  ctx.fill();
}
// けあな: とても うすい 点と みじかい すじ。近くで 見た ときに だけ ざらつきが 分かる くらいに おさえる
function pores(ctx, key, R, n, seed, skip = null) {
  const list = once(key, () => { const rnd = seeded(seed); const [x0, y0, x1, y1] = R.area; const out = [[], []]; for (let q = 0; q < n; q++) { const [x, y] = [mix(x0, x1, rnd()), mix(y0, y1, rnd())]; if (R.deep(x, y) && !(skip && skip(x, y))) out[q % 2].push([x, y, (rnd() - 0.5) * 2.4, 0.1 + rnd() * 0.26]); } return out; });
  [['rgba(30,20,24,0.12)', 0.22], ['rgba(244,232,222,0.07)', 0.24]].forEach(([c, w], q) => {
    ctx.beginPath();
    for (const [x, y, a, l] of list[q]) { ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  });
}
// ゆびの つめ [x, y, はばの 半分, 高さ, かたむき]: 下は じめんで 平ら、上は ひふに うまる。ぜんぶを 線で かこむと 石を はりつけた ように 見えるので、上の ふちだけ うすい かげに する
function toeNails(ctx, list, tones, edge, foot) { // foot ＝ 足の りんかく（つめの かどを 足から はみ出させない）
  ctx.save();
  ctx.beginPath();
  foot.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  ctx.clip();
  for (const [x, y, w, h, lean = 0] of list) {
    const top = [[x - w * 0.98 + lean * 0.3, y - h * 0.46], [x - w * 0.66 + lean * 0.8, y - h * 0.88], [x + lean, y - h], [x + w * 0.66 + lean * 0.8, y - h * 0.88], [x + w * 0.98 + lean * 0.3, y - h * 0.46]];
    shape(ctx, [[x - w * 0.86, y - h * 0.04, 1], ...top, [x + w * 0.86, y - h * 0.04, 1], [x, y + h * 0.03]], lgrad(ctx, x - w * 0.5 + lean, y - h, x + w * 0.5, y, tones));
    stroke(ctx, top, edge, 0.34);
    stroke(ctx, top.slice(1, 4).map(([u, v]) => [u + 0.1, v + 0.6]), 'rgba(255,246,232,0.14)', 0.5);
  }
  ctx.restore();
}

// ---------- カバ ----------
// 写真（りくに 立つ 母おや 1まい・口を あけた ところ 3まい・水から 出た 顔 3まい）で はかった 比 → この 絵:
//   せなか〜足うら 1 に たいして、おなかの 下の すきま 0.16 → 0.18（おなかは まんなかが いちばん ひくい）、あしの 太さ 0.16 → 0.19、
//   足の はば 0.2 → 0.23、口の ひらき（上くちびる〜あご）0.76 → 0.74。目〜あごを 1 と すると みみ 0.12 → 0.15、下の きば 0.19〜0.25 → 0.28（大きな オス）、
//   上あごの さきの あつみは 目〜はなさきの 0.33〜0.4 → 0.4（はれた はこの ように 太く、くちびるが たれる）。目の 前の くびれは その 0.75 → 0.85（細く すると はなが くきの 上の こぶに 見える）。
// しせい: なわばりを まもる ときの「おおあくび」を ななめ 前から。下あごの 前は はばが あるので、手前の かどと むこうの かどに 大きな きば、あいだに 切歯が 2本 ならぶ。
//   口の 中は 赤い 板に しない: うねの ある 上あご → のど → むこうの ほおの まく → した の 順に おくゆきを つける。
//   口の 前は 白い まま に して、影でも 大きな 口と きばが 見える ように した。
const HIP_LIP = [
  // 上くちびるの 下の ふち（むこうの かど → てまえの きばに かぶさる ふくらみ）→ ほおの ふち → 口の はし → 下くちびる（てまえの かど → むこうの かど）
  [-102, -61.6], [-97, -59.4], [-89.8, -61], [-83, -60.4], [-78.4, -56.2], [-74, -51.8], [-69, -49.8], [-64.8, -47], [-61.4, -41], [-59, -33], [-57.4, -24], [-57.6, -16], [-60, -10], [-65, -6], [-71.6, -3], [-78.6, -1.6], [-85.6, -2.8], [-92.4, -5.4], [-97, -8.8], [-99.6, -11.4],
];
const HIP_BODY = [
  // うなじ → 目の こぶ → はなすじ → はれた はなづら
  [-31, -50.4], [-36.4, -53], [-40.4, -56.4], [-43, -60.6], [-47, -63.2], [-51.6, -62.8], [-55, -61], [-57.6, -62], [-59.6, -65.4], [-61.6, -71], [-64.8, -76.8], [-69.6, -81], [-75.4, -83], [-81, -82.8], [-88, -83.2], [-95.4, -80.2], [-100.6, -74.4], [-103, -67.6],
  ...HIP_LIP,
  // 下あご（前は ひらたく 広い。くちびるが ぶあつい）
  [-101.8, -9], [-102, -2.6], [-99.6, 4.4], [-94, 9.8], [-85, 13.2], [-74, 15], [-64, 16], [-54, 15.8],
  [-47, 17.4], [-42.6, 22.6],
  // まえあし（てまえ）: ひじ → ひざの くびれ → ひろがる ゆび
  [-40.4, 30], [-39.8, 38], [-40.4, 45], [-41.8, 50.5], [-43.8, 55], [-45.6, 58.6], [-45.2, 61.8], [-43, 63], [-40.6, 62.6], [-39.5, 60, 1], [-38.4, 62.8], [-35.6, 63.7], [-32.8, 63], [-31.7, 60.2, 1], [-30.6, 62.8], [-28.2, 63.5], [-25.8, 62.7], [-24.8, 60, 1], [-23.8, 62.3], [-21.8, 62.2], [-20.4, 59.4], [-20, 52.6], [-19.4, 45], [-16, 39.6],
  // おなか（まんなかが いちばん たれる）
  [-7, 39.4], [6, 42.4], [20, 44], [34, 42.8], [46, 39],
  // うしろあし（てまえ）
  [53.4, 38], [58.2, 41], [59.4, 46], [57.8, 51], [55, 55.2], [53, 58.8], [53.2, 61.8], [55.4, 63], [57.8, 62.6], [58.9, 60, 1], [60, 62.8], [62.8, 63.7], [65.6, 63], [66.7, 60.2, 1], [67.8, 62.8], [70.2, 63.5], [72.6, 62.7], [73.6, 60, 1], [74.6, 62.3], [76.6, 62.2], [78, 59.4], [78.6, 52.6], [81, 45.4], [85, 37.6], [89.8, 26], [93.8, 11], [95, -6], [92, -20.6],
  // しり → せなか → かた
  [84, -32.4], [70, -39.6], [54, -44], [37, -45], [21, -43.6], [8, -41.4], [-4, -40.8], [-14, -42.6], [-23, -46],
];
// 口の 中: 上あご（はぐき・うね）→ むこうの ほおの まく → 下あごの 中。てまえの くちびるの 下に かくれる ところまで 広げて おく
const HIP_IN = [[-98, -68], [-97.6, -62], [-95.6, -56.4], [-90, -51.6], [-84, -45.6], [-80, -37.6], [-78.6, -29], [-80.8, -21.4], [-87, -17.4], [-93.6, -16.6], [-98.4, -14.8], [-100.4, -10.6], [-99, -5], [-90, 2], [-70, 3], [-54, -4], [-51, -24], [-56, -44], [-66, -60], [-82, -72]];
const HIP_MOUTH = () => relief({
  base: HIP_IN, step: 0.9, row: 0.4, tol: 2.2, color: [206, 146, 139], contrast: 0.72, ao: 0.12,
  cool: [0.92, 0.84, 0.88],
  relief: [
    // 上の はぐき（前は ぶあつい）と、よこの うね
    { e: [-89, -57.4, 10, 4.6, 0.24], h: 4 }, { e: [-77, -52, 5, 4, 0.7], h: 2.4 },
    ...Array.from({ length: 8 }, (_, q) => { const t = q / 7; const [x, y] = [mix(-82, -69, t), mix(-49.6, -29, t)]; return { L: [[x - 6 + t * 2, y + 4 - t], [x - 1, y - 0.6], [x + 6, y - 4 + t * 2]], w: 0.9, h: 0.9, groove: true }; }),
    // ほおの まく: たてに のびる ひだ
    { L: [[-65, -45], [-62, -33], [-61.6, -20], [-65, -9]], w: 1.6, h: 1.8, groove: true },
    { L: [[-79.6, -40], [-75.6, -30], [-76, -21.6], [-82, -14]], w: 1.6, h: 1.6, groove: true },
    { L: [[-76.6, -38], [-72.6, -28], [-73, -18]], w: 1.4, h: 1.2, groove: true },
    { e: [-68, -28, 4.2, 10, 0.06], h: -4 }, // のど
    { e: [-91, -11, 8, 4, 0.5], h: 2.4 }, // 下の はぐき
  ],
  paint: [
    { L: [[-76, -46], [-70.4, -37], [-68, -27]], w: [3, 5, 7], c: [150, 74, 76], a: 0.5, soft: 0.95 },
    { e: [-68, -26, 5.4, 12, 0.05], c: [84, 28, 34], a: 0.92, soft: 0.85 },
    { e: [-89, -57.6, 10, 4, 0.24], c: [224, 170, 162], a: 0.55, soft: 0.8 },
    { L: [[-95.4, -63.4], [-89, -63.2], [-82, -61], [-76, -54.6], [-69, -51]], w: 3, c: [104, 54, 58], a: 0.6, soft: 0.95 }, // くちびるの かげ
    { L: [[-62.6, -46], [-59.6, -34], [-58, -20], [-61, -8]], w: 2.6, c: [232, 186, 174], a: 0.7, soft: 0.9 }, // てまえの ほおの うすい まく
    { L: [[-96, -13], [-88, -6], [-78, -3.4], [-66, -7]], w: 2.4, c: [134, 70, 72], a: 0.5, soft: 0.95 },
  ],
});
// みみ: とても 小さい。みじかい くきの 上に おれた うつわが のり、うしろへ かたむく
const HIP_EAR = [[-35.4, -44], [-34, -49.6], [-34.4, -53], [-33.6, -56.6], [-30.8, -59], [-27.6, -58], [-25.6, -54.8], [-25.4, -51.2], [-25.4, -47.6], [-22.6, -42.6]];
const HIP_COAT = () => relief({
  base: HIP_BODY, step: 1.5, row: 0.5, tol: 2, color: [121, 106, 112], cool: [0.92, 0.89, 0.99], warm: [1.05, 1, 0.97], contrast: 0.78,
  over: [{ pts: [[77, -34.6], [84.4, -32], [91, -26.3], [96.8, -18.8], [100, -9.4], [101.2, -1], [99.8, 3.6], [96.6, 2.6], [93.6, -5], [89, -12], [80, -20]], root: [84, -27, 97, -11], lift: 1.5, sink: 0.1, out: 1 }, // しっぽ: しりの ひふから つづく ひらたい へら
    { pts: HIP_EAR, root: [-28.6, -46, -29.4, -52], lift: 2, sink: 0.1, out: 1 }], // みみも ひふから つづける（あとから のせると つぎめが 見える）
  relief: [
    // ほおの 大きな かたまり（口を とじる 筋肉。カバの 顔の うしろ半分）: うしろの ふちだけ もり上げ、くびへ かげを おとす
    { L: [[-31, -42], [-25.6, -28], [-23, -13], [-25, 1], [-31, 11], [-42, 18], [-56, 20]], w: 17, h: 6, step: 5, side: 1 }, { e: [-36, 0, 10, 12, 0.2], h: 3 },
    { e: [-41, -8, 11, 20, 0.05], h: 3.4 }, { e: [-41, -36, 7, 9], h: -1.6 },
    // くびの ひだ（ひろい もの 2本だけ）
    { L: [[-20, -44], [-11, -31], [-8, -14], [-11, 5]], w: 10, h: 1.8, step: 4, side: 1 },
    { L: [[-31, 15], [-24, 22], [-16, 23]], w: 2.6, h: 1.6, groove: true },
    // 目の こぶ・はなの こぶ・くちびるの ふくらみ
    { e: [-49, -57.6, 6, 5], h: 4.2 }, { L: [[-56.6, -57], [-61, -62], [-66, -70]], w: 6, h: 1.6, step: 5, side: 1 }, { e: [-75, -78.8, 5, 3.4, 0.5], h: 2.8 }, { e: [-90.6, -73, 8, 7], h: 3.6 },
    { e: [-71.4, -57.6, 5.4, 8, -0.5], h: 4 }, { L: [[-101, -67.4], [-96, -65], [-89, -65.8], [-82, -64.4], [-76.4, -59.8], [-71, -55]], w: 3.4, h: 2.4, groove: false, step: 1.4, side: 1 }, { e: [-84, -70, 5, 5], h: -1.2 },
    { L: [[-97, -4], [-90, 1.6], [-80, 5.4], [-70, 5.6]], w: 5, h: 2.4 }, { e: [-90, 4, 9, 5, 0.4], h: 2.4 }, { L: [[-64, 4], [-57, 8], [-50, 8.6]], w: 2, h: 1.4, groove: true },
    // かた・ひじ・もも（かたまりとして もり上げる）
    { e: [-12, 0, 14, 24, 0.1], h: 4 }, { e: [-29, 27, 10, 11, 0.1], h: 2.6 },
    { L: [[-18, 40], [-7, 28], [-1, 12], [-2, -8]], w: 15, h: 3, step: 5, side: 1 },
    { L: [[58, 44], [50, 30], [47, 12], [51, -8], [62, -24]], w: 18, h: 4.6, step: 7, side: -1 }, { L: [[56, 41], [51, 33], [48.6, 24]], w: 2, h: 1.2, groove: true },
    { e: [75, -2, 15, 24, 0.1], h: 4 }, { e: [70, 32, 10, 11], h: 2 },
    // ひふの 下の 骨と あつい しぼう: 大きく ゆるい ふち だけで 出す（つるつるの ままだと ゴムの おもちゃに 見える）
    { L: [[-3, -37], [4, -25], [4, -9], [-3, 4]], w: 9, h: 1.7, step: 4, side: 1 }, { L: [[-20, 2], [-14, 14], [-15, 27], [-19, 36]], w: 7, h: 1.5, step: 3.5, side: 1 },
    { L: [[-25, -44], [-17, -33], [-15, -17], [-19, 2]], w: 5, h: 1.3, step: 2.6, side: 1 },
    { L: [[54, -40], [62, -30], [74, -25], [86, -22]], w: 8, h: 1.5, step: 4, side: -1 }, { L: [[90, 4], [82, 15], [70, 21], [60, 20]], w: 7, h: 1.4, step: 3.5, side: -1 },
    { L: [[8, 31], [24, 35], [42, 30]], w: 5, h: 1.3, step: 3, side: -1 }, { L: [[30, -30], [36, -12], [34, 10]], w: 9, h: 0.9, groove: true },
    // どう: たるの まるみ（いちばん はった ところは まんなかより すこし 下）
    { e: [23, 4, 28, 25], h: 7 }, { e: [22, 32, 24, 8], h: 2.4 },
    // ひざ・足くび
    { L: [[-40, 42], [-30, 45], [-20, 42]], w: 1.8, h: 1.2, groove: true }, { L: [[59.6, 46], [69, 49], [80, 46]], w: 1.8, h: 1.2, groove: true },
    // ゆび（4本。前が 大きく、かかとは まるい まま）
    ...[[-42.6, 58.6, 2.8], [-35.6, 59.4, 3.3], [-28.2, 59.4, 3], [-22.4, 59, 2.1], [56, 58.6, 2.8], [62.8, 59.4, 3.3], [70.2, 59.4, 3], [76, 59, 2.1]].map(([x, y, r]) => ({ e: [x, y, r, 4.6], h: 2.6 })),
    ...[[-39.5, 0.5], [-31.7, 0.2], [-24.8, -0.2], [58.9, 0.5], [66.7, 0.2], [73.6, -0.2]].map(([x, d]) => ({ L: [[x, 64], [x + d * 0.5, 59.6], [x + d, 56.6], [x + d * 2, 53]], w: 1.2, h: 2.4, groove: true, open: true })), // ゆびの あいだの われめ
  ],
  paint: [
    { L: [[-12, -38], [8, -36], [36, -40], [62, -39], [84, -28]], w: 13, c: [98, 88, 97], a: 0.75, soft: 0.95 },
    { e: [26, 2, 26, 18], c: [118, 103, 110], a: 0.5, soft: 0.95 },
    // ももいろ: おなか・ひだ・ほお・目の まわり・くちびるの うちがわ
    { L: [[-8, 38], [10, 41.6], [30, 41], [48, 36]], w: 7, c: [186, 134, 127], a: 0.7, soft: 0.95 },
    { e: [-39, -6, 14, 23, 0.05], c: [181, 131, 128], a: 0.72, soft: 0.9 }, { L: [[-22, -24], [-20, -10], [-22, 4], [-29, 15]], w: 4, c: [170, 116, 113], a: 0.45, soft: 0.95 },
    { e: [-26, 24, 10, 8], c: [180, 126, 120], a: 0.5, soft: 0.95 }, { e: [51, 28, 6, 11, 0.2], c: [184, 128, 122], a: 0.5, soft: 0.95 },
    { e: [-49, -57.6, 6.6, 5.6], c: [184, 130, 124], a: 0.6, soft: 0.8 }, { e: [-31, -49, 5, 4], c: [184, 128, 122], a: 0.45, soft: 0.95 },
    { L: [[-64, -44], [-60, -33], [-58.4, -18], [-61, -9]], w: 4.6, c: [206, 154, 146], a: 0.6, soft: 0.95 },
    { L: [[-68, -48.4], [-63.6, -44.6], [-60.4, -37], [-57.6, -25], [-57.2, -16], [-59.8, -9.4], [-65, -5.4], [-71, -2.4]], w: [1.2, 2, 2.6, 2.8, 2.8, 2.6, 2, 1.2], c: [212, 164, 155], a: 0.7, soft: 0.95 }, // 口の はしの まく: 上あごから 下あごまで とぎれない うすい ふち
    { L: [[-70, -72], [-82, -74], [-96, -70]], w: 10, c: [126, 113, 114], a: 0.85, soft: 0.8 }, { e: [-72, -58, 6, 7], c: [128, 112, 112], a: 0.75, soft: 0.8 }, // はなづらは はいいろ
    { L: [[-62, 9], [-80, 9], [-96, 1]], w: 8, c: [128, 113, 113], a: 0.8, soft: 0.85 },
    { L: [[-101.4, -64], [-96.4, -61.8], [-89.6, -63.2], [-82.4, -62.6], [-77, -58]], w: 1.5, c: [172, 156, 154], a: 0.75, soft: 0.9 }, { L: HIP_LIP.slice(13), w: 1.4, c: [176, 128, 124], a: 0.55, soft: 0.9 },
    { L: [[-31, 48], [-31, 62]], w: 12, c: [102, 88, 89], a: 0.5, soft: 0.9 }, { L: [[67, 48], [67, 62]], w: 12, c: [102, 88, 89], a: 0.5, soft: 0.9 },
    // ぬれた つや: 光の くる 上がわに 1つづきの ひろい 帯（小さな 光を ちらすと ゆきや プラスチックに 見える）
    { L: [[-8, -32], [14, -34], [38, -36], [60, -34], [78, -25]], w: 8, c: [176, 166, 180], a: 0.34, soft: 0.98 }, { e: [72, -18, 9, 15, 0.1], c: [168, 156, 168], a: 0.24, soft: 0.98 },
    ...mottle(47, 46, [-14, -40, 92, 36], [92, 78, 88], [150, 132, 138]), ...mottle(48, 12, [-98, -80, -68, -60], [100, 86, 90], [150, 136, 136]),
    { e: [-87, -76, 9, 3.6, -0.1], c: [176, 163, 166], a: 0.3, soft: 0.95 }, { e: [-37, -28, 5, 10, 0.1], c: [206, 170, 170], a: 0.25, soft: 0.95 },
  ],
});
const HIP_LEGS2 = () => relief({
  base: [[-66, 6, 1], [-64, 20], [-63.4, 32], [-64.4, 41], [-66, 47], [-68.4, 52], [-69.8, 55.6], [-69.4, 58.6], [-67.2, 59.4], [-65, 59], [-64.1, 56.6, 1], [-63, 59.2], [-60.4, 59.9], [-57.8, 59.2], [-56.9, 56.6, 1], [-56, 59], [-53.6, 59.6], [-51.2, 59], [-50.3, 56.8, 1], [-49.4, 58.7], [-47.6, 58.4], [-46.4, 55], [-46, 46], [-44, 38], [-41, 28], [-32, 6, 1],
    [22, 30, 1], [28, 38], [29.6, 44], [28.2, 49.6], [25.6, 53.6], [24.2, 56.4], [25, 58.8], [27.2, 59.4], [29.2, 58.9], [30.1, 56.6, 1], [31, 59.2], [33.6, 59.9], [36.2, 59.2], [37.1, 56.6, 1], [38, 59], [40.4, 59.6], [42.6, 59], [43.5, 56.8, 1], [44.4, 58.6], [46.2, 58], [47.2, 54], [47.8, 46], [52, 38], [56, 28, 1]],
  step: 1.5, row: 0.55, tol: 2.4, color: [112, 96, 101], dim: 0.8, contrast: 0.72,
  relief: [
    { L: [[-64, 38], [-54, 41], [-45, 38]], w: 1.7, h: 1.2, groove: true }, { L: [[29, 43], [38, 46], [48, 43]], w: 1.7, h: 1.1, groove: true },
    ...[[-67, 55.6], [-60.4, 56], [-53.6, 56], [-48, 55.6], [27, 55.6], [33.6, 56], [40.4, 56], [45.8, 55.6]].map(([x, y]) => ({ e: [x, y, 2.6, 4], h: 2.2 })),
    ...[-64.1, -56.9, -50.3, 30.1, 37.1, 43.5].map((x) => ({ L: [[x, 60], [x + 0.2, 56], [x + 0.6, 51.6]], w: 1.1, h: 1.8, groove: true, open: true })),
  ],
  paint: [{ L: [[-62, 8], [-46, 24]], w: 14, c: [52, 40, 46], a: 0.7, soft: 0.95 }, { L: [[24, 32], [54, 36]], w: 7, c: [52, 40, 46], a: 0.7, soft: 0.95 }],
});
// 歯・きば: 芯と 太さから。ねもとは 茶いろ、先は ぞうげの いろ。ながい みぞが すじに 見える
function hipTusk(ctx, spine, widths, tones, seed, root = 0.6) {
  const S = snake(spine, widths, 26);
  const [a, b] = [S.up[13], S.down[13]];
  shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], tones), 'rgba(58,34,18,0.5)', 0.24);
  within(ctx, S.outline, () => {
    const rnd = seeded(seed);
    const [p, q] = [S.c[0], S.c[25]];
    ctx.fillStyle = lgrad(ctx, p[0], p[1], q[0], q[1], [`rgba(70,34,24,${root})`, 'rgba(70,36,20,0.14)', 'rgba(70,36,20,0)', 'rgba(255,246,220,0.15)']);
    ctx.fillRect(Math.min(p[0], q[0]) - 12, Math.min(p[1], q[1]) - 12, Math.abs(p[0] - q[0]) + 24, Math.abs(p[1] - q[1]) + 24);
    for (const [t, c] of [[0.24, 'rgba(255,240,208,0.24)'], [0.36, 'rgba(84,50,26,0.22)'], [0.52, 'rgba(84,50,26,0.3)'], [0.7, 'rgba(60,34,18,0.32)'], [0.86, 'rgba(60,34,18,0.3)']]) {
      const [s, e] = [Math.floor(rnd() * 5), 18 + Math.floor(rnd() * 6)];
      stroke(ctx, S.up.slice(s, e).map(([x, y], i) => [mix(x, S.down[s + i][0], t), mix(y, S.down[s + i][1], t)]), c, 0.34);
    }
  });
}
const IVORY = ['#f4dfa9', '#dfb96f', '#a87738']; // 切歯: こい きいろ
const BROWN = ['#c49a64', '#8d6338', '#4f3320']; // 下の 大きな きば: 木の 皮の ような 茶いろ
function hipTeeth(ctx) {
  const gum = (x, y, r, a = 0.62) => { // はぐきが 根もとを つつむ（ふちは ぼかす）
    within(ctx, HIP_IN, () => {
      ctx.translate(x, y);
      ctx.scale(1, a);
      disc(ctx, 0, 0, r * 1.25, rgrad(ctx, 0, 0, r * 1.25, ['rgba(214,152,144,1)', 'rgba(212,150,142,0.85)', 'rgba(206,144,138,0)']));
    });
  };
  // 上: むこうの かど → 切歯 2本 → てまえの かど（はぐきから みじかく 出る）
  hipTusk(ctx, [[-95.4, -58.4], [-96.8, -54.8], [-97, -51.6]], [2.8, 2.8, 1.2], BROWN, 11);
  hipTusk(ctx, [[-90, -56], [-92, -52.6], [-93, -49.4]], [3, 3, 2.8, 1.2], IVORY, 12);
  hipTusk(ctx, [[-83.6, -53.4], [-85.4, -49.8], [-86, -46.2]], [3.2, 3.2, 3, 1.3], IVORY, 13);
  hipTusk(ctx, [[-74.6, -50.4], [-77, -46.4], [-77.6, -42]], [4.6, 4.8, 4.4, 1.9], IVORY, 14);
  gum(-95, -59.4, 2.6); gum(-89.6, -57.4, 3); gum(-83, -54.8, 3.2); gum(-74, -52, 4);
  // 下: むこうの かどの きば（外へ そる）→ 切歯 2本（前へ つき出る）→ てまえの かどの きば
  hipTusk(ctx, [[-94.6, -12.6], [-98, -18], [-98.6, -24.4], [-95.6, -30.4]], [5, 5, 4, 2.4, 0.5], BROWN, 15);
  gum(-94, -13, 4);
  hipTusk(ctx, [[-86, -13], [-92, -15.6], [-97.6, -18.4]], [3.8, 4, 3.8, 1.9], IVORY, 16);
  gum(-86, -12.8, 3.6);
  hipTusk(ctx, [[-81, -8.8], [-87.6, -11.2], [-94, -13.6]], [4.2, 4.4, 4.1, 2], IVORY, 17);
  gum(-81, -8.4, 4);
  hipTusk(ctx, [[-76.6, -1.4], [-80.4, -8.6], [-80.4, -16.6], [-76, -23.4]], [6.4, 6.4, 5.2, 3, 0.6], BROWN, 18);
  gum(-76.4, -3.2, 5);
}
// した: 下あごの おくに のる ひろい かたまり。まんなかの みぞと、ふちの かげで 口の そこから 浮かせる
function hipTongue(ctx) {
  const T = [[-58, -24], [-64, -25], [-70, -21.4], [-76, -17], [-80.6, -13.6], [-82, -11], [-79, -8], [-72, -5], [-63, -4], [-55, -8]];
  for (const w of [3.4, 2.2, 1.1]) stroke(ctx, T.slice(1, 9), 'rgba(92,30,40,0.16)', w);
  shape(ctx, T, lgrad(ctx, -76, -19, -68, -4, ['#d79a97', '#c38084', '#96525a']));
  within(ctx, T, () => {
    ctx.fillStyle = rgrad(ctx, -60, -21, 13, ['rgba(74,22,30,0.85)', 'rgba(84,28,36,0.4)', 'rgba(84,28,36,0)']);
    ctx.fillRect(-74, -35, 28, 28);
    for (let q = 0; q < 14; q++) stroke(ctx, [[-57, -28], [-57, -16], [-60, -9.4], [-66, -5], [-74, -2.4]], 'rgba(60,16,24,0.06)', 11.4 - q * 0.75); // ほおの まくの うらへ 入る ところは くらい（したが 顔の 外へ 出て 見えない ように）
    stroke(ctx, [[-62, -18.4], [-69, -14.8], [-76, -12], [-80, -11]], 'rgba(110,44,52,0.4)', 0.8);
  });
}
// ほおの くろい ぶち: 口の ふちに そって こく 多く、くびと 目へ むかって 小さく まばらに なる。ふちは はっきり させる（にじませると よごれに 見える）
const HIP_SPOTS = () => { const rnd = seeded(43); const list = [];
  for (let q = 0; q < 190; q++) {
    const [d, t] = [rnd() ** 1.5, rnd()];
    const x = -56.2 + d * 30 + Math.sin(t * PI) * 2.6;
    const r = (0.22 + rnd() ** 2.6 * 1.05) * (1 - d * 0.55);
    list.push([x, mix(-41, 6, t) + d * 6, r * 0.8, r * (1.1 + rnd() * 1.1), 0.2 + (rnd() - 0.5) * 0.7, 0.3]);
  }
  for (const [x, y, w, h, n] of [[-29, 25, 8, 12, 46], [-30, 42, 7, 8, 18]]) for (let q = 0; q < n; q++) { const r = 0.16 + rnd() ** 2.4 * 0.4; list.push([x + (rnd() - 0.5) * 2 * w, y + (rnd() - 0.5) * 2 * h, r, r * 0.9, rnd(), 0.25]); }
  return torn(44, list);
};
// 顔の こまかい ところ: みみ・あなの とじる はな・目の こぶ・くちびるの かたい ひげ
function hipFace(ctx, body) {
  shape(ctx, [[-31.6, -49.4], [-32.8, -52.8], [-32.2, -55.8], [-30.4, -57.2], [-28.2, -56], [-27.6, -53], [-29.2, -50]], lgrad(ctx, -32, -57, -28.6, -49.4, ['#b07a72', '#62393b', '#2e1a20']));
  wrinkle(ctx, [[[-33.6, -48.6], [-33.9, -53], [-33, -56.3], [-30.8, -58.3], [-28, -57.4], [-26.4, -55]]], { w: 0.7, dark: 'rgba(226,184,176,0.45)', light: 'rgba(60,34,38,0.2)' });
  wrinkle(ctx, [[[-27, -56.6], [-26, -54], [-26.2, -51], [-27.4, -47.6]]], { w: 0.8, dark: 'rgba(44,26,34,0.32)', light: 'rgba(236,216,210,0)' });
  const rnd = seeded(31);
  // はな: 上へ とび出した こぶに、ななめの 細い あな
  within(ctx, HIP_BODY, () => { // からだの 外に かげを 出さない
    ctx.fillStyle = rgrad(ctx, -73.4, -78.8, 4.6, ['rgba(40,26,30,0.32)', 'rgba(40,26,30,0.14)', 'rgba(40,26,30,0)']);
    ctx.fillRect(-79, -84, 12, 12);
  });
  shape(ctx, [[-76, -80.2], [-74, -80.2], [-71.8, -78.2], [-70.6, -75.4], [-72.4, -76.8], [-74.4, -78.8]], '#261619');
  wrinkle(ctx, [[[-77.4, -79.6], [-75.4, -77], [-72.6, -75]], [[-66.6, -73.4], [-67.4, -68], [-70.6, -62.6]], [[-60.4, -62], [-61.4, -57.4], [-63.8, -53]]], { w: 0.6, dark: 'rgba(40,24,30,0.4)' });
  // 目: 高い こぶの 上の まるい 目。まわりは ももいろで、しわが 輪に なる
  wrinkle(ctx, [[[-53.4, -56], [-51.6, -54], [-48.6, -53.5], [-45.8, -55]], [[-54, -53.6], [-51.2, -51.2], [-47.8, -51], [-44.8, -52.6]], [[-52.4, -59.2], [-50.6, -60.9], [-47.8, -60.9], [-46, -59.2]]], { w: 0.5, dark: 'rgba(74,34,38,0.5)' });
  ctx.fillStyle = rgrad(ctx, -49.6, -57.3, 3.8, ['rgba(70,30,32,0.5)', 'rgba(80,38,38,0.24)', 'rgba(80,38,38,0)']);
  ctx.fillRect(-54, -62.3, 10, 10);
  roundEye(ctx, -49.8, -57.2, 1.6, { iris: '#4a2b1c', rim: '#26130f', lid: '#9c7069', ring: 'rgba(164,112,106,0.6)' });
  // くちびるの ひげ: 短く かたい。根もとに 小さな くぼみ
  const pad = Array.from({ length: 40 }, () => { const t = rnd(); return rnd() < 0.66 ? [-97 + t * 26, -69 + (rnd() - 0.5) * 11 + t * t * 10, 2.3 - t * 0.9] : [-97 + t * 26, 3 + t * 5 + (rnd() - 0.5) * 6, 2.4 - t * 0.7]; }).filter(([x, y]) => body.deep(x, y));
  for (const [x, y] of pad) disc(ctx, x, y, 0.16, 'rgba(40,26,30,0.25)');
  ctx.beginPath();
  for (const [x, y, a] of pad) { const l = 1 + rnd() * 1.2; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
  ctx.strokeStyle = 'rgba(52,36,36,0.34)';
  ctx.lineWidth = 0.15;
  ctx.stroke();
}
function hipSkin(ctx, body) {
  within(ctx, HIP_BODY, () => {
    // 口の はしの まく: 上あごから 下あごまで とぎれない うすい ふち。ぬりの マスより 細いので、やわらかい 線を かさねて だんを 出さない
    for (let q = 0; q < 10; q++) stroke(ctx, [[-75, -47.6], [-67, -46], [-61.6, -40.6], [-58.5, -32.8], [-57, -24], [-57.2, -16], [-59.6, -9.6], [-64.8, -5.4], [-73, -4.4]], 'rgba(233,188,176,0.12)', 5.6 - q * 0.5);
    for (const [d, a] of [[0.9, 0.2], [1.9, 0.14], [3.1, 0.12]]) stroke(ctx, [[-61 + d, -40], [-58.5 + d, -32.4], [-57 + d, -24], [-57.2 + d, -16.4], [-59 + d, -10.6]], `rgba(146,82,82,${a})`, 0.3);
    // ほお・のど・まえあしの くろい しみ（ももいろの ひふに まだらに 出る。口の ふちに そって 多い）
    chips(ctx, once('hipSpot', HIP_SPOTS), 'rgba(58,40,48,0.62)');
    pores(ctx, 'hipPore', body, 9000, 49);
    wrinkle(ctx, once('hipFine', () => creases(41, [
      [[[-22, -40], [-14, -28], [-12, -10], [-16, 8]], [[-12, -40], [-5, -26], [-4, -10], [-8, 8]], 3],
      [[[-36, 17], [-30, 20], [-22, 19]], [[-38, 26], [-30, 30], [-20, 28]], 6],
      [[[-39, 38], [-30, 41], [-20, 38]], [[-40, 48], [-30, 51], [-20, 48]], 7], [[[60, 43], [69, 46], [81, 42]], [[59, 52], [68, 54], [79, 52]], 7],
      [[[50, 36], [46, 24], [46, 8]], [[58, 36], [54, 24], [53, 10]], 6], [[[84, 20], [78, 23], [70, 22]], [[80, 36], [74, 38], [66, 36]], 6],
      [[[-95, -4], [-88, 1], [-78, 3]], [[-96, 1], [-88, 7], [-77, 9]], 5],
    ])), { w: 0.28, fine: 2, dark: 'rgba(44,28,36,0.24)', light: 'rgba(236,216,214,0.1)' });
    wrinkle(ctx, [[[-37, 42], [-30, 44.6], [-21, 42]], [[61, 46], [69, 48.8], [79, 46]], [[-15, 37], [-8, 28], [-4, 16]], [[53, 37], [48, 24], [47.4, 10]]], { w: 0.7, dark: 'rgba(40,24,32,0.26)', light: 'rgba(236,216,210,0.1)' });
  });
}
const HIP_NAIL = ['#a08c88', '#a89890', '#7d6c68'];
const HIP_NAIL2 = ['#85766f', '#6b5d59', '#52464a'];
export const hippo = {
  group: 'hippo', level: 1, similar: ['rhino', 'tapir', 'capybara'],
  box: [-106, -87, 105, 67],
  draw(ctx) {
    const body = once('hip', HIP_COAT);
    const legs = once('hipLegs2', HIP_LEGS2);
    const mouth = once('hipMouth', HIP_MOUTH);
    shape(ctx, ell(8, 61.8, 84, 3.4, 40), 'rgba(70,58,54,0.15)');
    paintRelief(ctx, legs);
    toeNails(ctx, [[-67.6, 59.2, 1.6, 2.6], [-60.5, 59.7, 2, 2.9], [-53.7, 59.5, 1.8, 2.6], [-48.1, 58.8, 1.2, 2.2], [26.7, 59.2, 1.6, 2.6], [33.5, 59.7, 2, 2.9], [40.3, 59.5, 1.8, 2.6], [45.7, 58.3, 1.2, 2.2]], HIP_NAIL2, 'rgba(40,28,32,0.5)', legs.forms[0]);
    locks(ctx, Array.from({ length: 15 }, (_, q) => [97 + q * 0.3, 2.6 - Math.abs(q - 7) * 0.1, 1.9 - q * 0.05, 2 + ((q * 5) % 4) * 0.7, 0.4, 0.3]), '#33262b'); // しっぽの 先の かたい 毛
    paintRelief(ctx, mouth);
    hipTongue(ctx);
    hipTeeth(ctx);
    paintRelief(ctx, body);
    toeNails(ctx, [[-43.4, 62.8, 1.7, 3], [-35.8, 63.5, 2.2, 3.4], [-28.4, 63.3, 1.9, 3.1], [-22.4, 62.3, 1.3, 2.5], [55, 62.8, 1.7, 3], [62.6, 63.5, 2.2, 3.4], [70, 63.3, 1.9, 3.1], [76, 62.3, 1.3, 2.5]], HIP_NAIL, 'rgba(48,32,36,0.4)', body.forms[0]);
    hipSkin(ctx, body);
    hipFace(ctx, body);
  },
};

// ---------- クロサイ ----------
// 写真（よこ・ななめ前・かけあし 6まい）で はかった 比 → この 絵:
//   かた〜足うら 1 に たいして、むね〜しり 1.35〜1.4（ま横）→ 1.3（すこし ななめ）、かた〜おなか 0.74 → 0.72、おなかの 下の すきま 0.26 → 0.28、
//   あたま（みみの つけね〜くちびる）0.46（ななめ）〜0.52（ま横）→ 0.55、ほおの 深さ 0.33〜0.39 → 0.34、はなさきの 深さ 0.2 → 0.2（前へ ほそる くさび形）、
//   まえの つのは くちびる〜みみの つけねの 0.66 → 0.63、うしろの つのは その 半分すこし、みみ 0.18 → 0.19、足くび 0.13〜0.14 → 0.13、足の はば 0.16〜0.17 → 0.17。
// シロサイとの ちがいが 絵の いのち: あたまを 高く もつ・上くちびるが やわらかく とがる・かたの あとで せなかが くぼむ。
// しせい: むこうの まえあしを 上げ、しっぽを 立てて こちらを うかがう（いまにも つっこんで くる とき）。4本 そろえて 立たせると たるに ぼうの 絵に なる。
const RHI_BODY = [
  // うなじ（あたまの 中まで のばす。ふちが くびの つけねに 来ると、そこに くらい すじが 出る） → かたの もり上がり → くぼむ せなか → こし → しり
  [-54, -39.6], [-46, -40.8], [-35, -42.6], [-23, -47.6], [-10, -49.8], [3, -48.2], [16, -43.2], [30, -38.8], [45, -37.4], [58, -39.2], [70, -41.4], [80.6, -38.8], [88.6, -30.4], [93.6, -17.6], [95, -4], [92.6, 9],
  // うしろあし（てまえ）: とび節は うしろへ 出る
  [91, 18], [94, 26.6], [98, 33], [96.8, 38.6], [92.8, 44.2], [90.6, 49.4], [90.8, 54], [92.2, 57.6], [92.2, 60.6], [90, 62.2], [87.6, 61.9], [86.6, 60.7, 1], [85.6, 62], [82.6, 62.9], [79.4, 62.2], [78.3, 60.7, 1], [77.2, 61.8], [74.8, 61.6], [72.9, 59.6], [73.4, 56.4], [75.7, 52], [76.3, 46.4], [75, 38.6], [69.6, 30], [62.4, 23],
  [56, 21],
  // おなか
  [47, 25.6], [33, 30], [18, 31.8], [6, 31], [-1, 30],
  // まえあし（てまえ・からだを ささえる）
  [-3.6, 35], [-5.6, 41], [-6.8, 47], [-6.4, 52], [-4.6, 56.4], [-4.1, 60.4], [-6.2, 62.7], [-9.2, 62.3], [-10.2, 61.2, 1], [-11.2, 62.6], [-14.2, 63.5], [-17.4, 62.8], [-18.5, 61.2, 1], [-19.6, 62.4], [-22, 62.2], [-23.8, 60.2], [-23.3, 57], [-21.7, 52.6], [-21.3, 47], [-22.4, 41], [-24.2, 34], [-28, 25.4], [-34, 17.6],
  // むね → のど
  [-42, 10.6], [-48, 2], [-54, -9], [-58, -23],
];
// あたま: ひたいから くちびるへ ほそる くさび。うしろは くびの 中まで 入れて、さかい目を とかす
// あたまは 1まわり 大きい ますめで 決めて、くびの つけねを もとに ちぢめて のせる（あたまが 大きいと 赤ちゃんの 体つきに 見える）
const RHI_K = 0.92;
const hd = (pts) => pts.map(([x, y, ...c]) => [-40 + (x + 40) * RHI_K, -18 + (y + 18) * RHI_K, ...c]);
const hdAll = (list) => list.map((b) => (b.L ? { ...b, L: hd(b.L) } : { ...b, e: [...hd([b.e])[0].slice(0, 2), b.e[2] * RHI_K, b.e[3] * RHI_K, b.e[4] ?? 0] }));
const RHI_HEAD0 = [
  [-40, -41], [-48, -43.6], [-55.6, -42.4], [-62, -38.8], [-68, -34.8], [-74.6, -31.4], [-81, -28.8], [-87.6, -25.4], [-93, -20.4], [-96.6, -14.6], [-98.8, -9], [-100, -4.4], [-99.4, -1.8], [-96.6, -1.6], [-93.8, -2.8], [-92.4, -0.6], [-88.6, 1.6], [-82, 2.4], [-73, 2.6], [-64, 2], [-56, -0.4], [-48.6, -4.6], [-40, -8], [-31, -12], [-27, -24], [-31, -36],
];
const RHI_HEAD = hd(RHI_HEAD0);
// みみ: 頭の うしろの よこから 太く 生え、ラッパの ように ひらく。じくの むき（t＝つけね 0〜さき 1、o＝前へ − うしろへ +）で 形を 決める。
//   てまえは くびに 半分 かさなって うしろへ 20度、むこうは 頭の てっぺんに つけねが かくれて 前へ 28度（同じ 形を 2つ 立てると キリンの つのに 見える）
const earAt = (x, y, tilt, len) => { const [s, c] = [Math.sin(tilt), Math.cos(tilt)]; return (list) => list.map(([t, o]) => [x + s * len * t + c * o, y - c * len * t + s * o]); };
const ear1 = earAt(-41.4, -33.6, 0.34, 21.4);
const RHI_EAR1 = ear1([[-0.08, -4.4], [0.1, -4.5], [0.24, -4.4], [0.36, -5.4], [0.52, -6.4], [0.7, -6], [0.87, -3.9], [1, -0.4], [0.93, 2.9], [0.78, 5.3], [0.58, 6], [0.4, 5], [0.25, 4], [0.1, 4.4], [-0.08, 5.4]]);
const RHI_HOLE1 = ear1([[0.27, -2.6], [0.38, -4.6], [0.53, -5.6], [0.7, -5.2], [0.85, -3.3], [0.95, -0.5], [0.89, 2.2], [0.75, 4.2], [0.57, 4.7], [0.42, 3.4], [0.3, 0.8], [0.26, -1.2]]);
const ear2 = earAt(-49.4, -37, -0.49, 19.4);
const RHI_EAR2 = ear2([[-0.1, -4], [0.2, -4], [0.42, -4.4], [0.62, -4.4], [0.82, -3], [1, 0.3], [0.9, 2.9], [0.7, 4.5], [0.48, 4.6], [0.25, 4], [-0.1, 4.4]]);
const RHI_HOLE2 = ear2([[0.36, -3.6], [0.5, -3.8], [0.68, -3.6], [0.84, -2.2], [0.96, 0.2], [0.82, 0.2], [0.64, -0.6], [0.46, -1.6]]);
const RHI_TAIL = [[78, -37], [86, -40.4], [94, -45], [101, -47.6], [107.6, -45.6], [110.4, -39.6], [109.6, -33], [107, -33.4], [107, -38.8], [104.6, -42.4], [100, -43], [94, -39.6], [88, -33.6], [82, -28]];
const RHI_COAT = () => relief({
  base: RHI_BODY, step: 1.25, row: 0.5, tol: 2, color: [128, 117, 109], cool: [0.93, 0.91, 0.98], warm: [1.05, 1, 0.94], contrast: 0.78,
  relief: [
    // かた・むね・ひじ
    { e: [-6, -26, 14, 20, 0.3], h: 4.4 }, { e: [-14, 2, 13, 17, 0.1], h: 4 }, { e: [-14, 24, 9, 12], h: 2.4 }, { e: [-38, 2, 8, 10, 0.3], h: 2 },
    { L: [[-3, 34], [5, 20], [9, 2], [7, -18], [0, -34]], w: 17, h: 4, step: 6, side: 1 }, { L: [[-1, 30], [4.6, 20], [7, 8]], w: 2, h: 1.2, groove: true }, // かたの うしろの ひだ
    { L: [[-31, 20], [-31, 8], [-28, -6]], w: 4, h: 1.8, groove: true },
    // くびの ひだ: みみの うしろから のどへ 弓なりに
    { L: [[-33, -40], [-26, -28], [-25.6, -14], [-32, -1], [-43, 7]], w: 5.6, h: 3.4, step: 1.8, side: 1 }, { L: [[-27, -43], [-19, -29], [-17.6, -12], [-25, 4], [-38, 13]], w: 6, h: 3, step: 1.9, side: 1 }, { L: [[-18, -44], [-10.6, -28], [-10, -11], [-18, 7], [-31, 18]], w: 6, h: 2, step: 2.2, side: 1 },
    // ひふの 下の 骨の ゆるい ふち: かたの 骨の うしろ・こしの 骨・わきばらの くぼみ
    { L: [[1, -45], [12, -33], [15, -16], [12, 2]], w: 10, h: 1.8, step: 4.5, side: 1 }, { L: [[56, -38], [62, -28], [72, -20], [86, -16]], w: 8, h: 1.7, step: 4, side: -1 }, { e: [53, -16, 7, 11, 0.2], h: -1.8 }, { L: [[10, 24], [26, 27], [46, 20]], w: 5, h: 1.3, step: 3, side: -1 },
    // どう
    { e: [32, -4, 24, 20], h: 6 }, { e: [26, 22, 22, 8], h: 2 }, { L: [[24, -26], [28, -10], [27, 8]], w: 4, h: 0.7, groove: true }, { L: [[36, -26], [40, -10], [39, 8]], w: 4, h: 0.7, groove: true },
    { L: [[62, 30], [57, 18], [57, 2], [62, -14], [72, -28]], w: 18, h: 5, step: 6.5, side: -1 }, { L: [[58, 23], [57, 13], [58, 2]], w: 2.6, h: 1, groove: true }, // ももの 前の ひだ
    // こし・もも・すね
    { e: [72, -33, 9, 6, 0.2], h: 2.6 }, { e: [79, -6, 12, 20, 0.05], h: 3.6 }, { e: [76, 18, 10, 11, 0.3], h: 2.4 }, { L: [[90, 6], [83, 15], [72, 21]], w: 3.4, h: 1.5, groove: true },
    { e: [92, 33, 5, 5], h: 2.4 }, { L: [[89, 38], [86.4, 45], [85.6, 53]], w: 2, h: 1.2, groove: true },
    { e: [-14, 43, 7, 4.6], h: 1.8 }, { L: [[-21, 49], [-14, 51.4], [-7, 49]], w: 1.6, h: 1.1, groove: true }, { L: [[-24, 37], [-15, 38.6], [-4, 36.6]], w: 1.6, h: 1.1, groove: true }, { L: [[76, 48.6], [84, 51], [92, 48.6]], w: 1.6, h: 1.1, groove: true },
    // 3本の ゆび
    ...[[-21.2, 58.4, 2.6], [-14.3, 59, 3.9], [-7, 58.6, 2.8], [75.4, 57.8, 2.6], [82.4, 58.4, 3.9], [89.4, 58, 2.8]].map(([x, y, r]) => ({ e: [x, y, r, 4.4], h: 2.4 })),
    ...[[-18.5, 0.5], [-10.2, -0.4], [78.3, 0.5], [86.6, -0.4]].map(([x, d]) => ({ L: [[x, 64], [x + d * 0.5, 60.4], [x + d, 58.4], [x + d * 2, 56.4]], w: 1.1, h: 1.7, groove: true, open: true })),
    // あたま: ほお・目の こぶ
    { e: [-50, -18, 9, 11, 0.3], h: 2.4 },
  ],
  over: [{
    pts: RHI_HEAD, root: [-37, -22, -55, -19], lift: 5, sink: 0.25, out: 0.5,
    relief: hdAll([
      { e: [-84, -23, 8, 5.4, 0.5], h: 3.4 }, { e: [-66, -32.6, 6, 4.4, 0.5], h: 2.6 }, // つのの だい
      { e: [-91, -11, 5.6, 6, 0.2], h: 2.6 }, { e: [-97, -5.6, 2.8, 3.6, 0.2], h: 1.6 }, // はなづら・くちびるの さき
      { e: [-64.4, -25, 5, 2.4, 0.5], h: 2 }, { e: [-65.6, -19.6, 4, 3.2, 0.3], h: -1.6 }, // 目の 上の ふくらみ・目の くぼみ
      { e: [-56, -11, 10, 9, 0.2], h: 3 }, { L: [[-79, -15], [-73, -11], [-71, -3]], w: 3, h: 1.6, groove: true }, // ほお
      { L: [[-97, -3], [-91, -3.8], [-83, -4.4], [-76, -4.6]], w: 1, h: 1.8, groove: true }, // 口
      { e: [-85, 0, 6, 2.4], h: 1.4 },
    ]),
  },
  { pts: RHI_TAIL, root: [80, -34, 92, -41], lift: 2, sink: 0.1, out: 1 }, // しっぽと てまえの みみは、ひふから そのまま 生えて いる ように 同じ 光の 中で 作る
  { pts: RHI_EAR1, root: [-42, -33, -39.6, -41], lift: 3, sink: 0.1, out: 1, relief: [{ L: ear1([[0.3, 3.4], [0.22, 0], [0.28, -3.6]]), w: 2.2, h: 1.4, step: 1, side: -1 }] }],
  paint: [
    { L: [[-20, -46], [0, -46], [22, -39], [56, -38], [80, -31]], w: 8, c: [152, 140, 128], a: 0.55, soft: 0.95 },
    { e: [78, -12, 11, 15], c: [146, 134, 122], a: 0.45, soft: 0.95 }, { e: [-8, -18, 11, 16], c: [144, 132, 121], a: 0.45, soft: 0.95 },
    { L: [[-14, 32], [-14, 62]], w: 13, c: [96, 86, 80], a: 0.55, soft: 0.9 }, { L: [[84, 30], [84, 62]], w: 13, c: [96, 86, 80], a: 0.55, soft: 0.9 },
    { L: [[-3, 28], [24, 30], [54, 20]], w: 5, c: [92, 82, 78], a: 0.45, soft: 0.95 },
    // あごの 下と くびの つけねの かげ（あたまを くびから はなさず、かげで 前に 出す）
    { L: [[-54, 3], [-47, -2], [-38, -5]], w: 5, c: [66, 57, 55], a: 0.5, soft: 0.95 },
    { e: [-31, -42, 5.6, 9, 0.3], c: [70, 61, 58], a: 0.5, soft: 0.95, on: 0 }, // みみが くびに おとす かげ
    ...mottle(85, 54, [-34, -44, 94, 30], [96, 85, 79], [158, 144, 128]),
    // あたま
    ...hdAll([
      { L: [[-97, -5], [-92, -13], [-84, -12]], w: 6, c: [94, 84, 81], a: 0.7, soft: 0.9, on: 1 }, { L: [[-90, 0], [-82, 0.4], [-74, -0.4]], w: 2, c: [126, 108, 100], a: 0.35, soft: 0.8, on: 1 },
      { e: [-56, -8, 9, 7], c: [160, 145, 127], a: 0.45, soft: 0.95, on: 1 }, { e: [-54, -37, 9, 4.4, 0.4], c: [162, 145, 126], a: 0.45, soft: 0.95, on: 1 },
      { L: [[-82, 2], [-68, 2], [-54, -2]], w: 3.6, c: [86, 77, 74], a: 0.5, soft: 0.95, on: 1 },
    ]),
  ],
});
// むこうがわ: 上げた まえあし（ひじ → 手首 → うしろへ たれる 足）と、ふみ出した うしろあし
const RHI_LEGS2 = () => relief({
  base: [[-28, 0, 1], [-41, 5.6], [-51, 9.8], [-60, 13.4], [-66.6, 17], [-69.8, 21.8], [-68.8, 27.6], [-64.6, 32], [-60.8, 37], [-57.6, 42], [-56.6, 46], [-57.2, 50], [-57.2, 54], [-55.6, 56.4], [-53.4, 56.8], [-52.6, 55.6, 1], [-51.8, 58.2], [-49, 59.5], [-46.2, 58.8], [-45.4, 56.8, 1], [-44.5, 57.7], [-42.2, 56.6], [-40.8, 53], [-41, 48.4], [-43.4, 43.4], [-46, 39], [-48.6, 35], [-50, 31.4], [-47.2, 29.6], [-36, 29.6], [-22, 26, 1],
    [42, 18, 1], [48, 28], [52.4, 35], [53, 41], [52, 46.6], [50.2, 51], [48.5, 54.4], [48.3, 57.4], [50.2, 58.9], [52.3, 58.6], [53.3, 57.6, 1], [54.3, 58.8], [57, 59.5], [59.8, 58.8], [60.8, 57.6, 1], [61.8, 58.5], [64, 58.2], [65.4, 55.6], [65, 51.6], [65.4, 47.4], [67.8, 41.6], [71.6, 36], [73, 29], [74, 18, 1]],
  step: 1.4, row: 0.45, tol: 2.4, color: [122, 111, 104], dim: 0.8, contrast: 0.82,
  relief: [
    // 前うで: ひじから 手首へ ほそる 筋肉の たば 2本。手首は 前が 角ばった 骨の かたまりで、うしろで ひふが 折れる（同じ 太さで まげると ホースに 見える）
    { e: [-44, 15, 12, 6, 0.45], h: 3 }, { L: [[-34, 24], [-46, 22], [-57, 22.6]], w: 5, h: 1.8, step: 2.4, side: 1 },
    { L: [[-52, 11], [-57, 18], [-58.6, 26], [-56, 33]], w: 7, h: 2.2, step: 2.6, side: 1 }, { e: [-62.4, 25, 4.6, 5.4, -0.2], h: 2.4 },
    { L: [[-56.6, 28.6], [-52, 30.4], [-46, 31.6]], w: 1.8, h: 2.2, groove: true }, { L: [[-64, 34.6], [-57, 36.4], [-49, 34.6]], w: 1.7, h: 1.4, groove: true },
    { L: [[-52.6, 37], [-50.8, 42], [-49.6, 47]], w: 2, h: 1.1, groove: true }, // 手首から 下の すじ
    { L: [[-58, 46], [-50, 46.6], [-41, 44.4]], w: 1.5, h: 1.2, groove: true }, { e: [-49, 52, 6, 4.6, 0.3], h: 2 },
    ...[[-52.6, 57.6], [-45.4, 58.4]].map(([x, y]) => ({ L: [[x, y + 1.6], [x - 0.3, y - 2], [x - 0.9, y - 5]], w: 1, h: 1.8, groove: true, open: true })),
    { L: [[53, 42], [59, 45], [66.6, 42]], w: 1.5, h: 1.1, groove: true },
    ...[[50.4, 55.4, 2.4], [57, 56, 3.2], [63, 55.4, 2.4]].map(([x, y, r]) => ({ e: [x, y, r, 4], h: 1.9 })),
    ...[53.3, 60.8].map((x) => ({ L: [[x, 60], [x, 56], [x + 0.2, 51.6]], w: 1.1, h: 1.8, groove: true, open: true })),
  ],
  paint: [{ L: [[-28, 8], [-38, 16]], w: 12, c: [56, 48, 46], a: 0.7, soft: 0.98 }, { L: [[44, 22], [74, 26]], w: 8, c: [56, 48, 46], a: 0.7, soft: 0.98 }, { e: [-64, 19, 5, 4, -0.7], c: [142, 130, 120], a: 0.5, soft: 0.9 }, { e: [-49.6, 53, 7, 5], c: [88, 78, 73], a: 0.5, soft: 0.9 }],
});
// つの: 骨では なく、かたまった 毛の たば。根もとは 太く ざらざら、先は なめらかで くろい
const RHI_HORN1 = [[-80.3, -22.6], [-85.2, -30.4], [-89, -39.2], [-90.9, -48.8], [-90, -58.4]];
const RHI_HORN2 = [[-64.3, -31.2], [-67.5, -38.4], [-69.1, -45.8], [-67.9, -54.2]];
const rhiHorn = (spine, widths, seed) => {
  const S = snake(spine, widths, 40);
  const rnd = seeded(seed);
  const wear = (list, s) => list.map(([x, y], i) => (i < 9 ? [x + (rnd() - 0.5) * 0.4 + s * (rnd() < 0.3 ? 0.25 : 0), y + (rnd() - 0.5) * 0.3] : [x, y]));
  const pts = [...wear(S.up, 1), [S.c[39][0] + 0.3, S.c[39][1] - 2.4, 1], ...wear(S.down, -1).reverse(), [S.c[0][0] + 0.6, S.c[0][1] + 2]];
  const at = (t, o) => { const i = clamp(t, 0, 0.999) * 39; const k = Math.floor(i); const p = (L) => [mix(L[k][0], L[k + 1][0], i - k), mix(L[k][1], L[k + 1][1], i - k)]; const [a, b] = [p(S.up), p(S.down)]; return [mix(a[0], b[0], o), mix(a[1], b[1], o)]; };
  const R = relief({
    base: pts, step: 0.8, row: 0.6, tol: 3, color: [112, 99, 86], contrast: 0.9, ao: 0.08,
    relief: Array.from({ length: 7 }, () => { const [t, o] = [rnd() * 0.06, 0.1 + rnd() * 0.8]; return { L: [at(t, o), at(t + 0.08, o), at(t + 0.14 + rnd() * 0.1, o)], w: 0.8, h: 0.25 + rnd() * 0.3, groove: true }; }),
    paint: [
      { L: [at(0, 0.5), at(0.18, 0.5), at(0.36, 0.5)], w: widths[0] * 0.6, c: [142, 125, 108], a: 0.85, soft: 0.9 },
      { L: [at(0.72, 0.5), at(0.86, 0.5), at(1, 0.5)], w: widths[0] * 0.6, c: [66, 58, 54], a: 0.9, soft: 0.95 },
    ],
  });
  return { R, at, pts };
};
function rhiHornLook(ctx, key, H, seed) {
  // つのが おちる かげと、ひふが つのの 根もとで もり上がる ところ（のせた ように 見せない）
  const [bx, by] = H.at(0.02, 0.5);
  const [ax, ay] = H.at(0.02, 0);
  const r = Math.hypot(bx - ax, by - ay);
  ctx.fillStyle = rgrad(ctx, bx + 1.6, by + 1.4, r * 1.7, ['rgba(40,30,28,0.55)', 'rgba(40,30,28,0.3)', 'rgba(40,30,28,0)']);
  within(ctx, RHI_HEAD, () => ctx.fillRect(bx - r * 2, by - r * 2, r * 4.2, r * 4.2));
  paintRelief(ctx, H.R);
  const [dark, pale] = once(key, () => {
    const rnd = seeded(seed);
    return [0, 1].map((k) => Array.from({ length: k ? 40 : 70 }, () => { const [t, o, l] = [rnd() ** 1.7 * 0.3, 0.05 + rnd() * 0.9, 0.03 + rnd() * 0.1]; return [0, 0.5, 1].map((u) => H.at(t + l * u, o)); }));
  });
  for (const [list, c, w] of [[dark, 'rgba(36,28,24,0.3)', 0.3], [pale, 'rgba(206,188,162,0.2)', 0.26]]) {
    ctx.beginPath();
    for (const [a, b, d] of list) { ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...d); }
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  // 上の 2/3 は みがかれて なめらか: ながい 光の すじ 1本だけ
  for (const [w, a] of [[0.2, 0.05], [0.13, 0.07], [0.06, 0.1]]) stroke(ctx, [0.22, 0.4, 0.58, 0.75, 0.9].map((t) => H.at(t, 0.3)), `rgba(226,212,194,${a})`, r * 2 * w);
  // 根もとの ふちを ひふの 色で ぼかす
  within(ctx, RHI_HEAD, () => { for (const [w, a] of [[2.6, 0.16], [1.8, 0.2], [1, 0.25]]) stroke(ctx, [0.16, 0.3, 0.5, 0.7, 0.84].map((o) => { const [x, y] = H.at(0, o); const q = Math.sin(o * PI) * 1.6; return [x + q * 0.45, y + q]; }), `rgba(120,106,95,${a})`, w); });
  // 根もとの ささくれ: はなの こぶの ひふに かぶさる 短い 毛
  const rnd = seeded(seed + 3);
  for (const [n, c, w] of [[26, 'rgba(92,78,67,0.4)', 0.45], [14, 'rgba(150,132,113,0.35)', 0.35]]) locks(ctx, Array.from({ length: n }, () => { const o = rnd(); const [x, y] = H.at(0.02 + rnd() * 0.07, o); const [u, v] = H.at(0.14, o); return [x, y, Math.atan2(y - v, x - u) + (rnd() - 0.5) * 0.7, 1 + rnd() * 1.2, w, (rnd() - 0.5) * 0.6]; }), c);
}
// みみの 中: ふちで 切りとった あなに すると スプーンに 見えるので、前の おくは くらく、うしろの かべへ むかって ひふの 色に とける。つけねでは 下の ふちが まるく まいて かさなる
function rhiEar(ctx, out, hole, seed, far) {
  const P = dense(out, 8);
  const m = P.length;
  if (far) {
    shape(ctx, out, lgrad(ctx, ...ear2([[0.4, -4]])[0], ...ear2([[0.5, 4.6]])[0], ['#54493f', '#6f635a', '#5d524a']));
    shape(ctx, hole, lgrad(ctx, ...ear2([[0.36, 0]])[0], ...ear2([[1, 0]])[0], ['#1d1614', '#2f2521', '#4f423a']));
    wrinkle(ctx, [ear2([[0.38, -2.4], [0.5, -1.3], [0.64, -0.3], [0.8, 0.5], [0.92, 0.6]])], { w: 0.7, dark: 'rgba(196,180,162,0.34)', light: 'rgba(40,30,27,0)' });
  } else {
    const [a, b, p, q] = ear1([[0.45, -4.6], [0.72, 5], [0.24, 0], [0.96, 0]]);
    shape(ctx, out, lgrad(ctx, ...p, ...q, ['rgba(150,135,122,0)', 'rgba(146,131,118,0.75)', 'rgba(134,120,108,0.9)', 'rgba(118,104,94,0.9)'])); // 耳の ふちは 色が きゅうに かわるので、なめらかな 色を 上から かさねて だんを けす
    within(ctx, out, () => wrinkle(ctx, [ear1([[0.94, 2], [0.84, 4.2], [0.7, 5.6], [0.52, 5.6], [0.36, 4.5]])], { w: 1, dark: 'rgba(40,31,28,0.42)', light: 'rgba(40,31,28,0)' })); // 耳の 外へ はみ出させない
    shape(ctx, hole, lgrad(ctx, ...a, ...b, ['rgba(20,14,13,0.96)', 'rgba(28,20,18,0.9)', 'rgba(52,41,36,0.6)', 'rgba(96,82,73,0.16)']));
    within(ctx, hole, () => {
      for (const [t, o, r, k] of [[0.42, -2.2, 4.6, 0.8], [0.62, -3.6, 4, 0.5]]) { const [x, y] = ear1([[t, o]])[0]; ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(12,8,8,${k})`, `rgba(12,8,8,${k * 0.5})`, 'rgba(12,8,8,0)']); ctx.fillRect(x - r, y - r, r * 2, r * 2); }
      for (const o of [0.6, 1.9, 3.1]) stroke(ctx, ear1([[0.38, o * 0.6], [0.6, o], [0.8, o * 0.7]]), 'rgba(40,30,27,0.22)', 0.35);
    });
    wrinkle(ctx, [ear1([[0.28, -3.6], [0.38, -5], [0.53, -6], [0.7, -5.6], [0.84, -3.9], [0.93, -1.8]])], { w: 0.8, dark: 'rgba(210,194,176,0.45)', light: 'rgba(30,22,20,0)' }); // 光の あたる 前の ふち
    wrinkle(ctx, [ear1([[0.27, -4.6], [0.2, -2], [0.19, 1], [0.28, 3.6], [0.44, 5]])], { w: 1.3, dark: 'rgba(30,22,20,0.3)', light: 'rgba(206,190,172,0)' }); // まいた 下の ふちと、その 下の かげ
  }
  const rnd = seeded(seed); // 毛は さきの ふちだけに、みじかく
  const [f, g] = far ? [0.36, 0.2] : [0.4, 0.22];
  locks(ctx, Array.from({ length: 30 }, () => { const k = Math.floor((f + rnd() * g) * m); const [x, y] = P[k]; const [u, v] = [P[k + 1][0] - x, P[k + 1][1] - y]; return [x, y, Math.atan2(-u, v) + (rnd() - 0.5) * 0.7, 0.9 * (0.5 + rnd() * 0.7), 0.4, (rnd() - 0.5) * 0.4]; }), 'rgba(40,29,25,0.8)');
}
export const blackRhino = {
  group: 'rhino', level: 2, similar: ['rhino', 'indianRhino', 'hippo'],
  box: [-99, -67, 114, 67],
  draw(ctx) {
    const body = once('rhi', RHI_COAT);
    const legs = once('rhiLegs2', RHI_LEGS2);
    const h1 = once('rhiH1', () => rhiHorn(RHI_HORN1, [14.8, 9.6, 6.6, 4.3, 1.3], 71));
    const h2 = once('rhiH2', () => rhiHorn(RHI_HORN2, [11.8, 6.6, 3.9, 1.1], 73));
    shape(ctx, ell(34, 61.8, 72, 3, 40), 'rgba(70,58,44,0.15)');
    paintRelief(ctx, legs);
    within(ctx, legs.forms[0], () => {
      wrinkle(ctx, once('rhiFine3', () => creases(88, [
        [[[-65, 31], [-58, 33.6], [-50, 33]], [[-59, 47], [-52, 48.6], [-44, 46.6]], 11], [[[-60, 19], [-56, 23], [-52, 29]], [[-46, 12], [-41, 18], [-39, 27]], 7], [[[52, 38], [60, 40], [69, 37.6]], [[50, 52], [57, 54], [65, 52]], 9],
      ])), { w: 0.28, fine: 2, dark: 'rgba(20,15,15,0.3)', light: 'rgba(214,200,184,0.1)' });
      wrinkle(ctx, [[[-63, 34.6], [-57, 36.4], [-50, 34.6]], [[-56, 28.8], [-52, 30.6], [-46, 31.2]], [[-56.8, 46], [-50, 46.8], [-42, 44.6]], [[53, 40], [60, 42.6], [68, 40]], [[53, 46], [58, 48], [65, 46]]], { w: 0.6, dark: 'rgba(24,18,18,0.4)', light: 'rgba(200,186,172,0.14)' });
    });
    toeNails(ctx, [[-55, 56.6, 1.8, 3.3, 0.1], [-49, 59.4, 2.8, 4.1, -0.1], [-43.2, 57.4, 1.8, 3.4, -0.3], [50.6, 58.8, 2, 3.7], [57, 59.4, 3.1, 4.6], [63.1, 58.5, 2.1, 3.7]], ['#6f655d', '#6d635b', '#463d39'], 'rgba(26,20,18,0.42)', legs.forms[0]);
    // しっぽ: 立てて 先を まげる（けいかいして いる とき）。しりの 色から そのまま つづける
    { const rnd = seeded(75); locks(ctx, Array.from({ length: 34 }, () => [108.2 + (rnd() - 0.5) * 2.4, -35.6 + rnd() * 3, PI / 2 + (rnd() - 0.5) * 0.6, 4 + rnd() * 5, 0.6, (rnd() - 0.5) * 1.6]), '#2a211e'); }
    rhiEar(ctx, RHI_EAR2, RHI_HOLE2, 76, true);
    paintRelief(ctx, body);
    toeNails(ctx, [[-21.3, 62.4, 2.3, 4.2], [-14.3, 63.3, 3.5, 5.2], [-7, 62.6, 2.5, 4.3], [75.5, 61.8, 2.3, 4.2], [82.5, 62.7, 3.5, 5.2], [89.5, 62.1, 2.5, 4.3]], ['#7d7166', '#877a6d', '#5b5048'], 'rgba(40,32,28,0.42)', body.forms[0]);
    rhiSkin(ctx, body);
    rhiHornLook(ctx, 'rhiF2', h2, 77);
    rhiHornLook(ctx, 'rhiF1', h1, 78);
    rhiFace(ctx);
    rhiEar(ctx, RHI_EAR1, RHI_HOLE1, 79, false);
  },
};
function rhiSkin(ctx, body) {
  within(ctx, RHI_BODY, () => {
    wrinkle(ctx, once('rhiFine', () => creases(81, [
      [[[-28, -30], [-24, -20], [-27, -8], [-38, 4]], [[-14, -28], [-9, -16], [-13, 0], [-26, 15]], 10],
      [[[-34, 12], [-30, 20], [-24, 28]], [[-24, 10], [-20, 20], [-14, 28]], 7], [[[-2, 28], [2, 16], [5, 2]], [[8, 30], [11, 18], [12, 4]], 3],
      [[[-23, 35], [-14, 37], [-4, 35]], [[-21, 53], [-14, 55], [-7, 53]], 8], [[[75, 40], [84, 42], [96, 39]], [[75, 54], [83, 56], [92, 54]], 7],
      [[[52, 20], [54, 6], [56, -8]], [[62, 20], [63, 6], [66, -8]], 3], [[[92, 2], [84, 10], [74, 15]], [[92, 20], [85, 25], [74, 26]], 7],
    ])), { w: 0.28, fine: 2, dark: 'rgba(30,24,22,0.24)', light: 'rgba(232,220,202,0.1)' });
    wrinkle(ctx, [
      [[-22, 38], [-14, 40], [-5, 38]], [[-20.8, 48.6], [-14, 50.6], [-7.4, 48.4]], [[76, 48], [84, 50.4], [91.6, 48]], [[90, 7], [83, 15.6], [73, 21]], [[1, 29], [6, 16], [8.6, 2]], [[56.4, 20], [58, 8], [59, -6]],
    ], { w: 0.8, dark: 'rgba(28,22,20,0.28)', light: 'rgba(232,220,202,0.12)' });
    pores(ctx, 'rhiPore', body, 9000, 87);
    // かわいた どろ: せなかに そって はがれかけた 小さな かけら だけ（つやの ない 1色と、下の 細い かげ）。かたまって 残るので、いくつかの むれに して ちらす
    const flake = once('rhiMud', () => { const rnd = seeded(82); return torn(85, [[20, -35, 7, 3], [34, -28, 8, 4], [47, -30, 7, 4], [60, -33, 7, 3], [72, -29, 8, 5], [83, -22, 4, 7], [6, -40, 7, 3], [40, -19, 9, 3], [87, -8, 2.6, 6]].flatMap(([x, y, w, h], k) => Array.from({ length: k < 6 ? 15 : 8 }, () => { const [a, d] = [rnd() * 6.3, rnd() ** 0.6]; return [x + Math.cos(a) * d * w, y + Math.sin(a) * d * h, 0.3 + rnd() ** 2 * 1.2, 0.2 + rnd() * 0.36, 0.5 + (rnd() - 0.5) * 1.6, 0.5]; }))); });
    chips(ctx, flake, 'rgba(46,37,33,0.42)', [0.16, 0.24]);
    chips(ctx, flake, 'rgba(176,160,138,0.62)');
  });
}
function rhiFace(ctx) {
  ctx.save();
  ctx.translate(-40 * (1 - RHI_K), -18 * (1 - RHI_K));
  ctx.scale(RHI_K, RHI_K);
  within(ctx, RHI_HEAD0, () => {
    wrinkle(ctx, once('rhiFine2', () => creases(84, [
      [[[-95, -18], [-88, -19], [-79, -18]], [[-99, -5], [-94, -6], [-88, -7]], 9], // はなづらの よこじわ
      [[[-79, -17], [-74, -15], [-69, -11]], [[-79, -5], [-75, -5], [-70, -3]], 7],
      [[[-69.4, -20], [-66.6, -16.6], [-62.4, -17.6]], [[-71, -18], [-66, -12.6], [-59.6, -15]], 6], // 目の まわりは 目に そって ちかくだけ
      [[[-62.6, -22], [-61.4, -19.4], [-62.4, -17]], [[-58.6, -22.6], [-57.4, -19], [-59.6, -15]], 5],
    ])), { w: 0.3, fine: 2, dark: 'rgba(28,20,18,0.34)', light: 'rgba(236,222,204,0.14)' });
    wrinkle(ctx, [
      [[-95.4, -16.4], [-90, -16.4], [-83, -18]], [[-97.4, -10.6], [-95, -10.4], [-92.6, -11]], [[-98.4, -7], [-96, -6.8], [-93, -7.6]], [[-80, -13], [-76, -12], [-73.4, -7.6]],
      // 目の まわり: ゆるい わの しわ 2本（弓なりの まゆに しない）
      [[-69, -21.6], [-66.4, -23.4], [-63.2, -22.6], [-62, -20]], [[-69.4, -18.6], [-66.4, -16.6], [-63, -17.4]],
    ], { w: 0.55, dark: 'rgba(28,20,18,0.46)', light: 'rgba(236,222,204,0.2)' });
    // はなの あな: 大きい コンマ。まわりの ひふが 輪に もり上がる
    ctx.fillStyle = rgrad(ctx, -87.6, -11, 5, ['rgba(26,18,18,0.55)', 'rgba(26,18,18,0.2)', 'rgba(26,18,18,0)']);
    ctx.fillRect(-93, -17, 12, 12);
  });
  shape(ctx, [[-90.4, -10.4], [-90, -12.6], [-87.8, -13.8], [-85, -13.2], [-83.4, -11.2], [-85.4, -11], [-87.4, -10], [-89, -8.8]], lgrad(ctx, -90, -13, -85, -9, ['#0e0909', '#1c1414', '#463834']));
  stroke(ctx, [[-91.2, -10], [-90.8, -13], [-88, -14.8], [-84.6, -14]], 'rgba(190,174,158,0.2)', 0.7);
  // 口: やわらかい 上くちびるが 下くちびるに すこしだけ かぶさる。口の はしは 下げる（上げると わらって 見える）
  wrinkle(ctx, [[[-96.4, -3], [-93.4, -3.9], [-88.6, -3.4], [-83, -3.8], [-78.6, -4.1], [-75.6, -3.5]]], { w: 0.95, dark: 'rgba(28,18,18,0.62)', light: 'rgba(210,186,168,0.1)' });
  // 目: 小さく まるい（つのと みみの あいだ）
  ctx.fillStyle = rgrad(ctx, -65.8, -20, 4.6, ['rgba(24,17,16,0.6)', 'rgba(24,17,16,0.24)', 'rgba(24,17,16,0)']);
  ctx.fillRect(-71, -25, 11, 10);
  roundEye(ctx, -65.8, -20, 1.6, { iris: '#2e1c13', rim: '#15100e', lid: '#6d6058', ring: 'rgba(92,79,72,0.85)' });
  ctx.restore();
}

export const SPECIES = { hippo, blackRhino };
export const MARK_POINTS = {
  hippo: [[-46, -62.2, 1], [-66, -34, -1], [22, 6, 1], [30, 39, 1]],
  blackRhino: [[-90.4, -46, -1], [-92.8, -5.4, -1], [-46, -31, 1], [-35.6, -51, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
