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
// 2つに われた ひづめを ななめ前から 見た ところ。m ＝ すきまの 位置、lean ＝ つま先の むき（−1 左 … 1 右）、open ＝ 左右の ひらき
function cloven(ctx, x0, x1, y0, y1, { tone, edge, m = 0.5, lean = -0.3, open = 0.16, dew = false, shine = 0.3, fur = null }) {
  const w = x1 - x0;
  const X = (t) => x0 + w * t;
  const h = y1 - y0;
  const k = lean * 0.14;
  // けづめ: あしの うしろがわに 小さく 1つ 見える（前に ならべると くつの ひもに 見えた）
  if (dew) shape(ctx, [[X(0.84), y0 - 4], [X(0.96), y0 - 3.9], [X(1.05), y0 - 2], [X(1.03), y0 - 0.7], [X(0.93), y0 - 1.1]], tone[1]);
  const toe = (a, b, out, y) => shape(ctx, [[X(a + 0.02), y0 - 0.6], [X(b - 0.02), y0 - 0.6], [X(b + (out > 0 ? open * 0.75 : 0.0) + k * 0.6), y0 + h * 0.55], [X(b + (out > 0 ? open : -0.05) + k), y - h * 0.1], [X(mix(a, b, 0.6) + k + out * 0.06), y], [X(a + (out < 0 ? -open * 0.9 : 0.06) + k), y - h * 0.04], [X(a + (out < 0 ? -open : 0.05) + k), y - h * 0.24], [X(a + (out < 0 ? -open * 0.5 : 0.01) + k * 0.5), y0 + h * 0.4]], lgrad(ctx, X(a), y0, X(b), y1, tone), edge, 0.3);
  toe(m, 1, 1, y1 - h * 0.04);
  toe(0, m, -1, y1);
  stroke(ctx, [[X(m), y0 - 0.4], [X(m + k * 0.5), y0 + h * 0.5], [X(m + k - 0.01), y1 - h * 0.1]], edge, w * 0.035);
  for (const [a, b] of [[0.03, -open * 0.62], [m + 0.1, m + 0.1]]) stroke(ctx, [[X(a + 0.1), y0 + h * 0.12], [X(b + 0.1 + k), y1 - h * 0.34]], `rgba(240,230,214,${shine})`, w * 0.05);
  for (const q of [0.34, 0.56, 0.76]) for (const [a, b] of [[0.03 - open * q * 0.9, m - 0.05], [m + 0.05, 0.97 + open * q * 0.8]]) stroke(ctx, [[X(a + k * q), y0 + h * q], [X((a + b) / 2 + k * q), y0 + h * (q + 0.07)], [X(b + k * q), y0 + h * q]], 'rgba(14,10,10,0.22)', 0.22); // のびた しるしの 横すじ
  // ひづめの 上の ふちに 毛を かぶせる（ブーツを はいた ように しない）
  if (fur) { const rnd = seeded(Math.round(x0 * 7 + 900)); locks(ctx, Array.from({ length: 52 }, () => { const t = 0.1 + rnd() * 0.8; return [X(t), y0 - 6.4 + rnd() * 4.4, PI / 2 + (t - 0.5) * -0.5 + (rnd() - 0.5) * 0.4, 3.4 + rnd() * 2.8, 0.7 + rnd() * 0.6, (rnd() - 0.5) * 0.8]; }), fur); }
}

