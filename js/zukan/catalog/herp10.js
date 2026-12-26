// catalog/herp10.js — はちゅうるい・りょうせいるいの ずかん画（v0.51.0 で 足した トカゲ・ヤモリ・ムカシトカゲ 5種）。きまりは catalog/herp.js の 先頭。
// 組み方は OKを もらって いる 近い 種類から（はだ・うろこ・あしの 描き方だけ。からだの りんかくは 種類ごとに 点を 決めなおした）:
//   ムカシトカゲ ← ウミイグアナ（herp6.js）・グリーンイグアナ（herp2.js）の とげの 列と つぶの うろこ
//   クレステッドゲッコー・エダハヘラオヤモリ ← トッケイヤモリ（herp8.js）の 目と 先の ひろがった ゆび
//   パンサーカメレオン ← ジャクソンカメレオン（herp8.js）の とうの ような 目と ミトンの あし
//   トビトカゲ ← オキナワキノボリトカゲ（herp8.js）の うろこと つめの ある ゆび
// 5種とも すがたを ちがえた（じめんに 立つ／ななめの えだを のぼる／こえだで しっぽを 見せる／した を のばす／空を すべる）。色を けした かげでも 分かれる。
// 【写真との 見くらべ】5種とも 写真を 手に 入れられなかった（写真の サイトが つながらない・こんでいて ことわられた）。
// 比率・色は 文の 資料（動物園・博物館・論文の 説明と 数字）だけで 決めたので、写真と くらべる ときは ここから 見なおす こと。

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, snake,
} from '../draw.js';
import { groundShadow, claw, pebbles } from './dino.js';

// ---------- 部品（herp8.js から うつした もの。あちらでは その ファイルだけの 部品なので ここに 同じ ものを おく） ----------

// 小さな 点・いぼを、くっつかない ように 間を あけて ちらす（まったくの ばらばらだと 点が かたまって しみに 見えた）。put(x, y, r, rnd) で 1つずつ 描く
function scatter(ctx, pts, n, gap, [r0, r1], seed, put, where = null) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  const got = [];
  within(ctx, pts, () => {
    for (let k = 0; k < n * 14 && got.length < n; k++) {
      const x = x0 + rnd() * (x1 - x0);
      const y = y0 + rnd() * (y1 - y0);
      if (where && !where(x, y)) continue;
      const g = gap * (0.6 + rnd() * 0.9);
      if (got.some(([a, b]) => Math.hypot(a - x, b - y) < g)) continue;
      got.push([x, y]);
      put(x, y, r0 + rnd() * rnd() * (r1 - r0), rnd);
    }
  });
}

// ふちの ある 太い 線（ゆび など。fresh4.js の tube と 同じ）: まず ふちの 色で 太く、その 上に 中の 色
function tube(ctx, pts, w, fill, edge, ew = 0.35) {
  stroke(ctx, pts, edge, w + ew * 2);
  stroke(ctx, pts, fill, w);
}

// あしさき（ゆびを 扇形に ひろげる）。base = 手くび・足くび、fan = [[角度(度), 長さ], …]（0 = 右、90 = 下、180 = 左）。
// nail = つめの 長さ（0 = なし）。ヤモリの ゆびは geckoFoot
function foot(ctx, base, fan, w, fill, edge, { nail = 0, nailFill = '#2a2018', bend = 0.12 } = {}) {
  const [bx, by] = base;
  for (const [deg, len] of fan) {
    const a = (deg * PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    // ゆびは すこし 下へ（じめんへ）まがる
    const mid = [bx + ux * len * 0.5 - uy * len * bend * (ux < 0 ? -1 : 1), by + uy * len * 0.5 + Math.abs(ux) * len * bend * 0.4];
    const tip = [bx + ux * len, by + uy * len];
    tube(ctx, [[bx, by], mid, tip], w, fill, edge, 0.3);
    if (nail > 0) claw(ctx, tip, a + (ux < 0 ? -0.25 : 0.25), nail, Math.max(0.5, w * 0.6), nailFill, 'rgba(20,14,8,0.7)', ux < 0 ? -0.3 : 0.3);
  }
}

// じめんに 平らに おいた 足（てのひら・足の うら ＋ 前へ のびる ゆび）を からだの りんかくの 部品に する。
// ゆびも りんかくの 一部なので、うで → てのひら → ゆびが ひとつづきに なる（まるい あしの はしから ゆびを 出すと、花びらを つけた 切りかぶに 見えた）。
// sole = てのひらの だ円、ball = ゆびの つけねの あつまる ところ、tips = ゆびの 先（むこう → てまえ）、w = ゆびの 半分の はば
const toeLine = ({ ball, tips }, i) => {
  const [x, y] = tips[i];
  const a = [ball[0], ball[1] + (i / (tips.length - 1) - 0.5) * 1.6]; // つけねも すこしずつ ずらす
  return [a, [a[0] + (x - a[0]) * 0.55, a[1] + (y - a[1]) * 0.55 - 0.35], [x, y]]; // ゆびの まんなかが すこし うく
};
const flatFoot = (f, w, k) => [
  { e: f.sole, k },
  ...f.tips.flatMap((_, i) => {
    const [a, m, t] = toeLine(f, i);
    return [{ c: [...a, w, ...m, w * 0.94], k: 0.5 }, { c: [...m, w * 0.94, ...t, w * 0.6], k: 0.3 }];
  }),
];
// 足の 上に 描く もの: ゆびの さかいの 線・ゆびの 上の 光・先の つめ
function toeMarks(ctx, f, w, len, light) {
  f.tips.forEach((_, i) => {
    const [a, m, t] = toeLine(f, i);
    claw(ctx, t, Math.atan2(t[1] - m[1], t[0] - m[0]) - 0.12, len, w * 1.2, '#3c3426', 'rgba(20,14,8,0.75)', -0.2);
    stroke(ctx, [[a[0] - 0.4, a[1] - w * 0.3], [m[0], m[1] - w * 0.35], [t[0] + 0.5, t[1] - w * 0.2]], light, w * 0.45);
    if (i === 0) return;
    const [b, n] = toeLine(f, i - 1);
    stroke(ctx, [[(a[0] + b[0]) / 2 + 0.6, (a[1] + b[1]) / 2], [(m[0] + n[0]) / 2 + 0.6, (m[1] + n[1]) / 2]], 'rgba(30,30,16,0.6)', 0.32);
  });
}

// ヤモリの ゆび（かべに はりつく ゆび）: ゆびの 先の はんぶんが へらの 形に ひろがり、うらに よこの ひだ（ラメラ）が ならぶ。先に 小さな つめ。
// base = 手くび・足くび、fan = [[角度(度), 長さ], …]、w = ゆびの つけねの 太さ、padW = へらの いちばん ひろい はば。
// v0.26.0 見なおし: まえは まるい きゅうばんを ほそい えの 先に つけて いて、カエル（アマガエル）の ゆびに 見えたので、ヤモリらしい へら形に した。
// flat = じめんに ひらいて おいた ゆび（0 より 大きい とき）。角度は じめんの 上の むき（180 = 前、90 = 見る 人の ほう、0 = うしろ）で、
// たての 長さを flat ばいに つぶして ななめ上から 見た 形に する（トッケイヤモリ。絵の 面に ゆびを 扇に ひろげると、
// 大きな へらが 花びらや ぶどうの ふさに 見えた）。
// v0.34.0 見なおし2: へらを あしより うすい 色に して、まんなかが いちばん ひろい 形に して いたので、足が 小さな 花に 見えた。
// ゆびは あしと 同じ 色の 1つの 形に し、つけねは ほそく、先へ むけて ひろがって、いちばん 先が いちばん ひろい（先は ひらたく まるい）。
// へらの 上に うすい よこすじを 2〜3本 入れる（「先が ひろがった ゆび」の しるし。上から 見ても ふちの ひだが すこし 見える）
function geckoFoot(ctx, base, fan, w, fill, edge, padW, flat = 0) {
  const [bx, by] = base;
  const sq = flat || 1;
  const half = (t) => {
    const s0 = w * 0.36; // つけねの ほそい ところ
    if (t < 0.4) return s0;
    // 先へ むけて だんだん ひろがり、先の 1わりで いちばん ひろく なる
    const f = Math.min(1, (t - 0.4) / 0.52);
    return s0 + (padW * 0.5 - s0) * f ** 1.6;
  };
  for (const [deg, len] of fan) {
    const a = (deg * PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    // ゆびは すこし じめんへ まがる（よこ むきの ゆびほど。じめんに ひらいた ゆびは まがらない）
    const sag = flat ? 0 : Math.abs(ux) * len * 0.06;
    const P = (t) => [bx + ux * len * t, by + uy * len * t * sq + sag * Math.sin(t * PI * 0.8)];
    const tip = P(1);
    // じめんに ねかせた 向きの よこ・たて（たては flat ばいに つぶす）
    const nx = -uy;
    const ny = ux * sq;
    const vx = ux;
    const vy = uy * sq;
    const L = [];
    const R = [];
    for (let i = 0; i <= 10; i++) {
      const t = 0.05 + (0.95 * i) / 10;
      const [cx, cy] = P(t);
      const h = half(t);
      L.push([cx + nx * h, cy + ny * h]);
      R.unshift([cx - nx * h, cy - ny * h]);
    }
    // 先は ひらたい 半だえん（まるい 半円に すると 花びらの 先に 見えた）
    const r = half(1);
    const cap = [];
    for (let i = 1; i < 8; i++) {
      const b = (PI * i) / 8;
      const c = Math.cos(b);
      const d = Math.sin(b) * r * 0.5;
      cap.push([tip[0] + nx * r * c + vx * d, tip[1] + ny * r * c + vy * d]);
    }
    shape(ctx, [...L, ...cap, ...R], fill, edge, 0.32);
    // へらの よこすじ（ひだ）: うすく 2〜3本。先を むいて すこし まがる
    const nL = padW > 3 ? 3 : 2;
    for (let j = 0; j < nL; j++) {
      const t = 0.98 - j * 0.13;
      const [cx, cy] = P(t);
      const h = half(t) * 0.78;
      stroke(ctx, [[cx + nx * h - vx * 0.4, cy + ny * h - vy * 0.4], [cx + vx * 0.2, cy + vy * 0.2], [cx - nx * h - vx * 0.4, cy - ny * h - vy * 0.4]], 'rgba(36,44,56,0.26)', 0.22, false);
    }
    // 先の 小さな つめ
    disc(ctx, tip[0] + vx * r * 0.42, tip[1] + vy * r * 0.42, 0.26, 'rgba(40,30,20,0.7)');
  }
}

// ふぞろいな まだら（形 pts の 中。大きさ・むき・かたちを そろえない）。where(x, y) が false の 場所には おかない
function blotches(ctx, pts, n, [rx0, rx1], [ry0, ry1], color, seed, where = null) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  within(ctx, pts, () => {
    let k = 0;
    let tries = 0;
    while (k < n && tries < n * 20) {
      tries++;
      const x = x0 + rnd() * (x1 - x0);
      const y = y0 + rnd() * (y1 - y0);
      if (where && !where(x, y)) continue;
      k++;
      // だえんを すこし ゆがめた 形（点を ずらす）
      const rx = rx0 + rnd() * (rx1 - rx0);
      const ry = ry0 + rnd() * (ry1 - ry0);
      const rot = (rnd() - 0.5) * 1.2;
      const e = ell(x, y, rx, ry, 9, rot).map(([px, py]) => [px + (rnd() - 0.5) * rx * 0.45, py + (rnd() - 0.5) * ry * 0.45]);
      shape(ctx, e, color, null);
    }
  });
}

// 芯の 線（[x, y] の 列）の 上の 高さ（芯に そって もようを おく ため）
function along(pts, x) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    if ((x >= ax && x <= bx) || (x <= ax && x >= bx)) return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
  }
  return x < pts[0][0] ? pts[0][1] : pts[pts.length - 1][1];
}

// しっぽ・くびの ような ながい 部分を、なめらかな 芯（resample）と 太さの 列から blob の 部品に する。
// chain だと 関節ごとに 小さな ふくらみ（こぶ）が 出るので、こまかく 区切って つなぎめの とけあう はばを 小さく する（k1）。
// つけね だけは k0 で からだに なめらかに つなぐ。widths は 芯の はじめ→おわりに 等間かくの 太さ（直径）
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

// blob の りんかく。blob は 輪の はじめと おわりの 点を かならず のこすので、その 2点が とても ちかいと なめらかな 線が そこで
// 小さく ねじれて、りんかくに 小さな こぶが 出る（ニホントカゲの あたまの 上 など）。ちかすぎる おわりの 点を ぬいて おく
function bodyLine(parts, opt) {
  const o = blob(parts, opt);
  const n = o.length;
  if (n > 8 && Math.hypot(o[n - 1][0] - o[0][0], o[n - 1][1] - o[0][1]) < 1.2) return o.slice(0, n - 1);
  return o;
}

// むこうがわの あし（blob の all: true の 形）を こい 色で ぬる
function farFill(ctx, parts, fill, edge, k = 2.2, step = 0.5) {
  for (const s of blob(parts, { k, step, all: true })) shape(ctx, s, fill, edge, 0.45);
}

// りんかくに とげを 入れる。pts = blob の りんかく、sel(x, y) = とげを 出す ところ、gap = とげの 間、
// h = 高さ（数 か (x, y) => 数）、tilt = とげの 先を ずらす むき（[x, y] か (x, y) => [x, y]。高さに かける）、base = つけねの はばの わりあい。
// とげは りんかくの 一部（谷と 先は かど）なので、ふちの 線は とげの まわりを ひとつづきに まわり、つけねに 線も すきまも 出ない
// （とげの 形を からだの 上に のせると、つけねに 線が 出て はりつけた ように 見える）。返り値 = { pts, tips: [[つけねの まんなか, 先], …] }
// soft = 先を まるめる はば（0 より 大きい とき。皮の ひだの ように やわらかい とげ。かたい 三角だと 紙や きょうりゅうの とげに 見えた）。
// soft の とげの 点は 4つめに 1 を つけて おく（とげの ところだけ ふちを 細く うすく 引く ため。crestEdge）
function spiky(pts, sel, { gap = 2.4, h = 2, tilt = [0, 0], base = 0.42, seed = 1, jit = 0.35, step = 0.35, gapJit = 0.5, soft = 0 } = {}) {
  const n = pts.length;
  let a2 = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    a2 += p[0] * q[1] - q[0] * p[1];
  }
  const sg = a2 > 0 ? 1 : -1;
  const on = (p) => sel(p[0], p[1]);
  // えらんだ ところだけ 点を こまかく する（とげの 間を 長さで はかる ため）
  const dense = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    dense.push(p);
    if (on(p) || on(q)) {
      const m = Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / step);
      for (let j = 1; j < m; j++) dense.push([p[0] + ((q[0] - p[0]) * j) / m, p[1] + ((q[1] - p[1]) * j) / m]);
    }
  }
  // えらんで いない 点から はじめる（区間が 0番を またがない ように）
  let k0 = dense.findIndex((p) => !on(p));
  if (k0 < 0) k0 = 0;
  const D = [...dense.slice(k0), ...dense.slice(0, k0)];
  const m = D.length;
  const r = seeded(seed);
  const hv = typeof h === 'function' ? h : () => h;
  const out = [];
  const tips = [];
  let acc = 0;
  let next = gap * (0.3 + r() * 0.5);
  for (let i = 0; i < m; i++) {
    const p = D[i];
    if (!on(p)) {
      out.push(p);
      acc = 0;
      next = gap * (0.3 + r() * 0.5);
      continue;
    }
    const prev = D[(i - 1 + m) % m];
    acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    if (acc < next) {
      out.push(p);
      continue;
    }
    const a = D[Math.max(0, i - 3)];
    const b = D[Math.min(m - 1, i + 3)];
    const tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / tl;
    const ty = (b[1] - a[1]) / tl;
    const nx = sg > 0 ? ty : -ty;
    const ny = sg > 0 ? -tx : tx;
    const hh = hv(p[0], p[1]) * (1 - jit / 2 + r() * jit);
    if (hh < 0.25) {
      out.push(p);
      continue;
    }
    // つけねの はばは とげの 高さに あわせて せまく する（ひくい とげの つけねが ひろいと、だんだんの かいだんに 見えた）
    const bw = Math.min(gap * base, hh * 0.62) * (0.8 + r() * 0.4);
    while (out.length && !out[out.length - 1][3] && on(out[out.length - 1]) && Math.hypot(out[out.length - 1][0] - p[0], out[out.length - 1][1] - p[1]) < bw) out.pop();
    const [tlx, tly] = typeof tilt === 'function' ? tilt(p[0], p[1]) : tilt;
    const tip = [p[0] + nx * hh + tlx * hh, p[1] + ny * hh + tly * hh, 1];
    if (soft) {
      // つけねの 2点は りんかくの 上の 点を そのまま 使う（まがった ところで つけねの かどが 外へ とびださない）
      const from = out[out.length - 1] ?? p;
      while (i + 1 < m && on(D[i + 1]) && Math.hypot(D[i + 1][0] - p[0], D[i + 1][1] - p[1]) < bw) i++;
      const to = D[i];
      const bow = (q, f) => [q[0] + (tip[0] - q[0]) * f + nx * hh * 0.14, q[1] + (tip[1] - q[1]) * f + ny * hh * 0.14, 0, 1];
      const fold = [[from[0], from[1], 1, 1], bow(from, 0.5), [tip[0] - tx * soft, tip[1] - ty * soft, 0, 1], [tip[0] + tx * soft, tip[1] + ty * soft, 0, 1], bow(to, 0.5), [to[0], to[1], 1, 1]];
      out.push(...fold);
      tips.push([[p[0], p[1]], tip, bw, fold]);
      acc = 0;
      next = Math.max(0.3, gap * (1 - gapJit / 2 + r() * gapJit) - bw);
      continue;
    }
    out.push([p[0] - tx * bw, p[1] - ty * bw, 1], tip, [p[0] + tx * bw, p[1] + ty * bw, 1]);
    tips.push([[p[0], p[1]], tip, bw]);
    while (i + 1 < m && on(D[i + 1]) && Math.hypot(D[i + 1][0] - p[0], D[i + 1][1] - p[1]) < bw) i++;
    acc = 0;
    next = gap * (1 - gapJit / 2 + r() * gapJit);
  }
  return { pts: out, tips };
}

// soft の とげが ある りんかくの ふち: からだは いつもの こい 線、とげの まわりだけ うすい 色の 細い 線（やわらかい 皮に 見せる）
function crestEdge(ctx, pts, edge, w, crest, cw) {
  const n = pts.length;
  const soft = (i) => pts[i % n][3] === 1 && pts[(i + 1) % n][3] === 1;
  const k0 = Math.max(0, pts.findIndex((_, i) => !soft(i)));
  let run = [pts[k0]];
  for (let j = 0; j < n; j++) {
    const i = k0 + j;
    run.push(pts[(i + 1) % n]);
    if (j === n - 1 || soft(i + 1) !== soft(i)) {
      stroke(ctx, run, soft(i) ? crest : edge, soft(i) ? cw : w);
      run = [pts[(i + 1) % n]];
    }
  }
}

