// catalog/herp6.js — はちゅうるい・りょうせいるいの ずかん画（v0.31.0 で 足した 10種: トカゲ 6・ヘビ 4）。きまりは catalog/herp.js の 先頭。
// 組み方は OKを もらって いる 近い 種類から:
//   トカゲ ← herp2.js（ヒョウモントカゲモドキ・ニホントカゲ・グリーンイグアナ・エリマキトカゲ・コモドオオトカゲ。blob の ひとつづきの りんかく、
//            あしは 関節の 列、むこうがわの あしは 先に こい 色）、
//   ヘビ   ← herp3.js（立体の つつ snakeBody / drawBody。ななめ上から 見た じめんの ヘビ）。
// とげ・とさか・ひれは からだの りんかくの 一部として 作る（spiky / sail。べつの 形を のせると つけねに 線と すきまが 出る ため）。
// 口は とじて おだやかに。口が 見分けポイントの ものだけ れいがい（アオジタトカゲの した・ブラックマンバの くろい 口の 中）。

import {
  PI, ell, shape, stroke, trace, disc, oval, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, snake,
} from '../draw.js';
import { groundShadow, claw, pebbles } from './dino.js';

// ---------- 部品（herp2.js から うつした もの。herp2.js では ファイルの 中だけの 部品なので ここに うつした） ----------

// ふちの ある 太い 線（herp2.js の tube と 同じ）
function tube(ctx, pts, w, fill, edge, ew = 0.35) {
  stroke(ctx, pts, edge, w + ew * 2);
  stroke(ctx, pts, fill, w);
}

// あしさき（ゆびを 扇形に ひろげる。herp2.js の foot と 同じ）。fan = [[角度(度), 長さ], …]（0 = 右、90 = 下、180 = 左）
function foot(ctx, base, fan, w, fill, edge, { nail = 0, nailFill = '#2a2018', bend = 0.12 } = {}) {
  const [bx, by] = base;
  for (const [deg, len] of fan) {
    const a = (deg * PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const mid = [bx + ux * len * 0.5 - uy * len * bend * (ux < 0 ? -1 : 1), by + uy * len * 0.5 + Math.abs(ux) * len * bend * 0.4];
    const tip = [bx + ux * len, by + uy * len];
    tube(ctx, [[bx, by], mid, tip], w, fill, edge, 0.3);
    if (nail > 0) claw(ctx, tip, a + (ux < 0 ? -0.25 : 0.25), nail, Math.max(0.5, w * 0.6), nailFill, 'rgba(20,14,8,0.7)', ux < 0 ? -0.3 : 0.3);
  }
}

// ふぞろいな まだら（herp2.js の blotches と 同じ）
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
      const rx = rx0 + rnd() * (rx1 - rx0);
      const ry = ry0 + rnd() * (ry1 - ry0);
      const rot = (rnd() - 0.5) * 1.2;
      const e = ell(x, y, rx, ry, 9, rot).map(([px, py]) => [px + (rnd() - 0.5) * rx * 0.45, py + (rnd() - 0.5) * ry * 0.45]);
      shape(ctx, e, color, null);
    }
  });
}

// 芯（[x, y] の 列）の 上の 高さ（herp2.js の along と 同じ）
function along(pts, x) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    if ((x >= ax && x <= bx) || (x <= ax && x >= bx)) return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
  }
  return x < pts[0][0] ? pts[0][1] : pts[pts.length - 1][1];
}

// ながい 部分（くび・どう・しっぽ）を blob の 部品に（herp2.js の tailParts と 同じ）。widths は 芯の はじめ→おわりに 等間かくの 太さ（直径）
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

// しっぽの こい おび（herp2.js の tailBands と 同じ。はば・間・かたちを ふぞろいに、ところどころ 切れる）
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
    const j = () => (rnd() - 0.5) * 1.2;
    const top = [p[0] - nx * h + tx * j(), p[1] - ny * h + ty * j()];
    const midA = [p[0] + tx * j(), p[1] + ty * j()];
    const bot = [p[0] + nx * h, p[1] + ny * h];
    const bot2 = [q[0] + mx * h, q[1] + my * h];
    const midB = [q[0] + ux * j(), q[1] + uy * j()];
    const top2 = [q[0] - mx * h + ux * j(), q[1] - my * h + uy * j()];
    if (rnd() < broken) {
      shape(ctx, [top, midA, midB, top2], color, null);
      shape(ctx, ell((bot[0] + bot2[0]) / 2, (bot[1] + bot2[1]) / 2 - ny * h * 0.3, (q[0] - p[0]) * 0.4 + 0.6, h * 0.3, 8), color, null);
    } else shape(ctx, [top, midA, bot, bot2, midB, top2], color, null);
    t += bw + (gap[0] + rnd() * (gap[1] - gap[0])) / L;
  }
}

// blob の りんかく（herp2.js の bodyLine と 同じ。はじめと おわりの 点が ちかすぎると 小さな こぶが 出るので ぬく）
function bodyLine(parts, opt) {
  const o = blob(parts, opt);
  const n = o.length;
  if (n > 8 && Math.hypot(o[n - 1][0] - o[0][0], o[n - 1][1] - o[0][1]) < 1.2) return o.slice(0, n - 1);
  return o;
}

// むこうがわの あし（blob の all: true の 形）を こい 色で ぬる（herp2.js の farFill と 同じ）
function farFill(ctx, parts, fill, edge, k = 2.2, step = 0.5) {
  for (const s of blob(parts, { k, step, all: true })) shape(ctx, s, fill, edge, 0.45);
}

// ---------- 部品（この ファイルで 作った もの） ----------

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

// からだの 上の とげ（はだから つき出た 円すい）。つけねは はだの 色に とけ、先へ うすい 色。
// 光の あたらない がわ（右下）に かげを つけ、ふちの 線は 2辺だけ（つけねに 線を 出さない）
function thorn(ctx, x, y, ang, len, w, { fill = '#d8c090', shade = 'rgba(60,40,20,0.35)', edge = 'rgba(60,40,20,0.6)', base = null, ew = 0.25 } = {}) {
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const nx = -uy;
  const ny = ux;
  const tip = [x + ux * len, y + uy * len];
  const p0 = [x + nx * w, y + ny * w];
  const p1 = [x - nx * w, y - ny * w];
  shape(ctx, [p0, [...tip, 1], p1], base ? lgrad(ctx, x, y, tip[0], tip[1], [base, fill]) : fill, null);
  // かげの がわ: 光（左上）から とおい ほうの 半分
  const far = nx * -0.45 + ny * -0.89 < 0 ? p0 : p1;
  shape(ctx, [[x, y], [...tip, 1], far], shade, null);
  stroke(ctx, [p0, tip, p1], edge, ew, false);
}

// ---------- ヘビの 部品（herp3.js から うつした もの。herp3.js では ファイルの 中だけの 部品なので、そのまま ここに うつした） ----------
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
// tangle = りんかくの 小さな 輪を けす ときに さがす はんい（点の 数。この ファイルで 足した。エメラルドツリーボアでは えだを こえる ところが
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
// net = せなかの うろこの あみめ、keel = うろこの すじ（つやの ない うろこ）、gloss = せなかの つや（つるつるの うろこ）。
// between = おくの からだと 手前の からだの あいだに 描く もの（この ファイルで 足した。エメラルドツリーボアの えだ: とぐろの むこうがわ → えだ → 手前がわ）。
// fullMain = さきに からだ ぜんぶを 1つの りんかくで ぬる（この ファイルで 足した。front の 区間を のぞいて ぬると、まきの 下の おれかえりで
// どちらにも ぬられない すきまが できた）。
// over(c, a, b) = うろこの あみめの あとに 描く もよう（この ファイルで 足した。エメラルドツリーボアの 白い もようの 上に あみめが のると、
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
    // ふち（切った はしには 線を ひかない）。cutTrim = 切った はしの 手前 何点で 線を とめるか（この ファイルで 足した。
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