// ---------- スイギュウ（沼地の アジアスイギュウ） ----------
// 写真で はかった 比（かたの 高さ 1。→ の あとが 絵）: どうの 深さ 0.69 → 0.67、どうの 長さ 1.18 → 1.05（ななめ前なので みじかく 見える）、おなかから 下の あし 0.31 → 0.33、あたま 0.37〜0.46 → 0.42、
//   つのの はば 0.63〜0.75 → 0.8（あたまの 長さの 2ばい。つのを ひらいて 見せる むきなので ひろめ）、つのの 根もと 0.1、みみ 0.19、目の はば＝あたまの 長さの 0.5。
// つのが この 動物の しるし: ひたいの よこから まっすぐ 出て、うしろへ そり、先が 上へ。平らな 面に よこの しわ。アフリカスイギュウの ボス（ひたいの 板）は ない。
//   左右の 弓を どちらも 見せる ため、あたまを あげて こちらへ むけ、つのの 先を せなかより 上に 出す。
// せなかは かたで 高く、こしの ほねが かどばって、しりは ななめに 下がる（平らに すると ふつうの ウシに 見える）。
const WBF_BODY = [
  // くび → かた → せなか → こしの ほね → しり
  [-42, -52], [-29, -53.4], [-16, -56.4], [-4, -60.6], [8, -64], [20, -63.8], [32, -59.8], [43, -57.2], [52, -58.6], [60, -57.4], [69, -51.6], [77, -44.4], [83.4, -35],
  [87, -21], [87.4, -6], [85.6, 7], [84, 17],
  // 手前の うしろあし（うしろ）→ とび節 → ひづめ
  [85.4, 24.6], [88.8, 31.4], [87.6, 38.4], [84, 46.4], [82.4, 54.6], [83, 61], [85, 66], [85, 70, 1], [70.4, 70, 1],
  [71.4, 63.6], [71.6, 55], [71.4, 46], [69.6, 37.6], [65, 28.6], [58, 19.6], [51.4, 15],
  // おなか（ふかく たれる）→ 手前の まえあし
  [43, 20.6], [32, 26.8], [19, 30.2], [10.4, 30.4], [6.6, 32.6], [4.4, 37.6], [3.8, 42], [4, 47.4], [2.2, 53.4], [0.8, 59.4], [1.8, 64.6], [2.8, 70, 1], [-12, 70, 1],
  [-10.8, 64.6], [-9.8, 58.8], [-10.8, 52.6], [-12.6, 47], [-12, 41.4], [-14, 35], [-18.6, 30.6],
  // むな先 → のど
  [-26, 31.6], [-35.6, 29.6], [-44.6, 23.4], [-52, 13], [-57, 0], [-58.6, -14], [-56, -28], [-49, -42],
];
const WBF_FORE2 = [[-50, -4, 1], [-52, 10], [-52.4, 21], [-55.6, 31], [-58.2, 38.4], [-58.6, 44.4], [-60.4, 51], [-62.4, 57], [-63.6, 62.4], [-65.8, 69, 1], [-51.2, 69, 1], [-50.6, 62.4], [-49.6, 56], [-47.4, 49.6], [-45, 43.6], [-43.4, 37], [-37, 28], [-30, 18], [-27, -4, 1]];
const WBF_HIND2 = [[36, -4, 1], [40, 12], [46, 22], [51.4, 30], [52.6, 37], [50.4, 44.6], [49, 52], [48.6, 58], [47.2, 62], [46.4, 66, 1], [60, 66, 1], [60.4, 59.6], [61.8, 51], [64.6, 42.4], [68.6, 34], [70, 26], [72, 12], [74, -4, 1]];
const WBF_TAIL = snake([[72, -46], [82, -41], [90, -30], [94.6, -14], [96.4, 2], [96.6, 14]], [4, 7.4, 5.8, 4.4, 3.6, 3], 28).outline;
const WBF_COAT = () => relief({
  base: WBF_BODY,
  step: 1.75,
  row: 1.1,
  tol: 3,
  color: [109, 107, 107],
  cool: [0.88, 0.9, 1],
  warm: [1.05, 1.01, 0.95],
  contrast: 0.86,
  ao: 0.085,
  over: [
    { pts: [[-14, -52], [0, -60], [14, -60], [24, -46], [27, -26], [22, -6], [14, 14], [6.6, 32], [-10, 34], [-16, 20], [-25, 6], [-27, -16], [-23, -38]], root: [0, 46, 0, 6], rise: 0.6, k2: 0.3 }, // かた
    { pts: [[56, -50], [68, -52], [78, -43], [85, -28], [86.4, -8], [83.4, 10], [84, 26], [74, 32], [66, 20], [54, 8], [49, -12], [50, -34]], root: [78, 36, 72, 4], rise: 1.4, k2: 0.34 }, // こし・もも
    { pts: WBF_TAIL, root: [78, -45, 91, -26], lift: 6, out: 1, k: 1.5 },
  ],
  relief: [
    { e: [14, -60, 15, 4, 0.05], h: 2.4 }, { e: [6, -36, 11, 19, 0.16], h: 3.2 }, { e: [-12, 2, 11, 14], h: 3.6 }, // かたの ほね・かたさき
    { L: [[12, -58], [6, -40], [-4, -18], [-14, -2]], w: 4, h: 1.5 }, // かたの ほねの すじ
    { e: [34, 8, 22, 19], h: 6 }, { e: [34, -28, 18, 18], h: 2 }, // ふくらんだ おなか・あばら
    { e: [53, -52, 6.4, 4.4, 0.5], h: 4.4 }, { e: [78, -35, 5, 5.4], h: 2.8 }, { L: [[54, -52], [64, -45], [77, -36]], w: 5, h: 1.2 }, // こしの ほね・ざこつ
    { e: [43, -43, 6.4, 8.6, 0.3], h: -3.8 }, { e: [63, -36, 7, 6, 0.6], h: -1.6 }, // こしの 前の くぼみ
    { e: [68, -8, 12, 17, 0.1], h: 3 }, { e: [60, 14, 6, 7], h: 1.6 }, // もも・ひざ
    { L: [[50, 12], [46, -4], [48, -22], [54, -36]], w: 5, h: 2.6, groove: true },
    { L: [[23, -50], [27, -30], [23, -8], [14, 12]], w: 8, h: 1.7, groove: true },
    ...[[[-19, -54], [-16, -38], [-20, -18]], [[-27, -52], [-24, -36], [-28, -14]], [[-11, -56], [-9, -42], [-12, -26]], [[-34, -42], [-31, -26], [-35, -6]]].map((L, i) => ({ L, w: 2.1, h: 1.5 - i * 0.12, groove: true })), // くびの たての しわ
    { L: [[-44, -2], [-34, 4], [-24, 3]], w: 2.2, h: 1, groove: true }, { e: [-38, 15, 12, 12, 0.3], h: 4 }, { L: [[-16, 31], [-22, 20], [-23, 6]], w: 3.4, h: 2.4, groove: true }, // むな先
    ...[30, 36.6, 43].map((x, i) => ({ L: [[x - 3, -42], [x, -26], [x - 2, -8]], w: 2.6, h: 0.7 - i * 0.05, groove: true })), // うすく 見える あばら
    { e: [-4, 43.6, 6.6, 5], h: 2.6 }, { e: [84, 33, 4.6, 5], h: 2.2 }, { e: [-4.6, 65.6, 6, 2.6], h: 1.6 }, { e: [77.6, 65.4, 6, 2.6], h: 1.6 }, // ひざ・とび節・けづめの ふし
    { L: [[1.4, 48], [-1, 56], [-1, 62]], w: 1.4, h: 0.9, groove: true }, { L: [[-8, 49], [-7, 56], [-7.6, 62]], w: 1.4, h: 0.7, groove: true },
    { L: [[83, 37], [79.8, 47], [79, 60]], w: 1.6, h: 1.1, groove: true }, { L: [[74, 28], [79.6, 20], [82, 8]], w: 2.4, h: 0.9, groove: true },
    { L: [[7, 27], [0, 20], [-3, 10]], w: 3, h: 1.1, groove: true },
  ],
  paint: [
    { L: [[-14, -55], [14, -62], [46, -57], [70, -50], [84, -34]], w: 9, c: [150, 146, 142], a: 0.6, soft: 0.95 }, // せなかは 日が あたって 明るい はいいろ
    { e: [36, -22, 22, 15], c: [134, 130, 127], a: 0.5, soft: 0.95 }, { e: [72, -28, 12, 14], c: [141, 136, 132], a: 0.5, soft: 0.95 }, { e: [4, -32, 10, 17], c: [132, 128, 125], a: 0.5, soft: 0.95 },
    { e: [30, 24, 24, 7, -0.1], c: [74, 66, 64], a: 0.6, soft: 0.95 }, { e: [-36, 22, 16, 11, 0.3], c: [74, 68, 67], a: 0.5, soft: 0.95 },
    // のどと むねの しろっぽい おび（沼地の スイギュウの しるし。毛が うすい だけなので、ふちは ぼかす）
    { L: [[-60, -3], [-50, 3.4], [-40, 4.6], [-31, 0], [-26, -8]], w: 2.6, c: [186, 176, 162], a: 0.75, soft: 0.9 },
    { L: [[-55, 13], [-45, 19.6], [-34, 21], [-25, 16]], w: 2.2, c: [172, 162, 148], a: 0.55, soft: 0.95 },
    // あしは ひざから 下が しろっぽい
    { L: [[-3.6, 46], [-4.4, 58], [-4.6, 70]], w: 9, c: [158, 147, 132], a: 0.72, soft: 0.8 }, { L: [[82, 40], [77.6, 52], [77.6, 70]], w: 9, c: [156, 145, 130], a: 0.72, soft: 0.8 },
    { e: [-4, 43, 6, 4.4], c: [92, 82, 74], a: 0.5, soft: 0.9 },
    { e: [30, 25, 9, 3, -0.3], c: [150, 130, 104], a: 0.5, soft: 0.6 }, { e: [14, 27, 6, 2.6, 0.1], c: [146, 126, 100], a: 0.5, soft: 0.6 }, { e: [44, 15, 5, 2.2, -0.6], c: [146, 126, 100], a: 0.4, soft: 0.7 }, { e: [-31, 27, 9, 2.6, 0.2], c: [142, 122, 98], a: 0.45, soft: 0.7 },
    // かわいた どろ（あしの 下・おなか。ふちは でこぼこ、上から とびちった しみ）
    { e: [0.4, 62, 6, 6.6], c: [126, 104, 78], a: 0.9, soft: 0.7 }, { e: [-8.4, 65, 4.4, 5], c: [134, 110, 82], a: 0.9, soft: 0.7 }, { e: [81, 62, 5.6, 7], c: [126, 104, 78], a: 0.9, soft: 0.7 }, { e: [74.4, 58, 3.6, 7], c: [134, 112, 84], a: 0.5, soft: 0.8 },
    { e: [25, 21, 13, 4, -0.25], c: [136, 114, 88], a: 0.55, soft: 0.85 }, { e: [37, 12, 6, 3.6, -0.5], c: [140, 118, 92], a: 0.4, soft: 0.9 }, { e: [10, 20, 5, 4], c: [132, 110, 86], a: 0.4, soft: 0.9 }, { e: [70, 24, 5, 7, -0.4], c: [134, 113, 88], a: 0.4, soft: 0.9 },
    { e: [-5, 34, 4, 6, 0.2], c: [130, 110, 86], a: 0.35, soft: 0.9 },
    // あたま・みみの 下の かげ（あたまが 前に 出て 見える）
    { L: [[-32, -50], [-34, -38], [-42, -24], [-50, -13]], w: 6, c: [50, 45, 46], a: 0.72, soft: 0.95 }, { L: [[-32, -40], [-20, -32], [-8, -30]], w: 3.4, c: [56, 50, 50], a: 0.55, soft: 0.95 },
    { L: [[-32, -48], [-16, -48], [0, -52]], w: 3.4, c: [58, 52, 52], a: 0.5, soft: 0.95 },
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
  cool: [0.88, 0.9, 1],
  relief: [
    { e: [-51.4, 40.6, 6, 5], h: 2.4 }, { L: [[-49.4, 46], [-53.4, 55], [-55.4, 64]], w: 1.4, h: 0.9, groove: true }, { e: [-57, 64.6, 6, 2.4], h: 1.4 }, { L: [[-44, 30], [-45, 20], [-42, 8]], w: 3, h: 1, groove: true },
    { e: [65.6, 35, 4.6, 5], h: 2 }, { L: [[62, 42], [57.4, 52], [55.6, 62]], w: 1.6, h: 1, groove: true }, { e: [53.4, 61.6, 6, 2.4], h: 1.4 },
  ],
  paint: [
    { L: [[-52, 45], [-55, 56], [-58, 68]], w: 9, c: [146, 135, 120], a: 0.65, soft: 0.8 }, { L: [[60, 42], [55, 54], [53.6, 66]], w: 9, c: [136, 126, 112], a: 0.6, soft: 0.8 },
    { e: [-55, 62, 6, 6], c: [122, 100, 76], a: 0.6, soft: 0.8 }, { e: [55, 58, 6, 6], c: [112, 93, 72], a: 0.6, soft: 0.8 },
    { L: [[-54, 6], [-40, 16], [-28, 22]], w: 11, c: [46, 41, 42], a: 0.72, soft: 0.95 }, { L: [[38, 8], [54, 20], [70, 26]], w: 11, c: [44, 39, 40], a: 0.78, soft: 0.95 },
  ],
});
// 顔: ひたいは 平らで、はなすじは まっすぐ、はなづらが 四角く 広い。あごを すこし 上げる
const WBF_FACE = [
  [-66, -59], [-69.8, -52.6], [-71, -47], [-69.6, -40.6], [-69.8, -34], [-72, -27.4], [-73.8, -21], [-73, -15.6], [-69, -12], [-62.4, -10.6], [-55, -11.2], [-49, -13.8], [-46, -19],
  [-43.4, -26], [-38.6, -33.6], [-34.6, -41], [-33.6, -48], [-35.2, -56.4], [-39.2, -63.4], [-46.4, -67.8], [-54.6, -68.6], [-61.6, -65.8],
];
const WBF_SKULL = () => relief({
  base: WBF_FACE,
  step: 1,
  row: 0.8,
  tol: 3.4,
  color: [103, 100, 99],
  contrast: 0.8,
  ao: 0.13,
  cool: [0.88, 0.9, 1],
  warm: [1.05, 1.01, 0.95],
  relief: [
    { e: [-52.6, -56, 11, 8], h: 1.8 }, { e: [-57.6, -38, 6.4, 14, 0.14], h: 3.4 }, // ひたい・はなすじ
    { e: [-60, -21.6, 11, 8.4], h: 4.2 }, // はなづら
    { e: [-69, -50, 3.6, 2.6, 0.5], h: 3 }, { e: [-39.6, -51.4, 6, 2.8, -0.35], h: 3.8 }, // まゆ
    { e: [-67.4, -45.6, 3, 2.6], h: -1.5 }, { e: [-39.6, -46.4, 4, 3], h: -1.7 }, // 目の くぼみ
    { e: [-40, -36, 4.6, 9, 0.35], h: 2.2 }, { e: [-48, -27, 4, 6, 0.4], h: -1.2 }, // ほお
    { L: [[-45.6, -43], [-49.6, -34], [-52.4, -27]], w: 2, h: 1.3, groove: true }, { L: [[-65.6, -42], [-66, -34], [-67.4, -28]], w: 1.6, h: 1, groove: true },
    { L: [[-72.4, -16.6], [-68, -16.4], [-61, -15.7], [-54, -15.1], [-48, -14.2]], w: 0.9, h: 1.3, groove: true }, // 口
  ],
  paint: [
    { L: [[-54, -60], [-56.4, -44], [-60, -30]], w: [9, 5.4, 5.4], c: [78, 73, 73], a: 0.7, soft: 0.85 }, // はなすじは くらい
    { e: [-41, -38, 6, 9, 0.35], c: [138, 129, 120], a: 0.55, soft: 0.9 }, { e: [-67.6, -37, 2.8, 7], c: [134, 126, 118], a: 0.5, soft: 0.9 }, // ほおは 明るい
    { e: [-39.6, -47, 6, 5], c: [142, 131, 120], a: 0.5, soft: 0.9 }, { e: [-68, -46, 3.6, 4.6], c: [140, 130, 120], a: 0.5, soft: 0.9 }, // 目の まわり
    { e: [-60, -20, 13, 6.4], c: [60, 56, 58], a: 0.85, soft: 0.5 }, // はなづらの くろい ひふ
    { L: [[-71, -13.6], [-62, -12], [-51, -14.6]], w: 2, c: [128, 116, 108], a: 0.6, soft: 0.8 }, // 下くちびる
    { L: [[-40, -60], [-34, -52]], w: 3, c: [62, 56, 56], a: 0.6, soft: 0.95 },
  ],
});
// つの: 断面は 三角。前の 広い 面に よこの しわが ならび、下の 面は くらい。根もとは ひたいの よこから 出る（まんなかで くっつかない）
const WBF_SPINER = [[-52, -60.6], [-38, -58.4], [-23, -56.8], [-10.6, -60.2], [-0.8, -69.6], [4.4, -83], [4.4, -95], [0.4, -106]];
const WBF_SPINEL = [[-54, -60.6], [-69, -57.4], [-81.6, -56.8], [-92.4, -62.6], [-99.2, -73.4], [-101.2, -86.6], [-98.4, -98], [-92.6, -106.6]];
const WBF_HORNW = [13, 13.6, 12.8, 11.8, 10.4, 8.4, 5.4, 0.8];
const wbfHorn = (spine, wide, seed) => {
  const rnd = seeded(seed);
  const turn = spine[1][0] > spine[0][0] ? 1 : -1; // 先へ むかって 上の ふちが どちらがわか
  const at = along(spine);
  const W = (i) => { const t = (clamp(i, 0, 59) / 59) * (wide.length - 1); const q = Math.min(wide.length - 2, Math.floor(t)); return mix(wide[q], wide[q + 1], t - q); };
  const pt = (i, u) => at(i, u * turn * W(i) * 0.5).slice(0, 2); // u: −1 ＝ 上（うち）の ふち … 1 ＝ 下（そと）の ふち
  const bars = [];
  for (let i = 11; i < 47; i += 1.2 + rnd() * 1.3) bars.push([i, 1 - (i - 7) / 52, rnd()]);
  const pts = snake(spine, wide, 44).outline;
  const R = relief({
    base: pts.slice(0, -1),
    step: 1,
    row: 0.8,
    k: 0.9,
    color: [150, 144, 137],
    contrast: 0.9,
    tol: 4,
    ao: 0.17,
    warm: [1.04, 1.01, 0.95],
    cool: [0.84, 0.87, 0.98],
    relief: [
      { L: [4, 12, 20, 28, 36, 44, 52].map((i) => pt(i, 0.34)), w: 3, h: 1.7, side: -turn, step: 0.9, open: true }, // 三角の かど
      ...bars.map(([i, a, r]) => ({ L: [-0.86, -0.3, 0.2, 0.5].map((u) => pt(i + (u + 0.86) * (1.4 + r), u)), w: 0.8, h: 0.5 + a * (0.5 + r * 0.5), groove: true, open: true })),
    ],
    paint: [
      { L: [2, 14, 28, 42, 56].map((i) => pt(i, 0.86)), w: 2.6, c: [92, 86, 83], a: 0.7, soft: 0.95 },
      { L: [4, 18, 32, 44].map((i) => pt(i, -0.5)), w: 2.4, c: [184, 177, 166], a: 0.5, soft: 0.95 },
      { L: [44, 50, 55, 59].map((i) => pt(i, 0)), w: 5, c: [66, 60, 59], a: 0.85, soft: 0.95 },
      { L: [0, 3, 5].map((i) => pt(i, 0)), w: 6, c: [96, 86, 78], a: 0.6, soft: 0.9 },
      ...Array.from({ length: 20 }, () => { const [x, y] = pt(rnd() * 44, rnd() * 1.6 - 0.9); return { e: [x, y, 0.8 + rnd() * 2, 0.5 + rnd() * 1.1, rnd() * 3], c: rnd() < 0.5 ? [112, 100, 88] : [196, 188, 174], a: 0.2 + rnd() * 0.25, soft: 0.9 }; }),
    ],
  });
  // しわの 細い 線: ふちの ほうへ ゆるく まがる。長さ・いち・こさを ばらばらに して、ものさしの めもりに 見せない
  const lines = [0, 1, 2].flatMap((k) => bars.map(([i, a, r]) => {
    const [u0, u1, q] = [-0.94 + rnd() * (k ? 1 : 0.3), 0.1 + rnd() * 0.36, i + (k ? rnd() * 1.6 : 0)];
    return [[0, 0.35, 0.7, 1].map((t) => pt(q + Math.sin(t * PI * 0.6) * (1.3 + r) + rnd() * 0.3, mix(u0, Math.max(u1, u0 + 0.25), t))), (k ? 0.45 : 1) * a * (0.5 + rnd() * 0.5)];
  }));
  return { R, lines };
};
function wbfHornDraw(ctx, H) {
  paintRelief(ctx, H.R);
  for (const [L, a] of H.lines) {
    stroke(ctx, L, `rgba(52,45,42,${0.1 + a * 0.4})`, 0.2 + a * 0.16);
    stroke(ctx, L.map(([x, y]) => [x + 0.45, y + 0.2]), `rgba(236,230,216,${0.06 + a * 0.24})`, 0.26);
  }
}
// みみ: つのの 下から よこへ たれる 大きな 葉の かたち。うちがわは うすもも色で、白っぽい 毛が 外へ ふさふさ
const WBF_EARR = [[-36.6, -47.4], [-28, -49.4], [-18.4, -47.6], [-10, -42.6], [-5.6, -36.8], [-8.6, -34.4], [-16, -33.8], [-24, -34.2], [-31, -36.6], [-36, -40.4]];
const WBF_EARL = [[-69, -48], [-76.4, -49.2], [-84.4, -46.6], [-91.6, -41.4], [-95, -36], [-91.8, -34], [-85, -34], [-78, -35.4], [-72, -38.6], [-69, -42]];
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
  const [lit, mid] = dark ? ['rgba(178,164,150,0.75)', 'rgba(120,104,94,0.8)'] : ['rgba(222,210,194,0.85)', 'rgba(150,130,118,0.8)'];
  locks(ctx, fur(46, 0.03, 0.34, 8.5, 0.55, 0.95), mid);
  locks(ctx, fur(52, 0.03, 0.34, 8, 0.45, 0.85), lit);
  locks(ctx, fur(34, 0.5, 0.94, 5, 0.6, 0.35).map(([x, y, ...r]) => [x, y - 1, ...r]), mid);
  locks(ctx, fur(34, 0.5, 0.94, 5.4, 0.42, 0.3).map(([x, y, ...r]) => [x, y - 1.2, ...r]), lit);
  locks(ctx, fur(30, 0.3, 0.52, 4, 0.7, 0.5), dark ? '#2c2624' : '#332c2a');
}
const WBF_FLOW = flowOf([[-20, -50, 1.1], [10, -62, 0.4], [50, -56, 0.35], [80, -40, 1.1], [0, -30, 1.2], [36, -26, 0.8], [36, 10, 0.6], [68, -14, 1.2], [80, 20, 1.6], [-38, 10, 1.5], [-12, 16, 1.4], [-4, 46, 1.6], [-44, -18, 1.7]]);
// とびちった どろ: かわいて しろっぽい しみ。あしの 下は 点が つながって くつ下の ように なり、上へ いくほど 小さく まばら。
//   角ばった かけらに すると、石を はりつけた ように 見えた ので、小さな つぶを たくさん かさねる
function wbfMud(ctx, R) {
  const list = once('wbfMud', () => {
    const rnd = seeded(2455);
    return [[-4.4, 69, 8, 23, 560, 0.8], [77.6, 69, 8, 26, 560, 0.8], [22, 31, 26, 9, 260, 0.34], [70, 36, 11, 24, 200, 0.4], [-6, 46, 10, 18, 180, 0.45], [-34, 30, 15, 7, 80, 0.3]].flatMap(([x, y, w, h, n, big]) => Array.from({ length: n }, () => {
      const [v, r] = [rnd() ** 1.7, 0.1 + rnd() ** 3.4 * big];
      const [px, py] = [x + (rnd() - 0.5) * 2 * w, y - v * h];
      return R.deep(px, py) && R.deep(px + r, py) && R.deep(px - r, py) ? [px, py, r * (1.2 - v * 0.5), r * (0.9 + rnd() * 0.9) * (1.2 - v * 0.5)] : null;
    })).filter(Boolean);
  });
  for (const [d, c] of [[0.24, 'rgba(56,46,38,0.3)'], [0, 'rgba(182,164,138,0.56)']]) {
    ctx.beginPath();
    for (const [x, y, a, b] of list) { ctx.moveTo(x + a, y + d); ctx.ellipse(x, y + d, a, b, 0, 0, PI * 2); }
    ctx.fillStyle = c;
    ctx.fill();
  }
}
function wbfLook(ctx, skull) {
  within(ctx, WBF_FACE, () => {
    drawHairs(ctx, once('wbfFaceHair', () => hairs(skull, 2300, 2471, flowOf([[-53, -62, 1.6], [-68, -48, 2.2], [-38, -52, 0.9], [-57, -38, 1.7], [-69, -34, 1.8], [-42, -32, 1.9], [-60, -12, 1.5]]), { len: 1.9, light: 0.5, dark: 0.4, where: (x, y) => (y > -27 && y < -15 && x < -48 ? 0 : 1) })), 0.17, 0.6);
    for (const L of [
      [[-45, -50.4], [-40.6, -52], [-36, -50.6]], [[-45.4, -52.8], [-40.6, -54.4], [-36, -53]], [[-65.6, -49.8], [-68, -50.8], [-70.4, -49.6]], // 上の まぶた
      [[-44, -42.8], [-40, -41.4], [-36, -43]], [[-43, -40.4], [-40, -39.2], [-37, -40.2]], [[-65.8, -42.6], [-68, -41.8], [-69.6, -42.6]],
      [[-50, -28.4], [-49, -24], [-46.8, -20.6]], [[-52, -29.4], [-51, -26]], [[-63, -31.4], [-58.6, -32.2], [-54, -31]], [[-62.6, -33.4], [-58.4, -34.2], [-54.4, -33.2]], // はなの 上の しわ
    ]) {
      stroke(ctx, L.map(([x, y]) => [x + 0.35, y + 0.5]), 'rgba(214,204,194,0.24)', 0.45);
      stroke(ctx, L, 'rgba(24,20,20,0.5)', 0.4);
    }
    // ぬれた 広い はな
    const pad = [[-72.2, -23.6], [-70.6, -27.6], [-66, -29.8], [-60, -30.2], [-54, -28.8], [-50.4, -25.4], [-50.6, -21.4], [-54.6, -19.2], [-61, -18], [-67, -18.4], [-71.2, -20]];
    shape(ctx, pad, lgrad(ctx, -64, -30, -60, -18, ['rgba(104,99,102,0.7)', 'rgba(74,69,72,0.85)', 'rgba(46,42,45,0.85)', 'rgba(40,36,38,0.3)']));
    within(ctx, pad, () => {
      const rnd = seeded(2472);
      ctx.fillStyle = rgrad(ctx, -64, -28, 9, ['rgba(220,224,232,0.4)', 'rgba(220,224,232,0.12)', 'rgba(220,224,232,0)']);
      ctx.fillRect(-76, -38, 24, 20);
      for (let q = 0; q < 130; q++) disc(ctx, -73 + rnd() * 24, -30 + rnd() * 12, 0.14 + rnd() * 0.14, rnd() < 0.5 ? 'rgba(230,234,242,0.16)' : 'rgba(0,0,0,0.24)');
      stroke(ctx, [[-67, -28.6], [-63.6, -29.2], [-60.4, -29]], 'rgba(255,255,255,0.28)', 0.6);
      stroke(ctx, [[-61.6, -25], [-62, -21], [-61.8, -17]], 'rgba(10,8,10,0.7)', 0.6);
    });
    shape(ctx, [[-71.5, -22.6], [-70.6, -25.4], [-68.4, -26.2], [-66.6, -24.4], [-66.5, -22], [-67.9, -21.2], [-69.4, -22.6], [-70.5, -21.2]], '#080707', 'rgba(150,142,146,0.4)', 0.4);
    shape(ctx, [[-51.3, -23], [-52.5, -26], [-55.2, -27], [-57.5, -25], [-57.7, -22], [-56, -21], [-54, -22.8], [-52.5, -21.2]], '#080707', 'rgba(150,142,146,0.4)', 0.4);
    stroke(ctx, [[-61.8, -17.6], [-61.9, -16]], 'rgba(10,8,10,0.8)', 0.6);
    stroke(ctx, [[-72.8, -16.2], [-70, -16], [-66, -15.8], [-61.8, -15.7], [-56.6, -15.3], [-51.6, -15], [-48.2, -14.2]], 'rgba(14,11,12,0.9)', 0.6);
    stroke(ctx, [[-69.6, -14.8], [-63, -14.3], [-55, -14.8]], 'rgba(196,182,174,0.3)', 0.6);
  });
  for (const [x, y, r, tilt, flip] of [[-67.8, -45.8, 1.9, 0.14, -1], [-40.2, -46.6, 2.35, -0.14, 1]]) {
    ctx.fillStyle = rgrad(ctx, x, y - 0.4, r * 2.8, ['rgba(20,16,17,0.62)', 'rgba(20,16,17,0.26)', 'rgba(20,16,17,0)']);
    ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    beastEye(ctx, x, y, r, tilt, { iris: '#2c1b13', flip, open: 0.64, under: 'rgba(186,168,154,0.6)' });
  }
}
function wbfTuft(ctx) {
  const rnd = seeded(2451);
  const make = (n, w, l) => Array.from({ length: n }, () => { const t = rnd(); return [96.5 + (rnd() - 0.5) * 4 * (0.35 + t), 8 + t * 15, PI / 2 + (rnd() - 0.42) * 0.32, l * (0.7 + rnd() * 0.5), w, (rnd() - 0.5) * 2.4]; });
  locks(ctx, make(34, 1.4, 17), '#2a2423');
  locks(ctx, make(24, 0.5, 13), 'rgba(128,114,104,0.6)');
}
const WBF_HOOF = { near: { dew: true, fur: 'rgba(128,112,92,0.75)', tone: ['#9a8d7d', '#655a50', '#332c28'], edge: '#1b1614', lean: -0.5, m: 0.54, open: 0.2 }, far: { dew: true, fur: 'rgba(88,76,64,0.8)', tone: ['#6c6259', '#453d37', '#231e1b'], edge: '#141010', lean: -0.5, m: 0.54, open: 0.2, shine: 0.14 } };
export const waterBuffalo = {
  group: 'bovid', level: 2, similar: ['cow', 'bison', 'yak'],
  box: [-108, -110, 105, 80],
  draw(ctx) {
    const body = once('wbf', WBF_COAT);
    const legs = once('wbfLegs', WBF_LEGS2);
    const skull = once('wbfSkull', WBF_SKULL);
    const hornR = once('wbfHR', () => wbfHorn(WBF_SPINER, WBF_HORNW, 2411));
    const hornL = once('wbfHL', () => wbfHorn(WBF_SPINEL, WBF_HORNW.map((w) => w * 0.95), 2431));
    shape(ctx, ell(16, 73.6, 80, 3.4, 40), 'rgba(70,58,44,0.14)');
    paintRelief(ctx, legs);
    cloven(ctx, -66, -51.2, 68, 75, { ...WBF_HOOF.far, tone: ['#7c7166', '#50473f', '#292320'] });
    cloven(ctx, 46, 59.8, 65, 71, WBF_HOOF.far);
    drawHairs(ctx, once('wbfFarHair', () => hairs(legs, 1200, 2402, () => 1.6, { len: 2.4, light: 0.5 })), 0.24, 0.5);
    paintRelief(ctx, body);
    drawHairs(ctx, once('wbfHair', () => hairs(body, 4200, 2401, WBF_FLOW, { len: 3, light: 0.3, dark: 0.34 })), 0.24, 0.5);
    wbfMud(ctx, body);
    cloven(ctx, -12.4, 3.2, 69, 76.4, { ...WBF_HOOF.near });
    cloven(ctx, 70, 85.2, 69, 76.2, { ...WBF_HOOF.near });
    drawHairs(ctx, once('wbfFringe', () => fringe(body, 420, 2404, WBF_FLOW, { len: 1.9, out: 0.2, keep: (x, y) => (y < -50 ? (x < 22 ? 1.5 : 0.7) : y > 62 ? 0 : 0.6) })), 0.28, 0.8);
    wbfTuft(ctx);
    wbfEar(ctx, WBF_EARL, 2441, true);
    wbfEar(ctx, WBF_EARR, 2442, false);
    wbfHornDraw(ctx, hornL);
    wbfHornDraw(ctx, hornR);
    paintRelief(ctx, skull);
    wbfLook(ctx, skull);
    // ひたいの あらい 毛: つのの 根もとと あたまの てっぺんに かぶさる（つのを はりつけた ように 見せない）
    const top = once('wbfTop', () => { const rnd = seeded(2475); return Array.from({ length: 150 }, () => { const t = rnd(); const x = mix(-66, -38, t); return [x, -68.6 + Math.abs(t - 0.5) * 14 + rnd() * 5, PI / 2 + (t - 0.5) * -1.5 + (rnd() - 0.5) * 0.7, 3 + rnd() * 3.4, 0.4 + rnd() * 0.3, (rnd() - 0.5) * 1.6]; }); });
    locks(ctx, top.slice(0, 90), 'rgba(50,43,42,0.75)');
    locks(ctx, top.slice(90), 'rgba(150,138,128,0.5)');
  },
};

