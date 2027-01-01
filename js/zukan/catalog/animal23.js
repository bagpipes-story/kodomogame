// catalog/animal23.js — どうぶつの ずかん画: カバ・クロサイ（v0.61.0 で 写真と くらべて はじめから 描きなおし）
// まえの 絵は「たるに ぼうを 4本 つけた」同じ りんかくで、カバは 赤い すきまに 歯が 1本、クロサイは つまむ くちびるが 見えなかった。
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

// ---------- はだかの ひふ（カバ・クロサイで 使う） ----------
// ひびの あみ: むきを すこしずつ かえながら のびる ぎざぎざの 線を、たてと よこに かさねる。
//   みじかい まっすぐな 線を ちらすと 毛皮に 見えて しまう
function crackle(ctx, key, R, n, seed, flow, { len = 1.3, alpha = 0.26, width = 0.17, pale = 0.14 } = {}) {
  const sets = once(key, () => {
    const rnd = seeded(seed);
    const [x0, y0, x1, y1] = R.area;
    const out = [[], []];
    for (let q = 0; q < n; q++) {
      let [x, y] = [mix(x0, x1, rnd()), mix(y0, y1, rnd())];
      const cross = rnd() < 0.45;
      const P = [];
      for (let i = 0; i < (cross ? 4 : 7) && R.deep(x, y); i++) {
        P.push(x, y);
        const a = flow(x, y) + (cross ? 1.45 : 0) + (rnd() - 0.5) * 1.5;
        const l = len * (0.5 + rnd());
        x += Math.cos(a) * l;
        y += Math.sin(a) * l;
      }
      if (P.length > 4) out[rnd() < 0.5 ? 0 : 1].push(P);
    }
    return out;
  });
  ctx.lineJoin = 'bevel';
  ctx.lineCap = 'butt';
  sets.forEach((list, q) => {
    for (const [d, c] of q ? [[0, `rgba(30,20,24,${alpha})`]] : [[0.24, `rgba(246,232,222,${pale})`], [0, `rgba(30,20,24,${alpha})`]]) { // うすい 光は 太い ひびだけ（細い ほうにも 入れると 描く 時間が のびる）
      ctx.beginPath();
      for (const P of list) for (let i = 0; i < P.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](P[i] + d * 0.5, P[i + 1] + d);
      ctx.strokeStyle = c;
      ctx.lineWidth = width * (q ? 1 : 1.7);
      ctx.stroke();
    }
  });
}
// 大きい しわ: くらい 線の すぐ 下（光の あたる がわ）に うすい 線を そえて、へこみに 見せる。まんなかが 太く 両はしは きえる
function wrinkle(ctx, list, { dark = 'rgba(28,18,24,0.5)', light = 'rgba(236,216,210,0.22)', w = 0.6 } = {}) {
  for (const [d, c, k] of [[0.55, light, 1], [0, dark, 1]]) {
    ctx.beginPath();
    for (const L of list) {
      const P = dense(L, 4, false);
      const n = P.length - 1;
      const at = (i, s) => { const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(n, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const h = s * w * 0.5 * k * Math.sin((i / n) * PI) ** 0.7; return [P[i][0] + d * 0.5 - ((b[1] - a[1]) / l) * h, P[i][1] + d + ((b[0] - a[0]) / l) * h]; };
      for (let i = 0; i <= n; i++) ctx[i ? 'lineTo' : 'moveTo'](...at(i, 1));
      for (let i = n; i >= 0; i--) ctx.lineTo(...at(i, -1));
      ctx.closePath();
    }
    ctx.fillStyle = c;
    ctx.fill();
  }
}
// ふぞろいな しみ・どろ・つやの かけら: [x, y, よこの ひろがり, たての ひろがり, 数, 大きさ, かたむき] の まわりに ちらす。まんなかほど 多い
const flecks = (seed, list, flat = 0.6) => { const rnd = seeded(seed); return list.flatMap(([x, y, w, h, n, size, rot = 0]) => Array.from({ length: n }, () => {
  const [a, d, r] = [rnd() * 6.3, rnd() ** 0.7, size * (0.25 + rnd() ** 2.4 * 0.95)];
  const [u, v] = [Math.cos(a) * d * w, Math.sin(a) * d * h];
  const [c, s] = [Math.cos(rot), Math.sin(rot)];
  return [x + u * c - v * s, y + u * s + v * c, r * (0.7 + rnd() * 0.7), r * flat * (0.6 + rnd() * 0.6), rot + (rnd() - 0.5) * 0.9];
})); };
function dabs(ctx, list, color, R) {
  ctx.beginPath();
  for (const [x, y, rx, ry, a] of list) { if (R && !R.deep(x, y)) continue; ctx.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); ctx.ellipse(x, y, rx, ry, a, 0, PI * 2); }
  ctx.fillStyle = color;
  ctx.fill();
}

