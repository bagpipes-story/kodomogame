// catalog/herp12.js — はちゅうるい・りょうせいるいの ずかん画（v0.51.0 で 足した 20種の うち 5種: パンケーキガメ・アカアシガメ・
// オーストラリアナガクビガメ・トマトガエル・クシイモリ）。きまりは catalog/herp.js の 先頭。
// 組み方（こうら・ひふ・あし・つや）は OKを もらって いる 近い 種類から（インドホシガメ・ケヅメリクガメ＝herp7.js、セマルハコガメ・
// アイゾメヤドクガエル・シリケンイモリ＝herp9.js）。りんかくと すがたは 5種とも はじめから 決めた（色を かえた だけの 絵に しない）。
// この 5種は 写真を 開けなかった（しらべる サイトが つながらない・ことわられた）ので、文の 説明と 大きさの 数だけで たしかめて ある

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, sprinkle, snake,
} from '../draw.js';
import { groundShadow, claw, pebbles } from './dino.js';

// ---------- 部品（herp7.js・herp9.js から うつした もの。あちらでは その ファイルだけの 部品なので ここに 同じ ものを おく） ----------

// むこうがわの あし（blob の all: true の 形）を こい 色で ぬる（herp9.js の farFill と 同じ）
function farFill(ctx, parts, fill, edge, k = 2.2, step = 0.6) {
  for (const s of blob(parts, { k, step, all: true })) shape(ctx, s, fill, edge, 0.45);
}

// しっぽ・くびの ような ながい 部分を blob の 部品に する（herp9.js の tailParts と 同じ）
function tailParts(spine, widths, { n = 16, k0 = 3, k1 = 0.4 } = {}) {
  const c = resample(spine, n);
  const wAt = (t) => {
    const x = t * (widths.length - 1);
    const i = Math.min(widths.length - 2, Math.floor(x));
    return widths[i] + (widths[i + 1] - widths[i]) * (x - i);
  };
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const r0 = wAt(i / (n - 1)) / 2;
    const r1 = Math.max(0.15, wAt((i + 1) / (n - 1)) / 2);
    out.push({ c: [c[i][0], c[i][1], r0, c[i + 1][0], c[i + 1][1], r1], k: i === 0 ? k0 : k1 });
  }
  return out;
}

// 芯に そった 帯の 形（herp9.js の bandShape と 同じ）
function bandShape(spine, w, { n = 20, wob = 0, seed = 1 } = {}) {
  const c = resample(spine, n);
  const rnd = seeded(seed);
  const wAt = (t) => {
    const x = t * (w.length - 1);
    const i = Math.min(w.length - 2, Math.floor(x));
    return w[i] + (w[i + 1] - w[i]) * (x - i);
  };
  const up = [];
  const dn = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l;
    const ny = (b[0] - a[0]) / l;
    const h = wAt(i / (n - 1)) / 2;
    const j1 = 1 + (rnd() - 0.5) * wob;
    const j2 = 1 + (rnd() - 0.5) * wob;
    up.push([c[i][0] - nx * h * j1, c[i][1] - ny * h * j1]);
    dn.push([c[i][0] + nx * h * j2, c[i][1] + ny * h * j2]);
  }
  return [...up, ...dn.reverse()];
}

// ふぞろいな まだらの 形（herp9.js の patch と 同じ）
function patch(cx, cy, rx, ry, rot, rnd, n = 9, amp = 0.3) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + rnd() * 0.3;
    const k = 1 + (rnd() - 0.5) * 2 * amp;
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}

// カメの こうら（よこから・すこし 上から 見る）。せつめいは herp4.js の shellModel
function shellModel({ x0, L, base, Wm, Hm, uh = 0.45, p = 2.2, q = 2, e = 0.7, tilt = 14, keels = [], frontLift = 0, rearLift = 0, prof = null }) {
  const th = (tilt * PI) / 180;
  const ct = Math.cos(th);
  const st = Math.sin(th);
  const W = (u) => Wm * Math.max(0, 1 - Math.abs(2 * u - 1) ** p) ** (1 / p);
  const H = (u) => {
    if (prof) return Hm * prof(u); // 高さの 形を じかに 決める（パンケーキガメの 円ばん）
    const d = Math.min(1, u < uh ? (uh - u) / uh : (u - uh) / (1 - uh));
    return Hm * Math.max(0, 1 - d ** q) ** (1 / q);
  };
  const knob = (u, at, lo) => {
    for (let i = 0; i < at.length - 1; i++) if (u >= at[i] && u <= at[i + 1]) return lo + (1 - lo) * Math.sin((PI * (u - at[i])) / (at[i + 1] - at[i]));
    return lo;
  };
  const B = (u) => base - frontLift * Math.max(0, 1 - u / 0.3) ** 2 - rearLift * Math.max(0, (u - 0.7) / 0.3) ** 2;
  const hgt = (u, f) => {
    const c = Math.max(0, Math.cos(f));
    let h = H(u) * c ** e;
    for (const k of keels) h += k.h * Math.exp(-(((f - k.f) / k.w) ** 2)) * Math.min(1, H(u) / (Hm * 0.5)) * (k.at ? knob(u, k.at, k.lo ?? 0.5) ** (k.pw ?? 1) : 1);
    return h;
  };
  const P = (u, f) => [x0 + u * L, B(u) - hgt(u, f) * ct + W(u) * Math.sin(f) * st];
  const dens = (uvs, n = 6, closed = true) => {
    const out = [];
    const m = uvs.length;
    for (let i = 0; i < (closed ? m : m - 1); i++) {
      const a = uvs[i];
      const b = uvs[(i + 1) % m];
      for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    if (!closed) out.push(uvs[m - 1]);
    return out;
  };
  const NF = 64;
  const fsil0 = (u) => {
    let best = 0;
    let by = Infinity;
    for (let i = 0; i <= NF; i++) {
      const f = -PI / 2 + (PI * i) / NF;
      const y = P(u, f)[1];
      if (y < by) { by = y; best = f; }
    }
    return best;
  };
  const NT = 160;
  const ftab = Array.from({ length: NT + 1 }, (_, i) => fsil0(i / NT));
  const fsil = (u) => {
    const x = Math.max(0, Math.min(1, u)) * NT;
    const i = Math.min(NT - 1, Math.floor(x));
    return ftab[i] + (ftab[i + 1] - ftab[i]) * (x - i);
  };
  const NU = 56;
  const us = [];
  for (let i = 0; i <= NU; i++) us.push((1 - Math.cos((PI * i) / NU)) / 2);
  const top = us.map((u) => P(u, fsil0(u)));
  const bot = us.map((u) => P(u, PI / 2));
  const outline = [...top, ...bot.slice(1, -1).reverse()];
  const vis = (u, f) => f >= fsil(u) - 0.02;
  const poly = (uvs, n = 6) => dens(uvs, n).map(([u, f]) => P(u, f));
  const seam = (ctx, uvs, color, w, n = 8) => {
    let run = [];
    for (const [u, f] of dens(uvs, n, false)) {
      if (vis(u, f)) run.push(P(u, f));
      else {
        if (run.length > 1) stroke(ctx, run, color, w);
        run = [];
      }
    }
    if (run.length > 1) stroke(ctx, run, color, w);
  };
  return { P, W, H, B, hgt, fsil, vis, outline, top, bot, poly, seam, dens, x0, L, us };
}

// リクガメの ひらたい つめ: 足の 前の ふちに 1本ずつ はなして ならべる（まるい つぶを よせて ならべると、つけた ビーズに 見えた）。
// x, y = いちばん 前の つめの つけね、n = 本数、sz = 大きさ。うしろの つめほど 足の 横へ まわるので、下を むく
function flatClaws(ctx, x, y, n, sz, col) {
  for (let i = n - 1; i >= 0; i--) {
    const bx = x + i * sz * 1.02;
    const by = y + Math.min(i, 2) * sz * 0.2;
    const a = PI * (0.84 - i * 0.05);
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    const Q = (t, m) => [bx + ux * t * sz - uy * m * sz, by + uy * t * sz + ux * m * sz];
    shape(ctx, [Q(-0.1, -0.4), Q(0.62, -0.34), Q(1.12, -0.05), Q(1.1, 0.12), Q(0.6, 0.38), Q(-0.1, 0.4), Q(-0.24, 0)], col, 'rgba(26,18,10,0.75)', 0.32);
    stroke(ctx, [Q(0.1, -0.12), Q(0.8, -0.06)], 'rgba(255,248,228,0.4)', sz * 0.14);
  }
}

// 芯に そった 帯（herp9.js の bandOf と 同じ）
const bandOf = (spine, widths, n = 28) => snake(spine, widths, n).outline;

// イモリの 足: てのひらから ゆびへ なめらかに ひろがる 1つの りんかく（あしの 先に ほそい 棒の ゆびを さすと、小枝や 鳥の あしを つけた ように
// 見えた）。ゆびは つけねが ふとく、先へ ほそい。wr = 手くびの 手前の 点（てのひらと あしの さかいを かくす）
function newtFoot(ctx, wr, palm, r, tips, w, fill, edge, dir = [palm[0] - wr[0], palm[1] - wr[1]]) {
  const parts = [{ c: [wr[0], wr[1], r * 0.86, palm[0], palm[1], r] }];
  for (const [x, y] of tips) {
    const m = [palm[0] + (x - palm[0]) * 0.3, palm[1] + (y - palm[1]) * 0.3];
    parts.push({ c: [m[0], m[1], w, x, y, w * 0.42], k: 1.1 });
  }
  const out = blob(parts, { step: 0.4 });
  shape(ctx, out, fill ?? lgrad(ctx, wr[0], wr[1], palm[0], palm[1], ['#42352c', '#4a3b30', '#524235']), null); // てのひらは あしと 同じ 色から はじめる
  // 手くびの うえは 線を 引かず、あしへ つづける（dir = 線を 引く がわの むき）
  edgeWhere(ctx, out, ([x, y]) => (x - wr[0]) * dir[0] + (y - wr[1]) * dir[1] > 0, edge, 0.5);
}

// イモリの ぬれた つや（herp9.js の wetShine と 同じ）
function wetShine(ctx, body, line, glints, a = 1) {
  within(ctx, body, () => {
    stroke(ctx, line, `rgba(255,255,255,${0.13 * a})`, 2.8);
    stroke(ctx, line, `rgba(255,255,255,${0.5 * a})`, 0.55);
    for (const g of glints) {
      stroke(ctx, g, `rgba(255,255,255,${0.16 * a})`, 1.6);
      stroke(ctx, g, `rgba(255,255,255,${0.55 * a})`, 0.5);
    }
  });
}

// ---------- リクガメの 部品（パンケーキガメ・アカアシガメで つかう） ----------

// 0〜1 を n こに 分けた 数の 列
const fsN = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);

// こうらの 下の ふちの 高さ（x の ところ）。あしや くびの うろこを こうらの 下から ならべる ため
function rimAt(S, x) {
  let best = S.bot[0];
  for (const q of S.bot) if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q;
  return best[1];
}

// 板 1まいの 形（u0〜u1・f0〜f1 の まるみの ある 四角を、中心 (cu, cf) へ s ばいに ちぢめた もの）。見えない むこうがわは こうらの ふちに よせる
function scuteLoop(S, u0, u1, f0, f1, s, cu, cf, r, jit = 0.08, n = 18, pw = 0.6) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * PI * 2;
    const c = Math.cos(a);
    const q = Math.sin(a);
    const j = 1 + (r() - 0.5) * jit;
    const u = cu + (c < 0 ? cu - u0 : u1 - cu) * s * Math.sign(c) * Math.abs(c) ** pw * j;
    const f = cf + (q < 0 ? cf - f0 : f1 - cf) * s * Math.sign(q) * Math.abs(q) ** pw * j;
    pts.push(S.P(u, Math.max(f, S.fsil(u))));
  }
  return pts;
}

// あしの 前の 面の かさなる うろこ（かわらの ように ひらたく、上の 列が 下の 列に かぶさる。先は 下 前を むく）。
// 1まいずつ はなれた つやつやの 玉に すると、イクラや 木の実を はりつけた ように 見えたので、すきまも 光も 入れず、
// くらい 線は 下の ふちだけに ほそく 引く。まんなかは 大きく、はしは 小さく、色も 1まいずつ すこし かえる。
// J = あしの 関節、t0〜t1 = あしの 長さの どこから どこまで、us = 前の ふち（1）から うしろ（-1）への いち
function tiles(ctx, J, { t0, t1, rows, us, w, tones, line, seed, skip = null }) {
  const r = seeded(seed);
  const len = [];
  for (let i = 0; i < J.length - 1; i++) len.push(Math.hypot(J[i + 1][0] - J[i][0], J[i + 1][1] - J[i][1]));
  const all = len.reduce((a, b) => a + b, 0);
  for (let row = rows - 1; row >= 0; row--) {
    let d = (t0 + ((t1 - t0) * row) / (rows - 1)) * all;
    let i = 0;
    while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const q = d / len[i];
    const [ax, ay, ar] = J[i].map((v, k) => v + (J[i + 1][k] - v) * q);
    const dx = (J[i + 1][0] - J[i][0]) / len[i];
    const dy = (J[i + 1][1] - J[i][1]) / len[i];
    const l = Math.hypot(dx, dy + 0.42);
    const px = dx / l; // うろこの 先の むき（あしに そって 下 前へ、すこし 真下に よせる）
    const py = (dy + 0.42) / l;
    const step = us[1] - us[0];
    for (const u0 of us) {
      const u = u0 + (row % 2 ? step / 2 : 0) + (r() - 0.5) * 0.08;
      if (u > 1) continue;
      const x = ax - dy * ar * u;
      const y = ay + dx * ar * u + (r() - 0.5) * 0.5;
      if (skip && skip(x, y)) continue;
      const big = 0.72 + 0.46 * Math.exp(-(((u - 0.32) / 0.42) ** 2));
      const a = w * big * (0.9 + r() * 0.22);
      const h = w * 0.94 * (0.86 + 0.14 * big) * (0.92 + r() * 0.16);
      const aw = a * (u > 0.6 ? 0.9 : 1.12); // 前の ふちでは よこから 見えるので はばが せまい
      const Q = (m, n) => [x + py * m * aw + px * n * h, y - px * m * aw + py * n * h];
      const c = tones[Math.floor(r() * tones.length)];
      const sk = (r() - 0.5) * 0.3;
      shape(ctx, [Q(-0.98, -0.5), Q(-0.5, -0.78), Q(0.5, -0.78), Q(0.98, -0.5), Q(0.92, 0.12), Q(0.42 + sk, 0.6), Q(sk, 0.74), Q(-0.46 + sk, 0.58), Q(-0.94, 0.1)], c, null);
      stroke(ctx, [Q(-0.98, -0.3), Q(-0.94, 0.1), Q(-0.46 + sk, 0.58), Q(sk, 0.74), Q(0.42 + sk, 0.6), Q(0.92, 0.12), Q(0.98, -0.3)], line, 0.42);
    }
  }
}

// アカアシガメの 赤い うろこ: たての 形（はばが 広く、下の ふちが まるく とがる）を ななめの 列に ならべ、上の 列が 下の 列に すこし かぶさる。
// まっすぐな 辺の 六角に したら、こまや シールを はった ように 見え、まるい つぶに したら イクラに 見えた。
// 1まいの 中で 色を かえ（つけねは くらい ひふの 色 → まっか → 下の ふちは だいだい）、くらい 線は 下の ふちだけに 引く。
// うろこと うろこの あいだには くろい ひふが 少し 見える（資料:「かさならないか、ほんの すこし かさなる」。すきまなく つめると けがや ほのおに 見えた）。
// list = [あしの 長さの どこか（0〜1）, 前の ふち（1）から うしろ（-1）, 大きさ, 赤の こさ（1 = まっか、0 = ひふの 色）]。上の ものほど あとに 描く
function redScales(ctx, J, list, w, dim = 0) {
  const len = [];
  for (let i = 0; i < J.length - 1; i++) len.push(Math.hypot(J[i + 1][0] - J[i][0], J[i + 1][1] - J[i][1]));
  const all = len.reduce((a, b) => a + b, 0);
  const mix = (a, b, t) => a.map((v, i) => Math.round((v + (b[i] - v) * t) * (1 - dim)));
  const rgb = (c) => `rgb(${c.join(',')})`;
  const r = seeded(12202);
  for (const [t, u, k, red] of list.slice().sort((a, b) => b[0] - a[0])) {
    let d = t * all;
    let i = 0;
    while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const q = d / len[i];
    const [ax, ay, ar] = J[i].map((v, m) => v + (J[i + 1][m] - v) * q);
    const dx = (J[i + 1][0] - J[i][0]) / len[i];
    const dy = (J[i + 1][1] - J[i][1]) / len[i];
    const l = Math.hypot(dx, dy + 0.3);
    const [px, py] = [dx / l, (dy + 0.3) / l]; // 先の むき（つま先へ）
    const x = ax - dy * ar * u;
    const y = ay + dx * ar * u;
    const a = w * k * (u > 0.7 ? 0.8 : 1); // 前の ふちでは よこから 見えるので はばが せまい
    const h = w * k * 0.8; // たてより よこが ながい
    const sk = (r() - 0.5) * 0.24;
    const Q = (m, n) => [x + py * m * a + px * n * h, y - px * m * a + py * n * h];
    const pts = [Q(-0.8, -0.72), Q(0, -0.95), Q(0.8, -0.72), Q(1.02, -0.1), Q(0.72, 0.5), Q(sk, 0.98), Q(-0.72, 0.5), Q(-1.02, -0.1)];
    const hue = r();
    const g = lgrad(ctx, ...Q(0, -0.95), ...Q(sk, 0.98), [rgb(mix([64, 44, 36], [120, 26, 16], red)), rgb(mix([74, 58, 48], [206 + hue * 16, 42 + hue * 14, 24], red)), rgb(mix([84, 66, 54], [228 + hue * 10, 72 + hue * 30, 34 + hue * 8], red))]);
    shape(ctx, pts, g, null);
    stroke(ctx, [Q(-1.02, -0.1), Q(-0.72, 0.5), Q(sk, 0.98), Q(0.72, 0.5), Q(1.02, -0.1)], 'rgba(24,8,6,0.85)', 0.42);
    stroke(ctx, [Q(-0.62, 0.3), Q(sk * 0.7 - 0.1, 0.66), Q(0.4, 0.5)], `rgba(255,196,160,${0.12 + 0.14 * red})`, 0.4);
  }
}

