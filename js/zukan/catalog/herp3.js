// catalog/herp3.js — はちゅうるい・りょうせいるいの ずかん画 その2: ヘビ 6種（v0.26.0）
// なかま（GROUPS）と タブ（ORDERS）は herp.js。文字（名前・分類・見分けポイント）は i18n/zukan/herp.js。
// きまり: かわいさより「その種類だと 見分けられる」こと。見分けポイント（marks）を 先に 決めて、小さな 絵（64〜250px）でも
// 見える ように 色の ちがいは 線では なく 面で 描く。左むき。口は とじて おだやかに（きばや した を 見せて おどかさない）。
// 描き方は どうぶつの アオダイショウ（animal4.js）と 同じ「立体の つつ」: あたまから しっぽまで だえんの 輪切りを ならべ、
// ななめ上から 見た 形に うつす。もようは つつの 表面の 場所（芯の どこ・まわりの どの 角度）で 決めるので、まるみに そって まがる。
// アオダイショウと ちがうのは、とぐろや もちあげた くび（からだが 自分の 前を とおる）を 描く ため、からだを 1つの りんかくで
// ぬった あと、手前を とおる 区間だけを べつの 紙に 描いて 上に かさねる こと（drawBody の front。同じ 表面の 計算で 描くので
// つなぎめが 出ない）。きつい まがりかどの りんかくの 小さな 輪は untangle で けす。

import { PI, trace, shape, stroke, oval, within, seeded, mEye } from '../draw.js';

const TAU = PI * 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// 表（[t, 値] の ならび）を なめらかに つなぐ（はば・高さ）。点ごとに 止まらない ように 3次の 曲線で つなぐ
// （点と 点の あいだを S字で つなぐと、点の 多い あたまの りんかくが なみうった ため）
const curve = (tab) => (t) => {
  let i = 0;
  while (i < tab.length - 2 && t > tab[i + 1][0]) i++;
  const [t0, v0] = tab[i];
  const [t1, v1] = tab[i + 1];
  const h = t1 - t0;
  const u = Math.min(1, Math.max(0, (t - t0) / h));
  const slope = (j) => {
    const a = tab[Math.max(0, j - 1)];
    const b = tab[Math.min(tab.length - 1, j + 1)];
    return (b[1] - a[1]) / (b[0] - a[0] || 1);
  };
  const m0 = slope(i) * h;
  const m1 = slope(i + 1) * h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
};

// きつい まがりかどの うちがわでは、りんかく（つつの ふち）が 小さな 輪に なって 交わる（つばめの しっぽの 形）。
// 近くで 交わる ところを みつけたら、その あいだの 点を 交わる 点に まとめて 輪を けす（点の 数は かえない。
// 何番めの 点が 芯の どこか を そろえて おく ため）。とぐろで 遠くの からだと 交わるのは そのまま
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
    const a = P[i];
    const b = P[i + 1];
    const ax0 = Math.min(a[0], b[0]);
    const ax1 = Math.max(a[0], b[0]);
    const ay0 = Math.min(a[1], b[1]);
    const ay1 = Math.max(a[1], b[1]);
    for (let j = Math.min(n - 2, i + span); j >= i + 2; j--) {
      // はなれた 線は すぐ とばす（ほとんどが そう。交わりを ちゃんと もとめるのは かさなる ときだけ）
      const c = P[j];
      const d = P[j + 1];
      if ((c[0] < ax0 && d[0] < ax0) || (c[0] > ax1 && d[0] > ax1) || (c[1] < ay0 && d[1] < ay0) || (c[1] > ay1 && d[1] > ay1)) continue;
      const X = cut(a, b, c, d);
      if (X) {
        for (let k = i + 1; k <= j; k++) P[k] = X;
        i = j;
        break;
      }
    }
  }
  return P;
}

// ---------- 立体の からだ ----------
// ctrl = 芯の 点 [X（右）, はらの 高さ, Z（手前）]（はなさき → しっぽの 先）。wTab・hTab = 輪切りの よこ・たての 半径（t = 0 はなさき → 1 しっぽの 先）。
// 輪切りの むき（せなかの むき）は いちばん 水平な ところから 両はしへ「ねじれない ように」はこぶ（平行移動）。じめんに ねて いる
// ところは せなかが 真上、もちあげた くびは せなかが うしろを むく。roll(t) で さらに ねじる（コブラの フードを こちらへ むける など）、
// upright = あたまの せなかを 真上に もどす はんい（t）
function snakeBody({ ctrl, n = 160, wTab, hTab, pitch = 0.72, yaw = 0.1, roll = null, noseCap = 0.8, tipCap = 1.4, upright = 0 }) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const proj = ([X, Y, Z]) => [X * cy + Z * sy, -(Y * cp - (-X * sy + Z * cy) * sp)];
  const D = [-sy * cp, sp, cy * cp]; // 見る 人の ほうへ むかう むき
  const dense = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < 16; k++) {
      const t = k / 16;
      const f = (q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t * t * t);
      dense.push([f(0), f(1), f(2)]);
    }
  }
  dense.push(ctrl[ctrl.length - 1]);
  const acc = [0];
  for (let i = 1; i < dense.length; i++) acc.push(acc[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1], dense[i][2] - dense[i - 1][2]));
  const total = acc[acc.length - 1];
  const N = n;
  const C = [];
  for (let i = 0, j = 1; i < N; i++) {
    const s = (total * i) / (N - 1);
    while (j < acc.length - 1 && acc[j] < s) j++;
    const u = (s - acc[j - 1]) / (acc[j] - acc[j - 1] || 1);
    C.push([0, 1, 2].map((q) => dense[j - 1][q] + (dense[j][q] - dense[j - 1][q]) * u));
  }
  const Wf = curve(wTab);
  const Hf = curve(hTab);
  const W = [];
  const H = [];
  const lift = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    W.push(Wf(t));
    H.push(Hf(t));
    lift.push(C[i][1]);
    C[i][1] += H[i]; // はらが じめん（または 下の からだ）に のる
  }
  const T = [];
  for (let i = 0; i < N; i++) {
    const a = C[Math.max(0, i - 1)];
    const b = C[Math.min(N - 1, i + 1)];
    T.push(unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]));
  }
  // はこびはじめは いちばん 水平な ところ（たてに 立てた しっぽの 先から はじめると、上むきが きまらず からだ ぜんたいが ねじれた）
  const Nn = new Array(N);
  let i0 = 0;
  for (let i = 0; i < N; i++) if (Math.abs(T[i][1]) < Math.abs(T[i0][1])) i0 = i;
  const carry = (from, to, step) => {
    let prev = [0, 1, 0];
    for (let i = from; i !== to; i += step) {
      const k = dot(prev, T[i]);
      prev = unit([prev[0] - k * T[i][0], prev[1] - k * T[i][1], prev[2] - k * T[i][2]]);
      Nn[i] = prev;
    }
  };
  carry(i0, N, 1);
  carry(i0, -1, -1);
  // upright: はなさきから t = upright までは せなかを 真上（世界の 上）へ むけなおす（S字の くびで ねじれた あたまを まっすぐに）
  if (upright > 0) {
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const w = Math.max(0, Math.min(1, (upright - t) / 0.03));
      if (w <= 0) continue;
      const k = T[i][1];
      const up = unit([-k * T[i][0], 1 - k * T[i][1], -k * T[i][2]]);
      Nn[i] = unit([0, 1, 2].map((q) => Nn[i][q] * (1 - w) + up[q] * w));
    }
  }
  if (roll) {
    for (let i = 0; i < N; i++) {
      const a = roll(i / (N - 1));
      if (!a) continue;
      const b = cross(T[i], Nn[i]);
      Nn[i] = unit([0, 1, 2].map((q) => Nn[i][q] * Math.cos(a) + b[q] * Math.sin(a)));
    }
  }
  const B = T.map((t, i) => cross(t, Nn[i]));
  // th = 0 が せなかの まんなか、PI が おなかの まんなか。th1〜th1+PI が 見えて いる 半分
  const th1 = [];
  for (let i = 0; i < N; i++) th1.push(Math.atan2(-dot(Nn[i], D) / H[i], dot(B[i], D) / W[i]));
  const S3 = (i, th) => [0, 1, 2].map((q) => C[i][q] + H[i] * Nn[i][q] * Math.cos(th) + W[i] * B[i][q] * Math.sin(th));
  // うつす 計算は まっすぐ（平行移動の ない 1次）なので、輪切りごとに 中心・せなか・よこの むきを 先に 画面へ うつして おく
  // （表面の 点を 何万回も もとめるので、毎回 立体の 点を 作って うつすと おそかった）
  const P0 = C.map((c) => proj(c));
  const PN = Nn.map((v, i) => proj([v[0] * H[i], v[1] * H[i], v[2] * H[i]]));
  const PB = B.map((v, i) => proj([v[0] * W[i], v[1] * W[i], v[2] * W[i]]));
  const S = (i, th) => {
    const c = Math.cos(th);
    const s = Math.sin(th);
    return [P0[i][0] + PN[i][0] * c + PB[i][0] * s, P0[i][1] + PN[i][1] * c + PB[i][1] * s];
  };
  // 見える はんいの 中へ よせる（かくれた がわの もようは ふちに よせて つぶす）
  const vis = (i, th, m = 0.04) => {
    const d = (((th - th1[i]) % TAU) + TAU) % TAU;
    if (d >= m && d <= PI - m) return th;
    if (d > PI - m && d < PI * 1.5) return th1[i] + PI - m;
    return th1[i] + m;
  };
  // th = ta〜tb の うち 見えて いる ところ（[はじめ, おわり]）。見えなければ 近い ほうの ふちに つぶす
  const visSpan = (i, ta, tb, m = 0.04) => {
    const lo = (((ta - th1[i]) % TAU) + TAU) % TAU;
    const hi = lo + (tb - ta);
    let best = null;
    for (const off of [0, -TAU]) {
      const s = Math.max(m, lo + off);
      const e = Math.min(PI - m, hi + off);
      if (e > s && (!best || e - s > best[1] - best[0])) best = [s, e];
    }
    if (!best) {
      const c = ((((lo + hi) / 2) % TAU) + TAU) % TAU;
      const e = c > PI / 2 && c < PI * 1.5 ? PI - m : m;
      best = [e, e];
    }
    return [th1[i] + best[0], th1[i] + best[1]];
  };
  const seen = (i, th, m = 0.04) => {
    const d = (((th - th1[i]) % TAU) + TAU) % TAU;
    return d > m && d < PI - m;
  };
  // とちゅうの 輪切り（u は 0〜N-1 の 小数）
  const Sf = (u, th, clampVis = true) => {
    const i0 = Math.max(0, Math.min(N - 2, Math.floor(u)));
    const f = Math.max(0, Math.min(1, u - i0));
    const a = S(i0, clampVis ? vis(i0, th) : th);
    const b = S(i0 + 1, clampVis ? vis(i0 + 1, th) : th);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  const upper = untangle(th1.map((th, i) => S(i, th)));
  const lower = untangle(th1.map((th, i) => S(i, th + PI)));
  // はなさき・しっぽの 先の まるい ふた（見えて いる ふちから ふちへ 半だえん）
  const cap = (i, dir, len, k) => {
    const e = [0, 1, 2].map((q) => S3(i, th1[i])[q] - C[i][q]);
    const out = [];
    for (let j = 1; j < k; j++) {
      const a = (j / k) * PI;
      out.push(proj([0, 1, 2].map((q) => C[i][q] + e[q] * Math.cos(a) + T[i][q] * dir * len * Math.sin(a))));
    }
    return out;
  };
  const nose = cap(0, -1, W[0] * noseCap, 4);
  const tip = cap(N - 1, 1, W[N - 1] * tipCap, 3);
  // 区間 a〜b の りんかく。はしが 切れて いる ところは、その 輪切りの 見えて いる 半周（表面の 線）で 切る
  // （まっすぐ 切ると、つつが こちらへ まがる ところで 切り口と 表面の あいだに もようの ない 三角が 出た）
  const arc = (i, back) => {
    const out = [];
    for (let j = 1; j < 8; j++) out.push(S(i, th1[i] + (back ? 8 - j : j) * (PI / 8)));
    return out;
  };
  const piece = (a, b) => {
    const out = [];
    if (a === 0) out.push(...nose.slice().reverse());
    for (let i = a; i <= b; i++) out.push((i === a && a > 0) || (i === b && b < N - 1) ? [...upper[i], 1] : upper[i]);
    out.push(...(b === N - 1 ? tip : arc(b, false)));
    for (let i = b; i >= a; i--) out.push((i === a && a > 0) || (i === b && b < N - 1) ? [...lower[i], 1] : lower[i]);
    if (a > 0) out.push(...arc(a, true));
    return out;
  };
  // 見える がわ（あたまの よこの、こちらを むいて いる ほう）: +1 なら th = +PI/2 が 手前
  const side = (i) => (dot(B[i], D) > 0 ? 1 : -1);
  return { N, C, W, H, T, Nn, B, D, lift, th1, S3, S, Sf, vis, visSpan, seen, upper, lower, nose, tip, piece, side, proj, total };
}

