// catalog/dino22.js — きょうりゅうの ずかん画（v0.60.0）: 首の 長い 2種（アパトサウルス・ディプロドクス）を はじめから 描きなおした。
// まえの 絵は 2種とも 同じ 横むきの からだの 色ちがいで、みじかい くいの ような あしに のり、ディプロドクスの とげは せなかから はなれて うかんで いた。かえた ところ:
// - 横むきに ならべると、26m の からだは ひらたく 小さく なり、2種の ちがいも 見えない。そこで ほねの 長さ（m）は 資料の まま、
//   むきだけを 立体で 決めて（walk・limb）、見る 人の 目の ばしょから 見た 形に 直す（seen）。ちぢんで 見える ところ・近くて 大きい ところが しぜんに きまる
// - アパトサウルスは こちらへ ふみ出す ななめ前むき・首を 高く 上げる・おもい からだ。ディプロドクスは 通りすぎる すがた・首は 前へ ひくく・むちの しっぽが 頭より 高く まわりこむ
// - まるみも その 立体から はかる（depth）。だから あしの つけね・首の ねもとの かげが からだの むきと 合う。しわ・きんにく・とげ・もようは「つけねから 何m・まわりの 何度」で おく（surface）ので からだに そって まがる
// - 足は 4本 べつべつに 見え、うらは じめんに ぴったり つく（ボールの ような 足うらは おもちゃに 見えた）
// 計算は 1回だけ（おぼえて おく）。つぎからは 同じ 色の うろこを まとめて ぬる だけ

import { PI, ell, shape, lgrad } from '../draw.js';
import { clamp, ramp, mix, hex, noise, place, dense, poly, relief, ink, taper, spike } from '../relief.js';
import { groundShadow } from './dino.js';