// ---------- パンケーキガメ（よこから・左むき・ほんの すこし 上から 見て、いわばを のぼる ような 大またで あるく） ----------
// 資料の 数字: こうら 15〜18cm。いちばん 大きな メスで 長さ 17.7・はば 13.1・高さ 4.0cm（高さは 長さの 0.23）。リクガメで いちばん ひらたい。
// 円ばんの 形: まんなかの 6わりは ほぼ まっすぐで、まえと うしろは うすい ふち（厚さの 3ぶんの1）へ なだらかに 下がる。
// はしまで 厚くて まるいと、パンや まくらが つくえの あしに のった ように 見えた。まえの ふちは すこし もちあがる
// （うしろの ふちの 小さな くぼみは、こうらが かけて いる ように 見えたので 描かない）。
// 板は うすい きいろの まんなかを こい ちゃいろの 帯が かこみ、まんなかから 帯へ うすい きいろの すじが 出て、さかいへ むかって きえる（インドホシガメの ほしに しない）。
// ふちの 板は こい ところと きいろが かわるがわる。
// 上から 見る 角度は 13度（真横だと もようが 線に なり、もっと 上からだと ひらたく 見えない）。
// あしは ひじと ひざを まげて 前後に 大きく ひらく。くびは ほとんど よこへ のばし、しっぽは ごく みじかい（くびを 上げて
// 前へ ふみだす アカアシガメと、かげの 形を わける ため）
const pancakeProf = (u) => {
  const d = Math.abs(2 * u - 1);
  const s = Math.max(0, (d - 0.56) / 0.44);
  const k = 1 - 0.05 * Math.min(1, d / 0.56) ** 2 - 0.62 * s * s * (3 - 2 * s);
  return k * Math.min(1, (1 - d) / 0.035) ** 0.5;
};
const PANCAKE = (() => {
  const G = 35;
  const S = shellModel({ L: 124, Wm: 44, Hm: 13.6, prof: pancakeProf, p: 2.15, e: 0.6, tilt: 12, frontLift: 1.8, rearLift: -0.6, x0: -51, base: 0 });
  const nearF = [[-34, 6, 7.6], [-37, 16.6, 6.6], [-52.6, 28, 5.2]];
  const farF = [[-20, 6, 6.6], [-13.6, 16.6, 5.6], [-19, 27.4, 4.7]];
  const nearH = [[48, 6, 9], [44.6, 16, 7.8], [55.6, 28, 6.2]];
  const farH = [[30, 6, 7.4], [24, 16.6, 6.2], [17.4, 27.4, 5.4]];
  return {
    G, S, nearF, farF, nearH, farH,
    vU: [0.02, 0.2, 0.4, 0.61, 0.81, 0.98],
    cU: [0.05, 0.28, 0.51, 0.74, 0.95],
    mU: [0.02, 0.1, 0.19, 0.275, 0.365, 0.45, 0.535, 0.625, 0.71, 0.8, 0.89, 0.98],
    hd: [2.4, 7.4], // あたまの 絵（目・口・うろこ）を ずらす 量
    neck: [
      // くび（みじかく ふとい。ほとんど よこへ のばす。ほそく 長く すると、ひらたい こうらと あわせて 池の カメに 見えた）
      ...tailParts([[-38, 5.4], [-50, 4.4], [-58, 2.4], [-65, 0.8]], [14.6, 13, 11.6, 10.8], { n: 9, k0: 5, k1: 0.6 }),
      { e: [-71.2, -1.2, 8.8, 6.1, 0.1], k: 3 }, // あたま（中くらい）
      { e: [-78, -0.2, 4.6, 4.5, 0.05], k: 2.4 }, // はなさき
      { e: [-72.6, 2.6, 7, 3.1, 0.08], k: 2 }, // あご
      { p: [[-80.6, -1.6], [-83, -0.2], [-83.6, 2], [-82.8, 3.4], [-80.6, 2.4]], k: 1 }, // うわくちばしの 先（すこし かぎ）
    ],
    get skin() {
      return [
        { e: [8, 6, 46, 5] },
        ...this.neck,
        ...chain(nearF, 3),
        { c: [-50, 25.4, 5.2, -59.4, 32, 2.8], k: 3 }, // すねの 前の ふちを つま先まで 1本の 線で つなぐ（足首で だんが つくと、足を べつに つけた ように 見えた）
        { e: [-56, 32, 7.2, 2.7, 0.04], k: 2.4 },
        ...chain(nearH, 3.2),
        { e: [54, 32, 6.8, 2.8, 0], k: 2.4 }, // うしろの 足は ゾウの ような みじかい まる足。かかとを うしろへ 出さない（長い かかとが 出ると、つめが あしの 内がわに ついて いる ように 見えた）
        ...tailParts([[50, 7], [62, 7.6], [72, 9.8], [78.4, 14.4]], [8, 7.4, 5.4, 1.4], { n: 10, k0: 2, k1: 0.4 }), // しっぽ: みじかいが、こうらの うしろへ 見える ところまで 出す
        { p: [[-86, 34.8], [90, 34.8], [90, 52], [-86, 52]], cut: true, k: 2 },
      ];
    },
    far: [...chain(farF, 2.8), { e: [-22.4, 30.6, 7.8, 2.8, 0], k: 2.6 }, ...chain(farH, 2.8), { e: [15.4, 30.6, 6.6, 2.8, 0], k: 2.6 }, { p: [[-50, 33], [60, 33], [60, 52], [-50, 52]], cut: true, k: 2 }],
  };
})();

// パンケーキガメの こうら（あるく 絵と いわの すきまの 絵で 同じ）
function pancakeShell(ctx, T, edge) {
  const S = T.S;
  const { vU, cU, mU } = T;
  const fV = 0.6;
  const fM = 1.3;
  const sh = S.outline;
  shape(ctx, sh, lgrad(ctx, -20, -18, 20, 14, ['#7c5429', '#694521', '#523418']), null);
  within(ctx, sh, () => {
    // 板 1まい: つやの ない きいろっぽい ちゃいろの まんなか（板の はばの 4わり）と、そこから こい ちゃの 帯へ ひろがって きえる すじ。
    // すじは つけねが ひろく 先が ほそい くさび形で、長さも 太さも 1本ずつ かえ、ぐるりと 10本 くらい 出す。すじの あいだにも こい すじを 入れる。
    // まんなかを なんだんも あかるく ぼかして すじの 先を まっすぐ 切ったら でんきゅうや 花火に 見え、太さの おなじ すじを 6本だけ
    // 出したら クモや ダニに 見えた。くろい 地に くっきりした ほしの インドホシガメとも、この ぼんやりした 色で わける
    const scute = (u0, u1, f0, f1, seed, big) => {
      const r = seeded(seed);
      const cu = (u0 + u1) / 2 + (r() - 0.5) * (u1 - u0) * 0.14;
      const cf = (f0 + f1) / 2 + (r() - 0.5) * (f1 - f0) * 0.12;
      const at = (a, t) => {
        // かどの まるい 四角の まわりを 角度 a で まわる 点（t = 0 まんなか、1 板の ふち）
        const c = Math.cos(a);
        const q = Math.sin(a);
        const m = Math.max(Math.abs(c), Math.abs(q)) ** 0.8;
        const u = cu + ((c < 0 ? cu - u0 : u1 - cu) * c * t) / m;
        return S.P(u, Math.max(cf + ((q < 0 ? cf - f0 : f1 - cf) * q * t) / m, S.fsil(u)));
      };
      const ray = (a, da, t0, t1, rgb, al) => {
        const p = at(a, t0);
        const b = at(a, t1);
        const g = lgrad(ctx, ...p, ...b, [`rgba(${rgb},${al})`, `rgba(${rgb},${al * 0.8})`, `rgba(${rgb},${al * 0.45})`, `rgba(${rgb},0)`]);
        shape(ctx, [[...at(a - da, t0), 1], at(a - da * 0.32, t1), at(a + da * 0.32, t1), [...at(a + da, t0), 1]], g, null);
      };
      const n = 9 + Math.floor(r() * 3);
      const a0 = r() * PI;
      const as = Array.from({ length: n }, (_, i) => a0 + ((i + (r() - 0.5) * 0.6) / n) * PI * 2);
      for (const a of as) ray(a, 0.09 + r() * 0.24, big * 0.7, 0.85 + r() * 0.5, '192,150,80', 0.6 + r() * 0.3);
      shape(ctx, scuteLoop(S, u0, u1, f0, f1, big, cu, cf, r, 0.12, 16, 0.6), '#b0874a', null);
      for (const a of as) ray(a + PI / n, 0.03 + r() * 0.05, big * (0.6 + r() * 0.4), 1, '66,42,20', 0.5);
    };
    let sd = 12101;
    for (let i = 0; i < 5; i++) scute(vU[i] + 0.006, vU[i + 1] - 0.006, -fV + 0.03, fV - 0.03, sd++, [0.36, 0.4, 0.37, 0.41, 0.36][i]);
    for (let i = 0; i < 4; i++) scute(cU[i] + 0.006, cU[i + 1] - 0.006, fV + 0.02, fM - 0.02, sd++, [0.38, 0.37, 0.41, 0.38][i]);
    // ふちの 板: 地は きいろっぽい ちゃいろで、板の さかいに そって こい ちゃの くさび形（上が ひろく 下へ ほそい。1まいごとに
    // はばと かたむきを かえる）。きいろい 四角を 1まいに 1つ 入れると、バスの まどの 列に 見えた
    const rr = seeded(12120);
    const rimBand = [...fsN(26).map((t) => S.P(0.005 + t * 0.99, fM)), ...fsN(26).reverse().map((t) => S.P(0.005 + t * 0.99, PI / 2 + 0.12))];
    shape(ctx, rimBand, lgrad(ctx, -50, 0, 70, 0, ['#c89e50', '#d8b468', '#c89c4e']), null);
    for (let i = 0; i < 12; i++) {
      const u = mU[i];
      const a = 0.004 + rr() * 0.008;
      const b = 0.014 + rr() * 0.034; // さかいの うしろがわへ のびる こい 帯（はばは ばらばら）
      const lean = (rr() - 0.4) * 0.016;
      const k = 0.55 + rr() * 0.5;
      const cl = (x) => Math.max(0.002, Math.min(0.998, x));
      const m = (fM + PI / 2) / 2;
      shape(ctx, [S.P(cl(u - a), fM - 0.02), S.P(cl(u + b), fM - 0.02), S.P(cl(u + b * (0.5 + k / 2) + lean), m), S.P(cl(u + b * k + lean), PI / 2 + 0.1), S.P(cl(u - a), PI / 2 + 0.1)], '#66441f', null);
    }
    const line = 'rgba(44,26,10,0.9)';
    for (const f of [fV, -fV, fM]) S.seam(ctx, fsN(30).map((t) => [0.02 + t * 0.96, f]), line, 0.8);
    for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.8);
    for (const u of cU.slice(1, -1)) S.seam(ctx, [[u, fV], [u - 0.012, fM]], line, 0.8);
    for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2]], line, 0.7);
  });
  volume(ctx, sh, { dark: 0.2, wide: 3.4, light: 0.14 });
  shape(ctx, sh, null, edge, 0.65);
}

// パンケーキガメの からだ（ひふ・あたま・まえあし・うしろあし）と こうら。T = すがた（あるく・すきま）
function pancakeBody(ctx, T) {
  const S = T.S;
  const edge = '#33230f';
  const nail = '#b8976a';
  const crease = 'rgba(70,46,14,0.4)';
  for (const [n, L] of blob(T.far, { k: 3, step: 0.6, all: true }).entries()) {
    const [lx0, , lx1, ly1] = bbox(L);
    shape(ctx, L, lgrad(ctx, lx0, 0, lx1, 0, ['#a5844a', '#8e703c', '#735828']), null);
    within(ctx, L, () => {
      // むこうの あしにも うすい うろこと しわ（ただの 板の 柱に 見せない）
      const r = seeded(12125 + n);
      for (let i = 0; i < 26; i++) {
        const x = lx0 + 2 + r() * (lx1 - lx0 - 4);
        const y = 11 + r() * (ly1 - 14);
        stroke(ctx, [[x - 1.3, y - 0.3], [x - 0.2, y + 0.6], [x + 1.2, y - 0.2]], 'rgba(50,34,12,0.34)', 0.4);
      }
      ctx.fillStyle = vgrad(ctx, 6, 20, ['rgba(30,18,4,0.5)', 'rgba(30,18,4,0)']);
      ctx.fillRect(lx0 - 2, 4, lx1 - lx0 + 4, 18);
    });
    shape(ctx, L, null, edge, 0.45);
  }
  for (const [x, y] of T.farNails) flatClaws(ctx, x, y, 3, 1.9, '#7a6238');
  // おなかの こうら（うすい きいろの ほそい 帯。こうらの すぐ 下）
  const plas = S.bot.filter(([x]) => x > S.x0 + 16 && x < S.x0 + S.L - 16).map(([x, y]) => [x, y - 2]);
  const lo = plas.map(([x, y]) => [x, y + 4.4]).reverse();
  shape(ctx, [...plas, ...lo], vgrad(ctx, 6, 13, ['#7a5c2c', '#dcc27c', '#c4a45c']), edge, 0.5);
  const body = blob(T.skin, { k: 4, step: 0.7 });
  shape(ctx, body, vgrad(ctx, -8, T.G, ['#d8b468', '#c69e52', '#a88242']), null);
  within(ctx, body, () => {
    sprinkle(ctx, [[-88, -10], [-60, -10], [-46, 12], [-88, 12]], 60, 0.4, 'rgba(86,56,16,0.42)', 12130);
    // くびの しわ
    for (const [x, y, h] of [[-52.6, 4.4, 5.4], [-56.8, 3.4, 5.2], [-61, 2.2, 4.8]]) stroke(ctx, [[x + 0.6, y - h * 0.8], [x - 0.5, y], [x + 0.6, y + h * 0.8]], 'rgba(86,56,16,0.4)', 0.5);
    // うしろあしの うろこ（ごく うすく、ひふの 上に すこし）と ひざの しわ
    if (T.nearH) {
      const r = seeded(12132);
      for (let i = 0; i < 34; i++) {
        const x = 33 + r() * 30;
        const y = 12 + r() * 18;
        stroke(ctx, [[x - 1.5, y - 0.4], [x - 0.2, y + 0.7], [x + 1.4, y - 0.2]], 'rgba(86,56,16,0.34)', 0.42);
      }
      for (const l of [[[36.4, 14.6], [40.4, 17], [46.4, 16.4]], [[37.4, 18.6], [42, 20.2], [47.6, 18.8]], [[50, 28.4], [54.6, 27], [60.6, 27.4]]]) stroke(ctx, l, crease, 0.55);
    }
    // まえあしの ひじの しわ
    for (const l of T.elbow) stroke(ctx, l, crease, 0.55);
    // こうらの ふちの 下の かげ
    const rim = S.bot.map(([x, y]) => [x, y + 1.6]);
    stroke(ctx, rim, 'rgba(30,18,4,0.24)', 4.6);
    stroke(ctx, rim, 'rgba(30,18,4,0.3)', 2);
  });
  pebbles(ctx, body, 12133, { dens: 60, r: 0.42, light: 'rgba(255,244,210,0.2)', dark: 'rgba(80,52,16,0.18)' });
  volume(ctx, body, { dark: 0.18, wide: 3, light: 0.12 });
  shape(ctx, body, null, edge, 0.55);
  // まえあしの かさなる うろこ
  within(ctx, body, () => tiles(ctx, T.nearF, { t0: 0.3, t1: 0.94, rows: T.rows ?? 7, us: [0.84, 0.36, -0.12], w: 1.9, tones: ['#d8b468', '#cfa95c', '#dfbf78'], line: 'rgba(90,60,20,0.6)', seed: 12131, skip: (x, y) => y < rimAt(S, x) + 3 }));
  for (const [x, y, n] of T.nearNails) flatClaws(ctx, x, y, n, 2.2, nail);
  // あたまの 上の 大きな うろこの さかい・口・はなの あな・目
  ctx.save();
  ctx.translate(...T.hd);
  for (const l of [[[-79, -10.8], [-76.4, -12.8], [-73, -13.6]], [[-73.6, -14], [-72.8, -11.6]], [[-70.6, -13], [-68, -12], [-66.6, -9.4]]]) stroke(ctx, l, 'rgba(86,56,16,0.45)', 0.45);
  stroke(ctx, [[-85.4, -4.6], [-83.4, -5], [-79.6, -4.7], [-75, -4.3], [-70.6, -3.6]], 'rgba(50,32,10,0.85)', 0.55);
  disc(ctx, -83.6, -8.6, 0.42, '#2a1c08');
  mEye(ctx, -77.6, -9.6, 1.75, { iris: '#4a3216', pupil: 'round', pr: 0.58, ring: 'rgba(30,20,6,0.9)' });
  stroke(ctx, [[-79.4, -11.6], [-77.6, -12.2], [-75.8, -11.7]], 'rgba(60,40,12,0.45)', 0.5);
  ctx.restore();
  pancakeShell(ctx, T, edge);
}
Object.assign(PANCAKE, {
  farNails: [[-28.8, 31], [10.2, 31]],
  nearNails: [[-61, 32.2, 5], [48.6, 32.4, 4]],
  elbow: [[[-36, 21.4], [-33.4, 18.6], [-31.6, 15]], [[-39.6, 22.8], [-36.6, 20], [-34.4, 16.4]]],
});
const pancakeTortoise = {
  group: 'tortoise', level: 2, similar: ['starTortoise', 'sulcataTortoise'],
  box: [-86, -16, 80, 38],
  draw(ctx) {
    groundShadow(ctx, -64, 64, PANCAKE.G + 0.2);
    pancakeBody(ctx, PANCAKE);
  },
};