// 表面の だえんの もよう（u0 = 芯の どこ、th0 = まわりの 角度、du・dth = 半径）。かくれた がわに ある ものは 描かない。
// jit = ふちの ゆらぎ（ふぞろいに する）
function spot(ctx, M, u0, th0, du, dth, color, seed, { jit = 0.18, k = 14, rot = 0 } = {}) {
  const rnd = typeof seed === 'number' ? seeded(seed) : seed; // 数なら その もようだけの 乱数（区間に よらず 同じ 形）
  const pts = [];
  let hidden = 0;
  const ph = rnd() * TAU;
  const w1 = 0.5 + rnd();
  // まるごと うらがわに ある もようは 点を もとめずに やめる（どうせ 描かない。乱数は 上で 同じだけ 使って おくので、
  // あとの もようの 形は かわらない）。eu・et = もようが とどく 芯の はんい・角度の はんい
  const eu = (1 + jit) * (Math.abs(du * Math.cos(rot)) + Math.abs(dth * Math.sin(rot)));
  const et = (1 + jit) * (Math.abs(du * Math.sin(rot)) + Math.abs(dth * Math.cos(rot))) + 0.05;
  let back = true;
  for (let i = Math.max(0, Math.floor(u0 - eu)), i1 = Math.min(M.N - 1, Math.ceil(u0 + eu)); i <= i1 && back; i++) {
    const d = (((th0 - M.th1[i]) % TAU) + TAU) % TAU;
    back = d > PI + et && d < TAU - et;
  }
  if (back) return null;
  for (let j = 0; j < k; j++) {
    const a = (j / k) * TAU;
    const r = 1 + jit * (Math.sin(a * 2 + ph) * 0.6 + Math.sin(a * 3 * w1 + ph * 2) * 0.4);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    const u = u0 + du * (x * Math.cos(rot) - y * Math.sin(rot));
    const th = th0 + dth * (x * Math.sin(rot) + y * Math.cos(rot));
    const iu = Math.max(0, Math.min(M.N - 1, Math.round(u)));
    if (!M.seen(iu, th, 0.02)) hidden++;
    pts.push(M.Sf(u, th));
  }
  if (hidden > k * 0.8) return null;
  if (Array.isArray(ctx)) ctx.push(pts); // あつめて あとで まとめて ぬる（fillAll）
  else shape(ctx, pts, color, null);
  return pts;
}

// 同じ 色の もようを 1回で ぬる（1つずつ ぬると 数百回に なって おそかった）。
// 形の まわる むきを そろえて おくと、かさなった ところも ぬけない
function fillAll(ctx, polys, color) {
  if (!polys.length) return;
  ctx.beginPath();
  for (const p of polys) {
    let a = 0;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]);
    trace(ctx, a < 0 ? p.slice().reverse() : p, true);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// からだを まく 輪（しっぽの しま・くびの おび）。見えて いる 半分（ふちから ふちまで）だけを 描く。
// bend = せなかの まんなかほど うしろ（＋）／まえ（−）へ ずらす 量（V字の おび）
function ring(ctx, M, u0, du, color, { bend = 0, steps = 14 } = {}) {
  const a = [];
  const b = [];
  for (let j = 0; j <= steps; j++) {
    const f = j / steps;
    const at = (u) => {
      const i = Math.max(0, Math.min(M.N - 1, Math.round(u)));
      const th = M.th1[i] + 0.03 + f * (PI - 0.06);
      const w = Math.atan2(Math.sin(th), Math.cos(th));
      return [th, bend * (1 - Math.abs(w) / PI)];
    };
    const [t0, o0] = at(u0);
    const [t1, o1] = at(u0 + du);
    a.push(M.Sf(u0 + o0, t0, false));
    b.push(M.Sf(u0 + du + o1, t1, false));
  }
  shape(ctx, [...a, ...b.reverse()], color, null);
}

// 輪切りの ある 角度の 線（u = a〜b）。見えない ところで 切る
function runs(M, thAt, a, b, m = 0.04) {
  const out = [];
  let cur = [];
  for (let i = a; i <= b; i++) {
    const th = thAt(i);
    if (M.seen(i, th, m)) cur.push(M.S(i, th));
    else if (cur.length) {
      if (cur.length > 1) out.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

// 手前を とおる からだを、べつの 紙（見えない キャンバス）に 描いてから 1まいで かさねる。
// 同じ キャンバスに うすい 色を 何まいも かさねて 描くと、切った はしの ぼかしが 重なって 細い 線（つなぎめ）が 見えた ため。
// box = 描く はんい（絵の 座標）。紙が 作れない ところ（Node の テスト）では そのまま 描く
// 紙は ふつうの canvas を さきに 使う（OffscreenCanvas だと 上に かさねる たびに 紙 ぜんたいの うつしが できて、
// ガラガラヘビで 1まい 2〜3ミリ秒 おそかった。描ける 絵は 同じ）
let spare = null; // 見えない キャンバスは 1まいを 使いまわす（毎回 作ると おそかった）
function layer(ctx, box, fn) {
  const can = ctx.canvas;
  const make = typeof document !== 'undefined'
    ? (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
    : typeof OffscreenCanvas !== 'undefined' ? (w, h) => new OffscreenCanvas(w, h) : null;
  if (!can || !make || typeof ctx.getTransform !== 'function') {
    fn(ctx);
    return;
  }
  const m = ctx.getTransform();
  const xs = [];
  const ys = [];
  for (const [x, y] of [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]]) {
    xs.push(m.a * x + m.c * y + m.e);
    ys.push(m.b * x + m.d * y + m.f);
  }
  const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 2);
  const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 2);
  const x1 = Math.min(can.width, Math.ceil(Math.max(...xs)) + 2);
  const y1 = Math.min(can.height, Math.ceil(Math.max(...ys)) + 2);
  if (x1 <= x0 || y1 <= y0) return;
  const w = x1 - x0;
  const h = y1 - y0;
  if (!spare || spare.width < w || spare.height < h) spare = make(Math.max(w, spare?.width ?? 0), Math.max(h, spare?.height ?? 0));
  const o = spare.getContext('2d');
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.clearRect(0, 0, w, h);
  o.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0);
  fn(o);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(spare, 0, 0, w, h, x0, y0, w, h);
  ctx.restore();
}

// からだを ぬる。まず からだ ぜんたいを 1つの りんかくで ぬり、そのあと front = 手前を とおる 区間 [a, b] を
// 奥から じゅんに 上へ 描きなおす（とぐろで からだが かさなる ところ）。front の 区間の はしは かさならない ところに 置く。
// paint(c, a, b) = 区間 a〜b の もよう（c に 描く。りんかくの 中だけに 出る。どの 区間でも 同じ 場所に 同じ もようが 出る ように、
// もようの 形は 区間に よらず 決めて おく）。belly = おなかの 色（見える ところだけ）。
// net = せなかの うろこの あみめ、keel = うろこの すじ（つやの ない うろこ）、gloss = せなかの つや（つるつるの うろこ）
function drawBody(ctx, M, {
  front = [], base, edge, edgeW = 0.6, belly = null, bellyW = 0.95, scute = 'rgba(80,70,50,0.45)',
  paint = null, net = 'rgba(30,24,14,0.3)', netW = 0.3, netPitch = 0.34, keel = null, gloss = 0.2, dark = 0.3, headEnd = 0,
}) {
  const N = M.N;
  const Wm = M.W.reduce((s, w) => s + w, 0) / N;
  const slope = 1 / Math.max(2, Wm); // うろこの あみめが ほぼ ひしがた（正方形を 45度）に なる かたむき
  const L = [-0.45, -0.89]; // 光（画面の 左上から）
  // 見えて いる はばの うち、光が あたる 位置（0 = upper がわ、1 = lower がわ）
  const lit = M.upper.map((p, i) => {
    const q = M.lower[i];
    const dx = p[0] - q[0];
    const dy = p[1] - q[1];
    const l = Math.hypot(dx, dy) || 1;
    return Math.max(0.12, Math.min(0.88, 0.5 - 0.4 * ((dx * L[0] + dy * L[1]) / l)));
  });
  const at = (i, f) => M.th1[i] + 0.04 + f * (PI - 0.08);
  const renderPiece = (c, a, b) => {
    const out = M.piece(a, b);
    shape(c, out, base, null);
    within(c, out, () => {
      if (paint) paint(c, a, b);
      // おなか（はばの ひろい うろこが ならぶ。見える ところだけ）
      if (belly) {
        const top = [];
        const bot = [];
        for (let i = a; i <= b; i++) {
          const [t0, t1] = M.visSpan(i, PI - bellyW, PI + bellyW);
          top.push(M.S(i, t0));
          bot.push(M.S(i, t1));
        }
        shape(c, [...top, ...bot.reverse()], belly, null);
        c.beginPath();
        for (let i = a - (a % 2); i <= b; i += 2) {
          let first = true;
          for (let th = PI - bellyW; th <= PI + bellyW + 1e-6; th += bellyW / 3) {
            if (!M.seen(i, th, 0.02)) {
              first = true;
              continue;
            }
            const [x, y] = M.S(i, th);
            if (first) c.moveTo(x, y);
            else c.lineTo(x, y);
            first = false;
          }
        }
        c.strokeStyle = scute;
        c.lineWidth = 0.35;
        c.stroke();
      }
      // うろこの あみめ: つつに まきつく 2しゅるいの らせん
      if (net) {
        c.beginPath();
        // らせんは つつを ぐるぐる まわり つづける（見えない がわは seen で とばす）ので、1周ぶんの 本数で 足りる
        const nl = Math.round(TAU / netPitch);
        const pitch = TAU / nl;
        const i0 = Math.max(a, headEnd);
        for (const sgn of [1, -1]) {
          for (let k = 0; k < nl; k++) {
            let first = true;
            for (let i = i0 - (i0 % 2); i <= b; i += 2) {
              const th = k * pitch + sgn * (M.total * i) / (N - 1) * slope;
              const d = Math.abs(((th % TAU) + TAU) % TAU - PI);
              if (!M.seen(i, th, 0.06) || (belly && d < bellyW)) {
                first = true;
                continue;
              }
              const [x, y] = M.S(i, th);
              if (first) c.moveTo(x, y);
              else c.lineTo(x, y);
              first = false;
            }
          }
        }
        c.strokeStyle = net;
        c.lineWidth = netW;
        c.lineJoin = 'bevel';
        c.lineCap = 'butt';
        c.stroke();
      }
      // うろこの すじ（キール。つやの ない ざらっと した うろこ）: 芯に そった 短い 線を ずらして ならべる
      if (keel) {
        c.beginPath();
        const k0 = Math.max(a, headEnd);
        for (let i = k0 - (k0 % 2); i < b; i += 2) {
          let k = 0;
          for (let th = -PI; th < PI; th += netPitch * 0.9, k++) {
            const t2 = th + ((i >> 1) % 2) * netPitch * 0.45 + ((((i * 7919 + k * 104729) % 1000) / 1000) - 0.5) * 0.05;
            const d = Math.abs(((t2 % TAU) + TAU) % TAU - PI);
            if (!M.seen(i, t2, 0.25) || (belly && d < bellyW + 0.1)) continue;
            const p = M.S(i, t2);
            const q = M.S(Math.min(N - 1, i + 1), t2);
            c.moveTo(p[0] + (q[0] - p[0]) * 0.2, p[1] + (q[1] - p[1]) * 0.2);
            c.lineTo(p[0] + (q[0] - p[0]) * 1.3, p[1] + (q[1] - p[1]) * 1.3);
          }
        }
        c.strokeStyle = keel;
        c.lineWidth = 0.32;
        c.lineCap = 'butt';
        c.stroke();
      }
      // まるみ: 光の あたる 線（lit）から はなれる ほど くらく、ふちも すこし くらく、光の 線に うすい つや。
      // 太い 線で ぬると きつい まがりかどで となりの からだに はみだしたので、つつの 表面の 帯（ここの 区間だけ）で ぬる
      const band = (f0, f1, color) => {
        const A = [];
        const Bq = [];
        for (let i = a; i <= b; i++) {
          const x0 = Math.max(0, Math.min(1, f0(i)));
          const x1 = Math.max(x0, Math.min(1, f1(i)));
          A.push(M.S(i, at(i, x0)));
          Bq.push(M.S(i, at(i, x1)));
        }
        // 点が 輪切りごとに こまかく ならぶので、曲線で つながず 直線で つなぐ（見た目は 同じで、ぬる 手間が へる）
        c.beginPath();
        c.moveTo(A[0][0], A[0][1]);
        for (let q = 1; q < A.length; q++) c.lineTo(A[q][0], A[q][1]);
        for (let q = Bq.length - 1; q >= 0; q--) c.lineTo(Bq[q][0], Bq[q][1]);
        c.closePath();
        c.fillStyle = color;
        c.fill();
      };
      for (const d of [0.25, 0.45, 0.65]) {
        band(() => 0, (i) => lit[i] - d, `rgba(20,14,6,${dark * 0.26})`);
        band((i) => lit[i] + d, () => 1, `rgba(20,14,6,${dark * 0.31})`);
      }
      band(() => 0, () => 0.05, `rgba(20,14,6,${dark * 0.3})`);
      band(() => 0.95, () => 1, `rgba(20,14,6,${dark * 0.4})`);
      if (gloss > 0) {
        band((i) => lit[i] - 0.13, (i) => lit[i] + 0.13, `rgba(255,250,232,${gloss * 0.45})`);
        band((i) => lit[i] - 0.05, (i) => lit[i] + 0.05, `rgba(255,255,248,${gloss * 0.7})`);
      }
    });
    // ふち（切った はしには 線を ひかない）
    const up = M.upper.slice(a, b + 1);
    const lo = M.lower.slice(a, b + 1);
    stroke(c, a === 0 ? [...M.nose.slice().reverse(), ...up] : up, edge, edgeW);
    stroke(c, a === 0 ? [M.nose[M.nose.length - 1], ...lo] : lo, edge, edgeW);
    if (b === N - 1) stroke(c, [M.upper[N - 1], ...M.tip, M.lower[N - 1]], edge, edgeW);
  };
  // 手前に 描きなおす 区間は、さきに ぬる からだからは はぶく（2どぬりで おそく ならない ように）。
  // はぶく さかいは 3点 だけ 手前の 区間の 中へ のばして、切れめが 手前の 区間の 下に かくれる ように する
  const main = [];
  let from = 0;
  for (const [a, b] of [...front].sort((p, q) => p[0] - q[0])) {
    if (a > from) main.push([from, Math.min(N - 1, a + 3)]);
    from = Math.max(from, b - 3);
  }
  if (from < N - 1) main.push([from, N - 1]);
  for (const [a, b] of main) renderPiece(ctx, a, b);
  for (const [a, b] of front) {
    const out = M.piece(a, b);
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [x, y] of out) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    layer(ctx, [x0 - 2, y0 - 2, x1 + 2, y1 + 2], (c) => renderPiece(c, a, b));
  }
}

