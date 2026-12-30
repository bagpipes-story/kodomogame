// catalog/dino22.js — きょうりゅうの ずかん画（v0.60.0）: 首の 長い 2種（アパトサウルス・ディプロドクス）を はじめから 描きなおした。
// まえの 絵は 2種とも 同じ 横むきの からだの 色ちがいで、みじかい くいの ような あしに のり、ディプロドクスの とげは せなかから はなれて うかんで いた。かえた ところ:
// - 横むきに ならべると、26m の からだは ひらたく 小さく なり、2種の ちがいも 見えない。そこで ほねの 長さ（m）は 資料の まま、
//   むきだけを 立体で 決めて（walk・limb）、見る 人の 目の ばしょから 見た 形に 直す（seen）。ちぢんで 見える ところ・近くて 大きい ところが しぜんに きまる
// - 目は 24m はなれた 高さ 2m に おく。もっと 近く ひくいと 手前の 肩が 腰より 高く うつり、べつの なかま（ブラキオサウルス）に 見えた
// - アパトサウルスは 太い 首を 高く 上げ、せなかは 腰が いちばん 高い。ディプロドクスは 首を 前へ ひくく のばし、むちの しっぽが 頭より 高く 大きく まわる
// - あしは ひざが 前・足くびが ほそく・ゆびが 前へ（limb の かたむきと 太さ）。おなかの 下に どうの 深さと おなじ くらい あしが 見える
// - まるみも その 立体から はかる（depth）。だから あしの つけね・首の ねもとの かげが からだの むきと 合う。しわ・きんにく・とげ・もようは「つけねから 何m・まわりの 何度」で おく（surface）ので からだに そって まがる
// - 足は 4本 べつべつに 見え、うらは じめんに ぴったり つく（ボールの ような 足うらは おもちゃに 見えた）
// 計算は 1回だけ（おぼえて おく）。つぎからは 同じ 色の うろこを まとめて ぬる だけ