// 2まいめ（いわの すきまに かくれる ところ）: あしを よこへ まげて はらを 下の いわに ちかづけ、上の いわが こうらに ほとんど ふれる 高さの
// よこの さけめに はいって いる。外に 出て いるのは あたまと まえあし だけで、こうらの うしろの 3ぶんの1は 手前の いわに かくれる
// （天じょうを 高く して からだを ぜんぶ 見せたら、ほらあなを あるいて いる だけに 見え、かくれて いる ように 見えなかった）
const PANCAKE_LOW = (() => {
  const nearF = [[-35, 5, 7.2], [-42.6, 11, 6], [-53, 17, 4.6]];
  const farF = [[-26, 4, 6], [-30, 10, 5], [-38.6, 15.6, 4]];
  const farH = [[30, 5, 7], [22, 10, 5.4], [14, 15.6, 4.2]];
  return {
    ...PANCAKE,
    G: 19.6,
    rows: 5,
    nearF, farF, nearH: null, farH,
    skin: [
      { e: [8, 5, 46, 5] },
      ...PANCAKE.neck,
      ...chain(nearF, 3),
      { c: [-51, 16, 4.4, -61, 19.8, 2], k: 3 },
      { e: [-57, 19.6, 7, 2.3, 0], k: 2.2 },
      { p: [[-80, 21.6], [90, 21.6], [90, 52], [-80, 52]], cut: true, k: 2 },
    ],
    far: [...chain(farF, 2.8), { e: [-41.6, 18, 6, 2, 0], k: 2 }, ...chain(farH, 2.8), { e: [11.6, 18, 7, 2, 0], k: 2 }, { p: [[-60, 19.8], [60, 19.8], [60, 52], [-60, 52]], cut: true, k: 2 }],
    farNails: [[-46.4, 18], [6, 18]],
    nearNails: [[-61.6, 19.6, 5]],
    elbow: [[[-38, 14.6], [-35.6, 12.6], [-34, 10.4]]],
  };
})();
// いわの 面: 角は のこし、ふちだけ 3だんに ぼかした うすい 面（くっきり した 多角形だと おりがみに 見えて カメの やわらかい ぬりと あわず、
// まるく ぼかしすぎると パンや ねんどに 見えた）
function softFace(ctx, pts, rgb, a = 0.3) {
  const cx = pts.reduce((m, p) => m + p[0], 0) / pts.length;
  const cy = pts.reduce((m, p) => m + p[1], 0) / pts.length;
  for (const k of [1.06, 1, 0.94]) shape(ctx, pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k, 1]), `rgba(${rgb},${a})`, null);
}
// いわば: 1つの 大きな いわに、左へ あいた よこの さけめが ある。上と 下が 右で つながった ひとつの りんかくに する
// （上の いわを べつの かたまりに して 右から かぶせたら、下の いわから ういて 見え、カメを のみこむ 口や 貝にも 見えた）。
// さけめは 右へ ほそい すじに なって つづく（ふかい 口の あなに 見せない）
const pancakeCrack = {
  box: [-92, -47, 98, 46],
  draw(ctx) {
    shape(ctx, ell(4, 43.4, 92, 2.4, 36), 'rgba(70,58,44,0.12)', null);
    // さけめの おくの かべ（いわの 色の まま、おくへ いくほど くらい。左の はしは いわの ふちで とめて、白い ところへ 色を もらさない）
    const cave = [[-29, -20], [-25, -12], [-27.4, -3], [-23.6, 6], [-26, 14], [-23, 21], [60, 24], [60, -22]];
    shape(ctx, cave, lgrad(ctx, -28, 0, 46, 0, ['#c0b094', '#a08f72', '#6c5b44', '#4c3f2f']), '#7e7464', 0.6);
    within(ctx, cave, () => shape(ctx, [[-40, -24], [62, -24], [62, -8], [10, -9], [-40, -13]], vgrad(ctx, -20, -8, ['rgba(50,38,24,0.5)', 'rgba(50,38,24,0)']), null));
    const rock = [
      // 下の いわの 左から、上の 面を 右へ
      [-89, 25, 1], [-80, 21.4], [-64, 20, 1], [-40, 19.4, 1], [-14, 19.8, 1], [14, 19, 1], [36, 19.8], [40.6, 16],
      // 手前の いわ（こうらの うしろを かくす）を のぼって、天じょうを 左へ
      [43, 9, 1], [40.6, 1.6, 1], [43, -6, 1], [39.4, -13.4], [31, -16.8, 1], [12, -17.8, 1], [-8, -17.4, 1], [-26, -18.8, 1], [-37, -18.4],
      // 上の いわの 左の はしと 上の 面
      [-41, -21, 1], [-39.6, -27, 1], [-42.6, -31.6], [-35, -36.6, 1], [-18, -39, 1], [-2, -43.8], [24, -44.6, 1], [44, -42.6], [60, -38.6, 1], [76, -33, 1], [84, -24], [90.4, -12, 1], [89, 2.6, 1], [94, 12], [92.4, 23, 1], [96, 32], [90, 41.6],
      [60, 43.8, 1], [24, 42.4, 1], [-14, 44, 1], [-50, 42.4, 1], [-80, 43], [-88, 37, 1],
    ];
    const joint = [[39, 1.8], [50, 3.6], [60, 2.2], [70, 5], [80, 3.8], [91, 6]]; // さけめの つづき
    shape(ctx, rock, vgrad(ctx, -44, 44, ['#d9cdb8', '#c4b69e', '#a99a81']), null);
    within(ctx, rock, () => {
      softFace(ctx, [[-41, -32], [-34, -38], [-16, -40], [-2, -45], [4, -34], [-20, -30]], '240,232,214', 0.26);
      softFace(ctx, [[-2, -45], [26, -46], [46, -44], [52, -33], [22, -30], [4, -34]], '250,243,228', 0.24);
      softFace(ctx, [[46, -44], [62, -40], [78, -34], [70, -24], [52, -33]], '214,202,180', 0.2);
      softFace(ctx, [[78, -34], [92, -12], [90, 3], [74, 2], [70, -24]], '132,116,92', 0.2);
      softFace(ctx, [[-42, -30], [-20, -30], [4, -34], [22, -30], [52, -33], [44, -22], [40, -12], [30, -16], [-36, -17]], '112,96,72', 0.18);
      softFace(ctx, [[52, -33], [70, -24], [74, 2], [56, 1], [42, 0], [44, -22]], '224,213,192', 0.2);
      softFace(ctx, [[42, 3], [58, 4], [90, 5], [96, 20], [76, 22], [58, 25], [41, 17]], '196,184,162', 0.2);
      softFace(ctx, [[76, 22], [94, 22], [97, 33], [91, 44], [72, 44], [66, 33]], '118,102,78', 0.18);
      softFace(ctx, [[-89, 25], [-64, 19], [40, 18], [58, 25], [30, 27.6], [-6, 26.4], [-40, 28.4], [-72, 27]], '246,239,223', 0.26);
      softFace(ctx, [[-91, 26], [-72, 27], [-58, 36], [-64, 45], [-90, 44]], '124,108,84', 0.17);
      softFace(ctx, [[-72, 27], [-40, 28.4], [-26, 37], [-34, 45], [-64, 45], [-58, 36]], '206,195,174', 0.2);
      softFace(ctx, [[-40, 28.4], [-6, 26.4], [6, 36], [-4, 45], [-34, 45], [-26, 37]], '134,118,93', 0.15);
      softFace(ctx, [[-6, 26.4], [30, 27.6], [40, 36], [32, 45], [-4, 45], [6, 36]], '218,207,186', 0.2);
      softFace(ctx, [[30, 27.6], [58, 25], [76, 22], [66, 33], [72, 44], [32, 45], [40, 36]], '118,102,78', 0.15);
      // ほそい ひびと、さけめの つづき
      for (const l of [[[-34, -30], [-22, -30.6], [-8, -33.4], [4, -33]], [[46, -42], [51, -34], [49, -26]], [[-40, 28.6], [-33, 33], [-35, 40]], [[31, 28], [38, 34], [36, 41]], [[60, 25], [74, 22.4], [84, 23.4]]]) {
        stroke(ctx, l, 'rgba(84,70,50,0.42)', 0.6, false);
        stroke(ctx, l.map(([x, y]) => [x + 0.5, y + 0.8]), 'rgba(255,250,236,0.4)', 0.5, false);
      }
      shape(ctx, bandShape(joint, [2.6, 2, 1.4, 1, 0.6], { n: 22, wob: 0.4, seed: 12143 }), 'rgba(58,46,32,0.85)', null);
      stroke(ctx, joint.slice(1).map(([x, y]) => [x, y + 1.4]), 'rgba(255,250,236,0.4)', 0.6);
      const r = seeded(12141);
      // 地衣類（いわに つく うすい まだら）は 小さな かけらを よせて つくる
      for (const [x, y, s, c] of [[-26, -34, 4.6, 'rgba(160,162,104,0.5)'], [60, -14, 5, 'rgba(236,230,202,0.6)'], [82, 30, 5, 'rgba(160,162,104,0.45)'], [-62, 36, 4.6, 'rgba(236,230,202,0.55)'], [20, 37, 4.4, 'rgba(160,162,104,0.4)']]) {
        for (let i = 0; i < 9; i++) shape(ctx, patch(x + (r() - 0.5) * s * 2.6, y + (r() - 0.5) * s * 1.2, s * (0.2 + r() * 0.34), s * (0.14 + r() * 0.2), r() * PI, r, 9, 0.4), c, null);
      }
    });
    sprinkle(ctx, rock, 420, 0.42, 'rgba(92,78,58,0.3)', 12142);
    sprinkle(ctx, rock, 260, 0.38, 'rgba(255,252,240,0.4)', 12144);
    volume(ctx, rock, { dark: 0.12, wide: 3.2, light: 0.08 });
    shape(ctx, rock, null, '#7e7464', 0.65);
    // カメは 下の いわの 上の 面に のせて 描く（いわの うしろに 描くと、あしの うらが いわの ふちで きれて、すこし ういて 見えた）。
    // かげも 上の 面の 中だけに おとす。天じょうと 手前の いわの ところは 形で くりぬいて、いわの おくへ 入れる
    within(ctx, rock, () => {
      for (const [x, y, w, h] of [[-55, 21.4, 15, 1.7], [-55, 21.2, 10, 1.1], [-34, 20.4, 12, 1.2], [6, 20.4, 30, 1.6]]) shape(ctx, ell(x, y, w, h, 24), 'rgba(60,46,28,0.24)', null);
    });
    const lip = [[36, 19.8, 1], [40.6, 16], [43, 9, 1], [40.6, 1.6, 1], [43, -6, 1], [39.4, -13.4], [31, -16.8, 1]]; // 手前の いわの ふち（rock と 同じ 点）
    const open = [[-92, 30, 1], [30, 30, 1], ...lip, [12, -17.8, 1], [-8, -17.4, 1], [-26, -18.8, 1], [-37, -18.4, 1], [-92, -22, 1]];
    within(ctx, open, () => {
      pancakeBody(ctx, PANCAKE_LOW);
      // こうらの うしろは いわの おくへ むかって くらくなり、ふちの すぐ よこは ほそく いちばん くらい
      // （あかるい ままだと、こうらが いわの ふちで きれて いる ように 見えた）
      within(ctx, [[-29, -20, 1], [-29, 14, 1], [-20, 19.6, 1], [60, 19.6, 1], [60, -22, 1]], () => {
        ctx.fillStyle = lgrad(ctx, 14, 0, 43, 0, ['rgba(30,20,10,0)', 'rgba(30,20,10,0.2)', 'rgba(30,20,10,0.6)', 'rgba(30,20,10,0.9)']);
        ctx.fillRect(14, -20, 36, 42);
        for (const w of [6, 4, 2]) stroke(ctx, lip, 'rgba(20,12,6,0.4)', w);
        // 天じょうの かげ
        stroke(ctx, [[-26, -18.8], [-8, -17.4], [12, -17.8], [31, -16.8]], lgrad(ctx, -28, 0, -6, 0, ['rgba(20,12,6,0)', 'rgba(20,12,6,0.22)']), 5);
      });
    });
    stroke(ctx, [...lip, [12, -17.8, 1]], '#5e5242', 0.7);
  },
};

// ---------- アカアシガメ（よこから・左むき・くびを のばして 前へ ふみだす） ----------
// 資料の 数字: こうら 30〜40cm。こうらは ひくく ながい かまぼこ形（長さが 高さの 2ばい くらい。上は ひらたく、まえと うしろは きゅうに おちて まるい）。
// つるりと して こぶは ない（インドホシガメの こぶ・ガラパゴスゾウガメの 高い ドームに しない）。色は くろ〜こい こげちゃで、
// 板 1まいずつの まんなかに きいろ〜うすい オレンジの ぼんやりした もようが 1つ（すじは 出さない）、ふちの 板の 下にも 小さく 1つずつ。
// ひふは くろっぽく、まえあしの 前の 面に 大きな まっかな うろこが ならぶ（いちばんの 目じるし。資料に「かさならないか、ほんの すこし
// かさなる」と あるので、上の 列の 先だけ かぶせ、あいだに くろい ひふを のこす。すきまなく かさねたら、けがの 血や ほのお・花びらに 見えた）。うしろあしと しっぽにも すこし。
// あたまは くろっぽく、ひたい・目の うしろ・ほおに きいろ〜オレンジの うろこ。あごは くろい。
// くびは 前 上へ のばし、てまえの まえあしは 大きく 前へ ふみだす（赤い うろこの 面が よく 見える むき）。あしは 太い 柱の 形で、
// てまえの うしろあしは うしろへ けりだす。しっぽは みじかく 太く、こうらの 下に よせる
const REDFOOT = (() => {
  const G = 41;
  const S = shellModel({ x0: -52, L: 128, base: 7, Wm: 36, Hm: 49, uh: 0.52, p: 2.6, q: 2.7, e: 0.62, tilt: 11, frontLift: 5, rearLift: 2.4 });
  const nearF = [[-33, 12, 11.4], [-49.6, 21.6, 10], [-59.6, 34, 8.4]];
  const farF = [[-20, 10, 9.6], [-13, 23, 8.6], [-13.6, 34.6, 7.6]];
  const nearH = [[50, 11, 12.6], [55.6, 23.6, 10.4], [65.6, 34.6, 8.8]];
  const farH = [[36, 10, 10.4], [25, 23.4, 9], [20.6, 34.6, 7.8]];
  return {
    G, S, nearF, farF, nearH, farH,
    skin: [
      { e: [10, 10, 48, 9] },
      // くび（ながめに 前 上へ のばす。つけねは 太い）
      ...tailParts([[-40, 8], [-54, 1.6], [-65, -8], [-72, -16]], [21, 16.4, 13.8, 13], { n: 10, k0: 6, k1: 0.6 }),
      // あたま（ながめで かどばる: ひたいは ひらたく、うわくちばしの 先は 下へ かぎに まがる）
      { p: [[-66, -19.6], [-73.4, -25.4], [-84.6, -27.2], [-90, -25.2], [-94.4, -21.4], [-96.2, -17.6], [-95.6, -13.6], [-92.8, -15], [-90.6, -12.6], [-84, -10.6], [-75, -10.4], [-68, -13]], k: 3 },
      ...chain(nearF, 4),
      { c: [-57, 31, 8.2, -68, 37.6, 3.2], k: 3 }, // すねの 前の ふちを つま先まで なめらかに
      { e: [-62, 37.8, 10, 3.2, 0], k: 3 },
      ...chain(nearH, 4),
      { e: [67.4, 38, 10.6, 3.2, 0], k: 3 },
      ...tailParts([[66, 9], [74.6, 13], [81.4, 20]], [11, 8, 2], { n: 8, k0: 2, k1: 0.4 }), // しっぽ: 先が 細い 三角。うしろあしから はなして 出す
      { p: [[-90, 40.8], [90, 40.8], [90, 56], [-90, 56]], cut: true, k: 2.2 },
    ],
    far: [...chain(farF, 3.4), { e: [-15, 37, 8.8, 2.8, 0], k: 2.4 }, ...chain(farH, 3.4), { e: [19, 37, 9.2, 2.8, 0], k: 2.4 }, { p: [[-50, 39.6], [60, 39.6], [60, 56], [-50, 56]], cut: true, k: 2 }],
  };
})();

const redFootTortoise = {
  group: 'tortoise', level: 2, similar: ['galapagosTortoise', 'boxTurtle', 'starTortoise', 'spottedTurtle'],
  box: [-99, -46, 83, 44],
  draw(ctx) {
    const T = REDFOOT;
    const S = T.S;
    const edge = '#120d0a';
    const nail = '#a48a68';
    const amber = ['#ffd070', '#f2a030', '#d47a1c'];
    groundShadow(ctx, -72, 78, T.G + 0.4);
    // むこうの あし
    for (const [n, L] of blob(T.far, { k: 3.4, step: 0.6, all: true }).entries()) {
      const [lx0, , lx1, ly1] = bbox(L);
      shape(ctx, L, lgrad(ctx, lx0, 0, lx1, 0, ['#382e28', '#2c2420', '#1e1815']), null);
      within(ctx, L, () => {
        const r = seeded(12201 + n);
        for (let i = 0; i < 24; i++) {
          const x = lx0 + 2 + r() * (lx1 - lx0 - 4);
          const y = 16 + r() * (ly1 - 19);
          stroke(ctx, [[x - 1.7, y - 0.4], [x - 0.2, y + 0.7], [x + 1.6, y - 0.2]], 'rgba(150,130,110,0.2)', 0.45);
        }
        if (lx0 < 0) redScales(ctx, T.farF, [[0.5, 0.66, 0.8, 1], [0.54, 0.1, 0.9, 1], [0.64, 0.74, 0.9, 1], [0.68, 0.2, 1, 1], [0.78, 0.7, 0.9, 1], [0.82, 0.16, 0.9, 1], [0.91, 0.56, 0.7, 1]], 2.9, 0.24);
        ctx.fillStyle = vgrad(ctx, 10, 26, ['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)']);
        ctx.fillRect(lx0 - 2, 6, lx1 - lx0 + 4, 24);
      });
      shape(ctx, L, null, edge, 0.45);
    }
    flatClaws(ctx, -22.4, 37, 3, 2.3, '#6e5c46');
    flatClaws(ctx, 11.4, 37, 3, 2.3, '#6e5c46');
    // おなかの こうら（きいろっぽく、くろい しみ）
    const plas = S.bot.filter(([x]) => x > S.x0 + 14 && x < S.x0 + S.L - 14).map(([x, y]) => [x, y - 2]);
    const band = [...plas, ...plas.map(([x, y]) => [x, y + 9.4]).reverse()];
    shape(ctx, band, vgrad(ctx, 10, 23, ['#2c2014', '#8a6a34', '#c89e54', '#a88040']), edge, 0.5);
    // ひふ
    const body = blob(T.skin, { k: 5, step: 0.8 });
    shape(ctx, body, vgrad(ctx, -27, T.G, ['#4a3e36', '#3a302a', '#2a221e']), null);
    within(ctx, body, () => {
      // ひふの うろこの つぶ（くびは こまかい）
      pebbles(ctx, body, 12210, { dens: 130, r: 0.55, light: 'rgba(170,148,124,0.24)', dark: 'rgba(4,2,0,0.34)' });
      // くびの しわ: くびを よこぎる やわらかい まがった ひだ（ひふより すこし あかるい 太めの すじと、すぐ うしろの かげ）。
      // あかるくて まっすぐな ほそい 線は、ひっかききずや わらに 見えた
      const fold = seeded(12211);
      for (const [x, y, dx, dy] of [[-49, 3.4, -4, 8], [-54.6, 0.8, -4.6, 6.8], [-59.4, -2.8, -5, 5.4], [-64, -7.4, -5.2, 4.4], [-68, -12, -5.2, 3.6]]) {
        const b = 1.6 + fold() * 0.8;
        const l = [[x - dx * 0.8, y - dy * 0.86], [x - dx * 0.4 + b * 0.4, y - dy * 0.3 + b * 0.5], [x + dx * 0.2 + b * 0.4, y + dy * 0.36 + b * 0.5], [x + dx * 0.8, y + dy * 0.9]];
        shape(ctx, bandShape(l, [0.3, 1.7, 2.1, 1.5, 0.3], { n: 14 }), 'rgba(96,82,70,0.5)', null);
        shape(ctx, bandShape(l.map(([a, c]) => [a + 1.1, c + 0.5]), [0.2, 0.9, 1.1, 0.8, 0.2], { n: 14 }), 'rgba(0,0,0,0.36)', null);
      }
      // うしろあしの しわ
      for (const l of [[[45, 21], [52, 23], [62, 20.6]], [[48, 26], [56, 28], [65, 25]], [[57, 34], [65, 34.4], [73, 32]]]) stroke(ctx, l, 'rgba(0,0,0,0.4)', 0.7);
      // あたまの きいろ〜オレンジの うろこ（ひたい・目の うしろ・ほお・はなの 上。ばらばらの 大きさの 面）
      const r = seeded(12205);
      const orange = ['#ffb458', '#f0801e', '#cc5a14'];
      for (const [x, y, a, b, rot, c] of [
        [-84.4, -25.4, 4.4, 1.6, 0.04, amber], [-76, -25, 3.2, 1.7, 0.1, amber], [-90.4, -22.8, 2.2, 1.3, -0.6, amber],
        [-76.4, -19.8, 3.6, 2.1, 0.2, orange], [-71, -16, 2.4, 1.7, 0.6, orange], [-79.6, -15.2, 2.8, 1.3, 0.05, amber], [-86.4, -14.8, 2, 0.9, 0.05, amber],
      ]) shape(ctx, patch(x, y, a, b, rot, r, 9, 0.14), lgrad(ctx, x, y - b, x, y + b, c), 'rgba(30,12,4,0.6)', 0.35);
      const rim = S.bot.map(([x, y]) => [x, y + 2.2]);
      stroke(ctx, rim, 'rgba(0,0,0,0.3)', 6);
      stroke(ctx, rim, 'rgba(0,0,0,0.34)', 2.4);
    });
    volume(ctx, body, { dark: 0.18, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // まえあしの まっかな うろこ（ひじから つめの すぐ 上まで、前の はんぶん。はしへ いくほど 小さく まばらに する）
    // 列は 前が 高く うしろが ひくい ななめ。前の ふちの うろこは りんかくから すこし はみだす（からだの うえに ある しるし）
    const rows = [];
    [0.38, 0.495, 0.61, 0.725, 0.84, 0.95].forEach((t, i) => {
      for (const [m, u0] of [0.96, 0.44, -0.08, -0.6].entries()) {
        const u = u0 - (i % 2) * 0.26;
        const mid = Math.exp(-(((u - 0.3) / 0.62) ** 2) - (((t - 0.64) / 0.42) ** 2));
        rows.push([t + (0.44 - u) * 0.045, u, 0.56 + 0.54 * mid, u < -0.62 ? 0.1 : u < -0.3 ? 0.5 : i === 5 && m > 1 ? 0.35 : 1]);
      }
    });
    redScales(ctx, T.nearF, rows.filter(([t, u]) => t > 0.4 || u < 0.9), 3.55);
    // うしろあしの かかとの ちかくに 小さく すこし
    redScales(ctx, T.nearH, [[0.7, 0.5, 0.8, 0.9], [0.72, 0, 0.7, 0.6], [0.8, 0.66, 0.8, 1], [0.82, 0.16, 0.9, 0.9], [0.91, 0.4, 0.8, 1], [0.92, -0.08, 0.6, 0.5]], 3, 0.08);
    flatClaws(ctx, -69.6, 37.4, 5, 2.8, nail);
    flatClaws(ctx, 58.8, 38, 4, 2.8, nail);
    // 口（かぎの うしろから ほおへ）・はなの あな・目
    stroke(ctx, [[-95.4, -14.6], [-92.8, -15.6], [-88, -15.2], [-82, -13.6], [-76, -12.4]], 'rgba(0,0,0,0.9)', 0.6);
    disc(ctx, -93, -20.4, 0.5, '#000');
    mEye(ctx, -84.6, -20.8, 2, { iris: '#2c1c10', pupil: 'round', pr: 0.6, ring: 'rgba(0,0,0,0.9)' });
    stroke(ctx, [[-86.8, -22.9], [-84.6, -23.5], [-82.4, -22.9]], 'rgba(0,0,0,0.6)', 0.5);
    // こうら
    const fV = 0.5;
    const fM = 1.43;
    const vU = [0.02, 0.19, 0.39, 0.6, 0.81, 0.98];
    const cU = [0.04, 0.27, 0.5, 0.74, 0.96];
    const mU = [0.02, 0.104, 0.19, 0.276, 0.36, 0.448, 0.535, 0.62, 0.706, 0.794, 0.882, 0.98];
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, -24, -44, 30, 18, ['#4a3a2c', '#2e231b', '#191210']), null);
    within(ctx, sh, () => {
      // 板 1まい: こい 年輪の すじ（うすく）と、まんなかの ぼんやりした きいろ（だんだんに あかるい 4つの まるみ。1まいごとに
      // 大きさ・いちを かえる。ふちを くっきり させたり すじを 出したり すると、インドホシガメに 見える）
      let sd = 12220;
      const scute = (u0, u1, f0, f1, s0, up) => {
        const r = seeded(sd++);
        const cu = (u0 + u1) / 2 + (r() - 0.5) * (u1 - u0) * 0.16;
        const cf = (f0 + f1) / 2 + ((r() - 0.5) * 0.12 + up) * (f1 - f0);
        for (const s of [0.88, 0.76, 0.64]) {
          const l = scuteLoop(S, u0, u1, f0, f1, s, cu, cf, r, 0.05);
          stroke(ctx, [...l, l[0]], 'rgba(150,120,90,0.2)', 0.45);
        }
        const k = s0 * (0.88 + r() * 0.26);
        for (const [s, c] of [[1.16, 'rgba(160,100,38,0.5)'], [1, '#c48a3a'], [0.8, '#dca44c'], [0.44, '#e8bc6a']]) {
          shape(ctx, scuteLoop(S, u0, u1, f0, f1, s * k, cu, cf, r, 0.22, 11, 0.8), c, null);
        }
      };
      for (let i = 0; i < 5; i++) scute(vU[i] + 0.01, vU[i + 1] - 0.01, -fV + 0.03, fV - 0.03, 0.46, 0.06);
      for (let i = 0; i < 4; i++) scute(cU[i] + 0.01, cU[i + 1] - 0.01, fV + 0.03, fM - 0.03, 0.44, -0.04);
      // ふちの 板の 下の ふちの 小さな きいろ（板の うしろ下の すみ。大きさは ばらばら）
      const rr = seeded(12240);
      for (let i = 0; i < 11; i++) {
        const d = mU[i + 1] - mU[i];
        const w = d * (0.26 + rr() * 0.1);
        const um = mU[i] + d * (0.5 + rr() * 0.12);
        const h = (PI / 2 - fM) * (0.12 + rr() * 0.12); // ひくく（高く すると、ろうそくの 火や まどの 列に 見えた）
        for (const [g, c] of [[1.2, '#a8702c'], [0.84, '#dca44c']]) {
          shape(ctx, [S.P(um - w * g, PI / 2 + 0.06), S.P(um - w * g * 0.9, PI / 2 - h * g * 0.55), S.P(um - w * g * 0.3, PI / 2 - h * g), S.P(um + w * g * 0.5, PI / 2 - h * g * 0.9), S.P(um + w * g, PI / 2 - h * g * 0.4), S.P(um + w * g, PI / 2 + 0.06)], c, null);
        }
      }
      const seamC = 'rgba(6,3,2,0.95)';
      for (const f of [fV, -fV, fM]) S.seam(ctx, fsN(30).map((t) => [0.02 + t * 0.96, f]), seamC, 1);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], seamC, 1);
      for (const u of cU.slice(1, -1)) S.seam(ctx, [[u, fV], [u - 0.014, fM]], seamC, 1);
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2]], seamC, 0.8);
      // せなかの やわらかい つや
      stroke(ctx, fsN(16).map((t) => S.P(0.16 + t * 0.6, 0.1)), 'rgba(255,240,220,0.1)', 4);
    });
    volume(ctx, sh, { dark: 0.24, wide: 5, light: 0.12 });
    shape(ctx, sh, null, edge, 0.7);
  },
};