// じめんの かげ（からだの 真下。じめんから はなれた ところは 描かない）。つづいて いる ところごとに 1つの 帯に して、
// ぜんぶを 1回で ぬる（まるい はしの 線を つなぐと かさなった ところが こく なり、点々に 見えた ため。
// 1回で ぬれば 帯どうしが かさなっても こく ならない）。extra = いっしょに ぬる 形（とぐろの あなの かげ など。絵の 座標）
function groundShade(ctx, M, { dx = 2.4, dz = 0.6, maxLift = 3, alpha = 0.13, grow = 1.02, extra = [] } = {}) {
  const polys = [...extra];
  let L = [];
  let R = [];
  const flush = () => {
    if (L.length > 2) polys.push([...L, ...R.reverse()]);
    L = [];
    R = [];
  };
  for (let i = 0; i < M.N; i++) {
    if (M.lift[i] > maxLift) {
      flush();
      continue;
    }
    const g = [M.T[i][2], 0, -M.T[i][0]];
    const gl = Math.hypot(g[0], g[2]) || 1;
    const w = M.W[i] * grow + 0.5;
    L.push(M.proj([M.C[i][0] + dx + (g[0] / gl) * w, 0, M.C[i][2] + dz + (g[2] / gl) * w]));
    R.push(M.proj([M.C[i][0] + dx - (g[0] / gl) * w, 0, M.C[i][2] + dz - (g[2] / gl) * w]));
  }
  flush();
  fillAll(ctx, polys, `rgba(70,58,44,${alpha})`);
}

// ならべた 点の 列（芯の 点の 作り方。とぐろの ぐるぐるを 角度と 半径で 作る）
function spiral(cx, cz, a0, a1, r0, r1, n, y0 = 0, y1 = y0) {
  const out = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const a = ((a0 + (a1 - a0) * t) * PI) / 180;
    const r = r0 + (r1 - r0) * t;
    out.push([cx + r * Math.cos(a), y0 + (y1 - y0) * t, cz + r * Math.sin(a)]);
  }
  return out;
}

// あたまの 部品の 位置: i = 芯の 何番め、a = よこの 角度（PI/2 が 真よこ。小さいと 上、大きいと 下）
const headAt = (M, u, a) => M.Sf(u, M.side(Math.round(u)) * a, false);

// ---------- ニホンマムシ（じめんに ねて ゆるい S字。あたまを すこし もちあげる。ななめ上から） ----------
// 比率: 全長 40〜65センチで ふとく みじかい（絵では はばを 全長の 10ぶんの1 に して、ほかの ヘビより ずんぐり 見せる）。しっぽは みじかく（全長の 7ぶんの1）、
// おしりの あなの うしろで きゅうに ほそく なる。あたまは はばの ひろい さんかくで、ほそい くびと はっきり わかれる。
// 目は たての ひとみ、目と はなの あなの あいだに ピット（ねつを 感じる あな）。目の うしろから あごへ こい おび、その 上に うすい 線。
// 地色は あかっぽい ちゃいろ。せなかの 左右に「銭形（ぜにがた）」: ふちの こい まるい もようで、まんなかに こい 点が ある。
// すがた: からだの まんなかを 高く まげると しゃくとりむしに 見えたので、じめんに ぺたりと ねた ひくい S字（なみは 長さに くらべて 小さく）に した
const mamushi = {
  group: 'viper', level: 2, similar: ['habu', 'westernDiamondbackRattlesnake', 'sidewinder', 'hognoseSnake', 'gaboonViper'],
  box: [-94, -31, 92, 23],
  draw(ctx) {
    // v0.26.1: 前は 太い からだを 1回だけ くねらせて いて、まんなかが ふくれた ツチノコの 形に 見えた（開発者の 指摘）。
    // 写真の マムシに あわせて、はばを 3わり ほそく し、からだを 長く して 地面の 上で 4回 くねらせる（ハブより なみを 大きく つめて、
    // からだを よせあつめて いる すがた）。
    // ふとさは しっぽの 手前まで ほぼ 同じに して（まんなかだけ ふくらませない）、しっぽは みじかく すぼめる
    const M = snakeBody({
      ctrl: [
        [-92, 6, 2], [-84, 6.8, 2], [-76, 5.4, 3], [-69, 2, 7], [-63, 0, 15], [-55, 0, 22], [-45, 0, 19], [-39, 0, 4],
        [-33, 0, -13], [-24, 0, -22], [-14, 0, -19], [-8, 0, -3], [-2, 0, 14], [7, 0, 22], [17, 0, 19], [23, 0, 3],
        [29, 0, -13], [38, 0, -21], [48, 0, -18], [54, 0, -4], [60, 0, 9], [69, 0, 15], [79, 0, 13], [86, 0, 7], [91, 0, 3],
      ],
      n: 230,
      wTab: [[0, 2.4], [0.008, 4], [0.018, 5.8], [0.028, 7.4], [0.038, 8.6], [0.048, 9.2], [0.056, 8.4], [0.064, 5.8], [0.072, 5], [0.09, 6.2], [0.16, 7.2], [0.66, 7.4], [0.78, 6.6], [0.86, 5], [0.92, 3], [0.97, 1.4], [1, 0.5]],
      hTab: [[0, 1.8], [0.008, 2.4], [0.018, 3], [0.028, 3.6], [0.038, 4.1], [0.048, 4.4], [0.056, 4.2], [0.064, 3.8], [0.072, 3.8], [0.09, 4.8], [0.16, 5.8], [0.66, 6], [0.78, 5.4], [0.86, 4.2], [0.92, 2.6], [1, 0.5]],
      noseCap: 0.6,
      // 上から すこし 多めに 見る（左右に ならぶ 銭形が 両方 見える ように）。あたまだけ よこを こちらへ むけて、
      // 目の うしろの こい おびが 見える ように する
      pitch: 0.84,
      roll: (t) => -0.55 * (1 - Math.min(1, Math.max(0, (t - 0.085) / 0.06))),
    });
    const N = M.N;
    groundShade(ctx, M);
    const rnd = seeded(711);
    // 銭形の 位置: 左右 ペアで ならぶが、左右の ずれ・大きさ・たて横の 比・間かくを ふぞろいに する。
    // ところどころ 左右が せなかで つながって くら（鞍）の 形に なる（本物の マムシに よく ある）
    // coin = [u, th, du, dth, 中の ずれ]
    const coins = [];
    const saddles = [];
    for (let u = 21, k = 0; u < N * 0.86; k++) {
      const pair = [];
      for (const sg of [1, -1]) {
        const s = 0.75 + rnd() * 0.55;
        const asp = 0.8 + rnd() * 0.6;
        const cu = u + (rnd() - 0.5) * 6;
        // th: 手前の 列は わきの まえ、むこうの 列は せなかの むこうがわ（ななめ上から 見て ふちに つぶれない ところ）
        const th = sg > 0 ? 1.0 + (rnd() - 0.5) * 0.2 : -0.5 + (rnd() - 0.5) * 0.14;
        const w = (10.4 / M.W[Math.round(cu)]) ** 0.3; // ほそい ところでも 小さく なりすぎない ように
        pair.push([cu, th, 4.1 * s * Math.sqrt(asp) * w, (0.56 * s * w) / Math.sqrt(asp), rnd() < 0.35 ? (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd() * 0.5) : 0]);
      }
      coins.push(...pair);
      if (k === 2 || k === 5 || k === 8) saddles.push(pair);
      u += 10 + rnd() * 3.4;
    }
    const lows = [];
    for (let u = 18; u < N * 0.85; u += 4 + rnd() * 3) for (const sg of [1, -1]) lows.push([u + rnd() * 2, sg * (1.75 + rnd() * 0.15)]);
    drawBody(ctx, M, {
      base: '#a8714a', edge: '#3a2416', belly: '#8a7a68', bellyW: 0.85, net: 'rgba(50,30,16,0.16)', keel: 'rgba(60,36,18,0.18)', gloss: 0.1, dark: 0.32, headEnd: 14,
      paint: (c, a, b) => {
        // せなかの まんなかは すこし こい（ふちが ゆるく なみうつ 帯）
        const top = [];
        const bot = [];
        for (let i = Math.max(a, 10); i <= b; i++) {
          const w = 0.5 + 0.08 * Math.sin(i * 0.9) + 0.06 * Math.sin(i * 2.3);
          top.push(M.S(i, M.vis(i, -w)));
          bot.push(M.S(i, M.vis(i, w)));
        }
        if (top.length > 1) shape(c, [...top, ...bot.reverse()], 'rgba(110,62,34,0.3)', null);
        // 銭形: うすい ふちの こい まるい もよう → 中は すこし あかるい → まんなかに こい 点。
        // 中の 形を すこし ずらして、ふちの 片がわが ほそい もの・ひらいた ものも まぜる
        const rim = [];
        const inner = [];
        const dot0 = [];
        coins.forEach(([u, th, du, dth, off], n) => {
          if (u < a - 8 || u > b + 8) return;
          const q = seeded(7190 + n);
          const r = 0.75 + q() * 0.05;
          spot(rim, M, u, th, du, dth, '', 7130 + n * 3, { jit: 0.2 });
          spot(inner, M, u + off * du * 0.24, th + (q() - 0.5) * dth * 0.2, du * r, dth * r, '', 7131 + n * 3, { jit: 0.2 });
          spot(dot0, M, u + (q() - 0.4) * du * 0.25, th + (q() - 0.5) * dth * 0.25, du * 0.2 + 0.25, dth * 0.22 + 0.03, '', 7132 + n * 3, { jit: 0.22, k: 10 });
        });
        // くら: 左右の 銭形の ふちを せなかの 上で つなぐ 帯（まんなかが すこし くびれる）
        saddles.forEach(([A, B], n) => {
          if (Math.max(A[0], B[0]) < a - 8 || Math.min(A[0], B[0]) > b + 8) return;
          const q = seeded(7300 + n);
          const side = (sgn) => {
            const out = [];
            for (let j = 0; j <= 4; j++) {
              const f = j / 4;
              const pinch = 1 - 0.2 * Math.sin(f * PI) + (q() - 0.5) * 0.14;
              const u = A[0] + (B[0] - A[0]) * f + sgn * (A[2] + (B[2] - A[2]) * f) * 0.86 * pinch;
              out.push(M.Sf(u, A[1] + (B[1] - A[1]) * f));
            }
            return out;
          };
          rim.push([...side(-1), ...side(1).reverse()]);
          // くらの 中にも 銭形の 中と 同じ 色の 帯を とおす（2つの 銭形が とけて 1つの 輪に なった 形。こい 色だけだと
          // 2つの 輪を 棒で つないだ「てつあれい」に 見えた）。ふちは すこし ゆらす
          const q2 = seeded(7400 + n);
          const ph = q2() * TAU;
          const strip = (sgn) => {
            const out = [];
            for (let j = 0; j <= 8; j++) {
              const f = j / 8;
              const pinch = 1 - 0.2 * Math.sin(f * PI);
              const wob = 1 + 0.3 * (Math.sin(f * 7 + ph + sgn) * 0.6 + (q2() - 0.5) * 0.5);
              const du = (A[2] + (B[2] - A[2]) * f) * Math.max(0.2, 0.86 * pinch - 0.3) * wob;
              out.push(M.Sf(A[0] + (B[0] - A[0]) * f + sgn * du, A[1] + (B[1] - A[1]) * f));
            }
            return out;
          };
          inner.push([...strip(-1), ...strip(1).reverse()]);
        });
        fillAll(c, rim, '#3e2414');
        fillAll(c, inner, '#8e5a36');
        fillAll(c, dot0, '#2a160c');
        // わきの 下の ほうの 小さな こい 点
        const low = [];
        lows.forEach(([u, th], n) => {
          if (u > a - 3 && u < b + 3) spot(low, M, u, th, 1.1, 0.16, '', 7140 + n, { k: 8 });
        });
        fillAll(c, low, 'rgba(50,28,14,0.6)');
      },
    });
    // あたま
    const sg = M.side(6);
    within(ctx, M.piece(0, 18), () => {
      // 目の うしろから あごの かどへ こい おび（目の うしろで はじまり、うしろ下へ ひろがる 面）、その 上に うすい 線
      const band = [];
      for (let i = 5; i <= 16; i++) band.push(M.S(i, sg * (PI / 2 - 0.3 + (i - 5) * 0.03)));
      for (let i = 16; i >= 5; i--) band.push(M.S(i, sg * (PI / 2 + 0.25 + (i - 5) * 0.05)));
      shape(ctx, band, 'rgba(46,24,12,0.9)', null);
      stroke(ctx, [5, 7, 9, 11, 13, 15].map((i) => M.S(i, sg * (PI / 2 - 0.44 + (i - 5) * 0.028))), 'rgba(232,212,170,0.8)', 0.8);
      // うわくちびるは うすい
      const lip = [];
      for (let i = 1; i <= 7; i++) lip.push(M.S(i, sg * (PI / 2 + 0.4)));
      for (let i = 7; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.85)));
      shape(ctx, lip, 'rgba(214,190,150,0.7)', null);
    });
    // 口の 線（とじた 口。あごの かどで りんかくから はみださない ように 切る）
    within(ctx, M.piece(0, 24), () => stroke(ctx, [0, 2, 4, 6, 8, 10, 11].map((i) => M.S(i, sg * (PI / 2 + 0.45))), 'rgba(30,16,8,0.8)', 0.5));
    // 目の 上の かど（まゆの ような うろこ）と 目
    const [ex, ey] = headAt(M, 5, PI / 2 - 0.42);
    mEye(ctx, ex, ey, 1.9, { iris: '#c07a3a', pupil: 'slit', pr: 0.55 });
    stroke(ctx, [3, 5, 7].map((i) => M.S(i, sg * (PI / 2 - 0.95))), 'rgba(40,22,10,0.2)', 0.45);
    // ピット（目と はなの あなの あいだの 下）と はなの あな
    const [px, py] = headAt(M, 3, PI / 2 + 0.05);
    oval(ctx, px, py, 0.75, 0.55, '#1c0e06', null);
    const [nx, ny] = headAt(M, 1, PI / 2 - 0.35);
    oval(ctx, nx, ny, 0.55, 0.42, '#1c0e06', null);
  },
};

