// catalog/herp14.js — はちゅうるい・りょうせいるいの ずかん画（v0.55.0 で 足した トカゲ・ヤモリ 5種）。きまりは catalog/herp.js の 先頭。
// 5種とも 写真で あたま・どう・しっぽの 長さ、どうの 高さ、あしの 太さを はかり、その 比から 形を 決めた（はかった 数は 種類ごとの 先頭に 書く）。
// 文の 資料だけで 描くと 体つきが 本物から はなれた（v0.54.2 で わかった こと）。
// すがたは 5種とも ちがえた: まつかさ（ななめ上から・しっぽを 手前へ まげる）／石の 上で むねを おこす／竹を のぼる せなか／あるく 大きな からだ／ひくい つつの どう。
//
// 組み方: からだを「芯の 線 ＋ 場所ごとの はば・高さ」の まるい つつ（tube）として きめ、カメラの 高さ（elev）で 平らな 絵に うつす。
// うろこ・しま・てんは つつの 上の 場所（s = はなさき 0 〜 しっぽの 先 1、角度 = てまえの わき 0・せなか 90・おなか -90）で おくので、
// まがった からだでも もようが 面に そい、ふちに ちかいほど ひとりでに ほそく つぶれる（平らな 絵に シールを はった ように ならない）。

import {
  PI, ell, shape, stroke, disc, oval, within, vgrad, lgrad, seeded, blob, resample,
} from '../draw.js';
import { claw } from './dino.js';

// ---------- 道具 ----------
const D = PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// 形の 計算は 1回だけ して おぼえて おく（ずかんの 小さい 絵を 何まい 描いても 1回）
const store = new Map();
function memo(key, make) {
  if (!store.has(key)) store.set(key, make());
  return store.get(key);
}

// 色を まぜる（#rrggbb どうし）。もどり値も #rrggbb なので 何回でも まぜられる
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
function mix(a, b, t) {
  const [p, q] = [rgb(a), rgb(b)];
  return hex(p.map((v, i) => lerp(v, q[i], clamp(t))));
}
// 光の 強さ l（0 = かげ、0.5 = そのまま、1 = 光）で 色を かえる。かげは 黒では なく すこし あたたかい 色へ
const lit = (c, l, hi = '#fff3dc', lo = '#0e0a08') => (l < 0.5 ? mix(lo, c, 0.34 + l * 1.32) : mix(c, hi, (l - 0.5) * 0.62));

// [[場所, 値], …] を なめらかに つなぐ（表の 点を こえて ふくらまない つなぎ方。ふつうの 曲線だと、ほそい くびや まるい はなさきで へんな くびれが 出た）
function curve(tab) {
  const n = tab.length;
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((tab[i + 1][1] - tab[i][1]) / (tab[i + 1][0] - tab[i][0]));
  const m = tab.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  return (x) => {
    if (x <= tab[0][0]) return tab[0][1];
    if (x >= tab[n - 1][0]) return tab[n - 1][1];
    let i = 0;
    while (x > tab[i + 1][0]) i++;
    const h = tab[i + 1][0] - tab[i][0];
    const t = (x - tab[i][0]) / h;
    const u = 1 - t;
    return tab[i][1] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + tab[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}

// まるい つつの からだ。path = 芯の 点 [右, 手前, 高さ]（はなさき → しっぽ）、w = はばの 半分、hu・hd = 芯から 上・下の 高さ（どれも [[s, 値], …]）、
// elev = カメラの 高さ（度。0 = まよこ、90 = まうえ）、lift = おなかと じめんの すきま（path の 高さを 書かない とき、おなかの 高さから 芯の 高さを きめる）。
// arc = 場所 s が はなさきから 何の 長さの ところか [[s, 長さ], …]（さいごは しぜんに ぜんちょう。しっぽや どうだけ のばしても、かおの 部品の 場所が ずれない）。
// もどり値: at(s, 角度, 外への のび) = 絵の 上の 点、face = こちらを 向いて いる 度合い（0 より 小さい = 見えない）、light = 光（0〜1）、outline = りんかく
function tube({ path, w, hu, hd = hu, lift = null, arc = null, elev = 30, n = 110, sun = [-0.42, 0.55, 0.72] }) {
  const [fw, fu, fd] = [curve(w), curve(hu), curve(hd)];
  const fl = lift ? curve(lift) : null;
  const se = Math.sin(elev * D);
  const ce = Math.cos(elev * D);
  // 芯を 長さで 等分（たての 高さも いっしょに なめらかに）
  const flat = resample(path.map((p) => [p[0], p[1]]), 400);
  const zs = resample(path.map((p) => [p[0], p[2] ?? 0]), 400);
  const raw = flat.map((p, i) => [p[0], p[1], zs[i][1]]);
  const len = [0];
  for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]));
  const L = len[len.length - 1];
  const way = arc ? curve([...arc, [1, L]]) : (s) => s * L;
  const pos = (s) => {
    const a = way(clamp(s));
    let lo = 0;
    let hi = len.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (len[m] <= a) lo = m;
      else hi = m;
    }
    const t = (a - len[lo]) / (len[hi] - len[lo] || 1);
    const p = [0, 1, 2].map((k) => lerp(raw[lo][k], raw[hi][k], t));
    if (fl) p[2] += fl(s) + fd(s);
    return p;
  };
  // その 場所の むき: T = しっぽへ、N = てまえの わきへ、U = せなかへ
  const M = 240;
  const frames = [];
  for (let i = 0; i <= M; i++) {
    const a = pos((i - 1.5) / M);
    const b = pos((i + 1.5) / M);
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...t) || 1;
    const T = t.map((v) => v / l);
    const q = Math.hypot(T[0], T[1]) || 1;
    const N = [-T[1] / q, T[0] / q, 0];
    const U = [-T[0] * T[2] / q, -T[1] * T[2] / q, q];
    frames.push({ p: pos(i / M), N, U });
  }
  const frame = (s) => {
    const x = clamp(s) * M;
    const i = Math.min(M - 1, Math.floor(x));
    const t = x - i;
    const [a, b] = [frames[i], frames[i + 1]];
    const m = (k) => [0, 1, 2].map((j) => lerp(a[k][j], b[k][j], t));
    return { p: m('p'), N: m('N'), U: m('U') };
  };
  const pj = (x, z, y) => [x, z * se - y * ce];
  const at3 = (s, deg, k = 1) => {
    const { p, N, U } = frame(s);
    const c = Math.cos(deg * D) * fw(s) * k;
    const u = Math.sin(deg * D);
    const v = u * (u > 0 ? fu(s) : fd(s)) * k;
    return [0, 1, 2].map((j) => p[j] + N[j] * c + U[j] * v);
  };
  const at = (s, deg, k = 1) => pj(...at3(s, deg, k));
  const normal = (s, deg) => {
    const { N, U } = frame(s);
    const u = Math.sin(deg * D);
    const c = Math.cos(deg * D) / Math.max(0.3, fw(s));
    const v = u / Math.max(0.3, u > 0 ? fu(s) : fd(s));
    const r = [0, 1, 2].map((j) => N[j] * c + U[j] * v);
    const l = Math.hypot(...r) || 1;
    return r.map((q) => q / l);
  };
  const face = (s, deg) => {
    const q = normal(s, deg);
    return q[1] * ce + q[2] * se;
  };
  const sl = Math.hypot(...sun);
  const light = (s, deg) => {
    const q = normal(s, deg);
    return clamp(0.42 + (0.6 * (q[0] * sun[0] + q[2] * sun[1] + q[1] * sun[2])) / sl);
  };
  // りんかく: 場所ごとに、芯に 直角な むきで いちばん 外の 点（上と 下）。その ときの 角度も のこす（かげを ふちに そって 入れる ため）
  const up = [];
  const dn = [];
  const rim = [];
  const ss = []; // はなさきと しっぽの 先は まるみが きついので、点を こまかく とる
  for (let i = 0; i <= n; i++) {
    const s = i / n - (Math.sin((2 * PI * i) / n) / (2 * PI)) * 0.86;
    ss.push(s);
    const a = pj(...frame(Math.max(0, s - 0.01)).p);
    const b = pj(...frame(Math.min(1, s + 0.01)).p);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / l;
    const ny = -(b[0] - a[0]) / l;
    let hi = -1e9;
    let lo = 1e9;
    let hp;
    let lp;
    let ha;
    let la;
    for (let g = 0; g < 72; g++) {
      const q = at(s, g * 5);
      const v = q[0] * nx + q[1] * ny;
      if (v > hi) [hi, hp, ha] = [v, q, g * 5];
      if (v < lo) [lo, lp, la] = [v, q, g * 5];
    }
    up.push(hp);
    dn.push(lp);
    rim.push([ha, la > 180 ? la - 360 : la]);
  }
  // うろこの ならびも 1回だけ 計算して おぼえる（key = その からだの 中での なまえ）
  const kept = new Map();
  const keep = (key, make) => {
    if (!kept.has(key)) kept.set(key, make());
    return kept.get(key);
  };
  return { keep, at, at3, pj, frame, face, light, outline: [...up, ...dn.reverse()], up, dn: dn.reverse(), rim, ss, L: arc ? arc[1][1] / arc[1][0] : L, w: fw, hu: fu, hd: fd, pos };
}

// つつの 上の 帯（s0〜s1、角度 a0〜a1）を 1つの 形に
function patch(T, s0, s1, a0, a1, m = 24) {
  const p = [];
  for (let i = 0; i <= m; i++) p.push(T.at(lerp(s0, s1, i / m), a0));
  for (let i = m; i >= 0; i--) p.push(T.at(lerp(s0, s1, i / m), a1));
  return p;
}
// つつの 上の 線。pts = [[s, 角度], …]
const on = (T, pts, k = 1) => pts.map(([s, a]) => T.at(s, a, k));

// まるみ: りんかくの 下の ふちから 上へ、うすい かげを 17だん かさねる（だんが 見えない こまかさ）。上の 光も おなじ やりかた
function roundness(ctx, T, { dark = 0.5, light = 0.22, top = 70, wide = 26, s0 = 0, s1 = 1, tint = '14,10,8', sheen = '255,246,224', from = 40, m = 24 } = {}) {
  const n = T.up.length - 1;
  const steps = 17;
  const edge = (f0) => {
    // りんかくの 下の ふち（rim[1]）から せなかの ほうへ f0 だけ のぼった 線
    const q = [];
    for (let i = 0; i <= n; i += 2) {
      if (T.ss[i] < s0 || T.ss[i] > s1) continue;
      q.push(T.at(T.ss[i], lerp(T.rim[i][1], from, f0)));
    }
    return q;
  };
  const base = T.dn.filter((_, i) => i % 2 === 0 && T.ss[i] >= s0 && T.ss[i] <= s1);
  ctx.fillStyle = `rgba(${tint},${dark / steps})`;
  for (let k = 0; k < steps; k++) {
    const q = edge(((k + 1) / steps) ** 1.15);
    ctx.beginPath();
    [...q, ...base.slice().reverse()].forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = `rgba(${sheen},${light / steps})`;
  for (let k = 0; k < steps; k++) {
    const h = wide * (1 - k / steps);
    ctx.beginPath();
    patch(T, s0, s1, top - h, top + h, m).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fill();
  }
}

// じめんの かげ: からだの まうえからの 形を すこし 小さく して、うすく 5まい かさねる（ひろい だえんだと 影絵で 体と くっついた）
function softShadow(ctx, T, s0, s1, grow = 1, alpha = 0.05) {
  for (let k = 0; k < 5; k++) {
    const f = grow * (0.55 + k * 0.13);
    const a = [];
    const b = [];
    for (let i = 0; i <= 26; i++) {
      const s = lerp(s0, s1, i / 26);
      const { p, N } = T.frame(s);
      const e = Math.sin((i / 26) * PI) ** 0.4;
      const w = T.w(s) * f * e;
      a.push(T.pj(p[0] + N[0] * w, p[1] + N[1] * w, 0));
      b.unshift(T.pj(p[0] - N[0] * w * 0.5, p[1] - N[1] * w * 0.5, 0));
    }
    shape(ctx, [...a, ...b], `rgba(60,44,30,${alpha})`, null);
  }
}

// ---------- あし ----------
// J = 関節 [右, 手前, 高さ, 太さの 半径]（かた・こし → ひじ・ひざ → 手くび・足くび → ゆびの つけね）、
// toes = ゆび [[向き(度。じめんの 上で 180 = 左・90 = 手前), 長さ], …]、tw = ゆびの 半分の はば、ground = ゆびの 先が つく 高さ（石の 上 など）。
// もどり値の outline は ゆびの 先まで ひとつづき。root は つけねの 点（ここから r の 中は ふちを 引かず、はだに とけこませる）
function legShape(T, J, toes, { tw = 0.9, k = 2.4, step = 0.5, arch = 0.5, tip = 0.62, ground = 0 } = {}) {
  const q = J.map(([x, z, y, r]) => [...T.pj(x, z, y), r]);
  const parts = [];
  for (let i = 0; i < q.length - 1; i++) parts.push({ c: [q[i][0], q[i][1], q[i][2], q[i + 1][0], q[i + 1][1], q[i + 1][2]], k });
  const [bx, bz, by, br] = J[J.length - 1];
  const lines = toes.map(([deg, len, up = 0]) => {
    const c = Math.cos(deg * D);
    const s = Math.sin(deg * D);
    // ゆびの つけねは 足の はばに ならべ、まんなかを すこし うかせる（ゆびの 節の まがり）
    const a = [bx + c * br * 0.5, bz + s * br * 0.75, by];
    const m = [a[0] + c * len * 0.5, a[1] + s * len * 0.5, lerp(by, ground + tw * tip, 0.42) + arch * tw * 1.6 + up * 0.5];
    const e = [a[0] + c * len, a[1] + s * len, ground + tw * tip + up];
    return [T.pj(...a), T.pj(...m), T.pj(...e)];
  });
  for (const [a, m, e] of lines) {
    parts.push({ c: [a[0], a[1], tw * 1.15, m[0], m[1], tw], k: 0.6 }, { c: [m[0], m[1], tw, e[0], e[1], tw * tip], k: 0.3 });
  }
  // low = ひじ・ひざから 先（つけねの すきとおりに まきこまない ところ）
  return { outline: blob(parts, { step, k, tol: 0.05 }), low: blob(parts.slice(1), { step, k, tol: 0.05 }), q, lines, tw, tip };
}

// 絵の 上で じかに 決める あし。J = 関節 [x, y, 太さの 半径]（さいごは 手の ひら・足の うらの まんなか）、toes = ゆび [[向き(度。180 = 左・90 = 下), 長さ], …]。
// じめんの 上の 場所から 計算する legShape だと、よこから 見た とき ゆびが 1まいの 板に つぶれて 見えた ので、
// ゆびの むきと すきまは 絵の 上で 決める（写真では ゆびは つけねまで はなれて いる）。bend = ゆびの 節の もりあがり
function flatLeg(J, toes, { tw = 0.5, k = 2, step = 0.32, tip = 0.62, bend = 0.12, spread = 0.62 } = {}) {
  const q = J.map((p) => p.slice());
  const parts = [];
  for (let i = 0; i < q.length - 1; i++) parts.push({ c: [...q[i], ...q[i + 1]], k });
  const [px, py, pr] = q[q.length - 1];
  const lines = toes.map(([deg, len]) => {
    const [c, s] = [Math.cos(deg * D), Math.sin(deg * D)];
    const a = [px + c * pr * spread, py + s * pr * spread];
    return [a, [a[0] + c * len * 0.52, a[1] + s * len * 0.52 - len * bend], [a[0] + c * len, a[1] + s * len]];
  });
  for (const [a, m, e] of lines) parts.push({ c: [a[0], a[1], tw * 1.15, m[0], m[1], tw], k: 0.45 }, { c: [m[0], m[1], tw, e[0], e[1], tw * tip], k: 0.2 });
  return { outline: blob(parts, { step, k, tol: 0.07 }), low: blob(parts.slice(1), { step, k, tol: 0.07 }), q, lines, tw, tip };
}

// あしを ぬる。body = からだの りんかくの 中では つけねを すきとおらせる。fill = 色か (ctx) => グラデーション。
// fade = つけねで すきとおる はんい（つけね 0 〜 ひざ 1）。skin(ctx, leg) = はだの もよう
function paintLeg(ctx, leg, { fill, edge, ew = 0.5, fade = 0, skin = null, nail = '#1c1612', nailLen = 2, toeFill = null, shadeC = 'rgba(14,10,8,0.35)', lightC = 'rgba(255,240,214,0.2)', toeLine = 'rgba(14,10,8,0.5)' }) {
  const o = leg.outline;
  const [r0, r1] = leg.q;
  const l0 = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || 1;
  // つけねから ひじ・ひざへ どこまで 来たか（0 = つけね、1 = ひじ・ひざ）
  const along = (p) => ((p[0] - r0[0]) * (r1[0] - r0[0]) + (p[1] - r0[1]) * (r1[1] - r0[1])) / (l0 * l0);
  // つめは ゆびの 下から 出る（先に 描いて ゆびを かぶせる）
  for (const [, m, e] of leg.lines) if (nailLen) claw(ctx, e, Math.atan2(e[1] - m[1], e[0] - m[0]) + (e[0] < m[0] ? -0.18 : 0.18), nailLen, leg.tw * 1.25, nail, 'rgba(10,8,6,0.8)', e[0] < m[0] ? -0.3 : 0.3);
  if (fade) {
    // つけね → ひざへ だんだん こく（円の グラデーションだと、つけねに あわの ような 丸が 見えた）
    const c = rgb(fill).join(',');
    const at = (t) => [r0[0] + (r1[0] - r0[0]) * t, r0[1] + (r1[1] - r0[1]) * t];
    const g = ctx.createLinearGradient(...at(fade * 0.1), ...at(fade));
    for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, `rgba(${c},${ease(k, 0, 6).toFixed(3)})`);
    poly(ctx, o, g);
    poly(ctx, leg.low, fill);
  } else shape(ctx, o, fill, null);
  within(ctx, o, () => {
    // すねと ももの 下がわの かげ・上がわの 光（つけねからは はなす）
    const q = leg.q;
    for (let i = 0; i < q.length - 1; i++) {
      const [a, b] = [q[i], q[i + 1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / l;
      let ny = (b[0] - a[0]) / l;
      if (nx * 0.55 + ny * 0.83 < 0) { nx = -nx; ny = -ny; } // かげは 右下
      const t0 = i === 0 && fade ? Math.min(0.8, fade) : 0;
      const p = (t, k) => [lerp(a[0], b[0], t) + nx * lerp(a[2], b[2], t) * k, lerp(a[1], b[1], t) + ny * lerp(a[2], b[2], t) * k];
      for (const [w, k] of [[1.1, 1], [0.7, 1], [0.4, 1]]) stroke(ctx, [p(t0, k), p((t0 + 1) / 2, k), p(1, k)], shadeC, a[2] * w * 0.7);
      if (!t0) stroke(ctx, [p(0.12, -0.4), p(0.6, -0.4), p(0.95, -0.4)], lightC, b[2] * 0.7);
    }
    if (skin) skin(ctx, leg);
    // ゆびと 手の こうだけ 色が ちがう とき（つけねへ ぼかす）
    if (toeFill) for (const [a, m, e] of leg.lines) for (const w of [2.9, 2.2]) stroke(ctx, [[lerp(a[0], m[0], 0.1), lerp(a[1], m[1], 0.1)], m, e], toeFill, leg.tw * w);
    // ゆびの さかい
    leg.lines.forEach(([a, m], i) => {
      if (!i) return;
      const [b, n] = leg.lines[i - 1];
      stroke(ctx, [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2]], toeLine, 0.35);
    });
  });
  // ふち: つけねの ちかくは 引かない
  const near = (p) => leg.q.some(([x, y, r], i) => i > 0 && Math.hypot(p[0] - x, p[1] - y) < r * 1.25) || leg.q.length > 2 && along(p) > 1;
  rimStroke(ctx, o, edge, ew, fade ? (p) => (near(p) ? 9 : (along(p) - fade * 0.45) * l0) : null);
}

// てまえの あしは、からだの 前に 1度 そのまま ぬって おく（つけねを すきとおらせた とき、からだの 外に はみだした わきの ところが ぼやけない ように）
const underLeg = (ctx, leg, fill, edge, ew = 0.5) => shape(ctx, leg.outline, fill, edge, ew);

// りんかくを、away(p) が 0 より 大きい ところだけ なぞる（0〜1.2 の あいだは うすく。線が ぷつんと 切れない ように）
function rimStroke(ctx, o, color, w, away = null) {
  if (!away) {
    shape(ctx, o, null, color, w);
    return;
  }
  const n = o.length;
  // 直線が 長い ところは 点が すくないので、細かく 分けて から しらべる
  const d = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [o[i], o[(i + 1) % n]];
    const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
    for (let j = 0; j < m; j++) d.push([lerp(a[0], b[0], j / m), lerp(a[1], b[1], j / m)]);
  }
  const lev = d.map((p) => clamp(Math.ceil((away(p) / 1.8) * 4), 0, 4));
  const k0 = Math.max(0, lev.findIndex((v) => v === 0));
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  let i = 0;
  while (i < d.length) {
    const L = lev[(k0 + i) % d.length];
    let j = i;
    while (j < d.length && lev[(k0 + j) % d.length] === L) j++;
    if (L > 0) {
      ctx.globalAlpha = L / 4;
      ctx.beginPath();
      for (let m = i; m <= j; m++) {
        const p = d[(k0 + m) % d.length];
        if (m === i) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
    i = j;
  }
  ctx.globalAlpha = 1;
}

// うで・ももの 中なら 0 より 小さい（からだの 線を あしの つけねで きる ため）
function offLimb(p, leg) {
  const [[x, y, r], [u, v, w]] = leg.q;
  const t = clamp(((p[0] - x) * (u - x) + (p[1] - y) * (v - y)) / ((u - x) ** 2 + (v - y) ** 2));
  return Math.hypot(p[0] - lerp(x, u, t), p[1] - lerp(y, v, t)) - lerp(r, w, t) * 1.02;
}

// 点を まっすぐ つないで ぬる（うろこ 1まいずつは 小さいので、なめらかな 線に しない ほうが かたく 見え、はやい）
function poly(ctx, pts, fill, edge = null, w = 0.3) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i) ctx.lineTo(pts[i][0], pts[i][1]);
    else ctx.moveTo(pts[0][0], pts[0][1]);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}

