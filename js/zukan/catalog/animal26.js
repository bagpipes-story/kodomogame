// catalog/animal26.js — どうぶつの ずかん画: メガネグマ・ナマケグマ（v0.61.0 で 写真と くらべて はじめから 描きなおし）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - 前の 絵は クマ 5種が みんな おなじ「よこむきで あるく たる」の りんかくで、かげ絵に すると 見わけられなかった。
//   メガネグマは 木の 上に すわって こちらを 見る すがた、ナマケグマは あたまを 下げて こちらへ あるいて くる すがたに かえた
// - 写真で 比を はかってから 形を 決めた（数は 種類ごとの コメント）。写真は たしかめる ためだけに 使い、りんかくは なぞって いない
// - からだは animal21.js と おなじ ねんどの 部品（relief）で もり上げ、その 上に 毛を かさねる。
//   くろい 毛は かげの 差が 出にくい ので、毛の たば（locks）ごとに 明るい がわと くらい がわを つけて 長い 毛の 重なりを 見せる

import {
  ell, shape, stroke, disc, within, rgrad, lgrad, seeded, snake,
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
function locks(R, n, seed, flow, { len, wide = 1.5, strands = 6, spread = 0.5, sheen = 0.3, key = (x, y) => -y, area = R.area, on = null, rim = 0, lean = 0.4, tint = [12, 13, 17], deepen = 0.56 }) {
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
    const [vx, vy] = [Math.cos(d + bend), Math.sin(d + bend)];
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
    shape(ctx, C.outline, lgrad(ctx, x, y, e[0], e[1], [dark, body, body, light]), dark, w * 0.13);
    const s = Math.cos(a) * 0.66 - Math.sin(a) * -0.46 > 0 ? 1 : -1; // 光の くる がわ
    stroke(ctx, C.c.slice(2, 11).map(([p, q], i) => { const [n1, n2] = C.c[i + 3]; const h = Math.hypot(n1 - p, n2 - q) || 1; return [p + ((n2 - q) / h) * s * w * 0.18, q - ((n1 - p) / h) * s * w * 0.18]; }), light, w * 0.22);
  }
}

