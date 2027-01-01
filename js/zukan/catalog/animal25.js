// catalog/animal25.js — どうぶつの ずかん画: クーズー・キョン（v0.61.0 で 写真と くらべて はじめから 描きなおし）。
// きまりは catalog/animal12.js・animal2.js の 先頭。
// - まえの 絵は どちらも「たるに ぼうを さした」形で、クーズーの つのは 針金の らくがき、キョンは 茶色い ウシに 見えた。
//   写真で かたの 高さ・どうの あつみ・くび・あしの 太さを はかり、その 比で りんかくを 決めなおした（数は 種類ごとの コメント）
// - 写真は 形と 色を たしかめる ためだけに 使い、なぞって いない（しせいと むきは 自分で 決めた）
// - 2頭とも 顔を こちらへ むける。つのの V字・ひたいの すじ・大きな みみは よこ顔では かさなって 見えない ため
// - relief などの 部品は animal21.js と 同じ 考えかた（ファイルごとに 調整できる ように、うつして 使う）

import {
  PI, ell, shape, stroke, disc, within, rgrad, lgrad, seeded, snake,
} from '../draw.js';

// ---------- 部品 ----------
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
        const w = Array.isArray(W) ? mix(W[Math.floor(at * (W.length - 1) * 0.9999)], W[Math.min(W.length - 1, Math.floor(at * (W.length - 1) * 0.9999) + 1)], (at * (W.length - 1) * 0.9999) % 1) : W;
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
// 先細りの 毛の たば [x, y, むき, 長さ, いちばん ふとい ところの 太さ, まがり]。根もとも 細くする（太い ままだと 切った おびが ならんで 見えた）
function locks(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, a, l, w, b] of list) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const P = (t, o) => [x + c * l * t - s * (b * t * t + o), y + s * l * t + c * (b * t * t + o)];
    ctx.moveTo(...P(0, -w * 0.12));
    ctx.lineTo(...P(0.35, -w * 0.46));
    ctx.lineTo(...P(0.7, -w * 0.26));
    ctx.lineTo(...P(1, 0));
    ctx.lineTo(...P(0.7, w * 0.26));
    ctx.lineTo(...P(0.35, w * 0.46));
    ctx.lineTo(...P(0, w * 0.12));
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
}
// ---------- 2種で 使う 部品 ----------
// ひづめ: 先の とがった つめが 2つ。ほそい あしに あわせて 小さく 描く（大きいと ブーツを はいた ように 見える）
// (x, y) ＝ じめんに つく まんなか、w ＝ はば、h ＝ 高さ、lean ＝ 上の ふちの よこずれ（あしの かたむきに あわせる）
function hoof(ctx, x, y, w, h, lean, tone, far = false) {
  const [a, b] = [x - w / 2, x + w / 2];
  const t = y - h;
  const c = far ? tone.map((v) => v * 0.72) : tone;
  const g = lgrad(ctx, a, t, b, y, [css(c[0] * 1.5, c[1] * 1.5, c[2] * 1.5), css(...c), css(c[0] * 0.5, c[1] * 0.5, c[2] * 0.5)]);
  shape(ctx, [[x - w * 0.02 + lean, t], [b - w * 0.1 + lean, t + h * 0.06], [b, y - h * 0.3], [b - w * 0.03, y, 1], [x - w * 0.1, y, 1], [x - w * 0.12, y - h * 0.5]], g, css(c[0] * 0.4, c[1] * 0.4, c[2] * 0.4), 0.2);
  shape(ctx, [[a + w * 0.16 + lean, t + h * 0.06], [x + w * 0.04 + lean, t], [x + w * 0.02, y - h * 0.5], [x - w * 0.06, y, 1], [a - w * 0.06, y, 1], [a + w * 0.04, y - h * 0.5]], g, css(c[0] * 0.4, c[1] * 0.4, c[2] * 0.4), 0.2);
  stroke(ctx, [[a + w * 0.24 + lean, t + h * 0.3], [a + w * 0.12, y - h * 0.3]], `rgba(255,244,228,${far ? 0.12 : 0.28})`, w * 0.07);
}
// みみ: おわんの 形。うらがわの 毛の 色 → 中の くぼみ → 前の ふちから 中へ のびる 毛。毛は 1本ずつ（ふちを 同じ はばで ぬると 作りものに 見える）
function earCup(ctx, { out, hole, root, tip, back, deep, rim, inner = 190, seed, dim = 1, w = 0.16 }) {
  const c = (v, a = 1) => css(v[0] * dim, v[1] * dim, v[2] * dim, a);
  shape(ctx, out, lgrad(ctx, root[0], root[1], tip[0], tip[1], back.map((v) => c(v))), c(back[2].map((v) => v * 0.5), 0.7), 0.25);
  within(ctx, out, () => {
    shape(ctx, hole, lgrad(ctx, root[0], root[1], tip[0], tip[1], deep.map((v) => c(v))));
    const rnd = seeded(seed);
    const H = dense(hole, 8);
    const far = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
    const dir = Math.atan2(tip[1] - root[1], tip[0] - root[0]);
    // なんこつの ひだ（つけねから 先へ）
    for (const [o, l] of [[-0.3, 0.78], [0.02, 0.86], [0.32, 0.74]]) {
      const P = (t, k) => [root[0] + Math.cos(dir + o * k) * far * t, root[1] + Math.sin(dir + o * k) * far * t];
      stroke(ctx, [P(0.2, 1.1), P(0.45, 1.2), P(l, 0.7)], c(deep[0], 0.5), far * 0.07);
      stroke(ctx, [P(0.24, 1.3), P(0.46, 1.4), P(l, 0.85)], c(rim, 0.22), far * 0.045);
    }
    for (const [n, len, k, a] of [[inner, 0.3, 1, 0.55], [inner * 0.6, 0.42, 1, 0.4], [inner * 0.3, 0.3, 0.55, 0.35]]) {
      ctx.beginPath();
      for (let q = 0; q < n; q++) {
        const [x, y] = H[Math.floor(rnd() * H.length)];
        // ふちから 中の ほうへ、先に なびく
        const mx = mix(root[0], tip[0], 0.55);
        const my = mix(root[1], tip[1], 0.55);
        const d = Math.atan2(mix(my - y, Math.sin(dir) * far * 0.5, 0.45), mix(mx - x, Math.cos(dir) * far * 0.5, 0.45)) + (rnd() - 0.5) * 0.6;
        const l = far * len * (0.25 + rnd() * 0.75);
        ctx.moveTo(x - Math.cos(d) * 0.5, y - Math.sin(d) * 0.5);
        ctx.lineTo(x + Math.cos(d) * l * 0.5, y + Math.sin(d) * l * 0.5);
        ctx.lineTo(x + Math.cos(d + 0.25) * l, y + Math.sin(d + 0.25) * l);
      }
      ctx.strokeStyle = c(rim.map((v) => v * k), a);
      ctx.lineWidth = w;
      ctx.stroke();
    }
  });
}
// 線に そった 毛の たば: L の 上に n本。むき・長さ・太さを 1本ずつ かえる（同じだと くしに 見える）
function tufts(L, n, seed, { a, spread = 0.5, len, w, bend = 0, jit = 0.6 }) {
  const P = dense(L, 12, false);
  const rnd = seeded(seed);
  const val = (v, t) => (Array.isArray(v) ? mix(v[Math.floor(t * (v.length - 1) * 0.999)], v[Math.floor(t * (v.length - 1) * 0.999) + 1], (t * (v.length - 1)) % 1) : v);
  return Array.from({ length: n }, () => {
    const t = rnd();
    const [x, y] = P[Math.floor(t * (P.length - 1))];
    const l = val(len, t) * (0.45 + rnd() * 0.75);
    return [x + (rnd() - 0.5) * 2 * jit, y + (rnd() - 0.5) * 2 * jit, val(a, t) + (rnd() - 0.5) * spread, l, w * (0.6 + rnd() * 0.7), (bend + (rnd() - 0.5) * 0.3) * l];
  });
}

