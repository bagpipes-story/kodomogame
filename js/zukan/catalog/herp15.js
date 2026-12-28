// catalog/herp15.js — はちゅうるい・りょうせいるいの ずかん画（v0.55.0 で 足す 分）。
// アシナシトカゲ・サイドワインダー・セイブシシバナヘビ・ガボンアダー。どれも あしの ない 長い からだなので、
// すがた（まがりかた）・ふとさ・あたまの 形を 種類ごとに 写真で はかって 決め、4つの かげが 似ない ように する。
// もようは 1まい 1まいの うろこの 色で 描く（ほんものの ヘビも、もようの ふちは うろこの 形で ぎざぎざに なる。
// 形を ぬって あみめを かぶせる 前の やりかたより、シールを はった 感じが しない）。
import { PI, shape, stroke, oval, within, lgrad, mEye, seeded, trace } from '../draw.js';

const TAU = PI * 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => ((a % TAU) + TAU) % TAU;

// 1回だけ 計算して おぼえて おく（うろこの 場所を もとめるのが 重い。ぬるのは 毎回）
const store = new Map();
function memo(key, make) {
  if (!store.has(key)) store.set(key, make());
  return store.get(key);
}

// 表（[t, 値] の ならび）を なめらかに つなぐ（ふとさ）
const curve = (tab) => (t) => {
  let i = 0;
  while (i < tab.length - 2 && t > tab[i + 1][0]) i++;
  const [t0, v0] = tab[i];
  const [t1, v1] = tab[i + 1];
  const h = t1 - t0;
  const u = clamp((t - t0) / h, 0, 1);
  const slope = (j) => {
    const a = tab[Math.max(0, j - 1)];
    const b = tab[Math.min(tab.length - 1, j + 1)];
    return (b[1] - a[1]) / (b[0] - a[0] || 1);
  };
  const m0 = slope(i) * h;
  const m1 = slope(i + 1) * h;
  return (2 * u ** 3 - 3 * u ** 2 + 1) * v0 + (u ** 3 - 2 * u ** 2 + u) * m0 + (-2 * u ** 3 + 3 * u ** 2) * v1 + (u ** 3 - u ** 2) * m1;
};

// まがりの 内がわで りんかくが 小さな 輪に なって 交わる ところを、交わる 点に まとめて けす（点の 数は かえない）
function untangle(P, span = 30) {
  const n = P.length;
  const cut = (a, b, c, d) => {
    const rx = b[0] - a[0];
    const ry = b[1] - a[1];
    const sx = d[0] - c[0];
    const sy = d[1] - c[1];
    const den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den;
    const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + ry * t] : null;
  };
  for (let i = 0; i < n - 3; i++) {
    for (let j = Math.min(n - 2, i + span); j >= i + 2; j--) {
      const X = cut(P[i], P[i + 1], P[j], P[j + 1]);
      if (X) {
        for (let k = i + 1; k <= j; k++) P[k] = X;
        i = j;
        break;
      }
    }
  }
  return P;
}

// 芯の 道: 出発の 場所 [X, Z] と むき（度）から、[すすむ 長さ, まがる 角度, そこでの 高さ] を つないで 点の ならびに する。
// 点を 手で おくと まがりの 半径が からだの はばより 小さく なり、うちがわの うろこが 1点に つぶれて ホースを 折った ように 見えた。
// 長さと 角度で きめれば、半径（長さ ÷ 角度）が からだの はばの 半分の 1.4ばいより 小さく ならない ように えらべる
function course([x, z], deg, segs, h0 = 0) {
  const pts = [[x, h0, z]];
  let a = (deg * PI) / 180;
  let h = h0;
  for (const [len, turn, h1 = h] of segs) {
    const n = Math.max(1, Math.round(len / 3.2));
    for (let i = 1; i <= n; i++) {
      a += (turn * PI) / 180 / n / 2;
      x += (Math.cos(a) * len) / n;
      z += (Math.sin(a) * len) / n;
      a += (turn * PI) / 180 / n / 2;
      pts.push([x, h + ((h1 - h) * i) / n, z]);
    }
    h = h1;
  }
  return pts;
}

// ひかり（左上の 手前から さす やわらかい 光。ほかの 絵と 同じ むき）
const SUN = unit([-0.42, 0.84, 0.34]);

// ---------- 立体の からだ ----------
// ctrl = 芯の 点 [X（右）, はらの 高さ, Z（手前）]。size = [どこ（0 = 首、1 = しっぽの 先）, よこの 半分, たての 半分]。
// pitch = 見おろす 角度。roll(t) = 芯の まわりに ねじる 量（よこがわ・おなかを こちらへ むける）。
// th = まわりの 角度（0 が せなかの まんなか、PI が おなかの まんなか）
function tube({ ctrl, size, n = 200, pitch = 0.75, roll = null, tangle = 30, tipCap = 1, smooth = 24 }) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const proj = ([X, Y, Z]) => [X, Z * sp - Y * cp];
  const D = [0, sp, cp]; // 見る 人の ほうへ むかう むき
  const dense = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < 16; k++) {
      const t = k / 16;
      dense.push([0, 1, 2].map((q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t * t * t)));
    }
  }
  dense.push(ctrl[ctrl.length - 1]);
  const acc = [0];
  for (let i = 1; i < dense.length; i++) acc.push(acc[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1], dense[i][2] - dense[i - 1][2]));
  const total = acc[acc.length - 1];
  const Wf = curve(size.map(([t, w]) => [t, w]));
  const Hf = curve(size.map(([t, , h]) => [t, h]));
  const C = [];
  const W = [];
  const H = [];
  const lift = [];
  for (let i = 0, j = 1; i < n; i++) {
    const s = (total * i) / (n - 1);
    while (j < acc.length - 1 && acc[j] < s) j++;
    const u = (s - acc[j - 1]) / (acc[j] - acc[j - 1] || 1);
    const c = [0, 1, 2].map((q) => dense[j - 1][q] + (dense[j][q] - dense[j - 1][q]) * u);
    W.push(Wf(i / (n - 1)));
    H.push(Hf(i / (n - 1)));
    lift.push(c[1]);
    c[1] += H[i]; // はらが じめん（または 下の からだ）に のる
    C.push(c);
  }
  // 芯を ならす（点の ところで まがりが 急に かわると、うちがわの ふちが かくかく した）
  for (let k = 0; k < smooth; k++) {
    for (let i = 1, prev = C[0]; i < n - 1; i++) {
      const cur = C[i];
      C[i] = [0, 1, 2].map((q) => (prev[q] + cur[q] * 2 + C[i + 1][q]) / 4);
      prev = cur;
    }
  }
  const T = C.map((c, i) => {
    const a = C[Math.max(0, i - 1)];
    const b = C[Math.min(n - 1, i + 1)];
    return unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  });
  // せなかは いつも 上（じめんに ねて いる ヘビなので、まがっても せなかが 横に たおれない）
  const Nn = T.map((t, i) => {
    let v = unit([-t[1] * t[0], 1 - t[1] * t[1], -t[1] * t[2]]);
    const a = roll ? roll(i / (n - 1)) : 0;
    if (a) {
      const b = cross(t, v);
      v = [0, 1, 2].map((q) => v[q] * Math.cos(a) + b[q] * Math.sin(a));
    }
    return v;
  });
  const B = T.map((t, i) => cross(t, Nn[i]));
  const th1 = C.map((_, i) => Math.atan2(-dot(Nn[i], D) / H[i], dot(B[i], D) / W[i]));
  const P0 = C.map(proj);
  const PN = Nn.map((v, i) => proj(v.map((q) => q * H[i])));
  const PB = B.map((v, i) => proj(v.map((q) => q * W[i])));
  const S = (i, th) => {
    const c = Math.cos(th);
    const s = Math.sin(th);
    return [P0[i][0] + PN[i][0] * c + PB[i][0] * s, P0[i][1] + PN[i][1] * c + PB[i][1] * s];
  };
  // 芯の とちゅう（u は 小数）
  const Sf = (u, th) => {
    const v = clamp(u, 0, n - 1);
    const i = Math.min(n - 2, Math.floor(v));
    const a = S(i, th);
    const b = S(i + 1, th);
    return [a[0] + (b[0] - a[0]) * (v - i), a[1] + (b[1] - a[1]) * (v - i)];
  };
  const seen = (i, th, m = 0) => {
    const d = wrap(th - th1[i]);
    return d > m && d < PI - m;
  };
  // 見える ふちの 中へ よせる
  const vis = (i, th) => {
    const d = wrap(th - th1[i]);
    if (d <= PI) return th;
    return d < PI * 1.5 ? th1[i] + PI : th1[i];
  };
  const upper = untangle(th1.map((th, i) => S(i, th)), tangle);
  const lower = untangle(th1.map((th, i) => S(i, th + PI)), tangle);
  // しっぽの 先の まるい ふた
  const e = n - 1;
  const tip = [0.25, 0.5, 0.75].map((f) => {
    const c = Math.cos(f * PI);
    const s = Math.sin(f * PI) * tipCap * W[e];
    const [tx, ty] = proj(T[e]);
    const o = P0[e];
    return [o[0] + (upper[e][0] - o[0]) * c + tx * s, o[1] + (upper[e][1] - o[1]) * c + ty * s];
  });
  // 芯の a〜b の りんかく
  const piece = (a, b) => [
    ...upper.slice(a, b + 1).map((p, i, l) => (i === 0 || (i === l.length - 1 && b < e) ? [...p, 1] : p)),
    ...(b === e ? tip : []),
    ...lower.slice(a, b + 1).reverse().map((p, i, l) => (i === l.length - 1 || (i === 0 && b < e) ? [...p, 1] : p)),
  ];
  const angle = (L) => T.map((_, i) => Math.atan2(dot(B[i], L) / W[i], dot(Nn[i], L) / H[i]));
  const step = total / (n - 1);
  // うろこの 列の ものさし: ふとさで わった 長さ（しっぽへ いくほど うろこも 小さく なる）
  const wind = [0];
  for (let i = 1; i < n; i++) wind.push(wind[i - 1] + step / Math.max(1.6, (W[i] + H[i]) / 2));
  return {
    n, C, T, B, Nn, W, H, lift, th1, S, Sf, seen, vis, upper, lower, tip, piece, proj, total, step, wind,
    sun: angle(SUN), gleam: angle(unit(SUN.map((v, q) => v + D[q]))),
    side: (i) => (dot(B[i], D) > 0 ? 1 : -1),
  };
}