// ---------- ハブ（ほそながい からだを じめんに のばし、ひくい S字で くねらせる。あたまを すこし もちあげる） ----------
// 比率: 1.3〜2.2メートルで ほそい（絵では はばを 全長の 24ぶんの1 に した）。あたまは 大きく 長い さんかく（やりの 先の 形）で、
// くびが とても ほそい。しっぽは 全長の 6ぶんの1 くらい。地色は きいろっぽい（クリーム〜うすい オリーブ）。
// せなかと わきに ふちの ぎざぎざした こい みどりがかった 黒の もようが つながって、くさりや あみの 目の ように 見える
// （黒は せなかの 3〜4わり。地の きいろが 主で、黒は その 上の あみ）。
// すがた: たてに 大きく くねらせると 立った ばねに 見えたので、なみを 長さに くらべて 小さく した（じめんに ねて いる）
const habu = {
  group: 'viper', level: 2, similar: ['mamushi'],
  box: [-95, -19, 97, 17],
  draw(ctx) {
    const M = snakeBody({
      ctrl: [
        [-93, 6, 1], [-85, 7, 1], [-77, 5.6, 1.5], [-70, 2.2, 4], [-63, 0, 8], [-53, 0, 11], [-41, 0, 6], [-29, 0, -5], [-17, 0, -12],
        [-4, 0, -11], [8, 0, -1], [19, 0, 9], [31, 0, 12], [43, 0, 6], [54, 0, -4], [65, 0, -11], [77, 0, -10], [87, 0, -3], [94, 0, 3],
      ],
      wTab: [[0, 2.2], [0.008, 3.7], [0.02, 5.6], [0.034, 7.4], [0.048, 8.8], [0.056, 8.4], [0.064, 5], [0.074, 2.7], [0.12, 3.5], [0.3, 4.6], [0.62, 4.8], [0.78, 4.1], [0.85, 3.1], [0.93, 1.6], [1, 0.5]],
      hTab: [[0, 1.4], [0.02, 2.4], [0.048, 3.8], [0.06, 3.6], [0.072, 2.6], [0.12, 3.2], [0.3, 4.2], [0.62, 4.4], [0.78, 3.8], [0.85, 2.9], [1, 0.45]],
      noseCap: 0.7,
      pitch: 0.8,
      // あたまだけ よこを すこし こちらへ むけて、目と 目の うしろの すじを 見せる
      roll: (t) => -0.4 * (1 - Math.min(1, Math.max(0, (t - 0.07) / 0.05))),
    });
    const N = M.N;
    groundShade(ctx, M);
    const dark = '#26261a';
    const pale = '#d2c27e';
    // せなかの こい 帯（ふちが ゆるく なみうつ）の 中に 地色の ふぞろいな 島を ならべ、帯を あみめに する。
    // わきには こい まだら（中に 小さな 地色）を たがいちがいに 置き、ところどころ せなかの 帯と つなげる
    const rnd = seeded(821);
    const ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
    const edgeTh = (u, sg) => 0.75 + 0.2 * Math.sin(u * 0.55 + ph[0] + sg) + 0.12 * Math.sin(u * 1.3 + ph[1] * sg);
    const isles = [];
    const lats = [];
    for (let u = 13, k = 0; u < N * 0.96; k++) {
      const st = 4.6 + rnd() * 1.6;
      // まんなかの 島（大きく ふぞろい。ときどき 長く のびて となりと つながりかける）
      const long = rnd() < 0.3 ? 1.3 : 1;
      isles.push([u, (rnd() - 0.5) * 0.2, (1.5 + rnd() * 0.6) * long, 0.34 + rnd() * 0.12]);
      for (const sg of [1, -1]) isles.push([u + st * 0.5 + (rnd() - 0.5) * 1.2, sg * (0.6 + rnd() * 0.1), 1.15 + rnd() * 0.5, 0.24 + rnd() * 0.08]);
      if (k % 2 === 0) for (const sg of [1, -1]) lats.push([u + st * (0.6 + rnd() * 0.5), sg * (1.55 + (rnd() - 0.5) * 0.2), 1.5 + rnd() * 0.7, 0.4 + rnd() * 0.14]);
      u += st;
    }
    drawBody(ctx, M, {
      base: '#c9b46e', edge: '#2a2614', belly: '#e4dcae', bellyW: 0.8, net: 'rgba(40,36,16,0.16)', keel: 'rgba(50,44,20,0.14)', gloss: 0.12, dark: 0.3, headEnd: 12,
      paint: (c, a, b) => {
        const a1 = Math.max(9, a);
        if (b > a1) {
          const top = [];
          const bot = [];
          for (let i = a1; i <= b; i++) {
            const fade = Math.min(1, (i - 9) / 4);
            top.push(M.S(i, M.vis(i, -edgeTh(i, 1) * fade)));
            bot.push(M.S(i, M.vis(i, edgeTh(i, -1) * fade)));
          }
          shape(c, [...top, ...bot.reverse()], dark, null);
        }
        const isl = [];
        isles.forEach(([u, th, du, dth], n) => {
          if (u < a - 4 || u > b + 4) return;
          spot(isl, M, u, th, du, dth, '', 8220 + n, { jit: 0.5, k: 14 });
        });
        const ld = [];
        const lp = [];
        lats.forEach(([u, th, du, dth], n) => {
          if (u < a - 5 || u > b + 5) return;
          const q = seeded(8500 + n * 7);
          spot(ld, M, u, th, du, dth, '', q, { jit: 0.3, k: 14 });
          spot(lp, M, u + (q() - 0.5) * 0.5, th * 1.02, du * 0.36, dth * 0.36, '', q, { jit: 0.3, k: 10 });
          if (q() < 0.6) spot(ld, M, u - 0.6, th * 0.72, 0.8, 0.26, '', q, { jit: 0.2, k: 10 });
        });
        fillAll(c, isl, pale);
        fillAll(c, ld, dark);
        fillAll(c, lp, pale);
        // あたまの 上の こまかい こい もよう
        if (a < 12) {
          const q = seeded(823);
          const hd = [];
          for (let j = 0; j < 22; j++) spot(hd, M, 1.2 + q() * 8, (q() - 0.5) * 1.8, 0.25 + q() * 0.25, 0.07 + q() * 0.05, '', q, { k: 8 });
          fillAll(c, hd, 'rgba(60,52,22,0.45)');
        }
      },
    });
    const sg = M.side(5);
    within(ctx, M.piece(0, 14), () => {
      // 目の うしろの こい すじ
      const band = [];
      for (let i = 4; i <= 11; i++) band.push(M.S(i, sg * (PI / 2 - 0.3 + (i - 4) * 0.035)));
      for (let i = 11; i >= 4; i--) band.push(M.S(i, sg * (PI / 2 + 0.12 + (i - 4) * 0.05)));
      shape(ctx, band, 'rgba(44,38,16,0.88)', null);
      const lip = [];
      for (let i = 1; i <= 9; i++) lip.push(M.S(i, sg * (PI / 2 + 0.45)));
      for (let i = 9; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.9)));
      shape(ctx, lip, 'rgba(236,228,190,0.7)', null);
    });
    // 口の 線（とじた 口。あごの かどで りんかくから はみださない ように 切る）
    within(ctx, M.piece(0, 24), () => stroke(ctx, [0, 2, 4, 6, 8, 9].map((i) => M.S(i, sg * (PI / 2 + 0.45))), 'rgba(30,26,10,0.8)', 0.45));
    const [ex, ey] = headAt(M, 4, PI / 2 - 0.4);
    mEye(ctx, ex, ey, 1.55, { iris: '#c8b04a', pupil: 'slit', pr: 0.55 });
    stroke(ctx, [2, 4, 6].map((i) => M.S(i, sg * (PI / 2 - 0.95))), 'rgba(40,36,14,0.2)', 0.45);
    const [px, py] = headAt(M, 2, PI / 2 + 0.08);
    oval(ctx, px, py, 0.6, 0.45, '#161408', null);
    const [nx, ny] = headAt(M, 0.6, PI / 2 - 0.35);
    oval(ctx, nx, ny, 0.45, 0.35, '#161408', null);
  },
};