// ---------- ターキン（きんいろの ゴールデンターキン） ----------
// 写真で はかった 比（こぶの 高さ 1。→ の あとが 絵）: どうの 深さ 0.62〜0.64 → 0.67、どうの 長さ 0.95〜1.06 → 1.0、おなかから 下の あし 0.34〜0.36 → 0.33、あたま 0.4 → 0.41、つのの はば 0.42〜0.5 → 0.56、
//   うでの 太さ 0.16、すね 0.11、みみ 0.1。ひづめは 大きく、うしろに けづめ。
// 顔: 目から はなさきまで ぐっと ふくらむ（ヘラジカに にた はなすじ）。はなづらだけ 黒っぽい。目は 小さく、つのの すぐ 下。
// つの: あたまの まんなかで となりあい、太い 根もとから すぐ よこへ たおれ、いちど 下がって、先が うえ・うしろへ。∪の パイプには ならない。
// 岩に 前あしを かけて 立たせる。かたの こぶから こしへ ななめに 下がる せなかが、いちばん この 動物らしく 見える。
const TKN_BODY = [
  // くび → かたの こぶ → ななめに 下がる せなか → しり
  [-50, -58], [-43, -65], [-33, -70], [-21, -74.4], [-9, -76.8], [2, -75], [13, -68.6], [25, -61.6], [39, -57], [53, -52.8], [65.6, -46], [75.6, -35], [82.4, -20.6],
  [85.4, -6], [84.8, 7], [82.6, 17],
  // 手前の うしろあし: ももの 長い 毛 → とび節 → ひづめ
  [83.6, 25], [88, 32.6], [87.4, 39.6], [85, 47], [84.4, 54], [85.6, 61], [87.6, 66.6], [88, 72, 1], [70.4, 72, 1],
  [71, 65], [70.2, 57], [68, 48.6], [63.6, 40], [56.6, 31], [49.6, 25],
  // おなか → 手前の まえあし（岩の 上）
  [39, 20], [27, 22.2], [15, 22.8], [6.6, 23], [4, 28.4], [3, 35.6], [3, 41], [1.8, 46.6], [1, 52], [2.6, 57], [3.6, 62.6, 1], [-14.4, 62.6, 1],
  [-14, 57], [-14.2, 51.6], [-15.8, 46], [-17.6, 40], [-18.4, 33], [-21.4, 27],
  // むな先 → のど
  [-28, 27], [-38, 23.6], [-47, 15], [-54, 3.6], [-58.6, -9], [-60.4, -22], [-60, -36], [-57, -49],
];
const TKN_FORE2 = [[-50, -6, 1], [-55, 10], [-56.6, 20], [-58.6, 29], [-59.6, 36], [-59.2, 42], [-60, 48], [-62, 54], [-63, 59.6, 1], [-45.6, 59.6, 1], [-45.8, 53.6], [-46.4, 47.6], [-45, 41], [-43, 34], [-37, 26], [-31, 16], [-30, -6, 1]];
const TKN_HIND2 = [[40, 0, 1], [43, 18], [47.6, 28], [50.6, 36], [49.6, 43], [47.4, 49.6], [46.4, 56], [45.4, 62], [44.6, 67.6, 1], [61.6, 67.6, 1], [61.8, 61], [63, 53], [66, 45], [69.6, 37], [71.4, 28], [73, 14], [74, 0, 1]];
const TKN_FLOW = flowOf([[-36, -62, 0.9], [-8, -72, 0.5], [30, -58, 0.5], [62, -42, 0.8], [82, -14, 1.5], [-52, -34, 1.9], [-54, -6, 1.5], [-34, -20, 1.5], [-8, -36, 1.3], [-12, 4, 1.5], [24, -26, 1.15], [30, 12, 1.25], [60, -12, 1.25], [66, 20, 1.6], [-8, 44, 1.6], [78, 50, 1.6], [-30, 20, 1.3]]);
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
const TKN_WARM = { cool: [0.9, 0.84, 0.82], warm: [1.03, 1, 0.94] }; // かげを 青く すると 金いろの 毛が よごれて 見えるので、茶いろに よせる
const TKN_COAT = () => relief({
  base: TKN_BODY,
  step: 1.75,
  row: 1.15,
  tol: 3.6,
  color: [200, 170, 126],
  ...TKN_WARM,
  contrast: 0.74,
  ao: 0.08,
  over: [
    { pts: [[-22, -60], [-6, -68], [8, -64], [18, -48], [21, -26], [16, -4], [9, 14], [5.4, 32], [-16.6, 36], [-20, 22], [-29, 6], [-32, -16], [-30, -42]], root: [-6, 44, -6, 2], rise: 0.8, k2: 0.3 }, // かた
    { pts: [[52, -40], [64, -42], [76, -30], [83.4, -14], [84.6, 4], [82, 18], [82.6, 30], [70, 38], [60, 28], [50, 14], [45, -4], [46, -24]], root: [76, 40, 70, 6], rise: 1.4, k2: 0.34 }, // もも
  ],
  relief: [
    { e: [-4, -58, 18, 10, 0.1], h: 2.6 }, { e: [-6, -30, 13, 19], h: 3.4 }, { e: [-12, 6, 10, 14], h: 2.6 }, // こぶ・かた
    { e: [-40, -2, 13, 20, 0.2], h: 4.6 }, { e: [-44, -36, 12, 18, 0.3], h: 2.6 }, // むね・くび
    { e: [32, -2, 20, 20], h: 5 }, { e: [66, -14, 13, 19, 0.1], h: 3 }, { e: [60, 18, 7, 8], h: 1.4 },
    { L: [[-28, -66], [-32, -44], [-33, -18], [-27, 8]], w: 6, h: 2, groove: true }, // くびと かたの さかい
    { L: [[18, -56], [24, -34], [21, -8], [12, 14]], w: 7, h: 1.2, groove: true }, { L: [[49, 20], [43, 4], [44, -16], [50, -34]], w: 5, h: 2.4, groove: true },
    { L: [[-20, 28], [-26, 16], [-27, 2]], w: 3.4, h: 2.4, groove: true }, // むなさきと 前あしの さかい
    { e: [-7, 42, 7, 5], h: 2.2 }, { e: [84.6, 34.6, 4.6, 5], h: 2 }, { e: [-6, 58, 7, 2.6], h: 1.4 }, { e: [78.6, 67, 7, 2.6], h: 1.4 },
    { L: [[84, 38], [80.6, 48], [80, 62]], w: 1.8, h: 1.1, groove: true }, { L: [[-1, 46], [-3, 52], [-3, 57]], w: 1.5, h: 0.8, groove: true },
    ...tknFolds(46, 2501, TKN_FLOW, [-56, -64, 84, 22], 15, 1.15),
  ],
  paint: [
    { L: [[-44, -62], [-8, -70], [30, -56], [60, -42]], w: 9, c: [224, 202, 162], a: 0.7, soft: 0.95 }, // せの 上は 日が あたって クリームいろ
    { e: [-42, -22, 16, 30, 0.15], c: [220, 186, 132], a: 0.7, soft: 0.95 }, { e: [-4, -34, 13, 20], c: [216, 186, 138], a: 0.6, soft: 0.95 }, // くび・かたは 金いろ
    // はいいろの まだら: せなか・こし・もも（ふちは 毛に まぎれて ぼける）
    { e: [34, -44, 13, 7, 0.45], c: [116, 104, 94], a: 0.66, soft: 0.95 }, { e: [56, -34, 10, 12, 0.3], c: [106, 95, 88], a: 0.72, soft: 0.95 }, { e: [26, -18, 6, 15, 0.1], c: [138, 122, 106], a: 0.5, soft: 0.95 }, { e: [46, -6, 7, 14, -0.1], c: [128, 112, 98], a: 0.5, soft: 0.95 },
    { e: [74, 0, 10, 18], c: [98, 86, 80], a: 0.72, soft: 0.95 }, { e: [68, 26, 12, 13], c: [84, 74, 70], a: 0.78, soft: 0.95 },
    { e: [26, 20, 28, 8, 0], c: [122, 98, 74], a: 0.66, soft: 0.95 }, { e: [-36, 18, 16, 10, 0.4], c: [164, 126, 82], a: 0.55, soft: 0.95 },
    // あし: うでの 下から 黒っぽい はいいろ。けづめの 上だけ すこし うすい
    { L: [[-9, 32], [-8, 42], [-6.4, 52], [-5.6, 64]], w: [6, 10, 11, 11], c: [66, 59, 59], a: 0.92, soft: 0.8 }, { L: [[74, 30], [79, 42], [78, 54], [79, 74]], w: [7, 11, 11, 12], c: [64, 57, 57], a: 0.92, soft: 0.8 },
    { e: [0, 36, 3.4, 9, 0.1], c: [176, 146, 106], a: 0.5, soft: 0.9 }, { e: [-7.6, 57, 7, 3], c: [132, 116, 102], a: 0.55, soft: 0.9 }, { e: [78, 66, 7, 3.4], c: [128, 112, 99], a: 0.55, soft: 0.9 },
    // あたまと みみの 下の かげ
    { L: [[-46, -62], [-42, -50], [-45, -36], [-54, -26], [-62, -22]], w: 5, c: [128, 92, 54], a: 0.62, soft: 0.95 },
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
    { e: [-52, 38, 7, 5], h: 2 }, { L: [[-49, 44], [-51.6, 51], [-52, 57]], w: 1.5, h: 0.9, groove: true }, { e: [-54, 55.6, 7, 2.4], h: 1.3 },
    { e: [66.6, 38, 4.6, 5], h: 1.8 }, { L: [[62.6, 45], [57.6, 54], [55.6, 64]], w: 1.6, h: 1, groove: true }, { e: [53, 63, 7, 2.4], h: 1.3 },
    ...tknFolds(16, 2502, () => 1.6, [-60, 0, -32, 50], 11, 1), ...tknFolds(14, 2503, () => 1.6, [44, 4, 72, 56], 11, 1),
  ],
  paint: [
    { L: [[-54, 4], [-50, 16], [-48, 30]], w: [14, 12, 6], c: [140, 108, 72], a: 0.75, soft: 0.95 }, { e: [-54, 55, 7, 3], c: [122, 108, 96], a: 0.5, soft: 0.9 }, { e: [53, 62.6, 7, 3], c: [112, 98, 88], a: 0.5, soft: 0.9 },
    { L: [[40, 8], [56, 22], [72, 30]], w: 10, c: [46, 38, 36], a: 0.72, soft: 0.95 }, { L: [[-42, 20], [-32, 24]], w: 6, c: [70, 52, 38], a: 0.5, soft: 0.95 },
  ],
});
// 顔（ななめ前）: ひたい → ぐっと ふくらむ はなすじ → 角ばった はなづら → あごひげ → ほお
const TKN_FACE = [
  [-69, -82.6], [-74.2, -76.6], [-79.4, -71], [-86.4, -64.4], [-92.2, -55.6], [-95.8, -46], [-96.8, -38], [-95.4, -31.6], [-91.4, -27.6], [-85.8, -24.8], [-79, -23.8], [-71.6, -25.2],
  [-63.6, -29.6], [-56, -36], [-50, -44.6], [-46.8, -55], [-47, -66], [-50.4, -76], [-57, -82.6], [-63, -84.4],
];
const TKN_SKULL = () => relief({
  base: TKN_FACE,
  step: 1,
  row: 0.8,
  tol: 3.4,
  color: [212, 176, 120],
  ...TKN_WARM,
  contrast: 0.78,
  ao: 0.11,
  relief: [
    { e: [-81.6, -58, 7.6, 14, 0.55], h: 5.4 }, { e: [-88, -41, 7, 8, 0.3], h: 2 }, // ふくらんだ はなすじ
    { e: [-62, -73, 7, 3, 0.5], h: 2.8 }, { e: [-77, -72, 3.4, 3, -0.6], h: 2.4 }, // まゆ
    { e: [-61, -66.4, 4, 3.4], h: -1.8 }, { e: [-64, -44, 8, 11, 0.5], h: 2.6 }, // 目の くぼみ・ほお
    { L: [[-66, -62], [-72, -50], [-76, -42]], w: 2.6, h: 1.8, groove: true }, // はなすじと ほおの あいだ
    { L: [[-93.4, -33], [-88.6, -33], [-82, -33.4], [-76.6, -35.4]], w: 1, h: 1.4, groove: true }, { e: [-85, -29, 6, 2.6], h: 1.2 }, // 口
    { e: [-82.4, -43, 4, 4, 0.4], h: 1.8 }, // はなの あなの まわり
  ],
  paint: [
    { e: [-64, -72, 9, 8], c: [206, 158, 96], a: 0.6, soft: 0.95 }, { e: [-60, -48, 9, 14, 0.5], c: [230, 196, 140], a: 0.6, soft: 0.95 },
    // はなづら: 黒っぽい はいいろ。はなすじの 上ほど 毛に まじって うすく なる
    { L: [[-79, -62], [-84, -53], [-88, -44]], w: [5, 8.6, 11], c: [92, 82, 78], a: 0.72, soft: 0.95 }, { L: [[-88, -46], [-87, -38], [-84, -29.6]], w: [10.6, 11.6, 10], c: [62, 55, 54], a: 0.95, soft: 0.5 },
    { e: [-88, -37.6, 9, 5.6], c: [44, 39, 40], a: 0.85, soft: 0.6 }, { L: [[-91, -30], [-86, -27.4], [-79, -27.6]], w: 1.6, c: [120, 106, 98], a: 0.6, soft: 0.8 },
    { e: [-60.6, -66, 5, 4.4], c: [124, 92, 62], a: 0.66, soft: 0.9 }, { e: [-78, -69, 3, 4], c: [120, 90, 62], a: 0.6, soft: 0.9 }, // 目の まわり
    { L: [[-70, -27], [-60, -33], [-51, -44]], w: 5, c: [188, 146, 90], a: 0.5, soft: 0.95 },
  ],
});
const TKN_FACEFLOW = flowOf([[-65, -80, 1.9], [-62, -66, 1.6], [-74, -66, 2], [-82, -54, 2], [-88, -40, 2], [-60, -48, 1.5], [-52, -54, 1.2], [-70, -36, 1.7], [-60, -34, 1.5], [-82, -27, 1.7]]);
const TKN_SPINER = [[-61.6, -81], [-56, -88.2], [-48.4, -89], [-40.4, -85.4], [-33, -84], [-27, -87.6], [-24.4, -95.6], [-25.6, -105.6]];
const TKN_SPINEL = [[-67.8, -81], [-72.6, -88.4], [-79.4, -89.2], [-86, -86], [-92.4, -85], [-97, -88.6], [-98.4, -96], [-96, -104.6]];
const TKN_HORNW = [10, 11.8, 11.2, 9.9, 8.4, 6.6, 4.4, 0.8];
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
function tknHang(R, spots, seed) {
  const rnd = seeded(seed);
  const sets = new Map();
  for (const [ax, ay, bx, by, n, len, d, sag = 0] of spots) {
    for (let q = 0; q < n; q++) {
      const t = rnd();
      const [x, y] = [mix(ax, bx, t) + (rnd() - 0.5) * 2, mix(ay, by, t) + Math.sin(t * PI) * sag - 1.4 - rnd() * 4];
      if (!R.at(x, y)) continue;
      const f = 0.72 + rnd() * 0.46;
      const tone = (v) => Math.min(255, Math.round((v * f) / 9) * 9);
      const key = tone(R.rgb[0]) * 65536 + tone(R.rgb[1]) * 256 + tone(R.rgb[2]);
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push([x, y, d + (rnd() - 0.5) * 0.4, len * (0.3 + rnd() ** 1.7 * 0.95) * (0.7 + Math.sin(t * PI) * 0.4), 0.3 + rnd() ** 2 * 1.1, (rnd() - 0.5) * 2.4]);
    }
  }
  return rgbKeys(sets);
}
const TKN_EARR = [[-50, -74.6], [-44, -77.6], [-37.4, -77], [-32, -72.8], [-30.4, -68.4], [-34.4, -66], [-41, -66], [-47.6, -68]];
const TKN_EARL = [[-75, -75.6], [-81, -78.4], [-87, -76.8], [-91, -72.6], [-88.6, -69.8], [-83, -69.6], [-77, -70]];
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
    drawLocks(ctx, once('tknFaceLocks', () => tknLocks(skull, 900, 2572, TKN_FACEFLOW, { len: 5, w: 0.55, light: 0.24, dark: 0.3, where: (x, y) => (x < -70 && y > -60 ? 0.4 : x > -60 && y > -58 ? 1.5 : 0.8) })), 0.55);
    drawHairs(ctx, once('tknFaceHair', () => hairs(skull, 2600, 2571, TKN_FACEFLOW, { len: 2.4, light: 0.3, dark: 0.4, where: (x, y) => (y > -44 && x < -82 ? 0 : 1) })), 0.17, 0.6);
    // はだかの はなさき: しめった くろい ひふ
    const pad = [[-96.4, -39], [-95, -44], [-89.6, -46.4], [-82.6, -45.6], [-78.2, -42.4], [-77.4, -38.4], [-80, -35.4], [-85.4, -34.4], [-91.6, -33.8], [-95.6, -34.6]];
    shape(ctx, pad, lgrad(ctx, -88, -46, -84, -34, ['rgba(70,64,66,0)', 'rgba(62,56,58,0.5)', 'rgba(38,34,36,0.75)', 'rgba(34,30,32,0.2)']));
    within(ctx, pad, () => {
      const rnd = seeded(2573);
      for (let q = 0; q < 110; q++) disc(ctx, -95 + rnd() * 18, -46 + rnd() * 12, 0.14 + rnd() * 0.14, rnd() < 0.5 ? 'rgba(230,234,242,0.16)' : 'rgba(0,0,0,0.24)');
      ctx.fillStyle = rgrad(ctx, -89, -44, 5, ['rgba(226,226,234,0.24)', 'rgba(226,226,234,0.08)', 'rgba(226,226,234,0)']);
      ctx.fillRect(-96, -52, 16, 14);
    });
    shape(ctx, [[-86.8, -38.2], [-86.6, -40.8], [-84.6, -42.8], [-81.6, -42.9], [-79.5, -41.2], [-79.4, -39.4], [-81.2, -39], [-83.4, -38.4], [-85, -36.9], [-86.2, -36.8]], '#080607', 'rgba(140,130,132,0.3)', 0.4); // 手前の 大きな はなの あな
    shape(ctx, [[-95.2, -38.6], [-95, -41], [-93.6, -42.6], [-92.2, -41.2], [-92, -38.8], [-92.9, -37.3], [-94.3, -36.9]], '#080607', 'rgba(140,130,132,0.26)', 0.4);
    stroke(ctx, [[-88.8, -41], [-89, -37], [-89.2, -33.4]], 'rgba(12,9,10,0.7)', 0.55);
    stroke(ctx, [[-95.6, -33], [-91.6, -32.8], [-87, -32], [-82, -32.2], [-77.8, -32.7], [-74.4, -31.8]], 'rgba(14,10,10,0.9)', 0.65);
    stroke(ctx, [[-90, -31.8], [-85, -31.4], [-79.6, -31.6]], 'rgba(190,172,160,0.34)', 0.6);
    for (const L of [[[-65.6, -69.4], [-61.4, -70.8], [-57, -69]], [[-66, -71.6], [-61.4, -73], [-56.6, -71.2]], [[-64.6, -63], [-61, -61.8], [-57.4, -63]]]) { stroke(ctx, L.map(([x, y]) => [x + 0.3, y + 0.5]), 'rgba(250,226,180,0.2)', 0.45); stroke(ctx, L, 'rgba(70,44,26,0.3)', 0.36); }
  });
  for (const [x, y, r, tilt, flip] of [[-61.4, -66.2, 2.1, -0.28, 1], [-78.4, -68.2, 1.25, 0.5, -1]]) {
    ctx.fillStyle = rgrad(ctx, x, y - 0.2, r * 2.8, ['rgba(34,22,16,0.62)', 'rgba(34,22,16,0.24)', 'rgba(34,22,16,0)']);
    ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    beastEye(ctx, x, y, r, tilt, { iris: '#35200f', flip, open: 0.68, under: 'rgba(230,200,150,0.55)' });
  }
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
const TKN_HOOF = { near: { tone: ['#8f8273', '#5c5148', '#2e2724'], edge: '#1b1513', lean: -0.5, m: 0.54, open: 0.18, dew: true, fur: 'rgba(104,90,80,0.85)' }, far: { tone: ['#6a5f55', '#443b35', '#241e1b'], edge: '#151010', lean: -0.5, m: 0.54, open: 0.18, shine: 0.14, dew: true, fur: 'rgba(74,64,58,0.85)' } };
export const takin = {
  group: 'bovid', level: 3, similar: ['muskOx', 'bison', 'yak'],
  box: [-104, -110, 97, 82],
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
    cloven(ctx, -63.6, -46, 58.6, 66, TKN_HOOF.far);
    cloven(ctx, 44, 61.4, 66.6, 73.4, TKN_HOOF.far);
    paintRelief(ctx, body);
    drawLocks(ctx, once('tknLocks', () => tknLocks(body, 1500, 2541, TKN_FLOW, { len: 10, w: 1, where: (x, y) => (y > 30 ? 0.6 : x < -26 ? 1.25 : 1) })), 0.5);
    drawHairs(ctx, once('tknHair', () => hairs(body, 3700, 2543, TKN_FLOW, { len: 5, light: 0.24, dark: 0.3 })), 0.22, 0.55);
    cloven(ctx, -14.6, 3.6, 61.4, 69.6, TKN_HOOF.near);
    cloven(ctx, 70, 88, 70.8, 79, TKN_HOOF.near);
    drawLocks(ctx, once('tknHang', () => tknHang(body, [[6, 23, 50, 23.4, 240, 10, 1.42, 0], [-46, 15, -20, 27, 170, 11, 1.5, 3], [-60, -18, -47, 15, 110, 9, 1.66], [82, -8, 84, 26, 120, 9, 1.52], [-19, 30, -16, 46, 70, 7, 1.7], [3, 26, 3, 42, 70, 7, 1.5], [52, 28, 68, 48, 100, 8, 1.66]], 2551)), 0.9);
    drawHairs(ctx, once('tknFringe', () => fringe(body, 700, 2552, TKN_FLOW, { len: 3.4, out: 0.24, keep: (x, y) => (y > 62 ? 0 : y > 44 ? 0.5 : 1) })), 0.3, 0.85);
    // みじかい しっぽ: 毛に うもれて、しりの うしろに すこし 見える
    const tail = once('tknTail', () => { const rnd = seeded(2554); return Array.from({ length: 70 }, () => { const t = rnd(); return [79.6 + t * 4 + (rnd() - 0.5) * 7, -25 + t * 20, 1.3 + (rnd() - 0.5) * 0.3, 8 + rnd() * 9, 0.5 + rnd() * 1, 1.4 + rnd() * 1.6]; }); });
    locks(ctx, tail.slice(0, 44), 'rgba(104,90,80,0.8)');
    locks(ctx, tail.slice(44), 'rgba(60,52,50,0.6)');
    tknEar(ctx, TKN_EARL, 3, 2561, true);
    tknEar(ctx, TKN_EARR, 4, 2562, false);
    paintRelief(ctx, skull);
    tknLook(ctx, skull);
    // ほおから のどへ たれる 長い 毛（顔と くびの さかいを かくす。きゅうに 毛が 長く なると 着ぐるみに 見える）
    drawLocks(ctx, once('tknBeard', () => tknHang(skull, [[-82, -26, -60, -31, 80, 9, 1.62, 3], [-62, -32, -48, -50, 90, 11, 1.4, 4], [-50, -48, -48, -68, 60, 9, 1.05, 0], [-66, -36, -54, -48, 60, 10, 1.5, 2]], 2553)), 0.8);
    for (const H of [hornL, hornR]) {
      paintRelief(ctx, H.R);
      for (const [L, a] of H.lines) { stroke(ctx, L, `rgba(20,16,15,${0.1 + a * 0.5})`, 0.24 + a * 0.24); stroke(ctx, L.map(([x, y]) => [x + 0.4, y + 0.3]), `rgba(220,210,198,${a * 0.34})`, 0.28); }
    }
    // つのの あいだと 根もとの 毛
    const top = once('tknTop', () => { const rnd = seeded(2575); return Array.from({ length: 180 }, () => { const t = rnd(); return [mix(-73, -54, t), -82.4 - Math.max(0, 1 - Math.abs(t - 0.45) * 5) * rnd() * 7 + Math.abs(t - 0.45) * 5 + rnd() * 5, 1.9 - (t - 0.4) * 1.2 + (rnd() - 0.5) * 0.7, 3 + rnd() * 3.6, 0.45 + rnd() * 0.35, (rnd() - 0.5) * 1.6]; }); });
    locks(ctx, top.slice(0, 95), 'rgba(178,132,76,0.8)');
    locks(ctx, top.slice(95), 'rgba(238,206,152,0.6)');
  },
};

export const SPECIES = { waterBuffalo, takin };
export const MARK_POINTS = {
  waterBuffalo: [[-96, -72, -1], [44, -14, 1], [-54, -58, -1], [-5, 58, 1]],
  takin: [[-84, -58, -1], [-26, -84, 1], [34, -20, 1], [-9, 46, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