// たくさんの 四角を 直線で まとめて ぬる（1つの 道すじが 長すぎると おそいので、少しずつ 分ける）
function quads(ctx, list, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < list.length; i += 40) {
    ctx.beginPath();
    for (const p of list.slice(i, i + 40)) {
      ctx.moveTo(p[0][0], p[0][1]);
      for (let j = 1; j < p.length; j++) ctx.lineTo(p[j][0], p[j][1]);
      ctx.closePath();
    }
    ctx.fill();
  }
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(clamp(v, 0, 255))).join(',')},${a.toFixed(2)})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// べつの 紙（見えない キャンバス）に 描いてから 1まいで かさねる。紙が 作れない ところ（Node の テスト）では そのまま 描く
const spares = [null, null]; // 紙は 使いまわす（0 = 絵の ぶひん、1 = からだ。かさねて 使う ことが あるので 2まい）
function layer(ctx, box, fn, alpha = 1, no = 0) {
  const can = ctx.canvas;
  if (!can || typeof document === 'undefined' || typeof ctx.getTransform !== 'function') {
    fn(ctx);
    return;
  }
  const m = ctx.getTransform();
  const xs = [m.a * box[0] + m.e, m.a * box[2] + m.e];
  const ys = [m.d * box[1] + m.f, m.d * box[3] + m.f];
  const x0 = Math.max(0, Math.floor(Math.min(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const w = Math.min(can.width, Math.ceil(Math.max(...xs))) - x0;
  const h = Math.min(can.height, Math.ceil(Math.max(...ys))) - y0;
  if (w <= 0 || h <= 0) return;
  spares[no] ??= document.createElement('canvas');
  const spare = spares[no];
  if (spare.width < w || spare.height < h) {
    spare.width = Math.max(w, spare.width);
    spare.height = Math.max(h, spare.height);
  }
  const o = spare.getContext('2d');
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.globalCompositeOperation = 'source-over';
  o.clearRect(0, 0, w, h);
  o.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0);
  fn(o);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(spare, 0, 0, w, h, x0, y0, w, h);
  ctx.restore();
}
// はしを すこしずつ すきとおらせる: line = [[ここから, ], [ここで 見えなくなる]]。部分図の 切り口を 見せない ため
function fadeOut(ctx, box, [[x0, y0], [x1, y1]], fn) {
  layer(ctx, box, (c) => {
    fn(c);
    if (c === ctx) return;
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = lgrad(c, x0, y0, x1, y1, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.75)', 'rgba(0,0,0,1)']);
    c.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
    c.globalCompositeOperation = 'source-over';
  });
}

// ---------- うろこ ----------
// tone(u, th, r) = その 場所の うろこの 色（[r, g, b]。r は うろこごとの 乱数）。rows = ひとまわりの 列の 数、
// asp = うろこの 長さ ÷ はば、square = 四角い うろこが よこの 列に そろう（アシナシトカゲ）。false なら ひしがたの うろこを 互いちがいに。
// gap = うろこの あいだの こい すきま（0〜1。大きいほど ざらざら）、deep = すきまの こさ（gapColor なら 1色）、a〜b = 描く はんい
function scalePlan(M, { a = 0, b = M.n - 1, rows = 24, asp = 1.5, square = false, tone, seed = 1, gap = 0.16, deep = 0.62, jit = 0.09, gapColor = null }) {
  const rnd = seeded(seed);
  const dth = TAU / rows;
  const half = (asp * dth) / (square ? 1 : 2);
  const under = new Map();
  const top = new Map();
  const put = (map, c, poly) => {
    // 近い 色を まとめて 1回で ぬる
    const key = c.map((v) => Math.round(clamp(v, 0, 255) / 11) * 11).join(',');
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(poly);
  };
  const uAt = (() => {
    let i = 0;
    return (s) => {
      if (s < M.wind[i]) i = 0;
      while (i < M.n - 2 && M.wind[i + 1] < s) i++;
      return i + (s - M.wind[i]) / (M.wind[i + 1] - M.wind[i]);
    };
  })();
  const jMax = Math.ceil(M.wind[M.n - 1] / half);
  const long = square ? 3 : 4;
  for (let j = 0; j <= jMax; j++) {
    const s = j * half;
    const u = uAt(Math.min(s, M.wind[M.n - 1] - 1e-6));
    const w = half / (M.wind[Math.min(M.n - 1, Math.floor(u) + 1)] - M.wind[Math.floor(u)] || 1);
    for (let k = 0; k < rows; k++) {
      const r = rnd();
      const q = rnd();
      if (u < a - w || u > b + w) continue;
      const th = (k + (square ? 0 : (j % 2) / 2)) * dth;
      const iu = Math.round(clamp(u, 0, M.n - 1));
      if (!M.seen(iu, th, -dth * 0.5)) continue;
      const c = tone(u, Math.atan2(Math.sin(th), Math.cos(th)), r, q);
      if (!c) continue;
      const lum = 1 + (Math.floor(q * 5) / 4 - 0.5) * 2 * jit; // 5だんかい（色の 数を へらして はやく ぬる）
      const at = (du, dt) => {
        const v = clamp(u + du * w, 0, M.n - 1);
        return M.Sf(v, M.vis(Math.round(v), th + dt * dth));
      };
      const cell = (f) => (square
        ? [at(-0.5 * f, -0.5 * f), at(0.5 * f, -0.5 * f), at(0.5 * f, 0.5 * f), at(-0.5 * f, 0.5 * f)]
        : [at(-f, 0), at(0, -0.5 * f), at(f, 0), at(0, 0.5 * f)]);
      // すきまの 色は 長さ 3〜4まいぶんを 1つの 四角で しく。1まいずつ しくと 描く 時間が 2ばいに なる。
      // もようの 色の 差が 大きい 種類は gapColor で 1色に する（うすい うろこの すきまの 色が こい もようの 中へ はみだして、糸くずに 見えた）
      if (j % long === 0) {
        const x = square ? long / 2 + 0.06 : long / 2 + 0.1;
        put(under, gapColor ?? c.map((v) => v * deep), [at(-x, -0.53), at(x, -0.53), at(x, 0.53), at(-x, 0.53)]);
      }
      if (!M.seen(iu, th, 0.1)) continue; // ふちの ほそい うろこは すきまの 色だけで 足りる
      put(top, c.map((v) => v * lum), cell(1 - gap));
    }
  }
  const list = (m) => [...m].map(([k, polys]) => [`rgb(${k})`, polys]);
  return { a, b, layers: [list(under), list(top)] };
}

// からだの 帯: まわりの 角度 f0(i)〜f1(i) の うち 見えて いる ところ
function bandOf(M, a, b, f0, f1) {
  const up = [];
  const dn = [];
  for (let i = a; i <= b; i += i + 2 > b && i < b ? 1 : 2) {
    const lo = wrap(f0(i) - M.th1[i]);
    const hi = lo + (f1(i) - f0(i));
    let best = null;
    for (const off of [0, -TAU]) {
      const s = Math.max(0, lo + off);
      const e = Math.min(PI, hi + off);
      if (e > s && (!best || e - s > best[1] - best[0])) best = [s, e];
    }
    if (!best) {
      const c = wrap((lo + hi) / 2);
      const e = c > PI / 2 && c < PI * 1.5 ? PI : 0;
      best = [e, e];
    }
    up.push(M.S(i, M.th1[i] + best[0]));
    dn.push(M.S(i, M.th1[i] + best[1]));
  }
  return [...up, ...dn.reverse()];
}

// からだを ぬる。plan = scalePlan の けっか（うろこ）。over(c) = うろこの 上に 描く もの（みぞ など。まるみの かげは その 上に かかる）。
// dark = かげの こさ、gloss = つや（つるつるの うろこ）。かげは 13だんに 分けて なめらかに する（6だん だと よこじまに 見えた）
function paintBody(ctx, M, { plan, base, edge = '#2a1c10', edgeW = 0.45, dark = 0.5, gloss = 0.1, over = null, a = 0, b = M.n - 1, rim = 0.16, line = a }) {
  const out = M.piece(a, b);
  const xs = out.map((p) => p[0]);
  const ys = out.map((p) => p[1]);
  const box = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1];
  // かげと つやの 帯の 形も 1回だけ もとめる（ぬる ことより 計算の ほうが 重い）
  plan.bands ??= (() => {
    const a1 = Math.max(0, a - 2);
    const b1 = Math.min(M.n - 1, b + 2);
    const band = (f0, f1) => bandOf(M, a1, b1, f0, f1);
    const steps = (n, f) => Array.from({ length: n }, (_, k) => f(k));
    return {
      shade: steps(13, (k) => [band((i) => M.sun[i] + 0.52 + k * 0.13, (i) => M.sun[i] + PI), band((i) => M.sun[i] - PI, (i) => M.sun[i] - 0.52 - k * 0.13)]),
      rim: steps(3, (k) => [band((i) => M.th1[i], (i) => M.th1[i] + 0.15 * (k + 1)), band((i) => M.th1[i] + PI - 0.15 * (k + 1), (i) => M.th1[i] + PI)]),
      gleam: steps(8, (k) => [band((i) => M.gleam[i] - 0.055 * (k + 1), (i) => M.gleam[i] + 0.055 * (k + 1))]),
    };
  })();
  const al = 1 - (1 - dark) ** (1 / 13);
  const paint = (c) => {
    for (const map of plan.layers) for (const [color, polys] of map) quads(c, polys, color);
    if (over) over(c);
    for (const band of plan.bands.shade) quads(c, band, `rgba(24,14,8,${al.toFixed(4)})`);
    for (const band of plan.bands.rim) quads(c, band, `rgba(24,14,8,${(rim / 3).toFixed(4)})`); // ふちが むこうへ まわりこむ くらさ
    if (gloss > 0) for (const band of plan.bands.gleam) quads(c, band, `rgba(255,248,230,${(gloss / 6).toFixed(4)})`);
  };
  // べつの 紙に ぬってから、さいごに からだの 形で 1回だけ きりぬく（うろこを ぬる たびに 形で きりぬくと 描く 時間が 1.5ばいに なった）
  shape(ctx, out, base, null);
  layer(ctx, box, (c) => {
    if (c === ctx) {
      within(ctx, out, () => paint(ctx));
      return;
    }
    paint(c);
    c.globalCompositeOperation = 'destination-in';
    shape(c, out, '#000', null);
    c.globalCompositeOperation = 'source-over';
  }, 1, 1);
  stroke(ctx, M.upper.slice(line, b + 1), edge, edgeW);
  stroke(ctx, M.lower.slice(line, b + 1), edge, edgeW);
  if (b === M.n - 1) stroke(ctx, [M.upper[b], ...M.tip, M.lower[b]], edge, edgeW);
}

// じめんの かげ: からだの 真下。外へ いくほど うすく（1まいで こく すると、クイズの かげ絵で からだと くっつく）
const smooth0 = (t) => Math.sin((t * PI) / 2);
function groundShade(ctx, M, { dx = 1.6, dz = 0.4, from = 0, extra = [], k = 1, drop = 0.25 } = {}) {
  for (const [grow, alpha] of [[1.18, 0.016], [1.09, 0.02], [1, 0.024], [0.91, 0.026], [0.81, 0.026], [0.7, 0.026]]) {
    const L = [];
    const R = [];
    for (let i = from; i < M.n; i++) {
      const g = M.T[i];
      const l = Math.hypot(g[0], g[2]) || 1;
      const w = (M.W[i] * grow + 0.4) * smooth0(Math.min(1, (i - from) / 34, (M.n - 1 - i) / 14)); // はしは ほそく
      const h = M.lift[i] * drop; // もちあげた ところの かげは 右下へ はなれる
      L.push(M.proj([M.C[i][0] + dx + h + (g[2] / l) * w, 0, M.C[i][2] + dz + h - (g[0] / l) * w]));
      R.push(M.proj([M.C[i][0] + dx + h - (g[2] / l) * w, 0, M.C[i][2] + dz + h + (g[0] / l) * w]));
    }
    ctx.beginPath();
    for (const p of [[...L, ...R.reverse()], ...extra.map((e) => e(grow))]) {
      ctx.moveTo(p[0][0], p[0][1]);
      for (const q of p) ctx.lineTo(q[0], q[1]);
      ctx.closePath();
    }
    ctx.fillStyle = `rgba(70,56,40,${alpha * k})`;
    ctx.fill();
  }
}

// あたまの 場所: はなさき [x, y] から うしろへ u、下へ v。deg = かたむき、k = 大きさ
const headFrame = (x, y, deg, k = 1) => {
  const c = Math.cos((deg * PI) / 180) * k;
  const q = Math.sin((deg * PI) / 180) * k;
  return (pts) => pts.map(([u, v, ...r]) => [x + u * c - v * q, y + u * q + v * c, ...r]);
};

// 点が 多角形の 中に あるか
function inside(P, [x, y]) {
  let on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) on = !on;
  return on;
}

// ========== ここから 種類ごとの 絵 ==========

// あたまを からだの つつに つなぐ。top・low = はなさき → くびの うしろ の 点（上の ふち・下の ふち。はなさきは 両方に 入れない）、
// from〜to = つつの 何番めで つなぐか。くびの つなぎめは 色を すこしずつ すかして、線を 出さない
// あたまの さいごの 点と つつの 点の あいだを、同じ むきの なめらかな 曲線で うめる（点の 間かくが ばらばらだと、つなぎめに 段が できた）
function bridge(P, Q) {
  const [a0, a] = P.slice(-2);
  const [b, b1] = Q;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dir = (p, q) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [((q[0] - p[0]) / l) * L, ((q[1] - p[1]) / l) * L];
  };
  const m0 = dir(a0, a);
  const m1 = dir(b, b1);
  const n = Math.max(1, Math.round(L / Math.max(1, Math.hypot(a[0] - a0[0], a[1] - a0[1]))));
  return Array.from({ length: n - 1 }, (_, i) => {
    const t = (i + 1) / n;
    return [0, 1].map((q) => (2 * t ** 3 - 3 * t ** 2 + 1) * a[q] + (t ** 3 - 2 * t ** 2 + t) * m0[q] + (3 * t ** 2 - 2 * t ** 3) * b[q] + (t ** 3 - t ** 2) * m1[q]);
  });
}
function headShape(M, top0, low0, from, to) {
  const flip = M.upper[from][1] > M.lower[from][1];
  const U = flip ? M.lower : M.upper;
  const L = flip ? M.upper : M.lower;
  const top = [...top0, ...bridge(top0, U.slice(from))];
  const low = [...low0, ...bridge(low0, L.slice(from))];
  return {
    top: [...top, ...U.slice(from, to), [...U[to], 1]],
    low: [[...L[to], 1], ...L.slice(from, to).reverse(), ...low.slice().reverse()],
    mid: (i) => [(U[i][0] + L[i][0]) / 2, (U[i][1] + L[i][1]) / 2],
    from, to,
  };
}
const clear = (color) => `rgba(${hex(color).join(',')},0)`;
function headFill(ctx, h, color, inside, edge, edgeW, fade = [h.mid(h.from), h.mid(h.to)]) {
  const all = [...h.top, ...h.low];
  const [[x0, y0], [x1, y1]] = fade; // ここから ここまでで 下ぬりが すきとおる
  const g = lgrad(ctx, x0, y0, x1, y1, [color, clear(color)]);
  ctx.save();
  ctx.beginPath();
  trace(ctx, all, true);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  inside();
  ctx.restore();
  stroke(ctx, [...h.low.slice(1), ...h.top.slice(0, -1)], edge, edgeW); // くびの ところも もう 1ど（ぬりで 線の 半分が かくれ、ほそく 見えた）
}

// あたまの 小さな うろこ: からだと 同じ ひしがたの ならび（あたまだけ べたぬりだと、うろこの ある からだより まんがに 見えた）。
// u0〜u1・v0〜v1 = はんい、du・dv = うろこの 長さと はばの 半分、tone(u, v, r) = 色（null なら 描かない）、
// melt = うしろの はしの 何単位で すきとおらせて くびの うろこへ つなぐか
function headScales(q, [u0, v0, u1, v1], [du, dv], seed, tone, { gap = 0.14, deep = 0.66, melt = 3 } = {}) {
  const rnd = seeded(seed);
  const under = new Map();
  const top = new Map();
  // 近い 色を まとめて 1回で ぬる（1まいずつ 色を かえると おそい）
  const put = (map, c, al, poly) => {
    const key = css(c.map((x) => Math.round(x / 9) * 9), Math.round(al * 5) / 5);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(poly);
  };
  for (let j = 0; u0 + j * du <= u1; j++) {
    for (let k = 0; v0 + (k * 2 + (j % 2)) * dv <= v1; k++) {
      const u = u0 + j * du;
      const v = v0 + (k * 2 + (j % 2)) * dv;
      const c = tone(u, v, rnd());
      const lum = 1 + (rnd() - 0.5) * 0.12;
      const al = clamp((u1 - u) / melt, 0, 1);
      if (!c || al < 0.05) continue;
      const cell = (f) => q([[u - du * f, v], [u, v - dv * f], [u + du * f, v], [u, v + dv * f]]);
      put(under, c.map((x) => x * deep), al, cell(1.12));
      put(top, c.map((x) => x * lum), al, cell(1 - gap));
    }
  }
  return [...under, ...top];
}