// ---------- クーズー（オス） ----------
// 写真 kudu/02・04・07・16（よこ）、03・04・15（こちらむき）で はかった 比。かたの 高さ 1 に たいして（ほんもの → 絵）:
//   どうの 長さ 0.80〜1.0 → 0.87、むねの あつみ 0.47〜0.49 → 0.47、こしの 前の くびれ 0.35〜0.42 → 0.36、おなかから 下 0.52 → 0.54、
//   くびの まんなか 0.25〜0.32 → 0.27、あたま 0.27〜0.29 → 0.28、みみ 0.14〜0.17 → 0.18、すね 0.05〜0.06 → 0.05、とび節の 高さ 0.33 → 0.34、
//   つのの まっすぐな 高さ 0.52〜0.60 → 0.60、つのの 根もとの 太さ 0.08 → 0.08（目から みみまでの 間と 同じ くらい）。
// まえの 絵は つのが ほそい ぎざぎざの 線で、くびも あしも みじかかった。たてに 長い 絵に して、あたまを 高く 上げる。
const KUD_BODY = [
  // うなじ → くび → かたの こぶ → せなか → しり
  [-33, -38], [-29.6, -30], [-25, -21], [-19.8, -14.6], [-14, -12.6], [-7, -14], [0, -13], [8, -8.4], [18, -5], [30, -6], [42, -7.6], [51, -5], [57, 1], [60, 10], [60.4, 20], [59, 29],
  // うしろあし: もも → とび節（うしろへ 出る）→ まっすぐな 下の あし
  [57.4, 38], [57.4, 46], [60, 54], [63.2, 60], [62.8, 65.6], [60.2, 73], [58.2, 81], [58, 86.6], [58.4, 89.4], [56.6, 92.4], [54.8, 96, 1], [49, 96, 1],
  [51.6, 91.4], [52, 88], [52.9, 82], [54.2, 74], [55.4, 67], [54.8, 60.4], [50.6, 53], [44, 45.4], [38, 40], [33, 36.2],
  // おなか → ひじ → まえあし
  [24, 37.4], [12, 39.4], [2, 41.4], [-5, 43.4], [-9, 50], [-11.4, 57], [-12, 63], [-13.3, 70], [-14.2, 78], [-13.9, 85], [-12.8, 89], [-14, 92.4], [-15.8, 96, 1], [-21.6, 96, 1],
  [-20.4, 91.4], [-20.4, 88], [-19.5, 81], [-19.7, 73], [-20.7, 67.4], [-21.3, 62], [-21.8, 55], [-23.4, 46], [-26.6, 38],
  // むね → のど
  [-31.6, 30], [-37, 21], [-40.6, 11], [-43.4, 1], [-46, -9], [-49, -18], [-49, -28], [-44, -37],
];
const KUD_TAIL = snake([[55, -2], [61.6, 3], [65.4, 12], [67, 23], [66.6, 34], [65.6, 40]], [5, 6, 5.6, 6, 6.4, 3], 26).outline;
// わきの 白い たてじま: 太さも 間も 長さも ばらばら。からだの まるみに そって すこし うしろへ 弓なり（まっすぐ 同じだと さくに 見える）
const KUD_STRIPES = [
  [[9, -5], [11.4, 4], [11, 14], [8.4, 25], 0.75], [[15.4, -3.6], [18, 7], [18.2, 18], [16.2, 31], 1.05], [[23.6, -3.6], [26.4, 5], [26.8, 12], [26, 18], 0.6],
  [[28.6, -4.6], [31.6, 5], [32.4, 17], [30.2, 29], 1], [[36.6, -5.4], [39.4, 3], [40.4, 12], [39.6, 21], 0.8], [[41.8, -6], [45, 2], [46.2, 8], [46.2, 14], 0.6], [[48.6, -4.6], [51.8, 2], [53.4, 9], [53.6, 19], 0.85],
];
const KUD_COAT = () => relief({
  base: KUD_BODY,
  step: 1.3,
  row: 1,
  tol: 3.2,
  puffs: 20,
  color: [141, 125, 109],
  cool: [0.9, 0.9, 0.98],
  warm: [1.05, 1.01, 0.95],
  contrast: 0.78,
  over: [
    { pts: [[-22, -6], [-12, -9], [-3, -4], [3, 8], [5, 22], [0, 36], [-7, 42], [-11, 50], [-20, 50], [-24, 40], [-32, 24], [-32, 10]], root: [-12, 56, -10, 26], rise: 0.9, k2: 0.32 }, // かた
    { pts: [[36, -3], [46, -6], [55, -1], [59, 10], [59, 24], [56, 40], [58, 52], [50, 52], [40, 40], [33, 28], [30, 12]], root: [54, 58, 46, 30], rise: 1.3, k2: 0.34 }, // こし・もも
    { pts: KUD_TAIL, root: [54, -4, 62, 8], lift: 6, out: 1, k: 1.4 }, // しっぽ
  ],
  relief: [
    { e: [-10, 2, 8, 13, 0.3], h: 2.2 }, { e: [-22, 24, 8, 10, -0.3], h: 2.2 }, { e: [18, 14, 18, 15], h: 2.6 }, { e: [48, 12, 8, 12], h: 1.8 },
    { e: [-12, 38, 5, 6], h: 1.4 }, // ひじ
    { L: [[3, -4], [7, 10], [5, 26], [-1, 38]], w: 5, h: 1.3, groove: true }, // かたの うしろ
    { L: [[36, 36], [32, 24], [33, 10]], w: 4.4, h: 2, groove: true }, // わきばらの くぼみ
    { L: [[-28, -24], [-27, -10], [-24, 4]], w: 4, h: 1.2, groove: true }, { L: [[-22, -12], [-25, 4], [-27, 18]], w: 2, h: 1.3, groove: true }, // くびと かたの さかい
    { L: [[-37, -24], [-38, -8], [-35, 8]], w: 4, h: 0.9, groove: true }, { L: [[-27, 36], [-22, 26], [-21, 14]], w: 2.6, h: 1.3, groove: true },
    { L: [[12, 2], [15, 16], [14, 30]], w: 2, h: 0.35, groove: true }, { L: [[20, 2], [23, 16], [22, 30]], w: 2, h: 0.3, groove: true }, // うすく あばら
    { e: [-16.6, 64, 4, 3.6], h: 1.1 }, { e: [60, 60, 3, 3], h: 1.1 }, // ひざ・とび節
    { L: [[-15.6, 69], [-16, 78], [-16, 87]], w: 1, h: 0.7, groove: true }, { L: [[58.4, 64], [57, 74], [55.6, 86]], w: 1, h: 0.7, groove: true }, // けんの みぞ
    { e: [-16.4, 88.6, 3, 2], h: 1 }, { e: [55.4, 88.6, 3, 2], h: 1 }, // けづめの ふし
    { L: [[55, 54], [52, 44], [52, 32]], w: 2, h: 0.9, groove: true },
  ],
  paint: [
    ...KUD_STRIPES.map(([a, b, c, d, w]) => ({ on: 0, L: [a, b, c, d], w: [w * 0.3, w * 0.66, w * 0.66, w * 0.25], c: [238, 230, 216], a: 0.5, soft: 0.95 })),
    { L: [[-33, -36], [-24, -19], [-10, -10], [14, -5], [40, -6]], w: 6, c: [118, 97, 79], a: 0.5, soft: 0.95 }, // せなかは こい
    { L: [[-40, -24], [-37, -6], [-30, 12]], w: [9, 12, 10], c: [124, 112, 101], a: 0.8, soft: 0.95 }, // くびは はいいろ（年とった オスほど 青みの はいいろ）
    { e: [-12, 12, 13, 18], c: [134, 119, 105], a: 0.6, soft: 0.95 },
    { e: [30, 8, 22, 12], c: [158, 136, 113], a: 0.5, soft: 0.95 },
    { L: [[-4, 43], [14, 38], [32, 35]], w: 3.4, c: [104, 86, 72], a: 0.55, soft: 0.95 }, // おなかの 下
    { L: [[-20, 46], [-17, 60]], w: [5, 5], c: [88, 72, 61], a: 0.75, soft: 0.95 }, // ひざの 上の くろっぽい ところ
    { L: [[-17, 66], [-16.8, 96]], w: 7, c: [170, 144, 117], a: 0.9, soft: 0.6 }, { L: [[54, 52], [59, 62], [55, 96]], w: [5, 6, 7], c: [168, 142, 115], a: 0.9, soft: 0.7 }, // ひざから 下は 明るい 黄ちゃ
    { L: [[-13.4, 56], [-13, 68], [-14.6, 86]], w: [0.8, 1.6, 1.2], c: [216, 198, 176], a: 0.6, soft: 0.95 }, { L: [[37, 39], [45, 48], [53, 62], [53, 84]], w: [2.4, 2.4, 1.6, 1.2], c: [222, 206, 186], a: 0.7, soft: 0.95 }, // 内がわは 白っぽい
    { e: [-16.6, 91.4, 5, 2.2], c: [112, 88, 68], a: 0.6, soft: 0.9 }, { e: [55, 91.4, 5, 2.2], c: [112, 88, 68], a: 0.6, soft: 0.9 },
    { L: [[-48, -26], [-45, -8], [-40, 10], [-32, 28]], w: [6, 4, 4, 4], c: [92, 78, 68], a: 0.7, soft: 0.95 }, // のどの ふさの つけねの かげ
    { e: [-43, -24, 11, 9], c: [74, 64, 57], a: 0.75, soft: 0.95 }, // あたまの 下の かげ（あたまが 前に 出て 見える）
    { on: 3, L: [[62, 2], [66, 20], [66, 38]], w: [3, 3, 3.4], c: [122, 96, 76], a: 0.7, soft: 0.8 },
  ],
});
const KUD_FORE2 = [[-44, 16, 1], [-41, 30], [-40, 42], [-41.4, 52], [-42.4, 60], [-43.6, 66], [-46, 74], [-48.3, 82], [-50, 87], [-50.6, 90], [-54, 94, 1], [-48.6, 95.2, 1], [-45, 90.4], [-43.6, 87], [-43, 82], [-39.8, 75], [-37, 67], [-34.4, 60], [-31.6, 50], [-26, 38], [-20, 24, 1]];
const KUD_HIND2 = [[24, 14, 1], [29, 30], [34, 38], [39, 46], [42, 53], [42.6, 60], [40, 68], [37.6, 76], [35.8, 83], [34.6, 87], [34, 90], [31, 93.8, 1], [36.6, 94.2, 1], [40, 90], [41.2, 86], [42, 81], [44.4, 74], [47.6, 66], [49, 60], [48.6, 54], [47, 46], [47, 36], [52, 14, 1]];
const KUD_LEGS2 = () => relief({
  base: [...KUD_FORE2, ...KUD_HIND2],
  step: 1.1,
  row: 0.9,
  tol: 3.2,
  color: [132, 112, 94],
  dim: 0.8,
  contrast: 0.7,
  cool: [0.9, 0.9, 0.98],
  relief: [{ e: [-39.6, 63, 4, 3.4], h: 1.1 }, { e: [47, 59, 3, 3], h: 1 }, { L: [[-41, 69], [-44, 79], [-46, 88]], w: 1, h: 0.6, groove: true }, { L: [[45.6, 65], [41.6, 76], [39, 87]], w: 1, h: 0.6, groove: true }],
  paint: [
    { L: [[-36, 24], [-37, 44]], w: 12, c: [74, 62, 54], a: 0.75, soft: 0.95 }, { L: [[36, 24], [43, 46]], w: 13, c: [84, 70, 60], a: 0.75, soft: 0.95 },
    { L: [[-39, 62], [-49, 96]], w: 6, c: [172, 142, 112], a: 0.9, soft: 0.6 }, { L: [[46, 58], [36, 94]], w: 6, c: [172, 142, 112], a: 0.9, soft: 0.6 },
    { e: [-48, 90, 5, 2.2], c: [104, 82, 64], a: 0.6, soft: 0.9 }, { e: [37, 89.4, 5, 2.2], c: [104, 82, 64], a: 0.6, soft: 0.9 },
  ],
});
const KUD_FACE = [
  [-67.4, -28.8], [-63.6, -32.2], [-61, -35.6], [-61.3, -38.4], [-60.5, -42.2], [-57.6, -45.8], [-52, -48], [-46, -48], [-41, -45.8], [-38, -41], [-36.8, -35], [-37.4, -28.6], [-39.8, -23], [-44, -18.8],
  [-49.6, -17], [-55.4, -16.2], [-60, -15.2], [-64, -14.6], [-67.4, -15.4], [-69.8, -18], [-70.8, -21.6], [-70, -25.8],
];
// 計算だけは くびの 中まで ひろげた 形で する（ほおの うしろの ふちを くらく しない。まるい 玉を のせた ように 見えた ため）
const KUD_FACE0 = [...KUD_FACE.slice(0, 7), [-44, -50], [-33, -49], [-25, -41], [-24, -28], [-30, -16], [-40, -12.6], [-49, -14.8], ...KUD_FACE.slice(15)];
const KUD_SKULL = () => relief({
  base: KUD_FACE0,
  step: 0.6,
  row: 0.6,
  tol: 3.2,
  puffs: 42,
  color: [126, 111, 97],
  cool: [0.9, 0.9, 0.98],
  warm: [1.05, 1.01, 0.95],
  contrast: 0.8,
  ao: 0.12,
  relief: [
    { L: [[-54, -44], [-59, -34], [-66, -26.6]], w: 4.4, h: 1.6, groove: false, open: true, side: 1, step: 4 },
    { e: [-65.4, -22.4, 5, 4.4], h: 1.6 }, // はなづら
    { e: [-45, -40.6, 5, 1.8, 0.1], h: 1.2 }, // まゆ
    { e: [-45, -37.2, 2.6, 2], h: -0.9 }, // 目の くぼみ
    { e: [-43.6, -28, 5.4, 6, 0.3], h: 1.3 }, // ほお
    { L: [[-48, -33], [-54, -27.6], [-60, -23.6]], w: 1.6, h: 0.8, groove: true }, // ほおぼねの 下
    { L: [[-70.4, -19.6], [-65.4, -18.8], [-60.4, -18.2], [-57, -17.6]], w: 0.6, h: 0.9, groove: true }, // 口
    { L: [[-59, -16.6], [-52, -19.4], [-47, -22.6]], w: 1.6, h: 0.5, groove: true },
  ],
  paint: [
    { L: [[-52, -46], [-51, -41]], w: 9, c: [92, 75, 62], a: 0.85, soft: 0.8 }, // ひたい
    { L: [[-56, -36], [-65, -26]], w: [5, 4.6], c: [82, 67, 57], a: 0.9, soft: 0.8 }, // はなすじ
    { L: [[-50, -30], [-60, -21.6]], w: [5, 4], c: [88, 74, 64], a: 0.85, soft: 0.8 }, // ほおの 前は こい
    { e: [-41, -34, 4, 6, 0.3], c: [160, 145, 129], a: 0.7, soft: 0.95 },
    { e: [-45.6, -34.4, 3, 1.5], c: [196, 182, 164], a: 0.7, soft: 0.9 }, { L: [[-48, -40.2], [-44, -41], [-41, -39]], w: 0.8, c: [176, 160, 142], a: 0.6, soft: 0.9 }, // 目の まわりの うすい 毛
    { L: [[-69.6, -16], [-64, -15], [-56, -16.8]], w: [1.8, 1.8, 0.4], c: [226, 217, 204], a: 0.9, soft: 0.9 }, // あご
    { L: [[-71, -20.6], [-66, -19.8], [-60.4, -19.6]], w: [1.1, 1.1, 0.2], c: [238, 231, 220], a: 0.85, soft: 0.95 }, // 上くちびる
    { L: [[-54, -16], [-46, -18], [-40, -23]], w: 2, c: [88, 74, 64], a: 0.55, soft: 0.95 }, // あごの 下の かげ
    { L: [[-40, -45], [-36.4, -36], [-38, -27]], w: 3.4, c: [138, 123, 108], a: 0.8, soft: 0.95 }, // ほおから くびへ つながる 色
    { e: [-43, -29.2, 1.1, 2, 0.4], c: [240, 232, 220], a: 0.85, soft: 0.5 }, { e: [-47.8, -22.8, 1.2, 1.8, 0.5], c: [240, 232, 220], a: 0.85, soft: 0.5 }, // ほおの 白い てん
    { L: [[-48.2, -36], [-51, -35], [-54.6, -34.6], [-58, -35.6], [-61, -35.4]], w: [0.4, 0.6, 0.5, 0.6, 0.3], c: [242, 234, 222], a: 0.6, soft: 0.9 }, // 目の あいだの 白い すじ
    { e: [-54, -48, 9, 2.4], c: [64, 50, 40], a: 0.6, soft: 0.95 },
  ],
});
const KUD_FLOW = flowOf([
  [-30, -28, 1.1], [-20, -12, 0.8], [-38, -10, 1.3], [-34, 16, 1.2], [-12, 10, 1.1], [-14, 34, 1.4], [14, 0, 0.4], [20, 20, 0.7], [20, 36, 0.5], [44, 0, 0.5], [50, 16, 1.2], [42, 36, 1.1], [55, 48, 1.3], [-17, 60, 1.6], [-16, 85, 1.6], [57, 75, 1.8], [66, 20, 1.6],
]);
const KUD_FACEFLOW = flowOf([[-52, -44, -1.2], [-45, -44, -0.7], [-58, -34, -0.9], [-50, -30, -0.1], [-42, -32, 0.2], [-42, -24, 0.9], [-62, -19, 0.3], [-56, -26, 0.1]]);
// らせんの つの。まん中の じくの まわりを 太さの ある ぼうが まわる「3つの 向きの ある 形」として 計算し、うしろの ところから 順に ぬる。
//   平らな 線を くねらせると 針金に 見え、どこが 手前か わからない ため。
// きれの 形は しずく形: 角（りょう）が 1本 あり、つのと いっしょに まわって いく（クーズーの つのの いちばんの とくちょう）。
// まわる 順は 写真どおり 外 → うしろ → 内 → 前（右の つのは その 鏡）。ふくらみの 中心が 外へ 来るのは 長さの 0.16 と 0.58 の ところ
const spiralHorn = ({ x, y, side, lat, back, up, seed }) => {
  const turn = 0.9; // こちらへ むいた 角度
  const [fx, fz] = [-Math.cos(turn), Math.sin(turn)]; // 前
  const [lx, lz] = [Math.sin(turn) * side, Math.cos(turn) * side]; // 外
  const ax = lx * lat - fx * back; // じくの むき（うえへ 1 すすむ あいだに よこ・手前へ ずれる ぶん）
  const az = lz * lat - fz * back;
  const n = 150;
  const m = 24;
  const phase = (t) => ((t - 0.16) / 0.42) * 2 * PI;
  const C = new Float64Array((n + 1) * 3);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const R = 7.2 * Math.min(1, (t / 0.13) ** 0.9) * (1 - 0.5 * t);
    const [c, s] = [Math.cos(phase(t)) * R, Math.sin(phase(t)) * R];
    C[i * 3] = x + ax * up * t + c * lx - s * fx;
    C[i * 3 + 1] = y - up * t;
    C[i * 3 + 2] = az * up * t + c * lz - s * fz;
  }
  const rnd = seeded(seed);
  const grain = Array.from({ length: m }, () => (rnd() - 0.5) * 0.1); // つのに そって のびる すじ
  const keelAt = Array.from({ length: m }, (_, q) => { const a = (q / m) * 2 * PI - 0.5; return Math.atan2(Math.sin(a), Math.cos(a)); }); // 角（りょう）からの 角度
  const ring = keelAt.flatMap((k, q) => { const g = 0.93 + 0.36 * Math.exp(-((k / 0.42) ** 2)); const a = (q / m) * 2 * PI; return [Math.cos(a) * g, Math.sin(a) * g]; }); // きれの 形（しずく形）
  const P = new Float64Array((n + 1) * m * 3); // 表面の 点
  const bump = new Float64Array(n + 1);
  const spine = []; // すきまを うめる 下地の 太さ
  let along = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [a, b] = [Math.max(0, i - 1) * 3, Math.min(n, i + 1) * 3];
    let [tx, ty, tz] = [C[b] - C[a], C[b + 1] - C[a + 1], C[b + 2] - C[a + 2]];
    const l = Math.sqrt(tx * tx + ty * ty + tz * tz);
    along += i ? l / 2 : 0;
    tx /= l; ty /= l; tz /= l;
    const [c, s] = [Math.cos(phase(t)), Math.sin(phase(t))];
    const [rx, rz] = [c * lx - s * fx, c * lz - s * fz];
    const d = rx * tx + rz * tz;
    let [ux, uy, uz] = [rx - tx * d, -ty * d, rz - tz * d];
    const u = Math.sqrt(ux * ux + uy * uy + uz * uz);
    ux /= u; uy /= u; uz /= u;
    const [vx, vy, vz] = [ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux];
    const w = 4.5 * (1 - t ** 1.7) * (1 - 0.14 * t) + 0.28;
    for (let q = 0; q < m; q++) {
      const co = ring[q * 2] * w;
      const si = ring[q * 2 + 1] * w;
      const k = (i * m + q) * 3;
      P[k] = C[i * 3] + ux * co + vx * si;
      P[k + 1] = C[i * 3 + 1] + uy * co + vy * si;
      P[k + 2] = C[i * 3 + 2] + uz * co + vz * si;
    }
    bump[i] = Math.sin(along * 3.1 + Math.sin(along * 0.9) * 1.2) * clamp(1.15 - t * 2.1); // 根もとほど はっきりした よこの わ
    if (i % 4 === 0) spine.push([C[i * 3], C[i * 3 + 1], w * 1.7]);
  }
  const edge = keelAt.map((a) => Math.exp(-((a / 0.3) ** 2)) * 0.3); // 角は すれて 明るい
  const faces = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const root = mix(0.6, 1, smooth(t / 0.07));
    const tip = smooth((t - 0.945) / 0.03); // 先だけ すりへって ぞうげ色
    const [f, h] = [clamp(t / 0.45), smooth((t - 0.45) / 0.35)];
    const tone = [[114, 98, 70, 232], [98, 86, 61, 212], [82, 75, 56, 176]].map(([a, b, c, e]) => mix(mix(mix(a, b, f), c, h), e, tip));
    let last = null;
    let key = -1;
    const ci = i * 3;
    for (let q = 0; q < m; q++) {
      const k = (q + 1) % m;
      const a = (i * m + q) * 3;
      const b = (i * m + k) * 3;
      const c = b + m * 3;
      const d = a + m * 3;
      const ex = P[c] - P[a];
      const ey = P[c + 1] - P[a + 1];
      const ez = P[c + 2] - P[a + 2];
      const gx = P[d] - P[b];
      const gy = P[d + 1] - P[b + 1];
      const gz = P[d + 2] - P[b + 2];
      const nx = ey * gz - ez * gy;
      const ny = ez * gx - ex * gz;
      const nz = ex * gy - ey * gx;
      const out = nx * (P[a] - C[ci]) + ny * (P[a + 1] - C[ci + 1]) + nz * (P[a + 2] - C[ci + 2]) < 0 ? -1 : 1;
      if (nz * out <= 0) { last = null; continue; } // うらがわは 描かない
      const l = out / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      const lit = Math.max(0, (-0.5 * nx - 0.62 * ny + 0.6 * nz) * l);
      const sp = Math.max(0, (-0.28 * nx - 0.347 * ny + 0.895 * nz) * l) ** 26 * 58;
      const v = (0.36 + 0.86 * lit + 0.12 * nz * l) * (1 + bump[i] * 0.13 + grain[q] + edge[q]) * root;
      const r = Math.min(255, Math.round((tone[0] * v + sp) / 7) * 7);
      const g = Math.min(255, Math.round((tone[1] * v + sp) / 7) * 7);
      const u = Math.min(255, Math.round((tone[2] * v + sp) / 7) * 7);
      const code = r * 65536 + g * 256 + u;
      // となりと 同じ 色なら 1まいに つなぐ（まいすうを へらして はやく 描く）
      if (last && code === key) last[2].splice(last[2].length / 2, 0, [P[b], P[b + 1]], [P[c], P[c + 1]]);
      else { last = [P[a + 2] + P[c + 2], `rgb(${r},${g},${u})`, [[P[a], P[a + 1]], [P[b], P[b + 1]], [P[c], P[c + 1]], [P[d], P[d + 1]]]]; faces.push(last); }
      key = code;
    }
  }
  faces.sort((a, b) => a[0] - b[0]);
  for (const f of faces) { // すこし 大きく して かさねる（すきまの 線を 出さない）
    let [cx, cy] = [0, 0];
    for (const p of f[2]) { cx += p[0] / f[2].length; cy += p[1] / f[2].length; }
    for (const p of f[2]) { const l = Math.sqrt((p[0] - cx) ** 2 + (p[1] - cy) ** 2) || 1; p[0] += ((p[0] - cx) / l) * 0.18; p[1] += ((p[1] - cy) / l) * 0.18; }
  }
  return { faces, spine };
};
function drawHorn(ctx, { faces, spine }) {
  ctx.strokeStyle = '#4c423a';
  ctx.lineCap = 'round';
  for (let i = 1; i < spine.length; i++) { ctx.beginPath(); ctx.moveTo(spine[i - 1][0], spine[i - 1][1]); ctx.lineTo(spine[i][0], spine[i][1]); ctx.lineWidth = spine[i][2]; ctx.stroke(); }
  for (const [, c, P] of faces) {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let i = 0; i < P.length; i++) ctx[i ? 'lineTo' : 'moveTo'](P[i][0], P[i][1]);
    ctx.closePath();
    ctx.fill();
  }
}
function kudStripes(ctx) {
  const sets = once('kudStripe', () => {
    const rnd = seeded(2504);
    const [core, edge] = [[], []];
    for (const s of KUD_STRIPES) {
      const P = dense(s.slice(0, 4), 30, false);
      const w = s[4];
      for (let q = 0; q < 190; q++) {
        const t = rnd();
        const [x, y] = P[Math.floor(t * (P.length - 1))];
        const wide = w * (0.35 + 0.65 * smooth(t * 6) * smooth((1 - t) * 3.4)) * (1 + 0.3 * Math.sin(t * 17 + s[4] * 9));
        const o = (rnd() - 0.5) * wide;
        const a = 1.5 + (rnd() - 0.5) * 0.5;
        const l = 1.2 + rnd() * 1.8;
        (Math.abs(o) > wide * 0.3 ? edge : core).push([x + o, y, a, l, 0.26 + rnd() * 0.18, (rnd() - 0.5) * 0.3]);
      }
    }
    return [core, edge];
  });
  locks(ctx, sets[1], 'rgba(236,226,210,0.6)');
  locks(ctx, sets[0], 'rgba(250,244,234,0.85)');
}
export const kudu = {
  group: 'bovid', level: 2, similar: ['eland', 'bongo', 'gemsbok'],
  box: [-80, -116, 74, 103],
  draw(ctx) {
    const body = once('kud', KUD_COAT);
    const legs = once('kudLegs2', KUD_LEGS2);
    const skull = once('kudSkull', KUD_SKULL);
    const hornN = once('kudHN', () => spiralHorn({ x: -45.4, y: -46.6, side: 1, lat: 0.5, back: 0.28, up: 66, seed: 2511 }));
    const hornF = once('kudHF', () => spiralHorn({ x: -54.4, y: -47, side: -1, lat: 0.5, back: 0.28, up: 66, seed: 2512 }));
    shape(ctx, ell(4, 99, 62, 2.4, 40), 'rgba(70,58,44,0.13)');
    // むこうがわの あし
    hoof(ctx, -52.8, 98, 7.2, 4.8, 1.2, [58, 48, 42], true);
    hoof(ctx, 32.6, 97.2, 7, 4.8, 1.2, [58, 48, 42], true);
    paintRelief(ctx, legs);
    drawHairs(ctx, once('kudLegHair', () => hairs(legs, 1700, 2501, () => 1.7, { len: 2 })), 0.2, 0.5);
    hoof(ctx, -19.6, 100.6, 7.4, 5.6, 0.9, [62, 50, 43]);
    hoof(ctx, 51, 100.6, 7.2, 5.6, 0.9, [62, 50, 43]);
    paintRelief(ctx, body);
    drawHairs(ctx, once('kudHair', () => hairs(body, 7000, 2502, KUD_FLOW, { len: 2.6, light: 0.3, dark: 0.26 })), 0.2, 0.55);
    kudStripes(ctx);
    drawHairs(ctx, once('kudFringe', () => fringe(body, 620, 2503, KUD_FLOW, { len: 1.3, out: 0.25, keep: (x, y) => (y > 88 || (x < -30 && y < 30) ? 0 : 1) })), 0.22, 0.8);
    kudCrest(ctx);
    kudTail(ctx);
    kudThroat(ctx);
    earCup(ctx, KUD_EARF);
    earCup(ctx, KUD_EARN);
    // 手前の みみの つけねに くびの 毛を かぶせる（はりつけた 耳に 見せない）
    locks(ctx, once('kudEarRoot', () => tufts([[-37, -30.4], [-34, -31.4], [-31.4, -33]], 90, 2523, { a: [-1.5, -1.3, -1.2], spread: 0.6, len: 2.8, w: 0.36, jit: 0.9 })), 'rgba(132,113,96,0.85)');
    paintRelief(ctx, { ...skull, forms: [once('kudFaceP', () => dense(KUD_FACE))] });
    kudLook(ctx, skull);
    drawHorn(ctx, hornF);
    drawHorn(ctx, hornN);
    kudHornRoot(ctx);
  },
};
// みみ: とても 大きく まるい。中は うすい ピンクと 白い 毛
const KUD_EARN = {
  out: [[-38.6, -36], [-38.4, -42], [-36.6, -48.4], [-33, -53.6], [-28.6, -56], [-24.6, -54], [-22.6, -48.6], [-23.4, -42], [-27, -36.4], [-32, -32.6], [-36.6, -32]],
  hole: [[-36, -37], [-36, -42.6], [-34.2, -48.2], [-31, -52.4], [-28, -54], [-25.4, -51.6], [-24.6, -47], [-25.8, -41.6], [-29, -37.4], [-33, -35]],
  root: [-36.6, -34.6], tip: [-28.4, -56], back: [[134, 116, 100], [128, 110, 95], [92, 76, 66]], deep: [[96, 60, 50], [172, 124, 108], [212, 180, 164]], rim: [244, 236, 224], seed: 2521, inner: 240,
};
const KUD_EARF = {
  out: [[-58.6, -41.4], [-62.4, -46.6], [-67.6, -51], [-73, -53.4], [-77, -52.6], [-77.6, -48], [-74.8, -42.4], [-70, -38.4], [-64.6, -36.8], [-60, -37.4]],
  hole: [[-61, -41.2], [-64.4, -45.6], [-69, -49.4], [-73.4, -51.4], [-75.6, -50.4], [-75.2, -46.4], [-72, -42], [-67.6, -39.4], [-63, -38.8]],
  root: [-60, -39], tip: [-77, -52.4], back: [[122, 105, 90], [116, 99, 85], [84, 70, 60]], deep: [[88, 56, 48], [158, 114, 100], [196, 164, 150]], rim: [236, 228, 216], seed: 2522, inner: 220, dim: 0.93,
};
// うなじから かたの こぶまでの 立った たてがみ と、せなかの 白い すじ
function kudCrest(ctx) {
  const P = [[-35, -37], [-30.8, -29], [-26, -21.2], [-20.6, -13.8], [-14, -11.6], [-7, -13], [0.4, -12], [8, -7.4]];
  const set = once('kudCrest', () => [
    tufts(P, 320, 2531, { a: [-0.3, -0.3, -0.4, -0.6, -0.9, -0.8, -0.4, 0.1], spread: 0.6, len: [5, 6, 5, 5, 8, 9, 7, 3], w: 0.46, bend: 0.2, jit: 0.5 }),
    tufts(P, 240, 2532, { a: [-0.2, -0.2, -0.3, -0.5, -0.8, -0.7, -0.3, 0.1], spread: 0.7, len: [4.4, 5, 4.4, 4.4, 7, 8, 6, 2.4], w: 0.3, bend: 0.2, jit: 0.5 }),
    tufts([[4, -6.4], [18, -3.8], [30, -5.2], [42, -6.8], [51, -4.4]], 190, 2533, { a: [0, 0, -0.1, 0.1, 0.5], spread: 0.5, len: 2.6, w: 0.42, jit: 0.4 }),
  ]);
  locks(ctx, set[0], 'rgba(84,65,52,0.85)');
  locks(ctx, set[1], 'rgba(176,146,114,0.75)');
  locks(ctx, set[2], 'rgba(238,228,212,0.7)');
}
// しっぽ: 上は 茶、下の うらは 白、先は くろい ふさ
function kudTail(ctx) {
  const set = once('kudTail', () => [
    tufts([[62, 10], [65.4, 20], [66, 32]], 60, 2541, { a: [1.3, 1.6, 1.7], spread: 0.4, len: 8, w: 0.8, jit: 1.6 }),
    tufts([[63.4, 16], [63.6, 26], [63.4, 35]], 60, 2542, { a: [1.7, 1.8, 1.8], spread: 0.4, len: 6, w: 0.6, jit: 0.8 }),
    tufts([[66, 32], [65.4, 38]], 60, 2543, { a: 1.7, spread: 0.4, len: 8, w: 0.9, jit: 1.6 }),
  ]);
  locks(ctx, set[2], '#2e2420');
  locks(ctx, set[0], 'rgba(122,97,78,0.8)');
  locks(ctx, set[1], 'rgba(244,236,224,0.85)');
}
// のどの たてがみ: あごから むねまで たれる 長い 毛。根もとは 白っぽく、先は くろっぽい
function kudThroat(ctx) {
  const P = [[-49, -18], [-45.6, -9], [-42.4, 1], [-39, 11], [-34.8, 20], [-30.4, 27]];
  const set = once('kudThroat', () => [
    tufts(P, 190, 2551, { a: [1.9, 1.95, 1.9, 1.8, 1.7, 1.6], spread: 0.5, len: [9, 12, 15, 17, 15, 9], w: 0.95, bend: 0.06, jit: 1.2 }),
    tufts(P, 260, 2552, { a: [1.8, 1.85, 1.8, 1.7, 1.6, 1.5], spread: 0.5, len: [7, 9, 11, 12, 11, 7], w: 0.5, bend: 0.06, jit: 2 }),
    tufts(P, 200, 2553, { a: [1.9, 1.9, 1.85, 1.75, 1.65, 1.55], spread: 0.5, len: [8, 11, 13, 14, 13, 8], w: 0.3, bend: 0.06, jit: 2 }),
  ]);
  locks(ctx, set[0], 'rgba(66,52,44,0.92)');
  locks(ctx, set[1], 'rgba(226,214,198,0.85)');
  locks(ctx, set[2], 'rgba(120,98,80,0.7)');
}
function kudLook(ctx, skull) {
  within(ctx, KUD_FACE, () => {
    drawHairs(ctx, once('kudFaceHair', () => hairs(skull, 3200, 2561, KUD_FACEFLOW, { len: 1.1, light: 0.3, dark: 0.28 })), 0.11, 0.6);
    // 目の あいだの 白い すじ・ほおの 白い てん（毛で 描く）
    const set = once('kudWhite', () => [
      tufts([[-48.2, -36], [-51, -35], [-54.6, -34.6], [-58, -35.6], [-61, -35.4]], 320, 2562, { a: [2.4, 2.2, 1.6, 1.2, 1.4], spread: 0.7, len: 1, w: 0.18, jit: 0.4 }),
      tufts([[-42.6, -30.4], [-43.4, -28]], 70, 2564, { a: 1.9, spread: 0.6, len: 1.1, w: 0.2, jit: 0.5 }),
      tufts([[-47.2, -23.8], [-48.2, -22]], 80, 2565, { a: 2, spread: 0.6, len: 1.1, w: 0.2, jit: 0.6 }),
    ]);
    for (const s of set) locks(ctx, s, 'rgba(250,245,236,0.8)');
    // はな: くろい ひふは あなの まわりだけ。上は はなすじの 毛に とける（ふちの ある まるい はなに すると イヌに 見える）
    const pad = [[-70.6, -24.4], [-68.6, -27.4], [-65.6, -28.4], [-62.6, -27.2], [-61.6, -25], [-62.6, -23], [-65, -22], [-68, -21.2], [-70.6, -22]];
    for (const [x, y, r, a] of [[-66.6, -26, 4.8, 0.75], [-63.4, -24.6, 3.6, 0.6]]) { ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(44,34,31,${a})`, `rgba(44,34,31,${a * 0.6})`, 'rgba(44,34,31,0)']); ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    shape(ctx, pad, lgrad(ctx, -67.6, -28.4, -65.6, -21.4, ['rgba(96,84,80,0)', 'rgba(72,62,59,0.9)', 'rgba(34,27,26,1)']));
    shape(ctx, [[-65.6, -24.8], [-64, -26.4], [-62.2, -26], [-61.7, -24.4], [-62.9, -23.7], [-64.3, -23.2]], '#0a0707');
    shape(ctx, [[-70.3, -24.2], [-69.2, -25], [-68.6, -23.6], [-69.4, -22.6]], '#0a0707');
    stroke(ctx, [[-64.8, -26.6], [-63.4, -27.3], [-61.9, -26.6]], 'rgba(214,202,196,0.16)', 0.5);
    stroke(ctx, [[-68.6, -26.2], [-67.4, -26.7], [-66.2, -25.9]], 'rgba(255,255,255,0.2)', 0.5);
    stroke(ctx, [[-67.4, -22.8], [-67.2, -20]], 'rgba(20,14,13,0.7)', 0.3);
    stroke(ctx, [[-70.6, -19], [-67.6, -18.6], [-63.6, -18.4], [-60, -17.9], [-57.2, -17.2]], 'rgba(40,28,24,0.85)', 0.34); // 口の はしは 上げない（わらい顔に なる）
  });
  // むこうの 目は まぶたの ふくらみの かげから すこしだけ 見える
  shape(ctx, [[-61.3, -38.9], [-60.5, -39.5], [-60, -38.8], [-60.3, -37.9], [-61, -37.7]], '#17100d');
  stroke(ctx, [[-61.4, -38.9], [-60.4, -39.8], [-59.4, -39.3]], 'rgba(60,44,34,0.8)', 0.3);
  beastEye(ctx, -44.9, -37.3, 1.62, -0.1, { iris: '#3a2416', open: 0.72, under: 'rgba(216,200,180,0.55)' });
}
// つのの 根もとに ひたいの 毛を かぶせる（さしこんだ ぼうに 見せない）
function kudHornRoot(ctx) {
  const set = once('kudHornRoot', () => [
    tufts([[-59.6, -43.6], [-55, -42.8], [-50, -43.6], [-45, -42.4], [-40.2, -43.4]], 420, 2571, { a: [-2, -1.8, -1.57, -1.3, -1], spread: 0.7, len: 2.8, w: 0.34, jit: 0.9 }),
    tufts([[-59.6, -43.4], [-55, -42.6], [-50, -43.4], [-45, -42.2], [-40.2, -43.2]], 240, 2572, { a: [-2, -1.8, -1.57, -1.3, -1], spread: 0.6, len: 2.6, w: 0.24, jit: 0.9 }),
  ]);
  locks(ctx, set[0], 'rgba(86,66,52,0.9)');
  locks(ctx, set[1], 'rgba(142,116,92,0.75)');
}

// ---------- キョン（オス） ----------
// 写真 muntjac/16・07・06（オス）、08・10・15 で はかった 比。こしの 高さ 1 に たいして（ほんもの → 絵）:
//   どうの 長さ 1.0〜1.1 → 1.07、どうの あつみ 0.56〜0.60 → 0.56、おなかから 下 0.40〜0.42 → 0.42、かたは こしより すこし 低い 0.92 → 0.92、
//   あたま（あご〜ひたい）0.37 → 0.37、目の ところの はば 0.28 → 0.27、つのの 台 0.10〜0.14 → 0.12、つの 0.06〜0.10 → 0.09、みみ 0.17〜0.19 → 0.19、
//   くび 0.30 → 0.28、すね 0.055〜0.06 → 0.05、しっぽ 0.25 → 0.25。
// イヌ くらいの 小さな シカ: せなかが 丸く、こしが 高く、あしは ほそく みじかい。まえの 絵は 太い あしの 茶色い ウシに 見えた。
// しせいは 「そっと 1歩」: 前あしを まげて 上げ、顔だけ こちらへ むける。ひたいの 2本の すじが つのの 台まで つづく ところを 見せる ため。
const MUN_BODY = [
  // うなじ → かた → 丸い せなか → しり
  [-45, -76], [-39.6, -66], [-33.4, -57], [-25, -49.6], [-15, -45.8], [-5, -45.4], [7, -48], [22, -52], [37, -53.6], [50, -51], [61, -43.4], [68, -32.4], [71, -20], [70.4, -8], [68, 0],
  // うしろあし
  [66.6, 7], [68.4, 13], [71.4, 17.6], [70.8, 22.4], [68.4, 29], [66.6, 36], [66.8, 40.4], [65.4, 43.6], [63.4, 47, 1], [58.4, 47, 1], [60.4, 43], [60.8, 39.6], [61.6, 33], [62.8, 25], [62.6, 18.6], [58.4, 12], [50, 6.6], [41, 4], [33, 3],
  // おなか → 前あし
  [24, 5.4], [10, 8], [-2, 9.6], [-6.4, 16], [-9.4, 23], [-10.4, 28], [-11.6, 34], [-11.2, 39], [-10.6, 41.4], [-12, 44], [-13.8, 47, 1], [-18.8, 47, 1], [-17.2, 43], [-16.8, 40], [-16.6, 34], [-17, 28], [-17.6, 23.4], [-18.8, 16], [-21.4, 9],
  // むね → のど
  [-28, 5.4], [-35.4, -2], [-41.4, -12], [-46, -23], [-50, -34], [-54, -46], [-56, -58], [-54, -72],
];
const MUN_TAIL = [[60, -44], [68, -40], [75, -37.4], [81, -31], [85, -22], [86.6, -12], [84.4, -8.6], [80.6, -13], [76.4, -19], [71, -24], [64, -30]];
const MUN_COAT = () => relief({
  base: MUN_BODY,
  step: 1.1,
  row: 0.75,
  tol: 3.2,
  puffs: 25,
  color: [124, 86, 62],
  cool: [0.98, 0.88, 0.86],
  warm: [1.04, 1, 0.95],
  contrast: 0.74,
  over: [
    { pts: [[-22, -36], [-10, -41], [0, -34], [5, -20], [4, -6], [-2, 6], [-7, 16], [-18, 16], [-23, 4], [-29, -8], [-29, -24]], root: [-11, 20, -10, 0], rise: 0.5, k2: 0.2 }, // かた
    { pts: [[40, -48], [54, -45], [64, -34], [68, -20], [67, -4], [64, 10], [56, 11], [45, 3], [37, -8], [34, -26]], root: [60, 14, 54, -10], rise: 0.9, k2: 0.3 }, // もも
  ],
  relief: [
    { e: [-9, -22, 9, 13, 0.3], h: 2 }, { e: [-26, -12, 9, 11, -0.4], h: 2.2 }, { e: [18, -22, 18, 17], h: 2.6 }, { e: [54, -24, 9, 14], h: 1.8 },
    { e: [-9, 8, 5, 5], h: 1.3 },
    { L: [[4, -32], [7, -18], [5, -6], [0, 6]], w: 6, h: 0.8, groove: true }, { L: [[38, 4], [34, -8], [35, -22]], w: 5, h: 1.3, groove: true },
    { L: [[-32, -48], [-30, -34], [-26, -20]], w: 5, h: 1, groove: true }, { L: [[-44, -44], [-41, -28], [-36, -12]], w: 4, h: 0.8, groove: true },
    { e: [-13.8, 24.6, 3, 3], h: 1 }, { e: [68.6, 17, 3, 3], h: 1.1 }, // ひざ・とび節
    { e: [-13.6, 40.8, 2.6, 1.8], h: 0.9 }, { e: [64, 40.2, 2.6, 1.8], h: 0.9 },
    { L: [[66, 22], [64.6, 31], [63.6, 38]], w: 0.9, h: 0.6, groove: true }, { L: [[-13.4, 29], [-13.8, 38]], w: 0.9, h: 0.5, groove: true },
  ],
  paint: [
    { L: [[-28, -52], [-6, -44], [22, -50], [46, -50], [66, -34]], w: 9, c: [88, 60, 46], a: 0.65, soft: 0.95 }, // せなかは こい
    { e: [20, -24, 24, 14], c: [140, 98, 70], a: 0.55, soft: 0.95 }, { e: [52, -26, 12, 15], c: [138, 92, 62], a: 0.5, soft: 0.95 },
    { L: [[-44, -56], [-42, -38], [-36, -20]], w: [11, 12, 9], c: [158, 106, 68], a: 0.8, soft: 0.95 }, // くびは 明るい きつね色
    { L: [[-52, -46], [-47, -30], [-41, -14], [-32, 2]], w: [5, 4.6, 4.4, 4], c: [226, 196, 156], a: 0.8, soft: 0.95 }, // のど・むねは うすい 色
    { L: [[-8, 10], [10, 8], [30, 3], [44, 5]], w: [2.4, 3.2, 3, 2], c: [222, 192, 156], a: 0.8, soft: 0.95 }, // おなか
    { L: [[-14, 4], [-13.6, 18], [-14, 46]], w: [6, 6, 6], c: [84, 59, 48], a: 0.85, soft: 0.95 }, { L: [[62, 6], [67, 17], [63, 46]], w: [5, 6, 6], c: [90, 62, 50], a: 0.85, soft: 0.95 }, // あしは くらい ちゃ
    { L: [[41, 5], [52, 9], [60, 18]], w: [2, 2, 1], c: [206, 168, 130], a: 0.6, soft: 0.95 },
    { e: [-46, -54, 12, 9], c: [96, 56, 34], a: 0.75, soft: 0.95 }, // あたまの 下の かげ
    { L: [[66, -34], [71, -20], [69, -4]], w: 3, c: [196, 128, 80], a: 0.5, soft: 0.95 },
  ],
});
const MUN_FORE2 = [[-34, -8, 1], [-38.4, 2], [-40.4, 9], [-44.4, 15], [-46.6, 19.4], [-45.4, 23], [-41.8, 27], [-38.4, 32], [-36.4, 36], [-35.4, 39.6, 1], [-30.8, 37.6, 1], [-32, 34], [-34, 29.4], [-37, 24.6], [-39, 20.4], [-36, 15], [-31, 9], [-26, 2], [-20, -6, 1]];
const MUN_HIND2 = [[30, -14, 1], [33, -2], [38, 7], [43.4, 14.6], [43.4, 20], [39, 27], [34.6, 34], [32.4, 38.4], [31, 41], [27.6, 44.6, 1], [32.8, 46, 1], [36.4, 41.8], [38, 38], [42.4, 31], [47.6, 24], [49.4, 19], [49.6, 12], [52, 4], [56, -14, 1]];
const MUN_LEGS2 = () => relief({
  base: [...MUN_FORE2, ...MUN_HIND2],
  step: 1,
  row: 0.8,
  tol: 3,
  color: [104, 70, 53],
  dim: 0.82,
  contrast: 0.72,
  cool: [0.98, 0.88, 0.86],
  relief: [{ e: [-43.6, 19.4, 3, 3], h: 1.1 }, { e: [47, 17, 3, 3], h: 1 }, { L: [[-42, 24], [-37, 31], [-34, 37]], w: 0.9, h: 0.5, groove: true }, { L: [[46, 23], [40, 32], [36, 39]], w: 0.9, h: 0.6, groove: true }],
  paint: [
    { L: [[-28, -4], [-34, 4]], w: 9, c: [62, 38, 28], a: 0.75, soft: 0.95 }, { L: [[36, -6], [45, 8]], w: 11, c: [66, 40, 30], a: 0.7, soft: 0.95 },
    { L: [[-43, 16], [-42, 24], [-33, 38]], w: 5, c: [84, 55, 43], a: 0.7, soft: 0.95 }, { L: [[47, 18], [32, 44]], w: 5, c: [86, 56, 43], a: 0.7, soft: 0.95 },
    { L: [[40, 4], [45, 13]], w: 1.6, c: [200, 164, 128], a: 0.5, soft: 0.95 },
  ],
});
// 顔（こちらむき・すこし 左へ かたむける）。はなさきは 細く、目の ところが いちばん 広い
// つのの 台（毛の はえた ほね）も ひたいから 1つの りんかくで のばす（べつの 形に すると つけねに 線が 出て、さした ぼうに 見えた）
const MUN_FACE = [
  [-61.4, -86], [-58.6, -87.2], [-55.4, -86], [-53, -88.6], [-50.4, -93], [-47.6, -97.4], [-44.2, -99.8], [-40.4, -98.8], [-38.8, -95.4], [-39.6, -90], [-41.2, -84.6], [-42.2, -78], [-42.4, -71], [-44, -64.4], [-47, -58.8], [-50.2, -54], [-52.6, -50.8], [-56.4, -48.6], [-60.4, -48.4], [-63.8, -49.8], [-65.8, -52.8],
  [-67.6, -57], [-70.2, -63], [-71.8, -70], [-72, -77], [-73, -83.4], [-74.6, -89.6], [-75.4, -94.8], [-74.2, -98.6], [-71, -99.8], [-67.8, -98], [-65.6, -93.4], [-63.6, -88.6],
];
const MUN_HEAD = () => relief({
  base: MUN_FACE,
  step: 0.6,
  row: 0.5,
  tol: 3,
  puffs: 50,
  color: [160, 110, 72],
  cool: [0.96, 0.88, 0.86],
  warm: [1.05, 1, 0.94],
  contrast: 0.82,
  ao: 0.11,
  relief: [
    { L: [[-58.4, -80], [-59.4, -68], [-59.4, -56]], w: 5, h: 1.8, groove: false, open: true, side: 1, step: 5 },
    { e: [-59, -66, 5, 10], h: 1.8 }, // はなすじ
    { e: [-59.4, -54, 5.4, 4.4], h: 1.8 }, // はなづら
    { e: [-67.4, -73.6, 2.6, 2.6], h: -1 }, { e: [-49.4, -73.4, 3, 2.8], h: -1 }, // 目の くぼみ
    { e: [-67, -77.6, 3.6, 1.6, -0.3], h: 1.2 }, { e: [-49.6, -77.6, 4, 1.7, 0.3], h: 1.3 }, // まゆ
    { e: [-47.4, -64, 3.6, 6, 0.3], h: 1 }, { e: [-68, -63, 2.4, 5], h: 0.8 }, // ほお
    { L: [[-64.6, -70.6], [-64.4, -66], [-65, -62.6]], w: 1, h: 1.4, groove: true }, { L: [[-52.8, -70.4], [-53.2, -66], [-52.4, -62.4]], w: 1.2, h: 1.6, groove: true }, // 目の 下の においの ふくろ
  ],
  paint: [
    { L: [[-59, -72], [-59.4, -60], [-59.4, -54]], w: [5.4, 4.4, 4.2], c: [92, 72, 66], a: 0.9, soft: 0.8 }, // はなすじは くらい はいちゃ
    { e: [-59, -81.4, 4, 6.4], c: [196, 152, 104], a: 0.85, soft: 0.6 }, // すじに はさまれた ひたいは 明るい
    // ひたいの 2本の くろい すじ: 目がしらの 上から つのの 台の 内がわへ、V字に のびる
    { L: [[-60, -68], [-62.4, -77], [-64.4, -84.4], [-66.6, -90], [-68.4, -95]], w: [0.2, 1.3, 1.6, 1.7, 0.8], c: [30, 19, 15], a: 0.97, soft: 0.55 },
    { L: [[-58.2, -68], [-55.4, -77], [-52.6, -84.4], [-49.8, -89.8], [-47, -94.4]], w: [0.2, 1.4, 1.7, 1.8, 0.8], c: [30, 19, 15], a: 0.97, soft: 0.55 },
    { e: [-64.2, -65.6, 1.3, 2.9, 0.1], c: [44, 28, 24], a: 0.9, soft: 0.7 }, { e: [-53.4, -65.4, 1.5, 3.2, -0.15], c: [44, 28, 24], a: 0.9, soft: 0.7 }, // においの ふくろ
    { e: [-67, -73.4, 3.2, 2.8], c: [96, 64, 48], a: 0.7, soft: 0.9 }, { e: [-49.6, -73.2, 3.8, 3], c: [96, 64, 48], a: 0.7, soft: 0.9 },
    { e: [-46.4, -66, 4, 8, 0.2], c: [172, 124, 84], a: 0.6, soft: 0.95 }, { e: [-69, -65, 3, 7], c: [166, 118, 80], a: 0.5, soft: 0.95 },
    { L: [[-65.4, -55], [-63, -50.4], [-58.6, -49], [-54.4, -51.4], [-52.4, -55.4]], w: [1.2, 1.8, 2, 1.8, 1], c: [240, 228, 208], a: 0.95, soft: 0.7 }, // 口の まわりは 白い
    { L: [[-62, -88], [-50, -88]], w: 2, c: [150, 92, 50], a: 0.5, soft: 0.95 },
  ],
});
const MUN_FLOW = flowOf([
  [-44, -60, 1.3], [-36, -44, 1.1], [-44, -30, 1.2], [-34, -8, 1.3], [-12, -30, 0.9], [-10, -6, 1.3], [14, -44, 0.3], [20, -22, 0.5], [18, 2, 0.4], [50, -44, 0.7], [56, -22, 1.2], [44, -2, 0.9], [62, 6, 1.4], [-14, 26, 1.6], [66, 26, 1.8], [-14, 44, 1.7], [64, 44, 1.7],
]);
const MUN_FACEFLOW = flowOf([[-59, -84, -1.57], [-59, -76, -1.57], [-59, -62, -1.5], [-68, -72, -2.4], [-49, -72, -0.7], [-46, -62, 0.9], [-70, -62, 2.2], [-69, -92, -1.9], [-46, -92, -1.2], [-62, -50, 2.4], [-55, -50, 0.8]]);
const MUN_EARN = {
  out: [[-44, -75], [-43, -80.4], [-39.8, -85.4], [-34.8, -89.2], [-29.6, -90.4], [-26.8, -87.2], [-26.8, -81.6], [-29.6, -75.8], [-34.6, -71.6], [-40, -70], [-43.4, -71]],
  hole: [[-41.4, -75], [-40, -79.6], [-36.8, -84], [-32.6, -87.2], [-29.2, -88], [-28.2, -85.2], [-28.8, -80.6], [-31.6, -76], [-35.6, -73.2], [-39.6, -72.4]],
  root: [-42, -73.4], tip: [-28.4, -88.8], back: [[154, 104, 66], [134, 92, 62], [92, 66, 50]], deep: [[108, 70, 58], [180, 138, 122], [214, 184, 170]], rim: [248, 240, 228], seed: 2621, inner: 230,
};
const MUN_EARF = {
  out: [[-69.6, -75], [-71.4, -80], [-75.4, -84.4], [-80.6, -87.2], [-85.6, -87], [-87.4, -83], [-85.6, -77.4], [-81.4, -73], [-76, -70.6], [-70.8, -70.6]],
  hole: [[-72, -75], [-74, -79.2], [-77.6, -82.8], [-81.8, -85], [-84.8, -84.6], [-85.4, -81.4], [-83.4, -77], [-79.8, -74], [-75.2, -72.4]],
  root: [-71, -73.2], tip: [-86.8, -85.4], back: [[144, 98, 62], [126, 88, 60], [84, 62, 48]], deep: [[102, 66, 56], [170, 128, 114], [204, 174, 160]], rim: [242, 232, 220], seed: 2622, inner: 220, dim: 0.95,
};
export const muntjac = {
  group: 'deer', level: 3, similar: ['sikaDeer', 'mouseDeer', 'serow'],
  box: [-91, -110, 90, 54],
  draw(ctx) {
    const body = once('mun', MUN_COAT);
    const legs = once('munLegs2', MUN_LEGS2);
    const head = once('munHead', MUN_HEAD);
    shape(ctx, ell(24, 50.4, 48, 2, 40), 'rgba(70,58,44,0.13)');
    const nail = [46, 37, 33];
    munTail(ctx);
    hoof(ctx, 29.2, 49, 5.8, 4.6, 1.2, nail, true);
    paintRelief(ctx, legs);
    drawHairs(ctx, once('munLegHair', () => hairs(legs, 1500, 2601, () => 1.9, { len: 1.8 })), 0.2, 0.5);
    munLifted(ctx);
    hoof(ctx, -17, 51.4, 6, 5.2, 0.8, nail);
    hoof(ctx, 60, 51.4, 6, 5.2, 0.8, nail);
    paintRelief(ctx, body);
    drawHairs(ctx, once('munHair', () => hairs(body, 10000, 2602, MUN_FLOW, { len: 2.8, light: 0.5, dark: 0.42 })), 0.19, 0.6);
    drawHairs(ctx, once('munFringe', () => fringe(body, 800, 2603, MUN_FLOW, { len: 1.5, out: 0.25, keep: (x, y) => (y > 40 ? 0 : y > 14 ? 0.5 : 1) })), 0.22, 0.8);
    earCup(ctx, MUN_EARF);
    earCup(ctx, MUN_EARN);
    paintRelief(ctx, head);
    munLook(ctx, head);
  },
};
// しっぽ: 上は くり色で はばが 広く、うらと ふちは 白い。すこし もち上げて、白い うらを 見せる（けいかいの しるし）
function munTail(ctx) {
  const tail = once('munTail', () => relief({
    base: MUN_TAIL, step: 0.8, row: 0.7, puffs: 24, color: [164, 92, 50], cool: [0.98, 0.88, 0.86], contrast: 0.7,
    paint: [
      { L: [[64, -31], [72, -24], [78, -16], [84, -9]], w: [2, 3.6, 4, 4], c: [244, 236, 224], a: 0.95, soft: 0.8 },
      { L: [[60, -40], [67, -36]], w: 5, c: [104, 60, 40], a: 0.6, soft: 0.95 },
    ],
  }));
  const set = once('munTailHair', () => [
    tufts([[68, -27], [74, -21], [80, -14], [84.4, -9]], 150, 2611, { a: [1.1, 1.1, 1.1, 1.2], spread: 0.6, len: [3, 5, 6, 6], w: 0.5, jit: 1.4 }),
    tufts([[63, -40], [72, -36], [78.6, -30], [83, -21.6], [84.4, -13]], 190, 2612, { a: [0.4, 0.55, 0.95, 1.25, 1.35], spread: 0.3, len: 3.6, w: 0.36, jit: 0.9 }),
    tufts([[66, -38], [74, -32], [81, -22], [84, -13]], 110, 2613, { a: [0.5, 0.8, 1.1, 1.3], spread: 0.5, len: 4, w: 0.3, jit: 2 }),
  ]);
  locks(ctx, set[0], '#d6c6b4'); // 白い 紙の 上でも 白い 毛の 先が 見える ように、下に すこし こい 毛を しく
  locks(ctx, set[0].slice(0, 70).map(([x, y, a, l, w, c]) => [x + 0.5, y + 0.4, a, l * 0.9, w, c]), '#f4ece0');
  paintRelief(ctx, tail);
  locks(ctx, set[0], 'rgba(252,247,240,0.7)');
  locks(ctx, set[1], 'rgba(150,84,46,0.8)');
  locks(ctx, set[2], 'rgba(206,134,84,0.5)');
}
// 上げた 前あしの ひづめ: 力が ぬけて 下を むき、2つに わかれる
function munLifted(ctx) {
  const P = (u, v) => [-33 + u * 0.9 + v * 0.36, 38.2 - u * 0.36 + v * 0.93]; // u ＝ はば、v ＝ 先の ほうへ
  const g = lgrad(ctx, -36, 38, -30, 44, ['#4a3a33', '#2c221e', '#15100e']);
  shape(ctx, [P(0.1, -0.4), P(2.4, 0), P(2.9, 2.2), P(2, 5, 0), P(0.2, 3)], g, '#120d0b', 0.2);
  shape(ctx, [P(-2.5, 0), P(0.4, -0.4), P(0.5, 2.8), P(-0.6, 5.6), P(-2.7, 2.6)], g, '#120d0b', 0.2);
  shape(ctx, [P(2.1, -3.2), P(3, -2.6), P(2.9, -1.6), P(2.2, -1.7)], '#2a201c'); // けづめ
}
// つの: 台の 上の みじかい 1本。先が 内へ かぎに まがり、根もとの 前に 小さな えだ
function munAntler(ctx, main, brow, seed) {
  const [x, y] = main[0];
  shape(ctx, snake(brow, [1.5, 1.1, 0.3], 10).outline, lgrad(ctx, brow[0][0], brow[0][1], brow[2][0], brow[2][1], ['#8a6f58', '#e6d8c0']), 'rgba(60,42,30,0.7)', 0.2);
  const A = snake(main, [3.1, 2.7, 2.3, 1.7, 0.4], 30).outline;
  shape(ctx, A, lgrad(ctx, x, y, main[3][0], main[3][1], ['#7d6350', '#b9a187', '#ece0ca', '#f6eedd']), 'rgba(60,42,30,0.7)', 0.22);
  within(ctx, A, () => {
    const C = snake(main, [1, 1], 30).c;
    stroke(ctx, C.map(([a, b]) => [a + 0.8, b + 0.2]), 'rgba(70,48,34,0.35)', 0.9);
    stroke(ctx, C.map(([a, b]) => [a - 0.5, b]), 'rgba(255,252,244,0.5)', 0.5);
    const rnd = seeded(seed);
    for (let q = 0; q < 12; q++) { const k = Math.floor(rnd() * 15); const o = (rnd() - 0.5) * 2; stroke(ctx, [[C[k][0] + o, C[k][1]], [C[k + 5][0] + o * 0.8, C[k + 5][1]]], 'rgba(84,60,42,0.35)', 0.16); } // 根もとの みぞ
  });
}
function munLook(ctx, head) {
  within(ctx, MUN_FACE, () => {
    drawHairs(ctx, once('munFaceHair', () => hairs(head, 8200, 2631, MUN_FACEFLOW, { len: 1.5, light: 0.36, dark: 0.32, where: (x, y) => (y > -58 && x > -65 && x < -54 ? 0 : 1) })), 0.13, 0.65);
    // はな: ぬれた はいむらさきの ひふ。あなは 左右に ひらく
    const pad = [[-64.3, -54.2], [-63.6, -56.6], [-61.4, -58.2], [-59, -58.6], [-56.6, -58], [-54.4, -56.4], [-53.8, -54], [-55, -52.2], [-57.4, -51.6], [-59.2, -51], [-61, -51.4], [-63.2, -52.2]];
    for (const [x, y, r, a] of [[-59.2, -57.6, 7, 0.5]]) { ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(66,50,48,${a})`, `rgba(66,50,48,${a * 0.5})`, 'rgba(66,50,48,0)']); ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    shape(ctx, pad, lgrad(ctx, -60.6, -58.8, -58.4, -51, ['rgba(84,70,72,0)', 'rgba(88,76,79,0.95)', '#5a4d50', '#2c2426'])); // 上の ふちは はなすじに とける（まるい 玉の はなは イヌに 見える）
    within(ctx, pad, () => {
      ctx.fillStyle = rgrad(ctx, -60.4, -55.8, 3.6, ['rgba(222,218,230,0.42)', 'rgba(222,218,230,0.14)', 'rgba(222,218,230,0)']);
      ctx.fillRect(-65, -60, 10, 9);
      const rnd = seeded(2632);
      for (let q = 0; q < 110; q++) disc(ctx, -65 + rnd() * 12, -57 + rnd() * 6, 0.07 + rnd() * 0.08, rnd() < 0.5 ? 'rgba(236,232,242,0.2)' : 'rgba(0,0,0,0.3)');
      stroke(ctx, [[-59, -54.2], [-59.2, -51]], 'rgba(14,10,11,0.8)', 0.3);
    });
    shape(ctx, [[-63.9, -54], [-63, -55.5], [-61.8, -55], [-61.3, -53.6], [-62.1, -53], [-63.2, -53]], '#0b0809');
    shape(ctx, [[-54.4, -53.8], [-55.4, -55.4], [-56.7, -54.8], [-57.2, -53.3], [-56.3, -52.7], [-55.1, -52.8]], '#0b0809');
    stroke(ctx, [[-64.6, -49.9], [-62.4, -50.2], [-59.3, -50.5], [-56, -50.3], [-53.2, -50]], 'rgba(44,28,24,0.8)', 0.32); // 口（はしを 上げない）
    // ひたいの すじを 毛でも かさねる（ふちが にじんだ 線に ならない）
    const vee = once('munVee', () => [[[-60.4, -72], [-62.4, -78], [-64.4, -84.4], [-66.6, -90], [-68.6, -95.6]], [[-57.6, -72], [-55.2, -78], [-52.6, -84.4], [-49.8, -89.8], [-46.8, -94.8]]].flatMap((L, q) => tufts(L, 210, 2635 + q, { a: q ? -1.1 : -2, spread: 0.7, len: 2.2, w: 0.24, jit: 1 })));
    locks(ctx, vee, 'rgba(26,16,12,0.7)');
  });
  // きば: 上くちびるの 下から 外へ すこし まがって 出る（みじかい。長いと セイウチに 見える）
  for (const [L, w] of [[[[-64, -51], [-64.9, -49.2], [-65.1, -47.2]], [1.1, 0.9, 0.2]], [[[-54, -51], [-52.9, -48.8], [-52.5, -46.4]], [1.3, 1, 0.2]]]) shape(ctx, snake(L, w, 12).outline, lgrad(ctx, L[0][0], L[0][1], L[2][0], L[2][1], ['#dccdae', '#fdf9ee']), 'rgba(58,38,28,0.9)', 0.2);
  locks(ctx, once('munLip', () => tufts([[-65.4, -52.4], [-63.4, -51]], 20, 2633, { a: 1.9, spread: 0.5, len: 1.3, w: 0.24, jit: 0.2 }).concat(tufts([[-55, -51.2], [-52.8, -52.6]], 20, 2634, { a: 1.2, spread: 0.5, len: 1.3, w: 0.24, jit: 0.2 }))), '#efe2cb');
  // ひげ
  for (const [x, y, dx, dy] of [[-64.6, -52.6, -5, 3], [-65, -53.6, -6, 1], [-54, -52.6, 5, 3.4], [-53.6, -53.6, 6, 1.4]]) stroke(ctx, [[x, y], [x + dx * 0.55, y + dy * 0.35], [x + dx, y + dy]], 'rgba(60,42,34,0.4)', 0.13);
  for (const [x, y, r, tilt, flip] of [[-67.2, -72.6, 1.8, 0.14, -1], [-49.5, -72.4, 2, -0.12, 1]]) {
    beastEye(ctx, x, y, r, tilt, { iris: '#2a1810', flip, open: 1, lid: '#241510', under: 'rgba(150,108,84,0.6)' });
  }
  // 目がしらの しわと まつげの かげ
  stroke(ctx, [[-69.6, -74.6], [-67.6, -76], [-65, -74.8]], 'rgba(70,42,28,0.6)', 0.3);
  stroke(ctx, [[-52.2, -74.4], [-49.6, -75.9], [-46.8, -74.4]], 'rgba(70,42,28,0.6)', 0.3);
  munAntler(ctx, [[-71.8, -98], [-72.8, -101], [-73.4, -103.6], [-72.4, -106], [-70, -107.4]], [[-70.8, -98.4], [-69.4, -100.4], [-69, -102]], 2641);
  munAntler(ctx, [[-42.2, -98], [-41, -101.4], [-40.2, -104.2], [-41.2, -107], [-43.8, -108.4]], [[-43.4, -98.6], [-45, -100.6], [-45.6, -102.4]], 2642);
  // 台の てっぺんの 毛（つのの 根もとを つつむ）
  const top = once('munTop', () => [
    tufts([[-75, -94.6], [-73, -97], [-70.6, -97.2], [-67.8, -95.4]], 190, 2643, { a: [-1.9, -1.7, -1.4, -1.2], spread: 0.6, len: 2, w: 0.24, jit: 0.5 }),
    tufts([[-46.8, -95.2], [-44.2, -97.2], [-41.2, -97], [-39.4, -94.2]], 200, 2644, { a: [-1.9, -1.7, -1.4, -1.2], spread: 0.6, len: 2.1, w: 0.24, jit: 0.5 }),
    tufts([[-62.6, -85.6], [-58.6, -86.6], [-54.6, -85.6]], 110, 2645, { a: [-1.8, -1.57, -1.3], spread: 0.6, len: 1.8, w: 0.22, jit: 0.6 }),
  ]);
  locks(ctx, top[0], 'rgba(154,104,66,0.85)');
  locks(ctx, top[1], 'rgba(146,98,62,0.85)');
  locks(ctx, top[2], 'rgba(196,154,110,0.8)');
}

export const SPECIES = { kudu, muntjac };
export const MARK_POINTS = {
  kudu: [[-20, -85, 1], [39, 6, 1], [-46, 8, -1], [-59.5, -35.5, -1]],
  muntjac: [[38, -53, 1], [-41, -100, 1], [-65, -48, -1], [-64.4, -84.4, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