// ---------- フトアゴヒゲトカゲ（真横・左むき・4本あしで ひくく 立ち、あたまを すこし あげる） ----------
// 資料の 数字: 全長 40〜50cm、しっぽは あたまから おしりまでと 同じ くらい（全長の はんぶん）。あたまは 大きな くさび形
// （あたまから おしりまでの 4ぶんの1）で、うしろが ひろく はなさきは まるい。からだは ずんぐりと はばが ひろく ひらたい
// （よこから見て ひくく ふかい だえん）。あしは みじかめで がっしり、ゆびに つめ。
// 絵の 比: はなさき x = -96、耳 x = -72（あたま 24）、おしり x = -4（あたまから おしりまで 92）、しっぽの 先 x = 96（しっぽ 100）。
// どうの ふかさ 21（あたまから おしりまでの 4ぶんの1 より すこし 小さい）。
// 見分け: のどの 下の ふくろ（ひげ）は くびより すこし ふくらみ、下と 前へ むいた みじかい とげが びっしり（おだやかな ときの 色＝からだと 同じ）。
// あたまの うしろの ふちに とげの 列、あごの 線（口の かど → 耳）に とげ、からだの よこ（せなかと わきの さかい）に とげが 1列。
// せなかは わりあい なめらか（モロクトカゲとの ちがい）。えりまきは ない（エリマキトカゲとの ちがい）
const BEARD = (() => {
  const G = 31;
  // あしは がっしり（グリーンイグアナ・コモドオオトカゲの 組み方: かたから 上うでが 外・下へ 出て ひじが うしろへ とがり、まえうでは 前・下へ。
  // うしろあしは ももが 前・下へ 出て ひざが 前へ とがり、すねは うしろ・下へ）。
  // （v0.31.0 見なおし: はじめ まえあしを x = -51、うしろあしを x = -12 に つけたら、ひじと ひざが まんなかへ よって
  //   あしの あいだの どうが 23 しか なく、くびが ながい トカゲが 4つの みじかい ミトンで 立つ 形に 見えた。
  //   まえあしは 耳の すぐ うしろ（かた x = -58）、うしろあしは こし（x = -6）に つけ、あいだの どうを 52（あたまの 2ばい）に した。
  //   あしは 太さを へらして ひじ・ひざの まがりが 見える ように した）
  const nearF = [[-58, 12, 5.2], [-49.6, 22.4, 3.2], [-56.4, 28.6, 2.4]];
  const farF = [[-52, 10, 4.4], [-43.6, 20.4, 2.8], [-47.6, 27.2, 2.1]];
  const nearH = [[-6, 11, 7], [-19.4, 20.4, 3.8], [-10, 28.4, 2.6]];
  const farH = [[0, 9, 6], [-11, 18.8, 3.3], [-2.4, 26.8, 2.3]];
  // くび → どう → しっぽ（1本の 芯）。どうは こし（x = -6）まで ふかい まま、しっぽは こしの うしろで じめんへ おりる
  const spine = [[-73, 3], [-60, 4.4], [-44, 5.4], [-26, 6.2], [-10, 7.6], [2, 9.4], [16, 14.6], [32, 21.4], [50, 26.2], [72, 28.2], [96, 28.6]];
  // どうは ふかく ずんぐり（いちばん ふかい ところ 25.6。せなかが すこし まるく もりあがる。こしの 前まで ふかさを たもつ）。しっぽの つけねは 太い
  const spineW = [16.4, 21.4, 24.2, 25.4, 25.6, 24.6, 22, 17, 13, 10.2, 8.2, 6.4, 4.8, 3.2, 1.6, 0.4];
  return {
    G, nearF, farF, nearH, farH, spine, spineW,
    body: [
      { e: [-80, 0.4, 10.2, 8.6, -0.14] }, // あたまの うしろ（ほお・あごの はりだしで ひろい）
      { c: [-82, 1.2, 7, -94.4, 4, 3.3], k: 3 }, // はなづら（くさび形に ほそく）
      { e: [-95.6, 4.4, 2.6, 2.8, 0], k: 1 }, // はなさき（まるい）
      { e: [-85.6, 7.8, 10.6, 3.1, 0.08], k: 2 }, // した あご
      { e: [-76.4, 11, 10.6, 6.6, 0.14], k: 3 }, // のどの ふくろ（ひげ。くびより すこし ふくらむ）
      { e: [-84.2, -4, 3.9, 1.6, -0.12], k: 1.4 }, // 目の 上の でっぱり
      ...tailParts(spine, spineW, { n: 30, k0: 4, k1: 0.4 }),
      ...chain(nearF, 2),
      ...chain(nearH, 2.2),
    ],
    far: [...chain(farF, 1.8), ...chain(farH, 2)],
  };
})();
// とげを 入れた りんかく（形は きまって いるので 1回だけ 作る）
const spikeStore = new Map();
function spikeMemo(key, make) {
  if (!spikeStore.has(key)) spikeStore.set(key, make());
  return spikeStore.get(key);
}
const beardedDragon = {
  group: 'agama', level: 2, similar: ['frilledLizard', 'thornyDevil', 'tuatara', 'rainbowAgama'],
  box: [-98, -12, 97, 37],
  draw(ctx) {
    const edge = '#5a4226';
    const skin = '#c4a26c';
    const farC = '#9a7c4e';
    const B = BEARD;
    groundShadow(ctx, -68, 66, B.G + 0.4);
    const toeOpt = { nail: 1.3, nailFill: '#3a2c1c', bend: 0.1 };
    // むこうがわの ゆびと あし（こい 色）
    foot(ctx, [B.farF[2][0], B.farF[2][1]], [[106, 3.8], [132, 4.8], [158, 5.2], [184, 4.8], [208, 3.4]], 1.05, farC, edge, toeOpt);
    foot(ctx, [B.farH[2][0], B.farH[2][1]], [[22, 4.4], [46, 5.8], [70, 7], [98, 6], [126, 3.8]], 1.1, farC, edge, toeOpt);
    farFill(ctx, B.far, farC, edge, 2.2, 0.5);
    // てまえの ゆび（うしろあしは 4ばんめの ゆびが いちばん 長い）
    foot(ctx, [B.nearF[2][0], B.nearF[2][1]], [[100, 4.8], [126, 6.2], [152, 6.8], [178, 6.2], [204, 4.4]], 1.3, skin, edge, toeOpt);
    foot(ctx, [B.nearH[2][0], B.nearH[2][1]], [[14, 5.6], [38, 7.6], [62, 9.4], [90, 8], [120, 5]], 1.35, skin, edge, toeOpt);
    // からだ。のどの ふくろの 下の ふち・あたまの うしろの ふち・あごの かどの 下に とげ（りんかくの 一部）
    const { body, tips } = spikeMemo('beard', () => {
      const o = bodyLine(B.body, { k: 4, step: 0.5 });
      // のどの ひげ: あごの 先の すこし うしろ〜くびの 下。下と 前へ むく みじかい とげが びっしり
      const s1 = spiky(o, (x, y) => x > -91 && x < -64 && y > 6 + (x + 91) * 0.12, { gap: 1.6, h: (x) => 1.7 + Math.min(1, (x + 90) / 8) * 1.3, tilt: [-0.55, 0.1], base: 0.42, seed: 61 });
      // あたまの うしろの かど（耳の 上 → うしろ）の とげ: うしろ・外へ ななめに つき出る みじかく 太い 円すいの 列
      // （v0.31.0 見なおし: あたまの 上から まっすぐ 上へ 3本 立てたら かんむりや つのに 見えたので、耳の 上の うしろの かどへ うつし、うしろへ たおした）
      // （v0.31.0 見なおし 2: ほそながい とげは かみの毛や ほのおに 見えたので、みじかく つけねの ひろい 円すいに した）
      const s2 = spiky(s1.pts, (x, y) => x > -76 && x < -61 && y < -1, { gap: 2.7, h: (x) => 2.5 - Math.abs(x + 69) * 0.08, tilt: [0.62, -0.05], base: 0.62, seed: 62, jit: 0.35, gapJit: 0.4 });
      return { body: s2.pts, tips: [...s1.tips, ...s2.tips] };
    });
    shape(ctx, body, vgrad(ctx, -10, 30, ['#a88656', skin, '#ccac78', '#e6d4a6']), null);
    within(ctx, body, () => {
      // おなか（うすい クリーム色。どうの 下の ふち）。下の はしで 0 に もどす（あしの つけねに 横の 線が 出ない ように）
      within(ctx, ell(-32, 7.4, 33, 12, 24), () => {
        ctx.fillStyle = vgrad(ctx, 10, 20.6, ['rgba(236,222,186,0)', 'rgba(236,222,186,0.75)', 'rgba(236,222,186,0)']);
        ctx.fillRect(-66, 10, 68, 11);
      });
      // のどの ふくろは すこし はいいろっぽい（おだやかな ときは くろく ない）
      shape(ctx, ell(-77, 12, 10, 5.4, 18, 0.14), 'rgba(150,134,110,0.22)', null);
      // せなかの うすい まだら（2れつ。大きさ・間・形を そろえない）
      blotches(ctx, body, 9, [2.4, 4.2], [1.4, 2.4], 'rgba(238,220,170,0.5)', 611, (x, y) => x > -60 && x < 0 && y < along(B.spine, x) - 7 && y > along(B.spine, x) - 10.6);
      blotches(ctx, body, 7, [2, 3.6], [1.2, 2], 'rgba(238,220,170,0.42)', 612, (x, y) => x > -56 && x < 2 && y < along(B.spine, x) - 3 && y > along(B.spine, x) - 6);
      // まだらの まわりの すこし こい ちゃいろ（うすい まだらが うき出る）
      blotches(ctx, body, 14, [1.2, 2.6], [0.8, 1.6], 'rgba(120,88,48,0.22)', 613, (x, y) => x > -62 && x < 4 && y < along(B.spine, x) - 2);
      // しっぽの うすい こい おび
      tailBands(ctx, B.spine.slice(4), 0.1, 0.96, [5, 11], [2.4, 5], 3.6, 'rgba(110,80,44,0.18)', 614, { broken: 0.45 });
      // あたまの 上の うすい しま（目の うしろへ）
      stroke(ctx, [[-82, 0.6], [-76, 1.8], [-70, 3.4]], 'rgba(120,88,48,0.3)', 1.2);
      // からだの よこの ひくい もりあがり（わきの とげの 列の つけね。まえあしの うしろ → うしろあしの 前）: もりあがりの 下の うすい かげ
      // （あごの かど → 耳の ふちにも 線を ひいたら、口の かどが 上がった わらい顔に 見えたので やめた）
      stroke(ctx, [-50, -42, -34, -26, -18, -11].map((x, i) => [x, along(B.spine, x) + 10.4 + (i % 2) * 0.4]), 'rgba(110,80,40,0.16)', 2.2);
    });
    // とげの 先の うすい 色
    within(ctx, body, () => paleTips(ctx, tips, 'rgba(240,226,190,0.7)', 0.5));
    pebbles(ctx, body, 615, { dens: 120, r: 0.45, light: 'rgba(255,246,220,0.2)', dark: 'rgba(70,50,24,0.18)' });
    volume(ctx, body, { dark: 0.16, wide: 2.8, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // からだの よこの とげの 列（ひらたい どうの いちばん はばの ある ところ ＝ よこから 見て わきの 下の ほうの ひくい もりあがり。
    // まえあしの うしろ → うしろあしの 前）。とげは 外（こちら）へ つき出て 下・うしろへ たおれる。大きさも 間も そろえず、
    // おなかの ふちに ちかい ものは 先が りんかくの 外へ 出る
    // （v0.31.0 見なおし: 小さい 三角を 2〜3列 ちらしたら 下むきの やじるしの はんこに 見え、小さな 絵では 見えなかったので、
    //   大きめの とげ 1列に した）
    // （v0.31.0 見なおし 2: せなかの ちかくに 同じ 大きさ・同じ 間・同じ むきで ならべたら、やじるしの はんこに 見えたので、
    //   わきの もりあがりの 上に うつし、大きさ・間・むきを ばらばらに した）
    const rs = seeded(616);
    const tOpt = { fill: '#f2e4bc', base: '#bc9862', shade: 'rgba(90,60,28,0.32)', edge: 'rgba(80,56,28,0.7)', ew: 0.3 };
    for (let x = -51 + rs() * 2; x < -10; x += 3 + rs() * 4.2) {
      const y = along(B.spine, x) + 9.2 + (rs() - 0.5) * 1.6;
      const s = rs();
      const len = s < 0.3 ? 1.8 + rs() * 0.6 : s < 0.75 ? 2.6 + rs() * 0.8 : 3.6 + rs() * 0.9;
      thorn(ctx, x, y, 0.95 + (rs() - 0.5) * 0.7, len, 0.55 + len * 0.26, tOpt);
    }
    // 口（とじて おだやか。うしろの はしは 上げない）・はなの あな・耳の あな
    within(ctx, body, () => stroke(ctx, [[-97.4, 5.2], [-93, 6.2], [-87, 6.7], [-82, 6.9], [-79, 7.3]], 'rgba(60,40,20,0.8)', 0.55));
    shape(ctx, ell(-93.6, 2.2, 0.8, 0.6, 10, 0.2), '#3a2a18', null);
    shape(ctx, ell(-71.4, 1, 1, 1.3, 10, 0.2), 'rgba(70,48,24,0.75)', null);
    // 目（小さな ちゃいろの 目。まぶたの ふちと、上の でっぱりの かげ）
    const ex = -84.4;
    const ey = -1;
    disc(ctx, ex, ey, 2.3, '#b6935e', 'rgba(80,56,28,0.6)', 0.35);
    mEye(ctx, ex, ey, 1.55, { iris: '#7a4e26', pupil: 'round', pr: 0.5, ring: 'rgba(40,26,12,0.9)' });
    stroke(ctx, [[ex - 2.8, ey - 1.6], [ex, ey - 2.9], [ex + 2.6, ey - 1.8]], 'rgba(70,48,24,0.55)', 0.7);
  },
};


// ---------- アオジタトカゲ（ハスオビアオジタトカゲ。真横・左むき・じめんに ひくく ふせ、あおい したを 口から 出す） ----------
// 資料の 数字: 全長 40〜60cm。しっぽは どうより みじかく 全長の 3ぶんの1（つけねが 太く 先へ とがる）。
// からだは ながい ソーセージ形で すこし ひらたく、まえあしと うしろあしの あいだが とても ながい。あしは とても 小さく みじかい（ゆびも みじかい）。
// あたまは 大きく はばの ひろい さんかく、くびは 太い（あたまと ほぼ 同じ 太さ）。うろこは なめらかで つやが ある（ニホントカゲと 同じ）。
// 絵の 比: はなさき x = -96、あたまの うしろ x = -72（あたま 24）、おしり x = 30（あたまから おしりまで 126）、しっぽの 先 x = 94（しっぽ 64＝全長の 3ぶんの1）。
// どうの ふかさ 17（ずんぐり）、あしは おなかの 下に 3 ほどしか 出ない。
// 見分け: 口から 出した あおい した（ひらたく 幅が ひろく、先は まるくて すこし へこむ。ヘビの ような 2つに わかれた ほそい したでは ない）。
// はいいろ〜うすい ちゃいろの からだに はばの ひろい こげちゃの おび（くび〜こし 7本・しっぽ 6本。はば・ふちを ふぞろいに）
const TILIQUA = (() => {
  const G = 15.6;
  const nearF = [[-60, 7.8, 3.8], [-54.4, 11.9, 2.6], [-58.4, 13.7, 1.9]];
  const farF = [[-55, 6, 3.2], [-49.4, 10.4, 2.2], [-52.8, 12.4, 1.6]];
  const nearH = [[18, 8.2, 4.6], [10, 12.3, 2.9], [14.6, 13.9, 2]];
  const farH = [[23, 6.4, 4], [16.4, 10.8, 2.5], [20, 12.6, 1.7]];
  // くび → どう → しっぽ（1本の 芯）。どうは まっすぐで ながく、しっぽは じめんに そって ゆるく おりる
  // （v0.31.0 見なおし: はじめ どうの ふかさを 17 に したら ぼうの ように 見えたので、21 に して ずんぐりさせた）
  // しっぽは ふとく みじかい: おしりの うしろも しばらく 太い まま、先の 4ぶんの1 で すぼまる
  const spine = [[-72, 0], [-56, 0.4], [-36, 0.8], [-16, 1], [4, 1.2], [20, 1.8], [32, 3], [46, 5.4], [60, 7.6], [74, 9], [89, 9.6]];
  const spineW = [18.6, 20.6, 21.2, 21.6, 21.6, 21.4, 21, 20.4, 19, 16.8, 14.2, 11.2, 7.8, 4.2, 0.8];
  return {
    G, nearF, farF, nearH, farH, spine, spineW,
    body: [
      { e: [-80, -0.6, 12.2, 9.6, -0.05] }, // あたまの うしろ（ほおが はる。大きな あたま。くびと ほぼ 同じ 太さ）
      { c: [-82, 0.2, 7.8, -93.2, 2, 4.5], k: 3 }, // はなづら（さんかく）
      { e: [-95, 2.6, 2.8, 4, 0], k: 1 }, // はなさき（まるい）
      { e: [-84, 6, 11.4, 3.4, 0.04], k: 2 }, // した あご
      ...tailParts(spine, spineW, { n: 32, k0: 4, k1: 0.35 }),
      ...chain(nearF, 1.6),
      ...chain(nearH, 1.8),
    ],
    far: [...chain(farF, 1.4), ...chain(farH, 1.6)],
  };
})();

// からだを よこぎる おび（せなか → わき。芯 spine に そって x0 から はば w）。上と 下の はしは 芯から top・bot の ところ、
// 前と うしろの ふちは ぎざぎざに ゆらす（jag）。lean = 下ほど うしろへ ずらす 量、taper = 下ほど せまく する わりあい
function crossBand(ctx, spine, x0, w, top, bot, color, seed, { jag = 1.2, lean = 0, n = 8, taper = 0 } = {}) {
  const r = seeded(seed);
  const L = [];
  const R = [];
  for (let k = 0; k <= n; k++) {
    const f = k / n;
    const ww = w * (1 - taper * f);
    const c = x0 + w / 2 + lean * f;
    const xa = c - ww / 2 + (r() - 0.5) * jag * 2;
    const xb = c + ww / 2 + (r() - 0.5) * jag * 2;
    L.push([xa, along(spine, xa) - top + (top + bot) * f]);
    R.unshift([xb, along(spine, xb) - top + (top + bot) * f]);
  }
  shape(ctx, [...L, ...R], color, null);
}

const blueTongueSkink = {
  group: 'skink', level: 2, similar: ['gilaMonster', 'japaneseSkink', 'shingleback', 'tegu', 'kishinoueSkink', 'glassLizard'],
  box: [-106, -12, 91, 18],
  draw(ctx) {
    const edge = '#3e3428';
    const skin = '#b6ae9c';
    const farC = '#8a8272';
    const T = TILIQUA;
    groundShadow(ctx, -80, 60, T.G + 0.2);
    // むこうがわの あし（とても 小さい）。ゆびは 5本の みじかい ゆびを ひろげ、先に 小さな つめ
    // （v0.31.0 見なおし: ゆびを 太く みじかく したら まるい つぶの かたまりに 見えたので、ほそく して ひろげた）
    const toeOpt = { nail: 0.6, nailFill: '#6a5c48', bend: 0.08 };
    foot(ctx, [T.farF[2][0], T.farF[2][1]], [[124, 2.6], [144, 3.2], [162, 3.5], [180, 3.2], [198, 2.5]], 0.6, farC, edge, toeOpt);
    foot(ctx, [T.farH[2][0], T.farH[2][1]], [[30, 2.8], [54, 3.5], [78, 3.9], [104, 3.5], [130, 2.6]], 0.66, farC, edge, toeOpt);
    farFill(ctx, T.far, farC, edge, 1.6, 0.4);
    foot(ctx, [T.nearF[2][0], T.nearF[2][1]], [[124, 2.9], [144, 3.6], [162, 4], [180, 3.6], [198, 2.8]], 0.68, skin, edge, toeOpt);
    foot(ctx, [T.nearH[2][0], T.nearH[2][1]], [[30, 3.1], [54, 3.9], [78, 4.4], [104, 3.9], [130, 2.9]], 0.72, skin, edge, toeOpt);
    // からだ
    const body = bodyLine(T.body, { k: 4, step: 0.5 });
    shape(ctx, body, vgrad(ctx, -8, 14, ['#a8a090', skin, '#c4bca8', '#dcd4c0']), null);
    within(ctx, body, () => {
      // おなかの うすい 色（どうの 下の ふち）
      within(ctx, ell(-20, 1, 54, 10.6, 28), () => {
        ctx.fillStyle = vgrad(ctx, 5, 12.6, ['rgba(230,224,206,0)', 'rgba(230,224,206,0.7)', 'rgba(230,224,206,0)']);
        ctx.fillRect(-76, 5, 112, 8);
      });
      // はばの ひろい こげちゃの おび（くびの うしろ → こし 7本。はば 7〜12、あいだ 4〜8 で ふぞろい。せなかで ひろく、
      // わきへ おりると せまく なって ななめに ずれ、下の はしは ちぎれた まだらに なる。バーコードに 見えない ように 1本ずつ 形を かえる）
      const rb = seeded(621);
      const dark = 'rgba(82,56,38,0.92)';
      for (const [x, w] of [[-69, 7.4], [-55, 10.6], [-37.6, 8.4], [-24, 12], [-5, 8.6], [9.4, 10.2], [25, 7.6]]) {
        const lean = (rb() - 0.35) * 4;
        crossBand(ctx, T.spine, x, w, 11.4, 3.4 + rb() * 3, dark, 6210 + x, { jag: 1.3, lean, taper: 0.25 + rb() * 0.3 });
        // 下の はしの ちぎれた まだら（わきの 下）
        const n = 1 + Math.floor(rb() * 2.4);
        for (let k = 0; k < n; k++) {
          const cx = x + w * (0.1 + rb() * 0.8) + lean;
          const cy = along(T.spine, cx) + 6 + rb() * 2.6;
          shape(ctx, ell(cx, cy, 1 + rb() * 1.6, 0.8 + rb() * 0.8, 9, rb() - 0.5), 'rgba(82,56,38,0.6)', null);
        }
      }
      // おびの あいだの こい こまかい てん（すこしだけ）
      blotches(ctx, body, 22, [0.4, 0.9], [0.3, 0.7], 'rgba(82,56,38,0.45)', 623, (x, y) => x > -72 && x < 30 && y > along(T.spine, x) - 9);
      // しっぽの おび（6本。先へ だんだん せまく）
      tailBands(ctx, T.spine.slice(5), 0.1, 0.96, [3, 6.4], [4, 7], 5.2, dark, 622, { broken: 0.2 });
      // あたまの 上の うすい ちゃいろ と 目から 耳への こい すじ
      shape(ctx, [[-95, -0.6], [-88, -5], [-80, -8], [-72, -8.6], [-70, -3], [-80, -3.4], [-90, -1.6]], 'rgba(120,96,70,0.3)', null);
      shape(ctx, [[-88, 0], [-82, -0.6], [-76, -0.2], [-70.6, 1], [-71, 3], [-77, 2], [-83, 1.6]], 'rgba(70,50,36,0.55)', null);
      // なめらかな まるい うろこ（ずらして ならぶ。うすく）と つや（つるつるの うろこ。ニホントカゲと 同じ 描き方）
      ctx.beginPath();
      for (let x = -72; x < 80; x += 2.6) {
        const yc = along(T.spine, x);
        for (let k = -4; k <= 4; k++) {
          const y = yc + k * 2.4;
          const xx = x + (k & 1) * 1.3;
          ctx.moveTo(xx, y - 1.1);
          ctx.bezierCurveTo(xx + 1, y - 0.6, xx + 1, y + 0.6, xx, y + 1.1);
        }
      }
      ctx.strokeStyle = 'rgba(40,30,20,0.12)';
      ctx.lineWidth = 0.3;
      ctx.stroke();
      stroke(ctx, [[-91, -2.6], [-80, -6.6], [-66, -8], [-44, -8.4], [-20, -8.4], [6, -8], [26, -7]], 'rgba(255,255,255,0.22)', 1.6);
      stroke(ctx, [[-85, -5.4], [-64, -7.6], [-40, -8], [-14, -8], [12, -7.6]], 'rgba(255,255,255,0.5)', 0.55);
    });
    volume(ctx, body, { dark: 0.16, wide: 2.2, light: 0.08 });
    shape(ctx, body, null, edge, 0.5);
    // 口（とじる。はなさきの 前の はしまで のばし、した が 出る ところだけ くちびるが すこし ひらく）
    within(ctx, body, () => {
      stroke(ctx, [[-97.6, 5.3], [-94, 5.8], [-90, 6.2], [-84, 6.6], [-78, 6.7], [-74.4, 6.6]], 'rgba(30,22,14,0.8)', 0.5);
      // すこし ひらいた くちびるの すきま（前ほど ひらく ほそい くさび。おくは こい かげ）
      shape(ctx, [[-98.6, 4.6], [-95.6, 4.8], [-92, 5.7], [-89.6, 6.1], [-92.2, 6.4], [-95.6, 6.9], [-98.6, 7]], 'rgba(40,22,26,0.85)', null);
    });
    // あおい した: すこし ひらいた くちびるの あいだから みじかく 出て、すこし 下へ たれる。ひらたく 肉あつい ので、
    // ななめ上から 見ると ひらたい へら形（先は まるく、まんなかが あさく へこむ）。色は つやの ない コバルト〜青むらさきで、
    // つけね（口の ところ）は すこし むらさきっぽい ピンク。下の ふちに うすい あつみ。ヘビの ような 2つに わかれた ほそい したでは ない
    // （v0.31.0 見なおし: はじめは 大きな 2まいの 花びらの 形を あごの 下に つけたら、あおい 花や あめ玉を はりつけた ように 見えた。
    //   口の 線を はなさきまで のばし、したを 口の 前の はしから 出す 小さめの 肉あつい 形に した）
    // （v0.31.0 見なおし 2: こい 青の つやつやした まめ形に 白い 光を のせたら、はなさきに はりついた あおい グミに 見えたので、
    //   つやを けし、ひらたく すこし ひろく して、くちびるの すきまから 出る 形に した。ふちの 線も こい むらさきに した）
    const tg = [[-94.4, 5.2], [-97.6, 4.9], [-100.6, 5], [-103, 5.4], [-104.9, 6.1], [-105.5, 6.8], [-104.8, 7.25, 1], [-105.4, 7.7], [-104.6, 8.4], [-102.6, 8.95], [-99.8, 8.9], [-97.4, 8.3], [-95.4, 7.5], [-94.4, 6.5]];
    shape(ctx, tg, vgrad(ctx, 4.9, 9, ['#5c6cc6', '#4c54b4', '#4644a4', '#3e3690']), null);
    within(ctx, tg, () => {
      // つけねの むらさきっぽい ピンク（口の 中へ つづく ところ）
      ctx.fillStyle = lgrad(ctx, -94, 6.8, -99.6, 6.8, ['rgba(176,104,156,0.6)', 'rgba(176,104,156,0)']);
      ctx.fillRect(-100, 4.4, 6.2, 5);
      // 下の ふちの あつみ（こい 青むらさき）・上の ふちの かすかな つや・まんなかの あさい みぞ
      stroke(ctx, [[-95.6, 7.9], [-97.6, 8.7], [-100, 9.3], [-102.8, 9.3], [-104.8, 8.6]], 'rgba(44,28,104,0.55)', 1);
      stroke(ctx, [[-96, 5.3], [-99, 5.2], [-102, 5.6]], 'rgba(200,208,250,0.22)', 0.6);
      stroke(ctx, [[-96.4, 6.8], [-100, 7], [-104.4, 7.25]], 'rgba(40,30,110,0.28)', 0.35);
    });
    shape(ctx, tg, null, '#2e2266', 0.42);
    // はなの あな・耳の あな・目（小さな こい 目）
    shape(ctx, ell(-93.4, 0.6, 0.7, 0.55, 10, 0.2), '#2a2018', null);
    shape(ctx, ell(-70.8, 2.6, 0.9, 1.2, 10), '#2a2018', null);
    mEye(ctx, -84.6, -1.2, 1.55, { iris: '#3a2a1c', pupil: 'round', pr: 0.6, ring: 'rgba(20,14,8,0.9)' });
    stroke(ctx, [[-86.9, -2.5], [-84.6, -3.6], [-82.3, -2.5]], 'rgba(60,46,30,0.5)', 0.45);
  },
};


// せなかの ひれ（ほ）: 芯 line（前 → うしろ）の 上がわに 立つ うすい まく。h(f) = 高さ（f = 0〜1）、ribs = すじ（ほねの とげ）の 数。
// すじの 先は すこし とがり、すじの あいだの ふちは なみうって へこむ（dip）。つけねは sink だけ からだの 中に しずめる。
// blob の 多角形の 部品に して からだと ひとつづきの りんかくに する（べつの 形を のせると つけねに 線が 出る）。
// 返り値 = { poly, rays: [[つけね, 先], …] }（すじは あとで まくの 上に 描く）
function sailPoly(line, h, { ribs = 6, dip = 0.22, sink = 2.4, lean = 0.25, seed = 1, n = 6 } = {}) {
  const c = resample(line, 60);
  const at = (f) => {
    const x = f * 59;
    const i = Math.min(58, Math.floor(x));
    const u = x - i;
    const p = [c[i][0] + (c[i + 1][0] - c[i][0]) * u, c[i][1] + (c[i + 1][1] - c[i][1]) * u];
    const dx = c[i + 1][0] - c[i][0];
    const dy = c[i + 1][1] - c[i][1];
    const l = Math.hypot(dx, dy) || 1;
    return [p, dx / l, dy / l];
  };
  const r = seeded(seed);
  const top = [];
  const rays = [];
  const fs = [];
  for (let k = 0; k <= ribs; k++) fs.push(Math.min(1, Math.max(0, (k + (k && k < ribs ? (r() - 0.5) * 0.3 : 0)) / ribs)));
  for (let k = 0; k <= ribs; k++) {
    const f = fs[k];
    const [p, tx, ty] = at(f);
    const nx = ty;
    const ny = -tx;
    const hh = h(f) * (k ? 0.9 + r() * 0.2 : 1);
    const tip = [p[0] + nx * hh + tx * hh * lean, p[1] + ny * hh + ty * hh * lean];
    top.push([...tip, hh > 0.6 ? 1 : 0]);
    if (hh > 0.6) rays.push([[p[0] - nx * sink * 0.5, p[1] - ny * sink * 0.5], tip]);
    if (k < ribs) {
      // すじの あいだ: なみうって へこむ ふち
      for (let j = 1; j < n; j++) {
        const g = f + ((fs[k + 1] - f) * j) / n;
        const [q, ux, uy] = at(g);
        const hq = h(g) * (1 - dip * Math.sin((j / n) * PI));
        top.push([q[0] + uy * hq + ux * hq * lean, q[1] - ux * hq + uy * hq * lean]);
      }
    }
  }
  const base = [];
  for (let k = 12; k >= 0; k--) {
    const [p, tx, ty] = at(k / 12);
    base.push([p[0] - ty * sink, p[1] + tx * sink]);
  }
  return { poly: [...top, ...base], rays };
}

// ---------- グリーンバシリスク（オスの おとな。真横・左むき・うしろあし 2本で 水の 上を はしる） ----------
// 資料の 数字: 全長 60〜90cm、しっぽが その 3ぶんの2〜4ぶんの3（とても ながい むちの ような しっぽ）。からだは ほそく、
// うしろあしは とても ながく ゆびも ながい（ゆびの ふちの ひだで 水を たたいて はしる）。あたまは 小さめで 目が 大きい。
// オスの とさか: 目の あいだの 小さな ひくい とさかと、あたまの うしろの 大きな 高い とさか（あたまの 長さ くらいの 高さ。まるみの ある さんかく）。
// せなかには すじ（とげ）で ささえた 高い ひれ（ふちが なみうつ）、しっぽの はじめの 3ぶんの1 にも 高い ひれ（うしろへ ひくく なる）。
// 絵の 比: はなさき x = -90、こし x = -39（あたまから こしまで 芯の 長さ 約 62）、しっぽの 先 x = 96（しっぽ 約 136 ＝ 全長の 7わり）。
// すがた: からだを 45度 ほど 立て、あたまを 上げ、まえあしは むねに たたむ。てまえの うしろあしは 前へ ふみだし、むこうの あしは うしろへ けって
// ゆびを ひろげる。しっぽは うしろへ ほぼ 水平に のばす（はしる ときの おもり）。水は みじかい 水面の 線と 足もとの 小さな しぶき・わ だけ。
// エリマキトカゲ（これも 2本あしで はしる）との ちがい: えりまきが なく、あたま・せなか・しっぽに ひれ、みどり、水の 上。
// グリーンイグアナとの ちがい: ほそく、とさかは 1まいの うすい まく（はなれた とげの くしでは ない）、のどぶくろも ほおの 大きな うろこも ない
const BASIL = (() => {
  const G = 27; // 水面
  // てまえの うしろあし（前へ ふみだす）: こし → ひざ（前・下）→ かかと → ながい 足（ゆびは 前へ）
  const nearH = [[-40, 1.4, 5], [-55, 11, 3], [-51.6, 22.6, 2], [-55.4, 25.4, 1.5]];
  // むこうの うしろあし（うしろへ けりだす）
  const farH = [[-36, 0, 4.6], [-25, 11.6, 2.8], [-14.4, 19.4, 1.9], [-8.6, 24.4, 1.4]];
  // まえあし（むねの 前で まげる: 上うで 12 は かたから ほぼ 下へ おりて ひじが おなかから はなれ、まえうで 8 は 前・すこし 上へ
  // おりかえす。手は ほそながい ゆび 4本で 前・下を むく）
  // （v0.31.0 見なおし 2: 上うでが からだの 中に うもれ、みじかい まえうでと つめの 手だけが おなかから 出て、ティラノサウルスの
  //   小さな うでに 見えた。ひじを おなかから はなして 上うで・まえうでを 見せ、ゆびを ほそながく した。
  //   上うでと まえうでの 間を ひらく（せまい V字に すると からだの りんかくと とけて ひれの ような かたまりに 見えた））
  const nearF = [[-61.4, -14.4, 2.3], [-57.6, -2.8, 1.6], [-65.4, -4.6, 1.2]];
  const farF = [[-58.8, -16.6, 2.4], [-54.6, -5.4, 1.7], [-61.6, -7.6, 1.2]];
  // くび → どう（ななめ）→ しっぽ（ほぼ 水平）
  const spine = [[-73, -33], [-66, -27.6], [-58, -19.6], [-50, -10.6], [-43, -2.6], [-32, 2.4], [-16, 3.6], [4, 3.2], [28, 2.2], [52, 0.8], [76, -0.2], [96, -0.6]];
  const spineW = [8.6, 11, 12.4, 12.2, 10.6, 8, 6.6, 5.6, 4.8, 4.2, 3.6, 3, 2.4, 1.8, 1.2, 0.4];
  // あたまの うしろの 高い とさか（まるみの ある さんかく。うしろへ すこし たおれる）
  const crest = [[-81, -38.4], [-79.4, -43.4], [-76.6, -48.6], [-73, -52.6], [-69.6, -54.4], [-67, -53], [-65.6, -48.4], [-64.6, -42], [-63.6, -35.6], [-69, -33.6], [-76, -34.6]];
  // せなかの ひれ（くびの うしろ → こし）と しっぽの ひれ（しっぽの はじめ 3ぶんの1。うしろへ ひくく なる）
  // （v0.31.0 見なおし: すじを 6本に して ふちを 深く へこませたら のこぎりの 歯に 見えたので、すじを ふやし へこみを あさく した。
  //   まんなかが いちばん 高い まるい 帆の 形）
  const back = sailPoly([[-63.2, -29.6], [-57, -23], [-50.4, -15.6], [-44.6, -8.4], [-40, -3.6]], (f) => 6 + Math.sin(f * PI) ** 0.8 * 8.4 - f * 2.6, { ribs: 9, dip: 0.1, sink: 2.6, lean: 0.18, seed: 631 });
  const tsail = sailPoly([[-36.6, -1.8], [-26, -0.2], [-12, 0.6], [2, 0.6], [16, 0.2]], (f) => (f < 0.1 ? 5 + f * 70 : 12 * (1 - (f - 0.1) / 0.9) ** 1.2 + 0.3), { ribs: 10, dip: 0.1, sink: 1.6, lean: 0.3, seed: 632 });
  return {
    G, nearH, farH, nearF, farF, spine, spineW, crest, back, tsail,
    body: [
      { e: [-78.4, -35, 7.2, 5.4, -0.12] }, // あたまの うしろ
      { c: [-79.6, -34.6, 4.8, -88.4, -32.4, 2.4], k: 2.4 }, // はなづら
      { e: [-89.4, -32.2, 2.1, 2.1, 0], k: 1 }, // はなさき
      { e: [-81, -30.4, 8, 2.3, 0.14], k: 2 }, // した あご
      { e: [-83.4, -40.6, 2.8, 1.6, -0.2], k: 1.2 }, // 目の あいだの 小さな とさか
      { p: crest, k: 1.4 },
      ...tailParts(spine, spineW, { n: 34, k0: 4, k1: 0.35 }),
      { p: back.poly, k: 1 },
      { p: tsail.poly, k: 1 },
      ...chain(nearH.slice(0, 3), 2.2),
      ...chain(nearF, 1.1),
    ],
    far: [...chain(farH.slice(0, 3), 2), ...chain(farF, 1)],
  };
})();

// 水の しぶき（足が 水を たたいた ところ）: 上へ とぶ 小さな しずくの かんむりと、その まわりの つぶ
function splash(ctx, x, y, size, seed) {
  const r = seeded(seed);
  const crown = [];
  const n = 7;
  for (let k = 0; k <= n; k++) {
    const f = k / n;
    const a = PI + f * PI;
    const h = size * (0.55 + r() * 0.55) * Math.sin(f * PI) ** 0.6;
    crown.push([x + Math.cos(a) * size * 1.1, y + Math.sin(a) * h * 1.4, 1]);
    if (k < n) crown.push([x + Math.cos(a + PI / n / 2) * size * 0.9, y - size * 0.2]);
  }
  shape(ctx, [[x - size * 1.3, y], ...crown, [x + size * 1.3, y]], 'rgba(214,236,246,0.85)', 'rgba(90,140,170,0.7)', 0.35);
  for (let k = 0; k < 6; k++) {
    const a = PI * (1.1 + r() * 0.8);
    const d = size * (1.4 + r() * 0.9);
    disc(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 1.2, 0.35 + r() * 0.45, 'rgba(200,228,242,0.95)', 'rgba(90,140,170,0.6)', 0.25);
  }
}

const greenBasilisk = {
  group: 'basilisk', level: 2, similar: ['greenIguana', 'frilledLizard'],
  box: [-92, -56, 97, 31],
  draw(ctx) {
    const edge = '#16402a';
    const green = '#3aa65a';
    const farC = '#2a7a46';
    const S = BASIL;
    const G = S.G;
    // 水面（みじかい 線と うすい 水の 帯だけ）と 足もとの わ
    shape(ctx, [[-84, G - 0.3], [-60, G - 0.6], [-30, G - 0.2], [4, G - 0.5], [22, G], [22, G + 2.6], [-20, G + 3.4], [-60, G + 3], [-84, G + 2.2]], vgrad(ctx, G - 0.5, G + 3.4, ['rgba(150,200,226,0.55)', 'rgba(190,224,240,0.15)']), null);
    stroke(ctx, [[-86, G], [-66, G - 0.5], [-48, G], [-30, G - 0.4], [-10, G], [8, G - 0.3], [24, G]], 'rgba(80,140,180,0.75)', 0.55);
    for (const [x, rx] of [[-55, 7.4], [-55, 4.4], [-9, 6.6], [-9, 3.8]]) {
      stroke(ctx, ell(x, G + 0.6, rx, rx * 0.16, 22).slice(0, 12), 'rgba(80,140,180,0.5)', 0.4);
    }
    // むこうがわの うしろあし（うしろへ けりだす。ながい ゆびを ひろげて 水を けった ところ）
    const toeOpt = { nail: 0.9, nailFill: '#1e2a18', bend: 0.06 };
    const fh = S.farH;
    foot(ctx, [fh[3][0], fh[3][1]], [[-12, 6.4], [2, 8.4], [14, 9.6], [28, 8.6], [44, 6]], 0.95, farC, edge, toeOpt);
    farFill(ctx, [...S.far, ...chain(fh.slice(2), 1)], farC, edge, 2, 0.5);
    // てまえの うしろあしの ながい ゆび（前へ ひろげて 水を たたく）
    const nh = S.nearH;
    // からだ（とさか・ひれ・てまえの あしを ふくむ ひとつづきの りんかく）
    const body = bodyLine(S.body, { k: 3.4, step: 0.45 });
    foot(ctx, [nh[3][0], nh[3][1]], [[150, 7.2], [164, 9.4], [176, 10.8], [188, 9.6], [202, 6.6]], 1.05, green, edge, toeOpt);
    tube(ctx, [nh[2], nh[3]], 2.8, green, edge, 0.4);
    shape(ctx, body, lgrad(ctx, -80, -50, -20, 20, ['#48b464', green, '#2e9450']), null);
    within(ctx, body, () => {
      // ひれ・とさかの まくは すこし すけて あかるい（ふちへ むかって うすい みどり）
      for (const pl of [S.crest, S.back.poly, S.tsail.poly]) {
        const [x0, y0, x1, y1] = bbox(pl);
        shape(ctx, pl, lgrad(ctx, x1, y1, x0, y0, ['rgba(160,230,180,0)', 'rgba(170,236,196,0.35)']), null);
      }
      // ひれの すじ（ほね）: つけねから 先へ。光の がわに うすい 線
      for (const [a, b] of [...S.back.rays, ...S.tsail.rays]) {
        stroke(ctx, [a, b], 'rgba(20,70,40,0.55)', 0.5);
        stroke(ctx, [[a[0] - 0.4, a[1] - 0.2], [b[0] - 0.3, b[1]]], 'rgba(220,255,226,0.35)', 0.3);
      }
      stroke(ctx, [[-78, -36], [-74, -45], [-70, -51]], 'rgba(20,70,40,0.35)', 0.45);
      stroke(ctx, [[-75, -36], [-70.6, -44], [-67.4, -50]], 'rgba(20,70,40,0.3)', 0.4);
      // おなか（きいろっぽい。ななめの どうの 下がわ）
      stroke(ctx, [[-82, -28], [-70, -24], [-62, -15], [-54, -5], [-46, 4.6]], lgrad(ctx, -80, -28, -46, 5, ['rgba(220,226,130,0.6)', 'rgba(214,222,120,0.7)', 'rgba(214,222,120,0)']), 4.6);
      // しっぽは 先へ オリーブに なり、うすい こい わ
      ctx.fillStyle = lgrad(ctx, 10, 0, 96, 0, ['rgba(90,110,50,0)', 'rgba(90,110,50,0.55)']);
      ctx.fillRect(10, -8, 90, 16);
      tailBands(ctx, S.spine.slice(7), 0.2, 0.95, [5, 8], [1.6, 3], 1.8, 'rgba(40,60,26,0.26)', 633, { broken: 0.2 });
    });
    // みずいろの てんてん（ひれの 下の せなか と わき に 1れつずつ。大きさ・間・形を そろえない）
    // （v0.31.0 見なおし 2: ふちの 線の ある まるい てんは、水の 上の 絵では しぶきの しずくと 同じに 見え、からだに ついた あわに 見えた。
    //   小さく ふぞろいな 形に し、ふちの 線を やめて しろっぽい ターコイズに した）
    within(ctx, body, () => {
      const rs = seeded(634);
      // どうの 軸（くび → こし）に そって ならべる。off = 軸から せなかがわ（＋）／おなかがわ（−）への ずれ
      const ax = [-66, -27.6];
      const bx = [-43, -2.6];
      const L = Math.hypot(bx[0] - ax[0], bx[1] - ax[1]);
      const ux = (bx[0] - ax[0]) / L;
      const uy = (bx[1] - ax[1]) / L;
      const spots = [];
      const blob = (x, y, rr) => ell(x, y, rr * (1 + rs() * 0.5), rr * (0.6 + rs() * 0.3), 8, rs() * 3).map(([px, py]) => [px + (rs() - 0.5) * rr * 0.5, py + (rs() - 0.5) * rr * 0.5]);
      const row = (off, r0, r1, f0, gap0, gap1) => {
        for (let f = f0; f < 1.02; f += (gap0 + rs() * gap1) / L) {
          if (rs() < 0.15) continue;
          const o = off + (rs() - 0.5) * 1.6;
          const x = ax[0] + ux * f * L + uy * o;
          const y = ax[1] + uy * f * L - ux * o;
          spots.push(blob(x, y, r0 + rs() * (r1 - r0)));
        }
      };
      row(2.8, 0.45, 1, 0.04, 2, 2.6); // ひれの すぐ 下の せなか
      row(-1, 0.4, 0.85, 0.14, 2.6, 3.4); // わき
      // しっぽの つけねにも すこし
      for (const [x, y, rr] of [[-31, -0.4, 0.55], [-25, 0.8, 0.4], [-17.6, 0.6, 0.5], [-11, 1.2, 0.35]]) spots.push(blob(x, y, rr));
      fillAll(ctx, spots, 'rgba(198,242,228,0.88)');
    });
    pebbles(ctx, body, 635, { dens: 100, r: 0.38, light: 'rgba(220,255,220,0.2)', dark: 'rgba(10,50,20,0.16)' });
    volume(ctx, body, { dark: 0.16, wide: 2.2, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // まえあしの 手（むねの 前で 前・下へ ほそながい ゆび 4本）
    const nf = S.nearF[2];
    foot(ctx, [nf[0], nf[1]], [[148, 3.2], [166, 4.2], [184, 4.4], [202, 3.6]], 0.5, green, edge, { nail: 0.45, nailFill: '#1e2a18', bend: 0.1 });
    // しぶき（足が 水を たたいた ところ）
    splash(ctx, -8, G - 0.2, 3.4, 636);
    splash(ctx, -58, G - 0.2, 2.8, 637);
    // 口（とじて おだやか）・はなの あな・目（大きな きいろっぽい オレンジの 目）
    within(ctx, body, () => stroke(ctx, [[-91, -31.6], [-87, -30.8], [-82, -30.6], [-77.6, -31]], 'rgba(16,50,26,0.8)', 0.5));
    disc(ctx, -88.4, -34.2, 0.45, '#0e2a16');
    const ex = -80.6;
    const ey = -36;
    disc(ctx, ex, ey, 2.9, '#5cbc74', 'rgba(16,60,30,0.5)', 0.35);
    mEye(ctx, ex, ey, 2.2, { iris: '#e2a032', pupil: 'round', pr: 0.46, ring: 'rgba(30,30,10,0.9)' });
    stroke(ctx, [[ex - 2.8, ey - 1.6], [ex, ey - 3.1], [ex + 2.8, ey - 1.6]], 'rgba(16,60,30,0.5)', 0.5);
  },
};


// ---------- モロクトカゲ（真横・左むき・すなの 上に 4本あしで 立つ。あたまは ふつうの 高さで くびの こぶが 見える） ----------
// 資料の 数字: 全長 15〜20cm と 小さい（絵は ほかと 同じ 大きさで、「小さく まるい トカゲ」の 比に する）。
// からだは まるく はばが ひろく ひらたい（よこから見て ひくい ドーム）。しっぽは みじかく 太く、どうと 同じ くらいの 長さで とげだらけ（すこし 上げる）。
// あたまは 小さく ほそめで、目の 上に 大きく まがった つのの ような とげ。あたまの うしろ（くびの 上）に とげの ついた まるい こぶ
// （にせの あたま。本物の あたまの 3ぶんの1〜はんぶんの 大きさで、はっきり べつの こぶ）。あし・しっぽ まで ぜんぶ 円すいの とげ
// （大きい とげが せなかと わきに ゆるい 列、あいだに 小さな とげ）。
// 絵の 比: はなさき x = -91、あたまの うしろ x = -72（あたま 19）、どう x = -61〜-11（50）、しっぽの 先 x = 50（しっぽ 約 60 ＝ どうと 同じ くらい）。
// どうの ふかさ 32（まるい ドーム。いちばん 高い ところは どうの まんなか）。しっぽは 太く、先は まるく とげだらけ（とがらせない）。
// （v0.31.0 見なおし 2: せなかが ほぼ たいらで しっぽが はりの ように とがり、ながい とげの イグアナや ちいさな アンキロサウルスに 見えた。
//   どうを 15% みじかく して まんなかが いちばん 高い ドームに し、しっぽは 太く 先を まるく して すこし 上げた）
// 色: 黄土色〜うすい ちゃいろの 地に、ふちの こい あかちゃいろの 大きな まだら（せなかで 左右に ならぶが ふぞろい）、せなかの まんなかに うすい すじ。
// フトアゴヒゲトカゲとの ちがい: 小さく まるい からだ、からだじゅう とげ、くびの こぶと 目の 上の つの、ひげが ない
const MOLOCH = (() => {
  const G = 24;
  // どうの ドーム（まんなか x, y と よこ・たての 半径）。とげの 列や まだらも この 形に そって おく
  const D = { x: -36, y: -3.5, rx: 25, ry: 19.5 };
  const nearF = [[-53, 6, 4.6], [-47, 14.2, 3.2], [-53.6, 20.6, 2.4]];
  const farF = [[-47, 4, 4], [-41, 12.4, 2.8], [-46, 19, 2.1]];
  const nearH = [[-16, 5, 5.4], [-27, 13.8, 3.6], [-18.6, 20.8, 2.5]];
  const farH = [[-10, 3, 4.8], [-19.4, 12.2, 3.2], [-11.4, 19.2, 2.2]];
  // しっぽ（つけねは 太く、どうと 同じ くらいの 長さ。先まで 太めで、先は まるい。すこし 上げる）
  // （v0.31.0 見なおし: はじめ ほそながく して ふつうの トカゲの しっぽに 見えたので、みじかく 太く した）
  const tail = [[-10, -1], [2, -1.2], [14, -2.4], [25, -4.4], [35, -7], [43, -9.8], [48, -11.6]];
  const tailW = [20, 17.6, 15.6, 13.8, 12.2, 10.8, 9.6, 8.6, 7.6, 6.6];
  const hw = (x) => Math.max(3.3, 10 - (x + 10) * 0.116); // しっぽの 半分の はば（だいたい）
  // 目の 上の つの（まがった 大きな とげ。上・うしろへ）
  const horn = [[-84, -7], [-83.6, -10], [-82.4, -13.2], [-80.4, -16], [-77.4, -18.6, 1], [-78.8, -14.8], [-79, -11.4], [-78.2, -8.4], [-76.8, -6.4]];
  return {
    G, D, nearF, farF, nearH, farH, tail, tailW, hw, horn,
    body: [
      { e: [D.x, D.y, D.rx, D.ry, 0.02] }, // どう（まるい ドーム）
      { e: [-36, 5, 21, 8.4, 0], k: 5 }, // おなか（ひらたい）
      { e: [-80, -3.6, 8.6, 6.6, -0.08] }, // あたまの うしろ（小さい）
      { c: [-81.4, -3, 5, -89.2, -1.2, 2.6], k: 2.4 }, // はなづら
      { e: [-90, -1, 2.2, 2.4, 0], k: 1 }, // はなさき
      { e: [-82, 1.6, 8, 2.4, 0.06], k: 2 }, // した あご
      { c: [-74, -1.6, 6, -60, -2, 9], k: 3 }, // くび
      // くびの こぶ（にせの あたま）: くびの 上に はっきり べつの こぶ（とけあう はばを 小さく して、あたまとも せなかとも
      // あいだに くぼみを のこす。v0.31.0 見なおし: どうに かさねたら こぶが せなかに とけて 見えなかった）
      { e: [-69.4, -13.4, 5.8, 5.4, 0], k: 0.8 },
      { p: horn, k: 1 },
      ...tailParts(tail, tailW, { n: 18, k0: 6, k1: 0.4 }),
      ...chain(nearF, 2),
      ...chain(nearH, 2.2),
    ],
    far: [...chain(farF, 1.8), ...chain(farH, 2)],
  };
})();
const thornyDevil = {
  group: 'agama', level: 2, similar: ['beardedDragon', 'armadilloLizard'],
  box: [-93, -27, 56, 28],
  draw(ctx) {
    const edge = '#5a3416';
    const ochre = '#d8a652';
    const farC = '#a87838';
    const M = MOLOCH;
    groundShadow(ctx, -64, 20, M.G + 0.6);
    const toeOpt = { nail: 0.9, nailFill: '#3a2410', bend: 0.1 };
    // むこうがわの あし
    foot(ctx, [M.farF[2][0], M.farF[2][1]], [[110, 3.2], [136, 3.8], [160, 4], [186, 3.6], [208, 2.8]], 0.95, farC, edge, toeOpt);
    foot(ctx, [M.farH[2][0], M.farH[2][1]], [[24, 3.4], [48, 4.2], [72, 4.8], [98, 4.2], [124, 3]], 1, farC, edge, toeOpt);
    const farSp = spikeMemo('molochFar', () => blob(M.far, { k: 1.9, step: 0.5, all: true }).map((f) => spiky(f, (x, y) => y < M.G - 3, { gap: 2.6, h: 1.3, seed: 641, jit: 0.5 }).pts));
    for (const f of farSp) shape(ctx, f, farC, edge, 0.45);
    foot(ctx, [M.nearF[2][0], M.nearF[2][1]], [[104, 3.4], [130, 4.2], [156, 4.6], [182, 4.2], [206, 3.2]], 1.1, ochre, edge, toeOpt);
    foot(ctx, [M.nearH[2][0], M.nearH[2][1]], [[18, 3.6], [42, 4.6], [66, 5.4], [94, 4.8], [122, 3.4]], 1.15, ochre, edge, toeOpt);
    // からだ: りんかくの ほぼ ぜんぶに とげ（おなかの 下・あごの 下・足の うらは のぞく）。せなかは 大きく、しっぽ・あしは 小さく
    const { body, tips } = spikeMemo('moloch', () => {
      const o = bodyLine(M.body, { k: 3.4, step: 0.45 });
      // とげを 出さない ところ: はなさきと あごの 下・足の うら・おなかの 下（あしの あいだ）・目の 上の つの
      // （あしの つけねの へこんだ かどにも 出さない: へこみの とげは つけねが かさなって、だんの ような かどに なった）
      const sel = (x, y) => x < 56 && !(x < -84 && y > -3.6) && !(x < -73 && y > 0.4) && y < M.G - 3.6 && !(x > -46 && x < -30 && y > 9) && !(x > -60 && x < -45 && y > 7 && y < 13) && !(x > -30 && x < -9 && y > 6 && y < 13) && !(x > -84.6 && x < -76 && y < -6);
      const h = (x, y) => (y > 9 && x > -62 && x < -4 ? 1.6 : x < -74 ? 1.6 : x < -63 ? 2.6 : x < -9 ? (y < 4 ? 3.4 : 1.8) : Math.max(1.6, 2.8 - (x + 9) * 0.02));
      // あしの とげは 足の ほうへ すこし たおす（ななめの あしの ふちに まっすぐ 立てると かいだんの ように 見えた）
      const r = spiky(o, sel, { gap: 3.1, h, seed: 642, jit: 0.6, base: 0.4, tilt: (x, y) => (y > 9 && x > -62 && x < 0 ? [0, 0.55] : [0.15, -0.1]) });
      return { body: r.pts, tips: r.tips };
    });
    shape(ctx, body, vgrad(ctx, -22, 22, ['#c99640', ochre, '#e2b866', '#eed6a0']), null);
    // まだらの 場所（[x, y, rx, ry, かたむき]）: せなかの 上の ほうに 大きく（左右に ならぶ ものの 手前がわ）、わきの 下に 中くらい、しっぽに 3つ。
    // 大きさ・形・間を そろえない
    const patches = [
      [-52, -12, 6, 5.2, 0.4], [-38.6, -17.4, 7.2, 4.6, -0.1], [-25, -14.6, 6.2, 5.4, 0.25], [-14.6, -7.4, 4.6, 4.2, -0.4],
      [-49, 1.6, 5.4, 3.6, 0.2], [-34, -1, 6.6, 4, -0.15], [-21, 2, 4.2, 3.4, 0.35], [-42, 8.4, 3.4, 2.4, 0],
      [3, -4.6, 5.6, 4.6, 0.1], [17, -6, 5, 3.8, -0.2], [30, -8.4, 4.2, 3.2, 0.15], [41.6, -10.6, 3.2, 2.6, 0],
      [-78.6, -4.4, 3.4, 2.2, 0.3], [-69.6, -13.6, 3.6, 3, 0],
    ];
    within(ctx, body, () => {
      // おなかの うすい 色
      within(ctx, ell(-36, 2.4, 25, 12, 24), () => {
        ctx.fillStyle = vgrad(ctx, 3, 14, ['rgba(240,222,176,0)', 'rgba(240,222,176,0.8)', 'rgba(240,222,176,0.3)']);
        ctx.fillRect(-68, 3, 70, 12);
      });
      const rp = seeded(643);
      for (const [x, y, rx, ry, rot] of patches) {
        // ふちを 大きく ゆらした まだら（ふちは こい ちゃいろ → 中は あかちゃいろ。ふちは うすく ぼかす）
        // （v0.31.0 見なおし: ふちに 太い こい 線を ひいたら はんこや シールに 見えたので、線を やめて ふちの 色を うすく した）
        const e = ell(x, y, rx, ry, 12, rot).map(([px, py]) => [px + (rp() - 0.5) * rx * 0.55, py + (rp() - 0.5) * ry * 0.55]);
        shape(ctx, e, 'rgba(120,52,22,0.62)', null);
        shape(ctx, e.map(([px, py]) => [x + (px - x) * 0.86, y + (py - y) * 0.82]), 'rgba(160,72,32,0.85)', null);
        shape(ctx, e.map(([px, py]) => [x + (px - x) * 0.72, y + (py - y) * 0.66]), '#b0582a', null);
      }
      // せなかの まんなかの うすい すじ（くびの こぶの うしろ → しっぽの つけね）。ななめ 上から すこし 見えて いる せなかの まんなかの 線。
      // 左右の まだらの あいだを とおり、まだらの 上に かさなる。はばは ほそく、両はしで ほそく なる
      // （v0.31.0 見なおし: はじめは りんかくの すぐ 上に ひいて、ふちの とげに かくれて 見えなかった）
      const mid = [];
      for (let x = -60; x <= 0; x += 3) {
        const top = x < -11 ? M.D.y - M.D.ry * Math.sqrt(Math.max(0, 1 - ((x - M.D.x) / M.D.rx) ** 2)) : along(M.tail, x) - 10.2;
        mid.push([x, top + 3.4 + Math.sin(x * 0.7) * 0.25]);
      }
      const hwAt = (x) => 1.3 * Math.min(1, (x + 60) / 8, (2 - x) / 10);
      shape(ctx, [...mid.map(([x, y]) => [x, y - hwAt(x)]), ...mid.slice().reverse().map(([x, y]) => [x, y + hwAt(x)])], 'rgba(246,230,182,0.92)', null);
      // 目から うしろへの こい すじ
      stroke(ctx, [[-82, -4.4], [-77, -3.4], [-72, -2]], 'rgba(92,44,20,0.7)', 1.6);
    });
    within(ctx, body, () => paleTips(ctx, tips, 'rgba(250,236,196,0.85)', 0.45));
    volume(ctx, body, { dark: 0.16, wide: 2.6, light: 0.1 });
    // からだの 上の とげ（はだから つき出る 円すい。大きい とげは せなかと わきの ゆるい 列、あいだに 小さい とげ）。
    // とげの 色は 下の はだの 色に あわせる（まだらの 上は こい あかちゃいろ）。つけねは かげで こく、先は あかるい
    const inPatch = (x, y) => patches.some(([px, py, rx, ry]) => ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 0.8);
    const spikes = spikeMemo('molochIn', () => {
      const out = [];
      const r = seeded(644);
      const add = (x, y, len, w) => out.push([x, y, len, w]);
      // どうの 大きい とげの 列（6列。ドームの 形に そって、わきの 下まで）と、あいだの 小さい とげ
      // （v0.31.0 見なおし: 4列と まばらな 小さい とげでは、どうが なめらかで ふちだけ とげに 見えたので、列を ふやし 大きく した）
      const Dm = M.D;
      const dome = (x, f) => Dm.y + Dm.ry * f * Math.sqrt(Math.max(0, 1 - ((x - Dm.x) / Dm.rx) ** 2));
      for (const [f, len, x0, x1] of [[-0.84, 3.4, -57, -15], [-0.6, 3.3, -58, -14], [-0.34, 3.2, -58, -14], [-0.06, 3, -58, -14], [0.22, 2.7, -58, -14], [0.48, 2.3, -57, -15], [0.72, 2, -54, -18], [0.92, 1.7, -50, -22]]) {
        for (let x = x0 + r() * 3; x < x1; x += 3.7 + r() * 2.2) add(x, dome(x, f) + (r() - 0.5) * 1.6, len * (0.8 + r() * 0.4), 1.45);
      }
      for (let k = 0; k < 52; k++) {
        const x = -59 + r() * 46;
        const y = -22 + r() * 32;
        if (((x - Dm.x) / (Dm.rx - 2)) ** 2 + ((y - Dm.y) / (Dm.ry - 1.6)) ** 2 < 0.92) add(x, y, 1.3 + r() * 0.9, 0.75);
      }
      // しっぽ（上・まんなか・下の 3列 と 小さい とげ）。先まで 太いので とげも 先まで 大きめ
      for (let x = -7; x < 46; x += 3.4 + r() * 1.6) {
        const yc = along(M.tail, x);
        const w = M.hw(x) / 10;
        add(x, yc - M.hw(x) * 0.5 + (r() - 0.5), 2.6 * w + 0.9, 1.1 * w + 0.45);
        add(x + 1.6, yc + (r() - 0.5), 2 * w + 0.8, 0.9 * w + 0.4);
        add(x + 2.6, yc + M.hw(x) * 0.45, 1.6 * w + 0.6, 0.7 * w + 0.35);
      }
      // あたま・こぶ・あし
      for (const [x, y, len] of [[-71.6, -16.4, 2.8], [-67.2, -16.6, 3], [-69.4, -11, 1.8], [-80.4, -1.6, 1.2], [-75.8, -5.6, 1.4], [-86.2, -3.2, 1], [-51, 10.4, 1.6], [-50, 15.4, 1.2], [-19.6, 10.4, 1.8], [-21.6, 15.4, 1.3], [-12.6, 6.6, 1.6]]) add(x, y, len, 0.8);
      return out;
    });
    // とげの むき: はだの 外へ（せなかは 上・すこし うしろ、わきは 外、おなかの ふちだけ 下）。わきの 面の とげは こちらへ つき出るので、
    // 上・うしろへ たおした みじかい 円すいに 見せる（ちぢめる）。ドームの ふちに 近いほど ふちの 外むき（だえんの 法線）に よせる
    // （v0.31.0 見なおし: からだの まんなかから 外へ むけたら、下や よこを むく とげが 多く、画びょうや シールを ちらした ように 見えた）
    const mix = (a0, a1, t) => a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * t;
    const upBack = -PI / 2 + 0.6;
    for (const [x, y, len, w] of spikes) {
      let a = upBack;
      let f = 1;
      if (x > -9) {
        // しっぽ: 上の 列は 上・うしろ、まんなかは うしろ上、下の 列は 下・うしろ
        const yc = along(M.tail, x);
        const o = Math.max(-1, Math.min(1, (y - yc) / (M.hw(x) * 0.5)));
        a = -0.62 + o * (o < 0 ? 0.5 : 1.2);
      } else if (x < -62) {
        // あたまと くびの こぶ: こぶの まんなかから 外へ（上へ すこし よせる）
        a = y < -9 ? mix(Math.atan2(y + 13.4, x + 69.4), -PI / 2, 0.25) : upBack;
      } else if (y > 6 && (x < -44 || x > -29)) {
        a = -0.15; // あしの うしろがわ（うしろへ）
      } else {
        const u = (x - M.D.x) / M.D.rx;
        const v = (y - M.D.y) / M.D.ry;
        const rr = Math.hypot(u, v);
        const k = Math.max(0, Math.min(1, (rr - 0.5) / 0.42));
        // （前の ふちの とげが 前（あたまの ほう）を むくと へんなので、上むきより 前へは たおさない）
        let an = Math.atan2(v / M.D.ry, u / M.D.rx);
        if (an < -PI / 2 - 0.35 || an > PI * 0.8) an = -PI / 2 - 0.35;
        a = mix(upBack, an, k * k * (3 - 2 * k));
        f = 0.72 + 0.28 * k;
      }
      const dark = inPatch(x, y);
      thorn(ctx, x, y, a, len * f, w, dark ? { fill: '#e09a68', base: '#7a3416', shade: 'rgba(60,20,6,0.45)', edge: 'rgba(60,24,8,0.7)' } : { fill: '#f8e8b8', base: '#b8842e', shade: 'rgba(110,64,20,0.38)', edge: 'rgba(96,58,20,0.62)' });
    }
    shape(ctx, body, null, edge, 0.5);
    // 口（とじて おだやか）・はなの あな・目（目の 上は つの）
    within(ctx, body, () => stroke(ctx, [[-91.6, 0.2], [-88, 1.2], [-83, 1.6], [-78.4, 1.6]], 'rgba(60,30,12,0.8)', 0.5));
    disc(ctx, -89.2, -2.4, 0.45, '#3a1e0a');
    const ex = -81.2;
    const ey = -4;
    disc(ctx, ex, ey, 2.2, '#c08a40', 'rgba(70,40,14,0.6)', 0.35);
    mEye(ctx, ex, ey, 1.6, { iris: '#6a4020', pupil: 'round', pr: 0.5, ring: 'rgba(30,16,6,0.9)' });
  },
};


// ビーズの ような うろこ（つぶを すきまなく ならべた はだ）: 形 pts の 中に、ずらして ならべた つぶ（六角に つめて、位置を すこし ゆらす。
// 格子に 見えない ように）。つぶ 1つは 左上が あかるく 右下に かげ。ぜんぶの つぶを 2つの パスに まとめて 2回で ぬる（数千こ でも おそく ならない）
function beads(ctx, pts, gap, r, light, dark, seed, where = null) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  const L = [];
  const D = [];
  for (let y = y0, row = 0; y < y1 + gap; y += gap * 0.87, row++) {
    for (let x = x0 + (row % 2) * gap * 0.5; x < x1 + gap; x += gap) {
      const px = x + (rnd() - 0.5) * gap * 0.35;
      const py = y + (rnd() - 0.5) * gap * 0.35;
      const rr = r * (0.75 + rnd() * 0.5);
      if (where && !where(px, py)) continue;
      L.push([px - rr * 0.22, py - rr * 0.26, rr * 0.6]);
      D.push([px + rr * 0.2, py + rr * 0.24, rr]);
    }
  }
  within(ctx, pts, () => {
    for (const [list, color] of [[D, dark], [L, light]]) {
      ctx.beginPath();
      for (const [x, y, rr] of list) {
        ctx.moveTo(x + rr, y);
        ctx.arc(x, y, rr, 0, PI * 2);
      }
      ctx.fillStyle = color;
      ctx.fill();
    }
  });
}

// ---------- アメリカドクトカゲ（アミメの すがた。真横・左むき・おなかを じめんに ちかづけて のし のしと あるく） ----------
// 資料の 数字: 全長 35〜55cm。しっぽは みじかく 全長の 4ぶんの1〜3ぶんの1（どうより はっきり みじかい）で、
// えいようを ためて ソーセージの ように 太く、先は まるい。からだは 太い つつ形で おもく、あしは みじかく 太く つめが つよい。
// あたまは はばが ひろく まるく、はなさきは まるい（目は 小さい）。はだは ぜんぶ ビーズの ような まるい つぶ（つやは ない）。
// 色: くろの 地に ピンク〜サーモンオレンジの ふぞろいな まだら（くろい あみの 目で くぎられる。左右も そろわない）。
// しっぽは くろと ピンクの わ（4〜5本。はばは ふぞろい）。あたまは ほとんど くろく、上に 小さな ピンクの てん が すこし。
// 絵の 比: はなさき x = -97、あたまの うしろ x = -72（あたま 25）、おしりの あな x = 13（あたまから おしりまで 110）、しっぽの 先 x = 68
// （しっぽ 55 ＝ 全長の 3わり、あたまから おしりまでの 5わり）。
// どうの ふかさ 25（ずっしり）、おなかは じめんの すぐ 上。
// ヒョウモントカゲモドキとの ちがい: ずっと おもく ひくい、つやの ない つぶの はだ、くろに ピンク、目が 小さい。
// アオジタトカゲとの ちがい: つぶの はだと くろ・ピンク、しっぽが もっと みじかく 太い、どうも みじかい
const GILA = (() => {
  const G = 31.6; // （v0.31.0 見なおし 2: じめんを 2 さげて、ひじ・ひざの おれまがりが おなかの 下に 見える ように した）
  // あるく すがた（コモドオオトカゲの 組み方。たいかくの あしが いっしょに 前へ）。あしは みじかく 太い。
  // ひじ・ひざが おなかの 下に 見える くらいの 高さ（うもれると あしが ないように 見えた）
  // （v0.31.0 見なおし 2: あしの 先を まるい 足の うらの だえんに したら、ひじ・ひざも ゆびも ない ミトンや アザラシの ひれに 見えた。
  //   上うで（もも）→ ひじ（ひざ）で おれて → みじかい まえうで（すね）→ 手くびから 5本の みじかい ゆびを じめんに ひろげる 形に した）
  const nearF = [[-52, 15, 6.4], [-39.4, 24.4, 4], [-47.6, 28.4, 3]];
  // むこうの まえあしは うしろへ ひいた ところ（たいかくの 歩き方）。てまえの まえあしの うしろに 手と つめが 見える
  // （v0.31.0 見なおし: てまえの まえあしの すぐ うしろに かさねたら、つめも つぶも ない くろい 四角に 見えたので、うしろへ ずらした）
  const farF = [[-45, 13.6, 5.6], [-31, 23.4, 3.6], [-27.2, 28.4, 2.7]];
  const nearH = [[6, 16, 7.8], [-5.6, 24.8, 4.5], [2.6, 28.6, 3.2]];
  const farH = [[12, 14, 6.8], [1, 24, 4], [-3.6, 28.4, 2.8]];
  // くび → どう → しっぽ（1本の 芯）。しっぽは じめんに のって 太い まま、先は まるい
  // （v0.31.0 見なおし: どうを 127 に したら ながい つつに 見えたので、どうを みじかく ふかく し、しっぽの つけねで すこし くびれさせた。
  //   しっぽの 先を x = 83 → 68 に みじかく した: おしりの あな（x = 13）から 先まで 55 ＝ 全長の 3わり・あたまから おしりまでの はんぶん。
  //   83 では 全長の 4わり ちかくで、資料の「全長の 3ぶんの1 まで」より ながかった）
  const spine = [[-73, 5.6], [-60, 6.6], [-44, 7], [-28, 7.2], [-12, 7.4], [4, 8.4], [17, 11], [29, 14.2], [41, 16.6], [52, 18], [62, 18.6]];
  const spineW = [19.4, 24.6, 28.6, 30, 30.2, 29.4, 27.6, 24, 21.8, 20.8, 19.8, 18.4, 16.4, 13.8, 10.6];
  return {
    G, nearF, farF, nearH, farH, spine, spineW,
    body: [
      { e: [-79.6, 3.8, 12.2, 10.2, -0.04] }, // あたまの うしろ（はばが ひろく まるい。大きな あたま）
      { c: [-82, 4.8, 8.8, -92, 7.2, 6.2], k: 3 }, // はなづら（ふかく まるい）
      { e: [-93.6, 7.8, 3.9, 5.2, 0], k: 1.6 }, // はなさき（まるい）
      { e: [-84, 12.4, 11.4, 3.8, 0.03], k: 2 }, // した あご
      ...tailParts(spine, spineW, { n: 32, k0: 4, k1: 0.4 }),
      ...chain(nearF, 1.3),
      ...chain(nearH, 1.4),
    ],
    far: [...chain(farF, 1.3), ...chain(farH, 1.4)],
  };
})();

// じめんに ひろげた みじかい ゆび（アメリカドクトカゲ）: 手くび J → ゆびの ふし（じめん）→ 先。toes = [[じめんの 上の むき(度), 長さ], …]
// （180 = 前、90 = 見る 人の ほう、270 = おく。じめんの 面を ななめ上から 見るので、よこの むきは 0.3 に ちぢめる）。
// ゆびは まるい つぶを ならべた 形（ビーズの はだ）で、先に うすい 色の つめ
function beadToes(ctx, J, toes, w, fill, edge, nail, clawLen, G, light) {
  const [x0, y0] = J;
  for (const [deg, len] of toes) {
    const a = (deg * PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a) * 0.3;
    const kn = [x0 + ux * len * 0.3, G - w * 0.55 + uy * len * 0.3];
    const tip = [x0 + ux * len, G - w * 0.45 + uy * len];
    tube(ctx, [[x0, y0], kn, tip], w, fill, edge, 0.35);
    // つぶ（ゆびの 上に 2〜3こ）
    for (const f of [0.45, 0.72]) disc(ctx, kn[0] + (tip[0] - kn[0]) * f, kn[1] + (tip[1] - kn[1]) * f - w * 0.12, w * 0.3, light);
    const ang = Math.atan2(tip[1] - kn[1], tip[0] - kn[0]);
    claw(ctx, tip, ang + (ux < 0 ? -0.35 : 0.35), clawLen, w * 0.62, nail, 'rgba(70,56,40,0.85)', ux < 0 ? -0.45 : 0.45);
  }
}
const gilaMonster = {
  group: 'helo', level: 3, similar: ['leopardGecko', 'blueTongueSkink', 'shingleback', 'tegu'],
  box: [-98, -9, 68, 34],
  draw(ctx) {
    const edge = '#0c0a08';
    const black = '#25211e';
    const farC = '#151210';
    const pink = '#e8907a';
    const Gm = GILA;
    const nail = '#c8b8a4';
    groundShadow(ctx, -70, 58, Gm.G + 0.4);
    // ゆび（太く みじかい 5本の ゆびを じめんに ひろげ、先に つよい つめ）。おくの ゆび → 手前の ゆびの じゅん
    const toes = (L) => [[222, L * 0.62], [196, L * 0.9], [176, L], [154, L * 0.92], [118, L * 0.66]];
    const bead = 'rgba(255,236,224,0.16)';
    beadToes(ctx, Gm.farF[2], toes(4.6), 1.7, farC, edge, nail, 1.9, Gm.G, bead);
    beadToes(ctx, Gm.farH[2], toes(5), 1.8, farC, edge, nail, 2, Gm.G, bead);
    // むこうがわの あし: こい くろの まるい 形に、からだと 同じ つぶ（すこし くらく）と 小さな くすんだ ピンク
    const farShapes = blob(Gm.far, { k: 2.2, step: 0.5, all: true });
    for (const f of farShapes) {
      shape(ctx, f, farC, edge, 0.45);
      within(ctx, f, () => {
        for (const [x, y, r] of [[-33.6, 21.2, 1.3], [-30.4, 25.4, 0.9], [5.4, 19, 1.4], [0.4, 23.6, 1]]) shape(ctx, ell(x, y, r, r * 0.7, 8, 0.3), 'rgba(196,112,92,0.55)', null);
      });
      beads(ctx, f, 1.5, 0.6, 'rgba(255,236,224,0.14)', 'rgba(0,0,0,0.4)', 654);
    }
    beadToes(ctx, Gm.nearF[2], toes(6.4), 2.1, black, edge, nail, 2.2, Gm.G, 'rgba(255,236,224,0.24)');
    beadToes(ctx, Gm.nearH[2], toes(7), 2.2, black, edge, nail, 2.3, Gm.G, 'rgba(255,236,224,0.24)');
    const body = bodyLine(Gm.body, { k: 4, step: 0.55 });
    shape(ctx, body, vgrad(ctx, -6, 28, ['#3a3430', black, '#1c1916', '#2a2420']), null);
    within(ctx, body, () => {
      // ピンク〜サーモンの まだら（くろい あみの 目で くぎられる）: ずらした ます目に まだらの たねを おき、となりと の 間の 半分より
      // すこし 小さい ゆがんだ 形に する（あいだに のこる くろが あみの 目に なる）。いくつかは ぬかして くろい ところを のこし、
      // いくつかは 大きく して となりと つなげる（そろった タイルに 見えない ように）。わきの 下は 小さく まばら
      const rnd = seeded(651);
      const top = (x) => along(Gm.spine, x) - 13;
      const cells = [];
      for (let row = 0, y = 0; row < 5; row++, y += 5.2) {
        for (let x = -68 + (row % 2) * 3.4 + rnd() * 2; x < 22; x += 6.2 + rnd() * 1.6) {
          const yy = top(x) + 2.2 + y + (rnd() - 0.5) * 2;
          if (rnd() < (row > 2 ? 0.5 : 0.18)) continue;
          const big = rnd() < 0.25 ? 1.45 : 1;
          const sc = (row > 2 ? 0.7 : 1) * big;
          cells.push([x, yy, 3.3 * sc * (0.8 + rnd() * 0.4), 2.5 * sc * (0.8 + rnd() * 0.4), (rnd() - 0.5) * 1.2]);
        }
      }
      for (const [x, y, rx, ry, rot] of cells) {
        const e = ell(x, y, rx, ry, 11, rot).map(([px, py]) => [px + (rnd() - 0.5) * rx * 0.5, py + (rnd() - 0.5) * ry * 0.5]);
        shape(ctx, e, rnd() < 0.4 ? '#ec9a66' : pink, null);
      }
      // あしの 小さな まだら
      for (const [x, y, r] of [[-46, 21, 1.7], [-42.6, 24.4, 1.3], [0, 21, 1.9], [-3, 25, 1.3], [-51, 26.6, 1]]) shape(ctx, ell(x, y, r, r * 0.7, 8, rnd()), pink, null);
      // あたまの 上の 小さな ピンクの てん
      for (const [x, y, r] of [[-80, -2.6, 1.3], [-75.4, -1.6, 1.1], [-84.6, -0.4, 0.9], [-77, 1.4, 0.8]]) shape(ctx, ell(x, y, r, r * 0.75, 8, rnd()), 'rgba(232,144,122,0.85)', null);
      // しっぽの くろと ピンクの わ（ピンク 4本。はばも 間も 1本ずつ ちがえ、ふちは ぎざぎざ。ピンクの 中に くろい てん、くろの 中に ピンクの てん）
      for (const [x, w, sd] of [[21.6, 7.6, 1], [34.4, 4.8, 2], [44.6, 6.4, 3], [56.4, 4.2, 4]]) {
        crossBand(ctx, Gm.spine, x, w, 13, 13, pink, 6520 + sd, { jag: 1.1, lean: (sd % 2 ? 1.6 : -1.2) });
      }
      for (const [x, y, r, c] of [[25, 14.4, 1.1, '#25211e'], [47.4, 17.6, 1, '#25211e'], [39.4, 12.8, 0.9, pink], [52.6, 20.6, 1, pink], [29.6, 19.6, 0.8, '#25211e']]) shape(ctx, ell(x, y, r, r * 0.8, 8, rnd()), c, null);
    });
    // ビーズの ような つぶの はだ（つやの ない まるい つぶ。くろの ところは 光る がわ、ピンクの ところは かげの がわが 目だつ）
    beads(ctx, body, 1.55, 0.62, 'rgba(255,236,224,0.24)', 'rgba(0,0,0,0.32)', 653);
    volume(ctx, body, { dark: 0.2, wide: 3, light: 0.08 });
    shape(ctx, body, null, edge, 0.55);
    // 口（とじて おだやか。ながく まっすぐ）・はなの あな・小さな 目
    within(ctx, body, () => stroke(ctx, [[-96.6, 9.6], [-92, 10.6], [-86, 11.1], [-79, 11.3], [-73.6, 11.4]], 'rgba(0,0,0,0.9)', 0.6));
    shape(ctx, ell(-94.2, 5.4, 0.8, 0.6, 10, 0.2), '#000', null);
    shape(ctx, ell(-71.6, 5.4, 1, 1.3, 10), '#0a0806', null);
    disc(ctx, -84, 2.8, 1.85, 'rgba(120,96,84,0.55)');
    mEye(ctx, -84, 2.8, 1.35, { iris: '#2a1e16', pupil: 'round', pr: 0.6, ring: 'rgba(0,0,0,0.95)' });
    stroke(ctx, [[-86.2, 1.8], [-84, 0.8], [-81.8, 1.8]], 'rgba(255,230,210,0.25)', 0.5);
  },
};


// ---------- ウミイグアナ（ふだんの 色の オス。真横・左むき・くろい ようがんの いわに ひくく ふせ、つめで いわを つかむ） ----------
// 資料の 数字: 全長 0.6〜1.3m（島で ちがう）。からだは ずんぐりして よこに はった あし。あたまは みじかく 高く、はなさきは とても まるく
// 四角に ちかい（ぶつ切りの 形）。あたまの 上と よこは ごつごつした 円すいの つぶ（オスは 大きい）、上に 白っぽい しおの かたまり。
// くびの うしろから せなか・しっぽへ 円すいの とげの 列（くびの うしろが いちばん 高い）。あしは 力づよく、つめは ながく まがって するどい。
// しっぽは からだより 長く、よこから おしつぶした 形（よこから 見て 高さの ある かい（パドル）の 形）。色は くすんだ くろ〜こい はいいろ。
// 絵の 比: はなさき x = -98、あたまの うしろ x = -78（あたま 20、高さ 15）、おしり x = -8（あたまから おしりまで 90）、しっぽの 先 x = 96（しっぽ 約 105）。
// どうの ふかさ 21、しっぽの 高さ 22（つけねの すぐ うしろ x = 10〜40。どうより すこし 高く、上の ふちに とげの 列が つづく かい（パドル）の 形）。
// いわは ひくい ようがんの いわ だけ（とりの とまり木と 同じ あつかい）。前あしは いわの 前の かどを、うしろあしは いわの だんの かどを つかみ、
// ながい つめが かどに かかる。
// グリーンイグアナとの ちがい: くろく、はなさきが まるく ごつごつ、ほおの 大きな うろこと のどぶくろが ない、しっぽは 高く ひらたく くろい しまが ない。
// コモドオオトカゲとの ちがい: せなかの とげの 列、とても まるい 顔、小さめ
const AMBLY = (() => {
  const G = 42.6; // じめん（いわの 下と しっぽの 先）
  // ようがんの いわ（かどの ある ごつごつした かたまり。まえの だん → くぼみ → うしろの だん → うしろへ ななめに おちる）
  // （v0.31.0 見なおし 2: なめらかな まるい 丸太の 形に 同じ 間かくの たての すじと まるい あなを ならべたら、ナマコや パンに 見えた。
  //   また イグアナと 同じ すみ色だと かげ絵で からだと いわが ひとつの かたまりに なり、あしが きえた。
  //   いわは かどで おれる 上の ふち・たいらな 面・ふぞろいな 高さの かたまりに し、色は ちゃいろっぽい はいいろ（からだより あかるい）、
  //   長さは からだの 下だけ（x = -83〜22）。まんなかを くぼませて、おなかと いわの あいだに すきまを 見せる（かげ絵でも あしが わかる））
  const rock = [
    [-80.6, G], [-83.4, 38.6, 1], [-82.2, 34.4, 1], [-80.4, 30.8, 1], [-79.4, 27.4, 1], [-76.8, 24.6, 1], // 前の 面（すこし えぐれる）と 前の かど
    [-71.6, 23.6, 1], [-66.4, 24.2, 1], [-61.8, 23.2, 1], [-57.6, 23.8, 1], // 前の だんの 上
    [-55.4, 26.4, 1], [-51.2, 28.6, 1], [-46.6, 29.8, 1], [-41.4, 29.2, 1], [-37.2, 30.4, 1], [-33.4, 29.6, 1], // おりる 面と くぼみ
    [-30.2, 27.4, 1], [-27.6, 24.4, 1], // のぼる 面（うしろの だんの かど）
    [-21.4, 23.2, 1], [-15.6, 24, 1], [-9.2, 23, 1], [-4.4, 24.4, 1], // うしろの だんの 上
    [0.8, 27.2, 1], [5.4, 28.4, 1], [9.6, 31.6, 1], [14.2, 33.4, 1], [17.6, 36.8, 1], [21.4, 39.6, 1], [22.4, G], // うしろへ おちる 面
    [10, G + 0.3], [-6, G - 0.2], [-24, G + 0.3], [-44, G - 0.1], [-62, G + 0.2],
  ];
  // 面（光は 左上から: 上を むいた 面が いちばん あかるく、左を むいた 面は すこし あかるく、右を むいた 面は くらい）。
  // 面の さかいは かどで おれる 線（いわの 中の すじ ではなく、面の むきの ちがいで ごつごつを 出す）
  const faces = [
    ['top', [[-76.8, 24.6], [-71.6, 23.6], [-66.4, 24.2], [-61.8, 23.2], [-57.6, 23.8], [-58.6, 26.8], [-64, 27.8], [-70.4, 27.2], [-75.6, 27.8]]],
    ['left', [[-79.4, 27.4], [-76.8, 24.6], [-75.6, 27.8], [-74.6, 33.6], [-76.2, 39.4], [-80.6, G], [-83.4, 38.6], [-82.2, 34.4], [-80.4, 30.8]]],
    ['right', [[-57.6, 23.8], [-55.4, 26.4], [-51.2, 28.6], [-52.6, 32.4], [-57.4, 31.6], [-58.6, 26.8]]],
    ['top', [[-51.2, 28.6], [-46.6, 29.8], [-41.4, 29.2], [-37.2, 30.4], [-33.4, 29.6], [-34.6, 32.6], [-42, 33.2], [-48, 33.6], [-52.6, 32.4]]],
    ['left', [[-33.4, 29.6], [-30.2, 27.4], [-27.6, 24.4], [-26.4, 28.2], [-28.4, 33.8], [-34.6, 32.6]]],
    ['top', [[-27.6, 24.4], [-21.4, 23.2], [-15.6, 24], [-9.2, 23], [-4.4, 24.4], [-5.6, 27.4], [-12.4, 28.6], [-20, 27.6], [-26.4, 28.2]]],
    ['right', [[-4.4, 24.4], [0.8, 27.2], [5.4, 28.4], [9.6, 31.6], [14.2, 33.4], [17.6, 36.8], [21.4, 39.6], [22.4, G], [12, G], [8.4, 37.4], [2.6, 33.2], [-5.6, 27.4]]],
  ];
  // かどの すじ（面の 下の さかいから 下へ のびる ふぞろいな われめ。間かくも 長さも ばらばら）
  const cracks = [
    [[-74.6, 33.6], [-73.2, 37.4], [-74.4, G]],
    [[-57.4, 31.6], [-55.2, 35.8], [-56.4, 39.6]],
    [[-42, 33.2], [-41.2, 36.2]],
    [[-28.4, 33.8], [-26.6, 38.2], [-27.8, G]],
    [[-12.4, 28.6], [-13.6, 31.4], [-11.8, 34.6], [-12.6, 37]],
    [[2.6, 33.2], [4.4, 38.6]],
  ];
  // むねを まえあしで すこし もちあげ（あたまを 上げる）、こしから うしろは うしろの だんに のる
  // （ひじ・ひざは おなかの 下へ はっきり 出す。からだの 中に うもれると くろい からだに とけて あしが 見えなかった）
  // まえあしは ほぼ たてに のばして むねを ささえる（まえうでが おなかの 下に 見える）
  // （v0.31.0 見なおし: ひじ・ひざ・手くびを 太い まるで つないだら、おもちゃの ボールの 関節に 見えたので、関節の 太さを へらして
  //   上うで・まえうで（もも・すね）が かどで おれる 形に した。むこうの あしも 先へ ほそく なる あしに する）
  const nearF = [[-61, 4.4, 5.4], [-52.6, 13.6, 3.1], [-64.6, 20.2, 2.1]];
  const farF = [[-54, 3, 4.4], [-45.4, 12.8, 2.6], [-53.4, 19.8, 1.8]];
  const nearH = [[-12, 10.4, 6.6], [-26.4, 16.6, 3.4], [-17.4, 21.6, 2.3]];
  const farH = [[-5, 9, 5.4], [-18, 15.4, 2.9], [-8.4, 21, 1.9]];
  // くび → どう → しっぽ（1本の 芯）。むねは まえあしで もちあげ、こしは うしろの だんの 上、しっぽは いわの うしろで じめんへ おりる
  const spine = [[-77, -2.6], [-64, 1], [-48, 4.6], [-30, 7.8], [-12, 10], [4, 11.6], [20, 13.6], [36, 17.6], [50, 23.6], [62, 30.6], [74, 36.8], [86, 40.4], [96, 42]];
  // しっぽは 高く ひらたい（よこから 見て 太い かい）。こし（x = -4 あたり）で すこし ほそく くびれてから、つけねの うしろで どうより
  // 高く なり（x = 10〜40 で 22）、先の 3ぶんの1 で すぼまる
  // （v0.31.0 見なおし: はじめは つけねから ずっと ほそく なって ふつうの しっぽに 見えたので、高さを たもつ ように した）
  // （v0.31.0 見なおし 2: どうと 同じ 高さの まま ほそく なると、まだ まるい ふつうの しっぽに 見えたので、こしで くびれて しっぽで
  //   また 高く なる 形に した。くびれとの ちがいで ひらたい かいに 見える）
  const spineW = [16.6, 20, 21, 21.2, 20.8, 20.2, 19.6, 18.8, 19.4, 21.2, 22.2, 22, 21, 19.2, 16.6, 13.2, 9.4, 5, 0.6];
  return {
    G, rock, faces, cracks, nearF, farF, nearH, farH, spine, spineW,
    body: [
      { e: [-84.6, -4.4, 9.8, 8.2, -0.08] }, // あたまの うしろ（高い）
      // はなさき（とても まるく 四角に ちかい。前の 面は ほぼ たて）
      { p: [[-98, -5.6], [-97.4, -8.8], [-95, -10.8], [-90, -11.8], [-86, -11.6], [-86, 3.2], [-93, 3.6], [-97.4, 1.2], [-98.4, -2.2]], k: 2.4 },
      { e: [-87, 2.2, 9.6, 3.2, 0.06], k: 2 }, // した あご
      ...tailParts(spine, spineW, { n: 36, k0: 4, k1: 0.35 }),
      ...chain(nearF, 1.8),
      ...chain(nearH, 2),
    ],
    far: [...chain(farF, 1.5), ...chain(farH, 1.7)],
  };
})();

// まがった ながい つめの ある ゆび（いわの かどに かける）: pts = ゆびの 芯（手くび → ゆびの 先）、つめは 先から ang の むきへ。
// bend が マイナスだと つめの 先が いわの 面の ほうへ まがって かどに ひっかかる
// （v0.31.0 見なおし 2: つめが みじかく こい 色で、小さな カードでは 見えなかったので、1.5ばいの 長さの うすい つの色に し、
//   ふちの 線も こげちゃに した。くろい ふちだと ほそい くろい 線に しか 見えなかった）
function gripToe(ctx, pts, w, fill, edge, ang, clawLen, nail, bend = -0.42) {
  tube(ctx, pts, w, fill, edge, 0.35);
  const [x, y] = pts[pts.length - 1];
  claw(ctx, [x, y], ang, clawLen, w * 0.82, nail, 'rgba(96,82,60,0.9)', bend);
}

const marineIguana = {
  group: 'iguana', level: 2, similar: ['greenIguana', 'komodoDragon', 'tuatara'],
  box: [-100, -20, 98, 45],
  draw(ctx) {
    const edge = '#141618';
    const slate = '#41474a';
    const farC = '#262a2c';
    const A = AMBLY;
    const nail = '#e4dac2';
    // じめんの かげ（いわの 下と、じめんに つく しっぽの 先）
    groundShadow(ctx, -86, 26, A.G + 0.2);
    groundShadow(ctx, 60, 98, A.G + 0.2);
    // ようがんの いわ（ちゃいろっぽい はいいろ。からだより あかるく、かげ絵では せの ひくい かたまり）
    shape(ctx, A.rock, vgrad(ctx, 23, A.G, ['#6a635c', '#5c5650', '#4c4741', '#3c3834']), '#2c2824', 0.55);
    within(ctx, A.rock, () => {
      const tone = { top: 'rgba(214,204,190,0.26)', left: 'rgba(196,186,172,0.1)', right: 'rgba(16,12,8,0.24)' };
      for (const [kind, f] of A.faces) shape(ctx, f, tone[kind], null);
      // 面の さかい（かどで おれる ほそい 線。上を むいた 面の 下の ふちだけ）
      for (const [kind, f] of A.faces) if (kind === 'top') stroke(ctx, [...f.slice(4), f[0]], 'rgba(40,34,28,0.45)', 0.4, false);
      for (const c of A.cracks) stroke(ctx, c, 'rgba(34,28,22,0.55)', 0.45, false);
      // あわの あと（大きさの ちがう 小さな あな。ところどころに かたまる）
      const r = seeded(667);
      for (const [cx, cy, n, spread] of [[-78, 31, 4, 3], [-66, 34, 3, 5], [-44, 36, 5, 6], [-18, 31, 3, 4], [-8, 37, 4, 5], [10, 38, 2, 3]]) {
        for (let k = 0; k < n; k++) {
          const x = cx + (r() - 0.5) * spread * 2;
          const y = cy + (r() - 0.5) * spread;
          const rr = 0.25 + r() * r() * 1.3;
          shape(ctx, ell(x, y, rr * 1.25, rr * 0.9, 8, r() - 0.5), 'rgba(30,24,20,0.6)', null);
          stroke(ctx, [[x - rr, y + rr * 0.7], [x + rr, y + rr * 0.7]], 'rgba(200,190,176,0.3)', 0.3);
        }
      }
      // しおの しぶき（上を むいた 面に 白っぽい 小さな 点）
      const s = seeded(668);
      for (let k = 0; k < 26; k++) {
        const x = -76 + s() * 74;
        const y = along(A.rock.slice(5, 22), x) + 0.8 + s() * 3.2;
        if (x > -30.4 && x < -27.4) continue;
        disc(ctx, x, y, 0.2 + s() * 0.35, `rgba(244,240,230,${0.35 + s() * 0.35})`);
      }
      // 上の ふちの 光と、じめんに ちかい ところの かげ
      stroke(ctx, A.rock.slice(4, 22).map(([x, y]) => [x + 0.3, y + 0.7]), 'rgba(230,222,208,0.3)', 0.8);
      shape(ctx, [[-86, 39.6], [24, 39.6], [24, 44], [-86, 44]], 'rgba(20,16,12,0.14)', null);
    });
    // むこうがわの あし（いわの 上で ゆびを ひろげ、つめを たてる）。ゆびを 先に 描いて、つけねを あしで かくす
    for (const [J, L] of [[A.farF, 5.4], [A.farH, 6.4]]) {
      const [x, y] = J[2];
      for (const [dx, dl] of [[-1.6, 0.8], [-0.4, 1], [0.8, 0.9]]) {
        const yt = along(A.rock.slice(5, 22), x - L + dx);
        gripToe(ctx, [[x, y], [x - L * 0.6 + dx, yt - 0.4], [x - L + dx * 1.6, yt + 0.2]], 1.3, farC, edge, PI * 0.62, 3.8 * dl, '#b4aa94', -0.3);
      }
    }
    farFill(ctx, A.far, farC, edge, 1.5, 0.5);
    // てまえの 足（いわを つかむ）。前あしは いわの 前の かど（x = -76.8）に ゆびを かけ、ながい つめが かどの 前の 面へ まがる。
    // うしろあしは うしろの だんの かど（x = -27.6）に 前の ゆびを かけ、うしろの ゆびは だんの 上で つめを たてる。
    // ゆびは からだより 先に 描いて、つけねを 手くび・足くびで かくす（v0.31.0 見なおし: 上から まるを かさねて かくしたら ボールに 見えた）
    const nf = A.nearF[2];
    for (const [ex, ey, a, dl] of [[-76.2, 24.8, PI * 0.6, 0.95], [-77.2, 25.8, PI * 0.56, 1.1], [-76.8, 27.2, PI * 0.52, 1], [-75, 26.2, PI * 0.47, 0.85]]) {
      gripToe(ctx, [[nf[0], nf[1]], [(nf[0] + ex) / 2 - 0.4, along(A.rock.slice(5, 12), (nf[0] + ex) / 2) - 0.7], [ex, ey]], 1.7, slate, edge, a, 5.4 * dl, nail);
    }
    const nh = A.nearH[2];
    for (const [ex, ey, a, dl, bd] of [[-27.4, 25, PI * 0.56, 1, -0.42], [-28.2, 26.6, PI * 0.52, 1.1, -0.42], [-27.2, 27.6, PI * 0.48, 0.9, -0.4], [-11.6, 23.6, PI * 0.2, 0.8, 0.3], [-8.8, 23.8, PI * 0.12, 0.7, 0.3]]) {
      const m = [(nh[0] + ex) / 2, Math.min(along(A.rock.slice(16, 22), (nh[0] + ex) / 2), 24) - 0.8];
      gripToe(ctx, [[nh[0], nh[1]], m, [ex, ey]], 1.7, slate, edge, a, 4.8 * dl, nail, bd);
    }
    // からだ（せなかの とげの 列と あたまの ごつごつも りんかくの 一部）
    const { body, tips } = spikeMemo('ambly', () => {
      const o = bodyLine(A.body, { k: 4, step: 0.5 });
      // せなかの 円すいの とげ: くびの うしろ（x = -72）が いちばん 高く、せなかで ひくく なり、しっぽの 上の ふちにも 先の ほうまで つづく
      // （v0.31.0 見なおし 2: しっぽで とげが きえると、まるい ふつうの しっぽに 見えたので、しっぽの 上の ふちの とげを のこした）
      const ridge = (x) => along(A.spine, x) - 8.8;
      const s1 = spiky(o, (x, y) => x > -78 && x < 86 && y < ridge(x), {
        gap: 3.2,
        h: (x) => (x < -70 ? 3.6 + (x + 78) * 0.3 : Math.max(1.7, 6 - (x + 70) * 0.05) * (x > 60 ? Math.max(0.45, (86 - x) / 26) : 1)),
        tilt: [0.3, 0], base: 0.5, seed: 662, jit: 0.5,
      });
      // あたまの 上と はなさきの ごつごつ（ひくく まるい つぶ）
      const s2 = spiky(s1.pts, (x, y) => x > -98.6 && x < -78 && y < -5.8, { gap: 2, h: 1, base: 0.55, seed: 663, jit: 0.6 });
      return { body: s2.pts, tips: s1.tips };
    });
    shape(ctx, body, vgrad(ctx, -14, 24, ['#5c6266', slate, '#363b3e', '#2c3032']), null);
    within(ctx, body, () => {
      // わきの うすい さびいろ（ふだんの 色でも すこし）
      ctx.fillStyle = rgrad(ctx, -34, 12, 22, ['rgba(140,86,56,0.2)', 'rgba(140,86,56,0)']);
      ctx.fillRect(-60, -10, 52, 40);
      // しっぽは よこに ひらたい 板なので、まるい つつの かげではなく 平らな 面の 光（上の ふちの すじに 光、下の ふちに かげ、
      // まんなかの 面は たいらに すこし あかるい）
      const tl = A.spine.slice(5, 11);
      const tw = (i) => [10.4, 10.9, 11, 10.4, 9, 7][i];
      stroke(ctx, tl.map(([x, y], i) => [x, y - tw(i) + 1.6]), 'rgba(190,198,202,0.3)', 1.1);
      stroke(ctx, tl.map(([x, y], i) => [x, y + tw(i) - 1.2]), 'rgba(0,0,0,0.22)', 1.6);
      // あたまの 上の 白っぽい しおの かたまり（はなさきと あたまの 上）
      shape(ctx, [[-97.6, -7.8], [-95, -10.6], [-90, -11.8], [-84, -11.2], [-80, -9.6], [-84, -7.8], [-90, -8.4], [-95, -6.6]], 'rgba(214,214,206,0.5)', null);
      blotches(ctx, body, 6, [0.6, 1.4], [0.5, 1], 'rgba(226,226,218,0.55)', 664, (x, y) => x < -82 && y < -6);
      // あしの まるみ（上うで・ももの 光）と、ひじ・ひざの しわ（くろい からだの 中で あしの 形が わかる ように）
      for (const [x, y, r] of [[-58, 8.4, 5.4], [-19, 13.2, 6.4]]) {
        ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(180,190,194,0.2)', 'rgba(180,190,194,0)']);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (const J of [A.nearF, A.nearH]) {
        const [x, y] = J[1];
        stroke(ctx, [[x - 3, y - 3.2], [x - 0.6, y - 1.4], [x + 1.6, y + 1]], 'rgba(0,0,0,0.5)', 0.6);
        stroke(ctx, [[x - 3.4, y + 0.4], [x - 1.4, y + 1.8], [x, y + 3.4]], 'rgba(0,0,0,0.4)', 0.5);
      }
    });
    within(ctx, body, () => paleTips(ctx, tips, 'rgba(130,136,138,0.55)', 0.45));
    // ごつごつした うろこ（からだ ぜんたいに 小さな つぶ。あたまの よこは 大きめの 円すいの つぶ）
    pebbles(ctx, body, 665, { dens: 150, r: 0.5, light: 'rgba(200,206,208,0.2)', dark: 'rgba(0,0,0,0.25)' });
    within(ctx, body, () => {
      const rk = seeded(666);
      for (let k = 0; k < 34; k++) {
        const x = -97 + rk() * 21;
        const y = -10.8 + rk() * 9.4;
        if (x < -95.4 && y > -3.2) continue;
        const rr = 0.5 + rk() * 0.7;
        // （光る 玉に すると あわに 見えたので、光は よわく、かげの がわを はっきり。つぶの 形は すこし とがらせる）
        disc(ctx, x + rr * 0.3, y + rr * 0.35, rr, 'rgba(10,12,12,0.45)');
        shape(ctx, [[x - rr * 0.85, y + rr * 0.3], [x - rr * 0.3, y - rr * 0.7], [x + rr * 0.1, y - rr * 0.95, 1], [x + rr * 0.6, y - rr * 0.5], [x + rr * 0.8, y + rr * 0.35], [x, y + rr * 0.75]], lgrad(ctx, x - rr, y - rr, x + rr, y + rr, ['#6e7478', '#4a5054', '#3a4044']), null);
      }
    });
    volume(ctx, body, { dark: 0.2, wide: 2.8, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // 口（とじて おだやか。口の かどは 上げない: 上げると わらった 顔に 見えた）・はなの あな・目
    within(ctx, body, () => stroke(ctx, [[-98, 0.2], [-94, 1.2], [-88, 1.7], [-82, 2], [-78.6, 2.4]], 'rgba(8,10,10,0.85)', 0.55));
    shape(ctx, ell(-95.6, -4.8, 0.9, 0.7, 10, 0.2), '#0c0e0e', null);
    const ex = -86.2;
    const ey = -5.8;
    disc(ctx, ex, ey, 2.3, '#4a5054', 'rgba(10,12,12,0.6)', 0.35);
    mEye(ctx, ex, ey, 1.6, { iris: '#6a5a46', pupil: 'round', pr: 0.5, ring: 'rgba(10,10,8,0.9)' });
    stroke(ctx, [[ex - 2.8, ey - 1.6], [ex, ey - 3], [ex + 2.8, ey - 1.6]], 'rgba(10,12,12,0.6)', 0.6);
  },
};


// からだに そった たての すじ（芯の i0〜i1、まわりの 角度 th0 を まんなかに はば ±hw）。見えない ところで 切る。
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

// ---------- シマヘビ（ふつうの しまの おとな。じめんに ねて ゆるい なみ。あたまを すこし もちあげる。ななめ上から） ----------
// 比率: 80〜150cm。ほそめの ナミヘビで、太さは しっぽの 手前まで ほぼ 同じ（はば ＝ 全長の 38ぶんの1）。しっぽは ながく、ゆっくり ほそく なる。
// あたまは だえん形で くびより すこし ひろい だけ（マムシ・ハブの さんかくでは ない）。ひとみは まるい〜すこし たて長、こうさいは あかい（見分けポイント）。
// 色: きいろっぽい ちゃいろ（わきの 下は うすい）に、くっきりした くろい たての すじが 4本（せなかの まんなかの 両わきに 2本、わきの 下に 1本ずつ）。
// すじは くびの うしろから はじまり、しっぽで うすく きえる。ななめ上から 見るので、せなかの 2本と 手前の わきの 1本の 3本が 見える
// （むこうの わきの 1本は かくれる）。目の うしろに こい すじ。おなかは きいろっぽい。うろこは なめらかで すこし つや。
// ヤマカガシとの ちがい: あか・くろの わきの もよう と くびの きいろい おびが なく、すっきりした くろい すじ。マムシとの ちがい: ほそながく まるい もようが ない
const fourLinedSnake = {
  group: 'colubrid', level: 2, similar: ['yamakagashi', 'mamushi', 'flyingSnake', 'glassLizard'],
  box: [-97, -19, 96, 14],
  draw(ctx) {
    const M = snakeBody({
      ctrl: [
        [-94, 8.4, 3], [-85, 9.8, 3], [-76, 8.8, 3.4], [-68, 5, 4.6], [-60, 1.4, 6.6], [-50, 0, 8.6], [-38, 0, 5.6], [-25, 0, -3.6], [-11, 0, -10],
        [3, 0, -9.6], [16, 0, -1.6], [29, 0, 7], [43, 0, 11], [57, 0, 8.4], [69, 0, 1.4], [80, 0, -4.4], [89, 0, -7.4], [96, 0, -8.6],
      ],
      n: 220,
      wTab: [[0, 2.5], [0.01, 3.6], [0.022, 4.5], [0.036, 4.9], [0.05, 4.6], [0.062, 3.8], [0.1, 4.3], [0.2, 5], [0.6, 5], [0.72, 4.5], [0.8, 3.6], [0.9, 2.1], [1, 0.4]],
      hTab: [[0, 1.8], [0.012, 2.7], [0.03, 3.5], [0.05, 3.7], [0.065, 3.5], [0.1, 3.9], [0.2, 4.5], [0.6, 4.5], [0.72, 4.1], [0.8, 3.3], [0.9, 2], [1, 0.4]],
      noseCap: 0.9,
      // 上から 多めに 見る（せなかの 2本の すじが 両方 見える ように。0.86 では むこうの すじが ふちに よって 見えにくかった）。
      // あたまだけ よこを こちらへ むけて あかい 目を 見せる
      pitch: 1.0,
      roll: (t) => -0.7 * (1 - Math.min(1, Math.max(0, (t - 0.06) / 0.05))),
    });
    const N = M.N;
    groundShade(ctx, M);
    const black = '#18140e';
    // すじの はじまり（くびの うしろ）と しっぽで きえる ところ
    const iS = 13;
    const fade = (i) => Math.min(1, (i - iS) / 4) * Math.max(0, Math.min(1, (N * 0.95 - i) / (N * 0.25)));
    drawBody(ctx, M, {
      base: '#b9a866', edge: '#2a2410', belly: '#e8dca4', bellyW: 0.78, scute: 'rgba(120,104,50,0.45)', net: 'rgba(60,50,20,0.14)', netPitch: 0.36, gloss: 0.13, dark: 0.26, headEnd: 10,
      paint: (c, a, b) => {
        // せなかは すこし オリーブ、わきの 下は うすい きいろ
        lineStripe(c, M, a, b, 0, 0.62, 'rgba(120,112,50,0.22)', { i0: 8 });
        lineStripe(c, M, a, b, 1.95, 0.4, 'rgba(240,228,170,0.4)', { i0: 6 });
        lineStripe(c, M, a, b, -1.95, 0.4, 'rgba(240,228,170,0.4)', { i0: 6 });
        // くろい たての すじ 4本（せなかの まんなかの 両わき・わきの 下）。はばは 1本ずつ すこし ちがう
        lineStripe(c, M, a, b, 0.34, 0.15, black, { i0: iS, taper: fade });
        lineStripe(c, M, a, b, -0.34, 0.14, black, { i0: iS, taper: fade });
        lineStripe(c, M, a, b, 1.42, 0.17, black, { i0: iS + 2, taper: fade });
        lineStripe(c, M, a, b, -1.42, 0.17, black, { i0: iS + 2, taper: fade });
      },
    });
    const sg = M.side(5);
    within(ctx, M.piece(0, 14), () => {
      // うわくちびるの うすい きいろ と 目の うしろの こい すじ
      const lip = [];
      for (let i = 1; i <= 9; i++) lip.push(M.S(i, sg * (PI / 2 + 0.4)));
      for (let i = 9; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.9)));
      shape(ctx, lip, 'rgba(238,226,170,0.55)', null);
      // 目の うしろの こい すじ（うしろへ ほそく とがる）
      // （目の うしろの はしから はじめ、うしろ下の あごの かどへ）
      const band = [];
      for (let i = 7; i <= 13; i++) band.push(M.S(i, sg * (PI / 2 - 0.72 + (i - 7) * 0.08)));
      for (let i = 13; i >= 7; i--) band.push(M.S(i, sg * (PI / 2 - 0.46 + (i - 7) * 0.1)));
      shape(ctx, band, 'rgba(40,32,16,0.45)', null);
      // あたまの 上の 大きな うろこ（ナミヘビの ふつうの あたま）
      for (const [i, w] of [[2, 0.5], [4, 0.75], [6.5, 0.85]]) {
        const ii = Math.round(i);
        stroke(ctx, [M.S(ii, -w), M.S(ii, 0), M.S(ii, w)], 'rgba(60,50,20,0.3)', 0.3);
      }
      for (const run of runs(M, () => 0, 2, 8)) stroke(ctx, run, 'rgba(60,50,20,0.28)', 0.3);
    });
    // 口の 線（とじた 口）
    within(ctx, M.piece(0, 24), () => stroke(ctx, [0, 2, 4, 6, 8].map((i) => M.S(i, sg * (PI / 2 + 0.36))), 'rgba(30,24,10,0.8)', 0.45));
    // あかい 目（まるい ひとみ）。あたまの よこの 上の ほう、はなさきから 目の はば 1つ ぶん うしろに おき、下に くちびるの うろこの 列を のこす
    // （v0.31.0 見なおし: はじめ 半径 1.9 で 口の 線の すぐ 上・はなさきの すぐ うしろに おいたら、ウナギや アヒルの くちばしの 顔に 見えた）
    const [ex, ey] = headAt(M, 6.2, PI / 2 - 0.86);
    mEye(ctx, ex, ey, 1.35, { iris: '#d8401e', pupil: 'round', pr: 0.42, ring: 'rgba(60,14,6,0.9)' });
    const [nx, ny] = headAt(M, 0.8, PI / 2 - 0.4);
    oval(ctx, nx, ny, 0.5, 0.4, '#1a1408', null);
  },
};


// ---------- オオアナコンダ（おもい からだを じめんに 2つ おりかえして かさねて よこたえ、あたまを ひくく 前に おく。ななめ上から） ----------
// 比率: 3〜6m（メスが 大きい）。とても 太く おもい。太さは くびの うしろから しっぽの 手前まで ほぼ 同じ（まんなかだけ ふくらませない。ツチノコに しない）。
// しっぽは みじかく（全長の 8ぶんの1）、さいごの 15% で 先へ とがって じめんに おく。
// あたまは ほそながく くびより すこし ひろい だけ、上は ひらたい。目と はなの あなは あたまの 上に ある（水に しずんで 目と はなだけ 出す ため）
// → 目と はなは あたまの 上の ふちに のせて、よこから 見ても 上に ある ことが わかる ように する。
// 色: くすんだ オリーブ みどり。せなかに 大きな くろい まるい もようが 2れつ（たがいちがい、間・大きさは ふぞろい）、
// わきには 小さな くろい わ（中が きいろ〜オレンジ）。目の うしろから あごの かどへ くろい すじと、それに そった オレンジの すじ。おなかは きいろっぽい。
// すがた: 手前の 列（あたま → 右へ）→ 右で おりかえして おくの 列（左へ）→ 左で おりかえして いちばん おくの 列（右へ）→ しっぽは 右はしで
// 手前へ まわって じめんに おく（Z の 字に たたんだ とぐろ）。となりの 列は すきま なく かさなる（おくの 列は 手前の 列の うしろに かくれる）。
// （v0.31.0 見なおし: はじめ 7ぶんの1 の 太さに したら 大きな いもむし・ツチノコに 見えたので、からだを 長く して 大きな なみを 2つ半 つけた）
// （v0.31.0 見なおし 2: 大きな なみの 山が 1つ 高く もりあがり、その 下に じめんの 見える アーチが できて、しゃくとりむしや ヒルに 見えた。
//   しっぽの 先も 切った ように 上を むいて いた。なみを やめ、からだを Z の 字に たたんで 列どうしを かさね（アーチを 作らない）、
//   たての ふれはばを からだ 3本ぶんの 重なりに おさえた。からだは 長く なった（約 420）ので、はばは 全長の 16ぶんの1 でも
//   あたまの 3ばい 以上 太く、おもい ヘビに 見える。ビルマニシキヘビの U字（2列・内がわに すきま）とも ちがう 形に なる）
const greenAnaconda = {
  group: 'boa', level: 1, similar: ['burmesePython', 'emeraldTreeBoa'],
  box: [-98, -50, 99, 22],
  draw(ctx) {
    const M = snakeBody({
      ctrl: [
        // 手前の 列（あたま → 右へ。ゆるく うねる）
        [-96, 0.8, 14], [-86, 1, 14.4], [-77, 0.5, 15], [-67, 0, 16.4], [-52, 0, 18], [-36, 0, 18.4], [-18, 0, 17], [0, 0, 15.6], [18, 0, 16.4], [36, 0, 17.6], [50, 0, 17.4],
        // 右の おりかえし → おくの 列（左へ）。おりかえしは 列の 間より すこし ふくらませる（きつい ヘアピンに すると 内がわの りんかくが
        // つぶれて、小さな すきまと かぎの 線が 出た）
        [61, 0, 15.6], [70, 0, 9], [73, 0, -1], [68, 0, -10.6], [57, 0, -15.4], [44, 0, -13.6], [28, 0, -11.4], [12, 0, -9.8], [-4, 0, -10.6], [-16, 0, -11.4],
        // 左の おりかえし → いちばん おくの 列（右へ）→ しっぽは 右はしで 手前へ まわる
        [-28, 0, -10.6], [-38, 0, -16.6], [-42, 0, -26.4], [-37.4, 0, -36.6], [-26, 0, -42.6], [-10, 0, -41.6], [8, 0, -40.6], [26, 0, -40], [44, 0, -40.4], [62, 0, -41], [77, 0, -37], [87.6, 0, -28.6], [93, 0, -18.6], [95, 0, -9.4],
      ],
      n: 296,
      // しっぽは みじかい: おしりの あな（0.86）までは 太い まま、そこから さいごの 15% で 先へ とがる。くびから しっぽの 手前まで 太さは ほぼ 同じ。
      wTab: [[0, 3.4], [0.009, 5], [0.022, 6.3], [0.036, 7], [0.047, 7], [0.056, 7.6], [0.078, 10.8], [0.1, 12.8], [0.6, 13.2], [0.84, 12.8], [0.88, 11], [0.93, 7], [0.97, 3.4], [1, 0.5]],
      hTab: [[0, 2.1], [0.009, 2.8], [0.022, 3.5], [0.036, 3.9], [0.05, 4.6], [0.078, 8.2], [0.1, 10.2], [0.6, 10.6], [0.84, 10.2], [0.88, 9], [0.93, 5.8], [0.97, 2.8], [1, 0.5]],
      noseCap: 1,
      tipCap: 2.4,
      pitch: 0.84,
      // あたまは よこを すこし こちらへ むけて、目の うしろの オレンジの すじを 見せる（目は 上の ふち）
      roll: (t) => -0.3 * (1 - Math.min(1, Math.max(0, (t - 0.045) / 0.045))),
    });
    const N = M.N;
    groundShade(ctx, M, { grow: 0.98 });
    // せなかの 大きな くろい まるい もよう（2れつ たがいちがい）と わきの くろい わ（中が きいろ〜オレンジ）。間・大きさ・形を ふぞろいに
    const rnd = seeded(681);
    // もようの 大きさは 絵の 長さで 決めて、芯の 番号（du）と まわりの 角度（dth）に なおす（まるい もようが まるく 見える ように）
    const step = M.total / (N - 1);
    const sz = (u, r, asp = 1) => [(r * asp) / step, r / Math.max(4, M.W[Math.max(0, Math.min(N - 1, Math.round(u)))])];
    const dors = [];
    const ocel = [];
    let side = 1;
    for (let u = 30; u < N * 0.95; ) {
      const r = (3.4 + rnd() * 1.8) * Math.min(1, M.W[Math.round(u)] / 10);
      const [du, dth] = sz(u, r, 0.9 + rnd() * 0.4);
      dors.push([u, side * (0.36 + rnd() * 0.2), du, dth, (rnd() - 0.5) * 0.5]);
      side = rnd() < 0.8 ? -side : side;
      u += du * (1.2 + rnd() * 0.8) + 2;
    }
    for (let u = 28; u < N * 0.93; ) {
      for (const sg of [1, -1]) {
        if (rnd() > 0.8) continue;
        const uu = u + (rnd() - 0.5) * 4 + (sg < 0 ? 4 : 0);
        const [du, dth] = sz(uu, (1.5 + rnd() * 0.9) * Math.min(1, M.W[Math.round(uu)] / 10));
        ocel.push([uu, sg * (1.36 + rnd() * 0.26), du, dth]);
      }
      u += 6.4 + rnd() * 5;
    }
    const bspots = [];
    for (let u = 20; u < N * 0.95; u += 3 + rnd() * 4) {
      const [du, dth] = sz(u, 0.8 + rnd() * 0.8);
      bspots.push([u, PI + (rnd() - 0.5) * 1.2, du, dth]);
    }
    // かさなりの じゅん: いちばん おくの 列（さきに ぬる からだ）→ おくの 列 → 手前の 列と あたま。区間の さかいは おりかえしの はし
    // （右の おりかえしの いちばん 右 iR と、左の おりかえしの いちばん 左 iL）。そこでは からだが 見る 人から とおざかる むきなので、
    // 切り口は 手前の 区間の 下に かくれる
    let iR = 0;
    for (let i = 0; i < N * 0.5; i++) if (M.C[i][0] > M.C[iR][0]) iR = i;
    let iL = iR;
    for (let i = iR; i < N * 0.8; i++) if (M.C[i][0] < M.C[iL][0]) iL = i;
    // 手前の 列が おくの 列に おとす かげ（かさなる ところの すぐ 上）。列の 上の ふち（画面で 上に ある ほうの りんかく）を
    // 上へ ずらした 帯で、おくの 区間の 中だけに 出る（列の さかいが はっきり し、からだが 重なって いる ことが わかる）
    const topEdge = (i0, i1) => {
      const out = [];
      for (let i = i0; i <= i1; i++) out.push(M.upper[i][1] < M.lower[i][1] ? M.upper[i] : M.lower[i]);
      return out;
    };
    const castShade = (c, i0, i1) => {
      const e = topEdge(i0, i1);
      // はしでは かげの はばを 0 へ へらす（帯の はしが たての 線で 切れない ように）
      const f = e.map((_, k) => Math.min(1, k / 10, (e.length - 1 - k) / 10));
      const off = (d) => e.slice().reverse().map(([x, y], k) => [x + 0.2 * d * f[e.length - 1 - k], y - d * f[e.length - 1 - k]]);
      shape(c, [...e, ...off(3.4)], 'rgba(18,22,6,0.3)', null);
      shape(c, [...e, ...off(1.4)], 'rgba(18,22,6,0.25)', null);
    };
    drawBody(ctx, M, {
      front: [[iR - 4, iL], [0, iR]],
      cutTrim: 5,
      // うろこの あみめは こまかく うすく、つやは ひかえめ（v0.31.0 見なおし: あみめが あらいと あみの ふくろや ふくらませた ゴムの おもちゃに 見えた）
      base: '#6b7638', edge: '#1e220e', belly: '#d6c676', bellyW: 0.72, scute: 'rgba(120,110,50,0.4)', net: 'rgba(24,28,10,0.09)', netW: 0.22, netPitch: 0.12, gloss: 0.07, dark: 0.32, headEnd: 14,
      paint: (c, a, b) => {
        // せなかは すこし こい オリーブ
        lineStripe(c, M, a, b, 0, 0.9, 'rgba(50,58,22,0.25)', { i0: 14 });
        if (a === iR - 4) castShade(c, Math.round(N * 0.12), iR - 10);
        if (a > iL - 6) castShade(c, iR + 10, iL - 10);
        const blk = [];
        const ring = [];
        const core = [];
        const bel = [];
        dors.forEach(([u, th, du, dth, rot], n) => {
          if (u < a - 6 || u > b + 6) return;
          spot(blk, M, u, th, du, dth, '', 6810 + n, { jit: 0.2, k: 16, rot });
        });
        ocel.forEach(([u, th, du, dth], n) => {
          if (u < a - 4 || u > b + 4) return;
          const q = seeded(6840 + n);
          spot(ring, M, u, th, du, dth, '', q, { jit: 0.2, k: 14 });
          spot(core, M, u, th, du * 0.55, dth * 0.52, '', q, { jit: 0.2, k: 12 });
        });
        bspots.forEach(([u, th, du, dth], n) => {
          if (u > a - 3 && u < b + 3) spot(bel, M, u, th, du, dth, '', 6870 + n, { k: 10 });
        });
        fillAll(c, blk, '#15160c');
        fillAll(c, ring, '#191a0e');
        fillAll(c, core, '#d89a34');
        fillAll(c, bel, 'rgba(24,24,12,0.8)');
      },
    });
    const sg = M.side(6);
    // 目と はなの あな: あたまの 上の ふち（目は 小さく、上の ふちから すこし もりあがる）
    const eu = 6.4;
    const [ex, ey] = M.Sf(eu, M.th1[Math.round(eu)] + 0.32, false);
    const [nx, ny] = M.Sf(0.9, M.th1[1] + 0.28, false);
    within(ctx, M.piece(0, 22), () => {
      // 目の うしろから あごの かどへ: 上の くろい すじ → オレンジの すじ → 下の くろい すじ（オレンジを くろで ふちどる）
      const band = (a0, a1, d0, d1, color, i0 = 5, i1 = 18) => {
        const top = [];
        const bot = [];
        for (let i = i0; i <= i1; i++) {
          const f = (i - i0) / (i1 - i0);
          top.push(M.S(i, sg * (PI / 2 + a0 + (a1 - a0) * f)));
          bot.push(M.S(i, sg * (PI / 2 + d0 + (d1 - d0) * f)));
        }
        shape(ctx, [...top, ...bot.reverse()], color, null);
      };
      // （目の すぐ うしろから はじめ、ななめ うしろ下の あごの かどへ おろす）
      band(-1.3, -0.08, -1.04, 0.12, '#17180c', 6, 21);
      band(-1.06, 0.1, -0.74, 0.42, '#e0922e', 6, 21);
      band(-0.76, 0.4, -0.56, 0.6, '#17180c', 7, 21);
      // うわくちびるの うすい きいろ
      const lip = [];
      for (let i = 1; i <= 7; i++) lip.push(M.S(i, sg * (PI / 2 + 0.5)));
      for (let i = 7; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.95)));
      shape(ctx, lip, 'rgba(214,198,118,0.7)', null);
    });
    // 口の 線（とじた 口）
    within(ctx, M.piece(0, 26), () => stroke(ctx, [0, 2, 4, 6, 8, 10, 12, 14].map((i) => M.S(i, sg * (PI / 2 + 0.45))), 'rgba(20,20,8,0.8)', 0.5));
    // 目の もりあがり（からだの 色）と 小さな 目。はなの あなも 上に。もりあがりの ふちの 線は あたまの 外に 出た 上の ふちだけ
    // （ぐるりと 線を ひくと、べつの 玉を のせた ように 見えた）
    const bump = (x, y, rx, ry) => {
      shape(ctx, ell(x, y, rx, ry, 18), '#6b7638', null);
      stroke(ctx, Array.from({ length: 9 }, (_, k) => [x + Math.cos(PI + (k / 8) * PI) * rx, y + Math.sin(PI + (k / 8) * PI) * ry]), '#1e220e', 0.45);
    };
    bump(ex, ey + 0.5, 2.1, 1.6);
    mEye(ctx, ex, ey, 1.2, { iris: '#8a7a3a', pupil: 'slit', pr: 0.6, ring: 'rgba(10,10,4,0.9)' });
    bump(nx, ny + 0.4, 1.2, 0.85);
    oval(ctx, nx, ny, 0.55, 0.38, '#0c0c04', null);
  },
};


// ---------- エメラルドツリーボア（おとな。よこに のびた えだに からだを くらの ように かけて たらし、とぐろの 上に あたまを のせる） ----------
// 資料の 数字: 全長 1.2〜1.8m。からだは 力づよく、すこし よこから おしつぶした 形。くびは ほそく、あたまは 大きく はばが ひろい（くびより はっきり ひろい）。
// ひとみは たて長、上と 下の くちびるに そって 深い くぼみ（ピット）が ならぶ。しっぽは ものを まきつかめる。
// 色: こい エメラルド みどり（せなかが こく、おなかは きいろっぽい。おなかは 見える ところだけ）。せなかの まんなかに ふぞろいな 白い 線が
// ところどころ 切れ、そこから みじかい 白い よこぼう・ジグザグ（いなずまの よう。間は ふぞろい。せなかの ちかく だけ）。
// すがた（この 種類の しるし）: よこの えだに からだを くらの ように かける。からだは えだの 上を こえて 手前に U字に たれ、
// おりかえして 上へ もどり、また えだの 上を こえて むこうに たれる…を くりかえす（ヘアピンの まき）。えだの 下を くぐる ところは ない。
// 手前の U字は 3つ（まんなかが いちばん 大きい。ひろく あさく、となりどうし ほぼ くっつく）、むこうの U字は 2つ（せまく、えだの 下から すこし のぞく）。
// あたまは とぐろの 上の まんなかに のせて 左を むき、ほそい くびで からだに つながる。しっぽは 左の はしで えだの むこうへ まく。口は とじる。
// （v0.31.0 見なおし: はじめ からだを えだの まわりの らせん（えだの 前を おりて うしろを のぼる）に したら、えだに さした ばねや
//   ホースの 山に 見えた。じっさいの すがたの とおり、えだを くぐらない くらがけの まきに 作りなおした）
// （v0.31.0 見なおし 2: ふかく はなれた U字が 3つ ならんで「UUU」の 字や ばねに 見え、U字の うでが えだの 上で 切った パイプの
//   ふたの ように おわって 見えた。上から 見る 角度を ふやして（0.42 → 0.62）、えだの 上を こえて むこうへ つづく ところが 見える ように し、
//   U字は ひろく あさく（えだの 下に からだ 1〜1.5本ぶん）、となりと ほぼ くっつけて 1つの くらの 形の かたまりに した。
//   えだを こえる ところは ななめに すすむ（真上から 見て 斜めの つつに なり、はしが 切り口に 見えない））
// 絵の 作り: えだを x の むきの つつ（半径 3.4）に し、からだの 芯を「えだの 上を こえる 半円（cross）」と「たれさがる U字（hang）」を
// つないで 作る。おくの U字 → えだ → 手前の U字と えだの 上を こえる ところ → くびと あたま の じゅんに 描く（drawBody の between と front）。
// せなかの むきは U字では U字の 外がわ（すこし こちらへ）、えだの 上を こえる ところでは えだの 外がわ、くびと あたまは 真上。
// オオアナコンダとの ちがい: あざやかな みどりに 白い もよう、ほそい くびと 大きな あたま、えだに かける。
const ETB = (() => {
  const rb = 3.4; // えだの 半径
  const r = 3.3; // からだの 半径
  const R = rb + r; // えだに のった からだの まんなかが えだの 芯から はなれる きょり
  const C = []; // からだの まんなかの 点（しっぽの 先 → あたま の じゅん。あとで ひっくりかえす）
  const kind = []; // 'u' = たれた U字、'c' = えだを こえる ところ、't' = とぐろの 上（くび・あたま）
  const us = []; // U字の [まんなか x, ふかさ, がわ]
  const uid = []; // 芯の 点ごとの U字の 番号（U字で なければ -1。となりの U字と x が かさなるので、x では なく 番号で えらぶ）
  const add = (p, k, u = -1) => {
    C.push(p);
    kind.push(k);
    uid.push(u);
  };
  // えだの 上を こえる 半円（がわ s0 から はんたいがわへ。x0 → x1 へ ななめに すすむ）。rr = えだの 芯からの きょり
  const cross = (x0, x1, s0, rr = R, n = 8) => {
    for (let k = 1; k <= n; k++) {
      const f = k / n;
      const th = s0 > 0 ? f * PI : PI - f * PI; // 0 = 手前、PI/2 = 上、PI = おく
      add([x0 + (x1 - x0) * f, rr * Math.sin(th), rr * Math.cos(th)], 'c');
    }
  };
  // たれさがる U字（a → b、がわ s、ふかさ D）。下ほど すこし ひろがる（おもさで たれる しずくの 形）
  // lean = 下の はしを よこへ ずらす 量（U字を すこし かたむけて、同じ 形が ならぶ ように 見せない）。
  // zL = 左の うでを 手前へ 出す 量（まえの U字の 右の うでの 前を とおす。U字どうしが かさなる ところ）
  const hang = (a, b, s, D, n = 14, lean = 0, zL = 0) => {
    const m = (a + b) / 2;
    const hw = (b - a) / 2;
    const id = us.length;
    us.push([m + lean * 0.5, D, s, a, b]);
    const ss = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
    for (let k = 1; k <= n; k++) {
      const f = k / n;
      const ph = f * PI;
      const sp = Math.sin(ph);
      const zo = zL * ss(f / 0.14) * (1 - ss((f - 0.36) / 0.26));
      add([m - hw * Math.cos(ph) * (1 + 0.1 * sp * sp) + lean * sp ** 2, -D * sp ** 0.8, s * (R + 0.9 * sp + zo)], 'u', id);
    }
  };
  // しっぽの 先（えだの おく）→ えだの 上を こえて 手前へ
  // （しっぽの 先は えだの うしろに かくす。えだの 下から のぞかせると、えだの 下に うかんだ 小さな てんに 見えた）
  add([-33.4, -2.4, -rb - 0.9], 'c');
  add([-32.8, -0.6, -rb - 1.2], 'c');
  add([-32.2, 1.2, -rb - 1.5], 'c');
  // まきは 3つの 輪（手前の U字 → えだを こえる → おくの U字 → えだを こえる → つぎの 手前の U字…）。おくの U字は 手前の U字の
  // 真うしろに たれ（手前の U字の 中から おくの U字が のぞく）、つぎの 手前の U字は まえの U字と かさなって その 前を とおる（うろこの ように かさなる）。
  // U字の はばは 19〜24、ふかさは えだの 下に からだ 1〜1.5本ぶん
  cross(-32, -28, -1, rb + 1.9, 7);
  hang(-28, -9.4, 1, 5.6, 16, -0.8); // 手前の U字 1（左）
  cross(-9.4, -6.4, 1);
  hang(-6.4, -17.2, -1, 4.4, 10, 0.4); // おくの U字 1（左へ もどる）
  cross(-17.2, -14.2, -1);
  hang(-14.2, 10, 1, 7, 20, 0.8, 1.7 * r); // 手前の U字 2（まんなか。いちばん 大きい。左の うでは U字 1 の 前）
  cross(10, 13, 1);
  hang(13, 3, -1, 4.2, 10, -0.3); // おくの U字 2（左へ もどる）
  cross(3, 6, -1);
  hang(6, 27, 1, 5.4, 16, 0.6, 1.7 * r); // 手前の U字 3（右。左の うでは U字 2 の 前）
  cross(27, 30, 1);
  hang(30, 21.6, -1, 3.8, 8, 0.3); // おくの U字 3（左へ もどる）
  // おくから えだの 上へ のぼり（くび）、とぐろの まんなかの 上に あたまを のせて 左を むく。
  // （v0.31.0 見なおし 2: くびを 右の はしから とぐろの 上を ずっと はわせたら、えだを こえる ところを ぜんぶ かくして しまった。
  //   くびは 右の おくから のぼらせ、左右の はしの えだを こえる ところと おくの U字が 見える ように した。くびは すこし もちあげて ほそさを 見せる）
  const topY = R + r; // えだを こえる からだの 上の 面
  // （のぼる くびは せなかを 上・こちらへ むける。えだの 芯から 外へ むけると、上から 見て おなかの うすい 色が 見えた）
  for (const [x, y, z] of [[20.2, 2.2, -R - 0.2], [19.2, 5.8, -5], [17.8, 8.8, -2.6]]) add([x, y, z], 'r', -2);
  for (const [x, y, z] of [[15, topY + 3.6, -0.8], [11, topY + 6, -0.2], [6.6, topY + 8, 0.2], [2.4, topY + 7.8, 0.4], [-2, topY + 6.2, 0.6], [-6.6, topY + 4.8, 0.8], [-11.4, topY + 4.2, 0.9], [-14.6, topY + 3.8, 1]]) add([x, y, z], 't');
  C.reverse();
  kind.reverse();
  uid.reverse();
  // 芯の 長さの わりあい（太さ・高さの 表を 長さで 決める）
  const acc = [0];
  for (let i = 1; i < C.length; i++) acc.push(acc[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1], C[i][2] - C[i - 1][2]));
  const L = acc[acc.length - 1];
  const t = (d) => d / L;
  // あたまは 大きく（はば 5.8・高さ 4.6）、くびは とても ほそく（はば 1.9・高さ 2.1 = あたまの 高さの はんぶん ほど）、
  // からだは 3.3（すこし たて長の 輪切り）。しっぽは さいごの 1わり ちょっとで とがる
  // （v0.31.0 見なおし 2: くびが とぐろの みどりに かさなって ほそさが 見えなかったので、ほそく して とぐろの 上で もちあげた）
  const wTab = [[0, 2.8], [t(2), 4.3], [t(5), 5.5], [t(9), 5.8], [t(12), 5.2], [t(14.6), 3], [t(17), 1.9], [t(21), 1.9], [t(27), 2.6], [t(36), 3.2], [t(46), 3.3], [0.86, 3.3], [0.93, 2.4], [0.97, 1.3], [1, 0.45]];
  const hTab = [[0, 2.4], [t(2), 3.5], [t(5), 4.3], [t(9), 4.6], [t(12), 4.2], [t(14.6), 2.8], [t(17), 2.1], [t(21), 2.1], [t(27), 2.8], [t(36), 3.4], [t(46), 3.5], [0.86, 3.5], [0.93, 2.5], [0.97, 1.4], [1, 0.45]];
  // snakeBody の Y は「はらの 高さ」（まんなか ＝ Y ＋ たての 半径）なので、たての 半径を ひいて おく。
  // とぐろの 上の くびと あたまは、下の からだの 上の 面に はらが のる 高さに する
  const Hf = curve(hTab);
  const ctrl = C.map(([x, y, z], i) => (kind[i] === 't' ? [x, Math.max(topY - 0.2, y - Hf(acc[i] / L)), z] : [x, y - Hf(acc[i] / L), z]));
  // ここまでの 数は 小さい 単位で 決めて、さいごに K ばいに する（ほかの はちゅうるいと 同じ 大きさの 座標に そろえる。
  // はこの はば 約 180。線の 太さは かえないので、小さい 単位の まま 描くと ふちの 線が ほかの 種類より 太く 見えた）
  const K = 1.8;
  const sc = (tab) => tab.map(([tt, v]) => [tt, v * K]);
  return {
    K, rb: rb * K, r: r * K, R: R * K, topY: topY * K, ctrl: ctrl.map((p) => p.map((v) => v * K)), wTab: sc(wTab), hTab: sc(hTab),
    us: us.map(([m, D, s, a, b]) => [m * K, D * K, s, a * K, b * K]), uid, kind, acc, L,
  };
})();
// せなかを むけたい むき（立体の 点 p で）: U字では U字の まんなか（すこし 上）から 外へ、すこし 見る 人の ほうへ。えだの 上を こえる ところでは
// えだの 芯から 外へ。とぐろの 上（くび・あたま）は 真上
// u = その 点の U字の 番号（-1 なら U字では ない、-2 は おくから のぼる くび）
function etbUp([x, y, z], u) {
  const E = ETB;
  if (u === -2) return unit([0, 1, 0.7]);
  if (y > E.rb + 0.6 * E.r) return Math.abs(z) < 2.2 && y > E.topY - 1 ? [0, 1, 0] : unit([0, y, z]);
  if (u >= 0) {
    // （おくの U字も せなかを すこし こちらへ むける。むこうへ むけると、上から 見て おなかの うすい 色ばかり 見えた）
    const [m, D] = E.us[u];
    return unit([x - m, y + D * 0.42, 0.9 * Math.hypot(x - m, y + D * 0.42) * 0.5]);
  }
  return unit([0, y, z]);
}
const etbModel = () => spikeMemo('etb', () => {
  // ほぼ 真よこ、すこし 上から 見る（えだの 上を こえる ところの せなかが すこし 見える）
  const opt = { ctrl: ETB.ctrl, n: 280, wTab: ETB.wTab, hTab: ETB.hTab, pitch: 0.9, yaw: 0.05, noseCap: 0.9, tangle: 5 };
  // 1回め: ねじらずに 作って、せなかを むけたい むきへの 角度を はかる
  const M0 = snakeBody(opt);
  const N = M0.N;
  const ang = [];
  for (let i = 0; i < N; i++) {
    // この 点に いちばん ちかい 芯の 点（長さの わりあいで さがす）の U字の 番号
    const tt = i / (N - 1);
    let j = 0;
    while (j < ETB.acc.length - 1 && ETB.acc[j + 1] / ETB.L < tt) j++;
    const jj = j < ETB.acc.length - 1 && ETB.acc[j + 1] / ETB.L - tt < tt - ETB.acc[j] / ETB.L ? j + 1 : j;
    let up = etbUp(M0.C[i], ETB.uid[jj]);
    const k = dot(up, M0.T[i]);
    up = unit([up[0] - k * M0.T[i][0], up[1] - k * M0.T[i][1], up[2] - k * M0.T[i][2]]);
    let a = Math.atan2(dot(up, M0.B[i]), dot(up, M0.Nn[i]));
    // とびが ない ように つなぐ
    if (i) while (a - ang[i - 1] > PI) a -= TAU;
    if (i) while (a - ang[i - 1] < -PI) a += TAU;
    ang.push(a);
  }
  // U字と えだを こえる ところの つなぎめで むきが きゅうに かわらない ように ならす
  for (let pass = 0; pass < 8; pass++) {
    const prev = ang.slice();
    for (let i = 1; i < N - 1; i++) ang[i] = (prev[i - 1] + 2 * prev[i] + prev[i + 1]) / 4;
  }
  // 2回め: その 角度だけ ねじって 作る
  const M = snakeBody({ ...opt, roll: (tt) => {
    const x = tt * (N - 1);
    const i = Math.min(N - 2, Math.floor(x));
    return ang[i] + (ang[i + 1] - ang[i]) * (x - i);
  } });
  // 手前に 描きなおす 区間（えだより 手前の U字・えだの 上を こえる ところ・くびと あたま）と、おくの U字の 区間
  const E = ETB;
  // （手前の 区間の はしは えだを こえる ところの いちばん 上（Z = 0）で 切る。おくへ おりる ところまで のばすと、
  //   切り口が 見える ところに きて ふちの 線の はしが こい てんに なった）
  // とぐろの 上に のった くびと あたま（はなさきから つづく 高い ところ）も 手前の 区間に 入れる
  let iTop = 0;
  while (iTop < N - 1 && M.C[iTop + 1][1] > E.topY + E.K) iTop++;
  const near = (i) => i <= iTop || M.C[i][2] > 0;
  const runsOf = (f) => {
    const out = [];
    let a0 = -1;
    for (let i = 0; i < N; i++) {
      if (f(i) && a0 < 0) a0 = i;
      if ((!f(i) || i === N - 1) && a0 >= 0) {
        const b = f(i) ? i : i - 1;
        if (b - a0 > 3) out.push([a0, b]);
        a0 = -1;
      }
    }
    return out;
  };
  const front = runsOf(near);
  // しっぽに ちかい U字から じゅんに 描き（つぎの U字の 左の うでが まえの U字の 前を とおる）、くびと あたまを ふくむ 区間は さいごに 描く
  front.sort((p, q) => q[0] - p[0]);
  const back = runsOf((i) => !near(i) && M.C[i][1] < 0);
  return { M, front, back };
});