// ---------- ヨーロッパアシナシトカゲ ----------
// 写真で はかった 比（11.jpg 全身・01.jpg・08.jpg 横・14.jpg あたま）:
//  全長 : いちばん ふとい ところ = 23.6 : 1。あたま（はなさき〜耳）は 全長の 18ぶんの1、うしろの 高さは からだの 0.87（くびの くびれが ない）。
//  しっぽは 全長の 6わり（おしりの あなから 先へ なだらかに ほそく なる。からだとの さかいは 見えない）。
//  はなさき〜耳は 目の 直径の 8ばい、はなさき〜目は 4ばい。みぞは 耳の うしろ（はなさきから 目 10こぶん）から はじまり、
//  よこの 高さの まんなかより すこし 下を おしりの あな（全長の 0.42）まで ずっと つづく。うろこは からだの ふとさの なかに 9〜10れつの よこの 列
// みぞは からだの 0.62 の 高さに いつも 見える ように、まがる ところでは からだを すこし ねじって よこがわを こちらへ むける
// （08.jpg・01.jpg でも まがった ところの みぞが 見えて いる。はじめの 3ぶんの1で きえると「ながく はしる」に 見えなかった）
// すがた: ヘビほど きつく まがらない ひろい 弓なりの S字。あたまは 目線を 上げて いる ときの ように すこし もちあげる
const GLASS = {
  ctrl: course([-78, 13], 4, [[30, 10, 0.4], [38, -8, 0], [42, -72], [60, 160], [28, -4], [62, -178], [70, -66]], 7.4),
  size: [[0, 5.9, 5.8], [0.06, 6.4, 6.1], [0.14, 7, 6.6], [0.36, 7, 6.6], [0.5, 6.3, 6], [0.65, 5, 4.8], [0.8, 3.5, 3.4], [0.92, 1.9, 1.9], [1, 0.3, 0.3]],
  // あたま（はなさき = 0,0。1 = 全長 330 の ときの 1）。14.jpg の 点を はかった 形
  top: [[0, -0.2], [0.4, -1.1], [1.7, -2.2], [4.5, -3.4], [8.2, -4.4], [12.8, -4.8], [16.6, -4.9]],
  low: [[0.1, 0.7], [0.5, 1.5], [1.3, 2.4], [4.9, 3.6], [9.7, 4.9], [14.4, 6]],
  mouth: [[0.4, 1.45], [3, 1.62], [6, 1.62], [9, 1.6], [11.4, 1.55], [12.8, 1.5]],
  eye: [8.4, -1.5],
  ear: [17.6, 0.1],
};
// 耳の あな: ななめに たった しずくの 形の きれこみ（まるい あなだと ボタンに 見えた）
const earSlit = (k) => [[-0.5, -0.55], [0.1, -0.5], [0.42, 0], [0.4, 0.5], [0.05, 0.62], [-0.18, 0.2]].map(([u, v]) => [GLASS.ear[0] + u * k, GLASS.ear[1] + v * k]);
const GROOVE = 1.42; // みぞの ばしょ（せなかからの 角度）
const glassBody = () => {
  const opt = { ...GLASS, n: 240, pitch: 0.75 };
  const flat = tube(opt); // ねじらない ときの むきを さきに しらべる
  const M = tube({
    ...opt,
    roll: (t) => {
      const want = PI * 0.61 - wrap(GROOVE - flat.th1[Math.round(t * 239)]);
      return clamp(want, -1, 1) * (1 - clamp((t - 0.42) / 0.2, 0, 1) ** 2 * (3 - 2 * clamp((t - 0.42) / 0.2, 0, 1)));
    },
  });
  const back = hex('#8a5c32');
  const side = hex('#ad8148');
  const pale = hex('#d6bb86');
  const head = hex('#b09a5c');
  return {
    M,
    plan: scalePlan(M, {
      rows: 26, asp: 0.95, square: true, seed: 151, gap: 0.13, deep: 0.66, jit: 0.07,
      tone: (u, th) => {
        const d = Math.abs(th);
        const c = d < 1.2 ? mix(back, side, (d / 1.2) ** 2) : mix(side, pale, clamp((d - 1.2) / 0.9, 0, 1));
        return mix(c, head, clamp(1 - u / 52, 0, 1) ** 1.3 * 0.95);
      },
    }),
  };
};
const glassLizard = {
  group: 'anguid', level: 2, similar: ['japaneseRatSnake', 'fourLinedSnake', 'blueTongueSkink'],
  box: [-98, -20, 105, 49],
  draw(ctx) {
    const { M, plan } = memo('glass', glassBody);
    groundShade(ctx, M);
    paintBody(ctx, M, {
      plan, base: '#8f6236', edge: '#3a2412', dark: 0.5, gloss: 0.32,
      line: 6, over: (c) => {
        // みぞ: ひふの ひだ。上の がわは やわらかい かげ、そこに 細く こい すじ、下の ふちは もりあがって 光る
        const w = (i) => clamp((i - 10) / 9, 0.1, 1) * clamp((103 - i) / 14, 0.05, 1);
        const strip = (lo, hi, color) => shape(c, bandOf(M, 11, 102, (i) => GROOVE + lo * w(i), (i) => GROOVE + hi * w(i)), color, null);
        for (let k = 0; k < 5; k++) strip(-0.1 - k * 0.075, 0.03, 'rgba(46,24,10,0.13)');
        strip(0.05, 0.3, 'rgba(240,218,168,0.5)');
        strip(0.05, 0.19, 'rgba(244,226,182,0.5)');
        strip(-0.06, 0.07, 'rgba(38,18,8,0.85)');
      },
    });
    const q = headFrame(-95, -3.2, 5);
    const h = headShape(M, q(GLASS.top), q(GLASS.low), 6, 14);
    headFill(ctx, h, '#b09a5c', () => {
      // のどと くちびるは うすい
      shape(ctx, q([...GLASS.mouth, [17, 3], [24, 5], [24, 10], [-2, 9], [-2, 1.4]]), lgrad(ctx, ...q([[13, 3]])[0], ...q([[21, 5]])[0], ['rgba(226,212,164,0.6)', 'rgba(226,212,164,0)']), null);
      // まるみ: あたまの 上の つやと、あごの 下の かげ
      for (let k = 0; k < 8; k++) stroke(ctx, q([[2, -1.6], [5, -2.7], [9, -3.4], [13, -3.6], [17, -3.7]]), 'rgba(255,250,220,0.05)', 0.4 + k * 0.32);
      const chin = lgrad(ctx, ...q([[14, 6]])[0], ...q([[21, 7]])[0], ['rgba(50,30,10,0.07)', 'rgba(50,30,10,0)']);
      for (let k = 0; k < 10; k++) stroke(ctx, q([[0.2, 2], [1.4, 3], [4.9, 4.2], [9.7, 5.5], [14.4, 6.6], [22, 8.6]]), chin, 0.6 + k * 0.45);
      // あたまの 大きな 板（かおの 大うつしと 同じ ならび）。すきまを あけず、ふちだけ やわらかい オリーブいろ
      for (const [p, r] of memo('glassPlates', facePlates)) {
        const [cu, v] = p[1];
        const al = clamp((21 - cu) / 4, 0, 1);
        const tone = (v > 1.5 ? [212, 199, 148] : v < -2.4 ? [160, 138, 82] : [184, 163, 100]).map((x) => Math.round(x + (r - 0.5) * 18));
        shape(ctx, q(p), `rgba(${tone.join(',')},${(al * 0.8).toFixed(2)})`, `rgba(84,62,28,${(0.62 * al).toFixed(2)})`, 0.17);
      }
      stroke(ctx, q(GLASS.mouth), '#3e2612', 0.42);
      // 耳の あな: 口の はしの うしろの 小さな こい あな
      shape(ctx, q(earSlit(1.35)), '#1c0e06', 'rgba(230,214,166,0.65)', 0.28);
    }, '#3a2412', 0.45, q([[18.6, 1.5], [23, 2]]));
    const [[ex, ey], [nx, ny]] = q([GLASS.eye, [2, -0.55]]);
    // まぶた（ヘビには ない）: 目の まわりの うすい わ
    oval(ctx, ex, ey, 1.6, 1.32, '#c4b277', 'rgba(58,36,18,0.7)', 0.22, 0.08);
    mEye(ctx, ex, ey, 1.02, { iris: '#a8683a', pupil: 'round', pr: 0.55 });
    oval(ctx, nx, ny, 0.32, 0.28, '#1c0e06', null);
  },
};

// 2まいめ: かおの 大うつし（14.jpg で はかった 形を そのまま 大きく）。耳の あな・まぶた・みぞの はじまりを 見せる。
// くびの うしろは 切り口を 見せず、すこしずつ うすく して おわらせる（図鑑の 部分図の かきかた）
const FACE = { k: 5.4, x: -76, y: 18, deg: -13 };
const faceNeck = () => {
  const { k, x, y, deg } = FACE;
  const q = headFrame(x, y, deg, k);
  // くびの 芯（u, v）を 絵の 場所へ。よこから 見る（pitch = 0）ので、つつの 高さは Y、手前は Z
  const line = [[12.6, 0.61], [15.5, 0.66], [18.5, 0.77], [22, 0.96], [26, 1.4], [29.5, 2.2], [33.2, 3.5]];
  const r = 5.7 * k;
  const M = tube({
    ctrl: q(line).map(([X, Y]) => [X, -Y - r, 0]), n: 120, pitch: 0.02, smooth: 6, roll: () => -0.3,
    tipCap: 0.05, size: [[0, 5 * k, 5.31 * k], [0.3, 5.45 * k, 5.71 * k], [0.62, 5.8 * k, 5.9 * k], [1, 6.2 * k, 6.2 * k]],
  });
  // くびの うろこ: うしろの ふちが まるく、まえの うろこが つぎの うろこに 2わりくらい かぶさる（14.jpg。すきまの ある 四角を ならべると
  // トウモロコシや れんがに 見えた）。うしろの 列から さきに 描いて、まえの 列を かさねる
  const rnd = seeded(158);
  const rows = 30;
  const dth = TAU / rows;
  const scales = [];
  for (let u = 112; u > 16; u -= 6.1) {
    const long = 6.1;
    for (let r = 0; r < rows; r++) {
      const th = r * dth;
      if (!M.seen(Math.round(u), th, -dth * 0.5)) continue;
      const d = Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
      const at = ([x, y]) => M.Sf(u + x * long, M.vis(Math.round(clamp(u, 0, 119)), th + y * dth));
      const near = clamp((80 - u) / 34, 0, 1); // あたまの すぐ うしろは したあごと おなじ うすい 色から はじめる（ここだけ 茶色く 見えた）
      const tone = mix(mix([152, 142, 86], [172, 161, 98], clamp(d - 0.4, 0, 1)), [205, 199, 143], clamp((d - 1.5 + 0.05 * near) / (0.9 - 0.4 * near), 0, 1));
      const lum = 1 + (rnd() - 0.5) * 0.11 + 0.1 * near * clamp(d - 0.9, 0, 1);
      const rear = [[-0.3, -0.49], [0.36, -0.47], [0.6, -0.3], [0.69, 0], [0.6, 0.3], [0.36, 0.47], [-0.3, 0.49]].map(at);
      scales.push([[[...at([-0.55, -0.49]), 1], ...rear, [...at([-0.55, 0.49]), 1]], css(tone.map((x) => x * lum)), rear, [[0.4, -0.3], [0.53, -0.14], [0.56, 0.06], [0.48, 0.26]].map(at)]);
    }
  }
  return { q, M, scales, plan: { layers: [] } };
};
// あたまの 板（大きな うろこ）の 1れつ: 上の ふち f0(u)・下の ふち f1(u) の あいだを n まいに 分ける
function plateRow(u0, u1, n, f0, f1, lean, rnd) {
  const cuts = Array.from({ length: n + 1 }, (_, i) => u0 + ((u1 - u0) * i) / n + (i > 0 && i < n ? (rnd() - 0.5) * 0.4 : 0));
  return cuts.slice(0, n).map((a, i) => {
    const b = cuts[i + 1];
    const g = 0.045;
    const A = f0(a);
    const B = f0(b);
    const C = f1(b);
    const D = f1(a);
    const at = (u, v, f) => [u + lean * f, v];
    return [
      at(a + g, A + (D - A) * 0.22, 0.2), at(a + (b - a) * 0.25, f0(a + (b - a) * 0.25) + g, 0), at(a + (b - a) * 0.75, f0(a + (b - a) * 0.75) + g, 0), at(b - g, B + (C - B) * 0.22, 0.2),
      at(b - g, B + (C - B) * 0.78, 0.8), at(a + (b - a) * 0.75, f1(a + (b - a) * 0.75) - g, 1), at(a + (b - a) * 0.25, f1(a + (b - a) * 0.25) - g, 1), at(a + g, A + (D - A) * 0.78, 0.8),
    ];
  });
}
const facePlates = () => {
  const rnd = seeded(1571);
  const topAt = curve(GLASS.top.map(([u, v]) => [u, v]));
  const mouth = curve(GLASS.mouth);
  const lowAt = curve(GLASS.low);
  const lip = (u) => 0.1 + 0.02 * u;
  // 目の まわりは まぶたの 小さな うろこに あける
  const rows = [
    [1.7, 18, 9, (u) => topAt(u) - 0.3, (u) => topAt(u) + 0.8, 0.1],
    [1.6, 3.2, 1, (u) => topAt(u) + 0.86, () => -0.75, 0.1],
    [3.2, 7, 2, (u) => topAt(u) + 0.86, () => -1.25, 0.2],
    [3.1, 6.7, 2, () => -1.2, lip, 0.1],
    [7, 11.2, 3, (u) => topAt(u) + 0.86, () => -2.95, 0],
    [11, 18.4, 4, (u) => topAt(u) + 0.86, () => -2.4, 0.2],
    [10.5, 18, 4, () => -2.34, () => -0.8, 0.2],
    [10.2, 16.6, 4, () => -0.74, () => 0.5, 0.25],
    [6.7, 10.2, 3, () => -0.02, () => 0.24, 0],
    [1.5, 12.6, 9, (u) => (u > 6.6 && u < 10.4 ? 0.3 : lip(u)), (u) => mouth(u) - 0.05, 0.25],
    [12.7, 17.4, 4, () => 0.56, () => 1.55, 0.3],
    [1.2, 12.9, 9, (u) => mouth(u) + 0.08, (u) => mouth(u) + 0.95, 0.3],
    [3, 13.6, 7, (u) => mouth(u) + 1.02, (u) => Math.min(lowAt(u) + 0.3, mouth(u) + 2.2), 0.4],
    [7, 14.6, 5, (u) => mouth(u) + 2.26, (u) => Math.min(lowAt(u) + 0.4, mouth(u) + 3.4), 0.4],
    [13, 18, 4, () => 1.62, () => 2.62, 0.3],
    [13.7, 18.4, 4, () => 2.68, () => 3.7, 0.3],
    [14.6, 18.6, 3, () => 3.76, () => 4.9, 0.3],
    [11, 18.6, 6, (u) => mouth(u) + 3.46, (u) => mouth(u) + 4.6, 0.3],
  ];
  return rows.flatMap((r) => plateRow(...r, rnd)).filter((p) => {
    // 目の 上に かさなる 板は のぞく
    const cx = p.reduce((s, v) => s + v[0], 0) / p.length;
    const cy = p.reduce((s, v) => s + v[1], 0) / p.length;
    return Math.hypot(cx - GLASS.eye[0], (cy - GLASS.eye[1]) * 1.1) > 1.35 && Math.hypot(cx - GLASS.ear[0], cy - GLASS.ear[1]) > 0.9;
  }).map((p) => [p, rnd()]);
};

