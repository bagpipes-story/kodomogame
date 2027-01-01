// catalog/animal24.js — どうぶつの ずかん画: スイギュウ・ターキン（v0.61.0 で 写真と くらべて はじめから 描きなおし）
// まえの 絵は「たるに くいを つけた」形で、スイギュウは つのが 1本の なわに、ターキンは つのが U字の パイプに 見えて いた。
// - 写真で かたの 高さ・どう・あたま・つの・あしの 比を はかってから 形を 決めた（数は 種類ごとの コメント）。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（むきも しせいも 自分で 決めた）
// - からだは ねんどの ように ふくらませてから 光を あてる（relief）。animal21.js と 同じ しくみを 写して 使う
//   （あちらは OKの 出た 絵なので さわらない。部品を ひとつに まとめると、こちらの 直しで あちらの 絵が かわって しまう）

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

// 目: 草を 食べる けものの 目は、まるくて ほとんど 黒。白目も まゆも 見えない。ふちの 黒い ひふと、上の まぶたの かげだけで 立体に する
//   （目がしら・目じりを とがらせたり 下に しわを 入れたり すると、つかれた 人の 目に 見えて しまう）。sx ＝ よこに つぶす わりあい（むこうがわの 目）
function roundEye(ctx, x, y, r, { sx = 1, rim = '#15100f', iris = '#2b1a12', halo = '24,19,19', glow = 'rgba(176,160,146,0.3)' } = {}) {
  // まぶた: 目の すぐ 上に やわらかい かげを かぶせる（線で かくと まゆに 見える）
  ctx.fillStyle = rgrad(ctx, x, y - r * 0.35, r * 2.5, [`rgba(${halo},0.75)`, `rgba(${halo},0.3)`, `rgba(${halo},0)`]);
  ctx.fillRect(x - r * 2.5, y - r * 2.5, r * 5, r * 5);
  shape(ctx, ell(x, y, r * 1.2 * sx, r * 1.14, 20), rim);
  const ball = ell(x, y + r * 0.04, r * 0.96 * sx, r * 0.94, 18);
  shape(ctx, ball, '#0a0707');
  within(ctx, ball, () => {
    ctx.fillStyle = rgrad(ctx, x + r * 0.1 * sx, y + r * 0.62, r * 1.1, [iris, 'rgba(24,14,10,0.7)', 'rgba(10,7,7,0)']);
    ctx.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
    ctx.fillStyle = lgrad(ctx, x, y - r, x, y - r * 0.2, ['rgba(0,0,0,0.8)', 'rgba(0,0,0,0)']);
    ctx.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 1.4);
  });
  shape(ctx, [[x - r * 1.25 * sx, y - r * 0.1], [x - r * 0.8 * sx, y - r * 0.98], [x, y - r * 1.26], [x + r * 0.8 * sx, y - r * 0.98], [x + r * 1.25 * sx, y - r * 0.1], [x + r * 0.7 * sx, y - r * 0.6], [x, y - r * 0.76], [x - r * 0.7 * sx, y - r * 0.6]], rim);
  disc(ctx, x - r * 0.3 * sx, y - r * 0.3, r * 0.18, 'rgba(255,255,255,0.82)');
  stroke(ctx, [[x - r * 1.0 * sx, y + r * 0.84], [x, y + r * 1.32], [x + r * 1.0 * sx, y + r * 0.84]], glow, r * 0.18);
}
// 先細りの 毛の たば [x, y, むき, 長さ, 根もとの 太さ, まがり]
function locks(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, a, l, w, b] of list) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const P = (t, o) => [x + c * l * t - s * (b * t * t + o), y + s * l * t + c * (b * t * t + o)];
    ctx.moveTo(...P(0, 0)); // 根もとも 細く（切り口が 四角いと 紙を はった ように 見える）
    ctx.lineTo(...P(0.16, -w * 0.4));
    ctx.lineTo(...P(0.38, -w * 0.48));
    ctx.lineTo(...P(0.7, -w * 0.26));
    ctx.lineTo(...P(1, 0));
    ctx.lineTo(...P(0.7, w * 0.26));
    ctx.lineTo(...P(0.38, w * 0.48));
    ctx.lineTo(...P(0.16, w * 0.4));
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
}
const along = (spine, n = 60) => { const S = snake(spine, [1, 1], n).c; return (i, o = 0) => { const k = clamp(i, 0, n - 1.001); const q = Math.floor(k); const [x, y] = S[q]; const [u, v] = S[Math.min(n - 1, q + 1)]; const l = Math.hypot(u - x, v - y) || 1; return [mix(x, u, k - q) - ((v - y) / l) * o, mix(y, v, k - q) + ((u - x) / l) * o, Math.atan2(v - y, u - x)]; }; };
// 2つに われた ひづめを ななめ前から 見た ところ。x0〜x1 ＝ 毛の はえぎわの はば（つなぎと 同じ 太さ）。下へ いくほど 前（左）へ すこしだけ ひろがる。
//   はばを あしより ずっと 広く すると 長ぐつや スリッパに 見えるので、ひろがりは 3わり まで
function cloven(ctx, x0, x1, y0, y1, { tone, edge, m = 0.5, flare = 1, dew = null, shine = 0.16, fur = null }) {
  const w = x1 - x0;
  const h = y1 - y0;
  const X = (t) => x0 + w * t;
  const Y = (t) => y0 + h * t;
  const [a, b] = [0.15 * flare, 0.12 * flare];
  // けづめ: つなぎの うしろに 小さく 1つだけ 見える（大きく 出すと こぶに 見える）
  if (dew) shape(ctx, [[X(0.8), y0 - 3.6], [X(0.89), y0 - 3.9], [X(0.96), y0 - 2.7], [X(0.92), y0 - 1.6], [X(0.82), y0 - 1.9]], dew);
  shape(ctx, [[X(0.04), Y(0)], [X(0.96), Y(0)], [X(1 + b * 0.5), Y(0.8)], [X(0.5), Y(0.94)], [X(-a * 0.6), Y(0.9)]], '#0d0a09'); // すきまの おく
  const toe = (L) => shape(ctx, L, lgrad(ctx, X(0), y0, X(0.3), y1, tone), edge, 0.28);
  toe([[X(0.03), Y(-0.04)], [X(m - 0.03), Y(-0.1)], [X(m - 0.03), Y(0.5)], [X(m - 0.08 - a * 0.3), Y(0.9)], [X(m - 0.2 - a * 0.3), Y(1)], [X(-a * 0.75), Y(0.99)], [X(-a), Y(0.84)], [X(-a * 0.5), Y(0.44)]]);
  toe([[X(m + 0.02), Y(-0.1)], [X(0.97), Y(-0.04)], [X(1 + b * 0.5), Y(0.45)], [X(1 + b), Y(0.82)], [X(1 + b * 0.7), Y(0.95)], [X(m + 0.12), Y(0.98)], [X(m + 0.02), Y(0.86)], [X(m + 0.03), Y(0.44)]]);
  for (const q of [0.36, 0.6, 0.8]) for (const [u, v] of [[0.02 - a * q, m - 0.06 - a * q * 0.3], [m + 0.06, 0.97 + b * q]]) stroke(ctx, [[X(u), Y(q)], [X((u + v) / 2), Y(q + 0.06)], [X(v), Y(q)]], 'rgba(14,10,10,0.2)', 0.2); // のびた しるしの 横すじ
  for (const [u, v] of [[0.14, 0.08 - a * 0.5], [m + 0.13, m + 0.12]]) stroke(ctx, [[X(u), Y(0.16)], [X((u + v) / 2), Y(0.45)], [X(v), Y(0.76)]], `rgba(226,218,206,${shine})`, w * 0.07);
  // ひづめの 上の ふちに 毛を かぶせる（はめこんだ ように 見せない）
  if (fur) { const rnd = seeded(Math.round(x0 * 7 + 900)); locks(ctx, Array.from({ length: 46 }, () => { const t = rnd(); return [X(0.06 + t * 0.88), y0 - 4 + rnd() * 2.6, PI / 2 + (0.5 - t) * 0.4 + (rnd() - 0.5) * 0.4, 2.6 + rnd() * 2.6, 0.6 + rnd() * 0.5, (rnd() - 0.5) * 0.8]; }), fur); }
}