// ====================== 立体の ほね組み（この ファイルだけ） ======================
// 場所は [右, 上, 手前]（m）。むき a = 180 で 左、90 で 見る 人の ほう、q = ＋で 上むき
const RAD = PI / 180;
const heading = (a, q = 0) => [Math.cos(a * RAD) * Math.cos(q * RAD), Math.sin(q * RAD), Math.sin(a * RAD) * Math.cos(q * RAD)];
const go = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const seg = (ls, dirs, as, bs) => ls.map((l, i) => [l, ...dirs[i], as[i], bs[i]]);
// せぼね: はじめの 関節から [長さ, むき, 上むき, たての 半径, よこの 半径] ずつ すすむ
const walk = (start, segs) => {
  const J = [start];
  for (const [l, h, q, a, b] of segs) J.push({ p: go(J[J.length - 1].p, heading(h, q), l), a, b });
  return J;
};
// あし: 関節 p から [長さ, うしろへの かたむき, 前後の 半径, よこの 半径] ずつ 下へ。足の うらが じめんに つく ように 全体の 高さを あわせる。
// up = 肩・腰の 中へ うめる 1こ うえの ふし（これが ないと あしが どうに はりつけた つつに 見える）
function limb(p, h, out, a, b, segs, up) {
  const f = heading(h);
  const s = [-f[2], 0, f[0]];
  const J = [{ p: go(p, s, out), a, b, s }];
  for (const [l, d, fa, fb, rt] of segs) J.push({ p: go(J[J.length - 1].p, [-f[0] * Math.sin(d * RAD), -Math.cos(d * RAD), -f[2] * Math.sin(d * RAD)], l), a: fa, b: fb, s, rt });
  const dy = J[J.length - 1].p[1] - 0.1;
  for (const j of J) j.p[1] -= dy;
  const r = go(go(J[0].p, f, -up[1]), s, -Math.sign(out) * up[2]);
  return [{ p: [r[0], r[1] + up[0], r[2]], a: up[3], b: up[4], s }, ...J];
}
// 関節の あいだを なめらかに つなぎ、こまかく 切った わぎりの 列に（s = はじめからの 長さ m）
function sweep(J, step) {
  const out = [];
  const at = (i) => J[clamp(i, 0, J.length - 1)];
  let len = 0;
  for (let i = 0; i < J.length - 1; i++) {
    const [A, B, C, D] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const pos = (u) => [0, 1, 2].map((j) => cr(A.p[j], B.p[j], C.p[j], D.p[j], u));
    const L = Math.hypot(C.p[0] - B.p[0], C.p[1] - B.p[1], C.p[2] - B.p[2]);
    const m = Math.max(1, Math.ceil(L / (step * Math.max(0.1, (B.a + C.a) / 2))));
    for (let k = 0; k < m + (i === J.length - 2 ? 1 : 0); k++) {
      const t = k / m;
      const e = t > 0.98 ? -0.02 : 0.02;
      const [p, q] = [pos(t), pos(t + e)];
      const tan = unit([(q[0] - p[0]) / e, (q[1] - p[1]) / e, (q[2] - p[2]) / e]);
      const side = B.s ?? unit([-tan[2], 0, tan[0]]);
      out.push({ p, tan, side, up: cross(side, tan), a: Math.max(0.012, cr(A.a, B.a, C.a, D.a, t)), b: Math.max(0.012, cr(A.b, B.b, C.b, D.b, t)), s: len + L * t, rt: 0.8 + ((C.rt ?? 0.8) - 0.8) * t });
    }
    len += L;
  }
  return out;
}
// 見る 人の 目（高さ y・きょり z）から 見た 絵の 場所と 1m の 大きさ
const spot = (cam, p) => { const k = cam.f / (cam.z - p[2]); return [(p[0] - cam.x) * k, (cam.y - p[1]) * k, k]; };
// わぎり 1まい（だえんの 玉）が 絵の 上で どの 形に 見えるか
function seen(cam, st) {
  const [x, y, k] = spot(cam, st.p);
  const M = [[st.tan, st.rt * Math.min(st.a, st.b)], [st.up, st.a], [st.side, st.b]].map(([v, l]) => [v[0] * l * k, -v[1] * l * k, v[2] * l * k]);
  const q = (i, j) => M[0][i] * M[0][j] + M[1][i] * M[1][j] + M[2][i] * M[2][j];
  return { x, y, z: st.p[2] * k, M, q: [q(0, 0), q(0, 1), q(1, 1), q(0, 2), q(1, 2), q(2, 2)], s: st.s };
}
// 高さの 地図: 玉を ならべた からだを こちらがわから はかる。h = ほねの 線から 手前へ どれだけ 出て いるか（ふちで 0。ふちで 0 に ならないと りんかくに 黒い 点が ならぶ）、
// s = はじめからの 長さ m、a = まわりの 角度（90 = せ・あしの 前、0 = わき、-90 = はら・あしの うしろ）、leg = あしらしさ 0〜1。
// chains = [わぎりの もとの 関節, とけあう はば, [つけねで 手前へ 出る 高さ, へり はじめ m, おわり m]]
function depth(cam, chains, g = 0.95) {
  const NO = -1e4;
  const list = chains.map(([J, k, up]) => ({ k, up, st: sweep(J, 0.24).filter((q) => q.a * spot(cam, q.p)[2] > 0.5).map((q) => seen(cam, q)) }));
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const { st } of list) {
    for (const p of st) {
      const [rx, ry] = [Math.sqrt(p.q[0]), Math.sqrt(p.q[2])];
      x0 = Math.min(x0, p.x - rx); x1 = Math.max(x1, p.x + rx); y0 = Math.min(y0, p.y - ry); y1 = Math.max(y1, p.y + ry);
    }
  }
  x0 -= 4 * g;
  y0 -= 4 * g;
  const nx = Math.ceil((x1 - x0) / g) + 5;
  const ny = Math.ceil((y1 - y0) / g) + 5;
  const N = nx * ny;
  const [H, Sm, An, Lg, h, z, s, a] = Array.from({ length: 8 }, () => new Float32Array(N));
  H.fill(NO);
  list.forEach(({ k, st, up }, c) => {
    h.fill(NO);
    z.fill(NO);
    for (const p of st) {
      const [A, B, C, D, E, F] = p.q;
      const det = A * C - B * B || 1e-9;
      const [i00, i01, i11] = [C / det, -B / det, A / det];
      const [vx, vy] = [D * i00 + E * i01, D * i01 + E * i11];
      const zz = Math.max(0, F - D * vx - E * vy);
      const [rx, ry] = [Math.sqrt(A), Math.sqrt(C)];
      const [T, U, V] = p.M;
      const [uu, vv] = [U, V].map((v) => 1 / (v[0] * v[0] + v[1] * v[1] + v[2] * v[2] || 1));
      const slope = T[2] / Math.max(1e-6, T[0] * T[0] + T[1] * T[1]);
      const more = up ? up[0] * (1 - ramp(p.s, up[1], up[2])) * ramp(p.s, 0, 0.7) : 0;
      const [i0, i1] = [Math.max(1, Math.ceil((p.x - rx - x0) / g)), Math.min(nx - 2, Math.floor((p.x + rx - x0) / g))];
      const j1 = Math.min(ny - 2, Math.floor((p.y + ry - y0) / g));
      for (let j = Math.max(1, Math.ceil((p.y - ry - y0) / g)); j <= j1; j++) {
        const dy = y0 + j * g - p.y;
        for (let i = i0; i <= i1; i++) {
          const dx = x0 + i * g - p.x;
          const q = dx * dx * i00 + 2 * dx * dy * i01 + dy * dy * i11;
          if (q >= 1) continue;
          const dz = dx * vx + dy * vy + Math.sqrt((1 - q) * zz);
          const o = j * nx + i;
          if (p.z + dz <= z[o]) continue;
          z[o] = p.z + dz;
          h[o] = Math.max(0, dz - (dx * T[0] + dy * T[1]) * slope) + more;
          s[o] = p.s;
          a[o] = Math.atan2((dx * U[0] + dy * U[1] + dz * U[2]) * uu, Math.abs(dx * V[0] + dy * V[1] + dz * V[2]) * vv) / RAD;
        }
      }
    }
    for (let o = 0; o < N; o++) {
      if (h[o] === NO) continue;
      const was = H[o];
      const far = was === NO;
      const m = far ? 0 : Math.max(0, k - Math.abs(h[o] - was));
      const v = far ? 1 : ramp(h[o] - was, -k * 1.5, k * 0.4);
      if (h[o] > was) { Sm[o] = s[o]; An[o] = a[o]; }
      H[o] = Math.max(h[o], was) + (m * m) / (4 * k);
      Lg[o] = Lg[o] * (1 - v) + (c > 1 ? v : 0);
    }
  });
  // だんを ならし、外がわへも すこし のばす（りんかくの 線は 地図より わずかに 外を 通る）
  const P = new Float32Array(N);
  for (let r = 0; r < 5; r++) {
    P.set(H);
    for (let j = 1; j < ny - 1; j++) {
      for (let o = j * nx + 1; o < j * nx + nx - 1; o++) {
        const e = P[o];
        const none = e === NO;
        if (none && P[o + 1] === NO && P[o - 1] === NO && P[o + nx] === NO && P[o - nx] === NO) continue;
        let [m, w, c] = [0, 0, -1];
        for (let d = 0; d < 4; d++) {
          const q = o + (d === 0 ? 1 : d === 1 ? -1 : d === 2 ? nx : -nx);
          if (P[q] !== NO && (none || Math.abs(P[q] - e) < 5)) { m += P[q]; w++; c = q; }
        }
        if (!w) continue;
        if (none) { H[o] = m / w - g * 0.35; Sm[o] = Sm[c]; An[o] = An[c]; Lg[o] = Lg[c]; } else if (r < 3) H[o] = e * 0.5 + (m / w) * 0.5;
      }
    }
  }
  for (let o = 0; o < N; o++) if (H[o] < 0) H[o] = 0;
  const cell = (x, y) => clamp(Math.round((y - y0) / g), 0, ny - 1) * nx + clamp(Math.round((x - x0) / g), 0, nx - 1);
  return {
    s: (x, y) => Sm[cell(x, y)], a: (x, y) => An[cell(x, y)], leg: (x, y) => Lg[cell(x, y)],
    h(x, y) {
      const fx = clamp((x - x0) / g, 0, nx - 1.01);
      const fy = clamp((y - y0) / g, 0, ny - 1.01);
      const i = Math.floor(fx);
      const j = Math.floor(fy);
      const u = fx - i;
      const v = fy - j;
      const o = j * nx + i;
      return (H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + nx] * (1 - u) + H[o + nx + 1] * u) * v;
    },
  };
}
// からだの 表面の 点（つけねから s m・まわりの 角度 t）→ 絵の 場所
function surface(cam, J) {
  const st = sweep(J, 0.2);
  return (s, t, out = 1) => {
    const n = st.findIndex((o) => o.s >= s);
    const i = n < 0 ? st.length - 1 : Math.max(1, n);
    const u = clamp((s - st[i - 1].s) / (st[i].s - st[i - 1].s || 1));
    const [p, r] = [st[i - 1], st[i]].map((q) => {
      const [c, d] = [Math.cos(t * RAD) * q.b * out * (q.side[2] > 0 ? 1 : -1), Math.sin(t * RAD) * q.a * out];
      return [0, 1, 2].map((k) => q.p[k] + q.up[k] * d + q.side[k] * c);
    });
    return spot(cam, p.map((v, k) => v + (r[k] - v) * u));
  };
}