// ---------- オーストラリアナガクビガメ（よこから・左むき・くびを S字に もちあげて のばす） ----------
// 資料の 数字: こうら 20〜28cm。くびは こうらの 長さの 6わり くらい（あたまを いれると 8わり）。こうらは ひくく ひらたい ながまるで、
// 高さは 長さの 3ぶんの1、つるりと して すじ（キール）も こぶも なく、ふちも なめらか。色は くろ〜とても こい こげちゃ。
// くびは ほそく なめらかで（はばは こうらの 長さの 8ぶんの1）、上は こい はいいろ、下は クリーム色。小さな まるい つぶが ある。
// あたまは 小さく ひらたい（ふかさは 長さの 4わり）。はなさきは みじかく、目は 前よりの 高い ところで うすい きいろ。
// あしは みずかきが あり、まえあしの つめは 4本。しっぽは ほとんど 見えない。おなかの こうらは クリーム色に くろい さかい。
// マタマタの 三角の あたま・ひだ・ごつごつの こうらと、カミツキガメの 太い くび・ながい しっぽに しない。
// くびは こうらの 中から そのまま 出る（だんや すきまを つくらない）
// あしは 手くび・足くびで ほそく なり、そのまま ひらたい かいの 形の 足へ ひろがる。足は 1つの りんかくで つくる（まるい あしの はしに
// ゆびの おうぎを さすと、くまでや カエルの ひれを つけた ように 見えた）。ゆびは つめの 近くまで 皮で つながる
const paddleParts = (ank, tips, r, w) => tips.map(([x, y]) => ({ c: [ank[0], ank[1], r, x, y, w], k: 2.6 }));
// 足の 上の 絵: みずかき（ひふより すこし あかるい）・ゆびの すじ・じめんに つく みじかい つめ
function paddleDetail(ctx, clip, ank, tips, { web = 'rgba(168,158,130,0.5)', nail, len = 2.2, w = 1.3 }) {
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  within(ctx, clip, () => {
    for (let i = 0; i < tips.length - 1; i++) {
      const m = mix(tips[i], tips[i + 1], 0.5);
      shape(ctx, [mix(ank, tips[i], 0.93), mix(ank, m, 0.96), mix(ank, tips[i + 1], 0.93), mix(ank, m, 0.4)], web, null);
    }
  });
  for (const t of tips) {
    stroke(ctx, [mix(ank, t, 0.34), mix(ank, t, 0.95)], 'rgba(20,16,10,0.32)', 0.5);
    claw(ctx, mix(ank, t, 1.02), Math.atan2(t[1] - ank[1], t[0] - ank[0]), len, w, nail, 'rgba(16,12,8,0.75)', t[0] < ank[0] ? -0.3 : 0.3);
  }
}
const HEAD = [-11, 13.2]; // あたまの 絵（目・口・はな）を ずらす 量
// こうらの 高さの 形: まんなかの 半分は ほとんど たいら、前は まるく おち、うしろは なだらかに さがって うすく なる
// （資料: ひくく ひらたい。しっぽの 上の ふちの 板は すこし 上へ あがる＝rearLift。前も うしろも おなじ 高い まるにしたら、くびの ながい 恐竜の せなかに 見えた）
const neckProf = (u) => {
  const a = Math.max(0, (0.44 - u) / 0.44);
  const b = Math.max(0, (u - 0.52) / 0.48);
  if (u < 0.5) return Math.sqrt(Math.max(0, 1 - a ** 2.3));
  return (1 - 0.66 * b ** 1.9 * (1 + 0.12 * Math.sin(PI * b))) * Math.sqrt(Math.max(0, 1 - b ** 9));
};
const NECK = (() => {
  const G = 25;
  const S = shellModel({ x0: -20, L: 94, base: 1, Wm: 36, Hm: 15.4, prof: neckProf, p: 2.3, e: 0.66, tilt: 14, frontLift: 0.6, rearLift: 2.4 });
  const nearF = [[5, 7.4, 6.8], [0, 14.4, 5.4], [-10, 20, 3.1]];
  const farF = [[17, 7, 5.6], [19.4, 13.6, 4.6], [12.4, 18.8, 2.7]];
  const nearH = [[58, 7.6, 7.6], [56, 14.4, 5.2], [55.2, 20.6, 3.3]];
  const farH = [[42, 7, 6.2], [34.6, 12.6, 4.4], [37.6, 19.4, 2.2]];
  // ゆびの 先（まえあしは 前と すこし 外、うしろあしは かかとを うしろに して 前と 外）
  const toes = {
    nearF: [[-24.6, 21.4], [-27.4, 23.4], [-24.4, 25.2], [-18, 25.8]],
    farF: [[1.6, 20.2], [-0.4, 21.8], [2.4, 23.2], [7.6, 23.6]],
    nearH: [[45.4, 21.8], [43, 24], [46.4, 25.8], [52, 26.4]],
    farH: [[27.6, 20.6], [25.6, 22], [28.6, 23.2], [33.6, 23.6]],
  };
  // くびは ひくく 出て、なだらかな S で 前 上へ のびる（白鳥の ように 立てると、くびながの 恐竜や ネッシーに 見えた）
  const neck = [[2, 3.4], [-13, 4.2], [-27, 3.6], [-38.6, -0.8], [-46.6, -8], [-54.6, -15], [-64.6, -18.8], [-75, -19.4]];
  const neckW = [16, 14.6, 13.4, 12.6, 11.8, 11, 10, 8.8];
  return {
    G, S, nearF, farF, nearH, farH, neck, neckW, toes,
    skin: [
      { e: [26, 6, 40, 6] },
      ...tailParts(neck, neckW, { n: 34, k0: 6, k1: 1.2 }),
      // あたま: 上も 下も ひらたい くさび形。くびより ほんの すこし はばが ある
      { p: [[-60, -34.2], [-66, -38], [-72, -38.6], [-78, -37.2], [-82, -35], [-82.9, -33], [-82.2, -31.2], [-78, -29.4], [-71, -28], [-65, -27.8], [-60, -29.4]].map(([x, y]) => [x + HEAD[0], y + HEAD[1]]), k: 3.4 },
      ...chain(nearF, 3),
      ...chain(nearH, 3.2),
      ...paddleParts(nearF[2], toes.nearF, 3, 1.25),
      ...paddleParts(nearH[2], toes.nearH, 2.7, 1.25), // すねは 足くびへ 細く なり、そのまま ひらたい 足へ つづく（かかとに まるい 玉を つけたら、くつしたに 見えた）
      ...tailParts([[68, 7], [71.6, 8.4], [73.6, 10]], [4.6, 3.2, 1.4], { n: 5, k0: 2, k1: 0.3 }),
    ],
    far: [...chain(farF, 2.6), ...paddleParts(farF[2], toes.farF, 2.6, 1.05), ...chain(farH, 2.8), ...paddleParts(farH[2], toes.farH, 2.1, 1.05)],
  };
})();
const snakeNeckedTurtle = {
  group: 'chelid', level: 3, similar: ['matamata', 'snappingTurtle', 'reevesTurtle'],
  box: [-97, -29, 79, 29],
  draw(ctx) {
    const T = NECK;
    const S = T.S;
    const edge = '#17140f';
    const skin = '#6a6459';
    const farC = '#46423a';
    const nail = '#26221a';
    groundShadow(ctx, -36, 78, T.G + 0.4);
    farFill(ctx, T.far, farC, edge, 2.6);
    for (const k of ['farF', 'farH']) paddleDetail(ctx, blob(T.far, { k: 2.6, step: 0.6, all: true })[k === 'farF' ? 0 : 1], T[k][2], T.toes[k], { web: 'rgba(130,122,100,0.4)', nail, len: 1.8, w: 1.1 });
    // おなかの こうら（クリーム色。板の さかいは くろい）
    const plas = S.bot.filter(([x]) => x > S.x0 + 9 && x < S.x0 + S.L - 9).map(([x, y]) => [x, y - 2]);
    const band = [...plas, ...plas.map(([x, y], i) => [x, y + 4 + 2.2 * Math.sin((PI * i) / (plas.length - 1))]).reverse()];
    shape(ctx, band, vgrad(ctx, 6, 15.4, ['#6a5c3a', '#e2d3a2', '#c9b680']), edge, 0.5);
    within(ctx, band, () => {
      for (const x of [2, 14, 27, 41, 53]) stroke(ctx, [[x, 8], [x + 0.8, 17]], 'rgba(24,16,8,0.85)', 1);
    });
    const body = blob(T.skin, { k: 4, step: 0.6 });
    shape(ctx, body, vgrad(ctx, -38, T.G, ['#625d53', skin, '#5c564b']), null);
    within(ctx, body, () => {
      // くびと のどの 下がわ（クリーム色。くびの まがりに そって、下 うしろの がわ）
      const c = resample(T.neck, 40);
      const lo = [];
      const hi = [];
      // くびの つけねでは だんだん 細く して、あしに とどく まえに むねの 上で きえる（よこに まっすぐ 切ると、あしを べつに さしこんだ ように 見えた）
      for (let i = 13; i < 40; i++) {
        const a = c[Math.max(0, i - 1)];
        const b = c[Math.min(39, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const nx = (b[1] - a[1]) / l;
        const ny = -(b[0] - a[0]) / l;
        const lw = 8.6;
        const grow = Math.min(1, (i - 13) / 9);
        lo.push([c[i][0] + nx * lw, c[i][1] + ny * lw]);
        const w = 1.9 + 0.35 * Math.sin(i * 1.1);
        const o = w + (6.6 - w) * (1 - grow * (2 - grow));
        hi.push([c[i][0] + nx * o, c[i][1] + ny * o]);
      }
      const hd = (x, y) => [x + HEAD[0], y + HEAD[1]];
      const s = [...lo, hd(-74, -24), hd(-84, -27), hd(-83.4, -31.4), hd(-78, -30.8), hd(-70, -30), ...hi.slice().reverse()];
      shape(ctx, s, '#cdbf9c', null);
      stroke(ctx, [hd(-70, -30), ...hi.slice().reverse()], 'rgba(70,62,48,0.45)', 1.5);
      // つけねの クリーム色を ひふの 色へ ぼかす
      ctx.fillStyle = lgrad(ctx, -24, 8, -38, -1, [skin, 'rgba(106,100,89,0.86)', 'rgba(106,100,89,0)']);
      ctx.fillRect(-42, -3, 30, 17);
      // くびから かたへ、あしへ つづく ひふの しわ
      for (const l of [[[-34, 0], [-31, 5], [-26, 8.6]], [[-28.6, -1], [-25, 5.4], [-19, 10.4]], [[-23, -1], [-18.6, 6.6], [-11, 12]]]) {
        stroke(ctx, l, 'rgba(20,16,10,0.34)', 0.55);
        stroke(ctx, l.map(([x, y]) => [x + 0.7, y - 0.3]), 'rgba(190,182,160,0.2)', 0.5);
      }
      // くびの 小さな まるい つぶ（まばらに。上がわ だけ）
      const r = seeded(12301);
      for (let i = 0; i < 90; i++) {
        const k = 2 + Math.floor(r() * 35);
        const a = c[k];
        const b = c[k + 1];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const o = -4.6 + r() * 6;
        const x = a[0] + ((b[1] - a[1]) / l) * o;
        const y = a[1] - ((b[0] - a[0]) / l) * o;
        const rr = 0.24 + r() * 0.26;
        disc(ctx, x + 0.12, y + 0.2, rr, 'rgba(20,16,10,0.35)');
        disc(ctx, x - 0.05, y - 0.08, rr * 0.75, 'rgba(176,168,148,0.6)');
      }
      // あしの うろこの へり
      for (const J of [T.nearF, T.nearH]) {
        for (let k = 0; k < 5; k++) {
          const t = 0.2 + k * 0.18;
          const q = t < 0.5 ? 0 : 1;
          const tt = (t - q * 0.5) * 2;
          const x = J[q][0] + (J[q + 1][0] - J[q][0]) * tt;
          const y = J[q][1] + (J[q + 1][1] - J[q][1]) * tt + 0.6;
          stroke(ctx, [[x - 4, y - 0.8], [x, y + 0.6], [x + 4, y - 0.5]], 'rgba(20,16,10,0.4)', 0.5);
          stroke(ctx, [[x - 4, y], [x, y + 1.4], [x + 4, y + 0.3]], 'rgba(190,182,160,0.22)', 0.45);
        }
      }
      const rim = S.bot.map(([x, y]) => [x, y + 1.6]);
      stroke(ctx, rim, 'rgba(0,0,0,0.26)', 5);
      stroke(ctx, rim, 'rgba(0,0,0,0.3)', 2);
    });
    pebbles(ctx, body, 12302, { dens: 60, r: 0.36, light: 'rgba(210,202,180,0.16)', dark: 'rgba(10,8,4,0.2)' });
    volume(ctx, body, { dark: 0.2, wide: 2.8, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    for (const k of ['nearF', 'nearH']) paddleDetail(ctx, body, T[k][2], T.toes[k], { nail });
    // 口（とじて まっすぐ）・はなの あな・目（うすい きいろ）
    // あたまは くびより はばが あり、はなさきは みじかく まるい。ほおに みみの まく（まるい うすい ところ）を 見せる: くびと 同じ 太さの まま
    // とがらせると、こうらに ヘビが つながって いる ように 見えた
    ctx.save();
    ctx.translate(...HEAD);
    shape(ctx, ell(-66.4, -33.2, 1.9, 2.1, 16), 'rgba(196,184,154,0.4)', 'rgba(20,16,10,0.5)', 0.4);
    stroke(ctx, [[-82.4, -32], [-79.6, -31.8], [-75, -31], [-70.6, -30.6], [-68.4, -31]], 'rgba(14,10,6,0.9)', 0.6);
    stroke(ctx, [[-81.6, -31.2], [-79, -30.9], [-75, -30.2], [-71, -29.9]], 'rgba(232,220,184,0.55)', 0.6);
    disc(ctx, -81.6, -34.2, 0.42, '#0e0a06');
    mEye(ctx, -76.4, -35, 1.8, { iris: '#d2c06a', pupil: 'round', pr: 0.46, ring: 'rgba(14,10,6,0.95)' });
    stroke(ctx, [[-78.8, -37], [-76.4, -37.5], [-73.8, -36.6]], 'rgba(14,10,6,0.45)', 0.45);
    ctx.restore();
    // こうら（くろっぽく つるりと。さかいは ほそく、まるみに そった やわらかい 光）
    const fV = 0.44;
    const fM = 1.32;
    const vU = [0.03, 0.2, 0.39, 0.59, 0.79, 0.97];
    const cU = [0.05, 0.28, 0.51, 0.74, 0.95];
    const mU = [0.02, 0.11, 0.2, 0.285, 0.37, 0.455, 0.54, 0.625, 0.71, 0.8, 0.89, 0.98];
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, 0, -18, 44, 14, ['#574d42', '#3d352d', '#241f1a']), null);
    within(ctx, sh, () => {
      // 板ごとの とても うすい すじ（つるりと した 面が のこる くらい）
      let sd = 12310;
      const pl = (u0, u1, f0, f1) => {
        const r = seeded(sd++);
        for (const q of [0.84, 0.66]) {
          const l = scuteLoop(S, u0, u1, f0, f1, q, (u0 + u1) / 2, (f0 + f1) / 2, r, 0.05);
          stroke(ctx, [...l, l[0]], 'rgba(170,152,126,0.2)', 0.45);
        }
      };
      for (let i = 0; i < 5; i++) pl(vU[i], vU[i + 1], -fV, fV);
      for (let i = 0; i < 4; i++) pl(cU[i], cU[i + 1], fV, fM);
      // やわらかい つや（両はしへ ほそく きえる）
      for (const w of [0.2, 0.13, 0.06]) shape(ctx, [...fsN(16).map((t) => S.P(0.12 + t * 0.64, 0.24 - w * Math.sin(PI * t))), ...fsN(16).reverse().map((t) => S.P(0.12 + t * 0.64, 0.24 + w * Math.sin(PI * t)))], 'rgba(236,228,210,0.08)', null);
      const line = 'rgba(8,5,3,0.85)';
      for (const f of [fV, -fV, fM]) S.seam(ctx, fsN(30).map((t) => [0.02 + t * 0.96, f]), line, 0.65);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.65);
      for (const u of cU.slice(1, -1)) S.seam(ctx, [[u, fV], [u - 0.014, fM]], line, 0.65);
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2]], line, 0.55);
    });
    volume(ctx, sh, { dark: 0.2, wide: 4, light: 0.1 });
    shape(ctx, sh, null, edge, 0.6);
  },
};