// ---------- ヤマカガシ（かんとうの あかい すがた。あたまと くびを すこし もちあげ、からだは じめんで ひくい S字） ----------
// 比率: 60〜120センチ。はばは 全長の 20ぶんの1 くらいで ふつうの ヘビの ふとさ（マムシより ほそく、ハブより ふとい）。あたまは まるみの ある 形で、
// くびとの さかいは ゆるい（マムシ・ハブの ような さんかくでは ない）。目は 大きく、ひとみは まるい。
// うろこには すじ（キール）が あって つやが ない。地色は オリーブ〜ちゃいろ。からだの まえ 3ぶんの2 の わきに
// あかと くろの もようが こうごに ならぶ（あかは わきの 高さの ほとんどを しめる 四角っぽい 面で、くろい まだらの あいだに 1つずつ 出る）。
// くびの うしろに きいろい おび、その うしろに くろい おび。
// すがた: なみを 大きく すると 立って いる ように 見えたので、なみは ひくく（じめんに ねて いる）
const yamakagashi = {
  group: 'colubrid', level: 3, similar: ['mamushi'],
  box: [-96, -19, 95, 13],
  draw(ctx) {
    const M = snakeBody({
      ctrl: [
        [-94, 9, 4], [-85, 10.5, 4], [-76, 9.5, 4], [-68, 5.5, 5], [-61, 1.5, 7], [-53, 0, 8.5], [-41, 0, 5], [-28, 0, -5], [-14, 0, -12],
        [0, 0, -11], [13, 0, -3], [25, 0, 6], [39, 0, 11.5], [54, 0, 10], [67, 0, 2], [78, 0, -5], [87, 0, -9], [93, 0, -11],
      ],
      wTab: [[0, 2.6], [0.01, 3.9], [0.022, 5], [0.036, 5.6], [0.05, 5.4], [0.062, 4.7], [0.1, 5], [0.25, 6.3], [0.6, 6.4], [0.74, 5.6], [0.81, 4.4], [0.9, 2.4], [1, 0.5]],
      hTab: [[0, 1.9], [0.012, 3], [0.03, 4], [0.05, 4.3], [0.065, 4.2], [0.1, 4.6], [0.25, 5.7], [0.6, 5.8], [0.74, 5.2], [0.81, 4.1], [0.9, 2.3], [1, 0.45]],
      noseCap: 1,
      pitch: 0.6, // わきの あかと くろが よく 見える ように、ほかの ヘビより よこから 見る
    });
    const N = M.N;
    groundShade(ctx, M);
    const red = '#cc3c22';
    const black = '#17130d';
    const rnd = seeded(931);
    // わきの くろい まだら: 大きさ・かたむき・間かくを ふぞろいに し、いくつかは おなかの ほうで ほそく なる（1）か
    // 2つに わかれる（2）。（同じ 形の たての まるい 板が 同じ 間かくで ならぶと、ピアノの けんばんや バーコードに 見えた）
    // bar = [u, 左右, du, dth, せなかへ のびる か, かたむき, 形]
    const bars = [];
    for (let u = 20, k = 0; u < N * 0.86; k++) {
      const du = 1.4 + rnd() * 1;
      for (const sg of [1, -1]) {
        bars.push([
          u + (sg > 0 ? 0 : 1.5) + (rnd() - 0.5) * 1.2, sg, du * (0.72 + rnd() * 0.38), 0.8 + rnd() * 0.22,
          k % 3 === 1 || (k % 3 === 2 && rnd() < 0.4), (rnd() - 0.5) * 0.5, k === 2 || k === 9 ? 1 : k === 6 ? 2 : 0,
        ]);
      }
      // 間かくは ±35% ふぞろいに（ただし あかが 見える すきまは のこす）
      u += Math.max(du * 2 + 2.4, (du * 2 + 2.8) * (0.7 + rnd() * 0.6));
    }
    const redTo = N * 0.66; // あかは からだの まえ 3ぶんの2 まで（うしろは だんだん 小さく）
    // あかは 2つの くろい まだらの あいだに 1つずつ（まだらの まんなか どうし を むすぶ 面。はしは まだらの 下に かくれる ように
    // ほそめる）。上の ふちの 高さと かたむきを 1つずつ かえ、ふちも すこし ゆらす（1本の 長い テープに 見えない ように）。
    // 先頭は くびの くろい おびから
    const reds = [];
    for (const sg of [1, -1]) {
      const us = [[15, 1.6], ...bars.filter((q) => q[1] === sg).map((q) => [q[0], q[2]])];
      for (let j = 0; j + 1 < us.length; j++) {
        const s = Math.max(0, Math.min(1, (redTo + 18 - (us[j][0] + us[j + 1][0]) / 2) / 18));
        if (s < 0.35) break;
        const t0 = 0.7 + rnd() * 0.32;
        const b0 = 1.84 + rnd() * 0.16;
        reds.push([us[j], us[j + 1], sg, t0, Math.max(0.66, Math.min(1.08, t0 + (rnd() - 0.5) * 0.32)), b0, Math.max(1.8, Math.min(2.04, b0 + (rnd() - 0.5) * 0.16)), s, rnd() * TAU]);
      }
    }
    drawBody(ctx, M, {
      base: '#6e6a40', edge: '#1e1c10', belly: '#d8d0a4', bellyW: 0.78, scute: 'rgba(60,56,30,0.5)', net: 'rgba(24,22,8,0.2)', keel: 'rgba(20,18,6,0.3)', gloss: 0, dark: 0.3, headEnd: 9,
      paint: (c, a, b) => {
        // わきの あか（まだらの あいだごとに べつの 面）
        const rp = [];
        for (const [[ua, da], [ub, db], sg, t0, t1, b0, b1, s, ph] of reds) {
          if (ub < a - 3 || ua > b + 3) continue;
          const top = [];
          const bot = [];
          const n = Math.max(8, Math.round((ub - ua) * 2));
          for (let j = 0; j <= n; j++) {
            const f = j / n;
            const u = ua + (ub - ua) * f;
            // くろの ふちの すぐ そとで 上下を まるく ちぢめる（かどに 地色が のぞいて、1つずつ わかれた あかに 見える）
            const g = Math.max(0, Math.min(1, Math.min(u - ua - da * 0.7, ub - db * 0.7 - u) / 1.2));
            const e = (0.45 + 0.55 * Math.sqrt(g)) * s;
            const mid = 1.42;
            const tt = t0 + (t1 - t0) * f + 0.06 * Math.sin(f * 9 + ph) + 0.035 * Math.sin(f * 23 + ph * 2);
            const bb = b0 + (b1 - b0) * f + 0.05 * Math.sin(f * 7 + ph * 3);
            top.push(M.Sf(u, sg * (mid - (mid - tt) * e)));
            bot.push(M.Sf(u, sg * (mid + (bb - mid) * e)));
          }
          rp.push([...top, ...bot.reverse()]);
        }
        fillAll(c, rp, red);
        // わきの くろい もよう（あかを くぎる）と せなかの 小さな くろい もよう（左右に ずれて ならぶ）
        const side = [];
        const top = [];
        // かたむいた まだら（たてに ずらす: 上と 下で 芯の 位置を ずらす。spot の rot は だえんでは 形が かわらなかった）。
        // sh = 上下の はしでの ずれ（芯の 何番め）、taper = おなかがわを ほそく する 量
        const blot = (u0, sg, th0, du, dth, sh, q, jit, taper = 0) => {
          const ph = q() * TAU;
          const w1 = 0.5 + q();
          const pts = [];
          for (let j = 0; j < 16; j++) {
            const t = (j / 16) * TAU;
            const r = 1 + jit * (Math.sin(t * 2 + ph) * 0.6 + Math.sin(t * 3 * w1 + ph * 2) * 0.4);
            const y = Math.sin(t) * r;
            const x = Math.cos(t) * r * (1 - taper * Math.max(0, y));
            pts.push(M.Sf(u0 + du * x + sh * y, sg * (th0 + dth * y)));
          }
          side.push(pts);
        };
        bars.forEach(([u, sg, du, dth, up, rot, form], n) => {
          if (u < a - 5 || u > b + 5) return;
          const q = seeded(9320 + n * 5);
          // むこうがわの わきの もようは 見えない（はばの 大きい 形を ふちに よせると、反対の ふちまで のびた 細い 線に なった）
          if (M.seen(Math.round(u), sg * 1.45, 0.3)) {
            const sh = rot * 4.2;
            if (form === 0) blot(u, sg, 1.45, du, dth, sh, q, 0.3);
            else if (form === 1) blot(u, sg, 1.5, du * 1.1, dth * 1.05, sh, q, 0.24, 0.65); // おなかの ほうで ほそく とがる
            else {
              // 上は まだら、おなかの ほうで 2つに わかれる
              blot(u, sg, 1.3, du, dth * 0.78, sh, q, 0.26);
              for (const o of [-1, 1]) blot(u + o * du * 0.6 + sh * 0.6, sg, 1.95, du * 0.36, dth * 0.42, o * 0.4, q, 0.2);
            }
            // ときどき せなかの ほうへ のびる
            if (up) spot(side, M, u + (q() - 0.5) * 0.6, sg * 0.72, du * 0.85, 0.36, '', q, { jit: 0.25, k: 12 });
          }
          if (!up) spot(top, M, u + du + 1.4, sg * 0.42, du * 0.42, 0.24, '', 9700 + n, { jit: 0.25, k: 12 });
        });
        fillAll(c, side, black);
        fillAll(c, top, 'rgba(23,19,13,0.85)');
        // くびの きいろい おびと うしろの くろい おび（せなかの まんなかが すこし うしろへ でる）
        ring(c, M, 9, 1, 'rgba(23,19,13,0.6)', { bend: 0.4 });
        ring(c, M, 9.8, 3.4, '#e6c632', { bend: 0.5 });
        ring(c, M, 13, 3.6, black, { bend: 0.6 });
      },
    });
    const sg = M.side(5);
    within(ctx, M.piece(0, 12), () => {
      // うわくちびるの うすい いろ と 目の 下の こい すじ
      const lip = [];
      for (let i = 1; i <= 8; i++) lip.push(M.S(i, sg * (PI / 2 + 0.35)));
      for (let i = 8; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.85)));
      shape(ctx, lip, 'rgba(226,214,160,0.85)', null);
      stroke(ctx, [M.S(4, sg * (PI / 2 - 0.05)), M.S(4.6 | 0, sg * (PI / 2 + 0.75))], 'rgba(24,20,10,0.7)', 0.9);
      // あたまの 上の 大きな うろこ（ヘビの なかまの ふつうの あたま）
      for (const [i, w] of [[2, 0.5], [4, 0.75], [6.5, 0.85]]) {
        const ii = Math.round(i);
        stroke(ctx, [M.S(ii, -w), M.S(ii, 0), M.S(ii, w)], 'rgba(30,28,12,0.3)', 0.3);
      }
      for (const run of runs(M, () => 0, 2, 8)) stroke(ctx, run, 'rgba(30,28,12,0.28)', 0.3);
    });
    // 口の 線（とじた 口。あごの かどで りんかくから はみださない ように 切る）
    within(ctx, M.piece(0, 24), () => stroke(ctx, [0, 2, 4, 6, 7].map((i) => M.S(i, sg * (PI / 2 + 0.38))), 'rgba(24,20,10,0.8)', 0.45));
    const [ex, ey] = headAt(M, 4, PI / 2 - 0.42);
    mEye(ctx, ex, ey, 1.75, { iris: '#9a7a34', pr: 0.5 });
    const [nx, ny] = headAt(M, 0.8, PI / 2 - 0.4);
    oval(ctx, nx, ny, 0.5, 0.4, '#141008', null);
  },
};

