// catalog/animal30.js — どうぶつの ずかん画: シロテテナガザル・フクロテナガザル（v0.61.0 で 写真と くらべて 描きなおし）
// - 写真で うで・足・あたまの 比を はかって から 形を 決め、しせいも わけた（シロテ＝えだから えだへ わたる とちゅう、フクロ＝1本の えだに 両手で ぶらさがって うたう）。
//   数は 種類ごとの コメントに ある。写真は たしかめる ためだけに 使い、りんかくは なぞって いない
// - あたまは くびの 毛ごと からだの ねんどに とけこませ、顔・手・足・ふくろだけを 大きい ざひょうで 作って ちぢめて 置く（下の turned・placed）。
//   こまかい ところだけ こまかく 計算する ためと、顔の 円ばんを かたに のせた ように 見せない ため
import {
  PI, shape, stroke, disc, within, rgrad, lgrad, seeded, snake,
} from '../draw.js';

// ---------- 部品（animal21.js の ねんどの 部品と 同じ 考えかた） ----------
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
  const lay = new Uint8Array(N); // どの 部分が いちばん 手前か（毛を 部分ごとに 生やす ため）
  // 色を 部分ごとに ぬる ときは、さかいめを ぼかす（マスの 大きさの まま 切ると、ななめの さかいめが かいだんに 見える）
  const [topId, lowId, topW] = [new Uint8Array(N), new Uint8Array(N), new Float32Array(N).fill(1)];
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
      lowId[c] = topW[c] > 0.5 ? topId[c] : lowId[c];
      topId[c] = q + 1;
      topW[c] = w * smooth(z[c] / 1.1);
      if (w > 0.5) lay[c] = q + 1;
    }
  });
  // 色: base の 色に、やわらかい ふちの だ円・線を 順に かさねる
  const col = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  for (let k = 0; k < 3; k++) col[k].fill(o.color[k]);
  const lit = new Float32Array(N).fill(1); // ぬれた つや（鼻など）用の 強さ
  for (const p of o.paint ?? []) {
    const put = (c, a) => {
      if (p.on != null) a *= p.on === topId[c] ? topW[c] : p.on === lowId[c] ? 1 - topW[c] : 0;
      if (!mask[c] || a <= 0) return;
      for (let k = 0; k < 3; k++) col[k][c] = mix(col[k][c], p.c[k], a);
      if (p.wet) lit[c] = mix(lit[c], p.wet, a);
    };
    const soft = p.soft ?? 0.5;
    if (p.L) {
      const L = dense(p.L, 3, false);
      const W = p.w;
      const wide = Math.max(...(Array.isArray(W) ? W : [W]));
      lineBox(L, wide * (1 + soft), mask, (c, d, side, at) => {
        const g = Math.min(at, 0.9999) * (W.length - 1); // 線の おわりちょうどで 1つ まえの はばに もどらない ように、すこし 手前で とめる
        const w = Array.isArray(W) ? mix(W[Math.floor(g)], W[Math.floor(g) + 1], g % 1) : W;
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
// 毛の 色を まとめる きざみ。赤・みどり・青を べつべつに 丸めると、うすい 毛が みどりや ももいろに かたよって 見えた ので、明るさと 色みに わけて 丸める
const toneKey = ([r, g, b], f) => {
  const m = Math.max(r, g, b, 1);
  const v = Math.min(255, Math.max(8, Math.round((m * f) / 12) * 12));
  const part = (c) => Math.round(v * Math.min(1, Math.round((c / m) * 22) / 22));
  return part(r) * 65536 + part(g) * 256 + part(b);
};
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
    const bend = (a - 0.5) * L * 0.3;
    const [qx, qy] = [(x + ex) / 2 - (ey - y) / L * bend, (y + ey) / 2 + (ex - x) / L * bend];
    if (!R.deep(qx, qy) || !R.at(x, y)) continue; // とちゅうも からだの 中か しらべる（ひざの うらなどの すきまを またいだ 毛が、はい色の きれはしに 見える ため）
    const f = c > 0.5 ? 1 + light * (c - 0.3) * 1.6 : 1 - dark * (0.7 - c) * 1.6;
    const key = toneKey(R.rgb, f);
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(x, y, qx, qy, ex, ey);
  }
  return rgbKeys(sets);
}
// ふちの 毛: りんかくの 少し 内がわから、毛なみの むきで 外へ すこしだけ 出す（はさみで 切った ような ふちに しない）
function fringe(R, n, seed, flow, { len = 2, form = 0, keep = () => 1, out = 0.5, inset = 0.9, spread = 0.5 } = {}) {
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
    const deep = inset > 1 ? 0.9 + (inset - 0.9) * rnd() : inset; // ふちから すこし 内がわの いろいろな ふかさに 生やす（1れつに ならべると かつらの ふちに 見える）
    const [x, y] = [mix(a[0], b[0], t) - nx * deep, mix(a[1], b[1], t) - ny * deep];
    const L = len * (0.5 + rnd() * 0.9) * keep(x, y);
    if (L < 0.3 || !R.at(x - nx * 0.8, y - ny * 0.8)) continue;
    const d = flow(x, y) + (rnd() - 0.5) * spread;
    const [ux, uy] = [Math.cos(d) + nx * out, Math.sin(d) + ny * out];
    const f = 0.78 + rnd() * 0.3;
    const key = toneKey(R.rgb, f);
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

// けものの 目: くらい まるい 玉の 上を、まぶたが やわらかい 丸みで すこし かくす。
// まんまるの 玉が ぜんぶ 見えると ボタンや びっくりした 顔に 見え、両はしを とがらせたり まゆの 線を 足すと ひとの 目に 見えるので、どちらも しない。
// sleepy ＝ まゆの ひさしの 下で さらに まぶたを 下げる ぶん（うたう フクロテナガザルの 目が 見ひらいて 見えた ため）。
// ひとみは look の ほうへ よせて（まっすぐ 前を 見つめさせない）、光は まぶたの すぐ 下に 小さく 1つだけ
function calmEye(ctx, x, y, r, { iris = '#4a2e1a', skin = [34, 30, 32], look = [-0.2, 0.06], sleepy = 0 } = {}) {
  const ring = Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * PI / 6) * r, y + Math.sin(i * PI / 6) * r * 0.94]);
  disc(ctx, x, y, r * 1.5, rgrad(ctx, x, y, r * 1.5, [css(...skin), css(...skin, 0.9), css(...skin, 0)])); // まぶたの ふくらみの かげ
  within(ctx, ring, () => {
    disc(ctx, x, y, r * 1.05, '#0c0908');
    disc(ctx, x + r * look[0], y + r * look[1], r * 0.86, rgrad(ctx, x + r * (look[0] + 0.1), y + r * (look[1] + 0.34), r * 0.9, [iris, iris, '#1c110b']));
    disc(ctx, x + r * look[0], y + r * look[1], r * 0.5, '#050404');
    // 上まぶた: 目の 上 3わりほどを おおう。下の ふちだけ こい かげに する
    const lid = (e) => { const d = e + sleepy; return [[x - r * 1.3, y - r * 1.3, 1], [x + r * 1.3, y - r * 1.3, 1], [x + r * 1.2, y + r * (d + 0.3)], [x + r * 0.55, y - r * (0.38 - d)], [x - r * 0.15, y - r * (0.5 - d)], [x - r * 0.75, y - r * (0.3 - d)], [x - r * 1.2, y + r * (d + 0.3)]]; };
    shape(ctx, lid(0.2), 'rgba(4,3,3,0.5)');
    shape(ctx, lid(0), css(...skin));
    disc(ctx, x + r * (look[0] - 0.2), y - r * 0.12, r * 0.16, 'rgba(255,255,255,0.9)');
  });
}

