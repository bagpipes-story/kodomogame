// catalog/animal21.js — どうぶつの ずかん画（v0.59.0 で はじめから 描きなおした 2種: アカカンガルー・アフリカスイギュウ）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - 写真で あたま・どう・しっぽ・あしの 比を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに ある。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（むきも しせいも 自分で 決めた）
// - 「ずんぐり・のっぺり」と 言われない ように、からだを ねんどの ように ふくらませて から 光を あてる（下の relief）。
//   平らな 形に グラデーションを のせるだけでは、筋肉の もり上がりや うでの かげが 出ない ため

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

// ---------- アカカンガルー ----------
// 写真（オス）で はかった 比: あたま（はなさき〜みみの うしろ）1 に たいして、せなか 3.5、しっぽ 3.9、すね（ひざ〜かかと）2.8、足 1.6、
//   まえあし 2.5、みみ 0.8、どうの 太さ 1.6。目は はなさきから 0.6 の ところ。
// すねが からだの 下へ 出て いる 長さは、みみの 先〜地面の 24〜29%。ここが みじかいと ずんぐりに 見え、どうを 立てると ひとが 立った ように 見える。
//   それで どうを 35度 くらいまで 前へ たおし、うしろあしと ふとい しっぽの 3つで ささえる。
// ももは たての しずく形: 前の 上が ひざ（わきばらの 高さ）で、すぐ 細い すねに なる。
const ROO_BODY = [
  // はな → ひたい → くび → せなか
  [-57, -87.8], [-55.6, -92], [-49.4, -95], [-42, -98], [-35, -101.4], [-29, -103.4], [-23, -102], [-18.4, -97], [-13, -89],
  [-6, -81.4], [4, -75.4], [17, -70], [31, -63.6], [45, -55], [58, -43.4], [69, -29], [77, -12.6],
  // しっぽ（上がわ → 先 → 下がわ）
  [84, 4], [91.6, 21], [101, 38.6], [113, 54.6], [128, 67.6], [147, 76.4], [168, 81.4], [188, 85], [203, 89], [188, 91], [167, 91.4],
  [145, 89.6], [125, 83.6], [107, 72.4], [92, 57.6], [80, 43], [70, 32],
  // また（手前の あしに かくれる）→ おなか → むね → のど → あご
  [59, 25], [44, 18], [26, 8], [14, -4], [3, -12.6], [-7, -19.6], [-17, -29], [-25.6, -40], [-31.6, -50.6], [-34.6, -60], [-33.6, -67.6], [-32.6, -72.4],
  [-36, -75.4], [-42, -76.2], [-48, -76], [-53.2, -76.8], [-56.2, -79.6], [-57.2, -83.6],
];
// 手前の あし 1本ぶん（ひざ → もも → ふくらはぎ → かかと → 長い 足 → すねの まえ）。1つの 形に して、ももと すねの さかいに つなぎめを 出さない
const ROO_LEG = [
  [3.8, -9], [7.4, -19.6], [16, -29], [28, -34.6], [41, -33.6], [51.6, -25.6], [58.6, -12.6], [61, 0], [59, 12.6], [54.8, 23.4], [51.2, 34], [49.4, 45], [48.4, 56], [48.6, 66], [50, 74.6],
  [52.6, 82], [52, 88.6], [46, 90.6], [34, 90], [18, 90.8], [4, 91.4], [-7, 91.2], [-11, 88.8], [-7, 86], [5, 84], [17, 82.4], [27, 79.6], [34, 74],
  [37.2, 66], [37, 56], [34.6, 44], [29.6, 32], [22.4, 20], [13.8, 10], [6, 0.6],
];
const ROO_LEG2 = [
  [20, -20], [4, -22], [-5, -17], [-9.4, -7], [-7, 5], [-0.4, 19], [6.4, 33], [10.8, 47], [12.6, 60], [10.6, 70], [3, 75.6], [-9, 78.8], [-23, 81.2], [-34, 83], [-39, 85.6],
  [-35.6, 87.8], [-22, 87.6], [-6, 86.8], [10, 87], [21, 87.2], [26.6, 84], [25.4, 75], [23.6, 63], [24.8, 51], [28, 39], [33, 28], [36, 8],
];
// まえあし: かた → ひじ（うしろへ 出る）→ 前へ まげた うで → 手くび。オスは うでが 長く 太い
const ROO_NEAR = snake([[-6, -61], [-7, -47], [-6.2, -33], [-8.6, -21.4], [-16.4, -9.6], [-24.6, 1.4], [-31, 10.4], [-33.4, 15.6]], [31, 31, 24, 19.6, 16.4, 12.6, 9, 8.4, 6.6], 22).outline;
const ROO_FAR = snake([[-24, -53], [-31, -40], [-34.6, -29], [-39.4, -19.4], [-47.4, -10], [-54.6, -1.4], [-57.6, 4]], [20, 19, 17, 15, 11.6, 8.6, 6.4], 20).outline;
const ROO_COAT = () => relief({
  base: ROO_BODY,
  step: 1.55,
  row: 0.72,
  tol: 3.2,
  color: [138, 78, 57],
  cool: [0.99, 0.87, 0.82], // 青い かげは うすい 色の 毛の 上で はいいろの よごれに 見えたので、かげも 赤みに よせる
  warm: [1.03, 0.98, 0.94],
  over: [
    { pts: ROO_LEG, root: [63, -27, 40, -12], lift: 13, out: 1, sink: 0.12, relief: [
      { e: [13, -10, 8, 12, -0.35], h: 4 }, // ひざ
      { e: [33, -14, 13, 14, -0.4], h: 1.6 },
      { L: [[27, -31], [31, -16], [31, 2], [35, 18]], w: 5, h: 2, groove: true }, // ひざの 上の きんにくと うしろの きんにくの あいだ
      { L: [[56, -27], [51, -12], [52, 4], [50, 18]], w: 5, h: 1.8, groove: true }, // しずく形の うしろの ふち（おしりの きんにくとの さかい）
      { L: [[44, 34], [45, 50], [44.6, 68]], w: 1.7, h: 1.2, groove: true }, // けんと すねの あいだの みぞ
      { e: [46, 84, 5, 4], h: 1.2 }, // かかと
      { L: [[30, 86], [14, 87.4], [0, 88]], w: 1, h: 1.2, groove: true }, // 長い くすりゆびと そとの 小ゆびの さかい
      { e: [8, 89.4, 8, 1.6], h: 0.9 },
    ] },
    { pts: ROO_NEAR, root: [-9, -66, -7, -38], lift: 21, relief: [
      { e: [-12, -48, 8, 11, 0.1], h: 2.8 }, { e: [-1, -42, 4.6, 10], h: 1.6 },
      { L: [[-10, -40], [-12, -32], [-17, -25]], w: 3.4, h: 0.6, groove: true }, { L: [[-8, -13], [-17, -1], [-26, 11]], w: 2, h: 0.8, groove: true },
    ] },
  ],
  relief: [
    { e: [66, -6, 12, 20, -0.4], h: 2.4 }, // しり
    { e: [-6, -64, 14, 12], h: 3.4 }, // かた
    { e: [-26, -54, 7, 10], h: 3 }, // むね
    { e: [34, -52, 16, 9, 0.5], h: 1.6 }, // こしの うえ
    { L: [[3, -46], [8, -34], [7, -22]], w: 5, h: 1.6, groove: true }, // わきばらの ひだ
    { L: [[14, -48], [20, -40], [22, -32]], w: 6, h: 0.4, groove: true },
    { L: [[-31, -72], [-27.6, -79], [-27, -86], [-29.6, -91]], w: 6, h: 2.2, side: 1 }, // ほお
    { L: [[-11, -84], [-18, -75], [-28, -67]], w: 3.4, h: 1, groove: true }, // くびの ひだ
    { L: [[0, -74], [-10, -68], [-20, -62]], w: 3.4, h: 0.9, groove: true },
    { L: [[-56.4, -81], [-51, -80], [-45.6, -79]], w: 1, h: 0.9, groove: true }, // 口
    { e: [-37, -98.4, 4, 1.8, -0.5], h: 1.2 }, // まゆ
    { e: [-50.6, -84.6, 5, 4], h: 1.4 }, // ふくらんだ くちもと
    { e: [-35, -83, 6, 5], h: 1.4 }, // ほおの きんにく
  ],
  paint: [
    { L: [[-8, -79], [14, -68], [40, -55], [62, -34], [76, -8], [86, 16]], w: 7, c: [116, 56, 40], a: 0.5, soft: 0.95 }, // せなかの まんなかは こい
    { on: 0, e: [16, -46, 20, 12, 0.5], c: [170, 98, 68], a: 0.4, soft: 0.95 },
    { on: 1, e: [30, -20, 17, 13, -0.3], c: [176, 114, 84], a: 0.6, soft: 0.95 }, // ももの 上は 日やけした 黄ちゃ
    { on: 1, e: [50, 8, 10, 20], c: [140, 76, 54], a: 0.4, soft: 0.95 },
    { on: 0, L: [[6, -52], [5, -36], [-2, -22], [-14, -14]], w: 4, c: [96, 50, 38], a: 0.55, soft: 0.95 }, // うでの うしろの かげ
    { e: [-34, -93, 16, 9, 0.2], c: [136, 92, 72], a: 0.75, soft: 0.6 }, // あたまは すこし はいちゃ
    { on: 0, L: [[-36, -66], [-33, -50], [-22, -33], [-6, -16], [12, -4]], w: [5, 8, 8, 7, 6], c: [222, 190, 160], a: 0.85, soft: 0.8 }, // むね・おなか
    { on: 0, L: [[-10, -22], [2, -13], [13, -5]], w: [5, 8, 8], c: [122, 64, 46], a: 0.85, soft: 0.9 }, // ひじと ももの あいだは かげの 中（うすい 毛の ままだと はいいろの よごれに 見えた）
    { on: 1, L: [[12, 4], [24, 22], [37, 44], [44, 62], [46, 84]], w: [4, 9, 12, 12, 12], c: [218, 186, 152], a: 0.92, soft: 0.95 }, // すね
    { on: 1, L: [[50, 84], [-10, 88]], w: 8, c: [212, 182, 150], a: 0.95, soft: 0.5 },
    { on: 1, e: [-8, 88.6, 9, 4.6], c: [62, 42, 34], a: 0.9, soft: 0.7 }, // つまさき
    { on: 0, L: [[66, 24], [82, 38], [100, 58], [124, 76], [160, 87], [204, 89]], w: [6, 9, 11, 12, 12, 12], c: [208, 168, 132], a: 0.9, soft: 0.95 }, // しっぽ
    { on: 0, L: [[62, 20], [78, 34]], w: 7, c: [110, 66, 50], a: 0.5, soft: 0.9 }, // しっぽの つけねの かげ
    { on: 2, L: [[-15, -12], [-18, -6], [-22, 0], [-31, 12]], w: [5, 8, 9, 9], c: [212, 172, 136], a: 0.85, soft: 0.95 },
    { on: 2, e: [-33.6, 15.6, 6.6, 6], c: [56, 38, 32], a: 0.95, soft: 0.6 },
    // 顔: くちの まわりの 白・ひげの つけねの くろ・口の はしから ほおへ
    { L: [[-55, -88], [-51, -84], [-46.6, -81]], w: [3.4, 4.2, 3.4], c: [228, 210, 194], a: 0.85, soft: 0.6 },
    { L: [[-46.6, -81.4], [-41, -83], [-34, -86.4], [-27.6, -90]], w: [2.8, 2.4, 1.8, 0.8], c: [226, 202, 180], a: 0.7, soft: 0.95 },
    { L: [[-55, -78.4], [-48, -77.6], [-40, -77]], w: 2.4, c: [216, 194, 172], a: 0.85, soft: 0.8 }, // 下くちびる・あご
    { L: [[-37, -73.6], [-34, -68], [-35, -60]], w: 3.4, c: [204, 162, 130], a: 0.6, soft: 0.9 },
    { L: [[-54, -92.4], [-45, -95.4]], w: 2.6, c: [104, 72, 60], a: 0.55, soft: 0.9 },
    { L: [[-40, -93.6], [-45, -90]], w: [1.4, 0.8], c: [84, 50, 40], a: 0.45, soft: 0.95 }, // 目がしらから はなへ
    { e: [-36.8, -94.8, 4.4, 3.2, -0.3], c: [88, 54, 42], a: 0.7, soft: 0.8 }, // 目の まわり
  ],
});
const rooFar = (pts, relief1, paint) => relief({ base: pts, step: 1.7, row: 1.1, tol: 3.4, color: [146, 80, 56], cool: [0.96, 0.9, 0.88], dim: 0.8, relief: relief1, paint });
const ROO_FLOW = flowOf([
  [-46, -86, 0.3], [-30, -92, 0.4], [-18, -86, 1], [0, -70, 0.7], [30, -56, 0.6], [62, -28, 1], [-32, -58, 1.6], [-22, -36, 0.9], [20, -40, 0.8], [2, -20, 0.9],
  [32, -20, 1.3], [54, 0, 1.6], [24, 14, 1.1], [44, 44, 1.5], [44, 74, 1.7], [10, 88, PI], [84, 22, 1.1], [112, 64, 0.8], [160, 86, 0.15], [-8, -46, 1.6], [-18, -8, 2.2], [-30, 9, 2.1],
]);
// つめ: こい 色の 細く まがった つめを 1本ずつ（長さと むきを かえる）
function claws(ctx, list, color) {
  for (const [x, y, a, l, w] of list) shape(ctx, snake([[x, y], [x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55], [x + Math.cos(a - 0.22) * l, y + Math.sin(a - 0.22) * l]], [w, w * 0.8, 0.3], 8).outline, color);
}
// 手: くろい ひふの みじかい ゆび 5本に、つめを 1本ずつ
function rooHand(ctx, x, y, a, far) {
  for (const [q, l] of [[-0.62, 4.6], [-0.3, 6], [0, 6.6], [0.3, 6.2], [0.66, 4.6]]) {
    const d = a - q;
    const p = [x - Math.sin(a) * -q * 4.4, y + Math.cos(a) * -q * 4.4];
    const e = [p[0] + Math.cos(d) * l, p[1] + Math.sin(d) * l];
    claws(ctx, [[e[0] - Math.cos(d), e[1] - Math.sin(d), d, 5, 1.5]], '#17100e');
    shape(ctx, snake([p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2], e], [2.7, 2.5, 1.9], 8).outline, far ? '#2e211c' : '#3a2922', '#1d1411', 0.25);
  }
}
// みみ: うしろは はいちゃ、うちがわは くらい くぼみ。ふちの うすい 毛は 1本ずつ（同じ はばの わに すると 作りものに 見える）
function rooEar(ctx, out, hole, rim, seed, dark) {
  const [b, a] = [out[0], out[3]];
  shape(ctx, out, lgrad(ctx, b[0], b[1], a[0], a[1], dark ? ['#7e4631', '#6f4a3b', '#5e453b'] : ['#a2624a', '#8f6451', '#77594b']));
  within(ctx, out, () => {
    shape(ctx, hole, lgrad(ctx, b[0], b[1], a[0], a[1], dark ? ['#3a221d', '#4c352d', '#6c5348'] : ['#33201c', '#54392f', '#8a6c5d']));
    const rnd = seeded(seed);
    const [H, E] = [dense(hole, 6), dense(rim, 8, false)];
    // おくから 外へ むかう 細い 毛
    for (const [c, w] of [[dark ? 'rgba(176,146,126,0.34)' : 'rgba(226,202,182,0.36)', 0.13], [dark ? 'rgba(30,16,14,0.35)' : 'rgba(56,34,28,0.35)', 0.16]]) {
      ctx.beginPath();
      for (let q = 0; q < 300; q++) {
        const [x, y] = H[Math.floor(rnd() * H.length)];
        const t = rnd() * 0.4;
        const u = a[0] - (a[0] - b[0]) * t - x;
        const l = 2 + rnd() * 3;
        const d = Math.atan2(-9, u * 0.4 + (rnd() - 0.5) * 6);
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l);
      }
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    // 前の ふちの 白っぽい 毛
    ctx.beginPath();
    for (let q = 0; q < 420; q++) {
      const [x, y] = E[Math.floor(rnd() * E.length)];
      const l = 1.6 + rnd() * 2.4;
      const d = -1.2 + (rnd() - 0.5) * 0.9;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l);
    }
    ctx.strokeStyle = dark ? 'rgba(206,176,154,0.5)' : 'rgba(246,230,212,0.6)';
    ctx.lineWidth = 0.13;
    ctx.stroke();
  });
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
// 顔: 四角く ふかい はなづら。はなは 平らな くろい ひふ、その うしろに ひげの つけねの くろい ところ、口の はしから 白が ほおへ
function rooFace(ctx, near) {
  const D = once('rooHead', () => { const P = dense(ROO_BODY); return P.slice(0, 63).concat(P.slice(-60)); });
  within(ctx, D, () => {
    const rnd = seeded(521);
    const strands = (n, make, c, w) => {
      ctx.beginPath();
      for (let q = 0; q < n; q++) {
        const [x, y, d, l] = make(rnd(), rnd(), rnd());
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l);
      }
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    drawHairs(ctx, once('rooHeadHair', () => hairs(near, 3600, 506, ROO_FLOW, { len: 1.5, light: 0.26, dark: 0.26, area: [-58, -104, -12, -72] })), 0.16, 0.6);
    // 白い 毛は たばで（べた ぬりの 帯だと はりつけた シールに 見える）。口の はしで ひろく、みみの ほうへ きえる
    // くちさきと あごは ぜんたいが 白っぽい はいいろ（とちゅうで 赤茶に もどすと、ぬりのこしに 見えた）。下の ふちだけ やわらかく くらい
    for (const [x, y, r, a] of [[-57, -83.4, 5, 0.95], [-54, -78.4, 6, 0.95], [-49, -78.4, 6, 0.9], [-44, -78.6, 5.6, 0.85], [-39.6, -78.8, 5, 0.6]]) {
      ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(217,205,192,${a})`, `rgba(217,205,192,${a * 0.9})`, `rgba(217,205,192,${a * 0.4})`, 'rgba(217,205,192,0)']);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    strands(260, (u, v, w) => [mix(-58, -36, u ** 1.2), mix(-80, -75.6, v), 0.1 + w * 0.5, 0.8 + v], 'rgba(255,250,244,0.45)', 0.16);
    strands(120, (u, v, w) => [mix(-58, -37, u), mix(-78.6, -75.6, v), 0.1 + w * 0.5, 0.8 + v], 'rgba(120,96,86,0.32)', 0.18);
    ctx.fillStyle = lgrad(ctx, 0, -78.4, 0, -75.6, ['rgba(96,74,68,0)', 'rgba(96,74,68,0.4)']);
    ctx.fillRect(-58, -78.4, 20, 3);
    const pale = (t0, u, v) => { const t = t0 ** 1.9; return [mix(-48, -27, t) - u * 4, mix(-81, -90, t ** 1.2) + (u + v - 1) * 2 * mix(3, 1.6, t), -0.1 - t * 0.5 + (v - 0.5) * 0.7, 1 + v * 1.2]; };
    strands(330, pale, 'rgba(240,222,204,0.36)', 0.2);
    strands(220, pale, 'rgba(255,248,238,0.42)', 0.13);
    // ひげの つけね: はなの うしろの くろい ところ。点を 列に ならべ、下の ふちから すぐ 白く する
    const lip = (u, v, w) => [mix(-58.4, -46.4, u) + (w - 0.5) * 3, mix(-86.4, -81.6, v) - u * 0.4, 0.5 + (w - 0.5), 0.7 + w * 0.7];
    ctx.fillStyle = rgrad(ctx, -48.4, -85.6, 4.4, ['rgba(26,18,18,0.8)', 'rgba(26,18,18,0.6)', 'rgba(26,18,18,0)']);
    ctx.fillRect(-52.8, -90, 8.8, 8.8);
    strands(260, lip, 'rgba(28,20,19,0.5)', 0.24);
    strands(170, lip, 'rgba(250,242,234,0.5)', 0.17);
    for (const [x, y] of [[-56.4, -84.2], [-55.8, -82.5], [-54.4, -84.4], [-52.6, -84.8], [-50.8, -85.2], [-53.8, -82.8], [-52, -83.1], [-50.2, -83.4], [-48.4, -83.7]]) disc(ctx, x, y, 0.42, '#130c0b');
    // くろい はな（毛の ない 平らな ひふ。上が ひかり、あなは よこ長の さけめ）
    shape(ctx, [[-58.4, -92.4], [-55.4, -92.7], [-51.4, -92.4], [-49.4, -90.6], [-50.2, -88.6], [-53, -87.2], [-55.4, -85.6], [-58.6, -85.6]], lgrad(ctx, -53, -93.4, -55, -85.6, ['#6b6060', '#2d2424', '#171212']));
    shape(ctx, [[-54.8, -88.2], [-52.8, -89.6], [-51, -89.6], [-51.8, -88.4], [-53.4, -87.6]], '#050404');
    stroke(ctx, [[-55.4, -91.3], [-53, -91.5], [-51.4, -90.9]], 'rgba(255,255,255,0.34)', 0.6);
    stroke(ctx, [[-57, -81.4], [-54, -80.6], [-50, -80.2], [-46.8, -79.6], [-45, -78.6]], 'rgba(40,22,19,0.85)', 0.5); // 口（みじかく、はしを 下げる。わらい顔に しない）
  });
  beastEye(ctx, -37.2, -95.2, 1.95, -0.3, { open: 0.66 });
  // ひげ（ほそく みじかめ）
  for (const [x, y, dx, dy] of [[-51.6, -83.2, -4.4, 5.4], [-50, -84.6, -7, 3.6], [-48.6, -83.6, -1.6, 7]]) stroke(ctx, [[x, y], [x + dx * 0.55, y + dy * 0.4], [x + dx, y + dy]], 'rgba(50,34,30,0.5)', 0.18);
}
const ROO_EAR1 = [[-27.4, -100.4], [-28.6, -108.4], [-25.4, -117.8], [-18, -126.6], [-12, -124.4], [-10.6, -114.6], [-14, -104.8], [-18.8, -97.4]];
const ROO_EAR2 = [[-33.4, -101], [-37.8, -108], [-40.6, -116.6], [-39.8, -125.6], [-34.4, -125], [-30, -116.8], [-27.6, -107.6], [-26.4, -100.6]];
const earRoot = (seed, n) => { const rnd = seeded(seed); return Array.from({ length: n }).flatMap(() => { const t = rnd(); const [x, y, l] = [mix(-28.4, -17.6, t), mix(-99.6, -96, t) + (rnd() - 0.5) * 2, 2 + rnd() * 2.6]; const a = -1.9 + t * 0.9 + (rnd() - 0.5) * 0.5; return [x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.2) * l, y + Math.sin(a + 0.2) * l]; }); };
export const kangaroo = {
  group: 'kangaroo', level: 1, similar: ['rabbit', 'koala', 'tasmanianDevil'],
  box: [-78, -130, 208, 98],
  draw(ctx) {
    const near = once('roo', ROO_COAT);
    const leg = once('rooLeg', () => rooFar(ROO_LEG2, [{ e: [-2, -8, 7, 9], h: 2 }, { L: [[19, 40], [19.6, 54], [18.6, 70]], w: 1.8, h: 1.2, groove: true }], [
      { L: [[-6, 6], [8, 26], [17, 48], [18, 80]], w: [4, 10, 13, 13], c: [208, 174, 142], a: 0.95, soft: 0.95 }, { L: [[22, 83], [-38, 85]], w: 7, c: [204, 172, 142] }, { e: [-36, 85.6, 8, 4.4], c: [58, 40, 34], a: 0.9 },
      { L: [[0, -18], [20, 4], [34, 24]], w: 8, c: [84, 48, 38], a: 0.6, soft: 0.95 }, // からだの 下の かげ
    ]));
    const arm = once('rooArm', () => rooFar(ROO_FAR, [{ e: [-33, -28, 7, 7], h: 1.6 }, { L: [[-37, -34], [-40.6, -26], [-46, -18]], w: 2.6, h: 1, groove: true }], [
      { L: [[-22, -54], [-27, -36]], w: 9, c: [74, 40, 32], a: 0.7, soft: 0.95 }, // むねから 出る ところの かげ
      { L: [[-37, -21], [-46, -11], [-57, 2]], w: [5, 8, 8], c: [204, 164, 130], a: 0.85, soft: 0.95 }, { e: [-58, 4, 6, 6], c: [54, 38, 32], a: 0.95 },
    ]));
    shape(ctx, ell(82, 90.4, 118, 3.2, 40), 'rgba(70,58,44,0.12)');
    rooEar(ctx, ROO_EAR2, [[-31.6, -102.4], [-36, -109], [-38.8, -117], [-38.4, -123.4], [-35.2, -121.6], [-31.8, -112], [-29.8, -103]], [[-33.6, -102.4], [-37.6, -109], [-40.2, -117], [-39.6, -124.4]], 511, true);
    claws(ctx, [[-35, 85.8, 2.85, 7.4, 3]], '#2c201c');
    paintRelief(ctx, leg);
    drawHairs(ctx, once('rooLegHair', () => hairs(leg, 2000, 503, flowOf([[-2, 0, 1.3], [8, 34, 1.2], [18, 62, 1.6], [-16, 84, PI]]), { len: 3 })), 0.28, 0.5);
    rooHand(ctx, -58, 4.6, 1.95, true);
    paintRelief(ctx, arm);
    drawHairs(ctx, once('rooArmHair', () => hairs(arm, 1300, 504, () => 2.2, { len: 2.6 })), 0.26, 0.5);
    claws(ctx, [[-6.4, 88.6, 2.9, 8.4, 3.4]], '#2c201c');
    rooHand(ctx, -33.6, 16, 1.85, false);
    paintRelief(ctx, near);
    drawHairs(ctx, once('rooHair', () => hairs(near, 11000, 501, ROO_FLOW, { len: 3.4, where: (x, y) => (y < -74 && x < -20 ? 0.5 : 1) })), 0.28, 0.5);
    drawHairs(ctx, once('rooFringe', () => fringe(near, 900, 502, ROO_FLOW, { len: 1.7, out: 0.3, keep: (x, y) => (x < -30 && y < -70 ? 0 : x > 100 ? 0.6 : 1) })
      .concat(fringe(near, 420, 505, ROO_FLOW, { len: 1.6, out: 0.3, form: 1, keep: (x, y) => (y > 78 || (y < 22 && x > 14) ? 0 : 1) }))), 0.3, 0.8);
    // そとがわの 小ゆびの つめ（まんなかの 長い ゆびより うしろ）
    claws(ctx, [[5, 89.6, 3, 5.4, 1.9]], '#2c201c');
    rooFace(ctx, near);
    rooEar(ctx, ROO_EAR1, [[-26, -102], [-27, -109], [-24.2, -117.4], [-18, -124.2], [-14.4, -120], [-15.2, -110.8], [-19.6, -103]], [[-26.8, -100.6], [-28.4, -108.4], [-25.2, -117.8], [-18.2, -126]], 512, false);
    // みみの つけねに あたまの 毛を かぶせる（はりつけた 耳に 見せない）
    drawHairs(ctx, [['140,80,60', earRoot(521, 60)], ['100,58,46', earRoot(522, 36)], ['178,116,90', earRoot(523, 26)]], 0.2, 0.75);
  },
};

// ---------- アフリカスイギュウ ----------
// 写真（ケープバッファローの オス）で はかった 比: かたの 高さ 1 に たいして、つのの はば 0.61〜0.67、つのの 上〜あご 0.37〜0.42、
//   おなかから 下の あし 0.37、まえあしの ひざ 0.075・すね 0.06、ひづめの はば 0.095。目の あいだは つのの はばの 0.26。
//   あたまを 大きく あしを 太く すると、つよい 動物ではなく ずんぐりした 人形に 見える。
// つのは「ひたいで くっつきそうな ざらざらの 板（ボス）→ 目の 高さまで 下がる → よこへ → 上へ はね上がって 先は 内むき」。ここが 絵の いのち。
//   ボスの 上は ほぼ 平ら（まるい 山 2つに すると、まんなかで わけた かみの毛に 見える）。
// 前を 見すえる 顔と 太い くび・かたを 見せる ため、体は ななめ よこ、あたまは こちらへ むける。
const AFB_BODY = [
  // くび → かたの こぶ → せなか → しり
  [-63, -44], [-56, -56], [-44, -63], [-30, -66.6], [-15, -71.4], [0, -78.4], [14, -81], [31, -76.6], [48, -71], [64, -70.4], [80, -68], [93, -59.6],
  [101, -46], [104, -29], [102.6, -12], [99, 3], [97, 14],
  // うしろあし（うしろ）: すねの くぼみ → とび節（うしろへ 出る）→ まっすぐな 下の あし
  [97.4, 22], [100.6, 29.6], [103, 35.6], [101, 41], [98.4, 48], [97.6, 56], [97.4, 62], [98.6, 67], [98.4, 74, 1], [85.6, 74, 1],
  // うしろあし（前）
  [86.4, 67], [87.6, 61], [87.6, 52], [88, 43], [86.4, 34], [81, 24], [73, 14], [64, 6], [54, 7.6], [40, 13], [26, 17.4], [13, 19],
  // まえあし（うしろ）: ひじ → うで → ひざ → 下の あし
  [9.4, 24.6], [6.8, 33], [4.6, 41], [4.6, 47], [2.8, 53], [1.4, 60], [2, 65], [3.6, 70], [4, 75, 1], [-9.4, 75, 1],
  [-8.8, 69.6], [-7.4, 64], [-7.2, 58], [-7.2, 52], [-8, 46], [-8, 40], [-10.6, 31], [-15, 22],
  // むね
  [-22, 19], [-31, 16.6], [-41, 9], [-50, -3], [-57, -17], [-61, -31],
];
const AFB_FORE2 = [[-36, 2, 1], [-40, 14], [-38, 26], [-35, 36], [-34, 42], [-33.6, 48], [-31.6, 56], [-31.6, 62], [-33.4, 67], [-34, 72.4, 1], [-21, 72.4, 1], [-22, 66], [-23.2, 60], [-23, 53], [-21.6, 46], [-21.6, 40], [-18, 30], [-13, 18], [-10, 2, 1]];
const AFB_HIND2 = [[56, 0, 1], [60, 6], [66, 18], [71, 27], [72.6, 35], [71.6, 43], [70, 52], [69.4, 59], [67.6, 64.6], [66.8, 70.6, 1], [79.2, 70.6, 1], [79.6, 64], [80, 56], [82, 46], [85.6, 37], [85, 30], [82, 20], [84, 2, 1]];
// しっぽは からだと いっしょに ふくらませる。根もとの 高さと 色が しりに とけて、上から はった おびに 見えない
const AFB_TAIL = snake([[82, -61.4], [92.4, -57], [100, -46], [104.6, -28], [106.2, -10], [106.6, 5]], [5, 8, 6.6, 5, 4.2, 4], 28).outline;
const AFB_HIDE = [58, 54, 55];
const AFB_COAT = () => relief({
  base: AFB_BODY,
  step: 1.65,
  row: 0.95,
  tol: 3.4,
  color: AFB_HIDE,
  cool: [0.86, 0.9, 1.02],
  warm: [1.04, 1, 0.95],
  contrast: 0.88,
  over: [
    { pts: [[-22, -64], [-6, -73], [10, -70], [21, -52], [24, -28], [20, -6], [13, 14], [6, 34], [-8, 34], [-13, 18], [-26, 4], [-33, -18], [-32, -46]], root: [0, 44, 0, 4], rise: 0.8, k2: 0.3 }, // かた
    { pts: [[68, -54], [82, -60], [95, -50], [101, -34], [100, -12], [96, 8], [95, 26], [86, 30], [80, 20], [68, 6], [60, -14], [61, -38]], root: [90, 36, 82, 2], rise: 1.8, k2: 0.34 }, // こし・もも
    { pts: AFB_TAIL, root: [89, -60, 101, -38], lift: 7, out: 1, k: 1.6 }, // しっぽ
  ],
  relief: [
    { e: [0, -48, 12, 17, 0.2], h: 3.4 }, { e: [-14, -14, 12, 15], h: 3.4 }, { e: [44, -12, 23, 20], h: 5 }, { e: [84, -30, 11, 16], h: 3 },
    { e: [-36, -8, 12, 16, 0.2], h: 4 }, // むね
    { e: [2, 20, 6, 6], h: 1.6 }, // ひじ
    { L: [[25, -62], [28, -42], [26, -20], [18, 6]], w: 9, h: 1.4, groove: true },
    { L: [[64, 4], [58, -10], [59, -28]], w: 6, h: 2.6, groove: true }, // わきばらの くぼみ
    { L: [[-20, -72], [-15, -58], [-17, -40]], w: 2, h: 1.6, groove: true }, { L: [[-12, -74], [-5, -58], [-7, -40]], w: 2, h: 1.5, groove: true }, { L: [[-2, -76], [5, -60], [4, -44]], w: 2.2, h: 1.1, groove: true }, // くびの しわ
    { L: [[-28, -30], [-27, -12], [-30, 8]], w: 3, h: 1.5, groove: true }, { L: [[-42, -20], [-38, -4], [-34, 12]], w: 2.4, h: 1.3, groove: true },
    { L: [[-15, 24], [-20, 12], [-21, 0]], w: 3.4, h: 2, groove: true }, // むねと 前あしの さかい
    { L: [[39, -52], [43, -32], [41, -8]], w: 3, h: 0.9, groove: true }, { L: [[48, -50], [52, -30], [50, -6]], w: 3, h: 0.8, groove: true },
    { e: [-2, 43.6, 6, 4.6], h: 2 }, { e: [96, 34, 5, 5], h: 1.8 }, // ひざ・とび節
    { e: [-3.4, 65, 5, 2.4], h: 1.2 }, { e: [92, 65, 5, 2.4], h: 1.2 }, // けづめの ふし
    { L: [[96, 38], [94.6, 48], [94, 60]], w: 1.6, h: 1, groove: true }, { L: [[1.6, 48], [-0.4, 56], [-1, 62]], w: 1.4, h: 0.8, groove: true },
    { L: [[88, 28], [94, 20], [97, 10]], w: 2.4, h: 0.8, groove: true },
  ],
  paint: [
    { L: [[-10, -76], [20, -78], [54, -70], [86, -64]], w: 9, c: [116, 111, 109], a: 0.6, soft: 0.95 }, // せなかは 光って はいいろ
    { e: [46, -32, 25, 20], c: [90, 84, 80], a: 0.55, soft: 0.95 }, { e: [4, -36, 12, 18], c: [92, 86, 83], a: 0.5, soft: 0.95 },
    { e: [85, -38, 13, 15], c: [106, 100, 96], a: 0.55, soft: 0.95 },
    // かわいた どろ: 大きさも 形も ばらばら（あしの 下と おなかに 多い）
    { e: [30, -55, 11, 3.6, 0.3], c: [146, 128, 108], a: 0.45, soft: 0.9 }, { e: [22, -62, 5, 2.4, 0.2], c: [150, 134, 114], a: 0.4, soft: 0.8 }, { e: [55, -16, 5, 8, 0.4], c: [132, 116, 98], a: 0.35, soft: 0.95 }, { e: [92, -16, 4, 8, -0.2], c: [130, 114, 98], a: 0.35, soft: 0.95 },
    { e: [14, 4, 5, 7, 0.4], c: [126, 108, 90], a: 0.34, soft: 0.95 }, { e: [73, -62, 8, 2.8, 0.2], c: [140, 126, 108], a: 0.4, soft: 0.9 }, { e: [40, 4, 12, 4, -0.2], c: [120, 102, 84], a: 0.4, soft: 0.95 },
    { L: [[-2, 30], [-3, 70]], w: 8, c: [76, 62, 54], a: 0.55, soft: 0.8 }, { L: [[92, 26], [92, 70]], w: 8, c: [76, 62, 54], a: 0.55, soft: 0.8 },
    { e: [-32, 4, 17, 20, 0.4], c: [42, 38, 38], a: 0.45, soft: 0.95 },
    // あたま・みみ・つのの 下の かげ（あたまが 前に 出て 見える）
    { L: [[-39, -60], [-43, -46], [-48, -33], [-56, -23]], w: 9, c: [26, 23, 25], a: 0.75, soft: 0.95 }, { L: [[-38, -54], [-28, -51], [-18, -43]], w: 5, c: [28, 25, 27], a: 0.6, soft: 0.95 },
    { L: [[-32, -61], [-20, -62], [-10, -64]], w: 4, c: [28, 25, 27], a: 0.6, soft: 0.95 },
  ],
});
// むこうがわの 2本の あしは 1つの 形に まとめて 計算する（つなぎめは からだに かくれる。べつべつに すると はじめて 描く とき おそい）
const AFB_LEGS2 = () => relief({
  base: [...AFB_FORE2, ...AFB_HIND2],
  step: 1.7,
  row: 1.1,
  tol: 3.4,
  color: [52, 46, 45],
  dim: 0.76,
  contrast: 0.7,
  relief: [
    { e: [-28, 43, 6, 4.4], h: 1.8 }, { L: [[-24.6, 47], [-26, 56], [-26, 64]], w: 1.4, h: 0.8, groove: true },
    { e: [80, 33, 5, 5], h: 1.6 }, { L: [[79, 38], [76.4, 50], [76, 62]], w: 1.5, h: 0.9, groove: true },
  ],
  paint: [{ L: [[-30, 8], [-24, 24]], w: 14, c: [24, 21, 22], a: 0.7, soft: 0.95 }, { L: [[68, 4], [76, 22]], w: 13, c: [24, 21, 22], a: 0.7, soft: 0.95 }],
});
// 顔（すこし 左を むき、あごを 上げて 見おろす）
const AFB_FACE = [
  [-61, -52], [-64.6, -44.6], [-64.4, -38], [-62.8, -31], [-62.8, -24], [-64.4, -17], [-64.9, -10], [-62.8, -4.4], [-58.8, -1], [-52.8, 0.8], [-46.2, -0.4], [-41.6, -4.6], [-39.4, -11.6],
  [-34.6, -19], [-28.6, -28], [-26.4, -38], [-28, -48], [-34, -56], [-48, -60],
];
const AFB_SKULL = () => relief({
  base: AFB_FACE,
  step: 0.9,
  row: 0.8,
  tol: 3,
  color: [60, 56, 57],
  contrast: 0.74,
  ao: 0.13,
  relief: [
    { e: [-47.6, -46, 9, 8], h: 3 }, { e: [-50, -34, 7.6, 10, 0.1], h: 3.4 }, { e: [-52, -23, 8, 8], h: 2.6 }, // はなすじ
    { e: [-53, -11, 11, 9], h: 4.4 }, // はなづら
    { e: [-60.6, -42, 5, 2.4, 0.26], h: 3.2 }, { e: [-33.6, -42.8, 7, 2.6, -0.24], h: 3.8 }, // まゆの もり上がり（はなの ほうへ 下がる ＝ にらむ 目）
    { e: [-61.4, -37.4, 3.2, 2.6], h: -1.6 }, { e: [-32.6, -38, 4, 3], h: -1.8 }, // 目の くぼみ
    { e: [-32, -28, 5, 9, 0.2], h: 1.8 },
    { L: [[-58.6, -33.4], [-60, -26], [-61, -20]], w: 1.7, h: 1, groove: true }, { L: [[-36.8, -33.6], [-38.8, -26], [-41, -20]], w: 1.9, h: 1.1, groove: true }, // なみだの みぞ
    { L: [[-63.6, -3.6], [-59.4, -5], [-53.4, -5.4], [-47, -5], [-41.6, -5]], w: 0.9, h: 1.2, groove: true }, // 口
  ],
  paint: [
    { L: [[-48, -52], [-51.6, -30], [-53, -18]], w: [8, 6.5, 6], c: [46, 42, 43], a: 0.75, soft: 0.8 },
    { e: [-35, -42, 9, 6], c: [92, 84, 80], a: 0.6, soft: 0.9 }, { e: [-60, -42, 6, 5], c: [90, 82, 78], a: 0.6, soft: 0.9 },
    { e: [-34, -24, 7, 10, 0.3], c: [78, 70, 66], a: 0.5, soft: 0.9 },
    { L: [[-66, -48], [-56, -50], [-48, -47], [-38, -50], [-26, -47]], w: 4, c: [24, 21, 23], a: 0.75, soft: 0.95 }, // ボスの 下の かげ
    { L: [[-62, -3], [-52.6, -1], [-43, -4]], w: 3, c: [78, 70, 70], a: 0.7, soft: 0.6 }, // 下くちびる
  ],
});
// つの: まんなかで くっつきそうな 平らな 板（ボス）→ 目の 高さまで 下がる 太い 根もと → 細い 先が 上へ。りんかくを じかに 決める
//   （太さを かえた ひもで 作ると、ボスが まるい 山に なる）
const AFB_HORN0 = [
  [-47.2, -68.6], [-44.6, -70.6], [-38.4, -71.4], [-30, -71], [-22.8, -66.4], [-16, -58.8], [-9, -53.4], [-1.6, -51.6], [4, -54.2], [6.8, -60.6], [6.8, -67.6], [4.2, -75], [2.8, -78.6, 1], [6.8, -76.4],
  [11.4, -70.4], [14, -62], [13.8, -53], [10.2, -44.8], [3.4, -39], [-5, -36.6], [-14, -37.6], [-22, -41], [-28.6, -44.6], [-34.6, -46.2], [-40.6, -45.4], [-45, -46.8], [-47.6, -52],
];
// ボスの ふちは けずれて でこぼこ（なめらかだと つるつるの かみの毛に 見える）
const afbWorn = (list, seed) => { const rnd = seeded(seed); return dense(list, 4).map(([x, y], i) => (i < 19 || i > 88 ? [x + (rnd() - 0.5) * 0.7, y + (rnd() - 0.5) * 0.9] : i === 48 ? [x, y, 1] : [x, y])); };
const AFB_HORNR = afbWorn(AFB_HORN0, 677);
const AFB_SPINER = [[-46, -59], [-38, -60], [-29, -58], [-20, -53], [-12, -47.4], [-4, -44.2], [4, -46], [9.8, -52.4], [10.8, -61], [8.8, -69], [4.6, -76]];
// ひだりは むこうへ まわるので すこし みじかい。ぴったり 同じ 形に しない
const afbLeft = (list) => list.map(([x, y, c], i) => [-47.6 - (x + 47.4) * 0.9, y + Math.sin(i * 1.7) * 0.7 + (x + 47) * 0.012, ...(c ? [c] : [])]);
const AFB_HORNL = afbWorn(afbLeft(AFB_HORN0), 678);
const AFB_SPINEL = afbLeft(AFB_SPINER);
const afbHorn = (pts, spine, seed) => relief({
  base: pts,
  step: 0.85,
  row: 0.8,
  k: 0.85, // 平たい 板に 見える ように ふくらみを おさえる
  color: [114, 108, 102],
  contrast: 0.88,
  tol: 5,
  ao: 0.2,
  warm: [1.03, 1, 0.95],
  relief: afbRough(spine, seed),
  paint: [
    { L: spine.slice(0, 4), w: 11, c: [126, 119, 110], a: 0.6, soft: 0.8 },
    { L: spine.slice(4, 8), w: 8, c: [104, 97, 91], a: 0.6, soft: 0.95 },
    { L: spine.slice(8), w: 7, c: [46, 42, 41], a: 0.92, soft: 0.95 },
    ...afbStains(spine, seed + 7),
  ],
});
// つのに そった 場所: i ＝ 根もとから 先へ（0〜59）、o ＝ まんなかの 線から 上下へ
const afbAlong = (spine) => { const S = snake(spine, [1, 1], 60).c; return (i, o) => { const k = clamp(i, 0, 58); const n = Math.floor(k); const [x, y] = S[n]; const [u, v] = S[n + 1]; const l = Math.hypot(u - x, v - y) || 1; return [mix(x, u, k - n) - ((v - y) / l) * o, mix(y, v, k - n) + ((u - x) / l) * o, Math.atan2(v - y, u - x)]; }; };
// ボスの ざらざら: つのに そって のびる あさい こぶと、よこの うね（木の 皮の ような 見え方。まるい あなを ならべると まだら もように 見える）
function afbRough(spine, seed) {
  const rnd = seeded(seed);
  const at = afbAlong(spine);
  const out = [];
  for (let q = 0; q < 46; q++) {
    const [x, y, a] = at(rnd() * 26, (rnd() - 0.5) * 20);
    out.push({ e: [x, y, 2 + rnd() * 2.6, 0.6 + rnd() * 0.7, a + (rnd() - 0.5) * 0.5], h: (rnd() - 0.42) * 2 });
  }
  for (let q = 0; q < 8; q++) {
    const i = 13 + q * 2.8 + rnd();
    const w = 8 * (1 - i / 90);
    out.push({ L: [-1, -0.3, 0.4, 1].map((k) => at(i - k * k * 1.6 + rnd() * 0.8, k * w).slice(0, 2)), w: 1.2, h: 0.5 + rnd() * 0.7, groove: true });
  }
  return out;
}
function afbStains(spine, seed) {
  const rnd = seeded(seed);
  const S = snake(spine, [1, 1], 60).c;
  return Array.from({ length: 24 }, () => {
    const [x, y] = S[Math.floor(rnd() * 34)];
    return { e: [x + (rnd() - 0.5) * 6, y + (rnd() - 0.5) * 13, 0.8 + rnd() * 2.2, 0.5 + rnd() * 1.3, rnd() * 3], c: rnd() < 0.55 ? [84, 75, 67] : [172, 164, 150], a: 0.2 + rnd() * 0.24, soft: 0.9 };
  });
}
const AFB_EARR = [[-29, -41], [-19.6, -38], [-9.4, -33.6], [-0.6, -26.4], [4.6, -17], [2.4, -11.6], [-5, -12], [-10.4, -14.6], [-17, -18.4], [-24.6, -25.6], [-29, -32]];
const AFB_EARL = [[-62, -41], [-69, -37.6], [-76.4, -31.6], [-81.6, -23], [-83.4, -15], [-78.6, -13.4], [-72.6, -17], [-66.6, -23.6], [-62.6, -31]];
function afbEar(ctx, out, hole, tip, seed, dark) {
  const [a, b] = [out[0], tip];
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], dark ? ['#1f1c1c', '#322d2c', '#3b3533'] : ['#262222', '#3f3937', '#4c4542']), 'rgba(16,13,13,0.7)', 0.3);
  within(ctx, out, () => {
    shape(ctx, hole, lgrad(ctx, a[0], a[1], b[0], b[1], dark ? ['#1d1817', '#40352f', '#5a4c45'] : ['#201a1a', '#463a35', '#6a5b52']));
    // なんこつの ひだ（つけねから 先へ）
    for (const [k, w, c] of [[0.3, 1.6, 'rgba(18,13,12,0.4)'], [0.62, 1.2, 'rgba(18,13,12,0.35)'], [0.46, 0.8, 'rgba(158,140,128,0.3)']]) {
      const n = hole.length;
      const at = (t) => { const f = (u) => { const i = clamp(u, 0, n - 1.01); const q = Math.floor(i); return [mix(hole[q][0], hole[q + 1][0], i - q), mix(hole[q][1], hole[q + 1][1], i - q)]; }; const [p, q] = [f(t * 3.2), f(n - 1 - t * 3)]; return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; };
      stroke(ctx, [at(0.05), at(0.4), at(0.7), at(0.96)], c, w);
    }
  });
  // ふさ: 上の ふちの うちがわと 下の ふちから、長さの ちがう 先細りの 毛の たばを かさねる（同じ 長さに そろえると くしに 見える）
  const P = dense(out, 8);
  const rnd = seeded(seed);
  const right = tip[0] > out[0][0];
  const make = (n, len, wide) => Array.from({ length: n }, () => {
    const top = rnd() < 0.36;
    const t = top ? 0.04 + rnd() * 0.3 : 0.38 + rnd() * 0.42;
    const [x, y] = P[Math.floor(t * P.length)];
    const l = len * (0.45 + rnd() ** 1.5 * 0.9);
    return [x, y - (top ? -0.4 : 1), (right ? 1.1 : 2.04) + (rnd() - 0.5) * 0.7, l, wide * (0.6 + rnd() * 0.6), (right ? 1 : -1) * l * (0.05 + rnd() * 0.14)];
  });
  locks(ctx, make(46, 8, 1.5), '#191514');
  locks(ctx, make(34, 6.4, 0.7), 'rgba(112,99,90,0.6)');
  locks(ctx, make(40, 7.6, 0.8), 'rgba(14,11,11,0.85)');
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
const AFB_FLOW = flowOf([[-12, -70, 0.6], [20, -72, 0.25], [66, -66, 0.3], [98, -44, 1.3], [0, -30, 1.2], [42, -26, 0.5], [44, 6, 0.3], [78, -14, 1.2], [92, 30, 1.6], [-36, -4, 1.5], [-20, 14, 1.3], [-2, 46, 1.6], [-42, -34, 1.6]]);
// かわいて ひびわれた どろの かけら（どろあびが すき。せなかの 上と わきばら）
function afbMud(ctx) {
  const rnd = seeded(655);
  const list = once('afbMud', () => [[26, -66, 13, 5, 46], [52, -58, 9, 5, 20], [84, -52, 7, 7, 16], [8, -10, 7, 12, 16]].flatMap(([x, y, w, h, n]) => Array.from({ length: n }, () => {
    const [a, d, r] = [rnd() * 6.3, rnd() ** 0.7, 0.3 + rnd() ** 2 * 1.1];
    const [u, v] = [x + Math.cos(a) * d * w, y + Math.sin(a) * d * h];
    return [0, 1.3, 2.4, 3.7, 5].map((k) => [u + Math.cos(k) * r * (0.6 + rnd() * 0.7), v + Math.sin(k) * r * (0.4 + rnd() * 0.5)]);
  })));
  for (const [dy, c] of [[0.35, 'rgba(18,15,14,0.5)'], [0, 'rgba(158,140,118,0.62)']]) {
    ctx.beginPath();
    for (const P of list) { P.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y + dy)); ctx.closePath(); }
    ctx.fillStyle = c;
    ctx.fill();
  }
}
export const africanBuffalo = {
  group: 'bovid', level: 2, similar: ['waterBuffalo', 'bison', 'cow'],
  box: [-107, -90, 115, 80],
  draw(ctx) {
    const body = once('afb', AFB_COAT);
    const legs = once('afbLegs2', AFB_LEGS2);
    const skull = once('afbSkull', AFB_SKULL);
    const hornR = once('afbHR', () => afbHorn(AFB_HORNR, AFB_SPINER, 611));
    const hornL = once('afbHL', () => afbHorn(AFB_HORNL, AFB_SPINEL, 631));
    shape(ctx, ell(32, 74.8, 76, 3.2, 40), 'rgba(70,58,44,0.14)');
    paintRelief(ctx, legs);
    afbHoof(ctx, -34.6, -20.8, 67, 72.8, true);
    afbHoof(ctx, 66.4, 79.6, 65.4, 71, true);
    drawHairs(ctx, once('afbFarHair', () => hairs(legs, 1300, 602, () => 1.6, { len: 2.4, light: 0.6 })), 0.24, 0.5);
    paintRelief(ctx, body);
    drawHairs(ctx, once('afbHair', () => hairs(body, 4500, 601, AFB_FLOW, { len: 3, light: 0.4, dark: 0.35 })), 0.26, 0.5);
    afbMud(ctx);
    afbHoof(ctx, -10, 4.4, 69, 75.4, false);
    afbHoof(ctx, 85, 98.8, 68, 74.6, false);
    // せなかと くびの うえの あらい 毛・おなかの ふち
    drawHairs(ctx, once('afbFringe', () => fringe(body, 480, 604, AFB_FLOW, { len: 2.2, out: 0.2, keep: (x, y) => (y < -60 ? (x < 22 ? 1.7 : 0.8) : y > 62 ? 0 : y > 26 ? 0.4 : 0.7) })), 0.3, 0.8);
    // しっぽの まるみ: せの 光と、しりに おとす かげ。どちらも 根もとと 先で きえる（はじめから 線が あると、はりつけた おびに 見えた）
    const fade = (c, a, end) => lgrad(ctx, 0, -58, 0, end, [`rgba(${c},0)`, `rgba(${c},${a})`, `rgba(${c},${a})`, `rgba(${c},${a * 0.35})`, `rgba(${c},0)`]);
    for (const w of [4, 2.8, 1.6]) stroke(ctx, [[90, -53.6], [96, -45], [100, -31], [101.2, -20]], fade('14,12,14', 0.2, -17), w);
    for (const w of [3, 2.1, 1.2]) stroke(ctx, [[93, -57], [100, -46], [104.4, -28], [106, -10], [106.4, 4]], fade('134,124,118', 0.17, 4), w);
    afbTuft(ctx);
    // うなじの あらい たてがみ（くびから かたの こぶまで）
    const nape = once('afbNape', () => { const rnd = seeded(656); const P = dense(AFB_BODY.slice(1, 8), 12, false); return Array.from({ length: 230 }, () => { const [x, y] = P[Math.floor(rnd() * P.length)]; return [x, y + 0.6 + rnd() * 2.4, -0.62 + rnd() * 0.8, 2.6 + rnd() * 3.6, 0.26 + rnd() * 0.2, rnd() * 1.4]; }); });
    locks(ctx, nape.slice(0, 150), 'rgba(30,26,26,0.85)');
    locks(ctx, nape.slice(150), 'rgba(120,110,104,0.6)');
    ctx.save();
    ctx.translate(-14.4, -18.6);
    ctx.scale(0.855, 0.855);
    afbEar(ctx, AFB_EARL, [[-66, -36], [-72, -32], [-77.6, -25.6], [-80.6, -17], [-77, -16.4], [-71, -21], [-66, -28]], [-82.4, -15], 641, true);
    afbEar(ctx, AFB_EARR, [[-25, -35.6], [-15, -32.4], [-6, -26.6], [1.6, -16.6], [-4, -14.6], [-13, -19], [-22, -26.6]], [3.6, -14], 642, false);
    paintRelief(ctx, skull);
    afbLook(ctx, skull);
    paintRelief(ctx, hornL);
    paintRelief(ctx, hornR);
    afbCracks(ctx, AFB_SPINEL, hornL, 661);
    afbCracks(ctx, AFB_SPINER, hornR, 662);
    afbSeam(ctx);
    ctx.restore();
  },
};
// 顔の こまかい ところ: 目・しわ・ぬれた はな・はなの あな・口・あごの 毛
function afbLook(ctx, skull) {
  within(ctx, AFB_FACE, () => {
    drawHairs(ctx, once('afbFaceHair', () => hairs(skull, 2700, 671, flowOf([[-47, -50, 1.7], [-60, -44, 2.4], [-34, -44, 0.7], [-50, -26, 1.65], [-62, -26, 1.9], [-32, -26, 1.2], [-52, -4, 1.5]]), { len: 1.9, light: 0.7, dark: 0.45, where: (x, y) => (y > -20 && y < -5 && x < -41 ? 0 : 1) })), 0.17, 0.6);
    // 目の まわりの 白っぽく かわいた 毛（年とった オスに 多い）
    const rnd = seeded(672);
    ctx.beginPath();
    for (let q = 0; q < 150; q++) {
      const right = rnd() < 0.58;
      const [cx, cy, sx, d] = right ? [-35, -45, 6.4, -0.5] : [-59.6, -44.4, 4, -2.6];
      const [x, y] = [cx + (rnd() - 0.5) * 2 * sx, cy + (rnd() - 0.5) * 6];
      const a = d + (rnd() - 0.5) * 0.9;
      const l = 1.2 + rnd() * 2;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    ctx.strokeStyle = 'rgba(176,164,152,0.42)';
    ctx.lineWidth = 0.22;
    ctx.stroke();
    // しわ（くらい 線の すぐ 下に うすい 光を そえて へこみに 見せる）
    for (const L of [
      [[-37.6, -41.4], [-33, -42.6], [-28.6, -41.4]], [[-38.4, -43.6], [-33, -44.8], [-28, -43.6]], [[-58, -41], [-61, -42], [-63.8, -41.2]], [[-57.4, -43.2], [-61, -44.2], [-64, -43.4]], // 上の まぶた
      [[-37, -34.6], [-32.8, -33.2], [-28.8, -34.8]], [[-36, -32.2], [-32.4, -31], [-29.4, -32.2]], [[-58.4, -34], [-61, -32.8], [-63.2, -33.8]],
      [[-37.4, -30], [-39.6, -25], [-40.4, -20.4]], [[-59.4, -30], [-60.6, -25], [-61, -20.4]], [[-37.4, -14.6], [-39.6, -17.6], [-39.6, -21]],
    ]) {
      stroke(ctx, L.map(([x, y]) => [x + 0.35, y + 0.5]), 'rgba(196,184,176,0.2)', 0.45);
      stroke(ctx, L, 'rgba(12,10,12,0.62)', 0.42);
    }
    // ぬれた はな: ひろく 平らで、上が ひかる
    const pad = [[-62.9, -12], [-61.6, -16.4], [-57.2, -19.2], [-51.8, -19.8], [-46.3, -18.4], [-42.9, -14], [-43.4, -9.4], [-47.6, -7.4], [-53.3, -6.6], [-58.5, -7], [-62.2, -8.6]];
    shape(ctx, pad, lgrad(ctx, -58, -20, -50, -6, ['rgba(112,108,114,0.95)', 'rgba(74,70,75,0.95)', 'rgba(42,39,42,0.9)', 'rgba(34,31,34,0.5)']));
    within(ctx, pad, () => {
      ctx.fillStyle = rgrad(ctx, -56, -17.4, 8, ['rgba(214,220,232,0.42)', 'rgba(214,220,232,0.12)', 'rgba(214,220,232,0)']);
      ctx.fillRect(-66, -26, 24, 18);
      for (let q = 0; q < 150; q++) { // はなの ひふの 細かい つぶ
        const [x, y] = [-65 + rnd() * 24, -20 + rnd() * 13];
        disc(ctx, x, y, 0.14 + rnd() * 0.14, rnd() < 0.5 ? 'rgba(230,234,242,0.16)' : 'rgba(0,0,0,0.26)');
      }
      stroke(ctx, [[-58.5, -18], [-55.9, -18.7], [-53.3, -18.6]], 'rgba(255,255,255,0.5)', 0.6);
      stroke(ctx, [[-49.1, -17.8], [-47.1, -17]], 'rgba(255,255,255,0.32)', 0.5);
      stroke(ctx, [[-53, -14], [-53.3, -10], [-53.3, -6]], 'rgba(8,7,9,0.75)', 0.6);
    });
    // はなの あな（コンマの かたち。左右で 大きさを かえる）
    shape(ctx, [[-62.1, -12.4], [-60.7, -14.8], [-58.4, -14], [-57.5, -11.4], [-58.7, -9.8], [-60.1, -10.8], [-61.2, -10.6]], '#070607', 'rgba(140,134,140,0.35)', 0.4);
    shape(ctx, [[-43.8, -13], [-45.6, -15.6], [-48.5, -14.6], [-49.5, -11.6], [-48, -9.7], [-46.3, -11], [-44.8, -10.6]], '#070607', 'rgba(140,134,140,0.35)', 0.4);
    // 口: まんなかが 上、はしが 下（わらわない。いかめしく）
    stroke(ctx, [[-53.3, -6.4], [-53.4, -5]], 'rgba(8,7,9,0.8)', 0.6);
    stroke(ctx, [[-62.7, -3.2], [-60.2, -4.3], [-57.2, -4.7], [-53.4, -4.8], [-49.1, -4.7], [-45.4, -4], [-43.3, -2.8]], 'rgba(11,9,10,0.9)', 0.55);
    stroke(ctx, [[-60.6, -3.2], [-56.4, -3.7], [-50.5, -3.8], [-45.9, -3.2]], 'rgba(170,160,162,0.26)', 0.5);
  });
  // 目: 小さめで、まゆの かげの 下から にらむ
  for (const [x, y, r, tilt, flip] of [[-61.4, -37, 1.95, 0.24, -1], [-32.6, -37.6, 2.3, -0.24, 1]]) {
    ctx.fillStyle = rgrad(ctx, x, y - 0.6, r * 3, ['rgba(8,6,8,0.66)', 'rgba(8,6,8,0.3)', 'rgba(8,6,8,0)']);
    ctx.fillRect(x - r * 3, y - r * 4, r * 6, r * 7);
    beastEye(ctx, x, y, r, tilt, { iris: '#2e1c13', flip, open: 0.6, under: 'rgba(150,132,124,0.55)' });
    const f = flip;
    stroke(ctx, [[x - f * r * 1.9, y + r * 0.5], [x - f * r * 0.6, y - r * 0.95], [x + f * r * 1, y - r * 1.5], [x + f * r * 2, y - r * 1.2]], 'rgba(10,8,9,0.8)', r * 0.45); // かぶさる まぶた
    stroke(ctx, [[x - f * r * 1.4, y - r * 0.6], [x + f * r * 0.2, y - r * 1.7], [x + f * r * 1.6, y - r * 2]], 'rgba(150,138,130,0.35)', r * 0.3);
  }
  // あごの 毛
  const rnd = seeded(673);
  const beard = (n, len, wide) => Array.from({ length: n }, () => { const t = rnd(); return [mix(-60, -43, t), -1.8 + Math.sin(t * PI) * 1.8, PI / 2 + (rnd() - 0.5) * 0.5 - 0.1, len * (0.4 + rnd() * 0.8) * (0.6 + Math.sin(t * PI) * 0.6), wide, (rnd() - 0.4) * 1.6]; });
  locks(ctx, beard(34, 7, 1.1), '#171314');
  locks(ctx, beard(20, 5, 0.5), 'rgba(112,100,94,0.55)');
}
// つのの 表面: 根もとほど ふかい ひび・小さな あな。先は なめらか（線を 先まで ひくと 毛に 見える）
function afbCracks(ctx, spine, R, seed) {
  const [furrows, pits] = once(`afbCr${seed}`, () => {
    const rnd = seeded(seed);
    const at = afbAlong(spine);
    const out = [[], []];
    for (let q = 0; q < 46; q++) { // みぞ: ゆるく なみうち、両はしが 細く きえる
      const [i, n] = [rnd() ** 1.3 * 27, 2 + rnd() * 7];
      let o = (q / 46 - 0.5) * 21 + (rnd() - 0.5) * 2;
      const w = 0.16 + rnd() ** 2 * 0.5;
      const C = Array.from({ length: 7 }, (_, k) => { o += (rnd() - 0.5) * 0.9; return at(i + (k / 6) * n, o * (1 - i / 70)); });
      const side = (d) => C.map(([x, y, a], k) => { const t = Math.sin((k / 6) * PI) * w * d; return [x - Math.sin(a) * t, y + Math.cos(a) * t]; });
      const P = side(1).concat(side(-1).reverse());
      if (P.every(([m, n2]) => R.deep(m, n2))) out[0].push(P);
    }
    for (let q = 0; q < 170; q++) {
      const i = rnd() ** 1.4 * 36;
      const [x, y, a] = at(i, (rnd() - 0.5) * 21 * (1 - i / 80));
      if (R.deep(x, y)) out[1].push([x, y, 0.12 + rnd() ** 2 * 0.36, a]);
    }
    return out;
  });
  for (const [dx, c] of [[0.3, 'rgba(232,226,212,0.34)'], [0, 'rgba(34,28,25,0.62)']]) {
    ctx.beginPath();
    for (const P of furrows) { P.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x + dx * 0.6, y + dx)); ctx.closePath(); }
    for (const [x, y, r, a] of pits) { ctx.moveTo(x + dx * 0.6 + r * 1.7 * Math.cos(a), y + dx + r * 1.7 * Math.sin(a)); ctx.ellipse(x + dx * 0.6, y + dx, r * 1.7, r * 0.9, a, 0, PI * 2); }
    ctx.fillStyle = c;
    ctx.fill();
  }
}
// 左右の ボスの さかい: まっすぐな 線を ひかず、ざらざらの ふちが かみあう くらい 谷に する（まっすぐだと かみの 分けめに 見える）
function afbSeam(ctx) {
  const rnd = seeded(674);
  shape(ctx, [[-49.4, -69.6], [-47.4, -68.4], [-45.4, -70], [-46, -64], [-45.6, -59], [-46.8, -54], [-46, -49], [-49.2, -49], [-48.4, -54], [-49.2, -60], [-48.6, -65]], lgrad(ctx, -47, -70, -47, -48, ['rgba(74,66,60,0.55)', 'rgba(38,32,30,0.7)', 'rgba(24,20,20,0.85)']));
  const zig = Array.from({ length: 12 }, (_, k) => [-47.4 + (rnd() - 0.5) * 1.5, -68.4 + k * 1.75]);
  stroke(ctx, zig, 'rgba(12,9,9,0.8)', 0.5);
  for (let q = 0; q < 16; q++) { // 谷を またぐ 角の すじ
    const y = -67.6 + rnd() * 17;
    const x = -47.4 + (rnd() - 0.5) * 3;
    stroke(ctx, [[x - 1 - rnd(), y + rnd()], [x, y + 0.5], [x + 1 + rnd(), y - rnd() * 0.6]], rnd() < 0.5 ? 'rgba(170,160,146,0.5)' : 'rgba(18,14,14,0.55)', 0.34);
  }
  const list = Array.from({ length: 34 }, () => { const x = -47.4 + (rnd() - 0.5) * 9; return [x, -45.6 + rnd() * 1.6, -PI / 2 + (x + 47.4) * 0.1 + (rnd() - 0.5) * 0.4, (2.2 + rnd() * 3) * (1.1 - Math.abs(x + 47.4) / 7), 0.6, (rnd() - 0.5) * 0.6]; });
  locks(ctx, list, 'rgba(26,22,22,0.85)');
}
// ひづめ: 先の とがった ひづめが 2つに わかれる（ウシの なかま）。まるく すると ゾウの 足に 見える。うしろに 小さな けづめ 2つ
function afbHoof(ctx, x0, x1, y0, y1, far) {
  const X = (t) => mix(x0, x1, t);
  const h = y1 - y0;
  const tone = far ? ['#3a3330', '#231e1c', '#131010'] : ['#716458', '#40382f', '#1d1918'];
  for (const [x, y] of [[X(0.6), y0 - 2.6], [X(0.78), y0 - 2.8]]) shape(ctx, [[x - 0.9, y - 1], [x + 0.9, y - 0.8], [x + 1, y + 1], [x - 0.2, y + 1.3]], far ? '#1f1a19' : '#2e2725');
  shape(ctx, [[X(0.44), y0 - 0.4], [X(0.94), y0 + 0.2], [X(1.02), y0 + h * 0.6], [X(1.02), y1, 1], [X(0.4), y1 + 0.5, 1], [X(0.38), y0 + h * 0.55]], lgrad(ctx, x0, y0, x1, y1, tone), '#141010', 0.3);
  shape(ctx, [[X(0.1), y0], [X(0.44), y0 - 0.4], [X(0.47), y0 + h * 0.5], [X(0.36), y1, 1], [X(-0.12), y1, 1], [X(-0.02), y0 + h * 0.5]], lgrad(ctx, x0, y0, x1, y1, tone), '#141010', 0.3);
  stroke(ctx, [[X(0.46), y0], [X(0.45), y0 + h * 0.5], [X(0.37), y1 - 0.4]], 'rgba(6,4,4,0.9)', 0.7);
  if (!far) { stroke(ctx, [[X(0.12), y0 + 1.2], [X(0), y1 - 1.2]], 'rgba(236,222,204,0.3)', 0.7); stroke(ctx, [[X(0.54), y0 + 1.4], [X(0.48), y1 - 1.2]], 'rgba(236,222,204,0.2)', 0.6); }
  // ひづめの 上の ふちに 毛を かぶせる（ブーツを はいた ように しない）
  locks(ctx, Array.from({ length: 20 }, (_, q) => [X(0.17 + (q / 19) * 0.7), y0 - 2.2, PI / 2 + 0.12, 2.4 + ((q * 7) % 5) * 0.4, 0.9, ((q * 3) % 4 - 1.5) * 0.2]), far ? 'rgba(30,26,25,0.8)' : 'rgba(66,56,50,0.7)');
}
// しっぽの ふさ: 1つの しずく形に、先細りの 毛を かさねる
function afbTuft(ctx) {
  shape(ctx, [[105.4, 0], [107.6, 0], [110, 8], [110.6, 17], [109.6, 25], [108.4, 33, 1], [105.4, 27], [103, 18], [103.4, 8]], '#15110f');
  const rnd = seeded(651);
  const make = (n, w, l) => Array.from({ length: n }, () => { const t = rnd(); return [106.6 + (rnd() - 0.5) * 5 * (0.3 + t), 1 + t * 17, PI / 2 + (rnd() - 0.5) * 0.34, l * (0.7 + rnd() * 0.5), w, (rnd() - 0.4) * 2.6]; });
  locks(ctx, make(26, 1.3, 17), '#15110f');
  locks(ctx, make(22, 0.5, 13), 'rgba(98,86,78,0.55)');
}

export const SPECIES = { kangaroo, africanBuffalo };
export const MARK_POINTS = {
  kangaroo: [[12, 87, -1], [118, 66, 1], [40, -50, 1], [-50, -7, -1]],
  africanBuffalo: [[-70, -72, -1], [-4, -66, 1], [66, -50, 1], [-79, -39, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