const emeraldTreeBoa = {
  group: 'boa', level: 3, similar: ['greenAnaconda', 'burmesePython'],
  box: [-90, -26, 84, 33],
  draw(ctx) {
    const { M, front, back } = etbModel();
    const N = M.N;
    const E = ETB;
    const white = '#f6faf0';
    // 白い もよう: せなかの まんなかの ふぞろいな 線（ところどころ 切れる）と、そこから わきへ みじかく おりる ほそい よこぼう。
    // よこぼうは せなかの 線から 両わきへ（左右で すこし ずれる）、間は ふぞろい
    // （v0.31.0 見なおし 2: 太い いなずまの かたまりを ちらしたら、白い らくがきや ホースの もように 見えたので、
    //   どの まきの 上にも 見える「せなかの 線 ＋ わきへの ほそい よこぼう」に した）
    const rnd = seeded(691);
    const bolts = [];
    for (let u = 22; u < N * 0.93; u += 4.4 + rnd() * 4.4) {
      for (const sg of [1, -1]) {
        if (rnd() < 0.15) continue;
        bolts.push([u + (sg < 0 ? 0.8 + rnd() * 1.4 : 0), sg, 0.95 + rnd() * 0.4, (rnd() - 0.5) * 1, 0.36 + rnd() * 0.16, rnd() < 0.3]);
      }
    }
    const gaps = [];
    for (let u = 22; u < N; u += 9 + rnd() * 12) gaps.push([u, u + 1.5 + rnd() * 3]);
    const branch = (c) => {
      // おくの U字は えだの かげで すこし くらく
      for (const [a, b] of back) shape(c, M.piece(a, b), 'rgba(0,36,14,0.3)', null);
      // えだ（みじかく 切った よこの えだ。とりの とまり木と 同じ あつかい。木の かわの すじ）
      const yAt = (x) => M.proj([x, 0, 0])[1];
      const top = [];
      const bot = [];
      for (let x = -88; x <= 80; x += 8) {
        top.push([x, yAt(x) - E.rb + Math.sin(x * 0.4) * 0.25]);
        bot.unshift([x, yAt(x) + E.rb + Math.sin(x * 0.3) * 0.25]);
      }
      const br = [...top, [82, yAt(81)], ...bot, [-90, yAt(-88)]];
      shape(c, br, vgrad(c, -E.rb, E.rb, ['#a07a52', '#7a5636', '#523822']), '#3a2616', 0.5);
      within(c, br, () => {
        const rb = seeded(692);
        for (let k = 0; k < 30; k++) {
          const x = -88 + rb() * 160;
          const y = yAt(x) - E.rb + 1.4 + rb() * (E.rb * 2 - 2.8);
          stroke(c, [[x, y], [x + 5 + rb() * 10, y + (rb() - 0.5) * 1.2]], 'rgba(50,32,18,0.5)', 0.5);
        }
      });
      shape(c, ell(81.4, yAt(81.4), 2, E.rb - 0.3, 14), '#c8a678', '#3a2616', 0.45);
    };
    drawBody(ctx, M, {
      front, between: branch,
      // こい エメラルド みどり（あざやかすぎない）。うろこは 小さく なめらかなので あみめは 描かず、つやで 見せる
      base: '#16894a', edge: '#06321a', belly: '#b8d47e', bellyW: 0.56, scute: 'rgba(90,120,50,0.25)', net: null, gloss: 0.08, dark: 0.34, headEnd: 14,
      paint: (c, a, b) => {
        // せなかは こい みどり（わきへ むかって あかるく）
        lineStripe(c, M, a, b, 0, 1.05, 'rgba(0,58,26,0.32)', { i0: 10 });
        lineStripe(c, M, a, b, 0, 0.55, 'rgba(0,50,22,0.22)', { i0: 10 });
      },
      over: (c, a, b) => {
        // せなかの 白い 線（ふぞろいな はば、ところどころ 切れる）
        const cut = (i) => gaps.some(([g0, g1]) => i > g0 && i < g1);
        lineStripe(c, M, a, b, 0, 0.1, white, { i0: 20, i1: Math.round(N * 0.94), taper: (i) => (cut(i) ? 0 : 0.7 + 0.4 * Math.sin(i * 0.9) ** 2) });
        // いなずまの よこぼう（せなかの 線から わきへ ななめに みじかく のびる。とちゅうで 1回 おれる ものも まぜる）
        const polys = [];
        for (const [u, sg, len, lean, w, kink] of bolts) {
          if (u < a - 6 || u > b + 6) continue;
          const k = kink ? 0.7 : 0;
          const Lp = [[u - w, 0], [u - w + lean * 0.5 + k, sg * len * 0.55], [u - w * 0.5 + lean, sg * len]];
          const Rp = [[u + w * 0.5 + lean, sg * len], [u + w + lean * 0.5 + k, sg * len * 0.55], [u + w, 0]];
          polys.push([...Lp, ...Rp].map(([uu, th]) => M.Sf(uu, th)));
        }
        fillAll(c, polys, white);
      },
    });
    // あたま: 上と 下の くちびるの ピット（みどりの くちびるの うろこに きざんだ こい 細い みぞ）
    // （v0.31.0 見なおし: うすい きいろの おびの 上に こい だえんを ならべたら、歯を 見せて わらった 口や ファスナーに 見えた）
    const sg = M.side(6);
    const lipA = sg * (PI / 2 + 0.36);
    within(ctx, M.piece(0, 18), () => {
      // （上と 下で ずらして ならべ、口の 線から すこし はなす。上下 そろえて 口の 線を またぐと 歯や ぬいめに 見えた）
      ctx.beginPath();
      for (let i = 1.6, k = 0; i < 11.5; i += 1.5, k++) {
        for (const [t0, t1, du] of [[0.14, 0.25, 0], [0.48, 0.57, 0.75]]) {
          if (i + du > 11.5) continue;
          const p = M.Sf(i + du, sg * (PI / 2 + t0), false);
          const q = M.Sf(i + du + 0.3, sg * (PI / 2 + t1), false);
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
        }
      }
      ctx.strokeStyle = 'rgba(2,34,14,0.5)';
      ctx.lineWidth = 0.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      // あたまの 上の 小さな 白い てん
      const rq = seeded(693);
      for (let k = 0; k < 6; k++) {
        const [x, y] = M.Sf(3 + rq() * 9, (rq() - 0.5) * 1.1, false);
        disc(ctx, x, y, 0.5 + rq() * 0.4, 'rgba(240,248,230,0.85)');
      }
    });
    // 口の 線（とじた 口）
    within(ctx, M.piece(0, 18), () => stroke(ctx, [0, 2, 4, 6, 8, 10, 12].map((i) => M.S(i, lipA)), 'rgba(4,36,16,0.85)', 0.45));
    // 目（たて長の ひとみ）・はなの あな
    const [ex, ey] = headAt(M, 5.6, PI / 2 - 0.42);
    mEye(ctx, ex, ey, 2.8, { iris: '#c8c070', pupil: 'slit', pr: 0.5, ring: 'rgba(4,36,16,0.9)' });
    const [nx, ny] = headAt(M, 0.9, PI / 2 - 0.45);
    oval(ctx, nx, ny, 0.8, 0.6, '#04200c', null);
  },
};