// 2まいめ（くびを よこに しまう ところ）: ななめ 前の 上から 見る。くびは うしろへ まっすぐ 引っこめず、こうらの 前の ふちの 下で
// よこに まげて、ふちに そって あたまを ねかせる（この なかまの いちばんの とくちょう）。
// こうらは 立体で 計算する: ゆかの 上の 点（l = 前(-)〜うしろ(+)、w = 右左、z = 高さ）を、よこへ yaw だけ まわして 上から elev の 角度で 見る。
const TOPV = (() => {
  const yaw = 0.8;
  const elev = 0.86;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const se = Math.sin(elev);
  const ce = Math.cos(elev);
  // 前が 左下を むく
  const P = (l, w, z = 0) => {
    const x = l * cy + w * sy;
    const d = -l * sy + w * cy; // + は てまえ
    return [x, d * se - z * ce];
  };
  const HL = 50;
  // こうらの 平面の 形（前は すこし せまく まるく、うしろが ひろい）
  const W = (t) => 36.5 * Math.max(0, 1 - Math.abs(2 * t - 1) ** 2.5) ** (1 / 2.5) * (0.9 + 0.16 * t);
  // 平面の 中心から ふちまでの わりあい（0 = まんなか、1 = ふち）で 高さを 決める。ふちの 板（RIM より 外）は ひくく なだらかなので、
  // むこうがわの ふちの 板も ぜんぶ 見える（きゅうに もりあげると、むこうの ふちが かくれて 線が とちゅうで きれた）
  const RIM = 0.84;
  const n = 2.5;
  const at = (t, v) => {
    const x = Math.abs(2 * t - 1);
    const y = Math.abs(v) * Math.max(0, 1 - x ** n) ** (1 / n);
    const q = Math.min(1, (x ** n + y ** n) ** (1 / n));
    const h = q > RIM ? (3 * (1 - q)) / (1 - RIM) : 3 + 12.5 * (1 - (q / RIM) ** 2.4);
    const groove = -1.2 * Math.exp(-((v / 0.09) ** 2)) * Math.sin(PI * t);
    return P(-HL + 2 * HL * t, W(t) * v, 9 + h + groove);
  };
  // ふちと へいこうな 輪の 上の 点（s = わりあい、a = まわりの 角度。前が PI、てまえが PI/2）と、t の ところの 内がわの さかいの v
  const ring = (s, a) => {
    const c = Math.cos(a);
    const d = Math.sin(a);
    const x = s * Math.sign(c) * Math.abs(c) ** (2 / n);
    const y = s * Math.sign(d) * Math.abs(d) ** (2 / n);
    return at((1 + x) / 2, y / Math.max(0.001, 1 - Math.abs(x) ** n) ** (1 / n));
  };
  const rimV = (t) => {
    const x = Math.abs(2 * t - 1) ** n;
    return (Math.max(0, RIM ** n - x) / (1 - x)) ** (1 / n);
  };
  // りんかく = ふちの 点と ふくらみの 点の 外がわ（とつの つつみ）
  const pts = [];
  for (let i = 0; i <= 60; i++) for (const v of [-1, -0.95, -0.85, -0.7, 0, 0.7, 0.85, 0.95, 1]) pts.push(at(i / 60, v));
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length > 1) {
        const [a, b] = h.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    return h.slice(0, -1);
  };
  const outline = [...half(pts), ...half(pts.slice().reverse())];
  return { P, at, ring, rimV, RIM, outline };
})();
const neckFolded = {
  box: [-71, -56, 80, 56],
  draw(ctx) {
    const { P, at, ring, rimV, RIM, outline } = TOPV;
    const edge = '#17140f';
    const skin = '#6a6459';
    const nail = '#26221a';
    // じめんの かげ（こうらの 真下に うすく。てまえへ すこし ずらす）
    shape(ctx, outline.map(([x, y]) => [x * 1.02 + 1, y * 0.98 + 7]), 'rgba(70,58,44,0.14)', null);
    // あし（4本。よこへ はりだし、ひじ・ひざで まがる。みずかきと つめ）。[つけね, ひじ・ひざ, 手くび・足くび, ゆびの むき]
    for (const [a, m, b, ang] of [
      [[-22, -26, 5], [-30, -38, 5], [-40, -40, 3], 206], [[30, -26, 5], [38, -38, 5], [48, -38, 3], 352],
      [[-14, 28, 5], [-10, 42, 5], [-18, 49, 3], 118], [[30, 26, 5], [36, 42, 5], [48, 43, 3], 24],
    ]) {
      const [p, e, q] = [P(...a), P(...m), P(...b)];
      const tips = [-46, -16, 15, 45].map((o, k) => {
        const t = ((ang + o) * PI) / 180;
        const l = [11.4, 13.4, 13.4, 11][k];
        return [q[0] + Math.cos(t) * l, q[1] + Math.sin(t) * l * 0.8];
      });
      const leg = blob([{ c: [p[0], p[1], 8, e[0], e[1], 6.4] }, { c: [e[0], e[1], 6.4, q[0], q[1], 3.8], k: 3 }, ...paddleParts(q, tips, 3.6, 1.3)], { step: 0.6 });
      shape(ctx, leg, lgrad(ctx, p[0], p[1], q[0], q[1], ['#474138', '#6e685c']), null);
      within(ctx, leg, () => {
        for (const t of [0.25, 0.5, 0.75]) {
          const x = e[0] + (q[0] - e[0]) * t;
          const y = e[1] + (q[1] - e[1]) * t;
          stroke(ctx, [[x - 4, y - 2], [x, y + 0.6], [x + 4, y - 1.4]], 'rgba(16,12,8,0.35)', 0.5);
        }
      });
      volume(ctx, leg, { dark: 0.18, wide: 2.4, light: 0.1 });
      shape(ctx, leg, null, edge, 0.5);
      paddleDetail(ctx, leg, q, tips, { nail });
    }
    // しっぽ（みじかい）
    shape(ctx, bandOf([P(46, 0, 4), P(55, 2, 2), P(59, 3.4, 1)], [6, 3.6, 0.8], 14), skin, edge, 0.5);
    // くび: 前の まんなかの おくから 出て すぐ よこへ まがり、こうらの 前の ふちの すぐ 下を ふちに ぴったり そって よこたわる。
    // 上の ふちだけ こうらが かぶさる（くびと こうらの あいだに 白い すきまが あくと、よこに ねた ウナギに 見えた）
    const rim = resample([at(0.05, -1), at(0.015, -1), at(0.0, 0), at(0.015, 1), at(0.05, 1), at(0.1, 1), at(0.17, 1), at(0.26, 1), at(0.36, 1)], 40);
    const off = (i, o) => {
      const a = rim[Math.max(0, i - 1)];
      const b = rim[Math.min(39, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [rim[i][0] - ((b[1] - a[1]) / l) * o, rim[i][1] + ((b[0] - a[0]) / l) * o];
    };
    const line = [P(-28, -8, 6), off(3, -1), off(6, 2.4), off(10, 4.4), off(14, 5.2), off(18, 5.5), off(21, 5.8), off(24, 6.6)];
    // あたま（平らな くさび形。くびより 3わり ひろい。(a, b) = くびの 先から はなさきへ と、その よこ）
    const o = off(23, 6.4);
    const o2 = off(30, 11.6);
    const ol = Math.hypot(o2[0] - o[0], o2[1] - o[1]);
    const [hx, hy] = [(o2[0] - o[0]) / ol, (o2[1] - o[1]) / ol];
    const hs = 1.12; // あたまは くびの 先だと すぐ わかる 大きさに
    const H = (a, b) => [o[0] + (hx * a - hy * b) * hs, o[1] + (hy * a + hx * b) * hs];
    const head = [H(-2, -4), H(1, -5.2), H(4.6, -5.8), H(8.6, -5.2), H(12.6, -3.7), H(16, -2.4), H(17.4, 0), H(16, 2.5), H(12.6, 3.9), H(8.6, 5.4), H(4.6, 6), H(1, 5.4), H(-2, 4.2)];
    const nk = blob([...tailParts(line, [17, 15, 12.6, 11, 10.2, 9.8, 9.6, 9.6], { n: 28, k0: 2, k1: 0.5 }), { p: head, k: 1 }], { step: 0.5 });
    shape(ctx, nk, '#857e6f', null); // くろっぽい こうらと はっきり 分かれる あかるさ（くびと あたまを 見おとさない ように）
    pebbles(ctx, nk, 12331, { dens: 190, r: 0.4, light: 'rgba(200,192,170,0.4)', dark: 'rgba(10,8,4,0.26)' });
    within(ctx, nk, () => {
      // くびの 下がわの クリーム色（1まいめと 同じ 2色の くび。外の ふちに 見える）。あごまで ひとつづき
      const low = [];
      const up = [];
      for (let i = 5; i <= 22; i++) {
        const t = Math.min(1, (i - 5) / 5);
        low.push(off(i, 14));
        up.push(off(i, 13 - 4.6 * t));
      }
      shape(ctx, [...up, H(3, 3.6), H(9, 3.9), H(14.6, 2.9), H(16, 9), H(3, 11), ...low.reverse()], '#d6caa4', null);
      stroke(ctx, [...up, H(3, 3.6), H(7, 4)], 'rgba(70,62,48,0.4)', 1.3);
      // あたまの 上は すこし こい（くびとの さかいに 線は 引かない: 線で わけたら、べつの いきものや おれた くびに 見えた）
      for (const [a, k] of [[-5, 0.05], [-3, 0.05], [-1, 0.05], [1, 0.05], [3, 0.05]]) shape(ctx, [H(a, -7), H(a + 1.2, -2), H(a + 1.2, 2), H(a, 3.8), H(14, 3), H(18, 0), H(14, -4), H(6, -7)], `rgba(40,34,28,${k})`, null);
      shape(ctx, ell(...H(3.6, 1.4), 1, 1.3, 12), 'rgba(40,34,28,0.3)', null); // みみの まく
      stroke(ctx, [H(4.8, -5.4), H(8.4, -4.4), H(12.2, -2.9)], 'rgba(214,204,180,0.26)', 0.8);
      // まがった ところの しわ
      for (const [i, a, b] of [[4, 0, 6], [6, 1, 7], [9, 0, 5]]) stroke(ctx, [off(i, a), off(i + 0, (a + b) / 2), off(i + 1, b)], 'rgba(16,12,8,0.26)', 0.55); // くびの つけねの ひふの ひだ。くびに そって ならべると ミミズの ふしに 見える ので つけねの 3本だけ
    });
    volume(ctx, nk, { dark: 0.22, wide: 2.4, light: 0.12 });
    shape(ctx, nk, null, edge, 0.55);
    // 口（てまえの ふち）・はなの あな・目
    stroke(ctx, [H(17, 0.9), H(14, 3), H(10, 4.6), H(5.6, 5.2)], 'rgba(14,10,6,0.75)', 0.45);
    for (const b of [-0.9, 0.9]) disc(ctx, ...H(15.8, b), 0.36, '#0e0a06');
    // むこうの 目: あたまの むこうの はしに ほそく 見える（くらい だ円だけに したら、あなに 見えた）
    const far = ell(...H(10.2, -3.7), 1.25, 0.62, 14, Math.atan2(hy, hx) + 0.12);
    shape(ctx, far, '#d2c06a', 'rgba(14,10,6,0.9)', 0.4);
    disc(ctx, ...H(10.3, -3.7), 0.5, '#0a0704');
    mEye(ctx, ...H(10.6, 2.7), 1.5, { iris: '#d2c06a', pupil: 'round', pr: 0.48, ring: 'rgba(14,10,6,0.95)' });
    // こうら
    const sh = outline;
    // こうらの かげ（くびの 上に おちる）
    within(ctx, nk, () => shape(ctx, sh.map(([x, y]) => [x - 1, y + 1.7]), 'rgba(0,0,0,0.4)', null));
    shape(ctx, sh, lgrad(ctx, -20, -36, 24, 40, ['#50483f', '#362f2a', '#221d1a']), null);
    within(ctx, sh, () => {
      // やわらかい 光を 1つだけ 広く（ほそい 光や みぞの すじを 重ねると、ひっかききずに 見えた）
      const [gx, gy] = at(0.4, -0.3);
      ctx.fillStyle = rgrad(ctx, gx, gy, 46, ['rgba(236,226,206,0.24)', 'rgba(236,226,206,0.1)', 'rgba(236,226,206,0)']);
      ctx.fillRect(gx - 46, gy - 46, 92, 92);
      const L = (list, c, w) => stroke(ctx, list.map(([t, v]) => at(t, v)), c, w);
      const col = 'rgba(8,5,3,0.8)';
      const [t0, t1] = [(1 - RIM) / 2 + 0.002, (1 + RIM) / 2 - 0.002]; // まんなかの 板の 前と うしろの はし（ふちの 板の 内がわの さかい）
      const vT = [0.24, 0.42, 0.6, 0.77];
      // まんなかの 板は 六角（よこの 板の さかいの ところで 外へ とがる）。まっすぐな 線で 四角に 分けると、レンガの かべに 見えた
      const hex = [[t0, 0.3], [0.15, 0.36], [0.24, 0.27], [0.33, 0.42], [0.42, 0.27], [0.51, 0.42], [0.6, 0.27], [0.685, 0.4], [0.77, 0.25], [0.85, 0.34], [t1, 0.24]];
      const vAt = (t) => hex.find((p) => p[0] >= t)[1];
      for (const s of [-1, 1]) {
        stroke(ctx, hex.map(([t, v]) => at(t, Math.min(v, t === t0 || t === t1 ? rimV(t) : 1) * s)), col, 0.6, false);
        // よこの 板の さかいは 六角の かどから ふちの 板の 内がわの さかいまで とどかせる
        for (const t of [0.15, 0.33, 0.51, 0.685, 0.85]) {
          const te = t + (t - 0.5) * 0.06;
          L([[t, vAt(t) * s], [(t + te) / 2, ((vAt(t) + rimV(te)) / 2) * s], [te, rimV(te) * s]], col, 0.6);
        }
      }
      for (const t of vT) L([[t, -vAt(t)], [t + 0.012, 0], [t, vAt(t)]], col, 0.6);
      // ふちの 板: 内がわの さかいを ひとまわり、そこから こうらの はしまでの 線を どれも とどかせる
      const loop = fsN(72).map((k) => ring(RIM, k * PI * 2));
      stroke(ctx, loop, col, 0.6);
      for (let k = 0; k < 24; k++) {
        const a = ((k + 0.5) / 24) * PI * 2;
        stroke(ctx, [ring(RIM, a), ring(0.999, a)], col, 0.5, false);
      }
    });
    volume(ctx, sh, { dark: 0.2, wide: 4.4, light: 0.1 });
    shape(ctx, sh, null, edge, 0.65);
  },
};

// ---------- トマトガエル（サビトマトガエルの メス。左の ななめ前・すこし 上から 見て、ひくく すわる） ----------
// 資料の 数字: 6〜10cm（メスの ほうが 大きい）。まるく はばの ひろい からだに、みじかくて はばの ひろい あたまが くびれなしで つづく。
// あたまの はばは からだの はばの 8わり、からだの 高さは 長さの 6わり。口は あたまの はばいっぱいで、耳の 下まで とどく。
// 目は あたまの 上の よこ。まるく 開いて、きんいろに よこ長の くろい ひとみ。こまくは うすく、目の 半分より 小さい。
// 色は トマトの ような あかい だいだい（あしも 同じ）、のどと おなかは 白っぽい。せなかの りょうがわに 目の うしろから こしへ とおる ほそい ひだ、
// せなかの まんなかは すこし くらく、うすい あみめ。まえあしの ゆびは 4本、うしろあしは 5本で 4本めが いちばん 長い。きゅうばんは ない。
// 真横の すがたは 顔が 小さく、じゃがいもや カバに 見えた。ななめ前なら 顔・2つの 目・のど・4本の あしの うち 3本が ひと目で わかる。
// 真横で すわる カエルたちとも、まるい 玉の アメフクラガエルとも りんかくが かぶらない: 2つの 目の 山・ひらいた まえあし・おりたたんだ うしろあし。
// 立体（u ＝ 前(-)→うしろ(+)、v ＝ むこう(-)→てまえ(+)、h ＝ じめんからの 高さ。体の 長さが 100）で 組んで うつす
// （目分量で ななめに すると、右と 左の 目や あしの 位置が ゆがむ。herp13.js の camera と 同じ 考え方）
function frogCam(az, el, s, ox, oy) {
  const [ca, sa] = [Math.cos((az * PI) / 180), Math.sin((az * PI) / 180)];
  const [ce, se] = [Math.cos((el * PI) / 180), Math.sin((el * PI) / 180)];
  const P = (u, v, h = 0) => [ox + s * (u * ca + v * sa), oy + s * ((v * ca - u * sa) * se - h * ce)];
  // だ円の 玉の りんかくは、うつした 先でも だ円に なる
  const E = (u, v, h, a, b, c) => {
    const X = [ca * a, sa * b, 0];
    const Y = [-sa * se * a, ca * se * b, -ce * c];
    const xx = X[0] ** 2 + X[1] ** 2;
    const xy = X[0] * Y[0] + X[1] * Y[1];
    const yy = Y[0] ** 2 + Y[1] ** 2 + Y[2] ** 2;
    const m = (xx + yy) / 2;
    const d = Math.hypot((xx - yy) / 2, xy);
    const [x, y] = P(u, v, h);
    return [x, y, s * Math.sqrt(m + d), s * Math.sqrt(Math.max(0, m - d)), Math.atan2(2 * xy, xx - yy) / 2];
  };
  const J = (list) => list.map(([u, v, h, r]) => [...P(u, v, h), r * s]);
  return { P, E, J };
}
const TOMATO = (() => {
  const c = frogCam(47, 11, 1.28, -4, 36);
  // ゆびは じめんに ふせて いて 真横に つぶれるので、紙の 上の むきで ひらく。1本ずつ つけね → ふしの ふくらみ → 先と つなぎ、
  // とちゅうで すこし まげる（まっすぐな 同じ 太さの 棒だと、フォークや 手ぶくろに 見えた）
  const digits = (w, tips, r0, r1) => {
    const [x, y] = c.P(...w);
    return tips.flatMap(([dx, dy, b = 0, sx = dx * 0.2, sy = dy * 0.36]) => {
      const at = (t, o) => [x + sx + (dx - sx) * t - dy * o, y + sy + (dy - sy) * t + dx * o];
      const [p, q, e] = [at(0.42, b * 0.7), at(0.7, b), at(1, 0)];
      const m = (r0 + r1) / 2;
      return [{ c: [x + sx, y + sy, r0, ...p, m * 0.92], k: 0.7 }, { c: [...p, m * 0.92, ...q, m], k: 0.3 }, { c: [...q, m * 0.96, ...e, r1], k: 0.3 }];
    });
  };
  // 玉（中心 u, v, h・半径 a, b, c・つなぎの やわらかさ）: おしり・どう・むね・あたま・はなさき・2つの 目の 山
  const balls = [
    [24.4, 2, 23.8, 30, 39, 24.6],
    [2, 0, 22, 30, 38, 20, 9],
    [-13, 0, 20, 21, 29, 18, 10],
    [-17, 0, 36, 21, 30, 13, 9],
    [-28, 0, 32.4, 19, 25, 9.6, 7], // はなさきへ ひくく さがる（ないと 顔が たいらな かべに なって カバに 見えた）
    [-24, 20.8, 53, 7.4, 7.2, 7.8, 6],
    [-23.4, -20.6, 47, 7.4, 7, 7.4, 6],
  ];
  const armN = c.J([[-12, 27, 20, 7.8], [-8.4, 38, 13.4, 4.5], [-17, 37, 6, 3.1], [-22, 34, 2.9, 2.8]]);
  const armF = c.J([[-16, -23, 22, 8], [-12, -38, 14, 5.4], [-21, -36, 6, 3.5], [-27, -33, 3, 2.8]]);
  const thigh = c.J([[30, 26, 22, 14], [18, 35, 20.6, 12.6], [6, 41, 16.4, 8.8]]);
  const shank = c.J([[6, 42, 12.4, 6.6], [18, 43, 8.4, 5.8], [31, 38, 5, 4.2]]);
  const foot = c.J([[31, 38, 4.4, 4], [22, 45, 2.8, 3.4], [10, 49, 2.2, 3.2]]);
  return {
    c,
    thighJ: thigh,
    body: [
      ...balls.map(([u, v, h, a, b, z, k]) => ({ e: c.E(u, v, h, a, b, z), k })),
      { c: [...thigh[0], ...thigh[1]], k: 8 },
      { c: [...thigh[1], ...thigh[2]], k: 6 }, // ももの ふくらみも おなじ りんかくに（ももだけが からだの 外へ はみ出さない）
    ],
    armF: [...chain(armF, 3), ...digits([-27, -33, 3], [[-11, -1.2, 0.06], [-14.4, 3.2, -0.03], [-9, 7.4, -0.06], [1.8, 7.4, -0.05]], 1.7, 1)],
    armN: [...chain(armN, 5), ...digits([-22, 34, 2.9], [[-12.6, -3.4, 0.06], [-19, 2.4, 0.03], [-14.6, 8, -0.04], [-3, 9.6, -0.07]], 1.7, 1.1)],
    thigh: chain(thigh, 6),
    // すねと 足は べつの かたちに して かさねる（1つに まとめると、ひざから 先が 足ひれに 見えた）
    shank: chain(shank, 3),
    foot: [
      ...chain(foot, 2),
      ...digits([10, 49, 2.2], [[-13, -5, 0.04], [-20, -2, 0.04], [-25.6, 2.6, 0.03], [-26.4, 8.2, 0.025], [-13, 10.6, -0.05]], 1.6, 1.05),
    ],
  };
})();
// blob の りんかくの 点を 同じ 間かくに ならべなおす（点の 間が ふぞろいだと、ゆびさきに かどが 立って 切り紙の 手に 見えた）。1回だけ 計算する
const evenCache = new Map();
function evenBlob(parts, opt, n) {
  if (!evenCache.has(parts)) {
    const o = blob(parts, opt);
    let q = resample([...o, o[0]], n).slice(0, -1);
    // となりの 点と 2回 ならす（計算の ますめの かどが ゆびの ふちに のこって、ちぎれた 紙の ように 見えた）
    for (let t = 0; t < 2; t++) q = q.map(([x, y], i) => { const [a, b] = [q[(i + q.length - 1) % q.length], q[(i + 1) % q.length]]; return [(a[0] + 2 * x + b[0]) / 4, (a[1] + 2 * y + b[1]) / 4]; });
    evenCache.set(parts, q);
  }
  return evenCache.get(parts);
}
// りんかくの うち、test に あう ところだけに 線を 引く（つけねを 線で かこむと、はりつけた ソーセージに 見えた）
function edgeWhere(ctx, pts, test, color, w) {
  const d = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
    for (let k = 0; k < n; k++) d.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const s = Math.max(0, d.findIndex((p, i) => test(p) && !test(d[(i + d.length - 1) % d.length])));
  let run = [];
  for (let k = 0; k <= d.length; k++) {
    const p = d[(s + k) % d.length];
    if (k < d.length && test(p)) run.push(p);
    else {
      if (run.length > 1) stroke(ctx, run, color, w);
      run = [];
    }
  }
}
// ふちの ない やわらかい かげ・光（はばの ちがう うすい 線を かさねる。1本だけだと 帯の ふちが 見えて、はりがねや ビニールの つやに 見えた）
function softLine(ctx, pts, rgb, a, w) {
  // ふとい 線ほど みじかく して、はしも ほそく きえる ように する（はしが まるく のこると、しみに 見えた）
  const c = resample(pts, 22);
  for (let i = 0; i < 7; i++) stroke(ctx, c.slice(6 - i, 16 + i), `rgba(${rgb},${a / 7})`, w * (1.08 - i * 0.145));
}
// ひらたい だ円の ぼけた 光・かげ
function softSpot(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.72})`, `rgba(${rgb},${a * 0.26})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}
// まるい ものの かげ: まんなかは すきとおり、ふちへ むかって なめらかに くらく なる（線を かさねる かげは おなかに しまもようが 出た）
function roundShade(ctx, x, y, rx, ry, rgb, a, from = 0.55) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) g.addColorStop(from + (1 - from) * t, `rgba(${rgb},${a * t * t})`);
  ctx.fillStyle = g;
  ctx.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4);
  ctx.restore();
}
// 目: まるく 開いた きんいろの 目に、よこに ながい くろい ひとみ。k = よこの つぶれ（むこうの 目は ななめに 見えるので ほそい）
// 上の まぶたの ひふを こうさいの 上に すこし かぶせる（まるい 円を そのまま おくと、ボタンを はりつけた 目に 見えた）
function tomatoEye(ctx, x, y, r, k, px, seed) {
  const rx = r * k;
  const e = ell(x, y, rx, r, 28);
  softSpot(ctx, x, y + r * 0.5, rx * 1.7, r * 1.55, '96,18,6', 0.42); // 目の まわりの くぼみ
  shape(ctx, ell(x, y + 0.2, rx + 0.85, r + 0.95, 28), '#b8381a', null); // 下まぶたの ほそい ふち
  stroke(ctx, ell(x, y + 0.4, rx + 0.7, r + 0.75, 28).slice(2, 13), 'rgba(255,160,116,0.6)', 0.4);
  shape(ctx, e, rgrad(ctx, x, y + r * 0.35, r * 1.2, ['#e2a236', '#d8932a', '#b9701e', '#7c4212']), null);
  within(ctx, e, () => {
    // こうさいの ふぞろいな こまかい つぶと すじ（きそく正しい 放射の 線は ひまわりの 花に 見えた）
    const rnd = seeded(seed);
    for (let i = 0; i < 42; i++) {
      const a = rnd() * PI * 2;
      const q = 0.5 + rnd() * 0.42;
      const l = 0.05 + rnd() * 0.14;
      const b = a + (rnd() - 0.5) * 0.24;
      stroke(ctx, [[x + Math.cos(a) * rx * q, y + Math.sin(a) * r * q], [x + Math.cos(b) * rx * (q + l), y + Math.sin(b) * r * (q + l)]], i % 3 ? 'rgba(92,44,8,0.42)' : 'rgba(255,222,140,0.5)', 0.24 + rnd() * 0.16);
    }
    shape(ctx, ell(x + px, y + 0.45, rx * 0.66, r * 0.41, 22), 'rgba(248,204,104,0.6)', null); // ひとみの きんいろの ふち
    shape(ctx, ell(x + px, y + 0.45, rx * 0.59, r * 0.34, 22), '#0d0806', null);
    softSpot(ctx, x, y - r * 0.95, rx * 1.3, r * 0.95, '40,12,4', 0.75); // 上まぶたの おとす かげ
  });
  shape(ctx, e, null, 'rgba(52,14,6,0.75)', 0.45);
  // 上まぶた: まゆの ような あつい ひだ。下の ふちだけ くらい
  const t = (a, o) => [x + Math.cos(a) * (rx + o), y + Math.sin(a) * (r + o)];
  const up = [];
  const low = [];
  for (let i = 0; i <= 12; i++) {
    const a = PI * (0.98 + 0.98 * (i / 12));
    const s = Math.sin((i / 12) * PI);
    up.push(t(a, 0.5 + 1.1 * s));
    low.push(t(a, 0.35 - r * 0.33 * s));
  }
  shape(ctx, [...up, ...low.reverse()], vgrad(ctx, y - r - 1.6, y - r * 0.4, ['rgba(238,106,62,0)', '#dc4a24', '#a62a10']), null);
  stroke(ctx, low, 'rgba(48,12,4,0.85)', 0.55);
  disc(ctx, x - rx * 0.36, y - r * 0.26, r * 0.13, 'rgba(255,255,255,0.9)');
}