// soft の とげ（皮の ひだ）を ぬる: 1つずつ ひだの 形 ぜんたいを 白っぽく し、うしろがわに うすい かげ
function paintFolds(ctx, tips, color, shade) {
  for (const [, , , f] of tips) {
    shape(ctx, f, color, null);
    const [a, , , t, b, c] = f;
    shape(ctx, [[c[0], c[1], 1], [b[0], b[1]], [t[0], t[1], 1], [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 1]], shade, null);
  }
}

// とげの 先を うすい 色に（りんかくの とげの 先 3わりほど。光の あたる 面だけ）
function paleTips(ctx, tips, color, f = 0.45) {
  for (const [[bx, by], [tx, ty], bw] of tips) {
    const mx = bx + (tx - bx) * (1 - f);
    const my = by + (ty - by) * (1 - f);
    const dx = tx - bx;
    const dy = ty - by;
    const l = Math.hypot(dx, dy) || 1;
    const w = bw * f * 1.1;
    shape(ctx, [[mx - (dy / l) * w, my + (dx / l) * w], [tx, ty, 1], [mx + (dy / l) * w, my - (dx / l) * w]], color, null);
  }
}

// えだ（トカゲ・カメレオンが のる みじかく 切った えだ。エボシカメレオン・エメラルドツリーボアの えだと 同じ 描き方）。
// x0〜x1、top = 左はしの 上の ふち、slope = かたむき（右へ 1 すすむ ごとに 下がる 量）、bar = 太さ。
// 右はしは 切り口（あかるい だ円）。木の かわの すじは 芯に そって ふぞろいに。返り値 = 上の ふちの 高さ yAt(x)
function perch(ctx, x0, x1, top, bar, seed, { slope = 0, bark = ['#a07a52', '#7a5636', '#523822'], edge = '#3a2616' } = {}) {
  const yAt = (x) => top + (x - x0) * slope;
  const up = [];
  const dn = [];
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 10) {
    up.push([x, yAt(x) + Math.sin(x * 0.37) * 0.2]);
    dn.unshift([x, yAt(x) + bar + Math.sin(x * 0.29) * 0.2]);
  }
  const br = [...up, ...dn, [x0 - 1.2, yAt(x0) + bar * 0.5]];
  shape(ctx, br, lgrad(ctx, 0, yAt((x0 + x1) / 2), 0, yAt((x0 + x1) / 2) + bar, bark), edge, 0.5);
  within(ctx, br, () => {
    const rb = seeded(seed);
    for (let k = 0; k < (x1 - x0) / 6; k++) {
      const x = x0 + rb() * (x1 - x0 - 6);
      const y = yAt(x) + 1 + rb() * (bar - 2);
      stroke(ctx, [[x, y], [x + 3 + rb() * 6, y + (3 + rb() * 6) * slope + (rb() - 0.5) * 0.8]], 'rgba(50,32,18,0.5)', 0.4);
    }
  });
  shape(ctx, ell(x1, yAt(x1) + bar / 2, 1.1, bar / 2 - 0.2, 14), '#c8a678', edge, 0.4);
  return yAt;
}

// ミトンの ような あし（ゆびが 2つの たばに なって えだを はさむ）。w = 手くび [x, y]、top = えだの 上の ふち、bar = えだの 太さ。
// 手前の たば: えだの 手前がわを 下へ つつむ（ふしの すじ と 先の つめ）。むこうの たば: えだの 上に すこし 見える（こい 色）
function mitten(ctx, w, top, bar, fill, farFill, edge, lean = 1) {
  const [x, y] = w;
  // むこうの たば（手くびから うしろへ ななめに 出て、えだの むこうへ まわる。えだの 上に 見える）
  // （lean = -1 の うしろあしは すべての 点を 左右 はんてんする。v0.26.0: 一部の 点だけ はんてんして いて、ミトンが ねじれて 紙きれの ように 見えて いた）
  shape(ctx, [[x - 1.6 * lean, y - 0.8], [x + 3.4 * lean, top - 1.8], [x + 6.4 * lean, top - 0.6], [x + 6.6 * lean, top + 1.2], [x + 2 * lean, top + 1], [x - 0.6 * lean, y + 1.6]], farFill, edge, 0.4);
  // 手前の たば（えだの 手前を つつんで 下まで まわる。まるい ミトン）
  const m = [[x - 2.6 * lean, y - 0.6], [x - 4.2 * lean, top + 1], [x - 4.6 * lean, top + bar * 0.55], [x - 3.4 * lean, top + bar + 0.8], [x - 0.6 * lean, top + bar + 1.6], [x + 2 * lean, top + bar * 0.9], [x + 2.4 * lean, top + 1], [x + 2.2 * lean, y]];
  shape(ctx, m, fill, edge, 0.45);
  within(ctx, m, () => {
    // ゆびの さかい（たばの 中の 2〜3本の ゆびが くっついて いる）
    stroke(ctx, [[x - 0.8 * lean, y + 1.6], [x - 1.4 * lean, top + bar * 0.5], [x - 1.2 * lean, top + bar + 1]], 'rgba(20,40,16,0.5)', 0.45);
    stroke(ctx, [[x - 3.2 * lean, top + 1], [x - 3 * lean, top + bar * 0.6]], 'rgba(255,255,230,0.35)', 0.7);
  });
  // つめ（たばの 先に 小さく）
  for (const dx of [-2.4, 0.4]) disc(ctx, x + dx * lean, top + bar + 1.1, 0.6, '#3a3020');
}

// とげを 入れた りんかく（形は きまって いるので 1回だけ 作る。herp8.js の spikeMemo と 同じ）
const store = new Map();
function memo(key, make) {
  if (!store.has(key)) store.set(key, make());
  return store.get(key);
}

