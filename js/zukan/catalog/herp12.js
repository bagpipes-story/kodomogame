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

// ふちの ある 太い 線（herp9.js の tube と 同じ）
function tube(ctx, pts, w, fill, edge, ew = 0.35) {
  stroke(ctx, pts, edge, w + ew * 2);
  stroke(ctx, pts, fill, w);
}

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

// にぶい つめ（herp7.js の nails と 同じ。リクガメの まるい 足の 前の ふちに ならべる）
function nails(ctx, foot, angs, sz, col) {
  const [cx, cy, rx, ry] = foot;
  for (const deg of angs) {
    const th = (deg * PI) / 180;
    const px = cx + rx * Math.cos(th);
    const py = cy + ry * Math.sin(th);
    let nx = Math.cos(th) / rx;
    let ny = Math.sin(th) / ry;
    const nl = Math.hypot(nx, ny);
    nx /= nl;
    ny /= nl;
    const tx = -ny;
    const ty = nx;
    const a = sz * 0.55;
    const h = sz * 0.6;
    const Q = (t, n) => [px + tx * t + nx * n, py + ty * t + ny * n];
    shape(ctx, [Q(-a, -0.5), Q(-a * 0.92, h * 0.55), Q(-a * 0.4, h * 0.95), Q(a * 0.3, h), Q(a * 0.88, h * 0.6), Q(a, -0.5)], col, 'rgba(16,12,8,0.7)', 0.35);
    stroke(ctx, [Q(-a * 0.55, h * 0.45), Q(0, h * 0.78)], 'rgba(255,250,236,0.25)', sz * 0.14);
  }
}

// 芯に そった 帯（herp9.js の bandOf と 同じ）
const bandOf = (spine, widths, n = 28) => snake(spine, widths, n).outline;

// あしもとの うすい かげ（herp9.js の shadowAt と 同じ）
const shadowAt = (ctx, x, y, rx, ry) => shape(ctx, ell(x, y, rx, ry, 28), 'rgba(70,58,44,0.14)', null);