// ---------- ビルマニシキヘビ（おもい からだを じめんに U字に よこたえ、あたまを まえに おく。ななめ上から） ----------
// 比率: 3〜6メートルで とても ふとい（絵では はばを 全長の 12ぶんの1 に して ふとさを はっきり させた）。
// あたまは 長めで、くびとの さかいは すこし くびれる くらい。しっぽは みじかい（全長の 8ぶんの1）。
// 地色は うすい ちゃいろ。せなかに 大きな こげちゃの まだら（ふちが 黒、その 外が クリーム）が キリンの ように ならび、
// わきの まだらは 中が うすい。あたまの 上に こげちゃの やじるし（やりの 先）の 形。目から あごへ こい すじ。
// ひとみは たて長（ニシキヘビの なかまは たて長）だが、こい 目なので 目だたない
const burmesePython = {
  group: 'python', level: 2, similar: ['habu', 'ballPython', 'gaboonViper'],
  box: [-96, -56, 84, 32],
  draw(ctx) {
    const M = snakeBody({
      ctrl: [
        [-95, 4, 20], [-84, 4.4, 20], [-73, 3.4, 20], [-62, 1, 20], [-46, 0, 23], [-22, 0, 25], [4, 0, 25], [30, 0, 21], [52, 0, 12],
        [67, 0, -4], [66, 0, -21], [54, 0, -34], [32, 0, -42], [8, 0, -43], [-16, 0, -39], [-34, 0, -33], [-47, 0, -28], [-55, 0, -22],
      ],
      // しっぽは みじかい: おしりの あな（0.88）までは ふとい まま、そこから きゅうに ほそく なる
      wTab: [[0, 3.8], [0.012, 5.6], [0.03, 7.6], [0.048, 8.8], [0.062, 8.4], [0.078, 7.2], [0.12, 10], [0.22, 13.6], [0.6, 14], [0.8, 13.4], [0.88, 12], [0.935, 7.2], [0.97, 3.6], [1, 1]],
      hTab: [[0, 2.2], [0.012, 3.2], [0.03, 4.4], [0.05, 5.2], [0.075, 5.8], [0.12, 8.6], [0.22, 11.6], [0.6, 12], [0.8, 11.4], [0.88, 10.4], [0.935, 6.4], [0.97, 3.2], [1, 0.9]],
      noseCap: 0.9,
      pitch: 0.86,
      roll: (t) => 0.12 * (1 - Math.min(1, Math.max(0, (t - 0.06) / 0.06))),
    });
    const N = M.N;
    groundShade(ctx, M, { grow: 0.98 });
    const rnd = seeded(1041);
    // せなかの 大きな まだら（キリンの もよう。大きさ・形・間かくを ふぞろいに）と わきの まだら
    // 大きさ・間かく・左右の ずれを ふぞろいに し、ところどころ 2つの こぶに わかれた もの・わきの まだらと つながった ものを まぜる
    // （同じ 形が 4つ 以上 つづくと タイルや ヤスデの ふしに 見えた ため）
    const dors = [];
    const lats = [];
    for (let u = 20, k = 0; u < N * 0.96; k++) {
      const du = 2.2 + rnd() * 2.4;
      const c = u + du;
      const th = (rnd() - 0.5) * 0.9;
      const dth = 0.68 + rnd() * 0.3;
      const rot = (rnd() - 0.5) * 0.6;
      if (k === 4 || k === 9) {
        // 2つの こぶ（かさなって 1つの まだらに なる）
        dors.push([c - du * 0.4, th - 0.22, du * 0.62, dth * 0.82, rot]);
        dors.push([c + du * 0.42, th + 0.24, du * 0.58, dth * 0.78, -rot]);
      } else dors.push([c, th, du, dth, rot]);
      const gap = 1 + rnd() * 2.6;
      // わきの まだらは せなかの まだらの あいだ（左右で ずらす）
      for (const sg of [1, -1]) lats.push([c + du + gap * 0.5 + (rnd() - 0.5) * 2.4, sg * (1.68 + (rnd() - 0.5) * 0.24), 1.6 + rnd() * 1.1, 0.42 + rnd() * 0.2, (rnd() - 0.5) * 0.7]);
      // せなかの まだらから わきの まだらへ のびる つなぎ（あとで 同じ 3まいで ぬるので 1つの 形に とける）
      if (k === 2 || k === 6 || k === 11) {
        const sg = k === 6 ? -1 : 1;
        lats.push([c + du * 0.2, sg * 1.62, 1.9, 0.5, 0.2]);
        dors.push([c + du * 0.25, sg * (Math.abs(th) + 0.62), du * 0.45, 0.42, 0]);
      }
      u = c + du + gap;
    }
    // U字の いちばん きつい まがりの うちがわは 表面が おりたたまれて（りんかくが 1点に まとまる）、そこに かかる まだらの はしが
    // ほそい かけらに なって 1点に あつまった。そこの せなかの まだらは そとがわへ よせて 小さく し、うちがわの わきの まだらは 描かない
    let iBend = 0;
    for (let i = 60, run = 0; i < 120; i++) {
      run = M.upper[i] === M.upper[i - 1] ? run + 1 : 0;
      if (run > 2) iBend = i - run / 2;
    }
    const near = (u) => (iBend ? Math.max(0, 1 - Math.abs(u - iBend) / 7) : 0);
    for (const d of dors) {
      const w = near(d[0]);
      if (!w) continue;
      const lo = M.th1[Math.round(d[0])] + 0.6 + d[3];
      if (d[1] < lo) d[1] += (lo - d[1]) * Math.min(1, w * 1.5);
      d[2] *= 1 - 0.35 * w;
    }
    for (let j = lats.length - 1; j >= 0; j--) if (iBend && lats[j][1] < 0 && Math.abs(lats[j][0] - iBend) < 12) lats.splice(j, 1);
    // うちがわの ふちに ほとんど かくれた せなかの つなぎも（ふちに そった ほそい かけらに なる）
    for (let j = dors.length - 1; j >= 0; j--) {
      const d = dors[j];
      if (iBend && Math.abs(d[0] - iBend) < 12 && d[1] < M.th1[Math.round(d[0])] + 0.35) dors.splice(j, 1);
    }
    drawBody(ctx, M, {
      base: '#c8a468', edge: '#3a2814', belly: '#ece0bc', bellyW: 0.75, scute: 'rgba(120,96,60,0.4)', net: 'rgba(70,50,24,0.12)', netPitch: 0.24, gloss: 0.12, dark: 0.3, headEnd: 11,
      paint: (c, a, b) => {
        // まだら 1つを 3まい（外の クリーム → 黒い ふち → こげちゃ）で 描く。同じ 乱数で 同じ 形を 大きさだけ かえる
        const cream = [];
        const blk = [];
        const brn = [];
        const core = [];
        for (const [u, th, du, dth, rot] of dors) {
          if (u < a - 7 || u > b + 7) continue;
          const sc = Math.min(1, M.W[Math.round(u)] / 10);
          const sd = Math.round(u * 13) + 7;
          spot(cream, M, u, th, du * sc + 0.6, dth + 0.12, '', sd, { jit: 0.38, k: 18, rot });
          spot(blk, M, u, th, du * sc + 0.25, dth + 0.05, '', sd, { jit: 0.38, k: 18, rot });
          spot(brn, M, u, th, du * sc - 0.1, dth - 0.02, '', sd, { jit: 0.38, k: 18, rot });
        }
        for (const [u, th, du, dth, rot] of lats) {
          if (u < a - 6 || u > b + 6) continue;
          const sc = Math.min(1, M.W[Math.round(u)] / 10);
          const sd = Math.round(u * 17) + 3;
          spot(cream, M, u, th, du * sc + 0.5, dth + 0.1, '', sd, { jit: 0.28, k: 14, rot });
          spot(blk, M, u, th, du * sc + 0.15, dth + 0.03, '', sd, { jit: 0.28, k: 14, rot });
          spot(brn, M, u, th, du * sc - 0.2, dth - 0.05, '', sd, { jit: 0.28, k: 14, rot });
          spot(core, M, u, th * 1.03, du * sc * 0.35, dth * 0.35, '', sd + 2, { jit: 0.3, k: 10 });
        }
        fillAll(c, cream, '#ecdcae');
        fillAll(c, blk, '#1e140a');
        fillAll(c, brn, '#6a4424');
        fillAll(c, core, '#b89462');
      },
    });
    // あたま: 上の やじるし、目を とおる こい すじ、うわくちびるの ピット
    const sg = M.side(6);
    within(ctx, M.piece(0, 22), () => {
      // やじるし: はなさきで とがり、あたまの うしろで いちばん ひろく、うしろの はしは まんなかが へこむ。くびへ ほそい 柄（え）が のびる
      const arrow = [];
      const half = (u) => (u < 12 ? 0.08 + (u / 12) * 0.62 : u < 14 ? 0.7 : 0.16);
      const back = (th) => 13.6 - 1.6 * (1 - Math.abs(th) / 0.7);
      for (const u of [0.8, 2, 4, 6, 8, 10, 12, 13.6]) arrow.push(M.Sf(u, -half(u), false));
      for (const th of [-0.5, -0.3, -0.16]) arrow.push(M.Sf(back(th), th, false));
      arrow.push(M.Sf(14, -0.16, false), M.Sf(16, -0.1, false), [...M.Sf(18.6, 0, false), 1], M.Sf(16, 0.1, false), M.Sf(14, 0.16, false));
      for (const th of [0.16, 0.3, 0.5]) arrow.push(M.Sf(back(th), th, false));
      for (const u of [13.6, 12, 10, 8, 6, 4, 2, 0.8]) arrow.push(M.Sf(u, half(u), false));
      shape(ctx, arrow, '#4a2c14', 'rgba(240,226,186,0.8)', 0.6);
      // はなから 目を とおって あごへ こい すじ、目の 下にも こい くさび
      const band = [];
      for (let i = 1; i <= 14; i++) band.push(M.S(i, sg * (PI / 2 - 0.42 + i * 0.012)));
      for (let i = 14; i >= 1; i--) band.push(M.S(i, sg * (PI / 2 - 0.08 + i * 0.02)));
      shape(ctx, band, 'rgba(66,42,20,0.85)', null);
      shape(ctx, [[4.2, -0.1], [5.8, -0.1], [6.4, 0.5], [3.8, 0.5]].map(([u, a]) => M.Sf(u, sg * (PI / 2 + a), false)), 'rgba(66,42,20,0.8)', null);
      const lip = [];
      for (let i = 1; i <= 10; i++) lip.push(M.S(i, sg * (PI / 2 + 0.45)));
      for (let i = 10; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.95)));
      shape(ctx, lip, 'rgba(238,226,190,0.85)', null);
      for (let i = 1.5; i < 8; i += 1.3) {
        const [x, y] = M.Sf(i, sg * (PI / 2 + 0.62), false);
        oval(ctx, x, y, 0.32, 0.5, 'rgba(70,50,26,0.7)', null);
      }
    });
    // 口の 線（とじた 口。あごの かどで りんかくから はみださない ように 切る）
    within(ctx, M.piece(0, 24), () => stroke(ctx, [0, 2, 4, 6, 8, 10, 11].map((i) => M.S(i, sg * (PI / 2 + 0.45))), 'rgba(40,24,10,0.8)', 0.5));
    const [ex, ey] = headAt(M, 5, PI / 2 - 0.25);
    mEye(ctx, ex, ey, 1.7, { iris: '#6a4a26', pupil: 'slit', pr: 0.6 });
    const [nx, ny] = headAt(M, 0.5, PI / 2 - 0.55);
    oval(ctx, nx, ny, 0.6, 0.45, '#1a1008', null);
  },
};