const tomatoFrog = {
  group: 'narrowMouth', level: 2, similar: ['hornedFrog', 'rainFrog', 'goldenPoisonFrog'],
  box: [-74.6, -36, 66.8, 53],
  draw(ctx) {
    const { c, thighJ } = TOMATO;
    const P = c.P;
    const edge = '#64170b';
    // 口の まわりの 点: 上から 見て まるい はなさき（a = -90 むこう → 0 はなさき → 90 てまえ）
    const lip = (a, h, k = 1) => P(-14 - 32.4 * k * Math.cos((a * PI) / 180), 29.6 * k * Math.sin((a * PI) / 180), h);
    // じめんの かげ: おなかと 手足の すぐ 下ほど こく、外へ きえる（ひとつの 灰色の 円だと、足が ういて 見えた）
    softSpot(ctx, 4, 40, 70, 10, '70,58,44', 0.15);
    softSpot(ctx, 0, 38, 44, 5, '52,34,24', 0.12);
    const [hx, hy] = P(-22, 34, 0);
    const [gx, gy] = P(-27, -33, 0);
    const [tx, ty] = P(12, 49, 0);
    softSpot(ctx, gx - 4, gy + 3.6, 15, 3.6, '52,34,24', 0.12);
    softSpot(ctx, hx - 5, hy + 5, 19, 4.4, '52,34,24', 0.12);
    softSpot(ctx, tx - 8, ty + 4, 27, 4.4, '52,34,24', 0.12);
    // むこうの まえあし（あごの かげの 中なので すこし くらい）
    const farArm = evenBlob(TOMATO.armF, { step: 0.4, tol: 0.03 }, 340);
    shape(ctx, farArm, vgrad(ctx, 4, 44, ['#8e230e', '#b83517', '#d04a24']), edge, 0.5);
    const body = evenBlob(TOMATO.body, { step: 0.7, tol: 0.05 }, 130);
    // はなさきと わきは だいだいに、せなかは こい 赤に（1色だと ぬった おもちゃに 見えた）
    shape(ctx, body, lgrad(ctx, -56, -10, 66, -6, ['#ef6430', '#ea5427', '#e04420', '#d63a1a', '#cc3416']), null);
    const mouth = [];
    for (let a = -28; a <= 92; a += 6) mouth.push(lip(a, 28.6 + 1.6 * Math.cos((a * PI) / 180) ** 2 - (a > 70 ? (a - 70) ** 2 * 0.006 : 0)));
    mouth.unshift([mouth[0][0] - 9, mouth[0][1] - 4.2], [mouth[0][0] - 4.2, mouth[0][1] - 1.6]); // むこうの はしは りんかくまで とどかせる
    const wavy = (l, s) => resample(l, 40).map(([x, y], i) => [x, y + 0.16 * Math.sin(i * 0.7 + s)]);
    // むこうの ひだは てまえの 目の 山に かくれて、その うしろから 見えて くる
    const near = wavy([[-15, 21.4, 49], [-5, 23, 46], [7, 24, 45], [19, 23.4, 44.4], [31, 22.6, 42], [41, 21, 37.4], [49, 19, 30]].map((p) => P(...p)), 0);
    const far = wavy([[8, -16.4, 46.6], [18, -17.4, 46.6], [28, -18, 45.4], [38, -18.4, 42], [47, -18.4, 36.4]].map((p) => P(...p)), 2);
    // せなかの 帯の 中の 点（u = 前→うしろ、v = むこうの ひだ→てまえの ひだ）
    const at = (u, v) => {
      const i = Math.max(0, Math.min(39, Math.round(u * 39)));
      return [far[i][0] + (near[i][0] - far[i][0]) * v, far[i][1] + (near[i][1] - far[i][1]) * v];
    };
    within(ctx, body, () => {
      // のど・むね・おなかの 白っぽい 面。下くちびるの 赤い ふちの すぐ 下から、わきへは こまかく ぼかして 赤に つなぐ
      const cream = resample([[-78, -6], lip(-40, 26.6), lip(-20, 27.2), lip(0, 27.4), lip(24, 27), lip(46, 25.6), P(-16, 29, 19), P(-4, 35, 16), P(10, 39, 13), P(22, 40, 11), [48, 33]], 40);
      const close = [[48, 54], [-60, 54], [-80, 20]];
      for (let i = 0; i < 17; i++) shape(ctx, [...cream.map(([x, y], j) => [x, y - 2.6 + i * 0.36 + 0.3 * Math.sin(j * 1.3)]), ...close], i < 6 ? 'rgba(250,206,150,0.1)' : `rgba(250,236,214,${0.13 + i * 0.012})`, null);
      // おなかの まるみの かげ（なめらかに つづける）
      within(ctx, [...cream, ...close], () => roundShade(ctx, -16, -8, 66, 47, '150,92,58', 0.54, 0.55)); // 白い ところだけ（赤い せなかに かかると 茶色く よごれた）
      softLine(ctx, [[-52, 9], [-41, 15.4], [-26, 18.8], [-11, 19.6], [2, 18]], '196,130,92', 0.2, 5); // のどの ふくらみの 下
    });
    within(ctx, body, () => {
      // からだの まるみ: 右下の おしりと、せなかの むこうがわの ふち
      roundShade(ctx, -4, -4, 82, 50, '104,16,4', 0.42, 0.55);
      // せなかの まんなか: すこし くらい 帯（両はしは ぼかす。はっきり 切ると、はりつけた 布に 見えた）
      for (const [u, a] of [[0.2, 0.18], [0.4, 0.24], [0.6, 0.24], [0.8, 0.18]]) softSpot(ctx, ...at(u, 0.5), 16, 8.4, '104,18,6', a);
      // うすい あみめ: 大きさの ふぞろいな くらい むらを まばらに（同じ 大きさを ならべると、ヘビの うろこに 見えた）
      const r = seeded(12401);
      for (let i = 0; i < 60; i++) {
        const u = r();
        const [x, y] = at(u, 0.08 + r() * 0.84);
        const z = 0.6 + r() * 1.1;
        shape(ctx, patch(x, y, z * 1.5, z * 0.62, 0.1 + u * 0.8 + (r() - 0.5) * 0.7, r, 8, 0.42), `rgba(92,14,4,${(0.06 + r() * 0.08) * Math.min(1, u * 6, (1 - u) * 5)})`, null);
      }
      softSpot(ctx, 24, -24, 22, 6.4, '255,150,104', 0.26); // せなかの まるみに あたる やわらかい 光
      // むこうの ひだ
      softLine(ctx, far.slice(1, 38).map(([x, y]) => [x, y + 1.2]), '96,18,6', 0.24, 3);
      shape(ctx, bandShape(far.slice(1, 38), [0, 0.8, 1, 0.8, 0.5, 0], { n: 40 }), 'rgba(244,120,80,0.7)', null);
      // てまえの ひだ: 目の すぐ うしろから こしへ。ひくい もりあがりと、すぐ 下の ぼけた かげ（あかるい 線だけだと、クッションの パイピングに 見えた）
      softLine(ctx, near.slice(1).map(([x, y]) => [x + 0.3, y + 2.4]), '96,18,6', 0.42, 5.4);
      softLine(ctx, near.map(([x, y]) => [x, y - 0.2]), '244,112,72', 0.85, 2.2);
      shape(ctx, bandShape(near.slice(3, 26).map(([x, y]) => [x, y - 0.5]), [0, 0.35, 0.2, 0.42, 0.2, 0], { n: 30 }), 'rgba(255,204,172,0.5)', null);
      // こまく: 目の うしろの ひふに 半分 うもれた うすい くぼみ
      const [ox, oy] = P(-7, 33, 36);
      softSpot(ctx, ox, oy, 3.6, 4, '110,18,6', 0.2);
      stroke(ctx, ell(ox, oy, 2.2, 2.6, 16, 0.2).slice(1, 11), 'rgba(110,18,6,0.3)', 0.4);
      // あたまの 面: 目の 下の ゆるい くぼみ・はなさきの 明るい まるみ・ほお
      softSpot(ctx, -14, -9, 15, 4.6, '120,24,8', 0.16);
      softSpot(ctx, -35, -15, 14, 9, '255,176,130', 0.36);
      softSpot(ctx, -26, 0, 22, 4.4, '255,170,124', 0.28);
      softSpot(ctx, -30, -26, 13, 3.2, '255,180,136', 0.2);
      softSpot(ctx, 14, 1, 15, 8, '255,150,96', 0.22);
      softLine(ctx, mouth.map(([x, y]) => [x, y + 1.6]), '110,24,8', 0.3, 3); // 口の 下の かげ
      softSpot(ctx, ...mouth[mouth.length - 1], 5, 3.4, '96,18,6', 0.32); // 口の はしの やわらかい くぼみ
    });
    // ひふの こまかい つぶ（なめらかな はだなので ごく ひかえめ。くらい つぶの 上に 小さな 光を そえて、しめった でこぼこに）
    const skin = [[-52, -4], [-50, -20], [-30, -26], [8, -30], [34, -29], [58, -14], [68, 6], [56, 16], [30, 10], [10, 8], [-20, 3]];
    within(ctx, body, () => {
      sprinkle(ctx, skin, 270, 0.29, 'rgba(110,20,8,0.15)', 12405);
      sprinkle(ctx, skin, 160, 0.25, 'rgba(255,190,150,0.26)', 12406);
    });
    const [ex, ey] = P(-27, 24.2, 55.2);
    const [fx, fy] = P(-28.4, -21.2, 49.6);
    // 目の くぼみと まぶたは からだの 中だけに ぬる（むこうの 目の まぶたが りんかくの 外へ にじんだ）
    within(ctx, body, () => {
      tomatoEye(ctx, ex, ey, 5.7, 0.98, -0.3, 12411);
      tomatoEye(ctx, fx, fy, 5.3, 0.74, -0.5, 12412);
    });
    // りんかく: 光の あたる 上は ほそく うすく、下と かげの がわは こく（同じ 太さの くろい 線は シールに 見えた）
    shape(ctx, body, null, vgrad(ctx, -38, 40, ['rgba(140,38,18,0.75)', 'rgba(116,28,14,0.9)', edge]), 0.5);
    edgeWhere(ctx, body, ([x, y]) => y > 6, edge, 0.75);
    // 口: あたまの はばいっぱいを ぐるりと まわり、はしは ほそく きえる
    within(ctx, body, () => shape(ctx, bandShape(mouth, [0.5, 0.8, 0.85, 0.8, 0.75, 0.5, 0.1], { n: 40 }), 'rgba(72,14,6,0.95)', null));
    // はなの あな（はなさきに よせて ななめに ひらく 小さな すきま）
    for (const v of [-4, 4]) {
      const [x, y] = P(-43.6, v, 36.6);
      softSpot(ctx, x, y, 2.2, 1.7, '90,16,6', 0.42);
      shape(ctx, ell(x, y, 0.9, 0.6, 12, v < 0 ? -0.35 : 0.4), '#44100a', null);
    }
    // ぬれた ひふの 小さな 光（長い 白い 帯は ビニールの つやに、かたい 小さな すじは ひっかききずに 見えたので、ぼけた 小さな 光を ふぞろいに おく）
    within(ctx, body, () => {
      for (const [x, y, rx, ry, a] of [[-42, -16, 5, 1.5, 0.4], [-34.6, -13.6, 2.6, 1, 0.32], [-51, -9.6, 1.8, 1.1, 0.26], [-34, -1.6, 7, 1.2, 0.3], [-23, -0.8, 3, 0.8, 0.26], [-47, -34, 4, 1.3, 0.34], [24, -27.6, 8, 1.4, 0.32], [35, -25.6, 3.4, 1.1, 0.28], [14, -27, 2.6, 0.8, 0.24], [30, -9.6, 4, 1.4, 0.2]]) softSpot(ctx, x, y, rx, ry, '255,242,230', a);
    });
    // うしろあし: 足 → すね → もも の じゅんに かさねる。つけねは からだに とけこませ、ひざから 下だけ りんかくを 引く
    const foot = evenBlob(TOMATO.foot, { step: 0.4, tol: 0.03 }, 340);
    shape(ctx, foot, vgrad(ctx, 34, 52, ['#b0300f', '#d64622', '#e0532c']), edge, 0.55);
    const [bx, by] = P(10, 49, 2.2);
    within(ctx, foot, () => {
      softLine(ctx, [[72, 34], [62, 36.4], [48, 35.6]], '80,12,4', 0.5, 6); // すねの おとす かげ
      for (const [dx, dy] of [[-20, -2], [-25.6, 2.6], [-26.4, 8.2], [-13, 10.6]]) softLine(ctx, [[bx + 5, by - 0.4], [bx + dx * 0.4, by + dy * 0.4 - 0.5], [bx + dx * 0.8, by + dy * 0.8 - 0.5]], '255,176,136', 0.28, 0.8);
    });
    const shank = evenBlob(TOMATO.shank, { step: 0.5, tol: 0.04 }, 90);
    shape(ctx, shank, vgrad(ctx, 18, 40, ['#a82a12', '#cf3f1e', '#dc4b27', '#c03616']), edge, 0.6);
    const thigh = blob(TOMATO.thigh, { step: 0.7 });
    const [kx, ky] = thighJ[2];
    within(ctx, shank, () => softLine(ctx, [[36, 30], [46, 32.4], [58, 29.4], [72, 21]], '80,12,4', 0.6, 8)); // ももの かげ
    shape(ctx, thigh, lgrad(ctx, kx + 16, ky - 24, kx + 4, ky + 13, ['rgba(214,60,28,0)', 'rgba(222,66,33,0.75)', '#e2502a', '#d23f1d', '#b22c12']), null);
    within(ctx, thigh, () => {
      softSpot(ctx, kx + 6, ky - 4, 13, 7, '255,184,144', 0.34);
      softLine(ctx, [[kx + 30, ky + 2], [kx + 18, ky + 9], [kx + 4, ky + 12], [kx - 9, ky + 8]], '90,14,4', 0.42, 7);
      for (const [dx, dy, rx, ry, a] of [[3, -5.4, 5, 1.4, 0.34], [10, -6.4, 2.4, 0.9, 0.28], [-3, -2.6, 1.8, 1.1, 0.24]]) softSpot(ctx, kx + dx, ky + dy, rx, ry, '255,242,230', a);
      sprinkle(ctx, thigh, 90, 0.32, 'rgba(110,20,8,0.16)', 12431);
    });
    edgeWhere(ctx, thigh, ([x, y]) => x < 61 || y > 22, lgrad(ctx, kx + 8, ky - 13, kx + 2, ky + 7, ['rgba(100,23,11,0)', 'rgba(100,23,11,0.3)', edge]), 0.6);
    // てまえの まえあし（かた → うしろへ はった ひじ → 手くび → 手）。ももの 手前に あるので、わきばらに やわらかい かげを おとす
    const arm = evenBlob(TOMATO.armN, { step: 0.4, tol: 0.03 }, 340);
    const [sx, sy] = P(-13, 27, 22);
    within(ctx, body, () => softLine(ctx, [[sx + 9, sy - 2], [sx + 19, sy + 7], [sx + 22, sy + 16], [sx + 14, sy + 25]], '90,14,4', 0.4, 7));
    shape(ctx, arm, lgrad(ctx, sx - 2, sy - 8, sx + 8, sy + 24, ['rgba(222,70,34,0)', 'rgba(224,72,36,0.85)', '#e35029', '#dc4722', '#d2401e']), null);
    within(ctx, arm, () => {
      softSpot(ctx, sx + 9, sy + 7, 8, 7, '255,184,144', 0.32);
      softLine(ctx, [[sx + 24, sy + 2], [sx + 20, sy + 17], [sx + 10, sy + 27], [sx - 4, sy + 34]], '90,14,4', 0.4, 6); // うでの 下がわの かげ
      const [wx, wy] = P(-22, 34, 2.9);
      for (const [dx, dy] of [[-12.6, -3.4], [-19, 2.4], [-14.6, 8], [-3, 9.6]]) softLine(ctx, [[wx + 1, wy - 1], [wx + dx * 0.45, wy + dy * 0.45 - 0.5], [wx + dx * 0.85, wy + dy * 0.85 - 0.5]], '255,176,136', 0.28, 0.8); // ゆびの すじ
      for (const [dx, dy, rx, ry, a] of [[8, 4.4, 3.4, 1.4, 0.34], [13, 8, 1.8, 1, 0.28]]) softSpot(ctx, sx + dx, sy + dy, rx, ry, '255,242,230', a);
    });
    // うでの まえの ふち（むねの 白との さかい）は かたの 下から、うしろの ふちは ひじから 引く
    shape(ctx, arm, null, lgrad(ctx, sx + 4, sy - 2, sx + 2, sy + 11, ['rgba(100,23,11,0)', 'rgba(100,23,11,0.45)', edge]), 0.6);
  },
};