// ====================== 2種で 同じ 組みたて ======================
const rn = (i, k) => noise(i * 7.3 + k * 3.1, k * 5.7 + 0.5); // しわ 1本ごとの ばらつき（0〜1）
// きんにくと ほねの ふくらみ。あしの 関節の 場所 J で きめる（z = からだの 大きさ）
function muscles(on, J, z) {
  const at = (k, s, t, rx, ry, amp, turn = 0) => {
    const [a, b] = [on[k](s - 0.15, t), on[k](s + 0.15, t)];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, rx * z, ry * z, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD + turn, amp * z];
  };
  const mid = (a, b, u) => a + (b - a) * u;
  const leg = (h, f) => [
    at(h, mid(J.hip, J.knee, 0.45), 20, 11, 6.4, 2.2), at(h, mid(J.hip, J.knee, 0.6), -45, 8, 4, 1.4), at(h, J.knee, 48, 4.4, 3.6, 1), at(h, mid(J.knee, J.ankle, 0.35), -35, 7, 3.6, 0.8), at(h, J.ankle, 0, 3.4, 5, -0.4),
    at(f, J.sh, 30, 6.6, 5.6, 2), at(f, mid(J.sh, J.elbow, 0.5), -30, 8, 4.4, 1.8), at(f, J.elbow, -52, 3.6, 3, 1), at(f, mid(J.elbow, J.wrist, 0.35), 20, 6, 3.4, 0.5), at(f, J.wrist, 10, 3, 4.4, -0.4),
  ];
  return {
    // こしの ほね・かたの ほね・むね・おなか
    body: [...leg('nh', 'nf'), at('body', J.top[0] + 0.3, 42, 9, 5.4, 1.3), at('body', J.top[1] - 0.5, 34, 5, 11, 2, 12), at('body', J.top[1] + 0.9, -34, 8, 7, 1.6), at('body', mid(J.top[0], J.top[1], 0.5), -20, 13, 8, 1.6)],
    fh: leg('fh', 'fh').slice(0, 5), ff: leg('ff', 'ff').slice(5),
  };
}
// 手前の もも・うでが どうに かさなる ところの だん
const roots = (on, J, z) => [
  [[[J.knee - 0.25, 86], [J.hip + 1, 84], [J.hip + 0.5, 78], [J.hip, 66]].map(([s, t]) => on.nh(s, t)), 2.2 * z, 6 * z],
  [[[J.sh - 0.1, -70], [J.sh + 0.4, -80], [J.elbow - 0.1, -84]].map(([s, t]) => on.nf(s, t)), 2.2 * z, 6 * z],
  [[[J.elbow - 0.2, 84], [J.sh + 0.4, 82], [J.sh, 72]].map(([s, t]) => on.nf(s, t)), 1.5 * z, 6 * z],
];
// あしの まわりを まわる しわ（ひざから 下）
function rings(on, [front, back, gap], amp) {
  const o = { body: [], fh: [], ff: [] };
  for (const [k, list] of [['nf', 'body'], ['nh', 'body'], ['ff', 'ff'], ['fh', 'fh']]) {
    for (let i = 0; i < 7; i++) {
      const s = (k[1] === 'f' ? front : back) + i * gap + rn(i, 11) * 0.1;
      o[list].push([[-70, -30, 10, 60].map((t, q) => on[k](s + rn(i, 12 + q) * 0.12, t + rn(i, 20) * 20)), 0.5, amp]);
    }
  }
  return o;
}
const headBumps = (hd) => {
  const at = (x, y, ...r) => [...hd([[x, y]])[0], ...r];
  return [at(27, -14, 2.6, 1.8, 0, -1.6), at(26, -19, 2.6, 1, 20, 1.2), at(28, -1, 3, 2.6, 0, 0.7), at(14, -5, 4, 1.6, 0, 0.7), at(17, -11, 2.6, 1, 20, -0.7)];
};
const points = (t) => t.split(',').map((p) => p.split(' ').map(Number));
const MADE = new Map();
function animal(key, m) {
  if (MADE.has(key)) return MADE.get(key);
  const { cam, H, at } = m;
  const f = heading(H);
  const sd = [-f[2], 0, f[0]];
  const nr = sd[2] > 0 ? 1 : -1; // 手前が どちらの わきか
  const hip = { p: m.hip, a: m.hipA, b: m.hipB };
  const T = walk(hip, m.trunk.map(([l, q, a, b]) => [l, H, q, a, b]));
  const sh = T[T.length - 2].p;
  const N = walk(T[T.length - 1], m.neck).slice(1);
  const S = [...walk(hip, m.tail).slice(1).reverse(), ...T, ...N]; // しっぽの 先 → 鼻先
  const chest = m.chest.map(([u, y, a, b]) => ({ p: [sh[0] + f[0] * u, sh[1] + y, sh[2] + f[2] * u], a, b, s: sd }));
  const hind = (k, g) => limb(m.hip, H, k * nr * m.wide, ...m.hindR, m.hind(...g), m.hindUp);
  const fore = (k, g) => limb(sh, H, k * nr * m.wide, ...m.foreR, m.fore(...g), m.foreUp);
  const L = { nh: hind(1, m.gait.nh), fh: hind(-1, m.gait.fh), nf: fore(1, m.gait.nf), ff: fore(-1, m.gait.ff) };
  const on = { body: surface(cam, S) };
  for (const k in L) on[k] = surface(cam, L[k]);
  const hd = (pts) => place(pts, [34, -8], spot(cam, N[6].p), ...m.head); // あたま（40 の 長さで 組む）→ 首の 先
  const D = { body: depth(cam, [[S, 3], [chest, 4], [L.nh, m.root, m.lift[0]], [L.nf, m.root, m.lift[1]]]), fh: depth(cam, [[L.fh, 4]]), ff: depth(cam, [[L.ff, 4]]) };
  const bumps = muscles(on, at, m.size);
  bumps.body.push(...headBumps(hd), ...(m.bumps?.(on) ?? []));
  const lines = rings(on, ...m.rings);
  lines.body.push(...m.ribs.map((s, i) => [[58, 25, -8, -40].map((t) => on.body(s - t * 0.003, t)), 1.7 * m.size, (-0.36 - rn(i, 40) * 0.24) * m.size]));
  // むちの 先は 地図の ますより 細い ので 光を かさねて 描く（whip）
  const st = sweep(S, 0.2).map((q) => [...spot(cam, q.p), q.a]).filter(([, , k, a]) => k * a < 1.5);
  const end = st.findIndex((q, i) => i && Math.hypot(q[0] - st[i - 1][0], q[1] - st[i - 1][1]) > 12);
  const tail = (end < 0 ? st : st.slice(0, end)).filter((_, i, l) => i % 3 === 0 || i === l.length - 1);
  // つめ: うしろ足は 内がわの 3本、まえ足は 内がわの 親ゆび 1本だけ（足あとと 足の ほねで わかって いる 数）
  const claws = {};
  for (const k in L) {
    const e = L[k][L[k].length - 1];
    const inn = (k[0] === 'n' ? -1 : 1) * nr;
    const dir = (g) => [0, 1, 2].map((i) => f[i] * Math.cos(g * RAD) + sd[i] * inn * Math.sin(g * RAD));
    claws[k] = [];
    for (const [g, l, to, w] of k[1] === 'f' ? [[78, 0.3, 95, 0.12]] : [[36, 0.19, 16, 0.13], [8, 0.18, -8, 0.12], [-20, 0.16, -34, 0.11]]) {
      const [d, t] = [dir(g), dir(to)];
      if (d[2] < -0.25) continue; // むこうがわで 見えない
      const b = go(e.p, d, 0.86 / Math.hypot(Math.cos(g * RAD) / e.a, Math.sin(g * RAD) / e.b));
      const p = [[b, 0.13], [go(b, t, l * 0.6), 0.12], [go(b, t, l), 0.03]].map(([q, y]) => spot(cam, [q[0], y, q[2]]));
      claws[k].push([p.map((q) => q.slice(0, 2)), w * p[0][2] * (m.size + 1) / 2]);
    }
  }
  const o = { D, on, hd, bumps, lines, tail, claws, laps: { body: roots(on, at, m.size) }, P: Object.fromEntries(Object.entries(m.line).map(([k, t]) => [k, points(t)])), extra: m.extra(on) };
  MADE.set(key, o);
  return o;
}
// むちの 先: ひふの 色の 細い おびに、かげと 光。はじめは すきとおらせて うろこの しっぽに とけこませる（きっぱり はじまると つぎ足した ぼうに 見えた）
function whip(ctx, W, m) {
  const side = W.map(([x, y, k, a], i) => {
    const [p, q] = [W[Math.max(0, i - 1)], W[Math.min(W.length - 1, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [x, y, -(q[1] - p[1]) / l, (q[0] - p[0]) / l, Math.max(0.14, k * a)];
  });
  for (const [g, d, color] of [[0.84, 0, m.tip[0]], [0.34, m.tip[2], m.tip[1]]]) {
    const at = (sg) => side.map(([x, y, nx, ny, z]) => [x + nx * z * (g * sg + d), y + ny * z * (g * sg + d)]);
    ctx.beginPath();
    poly(ctx, dense([...at(1), ...at(-1).reverse()]));
    ctx.fillStyle = lgrad(ctx, ...W[W.length - 1].slice(0, 2), ...W[W.length - 1 - m.tip[3]].slice(0, 2), [`${color}00`, color]);
    ctx.fill();
  }
}
// 顔: 口の 線は まっすぐ（はしが 上がると わらって 見えた）、鼻の あな、ほねの まゆの 下の 小さい 目
function face(ctx, hd) {
  taper(ctx, hd([[0.4, -0.7], [4, -0.7], [9, -0.5], [14, -0.1], [19, 0.1], [22.4, 0.7]]), 'rgba(24,17,12,0.85)', 0.42);
  shape(ctx, hd([[7, -8.6], [8.6, -9.4], [10.6, -9.4], [9.6, -8.4]]), '#1c130d', null);
  shape(ctx, hd([[24, -13.6], [25.6, -15.6], [28, -15.9], [29.8, -14.2], [28, -12.6], [25.6, -12.4]]), 'rgba(26,18,12,0.85)', null);
  const [[x, y]] = hd([[27, -14.1]]);
  shape(ctx, ell(x, y, 0.58, 0.54, 14), '#7a4a18', '#120b06', 0.12);
  shape(ctx, ell(x, y, 0.3, 0.36, 12), '#0a0604', null);
  shape(ctx, ell(x - 0.2, y - 0.2, 0.13, 0.12, 8), 'rgba(255,255,255,0.95)', null);
  taper(ctx, hd([[22.6, -13.6], [25, -16], [28, -16.8], [31, -15.4]]), '#1e150f', 0.4);
}
function paint(ctx, key, m) {
  const A = animal(key, m);
  const nails = (k) => { for (const [p, w] of A.claws[k]) spike(ctx, p, w, m.nail, { ew: 0.22 }); };
  const one = (k, o) => {
    const d = A.D[k];
    const r = relief(key + k, A.P[k], {
      g: 0.95, cell: 1, plump: 0.5, deep: 0.9, under: m.under, shade: m.shade, wet: 0.03, grain: 0.05, bumps: A.bumps[k], lines: A.lines[k], laps: A.laps[k] ?? [],
      rough: (x, y) => d.h(x, y) + m.rough(d, x, y, k), skin: (x, y, q) => m.skin(d, x, y, q, k), ...o,
    });
    r(ctx);
    ink(ctx, r.P, m.edge, 0.13, 0.42);
  };
  groundShadow(ctx, ...m.ground);
  one('fh', { lit: 0.74 });
  nails('fh');
  one('ff', { lit: 0.78 });
  nails('ff');
  m.behind?.(ctx, A);
  one('body', { lit: 1.2, g: 0.9, cell: 0.92, fine: [[...A.hd([[18, -8]])[0], 25 * m.head[0], 0.46]] });
  whip(ctx, A.tail, m);
  m.front?.(ctx, A);
  face(ctx, A.hd);
  nails('nh');
  nails('nf');
}
const [TMP, LEG] = [[0, 0, 0], [0, 0, 0]];
// TMP を 明るく。3色を べつべつに 頭うちに すると 灰色に なる ので、同じ わりあいで とめる
function warm(fill, r) {
  const u = Math.min(fill * (0.97 + r * 0.06), 258 / Math.max(TMP[0], TMP[1], TMP[2]));
  for (let i = 0; i < 3; i++) TMP[i] *= u;
  return TMP;
}

// ====================== アパトサウルス ======================
// 資料の 数字（ルイーズ種の 骨格 CM 3018）: 全長 21〜23m・首 5.9m（ほね 15こ）・あたま 0.6m・ももの ほね 1.79m・すね 1.1m・上うで 1.15m・前うで 0.8m・手の こう 0.3m・腰の 高さ 4.5m・重さ 20t いじょう。
// 絵の ほねも 同じ 長さ（m）: 首 5.8・もも 1.78・すね 1.1・上うで 1.15・前うで 0.84・手 0.38・腰の せなか 4.5・しっぽ 11.0。どうは 深さ 2.6m・はば 2.7m（肉と おなかを いれて）。1m は 肩で 17、鼻先で 18、腰で 14 くらいに 見える。
// あたまは 0.6m だと 11 しか なく、顔が 見えない ので 1.5倍（ほかは ほんとうの 比の まま。あしも 大きく して いない）。
// 首が いちばんの しるし: ねもとの 太さは たて 1.9m・よこ 1.8m で どうと あまり かわらない。下がわに 首の ほねの でっぱりが 2れつ ならぶ（わぎりは ほぼ 三角。ディプロドクスには ない）。
// まえあしは うしろあしより みじかいので、せなかは 肩から 腰へ すこし 上がる。色は ゾウの ような 灰茶に、せなかは すなぼこりで 明るく
const APA_LINE = {
  body: '66.2 -24.3,61.7 -23.1,55.4 -22,50.9 -21.9,45.5 -22.5,41.9 -23.8,39.2 -25.5,37.5 -27.4,34.7 -30.1,27.3 -35.5,24.8 -37.1,20.3 -40.2,15 -42.7,5.9 -45,-3.1 -47.2,-12.1 -48.2,-20.2 -48.2,-28.3 -48.4,-33.7 -51.7,-40.9 -57.3,-45.8 -61.6,-51.3 -67,-55.3 -71.3,-61.6 -79,-66.5 -85.9,-70 -90.4,-76.9 -98.1,-80.5 -101,-84.1 -102.9,-87.7 -103.7,-93.1 -103.7,-96.7 -103.2,-103.4 -101.6,-106.3 -99.9,-109.4 -96.4,-111.3 -94.6,-114.7 -92.3,-115.2 -90.9,-114.8 -89.3,-114.1 -88.5,-113.7 -87.5,-112.9 -86.9,-110.9 -87.3,-105.9 -89.2,-102.2 -89.8,-98.8 -91.2,-93.1 -92,-90.3 -90.4,-88.8 -87.7,-85.4 -78.7,-82.5 -69.7,-80.1 -63.4,-78 -58.9,-73.1 -49.9,-70.2 -45.4,-64.2 -37.3,-58.8 -31,-53.1 -25.6,-47.3 -21.1,-40 -16.2,-37.3 -13.4,-33.7 -11,-27.4 -8.7,-22.9 -7.6,-21.8 -4,-19.4 3.2,-18 13.1,-17.9 15.8,-18.3 17.6,-18.7 21.2,-17.4 22.1,-10.3 22.3,-7.1 22.1,-5.8 21.2,-6.2 17.6,-6.6 14,-5.6 2.3,-5.6 -7.6,-4.9 -8.6,5 -11.5,8.6 -11.9,11.3 -11.2,12.2 -6.7,13.8 0.5,15.3 5,19.4 13.1,18.4 17.6,18.8 18.5,21.2 19,24.8 19,30.6 19,32.4 17.6,31.6 14.9,30.7 13.1,29.4 5.9,28.1 0.5,28.3 -2.2,29.5 -8.5,30.2 -13.9,31.1 -14,34.7 -13.4,39.2 -13,47.3 -14.2,54.5 -16,64.4 -19.4,68.5 -21.1,68 -21,72.9 -23.5,79.4 -27.8,85.2 -32.6,90.2 -38.3,94.4 -45.8,97.7 -52.6,97.3 -52.9,94.6 -48,90.4 -40.7,88 -37.5,82.7 -32.6,76.7 -28.6,73.6 -26.9,69.2 -25.1',
  fh: '11.1 -33.3,7.9 -32.3,5.6 -30.5,1.1 -28.7,-1.2 -26.9,-2.2 -25.1,-2.8 -21.5,-3.1 -12.5,-2.5 -1.7,-1.6 3.7,0.9 11.8,0.6 12.7,-0.2 14.5,-0.6 16.4,-0.9 17.2,-0.4 18.1,1 18.5,10.2 18.5,12.8 17.2,11.6 13.6,11.5 6.4,11 1.9,11.5 -1.7,14.1 -8.9,15.1 -13.4,16.2 -23.3,16.2 -25.1,16.4 -26.9,18.3 -28.9,18.9 -29.6,18.9 -30.5,18.3 -31.5,16.5 -32.7,13.8 -33.3',
  ff: '-22.7 -30.5,-26 -28.6,-33.7 -20.5,-35.7 -17.8,-37.3 -13.3,-37 -7.9,-36.6 2.9,-37.9 12.8,-39.1 16.4,-39.5 19.1,-39.8 20,-39.3 20.9,-37.8 21.5,-32.6 21.5,-29.3 21.5,-27.1 20,-27.5 16.4,-26.9 13.7,-23.7 4.7,-21.8 -2.5,-21 -7.9,-20.9 -11.5,-20.5 -14.2,-19.1 -17.3,-17 -20.5,-14.3 -24.1,-13.6 -25.9,-14 -27.7,-15.7 -29.5,-18.2 -30.5,-20 -30.8',
};
const [DUST, HIDE, MUD] = ['#bdb09c', '#8a7c6c', '#6e6154'].map(hex);
const APA = {
  cam: { x: -1, y: 1.4, z: 17, f: 232 }, H: 137, hip: [0, 3.4, 0], hipA: 1.1, hipB: 1, line: APA_LINE,
  trunk: [[1, 0, 1.17, 1.12], [1.2, -5, 1.31, 1.34], [1.1, -3, 1.22, 1.2], [0.9, 8, 1.03, 0.95]],
  neck: [...seg([0.9, 1, 1, 1, 1, 0.9], [[142, 28], [150, 42], [164, 54], [182, 62], [198, 52], [196, 12]], [0.95, 0.83, 0.69, 0.54, 0.39, 0.27], [0.88, 0.77, 0.64, 0.49, 0.35, 0.23]), [0.22, 188, -24, 0.22, 0.18], [0.3, 188, -30, 0.2, 0.16], [0.3, 188, -30, 0.13, 0.13]],
  tail: seg([0.9, 1.1, 1.3, 1.4, 1.5, 1.6, 1.6, 1.6], [[-42, -1], [-46, -9], [-54, -9], [-50, 0], [-32, 8], [-8, 20], [12, 38], [30, 60]], [0.84, 0.66, 0.49, 0.34, 0.2, 0.11, 0.055, 0.02], [0.64, 0.5, 0.38, 0.27, 0.18, 0.1, 0.055, 0.02]),
  chest: [[-0.9, -0.24, 0.98, 1.06], [0, -0.32, 1.02, 1.06], [0.62, -0.42, 0.78, 0.8]],
  wide: 0.66, root: 11, lift: [[8, 1.4, 4.4], [8.5, 1.5, 3.7]], hindR: [0.82, 0.5], foreR: [0.6, 0.42], hindUp: [0.4, 0.1, 0.45, 0.72, 0.4], foreUp: [0.7, 0.3, 0.5, 0.5, 0.36],
  hind: (a, b, c) => [[0.9, a, 0.75, 0.54], [0.88, a, 0.53, 0.45], [0.6, b, 0.45, 0.41], [0.5, b, 0.38, 0.37], [0.2, c, 0.49, 0.44, 0.5], [0.12, 0, 0.52, 0.46, 0.24]],
  fore: (a, b, c) => [[0.58, a, 0.56, 0.45], [0.57, a, 0.45, 0.4], [0.5, b, 0.38, 0.36], [0.34, b, 0.34, 0.33], [0.26, c, 0.38, 0.37, 0.5], [0.12, 0, 0.4, 0.39, 0.24]],
  gait: { nh: [2, 26, 0], fh: [-10, 12, -18], nf: [12, 2, 0], ff: [-6, -16, -12] },
  at: { hip: 0.65, knee: 2.45, ankle: 3.5, sh: 0.8, elbow: 1.98, wrist: 2.8, top: [11, 14.3] }, size: 1, head: [0.41, -20],
  rings: [[1.75, 2, 0.21], -0.28], ribs: [12.1, 12.55, 13, 13.45, 13.9], ground: [-46, 50, 21.6],
  edge: '#2a221a', under: '#776a5c', shade: [44, 32, 26], tip: ['#7d6f60', '#a89a87', 0.4, 7], nail: ['#8d8069', '#4c4234', '#2a231b'],
  // 首の ほねの でっぱり: 下がわに 2れつ。頭へ むかって 小さく
  bumps(on) {
    const o = [];
    for (const [t, d] of [[-10, 0], [-54, 0.28]]) {
      for (let i = 0; i < 8; i++) {
        const s = 15.9 + i * 0.6 + d;
        const z = 1 - i * 0.075;
        const [a, b] = [on.body(s - 0.2, t), on.body(s + 0.2, t)];
        o.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 7 * z, 5.6 * z, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, 1.7 * z]);
      }
    }
    return o;
  },
  // ゾウの ような こまかい しわ: 首は よこ、あしは わ
  extra(on) {
    const o = [];
    for (let i = 0; i < 46; i++) {
      const [s, t, l] = [15 + rn(i, 50) * 6.2, -72 + rn(i, 51) * 130, 14 + rn(i, 52) * 26];
      o.push([[0, 0.33, 0.67, 1].map((u) => on.body(s + (rn(i, 53) - 0.5) * 0.2 * u, t + l * u)), 0.2 + rn(i, 54) * 0.2, 0.34]);
    }
    for (const k of ['nf', 'nh']) {
      for (let i = 0; i < 22; i++) {
        const [s, t] = [1.9 + rn(i, 60) * 2.2, -80 + rn(i, 61) * 120];
        o.push([[0, 0.5, 1].map((u) => on[k](s + rn(i, 62 + u * 2) * 0.12, t + u * (20 + rn(i, 65) * 40))), 0.2 + rn(i, 66) * 0.18, 0.32]);
      }
    }
    return o.map(([p, a, w]) => [p, `rgba(34,24,16,${a})`, w]);
  },
  front(ctx, A) { for (const [p, c, w] of A.extra) taper(ctx, p, c, w); },
  rough(d, x, y, k) {
    let h = (noise(x / 1.5, y / 1.3) - 0.5) * 0.3 + (noise(x / 4, y / 3.6) - 0.5) * 0.3 - 0.45 * (1 - ramp(Math.abs(noise(x / 3.4 + 5, y / 2.5 + 9) - 0.5), 0, 0.1)); // さいごは ひびの ような しわ
    if (k === 'body' && d.leg(x, y) < 0.5) {
      const [s, t] = [d.s(x, y), d.a(x, y)];
      const n = ramp(s, 15, 16.4) * (1 - ramp(s, 19.4, 20.4));
      if (n > 0) h += n * 1.5 * (Math.exp(-(((t + 10) / 18) ** 2)) + Math.exp(-(((t + 54) / 16) ** 2)));
    }
    return h;
  },
  skin(d, x, y, r, k) {
    const [s, t, w] = [d.s(x, y), d.a(x, y), d.leg(x, y)];
    const n = noise(x / 9 + 3, y / 7);
    mix(HIDE, DUST, ramp(t + (n - 0.5) * 50 + (r - 0.5) * 10, -20, 70) * (1 - 0.25 * ramp(w, 0.1, 0.9)), TMP);
    mix(TMP, MUD, 0.24 * ramp(noise(x / 9 + 50, y / 7) + (r - 0.5) * 0.1, 0.45, 0.85), TMP);
    // おなかは じめんの 照りかえしで すこし 明るい（かげだけだと 黒い あなに 見えた）
    const fill = 1 + (0.7 - 0.45 * ramp(s, 14, 16)) * (k === 'body' ? 1 - ramp(w, 0, 0.5) : 0) * ramp(-t, -8, 52) * ramp(s, 4, 9) + 0.08 * ramp(w, 0.3, 1) * (1 - ramp(s, 1.5, 2.6));
    return warm(fill, r);
  },
};
export const apatosaurus = {
  group: 'diplo', level: 2, similar: ['diplodocus', 'brachiosaurus', 'argentinosaurus'],
  box: [-116, -105, 99, 25],
  draw(ctx) { paint(ctx, 'apatosaurus', APA); },
};

// ====================== ディプロドクス ======================
// 資料の 数字（カーネギー種の 骨格）: 全長 26m・首 6.5m（ほね 15こ）・しっぽ 13〜14m（ほね 80こ ほど・全長の 5わりあまり）・あたま 0.6m・ももの ほね 1.54m・すね 1.0m・上うで 1.0m・前うで 0.72m・腰の 高さ 4m よわ・重さ 12〜15t。
// 絵の ほねも 同じ 長さ（m）: 首 6.5・しっぽ 13.3・もも 1.54・すね 1.0・上うで 0.98・前うで 0.72・腰の せなか 3.8。どうは 深さ 1.9m・はば 1.6m で アパトサウルスより ひとまわり ほそい。
// しっぽは まよこに のばすと からだが 豆つぶに なる ので、おくへ ながして S字に まげ、指の ように 細い むちの 先を 上へ まわす（むちを ふる しゅんかん）。顔は 1.4倍（ほかは ほんとうの 比）。
// 首は 前へ ひくく のばし、あたまだけ すこし 上げる。せなかの とげは 小さな 三角で 首から しっぽへ 1れつ（化石は 18cm まで。絵では 21cm まで。見つかったのは しっぽの 先の ところで、首まで つづいたかは ふく元）。
// とげは からだより 先に 描いて、ねもとを せなかの 線の 中に うめる（はなれて うかない）
const DIP_LINE = {
  body: '65.6 -25.1,61.1 -21.9,56.6 -19.5,48.5 -17.1,39.5 -17.8,33.2 -20.5,30.5 -21.6,23.3 -25,14.3 -28,8 -29.1,-1 -29.7,-9.1 -29.7,-15.4 -29,-23.5 -27.3,-32.5 -25.5,-38.8 -25.4,-44.2 -26.3,-50.5 -28.1,-56.8 -30.7,-61.3 -32.9,-80.2 -42.8,-87.4 -46.1,-96.9 -49.6,-102.7 -51.2,-108.1 -52.2,-112.6 -52.3,-117.1 -52.1,-126.7 -52.3,-129.9 -51.2,-134 -48,-139.8 -44.7,-140.3 -42.2,-139.7 -41.4,-138.7 -39.8,-133.7 -40.8,-129.1 -41.4,-127.5 -41.7,-118.9 -45.4,-110.8 -44.9,-104.5 -43.2,-98.2 -40.5,-90.1 -36.4,-83.5 -32.5,-75.7 -27.4,-73 -25.8,-60.4 -17.7,-53.2 -13.6,-48 -10.9,-40.6 -7.6,-34.3 -5.4,-24.3 -2.8,-22.7 0.8,-20.2 6.2,-19.2 9.8,-18.3 17,-18.4 17.9,-18.7 19.7,-19 20.6,-18.1 21.5,-16.3 22,-13.6 22,-11.8 21.5,-11 20.6,-11.3 19.7,-11.8 17,-12 14.3,-11.7 6.2,-12.2 -1,-11.8 -2.1,-8.2 -2.6,-2.8 -4.2,4.4 -5.5,8.9 -5.7,9.4 -5.5,9.8 -4.6,11.9 5.3,13.4 8.9,15.6 12.5,17.9 16.1,17.1 18.8,17.9 19.7,20.6 20.1,22.4 20.1,25.6 19.7,26.4 18.8,25.8 17,24.8 15.2,23.1 9.8,21 5.3,20.8 3.5,21.9 -2.8,22.4 -7.3,23.3 -8.2,27.8 -8.1,37.7 -7.4,43.1 -7.8,48.5 -9.3,54.8 -12.1,59.3 -14.8,65.6 -19.6,70.3 -23.9,73.7 -27.8,76.4 -32.1,79.1 -38.9,80.6 -46.4,80.7 -50,80.1 -53.4,78.9 -56.7,77.2 -59.9,75 -62.9,72.6 -65.7,70 -68,67 -69.9,63.4 -71.3,55.7 -73.2,50.4 -74.3,50.3 -74,55.6 -72.8,63.2 -70.7,66.7 -69.2,69.4 -67.4,71.9 -65,74.2 -62.3,76.2 -59.3,77.7 -56.2,78.7 -53.1,79 -50,78.1 -43,75.7 -36.3,74.2 -33.3,71.4 -29.8',
  fh: '8.7 -23,7 -21.9,6 -20.1,3.3 -17.4,2.3 -14.7,0.9 -6.6,-0.1 1.5,0.1 6.9,0.8 10.5,1.7 14.1,0.8 15.9,0.3 17.7,-0.1 18.6,0.5 19.5,2.4 19.9,6.9 19.9,8.2 19.5,9 18.6,8.4 16.8,8.5 8.7,8.2 5.1,8.7 3.3,11.3 -1.2,15.4 -10.2,16.2 -12.9,17 -17.4,17.9 -19.2,18 -20.1,17.5 -21,16.5 -21.9,14.1 -22.8,10.5 -23.3',
  ff: '-21.7 -14.9,-24.4 -13.8,-28.4 -9.4,-29.8 -7.1,-30.3 -4,-29.9 5,-30.4 8.6,-32 14.9,-33 17.6,-33.4 19.9,-33.7 20.3,-32.7 21.2,-30.7 21.5,-27.2 21.2,-25.9 20.3,-26 16.7,-22.8 9.5,-20.2 1.4,-19 -4,-18.5 -7.6,-17.1 -11.2,-17.2 -13,-19 -14.4',
};
const [CREAM, SAND, OCHRE, NET] = ['#e8d29c', '#c4a26c', '#a27f4e', '#5a3f26'].map(hex);
const DIP = {
  cam: { x: -1, y: 1.6, z: 19, f: 240 }, H: 150, hip: [0, 2.95, 0], hipA: 0.86, hipB: 0.68, line: DIP_LINE,
  trunk: [[0.9, 0, 0.92, 0.74], [1.1, -6, 0.98, 0.8], [1, -7, 0.88, 0.72], [0.8, -2, 0.72, 0.58]],
  neck: [...seg([0.9, 1.1, 1.15, 1.15, 1.15, 1.05], [[140, 8], [134, 16], [138, 24], [152, 27], [172, 20], [186, 2]], [0.56, 0.44, 0.36, 0.29, 0.22, 0.165], [0.45, 0.35, 0.29, 0.24, 0.18, 0.13]), [0.2, 188, -16, 0.18, 0.14], [0.28, 188, -20, 0.15, 0.12], [0.26, 188, -20, 0.1, 0.1]],
  tail: seg([0.8, 1, 1.3, 1.5, 1.6, 1.7, 1.8, 1.8, 1.8], [[-28, 0], [-34, -8], [-40, -6], [-40, 8], [-30, 24], [-10, 44], [50, 76], [166, 52], [176, 16]], [0.68, 0.53, 0.4, 0.28, 0.18, 0.11, 0.065, 0.035, 0.012], [0.5, 0.4, 0.3, 0.22, 0.15, 0.1, 0.06, 0.035, 0.012]),
  chest: [[-0.8, -0.1, 0.72, 0.68], [0, -0.16, 0.74, 0.68], [0.5, -0.22, 0.56, 0.52]],
  wide: 0.44, root: 7.5, lift: [[5.4, 1.1, 3.6], [5.6, 1.1, 3]], hindR: [0.6, 0.36], foreR: [0.44, 0.3], hindUp: [0.45, 0.1, 0.26, 0.56, 0.28], foreUp: [0.45, 0.15, 0.3, 0.34, 0.22],
  hind: (a, b, c) => [[0.78, a, 0.5, 0.36], [0.76, a, 0.34, 0.29], [0.55, b, 0.3, 0.27], [0.45, b, 0.24, 0.23], [0.17, c, 0.33, 0.29, 0.5], [0.1, 0, 0.35, 0.31, 0.24]],
  fore: (a, b, c) => [[0.49, a, 0.38, 0.29], [0.49, a, 0.29, 0.25], [0.42, b, 0.24, 0.22], [0.3, b, 0.21, 0.2], [0.24, c, 0.245, 0.235, 0.5], [0.1, 0, 0.26, 0.25, 0.24]],
  gait: { nh: [2, 30, 4], fh: [-20, 6, -24], nf: [16, 4, 2], ff: [-8, -20, -14] },
  at: { hip: 0.5, knee: 2.05, ankle: 3, sh: 0.55, elbow: 1.53, wrist: 2.25, top: [13.3, 16.3] }, size: 0.72, head: [0.42, -12],
  rings: [[1.3, 1.7, 0.18], -0.24], ribs: [14.2, 14.6, 15, 15.4, 15.8], ground: [-38, 32, 20.6],
  edge: '#2e2114', under: '#94744a', shade: [58, 36, 14], tip: ['#8f7148', '#c4a878', -0.4, 7], nail: ['#9a8664', '#5a452c', '#2e2114'],
  // とげ: ねもとは せなかの 中、先は せなかの 線に まっすぐ。高さは ばらばらに（そろえると のこぎりに 見える）
  extra(on) {
    const o = [];
    for (let s = 3.6; s < 23; s += 0.19) {
      const [a, b, c] = [on.body(s - 0.065, 84, 0.95), on.body(s + 0.065, 84, 0.95), on.body(s, 88)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      if ((c[0] - (a[0] + b[0]) / 2) * nx + (c[1] - (a[1] + b[1]) / 2) * ny < 0) [nx, ny] = [-nx, -ny];
      const h = 0.21 * ramp(s, 2.5, 7) * (1 - 0.5 * ramp(s, 17.5, 23)) * (0.65 + 0.7 * rn(s * 9, 3)) * c[2];
      o.push([[a[0], a[1], 1], [c[0] + nx * h, c[1] + ny * h, 1], [b[0], b[1], 1]]);
    }
    return o;
  },
  behind(ctx, A) { for (const p of A.extra) shape(ctx, p, '#8a6a40', '#2e2114', 0.22); },
  rough: (d, x, y) => (noise(x / 1.4, y / 1.3) - 0.5) * 0.26 + (noise(x / 3.4, y / 3) - 0.5) * 0.4,
  skin(d, x, y, r, k) {
    const [s, t] = [d.s(x, y), d.a(x, y)];
    const n = noise(x / 7 + 3, y / 6);
    const v = t + (n - 0.5) * 34 + (r - 0.5) * 10 + 34 * ramp(s, 21.4, 22.6);
    if (v < 6) mix(CREAM, SAND, ramp(v, -46, 6), TMP);
    else mix(SAND, OCHRE, ramp(v, 10, 80), TMP);
    const leg = k === 'body' ? ramp(d.leg(x, y), 0.02, 0.6) : 1;
    mix(TMP, mix(SAND, OCHRE, 0.2 + 0.5 * n, LEG), leg, TMP);
    // あみめ もよう: からだを ななめに まわる 2くみの 線が まじわる。線は ゆらいで ところどころ 切れ、おなかでは 消える
    const p = s / 0.64 + (noise(x / 5, y / 5 + 9) - 0.5) * 0.6;
    const q = t / 45 + (noise(x / 5 + 30, y / 5) - 0.5) * 0.5;
    const net = Math.min(Math.abs(Math.sin(PI * (p + q) * 0.5)), Math.abs(Math.sin(PI * (p - q) * 0.5)));
    mix(TMP, NET, (1 - ramp(net + (r - 0.5) * 0.05, 0.17, 0.36)) * ramp(t, -40, 0) * (0.8 - 0.35 * leg) * (0.6 + 0.4 * n), TMP);
    const fill = 1 + (1.05 - 0.9 * ramp(s, 15.5, 18.5)) * (1 - leg) * ramp(-t, -6, 46) * ramp(s, 6, 11) + 0.25 * (k === 'body' ? leg : 0) * (1 - ramp(s, 1.2, 2.2));
    return warm(fill, r);
  },
};
export const diplodocus = {
  group: 'diplo', level: 2, similar: ['brachiosaurus', 'mamenchisaurus', 'amargasaurus'],
  box: [-142, -76, 83, 24],
  draw(ctx) { paint(ctx, 'diplodocus', DIP); },
};

export const SPECIES = { apatosaurus, diplodocus };
// 3つめの 数は 番号を 出す がわ（1 = 右、-1 = 左）。線が 目と 顔を よこぎらない がわに した
export const MARK_POINTS = {
  apatosaurus: [[-46, -41, 1], [6, -30, 1], [80.4, -29.8, 1]],
  diplodocus: [[77.5, -40, -1], [-80, -38, -1], [0, -31, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