// ---------- カバ ----------
// 写真（りくに 立つ 母おや 1まい・口を あけた ところ 3まい・水から 出た 顔 2まい）で はかった 比 → この 絵:
//   せなか〜足うら 1 に たいして、おなかの 下の すきま 0.17〜0.2 → 0.22（影でも あしが 見える ように すこし 高く）、あしの 太さ 0.16 → 0.17、足の はば 0.2 → 0.22、
//   みみの 高さ 0.085 → 0.12、目〜みみ 0.14 → 0.15。口の ひらき（上くちびる〜あご）は せなかの 高さの 0.76、手前に 出る ぶん 大きく → 0.87。
//   下の きばは 口の ひらきの 0.18 → 0.25（オス）。下あごの はばは あたまの 長さの 0.54。
// しせい: なわばりを まもる ときの「おおあくび」。口は 赤い 板に しない: てまえの くちびる → うねの ある 上あご → のど → むこうの ほおの まく → した の 順に おくゆきを つける。
//   口の 前は 白い まま に して、影でも 大きな 口と きばが 見える ように した。
const HIP_K = (pts) => pts.map(([x, y, c]) => [-36 + (x + 36) * 0.92, -27 + (y + 27) * 0.92, ...(c ? [c] : [])]);
// 口の ふち（てまえ）: 上くちびるの さき → てまえの くちびるの 下 → ほお → 下あごの ふち → 下くちびるの さき
const HIP_LIP = HIP_K([[-97, -69], [-90.4, -72.6], [-82, -71.4], [-75, -65.6], [-70.4, -58.4], [-66, -53.4], [-61, -52.6], [-58, -48], [-56.8, -38], [-55, -28], [-54.6, -18], [-57, -9.6], [-62.6, -4.4], [-71, -1.6], [-81, -1.4], [-91, -3.6], [-99, -8.4]]);
const HIP_BODY = [
  ...HIP_K([[-38, -55.6], [-42.4, -61], [-47.4, -62.6], [-52, -61.4], [-55.4, -62.6], [-59, -68.4], [-62, -76], [-65.6, -82.6], [-71, -86.4], [-77, -87], [-84, -86.6], [-92, -83], [-97.6, -76.6], [-99.4, -71]]),
  ...HIP_LIP,
  ...HIP_K([[-102.4, -5], [-101.4, 2], [-95, 8.4], [-85, 12], [-74, 13.4], [-63, 13.6]]),
  [-52, 11.6], [-44.6, 14.6], [-41, 21],
  // まえあし（てまえ）
  [-39, 30], [-38.4, 39], [-38.6, 47], [-41, 54], [-43.6, 59], [-43, 62.4, 1], [-19, 62.4, 1], [-18, 56], [-18.4, 49], [-17, 41], [-13, 33],
  // おなか（たれる）
  [-4, 33], [8, 36.6], [22, 38.6], [36, 37.6], [48, 33.4],
  // うしろあし（てまえ）
  [55, 37], [58.4, 44], [57.6, 52], [54, 58], [53.6, 62.4, 1], [77, 62.4, 1], [77, 57], [77.6, 50.6], [81.6, 44], [83.6, 37.6], [88, 26], [92.6, 11], [94.4, -6], [91.6, -21],
  // しり → せなか → かた → うなじ
  [83, -32.6], [70, -38.6], [54, -43], [37, -43.8], [21, -42.4], [8, -40.6], [-4, -40.6], [-15, -43], [-25, -47.2], [-32, -51],
];
// 口の 中: 上あご（うね・はぐき）→ むこうの ほおの まく → 下あごの 中。てまえの くちびるの 下に かくれる ところまで 広げて おく
const HIP_IN = HIP_K([[-98, -73], [-97, -68], [-92.6, -60.6], [-85.6, -52], [-80, -42], [-77.6, -31], [-78.6, -22], [-84, -15.6], [-92, -12.4], [-99.6, -9], [-98, -2], [-84, 3], [-66, 1], [-52, -6], [-49, -24], [-54, -44], [-62, -60], [-74, -76], [-90, -80]]);
const HIP_MOUTH = () => relief({
  base: HIP_IN, step: 0.9, row: 0.6, tol: 2, color: [204, 142, 136], contrast: 0.72, ao: 0.12,
  cool: [0.92, 0.84, 0.88],
  relief: [
    // 上あごの 前（まるい はぐき）と よこの うね
    { e: [...HIP_K([[-85, -67]])[0], 9, 6, 0.3], h: 3 },
    ...Array.from({ length: 9 }, (_, q) => { const t = q / 8; const [x, y] = [mix(-82.6, -67, t), mix(-61, -35, t)]; return { L: HIP_K([[x - 6 + t * 2, y + 5 - t], [x - 1, y - 0.6], [x + 6, y - 4 + t * 2]]), w: 0.9, h: 1, groove: true }; }),
    // ほおの まく: たてに のびる ひだ
    { L: HIP_K([[-64, -48], [-61.6, -34], [-61, -20], [-64, -8]]), w: 1.6, h: 1.8, groove: true },
    { L: HIP_K([[-79, -43], [-75, -31], [-75.6, -20], [-82, -11]]), w: 1.6, h: 1.8, groove: true },
    { L: HIP_K([[-76, -40], [-72, -29], [-72.6, -18]]), w: 1.4, h: 1.2, groove: true },
    { e: [...HIP_K([[-67.4, -27]])[0], 4.4, 10, 0.06], h: -4 }, // のど
    // した
    { e: [...HIP_K([[-71, -12]])[0], 11, 5, -0.2], h: 5 }, { L: HIP_K([[-63, -19], [-72, -13.4], [-81, -9.6]]), w: 0.9, h: 1.3, groove: true }, { L: HIP_K([[-62, -4.6], [-72, -5], [-82, -5.6], [-83.6, -10], [-78, -16], [-70, -22]]), w: 1.1, h: 1.8, groove: true },
    { e: [...HIP_K([[-93, -7.4]])[0], 5, 3.4, 0], h: 1.8 }, // 下の はぐき
  ],
  paint: [
    { L: HIP_K([[-76, -52], [-70, -38], [-67, -26]]), w: [4, 7, 8], c: [150, 74, 76], a: 0.55, soft: 0.95 },
    { e: [...HIP_K([[-67, -26]])[0], 6, 13, 0.05], c: [84, 28, 34], a: 0.92, soft: 0.85 },
    { e: [...HIP_K([[-71.4, -11.6]])[0], 11, 5, -0.2], c: [222, 138, 140], a: 0.85, soft: 0.5, wet: 1.12 },
    { e: [...HIP_K([[-86, -66]])[0], 10, 5, 0.3], c: [222, 166, 158], a: 0.6, soft: 0.8, wet: 1.25 },
    { L: HIP_K([[-62, -58], [-57, -40], [-55, -20], [-60, -6]]), w: 3, c: [120, 62, 66], a: 0.5, soft: 0.95 },
  ],
});
const HIP_COAT = () => relief({
  base: HIP_BODY, step: 1.5, row: 0.9, tol: 3.2, color: [117, 102, 108], cool: [0.9, 0.88, 1], warm: [1.05, 1, 0.97], contrast: 0.86,
  relief: [
    // あごの つけねの 大きな 筋肉（カバの 顔の うしろ半分）
    { e: [-37, -14, 13, 22, 0.1], h: 7 }, { e: [-40, 2, 12, 9], h: 3 },
    { L: [[-30, -44], [-21.6, -30], [-19, -12], [-22, 4], [-31, 15]], w: 3.4, h: 3.4, groove: true },
    { L: [[-20, -41], [-10, -28], [-7, -10], [-11, 8]], w: 3, h: 2.1, groove: true },
    { L: [[-9, -38], [1, -26], [3, -12]], w: 3, h: 1.2, groove: true },
    { L: [[-36, 12], [-31, 18], [-25, 20]], w: 2, h: 1.6, groove: true },
    // 目の こぶ・はなの こぶ・くちびるの ふくらみ
    { e: [...HIP_K([[-47.6, -57]])[0], 6, 5], h: 3.6 }, { e: [...HIP_K([[-71, -81]])[0], 5, 3.6, 0.5], h: 2.6 },
    { e: [...HIP_K([[-64.6, -66]])[0], 6, 8, -0.5], h: 3.2 }, { e: [...HIP_K([[-88, -79]])[0], 9, 4.4, -0.1], h: 2.6 },
    { L: HIP_K([[-58, -66], [-54, -56], [-50, -46], [-48, -34]]), w: 2.6, h: 1.6, groove: true },
    { e: [...HIP_K([[-86, 6]])[0], 12, 4.6, 0.1], h: 2.4 }, { L: HIP_K([[-62, 1], [-56, 6], [-50, 7]]), w: 1.6, h: 1.4, groove: true },
    // かた・ひじ・もも（かたまりとして もり上げる）
    { e: [-18, -4, 14, 26, 0.12], h: 4 }, { e: [-28, 24, 11, 12, 0.1], h: 3 }, { e: [74, -4, 17, 26, 0.1], h: 5.5 }, { e: [67, 30, 11, 11], h: 2.4 },
    { L: [[-14, 32], [-10, 22], [-4, 12], [-1, -4]], w: 4, h: 2, groove: true },
    // どう: あばらの まるみ・おなかの たるみ・こしの くぼみ
    { e: [22, -4, 26, 24], h: 6 }, { e: [24, 28, 24, 9], h: 3 },
    { L: [[50, 32], [46, 16], [47, -2], [53, -20]], w: 5, h: 2.4, groove: true },
    { L: [[4, 30], [6, 12], [4, -8]], w: 5, h: 1.6, groove: true },
    { L: [[52, 34], [42, 31], [34, 34]], w: 2, h: 1.1, groove: true }, { L: [[-10, 32], [0, 27], [10, 30]], w: 2, h: 1.1, groove: true },
    { L: [[18, -36], [24, -22], [24, -6]], w: 4, h: 0.7, groove: true },
    { L: [[90, 14], [82, 18], [74, 17]], w: 1.8, h: 1, groove: true }, { L: [[86, 27], [78, 30], [70, 28]], w: 1.6, h: 0.9, groove: true },
    // ひざ・足くび
    { L: [[-38, 38], [-29, 41], [-19, 38]], w: 1.4, h: 1, groove: true }, { L: [[-38, 43], [-29, 46], [-19, 43]], w: 1.4, h: 0.9, groove: true },
    { L: [[57, 46], [67, 49], [78, 46]], w: 1.5, h: 1, groove: true },
    { e: [-29, 52, 8, 5], h: 1.6 }, { e: [67, 53, 8, 5], h: 1.6 },
    // ゆび（4本）
    ...[[-40, 59, 3], [-33.6, 60, 3.2], [-26.6, 60, 3], [-21, 59.4, 2.2], [57, 59, 3], [63.4, 60, 3.2], [70, 60, 3], [75, 59.4, 2.2]].map(([x, y, r]) => ({ e: [x, y, r, 3.4], h: 1.6 })),
  ],
  paint: [
    { L: [[-12, -40], [8, -36], [36, -40], [62, -39], [84, -30]], w: 11, c: [92, 82, 90], a: 0.75, soft: 0.95 }, { L: [[-16, -36], [6, -33], [34, -36], [60, -35], [78, -27]], w: 3.4, c: [150, 138, 148], a: 0.4, soft: 0.95 }, // せなかと、その 上の しめった つや
    { e: [26, -8, 24, 16], c: [112, 97, 104], a: 0.6, soft: 0.95 },
    // ももいろ: おなか・ひだ・ほお・目の まわり・くちびるの うちがわ
    { L: [[-8, 32], [10, 36], [30, 37], [48, 31]], w: 7, c: [190, 134, 126], a: 0.75, soft: 0.95 },
    { e: [-36, -4, 15, 20, 0.1], c: [172, 124, 122], a: 0.6, soft: 0.9 }, { L: [[-24, -34], [-18, -14], [-21, 6], [-30, 18]], w: 5, c: [176, 118, 114], a: 0.5, soft: 0.95 },
    { L: [[-10, -24], [-7, -8], [-12, 10]], w: 4, c: [176, 118, 114], a: 0.45, soft: 0.95 },
    { e: [-27, 22, 10, 9], c: [182, 126, 120], a: 0.5, soft: 0.95 }, { e: [51, 24, 6, 12, 0.2], c: [184, 126, 120], a: 0.5, soft: 0.95 },
    { e: [...HIP_K([[-49, -54]])[0], 8, 7], c: [190, 130, 120], a: 0.7, soft: 0.8 },
    { L: HIP_K([[-52, -44], [-50, -30], [-50, -14]]), w: 5, c: [180, 128, 124], a: 0.5, soft: 0.9 },
    { L: HIP_K([[-62, 8], [-80, 9], [-96, 4]]), w: 6, c: [134, 112, 112], a: 0.6, soft: 0.9 },
    { L: HIP_K([[-62, -74], [-74, -80], [-90, -80], [-98, -72]]), w: 7, c: [122, 106, 106], a: 0.7, soft: 0.8 }, // はなづらは はいいろ
    { L: HIP_LIP.slice(0, 8), w: 1.5, c: [176, 118, 114], a: 0.7, soft: 0.7 }, { L: HIP_LIP.slice(7, 17), w: 1.6, c: [196, 136, 130], a: 0.75, soft: 0.7 },
    { L: [[-30, 46], [-30, 60]], w: 10, c: [96, 82, 82], a: 0.5, soft: 0.9 }, { L: [[67, 46], [67, 60]], w: 10, c: [96, 82, 82], a: 0.5, soft: 0.9 },
  ],
});
const HIP_LEGS2 = () => relief({
  base: [[-64, 6, 1], [-62, 20], [-61.6, 32], [-62.6, 42], [-65.4, 50], [-68, 55], [-67.6, 58.4, 1], [-45.6, 58.4, 1], [-45, 52], [-44.6, 42], [-42, 30], [-40, 20], [-30, 6, 1],
    [22, 26, 1], [28, 36], [29.6, 43], [28, 50], [24.6, 55], [24.6, 58.4, 1], [46, 58.4, 1], [46.4, 52], [47.4, 44], [52, 34], [56, 24, 1]],
  step: 1.6, row: 1.1, tol: 3.4, color: [104, 86, 90], dim: 0.72, contrast: 0.7,
  relief: [
    { L: [[-62, 34], [-53, 37], [-44, 34]], w: 1.5, h: 1, groove: true }, { L: [[-62, 40], [-53, 43], [-44, 40]], w: 1.5, h: 0.9, groove: true }, { L: [[29, 42], [38, 45], [48, 42]], w: 1.5, h: 1, groove: true },
    ...[[-64.4, 55], [-58, 56], [-51.6, 56], [-47.4, 55.4], [28, 55], [34, 56], [40, 56], [44.4, 55.4]].map(([x, y]) => ({ e: [x, y, 2.9, 3.2], h: 1.5 })),
  ],
  paint: [{ L: [[-60, 8], [-46, 26]], w: 15, c: [44, 32, 38], a: 0.7, soft: 0.95 }, { L: [[24, 28], [54, 34]], w: 8, c: [44, 32, 38], a: 0.75, soft: 0.95 }],
});
const HIP_TAIL = [[86, -26, 1], [92, -24], [97, -18], [100, -10], [100, -2], [97.6, 2.4], [94, 0], [92, -8], [88, -16, 1]];
// 足の つめ: 4本の ゆびの 先に 1つずつ（まるく ひらたい。角の いろ）
function hipNails(ctx, list, y, far) {
  for (const [x, w] of list) {
    const N = [[x - w, y - 0.4, 1], [x - w * 1.02, y - 2.2], [x - w * 0.4, y - 3.5], [x + w * 0.5, y - 3.3], [x + w * 0.9, y - 1.8], [x + w * 0.9, y - 0.2, 1]];
    shape(ctx, N, lgrad(ctx, x - w, y - 3, x + w, y, far ? ['#8a7a72', '#5c4f4c'] : ['#d8c6b4', '#a89282', '#74625a']), far ? 'rgba(30,20,24,0.7)' : 'rgba(52,36,36,0.7)', 0.3);
    if (!far) stroke(ctx, [[x - w * 0.6, y - 2.4], [x, y - 2.9], [x + w * 0.4, y - 2.6]], 'rgba(255,246,232,0.5)', 0.35);
  }
}
// 歯・きば: 芯と 太さから。ねもとは 茶いろ、先は ぞうげの いろ。ながい みぞが すじに 見える
function hipTusk(ctx, spine, widths, tones, seed) {
  const S = snake(HIP_K(spine), widths, 26);
  const [a, b] = [S.up[13], S.down[13]];
  shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], tones), 'rgba(58,34,18,0.75)', 0.35);
  within(ctx, S.outline, () => {
    const rnd = seeded(seed);
    const [p, q] = [S.c[0], S.c[25]];
    ctx.fillStyle = lgrad(ctx, p[0], p[1], q[0], q[1], ['rgba(70,36,20,0.6)', 'rgba(70,36,20,0.14)', 'rgba(70,36,20,0)', 'rgba(255,246,220,0.25)']);
    ctx.fillRect(Math.min(p[0], q[0]) - 12, Math.min(p[1], q[1]) - 12, Math.abs(p[0] - q[0]) + 24, Math.abs(p[1] - q[1]) + 24);
    for (const [t, c] of [[0.24, 'rgba(255,250,232,0.55)'], [0.5, 'rgba(96,58,30,0.3)'], [0.72, 'rgba(70,40,20,0.4)'], [0.9, 'rgba(50,26,14,0.4)']]) {
      const [s, e] = [Math.floor(rnd() * 5), 18 + Math.floor(rnd() * 7)];
      stroke(ctx, S.up.slice(s, e).map(([x, y], i) => [mix(x, S.down[s + i][0], t), mix(y, S.down[s + i][1], t)]), c, 0.3);
    }
  });
}
const IVORY = ['#f6e6bc', '#e6cb8e', '#b98d4e'];
const IVORY2 = ['#d8bd86', '#a87f4c', '#6e4a2a'];
function hipTeeth(ctx) {
  // 上の 歯（はぐきから 下へ）・下の 切歯（まえへ つき出る）・下の きば（大きく うしろへ まがる）
  const sock = (x, y, r) => { const [[u, v]] = HIP_K([[x, y]]); shape(ctx, ell(u, v, r, r * 0.66, 20, 0.4), rgrad(ctx, u, v, r, ['rgba(232,172,162,0.95)', 'rgba(222,156,148,0.85)', 'rgba(206,140,134,0)'])); }; // はぐきが 根もとを つつむ
  hipTusk(ctx, [[-91, -67], [-93, -62.6], [-94.4, -58.8]], [3.2, 3.2, 3, 1.3], IVORY, 11);
  hipTusk(ctx, [[-83.4, -66.6], [-85.4, -62], [-87, -57.6]], [3.2, 3.3, 3.1, 1.3], IVORY, 12);
  hipTusk(ctx, [[-69.6, -62], [-72.6, -56], [-73.6, -49.6]], [5, 5.2, 5, 4.4, 1.8], IVORY, 13);
  sock(-91, -67, 3.4); sock(-83.2, -66.8, 3.6); sock(-72, -62.4, 3.4);
  hipTusk(ctx, [[-88, -11], [-90.4, -17.6], [-89.6, -25], [-85.4, -31]], [4.8, 4.8, 4, 1.4], IVORY2, 14);
  hipTusk(ctx, [[-84, -9.4], [-91, -13.4], [-98, -18]], [3.4, 3.6, 3.5, 3.2, 1.4], IVORY, 15);
  hipTusk(ctx, [[-79, -3.6], [-87, -7], [-97, -10.4]], [4, 4.3, 4.2, 3.8, 1.6], IVORY, 16);
  hipTusk(ctx, [[-66, -1], [-70.4, -9], [-70.4, -18.4], [-65.6, -26]], [6, 6, 5, 1.6], IVORY, 17);
}
// した: 下あごの 上に のる ひろい かたまり。まんなかの みぞと、ふちの かげで 口の そこから 浮かせる
function hipTongue(ctx) {
  const T = HIP_K([[-57, -24], [-63, -25.4], [-69, -21], [-76, -15.4], [-82, -11.4], [-84.6, -8.4], [-82, -5.6], [-75, -4], [-66, -4], [-56, -8]]);
  for (const w of [3.4, 2.2, 1.1]) stroke(ctx, T.slice(1, 9), 'rgba(92,30,40,0.16)', w);
  const [[x0, y0], [x1, y1]] = HIP_K([[-76, -18], [-68, -3]]);
  shape(ctx, T, lgrad(ctx, x0, y0, x1, y1, ['#dc9a98', '#c98184', '#9c5258']));
  within(ctx, T, () => {
    const [[dx, dy]] = HIP_K([[-58, -20]]);
    ctx.fillStyle = rgrad(ctx, dx, dy, 13, ['rgba(74,22,30,0.85)', 'rgba(84,28,36,0.4)', 'rgba(84,28,36,0)']);
    ctx.fillRect(dx - 14, dy - 14, 28, 28);
    stroke(ctx, HIP_K([[-60, -17.6], [-68, -13.4], [-76, -10], [-82, -8.4]]), 'rgba(110,44,52,0.4)', 0.8);
    stroke(ctx, HIP_K([[-62, -17.6], [-69, -14.2], [-77, -10.8]]), 'rgba(255,214,208,0.22)', 0.5);
    const rnd = seeded(18);
    for (let q = 0; q < 60; q++) { const [[x, y]] = HIP_K([[-84 + rnd() * 24, -23 + rnd() * 18]]); disc(ctx, x, y, 0.14 + rnd() * 0.2, rnd() < 0.5 ? 'rgba(255,220,214,0.3)' : 'rgba(120,50,58,0.25)'); }
  });
}
const HIP_EAR = [[-35.4, -47.6], [-36.6, -51.6], [-36.4, -55.6], [-34, -58.4], [-30.8, -58.6], [-28.2, -56], [-27.6, -51.6], [-28.6, -46.4], [-30, -43], [-33.6, -44]];
const HIP_FLOW = flowOf([[-10, -36, 0.1], [36, -38, 0.1], [84, -24, 1], [90, 6, 1.6], [20, 0, 1.5], [60, 0, 1.5], [20, 34, 0.1], [-36, -14, 1.5], [-20, 10, 1.4], [-30, 44, 0.1], [66, 46, 0.1], [-70, 6, 0.1], [-56, -50, 1.2], [-80, -76, 0.2], [50, 30, 0.6]]);
// 顔の こまかい ところ: あなの とじる はな・目の こぶと まぶた・くちびるの かたい ひげ
function hipFace(ctx, body) {
  const K = (...p) => HIP_K(p);
  // みみ: 小さく まるい。うちがわは ももいろ
  shape(ctx, HIP_EAR, lgrad(ctx, -33, -58.6, -31.4, -43.6, ['#9a7472', '#7e6062', 'rgba(126,98,102,0.9)', 'rgba(126,98,102,0)']));
  const hole = [[-32.4, -48], [-34.4, -50.8], [-34.8, -54], [-33.2, -56.6], [-31, -56.2], [-30, -53], [-30.6, -49.4]];
  shape(ctx, hole, lgrad(ctx, -35, -56, -31, -48, ['#cc968a', '#945c58', '#40242a']));
  stroke(ctx, HIP_EAR.slice(0, 8), 'rgba(44,28,34,0.55)', 0.35);
  stroke(ctx, [[-35.6, -51], [-35.4, -55], [-33.4, -57.6], [-31, -57.6]], 'rgba(232,194,184,0.55)', 0.4);
  wrinkle(ctx, [[[-33.6, -55.6], [-32.8, -52], [-32.4, -49]], [[-37.4, -46], [-34, -44], [-30, -42.4]], [[-38.4, -43.6], [-34, -41.4], [-29.4, -40]]], { w: 0.45, dark: 'rgba(60,26,30,0.45)' });
  // はな: 上へ とび出した こぶに、ななめの 細い あな
  const [[nx, ny]] = K([-70, -82.6]);
  ctx.fillStyle = rgrad(ctx, nx, ny, 5, ['rgba(40,26,30,0.45)', 'rgba(40,26,30,0.16)', 'rgba(40,26,30,0)']);
  within(ctx, HIP_BODY, () => ctx.fillRect(nx - 6, ny - 6, 12, 12)); // からだの 外に かげを 出さない
  shape(ctx, K([-73, -84.4], [-70.4, -84.6], [-67.6, -82], [-67, -79.6], [-69.4, -80.6], [-72, -82.6]), '#1c1014', 'rgba(196,160,156,0.45)', 0.35);
  wrinkle(ctx, [K([-75, -86], [-70, -86.4], [-65.4, -82.6]), K([-74, -81], [-70, -78.6], [-66, -76.6]), K([-66, -75.6], [-62.6, -72], [-60, -66.4]), K([-64.4, -70.6], [-62, -66], [-61.4, -60.4])], { w: 0.6 });
  // 目: あたまの 上の こぶに のり、まわりは ももいろで しわが 輪に なる
  const [[ex, ey]] = K([-50, -56.6]);
  ctx.fillStyle = rgrad(ctx, ex, ey, 4.6, ['rgba(60,26,28,0.7)', 'rgba(70,32,32,0.3)', 'rgba(70,32,32,0)']);
  ctx.fillRect(ex - 6, ey - 6, 12, 12);
  beastEye(ctx, ex, ey, 2, 0.42, { iris: '#5a3420', lid: '#2c1618', under: 'rgba(226,166,150,0.75)', open: 0.72, flip: 1 });
  wrinkle(ctx, [[[ex - 4, ey - 0.6], [ex - 1.4, ey - 3.6], [ex + 2.6, ey - 3], [ex + 4.6, ey + 0.8]], [[ex - 3.8, ey + 1.6], [ex - 0.6, ey + 3.8], [ex + 3.4, ey + 3.6]], [[ex - 3, ey + 3.8], [ex + 0.4, ey + 5.8], [ex + 4.4, ey + 5.2]], [[ex - 5.4, ey + 0.4], [ex - 5, ey + 4], [ex - 3, ey + 7]]], { w: 0.55, dark: 'rgba(70,30,34,0.6)' });
  // くちびるの ひげ: 短く かたい。根もとに 小さな くぼみ
  const rnd = seeded(31);
  const pad = Array.from({ length: 44 }, () => { const t = rnd(); return rnd() < 0.66 ? [K([mix(-96, -66, t), -79.6 - Math.sin(t * PI) * 3 + (rnd() - 0.3) * 9 + t * t * 11])[0], -2.6 + t * 1.2] : [K([mix(-97, -70, t), 6 + (rnd() - 0.5) * 7])[0], 2.5 - t * 0.7]; }).filter(([[x, y]]) => body.deep(x, y));
  for (const [[x, y]] of pad) disc(ctx, x, y, 0.26, 'rgba(40,26,30,0.4)');
  ctx.beginPath();
  for (const [[x, y], a] of pad) { const l = 1.3 + rnd() * 1.5; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
  ctx.strokeStyle = 'rgba(52,36,36,0.55)';
  ctx.lineWidth = 0.22;
  ctx.stroke();
}
function hipSkin(ctx, body) {
  within(ctx, HIP_BODY, () => {
    crackle(ctx, 'hipCr', body, 4200, 41, HIP_FLOW, { len: 0.9, width: 0.14, alpha: 0.18, pale: 0.1 });
    // ほお・のどの くろい しみ（ももいろの ひふに まだらに 出る）
    dabs(ctx, once('hipSpot', () => flecks(42, [[-46, -24, 7, 20, 120, 1, 1.4], [-38, -2, 10, 12, 110, 0.9], [-50, -6, 6, 8, 60, 0.9], [-30, 24, 8, 12, 70, 0.7], [-28, 4, 8, 16, 60, 0.7], [-49, -45, 4, 5, 30, 1.2]])), 'rgba(66,46,54,0.3)', body);
    dabs(ctx, once('hipBlot', () => flecks(46, [[-47, -36, 4, 8, 12, 3, 1.4], [-50, -12, 4, 10, 12, 2.6, 1.4], [-40, 4, 9, 6, 12, 2.4]], 0.5)), 'rgba(70,50,58,0.2)', body);
    dabs(ctx, once('hipDark', () => flecks(43, [[30, 4, 34, 22, 160, 0.8], [76, 8, 14, 24, 80, 0.8]])), 'rgba(58,42,52,0.2)', body);
    dabs(ctx, once('hipPink', () => flecks(44, [[20, 32, 30, 6, 120, 0.9], [66, 24, 14, 12, 60, 0.8], [-8, 10, 6, 16, 50, 0.8]])), 'rgba(222,164,152,0.13)', body);
    // ぬれた つや: 光の あたる ところだけに、ひびで とぎれた 小さな 光（1つの 大きな 光に すると プラスチックに 見える）
    const wet = once('hipWet', () => flecks(45, [[24, -32, 34, 5, 420, 0.9, -0.04], [71, -29, 14, 7, 180, 0.9, 0.35], [-18, -35, 10, 6, 150, 0.8, 0.5], [6, -25, 12, 7, 110, 0.7], [66, -12, 9, 13, 110, 0.7, 1.4], [-33, -32, 5, 10, 90, 0.7, 1.4], [-57, -66, 3, 8, 70, 0.6, 1], [-78, -77, 11, 3, 90, 0.6], [-22, 4, 5, 14, 80, 0.6, 1.4], [28, -6, 20, 16, 120, 0.6]], 0.34));
    dabs(ctx, wet, 'rgba(238,230,242,0.2)', body);
    dabs(ctx, wet.filter((_, q) => q % 4 === 0), 'rgba(252,248,255,0.28)', body);
    wrinkle(ctx, [
      [[-28, -42], [-20.6, -28], [-18.4, -12], [-21, 3], [-29, 13]], [[-25, -43], [-17, -30], [-14.6, -16]], [[-17, -40], [-8.6, -27], [-6, -10], [-10, 6]], [[-8, -37], [0, -26], [2, -13]],
      [[-37, 10], [-32, 16], [-26, 18]], [[-40, 14], [-35, 20], [-28, 22.4]], [[-34, 4], [-28, 10], [-22, 10.6]],
      [[-37, 36], [-28, 39], [-19, 36]], [[-37, 42], [-28, 45], [-20, 42]], [[59, 44], [68, 47], [78, 43]], [[58.6, 49], [67, 51.6], [77, 48.4]],
      [[52, 33], [48, 20], [48, 4]], [[47, 31], [41, 29.6], [34, 32]], [[88, 16], [81, 19], [74, 18]], [[85, 28], [78, 30.6], [70, 29]], [[-12, 30], [-8, 20], [-3, 11]],
      [[15, -35], [21, -22], [21, -8]], [[62, -36], [56, -22], [54, -8]],
    ], { w: 0.7, dark: 'rgba(40,24,32,0.3)', light: 'rgba(236,216,210,0.16)' });
  });
}
export const hippo = {
  group: 'hippo', level: 1, similar: ['rhino', 'tapir', 'capybara'],
  box: [-101, -86, 104, 68],
  draw(ctx) {
    const body = once('hip', HIP_COAT);
    const legs = once('hipLegs2', HIP_LEGS2);
    const mouth = once('hipMouth', HIP_MOUTH);
    shape(ctx, ell(8, 61.6, 84, 3.6, 40), 'rgba(70,58,54,0.15)');
    paintRelief(ctx, legs);
    hipNails(ctx, [[-65.4, 2.3], [-59.2, 2.6], [-52.8, 2.5], [-47.6, 1.7]], 58.6, true);
    hipNails(ctx, [[27, 2.3], [33, 2.6], [39.2, 2.5], [44.2, 1.7]], 58.6, true);
    // しっぽ: みじかく ひらたい。先に かたい 毛（ふんを まきちらす ときに ふる）
    shape(ctx, HIP_TAIL, lgrad(ctx, 90, -14, 100, -10, ['#5c4c52', '#86706f', '#66555a']), 'rgba(40,26,32,0.5)', 0.35);
    locks(ctx, Array.from({ length: 15 }, (_, q) => [95 + q * 0.36, 1.4 - Math.abs(q - 7) * 0.16, 1.9 - q * 0.05, 2 + ((q * 5) % 4) * 0.7, 0.4, 0.3]), '#33262b');
    paintRelief(ctx, mouth);
    hipTongue(ctx);
    hipTeeth(ctx);
    paintRelief(ctx, body);
    hipNails(ctx, [[-40.6, 2.6], [-33.8, 2.9], [-26.8, 2.7], [-21.2, 1.8]], 62.6, false);
    hipNails(ctx, [[56.4, 2.6], [63.2, 2.9], [70, 2.7], [75, 1.8]], 62.6, false);
    hipSkin(ctx, body);
    hipFace(ctx, body);
  },
};

// ---------- クロサイ ----------
// 写真（よこ 1まい・ななめ前 3まい・かけあし 1まい）で はかった 比 → この 絵:
//   かた〜足うら 1 に たいして、はなさき〜しり 1.35（ななめ）〜1.72（よこ） → 1.5、おなかの 下の すきま 0.24〜0.27 → 0.29、
//   あたま（みみの つけね〜くちびる） 0.46〜0.5 → 0.5、まえの つのは あたまの 0.55〜0.8 → 0.8（長い ほうに よせた）、うしろの つのは その 半分、
//   みみの 高さ 0.18 → 0.2、足の はば 0.18 → 0.2、足くび 0.13〜0.15 → 0.15。
// シロサイとの ちがいが 絵の いのち: あたまを 高く 上げる・上くちびるが 指の ように とがる・くびの うしろに こぶが なく、せなかが くぼむ。
// しせい: むこうの まえあしを 上げ、しっぽを 立てて こちらを うかがう（いまにも つっこんで くる とき）。4本 そろえて 立たせると たるに ぼうの 絵に もどる。
const RHI_BODY = [
  // うなじ → かた → くぼむ せなか → こし → しり
  [-43, -40], [-34, -42.6], [-22, -44.6], [-11, -47], [0, -46.6], [11, -42], [22, -37.6], [33, -36.8], [44, -39.6], [54, -41], [63, -37.6], [70, -29], [74, -17], [75, -4], [73.6, 8],
  // うしろあし（うしろ）: とび節は うしろへ 出る
  [74, 17], [77.4, 25], [81, 31.6], [80.6, 37], [77.6, 43], [76.2, 49], [77.6, 54.4], [79, 59], [78.4, 61.6, 1], [57.6, 61.6, 1],
  [57.8, 57.6], [60.6, 52], [61.6, 45], [61, 38], [57, 30], [51, 23], [45, 19.6],
  // おなか
  [35, 24.4], [22, 29], [9, 30.6], [-1, 29],
  // まえあし（てまえ・からだを ささえる）
  [-3.4, 34], [-5.4, 40], [-5.6, 45], [-6.4, 50], [-4.6, 55], [-2.6, 59.4], [-3, 62.6, 1], [-25, 62.6, 1], [-25, 59], [-22.4, 54], [-21.6, 48.6], [-22.4, 43], [-22.6, 37], [-25, 28], [-29, 20],
  // むね → のど
  [-35, 14], [-42, 7], [-47, -2], [-50, -12], [-48, -26],
];
const RHI_COAT = () => relief({
  base: RHI_BODY, step: 1.5, row: 0.9, tol: 3.2, color: [122, 111, 103], cool: [0.9, 0.9, 1], warm: [1.05, 1, 0.94], contrast: 0.9,
  relief: [
    // かたの 骨と 筋肉・むね・ひじ
    { e: [-8, -26, 13, 20, 0.3], h: 5 }, { e: [-16, 0, 13, 16, 0.1], h: 4.6 }, { e: [-14, 22, 9, 12], h: 2.6 }, { e: [-36, -4, 9, 14, 0.3], h: 3 },
    { L: [[4, 30], [4, 16], [7, 0], [6, -20]], w: 5, h: 2.8, groove: true }, // かたの うしろの ひだ
    { L: [[-28, 20], [-30, 6], [-27, -12]], w: 3.6, h: 2, groove: true },
    // くびの ひだ
    { L: [[-31, -41], [-28, -28], [-30, -12], [-37, 4]], w: 2.4, h: 2, groove: true }, { L: [[-25, -42], [-20.6, -28], [-22, -12], [-29, 4]], w: 2.6, h: 1.8, groove: true }, { L: [[-36, -36], [-35, -22], [-38, -6]], w: 2, h: 1.6, groove: true },
    // どう: あばらの うね（あさい ひだ）・おなか・わきばらの ひだ
    { e: [26, -6, 20, 20], h: 5 }, { e: [22, 20, 20, 9], h: 2.4 },
    ...[[13, 0.9], [19, 1], [25, 1], [31, 0.9], [37, 0.7]].map(([x, h]) => ({ L: [[x, -26], [x + 4, -12], [x + 4, 4], [x, 17]], w: 1.9, h, groove: true })),
    { L: [[43, 21], [47, 8], [47, -8], [51, -24]], w: 4, h: 3.2, groove: true },
    // こし・もも・すね
    { e: [56, -30, 9, 7, 0.3], h: 3 }, { e: [61, -8, 13, 20, 0.05], h: 5 }, { e: [60, 16, 10, 11, 0.3], h: 3 }, { L: [[71, 2], [64, 12], [54, 18]], w: 3, h: 1.4, groove: true },
    { e: [75, 32, 5, 5], h: 2.2 }, { L: [[73, 36], [70.6, 44], [70, 53]], w: 1.8, h: 1.1, groove: true },
    { e: [-14, 42, 7, 4.6], h: 2 }, { L: [[-22, 47], [-14, 49.6], [-6, 47]], w: 1.4, h: 1, groove: true }, { L: [[-23, 37], [-15, 38], [-5, 35.6]], w: 1.4, h: 1, groove: true },
    { e: [-14, 56, 9, 4.4], h: 2 }, { e: [68, 55.6, 9, 4.4], h: 2 },
    { L: [[62, 47], [69, 49.6], [76, 47]], w: 1.4, h: 1, groove: true },
  ],
  paint: [
    { L: [[-20, -44], [0, -45], [22, -37], [50, -39], [66, -30]], w: 8, c: [146, 134, 122], a: 0.6, soft: 0.95 },
    { e: [60, -14, 11, 15], c: [142, 130, 118], a: 0.5, soft: 0.95 }, { e: [-10, -18, 11, 16], c: [140, 128, 117], a: 0.5, soft: 0.95 },
    // かわいた どろと ほこり
    { e: [24, 12, 20, 8, -0.06], c: [162, 145, 123], a: 0.42, soft: 0.95 }, { e: [-20, 8, 10, 8, 0.4], c: [158, 142, 121], a: 0.35, soft: 0.95 }, { e: [14, -34, 12, 4, 0.3], c: [170, 154, 132], a: 0.4, soft: 0.95 }, { e: [64, 12, 9, 7, 0.4], c: [156, 140, 120], a: 0.35, soft: 0.95 },
    { L: [[-15, 30], [-14, 60]], w: 12, c: [88, 78, 72], a: 0.6, soft: 0.9 }, { L: [[66, 28], [68, 60]], w: 12, c: [88, 78, 72], a: 0.6, soft: 0.9 },
    { L: [[-3, 26], [20, 28], [44, 20]], w: 5, c: [86, 76, 72], a: 0.45, soft: 0.95 },
    // あたまの 後ろの かげ
    { L: [[-36, -36], [-34, -20], [-38, -4], [-46, 2]], w: 6, c: [58, 50, 48], a: 0.7, soft: 0.95 },
  ],
});
// むこうがわ: 上げた まえあしと、ふみ出した うしろあし
const RHI_LEGS2 = () => relief({
  base: [[-28, -2, 1], [-42, 4], [-50, 12], [-58, 18], [-64.6, 22], [-67.4, 28], [-65.4, 33.6], [-60.6, 38], [-56.6, 42.4], [-55.4, 47], [-53.4, 51.6], [-47, 53.8], [-40, 51.6], [-37.2, 47], [-40.6, 42], [-45, 37.6], [-46.4, 33.4], [-41.4, 31], [-33, 30], [-24, 27, 1],
    [30, 16, 1], [36, 26], [40.6, 34], [41, 40], [38, 46], [35, 51], [33, 55], [33.4, 57.6, 1], [51.6, 57.6, 1], [51.4, 53], [51.6, 47], [54, 41], [57.6, 35], [59, 28], [60, 16, 1]],
  step: 1.5, row: 1, tol: 3.4, color: [98, 88, 82], dim: 0.76, contrast: 0.76,
  relief: [
    { e: [-60, 26, 7, 6], h: 2.6 }, { L: [[-54, 22], [-50, 27], [-47, 32]], w: 1.6, h: 1.4, groove: true }, { L: [[-59, 37], [-53, 37], [-47, 33]], w: 1.3, h: 1, groove: true }, { e: [-47, 48, 7, 4, 0.1], h: 2 },
    { L: [[41, 41], [47, 44], [54, 41]], w: 1.4, h: 1, groove: true }, { e: [42, 53, 8, 4], h: 1.8 },
  ],
  paint: [{ L: [[-30, 4], [-42, 20]], w: 14, c: [40, 34, 33], a: 0.7, soft: 0.95 }, { L: [[30, 20], [60, 26]], w: 9, c: [40, 34, 33], a: 0.75, soft: 0.95 }],
});
// あたま（ななめ 前から）: つのの だいに なる 大きな はなの こぶ → 先の とがった 上くちびる → 下くちびる → 深い ほお
const RHI_HEAD = [
  [-53, -45], [-59.6, -41.6], [-66, -37], [-72, -32], [-78, -27.4], [-83, -22], [-86.6, -16], [-88.4, -10], [-89.6, -5], [-90.4, -0.8], [-90, 1.4], [-88, 1], [-84.6, -1.2], [-80, -2], [-78.4, 0.8], [-75, 2.8], [-69.6, 3.4], [-61, 2.4], [-51.6, 0.4], [-43.6, -4.4], [-38, -12], [-36, -21], [-36, -31], [-38.4, -39], [-45, -44.4],
];
const RHI_SKULL = () => relief({
  base: RHI_HEAD, step: 0.85, row: 0.7, tol: 2.6, color: [128, 116, 107], contrast: 0.84, ao: 0.12, cool: [0.88, 0.89, 1],
  relief: [
    { e: [-77, -20.6, 8.4, 6, 0.6], h: 4 }, { e: [-62, -33, 7, 5, 0.6], h: 3 }, // つのの だい
    { e: [-81.6, -11, 6, 5.6, 0.2], h: 3.4 }, { e: [-87.4, -4, 2.6, 4.4, 0.2], h: 2.2 }, // はなづら・くちびるの さき
    { e: [-54, -28.4, 7, 3.2, 0.5], h: 3.4 }, { e: [-58, -22.4, 4, 2.8, 0.4], h: -2.4 }, // まゆ・目の くぼみ
    { e: [-48, -14, 9, 11, 0.3], h: 4.4 }, { L: [[-70, -17], [-63, -13], [-60, -4]], w: 2.4, h: 2, groove: true }, // ほお
    { e: [-44, -34, 6, 8, 0.3], h: 2.4 }, { e: [-73, 0.4, 6, 2.6], h: 1.6 },
    { L: [[-86, -1.6], [-80, -3], [-72, -3.8], [-65, -3]], w: 1, h: 2, groove: true }, // 口
    { L: [[-74, -8], [-69.4, -6.4], [-66, -3.6]], w: 1.2, h: 1, groove: true },
    { L: [[-85, -16], [-80, -15.6], [-74, -16.4]], w: 1, h: 1, groove: true }, { L: [[-74, -13], [-69, -17], [-66, -22]], w: 1.2, h: 1.2, groove: true },
  ],
  paint: [
    { L: [[-88, -4], [-83, -11], [-75, -11]], w: 5, c: [88, 78, 75], a: 0.7, soft: 0.9 }, { L: [[-77, 0], [-73, -0.4], [-67, -1]], w: 1.6, c: [132, 110, 101], a: 0.3, soft: 0.8 },
    { e: [-47, -8, 9, 9], c: [156, 141, 124], a: 0.5, soft: 0.95 }, { e: [-50, -38, 9, 5, 0.4], c: [158, 140, 122], a: 0.45, soft: 0.95 },
    { L: [[-70, 2], [-58, 1], [-46, -3]], w: 4, c: [84, 75, 72], a: 0.5, soft: 0.95 },
    { L: [[-84, -23], [-76, -23], [-66, -31], [-58, -37]], w: 2.6, c: [84, 72, 64], a: 0.5, soft: 0.95 },
  ],
});
// つの: 骨では なく、かたまった 毛の たば。根もとは 太く ざらざら、先は なめらかで くろい
const RHI_HORN1 = [[-75.6, -21], [-80.2, -29.6], [-84.4, -39.4], [-86.6, -50], [-85.8, -61.6]];
const RHI_HORN2 = [[-61.6, -33], [-64.2, -40.4], [-65.3, -47.6], [-63.8, -55.6]];
const rhiHorn = (spine, widths, seed) => {
  const S = snake(spine, widths, 40);
  const rnd = seeded(seed);
  const wear = (list, s) => list.map(([x, y], i) => (i < 12 ? [x + (rnd() - 0.5) * 0.9 + s * (rnd() < 0.3 ? 0.5 : 0), y + (rnd() - 0.5) * 0.7] : [x, y]));
  const pts = [...wear(S.up, 1), [S.c[39][0] + 0.3, S.c[39][1] - 2.4, 1], ...wear(S.down, -1).reverse(), [S.c[0][0] + 0.6, S.c[0][1] + 2]];
  const at = (t, o) => { const i = clamp(t, 0, 0.999) * 39; const k = Math.floor(i); const p = (L) => [mix(L[k][0], L[k + 1][0], i - k), mix(L[k][1], L[k + 1][1], i - k)]; const [a, b] = [p(S.up), p(S.down)]; return [mix(a[0], b[0], o), mix(a[1], b[1], o)]; };
  const R = relief({
    base: pts, step: 0.8, row: 0.6, tol: 3, color: [112, 99, 86], contrast: 0.9, ao: 0.14,
    relief: Array.from({ length: 12 }, () => { const [t, o] = [rnd() * 0.3, 0.1 + rnd() * 0.8]; return { L: [at(t, o), at(t + 0.1, o), at(t + 0.2 + rnd() * 0.2, o)], w: 0.8, h: 0.7 + rnd() * 0.8, groove: true }; }),
    paint: [
      { L: [at(0, 0.5), at(0.16, 0.5), at(0.3, 0.5)], w: widths[0] * 0.6, c: [138, 121, 102], a: 0.7, soft: 0.9 },
      { L: [at(0.5, 0.5), at(0.75, 0.5), at(1, 0.5)], w: widths[0] * 0.5, c: [62, 54, 50], a: 0.8, soft: 0.95 },
    ],
  });
  return { R, at, pts };
};
function rhiHornLook(ctx, key, H, seed) {
  paintRelief(ctx, H.R);
  const [dark, pale] = once(key, () => {
    const rnd = seeded(seed);
    return [0, 1].map((k) => Array.from({ length: k ? 40 : 70 }, () => { const [t, o, l] = [rnd() ** 1.6 * 0.8, 0.05 + rnd() * 0.9, 0.06 + rnd() * 0.16]; return [0, 0.5, 1].map((u) => H.at(t + l * u, o)); }));
  });
  for (const [list, c, w] of [[dark, 'rgba(36,28,24,0.5)', 0.3], [pale, 'rgba(214,196,168,0.34)', 0.24]]) {
    ctx.beginPath();
    for (const [a, b, d] of list) { ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...d); }
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  stroke(ctx, [0.4, 0.55, 0.7, 0.85, 0.96].map((t) => H.at(t, 0.28)), 'rgba(232,224,210,0.3)', 0.6);
  // 根もとの ささくれ: はなの こぶの ひふに かぶさる 短い 毛
  const rnd = seeded(seed + 3);
  for (const [n, c, w] of [[40, 'rgba(74,61,52,0.75)', 0.6], [18, 'rgba(160,142,120,0.5)', 0.35]]) locks(ctx, Array.from({ length: n }, () => { const o = rnd(); const [x, y] = H.at(0.02 + rnd() * 0.07, o); const [u, v] = H.at(0.14, o); return [x, y, Math.atan2(y - v, x - u) + (rnd() - 0.5) * 0.7, 1.6 + rnd() * 2, w, (rnd() - 0.5) * 0.6]; }), c);
}
// みみ: 筒の ような つけねから ひらく。ふちに くろっぽい 毛の ふさ
const RHI_EAR1 = [[-41.6, -34], [-41.4, -39.6], [-41.4, -45], [-39.8, -51], [-36, -55.8], [-31.4, -57.4], [-28.2, -54], [-27.8, -48], [-30.2, -42.4], [-33, -37.4], [-35, -32]];
const RHI_EAR2 = [[-54.6, -42], [-56, -46.6], [-57.4, -51.4], [-56, -56.4], [-52.4, -59.4], [-48.4, -58], [-46.8, -53.4], [-47.6, -48], [-48, -42]];
function rhiEar(ctx, out, hole, seed, dark) {
  const [a, b] = [out[0], out[4]];
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], dark ? ['#5c524c', '#6a5f57', '#4a413c'] : ['#6a5f57', '#85786e', '#655a52']));
  stroke(ctx, out.slice(1, -2), 'rgba(30,24,22,0.55)', 0.35);
  shape(ctx, hole, lgrad(ctx, hole[0][0], hole[0][1], b[0], b[1], dark ? ['#1c1615', '#3a2f2b', '#5c4d45'] : ['#1e1715', '#4a3c36', '#7e6a5e']));
  const rnd = seeded(seed);
  const P = dense(out, 8);
  const fr = (n, len, w) => Array.from({ length: n }, () => { const t = 0.24 + rnd() * 0.42; const k = Math.floor(t * P.length); const [x, y] = P[k]; const [u, v] = [P[k + 1][0] - x, P[k + 1][1] - y]; return [x, y, Math.atan2(-u, v) + (rnd() - 0.5) * 0.9, len * (0.4 + rnd() * 0.8), w, (rnd() - 0.5) * 0.7]; });
  locks(ctx, fr(90, 1.3, 0.34), '#2a211e');
  locks(ctx, fr(40, 1.2, 0.2), 'rgba(150,126,106,0.6)');
}
const RHI_FLOW = flowOf([[-10, -40, 0.2], [30, -34, 0.1], [62, -30, 0.9], [72, 0, 1.5], [26, 0, 1.5], [60, 0, 1.5], [20, 24, 0.1], [-16, 0, 1.4], [-34, -10, 1.6], [-14, 44, 0.1], [70, 44, 0.1], [-60, -20, 0.8], [-78, -8, 0.3], [-46, -8, 1.4]]);
// 3本の ゆびの ひろい つめ
function rhiNails(ctx, list, far, air = false) {
  for (const [x, y, w, h, lean = 0] of list) {
    const N = [[x - w, y, 1], [x - w * 1.06, y - h * 0.5], [x - w * 0.7 + lean, y - h * 0.95], [x + lean, y - h * 1.08], [x + w * 0.7 + lean, y - h * 0.95], [x + w * 1.06, y - h * 0.5], [x + w, y, 1]];
    if (air) N.splice(0, 1, [x + w * 0.1, y + 0.3], [x - w * 0.8, y - h * 0.16]), N.splice(-1, 1, [x + w * 0.85, y - h * 0.16]); // 上げた 足の つめは 先が まるい（じめんで 平らに つぶれない）
    shape(ctx, N, lgrad(ctx, x - w, y - h, x + w, y, far ? ['#6e645c', '#4c443f', '#332d2a'] : ['#b5a794', '#85786a', '#54493f']), 'rgba(30,24,22,0.7)', 0.35);
    if (!far) stroke(ctx, [[x - w * 0.6, y - h * 0.75], [x, y - h * 0.9], [x + w * 0.5, y - h * 0.78]], 'rgba(246,236,218,0.4)', 0.35);
    for (const o of [-0.4, 0.1, 0.5]) stroke(ctx, [[x + w * o + lean * 0.5, y - h * 0.8], [x + w * o, y - 0.3]], 'rgba(40,32,28,0.25)', 0.25);
  }
}
const RHI_TAIL = snake([[66, -31], [74, -35], [82, -40.6], [90, -43], [96, -40], [98, -33]], [7, 6, 4.6, 3.6, 3, 2.6], 26).outline;
export const blackRhino = {
  group: 'rhino', level: 2, similar: ['rhino', 'indianRhino', 'hippo'],
  box: [-93, -66, 101, 67],
  draw(ctx) {
    const body = once('rhi', RHI_COAT);
    const legs = once('rhiLegs2', RHI_LEGS2);
    const skull = once('rhiSkull', RHI_SKULL);
    const h1 = once('rhiH1', () => rhiHorn(RHI_HORN1, [15, 11.4, 8, 5.4, 1.6], 71));
    const h2 = once('rhiH2', () => rhiHorn(RHI_HORN2, [12.4, 8.4, 5, 1.4], 73));
    shape(ctx, ell(24, 61.4, 62, 3, 40), 'rgba(70,58,44,0.15)');
    paintRelief(ctx, legs);
    rhiNails(ctx, [[-53, 52, 1.7, 3.8, -0.4], [-48, 54.6, 2.8, 4.6, -0.5], [-41.6, 53.2, 2, 3.8, -0.4]], true, true);
    rhiNails(ctx, [[35, 57.8, 1.9, 3.8], [40.6, 58, 3, 4.6], [47, 57.8, 2.2, 4]], true);
    // しっぽ: 立てて 先を まげる（けいかいして いる とき）
    shape(ctx, RHI_TAIL, lgrad(ctx, 70, -38, 98, -36, ['#7c7067', '#94877b', '#6b5f57']), 'rgba(36,30,28,0.55)', 0.35);
    { const rnd = seeded(75); locks(ctx, Array.from({ length: 34 }, () => [97.6 + (rnd() - 0.5) * 2.4, -36 + rnd() * 4, PI / 2 + (rnd() - 0.5) * 0.6, 4 + rnd() * 5, 0.6, (rnd() - 0.5) * 1.6]), '#231c1a'); }
    paintRelief(ctx, body);
    rhiNails(ctx, [[-22.6, 62.8, 2.2, 4.4], [-15.4, 63.2, 3.8, 5.4], [-7, 62.8, 2.8, 4.6]], false);
    rhiNails(ctx, [[60, 61.8, 2.2, 4.4], [67, 62.2, 3.8, 5.4], [75, 61.8, 2.6, 4.6]], false);
    rhiSkin(ctx, body);
    rhiEar(ctx, RHI_EAR2, [[-53.4, -44.6], [-55, -49.4], [-54.6, -54], [-52, -56.6], [-49.6, -54.4], [-49.8, -49.6], [-51, -45]], 76, true);
    rhiEar(ctx, RHI_EAR1, [[-37.2, -37.8], [-39, -43], [-38.2, -48.4], [-35.4, -52.8], [-31.8, -54], [-29.8, -50.4], [-31.6, -44.2]], 79, false);
    paintRelief(ctx, skull);
    rhiHornLook(ctx, 'rhiF2', h2, 77);
    rhiHornLook(ctx, 'rhiF1', h1, 78);
    rhiFace(ctx, skull);
  },
};
function rhiSkin(ctx, body) {
  within(ctx, RHI_BODY, () => {
    crackle(ctx, 'rhiCr', body, 3800, 81, RHI_FLOW, { len: 0.95, width: 0.15, alpha: 0.25, pale: 0.13 });
    wrinkle(ctx, [
      [[-31, -40], [-28, -28], [-30, -12], [-37, 3]], [[-25, -41.6], [-20.6, -28], [-22, -12], [-29, 3]], [[-17, -43], [-13.6, -32], [-14, -20]],
      [[4, 28], [4, 16], [7, 1], [6, -16]], [[43, 20], [47, 8], [47, -7], [50.6, -22]], [[-28, 18], [-30, 6], [-27.4, -9]],
      [[-22, 35], [-14, 37], [-6, 35]], [[-22.4, 39.6], [-14, 41.6], [-6, 39.4]], [[-21.4, 47], [-14, 49], [-7, 46.8]], [[62, 40], [69, 42.6], [77, 41]], [[62, 46], [69, 48.6], [76, 46]],
      [[72, 2], [64, 12], [55, 17.6]], [[-20, 24], [-12, 26.6], [-4, 24]],
    ], { w: 0.9, dark: 'rgba(28,22,20,0.32)', light: 'rgba(232,220,202,0.16)' });
    // どろと ほこり（よこばら・せなか・あしの 上。あつい ところは ひびわれて はがれる）
    dabs(ctx, once('rhiMud', () => flecks(82, [[18, -36, 18, 5, 240, 0.6, 0.3], [24, 14, 26, 9, 380, 0.6], [-16, 10, 10, 11, 170, 0.6], [60, 12, 10, 10, 150, 0.6], [52, -36, 12, 4, 130, 0.6], [-8, -36, 10, 6, 120, 0.5], [-14, 46, 7, 12, 60, 0.5], [68, 46, 7, 12, 60, 0.5]], 0.75)), 'rgba(196,178,150,0.2)', body);
    dabs(ctx, once('rhiDark', () => flecks(83, [[26, -8, 24, 20, 150, 0.8], [60, -8, 12, 22, 80, 0.8], [-12, -12, 12, 24, 90, 0.8]])), 'rgba(48,40,38,0.24)', body);
  });
}
function rhiFace(ctx, skull) {
  within(ctx, RHI_HEAD, () => {
    crackle(ctx, 'rhiCr2', skull, 760, 84, RHI_FLOW, { len: 0.75, width: 0.12, alpha: 0.27, pale: 0.13 });
    wrinkle(ctx, [
      // はなづらの しわ
      [[-85.6, -17], [-80, -16], [-73, -17.4]], [[-87, -13.4], [-84, -12.8], [-81.8, -13.4]], [[-87.8, -9], [-85.6, -8.6], [-83.4, -9.4]], [[-88, -5.6], [-86, -5.2], [-83.6, -5.8]], [[-83.6, -20.6], [-78, -19], [-72, -20]],
      [[-74, -13], [-70, -16], [-67, -21]], [[-73.6, -10], [-69, -11.6], [-65, -15.4]], [[-74, -7], [-69.6, -6.4], [-65.4, -4.6]], [[-79, -5], [-75, -5.4], [-71, -6.4]],
      // 目の まわり（まぶたは 平らに 重い。弓なりの まゆに すると 人の 顔に なる）
      [[-63, -23.4], [-59.6, -26], [-54.4, -25.8], [-51, -23]], [[-62.4, -19.4], [-58.4, -17.6], [-53.6, -18.8]], [[-61, -16.6], [-57, -15], [-52.4, -16.4]],
      [[-50, -22], [-47.4, -21.4], [-45, -19.4]], [[-50.6, -19.6], [-48.4, -18], [-46.6, -15.6]],
      // ほお・あご
      [[-44.6, -41], [-42, -33], [-41.6, -25]], [[-64, -1], [-56, -3.4], [-48.6, -9]],
    ], { w: 0.5, dark: 'rgba(28,20,18,0.5)', light: 'rgba(236,222,204,0.24)' });
  });
  // はなの あな: 大きい コンマ
  ctx.fillStyle = rgrad(ctx, -78.4, -10.4, 5, ['rgba(26,18,18,0.6)', 'rgba(26,18,18,0.2)', 'rgba(26,18,18,0)']);
  ctx.fillRect(-84, -16, 12, 12);
  shape(ctx, [[-81.2, -9.6], [-80.6, -11.5], [-78.4, -12.3], [-75.6, -11.8], [-74.4, -10.2], [-76.4, -10.2], [-78.4, -9.5], [-80, -8.5]], lgrad(ctx, -81, -12, -76, -8.6, ['#0e0909', '#1c1414', '#4a3c38']), 'rgba(176,160,146,0.3)', 0.3);
  // 口: とがった 上くちびるが 下くちびるに かぶさる。口の はしは 下げる（上げると わらって 見える）
  stroke(ctx, [[-86.6, 0], [-83, -1.8], [-79, -2.2], [-73, -2.6], [-68, -2.6], [-65, -2.2]], 'rgba(24,14,14,0.7)', 0.5);
  stroke(ctx, [[-78, -0.9], [-74.8, -1.2], [-69.6, -1.3]], 'rgba(190,160,144,0.3)', 0.5);
  // 目: 小さい（つのと みみの あいだ）
  ctx.fillStyle = rgrad(ctx, -57.6, -22.4, 5, ['rgba(20,14,14,0.65)', 'rgba(20,14,14,0.25)', 'rgba(20,14,14,0)']);
  ctx.fillRect(-63, -28, 12, 11);
  beastEye(ctx, -57.6, -22.2, 1.8, 0.3, { iris: '#3a2418', lid: '#1a1210', under: 'rgba(190,170,150,0.55)', open: 0.58 });
}

export const SPECIES = { hippo, blackRhino };
export const MARK_POINTS = {
  hippo: [[-42.4, -54.6, 1], [-66, -32, -1], [20, 0, 1], [53, 24, 1]],
  blackRhino: [[-85.6, -46, -1], [-88, -2.6, -1], [-45, -29, 1], [-34, -47, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