// ---------- クシイモリ（ホクオウクシイモリの はるの オス。左むき・水の 中に うかび、とさかを たてる） ----------
// 資料の 数字: 14〜18cm。しっぽは ぜんたいの 4わり5ぶ〜5わり。はるの オスの せなかには ふかい ぎざぎざの とさか（1.5cm くらい＝
// からだの ふかさの 半分いじょう）。とさかは 目の あいだの うしろから はじまり、こしの 上で いちど とぎれ、しっぽの ひれ（ふちは なめらか）が
// あらためて 高く はじまる。いま いる イモリ・サンショウウオは みんな ひらたい 帯の かげなので、とさかと しっぽで かげを 作る。
// 色は くろっぽい こげちゃに まるい こい てん、わきの 下がわに 小さな 白い てん。おなかは きいろっぽい オレンジに くろい もよう。
// しっぽの よこの まんなかに ぎんいろの 帯。目は きんいろに くろい ひとみ（目の 色は 文では たしかめられなかった）。
// とさかは からだの りんかくの 一部（つけねに 線も すきまも 出さない）。そとえら・つばさは ない
const CREST = (() => {
  // どうの 芯（うかぶ すがた: せなかは ゆるい 弧、しっぽは 先へ すこし 上がる）
  const spine = [[-68, 4], [-54, 3], [-36, 2.6], [-16, 4], [2, 5.6]];
  const tail = [[2, 5.6], [18, 6], [36, 4.6], [54, 1], [72, -5.4], [90, -15]];
  const tailW = [15, 14.4, 12.8, 10.4, 7.8, 5.2, 3, 1]; // しっぽの 肉の ところ
  const nearF = [[-54, 8.6, 4.2], [-58, 17, 3.4], [-65.6, 21.8, 2.6]];
  const farF = [[-48, 8, 3.2], [-43.6, 16.4, 2.6], [-48, 22.4, 2]];
  const nearH = [[-1, 9.6, 5.2], [7.4, 17.6, 4], [3.6, 25, 2.9]];
  const farH = [[6, 9, 3.8], [16, 15.4, 3], [21.6, 21.6, 2.2]];
  const flesh = [
    { e: [-80, 4.4, 10.6, 6.5, 0.04] }, // あたま（はばが ひろく ひらたい）
    { e: [-88, 5.2, 5, 4.4, 0.05], k: 3 }, // はなさき（まるい）
    { e: [-79, 7.6, 9, 3.4, 0.03], k: 3 }, // あご
    { c: [-72, 4.4, 6.6, -64, 4, 7.2], k: 3 },
    ...tailParts(spine, [14.6, 16.4, 17.4, 17, 14], { n: 16, k0: 4, k1: 0.5 }),
    ...tailParts(tail, tailW, { n: 24, k0: 4, k1: 0.4 }),
    { e: [15, 12, 7, 3.6, 0.1], k: 3 }, // しっぽの つけねの 下の ふくらみ（はるの オスは ここが 大きく なる。つけねを 細く すると、しっぽが 葉っぱや はねを さした ように 見えた）
    ...chain(nearF, 2.6),
    ...chain(nearH, 3),
  ];
  // せなかの とさか: [x, 先の 高さ, 先の うしろへの ずれ, つぎの 谷の 高さ]。高さも 間も ふぞろい（そろえると のこぎりや くしの 絵に 見える）
  // 高さは からだの ふかさの 半分くらいで、谷も あさく つながった 1まいの まくに する（高い とげを ならべると、恐竜や りゅうの せなかに 見えた）
  const teeth = [[-76, 1.8, 1.2, 1.2], [-71, 4.6, 1.8, 3], [-65, 8.2, 1.4, 4.4], [-59.4, 7, 2, 4.4], [-54, 10.2, 1.8, 5.6], [-47.6, 8.6, 2.2, 4.8], [-42.4, 11, 1.4, 6], [-35.8, 9.2, 2.4, 5], [-30.6, 10.8, 1.8, 5.6], [-24, 8.2, 2.2, 4.4], [-19, 9.4, 1.6, 4], [-13.4, 6.2, 2, 2.4], [-8.8, 3.6, 1.6, 0.6]];
  // しっぽの ひれ（なめらかな ふち）: 芯の t ごとの 上・下の 高さ
  // いちばん 高いのは つけねに ちかい 3ぶんの1の ところ。まんなかを ふくらませて つけねを しぼると、葉っぱや はね・さかなの 尾に 見えた
  const finU = [5, 9.8, 11.6, 11.2, 9.8, 7.6, 4.6, 0.8];
  const finD = [7, 9, 9.4, 8.8, 7.6, 5.8, 3.4, 0.6];
  return { spine, tail, tailW, nearF, farF, nearH, farH, flesh, teeth, finU, finD };
})();

// 芯の 上下に ひれの ふちを 出す（t = 0〜1 の 高さの 列）。返り値 = 上の ふち・下の ふち・芯
function finEdges(spine, up, down, n = 40) {
  const c = resample(spine, n);
  const at = (W, t) => {
    const x = t * (W.length - 1);
    const i = Math.min(W.length - 2, Math.floor(x));
    return W[i] + (W[i + 1] - W[i]) * (x - i);
  };
  const U = [];
  const D = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / l;
    const ny = -(b[0] - a[0]) / l;
    const t = i / (n - 1);
    U.push([c[i][0] + nx * at(up, t), c[i][1] + ny * at(up, t)]);
    D.push([c[i][0] - nx * at(down, t), c[i][1] - ny * at(down, t)]);
  }
  return { U, D, c };
}

// クシイモリの はだ（水の 中の 絵と 陸の 絵で 同じ）: 地の 色・まるい こい てん・わきの 白い てん・オレンジの おなか・ぎんいろの 帯
function newtSkin(ctx, out, { bellyTop, band, spots, silver, seed, legs, dull = 1 }) {
  within(ctx, out, () => {
    // オレンジの おなか（下の ふちに 色の 面で 見える はば）と くろい もよう
    const [x0, , x1] = bbox(out);
    const belly = [...bellyTop, [bellyTop.at(-1)[0], 33], [bellyTop[0][0], 33]];
    shape(ctx, belly, vgrad(ctx, 5, 15, ['#fbc044', '#f7a42a', '#e2861a']), null);
    stroke(ctx, bellyTop, 'rgba(30,18,10,0.35)', 0.7);
    const r = seeded(seed);
    for (const [x, y, a, b] of spots.belly) shape(ctx, patch(x, y, a, b, (r() - 0.5) * 0.8, r, 10, 0.3), '#1c1410', null);
    // あしは からだと 同じ 色（先は すこし あかるい）
    for (const L of legs) shape(ctx, L, vgrad(ctx, 6, 28, ['#3e322a', '#584638']), null);
    // まるい こい てん（せなか・わき・しっぽ。大きさ ばらばら）
    for (const [x, y, s] of spots.dark) shape(ctx, patch(x, y, s * 1.12, s * 0.94, r() * PI, r, 10, 0.16), 'rgba(16,11,9,0.85)', null);
    // ぎんいろの 帯（しっぽの よこの まんなか。先へ ほそく、つけねは ぼかす）
    if (silver) {
      const S = bandShape(band, silver.map((v) => v * 1.4), { n: 30, wob: 0.26, seed: 12506 });
      const c = (a) => lgrad(ctx, band[0][0], 0, band.at(-1)[0], 0, [`rgba(188,204,218,0)`, `rgba(200,214,226,${a * dull})`, `rgba(214,226,235,${a * dull})`, `rgba(196,210,222,${a * dull * 0.5})`]);
      shape(ctx, S, c(0.36), null);
      shape(ctx, bandShape(band, silver, { n: 30, wob: 0.34, seed: 12507 }), c(0.66), null);
      shape(ctx, bandShape(band, silver.map((v) => v * 0.5), { n: 30, wob: 0.5, seed: 12508 }), c(0.6), null);
      // 帯の 中にも はだの こい つぶが のる（まっしろで なめらかな 帯は ナイフの はに 見えた）
      const q = resample(band, 40);
      for (let i = 4; i < 38; i++) for (let k = 0; k < 3; k++) disc(ctx, q[i][0] + (r() - 0.5) * 2, q[i][1] + (r() - 0.5) * 5.4, 0.2 + r() * 0.34, 'rgba(60,48,40,0.55)');
    }
    // 小さな 白い てん（わきの 下がわ・ほお・のど。上へ いくほど すくない）
    for (let i = 0; i < 150; i++) {
      const u = r();
      const x = -90 + u * 96;
      const low = bellyTop.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m))[1];
      const y = low - 0.4 - r() ** 1.9 * 9.4;
      if (Math.hypot(x + 82.6, y - 1.4) < 3.6) continue;
      // くろい てんの 上には のせない（てんが よごれて 見える）
      if (spots.dark.some(([a, b, s]) => Math.hypot(x - a, y - b) < s * 1.2 + 0.4)) continue;
      disc(ctx, x, y, 0.2 + r() * r() * 0.42, 'rgba(240,240,232,0.9)');
    }
    // ざらざらの はだの つぶ（ごく うすく）
    const g = [[x0, -8], [x1, -8], [x1, 16], [x0, 16]];
    sprinkle(ctx, g, 260, 0.26, 'rgba(190,170,150,0.24)', seed + 1);
  });
}