// ---------- サイドワインダー（ヨコバイガラガラヘビ） ----------
// 写真で はかった 比（08.jpg 全身・11.jpg・12.jpg・09.jpg あたま・07.jpg・10.jpg ガラガラ・03.jpg もよう）:
//  全長 : いちばん ふとい ところ（まんなかより すこし うしろ）= 17.9 : 1。あたまは 全長の 16ぶんの1（0.061）、くびの ふとさは からだの 0.45、
//  しっぽは みじかく 0.3 まで ほそい。ガラガラは からだの ふとさの 0.45 の 長さで、わの はばは ほとんど かわらない（しっぽの 先との さかいに 段）。
//  目の 直径は あたまの 長さの 0.17、つのは 目の 上の うろこが そのまま のびた もの。高さは 目の 直径の 0.4〜0.9（ここでは 0.9）、ねもとの はばは 1.3。
//  せなかの まだらは 38こ くらい（あいだは 白っぽい）、わきに こげちゃの 小さな てんが 2れつ
// すがた: よこばいで すすむ とちゅうを ななめ上から。くびの すぐ うしろから まがりはじめ、大きな まがりが 4つ（08.jpg と 同じ しせいの 型）。
// みぞは まんなかの ななめの どうと 同じ むき。いちばん あたらしい みぞは からだの 下から つづき、つぎの みぞも しっぽの 下を とおる
// （からだが つけた あとだと わかる ように。はなして おくと つえが 3本 うかんで いる ように 見えた）
const SIDE = {
  ctrl: course([-50, -14.2], -13, [[17, -17, 3], [24, 108, 2], [11, 6, 0], [27, -128, 0], [27, 0, 0], [30, 136, 2.4], [15, 4, 1], [30, -164, 0], [12, -14, 1.5]], 4),
  size: [[0, 0.4], [0.06, 0.43], [0.13, 0.57], [0.26, 0.8], [0.42, 0.97], [0.55, 1], [0.7, 0.88], [0.82, 0.68], [0.9, 0.5], [0.96, 0.38], [1, 0.33]].map(([t, v]) => [t, v * 5.6, v * 5.1]),
};
const sideBody = () => {
  const M = tube({ ctrl: SIDE.ctrl, size: SIDE.size, n: 230, pitch: 0.95, smooth: 14 });
  const rnd = seeded(1521);
  // せなかの まだら（大きさ・ずれ・間かくを ふぞろいに）と、わきの 小さな てん
  const spots = [];
  const N = M.n - 1;
  for (let u = 5; u < N * 0.93;) {
    const du = (1.25 + rnd() * 0.45) / M.step;
    spots.push([u + du, (rnd() - 0.5) * 0.22, du, 0.4 + rnd() * 0.14, 0]);
    for (const sg of [1, -1]) {
      spots.push([u + du * (0.6 + rnd() * 0.8), sg * (0.98 + rnd() * 0.14), 0.62 / M.step, 0.13 + rnd() * 0.05, 1]);
      spots.push([u + du * (2 + rnd() * 0.8), sg * (1.42 + rnd() * 0.12), 0.62 / M.step, 0.13 + rnd() * 0.05, 1]);
    }
    u += du * 2 + (1.7 + rnd() * 0.7) / M.step;
  }
  const back = hex('#cfb994');
  const side = hex('#dccdb0');
  const belly = hex('#f2e8d4');
  const white = hex('#f0e5cd');
  const ochre = hex('#9a6b38');
  const dark = hex('#4c2f1a');
  return {
    M,
    plan: scalePlan(M, {
      rows: 28, asp: 1.55, seed: 152, gap: 0.17, deep: 0.68, jit: 0.07,
      tone: (u, th, q, q2) => {
        const d = Math.abs(th);
        // しっぽの 先は 黒と 白の わ
        if (u > N * 0.945) return Math.floor((u - N * 0.945) / (N * 0.0135)) % 2 ? white : hex('#2e2118');
        for (const [su, st, du, dt, kind] of spots) {
          if (Math.abs(su - u) > du * 1.3) continue;
          const f = ((u - su) / du) ** 2 + ((th - st) / dt) ** 2;
          if (kind ? f < 1 : f < 1.05) return kind ? dark : f > 0.5 && q > 0.55 ? mix(ochre, dark, 0.55) : mix(ochre, back, q2 * 0.22);
        }
        if (d < 0.42) return mix(white, back, q * 0.35);
        const c = d < 1.1 ? mix(back, side, d / 1.1) : mix(side, belly, clamp((d - 1.1) / 0.6, 0, 1));
        return q > 0.93 ? mix(c, dark, 0.28) : c;
      },
    }),
  };
};
// すなの あさい みぞ 1本。line = かぎに まがった はし → とおい はし（じめんの X, Z）。りんかく線は ひかず、うすい 線を はばを かえて 何本も かさねて
// ふちを ぼかす。上の がわに かべの かげ、下の がわに もりあがった すなの 明るい ふち。とおい はしは まるいまま うすく きえる
function sideTrack(ctx, M, line, wide = 1) {
  const p = line.map(([X, Z]) => M.proj([X, 0, Z]));
  const [a, b] = [p[1], p[p.length - 1]];
  // みじかい はし → とおい はし。線ごとに きえおわる ところを ずらす（そろえると はしに だんが 見えた）
  const ink = (r, g, bl, al, k) => {
    const t = 0.99 - (k % 7) * 0.045;
    return lgrad(ctx, ...a, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, [0.6, 1, 1, 0.85, 0.5, 0.2, 0].map((f) => `rgba(${r},${g},${bl},${(al * f).toFixed(4)})`));
  };
  const off = (d) => p.map(([x, y], i) => {
    const [x0, y0] = p[Math.max(0, i - 1)];
    const [x1, y1] = p[Math.min(p.length - 1, i + 1)];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    return [x + (d * (y0 - y1)) / l, y + (d * (x1 - x0)) / l];
  });
  for (let k = 0; k < 3; k++) stroke(ctx, p, ink(206, 150, 60, 0.066, k * 3), (17 - k * 3.2) * wide); // まわりの すなの いろ
  for (let k = 0; k < 5; k++) stroke(ctx, p, ink(184, 118, 26, 0.165, k * 2), (8.4 - k * 1.1) * wide); // みぞの 中
  for (let k = 0; k < 4; k++) stroke(ctx, off(-(2.3 - k * 0.05) * wide).slice(1), ink(84, 50, 16, 0.125, k * 3), 2.7 - k * 0.55); // かげの かべ
  // すなつぶ: みぞの まわりに こまかく ちらす（すなの 上だと わかる ように）
  const rnd = seeded(Math.round(p[0][0] * 7 + 900));
  ctx.fillStyle = 'rgba(120,76,30,0.45)';
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const [x, y] = p[1 + Math.floor(rnd() ** 1.3 * (p.length - 3))];
    const d = (rnd() + rnd() - 1) * 9 * wide;
    const g = (rnd() - 0.5) * 6;
    const r = 0.16 + rnd() * 0.2;
    ctx.moveTo(x + d * 0.7 + g + r, y + d * 0.7 - g);
    ctx.arc(x + d * 0.7 + g, y + d * 0.7 - g, r, 0, TAU);
  }
  ctx.fill();
}
// みぞの 道: [X, Z] から ななめ右上へ len。左下の はしだけ 小さな かぎ（あたまと くびが おりた ところ）
const sideLine = (x, z, len, seed) => {
  const rnd = seeded(seed);
  return course([x, z], 62, [[5.5, -80], [8, -32], [len * 0.5, (rnd() - 0.5) * 8], [len * 0.5, (rnd() - 0.5) * 9]]).map(([X, , Z]) => [X, Z]);
};
// あたまの うろこ。ながさは 1 = あたまの 13ぶんの1。上は すなの 色に こげちゃの こまかい てん、目の うしろに きいろっぽい ちゃいろの おび
// （下の ふちは くろく でこぼこ）、くちびるは 白い 大きな うろこ（11.jpg・09.jpg）
const SIDEHEAD = {
  top: [[0, 0.2], [0.1, -0.9], [0.8, -1.7], [2.4, -2.05], [4.6, -2.3], [6.8, -3], [8.8, -3.45], [11, -2.75]],
  low: [[0.1, 1], [0.6, 1.75], [2.4, 2.3], [5, 2.85], [7.8, 3.4], [10.2, 3.2]],
  mouth: [[0.15, 1.15], [1.8, 1.55], [4, 1.95], [6.6, 2.4], [8.8, 2.55]],
  eye: [4.4, -0.7],
};
const sideFace = (at) => {
  const sand = hex('#cdb791');
  const lip = hex('#f1e7d3');
  const ochre = hex('#a5752f');
  const dark = hex('#3a2415');
  const band = curve([[4.8, -0.2], [7, 0], [9.2, 0.6], [11, 1.5]]);
  const mouth = curve(SIDEHEAD.mouth);
  const scales = headScales(at, [0, -3.6, 15.4, 3.8], [0.44, 0.3], 1524, (u, v, q) => {
    if (u > 5 && u < 11) {
      const d = v - band(u);
      const w = 0.78 * Math.min(1, (u - 4.6) / 1.2, (11.4 - u) / 1.1);
      if (Math.abs(d) < w) return q < 0.22 ? mix(ochre, dark, 0.35) : mix(ochre, sand, q * 0.18);
      if (d > 0 && d < w + 0.52 && (q > 0.3 || d < w + 0.28)) return dark;
      if (d < 0 && d > -w - 0.4) return lip;
    }
    if (v > 0.3 + u * 0.15) return mix(lip, sand, q * 0.3);
    if (((u - 9.6) / 1.1) ** 2 + ((v + 2) / 0.65) ** 2 < 1 || ((u - 7) / 0.8) ** 2 + ((v + 1.9) / 0.4) ** 2 < 1) return hex('#96683a');
    if (u < 3.4 && q > 0.72) return mix(sand, dark, 0.32);
    return q > 0.88 ? mix(sand, dark, 0.4) : mix(sand, lip, q * 0.45);
  });
  // くちびるの うろこ: うしろへ いくほど 大きい
  const lips = [];
  for (let i = 0, u = 0.9; i < 8; i++) {
    const n = u + 0.85 + i * 0.05;
    const f = (x, h) => [x, mouth(x) - h];
    lips.push(at([f(u, 0.75), f(u + 0.34, 1.02), f(n, 0.75), f(n + 0.12, 0.1)]));
    u = n;
  }
  return { scales, lips };
};
const sidewinder = {
  group: 'viper', level: 2, similar: ['westernDiamondbackRattlesnake', 'mamushi', 'gaboonViper'],
  box: [-61, -29, 77, 47],
  draw(ctx) {
    const { M, plan } = memo('side', sideBody);
    // べつの 紙に こく 描いて、うすく 1まいで かさねる（クイズの かげ絵は こさを 4ばいに するので 全体の こさを 0.28 までに おさえる。
    // うすい 色を 直に 何度も かさねると、色が まだらに にごった）
    layer(ctx, [-36, -16, 82, 56], (c) => {
      for (const l of memo('sideTracks', () => [sideLine(-23, 27, 60, 31), sideLine(4, 45, 70, 32), sideLine(31, 48, 56, 33)])) sideTrack(c, M, l);
    }, 0.28);
    groundShade(ctx, M, { drop: 0.7, dx: 1.2, dz: 0.8 });
    // ガラガラ（かたい わの かさなり。先まで ほとんど 同じ はば）
    const e = M.n - 1;
    const p = M.S(e, M.th1[e] + PI / 2);
    const o = M.S(e - 4, M.th1[e - 4] + PI / 2);
    const deg = (Math.atan2(p[1] - o[1], p[0] - o[0]) * 180) / PI;
    const q = headFrame(...p, deg);
    for (let i = 4; i >= 0; i--) {
      const x = -0.1 + i * 1.02;
      const h = 2.05 - i * 0.1;
      shape(ctx, q([[x - 0.2, -h * 0.72], [x + 0.2, -h * 0.98], [x + 0.75, -h], [x + 1.05, -h * 0.78], [x + 1.2, 0], [x + 1.05, h * 0.78], [x + 0.75, h], [x + 0.2, h * 0.98], [x - 0.2, h * 0.72]]), lgrad(ctx, ...q([[x, -h]])[0], ...q([[x, h]])[0], ['#b9a88c', '#93816a', '#5e4f3f']), '#33261a', 0.28);
    }
    paintBody(ctx, M, { plan, base: '#c9b189', edge: '#4a3420', edgeW: 0.42, dark: 0.45, gloss: 0, line: 4 });
    // あたま: ひらたい 丸みの ある さんかく。目の 上の うろこが そのまま のびて つのに なる
    const at = headFrame(-58, -16.4, 0, 1.08);
    // つの: 目の 上の うろこが ひろい ねもとから なだらかに たちあがり、先だけ ほそく まるい（両わきは へこんだ 坂）。ねもとには 線を ひかず、
    // あたまと 同じ てんを 入れて ひふの つづきに する（ぐるりと 線で かこんだ すべすべの さんかくは ネコの 耳に 見えた）
    const horn = (dx, dy, k, back) => {
      const P = at([[-2.3, 0.35], [-1.5, -0.1], [-0.85, -0.75], [-0.35, -1.42], [0.08, -1.98], [0.46, -2.12], [0.78, -1.9], [0.98, -1.25], [1.3, -0.5], [2.1, 0.1], [1.4, 0.6], [0, 0.35]].map(([u, v]) => [dx + u * k, dy + v * k]));
      const [t, r] = at([[dx + 0.2 * k, dy - 2.1 * k], [dx, dy + 0.4 * k]]);
      shape(ctx, P, lgrad(ctx, ...t, ...r, back ? ['#efe6d2', '#c9b28c', '#b89d74'] : ['#fffbf0', '#efe4cb', '#cfba95', '#cdb791']), null);
      for (const [u, v] of [[-0.75, -0.25], [0.3, -0.75], [0.75, -0.2], [-0.15, -0.45], [-1.2, 0.12], [1.3, 0.15]]) oval(ctx, ...at([[dx + u * k, dy + v * k]])[0], 0.16, 0.12, 'rgba(70,44,22,0.55)', null);
      if (!back) shape(ctx, at([[0.62, -1.95], [0.98, -1.25], [1.3, -0.5], [1.9, 0], [0.9, 0], [0.5, -0.9]].map(([u, v]) => [dx + u, dy + v])), 'rgba(80,52,26,0.22)', null);
      stroke(ctx, P.slice(1, 9), 'rgba(74,52,32,0.9)', 0.26);
    };
    horn(2.2, -1.7, 0.86, true); // むこうがわの つの
    const h = headShape(M, at(SIDEHEAD.top), at(SIDEHEAD.low), 9, 16);
    headFill(ctx, h, '#cfb890', () => {
      const { scales, lips } = memo('sideFace', () => sideFace(at));
      for (const [c, p] of scales) quads(ctx, p, c);
      for (const p of lips) stroke(ctx, p, 'rgba(120,90,56,0.5)', 0.2); // うろこの さかいめだけ（白く ぬると 歯に 見えた）
      // まるみ
      for (let k = 0; k < 10; k++) stroke(ctx, at([[0.2, 2.2], [2.4, 3], [5, 3.6], [7.8, 4], [10.4, 3.9]]), 'rgba(60,38,18,0.055)', 0.6 + k * 0.42);
      for (let k = 0; k < 7; k++) stroke(ctx, at([[1, -1], [2.8, -1.4], [6, -2.1], [9, -2.5]]), 'rgba(255,248,230,0.05)', 0.4 + k * 0.4);
      stroke(ctx, at(SIDEHEAD.mouth), 'rgba(70,44,24,0.9)', 0.3);
    }, '#4a3420', 0.38, at([[12.4, 0], [14.4, 0]]));
    const [[ex, ey], [px, py], [nx, ny]] = at([SIDEHEAD.eye, [2.5, 0.35], [0.95, -0.55]]);
    oval(ctx, px, py, 0.42, 0.36, '#3a2012', null);
    oval(ctx, nx, ny, 0.28, 0.22, '#3a2012', null);
    oval(ctx, ex, ey, 1.42, 1.3, 'rgba(120,88,52,0.55)', null);
    mEye(ctx, ex, ey, 1.12, { iris: '#c2aa82', pupil: 'slit', pr: 0.85, ring: 'rgba(48,30,16,0.95)' });
    horn(4.6, -1.75, 0.95, false); // 手前の つの: 目の 上の ふちに かぶさる
    stroke(ctx, at([[3.15, -1.25], [3.8, -1.62], [4.7, -1.66], [5.6, -1.2]]), 'rgba(58,36,18,0.8)', 0.32);
  },
};