// ---------- スイギュウ（沼地の アジアスイギュウ） ----------
// 写真で はかった 比（かたの 高さ 1。→ の あとが 絵）: どうの 深さ 0.69 → 0.68、どうの 長さ 1.13〜1.25 → 1.16、おなかから 下の あし 0.31 → 0.33、あたま 0.37〜0.46 → 0.44、
//   顔は 長さ 1 に たいして 目の ところの はば 0.64 → 0.62、はなづら 0.5 → 0.52、つのの はば 1.86 → 1.9、つのの 根もと 0.17〜0.2 → 0.2、みみ 0.46、目 0.09。ひづめの はば 0.11 → 0.12。
// つのが この 動物の しるし: 平らで 広い ひたいの かどから よこへ 出て、うしろへ そり、先が 上へ。石の ような 黒っぽい はいいろで、よこの しわが きそく正しく ならぶ。
//   アフリカスイギュウの ボス（ひたいの 板）は ない。左右の 弓を どちらも 見せる ため 顔は こちらへ むけ、あたまは くびごと 前へ 出して せなかより すこし 低く する（かたに 顔を はりつけた ように しない）。
// せなかは かたで 高く、こしの ほねが かどばって、しりは ななめに 下がる（平らに すると ふつうの ウシに 見える）。
const WBF_BODY = [
  // くび → かた → せなか → こしの ほね → しり
  [-46, -50], [-34, -54], [-20, -57], [-6, -61], [8, -64], [21, -63.6], [35, -59.8], [50, -57.4], [62, -58.8], [71, -57.2], [81, -51.4], [90, -44], [96.6, -34.6],
  [100.4, -21], [101, -6], [99.6, 7], [97.8, 17],
  // 手前の うしろあし（うしろ）→ とび節 → ほそい つなぎ
  [98.8, 25], [101.8, 31.4], [101, 37.6], [97.4, 45.6], [95.4, 53.4], [95.2, 59.4], [96.8, 64.6], [96.6, 70, 1], [85, 70, 1],
  [84.4, 65], [84.8, 59.6], [85, 53], [84, 45.6], [81.6, 37.6], [77, 29], [70.6, 20.4], [64, 15.4],
  // おなか（ふかく たれる）→ 手前の まえあし
  [54, 20.8], [42, 26.6], [28, 30.2], [16, 30.8], [8.8, 31.8], [5.2, 36.6], [4.4, 41.4], [3.4, 46], [0.2, 51.6], [-1, 57.6], [-0.2, 63.4], [0.6, 70, 1], [-11.4, 70, 1],
  [-11, 63.6], [-10.8, 57.6], [-11.8, 52], [-13.4, 46.6], [-13.2, 41], [-14.8, 35], [-19, 30.6],
  // むな先 → のど
  [-27, 31.8], [-37, 30], [-46, 24], [-53, 14], [-57.6, 3], [-61, -7], [-64, -17], [-61, -30], [-54, -42],
];
const WBF_FORE2 = [[-50, -4, 1], [-51.6, 10], [-51.6, 21], [-54, 31], [-56.4, 37.6], [-56.6, 43.4], [-57.6, 49.6], [-59.6, 55.6], [-60.6, 60.6], [-62.2, 66, 1], [-50.8, 66, 1], [-50, 61], [-49.6, 55.4], [-46.8, 49], [-43.4, 43], [-42.2, 36.6], [-37, 28], [-30, 18], [-27, -4, 1]];
const WBF_HIND2 = [[50, -4, 1], [54, 12], [60, 22], [65, 30], [66.2, 37], [64.4, 44.6], [63, 51.6], [62.6, 57], [61.4, 61], [60.8, 65, 1], [72, 65, 1], [72, 60], [73, 52], [76, 43.6], [80.4, 35], [83, 26], [86, 12], [88, -4, 1]];
// しっぽ: しりの 上の せんを そのまま うけついで 出て、まっすぐ 下がる
const WBF_TAIL = () => relief({
  base: snake([[80, -47.4], [90, -43.6], [99, -36.6], [105, -24], [108.2, -9], [109.6, 4], [109.8, 16]], [2, 7.4, 7, 5.2, 4.2, 3.6, 3], 30).outline,
  step: 1,
  row: 0.9,
  k: 1.2,
  color: [128, 123, 120],
  cool: [0.94, 0.91, 0.94],
  contrast: 0.8,
  paint: [{ L: [[106, -16], [109.4, 2], [109.8, 16]], w: 5, c: [92, 86, 83], a: 0.7, soft: 0.95 }, { L: [[95, -34], [102, -24], [105, -10]], w: 1.6, c: [84, 78, 76], a: 0.5, soft: 0.95 }],
});
// どろ: あしは ひづめから ひざ・とび節まで、おなかは 下の ふちだけに、かわいた どろが べったり ついて いる。うすい しみを たくさん かさねて つながった 面に する
//   （つぶを ちらすと いぼや 小石に、くっきり ぬると めいさいの もように 見える）。上へ いくほど まばらに して、ふちを でこぼこに
function wbfMud(spots, seed) {
  const rnd = seeded(seed);
  return spots.flatMap(([L, n, up, big, a]) => {
    const at = along(L);
    return Array.from({ length: n }, () => {
      const v = rnd() ** 1.8;
      const [x, y] = at(rnd() * 59);
      const r = big * (0.5 + rnd() * 0.7) * (1.1 - v * 0.75);
      const k = rnd();
      return { e: [x, y - v * up, r * (1 + rnd() * 0.7), r * (0.5 + rnd() * 0.6), (rnd() - 0.5) * 1.4], c: [136 + k * 32, 123 + k * 31, 106 + k * 30], a: a * (0.7 + rnd() * 0.5), soft: 0.35 };
    });
  });
}
const WBF_COAT = () => relief({
  base: WBF_BODY,
  step: 1.85,
  row: 1.2,
  tol: 3.4,
  puffs: 13,
  color: [112, 109, 108],
  cool: [0.94, 0.91, 0.94],
  warm: [1.05, 1.01, 0.95],
  contrast: 0.84,
  ao: 0.07,
  far: 4,
  over: [
    { pts: [[-14, -52], [0, -60], [14, -60], [25, -46], [29, -26], [24, -6], [15, 14], [8, 32], [-10, 35], [-16, 20], [-25, 6], [-27, -16], [-23, -38]], root: [0, 46, 0, 2], rise: 0, k2: 0.1 }, // かた
    { pts: [[70, -50], [81, -47], [90, -40], [96.4, -28], [98.6, -8], [97.4, 10], [96.6, 26], [88, 32], [80, 20], [68, 8], [62, -12], [63, -34]], root: [92, 36, 86, 0], rise: 0.6, k2: 0.24 }, // こし・もも
  ],
  relief: [
    { e: [42, -10, 46, 34, 0.06], h: 13 }, { e: [44, 10, 30, 17, -0.06], h: 4 }, { e: [25, -4, 10, 24], h: 3 }, // 1つの 大きな たるに なった どう（たての みぞで 切ると ぬのを たらした ように 見える）
    { e: [14, -60, 15, 4, 0.05], h: 2 }, { e: [6, -38, 11, 18, 0.16], h: 3.6 }, { e: [-12, 2, 12, 15], h: 4.4 }, // かたの ほね・かたさき
    { L: [[14, -58], [8, -40], [-3, -18], [-13, -2]], w: 4.4, h: 1.3 }, // かたの ほねの すじ
    { e: [66, -53, 7, 4.6, 0.4], h: 5.6 }, { e: [92, -35, 5, 5.4], h: 2.8 }, { L: [[67, -52], [78, -45], [91, -36]], w: 5, h: 1.2 }, // こしの ほね・ざこつ
    { e: [57, -42, 7, 10, 0.3], h: -4.2 }, { e: [77, -36, 7, 6, 0.6], h: -1.4 }, // こしの 前の くぼみ
    { e: [82, -8, 13, 18, 0.1], h: 4 }, { e: [74, 14, 7, 8], h: 1.8 }, // もも・ひざ
    { L: [[50, -44], [47, -26], [49, -8]], w: 6, h: 0.9 }, // さいごの あばら
    ...[[[-19, -54], [-16, -38], [-20, -18]], [[-29, -52], [-26, -36], [-30, -14]], [[-10, -56], [-9, -42], [-12, -26]], [[-38, -42], [-35, -26], [-39, -6]]].map((L, i) => ({ L, w: 2.3, h: 1.3 - i * 0.1, groove: true })), // くびの たての しわ（はだが おれる ところだけ）
    { e: [-42, -8, 11, 20, 0.15], h: 4 }, { e: [-40, 16, 13, 12, 0.3], h: 4 }, { L: [[-16, 31], [-22, 20], [-23, 6]], w: 4, h: 2, groove: true }, // くび・むな先
    { e: [-4.6, 42, 7, 5], h: 2.8 }, { e: [97, 32.6, 5, 5], h: 2.4 }, { e: [-5.4, 64.4, 5.4, 2.6], h: 1.6 }, { e: [91, 64.6, 5.4, 2.6], h: 1.6 }, // ひざ・とび節・けづめの ふし
    { L: [[1, 47], [-2.4, 54], [-2.6, 61]], w: 1.4, h: 0.9, groove: true }, { L: [[96.4, 37], [93, 46], [92, 59]], w: 1.6, h: 1.1, groove: true },
    { L: [[9, 28], [1, 21], [-3, 11]], w: 3, h: 1, groove: true }, { L: [[65, 15], [61, 2], [62, -14], [67, -30]], w: 6, h: 1.8, groove: true },
  ],
  paint: [
    { L: [[-14, -55], [14, -62], [60, -57], [84, -50], [98, -34]], w: 10, c: [152, 148, 143], a: 0.6, soft: 0.95 }, // せなかは 日が あたって 明るい はいいろ
    { e: [42, -32, 30, 17], c: [143, 139, 134], a: 0.62, soft: 0.95 }, { e: [86, -28, 13, 15], c: [143, 138, 133], a: 0.5, soft: 0.95 }, { e: [4, -36, 11, 18], c: [137, 133, 129], a: 0.5, soft: 0.95 },
    { e: [36, 24, 40, 9, -0.06], c: [70, 64, 62], a: 0.72, soft: 0.95 }, { e: [-38, 24, 17, 11, 0.3], c: [74, 68, 67], a: 0.5, soft: 0.95 },
    // あしは ひざから 下が しろっぽい
    { L: [[-3.6, 46], [-5.4, 58], [-5.6, 70]], w: 8, c: [150, 141, 129], a: 0.66, soft: 0.85 }, { L: [[96, 40], [90.6, 52], [90.6, 70]], w: 8, c: [148, 139, 127], a: 0.66, soft: 0.85 },
    { e: [-4.6, 42.4, 6, 4.4], c: [94, 86, 79], a: 0.5, soft: 0.9 },
    { L: [[-58.4, 2], [-51, 9], [-42, 11.4], [-34, 9], [-28, 3]], w: [0.4, 1.6, 2.2, 1.4, 0.2], c: [172, 164, 152], a: 0.45, soft: 0.95 }, // むねの しろい 三日月
    ...wbfMud([[[[-11, 69], [-5, 70], [0, 69]], 54, 30, 3.4, 0.55], [[[85, 69], [91, 70], [97, 69]], 64, 36, 3.4, 0.55], [[[12, 31], [28, 30.6], [42, 27], [56, 20]], 90, 10, 3.8, 0.6], [[[-46, 24], [-37, 30.4], [-27, 32], [-19, 31]], 40, 7, 3.2, 0.5], [[[66, 17], [74, 27], [81, 36]], 24, 9, 2.8, 0.5]], 2455),
    // あたま・みみの 下の かげ（あごの 下で いちばん こく、くびの ほうへ うすく なる）
    { L: [[-38, -40], [-44, -28], [-53, -15], [-60, -4]], w: [3, 6, 8, 6], c: [50, 46, 46], a: 0.72, soft: 0.95 }, { e: [-51, -4, 10, 9, 0.5], c: [70, 64, 63], a: 0.5, soft: 0.95 },
    { L: [[-40, -38], [-28, -34], [-15, -33]], w: 4, c: [62, 57, 56], a: 0.5, soft: 0.95 }, { L: [[-38, -47], [-22, -45], [-8, -49]], w: 3.4, c: [62, 57, 56], a: 0.45, soft: 0.95 },
  ],
});
const WBF_LEGS2 = () => relief({
  base: [...WBF_FORE2, ...WBF_HIND2],
  step: 1.8,
  row: 1.1,
  tol: 3.8,
  color: [92, 86, 82],
  dim: 0.8,
  contrast: 0.78,
  cool: [0.94, 0.91, 0.94],
  relief: [
    { e: [-49.6, 40, 6, 5], h: 2.6 }, { L: [[-48, 46], [-51.6, 54], [-52.6, 61]], w: 1.4, h: 0.9, groove: true }, { e: [-55.4, 62, 5.4, 2.4], h: 1.4 }, { L: [[-44, 30], [-45, 20], [-42, 8]], w: 3, h: 1, groove: true },
    { e: [78, 35.4, 4.6, 5], h: 2 }, { L: [[75, 42], [70.4, 51], [69, 60]], w: 1.6, h: 1, groove: true }, { e: [66.6, 61, 5.4, 2.4], h: 1.4 },
  ],
  paint: [
    { L: [[-51, 45], [-54, 56], [-56, 68]], w: 8, c: [142, 132, 119], a: 0.6, soft: 0.85 }, { L: [[73, 42], [68, 54], [66.6, 66]], w: 8, c: [134, 125, 112], a: 0.55, soft: 0.85 },
    { L: [[-54, 6], [-40, 16], [-28, 22]], w: 11, c: [46, 41, 42], a: 0.72, soft: 0.95 }, { L: [[52, 8], [68, 20], [84, 26]], w: 11, c: [44, 39, 40], a: 0.78, soft: 0.95 },
  ],
});
// 顔（すこし 左を むく）: ひたいは 広くて 平ら、はなすじは まっすぐ、はなづらが 四角く 広い。目は 顔の 左右の はしに つく
const WBF_FACE = [
  [-75.6, -58], [-78.4, -51.6], [-79.6, -45], [-78.2, -38], [-79.8, -30], [-83.6, -23], [-88.2, -17.4], [-89.6, -12], [-87.2, -7.4], [-81.4, -4], [-74, -3.2], [-66.8, -5.4], [-62, -10.2],
  [-58.6, -17.6], [-53.4, -25.6], [-47.6, -33], [-43, -40.6], [-40.6, -48], [-41.4, -55.4], [-46, -61.2], [-53, -64], [-61, -64.6], [-69.6, -62.8],
];
const WBF_SKULL = () => relief({
  base: WBF_FACE,
  step: 1.1,
  row: 0.9,
  tol: 3.4,
  color: [110, 106, 104],
  contrast: 0.76,
  ao: 0.11,
  cool: [0.94, 0.91, 0.94],
  warm: [1.05, 1.01, 0.95],
  relief: [
    { e: [-59, -55, 16, 9, 0.05], h: 2.4 }, { e: [-67.6, -35, 6.6, 15, 0.5], h: 4 }, // 広い ひたい・はなすじ
    { e: [-75.6, -15.6, 12.6, 9, 0.1], h: 4.6 }, // はなづら
    { e: [-46.6, -48.4, 6.4, 4.6, 0.2], h: 3.6 }, { e: [-76.6, -48.8, 3.8, 4.2], h: 3 }, // 目の まわりの もり上がり（目は 顔の かどに つく）
    { e: [-51.6, -35, 7, 11, 0.55], h: 1.8 }, { e: [-57.6, -23, 4, 6, 0.5], h: -0.8 }, // ほお
    { L: [[-55, -40], [-60, -31], [-64.6, -24.6]], w: 3, h: 0.7, groove: true }, { L: [[-73.4, -43], [-75.4, -35], [-78.6, -27.4]], w: 1.8, h: 1, groove: true },
    { L: [[-87.4, -8.8], [-82.6, -8.6], [-76, -8.4], [-69, -8.8], [-63.4, -9.4]], w: 1, h: 1.3, groove: true }, // 口
  ],
  paint: [
    { L: [[-59, -56], [-65, -42], [-72, -28]], w: [11, 6.4, 6.4], c: [84, 79, 78], a: 0.6, soft: 0.95 }, // はなすじは くらい
    { e: [-50, -35, 6, 10, 0.5], c: [142, 134, 125], a: 0.55, soft: 0.95 }, { e: [-78, -35, 2.8, 8], c: [138, 130, 122], a: 0.5, soft: 0.95 }, // ほおは 明るい
    { e: [-47, -44.6, 7, 6], c: [142, 133, 123], a: 0.45, soft: 0.95 }, { e: [-76.6, -45, 4, 6], c: [142, 133, 123], a: 0.45, soft: 0.95 }, // 目の まわり
    { e: [-76, -15, 13, 7.6, 0.08], c: [70, 66, 68], a: 0.85, soft: 0.6 }, // はなづらの くろい ひふ
    { L: [[-84, -6.4], [-75.6, -5], [-66.4, -7.4]], w: 2.2, c: [128, 118, 110], a: 0.55, soft: 0.8 }, // 下くちびる
  ],
});
// つの: 断面は 三角。前の 広い 面に よこの しわが ならび、下の 面は くらい。根もとは ひたいの かどから 出る（まんなかで くっつかない）
const WBF_SPINER = [[-53, -56.4], [-40, -55.8], [-27.6, -53.8], [-15.4, -55.6], [-6, -62.8], [-0.8, -74], [-0.4, -86], [-4.6, -97.4]];
const WBF_SPINEL = [[-66, -56.4], [-79, -55.8], [-90.4, -54], [-100.4, -57.6], [-107.4, -66.4], [-110.2, -78], [-108.6, -89], [-103, -98.4]];
const WBF_HORNW = [9, 12.8, 12.6, 11.8, 10.4, 8.2, 5.2, 0.8];
const wbfHorn = (spine, wide, seed) => {
  const rnd = seeded(seed);
  const turn = spine[1][0] > spine[0][0] ? 1 : -1; // 先へ むかって 上の ふちが どちらがわか
  const at = along(spine);
  const W = (i) => { const t = (clamp(i, 0, 59) / 59) * (wide.length - 1); const q = Math.min(wide.length - 2, Math.floor(t)); return mix(wide[q], wide[q + 1], t - q); };
  const pt = (i, u) => at(i, u * turn * W(i) * 0.5).slice(0, 2); // u: −1 ＝ 上（うち）の ふち … 1 ＝ 下（そと）の ふち
  // しわの まは ほぼ 同じで、先へ いくほど つまって あさく なる（3分の2で 消え、先は つるつる）
  const bars = [];
  for (let i = 9, g = 2.5; i < 44; i += g, g *= 0.975) bars.push([i + rnd() * 0.5, smooth((48 - i) / 22), rnd()]);
  const pts = snake(spine, wide, 44).outline;
  const R = relief({
    base: pts.slice(0, -1),
    step: 1,
    row: 0.8,
    k: 0.9,
    color: [112, 111, 110],
    contrast: 0.86,
    tol: 4,
    ao: 0.15,
    warm: [1.03, 1.01, 0.97],
    cool: [0.86, 0.88, 0.96],
    relief: [
      { L: [4, 12, 20, 28, 36, 44, 52].map((i) => pt(i, 0.3)), w: 3, h: 1.7, side: -turn, step: 0.9, open: true }, // 三角の かど
      ...bars.map(([i, a, r]) => ({ L: [-0.9, -0.3, 0.3, 0.9].map((u) => pt(i + (1 - u * u) * 1.5, u)), w: 0.95, h: a * (1.1 + r * 0.4), groove: true, open: true })),
    ],
    paint: [
      { L: [2, 14, 28, 42, 56].map((i) => pt(i, 0.86)), w: 2.6, c: [66, 63, 63], a: 0.7, soft: 0.95 },
      { L: [6, 18, 32, 44].map((i) => pt(i, -0.45)), w: 2.6, c: [146, 145, 142], a: 0.5, soft: 0.95 },
      { L: [40, 48, 55, 59].map((i) => pt(i, 0)), w: 5, c: [50, 47, 48], a: 0.85, soft: 0.95 },
      { L: [0, 3, 6].map((i) => pt(i, 0)), w: 7, c: [84, 77, 72], a: 0.6, soft: 0.9 },
    ],
  });
  const lines = bars.map(([i, a, r]) => [[-0.9, -0.3, 0.3, 0.84].map((u) => pt(i + (1 - u * u) * 1.5 + rnd() * 0.2, u)), a * (0.7 + r * 0.3)]);
  return { R, lines };
};
function wbfHornDraw(ctx, H) {
  paintRelief(ctx, H.R);
  for (const [L, a] of H.lines) {
    stroke(ctx, L, `rgba(34,31,32,${a * 0.5})`, 0.2 + a * 0.3);
    stroke(ctx, L.slice(0, 3).map(([x, y]) => [x + 0.7, y + 0.2]), `rgba(214,212,206,${a * 0.2})`, 0.5);
  }
}
// みみ: つのの 下から よこへ たれる 大きな 葉の かたち。うちがわは うすもも色で、白っぽい 毛が 外へ ふさふさ
const shift = (L, dx, dy) => L.map(([x, y, ...r]) => [x + dx, y + dy, ...r]);
const WBF_EARR = shift([[-36.6, -47.4], [-28, -49.4], [-18.4, -47.6], [-10, -42.6], [-5.6, -36.8], [-8.6, -34.4], [-16, -33.8], [-24, -34.2], [-31, -36.6], [-36, -40.4]], -7.4, 1.6);
const WBF_EARL = shift([[-69, -48], [-76.4, -49.2], [-84.4, -46.6], [-91.6, -41.4], [-95, -36], [-91.8, -34], [-85, -34], [-78, -35.4], [-72, -38.6], [-69, -42]], -7.4, 1.6);
function wbfEar(ctx, out, seed, dark) {
  const [a, b] = [out[0], out[4]];
  const c = [(a[0] + b[0]) / 2, (out[2][1] + out[7][1]) / 2 + 0.4];
  const hole = out.map(([x, y], i) => [c[0] + (x - c[0]) * 0.84, c[1] + (y - c[1]) * (i < 5 ? 0.72 : 0.62) + 0.4]);
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], dark ? ['#4a4341', '#5c5451', '#3c3634'] : ['#5b5350', '#736a65', '#433c3a']));
  const right = b[0] > a[0] ? 1 : -1;
  const rnd = seeded(seed);
  within(ctx, out, () => {
    shape(ctx, hole, lgrad(ctx, a[0], a[1], b[0], b[1], dark ? ['#382d2b', '#6e564d', '#85746a'] : ['#3e312e', '#876a5f', '#a18c80']));
    for (const t of [0.34, 0.6]) stroke(ctx, [hole[0], [mix(out[2][0], out[7][0], t), mix(out[2][1], out[7][1], t)], hole[4]].map(([x, y], i) => [x + right * (i ? 0 : 3), y]), 'rgba(52,34,30,0.35)', 1);
  });
  // 毛: 上の ふちから たれる 長い 毛と、下の ふちの ふさ。先は 外（みみの 先）へ むく
  const P = dense(out, 10);
  const fur = (n, t0, t1, len, w, d0) => Array.from({ length: n }, () => {
    const t = t0 + rnd() * (t1 - t0);
    const [x, y] = P[Math.floor(t * P.length)];
    const l = len * (0.4 + rnd() * 0.8);
    const d = d0 + (rnd() - 0.5) * 0.7;
    return [x - right * 0.8, y, right > 0 ? d : PI - d, l, w * (0.6 + rnd() * 0.7), right * (rnd() - 0.2) * l * 0.16];
  });
  const [lit, mid] = dark ? ['rgba(178,164,150,0.6)', 'rgba(120,104,94,0.8)'] : ['rgba(214,202,187,0.7)', 'rgba(150,130,118,0.8)'];
  locks(ctx, fur(46, 0.03, 0.34, 8.5, 0.55, 0.95), mid);
  locks(ctx, fur(52, 0.03, 0.34, 8, 0.45, 0.85), lit);
  locks(ctx, fur(34, 0.5, 0.94, 5, 0.6, 0.35).map(([x, y, ...r]) => [x, y - 1, ...r]), mid);
  locks(ctx, fur(34, 0.5, 0.94, 5.4, 0.42, 0.3).map(([x, y, ...r]) => [x, y - 1.2, ...r]), lit);
  locks(ctx, fur(30, 0.3, 0.52, 4, 0.7, 0.5), dark ? '#2c2624' : '#332c2a');
}
const WBF_FLOW = flowOf([[-20, -50, 1.1], [10, -62, 0.4], [56, -56, 0.35], [94, -40, 1.1], [0, -30, 1.2], [42, -26, 0.7], [46, 10, 0.5], [82, -14, 1.2], [94, 20, 1.6], [-42, 10, 1.5], [-12, 16, 1.4], [-4, 46, 1.6], [-48, -18, 1.6]]);
// むねの しろい おび（沼地の スイギュウの しるし）: のどの すぐ 下の ほそい 三日月。みじかい 白っぽい 毛だけで 作り、ふちは まわりに まぎれさせる
function wbfThroat(ctx) {
  const list = once('wbfThroat', () => {
    const rnd = seeded(2456);
    const at = along([[-58.4, 2], [-51, 9], [-42, 11.4], [-34, 9], [-28, 3]]);
    return Array.from({ length: 360 }, () => {
      const t = rnd();
      const o = (rnd() + rnd() - 1) * 2.6 * Math.sin(0.15 + t * 2.9);
      const [x, y] = at(1 + t * 57, o);
      return [x, y, 1.5 + (rnd() - 0.5) * 0.5, 1 + rnd() * 1.2, (0.3 + rnd() * 0.26) * (0.4 + Math.sin(t * PI) * 0.6), (rnd() - 0.5) * 0.4];
    });
  });
  locks(ctx, list.slice(0, 180), 'rgba(150,142,132,0.3)');
  locks(ctx, list.slice(180), 'rgba(194,186,172,0.3)');
}
// かわいた どろの ひび（あしの 下の ほう、どろが あつい ところだけ）
function wbfCracks(ctx) {
  const list = once('wbfCracks', () => {
    const rnd = seeded(2457);
    return Array.from({ length: 54 }, (_, i) => {
      let [x, y] = i % 2 ? [-10.4 + rnd() * 9, 52 + rnd() * 15] : [85.4 + rnd() * 9, 50 + rnd() * 17];
      const L = [[x, y]];
      let a = rnd() * PI;
      for (let k = 0; k < 3; k++) { a += (rnd() - 0.5) * 1.3; x += Math.cos(a) * (0.7 + rnd()); y += Math.sin(a) * (0.7 + rnd()); L.push([x, y]); }
      return L;
    });
  });
  within(ctx, WBF_BODY, () => { for (const L of list) { stroke(ctx, L, 'rgba(44,36,30,0.26)', 0.22); stroke(ctx, shift(L, 0.25, 0.3), 'rgba(210,194,168,0.2)', 0.24); } });
}
function wbfLook(ctx, skull) {
  within(ctx, WBF_FACE, () => {
    drawHairs(ctx, once('wbfFaceHair', () => hairs(skull, 2100, 2471, flowOf([[-58, -60, 1.7], [-77, -48, 2], [-45, -52, 1], [-66, -38, 1.9], [-79, -32, 2], [-50, -32, 2], [-76, -6, 1.5]]), { len: 1.9, light: 0.42, dark: 0.36, where: (x, y) => (y > -23 && x < -60 - (y + 23) * 0.3 ? 0 : 1) })), 0.17, 0.55);
    for (const L of [
      [[-62.6, -20.6], [-60.6, -16.6], [-60.8, -12.6]], // はなづらと ほおの さかい
    ]) {
      stroke(ctx, shift(L, 0.3, 0.5), 'rgba(214,204,194,0.18)', 0.5);
      stroke(ctx, L, 'rgba(24,20,20,0.34)', 0.4);
    }
    // はだかの 広い はな: しめって いるが つるつる ではない（ひろい やわらかい 光だけ）
    const pad = [[-88.4, -16.4], [-85.6, -20.6], [-80.6, -23.2], [-74.4, -23.6], [-68.6, -22], [-65, -18.4], [-64.8, -14.4], [-69, -12], [-76, -11], [-83, -11.6], [-87.6, -13.2]];
    shape(ctx, pad, lgrad(ctx, -78, -24, -74, -10, ['rgba(112,107,110,0.1)', 'rgba(92,87,90,0.7)', 'rgba(56,52,55,0.8)', 'rgba(44,40,42,0.2)']));
    within(ctx, pad, () => {
      const rnd = seeded(2472);
      ctx.fillStyle = rgrad(ctx, -78.6, -19, 8, ['rgba(214,216,224,0.26)', 'rgba(214,216,224,0.1)', 'rgba(214,216,224,0)']);
      ctx.fillRect(-90, -30, 24, 22);
      for (let q = 0; q < 150; q++) disc(ctx, -89 + rnd() * 25, -24 + rnd() * 13, 0.14 + rnd() * 0.16, rnd() < 0.5 ? 'rgba(230,234,242,0.14)' : 'rgba(0,0,0,0.24)');
      stroke(ctx, [[-76.8, -18], [-77, -14], [-76.6, -9]], 'rgba(10,8,10,0.55)', 0.5);
    });
    // はなの あな: まるい 下と、外へ ながれる 上の きれめ
    shape(ctx, [[-87, -18], [-85, -19.2], [-82.8, -18.2], [-81.5, -16], [-81.9, -14], [-83.4, -13.6], [-84.4, -15], [-85.6, -16.4]], '#080707', 'rgba(146,138,142,0.28)', 0.4);
    shape(ctx, [[-65.4, -18.2], [-67.6, -19.5], [-70, -18.6], [-71.6, -16.2], [-71.2, -14], [-69.6, -13.6], [-68.4, -15.2], [-67, -16.6]], '#080707', 'rgba(146,138,142,0.28)', 0.4);
    stroke(ctx, [[-76.6, -11], [-76.4, -8.8]], 'rgba(10,8,10,0.7)', 0.55);
    stroke(ctx, [[-87.8, -8.9], [-85.2, -9.1], [-81.4, -8.6], [-76.4, -8.2], [-70.8, -8.7], [-66.6, -9.5], [-63.4, -9.3]], 'rgba(14,11,12,0.8)', 0.55);
  });
  within(ctx, WBF_FACE, () => {
    roundEye(ctx, -76.2, -45, 1.9, { sx: 0.76 });
    roundEye(ctx, -47.8, -45, 2.15);
  });
}
function wbfTuft(ctx) {
  const rnd = seeded(2451);
  const make = (n, w, l) => Array.from({ length: n }, () => { const t = rnd(); return [109.8 + (rnd() - 0.5) * 4 * (0.35 + t), 8 + t * 15, PI / 2 + (rnd() - 0.42) * 0.32, l * (0.7 + rnd() * 0.5), w, (rnd() - 0.5) * 2.4]; });
  locks(ctx, make(34, 1.4, 17), '#2a2423');
  locks(ctx, make(24, 0.5, 13), 'rgba(128,114,104,0.6)');
}
const WBF_HOOF = { near: { dew: '#3a322d', fur: 'rgba(122,104,82,0.7)', tone: ['#a09585', '#6e6358', '#3a332e'], edge: '#1b1614', m: 0.5 }, far: { dew: '#2b2521', fur: 'rgba(88,76,64,0.75)', tone: ['#756b61', '#4d453e', '#282220'], edge: '#141010', m: 0.5, shine: 0.09 } };
export const waterBuffalo = {
  group: 'bovid', level: 2, similar: ['cow', 'bison', 'yak'],
  box: [-116, -101, 118, 80],
  draw(ctx) {
    const body = once('wbf', WBF_COAT);
    const legs = once('wbfLegs', WBF_LEGS2);
    const skull = once('wbfSkull', WBF_SKULL);
    const hornR = once('wbfHR', () => wbfHorn(WBF_SPINER, WBF_HORNW, 2411));
    const hornL = once('wbfHL', () => wbfHorn(WBF_SPINEL, WBF_HORNW.map((w) => w * 0.95), 2431));
    shape(ctx, ell(20, 73.6, 90, 3.4, 40), 'rgba(70,58,44,0.14)');
    paintRelief(ctx, legs);
    cloven(ctx, -62.4, -50.8, 65.4, 72.6, WBF_HOOF.far);
    cloven(ctx, 60.6, 72, 64.4, 71, WBF_HOOF.far);
    drawHairs(ctx, once('wbfFarHair', () => hairs(legs, 900, 2402, () => 1.6, { len: 2.4, light: 0.5 })), 0.24, 0.5);
    paintRelief(ctx, body);
    paintRelief(ctx, once('wbfTail', WBF_TAIL));
    drawHairs(ctx, once('wbfHair', () => hairs(body, 3700, 2401, WBF_FLOW, { len: 2.6, light: 0.24, dark: 0.28 })), 0.24, 0.5);
    wbfThroat(ctx);
    wbfCracks(ctx);
    cloven(ctx, -11.6, 0.8, 69.2, 76.8, WBF_HOOF.near);
    cloven(ctx, 84.8, 96.8, 69.2, 76.6, WBF_HOOF.near);
    drawHairs(ctx, once('wbfFringe', () => fringe(body, 420, 2404, WBF_FLOW, { len: 1.9, out: 0.2, keep: (x, y) => (y < -50 ? (x < 22 ? 1.5 : 0.7) : y > 62 ? 0 : 0.6) })), 0.28, 0.8);
    wbfTuft(ctx);
    wbfEar(ctx, WBF_EARL, 2441, true);
    wbfEar(ctx, WBF_EARR, 2442, false);
    wbfHornDraw(ctx, hornL);
    wbfHornDraw(ctx, hornR);
    paintRelief(ctx, skull);
    // ほおと あごの ふちの みじかい 毛を くびの 上へ 出す（顔だけ 切りぬいて はった ように 見せない）
    drawHairs(ctx, once('wbfJaw', () => fringe(skull, 520, 2405, () => 1.3, { len: 2.4, out: 0.3, keep: (x, y) => (y > -46 && x > -62 ? 1 : y > -46 ? 0.35 : 0) })), 0.22, 0.5);
    wbfLook(ctx, skull);
    // ひたいの あらい 毛: つのの 根もとと あたまの てっぺんに かぶさる（つのを はりつけた ように 見せない）
    const top = once('wbfTop', () => { const rnd = seeded(2475); return Array.from({ length: 170 }, () => { const t = rnd(); return [mix(-75.6, -43.4, t), -63.6 + Math.abs(t - 0.5) ** 2 * 22 + rnd() * 5, PI / 2 + (t - 0.5) * -1.3 + (rnd() - 0.5) * 0.7, 2.8 + rnd() * 3.2, 0.4 + rnd() * 0.3, (rnd() - 0.5) * 1.6]; }); });
    locks(ctx, top.slice(0, 100), 'rgba(56,49,47,0.7)');
    locks(ctx, top.slice(100), 'rgba(150,138,128,0.5)');
  },
};