// ---------- ブラックマンバ（ほそながい からだを じめんに 大きく ゆるい なみで のばし、からだの 前を すこし もちあげる） ----------
// 比率: 2〜3m（4mを こえる ことも）。とても ほそく ながい（はばを 全長の 36ぶんの1。キングコブラ（30ぶんの1）より ほそい）。しっぽも ながく ほそい。
// あたまは ほそながく かどばった ひつぎ形（上は ひらたく、よこは まっすぐ、はなさきは 四角く 切った 形。目の 上に すこし でっぱり）。
// 目は ふつうの 大きさで ひとみは まるく、こうさいは こい。口の 線は ながい。
// 色: もようの ない はいいろ〜オリーブがかった はいいろっぽい ちゃいろ。おなかは うすい クリームがかった はいいろ。うろこは なめらかで すこし つや。
// 口（名前の もとで 見分けポイント）: 口の 中が インクの ような くろ。アプリの きまりで「口が 見分けポイントの ときだけ」口を あけるが、
// おだやかに すこしだけ（した あごを 23度 ほど さげる）。くろは あごの つけね（おく）で 口の すきまを うめる くさび形
// （すきまの はんぶん ほど）と、した あごの うちがわ（口の そこ）に そって 先へ ほそく なる 帯。口の 先の ほうは 下の 紙の 色が 見える。
// （v0.31.0 見なおし 2: くろを あごの ふちの ほそい 線だけに したら、小さな カードでは くろが 見えず、うすい クリーム色の した あごが
//   とりの くちばしや ピンセットに 見えた。あたまを 1.3ばいに し、した あごは からだと 同じ はいいろに 口の ふちだけ うすい 線、
//   口の おくは すきまの はんぶんを くろで うめた）
// きば・した・歯の ならびは 描かない。目は おだやか。おどかす すがた（からだを 高く 立てる・前へ のりだす）に しない。
// すがた: からだの ほとんどは じめんに ねて、前の 4ぶんの1 だけ ゆるく もちあげる（あたまは じめんから あたまの 長さの 1ばい ほど）。フードは ひろげない。
// キングコブラとの ちがい: フードが ない、うすい おびが ない、ほそい、もようの ない はいいろっぽい ちゃいろ、くろい 口、前は すこし あげる だけ
const blackMamba = {
  group: 'elapid', level: 2, similar: ['kingCobra'],
  box: [-99, -18, 99, 11],
  draw(ctx) {
    const M = spikeMemo('mamba', () => snakeBody({
      ctrl: [
        [-96, 19.8, 1], [-87, 19.8, 1.4], [-79, 18.6, 2.2], [-71, 14.4, 3.4], [-63, 9, 5], [-55, 4.2, 6.8], [-47, 1.2, 8.4], [-38, 0, 9.6], [-27, 0, 6],
        [-16, 0, -2], [-5, 0, -9], [7, 0, -10], [19, 0, -3], [30, 0, 6], [42, 0, 10], [54, 0, 6], [65, 0, -3], [76, 0, -9], [87, 0, -9], [97, 0, -5],
      ],
      n: 240,
      // あたまは ひつぎ形: はばが ほぼ 同じ まま ながく つづき（さんかくに ひろがらない）、くびで すこし ほそく なる。
      // はなさきの すぐ うしろで もう はば・高さが ほぼ いっぱいに なり、前の 面が たてに 切った 形に なる
      // （v0.31.0 見なおし: はなさきへ だんだん ほそく したら、まるい ドームと アヒルの くちばしの ような はなさきに 見えた）
      // （v0.31.0 見なおし 2: あたまを 1.3ばい（長さ・はば・高さ）に した。小さな カードで あたまと 口の くろが 見える ように）
      wTab: [[0, 4.3], [0.0065, 4.9], [0.021, 5.2], [0.039, 5.2], [0.06, 5.07], [0.075, 4.3], [0.088, 3.1], [0.11, 2.9], [0.25, 3.3], [0.6, 3.3], [0.78, 2.8], [0.9, 1.8], [0.97, 0.8], [1, 0.3]],
      hTab: [[0, 3.1], [0.0078, 3.6], [0.026, 3.8], [0.052, 3.8], [0.073, 3.5], [0.088, 2.7], [0.11, 2.7], [0.25, 3.1], [0.6, 3.1], [0.78, 2.7], [0.9, 1.7], [0.97, 0.8], [1, 0.3]],
      noseCap: 0.26, // はなさきは 四角く 切った 形
      pitch: 0.72,
      yaw: 0.06,
      upright: 0.09,
      // あたまは よこを こちらへ むけて、口と 目を 見せる
      roll: (t) => -0.75 * (1 - Math.min(1, Math.max(0, (t - 0.078) / 0.05))),
    }));
    const N = M.N;
    groundShade(ctx, M, { maxLift: 2 });
    const sg = M.side(6);
    // 口: 口の かど（あごの つけね iH）を 中心に、した あごを すこし さげる
    const iH = 17;
    // 口の 線は あたまの よこの まんなか くらい（した あごに 厚みを もたせる。下すぎると した あごが ほそい 棒に 見えた）
    const lipTh = sg * (PI / 2 + 0.06);
    const mouth = [];
    for (let i = 0; i <= iH; i++) mouth.push(M.S(i, lipTh));
    // した あごの 下の ふち（見えて いる はばの 下がわ）: upper / lower の うち 下に ある ほう
    const lowEdge = M.upper[6][1] > M.lower[6][1] ? M.upper : M.lower;
    const nose = M.nose;
    const noseLow = nose.filter(([, y]) => y > mouth[0][1] - 0.2);
    // した あごの うしろ（のどの ひふ）は iE まで いっしょに うごかし、うしろへ いくほど うごきを 小さく する
    // （v0.31.0 見なおし: した あごを かたい 板の まま まわしたら、あごの かどの うしろに すきまが でき、うめた 三角が
    //   こい ひらひらの きれはしに 見えた。のどの ひふが のびる ように、うしろへ なめらかに 0 へ もどす）
    const iE = iH + 9;
    const lowPart = lowEdge.slice(0, iE + 1).reverse();
    const nosepart = lowEdge === M.lower ? noseLow.slice().reverse() : noseLow;
    const jaw = [...mouth, ...lowPart, ...nosepart];
    const [hx, hy] = mouth[iH];
    // した あごの 先が 下へ さがる むき（先が つけねより 左なら 画面で 時計の ぎゃく まわり）。口の ひらきは 30度 ほど
    const ang = mouth[0][0] < hx ? -0.4 : 0.4;
    const rotP = ([x, y], f = 1) => {
      const c = Math.cos(ang * f);
      const s = Math.sin(ang * f);
      return [hx + (x - hx) * c - (y - hy) * s, hy + (x - hx) * s + (y - hy) * c];
    };
    // あごの かどより うしろ（のど）は まわさずに、あごの かどの 下の 点が うごいた ぶんだけ 下へ ずらし、うしろへ だんだん 0 に する
    // （つけねの うしろの 点を まわすと、上へ あがって のどに すきまが できた）
    const off = (() => {
      const q = rotP(lowEdge[iH]);
      return [q[0] - lowEdge[iH][0], q[1] - lowEdge[iH][1]];
    })();
    const jaw2 = jaw.map((p, k) => {
      const j = iE - (k - iH - 1); // lowPart の 中での 芯の 番号
      if (k <= iH || k > iH + lowPart.length || j <= iH) return rotP(p);
      const f = (j - iH) / (iE - iH);
      const w = 1 - f * f * (3 - 2 * f);
      return [p[0] + off[0] * w, p[1] + off[1] * w];
    });
    const mouth2 = mouth.map((p) => rotP(p));
    // さげた した あご（からだと 同じ はいいろ。下へ すこし あかるく）。からだより 先に 描き、からだは もとの あごの ところを ぬかずに 描く
    shape(ctx, jaw2, lgrad(ctx, hx, hy - 1, hx, hy + 8, ['#6e6656', '#7a7262', '#8a826e']), null);
    const lowJ = jaw2.slice(iH + 1, iH + 1 + lowPart.length);
    within(ctx, jaw2, () => {
      // あごの 下の ふちに うすい かげ（まるみ）
      stroke(ctx, lowJ.map(([x, y]) => [x, y - 0.4]), 'rgba(40,34,22,0.25)', 0.9);
      // うすい うろこの あみめ（からだの あみめと つづいて 見える ように。あごの つけねで はだの 感じが かわらない）
      ctx.beginPath();
      for (let x = hx - 22; x < hx + 4; x += 1.2) {
        for (const sgn of [1, -1]) {
          const a0 = rotP([x, hy - 0.5]);
          const a1 = rotP([x + sgn * 3.6, hy + 5.5]);
          ctx.moveTo(a0[0], a0[1]);
          ctx.lineTo(a1[0], a1[1]);
        }
      }
      ctx.strokeStyle = 'rgba(30,26,16,0.1)';
      ctx.lineWidth = 0.28;
      ctx.stroke();
    });
    // からだ（した あごの ところは ぬかない: 上の あごの 口の 線より 下を 切りとる）。穴の ある 切りぬき（外の 四角と ぎゃく まわりの あご）
    // （外の 四角は からだの はこより すこし 大きい だけに する。大きな 四角に すると 描いた はんいの 検査が くるう）
    const [bx0, by0, bx1, by1] = bbox([...M.upper, ...M.lower, ...M.nose, ...M.tip]);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx0 - 2, by0 - 2);
    ctx.lineTo(bx1 + 2, by0 - 2);
    ctx.lineTo(bx1 + 2, by1 + 2);
    ctx.lineTo(bx0 - 2, by1 + 2);
    ctx.closePath();
    let a2 = 0;
    for (let i = 0; i < jaw.length; i++) {
      const p = jaw[i];
      const q = jaw[(i + 1) % jaw.length];
      a2 += p[0] * q[1] - q[0] * p[1];
    }
    // 穴は した あごの 下の ふちより すこし 外まで ひろげる（からだの ふちの 線が のこって、あごの 中に 線が 見えない ように）。
    // 口の 線と、いちばん うしろ（iE。からだの ふちに つながる ところ）は ひろげない
    // ひろげる むきは ふちの 外むき（となりの 点から もとめる。まんなかから の むきだと、あごの 先で 下へ ひろがらず 線が のこった）
    const n = jaw.length;
    const grown = jaw.map(([x, y], i) => {
      if (i <= iH) return [x, y];
      const k = i - iH - 1;
      const g = k < lowPart.length ? 1.1 * Math.min(1, k / 2) : 1.1;
      const p0 = jaw[(i - 1 + n) % n];
      const p1 = jaw[(i + 1) % n];
      const tx = p1[0] - p0[0];
      const ty = p1[1] - p0[1];
      const l = Math.hypot(tx, ty) || 1;
      const sgn = a2 > 0 ? 1 : -1;
      return [x + (ty / l) * g * sgn, y - (tx / l) * g * sgn];
    });
    const hole = a2 > 0 ? grown.slice().reverse() : grown;
    ctx.moveTo(hole[0][0], hole[0][1]);
    for (const [x, y] of hole.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.clip();
    drawBody(ctx, M, {
      base: '#7a7262', edge: '#262218', belly: '#cfc8b0', bellyW: 0.72, scute: 'rgba(110,100,80,0.4)', net: 'rgba(30,26,16,0.14)', netPitch: 0.32, gloss: 0.26, dark: 0.3, headEnd: 14,
      paint: (c, a, b) => {
        // せなかは すこし こい（オリーブがかった はいいろの ちゃいろ）。もようは ない
        lineStripe(c, M, a, b, 0, 0.75, 'rgba(70,64,46,0.22)', { i0: 4 });
      },
    });
    within(ctx, M.piece(0, 21), () => {
      // あたまの 上の 大きな うろこ（コブラの なかまの あたま）
      for (const [i, w] of [[2.6, 0.5], [5.8, 0.8], [9.1, 0.85], [13, 0.8]]) stroke(ctx, [M.Sf(i, -w, false), M.Sf(i + 0.4, 0, false), M.Sf(i, w, false)], 'rgba(30,26,16,0.3)', 0.28);
      for (const run of runs(M, () => 0, 2, 13)) stroke(ctx, run, 'rgba(30,26,16,0.28)', 0.28);
      // あたまの 上と よこの さかいの かど（ひつぎ形の かどばった あたま）: 上の 面は すこし あかるく、かどの 下に かげ
      stroke(ctx, [1.3, 3.9, 6.5, 9.8, 13, 15.6].map((i) => M.Sf(i, sg * (PI / 2 - 0.66), false)), 'rgba(40,34,22,0.4)', 0.6);
      stroke(ctx, [1.6, 3.9, 6.5, 9.8, 13].map((i) => M.Sf(i, sg * (PI / 2 - 0.8), false)), 'rgba(226,220,200,0.3)', 0.5);
      // はなさきの 前の 面（たてに 切った 面。すこし かげ）
      stroke(ctx, [M.Sf(0.8, sg * (PI / 2 - 0.5), false), M.Sf(0.5, sg * (PI / 2 + 0.05), false)], 'rgba(40,34,22,0.35)', 0.9);
    });
    ctx.restore();
    // した あごの 下の ふちの 線（あごの 先 → のど。のどの うしろで からだの ふちの 線に つながる）
    // （のどの うしろで からだの ふちの 線と すこし かさねて、つなぎめに だんが 出ない ように する）
    stroke(ctx, [...lowEdge.slice(iE + 1, iE + 4).reverse(), ...lowJ, ...jaw2.slice(iH + 1 + lowPart.length)], '#262218', 0.5);
    // 口の 中（インクの ような くろ）: 上の あごと した あごの うちがわに そった くろい 帯（あごの ふかさの 3ぶんの1 ほど）と、
    // 口の かど（目の うしろ）の くろい 三角。あいだ（口の 先の ほう）は 下の 紙の 色が 見える。ぼかしは 使わない
    // （v0.31.0 見なおし: くろ → 白の ぼかしで ぬったら、口の 前の ほうが はいいろの まくに 見えた）
    const ink = '#0c0d14';
    const ss = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
    const upB = [];
    const loB = [];
    const lip = [];
    for (let k = 0; k <= iH; k++) {
      const p = mouth[k];
      const q = mouth2[k];
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const d = Math.hypot(dx, dy) || 1;
      const f = k / iH; // 0 = 口の 先、1 = あごの つけね
      // 口の そこ（した あごの うちがわ。すこし 上から 見えて いる）: 先まで ほそく つづき、つけねに ちかい はんぶんで すきまを ぜんぶ うめる
      const tl = d * Math.min(1, 0.16 + 0.84 * ss((f - 0.1) / 0.52));
      // 口の 天じょう（上の あごの うちがわ）は うすい 帯
      const tu = d * Math.min(1, 0.1 + 0.3 * f);
      upB.push([p[0] + (dx / d) * tu, p[1] + (dy / d) * tu]);
      loB.push([q[0] - (dx / d) * tl, q[1] - (dy / d) * tl]);
      // した あごの くちびるの うすい 線（あごの ふちの すぐ 外がわ）
      lip.push([q[0] + (dx / d) * 0.6, q[1] + (dy / d) * 0.6]);
    }
    shape(ctx, [...mouth, ...upB.slice().reverse()], ink, null);
    shape(ctx, [...mouth2, ...loB.slice().reverse()], ink, null);
    stroke(ctx, lip.slice(1, iH - 1), 'rgba(222,216,192,0.75)', 0.5);
    // あごの ふち（くちびる）
    stroke(ctx, mouth, '#262218', 0.55);
    stroke(ctx, mouth2, '#262218', 0.5);
    // 目（まるい ひとみ・こい こうさい。おだやか）と 目の 上の ほねの でっぱり（すこしだけ）・はなの あな
    const [ex, ey] = headAt(M, 7.3, PI / 2 - 0.36);
    within(ctx, M.piece(0, 21), () => stroke(ctx, [[ex - 2.9, ey - 1.2], [ex - 0.5, ey - 2.3], [ex + 2.5, ey - 1.8]], 'rgba(40,34,22,0.5)', 0.8));
    mEye(ctx, ex, ey, 1.85, { iris: '#3a3024', pupil: 'round', pr: 0.55, ring: 'rgba(20,16,10,0.9)' });
    const [nx, ny] = headAt(M, 1, PI / 2 - 0.42);
    oval(ctx, nx, ny, 0.55, 0.45, '#1a160e', null);
  },
};