// ---------- ニシダイヤガラガラヘビ（じめんで とぐろを まき、くびを ゆるく まげて あたまを もちあげる。しっぽの 先を 立てる） ----------
// 比率: 1.2メートル くらいで ずっしり ふとい（絵では はばを 全長の 18ぶんの1 に した）。あたまは はばの ひろい さんかくで くびが ほそい。
// しっぽは みじかく（全長の 1わり）、先に ふしの ある ガラガラ（ぬけがらの ふしが かさなった もの）が つく。
// 地色は はいいろがかった ちゃいろ。せなかに こげちゃの ひしがた（ふちが クリーム、中は すこし あかるい）が つながって ならぶ。
// しっぽの ガラガラの 前は しろと くろの しま（アライグマの しっぽの よう）。目の まえと うしろに うすい ななめの すじ、その あいだが こい おび。
// とぐろは じめんの 上の ひらたい うずまき（1しゅう ちょっと）。くびは うずの 内がわの うしろから たちあがる。
// くびを 小さな S字に すると、ななめ上から 見て くびが おりかさなり（おなかと もようの かけらが まざった）見えたので、1つの ゆるい カーブに した
const westernDiamondbackRattlesnake = {
  group: 'viper', level: 2, similar: ['mamushi', 'sidewinder'],
  box: [-45, -60, 46, 15],
  draw(ctx) {
    const cx = 12;
    const cz = -2;
    // 芯: あたま → ゆるく まがった くび（とぐろの まんなかの うしろへ おりる）→ うずまき（うちがわの うしろから 右・まえ・左・うしろと
    // まわって そとがわへ 1しゅう ちょっと）→ そとがわの 右うしろで しっぽを 立てる。
    // くびが 下へ まがる ところは 早めから ゆっくり まげる（せまく まげると のどの 下が L字の かどに なり、かげで 見ると
    // がちょうの くびに 見えた。まがりの 半径を くびの はばより 大きく して、のどの 下を まるい カーブに した）
    const ctrl = [
      [-42, 34, -7], [-33, 35.5, -7], [-25.5, 35.3, -7.5], [-19.5, 33.6, -8.4], [-15, 30.2, -9.4], [-12, 25.8, -10.4], [-10, 20.5, -11.4], [-7.5, 14.5, -12.4], [-3, 8, -13.5], [2, 2.5, -14.6],
      ...spiral(cx, cz, 270, 690, 13, 28.2, 24),
      [40, 6, -19], [42, 14, -21], [42.5, 22, -22], [42.5, 29, -22.5],
    ];
    const M = snakeBody({
      ctrl,
      n: 200,
      // あたまは みじかく、うしろが ひろい（はなさきは まるく、あごの かどが はって くびの 2ばい ちかい はば）
      wTab: [[0, 2.8], [0.012, 4.4], [0.028, 6.4], [0.044, 7.9], [0.054, 8.6], [0.064, 7.8], [0.074, 5.6], [0.085, 4], [0.13, 4.6], [0.25, 6.4], [0.55, 6.8], [0.82, 6.4], [0.9, 4.8], [0.96, 3.6], [1, 3.2]],
      hTab: [[0, 1.8], [0.015, 2.7], [0.032, 3.9], [0.048, 5], [0.056, 5.4], [0.066, 5], [0.076, 4.2], [0.085, 3.7], [0.13, 4.2], [0.25, 5.6], [0.55, 6], [0.82, 5.6], [0.9, 4.4], [0.96, 3.3], [1, 3]],
      noseCap: 0.6,
      tipCap: 0.2,
      // ひしがたが 4つの かど まで 見える ように、すこし 上から（0.6 では むこうの はんぶんが ふちに かくれた）
      pitch: 0.72,
      yaw: 0.06,
      upright: 0.08,
      // あたまだけ よこを すこし こちらへ むけて、顔の すじと 目を 見せる（上から 見た さんかくは のこす）
      roll: (t) => -0.6 * (1 - Math.min(1, Math.max(0, (t - 0.07) / 0.03))),
    });
    const N = M.N;
    // のどの 下（くびが 下へ まがる ところの うちがわ）の りんかくを すこし ならす（芯の まがりを ひろげた うえで、
    // うちがわの ふちに のこる 小さな ゆがみを けす）
    for (let pass = 0; pass < 7; pass++) {
      const P = M.lower.map((p) => p.slice());
      for (let i = 15; i <= 34; i++) for (const q of [0, 1]) M.lower[i][q] = (P[i - 1][q] + 2 * P[i][q] + P[i + 1][q]) / 4;
    }
    // とぐろの あなの 中も かげに する（からだの かげの 帯だけだと、くびが おりる ところで 帯が 切れて 白い すきまが 出た）
    const hole = [];
    for (let k = 0; k < 16; k++) hole.push(M.proj([cx + 0.8 + 17 * Math.cos((k / 16) * TAU), 0, cz + 0.6 + 16 * Math.sin((k / 16) * TAU)]));
    groundShade(ctx, M, { dx: 1.6, maxLift: 0.3, extra: [hole] });
    const rnd = seeded(1151);
    const ringFrom = Math.round(N * 0.9);
    // せなかの ひしがた（となりと 先で ふれあう。大きさを すこし ずつ かえる）
    const dia = [];
    // しっぽが 立ちあがる まがりの 手前で やめる（まがりで 2つが かさなり、しまにも くいこんで 黒い かたまりに なった）
    for (let u = 13; u < ringFrom - 4; ) {
      const W2 = M.W[Math.round(u)];
      const L = 4.4 * (W2 / 6.8) + rnd() * 0.5;
      const d = 0.78 + rnd() * 0.07;
      if (u + L * 2 > ringFrom - 3) break;
      dia.push([u + L, L, d]);
      u += L * 2 - 0.3;
    }
    // ならびを すこし ちぢめて、最後の 1つが まがりの 手前（ringFrom - 9）で おわる ように する
    // （最後を けすと しっぽの 根もとに もようの ない ところが ひろく あいた）
    const dEnd = dia[dia.length - 1][0] + dia[dia.length - 1][1];
    const kz = Math.min(1, (ringFrom - 9 - 13) / (dEnd - 13));
    for (const q of dia) {
      q[0] = 13 + (q[0] - 13) * kz;
      q[1] *= kz;
    }
    // ひしがたの まんなかの 角度: せなかの まんなか（0）に 置きたいが、ななめ上から 見ると むこうの はんぶんが ふちに かくれて
    // 「手前の はんぶんだけの ぎざぎざ」に 見えた。4つの かどが ぜんぶ 見える ところ（ふちから 0.3 はなす）まで 手前へ ずらす
    // ただし たてに おりる くび（i = 20〜50 くらい）は 見えて いる 面が まわって せなかが 右の ふちに よるので、
    // そこでは 見えて いる はばの まんなか（ふちから 1.4）へ ずらし、すこし 小さく する（ふちに かかって 半分だけの
    // さんかくが ならび、のこぎりの 歯に 見えた）。neck = その まざりぐあい（0〜1）
    const ramp = (x, x0, x1) => Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
    const neck = (u) => {
      const r = ramp(u, 15, 23) * (1 - ramp(u, 47, 56));
      return r * r * (3 - 2 * r);
    };
    const thc = (u) => {
      const i = Math.max(0, Math.min(N - 1, Math.round(u)));
      const t = Math.max(M.th1[i] + 0.3 + 0.82, Math.min(0, M.th1[i] + PI - 0.3 - 0.82));
      return t + (M.th1[i] + 1.4 - t) * neck(u);
    };
    // ひしがた（4つの かどを ゆるく ゆらす。同じ seed なら ふち・中の 3まいとも 同じ ゆれ）
    const diamond = (list, u0, du, dth, seed) => {
      const r = seeded(seed);
      const pts = [];
      const cor = [[-1, 0], [0, -1], [1, 0], [0, 1]];
      for (let k = 0; k < 4; k++) {
        const [x0, y0] = cor[k];
        const [x1, y1] = cor[(k + 1) % 4];
        for (let j = 0; j < 3; j++) {
          const t = j / 3;
          const wob = j === 0 ? 0 : (r() - 0.5) * 0.14;
          const u = u0 + du * (x0 + (x1 - x0) * t) * (1 + wob);
          pts.push(M.Sf(u, thc(u) + dth * (1 - 0.13 * neck(u0)) * (y0 + (y1 - y0) * t) * (1 + wob)));
        }
      }
      list.push(pts);
    };
    const specks = [];
    const rs = seeded(1152);
    for (let j = 0; j < N * 1.2; j++) specks.push([rs() * (N - 1), (rs() < 0.5 ? -1 : 1) * (1.2 + rs() * 0.8)]);
    drawBody(ctx, M, {
      front: [[0, 85]], // あたま・くび・うずの うちがわの うしろ〜右（そとがわの うしろと しっぽの 根もとより 手前）
      base: '#9c8c70', edge: '#2e261a', belly: '#e0d6bc', bellyW: 0.8, scute: 'rgba(110,96,70,0.45)', net: 'rgba(40,32,20,0.17)', netPitch: 0.42, keel: 'rgba(40,32,20,0.18)', gloss: 0.08, dark: 0.32, headEnd: 12,
      paint: (c, a, b) => {
        // わきの こまかい ごま もよう
        const sp = [];
        specks.forEach(([u, th], n) => {
          if (u > a - 1 && u < b + 1) spot(sp, M, u, th, 0.35, 0.1, '', 11600 + n, { k: 6 });
        });
        fillAll(c, sp, 'rgba(60,48,32,0.4)');
        const d0 = [];
        const d1 = [];
        const d2 = [];
        dia.forEach(([u, du, dth], n) => {
          if (u + du < a - 1 || u - du > b + 1) return;
          diamond(d0, u, du + 0.6, dth + 0.17, 1170 + n);
          diamond(d1, u, du - 0.1, dth - 0.03, 1170 + n);
          diamond(d2, u, du * 0.55, dth * 0.55, 1170 + n);
        });
        fillAll(c, d0, '#ece2c6');
        fillAll(c, d1, '#3e2c1c');
        fillAll(c, d2, '#6a5238');
        // しっぽの しろと くろの しま
        if (b >= ringFrom) {
          let u = ringFrom;
          let k = 0;
          while (u < N - 1) {
            const w = 2.1 + (k % 2 ? 0.2 : 0.5) + seeded(k + 9)() * 0.5;
            ring(c, M, u, Math.min(w, N - 1 - u), k % 2 ? '#f0ece2' : '#141210');
            u += w;
            k++;
          }
        }
      },
    });
    // ガラガラ: しっぽの 先に ふし（まるい かたまりが 2つ つながった 形）を 7つ かさねる。根もとが いちばん 大きい。
    // 画面の 上で しっぽの むきに ならべる（ふしは よこから 見ると くびれの ある まるい かたまりが つみかさなって 見える）
    const p0 = M.proj(M.C[N - 1]);
    const p1 = M.proj([M.C[N - 1][0] + M.T[N - 1][0], M.C[N - 1][1] + M.T[N - 1][1], M.C[N - 1][2] + M.T[N - 1][2]]);
    const al = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    const ux = (p1[0] - p0[0]) / al;
    const uy = (p1[1] - p0[1]) / al;
    const vx = -uy;
    const vy = ux;
    let along = -0.6;
    for (let k = 0; k < 7; k++) {
      const L = 3.7 - k * 0.1;
      const w = 3.5 - k * 0.12;
      const c = [p0[0] + ux * (along + L / 2), p0[1] + uy * (along + L / 2)];
      const at = (a, b) => [c[0] + ux * a + vx * b, c[1] + uy * a + vy * b];
      const seg = [
        at(-L / 2, -w * 0.82), at(-L * 0.1, -w), at(L * 0.3, -w * 0.96), at(L / 2, -w * 0.7), at(L * 0.56, 0),
        at(L / 2, w * 0.7), at(L * 0.3, w * 0.96), at(-L * 0.1, w), at(-L / 2, w * 0.82), at(-L * 0.42, 0),
      ];
      shape(ctx, seg, k % 2 ? '#cdb88e' : '#bfa77c', 'rgba(64,48,28,0.9)', 0.45);
      within(ctx, seg, () => {
        shape(ctx, [at(-L / 2, -w * 0.5), at(L * 0.4, -w * 0.6), at(L * 0.4, -w * 0.05), at(-L / 2, -w * 0.05)], 'rgba(255,248,228,0.28)', null);
        stroke(ctx, [at(L * 0.12, -w * 0.95), at(L * 0.18, 0), at(L * 0.12, w * 0.95)], 'rgba(80,60,34,0.45)', 0.3);
      });
      along += L * 0.78;
    }
    // あたま: 目の まえと うしろの うすい ななめの すじ、その あいだの こい おび
    const sg = M.side(6);
    // 顔の よこの ななめの すじ（どちらも うしろ下へ かたむく）。(u, よこの 角度) の 線に そって はば w の 帯を 作る。
    // 帯の はしは ほそく とがらせる（四角い まま 切ると はりつけた テープに 見えた）。t0・t1 = はじめ・おわりの とがり（0 なら 四角）
    const slab = (u0, a0, u1, a1, w, color, t0 = 0.15, t1 = 0.4) => {
      const L = [];
      const R = [];
      for (let j = 0; j <= 8; j++) {
        const f = j / 8;
        const k = w * Math.min(1, t0 ? f / t0 + 0.35 : 1, t1 ? (1 - f) / t1 + 0.05 : 1);
        const u = u0 + (u1 - u0) * f;
        const a = a0 + (a1 - a0) * f;
        L.push(M.Sf(u - k, sg * a, false));
        R.push(M.Sf(u + k, sg * a, false));
      }
      shape(ctx, [...L, ...R.reverse()], color, null);
    };
    within(ctx, M.piece(0, 12), () => {
      slab(2.1, PI / 2 - 0.75, 10.6, PI / 2 + 0.75, 2.3, 'rgba(56,38,22,0.85)', 0, 0.3);
      slab(1.5, PI / 2 - 0.78, 4, PI / 2 + 0.75, 0.42, 'rgba(248,240,218,0.95)', 0.2, 0.35);
      slab(5.1, PI / 2 - 0.72, 11, PI / 2 + 0.62, 0.48, 'rgba(248,240,218,0.95)', 0.15, 0.5);
    });
    // 口の 線（とじた 口。あごの かどで りんかくから はみださない ように 切る）
    within(ctx, M.piece(0, 24), () => stroke(ctx, [0, 2, 4, 6, 8].map((i) => M.S(i, sg * (PI / 2 + 0.45))), 'rgba(30,22,12,0.8)', 0.45));
    const [ex, ey] = headAt(M, 3.8, PI / 2 - 0.4);
    mEye(ctx, ex, ey, 1.6, { iris: '#a88a52', pupil: 'slit', pr: 0.55 });
    stroke(ctx, [1.8, 3.6, 5.4].map((i) => M.Sf(i, sg * (PI / 2 - 0.9), false)), 'rgba(40,30,18,0.3)', 0.5);
    const [px, py] = headAt(M, 1.9, PI / 2 + 0.05);
    oval(ctx, px, py, 0.6, 0.45, '#161008', null);
    const [nx2, ny2] = headAt(M, 0.5, PI / 2 - 0.35);
    oval(ctx, nx2, ny2, 0.45, 0.35, '#161008', null);
  },
};