// ---------- ターキン（きんいろの ゴールデンターキン） ----------
// 写真で はかった 比（こぶの 高さ 1。→ の あとが 絵）: どうの 深さ 0.62〜0.64 → 0.64、どうの 長さ 0.95〜1.06 → 0.98、おなかから 下の あし 0.35〜0.41 → 0.34（岩の 上の まえあし）・0.4（うしろあし）、あたま 0.4 → 0.41、
//   顔は 長さ 1 に たいして はば 0.61 → 0.6、はなづら 0.39、つのの はば 1.05〜1.12 → 1.18、つのの 根もとの 太さ 0.21、つのの 先の もち上がり 0.25〜0.28、みみ 0.27。
//   ひざ 0.11、すね 0.085、ひづめ 0.08〜0.1 → 0.1（長ぐつの ように 太く すると ずんぐりする）。
// 顔: ほそ長くて、目から はなさきまで ぐっと ふくらむ（ヘラジカに にた はなすじ）。はなづらだけ 黒っぽく、したあごは 小さくて はなより うしろ。目は 小さく、つのの すぐ 下。
// つの: あたまの まんなかで ほとんど くっつく 太い 根もとから、すぐ よこへ たおれて すこし 下がり、先の 3分の1だけ 上・うしろへ まがる。自転車の ハンドルの ように 高く 立てない。
// 岩に 前あしを かけて 立たせる。かたの こぶから こしへ ななめに 下がる せなかが、いちばん この 動物らしく 見える。
const TKN_BODY = [
  // くび → かたの こぶ → ななめに 下がる せなか → しり
  [-54, -66], [-44, -69.6], [-33, -72.6], [-21, -75.6], [-9, -76.8], [2, -75], [13, -68.8], [25, -62], [39, -57.4], [53, -53.2], [65.6, -46], [75.6, -35], [83, -21],
  [86.4, -9], [87, 0], [85.6, 5.4], [83, 9.6], [81.8, 17], // しりの すぐ 上に みじかい しっぽの ふくらみ
  // 手前の うしろあし: もも → とび節 → ほそい すね → つなぎ
  [82.4, 25], [85.8, 32], [85.2, 38.4], [82, 46], [80.4, 53.4], [80.6, 60.4], [82.2, 66], [82, 72, 1], [70.4, 72, 1],
  [69.8, 66], [70, 60], [69.8, 53], [68, 45.6], [64.6, 37.6], [58.6, 27], [51, 19],
  // おなか → 手前の まえあし（岩の 上）
  [40, 16.4], [27, 18.4], [15, 19.6], [7, 21.6], [3.6, 27], [2.2, 33.6], [1.6, 39], [-0.6, 44.6], [-1.6, 50], [-1, 56], [-0.4, 62.6, 1], [-12.2, 62.6, 1],
  [-11.8, 56], [-11.8, 50.4], [-13.2, 44.6], [-14.8, 39], [-15.6, 32], [-19.6, 25.6],
  // むな先 → のど
  [-28, 26], [-38, 23], [-47.6, 14], [-55, 2.6], [-60.4, -10], [-63.6, -22], [-65, -34], [-61, -49],
];
const TKN_FORE2 = [[-50, -6, 1], [-54.6, 10], [-55.6, 20], [-57, 29], [-58, 35.6], [-57.6, 41], [-57.8, 47], [-59.4, 53], [-60.4, 59.6, 1], [-48.8, 59.6, 1], [-48.2, 53], [-48, 47], [-46, 40.6], [-44, 34], [-38, 26], [-31, 16], [-30, -6, 1]];
const TKN_HIND2 = [[40, 0, 1], [44, 16], [49, 26], [52, 34.6], [51.2, 42], [49.6, 49], [49, 56], [47.8, 62], [47.2, 67.6, 1], [58.4, 67.6, 1], [59, 61], [60, 53], [63.4, 44.6], [67.6, 36], [70.4, 27], [73, 14], [74, 0, 1]];
const TKN_FLOW = flowOf([[-36, -62, 0.9], [-8, -72, 0.5], [30, -58, 0.5], [62, -42, 0.8], [82, -14, 1.5], [-54, -34, 1.7], [-56, -6, 1.5], [-34, -20, 1.5], [-8, -36, 1.3], [-12, 4, 1.5], [24, -26, 1.1], [30, 12, 1.1], [60, -12, 1.25], [66, 20, 1.6], [-8, 44, 1.6], [78, 50, 1.6], [-30, 20, 1.3]]);
// 長い 毛が たばに わかれて できる でこぼこ（毛なみに そった あさい みぞ）
const tknFolds = (n, seed, flow, [x0, y0, x1, y1], len, h) => {
  const rnd = seeded(seed);
  return Array.from({ length: n }, () => {
    let [x, y] = [mix(x0, x1, rnd()), mix(y0, y1, rnd())];
    const L = [[x, y]];
    const l = len * (0.6 + rnd() * 0.8);
    for (let k = 0; k < 2; k++) { const a = flow(x, y) + (rnd() - 0.5) * 0.3; x += Math.cos(a) * l * 0.5; y += Math.sin(a) * l * 0.5; L.push([x, y]); }
    return { L, w: 1.5 + rnd() * 1.5, h: h * (0.5 + rnd() * 0.8), groove: true };
  });
};
const TKN_WARM = { cool: [0.9, 0.85, 0.83], warm: [1, 0.99, 0.97], dim: 0.95 }; // かげを 青く すると 金いろの 毛が よごれて 見えるので、茶いろに よせる
const TKN_COAT = () => relief({
  base: TKN_BODY,
  step: 1.75,
  row: 1.15,
  tol: 3.6,
  color: [200, 173, 132],
  ...TKN_WARM,
  contrast: 0.74,
  ao: 0.06,
  far: 4,
  over: [
    { pts: [[-22, -60], [-6, -68], [8, -64], [18, -48], [21, -26], [16, -4], [9, 12], [2.6, 30], [-15, 34], [-20, 21], [-29, 6], [-32, -16], [-30, -42]], root: [-6, 44, -6, 2], rise: 0, k2: 0.1 }, // かた
    { pts: [[52, -40], [64, -42], [75, -30], [82, -14], [83.4, 4], [81, 18], [81.4, 28], [70, 36], [60, 26], [51, 12], [46, -4], [47, -24]], root: [76, 40, 70, 0], rise: 0.5, k2: 0.26 }, // もも
  ],
  relief: [
    { e: [-4, -58, 18, 10, 0.1], h: 2.6 }, { e: [-6, -30, 13, 19], h: 4.4 }, { e: [-12, 6, 10, 14], h: 2.6 }, // こぶ・かた
    { e: [-40, -2, 13, 20, 0.2], h: 4.6 }, { e: [-44, -36, 12, 18, 0.3], h: 2.6 }, // むね・くび
    { e: [36, -14, 40, 30, 0.2], h: 9 }, { e: [32, 2, 24, 14], h: 3 }, { e: [67, -14, 13, 19, 0.1], h: 4 }, { e: [60, 18, 7, 8], h: 1.4 },
    { L: [[-28, -66], [-32, -44], [-33, -18], [-27, 8]], w: 6, h: 1.3, groove: true }, // くびと かたの さかい
    { L: [[20, -52], [23, -32], [19, -8], [9, 12]], w: 8, h: 0.9, groove: true }, { L: [[50, 19], [45, 5], [46, -12], [52, -30]], w: 6, h: 1.7, groove: true }, // かたの うしろ・ももの 前（あさく。ふかい みぞに すると ぬのを たらした ように 見える）
    { L: [[-20, 28], [-26, 16], [-27, 2]], w: 3.4, h: 2.4, groove: true }, // むなさきと 前あしの さかい
    { e: [-6.6, 38.6, 7, 5.4], h: 2.6 }, { e: [82.4, 33, 4.6, 5], h: 2.2 }, { e: [-6.4, 57, 5.4, 2.6], h: 1.4 }, { e: [76, 66.4, 5.4, 2.6], h: 1.4 },
    { L: [[81.6, 37], [78, 46], [77, 60]], w: 1.8, h: 1.1, groove: true }, { L: [[-2.4, 43], [-4, 50], [-4, 56]], w: 1.5, h: 0.8, groove: true },
    ...tknFolds(40, 2501, TKN_FLOW, [-56, -64, 84, 18], 15, 0.8),
  ],
  paint: [
    { L: [[-44, -62], [-8, -70], [30, -56], [60, -42]], w: 9, c: [224, 202, 162], a: 0.7, soft: 0.95 }, // せの 上は 日が あたって クリームいろ
    { e: [-42, -22, 16, 30, 0.15], c: [220, 186, 132], a: 0.7, soft: 0.95 }, { e: [-4, -34, 13, 20], c: [216, 186, 138], a: 0.6, soft: 0.95 }, // くび・かたは 金いろ
    // はいいろの まだら: せなか・こし・もも（ふちは 毛に まぎれて ぼける）
    { e: [34, -44, 13, 7, 0.45], c: [116, 104, 94], a: 0.66, soft: 0.95 }, { e: [56, -34, 10, 12, 0.3], c: [106, 95, 88], a: 0.72, soft: 0.95 }, { e: [26, -18, 6, 15, 0.1], c: [138, 122, 106], a: 0.5, soft: 0.95 }, { e: [46, -6, 7, 14, -0.1], c: [128, 112, 98], a: 0.5, soft: 0.95 },
    { e: [74, 0, 10, 18], c: [98, 86, 80], a: 0.72, soft: 0.95 }, { e: [68, 26, 12, 13], c: [84, 74, 70], a: 0.78, soft: 0.95 },
    { e: [28, 15, 32, 8, -0.04], c: [122, 98, 74], a: 0.66, soft: 0.95 }, { e: [-36, 18, 16, 10, 0.4], c: [164, 126, 82], a: 0.55, soft: 0.95 },
    // あし: うでの 下から 黒っぽい はいいろ。けづめの 上だけ すこし うすい
    { L: [[-8, 28], [-7, 39], [-6.4, 50], [-6, 64]], w: [6, 10, 10, 10], c: [66, 59, 59], a: 0.92, soft: 0.8 }, { L: [[72, 28], [77, 40], [75, 53], [76, 74]], w: [7, 11, 10, 10], c: [64, 57, 57], a: 0.92, soft: 0.8 },
    { e: [-6.4, 57, 6, 2.6], c: [126, 111, 98], a: 0.5, soft: 0.9 }, { e: [76, 66, 6, 3], c: [128, 112, 99], a: 0.55, soft: 0.9 },
    { L: [[79.4, -25], [83, -13], [83.6, 2]], w: [2, 3.4, 3], c: [82, 72, 68], a: 0.7, soft: 0.9 }, // みじかい しっぽ
    // あたまと みみの 下の かげ
    { L: [[-46, -64], [-47, -54], [-52, -42], [-60, -30], [-66, -24]], w: [3, 5, 7, 8, 6], c: [138, 104, 68], a: 0.66, soft: 0.95 },
  ],
});
const TKN_LEGS2 = () => relief({
  base: [...TKN_FORE2, ...TKN_HIND2],
  step: 1.8,
  row: 1.15,
  tol: 3.8,
  color: [78, 69, 66],
  ...TKN_WARM,
  dim: 0.82,
  contrast: 0.76,
  relief: [
    { e: [-51.6, 37.4, 7, 5], h: 2.2 }, { L: [[-49, 43], [-51, 50], [-51.4, 56]], w: 1.5, h: 0.9, groove: true }, { e: [-54, 55.6, 5.4, 2.4], h: 1.3 },
    { e: [65, 37, 4.6, 5], h: 1.8 }, { L: [[62, 44], [57, 53], [55.6, 63]], w: 1.6, h: 1, groove: true }, { e: [53, 63, 5.4, 2.4], h: 1.3 },
    ...tknFolds(16, 2502, () => 1.6, [-60, 0, -32, 50], 11, 1), ...tknFolds(14, 2503, () => 1.6, [44, 4, 72, 56], 11, 1),
  ],
  paint: [
    { L: [[-54, 4], [-50, 16], [-48, 30]], w: [14, 12, 6], c: [140, 108, 72], a: 0.75, soft: 0.95 }, { e: [-54, 55, 7, 3], c: [122, 108, 96], a: 0.5, soft: 0.9 }, { e: [53, 62.6, 7, 3], c: [112, 98, 88], a: 0.5, soft: 0.9 },
    { L: [[40, 8], [56, 22], [72, 30]], w: 10, c: [46, 38, 36], a: 0.72, soft: 0.95 }, { L: [[-42, 20], [-32, 24]], w: 6, c: [70, 52, 38], a: 0.5, soft: 0.95 },
  ],
});
// 顔（ななめ前）: ひたい → ぐっと ふくらむ はなすじ → 黒い はなづら → 小さく ひっこんだ したあご → みみの 下まで 1本の あごの 線
const TKN_FACE = [
  [-67.6, -83.4], [-73.6, -79], [-77.4, -72.6], [-81.6, -66.4], [-87.6, -58.8], [-93, -50], [-96.2, -41], [-96.6, -34.4], [-94, -29.8], [-89.6, -27], [-85, -24.6], [-79.4, -24.4],
  [-73.4, -28.6], [-66.6, -36], [-60.4, -45], [-55.6, -55], [-52.6, -66], [-53, -76], [-57, -82], [-62, -84.4],
];
const TKN_SKULL = () => relief({
  base: TKN_FACE,
  step: 1,
  row: 0.8,
  tol: 3.4,
  color: [212, 176, 120],
  ...TKN_WARM,
  contrast: 0.74,
  ao: 0.1,
  relief: [
    { e: [-82.6, -58, 7, 15, 0.55], h: 5 }, { e: [-88.4, -42, 7, 8, 0.3], h: 2.2 }, // ふくらんだ はなすじ
    { e: [-60.4, -70.6, 5.6, 3.8, 0.3], h: 2.6 }, { e: [-77, -72, 2.6, 3, -0.3], h: 1.8 }, // 目の まわりの もり上がり
    { e: [-66, -50, 7, 12, 0.55], h: 1.2 }, // ほお
    { L: [[-68, -62], [-74, -51], [-78, -43]], w: 3.4, h: 0.6, groove: true }, // はなすじと ほおの あいだ
    { L: [[-94.6, -31.6], [-89.6, -30.2], [-84, -30], [-78.6, -32.4]], w: 1, h: 1.2, groove: true }, // 口
    { e: [-82.6, -40, 4, 4, 0.4], h: 1.6 }, // はなの あなの まわり
  ],
  paint: [
    { e: [-65, -74, 9, 8], c: [212, 166, 104], a: 0.55, soft: 0.95 }, { e: [-62, -50, 8, 14, 0.5], c: [224, 192, 142], a: 0.5, soft: 0.95 },
    // はなづら: 黒っぽい はいいろ。はなすじの 上ほど 毛に まじって うすく なる
    { L: [[-80, -62], [-85, -54], [-89, -46]], w: [4.4, 7.6, 9.6], c: [92, 82, 78], a: 0.72, soft: 0.95 }, { L: [[-89, -46], [-88, -38], [-86, -28.6]], w: [9, 10, 9], c: [66, 59, 58], a: 0.95, soft: 0.6 },
    { e: [-88.6, -36.6, 8.6, 5], c: [46, 41, 42], a: 0.8, soft: 0.7 }, { L: [[-91, -28.4], [-86, -26.4], [-80.6, -27]], w: 1.4, c: [126, 112, 102], a: 0.5, soft: 0.8 },
    { e: [-60.4, -68, 4.4, 4], c: [140, 106, 72], a: 0.5, soft: 0.95 }, { e: [-77.4, -69.6, 2.4, 4], c: [132, 100, 68], a: 0.5, soft: 0.95 }, // 目の まわり
    { L: [[-76, -28], [-67, -36.6], [-58.4, -50]], w: 3.4, c: [196, 154, 98], a: 0.45, soft: 0.95 },
  ],
});
const TKN_FACEFLOW = flowOf([[-65, -80, 1.9], [-62, -66, 1.8], [-74, -66, 2], [-82, -54, 2], [-88, -40, 2], [-64, -48, 1.8], [-56, -56, 1.5], [-72, -36, 1.9], [-82, -27, 1.8]]);
const TKN_SPINER = [[-58, -81.4], [-54.8, -84.6], [-50, -85.8], [-44.2, -84], [-38.8, -81.6], [-34, -82], [-31, -85.8], [-30.2, -90.6], [-31, -96]];
const TKN_SPINEL = [[-68, -81.4], [-71.2, -84.4], [-76, -85.6], [-81.8, -83.8], [-87, -81.4], [-91.4, -82], [-93.8, -85.8], [-93, -90.8], [-90.2, -96]];
const TKN_HORNW = [10, 13, 13.6, 12.4, 10.6, 8.6, 6.6, 4.2, 0.8];
const tknHorn = (spine, wide, seed) => {
  const rnd = seeded(seed);
  const turn = spine[2][0] > spine[0][0] ? 1 : -1;
  const at = along(spine);
  const W = (i) => { const t = (clamp(i, 0, 59) / 59) * (wide.length - 1); const q = Math.min(wide.length - 2, Math.floor(t)); return mix(wide[q], wide[q + 1], t - q); };
  const pt = (i, u) => at(i, u * turn * W(i) * 0.5).slice(0, 2);
  const bars = Array.from({ length: 13 }, (_, q) => [3 + q * 2.2 + rnd() * 1.2, 1 - q / 15, rnd()]);
  const R = relief({
    base: snake(spine, wide, 44).outline.slice(0, -1),
    step: 1,
    row: 0.8,
    color: [74, 69, 68],
    contrast: 0.92,
    tol: 5,
    ao: 0.14,
    relief: bars.map(([i, a, r]) => ({ L: [-0.9, -0.3, 0.3, 0.9].map((u) => pt(i + (1 - u * u) * 1.6, u)), w: 0.9, h: a * (0.5 + r * 0.6), groove: true, open: true })),
    paint: [
      { L: [2, 12, 22].map((i) => pt(i, 0)), w: 7, c: [100, 92, 86], a: 0.7, soft: 0.95 }, { L: [30, 42, 52, 59].map((i) => pt(i, 0)), w: 6, c: [44, 40, 41], a: 0.85, soft: 0.95 },
      { L: [6, 20, 34, 48].map((i) => pt(i, -0.46)), w: 1.6, c: [158, 150, 144], a: 0.45, soft: 0.95 },
    ],
  });
  const lines = [0, 1].flatMap((k) => bars.map(([i, a, r]) => [[-0.92, -0.35, 0.3, 0.9].map((u) => pt(i + k * 1.1 + (1 - u * u) * 1.6 + rnd() * 0.3, clamp(u + (rnd() - 0.5) * 0.24 * (k + 1), -0.94, 0.94))), a * (k ? 0.5 : 1) * (0.5 + r * 0.5)]));
  return { R, lines };
};
// 毛の たば: その 場所の 色を 明るく・暗く して、先細りの 長い たばを 毛なみに そって かさねる
function tknLocks(R, n, seed, flow, { len = 9, w = 1, area = R.area, where = () => 1, light = 0.16, dark = 0.2 } = {}) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = area;
  const sets = new Map();
  for (let q = 0; q < n; q++) {
    const [x, y] = [mix(x0, x1, rnd()), mix(y0, y1, rnd())];
    const [r1, r2, r3] = [rnd(), rnd(), rnd()];
    const L = len * (0.5 + r1 * 0.9) * where(x, y);
    if (L < 1 || !R.deep(x, y)) continue;
    const a = flow(x, y) + (r2 - 0.5) * 0.44;
    if (!R.deep(x + Math.cos(a) * L, y + Math.sin(a) * L) || !R.at(x, y)) continue;
    const f = r3 > 0.5 ? 1 + light * (r3 - 0.4) * 1.7 : 1 - dark * (0.6 - r3) * 1.7;
    const tone = (v) => Math.min(255, Math.round((v * f) / 9) * 9);
    const key = tone(R.rgb[0]) * 65536 + tone(R.rgb[1]) * 256 + tone(R.rgb[2]);
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push([x, y, a, L, w * (0.5 + r2 * 0.9), (r1 - 0.5) * L * 0.34]);
  }
  return rgbKeys(sets);
}
const drawLocks = (ctx, sets, alpha) => { for (const [c, list] of sets) locks(ctx, list, `rgba(${c},${alpha})`); };
// ふちから たれる 毛: のどの ひげ・むな先・おなか・ももの うしろ。長さの ちがう たばを、ふちの 内がわから 生やす
// inn ＝ 色を 内がわから とる きょり（ほおの ふちは かげで 暗いので、明るい 毛を かぶせて くびへ とけこませる）
function tknHang(R, spots, seed, inn = 0) {
  const rnd = seeded(seed);
  const sets = new Map();
  for (const [ax, ay, bx, by, n, len, d, sag = 0] of spots) {
    for (let q = 0; q < n; q++) {
      const t = rnd();
      const [x, y] = [mix(ax, bx, t) + (rnd() - 0.5) * 2, mix(ay, by, t) + Math.sin(t * PI) * sag - 1.4 - rnd() * 4];
      if (!R.at(x - inn * rnd(), y - inn * 0.5)) continue;
      const f = 0.72 + rnd() * 0.46;
      const tone = (v) => Math.min(255, Math.round((v * f) / 9) * 9);
      const key = tone(R.rgb[0]) * 65536 + tone(R.rgb[1]) * 256 + tone(R.rgb[2]);
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push([x, y, d + (rnd() - 0.5) * 0.4, len * (0.3 + rnd() ** 1.7 * 0.95) * (0.7 + Math.sin(t * PI) * 0.4), 0.3 + rnd() ** 2 * 0.9, (rnd() - 0.5) * 1.8]);
    }
  }
  return rgbKeys(sets);
}
const TKN_EARR = [[-54, -73], [-49, -76], [-43, -75.6], [-38, -72.6], [-35.4, -68.4], [-37.4, -65.6], [-42.6, -65.4], [-48.6, -66.8], [-53, -69]];
const TKN_EARL = [[-75.6, -74.6], [-80.6, -77], [-85.8, -75.8], [-89.6, -72.4], [-88.6, -69.6], [-83.6, -69], [-78, -69.6]];
function tknEar(ctx, out, tip, seed, far) {
  const [a, b] = [out[0], out[tip]];
  shape(ctx, out, lgrad(ctx, a[0], a[1], b[0], b[1], far ? ['#8a6a46', '#5a4a40', '#39302c'] : ['#c39a62', '#8b745e', '#4c423d']));
  const c = out.reduce((s, p) => [s[0] + p[0] / out.length, s[1] + p[1] / out.length], [0, 0]);
  shape(ctx, out.map(([x, y]) => [c[0] + (x - c[0]) * 0.72, c[1] + 0.5 + (y - c[1]) * 0.6]), far ? '#2c2422' : lgrad(ctx, a[0], a[1], b[0], b[1], ['#5d4636', '#43352f', '#2e2725']));
  const rnd = seeded(seed);
  const P = dense(out, 10);
  const right = b[0] > a[0] ? 1 : -1;
  const fur = (n, t0, t1, len, w, d) => Array.from({ length: n }, () => { const [x, y] = P[Math.floor((t0 + rnd() * (t1 - t0)) * P.length)]; return [mix(x, c[0], 0.08), mix(y, c[1], 0.1), (right > 0 ? d : PI - d) + (rnd() - 0.5) * 0.8, len * (0.5 + rnd() * 0.7), w * (0.6 + rnd() * 0.7), (rnd() - 0.5) * 1.2]; });
  locks(ctx, fur(36, 0.02, 0.5, 4.4, 0.5, 0.9), far ? 'rgba(150,120,86,0.7)' : 'rgba(226,196,150,0.8)');
  locks(ctx, fur(40, 0.3, 0.95, 3.4, 0.6, 0.3), far ? 'rgba(66,54,48,0.9)' : 'rgba(92,76,64,0.9)');
  locks(ctx, fur(20, 0.5, 0.95, 3.6, 0.4, 0.2), 'rgba(206,176,134,0.6)');
}
function tknLook(ctx, skull) {
  within(ctx, TKN_FACE, () => {
    drawLocks(ctx, once('tknFaceLocks', () => tknLocks(skull, 900, 2572, TKN_FACEFLOW, { len: 4.4, w: 0.5, light: 0.2, dark: 0.24, where: (x, y) => (x < -74 && y > -60 ? 0.4 : x > -68 && y > -58 ? 1.4 : 0.8) })), 0.5);
    drawHairs(ctx, once('tknFaceHair', () => hairs(skull, 2600, 2571, TKN_FACEFLOW, { len: 2.2, light: 0.28, dark: 0.34, where: (x, y) => (y > -43 && x < -83 ? 0 : 1) })), 0.17, 0.55);
    // はだかの はなさき: しめった くろい ひふ（つるつるに しない）
    const pad = [[-96.2, -38], [-95, -43], [-90, -45.4], [-83.4, -44.4], [-79.6, -41.4], [-79, -37.4], [-81.4, -34.6], [-86.4, -33.4], [-92, -33], [-95.6, -34.4]];
    shape(ctx, pad, lgrad(ctx, -88, -45, -85, -33, ['rgba(70,64,66,0)', 'rgba(62,56,58,0.5)', 'rgba(38,34,36,0.7)', 'rgba(34,30,32,0.15)']));
    within(ctx, pad, () => {
      const rnd = seeded(2573);
      for (let q = 0; q < 110; q++) disc(ctx, -95 + rnd() * 17, -45 + rnd() * 12, 0.14 + rnd() * 0.14, rnd() < 0.5 ? 'rgba(230,234,242,0.14)' : 'rgba(0,0,0,0.24)');
    });
    shape(ctx, [[-87, -35.4], [-87.2, -37.8], [-85.6, -40.2], [-82.8, -41.2], [-80.8, -39.8], [-81.2, -38], [-83.4, -36.8], [-85.2, -35]], '#080607', 'rgba(140,130,132,0.24)', 0.4); // 手前の 大きな はなの あな
    shape(ctx, [[-95, -37.4], [-95, -39.8], [-93.8, -41.4], [-92.4, -40.2], [-92, -37.8], [-92.8, -36.2], [-94.2, -35.8]], '#080607', 'rgba(140,130,132,0.2)', 0.4);
    stroke(ctx, [[-89.4, -39], [-89.8, -35.6], [-90, -31.4]], 'rgba(12,9,10,0.6)', 0.5);
    // 口は みじかく、手前の はしが ほんの すこし 上がる（下げると ふきげんな 人の 顔に 見える）
    stroke(ctx, [[-94.8, -31.4], [-92.2, -30.9], [-90, -30.2], [-86, -29.8], [-82, -30.2], [-79.4, -31.4]], 'rgba(14,10,10,0.8)', 0.55);
    roundEye(ctx, -61.2, -68.4, 1.75, { rim: '#1a110d', halo: '66,42,26', glow: 'rgba(236,206,160,0.3)' });
    roundEye(ctx, -77, -69.8, 1.5, { sx: 0.66, rim: '#1a110d', halo: '66,42,26', glow: 'rgba(236,206,160,0.3)' });
  });
}
// 岩: ひくい 平らな 1まい。うえの 面は 明るく、よこの 面は われめで かげ。角ばらせて、いたや スケートボードに 見せない
function tknRock(ctx) {
  const P = [[-72, 68, 1], [-66, 64.6, 1], [-54, 63.8], [-42, 65, 1], [-24, 65], [-8, 66.4, 1], [6, 67.2, 1], [12, 71, 1], [20, 73.4, 1], [24, 76.4, 1], [10, 77.4], [-20, 77.8], [-54, 77], [-70, 75.8, 1], [-75, 72.6, 1]];
  shape(ctx, P, lgrad(ctx, 0, 61, 0, 79, ['#c9c2b6', '#b2aba0', '#8d867c', '#6c665e']));
  within(ctx, P, () => {
    const face = (L, a, b) => shape(ctx, L, lgrad(ctx, 0, 68, 0, 79, [a, b]));
    face([[-80, 71, 1], [-60, 70.4, 1], [-57, 80, 1], [-82, 80, 1]], 'rgba(94,86,78,0.5)', 'rgba(62,55,50,0.6)');
    face([[-60, 70.4, 1], [-34, 71.6, 1], [-31, 80, 1], [-57, 80, 1]], 'rgba(76,69,63,0.55)', 'rgba(54,48,44,0.7)');
    face([[-34, 71.6, 1], [-2, 71, 1], [3, 80, 1], [-31, 80, 1]], 'rgba(92,84,77,0.5)', 'rgba(58,52,47,0.65)');
    face([[-2, 71, 1], [14, 70, 1], [33, 75, 1], [33, 80, 1], [3, 80, 1]], 'rgba(72,65,59,0.55)', 'rgba(52,46,42,0.7)');
    const rnd = seeded(2581);
    for (let q = 0; q < 46; q++) { const [x, y] = [-78 + rnd() * 106, 63 + rnd() * 15]; const d = (rnd() - 0.45) * 3; stroke(ctx, [[x, y], [x + 1 + rnd() * 2, y + d * 0.6], [x + 3 + rnd() * 5, y + d]], rnd() < 0.55 ? 'rgba(40,34,30,0.34)' : 'rgba(236,230,218,0.3)', 0.22 + rnd() * 0.3, false); }
    for (let q = 0; q < 220; q++) disc(ctx, -78 + rnd() * 108, 62 + rnd() * 17, 0.12 + rnd() * 0.3, rnd() < 0.5 ? 'rgba(30,26,22,0.28)' : 'rgba(240,234,222,0.35)');
    for (const [x, y, r] of [[-53, 65.6, 12], [-4, 69, 13]]) { ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(36,30,26,0.55)', 'rgba(36,30,26,0)']); ctx.fillRect(x - r, y - 4, r * 2, 9); }
  });
}
const TKN_HOOF = { near: { tone: ['#93877a', '#5f554c', '#302925'], edge: '#1b1513', m: 0.5, dew: '#2c2521', fur: 'rgba(92,80,72,0.85)' }, far: { tone: ['#6a5f55', '#443b35', '#241e1b'], edge: '#151010', m: 0.5, shine: 0.09, dew: '#221c19', fur: 'rgba(74,64,58,0.85)' } };
export const takin = {
  group: 'bovid', level: 3, similar: ['muskOx', 'bison', 'yak'],
  box: [-104, -101, 97, 82],
  draw(ctx) {
    const body = once('tkn', TKN_COAT);
    const legs = once('tknLegs', TKN_LEGS2);
    const skull = once('tknSkull', TKN_SKULL);
    const hornR = once('tknHR', () => tknHorn(TKN_SPINER, TKN_HORNW, 2511));
    const hornL = once('tknHL', () => tknHorn(TKN_SPINEL, TKN_HORNW.map((w) => w * 0.94), 2531));
    shape(ctx, ell(6, 77.6, 92, 3, 40), 'rgba(70,58,44,0.14)');
    tknRock(ctx);
    paintRelief(ctx, legs);
    drawLocks(ctx, once('tknFarLocks', () => tknLocks(legs, 420, 2542, () => 1.6, { len: 7, w: 0.8, light: 0.3, dark: 0.3 })), 0.5);
    cloven(ctx, -60.4, -48.8, 58.6, 65.8, TKN_HOOF.far);
    cloven(ctx, 47.2, 58.4, 66.8, 73.4, TKN_HOOF.far);
    paintRelief(ctx, body);
    drawLocks(ctx, once('tknLocks', () => tknLocks(body, 1500, 2541, TKN_FLOW, { len: 10, w: 1, where: (x, y) => (y > 30 ? 0.6 : x < -26 ? 1.25 : 1) })), 0.5);
    drawHairs(ctx, once('tknHair', () => hairs(body, 3700, 2543, TKN_FLOW, { len: 5, light: 0.24, dark: 0.3 })), 0.22, 0.55);
    cloven(ctx, -12.2, -0.2, 61.8, 69.4, TKN_HOOF.near);
    cloven(ctx, 70.2, 82.2, 71, 78.8, TKN_HOOF.near);
    drawLocks(ctx, once('tknHang', () => tknHang(body, [[2, 23, 27, 18.6, 150, 4.4, 1.3, 0], [27, 18.6, 54, 21, 160, 4.4, 1.35, -2], [-47, 14, -20, 26, 190, 4.6, 1.5, 3], [81, -24, 85, 2, 130, 8, 1.5], [83, -2, 87, 4, 60, 8, 1.55], [-64, -22, -48, 13, 110, 5, 1.6], [82.6, -10, 81.8, 24, 120, 5, 1.52], [-19, 27, -15, 37, 44, 3, 1.6], [3.4, 24, 1.8, 36, 44, 3, 1.55], [56, 24, 67, 42, 80, 4.6, 1.66]], 2551)), 0.9);
    drawHairs(ctx, once('tknFringe', () => fringe(body, 700, 2552, TKN_FLOW, { len: 2.8, out: 0.2, keep: (x, y) => (y > 62 ? 0 : y > 40 || (x > 78 && y > 8) ? 0.35 : 1) })), 0.3, 0.85);
    tknEar(ctx, TKN_EARL, 3, 2561, true);
    tknEar(ctx, TKN_EARR, 4, 2562, false);
    paintRelief(ctx, skull);
    tknLook(ctx, skull);
    // ほおから のどへ たれる 長い 毛（顔と くびの さかいを かくす。きゅうに 毛が 長く なると 着ぐるみに 見える）
    drawLocks(ctx, once('tknBeard', () => tknHang(skull, [[-79, -23.6, -69, -34.4, 110, 8, 1.5, 0], [-71, -33, -58, -51, 240, 9, 1.3, 0], [-60, -47, -54.4, -69, 190, 7, 1.1, 0]], 2553, 8)), 0.72);
    for (const H of [hornL, hornR]) {
      paintRelief(ctx, H.R);
      for (const [L, a] of H.lines) { stroke(ctx, L, `rgba(20,16,15,${0.1 + a * 0.5})`, 0.24 + a * 0.24); stroke(ctx, L.map(([x, y]) => [x + 0.4, y + 0.3]), `rgba(220,210,198,${a * 0.34})`, 0.28); }
    }
    // つのの あいだと 根もとの 毛
    const top = once('tknTop', () => { const rnd = seeded(2575); return Array.from({ length: 180 }, () => { const t = rnd(); return [mix(-73, -54, t), -81.8 - Math.max(0, 1 - Math.abs(t - 0.5) * 6) * rnd() * 5 + Math.abs(t - 0.5) * 4 + rnd() * 5, 1.9 - (t - 0.4) * 1.2 + (rnd() - 0.5) * 0.7, 3 + rnd() * 3.6, 0.45 + rnd() * 0.35, (rnd() - 0.5) * 1.6]; }); });
    locks(ctx, top.slice(0, 95), 'rgba(178,132,76,0.8)');
    locks(ctx, top.slice(95), 'rgba(238,206,152,0.6)');
  },
};

export const SPECIES = { waterBuffalo, takin };
export const MARK_POINTS = {
  waterBuffalo: [[-104, -62, -1], [46, -14, 1], [-79, -28, -1], [-5, 58, 1]],
  takin: [[-88, -56, -1], [-34, -85, 1], [34, -20, 1], [-7, 44, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