// ---------- セイブシシバナヘビ ----------
// 写真で はかった 比（12.jpg 全身・13.jpg せなか・14.jpg よこがお・03.jpg もよう・11.jpg おなか）:
//  全長 : ふとさ = 19 : 1。あたまの 長さは からだの ふとさと 同じ、くびは 0.8（ほとんど くびれない）、しっぽは みじかい。
//  目の 直径は あたまの 0.16、目の まんなかは はなさき〜あごの かどの 0.48、はなの あなは はなさきの 板と 目の まんなか。
//  はなさきの そりかえった 板の 高さは 目の 直径の 2ばい、うしろは あさい 坂で ひたいへ つづく（切れこみは 目の 0.3 より あさい）。
//  せなかの まだらは くびから しっぽまで 38こ くらい（まだら 3 : あいだ 2）、わきに 小さい まだらが 互いちがいに 1〜2れつ
// すがた: ゆるい ひとまきの とぐろ。くびは とぐろを のりこえて 左の 外へ、しっぽは むこうで くるりと 左へ もどる。
// まがりの 半径は からだの ふとさの 1ばい いじょう（うちがわの ふちが とがらない ように）
const HOG = {
  ctrl: course([-36, 3.4], 1, [[14, 2, 13], [22, 2, 4], [24, -2, 0], [68, 178], [22, 2], [94, 176], [18, -6], [46, -148], [11, -16]], 17),
  size: [[0, 0.78], [0.05, 0.8], [0.12, 0.88], [0.24, 0.98], [0.4, 1], [0.7, 1], [0.8, 0.86], [0.86, 0.66], [0.92, 0.42], [0.97, 0.2], [1, 0.05]].map(([t, v]) => [t, v * 8.4, v * 7.4]),
  join: [11, 18], // あたまを つなぐ ところ
  cut: 78, // 上に かさなる 区間（くび〜右の まがり）の おわり
};
// はだの もよう。まだらは ふちの うろこを ところどころ ぬいて、ふぞろいに する
function hogCoat(M, seed) {
  const rnd = seeded(seed);
  const spots = [];
  const N = M.n - 1;
  const per = M.total / 36;
  for (let s = 9; s < M.total - 3; ) {
    const slim = Math.min(1, M.W[Math.round(s / M.step)] / 6);
    const half = per * (0.28 + rnd() * 0.06) * (0.55 + 0.45 * slim);
    const u = (s + half) / M.step;
    spots.push([u, (rnd() - 0.5) * 0.14, half / M.step, slim < 0.62 ? 2 : 0.62 + rnd() * 0.16, 0]);
    for (const sg of [1, -1]) {
      spots.push([u + (per * 0.5 + (rnd() - 0.5) * 1.4) / M.step, sg * (1.16 + rnd() * 0.12), (1.35 + rnd() * 0.5) / M.step, 0.2 + rnd() * 0.06, 0]);
      if (rnd() < 0.7) spots.push([u + ((rnd() - 0.5) * 2) / M.step, sg * (1.62 + rnd() * 0.1), (0.9 + rnd() * 0.5) / M.step, 0.13 + rnd() * 0.05, 1]);
    }
    s += half * 2 + per * (0.36 + rnd() * 0.1) * (0.55 + 0.45 * slim);
  }
  const back = hex('#cbb08a');
  const side = hex('#dcc8a4');
  const belly = hex('#f0e2c8');
  const pale = hex('#eee0c4');
  const brown = hex('#5f4128');
  const dark = hex('#3f2918');
  return (u, th, q, q2) => {
    const d = Math.abs(th);
    // くびの うしろの 2本の ながい こい まだら
    if (u * M.step < 12) {
      const w = 0.34 * Math.sqrt(Math.max(0, 1 - ((u * M.step - 3) / 8.4) ** 2));
      if (Math.abs(d - 0.62) < w) return mix(brown, dark, q * 0.6);
    }
    for (const [su, st, du, dt, kind] of spots) {
      if (Math.abs(su - u) > du * 1.3) continue;
      const x = Math.abs((u - su) / du);
      const y = Math.abs((th - st) / dt);
      const f = x ** 2.6 + y ** 2.6;
      if (f < 1) return kind ? mix(brown, side, 0.25) : f > 0.45 ? mix(brown, dark, 0.35 + q * 0.4) : mix(brown, back, q2 * 0.14);
    }
    const c = d < 1.2 ? mix(back, side, d / 1.2) : mix(side, belly, clamp((d - 1.2) / 0.5, 0, 1));
    // うろこの さきが 白っぽく、わきの 下には オレンジいろの うろこが まじる
    if (d > 1.35 && d < 1.9 && q > 0.72) return hex('#d39a5c');
    return q < 0.3 ? mix(c, pale, 0.6) : c;
  };
}
const hogBody = () => {
  const M = tube({ ctrl: HOG.ctrl, size: HOG.size, n: 260, pitch: 0.8, smooth: 16 });
  const tone = hogCoat(M, 1531);
  const opt = { rows: 26, asp: 1.55, seed: 153, gap: 0.15, deep: 0.68, jit: 0.08, tone };
  return { M, low: scalePlan(M, { ...opt, a: HOG.cut - 8 }), neck: scalePlan(M, { ...opt, b: HOG.cut + 6 }) };
};
// あたま（1 = あたまの 長さの 15ぶんの1。はなさき = 0, 0）
const HOGHEAD = {
  top: [[-0.2, -2.9], [0.3, -3.15], [1.3, -2.85], [2.6, -2.85], [4.2, -3.5], [6.2, -4.35], [8.6, -5], [11, -5.4]],
  low: [[-0.3, -2.1], [0.1, -0.9], [0.8, 0.5], [1.8, 1.7], [3.6, 2.7], [6.2, 3.7], [9, 4.6], [12, 5.2]],
  mouth: [[1.2, 1.15], [3.4, 2.05], [6, 2.85], [8.8, 3.5], [11, 3.75]],
  eye: [7, -1.35],
  bar: [[4.3, -4.6, 1], [5.9, -5, 1], [6.3, -3.3], [6.5, -2.2], [5.9, -1.3], [5.3, -2], [4.8, -3]], // ひたいの こい おび（目の まえへ）
  band: [[7.8, -0.5, 1], [8.7, -0.95, 1], [10, 0.1], [11.5, 1.6], [12.4, 3.1], [11.5, 3.75], [10, 3.45], [8.8, 1.9]], // 目 → 口の はし（下ほど ひろい）
  nape: [[12, -4.7], [15, -5.1], [18.4, -5.1], [20.4, -4.2], [19.6, -2.7], [17, -2], [14.2, -1.9], [12, -2.8]], // くびの こい まだら
  // ひたいの 大きな 板（目の 上・まんなか・うしろ 2まい）。うろこの 小さい ひしがたは ここには ない（12.jpg・14.jpg）
  plates: [
    [[5.9, -3.1], [7, -3.35], [8.6, -3], [9.3, -2.2], [8.5, -2.05], [7, -2.6], [5.9, -2.3]],
    [[6.2, -4.7], [7.8, -5.2], [9.1, -5.1], [8.9, -3.6], [7.3, -3.65], [6.2, -3.4]],
    [[9.3, -5.4], [11.6, -5.8], [12, -4.6], [11.2, -3.4], [9.4, -2.9], [9.1, -3.8]],
    [[9.6, -2.6], [11.2, -3.1], [12, -2.6], [11.2, -1.5], [9.9, -1.2], [9.2, -1.7]],
    [[2.9, -3.2], [4.1, -3.9], [4.6, -2.8], [4.2, -2.1], [3.2, -2.1]],
    [[4.5, -1.8], [5.3, -1.4], [5.5, -0.4], [4.6, -0.2], [4.2, -0.9]],
  ],
};
const hogFace = (at, vMax = 99) => {
  const pale = hex('#efe3cb');
  const sand = hex('#d3ba94');
  const brown = hex('#6a4b33');
  const mouth = curve(HOGHEAD.mouth);
  return headScales(at, [0.6, -6.6, 27, 7.4], [0.62, 0.42], 1534, (u, v, q) => {
    if (v > vMax) return null;
    const p = [u, v];
    if (inside(HOGHEAD.nape, p) || inside(HOGHEAD.band, p)) return mix(brown, sand, q * 0.22);
    if (v > mouth(u) - 1.5) return q > 0.92 && u > 6 ? mix(pale, brown, 0.3) : pale;
    if (Math.abs(u - 10.6 - v * 0.9) < 0.9 && v > -1.6) return pale;
    return q > 0.84 ? mix(sand, brown, 0.35) : mix(sand, pale, q * 0.5);
  }, { deep: 0.7, melt: 4 });
};
// ひたいの 板・おび・くちびる。11.jpg・12.jpg・14.jpg を 見て 場所を きめた
function hogMask(ctx, at) {
  shape(ctx, at([[2.6, -3.2], [4.3, -4.4], [6.2, -5.6], [11.9, -6.4], [12.4, -4.4], [11.6, -2], [10, -1], [8.4, -2.4], [5.4, -0.2], [4.2, 0], [2.8, -1.9]]), '#99795c', null);
  for (const P of HOGHEAD.plates) {
    const [[x0, y0], [x1, y1]] = at([P[0], P[Math.floor(P.length / 2)]]);
    shape(ctx, at(P), lgrad(ctx, x0, y0, x1, y1, ['#ad8e6f', '#886a50']), '#e6d8bd', 0.2);
  }
  // ひたいの こげちゃの おびと、まえ・うしろの 白っぽい 線
  shape(ctx, at(HOGHEAD.bar), '#6a4b33', null);
  stroke(ctx, at([[4.1, -4.4], [4.6, -2.9], [5.2, -1.8]]), '#f2e8d3', 0.34);
  stroke(ctx, at([[6.2, -4.9], [6.5, -3.4], [6.9, -2.75], [8.4, -2.4], [9.3, -1.5]]), '#f2e8d3', 0.34);
  stroke(ctx, at([[8.9, -1.35], [10.4, -0.2], [11.9, 1.5], [12.9, 3.2]]), 'rgba(242,232,211,0.85)', 0.5);
  // うわくちびるの 大きな 板の さかいめ（うすい ちゃいろの 線だけ。白い 四角を ならべると 歯に 見えた）
  const mouth = curve(HOGHEAD.mouth);
  for (let i = 0; i < 7; i++) {
    const u = 2.6 + i * 1.18;
    stroke(ctx, at([[u - 0.15, mouth(u) - 1.6], [u + 0.1, mouth(u) - 0.1]]), 'rgba(120,84,50,0.55)', 0.22);
    stroke(ctx, at([[u + 0.2, mouth(u) + 0.15], [u + 0.35, mouth(u) + 1.15]]), 'rgba(120,84,50,0.35)', 0.2);
  }
}
// はなさきの かたい 板: シャベルの ように うえへ そりかえり、うしろは あさい 坂で ひたいへ つづく
const hogSnout = (ctx, at) => {
  const P = at([[-0.45, -3.5, 1], [0.2, -3.5], [1.2, -2.95], [2.7, -2.85], [3.2, -2.5], [2.6, -1.9], [2, -0.6], [1.75, 0.8], [1.2, 0.95], [0.5, -0.1], [-0.15, -1.3], [-0.55, -2.5]]);
  shape(ctx, P, lgrad(ctx, ...at([[-0.4, -1.6]])[0], ...at([[2.8, -1.9]])[0], ['#b8a288', '#93795f', '#a88a68']), null);
  stroke(ctx, [...P.slice(8), ...P.slice(0, 4)], '#3c281a', 0.42);
  stroke(ctx, P.slice(3, 9), 'rgba(74,48,28,0.6)', 0.26);
  stroke(ctx, at([[-0.15, -3], [0.25, -1.8], [1, -0.4]]), 'rgba(255,244,224,0.5)', 0.4);
};
const hogEye = (ctx, at) => {
  const [[ex, ey], [nx, ny]] = at([HOGHEAD.eye, [3.7, -0.75]]);
  oval(ctx, nx, ny, 0.5, 0.4, '#2a1a10', null);
  oval(ctx, ex, ey, 1.62, 1.54, 'rgba(58,36,20,0.75)', null);
  mEye(ctx, ex, ey, 1.38, { iris: '#a4552c', pupil: 'round', pr: 0.62 });
};
function hogHead(ctx, M, at) {
  const h = headShape(M, at(HOGHEAD.top), at(HOGHEAD.low), HOG.join[0], HOG.join[1]);
  headFill(ctx, h, '#cfb48c', () => {
    for (const [c, p] of memo('hogFace', () => hogFace(at))) quads(ctx, p, c);
    hogMask(ctx, at);
    for (let k = 0; k < 12; k++) stroke(ctx, at([[0.6, 1.4], [3.2, 3.2], [6, 4.3], [9, 5.3], [13, 6]]), 'rgba(60,38,18,0.05)', 0.8 + k * 0.45);
    for (let k = 0; k < 8; k++) stroke(ctx, at([[4, -3], [7, -3.9], [10, -4.4], [14, -4.4]]), 'rgba(255,248,230,0.03)', 0.6 + k * 0.45);
    stroke(ctx, at(HOGHEAD.mouth), 'rgba(66,40,20,0.85)', 0.32);
  }, '#432c1a', 0.42, at([[21, 0], [25, 0]]));
  hogSnout(ctx, at);
  hogEye(ctx, at);
}
const hognoseSnake = {
  group: 'colubrid', level: 2, similar: ['mamushi', 'sidewinder', 'cornSnake'],
  box: [-54, -38, 59, 44],
  draw(ctx) {
    const { M, low, neck } = memo('hog', hogBody);
    const skin = { base: '#c4a880', edge: '#432c1a', edgeW: 0.45, dark: 0.48, gloss: 0 };
    groundShade(ctx, M, { from: 40 });
    paintBody(ctx, M, { ...skin, plan: low, a: HOG.cut - 8 });
    // 上の 区間が 下の からだに おとす かげ
    within(ctx, M.piece(128, 205), () => {
      const line = M.C.slice(6, 80).filter((_, i) => i % 5 === 0).map(([X, Y, Z]) => M.proj([X + 1.5, Y * 0.4, Z + 2]));
      for (let k = 0; k < 7; k++) stroke(ctx, line, 'rgba(24,14,8,0.1)', 9 + k * 2.2);
    });
    // 上の 区間も 同じ うろこの 計算なので、切り口は 下の 区間と ぴったり かさなる
    paintBody(ctx, M, { ...skin, plan: neck, a: 6, b: HOG.cut, line: 12 });
    hogHead(ctx, M, headFrame(-52, -17.5, 4, 1.12));
  },
};