import { PI, ell, shape, lgrad } from '../draw.js';
import { clamp, ramp, mix, hex, noise, place, dense, poly, relief, ink, taper, spike } from '../relief.js';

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
  let len = -(J.tail ?? 0); // せぼねは 腰を 0 に（しっぽが −、首が ＋。しっぽの 長さを かえても もようや しわの 場所が ずれない）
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
          if (P[q] !== NO && (none || Math.abs(P[q] - e) < 8)) { m += P[q]; w++; c = q; }
        }
        if (!w) continue;
        if (none) { H[o] = m / w - g * 0.6; Sm[o] = Sm[c]; An[o] = An[c]; Lg[o] = Lg[c]; } else if (r < 3) H[o] = e * 0.5 + (m / w) * 0.5;
      }
    }
  }
  for (let o = 0; o < N; o++) if (H[o] < -4) H[o] = -4; // 0 で とめると ふちが たいらに なり、かげの がわに 白い 点線が 出た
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
// 数字の 表（APA・DIP）→ からだの むき・せぼね・4本の あし
function bones(m) {
  const { cam, H } = m;
  const f = heading(H);
  const sd = [-f[2], 0, f[0]];
  const nr = sd[2] > 0 ? 1 : -1; // 手前が どちらの わきか
  const hip = { p: m.hip, a: m.hipA, b: m.hipB };
  const T = walk(hip, m.trunk.map(([l, q, a, b]) => [l, H, q, a, b]));
  const sh = T[T.length - 2].p;
  const N = walk(T[T.length - 1], m.neck).slice(1);
  const S = [...walk(hip, m.tail).slice(1).reverse(), ...T, ...N]; // しっぽの 先 → 鼻先
  S.tail = m.tail.reduce((o, q) => o + q[0], 0);
  const chest = m.chest.map(([u, y, a, b]) => ({ p: [sh[0] + f[0] * u, sh[1] + y, sh[2] + f[2] * u], a, b, s: sd }));
  const hind = (k, g) => limb(m.hip, H, k * nr * m.wide, ...m.hindR, m.hind(...g), m.hindUp);
  const fore = (k, g) => limb(sh, H, k * nr * m.wide, ...m.foreR, m.fore(...g), m.foreUp);
  const L = { nh: hind(1, m.gait.nh), fh: hind(-1, m.gait.fh), nf: fore(1, m.gait.nf), ff: fore(-1, m.gait.ff) };
  const hd = (pts) => place(pts, [34, -8], spot(cam, N[6].p), ...m.head); // あたま（40 の 長さで 組む）→ 首の 先
  return { cam, S, chest, L, hd, f, sd, nr };
}
const MADE = new Map();
function animal(key, m) {
  if (MADE.has(key)) return MADE.get(key);
  const { cam, S, chest, L, hd, f, sd, nr } = bones(m);
  const { at } = m;
  const on = { body: surface(cam, S) };
  for (const k in L) on[k] = surface(cam, L[k]);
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
    for (const [g, l, to, w] of k[1] === 'f' ? [[78, 0.3, 95, 0.12]] : k[0] === 'n' ? [[-34, 0.24, -26, 0.17], [-3, 0.27, -4, 0.19], [27, 0.3, 14, 0.2]] : [[-22, 0.24, -12, 0.17], [8, 0.27, 4, 0.19], [40, 0.3, 26, 0.2]]) {
      const [d, t] = [dir(g), dir(to)];
      if (d[2] < -0.25) continue; // むこうがわで 見えない
      const b = go(e.p, d, 0.86 / Math.hypot(Math.cos(g * RAD) / e.a, Math.sin(g * RAD) / e.b));
      const p = [[b, 0.17], [go(b, t, l * 0.6), 0.15], [go(b, t, l), 0.03]].map(([q, y]) => spot(cam, [q[0], y, q[2]]));
      claws[k].push([p.map((q) => q.slice(0, 2)), w * p[0][2] * (m.size + 1) / 2]);
    }
  }
  // じめんの かげ: 4本の 足の うらを ぜんぶ つつむ 大きさ ＋ 足 1本ずつの こい かげ（1まいの ほそい だえんだと、おくの 足が うかんで 見えた）
  const foot = Object.values(L).map((J) => { const e = J[J.length - 1]; const [x, y, z] = spot(cam, [e.p[0], 0, e.p[2]]); return [x, y, e.a * z]; });
  const [xs, ys] = [0, 1].map((i) => foot.map((q) => q[i]));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const shade = [[(x0 + x1) / 2 + 4, (y0 + y1) / 2 + 0.2, (x1 - x0) / 2 + 17, (y1 - y0) / 2 + 2.6, 'rgba(70,58,44,0.15)'], ...foot.map(([x, y, w]) => [x + w * 0.35, y - 0.1, w * 1.55, 1.3, 'rgba(52,42,32,0.24)'])];
  const o = { D, on, hd, bumps, lines, tail, claws, shade, laps: { body: roots(on, at, m.size) }, P: Object.fromEntries(Object.entries(m.line).map(([k, t]) => [k, points(t)])), extra: m.extra(on) };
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
// 顔: 口は 鼻先から 目までの 半分で とまる（ながい 口は にこにこ 笑って 見えた。歯は 前だけの なかま）。n = 鼻先の 場所。鼻の あな、ほねの まゆの 下の 小さい 目
function face(ctx, hd, n) {
  taper(ctx, hd([[n + 0.2, -0.8], [n + 4, -1], [n + 8, -1.1], [n + 12, -1.1], [n + 14.6, -0.8]]), 'rgba(24,17,12,0.8)', 0.36, 0.5);
  shape(ctx, hd([[n + 7, -8.4], [n + 8.4, -9.4], [n + 10.6, -9.5], [n + 9.6, -8.3]]), '#1c130d', null);
  shape(ctx, hd([[24, -13.6], [25.6, -15.6], [28, -15.9], [29.8, -14.2], [28, -12.6], [25.6, -12.4]]), 'rgba(26,18,12,0.85)', null);
  const [[x, y]] = hd([[27, -14.1]]);
  shape(ctx, ell(x, y, 0.58, 0.54, 14), '#7a4a18', '#120b06', 0.12);
  shape(ctx, ell(x, y, 0.3, 0.36, 12), '#0a0604', null);
  shape(ctx, ell(x - 0.2, y - 0.2, 0.13, 0.12, 8), 'rgba(255,255,255,0.95)', null);
  taper(ctx, hd([[22.8, -14.4], [25, -15.9], [28, -16.5], [31, -15.6]]), 'rgba(30,21,15,0.85)', 0.3);
}
function paint(ctx, key, m) {
  const A = animal(key, m);
  // つめの つけねに あまかわを かぶせる（切り口が 見えると、つめだけ あとから はった ように 見えた）
  const nails = (k) => {
    for (const [p, w] of A.claws[k]) {
      spike(ctx, p, w, m.nail, { ew: 0.18 });
      shape(ctx, ell(p[0][0] + w * 0.12, p[0][1] - w * 0.14, w * 0.42, w * 0.56, 16), lgrad(ctx, p[0][0] - w * 0.25, 0, p[0][0] + w * 0.5, 0, [m.toe[k[0] === 'n' ? 0 : 1], `${m.toe[k[0] === 'n' ? 0 : 1]}00`]), null);
    }
  };
  const one = (k, o) => {
    const d = A.D[k];
    const r = relief(key + k, A.P[k], {
      g: 0.95, cell: 0.86, plump: 0.5, deep: 0.9, under: m.under, shade: m.shade, wet: 0.03, grain: 0.05, bumps: A.bumps[k], lines: A.lines[k], laps: A.laps[k] ?? [],
      rough: (x, y) => d.h(x, y) + m.rough(d, x, y, k), skin: (x, y, q) => m.skin(d, x, y, q, k), ...o,
    });
    r(ctx);
    ink(ctx, r.P, m.edge, 0.13, 0.42);
  };
  for (const [x, y, rx, ry, c] of A.shade) shape(ctx, ell(x, y, rx, ry, 28), c, null);
  one('fh', { lit: 0.74 });
  nails('fh');
  one('ff', { lit: 0.78 });
  nails('ff');
  one('body', { lit: 1.2, g: 0.95, cell: 0.84, fine: [[...A.hd([[18, -8]])[0], 25 * m.head[0], 0.4]] });
  whip(ctx, A.tail, m);
  m.front?.(ctx, A);
  face(ctx, A.hd, m.nose);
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
// 絵の ほねも ほぼ 同じ 長さ（m）: 首 5.9・もも 1.78・すね 1.15・上うで 1.15・前うで 0.84・手 0.4・しっぽ 12.6。せなかの 高さは 腰 4.5・肩 4.0、どうは 深さ 2.2m・はば 2.4m、おなかの 下は 2m（どうの 深さの 0.9倍）。1m は 腰で 12.3、肩で 13.3、鼻先で 14 くらいに 見える。
// あたまは 0.6m だと 8 しか なく、顔が 見えない ので 1.7倍（ほかは ほんとうの 比の まま）。
// 首が いちばんの しるし: ねもとの 太さは たて 1.9m・よこ 1.8m で どうと あまり かわらない。下がわに 首の ほねの でっぱりが 2れつ ならぶ（わぎりは ほぼ 三角。ディプロドクスには ない）。
// まえあしは うしろあしより みじかいので、せなかは 肩から 腰へ 上がる。しっぽは 腰の 高さから ふとく はじまり、おくへ ながれて から むちの 先が 上がる（絵の 上で 首の 1.35倍。まよこなら 2倍）。
// 色は ゾウの ような 灰茶に、せなかは すなぼこりで 明るく
const APA_LINE = {
  body: '80.4 -27.3,75.9 -23.3,68.7 -18.4,62.4 -15.7,54.3 -13.5,47.1 -13.2,42.6 -13.9,38.1 -15.7,32.7 -18.5,27.3 -21.9,21 -25.4,12.8 -29.6,6.4 -31.7,1.2 -31.7,-10.4 -30.3,-21.3 -28.5,-25 -27.8,-28.5 -27.5,-32.1 -28.1,-38.1 -30.9,-48.4 -38.1,-55.5 -43.8,-71.7 -57.5,-80.7 -63.6,-86.1 -66.3,-90.6 -67.6,-94.2 -67.8,-99.6 -67.2,-102.3 -66.8,-105 -66.7,-108.6 -65.5,-114.2 -61.5,-117.7 -58.8,-118.6 -57,-118.3 -55.2,-117.2 -53.4,-115.8 -52.7,-113.1 -52.8,-106.8 -54.5,-103.2 -56.4,-100.5 -57.4,-95.1 -56.7,-91.5 -54.6,-88.8 -51.8,-83.4 -45.1,-79.3 -39,-73.7 -30.9,-69.7 -25.5,-62.1 -16.5,-57.2 -12,-51 -7.5,-45.6 -4.5,-42.9 -3.2,-39.3 -0.9,-33 1,-31.5 2.4,-28.6 10.5,-28.8 21.3,-29.9 24.9,-30 25.8,-29.1 26.7,-25.8 26.9,-19.5 26.9,-17.4 25.8,-18 24,-18.5 21.3,-18.3 19.5,-16.5 14.1,-15.6 9.6,-15.5 2.4,-15 1,-6.9 -1.6,-0.6 -2.4,0.1 -2.1,0.7 -1.2,2.5 6,3.7 9.6,6.6 15.2,9.4 18.6,9.9 20.4,9.4 22.2,9 23.1,9.1 24,10.3 24.7,16.5 24.7,21.4 24.7,22.8 23.1,21 19.5,18.9 10.5,17.8 5.1,19.2 -2.1,20.1 -3.3,21 -3.4,30 -2.3,37.2 -1.7,46.2 -2.4,52.5 -4,58.8 -6.3,64.2 -9,70.7 -12.9,74.1 -15.4,80.4 -21.4,85.7 -28.1,88.9 -35.3,91.4 -42.6,94 -49.9,97.3 -59.5,96.5 -59.8,94.2 -54.2,91 -46.7,87.9 -39.7,84.9 -33',
  fh: '-6.4 -19.8,-8.2 -18.9,-9.7 -17.5,-10.4 -15.7,-10.9 -10.3,-11.9 -4,-12.5 4.1,-12 9.5,-11 13.1,-9.3 17.6,-10.2 21.2,-11.1 23,-10.6 23.9,-5.5 24.2,0.2 24.2,1.9 23.9,2.5 23,2.3 22.1,1.1 19.4,1.5 7.7,1.7 6.8,2 5.9,5.4 -0.4,9 -8.5,9.7 -11.2,9.6 -13,9.2 -15.7,10.3 -17.5,10 -18.4,7.1 -19.2,-1.9 -20.4',
  ff: '-32 -15.3,-34.3 -13.7,-39.5 -8.3,-41.4 -4.7,-41.5 -1.1,-41.2 1.6,-41 7,-41.6 10.6,-43.7 16.9,-45.5 23.1,-46.1 24.1,-45.4 25.9,-35.1 25.9,-34 25,-33.9 24.1,-34.5 22.3,-34.2 20.5,-30.5 15.1,-28.8 11.5,-26.6 4.3,-24.3 -5.6,-22 -10.1,-21.5 -11.9,-22.1 -13.7,-24.3 -15.5,-27.5 -16.2,-30.2 -15.9',
};
const [DUST, HIDE, MUD] = ['#bdb09c', '#8a7c6c', '#6e6154'].map(hex);
const APA = {
  cam: { x: -0.4, y: 2, z: 24, f: 296 }, H: 147, hip: [0, 3.4, 0], hipA: 1.16, hipB: 1.02, line: APA_LINE,
  trunk: [[1, -6, 1.12, 1.14], [1.1, -8, 1.08, 1.22], [1, -7, 1.03, 1.1], [0.9, 12, 0.98, 0.95]],
  neck: [...seg([0.95, 1, 1, 1, 1, 0.95], [[150, 30], [156, 41], [164, 47], [176, 47], [188, 35], [192, 4]], [0.95, 0.83, 0.69, 0.55, 0.41, 0.3], [0.88, 0.77, 0.64, 0.5, 0.37, 0.26]), [0.24, 188, -20, 0.25, 0.21], [0.35, 188, -24, 0.22, 0.18], [0.34, 188, -24, 0.17, 0.16]],
  tail: seg([0.9, 1.1, 1.3, 1.5, 1.6, 1.6, 1.6, 1.5, 1.6], [[-34, -5], [-38, -11], [-42, -12], [-42, -5], [-34, 8], [-8, 25], [36, 41], [68, 53], [70, 56]], [0.98, 0.82, 0.65, 0.49, 0.35, 0.23, 0.145, 0.085, 0.035], [0.76, 0.62, 0.49, 0.37, 0.27, 0.19, 0.13, 0.08, 0.035]),
  chest: [[-0.9, -0.1, 0.96, 1.06], [0, -0.14, 0.98, 1.04], [0.62, -0.18, 0.82, 0.8]],
  wide: 0.66, root: 11, lift: [[6, 1.4, 4.4], [4.6, 1.5, 3.7]], hindR: [0.84, 0.5], foreR: [0.6, 0.42], hindUp: [0.2, 0.05, 0.45, 0.72, 0.4], foreUp: [0.6, 0.2, 0.5, 0.5, 0.36],
  hind: (a, b, c) => [[0.9, a, 0.7, 0.5], [0.88, a, 0.5, 0.42], [0.45, b, 0.44, 0.38], [0.5, b, 0.31, 0.31], [0.2, b, 0.29, 0.29], [0.22, c, 0.4, 0.36, 0.5], [0.12, 0, 0.45, 0.41, 0.24]],
  fore: (a, b, c) => [[0.58, a, 0.5, 0.42], [0.57, a, 0.4, 0.36], [0.4, b, 0.34, 0.32], [0.44, b, 0.27, 0.27], [0.28, c, 0.28, 0.28, 0.5], [0.12, 0, 0.33, 0.32, 0.24]],
  gait: { nh: [2, 30, -8], fh: [-20, 10, -20], nf: [12, -11, 2], ff: [-8, -29, -10] },
  at: { hip: 0.65, knee: 2.45, ankle: 3.5, sh: 0.8, elbow: 1.98, wrist: 2.8, top: [0, 3.1] }, size: 0.92, nose: -1.8, head: [0.36, -18],
  rings: [[1.75, 2, 0.21], -0.24], ribs: [1.1, 1.55, 2, 2.45, 2.9],
  edge: '#2a221a', under: '#776a5c', shade: [44, 32, 26], tip: ['#7d6f60', '#a89a87', 0.4, 7], nail: ['#a3957c', '#5c5040', '#2a231b'], toe: ['#83766a', '#564a40'],
  // 首の ほねの でっぱり: 下がわに 2れつ。頭へ むかって 小さく
  bumps(on) {
    const o = [];
    for (const [t, d] of [[-10, 0], [-54, 0.28]]) {
      for (let i = 0; i < 8; i++) {
        const s = 4.9 + i * 0.6 + d;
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
      const [s, t, l] = [4 + rn(i, 50) * 6.2, -72 + rn(i, 51) * 130, 14 + rn(i, 52) * 26];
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
      const n = ramp(s, 4, 5.4) * (1 - ramp(s, 8.4, 9.4));
      if (n > 0) h += n * 1.5 * (Math.exp(-(((t + 10) / 18) ** 2)) + Math.exp(-(((t + 54) / 16) ** 2)));
    }
    return h;
  },
  skin(d, x, y, r, k) {
    const [s, t, w] = [d.s(x, y), d.a(x, y), d.leg(x, y)];
    const n = noise(x / 9 + 3, y / 7);
    mix(HIDE, DUST, ramp(t + (n - 0.5) * 50 + (r - 0.5) * 10, -20, 70) * (1 - 0.25 * ramp(w, 0.1, 0.9)), TMP);
    // せなかから 首へ、はばも こさも ばらばらな うすい こい帯（どこも 同じ 灰色だと 石の 置物に 見えた）
    if (k === 'body') mix(TMP, MUD, 0.5 * ramp(noise(s * 1.25 + (n - 0.5) * 1.4 + 40, t / 70), 0.5, 0.78) * ramp(t, -30, 25) * (1 - 0.7 * ramp(w, 0.1, 0.6)), TMP);
    mix(TMP, MUD, 0.24 * ramp(noise(x / 9 + 50, y / 7) + (r - 0.5) * 0.1, 0.45, 0.85), TMP);
    // おなかは じめんの 照りかえしで すこし 明るい（かげだけだと 黒い あなに 見えた）
    const fill = 1 + (0.7 - 0.45 * ramp(s, 3, 5)) * (k === 'body' ? 1 - ramp(w, 0, 0.14) : 0) * ramp(-t, -8, 52) * ramp(s, -7, -2) + 0.08 * ramp(w, 0.3, 1) * (1 - ramp(s, 1.5, 2.6));
    return warm(fill, r);
  },
};
export const apatosaurus = {
  group: 'diplo', level: 2, similar: ['diplodocus', 'brachiosaurus', 'argentinosaurus'],
  box: [-119, -69, 97, 30],
  draw(ctx) { paint(ctx, 'apatosaurus', APA); },
};

// ====================== ディプロドクス ======================
// 資料の 数字（カーネギー種の 骨格）: 全長 26m・首 6.5m（ほね 15こ）・しっぽ 13〜14m（ほね 80こ ほど・全長の 5わりあまり）・あたま 0.6m・ももの ほね 1.54m・すね 1.0m・上うで 1.0m・前うで 0.72m・腰の 高さ 4m よわ・重さ 12〜15t。
// 絵の ほねも 同じ 長さ（m）: 首 6.5・もも 1.54・すね 1.03・上うで 0.98・前うで 0.72・腰の せなか 3.9。どうは 深さ 1.75m・はば 1.6m で アパトサウルスより ひとまわり ほそく、おなかの 下は 2m よわ（どうの 深さの 1.1倍）。しっぽは 14.4m で、絵の 上でも 首の 1.65倍。
// しっぽは まよこに のばすと からだが 豆つぶに なる ので、おくへ ながして から 大きな 輪に まわし、指の ように 細い むちの 先を せなかの 上へ もどす（むちを ふる しゅんかん）。顔は 1.8倍（ほかは ほんとうの 比）。
// 顔は 鼻先が 四角く、目から 前が ながい（ウマの ような 形の ほね。歯は 前だけ なので 口は みじかい）。首は 前へ ひくく のばし、あたまだけ すこし 上げる
// せなかの とげは 小さな 三角の 1れつ（化石は 18cm まで。絵では 25cm まで。見つかったのは しっぽの 先の ところで、せなかや 首まで つづいたかは ふく元 なので、首では ほとんど 見えない 大きさに する）
const DIP_LINE = {
  body: '77.4 -38.3,76.6 -34.7,74.8 -30.2,72.9 -27.5,69.3 -23.9,65.4 -21.1,60.9 -18.5,56.4 -16.9,48.3 -15.3,42.9 -15.3,33.9 -16.6,24.9 -19.6,15.9 -22.8,8 -25.2,4.2 -26,-0.4 -26.1,-9.9 -25.5,-20.5 -24.4,-28.2 -23,-35.4 -21.6,-40.8 -21.3,-45.3 -21.9,-50.7 -23.3,-60.6 -27.8,-76.8 -36.7,-83.1 -39.7,-93 -43.3,-100.2 -45,-105.6 -45.3,-112.8 -44.8,-115.5 -45.2,-118.2 -45.3,-121.8 -44.4,-127.2 -41.5,-129.9 -40.2,-132.4 -38.3,-133.1 -37.4,-133.1 -35.6,-131.7 -33.2,-127.2 -33.1,-120 -34.4,-114.7 -37.4,-113.7 -38.2,-111.9 -38.6,-106.5 -38.5,-102.9 -38,-98.4 -36.9,-92.1 -34.4,-83.1 -29.8,-78.6 -27,-72.5 -23,-60.6 -15.2,-52.5 -10.7,-48 -8.5,-38.1 -4.4,-30.7 -2.3,-30 -1.7,-29.4 -0.5,-28.2 3.1,-26.2 7.6,-25.8 10.3,-26.2 17.5,-26.9 20.2,-27.3 21.1,-27.3 22,-26 22.9,-18.4 22.9,-17.1 22,-17.2 21.1,-17.9 19.3,-18 16.6,-16.5 12.1,-15.7 7.6,-16 0.4,-15.6 -0.9,-12.9 -1.7,-8.4 -3,-3 -3.6,-0.3 -3.5,0.7 -2.3,2.6 5.8,3.9 9.4,6 13.2,8.3 15.7,8.7 16.6,8.5 18.4,8 20.2,8.9 21.1,18.3 21.1,19.1 19.3,17.5 16.6,15.3 9.4,14.1 4,15.5 -4.1,16.8 -5.4,19.5 -5.6,30.3 -5.2,34.8 -5.1,44.7 -5.9,51 -7.1,58.2 -9.7,64.8 -13.1,71.7 -18.5,76.5 -23.9,79.1 -28.4,80.4 -32.9,80.8 -41,80.3 -44.9,78.8 -49.5,76.9 -52.7,74.5 -55.6,71.8 -58.3,68.9 -60.6,65.8 -62.4,62.5 -63.7,55.4 -65.1,48.5 -66.5,40.8 -68.4,32.8 -70.5,32.7 -70,37.9 -68.4,45.4 -66.1,52.5 -64.2,59.5 -62.7,62.8 -61.8,65.7 -60.4,68.3 -58.4,71 -56.1,73.3 -53.4,75.3 -50.5,76.6 -47.6,77.5 -43.2',
  fh: '-1 -19.3,-4.6 -16.6,-6.1 -15,-6.8 -13.2,-7.4 -7.8,-8.9 1.2,-8.9 6.6,-7.9 11.1,-6.4 14.7,-6.8 16.5,-7.1 18.3,-7.8 20.1,-6.8 21,2.2 21,3.1 19.2,2.1 17.4,1.7 7.5,2.6 4.2,7.4 -4.2,9.3 -8.7,10 -12.3,11 -15,11 -16.8,9.3 -18.6,6.2 -19.8,2.6 -20.2',
  ff: '-29.5 -10.3,-33.1 -6.9,-35.5 -2.6,-35.6 8.2,-39.2 18.1,-39.7 19.9,-40.2 20.8,-40.2 21.7,-38.5 22.5,-33.1 22.5,-31.8 22.5,-30.3 21.7,-30.1 20.8,-30.7 18.1,-28.7 15.4,-26.1 10.9,-24 5.5,-22.2 -0.8,-21.4 -4.4,-20.6 -7.1,-21.1 -8.9,-22.3 -10,-25 -11,-26.8 -11.1',
};
const [CREAM, SAND, OCHRE, NET] = ['#e8d29c', '#c4a26c', '#a27f4e', '#5a3f26'].map(hex);
const DIP = {
  cam: { x: -0.4, y: 1.8, z: 24, f: 285 }, H: 148, hip: [0, 3.04, 0], hipA: 0.9, hipB: 0.72, line: DIP_LINE,
  trunk: [[0.9, -2, 0.9, 0.78], [1.1, -6, 0.9, 0.82], [0.9, -7, 0.84, 0.74], [0.8, 0, 0.67, 0.56]],
  neck: [...seg([0.9, 1.1, 1.15, 1.15, 1.15, 1.05], [[138, 8], [130, 15], [132, 23], [146, 27], [168, 20], [186, 2]], [0.51, 0.405, 0.34, 0.285, 0.23, 0.18], [0.43, 0.35, 0.29, 0.24, 0.18, 0.14]), [0.25, 188, -16, 0.19, 0.15], [0.4, 188, -18, 0.17, 0.14], [0.36, 188, -18, 0.135, 0.13]],
  tail: seg([0.8, 1, 1.3, 1.5, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6], [[-30, -1], [-30, -6], [-27, -7], [-18, 2], [-8, 21], [0, 47], [90, 82], [176, 48], [176, 14], [174, 14]], [0.76, 0.62, 0.48, 0.36, 0.26, 0.18, 0.12, 0.08, 0.052, 0.022], [0.57, 0.46, 0.36, 0.27, 0.2, 0.15, 0.105, 0.072, 0.05, 0.022]),
  chest: [[-0.8, -0.05, 0.7, 0.7], [0, -0.08, 0.72, 0.68], [0.45, -0.1, 0.56, 0.52]],
  wide: 0.46, root: 7, lift: [[5, 1.1, 3.6], [3.8, 1.1, 3]], hindR: [0.66, 0.38], foreR: [0.46, 0.3], hindUp: [0.45, 0.1, 0.26, 0.6, 0.3], foreUp: [0.45, 0.15, 0.3, 0.36, 0.22],
  hind: (a, b, c) => [[0.78, a, 0.52, 0.36], [0.76, a, 0.36, 0.3], [0.4, b, 0.31, 0.27], [0.45, b, 0.215, 0.21], [0.18, b, 0.2, 0.2], [0.2, c, 0.29, 0.26, 0.5], [0.1, 0, 0.335, 0.3, 0.24]],
  fore: (a, b, c) => [[0.49, a, 0.38, 0.29], [0.49, a, 0.29, 0.25], [0.34, b, 0.25, 0.22], [0.38, b, 0.19, 0.185], [0.26, c, 0.2, 0.2, 0.5], [0.1, 0, 0.245, 0.24, 0.24]],
  gait: { nh: [2, 32, -8], fh: [-22, 12, -22], nf: [14, -12, 2], ff: [-10, -31, -10] },
  at: { hip: 0.5, knee: 2.05, ankle: 3, sh: 0.55, elbow: 1.53, wrist: 2.25, top: [0, 2.9] }, size: 0.72, nose: -4.6, head: [0.4, -12],
  rings: [[1.3, 1.7, 0.18], -0.24], ribs: [0.9, 1.3, 1.7, 2.1, 2.5],
  edge: '#2e2114', under: '#94744a', shade: [58, 36, 14], tip: ['#8f7148', '#c4a878', -0.4, 7], nail: ['#a8946e', '#614c30', '#2e2114'], toe: ['#8f6d42', '#5c4426'],
  // とげ: いちばん 大きいのは 腰と しっぽの はじめ、首の 前の ほうは いぼ くらい。高さ・あいだ・かたむきを ばらばらに し、ところどころ ぬく（そろえると のこぎりに 見えた）
  extra(on) {
    const o = [];
    for (let s = -10.4, i = 0; s < 8.4; s += 0.24 * (0.72 + 0.6 * rn(i, 5)), i++) {
      if (rn(i, 9) < 0.27) continue;
      const h = (0.04 + 0.16 * ramp(s, 3.4, -0.6)) * ramp(s, -10.6, -4) * ramp(s, 8.6, 5.4) * (0.62 + 0.76 * rn(i, 3));
      if (h < 0.018) continue;
      const w = 0.035 + h * 0.3;
      const [a, b, c, d] = [on.body(s - w, 82, 0.93), on.body(s + w, 82, 0.93), on.body(s, 88), on.body(s - 0.2, 88)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      if ((c[0] - (a[0] + b[0]) / 2) * nx + (c[1] - (a[1] + b[1]) / 2) * ny < 0) [nx, ny] = [-nx, -ny];
      const e = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1;
      const lean = 0.25 + 0.4 * rn(i, 7);
      const z = h * c[2];
      o.push([a, [c[0] + (nx + ((d[0] - c[0]) / e) * lean) * z, c[1] + (ny + ((d[1] - c[1]) / e) * lean) * z], b]);
    }
    return o;
  },
  // からだの あとに 描き、ねもとを ひふの 色へ とかす（せなかの 線の 上に のせると はりつけた 三角に 見えた）
  front(ctx, A) {
    for (const [a, p, b] of A.extra) {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.beginPath();
      poly(ctx, [a, p, b]);
      ctx.fillStyle = lgrad(ctx, ...m, ...p, ['#c4a26c00', '#bb9660', '#a78350', '#896539', '#644527']);
      ctx.fill();
      const u = (q) => [q[0] + (p[0] - q[0]) * 0.3, q[1] + (p[1] - q[1]) * 0.3];
      taper(ctx, [u(a), p], 'rgba(52,36,20,0.8)', 0.24, 0.5);
      taper(ctx, [p, u(b)], 'rgba(52,36,20,0.55)', 0.18, 0.5);
    }
  },
  rough: (d, x, y) => (noise(x / 1.4, y / 1.3) - 0.5) * 0.26 + (noise(x / 3.4, y / 3) - 0.5) * 0.4,
  skin(d, x, y, r, k) {
    const [s, t] = [d.s(x, y), d.a(x, y)];
    const n = noise(x / 7 + 3, y / 6);
    const v = t + (n - 0.5) * 34 + (r - 0.5) * 10 + 34 * ramp(s, 8.1, 9.3);
    if (v < 6) mix(CREAM, SAND, ramp(v, -46, 6), TMP);
    else mix(SAND, OCHRE, ramp(v, 10, 80), TMP);
    const leg = k === 'body' ? ramp(d.leg(x, y), 0.02, 0.6) : 1;
    mix(TMP, mix(SAND, OCHRE, 0.2 + 0.5 * n, LEG), leg, TMP);
    // あみめ もよう: からだを ななめに まわる 2くみの 線が まじわる。線は ゆらいで ところどころ 切れ、おなかでは 消える
    const p = s / 0.64 + (noise(x / 5, y / 5 + 9) - 0.5) * 0.6;
    const q = t / 45 + (noise(x / 5 + 30, y / 5) - 0.5) * 0.5;
    const net = Math.min(Math.abs(Math.sin(PI * (p + q) * 0.5)), Math.abs(Math.sin(PI * (p - q) * 0.5)));
    mix(TMP, NET, (1 - ramp(net + (r - 0.5) * 0.2, 0.1, 0.46)) * ramp(t, -40, 0) * (0.86 - 0.35 * leg) * (0.6 + 0.4 * n), TMP);
    const fill = 1 + (1.05 - 0.9 * ramp(s, 2.2, 5.2)) * (1 - ramp(d.leg(x, y), 0, 0.14)) * (k === 'body' ? 1 : 0) * ramp(-t, -6, 46) * ramp(s, -7.3, -2.3) + 0.25 * (k === 'body' ? leg : 0) * (1 - ramp(s, 1.2, 2.2));
    return warm(fill, r);
  },
};
export const diplodocus = {
  group: 'diplo', level: 2, similar: ['brachiosaurus', 'mamenchisaurus', 'amargasaurus'],
  box: [-134, -70, 82, 26],
  draw(ctx) { paint(ctx, 'diplodocus', DIP); },
};

export const SPECIES = { apatosaurus, diplodocus };
// 3つめの 数は 番号を 出す がわ（1 = 右、-1 = 左）。線が 目と 顔を よこぎらない がわに した
export const MARK_POINTS = {
  apatosaurus: [[-54, -25, -1], [-12, -9, -1], [89.4, -40, 1]],
  diplodocus: [[78.6, -42, 1], [-60, -21, -1], [9, -26.6, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