const greatCrestedNewt = {
  group: 'newt', level: 3, similar: ['swordtailNewt', 'crocodileNewt'],
  box: [-95, -20, 93, 36],
  draw(ctx) {
    const N = CREST;
    const edge = '#17100c';
    const farC = '#2c231d';
    // むこうの あし（ゆびを ひろげて 水を かく）
    farFill(ctx, [...chain(N.farF, 2.2), ...chain(N.farH, 2.4)], farC, edge, 2);
    newtFoot(ctx, [-46.4, 20.4], [-49.4, 24.4], 2.2, [[-56.4, 25.4], [-55, 29.4], [-50.6, 31.6], [-46.4, 29.4]], 1.2, farC, edge);
    newtFoot(ctx, [19.6, 19.4], [23, 23.2], 2.4, [[21.6, 29.6], [26, 31.6], [30, 29.6], [31.6, 25.4], [29, 21.4]], 1.2, farC, edge);
    // りんかく: からだの 肉 ＋ とさか ＋ しっぽの ひれ を ひとつに とかす（重いので blob が 1回だけ 計算して おぼえる）
    const T = finEdges(N.tail, N.finU, N.finD, 34);
    const fin = [...T.U, ...T.D.slice().reverse()];
    const base = 4;
    const topY = (x) => {
      const c = N.spine;
      let i = 0;
      while (i < c.length - 2 && x > c[i + 1][0]) i++;
      const t = Math.max(0, Math.min(1, (x - c[i][0]) / (c[i + 1][0] - c[i][0])));
      const w = [14.6, 16.4, 17.4, 17, 14];
      return c[i][1] + (c[i + 1][1] - c[i][1]) * t - (w[i] + (w[i + 1] - w[i]) * t) / 2;
    };
    const crest = [];
    const rays = [];
    crest.push([-79, topY(-70) + 1.5]);
    N.teeth.forEach(([x, h, lean, v], i) => {
      const nx = N.teeth[i + 1]?.[0] ?? -3.4;
      const y = topY(x);
      // はの 先は すこし うしろへ たおし、まるみを のこす（まっすぐ とがらせると やぶれた 紙に 見えた）
      crest.push([x - 0.9, y - h * 0.55], [x + lean + 0.5, y - h * 0.94], [x + lean + 1.6, y - h], [x + lean + 2.1, y - h * 0.84]);
      crest.push([x + (nx - x) * 0.72, topY(x + (nx - x) * 0.72) - v]);
      rays.push([[x + 0.6, y + 1], [x + 0.5, y - h * 0.5], [x + lean, y - h * 0.9]]);
    });
    crest.push([-1, topY(-1) + 1.4]);
    const under = [[0, topY(0) + base], [-30, topY(-30) + base], [-60, topY(-60) + base], [-78, topY(-70) + base + 2]];
    const out = blob([...N.flesh, { p: [...crest, ...under], k: 0.5 }, { p: fin, k: 0.5 }], { k: 3, step: 0.5, tol: 0.05 });
    shape(ctx, out, vgrad(ctx, -16, 16, ['#4a3a30', '#46382e', '#3c3028', '#483a30']), null);
    within(ctx, out, () => {
      // とさかと しっぽの ひれは うすい まく（からだより すこし あかるい ちゃ。ほそい すじ）
      const veil = [[-84, -20], ...N.teeth.map(([x]) => [x, topY(x) + 0.4]), [-1, topY(-1) + 1]];
      shape(ctx, [...veil, [-1, -20], [-84, -20]], 'rgba(122,98,78,0.55)', null);
      const flesh = finEdges(N.tail, N.tailW.map((w) => w / 2), N.tailW.map((w) => w / 2), 34);
      shape(ctx, [...flesh.U.slice(1), ...T.U.slice(1).reverse().map(([x, y]) => [x, y - 3])], 'rgba(122,98,78,0.5)', null);
      shape(ctx, [...flesh.D.slice(1), ...T.D.slice(1).reverse().map(([x, y]) => [x, y + 3])], 'rgba(122,98,78,0.4)', null);
      for (const l of rays) stroke(ctx, l, 'rgba(30,20,14,0.4)', 0.5);
      const r = seeded(12501);
      for (let i = 4; i < 32; i++) {
        if (r() < 0.25) continue;
        stroke(ctx, [flesh.U[i], [(flesh.U[i][0] + T.U[i][0]) / 2 + 1, (flesh.U[i][1] + T.U[i][1]) / 2]], 'rgba(30,20,14,0.14)', 0.4); // すじは つけねの 半分だけ うすく（ふちまで 引くと はねの すじに 見えた）
      }
    });
    const legs = [blob(chain(N.nearF, 2.2), { step: 0.5 }), blob(chain(N.nearH, 2.6), { step: 0.5 })];
    newtSkin(ctx, out, {
      seed: 12502, legs,
      // のどの ところと うしろあしの うしろで 細く とがって きえる（まっすぐ 切ると テープを はった ように 見えた）
      bellyTop: [[-83, 12.4], [-78, 11.3], [-72, 9.9], [-66, 8.7], [-58, 7.6], [-48, 6.9], [-34, 6.8], [-20, 7.8], [-8, 9], [2, 10.2], [7, 11.8], [11, 15]],
      band: resample(N.tail, 20).slice(1, 18),
      silver: [2, 4, 5.2, 5.6, 5.4, 4.8, 3.8, 2.6, 0.6],
      spots: {
        belly: [[-69, 11.4, 1.4, 0.9], [-64, 10.2, 1.8, 1.4], [-45, 9.6, 2.6, 1.3], [-39, 7.8, 1.3, 0.9], [-32, 10, 2, 1.5], [-24, 9.6, 2.8, 1.2], [-15, 11, 1.8, 1.2], [-9, 10, 1.1, 0.9], [-75.4, 11.4, 1.5, 0.8], [6.6, 11.4, 1.7, 1], [12.4, 12.4, 1.6, 0.9]],
        dark: [[-71, 1.6, 1.7], [-63, -1.4, 1.9], [-58, 3.4, 1.4], [-50.6, -1.8, 2.3], [-44, 2.6, 1.7], [-37, -2.4, 1.6], [-33.6, 3.4, 2.1], [-26, -1.6, 2.2], [-20, 4.4, 1.5], [-14, 0.4, 2.1], [-6, 3.4, 1.8], [-2, -0.4, 1.3], [-76, 5.2, 1.2], [22, -5.6, 1.6], [34, -7.4, 1.9], [47, -9, 1.5], [27, 13.4, 1.3], [44, 11.6, 1.5], [60, -10, 1.3], [58, 7.4, 1.1], [15, 2.4, 1.6], [28, -10.6, 1.4], [40, -3.6, 1.2], [36, 14, 1.2], [52, 9.6, 1.4], [68, -10.4, 1.2], [70, 1.6, 1]],
      },
    });
    volume(ctx, out, { dark: 0.14, wide: 2.2, light: 0.05 });
    wetShine(ctx, out, [[-89, 2.4], [-86, 0.2], [-81, -1]], [[[-91, 5.4], [-90.4, 3.6], [-88.8, 2.4]]], 0.45);
    shape(ctx, out, null, edge, 0.5);
    // てまえの ゆび（まえ 4本・うしろ 5本。ほそく ながい）
    newtFoot(ctx, [-63, 20.2], [-67.4, 22.8], 2.9, [[-74, 19.6], [-76.6, 23.6], [-74.4, 28], [-68.6, 29.8]], 1.45, null, edge);
    newtFoot(ctx, [4.8, 22.4], [2.8, 26.6], 3.1, [[-4.6, 26.8], [-4, 31], [0.4, 34], [5.8, 34], [9.6, 30.6]], 1.45, null, edge);
    // 口・はなの あな・目
    stroke(ctx, [[-92.4, 7.4], [-88, 8.4], [-82, 8.6], [-76, 8.5], [-72.6, 8]], 'rgba(8,4,2,0.85)', 0.55);
    disc(ctx, -91.2, 3.8, 0.38, '#080402');
    mEye(ctx, -82.8, 1.6, 2.2, { iris: '#d6a23a', pupil: 'round', pr: 0.56, ring: 'rgba(8,4,2,0.95)' });
  },
};

// 2まいめ（りくで くらす ころ）: 同じ オスの はると べつの きせつ。大きな とさかは なくなり、せなかには ひくい でこぼこの なごり だけ。しっぽの ひれも
// ひくく、ぎんいろの 帯は すこし くすんで のこる。からだの 長さの 比は 1まいめと 同じ。
// からだは 1本の 板に しない: くびで すこし ほそく、かたが もちあがり、おなかは ふくらんで、こしの まえで また ほそく なる。しっぽは 下へ
// まがって、先の 3ぶんの1が じめんに つく。じめんは ひくい 土と こけ・かれ葉 だけで、ふちの 線は 引かず はしを ぼかす（ふちの はっきりした
// みどりの レンズの 形は、葉っぱや サーフボードに 見えた）。あたまは じめんより 上の 何も ない ところへ 出す
const LANDNEWT = (() => {
  const G = 25;
  const spine = [[-69, 5], [-57, 4.4], [-40, 8], [-20, 8.8], [0, 7.6]];
  const tail = [[0, 7.6], [15, 9.4], [31, 13], [47, 18.4], [62, 21.6], [78, 23], [92, 22.6]];
  const nearF = [[-57, 9.6, 3.6], [-50.6, 16.6, 2.8], [-60, 22.8, 2]];
  const farF = [[-61, 9, 3.1], [-69.4, 14.6, 2.4], [-73.4, 20.8, 1.7]];
  const nearH = [[0, 9.6, 4.4], [-8.4, 16.4, 3.1], [-1.4, 21.8, 1.7]];
  const farH = [[4, 9, 3.6], [15, 15, 2.7], [17.6, 21.2, 1.8]];
  // ちぢんだ とさかの なごり: せなかに そった ひくい ふぞろいな でこぼこ（はるの 絵と 同じ いきものだと わかる しるし。資料:「とさかは からだへ ちぢむ」）
  const ridge = [[-66, 2], ...[[-62, -2], [-59, -3.8], [-55.6, -3.2], [-52, -4.8], [-48.6, -3.4], [-44.6, -4], [-41, -2.2], [-37, -3.4], [-33, -1.9], [-28.6, -3.2], [-24.6, -1.9], [-20, -2.8], [-15.6, -1.3], [-11, -1.9], [-6, 0.2]], [0, 3], [-20, 6], [-45, 5]];
  return {
    G, spine, tail, nearF, farF, nearH, farH,
    body: [
      { e: [-81, 2.4, 10.4, 6.3, 0.16] },
      { e: [-89, 2.4, 4.8, 4.2, 0.12], k: 3 },
      { e: [-80, 5.6, 8.8, 3.2, 0.1], k: 3 },
      { c: [-74, 4, 5.6, -66, 5, 5.4], k: 3 },
      ...tailParts(spine, [11.6, 17, 18.4, 19.4, 14], { n: 18, k0: 3, k1: 0.5 }),
      ...tailParts(tail, [14, 13.8, 13, 11.4, 8.8, 5.4, 1], { n: 26, k0: 0.4, k1: 0.4 }), // しっぽは よこから 見ると たてに ひろい（ほそい 円い しっぽだと トカゲに 見えた）
      { p: ridge, k: 0.4 },
      ...chain(nearF, 2.6),
      ...chain(nearH, 3),
    ],
  };
})();
const newtOnLand = {
  box: [-96, -8, 95, 31],
  draw(ctx) {
    const N = LANDNEWT;
    const edge = '#17100c';
    const farC = '#2c231d';
    // 土と こけ（ひくく うすい。4本の あしと しっぽが ぜんぶ のる 長さに し、両はしは だんだん うすく きえる。みじかい 土に したら、
    // 前あしと しっぽが 空中に 出て、うかんで いる ように 見えた）
    // ふちは だんだん うすい 面を かさねて ぼかす（かたい ふちだと、紙の 帯を しいた ように 見えた）
    const r = seeded(12520);
    const soilAt = (len, up, dn) => {
      const wave = (i) => Math.min(1, 2.2 * Math.sin((i / 40) * PI));
      const out = [];
      for (let i = 0; i <= 40; i++) out.push([len * (i / 20 - 1), 24.4 - wave(i) * (up + r() * 0.7)]);
      for (let i = 40; i >= 0; i--) out.push([len * (i / 20 - 1), 24.6 + wave(i) * (dn + r() * 0.8)]);
      return out;
    };
    const fade = (a) => lgrad(ctx, -94, 0, 94, 0, ['rgba(206,192,162,0)', `rgba(206,192,162,${a})`, `rgba(206,192,162,${a})`, `rgba(206,192,162,${a})`, 'rgba(206,192,162,0)']);
    for (const [len, up, dn, a] of [[94, 3.2, 4.8, 0.2], [91, 2.7, 4, 0.24], [87, 2.1, 3.2, 0.32], [81, 1.4, 2.3, 0.4]]) shape(ctx, soilAt(len, up, dn), fade(a), null);
    for (let i = 0; i < 90; i++) disc(ctx, (r() - 0.5) * 150, 22.4 + r() * 5, 0.2 + r() * 0.36, r() < 0.65 ? 'rgba(110,88,58,0.32)' : 'rgba(255,248,226,0.45)');
    shape(ctx, ell(-28, 25, 48, 1.5, 28), 'rgba(60,48,28,0.24)', null);
    // こけの かたまり（ひくい まるみを よせる。同じ 長さの 草を まっすぐ ならべた みどりの 四角は バーコードに 見えた）
    for (const [x, w] of [[-31, 8], [27, 6]]) {
      for (let i = 0; i < 46; i++) {
        const q = (r() + r() - 1) * w;
        const h = (1 - (q / w) ** 2) * 2.6;
        const k = i / 46; // うしろ（上）から 手前（下）へ
        shape(ctx, patch(x + q, 25.6 - h * (1 - k) * (0.5 + r() * 0.5), 0.5 + r() * 0.7, 0.4 + r() * 0.45, 0, r, 6, 0.3), ['#94a868', '#a3b577', '#869b5c', '#b2c189'][Math.floor(r() * 4)], null);
      }
    }
    // かれ葉 1まい（りくの もりの しるし。しっぽの 下 手前に ねかせる）
    const leaf = [[37, 28, 1], [41, 25.8], [47, 25.2], [53, 26.2], [58, 27.9, 1], [53, 29.4], [46, 30], [41, 29.4]];
    shape(ctx, leaf, lgrad(ctx, 37, 25, 58, 30, ['#c89a5c', '#b07f45', '#94683a']), '#7a5630', 0.35);
    stroke(ctx, [[34.6, 28.6], [40, 27.9], [48, 27.5], [57, 27.9]], '#7a5630', 0.4);
    for (const [x, d] of [[42, 1.5], [46.4, 1.8], [50.6, 1.4]]) for (const k of [-1, 1]) stroke(ctx, [[x, 27.7], [x + 2, 27.6 + k * d]], 'rgba(98,66,34,0.6)', 0.28);
    // しっぽの 先の 3ぶんの1が じめんに つく ところの かげ
    shape(ctx, ell(72, 25.2, 21, 1.1, 24), 'rgba(70,58,44,0.16)', null);
    farFill(ctx, [...chain(N.farF, 2.2), ...chain(N.farH, 2.4)], farC, edge, 2);
    newtFoot(ctx, [-72.4, 18.6], [-74.2, 21.6], 2, [[-81, 20.8], [-82.4, 23], [-79, 24.8], [-73.4, 25]], 1.1, farC, edge);
    newtFoot(ctx, [17, 18.4], [16.4, 21.4], 2.2, [[9, 20.8], [7.4, 22.8], [9.8, 24.6], [15, 25.2], [20, 24.4]], 1.1, farC, edge);
    const out = blob(N.body, { k: 3, step: 0.5 });
    shape(ctx, out, vgrad(ctx, -4, 22, ['#483a32', '#42362d', '#46382f']), null);
    const legs = [blob(chain(N.nearF, 2.2), { step: 0.5 }), blob(chain(N.nearH, 2.6), { step: 0.5 })];
    newtSkin(ctx, out, {
      seed: 12522, legs, dull: 0.7, // りくでも オスの ぎんいろの 帯は のこる ことが 多い（資料）
      // のどで 細く とがり、こしの まえで きえる
      bellyTop: [[-76, 9.4], [-70, 9.6], [-62, 9.4], [-54, 9.8], [-44, 10.8], [-32, 11.6], [-20, 11.6], [-10, 10.8], [-2, 11], [3, 12.6], [7, 16]],
      band: resample(N.tail, 20).slice(1, 18),
      silver: [1.4, 3, 4, 4.4, 4.2, 3.4, 2.4, 1.2, 0.3],
      spots: {
        belly: [[-64, 11.4, 1.7, 1], [-47, 13.4, 2.6, 1.4], [-39.6, 15.4, 1.9, 1.2], [-32, 13.4, 1.6, 0.9], [-26.6, 15.4, 2.8, 1.4], [-18, 13.6, 2, 1.1], [-11.4, 14.4, 1.7, 1.2], [-71.6, 11, 1.3, 0.8]],
        dark: [[-71, 2.4, 1.4], [-63, 1, 1.7], [-58, 5.6, 1.4], [-50, 1.6, 2], [-43.6, 7, 1.7], [-37, 2.2, 1.6], [-31.6, 8.2, 2], [-25, 2.8, 2.1], [-18, 8.4, 1.5], [-12, 3.4, 1.9], [-4, 6, 1.7], [4, 4.2, 1.4], [16, 5.6, 1.5], [30, 9.4, 1.5], [44, 14.2, 1.3], [-77, 5.4, 1.1]],
      },
    });
    volume(ctx, out, { dark: 0.18, wide: 2.8, light: 0.1 });
    within(ctx, out, () => {
      // ざらざらの いぼ（クシイモリの はだは こまかい いぼだらけ。つるつるだと トカゲや アカハライモリに 見えた）。ぬれて いない りくの はだなので
      // 光は 入れず、ふぞろいな 小さい つぶに する（1つずつ 光らせたら、ビーズを ぬいつけた ように 見えた）
      const q = seeded(12530);
      for (let i = 0; i < 230; i++) {
        const x = -88 + q() * 128;
        const y = -4 + q() * 16 + Math.max(0, x - 5) * 0.2;
        const k = 0.2 + q() * q() * 0.42;
        shape(ctx, patch(x, y, k * 1.25, k * 0.85, q() * PI, q, 5, 0.35), q() < 0.7 ? 'rgba(12,8,6,0.42)' : 'rgba(128,108,92,0.4)', null);
      }
      // とさかの なごりの つけねの かげ
      stroke(ctx, resample([[-66, 0.6], [-56, -1], [-40, 0.8], [-20, 1.4], [0, 2.6], [16, 4.4]], 30), 'rgba(10,6,4,0.3)', 0.9);
      // おなかの まるみの すじ（わきの 下）
      stroke(ctx, [[-50, 6], [-46, 10.4], [-45, 14]], 'rgba(10,6,4,0.22)', 1.2);
      stroke(ctx, [[-10, 5], [-13, 9.6], [-11, 13]], 'rgba(10,6,4,0.22)', 1.2);
    });
    wetShine(ctx, out, [[-90, 0.2], [-87, -1.7], [-82, -2.9]], [[[-92, 3], [-91.4, 1.2], [-89.8, 0]]], 0.45);
    shape(ctx, out, null, edge, 0.5);
    newtFoot(ctx, [-57.6, 20.6], [-60.8, 23], 2.5, [[-69, 22], [-70.6, 24.8], [-66.6, 27], [-59.6, 27.2]], 1.35, null, edge);
    newtFoot(ctx, [-4, 19.8], [-0.8, 23.2], 2.3, [[-8.6, 22.6], [-10.2, 25], [-6.8, 27], [-1, 27.6], [4.6, 26.4]], 1.35, null, edge, [0, 1]); // 手くびの むきを すねに そろえる（ずらすと 足首に まるい こぶが 出た）
    stroke(ctx, [[-93, 4.7], [-89, 5.9], [-83, 6.6], [-77, 6.9], [-73.6, 6.7]], 'rgba(8,4,2,0.85)', 0.55);
    disc(ctx, -91.8, 1.1, 0.38, '#080402');
    mEye(ctx, -83.8, -0.6, 2.2, { iris: '#d6a23a', pupil: 'round', pr: 0.56, ring: 'rgba(8,4,2,0.95)' });
  },
};

export const SPECIES = {
  pancakeTortoise,
  redFootTortoise,
  snakeNeckedTurtle,
  tomatoFrog,
  greatCrestedNewt,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中。null は 2まいめ だけに つける 印）
export const MARK_POINTS = {
  pancakeTortoise: [[-16, -9], [0, 1], [-66, 0.8]],
  redFootTortoise: [[-50, 22], [31, -19], [-84.7, -25.3], [-22, -38]],
  snakeNeckedTurtle: [[-52, -12], [-90.5, -19.5], [26, -8], [-19, 22.8]],
  tomatoFrog: [[25, -24.4], [57, 5], [42, -18], [-24, 22]],
  greatCrestedNewt: [[-50.5, -13.8], [44, 3], [-28, 10], [-54, 5]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）: marks は [見分けポイントの 番号（0から）, x, y]
pancakeTortoise.alt = { ...pancakeCrack, marks: [[0, -20, -9], [1, 15, -10.4], [2, -66, 0.8]] };
snakeNeckedTurtle.alt = { ...neckFolded, marks: [[0, -38.6, 24.4], [1, -5, 35], [2, 8, -21], [3, 67, -4]] };
greatCrestedNewt.alt = { ...newtOnLand, marks: [[1, 46, 17.6], [2, -28, 14.6], [3, -52, 6]] };
