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
// ほんものは ほぼ まるい。両はしを とがらせたり 黒い ふちを 太く すると 人の 目に なるので、まるい 玉に ほそい くらい ふち・うすい まぶたの 輪・光 1つだけに する。
// sq = よこの つぶれ（むこうがわの 目は ほそく 見える）、lid = まぶたの 色、drop = 上まぶたが かぶさる ふかさ
function orb(ctx, x, y, r, { sq = 1, iris = '#7a4520', deep = '#2a130a', lid = '236,186,156', fold = '110,48,34', drop = 0.3, pale = 0.9 } = {}) {
  const X = (u) => x + u * r * sq;
  const Y = (v) => y + v * r;
  ctx.fillStyle = rgrad(ctx, x, y + r * 0.2, r * 1.9, [`rgba(${lid},${pale})`, `rgba(${lid},${pale})`, `rgba(${lid},${pale * 0.45})`, `rgba(${lid},0)`]);
  ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  stroke(ctx, [[X(-1.5), Y(-0.3)], [X(-0.9), Y(-1.24)], [X(0.1), Y(-1.5)], [X(1.1), Y(-1.1)], [X(1.6), Y(-0.1)]], `rgba(${fold},0.34)`, r * 0.24);
  stroke(ctx, [[X(-1.1), Y(1.06)], [X(0), Y(1.46)], [X(1.2), Y(0.98)]], `rgba(${fold},0.2)`, r * 0.2);
  const ball = [[X(-1.04), Y(0.06)], [X(-0.82), Y(-0.56)], [X(-0.34), Y(-0.86)], [X(0.28), Y(-0.88)], [X(0.8), Y(-0.6)], [X(1.06), Y(0.02)], [X(0.84), Y(0.6)], [X(0.32), Y(0.92)], [X(-0.3), Y(0.92)], [X(-0.82), Y(0.62)]];
  shape(ctx, ball, deep, `rgba(${fold},0.9)`, r * 0.14);
  within(ctx, ball, () => {
    disc(ctx, x, y + r * 0.04, r * 1.02, rgrad(ctx, x + r * 0.16, y + r * 0.4, r * 1.15, [iris, iris, deep]));
    disc(ctx, x - r * 0.04 * sq, y, r * 0.5, '#080505');
    ctx.fillStyle = lgrad(ctx, x, y - r, x, y + r * drop, ['rgba(14,6,5,0.85)', 'rgba(14,6,5,0)']); // 上まぶたの かげ
    ctx.fillRect(x - r * 1.3, y - r * 1.1, r * 2.6, r * (1.1 + drop));
    disc(ctx, x - r * 0.32 * sq, y - r * 0.34, r * 0.16, 'rgba(255,255,255,0.85)');
  });
}
// ---------- テングザル ----------
// 写真（オトナの オス）で はかった 比（あたまの てっぺん〜すわった しり ＝ 1）→ 絵:
//   あたまの 高さ 0.30〜0.34 → 0.33、かたの はば 0.55 → 0.59（あたまより はっきり 広く して、くびで くびれさせる）、おなかの はば 0.50 → 0.54、
//   はなの 長さ（目〜先）0.17〜0.20 → 0.20、目の はば（まぶたまで）は あたまの 高さの 0.16 → 0.15、
//   もも 0.44 → 0.47、すね 0.40 → 0.38、足の うら 0.25〜0.40 → 0.27〜0.31、しっぽの 見える ところ 0.9〜1.1 → 0.95。
// しせい: おなかを 前へ むけて えだに こしかけ、むこうの あしは 引きよせ、手前の あしは 下の えだへ のばす。
//   手前の ももを よこに 出すのは、こし〜ひざ〜足くびの つながりが 見えないと あしが べつの 部品に 見える ため。
//   手は ひざの 上に のせて 指を ひざに そわせる（空中に うかせない）。足は 手と ちがい、長い うらで えだに のり、親ゆびで つかむ。
// はなは 顔と 同じ はだの 色で、まゆの 下の ほそい 根もとから 先ほど ふとい。上の 2/3は ほおへ なだらかに つなぎ、こい 影は 小ばなの 下だけ（はりつけた ゴムに 見せない）。
//   影の クイズでも わかる ように、あたまを 左へ むけて はなを りんかくの 外へ 出す。
// 毛の 色の 分かれ目: 帽子 ＝ 赤ちゃ、えり・かた・むね ＝ オレンジがかった クリーム、うでの 外がわ・わきばら ＝ 赤ちゃ、ひじから 先・あし・しっぽ ＝ 灰白。
const PM_BODY = [
  [6, -80], [17, -74], [22, -64], [30, -58], [37.6, -52], [41, -43], [41.4, -32], [39.6, -20], [38.6, -8], [38.4, 4], [36.4, 16], [31, 27], [21, 34], [8, 37.4], [-4, 37], [-15, 33],
  [-24.4, 25], [-30.6, 14], [-33.4, 1], [-33.4, -12], [-31.6, -24], [-32.6, -34], [-32.4, -43], [-28, -50], [-21, -56], [-16, -66], [-6, -78],
];
const PM_LEG = [
  [6, 26], [14, 13], [26, 6.4], [40, 3.6], [54, 2.6], [66, 3], [75, 6.4], [80, 13], [80.4, 21.6], [77, 31], [72.4, 41], [68.4, 50], [65.8, 57], [67, 62], [71.6, 66.4], [75.6, 71.4], [72, 75], [64, 74.4], [56, 71.8], [50, 69], [49, 65], [51.6, 61], [53.2, 56.6], [52.6, 50], [53.4, 42], [56.4, 35.6], [50, 35.4], [40, 37], [28, 39], [14, 38], [7, 34],
];
const PM_ARM = [
  [27, -60], [34, -57], [41, -51.6], [45.4, -43], [48, -33], [51.4, -24], [55.6, -16.6], [62.4, -10.4], [69, -5.8], [73, -4.2], [79, 0.2], [83.6, 5.6], [83.8, 10], [76, 11.4], [70, 9.6], [66, 6], [56, 2], [48, -2], [41, -7.4], [36.6, -15], [33.6, -24], [29.4, -34], [25, -45], [23.6, -54],
];
const PM_COAT = () => relief({
  base: PM_BODY, step: 1.3, row: 0.85, tol: 3.4, color: [214, 180, 148], contrast: 0.72, ao: 0.075, dim: 0.95, warm: [1.02, 0.99, 0.95], cool: [0.9, 0.88, 0.92],
  over: [
    { pts: PM_LEG, root: [12, 30, 32, 20], lift: 9, out: 1, k: 1.05, sink: 0.25, relief: [
      { e: [16, 36, 12, 5, -0.1], h: -4 }, { e: [72, 13, 8, 7], h: 2 }, { L: [[60, 30], [66, 24], [70, 14]], w: 3, h: 1, groove: true }, { L: [[67, 40], [62, 52], [59, 62]], w: 2, h: 0.9, groove: true }, { e: [57, 45, 4, 9, 0.1], h: 1.6 }, // ひざの さら・ひざの うら・すね・ふくらはぎ
      { L: [[20, 22], [38, 18], [56, 16]], w: 6, h: 1.2, groove: true },
    ] },
    { pts: PM_ARM, root: [27, -62, 35, -36], lift: 13, out: 1, sink: 0.3, k: 1.05, relief: [
      { e: [35, -44, 9, 9, 0.4], h: 1.6 }, { e: [51, -11, 6, 5, 0.6], h: 1.2 }, { L: [[44, -30], [47, -18], [56, -8], [66, 0]], w: 2, h: 0.8, groove: true }, // かたの まるみ・ひじ
    ] },
  ],
  relief: [
    { e: [2, 3, 25, 25], h: 13 }, // ふくらんだ おなか
    { e: [3, -42, 32, 20], h: 4 }, // かたから むねへ まわる えりの 毛
    { e: [-27, -43, 7, 8], h: 2.4 },
    { L: [[-31, -27], [-20, -21.6], [-4, -19.6], [12, -21.6], [26, -28]], w: 6, h: 1.6, side: -1, step: 3 }, // むねの 毛が おなかに かぶさる ところ
    { L: [[24, -40], [30, -28], [34, -16], [35, -4], [32, 8]], w: 3, h: 2.6, groove: true }, // うでの 手前の かげ（からだと はなれて 見える）
    { L: [[-12, 32], [-2, 35], [8, 33], [18, 27]], w: 3, h: 2, groove: true },
  ],
  paint: [
    { e: [2, 3, 24, 27], c: [224, 206, 188], a: 0.9, soft: 0.6 },
    { L: [[-31, -16], [-28, 6], [-18, 24], [-2, 34]], w: 5, c: [202, 196, 192], a: 0.75, soft: 0.95 },
    { L: [[-28, -22], [-14, -16], [4, -14], [20, -18]], w: [2, 3.4, 5, 5], c: [188, 182, 180], a: 0.55, soft: 0.95 },
    { L: [[34, -22], [36, -6], [33, 10], [26, 22]], w: [5, 6, 5.6, 3], c: [172, 96, 56], a: 0.95, soft: 0.8 }, // わきばらの 赤ちゃ（うでと おなかの あいだ）
    { e: [18, 29, 14, 9], c: [196, 190, 186], a: 0.9, soft: 0.6 },
    { e: [0, -38, 30, 13], c: [238, 204, 166], a: 0.9, soft: 0.9 },
    { L: [[-30, -47], [-12, -45], [6, -50], [20, -57], [32, -55]], w: [5, 7, 7, 6, 4], c: [236, 200, 160], a: 0.8, soft: 0.95 }, // えりから かたへ まわる 明るい 帯
    { on: 2, L: [[30, -56], [38, -44], [44, -30], [50, -18]], w: [8, 10, 10, 7], c: [172, 88, 50], a: 1, soft: 0.7 },
    { on: 2, L: [[27, -54], [31, -40], [37, -26]], w: [6, 5, 3], c: [226, 174, 130], a: 0.8, soft: 0.95 }, // かたの 内がわは えりの 色の まま
    { on: 2, L: [[46, -11], [56, -5], [72, 3]], w: [9, 12, 12], c: [186, 183, 187], a: 0.97, soft: 0.85 },
    { on: 1, L: [[6, 30], [34, 20], [72, 16], [66, 40], [56, 66]], w: 18, c: [208, 204, 201], a: 1, soft: 0.5 },
    { on: 1, L: [[10, 35], [30, 33], [52, 32]], w: 4.4, c: [160, 152, 150], a: 0.7, soft: 0.95 },
    { on: 0, L: [[8, 36], [20, 34], [32, 32]], w: 4, c: [150, 140, 138], a: 0.8, soft: 0.95 },
    { on: 1, L: [[12, 20], [24, 11]], w: 6, c: [196, 176, 160], a: 0.7, soft: 0.95 },
  ],
});
const PM_FLOW = flowOf([
  [-24, -46, 2], [-2, -44, 1.6], [20, -52, 1.1], [33, -52, 0.9], [-26, -34, 1.9], [0, -30, 1.6], [20, -36, 1.4], [0, -8, 1.6], [-28, 2, 1.9], [26, 0, 1.5], [0, 22, 1.5], [-18, 22, 1.2],
  [40, -38, 1.2], [47, -22, 1.05], [56, -8, 0.6], [68, 0, 0.5], [20, 24, -0.2], [44, 16, 0], [70, 10, 0.4], [74, 24, 1.9], [62, 46, 1.9], [56, 60, 1.8],
]);
const PM_FARLEG = [
  [8, 20], [6, 33], [-6, 37], [-18, 34], [-29, 27], [-38, 18.6], [-43.4, 14], [-44.6, 20], [-44.4, 27], [-44.6, 33], [-43.6, 39], [-47, 43.4], [-55, 44.8], [-62, 44.4], [-67.6, 41.6], [-65, 37.4], [-61, 34.4], [-58.4, 30], [-61.4, 23], [-65.4, 12], [-68.4, 1], [-68.4, -9], [-63.6, -16.4], [-55, -18], [-45, -14.6], [-34, -8], [-20, -2], [-4, 4],
];
const PM_FARARM = [
  [-22, -56], [-29, -52.4], [-35, -46], [-39.4, -37], [-43.4, -29.4], [-49, -26.6], [-58, -26.8], [-65.8, -25.2], [-70.4, -20.6], [-71.4, -15], [-64, -12], [-54, -13.6], [-47, -14], [-38.6, -16], [-31, -22], [-25, -31], [-19, -42],
];
// 手: ひざに のせた こうに、ふしの ある ゆびを ひざの 丸みに そって 下ろす。足: 長い うらが えだに のり、4本の ゆびは えだに そい、親ゆびだけ はなれて えだを つかむ。
// fade で うで・すねに とけこませる（べつの 手を はめた 手ぶくろに 見せない）。[こう, ゆび…, fade, 毛の むき]
const PM_HANDS = {
  farFoot: [[[-58, 29], [-44.6, 29], [-44.4, 35], [-43.4, 40], [-47, 44], [-55, 45.4], [-62.4, 45], [-67.4, 42], [-64.4, 37.6], [-60.4, 34.6]], [
    [[[-50, 41], [-53, 47], [-58, 51.6]], [5.6, 4.6, 3.4]],
    [[[-62, 38], [-69, 38.4], [-74.4, 41], [-77.4, 45]], [3.9, 3.6, 3.1, 2.5]], [[[-62.4, 40], [-69, 41.6], [-73.4, 45], [-75, 49]], [4, 3.6, 3.1, 2.5]], [[[-61.6, 42], [-67, 44], [-70.6, 47.6], [-71.4, 51]], [4, 3.5, 3, 2.4]], [[[-59, 43], [-63, 45.4], [-66, 49], [-66.4, 52]], [3.8, 3.3, 2.8, 2.3]]], [33, 42], 2.6],
  nearFoot: [[[53.4, 56], [65.8, 56], [67, 62], [71.6, 66.4], [76, 71.4], [73, 75.6], [65, 75], [56.6, 72.4], [50, 69.2], [49, 65], [51.6, 61]], [
    [[[59, 69], [60.4, 76], [57.4, 82.4]], [6, 5, 3.7]],
    [[[71, 68.6], [78, 71.8], [83.4, 75], [87, 79.4]], [4.2, 3.9, 3.3, 2.6]], [[[70, 71], [77, 75], [82, 79], [84.6, 83.6]], [4.4, 4, 3.4, 2.7]], [[[68.4, 73], [74, 77.6], [78, 82], [79.4, 86.4]], [4.4, 3.9, 3.3, 2.6]], [[[66, 73.6], [70, 78.6], [72.6, 83], [73, 86.6]], [4.1, 3.5, 3, 2.4]]], [59, 68], 0.6],
  nearHand: [[[66, -6.6], [72, -4.4], [78, 0], [83, 5.4], [83.6, 10.6], [79, 13.4], [72, 12.4], [67.4, 7.6], [64, 4]], [
    [[[69.6, 7], [66.4, 11.6], [66.4, 16.4]], [4.4, 3.8, 3]],
    [[[72.6, 9], [71, 15.6], [70.8, 20.4], [71.6, 24.4]], [4.6, 4.2, 3.7, 2.9]], [[[76, 9.4], [75.4, 17], [75.2, 22], [75.6, 26.4]], [4.7, 4.3, 3.8, 3]], [[[79.2, 8.6], [79.8, 16], [79.6, 21], [79.2, 25]], [4.6, 4.2, 3.7, 2.9]], [[[81.8, 7], [83.8, 12.6], [83.8, 17], [82.8, 20.6]], [4.2, 3.7, 3.2, 2.5]]], [0, 9], 0.9],
  farHand: [[[-50, -26.4], [-58, -26.6], [-65.6, -25], [-70, -20.6], [-71, -15], [-67, -11], [-59, -11.6], [-52, -13.6]], [
    [[[-57.4, -15.6], [-54.4, -10.4], [-54.2, -5.4]], [4.3, 3.7, 2.9]],
    [[[-60.2, -14], [-59, -7.6], [-58.8, -2.6], [-59.6, 1.6]], [4.5, 4.1, 3.6, 2.8]], [[[-63.6, -13.4], [-63.2, -6], [-63, -0.8], [-63.6, 3.6]], [4.6, 4.2, 3.7, 2.9]], [[[-66.8, -14], [-67.6, -6.6], [-67.6, -1.6], [-67.4, 2.4]], [4.5, 4.1, 3.6, 2.8]], [[[-69.2, -16], [-71.6, -10], [-72, -5.4], [-71.2, -1.6]], [4.1, 3.6, 3.1, 2.4]]], [-21, -13], 2.6],
};
function paw(ctx, id, [base, fingers, fade, flow = 1.6], { c, dark, dim = 1, nail, hair = 1.8, n = 620 }) {
  const R = once(id, () => relief({
    base, step: 0.62, row: 0.55, tol: 3.4, color: c, dim, contrast: 0.62, ao: 0.15, puffs: 12,
    over: fingers.map(([pts, w]) => ({ pts: snake(pts, w, 14).outline, root: [...pts[0], ...pts[1]], lift: 2, out: 1, sink: 0.25, k: 0.9 })),
    paint: fingers.flatMap(([pts], i) => [{ on: i + 1, L: pts.slice(1), w: [1.2, 3, 3.4], c: dark, a: 0.85, soft: 0.95 }]),
  }));
  paintRelief(ctx, R, fade);
  const seen = (x, y) => { const t = (y - fade[0]) / (fade[1] - fade[0]); return t < 0.6 ? 0 : 1; };
  drawHairs(ctx, once(`${id}H`, () => hairs(R, n, 31, () => flow, { len: hair, light: 0.3, dark: 0.3, where: seen })), 0.17, 0.5);
  for (const [pts, w] of fingers) { // つめと、ふしの しわ
    const [a, b] = pts.slice(-2);
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const r = w[w.length - 1] * 0.34;
    shape(ctx, ell(b[0] - Math.cos(d) * r * 0.1, b[1] - Math.sin(d) * r * 0.1, r * 1.15, r * 0.78, 10, d), nail);
    const k = pts.length - 2;
    for (const q of [0, 0.5]) { const [x, y] = pts[k]; const u = Math.cos(d); const v = Math.sin(d); stroke(ctx, [[x + u * q - v * w[k] * 0.3, y + v * q + u * w[k] * 0.3], [x + u * (q + 0.25), y + v * (q + 0.25)], [x + u * q + v * w[k] * 0.3, y + v * q - u * w[k] * 0.3]], 'rgba(30,24,24,0.35)', 0.2); }
  }
}
function pmHand(ctx, key, far) {
  const foot = key.endsWith('Foot');
  paw(ctx, `pm${key}`, PM_HANDS[key], {
    c: far ? [172, 168, 170] : foot ? [200, 196, 194] : [180, 177, 181],
    dark: foot ? (far ? [112, 104, 105] : [132, 124, 124]) : far ? [78, 71, 73] : [90, 84, 86],
    dim: far ? 0.94 : 1,
    nail: far ? '#1f1a1a' : '#2b2524',
  });
}
// 顔: 帽子の ような 赤ちゃの 毛、まゆの 下から 垂れる 大きな はな。くびの 毛まで つづけ、下を うすれさせて からだに つなぐ
const PM_HEAD = [
  [-23.8, -78], [-25.2, -84], [-22.8, -89.6], [-16, -93], [-6, -94.4], [4, -93.2], [12.6, -89], [18.2, -82.4], [20.6, -75], [20.8, -68.6], [22.6, -63.4], [28, -60], [34, -57.2], [41, -51.8], [45.4, -43], [47, -35], [-31, -33], [-31.6, -42], [-28, -49], [-24, -54], [-23, -58.6], [-24, -65], [-24, -72],
];
const PM_NOSE = [
  [-17.4, -84], [-20.4, -79.4], [-25, -74.6], [-31.4, -69], [-36.8, -62.8], [-38.2, -57.4], [-34.4, -53], [-27.6, -52.4], [-21.6, -55], [-17.4, -59.4], [-11.6, -65], [-7.6, -71], [-7.8, -77], [-11.6, -82.6],
];
const PM_FACE = () => relief({
  base: PM_HEAD, step: 0.7, row: 0.6, tol: 3, color: [224, 166, 120], contrast: 0.62, ao: 0.1, dim: 0.97, warm: [1.02, 0.99, 0.95], cool: [0.92, 0.86, 0.86], puffs: 22, k: 0.8,
  over: [{ pts: PM_NOSE, root: [-9, -70, -23, -66], lift: 5, out: 1, sink: 0.3, k: 1.2, relief: [{ e: [-30.6, -60, 6.4, 5.6], h: 2.4 }] }], // root を よこむきに して、はなの 右の ふちを ほおへ なだらかに つなぐ
  relief: [
    { L: [[-25, -86], [-16, -86.8], [-6, -86.4], [3, -84], [11, -77]], w: 3.4, h: 1.2, side: -1, step: 2.4 }, // 帽子の ふち
    { e: [-8.4, -80.4, 4, 3], h: -1.2 }, { e: [-20.8, -81, 2.4, 2.6], h: -1 }, { e: [-9, -85, 6, 1.7, 0.1], h: 1.1 },
    { e: [-12.6, -60, 8.6, 5.4], h: 2.6 }, // 口もと
    { L: [[-25, -53.6], [-17, -50.8], [-8, -51], [2, -54.6]], w: 4, h: 1.4, side: -1, step: 2.6 }, // あごの 下
    { L: [[-18.6, -62], [-17.6, -58.6], [-13, -57.6], [-9.4, -58.4]], w: 1.2, h: 1, groove: true },
    { e: [0, -70, 9, 9], h: 2 }, // ほお
    { L: [[18, -78], [15.4, -68], [18, -58]], w: 3.6, h: 1, groove: true },
  ],
  paint: [
    { on: 0, L: [[-24, -79], [-14, -79], [-7, -75], [-6.6, -66], [-12, -59], [-20, -57]], w: [5, 6, 6.4, 6.6, 5.4, 4.4], c: [200, 124, 96], a: 1, soft: 0.8 },
    { on: 0, e: [-15, -70, 9, 12], c: [194, 118, 92], a: 1, soft: 0.6 },
    { on: 0, L: [[20.4, -73], [15, -62], [7, -54.4], [-6, -49.6], [-28, -48]], w: 5.4, c: [238, 205, 166], a: 0.9, soft: 0.95 }, // 明るい えりの はじまり
    { on: 0, e: [-15, -53.4, 8, 2.4], c: [238, 214, 188], a: 0.85, soft: 0.9 }, // あごの 白っぽい ひげ
    { on: 0, L: [[-31, -41], [0, -40], [24, -43]], w: 9, c: [230, 186, 142], a: 0.9, soft: 0.95 },
    { on: 0, L: [[41, -56], [46, -44], [48, -34]], w: 7, c: [176, 96, 56], a: 0.9, soft: 0.95 },
    { on: 0, L: [[-26, -91], [-14, -92.4], [-3, -91.6], [7, -88], [14, -81], [17.4, -76]], w: [4, 4.8, 5.4, 6.4, 4.6, 2], c: [130, 52, 31], a: 1, soft: 0.75 },
    { on: 1, L: [[-16, -84], [-21, -74], [-30, -60]], w: 13, c: [190, 115, 90], a: 1, soft: 0.5 },
    { on: 1, e: [-31.6, -57, 6, 4.6], c: [202, 124, 103], a: 0.8, soft: 0.9 },
    { on: 1, L: [[-14, -79], [-17, -70], [-21, -62]], w: 3, c: [168, 96, 76], a: 0.5, soft: 0.95 },
  ],
});
const PM_HAIRFLOW = flowOf([[-20, -90, 2.4], [-8, -92, 1.9], [6, -88, 0.8], [14, -80, 1], [-2, -84, 1.1], [4, -74, 0.9], [12, -68, 1.1], [0, -62, 1.3], [-10, -54, 1.8], [-24, -50, 2], [20, -60, 1], [30, -50, 0.9], [4, -48, 1.5], [-14, -44, 1.8]]);
function pmFace(ctx, face) {
  // はだの ところ（はな・目の まわり）には 長い 毛を ひかない
  const skin = (x, y) => { const d = Math.min(Math.hypot((x + 14) / 10, (y + 69) / 14), Math.hypot((x + 28) / 12, (y + 61) / 11)); return y < -87 ? 0.8 : d < 1 ? 0 : 0.5 + clamp((d - 1) * 2) * 0.7; };
  drawHairs(ctx, once('pmFaceHair', () => hairs(face, 3600, 41, PM_HAIRFLOW, { len: 2.8, light: 0.26, dark: 0.24, where: skin, area: [-32, -95, 40, -44] }).concat(fringe(face, 260, 44, PM_HAIRFLOW, { len: 2, out: 0.35, keep: (x, y) => (y > -52 || (x < -18 && y > -86) ? 0 : 1) }))), 0.18, 0.6);
  // はなと ほおの はだ: ごく みじかい 毛と うすい まだら（ゴムの ように つるつるに 見せない）
  drawHairs(ctx, once('pmNoseH', () => hairs(face, 900, 45, flowOf([[-16, -80, 2], [-24, -72, 2.3], [-32, -60, 2], [-8, -66, 1.3], [-14, -60, 1.5]]), { len: 0.9, light: 0.2, dark: 0.24, where: (x, y) => (Math.min(Math.hypot((x + 14) / 9, (y + 69) / 13), Math.hypot((x + 29) / 9, (y + 61) / 9)) < 1 ? 1 : 0), area: [-38, -83, -3, -53] })), 0.16, 0.42);
  // 小さな みみ: 帽子の 毛の うしろの はしに 半分 うもれる
  shape(ctx, [[15.4, -72.6], [15, -76], [16.6, -78.4], [18.8, -77.4], [19, -74], [17.4, -71.6]], lgrad(ctx, 15, -78, 19, -72, ['#b27a62', '#96604c', '#7c4a3a']));
  shape(ctx, [[16.5, -73.6], [16.4, -76], [17.5, -76.8], [18, -75], [17.5, -73.2]], '#5a3226');
  const rnd = seeded(42);
  // 帽子の ふち: 前へ たれる 短い 毛を ひたいの はだと ほおに かける（かぶった ヘルメットに 見せない）
  const cap = (n, a, len) => Array.from({ length: n }, () => {
    const t = rnd();
    const [x, y] = t < 0.55 ? [mix(-24.6, -3, t / 0.55), -88 + Math.sin((t / 0.55) * PI) * 0.6] : t < 0.8 ? [mix(-3, 9, (t - 0.55) / 0.25), mix(-87, -81.6, (t - 0.55) / 0.25)] : [mix(9, 16, (t - 0.8) / 0.2), mix(-81.6, -75, (t - 0.8) / 0.2)];
    return [x + (rnd() - 0.5), y - 0.4 + (rnd() - 0.6) * 3, PM_HAIRFLOW(x, y) + a + (rnd() - 0.5) * 0.8, len * (0.4 + rnd() * 0.9), 0.3, (rnd() - 0.5) * 0.5];
  });
  locks(ctx, cap(230, 0, 2.6), 'rgba(132,54,32,0.55)');
  locks(ctx, cap(150, 0.1, 2.4), 'rgba(182,96,60,0.5)');
  locks(ctx, cap(60, 0, 2), 'rgba(96,36,24,0.35)');
  // 口: 大きな はなの うしろから 口の はしまで。はしは 下げて、わらい顔に しない
  stroke(ctx, [[-20.4, -56.8], [-16.4, -57.3], [-12.6, -57.5], [-10, -56.8]], 'rgba(96,42,34,0.45)', 0.5);
  stroke(ctx, [[-18, -55.9], [-14.6, -56.3], [-11.4, -56.4]], 'rgba(255,220,200,0.28)', 0.6);
  // はなの あな: はなの 下の うら がわに ほそ長く（前からは 少しだけ 見える）
  shape(ctx, [[-20.6, -58.4], [-20.4, -56.8], [-22.8, -54.8], [-26.2, -53.9], [-26.4, -54.7], [-23.4, -56]], 'rgba(84,32,28,0.6)');
  for (const [x, y, r, sq] of [[-8.6, -80.2, 2, 1.06], [-20.9, -81, 1.8, 0.82]]) {
    ctx.fillStyle = rgrad(ctx, x, y, r * 2.6, ['rgba(120,50,36,0.34)', 'rgba(120,50,36,0.2)', 'rgba(120,50,36,0)']);
    ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
    orb(ctx, x, y, r, { sq, iris: '#8a4f24', lid: '232,172,142', fold: '122,54,38' });
  }
}
// しっぽ: すわった からだと 同じ くらい 長い。しりの うしろから えだの 下へ たれ、先で ゆるく 上へ まがる（切れた ロープに 見せない。絵の たても のびすぎない）
const PM_TAIL = [[7, 31], [4.4, 58], [3, 81], [6.4, 101], [17, 115], [33, 122], [48, 120.4], [59, 113], [64, 104]];
export const proboscisMonkey = {
  group: 'monkey', level: 2, similar: ['monkey', 'mandrill', 'gibbon'],
  box: [-82, -97, 92, 127],
  draw(ctx) {
    const tail = once('pmTail', () => relief({ base: snake(PM_TAIL, [10, 9, 8.2, 7.6, 7.2, 6.8, 6.2, 5.6, 4.4], 34).outline, step: 1.3, row: 1, tol: 3.4, color: [216, 211, 207], contrast: 0.6, paint: [{ L: [[8, 44], [6, 58]], w: 7, c: [128, 120, 118], a: 0.7, soft: 0.95 }] }));
    const far = once('pmFar', () => relief({ base: PM_FARLEG, step: 1.45, row: 0.95, tol: 3, color: [186, 182, 182], dim: 0.95, contrast: 0.66, relief: [{ e: [-60, -8, 8, 7], h: 1.8 }, { L: [[-20, 22], [-36, 10], [-46, 0]], w: 3, h: 0.9, groove: true }, { L: [[-62, 8], [-57, 22], [-53, 34]], w: 1.6, h: 0.9, groove: true }], paint: [{ L: [[4, 20], [-14, 20], [-28, 14]], w: 11, c: [124, 112, 109], a: 0.75, soft: 0.95 }, { L: [[-34, -9], [-48, -10], [-60, -9], [-70, -4]], w: 6, c: [128, 120, 122], a: 0.8, soft: 0.95 }] }));
    const farA = once('pmFarA', () => relief({ base: PM_FARARM, step: 1.3, row: 0.9, tol: 3, color: [176, 172, 175], dim: 0.95, contrast: 0.66, relief: [{ e: [-40, -22, 6, 5], h: 1 }], paint: [{ L: [[-22, -50], [-32, -38], [-38, -26]], w: [9, 9, 6], c: [176, 96, 58], a: 0.95, soft: 0.8 }] }));
    const body = once('pm', PM_COAT);
    const face = once('pmFace', PM_FACE);
    const along = once('pmTailF', () => flowOf(PM_TAIL.slice(0, -1).map(([x, y], i) => [x, y, Math.atan2(PM_TAIL[i + 1][1] - y, PM_TAIL[i + 1][0] - x)])));
    paintRelief(ctx, tail);
    drawHairs(ctx, once('pmTailH', () => hairs(tail, 2200, 21, along, { len: 2.6, dark: 0.26 }).concat(fringe(tail, 420, 22, along, { len: 1.8, out: 0.25 }))), 0.22, 0.6);
    pmBranch(ctx);
    paintRelief(ctx, far);
    const farFlow = flowOf([[-10, 20, 3.5], [-40, 2, 3.5], [-60, -8, 2.2], [-54, 24, 1.4]]);
    drawHairs(ctx, once('pmFarH', () => hairs(far, 1700, 23, farFlow, { len: 2.8 }).concat(fringe(far, 260, 24, farFlow, { len: 1.6, out: 0.3, keep: (x, y) => (y > 34 ? 0 : 1) }))), 0.24, 0.55);
    pmHand(ctx, 'farFoot', true);
    paintRelief(ctx, farA);
    const armFlow = flowOf([[-26, -50, 2.1], [-36, -34, 2.1], [-46, -22, 2.9], [-60, -20, 3.1]]);
    drawHairs(ctx, once('pmFarAH', () => hairs(farA, 1000, 25, armFlow, { len: 2.6 }).concat(fringe(farA, 220, 26, armFlow, { len: 1.7, out: 0.3, keep: (x) => (x < -57 ? 0 : 1) }))), 0.24, 0.55);
    pmHand(ctx, 'farHand', true);
    paintRelief(ctx, body);
    drawHairs(ctx, once('pmHair', () => hairs(body, 8000, 27, PM_FLOW, { len: 3.2, light: 0.24, dark: 0.22 })), 0.22, 0.5);
    drawHairs(ctx, once('pmFringe', () => fringe(body, 620, 28, PM_FLOW, { len: 2, out: 0.3, keep: (x, y) => (y < -58 || (x > 22 && y < -24) ? 0 : 1) }).concat(fringe(body, 420, 29, PM_FLOW, { len: 1.2, out: 0.15, form: 1, keep: (x, y) => (y > 56 || x < 20 ? 0 : 1) }), fringe(body, 420, 30, PM_FLOW, { len: 1.8, out: 0.25, form: 2, keep: (x, y) => (x > 68 || y < -52 || x < 34 ? 0 : 1) }))), 0.26, 0.75);
    pmRuff(ctx);
    pmHand(ctx, 'nearFoot');
    pmHand(ctx, 'nearHand');
    paintRelief(ctx, face, [-53, -40, 1]);
    pmFace(ctx, face);
  },
};
// むねの 毛の すそ: 長い 毛先が はいいろの おなかの 上に ばらばらに かかる
function pmRuff(ctx) {
  const list = once('pmRuff', () => { const rnd = seeded(33); return Array.from({ length: 300 }, () => { const t = rnd(); return [mix(-30, 19, t), -25.6 + Math.sin(t * PI) * 3.6 - t * 2 + (rnd() - 0.6) * 6, 1.8 - t * 0.5 + (rnd() - 0.5) * 0.5, 3 + rnd() * 4, 0.5, (rnd() - 0.5)]; }); });
  locks(ctx, list.slice(0, 140), 'rgba(226,182,140,0.5)');
  locks(ctx, list.slice(140, 250), 'rgba(246,218,186,0.45)');
  locks(ctx, list.slice(250), 'rgba(160,112,78,0.28)');
}
// えだ: 左は たいらで 右へ 下がる。手前の あしを のばして ふめる（ももが かくれない）
function pmBranch(ctx) {
  const mid = [[-80, 47], [-56, 48.6], [-28, 46], [-2, 43.6], [20, 50], [42, 62], [62, 73.6], [88, 87]];
  const R = once('pmBranch', () => relief({ base: snake(mid, [5, 8.4, 9, 9.6, 10, 9.4, 9, 6], 32).outline, step: 1.25, row: 0.85, tol: 3.4, color: [128, 106, 88], contrast: 0.72, relief: [{ e: [-28, 45, 5, 3], h: 1.8 }, { e: [30, 54, 5, 3.4, 0.5], h: 1.6 }], paint: [{ e: [-34, 46, 9, 4], c: [150, 140, 122], a: 0.6, soft: 0.9 }, { e: [40, 59, 9, 4, 0.5], c: [152, 140, 122], a: 0.5, soft: 0.9 }, { L: [[-8, 41], [10, 42], [26, 49]], w: 3.4, c: [58, 44, 38], a: 0.7, soft: 0.95 }, { L: [[-44, 46], [-62, 45]], w: 2.6, c: [64, 50, 44], a: 0.55, soft: 0.95 }, { L: [[50, 68], [72, 80]], w: 2.6, c: [64, 50, 44], a: 0.55, soft: 0.95 }] }));
  paintRelief(ctx, R);
  drawHairs(ctx, once('pmBark', () => hairs(R, 1300, 35, flowOf([[-60, 48, -0.02], [-20, 45, -0.08], [6, 45, 0.2], [30, 56, 0.55], [70, 80, 0.62]]), { len: 4.5, light: 0.3, dark: 0.5 })), 0.35, 0.6);
}