// イモリの 足: てのひらから ゆびへ なめらかに ひろがる 1つの りんかく（あしの 先に ほそい 棒の ゆびを さすと、小枝や 鳥の あしを つけた ように
// 見えた）。ゆびは つけねが ふとく、先へ ほそい。wr = 手くびの 手前の 点（てのひらと あしの さかいを かくす）
function newtFoot(ctx, wr, palm, r, tips, w, fill, edge) {
  const parts = [{ c: [wr[0], wr[1], r * 0.86, palm[0], palm[1], r] }];
  for (const [x, y] of tips) {
    const m = [palm[0] + (x - palm[0]) * 0.3, palm[1] + (y - palm[1]) * 0.3];
    parts.push({ c: [m[0], m[1], w, x, y, w * 0.42], k: 1.1 });
  }
  const out = blob(parts, { step: 0.4 });
  shape(ctx, out, fill ?? lgrad(ctx, wr[0], wr[1], palm[0], palm[1], ['#42352c', '#4a3b30', '#524235']), null); // てのひらは あしと 同じ 色から はじめる
  // 手くびの うえは 線を 引かず、あしへ つづける
  edgeWhere(ctx, out, ([x, y]) => (x - wr[0]) * (palm[0] - wr[0]) + (y - wr[1]) * (palm[1] - wr[1]) > 0, edge, 0.5);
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

// アカアシガメの 赤い うろこ: 1まいずつ はなれた 角の ある 形（六角に ちかい たて）。まわりに くろい ひふが 見える。
// 光の つぶも かどの 光も 入れない（イクラや ほうせきに 見えた）。ひらたい 1色に する。
// list = [あしの 長さの どこか（0〜1）, 前の ふち（1）から うしろ（-1）, 大きさ, 色の 番号（-1 = ひふと 同じ くろい うろこ）]。
// 大きさも 間も ふぞろい。赤い うろこの まわりには くろい うろこも ならべる（赤だけが かたまると、何かを はりつけた ように 見えた）
function redPlates(ctx, J, list, w, tones, seed) {
  const r = seeded(seed);
  const len = [];
  for (let i = 0; i < J.length - 1; i++) len.push(Math.hypot(J[i + 1][0] - J[i][0], J[i + 1][1] - J[i][1]));
  const all = len.reduce((a, b) => a + b, 0);
  for (const [t, u, k, c] of list) {
    let d = t * all;
    let i = 0;
    while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const q = d / len[i];
    const [ax, ay, ar] = J[i].map((v, m) => v + (J[i + 1][m] - v) * q);
    const dx = (J[i + 1][0] - J[i][0]) / len[i];
    const dy = (J[i + 1][1] - J[i][1]) / len[i];
    const x = ax - dy * ar * u;
    const y = ay + dx * ar * u;
    const l = Math.hypot(dx, dy + 0.3);
    const px = dx / l;
    const py = (dy + 0.3) / l;
    const a = w * k * (u > 0.6 ? 0.78 : 1); // 前の ふちでは よこから 見えるので はばが せまい
    const h = w * k * 0.92;
    const j = () => (r() - 0.5) * 0.24;
    const Q = (m, n, z = 1) => [x + py * m * a + px * n * h, y - px * m * a + py * n * h, z];
    const pts = [Q(-0.62 + j(), -0.86, 0.5), Q(0.6 + j(), -0.88, 0.5), Q(1.02, -0.12 + j(), 0.5), Q(0.58 + j(), 0.74, 0.5), Q(j(), 1, 0.4), Q(-0.62 + j(), 0.7, 0.5), Q(-1.02, -0.1 + j(), 0.5)];
    shape(ctx, pts, c < 0 ? '#4a3c33' : tones[c], c < 0 ? 'rgba(10,6,4,0.8)' : 'rgba(40,6,4,0.9)', 0.45);
  }
}

// ---------- パンケーキガメ（よこから・左むき・ほんの すこし 上から 見て、いわばを のぼる ような 大またで あるく） ----------
// 資料の 数字: こうら 15〜18cm。いちばん 大きな メスで 長さ 17.7・はば 13.1・高さ 4.0cm（高さは 長さの 0.23）。リクガメで いちばん ひらたい。
// 円ばんの 形: まんなかの 6わりは ほぼ まっすぐで、まえと うしろは うすい ふち（厚さの 3ぶんの1）へ なだらかに 下がる。
// はしまで 厚くて まるいと、パンや まくらが つくえの あしに のった ように 見えた。まえの ふちは すこし もちあがる
// （うしろの ふちの 小さな くぼみは、こうらが かけて いる ように 見えたので 描かない）。
// 板は うすい きいろの まんなかを こい ちゃいろの 帯が かこみ、その 帯を きいろい ほそい すじが 4〜7本 よこぎる（インドホシガメの ほしに しない）。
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
    // 板 1まい: こい ちゃの 帯（地の 色）と、うすい きいろの まんなか。きいろい ほそい すじは 板の はしから 帯を よこぎって
    // まんなかの 手前まで。すじの 数・むき・こさは 1まいごとに かえ、すじの ほとんど ない 板も 入れる（どの 板も 同じ とげとげの 星に すると、
    // シールや ヒョウがらに 見えた）
    const scute = (u0, u1, f0, f1, rays, seed, big) => {
      const r = seeded(seed);
      const cu = (u0 + u1) / 2 + (r() - 0.5) * (u1 - u0) * 0.16;
      const cf = (f0 + f1) / 2 + (r() - 0.5) * (f1 - f0) * 0.14;
      const at = (ex, ey, t) => {
        const u = cu + (ex - cu) * t;
        return S.P(u, Math.max(cf + (ey - cf) * t, S.fsil(u)));
      };
      for (const p of rays) {
        const q = (p + (r() - 0.5) * 0.5 + 8) % 8;
        const [ex, ey] = q < 3 ? [u0 + ((u1 - u0) * q) / 3, f0] : q < 4 ? [u1, f0 + (f1 - f0) * (q - 3)] : q < 7 ? [u1 - ((u1 - u0) * (q - 4)) / 3, f1] : [u0, f1 - (f1 - f0) * (q - 7)];
        // すじの はしの むきを すこし ずらす（ぜんぶ 1点から 出すと 星に なる）
        const a = at(ex + (r() - 0.5) * (u1 - u0) * 0.24, ey, big * 0.7 + (r() < 0.25 ? 0.24 : 0));
        const b = at(ex, ey, r() < 0.7 ? 1 : 0.84);
        // 外の はしが ひろい くさび形に し、上下の はしへ 多く 出す（先が 細く、よこへ のびる 線だと、まんなかの まるに 虫の あしが はえた ように 見えた）
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const nx = -(b[1] - a[1]) / l;
        const ny = (b[0] - a[0]) / l;
        const w = 0.4 + r() * 0.42;
        shape(ctx, [[a[0] + nx * 0.3, a[1] + ny * 0.3, 1], [b[0] + nx * w, b[1] + ny * w, 1], [b[0] - nx * w, b[1] - ny * w, 1], [a[0] - nx * 0.3, a[1] - ny * 0.3, 1]], `rgba(224,188,104,${0.6 + r() * 0.4})`, null);
      }
      for (const [s, c] of [[big, 'rgba(178,132,62,0.75)'], [big * 0.86, '#cfa858'], [big * 0.62, '#dfc07a']]) shape(ctx, scuteLoop(S, u0, u1, f0, f1, s, cu, cf, r, 0.24, 14, 0.82), c, null);
    };
    const vR = [[0.3, 0.9, 1.7, 2.6, 4.4, 5.2, 6.1], [0.4, 1.3, 2.4, 4.3, 5, 5.5, 6.6], [0.2, 0.8, 1.8, 2.7, 4.6, 5.7, 6.5], [5.3], [0.9, 2, 2.7, 4.4, 5.2, 6.3]];
    const cR = [[0.2, 0.9, 1.6, 2.4, 4.4, 5.1, 5.8, 6.6], [0.2, 0.9, 1.6, 2.5, 4.4, 5.1, 5.7, 6.6], [2.4, 5.2, 6.7], [0.5, 1.4, 2.6, 4.3, 5, 6.2]];
    let sd = 12101;
    for (let i = 0; i < 5; i++) scute(vU[i] + 0.006, vU[i + 1] - 0.006, -fV + 0.03, fV - 0.03, vR[i], sd++, [0.6, 0.66, 0.6, 0.74, 0.62][i]);
    for (let i = 0; i < 4; i++) scute(cU[i] + 0.006, cU[i + 1] - 0.006, fV + 0.02, fM - 0.02, cR[i], sd++, [0.64, 0.58, 0.74, 0.62][i]);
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
  const nail = '#5a4420';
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
  for (const [f, angs] of T.farNails) nails(ctx, f, angs, 1.7, '#4a3818');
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
  for (const [f, angs] of T.nearNails) nails(ctx, f, angs, 1.8, nail);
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
  farNails: [[[-22.4, 30.6, 7.8, 2.6], [182, 164, 148]], [[15.4, 30.6, 6.6, 2.6], [182, 164, 148]]],
  nearNails: [[[-56, 32, 7.2, 2.6], [184, 166, 149, 133]], [[54, 32, 6.8, 2.6], [184, 164, 144]]],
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

// 2まいめ（いわの すきまに かくれる ところ）: 1まいめと 同じ むき・同じ こうらの まま、あしを まげて ひくく なり、上の いわと 下の いわの
// すきまに はいって いる。天じょうと ゆかは ほぼ へいこうに する（おくへ むかって とじる くさび形に したら、いわが 口を あけて カメを
// かんで いる ように 見えた）。おくの かべは 上の いわの つづきで、カメの うしろに すきまを あける。
// カメは しっぽの 先まで ぜんぶ 見せる（こうらの うしろを かげに けすと、うしろ半分が ない ように 見えた）。
// 天じょうと こうらの あいだに ひろい すきまを のこし、あたまと まえあしは いわの 外へ 出す（はさまって 出られない ように 見せない）
const PANCAKE_LOW = (() => {
  const nearF = [[-33, 6, 7.4], [-39, 12.6, 6.4], [-50, 19.6, 5]];
  const farF = [[-24, 5, 6.2], [-26, 12, 5.2], [-34, 18.4, 4.4]];
  const nearH = [[47, 5, 8.8], [43, 12, 7.4], [52, 18.6, 5.8]];
  const farH = [[30, 5, 7], [22, 11, 5.6], [14, 18, 4.6]];
  return {
    ...PANCAKE,
    G: 25,
    rows: 5,
    nearF, farF, nearH, farH,
    skin: [
      { e: [8, 6, 46, 5] },
      ...PANCAKE.neck,
      ...chain(nearF, 3),
      { e: [-52.6, 22.6, 7, 2.6, 0], k: 2.2 },
      ...chain(nearH, 3.2),
      { e: [50.4, 22.6, 6.8, 2.6, 0], k: 2.2 },
      ...tailParts([[50, 6], [62, 7], [72, 9.4], [78.4, 14]], [8, 7.4, 5.4, 1.4], { n: 10, k0: 2, k1: 0.4 }),
      { p: [[-80, 24.8], [90, 24.8], [90, 52], [-80, 52]], cut: true, k: 2 },
    ],
    far: [...chain(farF, 2.8), { e: [-35.6, 21, 6, 2.3, 0], k: 2 }, ...chain(farH, 2.8), { e: [11.6, 21, 7, 2.3, 0], k: 2 }, { p: [[-60, 23.2], [60, 23.2], [60, 52], [-60, 52]], cut: true, k: 2 }],
    farNails: [[[-35.6, 20.8, 6, 2.2], [178, 158, 138]], [[11.6, 20.8, 7, 2.2], [180, 162, 146]]],
    nearNails: [[[-52.6, 22.4, 7, 2.5], [184, 166, 149, 133]], [[50.4, 22.4, 6.8, 2.5], [184, 164, 144]]],
    elbow: [[[-36, 17.4], [-33.6, 15], [-32, 12.4]]],
  };
})();
// いわ 1まい: 角ばった りんかくに、光の あたる 面と かげの 面（かどばった 多角形）、ふちの 光、地衣類（いわに つく うすい まだら）、つぶ
function rockSlab(ctx, out, { base, planes, cracks, rims, lichen, seed }) {
  shape(ctx, out, base, null);
  within(ctx, out, () => {
    for (const [pts, c] of planes) shape(ctx, pts.map(([x, y]) => [x, y, 1]), c, null);
    const r = seeded(seed);
    // 地衣類は 1つの まるに せず、小さな かけらを よせて つくる
    for (const [x, y, s, c] of lichen) for (let i = 0; i < 9; i++) shape(ctx, patch(x + (r() - 0.5) * s * 2.6, y + (r() - 0.5) * s * 1.2, s * (0.2 + r() * 0.34), s * (0.14 + r() * 0.2), r() * PI, r, 9, 0.4), c, null);
    for (const l of cracks) {
      stroke(ctx, l, 'rgba(74,64,50,0.6)', 0.6, false);
      stroke(ctx, l.map(([x, y]) => [x + 0.7, y + 0.3]), 'rgba(255,250,238,0.35)', 0.45, false);
    }
    for (const l of rims) stroke(ctx, l, 'rgba(255,252,244,0.6)', 1.1, false);
  });
  sprinkle(ctx, out, 220, 0.42, 'rgba(92,80,62,0.3)', seed + 1);
  sprinkle(ctx, out, 120, 0.4, 'rgba(255,252,240,0.4)', seed + 2);
  shape(ctx, out, null, '#7e7464', 0.65);
}
// いわば: 大きな いわが 右がわで 下の いわに どっしり のり、左へ ひさしの ように はりだす。ひらたい 板を 2まい ならべて 白い ところに
// うかべたら、石の たな・ベンチ・水そうの かざり、おちて くる 板に 見えたので、あつい かたまり 2つと 根もとの 草で「いわやま」に する
const pancakeCrack = {
  box: [-95, -63, 119, 61],
  draw(ctx) {
    shape(ctx, ell(12, 56.6, 100, 3, 36), 'rgba(70,58,44,0.12)', null);
    // すきまの おく（入り口は あかるく、おくへ いくほど あたたかい かげ）
    const gap = [[-50, -28], [97, -28], [97, 30], [-50, 30]].map(([x, y]) => [x, y, 1]);
    shape(ctx, gap, lgrad(ctx, -50, 0, 94, 0, ['rgba(236,226,208,0)', '#e6dcc8', '#d3c5ab', '#ae9b7e', '#7d6b52']), null);
    // 下の いわ（カメの のる ところ。上の 面は ほぼ たいらで、下へ いくほど ひろがる）
    const ledge = [
      [-90, 27, 1], [-80, 22.6, 1], [-60, 21.2, 1], [-36, 19.8, 1], [-6, 20.4, 1], [26, 19.6, 1], [58, 20.4, 1], [84, 19.6, 1], [106, 22, 0.6], [114, 31, 0.6], [112, 41, 1], [116, 50, 0.6], [112, 57, 0.6],
      [84, 58.6, 1], [50, 57, 1], [14, 59, 1], [-26, 57.4, 1], [-58, 58.4, 1], [-84, 56, 0.6], [-91, 49, 0.6], [-87, 40, 1], [-93, 33, 0.6],
    ];
    rockSlab(ctx, ledge, {
      base: vgrad(ctx, 18, 59, ['#d6cab4', '#bbad95', '#95876f']),
      planes: [
        [[[-94, 28], [-84, 20], [-41, 17], [26, 16], [116, 17], [116, 27], [82, 29], [38, 27.4], [-8, 29.4], [-46, 27.6], [-74, 30.6]], '#e2d8c5'],
        [[[-95, 28], [-74, 30.6], [-62, 44], [-70, 60], [-95, 60]], '#ab9d85'],
        [[[-74, 30.6], [-46, 27.6], [-30, 38], [-36, 50], [-62, 44]], '#c9bca5'],
        [[[-46, 27.6], [-8, 29.4], [0, 43], [-30, 38]], '#b8aa92'],
        [[[-8, 29.4], [38, 27.4], [46, 41], [22, 48], [0, 43]], '#cdc0aa'],
        [[[38, 27.4], [82, 29], [76, 46], [46, 41]], '#aa9c84'],
        [[[82, 29], [116, 26], [118, 60], [92, 60], [76, 46]], '#b9ab93'],
        [[[-36, 50], [-30, 38], [0, 43], [22, 48], [10, 61], [-40, 61]], '#a29479'],
      ],
      cracks: [[[-46, 27.6], [-40, 35], [-44, 44], [-38, 52]], [[38, 27.4], [44, 36], [40, 47]]],
      rims: [[[-90, 28.4], [-74, 31], [-46, 28], [-8, 29.8], [38, 27.8], [82, 29.4], [112, 27]]],
      lichen: [[-60, 38, 5.4, 'rgba(170,170,112,0.55)'], [18, 37, 4.8, 'rgba(232,226,196,0.6)'], [94, 40, 5, 'rgba(170,170,112,0.5)'], [-14, 50, 4, 'rgba(232,226,196,0.4)']],
      seed: 12141,
    });
    shape(ctx, ell(2, 24.4, 62, 2, 28), 'rgba(60,46,28,0.3)', null);
    pancakeBody(ctx, PANCAKE_LOW);
    // すきまの かげ: うしろへ いくほど すこしだけ くらい（こうらの 形と もようは しっぽまで 見える こさに とめる）
    const shade = lgrad(ctx, 4, 0, 94, 0, ['rgba(80,62,42,0)', 'rgba(80,62,42,0.14)', 'rgba(80,62,42,0.4)']);
    within(ctx, ledge, () => {
      ctx.fillStyle = shade;
      ctx.fillRect(4, 19, 98, 8.6);
    });
    within(ctx, gap, () => {
      ctx.fillStyle = shade;
      ctx.fillRect(4, -34, 96, 53);
      // 天じょうの すぐ 下の かげ（入り口の がわは ななめに 細く して、まっすぐな はしを 見せない）
      shape(ctx, [[-42, -26, 1], [96, -26, 1], [96, -10, 1], [-6, -10, 1]], vgrad(ctx, -24, -10, ['rgba(70,54,36,0.42)', 'rgba(70,54,36,0)']), null);
    });
    // 上の いわ: まるみの ある 大きな かたまり。右の はしは 下の いわの 上まで おりて、しっかり のって いる
    const roof = [
      [-54, -30, 0.6], [-56, -38, 0.6], [-46, -46, 0.6], [-28, -50, 1], [-8, -57, 0.6], [22, -61, 0.6], [50, -58.6, 1], [76, -52, 0.6], [96, -40, 0.6], [104, -24, 1], [113, -8, 0.6], [112, 10, 1], [115, 22, 0.6],
      [104, 27, 0.6], [92, 24, 0.6], [87, 14, 1], [90, 2, 1], [85, -10, 0.6], [77, -19, 0.6], [54, -21, 1], [24, -22.6, 1], [-8, -21, 1], [-32, -23.4, 1], [-46, -23, 0.6],
    ];
    rockSlab(ctx, roof, {
      base: vgrad(ctx, -60, 26, ['#d8ccb7', '#b9ab93', '#93856d']),
      planes: [
        [[[-58, -31], [-58, -42], [-28, -52], [-20, -38], [-40, -30]], '#d9cdb8'],
        [[[-28, -52], [-8, -60], [22, -63], [16, -46], [-20, -38]], '#cbbea7'],
        [[[22, -63], [50, -61], [78, -54], [62, -40], [16, -46]], '#ded3bf'],
        [[[78, -54], [98, -42], [106, -24], [84, -24], [62, -40]], '#c2b59d'],
        [[[106, -24], [117, -8], [114, 10], [98, 4], [84, -24]], '#ac9e86'],
        [[[114, 10], [118, 24], [104, 30], [86, 26], [84, 6], [98, 4]], '#998b73'],
        [[[-58, -31], [-40, -30], [-20, -38], [16, -46], [62, -40], [84, -24], [98, 4], [84, 6], [76, -16], [-50, -16]], '#ab9d85'],
        [[[-20, -38], [16, -46], [24, -32], [2, -28]], '#bbae97'],
        [[[16, -46], [62, -40], [56, -29], [24, -32]], '#a89a82'],
      ],
      cracks: [[[-20, -38], [-15, -32], [-19, -26]], [[62, -40], [57, -32], [61, -25]], [[84, -24], [92, -14], [90, -4]]],
      rims: [[[-55, -31], [-40, -30.4], [-20, -38.4], [16, -46.4], [62, -40.4], [84, -24.4]]],
      lichen: [[-38, -40, 4.6, 'rgba(170,170,112,0.55)'], [36, -51, 6, 'rgba(232,226,196,0.65)'], [86, -36, 5, 'rgba(170,170,112,0.45)']],
      seed: 12151,
    });
    // 根もとの かわいた 草（いわが じめんに ある しるし。ひくく、カメから はなす）
    const r = seeded(12171);
    for (const [x, w] of [[-78, 9], [30, 7], [98, 10]]) {
      for (let i = 0; i < w * 2; i++) {
        const q = x + (r() - 0.5) * w * 1.6;
        const l = 5 + r() * 6;
        stroke(ctx, [[q, 59.4], [q + (q - x) * 0.2, 59.4 - l * 0.6], [q + (q - x) * 0.7 + (r() - 0.5) * 2, 59.4 - l]], ['#9fa565', '#b8b070', '#c9bd80'][Math.floor(r() * 3)], 0.7, false);
      }
    }
  },
};

// ---------- アカアシガメ（よこから・左むき・くびを のばして 前へ ふみだす） ----------
// 資料の 数字: こうら 30〜40cm。こうらは ひくく ながい かまぼこ形（長さが 高さの 2ばい くらい。上は ひらたく、まえと うしろは きゅうに おちて まるい）。
// つるりと して こぶは ない（インドホシガメの こぶ・ガラパゴスゾウガメの 高い ドームに しない）。色は くろ〜こい こげちゃで、
// 板 1まいずつの まんなかに きいろ〜うすい オレンジの ぼんやりした もようが 1つ（すじは 出さない）、ふちの 板の 下にも 小さく 1つずつ。
// ひふは くろっぽく、まえあしの 前の 面に 大きな まっかな うろこが ならぶ（いちばんの 目じるし。資料に「かさならないか、ほんの すこし
// かさなる」と あるので、1まいずつ くろい ひふで 分ける。すきまなく かさねたら、けがの 血や ほのお・花びらに 見えた）。うしろあしと しっぽにも すこし。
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
  group: 'tortoise', level: 2, similar: ['galapagosTortoise', 'boxTurtle', 'starTortoise'],
  box: [-99, -46, 83, 44],
  draw(ctx) {
    const T = REDFOOT;
    const S = T.S;
    const edge = '#120d0a';
    const nail = '#6a5a48';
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
        if (lx0 < 0) redPlates(ctx, T.farF, [[0.5, 0.6, 0.8, 0], [0.55, 0.06, 0.9, 1], [0.67, 0.72, 0.9, 1], [0.7, 0.18, 1, 0], [0.82, 0.66, 0.86, 2], [0.85, 0.12, 0.8, 1], [0.95, 0.5, 0.7, 0]], 2.4, ['#a82c1a', '#9a2616', '#b4351e'], 12203);
        ctx.fillStyle = vgrad(ctx, 10, 26, ['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)']);
        ctx.fillRect(lx0 - 2, 6, lx1 - lx0 + 4, 24);
      });
      shape(ctx, L, null, edge, 0.45);
    }
    nails(ctx, [-15, 36.8, 8.8, 2.6], [178, 160, 142], 1.7, '#4e4236');
    nails(ctx, [19, 36.8, 9.2, 2.6], [174, 154], 1.8, '#4e4236');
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
    redPlates(ctx, T.nearF, [
      [0.34, 0.1, 0.62, -1], [0.38, -0.4, 0.62, -1], [0.5, -0.72, 0.6, -1], [0.62, -0.8, 0.56, -1], [0.74, -0.7, 0.6, -1], [0.85, -0.5, 0.62, -1], [0.93, -0.56, 0.5, -1], [0.27, 0.5, 0.56, -1],
      [0.4, 0.62, 0.78, 4], [0.42, 0.02, 0.8, 3], [0.53, 0.88, 0.8, 1], [0.52, 0.32, 1.08, 0], [0.53, -0.26, 0.8, 2], [0.645, 0.64, 1.1, 2], [0.64, 0.02, 1.02, 1], [0.65, -0.46, 0.64, 4],
      [0.765, 0.92, 0.84, 3], [0.765, 0.34, 1.12, 0], [0.77, -0.24, 0.84, 3], [0.875, 0.64, 1, 1], [0.88, 0.04, 0.86, 2], [0.965, 0.4, 0.7, 4], [0.965, -0.12, 0.52, 0],
    ], 2.95, ['#dc3a1e', '#d2331c', '#e24a24', '#e4602e', '#cc3a20'], 12202);
    // うしろあしの かかとの ちかくに すこし
    redPlates(ctx, T.nearH, [[0.7, 0.52, 0.8, 1], [0.79, 0.16, 0.9, 0], [0.8, 0.72, 0.8, 2], [0.9, 0.42, 0.86, 1], [0.9, -0.04, 0.6, 4], [0.7, -0.02, 0.7, -1], [0.62, 0.3, 0.7, -1], [0.8, -0.36, 0.6, -1], [0.6, 0.72, 0.66, -1]], 2.7, ['#dc3a1e', '#d2331c', '#e24a24', '#e4602e', '#cc3a20'], 12204);
    nails(ctx, [-62, 37.6, 10, 3], [184, 167, 151, 136], 2.3, nail);
    nails(ctx, [67.4, 37.8, 10.6, 3], [180, 163, 146], 2.3, nail);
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
const NECK = (() => {
  const G = 25;
  const S = shellModel({ x0: -20, L: 94, base: 1, Wm: 36, Hm: 18.4, uh: 0.54, p: 2.3, q: 2.2, e: 0.66, tilt: 14, frontLift: 0.6, rearLift: 1.4 });
  const nearF = [[5, 7.4, 6.8], [0, 14.4, 5.4], [-10, 20, 3.1]];
  const farF = [[17, 7, 5.6], [19.4, 13.6, 4.6], [12.4, 18.8, 2.7]];
  const nearH = [[57, 8, 7.8], [54, 14.6, 6.2], [63.4, 20.6, 3.4]];
  const farH = [[42, 7, 6.2], [34, 13.4, 4.8], [38, 19, 2.9]];
  // ゆびの 先（まえあしは 前と すこし 外、うしろあしは かかとを うしろに して 前と 外）
  const toes = {
    nearF: [[-24.6, 21.4], [-27.4, 23.4], [-24.4, 25.2], [-18, 25.8]],
    farF: [[1.6, 20.2], [-0.4, 21.8], [2.4, 23.2], [7.6, 23.6]],
    nearH: [[49.4, 22.8], [47.6, 24.6], [51, 26.2], [57.4, 26.6]],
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
      ...paddleParts(nearH[2], toes.nearH, 3.2, 1.25),
      { e: [65.4, 22.6, 3, 2.6], k: 2 }, // うしろあしの かかと
      ...tailParts([[68, 7], [71.6, 8.4], [73.6, 10]], [4.6, 3.2, 1.4], { n: 5, k0: 2, k1: 0.3 }),
    ],
    far: [...chain(farF, 2.6), ...paddleParts(farF[2], toes.farF, 2.6, 1.05), ...chain(farH, 2.8), ...paddleParts(farH[2], toes.farH, 2.8, 1.05)],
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
// まんなかの うすい みぞ（上からだけ 見える）も 描く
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
  const at = (t, v) => {
    const w = W(t) * v;
    const dome = 17 * Math.max(0, 1 - Math.abs(2 * t - 1) ** 3) ** 0.5 * Math.max(0, 1 - Math.abs(v) ** 2.6) ** 0.55;
    const groove = -1.4 * Math.exp(-((v / 0.09) ** 2)) * Math.sin(PI * t);
    return P(-HL + 2 * HL * t, w, 9 + dome + groove);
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
  return { P, at, W, HL, outline };
})();
const neckFolded = {
  box: [-71, -56, 80, 56],
  draw(ctx) {
    const { P, at, outline } = TOPV;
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
    // 口（てまえの ふち）・はなの あな・目（てまえ だけ。むこうの 目は まぶたの もりあがり だけ。小さな 目を ふちに 描くと 虫に 見えた）
    stroke(ctx, [H(17, 0.9), H(14, 3), H(10, 4.6), H(5.6, 5.2)], 'rgba(14,10,6,0.75)', 0.45);
    for (const b of [-0.9, 0.9]) disc(ctx, ...H(15.8, b), 0.36, '#0e0a06');
    shape(ctx, ell(...H(10.4, -3), 1.9, 1.3, 14), 'rgba(40,35,28,0.5)', 'rgba(14,10,6,0.45)', 0.35);
    mEye(ctx, ...H(10.6, 2.7), 1.5, { iris: '#d2c06a', pupil: 'round', pr: 0.48, ring: 'rgba(14,10,6,0.95)' });
    // こうら
    const sh = outline;
    // こうらの かげ（くびの 上に おちる）
    within(ctx, nk, () => shape(ctx, sh.map(([x, y]) => [x - 1, y + 1.7]), 'rgba(0,0,0,0.4)', null));
    shape(ctx, sh, lgrad(ctx, -20, -36, 24, 40, ['#50483f', '#362f2a', '#221d1a']), null);
    within(ctx, sh, () => {
      const L = (list, c, w) => stroke(ctx, list.map(([t, v]) => at(t, v)), c, w);
      const col = 'rgba(8,5,3,0.85)';
      const vT = [0.06, 0.22, 0.4, 0.59, 0.78, 0.94];
      // まんなかの 板は 六角（よこの 板の さかいの ところで 外へ とがる）。まっすぐな 線で 四角に 分けると、レンガの かべに 見えた
      const hex = [[0.06, 0.24], [0.14, 0.36], [0.22, 0.28], [0.31, 0.44], [0.4, 0.28], [0.495, 0.44], [0.59, 0.28], [0.685, 0.42], [0.78, 0.26], [0.86, 0.35], [0.94, 0.2]];
      const vAt = (t) => {
        const i = Math.max(1, hex.findIndex((p) => p[0] >= t));
        const [p, q] = [hex[i - 1], hex[i]];
        return p[1] + ((q[1] - p[1]) * (t - p[0])) / (q[0] - p[0]);
      };
      for (const s of [-1, 1]) stroke(ctx, hex.map(([t, v]) => at(t, v * s)), col, 0.7, false);
      // 前の ふちの 板
      L(fsN(12).map((t) => [0.06, -0.82 + 1.64 * t]), col, 0.7);
      for (const v of [-0.4, 0.05, 0.46]) L([[0.06, v], [0.02, v]], col, 0.6);
      for (const v of [-0.82, 0.82]) L(fsN(24).map((t) => [0.05 + t * 0.9, v]), col, 0.7);
      for (const t of vT.slice(1)) L([[t, -vAt(t)], [t + 0.012, 0], [t, vAt(t)]], col, 0.7);
      for (const s of [-1, 1]) {
        for (const t of [0.31, 0.495, 0.685, 0.94]) L([[t, vAt(t) * s], [t + (t - 0.5) * 0.05, 0.82 * s]], col, 0.7);
        for (const t of [0.04, 0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.74, 0.84, 0.95]) L([[t, 0.82 * s], [t, 1.02 * s]], col, 0.6);
      }
      // まんなかの うすい みぞ（両はしへ ほそく きえる かげと、となりの うすい 光。同じ 太さの こい 線は あなに 見えた）
      const groove = (w, dv) => [...fsN(20).map((t) => at(0.12 + t * 0.76, dv - w * Math.sin(PI * t))), ...fsN(20).reverse().map((t) => at(0.12 + t * 0.76, dv + w * Math.sin(PI * t)))];
      shape(ctx, groove(0.11, 0.015), 'rgba(6,4,2,0.17)', null);
      shape(ctx, groove(0.055, 0.01), 'rgba(6,4,2,0.14)', null);
      shape(ctx, groove(0.05, 0.15), 'rgba(230,222,204,0.07)', null);
      // むこうの 肩の つや（光は 左上から）
      for (const w of [0.16, 0.1, 0.05]) shape(ctx, [...fsN(16).map((t) => at(0.12 + t * 0.62, -0.58 - w * Math.sin(PI * t))), ...fsN(16).reverse().map((t) => at(0.12 + t * 0.62, -0.58 + w * Math.sin(PI * t)))], 'rgba(236,228,210,0.07)', null);
    });
    volume(ctx, sh, { dark: 0.2, wide: 4.4, light: 0.1 });
    shape(ctx, sh, null, edge, 0.65);
  },
};

// ---------- トマトガエル（サビトマトガエルの メス。左むき・すこし 上の ななめ前から 見て、まるく ふくらんで すわる） ----------
// 資料の 数字: 6〜10cm（メスの ほうが 大きい）。ずんぐりと まるく、くびれの ない からだ。あたまは みじかく にぶく、からだに うもれる。
// 色は トマトの ような あか〜あかい だいだい（あしも 同じ 色）、おなかは 白っぽい。せなかの りょうがわに 目の うしろから こしへ とおる ほそい ひだ。
// せなかの もようは うすい むらと ひしがたの かげ（ごく うすい）。せなかの 弧は ひくく（高く もりあげると、せむしや こうらに 見えた）。
// あしは みじかく がっしり。まえあしの ゆびは 4本で みずかきが なく、うしろあしの ゆびは 5本で 4本めが いちばん 長い。きゅうばんも ない。
// いま いる カエルは みんな「むねを おこした すわりかたの 真横」なので、りんかくから かえる: ひくく 横に ひろい トマトの 形。
// ただし まるい かたまりだけだと カバや じゃがいもに 見えたので、かげでも カエルと わかる ところを りんかくに 出す:
// あたまの 上に もりあがる 目・じめんから すこし うく のど・おりたたんだ うしろあしの かかと・前へ のびる ひらたい 足。
// イチゴヤドクガエルの ほそい からだ・あおい あし、ベルツノガエルの つの・まだら・大きな 口、イエアメガエルの きゅうばんに しない。
// つやは ひかえめ（ゴムや グミの おもちゃに 見せない）
// ゆび: 1本ずつ つけねを ずらした ほそい 棒（1点から 出すと、てのひらの 中に うまって きりかぶの ような 手に なった）。先は まるい
const toesOf = (list, r0, r1) => list.map(([x0, y0, x1, y1]) => ({ c: [x0, y0, r0, x1, y1, r1], k: 0.7 }));
const TOMATO = {
  // からだ: 点で 決めた ひとつづきの りんかく。左が あたま（目の ところは ひくく）、せなかは まるい 弧、右の おしりは ひくく おちる
  body: [
    [-62, 9.4], [-61, 2.6], [-57, -3.6], [-51.6, -8.2], [-45, -11.4], [-36, -14.4], [-27.4, -17.4], [-16, -21.6], [0, -24], [17, -23.4], [32, -19.2], [44, -11.6], [52, -2.6], [56, 8], [54.6, 17],
    [47, 26], [32, 32], [12, 35], [-8, 34.6], [-24, 32], [-38, 28.8], [-50, 24], [-58.4, 17.6],
  ],
  // うしろあし（おりたたむ）: もも = こしから ひざへ 前 下む きの ひろい たまご形で、からだに とけこむ。すね = 同じ ひざの まるみの 中から
  // かかとへ もどり、ももの すぐ 下に ぴったり かさなる（すねだけを べつの 棒に して はしを 線で かこむと、くだを さした おもちゃの あしに 見えた）。
  // 足 = おしりの 下の かかとから 前へ じめんに ひらたく のびて、5本の ゆびへ わかれる
  thigh: [{ c: [44, 11.6, 13.6, 27.6, 20, 9.6] }],
  leg: [
    { c: [44, 11.6, 13.6, 27.6, 20, 9.6] },
    { c: [27.4, 23.6, 7.6, 49, 33.6, 4.9], k: 2 },
    { c: [49.6, 36.6, 3.9, 34, 39.8, 2.8], k: 1.6 }, // 足の うらがわの 長い ところ
    ...toesOf([[36, 38, 24.6, 34.4], [35, 38.6, 17.6, 36.2], [34, 39.4, 11, 39.2], [34, 40.6, 6.4, 42.8], [36, 41.2, 16.6, 46.2]], 1.9, 0.75),
  ],
  // まえあし: かた → うしろへ はった ひじ → 細い 手くび → 4本の ほそい ゆび（3本めが いちばん 長い）
  arm: [
    { c: [-12, 13, 8.4, -7, 25, 6] },
    { c: [-7, 25, 5.8, -18.6, 36.4, 3.1], k: 2.6 },
    { c: [-18.6, 36.4, 3.1, -21, 38.6, 2.6], k: 1.6 },
    ...toesOf([[-21, 36.8, -31.6, 33.6], [-22, 38, -37, 36.8], [-22, 39.2, -38.4, 40.6], [-20.6, 40, -31.4, 43.8]], 1.9, 0.85),
  ],
  farArm: [
    { c: [-32, 20, 6, -28.4, 28, 4.8] },
    { c: [-28.4, 28, 4.6, -40, 34.4, 2.6], k: 2 },
    ...toesOf([[-40, 33.6, -49.6, 30.6], [-41, 34.4, -54, 33], [-41, 35.2, -54.6, 36.2], [-39.6, 36, -47.4, 38.8]], 1.7, 0.75),
  ],
};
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

const tomatoFrog = {
  group: 'narrowMouth', level: 2, similar: ['strawberryPoisonFrog', 'hornedFrog', 'rainFrog'],
  box: [-66, -29, 63, 48],
  draw(ctx) {
    const edge = '#5e140a';
    const red = '#dc3c1e';
    const line = 'rgba(94,20,10,0.85)';
    shadowAt(ctx, 2, 41.6, 58, 4);
    // むこうの まえあし（のどの ふくらみの うしろから 出る）
    shape(ctx, blob(TOMATO.farArm, { k: 2, step: 0.5 }), vgrad(ctx, 16, 38, ['#7e1f0e', '#a92e16', '#b43018']), edge, 0.5);
    // むこうの 目（からだの むこうから もりあがりの 上だけ 見える。からだより 先に 描いて、つけねを からだの 中に かくす）
    shape(ctx, [[-54, -2], [-54.2, -9.4], [-51.8, -13.8], [-47.8, -15], [-44, -13], [-43, -4]], '#cc3a1e', edge, 0.5);
    mEye(ctx, -50.4, -10.4, 2.3, { iris: '#c89a3a', pupil: 'bar', pr: 0.62, ring: 'rgba(40,8,2,0.95)' });
    // からだ（目の もりあがりを りんかくに 入れる）
    const body = blob([{ p: resample([...TOMATO.body, TOMATO.body[0]], 90) }, { e: [-39.8, -13, 6.8, 6.6, 0.1], k: 2.4 }, { ...TOMATO.thigh[0], k: 3 }], { step: 0.7 });
    shape(ctx, body, rgrad(ctx, -12, -14, 84, ['#e85734', '#e04322', red, '#b82c14']), null);
    // せなかの 2本の ひだの 道すじ（目の まぶたの うしろから こしまで とぎれない。すこし でこぼこ）
    const near = resample([[-33.4, -10.6], [-26, -11], [-15, -11.2], [-3, -10.4], [10, -8.8], [23, -5.4], [34, -0.6], [43, 6]], 40).map(([x, y], i) => [x, y + 0.2 * Math.sin(i * 1.3) + 0.14 * Math.sin(i * 2.9)]);
    const far = resample([[-35, -13.6], [-24, -16.6], [-6, -19.8], [12, -19.8], [28, -16], [41, -7.6]], 40).map(([x, y], i) => [x, y + 0.25 * Math.sin(i * 1.7)]);
    within(ctx, body, () => {
      // おなか・のどの 白っぽい 面（あごの 下から おなかの 下の ふちへ。上の ふちは やわらかく）
      const belly = [[-66, 11.6], [-57, 13.2], [-47, 15.2], [-38, 17.6], [-28, 21.4], [-12, 25], [8, 26.4], [24, 26.4], [34, 27.4], [41, 30], [44, 36], [44, 44], [-66, 44]];
      shape(ctx, belly.map(([x, y]) => [x, y - 1.6]), 'rgba(246,190,160,0.4)', null);
      shape(ctx, belly, vgrad(ctx, 12, 35, ['#f6e4d2', '#f2dcc8', '#dcbca4']), null);
      // せなかの うすい くらい もよう: ひだと ひだの あいだに ひしがたの かげと むら（1色の 赤に 見える くらい うすく）。
      // ばらばらの みじかい 線は ひっかききずに 見えた
      const at = (u, v) => {
        const i = Math.max(0, Math.min(39, Math.round(u * 39)));
        return [near[i][0] + (far[i][0] - near[i][0]) * v, near[i][1] + (far[i][1] - near[i][1]) * v];
      };
      for (const k of [1, 0.72]) shape(ctx, [at(0.5 - 0.36 * k, 0.5), at(0.34, 0.5 + 0.4 * k), at(0.56, 0.5 + 0.46 * k), at(0.5 + 0.4 * k, 0.54), at(0.62, 0.5 - 0.4 * k), at(0.36, 0.5 - 0.36 * k)], 'rgba(112,24,8,0.08)', null);
      const r = seeded(12401);
      // ごく うすい むら（ふちの ぼけた ふぞろいな 面を かさねる。あみめの 線を 引くと、ひびわれや うろこに 見えた）
      for (let i = 0; i < 26; i++) {
        const [x, y] = at(0.08 + r() * 0.84, 0.12 + r() * 0.76);
        const q = 1.6 + r() * 2.6;
        for (const m of [1.35, 0.8]) shape(ctx, patch(x, y, q * 1.5 * m, q * 0.7 * m, (r() - 0.5) * 0.7, r, 10, 0.3), 'rgba(112,24,8,0.05)', null);
      }
    });
    // ひふの こまかい つぶ（資料: 小さな あみめや てんが ある。ただの なめらかな 赤だと ゴムの おもちゃに 見えた）。せなかと わきだけに、うすく
    sprinkle(ctx, [[-52, -8], [-30, -14], [0, -23], [34, -17], [53, 2], [52, 14], [20, 15], [-20, 16], [-46, 9]], 320, 0.26, 'rgba(96,20,8,0.26)', 12405);
    sprinkle(ctx, [[-52, -8], [-30, -14], [0, -23], [34, -17], [53, 2], [52, 14], [20, 15], [-20, 16], [-46, 9]], 150, 0.22, 'rgba(255,190,150,0.26)', 12406);
    volume(ctx, body, { dark: 0.16, wide: 6, light: 0.05 });
    within(ctx, body, () => {
      // むこうの ひだ（両はしへ ほそく きえる）
      shape(ctx, bandShape(far.slice(3, 37).map(([x, y]) => [x, y + 0.9]), [0, 1.2, 1.7, 1.2, 0], { n: 30 }), 'rgba(100,20,6,0.22)', null);
      shape(ctx, bandShape(far.slice(3, 37), [0, 0.6, 0.9, 0.6, 0], { n: 30 }), 'rgba(246,132,92,0.7)', null);
      // てまえの ひだ（ほそく もりあがる すじ。すぐ 下に ちゃいろっぽい かげ）
      shape(ctx, bandShape(near.map(([x, y]) => [x, y + 1.7]), [0.8, 2.6, 3.2, 3, 2.4, 0.6], { n: 34, wob: 0.2, seed: 12402 }), 'rgba(96,30,12,0.34)', null);
      shape(ctx, bandShape(near, [0.9, 1.3, 1.4, 1.3, 1.1, 0.4], { n: 34, wob: 0.24, seed: 12403 }), '#ec6a42', null);
      shape(ctx, bandShape(near.map(([x, y]) => [x, y - 0.4]), [0.2, 0.4, 0.45, 0.4, 0.3, 0.1], { n: 34, wob: 0.3, seed: 12404 }), 'rgba(255,206,172,0.5)', null);
      // やわらかい まるみの 光（ごく よわく）
      ctx.fillStyle = rgrad(ctx, -4, -17, 24, ['rgba(255,226,200,0.13)', 'rgba(255,226,200,0)']);
      ctx.fillRect(-30, -42, 54, 50);
      ctx.fillStyle = rgrad(ctx, -53, 3, 9, ['rgba(255,226,200,0.13)', 'rgba(255,226,200,0)']);
      ctx.fillRect(-63, -7, 20, 20);
      // みみの まく（小さく うすい わ。目の はばの 3ぶんの1）
      shape(ctx, ell(-27, -4.2, 2, 2.4, 14), 'rgba(140,28,10,0.16)', 'rgba(110,18,6,0.28)', 0.35);
    });
    shape(ctx, body, null, edge, 0.65);
    // 口の 線（まっすぐ。うしろの はしは 上げも 下げも しない: 下げると おこった 顔に 見えた）
    stroke(ctx, [[-61.8, 10.6], [-56, 11.3], [-49, 11.6], [-42, 11.6], [-36.4, 11.4]], 'rgba(70,12,4,0.85)', 0.7);
    // はなの あな
    disc(ctx, -58.6, 2, 0.6, '#4a0e06');
    disc(ctx, -55.6, -2.6, 0.45, '#4a0e06');
    // てまえの 目（まぶたの もりあがりの 中。きんいろの こうさいに よこ長の ひとみ）
    shape(ctx, ell(-39.8, -11.2, 6.2, 5.8, 22), rgrad(ctx, -41, -13.6, 8, ['#e85734', '#d23a1c']), null);
    stroke(ctx, [[-45.8, -9], [-45.4, -14], [-41.4, -16.8], [-36.6, -16], [-33.9, -12.2], [-34.6, -8.4]], 'rgba(94,20,10,0.5)', 0.5);
    mEye(ctx, -40.2, -10.6, 3.8, { iris: '#b98a34', pupil: 'bar', pr: 0.66, ring: 'rgba(40,8,2,0.95)' });
    // 上まぶた（目の 上を すこし おおう。まんまるの 目を はると、おもちゃの 目に 見えた）
    shape(ctx, [[-45, -11.4], [-43, -13.4], [-40, -14], [-37.2, -13.2], [-35.2, -11], [-35.4, -14], [-38.6, -16.4], [-42.4, -16], [-45, -13.8]], '#d23a1c', null);
    stroke(ctx, [[-45, -11.4], [-43, -13.4], [-40, -14], [-37.2, -13.2], [-35.2, -11]], 'rgba(50,8,2,0.85)', 0.6);
    // うしろあし: もも・すね・足を 1つの りんかくで ぬる（上は からだへ とけこませる）。ももと すねの さかいは、ひざの 手前で 細く きえる おりめだけ
    const leg = blob(TOMATO.leg, { k: 1.4, step: 0.5 });
    shape(ctx, leg, lgrad(ctx, 46, -4, 34, 44, ['rgba(222,64,34,0)', 'rgba(222,66,36,0.75)', '#de4123', '#d43a1d', '#bd3017']), null);
    within(ctx, leg, () => {
      const fold = resample([[24.6, 27.2], [32, 26.6], [41, 28.4], [50, 30.4], [57, 29.6]], 20);
      shape(ctx, bandShape(fold.map(([x, y]) => [x, y + 1.6]), [0.2, 4, 5, 4, 2], { n: 20 }), 'rgba(90,14,4,0.16)', null);
      shape(ctx, bandShape(fold, [0.1, 0.8, 1.1, 0.9, 0.3], { n: 20 }), 'rgba(74,12,4,0.7)', null);
      // すねと 足の あいだの おりめ（かかとへ 細く きえる）
      shape(ctx, bandShape([[29, 37], [38, 37.6], [48, 36.4]], [0.2, 2, 0.2], { n: 12 }), 'rgba(90,14,4,0.36)', null);
      ctx.fillStyle = rgrad(ctx, 34, 13, 12, ['rgba(255,226,200,0.16)', 'rgba(255,226,200,0)']);
      ctx.fillRect(20, 0, 28, 26);
      shape(ctx, bandShape([[23, 29], [33, 33], [46, 35]], [0.2, 2.6, 0.2], { n: 14 }), 'rgba(255,214,184,0.14)', null);
    });
    edgeWhere(ctx, leg, ([x, y]) => (x < 27 && y > 14) || y > 27.6, line, 0.6);
    edgeWhere(ctx, leg, ([x, y]) => x >= 20 && x < 38 && y <= 14 && y > 2, 'rgba(94,20,10,0.24)', 0.6);
    // てまえの まえあし: かたは すきとおらせて わきへ とけこませる。うでと 手は 1つの りんかく（手ぶくろの ような さかいを 作らない）
    const arm = blob(TOMATO.arm, { k: 2, step: 0.5 });
    shape(ctx, arm, lgrad(ctx, -14, 8, -9, 44, ['rgba(222,64,34,0)', 'rgba(222,64,34,0.5)', '#dd4022', '#da3e20', '#c4341a']), null);
    within(ctx, arm, () => {
      stroke(ctx, [[0, 22], [-1, 27], [-8, 33], [-17, 41]], 'rgba(90,14,4,0.16)', 4);
      stroke(ctx, [[-14, 25.4], [-10, 27.6], [-6.6, 26.4]], 'rgba(90,14,4,0.34)', 0.7);
    });
    edgeWhere(ctx, arm, ([x, y]) => y > (x > -10 ? 20 : 23), line, 0.6);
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
// まがって、先の 3ぶんの1が じめんに つく。じめんは ひくい 土と こけ だけで、ふちの 線は 引かず はしを ぼかす（ふちの はっきりした
// みどりの レンズの 形は、葉っぱや サーフボードに 見えた）。あたまは じめんより 上の 何も ない ところへ 出す
const LANDNEWT = (() => {
  const G = 25;
  const spine = [[-69, 5], [-57, 4.4], [-40, 8], [-20, 8.8], [0, 7.6]];
  const tail = [[0, 7.6], [15, 9.4], [31, 13], [47, 18.4], [62, 21.6], [78, 23], [92, 22.6]];
  const nearF = [[-57, 9.6, 3.6], [-50.6, 16.6, 2.8], [-60, 22.8, 2]];
  const farF = [[-61, 9, 3.1], [-69.4, 14.6, 2.4], [-73.4, 20.8, 1.7]];
  const nearH = [[0, 9.6, 4.4], [-8.4, 16.4, 3.2], [0.6, 22.8, 2.1]];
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
    const r = seeded(12520);
    const soil = [];
    for (let i = 0; i <= 40; i++) soil.push([-94 + i * 4.7, 24.2 - Math.min(1, 2.6 * Math.sin((i / 40) * PI)) * (3 + r() * 0.9)]);
    for (let i = 40; i >= 0; i--) soil.push([-94 + i * 4.7, 24.6 + Math.min(1, 1.6 * Math.sin((i / 40) * PI)) * (3 + r() * 1.7)]);
    shape(ctx, soil, lgrad(ctx, -94, 0, 94, 0, ['rgba(212,200,172,0)', 'rgba(212,200,172,0.9)', '#d4c8ac', '#cfc2a4', 'rgba(212,200,172,0.9)', 'rgba(212,200,172,0)']), null);
    within(ctx, soil, () => {
      for (let i = 0; i < 110; i++) disc(ctx, -74 + r() * 148, 21 + r() * 8, 0.24 + r() * 0.4, r() < 0.6 ? 'rgba(110,88,58,0.3)' : 'rgba(255,248,226,0.4)');
      shape(ctx, ell(-28, 25, 48, 1.5, 28), 'rgba(60,48,28,0.26)', null);
    });
    for (const [x, w] of [[-38, 11], [-18, 7], [34, 10], [60, 7]]) {
      shape(ctx, patch(x, 24.6, w, 1.5, 0, r, 13, 0.34), '#b9c797', null);
      for (let i = 0; i < w * 3; i++) {
        const q = x + (r() - 0.5) * w * 1.7;
        stroke(ctx, [[q, 25.2], [q + (r() - 0.5) * 1.4, 23.2 - r()]], r() < 0.5 ? 'rgba(112,140,78,0.7)' : 'rgba(196,212,150,0.85)', 0.5, false);
      }
    }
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
      // ざらざらの いぼ（クシイモリの はだは こまかい いぼだらけ。つるつるだと トカゲや アカハライモリに 見えた）。くらい つぶの 上に 小さな 光
      const q = seeded(12530);
      for (let i = 0; i < 190; i++) {
        const x = -88 + q() * 128;
        const y = -4 + q() * 16 + Math.max(0, x - 5) * 0.2;
        const k = 0.34 + q() * 0.4;
        disc(ctx, x, y, k, 'rgba(12,8,6,0.5)');
        disc(ctx, x - k * 0.3, y - k * 0.4, k * 0.45, 'rgba(196,176,154,0.55)');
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
    newtFoot(ctx, [-0.6, 20.6], [-0.4, 23.4], 2.7, [[-8.6, 22.2], [-10.4, 24.8], [-7, 27], [-1, 27.6], [5, 26.4]], 1.35, null, edge);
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
  redFootTortoise: [[-50, 22], [31, -19], [-78, -20], [-22, -38]],
  snakeNeckedTurtle: [[-52, -12], [-82.5, -21.6], [26, -8], [-19, 22.8]],
  tomatoFrog: [[4, -20], [2, 8], [14, -8], [10, 31]],
  greatCrestedNewt: [[-38, -13], [44, 3], [-28, 10], [-54, 5]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）: marks は [見分けポイントの 番号（0から）, x, y]
pancakeTortoise.alt = { ...pancakeCrack, marks: [[0, -20, -9], [1, 0, 1], [2, -66, 0.8]] };
snakeNeckedTurtle.alt = { ...neckFolded, marks: [[0, -38.6, 24.4], [1, -5, 35], [2, 8, -10], [3, 67, -4]] };
greatCrestedNewt.alt = { ...newtOnLand, marks: [[1, 46, 17.6], [2, -28, 14.6], [3, -52, 6]] };