// 小さな 形を たくさん ぬる とき: 色を すこし まるめて（1だん 8。目では わからない）おなじ 色ごとに 1つの 形に まとめる（1まいずつ ぬると 描く 時間が 2ばい かかった）。
// items = [[点の 列, 色], …]。edge を わたすと、ふちも ぜんぶ まとめて 1本の 線で 引く
function fillMany(ctx, items, edge = null, w = 0.25) {
  const bins = new Map();
  for (const [pts, c] of items) {
    const key = rgb(c).map((v) => Math.min(255, Math.round(v / 8) * 8)).join(',');
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(pts);
  }
  for (const [key, list] of bins) fillPaths(ctx, list, `rgb(${key})`);
  if (!edge) return;
  tracePaths(ctx, items.map((q) => q[0]));
  ctx.strokeStyle = edge;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
function tracePaths(ctx, list) {
  ctx.beginPath();
  for (const pts of list) {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }
}
function fillPaths(ctx, list, color) {
  tracePaths(ctx, list);
  ctx.fillStyle = color;
  ctx.fill();
}

// みじかい 線を たくさん 引く とき（ぜんぶ 1つの 線に まとめる）
function strokeMany(ctx, list, color, w) {
  ctx.beginPath();
  for (const pts of list) {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'bevel';
  ctx.stroke();
}

// からだの 場所 s から、外へ out・あたまの ほうへ fwd ずれた じめんの 上の 点（あしの 関節を からだの むきに そって おく ため）
function beside(T, s, out, fwd, y, r) {
  const { p, N } = T.frame(s);
  return [p[0] + N[0] * out - N[1] * fwd, p[1] + N[1] * out + N[0] * fwd, y, r];
}
// ゆびの むき（度）: からだの その 場所で「前」を 180 と した 角度を、じめんの 上の ほんとうの 角度へ
const heading = (T, s) => Math.atan2(T.frame(s).N[0], -T.frame(s).N[1]) / D;

// ---------- マツカサトカゲ（すこし 上から。あたまは 左、しっぽの 先を 手前へ まげて、あたまと しっぽが そっくりな ところを 見せる） ----------
// 写真で はかった 比（ぜんちょうを 100 と する）: あたま 21・くびから こし 53・しっぽ 26（よこの 写真 09）。どうの 高さ 13、しっぽの つけね 10、
// 上から 見た はば: あたま 15・くび 11・どう 17・しっぽの つけね 11（写真 12）。てまえの あしは わきばらの 中ほどから 出て、
// 足の うらは おなかの 線の すぐ 下（どうの 高さの 5ぶんの1）。おなかは じめんに つく（写真 09）。太さは 4、ゆびは みじかくて 5本（写真 04・10）。
// 目は あたまの 長さの 7ぶんの1で、はなさきから 4わりの ところ。うろこは あたまの 6ぶんの1 くらいの 長さで、くびから しっぽの 先まで 24れつ（写真 09・14）。
// うろこは レンガの ように きっちり ならべず、1まいずつ 大きさと むきを ずらし、うしろの はしを もちあげて つぎの 列に かぶせる
// しっぽの 先は だんだん 細く まるめる（はばを さいごまで のこすと、切りおとした ように 見えた。写真 09・11）
const SHINGLE = {
  path: [[-78, 14], [-66, 9], [-52, 2], [-34, -5], [-12, -8.5], [10, -8], [30, -3], [46, 7], [55, 19.5], [57, 33]],
  w: [[0, 0], [0.003, 1.5], [0.012, 3.6], [0.03, 5.8], [0.06, 7.9], [0.11, 10.4], [0.155, 12.2], [0.183, 11.7], [0.212, 9.2], [0.245, 9], [0.3, 11], [0.4, 13], [0.52, 13.4], [0.63, 12.2], [0.7, 10], [0.745, 9.4], [0.82, 10.2], [0.9, 9.4], [0.95, 7.4], [0.98, 5], [0.995, 2.5], [1, 0]],
  hu: [[0, 0], [0.003, 1.2], [0.012, 2.8], [0.03, 4.3], [0.055, 6], [0.085, 7.7], [0.15, 8.8], [0.19, 8.4], [0.22, 7.6], [0.3, 9.2], [0.45, 10.4], [0.6, 9.8], [0.72, 8], [0.82, 8], [0.9, 7.4], [0.95, 6], [0.98, 4.1], [0.995, 2.1], [1, 0]],
  hd: [[0, 0], [0.003, 1.2], [0.012, 2.8], [0.05, 5], [0.1, 6.4], [0.17, 7.6], [0.22, 6.6], [0.4, 8.6], [0.6, 8.6], [0.73, 7], [0.9, 6], [0.96, 4], [1, 0]],
  lift: [[0, 7], [0.012, 3.9], [0.03, 3.1], [0.1, 2.6], [0.2, 2], [0.3, 1.8], [0.65, 1.6], [0.75, 0.8], [1, 0.4]],
  elev: 36,
};

// しっぽの 先の うろこの 列 [場所, はば(度), 長さ]: 先へ いくほど 小さい（写真 13・14: まるい 先まで うろこで うまる）
const CONE_TIP = [[0.945, 34, 0.95], [0.963, 46, 0.72], [0.98, 72, 0.5]];
// まつかさの うろこ。rows 列を しっぽの ほうから かさねて ぬる（前の うろこの うしろの はしが、つぎの 列の 上に のる）。
// cream(s, 角度, rnd) = クリームいろに する わりあい。step(角度) の かわりに、わきは せなかより すこし 小さく する
function coneScales(ctx, T, { s0, s1, rows, seed, cream, lift = 0.1, tip = [], jag = 0.26 }) {
  const rnd = seeded(seed);
  const list = [];
  for (let i = 0; i < rows; i++) {
    // せなかの まんなか（90度）から 左右へ ならべる。1列おきに はんぶん ずらす
    for (let j = -5; j <= 5; j++) {
      const off = (j + (i % 2) * 0.5) * 25;
      const deg = 90 + off * (1 - Math.abs(off) * 0.0008);
      const s = s0 + ((s1 - s0) * (i + (rnd() - 0.5) * jag)) / rows;
      const r = [rnd(), rnd(), rnd(), rnd(), rnd()];
      if (deg < -42 || deg > 222 || T.face(s, deg) < -0.18) continue;
      list.push([s, deg + (r[4] - 0.5) * 4, r, 1, 1]);
    }
  }
  // しっぽの 先は まわりが みじかいので、1列の 数を へらす（そのままだと 先に 線が あつまって 花の しべに 見えた）
  tip.forEach(([s, W, k = 1], i) => {
    for (let j = 0; j < 360 / W; j++) {
      const deg = -90 + (j + (i % 2) * 0.5) * W;
      if (T.face(s, deg) > -0.18) list.push([s, deg, [rnd(), rnd(), rnd(), rnd(), rnd()], W / 25, k]);
    }
  });
  const ds = (s1 - s0) / rows;
  for (let i = list.length - 1; i >= 0; i--) {
    const [s, deg, r, big, short] = list[i];
    // うろこの 形: 前が ひろく うしろが にぶく とがる たて。うしろの はしほど もちあげる
    const belly = ease(-deg, -34, 10) + ease(deg, 190, 214);
    const W = (12.6 + r[0] * 2.4) * (1 - belly * 0.12) * big;
    const l = ds * (1.36 + r[1] * 0.26) * short;
    const up = lift * (1 - belly * 0.7) * (0.75 + r[2] * 0.6) * (0.45 + 0.55 * ease(T.face(s, deg), 0, 0.3)); // ふちでは ひくく（高いと 羽の ように とびだした）
    const skew = (r[3] - 0.5) * 5;
    const P = (a, b, h) => T.at(s + a * l, deg + b * W + a * skew, 1 + h * up);
    const out = [P(-0.35, -0.86, 0.1), P(0.15, -1.02, 0.4), P(0.52, -0.84, 0.8), P(0.74, -0.34, 1.1), P(0.8, 0.08, 1.2), P(0.7, 0.44, 1.05), P(0.48, 0.88, 0.7), P(0.1, 1.02, 0.35), P(-0.35, 0.86, 0.1)];
    const lum = T.light(s, deg);
    const c = cream(s, deg, r);
    const base = c > 0.5 ? mix('#d9c078', '#eddfae', r[1]) : mix('#2a1b14', '#54341f', r[1] * r[1] + (r[2] - 0.5) * 0.3);
    // つぎの 列に おとす かげ
    poly(ctx, [P(0.3, -1.06, 0.2), P(0.86, -0.4, 0.4), P(0.95, 0.1, 0.4), P(0.84, 0.5, 0.4), P(0.3, 1.06, 0.2)], 'rgba(8,5,3,0.55)');
    poly(ctx, out, lit(base, lum - 0.06), 'rgba(14,8,5,0.85)', 0.42);
    // 前の はんぶんは 前の うろこの かげ、うしろの もりあがりに 光（まんなかの にぶい すじ）
    poly(ctx, [P(-0.35, -0.86, 0.1), P(0.02, -0.9, 0.3), P(0.14, 0, 0.3), P(0.02, 0.9, 0.3), P(-0.35, 0.86, 0.1)], c > 0.5 ? 'rgba(70,46,16,0.26)' : 'rgba(8,5,3,0.34)');
    const hi = c > 0.5 ? 0.3 : 0.2;
    if (lum > 0.4) poly(ctx, [P(0.2, 0.06, 0.6), P(0.34, 0.66, 0.6), P(0.58, 0.52, 0.9), P(0.72, 0.1, 1.15), P(0.62, -0.1, 1)], `rgba(255,238,208,${((lum - 0.4) * hi * 2.4).toFixed(3)})`);
  }
}

// クリームいろの まだら: わきと おなかに 多く、せなかでは ところどころに 2〜3まいの かたまりで。いくつかの なみを まぜて ふぞろいに
const shingleCream = (s, deg, r) => {
  const flank = ease(Math.abs(deg - 90), 30, 115);
  const wave = Math.sin(s * 47 + deg * 0.035) * 0.5 + Math.sin(s * 29 - deg * 0.06 + 1.3) * 0.5;
  return clamp(0.24 + wave * 0.5 + flank * 0.4 + (r[3] - 0.5) * 0.46);
};

// あたまの 板: かさならない、ふぞろいな まるい かどの 板。rows = [[s, 前後の 長さ, よこの はば(度)], …]
function headPlates(ctx, T, rows, { seed, color, skip = null, edge = 'rgba(14,8,5,0.8)', a0 = -60, a1 = 210, glow = 0.24 }) {
  const { cells, glints } = T.keep(`plates${seed}`, () => {
    const rnd = seeded(seed);
    const cells = [];
    const glints = new Map(); // こさ → 光の 形（こさの 近い ものを まとめて ぬる）
    rows.forEach(([s, l, W], i) => {
      for (let deg = 90 - Math.ceil((90 - a0) / W) * W + (i % 2) * W * 0.5; deg < a1; deg += W) {
        const r = [rnd(), rnd(), rnd(), rnd()];
        if (T.face(s, deg) < -0.12 || (skip && skip(s, deg))) continue;
        const g = deg + (r[0] - 0.5) * W * 0.22;
        const c = s + (r[1] - 0.5) * l * 0.2;
        const P = (a, b, h = 1) => T.at(c + a * l, g + b * W, 1 + 0.02 * h);
        const lum = T.light(s, deg);
        const pts = [P(-0.5, -0.28), P(-0.3, -0.5), P(0.3, -0.52), P(0.52, -0.24), P(0.54, 0.22), P(0.32, 0.5), P(-0.28, 0.52), P(-0.5, 0.26)];
        cells.push([pts, lit(color(s, deg, r), lum - 0.04)]);
        if (lum <= 0.4) continue;
        const k = Math.ceil((lum - 0.38) * glow * 80);
        if (!glints.has(k)) glints.set(k, []);
        glints.get(k).push([P(-0.2, 0.08), P(-0.1, 0.36), P(0.26, 0.36), P(0.36, 0.1), P(0.2, -0.06)]);
      }
    });
    return { cells, glints };
  });
  fillMany(ctx, cells, edge, 0.4);
  for (const [k, list] of glints) fillPaths(ctx, list, `rgba(255,240,212,${k / 40})`);
}

// 目: くらい ちゃいろの まるい 目を、うすい いろの こまかい うろこの わが 細く かこむ（写真 04・14）。白い わに しない
function smallEye(ctx, x, y, r, { iris = '#4a2f18', ring = '#a58a5c', rim = '#120b07', pr = 0.6, sx = 1, w = 0.42 } = {}) {
  oval(ctx, x, y, r * 1.34 * sx, r * 1.26, ring, 'rgba(20,12,8,0.7)', 0.35);
  oval(ctx, x, y, r * sx, r, iris, rim, w);
  oval(ctx, x + r * 0.04, y, r * pr * sx, r * pr, '#080504', null);
  // 上まぶたの かげと 小さな 光
  within(ctx, ell(x, y, r * sx, r, 16), () => stroke(ctx, [[x - r, y - r * 0.5], [x, y - r * 1.05], [x + r, y - r * 0.5]], 'rgba(6,4,3,0.55)', r * 0.5));
  disc(ctx, x - r * 0.3, y - r * 0.32, r * 0.2, 'rgba(255,255,255,0.9)');
}

function shingleHead(ctx, T, edge) {
  within(ctx, T.outline, () => {
    // のどと あごの 下は クリームいろに くろい まだら。ほおから 上は こげちゃの 板
    const tone = (s, deg, r) => {
      const low = 1 - ease(deg, -20, 14);
      if (low * 0.85 + (r[2] - 0.5) * 0.7 > 0.5) return mix('#cdb884', '#e6d8ac', r[3]);
      const cheek = ease(s, 0.09, 0.19) * (1 - ease(Math.abs(deg - 20), 14, 40));
      return mix(mix('#38271c', '#5e4129', r[1]), '#b79a62', clamp(cheek * 0.7 * r[3] + (r[3] > 0.86 ? 0.3 : 0)));
    };
    const rows = [[0.012, 0.018, 60], [0.03, 0.02, 44], [0.051, 0.024, 34], [0.075, 0.026, 28], [0.1, 0.027, 25], [0.126, 0.028, 22], [0.153, 0.029, 21], [0.178, 0.026, 22]];
    shape(ctx, patch(T, 0, 0.2, -80, 210, 14), '#2c1d14', null);
    // くびの さかい: あたまの うしろの うろこを 1列、くびの 上へ ふぞろいに かぶせてから 板を ぬる（まるい 線で くぎると ヘルメットに 見えた。写真 14）
    coneScales(ctx, T, { s0: 0.193, s1: 0.226, rows: 1, seed: 25, lift: 0.05, jag: 0.5, cream: (s, deg, r) => clamp(0.22 + ease(-deg, -70, 10) * 0.5 + (r[3] - 0.5) * 0.6) });
    headPlates(ctx, T, rows, { seed: 31, color: tone });
    // 下くちびると 上くちびるの うろこの 列（くちに そって 大きさの そろった 板が ならぶ）
    const rnd = seeded(8);
    for (const [a, b, col] of [[-16, 1, '#8a6c44'], [-33, -17, '#d6c491']]) {
      for (let k = 0; k < 8; k++) {
        const s0 = 0.006 + k * 0.0165;
        const m = mouthAt(s0 + 0.008);
        const c = mix(col, rnd() < 0.4 ? '#4a3322' : '#e2d2a0', rnd() * 0.6);
        poly(ctx, [T.at(s0, m + a + 16), T.at(s0 + 0.0165, mouthAt(s0 + 0.0165) + a + 16), T.at(s0 + 0.0165, mouthAt(s0 + 0.0165) + b + 16), T.at(s0, m + b + 16)], lit(c, T.light(s0, m + a + 20)), 'rgba(14,8,5,0.7)', 0.36);
      }
    }
    stroke(ctx, on(T, [0.002, 0.02, 0.045, 0.075, 0.105, 0.13, 0.142].map((s) => [s, mouthAt(s)])), '#140b07', 0.75);
  });
  roundHead(ctx, T, 0, 0.215);
  shape(ctx, T.outline, null, edge, 0.6);
  oval(ctx, ...T.at(0.013, 26), 0.75, 0.6, '#0d0705', null);
  // 目は はなさきから 耳までの 4わりの ところ。目と くちびるの あいだに 小さな うろこが 1列 はいる 高さ（写真 09・14）
  const e = T.at(0.076, 49);
  smallEye(ctx, e[0], e[1], 1.85, { iris: '#4e3018' });
  // 耳の あな（ほおの うしろの 小さな たての くぼみ）
  const h = T.at(0.19, 12);
  oval(ctx, h[0], h[1], 0.8, 1.7, '#0e0705', 'rgba(150,120,76,0.6)', 0.3, 0.2);
}
// 口の 線の 角度（はなさきは 下がわ、口の おわりは すこし 下がって おだやか）
const mouthAt = curve([[0, 2], [0.03, 0], [0.08, 3], [0.12, 1], [0.15, -6]]);
// あたまの まるみ（下の かげと、上の うすい 光）
function roundHead(ctx, T, s0, s1) {
  roundness(ctx, T, { s0, s1, dark: 0.42, light: 0.14, top: 74, wide: 22, from: 26 });
}

// あしの はだ（1ぴきめと 2まいめで おなじ）
const legSkin = (seed) => (c, leg) => {
  // あしの うろこ: からだと おなじ くろっぽい うろこに、クリームいろを まぜる
  const r = seeded(seed);
  for (let i = 0; i < leg.q.length - 1; i++) {
    const [a, b] = [leg.q[i], leg.q[i + 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (let t = i === 0 ? 0.3 : 0.05; t < 1 + (i < leg.q.length - 2 ? 0.5 * b[2] / l : 0); t += 2 / l) {
      for (let v = -0.95; v <= 1; v += 0.6) {
        const w = lerp(a[2], b[2], t);
        const x = lerp(a[0], b[0], t) - uy * v * w + (r() - 0.5) * 0.5;
        const y = lerp(a[1], b[1], t) + ux * v * w + (r() - 0.5) * 0.5;
        const m = r() < 0.36 ? '#dcc88c' : mix('#2a1c14', '#4c3424', r());
        poly(c, ell(x, y, 1.25, 1, 7, Math.atan2(uy, ux) + r()), lit(m, 0.5 - v * 0.12), 'rgba(14,8,5,0.7)', 0.28);
      }
    }
  }
};

const shingleback = {
  group: 'skink', level: 2, similar: ['blueTongueSkink', 'gilaMonster', 'armadilloLizard'],
  box: [-81, -29, 68, 21],
  draw(ctx) {
    const T = memo('shingle', () => tube(SHINGLE));
    const edge = '#170e09';
    softShadow(ctx, T, 0.12, 0.98, 0.8, 0.065);
    // むこうの あしは、よこから 見ると からだに かくれて 見えない（写真 09）。せなかの うえに 出すと、うろこの かたまりか はねに 見えた
    const legs = memo('shingleLegs', () => ({
      nearF: flatLeg([[-34.5, -8.6, 4], [-28.6, -3.6, 3.3], [-33.4, 2, 2.1], [-35.2, 3, 2]], [[214, 2.2], [184, 3.1], [157, 3.4], [130, 3], [100, 2.3]], { tw: 0.5, k: 1.4 }),
      nearH: flatLeg([[31, -7.4, 4.4], [24.4, -2.4, 3.5], [26.8, 2.6, 2.1], [24.4, 3.6, 2]], [[214, 2.2], [184, 3.1], [157, 3.5], [130, 3.1], [98, 2.3]], { tw: 0.5, k: 1.4 }),
    }));
    underLeg(ctx, legs.nearF, '#33231a', edge);
    underLeg(ctx, legs.nearH, '#33231a', edge);
    shape(ctx, T.outline, '#2a1b13', edge, 0.7);
    coneScales(ctx, T, { s0: 0.2, s1: 0.945, rows: 23, tip: CONE_TIP, seed: 71, cream: shingleCream });
    shingleHead(ctx, T, edge);
    paintLeg(ctx, legs.nearF, { fill: '#33231a', edge, fade: 0.8, skin: legSkin(13), nailLen: 1.1 });
    paintLeg(ctx, legs.nearH, { fill: '#33231a', edge, fade: 0.8, skin: legSkin(14), nailLen: 1.1 });
  },
};

// 2まいめ: おどろいた ときの すがた。口を 大きく あけて、はばの ひろい 青い したを 見せる（かむ すがたでは なく、見せて いるだけ。きばは ない）。
// 写真 04（よこ）・13・10（まえ）で はかった 比: 口は 上あごが 20〜25度 上・下あごが 30度 くらい 下へ ひらき、したの はばは 下あごの はんぶん より すこし 広く、
// あごの 先から あたまの 長さの 3ぶんの1 くらい 外へ たれる。下あごの 長さは 上あごの 8わり。口の おくは 黒っぽく、ほおの うちがわは うすい ももいろ。
// 上あご・下あご・どうを べつの つつに して、口の うちがわは ほおの まくの ところだけ ぬる（ぜんぶ ぬると 赤い 板に 見える）
const GAPE = {
  body: {
    path: [[-54, 8, 22], [-45, 3, 18.4], [-32, -5, 13.4], [-14, -11.5, 10.8], [6, -13, 10.4], [24, -9.5, 10], [39, -1, 8.6], [47, 11.5, 7.2], [49, 26, 6.4]],
    w: [[0, 9], [0.1, 9.4], [0.2, 11.4], [0.35, 13.4], [0.5, 13.6], [0.64, 11.8], [0.71, 9.8], [0.8, 10], [0.9, 9.2], [0.95, 7.4], [0.98, 5], [0.995, 2.5], [1, 0]],
    hu: [[0, 8], [0.1, 8.4], [0.22, 9.6], [0.4, 10.4], [0.55, 9.8], [0.7, 8], [0.8, 7.8], [0.9, 7.3], [0.95, 6], [0.98, 4.1], [0.995, 2.1], [1, 0]],
    hd: [[0, 8], [0.2, 8.2], [0.4, 8.6], [0.55, 8.6], [0.7, 7], [0.9, 6], [0.96, 4], [1, 0]],
    elev: 28,
  },
  skull: {
    path: [[-84, 19, 39.6], [-77, 16.6, 37.8], [-67, 13, 33.2], [-56, 9, 27], [-48, 6, 22.4]],
    w: [[0, 0], [0.01, 2.6], [0.05, 5.4], [0.15, 8], [0.3, 10.2], [0.5, 12.2], [0.7, 13.2], [0.84, 12.4], [1, 9.4]],
    hu: [[0, 0], [0.01, 2], [0.05, 3.8], [0.15, 5.8], [0.3, 8], [0.45, 9.4], [0.7, 9.6], [0.85, 9], [1, 8]],
    hd: [[0, 0], [0.01, 1.6], [0.06, 2.4], [0.3, 3], [0.55, 3.4], [0.75, 6], [1, 8]],
    elev: 28,
  },
  jaw: {
    // 下あごの 長さは 上あごの 8わり（写真 04）。はなさきは にぶく まるい
    path: [[-75, 20, 5.6], [-68, 17, 7.6], [-59, 13, 12], [-46, 7, 19.4]],
    w: [[0, 0], [0.01, 3.2], [0.04, 5.6], [0.12, 7.8], [0.3, 10], [0.5, 11.2], [0.75, 11.8], [1, 9.6]],
    hu: [[0, 0], [0.02, 0.6], [0.2, 0.9], [1, 1]],
    // のどへ いくほど あつく して、くびの 下へ つなぐ（うすい ままだと、くびに ちょうつがいで ついた 板に 見えた。写真 08）
    hd: [[0, 0], [0.01, 1.6], [0.04, 2.8], [0.12, 4], [0.3, 5.6], [0.6, 7.8], [1, 8.6]],
    elev: 28,
  },
};
const shingleThreat = {
  box: [-91, -35, 60, 16],
  draw(ctx) {
    const edge = '#170e09';
    const B = memo('gapeBody', () => tube(GAPE.body));
    const S = memo('gapeSkull', () => tube(GAPE.skull));
    const J = memo('gapeJaw', () => tube(GAPE.jaw));
    softShadow(ctx, B, 0.2, 0.84, 0.8, 0.065);
    const legs = memo('gapeLegs', () => ({
      nearF: flatLeg([[-22.4, -11.6, 4.2], [-15.8, -6.6, 3.4], [-21.4, -0.8, 2.2], [-23.4, 0.2, 2.1]], [[214, 2.3], [184, 3.2], [157, 3.5], [130, 3.1], [100, 2.4]], { tw: 0.52, k: 1.4 }),
      nearH: flatLeg([[29.4, -10.6, 4.4], [22.6, -5.6, 3.5], [25.2, -0.8, 2.2], [22.8, 0.2, 2.1]], [[214, 2.3], [184, 3.2], [157, 3.6], [130, 3.2], [98, 2.4]], { tw: 0.52, k: 1.4 }),
    }));
    underLeg(ctx, legs.nearF, '#33231a', edge);
    underLeg(ctx, legs.nearH, '#33231a', edge);
    shape(ctx, B.outline, '#2a1b13', edge, 0.7);
    coneScales(ctx, B, { s0: 0.03, s1: 0.945, rows: 24, seed: 91, cream: shingleCream, tip: CONE_TIP });
    paintLeg(ctx, legs.nearF, { fill: '#33231a', edge, fade: 0.8, skin: legSkin(23), nailLen: 1.1 });
    paintLeg(ctx, legs.nearH, { fill: '#33231a', edge, fade: 0.8, skin: legSkin(24), nailLen: 1.1 });
    gapeHead(ctx, S, J, edge);
  },
};

// 口を あけた あたま。おくから: 下あご → 口の うちがわ（むこうの ほお・ゆかを ひとつづきに）→ のどの おく（くらい）→ した → 下くちびる → てまえの ほおの まく → 口の おわりの うしろの ほお → 上あご
function gapeHead(ctx, S, J, edge) {
  const rnd = seeded(5);
  const lips = (T, s0, s1, n, a, b, pick) => {
    for (let k = 0; k < n; k++) {
      const [u, v] = [lerp(s0, s1, k / n), lerp(s0, s1, (k + 1) / n)];
      const c = pick(rnd());
      poly(ctx, [T.at(u, a), T.at(v, a), T.at(v, b), T.at(u, b)], lit(c, T.light(u, (a + b) / 2)), 'rgba(14,8,5,0.7)', 0.36);
    }
  };
  const throatTone = (r) => (r[2] > 0.62 ? mix('#38271c', '#5e4129', r[1]) : mix('#cbb57f', '#e6d8ac', r[3]));
  // 下あごの そとがわ: クリームいろに くろい まだら
  // うしろは まるく とじて くびに なじませる（つつの はしの まっすぐな 切り口が くびの 上に 見えた）
  const front = (_, i) => J.ss[i] < 0.87;
  const jaw = [...J.up.filter(front), [-46, -13.4], [-43, -11.4], [-40.4, -8.6], [-39.4, -6.7], [-42.4, -5.7], ...J.dn.filter(front).reverse()];
  shape(ctx, jaw, '#2a1b13', null);
  within(ctx, jaw, () => {
    headPlates(ctx, J, [[0.05, 0.1, 50], [0.16, 0.11, 34], [0.28, 0.12, 28], [0.4, 0.12, 25], [0.52, 0.12, 24], [0.64, 0.12, 23], [0.76, 0.12, 23], [0.88, 0.12, 23], [1, 0.12, 23]], {
      seed: 44, a0: -90, a1: 30, color: (s, deg, r) => throatTone(r),
    });
    roundness(ctx, J, { dark: 0.4, light: 0, from: 10 });
  });
  stroke(ctx, [...J.dn.filter(front), [-42.4, -5.7], [-39.4, -6.7]], edge, 0.6);
  // 口の うちがわ: むこうの ほおと 口の ゆかは ひとつづきの ももいろ。前の ふちは「く」の 字に おくへ くぼむ（写真 08。まっすぐな ふちに すると、あごに はった 紙に 見えた）
  const wet = [
    S.at(0.2, -24), S.at(0.32, -34), [-67.8, -14.6], [-66.8, -10.6], [-67.8, -6.6], [-70.4, -3.2],
    ...on(J, [[0.09, 150], [0.045, 140], [0.02, 100], [0.04, 40], [0.1, 32], [0.25, 32], [0.45, 32], [0.65, 32], [0.8, 34]]), [-50, -8.6], S.at(0.78, -10), S.at(0.5, -4),
  ];
  shape(ctx, wet, lgrad(ctx, -74, 0, -54, -9, ['#e9b3b1', '#de9c9d', '#c9787c', '#9c4a50']), '#7d4144', 0.4);
  within(ctx, wet, () => {
    // のどの おくは くらい。上あごの うらにも かげが おちる
    for (let k = 0; k < 9; k++) oval(ctx, -58.6, -10.4, 7.6 - k * 0.62, 5.6 - k * 0.46, 'rgba(44,8,14,0.17)', null, 0, 0.5);
    for (const w of [6, 4.4, 2.8]) stroke(ctx, on(S, [0.16, 0.3, 0.45, 0.6, 0.75].map((s) => [s, -30])), 'rgba(80,20,26,0.13)', w);
    // むこうの ほおの ぬれた 光
    stroke(ctx, [[-66.6, -14], [-65.4, -10.4], [-66.2, -6.8]], 'rgba(255,232,228,0.4)', 0.8);
  });
  // した: ひろくて ひらたい。口の ゆかの おくから ねて、あごの 先を こえた ところで したへ たれる。まんなかが いちばん ひろく、先は にぶく とがる（写真 04・13。
  // おなじ 太さの まま のばすと、こん棒が のって いる ように 見えた）
  const mid = [[-60, -8, 2.5], [-63.6, -5, 3.4], [-67.6, -1.9, 4.2], [-71.8, 0.8, 4.7], [-75.6, 3.7, 4.9], [-78.6, 7.4, 4.6], [-80.6, 11.2, 3.5], [-81.8, 14, 2]];
  const sides = mid.map((p, i) => {
    const [u, v] = [mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]];
    const l = Math.hypot(v[0] - u[0], v[1] - u[1]);
    const [nx, ny] = [((v[1] - u[1]) / l) * p[2], (-(v[0] - u[0]) / l) * p[2]];
    return [[p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny]];
  });
  const tongue = [...sides.map((p) => p[0]), [-82.4, 15.6], ...sides.map((p) => p[1]).reverse()];
  // つけねは 口の ゆかと おなじ もも色で ゆかに とけこませ、青は 前の はんぶんだけ。ふちの 線も つけねでは 引かない（線で かこむと べつの ものに 見えた）
  shape(ctx, tongue, lgrad(ctx, -60, -8, -82, 14, ['#b5666c', '#cf8d94', '#8f87a6', '#6476a0', '#4b5c8a', '#34416c', '#262f50']), null);
  within(ctx, tongue, () => {
    // ざらざらの つぶ（青い ところだけ）と、まんなかの あさい みぞ、ふちの まるみ
    const q = seeded(12);
    for (let k = 0; k < 520; k++) {
      const [x, y] = [-86 + q() * 21, -5 + q() * 21];
      disc(ctx, x, y, 0.16 + q() * 0.08, k % 2 ? 'rgba(20,26,56,0.32)' : 'rgba(196,206,236,0.24)');
    }
    for (const w of [2.8, 1.8, 0.9]) for (const e of [0, 1]) stroke(ctx, sides.map((p) => p[e]), `rgba(18,24,52,${e ? 0.05 : 0.15})`, w);
    stroke(ctx, mid.slice(2, 7).map((p) => [p[0], p[1]]), 'rgba(20,26,56,0.26)', 0.5);
    // 光は あごの 先で まがる ところに ひろく うすく（細い すじに すると、まるい くだに 見えた）
    for (const w of [5, 4, 3, 2]) stroke(ctx, sides.slice(3, 6).map(([a, b]) => [lerp(a[0], b[0], 0.62), lerp(a[1], b[1], 0.62)]), 'rgba(206,216,242,0.07)', w);
  });
  for (const [from, c, w] of [[1, 'rgba(96,40,58,0.5)', 0.24], [2, 'rgba(48,34,66,0.8)', 0.36], [3, '#1c2240', 0.5]]) {
    stroke(ctx, [...sides.slice(from).map((p) => p[0]), [-82.4, 15.6], ...sides.slice(from).map((p) => p[1]).reverse()], c, w);
  }
  // 下くちびるの うろこは したの てまえに かさねる（したが 口の 中から 出て いる ことが わかる）
  lips(J, 0.075, 0.8, 9, -6, 26, (v) => mix(v < 0.35 ? '#5a412b' : '#c9b17c', '#e6d8ac', v * 0.5));
  // てまえの ほおの まく（口の おわりの ちかくだけ）。前の ふちは おくへ くぼみ、くらい 線の かわりに ぬれた 光で ふちどる
  const web = [S.at(0.52, -28), [-58.4, -12.6], [-56.2, -9], [-55.4, -5.4], [-56, -2], J.at(0.44, 27)];
  shape(ctx, [...web, J.at(0.62, 27), J.at(0.8, 27), [-49.6, -8.4], S.at(0.84, -22), S.at(0.68, -22)], lgrad(ctx, -57.6, -7, -49.6, -8.4, ['#e8a9a9', '#d98a8e', '#b9646a', '#8c4046']), null);
  stroke(ctx, web, 'rgba(110,44,48,0.75)', 0.9);
  stroke(ctx, web, '#f3c9c6', 0.45);
  // 口の おわりの うしろ: 上あごと 下あごの あいだは ほおの うろこで つながる（写真 04・08）。口の おわりは まるい「く」の 字
  const jowl = [S.at(0.72, -24), [-52.6, -9.6], [-51.2, -7.6], [-50.6, -5.6], J.at(0.72, 20), J.at(0.98, 6), S.at(1, -20)];
  shape(ctx, jowl, '#33231a', null);
  within(ctx, jowl, () => {
    for (let i = 0; i < 4; i++) {
      for (let k = -1; k < 4; k++) {
        const r = [rnd(), rnd(), rnd(), rnd()];
        const P = (a, b) => {
          const s = 0.7 + (i + a) * 0.1;
          const v = (k + b + (i % 2) * 0.5) / 3;
          const [p, q] = [S.at(clamp(s), -26), J.at(clamp(s), 16)];
          return [lerp(p[0], q[0], v) + Math.max(0, s - 1) * 26, lerp(p[1], q[1], v)];
        };
        poly(ctx, [P(0, 0.26), P(0.24, 0.02), P(0.8, 0.04), P(1.04, 0.3), P(1.02, 0.72), P(0.78, 0.97), P(0.2, 0.96), P(0, 0.7)], lit(throatTone(r), 0.52 - k * 0.05), 'rgba(14,8,5,0.8)', 0.4);
      }
    }
  });
  // 上あご（あたま）。くびの さかいは、あたまの うしろの うろこを 1列、くびの 上へ ふぞろいに かぶせてから 板を ぬる（まっすぐな わに すると えりに 見えた）
  const lower = S.dn.filter((_, i) => S.ss[i] < 0.8); // はなさき → 口の おわり
  const upper = S.up.filter((_, i) => S.ss[i] < 0.85);
  coneScales(ctx, S, { s0: 0.84, s1: 0.95, rows: 1, seed: 27, lift: 0.05, jag: 0.4, cream: (s, deg, r) => clamp(0.2 + ease(-deg, -60, 10) * 0.6 + (r[3] - 0.5) * 0.5) });
  poly(ctx, [...upper, S.at(0.83, 60), S.at(0.82, 10), ...lower.slice().reverse()], '#33231a');
  within(ctx, S.outline, () => {
    headPlates(ctx, S, [[0.04, 0.07, 60], [0.12, 0.08, 40], [0.21, 0.09, 31], [0.31, 0.1, 27], [0.42, 0.11, 24], [0.54, 0.11, 22], [0.66, 0.11, 21], [0.78, 0.11, 21]], {
      seed: 33, a0: -40, color: (s, deg, r) => mix(mix('#38271c', '#5e4129', r[1]), '#c4aa70', clamp(ease(s, 0.55, 1) * (1 - ease(deg, 10, 60)) * r[3] + (r[3] > 0.88 ? 0.3 : 0))),
    });
    lips(S, 0.02, 0.72, 9, -34, -4, (v) => mix('#8a6c44', v < 0.4 ? '#4a3322' : '#dcc896', v * 0.6));
    roundness(ctx, S, { dark: 0.4, light: 0.14, top: 74, wide: 22, from: 26 });
  });
  stroke(ctx, [...lower.slice().reverse(), ...upper], edge, 0.6);
  oval(ctx, ...S.at(0.05, 26), 0.8, 0.62, '#0d0705', null);
  const e = S.at(0.4, 34);
  smallEye(ctx, e[0], e[1], 2.2, { iris: '#4e3018' });
}

// はなさき → しっぽへ かわる 地の 色。つぎの 帯の 下まで すこし かさねて ぬる（となりあわせに ぬると、すきまに 細い 線が 見えた）
function gradeSkin(ctx, T, color, steps = 60) {
  const m = T.ss.length - 1;
  for (let k = 0; k < steps; k++) {
    const i0 = Math.floor((k / steps) * m);
    ctx.fillStyle = color((T.ss[i0] + T.ss[Math.min(m, i0 + 1)]) / 2);
    ctx.beginPath();
    const i1 = Math.min(m, Math.floor(((k + 1) / steps) * m) + 3);
    for (let i = i0; i <= i1; i++) ctx.lineTo(T.up[i][0], T.up[i][1]);
    for (let i = i1; i >= i0; i--) ctx.lineTo(T.dn[i][0], T.dn[i][1]);
    ctx.closePath();
    ctx.fill();
  }
}

// こまかい うろこの はだ: うしろの はしだけの 小さな「く」の 字を、1列おきに ずらして ならべる。ぜんぶ 1つの 線で 引くので 数百まいでも 重く ない
function scaleMesh(ctx, T, { s0, s1, gap, W, color, w = 0.25, a0 = -50, a1 = 220, seed = 3, dx = 0 }) {
  strokeMany(ctx, T.keep(`mesh${s0},${dx}`, () => {
    const rnd = seeded(seed);
    const ds = gap / T.L;
    const list = [];
    let i = 0;
    for (let s = s0; s < s1; s += ds, i++) {
      for (let d = a0 + (i % 2) * W * 0.5; d < a1; d += W) {
        if (T.face(s, d) < 0.04) continue;
        const j = s + (rnd() - 0.5) * ds * 0.3 + dx * ds;
        list.push([T.at(j, d - W * 0.46), T.at(j + ds * 0.62, d), T.at(j, d + W * 0.46)]);
      }
    }
    return list;
  }), color, w);
}

// しっぽの わの うろこ: 1列ずつ そろって まわりを かこみ、うしろの はしが とがって もちあがる
function ringScales(ctx, T, { s0, s1, n, W, color, seed, lift = 0.1, edge = '14,10,10', ew = 0.3, glow = () => 0.42, root = null }) {
  const rnd = seeded(seed);
  for (let i = n - 1; i >= 0; i--) {
    // 先へ いくほど わの 間を せまく
    const u = i / n;
    const s = lerp(s0, s1, u * (1.18 - 0.18 * u));
    const ds = ((s1 - s0) / n) * (1.18 - 0.36 * u);
    const ends = []; // 1列ぶんの ふちの 線は まとめて 引く（この 列の あとで、まえの 列が つけねを かくす）
    const sides = [];
    for (let d = -90; d < 270; d += W) {
      const g = d + (rnd() - 0.5) * W * 0.16;
      const f = T.face(s, g);
      const r = rnd();
      if (f < -0.16) continue;
      const h = lift * (0.6 + r * 0.6);
      const P = (a, b, k) => T.at(s + a * ds, g + b * W, 1 + k * h);
      const l = lerp(0.5, T.light(s, g) + 0.04, 0.7 * ease(i, 0, 10));
      const q = [P(-0.2, -0.5, 0), P(0.7, -0.52, 0.6), P(1.12, 0, 1.3), P(0.7, 0.52, 0.6), P(-0.2, 0.5, 0)];
      // つけねは どうの こまかい うろこの 線と おなじ くらい 暗く して、さかいを 見せない
      const c = root ? mix(color(s, r), root, 0.3 * (1 - ease(i, 0, 8))) : color(s, r);
      poly(ctx, q, lit(c, l));
      ends.push([q[1], q[2], q[3]]);
      sides.push([q[0], q[1]]);
      // まんなかの とがった すじ（キール）の 光
      if (l > 0.42) poly(ctx, [P(0, 0.05, 0.3), P(0.6, 0.3, 0.8), P(1.05, 0, 1.3), P(0.5, -0.06, 0.8)], `rgba(255,248,232,${((l - 0.4) * glow(s)).toFixed(3)})`);
    }
    // 線は うしろの はしだけ こく（ぜんぶ かこむと レンガの かべに 見えた）。つけねでは うすくして どうの はだへ つなげる
    const a = 0.2 + 0.5 * ease(i, 0, 9);
    strokeMany(ctx, ends, `rgba(${edge},${a})`, ew);
    strokeMany(ctx, sides, `rgba(${edge},${a * 0.45})`, ew * 0.7);
  }
}

// ---------- レインボーアガマ（オス。ひくい 石の 上で、まえあしを のばして むねを おこす。よこから） ----------
// 写真で はかった 比（ぜんちょう 100）: あたま（耳まで）10・くびから こし 27・しっぽ 63（よこの 写真 12）。あたま＋どうを 100 と すると、
// あたまの はば 21・どうの はば 28・しっぽの つけね 15（上からの 写真 43）、どうの 高さ 25（写真 12・47）、もも 20・すね 18・足 22（写真 43）。
// 目は 耳までの 5ぶんの1 の 大きさで、はなさきから 6わりの ところ（写真 13・47）。しっぽは うすい 青はいいろ 36・オレンジ 30・黒 34（写真 44・51 の まんなか）。
// にて いる キノボリトカゲより どうが ひらたく 太く、とさかは ない。しっぽは むちに せず、つけねから 太くて わの うろこが そろう
const AGAMA = {
  path: [[-77, 1, 44.8], [-66, 1, 43.8], [-57, 0.6, 40.4], [-49, 0, 34], [-38, 0, 26.4], [-24, 0, 19.8], [-9, 0, 15.6], [4, 0, 12.2], [18, 0.4, 7.4], [34, 3, 4.4], [54, 8, 3], [73, 7, 2.2], [90, -3, 1.6], [103, -17, 1.2]],
  w: [[0, 0], [0.002, 1.4], [0.008, 2.8], [0.025, 4.2], [0.055, 5.8], [0.08, 7.4], [0.1, 7.6], [0.125, 6.2], [0.145, 6.4], [0.18, 8.4], [0.24, 10.4], [0.31, 10.2], [0.37, 7.8], [0.4, 6.2], [0.45, 5.4], [0.55, 4.6], [0.7, 3.4], [0.85, 2.1], [0.95, 1.1], [1, 0.15]],
  hu: [[0, 0], [0.002, 1.3], [0.008, 2.4], [0.025, 3.8], [0.045, 5.6], [0.062, 5.9], [0.1, 5], [0.13, 5.4], [0.18, 7.4], [0.24, 8.6], [0.31, 8.2], [0.38, 6], [0.42, 5], [0.55, 4], [0.7, 3], [0.85, 1.9], [0.95, 1], [1, 0.15]],
  hd: [[0, 0], [0.002, 1.3], [0.008, 2.5], [0.025, 3.8], [0.055, 5.4], [0.08, 7.6], [0.098, 9.2], [0.113, 9.2], [0.135, 7], [0.18, 8.2], [0.24, 9.4], [0.31, 9], [0.37, 6.6], [0.42, 5], [0.55, 4], [0.7, 3], [0.85, 1.9], [0.95, 1], [1, 0.15]],
  elev: 16,
};
const agamaTone = (() => {
  const stops = [[0, '#2b3566'], [0.3, '#2e3c74'], [0.36, '#41608c'], [0.42, '#7d9fb0'], [0.5, '#b9c9c4'], [0.585, '#dcd3b4'], [0.63, '#e8a45c'], [0.66, '#e8702a'], [0.77, '#dd5420'], [0.792, '#7a3420'], [0.808, '#221c1c'], [1, '#17151a']];
  return (s) => {
    let i = 0;
    while (i < stops.length - 2 && s > stops[i + 1][0]) i++;
    return mix(stops[i][1], stops[i + 1][1], ease(s, stops[i][0], stops[i + 1][0]));
  };
})();

const rainbowAgama = {
  group: 'agama', level: 2, similar: ['okinawaTreeLizard', 'beardedDragon', 'greenAnole'],
  box: [-80, -51, 107, 10],
  draw(ctx) {
    const edge = '#1a1c2c';
    const T = memo('agama', () => tube({ ...AGAMA, n: 150 }));
    // ゆびは 5本とも ほそく ながく、つけねまで はなれる。うしろの 足は 4ばんめの ゆびが いちばん 長く（すねの 6わり）、5ばんめは 外へ ひらく（写真 13・43・44）
    const legs = memo('agamaLegs', () => ({
      farF: flatLeg([[-46, -31, 3.6], [-45, -21, 2.4], [-51.6, -9.8, 1.5], [-53.2, -8, 1.3]], [[228, 2.6], [203, 3.8], [178, 4.3], [152, 4.1], [106, 3]], { tw: 0.46, k: 1.4 }),
      farH: flatLeg([[-10, -13.5, 3.6], [4.2, -5.4, 1.7], [-0.4, -3.8, 1.25]], [[222, 2.8], [201, 4.2], [181, 5.4], [161, 6.2], [112, 3.6]], { tw: 0.46, k: 1.4, bend: 0.08 }),
      nearF: flatLeg([[-46, -28, 4.6], [-40, -15, 2.9], [-44.6, -4.8, 1.7], [-46.4, -3, 1.5]], [[230, 3], [205, 4.3], [180, 5], [153, 4.8], [104, 3.6]], { tw: 0.52, k: 1.4 }),
      nearH: flatLeg([[-9, -16, 4.7], [-24, -10.6, 3.3], [-9.8, -0.2, 1.6], [-15.4, 1.9, 1.35]], [[224, 3.4], [203, 5.6], [182, 7.6], [162, 9.2], [104, 4.8]], { tw: 0.54, k: 1.4, bend: 0.08 }),
    }));
    agamaRock(ctx, T);
    const skin = (seed, c0, c1) => (c, leg) => legScales(c, leg, seed, 1.5, (r, t) => mix(c0, c1, clamp(t * 0.8 + (r - 0.5) * 0.35)));
    paintLeg(ctx, legs.farF, { fill: '#27305a', edge, toeFill: '#575049', skin: skin(3, '#252e58', '#3f4458'), ew: 0.42, nailLen: 0.9 });
    paintLeg(ctx, legs.farH, { fill: '#2f4466', edge, toeFill: '#625c52', skin: skin(4, '#2f4466', '#55616a'), ew: 0.42, nailLen: 0.9 });
    underLeg(ctx, legs.nearF, '#2e3a70', edge, 0.42);
    underLeg(ctx, legs.nearH, '#3b5a80', edge, 0.42);
    shape(ctx, T.outline, '#2b3566', edge, 0.7);
    within(ctx, T.outline, () => {
      gradeSkin(ctx, T, agamaTone, 80);
      agamaOrange(ctx, T);
      scaleMesh(ctx, T, { s0: 0.13, s1: 0.42, gap: 1.5, W: 9, color: 'rgba(10,12,34,0.36)', w: 0.26 });
      scaleMesh(ctx, T, { s0: 0.13, s1: 0.4, gap: 1.5, W: 9, color: 'rgba(190,206,255,0.17)', w: 0.2, dx: 0.3, a0: 0 });
      // せなかに ちらばる 小さな うすい 点（写真 04・47）
      const r = seeded(19);
      for (let k = 0; k < 15; k++) disc(ctx, ...T.at(0.2 + r() * 0.17, 5 + r() * 90), 0.24 + r() * 0.24, 'rgba(206,216,240,0.72)');
    });
    ringScales(ctx, T, { s0: 0.4, s1: 0.985, n: 52, W: 25.7, seed: 9, glow: (s) => (s > 0.8 ? 0.2 : 0.4), color: (s, r) => mix(agamaTone(s), s > 0.8 ? '#322c34' : '#f3e6c8', (r - 0.3) * 0.3 * ease(s, 0.38, 0.5)), root: '#22365c' });
    // かげは どうから しっぽの 先まで ひとつづきに（べつべつに 入れると、つけねに たての さかいが 出た）
    within(ctx, T.outline, () => roundness(ctx, T, { s0: 0.12, dark: 0.46, light: 0.18, top: 72, wide: 34 }));
    agamaHead(ctx, T, edge);
    rimStroke(ctx, T.outline.slice(0, 151).concat(T.dn.slice().reverse()), edge, 0.55);
    paintLeg(ctx, legs.nearF, { fill: '#2e3a70', edge, fade: 0.8, toeFill: '#6a6054', skin: skin(5, '#2c3970', '#454c62'), ew: 0.42, nailLen: 1 });
    paintLeg(ctx, legs.nearH, { fill: '#3b5a80', edge, fade: 0.8, toeFill: '#776d5e', skin: skin(6, '#34508a', '#5f7480'), ew: 0.42, nailLen: 1.1 });
  },
};

// ひくい 石。まえあしの 下だけに 置く（からだの 下 ぜんぶに 敷くと、影絵で 石と からだが 1つの かたまりに なった）
function agamaRock(ctx, T) {
  const P = (x, z, y) => T.pj(x, z, y);
  const top = [P(-62, -13, 4.4), P(-52, -16, 5), P(-42, -13, 4.8), P(-36, -2, 4.4), P(-35, 10, 4.2), P(-40, 19, 4.6), P(-52, 21, 4.8), P(-62, 17, 4.6), P(-68.4, 4, 4.2)];
  const all = [top[0], top[1], top[2], P(-34.6, -2, 3), P(-33, 11, 0.6), P(-39, 22, 0), P(-52, 24, 0), P(-64, 19, 0), P(-70.6, 4, 0.6), top[8]];
  shape(ctx, all, vgrad(ctx, -6, 6, ['#bdb7ac', '#96908a']), '#6f6a62', 0.5);
  shape(ctx, top, lgrad(ctx, -66, -10, -36, 2, ['#d9d4ca', '#c3bdb2']), null);
  within(ctx, all, () => {
    const r = seeded(40);
    for (let k = 0; k < 34; k++) disc(ctx, -72 + r() * 40, -9 + r() * 15, 0.2 + r() * 0.4, k % 2 ? 'rgba(90,84,76,0.35)' : 'rgba(255,255,255,0.4)');
    // あしもとの かげ
    for (let k = 0; k < 4; k++) oval(ctx, -44, 0, 9 - k * 1.6, 2.6 - k * 0.4, 'rgba(50,46,60,0.09)', null);
  });
  for (let k = 0; k < 4; k++) shape(ctx, ell(34, 1.4, 70 - k * 7, 3 - k * 0.5, 24), 'rgba(60,44,30,0.045)', null);
}

// オレンジの あたまと くび。せなかの まんなかだけ、とがった 先が かたの あいだまで のびる（写真 43）。さかいは うろこ 1まいずつの ぎざぎざ
function agamaOrange(ctx, T) {
  const lim = curve([[-90, 0.13], [-30, 0.136], [10, 0.146], [45, 0.162], [70, 0.2], [90, 0.27], [106, 0.235]]);
  const fr = [];
  const rnd = seeded(23);
  for (let d = -80; d <= 105; d += 5) fr.push(T.at(lim(d) + (rnd() - 0.5) * 0.012, d));
  const o = [...fr, ...T.up.filter((_, i) => T.ss[i] < 0.13).reverse(), ...T.dn.filter((_, i) => T.ss[i] < 0.12)];
  poly(ctx, o, '#e2601f');
  for (let k = 0; k < 46; k++) {
    const d = -40 + rnd() * 200;
    const s = lim(d) + (rnd() - 0.35) * 0.02;
    if (T.face(s, d) > 0.1) oval(ctx, ...T.at(s, d), 0.7, 0.5, rnd() < 0.6 ? '#d95a22' : '#2d3870', null);
  }
}

// あしの こまかい うろこ（あしに そって ならぶ 小さな うろこ）。color(乱数, 場所 0〜1)
function legScales(ctx, leg, seed, size, color) {
  const r = seeded(seed);
  const n = leg.q.length - 1;
  if (!leg.cells) {
    const cells = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = [leg.q[i], leg.q[i + 1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let t = i === 0 ? 0.36 : -0.1; t <= 1 + (b[2] * 0.8) / l; t += (size * 0.86) / l) {
        const w = lerp(a[2], b[2], clamp(t));
        for (let v = -w; v <= w; v += size * 0.8) {
          const x = lerp(a[0], b[0], t) - uy * v + (r() - 0.5) * size * 0.3;
          const y = lerp(a[1], b[1], t) + ux * v + (r() - 0.5) * size * 0.3;
          const e = size * 0.5;
          const c = lit(color(r(), (i + t) / n), 0.5 - (v / w) * 0.096 * (ux > 0 ? -1 : 1));
          cells.push([[[x - ux * e - uy * e * 0.8, y - uy * e + ux * e * 0.8], [x + uy * e * 0.9, y - ux * e * 0.9], [x + ux * e * 1.1, y + uy * e * 1.1], [x - uy * e * 0.9, y + ux * e * 0.9]], c]);
        }
      }
    }
    leg.cells = cells;
  }
  fillMany(ctx, leg.cells, 'rgba(10,12,26,0.35)', 0.2);
}

function agamaHead(ctx, T, edge) {
  const mouth = curve([[0, 0], [0.02, -7], [0.045, -11], [0.07, -14], [0.084, -16]]);
  within(ctx, T.outline, () => {
    const rows = [];
    for (let s = 0.006; s < 0.134; s += 0.0074) rows.push([s, 0.0078, s < 0.016 ? 36 : s < 0.04 ? 23 : 16.4]);
    headPlates(ctx, T, rows, {
      seed: 51, edge: 'rgba(130,40,10,0.34)', glow: 0.22, a0: -80,
      color: (s, deg, r) => mix(mix('#d9521c', '#ee7a30', r[1]), deg < mouth(s) ? '#f0a45e' : '#c9401a', (deg < mouth(s) ? 0.55 : 0.35) * r[3]),
    });
    // くちびるの 小さな うろこの 列
    for (let k = 0; k < 13; k++) {
      const [u, v] = [0.004 + k * 0.0062, 0.004 + (k + 1) * 0.0062];
      for (const [p, q, c] of [[1, 14, '#ee8a44'], [-14, -1, '#f3a868']]) poly(ctx, [T.at(u, mouth(u) + p), T.at(v, mouth(v) + p), T.at(v, mouth(v) + q), T.at(u, mouth(u) + q)], c, 'rgba(120,34,8,0.45)', 0.22);
    }
    roundness(ctx, T, { s1: 0.15, dark: 0.36, light: 0.2, top: 66, wide: 26, from: 20, tint: '80,18,4' });
    stroke(ctx, on(T, [0.002, 0.012, 0.025, 0.04, 0.055, 0.07, 0.084].map((s) => [s, mouth(s)])), '#5a1a0a', 0.6);
    // のどの たるみの しわ
    stroke(ctx, on(T, [[0.098, -70], [0.106, -46], [0.108, -20]]), 'rgba(110,30,8,0.6)', 0.5);
    stroke(ctx, on(T, [[0.118, -60], [0.122, -36], [0.12, -8]]), 'rgba(110,30,8,0.45)', 0.45);
  });
  // 耳の あな（まるくて くらい）と、まわりの とげの うろこ
  const [x, y] = T.at(0.1, 2);
  oval(ctx, x, y, 1.15, 1.45, '#2c1410', '#a8461e', 0.35, -0.2);
  for (const [a, l] of [[10, 1.2], [60, 1.4], [110, 1.3], [325, 1.2]]) {
    const [c, q] = [Math.cos(a * D), Math.sin(a * D)];
    claw(ctx, [x + c * 1.6, y + q * 1.8], a * D * 0.4 + 0.2, l, 0.8, '#ee8c4e', 'rgba(120,34,8,0.6)', 0.1);
  }
  oval(ctx, ...T.at(0.009, 34), 0.5, 0.4, '#4a160a', null);
  // 目: まるい 黒の まわりに ちゃいろの わ、その そとは オレンジの うろこの まぶた。上には ひたいの はりだし（写真 13・47）。大きさは 耳までの 5ぶんの1
  const [ex, ey] = T.at(0.057, 34);
  oval(ctx, ex, ey, 2.05, 1.75, '#d9692f', 'rgba(110,34,10,0.75)', 0.3);
  oval(ctx, ex, ey, 1.4, 1.3, '#7a4a26', '#2a120a', 0.34);
  oval(ctx, ex, ey, 0.84, 0.84, '#080504', null);
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * PI * 2;
    stroke(ctx, [[ex + Math.cos(a) * 1.5, ey + Math.sin(a) * 1.36], [ex + Math.cos(a) * 1.98, ey + Math.sin(a) * 1.7]], 'rgba(110,34,10,0.55)', 0.2);
  }
  disc(ctx, ex - 0.4, ey - 0.42, 0.26, 'rgba(255,255,255,0.9)');
  stroke(ctx, [[ex - 2.5, ey - 0.5], [ex - 1.3, ey - 1.75], [ex + 0.5, ey - 2.05], [ex + 2.2, ey - 1.1]], 'rgba(110,34,10,0.6)', 0.5);
  for (const w of [0.8, 0.45]) stroke(ctx, [[ex - 2.3, ey - 1.1], [ex - 1.2, ey - 2.2], [ex + 0.5, ey - 2.5], [ex + 2.1, ey - 1.7]], 'rgba(255,184,126,0.32)', w);
}

// ---------- オオヒルヤモリ（ななめの 竹を のぼる ところ。せなかの がわから。あたまだけ よこへ むけて、せなかの てんてんと 目の すじを 両方 見せる） ----------
// 写真で はかった 比（あたま＋どうを 100 と する）: あたま（耳まで）24・しっぽ 85〜92（よこの 写真 07・のぼる 写真 11）、どうの 高さ 18・はば 22、
// あたまの はば 19、しっぽの つけね 13（写真 06・07）。目は 黒い ところが あたまの 5ぶんの1、まわりの わまで いれて 3わり、はなさきから 6わり5ぶの ところ（写真 02・03）。
// もも 14・すね 12・足 10。うでの つけねの 太さは どうの はばの 3ぶんの1で、手くびへ ほそく なる（写真 10）。ゆびは 5本で、先の まるい へらは ゆびの はばの 2ばい（写真 02・03・10）。
// 赤い てんは こしの まえに 10こ くらい（写真 02・06）。竹は からだの はんぶんより 細く して、影絵で 手足と しっぽが 白に ぬける ように
// 絵の 上の 場所 (x, y) と、竹からの 高さ h から、つつの 芯の 点を きめる（ななめ上から 見て いるので、絵で 見ながら 決めた ほうが そろう）
const onStem = (x, y, h, ...rest) => [x, (y + h * Math.cos(60 * D)) / Math.sin(60 * D), h, ...rest];
const DAYGECKO = {
  path: [onStem(-71, -49, 13), onStem(-63, -43, 12), onStem(-54, -36, 10.4), onStem(-46, -29.4, 9), onStem(-34, -20.5, 8), onStem(-19, -11.4, 8), onStem(-3, -2.6, 8), onStem(12, 5.4, 7.4), onStem(25, 12, 6), onStem(39, 17, 5), onStem(54, 16.4, 5), onStem(67, 8, 5), onStem(75, -5, 5), onStem(76.6, -18, 5)],
  w: [[0, 0], [0.002, 1.35], [0.006, 2.35], [0.014, 3.3], [0.035, 4.3], [0.052, 5.1], [0.07, 6.9], [0.086, 8], [0.104, 8.2], [0.122, 7.8], [0.15, 6.6], [0.18, 6.8], [0.24, 8.4], [0.33, 9.2], [0.42, 8.6], [0.49, 6.8], [0.53, 5.6], [0.57, 5.7], [0.64, 5.2], [0.76, 3.8], [0.88, 2.2], [0.96, 1.1], [1, 0.3]],
  hu: [[0, 0], [0.003, 1.2], [0.012, 2.1], [0.03, 3], [0.055, 4.2], [0.08, 5.4], [0.1, 5.4], [0.15, 5.2], [0.24, 6.6], [0.33, 7.2], [0.45, 6.2], [0.55, 4.6], [0.7, 3.6], [0.88, 2], [0.96, 1], [1, 0.3]],
  hd: [[0, 0], [0.003, 1.2], [0.012, 2], [0.03, 2.8], [0.08, 4.4], [0.12, 5], [0.3, 6.6], [0.5, 5], [0.7, 3.4], [0.88, 2], [0.96, 1], [1, 0.3]],
  elev: 60, sun: [-0.45, 0.8, -0.35],
};
// つぶつぶの はだ（写真 02: まるい つぶが すきまなく ならぶ）。くらい 点を 下に、あかるい 点を 左上に ずらして 1つの 線で ぬる
function beadSkin(ctx, T, { s0, s1, gap, r, seed, dark, light, a0 = -60, a1 = 240, skip = null }) {
  const list = T.keep(`beads${seed}`, () => {
    const rnd = seeded(seed);
    const out = [];
    let i = 0;
    for (let s = s0; s < s1; s += (gap * 0.87) / T.L, i++) {
      const W = (gap / Math.max(1.5, (T.w(s) + T.hu(s)) / 2)) / D;
      for (let d = 90 - Math.ceil((90 - a0) / W) * W + (i % 2) * W * 0.5; d < a1; d += W) {
        const f = T.face(s, d);
        if (f < 0.12 || (skip && skip(s, d))) continue;
        const p = T.at(s + ((rnd() - 0.5) * gap * 0.2) / T.L, d);
        out.push([p[0], p[1], r * (0.55 + 0.45 * f)]);
      }
    }
    return out;
  });
  for (const [c, dx, dy, k] of [[dark, 0.12, 0.16, 1.16], [light, -0.1, -0.13, 0.72]]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (const [x, y, q] of list) {
      ctx.moveTo(x + dx + q * k, y + dy);
      ctx.arc(x + dx, y + dy, q * k, 0, PI * 2);
    }
    ctx.fill();
  }
}

// 竹の くき。a・b = 両はし [x, y]、h = 太さの 半分。ふしは 2つ
function bamboo(ctx, a, b, h, nodes) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const P = (t, v) => [a[0] + ux * l * t - uy * v * h, a[1] + uy * l * t + ux * v * h];
  const wid = (t) => 1 + nodes.reduce((m, n) => m + 0.13 * Math.exp(-(((t - n) * l) ** 2) / 1.4), 0);
  const up = [];
  const dn = [];
  for (let i = 0; i <= 60; i++) {
    up.push(P(i / 60, -wid(i / 60)));
    dn.unshift(P(i / 60, wid(i / 60)));
  }
  const all = [...up, ...dn];
  const [p, q] = [P(0.5, -1), P(0.5, 1)];
  shape(ctx, all, lgrad(ctx, p[0], p[1], q[0], q[1], ['#cdb67a', '#d9c489', '#b79c5e', '#8c7340']), '#6a5730', 0.5);
  within(ctx, all, () => {
    const r = seeded(77);
    for (let k = 0; k < 20; k++) {
      const [t, v] = [r(), (r() - 0.5) * 1.7];
      stroke(ctx, [P(t, v), P(t + 0.05 + r() * 0.1, v)], k % 3 ? 'rgba(96,76,34,0.25)' : 'rgba(255,246,210,0.35)', 0.3);
    }
    for (const n of nodes) {
      stroke(ctx, [P(n, -1.3), P(n + 0.004, 0), P(n, 1.3)], '#7a6334', 0.8);
      stroke(ctx, [P(n + 0.012, -1.3), P(n + 0.016, 0), P(n + 0.012, 1.3)], 'rgba(255,246,210,0.5)', 0.6);
    }
  });
  oval(ctx, ...P(0, 0), h * 0.4, h, '#e4d3a0', '#6a5730', 0.45, Math.atan2(uy, ux));
}

const geckoTone = (() => {
  const stops = [[0, '#58b03a'], [0.12, '#5cb52f'], [0.3, '#5fb82c'], [0.5, '#63ba2e'], [0.7, '#74bf38'], [0.88, '#93c247'], [0.95, '#c2bb4c'], [1, '#c99a45']];
  return (s) => {
    let i = 0;
    while (i < stops.length - 2 && s > stops[i + 1][0]) i++;
    return mix(stops[i][1], stops[i + 1][1], ease(s, stops[i][0], stops[i + 1][0]));
  };
})();
// せなかの 赤い てん [s, 角度, 長さの 半分, はばの 半分(度)]（写真 02・06 の ならび方: 2列に ゆるく、大きさは ばらばら）
const GECKO_SPOTS = [[0.265, 98, 0.007, 7], [0.285, 74, 0.012, 13], [0.317, 104, 0.01, 11], [0.332, 78, 0.014, 15], [0.36, 58, 0.006, 6], [0.366, 97, 0.016, 13], [0.398, 72, 0.013, 14], [0.42, 100, 0.012, 14], [0.446, 80, 0.015, 13], [0.476, 98, 0.009, 13], [0.492, 74, 0.008, 9]];

const giantDayGecko = {
  group: 'gecko', level: 2, similar: ['japaneseGecko', 'tokayGecko', 'greenAnole'],
  box: [-80, -53, 81, 60],
  draw(ctx) {
    const edge = '#24481a';
    const T = memo('dayGecko', () => tube({ ...DAYGECKO, n: 150 }));
    // てまえの うでと むこうの うでは、どちらも 耳から あたま 1つぶん うしろの おなじ ところから 出る。ももも 左右 おなじ こしから（写真 06・11）。
    // むこうの 手足は せなかに かくれるので、つけねの すぐ 下から 竹を つかむ ところだけ 見せる
    const legs = memo('dayGeckoLegs', () => {
      const o = { tw: 0.58, tip: 2.1, bend: 0.05, k: 1.6 };
      const f = (c, l) => [-72, -34, 2, 36, 78].map((a, k) => [c + a, [4.2, 5.6, 6.2, 5.6, 4.2][k] * l]);
      return {
        farF: flatLeg([[-36, -17, 2.8], [-44.6, -15, 1.9], [-53.6, -17.8, 1.4]], f(206, 0.94), o),
        farH: flatLeg([[18.6, 12.6, 3.2], [27.2, 20.6, 2.1], [32.6, 29.6, 1.5]], f(40, 0.94), o),
        nearF: flatLeg([[-32, -14.6, 3.1], [-25.4, 1.6, 2.2], [-34.4, -2.6, 1.75], [-37.2, -5.4, 1.5]], f(202, 1), o),
        nearH: flatLeg([[13.4, 8.4, 3.7], [2, 20.6, 2.35], [10.6, 22, 1.8], [13.8, 21, 1.7]], f(24, 1.04), o),
      };
    });
    bamboo(ctx, [-76, -28.6], [76, 54.4], 3.3, [0.05, 0.6]);
    paintGecko(ctx, T, legs, edge);
  },
};

function paintGecko(ctx, T, legs, edge) {
  const skin = (seed) => (c, leg) => {
    // うでと ももも つぶつぶ（かげと 光を それぞれ 1つに まとめて ぬる）
    const r = seeded(seed);
    const dots = [];
    for (let i = 0; i < leg.q.length - 1; i++) {
      const [a, b] = [leg.q[i], leg.q[i + 1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let t = i === 0 ? 0.08 : 0; t < 1 + (b[2] * 0.95) / l; t += 1.05 / l) {
        const w = lerp(a[2], b[2], clamp(t));
        for (let v = -w; v <= w; v += 1.05) dots.push([lerp(a[0], b[0], t) - uy * v + (r() - 0.5) * 0.4, lerp(a[1], b[1], t) + ux * v + (r() - 0.5) * 0.4]);
      }
    }
    for (const [k, q, col] of [[0.13, 0.42, 'rgba(22,70,12,0.16)'], [-0.11, 0.32, 'rgba(214,240,130,0.34)']]) {
      c.fillStyle = col;
      c.beginPath();
      for (const [x, y] of dots) {
        c.moveTo(x + k + q, y + k);
        c.arc(x + k, y + k, q, 0, PI * 2);
      }
      c.fill();
    }
  };
  const legFill = '#64b230';
  const opt = { edge, ew: 0.5, nailLen: 0, toeFill: '#a9bd4e', shadeC: 'rgba(24,58,14,0.26)', lightC: 'rgba(240,255,190,0.24)', toeLine: 'rgba(24,58,14,0.35)' };
  for (const [k, v] of [['farF', 3], ['farH', 4]]) paintLeg(ctx, legs[k], { ...opt, fill: '#76b636', skin: skin(v) });
  for (const k of ['nearF', 'nearH']) underLeg(ctx, legs[k], legFill, edge);
  shape(ctx, T.outline, '#5cb52f', edge, 0.7);
  within(ctx, T.outline, () => {
    gradeSkin(ctx, T, geckoTone, 40);
    // わきと のどは うすい きみどり
    for (let k = 0; k < 14; k++) shape(ctx, patch(T, 0.02, 0.58, -60, 34 - k * 5.7, 18), 'rgba(206,230,120,0.078)', null);
    // 赤い てん
    const r = seeded(6);
    for (const [s, d, l, w] of GECKO_SPOTS) {
      const q = [];
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * PI * 2;
        const m = 0.82 + r() * 0.36;
        q.push(T.at(s + Math.cos(a) * l * m, d + Math.sin(a) * w * m));
      }
      shape(ctx, q, '#d3482a', 'rgba(150,40,20,0.35)', 0.5);
    }
    geckoFaceMarks(ctx, T);
    beadSkin(ctx, T, { s0: 0.13, s1: 0.98, gap: 1.5, r: 0.58, seed: 3, dark: 'rgba(22,70,12,0.24)', light: 'rgba(236,255,170,0.3)' });
    beadSkin(ctx, T, { s0: 0.01, s1: 0.13, gap: 1, r: 0.4, seed: 4, dark: 'rgba(22,70,12,0.2)', light: 'rgba(236,255,170,0.26)' });
    // しっぽの うすい わの すじ
    // （1ぽんの 細い 線に すると つぎめに 見えたので、ひろく うすい 帯に する）
    for (let k = 0; k < 13; k++) for (const w of [1.5, 0.8]) stroke(ctx, on(T, [-20, 20, 60, 100, 140, 180].map((d) => [0.56 + k * 0.03, d])), 'rgba(30,84,18,0.07)', w);
    roundness(ctx, T, { dark: 0.4, light: 0.26, top: 100, wide: 40, from: 60, tint: '16,56,10', sheen: '250,255,214' });
    // むこうの わきの まるみ
    for (const w of [5, 3.6, 2.4, 1.2]) stroke(ctx, T.up, 'rgba(16,56,10,0.09)', w);
  });
  // てまえの あしの つけねでは からだの 線を きる（線が 通ると、あしが べつの 部品に 見えた）
  rimStroke(ctx, T.outline, edge, 0.6, (p) => Math.min(...['nearF', 'nearH'].map((k) => offLimb(p, legs[k]))));
  for (const [k, v] of [['nearF', 5], ['nearH', 6]]) paintLeg(ctx, legs[k], { ...opt, fill: legFill, fade: 0.6, skin: skin(v) });
  geckoLips(ctx, T);
  rimStroke(ctx, T.outline, edge, 0.6, (p) => (Math.hypot(p[0] + 64, p[1] + 40) < 16 ? 9 : 0));
  geckoEyes(ctx, T, edge);
}

// かおの 赤: はなの あなから 目への すじ・目の うしろの みじかい すじ・ひたいの しるし（写真 02・03・06）
// あたまは てまえへ すこし かたむけて いるので、かおの 部品は どれも 角度を 18度 せなかの ほうへ ずらす（下くちびるまで 見える）
function geckoFaceMarks(ctx, T) {
  const red = '#b8321f';
  shape(ctx, [...on(T, [[0.016, 53], [0.03, 59], [0.05, 65], [0.072, 68]]), ...on(T, [[0.072, 42], [0.05, 45], [0.03, 47], [0.016, 48]])], red, 'rgba(120,24,12,0.5)', 0.3);
  shape(ctx, on(T, [[0.1, 78], [0.109, 66], [0.108, 50], [0.117, 54], [0.12, 68], [0.11, 82]]), '#c24a26', null);
  shape(ctx, on(T, [[0.044, 100], [0.05, 88], [0.062, 90], [0.056, 104], [0.062, 122], [0.05, 124]]), '#cc4427', null);
}

// くちびる: まるみの かげの あとで 描く（かげに しずむと、口の 線が ふちに まぎれて 見えなかった）。
// 上くちびるは あかるい みどりの なめらかな 板、あごの 下は 白っぽい みどり（写真 02・03・10）。口の 線は 赤い すじから はなす（くっつくと 赤い 口に 見えた）
function geckoLips(ctx, T) {
  within(ctx, T.outline, () => {
    const s = [0.004, 0.02, 0.04, 0.06, 0.08, 0.098];
    const mouth = [19, 22, 23, 22, 20, 16];
    const top = [37, 41, 42, 40, 36, 27];
    shape(ctx, [...s.map((v, i) => T.at(v, mouth[i])), T.at(0.106, 4), ...s.map((v) => T.at(v, -40)).reverse()], 'rgba(196,226,160,0.8)', null);
    shape(ctx, [...s.map((v, i) => T.at(v, top[i])), ...s.map((v, i) => T.at(v, mouth[i])).reverse()], '#8fd06c', 'rgba(44,90,30,0.35)', 0.22);
    for (let k = 0; k < 8; k++) {
      const v = 0.012 + k * 0.0105;
      stroke(ctx, on(T, [[v, 23 - k * 0.4], [v, 40 - k * 0.6]]), 'rgba(44,90,30,0.42)', 0.2);
    }
    stroke(ctx, s.map((v, i) => T.at(v, mouth[i])), '#2c5a1e', 0.5);
  });
}

function geckoEyes(ctx, T, edge) {
  // むこうがわの 目: あたまの ふちの ひくい もりあがり（まぶたの ような みどりの はだ）の 先に、目玉の くらい ふちだけ 見える（写真 10）
  const near = (s) => T.up[T.ss.findIndex((v) => v >= s)];
  const [a, b] = [near(0.068), near(0.102)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const P = (t, h) => [a[0] + ux * l * t + uy * h, a[1] + uy * l * t - ux * h];
  oval(ctx, ...P(0.5, 0.95), 1.8, 0.95, '#2a1610', edge, 0.4, Math.atan2(uy, ux));
  const hump = [near(0.058), P(0.1, 0.45), P(0.5, 1), P(0.88, 0.62), near(0.114)];
  shape(ctx, [...hump, P(0.86, -0.1), P(0.5, 0), P(0.14, -0.1)], '#478e2e', null);
  stroke(ctx, hump, edge, 0.45);
  stroke(ctx, [P(0.16, 0.2), P(0.5, 0.52), P(0.84, 0.3)], 'rgba(214,244,150,0.3)', 0.4);
  // てまえの 目: まぶたの ない 大きな 目。きみどりの ふち → 赤みの 細い わ → こい ちゃいろ → まるい 黒。わまで いれて 耳までの 3わり
  const [x, y] = T.at(0.086, 55);
  oval(ctx, x, y, 3.5, 3.25, '#b4dc62', edge, 0.4);
  oval(ctx, x, y, 2.8, 2.62, '#c24e22', null);
  oval(ctx, x, y, 2.5, 2.34, '#3a1e14', '#160b08', 0.3);
  oval(ctx, x + 0.1, y + 0.05, 1.68, 1.58, '#070404', null);
  oval(ctx, x + 0.3, y + 1.4, 1.4, 0.5, 'rgba(170,110,70,0.35)', null);
  disc(ctx, x - 0.85, y - 0.85, 0.46, 'rgba(255,255,255,0.9)');
  // はなの あなと 耳の あな
  oval(ctx, ...T.at(0.01, 52), 0.42, 0.34, '#1c3412', null);
  oval(ctx, ...T.at(0.134, 24), 0.6, 1.2, '#1c3412', 'rgba(210,235,140,0.5)', 0.3, 0.6);
}

// ---------- テグー（ミナミテグー。おもい からだで ゆっくり あるく。よこから すこし 上） ----------
// 写真で はかった 比（あたま＋どうを 100 と する）: あたま（耳まで）25、どうの 高さ 27〜29、くびと あごの たるみも どうと おなじ くらい 太い（写真 10・11）。
// 上から 見た どうの はば 27（写真 14）。まえあしの 太さ 9・長さ 28、うしろの 足（ゆびの 先まで）33（写真 10・11）。てまえの あしの あいだに 見える わきばらは あたまの 9わり（写真 10）。目は あたまの 8〜9ぶんの1で、はなさきから 6わりの ところ（写真 02・10）。
// しっぽは 写真に ぜんぶ 写って いないので、資料の 数字（あたま＋どう 40〜45cm で ぜんちょう 1〜1.3m）から ぜんちょうの 6わりに した。
// もようは うろこの 横の 列に そった 小さな 四角い てんの あつまり（写真 07・14）なので、帯を 1本の 線で 描かず、列ごとに 白い うろこを えらぶ
const TEGU = {
  path: [[-81, 9, 37.4], [-72.4, 7.6, 37], [-63, 5.4, 34.6], [-53.6, 3, 29.8], [-43, 1, 25], [-24, -1.6, 20.4], [-3, -2, 17.6], [13, 0, 14.4], [30, 4.6, 9.4], [50, 12, 5.6], [70, 17, 3.6], [90, 16, 2.6], [107, 7, 2], [118, -8, 1.6], [123, -26, 1.4]],
  arc: [[0, 0], [0.12, 24], [0.22, 44], [0.402, 88], [0.45, 99.5]],
  w: [[0, 0], [0.002, 1.6], [0.008, 2.9], [0.022, 4.2], [0.05, 5.8], [0.08, 7.6], [0.098, 9], [0.125, 8.4], [0.155, 8.4], [0.21, 10.4], [0.3, 11.8], [0.36, 10.8], [0.41, 8.8], [0.45, 7.4], [0.55, 5.6], [0.7, 3.9], [0.85, 2.3], [0.95, 1.2], [1, 0.15]],
  hu: [[0, 0], [0.002, 1.4], [0.008, 2.4], [0.022, 3.6], [0.045, 5.2], [0.06, 6.3], [0.09, 6.3], [0.118, 6], [0.15, 7.2], [0.21, 9.6], [0.3, 10.2], [0.38, 8.8], [0.45, 7], [0.55, 5.2], [0.7, 3.6], [0.85, 2.2], [0.95, 1.1], [1, 0.15]],
  hd: [[0, 0], [0.002, 1.4], [0.008, 2.6], [0.022, 3.8], [0.05, 5.6], [0.075, 7.8], [0.096, 10.6], [0.118, 11.4], [0.146, 9.6], [0.2, 11], [0.3, 11.4], [0.38, 8.8], [0.44, 6.8], [0.55, 5], [0.7, 3.4], [0.85, 2.1], [0.95, 1.1], [1, 0.15]],
  elev: 20,
};
// 白い うろこに なる わりあい（0〜1）。せなか = とぎれた 帯、わき = 1本の うすい すじ、したがわ = 大きな まだら、のど = 太い 黒い 帯が 3〜4本
function teguCream(s, d, q) {
  const wob = Math.sin(d * 0.045 + s * 30) * 0.0035 + Math.sin(d * 0.13 + s * 70) * 0.002;
  const band = 0.5 + 0.5 * Math.cos(((s + wob - 0.158) / 0.0335) * PI * 2);
  const broken = 0.5 + 0.3 * Math.sin(d * 0.09 + s * 47) + 0.2 * Math.sin(d * 0.21 - s * 81 + 1);
  if (d < 12) {
    // のどから むねは クリームに 黒い 帯、おなかの わきは くずれた まだら
    const t = s < 0.225 ? 0.5 - 0.5 * Math.cos(((s + wob * 1.6 + d * 0.0001 - 0.119) / 0.032) * PI * 2) : 0.35 + band * broken * 0.9;
    return t + (q - 0.5) * 0.5;
  }
  if (d < 21) return s > 0.15 ? 0.72 + (q - 0.5) * 0.9 : band * 0.6 + (q - 0.5) * 0.6; // わきの うすい すじ
  return band * (0.5 + broken * 0.66) + (q - 0.5) * 0.44 - 0.02;
}
// 帯の もよう: うろこの 横の 列を 1列ずつ、白い ところだけ ぬる。3つの 明るさに まとめて ぬるので 数百まいでも はやい
function teguSkin(ctx, T) {
  const rnd = seeded(15);
  const lots = [[], [], []];
  const ds = 1 / T.L;
  for (let s = 0.11; s < 0.452; s += ds) {
    const W = 1.12 / Math.max(3, (T.w(s) + T.hu(s)) / 2) / D;
    for (let d = -60 + rnd() * W; d < 190; d += W) {
      const q = rnd();
      const f = T.face(s, d);
      if (f < 0.05 || teguCream(s, d, q) < 0.53) continue;
      const l = T.light(s, d) + (rnd() - 0.5) * 0.24;
      const [x, y] = T.at(s + (rnd() - 0.5) * ds * 0.3, d);
      lots[l > 0.6 ? 2 : l > 0.36 ? 1 : 0].push([x, y, 0.46 + rnd() * 0.1, 0.2 + 0.34 * f]);
    }
  }
  lots.forEach((list, k) => {
    ctx.fillStyle = ['#a89c80', '#d0c5a5', '#ece4cb'][k];
    ctx.beginPath();
    for (const [x, y, rx, ry] of list) {
      ctx.moveTo(x + rx, y);
      ctx.ellipse(x, y, rx, ry, 0, 0, PI * 2);
    }
    ctx.fill();
  });
}
// しっぽの わ: 黒と クリームが こうごに。わの はばは 1本ずつ すこし ちがい、ふちは うろこの 列で こまかく ぎざぎざ
function teguTail(ctx, T) {
  const rnd = seeded(29);
  let s = 0.46;
  let k = 0;
  while (s < 0.985) {
    const step = lerp(0.0245, 0.019, (s - 0.43) / 0.55);
    const wide = step * (0.4 + rnd() * 0.14);
    const a = [];
    const b = [];
    for (let d = -70; d <= 116; d += 6) {
      a.push(T.at(s + (rnd() - 0.5) * 0.002, d));
      b.unshift(T.at(s + wide + (rnd() - 0.5) * 0.002, d));
    }
    poly(ctx, [...a, ...b], mix('#d2c7a6', '#e2d8b9', rnd()));
    s += step * (0.94 + rnd() * 0.12);
    k++;
  }
  // 横の うろこの 列の すじ
  ctx.beginPath();
  for (let q = 0.43; q < 0.98; q += 1.5 / T.L) on(T, [-40, 0, 40, 80, 120, 160].map((d) => [q, d])).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.strokeStyle = 'rgba(20,16,12,0.24)';
  ctx.lineWidth = 0.25;
  ctx.stroke();
}

const tegu = {
  group: 'teiid', level: 2, similar: ['gilaMonster', 'blueTongueSkink'],
  box: [-84, -41, 126, 12],
  draw(ctx) {
    const edge = '#0f0d0c';
    const T = memo('tegu', () => tube({ ...TEGU, n: 150 }));
    // まえあしと うしろあしの あいだに、あたまと おなじ くらいの わきばらが 見える（写真 10・11）。ももは どうの 高さの はんぶんより 細く、かかとは かどに。
    // ゆびは 足の はんぶんの 長さで 5本とも はなれ、まがった つめが つく（写真 07・14）
    const legs = memo('teguLegs', () => ({
      farF: flatLeg([[-44, -24, 5.2], [-43, -17.4, 3.6], [-52.6, -8.4, 2.3], [-55.4, -6.8, 1.9]], [[230, 2.8], [205, 4], [180, 4.5], [154, 4.1], [106, 3.2]], { tw: 0.62, k: 1.6 }),
      farH: flatLeg([[2, -14, 5], [15.4, -5.6, 2.4], [11.4, -3.8, 1.8]], [[222, 3], [202, 4.6], [182, 5.7], [162, 6.3], [108, 3.8]], { tw: 0.62, k: 1.6, bend: 0.08 }),
      nearF: flatLeg([[-42, -19.4, 5.9], [-34.6, -8.4, 4.1], [-39.8, 1.2, 2.6], [-42.6, 2.9, 2.2]], [[232, 3.2], [207, 4.7], [181, 5.3], [154, 4.9], [105, 3.8]], { tw: 0.7, k: 1.6 }),
      nearH: flatLeg([[4, -13.8, 5.8], [-11, -7.2, 3.7], [-0.6, 1.8, 2.3], [-6.2, 3.7, 1.9]], [[224, 3.6], [204, 5.8], [183, 7.2], [162, 8], [106, 4.7]], { tw: 0.72, k: 1.6, bend: 0.08 }),
    }));
    for (let k = 0; k < 5; k++) shape(ctx, ell(-20, 3.6, 44 - k * 4.4, 3.4 - k * 0.5, 24), 'rgba(60,44,30,0.035)', null);
    softShadow(ctx, T, 0.44, 0.97, 1.2, 0.045);
    // あしは 黒に 小さな クリームいろの 点（写真 07・11・14）
    const skin = (seed, n) => (c, leg) => {
      legScales(c, leg, seed, 1.3, (r) => mix('#1b191a', '#3a3636', r * 0.8));
      const r = seeded(seed + 50);
      for (let i = 0; i < leg.q.length - 1; i++) {
        const [a, b] = [leg.q[i], leg.q[i + 1]];
        for (let k = 0; k < n[i]; k++) {
          const t = lerp(i ? 0.02 : 0.3, 1, r());
          const v = (r() - 0.5) * 1.7;
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const w = lerp(a[2], b[2], t);
          disc(c, lerp(a[0], b[0], t) - ((b[1] - a[1]) / l) * v * w, lerp(a[1], b[1], t) + ((b[0] - a[0]) / l) * v * w, 0.32 + r() * 0.36, '#e2d9bb');
        }
      }
    };
    const opt = { edge, ew: 0.55, nail: '#4a4038', nailLen: 1.5, lightC: 'rgba(226,226,240,0.16)' };
    paintLeg(ctx, legs.farF, { ...opt, fill: '#1c1a1b', skin: skin(3, [14, 14, 4]) });
    paintLeg(ctx, legs.farH, { ...opt, fill: '#1c1a1b', skin: skin(4, [10, 14, 4]) });
    underLeg(ctx, legs.nearF, '#222021', edge);
    underLeg(ctx, legs.nearH, '#222021', edge);
    shape(ctx, T.outline, '#1d1b1c', edge, 0.8);
    within(ctx, T.outline, () => {
      scaleMesh(ctx, T, { s0: 0.11, s1: 0.43, gap: 1.5, W: 9, color: 'rgba(150,146,150,0.22)', w: 0.25 });
      teguSkin(ctx, T);
      teguTail(ctx, T);
      teguHead(ctx, T);
      roundness(ctx, T, { dark: 0.46, light: 0.24, top: 66, wide: 26, from: 40, sheen: '236,240,255' });
    });
    shape(ctx, T.outline, null, edge, 0.65);
    teguEye(ctx, T);
    paintLeg(ctx, legs.nearF, { ...opt, fill: '#222021', fade: 0.75, skin: skin(5, [22, 20, 5]) });
    paintLeg(ctx, legs.nearH, { ...opt, fill: '#222021', fade: 0.75, skin: skin(6, [26, 20, 6]) });
  },
};

const teguMouth = curve([[0, 0], [0.02, -5], [0.045, -8], [0.07, -11], [0.084, -13]]);
function teguHead(ctx, T) {
  // あたまの 上の 大きな 板（はいいろがかった ちゃいろ。はなさきは くらい）
  shape(ctx, [...on(T, [[0, 0], [0.03, -4], [0.06, -8], [0.09, -10], [0.112, 0], [0.116, 40], [0.112, 80], [0.108, 104]]), ...T.up.filter((_, i) => T.ss[i] < 0.108).reverse()], '#2a2523', null);
  headPlates(ctx, T, [[0.008, 0.013, 50], [0.0205, 0.0145, 36], [0.035, 0.0155, 32], [0.05, 0.015, 29], [0.0645, 0.0145, 25], [0.078, 0.013, 21], [0.0905, 0.0125, 18], [0.102, 0.011, 16]], {
    seed: 61, a0: -4, edge: 'rgba(16,12,10,0.85)', glow: 0.3, skip: (s, d) => d < teguMouth(s) + 18,
    color: (s, d, r) => mix(mix('#4a423c', '#a89c86', ease(s, 0.012, 0.05) * (0.55 + r[1] * 0.45)), '#2a2422', ease(s, 0.07, 0.11) * 0.55 + (r[2] > 0.86 ? 0.3 : 0)),
  });
  // 目から 耳・くびへ つづく くろい すじ
  shape(ctx, on(T, [[0.068, 38], [0.085, 34], [0.105, 34], [0.13, 42], [0.16, 48], [0.16, 34], [0.13, 24], [0.105, 16], [0.085, 20], [0.07, 26]]), '#161314', null);
  // くちびる: 白い 大きな 板が ならび、さかいは 黒い（写真 02）
  const lip = (a, b, n, s1, c) => {
    for (let k = 0; k < n; k++) {
      const [u, v] = [lerp(0.004, s1, k / n), lerp(0.004, s1, (k + 0.88) / n)];
      const e = [T.at(u, teguMouth(u) + a), T.at(v, teguMouth(v) + a), T.at(v, teguMouth(v) + b), T.at(u, teguMouth(u) + b)];
      const m = [(e[0][0] + e[2][0]) / 2, (e[0][1] + e[2][1]) / 2];
      shape(ctx, [...e.flatMap((p, i) => [p, [(p[0] + e[(i + 1) % 4][0]) / 2 + ((p[0] + e[(i + 1) % 4][0]) / 2 - m[0]) * 0.12, (p[1] + e[(i + 1) % 4][1]) / 2 + ((p[1] + e[(i + 1) % 4][1]) / 2 - m[1]) * 0.12]])], c(k), null);
    }
  };
  shape(ctx, [...on(T, [[0.002, 14], [0.03, 13], [0.06, 9], [0.086, 4]]), ...on(T, [[0.086, -60], [0.05, -70], [0.002, -60]])], '#1a1717', null);
  // 板は 上下とも 8〜9まい。クリームいろの 四角の あいだに 細い 黒い すじ（写真 02・06 の いちばん めだつ しるし）。
  // まっしろに すると 口を とじて いるのに 歯を むきだした ように 見えたので、はなさきは くすませ、板の はばを 高さと おなじ くらいに する
  lip(3, 18, 9, 0.084, (k) => ['#7c6e5b', '#a09277', '#c2b698', '#d5cbae', '#ccc1a3', '#dad0b4', '#c8bd9f', '#cfc4a6', '#a89c80'][k]);
  lip(-19, -4, 8, 0.082, (k) => ['#93866f', '#b8ac90', '#d3c9ad', '#ddd4b9', '#cfc5a8', '#dbd2b7', '#d2c8ac', '#b9ae92'][k]);
  // ほおから あごの 白くて まるい うろこ（口の おわりの 下が いちばん 大きい）
  const r = seeded(18);
  const beads = [];
  for (let k = 0; k < 900 && beads.length < 74; k++) {
    const s = 0.018 + r() * 0.108;
    const d = lerp(-72, 26, r());
    const m = teguMouth(s);
    if (d > (s < 0.086 ? m - 22 : 16) || T.face(s, d) < 0.1) continue;
    const near = Math.exp(-(((s - 0.078) / 0.02) ** 2) - (((d + 36) / 20) ** 2));
    const q = 0.55 + near * 1.1 + r() * 0.16;
    const p = T.at(s, d);
    if (beads.some(([x, y, z]) => Math.hypot(x - p[0], y - p[1]) < (z + q) * 0.98 + 0.12)) continue;
    beads.push([p[0], p[1], q, T.light(s, d)]);
  }
  for (const [x, y, q, l] of beads) {
    disc(ctx, x + q * 0.1, y + q * 0.16, q * 1.06, '#0d0b0b');
    disc(ctx, x, y, q, lit('#e9e3d0', l + 0.1));
    disc(ctx, x - q * 0.28, y - q * 0.3, q * 0.42, 'rgba(255,255,255,0.55)');
  }
  // 口の 線
  stroke(ctx, on(T, [0.001, 0.02, 0.04, 0.06, 0.074, 0.084].map((s) => [s, teguMouth(s)])), '#0d0a0a', 0.55);
  // 耳の あな
  oval(ctx, ...T.at(0.103, 22), 1, 1.7, '#080606', 'rgba(190,178,150,0.7)', 0.35, 0.15);
  // くびの たるんだ ひだ
  for (const [s0, a] of [[0.122, 0.5], [0.146, 0.4], [0.168, 0.3]]) stroke(ctx, on(T, [[s0 + 0.004, -70], [s0, -40], [s0 + 0.002, -12], [s0 + 0.008, 8]]), `rgba(8,6,6,${a})`, 0.8);
}
function teguEye(ctx, T) {
  const [x, y] = T.at(0.062, 35);
  // まぶたは 小さな うろこの うすい ふち。上まぶたは おもく、たいらに かぶさる（写真 02・06。まんまるの 目に 赤い わを つけると おもちゃに 見えた）
  shape(ctx, [[x - 1.95, y + 0.1], [x - 1.3, y - 1.1], [x, y - 1.3], [x + 1.3, y - 1], [x + 1.95, y + 0.2], [x + 1.1, y + 1.2], [x, y + 1.42], [x - 1.2, y + 1.15]], '#a89b80', '#14100e', 0.35);
  within(ctx, [[x - 1.32, y - 0.1], [x - 0.9, y - 0.8], [x, y - 0.92], [x + 0.95, y - 0.72], [x + 1.32, y + 0.05], [x + 0.8, y + 0.92], [x, y + 1.1], [x - 0.86, y + 0.86]], () => {
    oval(ctx, x, y, 1.6, 1.6, '#1a0f0b', null);
    oval(ctx, x, y + 0.02, 1.08, 1.06, '#4c2618', null);
    oval(ctx, x + 0.04, y, 0.66, 0.68, '#050303', null);
    stroke(ctx, [[x - 1.3, y - 0.6], [x, y - 0.95], [x + 1.3, y - 0.55]], 'rgba(5,3,3,0.6)', 0.45);
  });
  stroke(ctx, [[x - 1.7, y - 0.35], [x - 0.95, y - 1.05], [x + 0.1, y - 1.16], [x + 1.4, y - 0.7]], '#15100e', 0.4);
  disc(ctx, x - 0.36, y - 0.36, 0.2, 'rgba(255,255,255,0.85)');
  oval(ctx, ...T.at(0.0095, 32), 0.62, 0.46, '#0c0908', null, 0, 0.3);
}

// ---------- キシノウエトカゲ（おとなの オス。うでで むねを おこし、しっぽを むこうへ まわす。すこし 上から） ----------
// 写真で はかった 比: 目（黒い ところ）は あたまの 6ぶんの1で、はなさきから 4わり5ぶの ところ。ほおの 高さは あたまの 長さの 43%、
// うでは あたまと おなじ くらいの 長さで 太さは あたまの 29%、うろこの 1まいは あたまの 9ぶんの1（写真 01・02）。
// あたまは「あたま＋どう」の 23〜24%（写真 06）、どうの はばは 23%（上からの 写真 07）。しっぽは 写真に ぜんぶ 写って いないので、資料の 数字で ぜんちょうの 55%。
// ゆびは 5本とも ほそく はなれ、いちばん 長い ゆびは あたまの 4ぶんの1、うしろあしは それより 長い（写真 13）。おなかは 足の うらの すぐ 上。
// くびれの ない 太い つつの からだと、くさびの 形の あたま。もようでは なく、つやと うろこで 見せる
const KISHI = {
  path: [[-79, 9, 28.4], [-70, 7, 25.6], [-60, 5, 20.8], [-49, 2.4, 14.4], [-36, 0, 9.8], [-20, -2, 8.2], [-4, -1, 7.8], [10, 3, 7], [28, 9, 5.4], [45, 10, 4], [60, 4, 3], [71, -9, 2.3], [75, -26, 1.8], [68, -42, 1.4], [55, -50, 1]],
  w: [[0, 0], [0.002, 1.1], [0.008, 2.1], [0.027, 3.9], [0.05, 6], [0.074, 8.2], [0.092, 8.5], [0.112, 8], [0.15, 8.8], [0.21, 10.4], [0.29, 10.9], [0.36, 9.8], [0.42, 8], [0.47, 6.8], [0.56, 5.5], [0.7, 3.8], [0.85, 2.1], [0.95, 1], [1, 0.12]],
  hu: [[0, 0], [0.002, 1], [0.008, 1.8], [0.027, 3.2], [0.05, 4.7], [0.074, 5.4], [0.1, 5.8], [0.15, 6.6], [0.21, 7.4], [0.29, 7.6], [0.36, 7], [0.42, 6], [0.56, 4.8], [0.7, 3.3], [0.85, 1.9], [0.95, 0.9], [1, 0.12]],
  hd: [[0, 0], [0.002, 1], [0.008, 1.9], [0.027, 3.3], [0.05, 4.8], [0.074, 6.4], [0.092, 6.5], [0.115, 6.2], [0.15, 7], [0.21, 7.8], [0.29, 8], [0.36, 7.4], [0.42, 6.2], [0.56, 4.7], [0.7, 3.2], [0.85, 1.8], [0.95, 0.9], [1, 0.12]],
  elev: 30,
};
// かさなった まるい うろこ（さかなの うろこの ような ならび）。1まいずつ 色を 決め、うしろの まるい はしに 細い 線、まえの 上に つやを いれる
function glossScales(ctx, T, key, { s0, s1, gap, W, color, edge, ew = 0.3, seed = 7, shine = 0.3, dim = 1 }) {
  const { cells, arcs, dim1, dim2 } = memo(key, () => {
    const rnd = seeded(seed);
    const ds = gap / T.L;
    const cells = [];
    const arcs = [];
    const glints = [];
    let i = 0;
    for (let s = s0; s < s1; s += ds, i++) {
      const ww = typeof W === 'function' ? W(s) : W;
      for (let d = -75 + (i % 2) * ww * 0.5; d < 250; d += ww) {
        const r = rnd();
        if (T.face(s, d) < -0.06) continue;
        const P = (a, b) => T.at(s + a * ds, d + b * ww);
        const back = [P(0.35, -0.5), P(0.86, -0.36), P(1.08, 0), P(0.86, 0.36), P(0.35, 0.5)];
        const l = T.light(s, d) + (r - 0.5) * 0.1;
        cells.push([[P(-0.02, 0.47), P(-0.02, -0.47), ...back], lit(color(s, d, r), l * dim)]);
        arcs.push(back);
        if (l > 0.48) glints.push([[P(0.1, 0.22), P(0.5, 0.28), P(0.8, 0.02)], l]);
      }
    }
    const line = (f) => glints.filter((g) => f(g[1])).map((g) => g[0]);
    return { cells, arcs, dim1: line((l) => l <= 0.6), dim2: line((l) => l > 0.6) };
  });
  fillMany(ctx, cells);
  strokeMany(ctx, arcs, edge, ew);
  strokeMany(ctx, dim1, `rgba(255,250,234,${shine * 0.45})`, 0.4);
  strokeMany(ctx, dim2, `rgba(255,250,234,${shine})`, 0.5);
}
// あしの まるい うろこ（からだと おなじ かさなり方。四角い うろこだと レンガの ように 見えた）
function legRound(ctx, leg, seed, size, color) {
  const rnd = seeded(seed);
  const n = leg.q.length - 1;
  if (!leg.cells) {
    const cells = [];
    const arcs = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = [leg.q[i], leg.q[i + 1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      let k = 0;
      for (let t = 1 + (b[2] * 0.5) / l; t > (i ? -0.2 : 0.3); t -= (size * 0.62) / l, k++) {
        const w = lerp(a[2], b[2], clamp(t));
        for (let v = -w - (k % 2) * size * 0.5; v <= w + size * 0.5; v += size) {
          const x = lerp(a[0], b[0], t) - uy * v;
          const y = lerp(a[1], b[1], t) + ux * v;
          const g = Math.atan2(uy, ux);
          cells.push([ell(x, y, size * 0.62, size * 0.54, 8, g), lit(color(rnd()), 0.54 - (v / w) * 0.14 * (ux > 0 ? 1 : -1))]);
          // 線は 先の がわの まるい はしだけ（ぜんぶ かこむと 線が かさなって ぼやけた）
          // （つけねの 1列だけは ぜんぶ かこむ。からだの うろこと ならんだ とき、色の しみに 見えない ように）
          const last = i === 0 && t - (size * 0.62) / l <= 0.3;
          arcs.push((last ? [-180, -140, -100, -60, -20, 20, 60, 100, 140, 180] : [-80, -40, 0, 40, 80]).map((q) => {
            const [h, k2] = [Math.cos(q * D) * size * 0.62, Math.sin(q * D) * size * 0.54];
            return [x + ux * h - uy * k2, y + uy * h + ux * k2];
          }));
        }
      }
    }
    leg.cells = cells;
    leg.arcs = arcs;
  }
  fillMany(ctx, leg.cells);
  strokeMany(ctx, leg.arcs, 'rgba(38,24,14,0.42)', 0.25);
}
// 地の 色: せなか = オリーブいろの かかった ちゃいろ、わき = はいいろの かかった こい ちゃいろ（すじの なごりは ごく うすく）、
// おなかの よこ = うすい ちゃいろ。ほおから のど・かたの 前は あかみの ある オレンジ（写真 06・07）
function kishiColor(s, d, r) {
  const low = 1 - ease(d, -26, 6);
  const side = ease(d, 0, 14) * (1 - ease(d, 34, 50));
  let c = mix('#8b6a3e', '#9b7a4c', r);
  c = mix(c, '#604a37', side * 0.8);
  c = mix(c, '#b39c78', Math.exp(-(((d - 52) / 6) ** 2)) * 0.3 * (1 - ease(s, 0.42, 0.6)));
  c = mix(c, '#b8946e', low * 0.9);
  const red = (1 - ease(s, 0.13, 0.22)) * (1 - ease(d, 16, 50));
  return mix(c, mix('#cb552c', '#dd7442', r), red * 0.92);
}

const kishinoueSkink = {
  group: 'skink', level: 2, similar: ['japaneseSkink', 'blueTongueSkink', 'japaneseGrassLizard'],
  box: [-82, -29, 80, 16],
  draw(ctx) {
    const edge = '#2c2118';
    const T = memo('kishi', () => tube({ ...KISHI, n: 150 }));
    // 左右の うでは どちらも のどの オレンジの うしろ、おなじ ところから 出る（写真 07・13。あごの 下から 出すと、うでが あごに はえて 見えた）。
    // むこうの うしろあしは しっぽの つけねの むこうで ひざを 立て、足を うしろへ つく（写真 05・13）
    const legs = memo('kishiLegs', () => ({
      farF: flatLeg([[-41.6, -7, 3.4], [-48.4, -0.6, 2.2], [-54, 3, 1.5], [-55.6, 3.7, 1.35]], [[226, 2.7], [203, 3.8], [180, 4.2], [156, 3.9], [112, 2.8]], { tw: 0.42, k: 1.5 }),
      farH: flatLeg([[5, -8, 3.8], [13.8, -14.8, 2.4], [24.4, -13.8, 1.65], [27, -13.2, 1.4]], [[312, 3], [336, 4.6], [0, 5.6], [22, 5.6], [66, 3.2]], { tw: 0.42, k: 1.5, bend: 0.08 }),
      nearF: flatLeg([[-42.6, -8.6, 4], [-36.4, -1.4, 2.9], [-41.8, 4.4, 1.9], [-44, 5.7, 1.6]], [[228, 3.1], [205, 4.4], [180, 4.9], [154, 4.5], [106, 3.3]], { tw: 0.48, k: 1.5 }),
      nearH: flatLeg([[9, -5.4, 4.4], [-3.4, 0, 2.7], [6.6, 6.2, 1.7], [2.4, 7.8, 1.45]], [[215, 3.2], [198, 5], [180, 6.3], [161, 6.8], [108, 4]], { tw: 0.5, k: 1.5, bend: 0.08 }),
    }));
    // かげは 足の うらと しっぽの つく 高さに 1まい（おなかの 高さに おくと、からだが ういて 見えた）
    for (let k = 0; k < 6; k++) shape(ctx, ell(-20, 6.6, 42 - k * 4.4, 3 - k * 0.42, 24), 'rgba(60,44,30,0.035)', null);
    for (let k = 0; k < 4; k++) shape(ctx, ell(26, -11.6, 8 - k * 1.4, 1.5 - k * 0.24, 20), 'rgba(60,44,30,0.04)', null);
    softShadow(ctx, T, 0.42, 0.96, 1.1, 0.05);
    const skin = (seed) => (c, leg) => legRound(c, leg, seed, 1.6, (r) => mix('#866645', '#a17e5a', r));
    const opt = { edge, ew: 0.5, nail: '#3a2a1e', nailLen: 0.9, shadeC: 'rgba(40,24,12,0.26)', toeLine: 'rgba(40,24,12,0.5)' };
    paintLeg(ctx, legs.farF, { ...opt, fill: '#6a553c', skin: skin(3) });
    paintLeg(ctx, legs.farH, { ...opt, fill: '#6a553c', skin: skin(4) });
    underLeg(ctx, legs.nearF, '#86694c', edge);
    underLeg(ctx, legs.nearH, '#80684a', edge);
    shape(ctx, T.outline, '#7a6548', edge, 0.7);
    within(ctx, T.outline, () => {
      gradeSkin(ctx, T, (s) => mix('#8a5a3c', '#76624a', ease(s, 0.1, 0.2)), 10);
      glossScales(ctx, T, 'kishiScales', { s0: 0.1, s1: 0.985, gap: 1.9, shine: 0.5, dim: 0.9, W: (s) => (s < 0.5 ? 15 : s < 0.75 ? 20 : 28), color: kishiColor, edge: 'rgba(38,24,14,0.5)' });
      kishiHead(ctx, T);
      roundness(ctx, T, { dark: 0.5, light: 0.12, top: 74, wide: 28, from: 34, tint: '34,20,12' });
      // なめらかな はだの つや: せなかに そった 細い ひかり（しっぽの 先へ きえる）
      for (let k = 0; k < 10; k++) shape(ctx, patch(T, 0.1 + k * 0.006, 0.8 - k * 0.03, 66 - (9 - k), 66 + (9 - k), 36), 'rgba(255,250,232,0.06)', null);
    });
    rimStroke(ctx, T.outline, edge, 0.6, (p) => Math.min(...['nearF', 'nearH'].map((k) => offLimb(p, legs[k]))));
    paintLeg(ctx, legs.nearF, { ...opt, fill: '#86694c', fade: 0.7, skin: skin(5) });
    paintLeg(ctx, legs.nearH, { ...opt, fill: '#80684a', fade: 0.7, skin: skin(6) });
    kishiEye(ctx, T, 0.0425, 36, 1.5, '#8a5238');
  },
};

const kishiMouth = curve([[0, 0], [0.014, -3], [0.034, -7], [0.056, -12], [0.07, -17]]);
function kishiHead(ctx, T) {
  // あたまの 板は 大きく なめらか。上は ちゃいろ、はなさきと ほおは あかみの ある オレンジ。ほおの 後ろは からだの うろこに かさなって おわる
  shape(ctx, on(T, [[0, -88], [0.09, -88], [0.104, -50], [0.098, -20], [0.106, 20], [0.1, 60], [0.108, 100], [0.1, 150], [0.09, 210], [0, 210]]), '#a8552e', null);
  headPlates(ctx, T, [[0.007, 0.014, 60], [0.0205, 0.0145, 44], [0.035, 0.0155, 38], [0.0505, 0.0165, 32], [0.066, 0.016, 32], [0.0815, 0.0165, 30], [0.0965, 0.0155, 26]], {
    seed: 23, a0: -70, edge: 'rgba(70,34,16,0.36)', glow: 0.4, skip: (s, d) => d < (s < 0.076 ? kishiMouth(s) + 14 : -80),
    color: (s, d, r) => mix(mix('#8d6a44', '#a27c50', r[1]), mix('#cb552c', '#dc7040', r[2]), clamp((1 - ease(d, 22, 58)) * 0.96 + (1 - ease(s, 0.012, 0.05)) * 0.5)),
  });
  // くちびる（上は さけいろ、下あごは うすい クリームいろ）
  shape(ctx, [...on(T, [[0.001, 16], [0.022, 11], [0.045, 6], [0.07, -4]]), ...on(T, [[0.074, -90], [0.034, -90], [0.001, -80]])], '#dc8a62', null);
  shape(ctx, [...on(T, [0.001, 0.017, 0.034, 0.05, 0.068].map((s) => [s, kishiMouth(s)])), ...on(T, [[0.07, -52], [0.034, -56], [0.004, -60]])], '#ecc9a2', null);
  for (let k = 1; k < 7; k++) {
    const s = 0.002 + k * 0.0098;
    const m = kishiMouth(s);
    stroke(ctx, on(T, [[s, m + 1], [s, m + 14]]), 'rgba(110,48,24,0.4)', 0.25);
    stroke(ctx, on(T, [[s + 0.003, m - 1], [s + 0.003, m - 18]]), 'rgba(130,80,48,0.36)', 0.25);
  }
  // のどの あかみ（写真 06: ほおの うしろから のどへ いちばん こい）
  for (let k = 0; k < 12; k++) shape(ctx, patch(T, 0.056 + k * 0.002, 0.15 - k * 0.003, -88, -18 - k * 2.4, 10), 'rgba(206,78,38,0.07)', null);
  stroke(ctx, on(T, [0.0005, 0.012, 0.025, 0.041, 0.057, 0.07].map((s) => [s, kishiMouth(s)])), '#5a2a18', 0.5);
  // 耳の あな（ふくらんだ ほおの すぐ うしろ）
  oval(ctx, ...T.at(0.0965, 9), 0.7, 1.4, '#2a120a', 'rgba(230,150,110,0.6)', 0.3, 0.3);
}
function kishiEye(ctx, T, s, d, r, ring) {
  const [x, y] = T.at(s, d);
  smallEye(ctx, x, y, r, { iris: '#241612', ring, pr: 0.7 });
  oval(ctx, ...T.at(0.0055, 34), 0.42, 0.34, '#3a180e', null);
}

// こども: まうえから。からだを くねらせて はしる ところ。ほそい からだに きいろい すじが 7ほん、しっぽは 水いろ。
// 写真で はかった 比: あたま＋どう 42・しっぽ 58、どうの はばは あたま＋どうの 14〜15%、うしろあしの つけねで しっぽが いろ がわりする（写真 05）。
// 写真 05 は そっくりな イシガキトカゲの こどもかも しれない ので、ちがう ところは 資料に あわせた: いちばん 下の すじは まえあしの 前で 短く きれぎれ、しっぽは こい 青で なく 明るい 水いろ
const KISHI_KID = {
  path: [[-70, 2], [-61, -3], [-50, -11], [-37, -17], [-22, -14], [-8, -3], [6, 8], [22, 15], [40, 13], [56, 2], [66, -14], [64, -31], [52, -40], [38, -40]],
  w: [[0, 0], [0.002, 1], [0.006, 1.7], [0.014, 2.4], [0.028, 3.25], [0.045, 4.25], [0.062, 5.1], [0.076, 5.15], [0.1, 4.55], [0.14, 5], [0.2, 6], [0.28, 6.2], [0.35, 5.6], [0.42, 4.5], [0.47, 3.9], [0.56, 3.3], [0.7, 2.4], [0.85, 1.45], [0.95, 0.75], [1, 0.1]],
  hu: [[0, 0], [0.002, 0.6], [0.02, 1.8], [0.06, 3.4], [0.2, 4.6], [0.35, 4.4], [0.45, 3.4], [0.7, 2], [0.95, 0.6], [1, 0.1]],
  hd: [[0, 0], [0.002, 0.6], [0.02, 1.8], [0.06, 3.2], [0.2, 4.4], [0.35, 4.2], [0.45, 3.2], [0.7, 2], [0.95, 0.6], [1, 0.1]],
  lift: [[0, 2], [0.1, 2], [0.4, 0.4], [1, 0]],
  elev: 78, sun: [-0.4, 0.8, -0.3],
};
// 水いろの しっぽ: つけねは 青みどり → 明るい 水いろ → 先は すこし こく
function kidTone(s) {
  if (s < 0.4) return '#211a15';
  if (s < 0.5) return mix('#211a15', '#2b8f9a', ease(s, 0.4, 0.5));
  return s < 0.66 ? mix('#2b8f9a', '#45aee2', ease(s, 0.5, 0.62)) : mix('#45aee2', '#3594d6', ease(s, 0.72, 1));
}
const KID_LINE = '#ecdf9c';
const kishiKid = {
  box: [-73, -43, 72, 27],
  draw(ctx) {
    const edge = '#120d0a';
    const T = memo('kishiKid', () => tube({ ...KISHI_KID, n: 150 }));
    const legs = memo('kishiKidLegs', () => {
      const L = (s, j, fan, l, tw) => {
        const h = heading(T, s);
        return legShape(T, j.map((p) => beside(T, s, ...p)), fan.map(([a, m]) => [h + a, m * l]), { tw });
      };
      return {
        nF: L(0.142, [[3, 0, 4, 2.4], [10, -3.4, 3.2, 1.65], [15.4, 3.6, 1.2, 1.15]], [[42, 3], [16, 4.6], [-6, 5.2], [-26, 4.6], [-52, 3.2]], 1, 0.4),
        fF: L(0.142, [[-3, 0, 4, 2.4], [-10, -1.4, 3.2, 1.65], [-14.4, 6.6, 1.2, 1.15]], [[-34, 3], [-8, 4.7], [12, 5.2], [32, 4.6], [60, 3.2]], 1, 0.4),
        nH: L(0.395, [[2.6, 0, 3.6, 2.8], [10.6, 5, 3.2, 1.9], [17.4, -2.6, 1.2, 1.2]], [[-104, 3.4], [-76, 5], [-56, 6.6], [-36, 7], [-2, 4.2]], 1, 0.42),
        fH: L(0.395, [[-2.6, 0, 3.6, 2.8], [-11, 1.6, 3.2, 1.9], [-15.6, -8.6, 1.2, 1.2]], [[62, 3.4], [92, 5], [114, 6.6], [134, 7], [166, 4.2]], 1, 0.42),
      };
    });
    softShadow(ctx, T, 0.1, 0.96, 1.25, 0.04);
    const flecks = (seed) => (c, leg) => {
      legRound(c, leg, seed, 1.15, (r) => mix('#241c17', '#4a3e34', r));
    };
    const opt = { edge, ew: 0.42, fill: '#2c231d', nail: '#1a120d', nailLen: 0.9, shadeC: 'rgba(8,5,3,0.3)', lightC: 'rgba(236,226,200,0.14)', skin: null };
    ['nF', 'fF', 'nH', 'fH'].forEach((k, i) => paintLeg(ctx, legs[k], { ...opt, skin: flecks(11 + i) }));
    shape(ctx, T.outline, '#211a15', edge, 0.6);
    within(ctx, T.outline, () => {
      gradeSkin(ctx, T, kidTone, 12);
      glossScales(ctx, T, 'kidScales', {
        s0: 0.09, s1: 0.985, gap: 1.45, W: (s) => (s < 0.5 ? 17 : s < 0.75 ? 24 : 34), seed: 12, shine: 0.13, ew: 0.22, edge: 'rgba(6,5,8,0.42)', dim: 0.8,
        color: (s, d, r) => mix(kidTone(s), s > 0.46 ? '#8fdcf4' : '#43372c', r * 0.3),
      });
      headPlates(ctx, T, [[0.009, 0.017, 46], [0.0255, 0.017, 38], [0.0425, 0.018, 32], [0.06, 0.018, 30], [0.078, 0.019, 28], [0.0955, 0.0165, 26]], { seed: 9, a0: -20, edge: 'rgba(5,4,3,0.55)', glow: 0.1, color: (s, d, q) => mix('#2a1f16', '#4a3624', (1 - ease(s, 0.03, 0.09)) * 0.7 + q[1] * 0.2) });
      kidLines(ctx, T);
      roundness(ctx, T, { dark: 0.3, light: 0.1, top: 100, wide: 34, from: 60 });
      for (const w of [3.4, 2.4, 1.4]) stroke(ctx, T.up, 'rgba(8,8,14,0.09)', w);
      // しっぽの つや（なめらかな うろこ）
      for (let k = 0; k < 8; k++) shape(ctx, patch(T, 0.44 + k * 0.008, 0.96 - k * 0.03, 104 - (8 - k) * 1.8, 104 + (8 - k) * 1.8, 30), 'rgba(236,252,255,0.06)', null);
    });
    shape(ctx, T.outline, null, edge, 0.5);
    // 目は あたまの よこの 面に うまり、上は まゆの うろこが かぶさる（写真 05・13。ふちの 外に 出すと、ビーズを はりつけた ように 見えた）
    for (const d of [40, 141]) {
      const [x, y] = T.at(0.043, d);
      const a = Math.atan2(T.at(0.06, d)[1] - T.at(0.028, d)[1], T.at(0.06, d)[0] - T.at(0.028, d)[0]);
      const v = d < 90 ? 1 : -1; // あたまの 外がわ
      const [nx, ny] = [-Math.sin(a) * v, Math.cos(a) * v];
      // まぶたの うすい ふち（くろい あたまの 中で 目の 場所が わかる ように、外がわだけ 細く）
      oval(ctx, x + nx * 0.1, y + ny * 0.1, 1.34, 0.92, '#a08c64', 'rgba(5,4,3,0.6)', 0.18, a);
      oval(ctx, x, y, 1.15, 0.78, '#0b0706', '#120d0a', 0.25, a);
      disc(ctx, x - 0.3 + nx * 0.2, y - 0.1 + ny * 0.2, 0.18, 'rgba(255,255,255,0.85)');
      const E = (p, q) => [x + Math.cos(a) * p + nx * q, y + Math.sin(a) * p + ny * q];
      shape(ctx, [E(-1.35, -0.1), E(-0.7, -0.34), E(0.2, -0.38), E(1.3, -0.12), E(0.7, -0.95), E(-0.6, -1)], '#2b2017', 'rgba(5,4,3,0.6)', 0.18);
    }
    for (const d of [48, 132]) oval(ctx, ...T.at(0.0065, d), 0.26, 0.22, '#0b0706', null);
  },
};
// 7ほんの きいろい すじ: まんなか 1・その そと 2・わき 2・いちばん 下 2（まえあしの 前では きれぎれ）。
// まんなかの すじは くびで 2つに わかれて、はなさきへ つづく。しっぽの つけねで 青に とけて きえる
function kidLines(ctx, T) {
  const band = (pts, hw) => {
    const [a, b] = [[], []];
    for (const [s, d, k = 1] of pts) {
      const h = (hw * k) / Math.max(1.4, (T.w(s) + T.hu(s)) / 2) / D;
      a.push(T.at(s, d - h));
      b.unshift(T.at(s, d + h));
    }
    return [...a, ...b];
  };
  const run = (s0, s1, d0, d1, n = 18) => Array.from({ length: n + 1 }, (_, i) => [lerp(s0, s1, i / n), lerp(d0, d1, i / n) + Math.sin(i * 1.7 + d0) * 0.5, i === 0 ? 0.6 : 1]);
  const all = [
    [run(0.088, 0.47, 90, 90), 0.42],
    [[[0.09, 90, 1], [0.075, 83, 1], [0.052, 74, 1], [0.03, 72, 0.9], [0.012, 78, 0.6]], 0.34],
    [[[0.09, 90, 1], [0.075, 97, 1], [0.052, 106, 1], [0.03, 108, 0.9], [0.012, 102, 0.6]], 0.34],
    [[[0.02, 48, 0.6], [0.043, 57, 0.8], [0.065, 55, 1], ...run(0.09, 0.47, 62, 64)], 0.42],
    [[[0.02, 132, 0.6], [0.043, 124, 0.8], [0.065, 125, 1], ...run(0.09, 0.47, 114, 111)], 0.42],
    [[[0.055, 22, 0.7], ...run(0.075, 0.46, 34, 40)], 0.42],
    [[[0.06, 146, 0.7], ...run(0.075, 0.46, 134, 129)], 0.4],
    [run(0.16, 0.41, 14, 17), 0.46],
    [run(0.16, 0.41, 154, 149), 0.36],
  ];
  // きれぎれの すじ（あたまと まえあしの あいだ）
  for (const [a, b] of [[0.074, 0.085], [0.093, 0.105], [0.112, 0.122], [0.13, 0.142]]) {
    all.push([run(a, b, 8, 11, 3), 0.46], [run(a + 0.003, b + 0.002, 158, 155, 3), 0.36]);
  }
  // しっぽでは 青に とけて いく（すじの 色を うすく する グラデーション）
  const p = T.at(0.38, 90);
  const q = T.at(0.47, 90);
  const g = ctx.createLinearGradient(p[0], p[1], q[0], q[1]);
  g.addColorStop(0, KID_LINE);
  g.addColorStop(0.5, 'rgba(178,220,190,0.7)');
  g.addColorStop(1, 'rgba(120,214,226,0)');
  for (const [pts, hw] of all) shape(ctx, band(pts, hw), g, null);
}

export const SPECIES = { shingleback, rainbowAgama, giantDayGecko, tegu, kishinoueSkink };
export const MARK_POINTS = {
  shingleback: [[-4, -14], [58, 10], [-29.6, -2], [-19, -19]],
  rainbowAgama: [[-58, -37], [-26, -22], [60, -2], [-42, -16]],
  giantDayGecko: [[-8, -11], [-65.6, -43], [-42, -8], [-54.9, -34.6, 1]],
  tegu: [[-20, -24], [-58.5, -22.5], [-36, -6], [50, -1]],
  kishinoueSkink: [[-61, -16], [-20, -11], [20, -3], [-1, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
shingleback.alt = { ...shingleThreat, marks: [[0, 0, -10], [1, 48, 0, 1], [3, -14, -17]] };
kishinoueSkink.alt = { box: kishiKid.box, draw: kishiKid.draw, marks: [[2, -20, -14]] };