// ---------- キングコブラ（からだの まえを 高く もちあげて フードを ひろげ、のこりは じめんで 大きく くねる） ----------
// 比率: 3〜4メートルで ほそながい（絵では はばを 全長の 30ぶんの1 に した）。もちあげる のは からだの まえ 3ぶんの1 くらい。
// フード（くびの ろっこつを ひろげた ところ）は ほかの コブラより 細長く、はばは くびの 2ばい くらい。
// フードの むきは あたまと 同じ（のどが まえ）。絵では フードを ひだり手前へ むけて、ひろがった はばが 見える ように した
// （真よこから だと フードは うすい 板に なって 見えない）。あたまは 真よこ・左むき。あたまの 上に 大きな うろこ、ひとみは まるい。
// からだは くろっぽい オリーブで、うすい きいろの おび（あたまの ほうへ とがる V字）が ならぶ。のど・はらは うすい きいろ
const kingCobra = {
  group: 'elapid', level: 1, similar: ['yamakagashi'],
  box: [-74, -57, 63, 16],
  draw(ctx) {
    const M = snakeBody({
      ctrl: [
        [-72, 60, 8], [-64, 61.5, 7], [-56, 61, 6], [-50, 58.6, 5], [-46.6, 54, 4.5], [-45.2, 48, 4], [-44.6, 40, 4], [-44, 31, 4], [-43.5, 22, 4],
        [-42.5, 12, 4], [-41, 5.5, 3.5], [-37, 1.5, 2.5], [-29, 0, 0.5], [-16, 0, -4], [0, 0, -10], [18, 0, -14], [36, 0, -12], [50, 0, -3],
        [55, 0, 10], [47, 0, 22], [29, 0, 28], [11, 0, 29], [-4, 0, 26], [-14, 0, 21],
      ],
      // じめんの からだは 右へ のびるので、そのままでは フードが 左を むいて うすく 見える。もちあげた くびを ねじって フードを 手前へ むける
      // ねじりはじめは なめらかに（あごの 下で きゅうに ねじると、あごから フードへ かどと 小さな S字の まがりが 出た）
      roll: (t) => {
        const r = Math.min(1, Math.max(0, (t - 0.04) / 0.045));
        return -1.05 * r * r * (3 - 2 * r) * Math.min(1, Math.max(0, (0.3 - t) / 0.07));
      },
      n: 220,
      wTab: [[0, 2.5], [0.015, 3.9], [0.035, 5], [0.05, 5.2], [0.058, 5.1], [0.068, 6.6], [0.08, 9.2], [0.095, 11.8], [0.115, 13], [0.135, 12.4], [0.165, 10], [0.195, 7], [0.225, 5.2], [0.26, 4.4], [0.6, 4.4], [0.85, 3.6], [0.95, 1.8], [1, 0.5]],
      hTab: [[0, 1.8], [0.035, 3.6], [0.05, 3.9], [0.06, 3.7], [0.08, 2.5], [0.1, 2], [0.165, 2.1], [0.2, 2.8], [0.26, 3.8], [0.3, 4], [0.6, 4], [0.85, 3.3], [1, 0.45]],
      noseCap: 0.9,
      pitch: 0.5,
      yaw: 0.06,
      upright: 0.06,
    });
    const N = M.N;
    // あごの 下から フードの まえの ふちへ うつる ところの りんかくを すこし ならす（くびが たてに まがりながら ねじれるので、
    // あごの かどの すぐ 下で ふちが 小さく おれかえり、とがった かどに 見えた）。ずれは 0.3 くらいなので もようとは ずれない
    for (let pass = 0; pass < 3; pass++) {
      const P = M.lower.map((p) => p.slice());
      for (let i = 14; i <= 32; i++) for (const q of [0, 1]) M.lower[i][q] = (P[i - 1][q] + 2 * P[i][q] + P[i + 1][q]) / 4;
    }
    groundShade(ctx, M, { maxLift: 2 });
    const pale = '#dcd08e';
    // おびの 位置（間かくを すこし ずつ かえる）
    const bands = [];
    const rb = seeded(1261);
    // 1本めは もちあげた くびの 区間（手前に かさねる 紙）の さかいより うしろから（さかいを またぐと 半分だけ あみめの ない おびに なった）
    for (let u = Math.round(N * 0.35); u < N - 4; ) {
      bands.push([u, 1.55 + rb() * 0.5]);
      u += 11 + rb() * 8;
    }
    const iRise = Math.round(N * 0.33); // ここまでが もちあげた ところ（じめんの からだより 手前に 描く）
    drawBody(ctx, M, {
      front: [[0, iRise]],
      base: '#34321f', edge: '#14130a', belly: '#ece2ac', bellyW: 0.55, scute: 'rgba(120,110,60,0.45)', net: 'rgba(0,0,0,0.25)', netW: 0.28, gloss: 0.24, dark: 0.34,
      headEnd: Math.round(N * 0.3), // フードの のどがわ（うすい 色）に あみめを 描くと ざらついて 見えたので、もちあげた くびの 下から 描く
      paint: (c, a, b) => {
        bands.forEach(([u, w]) => {
          if (u < a - 3 || u > b + 3) return;
          ring(c, M, u, w, pale, { bend: -3.4 });
        });
        // フードの のどがわ: まんなかの はらの うろこの 両わきは うすい きいろみの オリーブ、ふちへ むかって こく なる。
        // のどの 下の ほうに こい まだらの 帯（キングコブラの のどの もよう）
        if (a < iRise) {
          for (const [w, col] of [[1.5, '#a89e5e'], [1.25, '#c4b878'], [0.95, '#d6cc8e']]) {
            const top = [];
            const bot = [];
            for (let i = 9; i <= iRise; i++) {
              const [t0, t1] = M.visSpan(i, PI - w, PI + w);
              top.push(M.S(i, t0));
              bot.push(M.S(i, t1));
            }
            shape(c, [...top, ...bot.reverse()], col, null);
          }
          const rq = seeded(1262);
          for (const [u, w] of [[33, 2.4], [44, 2.8], [55, 2.2]]) {
            const P = [];
            for (let j = 0; j <= 12; j++) P.push(M.Sf(u + (rq() - 0.5) * 1.2, PI - 1.3 + j * (2.6 / 12)));
            for (let j = 12; j >= 0; j--) P.push(M.Sf(u + w + (rq() - 0.5) * 1.4, PI - 1.3 + j * (2.6 / 12)));
            shape(c, P, 'rgba(58,52,24,0.55)', null);
          }
        }
      },
    });
    // あたま: 上の 大きな うろこ（2まい ならぶ うしろの 大きな うろこが キングコブラの しるし）・口の 線・目・はなの あな
    const sg = M.side(5);
    within(ctx, M.piece(0, 12), () => {
      const lip = [];
      for (let i = 1; i <= 9; i++) lip.push(M.S(i, sg * (PI / 2 + 0.35)));
      for (let i = 9; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.9)));
      shape(ctx, lip, 'rgba(214,202,140,0.75)', null);
      for (const [i, w] of [[2, 0.6], [4.5, 0.9], [7, 1], [10, 0.9]]) stroke(ctx, [M.Sf(i, -w, false), M.Sf(i + 0.4, 0, false), M.Sf(i, w, false)], 'rgba(10,10,4,0.35)', 0.25);
      for (const run of runs(M, () => 0, 2, 10)) stroke(ctx, run, 'rgba(10,10,4,0.32)', 0.25);
      stroke(ctx, [M.Sf(4.5, sg * (PI / 2 - 0.15), false), M.Sf(5.2, sg * (PI / 2 - 1.1), false)], 'rgba(10,10,4,0.3)', 0.25);
    });
    // 口の 線（とじた 口。あごの かどで りんかくから はみださない ように 切る）
    within(ctx, M.piece(0, 24), () => stroke(ctx, [0, 2, 4, 6, 8, 9].map((i) => M.S(i, sg * (PI / 2 + 0.38))), 'rgba(12,12,4,0.85)', 0.45));
    const [ex, ey] = headAt(M, 3.6, PI / 2 - 0.42);
    mEye(ctx, ex, ey, 1.45, { iris: '#5a4a24', pr: 0.55 });
    const [nx, ny] = headAt(M, 0.7, PI / 2 - 0.45);
    oval(ctx, nx, ny, 0.45, 0.35, '#0c0a04', null);
  },
};

export const SPECIES = {
  mamushi,
  habu,
  westernDiamondbackRattlesnake,
  yamakagashi,
  kingCobra,
  burmesePython,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  mamushi: [[-32, -8], [-84, 4], [24, 11.5]],
  habu: [[44.3, -2.3], [-85.7, -0.1], [-8.9, -11.2]],
  westernDiamondbackRattlesnake: [[41, -50], [3, 3], [40.8, -29.4], [-34.7, -32.6]],
  yamakagashi: [[-41.3, 4], [-77, -5.4], [35.4, -4]],
  kingCobra: [[-43.5, -23.6], [-45.6, -44], [24.8, 7.5]],
  burmesePython: [[8.5, 10.4], [-7.6, 4], [-78.5, 12.4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