// おなかの はばの ひろい 板（よこ長の うろこが 1れつ）。板 1まいの 中に、白っぽい はし → オレンジの むら → くろい つやの ある まんなか を かさねる。
// ふちは 板ごとに ふぞろいに ちぎれ、くろの 中にも オレンジの はん点が とぶ（11.jpg。まっすぐ 切った くろい 四角を ならべると ピアノの けんばんに 見えた）
function bellyPlan(M, { a = 0, b = M.n - 1, wide = 1.24, long = 2.5, seed = 1, plain = 5 }) {
  const rnd = seeded(seed);
  const lines = [];
  const cream = [[], []];
  const orange = [[], [], []];
  const black = [];
  const flecks = [];
  const wMax = Math.max(...M.W);
  let c = 0; // くろい ところの まんなか・はば（となりの 板と ゆるく つづく）
  let w = 0.4;
  let o = [0.7, 0.7];
  let gap = 0;
  for (let j = 0, u = 0; u < M.n - 1; j++) {
    const du = (long * Math.max(0.3, M.W[Math.round(u)] / wMax)) / M.step;
    const u1 = Math.min(M.n - 1, u + du);
    c = clamp(c * 0.75 + (rnd() - 0.5) * 0.24, -0.22, 0.22);
    w = clamp(w * 0.6 + (0.2 + rnd() * 0.4) * 0.4, 0.2, 0.52);
    o = o.map((v) => clamp(v * 0.5 + (0.5 + rnd() * 0.5) * 0.5, 0.5, 0.97));
    if (gap > 0) gap--;
    else if (rnd() < 0.1) gap = 1;
    const quiet = clamp((j - plain) / 7, 0, 1); // のどは 白っぽく、だんだん こく なる
    if (u1 >= a && u <= b) {
      const i = Math.round((u + u1) / 2);
      // おなかの まんなかから 左右 どちらの ふちへ かくれるかを そろえる（ねじれる ところで 板が うらがえって しっぽを おおった）
      const mid = wrap(PI - M.th1[i] + PI / 2) - PI / 2;
      const at = (t, x) => M.Sf(u + du * (0.08 + t * 0.86) + (1 - x * x) * du * 0.3, M.th1[i] + clamp(mid + x * wide, 0, PI));
      // x0〜x1 の よこの 帯。はしを rag だけ ぎざぎざに
      const strip = (x0, x1, rag) => {
        const xs = [0, 0.25, 0.5, 0.75, 1].map((f) => x0 + (x1 - x0) * f);
        const edge = (x) => [0.02, 0.28, 0.5, 0.76, 0.98].map((t) => at(t, clamp(x + (rnd() - 0.5) * 2 * rag, -1, 1)));
        return [...xs.map((x) => at(0, x)), ...edge(x1), ...xs.map((x) => at(1, x)).reverse(), ...edge(x0).reverse()];
      };
      const blot = (x, r) => {
        const t = 0.2 + rnd() * 0.6;
        return Array.from({ length: 6 }, (_, k) => at(clamp(t + Math.sin((k / 6) * TAU) * r * 2.6 * (0.6 + rnd() * 0.7), 0, 1), clamp(x + Math.cos((k / 6) * TAU) * r * (0.6 + rnd() * 0.7), -1, 1)));
      };
      if (mid > -wide && mid < PI + wide) {
        lines.push([-1.02, -0.5, 0, 0.5, 1.02].map((x) => at(-0.12, x)).concat([1.02, 0.5, 0, -0.5, -1.02].map((x) => at(1.12, x))));
        cream[rnd() < 0.5 ? 0 : 1].push(strip(-1, 1, 0));
        const [oL, oR] = [-o[0] * quiet, o[1] * quiet];
        if (quiet > 0.1) orange[Math.floor(rnd() * 3)].push(strip(oL, oR, 0.065));
        if (quiet > 0.35) {
          const k = quiet * (gap ? 0.35 : 1);
          const [bL, bR] = [c - w * k, c + w * k];
          black.push(strip(bL, bR, 0.08));
          for (let q = 0; q < 2; q++) if (rnd() < 0.62) flecks.push(blot(bL + (bR - bL) * (rnd() < 0.5 ? rnd() * 0.35 : 1 - rnd() * 0.35), 0.03 + rnd() * 0.05)); // くろの 中の オレンジ
          for (let q = 0; q < 2; q++) if (rnd() < 0.5) black.push(blot(rnd() < 0.5 ? bL - 0.05 - rnd() * 0.14 : bR + 0.05 + rnd() * 0.14, 0.025 + rnd() * 0.04));
        }
        if (rnd() < 0.5) cream[0].push(blot(rnd() < 0.5 ? oL + 0.04 : oR - 0.04, 0.05 + rnd() * 0.05)); // ふちの オレンジに 白が くいこむ
      }
    }
    u = u1;
  }
  return [[['#8f8074', lines]], [['#f6ecdc', cream[0]], ['#efe2cc', cream[1]]], [['#dd7a30', orange[0]], ['#e58c3e', orange[1]], ['#e99a4c', orange[2]]], [['#29262d', black]], [['#df7f36', flecks]]];
}
// 2まいめ: しんだ ふり。おなかを 上に むけて ゆるく よじれ、口を あけて したを だらんと たらす（けがや 血は 描かない。おどけた しぐさ）。
// おなかは しっぽの つけねまで 上を むき、しっぽだけ くるりと ねじれて せなかが 上に もどる
const DEAD = {
  ctrl: course([-47, 19], 4, [[18, 8], [26, -8], [64, -172], [24, -4], [64, 170], [36, 10], [46, 38], [41, 30]]),
  // あたま（ふつうの むきで 描いて、上下を さかさに おく）: うわあご → 口の おく → 下あごの 先 → のど
  jaw: [[-0.3, -2.1], [0.1, -0.9], [0.9, 0.7], [1.9, 1.45], [3.6, 2.1], [6, 2.8], [8.4, 3.3], [10.2, 4], [8.4, 4.8], [6.2, 5.75], [4, 6.8], [2.7, 7.6], [2.5, 8.3], [3.4, 8.7], [6.4, 8.6], [9.6, 8.1], [12.4, 7.6]],
};
const deadBody = () => {
  const M = tube({
    ctrl: DEAD.ctrl, size: HOG.size, n: 250, pitch: 0.72, smooth: 14,
    roll: (t) => PI - 0.24 - 0.2 * Math.sin(t * 9) - 2.9 * clamp((t - 0.8) / 0.17, 0, 1) ** 1.4,
  });
  const coat = hogCoat(M, 1542);
  return {
    M,
    plan: {
      layers: [
        ...scalePlan(M, { rows: 26, asp: 1.5, seed: 154, gap: 0.15, deep: 0.68, jit: 0.08, tone: (u, th, q, q2) => (Math.abs(th) > 1.98 ? null : coat(u, th, q, q2)) }).layers,
        ...bellyPlan(M, { seed: 1541 }),
      ],
    },
  };
};