// ---------- テナガザルの 部品 ----------
// 手・足・あたまは 小さいので、5〜3ばい 大きい ざひょうで ふくらませて から ちぢめて 置く（からだと 同じ こまかさだと ゆびや はなが つぶれる）。
// 光は いつも 左上なので、むきを かえる ときは ちぢめる 前に 点の ほうを まわす（絵ごと まわすと 光の むきまで かわって しまう）
function turned(o, a, flip = 1) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const P = (p) => [p[0] * c - p[1] * flip * s, p[0] * s + p[1] * flip * c, ...(p[2] ? [1] : [])];
  const item = (b) => (b.L ? { ...b, L: b.L.map(P), side: (b.side ?? 1) * flip } : { ...b, e: [...P(b.e.slice(0, 2)), b.e[2], b.e[3], (b.e[4] ?? 0) * flip + a] });
  const all = (list) => (list ?? []).map(item);
  return {
    ...o, base: o.base.map(P), relief: all(o.relief), paint: all(o.paint),
    over: (o.over ?? []).map((v) => ({ ...v, pts: v.pts.map(P), relief: all(v.relief), root: v.root && [...P(v.root), ...P([v.root[2], v.root[3]])] })),
  };
}
// ゆび 1本の 形。先は 半円で とじる（1点で とじると つめの ように とがって 見える）
function finger(L, w) {
  const { c, up, down, wAt } = snake(L, w, 14);
  const cap = (p, q, r) => { // p → q の むきの 先に、半円の 点を 5つ
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    return [-60, -30, 0, 30, 60].map((d) => [q[0] + Math.cos(a + (d * PI) / 180) * r, q[1] + Math.sin(a + (d * PI) / 180) * r]);
  };
  return [...up, ...cap(c[12], c[13], wAt(1) / 2), ...down.slice().reverse(), ...cap(c[1], c[0], wAt(0) / 2)];
}
// 手・足: てのひら（base）に ゆびを 1本ずつ のせる。ゆびの つけねは とけこませ、ゆびと ゆびの あいだの みぞは 高さの ちがいで 出す
function handRelief({ base, digits, paint = [], bumps = [], nail = 3, nailColor = [58, 46, 42], ...rest }, a, flip) {
  return relief(turned({
    step: 2.2, row: 1.1, tol: 4, far: 2, puffs: 12, base,
    over: digits.map(([L, w, lift = 5]) => ({ pts: finger(L, w), root: [...L[0], ...L[1]], lift, k: 1.1 })),
    relief: bumps,
    paint: [...paint, ...digits.filter((d) => d[3] !== 0).map(([L, w]) => {
      const [p, q] = [L[L.length - 2], L[L.length - 1]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const e = w[w.length - 1];
      return { e: [q[0] + ((q[0] - p[0]) / l) * e * 0.1, q[1] + ((q[1] - p[1]) / l) * e * 0.1, nail, e * 0.3, Math.atan2(q[1] - p[1], q[0] - p[0])], c: nailColor, a: 0.9, soft: 0.4 };
    })],
    ...rest,
  }, a, flip));
}
// 大きく つくった ものを (x, y) に k ばいで 置く
function placed(ctx, x, y, k, fn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  fn();
  ctx.restore();
}
// 手くび・足くびの 毛: からだの 毛を 手の つけねに かぶせて、手ぶくろの ような つなぎめを 出さない
function cuff(ctx, seed, n, [x, y], [u, v], w, len, colors, width = 0.28) {
  const rnd = seeded(seed);
  const d = Math.atan2(v - y, u - x);
  for (const c of colors) {
    ctx.beginPath();
    for (let q = 0; q < n; q++) {
      const t = rnd();
      const o = (rnd() - 0.5) * w * (1 - t * 0.25);
      const px = mix(x, u, t) - Math.sin(d) * o;
      const py = mix(y, v, t) + Math.cos(d) * o;
      const a = d + (rnd() - 0.5) * 0.5 - (o / w) * 0.5;
      const l = len * (0.5 + rnd() * 0.8);
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    }
    ctx.strokeStyle = c;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}
// 1本ずつの 毛を まとめて ひく。make(乱数 4つ) → [x, y, むき, 長さ, まがり]
function strands(ctx, seed, n, color, width, make) {
  const rnd = seeded(seed);
  ctx.beginPath();
  for (let q = 0; q < n; q++) {
    const p = make(rnd(), rnd(), rnd(), rnd());
    if (!p) continue;
    const [x, y, d, l, b = 0] = p;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(d) * l * 0.5, y + Math.sin(d) * l * 0.5);
    ctx.lineTo(x + Math.cos(d + b * 0.5) * l, y + Math.sin(d + b * 0.5) * l);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}
// 木の 皮の ある 細い えだ
function twig(ctx, spine, widths, seed, tint = ['#a58e72', '#84694d', '#54402e']) {
  const S = snake(spine, widths, 30);
  const ys = spine.map((p) => p[1]);
  shape(ctx, S.outline, lgrad(ctx, 0, Math.min(...ys) - widths[1] / 2, 0, Math.max(...ys) + widths[1] / 2, tint), 'rgba(60,44,32,0.5)', 0.3);
  within(ctx, S.outline, () => {
    for (const [o, c, w] of [[0.3, 'rgba(40,28,20,0.35)', 1.4], [-0.3, 'rgba(236,222,198,0.3)', 0.7]]) stroke(ctx, S.c.map(([x, y], i) => [x, y + S.wAt(i / 29) * o]), c, w);
    strands(ctx, seed, 130, 'rgba(50,36,26,0.4)', 0.3, (a, b, c, d) => { const i = Math.floor(a * 28); const [p, q] = [S.c[i], S.c[i + 1]]; return [p[0], p[1] + (b - 0.5) * widths[1], Math.atan2(q[1] - p[1], q[0] - p[0]) + (c - 0.5) * 0.3, 1.5 + d * 5]; });
    strands(ctx, seed + 1, 60, 'rgba(232,216,190,0.35)', 0.3, (a, b, c, d) => { const i = Math.floor(a * 28); const [p, q] = [S.c[i], S.c[i + 1]]; return [p[0], p[1] - b * widths[1] * 0.45, Math.atan2(q[1] - p[1], q[0] - p[0]) + (c - 0.5) * 0.3, 1 + d * 3]; });
  });
}
// えだ先の 葉: じくから 先へ とがる 1まい。えだが ぼうに 見えない ように、えだ先だけに すこし 付ける
function leaf(ctx, x, y, a, l, w, bend = 0) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const P = (u, v) => [x + (u * c - (v + bend * u * u) * s) * l, y + (u * s + (v + bend * u * u) * c) * l];
  const k = w / l;
  const pts = [[...P(0, 0), 1], P(0.22, -k * 0.42), P(0.5, -k * 0.5), P(0.78, -k * 0.3), [...P(1, 0), 1], P(0.78, k * 0.3), P(0.5, k * 0.5), P(0.22, k * 0.42)];
  const [[x0, y0], [x1, y1]] = [P(0.5, -k * 0.6), P(0.5, k * 0.6)];
  shape(ctx, pts, lgrad(ctx, x0, y0, x1, y1, y0 < y1 ? ['#8fa862', '#5d7c3e', '#415c2e'] : ['#415c2e', '#5d7c3e', '#8fa862']), 'rgba(44,62,30,0.55)', 0.25);
  stroke(ctx, [P(0, 0), P(0.5, 0), P(0.94, 0)], 'rgba(212,222,170,0.6)', 0.35);
  for (const u of [0.25, 0.42, 0.6]) for (const q of [-1, 1]) stroke(ctx, [P(u, 0), P(u + 0.16, q * k * 0.34)], 'rgba(40,58,28,0.3)', 0.22);
}

// ---------- シロテテナガザル ----------
// 写真で はかった 比（かた〜しりの 長さを 1 と する）→ この 絵:
//   うで（かた〜手くび）1.3〜1.5 → 1.4、うちわけは 二のうで 1 に たいして ひじから さき 1.2〜1.5 → 1.3、足（もものつけね〜足くび）1 → 1、手の 長さ 0.35〜0.4 → 0.38、
//   あたま（ふさふさの 毛まで）の はば 0.45〜0.55 → 0.57（小さい 絵でも 顔が わかる ように すこし 大きめ）、白い わの はば＝あたまの はばの 0.45〜0.5 → 0.46、白い わ＝くろい 顔の 1.3〜1.45 ばい → 1.3。
// えだから えだへ わたる とちゅうの すがた。ながい うでが いちばんの 目じるし なので、手前の うでは ひじを はっきり 見せて ひじから さきを 長く し、足は うでより ずっと みじかく たたむ。
// 毛は 金いろ（くろい フクロテナガザルと 見まちがえない ため。くろい 毛の ものも いる）
const GIB = {
  // 手前の うで・くび・どうを 1本の りんかくに する（うでを あとから つけると かたが ない 絵に なる）
  body: [
    [79.4, -81], [76.2, -79.4], [71.6, -72], [63.6, -62], [55, -51.4], [47.6, -41.6], [38, -35.4], [26, -32.6], [14, -32.6], [4, -32], [-6, -30], [-12, -22], [-13, -12], [-9, -3],
    [-2, 6], [5, 13], [12, 19.5], [19, 26.5], [26, 34.5], [34, 41], [43, 42.4], [50, 38], [53.4, 30], [51.4, 20.6], [45.6, 11.4], [38.6, 2.6], [33, -5], [31, -11],
    [37, -18.4], [46, -22.8], [54, -27.4], [60, -33], [65, -40.6], [71.4, -51], [77.4, -61], [80.4, -70.6], [82.6, -78.6],
  ],
  legN: [[41, 22], [37, 38], [31.4, 52], [35, 61], [47, 65.6], [61, 70]],
  legNw: [23, 21, 17, 15, 11.6, 6.8],
  legF: [[31, 26], [13, 25], [-1, 27], [-2, 36], [2, 47], [6.6, 57.6]],
  legFw: [20, 18, 15, 13.6, 11, 7],
  armF: [[6, -12], [-14, -6], [-33, 0.4], [-46, -4.4], [-62, -14.6], [-79, -25.4]],
  armFw: [17, 14.8, 13, 12.8, 11, 7],
  // あたまは くびの 毛ごと からだに とけこませる（顔だけの 円ばんを かたに のせない）
  hood: [[-20, -42.6], [-9, -42], [0.6, -38], [5.6, -30], [6.6, -20], [4, -8], [-4, -2], [-13, -4], [-21, -8], [-28.4, -11.6], [-33, -18.6], [-33.6, -27], [-30, -36.6]],
  coat: [203, 169, 123],
};
const GIB_FLOW = flowOf([
  [76, -72, 2.1], [66, -56, 2.1], [54, -36, 2.4], [40, -28, 2.9], [24, -24, 2.9], [8, -24, 2.2], [-4, -8, 1.3], [4, 6, 1], [22, 2, 0.9], [38, 6, 0.9], [16, 18, 0.9], [36, 20, 0.9], [46, 30, 1.2],
  [38, 40, 1.8], [32, 52, 1.7], [38, 62, 0.5], [54, 67, 0.3], [30, -14, 1.9],
]);
// 顔を 中心に 外へ ひろがり、ほおから くび・かたへ ながれる 毛
const GIB_HOOD_FLOW = flowOf([[-20, -42, -0.5], [-30, -37, -1.1], [-22, -36, -1.2], [-8, -39, -0.1], [0, -32, 0.6], [3, -20, 1.2], [-2, -8, 1.3], [-12, -7, 1.5], [-24, -11, 1.9], [-32, -19, 2], [-33, -28, -1.9], [-9, -25, 0.5], [-10, -15, 1.1]]);
const GIB_COAT = () => relief({
  base: GIB.body, step: 1.5, row: 0.6, tol: 2.4, color: GIB.coat, cool: [0.92, 0.82, 0.76], warm: [1.05, 1.02, 0.96], far: 4,
  over: [
    { pts: snake(GIB.legN, GIB.legNw, 30).outline, root: [45, 12, 40, 34], lift: 8, out: 1, sink: 0.2, relief: [
      { e: [29, 55, 6, 6], h: 1.9 }, { L: [[46, 40], [41, 50], [47, 57]], w: 4, h: 1.2, groove: true }, { e: [44, 63, 8, 4, 0.3], h: 1 },
    ] },
    { pts: GIB.hood, root: [7, -12, -8, -24], lift: 6, out: 1, sink: 0.4, relief: [
      { e: [-21, -24, 9, 9], h: -2.6 }, // 顔は 毛の 中に すこし しずむ
      { L: [[-7, -31], [-4, -22], [-8, -13]], w: 5, h: 1.2, groove: true },
    ] },
  ],
  relief: [
    { e: [18, -22, 11, 10], h: 2.8 }, // かた
    { L: [[30, -33], [27, -24], [20, -16]], w: 5, h: 1.1, groove: true },
    { e: [57.6, -30, 5, 6, -0.9], h: 1.9 }, { L: [[46, -44], [50, -37], [56, -36]], w: 3.4, h: 1.3, groove: true }, // ひじの ほねと 内がわの くぼみ
    { L: [[64, -32], [71, -47], [78, -62]], w: 4, h: 0.8, groove: true }, // ひじから さきの すじ
    { L: [[33, -12], [27, -7], [20, -8]], w: 4, h: 1.8, groove: true }, // わき
    { e: [3, -3, 9, 8, 0.8], h: 1.8 }, // むね
    { L: [[-2, 4], [12, 1], [26, 6]], w: 5, h: 1, groove: true }, // むねと おなかの あいだ
    { e: [20, 17, 9, 8, 0.8], h: 1.2 },
    { L: [[22, 31], [30, 24], [39, 14]], w: 4, h: 1, groove: true }, // こし
    { e: [47, 30, 7, 9], h: 1.2 },
  ],
  paint: [
    { L: [[14, -31], [23, -20], [34, -3], [46, 14], [51, 30]], w: [6, 7, 7, 7, 6], c: [176, 130, 80], a: 0.55, soft: 0.95 }, // せなかがわ
    { on: 0, L: [[-4, -2], [8, 11], [20, 24], [31, 35]], w: [7, 8, 8, 6], c: [212, 192, 162], a: 0.85, soft: 0.95 }, // おなかは 毛が うすく、はいいろっぽい
    { on: 0, L: [[-12, -8], [0, -3], [9, -9]], w: 6, c: [128, 90, 58], a: 0.75, soft: 0.95 }, // あごと ほおの 下の かげ
    { on: 0, L: [[18, -27], [36, -28], [52, -36]], w: [7, 6, 4], c: [174, 125, 78], a: 0.5, soft: 0.95 }, // かたから ひじは こい
    { on: 0, L: [[31, -8], [44, -17], [57, -23]], w: 3.4, c: [150, 104, 64], a: 0.5, soft: 0.95 },
    { on: 1, e: [28, 55, 6, 7], c: [172, 124, 78], a: 0.45, soft: 0.95 }, // ひざ
    { on: 1, L: [[49, 30], [43, 46], [52, 62]], w: 5, c: [178, 132, 84], a: 0.45, soft: 0.95 },
    { on: 0, L: [[70, -66], [58, -44]], w: 5, c: [214, 178, 130], a: 0.5, soft: 0.95 },
    { on: 0, L: [[75, -68], [80, -80]], w: 6, c: [201, 195, 188], a: 0.95, soft: 0.9 }, // 手くびから 手へ すこしずつ 白く
    { on: 1, L: [[56, 68], [64, 71]], w: 6.5, c: [201, 195, 188], a: 0.95, soft: 0.9 },
    // あたま: 顔の まわりは こい 茶、ほおから 下は 耳の 前から あごまで もっと くらい
    { on: 2, L: [[-33, -24], [-29, -35], [-20, -38], [-11, -34], [-9, -24], [-11, -14], [-18, -9]], w: 4.4, c: [126, 83, 48], a: 0.8, soft: 0.95 },
    { on: 2, L: [[-4, -23], [-5, -15], [-11, -9]], w: 4.4, c: [84, 54, 34], a: 0.75, soft: 0.95 },
    { on: 2, L: [[-26, -41], [-12, -41], [-1, -34]], w: 3.4, c: [226, 189, 135], a: 0.7, soft: 0.95 },
    { on: 2, L: [[2, -28], [2, -14]], w: 4, c: [214, 176, 126], a: 0.7, soft: 0.95 },
  ],
});
const gibFar = (spine, w, bumps, paint) => relief({ base: snake(spine, w, 30).outline, step: 1.7, row: 1.05, tol: 3.6, color: GIB.coat, cool: [0.9, 0.8, 0.74], dim: 0.9, relief: bumps, paint });
const WHITE_HAND = { color: [212, 205, 196], cool: [0.78, 0.75, 0.75], warm: [1.02, 1, 0.97], contrast: 0.66 }; // 明るい ところでも まっ白に とばない 色（とぶと 黄色っぽく 見えた）
// 前へ のばす 手: 手くびと 同じ はばの 細長い こうに、ながい 4本の ゆびを そろえて すこし 下へ まげる（ひらくと フォークに 見える）。おやゆびは みじかく、手くびの 近くから 出る
const GIB_REACH = () => handRelief({
  ...WHITE_HAND, nail: 2.4, nailColor: [84, 72, 66],
  base: snake([[34, 0], [10, 0], [-14, 1], [-34, 3]], [31, 29, 32, 31], 16).outline,
  digits: [
    [[[-10, 13], [-24, 22], [-40, 27], [-53, 25]], [12, 11, 9.4, 6.6], 2],
    [[[-26, -9], [-56, -14], [-84, -9], [-102, 6]], [10.6, 10, 9, 6.4], 3],
    [[[-28, -1], [-61, -4], [-91, 4], [-108, 21]], [11, 10.2, 9.2, 6.6], 5],
    [[[-28, 7], [-59, 6], [-87, 16], [-100, 33]], [11, 10.2, 9, 6.4], 6],
    [[[-26, 14], [-52, 16], [-74, 26], [-84, 41]], [10, 9.2, 8, 6], 7],
  ],
  paint: [{ L: [[-62, 4], [-104, 24]], w: 24, c: [158, 145, 134], a: 0.6, soft: 0.95 }],
}, 0.3);
// 足: かかとは 小さく すねの まっすぐ 下に 置き、こうから つまさきへ 細長く。おやゆびは はなれて 出る
const GIB_FOOT = (a) => handRelief({
  ...WHITE_HAND, nail: 2.2, nailColor: [84, 72, 66],
  base: [[-11, -22], [-13, -8], [-24, 3], [-40, 10], [-54, 15], [-59, 24], [-51, 33], [-30, 34], [-8, 30], [7, 24], [15, 14], [17, 0], [14, -12], [9, -22]],
  digits: [
    [[[-12, 24], [-22, 37], [-36, 46], [-50, 47]], [14, 13.4, 11.4, 8], 3],
    [[[-46, 15], [-64, 15], [-79, 21], [-86, 31]], [9.4, 9, 8.2, 6], 3],
    [[[-46, 20], [-65, 22], [-79, 30], [-84, 40]], [9.6, 9.2, 8.4, 6.2], 4],
    [[[-45, 26], [-62, 30], [-74, 38], [-77, 47]], [9.4, 8.8, 8, 5.8], 5],
    [[[-43, 31], [-55, 36], [-64, 43], [-66, 51]], [8.8, 8, 7.2, 5.4], 6],
  ],
  paint: [{ L: [[-64, 22], [-88, 40]], w: 20, c: [158, 145, 134], a: 0.6, soft: 0.95 }],
}, a);
// えだに かける 手: こうは こちらがわ。4本の ゆびは よこに ならんで えだの 上を こえ、ふしを すこしだけ のぞかせて むこうへ まがる。
// ゆび先まで えだの 上に 出すと「手を ふって いる」ように、うちがわを 見せると えだで 手が 2つに 切れた ように 見える。top ＝ えだの まん中から 上の ふちまで（この ざひょうで）
const hookHand = (skin, w, top, a, flip) => handRelief({
  ...skin, nail: 0,
  base: snake([[2, 74], [1, 54], [0, 32], [1, 14]], [w * 0.9, w * 0.94, w, w * 1.04], 16).outline,
  digits: [
    [[[13, 44], [20, 32], [22.6, 22], [20, 14]], [12.4, 11.4, 9.6, 7.4], 2, 0], // おやゆびは つかまず、よこに そえるだけ
    [[[11.6, 26], [13, 8], [14, 7 - top], [14.2, 5.4 - top]], [8.6, 9, 9, 8], 3, 0],
    [[[3.8, 24], [4.4, 4], [4.8, 4 - top], [4.8, 2.2 - top]], [8.8, 9.2, 9.2, 8.4], 4, 0],
    [[[-4, 24], [-4.4, 4], [-4.8, 4 - top], [-5, 2.4 - top]], [8.8, 9.2, 9.2, 8.4], 4, 0],
    [[[-11, 27], [-12.8, 9], [-14.2, 7.6 - top], [-14.4, 6.2 - top]], [8.4, 8.8, 8.8, 7.8], 3, 0],
  ],
  bumps: [[11, 21], [3.6, 18], [-4, 18], [-11, 21]].map(([x, y]) => ({ e: [x, y, 4.4, 4.6], h: 1.5 })), // ゆびの つけねの ほね
  paint: [
    { L: [[-20, 2 - top], [-8, -1.6 - top], [8, -1.6 - top], [20, 1 - top]], w: 4.4, c: skin.color.map((v) => v * 0.56), a: 0.8, soft: 0.95 }, // ふしの むこうは くらく（まがって かくれる）
    ...[[8, 9.5], [0, -0.2], [-7.6, -9.6]].map(([p, q]) => ({ L: [[p, 20], [mix(p, q, 0.6), 4], [q, 4 - top], [q, -top - 3]], w: [0.7, 1.5, 1.7, 1.9], c: skin.color.map((v) => v * 0.42), a: 0.85, soft: 0.9 })), // ゆびと ゆびの あいだ
  ],
}, a, flip);
// 手が えだに おとす かげ（これが ないと、手が えだの まえに うかんで 見える）
function gripShade(ctx, [spine, widths], x, y, r) {
  within(ctx, snake(spine, widths, 30).outline, () => disc(ctx, x, y, r, rgrad(ctx, x, y, r, ['rgba(26,18,12,0.8)', 'rgba(26,18,12,0.65)', 'rgba(26,18,12,0)'])));
}
// ---- 顔（32 ばいの ざひょう。0.31 ばいで 置く）: 白い わと くろい 顔だけ。まわりの 毛は からだの ほうで 作る ----
const GIB_FACE_OUT = [[-25, -15], [-16, -21], [-4, -18.6], [8, -21.6], [20, -17], [26, -6], [24, 5], [18.6, 14], [15.6, 24], [7, 31], [-5, 33], [-16, 30.4], [-22.4, 22], [-23.6, 12], [-27, 3], [-28, -7]];
const GIB_FACE = () => relief({
  base: GIB_FACE_OUT, step: 1.2, row: 0.75, tol: 3, color: [240, 234, 224], cool: [0.74, 0.7, 0.68], warm: [1.05, 1.03, 1], contrast: 0.6, k: 0.9, puffs: 12, ao: 0.06, far: 2,
  relief: [
    { L: [[-23, -11], [-14, -15], [-5, -11]], w: 4, h: -1.5, groove: true }, { L: [[-1, -11], [9, -15], [20, -10]], w: 4, h: -1.5, groove: true }, // 目の 上の ひさし
    { e: [-14, -4.4, 6.4, 6], h: -2.6 }, { e: [8.6, -4, 7, 6.2], h: -2.6 }, // 目の くぼみ
    { e: [-6, 15, 12.6, 11], h: 3.6 }, // 前へ 出た 口もと
    { L: [[-3, -8], [-4.6, 0], [-6, 6]], w: 3.6, h: -1.4, groove: true }, // はなすじ
    { e: [-6.4, 6.6, 5.6, 3.2], h: 1.5 },
    { L: [[-17, 16.4], [-11, 18.4], [-5, 18], [1, 18.6], [7, 16.6]], w: 1.7, h: 1.3, groove: true }, // 口
  ],
  paint: [
    // くろい 顔: 目の まわりの 2つの まる ＋ はなすじ ＋ 口もと。ふちは はっきり
    { e: [-14, -4.6, 9, 9], c: [45, 40, 42], a: 1, soft: 0.16 }, { e: [9, -4.2, 11, 9.4, 0.15], c: [45, 40, 42], a: 1, soft: 0.16 },
    { e: [-3.4, 1, 13, 9], c: [47, 42, 44], a: 1, soft: 0.2 }, { e: [-5.6, 12.6, 15.2, 11.4], c: [57, 52, 55], a: 1, soft: 0.16 },
    { e: [-4, -12.6, 3, 4.6], c: [216, 204, 188], a: 0.6, soft: 0.8 },
    { e: [-6.4, 7, 6, 3.6], c: [66, 60, 63], a: 0.7, soft: 0.8 }, { L: [[-3.4, -7], [-5.4, 3]], w: 3, c: [76, 70, 72], a: 0.6, soft: 0.9 }, { e: [-7, 20.6, 8, 2.4], c: [74, 68, 71], a: 0.5, soft: 0.9 },
    { e: [-14, -4.4, 6.2, 6], c: [24, 20, 21], a: 0.85, soft: 0.7 }, { e: [8.6, -4, 6.8, 6.4], c: [24, 20, 21], a: 0.85, soft: 0.7 },
  ],
});
function gibFace(ctx) {
  // 白い わの みじかい 毛。わの ふちに そって ほんの すこしだけ 外へ（長いと ひげや たてがみに 見える）
  const P = once('gibRing', () => dense(GIB_FACE_OUT, 6));
  const edge = (deep, reach, back) => (u, v, w, z) => {
    const [x, y] = P[Math.floor(u * P.length) % P.length];
    const a = Math.atan2(y - 6, x + 1);
    const q = back + v * deep;
    return [x - Math.cos(a) * q, y - Math.sin(a) * q, a + (w - 0.5) * 1, reach * (0.5 + z * 0.7)];
  };
  strands(ctx, 3011, 420, 'rgba(250,246,238,0.7)', 0.6, edge(5, 3, -0.4));
  strands(ctx, 3012, 130, 'rgba(170,152,132,0.4)', 0.5, edge(5, 2.6, 0));
  // あごの 下まで 白い 帯を つなぐ（光が とどかず はい色に なると、わが とぎれて ひげの そりあとに 見える）
  for (const [w, a] of [[7.6, 0.3], [5.4, 0.36], [3.2, 0.4]]) stroke(ctx, [[-21.6, 19], [-19, 24.4], [-13, 28.4], [-5, 29.8], [4, 28], [11.4, 23], [14.6, 17.6]], `rgba(246,241,232,${a})`, w);
  strands(ctx, 3014, 200, 'rgba(252,248,240,0.8)', 0.55, (u, v, w, z) => { const t = mix(0.05, 0.95, u) * PI; return [-4.6 + Math.cos(t) * (15 + v * 3), 14.6 + Math.sin(t) * (10.6 + v * 5), t + (w - 0.5) * 0.9, 1.4 + z * 1.8]; });
  // はなの あな（よこむきに ひらく）・口
  shape(ctx, [[-12.4, 6.6], [-10.4, 5.2], [-8.6, 6.6], [-9.4, 8.4], [-11.4, 8.2]], '#080606');
  shape(ctx, [[-3.8, 6.4], [-1.6, 5.2], [0.8, 6.8], [-0.6, 8.6], [-3, 8.4]], '#080606');
  stroke(ctx, [[-18, 17.4], [-12, 18], [-5.4, 17.2], [1.4, 18.2], [8, 17.4]], 'rgba(8,6,6,0.8)', 0.9);
  for (const [x, y, r] of [[-13.8, -4, 4.2], [8.2, -3.5, 4.5]]) calmEye(ctx, x, y, r, { iris: '#5a371e', skin: [33, 29, 31] });
}
const GIB_ARM_FLOW = flowOf([[0, -10, 2.9], [-30, 0, 3], [-46, -5, 3.6], [-76, -24, 3.75]]);
const GIB_LEG_FLOW = flowOf([[22, 26, 3], [0, 31, 1.9], [3, 50, 1.35], [6, 60, 1.35]]);
export const gibbon = {
  group: 'gibbon', level: 2, similar: ['chimp', 'orangutan', 'monkey'],
  box: [-104, -95, 108, 82],
  draw(ctx) {
    const near = once('gib', GIB_COAT);
    const armF = once('gibArm', () => gibFar(GIB.armF, GIB.armFw, [{ e: [-33, 4, 6, 5], h: 1.8 }, { L: [[-28, -9], [-34, -6], [-41, -10]], w: 3.4, h: 1.1, groove: true }, { e: [-20, -6, 9, 5], h: 1 }], [
      { L: [[2, -10], [-9, -6]], w: 10, c: [118, 80, 50], a: 0.75, soft: 0.95 }, { L: [[-14, 2], [-34, 7], [-50, 0], [-70, -14]], w: 4, c: [168, 122, 76], a: 0.6, soft: 0.95 }, { L: [[-72, -21], [-82, -27]], w: 6.5, c: [201, 195, 188], a: 0.95, soft: 0.9 }]));
    const legF = once('gibLeg', () => gibFar(GIB.legF, GIB.legFw, [{ e: [-3, 28, 6, 6], h: 1.9 }, { L: [[14, 35.4], [7, 37], [8, 48]], w: 3.4, h: 1.1, groove: true }], [
      { L: [[30, 26], [17, 34]], w: 9, c: [118, 80, 50], a: 0.75, soft: 0.95 }, { L: [[10, 38], [9, 54]], w: 4, c: [160, 114, 70], a: 0.6, soft: 0.95 }, { L: [[5.4, 53], [7, 60]], w: 6.5, c: [201, 195, 188], a: 0.95, soft: 0.9 }]));
    const white = ['rgba(250,245,235,0.8)', 'rgba(186,166,142,0.45)', 'rgba(232,216,190,0.7)'];
    // 手と 足は 先に 描き、手くびの 毛を 上から かぶせる（あとから のせると 手ぶくろに 見える）
    placed(ctx, -82, -27, 0.2, () => paintRelief(ctx, once('gibHand', GIB_REACH)));
    placed(ctx, 7.6, 59.2, 0.2, () => paintRelief(ctx, once('gibFootF', () => GIB_FOOT(-0.4))));
    placed(ctx, 62.6, 70.6, 0.2, () => paintRelief(ctx, once('gibFootN', () => GIB_FOOT(-1.7))));
    for (const [R, k, f, n] of [[armF, 'gibArmH', GIB_ARM_FLOW, 1700], [legF, 'gibLegH', GIB_LEG_FLOW, 1400]]) {
      paintRelief(ctx, R);
      drawHairs(ctx, once(k, () => hairs(R, n, 3002, f, { len: 3.6 })), 0.22, 0.5);
      drawHairs(ctx, once(k + 'F', () => fringe(R, n * 0.55, 3004, f, { len: 2.8, out: 0.35 })), 0.22, 0.75);
    }
    cuff(ctx, 3022, 80, [-73, -22], [-87, -28.6], 6.4, 2.4, white, 0.24);
    cuff(ctx, 3023, 80, [5, 53], [7.4, 62.4], 6.4, 2.4, white, 0.24);
    // えだ: 1本の ほそい えだが 右の 太い ほうから 左の 先へ のびる
    twig(ctx, [[36, -80.6], [24, -76.6], [12, -74.6], [1, -69]], [3, 2.2, 1.6, 0.7], 3052);
    const bough = [[[-6, -84], [12, -82.4], [30, -81], [52, -83], [80, -85.6], [107, -90]], [0.8, 2, 3.2, 4.2, 4.9, 6]];
    twig(ctx, ...bough, 3050);
    gripShade(ctx, bough, 83, -85, 6.4);
    for (const q of [[1.4, -69.4, 2.3, 11, 4.4, -0.1], [7, -72, 1.4, 9, 3.8, 0.1], [-5.6, -84, 3.4, 10, 4, 0.1]]) leaf(ctx, ...q);
    placed(ctx, 82, -86, 0.2, () => paintRelief(ctx, once('gibHook', () => hookHand(WHITE_HAND, 31, 12, 0.3, 1))));
    paintRelief(ctx, near);
    drawHairs(ctx, once('gibHair', () => hairs(near, 10500, 3001, (x, y) => (near.lay(x, y) === 2 ? GIB_HOOD_FLOW : GIB_FLOW)(x, y), { len: 3.8 })), 0.22, 0.5);
    drawHairs(ctx, once('gibFringe', () => fringe(near, 2000, 3005, GIB_FLOW, { len: 2.8, out: 0.35, keep: (x, y) => (y < -76 ? 0 : (x < 5 && y < -8) || (y > 30 && x < 54) ? 0 : 1) })
      .concat(fringe(near, 800, 3006, GIB_FLOW, { len: 2.8, out: 0.35, form: 1, keep: (x, y) => (y < 42 || (x > 46 && y < 50) ? 0 : 1) }))
      .concat(fringe(near, 1500, 3007, GIB_HOOD_FLOW, { len: 2.9, out: 0.22, form: 2, inset: 3, spread: 0.7 }))), 0.22, 0.75);
    cuff(ctx, 3021, 90, [73, -66], [81, -81], 7, 2.4, white, 0.24);
    cuff(ctx, 3024, 80, [55, 67.8], [64.6, 71.4], 6.2, 2.4, white, 0.24);
    // 耳: 目の 高さで 毛に 半分 うもれる 小さい くろい 耳
    shape(ctx, [[-8.4, -27.2], [-6.6, -27.8], [-5.2, -26.2], [-5.4, -23.6], [-6.8, -22.2], [-8, -23]], '#1d1512', 'rgba(70,52,42,0.9)', 0.3);
    strands(ctx, 3031, 120, 'rgba(126,86,52,0.75)', 0.22, (u, v, w, z) => [-10.8 + v * 3, mix(-30, -19, u), 0.2 + (u - 0.5) * 1.1 + (w - 0.5) * 0.7, 1.2 + z * 2]);
    strands(ctx, 3032, 60, 'rgba(190,146,96,0.6)', 0.22, (u, v, w, z) => [-12 + v * 9, -31.4 + u * 3 + v, 0.5 + v * 0.4 + (w - 0.5) * 0.7, 1.2 + z * 1.8]);
    placed(ctx, -20.5, -25.5, 0.31, () => { paintRelief(ctx, once('gibFace', GIB_FACE)); gibFace(ctx); });
  },
};

// ---------- フクロテナガザル ----------
// 写真で はかった 比（かた〜しりを 1 と する）→ この 絵:
//   うで（かた〜手くび）1.3〜1.5 → 1.4、うちわけは 二のうで 1 に たいして ひじから さき 1.1〜1.4 → 1.3、足（もものつけね〜足くび）0.9〜1 → 0.85（ひざを こちらへ 出すぶん みじかく 見える）、かたの はば 0.65〜0.75 → 0.75（こしは 0.6）、
//   あたま（毛まで）の はば 0.45〜0.6 → 0.5（大きすぎると チンパンジーの こどもに、うでも みじかく 見える）、ふくろの はば＝あたまの はばの 0.8〜1.1 → 1.1（あごから 下は その 3分の2）。
// 1本の 長い えだに 両手で ぶらさがり、ひざを ひきあげて うたう すがた（みじかい えだを 1本ずつ にぎると、重い ものを もち上げる 人に 見える）。
// ひざは 手前だけ 高く あげ、むこうの 足は だらりと たらす（両ひざを そろえて ひらくと しゃがんだ 人に 見える）。ふくろは のど ぜんたいから ふくらませ、あごを その 上に のせる（円い 玉を 下に 置くと、ボールを はさんで いる ように 見える）。
// からだを すこし 左へ むけて、ふくろの 左がわは むねの 線より 前へ、ひふの まるい ふちの まま ふくらみ出す（かげだけでも わかる ように）
const SIA = {
  coat: [28, 27, 30],
  // くび → かた → せなか → しり → おなか → むね（ふくろの ふちより 内がわ。ふくろの 左は 毛より 前へ ふくらみ出す）→ かた
  body: [
    [0, -18], [12, -17], [22, -13], [29, -5], [31, 5], [29, 17], [26, 29], [24.6, 41], [25, 51], [21, 61], [12, 66], [1, 66.6], [-8, 63], [-13.6, 54], [-15.6, 42], [-18.6, 32.6],
    [-22.6, 26], [-28, 20], [-30.4, 13], [-31, 5], [-29, -3], [-23, -10], [-14, -16],
  ],
  armN: [[16, 1], [34, -8.6], [51, -18.6], [60.6, -34.6], [69.6, -51.6], [77, -68]],
  armNw: [25, 21, 17, 15, 11.2, 6.6],
  armF: [[-11, -5], [-30, -13], [-48, -20.6], [-59, -33], [-69.6, -46], [-80, -59.6]],
  armFw: [23, 20, 16.4, 14.6, 11.4, 7.2],
  legN: [[10, 49], [22, 41.6], [35, 33], [41, 38.6], [40, 48.6], [37, 58.6]],
  legNw: [24, 20, 14.4, 12.8, 10, 6.4],
  legF: [[-3, 50], [-14, 48.6], [-26, 47.6], [-31.6, 54], [-31.4, 63], [-29, 72.4]],
  legFw: [23, 19, 14, 12.8, 10, 6.4],
  // あたまは くびの 毛ごと かたに とけこませる。頭の てっぺんは ひくく 平たい
  hood: [[-17, -34], [-9.6, -36.2], [-1, -35.6], [5.6, -31.4], [9.2, -24.6], [10, -16], [9.6, -7], [6, 0], [-3, 2.4], [-13, -3], [-20, -8], [-23.4, -15], [-24, -23], [-21.8, -30]],
};
// まっくろな 毛の つやは 青みの 光で 出す（茶や はい色を まぜると 年とった ゴリラの 色に 見える）
const SIA_LIGHT = { cool: [0.72, 0.74, 0.82], warm: [1.44, 1.47, 1.54], contrast: 0.84, ao: 0.07 };
const SIA_FLOW = flowOf([
  [0, -14, 1.6], [20, -10, 0.7], [29, 0, 1.3], [28, 24, 1.6], [23, 52, 1.9], [4, 62, 1.6], [-10, 50, 1.4], [-14, 30, 1.4], [6, 8, 1.6], [6, 36, 1.55], [-28, 16, 0.9], [-33, 4, 1.2],
  [32, -7, 2], [50, -18, 2], [62, -38, 2.05], [75, -66, 2], [18, 46, 0.5], [31, 36, 0.6], [41, 42, 1.5], [38, 60, 1.8],
]);
// ひたいから うしろへ なでつけた 毛が、ほおの うしろから かたへ 下りる
const SIA_HOOD_FLOW = flowOf([[-15, -34, -0.4], [-21, -29, -1.2], [-8, -36, 0.1], [0, -34, 0.5], [7, -28, 1], [10, -17, 1.5], [9, -5, 1.5], [2, 0, 1.6], [-10, -4, 1.7], [-22, -11, 1.8], [-25, -21, -1.8], [-1, -28, 0.5], [2, -14, 1.2]]);
const SIA_COAT = () => relief({
  base: SIA.body, step: 1.85, row: 1.12, tol: 2.8, color: SIA.coat, ...SIA_LIGHT, far: 4,
  over: [
    { pts: snake(SIA.armN, SIA.armNw, 36).outline, root: [8, 6, 30, -10], lift: 7, out: 1, sink: 0.3, relief: [
      { e: [26, -6, 11, 10], h: 2.4 }, { e: [55, -18.6, 5, 6, -0.9], h: 1.8 }, { L: [[42, -22], [48, -25], [53, -33]], w: 3.6, h: 1.4, groove: true }, { L: [[64, -28], [73, -48]], w: 4, h: 0.9, groove: true },
    ] },
    { pts: snake(SIA.legN, SIA.legNw, 34).outline, root: [6, 53, 23, 41], lift: 10, out: 1, sink: 0.2, relief: [
      { e: [37, 36, 7, 7], h: 2.2 }, { L: [[24, 52], [31, 46], [33, 54]], w: 3.4, h: 1.3, groove: true }, { L: [[13, 45], [23, 39], [31, 35]], w: 4, h: 1, groove: true },
    ] },
    { pts: SIA.hood, root: [6, 0, -2, -18], lift: 7, out: 1, sink: 0.4, relief: [
      { e: [-12, -17, 11, 11], h: -2.6 }, // 顔は 毛の 中に すこし しずむ
      { L: [[-2, -28], [1, -19], [-1, -8]], w: 4, h: 1.2, groove: true },
    ] },
  ],
  relief: [
    { e: [18, 4, 11, 12], h: 2.4 }, { e: [-3, 24, 12, 9], h: 1.6 }, // ひろい むね
    { L: [[-14, 36], [-2, 33], [12, 32], [24, 26]], w: 5, h: 1.2, groove: true },
    { e: [3, 46, 13, 11], h: 1.8 },
    { L: [[9, 62], [15, 55], [25, 48]], w: 4, h: 1.6, groove: true }, // ももと しりの さかい
    { L: [[-13, 42], [-8, 52], [-1, 58]], w: 4, h: 1.2, groove: true }, // おなかと 左の ももの つけね
    { L: [[24, 14], [20, 26], [19, 38]], w: 4.4, h: 1.1, groove: true }, // わきばら
    { e: [-19, 7, 16, 15], h: -3 }, // ふくろの すわる くぼみ
  ],
  paint: [
    { on: 0, e: [4, 44, 12, 15], c: [44, 41, 44], a: 0.35, soft: 0.95 }, // おなかは 毛が すこし うすい
    { on: 0, L: [[6, 4], [5, 18], [-4, 27], [-22, 29]], w: 6, c: [13, 12, 15], a: 0.7, soft: 0.95 }, // ふくろの おとす かげ
    { on: 0, e: [-30, -1, 7, 7], c: [13, 12, 15], a: 0.85, soft: 0.9 }, // 口もとの うしろの かげ
    { on: 3, L: [[-3, -27], [-1, -18], [-4, -8]], w: 4.6, c: [15, 14, 17], a: 0.6, soft: 0.95 },
  ],
});
const siaFar = (spine, w, bumps, paint) => relief({ base: snake(spine, w, 34).outline, step: 1.9, row: 1.15, tol: 2.8, color: SIA.coat, ...SIA_LIGHT, dim: 0.84, relief: bumps, paint });
const DARK_HAND = { color: [39, 37, 41], cool: [0.8, 0.84, 1], warm: [1.45, 1.44, 1.48], contrast: 0.8, nailColor: [22, 20, 22] };
// えだに かける 手: ほそ長い ゆびを 1本ずつ はなして えだの 上へ こえさせ、あいだに えだの 皮を 見せる（くっつけると かたまりに 見えた）。
// おやゆびは 手くびの 近くから 出て、つかまずに そえる。top ＝ えだの まん中から 上の ふちまで
const SIA_HOOK = (top, a, flip) => handRelief({
  ...DARK_HAND, nail: 0,
  base: [[-15, 76], [-16, 56], [-18.6, 38], [-19, 24], [-12, 17], [0, 15], [12, 17], [18, 24], [18, 38], [16, 56], [16, 76]],
  digits: [
    [[[13, 50], [22, 41], [27, 30], [26.4, 19]], [11.6, 10.4, 9, 7], 2, 0],
    [[[12, 26], [15.6, 8], [18, 5 - top], [21, 2.4 - top]], [9, 8.6, 8.6, 7.4], 3, 0],
    [[[4, 23], [5.4, 5], [6.6, 3 - top], [9.6, 0 - top]], [9.2, 8.8, 8.8, 7.6], 4, 0],
    [[[-4.4, 23], [-5.2, 5], [-5, 3 - top], [-2.6, 0 - top]], [9.2, 8.8, 8.8, 7.6], 4, 0],
    [[[-12.4, 26], [-15.4, 8], [-16.4, 6 - top], [-14, 2.4 - top]], [8.8, 8.2, 8.2, 7], 3, 0],
  ],
  bumps: [[12.4, 23], [4.2, 20], [-4.4, 20], [-12.4, 23]].map(([x, y]) => ({ e: [x, y, 4.4, 4.6], h: 1.7 })), // ゆびの つけねの ほね
  paint: [{ L: [[-20, -1 - top], [-4, -5 - top], [10, -5 - top], [26, -1 - top]], w: 3.4, c: [20, 19, 22], a: 0.8, soft: 0.95 }], // ふしの むこうへ まがって くらく なる
}, a, flip);
// 足: ぶらさがって いる ので、力を ぬいて つまさきを 下げ、ゆびを かるく まげる（足のうらを 水平に すると、なにも ない ところに しゃがんで 見える）。
// かかとから ゆびの つけねまでを ながく とり、ゆびの あいだを あけ、おやゆびは 大きく はなす（みじかく くっつけると ミトンに、かかとを なくして まっすぐ たらすと 手に 見えた）
const SIA_FOOT = (a, flip) => handRelief({
  ...DARK_HAND, color: [33, 31, 35], nail: 2.4, step: 2.5, row: 1.3,
  base: [[-12, -24], [-14, -8], [-22, 7], [-36, 21], [-50, 33], [-58, 44], [-53, 55], [-38, 56], [-20, 47], [-4, 38], [11, 31], [20, 18], [20, 0], [13, -24]],
  digits: [
    [[[-8, 26], [-9, 44], [-16, 58], [-29, 65]], [17, 16, 13.6, 9.6], 3], // おやゆび
    [[[-46, 35], [-65, 42], [-80, 52], [-86, 65]], [11.6, 11, 10, 7.6], 3],
    [[[-47, 42], [-63, 53], [-75, 65], [-78, 79]], [12, 11.4, 10.4, 7.8], 4],
    [[[-43, 47], [-56, 61], [-64, 74], [-64, 87]], [12, 11.4, 10.4, 7.8], 4], // なかの 2本（2ばんめと 3ばんめ）は つけねが 水かきの ように くっつく
    [[[-36, 49], [-44, 63], [-49, 75], [-47, 85]], [11.6, 11, 9.8, 7.4], 5],
  ],
}, a, flip);
// ---- 顔（フクロ）と ふくろ（同じ ざひょう。0.41 ばいで 置く）----
// ふくろは べつの 玉を 付けるのでは なく、のどの ひふ そのもの: 1まいの ねんどで 作り、あごを その 上に とけこませる（root）。
// まえは 円い 玉を あごの 下に 置いて いて、ボールや ココナッツを はさんで いる ように 見えた。上の はしは ほおの うしろ（耳の 下）まで 上がり、下は よこに ひろい たまごの 形
const SIA_SAC_OUT = [[-22, 14], [-2, 10], [14, 14], [24, 24], [32, 38], [38, 54], [39, 72], [33, 89], [19, 102], [-1, 109], [-22, 108.6], [-43, 100], [-57, 85], [-62.6, 68], [-60, 52], [-50, 39], [-37, 27]];
// 顔は 左ななめ 前を むき、あごを すこし 上げて うたう。口もとが 左へ つき出す（まっすぐ 前を むいた まるい 口は、おどろいた 人の 顔に 見えた）
const SIA_FACE_OUT = [[-37.6, -11], [-31, -16.6], [-15, -17], [1, -19], [13, -16], [19, -8], [20, 3], [17, 15], [14, 27], [9, 38], [-1, 46], [-14, 50], [-27, 49], [-36, 43], [-40, 35], [-43.6, 24], [-43, 14], [-38.4, 6], [-36.4, 0], [-38, -6]];
const SIA_FACE = () => relief({
  base: SIA_SAC_OUT, step: 2.1, row: 1.25, tol: 2.4, color: [64, 57, 59], cool: [0.82, 0.8, 0.84], warm: [1.2, 1.17, 1.16], contrast: 0.66, k: 1.15, puffs: 22, ao: 0.05, far: 3,
  over: [{ pts: SIA_FACE_OUT, root: [-10, 54, -13, 34], lift: 6, out: 1, sink: 0.16, k: 1.05, relief: [
    { L: [[-38, -8], [-30, -11.4], [-20, -9.6], [-10, -10.6], [3, -12.6], [18, -6]], w: 4, h: -5, groove: true }, // 目の 上に はり出す ひさし
    { e: [-30, -4, 6, 6], h: -3.4 }, { e: [1, -4, 9, 6.6], h: -3.4 }, // 目の くぼみ
    { L: [[-17, -6], [-20, -1], [-24, 4]], w: 5.4, h: -2, groove: true }, { e: [-27, 7, 11, 5], h: 3 }, // 平たく ひろい はな
    { e: [-27, 23, 17, 15], h: 5 }, // 前へ つき出した 口もと
    { L: [[-11, 2], [-5, 11], [-5, 25], [-10, 38]], w: 4, h: 1.8, groove: true }, // はなの わきから ほおへ
    { L: [[-42, 19], [-34, 12], [-24, 12], [-16, 19], [-13.6, 28]], w: 3.4, h: -2.8, groove: true }, // めくれて 前へ 出た 上くちびる
    { L: [[-37, 40], [-27, 43], [-17, 37]], w: 3, h: -1.8, groove: true },
  ] }],
  relief: [
    { L: [[-2, 52], [14, 46], [26, 34]], w: 5, h: 1, groove: true }, // あごの ほねの 下の あさい くぼみ
  ],
  paint: [
    // ふくろ: うすい ひふを すかした 光。まん中を 明るく しないで、左下の ふちの ほうを ももいろがかった はい色に する（まん中だけ 光ると かたい 玉に 見える）。口もとより くらく して、小さく 出ても かおと ふくろが 1つの しろい かたまりに ならない ように
    { on: 0, e: [-20, 78, 36, 24, -0.2], c: [80, 69, 71], a: 0.75, soft: 0.95 }, { on: 0, L: [[-58, 66], [-50, 87], [-27, 102], [0, 104]], w: 8, c: [98, 81, 82], a: 0.55, soft: 0.95 },
    { on: 0, L: [[-49, 64], [-36, 65], [-20, 74]], w: 8, c: [124, 112, 115], a: 0.42, soft: 0.95 }, // ぴんと はった ひふの つや
    { on: 0, L: [[30, 30], [39, 54], [40, 76], [30, 96], [20, 106]], w: 12, c: [25, 24, 27], a: 1, soft: 0.95 }, // むねに つく がわは 毛の 色へ きえて いく（ふちの 線を 出さない）
    { on: 0, L: [[8, 50], [20, 40], [28, 28]], w: 12, c: [30, 28, 31], a: 0.95, soft: 0.95 }, { on: 0, L: [[-62, 52], [-48, 36]], w: 9, c: [34, 31, 34], a: 0.9, soft: 0.95 }, // ほおの 毛の 下
    { on: 0, L: [[-40, 50], [-16, 57], [6, 51]], w: 7, c: [52, 46, 47], a: 0.6, soft: 0.95 }, // あごの 下の やわらかい かげ
    { on: 1, e: [-9, 0, 40, 30], c: [50, 47, 51], a: 1, soft: 0.5 },
    { on: 1, L: [[-38, -10], [-24, -16], [-10, -16], [4, -18], [17, -11], [19, 4], [15, 22], [11, 34]], w: 5.4, c: [25, 24, 28], a: 0.95, soft: 0.95 }, // 毛の きわは くらく して、毛に とけこませる
    { on: 1, e: [-27, 26, 19, 19], c: [104, 98, 97], a: 0.9, soft: 0.5 }, // 口の まわりは はい色の みじかい 毛
    { on: 1, e: [-27, 6, 11, 5], c: [64, 60, 64], a: 0.9, soft: 0.6 }, { on: 1, L: [[-17, -6], [-23, 2]], w: 3.6, c: [66, 62, 67], a: 0.7, soft: 0.9 }, { on: 1, L: [[-34, -12], [-26, -12.6], [-10, -12.4], [4, -14.4], [14, -10]], w: 2, c: [72, 70, 78], a: 0.55, soft: 0.95 },
    { on: 1, e: [-30, -4.6, 6.6, 5.6], c: [22, 20, 23], a: 0.95, soft: 0.7 }, { on: 1, e: [1, -4.6, 10.6, 5.8], c: [22, 20, 23], a: 0.95, soft: 0.7 },
    { on: 1, L: [[-41, 17], [-33, 11.6], [-23, 12], [-16, 18]], w: 2.6, c: [136, 128, 126], a: 0.7, soft: 0.95 },
  ],
});
function siaFace(ctx) {
  // ふくろの ひふ: あごから ほうしゃじょうに ひろがる 細い のびじわ と、まばらな くろい 毛
  const ray = (r0, r1) => (u, v, w, z) => { const a = mix(0.02, 0.98, u) * PI; const r = mix(r0, r1, v); return [-12 + Math.cos(a) * r * 1.06, 44 + Math.sin(a) * r, a + (w - 0.5) * 0.16, 7 + z * 12, (w - 0.5) * 0.3]; };
  within(ctx, once('siaSacD', () => dense(SIA_SAC_OUT, 6)), () => {
    strands(ctx, 4051, 34, 'rgba(30,24,26,0.15)', 0.7, ray(12, 44));
    strands(ctx, 4052, 26, 'rgba(196,176,172,0.08)', 0.7, ray(12, 40));
    strands(ctx, 4053, 46, 'rgba(16,14,16,0.42)', 0.45, (u, v, w, z) => { const a = mix(-0.02, 1.02, u) * PI; const r = mix(14, 58, Math.sqrt(v)); return [-12 + Math.cos(a) * r, 44 + Math.sin(a) * r, mix(a, PI / 2, 0.5) + (w - 0.5) * 0.9, 2 + z * 3]; });
  });
  // 口の まわりの みじかい 毛（はい色）。口から 外へ むかう
  const beard = (u, v, w, z) => { const a = u * PI * 2; const r = 1.2 + v * 0.55; const [x, y] = [-28 + Math.cos(a) * 12 * r, 27 + Math.sin(a) * 13.4 * r]; if (x < -41) return null; return [x, y, a + (w - 0.5) * 0.8, 1.4 + z * 2.2]; };
  strands(ctx, 4031, 340, 'rgba(206,200,194,0.24)', 0.5, beard);
  strands(ctx, 4032, 200, 'rgba(30,27,30,0.42)', 0.5, beard);
  // 口: 左ななめ 前へ つき出した じょうご。上くちびるが ひさしの ように かぶさる。中は くらく、歯は 見せない（見せると うなって いる 顔に 見える）
  const mouth = [[-40.4, 23], [-37.6, 18.4], [-31.4, 17], [-24, 19.6], [-18, 26], [-15.6, 32.6], [-19.6, 38], [-27, 39.6], [-33.4, 37.6], [-37.6, 32]];
  shape(ctx, mouth, lgrad(ctx, -40, 0, -16, 0, ['#0a0707', '#0e0909', '#3a2627']));
  within(ctx, mouth, () => {
    disc(ctx, -26, 43, 9.6, rgrad(ctx, -27, 40, 10, ['#64403f', '#2e1b1d']));
    stroke(ctx, [mouth[9], ...mouth.slice(0, 6)], 'rgba(5,3,4,0.7)', 4.4); // 上くちびるの おくの かげ
  });
  stroke(ctx, [mouth[9], ...mouth.slice(0, 6)], 'rgba(44,38,41,0.75)', 1.6);
  stroke(ctx, mouth.slice(5), 'rgba(62,54,56,0.5)', 1.3);
  // 平たい はなの よこむきの あな
  shape(ctx, [[-37, 8.4], [-35.6, 5.6], [-32.6, 5.4], [-31, 7], [-33, 8.6], [-35.4, 9.6]], '#070506');
  shape(ctx, [[-24.6, 7.4], [-23, 5.2], [-19, 5], [-16.6, 7.6], [-18.6, 9.4], [-22.4, 9]], '#070506');
  // 目は まゆの ひさしの 下で 半分 とじる（まるく 見ひらくと おどろいた 顔に 見える）
  calmEye(ctx, -30.2, -3.2, 3.5, { iris: '#38241a', skin: [23, 21, 24], sleepy: 0.46 });
  calmEye(ctx, 0.6, -2.8, 4.2, { iris: '#38241a', skin: [23, 21, 24], sleepy: 0.42 });
}
const SIA_ARM_FLOW = flowOf([[-14, -6, 1.6], [-32, -12, 1.5], [-50, -18, 1.4], [-60, -32, 1.1], [-72, -48, 1], [-79, -58, 1]]);
const SIA_LEG_FLOW = flowOf([[-10, 50, 1.9], [-25, 48, 2.2], [-32, 58, 1.6], [-29, 74, 1.4]]);
export const siamang = {
  group: 'gibbon', level: 2, similar: ['gibbon', 'chimp', 'orangutan'],
  box: [-114, -92.5, 116, 98],
  draw(ctx) {
    const near = once('sia', SIA_COAT);
    const armF = once('siaArm', () => siaFar(SIA.armF, SIA.armFw, [{ e: [-50, -17, 6, 6], h: 1.8 }, { L: [[-41, -27], [-49, -31], [-54, -38]], w: 3.6, h: 1.3, groove: true }], [{ L: [[-8, -2], [-24, -4]], w: 11, c: [14, 13, 16], a: 0.7, soft: 0.95 }]));
    const legF = once('siaLeg', () => siaFar(SIA.legF, SIA.legFw, [{ e: [-27, 51, 7, 7], h: 1.8 }, { L: [[-16, 62], [-23, 59], [-24, 70]], w: 3.4, h: 1.2, groove: true }], [{ L: [[-2, 54], [-14, 56]], w: 9, c: [14, 13, 16], a: 0.7, soft: 0.95 }]));
    // えだは 左の 太い ほうから 右の えだ先まで 1本。先を 2つに わけて、ぼうでは なく 木の えだに 見せる
    twig(ctx, [[88, -81], [97, -79], [104, -74], [109, -67]], [3, 2.4, 1.7, 0.7], 4052);
    twig(ctx, [[10, -76], [20, -80.6], [29, -81.4], [37, -86]], [2.6, 1.8, 1.4, 0.6], 4053);
    const bough = [[[-108, -76], [-97, -70], [-84, -67.4], [-52, -68.6], [-18, -74.4], [14, -76], [46, -74.6], [80, -79.4], [98, -84.6], [112, -86]], [6.6, 6.4, 6, 5.4, 5.6, 5.2, 4.8, 4.4, 2.4, 0.8]];
    twig(ctx, ...bough, 4050);
    gripShade(ctx, bough, -84.6, -66.6, 7);
    gripShade(ctx, bough, 82, -79, 6.6);
    for (const q of [[36.6, -85.8, -0.35, 11, 4.4, 0.12], [30, -81.6, 0.2, 9, 3.8, 0.1], [108, -68, 1.25, 12, 4.6, -0.1], [104, -74, 1.9, 10, 4, 0.1]]) leaf(ctx, ...q);
    placed(ctx, -29.3, 74.2, 0.215, () => paintRelief(ctx, once('siaFootF', () => SIA_FOOT(-0.2, 1))));
    placed(ctx, 36.4, 60.6, 0.215, () => paintRelief(ctx, once('siaFootN', () => SIA_FOOT(0.08, 1))));
    placed(ctx, -84, -67.6, 0.215, () => paintRelief(ctx, once('siaHookF', () => SIA_HOOK(15, PI - 0.5, -1))));
    placed(ctx, 81, -79.8, 0.215, () => paintRelief(ctx, once('siaHookN', () => SIA_HOOK(12, 0.36, 1))));
    for (const [R, f, k, n] of [[legF, SIA_LEG_FLOW, 'siaLegH', 1500], [armF, SIA_ARM_FLOW, 'siaArmH', 2000]]) {
      paintRelief(ctx, R);
      drawHairs(ctx, once(k, () => hairs(R, n, 4002, f, { len: 5, light: 0.45, dark: 0.45 })), 0.28, 0.38);
      drawHairs(ctx, once(k + 'F', () => fringe(R, n * 0.75, 4003, f, { len: 3, out: 0.2, inset: 3, spread: 0.6 })), 0.26, 1);
    }
    paintRelief(ctx, near);
    drawHairs(ctx, once('siaHair', () => hairs(near, 9500, 4001, (x, y) => (near.lay(x, y) === 3 ? SIA_HOOD_FLOW : SIA_FLOW)(x, y), { len: 5.8, light: 0.5, dark: 0.45 })), 0.3, 0.4);
    // 毛の たば: ながい 毛が 何本か ずつ まとまって たれる（同じ ほそい 毛だけだと、ぴったりの 服に 見える）
    drawHairs(ctx, once('siaLock', () => hairs(near, 1500, 4010, (x, y) => (near.lay(x, y) === 3 ? SIA_HOOD_FLOW : SIA_FLOW)(x, y), { len: 8.5, light: 0.8, dark: 0.75 })), 0.75, 0.22);
    const black = ['rgba(24,23,27,0.9)', 'rgba(70,74,88,0.5)'];
    cuff(ctx, 4021, 80, [-76, -54], [-83, -64], 6.4, 2.6, black, 0.28);
    cuff(ctx, 4022, 80, [74.6, -62], [80, -74], 6.4, 2.6, black, 0.28);
    cuff(ctx, 4023, 60, [-29.6, 68.4], [-28.2, 76.4], 6.4, 2.6, black, 0.28);
    cuff(ctx, 4024, 60, [37.6, 55], [36.4, 63], 6.4, 2.6, black, 0.28);
    // 日の あたる 上がわ だけ 青みの つや（ぜんたいに 入れると ほこりっぽい はい色に なる）
    drawHairs(ctx, once('siaShine', () => hairs(near, 5200, 4009, (x, y) => (near.lay(x, y) === 3 ? SIA_HOOD_FLOW : SIA_FLOW)(x, y), { len: 5, light: 1.5, dark: -0.9, where: (x, y) => ([[-4, -32, 11, 4.6], [26, -8, 13, 5], [60, -40, 4, 14], [28, 33, 10, 4], [14, 8, 8, 12], [-4, 42, 7, 9]].some(([a, b, c, d]) => ((x - a) / c) ** 2 + ((y - b) / d) ** 2 < 1) ? 1 : 0) })), 0.24, 0.35);
    const armLong = (x, y) => (x < 32 && y > -2 ? 0 : x < 24 ? 0 : x < 62 && y > -26 ? 1.5 : 0.8); // 長い 毛は 二のうでと ひじの 下に たれる
    drawHairs(ctx, once('siaF', () => fringe(near, 1500, 4004, SIA_FLOW, { len: 3, out: 0.2, inset: 3, spread: 0.8, keep: (x, y) => ((x > 22 && y < 0) || (y > 28 && y < 60 && x > 8 && x < 32) || (y < -4) ? 0 : 1) })
      .concat(fringe(near, 1900, 4005, SIA_FLOW, { len: 3, out: 0.2, inset: 3, spread: 0.6, form: 1, keep: armLong }))
      .concat(fringe(near, 1300, 4006, SIA_FLOW, { len: 3, out: 0.2, inset: 3, spread: 0.6, form: 2, keep: (x, y) => (x < 24 ? 0 : 1) }))
      .concat(fringe(near, 1100, 4007, SIA_HOOD_FLOW, { len: 3.4, out: 0.2, inset: 3, spread: 0.7, form: 3 }))), 0.26, 1);
    placed(ctx, -10.6, -19.2, 0.41, () => { paintRelief(ctx, once('siaFace', SIA_FACE)); siaFace(ctx); });
    // のどと むねの 毛が ふくろの ふちを こえて 生える。耳の 下から おりる 毛と、むねに つく 右・下は こく、外へ ふくらみ出す 左は まばら（ぐるりと 同じ こさに すると、毛の わに 入れた ボールに 見える）
    const Q = once('siaSacP', () => dense(SIA_SAC_OUT, 8).map(([x, y]) => [-10.6 + 0.41 * x, -19.2 + 0.41 * y]));
    const rim = (deep) => (u, v, w, z) => {
      const i = Math.floor(u * Q.length) % Q.length;
      const [x, y] = Q[i];
      if (y < -9 || x < -21) return null; // 左へ ふくらみ出す ところは ひふの まま
      const [dx, dy] = [x + 16, y - 9];
      const l = Math.hypot(dx, dy) || 1;
      const right = smooth((x + 17) / 16);
      const low = smooth((y - 19) / 4); // 下の ふちは、ふくろの ねもとの 毛が 上から たれて かくす
      const thick = Math.max(right, low * 0.75, smooth((-1 - y) / 5) * 0.9, 0.2) * (0.7 + 0.45 * Math.sin(i * 0.9) * Math.sin(i * 0.37)); // たばの むらを つける
      if (w > thick) return null;
      const q = 1.4 - v * v * deep * (0.3 + Math.max(right, low * 0.6));
      const side = x > -16 ? 1 : -1;
      return [x + (dx / l) * q, y + (dy / l) * q, PI / 2 + side * (y < 2 ? 0.25 : y > 14 ? mix(0.45, 0, low) : -0.05) + (z - 0.5) * 0.8, 1.6 + z * 2.4];
    };
    strands(ctx, 4041, 1500, '#17161a', 0.32, rim(5));
    strands(ctx, 4042, 170, 'rgba(84,88,102,0.5)', 0.22, rim(4.4));
    // ひたい・ほおの 毛が 顔の ふちに かかる（かからないと お面に 見える）。つき出した 口もとと あごには かけない
    const P = once('siaFaceP', () => dense(SIA_FACE_OUT, 6).filter(([x, y]) => y < 2 || (x > 4 && y < 42)));
    const over = (u, v, w, z) => { const [x, y] = P[Math.floor(u * P.length) % P.length]; const d = Math.hypot(x + 8, y - 4) || 1; const q = 1.2 - v * 2.6; const [px, py] = [-10.6 + 0.41 * (x + ((x + 8) / d) * q * 2), -19.2 + 0.41 * (y + ((y - 4) / d) * q * 2)]; return [px, py, Math.atan2(y - 4, x + 8) + (y < -8 ? 0.5 : 0.9) * (x < -8 ? -1 : 1) + (w - 0.5) * 0.8, 1 + z * 1.6]; };
    strands(ctx, 4033, 420, '#19181c', 0.28, over);
    strands(ctx, 4034, 60, 'rgba(92,96,112,0.45)', 0.22, over);
  },
};

export const SPECIES = { gibbon, siamang };
export const MARK_POINTS = {
  gibbon: [[62, -52, 1], [-90, -32, -1], [-27.5, -19, -1], [51, 33, 1]],
  siamang: [[-25, 12, -1], [14, 32, 1], [65, -42, 1], [8, 62, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