// ---------- メガネグマ ----------
// 写真（すわって こちらを 見る おとな・正面の 顔・ななめ前の たちすがた）で はかった 比 → 絵:
//   あたまの 高さ ÷ すわった 高さ 0.36 → 0.38、目の あいだ ÷ 顔の はば 0.37 → 0.35、はなづらの はば 0.40 → 0.39、はな 0.20 → 0.22、
//   みみの はば 0.22 → 0.25、まえうでの 太さ 0.47 → 0.44、うすい 色は あごの 下へ 顔の 高さの 0.38 つづく → 0.42。
// めがねの もようは はった 板では なく 毛の 色: 色を ぬった あと、その 場所の 色の 毛を 外へ のばして ふちを ぼかす。左と 右は わざと ちがう 形。
// 木のぼりの クマなので 枝に すわらせ、むこうの 手で 細い 枝を つかむ。枝は 細く 低く して、かげ絵でも あたま・うで・あしが わかる ように した
// 枝: 右下から 左上へ。右は 太く、左は 細い。はしは 折れて ささくれて いる（まるい はしだと ソーセージに 見える）
const SPB_TRUNK = [[-109, 29, 1], [-104, 32], [-96, 32.6], [-82, 37], [-66, 42.6], [-52, 47.6], [-30, 56], [-6, 62.6], [26, 68], [44, 68.6], [56, 72], [76, 75], [90, 78, 1], [99, 79.4, 1], [94.6, 82, 1], [99.6, 84.6, 1], [93.6, 86, 1], [96, 90.6, 1], [86, 90.4], [64, 88], [44, 87], [28, 83.6], [-4, 77.4], [-32, 69.4], [-50, 62], [-62, 56.6], [-78, 50], [-92, 43], [-105, 38, 1], [-102, 35.4, 1]];
const SPB_BODY = [
  // くび（あたまに かくれる）→ せなか → しり → みじかい しっぽ → 下
  [-42, -62], [-26, -72], [-6, -74], [12, -70], [28, -61], [42, -48], [53, -31], [61, -10], [65, 12], [68.6, 30], [70.4, 40], [74.6, 44], [76.4, 49.4], [72, 54], [67, 62], [58, 69], [42, 72],
  [24, 73], [6, 70], [-10, 65], [-28, 55], [-41, 42], [-49, 26], [-54, 8], [-58, -10], [-59, -26], [-54, -46],
];
// 手前の うで: かた → ひじ（うしろへ 出る）→ 太い まえうで → 枝に おいた 手
const SPB_ARM = [
  [8, -48], [24, -47], [37, -33], [42, -13], [40.6, 7], [35, 22], [25, 32], [10, 36], [-4, 41], [-17, 47], [-26, 54], [-35, 59.6], [-45, 60], [-52, 55], [-53, 47], [-48, 40], [-39, 34], [-28, 28], [-17, 20], [-8, 11], [-3, 0], [-4, -14], [-4, -30],
];
const SPB_LEG = [
  [34, 8], [50, 14], [61, 28], [64, 46], [60, 60], [48, 68], [34, 70], [22, 69], [14, 72], [2, 74], [-12, 73.4], [-22, 70], [-25, 64], [-20, 59], [-10, 57], [-2, 54], [2, 48], [2, 40], [6, 30], [14, 18], [22, 10],
];
// むこうの うで: ひじを 下げ、手くびから 先を 細い 枝に かぶせて つかむ（先を まるく 切ると、つめを はった ぼうに 見えた）
const SPB_ARM2 = [
  [-30, -38], [-43, -44], [-54, -40], [-61, -32], [-65.6, -35], [-67, -46], [-68, -57], [-72, -65.6], [-80, -69.6], [-90, -69.4], [-98, -66.6], [-103.6, -61], [-103.4, -54.6], [-97.6, -51.6], [-91, -49.6], [-89, -42], [-90, -30], [-90, -16], [-85, -4], [-74, 2], [-60, 3], [-46, 8], [-30, 10],
];
const SPB_LEG2 = [[-20, 30], [-34, 30], [-46, 38], [-55, 48], [-59, 60], [-62, 72], [-68, 80], [-76, 85], [-79, 90], [-74, 94.4], [-62, 94], [-51, 91], [-45, 84], [-41, 74], [-35, 65], [-22, 60]];
const SPB_COAT = [48, 45, 45];
const spbPart = (o) => relief({ step: 1.9, row: 1.1, tol: 3.8, color: SPB_COAT, cool: [0.86, 0.9, 1.02], warm: [1.05, 1, 0.97], contrast: 0.86, ...o });
const SPB_MAIN = () => spbPart({
  base: SPB_BODY,
  over: [
    { pts: SPB_LEG, root: [58, 12, 34, 40], lift: 8, out: 1, relief: [
      { e: [12, 32, 9, 10], h: 3 }, { e: [44, 40, 13, 14], h: 3 }, { L: [[24, 66], [20, 54], [24, 42]], w: 4, h: 1.8, groove: true }, { e: [-8, 65, 12, 5], h: 1.6 },
    ] },
    { pts: SPB_ARM, root: [16, -52, 14, -12], lift: 19, out: 1, relief: [
      { e: [18, -18, 12, 14, 0.2], h: 3 }, { e: [26, 12, 8, 10], h: 2 }, { e: [2, 28, 15, 8, -0.5], h: 2.6 }, { L: [[6, -4], [14, 8], [10, 18]], w: 4, h: 1.5, groove: true }, { e: [-40, 48, 9, 8], h: 2 },
    ] },
  ],
  relief: [
    { e: [34, -22, 11, 16, -0.5], h: 2 }, { e: [-28, -8, 14, 18], h: 3 }, { e: [-20, 24, 18, 16], h: 2 }, { L: [[-12, -34], [-14, -16], [-12, 4]], w: 4, h: 1.6, groove: true },
    { L: [[42, -4], [46, 8], [44, 20]], w: 5, h: 1.6, groove: true },
  ],
  paint: [
    { L: [[10, -58], [34, -36], [52, -2], [62, 32]], w: 7, c: [80, 74, 75], a: 0.5, soft: 0.95 },
    { on: 2, e: [20, -14, 12, 18], c: [82, 78, 80], a: 0.6, soft: 0.95 }, { on: 2, L: [[26, 8], [0, 23], [-38, 43]], w: 6, c: [86, 80, 80], a: 0.6, soft: 0.95 },
    { on: 1, e: [40, 30, 14, 14], c: [72, 64, 61], a: 0.5, soft: 0.95 },
    // ひじと ひざの うしろの かげ
    { on: 0, L: [[-4, -24], [-8, 4], [-20, 20], [-40, 34]], w: 9, c: [26, 22, 23], a: 0.8, soft: 0.95 }, { on: 1, L: [[40, 10], [30, 32], [8, 42], [-14, 50]], w: 8, c: [18, 15, 16], a: 0.88, soft: 0.9 },
    { on: 0, L: [[34, -30], [44, -6], [40, 16]], w: 5, c: [34, 29, 30], a: 0.55, soft: 0.95 },
    { on: 0, L: [[-50, -44], [-28, -32], [0, -40]], w: 8, c: [26, 22, 23], a: 0.7, soft: 0.95 }, // あごの 下の かげ
    // のどから むねへ つづく うすい きいろ（左右 ちがう かたち。先ほど 細く、とぎれる）
    { on: 0, L: [[-42, -46], [-39, -36], [-34, -28], [-31, -20]], w: [7, 6.4, 4.6, 2], c: [206, 170, 112], a: 0.95, soft: 0.8 },
    { on: 0, L: [[-8, -44], [-15, -35], [-23, -28], [-29, -18], [-30, -9], [-34, -1]], w: [6, 5.4, 4.6, 3, 2.2, 0.8], c: [212, 178, 120], a: 0.92, soft: 0.8 },
    { on: 0, L: [[-26, -42], [-27, -33], [-24, -26]], w: [5, 3.6, 1], c: [224, 198, 148], a: 0.8, soft: 0.8 },
    { on: 0, L: [[-19, -14], [-22, -6], [-26, 1]], w: [1, 2, 0.8], c: [176, 138, 90], a: 0.75, soft: 0.9 },
    { on: 2, e: [-46, 54, 9, 7], c: [40, 34, 34], a: 0.6, soft: 0.9 }, { on: 1, e: [-16, 66, 10, 7], c: [40, 34, 34], a: 0.6, soft: 0.9 },
  ],
});
const SPB_FLOW = flowOf([
  [0, -56, 0.9], [30, -36, 1], [48, -6, 1.2], [60, 24, 1.3], [66, 46, 0.6], [20, -20, 1.5], [30, 10, 1.7], [12, 26, 2.5], [-12, 36, 2.6], [-36, 48, 2.5], [-30, -36, 1.6], [-32, -10, 1.6], [-44, 0, 1.7], [-24, 24, 1.4],
  [44, 36, 1.7], [20, 30, 2.3], [10, 46, 1.8], [-4, 64, 2.9], [40, 62, 2.2], [56, 56, 1.8],
]);
// あたま: はなづらは みじかく 太い。目の あいだは あたまの はばの 0.37
const SPB_HEAD = [
  [-21, -96], [-34, -93.6], [-43, -86], [-47.6, -75], [-49.4, -63], [-47.4, -52], [-42, -44.6], [-36, -39], [-30, -35.4], [-23.6, -34], [-16, -35.4], [-8, -40.6], [1, -48], [6.4, -58], [7.4, -70], [3.4, -82], [-7, -92.4],
];
const SPB_CREAM = [236, 220, 180];
const SPB_FACE = () => relief({
  base: SPB_HEAD, step: 0.92, row: 0.7, tol: 3.2, color: [51, 46, 46], cool: [0.88, 0.9, 1], warm: [1.04, 1, 0.96], contrast: 0.78, ao: 0.11, k: 0.9,
  relief: [
    { e: [-25, -52, 10.6, 11], h: 5.4 }, { e: [-24, -64, 6, 9], h: 2.4 }, // はなづら・はなすじ
    { e: [-34.6, -73.6, 7, 3.2, -0.12], h: 2 }, { e: [-12.6, -74, 7, 3.2, 0.12], h: 2 }, // まゆ
    { e: [-33.6, -67.4, 4, 3.2], h: -2 }, { e: [-14, -68, 4, 3.2], h: -2 }, // 目の くぼみ
    { e: [-42, -58, 6, 9], h: 1.6 }, { e: [-1, -60, 8, 10], h: 2 }, { L: [[-22, -94], [-23, -84], [-23.6, -76]], w: 4, h: 1, groove: true },
    { L: [[-36, -58], [-37, -50], [-32, -43]], w: 2.6, h: 1.6, groove: true }, { L: [[-13.6, -60], [-12, -51], [-17, -43]], w: 2.6, h: 1.6, groove: true },
  ],
  paint: [
    // めがね: 目の 上の 弓 → はなすじで つながる → ほおを まわって のどへ。左は ほぼ わに なり、右は 目じりで 切れる（1とうずつ ちがう）
    { L: [[-25.4, -71.6], [-28.6, -76], [-34, -78.6], [-40, -76.4], [-44.6, -69.6]], w: [1.6, 2.8, 3.3, 2.8, 1.4], c: SPB_CREAM, a: 0.97, soft: 0.5 },
    { L: [[-45, -68], [-45, -61], [-41.6, -55]], w: [1, 1.5, 2.8], c: SPB_CREAM, a: 0.88, soft: 0.6 },
    { L: [[-22.8, -71.6], [-20, -77], [-15, -80.6], [-9.4, -79], [-4.4, -73.4]], w: [1.5, 2.6, 3.5, 2.6, 0.8], c: SPB_CREAM, a: 0.97, soft: 0.5 },
    { L: [[-0.6, -66], [-3.6, -58.6], [-9, -53]], w: [0.5, 1.9, 3.4], c: SPB_CREAM, a: 0.8, soft: 0.65 },
    { L: [[-24.2, -73], [-24.4, -68], [-25, -62]], w: [1.5, 1.8, 4.2], c: [236, 218, 178], a: 0.96, soft: 0.45 },
    // ほおから あごの 下
    { L: [[-39, -54], [-38.6, -46], [-33, -39], [-27, -35]], w: [3.6, 5, 5, 4.4], c: [226, 202, 152], a: 0.95, soft: 0.5 }, { L: [[-9.6, -53], [-10, -46], [-15, -40], [-23, -35]], w: [3, 4.6, 5, 4.4], c: [226, 200, 148], a: 0.95, soft: 0.5 },
    // はなづらは うすい 黄ちゃ、上は すこし はいいろ
    { e: [-25, -52.4, 9.8, 9.6], c: [222, 198, 170], a: 0.97, soft: 0.3 }, { e: [-25, -59, 5, 5], c: [186, 166, 142], a: 0.5, soft: 0.8 },
    { L: [[-33, -48], [-26, -42.4], [-18, -47]], w: 3, c: [176, 148, 120], a: 0.6, soft: 0.9 },
    { e: [-33.8, -67.6, 3.8, 3], c: [28, 22, 22], a: 0.85, soft: 0.5 }, { e: [-14, -68.2, 3.8, 3], c: [28, 22, 22], a: 0.85, soft: 0.5 },
  ],
});
const SPB_HFLOW = flowOf([
  [-25, -56, -1.4], [-25, -70, -1.57], [-24, -86, -1.57], [-36, -84, -2.2], [-44, -72, 2.6], [-47, -58, 2.1], [-41, -48, 1.9], [-33, -40, 1.8], [-24, -36, 1.57], [-13, -40, 1.3], [-2, -50, 1], [5, -62, 0.8], [4, -76, -0.1], [-8, -88, -0.9],
  [-34, -52, 2.4], [-15, -52, 0.8], [-32, -62, 2.6], [-16, -62, 0.5], [-34, -76, -2.3], [-13, -76, -0.9],
]);
// まるく 小さい 耳。毛の 生えた ふちと くらい 中（のっぺりした 円だと ぬいぐるみの 耳に なる）
const SPB_EARS = [
  [[-36, -84], [-45, -81.6], [-51.6, -84.6], [-54, -91], [-51.4, -97], [-45.4, -99], [-38.6, -96.4], [-34, -90]],
  [[-4.6, -95], [-1.6, -100], [4.6, -101.8], [10.6, -98.6], [12.8, -92], [10, -85.4], [4, -80.6], [-5, -83]],
];
function spbEar(ctx, k) {
  const P = SPB_EARS[k];
  const R = once('spbEar' + k, () => relief({ base: P, step: 1.3, row: 0.9, tol: 3.2, color: [50, 45, 45], contrast: 0.8, cool: [0.86, 0.9, 1.02] }));
  const [cx, cy] = k ? [4.4, -91.6] : [-44.8, -90.4];
  paintRelief(ctx, R);
  shape(ctx, ell(cx, cy, 5, 5.2, 18), rgrad(ctx, cx, cy, 5.4, ['rgba(13,9,9,0.95)', 'rgba(16,12,12,0.8)', 'rgba(24,19,19,0)']));
  drawLocks(ctx, once('spbEarL' + k, () => locks(R, 60, 740 + k, (x, y) => Math.atan2(y - cy, x - cx) + (k ? 0.5 : -0.5), { len: (x, y) => (Math.hypot(x - cx, y - cy) < 4.4 ? 0 : 2.8), rim: 80, wide: 0.9, strands: 12, lean: 0.2 })));
}
function bark(ctx) {
  const R = once('spbBark', () => {
    const r = seeded(700);
    const along = (t) => [mix(-102, 92, t), mix(35, 83.6, t ** 0.7), mix(0.62, 0.2, t)]; // 枝の まんなか
    const cracks = Array.from({ length: 32 }, () => {
      const t = r();
      const [x, y, a] = along(t);
      const [v, l] = [(r() - 0.5) * mix(7, 15, t), 6 + r() * 13];
      return { L: [[x, y + v], [x + l * 0.5, y + v + Math.sin(a) * l * 0.5 + r() - 0.5], [x + l, y + v + Math.sin(a) * l + r() * 1.4]], w: 0.8 + r() * 0.8, h: 1 + r() * 1.6, groove: true };
    });
    return relief({
      base: SPB_TRUNK, step: 1.7, row: 0.9, tol: 3.4, color: [138, 118, 98], contrast: 0.95, cool: [0.88, 0.9, 1],
      relief: [...cracks, { e: [46, 77, 6, 4.4], h: 3 }, { e: [46, 77, 2.4, 1.8], h: -3.4 }, { e: [-70, 47, 4, 3], h: 2 }],
      paint: [
        ...Array.from({ length: 26 }, () => { const t = r(); const [x, y] = along(t); return { e: [x, y + (r() - 0.5) * 12, 3 + r() * 6, 1 + r() * 1.6, 0.3], c: r() < 0.5 ? [98, 82, 68] : [176, 164, 146], a: 0.3 + r() * 0.3, soft: 0.9 }; }),
        { L: [[-70, 54], [-30, 70], [10, 81], [92, 90]], w: 4, c: [74, 60, 52], a: 0.75, soft: 0.95 },
        { e: [-72, 42, 12, 3.4, 0.35], c: [104, 118, 58], a: 0.75, soft: 0.8 }, { e: [78, 77, 13, 3, 0.14], c: [104, 118, 58], a: 0.75, soft: 0.8 },
        { L: [[-46, 52], [-10, 64], [20, 70], [64, 76]], w: 4.4, c: [46, 38, 35], a: 0.8, soft: 0.95 }, // クマの 下の かげ
      ],
    });
  });
  paintRelief(ctx, R);
  drawHairs(ctx, once('spbBarkHair', () => hairs(R, 1500, 711, (x) => (x < -20 ? 0.4 : 0.17), { len: 7, light: 0.3, dark: 0.6 })), 0.35, 0.65);
  // こけ: みじかい 毛の ような 緑（平らな みどりの しみに しない）
  drawHairs(ctx, once('spbMoss', () => { const r = seeded(712); return ['96,112,48', '128,140,66', '70,84,38'].map((c) => [c, Array.from({ length: 110 }).flatMap(() => { const k = r() < 0.5; const x = k ? mix(-86, -58, r()) : mix(64, 94, r()); const y = (k ? 37 + (x + 84) * 0.36 : 73.6 + (x - 64) * 0.15) + r() * 2.6; const a = -1.57 + (r() - 0.5) * 1.8; const l = 1 + r() * 1.6; return [x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.4) * l, y + Math.sin(a + 0.4) * l]; })]); }), 0.4, 0.9);
}
function twig(ctx) {
  const P = snake([[-80, 47], [-89, 35], [-92, 18], [-94, -10], [-93, -40], [-94.6, -70], [-99, -103]], [15, 9, 7, 6.4, 6, 5, 1.8], 44);
  shape(ctx, P.outline, lgrad(ctx, -98, 0, -88.6, 0, ['#9c866c', '#806954', '#4c3c32']));
  within(ctx, P.outline, () => { const r = seeded(713); for (let q = 0; q < 46; q++) { const [x, y] = P.c[Math.floor(r() * 38)]; const u = (r() - 0.5) * 4; stroke(ctx, [[x + u, y], [x + u + 0.4, y - 3 - r() * 5]], r() < 0.6 ? 'rgba(50,38,30,0.5)' : 'rgba(196,178,152,0.4)', 0.4); } });
  // 先の 小さな 葉（木の 上だと わかる ように。3まいだけ）
  for (const [x, y, a, l] of [[-95, -78, -0.6, 13], [-97, -90, 2.4, 9], [-97.6, -95, -0.8, 10]]) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (u, v) => [x + (u * c - v * s) * l, y + (u * s + v * c) * l];
    shape(ctx, [at(0, 0), at(0.3, -0.2), at(0.64, -0.2), [...at(1, 0), 1], at(0.66, 0.18), at(0.3, 0.2)], lgrad(ctx, ...at(0.5, -0.2), ...at(0.5, 0.2), ['#8fa45a', '#6d8743', '#4c6433']));
    stroke(ctx, [at(0, 0), at(0.9, 0)], 'rgba(214,222,160,0.6)', 0.35);
  }
}
function spbFace(ctx) {
  const H = once('spbHead', SPB_FACE);
  // 顔は からだの わりに 大きい（すわった 高さの 0.37）。のどの ところを 中心に ひろげる
  ctx.save();
  ctx.translate(-21, -42);
  ctx.scale(1.12, 1.1);
  ctx.translate(21, 42);
  spbEar(ctx, 0);
  spbEar(ctx, 1);
  paintRelief(ctx, H);
  drawHairs(ctx, once('spbHeadHair', () => hairs(H, 3300, 721, SPB_HFLOW, { len: 2.8, light: 0.4, dark: 0.34, where: (x, y) => { const d = Math.hypot((x + 25) / 11, (y + 54) / 12); return d < 1 ? 0.3 : clamp(d * 0.6, 0.4, 1.2); } })), 0.26, 0.75);
  drawLocks(ctx, once('spbRuff', () => locks(H, 900, 722, SPB_HFLOW, { rim: 300, lean: 0.3, len: (x, y) => { const d = Math.hypot((x + 22) / 27, (y + 66) / 31); return d > 0.72 ? 6 * smooth((d - 0.72) / 0.2) * (y < -82 ? 0.6 : 1) : 0; }, wide: 1, strands: 10, key: (x, y) => -Math.hypot((x + 22) / 27, (y + 66) / 31) })));
  // はな: くろく ぬれた ひふ。上が ひろく 下が せまい。あなは「，」の 形で よこへ さける
  shape(ctx, [[-31, -58.6], [-28, -60], [-23, -60.2], [-19.8, -58.8], [-19.2, -56], [-21.4, -53.4], [-23.8, -52], [-25.4, -50.6], [-27.4, -52], [-30, -53.4], [-31.8, -56]], lgrad(ctx, -26, -60.6, -25, -50.6, ['#5f5556', '#332a2b', '#161112']));
  for (const s of [-1, 1]) shape(ctx, [[-25.5 + s * 1.1, -54.8], [-25.5 + s * 2.4, -56.4], [-25.5 + s * 4.2, -56.2], [-25.5 + s * 5.4, -54.4], [-25.5 + s * 3.8, -54.6], [-25.5 + s * 2.4, -53.4]], '#060404');
  stroke(ctx, [[-25.5, -56.6], [-25.5, -51]], 'rgba(10,7,7,0.6)', 0.5);
  stroke(ctx, [[-29.6, -58], [-26.6, -58.9], [-24.4, -58.8]], 'rgba(255,255,255,0.3)', 0.7);
  // 口: はしは 下がる（わらった 顔に しない）。くちびるの くろい ひふが 毛の 間から 少し 見える
  stroke(ctx, [[-25.4, -50.8], [-25.3, -47.6]], 'rgba(40,27,24,0.7)', 0.45);
  for (const [P, w] of [[[[-25.3, -47.4], [-28, -46.4], [-31, -45.8], [-33.8, -45.2]], 0.6], [[[-25.3, -47.4], [-22.4, -46.5], [-19.4, -46], [-16.8, -45.6]], 0.6], [[[-28.4, -44.6], [-25.3, -44.4], [-22, -44.7]], 0.9]]) stroke(ctx, P, 'rgba(46,31,28,0.72)', w);
  beastEye(ctx, -33.8, -67.2, 2.3, -0.06, { open: 0.78, iris: '#6a3f22', under: 'rgba(150,120,100,0.45)' });
  beastEye(ctx, -14, -67.8, 2.3, 0.06, { open: 0.78, iris: '#6a3f22', flip: -1, under: 'rgba(150,120,100,0.45)' });
  ctx.restore();
}
const spectacledBear = {
  group: 'bear', level: 2, similar: ['blackBear', 'sunBear', 'bear'],
  box: [-112, -109, 102, 97],
  draw(ctx) {
    const arm2 = once('spbArm2', () => spbPart({ base: SPB_ARM2, step: 2, dim: 0.86, relief: [{ e: [-66, -16, 14, 9, 0.2], h: 2 }, { e: [-79, -36, 6, 14], h: 2 }, { e: [-88, -61, 11, 6], h: 2.4 }, ...[[-98, -62], [-97, -58], [-95, -54.4]].map(([x, y]) => ({ L: [[x - 5, y + 0.6], [x, y], [x + 5, y - 1]], w: 0.9, h: 1, groove: true }))], paint: [{ e: [-38, -14, 14, 20], c: [22, 18, 19], a: 0.8, soft: 0.95 }] }));
    const leg2 = once('spbLeg2', () => spbPart({ base: SPB_LEG2, step: 2, dim: 0.74, relief: [{ e: [-50, 60, 8, 12, 0.3], h: 2 }], paint: [{ L: [[-30, 44], [-50, 62]], w: 9, c: [22, 18, 19], a: 0.7, soft: 0.95 }] }));
    const main = once('spbMain', SPB_MAIN);
    const far2 = flowOf([[-40, -20, 2.6], [-66, -16, 3.0], [-79, -34, 1.9], [-78, -58, 2.2], [-94, -60, 2.9]]);
    twig(ctx);
    bearClaws(ctx, [[-75.6, 88, 2.7, 7, 2.4], [-73.6, 91.4, 2.7, 7, 2.4], [-69, 93, 2.6, 6, 2.3]], ['#171110', '#3a2e28', '#8b7766']);
    paintRelief(ctx, leg2);
    drawLocks(ctx, once('spbLeg2L', () => locks(leg2, 260, 731, () => 2, { rim: 120, strands: 11, deepen: 0.66, sheen: 0.16, len: (x, y) => (y > 82 ? 2 : 6), wide: 1.3 })));
    bark(ctx);
    paintRelief(ctx, arm2);
    drawLocks(ctx, once('spbArm2L', () => locks(arm2, 440, 732, far2, { rim: 280, lean: 0.85, strands: 11, deepen: 0.66, sheen: 0.16, len: (x, y) => (x < -84 && y < -48 ? 2.4 : 6), wide: 1.3, key: (x, y) => y })));
    bearClaws(ctx, [[-98.6, -66, 2.9, 8, 2.5, -1.2], [-102, -62.6, 2.8, 8.4, 2.6, -1.3], [-102.6, -58.6, 2.7, 8.4, 2.6, -1.4], [-100.6, -54.4, 2.5, 7.6, 2.5, -1.3]], ['#171110', '#3a2e28', '#8b7766']);
    paintRelief(ctx, main);
    // うでの 毛は さいごに かぶせる（いっしょに 生やすと、うでと ひざの さかいが 毛に うもれて 見えなく なる）
    const coat = (x, y) => (Math.hypot((x + 21) / 26, (y + 68) / 28) < 1 ? 0 : (x < -40 && y > 44) || (x < -12 && y > 60) ? 2.4 : 7);
    const fur = { len: coat, lean: 0.55, wide: 1.5, strands: 9, deepen: 0.62, sheen: 0.2 };
    drawLocks(ctx, once('spbL', () => locks(main, 1850, 733, SPB_FLOW, { ...fur, rim: 560, on: (k) => k !== 2 })));
    drawLocks(ctx, once('spbBib', () => locks(main, 340, 734, SPB_FLOW, { area: [-48, -46, -6, 4], len: () => 7, wide: 1.1, strands: 12, deepen: 0.66 })));
    drawLocks(ctx, once('spbArmL', () => locks(main, 1200, 735, SPB_FLOW, { ...fur, rim: 460, sheen: 0.3, area: [-54, -40, 44, 62], on: (k) => k === 2 })));
    bearClaws(ctx, [[-36, 58, 2.1, 8, 2.6], [-41, 58.6, 2.2, 8.6, 2.7], [-46, 57.6, 2.3, 9, 2.8], [-50, 54.6, 2.5, 9, 2.7], [-51.6, 50, 2.7, 8, 2.5]], ['#171110', '#3a2e28', '#8b7766']);
    bearClaws(ctx, [[-10, 72.6, 2.2, 7, 2.5], [-15, 72, 2.3, 7.6, 2.6], [-19.6, 70.4, 2.4, 8, 2.7], [-23, 67.4, 2.6, 7.6, 2.6], [-23.4, 63, 2.8, 7, 2.4]], ['#171110', '#3a2e28', '#8b7766']);
    spbFace(ctx);
  },
};