// ---------- ガボンアダー ----------
// 写真で はかった 比（22.jpg・06.jpg 全身・09.jpg 真上・12.jpg もよう・10.jpg・05.jpg あたま）:
//  全長 : いちばん ふとい ところ = 11.6 : 1（ヘビの なかでも とくに ふとい）。くびは からだの 0.35、しっぽは うしろの 1わりで きゅうに とがる。
//  あたまの 長さは からだの ふとさの 1.15ばい、はばは 長さの 0.65、目は 直径が あたまの 0.09 で、はなさきから 3わりの ところ。
//  せなかの うすい ながしかくは くびから しっぽまで 13こ（長さ 0.62 : あいだ 0.38）、はばは からだの 0.25（くびと しっぽでは すこし ほそい）
// すがた: ゆるい S字に ねそべる（22.jpg と 同じ「大きく 2回 おりかえす」型）。C字に 1回だけ おりかえすと ビルマニシキヘビと かげ絵が 同じに なった
const GAB = {
  ctrl: course([-48, -13], -21, [[22, -3, 0], [26, 0], [28, 38], [62, 138], [22, 6], [64, -164], [26, -4], [28, 22]], 1.6),
  size: [[0, 0.34], [0.05, 0.4], [0.13, 0.64], [0.24, 0.88], [0.38, 0.99], [0.55, 1], [0.68, 0.93], [0.78, 0.76], [0.86, 0.52], [0.92, 0.3], [0.97, 0.13], [1, 0.03]].map(([t, v]) => [t, v * 11.8, v * 9]),
};
// もよう（じゅうたんの ような くりかえし）。f = 1つの くりかえしの 中の 場所（0 = ながしかくの あいだ、0.5 = ながしかくの まんなか）、d = せなかからの 角度
function gabCoat(M, seed, count, start = 0) {
  const rnd = seeded(seed);
  const wob = Array.from({ length: count + 2 }, () => [0.3 + rnd() * 0.05, 0.3 + rnd() * 0.05]);
  const cream = hex('#e2d6bc');
  const dark = hex('#33251e');
  const brown = hex('#5c4034');
  const rose = hex('#b98f7c');
  const mauve = hex('#93727a');
  const edge = hex('#dcc6ac');
  const grey = hex('#b9b2ae');
  const buff = hex('#cbb395');
  return (u, th, q, q2) => {
    const s = (u / (M.n - 1)) * count + start;
    const k = clamp(Math.floor(s + 0.5), 0, count + 1);
    const f = s - k; // -0.5〜0.5（0 = あいだ）
    const x = Math.abs(f);
    const d = Math.abs(th);
    // わきの さんかく: せなかの がわが とがり、下へ ひろがる
    const big = wob[clamp(Math.floor(s), 0, count + 1)][th > 0 ? 0 : 1];
    const hl = d < 0.95 ? big * clamp((d - 0.24) / 0.58, 0, 1) : big * clamp(1.15 - (d - 0.95) * 0.9, 0, 1);
    if (x < hl) {
      // 白っぽい ふちは さんかくが ひろい ところだけ（とがった 先まで つけると、糸くずの ような 線が とびだした）
      if (hl > 0.13 && x > hl - 0.055) return mix(edge, cream, q * 0.4);
      if (x < 0.035) return brown;
      return d < 0.85 ? mix(rose, edge, q * 0.18) : mix(rose, mauve, clamp((d - 0.85) * 3, 0, 1) * (0.7 + q * 0.3));
    }
    if (d < 0.34 && x < 0.1) return brown;
    if (d < 1) return q > 0.9 ? brown : mix(dark, brown, q2 * 0.3);
    if (d < 1.36 && x > 0.36) return mix(grey, cream, q * 0.4); // さんかくの あいだの 白っぽい ところ
    if (d < 1.62) return q > 0.35 ? mix(dark, brown, q2 * 0.6) : mauve;
    return q > 0.75 ? brown : mix(buff, mauve, q2 * 0.4);
  };
}
// せなかの うすい ながしかく。はだの つづきに 見える ように、からだと 同じ あみめの うろこを うすい 色で のせ、はしは うろこ 1まいぶんの 段に する。
// くろい ふちどりは つけない（同じ こさの 線で かこんで よこの すじを 入れると、葉や ばんそうこうを はった ように 見えた）
const gabBarList = (M, seed, count, start, cell) => {
  const rnd = seeded(seed);
  const out = { bars: [], light: [], deep: [], mids: [] };
  for (let k = Math.floor(start); k < count + start; k++) {
    const u0 = ((k + 0.5 - start) / count) * (M.n - 1);
    const half = ((0.34 + rnd() * 0.035) / count) * (M.n - 1);
    const w = (0.245 + rnd() * 0.035) * clamp(0.62 + M.W[Math.round(clamp(u0, 0, M.n - 1))] / Math.max(...M.W) / 1.9, 0, 1.08);
    if (u0 - half < 3 || u0 + half > M.n - 2 || !M.seen(Math.round(u0), 0, 0.1)) continue;
    const at = ([x, y]) => M.Sf(u0 + x * half, y * w);
    const n = Math.max(4, Math.round((half * 2 * M.step) / (1.7 * cell))); // ながさの 方向の うろこの 数
    const st = 0.75 / n; // はしの 段の ふかさ
    const side = (sg) => Array.from({ length: 6 }, (_, i) => [-1 + st * 1.4 + ((2 - st * 2.8) * i) / 5, sg * (0.94 + rnd() * 0.12)]);
    out.bars.push([[-1 + st * 1.2, -0.96], ...side(-1), [1 - st * 1.2, -0.96], [1 - st * 0.4, -0.5], [1, -0.32], [1 - st * 0.3, 0.05], [1 - st * 0.1, 0.4], [1 - st, 0.6], [1 - st * 1.2, 0.96], ...side(1).reverse(), [-1 + st * 1.2, 0.96], [-1 + st * 0.5, 0.55], [-1, 0.35], [-1 + st * 0.3, 0], [-1 + st * 0.05, -0.4], [-1 + st, -0.62]].map(at));
    // うろこ（ひしがた）を かぶせ、ところどころ すこし くらく
    for (let a = 1; a < n * 2; a++) {
      for (let b = 0; b < (a % 2 ? 3 : 4); b++) {
        const x = -1 + a / n;
        const y = -0.75 + b * 0.5 + (a % 2 ? 0.25 : 0);
        out[rnd() < 0.24 ? 'deep' : 'light'].push([[x - 0.88 / n, y], [x, y - 0.22], [x + 0.88 / n, y], [x, y + 0.22]].map(at));
      }
    }
    out.mids.push([-0.92, -0.3, 0.3, 0.92].map((x) => at([x, 0])));
  }
  return out;
};
function gabBars(ctx, key, M, seed, count, start = 0, cell = 1) {
  const { bars, light, deep, mids } = memo(key, () => gabBarList(M, seed, count, start, cell));
  quads(ctx, bars, '#c2b196');
  quads(ctx, light, '#dfd4bd');
  quads(ctx, deep, '#c6b8a0');
  for (const m of mids) stroke(ctx, m, 'rgba(120,96,74,0.3)', 0.32 * cell); // まんなかの うすい くぼみ
}
// あたま（1 = あたまの 長さの 28ぶんの1。はなさき = 0, 0。手前が v の ＋）。10.jpg の 点を はかった 形: かれはの ような ひろい さんかく。
// うしろの ふくらみ（あごの かど）は 大きな 丸みで くびへ つなぐ（かくばった かどに すると 紙を 切って のせた ように 見えた）
const GABHEAD = {
  far: [[-0.1, 0.2], [0.2, -1], [1.3, -2.1], [4.4, -3.5], [8, -5], [12, -6.7], [15.6, -7.9], [18.4, -8], [20.8, -7.1], [22.8, -5.6], [25, -4.6]],
  near: [[0, 1.5], [0.8, 3.1], [2.8, 4.9], [6.2, 6.6], [11, 8.2], [15.6, 9.2], [19, 9.3], [21.5, 8.5], [23.4, 7], [25.4, 5.4]],
  eye: [7.8, 2.4],
  // 目の 下から あごの かどまで ひろがる こげちゃの さんかくと、それを 2つに わける うすい すじ
  dark: [[7.2, 3.2, 1], [8.7, 3.1, 1], [11.5, 4.1], [15.4, 5.7], [18.8, 7.3], [21.2, 9.2, 1], [21, 12, 1], [4.8, 12, 1], [5.4, 7.2], [6.3, 5]],
  slash: [[8.5, 3.5], [9.3, 5], [10.4, 7.2], [11.2, 10.2], [12.5, 10.2], [11.4, 6.9], [9.7, 4.4], [8.9, 3.3]],
};
const gabFace = (at, fine) => {
  const cream = hex('#dfccb6');
  const pink = hex('#cbb0a0');
  const ochre = hex('#bd9060');
  return headScales(at, [0, -8.8, 31, 10.4], [0.55 * fine, 0.36 * fine], 1561, (u, v, q) => {
    const c = mix(mix(cream, pink, q * 0.45), ochre, clamp((7.4 - u) / 5, 0, 0.9));
    return c;
  }, { gap: 0.09, deep: 0.8 });
};
function gabHead(ctx, M, at, key, k, from, to, fade = [26, 29.4]) {
  const h = headShape(M, at(GABHEAD.far), at(GABHEAD.near), from, to);
  const w = 0.42 * Math.sqrt(k);
  headFill(ctx, h, '#d8c4ad', () => {
    for (const [c, p] of memo(key, () => gabFace(at, k > 2 ? 0.92 : 1.1))) quads(ctx, p, c);
    shape(ctx, at(GABHEAD.dark), lgrad(ctx, ...at([[9, 3]])[0], ...at([[12, 9.4]])[0], ['#2e211b', '#4a372d', '#5a463a']), null);
    shape(ctx, at(GABHEAD.slash), '#d9b9a4', null);
    shape(ctx, at([[3.9, 2.7], [6.6, 2.1], [6.7, 3], [5, 3.1]]), 'rgba(46,33,27,0.85)', null); // 目の まえの 小さな くろい すじ
    // さんかくの 中の うろこ
    if (k > 2) for (let i = 0; i < 9; i++) for (const sg of [0, 1]) stroke(ctx, at(sg ? [[6.4 + i * 1.7, 5 + i * 0.35], [5.6 + i * 1.7, 9.6]] : [[7 + i * 1.6, 3.4 + i * 0.55], [9.6 + i * 1.6, 9.8]]), 'rgba(150,122,104,0.2)', 0.4);
    // まるみ: 手前の がわは 下へ まわりこんで くらく、目から うしろの ひろい ところは 光を うける
    for (let j = 0; j < 9; j++) stroke(ctx, at([[-0.4, 2.2], [1.2, 4.2], [6, 7.4], [12, 9.4], [18, 10.2], [23, 9.2], [25.4, 6.6]]), 'rgba(48,28,16,0.077)', k * (0.4 + j * 0.66));
    for (let j = 0; j < 8; j++) stroke(ctx, at([[21.6, -7.6], [23.6, -6], [26, -5]]), 'rgba(48,28,16,0.045)', k * (0.4 + j * 0.4));
    for (let j = 0; j < 6; j++) stroke(ctx, at([[3, -2], [8, -3.8], [13, -4.8], [18, -5]]), 'rgba(255,250,236,0.074)', k * (0.7 + j * 0.95));
    for (let j = 0; j < 8; j++) stroke(ctx, at([[12, 2.6], [16, 4.2], [19.6, 5.8]]), 'rgba(255,250,236,0.04)', k * (0.7 + j * 0.4));
    // まんなかの ほそい すじ（はの じくの ような こげちゃの 線）: はなの あなの あいだから くびの もようまで つづく
    const mid = [[2.7, -0.5], [5, -0.8], [8, -1.15], [12, -1.2], [16, -1.2], [20, -1], [24, -0.6], [29, 0.2]];
    const half = [0.08, 0.28, 0.42, 0.33, 0.4, 0.3, 0.34, 0.08].map((x) => x * (k > 2 ? 0.68 : 0.95));
    shape(ctx, at([...mid.map(([u, v], i) => [u, v - half[i]]), ...mid.map(([u, v], i) => [u, v + half[i]]).reverse()]), '#3a2418', null);
    // うしろの かどの くろい てん（左右 1つずつ）と、まばらな 小さい てん（10.jpg）
    shape(ctx, at([[16.4, -6.9], [17.6, -7.3], [18.3, -6.6], [17.4, -6], [16.6, -6.2]]), '#33251e', null);
    shape(ctx, at([[20.2, 6.1], [21.4, 6.2], [22, 6.8], [21, 7]]), '#33251e', null);
    for (const [u, v] of [[17.6, 2.2], [19.4, 3.1], [20.3, 2], [18.6, 4.4], [21.4, 3.6], [13.2, -4.4], [19, -3.6], [10.6, -3], [15, 1.4]]) oval(ctx, ...at([[u, v]])[0], 0.2 * k, 0.13 * k, 'rgba(51,37,30,0.75)', null, 0, 0.4);
    // 口の 線（とじて いる。まえと よこの ふちだけ 見える）
    stroke(ctx, at([[0.3, 2.3], [1.5, 3.6], [3.4, 4.9], [6.2, 6]]), 'rgba(70,44,28,0.6)', 0.3 * k);
  }, '#33241b', w, at(fade.map((u) => [u, 0])));
  const [[ex, ey], [nx, ny]] = at([GABHEAD.eye, [2.7, 1.7]]);
  oval(ctx, nx, ny, 0.55 * k, 0.4 * k, 'rgba(60,34,20,0.85)', null);
  // はなの あなの あいだの 小さな 2本の つの: はなさきと 同じ 黄土いろの、上を むいた 小さな とがり
  for (const [u, v] of [[1.7, -0.75], [1.8, 0.35]]) {
    shape(ctx, at([[u - 0.42, v + 0.34], [u - 0.2, v - 0.2], [u + 0.1, v - 0.78, 1], [u + 0.34, v - 0.1], [u + 0.5, v + 0.36], [u, v + 0.5]]), lgrad(ctx, ...at([[u, v - 0.8]])[0], ...at([[u, v + 0.5]])[0], ['#f0d8ac', '#d3a873', '#bd9060']), null);
    shape(ctx, at([[u + 0.1, v - 0.76, 1], [u + 0.34, v - 0.1], [u + 0.5, v + 0.36], [u + 0.12, v + 0.3, 1]]), 'rgba(96,60,30,0.4)', null);
    stroke(ctx, at([[u - 0.36, v + 0.1], [u - 0.2, v - 0.2], [u + 0.1, v - 0.78, 1], [u + 0.34, v - 0.1], [u + 0.46, v + 0.2]]), 'rgba(84,52,28,0.6)', 0.07 * k);
  }
  oval(ctx, ex, ey, 1.42 * k, 1.3 * k, 'rgba(66,44,32,0.6)', null);
  mEye(ctx, ex, ey, 1.2 * k, { iris: '#a58c7a', pupil: 'slit', pr: 0.8, ring: 'rgba(30,18,12,0.95)' });
}
const gaboonViper = {
  group: 'viper', level: 2, similar: ['burmesePython', 'mamushi', 'sidewinder'],
  box: [-76, -44, 74, 62],
  draw(ctx) {
    const { M, plan } = memo('gab', () => {
      const m = tube({ ctrl: GAB.ctrl, size: GAB.size, n: 240, pitch: 0.86, smooth: 18 });
      return { M: m, plan: scalePlan(m, { rows: 32, asp: 1.55, seed: 156, gap: 0.12, gapColor: hex('#46342b'), jit: 0.07, tone: gabCoat(m, 1563, 13) }) };
    });
    groundShade(ctx, M);
    paintBody(ctx, M, { plan, base: '#5c4034', edge: '#2a1c15', edgeW: 0.5, dark: 0.45, gloss: 0, a: 1, line: 3, over: (c) => gabBars(c, 'gabBars', M, 1564, 13) });
    gabHead(ctx, M, headFrame(-73, -7.4, -13, 1), 'gabFace', 1, 5, 12);
  },
};

// かれは 1まい: つけね（軸）→ とがった 先。まんなかの すじと よこの すじ、ふちの ちぎれを 入れる。あたまより めだたない うすい 茶いろ
function dryLeaf(ctx, x, y, len, w, deg, [light, mid, dark], seed) {
  const q = headFrame(x, y, deg);
  const rnd = seeded(seed);
  const bow = (t) => Math.sin(t * PI) * len * 0.05;
  const half = (t) => w * Math.sin(Math.min(1, t * 1.06) ** 0.72 * PI) ** 0.8;
  const ts = Array.from({ length: 13 }, (_, i) => i / 12);
  const up = ts.map((t) => [t * len, bow(t) - half(t) * (0.94 + rnd() * 0.1)]);
  const dn = ts.map((t) => [t * len, bow(t) + half(t) * (0.9 + rnd() * 0.12)]).reverse();
  const P = q([...up.slice(0, -1), [len * 1.07, bow(1), 1], ...dn.slice(1)]);
  shape(ctx, P.map(([a, b, c]) => (c ? [a + 1.6, b + 2, c] : [a + 1.6, b + 2])), 'rgba(70,56,40,0.14)', null);
  stroke(ctx, q([[-len * 0.16, len * 0.03], [-len * 0.06, 0.2], [1, 0]]), dark, 1.1);
  shape(ctx, P, lgrad(ctx, ...q([[len * 0.5, -w]])[0], ...q([[len * 0.5, w]])[0], [light, mid, dark]), 'rgba(70,44,22,0.75)', 0.45);
  within(ctx, P, () => {
    const line = ts.map((t) => [t * len, bow(t)]);
    shape(ctx, q([...line, ...ts.map((t) => [t * len, bow(t) + half(t) * 1.02]).reverse()]), 'rgba(80,48,20,0.12)', null);
    ctx.beginPath(); // すじは まとめて 1回で ひく（1本ずつだと 描く 時間が かかる）
    for (let i = 1; i < 9; i++) {
      const t = i / 9.5;
      for (const sg of [-1, 1]) trace(ctx, q([[t * len, bow(t)], [(t + 0.07) * len, bow(t) + sg * half(t) * 0.55], [(t + 0.12) * len, bow(t) + sg * half(t) * 1.02]]), false);
    }
    ctx.strokeStyle = 'rgba(84,52,24,0.42)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
    stroke(ctx, q(line), 'rgba(84,52,24,0.8)', 0.75);
    for (let i = 0; i < 7; i++) oval(ctx, ...q([[rnd() * len, (rnd() - 0.5) * w * 1.1]])[0], 0.5 + rnd() * 1.1, 0.4 + rnd() * 0.7, 'rgba(76,46,22,0.35)', null, 0, rnd() * 3);
  });
}
// 2まいめ: かれはの なかの あたま。あたまの 形と 色が かれはに そっくり なのを くらべて 見せる。くびの うしろから もようの ある どうが
// まがって あたまの むこうへ まわり、はしは かれはの 下へ かくれる（くびの すぐ うしろを 葉で かくすと、あたまだけが おちて いる ように 見えた）
const NEST = { x: -84, y: 8, deg: 7, k: 3 };

