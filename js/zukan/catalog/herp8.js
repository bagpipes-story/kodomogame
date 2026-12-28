// catalog/herp8.js — はちゅうるい・りょうせいるいの ずかん画（v0.34.0 で 足した 10種: トカゲ・ヤモリ 5・ヘビ 5）。きまりは catalog/herp.js の 先頭。
// 組み方は OKを もらって いる 近い 種類から（種類ごとの 見出しの コメントに もとの 絵を 書いた）:
//   トカゲ・ヤモリ ← herp2.js（ヒョウモントカゲモドキ・ニホンヤモリ・グリーンイグアナ・エボシカメレオン）と herp6.js（フトアゴヒゲトカゲ）。
//            blob の ひとつづきの りんかく、あしは 関節の 列、むこうがわの あしは 先に こい 色で 描く。
//   ヘビ   ← herp3.js（ニホンマムシ・ヤマカガシ）と herp6.js（シマヘビ・ブラックマンバ）。立体の つつ（snakeBody / drawBody）を ななめ上から 見る。
// 体の 比（あたま・どう・しっぽ・あしの 長さ）と すがたは 種類ごとに 決めなおした（色を かえた だけの 絵に しない）。
// ヘビは 5種とも ちがう すがたに した（同じ 型の 使いまわしは すぐ わかる ため）。口は とじて おだやかに。

import {
  PI, ell, shape, stroke, trace, disc, oval, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, snake,
} from '../draw.js';
import { groundShadow, claw, pebbles } from './dino.js';

// ---------- トカゲの 部品（herp2.js・herp6.js から うつした もの。あちらでは その ファイルだけの 部品なので ここに 同じ ものを おく） ----------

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

// まるい てんてん（ヒョウもよう）。だえんを すこし ゆがめるが、blotches より まるい。大きさ・間を そろえない
function spots(ctx, pts, n, [r0, r1], color, seed, where = null) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  within(ctx, pts, () => {
    ctx.fillStyle = color;
    let k = 0;
    let tries = 0;
    while (k < n && tries < n * 20) {
      tries++;
      const x = x0 + rnd() * (x1 - x0);
      const y = y0 + rnd() * (y1 - y0);
      if (where && !where(x, y)) continue;
      k++;
      const r = r0 + rnd() * rnd() * (r1 - r0) * 1.4;
      ctx.beginPath();
      ctx.ellipse(x, y, r * (0.9 + rnd() * 0.5), r * (0.7 + rnd() * 0.35), rnd() * PI, 0, PI * 2);
      ctx.fill();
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

// しっぽの こい おび（芯に そって よこぎる。はば・間・かたちを ふぞろいに。ところどころ 切れる・ふたまたに なる）。
// spine = しっぽの 芯、t0〜t1 = おびを おく はんい（芯の 長さの わりあい）、gap = [最小, 最大] の 間、w = [最小, 最大] の はば、half = 芯から 外への 長さ
function tailBands(ctx, spine, t0, t1, gap, w, half, color, seed, { broken = 0.25 } = {}) {
  const rnd = seeded(seed);
  const c = resample(spine, 60);
  const at = (t) => {
    const i = Math.min(58, Math.floor(t * 59));
    const f = t * 59 - i;
    const p = [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f];
    const dx = c[i + 1][0] - c[i][0];
    const dy = c[i + 1][1] - c[i][1];
    const l = Math.hypot(dx, dy) || 1;
    return [p, dx / l, dy / l];
  };
  let L = 0;
  for (let i = 1; i < 60; i++) L += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
  let t = t0 + (rnd() * gap[0]) / L;
  while (t < t1) {
    const bw = (w[0] + rnd() * (w[1] - w[0])) / L;
    const [p, tx, ty] = at(t);
    const [q, ux, uy] = at(Math.min(1, t + bw));
    const nx = -ty;
    const ny = tx;
    const mx = -uy;
    const my = ux;
    const h = half * (1.6 - t * 0.8);
    // 上の はし → 下の はしへ、ふちを ぎざぎざに（まんなかで すこし ずれる）
    const j = () => (rnd() - 0.5) * 1.2;
    const top = [p[0] - nx * h + tx * j(), p[1] - ny * h + ty * j()];
    const midA = [p[0] + tx * j(), p[1] + ty * j()];
    const bot = [p[0] + nx * h, p[1] + ny * h];
    const bot2 = [q[0] + mx * h, q[1] + my * h];
    const midB = [q[0] + ux * j(), q[1] + uy * j()];
    const top2 = [q[0] - mx * h + ux * j(), q[1] - my * h + uy * j()];
    if (rnd() < broken) {
      // 切れた おび（上 半分 だけ。下は 小さな まだらに）
      shape(ctx, [top, midA, midB, top2], color, null);
      shape(ctx, ell((bot[0] + bot2[0]) / 2, (bot[1] + bot2[1]) / 2 - ny * h * 0.3, (q[0] - p[0]) * 0.4 + 0.6, h * 0.3, 8), color, null);
    } else shape(ctx, [top, midA, bot, bot2, midB, top2], color, null);
    t += bw + (gap[0] + rnd() * (gap[1] - gap[0])) / L;
  }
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
function spiky(pts, sel, { gap = 2.4, h = 2, tilt = [0, 0], base = 0.42, seed = 1, jit = 0.35, step = 0.35, gapJit = 0.5 } = {}) {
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
    if (on(p) && on(q)) {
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
    while (out.length && on(out[out.length - 1]) && Math.hypot(out[out.length - 1][0] - p[0], out[out.length - 1][1] - p[1]) < bw) out.pop();
    const [tlx, tly] = typeof tilt === 'function' ? tilt(p[0], p[1]) : tilt;
    const tip = [p[0] + nx * hh + tlx * hh, p[1] + ny * hh + tly * hh, 1];
    out.push([p[0] - tx * bw, p[1] - ty * bw, 1], tip, [p[0] + tx * bw, p[1] + ty * bw, 1]);
    tips.push([[p[0], p[1]], tip, bw]);
    while (i + 1 < m && on(D[i + 1]) && Math.hypot(D[i + 1][0] - p[0], D[i + 1][1] - p[1]) < bw) i++;
    acc = 0;
    next = gap * (1 - gapJit / 2 + r() * gapJit);
  }
  return { pts: out, tips };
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

// りんかくに 小さな でこぼこ（ごつごつした うろこ）を 入れる。pts = blob の りんかく、sel(x, y) = でこぼこを 出す ところ。
// こぶの 間・はば・高さは 1つずつ かえる（そろった こぶは ぬいめや くさりに 見える）。こぶは 外へ まるく ふくらむ（spiky の とげより ひくく まるい）。
// こまかい つぶを 中に 描く だけでは カードの 大きさで きえて、りんかくが つるんと 見えた ため
function bumpy(pts, sel, { gap = [1.3, 2.8], w = [0.6, 1.3], h = [0.25, 0.75], seed = 1, step = 0.3 } = {}) {
  const n = pts.length;
  let a2 = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    a2 += p[0] * q[1] - q[0] * p[1];
  }
  const sg = a2 > 0 ? 1 : -1;
  const on = (p) => sel(p[0], p[1]);
  const D = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    D.push(p);
    if (on(p) && on(q)) {
      const m = Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / step);
      for (let j = 1; j < m; j++) D.push([p[0] + ((q[0] - p[0]) * j) / m, p[1] + ((q[1] - p[1]) * j) / m]);
    }
  }
  const m = D.length;
  const s = [0];
  for (let i = 1; i < m; i++) s.push(s[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]));
  const r = seeded(seed);
  const pick = ([a, b]) => a + r() * (b - a);
  // こぶの 中心（りんかくに そった 長さ）を えらんだ ところに だけ ならべる
  const bumps = [];
  let next = pick(gap) * 0.5;
  let last = -1e9;
  for (let i = 0; i < m; i++) {
    if (!on(D[i])) continue;
    if (s[i] - last < next) continue;
    bumps.push([s[i], pick(w), pick(h)]);
    last = s[i];
    next = pick(gap);
  }
  const out = [];
  let b0 = 0;
  for (let i = 0; i < m; i++) {
    const p = D[i];
    if (!on(p)) {
      out.push(p);
      continue;
    }
    let d = 0;
    while (b0 < bumps.length && bumps[b0][0] + 2 < s[i]) b0++;
    for (let k = b0; k < bumps.length && bumps[k][0] - 2 < s[i]; k++) {
      const [c, bw, bh] = bumps[k];
      const f = (s[i] - c) / bw;
      if (f > -1 && f < 1) d = Math.max(d, bh * Math.sqrt(1 - f * f));
    }
    if (d === 0) {
      out.push(p);
      continue;
    }
    const a = D[Math.max(0, i - 2)];
    const b = D[Math.min(m - 1, i + 2)];
    const tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / tl;
    const ty = (b[1] - a[1]) / tl;
    out.push([p[0] + (sg > 0 ? ty : -ty) * d, p[1] + (sg > 0 ? -tx : tx) * d]);
  }
  return out;
}

// りんかく（点の 輪）と たての 線 x の 交わる 点のうち、いちばん 上（pick = -1）／下（pick = 1）の y。
// せなかの すじ・おなかの 色を りんかくに そって おく ため（せなかの 線を べつに 手で ならべると、りんかくと ずれて すじが 外へ うく）
function edgeY(pts, x, pick = -1) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    if ((ax - x) * (bx - x) > 0 || ax === bx) continue;
    const y = ay + ((by - ay) * (x - ax)) / (bx - ax);
    if (best === null || (pick < 0 ? y < best : y > best)) best = y;
  }
  return best ?? 0;
}