// ---------- ナマケグマ ----------
// 写真（ななめ前から あるいて くる おとな 3まい）で はかった 比 → 絵:
//   たてがみを のぞいた 顔の はば ÷ かたの 高さ 0.32 → 0.30、目〜くちびる ÷ 顔の はば 0.72 → 0.76、はなづらの はば 0.47 → 0.47、目の あいだ 0.37 → 0.37、
//   ひじの 下の うで ÷ かたの 高さ 0.20 → 0.20、つめ（7〜8センチ）÷ かたの 高さ 0.10 → 0.09。
// 前の 絵は よこむきで、あしの あいだに 毛が ういて いた。ななめ前から 見た すがたに して、顔・むねの V・つめを いちどに 見せる。
// あたまは かたより 低く、上げた 前足は 手くびから 内むきに たれる（この クマの 歩きかた）
const SLB_BODY = [
  [-44, -58], [-28, -73], [-8, -84], [12, -89], [34, -86], [54, -77], [72, -62], [84, -44], [91, -22], [93, 0], [95, 18], [96.6, 34], [95, 48], [93, 58], [94, 66], [89, 71.4], [76, 72.6], [64, 71.6], [60, 67], [64, 60], [69, 50], [68, 36], [60, 22], [48, 15],
  [36, 17], [24, 20], [10, 27], [-6, 31], [-22, 31], [-38, 26], [-50, 15], [-57, 2], [-62, -16], [-62, -36], [-54, -50],
];
const SLB_FORE = [
  [-14, -34], [0, -44], [18, -42], [31, -26], [36, -4], [37, 16], [34, 34], [30, 48], [27, 60], [28, 70], [24, 78], [11, 81], [-6, 81.4], [-17, 79.6], [-19, 74], [-10, 67.6], [-2, 61], [1, 50], [-1, 36], [-6, 20], [-12, 4], [-17, -16],
];
// 上げた 前足: うでを 前へ ふり出し、手くびから 先は 内むきに たれる
const SLB_LIFT = [
  [-37, -4], [-37, 12], [-39, 26], [-42.6, 36], [-44, 45], [-43, 54], [-46, 61], [-56, 63.6], [-66, 60], [-71.4, 50], [-74.4, 38], [-75, 24], [-70, 9], [-60, -3], [-48, -8],
];
const SLB_HIND2 = [[62, 4], [64, 22], [60, 38], [57, 50], [57, 60], [52, 65.6], [40, 67], [29, 66], [28, 61], [35, 56], [39, 47], [38, 34], [34, 20], [34, 2]];
const SLB_COAT = [50, 48, 51];
const slbPart = (o) => relief({ step: 1.95, row: 1.1, tol: 3.8, color: SLB_COAT, cool: [0.88, 0.91, 1.02], warm: [1.03, 1, 0.97], contrast: 0.9, ...o });
const SLB_CREAM = [226, 206, 162];
const SLB_MAIN = () => slbPart({
  base: SLB_BODY,
  over: [
    { pts: [[70, -40], [84, -36], [93, -16], [94, 4], [95, 18], [96.6, 34], [95, 48], [93, 58], [94, 66], [89, 71.4], [76, 72.6], [64, 71.6], [60, 67], [64, 60], [69, 50], [67, 36], [58, 20], [52, 2], [56, -22]], root: [72, -44, 78, 0], rise: 2, k2: 0.5 },
    { pts: SLB_LIFT, root: [-34, -8, -46, 22], lift: 8, out: 1, relief: [{ e: [-56, 20, 10, 15, 0.3], h: 2.4 }, { e: [-57, 52, 9, 7], h: 2 }] },
    { pts: SLB_FORE, root: [6, -50, 8, 2], lift: 13, out: 1, relief: [{ e: [10, -18, 14, 16], h: 3 }, { e: [18, 20, 10, 18, 0.2], h: 2.4 }, { e: [4, 74, 14, 5], h: 1.6 }] },
  ],
  relief: [
    { e: [14, -68, 22, 12, 0.1], h: 4 }, { e: [56, -36, 18, 22], h: 2.6 }, { L: [[40, -74], [46, -48], [42, -20], [44, 6]], w: 7, h: 2.2, groove: true }, { e: [-24, 10, 14, 14], h: 3 },
  ],
  paint: [
    { L: [[-20, -76], [14, -84], [52, -74], [80, -48]], w: 9, c: [84, 81, 84], a: 0.55, soft: 0.95 }, { e: [56, -30, 16, 20], c: [74, 71, 74], a: 0.5, soft: 0.95 }, { on: 3, e: [12, -14, 13, 22], c: [78, 75, 78], a: 0.55, soft: 0.95 },
    { on: 0, L: [[38, -40], [44, -10], [38, 14]], w: 7, c: [26, 23, 25], a: 0.7, soft: 0.95 }, { on: 0, L: [[-58, -20], [-30, -4], [-10, -10]], w: 10, c: [22, 19, 21], a: 0.8, soft: 0.95 },
    { on: 0, L: [[-7, 4], [-4, 20], [0, 30]], w: 4, c: [22, 19, 21], a: 0.7, soft: 0.95 },
    // むねの もよう（はばの ひろい V。左右で 太さと 長さが ちがう）
    { L: [[-40, -6], [-38, 6], [-32, 17], [-25.6, 23.4]], w: [3.4, 5, 4, 1.4], c: SLB_CREAM, a: 0.97, soft: 0.45 }, { L: [[-9.6, -4], [-12, 6], [-18, 16], [-25, 23.4]], w: [2.4, 3.8, 3.8, 1.4], c: SLB_CREAM, a: 0.97, soft: 0.45 },
  ],
});
const SLB_FLOW = flowOf([
  [-30, -70, 0.1], [-8, -80, 0.4], [20, -82, 0.6], [50, -74, 0.8], [76, -52, 1.1], [90, -20, 1.4], [92, 20, 1.6], [84, 50, 1.7], [60, -30, 1.3], [40, -50, 1.1], [46, 0, 1.5], [20, 16, 1.5], [10, -30, 1.3], [16, 4, 1.5], [10, 40, 1.7], [6, 64, 2],
  [-10, 76, 2.9], [-30, 0, 1.6], [-26, 22, 1.5], [-46, 10, 1.9], [-60, 24, 1.9], [-54, 46, 1.6], [-60, -20, 2.1], [-56, -44, 2.6],
]);
const SLB_HEAD = [
  [-53, -75.0], [-63, -73.6], [-71.6, -67.0], [-76.6, -57.0], [-77, -46.6], [-74.4, -38.0], [-72.6, -28.4], [-72.8, -18.6], [-72.8, -10.6], [-69.6, -4.6], [-63.6, -1.2], [-56.6, -2.0], [-52, -7.2], [-48.6, -14.6], [-43, -20.0], [-35, -27.0], [-28.4, -35.0], [-26, -47.0], [-30, -60.0], [-40, -71.0],
];
const SLB_FACE = () => relief({
  base: SLB_HEAD, step: 1, row: 0.75, tol: 3.2, color: [51, 48, 50], cool: [0.9, 0.92, 1], warm: [1.03, 1, 0.97], contrast: 0.74, ao: 0.1, k: 0.9,
  relief: [
    { e: [-61, -28, 8, 17, -0.06], h: 4.6 }, { e: [-62.6, -11, 10, 8], h: 3.4 }, // 長い はなづら
    { e: [-70, -44.6, 4.6, 2.6, 0.2], h: 1.8 }, { e: [-50, -46.6, 7, 3, -0.2], h: 2.4 }, { e: [-70.4, -39.6, 2.8, 2.6], h: -1.4 }, { e: [-50.6, -40.6, 3.6, 3], h: -2 },
    { e: [-37, -42, 8, 11], h: 2 }, { L: [[-48, -33], [-45, -27], [-47.6, -19]], w: 2.4, h: 1.4, groove: true }, { e: [-54, -62, 13, 9], h: 1.6 },
    { L: [[-66, -24], [-60, -25.4], [-54, -23.6]], w: 1, h: 0.5, groove: true }, { L: [[-66.4, -20.6], [-60, -22], [-53, -20]], w: 1, h: 0.5, groove: true },
  ],
  paint: [
    { e: [-53, -62, 18, 12], c: [78, 75, 78], a: 0.5, soft: 0.95 },
    { L: [[-59.6, -56], [-60.4, -47], [-60.6, -38], [-61.6, -23], [-62.6, -10]], w: [2.6, 5, 9.6, 12, 12], c: [214, 203, 188], a: 0.97, soft: 0.34 },
    { e: [-50, -31, 5.4, 6.4, 0.3], c: [204, 190, 172], a: 0.85, soft: 0.6 },
    { e: [-62, -27, 7, 9], c: [172, 165, 160], a: 0.55, soft: 0.95 }, // はなづらの 上は 青みの はいいろ
    { L: [[-71, -8.6], [-64, -2.6], [-55, -5.6]], w: 3, c: [150, 130, 120], a: 0.6, soft: 0.9 },
    { e: [-70.6, -39.6, 3, 2.8], c: [60, 50, 48], a: 0.75, soft: 0.6 }, { e: [-50.4, -40.4, 4, 3.2], c: [60, 50, 48], a: 0.75, soft: 0.6 },
  ],
});
const SLB_HFLOW = flowOf([
  [-60, -50, -1.6], [-60, -66, -1.6], [-70, -66, -2.4], [-76, -52, 2.8], [-75, -40, 2.1], [-44, -66, -0.8], [-32, -56, -0.1], [-28, -42, 0.5], [-34, -30, 1.1], [-46, -24, 1.4], [-48, -50, -0.7], [-44, -40, 0.3], [-46, -32, 1], [-62, -26, 1.5],
]);
// みみ: まるい 耳の まわりに 長い 毛の ふさ（頭の 毛と つながって たてがみに 見える）
const slbEar = (o) => relief({ base: o, step: 1.5, row: 1, tol: 3.2, color: [50, 46, 48], contrast: 0.8, cool: [0.84, 0.9, 1.06] });
const SLB_EAR1 = [[-24, -50], [-28, -62], [-26, -73], [-18, -79], [-8, -77], [-3, -68], [-5, -57], [-13, -49]];
const SLB_EAR2 = [[-72, -50], [-82, -49], [-89, -54], [-91, -63], [-86, -71], [-77, -73], [-70, -68], [-68, -58]];
function slbHead(ctx) {
  const H = once('slbHead', SLB_FACE);
  const [e1, e2] = [once('slbEar1', () => slbEar(SLB_EAR1)), once('slbEar2', () => slbEar(SLB_EAR2))];
  const away = (x, y) => Math.hypot(x + 54, y + 44);
  const out = (x, y) => Math.atan2(y + 44, x + 54);
  for (const [R, s, cx, cy, a0] of [[e2, 751, -80, -61, -2.7], [e1, 752, -14, -63, -0.5]]) {
    paintRelief(ctx, R);
    shape(ctx, ell(cx, cy + 1, 6, 6.6, 16), rgrad(ctx, cx, cy + 1, 7, ['rgba(12,9,10,0.95)', 'rgba(16,12,13,0.7)', 'rgba(20,16,17,0)']));
    // 耳の 毛は 外むき → 下へ たれる（まっすぐ 放射に すると くりの いがに 見える）
    drawLocks(ctx, once('slbEarL' + s, () => locks(R, 260, s, (x, y) => { const a = Math.atan2(y - cy, x - cx); return Math.atan2(Math.sin(a) + Math.sin(a0) * 0.5 + 0.42, Math.cos(a) + Math.cos(a0) * 0.5); }, { len: (x, y) => 6 + Math.max(0, y - cy + 4) * 0.7, rim: 200, wide: 1.5, strands: 12, spread: 0.5, key: (x, y) => -y })));
  }
  paintRelief(ctx, H);
  drawHairs(ctx, once('slbHeadHair', () => hairs(H, 2500, 761, SLB_HFLOW, { len: 3, light: 0.4, dark: 0.34, where: (x, y) => (Math.abs(x + 61) < 13 && y > -36 ? 0.25 : 1) })), 0.26, 0.75);
  drawLocks(ctx, once('slbRuff', () => locks(H, 900, 762, (x, y) => { const a = out(x, y); return Math.atan2(Math.sin(a) + 0.55, Math.cos(a)); }, {
    len: (x, y) => { const d = Math.hypot((x + 52) / 25, (y + 48) / 27); return (d < 0.66 || (x < -46 && y > -32) || (x < -66 && y > -42)) ? 0 : 9 * smooth((d - 0.6) / 0.3); }, wide: 1.4, strands: 12, rim: 130, lean: 0.2, key: (x, y) => -away(x, y),
  })));
  ctx.save();
  ctx.translate(0, 3.4); // 口さきは 目から とおい（目〜くちびるが 頭の はばの 0.75）
  // はなと、よく うごく くちびる（はなの 下が すぐ やわらかい 上くちびる。口の はしは 下げる）
  shape(ctx, [[-72.4, -18.4], [-70, -21.4], [-65, -22.6], [-60, -21.6], [-56.8, -18.6], [-57.4, -15], [-60.6, -12.8], [-64.6, -11.6], [-69, -12.6], [-72.4, -15]], lgrad(ctx, -65, -22.6, -64, -11.6, ['#675d60', '#322a2c', '#171314']));
  for (const s of [-1, 1]) shape(ctx, [[-64.9 + s * 1.3, -16], [-64.9 + s * 2.8, -18.2], [-64.9 + s * 5, -18], [-64.9 + s * 6.4, -16], [-64.9 + s * 4.4, -16.2], [-64.9 + s * 2.8, -14.6]], '#060404');
  stroke(ctx, [[-64.9, -18], [-64.9, -12]], 'rgba(10,7,7,0.55)', 0.5);
  stroke(ctx, [[-69.6, -20], [-66, -21.2], [-62.6, -21]], 'rgba(255,255,255,0.3)', 0.8);
  stroke(ctx, [[-72.6, -9], [-69, -9.4], [-64, -9.6], [-58.6, -9.4], [-54, -10], [-50.4, -12.6], [-48.4, -15.4]], 'rgba(44,29,28,0.7)', 0.8);
  stroke(ctx, [[-69, -7.2], [-64, -6.8], [-58.4, -7.4]], 'rgba(236,214,204,0.4)', 1);
  ctx.restore();
  beastEye(ctx, -70.6, -39.4, 1.7, -0.2, { open: 0.76, iris: '#6a3f22', under: 'rgba(200,180,160,0.4)' });
  beastEye(ctx, -50.6, -40.2, 1.9, 0.12, { open: 0.76, iris: '#6a3f22', flip: -1, under: 'rgba(200,180,160,0.45)' });
}
const IVORY = ['#6d5a42', '#e3d5b4', '#fbf5e4'];
const slothBear = {
  group: 'bear', level: 3, similar: ['blackBear', 'sunBear', 'spectacledBear'],
  box: [-103, -95, 104, 88],
  draw(ctx) {
    const main = once('slbMain', SLB_MAIN);
    const hind = once('slbHind', () => slbPart({ base: SLB_HIND2, step: 2, dim: 0.72, relief: [{ e: [48, 40, 8, 10], h: 2 }], paint: [{ L: [[36, 6], [58, 12]], w: 14, c: [20, 17, 19], a: 0.85, soft: 0.95 }] }));
    shape(ctx, ell(12, 77.6, 88, 5.4, 40, -0.075), 'rgba(70,58,44,0.13)'); // おくの あしほど 上に つくので、かげも かたむける（まっすぐだと うしろあしが ういて 見えた）
    bearClaws(ctx, [[31, 64, 2.7, 6, 2], [34, 66, 2.7, 6, 2], [38, 67, 2.6, 5.4, 2], [43, 67, 2.4, 4.6, 1.8]], IVORY);
    paintRelief(ctx, hind);
    drawLocks(ctx, once('slbHindL', () => locks(hind, 300, 741, () => 1.7, { rim: 130, strands: 11, len: (x, y) => (y > 56 ? 2 : 8), wide: 1.4 })));
    paintRelief(ctx, main);
    bearClaws(ctx, [[64, 69.6, 2.8, 7.4, 2.3], [68, 71.4, 2.7, 7.4, 2.4], [73, 72.2, 2.6, 7, 2.4], [78, 72.4, 2.5, 6, 2.2]], IVORY);
    drawLocks(ctx, once('slbL', () => locks(main, 2650, 742, SLB_FLOW, { rim: 760, lean: 0.35,
      len: (x, y) => (Math.hypot((x + 50) / 24, (y + 46) / 24) < 1 ? 0 : y > 62 ? 2.6 : y > 50 ? 6 : x < -8 && x > -40 && y > -12 && y < 26 ? 4.6 : x < -20 && y > -16 ? 7 : x < 34 && y < -20 ? 14 : 11), wide: 1.9, strands: 10,
    })));
    // かたの こぶと くびの うしろは 毛が いちばん 長く、さか立って 見える
    drawLocks(ctx, once('slbMane', () => locks(main, 0, 743, SLB_FLOW, { rim: 420, lean: 0.75, len: (x, y) => (x > -34 && x < 74 && y < -52 ? 13 : 0), wide: 2, strands: 12, spread: 0.5 })));
    bearClaws(ctx, [[-17, 76, 2.9, 12, 3.2], [-14, 79, 2.8, 13, 3.4], [-8, 80.6, 2.7, 13, 3.4], [-1, 81, 2.6, 12, 3.3], [6, 81, 2.4, 9, 3]], IVORY);
    bearClaws(ctx, [[-67, 57, 1.95, 11, 3, 0.9], [-62.4, 60.6, 1.72, 13.6, 3.2, 0.7], [-57, 62.2, 1.66, 14.8, 3.4, 0.55], [-51.6, 61.4, 1.42, 14, 3.2, 0.7], [-46.6, 57.6, 1.4, 11, 2.9, 0.4]], IVORY);
    slbHead(ctx);
  },
};

export const SPECIES = { spectacledBear, slothBear };
export const MARK_POINTS = {
  spectacledBear: [[-36, -81, -1], [16, -12, 1], [-31, -26, -1], [8, -96, 1]],
  slothBear: [[40, -60, 1], [-62, -22, -1], [-58, 70, -1], [-18, 15, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
