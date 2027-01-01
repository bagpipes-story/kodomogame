// catalog/animal30.js — どうぶつの ずかん画: シロテテナガザル・フクロテナガザル（v0.61.0 で 写真と くらべて 描きなおし）
// - まえの 絵は 2種とも えだから ぶらさがる 同じ しせいで、うでと 足が みじかく、顔も つぶれて いた。写真で うで・足・あたまの 比を はかって から 形を 決め、
//   しせいも わけた（シロテ＝えだから えだへ わたる とちゅう、フクロ＝えだに すわり、うでを ひろげて うたう）。数は 種類ごとの コメントに ある。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない
// - 顔と 手足の ゆびが いちばん 見られる ので、からだと べつに 大きい ざひょうで ねんどの ように 作り、ちぢめて 置く（下の turned・placed）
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
    if (!R.at(x, y)) continue;
    const f = c > 0.5 ? 1 + light * (c - 0.3) * 1.6 : 1 - dark * (0.7 - c) * 1.6;
    const key = toneKey(R.rgb, f);
    if (!sets.has(key)) sets.set(key, []);
    const bend = (a - 0.5) * L * 0.3;
    sets.get(key).push(x, y, (x + ex) / 2 - (ey - y) / L * bend, (y + ey) / 2 + (ex - x) / L * bend, ex, ey);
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
const turnFlow = (flow, a, flip = 1) => { const [c, s] = [Math.cos(a), Math.sin(a)]; return (x, y) => { const d = flow(x * c + y * s, (y * c - x * s) * flip); return d * flip + a; }; };
// 手・足: てのひら（base）に ゆびを 1本ずつ のせる。ゆびの つけねは とけこませ、ゆびと ゆびの あいだの みぞは 高さの ちがいで 出す
function handRelief({ base, digits, paint = [], bumps = [], nail = 3, nailColor = [58, 46, 42], ...rest }, a, flip) {
  return relief(turned({
    step: 2.8, row: 1.9, tol: 4, far: 2, puffs: 9, base,
    over: digits.map(([L, w, lift = 5]) => ({ pts: snake(L, w, 14).outline, root: [...L[0], ...L[1]], lift, k: 1.1 })),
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

// ---------- シロテテナガザル ----------
// まえの 絵は あたまが 小さい 玉で、うでが かたの ない 背中から 出て、足は 切り株の ようだった。
// 写真で はかった 比（かた〜しりの 長さを 1 と する）→ この 絵:
//   うで（かた〜ゆびさき）1.45〜1.9（まっすぐ のびた もの ほど 長い）→ 1.75 と 1.9、足（もものつけね〜つまさき）1.4 → 1.4、
//   あたま（ふさふさの 毛まで）の 高さ 0.45〜0.55 → 0.5、白い わの はば＝あたまの はばの 0.45〜0.5 → 0.5、手の 長さ 0.35〜0.4 → 0.36、
//   二のうでの 太さ（毛まで）0.25〜0.3 → 0.25、手くび 0.12 → 0.11、どうの 太さ 0.5〜0.6 → 0.5。
// えだから えだへ わたる とちゅうの すがた。かたから 手までを 1本の ながれに し、足を ひきあげて、体を ななめに して かるく 見せる。
// 毛は 金いろ（くろい フクロテナガザルと 見まちがえない ため。くろい 毛の ものも いる）
const GIB = {
  // 手前の うで・くび・どうを 1本の りんかくに する（うでを あとから つけると かたが ない 絵に なる）
  body: [
    [66, -74], [60, -66.5], [52.7, -58.2], [47, -50], [41.6, -42.5], [33.5, -36], [24, -31], [13, -29.5], [3, -31], [-5, -29], [-13, -21], [-14, -12], [-9, -4],
    [-2, 4], [5, 10.5], [12, 16.5], [19, 23.5], [26, 31.5], [33, 37], [41, 38], [47.5, 34], [51, 26.5], [49.4, 17.6], [43.6, 8.6], [36.5, 0], [31, -7], [29.5, -13],
    [33.5, -18.6], [41, -25], [49, -32.4], [54.5, -40], [62.3, -51.8], [68, -61.5], [72, -69.6],
  ],
  legN: [[38.5, 23], [40.6, 38], [42, 51], [50, 57.4], [62, 61], [73, 63]],
  legNw: [20, 19.4, 14.6, 13, 10.6, 6.4],
  legF: [[29, 23], [12, 25], [-5, 29], [-6, 38], [-2, 50], [3, 61]],
  legFw: [18, 17, 13.6, 12.4, 10, 6.2],
  armF: [[6, -13], [-16, -7.4], [-40, -8.4], [-56, -16], [-68, -22.6], [-80, -29]],
  armFw: [20, 15.4, 12, 11.4, 9.2, 6.2],
  coat: [201, 166, 120],
};
const GIB_FLOW = flowOf([
  [69, -72, 2.1], [57, -55, 2.1], [45, -38, 2.3], [28, -25, 2.6], [10, -28, 3], [8, -20, 2.4], [-6, -10, 1.3], [2, 4, 1], [18, 2, 0.9], [34, 4, 0.9], [14, 15, 0.9], [34, 18, 0.9], [44, 28, 1.2],
  [41, 36, 1.5], [42, 48, 1.1], [52, 58, 0.4], [66, 62, 0.3], [54, -36, 1.9],
]);
const GIB_COAT = () => relief({
  base: GIB.body, step: 1.5, row: 0.9, tol: 3.4, color: GIB.coat, cool: [0.94, 0.84, 0.78], warm: [1.05, 1.02, 0.96],
  over: [{ pts: snake(GIB.legN, GIB.legNw, 30).outline, root: [45, 12, 41, 34], lift: 8, out: 1, sink: 0.2, relief: [
    { e: [40, 48, 6, 6], h: 1.5 }, { L: [[46, 32], [47, 43], [53, 51]], w: 4, h: 1, groove: true }, { e: [57, 56, 8, 4, 0.3], h: 0.8 },
  ] }],
  relief: [
    { e: [12, -24, 10, 9], h: 2.4 }, // かた
    { L: [[25, -32], [22, -23], [15, -16]], w: 5, h: 1, groove: true },
    { L: [[42, -43], [44, -37], [50, -35]], w: 3, h: 0.9, groove: true }, // ひじの 内がわ
    { L: [[30, -12], [25, -8], [18, -10]], w: 4, h: 1.6, groove: true }, // わき
    { e: [2, -6, 9, 7, 0.8], h: 1.8 }, // むね
    { L: [[-4, 0], [10, -2], [22, 4]], w: 5, h: 0.9, groove: true }, // むねと おなかの あいだ
    { e: [18, 14, 9, 8, 0.8], h: 1.2 },
    { L: [[20, 28], [27, 22], [36, 12]], w: 4, h: 1, groove: true }, // こし
    { e: [45, 27, 7, 9], h: 1 },
  ],
  paint: [
    { L: [[10, -30], [20, -20], [32, -4], [44, 12], [49, 26]], w: [6, 7, 7, 7, 6], c: [176, 130, 80], a: 0.55, soft: 0.95 }, // せなかがわ
    { on: 0, L: [[-6, -4], [6, 8], [18, 21], [29, 32]], w: [7, 8, 8, 6], c: [208, 188, 160], a: 0.85, soft: 0.95 }, // おなかは 毛が うすく、はいいろっぽい
    { on: 0, L: [[-12, -14], [0, -16], [12, -16]], w: 6.5, c: [122, 84, 54], a: 0.7, soft: 0.95 }, // あごの 下の かげ
    { on: 0, L: [[14, -25], [30, -30], [45, -42]], w: [7, 6, 4], c: [172, 122, 76], a: 0.5, soft: 0.95 }, // かたから ひじは こい
    { on: 0, L: [[0, -2], [8, 1], [18, 8]], w: 4, c: [166, 126, 88], a: 0.45, soft: 0.95 }, { on: 0, e: [28, 8, 9, 6, 0.8], c: [216, 180, 130], a: 0.5, soft: 0.95 },
    { on: 1, e: [39, 47, 6, 7], c: [172, 124, 78], a: 0.45, soft: 0.95 }, // ひざ
    { on: 0, L: [[63, -71], [50, -53]], w: 5, c: [224, 190, 142], a: 0.5, soft: 0.95 },
    { on: 0, e: [69, -73, 7, 7], c: [238, 226, 206], a: 0.9, soft: 0.8 }, // 手くびから 白く
    { on: 1, e: [75, 64, 9, 9, 0.3], c: [238, 226, 206], a: 0.9, soft: 0.8 },
    { on: 1, L: [[47, 24], [48, 42], [60, 56]], w: 5, c: [178, 132, 84], a: 0.45, soft: 0.95 },
  ],
});
const gibFar = (spine, w, bumps, paint) => relief({ base: snake(spine, w, 30).outline, step: 1.7, row: 1.05, tol: 3.6, color: GIB.coat, cool: [0.92, 0.82, 0.76], dim: 0.9, relief: bumps, paint });
const WHITE_HAND = { color: [222, 214, 203], cool: [0.78, 0.76, 0.79], contrast: 0.74 };
// 右手（前へ のばす）: 長い 4本の ゆびは 先が すこし 下へ まがる。おやゆびは みじかく、手くびの 近くから 出る
const GIB_REACH = () => handRelief({
  ...WHITE_HAND,
  base: snake([[12, 0], [-8, 0], [-26, 2], [-42, 4]], [31, 28, 31, 26], 16).outline,
  digits: [
    [[[-28, -9], [-54, -19], [-78, -21], [-95, -13]], [11, 10, 9, 6.6], 3],
    [[[-32, -2], [-64, -5], [-92, 1], [-107, 14]], [11.6, 10.6, 9.4, 6.8], 5],
    [[[-32, 6], [-61, 7], [-86, 17], [-98, 31]], [11.6, 10.4, 9.2, 6.6], 6],
    [[[-30, 13], [-54, 18], [-73, 29], [-81, 42]], [10.6, 9.4, 8.2, 6], 7],
    [[[-10, 12], [-22, 24], [-35, 32], [-46, 35]], [11, 10.4, 8.6, 6], 8],
  ],
  paint: [{ L: [[-50, 2], [-104, 10]], w: 26, c: [190, 178, 168], a: 0.5, soft: 0.9 }, { e: [8, 0, 14, 22], c: [224, 196, 152], a: 0.5, soft: 0.9 }],
}, 0.5);
const GIB_FOOT = (a) => handRelief({
  ...WHITE_HAND, nail: 2.6,
  base: snake([[12, -8], [4, 2], [-18, 8], [-44, 8], [-60, 9]], [30, 31, 27, 27, 24], 18).outline,
  digits: [
    [[[-50, 0], [-70, -4], [-86, 0], [-95, 8]], [9.6, 9, 8.2, 6], 3],
    [[[-52, 5], [-73, 4], [-89, 9], [-97, 18]], [9.6, 9, 8.2, 6], 4],
    [[[-52, 11], [-70, 13], [-85, 19], [-91, 28]], [9.4, 8.8, 8, 5.8], 5],
    [[[-50, 16], [-64, 20], [-76, 27], [-81, 35]], [9, 8.2, 7.4, 5.6], 6],
    [[[-18, 16], [-32, 28], [-46, 37], [-58, 41]], [13, 12.4, 10.6, 7.6], 7],
  ],
  paint: [{ L: [[-66, 8], [-96, 12]], w: 22, c: [180, 168, 160], a: 0.5, soft: 0.9 }, { e: [8, -4, 16, 20], c: [224, 196, 152], a: 0.6, soft: 0.9 }],
}, a);
const GIB_PALM = () => handRelief({
  ...WHITE_HAND, dim: 0.94,
  base: snake([[-16, 46], [-8, 20], [0, -8], [4, -24]], [32, 36, 42, 40], 16).outline,
  digits: [[[[-20, 30], [-30, 16], [-36, 2], [-35, -12]], [13, 12, 10, 7], 7]],
}, 0);
// ゆびは 4本とも えだの むこうから 手前へ まわす（ゆびの 長さと すきまは そろえない）
const GIB_HOOK = () => handRelief({
  ...WHITE_HAND, nail: 2.8,
  base: snake([[-18, -22], [0, -27], [22, -24]], [15, 17, 14], 14).outline,
  digits: [
    [[[-14, -24], [-22, -22], [-27, -4], [-25, 13]], [12, 12.4, 10.8, 8], 7],
    [[[-3, -28], [-9, -24], [-13, -2], [-11, 19]], [12.4, 12.8, 11, 8], 8],
    [[[10, -28], [5, -23], [2, -1], [4, 17]], [12.4, 12.4, 10.8, 7.8], 7],
    [[[22, -25], [18, -20], [16, -3], [17.4, 10]], [11, 11, 9.6, 7], 6],
  ],
}, 0);
// ---- あたま（100 ばいの ざひょう。0.3 ばいで 置く）----
const GIB_SKULL_OUT = [[-6, -46], [12, -46], [30, -39], [43, -26], [51, -9], [54, 9], [51, 26], [41, 39], [24, 46], [4, 47], [-14, 46], [-28, 41], [-38, 30], [-43, 14], [-45, -2], [-43, -17], [-34, -33], [-21, -42]];
const GIB_SKULL = () => relief({
  base: GIB_SKULL_OUT, step: 2.2, row: 1.3, tol: 3, color: GIB.coat, cool: [0.92, 0.82, 0.76], warm: [1.05, 1.02, 0.96], k: 1.5, puffs: 22, ao: 0.05,
  relief: [
    { L: [[-40, 2], [-33, -14], [-20, -14], [-13, -8], [-4, -15], [7, -12], [11, 3]], w: 4.4, h: 2.4 * 0.9, groove: true, side: 1 }, // 顔の わの 外がわの みぞ（頭の 毛が 顔へ かぶさる）
    { L: [[-36, -4], [-28, -9], [-19, -6]], w: 4, h: -2.6, groove: true }, { L: [[-12, -6], [-3, -9], [6, -3]], w: 4, h: -2.6, groove: true }, // まゆの もり上がり
    { e: [-28, 1.6, 7, 5.6], h: -3.2 }, { e: [-3, 2.4, 7, 5.6], h: -3.2 }, // 目の くぼみ
    { e: [-17, 22, 14, 13], h: 5 }, // 口もとの もり上がり
    { L: [[-16, -2], [-17, 6], [-18.6, 13]], w: 4, h: -2, groove: true }, // はなすじ
    { e: [-19, 14, 6, 4], h: 2.2 }, { L: [[-25, 15], [-27, 20]], w: 2.6, h: 1.4, groove: true }, { L: [[-11.6, 15], [-8.6, 20]], w: 2.6, h: 1.4, groove: true },
    { L: [[-31.6, 26.6], [-25, 27], [-18, 26.6], [-10, 27.2], [-2.6, 26.8]], w: 1.8, h: 1.9, groove: true }, // 口
    { L: [[-25, 31], [-17, 33], [-9, 31]], w: 2.4, h: 1, groove: true },
    { e: [30, 12, 12, 14], h: 2 },
  ],
  paint: [
    { L: [[-40, 14], [-41, -6], [-30, -22], [-13, -24], [6, -22], [19, -6], [20, 16], [10, 36]], w: 8, c: [132, 86, 50], a: 0.72, soft: 0.95 }, // 顔の わの まわりは こい 茶
    { e: [2, -40, 30, 9], c: [222, 184, 130], a: 0.6, soft: 0.95 },
    { e: [34, 6, 6, 9, 0.2], c: [58, 40, 30], a: 0.85, soft: 0.8 }, // 毛に うもれた くろい 耳
    // 白い わ
    { L: [[-37, 24], [-39, 8], [-37, -6], [-28, -12], [-15.6, -7], [-3, -13], [8, -8], [12, 6], [9, 22], [0, 35], [-15, 40], [-29, 36], [-37, 24]], w: 4.6, c: [246, 242, 234], a: 1, soft: 0.5 },
    { e: [-15, 12, 20, 22], c: [240, 236, 228], a: 0.9, soft: 0.3 },
    // くろい ひふ: 目の まわりの 2つの まる＋はな・口もと
    { e: [-28, 2, 9, 8.6], c: [44, 38, 40], a: 1, soft: 0.26 }, { e: [-3, 3, 9.6, 9, 0.2], c: [44, 38, 40], a: 1, soft: 0.26 },
    { e: [-16, 6, 12, 9], c: [48, 42, 44], a: 1, soft: 0.3 }, { e: [-17, 20, 14.6, 12.6], c: [58, 52, 55], a: 1, soft: 0.24 },
    { e: [-19, 17, 6, 4], c: [74, 67, 70], a: 0.7, soft: 0.8 }, { e: [-16.6, 2, 3.4, 9], c: [74, 67, 69], a: 0.6, soft: 0.9 },
    { e: [-28.4, 2, 5.6, 4.6], c: [26, 21, 22], a: 0.8, soft: 0.8 }, { e: [-3, 2.8, 5.8, 4.8], c: [26, 21, 22], a: 0.8, soft: 0.8 },
  ],
});
const GIB_HAIR_HEAD = flowOf([[-4, -40, -1], [-34, -26, -2.5], [20, -36, -0.3], [40, -24, 0.5], [50, 0, 1.1], [44, 24, 1.5], [26, 38, 1.7], [-4, 44, 1.6], [-28, 38, 2], [-43, 12, 2.5], [22, 0, 0.5], [0, -24, -0.9], [22, 20, 1]]);
function gibFace(ctx, R) {
  const inRing = (x, y) => ((x + 15) / 27) ** 2 + ((y - 12) / 29) ** 2;
  // 白い わは 毛の たばで（ぬっただけだと お面に 見える）。わの ふちから 外へ ひろがる
  const ring = (u, v, w, z) => { const a = u * PI * 2; const r = 0.84 + v * 0.3; const [x, y] = [-15 + Math.cos(a) * 25 * r, 12 + Math.sin(a) * 27 * r - (Math.sin(a) < 0 ? 1.5 - 4 * Math.exp(-((Math.cos(a) * 25 + 0.5) ** 2) / 26) * -1 : 0)]; return [x, y, a + (w - 0.5) * 0.7, 2.4 + z * 4.4]; };
  strands(ctx, 3011, 560, 'rgba(250,247,240,0.75)', 0.75, ring);
  strands(ctx, 3012, 170, 'rgba(178,160,138,0.45)', 0.6, ring);
  strands(ctx, 3013, 60, 'rgba(60,48,42,0.6)', 0.9, (u, v, w, z) => [-14.6 + (u - 0.5) * 3, -12 - v * 7, -PI / 2 + (w - 0.5) * 0.7, 3 + z * 4]); // まゆの あいだの くろい 毛
  // はなの あな・口
  shape(ctx, [[-23.4, 15.2], [-21.4, 15], [-20, 17.4], [-20.6, 18.6], [-22.4, 17.4]], '#0b0808');
  shape(ctx, [[-15.6, 15], [-13.4, 15.4], [-14.4, 17.6], [-16.6, 18.8], [-17, 17.4]], '#0b0808');
  stroke(ctx, [[-31.6, 26.4], [-26, 26.8], [-18.4, 26.2], [-10.6, 27], [-3.2, 26.6]], 'rgba(8,6,6,0.85)', 0.9);
  stroke(ctx, [[-27, 29], [-18, 30.2], [-9, 29]], 'rgba(150,140,142,0.3)', 1.2);
  stroke(ctx, [[-21, 12.4], [-18.4, 11.6], [-16, 12.6]], 'rgba(190,182,186,0.35)', 1.4);
  const look = { iris: '#7a4a22', lid: '#0c0808', under: 'rgba(150,136,134,0.55)', open: 0.86 };
  beastEye(ctx, -28, 2.2, 4.2, 0.1, { ...look, flip: -1 });
  beastEye(ctx, -3.4, 3, 4.5, 0.12, look);
}
export const gibbon = {
  group: 'gibbon', level: 2, similar: ['chimp', 'orangutan', 'monkey'],
  box: [-104, -92, 104, 84],
  draw(ctx) {
    const near = once('gib', GIB_COAT);
    const armF = once('gibArm', () => gibFar(GIB.armF, GIB.armFw, [{ e: [-24, -8, 9, 5], h: 1.2 }, { L: [[-38, -15], [-42, -7]], w: 3, h: 0.9, groove: true }], [
      { L: [[-2, -12], [-12, -8]], w: 9, c: [126, 86, 52], a: 0.75, soft: 0.95 }, { L: [[-20, -2], [-42, -4], [-66, -18]], w: 4, c: [172, 126, 78], a: 0.6, soft: 0.95 }, { e: [-81, -29, 8, 7, 0.5], c: [236, 222, 200], a: 0.85, soft: 0.8 }]));
    const legF = once('gibLeg', () => gibFar(GIB.legF, GIB.legFw, [{ e: [-5, 31, 6, 5], h: 1.5 }, { L: [[12, 34], [4, 38], [3, 48]], w: 3.4, h: 1, groove: true }], [
      { L: [[28, 24], [14, 33]], w: 9, c: [120, 82, 50], a: 0.75, soft: 0.95 }, { L: [[6, 36], [5, 54]], w: 4, c: [160, 114, 70], a: 0.6, soft: 0.95 }, { e: [3, 62, 7, 7], c: [236, 222, 200], a: 0.85, soft: 0.8 }]));
    // 手と 足は 先に 描き、手くびの 毛を 上から かぶせる（あとから のせると 手ぶくろに 見える）
    placed(ctx, -80, -29.4, 0.215, () => paintRelief(ctx, once('gibHand', GIB_REACH)));
    placed(ctx, 3.4, 62, 0.2, () => paintRelief(ctx, once('gibFootF', () => GIB_FOOT(-0.75))));
    placed(ctx, 73.4, 63, 0.2, () => paintRelief(ctx, once('gibFootN', () => GIB_FOOT(-2.5))));
    placed(ctx, 72, -81, 0.2, () => paintRelief(ctx, once('gibPalm', GIB_PALM)));
    paintRelief(ctx, armF);
    drawHairs(ctx, once('gibArmH', () => hairs(armF, 1500, 3002, flowOf([[0, -12, 2.9], [-40, -8, 3.4], [-76, -27, 3.7]]), { len: 3.2 })), 0.22, 0.5);
    cuff(ctx, 3022, 60, [-74, -26], [-83, -30.4], 6, 2.2, ['rgba(246,238,224,0.8)', 'rgba(190,166,136,0.6)', 'rgba(222,198,162,0.8)']);
    paintRelief(ctx, legF);
    cuff(ctx, 3023, 60, [1.6, 56], [3.6, 64.6], 6, 2.2, ['rgba(246,238,224,0.8)', 'rgba(190,166,136,0.6)', 'rgba(222,198,162,0.8)']);
    drawHairs(ctx, once('gibLegH', () => hairs(legF, 1400, 3003, flowOf([[20, 26, 3], [-4, 34, 1.8], [3, 56, 1.4]]), { len: 3 })), 0.22, 0.5);
    for (const [R, key, f, n] of [[armF, 'gibArmF', flowOf([[0, -12, 2.9], [-40, -8, 3.4], [-76, -27, 3.7]]), 800], [legF, 'gibLegF', flowOf([[20, 26, 3], [-4, 34, 1.8], [3, 56, 1.4]]), 650]]) drawHairs(ctx, once(key, () => fringe(R, n, 3004, f, { len: 2.4, out: 0.4 })), 0.22, 0.75);
    paintRelief(ctx, near);
    cuff(ctx, 3021, 60, [66, -67], [71, -76], 6.2, 2.2, ['rgba(250,244,232,0.8)', 'rgba(196,176,150,0.6)', 'rgba(226,206,172,0.8)']);
    drawHairs(ctx, once('gibHair', () => hairs(near, 9500, 3001, GIB_FLOW, { len: 3.4 })), 0.22, 0.5);
    drawHairs(ctx, once('gibFringe', () => fringe(near, 1800, 3005, GIB_FLOW, { len: 2.5, out: 0.4, keep: (x, y) => (y < -74 ? 0.3 : y > 32 && x > 32 && x < 47.6 ? 0 : 1) }).concat(fringe(near, 700, 3006, GIB_FLOW, { len: 2.5, out: 0.4, form: 1, keep: (x, y) => (y < 34 ? 0 : 1) }))), 0.22, 0.75);
    cuff(ctx, 3024, 60, [68, 62], [76.6, 63.6], 6, 2.2, ['rgba(246,238,224,0.8)', 'rgba(190,166,136,0.6)', 'rgba(222,198,162,0.8)']);
    // つかむ 手: てのひらは えだの むこう、ゆびは えだの 上から 手前へ かぶさる
    twig(ctx, [[32, -79], [52, -82.4], [74, -81.6], [102, -86]], [2.4, 4.8, 4.8, 3], 3050);
    placed(ctx, 72, -81, 0.2, () => paintRelief(ctx, once('gibHook', GIB_HOOK)));
    // あたま
    const skull = once('gibSkull', GIB_SKULL);
    placed(ctx, -12, -28, 0.31, () => {
      paintRelief(ctx, skull);
      drawHairs(ctx, once('gibHeadH', () => hairs(skull, 4200, 3008, GIB_HAIR_HEAD, { len: 7, where: (x, y) => (((x + 15) / 27) ** 2 + ((y - 12) / 29) ** 2 < 1 ? 0 : 1) })), 0.5, 0.55);
      drawHairs(ctx, once('gibHeadF', () => fringe(skull, 3200, 3007, GIB_HAIR_HEAD, { len: 8, out: 0.35, inset: 11, spread: 0.9, keep: (x, y) => (((x + 15) / 27) ** 2 + ((y - 12) / 29) ** 2 < 0.92 ? 0 : 1) })), 0.5, 0.8);
      gibFace(ctx, skull);
    });
  },
};

// ---------- フクロテナガザル ----------
// まえの 絵は テナガザルと 同じ しせいで、のどに つやつやの ももいろの 玉が くっついて 見えた。
// 写真で はかった 比（かた〜しりを 1 と する）→ この 絵:
//   うで（かた〜ゆびさき）1.5〜1.65（まがった うでを つないで はかった）→ 1.7、足 1.2〜1.3 → 1.2、あたま（毛まで）の はば 0.5 → 0.5、かたの はば 0.6〜0.7 → 0.7、
//   二のうでの 太さ（長い 毛まで）0.25〜0.3 → 0.27、ふくろの さしわたし＝あたまの 0.9〜1 → 0.9、目は 小さく 口もとの すぐ 上、はなは 平たく 広い。
// えだに すわり、両うでを よこへ 大きく ひろげて 左右の えだを つかみ、あごを 上げて うたう。ふくろは うでと あごの あいだの 白い ところへ 出して、かげだけでも わかる ように した。
// くろい 毛は まっくろに ぬらず、日の あたる ところを はい茶、かげを 青みの くろに して まるみを 出す
const SIA = {
  coat: [39, 38, 42],
  // あたまの うしろ → かた → せなか → しり → おなか → むね → くび。手前の うでと あしは over、おくの うでと あしは うしろ
  body: [
    [2, -36], [13, -30], [22, -22], [28, -12], [29, 0], [27, 14], [25, 28], [26, 42], [26, 54], [20, 63], [8, 67], [-4, 66], [-13, 60], [-17, 50], [-17, 36], [-18, 22], [-23, 9], [-27, -4],
    [-26, -16], [-20, -26], [-10, -34],
  ],
  armN: [[13, -9], [34, -9], [54, -11], [71, -17], [81, -29], [86.4, -45], [90, -60], [92.4, -72]],
  armNw: [26, 23, 20, 18, 16.6, 16, 13, 9.4],
  armF: [[-14, -6], [-34, 2], [-52, 5.6], [-70, 2.6], [-83, -10], [-89.6, -27], [-94, -45], [-96.4, -59]],
  armFw: [28, 22, 19, 17.4, 16, 15.4, 12.6, 9],
  legN: [[11, 51], [34, 38], [52, 28], [57, 37], [53.4, 50], [48, 62]],
  legNw: [26, 24, 19, 18, 15, 10],
  legF: [[-2, 52], [-22, 41], [-39, 32], [-44, 40], [-40, 53], [-35, 64]],
  legFw: [28, 24, 18, 17, 14, 9.6],
};
const SIA_LIGHT = { cool: [0.8, 0.88, 1.12], warm: [1.3, 1.26, 1.22], contrast: 0.78, ao: 0.07 };
const SIA_FLOW = flowOf([
  [0, -28, 1.6], [16, -24, 0.6], [30, -4, 1.3], [32, 30, 1.5], [22, 58, 1.9], [0, 60, 1.6], [-16, 40, 1.5], [-22, 0, 1.5], [0, 0, 1.6], [6, 30, 1.5],
  [34, -6, 0.8], [58, -8, 0.9], [74, -19, 0.6], [84, -37, 1.5], [90, -60, 1.9], [34, 44, 2.6], [50, 34, 0.9], [55, 46, 1.8], [50, 60, 1.9],
]);
const SIA_COAT = () => relief({
  base: SIA.body, step: 1.7, row: 1, tol: 3, color: SIA.coat, ...SIA_LIGHT, far: 4,
  over: [
    { pts: snake(SIA.armN, SIA.armNw, 36).outline, root: [14, -12, 36, -10], lift: 9, out: 0.9, sink: 0.25, relief: [
      { e: [26, -14, 10, 9], h: 2 }, { L: [[67, -25], [72, -18], [78, -14]], w: 4, h: 1.2, groove: true }, { e: [80, -24, 6, 7], h: 1.4 }, { L: [[30, -5], [48, -5], [64, -9]], w: 5, h: 0.9, groove: true },
    ] },
    { pts: snake(SIA.legN, SIA.legNw, 34).outline, root: [10, 54, 34, 38], lift: 11, out: 0.8, sink: 0.2, relief: [
      { e: [52, 33, 7, 7], h: 2 }, { L: [[38, 50], [44, 44], [46, 54]], w: 3.4, h: 1, groove: true },
    ] },
  ],
  relief: [
    { e: [-12, 0, 11, 12], h: 2.4 }, { e: [12, 0, 11, 12], h: 2.4 }, // ひろい むね
    { L: [[0, -14], [0, 2], [1, 14]], w: 4, h: 1.1, groove: true },
    { L: [[-20, 16], [-4, 20], [16, 18], [28, 12]], w: 5, h: 1.2, groove: true },
    { e: [4, 40, 16, 16], h: 2 },
  ],
  paint: [
    { on: 0, e: [2, 38, 15, 22], c: [58, 52, 51], a: 0.6, soft: 0.95 }, // おなかは 毛が うすく 茶いろっぽい
    { on: 0, e: [-4, -14, 18, 8], c: [20, 18, 20], a: 0.6, soft: 0.95 },
  ],
});
const siaFar = (spine, w, bumps, paint) => relief({ base: snake(spine, w, 34).outline, step: 1.9, row: 1.15, tol: 3.2, color: SIA.coat, ...SIA_LIGHT, dim: 0.86, relief: bumps, paint });
const DARK_HAND = { color: [52, 48, 49], cool: [0.84, 0.88, 1.02], warm: [1.3, 1.25, 1.22], contrast: 0.8, nailColor: [24, 21, 22] };
const SIA_FOOT = (a, flip) => handRelief({
  ...DARK_HAND, nail: 2.8,
  base: snake([[14, -14], [6, -2], [-14, 6], [-38, 8], [-54, 9]], [34, 34, 30, 29, 25], 18).outline,
  digits: [
    [[[-46, 2], [-64, -3], [-80, 1], [-87, 14]], [10.4, 10, 9.4, 7], 3],
    [[[-46, 7], [-66, 4], [-83, 9], [-89, 22]], [10.4, 10, 9.4, 7], 4], // なかの 2本（2ばんめと 3ばんめ）は 水かきの ように くっつく
    [[[-46, 13], [-63, 13], [-78, 19], [-82, 31]], [10, 9.6, 8.8, 6.6], 5],
    [[[-44, 18], [-57, 21], [-68, 27], [-71, 37]], [9.6, 9, 8, 6], 6],
    [[[-14, 16], [-24, 28], [-34, 38], [-42, 46]], [14, 13.6, 12, 8.6], 7],
  ],
}, a, flip);
const SIA_PALM = (a) => handRelief({
  ...DARK_HAND, dim: 0.85,
  base: snake([[0, 50], [0, 24], [0, -6], [0, -24]], [40, 42, 44, 40], 16).outline,
  digits: [[[[-16, 32], [-27, 18], [-33, 2], [-31, -12]], [15, 14, 12, 8], 7]],
}, a);
const SIA_HOOK = (a) => handRelief({
  ...DARK_HAND,
  base: snake([[-20, -22], [0, -27], [22, -23]], [17, 19, 16], 14).outline,
  digits: [
    [[[-16, -24], [-23, -20], [-27, -2], [-24, 15]], [13.4, 13.6, 12, 9], 7],
    [[[-4, -28], [-9, -23], [-12, 0], [-9, 21]], [13.8, 14, 12.2, 9], 8],
    [[[9, -28], [5, -22], [3, 1], [6, 19]], [13.8, 13.8, 12, 8.8], 7],
    [[[22, -25], [18, -19], [17, -2], [20, 11]], [12.4, 12.2, 10.6, 8], 6],
  ],
}, a);
// ---- あたま: あごを 上げて うたう。顔は ななめ左むき。正面むきの 形で つくり、TILT だけ まわして あごを 上げる ----
const TILT = 0.2;
const tilt = (L) => L.map(([x, y]) => [x * Math.cos(TILT) - y * Math.sin(TILT), x * Math.sin(TILT) + y * Math.cos(TILT)]);
const SIA_SKULL = () => relief(turned({
  base: [
    [-10, -42], [8, -44], [26, -41], [40, -32], [50, -16], [55, 4], [54, 24], [46, 40], [30, 49], [12, 50], [-6, 48], [-20, 45], [-32, 41], [-42, 36], [-50, 28], [-53, 18], [-50, 8],
    [-46, 0], [-45, -6], [-48, -12], [-43, -22], [-28, -33],
  ],
  step: 2.1, row: 1.3, tol: 2.8, color: SIA.coat, ...SIA_LIGHT, k: 1.5, puffs: 22, ao: 0.06,
  relief: [
    { L: [[-48, -14], [-37, -19], [-24, -16], [-9, -18], [7, -10]], w: 4, h: -3.4, groove: true }, // まゆの ひさし
    { e: [-36, -8, 7, 5], h: -3.4 }, { e: [-8, -6.6, 7.6, 5.4], h: -3.4 },
    { L: [[-25, -12], [-27, -5], [-28, 1]], w: 3.6, h: -2, groove: true }, // はなすじ
    { e: [-28, 4, 10, 4.6], h: 2.8 }, { e: [-27, 20, 22, 18], h: 5 }, // 平たく ひろい はな・前へ 出た 口もと
    { L: [[-41, 0], [-45, 8], [-46, 18]], w: 2.6, h: 1, groove: true }, { L: [[-16, 0], [-6, 8], [-2, 20]], w: 3, h: 1.6, groove: true }, // はなの わきから ほおへの しわ
    { L: [[-46, 15], [-37, 9.6], [-28, 9], [-18, 10.6], [-9, 17]], w: 2, h: -1.4, groove: true }, { L: [[-45, 27], [-37, 33.6], [-28, 36], [-18, 33.4], [-9, 26]], w: 2, h: -1.4, groove: true }, // くちびる
    { e: [30, 14, 16, 20], h: 2.4 },
  ],
  paint: [
    { e: [-23, 5, 24, 16], c: [66, 61, 63], a: 0.95, soft: 0.35 }, { e: [-27, 22, 23, 19], c: [116, 106, 99], a: 1, soft: 0.4 }, // ひふは くろっぽく、口の まわりは はい茶の みじかい 毛
    { e: [-28, 4, 11, 5], c: [74, 68, 70], a: 0.9, soft: 0.6 },
    { e: [-36, -8, 7.4, 6], c: [30, 27, 30], a: 0.9, soft: 0.8 }, { e: [-8, -6.4, 8, 6.2], c: [30, 27, 30], a: 0.9, soft: 0.8 },
    { L: [[-40, 38], [-26, 42], [-8, 38]], w: 4, c: [84, 75, 71], a: 0.8, soft: 0.9 },
  ],
}, TILT));
const SIA_HAIR_HEAD = turnFlow(flowOf([[-10, -40, -0.6], [-38, -26, -1.6], [20, -40, 0.1], [44, -20, 0.9], [53, 10, 1.4], [44, 38, 1.7], [18, 48, 1.7], [12, -14, 0], [20, 20, 1.1], [-2, 42, 1.7]]), TILT);
const siaBare = (x, y) => { const [u, v] = [x * Math.cos(TILT) + y * Math.sin(TILT), y * Math.cos(TILT) - x * Math.sin(TILT)]; return ((u + 23) / 24) ** 2 + ((v - 4) / 15) ** 2 < 1 || ((u + 27) / 24) ** 2 + ((v - 22) / 21) ** 2 < 1; };
function siaFace(ctx, R) {
  const T = (L) => tilt(L);
  // 口の まわりの みじかい 毛（はい茶）。口から 外へ むかう
  const beard = (u, v, w, z) => { const a = u * PI * 2; const r = 1.1 + v * 0.55; const [[x, y]] = T([[-28 + Math.cos(a) * 16 * r, 22 + Math.sin(a) * 12.6 * r]]); const d = a + TILT + (w - 0.5) * 0.8; const l = 1.6 + z * 2.6; return x > R.area[0] + 5 && R.deep(x + Math.cos(d) * l, y + Math.sin(d) * l) && [x, y, d, l]; };
  strands(ctx, 4031, 420, 'rgba(186,172,158,0.36)', 0.5, beard);
  strands(ctx, 4032, 260, 'rgba(40,34,34,0.4)', 0.5, beard);
  // 口: うたって いるので まるく 大きく あける。中は くらく、くちびるを 前へ つき出す
  const mouth = T([[-40.6, 21], [-37, 15], [-29, 12.6], [-21, 14], [-16.6, 19], [-16, 26], [-20.6, 32], [-28.6, 34.4], [-36, 32.4], [-40.4, 27]]);
  shape(ctx, mouth, '#120b0c');
  within(ctx, mouth, () => {
    shape(ctx, T([[-39, 35], [-35.6, 28], [-28.6, 26], [-22, 28], [-18, 34], [-28, 40]]), lgrad(ctx, 0, 16, 0, 32, ['#70494b', '#402628']));
    shape(ctx, T([[-36.6, 12], [-36, 16], [-32.6, 16.6], [-28.6, 16], [-24, 16.6], [-20.4, 16.4], [-20.4, 12]]), 'rgba(168,156,142,0.5)'); // 上の 歯は すこしだけ 見せる（とがらせて ならべると うなって いる 顔に 見えた）
    stroke(ctx, T([[-39, 15.4], [-28.6, 13.6], [-18, 15.6]]), 'rgba(18,11,12,0.6)', 2);
  });
  stroke(ctx, T([[-41.4, 21.6], [-37.8, 14.4], [-29, 11.6], [-20.4, 13], [-15.6, 19]]), 'rgba(62,53,54,0.8)', 1.9);
  stroke(ctx, T([[-41.2, 26.6], [-36.6, 33.2], [-28.6, 35.6], [-20, 33], [-15.2, 26.4]]), 'rgba(70,59,59,0.8)', 2.2);
  stroke(ctx, T([[-37, 13], [-33, 11], [-28, 10.2], [-22.6, 11.2]]), 'rgba(190,176,166,0.35)', 1.1);
  stroke(ctx, T([[-35, 34.6], [-28.6, 36.4], [-22, 34.4]]), 'rgba(180,166,158,0.4)', 1.1);
  // まゆの 上から たれる くろい 毛（ひたいが 広く 見えると ひとの 顔に なる）
  const brow = (u, v, w, z) => { const [[x, y]] = T([[mix(-46, 8, u), -21.6 + 20 * (u - 0.45) ** 2 + v * 5]]); return x > R.area[0] + 6 && [x, y, TILT + PI * 0.62 - u * 0.9 + (w - 0.5) * 0.7, 2.4 + z * 3]; };
  strands(ctx, 4033, 220, '#1c1a1d', 0.7, brow);
  strands(ctx, 4034, 110, 'rgba(92,86,92,0.7)', 0.5, brow);
  // 平たい はなの あな
  shape(ctx, T([[-36.4, 5], [-34, 2.8], [-31.4, 3.4], [-31, 5.4], [-33.6, 6.4]]), '#080606');
  shape(ctx, T([[-25, 3.6], [-22, 3], [-19, 5.4], [-21.6, 6.8], [-24.8, 5.8]]), '#080606');
  stroke(ctx, T([[-33, 0.6], [-28, -0.6], [-22.6, 0.8]]), 'rgba(180,170,172,0.3)', 1.5);
  const look = { iris: '#6a4226', lid: '#0c0808', under: 'rgba(156,142,140,0.5)', open: 0.74 };
  const [[lx, ly], [rx, ry]] = T([[-36, -7.4], [-8.4, -6]]);
  beastEye(ctx, lx, ly, 3.7, TILT + 0.1, { ...look, flip: -1 });
  beastEye(ctx, rx, ry, 4.2, TILT + 0.1, look);
  for (const L of [[[-44, -2], [-38, 0.4], [-32, -1]], [[-14, 0.8], [-8, 2.2], [-3, 1]], [[-14, 3.6], [-9, 4.8], [-5, 4]]]) stroke(ctx, T(L), 'rgba(20,16,18,0.3)', 0.6); // 目の 下の しわ
}
// のどの ふくろ: うすい ひふの 玉。つけねで しわが よって のどへ つながる
const SIA_SAC_OUT = [[-18, -38], [0, -42], [20, -38], [36, -27], [45, -10], [46, 9], [38, 26], [22, 38], [0, 42], [-22, 38], [-40, 25], [-49, 6], [-49, -12], [-42, -26], [-31, -34]];
const SIA_SAC = () => relief({
  base: SIA_SAC_OUT, step: 2.6, row: 1.5, tol: 2.6, color: [136, 119, 115], cool: [0.62, 0.58, 0.62], warm: [1.1, 1.07, 1.05], contrast: 0.72, k: 1.5, puffs: 26, ao: 0.03,
  relief: [[-34, -32, -26, -12], [-22, -38, -19, -14], [-8, -42, -7, -10], [6, -42, 5, -12], [20, -39, 15, -12], [33, -30, 24, -10]].map(([x, y, u, v], i) => ({ L: [[x, y], [(x + u) / 2 + (i % 2 ? 2 : -2), (y + v) / 2], [u, v]], w: 2.8, h: 1.5, groove: true })),
  paint: [
    { L: [[-46, -22], [-18, -38], [14, -40], [42, -22]], w: [6, 11, 13, 12], c: [66, 54, 54], a: 0.9, soft: 0.95 }, // つけねは くらく、のどの ひふへ つづく
    { e: [-20, 0, 20, 15], c: [160, 141, 134], a: 0.45, soft: 0.95 }, { e: [4, 28, 34, 12], c: [112, 90, 90], a: 0.55, soft: 0.95 }, { e: [40, 4, 10, 26], c: [92, 76, 76], a: 0.6, soft: 0.95 },
  ],
});
function sacVeins(ctx) {
  const V = [
    [[-24, -34], [-28, -20], [-24, -6], [-30, 8], [-26, 20]], [[-26, -14], [-36, -6], [-38, 4]], [[-2, -40], [-4, -24], [4, -10], [0, 4], [8, 16]], [[2, -12], [14, -4], [16, 8]],
    [[22, -36], [26, -20], [22, -6], [30, 8]], [[-4, -22], [-12, -12], [-12, -2]], [[25, -16], [35, -8], [37, 4]],
  ];
  V.forEach((L, i) => stroke(ctx, L, i % 3 ? 'rgba(86,56,66,0.2)' : 'rgba(80,54,70,0.26)', i % 3 ? 0.6 : 0.9));
}
export const siamang = {
  group: 'gibbon', level: 2, similar: ['gibbon', 'chimp', 'orangutan'],
  box: [-116, -88, 116, 84],
  draw(ctx) {
    const near = once('sia', SIA_COAT);
    const armF = once('siaArm', () => siaFar(SIA.armF, SIA.armFw, [{ e: [-83, -6, 6, 7], h: 1.4 }, { L: [[-69, 9], [-74, -1], [-73, -11]], w: 4, h: 1, groove: true }], [{ L: [[-20, -8], [-34, -4]], w: 11, c: [16, 15, 18], a: 0.7, soft: 0.95 }]));
    const legF = once('siaLeg', () => siaFar(SIA.legF, SIA.legFw, [{ e: [-39, 37, 7, 7], h: 1.8 }, { L: [[-26, 53], [-32, 47], [-33, 56]], w: 3.4, h: 1, groove: true }], [{ L: [[-4, 54], [-20, 48]], w: 10, c: [16, 15, 18], a: 0.7, soft: 0.95 }]));
    twig(ctx, [[-70, 72], [-30, 74], [10, 71.4], [50, 71.2], [84, 74]], [2.6, 5.6, 5.6, 3], 4050);
    // 足は えだを つかむ。足くびの 毛は あとから かぶせる
    placed(ctx, -35.4, 66, 0.22, () => paintRelief(ctx, once('siaFootF', () => SIA_FOOT(-0.1, 1))));
    placed(ctx, 48.6, 65, 0.22, () => paintRelief(ctx, once('siaFootN', () => SIA_FOOT(PI + 0.1, -1))));
    placed(ctx, -98.6, -68, 0.22, () => paintRelief(ctx, once('siaPalmF', () => SIA_PALM(-0.2))));
    placed(ctx, 94.6, -80, 0.22, () => paintRelief(ctx, once('siaPalmN', () => SIA_PALM(0.15))));
    const fArm = flowOf([[-20, -6, 2.6], [-54, 4, 2.4], [-80, -8, 2.2], [-89, -28, 1.5], [-96, -56, 1.3]]);
    const fLeg = flowOf([[-10, 48, 2.6], [-36, 34, 2], [-42, 46, 1.4], [-36, 62, 1.2]]);
    for (const [R, f, k, n] of [[armF, fArm, 'siaArmH', 2900], [legF, fLeg, 'siaLegH', 1900]]) {
      paintRelief(ctx, R);
      drawHairs(ctx, once(k, () => hairs(R, n, 4002, f, { len: 5.4, light: 0.5, dark: 0.4 })), 0.3, 0.55);
      drawHairs(ctx, once(k + 'F', () => fringe(R, n * 0.6, 4003, f, { len: 4.4, out: 0.25, inset: 2.6, spread: 0.9 })), 0.26, 1);
    }
    paintRelief(ctx, near);
    drawHairs(ctx, once('siaHair', () => hairs(near, 11000, 4001, SIA_FLOW, { len: 6, light: 0.5, dark: 0.4 })), 0.32, 0.5);
    drawHairs(ctx, once('siaF0', () => fringe(near, 1500, 4004, SIA_FLOW, { len: 5, out: 0.2, inset: 3, spread: 1, keep: (x, y) => ((x > 24 && y < 0) || (x > 8 && y > 30 && !(y > 58 && x < 23)) ? 0 : y > 58 ? 0.7 : 1) })), 0.26, 1);
    drawHairs(ctx, once('siaF1', () => fringe(near, 2000, 4005, SIA_FLOW, { len: 5, out: 0.25, inset: 2.6, spread: 0.9, form: 1, keep: (x) => (x < 30 ? 0 : 1) })), 0.26, 1);
    drawHairs(ctx, once('siaF2', () => fringe(near, 1200, 4006, SIA_FLOW, { len: 4.4, out: 0.25, inset: 2.6, spread: 0.9, form: 2, keep: (x) => (x < 34 ? 0 : 1) })), 0.26, 1);
    for (const [x, y, k] of [[-98.6, -68, 'F'], [94.6, -80, 'N']]) {
      twig(ctx, k === 'F' ? [[-113.6, -60], [-102.6, -67.4], [-90.6, -73], [-76, -75]] : [[70, -75], [84, -78.6], [98.6, -80.6], [113.6, -77]], [2.4, 4.8, 4.6, 2.6], 4060);
      placed(ctx, x, y, 0.22, () => paintRelief(ctx, once('siaHook' + k, () => SIA_HOOK(k === 'F' ? -0.45 : -0.1))));
    }
    // ふくろ → あたま（あごの 毛が ふくろの つけねに かかる）
    placed(ctx, -20.5, -19.5, 0.375, () => { paintRelief(ctx, once('siaSac', SIA_SAC)); within(ctx, SIA_SAC_OUT, () => sacVeins(ctx)); });
    // のどと むねの 毛が ふくろの ふちに かかる（かからないと 玉を のせただけに 見える）
    strands(ctx, 4041, 150, '#1b191c', 0.3, (u, v, w, z) => { const a = -0.9 + u * 2; return [-19.5 + Math.cos(a) * (17.6 + v * 2), -19 + Math.sin(a) * (15.8 + v * 2), a + PI + (w - 0.5) * 0.9 + 0.9, 1.6 + z * 2.8]; });
    strands(ctx, 4042, 60, 'rgba(92,86,92,0.8)', 0.24, (u, v, w, z) => { const a = -0.9 + u * 2; return [-19.5 + Math.cos(a) * (17.8 + v * 2), -19 + Math.sin(a) * (16 + v * 2), a + PI + (w - 0.5) * 0.9 + 0.9, 1.4 + z * 2.4]; });
    const skull = once('siaSkull', SIA_SKULL);
    placed(ctx, -3, -49, 0.38, () => {
      paintRelief(ctx, skull);
      drawHairs(ctx, once('siaHeadH', () => hairs(skull, 4000, 4008, SIA_HAIR_HEAD, { len: 10, light: 0.5, dark: 0.4, where: (x, y) => (siaBare(x, y) ? 0 : 1) })), 0.6, 0.5);
      drawHairs(ctx, once('siaHeadF', () => fringe(skull, 2900, 4007, SIA_HAIR_HEAD, { len: 11, out: 0.3, inset: 9, spread: 0.9, keep: (x, y) => (siaBare(x, y) ? 0 : 1) })), 0.6, 1);
      siaFace(ctx, skull);
    });
  },
};

export const SPECIES = { gibbon, siamang };
export const MARK_POINTS = {
  gibbon: [[46, -40, 1], [-90, -34, -1], [-25.5, -19, -1], [50, 30, 1]],
  siamang: [[-30, -15, -1], [20, 30, 1], [72, -19, 1], [20.5, 61, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