// ---------- ゲラダヒヒ ----------
// 写真（オトナの オス、すわった すがた）で はかった 比（てっぺんの 毛〜じめん ＝ 1）→ 絵:
//   からだの はば 0.75 → 0.80、顔（まゆ〜あご）0.26〜0.30 → 0.29、目の あいだ 0.06 → 0.06、うでの 太さ 0.09 → 0.09。
//   顔の 中（たて ＝ 1）: はなの あな 0.40〜0.43 → 0.44、口 0.67〜0.72 → 0.72。まゆの はば 1 に たいして くびれ 0.7 → 0.8、はなさき 0.8〜1.0 → 1.1。
//   赤い はだ: 下の はばは 顔の はばの 0.85〜1.15 → 0.95、のどの 三角は 0.8。しっぽ: あたま〜しりの 0.6〜0.7 → 0.7（ふさは 先の 1/4 だけ）。
// 顔は「まゆの ほねが 出て、はなすじが 細く くびれ、その 下で まるい はなさきが ふくらむ」。上から 下まで 同じ はばに すると 木の お面に 見える。
// あごと かたの まわりは ほぼ 黒、ほおの 毛は わら色。この さが ないと 顔と むねの 赤が しずむ。
// しせいは 草を 食べる ときの すわりかた。むこうの うでは からだから はなして じめんに つき、しっぽは 右へ のばす（影の クイズで あたま・うで・しっぽが 分かれて 見える）。
const GE_TORSO = [
  [-50, -24], [-30, -28], [-8, -24], [2, 0], [8, 26], [26, 32], [42, 46], [50, 62], [48, 76], [36, 80.6], [18, 81], [2, 80], [-10, 77], [-22, 73], [-34, 74], [-46, 72], [-52.6, 60], [-54, 36], [-55, 8],
];
const GE_TORSO_COAT = () => relief({
  base: GE_TORSO, step: 1.6, row: 1.1, tol: 3.6, color: [140, 116, 90], contrast: 0.66, ao: 0.08, dim: 0.97, warm: [1.02, 0.99, 0.95], cool: [0.92, 0.88, 0.9],
  relief: [
    { e: [22, 56, 20, 18, 0.5], h: 6 }, // もも
    { e: [-34, 4, 15, 16], h: 4 }, { e: [-28, 46, 16, 16], h: 5 },
    { L: [[0, 38], [-10, 50], [-12, 64], [-6, 78]], w: 5, h: 3, side: -1 }, // ももと おなかの さかい
    { e: [-46, 56, 8, 16, 0.1], h: 6 }, { L: [[-38, 42], [-36, 54], [-38, 68]], w: 4, h: 2.4, side: 1 }, // むこうの もも
  ],
  paint: [
    { e: [-26, 50, 16, 18], c: [122, 99, 77], a: 0.8, soft: 0.95 },
    { e: [-34, 8, 24, 26], c: [172, 165, 160], a: 1, soft: 0.5 },
    { e: [-34, 30, 15, 8], c: [214, 209, 204], a: 0.9, soft: 0.95 },
    { L: [[-56, -28], [-44, -28], [-30, -30]], w: 6, c: [40, 32, 30], a: 1, soft: 0.6 }, { L: [[-54, -22], [-58, 0], [-57, 26]], w: 6, c: [40, 32, 30], a: 0.9, soft: 0.95 }, { L: [[-10, -24], [-4, 0], [2, 24], [4, 34]], w: 8, c: [40, 32, 30], a: 0.95, soft: 0.8 },
    { e: [-47, 56, 8, 18, 0.1], c: [156, 130, 100], a: 0.85, soft: 0.8 }, { e: [-20, 70, 11, 8], c: [88, 70, 56], a: 0.7, soft: 0.95 },
    { e: [26, 60, 22, 18, 0.5], c: [164, 138, 106], a: 0.85, soft: 0.8 },
    { L: [[0, 79], [24, 81], [48, 76]], w: 5, c: [104, 82, 62], a: 0.6, soft: 0.95 },
  ],
});
// むねの はだ: のどの 三角 → ほそい くびれ → 下で ひろがる ハート（すなどけいの 形）。毛の 中に しずんだ はだ
const GE_SKIN = [
  [-52, -20], [-49, -13.6], [-43.4, -7], [-38.4, -2.6], [-36, 1.2], [-36.8, 4.8], [-40.2, 9], [-45, 14], [-48.8, 19.6], [-49.4, 24.6], [-45.6, 27], [-40, 27.8], [-36.4, 27.8], [-34.2, 27.2], [-31.8, 28], [-26, 28.4], [-20.4, 27.4], [-18, 23.8],
  [-19.8, 18], [-25, 11.6], [-30, 6.8], [-32.4, 3.8], [-32.6, 0.6], [-30.6, -3], [-25, -7.4], [-19, -12.6], [-15.4, -19], [-32, -24],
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
  farHand: [[[-80.6, 57], [-70.4, 57], [-69.8, 65], [-70.4, 71], [-72.6, 75.6], [-78, 77.4], [-82.6, 76], [-83, 67]], [
    [[[-72.6, 70], [-68.6, 74], [-69, 78.4]], [4.2, 3.6, 2.8]],
    [[[-74.6, 73], [-75.4, 77.6], [-77.6, 80.8]], [4.3, 3.8, 2.9]], [[[-77.4, 73], [-79.8, 77], [-83, 80]], [4.3, 3.8, 2.9]], [[[-79.6, 72], [-83.6, 75.6], [-87, 78.4]], [4.2, 3.6, 2.8]], [[[-80.8, 70], [-85.4, 72.8], [-88.6, 75.6]], [3.9, 3.3, 2.6]]], [58, 67]],
  farFoot: [[[-44, 66], [-33, 68], [-34, 74], [-39, 78.6], [-47, 80], [-53, 77.6], [-51, 71.6]], [
    [[[-40, 75], [-38.6, 79], [-41, 81.6]], [4.6, 4, 3]],
    [[[-45, 76], [-47.6, 79.8], [-50.6, 81.8]], [4.3, 3.8, 2.9]], [[[-48.4, 75.4], [-52.4, 78.6], [-55.6, 80.4]], [4.2, 3.7, 2.8]], [[[-50.4, 73.6], [-55, 76.2], [-58.2, 78.4]], [4, 3.4, 2.6]]], [63, 68]],
  nearFoot: [[[-10, 61], [3, 61], [5.4, 69], [4, 75.6], [-4, 79.4], [-16, 80.6], [-26, 79.6], [-27.6, 76], [-22, 72.6], [-14.6, 69]], [
    [[[-16, 73.4], [-21.4, 72.6], [-26, 74.4]], [5, 4.3, 3.2]],
    [[[-20, 75.4], [-27, 75.8], [-32.4, 77.8]], [4.7, 4.2, 3.1]], [[[-20, 77.4], [-27.6, 78.4], [-33, 80.4]], [4.6, 4.1, 3.1]], [[[-17, 79], [-24, 80.8], [-29.4, 82.4]], [4.3, 3.7, 2.8]]], [61, 67]],
  nearHand: [[[11, 60], [23, 60], [24.4, 67], [23.6, 72.6], [19, 76], [12.6, 76.4], [8.6, 72.4], [9.6, 66]], [
    [[[11.8, 69], [8, 73], [7.8, 77.6]], [4.3, 3.7, 2.8]],
    [[[13.6, 73], [12, 78], [10.6, 81]], [4.3, 3.9, 3]], [[[16.8, 73.6], [16.8, 78.6], [16, 81.8]], [4.4, 3.9, 3]], [[[19.8, 73], [21.4, 77.6], [21.6, 80.8]], [4.3, 3.8, 2.9]], [[[22, 71], [25.4, 74.6], [27, 77.8]], [4, 3.4, 2.6]]], [60, 69]],
};
const geHand = (ctx, key, far) => paw(ctx, `ge${key}`, GE_HANDS[key], { c: far ? [46, 40, 40] : [56, 48, 47], dark: far ? [56, 49, 49] : [70, 61, 60], nail: '#8a7c74', dim: far ? 0.9 : 1 });
// 顔: 目の 上に ひさしの ような ほね、細い はなすじ、まるく ふくらむ はなさき（上の はしに はなの あな）、ふかい あご。目の 下から はなへ 深い みぞ
const GE_FACE = [
  [-42.6, -57], [-40.4, -62.4], [-33.4, -65.2], [-25.6, -64.8], [-19.6, -61.8], [-17, -56.4], [-18.8, -50.4], [-23, -45.4], [-24.2, -41], [-22.4, -36.4], [-21.2, -30.6], [-22.4, -24.4], [-26, -18.8], [-31.4, -15.2], [-37.4, -14.2], [-42.6, -16.2], [-45.6, -20.4], [-46.4, -25], [-46.4, -28.2], [-49.4, -31.4], [-50.6, -36], [-49.2, -40.6], [-45.6, -44.4], [-42, -48.2], [-41.6, -52.4],
];
const GE_SKULL = () => relief({
  base: GE_FACE, step: 0.68, row: 0.6, tol: 2.6, color: [62, 53, 52], contrast: 0.78, ao: 0.12, puffs: 20, k: 0.85, warm: [1.06, 1, 0.95], cool: [0.9, 0.88, 0.95],
  relief: [
    { e: [-37.4, -35, 11, 8], h: 9 }, { e: [-35, -21, 9, 5], h: 5 }, // まるい はなさき・あご
    { L: [[-31, -58], [-34.4, -50], [-41, -43]], w: 3, h: -3, groove: true }, // はなすじ
    { e: [-26.4, -60, 7.4, 2.4, 0.08], h: 5.4 }, { e: [-37.6, -59.6, 4.4, 2, -0.12], h: 4 }, // ひさしの ような まゆの ほね
    { e: [-27, -53.6, 5, 3], h: -2.6 }, { e: [-37.4, -53.2, 2.8, 2.6], h: -2 },
    { L: [[-29.4, -50], [-32.4, -46], [-36.6, -42.4]], w: 1, h: 1.1, groove: true }, { L: [[-26, -49.4], [-29.4, -44.8], [-34, -41.4]], w: 1, h: 1.1, groove: true }, { L: [[-22.6, -48.4], [-26, -43.6], [-31, -40.6]], w: 1.1, h: 1, groove: true },
    { L: [[-47.4, -28.2], [-40.6, -28.9], [-33, -28.8], [-27.6, -27.4]], w: 1.1, h: 2.4, groove: true }, // 口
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
    limb('geFarA', [[-62, 14], [-67, 34], [-73, 50], [-76.4, 67]], [19, 18, 15.6, 14], [46, 40, 40]);
    geHand(ctx, 'farHand', true);
    geHand(ctx, 'farFoot', true);
    const torso = once('geTorso', GE_TORSO_COAT);
    paintRelief(ctx, torso);
    drawHairs(ctx, once('geTorsoH', () => hairs(torso, 2500, 65, flowOf([[-34, 0, 1.6], [-50, 10, 2], [-18, 10, 1.2], [-28, 40, 1.6], [20, 44, 1.1], [40, 66, 1.2], [6, 70, 1.9], [-48, 50, 1.7]]), { len: 4.4, light: 0.3, dark: 0.3 }).concat(fringe(torso, 360, 66, () => 1.7, { len: 4, out: 0.3, keep: (x, y) => ((y > 66 && y < 76 && x < -6) || (x < -50 && y > 34) ? 1 : 0) }))), 0.24, 0.7);
    geChest(ctx);
    // ももの 長い 毛
    drawShag(ctx, once('geThigh', () => shag(67, strew(68, [[2, 44], [20, 36], [40, 46], [50, 62], [46, 72], [14, 73], [4, 62]], 70, (x, y, r) => [x, y, 1.3 + (r() - 0.5) * 0.3, 11, 0, 1, 2, 0.5]).concat(strew(69, [[-52, 38], [-42, 36], [-39, 56], [-44, 68], [-52, 62]], 34, (x, y, r) => [x, y, 1.6 + (r() - 0.5) * 0.3, 10, 0, 1, 1.8, 0.56])), GE_DARK, { each: 7, w: 0.28, layers: 2, to: 0.88, rough: 0.6 })));
    geHand(ctx, 'nearFoot');
    // 足くびに かぶさる すねの 毛（足が 下から さしこんだ 板に 見えない）
    drawShag(ctx, once('geShin', () => shag(91, strew(92, [[-12, 50], [6, 50], [8, 62], [-2, 64], [-12, 63]], 30, (x, y, r) => [x, y, 1.75 + (r() - 0.5) * 0.4, 9, 0, 1, 1.8, 0.48]), GE_DARK, { each: 7, w: 0.28, layers: 2, to: 0.84, rough: 0.6 })));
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
  const R = once('geSkin', () => relief({ base: GE_SKIN, step: 0.95, row: 0.7, tol: 3, color: [192, 80, 80], contrast: 0.5, k: 0.3, relief: [{ L: [[-34.4, -4], [-34.4, 8], [-34.2, 27]], w: 1, h: 1.7, groove: true }, { L: [[-46, -12], [-36, -5.6], [-24, -11]], w: 0.8, h: 0.7, groove: true }], paint: [{ e: [-41.6, 20, 6, 5], c: [214, 112, 104], a: 0.6, soft: 0.9 }, { e: [-26, 21, 6, 5], c: [208, 104, 98], a: 0.5, soft: 0.9 }, { L: [[-52, -19], [-34, -12], [-16, -18]], w: 5, c: [142, 54, 54], a: 0.7, soft: 0.95 }] }));
  paintRelief(ctx, R);
  const rnd = seeded(81);
  // はだの 上の 白っぽい 細かい すじ
  for (const [x, y] of [[-43, 18], [-41, 23], [-27, 17], [-25, 23], [-38.6, 12], [-22.6, 24], [-45, 22], [-40, -8], [-28, -9]]) stroke(ctx, Array.from({ length: 5 }, (_, i) => [x - 2 + i * 1 + (rnd() - 0.5) * 0.7, y + (rnd() - 0.5) * 1.6]), 'rgba(246,206,198,0.4)', 0.24);
  // ふちの 白い 毛: はだの ふちに かぶさる（はりつけた 布に 見せない）
  const edge = (n, len, seed) => { const r = seeded(seed); return Array.from({ length: n }, () => {
    const i = Math.floor((0.03 + r() * 0.88) * P.length);
    const [x, y] = P[i];
    const [a, b] = [P[(i + 3) % P.length], P[(i - 3 + P.length) % P.length]];
    const d = Math.atan2(a[0] - b[0], b[1] - a[1]) + PI + (r() - 0.5) * 1; // ふちから 外へ
    const g = Math.atan2(Math.sin(d) + 0.9, Math.cos(d)); // すこし 下へ 垂れる
    return [x - Math.cos(g) * (0.3 + r()), y - Math.sin(g) * (0.3 + r()), g, len * (0.4 + r() * 0.9), 0.3, (r() - 0.5)];
  }); };
  locks(ctx, once('geEdge', () => edge(900, 3, 82)), 'rgba(238,233,228,0.6)');
  locks(ctx, once('geEdge2', () => edge(320, 2.6, 83)), 'rgba(150,138,132,0.45)');
}
function geFace(ctx, skull) {
  within(ctx, once('geFaceP', () => dense(GE_FACE)), () => {
    drawHairs(ctx, once('geFaceH', () => hairs(skull, 1300, 84, flowOf([[-36, -20, 1.8], [-20, -40, 1.2], [-28, -62, -1.4], [-36, -34, 1.9]]), { len: 1.3, light: 0.4, dark: 0.35, where: (x, y) => (y > -27 || y < -60 || x > -24 ? 1 : 0.5) })), 0.15, 0.45);
    // 目の 下から はなへ ながれる しわ: うねの 光と みぞ（しわは ここだけ。はなさきは なめらか）
    for (const [L, w] of [[[[-31, -50.4], [-34, -46.2], [-38, -43]], 0.5], [[[-27.8, -50], [-31, -45.4], [-35.4, -42]], 0.6], [[[-24.4, -49.4], [-27.8, -44.4], [-32.4, -41]], 0.5]]) stroke(ctx, L, 'rgba(186,168,164,0.1)', w);
    for (const [L, w] of [[[[-29.4, -50], [-32.4, -45.8], [-36.6, -42.2]], 0.36], [[[-26, -49.4], [-29.4, -44.6], [-34, -41.2]], 0.42], [[[-22.6, -48.4], [-26, -43.4], [-31, -40.4]], 0.36], [[[-24, -45.8], [-26.6, -42.6], [-29.4, -40.8]], 0.24]]) stroke(ctx, L, 'rgba(10,7,8,0.22)', w);
    stroke(ctx, [[-47, -28.2], [-40.6, -28.9], [-33.4, -28.8], [-28.4, -27.8]], 'rgba(10,7,8,0.7)', 0.46);
    stroke(ctx, [[-45, -27], [-40, -27.7], [-33.4, -27.6], [-30, -27]], 'rgba(190,176,172,0.16)', 0.6);
  });
  // はなの あな: はなさきの 上の はしに 2つ ならぶ（ゲラダの とくちょう）
  shape(ctx, [[-42.2, -42.3], [-41.6, -43.7], [-40, -44], [-38.9, -42.9], [-39.6, -41.7], [-41.3, -41.3]], '#120c0c', 'rgba(40,30,30,0.6)', 0.5);
  shape(ctx, [[-46.5, -41.7], [-46, -43], [-44.7, -43.3], [-44, -42.3], [-45, -41.2]], '#120c0c', 'rgba(40,30,30,0.6)', 0.4);
  // 目の まわりの うすい さけ色の はだ（まぶた）: 顔の 中で いちばん 明るい。目の 玉を 大きめ・こく して、はだが 白目に 見えない ように する
  for (const [x, y, rx, ry] of [[-27, -53, 4.1, 3.1], [-37.6, -52.7, 2.8, 2.8]]) {
    shape(ctx, ell(x, y, rx, ry, 16), rgrad(ctx, x, y + ry * 0.3, rx * 1.1, ['#c98a66', '#c27f5c', '#8f5a44', '#4c3633']));
    ctx.fillStyle = rgrad(ctx, x, y - ry * 1.05, rx * 1.25, ['rgba(22,16,17,0.9)', 'rgba(22,16,17,0.75)', 'rgba(22,16,17,0)']); // まゆの ほねの かげ（まゆげの 線は ひかない）
    ctx.fillRect(x - rx * 1.3, y - ry * 2.8, rx * 2.6, ry * 3.6);
  }
  orb(ctx, -27.1, -53.5, 1.66, { sq: 1.04, iris: '#7c4218', deep: '#170b07', lid: '214,150,116', fold: '60,30,22', pale: 0, drop: 0.5 });
  orb(ctx, -37.8, -53.1, 1.5, { sq: 0.84, iris: '#7c4218', deep: '#170b07', lid: '206,142,110', fold: '60,30,22', pale: 0, drop: 0.5 });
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
  proboscisMonkey: [[-33, -60, -1], [43, -38, 1], [-10, 6, -1], [6.4, 101, 1]],
  gelada: [[-42, 20, -1], [40, 20, 1], [-43, -35, -1], [130, 58, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