// ---------- ムカシトカゲ（オスの おとな。真横・左むき・まえあしを のばして からだの 前を おこし、じめんに 立つ） ----------
// 資料の 数字: オスは はなさきから おしりまで 27cm くらい（大きい もので 28cm）、しっぽは それと ほぼ 同じ 長さ。あたまは からだの 4〜5ぶんの1。
// にて いる 種類との ちがい（体つきから かえる）:
//  - ウミイグアナ・グリーンイグアナの とげは くびから しっぽまで ほそく つづくが、こちらは みじかく ひろい 白い 三角（かたい とげでは なく 皮の ひだ）が
//    「くび」と「せなか」の 2つの 組に 分かれ、かたの 上で とぎれる。しっぽには ひくい こぶの とげ
//  - あたまが 大きく 深い くさび形で、上あごの 先が くちばしの ように 下へ かぶさる。耳の あなは ない（描かない）。のどの たれた ひふも ない
//  - しっぽは つけねが 太く、むちの ように 細長く しない。くろい わも ない
//  - ずんぐりに しない: くびから こしまでは 深さの 3ばい
const TUATARA = (() => {
  const G = 31; // じめん
  // まえあしは かたの 下で のばす（ひじは うしろへ すこし）。うしろあしは もも → ひざ（前へ）→ 足くび（うしろ下へ）
  // （左右の まえあしの 手が ならぶと 2本が 1か所に かたまって 見えたので、てまえは うしろ、むこうは 前へ はなす）
  const nearF = [[-54, 0, 6], [-45.6, 12.6, 4.3], [-49.6, 25.6, 2.7]];
  // むこうの まえあしは かたの うしろがわから 出し、ひじを うしろへ まげて 前へ ふみ出す（のどの 下から まっすぐ 出すと、板を さした ように 見えた）
  const farF = [[-56, 2, 5], [-58.6, 13.8, 3.7], [-71.4, 25.8, 2.1]];
  const nearH = [[-3, 9, 7.6], [-17.4, 16.8, 5], [-7.4, 26.8, 3.1]];
  const farH = [[5, 9, 6], [3.4, 18.6, 4.1], [17.4, 25.8, 2.2]];
  // てのひら・足の うら（じめんに 平らに つく。前へ のびる。うしろあしは かかとから 長い）と、ゆびの 先（うしろあしは 4本めが いちばん 長い）
  const soles = {
    nearF: { sole: [-53.8, 28.4, 4.6, 2, -0.2], ball: [-56.8, 29.2], tips: [[-59.2, 26.5], [-64.4, 26.7], [-67.4, 29.2], [-65.8, 32.2], [-59.4, 33.8]] },
    nearH: { sole: [-11.4, 28.8, 6.6, 2.1, -0.16], ball: [-16.4, 29.8], tips: [[-18, 27], [-23.8, 27], [-28, 29.2], [-29, 32.2], [-20, 34.2]] },
    farF: { sole: [-74.8, 27.7, 3.8, 1.6, -0.2], ball: [-77.4, 28.3], tips: [[-79.6, 26.2], [-83.8, 26.4], [-86.2, 28.6], [-84.8, 31], [-79.6, 32.2]] },
    farH: { sole: [13.6, 27.9, 5.2, 1.7, -0.16], ball: [9.6, 28.6], tips: [[7, 26.4], [2.8, 26.4], [-0.6, 28.2], [-1, 30.8], [6, 32]] },
  };
  // くびの つけね → せなか → こし → しっぽ（つけねが 太く、じめんへ ゆるく おりて、先は じめんに そって とがる）
  const spine = [
    [-67, -12.6], [-60.6, -8.8], [-52, -4.4], [-40, -0.6], [-28, 1.8], [-16, 4], [-5, 6.8], [6, 10.4], [18, 14.4], [31, 18.4], [44, 22], [57, 25], [70, 27.2], [82, 28.6], [92, 29], [100, 28.6],
  ];
  const spineW = [15.6, 16.6, 19.4, 22, 22.6, 22.2, 21, 18.8, 16.4, 14, 11.8, 9.6, 7.4, 5.4, 3.4, 0.6];
  // あたま（よこから 見た くさび。あたま＋どうの 4ぶんの 1、深さは どうの 4ぶんの 3）: あたまの 上は 目の 上から うしろまで 平ら、
  // 目の 前から はなさきへ まっすぐ おり、はなさきの 前の 面は ほとんど たて
  // （v0.51.0 見なおし: まるい ドームで どうと 同じ 深さに したら、カメや 魚の あたまに 見えた。
  //  2ど目の 見なおし: 目が 大きく あたまの 上が まるいと、こどもの ヤモリに 見えた。あたまの 上を まっすぐに、うしろの あごを 深く はらせて おとなの かおに した）
  //  3ど目の 見なおし: 下あごが うすく 線も なめらかで カエルや 赤ちゃんの かおに 見えた。はなさきも あごも 深い くさびに し、
  //  上あごの 先は 下あごより ほんの すこし 前へ 出て かぶさる（先を とがらせて 下あごとの 間を あけたら、カメや オウムの くちばしに 見えたので、まるく とじる）。のどには ゆるんだ 皮を 少しだけ たるませる（のどぶくろに しない）
  const head = [
    [-94.2, -5.4], [-95.3, -6.2], [-95.9, -8.2], [-95.6, -11.4], [-94.2, -14.6], [-91, -17.1], [-87.4, -19.8], [-84, -22.2], [-80.4, -23.3], [-75, -23.4], [-69.4, -22.8], [-65.2, -20.6],
    [-60.6, -8.6], [-61.6, -1.2], [-65.4, 1.6], [-70, 2.4], [-75.4, 1.6], [-80.6, 0.4], [-85.6, -1.4], [-89.4, -2.4], [-91.8, -3.2], [-93.1, -4.4], [-93.2, -5.3],
  ];
  return {
    G, nearF, farF, nearH, farH, spine,
    body: [
      { p: head, k: 1 },
      { e: [-69.4, -6.6, 7, 7.6, 0], k: 1.6 }, // 口の うしろの ほお（あごの きんにくで すこし はる）
      { e: [-63.4, 1, 6, 3.4, 0.5], k: 2 }, // のどから くびの つけねの ゆるんだ 皮
      ...tailParts(spine, spineW, { n: 44, k0: 4, k1: 0.5 }),
      { e: [-28, 5.6, 21, 9.4, 0.12], k: 4 }, // すこし ゆるんだ おなか
      ...chain(nearF, 2.6),
      ...chain(nearH, 3),
      ...flatFoot(soles.nearF, 1, 1.6),
      ...flatFoot(soles.nearH, 1.05, 1.8),
    ],
    soles,
    far: [...chain(farF, 2), ...flatFoot(soles.farF, 0.85, 1.4), ...chain(farH, 2.4), ...flatFoot(soles.farH, 0.85, 1.4)],
    back: (x) => along(spine, x),
  };
})();
const tuatara = {
  group: 'tuatara', level: 2, similar: ['marineIguana', 'greenIguana', 'beardedDragon'],
  box: [-97, -29, 102, 37],
  draw(ctx) {
    const edge = '#2c2c1c';
    const skin = '#858562';
    const farC = '#5c5c42';
    const T = TUATARA;
    groundShadow(ctx, -84, 92, T.G + 0.6);
    farFill(ctx, T.far, farC, edge, 2, 0.5);
    for (const f of [T.soles.farF, T.soles.farH]) toeMarks(ctx, f, 0.85, 1.6, 'rgba(214,214,170,0.14)');
    // とげは りんかくの 一部: くびの 組 → かたの すきま → せなかの 組 → しっぽの ひくい とげ
    const { body, neck, tailT } = memo('tuatara', () => {
      const o = bodyLine(T.body, { k: 3, step: 0.5 });
      const up = (x, y) => y < T.back(x) - 1;
      // くびの 組は あたまの ほねの うしろから はじめ、まんなかが いちばん 高く、かたの すきまへ むけて また 低く（高さは どうの 深さの 6ぶんの 1 くらい）
      const a = spiky(o, (x, y) => x > -66.6 && x < -46.6 && y < T.back(x) - 5, {
        gap: 3.7, h: (x) => 2 + 2.8 * Math.max(0, 1 - ((x + 56.6) / 9) ** 2), tilt: [0.3, 0], base: 0.7, seed: 511, jit: 0.16, gapJit: 0.2, soft: 0.42,
      });
      // （とげの つけねが はなれると、歯を 1本ずつ さした ように 見えた。つけねを ほとんど くっつけて ひとつづきの ひだの 列に する）
      const b = spiky(a.pts, (x, y) => x > -39 && x < 5.4 && up(x, y), {
        gap: 4.2, h: (x) => 2.4 + 2.2 * Math.max(0, 1 - ((x + 19) / 20) ** 2), tilt: [0.34, 0], base: 0.68, seed: 512, jit: 0.22, gapJit: 0.24, soft: 0.42,
      });
      // しっぽの とげは こしの ちかくが 大きく、先へ むけて ちいさく（250px でも 白い つぶに 見える 大きさ）
      const c = spiky(b.pts, (x, y) => x > 6.4 && x < 80 && up(x, y), {
        gap: 4.4, h: (x) => 3.1 - (x - 7) * 0.026, tilt: [0.4, 0], base: 0.42, seed: 513, jit: 0.24, gapJit: 0.3, soft: 0.34,
      });
      return { body: c.pts, neck: [...a.tips, ...b.tips], tailT: c.tips };
    });
    shape(ctx, body, vgrad(ctx, -26, 36, ['#7a7a58', skin, '#8f8e6c', '#7d7c5c']), null);
    within(ctx, body, () => {
      // おなかと のどの うすい 色（下の ふちだけ）
      stroke(ctx, [[-89, -2.6], [-82, -0.4], [-74, 1.4], [-65.6, 1.2]], 'rgba(206,200,160,0.5)', 3.4);
      stroke(ctx, [[-36, 15.6], [-30, 16.6], [-25, 17.4]], 'rgba(206,200,160,0.45)', 5);
      // せなかの うすい 茶いろの まだら（ふぞろい。苔の ような 色むら）
      blotches(ctx, body, 26, [3, 6.5], [1.6, 3.4], 'rgba(70,62,38,0.22)', 514, (x, y) => x > -90 && y < T.back(x) + 6);
      blotches(ctx, body, 16, [2.4, 5], [1.4, 2.8], 'rgba(150,158,112,0.25)', 515, (x) => x > -62);
      // あしの まるみ（上うで・もも）と、からだとの さかいの かげ
      for (const [x, y, r] of [[-53, 6, 6], [-9, 13.6, 7.4]]) {
        ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(214,214,170,0.3)', 'rgba(214,214,170,0)']);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const sh = 'rgba(34,34,20,0.42)';
      stroke(ctx, [[-48.6, 1], [-46, 6], [-45, 11.4]], sh, 0.8);
      stroke(ctx, [[-60.6, 1], [-59.6, 6.4], [-55.8, 12]], 'rgba(34,34,20,0.28)', 0.7);
      stroke(ctx, [[-2, 5.4], [-9, 6.6], [-16, 11], [-20.6, 16]], sh, 0.8);
      stroke(ctx, [[5.6, 11.4], [4, 17.4], [-3.6, 23.4]], sh, 0.8);
      // くびと わきの ゆるんだ 皮の ひだ
      stroke(ctx, [[-66.2, -17.4], [-63.2, -11.6], [-63.6, -5], [-66.6, 0.4]], 'rgba(34,34,20,0.42)', 0.7);
      stroke(ctx, [[-65.2, -16.4], [-62.2, -11], [-62.4, -5.4]], 'rgba(222,220,180,0.26)', 0.7);
      stroke(ctx, [[-61.6, -14], [-59, -8.6], [-59.6, -3], [-62, 1.6]], 'rgba(34,34,20,0.32)', 0.6);
      stroke(ctx, [[-57.8, -11], [-55.6, -6.4], [-56.8, -1.4]], 'rgba(34,34,20,0.22)', 0.55);
      // ほおと のどの ゆるんだ 皮の しわ（みじかく、口の かどの うしろと あごの 下）
      stroke(ctx, [[-73.4, -5.2], [-71.8, -2.8], [-72.6, -0.4]], 'rgba(34,34,20,0.34)', 0.5);
      stroke(ctx, [[-70.4, -10.6], [-68.4, -7], [-69, -3]], 'rgba(34,34,20,0.22)', 0.5);
      stroke(ctx, [[-83, -0.6], [-77, 0.2], [-70, 0.6]], 'rgba(34,34,20,0.26)', 0.5);
      // 口の うしろの ほおの まるみ
      ctx.fillStyle = rgrad(ctx, -73, -9.4, 6, ['rgba(222,222,178,0.32)', 'rgba(222,222,178,0)']);
      ctx.fillRect(-79, -15.4, 12, 12);
      stroke(ctx, [[-42, 2.6], [-34, 6.8], [-24, 8.4]], 'rgba(34,34,20,0.2)', 0.6);
      stroke(ctx, [[-38, 9.4], [-30, 12], [-21.6, 12.2]], 'rgba(34,34,20,0.2)', 0.6);
      // しっぽの 輪の すじ（うろこの ならび。くろい おびに しない ように ごく うすく）
      const c = resample(T.spine.slice(6), 40);
      for (let i = 3; i < 36; i += 1) {
        const [x, y] = c[i];
        const w = 9.4 - i * 0.24;
        stroke(ctx, [[x + 1, y - w], [x - 0.6, y], [x + 0.4, y + w]], 'rgba(40,38,22,0.17)', 0.45);
      }
    });
    // こまかい つぶの うろこ
    pebbles(ctx, body, 516, { dens: 150, r: 0.5, light: 'rgba(236,234,196,0.2)', dark: 'rgba(30,30,14,0.24)' });
    // クリームいろの 小さな てんてん（わき・あし・くび・しっぽの つけね。大きさと 間を かえる）
    const fleck = (x, y, q, rnd) => shape(ctx, ell(x, y, q * (0.9 + rnd() * 0.6), q * 0.8, 7, rnd() * 3), 'rgba(242,236,208,0.92)', null);
    scatter(ctx, body, 118, 3.1, [0.42, 1], 517, fleck, (x, y) => x > -70 && x < 24 && y > T.back(x) - 6 && y < 25 && !(y > T.back(x) + 11 && x > -44 && x < -22));
    scatter(ctx, body, 34, 4, [0.3, 0.6], 518, fleck, (x, y) => (x < -68 && y > -12 && x > -80) || (x > 24 && x < 74));
    volume(ctx, body, { dark: 0.17, wide: 3, light: 0.1 });
    // とげ: くびも せなかも しっぽも ぜんぶ 白っぽく（しっぽの 小さな とげも 印なので、先だけだと くろっぽく 見えて いた）
    within(ctx, body, () => {
      paintFolds(ctx, neck, '#f3eed8', 'rgba(150,144,108,0.32)');
      paintFolds(ctx, tailT, '#f4f0dc', 'rgba(150,144,108,0.22)');
    });
    crestEdge(ctx, body, edge, 0.55, '#6c6a4a', 0.36);
    // 口（とじて まっすぐ。まるい 上あごが 下あごに すこし かぶさる）・はなの あな
    within(ctx, body, () => {
      const lip = [[-94.2, -5.4], [-91.8, -5.9], [-86.4, -5.5], [-80, -4.4], [-73.6, -3.6]];
      // くちびるの うろこ: 口の 線に そって 上に 大きめ・下に 小さめの うろこが ならぶ（なめらかな かおだと カエルに 見えた。
      // たての 線で くぎると 歯を むきだした ように 見えたので、うすい 色の つぶ だけで 見せる）
      const c = resample(lip, 17);
      stroke(ctx, c.slice(1, 15).map(([x, y]) => [x, y - 1.1]), 'rgba(224,218,180,0.22)', 1.5);
      stroke(ctx, c.slice(2, 15).map(([x, y]) => [x, y + 1]), 'rgba(224,218,180,0.3)', 1.3);
      c.slice(1, 15).forEach(([x, y], i) => {
        shape(ctx, ell(x + 0.2, y - 1.3 - (i % 3) * 0.1, 0.58, 0.46, 8), 'rgba(232,228,190,0.2)', null);
        shape(ctx, ell(x + 0.8, y + 1.2, 0.5, 0.38, 8), 'rgba(232,228,190,0.2)', null);
      });
      stroke(ctx, lip, 'rgba(28,26,14,0.88)', 0.62);
      // あたまの こまかい うろこ（ふぞろいな つぶ。目の うしろ・ほおほど 大きい）
      const q = seeded(519);
      for (let i = 0; i < 100; i++) {
        const x = -94 + q() * 29;
        const y = -21.6 + q() * 20;
        if (Math.hypot(x + 83, y + 15.6) < 4.2 || (y > -8.2 && y < -2.4)) continue;
        const w = 0.26 + q() * 0.3 + (x > -78 ? 0.12 : 0);
        disc(ctx, x + 0.12, y + 0.16, w, 'rgba(36,34,20,0.2)');
        disc(ctx, x, y, w * 0.8, 'rgba(222,220,176,0.26)');
      }
    });
    shape(ctx, ell(-93.4, -12.6, 0.75, 0.55, 10, 0.6), '#1c1a10', null);
    for (const f of [T.soles.nearF, T.soles.nearH]) toeMarks(ctx, f, 1.05, 1.9, 'rgba(226,224,184,0.32)');
    // 目（大きく くろっぽい。たてに ほそい ひとみは こい 茶いろの 中に うっすら）。まぶたの ふちは うすい 色の うろこ
    const ex = -83;
    const ey = -15.6;
    disc(ctx, ex + 0.2, ey + 0.2, 3.4, '#6a694a', 'rgba(30,28,16,0.45)', 0.4);
    stroke(ctx, [[ex - 3, ey + 1.2], [ex - 0.8, ey + 3], [ex + 2, ey + 2.5], [ex + 3.2, ey + 0.5]], 'rgba(216,210,172,0.6)', 0.6);
    mEye(ctx, ex, ey, 2.5, { iris: '#4a2c16', pupil: 'slit', pr: 0.5, ring: 'rgba(16,12,6,0.95)' });
    // 目の 上の ほねの ひさし（まっすぐで おもたい ひさしが おとなの かおに 見せる）
    stroke(ctx, [[ex - 4.2, ey - 1.2], [ex - 1.4, ey - 3.1], [ex + 2.6, ey - 3.5], [ex + 4.6, ey - 3.1]], 'rgba(34,32,18,0.55)', 0.6);
    stroke(ctx, [[ex - 3.4, ey - 2.6], [ex - 0.8, ey - 4.1], [ex + 3.6, ey - 4.5]], 'rgba(222,220,180,0.4)', 0.7);
  },
};

// ---------- クレステッドゲッコー（おとな・しっぽ つき。左上へ ななめに のびた 細い えだを のぼる。しっぽは えだに 1かい まきつく） ----------
// 資料の 数字: 全長 20〜25cm、しっぽは その はんぶん くらい（10〜15cm）。しっぽは 細く、先が すこし 平たく ひろがって くっつく。
// にて いる 種類との ちがい（体つきから かえる）:
//  - ほかの ヤモリは みな 平らに 歩いて いるので、これだけ 36度の えだを のぼる すがたに した
//  - あたまは 大きな くさび形（よこから 見て 三角）で、くびより はっきり ひろい。目の 上から まつげの ような とげが りんかくの 外へ 出る
//  - とげの 列は 目の 上 → あたまの うしろ → せなかへ つづく。すこし 上から 見て、せなかの クリームいろの 帯を 左右の 列で はさむ
//  - トッケイヤモリの オレンジの 点・しっぽの わ、ヒョウモントカゲモドキの くろい 点・太い しっぽ・まぶたは ない
// 形は「えだに そった ものさし」（u = うしろへ、v = えだの ほうへ）で まっすぐに 決め、cr() で 36度 かたむけて 描く
const CR_A = (36 * PI) / 180;
const cr = ([u, v, ...c]) => [u * Math.cos(CR_A) - v * Math.sin(CR_A), u * Math.sin(CR_A) + v * Math.cos(CR_A), ...c];
const crJ = (J) => J.map(cr);
const CRESTED = (() => {
  const top = 16; // えだの 上の ふち（v）
  const bar = 6;
  // せなかの 線 → こし → しっぽ: こしの うしろで えだの 手前へ おりて 下を くぐり、むこうを 通って えだの 上へ 出て、もう 1ど 手前へ おりる（らせん）。
  // （v0.51.0 2ど目の 見なおし: 1まわりの あと よこへ 長く のばすと、はなれた ところが ヘビや ひもに 見え、先の 玉が スプーンに 見えた。
  //  えだに そって まきつかせ、はなれる 先は みじかく、先の ひろがりは ひかえめに）
  const spine = [[-39, -1.4], [-32.4, -0.4], [-24, 1], [-13, 2], [-1, 2.4], [10, 3], [19.6, 4.8], [27.6, 9], [34.4, 15.4], [40, 22], [46, 26], [52, 24.4], [56.6, 18.8], [61.4, 12.6], [67, 10.2], [72, 12.8], [75.6, 18], [79.6, 22.8], [84.4, 25.2], [89.4, 25]];
  const spineW = [9.4, 10.6, 13.6, 15, 15.2, 14, 11.2, 7.8, 6.4, 5.7, 5.3, 4.8, 4.4, 4, 3.6, 3.2, 2.8, 2.4, 2.1, 2.2];
  const nearF = [[-26, 3, 3.9], [-15.6, 9.6, 2.6], [-25, 15.6, 1.8]];
  // むこうの あしも 手前と ほとんど 同じ 太さ（細いと ぼうを さした ように 見えた）
  const farF = [[-29, 2, 3.6], [-33.6, 11, 2.5], [-42.6, 11.8, 1.8]];
  const nearH = [[13, 4.4, 5.2], [-1.6, 10, 3.2], [10.4, 15.6, 2]];
  const farH = [[15, 6, 4.2], [13.4, 11, 2.9], [23.6, 14.8, 1.9]];
  // あたま: はなさきが みじかく とがり、うしろの ほおへ まっすぐ ひろがる くさび（ほおの うしろで きゅうに くびが 細く なり、三角に 見える）。目の 上が いちばん 高い
  // （はなさきを ながく とがらせると、口の 線と いっしょに ワニの あたまに 見えた。目より 前を みじかく、先を まるく する）
  const head = [
    [-62.8, 1.2], [-63, -1.8], [-61, -5], [-57.4, -7.6], [-52.8, -9.6], [-48, -11], [-42.6, -11.4], [-37.4, -10.2], [-33.6, -7.4],
    [-32.4, 2.6], [-34, 6.6], [-37.6, 8.9], [-42.4, 8.8], [-49, 7], [-55.2, 5.2], [-60.4, 3.6],
  ];
  return {
    top, bar, spine, nearF, farF, nearH, farH, head,
    body: [
      { p: head.map(cr), k: 1.8 },
      ...tailParts(crJ(spine), spineW, { n: 90, k0: 2.6, k1: 0.35 }),
      // しっぽの 先: すこしだけ 平たく ひろがる「くっつく ところ」
      { e: [...cr([87.6, 25.2]), 2.4, 1.15, CR_A - 0.06], k: 2.4 },
      ...chain(crJ(nearF), 1.6),
      ...chain(crJ(nearH), 2),
    ],
    far: [...chain(crJ(farF), 1.4), ...chain(crJ(farH), 1.6)],
    eye: [-50.6, -5.4],
  };
})();
// ななめの えだ（u0〜u1。すじは えだに そって ふぞろいに、ところどころに うすい こけ）。しっぽの むこうを とおる ところだけ 2ど 描く ため 部品に した
function crBranch(ctx) {
  const { top, bar } = CRESTED;
  const up = [];
  const dn = [];
  for (let u = -47; u <= 88.1; u += 9) {
    up.push(cr([u, top + Math.sin(u * 0.31) * 0.35]));
    dn.unshift(cr([u, top + bar + Math.sin(u * 0.23 + 1) * 0.4]));
  }
  const br = [...up, ...dn];
  const [ax, ay] = cr([0, top]);
  const [bx, by] = cr([0, top + bar]);
  shape(ctx, br, lgrad(ctx, ax, ay, bx, by, ['#9c8460', '#7b6244', '#54402a']), '#3a2a1a', 0.5);
  within(ctx, br, () => {
    const r = seeded(521);
    for (let k = 0; k < 26; k++) {
      const u = -46 + r() * 126;
      const v = top + 0.8 + r() * (bar - 1.6);
      stroke(ctx, [cr([u, v]), cr([u + 3 + r() * 6, v + (r() - 0.5) * 0.8])], 'rgba(50,34,18,0.45)', 0.4);
    }
    for (let k = 0; k < 9; k++) {
      const u = -40 + r() * 118;
      shape(ctx, ell(...cr([u, top + 0.6]), 2 + r() * 3, 0.9 + r() * 0.6, 9, CR_A), 'rgba(120,138,76,0.5)', null);
    }
  });
  shape(ctx, ell(...cr([-47, top + bar / 2]), 1.2, bar / 2, 14, CR_A), '#c4a67c', '#3a2a1a', 0.4);
}
const crestedGecko = {
  group: 'stoneGecko', level: 2, similar: ['leopardGecko', 'tokayGecko', 'leafTailedGecko'],
  box: [-54, -47, 65, 78],
  draw(ctx) {
    const edge = '#3e2014';
    const farC = '#7c3e24';
    const legC = '#b4643a';
    const C = CRESTED;
    const deg = (list) => list.map(([a, l]) => [a + 36, l]);
    crBranch(ctx);
    // むこうがわの 足と あし（えだの 上に かかる。こい 色）
    geckoFoot(ctx, cr(C.farF[2]), deg([[104, 5.6], [130, 6.8], [156, 7], [182, 5.8]]), 1.1, farC, edge, 2.8);
    geckoFoot(ctx, cr(C.farH[2]), deg([[-14, 5.4], [12, 6.8], [38, 6.4], [66, 5.2]]), 1.1, farC, edge, 2.8);
    farFill(ctx, C.far, farC, edge, 1.5, 0.5);
    // てまえの 足（えだの 手前へ ゆびを ひろげて はりつく）
    geckoFoot(ctx, cr(C.nearF[2]), deg([[70, 5.8], [104, 7.8], [138, 8.8], [170, 8.2], [202, 6.2]]), 1.2, legC, edge, 3.1);
    geckoFoot(ctx, cr(C.nearH[2]), deg([[128, 5.8], [94, 8], [60, 9.2], [28, 8.4], [-4, 6.4]]), 1.25, legC, edge, 3.2);
    const { body, nape } = memo('crested', () => {
      const o = bodyLine(C.body, { k: 2.2, step: 0.5 });
      // もとの ものさしに もどす（とげを 出す ところを u, v で えらぶ ため）
      const un = (x, y) => [x * Math.cos(CR_A) + y * Math.sin(CR_A), -x * Math.sin(CR_A) + y * Math.cos(CR_A)];
      const n = [Math.sin(CR_A), -Math.cos(CR_A)]; // えだから はなれる むき
      const b = [Math.cos(CR_A), Math.sin(CR_A)]; // うしろの むき
      // あたまの うしろ → くび → せなか: みじかく やわらかい とげが だんだん ひくく なる（せなかまで 高い とげだと イグアナに 見えた）
      const m = spiky(o, (x, y) => { const [u, v] = un(x, y); return u > -45.4 && u < 6 && Math.abs(u + 32.6) > 1.6 && v < Math.min(-6.6 + (u + 40) * 0.4, along(C.spine, u) - 3); }, {
        gap: 2.2, h: (x, y) => { const u = un(x, y)[0]; return u < -30 ? 1.7 : Math.max(0.5, 1.2 - (u + 30) * 0.026); },
        base: 0.5, seed: 529, jit: 0.7, gapJit: 0.7, tilt: [b[0] * 0.45 + n[0] * 0, b[1] * 0.45],
      });
      return { body: m.pts, nape: m.tips };
    });
    const [gx, gy] = cr([0, -10]);
    const [hx, hy] = cr([0, 12]);
    shape(ctx, body, lgrad(ctx, gx, gy, hx, hy, ['#b4643a', '#a85632', '#b8693f', '#d79a66']), null);
    // せなかの 帯の 下の ふち（手前の とげの 列が ならぶ 線）
    const ridge = (u) => (u < -34 ? -7.4 + (u + 50) * 0.13 : along(C.spine, u) - 4.6 + Math.max(0, (u + 34) * 0.012));
    within(ctx, body, () => {
      // せなかの クリーム〜オレンジの 帯（あたまの 上から しっぽの つけねまで。左右の とげの 列の あいだ）
      const lo = [];
      for (let u = -57; u <= 27; u += 2) lo.unshift(cr([u, (u < -52 ? -7 - (u + 57) * 0.04 : ridge(u)) + Math.sin(u * 0.9) * 0.45]));
      const band = [cr([-59, -6.6]), cr([-58, -14]), cr([27, -20]), cr([31, 5.8]), ...lo];
      shape(ctx, band, '#f2be7e', null);
      stroke(ctx, lo, 'rgba(110,48,24,0.35)', 1);
      // しっぽは 先まで 同じ 色に する（先だけ こい 赤茶に なると マッチぼうや つぼみに 見えた）
      for (const k of [6, 7, 8, 9]) stroke(ctx, C.spine.slice(k).map(cr), 'rgba(192,124,76,0.5)', 8);
      // しっぽの 上がわ にも うすく つづく
      stroke(ctx, C.spine.slice(6, 10).map(([u, v]) => cr([u + 1.4, v - 1.6])), 'rgba(242,190,126,0.55)', 1.8);
      // わきと あしの クリームいろの ほのおの ような ふち（下から 上へ とがる 切れこみ）
      const r = seeded(524);
      for (const [u, v, w, h] of [[-12.6, 9.6, 2.6, 6], [-7.4, 9.8, 2.2, 4.4]]) {
        shape(ctx, [cr([u - w, v + 1]), cr([u - w * 0.4, v - h * 0.5]), cr([u + 0.8, v - h]), cr([u + w * 0.5, v - h * 0.35]), cr([u + w, v + 1])], 'rgba(244,206,150,0.5)', null);
      }

      for (let k = 0; k < 34; k++) {
        const u = -32 + r() * 52;
        const v = -2 + r() * 13;
        shape(ctx, ell(...cr([u, v]), 0.4 + r() * 0.7, 0.3 + r() * 0.3, 7, r() * 3), 'rgba(248,216,170,0.5)', null);
      }
      // ほお・のどの うすい 色と、目から うしろへの こい すじ
      stroke(ctx, [[-60.4, 3.2], [-54, 5], [-45, 6.6], [-38, 6.4]].map(cr), 'rgba(244,208,160,0.6)', 2.6);
      stroke(ctx, [[-46, -3], [-41, -2], [-35, -2.4]].map(cr), 'rgba(96,38,18,0.35)', 1.8);
      // かた・ももの まるみと、からだとの さかい
      for (const [u, v, q] of [[-24, 5, 4.6], [8, 6.6, 5.4]]) {
        const [x, y] = cr([u, v]);
        ctx.fillStyle = rgrad(ctx, x, y, q, ['rgba(250,200,150,0.35)', 'rgba(250,200,150,0)']);
        ctx.fillRect(x - q, y - q, q * 2, q * 2);
      }
      const sh = 'rgba(70,26,10,0.45)';
      stroke(ctx, [[-21, 2.4], [-15.6, 4.6], [-12.8, 7.6]].map(cr), sh, 0.6);
      stroke(ctx, [[13, 0.6], [5, 2.6], [-2, 6], [-4, 9]].map(cr), sh, 0.6);
      stroke(ctx, [[19, 6.6], [14, 9.4], [8, 11]].map(cr), sh, 0.6);
      stroke(ctx, [[-34.6, -5], [-32.8, 0], [-34, 5.4]].map(cr), 'rgba(70,26,10,0.3)', 0.7);
    });
    // 手前の とげの 列（せなかの 帯の ふち。クリームいろの 小さな 三角が あたまの うしろから こしまで）
    const r2 = seeded(525);
    within(ctx, body, () => {
      for (let u = -44.4; u < 14; u += 1.8 + r2() * 2) {
        const h = (u < -26 ? 1.5 : 1.05) * (0.6 + r2() * 0.7);
        const v = ridge(u);
        shape(ctx, [cr([u - 0.7, v + 0.5]), cr([u + 0.7, v - h, 1]), cr([u + 0.9, v + 0.6])], '#f8d6a2', null);
      }
    });
    within(ctx, body, () => {
      paleTips(ctx, nape, 'rgba(253,232,196,0.9)', 0.8);
    });
    pebbles(ctx, body, 526, { dens: 130, r: 0.36, light: 'rgba(255,236,206,0.16)', dark: 'rgba(70,26,10,0.15)' });
    volume(ctx, body, { dark: 0.15, wide: 2.2, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // しっぽが えだの むこうを とおる ところ: そこだけ えだを もう 1ど 上に 描く。さかいに 小さな かげ
    within(ctx, [cr([47.6, C.top - 0.4, 1]), cr([63.4, C.top - 0.4, 1]), cr([63.4, C.top + C.bar + 0.5, 1]), cr([47.6, C.top + C.bar + 0.5, 1])], () => crBranch(ctx));
    // 口（とじて まっすぐ。ながく 目の うしろまで）・はなの あな・耳の あな
    within(ctx, body, () => stroke(ctx, [[-62, 1.4], [-58, 2], [-52, 2.6], [-46.6, 2.4], [-43.6, 1.4]].map(cr), 'rgba(60,24,10,0.75)', 0.45));
    disc(ctx, ...cr([-60.4, -2.2]), 0.5, '#3a180c');
    shape(ctx, ell(...cr([-37, 0.4]), 0.7, 1.4, 10, CR_A), 'rgba(60,24,10,0.7)', null);
    // 目（まぶたの ない 大きな 目。金いろがかった はいいろの こうさいに たての ほそい ひとみ）
    const [ex, ey] = cr(C.eye);
    // 目の 上の まつげ: 上まぶたの ふちに だけ 1列に ならび、どれも 上うしろへ なびく やわらかい とげ（まんなかが いちばん 長い）。
    // つけねは 目の ふちに かくす。列は そのまま あたまの うしろの とげへ つづく（目の まわりへ ぐるりと ひらくと、花びらや 太陽に 見えた）
    disc(ctx, ex, ey, 5, '#d79a62', 'rgba(70,30,12,0.5)', 0.4);
    for (const [a, l, w] of [[-148, 2.2, 0.62], [-129, 3.3, 0.72], [-110, 4.3, 0.8], [-91, 4.8, 0.84], [-72, 4.4, 0.8], [-53, 3.6, 0.74], [-35, 2.7, 0.66]]) {
      const t = (a * PI) / 180 + CR_A;
      const b = [ex + Math.cos(t) * 4.5, ey + Math.sin(t) * 4.5];
      const h = ((-80 + (a + 91) * 0.52) * PI) / 180 + CR_A; // なびく むき（まぶたの まるみに あわせて すこしだけ かわる）
      const P = (d, q) => [b[0] + Math.cos(h) * d - Math.sin(h) * q, b[1] + Math.sin(h) * d + Math.cos(h) * q];
      shape(ctx, [P(-0.6, -w), P(l * 0.5, -w * 0.62), [...P(l, l * 0.14), 1], P(l * 0.45, w * 0.66), P(-0.6, w)], '#f3c78e', 'rgba(74,34,18,0.85)', 0.34);
    }
    // 上まぶたの ふち（まつげの つけねを まとめる ひさし）
    stroke(ctx, [-158, -130, -100, -70, -40, -22].map((a) => [ex + Math.cos((a * PI) / 180 + CR_A) * 4.65, ey + Math.sin((a * PI) / 180 + CR_A) * 4.65]), '#e2a86c', 1.1);
    mEye(ctx, ex, ey, 4.2, { iris: '#b9ac88', pupil: 'slit', pr: 0.42, ring: 'rgba(40,24,12,0.9)', rot: 0.62 });
    within(ctx, ell(ex, ey, 3.8, 3.8, 18), () => {
      const q = seeded(527);
      for (let i = 0; i < 16; i++) {
        const a = q() * PI * 2;
        const d = 1.6 + q() * 1.8;
        stroke(ctx, [[ex + Math.cos(a) * d, ey + Math.sin(a) * d], [ex + Math.cos(a + 0.4) * (d + 0.4), ey + Math.sin(a + 0.4) * (d + 0.4)]], 'rgba(96,66,34,0.5)', 0.28, false);
      }
    });
  },
};

// ---------- エダハヘラオヤモリ（おとな。よこの 細い こえだに 立ち、かれはの ような しっぽの 面を こちらへ むける） ----------
// 資料の 数字: ぜんぶで 8〜13cm。しっぽは はなさき〜おしりの 0.62〜0.76ばい（論文の はかった 値。絵は 0.7）。
// にて いる 種類との ちがい（体つきから かえる）:
//  - しっぽは 細い くきの あとで 葉っぱの 形に ひろがる。ふちだけに 大きさの ちがう 切れこみ（葉の 中に あなは あけない）
//  - つのは 目の 上に 1本ずつ（クレステッドゲッコーの まつげの 列・せなかの 列は ない）。からだは うすく、あしは こえだの ように 細い
//  - もようは かれはの すじ: わきの まんなかの 1本と、そこから ななめに 出る えだの すじ。ところどころ はいじろい かびの ような しみ
//  - からだや あごの ふちの ひらひら（大きな ヘラオヤモリの なかまの しるし）は 描かない
const LEAF_C = { edge: '#3a2412', skin: '#a3713f', far: '#71492a', leg: '#96653a', vein: 'rgba(66,38,18,0.75)' };

// かれは（ヤモリの しっぽと、2まいめの 絵の ほんものの 葉の りょうほうに 使う）。
// axis = 葉の まんなかの すじ（つけね → 先）、W = [[すじの どこ（0〜1）, はばの 半分], …]、
// bites = 切れこみ [[すじの どこ, がわ（1 / -1）, ひらき, ふかさ], …]。りんかくは かどの ある 点で、かじった あとの ように ふぞろい
function deadLeaf(axis, W, bites, seed) {
  const n = 40;
  const c = resample(axis, n + 1);
  const r = seeded(seed);
  const wAt = (t) => {
    let i = 0;
    while (i < W.length - 2 && t > W[i + 1][0]) i++;
    const f = (t - W[i][0]) / (W[i + 1][0] - W[i][0]);
    const g = f * f * (3 - 2 * f);
    return W[i][1] + (W[i + 1][1] - W[i][1]) * (0.5 * f + 0.5 * g);
  };
  const at = (t, s) => { // s = すじからの よこの ずれ（−1〜1。1 で ふち）
    const x = Math.min(n - 0.001, Math.max(0, t * n));
    const i = Math.floor(x);
    const [ax, ay] = c[i];
    const [bx, by] = c[i + 1];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    const w = wAt(t) * s;
    return [ax + (bx - ax) * (x - i) - ((by - ay) / l) * w, ay + (by - ay) * (x - i) + ((bx - ax) / l) * w];
  };
  const side = (sg) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      let s = 1 + (r() - 0.5) * 0.07;
      let sharp = false;
      for (const [bt, bs, bw, bd] of bites) {
        if (bs !== sg) continue;
        const f = Math.abs(t - bt) / bw;
        if (f < 1) {
          // ふかい ところは 平ら、はしは 急に 立ち上がる（まるい くぼみだけだと 波の ふちに 見える）
          s -= bd * (1 - f ** 2.4);
          sharp = f > 0.62;
        }
      }
      out.push(sharp ? [...at(t, s * sg), 1] : at(t, s * sg));
    }
    return out;
  };
  const a = side(1);
  const b = side(-1).reverse();
  return { pts: [...a.slice(0, -1), [...c[n], 1], ...b.slice(1)], at, c };
}
// 葉の かれた しみ・まんなかの すじ・よこの すじ だけを 描く（切りぬきは よぶ がわで。ヤモリの しっぽは からだと 1つの りんかくなので、からだの 中に 描く）。
function leafLines(ctx, L, seed, { veins = 6, vein = 'rgba(70,40,18,0.6)', spotsN = 12, blot = 'rgba(80,46,20,0.25)' } = {}) {
  const r = seeded(seed);
  for (let k = 0; k < spotsN; k++) {
    const [x, y] = L.at(0.12 + r() * 0.8, (r() - 0.5) * 1.8);
    shape(ctx, ell(x, y, 1 + r() * 3, 0.7 + r() * 1.6, 8, r() * 3).map(([p, q]) => [p + (r() - 0.5) * 0.9, q + (r() - 0.5) * 0.9]), blot, null);
  }
  stroke(ctx, L.c.filter((_, i) => i % 5 === 0), vein, 0.9);
  // よこの すじ: まんなかから 先へ ななめに。左右の 出る ところを ずらし、長さも かえる
  for (let k = 0; k < veins; k++) {
    for (const s of [1, -1]) {
      const t0 = 0.1 + (0.72 * (k + (s > 0 ? 0 : 0.45) + r() * 0.2)) / veins;
      const dt = 0.13 + r() * 0.04;
      const e = 0.78 + r() * 0.16;
      stroke(ctx, [L.at(t0, 0), L.at(t0 + dt * 0.45, s * 0.45 * e), L.at(Math.min(1, t0 + dt), s * e)], vein, 0.42);
    }
  }
}
// ヤモリの からだの 色から しっぽの 葉の 色へ、くきの あたりで だんだん かえる（急に かわると べつの 葉に 見える）。
// a → b = 色の かわる ところ（15〜20 の 長さ）、tip = 葉の 先
function leafTailTone(ctx, body, a, b, tip) {
  const [x0, y0, x1, y1] = bbox(body);
  within(ctx, body, () => {
    ctx.fillStyle = lgrad(ctx, ...a, ...b, ['rgba(180,124,60,0)', 'rgba(182,126,62,0.25)', 'rgba(184,130,64,0.5)']);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = lgrad(ctx, ...b, ...tip, ['rgba(140,88,44,0)', 'rgba(140,88,44,0)', 'rgba(140,88,44,0.7)']);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  });
}
// 葉の 中（すじ・しみ）。tone = [つけねがわ, まんなか, 先]。strong = すじの こさ
function paintLeaf(ctx, L, tone, edge, seed, { veins = 6, vein = 'rgba(70,40,18,0.6)', spotsN = 12, blot = 'rgba(80,46,20,0.25)', ew = 0.5 } = {}) {
  const a = L.c[0];
  const b = L.c[L.c.length - 1];
  shape(ctx, L.pts, lgrad(ctx, a[0], a[1], b[0], b[1], tone), null);
  within(ctx, L.pts, () => leafLines(ctx, L, seed, { veins, vein, spotsN, blot }));
  volume(ctx, L.pts, { dark: 0.12, wide: 2.2, light: 0.08 });
  shape(ctx, L.pts, null, edge, ew);
}
// 目（こはく色の こうさいに 茶いろの こまかい あみめ・たての ほそい ひとみ・まぶたは ない）
function leafEye(ctx, x, y, r, rot, seed) {
  disc(ctx, x, y, r + 0.75, '#8a5a30', 'rgba(50,28,12,0.5)', 0.35);
  mEye(ctx, x, y, r, { iris: '#c07a34', pupil: 'slit', pr: 0.42, ring: 'rgba(48,24,10,0.9)', rot });
  within(ctx, ell(x, y, r, r, 18), () => {
    const q = seeded(seed);
    for (let i = 0; i < 18; i++) {
      const a = q() * PI * 2;
      const d = r * (0.42 + q() * 0.5);
      stroke(ctx, [[x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a + 0.4) * (d + 0.4), y + Math.sin(a + 0.4) * (d + 0.4)]], 'rgba(90,40,14,0.6)', 0.28, false);
    }
  });
}
// しっぽの 葉の 切れこみ。ふかさは はばの 4ぶんの 1 まで・先の ちかくには 入れない
// （4わりを こえると かまれた しっぽに、3わりでも 先まで 入れると ちぎれた しっぽに 見えた）
const LEAF_BITES = [[0.4, 1, 0.04, 0.19], [0.62, 1, 0.055, 0.24], [0.5, -1, 0.05, 0.22], [0.71, -1, 0.04, 0.22]];
// 目の 上の つの（目の ふち → 先。うしろへ すこし まがる）と、あたまの うしろの ごく 小さな とげ 2本
// （v0.51.0 2ど目の 見なおし: 長い 1本だけだと ユニコーンの つのに 見えた。みじかく して、むこうの 目の 上の つのも 先だけ 見せ、左右 1本ずつと わかる ように）
const LEAF_HORN = [[-55.2, -16.6], [-54.4, -19], [-51.8, -22.4, 1], [-52, -19.2], [-51.6, -16.6]];
const LEAF_HORN_FAR = [[-61.6, -13], [-60.4, -17], [-57.4, -20.4, 1], [-57.6, -17], [-56, -14]];
const LEAF_NAPE = [[[-49.2, -18], [-46.6, -19.4, 1], [-47, -16.6]], [[-45.4, -15.6], [-42.6, -16, 1], [-43.6, -13.6]]];
// つのの つけねを 目の ふちまで つづける（あたまの 上から 生えた 耳に 見えない ように、はだの 上に ひだと うすい 光を 描く）
function hornRoot(ctx, M = (q) => q) {
  shape(ctx, [[-54.9, -16.4], [-54.2, -18.8], [-52.3, -21.4, 1], [-52.3, -19], [-52, -16.4]].map(M), 'rgba(206,150,92,0.6)', null);
  stroke(ctx, [[-55.2, -15.8], [-54.8, -17.6], [-53.8, -19.8], [-52, -22]].map(M), 'rgba(58,36,18,0.75)', 0.4);
  stroke(ctx, [[-51.4, -15.8], [-51.6, -18], [-51.8, -20.4]].map(M), 'rgba(58,36,18,0.75)', 0.4);
}
const LEAFTAIL = (() => {
  // からだは こえだの すぐ 上に ひくく、ひじ・ひざを よこへ 深く まげる
  // （あしを のばして 高く 立たせると、かげが キツネや ネコに 見えた。つのが 耳、しっぽが ふさふさの しっぽに 見える）
  // つけねは かた（あごの すぐ うしろ）と こし。あいだに ほそい おなかの 線が はっきり 見える（ひじ・ひざを 近づけると、4本が 1か所から 生えて 見えた）
  const nearF = [[-36.4, -5.2, 2.5], [-28.6, 3.4, 1.35], [-38.6, 12.4, 0.95]];
  // むこうの あしも ひじ・ひざで 曲げる（まっすぐだと 茶いろい ぼうに 見えた）。足は えだの はしより 中がわに 置く
  const farF = [[-40, -4.6, 2.3], [-43.6, 5.4, 1.4], [-57.6, 12, 0.95]];
  const nearH = [[8.4, -2.6, 3], [-3.4, 4.6, 1.6], [7, 12.6, 1.05]];
  // （むこうの うしろあしは てまえの こしの うしろに つけねを かくし、ひざを 下へ 出す。つけねが うしろに ずれると しっぽから 生えて 見えた）
  const farH = [[6, -1, 2.6], [9.6, 7, 1.5], [19.4, 12.4, 1]];
  // くび → せなか（まるく 上へ）→ こし → しっぽの つけね（先は 葉の まんなかの すじに とけこむ）。
  // （v0.51.0 2ど目の 見なおし: せなかが まっすぐだと ぼうの ように かたく 見え、しっぽの つけねが 糸の ように 細いと、うしろに 葉を さした ように 見えた。
  //  せなかを 弓なりに、こしから しっぽへは だんだん 細く して から 葉へ ひろげる）
  const spine = [[-45, -10], [-38, -8.4], [-29, -8.2], [-19, -8.8], [-9, -8.2], [0, -5.8], [7, -3], [13, -2], [19, -2.4], [25, -4], [31, -5.6]];
  const spineW = [8.2, 9.2, 11.6, 13.4, 13.6, 12.6, 10.4, 7.6, 5.6, 4.7, 4.5];
  // あたま: とがった はなさきから まっすぐ ひろがる 三角。ひたいは すこし へこみ、目の 上が もりあがる。うしろの あごの かどが はる
  const head = [
    [-71, -8.6], [-70.4, -10.8], [-67.4, -12.4], [-63, -14], [-59, -16.4], [-55, -18.6], [-50.4, -18.8], [-46.4, -16.8], [-43, -13.6],
    [-42, -6], [-44.4, -2], [-48.4, -0.4], [-53, -1.4], [-58.6, -3.6], [-64.6, -5.8], [-69, -7.2],
  ];
  // 目の 上の つの: まつげの ように 目の 上の ふちから 出る 細い つの（あたまの 上に ひろい 三角を のせると ネコの 耳に 見えた）
  const horn = LEAF_HORN;
  // くき（細い しっぽの つけね）は そのまま 葉の ふちへ ひろがる: 葉の 形も からだの 部品に 入れて、りんかくを 1本に する
  // （からだの とがった 先を 葉の 上に 重ねると、ふつうの しっぽに 葉を はりつけた ように 見えた）
  const tail = deadLeaf(
    // （つけねから なだらかに ひろげ、まっすぐ うしろへ のばすと、魚の おびれに 見えた。くきを のこして から まるく ひろげ、先は 下へ たらして 細く とがらせる）
    [[22, -3], [30, -5.4], [40, -6.2], [51, -3.2], [61, 3.6], [70, 13.4]],
    [[0, 2.2], [0.1, 2.3], [0.17, 3.2], [0.28, 9.6], [0.42, 12.8], [0.58, 11.6], [0.74, 7.4], [0.88, 3], [1, 0.2]],
    LEAF_BITES,
    531,
  );
  return {
    nearF, farF, nearH, farH, spine, tail,
    body: [
      { p: head, k: 1.6 },
      { p: horn, k: 0.35 },
      ...LEAF_NAPE.map((p) => ({ p, k: 0.35 })),
      ...tailParts(spine, spineW, { n: 46, k0: 2.4, k1: 0.35 }),
      { e: [-13, -6.6, 15, 6.6, 0.04], k: 3 }, // すこし まるい おなか（まっすぐな おなかの 線は 板に 見えた）
      { p: tail.pts, k: 0.8 },
      // ひじ・ひざの 小さな とげ
      { p: [[-29, 2.4], [-25.8, 4.2, 1], [-29, 4.6]], k: 0.4 },
      ...chain(nearF, 1.5),
      { p: [[-3.4, 3.4], [-6.6, 4.4, 1], [-3.6, 5.8]], k: 0.4 },
      ...chain(nearH, 1.7),
    ],
    far: [...chain(farF, 1.4), ...chain(farH, 1.8)],
  };
})();
// こえだ（細く、ところどころ ふしが ふくらむ。左の はしは 先が 細く、右は 切り口）
function thinTwig(ctx, spine, widths, seed) {
  const S = snake(spine, widths, 30);
  shape(ctx, S.outline, vgrad(ctx, S.c[0][1] - 4, S.c[29][1] + 4, ['#8a7458', '#6a543a', '#4c3a28']), '#33261a', 0.45);
  within(ctx, S.outline, () => {
    const r = seeded(seed);
    for (let k = 0; k < 20; k++) {
      const i = Math.floor(r() * 24);
      const o = (r() - 0.5) * 2;
      stroke(ctx, [0, 1, 2, 3].map((d) => [S.c[i + d][0], S.c[i + d][1] + o]), r() < 0.6 ? 'rgba(40,28,16,0.45)' : 'rgba(210,190,150,0.3)', 0.35);
    }
  });
  return S;
}
// かびの ような はいじろい しみ: うすい もやの 上に 小さな つぶを 大きさ・間を かえて ちらす（1まいの 白っぽい 形だと テープや ばんそうこうに 見えた）
function mouldPatch(ctx, [x, y, rx, ry, rot]) {
  const q = seeded(Math.round(x * 7 + 900));
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const at = (a, d) => [x + Math.cos(a) * d * rx * c - Math.sin(a) * d * ry * s, y + Math.cos(a) * d * rx * s + Math.sin(a) * d * ry * c];
  shape(ctx, ell(x, y, rx * 0.8, ry * 0.8, 9, rot).map(([a, b]) => [a + (q() - 0.5) * rx * 0.5, b + (q() - 0.5) * ry * 0.5]), 'rgba(214,206,188,0.2)', null);
  for (let i = 0; i < 16; i++) {
    const w = 0.25 + q() * q() * 0.75;
    shape(ctx, ell(...at(q() * PI * 2, Math.sqrt(q()) * 1.15), w * 1.3, w, 6, q() * 3), `rgba(218,210,192,${0.3 + q() * 0.25})`, null);
  }
}
// ヤモリの はだ（1まいめ・2まいめ 共通）: かれはいろの まだら・わきの 葉の すじ・はいじろい しみ。line = わきの まんなかの すじの 点
function leafSkin(ctx, body, line, seed, mould, tail) {
  // まだらは しっぽの 葉の まんなかまで つづける（しっぽだけ もようが かわると、べつの 葉を つけた ように 見えた）。先の ほうは leafLines の しみ だけ
  const on = (x, y) => Math.hypot(x - tail.c[34][0], y - tail.c[34][1]) > 12;
  blotches(ctx, body, 34, [1.6, 4], [1, 2.4], 'rgba(92,54,26,0.26)', seed, on);
  blotches(ctx, body, 22, [1.4, 3.4], [0.8, 2], 'rgba(206,150,92,0.32)', seed + 1, on);
  within(ctx, body, () => {
    const c = resample(line, 40);
    stroke(ctx, line, 'rgba(66,36,16,0.75)', 0.85);
    // えだの すじ: まんなかの すじから せなかと おなかへ うしろむきに ななめ（葉の すじと 同じ ならび）
    const r = seeded(seed + 2);
    for (let i = 3; i < 36; i += 5) {
      for (const s of [-1, 1]) {
        const j = Math.min(35, i + (s > 0 ? 2 : 0));
        const [x, y] = c[j];
        const [x2, y2] = c[j + 1];
        const l = Math.hypot(x2 - x, y2 - y) || 1;
        const tx = (x2 - x) / l;
        const ty = (y2 - y) / l;
        const L = 4.4 + r() * 1.6;
        stroke(ctx, [[x, y], [x + tx * L * 0.5 - ty * s * L * 0.42, y + ty * L * 0.5 + tx * s * L * 0.42], [x + tx * L * 1.1 - ty * s * L * 0.8, y + ty * L * 1.1 + tx * s * L * 0.8]], 'rgba(66,36,16,0.6)', 0.5);
      }
    }
    for (const m of mould) mouldPatch(ctx, m);
  });
}
const leafTailedGecko = {
  group: 'gecko', level: 3, similar: ['crestedGecko', 'tokayGecko', 'japaneseGecko'],
  box: [-73, -24, 75, 24],
  draw(ctx) {
    const { edge, skin, far, leg } = LEAF_C;
    const L = LEAFTAIL;
    // むこうの つの（あたまの うしろに かくれる ように 先に 描く）
    shape(ctx, LEAF_HORN_FAR, far, edge, 0.4);
    // むこうがわの 足と あし（こえだより 先に 描いて、ゆびが えだの 上に かかる）
    geckoFoot(ctx, L.farF[2], [[204, 5], [174, 6.2], [146, 5.6]], 0.75, far, edge, 2.2);
    geckoFoot(ctx, L.farH[2], [[-22, 5], [8, 6.2], [36, 5.6]], 0.75, far, edge, 2.2);
    farFill(ctx, L.far, far, edge, 1.1, 0.4);
    thinTwig(ctx, [[-71, 18], [-52, 16.2], [-30, 16.4], [-8, 16], [14, 16.8], [37, 16]], [2, 3.2, 3.2, 4, 3.6, 4], 532);
    shape(ctx, ell(37.4, 16, 0.8, 1.9, 12), '#b99a72', '#33261a', 0.35);
    // てまえの 足（ゆびを こえだの 手前へ まわして つかむ）
    geckoFoot(ctx, L.nearF[2], [[80, 5], [110, 6.2], [142, 7], [174, 6.4], [202, 4.8]], 0.85, leg, edge, 2.4);
    geckoFoot(ctx, L.nearH[2], [[118, 4.8], [88, 6.2], [58, 7.2], [28, 7], [-2, 5.4]], 0.88, leg, edge, 2.5);
    const body = memo('leaftail', () => {
      const o = bodyLine(L.body, { k: 2, step: 0.4 });
      // せなかと あごの 小さな とげ（まばらに 5〜6本。列に しない）
      return spiky(o, (x, y) => x > -40 && x < 2 && y < along(L.spine, x) - 3, { gap: 9.5, h: 1.1, base: 0.5, seed: 534, jit: 0.7, gapJit: 0.8, tilt: [0.5, 0] }).pts;
    });
    shape(ctx, body, vgrad(ctx, -20, 20, ['#8e5d33', skin, '#b07c48', leg]), null);
    leafTailTone(ctx, body, [10, -2.6], [42, -6], [70, 13.4]);
    // わきの まんなかの すじは こし → くき → 葉の まんなかの すじへ そのまま つづく
    leafSkin(ctx, body, [[-42, -8.4], [-32, -8.2], [-20, -8.8], [-8, -8], [4, -4.6], [14, -2], [22, -2.6]], 535, [[-23, -11.6, 3.4, 1.4, -0.1], [-47, -5, 2.2, 1.3, 0.3]], L.tail);
    within(ctx, body, () => {
      leafLines(ctx, L.tail, 533, { spotsN: 13, veins: 5, vein: 'rgba(66,36,16,0.6)' });
      mouldPatch(ctx, [...L.tail.at(0.42, -0.5), 4, 2.2, -0.5]);
      // かた・ももの まるみ と、わきばらに かさなる 上うで・ももの ふち（つけねが かたと こしに ある ことを 見せる）
      for (const [x, y, q] of [[-34.6, -3.4, 4.6], [5, -0.8, 5.4]]) {
        ctx.fillStyle = rgrad(ctx, x, y, q, ['rgba(236,190,128,0.42)', 'rgba(236,190,128,0)']);
        ctx.fillRect(x - q, y - q, q * 2, q * 2);
      }
      const sh = 'rgba(50,26,10,0.55)';
      stroke(ctx, [[-36, -8.2], [-32.4, -5.8], [-29.8, -2.6], [-27.6, 1]], sh, 0.5);
      stroke(ctx, [[-39.6, -5], [-37.4, -1.6], [-34, 1.4]], 'rgba(50,26,10,0.35)', 0.45);
      stroke(ctx, [[10.6, -5.4], [6, -5.6], [1.4, -3], [-2.6, 1.2]], sh, 0.5);
      stroke(ctx, [[12, -1], [8, 1.8], [2.6, 4.6]], 'rgba(50,26,10,0.35)', 0.45);
      // あたまの よこ: 目から はなさき・くびへ のびる すじ、うすい くちびる
      stroke(ctx, [[-69, -10], [-63, -11], [-58, -12.4]], 'rgba(66,36,16,0.55)', 0.6);
      stroke(ctx, [[-49.6, -10.4], [-46, -8.8], [-42, -8.4]], 'rgba(66,36,16,0.6)', 0.7);
      stroke(ctx, [[-68.6, -7.2], [-60, -4], [-52, -1.8]], 'rgba(222,178,122,0.45)', 1.6);
    });
    pebbles(ctx, body, 536, { dens: 150, r: 0.34, light: 'rgba(250,224,180,0.16)', dark: 'rgba(50,26,10,0.18)' });
    volume(ctx, body, { dark: 0.15, wide: 1.9, light: 0.1 });
    shape(ctx, body, null, edge, 0.45);
    // 口（とじて まっすぐ）・はなの あな・目
    within(ctx, body, () => stroke(ctx, [[-70.6, -8.2], [-65, -7], [-58, -5.2], [-51, -3.8], [-47.6, -3.6]], 'rgba(48,24,10,0.8)', 0.45));
    disc(ctx, -68.8, -10.2, 0.42, '#2c160a');
    hornRoot(ctx);
    leafEye(ctx, -54, -12.6, 4, 0, 537);
  },
};