export const SPECIES = { glassLizard, sidewinder, hognoseSnake, gaboonViper };
export const MARK_POINTS = {
  glassLizard: [[65.4, 18.5, 1], [-35, 13.8, -1], [-77.7, -1.4, -1], [30, -7, 1]],
  sidewinder: [[-53.2, -18.8, -1], [20, 34, 1], [70.4, -1, 1], [36, -15, 1]],
  hognoseSnake: [[-52, -20.4, -1], [6, -13.5, 1], [-41.2, -15, 1], [2, 34, 1]],
  gaboonViper: [[-55, -12.7, -1], [22, -36.8, 1], [40, 5, 1], [-58.9, -4, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵 ----------
glassLizard.alt = {
  box: [-79, -43, 101, 43],
  draw(ctx) {
    const { M, plan, q, scales } = memo('glassFace', faceNeck);
    const plates = memo('glassPlates', facePlates);
    const k = FACE.k;
    fadeOut(ctx, [-80, -62, 112, 60], [[58, 0], [94, 12]], (c) => {
      paintBody(c, M, {
        plan, a: 29, line: 40, base: '#8f8350', edge: '#3f3418', edgeW: 0.8, dark: 0.26, gloss: 0.2,
        over: (o) => {
          for (const [p, color, rear, shine] of scales) {
            shape(o, p, color, null);
            stroke(o, rear, 'rgba(88,76,36,0.72)', 0.42);
            stroke(o, shine, 'rgba(250,246,214,0.42)', 0.5);
          }
          // みぞ: ひふの ひだ。上の がわが かぶさって かげに なり、おくに 細く こい すじ、下の ふちは うすく 光る。中に 小さな うろこ
          // はじまりは 耳の うしろ（はなさき〜耳の 0.3 はなれた ところ）で、高さは からだの まんなか（14.jpg）
          const w = (i) => clamp((i - 56) / 26, 0.03, 1);
          const mid = (i) => M.th1[i] + 1.68;
          const strip = (lo, hi, color) => quads(o, [bandOf(M, 56, 119, (i) => mid(i) + lo * w(i), (i) => mid(i) + hi * w(i))], color);
          for (let j = 0; j < 12; j++) strip(-0.03 - 0.022 * j, 0.03, 'rgba(48,36,12,0.075)');
          strip(-0.02, 0.05, 'rgba(34,24,8,0.85)');
          strip(0.05, 0.13, 'rgba(240,232,190,0.55)');
          for (let i = 66; i < 119; i += 3) stroke(o, [M.S(i, mid(i) - 0.12 * w(i)), M.S(i + 1, mid(i) - 0.035 * w(i))], 'rgba(36,26,10,0.35)', 0.4);
        },
      });
      const h = headShape(M, q(GLASS.top.slice(0, -1)), q(GLASS.low.slice(0, -1)), 40, 54);
      headFill(c, h, '#a99c5c', () => {
        const box = q([[-1, 1.5], [6, 1.6], [12.6, 1.5], [18, 3], [22, 5], [22, 9], [10, 7.4], [-1, 4.8]]);
        shape(c, box, lgrad(c, ...q([[14, 3]])[0], ...q([[19, 3]])[0], ['#cabf88', 'rgba(202,191,136,0)']), null);
        for (const [p, r] of plates) {
          const [, v] = p[0];
          const [cu] = p[1];
          const al = clamp((19 - cu) / 3, 0, 1);
          const base = v > 1.5 ? [206, 196, 144] : v < -2.4 ? [150, 142, 86] : [172, 161, 98];
          const L = base.map((x) => x + (r - 0.5) * 16);
          const P = q(p);
          shape(c, P, `rgba(${L.map(Math.round).join(',')},${al})`, `rgba(84,72,34,${0.75 * al})`, 0.4);
          // 板の 上がわの つや
          stroke(c, [P[0], P[1], P[2]].map(([x, y]) => [x + 0.5, y + 1]), `rgba(255,252,222,${0.34 * al})`, 0.8);
        }
        // まるみ
        const under = lgrad(c, ...q([[14, 6]])[0], ...q([[21, 6]])[0], ['rgba(48,34,10,0.05)', 'rgba(48,34,10,0)']); // くびの ほうへ きえる（とちゅうで 切ると 段が 見えた）
        for (let j = 0; j < 14; j++) stroke(c, q([[-0.2, 1.2], [0.4, 2.2], [1.3, 3], [4.9, 4.2], [9.7, 5.5], [14.4, 6.6], [22, 7.4]]), under, k * (0.6 + j * 0.36));
        for (let j = 0; j < 10; j++) stroke(c, q([[1.5, -1.5], [4.5, -2.7], [8.2, -3.6], [12.8, -4], [17, -4.1]]), 'rgba(255,252,226,0.035)', k * (0.3 + j * 0.24));
        // はなの 先の 板と 口の 線
        shape(c, q([[-0.3, -0.6], [1, -1], [1.5, 0.2], [1.4, 1.4], [0.3, 1.5], [-0.4, 0.8]]), '#b4a86a', 'rgba(84,72,34,0.7)', 0.4);
        stroke(c, q([[0.05, 1.15], ...GLASS.mouth]), '#3a2a10', 1.1);
        stroke(c, q(GLASS.mouth.map(([u, v]) => [u, v + 0.22])), 'rgba(250,244,206,0.5)', 0.7);
      }, '#3f3418', 0.8, q([[17.2, 1], [19.6, 1]]));
      // 耳の あな
      const [[nx, ny], [ex, ey]] = q([[2.3, -0.3], GLASS.eye]);
      for (let j = 0; j < 6; j++) shape(c, q(earSlit(2.3 - j * 0.2)), 'rgba(60,44,16,0.12)', null);
      shape(c, q(earSlit(1.15)), '#150c05', null);
      stroke(c, q([[17.05, -0.75], [17.1, 0], [17.35, 0.75]]), 'rgba(246,238,196,0.7)', 0.9);
      // はなの あな
      oval(c, nx, ny, 0.62 * k, 0.55 * k, '#c4b97e', 'rgba(84,72,34,0.6)', 0.4);
      oval(c, nx + 0.3, ny + 0.2, 0.33 * k, 0.3 * k, '#150c05', null);
      // 目と まぶた: 上と 下の あつい まぶたの ふち（ヘビには ない）
      oval(c, ex, ey, 1.75 * k, 1.5 * k, '#a99d5e', 'rgba(70,58,26,0.8)', 0.5, -0.2);
      for (let j = 0; j < 11; j++) {
        const a = (j / 11) * TAU + 0.2;
        stroke(c, [[ex + Math.cos(a) * 1.3 * k, ey + Math.sin(a) * 1.16 * k], [ex + Math.cos(a) * 1.66 * k, ey + Math.sin(a) * 1.42 * k]], 'rgba(84,72,34,0.6)', 0.4);
      }
      oval(c, ex, ey, 1.26 * k, 1.12 * k, '#d3c88e', 'rgba(60,46,18,0.9)', 0.5, -0.2);
      oval(c, ex, ey, 1.04 * k, 0.94 * k, '#1a1008', null);
      mEye(c, ex, ey, 0.86 * k, { iris: '#b5764a', pupil: 'round', pr: 0.46, ring: 'rgba(20,10,4,0.95)' });
      // 上まぶた: 目の 上の ふちに すこし かぶさる（とじられる 目だと わかる）
      shape(c, [[ex - 1.16 * k, ey - 0.12 * k, 1], [ex - 0.86 * k, ey - 0.78 * k], [ex, ey - 1.12 * k], [ex + 0.86 * k, ey - 0.8 * k], [ex + 1.16 * k, ey - 0.12 * k, 1], [ex + 0.72 * k, ey - 0.5 * k], [ex, ey - 0.66 * k], [ex - 0.72 * k, ey - 0.5 * k]], '#cabd82', 'rgba(50,36,12,0.9)', 0.5);
    });
  },
  marks: [[1, 62, -3.2, 1], [2, 16.5, -2.7, 1], [3, 49, 9, 1]],
};

hognoseSnake.alt = {
  box: [-66, -55, 92, 30],
  draw(ctx) {
    const { M, plan } = memo('dead', deadBody);
    groundShade(ctx, M, { from: 8 });
    paintBody(ctx, M, { plan, base: '#8c7a66', edge: '#432c1a', edgeW: 0.45, dark: 0.42, gloss: 0.16, a: 7, line: 13 });
    const up = headFrame(-63, 7.5, 6, 1.12);
    const at = (pts) => up(pts.map(([u, v, ...z]) => [u, -v, ...z])); // 上下 さかさ
    // 口の なか（ももいろ。おくは すこし こい）
    shape(ctx, at([[1.7, 1.1], [4, 1.9], [8, 2.8], [10.8, 4], [8.6, 5], [5, 6.6], [3, 7.6], [3.4, 6.4], [4.4, 5], [4.2, 3.4], [2.8, 2.2]]), '#e2a49c', '#5a3226', 0.3);
    shape(ctx, at([[5.8, 3.1], [8, 3.4], [10, 4], [7.8, 4.8], [6, 5.4], [5.4, 4.3]]), '#b8696a', null);
    const h = headShape(M, at(DEAD.jaw), at(HOGHEAD.top), 13, 20);
    headFill(ctx, h, '#cfb48c', () => {
      for (const [c, p] of memo('deadFace', () => hogFace(at, 4))) quads(ctx, p, c);
      hogMask(ctx, at);
      // 下あごと のど（うえを むく）は クリーム色。あごの ふちに そって くちびるの 板が ならび、その おくに 小さい うろこ
      shape(ctx, at([[10.4, 4], [8.4, 4.8], [4, 6.8], [1.6, 8], [2, 10], [12, 9.6], [25, 9], [25, 2.6], [14, 2.4], [11.6, 3.4]]), lgrad(ctx, ...at([[20.5, 5]])[0], ...at([[25, 5]])[0], ['#f3e6d0', 'rgba(243,230,208,0)']), null);
      for (let i = 0; i < 8; i++) {
        const [u, v] = [3.3 + i * 0.98, 7.15 - i * 0.44];
        stroke(ctx, at([[u, v], [u + 0.3, v + 0.62], [u + 0.42, v + 1.05]]), 'rgba(140,102,66,0.55)', 0.2);
      }
      stroke(ctx, at([[2.9, 8.2], [5, 7.45], [8, 6.1], [11.2, 4.9]]), 'rgba(140,102,66,0.45)', 0.2);
      for (let i = 0; i < 6; i++) stroke(ctx, at([[5.4 + i * 1.5, 7.3 - i * 0.45], [6 + i * 1.6, 8.2 - i * 0.35], [6.4 + i * 1.7, 9.2 - i * 0.2]]), 'rgba(150,110,76,0.32)', 0.2);
      for (let k = 0; k < 9; k++) stroke(ctx, at([[0.2, -3.6], [3, -4], [6, -5], [9, -5.6], [13, -5.8]]), 'rgba(50,30,14,0.06)', 0.8 + k * 0.5);
    }, '#432c1a', 0.42, at([[21, 0], [25.5, 0]]));
    hogSnout(ctx, at);
    hogEye(ctx, at);
    // した: 口から 出て、はなさきの 前を だらんと じめんへ たれる。先は ふたまた
    stroke(ctx, at([[7.6, 4.2], [4.4, 4], [1.4, 3.2], [-1.2, 1], [-2.1, -1.6], [-1.9, -3.8]]), '#3a2030', 0.85);
    stroke(ctx, at([[-1.95, -3.6], [-2.4, -5], [-3.4, -6]]), '#3a2030', 0.55);
    stroke(ctx, at([[-1.95, -3.6], [-1.4, -5], [-0.9, -6.2]]), '#3a2030', 0.55);
    stroke(ctx, at([[6.8, 4.35], [4.4, 4.2], [1.6, 3.5]]), 'rgba(255,220,220,0.35)', 0.3);
  },
  marks: [[0, -63.2, 10.6, -1], [1, 66, -25.5, 1]],
};

gaboonViper.alt = {
  box: [-88, -70, 94, 66],
  draw(ctx) {
    const { M, plan, at } = memo('nest', () => {
      const { x, y, deg, k } = NEST;
      const m = tube({
        ctrl: course([-14, 21], 3, [[20, 2], [96, -184], [33, -6]]),
        size: [[0, 3.3 * k, 3 * k], [0.12, 3.8 * k, 3.4 * k], [0.3, 5.6 * k, 4.8 * k], [0.55, 6.8 * k, 5.6 * k], [0.8, 7.2 * k, 6 * k], [1, 7.2 * k, 6 * k]],
        n: 200, pitch: 1.2, smooth: 10,
      });
      return { M: m, at: headFrame(x, y, deg, k), plan: scalePlan(m, { rows: 34, asp: 1.5, seed: 157, gap: 0.12, gapColor: hex('#46342b'), jit: 0.07, tone: gabCoat(m, 1565, 5, -0.3) }) };
    });
    dryLeaf(ctx, 86, 42, 58, 15, 168, ['#d9bd8e', '#c09a66', '#9c7444'], 1571);
    groundShade(ctx, M, { dx: 2.5, dz: 2 });
    paintBody(ctx, M, { plan, base: '#5c4034', edge: '#2a1c15', edgeW: 0.7, dark: 0.45, gloss: 0, line: 13, a: 5, over: (c) => gabBars(c, 'nestBars', M, 1566, 5, -0.3, 2) });
    dryLeaf(ctx, -40, -66, 66, 21, 66, ['#d2ae7c', '#b48856', '#8f6538'], 1572);
    dryLeaf(ctx, 8, -56, 62, 16, 168, ['#c49a66', '#a67a48', '#7f5830'], 1573);
    for (let j = 0; j < 7; j++) shape(ctx, at([...GABHEAD.far, ...GABHEAD.near.slice().reverse()]).map(([a, b]) => [a + 0.4 + j * 0.5, b + 0.6 + j * 0.75]), 'rgba(40,26,14,0.052)', null);
    dryLeaf(ctx, -76, 54, 60, 16, -14, ['#dcc294', '#c39d68', '#9c7444'], 1574);
    gabHead(ctx, M, at, 'nestFace', NEST.k, 21, 38);
  },
  marks: [[0, -42, 9.5, 1], [1, 36, -31, 1], [3, -46, 32.4, -1]],
};