export const SPECIES = {
  beardedDragon,
  blueTongueSkink,
  greenBasilisk,
  thornyDevil,
  gilaMonster,
  marineIguana,
  fourLinedSnake,
  greenAnaconda,
  emeraldTreeBoa,
  blackMamba,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  beardedDragon: [[-78, 16], [-30, 15.4], [-50, 22], [-12, 10]],
  blueTongueSkink: [[-101, 7], [-30, -3], [-56, 13], [-82, -4]],
  greenBasilisk: [[-70, -48], [-48, -20], [-56, -14], [-9, 24]],
  thornyDevil: [[-30, -14], [-69.4, -14], [-79.4, -15.6], [-40, -2]],
  gilaMonster: [[-20, -1], [-36, 6], [-84, 2], [48, 14]],
  marineIguana: [[-34, 6], [-93, -5], [30, 14], [-77, 26.6]],
  fourLinedSnake: [[-20, -8], [-88.2, 2.2], [44, 4]],
  greenAnaconda: [[-10, 10], [13, 5], [-71, 19.4], [-82.3, 12.6]],
  emeraldTreeBoa: [[-17, 27], [25, 3], [-53, -3], [0, -17]],
  blackMamba: [[-84.5, -11.4], [10, -8.5], [-89, -15], [40, 2.6]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