// ---------- エダハヘラオヤモリの 2まいめ: かれはの あいだに かくれる ところ（ひる。こえだに ぴったり くっつき、しっぽを 葉と 同じ ように たらす） ----------
// 1まいめと ちがうのは すがただけ（色・もようは 同じ 描き方）。まわりの かれは 5まいは 色を 1まいずつ かえ、目・つの・しっぽの つけねは 葉に かくさない
// （さがせば 見つかる ように。葉を 手前に 重ねると 目も しっぽも わからなく なった）
const HIDING = (() => {
  // あたまは 1まいめと 同じ 形を 0.86ばいに して、すこし うつむける
  const hd = ([x, y, ...c]) => {
    const a = -0.05;
    const dx = (x + 43) * 0.86;
    const dy = (y + 8.4) * 0.86;
    return [-22 + dx * Math.cos(a) - dy * Math.sin(a), -8 + dx * Math.sin(a) + dy * Math.cos(a), ...c];
  };
  const head = [
    [-71, -8.6], [-70.4, -10.8], [-67.4, -12.4], [-63, -14], [-59, -16.4], [-55, -18.6], [-50.4, -18.8], [-46.4, -16.8], [-43, -13.6],
    [-42, -6], [-44.4, -2], [-48.4, -0.4], [-53, -1.4], [-58.6, -3.6], [-64.6, -5.8], [-69, -7.2],
  ].map(hd);
  const horn = LEAF_HORN.map(hd);
  const spine = [[-24, -8.6], [-15.4, -7], [-6, -7.6], [3, -8.6], [11.4, -7.8], [17.8, -4], [21.4, 1.6], [22.8, 7], [23.3, 12], [23.4, 15]];
  const spineW = [7.8, 9.2, 11.2, 12, 11.4, 9.2, 7, 5.6, 5, 4.8];
  // てまえの あしは からだの 手前に 重ねて 描き、足は えだの 手前へ おろす（からだの 下に かくすと、あしの ない ヘビに 見えた）。
  // かたは あごの かどの すぐ うしろで ひじは うしろ上へ、ももの つけねは しっぽの くきの すぐ 前で ひざは 前へ。
  // あいだは えだに ねた たいらな おなか（v0.51.0 3ど目の 見なおし: 2本が おなかの まんなかから 生えて、ひれが 2まい ある ように 見えた）
  const nearF = [[-19, -4.8, 1.5], [-10.2, -4.2, 0.72], [-21.6, 2.6, 0.62]];
  const nearH = [[15.4, -4.4, 2], [2.8, -3.4, 0.85], [13.6, 2.6, 0.68]];
  // むこうの 手足は えだの 上に 先だけ 見える
  const farF = [[-20, -5, 1.8], [-28, -1.6, 1.15], [-35.4, -1, 0.85]];
  // （うしろあしは しっぽの つけねの 手前に 足先だけ。しっぽの むこうへ のばすと、はなれた こえだに 見えた）
  const farH = [[11, -4.4, 2], [14.4, -2, 1.3], [15.4, -1.4, 0.9]];
  const tail = deadLeaf(
    [[22.8, 7], [23.4, 14], [22.8, 22.6], [20, 31], [15.4, 38.6], [9.4, 46]],
    [[0, 2.4], [0.1, 3], [0.24, 6.4], [0.38, 10.2], [0.54, 10.6], [0.72, 7.2], [0.87, 3.4], [1, 0.2]],
    LEAF_BITES, 541,
  );
  // ほんものの かれは 5まい: しっぽより 切れこみが すくなく、むき・大きさ・色を 1まいずつ かえる
  const W = [[0, 0.3], [0.14, 1], [0.3, 7], [0.48, 9.6], [0.66, 8.4], [0.84, 4.2], [1, 0.2]];
  const w = (k) => W.map(([t, v]) => [t, v * k]);
  const leaves = [
    [deadLeaf([[-50, 1.6], [-51, 9], [-53.6, 19], [-55, 29], [-52, 40]], w(1.02), [[0.5, -1, 0.05, 0.25]], 551), ['#94714e', '#816042', '#694c33']],
    [deadLeaf([[-22, 0.4], [-22.6, 8], [-20, 18], [-14.6, 27], [-7, 35]], w(1.08), [[0.62, 1, 0.05, 0.3]], 552), ['#a68a62', '#96754c', '#7b5c3a']],
    [deadLeaf([[39, -5], [40, 3], [44, 13], [46.6, 23], [45, 34]], w(1.02), [[0.55, 1, 0.06, 0.28]], 553), ['#8d7256', '#785e44', '#614a34']],
    // 左上の 葉は はなさきより 左から 出す。ひたいと つのの うしろは 白く あけて おく（茶いろの 葉に 重なると つのが きえた）。
    // せなかの 上にも 葉を 出さない（せなかから 葉が 生えて いる ように 見えた）
    [deadLeaf([[-57, 2.6], [-59.4, -7], [-59.6, -17], [-57, -27], [-51, -36]], w(0.94), [], 554), ['#9d7e5a', '#896946', '#715438']],
    [deadLeaf([[30, -3.6], [35, -12], [41, -20], [49, -26], [59, -29]], w(0.86), [], 556), ['#a88860', '#906e48', '#735538']],
  ];
  return {
    hd, spine, nearF, nearH, farF, farH, tail, leaves,
    far: [...chain(farF, 1), ...chain(farH, 1.2)],
    body: [
      { p: head, k: 1.6 },
      { p: horn, k: 0.35 },
      ...LEAF_NAPE.map((p) => ({ p: p.map(hd), k: 0.35 })),
      ...tailParts(spine, spineW, { n: 40, k0: 2.4, k1: 0.35 }),
      { p: tail.pts, k: 0.8 },
    ],
    // ひじ・ひざの 先は 1まいめと 同じ 小さな とげで とがらせる（まるい はしが むかいあうと、人形の 手足や ほねに 見えた）
    limbs: [
      [...chain(nearF, 0.6), { p: [[-10.4, -5], [-8.7, -4.2, 1], [-10.6, -3.4]], k: 0.4 }],
      [...chain(nearH, 0.7), { p: [[3, -4.3], [1.1, -3.5, 1], [3.2, -2.5]], k: 0.4 }],
    ],
  };
})();
const leafTailedGeckoHiding = {
  box: [-72, -40, 65, 48],
  draw(ctx) {
    const { edge, skin, leg } = LEAF_C;
    const L = HIDING;
    const H = L.hd;
    shape(ctx, LEAF_HORN_FAR.map(H), LEAF_C.far, edge, 0.4);
    // ほんものの 葉は ヤモリより くすんだ はいいろっぽい 茶いろに して、しっぽだけ からだと 同じ 色に 見える ように する（さがせる ように）
    L.leaves.forEach(([lf, tone], i) => paintLeaf(ctx, lf, tone, '#4a2f18', 560 + i, { spotsN: 9, veins: 7, vein: 'rgba(70,42,20,0.5)', ew: 0.4 }));
    thinTwig(ctx, [[-66, 4.4], [-46, 1.6], [-18, 0.2], [12, -0.8], [38, -4.6], [62, -10.6]], [2, 3.2, 3.4, 3.8, 3.4, 2.2], 571);
    geckoFoot(ctx, L.farF[2], [[206, 3.8], [176, 4.8], [148, 4.4]], 0.65, LEAF_C.far, edge, 1.8);
    geckoFoot(ctx, L.farH[2], [[10, 3.8], [42, 4.4], [74, 4]], 0.65, LEAF_C.far, edge, 1.8);
    farFill(ctx, L.far, LEAF_C.far, edge, 1, 0.4);
    const body = memo('hiding', () => bodyLine(L.body, { k: 2, step: 0.4 }));
    shape(ctx, body, vgrad(ctx, -20, 12, ['#8e5d33', skin, '#b07c48', '#a3713f']), null);
    leafTailTone(ctx, body, [16, -6], [22, 27], [9.4, 46]);
    leafSkin(ctx, body, [[-24, -8.2], [-15, -7.6], [-6, -8.4], [3, -9.2], [11.4, -8.2], [17.8, -4], [21.4, 1.6], [22.8, 7]], 573, [[-8, -10.4, 2.8, 1.3, -0.1]], L.tail);
    within(ctx, body, () => {
      leafLines(ctx, L.tail, 572, { spotsN: 11, vein: 'rgba(66,36,16,0.68)' });
      mouldPatch(ctx, [...L.tail.at(0.42, 0.45), 2.2, 3, 0.4]);
      stroke(ctx, [[-69, -10], [-63, -11], [-58, -12.4]].map(H), 'rgba(66,36,16,0.55)', 0.55);
      stroke(ctx, [[-49.6, -10.4], [-46, -8.8], [-42, -8.4]].map(H), 'rgba(66,36,16,0.6)', 0.6);
      stroke(ctx, [[-68.6, -7.2], [-60, -4], [-52, -1.8]].map(H), 'rgba(222,178,122,0.45)', 1.4);
    });
    pebbles(ctx, body, 574, { dens: 150, r: 0.32, light: 'rgba(250,224,180,0.16)', dark: 'rgba(50,26,10,0.18)' });
    volume(ctx, body, { dark: 0.15, wide: 1.8, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // てまえの 手足（からだの 上に 重ねる）。色も ふちも つけねで すきとおらせて、からだの すじ・まだらを そのまま 見せる
    // （つけねを はだの 色で ぬりつぶしたら、わきから しっぽへ つづく すじが きれて、手足を はりつけた ように 見えた）
    geckoFoot(ctx, L.nearF[2], [[78, 3.8], [108, 4.8], [138, 5.2], [168, 4.8], [196, 3.8]], 0.7, leg, edge, 1.9);
    geckoFoot(ctx, L.nearH[2], [[118, 3.8], [88, 4.8], [58, 5.4], [28, 5.2], [-2, 4.2]], 0.72, leg, edge, 2);
    for (const [i, J] of [L.nearF, L.nearH].entries()) {
      const o = memo(`hidingLimb${i}`, () => bodyLine(L.limbs[i], { k: 1, step: 0.3 }));
      const [[x, y], [ex, ey], [wx, wy]] = J;
      const fade = (rgb, al) => rgrad(ctx, x, y, 6.6, [`rgba(${rgb},0)`, `rgba(${rgb},${al * 0.25})`, `rgba(${rgb},${al})`]);
      shape(ctx, o, fade('160,109,60', 1), null);
      blotches(ctx, o, 9, [0.8, 2], [0.5, 1.1], 'rgba(92,54,26,0.3)', 576 + i);
      blotches(ctx, o, 6, [0.7, 1.6], [0.4, 0.9], 'rgba(206,150,92,0.34)', 578 + i);
      within(ctx, o, () => {
        // うでの まんなかの 細い すじ と みじかい えだ（からだの 葉の すじと 同じ もよう）
        const at = (t) => [x + (ex - x) * t, y + (ey - y) * t];
        const vein = 'rgba(66,36,16,0.5)';
        stroke(ctx, [at(0.42), at(0.7), at(0.95)], vein, 0.34);
        stroke(ctx, [[ex + (wx - ex) * 0.08, ey + (wy - ey) * 0.08], [ex + (wx - ex) * 0.6, ey + (wy - ey) * 0.6]], vein, 0.28);
        for (const [t, sg] of [[0.5, 1], [0.62, -1], [0.76, 1]]) {
          const [p, q] = at(t);
          stroke(ctx, [[p, q], [p - 1.5, q + sg * 1.3]], vein, 0.28);
        }
        for (const w of [2, 1.3, 0.7]) shape(ctx, o, null, fade('40,18,4', 0.13), w);
      });
      shape(ctx, o, null, fade('58,36,18', 1), 0.42);
    }
    within(ctx, body, () => stroke(ctx, [[-70.6, -8.2], [-65, -7], [-58, -5.2], [-51, -3.8], [-47.6, -3.6]].map(H), 'rgba(48,24,10,0.8)', 0.42));
    disc(ctx, ...H([-68.8, -10.2]), 0.38, '#2c160a');
    hornRoot(ctx, H);
    leafEye(ctx, ...H([-54, -12.6]), 3.5, 0, 575);
  },
};

// ---------- パンサーカメレオン（オスの おとな。よこの えだの 上で、した を まっすぐ のばして 虫を ねらう） ----------
// 資料の 数字: オスは 全長 40〜52cm、その はんぶん くらいが しっぽ。どうの 高さは あたま＋どうの 4わり くらい。
// にて いる 種類との ちがい（体つきと すがたから かえる）:
//  - エボシカメレオン・ジャクソンカメレオンは 口を とじて しっぽを うずまきに まいて いる。こちらは した を あたま＋どうの 8わりの 長さに のばし、
//    しっぽは うしろへ まっすぐ のばして 先だけ 下へ まげる（うずまきに しない）。かげが よこに 長い 1本に なる
//  - かぶと（あたまの うしろの でっぱり）は ひくく、せなかと ほとんど 同じ 高さ。つのは ない。せなかの とげは ごく 小さい
//  - はなさきの 上に 平たい シャベルの ような でっぱり。からだは ひくく 長い
//  - 色は あおみどり。れんがいろの たての おび（はば・こさ・かたむきを かえる）と、わきの まんなかの とぎれた 白い すじ。きいろい おびは ない
// した は あしと 同じ 太さより ほそく しない（ほそいと カードで きえる）。口の おくから 出て いる ことが わかる ように、上あごと 下あごの あいだに 通す
const PANTHER = (() => {
  const top = 18;
  const bar = 5.6;
  // 4本とも まげ方を かえる（まえと うしろが かがみの ように 同じだと、おもちゃの トカゲに 見えた）: てまえの まえあしは ひじを 深く まげて からだの 下へ、
  // てまえの うしろあしは うしろへ のばして けり、むこうの うしろあしは 前へ ふみ出す
  const nearF = [[-8, -1, 4.2], [0.6, 7.4, 2.8], [-6.6, 15.6, 2.2]];
  const farF = [[-6, -3, 3.4], [-14, 7.4, 2.4], [-28, 14.6, 1.8]];
  const nearH = [[28.6, -1.6, 5.2], [31, 9, 3.1], [45, 15.2, 2.2]];
  const farH = [[27, -1, 4], [16.6, 8, 2.6], [23, 14.8, 1.9]];
  const tail = [[29, -7], [38, -6.4], [48, -5.4], [58, -4], [68, -2], [78, 1], [86.4, 5.4], [91.4, 11.4], [92.4, 18], [89.6, 23]];
  const tailW = [15, 11.6, 9.4, 7.8, 6.4, 5.1, 4, 3, 2, 0.8];
  // あたま（口を ひらいた ところ。上あご・下あごの あいだに 切れこみ。下あごは した との あいだに 白い すきまが 見える まで あける）。
  // はなさきの 上の でっぱりは 平たい シャベルの 形で、上くちびるより 5 くらい 前へ 出て、下に 小さな くびれ（小さな かどだけだと 番号に かくれて 見えなかった）
  const head = [
    [-34.4, -14.4], [-35, -16.2], [-34.8, -17.6, 1], [-37.4, -18], [-40, -18.9], [-41.3, -20.6], [-40.8, -22.6], [-38.4, -23.3], [-34, -23.8], [-29.4, -24.6], [-25, -25.8], [-19, -27], [-12.6, -28], [-8, -27.2], [-4, -24],
    [-2, -8], [-7, -1.6], [-13, -0.6], [-19.6, -0.8], [-25.4, -1.8], [-29.4, -3.2], [-30.8, -4.8], [-27, -5.8], [-22.4, -6.6], [-18, -8.6, 1], [-21.6, -10.7], [-28, -12.3],
  ];
  return {
    top, bar, nearF, farF, nearH, farH, tail,
    body: [
      { p: head, k: 1.2 },
      { e: [9, -7.5, 27, 14.6, 0.03], k: 4 },
      { e: [2, -15, 20, 8, 0.02], k: 5 }, // かたから せなかの ゆるい 弓形
      ...tailParts(tail, tailW, { n: 40, k0: 6, k1: 0.35 }),
      ...chain(nearF, 2.6),
      ...chain(nearH, 3),
    ],
    far: [...chain(farF, 2), ...chain(farH, 2.4)],
    back: [[-14, -27.4], [-4, -25.4], [6, -24], [16, -22.4], [24, -19], [32, -13.6], [44, -10.4], [60, -7.4], [80, -1]],
    // した の 芯と 太さ（口の おく → 先の こぶ）
    // （根もとは 下あごの 上に のり、口の おくの くらい ところへ 入る。口の かどで 切れると、くわえた ぼうに 見えた）
    tongue: [[-15.6, -5.4], [-21, -7.2], [-30, -9.7], [-44, -11.9], [-58, -12.8], [-70, -12.8], [-78, -12.6]],
    tongueW: [4.8, 5, 5, 4.7, 4.5, 4.6, 5.4],
  };
})();
// 小さな ハエ（した の すぐ 前。まだ つかまって いない）
function tinyFly(ctx, x, y) {
  const wing = 'rgba(196,206,214,0.75)';
  for (const [dx, dy, ang] of [[-0.6, 1.4, -0.7], [0.8, 1.9, -0.25]]) stroke(ctx, [[x + dx, y + dy], [x + dx + Math.sin(ang) * 1.6, y + dy + 1.5], [x + dx + Math.sin(ang) * 2.2 - 0.4, y + dy + 2.6]], '#2a2622', 0.35);
  shape(ctx, ell(x + 1.2, y + 0.2, 2.7, 1.7, 14, 0.12), vgrad(ctx, y - 1.6, y + 2, ['#6a6660', '#34302c']), '#1e1a18', 0.35);
  shape(ctx, ell(x - 1.9, y - 0.2, 1.3, 1.3, 12), '#4a4440', '#1e1a18', 0.3);
  shape(ctx, ell(x - 2.3, y - 0.5, 0.75, 0.85, 10), '#8a2e22', null);
  shape(ctx, [[x + 0.2, y - 1], [x + 1.2, y - 3.6], [x + 4, y - 4.8], [x + 5, y - 3.2], [x + 3, y - 1.2]], wing, 'rgba(60,64,70,0.7)', 0.28);
  shape(ctx, [[x - 0.2, y - 1], [x - 0.8, y - 3.6], [x + 0.4, y - 5.6], [x + 1.8, y - 4.6], [x + 1.2, y - 1.6]], wing, 'rgba(60,64,70,0.7)', 0.28);
}
// たての おび: 上の はし → 下の はし。からだの まるみに そって まんなかが 前へ ふくらみ、ふちは ぎざぎざ、はばは とちゅうで かわる
function flankBar(ctx, x, y0, y1, w, lean, bow, color, seed) {
  const r = seeded(seed);
  const n = 9;
  const a = [];
  const b = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = y0 + (y1 - y0) * t;
    const c = x + lean * t - bow * Math.sin(t * PI);
    // まんなかと 上で ひろがり、下へ むけて ほそく きえる（同じ はばの まっすぐな 線は バーコードに 見える）
    const h = w * (0.42 + 0.42 * Math.sin(t * PI) + 0.14 * Math.sin(t * 9 + seed) + (r() - 0.5) * 0.22) * (t > 0.75 ? 1 - (t - 0.75) * 2.8 : 1);
    a.push([c - h + (r() - 0.5) * 0.4, y]);
    b.unshift([c + h + (r() - 0.5) * 0.4, y]);
  }
  shape(ctx, [...a, ...b], color, null);
}
// わきの たての おび 6本 [x, 上, 下, はば, かたむき, ふくらみ, 種]。白い すじの 上にも うすく すかして 描くので 表に して おく
const PANTHER_BARS = [
  [-5.8, -27, 1, 2.3, 2.2, 1.8, 583],
  [2.6, -26, 9.4, 4.1, 3, 1.6, 584],
  [13, -25, 8, 2.7, 0.8, 1.2, 585],
  [21, -23, 9.4, 3.9, -1.4, 0.4, 586],
  [30.4, -18, 3, 2.7, -3, -0.8, 587],
  [37.6, -14, 0, 2, -1, -0.4, 588],
];
const pantherChameleon = {
  group: 'chameleon', level: 2, similar: ['veiledChameleon', 'jacksonsChameleon'],
  box: [-100, -30, 95, 28],
  draw(ctx) {
    const edge = '#123c3a';
    const farC = '#1f7468';
    const red = '#b23f2a';
    const C = PANTHER;
    const { top, bar } = C;
    farFill(ctx, C.far, farC, edge, 2, 0.6);
    for (const J of [C.farF, C.farH]) {
      const [x, y] = J[2];
      shape(ctx, [[x - 2, y - 0.6], [x - 2.8, top + 0.8], [x + 2.6, top + 0.8], [x + 2, y]], farC, edge, 0.4);
      stroke(ctx, [[x - 0.1, y + 0.4], [x + 0.1, top - 0.2]], 'rgba(8,36,34,0.6)', 0.4);
      for (const dx of [-1.7, 1.6]) disc(ctx, x + dx, top - 0.5, 0.42, '#2a2418');
    }
    perch(ctx, -40, 64, top, bar, 581);
    // 口の 中（上あごと 下あごの あいだ。おくほど くらい）
    // （した の 下の すきまは 白く あけて おく。かげでも 口を あけて いると わかる ように）
    shape(ctx, [[-29.6, -13.6], [-24, -12.2], [-17, -10.4], [-16, -7.6], [-20.6, -5.4], [-25, -5], [-26.4, -9.4]], '#6a262e', null);
    // した: ひとつづきの つつ。先は 太い こぶで、まるく くぼんだ 先の 面で 虫を くっつける
    const T = snake(C.tongue, C.tongueW, 30);
    shape(ctx, T.outline, vgrad(ctx, -15.4, -9.6, ['#f0a6a2', '#dc7f80', '#b95a62']), '#7c2c36', 0.45);
    within(ctx, T.outline, () => {
      // のびた きんにくの うすい たての すじ（おなかの しま もように ならない ように 細く まばらに）
      stroke(ctx, T.up.slice(2, 27).map(([x, y]) => [x, y + 1.1]), 'rgba(255,226,220,0.6)', 0.8);
      stroke(ctx, [[-33, -8.6], [-46, -10.7], [-62, -11.4]], 'rgba(130,40,52,0.28)', 0.5);
      // 口の おくへ むけて くらく きえる
      ctx.fillStyle = lgrad(ctx, -29, -10, -20, -7.4, ['rgba(74,22,30,0)', 'rgba(74,22,30,0.55)', 'rgba(74,22,30,0.96)']);
      ctx.fillRect(-30, -16, 18, 16);
    });
    const club = [[-72.6, -15.2], [-77, -17], [-82, -17.6], [-86.2, -16.8], [-88.2, -14.6], [-87.2, -12.6], [-88, -10.4], [-85.8, -8.4], [-81.4, -7.6], [-76.6, -8.2], [-72.6, -10]];
    shape(ctx, club, vgrad(ctx, -18, -7.4, ['#ee9c9a', '#d06a70', '#a4464f']), '#7c2c36', 0.5);
    within(ctx, club, () => {
      shape(ctx, [[-88.8, -15], [-86, -14.6], [-84.8, -12.6], [-85.8, -10.4], [-88.6, -10]], 'rgba(112,30,42,0.55)', null);
      stroke(ctx, [[-83.6, -16.2], [-78.6, -15.8], [-74, -14.4]], 'rgba(255,234,228,0.75)', 1);
      for (const [x, y] of [[-81, -12], [-77.6, -10.8], [-79, -13.4], [-75.4, -12.6], [-82.4, -9.8]]) disc(ctx, x, y, 0.4, 'rgba(120,36,48,0.4)');
    });
    tinyFly(ctx, -94.6, -12.6);
    // からだ（せなかと のどの ごく 小さな とげも りんかくの 一部）
    const { body, tips } = memo('panther', () => {
      const o = bodyLine(C.body, { k: 4, step: 0.5 });
      const s = spiky(o, (x, y) => x > -10 && x < 40 && y < along(C.back, x) + 3.6, { gap: 2.6, h: (x) => (x < 26 ? 0.85 : 0.65), base: 0.4, seed: 582, jit: 0.5, gapJit: 0.5, tilt: [0.25, 0] });
      return { body: s.pts, tips: s.tips };
    });
    shape(ctx, body, vgrad(ctx, -28, 20, ['#1f8f86', '#2ba797', '#3fb9a0', '#5cc4a6']), null);
    within(ctx, body, () => {
      // おなかの あかるい みどり
      ctx.fillStyle = vgrad(ctx, -4, 12, ['rgba(150,224,184,0)', 'rgba(150,224,184,0.55)', 'rgba(150,224,184,0)']);
      ctx.fillRect(-32, -4, 130, 16);
      // れんがいろの たての おび（6本。はば・間・かたむき・こさを そろえない）
      for (const [x, y0, y1, w, lean, bow, seed] of PANTHER_BARS) flankBar(ctx, x, y0, y1, w, lean, bow, seed % 2 ? red : '#a93a28', seed);
      // しっぽの おび（先へ ほそく うすく）
      [[44.6, 2], [52, 1.7], [59.4, 1.8], [66.4, 1.4], [73.4, 1.4], [80, 1.1]].forEach(([x, w], i) => {
        const y = along(C.tail, x);
        flankBar(ctx, x, y - 6, y + 6, w, -1.4, 0, `rgba(172,60,40,${0.85 - i * 0.07})`, 590 + i);
      });
      // 赤い 小さな 点（おびの あいだ・かた）
      scatter(ctx, body, 40, 2.6, [0.35, 0.8], 597, (x, y, q) => disc(ctx, x, y, q, 'rgba(172,60,40,0.65)'), (x, y) => x > -14 && x < 34 && y < 4);
      // あしの おび
      for (const [x, y, w, h, rot] of [[-3.8, 3.6, 3.4, 1, -0.75], [-2.8, 11.6, 3.2, 0.9, 0.75], [30, 3.6, 4.4, 1.1, 0.1], [37.6, 11.9, 3.2, 0.95, -1.1]]) shape(ctx, ell(x, y, w, h, 12, rot), 'rgba(172,60,40,0.75)', null);
    });
    pebbles(ctx, body, 598, { dens: 150, r: 0.46, light: 'rgba(226,255,240,0.24)', dark: 'rgba(6,44,42,0.2)' });
    // わきの まんなかの 白い すじ: 青みの ある 白い しみが からだの まるみに そって とぎれとぎれに ならぶ
    // （ふちの 線は 引かない。くっきり かこむと 紙や ばんそうこうを はった ように 見えた）
    within(ctx, body, () => {
      const q = seeded(599);
      const mid = (x) => -11.4 + 0.0042 * (x - 9) ** 2 + Math.sin(x * 0.5) * 0.35;
      // 4つの 長い しみ（長さを かえる。両はしは ほそく なる）。ふちは うろこ 1まいずつの 小さな まるみで くっきり おわる
      // （まわりを ぼかすと、光る きりや くもに 見えた。大きな でこぼこは やぶった 紙に 見えたので、まるみは うろこの 大きさまで）
      for (const [x0, x1, h, a] of [[-13.6, -5, 0.95, 0.66], [-3.4, 11.8, 1.6, 0.92], [14, 27.6, 1.55, 0.92], [30, 39.6, 0.95, 0.74]]) {
        const up = [];
        const dn = [];
        const n = Math.round((x1 - x0) / 0.3);
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const x = x0 + (x1 - x0) * t;
          const w = h * Math.sin(PI * t ** 0.86) ** 0.5;
          const bump = (d) => 0.17 * Math.abs(Math.sin(x * 2.7 + d + Math.sin(x * 0.8))) * Math.min(1, w); // うろこ 1まいぶん ごとの 小さな まるみ（間は すこし ふぞろい）
          up.push([x, mid(x) - w * (0.9 + 0.2 * Math.sin(x * 0.9)) - bump(0)]);
          dn.unshift([x, mid(x) + w * (0.9 + 0.22 * Math.sin(x * 0.7 + 2)) + bump(1)]);
        }
        const patch = [...up, ...dn.slice(1, -1)];
        shape(ctx, patch, `rgba(222,240,244,${a})`, null);
        // れんがいろの おびが すこし すけて、白が はだの 色だと わかる ように する
        within(ctx, patch, () => {
          for (const [x, y0, y1, w, lean, bow, seed] of PANTHER_BARS) flankBar(ctx, x, y0, y1, w, lean, bow, 'rgba(178,63,42,0.24)', seed);
          // うろこの ならび: 白い ところにも からだの つぶが つづく
          for (let k = 0; k < (x1 - x0) * 7; k++) {
            const x = x0 + q() * (x1 - x0);
            const y = mid(x) + (q() - 0.5) * 3.6;
            disc(ctx, x, y, 0.2 + q() * 0.14, k % 2 ? 'rgba(40,130,130,0.2)' : 'rgba(255,255,255,0.3)');
          }
        });
      }
      // あたま: 目から ひろがる 赤い すじ
      for (const [a, r0, r1, w] of [[-150, 5.6, 9.4, 1.2], [-112, 5.4, 8.6, 1.1], [-62, 5.4, 10, 1.3], [-24, 5.4, 12, 1.4], [14, 5.4, 12.6, 1.3], [52, 5.4, 8.4, 1.1]]) {
        const t = (a * PI) / 180;
        stroke(ctx, [[-22.6 + Math.cos(t) * r0, -16.6 + Math.sin(t) * r0], [-22.6 + Math.cos(t + 0.08) * r1, -16.6 + Math.sin(t + 0.08) * r1]], 'rgba(178,63,42,0.8)', w);
      }
      // くちびるの 白っぽい きいろ（上と 下）
      // 上と 下は 口の かどで 1つに つながって 細く おわる（かどを こえて のばすと、目の うしろに 小さな くいが 出た ように 見えた）
      shape(ctx, [[-34.6, -14], [-28, -11.6], [-22.6, -9.6], [-21, -8.4], [-23, -7], [-27, -5.6], [-31, -4.4], [-30.2, -3.5], [-26.6, -4.3], [-22, -5.6], [-19.2, -7.4], [-18.7, -8.8], [-20.4, -10.8], [-23.4, -12.2], [-28, -13.6], [-34.6, -15.8]], '#ebe6b2', null);
      // あたまの 上の りょうがわの うね（目の 上 → はなさきの でっぱり）と、ひくい かぶとの うしろの さかい
      // でっぱりの 面は うすい 色の 大きめの うろこ（ひろい 面に 見せる）
      shape(ctx, [[-42.4, -19.6], [-41.4, -24], [-34.4, -24.4], [-29.6, -23], [-32, -20.6], [-34.8, -17.9], [-40, -18]], lgrad(ctx, -41, 0, -30, 0, ['rgba(186,234,204,0.85)', 'rgba(170,228,196,0.7)', 'rgba(150,214,184,0)']), null);
      // （うろこは 小さく うすく。大きく 白く すると 歯や とうもろこしの つぶに 見えた）
      for (const [x, y, w] of [[-39.6, -21.2, 0.85], [-37.7, -21.5, 0.9], [-35.7, -21.6, 0.85], [-33.8, -21.7, 0.75], [-38.7, -19.9, 0.75], [-36.8, -19.9, 0.8], [-34.9, -20, 0.7], [-36.2, -18.7, 0.55]]) shape(ctx, ell(x, y, w, 0.62, 7), 'rgba(214,244,216,0.3)', 'rgba(24,96,88,0.32)', 0.2);
      stroke(ctx, [[-40.8, -22.1], [-37.6, -22.8], [-30.6, -23.6], [-23, -24.8], [-14, -25.8], [-8, -25.6]], 'rgba(226,246,212,0.8)', 1.1);
      stroke(ctx, [[-8.6, -26.4], [-6.4, -20], [-7.6, -12], [-11, -6]], 'rgba(10,50,48,0.4)', 0.7);
      // ひじ・ひざ・ももの さかい
      stroke(ctx, [[-4.4, -3.6], [0, -0.4], [3.4, 4.4]], 'rgba(10,50,48,0.4)', 0.6);
      stroke(ctx, [[30, -7.4], [24.4, -4.6], [22.6, 0.6], [24.8, 6]], 'rgba(10,50,48,0.42)', 0.6);
    });
    within(ctx, body, () => paleTips(ctx, tips, 'rgba(214,240,200,0.7)', 0.5));
    volume(ctx, body, { dark: 0.16, wide: 2.8, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    disc(ctx, -32.6, -17.4, 0.45, '#0e2c2a');
    // とうの ような 目（まるく もりあがり、先に 小さな ひとみ。前の 虫を 見る）
    const ex = -22.8;
    const ey = -16.9;
    disc(ctx, ex + 0.5, ey + 0.7, 5.3, 'rgba(6,40,38,0.35)');
    disc(ctx, ex, ey, 5.1, rgrad(ctx, ex - 2, ey - 2.2, 6.4, ['#7fd8b8', '#36a792', '#1e7a70']), edge, 0.45);
    for (const a of [-160, -100, -50, 0, 50, 110, 160]) {
      const t = (a * PI) / 180;
      stroke(ctx, [[ex - 1.2 + Math.cos(t) * 2.4, ey + Math.sin(t) * 2.4], [ex - 0.5 + Math.cos(t) * 4.3, ey + Math.sin(t) * 4.3]], 'rgba(178,63,42,0.75)', 0.8);
    }
    for (const r of [3.9, 2.6]) stroke(ctx, [...ell(ex - (5.1 - r) * 0.42, ey, r, r, 20), [ex - (5.1 - r) * 0.42 + r, ey]], 'rgba(8,50,46,0.35)', 0.35);
    disc(ctx, ex - 2, ey + 0.1, 1.4, '#c99a3a', 'rgba(10,20,12,0.85)', 0.3);
    disc(ctx, ex - 2.1, ey + 0.1, 0.8, '#080806');
    disc(ctx, ex - 2.5, ey - 0.4, 0.27, 'rgba(255,255,255,0.85)');
    mitten(ctx, C.nearF[2], top, bar, '#3cb49e', farC, edge, 1);
    mitten(ctx, C.nearH[2], top, bar, '#3cb49e', farC, edge, -1);
  },
};

// ---------- トビトカゲ（ジャワトビトカゲの オス。まくを ひろげて すべる ところを ななめ上から。あたまは 左、すこし 下むき） ----------
// 資料の 数字: 全長 20cm くらい、その 6わりが しっぽ（オスで 19.5cm の うち 11.4cm）。まくは 長く のびた ろっ骨 6本ほどで ささえる。
// 大事な ところ:
//  - まくは わきばら（まえあしと うしろあしの あいだ）だけに つく。うで・くび・しっぽには つながらない（コウモリや モモンガと ちがう）
//  - 手は まくの 前の ふちを つかむ（2017年の 論文）。うしろあしは うしろへ のばす
//  - まくは 黄かっ色〜あかるい オレンジで、ろっ骨を よこぎる ふぞろいな くろい おび。とりの はねの ような 羽の 形に しない
//  - かげが じめんや 水と くっつかない ように、森も かげも 描かない
// 形は「からだに そった ものさし」（u = うしろへ、v = てまえ がわへ）で 決め、fr() で すこし かたむけて 描く
const FL_A = (-11 * PI) / 180;
const fr = ([u, v, ...c]) => [u * Math.cos(FL_A) - v * Math.sin(FL_A), u * Math.sin(FL_A) + v * Math.cos(FL_A), ...c];
const frJ = (J) => J.map(fr);
// まく 1まい。ribs = 6本の ろっ骨 [つけね, とちゅう, 先]、back = うしろの ふちから こしへ もどる 点、put([u, v]) = 絵の 場所（ものさし → 絵）。
// at(q, s): q = 前から なん本めの ろっ骨（0〜5）、s = つけね 0 → ふち 1。2まいめ（たたみかけた まく）も 同じ 組み方で ろっ骨の むきだけ かえる
function flyWing(ribs, back, put) {
  const cat = (p, q) => {
    const i = Math.min(4, Math.max(0, Math.floor(q)));
    const f = q - i;
    const a = p[Math.max(0, i - 1)];
    const b = p[i];
    const c = p[i + 1];
    const d = p[Math.min(5, i + 2)];
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
  };
  const at = (q, s) => {
    const P = [0, 1, 2].map((k) => [cat(ribs.map((r) => r[k][0]), q), cat(ribs.map((r) => r[k][1]), q)]);
    const m = (k) => (1 - s) ** 2 * P[0][k] + 2 * (1 - s) * s * (2 * P[1][k] - (P[0][k] + P[2][k]) / 2) + s * s * P[2][k];
    return put([m(0), m(1)]);
  };
  const out = [];
  for (let i = 0; i < 8; i++) out.push(at(0, i / 8));
  out.push([...at(0, 1), 1]); // 前の かど
  // ふちは ろっ骨の あいだで すこしだけ ひっこむ（大きく ひっこめると、かさや かみの 扇に 見え、まったく ないと こうらに 見えた）
  for (let i = 1; i <= 30; i++) {
    const q = i / 6;
    out.push(at(q, 1 - 0.028 * Math.sin((q % 1) * PI)));
  }
  // いちばん うしろの ろっ骨の うしろにも まくが すこし つづき、ふともものつけねへ まるく もどる
  for (const p of back) out.push(put(p));
  return { at, out };
}
// すべる ときの ろっ骨: 前の ふちは わきの下から まよこへ ほとんど まっすぐ（のばした うでで もつ）、いちばん とおい ところは 前がわ、
// うしろの ふちは こしへ ななめに もどる。左右の まくが 前の まっすぐな「つばさ」に 見える 形
// （v0.51.0 2ど目の 見なおし: 前も うしろも まるい 半円だと、左右 あわせて まるい 円ばんに なり、カメの こうら・カボチャ・かさに 見えた）
const FLY_RIBS = [
  [[-38, 3.2], [-40.4, 19], [-39.6, 36]],
  [[-33, 3.6], [-33.2, 23], [-31.4, 43.6]],
  [[-27.4, 3.8], [-24.8, 22.6], [-21.4, 42.4]],
  [[-21.6, 3.8], [-16.8, 18.6], [-11.6, 35.4]],
  [[-15.6, 3.6], [-10.8, 12.4], [-6, 23.6]],
  [[-10, 3.2], [-6.6, 7], [-2.8, 12]],
];
const FLY_BACK = [[-3, 8.8], [-4.6, 6], [-7, 4]];
const FLYER = (() => {
  // からだも あたまも 同じ ななめ上から 見る（むこうの まくは すこしだけ せまく）
  const near = flyWing(FLY_RIBS, FLY_BACK, ([u, v]) => fr([u, v * 0.9]));
  const far = flyWing(FLY_RIBS, FLY_BACK, ([u, v]) => fr([u, v * -0.7]));
  // くび → どう（ほそながく ひらたい）→ しっぽ（むちの ように 細く、ゆるく まがる）
  const spine = [[-52, 0], [-46, 0], [-39, 0], [-30, 0], [-20, 0], [-12, 0], [-6, 0], [-1, 0.1], [5, 0.4], [16, 1], [31, 1.4], [47, 0.6], [63, -1.6], [79, -4.2], [94, -5.4]];
  // しっぽは こしの すぐ うしろで どうの 3ぶんの 1 まで 細く なり、あとは 細い まま ながい（太い つけねだと イモリに 見えた）
  // （太さは 芯の 長さの 等間かく: −52・−42・−31・−21・−10・0・10 …）
  const spineW = [6.6, 8.4, 11, 11, 9.8, 4.6, 3.5, 3.2, 2.9, 2.6, 2.3, 1.9, 1.5, 1, 0.4];
  // うでは かたから まよこへ のばして、まくの 前の ふちを つかむ（前へ おって もどすと、みじかく ねじれた うでに 見えた）
  const armN = [[-42, 2.6, 2], [-46, 11, 1.5], [-41.4, 20, 1]];
  const armF = [[-42, -2.6, 1.8], [-46, -9, 1.35], [-41.2, -15.8, 0.9]];
  const legN = [[-6, 2.4, 2.6], [7, 11.6, 1.65], [21.4, 10.4, 0.95]];
  const legF = [[-6, -2.4, 2.4], [6.4, -9.8, 1.5], [20, -9.2, 0.9]];
  // あたまも からだと 同じ ななめ上から: 左右に 目の ふくらみの ある まるい くさび形。てまえの 目と 口の 線は てまえの ふちに よる
  // （v0.51.0 2ど目の 見なおし: 真上から 見た からだに よこがおを つけて いたので、くびが ねじれて 見えた）
  const head = [[-68.4, 0.8], [-67.8, -1.2], [-65.4, -2.8], [-62.6, -4], [-60.4, -5.5], [-57.4, -5.6], [-54.6, -4.6], [-51, -3.6], [-50.6, 3.8], [-53.4, 5.2], [-57, 6], [-60.4, 5.8], [-63, 4.7], [-65.8, 3.6], [-67.8, 2.4]];
  // のどの きいろい ふくろ: あごの 下（のど）から てまえへ はり出す ひろい 三角。つけねは あごの ふちの 下に かくれる
  // （つけねの 細い 三角を あごに かさねると、くちばしや くわえた バナナに、ほそながいと 舌や しずくに 見えた）
  const flag = [[-57.6, 4.6], [-58.8, 9.4], [-60.4, 14.6], [-62, 19.2], [-62.2, 20.6, 1], [-60.8, 19.8], [-55.6, 15.8], [-51, 11.4], [-48.4, 7.4], [-47.4, 3.4]].map(fr);
  // ふくろの つけね: のどの まんなかの 1本の 線（あごの ふちの つづき）
  const flagRoot = [[-58.2, 5.9], [-57, 5.95], [-53.4, 5.35], [-50, 4.35], [-47.2, 3.65]].map(fr);
  return {
    near, far, spine, armN, armF, legN, legF, flag, flagRoot,
    body: [
      { p: head.map(fr), k: 1.2 },
      { p: flag, k: 1.4 },
      ...tailParts(frJ(spine), spineW, { n: 56, k0: 1.8, k1: 0.35 }),
      // くびの よこの 小さな ひだ
      { p: [[-51, 1.6], [-48.6, 4.8, 1], [-46.6, 2.6]].map(fr), k: 0.8 },
      { p: [[-53, -2.4], [-50.4, -5.4, 1], [-47.6, -2.8]].map(fr), k: 0.8 },
      ...chain(frJ(armN), 1.1),
      ...chain(frJ(armF), 1),
      ...chain(frJ(legN), 1.5),
      ...chain(frJ(legF), 1.4),
    ],
  };
})();
// まくを ぬる。dim = むこうがわ（すこし くらい）
function paintWing(ctx, W, dim, seed) {
  const [ax, ay] = W.at(2.6, 0);
  const [bx, by] = W.at(2.6, 1);
  // つけねの 3わりは からだと 同じ 茶いろで、外へ むけて オレンジに なる（ぜんぶ オレンジだと、からだの 下に べつの もの（こうら・カボチャ・かさ）が ある ように 見えた）
  shape(ctx, W.out, lgrad(ctx, ax, ay, bx, by, dim ? ['#94784f', '#a67f4c', '#cd8038', '#d9842e', '#d98a34'] : ['#a1845c', '#b48a54', '#de8e3e', '#ee9634', '#f0a040']), null);
  within(ctx, W.out, () => {
    const r = seeded(seed);
    // つけねの 茶いろの まだら（からだの まだらの つづき）
    for (let k = 0; k < 16; k++) {
      const [x, y] = W.at(r() * 5, 0.08 + r() * 0.26);
      shape(ctx, ell(x, y, 0.8 + r() * 1.3, 0.5 + r() * 0.8, 8, r() * 3), dim ? 'rgba(62,42,24,0.5)' : 'rgba(72,48,26,0.55)', null);
    }
    // くろい おび: ろっ骨を よこぎって 3れつ。1れつを ろっ骨の あいだごとの 切れはしに 分け、はば・ずれ・ぬける ところを かえる
    // （同じ はばの 弧を そろえると、まとや チョウの はねに 見える）
    [[0.46, 0.045], [0.66, 0.06], [0.87, 0.055]].forEach(([s0, w]) => {
      for (let q = 0; q < 5; q += 0.5) {
        if (r() < 0.14) continue;
        const d = (r() - 0.5) * 0.09;
        const a = [];
        const b = [];
        const ext = 0.3 + r() * 0.14;
        for (let k = 0; k <= 4; k++) {
          const qq = Math.min(5, Math.max(0, q + 0.25 + ext * (k / 2 - 1)));
          const h = w * (0.55 + r() * 0.6) * (k === 0 || k === 4 ? 0.5 : 1);
          a.push(W.at(qq, Math.min(1.04, s0 + d + h)));
          b.unshift(W.at(qq, s0 + d - h));
        }
        shape(ctx, [...a, ...b], '#3c2312', null);
      }
    });
    // からだに 近い ところの うすい かげ
    stroke(ctx, [0, 1, 2, 3, 4, 5].map((q) => W.at(q, 0.06)), 'rgba(60,34,16,0.35)', 3);
  });
  // ろっ骨（まくの 上に うきでる すじ。光の あたる がわを あかるく）
  for (let q = 1; q < 5; q++) {
    const l = [0, 0.25, 0.5, 0.75, 1].map((s) => W.at(q, s));
    stroke(ctx, l, 'rgba(70,38,18,0.75)', 0.9);
    stroke(ctx, l.map(([x, y]) => [x - 0.35, y - 0.1]), 'rgba(255,214,150,0.55)', 0.35);
  }
  volume(ctx, W.out, { dark: 0.1, wide: 1.6, light: 0.06 });
  shape(ctx, W.out, null, '#4a2a14', 0.45);
  // 前の ふち（1本めの ろっ骨）は つけねが すこし 太く、先は まくの かどで とがって おわる（まるい はしの 太い 線だと、まくから 棒が とび出して 見えた）
  const rib = snake([0, 0.25, 0.5, 0.75, 1].map((s) => W.at(0, s)), [1.5, 1.4, 1.2, 0.9, 0.3], 16);
  shape(ctx, [...rib.up, [...W.at(0, 1), 1], ...rib.down.slice().reverse()], '#6e4322', null);
}
// のどの ふくろの 色（よぶ がわで からだの 形に 切りぬいて おく）。flag = [前の つけね, …, 先（4つめ・5つめ）, …, うしろの つけね]。
// root = あごの 下〜のどの つけねの 線（前 → うしろ）。きいろは この 線より 下に だけ ぬる（ほおや くびに かかると、きいろい よごれに 見えた）。
// 前の ふちは ほねで ささえるので すこし 太く あかるく、中に うろこの 点の 列と 皮の ひだ
function throatFlag(ctx, flag, root, seed) {
  const n = flag.length;
  const A = flag[0];
  const B = flag[n - 1];
  const T = flag[4].slice(0, 2); // （先は とがる しるしの 3つめの 数を もつ）
  const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const up = mix(M, T, -0.05);
  within(ctx, [...flag.slice(1, -1), ...root.slice().reverse()], () => {
    const [x0, y0, x1, y1] = bbox(flag);
    ctx.fillStyle = lgrad(ctx, ...up, ...T, ['#d2a02c', '#ecc234', '#f4cf34', '#f6d53e', '#f7da4c', '#f8dd58']);
    ctx.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
    // うろこの 点（つけねから 先へ 列に なる。先ほど まばら）
    const r = seeded(seed);
    for (let i = 1; i < 9; i++) {
      const t = i * 0.1;
      const a = mix(A, T, t);
      const b = mix(B, T, t);
      const m = Math.max(2, Math.round(9 * (1 - t)));
      for (let j = 0; j < m; j++) {
        const [x, y] = mix(a, b, (j + 0.3 + r() * 0.5) / m);
        disc(ctx, x + (r() - 0.5) * 0.5, y + (r() - 0.5) * 0.5, 0.3 + r() * 0.14, 'rgba(140,96,16,0.42)');
      }
    }
    // 皮の ひだ: つけねの うしろから 先へ あつまる すじ
    for (const t of [0.42, 0.7]) stroke(ctx, [mix(A, B, t), mix(mix(A, B, t), T, 0.42), mix(mix(A, B, t * 0.8), T, 0.8)], 'rgba(150,104,14,0.4)', 0.45);
    stroke(ctx, flag.slice(1, 4).map((p) => mix(p, B, 0.08)), 'rgba(255,246,190,0.55)', 0.7);
  });
}
const FL_SKIN = { edge: '#37281a', skin: '#a1845c', leg: '#987a54' };
// ほそい ゆび（つめ つき）。list = [[角度(ものさしの 上), 長さ], …]
const flyToes = (ctx, base, list, w, rotA) => foot(ctx, base, list.map(([a, l]) => [a + (rotA * 180) / PI, l]), w, FL_SKIN.leg, FL_SKIN.edge, { nail: 0.9, nailFill: '#2e2418', bend: 0.1 });
const flyingLizard = {
  group: 'agama', level: 2, similar: ['okinawaTreeLizard', 'greenAnole'],
  box: [-69, -27, 94, 47],
  draw(ctx) {
    const { edge, skin } = FL_SKIN;
    const F = FLYER;
    paintWing(ctx, F.far, true, 601);
    paintWing(ctx, F.near, false, 602);
    // 足（うしろあしの ゆびは うしろへ ながく のびる）と 手（まくの 前の ふちを つかむ）
    flyToes(ctx, fr(F.legF[2]), [[-46, 4], [-26, 6.4], [-8, 7.8], [10, 6.8], [32, 4.2]], 0.52, FL_A);
    flyToes(ctx, fr(F.legN[2]), [[-30, 4.2], [-10, 6.8], [8, 8.2], [26, 7], [48, 4.4]], 0.56, FL_A);
    flyToes(ctx, fr(F.armF[2]), [[-96, 3.8], [-66, 4.8], [-34, 4.8], [0, 3.8]], 0.5, FL_A);
    flyToes(ctx, fr(F.armN[2]), [[98, 4.2], [68, 5.2], [36, 5.2], [2, 4]], 0.55, FL_A);
    const body = memo('flyer', () => bodyLine(F.body, { k: 1.6, step: 0.4 }));
    const [ax, ay] = fr([0, -6]);
    const [bx, by] = fr([0, 6]);
    shape(ctx, body, lgrad(ctx, ax, ay, bx, by, ['#b4966a', skin, '#8a6c48']), null);
    within(ctx, body, () => {
      // せなかの こい まだら（まんなかの 両がわに ふぞろい）・しっぽの うすい わ
      const r = seeded(604);
      for (let u = -46; u < -2; u += 5 + r() * 2.4) {
        for (const s of [-1, 1]) {
          const e = ell(...fr([u + r() * 2, -1.5 + s * (1.7 + r() * 1.2)]), 1.2 + r() * 1.2, 0.8 + r() * 0.7, 8, r() * 3);
          shape(ctx, e, 'rgba(62,42,24,0.6)', null);
        }
      }
      for (let u = 3; u < 90; u += 6 + r() * 5) {
        const y = along(F.spine, u);
        const w = 1.4 + r() * 1.8;
        shape(ctx, [[u, y - 4], [u + w, y - 4], [u + w + 0.6, y], [u + w, y + 4], [u, y + 4], [u - 0.5, y]].map(fr), 'rgba(62,42,24,0.38)', null);
      }
      for (const J of [F.armN, F.armF, F.legN, F.legF]) {
        for (const t of [0.35, 0.8]) {
          const [x, y] = [J[0][0] + (J[1][0] - J[0][0]) * t, J[0][1] + (J[1][1] - J[0][1]) * t];
          disc(ctx, ...fr([x, y]), 1.1, 'rgba(62,42,24,0.32)');
          const [x2, y2] = [J[1][0] + (J[2][0] - J[1][0]) * t, J[1][1] + (J[2][1] - J[1][1]) * t];
          disc(ctx, ...fr([x2, y2]), 0.9, 'rgba(62,42,24,0.32)');
        }
      }
      // せなかの まんなかの うすい 光（ななめ上から 見るので むこうへ よる）
      stroke(ctx, F.spine.slice(0, 9).map(([u, v]) => fr([u, v - 1.8])), 'rgba(236,214,170,0.2)', 2.4);
      // わきばらの かげ（まくの つけね）
      stroke(ctx, [[-38, 4.4], [-26, 5.4], [-12, 4.8]].map(fr), 'rgba(50,30,14,0.4)', 1);
      // あたまの もよう（目の あいだの こい 点・ほおの すじ）
      // まゆの でっぱりの かげ・目から うしろへの すじ・口の 下の うすい あご
      stroke(ctx, [[-66.4, 1.4], [-63.6, 0.4], [-61, -0.6]].map(fr), 'rgba(236,214,170,0.3)', 1.2);
      // むこうの 目の まぶたの すきま・目と 目の あいだの こい 帯（真上に ちかい 向きと わかる しるし）
      stroke(ctx, [[-61.4, -4], [-59, -4.6], [-56.6, -4.2]].map(fr), 'rgba(30,18,8,0.8)', 0.8);
      stroke(ctx, [[-58.6, -3], [-57.8, -0.6], [-58.4, 1]].map(fr), 'rgba(62,42,24,0.4)', 1.3);
      stroke(ctx, [[-57, 3], [-54, 3], [-50.4, 2.6]].map(fr), 'rgba(50,30,14,0.45)', 0.9);
    });
    pebbles(ctx, body, 605, { dens: 170, r: 0.34, light: 'rgba(255,240,206,0.22)', dark: 'rgba(40,24,10,0.22)' });
    volume(ctx, body, { dark: 0.16, wide: 1.6, light: 0.1 });
    // のどの ふくろは からだの かげの あとに ぬる（かげが かさなると きいろが みどりっぽく にごった）
    within(ctx, body, () => throatFlag(ctx, F.flag, F.flagRoot, 603));
    shape(ctx, body, null, edge, 0.45);
    // あごの ふち（ふくろが あごの 下から 出て いる ことを 見せる 線と、ふくろに おちる かげ）
    within(ctx, body, () => {
      stroke(ctx, [[-58, 6.8], [-54.6, 6.6], [-51.4, 5.8], [-48.4, 4.8]].map(fr), 'rgba(110,70,10,0.3)', 1);
      stroke(ctx, [[-63, 4.7], [-60.4, 5.6], ...[[-57, 5.9], [-53.4, 5.3], [-50, 4.3], [-47, 3.5]]].map(fr), edge, 0.5);
    });
    // 目（てまえは ぜんぶ、むこうは まぶたの すきま だけ。小さな まるを 描くと いぼに 見えた）・はなの あな・口の 線
    const [ex, ey] = fr([-60, 2.5]);
    disc(ctx, ex, ey, 2, '#b4966a', 'rgba(40,26,12,0.7)', 0.35);
    mEye(ctx, ex, ey, 1.45, { iris: '#7a4a1e', pupil: 'round', pr: 0.55, ring: 'rgba(20,12,6,0.9)' });
    for (const p of [[-66.8, -0.6], [-66.8, 1.6]]) disc(ctx, ...fr(p), 0.3, '#2a1a0c');
    within(ctx, body, () => stroke(ctx, [[-68, 2], [-65.4, 3], [-62.4, 4.4], [-59.6, 5.1]].map(fr), 'rgba(40,24,10,0.7)', 0.4));
  },
};

// ---------- トビトカゲの 2まいめ: 木に とまる ところ（まっすぐな みきの まんなかに あたまを 上に して はりつく。せなかがわから。あたまは 左を むく） ----------
// オスは のどの ふくろと まくを いっしょに ひろげて 見せる（図鑑の 文の 説明）ので、まくは 半分 たたんだ 細い 扇に して 左右の わきから 出し、
// とぶ ときと 同じ 動物だと わかる ように する。
// （v0.51.0 2ど目の 見なおし: まえは よこから 見て まくを ぴったり たたんだ。まくの しるしが 見えず アノールに、わきの オレンジの かたまりは
//  きずぐちや ろっ骨に 見え、みきの はしに いるので 木の「よこ」に ういて 見えた。せなかがわから みきの まんなかに 描き、
//  手足は 左右に 出す。せなか・あしの 形は 1まいめと 同じ 組み方）
const PERCH_RIBS = [
  [[-27, 3.2], [-21, 9.4], [-13, 13.8]],
  [[-23.6, 3.8], [-16.4, 11.6], [-7, 16.6]],
  [[-19.6, 4], [-12, 11.6], [-1.6, 17]],
  [[-15.6, 4], [-8, 10.4], [2.4, 15]],
  [[-11.8, 3.8], [-4.6, 8.4], [4, 11.6]],
  [[-8.4, 3.4], [-3, 6], [3.4, 7.8]],
];
const PERCH_BACK = [[2, 6.2], [-1, 5], [-4.6, 3.8]];
const PERCHED = (() => {
  // あたまは 左むきの よこがおを 決めて から、くびの つけね（neck）を 中心に 46度 上へ むける
  const neck = [-0.6, -36.4];
  const A = (46 * PI) / 180;
  const hd = ([x, y, ...c]) => [neck[0] + x * Math.cos(A) - y * Math.sin(A), neck[1] + x * Math.sin(A) + y * Math.cos(A), ...c];
  const head = [[-18, 0], [-17.8, -2.2], [-16, -3.8], [-13, -5.4], [-10, -7], [-6.4, -7], [-2.6, -5.6], [1.4, -4], [1.4, 4], [-2.6, 4.8], [-7, 4.4], [-11.6, 3.2], [-15.8, 1.8]].map(hd);
  const spine = [[-1, -37], [0.8, -31], [1, -24], [0.8, -15], [0.2, -6], [0, 1], [0.6, 8], [1.8, 17], [2.4, 27], [1.6, 37], [-1.4, 47], [-6, 55], [-11.6, 60], [-16, 62]];
  const spineW = [7.8, 8.8, 10.6, 11, 9.4, 6, 4.2, 3.7, 3.3, 2.9, 2.4, 1.8, 1.2, 0.4];
  const armL = [[-3.2, -26.6, 2], [-13, -21.6, 1.45], [-18.4, -13.4, 0.95]];
  const armR = [[4.4, -28.6, 2], [13.2, -31.4, 1.45], [16.2, -41, 0.95]];
  const legL = [[-2.4, -1.6, 2.7], [-13.4, 5, 1.7], [-16, 17.6, 1.05]];
  const legR = [[2.8, -1.6, 2.7], [14, 7.4, 1.7], [15, 20.4, 1.05]];
  // のどの ふくろ（とぶ ところと 同じ 組み方）。口の かどより うしろの のど〜くびから、みきの 上へ はり出す
  const flag = [[-4.6, 3.4], [-5.2, 8], [-6.4, 12.8], [-7.6, 17.4], [-7.8, 18.8, 1], [-6.2, 18], [-2.2, 14.2], [1.2, 10.4], [3, 7], [3.4, 3.6]].map(hd);
  const flagRoot = [[-5.4, 4.6], [-2.6, 5.2], [0.8, 6], [4.7, 7.1]].map(hd);
  return {
    hd, spine, armL, armR, legL, legR, flag, flagRoot,
    wingL: flyWing(PERCH_RIBS, PERCH_BACK, ([u, v]) => [0.4 - v, u]),
    wingR: flyWing(PERCH_RIBS, PERCH_BACK, ([u, v]) => [0.4 + v * 0.96, u + 0.8]),
    body: [
      { p: head, k: 1.4 },
      { p: flag, k: 1.4 },
      ...tailParts(spine, spineW, { n: 60, k0: 1.8, k1: 0.35 }),
      ...chain(armL, 1.3),
      ...chain(armR, 1.3),
      ...chain(legL, 1.7),
      ...chain(legR, 1.7),
    ],
  };
})();
const flyingLizardPerched = {
  box: [-28, -57, 29, 67],
  draw(ctx) {
    const { edge, skin } = FL_SKIN;
    const F = PERCHED;
    const H = F.hd;
    // みき（たての ひびと、うすい みどりの 苔・白っぽい しみ）
    // 上と 下の はしは どちらも 木の かわの ぎざぎざの 切れめ（まっすぐ 切ると いたに 見えた）。まんなかが さがる 弧に して まるい みきに 見せる
    const torn = (y0, sag, seed) => {
      const q = seeded(seed);
      const out = [];
      for (let x = -25.4; x <= 25.4; x += 1.7 + q() * 2.6) out.push([x, y0 + sag * (1 - (x / 26) ** 2) + (q() - 0.5) * 2.4, 1]);
      return out;
    };
    const tr = [...torn(-55.4, 2, 617), [26, -53, 1], [26, -40], [26.8, -20], [25.4, 0], [26.6, 22], [25.6, 44], [26.4, 60.6, 1], ...torn(61, 3.4, 618).reverse(), [-26, 60.4, 1], [-25, 44], [-26.4, 22], [-25.2, 0], [-26.2, -22], [-25, -40], [-26, -53.4, 1]];
    shape(ctx, tr, lgrad(ctx, -26, 0, 27, 0, ['#978e7e', '#bdb3a2', '#b9af9d', '#a59b89', '#7d7464']), '#4a4236', 0.5);
    within(ctx, tr, () => {
      const r = seeded(611);
      for (let k = 0; k < 60; k++) {
        const x = -25 + r() * 50;
        const y = -56 + r() * 104;
        const l = 5 + r() * 12;
        stroke(ctx, [[x, y], [x + (r() - 0.5) * 2, y + l * 0.5], [x + (r() - 0.5) * 2.4, y + l]], r() < 0.7 ? 'rgba(66,56,42,0.36)' : 'rgba(232,226,208,0.45)', 0.4 + r() * 0.5);
      }
      // みきを よこに まわる みじかい さけめ（まんなかが さがる 弧。まるい みきに 見せる）
      // （ながく 同じ 間で ならべると レンガに 見えたので、数を へらして 長さと 間を かえる）
      for (const [y, xa, xb] of [[-45, 10, 21], [-39, -24, -17], [-12, 17, 25], [9, -25, -14], [27, 9, 21], [38, -22, -8], [43, 13, 24], [52, -14, 4]]) {
        const at = (x) => [x, y + 6 * (1 - (x / 26) ** 2)];
        stroke(ctx, [at(xa), at((xa * 2 + xb) / 3), at((xa + xb * 2) / 3), at(xb)], 'rgba(66,56,42,0.3)', 0.5);
      }
      // みきの りょうはしの かげ（まるみ）
      ctx.fillStyle = lgrad(ctx, -26, 0, 27, 0, ['rgba(40,34,24,0.3)', 'rgba(40,34,24,0.05)', 'rgba(40,34,24,0)', 'rgba(40,34,24,0)', 'rgba(40,34,24,0.08)', 'rgba(40,34,24,0.3)']);
      ctx.fillRect(-28, -58, 57, 126);
      for (let k = 0; k < 9; k++) {
        const x = (k % 2 ? 1 : -1) * (17 + r() * 8);
        const y = -50 + r() * 110;
        const w = 1.6 + r() * 2.4;
        shape(ctx, ell(x, y, w, w * 1.3, 10).map(([a, b]) => [a + (r() - 0.5) * w * 0.6, b + (r() - 0.5) * w * 0.6]), k % 3 ? 'rgba(130,146,96,0.36)' : 'rgba(222,220,204,0.5)', null);
      }
      // みきに おちる かげ（右下へ すこし ずらす。はりついて いる ことを 見せる）
      stroke(ctx, F.spine.map(([x, y]) => [x + 2, y + 1.4]), 'rgba(40,32,20,0.2)', 5);
      for (const W of [F.wingL, F.wingR]) shape(ctx, W.out.map(([x, y]) => [x + 1.4, y + 1.8]), 'rgba(40,32,20,0.22)', null);
      for (const J of [F.armL, F.armR, F.legL, F.legR]) stroke(ctx, J.map(([x, y]) => [x + 1.3, y + 1.5]), 'rgba(40,32,20,0.2)', 3);
    });
    paintWing(ctx, F.wingL, false, 615);
    paintWing(ctx, F.wingR, true, 616);
    const toes = (b, list, w) => foot(ctx, b, list, w, FL_SKIN.leg, edge, { nail: 0.9, nailFill: '#2e2418', bend: 0.06 });
    toes(F.armL[2], [[62, 3.6], [90, 5], [116, 5.6], [144, 5], [176, 3.6]], 0.56);
    toes(F.armR[2], [[-10, 3.6], [-40, 5], [-68, 5.6], [-96, 5], [-126, 3.6]], 0.56);
    toes(F.legL[2], [[50, 4], [76, 6.2], [100, 7.4], [126, 6.4], [158, 4]], 0.6);
    toes(F.legR[2], [[130, 4], [104, 6.2], [80, 7.4], [54, 6.4], [22, 4]], 0.6);
    const body = memo('perched', () => bodyLine(F.body, { k: 1.8, step: 0.4 }));
    shape(ctx, body, lgrad(ctx, -9, 0, 9, 0, ['#b4966a', '#ab8d62', skin, '#8a6c48']), null);
    within(ctx, body, () => {
      const r = seeded(613);
      // せなかの まだら（まんなかの 両がわに ふぞろい。1まいめと 同じ）
      for (let y = -31; y < 0; y += 4 + r() * 2) {
        for (const q of [-1, 1]) shape(ctx, ell(0.8 + q * (2.2 + r() * 1.2), y + r() * 2.4, 0.9 + r() * 0.8, 1.2 + r() * 1.1, 8, r() * 3), 'rgba(62,42,24,0.6)', null);
      }
      const c = resample(F.spine.slice(6), 40);
      for (let i = 2; i < 37; i += 3 + Math.floor(r() * 2)) {
        const [x, y] = c[i];
        const [x2, y2] = c[i + 1];
        const l = Math.hypot(x2 - x, y2 - y) || 1;
        const nx = (-(y2 - y) / l) * 4;
        const ny = ((x2 - x) / l) * 4;
        stroke(ctx, [[x + nx, y + ny], [x - nx, y - ny]], 'rgba(62,42,24,0.36)', 1.5 + r());
      }
      for (const J of [F.armL, F.armR, F.legL, F.legR]) for (const k of [0, 1]) for (const t of [0.4, 0.85]) disc(ctx, J[k][0] + (J[k + 1][0] - J[k][0]) * t, J[k][1] + (J[k + 1][1] - J[k][1]) * t, 1, 'rgba(62,42,24,0.34)');
      stroke(ctx, F.spine.slice(0, 7).map(([x, y]) => [x - 0.6, y]), 'rgba(236,214,170,0.2)', 2.4);
      stroke(ctx, [[-13.4, -3], [-9, -1.4], [-4, -0.8], [0.6, -0.4]].map(H), 'rgba(50,30,14,0.45)', 0.9);
      stroke(ctx, [[-16.6, 1], [-12, 2.4], [-8, 3.2]].map(H), 'rgba(236,214,170,0.45)', 1.2);
    });
    pebbles(ctx, body, 614, { dens: 170, r: 0.34, light: 'rgba(255,240,206,0.2)', dark: 'rgba(40,24,10,0.2)' });
    volume(ctx, body, { dark: 0.16, wide: 1.6, light: 0.1 });
    within(ctx, body, () => throatFlag(ctx, F.flag, F.flagRoot, 612));
    shape(ctx, body, null, edge, 0.5);
    // あごの ふち（ふくろは その 下から 出る）・口（とじて まっすぐ）・はなの あな・目
    within(ctx, body, () => {
      stroke(ctx, [[-11.6, 3.2], [-7, 4.3], [-2.6, 5.2], [0.8, 6], [4.4, 7]].map(H), edge, 0.45);
      stroke(ctx, [[-17.8, 0.4], [-14, 0.7], [-10.4, 0.9], [-7.8, 0.2]].map(H), 'rgba(40,24,10,0.8)', 0.45);
    });
    disc(ctx, ...H([-16.4, -2]), 0.36, '#2a1a0c');
    const [ex, ey] = H([-9.4, -3]);
    disc(ctx, ex, ey, 2.1, '#b4966a', 'rgba(40,26,12,0.6)', 0.35);
    mEye(ctx, ex, ey, 1.5, { iris: '#7a4a1e', pupil: 'round', pr: 0.52, ring: 'rgba(20,12,6,0.9)' });
  },
};

export const SPECIES = {
  tuatara,
  crestedGecko,
  leafTailedGecko,
  pantherChameleon,
  flyingLizard,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中。null = その 絵では 見えない）
export const MARK_POINTS = {
  tuatara: [[-20.6, -12, 1], [-86.5, -14.5], [-24, 5], [33, 11.4]],
  crestedGecko: [[-33, -39.5, 1], [-5, -12, 1], [-37.6, -23.6], [21.4, 45.6]],
  leafTailedGecko: [[53, 4], [-53, -19.4], [-14, -8.6], [-32.6, 7.4]],
  pantherChameleon: [[12.4, -18], [26, -10.4], [-40, -22], [-58, -12.8]],
  flyingLizard: [[-26, -18], [-14, 26], [44, -7.4], [-52.6, 21.4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（印の 番号は 0から。1まいめと 同じ しるしは、その 絵でも 本当に 見える ところに だけ 置く）
leafTailedGecko.alt = { ...leafTailedGeckoHiding, marks: [[0, 21, 26], [1, -30.8, -17.2], [2, -1, -8.8]] };
flyingLizard.alt = { ...flyingLizardPerched, marks: [[1, -12.4, -4.4], [2, 2.2, 27], [3, -13, -29.4]] };