// しっぽの わ（しっぽを ぐるりと まく おび）。list = [[芯の どこ（0〜1）, はば], …]。ふちは すこし ゆがめ、上と 下で ずらす
// （まっすぐ そろった 四角を ならべると バーコードや シールに 見える）
function tailRings(ctx, spine, list, half, color, seed) {
  const rnd = seeded(seed);
  const c = resample(spine, 60);
  let L = 0;
  for (let i = 1; i < 60; i++) L += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
  const at = (t) => {
    const x = Math.max(0, Math.min(0.999, t)) * 59;
    const i = Math.floor(x);
    const f = x - i;
    const dx = c[i + 1][0] - c[i][0];
    const dy = c[i + 1][1] - c[i][1];
    const l = Math.hypot(dx, dy) || 1;
    return [[c[i][0] + dx * f, c[i][1] + dy * f], dx / l, dy / l];
  };
  for (const [t, w] of list) {
    const [p, tx, ty] = at(t);
    const [q, ux, uy] = at(t + w / L);
    // ふちの 点は 上の はし → 下の はしへ 5つ。1つずつ 芯の むきに ずらし、わ ぜんたいも すこし かたむける
    const lean = (rnd() - 0.5) * w * 0.8;
    const side = (c, ex, ey, sg) => [-1, -0.5, 0, 0.5, 1].map((v) => {
      const d = lean * v + (rnd() - 0.5) * w * 0.45;
      return [c[0] + ex * d + ey * half * v * sg, c[1] + ey * d - ex * half * v * sg];
    });
    const a = side(p, tx, ty, -1);
    const b = side(q, ux, uy, 1);
    shape(ctx, [...a, ...b], color, null);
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

// とげを 入れた りんかく・ヘビの つつ（形は きまって いるので 1回だけ 作る。herp6.js の spikeMemo と 同じ）
const spikeStore = new Map();
function spikeMemo(key, make) {
  if (!spikeStore.has(key)) spikeStore.set(key, make());
  return spikeStore.get(key);
}

// ---------- ヘビの 部品（herp6.js から うつした もの。もとは herp3.js。あちらでは ファイルの 中だけの 部品なので、そのまま ここに うつした） ----------
// 立体の つつ（snakeBody）: あたまから しっぽまで だえんの 輪切りを ならべ、ななめ上から 見た 形に うつす。drawBody で ぬり、
// front の 区間だけ べつの 紙に 描いて 上に かさねる（からだが 自分の 前を とおる ところ）。もようは つつの 表面の 場所で 決める。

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
// tangle = りんかくの 小さな 輪を けす ときに さがす はんい（点の 数。herp6.js で 足した。エメラルドツリーボアでは えだを こえる ところが
// 上から 見て 自分の 上に おりかえすので、はんいが ひろいと むこうがわへ おりる ところの りんかくまで けして しまった）
function snakeBody({ ctrl, n = 160, wTab, hTab, pitch = 0.72, yaw = 0.1, roll = null, noseCap = 0.8, tipCap = 1.4, upright = 0, tangle = 30 }) {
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
  const upper = untangle(th1.map((th, i) => S(i, th)), tangle);
  const lower = untangle(th1.map((th, i) => S(i, th + PI)), tangle);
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
// net = せなかの うろこの あみめ、keel = うろこの すじ（つやの ない うろこ）、gloss = せなかの つや（つるつるの うろこ）。
// between = おくの からだと 手前の からだの あいだに 描く もの（herp6.js で 足した。エメラルドツリーボアの えだ: とぐろの むこうがわ → えだ → 手前がわ）。
// fullMain = さきに からだ ぜんぶを 1つの りんかくで ぬる（herp6.js で 足した。front の 区間を のぞいて ぬると、まきの 下の おれかえりで
// どちらにも ぬられない すきまが できた）。
// over(c, a, b) = うろこの あみめの あとに 描く もよう（herp6.js で 足した。エメラルドツリーボアの 白い もようの 上に あみめが のると、
// 白が はいいろの ガーゼの ように 見えたので、白い もようは あみめの 上に 描く。まるみの かげは その 上に かかる）
function drawBody(ctx, M, {
  front = [], base, edge, edgeW = 0.6, belly = null, bellyW = 0.95, scute = 'rgba(80,70,50,0.45)',
  paint = null, net = 'rgba(30,24,14,0.3)', netW = 0.3, netPitch = 0.34, keel = null, gloss = 0.2, dark = 0.3, headEnd = 0, between = null, fullMain = false, over = null, cutTrim = 0,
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
      if (over) over(c, a, b);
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
    // ふち（切った はしには 線を ひかない）。cutTrim = 切った はしの 手前 何点で 線を とめるか（herp6.js で 足した。
    // オオアナコンダの おりかえしで、切った はしの すぐ 手前の りんかくが 下へ まがって 小さな かぎの 線に 見えた）
    const ta = a > 0 ? cutTrim : 0;
    const tb = b < N - 1 ? cutTrim : 0;
    const up = M.upper.slice(a + ta, b + 1 - tb);
    const lo = M.lower.slice(a + ta, b + 1 - tb);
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
  if (fullMain) main.splice(0, main.length, [0, N - 1]);
  for (const [a, b] of main) renderPiece(ctx, a, b);
  if (between) between(ctx);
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

// はなさきの 下の かげの まるい はし（groundShade の extra に わたす。v0.34.0 見なおし3 で 足した）。
// あたまを もちあげた ヘビでは かげの 帯が はなさきの 下で まっすぐ 切れて、四角い はしが 見えた
function noseShade(M, { dx = 2.4, dz = 0.6, r = null } = {}) {
  const [x, y] = M.proj([M.C[0][0] + dx, 0, M.C[0][2] + dz]);
  // 半径は かげの 帯の はばと 同じ（じめんの 上の 円が 帯の はしの 角を とおる。小さいと 角が はみだして 見えた）
  const rr = r ?? M.W[0] * 1.02 + 0.5;
  const sy = Math.abs(M.proj([0, 0, 1])[1] - M.proj([0, 0, 0])[1]) || 0.8;
  return ell(x, y, rr, rr * sy, 14);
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

// ちいさな ふたまたの した（v0.34.0 見なおし3 で 足した）。口は とじた まま、はなさきの 下の 口の きれこみから 出す。
// 名前を かくした 絵の テストで ヘビが ミミズ・ウナギ・ひもに 見えた ときの、子どもにも わかる「ヘビ」の しるし。
// からだより 先に 描いて、ねもとを はなさきの 下に かくす（口から 出て いる ように 見える）。
// th = 口の 線の よこの 角度、len = したの 長さ、fork = 先の 2本の 長さ、droop = 先を 下へ さげる 量
function snakeTongue(ctx, M, { th = PI / 2 + 0.4, len = 4.2, fork = 1.5, droop = 0.18, color = '#8a1a26', w = 0.42 } = {}) {
  const sg = M.side(2);
  const a = M.Sf(0, sg * th, false);
  const b = M.Sf(5, sg * th, false);
  let dx = a[0] - b[0];
  let dy = a[1] - b[1];
  const l = Math.hypot(dx, dy) || 1;
  dx /= l;
  dy /= l;
  // 画面で 下がわの むき（したは すこし 下へ たれる）
  let nx = -dy;
  let ny = dx;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const P = (f, k = 0) => [a[0] + dx * len * f + nx * (droop * len * f * f + k), a[1] + dy * len * f + ny * (droop * len * f * f + k)];
  const end = P(1);
  stroke(ctx, [P(-0.15), P(0.35), P(0.7), end], color, w);
  // 先の 2本: しゃく の むきから 上下へ すこし ひらく（先は ほそく）
  const ex = end[0] - P(0.9)[0];
  const ey = end[1] - P(0.9)[1];
  const el = Math.hypot(ex, ey) || 1;
  for (const s of [-1, 1]) {
    const ang = Math.atan2(ey, ex) + s * 0.42;
    const tip = [end[0] + Math.cos(ang) * fork, end[1] + Math.sin(ang) * fork];
    const mid = [end[0] + (Math.cos(ang) * fork) / 2 + (ex / el) * 0.2, end[1] + (Math.sin(ang) * fork) / 2 + (ey / el) * 0.2];
    stroke(ctx, [end, mid, tip], color, w * 0.7);
  }
}

// からだに そった たての すじ（herp6.js の lineStripe と 同じ。芯の i0〜i1、まわりの 角度 th0 を まんなかに はば ±hw）。見えない ところで 切る。
// taper(i) = はばの わりあい（しっぽで ほそく きえる）
function lineStripe(c, M, a, b, th0, hw, color, { i0 = 0, i1 = M.N - 1, taper = () => 1 } = {}) {
  const polys = [];
  let top = [];
  let bot = [];
  const flush = () => {
    if (top.length > 1) polys.push([...top, ...bot.reverse()]);
    top = [];
    bot = [];
  };
  for (let i = Math.max(a, i0); i <= Math.min(b, i1); i++) {
    const w = hw * taper(i);
    const [t0, t1] = M.visSpan(i, th0 - w, th0 + w, 0.03);
    if (w < 0.01 || t1 - t0 < 0.02) {
      flush();
      continue;
    }
    top.push(M.S(i, t0));
    bot.push(M.S(i, t1));
  }
  flush();
  fillAll(c, polys, color);
}

// ========== ここから 種類ごとの 絵 ==========

// ---------- クロイワトカゲモドキ（おとな。真横・左むき・ほそながい あしで からだを たかく もちあげて あるく） ----------
// もとの 絵: ヒョウモントカゲモドキ（herp2.js の LEO。まぶたの ある 目・つめの ある ほそい ゆび・あしを のばした すがた）。
// 資料の 数字: 全長 15〜18cm、しっぽは あたまから おしりまでより すこし みじかい。あたまは はばの ある さんかくで、ほそい くびより はっきり 大きい。
// ヒョウモントカゲモドキとの ちがい（体つきから かえる）:
//  - からだは ほそく、ほそながい あしで じめんから 高く もちあげる（ほとんど つまさき だち。あしの 長さは どうの ふかさの 2ばい）
//  - しっぽは ほそく 先へ とがる（えいようを ためた ふとい ニンジン形では ない）
//  - 色は こげちゃ〜くろっぽい ちゃいろ。せなかの まんなかに うすい ピンクの すじ（くびの うしろ → せなかの 前 はんぶん。こしの 手前で きえる）、
//    小さな うすい 点。よこの おびは ない（ふるい 図鑑の おびの ある 写真は いまは 別の 種類）。しっぽは くろと しろの わ（しろは 4本。はば ふぞろい）
//  - 目は 大きく、まぶたの ふちが もりあがって 見える。こうさいは あたたかい ちゃいろ（あざやかな あかに しない）
const KUROIWA = (() => {
  const G = 27;
  // あしは ほそく ながい。まえあしは かた（x = -56）から ひじが うしろへ、うしろあしは こし（x = -4）から ひざが 前へ まがる。
  // ひじ・ひざを からだの 線の 外（下）に 出して、あしが ながい ことを 見せる
  const nearF = [[-56, 2, 2.9], [-47.6, 14.4, 1.8], [-54.6, 24.2, 1.3]];
  const nearH = [[-5, 2.6, 3.6], [-16.6, 14.6, 2.1], [-8.4, 24.6, 1.4]];
  const farF = [[-50.6, 0.4, 2.5], [-41.4, 12.4, 1.6], [-46.4, 23, 1.2]];
  const farH = [[1, 1, 3.2], [-8.4, 12.8, 1.9], [-0.8, 23.4, 1.3]];
  // しっぽ（こしから うしろ下へ。先は じめんの すこし 上で ほそく とがる）
  const tail = [[-6, 0.4], [8, 2.6], [22, 6], [36, 10], [50, 14.2], [62, 17.6], [72, 20], [78, 21.2]];
  const tailW = [9.4, 8.6, 7.6, 6.4, 5.2, 4, 2.9, 1.8, 0.8, 0.3];
  return {
    G, nearF, nearH, farF, farH, tail, tailW,
    body: [
      { e: [-77, -7, 12.6, 7.8, -0.1] }, // あたま（はばの ある さんかく。うしろの ほおが はる。目が 上に はみ出ない ふかさ）
      { e: [-88.6, -4.8, 5.4, 4.2, 0.08], k: 4 }, // はなさき
      { e: [-74, -2.2, 10, 4.6, -0.06], k: 4 }, // あご・ほお
      { c: [-65, -4.6, 4.8, -54, -2.6, 5.6], k: 3 }, // くび（あたまより ずっと ほそい）
      // かた（くびの まるい はしと どうの あいだを うめる。ないと せなかの 線に V の 角と こぶが 出た）
      { c: [-56, -2.6, 5.5, -38, -1.2, 5.7], k: 4 },
      { e: [-30, -0.8, 27, 6, 0.03] }, // どう（ほそい）
      ...tailParts([[-9, -0.2], ...tail], [9.8, ...tailW], { n: 26, k0: 3, k1: 0.5 }),
      ...chain(nearF, 1.8),
      ...chain(nearH, 2),
    ],
    trunk: ell(-30, -0.8, 27, 6, 24, 0.03),
    far: [...chain(farF, 1.6), ...chain(farH, 1.8)],
  };
})();
const kuroiwaGecko = {
  group: 'eyelidGecko', level: 3, similar: ['leopardGecko', 'japaneseGecko'],
  box: [-95, -16, 77, 31],
  draw(ctx) {
    const edge = '#1c120e';
    const skin = '#3e2c24';
    const farC = '#2a1d18';
    const K = KUROIWA;
    groundShadow(ctx, -66, 66, K.G + 0.4);
    // むこうがわの ゆびと あし（こい 色。ほそい ゆびに 小さな つめ。きゅうばんは ない）
    const toeOpt = { nail: 1.1, nailFill: '#6a5a4c', bend: 0.08 };
    foot(ctx, [K.farF[2][0], K.farF[2][1]], [[104, 3.4], [128, 4.4], [152, 4.8], [176, 4.4], [200, 3.2]], 0.7, farC, edge, toeOpt);
    foot(ctx, [K.farH[2][0], K.farH[2][1]], [[30, 3.6], [54, 4.8], [78, 5.4], [102, 5], [128, 3.6]], 0.75, farC, edge, toeOpt);
    farFill(ctx, K.far, farC, edge, 1.6, 0.5);
    // てまえの ゆび（ほそく ながい。手くび・足くびを 高く して、ゆびの 先だけで じめんに 立つ）
    foot(ctx, [K.nearF[2][0], K.nearF[2][1]], [[96, 3.6], [120, 4.8], [146, 5.2], [172, 4.8], [198, 3.4]], 0.8, skin, edge, toeOpt);
    foot(ctx, [K.nearH[2][0], K.nearH[2][1]], [[24, 3.8], [48, 5.2], [72, 6], [98, 5.4], [124, 3.8]], 0.85, skin, edge, toeOpt);
    const body = spikeMemo('kuroiwa', () => bodyLine(K.body, { k: 3.2, step: 0.5 }));
    shape(ctx, body, vgrad(ctx, -14, 26, ['#2e201a', skin, '#46342a', '#5a463a']), null);
    within(ctx, body, () => {
      // おなかの うすい 色（どうと のどの 下の ふち。あしの つけねに 線が 出ない ように 下で 0 に もどす）
      within(ctx, K.trunk, () => {
        ctx.fillStyle = vgrad(ctx, 3.6, 6, ['rgba(200,180,166,0)', 'rgba(200,180,166,0.45)']);
        ctx.fillRect(-58, 3.6, 56, 3);
      });
      // しっぽの 地は くろ（しろい わの あいだ）。つけねは からだの こげちゃから なめらかに
      ctx.fillStyle = lgrad(ctx, -2, 0, 12, 0, ['rgba(22,14,12,0)', 'rgba(22,14,12,0.92)']);
      ctx.fillRect(-2, -8, 84, 34);
      // しっぽの しろい わ（4本。はばも 間も ふぞろい。先の ほうは ほそく）
      tailRings(ctx, K.tail, [[0.17, 5.6], [0.38, 4.4], [0.6, 4.8], [0.8, 3.2]], 6, '#efe8de', 211);
      // 小さな うすい 点（あたま・せなか・あし。大きさ ふぞろい）
      spots(ctx, body, 70, [0.3, 0.7], 'rgba(222,196,176,0.55)', 212, (x) => x < -4);
      // せなかの まんなかの ピンクの すじ（くびの うしろ → せなかの 前 はんぶん。こしへ むかって ゆっくり ほそく うすく きえる）。
      // 真横から 見るので、せなかの りんかくに そった 面に する（ほそい 線だと 小さな 絵で 見えない）。
      // 色は あたたかい ピンク〜だいだい。ふちは ゆるい なみ だけに する（ぎざぎざの ふちと くっきり した おわりは、
      // くろい からだの 上で 皮が むけた きず の ように 見えた）
      const top = [];
      const bot = [];
      for (let x = -67; x <= -2; x += 1.5) {
        const y = edgeY(body, x, -1);
        const f = x < -60 ? (x + 67) / 7 : x > -32 ? Math.max(0, (-2 - x) / 30) : 1;
        const wave = Math.sin(x * 0.36 + 0.6) * 0.32 + Math.sin(x * 0.15 + 2) * 0.26;
        top.push([x, y - 1]);
        bot.push([x, y + (3.6 + wave) * f ** 0.6]);
      }
      const stripe = [...top, ...bot.slice().reverse()];
      // うしろ はんぶんで すこしずつ すける（こしの 手前で とけて きえる）
      const fade = (a) => lgrad(ctx, -34, 0, -4, 0, [`rgba(238,152,120,${a})`, `rgba(238,152,120,${a * 0.55})`, 'rgba(238,152,120,0)']);
      shape(ctx, stripe, fade(0.95), null);
      within(ctx, stripe, () => {
        // すじの 上の ほうを すこし あかるく（せなかの まるみ）
        ctx.fillStyle = 'rgba(255,214,186,0.22)';
        ctx.fillRect(-68, -12, 66, 2.6);
        // すじの 中の 小さな くろっぽい 点（すくなく、大きさ ふぞろい）
        const rs = seeded(213);
        for (let i = 0; i < 6; i++) {
          const x = -62 + rs() * 36;
          const y = edgeY(body, x, -1) + 0.4 + rs() * 2.6;
          disc(ctx, x, y, 0.22 + rs() * 0.3, 'rgba(70,34,26,0.5)');
        }
      });
      // すじの まわりの すこし こい ふち（ピンクが うき出る。すじと いっしょに うすく なる）
      stroke(ctx, bot.filter(([x]) => x > -64 && x < -10).map(([x, y]) => [x, y + 0.7]), lgrad(ctx, -34, 0, -10, 0, ['rgba(20,12,10,0.32)', 'rgba(20,12,10,0)']), 0.8);
    });
    // はだの こまかい つぶと 小さな いぼ（つやの ない はだ）
    pebbles(ctx, body, 214, { dens: 120, r: 0.4, light: 'rgba(255,236,220,0.12)', dark: 'rgba(10,6,4,0.2)' });
    within(ctx, body, () => {
      const rnd = seeded(215);
      for (let i = 0; i < 22; i++) {
        const x = -62 + rnd() * 58;
        const y = edgeY(body, x, -1) + 4.4 + rnd() * 5;
        disc(ctx, x + 0.15, y + 0.2, 0.5, 'rgba(10,6,4,0.25)');
        disc(ctx, x - 0.1, y - 0.1, 0.34, 'rgba(120,96,84,0.5)');
      }
    });
    volume(ctx, body, { dark: 0.14, wide: 2.2, light: 0.12 });
    shape(ctx, body, null, edge, 0.5);
    // 口（とじて まっすぐ）・はなの あな・耳の あな
    within(ctx, body, () => stroke(ctx, [[-93.6, -2.6], [-88, -1], [-80, -0.2], [-72, 0], [-68, 0]], 'rgba(10,6,4,0.8)', 0.5));
    disc(ctx, -91.4, -6.4, 0.55, '#120a08');
    shape(ctx, ell(-65.4, -5.4, 0.9, 1.3, 10, 0.2), 'rgba(12,8,6,0.85)', null);
    // 大きな 目と もりあがった まぶたの ふち（ヤモリとの ちがい）。まぶたの ふちは 小さな うろこの わ（すこし あかるい）
    const ex = -79;
    const ey = -8.2;
    shape(ctx, ell(ex, ey, 5, 4.5, 22, -0.06), '#6a5244', 'rgba(16,10,8,0.8)', 0.45);
    within(ctx, ell(ex, ey, 5, 4.5, 22, -0.06), () => {
      const rnd = seeded(216);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * PI * 2;
        disc(ctx, ex + Math.cos(a) * 4.4, ey + Math.sin(a) * 3.9, 0.55 + rnd() * 0.2, 'rgba(206,176,156,0.75)');
      }
    });
    mEye(ctx, ex, ey + 0.2, 3.3, { iris: '#a8582a', pupil: 'slit', pr: 0.4, ring: 'rgba(20,10,6,0.9)' });
    // 上の まぶた（目の 上を すこし おおう）と 下の まぶたの ふち
    shape(ctx, [[ex - 4.1, ey - 0.4], [ex - 2.4, ey - 2.7], [ex, ey - 3.4], [ex + 2.6, ey - 2.7], [ex + 4.1, ey - 0.6], [ex + 2.6, ey - 4.3], [ex, ey - 5], [ex - 2.6, ey - 4.3]], '#7a5e4e', 'rgba(16,10,8,0.75)', 0.4);
    stroke(ctx, [[ex - 3.6, ey + 1.8], [ex - 1.6, ey + 3.5], [ex + 1.8, ey + 3.5], [ex + 3.6, ey + 1.8]], 'rgba(206,176,156,0.7)', 0.5);
  },
};

// ---------- トッケイヤモリ（おとな。真横・左むき・じめん（かべ）に はりつく すがたを よこに して 描く。あたまを すこし もちあげる） ----------
// もとの 絵: ニホンヤモリ（herp2.js の GECKO。へら形の ゆび・まぶたの ない 目）。
// 資料の 数字: 全長 25〜35cm（ヤモリの なかまで とても 大きい）。しっぽは あたまから おしりまでより すこし みじかい。
// ニホンヤモリとの ちがい（体つきから かえる。かげ絵 だけでも 見分けられる ように）:
//  - あたまが とても 大きく おもい（あたまから おしりまでの 4わり ちかく。あごの きんにくで ほお・あごが はり、あたまの ふかさは どうと 同じ くらい）。
//    くびは 太く みじかい。あたまを すこし（8度 ほど）もちあげる（ニホンヤモリの ひらたい あたまとの ちがいが かげで わかる）
//  - どうも しっぽの つけねも 太い。しっぽは じめんへ おりて 先が すこし うく
//  - あしは 太く 力づよい。ひじ・ひざを からだの 下に 見せ、足は じめんに ひらいて おく
//    （まえは ゆびを 絵の 面に 扇に ひろげて おなかに つけて いて、ひじも ひざも なく、灰色の 花や ぶどうの ふさに 見えた）
//  - 目は とても 大きく まぶたが ない（とうめいな まく）。ひとみは たてに ほそい
//  - 色は あおっぽい はいいろに オレンジ〜あかさびいろの てんてんが たくさん（大きさ・間を そろえない）と 小さな あおじろい 点。
//    しっぽは しろっぽい わと こい はいいろの わが こうごに ならぶ
// 口は とじる（よく 知られた 口を 大きく あけて おどかす すがたには しない）
const TOKAY = (() => {
  const G = 19.6;
  // あたまは くびの つけね（-54, 0）を 中心に 8度 もちあげる。形は まっすぐの 向きで 決めて から まわす
  const pivot = [-54, 0];
  const lift = 0.14;
  const up = ([x, y]) => {
    const dx = x - pivot[0];
    const dy = y - pivot[1];
    return [pivot[0] + dx * Math.cos(lift) - dy * Math.sin(lift), pivot[1] + dx * Math.sin(lift) + dy * Math.cos(lift)];
  };
  // まえあしは かた → ひじ（うしろ下へ）→ 手くび（前下へ）、うしろあしは こし → ひざ（前下へ）→ 足くび（うしろ下へ）
  // （あしの 関節を 太く して とけあう はばも 大きく すると、ひじの 内がわが うまって 太い 切りかぶに 見えた。関節は ほそめに、とけあいは 小さく）
  const nearF = [[-54, 4.4, 3.8], [-44, 14.6, 2.7], [-53.4, 18.4, 1.9]];
  const nearH = [[-2, 5, 4.8], [-16.4, 14.6, 3], [-6, 18.6, 2]];
  // （むこうの まえあしの 手くびと 足は 手前の まえうでの うしろに かくす。下の ふちから すこし だけ のぞくと、まえうでに ついた きずに 見えた）
  const farF = [[-48, 2.4, 3.2], [-37.6, 12.4, 2.3], [-45.6, 15.4, 1.6]];
  const farH = [[5, 3.6, 4.2], [-6.4, 12.2, 2.6], [3.4, 16.6, 1.8]];
  // しっぽ（こしから うしろへ じめんまで おりて、先は すこし うく。先へ ほそく とがる）
  const tail = [[-4, 3], [10, 5.6], [26, 9], [42, 12], [58, 14.2], [72, 15.4], [84, 15.6], [93, 14.8]];
  const tailW = [14, 12.8, 11.2, 9.6, 8, 6.4, 4.8, 3.3, 1.9, 0.4];
  // あたま（まっすぐの 向き）: はなさきは まるく 太い。目の 上が いちばん 高く、うしろの あごが ふかく はる
  const head = [
    [-98, 0.4], [-97, -3.6], [-94, -7], [-89, -9.8], [-83, -12], [-77, -13.2], [-71, -13], [-65, -11.6], [-59, -10], [-54, -9],
    [-54, 7], [-60, 9.4], [-66, 10.6], [-72, 10.4], [-78, 9.4], [-84, 7.8], [-90, 6], [-95, 3.8],
  ].map(up);
  const cheek = up([-67, 4.4]);
  const brow = up([-79, -7]);
  return {
    G, nearF, nearH, farF, farH, tail, tailW, up,
    body: [
      { p: head, k: 2.4 }, // あたま（大きく ふかい）
      { e: [...cheek, 9.6, 6.8, lift], k: 3 }, // ほお・あごの きんにく（うしろで まるく はる）
      { e: [...brow, 6.4, 6, 0], k: 2 }, // 目の まわりの ふくらみ（大きな 目が すこし もりあがる）
      { c: [-60, -2, 9.8, -48, -0.6, 10.8], k: 5 }, // くび（太く みじかい）
      { e: [-24, 0.4, 31, 11, 0.05] }, // どう（ずんぐり。前を すこし 高く）
      ...tailParts([[-8, 2.2], ...tail], [14.6, ...tailW], { n: 26, k0: 4, k1: 0.5 }),
      // （ひじの 内がわの かどが するどすぎると、線の はしが かぎの ように はねて 見えた。とけあいを すこしだけ 大きく）
      ...chain(nearF, 1.9),
      ...chain(nearH, 1.6),
    ],
    trunk: ell(-24, 0.4, 31, 11, 24, 0.05),
    // （むこうの うしろあしの ひざの 内がわの かどが どうの ふちの すぐ下に のぞき、線の はしが かぎの ように はねて 見えた。
    //  ひざの 内がわを まるく とけあわせて、どうの ふちから すねへ なめらかに つなぐ）
    far: [...chain(farF, 1.3), ...chain(farH, 3)],
  };
})();
const tokayGecko = {
  group: 'gecko', level: 3, similar: ['japaneseGecko', 'leopardGecko', 'crestedGecko', 'leafTailedGecko', 'giantDayGecko'],
  box: [-99, -18, 94, 24],
  draw(ctx) {
    const edge = '#2a3038';
    const skin = '#8494a6';
    const farC = '#5e6a7a';
    const T = TOKAY;
    groundShadow(ctx, -72, 60, T.G);
    // むこうがわの 足（じめんに ひらく。こい 色。前へ・むこうへ のびる ゆびは からだの うしろに かくれる）
    const ft = (J) => [J[2][0], J[2][1] + 0.6];
    // むこうの まえあしの 足は 手前の まえうでの うしろに すっかり かくれるので 描かない
    // （描くと ゆびの 先が 手前の まえうでの 上や 下に すこし だけ のぞいて、ひじの 内がわに かぎの ような きずに 見えた）
    geckoFoot(ctx, ft(T.farH), [[300, 5.4], [326, 6.8], [352, 7.2], [18, 6.6]], 1, farC, edge, 2.8, 0.5);
    farFill(ctx, T.far, farC, edge, 1.4, 0.5);
    // てまえの 足（じめんに ひらいて おく。まえあしの ゆびは 前と 手前へ、うしろあしの ゆびは うしろと 手前へ。先の へらが ひろい）
    // （見なおし2: しるし 3「先が ひろがった ゆび」を 詳細ページで 読める ように、てまえの 足は 2わり 大きく）
    geckoFoot(ctx, ft(T.nearF), [[198, 6.5], [168, 8.9], [139, 9.6], [111, 8.9], [84, 6.7]], 1.3, skin, edge, 3.4, 0.5);
    geckoFoot(ctx, ft(T.nearH), [[130, 7.2], [98, 9.6], [66, 10.6], [36, 10.1], [8, 7.9]], 1.35, skin, edge, 3.5, 0.5);
    const body = spikeMemo('tokay', () => bodyLine(T.body, { k: 4, step: 0.6 }));
    shape(ctx, body, vgrad(ctx, -16, 20, ['#76869a', skin, '#90a0b0', '#c4ccd4']), null);
    within(ctx, body, () => {
      // おなかの うすい はいいろ（下の ふち。あしの つけねで 線が 出ない ように 下で うすく）
      within(ctx, T.trunk, () => {
        ctx.fillStyle = vgrad(ctx, 7.4, 11.6, ['rgba(214,220,226,0)', 'rgba(214,220,226,0.5)']);
        ctx.fillRect(-58, 7.4, 66, 4.4);
      });
      // しっぽ: こい はいいろの 地に しろっぽい わ（はば・間 ふぞろい）
      ctx.fillStyle = lgrad(ctx, 0, 0, 14, 0, ['rgba(84,96,112,0)', 'rgba(84,96,112,0.42)']);
      ctx.fillRect(0, -8, 98, 30);
      tailRings(ctx, T.tail, [[0.1, 5.6], [0.27, 6.4], [0.45, 5.2], [0.61, 5.8], [0.77, 4.4], [0.9, 3.6]], 8.4, 'rgba(218,228,236,0.78)', 221);
      // オレンジ〜あかさびいろの てんてん（あたま・せなか・あし・しっぽ。大きさ・形・間を そろえない）
      spots(ctx, body, 104, [1, 2.4], '#e57a34', 222);
      spots(ctx, body, 64, [0.6, 1.4], '#d4582c', 223);
      // 小さな あおじろい 点
      spots(ctx, body, 36, [0.5, 1], 'rgba(214,228,240,0.7)', 224, (x) => x < 6);
    });
    // いぼ（すこし もりあがった 小さな つぶ。だいたいの れつに ならぶ）と はだの つぶつぶ
    pebbles(ctx, body, 225, { dens: 120, r: 0.5, light: 'rgba(240,246,255,0.22)', dark: 'rgba(30,36,50,0.2)' });
    within(ctx, body, () => {
      const rnd = seeded(226);
      for (let row = 0; row < 5; row++) {
        for (let x = -52 + rnd() * 4; x < 6; x += 4.4 + rnd() * 3) {
          const y = edgeY(body, x, -1) + 2.6 + row * 2.8 + (rnd() - 0.5) * 1.4;
          disc(ctx, x + 0.2, y + 0.25, 0.75, 'rgba(30,36,50,0.25)');
          disc(ctx, x - 0.1, y - 0.1, 0.5, 'rgba(200,210,222,0.5)');
        }
      }
    });
    volume(ctx, body, { dark: 0.16, wide: 2.8, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // 口（とじて まっすぐ。ながく 目の うしろまで）・はなの あな・耳の あな（目の うしろの 大きな あな）
    within(ctx, body, () => stroke(ctx, [[-97.4, 2], [-91, 3.6], [-84, 4.4], [-76, 4.6], [-66, 4.2]].map(T.up), 'rgba(30,34,44,0.8)', 0.6));
    const [nx, ny] = T.up([-95.2, -2.8]);
    disc(ctx, nx, ny, 0.7, '#1e2228');
    const [ax, ay] = T.up([-61, -1.4]);
    shape(ctx, ell(ax, ay, 1.5, 2.1, 12, 0.3), 'rgba(36,40,50,0.85)', null);
    // とても 大きな 目（まぶたの ない まるい 目。とうめいな まくの 光）。こうさいは きみどりがかった きいろ、たてに ほそい ひとみ
    const [ex, ey] = T.up([-79, -6.6]);
    disc(ctx, ex + 0.4, ey + 0.5, 5.6, 'rgba(30,36,50,0.4)');
    mEye(ctx, ex, ey, 5.2, { iris: '#b8b456', pupil: 'slit', pr: 0.36, ring: 'rgba(40,44,30,0.85)' });
    within(ctx, ell(ex, ey, 5.2, 5.2, 20), () => {
      // こうさいの こまかい あみめ
      const rnd = seeded(227);
      for (let i = 0; i < 20; i++) {
        const a = rnd() * PI * 2;
        const r = 2 + rnd() * 2.8;
        stroke(ctx, [[ex + Math.cos(a) * r, ey + Math.sin(a) * r], [ex + Math.cos(a + 0.35) * (r + 0.5), ey + Math.sin(a + 0.35) * (r + 0.5)]], 'rgba(90,70,30,0.5)', 0.3, false);
      }
    });
  },
};

// ---------- グリーンアノール（オスの おとな。真横・左むき・えだの 上で まえあしを のばして からだの 前を おこし、のどの ピンクの ふくろを ひろげる） ----------
// もとの 絵: グリーンイグアナ（herp2.js の IGUANA。4本あしで 立つ イグアナの なかま・のどの ひふ）。
// 資料の 数字: オス 18〜20cm。しっぽは あたまから おしりまでの 2ばい（全長の 3ぶんの2）で とても ほそい。
// グリーンイグアナとの ちがい（体つきから かえる）:
//  - 小さく ほそい からだ。せなかの たてがみ・とげ、みみの 下の 大きな まるい うろこは ない
//  - あたまは ほそながい くさび形で、はなさきが ながく とがる（オキナワキノボリトカゲの みじかい はなさきとの ちがい）
//  - うろこが とても 小さく、はだは つるんと ビロードの よう。あざやかな はっぱの みどり（おなかと くちびるは しろっぽい）
//  - オスは のどの ピンクの ふくろ（デューラップ）を ひろげて 見せる → のどの 下に まるい ピンクの おうぎ形の まく（うすい うろこの すじ）
// すがた: よこの えだの 上で まえあしを のばして からだの 前を おこし、あたまを 上げる。しっぽは こしの うしろで えだの 上に のり、
// えだの とちゅうで 手前へ おりて まっすぐ 下へ たれる（えだの 切り口の 先から たらす オキナワキノボリトカゲとは ちがう 所）。
// （まえは しっぽを えだの 上に まっすぐ のばして いて、絵の はばの 3ぶんの2 が しっぽに なり、からだが 小さく、
//   カードでは みどりの 小枝や 草の はに ピンクの ふうせんが ついた ように 見えた。しっぽを たらして 絵を まとめ、からだを 大きく 描く）
// v0.34.0 見なおし2:
//  - しっぽの 先を 前へ よこに まげた J字の かぎを やめた（不自然な うえ、絵の 下 はんぶんを しっぽが とって からだが 小さく なった）。
//    たれた しっぽは 先まで 下を むいて ほそく とがる。しっぽの 長さは ほんものより みじかめ（2ばいの 長さを たらすと 絵が たてに のびすぎる）
//  - まえあしに ひじを 見せる（上うでは うしろ下へ、まえうでは 前下へ。まっすぐな 棒の あしは かたく 見えた）
//  - のどの ふくろは うすい まくの おうぎ: 1色の ピンクに、ふちだけ すこし うすく すける 色、のどから ふちへ ひろがる うろこの すじ。
//    まるみの かげと ふちの 光を つけると、カードでは ふくらんだ ピンクの ふうせんや ガムに 見え、かげ絵では あたまと 1つの ふくろに 見えた。
//    ふかさは 2わり あさく、あごの 下から むねまで つける
// v0.34.0 見なおし3（名前を かくした 絵の テスト）: のどの ふくろが グレープフルーツ・スイカの 切り口や ガムの ふうせんに 見えた
// （ほうしゃの つぶの 列と うすい ふちの 帯の せい）。ほうしゃの 列と うすい ふちを やめて、ばら色の うすい ひふに した:
// のどの つけねに やわらかい かげ（あごの 下から 生えて いる ことが わかる）、ふちは すこし こい ばら色、うろこの つぶは ふちに そった 弧の 列
const ANOLE = (() => {
  const top = 14; // えだの 上の ふち
  // あたまは まっすぐの 向きで 形を 決めて から、あたまの うしろを 中心に 6度 上へ むけ、すこし 上へ あげる
  // （10度 では はなさきが いちばん 高く なり、空を 見あげて いる ように 見えた）
  const hd = ([x, y]) => {
    const a = 0.1;
    const dx = x + 70;
    const dy = y + 4;
    return [-70 + dx * Math.cos(a) - dy * Math.sin(a), -4 + dx * Math.sin(a) + dy * Math.cos(a) - 4];
  };
  // まえあしは のばして（かたを 高く、ひじを 見せて）からだの 前を おこす
  // （ひじは からだの りんかくより はっきり 下・うしろに 出す。からだの 中に うまると まえあしが まっすぐな 棒に 見えた）
  const nearF = [[-61, -3.6, 2.3], [-52.4, 7.2, 1.55], [-58.8, 12.8, 1.15]];
  const farF = [[-56.6, -5, 1.9], [-47.4, 5.8, 1.35], [-51.8, 12.3, 1.05]];
  const nearH = [[-31, 6.6, 3], [-42.6, 9.4, 1.9], [-35.4, 12.8, 1.3]];
  const farH = [[-26.4, 5.6, 2.6], [-33.6, 8.4, 1.6], [-27, 12.4, 1.15]];
  // くび → どう（前が 高く、こしへ 下がる）→ しっぽ（こしの うしろで えだの 上に のり、えだの 手前へ おりて 下へ たれる。とても ほそく、先は とがる）
  const spine = [
    [-68, -8], [-58, -4.4], [-47, -0.6], [-36, 3.4], [-26, 7.2], [-14, 10], [-4, 11.4], [4, 12], [9.6, 13.4], [13, 17.2], [14.4, 23.6], [14.9, 31],
    [14.7, 38.4], [14.9, 44.6], [15.4, 50.6],
  ];
  const spineW = [9, 10, 10.2, 9.6, 8, 6, 4.4, 3.6, 3.1, 2.7, 2.3, 1.9, 1.55, 1.2, 0.85, 0.45];
  // のどの ふくろ（ひろげた ところ）: あごの 下（A）から むね（B）までの のどの 線から 下へ ひろがる 半分の おうぎ。上の ふちは のどの 中に かくれる
  // （前へ ふくらませると まるい 玉や カエルの 鳴きぶくろに 見えた。はなさきの すぐ 下から はじめると、あごから ふうせんを
  //   ぶらさげた ように 見えたので、あごの 先から すこし うしろで はじめる）。edge = 外の ふち（A → B）、ribs = うろこの すじの 先
  const dA = [-85.4, -12.8];
  const dB = [-61.4, -0.4];
  const dm = [(dA[0] + dB[0]) / 2, (dA[1] + dB[1]) / 2];
  const dl = Math.hypot(dB[0] - dA[0], dB[1] - dA[1]);
  const du = [(dB[0] - dA[0]) / dl, (dB[1] - dA[1]) / dl];
  const dn = [-du[1], du[0]]; // のどの 線から 下（外）へ
  const fan = (f, depth = 8.6) => {
    const a = f * PI;
    // 前の ほうを すこし ふかく（いちばん ふかい ところは まんなかより すこし 前）
    const d = depth * Math.sin(a) ** 0.85 * (1 + 0.12 * Math.cos(a));
    const t = -Math.cos(a) * dl * 0.5;
    return [dm[0] + du[0] * t + dn[0] * d, dm[1] + du[1] * t + dn[1] * d];
  };
  const edgeL = [];
  for (let k = 0; k <= 20; k++) edgeL.push(fan(k / 20));
  const dewlap = [...edgeL, [-62, -4], [-70, -8.6], [-78, -11.6], [-85, -14.6]];
  const head = [[-96.6, -11.8], [-92, -12.8], [-86, -13.4], [-80, -12.8], [-74.4, -11], [-70.4, -8.4], [-70, -3.2], [-75, -3.4], [-81, -5], [-87, -7.4], [-92.6, -9.8]].map(hd);
  return {
    top, nearF, farF, nearH, farH, spine, dewlap, edgeL, fan, dm, dn, hd,
    body: [
      // あたま（よこから 見た くさび形。目の 上から はなさきへ まっすぐ ほそく なり、先は とがる）
      { p: head, k: 2 },
      { c: [-74, -10.8, 4.4, -64, -6.6, 5], k: 2.4 }, // くび
      ...tailParts(spine, spineW, { n: 34, k0: 2.4, k1: 0.4 }),
      ...chain(nearF, 1.6),
      ...chain(nearH, 1.8),
    ],
    far: [...chain(farF, 1.4), ...chain(farH, 1.6)],
  };
})();
const greenAnole = {
  group: 'iguana', level: 2, similar: ['okinawaTreeLizard', 'greenIguana', 'rainbowAgama', 'giantDayGecko'],
  box: [-96, -20, 24, 51],
  draw(ctx) {
    const edge = '#1e4a14';
    const green = '#5cc23c';
    const farC = '#3c9228';
    const A = ANOLE;
    const H = A.hd;
    // むこうがわの あし（えだの 上を つかむ。こい 色）
    const toeOpt = { nail: 0.8, nailFill: '#3a3020', bend: 0.14 };
    foot(ctx, [A.farF[2][0], A.farF[2][1]], [[118, 3.2], [146, 4], [172, 4.2], [198, 3.6], [222, 2.6]], 0.6, farC, edge, toeOpt);
    foot(ctx, [A.farH[2][0], A.farH[2][1]], [[2, 3.6], [26, 4.8], [50, 5.4], [76, 4.8], [104, 3.2]], 0.65, farC, edge, toeOpt);
    farFill(ctx, A.far, farC, edge, 1.4, 0.5);
    // えだ（からだより うしろ。ゆびは えだの 上に のる。しっぽは えだの 手前を とおって 下へ たれる）
    perch(ctx, -76, 22, A.top, 5.4, 231);
    // のどの ふくろ（うすい まくの おうぎ）: ばら色の 1まいの ひふ。のどの つけねに やわらかい かげ、ふちは すこし こい ばら色、
    // ふちの 形に そった ゆるい 弧の 列に 小さな うすい うろこの つぶ。上の ふちは のどの 中に かくれる。
    // v0.34.0 見なおし3（名前を かくした 絵の テスト）: まえは のどから ふちへ ひろがる つぶの 列（おうぎの ほね）と うすい ふちの 帯で、
    // グレープフルーツや スイカの 切り口・ふくらませた ガムに 見えた。ほうしゃの すじと うすい ふちを やめ、のどから 生えて いる
    // ことが わかる つけねの かげを 足した
    shape(ctx, A.dewlap, '#ec819e', null);
    within(ctx, A.dewlap, () => {
      // のどの つけねの やわらかい かげ（まくが あごの 下から 出る ところ。のどの 線に そって こく、外へ むけて うすく）
      // （太い 線を かさねると 線の はしが 段に なって 見えたので、のどの 線から 外へ むかう なめらかな グラデーションで ぬる）
      const [gx, gy] = [A.dm[0] - A.dn[0] * 0.6, A.dm[1] - A.dn[1] * 0.6];
      shape(ctx, A.dewlap, lgrad(ctx, gx, gy, gx + A.dn[0] * 5.4, gy + A.dn[1] * 5.4, ['rgba(140,30,70,0.36)', 'rgba(150,34,74,0.12)', 'rgba(150,34,74,0)']), null);
      // ふちの すこし こい ばら色（ふちに そって 内がわへ。うすく すける 色に すると くだものの 皮に 見えた）
      stroke(ctx, A.edgeL, 'rgba(206,64,108,0.4)', 2);
      // うろこの つぶ: ふちから 同じ 間を あけた 弧の 列を 4本（ふちの 形に そう。大きさ・間・高さを ふぞろいに、ところどころ ぬく。
      // 1点から ひろがる 列に すると くだものの ふさに 見えた。ふちの 形を ちぢめた 列は 両はしに あつまって あわに 見えた）
      const rr = seeded(232);
      for (const off of [0.95, 2.4, 3.9, 5.5]) {
        for (let f = 0.05 + rr() * 0.04; f < 0.96; f += 0.035 + rr() * 0.03) {
          if (rr() < 0.3) continue;
          const [ex, ey] = A.fan(f);
          const o = off + (rr() - 0.5) * 0.5;
          disc(ctx, ex - A.dn[0] * o, ey - A.dn[1] * o, 0.14 + rr() * 0.08 + (6 - off) * 0.01, 'rgba(255,228,236,0.36)');
        }
      }
    });
    stroke(ctx, A.edgeL, '#a83e60', 0.4);
    // てまえの ゆび（ながく ほそい。ゆびの まんなかが すこし ひろい）
    foot(ctx, [A.nearF[2][0], A.nearF[2][1]], [[112, 3.6], [140, 4.6], [166, 4.8], [192, 4.2], [218, 3]], 0.7, green, edge, toeOpt);
    foot(ctx, [A.nearH[2][0], A.nearH[2][1]], [[0, 4], [24, 5.4], [48, 6.2], [74, 5.6], [102, 3.6]], 0.75, green, edge, toeOpt);
    // りんかくの 点の 間は こまかく（0.45 だと たれた ほそい しっぽの ふちに 小さな 段が 出た）
    const body = spikeMemo('anole', () => bodyLine(A.body, { k: 2.6, step: 0.32 }));
    shape(ctx, body, vgrad(ctx, -20, 20, ['#52b234', green, '#6ccc48', '#b8e08e']), null);
    within(ctx, body, () => {
      // くちびるの しろっぽい 色（口の 線の 下）
      stroke(ctx, [[-95, -10.4], [-90, -8.4], [-84, -6.6], [-78, -5.2]].map(H), 'rgba(232,244,214,0.7)', 1.3);
      // はなさきの 上の 小さな すじ（2本）
      stroke(ctx, [[-94.4, -12.4], [-89, -13], [-84, -13]].map(H), 'rgba(30,80,20,0.3)', 0.35);
      stroke(ctx, [[-93.4, -11.6], [-88.6, -12], [-84, -12]].map(H), 'rgba(30,80,20,0.22)', 0.3);
    });
    // とても 小さな うろこ（つるんと した ビロードの はだ。つぶを こまかく うすく）
    pebbles(ctx, body, 233, { dens: 110, r: 0.3, light: 'rgba(240,255,220,0.16)', dark: 'rgba(20,60,10,0.1)' });
    volume(ctx, body, { dark: 0.14, wide: 2, light: 0.16 });
    shape(ctx, body, null, edge, 0.5);
    // 口（とじて まっすぐ。はなさきから 目の うしろまで）・はなの あな・耳の あな
    within(ctx, body, () => stroke(ctx, [[-96, -11.6], [-90, -9.4], [-84, -7.6], [-77, -6.2]].map(H), 'rgba(20,50,12,0.75)', 0.45));
    const [nx, ny] = H([-94.4, -12.2]);
    disc(ctx, nx, ny, 0.35, '#163a10');
    const [ax, ay] = H([-71.6, -6.4]);
    shape(ctx, ell(ax, ay, 0.7, 1, 10, 0.4), 'rgba(20,50,12,0.8)', null);
    // 目（まぶたの ある 小さな 目。こい ちゃいろ）。目の まわりの うすい わ
    const [ex, ey] = H([-80.6, -9.6]);
    disc(ctx, ex, ey, 2.2, '#4a9c30', 'rgba(20,50,12,0.6)', 0.35);
    mEye(ctx, ex, ey, 1.5, { iris: '#5a3a1e', pupil: 'round', pr: 0.5, ring: 'rgba(20,14,8,0.9)' });
    stroke(ctx, [[ex - 2.4, ey - 1.2], [ex, ey - 2.5], [ex + 2.3, ey - 1.4]].map(([x, y]) => [x, y]), 'rgba(20,50,12,0.45)', 0.45);
  },
};

// ---------- オキナワキノボリトカゲ（オスの おとな。真横・左むき・えだの 上で まえあしを のばして むねを 高く おこし、あたまを 上げる。しっぽは えだの 先から たらす） ----------
// もとの 絵: フトアゴヒゲトカゲ（herp6.js の BEARD。アガマの なかまの かどばった あたま・spiky で りんかくに 入れる とげ）と
// エリマキトカゲ（herp2.js。ほそながい しっぽ・ほそい あし）、えだは エボシカメレオン（herp2.js）と 同じ 描き方。
// 資料の 数字: 全長 20〜30cm、その 3ぶんの2 が しっぽ（ほそく むちの よう）。
// グリーンアノールとの ちがい（体つきから かえる）: あたまは 大きく かどばり、はなさきは みじかい（目の 上に ほねの でっぱり）。
// くびの うしろから せなかへ とがった うろこの たてがみ（くびの うしろが いちばん 高く、こしで おわる）。うろこは ふぞろいで ごつごつ
// （ところどころ 大きな うろこ）。色は みどりに こげちゃの ふぞろいな まだら、わきの 上に うすい いろの ふぞろいな すじ。おなかは うすい 色
// v0.34.0 見なおし2: グリーンイグアナと ならべると 小さな イグアナに 見えた（同じ みどりの からだに とげの たてがみ・えだに ねそべる すがた・
// しっぽの こい わ・まるく もりあがった あたま）。色では なく 体つきを かえた:
//  - アガマの すがた: まえあしを のばして（ひじは うしろへ まがって 見える）むねを 7 ほど 高く し、あたまを 上げる。
//    どうは 2わり うすく、あしと ゆびは ほそながく（イグアナは どうが あつく、じめんに ひくく ふせる）
//  - あたまは かどばる: 上は たいら、目の 上に ほねの でっぱり、はなさきは みじかいが 先へ ほそく なる。ほお・あごの かどは くびより ひろい
//  - たてがみは くびの うしろが 高く、せなかの なかばから ひくく なり、こしで おわる（イグアナの たてがみは しっぽまで つづく）
//  - しっぽの こげちゃの わは うすく とぎれとぎれに（イグアナの 見分けポイント「しっぽの くろい しま」と かさねない）
//  - ごつごつの うろこは 形で 見せる: りんかくに 小さな でこぼこ、わきに 大きな もりあがった うろこを ちらす
//    （こまかい 点だけでは カードの 大きさで きえて、つるんと した からだに 見えた）
const KINOBORI = (() => {
  const top = 14; // えだの 上の ふち
  // あたまは まっすぐの 向きで 形を 決めて から、くびの つけね（-69, -12）を 中心に 9度 上へ むける
  const hd = ([x, y]) => {
    const a = 0.16;
    const dx = x + 69;
    const dy = y + 12;
    return [-69 + dx * Math.cos(a) - dy * Math.sin(a), -12 + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  // まえあしは かた → ひじ（うしろ下へ）→ 手くび（前下へ）。ながく のばして むねを もちあげる。
  // うしろあしは こし → ひざ（前へ。ほぼ よこ）→ 足くび（うしろ下へ）
  const nearF = [[-60, -5.6, 2.4], [-54, 4.4, 1.45], [-59.4, 13, 1.05]];
  const farF = [[-55.4, -7, 2], [-48.6, 3, 1.25], [-52.4, 12.6, 0.95]];
  const nearH = [[-30, 4, 2.9], [-42.4, 5.8, 1.75], [-35.4, 13, 1.1]];
  const farH = [[-25.4, 3, 2.4], [-35.4, 4.6, 1.45], [-28, 12.6, 1]];
  // くび → どう（前が 高く、こしへ ななめに 下がる）→ しっぽ（えだの 上を うしろへ のび、えだの 先で 手前へ まわって 下へ たれる。先は ほそく とがる）
  const spine = [[-66, -14], [-57, -10.2], [-45, -4.4], [-32, 1.6], [-19, 6.6], [-6, 9.4], [8, 10.6], [24, 11], [38, 12.4], [47, 15.6], [52, 21.6], [54, 29], [53, 37], [50.4, 44]];
  const spineW = [9.4, 10.6, 10.6, 10, 8.6, 6.6, 5.2, 4.4, 3.9, 3.4, 3, 2.6, 2.2, 1.8, 1.3, 0.8, 0.3];
  // あたま（まっすぐの 向き）: はなさきは みじかく 先へ ほそく、目の 上で ほねが 一だん もりあがり、うしろは たいら。
  // 下は くちの 線が まっすぐ うしろへ、あごの かど（ほお）で くびより 下へ はりだす
  const head = [
    [-92, -13.4], [-91.4, -15.4], [-89.8, -17], [-86.8, -18.6], [-84, -20], [-81.6, -21.4], [-78.8, -21.2], [-75.4, -21], [-71.4, -20.8], [-67.6, -19.6],
    [-65.4, -15], [-65.2, -9.2], [-67.6, -5.6], [-71.2, -4.8], [-75.4, -5.6], [-81.2, -7.8], [-86.4, -9.8], [-90.8, -11.8],
  ].map(hd);
  return {
    top, nearF, farF, nearH, farH, spine, hd,
    body: [
      { p: head, k: 1.4 },
      ...tailParts(spine, spineW, { n: 40, k0: 2.2, k1: 0.4 }),
      ...chain(nearF, 1.3),
      ...chain(nearH, 1.5),
    ],
    far: [...chain(farF, 1.2), ...chain(farH, 1.3)],
  };
})();
const okinawaTreeLizard = {
  group: 'agama', level: 2, similar: ['japaneseGrassLizard', 'greenAnole', 'flyingLizard', 'rainbowAgama'],
  box: [-93, -27, 60, 43],
  draw(ctx) {
    const edge = '#22361a';
    const green = '#6aa23e';
    const farC = '#456e2a';
    const K = KINOBORI;
    const H = K.hd;
    const toeOpt = { nail: 0.9, nailFill: '#3a3020', bend: 0.12 };
    // むこうがわの あし（えだの 上を つかむ。こい 色。ゆびは ほそながく つめが ある）
    foot(ctx, K.farF[2], [[112, 4], [138, 5.2], [164, 5.8], [190, 5], [214, 3.4]], 0.55, farC, edge, toeOpt);
    foot(ctx, K.farH[2], [[2, 4.6], [24, 6.4], [46, 7.6], [70, 6.6], [98, 4.2]], 0.6, farC, edge, toeOpt);
    farFill(ctx, K.far, farC, edge, 1.3, 0.45);
    perch(ctx, -82, 58, K.top, 7, 241, { slope: 0.01 });
    foot(ctx, K.nearF[2], [[106, 4.4], [132, 5.8], [158, 6.4], [184, 5.6], [210, 3.8]], 0.62, green, edge, toeOpt);
    foot(ctx, K.nearH[2], [[0, 5], [22, 7], [44, 8.2], [68, 7.2], [96, 4.8]], 0.68, green, edge, toeOpt);
    // からだ。くびの うしろ → せなかに とがった うろこの たてがみ（りんかくの 一部。くびの うしろが 高く、せなかの なかばから ひくく、こしで おわる）
    const { body, tips } = spikeMemo('kinobori2', () => {
      const o = bodyLine(K.body, { k: 2.2, step: 0.45 });
      // 高さ・かたむきは 1まいずつ かえる（ところどころ ひくい うろこが はさまる。同じ 三角を ならべると のこぎりや ファスナーに 見えた）
      const crest = spiky(o, (x, y) => x > -67 && x < -31 && y < along(K.spine, x) - 3, {
        gap: 2.1,
        h: (x) => (x < -62 ? 1.6 + (x + 67) * 0.48 : x < -50 ? 4 - (x + 62) * 0.15 : Math.max(0.5, 2.2 - (x + 50) * 0.09)) * (Math.sin(x * 2.9) > 0.45 ? 0.6 : 1),
        tilt: (x) => [0.3 + 0.28 * Math.sin(x * 1.7 + 1), 0], base: 0.5, seed: 242, jit: 0.6, gapJit: 0.6,
      });
      // ごつごつ: こしから しっぽの つけねの せなかと、わき（むねと こしの あいだの おなかがわの りんかく）に 小さな でこぼこ
      const pts = bumpy(crest.pts, (x, y) => (x > -30 && x < -6 && y < along(K.spine, x) - 1) || (x > -53 && x < -36 && y > along(K.spine, x) + 2), { seed: 251 });
      return { body: pts, tips: crest.tips };
    });
    shape(ctx, body, vgrad(ctx, -24, 16, ['#5e9634', green, '#78ae48', '#a8c880']), null);
    const ear = H([-67.6, -11.6]);
    within(ctx, body, () => {
      // こげちゃの まだら（せなか・わき。大きさ・形・むきを そろえず、ところどころ つながって ゆがんだ おびに なる）。
      // 耳の あなの まわりには おかない（こい まだらの 中の あなが きずや 目に 見えた）
      blotches(ctx, body, 15, [2, 4.2], [1.4, 3], 'rgba(78,54,30,0.78)', 243, (x, y) => x > -68 && x < -18 && y < along(K.spine, x) + 1 && Math.hypot(x - ear[0], y - ear[1]) > 5);
      blotches(ctx, body, 12, [1, 2.2], [0.8, 1.6], 'rgba(78,54,30,0.7)', 244, (x, y) => x > -62 && x < -12 && y < along(K.spine, x) + 4);
      // しっぽの こげちゃの わは うすく、とぎれとぎれに（こく そろった わは イグアナの しっぽに 見えた）。先へ いくほど きえる
      tailBands(ctx, K.spine.slice(5), 0.05, 0.5, [5, 13], [1.2, 3.4], 3, 'rgba(78,54,30,0.3)', 245, { broken: 0.6 });
      tailBands(ctx, K.spine.slice(5), 0.54, 0.84, [6, 12], [1, 2.2], 2.4, 'rgba(78,54,30,0.15)', 249, { broken: 0.6 });
      // わきの 上の うすい いろの すじ（くびの うしろ → こし。1本の すじが 両はしで ほそく きえ、はばが かわり、ふちは ぎざぎざ、
      // ところどころ とぎれる。まえは まるい はしの みじかい すじを 3つ ならべて いて、ばんそうこうや 小さな ほねに 見えた）
      const rp = seeded(246);
      // 切れめは 1か所だけ。もう1か所は 切らずに ほそく くびれる だけに する（切れめが 多いと 点線に 見えた）
      const gaps = [[-50, -48.8]];
      const pinch = -33;
      let up = [];
      let dn = [];
      const flush = () => {
        if (up.length > 1) shape(ctx, [...up, ...dn.reverse()], 'rgba(232,230,172,0.85)', null, 0);
        up = [];
        dn = [];
      };
      for (let x = -64; x <= -18; x += 1.1) {
        if (gaps.some(([g0, g1]) => x > g0 && x < g1)) {
          flush();
          continue;
        }
        const y = along(K.spine, x) - 2.2 + Math.sin(x * 0.37) * 0.5;
        // 両はしと 切れめの 近くで とがる ように ほそく（切れめで 四角く 切ると、みじかい テープを はった ように 見えた）
        const taper = Math.min(1, (x + 64) / 7, (-18 - x) / 9, 0.2 + Math.abs(x - pinch) / 3.5, ...gaps.map(([g0, g1]) => 0.06 + Math.min(Math.abs(x - g0), Math.abs(x - g1)) / 4));
        const w = taper * (0.5 + 0.45 * (0.5 + 0.5 * Math.sin(x * 0.61 + 2)) + (rp() - 0.5) * 0.3);
        up.push([x, y - w - rp() * 0.22 * taper]);
        dn.push([x, y + w * 0.85 + rp() * 0.22 * taper]);
      }
      flush();
      // あたまの よこの こい すじ（目の うしろ → あごの かど）
      stroke(ctx, [[-78.4, -15.2], [-74, -13.6], [-70.4, -11.4]].map(H), 'rgba(70,48,26,0.4)', 1);
    });
    within(ctx, body, () => paleTips(ctx, tips, 'rgba(206,222,150,0.75)', 0.45));
    // こまかい つぶ（ざらっと した はだ）
    pebbles(ctx, body, 247, { dens: 130, r: 0.42, light: 'rgba(240,250,210,0.1)', dark: 'rgba(20,40,10,0.24)' });
    // 大きな もりあがった うろこ（わき。うすい すじの 下。大きさ 1.4〜2.4、地より すこし うすい ものと こい ものを まぜ、下がわに かげを つけて
    // もりあがりを 見せる。ならべずに ちらし、かさならない ように 間を あける。ふちの 線と つやの 光は つけない:
    // ふちを かくと うろこが シールや スパンコールに、まるい 玉に 光を のせると 水の しずくや あわに 見えた）
    within(ctx, body, () => {
      const rs = seeded(252);
      const put = [];
      for (let k = 0; k < 200 && put.length < 17; k++) {
        const x = -58 + rs() * 30;
        const y = along(K.spine, x) - 0.6 + rs() * 4.6;
        const r = 0.7 + rs() * 0.5;
        if (put.some(([px, py, pr]) => Math.hypot(px - x, py - y) < pr + r + 1.3)) continue;
        put.push([x, y, r]);
        const sc = [[x - r * 1.3, y + 0.15], [x - r * 0.15, y - r * 0.85], [x + r * 1.15, y - r * 0.15], [x + r * 0.1, y + r * 0.85]];
        shape(ctx, sc.map(([px, py]) => [px + 0.25, py + 0.45]), 'rgba(20,34,10,0.42)', null);
        shape(ctx, sc, rs() < 0.5 ? 'rgba(160,196,110,0.9)' : 'rgba(76,118,44,0.9)', null);
      }
    });
    volume(ctx, body, { dark: 0.16, wide: 2.2, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // 口（とじて まっすぐ。はなさきから 目の うしろの 下まで）・はなの あな・耳の あな
    within(ctx, body, () => stroke(ctx, [[-91.6, -12.6], [-86.6, -11.5], [-81.6, -10.4], [-76, -9.2]].map(H), 'rgba(20,34,12,0.8)', 0.5));
    const [nx, ny] = H([-89.8, -15]);
    disc(ctx, nx, ny, 0.5, '#1a2a10');
    shape(ctx, ell(ear[0], ear[1], 1, 1.4, 10, 0.2), 'rgba(30,40,16,0.8)', null);
    // 目（まぶたの ある 目。ちゃいろの こうさい）と、目の 上の ほねの でっぱり（ひさしの ように 目の 上に かげを おとす）
    const [ex, ey] = H([-81, -16.6]);
    disc(ctx, ex, ey, 2.5, '#7a9c52', 'rgba(30,40,16,0.6)', 0.35);
    mEye(ctx, ex, ey, 1.7, { iris: '#9a5a24', pupil: 'round', pr: 0.46, ring: 'rgba(30,20,10,0.9)' });
    shape(ctx, [[-84.2, -18.4], [-82.4, -20.2], [-79.4, -20.4], [-77, -19.2], [-79.2, -19.4], [-82, -19.2]].map(H), 'rgba(30,40,16,0.55)', null);
    // あたまの 上の たいらな 面の かど（目の 上の でっぱりから うしろへ。かどばった あたまに 見せる）
    stroke(ctx, [[-83.4, -19.6], [-78, -19.8], [-72, -19.6], [-68.6, -18.6]].map(H), 'rgba(220,236,170,0.35)', 0.5);
  },
};

// ---------- ジャクソンカメレオン（オス。真横・左むき・よこに のびた えだを あるく。しっぽは まく） ----------
// もとの 絵: エボシカメレオン（herp2.js の CHAM。うすく 高い どう・ミトンの あし・まいた しっぽ・とうの ような 目）。
// 資料の 数字: 全長 15〜35cm、その はんぶん ほどが しっぽ。
// エボシカメレオンとの ちがい（体つきから かえる）:
//  - あたまの うしろの かぶと（カスク）は ひくく ひらたい（エボシの ような 高い かぶとに しない）
//  - オスは つのが 3本: はなさきに 1本（いちばん 長く、前・すこし 上へ）、目の 上に 1本ずつ（前へ）。つのには わの ふしが ならぶ。
//    真横から だと 目の 上の 2本は かさなるので、手前の 1本を はっきり、むこうの 1本は すこし ずらして のぞかせる
//  - せなかの まんなかに のこぎりの 歯の ような ぎざぎざ（小さな とがった うろこ。くびの うしろ → しっぽの つけね）。
//    ひらたい 三角を すきまを あけて ならべる（くっついた ほそい とげは ファスナーに 見える）
//  - 色は あざやかな みどり（しまは ない）。ぎざぎざと ふちは きいろっぽく、あたまは すこし 青みがかる
const JACKSON = (() => {
  const nearF = [[-23, -1, 3.8], [-18.4, 8.6, 2.7], [-29, 15.2, 2.1]];
  const nearH = [[12, -1, 4.4], [8, 8.6, 3.1], [19.6, 15.2, 2.3]];
  const farF = [[-18, -3, 3.2], [-10, 6.6, 2.3], [-15, 14.6, 1.8]];
  const farH = [[17, -3, 3.8], [7.4, 6, 2.7], [8.6, 14.6, 2]];
  // しっぽ: おしりから うしろ下へ おりて えだの 前を とおり、えだの 下で うずまきに まく（エボシより 小さく きつく まく）
  const tail = [[16, -8], [25, -4.4], [32, 2], [36.6, 11], [38.4, 21], [38.4, 28]];
  for (let k = 1; k <= 15; k++) {
    const th = (k / 15) * PI * 2.2;
    const r = 7.6 - (th / (PI * 2.2)) * 5.4;
    tail.push([30.8 + Math.cos(th) * r, 31.4 + Math.sin(th) * r - (k === 1 ? 0.5 : 0)]);
  }
  const tailW = [10.4, 8.8, 7.6, 6.6, 5.8, 5.2, 4.6, 4.1, 3.6, 3.1, 2.6, 2.1, 1.6, 1.1, 0.6];
  // あたまの 上の ふくらみ（かぶとの 下じき。りんかくを あたまから せなかへ なめらかに つなぐ）
  const casque = [[-51, -23.6], [-45, -27.4], [-37, -29.2], [-30, -30], [-24.6, -30.4], [-23.4, -29.4], [-24.6, -26.4], [-27.6, -22.6], [-36, -19.6], [-46, -18.4]];
  // ひくい かぶと（カスク）: 目の 上の つのの うしろから くびの 上まで、あたまの りんかくより 2〜3 高い 上の たいらな 板。
  // うしろの はしは 小さな 段で せなかの 線へ おりる（のこぎりの 歯は その 段の うしろから）。下の ふちは あたまの 中で ぼかす。
  // （v0.34.0 見なおし2: 板を からだの りんかくに とかして いて、あたまが そのまま せなかへ つながり、かぶとが 形と して 見えなかった。
  //   かぶとは 1まいの 板と して からだの 上に かさね、上と うしろの ふちに 線を ひく。エボシカメレオンの 高い かぶとより ずっと ひくく）
  const plate = [
    [-46.6, -26.9], [-44, -28.3], [-41.2, -29.8], [-37.4, -31.1], [-33, -31.8], [-28, -32.2], [-24.6, -32.3], [-23, -31.8, 1], [-22.4, -30.4], [-22.5, -28.6, 1],
    [-25, -26.4], [-32, -25.2], [-40, -24.8], [-45, -24.6],
  ];
  return {
    nearF, nearH, farF, farH, tail, tailW, casque, plate,
    body: [
      { p: casque, k: 1.4 }, // ひくい かぶと（とけあいを 小さく して うしろの かどを のこす）
      { e: [-46, -17, 12.4, 8.8, 0.1] }, // あたま
      { e: [-56.6, -16.6, 5.6, 4.8, 0.26], k: 3 }, // はなさき
      { e: [-44, -10, 11.4, 4.8, 0.12], k: 4 }, // あご・のど
      { e: [-5, -11, 25, 14.6, 0.05] }, // どう（うすく 高い）
      { e: [-12, -19.6, 16.6, 8, 0.1], k: 8 }, // かたの まるい せなか
      ...tailParts(tail, tailW, { n: 40, k0: 6, k1: 0.3 }),
      ...chain(nearF, 3),
      ...chain(nearH, 3.2),
    ],
    far: [...chain(farF, 2.4), ...chain(farH, 2.6)],
    back: [[-30, -26], [-22, -28.4], [-12, -29.6], [-2, -28.8], [8, -25.8], [16, -20.8], [22, -14.6], [27, -8]],
  };
})();

// わの ふしの ある つの（カメレオンの つの）。base → tip へ ほそく なり、bend の ぶん 上へ そる。
// つけねは あたまの 中に しずめる（つけねの まるい はしが 見えると、さした ぼうに 見える）
function ringedHorn(ctx, base, tip, w0, bend, fill, edge, ringC) {
  const mid = [(base[0] + tip[0]) / 2 + bend[0], (base[1] + tip[1]) / 2 + bend[1]];
  const S = snake([base, mid, tip], [w0, w0 * 0.78, w0 * 0.5, w0 * 0.22, 0.12], 16);
  const out = [...S.up, [...tip, 1], ...S.down.slice().reverse()];
  shape(ctx, out, lgrad(ctx, base[0], base[1], tip[0], tip[1], fill), edge, 0.4);
  within(ctx, out, () => {
    for (let i = 3; i < 15; i += 2) stroke(ctx, [S.up[i], [S.c[i][0] + (S.c[i + 1][0] - S.c[i][0]) * 0.6, S.c[i][1] + (S.c[i + 1][1] - S.c[i][1]) * 0.6], S.down[i]], ringC, 0.35);
    // 上の ふちの 光
    stroke(ctx, S.up.slice(1, 12).map(([x, y], i) => [x + (S.c[i + 1][0] - x) * 0.4, y + (S.c[i + 1][1] - y) * 0.4]), 'rgba(255,255,230,0.35)', 0.5);
  });
}

const jacksonsChameleon = {
  group: 'chameleon', level: 2, similar: ['veiledChameleon', 'pantherChameleon'],
  box: [-78, -36, 58, 41],
  draw(ctx) {
    const edge = '#1a3412';
    const green = '#4caa3e';
    const farC = '#2e7030';
    const C = JACKSON;
    const top = 17;
    const bar = 6;
    // むこうがわの あし（えだの むこうを つかむ。こい 色）
    farFill(ctx, C.far, farC, edge, 2.4, 0.6);
    for (const J of [C.farF, C.farH]) {
      const [x, y] = J[2];
      shape(ctx, [[x - 2, y - 0.6], [x - 2.8, top + 0.8], [x + 2.6, top + 0.8], [x + 2, y]], farC, edge, 0.4);
      stroke(ctx, [[x - 0.1, y + 0.4], [x + 0.1, top - 0.2]], 'rgba(10,30,8,0.6)', 0.4);
      for (const dx of [-1.7, 1.6]) disc(ctx, x + dx, top - 0.5, 0.42, '#2a2418');
    }
    // つの（からだより 先に 描いて、つけねを あたまの りんかくの 中に しずめる。つけねの 切り口が 見えると、さした ぼうに 見えた）。
    // 先は すこし 上へ そる。むこうがわの 目の 上の つのは 手前の つのの すこし 上・うしろに のぞかせる（こい 色）
    // 目の 上の つのは 目の すぐ 上の まゆから 生やす（目の 前の ひたいから 出すと、はなさきの つのと 3本 たばねた フォークに 見えた）
    ringedHorn(ctx, [-44.8, -24.8], [-56.6, -35.4], 3.5, [0.6, 1.2], ['#5a8a4a', '#9aa880'], edge, 'rgba(20,40,16,0.45)');
    ringedHorn(ctx, [-46.8, -23.4], [-60.4, -33], 3.9, [0.4, 1.3], ['#7aa262', '#d4d2a0'], edge, 'rgba(40,50,20,0.5)');
    ringedHorn(ctx, [-56, -17.2], [-75, -24.8], 4.8, [0.2, 1.8], ['#8aa86a', '#d8d4a4'], edge, 'rgba(40,50,20,0.5)');
    perch(ctx, -76, 56, top, bar, 251);
    // からだ。せなかの のこぎりの 歯（りんかくの 一部。ひらたい 三角を すきまを あけて。しっぽの つけねで きえる）
    const { body, tips } = spikeMemo('jackson', () => {
      const o = bodyLine(C.body, { k: 4, step: 0.55 });
      const saw = spiky(o, (x, y) => x > -21.4 && x < 26 && y < along(C.back, x) + 3.4, {
        gap: 3.2, h: (x) => (x < 14 ? 2.2 : 2.2 - (x - 14) * 0.13), tilt: [0.28, 0], base: 0.62, seed: 252, jit: 0.4, gapJit: 0.4,
      });
      return { body: saw.pts, tips: saw.tips };
    });
    shape(ctx, body, vgrad(ctx, -34, 40, ['#58b24a', green, '#40983c', '#4aa046']), null);
    within(ctx, body, () => {
      // あたまは すこし 青みがかる
      ctx.fillStyle = rgrad(ctx, -48, -18, 14, ['rgba(90,170,170,0.4)', 'rgba(90,170,170,0)']);
      ctx.fillRect(-64, -34, 34, 30);
      // せなかの ふちと おなかの ふちの きいろっぽい 色
      stroke(ctx, C.back.map(([x, y]) => [x, y + 1.6]), 'rgba(226,222,100,0.4)', 2.2);
      stroke(ctx, [[-40, -6.4], [-28, -0.4], [-14, 2.6], [0, 3.4], [10, 2]], 'rgba(214,226,110,0.4)', 2);
      // こい みどりの うすい まだら（ふぞろい。もようで 見分けないので めだたせない）
      blotches(ctx, body, 14, [1.6, 3.4], [1.2, 2.6], 'rgba(30,90,30,0.22)', 253, (x, y) => x > -28 && x < 26 && y < 0);
    });
    within(ctx, body, () => paleTips(ctx, tips, 'rgba(236,232,130,0.85)', 0.55));
    // こまかい つぶの うろこと、ところどころ 大きな まるい うろこ
    pebbles(ctx, body, 254, { dens: 120, r: 0.5, light: 'rgba(230,255,210,0.24)', dark: 'rgba(10,40,10,0.2)' });
    within(ctx, body, () => {
      const rnd = seeded(255);
      for (let i = 0; i < 16; i++) {
        const x = -24 + rnd() * 44;
        const y = -24 + rnd() * 24;
        disc(ctx, x + 0.2, y + 0.25, 0.9, 'rgba(10,40,10,0.25)');
        disc(ctx, x - 0.1, y - 0.1, 0.7, 'rgba(150,210,120,0.6)');
      }
    });
    volume(ctx, body, { dark: 0.16, wide: 3, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // ひくい かぶと: あたまの 上に かさねる 板。すこし 青みの ある みどりで、下の ふちは あたまの 色へ ぼかす。上と うしろの ふちに 線、
    // 上の ふちの すぐ 内がわに きいろっぽい へり。うしろの 段の 下に 小さな かげ（板が せなかより 高い ことを 見せる）
    const pl = C.plate;
    shape(ctx, pl, lgrad(ctx, 0, -32.4, 0, -24.8, ['#6cb89a', '#5fb080', '#58ac6c', 'rgba(84,170,76,0)']), null);
    within(ctx, pl, () => {
      stroke(ctx, pl.slice(2, 8), 'rgba(226,232,130,0.7)', 1.2);
      stroke(ctx, [[-28, -29.4], [-36, -29], [-40.6, -28]], 'rgba(20,60,30,0.22)', 0.5);
    });
    stroke(ctx, [[-21.6, -28.4], [-19.6, -27.2]], 'rgba(16,44,12,0.25)', 1.2);
    stroke(ctx, pl.slice(0, 10), edge, 0.55, false);
    // 口（とじる。うしろの はしを 上げない）・はなの あな
    within(ctx, body, () => stroke(ctx, [[-61.6, -15], [-57, -12.6], [-50, -11.2], [-42, -11]], 'rgba(16,36,12,0.75)', 0.6));
    disc(ctx, -59.6, -18.6, 0.5, '#15300f');
    // とうの ような 目（まるく もりあがり、うろこの わが かさなる。先に 小さな ひとみ）
    const ex = -45.6;
    const ey = -18.6;
    disc(ctx, ex + 0.6, ey + 0.8, 5.8, 'rgba(10,30,8,0.35)');
    disc(ctx, ex, ey, 5.6, rgrad(ctx, ex - 2.2, ey - 2.4, 7, ['#8cd070', '#4eaa46', '#2e7a30']), edge, 0.5);
    for (const r of [4.4, 3.1, 2]) stroke(ctx, ell(ex - (5.6 - r) * 0.3, ey, r, r, 20).concat([ell(ex - (5.6 - r) * 0.3, ey, r, r, 20)[0]]), 'rgba(16,50,12,0.35)', 0.4);
    disc(ctx, ex - 1.8, ey, 1.4, '#d0a840', 'rgba(10,20,6,0.8)', 0.3);
    disc(ctx, ex - 1.8, ey, 0.8, '#080806');
    disc(ctx, ex - 2.2, ey - 0.5, 0.28, 'rgba(255,255,255,0.85)');
    // ミトンの あし（てまえ）
    mitten(ctx, [C.nearF[2][0], C.nearF[2][1]], top, bar, '#56ae4c', farC, edge, 1);
    mitten(ctx, [C.nearH[2][0], C.nearH[2][1]], top, bar, '#56ae4c', farC, edge, -1);
  },
};

// ---------- ジムグリ（こども。じめんで ゆるい とぐろを まき、とぐろの 上に あたまを のせて やすむ。すこし 上から） ----------
// もとの 絵: ニシダイヤガラガラヘビ（herp3.js。とぐろの 芯の 作り方 spiral・手前を とおる くびを front で 上に 描く）と
// シマヘビ（herp6.js。ナミヘビの あたま・目・口の 描き方）。
// こどもを 描く わけ: おとなは うすい ちゃいろ〜あかちゃいろで もようが ほとんど なく ふつうの ヘビに 見える。
// 図鑑で 見分けに 使うのは こどもの あかい 地に くろい もようと、あたまの 上の くろい「ハ」の 字（名前の もと）。
// 比率: おとなで 70〜100cm（絵は こども）。からだは まるい つつで 太さが ほぼ 同じ、あたまは 小さく くびと 同じ はば
// （土に もぐる ヘビ）、はなさきは みじかく まるい。しっぽは みじかめ。うろこは なめらかで つやが ある（ヤマカガシの つやの ない うろことの ちがい）。
// 色: あか〜オレンジがかった あか。せなかに くろい よこの もよう（大きさ・間 ふぞろい。バーコードに しない）、わきに 小さな くろい 点。
// あたまの 上に くろい「ハ」（先が はなさき がわ、2本の うでが うしろ下の あごの かどへ）。おなかは クリームいろに くろい 四角の まだら（下の ふちに すこし 見える）。
// すがた: じめんの 上で ゆるく 1かい まいた α の 字の 形。あたまと くびは 左の 白い じめんに おき、からだは 右で 大きく 1しゅうして
// くびの 上を 1かい のりこえ、しっぽは 手前の じめんで 左へ まがって 先が とがる。あたまの 上の 面を すこし こちらへ むけて「ハ」の 字を 見せる。
// v0.34.0 見なおし3（名前を かくした 絵の テスト）: まえは 1しゅう半の きれいな うずまきの 上に あたまを のせて いて、
// あたまが とぐろに まぎれ、まいた ソーセージ・サラミ・シナモンロール・うきわ・ホースに 見えた。うずまき（同じ 中心の 輪）を やめて
// ゆるい 1かいの まきに し、からだが 自分の くびの 上を 1かい のりこえる（輪の ものでは なく 長い 生きものに 見える）。
// あたまと くびは まきの 外の 白い ところに 出し、「ハ」の 2本の うでが 両方 見える ように あたまを こちらへ ころがす。
// しっぽの 先は まきの 中に しまわず 外の じめんで とがらせる（まっすぐ ななめに のばすと リボンの マークに 見えたので 先を すこし まげる）
const RAT = {
  // あたま（左。じめんに ほぼ おいて すこし もちあげる）→ くび（右へ。とぐろの 外の 白い ところ）→ 右で うしろへ まがって
  // 大きく 1しゅう（右 → うしろ → 左）→ 手前へ おりて くびの 上を のりこえ（1かい だけ 交わる）→ しっぽは 手前の じめんを 左へ、先は とがる
  ctrl: [
    [-48, 2.4, 0.4], [-42.6, 2.6, 0.6], [-37.2, 1.6, 1.2], [-31.4, 0.4, 2.4], [-24.4, 0, 3.8],
    [-15, 0, 5], [-5, 0, 5.2], [5, 0, 3.8], [14, 0, 0.6],
    [21.6, 0, -4.6], [25, 0, -11.4], [21.4, 0, -18], [12.6, 0, -21.6], [2, 0, -21.4], [-7.6, 0, -18], [-13.4, 0, -11.6],
    [-14.6, 3.4, -2.8], [-15.4, 6.9, 4.8], [-16.6, 3.4, 11.6],
    [-18.6, 0, 16], [-23, 0, 19.4], [-29.4, 0, 20.8], [-35.2, 0, 19.8], [-39.6, 0, 17.2],
  ],
};
const japaneseRatSnake = {
  group: 'colubrid', level: 3, similar: ['yamakagashi', 'fourLinedSnake', 'mamushi', 'cornSnake', 'glassLizard'],
  box: [-50, -24, 32, 21],
  draw(ctx) {
    const M = spikeMemo('ratJ7', () => snakeBody({
      ctrl: RAT.ctrl,
      n: 200,
      // あたまは 小さく くびと ほぼ 同じ はば（くびれない）。はなさきは みじかく まるい。
      // からだは こどもらしく ほそめ（太く すると とぐろが ドーナツに なり、ほかの ヘビより 太って 見えた）。
      // しっぽは みじかいが、ほそく なる 部分を すこし 長く とって 先を するどく する
      // （v0.34.0 さいごの 見なおし: ほそく なる 部分が みじかいと「しっぽが まるい」「ソーセージ・グミ」と いわれた。おとなの 絵も 同じ）
      wTab: [[0, 2.6], [0.012, 3.3], [0.03, 3.6], [0.05, 3.6], [0.07, 3.5], [0.1, 3.7], [0.2, 4], [0.82, 4], [0.89, 3.3], [0.955, 1.8], [1, 0.25]],
      hTab: [[0, 1.9], [0.012, 2.5], [0.03, 2.9], [0.05, 3.1], [0.07, 3.2], [0.1, 3.4], [0.2, 3.6], [0.82, 3.6], [0.89, 3], [0.955, 1.7], [1, 0.25]],
      noseCap: 1,
      tipCap: 2.2,
      pitch: 0.95,
      yaw: 0.04,
      upright: 0.07,
      // あたまだけ 上の 面を こちらへ すこし むけて、「ハ」の 字の 2本の うでが 両方 見える ように する
      roll: (t) => 0.38 * (1 - Math.min(1, Math.max(0, (t - 0.05) / 0.05))),
    }));
    const N = M.N;
    groundShade(ctx, M, { maxLift: 1 });
    drawBody(ctx, M, {
      // （つやの すじを ひかえめに、うろこの あみめを こく: つるっと した 1本の つやの すじは ソーセージや ホースに 見えた）
      front: [[146, 199]],
      base: '#cc4a2a', edge: '#3a140a', belly: '#eadcc0', bellyW: 0.8, scute: 'rgba(120,90,60,0.4)', net: 'rgba(60,20,10,0.24)', netPitch: 0.36, gloss: 0.2, dark: 0.3, headEnd: 9,
      paint: (c, a, b) => {
        // せなかの くろい よこの もよう（せなかを よこぎる。はば・間・長さ ふぞろい、ところどころ 左右に わかれる）と わきの 小さな 点
        const bars = [];
        const rnd = seeded(261);
        for (let u = 14; u < N * 0.93; ) {
          const du = 0.9 + rnd() * 1.2;
          if (u > a - 4 && u < b + 4) {
            if (rnd() < 0.25) {
              for (const sg of [1, -1]) spot(bars, M, u + (rnd() - 0.5) * 1.4, sg * 0.55, du, 0.42, '', 2620 + Math.round(u * 7) + sg, { jit: 0.25 });
            } else spot(bars, M, u, (rnd() - 0.5) * 0.2, du, 0.9 + rnd() * 0.35, '', 2620 + Math.round(u * 7), { jit: 0.22 });
            for (const sg of [1, -1]) if (rnd() < 0.7) spot(bars, M, u + 2 + rnd() * 2, sg * (1.45 + rnd() * 0.2), 0.6 + rnd() * 0.4, 0.2, '', 2700 + Math.round(u * 5) + sg, { k: 9 });
          } else {
            for (let k = 0; k < 7; k++) rnd();
          }
          u += 4.2 + rnd() * 2.6;
        }
        fillAll(c, bars, '#16100c');
        // （おなかの くろい 四角の まだらは、上から 見る とぐろでは おなかが 見えないので 描かない。おとなの 絵で 見せる）
      },
      // のりこえる からだの 下の くびに うすい かげ（上に のって いる ことが わかる。かげが ないと うかんで 見えた）
      over: (c, a, b) => {
        if (a < 46 && b > 40) spot(c, M, 44, 0.3, 2.6, 1.4, 'rgba(40,12,4,0.22)', 2630, { jit: 0.2 });
      },
    });
    within(ctx, M.piece(0, 14), () => {
      // あたまの 上の くろい「ハ」の 字: 先は 目の 前（はなさき がわ）で つながり、2本の うでは うしろ・よこへ ひろがって あごの かどへ。
      // 2本を べつべつに 描くと 先が はなれて まゆげの ように 見えたので、1つの V字の 形に する。
      // うでは 目の 上では あたまの 上の 面に とどまり（目との 間に 赤い すきまを のこす）、目の うしろで よこへ おりる
      // （v0.34.0 さいごの 見なおし: うでが 目の 上の ふちに かぶさって いて、にらんだ まゆの ように 見え「おこった 顔」と いわれた）
      const armAt = (f, side, e) => {
        const u = 2.6 + f * 7.6 + e * (1.0 + f * 0.9);
        return M.Sf(u, side * 1.2 * f ** 1.7, false);
      };
      const V = [];
      for (let j = 8; j >= 0; j--) V.push(armAt(j / 8, 1, -1));
      for (let j = 1; j <= 8; j++) V.push(armAt(j / 8, -1, -1));
      for (let j = 8; j >= 1; j--) V.push(armAt(j / 8, -1, 1));
      V.push([...armAt(0, 1, 1)]);
      for (let j = 1; j <= 8; j++) V.push(armAt(j / 8, 1, 1));
      shape(ctx, V, '#140e0a', null);
    });
    ratFace(ctx, M, '#7a3420', 1.3, 0.5, 0.82, 3.2);
  },
};

// ジムグリの 顔（こども・おとな 同じ）: うすい くちびる、まっすぐ とじた 口、小さな まるい 目、はなの あな。
// er = 目の 半径、lipA = くちびるの 色の こさ（おとなは もようが ないので、目と くちびるを すこし はっきり させて ヘビの 顔に 見せる）、
// eyeA = 目の 高さ（よこの 角度。小さいほど 上）、lipEnd = くちびるの 色の おわり（芯の 番号）
// （v0.34.0 見なおし2: こどもの 絵では うすい くちびるの 色が 目の 下はんぶんを 横切って いて、目が 口の 線の 上に ある ように 見えた。
//   こどもの あたまは「ハ」の 字を 見せる ために 上の 面を こちらへ むけて いて、目の 下に くちびるを とおす はばが ないので、
//   くちびるの 色は 目の 前で おわらせ、目を すこし 上げる）
function ratFace(ctx, M, iris, er = 1.1, lipA = 0.5, eyeA = 0.5, lipEnd = 8) {
  const sg = M.side(5);
  within(ctx, M.piece(0, 14), () => {
    const lip = [];
    const n = 8;
    // おわりの 2わりで 上の ふちを 下げて ほそく とじる（四角く 切ると はりつけた テープに 見える）
    for (let k = 0; k <= n; k++) {
      const f = k / n;
      lip.push(M.Sf(1 + (lipEnd - 1) * f, sg * (PI / 2 + 0.42 + 0.4 * Math.max(0, (f - 0.7) / 0.3) ** 1.5)));
    }
    for (let k = n; k >= 0; k--) lip.push(M.Sf(1 + (lipEnd - 1) * (k / n), sg * (PI / 2 + 0.9)));
    shape(ctx, lip, `rgba(240,214,180,${lipA})`, null);
  });
  within(ctx, M.piece(0, 20), () => stroke(ctx, [0, 2, 4, 6, 8].map((i) => M.S(i, sg * (PI / 2 + 0.4))), 'rgba(40,14,8,0.8)', 0.4));
  const [ex, ey] = headAt(M, 4.2, PI / 2 - eyeA);
  mEye(ctx, ex, ey, er, { iris, pupil: 'round', pr: 0.55, ring: 'rgba(30,10,6,0.9)' });
  const [nx, ny] = headAt(M, 0.9, PI / 2 - 0.45);
  oval(ctx, nx, ny, 0.4, 0.32, '#2a0e06', null);
}

// ---------- ジムグリ おとな（2まいめの 絵。こどもと 同じ α の 形で、あたまを すこし もちあげて したを 出す。ななめ上から） ----------
// おとなは あかちゃいろ〜うすい ちゃいろで、もようは ほとんど なく、小さな くろい 点が すこし ちらばる だけ（こどもの くろい よこの もようと「ハ」は きえる）。
// おなかの くろい 四角の まだら（ピアノの けんばんの よう）は おとなにも のこる。からだの 比率（小さな あたま・みじかめの しっぽ）は こどもと 同じ。
// これまでの 見なおし（v0.34.0）: もようの ない つつを 3れつに おった S字は、何どか なおしても カードでは ミミズ（つよく）・ウナギ・ソーセージに
// 見えた（ピンクがかった あかがねいろ・まるい はなさき・小さな 目・つるっと した つつ・下の ふちの クリームいろの 線）。
// v0.34.0 見なおし3（名前を かくした 絵の テスト）で 次の ように した:
//  - すがたは こどもと 同じ α の 形（ゆるく 1かい まいて くびの 上を のりこえ、しっぽは 手前で とがる）。こどもと おとなを ならべて
//    くらべやすく、なめらかな S字（ミミズの 形）から はなれる。あたまと くびは すこし もちあげて 左を 見る（高い アーチは 作らない）
//  - 色は ピンクや サーモンに よらない こい あかちゃいろ（黄土いろ よりの ちゃいろ）。せなかを こく、うろこの あみめを はっきり、
//    光の すじと うろこ 1まいずつの 小さな ひかりで つやつやの うろこ（見分けポイント 4）を 見せる
//  - あたまは ヘビの 形: 上が たいらで うすく、はなさきは まるい。上の 面に 大きな うろこ（板の ような うろこ）の うすい さかい線、
//    はっきりした 目と まるい ひとみ、まっすぐ とじた 口。口の きれこみから 小さな ふたまたの した（子どもにも ヘビと わかる しるし）
//  - くびの 列と 手前の しっぽは からだを こちらへ かたむけ、下の ふちに おなかの 板（よこの 線）と くろい 四角の まだらを 見せる
//  - 小さな くろい 点は 数を すくなく、でも カードで 見える 大きさに
const ratSnakeAdult = {
  box: [-55, -24, 32, 21],
  draw(ctx) {
    const M = spikeMemo('ratA4', () => snakeBody({
      // こどもの 芯の 点の 先の 5つだけ もちあげる（あたまと くびを じめんから すっと 上げる）
      ctrl: RAT.ctrl.map(([x, y, z], k) => (k < 5 ? [x, y + [4.2, 4.4, 3.6, 2, 0.4][k], z] : [x, y, z])),
      n: 200,
      // あたまは 上が たいらで うすく（高さは からだより ひくい）、あごで ほんの すこし はって、はなさきへ まるく すぼまる。
      // はばは くびと ほぼ 同じ（くびれない）
      wTab: [[0, 2.5], [0.01, 3.2], [0.025, 3.7], [0.045, 3.85], [0.065, 3.6], [0.09, 3.65], [0.2, 3.9], [0.82, 3.9], [0.89, 3.2], [0.955, 1.7], [1, 0.25]],
      hTab: [[0, 1.6], [0.01, 2.2], [0.025, 2.6], [0.045, 2.75], [0.065, 2.95], [0.09, 3.2], [0.2, 3.5], [0.82, 3.5], [0.89, 2.9], [0.955, 1.6], [1, 0.25]],
      noseCap: 0.8,
      tipCap: 2.2,
      pitch: 0.95,
      yaw: 0.04,
      upright: 0.07,
      // あたまは よこを こちらへ むけて 目・くちびる・口・したを 見せる。くびの 列（右へ）は からだを こちらへ かたむけて 下の ふちに おなかを 見せる
      // （手前の しっぽでも ためしたが、おなかが 見えるまで かたむけると しっぽが ねじれて 見えたので、しっぽは そのまま）
      roll: (t) => {
        const ramp = (x, x0, x1) => Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
        return -(0.45 + 0.57 * ramp(t, 0.05, 0.13)) * (1 - ramp(t, 0.3, 0.4));
      },
    }));
    const N = M.N;
    // もちあげた あたまの 下にも かげを おく（かげが はなれて いると ういて いる ことが わかる）
    groundShade(ctx, M, { maxLift: 7.5, alpha: 0.11, extra: [noseShade(M)] });
    snakeTongue(ctx, M, { th: PI / 2 + 0.42, len: 4.4, fork: 1.6, droop: 0.2 });
    drawBody(ctx, M, {
      front: [[146, 199]],
      // おなかの いたの 線は くろい まだらと あわせて ファスナーに 見えない こさに
      base: '#8a4222', edge: '#2a1006', belly: '#e6d0a4', bellyW: 0.92, scute: 'rgba(110,78,48,0.34)', net: 'rgba(40,12,2,0.4)', netW: 0.32, netPitch: 0.36, gloss: 0.3, dark: 0.34, headEnd: 9,
      paint: (c, a, b) => {
        // せなかは こく、わきは すこし あかるい（もようの ない あかちゃいろ）
        lineStripe(c, M, a, b, 0, 0.85, 'rgba(70,24,6,0.34)', { i0: 6 });
        // 小さな くろい 点を すこし（大きさ・間 ふぞろい。ならべない）
        const dots = [];
        const rnd = seeded(271);
        for (let u = 16; u < N * 0.9; u += 6 + rnd() * 8) {
          const th = (rnd() - 0.5) * 2.6;
          if (u > a - 2 && u < b + 2) spot(dots, M, u, th, 0.75 + rnd() * 0.5, 0.2 + rnd() * 0.12, '', 2710 + Math.round(u * 3), { k: 8 });
          else rnd();
        }
        fillAll(c, dots, '#140a06');
      },
      over: (c, a, b) => {
        // うろこ 1まいずつの 小さな ひかり（つやの ある うろこ）: せなかの 光の あたる がわに、うろこの 大きさの 小さな だえんを ちらす
        const gl = [];
        const rg = seeded(276);
        for (let u = 10; u < N - 8; u += 1.1 + rg() * 1.3) {
          const th = -M.side(Math.round(u)) * (0.1 + rg() * 0.75);
          const du = 0.32 + rg() * 0.22;
          if (u > a - 2 && u < b + 2) spot(gl, M, u, th, du, 0.12, '', 2760 + Math.round(u * 7), { k: 6, jit: 0.1 });
        }
        fillAll(c, gl, 'rgba(255,230,204,0.38)');
        // おなかの くろい 四角の まだら（ピアノの けんばんの よう）。おなかが 見える くびの 列だけ。
        // 同じ 大きさで ずらりと ならべると あしの 列や ファスナー（ヤスデ）に 見えたので、小さく 四角っぽく、大きさ・間を ふぞろいに、ところどころ ぬく
        const bl = [];
        const rb = seeded(274);
        for (const [u0, u1] of [[20, 34], [44, 60]]) {
          for (let u = u0 + rb() * 2; u < u1; u += 1.8 + rb() * 2.8) {
            const th = PI - M.side(Math.round(u)) * (0.5 + rb() * 0.36);
            const du = 0.42 + rb() * 0.55;
            const dt = 0.2 + rb() * 0.12;
            const skip = rb() < 0.25;
            if (!skip && u > a - 3 && u < b + 3) spot(bl, M, u, th, du, dt, '', 2740 + Math.round(u * 3), { jit: 0.05, k: 4, rot: (rb() - 0.5) * 0.3 });
          }
        }
        fillAll(c, bl, 'rgba(22,16,12,0.85)');
        // のりこえる からだの 下の くびに うすい かげ（こどもと 同じ）
        if (a < 46 && b > 40) spot(c, M, 44, 0.3, 2.6, 1.4, 'rgba(30,8,2,0.22)', 2630, { jit: 0.2 });
      },
    });
    // あたまの 上は すこし こい ちゃいろ（はなさきから くびの 手前まで）と、くちびるの 大きな うろこの うすい さかい線（ヘビの あたまの しるし）
    within(ctx, M.piece(0, 14), () => {
      spot(ctx, M, 5.4, 0, 5.6, 1.1, 'rgba(60,20,6,0.4)', 2750, { jit: 0.08 });
      const sg = M.side(5);
      // （あたまの 上の 面の 板の さかい線は 描かない。よこから 見た あたまでは ひびや きず、目の 上の 線は まゆげに 見えた）
      // くちびるの 大きな うろこ（6〜7まい。うしろほど 大きい）の うすい さかい線（ミミズの ふしと ちがって くちびるの 帯の 中だけ）
      for (const u of [1.6, 2.6, 3.7, 4.9, 6.2, 7.6]) stroke(ctx, [M.Sf(u, sg * (PI / 2 + 0.44)), M.Sf(u + 0.25, sg * (PI / 2 + 0.86))], 'rgba(90,50,30,0.45)', 0.2);
    });
    ratFace(ctx, M, '#c07a44', 1.45, 0.7, 0.62);
  },
};

// ---------- シロマダラ（もりの じめんに ねた ゆるい なみ。あたまは じめんに おいて 左へ。上から 多めに 見る） ----------
// もとに した 絵: シマヘビ（herp6.js。じめんに ねた なみ）。シマヘビの まっすぐな なみと ちがって、あたまの 手前に まがりを 1つ 足し、
// しっぽの 先は 手前へ くるりと まげる（ヘビの すがたが 5しゅるい 同じ 形に ならない ように）。
// 比率: 30〜70cm。ほそい からだ（はば ＝ 全長の 35ぶんの1 ほど）、しっぽは ながく ほそい。
// あたまは 上が ひらたく、くびより はっきり ひろい（上から 見ると わかる）。目は すこし 大きめで ひとみは たてに ほそい（見分けポイント）。
// 色: しろっぽい はいいろがかった ちゃいろの 地に、こげちゃの よこじまが たくさん（からだに 40ほど、しっぽに 15ほど）。
// よこじまは せなかで ひろく、わきへ いくほど ほそく なり、おなかまでは まわらない（輪には しない）。はば・間は ふぞろい（バーコードに しない）。
// あたまの 上は こい ちゃいろ。おなかは しろっぽい。うろこは なめらかで すこし つや。
// エラブウミヘビとの ちがい: ほそい・あたまが ひらたく ひろい・しっぽは まるく ほそい。サンゴヘビとの ちがい: あか・きいろが ない、あたまが ひらたく 目が 見える
const japaneseOddToothSnake = {
  group: 'colubrid', level: 3, similar: ['seaKrait', 'coralSnake', 'mamushi', 'eggEatingSnake'],
  box: [-79, -19, 88, 17],
  draw(ctx) {
    const M = spikeMemo('odd', () => snakeBody({
      ctrl: [
        [-76, 0.4, -6], [-69, 0.4, -4.4], [-62, 0, -1], [-55, 0, 5], [-47, 0, 11], [-37, 0, 14], [-27, 0, 11], [-20, 0, 3], [-14, 0, -7], [-6, 0, -14],
        [5, 0, -16], [16, 0, -11], [23, 0, -2], [29, 0, 8], [38, 0, 15], [50, 0, 16], [60, 0, 11], [67, 0, 4.4], [74, 0, 0], [80.4, 0, -2.2], [86, 0, -2.6],
      ],
      n: 230,
      // あたまは ひらたく（高さは からだより ひくい）、はばは くびより はっきり ひろい
      // （はじめ 全長の 35ぶんの1 の 太さで 横に 長い なみに したら、カードでは 糸の ように ほそく、あたまも 見えなかった。
      //   なみを 大きく して 絵を まとめ、太さは 30ぶんの1 ほどに した。エラブウミヘビ（18ぶんの1）とは まだ はっきり ちがう）
      // （v0.34.0 見なおし: あたまを すこし ひろく ひらたく した。からだと 同じ くらいの はばでは「ほそい からだに ひらたい あたま」が 見えなかった。
      //   しっぽの 先は じめんに ねた ゆるい カーブで ほそく とがらせる。先を 手前へ まげて いたら、ステッキの えや ぼうキャンディに 見えた）
      wTab: [[0, 3], [0.008, 4], [0.02, 4.7], [0.036, 4.8], [0.048, 4.1], [0.062, 3.1], [0.09, 3.1], [0.16, 3.7], [0.7, 3.7], [0.8, 3], [0.9, 1.6], [0.97, 0.6], [1, 0.2]],
      hTab: [[0, 1.3], [0.01, 1.9], [0.03, 2.15], [0.05, 2.3], [0.07, 2.7], [0.1, 2.9], [0.16, 3.4], [0.7, 3.4], [0.8, 2.8], [0.9, 1.5], [0.97, 0.6], [1, 0.2]],
      noseCap: 0.9,
      tipCap: 1.2,
      pitch: 1.0,
      yaw: 0.05,
      upright: 0.07,
      // あたまは よこを すこし こちらへ むけて、たての ひとみの 目を 見せる（上の ひらたい 面も 見える 角度）
      roll: (t) => -0.22 * (1 - Math.min(1, Math.max(0, (t - 0.06) / 0.05))),
    }));
    const N = M.N;
    groundShade(ctx, M, { maxLift: 1 });
    drawBody(ctx, M, {
      base: '#d8cbb3', edge: '#34281c', belly: '#efe8da', bellyW: 0.8, scute: 'rgba(120,100,70,0.35)', net: 'rgba(60,44,30,0.13)', netPitch: 0.4, gloss: 0.2, dark: 0.26, headEnd: 9,
      paint: (c, a, b) => {
        // こげちゃの よこじま: せなかを 中心に した だえん（わきへ いくほど ほそく なり、おなかの 手前で とぎれる）。
        // はば・間・かたむきは 1本ずつ ちがい、ふちは すこし がたつく。しっぽでは ほそく 間も せまく なる。
        // ところどころ せなかの 線で 左右が ずれる おび（splitK）や、となりの おびと せなかで つながる おび（joinK）を まぜる。
        // v0.34.0 見なおし2: 間が ほぼ そろって いて、カードでは バーコードや しまの ロープに 見えた。間は 平均の 0.6〜1.6ばいに ばらつかせる
        const bands = [];
        const rnd = seeded(282);
        const splitK = [5, 17, 29];
        const joinK = [10, 23];
        let prev = null;
        for (let u = 14, k = 0; u < N - 4; k++) {
          const tl = Math.max(0, (u / N - 0.72) / 0.28);
          const du = (1.1 + rnd() * 0.8) * (1 - 0.35 * tl);
          const th0 = (rnd() - 0.5) * 0.24;
          const dth = 1.5 + rnd() * 0.3;
          const rot = (rnd() - 0.5) * 0.3;
          const seed = 2810 + Math.round(u * 5);
          const gap = 3 * (0.6 + rnd()) * (1 - 0.4 * tl);
          if (u > a - 4 && u < b + 4) {
            if (splitK.includes(k)) {
              // せなかの 線で 左右に わかれ、手前がわの はんぶんが すこし うしろへ ずれる
              spot(bands, M, u, th0 - dth * 0.5, du, dth * 0.52, '', seed, { jit: 0.26, rot });
              spot(bands, M, u + du * 0.9, th0 + dth * 0.5, du * 0.9, dth * 0.52, '', seed + 1, { jit: 0.26, rot });
            } else spot(bands, M, u, th0, du, dth, '', seed, { jit: 0.26, rot });
            // せなかで となりの おびと つながる（せなかの まんなかに ほそい はし）
            if (prev && joinK.includes(k)) spot(bands, M, (prev + u) / 2, th0 * 0.5, (u - prev) / 2, 0.42, '', seed + 2, { jit: 0.2 });
          }
          prev = u;
          u += du * 2 + gap;
        }
        fillAll(c, bands, '#4a3426');
      },
    });
    const sg = M.side(5);
    within(ctx, M.piece(0, 16), () => {
      // あたまの 上の こい ちゃいろ（はなさきから くびの 手前まで）
      spot(ctx, M, 6, 0, 7, 1.3, 'rgba(78,54,38,0.85)', 2830, { jit: 0.08 });
      // うわくちびるの うすい 色
      const lip = [];
      for (let i = 1; i <= 11; i++) lip.push(M.S(i, sg * (PI / 2 + 0.36)));
      for (let i = 11; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.85)));
      shape(ctx, lip, 'rgba(244,236,220,0.55)', null);
    });
    // 口の 線（とじた 口。まっすぐ）
    within(ctx, M.piece(0, 20), () => stroke(ctx, [0, 3, 6, 9, 11].map((i) => M.S(i, sg * (PI / 2 + 0.34))), 'rgba(40,28,18,0.8)', 0.4));
    // すこし 大きめの 目。こうさいは うすい はいいろがかった きいろ、ひとみは たてに ほそい くろ
    // （v0.34.0 見なおし2: 目を 3わり 大きく、こうさいを あかるく した。こい こうさいでは たての ひとみが 見えなかった）
    // （大きく した ぶん すこし 上へ。口の 線に かからない ように）
    const [ex, ey] = headAt(M, 5.2, PI / 2 - 0.8);
    mEye(ctx, ex, ey, 1.85, { iris: '#d6d0a4', pupil: 'slit', pr: 0.36, ring: 'rgba(40,28,18,0.9)' });
    const [nx, ny] = headAt(M, 0.9, PI / 2 - 0.4);
    oval(ctx, nx, ny, 0.4, 0.32, '#2a1e14', null);
  },
};

// ---------- ヒバカリ（たんぼの あぜの 草の 間。あたまを すこし もちあげ、からだは ひろい U字。ななめ上から） ----------
// もとに した 絵: シマヘビ（herp6.js。あたまを すこし もちあげる・よこを 見せる あたま）。すがたは なみに せず、からだを 手前へ
// ふくらむ ひろい U字に して、あたまと しっぽを おくに おく（ほかの ヘビと 同じ 形に しない）。
// 比率: 40〜60cm の 小さく ほっそりした ヘビ（はば ＝ 全長の 28ぶんの1 ほど）。しっぽは 全長の 4ぶんの1。
// あたまは 小さく、くびより すこし ひろい だけ。目は まるい ひとみ。うわくちびるは うすい 色。
// 色: もようの すくない ちゃいろ（ごく 小さな こい 点が すこし）。うろこに すじ（キール）が あって つやが ない。
// 見分けポイント: 口の かどの クリームいろの だえんから、くびの 上へ ななめに のびる きいろっぽい すじ（ふちは こげちゃ）。
// 左右の すじは くびの 上で ほとんど あうが、わ（えり）には ならない。あたまの よこを こちらへ むけて はっきり 見せる。
// おなかは きいろっぽく、ふちに 小さな くろい 点の 列（下の ふちに のぞく）。
// シマヘビとの ちがい: 小さく ほそい・くろい すじが ない・あかい 目で ない。ヤマカガシとの ちがい: あか・くろの もようが なく、
// くびの きいろは よこの おびでは なく 口の かどからの ななめの すじ
// v0.34.0 見なおし2:
//  - まわりの 草の かぶ（4つ）を けした。白い ところに ういて、ヘビを 小さく する だけ だった（1つは とぐろの 中に あった）。
//    けした ぶん はこを ちぢめて ヘビを 大きく 描く
//  - くびの もようを かえた。こい ふちの ある たいらな きいろい はたが くびに そって のびて いて、くびに はった シールや
//    ラベルに 見えた。口の かどの 小さな クリームいろの だえんから、ほそい すじが あごの 線に 30度 ほどで うしろ上の
//    くびの 上へ あがる 形に し、ふちは ぼかした こげちゃに する。せなかの まんなかの 手前で とめる（左右が つながらない）
// v0.34.0 見なおし3（名前を かくした 絵の テスト）: すこし ミミズ・小枝・くつひもに 見えた（もようの ない ちゃいろの ほそい ひもに、
// くびと 同じ はばの あたま）。ほそい からだは そのまま、ヘビの しるしを 足した:
//  - あたまを くびより はっきり ひろく、上を たいらに。目を 大きく。うわくちびるを うすい 色に して 口の かどの だえんへ つなぐ
//    （まえは 口の 線の 下だけ うすかった）。口の きれこみから 小さな ふたまたの した
//  - くびの すじ（見分けポイント 1）を すこし 長く・ふとく・あかるく
//  - うろこの すじ（キール）を すこし こく（つやの ない ざらっと した はだ）、ごく 小さな こい 点を すこし 見える 大きさに
//  - 手前の 列を すこし こちらへ かたむけ、下の ふちに きいろっぽい おなかの 板と ふちの 小さな 点の 列を 見せる
const hibakari = {
  group: 'colubrid', level: 3, similar: ['fourLinedSnake', 'yamakagashi'],
  box: [-72, -24, 48, 15],
  draw(ctx) {
    const M = spikeMemo('hiba', () => snakeBody({
      // あたま（左おく。すこし もちあげて 左を 見る）→ くびを おろして 手前へ → 手前で 大きく まがって 右へ → 右で おくへ まわり、
      // しっぽは あたまの うしろの ほうへ もどる（上から 見て ⊃ の 形）
      ctrl: [
        [-66, 9, -10], [-59, 9.4, -9.4], [-52, 8.2, -8], [-46, 5, -5.6], [-41, 2, -2.4], [-36, 0.4, 1.4], [-29, 0, 6.4], [-19, 0, 11.4], [-6, 0, 14.6], [8, 0, 15],
        [21, 0, 12], [32, 0, 6], [39, 0, -1.6], [42, 0, -9.6], [39, 0, -17], [31, 0, -22.6], [20, 0, -25.4], [9, 0, -26], [-1, 0, -24.8], [-10, 0, -22.6], [-18, 0, -21.4],
      ],
      n: 210,
      // ほそい からだ（太さは くびから しっぽの 手前まで ほぼ 同じ。くびは からだより すこし ほそい だけ、あたまは くびより すこし ひろい）
      // （まえは まんなかが くびの 2ばい ちかく 太く、カードで シマヘビより 太い ヒルや オタマジャクシの 形に 見えた）
      // v0.34.0 見なおし3: あたまを くびより はっきり ひろく（くびと 同じ はばでは ミミズや ひもの 先に 見えた）、上を たいらに すこし うすく
      wTab: [[0, 2.1], [0.012, 2.9], [0.03, 3.45], [0.046, 3.5], [0.06, 2.9], [0.075, 2.45], [0.12, 2.6], [0.2, 2.7], [0.72, 2.7], [0.8, 2.3], [0.9, 1.3], [1, 0.25]],
      hTab: [[0, 1.5], [0.012, 2], [0.03, 2.35], [0.046, 2.4], [0.06, 2.3], [0.075, 2.25], [0.12, 2.45], [0.2, 2.5], [0.72, 2.5], [0.8, 2.15], [0.9, 1.25], [1, 0.25]],
      noseCap: 0.9,
      pitch: 0.86,
      yaw: 0.04,
      upright: 0.1,
      // あたまは よこを こちらへ むけて、口の かどから くびへの すじを 見せる。手前の 列も からだを すこし こちらへ かたむけて、
      // 下の ふちに きいろっぽい おなかと ふちの 小さな 点の 列を 見せる（ヘビの おなかの しるし。ひもや 小枝に 見えない ように）
      roll: (t) => {
        const ramp = (x, x0, x1) => Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
        return -0.72 * (1 - ramp(t, 0.08, 0.14)) - 1.1 * ramp(t, 0.1, 0.18) * (1 - ramp(t, 0.42, 0.52));
      },
    }));
    const N = M.N;
    groundShade(ctx, M, { maxLift: 2 });
    snakeTongue(ctx, M, { th: PI / 2 + 0.36, len: 3.8, fork: 1.3, droop: 0.22, w: 0.36 });
    drawBody(ctx, M, {
      // （うろこの すじ（キール）を すこし こく: つやの ない ざらっと した はだ。つるっと した 1色の つつは ミミズや くつひもに 見えた）
      base: '#7c5c40', edge: '#2e2014', belly: '#e2d29a', bellyW: 0.82, scute: 'rgba(110,90,50,0.3)', net: 'rgba(40,28,16,0.17)', netPitch: 0.38, keel: 'rgba(36,22,10,0.34)', gloss: 0.04, dark: 0.32, headEnd: 9,
      paint: (c, a, b) => {
        // せなかは すこし こく、わきは すこし うすい
        lineStripe(c, M, a, b, 0, 0.8, 'rgba(70,46,26,0.25)', { i0: 10 });
        // ごく 小さな こい 点（すこしだけ。ならべない）
        const dots = [];
        const rnd = seeded(293);
        for (let u = 18; u < N * 0.9; u += 4 + rnd() * 6) {
          const th = (rnd() - 0.5) * 2.6;
          if (u > a - 2 && u < b + 2) spot(dots, M, u, th, 0.45 + rnd() * 0.3, 0.11, '', 2930 + Math.round(u * 3), { k: 8 });
          else rnd();
        }
        fillAll(c, dots, 'rgba(36,22,10,0.62)');
      },
      over: (c, a, b) => {
        // おなかの ふちの 小さな くろい 点の 列（おなかの 色の 上に 描く。paint で 描くと おなかの 色に かくれた）。間は すこし ふぞろいに
        const bl = [];
        const rb = seeded(295);
        for (let u = 14; u < N * 0.8; u += 2.1 + rb() * 0.8) {
          for (const sg2 of [1, -1]) if (u > a - 2 && u < b + 2) spot(bl, M, u, sg2 * (PI - 0.7), 0.3, 0.09, '', 2950 + Math.round(u * 3) + sg2, { k: 8, jit: 0.1 });
        }
        fillAll(c, bl, 'rgba(40,30,16,0.6)');
      },
    });
    const sg = M.side(5);
    within(ctx, M.piece(0, 28), () => {
      // くちびるの うすい 色: うわくちびる（口の 線の 上の 帯。口の かどの だえんへ つながる）と したあご
      // （v0.34.0 見なおし3: まえは 口の 線の 下だけ うすく して いて、あたまが ちゃいろ 1色の ひもの 先に 見えた）
      const lip = [];
      for (let k = 0; k <= 8; k++) lip.push(M.Sf(1 + k * 0.95, sg * (PI / 2 + 0.06 + 0.08 * (k / 8) ** 2)));
      for (let k = 8; k >= 0; k--) lip.push(M.Sf(1 + k * 0.95, sg * (PI / 2 + 0.95)));
      shape(ctx, lip, 'rgba(236,222,170,0.72)', null);
      // うわくちびるの 大きな うろこの うすい さかい（ヘビの あたまの しるし）
      for (const u of [2, 3.3, 4.7, 6.2]) stroke(ctx, [M.Sf(u, sg * (PI / 2 + 0.1)), M.Sf(u + 0.2, sg * (PI / 2 + 0.34))], 'rgba(110,84,50,0.28)', 0.18);
      // 口の かどの クリームいろの だえんと、そこから うしろ上の くびの 上へ ななめに あがる ほそい すじ（先は せなかの 手前で とがって きえる）。
      // ふちは こげちゃを ひとまわり・ふたまわり 大きく うすく 重ねて ぼかす（こい 線で ふちどると シールに 見えた）
      // （はじめ はばを ひろく して からだに そわせたら、くびに そった 横長の きいろい はりがみに 見えた。
      //   v0.34.0 見なおし2: すじが ながく ねて いて はたに 見えたので、みじかい きょりで 急に 上へ あげる）
      // 形は 画面の 上で 決める: 口の かどに 小さな だえん、そこから あごの 線に 30度 で うしろ上へ あがる ほそい すじ（先へ ほそく とがる）
      // （つつの 表面の 角度で 決めると、くびの まがりで すじが 上の ふちに そって ねて しまい、はたや さんかくの シールに 見えた）
      const mc = M.Sf(8.4, sg * (PI / 2 + 0.34), false);
      const j0 = M.S(1, sg * (PI / 2 + 0.36));
      const j1 = M.S(8, sg * (PI / 2 + 0.36));
      const jl = Math.hypot(j1[0] - j0[0], j1[1] - j0[1]) || 1;
      const [dx, dy] = [(j1[0] - j0[0]) / jl, (j1[1] - j0[1]) / jl];
      const ra = 0.5; // あごの 線からの 角度（30度 ほど）
      const rx = dx * Math.cos(ra) + dy * Math.sin(ra);
      const ry = -dx * Math.sin(ra) + dy * Math.cos(ra);
      const c = [mc[0] + dx * 0.9, mc[1] + dy * 0.9 - 0.2];
      // だえんから すじへは はばを なめらかに ほそめる（ほうき星の 形。まるい 玉に ほそい ぼうを さすと マッチや かぎに 見えた）。
      // すじは あがる ほど すこし うしろへ ねる（くびに そう）
      const mark = (g) => {
        const L = [];
        const R = [];
        const len = 7.2;
        for (let k = 0; k <= 12; k++) {
          const f = k / 12;
          // まるい 頭から 先へ、はじめ 早く あとは ゆっくり ほそく なる（読点「、」の 形。まっすぐ ほそめると さんかくの はたに、
          // まるい 玉に ほそい ぼうを つけると ほねや マッチに 見えた）
          const w = 0.14 + 0.8 * (1 - f) ** 1.5 + g;
          const bend = 0.7 * f * f;
          const px = c[0] + rx * len * f + dx * bend;
          const py = c[1] + ry * len * f + dy * bend;
          L.push([px - ry * w, py + rx * w]);
          R.push([px + ry * w, py - rx * w]);
        }
        const e = L.length - 1;
        const tip = [(L[e][0] + R[e][0]) / 2 + rx * (0.6 + g * 2), (L[e][1] + R[e][1]) / 2 + ry * (0.6 + g * 2)];
        // まえの まるい はし（半だえん。すじの むきの うしろがわ）
        const cap = [];
        const w0 = 0.94 + g;
        for (let k = 1; k < 8; k++) {
          const a = (k / 8) * PI;
          cap.push([c[0] + ry * w0 * Math.cos(a) - rx * w0 * 1.15 * Math.sin(a), c[1] - rx * w0 * Math.cos(a) - ry * w0 * 1.15 * Math.sin(a)]);
        }
        return [...L, tip, ...R.reverse(), ...cap];
      };
      for (const [g, col] of [[0.34, 'rgba(56,32,14,0.32)'], [0.17, 'rgba(56,32,14,0.5)'], [0, '#f0e2a2']]) shape(ctx, mark(g), col, null);
    });
    // 口の 線（とじた 口。まっすぐ。口の かどは すじの だえんの ところ）
    within(ctx, M.piece(0, 20), () => stroke(ctx, [0, 2, 4, 6, 8].map((i) => M.S(i, sg * (PI / 2 + 0.36))), 'rgba(36,22,12,0.8)', 0.4));
    // 目は すこし 大きく（小さな 目は ミミズの ように 見えた）。こうさいは すこし あかるく して まるい ひとみを 見せる
    const [ex, ey] = headAt(M, 4.6, PI / 2 - 0.62);
    mEye(ctx, ex, ey, 1.5, { iris: '#7a5a3a', pupil: 'round', pr: 0.55, ring: 'rgba(30,20,10,0.9)' });
    const [nx, ny] = headAt(M, 0.8, PI / 2 - 0.4);
    oval(ctx, nx, ny, 0.4, 0.32, '#22160c', null);
  },
};

// ---------- エラブウミヘビ（うみべの じめんで やすむ。S字。しっぽの ひらたい 面を こちらへ。ななめ上から） ----------
// もとに した 絵: シマヘビ（herp6.js。じめんに ねた なみ）と オオアナコンダ（太い からだ・みじかい しっぽ）。
// 比率: 70〜150cm。太い まるい つつ（はば ＝ 全長の 16ぶんの1 ほど）。あたまは 小さく みじかく まるい（くびより ほそい くらい）、
// 目は 小さい。はなの あなは はなさきの よこ（ウミヘビの なかまだが 上には ない）。
// しっぽ: さいごの 1わり ほどが よこから おしつぶした たての オール（ひらたい 板）に なる。その 面を こちらへ むける。
// 色: あおっぽい はいいろ（わきは すこし うすい）に くろい おび。おびは せなかで ひろく、わきへ いくほど ほそく なり、
// おなかまでは まわらない（学名の「はんぶんの おび」）。おなかは きいろっぽい クリーム。おびの はば・間は すこし ふぞろい。
// オールの しっぽにも くろい おびが あり、先は くろい。うろこは なめらかで つやが ある。
// シロマダラとの ちがい: 太い・あたまが 小さい・あおっぽい はいいろ・オールの しっぽ。サンゴヘビとの ちがい: あか・きいろが ない・オールの しっぽ
// v0.34.0 見なおし2: 左おくの うみべの いわを けした。ヘビから はなれて ういて、いろでは パンや いも、かげ絵では あたまの よこの
// かたまりに 見えた（ヘビを いわに のせる 形は、まえに ためして どれも かげ絵で いわと ヘビが 1つに なった）。けした ぶん はこを ちぢめて ヘビを 大きく 描く
// v0.34.0 見なおし3: 名前を かくした テストで ウナギや さかなに 見えた（オールの しっぽと、まんなかだけ 太い くつしたの 形の からだ）。
// オールの しっぽは ほんものなので のこし、ほかを ヘビらしく: 小さく にぶい あたまを すこし もちあげ、まるい ひとみの 目・はなさきの
// よこの はなの あな・うわくちびるの うろこ・ちらりと 出した ふたまたの した。からだは くびの すぐ うしろから しっぽの 手前まで 同じ 太さ。
// くろい おびは からだを まく わ（せなかで ひろく、おなかの ふちで ほそく おわる）、下の ふちに きいろっぽい おなか、うろこの ならびと つや。
// 1つの 大きな まがりは ウナギや おたまじゃくしに 見えたので、ひくい なみを 2つ
//
// オールの いた（エラブウミヘビの しっぽ）の りんかく（絵の 座標）。つつの ふち（芯の i0 番め）から 上下へ なめらかに ふくらんで
// まんなかで つつの grow ばいの 高さに なり（grow = [上へ, 下へ]）、そこから 先へ また まるく ほそく なって、先は にぶく とがる
// （オールの 刃の 形）。返り値 = { out: りんかく, top: 上の ふち, bot: 下の ふち, cap, at(u, s): 板の 上の 点（s = -1 上 〜 1 下） }。
// つつの まま 高さを ふやして 板を こちらへ たおすと、たおす ところで りんかくに 段が 出て、つやの すじも のこって こん棒に 見えたので、
// 板は 画面の 上の たいらな 形と して 描く。
// v0.34.0 見なおし2: まえは 先まで 同じ 高さの まっすぐな ふちで、先に まるい くろい ふたを つけて いて、しまの くつしたや
// 切った ソーセージの はしに 見えた。上下 おなじに ふくらませた 木の 葉の 形は、かげ絵で しっぽの 先の 大きな あたま（ヘビが 2ひき
// つながった 形）に 見えたので、上の ふちは せなかの 線を ほぼ そのまま つづけ、下へ 大きく ふくらませる（ほんものも おなかがわが ふかい）。
// 高さは つつの 高さ（i0 の 輪切り）を もとに 決める（つつは 板の 下で ほそく なって かくれる ため）
function paddle(M, i0, [growT, growB]) {
  const N = M.N;
  const rows = [];
  const h0 = Math.hypot(M.upper[i0][0] - M.lower[i0][0], M.upper[i0][1] - M.lower[i0][1]) / 2 || 1;
  // 高さの 形（f = 0 つけね 〜 1 つつの おわり、1 より 先は 板の 先っぽ）: つけねから 先へ むけて なめらかに ひろがり
  // （はじめから かたむけると、板の つけねの りんかくに かどが 出た）、いちばん ひろい ところは 先の 近く。先は ひろく まるい
  // （オールの 水かきの 形。資料でも 先は まるい）。
  // （平行な ふちに まるい くろい ふたでは しまの くつしたや 切った ソーセージに、まんなかを ふくらませて 先を とがらせると
  //   かげ絵で 右むきの ヘビの あたまに 見えた。先へ ひろがる 形は あたまとも ソーセージとも ちがう）
  const fMax = 0.8;
  const tipF = 1.06;
  const g = (f, grow) => {
    if (f < fMax) {
      const s = f / fMax;
      return 1 + (grow - 1) * s * s * (3 - 2 * s);
    }
    const x = Math.min(1, (f - fMax) / (tipF - fMax));
    return grow * Math.sqrt(1 - x * x);
  };
  for (let i = i0; i <= N - 1; i++) {
    const U = M.upper[i];
    const L = M.lower[i];
    const m = [(U[0] + L[0]) / 2, (U[1] + L[1]) / 2];
    const h = Math.hypot(U[0] - L[0], U[1] - L[1]) / 2 || 1;
    const f = (i - i0) / (N - 1 - i0);
    rows.push({ m, ux: (U[0] - m[0]) / h, uy: (U[1] - m[1]) / h, hT: h0 * g(f, growT), hB: h0 * g(f, growB) });
  }
  const top = rows.map(({ m, ux, uy, hT }) => [m[0] + ux * hT, m[1] + uy * hT]);
  const bot = rows.map(({ m, ux, uy, hB }) => [m[0] - ux * hB, m[1] - uy * hB]);
  // 板の 先っぽ（つつの おわりより 先）: 芯の むきに そのまま のばし、同じ 高さの 形で とじる。上の ふち → 先 → 下の ふちの じゅん
  let len = 0;
  for (let k = 1; k < rows.length; k++) len += Math.hypot(rows[k].m[0] - rows[k - 1].m[0], rows[k].m[1] - rows[k - 1].m[1]);
  const e = rows[rows.length - 1];
  const p = rows[rows.length - 4].m;
  const tl = Math.hypot(e.m[0] - p[0], e.m[1] - p[1]) || 1;
  const tx = (e.m[0] - p[0]) / tl;
  const ty = (e.m[1] - p[1]) / tl;
  const capT = [];
  const capB = [];
  for (let k = 1; k <= 7; k++) {
    const f = 1 + ((tipF - 1) * k) / 7;
    const d = len * (f - 1);
    const c = [e.m[0] + tx * d, e.m[1] + ty * d];
    capT.push([c[0] + e.ux * h0 * g(f, growT), c[1] + e.uy * h0 * g(f, growT)]);
    capB.unshift([c[0] - e.ux * h0 * g(f, growB), c[1] - e.uy * h0 * g(f, growB)]);
  }
  const cap = [...capT.slice(0, -1), [e.m[0] + tx * len * (tipF - 1), e.m[1] + ty * len * (tipF - 1)], ...capB.slice(1)];
  // とちゅうの 点は となりの 行と まぜる（いちばん 近い 行に まるめると、おびの ふちが がたがたに なった）
  const at = (u, sgn) => {
    const x = Math.max(0, Math.min(rows.length - 1.001, u - i0));
    const k = Math.floor(x);
    const f = x - k;
    const pt = (r) => {
      const hb = sgn < 0 ? r.hT : r.hB;
      return [r.m[0] - r.ux * hb * sgn, r.m[1] - r.uy * hb * sgn];
    };
    const a = pt(rows[k]);
    const b = pt(rows[k + 1]);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  return { out: [...top, ...cap, ...bot.slice().reverse()], top, bot, cap, at };
}
// からだを まく おび（見えて いる 半分）: せなかで いちばん ひろく、わきへ ほそく なって、おなかの ふち（thMax）で とがって おわる。
// u0 = 芯の どこ、w0 = せなかでの はば（芯の 点の 数）、lean = わきへ いくほど うしろへ ずらす 量。見えない ところは 描かない。
// （v0.34.0 見なおし3: だえんの もよう（spot）で おびを 描くと、わきの とちゅうで まるく おわって「くし」の 歯や くつしたの しまに 見えた。
//   わの ように おなかの ふちまで まわして、からだを まく おびに 見せる）
function wrapBand(M, u0, w0, thMax, { lean = 0, seed = 1 } = {}) {
  const i = Math.max(0, Math.min(M.N - 1, Math.round(u0)));
  const [t0, t1] = M.visSpan(i, -thMax, thMax, 0.02);
  if (t1 - t0 < 0.05) return null;
  const rnd = seeded(seed);
  const n = 14;
  const L = [];
  const R = [];
  for (let k = 0; k <= n; k++) {
    const th = t0 + ((t1 - t0) * k) / n;
    const a = Math.atan2(Math.sin(th), Math.cos(th)); // 0 = せなかの まんなか
    const f = Math.min(1, Math.abs(a) / thMax);
    const w = w0 * (0.14 + 0.86 * Math.sqrt(Math.max(0, 1 - f ** 2.2))) * (1 + (rnd() - 0.5) * 0.14);
    const c = u0 + lean * Math.abs(a);
    L.push(M.Sf(c - w / 2, th, false));
    R.push(M.Sf(c + w / 2, th, false));
  }
  return [...L, ...R.reverse()];
}
const seaKrait = {
  group: 'elapid', level: 2, similar: ['japaneseOddToothSnake', 'coralSnake'],
  box: [-56, -16, 79, 22],
  draw(ctx) {
    const M = spikeMemo('krait5', () => snakeBody({
      // あたま（左 おく。すこし もちあげる）→ 手前へ まがる → おくへ まがる → 手前へ もどって しっぽ（手前を 右へ。オールの 面が こちらを むく）。
      // おくへ まがる 山は ひくく（v0.34.0 見なおし: 太い からだで 山を 大きく すると、かげ絵で しゃくとり虫の 1つの アーチに 見えた）
      // （v0.34.0 見なおし3: あたまを じめんから すこし もちあげる。じめんに ぴったり ねた よこがおは ウナギや さかなに 見えた）
      ctrl: [
        [-50, 2.4, -8], [-43, 2.6, -7.6], [-36.6, 2, -6], [-31, 0.8, -2.8], [-26, 0.1, 1.8], [-20, 0, 6.6], [-12, 0, 9.6], [-3, 0, 9], [4, 0, 4.6], [8.6, 0, -1.6],
        [13, 0, -7], [19.6, 0, -9.6], [26.4, 0, -8], [31, 0, -3], [34, 0, 4], [38.4, 0, 10.4], [45, 0, 14.4], [54, 0, 15.6], [64, 0, 15.6], [74, 0, 15.2],
      ],
      n: 190,
      // あたまは 小さく みじかい（くびより ほそい くらい）。からだは 太い まま しっぽの 手前まで。
      // しっぽの さいごは オールの 板（paddle）の 下に かくれるので、つつは 板の 先より ほそく とがらせて おく
      // （板が 先で ほそく なるので、つつの 太さの ままだと 板の 先から つつが はみだす）
      // v0.34.0 見なおし3: はなさきを まるく にぶく（先へ ほそく なる あたまは さかなの 顔に 見えた）。からだは くびの すぐ うしろで
      // 太さに たっし、しっぽの 手前まで 同じ 太さ（まんなかだけ 太い くつしたの 形に しない）
      wTab: [[0, 3], [0.012, 3.5], [0.03, 3.8], [0.05, 3.85], [0.07, 4.3], [0.1, 4.9], [0.14, 5.1], [0.82, 5.1], [0.88, 4.4], [0.95, 2.6], [1, 1.2]],
      hTab: [[0, 2.2], [0.012, 2.7], [0.03, 3], [0.05, 3.2], [0.07, 3.8], [0.1, 4.5], [0.14, 4.8], [0.82, 4.8], [0.88, 4.5], [0.95, 2.8], [1, 1.4]],
      noseCap: 1.05,
      tipCap: 0.8,
      // 見る 角度を すこし 上からに（真よこに ちかいと ウナギに 見えた。上から 見ると じめんに ねた ヘビの まがりが わかる）
      pitch: 1,
      yaw: 0.04,
      upright: 0.1,
      // あたまは よこを こちらへ むけて 目・はなの あな・口・したを 見せる。からだも すこし こちらへ かたむけて、
      // 下の ふちに きいろっぽい おなかを 見せる（おびが おなかの ふちで おわる ことも わかる）。オールの 板の 手前で もどす
      roll: (t) => {
        const ramp = (x, x0, x1) => Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
        return -0.85 * (1 - ramp(t, 0.07, 0.12)) - 0.65 * ramp(t, 0.08, 0.16) * (1 - ramp(t, 0.68, 0.76));
      },
    }));
    const N = M.N;
    // オールの いた（しっぽの さいごの 2わり ほど）: つつの 上に たいらな 板を かさねる。いちばん 高い ところ（先の 近く）は からだの 1.6ばい
    // （からだと 同じ 高さでは ただの しっぽに 見え、つけねを くびれさせると 先が ふくらんだ こぶに 見えた）
    const i0 = Math.round(N * 0.78);
    const P = spikeMemo('kraitPaddle5', () => paddle(M, i0, [1.2, 2.1]));
    // くろい おびの ならび（芯の 番号と はば）。はば・間は すこし ふぞろい（ウミヘビの おびは わりと そろうが、同じ くりかえしに しない）。
    // おびの まわりの はんい（dth）は 1.75 まで: それより ひろいと、おびの はしが つつの うらがわの まんなかを こえ、見える ふちへ
    // よせる とき 上と 下の ふちに わかれて おびの 形が おれかえり、ほそい すじや ひびわれに 見えた
    const bandList = [];
    {
      const rnd = seeded(302);
      for (let u = 12; u < N - 6; ) {
        const du = 1.3 + rnd() * 1;
        bandList.push({ u, du, dth: 1.6 + rnd() * 0.15, rot: (rnd() - 0.5) * 0.22, th0: (rnd() - 0.5) * 0.2, j: rnd() - 0.5 });
        u += du * 2 + 2 + rnd() * 3.4;
      }
    }
    // 板の かげも いっしょに（板の 下の じめん）
    // （もちあげた あたまの 下も いっしょに。とちゅうで 切ると かげの はしが とがって 見えた）
    groundShade(ctx, M, { maxLift: 3.2, alpha: 0.2, extra: [P.out.map(([x, y]) => [x + 1.6, y + 1.2]), noseShade(M)] });
    snakeTongue(ctx, M, { th: PI / 2 + 0.38, len: 4.2, fork: 1.5, droop: 0.2, color: '#7a1a2a' });
    drawBody(ctx, M, {
      // おなかの 板は はばが ひろい（ウミヘビの なかまでも エラブウミヘビは りくを はう ので ひろい）。きいろっぽい クリーム。
      // うろこの あみめを すこし こく（なめらかな うろこの ならび。のっぺり した つつは ウナギや くつしたに 見えた）
      base: '#8ea6be', edge: '#1e2a36', belly: '#e8d896', bellyW: 1.12, scute: 'rgba(120,104,60,0.4)', net: 'rgba(30,44,60,0.2)', netW: 0.3, netPitch: 0.34, gloss: 0.34, dark: 0.28, headEnd: 8,
      paint: (c, a, b) => {
        // わきは すこし うすい あお
        lineStripe(c, M, a, b, 1.75, 0.55, 'rgba(214,226,236,0.3)', { i0: 8 });
        lineStripe(c, M, a, b, -1.75, 0.55, 'rgba(214,226,236,0.3)', { i0: 8 });
        // くろい おび: からだを まく わの 見える 半分。せなかで ひろく、わきへ ほそく なって おなかの ふちで とがって おわる
        // （おなかは わたらない。学名の「はんぶんの おび」）。オールの 板の おびは あとで 板の 上に 描く
        const bands = [];
        for (const { u, du, j } of bandList) {
          if (u < i0 && u > a - 4 && u < b + 4) {
            const pb = wrapBand(M, u, du * 2.1, 2.3, { lean: j * 0.5, seed: 3010 + Math.round(u * 5) });
            if (pb) bands.push(pb);
          }
        }
        fillAll(c, bands, '#15181c');
      },
    });
    // オールの いた: たいらな 1色（つけねで つつの 色に とけこむ）に、上下 いっぱいの くろい おび。先は くろい（板の 一部と して）。
    // （つつと 同じ つやと まるみの かげを つけると、ひらたい 板では なく ふくらんだ こん棒や ソーセージの 先に 見えた）
    const [bx0] = P.top[0];
    const [bx1] = P.top[Math.min(P.top.length - 1, 10)];
    shape(ctx, P.out, lgrad(ctx, bx0, 0, bx1, 0, ['rgba(142,166,190,0)', '#8ea6be']), null);
    // 板を よこぎる ふちの 線（上 → 下）。まんなかが 先の ほうへ すこし ふくらむ 弓なりに して、板の まるい 形に そわせる
    // （まっすぐ たての 線を ならべると しまの くつしたに 見えた）
    const across = (u, lean, back) => {
      const out = [];
      for (const sv of [-1.2, -0.6, 0, 0.6, 1.2]) out.push(P.at(u + 1.1 * (1 - Math.min(1, sv * sv)) + lean * sv, sv));
      return back ? out.reverse() : out;
    };
    // くろい 先は 板の さいごの 1わり すこし（ひろく ぬると 先に まるい くろい ふたを かぶせた ように 見えた）
    const tipU = N - 1 - Math.round((N - 1 - i0) * 0.12);
    within(ctx, P.out, () => {
      for (const { u, du, j } of bandList) {
        if (u < i0 || u + du * 1.6 > tipU - 2.5) continue;
        const w = du * 1.6;
        shape(ctx, [...across(u, j * 0.7, false), ...across(u + w, j * 0.7 + 0.3, true)], '#15181c', null);
      }
      // くろい 先（板の 先っぽ。前の ふちは ほかの おびと 同じ 弓なり）
      const k = tipU - i0;
      shape(ctx, [...P.top.slice(k), ...P.cap, ...P.bot.slice(k).reverse(), ...across(tipU, 0.2, true)], '#15181c', null);
      // 上と 下の ふちに うすい いろの ほそい へり（たいらな ひれの ふちに 見せる）
      stroke(ctx, P.top.slice(4), 'rgba(214,228,238,0.75)', 1.2);
      stroke(ctx, P.bot.slice(4), 'rgba(214,228,238,0.75)', 1.2);
      stroke(ctx, [P.top[P.top.length - 1], ...P.cap, P.bot[P.bot.length - 1]], 'rgba(160,180,198,0.6)', 1);
    });
    stroke(ctx, [...P.top, ...P.cap, ...P.bot.slice().reverse()], '#1e2a36', 0.6);
    const sg = M.side(5);
    within(ctx, M.piece(0, 18), () => {
      // あたまの 上の こい もよう（ひかえめに）
      spot(ctx, M, 5, 0, 5, 1.1, 'rgba(40,52,66,0.45)', 3020, { jit: 0.15 });
      // うわくちびるの うすい 色
      const lip = [];
      for (let i = 1; i <= 8; i++) lip.push(M.S(i, sg * (PI / 2 + 0.4)));
      for (let i = 8; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.95)));
      shape(ctx, lip, 'rgba(236,230,200,0.5)', null);
    });
    within(ctx, M.piece(0, 20), () => {
      stroke(ctx, [0, 2, 4, 6, 8].map((i) => M.S(i, sg * (PI / 2 + 0.38))), 'rgba(20,28,36,0.8)', 0.4);
      // うわくちびるの 大きな うろこの うすい さかい（ヘビの あたまの しるし。さかなには ない）
      for (const u of [1.8, 3, 4.4, 5.9]) stroke(ctx, [M.Sf(u, sg * (PI / 2 + 0.06)), M.Sf(u + 0.2, sg * (PI / 2 + 0.36))], 'rgba(40,56,72,0.3)', 0.2);
    });
    // 小さな 目（小さい ままで、こうさいを すこし あかるく して まるい ひとみを 見せる。まっくろな 点だと さかなの 目に 見えた）
    const [ex, ey] = headAt(M, 4, PI / 2 - 0.55);
    mEye(ctx, ex, ey, 1.15, { iris: '#56606e', pupil: 'round', pr: 0.55, ring: 'rgba(14,18,24,0.9)' });
    // はなの あなは はなさきの よこ
    const [nx, ny] = headAt(M, 0.9, PI / 2 - 0.15);
    oval(ctx, nx, ny, 0.42, 0.34, '#141a20', null);
  },
};

// ---------- サンゴヘビ（トウブサンゴヘビ。もりの じめん。ゆるい S字で、みじかい しっぽは うしろへ ながして 先を とがらせる。すこし 上から） ----------
// もとに した 絵: ヤマカガシ（herp3.js。からだを まく 輪の 描き方）と シマヘビ（herp6.js。じめんに ねた ヘビ）。
// 比率: 50〜80cm。ほそめの まるい つつ（はば ＝ 全長の 24ぶんの1 ほど）。しっぽは みじかい（全長の 1わり ちょっと）。
// あたまは 小さく まるく 先が まるい。くびより ひろく ない（くびれが ない）。目は とても 小さい まるい ひとみ。
// もよう（からだを ぐるりと まく 輪）: ひろい あか と ひろい くろ の 間に、ほそい きいろ（あかは きいろに となりあう:
// あか・きいろ・くろ・きいろ・あか…）。あかの 輪には 小さな くろい てんてん。しっぽは くろと きいろだけ（あかが ない）。
// あたま: はなさきから 目の すぐ うしろまで くろ、その うしろに ひろい きいろの おび、つぎに くびの さいしょの くろい 輪。
// 輪の はばは 1本ずつ すこし ちがう（バーコードに しない）。うろこは なめらかで つやが ある。
// シロマダラとの ちがい: あか・きいろ・くろの 輪、あたまが 小さく はなさきが くろい。エラブウミヘビとの ちがい: ほそい・あかと きいろ・まるい しっぽ
// v0.34.0 見なおし2:
//  - まわりの おちばを けした。ヘビに ふれる 葉や 外へ 出た 葉の えが、かげ絵（あてっこの さいしょの ヒント）で 葉の ついた
//    小えだや つるに 見え、いろでは 白い ところに ういて ちる 葉に 見えた。ヘビが かげ絵の 中で ただ 1つの ながい 形に なる ように する
//  - しっぽの 先を からだの 上へ まいて もどす 形を やめた。くろと きいろの 輪の まるい 先が、くろい はなさきに きいろい おびの
//    あたまと そっくりで、あたまが 2つ ある ヘビや、どちらが あたまか わからない 絵に 見えた。しっぽは ひくく うしろへ ながし、ほそく とがらせる
const coralSnake = {
  group: 'elapid', level: 2, similar: ['japaneseOddToothSnake', 'seaKrait', 'cornSnake'],
  box: [-61, -20, 74, 16],
  draw(ctx) {
    const M = spikeMemo('coral', () => snakeBody({
      ctrl: [
        [-58, 0, 12], [-50, 0, 11], [-42, 0, 8], [-35, 0, 3], [-30, 0, -4], [-24, 0, -11], [-14, 0, -16], [-2, 0, -17], [9, 0, -13], [16, 0, -6],
        [20, 0, 2], [26, 0, 9], [35, 0, 14], [45, 0, 15.6], [55, 0, 13.6], [63, 0, 9.6], [70, 0, 6.4],
      ],
      n: 200,
      // あたまは 小さく まるい（くびより ひろく ない）。からだは しっぽの 手前まで 同じ 太さ、しっぽは みじかく 先へ ほそく とがる
      // （先を まるく 太い まま おわらせると、くろい 先が もう1つの あたまに 見えた）
      wTab: [[0, 2.2], [0.012, 2.8], [0.03, 3.05], [0.05, 3.1], [0.07, 3.2], [0.12, 3.5], [0.2, 3.6], [0.84, 3.6], [0.9, 2.8], [0.96, 1.3], [1, 0.22]],
      hTab: [[0, 1.8], [0.012, 2.4], [0.03, 2.7], [0.05, 2.9], [0.07, 3], [0.12, 3.3], [0.2, 3.4], [0.84, 3.4], [0.9, 2.7], [0.96, 1.2], [1, 0.22]],
      noseCap: 1.05,
      pitch: 0.9,
      yaw: 0.04,
      upright: 0.08,
      roll: (t) => -0.36 * (1 - Math.min(1, Math.max(0, (t - 0.06) / 0.05))),
    }));
    const N = M.N;
    groundShade(ctx, M, { maxLift: 1, alpha: 0.16 });
    // 輪の ならび（芯の 番号。あたまから）: くろい はなさき → きいろい おび → くろ → [きいろ・あか・きいろ・くろ] のくりかえし → しっぽは くろ と きいろ
    const black = '#141110';
    const yellow = '#f2d23a';
    const reds = [];
    const blacks = [[0, 6.4]];
    const yellows = [[6.4, 5.6]];
    {
      const rnd = seeded(321);
      let u = 12;
      const tail0 = N * 0.87;
      let k = 0;
      while (u < N - 1) {
        if (u < tail0) {
          const bw = 6.2 + rnd() * 1.8;
          blacks.push([u, bw]);
          u += bw;
          const y1 = 1.5 + rnd() * 0.6;
          yellows.push([u, y1]);
          u += y1;
          const rw = 7.4 + rnd() * 2.2;
          if (u + rw < tail0) {
            reds.push([u, rw]);
            u += rw;
            const y2 = 1.5 + rnd() * 0.6;
            yellows.push([u, y2]);
            u += y2;
          } else {
            // しっぽは くろと きいろだけ（あかが ない）
            const y2 = 2.6 + rnd() * 0.6;
            yellows.push([u, y2]);
            u += y2;
          }
        } else {
          const bw = 3.4 + rnd() * 1.2;
          blacks.push([u, Math.min(bw, N - 1 - u)]);
          u += bw;
          const yw = 2.4 + rnd() * 0.6;
          if (u < N - 3) yellows.push([u, yw]);
          u += yw;
        }
        k++;
      }
    }
    drawBody(ctx, M, {
      base: '#d23a26', edge: '#1a0e0a', belly: null, net: 'rgba(40,10,6,0.12)', netPitch: 0.36, gloss: 0.38, dark: 0.28, headEnd: 7,
      paint: (c, a, b) => {
        const near = ([u, w]) => u + w > a - 2 && u < b + 2;
        // はなさきの まるい ふたと しっぽの 先は 輪の 外なので、そこだけ まとめて くろく ぬる
        if (a === 0) shape(c, M.piece(0, 6), black, null);
        if (b === N - 1) shape(c, M.piece(N - 5, N - 1), black, null);
        // 輪の ふちは みな 同じ かたむき（bend）に そろえる（1本ずつ かえたら、きいろと くろの さかいに あかい 細い すきまが 出た）。
        // ふぞろいは 輪の はばで つける。きいろは となりの くろの 下まで すこし のばして すきまを ふさぐ
        for (const [u, w] of yellows) if (near([u, w])) ring(c, M, u - 0.3, w + 0.6, yellow, { bend: 0.3 });
        for (const [u, w] of blacks) if (near([u, w])) ring(c, M, u, w, black, { bend: 0.3 });
        // あかの 輪の 小さな くろい てんてん（せなかに 多い）
        const dots = [];
        const rnd = seeded(331);
        for (const [u, w] of reds) {
          for (let j = 0; j < 9; j++) {
            const du = u + 0.8 + rnd() * (w - 1.6);
            const th = (rnd() - 0.5) * 2.8;
            if (near([u, w])) spot(dots, M, du, th, 0.28 + rnd() * 0.18, 0.09, '', 3310 + Math.round(du * 11) + j, { k: 8 });
          }
        }
        fillAll(c, dots, 'rgba(20,14,12,0.75)');
      },
    });
    const sg = M.side(4);
    // 口の 線（くろい はなさきの 上で 見える ように すこし あかるい 線。まっすぐ）
    within(ctx, M.piece(0, 10), () => stroke(ctx, [0, 2, 4, 6].map((i) => M.S(i, sg * (PI / 2 + 0.36))), 'rgba(110,96,86,0.7)', 0.35));
    // とても 小さな 目（くろい あたまの 上で つやの 点が 見える）
    const [ex, ey] = headAt(M, 3.6, PI / 2 - 0.62);
    mEye(ctx, ex, ey, 0.85, { iris: '#2a2220', pupil: 'round', pr: 0.6, ring: 'rgba(120,104,92,0.8)' });
  },
};

export const SPECIES = {
  kuroiwaGecko,
  okinawaTreeLizard,
  greenAnole,
  jacksonsChameleon,
  tokayGecko,
  japaneseRatSnake,
  japaneseOddToothSnake,
  hibakari,
  seaKrait,
  coralSnake,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  kuroiwaGecko: [[-44, -6], [11.5, 4.4], [-79, -8], [-48, 15]],
  okinawaTreeLizard: [[-58, -17], [-47, 0], [-41, -4], [-82, -12.5]],
  greenAnole: [[-74, -1], [-87, -15], [-42, 0]],
  jacksonsChameleon: [[-66, -21.4], [-32, -29.4], [6, -28]],
  tokayGecko: [[-30, 2], [-76, -8], [-56, 19], [27, 7.5]],
  japaneseRatSnake: [[6.4, -19], [-41, -0.6], [-32, 0.8], [26.4, -9], null],
  japaneseOddToothSnake: [[-34, 10], [-72, -1.2], [-54, 2]],
  hibakari: [[-54.5, -11.2], [-6, 7.4], [30, -20]],
  seaKrait: [[-12, 6], [66, 10], [-42, -6]],
  coralSnake: [[-2, -14], [-55.5, 11.4], [-47.5, 9.8], [-40.5, 6.4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵: ジムグリの おとな（見分けポイントの 番号は 0から。5ばんめ ＝ 4 は おとなの 絵だけ）
japaneseRatSnake.alt = { ...ratSnakeAdult, marks: [[2, -37, -1.2], [3, 26.4, -9], [4, 15.8, -19.6]] };
