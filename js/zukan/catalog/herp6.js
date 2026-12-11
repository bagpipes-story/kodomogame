// catalog/herp6.js — はちゅうるい・りょうせいるいの ずかん画（v0.31.0 で 足した 10種: トカゲ 6・ヘビ 4）。きまりは catalog/herp.js の 先頭。
// 組み方は OKを もらって いる 近い 種類から:
//   トカゲ ← herp2.js（ヒョウモントカゲモドキ・ニホントカゲ・グリーンイグアナ・エリマキトカゲ・コモドオオトカゲ。blob の ひとつづきの りんかく、
//            あしは 関節の 列、むこうがわの あしは 先に こい 色）、
//   ヘビ   ← herp3.js（立体の つつ snakeBody / drawBody。ななめ上から 見た じめんの ヘビ）。
// とげ・とさか・ひれは からだの りんかくの 一部として 作る（spiky / sail。べつの 形を のせると つけねに 線と すきまが 出る ため）。
// 口は とじて おだやかに。口が 見分けポイントの ものだけ れいがい（アオジタトカゲの した・ブラックマンバの くろい 口の 中）。

import {
  PI, ell, shape, stroke, trace, disc, oval, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, snake, limb,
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

// 太い ゆび（herp2.js の bigToes と 同じ。オオトカゲの 大きな あし）。ゆびは 先へ すこし ほそく なる つつで、先に まがった 大きな つめ。
// list = [[角度(度), 長さ], …] を おく じゅんに 描く（むこうの ゆび → 手前の ゆび）
function bigToes(ctx, base, list, w, fill, edge, nail, clawLen) {
  const [bx, by] = base;
  for (const [deg, len] of list) {
    const a = (deg * PI) / 180;
    const tip = [bx + Math.cos(a) * len, by + Math.sin(a) * len];
    limb(ctx, base, tip, w, w * 0.72, fill, edge, 0.4);
    const m = [bx + Math.cos(a) * len * 0.55, by + Math.sin(a) * len * 0.55];
    stroke(ctx, [[m[0] - Math.sin(a) * w * 0.3, m[1] + Math.cos(a) * w * 0.3], [m[0] + Math.sin(a) * w * 0.3, m[1] - Math.cos(a) * w * 0.3]], 'rgba(30,22,14,0.35)', 0.3, false);
    const left = Math.cos(a) < 0;
    claw(ctx, [tip[0] - Math.cos(a) * w * 0.2, tip[1] - Math.sin(a) * w * 0.2], a + (left ? -0.3 : 0.3), clawLen, w * 0.62, nail, 'rgba(16,12,8,0.8)', left ? -0.42 : 0.42);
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
// net = せなかの うろこの あみめ、keel = うろこの すじ（つやの ない うろこ）、gloss = せなかの つや（つるつるの うろこ）。
// between = おくの からだと 手前の からだの あいだに 描く もの（この ファイルで 足した。エメラルドツリーボアの えだ: とぐろの むこうがわ → えだ → 手前がわ）。
// fullMain = さきに からだ ぜんぶを 1つの りんかくで ぬる（この ファイルで 足した。front の 区間を のぞいて ぬると、まきの 下の おれかえりで
// どちらにも ぬられない すきまが できた）
function drawBody(ctx, M, {
  front = [], base, edge, edgeW = 0.6, belly = null, bellyW = 0.95, scute = 'rgba(80,70,50,0.45)',
  paint = null, net = 'rgba(30,24,14,0.3)', netW = 0.3, netPitch = 0.34, keel = null, gloss = 0.2, dark = 0.3, headEnd = 0, between = null, fullMain = false,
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
  // あしは がっしり（コモドオオトカゲの 組み方: かたから ひじが うしろへ、ひざは 前へ）。上うで・ももが おなかの 下に 見える 長さに する
  // （みじかすぎると あしが からだに うもれて、がっしりした あしに 見えなかった）
  const nearF = [[-51, 13, 5.8], [-42.4, 23.6, 4.2], [-50, 28.2, 3.1]];
  const farF = [[-45, 11, 5], [-36.4, 21.6, 3.6], [-41.6, 27, 2.7]];
  const nearH = [[-12, 12, 7.6], [-25, 21.8, 4.7], [-16, 28.2, 3.2]];
  const farH = [[-6, 10, 6.6], [-16.4, 20.2, 4.1], [-8, 26.8, 2.8]];
  // くび → どう → しっぽ（1本の 芯）。しっぽは x = 40 くらいから じめんに つく
  const spine = [[-73, 3], [-60, 5], [-44, 6.4], [-26, 7], [-10, 7.6], [4, 10.4], [20, 17.8], [38, 24.8], [58, 27.8], [78, 28.6], [96, 28.6]];
  // どうは ふかく ずんぐり（いちばん ふかい ところ 24）。しっぽの つけねも 太い
  const spineW = [16.4, 21, 23.4, 24, 23.6, 22, 18.4, 14.4, 11.6, 9.6, 8, 6.4, 4.8, 3.2, 1.6, 0.4];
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
      ...chain(nearF, 2.2),
      ...chain(nearH, 2.4),
    ],
    far: [...chain(farF, 2), ...chain(farH, 2.2)],
  };
})();
// とげを 入れた りんかく（形は きまって いるので 1回だけ 作る）
const spikeStore = new Map();
function spikeMemo(key, make) {
  if (!spikeStore.has(key)) spikeStore.set(key, make());
  return spikeStore.get(key);
}
const beardedDragon = {
  group: 'agama', level: 2, similar: ['frilledLizard', 'thornyDevil'],
  box: [-98, -12, 97, 37],
  draw(ctx) {
    const edge = '#5a4226';
    const skin = '#c4a26c';
    const farC = '#9a7c4e';
    const B = BEARD;
    groundShadow(ctx, -62, 70, B.G + 0.4);
    const toeOpt = { nail: 1.3, nailFill: '#3a2c1c', bend: 0.1 };
    // むこうがわの ゆびと あし（こい 色）
    foot(ctx, [B.farF[2][0], B.farF[2][1]], [[106, 3.8], [132, 4.8], [158, 5.2], [184, 4.8], [208, 3.4]], 1.05, farC, edge, toeOpt);
    foot(ctx, [B.farH[2][0], B.farH[2][1]], [[22, 4.4], [46, 5.8], [70, 7], [98, 6], [126, 3.8]], 1.1, farC, edge, toeOpt);
    farFill(ctx, B.far, farC, edge, 2.4, 0.5);
    // てまえの ゆび（うしろあしは 4ばんめの ゆびが いちばん 長い）
    foot(ctx, [B.nearF[2][0], B.nearF[2][1]], [[100, 4.8], [126, 6.2], [152, 6.8], [178, 6.2], [204, 4.4]], 1.3, skin, edge, toeOpt);
    foot(ctx, [B.nearH[2][0], B.nearH[2][1]], [[14, 5.6], [38, 7.6], [62, 9.4], [90, 8], [120, 5]], 1.35, skin, edge, toeOpt);
    // からだ。のどの ふくろの 下の ふち・あたまの うしろの ふち・あごの かどの 下に とげ（りんかくの 一部）
    const { body, tips } = spikeMemo('beard', () => {
      const o = bodyLine(B.body, { k: 4, step: 0.5 });
      // のどの ひげ: あごの 先の すこし うしろ〜くびの 下。下と 前へ むく みじかい とげが びっしり
      const s1 = spiky(o, (x, y) => x > -91 && x < -64 && y > 6 + (x + 91) * 0.12, { gap: 1.6, h: (x) => 1.7 + Math.min(1, (x + 90) / 8) * 1.3, tilt: [-0.55, 0.1], base: 0.42, seed: 61 });
      // あたまの うしろの ふちの とげ（横 1列が よこから 見て 上へ つき出る）と、耳の うしろ（くびの つけね）の とげ
      const s2 = spiky(s1.pts, (x, y) => x > -79 && x < -66 && y < 0.5, { gap: 2.3, h: (x) => 2.6 - Math.abs(x + 73) * 0.1, tilt: [0.45, -0.1], base: 0.36, seed: 62, jit: 0.3 });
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
    });
    // とげの 先の うすい 色
    within(ctx, body, () => paleTips(ctx, tips, 'rgba(240,226,190,0.7)', 0.5));
    pebbles(ctx, body, 615, { dens: 120, r: 0.45, light: 'rgba(255,246,220,0.2)', dark: 'rgba(70,50,24,0.18)' });
    volume(ctx, body, { dark: 0.16, wide: 2.8, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // からだの よこの とげの 列（せなかと わきの さかい。まえあしの うしろ → うしろあしの 前）。とげは よこへ（こちらへ）つき出るので、
    // よこから 見ると みじかく つけねの ひろい 円すいに 見える（うしろ下へ すこし たおす）。大小を まぜ、すこし 上下に ずらす。
    // その 上下に 小さな とげの うろこを ちらす（1本の のこぎりの 歯の 列に 見えない ように）
    const rs = seeded(616);
    const tOpt = { fill: '#efe0b6', base: '#b8935c', shade: 'rgba(90,60,28,0.3)', edge: 'rgba(80,56,28,0.6)' };
    for (let x = -46; x < -14; x += 2.5 + rs() * 1.6) {
      const y = along(B.spine, x) - 0.6 + (rs() - 0.5) * 1.4;
      const big = rs() < 0.7;
      thorn(ctx, x, y, 1.35 + (rs() - 0.5) * 0.5, big ? 2.6 : 1.7, big ? 1.35 : 1, tOpt);
    }
    for (let k = 0; k < 14; k++) {
      const x = -58 + rs() * 50;
      const y = along(B.spine, x) - 6.5 + rs() * 3 + (rs() < 0.35 ? 8.5 : 0);
      thorn(ctx, x, y, 1.2 + (rs() - 0.5) * 0.6, 1.1 + rs() * 0.6, 0.65, tOpt);
    }
    // あごの 線の とげ（口の かど → 耳）と 耳の まわりの とげ
    for (const [x, y, a, l] of [[-80.4, 6.4, 1.9, 1.8], [-77.6, 5.6, 1.7, 2.3], [-74.8, 4.2, 1.6, 2.1], [-72.4, 6.2, 1.5, 2.4], [-69.8, 2.6, 1.3, 2], [-75.6, 8.4, 1.8, 2]]) {
      thorn(ctx, x, y, a, l, 0.95, tOpt);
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
  group: 'skink', level: 2, similar: ['gilaMonster', 'japaneseSkink'],
  box: [-106, -12, 91, 18],
  draw(ctx) {
    const edge = '#3e3428';
    const skin = '#b6ae9c';
    const farC = '#8a8272';
    const T = TILIQUA;
    groundShadow(ctx, -80, 60, T.G + 0.2);
    const toeOpt = { nail: 0.8, nailFill: '#2e261c', bend: 0.1 };
    // むこうがわの あし（とても 小さい）
    foot(ctx, [T.farF[2][0], T.farF[2][1]], [[118, 2.2], [144, 2.7], [168, 2.9], [192, 2.6], [214, 2]], 0.9, farC, edge, toeOpt);
    foot(ctx, [T.farH[2][0], T.farH[2][1]], [[30, 2.4], [56, 3], [80, 3.3], [106, 3], [132, 2.2]], 0.95, farC, edge, toeOpt);
    farFill(ctx, T.far, farC, edge, 1.6, 0.4);
    foot(ctx, [T.nearF[2][0], T.nearF[2][1]], [[112, 2.5], [138, 3.1], [164, 3.3], [190, 3], [212, 2.3]], 1.05, skin, edge, toeOpt);
    foot(ctx, [T.nearH[2][0], T.nearH[2][1]], [[24, 2.7], [50, 3.4], [76, 3.8], [102, 3.4], [128, 2.5]], 1.1, skin, edge, toeOpt);
    // あおい した（口の 前から すこし 下へ たれる。ひらたく 幅が ひろい ので、すこし 上から 見た まるい へら形。
    // 先は まるく、まんなかが すこし へこむ）。つけねは 口の 中（からだを あとで 描いて かくす）
    const tg = [[-93, 4.4], [-97.6, 3.4], [-102, 3.8], [-104.8, 5.6], [-105.8, 7.6, 1], [-104.4, 8.3], [-105, 9.8, 1], [-103.4, 11.8], [-99.8, 12.4], [-96, 10.8], [-93.2, 8]];
    shape(ctx, tg, lgrad(ctx, -103, 4, -95, 10, ['#5a6ee0', '#3a4cc6', '#3a36a6']), '#242870', 0.45);
    within(ctx, tg, () => {
      // まんなかの みぞ と 上の つや
      stroke(ctx, [[-95, 6.8], [-99.4, 7.8], [-104, 8.3]], 'rgba(20,20,80,0.45)', 0.5);
      stroke(ctx, [[-95.6, 4.8], [-99.4, 4.5], [-103, 5.4]], 'rgba(200,214,255,0.55)', 0.7);
    });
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
    // 口（とじる。した が 出る 前の はしだけ すこし ひらく）・はなの あな・耳の あな・目（小さな こい 目）
    within(ctx, body, () => stroke(ctx, [[-93.4, 5.8], [-90, 6.2], [-84, 6.6], [-78, 6.7], [-74.4, 6.6]], 'rgba(30,22,14,0.8)', 0.5));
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
  // まえあし（むねに たたむ: 上うでは 下・うしろへ、まえうでは 前・上へ おりかえす）
  const nearF = [[-60, -19, 3.2], [-56.6, -10.6, 2.2], [-62.4, -8.4, 1.6]];
  const farF = [[-56, -21, 2.8], [-52.4, -13, 1.9], [-57.6, -10.6, 1.4]];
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
      ...chain(nearF, 1.4),
    ],
    far: [...chain(farH.slice(0, 3), 2), ...chain(farF, 1.2)],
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
    // みずいろの てんてん（ひれの 下の せなか と わき に 1れつずつ。大きさ・間を そろえない）
    within(ctx, body, () => {
      const rs = seeded(634);
      // どうの 軸（くび → こし）に そって ならべる。off = 軸から せなかがわ（＋）／おなかがわ（−）への ずれ
      const ax = [-66, -27.6];
      const bx = [-43, -2.6];
      const L = Math.hypot(bx[0] - ax[0], bx[1] - ax[1]);
      const ux = (bx[0] - ax[0]) / L;
      const uy = (bx[1] - ax[1]) / L;
      const row = (off, r0, r1, f0 = 0.05) => {
        for (let f = f0; f < 1.02; f += (2.6 + rs() * 2.8) / L) {
          const o = off + (rs() - 0.5) * 1.4;
          const x = ax[0] + ux * f * L + uy * o;
          const y = ax[1] + uy * f * L - ux * o;
          const rr = r0 + rs() * (r1 - r0);
          shape(ctx, ell(x, y, rr, rr * (0.75 + rs() * 0.3), 10, rs()), 'rgba(196,236,240,0.92)', 'rgba(30,90,70,0.35)', 0.25);
        }
      };
      row(3.4, 0.75, 1.3);
      row(-1.4, 0.6, 1.1, 0.12);
      // しっぽの つけねにも すこし
      for (const [x, y, rr] of [[-30, 0.6, 0.8], [-22, 1.4, 0.6], [-14, 1.2, 0.7]]) shape(ctx, ell(x, y, rr, rr * 0.8, 10), 'rgba(196,236,240,0.85)', null);
    });
    pebbles(ctx, body, 635, { dens: 100, r: 0.38, light: 'rgba(220,255,220,0.2)', dark: 'rgba(10,50,20,0.16)' });
    volume(ctx, body, { dark: 0.16, wide: 2.2, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // まえあしの 小さな 手（むねに たたんだ ゆび）
    const nf = S.nearF[2];
    foot(ctx, [nf[0], nf[1]], [[150, 2.4], [176, 2.8], [200, 2.5], [222, 2]], 0.6, green, edge, { nail: 0.5, nailFill: '#1e2a18' });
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
// 絵の 比: はなさき x = -91、あたまの うしろ x = -72（あたま 19）、おしり x = -2（あたまから おしりまで 89）、しっぽの 先 x = 90（しっぽ 約 92）。
// どうの ふかさ 30（あたまから おしりまでの 3ぶんの1。まるい ドーム）。
// 色: 黄土色〜うすい ちゃいろの 地に、ふちの こい あかちゃいろの 大きな まだら（せなかで 左右に ならぶが ふぞろい）、せなかの まんなかに うすい すじ。
// フトアゴヒゲトカゲとの ちがい: 小さく まるい からだ、からだじゅう とげ、くびの こぶと 目の 上の つの、ひげが ない
const MOLOCH = (() => {
  const G = 24;
  const nearF = [[-53, 6, 4.6], [-47, 14.2, 3.2], [-53.6, 20.6, 2.4]];
  const farF = [[-47, 4, 4], [-41, 12.4, 2.8], [-46, 19, 2.1]];
  const nearH = [[-13, 5, 5.4], [-24, 13.8, 3.6], [-15.6, 20.8, 2.5]];
  const farH = [[-7, 3, 4.8], [-16.4, 12.2, 3.2], [-8.4, 19.2, 2.2]];
  // しっぽ（つけねは 太く、どうと 同じ くらいの 長さで 先へ とがる。すこし 上げる）
  // （v0.31.0 見なおし: はじめ ほそながく して ふつうの トカゲの しっぽに 見えたので、みじかく 太く した）
  const tail = [[-6, -1], [6, -0.8], [18, -1.8], [30, -3.4], [42, -5.6], [53, -8.2], [62, -10.6]];
  const tailW = [21, 18.2, 15.8, 13.4, 11, 8.6, 6.2, 3.8, 1.6, 0.5];
  // 目の 上の つの（まがった 大きな とげ。上・うしろへ）
  const horn = [[-84, -7], [-83.6, -10], [-82.4, -13.2], [-80.4, -16], [-77.4, -18.6, 1], [-78.8, -14.8], [-79, -11.4], [-78.2, -8.4], [-76.8, -6.4]];
  return {
    G, nearF, farF, nearH, farH, tail, tailW, horn,
    body: [
      { e: [-33, -4, 29, 17, 0.02] }, // どう（まるい ドーム）
      { e: [-34, 5, 24, 8.4, 0], k: 5 }, // おなか（ひらたい）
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
  group: 'agama', level: 2, similar: ['beardedDragon'],
  box: [-93, -27, 66, 28],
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
      const sel = (x, y) => x < 58 && !(x < -84 && y > -3.6) && !(x < -73 && y > 0.4) && y < M.G - 3.6 && !(x > -48 && x < -27 && y > 9) && !(x > -60 && x < -45 && y > 7 && y < 13) && !(x > -27 && x < -6 && y > 6 && y < 13) && !(x > -84.6 && x < -76 && y < -6);
      const h = (x, y) => (y > 9 && x > -62 && x < 0 ? 1.6 : x < -74 ? 1.6 : x < -63 ? 2.6 : x < -4 ? (y < 4 ? 3.4 : 1.8) : Math.max(1.2, 2.8 - (x + 4) * 0.022));
      // あしの とげは 足の ほうへ すこし たおす（ななめの あしの ふちに まっすぐ 立てると かいだんの ように 見えた）
      const r = spiky(o, sel, { gap: 3.1, h, seed: 642, jit: 0.6, base: 0.4, tilt: (x, y) => (y > 9 && x > -62 && x < 0 ? [0, 0.55] : [0.15, -0.1]) });
      return { body: r.pts, tips: r.tips };
    });
    shape(ctx, body, vgrad(ctx, -22, 22, ['#c99640', ochre, '#e2b866', '#eed6a0']), null);
    // まだらの 場所（[x, y, rx, ry, かたむき]）: せなかの 上の ほうに 大きく（左右に ならぶ ものの 手前がわ）、わきの 下に 中くらい、しっぽに 3つ。
    // 大きさ・形・間を そろえない
    const patches = [
      [-52, -11, 6.4, 5.2, 0.4], [-38.6, -15, 7.6, 4.6, -0.1], [-24, -13, 6.4, 5.4, 0.25], [-11, -7, 5, 4.4, -0.4],
      [-49, 1.6, 5.4, 3.6, 0.2], [-34, -1, 7, 4, -0.15], [-19.4, 2, 4.4, 3.4, 0.35], [-42, 8.4, 3.4, 2.4, 0],
      [7, -4.4, 5.6, 4.6, 0.1], [22, -5.6, 5, 3.8, -0.2], [36, -7.6, 4, 3, 0.15], [49, -9, 3, 2.4, 0],
      [-78.6, -4.4, 3.4, 2.2, 0.3], [-69.6, -13.6, 3.6, 3, 0],
    ];
    within(ctx, body, () => {
      // おなかの うすい 色
      within(ctx, ell(-34, 2, 28, 12, 24), () => {
        ctx.fillStyle = vgrad(ctx, 3, 14, ['rgba(240,222,176,0)', 'rgba(240,222,176,0.8)', 'rgba(240,222,176,0.3)']);
        ctx.fillRect(-68, 3, 70, 12);
      });
      const rp = seeded(643);
      for (const [x, y, rx, ry, rot] of patches) {
        // ふちを 大きく ゆらした まだら（ふちは こい ちゃいろ → 中は あかちゃいろ。ふちは すこし ぼかす）
        const e = ell(x, y, rx, ry, 12, rot).map(([px, py]) => [px + (rp() - 0.5) * rx * 0.55, py + (rp() - 0.5) * ry * 0.55]);
        shape(ctx, e, 'rgba(98,46,20,0.85)', 'rgba(98,46,20,0.35)', 1.2);
        shape(ctx, e.map(([px, py]) => [x + (px - x) * 0.8, y + (py - y) * 0.76]), '#ae5428', null);
      }
      // せなかの まんなかの うすい すじ（せなかの いちばん 上）
      stroke(ctx, [[-60, -19], [-48, -20.4], [-34, -21.4], [-20, -20], [-8, -15], [4, -10.6], [18, -10.4], [32, -11.4], [46, -13.4], [60, -15]], 'rgba(244,226,170,0.9)', 2.6);
      // 目から うしろへの こい すじ
      stroke(ctx, [[-82, -4.4], [-77, -3.4], [-72, -2]], 'rgba(92,44,20,0.7)', 1.6);
    });
    within(ctx, body, () => paleTips(ctx, tips, 'rgba(250,236,196,0.85)', 0.45));
    volume(ctx, body, { dark: 0.16, wide: 2.6, light: 0.1 });
    // からだの 上の とげ（はだから つき出る 円すい。大きい とげは せなかと わきの ゆるい 列、あいだに 小さい とげ。
    // むきは からだの まんなかから 外へ）。とげの 色は 下の はだの 色に あわせる（まだらの 上は こい あかちゃいろ）
    const inPatch = (x, y) => patches.some(([px, py, rx, ry]) => ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 0.8);
    const spikes = spikeMemo('molochIn', () => {
      const out = [];
      const r = seeded(644);
      const add = (x, y, len, w) => out.push([x, y, len, w]);
      // どうの 大きい とげの 列（4列。ドームの 形に そって）と、あいだの 小さい とげ
      const dome = (x, f) => -4 + 17 * f * Math.sqrt(Math.max(0, 1 - ((x + 33) / 29) ** 2));
      for (const [f, len] of [[-0.78, 3.2], [-0.42, 3], [-0.05, 2.7], [0.4, 2.2]]) {
        for (let x = -58 + r() * 3; x < -8; x += 4.6 + r() * 2.4) add(x, dome(x, f) + (r() - 0.5) * 2, len * (0.75 + r() * 0.45), 1.35);
      }
      for (let k = 0; k < 40; k++) {
        const x = -60 + r() * 54;
        const y = -18 + r() * 28;
        if (((x + 33) / 27) ** 2 + ((y + 4) / 15) ** 2 < 0.9) add(x, y, 1.2 + r() * 0.9, 0.7);
      }
      // しっぽ（上・まんなか・下の 3列 と 小さい とげ）
      for (let x = 0; x < 56; x += 3.6 + r() * 1.6) {
        const yc = along(M.tail, x);
        const w = 1 - x / 72;
        add(x, yc - 4.4 * w + (r() - 0.5), 2.6 * w + 0.6, 1.1 * w + 0.3);
        add(x + 1.6, yc + (r() - 0.5), 2 * w + 0.5, 0.9 * w + 0.3);
        if (x < 42) add(x + 2.6, yc + 4 * w, 1.6 * w + 0.4, 0.7 * w + 0.25);
      }
      // あたま・こぶ・あし
      for (const [x, y, len] of [[-71.6, -16.4, 2.8], [-67.2, -16.6, 3], [-69.4, -11, 1.8], [-80.4, -1.6, 1.2], [-75.8, -5.6, 1.4], [-86.2, -3.2, 1], [-51, 10.4, 1.6], [-50, 15.4, 1.2], [-19.6, 10.4, 1.8], [-21.6, 15.4, 1.3], [-12.6, 6.6, 1.6]]) add(x, y, len, 0.8);
      return out;
    });
    for (const [x, y, len, w] of spikes) {
      // からだの まんなか（どうは (-35, 2)、しっぽは 芯）から 外へ。上むきに すこし よせる
      const cy = x > -4 ? along(M.tail, x) : x < -62 ? y + 3 : 0;
      const cx = x > -4 ? x - 6 : x < -62 ? x + 2 : -33;
      let a = Math.atan2(y - cy, x - cx);
      a = a + (-PI / 2 - a) * 0.25;
      const dark = inPatch(x, y);
      thorn(ctx, x, y, a, len, w, dark ? { fill: '#d48a5a', base: '#8a3e1c', shade: 'rgba(60,20,6,0.4)', edge: 'rgba(60,24,8,0.7)' } : { fill: '#f4e0a8', base: '#c8963e', shade: 'rgba(110,64,20,0.32)', edge: 'rgba(96,58,20,0.6)' });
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
// 絵の 比: はなさき x = -97、あたまの うしろ x = -72（あたま 25）、おしり x = 30（あたまから おしりまで 127）、しっぽの 先 x = 90（しっぽ 60＝全長の 3わり）。
// どうの ふかさ 25（ずっしり）、おなかは じめんの すぐ 上。
// ヒョウモントカゲモドキとの ちがい: ずっと おもく ひくい、つやの ない つぶの はだ、くろに ピンク、目が 小さい。
// アオジタトカゲとの ちがい: つぶの はだと くろ・ピンク、しっぽが もっと みじかく 太い、どうも みじかい
const GILA = (() => {
  const G = 29.6;
  // あるく すがた（コモドオオトカゲの 組み方。たいかくの あしが いっしょに 前へ）。あしは みじかく 太い。
  // ひじ・ひざが おなかの 下に 見える くらいの 高さ（うもれると あしが ないように 見えた）
  const nearF = [[-52, 16, 7], [-42.4, 24.8, 5], [-50, 27, 4]];
  const farF = [[-45, 14, 6.2], [-34.4, 23.2, 4.4], [-38.6, 26.8, 3.5]];
  const nearH = [[6, 16, 8.4], [-4, 24.6, 5.5], [3.4, 27, 4.2]];
  const farH = [[12, 14, 7.4], [2.2, 23.2, 4.8], [-3.4, 26.8, 3.6]];
  const sole = (J, len, ry) => ({ e: [J[2][0] - len * 0.42, G - ry, len * 0.6, ry, 0], k: 2 });
  // くび → どう → しっぽ（1本の 芯）。しっぽは じめんに のって 太い まま、先は まるい
  // （v0.31.0 見なおし: どうを 127 に したら ながい つつに 見えたので、どうを みじかく ふかく し、しっぽの つけねで すこし くびれさせた）
  const spine = [[-73, 5.6], [-60, 6.6], [-44, 7], [-28, 7.2], [-12, 7.4], [4, 8.4], [18, 11], [32, 14.6], [46, 17.4], [60, 18.8], [76, 19.4]];
  const spineW = [19.4, 24.6, 28.6, 30, 30.2, 29.4, 27.6, 24, 21.8, 20.8, 19.8, 18.4, 16.4, 13.8, 10.6];
  return {
    G, nearF, farF, nearH, farH, spine, spineW,
    body: [
      { e: [-79.6, 3.8, 12.2, 10.2, -0.04] }, // あたまの うしろ（はばが ひろく まるい。大きな あたま）
      { c: [-82, 4.8, 8.8, -92, 7.2, 6.2], k: 3 }, // はなづら（ふかく まるい）
      { e: [-93.6, 7.8, 3.9, 5.2, 0], k: 1.6 }, // はなさき（まるい）
      { e: [-84, 12.4, 11.4, 3.8, 0.03], k: 2 }, // した あご
      ...tailParts(spine, spineW, { n: 32, k0: 4, k1: 0.4 }),
      ...chain(nearF, 2), sole(nearF, 8, 2.2),
      ...chain(nearH, 2.2), sole(nearH, 9, 2.4),
    ],
    far: [...chain(farF, 2), sole(farF, 7.4, 2), ...chain(farH, 2.2), sole(farH, 8, 2.1)],
    toeAt: (J, len) => [J[2][0] - len * 0.9, G - 1.6],
  };
})();
const gilaMonster = {
  group: 'helo', level: 3, similar: ['leopardGecko', 'blueTongueSkink'],
  box: [-98, -9, 83, 32],
  draw(ctx) {
    const edge = '#0c0a08';
    const black = '#25211e';
    const farC = '#151210';
    const pink = '#e8907a';
    const Gm = GILA;
    const nail = '#c8b8a4';
    groundShadow(ctx, -70, 70, Gm.G + 0.4);
    // ゆび（太く みじかい ゆびに つよい つめ）
    const toes = (L) => [[140, L * 0.6], [196, L * 0.8], [182, L], [166, L * 0.95], [152, L * 0.82]];
    bigToes(ctx, Gm.toeAt(Gm.farF, 7.4), toes(4.6), 1.9, farC, edge, nail, 2.2);
    bigToes(ctx, Gm.toeAt(Gm.farH, 8), toes(5), 2, farC, edge, nail, 2.3);
    farFill(ctx, Gm.far, farC, edge, 2.2, 0.5);
    bigToes(ctx, Gm.toeAt(Gm.nearF, 8), toes(5.2), 2.2, black, edge, nail, 2.5);
    bigToes(ctx, Gm.toeAt(Gm.nearH, 9), toes(5.6), 2.3, black, edge, nail, 2.6);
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
      for (const [x, w, sd] of [[24.4, 8.6, 1], [39, 5.4, 2], [50.6, 7.4, 3], [64.4, 4.6, 4]]) {
        crossBand(ctx, Gm.spine, x, w, 13, 13, pink, 6520 + sd, { jag: 1.1, lean: (sd % 2 ? 1.6 : -1.2) });
      }
      for (const [x, y, r, c] of [[28, 15, 1.1, '#25211e'], [53, 18.4, 1, '#25211e'], [44.6, 12.6, 0.9, pink], [58.6, 21.4, 1, pink], [33, 20.4, 0.8, '#25211e']]) shape(ctx, ell(x, y, r, r * 0.8, 8, rnd()), c, null);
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
// 絵の 比: はなさき x = -98、あたまの うしろ x = -78（あたま 20、高さ 15）、おしり x = -8（あたまから おしりまで 90）、しっぽの 先 x = 95（しっぽ 約 105）。
// どうの ふかさ 21、しっぽの 高さ 17〜13（つけね〜まんなか。ふつうの トカゲより ずっと 高い）。
// いわは ひくい ようがんの いわ だけ（とりの とまり木と 同じ あつかい）。前あしは いわの 前の かどを つかみ、つめが いわの かどに かかる。
// グリーンイグアナとの ちがい: くろく、はなさきが まるく ごつごつ、ほおの 大きな うろこと のどぶくろが ない、しっぽは 高く ひらたく くろい しまが ない。
// コモドオオトカゲとの ちがい: せなかの とげの 列、とても まるい 顔、小さめ
const AMBLY = (() => {
  // いわの 上の ふち（前の だんの かどが x = -73）。ところどころ でこぼこ
  // （v0.31.0 見なおし: なめらかな 同じ あつさの いわは 板や 木の みきに 見えたので、かどの ある でこぼこの いわに した。
  //   まんなかが あつく 両はしが うすい）
  // （v0.31.0 見なおし: 絵の はばいっぱいの ながい いわは 板や サーフボードに 見えたので、からだの 下だけの ずんぐりした いわに し、
  //   しっぽは いわの はしから たらした）
  // （ようがんらしく かどを たくさん つけて ごつごつさせる。まるい ふちだと パンの ように 見えた）
  const rockTop = [[-95, 30, 1], [-90, 28.2, 1], [-84, 28.6, 1], [-78, 27.2, 1], [-75.4, 26, 1], [-73.4, 22.6, 1], [-67, 21.6, 1], [-60, 20.4, 1], [-52, 21, 1], [-44, 20.2, 1], [-36, 21, 1], [-26, 20.8, 1], [-18, 21.8, 1], [-8, 21.2, 1], [2, 22.4, 1], [12, 22.2, 1], [21, 23.8, 1], [30, 24.6, 1], [37, 26.8, 1], [42, 28.2, 1], [46, 31, 1], [48, 34]];
  const rockBot = [[47.4, 37.6, 1], [44, 40, 1], [36, 41.2, 1], [26, 42.6, 1], [14, 42.2, 1], [2, 43.2, 1], [-12, 42.4, 1], [-26, 43.2, 1], [-40, 42.6, 1], [-54, 43, 1], [-66, 41.8, 1], [-78, 40.8, 1], [-88, 38.2, 1], [-94, 35.6, 1]];
  // むねを まえあしで すこし もちあげ（あたまを 上げる）、こしから うしろは いわに のる
  // （ひじ・ひざは おなかの 下へ はっきり 出す。からだの 中に うもれると くろい からだに とけて あしが 見えなかった）
  // まえあしは ほぼ たてに のばして むねを ささえる（まえうでが おなかの 下に 見える）
  const nearF = [[-60, 4, 6], [-54.6, 13.4, 4.4], [-60.6, 20.4, 3.4]];
  const farF = [[-53, 2.6, 5.2], [-47, 12, 3.8], [-52, 19.6, 2.9]];
  const nearH = [[-12, 10.4, 7.4], [-26.6, 16.4, 4.8], [-15.6, 21.4, 3.5]];
  const farH = [[-6, 9, 6.2], [-19.4, 15, 4.1], [-9.6, 21.2, 3]];
  // くび → どう → しっぽ（1本の 芯）。むねは まえあしで もちあげ、こしから うしろは いわに のる
  // しっぽは いわの 上の ふちに そって うしろへ 下がり、いわの はしから 下へ たれる
  const spine = [[-77, -2.6], [-64, 1], [-48, 4.6], [-30, 7.8], [-12, 10], [4, 11.8], [22, 14], [38, 17.6], [52, 22.8], [64, 29], [76, 34.4], [87, 38], [96, 40]];
  // しっぽは 高く ひらたい（よこから 見て 太い かい）。はんぶん すぎまで 高さを たもち、先の 4ぶんの1 で すぼまる
  // （v0.31.0 見なおし: はじめは つけねから ずっと ほそく なって ふつうの しっぽに 見えたので、高さを たもつ ように した）
  const spineW = [16.6, 20, 21, 21.2, 20.8, 20.2, 19.6, 19.2, 18.8, 18.4, 18, 17.6, 17, 16, 14.4, 12, 8.4, 4, 0.6];
  return {
    rockTop, rockBot, nearF, farF, nearH, farH, spine, spineW,
    body: [
      { e: [-84.6, -4.4, 9.8, 8.2, -0.08] }, // あたまの うしろ（高い）
      // はなさき（とても まるく 四角に ちかい。前の 面は ほぼ たて）
      { p: [[-98, -5.6], [-97.4, -8.8], [-95, -10.8], [-90, -11.8], [-86, -11.6], [-86, 3.2], [-93, 3.6], [-97.4, 1.2], [-98.4, -2.2]], k: 2.4 },
      { e: [-87, 2.2, 9.6, 3.2, 0.06], k: 2 }, // した あご
      ...tailParts(spine, spineW, { n: 36, k0: 4, k1: 0.35 }),
      ...chain(nearF, 2.2),
      ...chain(nearH, 2.4),
    ],
    far: [...chain(farF, 2), ...chain(farH, 2.2)],
  };
})();

// まがった ながい つめの ある ゆび（いわの かどに かける）: pts = ゆびの 芯（手くび → ゆびの 先）、つめは 先から ang の むきへ
function gripToe(ctx, pts, w, fill, edge, ang, clawLen, nail) {
  tube(ctx, pts, w, fill, edge, 0.35);
  const [x, y] = pts[pts.length - 1];
  claw(ctx, [x, y], ang, clawLen, w * 0.7, nail, 'rgba(10,10,8,0.85)', 0.5);
}

const marineIguana = {
  group: 'iguana', level: 2, similar: ['greenIguana', 'komodoDragon'],
  box: [-100, -20, 98, 45],
  draw(ctx) {
    const edge = '#141618';
    const slate = '#41474a';
    const farC = '#262a2c';
    const A = AMBLY;
    const nail = '#cfc6b4';
    // ようがんの いわ（ひくい でこぼこの いわ。くろっぽい ちゃいろで 小さな あなが たくさん）。前に ひくい だん
    const rock = [...A.rockTop, ...A.rockBot];
    shape(ctx, rock, vgrad(ctx, 21, 43, ['#5c5048', '#4a3f38', '#362e28']), '#241e1a', 0.5);
    within(ctx, rock, () => {
      const r = seeded(661);
      for (let k = 0; k < 70; k++) {
        const x = -94 + r() * 140;
        const y = along(A.rockTop, x) + 1.2 + r() * 11;
        const rr = 0.35 + r() * 0.85;
        shape(ctx, ell(x, y, rr * 1.3, rr, 8, r()), 'rgba(24,18,14,0.55)', null);
        stroke(ctx, [[x - rr, y - rr * 0.9], [x + rr, y - rr * 0.9]], 'rgba(150,130,114,0.3)', 0.3);
      }
      // われめ と 上の 面の 光
      // かどから 下へ のびる 面の さかい（角ばった いわに 見せる）と われめ
      for (const [x0, x1, x2] of [[-73.4, -70, -66], [-26, -30, -24], [28, 24, 30]]) {
        stroke(ctx, [[x0, along(A.rockTop, x0) + 0.4], [x1, 31], [x2, 40]], 'rgba(20,14,10,0.4)', 0.5, false);
      }
      shape(ctx, [[-73.4, 22.6], [-64, 21.2], [-52, 20.8], [-56, 28], [-70, 29]], 'rgba(160,140,120,0.12)', null);
      shape(ctx, [[2, 22.2], [16, 23.2], [28, 24.8], [24, 31], [6, 30]], 'rgba(160,140,120,0.1)', null);
      stroke(ctx, A.rockTop.map(([x, y]) => [x, y + 0.9]), 'rgba(170,150,130,0.35)', 1.1);
    });
    // むこうがわの あし（いわの 上で ゆびを ひろげ、つめを たてる）
    for (const [J, L] of [[A.farF, 5.4], [A.farH, 6.4]]) {
      const [x, y] = J[2];
      for (const [dx, dl] of [[-1.6, 0.8], [-0.4, 1], [0.8, 0.9]]) {
        const yt = along(A.rockTop, x - L + dx);
        gripToe(ctx, [[x, y], [x - L * 0.6 + dx, yt - 0.4], [x - L + dx * 1.6, yt + 0.2]], 1.4, farC, edge, PI * 0.72, 2.6 * dl, '#8a8476');
      }
    }
    farFill(ctx, A.far, farC, edge, 2.2, 0.5);
    // からだ（せなかの とげの 列と あたまの ごつごつも りんかくの 一部）
    const { body, tips } = spikeMemo('ambly', () => {
      const o = bodyLine(A.body, { k: 4, step: 0.5 });
      // せなかの 円すいの とげ: くびの うしろ（x = -72）が いちばん 高く、せなかで ひくく、しっぽの はんぶんで きえる。高さは 1本ずつ ふぞろい
      const ridge = (x) => along(A.spine, x) - 8.8;
      // しっぽの 上の ふちにも 小さな とげが つづく（よこに ひらたい しっぽの 上の すじ）
      const s1 = spiky(o, (x, y) => x > -78 && x < 84 && y < ridge(x), {
        gap: 3.2, h: (x) => (x < -70 ? 3.6 + (x + 78) * 0.3 : Math.max(0.9, 6 - (x + 70) * 0.06)), tilt: [0.3, 0], base: 0.5, seed: 662, jit: 0.5,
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
      // しっぽは よこに ひらたい 板なので、まるい つつの かげではなく 平らな 面の 光（上の ふちの すじに 光、下の ふちに かげ）
      const tl = A.spine.slice(5, 11);
      stroke(ctx, tl.map(([x, y], i) => [x, y - (8.4 - i * 1.1)]), 'rgba(190,198,202,0.28)', 1.2);
      stroke(ctx, tl.map(([x, y]) => [x, y + 0.6]), 'rgba(150,158,162,0.08)', 6);
      // あたまの 上の 白っぽい しおの かたまり（はなさきと あたまの 上）
      shape(ctx, [[-97.6, -7.8], [-95, -10.6], [-90, -11.8], [-84, -11.2], [-80, -9.6], [-84, -7.8], [-90, -8.4], [-95, -6.6]], 'rgba(214,214,206,0.5)', null);
      blotches(ctx, body, 6, [0.6, 1.4], [0.5, 1], 'rgba(226,226,218,0.55)', 664, (x, y) => x < -82 && y < -6);
      // あしの まるみ（上うで・ももの 光）と、ひじ・ひざの しわ（くろい からだの 中で あしの 形が わかる ように）
      for (const [x, y, r] of [[-57, 9, 6], [-19, 13.6, 7]]) {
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
    // てまえの 足（いわを つかむ）。前あしは いわの 前の かどに ゆびを かけ、ながい つめが かどの 下へ まがる
    const nf = A.nearF[2];
    for (const [ex, ey, a, dl] of [[-75.4, 24.8, PI * 0.64, 1], [-74.6, 26.2, PI * 0.6, 1.1], [-73.8, 27, PI * 0.56, 0.95], [-72.4, 27.2, PI * 0.52, 0.85]]) {
      gripToe(ctx, [[nf[0], nf[1]], [(nf[0] + ex) / 2 - 0.6, 21], [ex, ey]], 1.7, slate, edge, a, 3.6 * dl, nail);
    }
    const nhf = A.nearH[2];
    for (const [dx, a, dl] of [[-9, PI * 0.66, 0.9], [-6.6, PI * 0.6, 1.1], [-4, PI * 0.56, 1], [-1, PI * 0.5, 0.85], [2.4, PI * 0.42, 0.7]]) {
      const yt = along(A.rockTop, nhf[0] + dx);
      gripToe(ctx, [[nhf[0], nhf[1]], [nhf[0] + dx * 0.6, yt - 0.8], [nhf[0] + dx, yt + 0.2]], 1.7, slate, edge, a, 3.2 * dl, nail);
    }
    // 手くび・足くびの つけねを からだの 色で ぬって ゆびの つけねの 線を かくす
    for (const [x, y, r] of [[nf[0], nf[1], 2.9], [nhf[0], nhf[1], 3.1]]) shape(ctx, ell(x, y + 0.2, r * 1.1, r * 0.9, 14), slate, null);
    // 口（とじて おだやか）・はなの あな・目
    within(ctx, body, () => stroke(ctx, [[-98, 0.2], [-94, 1.2], [-88, 1.6], [-82, 1.6], [-78.6, 1.2]], 'rgba(8,10,10,0.85)', 0.55));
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
  group: 'colubrid', level: 2, similar: ['yamakagashi', 'mamushi'],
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
      const band = [];
      for (let i = 5; i <= 11; i++) band.push(M.S(i, sg * (PI / 2 - 0.02 - (i - 5) * 0.01)));
      for (let i = 11; i >= 5; i--) band.push(M.S(i, sg * (PI / 2 + 0.2 - (i - 5) * 0.03)));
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
    // あかい 目（まるい ひとみ。小さな 絵でも あかが 見える 大きさ）
    const [ex, ey] = headAt(M, 4.2, PI / 2 - 0.4);
    mEye(ctx, ex, ey, 1.9, { iris: '#d23a1e', pupil: 'round', pr: 0.42, ring: 'rgba(60,14,6,0.9)' });
    const [nx, ny] = headAt(M, 0.8, PI / 2 - 0.4);
    oval(ctx, nx, ny, 0.5, 0.4, '#1a1408', null);
  },
};


// ---------- オオアナコンダ（おもい からだを じめんに 大きな ゆるい なみで よこたえ、あたまを ひくく 前に おく。ななめ上から） ----------
// 比率: 3〜6m（メスが 大きい）。とても 太く おもい（はばを 全長の 9.5ぶんの1 に して、ビルマニシキヘビの 絵（12ぶんの1）より 長さの わりに 太く した。
// はじめ 7ぶんの1 に したら 大きな いもむし・ツチノコに 見えたので、からだを 長く して 大きな なみを 2つ半 つけた）。
// でも 太さは くびの うしろから しっぽの 手前まで ほぼ 同じ（まんなかだけ ふくらませない。ツチノコに しない）。しっぽは みじかい（全長の 9ぶんの1）。
// あたまは ほそながく くびより すこし ひろい だけ、上は ひらたい。目と はなの あなは あたまの 上に ある（水に しずんで 目と はなだけ 出す ため）
// → 目と はなは あたまの 上の ふちに のせて、よこから 見ても 上に ある ことが わかる ように する。
// 色: くすんだ オリーブ みどり。せなかに 大きな くろい まるい もようが 2れつ（たがいちがい、間・大きさは ふぞろい）、
// わきには 小さな くろい わ（中が きいろ〜オレンジ）。目の うしろから あごの かどへ くろい すじと、それに そった オレンジの すじ。おなかは きいろっぽい。
// ビルマニシキヘビとの ちがい: ちゃいろではなく オリーブ、ふちどりの ある 大きな まだら ではなく まるい くろい もよう、あたまの やじるし が ない、目が 上。
// エメラルドツリーボアとの ちがい: くすんだ 色、とても 太い、ほそい あたま、じめんの 上
const greenAnaconda = {
  group: 'boa', level: 1, similar: ['burmesePython', 'emeraldTreeBoa'],
  box: [-98, -44, 99, 33],
  draw(ctx) {
    const M = snakeBody({
      ctrl: [
        [-96, 1, 20], [-86, 1.2, 20.4], [-77, 0.6, 21], [-67, 0, 22.6], [-54, 0, 25], [-40, 0, 24], [-28, 0, 16], [-20, 0, 2], [-16, 0, -12],
        [-8, 0, -24], [6, 0, -30], [22, 0, -28], [32, 0, -16], [38, 0, 0], [46, 0, 14], [58, 0, 22], [72, 0, 20], [82, 0, 10], [88, 0, -2], [93, 0, -10], [97, 0, -14],
      ],
      n: 260,
      // しっぽは みじかい: おしりの あな（0.9）までは 太い まま、そこから きゅうに ほそく なる。くびから しっぽの 手前まで 太さは ほぼ 同じ
      wTab: [[0, 3.4], [0.012, 5], [0.03, 6.3], [0.05, 7], [0.066, 7], [0.082, 7.3], [0.13, 11], [0.2, 13.8], [0.6, 14.2], [0.84, 13.8], [0.9, 12.2], [0.95, 7.6], [0.978, 3.6], [1, 1]],
      hTab: [[0, 2.1], [0.012, 2.8], [0.03, 3.5], [0.05, 3.9], [0.07, 4.6], [0.13, 8.6], [0.2, 11.4], [0.6, 11.8], [0.84, 11.4], [0.9, 10], [0.95, 6.2], [0.978, 3], [1, 0.9]],
      noseCap: 1,
      pitch: 0.84,
      // あたまは よこを すこし こちらへ むけて、目の うしろの オレンジの すじを 見せる（目は 上の ふち）
      roll: (t) => -0.3 * (1 - Math.min(1, Math.max(0, (t - 0.06) / 0.06))),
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
    for (let u = 26; u < N * 0.95; ) {
      const r = (3.4 + rnd() * 1.8) * Math.min(1, M.W[Math.round(u)] / 10);
      const [du, dth] = sz(u, r, 0.9 + rnd() * 0.4);
      dors.push([u, side * (0.36 + rnd() * 0.2), du, dth, (rnd() - 0.5) * 0.5]);
      side = rnd() < 0.8 ? -side : side;
      u += du * (1.2 + rnd() * 0.8) + 2;
    }
    for (let u = 24; u < N * 0.93; ) {
      for (const sg of [1, -1]) {
        if (rnd() > 0.8) continue;
        const uu = u + (rnd() - 0.5) * 4 + (sg < 0 ? 4 : 0);
        const [du, dth] = sz(uu, (1.5 + rnd() * 0.9) * Math.min(1, M.W[Math.round(uu)] / 10));
        ocel.push([uu, sg * (1.36 + rnd() * 0.26), du, dth]);
      }
      u += 6.4 + rnd() * 5;
    }
    const bspots = [];
    for (let u = 18; u < N * 0.95; u += 3 + rnd() * 4) {
      const [du, dth] = sz(u, 0.8 + rnd() * 0.8);
      bspots.push([u, PI + (rnd() - 0.5) * 1.2, du, dth]);
    }
    drawBody(ctx, M, {
      base: '#6b7638', edge: '#1e220e', belly: '#d6c676', bellyW: 0.72, scute: 'rgba(120,110,50,0.4)', net: 'rgba(24,28,10,0.14)', netPitch: 0.24, gloss: 0.16, dark: 0.32, headEnd: 12,
      paint: (c, a, b) => {
        // せなかは すこし こい オリーブ
        lineStripe(c, M, a, b, 0, 0.9, 'rgba(50,58,22,0.25)', { i0: 14 });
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


// ---------- エメラルドツリーボア（おとな。よこに のびた えだに からだを まきつけて たらし、とぐろの 上に あたまを のせる） ----------
// 資料の 数字: 全長 1.2〜1.8m。からだは 力づよく、すこし よこから おしつぶした 形。くびは ほそく、あたまは 大きく はばが ひろい（くびより はっきり ひろい）。
// ひとみは たて長、くちびるに そって 深い くぼみ（ピット）が ならぶ。しっぽは ものを まきつかめる。
// 色: あざやかな エメラルド みどり。せなかの まんなかに ふぞろいな 白い 線、そこから わきへ 白い よこぼう・ジグザグ（いなずまの よう。間は ふぞろい）。
// おなかは きいろっぽい（とぐろの 下がわで 見える）。
// すがた（この 種類の しるし）: よこの えだに からだを 3まき半 かけ、まきは えだの 両がわに 鞍の ように たれる（下で ゆるく たるむ）。
// あたまは とぐろの 上の まんなかに のせて 左を むく。しっぽは えだに きつく まく。口は とじる。
// 絵の 作り: えだを x の むきの つつ（半径 3.4）に し、からだの 芯を えだの まわりの らせん（1まきで 左へ 12、下は 10 たるむ）で 作る。
// とぐろの むこうがわ → えだ → 手前がわ の じゅんに 描いて、まきが えだの 前と うしろを とおる ことが わかる ように する（drawBody の between と front）。
// せなか（もようの 線）は いつも えだの 外がわを むく ように ねじる（roll。まいた からだの せなかは 外を むく）。
// オオアナコンダとの ちがい: あざやかな みどりに 白い もよう、ほそい くびと 大きな あたま、えだに まく。
const ETB = (() => {
  const rb = 3.7; // えだの 半径（からだより すこし 太い）
  const r = 3.4; // からだの 半径
  const Rw = rb + r; // からだの まんなかが えだの 芯から はなれる きょり
  // （まきの 間は からだの はばの 2ばい ちかく（13.6）に した: せまいと 手前と おくの からだが まきの 下で するどく おれかえり、
  //   りんかくが おりたたまれて 線が 出た）
  const P = 13.6; // 1まきで 左へ すすむ 量
  const sagD = 7; // まきの 下の たるみ
  const topY = Rw + r; // とぐろの 上の 面
  const loop = (phi, sag = 1, R = Rw) => {
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    return [c >= 0 ? R * c : R * c - sagD * sag * (-c) ** 1.4, R * s * (1 + 0.25 * sag * Math.max(0, -c))];
  };
  // 芯の 点（[X, まんなかの Y, Z]）: あたま → とぐろの 上の くび → らせん 3まき半 → しっぽ（えだに きつく 1まき）
  const pts = [[-22, topY + 2.4, 0.8], [-15, topY + 2.8, 0.8], [-8, topY + 2.6, 0.6], [-2, topY + 1.6, 0.2], [5, topY + 1.2, 0], [12, topY + 1.1, -0.4], [18, topY + 0.2, -0.6]];
  const turns = 3.5;
  const x0 = 24;
  for (let k = 0; k <= turns * 8; k++) {
    const phi = (k / 8) * PI * 2;
    const [y, z] = loop(phi);
    pts.push([x0 - (P * phi) / (PI * 2), y, z]);
  }
  for (let k = 1; k <= 8; k++) {
    const phi = PI * 2 * turns + (k / 8) * PI * 2;
    const sag = Math.max(0, 1 - k / 3);
    const [y, z] = loop(phi, sag, Rw - (k / 8) * 1.6);
    pts.push([x0 - P * turns - (k / 8) * 8, y, z]);
  }
  // 芯の 長さの わりあい（太さ・高さの 表を 長さで 決める）
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const L = acc[acc.length - 1];
  const t = (d) => d / L;
  // あたまは 大きく（はば 5.8）、くびは とても ほそく（2.4）、からだは 3.4〜3.7（すこし たて長の 輪切り）
  const wTab = [[0, 2.8], [t(2), 4.2], [t(5), 5.4], [t(9), 5.8], [t(12), 5.2], [t(15), 3.3], [t(18), 2.2], [t(26), 2.7], [t(40), 3.7], [0.8, 3.8], [0.9, 2.9], [0.96, 1.6], [1, 0.5]];
  const hTab = [[0, 2.2], [t(2), 3], [t(5), 3.6], [t(9), 3.9], [t(12), 3.6], [t(15), 2.8], [t(18), 2.3], [t(26), 2.8], [t(40), 3.4], [0.8, 3.5], [0.9, 2.9], [0.96, 1.7], [1, 0.5]];
  // snakeBody の Y は「はらの 高さ」（まんなか ＝ Y ＋ たての 半径）なので、たての 半径を ひいて おく
  const Hf = curve(hTab);
  const ctrl = pts.map(([x, y, z], i) => [x, y - Hf(acc[i] / L), z]);
  return { rb, r, Rw, topY, ctrl, wTab, hTab, iNeck: Math.round((t(46) * 239)) };
})();
const etbModel = () => spikeMemo('etb', () => {
  // ほぼ 真よこから 見る（上から 見ると おくの からだが 上へ ずれ、まきの 下に すきまと おなかの 色が 大きく 見えた）
  const opt = { ctrl: ETB.ctrl, n: 240, wTab: ETB.wTab, hTab: ETB.hTab, pitch: 0.13, yaw: 0.05, noseCap: 0.9 };
  // 1回め: ねじらずに 作って、せなかを むけたい むき（とぐろは えだの 外がわ、あたまと くびは 真上）への 角度を はかる
  const M0 = snakeBody(opt);
  const N = M0.N;
  const ang = [];
  for (let i = 0; i < N; i++) {
    const [, y, z] = M0.C[i];
    let up = i < ETB.iNeck ? [0, 1, 0] : unit([0, y, z]);
    const k = dot(up, M0.T[i]);
    up = unit([up[0] - k * M0.T[i][0], up[1] - k * M0.T[i][1], up[2] - k * M0.T[i][2]]);
    let a = Math.atan2(dot(up, M0.B[i]), dot(up, M0.Nn[i]));
    // とびが ない ように つなぐ
    if (i) while (a - ang[i - 1] > PI) a -= TAU;
    if (i) while (a - ang[i - 1] < -PI) a += TAU;
    ang.push(a);
  }
  // くびの つけかえ（真上 → えだの 外がわ）を なめらかに
  for (let pass = 0; pass < 6; pass++) for (let i = ETB.iNeck - 8; i <= ETB.iNeck + 8; i++) ang[i] = (ang[i - 1] + 2 * ang[i] + ang[i + 1]) / 4;
  // 2回め: その 角度だけ ねじって 作る（せなかが いつも 外を むく）
  return snakeBody({ ...opt, roll: (tt) => {
    const x = tt * (N - 1);
    const i = Math.min(N - 2, Math.floor(x));
    return ang[i] + (ang[i + 1] - ang[i]) * (x - i);
  } });
});

const emeraldTreeBoa = {
  group: 'boa', level: 3, similar: ['greenAnaconda', 'burmesePython'],
  box: [-54, -18, 48, 18],
  draw(ctx) {
    const M = etbModel();
    const N = M.N;
    const E = ETB;
    // 描く じゅん: えだより 手前を とおる ところ（Z > 0。まきの 手前の 半分）を えだの あとに 描き、おくの 半分は えだより 先に 描く。
    // さいごに あたまと くび（とぐろの 上に のる）
    const front = [];
    let a0 = -1;
    for (let i = E.iNeck; i < N; i++) {
      const near = M.C[i][2] > 0;
      if (near && a0 < 0) a0 = i;
      if ((!near || i === N - 1) && a0 >= 0) {
        if (i - a0 > 4) front.push([a0, i]);
        a0 = -1;
      }
    }
    front.push([0, E.iNeck + 4]);
    // 白い もよう: せなかの まんなかの ふぞろいな 線（ところどころ 切れる）と、わきへ のびる いなずまの ような よこぼう
    const rnd = seeded(691);
    // （よこぼうは 間を 6〜12 あけ、左右で ずらす。おれる ものは 3本に 1本 くらい。ふやしすぎると 白い らくがきに 見えた）
    const bolts = [];
    for (let u = E.iNeck - 22; u < N * 0.93; u += 6 + rnd() * 6) {
      for (const sg of [1, -1]) {
        if (rnd() < 0.35) continue;
        bolts.push([u + (sg < 0 ? 2.5 : 0) + (rnd() - 0.5) * 2, sg, 0.7 + rnd() * 0.6, (rnd() - 0.5) * 2.4, 0.7 + rnd() * 0.3, rnd() < 0.35]);
      }
    }
    const gaps = [];
    for (let u = E.iNeck - 20; u < N; u += 10 + rnd() * 14) gaps.push([u, u + 1.5 + rnd() * 3]);
    const branch = (c) => {
      // えだ（みじかく 切った よこの えだ。とりの とまり木と 同じ あつかい。木の かわの すじ）
      const yAt = (x) => M.proj([x, 0, 0])[1];
      const top = [];
      const bot = [];
      for (let x = -52; x <= 44; x += 6) {
        top.push([x, yAt(x) - E.rb + Math.sin(x * 0.7) * 0.15]);
        bot.unshift([x, yAt(x) + E.rb + Math.sin(x * 0.5) * 0.15]);
      }
      const br = [...top, [45.4, yAt(45)], ...bot, [-53.2, yAt(-52)]];
      shape(c, br, vgrad(c, -E.rb, E.rb, ['#a07a52', '#7a5636', '#523822']), '#3a2616', 0.5);
      within(c, br, () => {
        const rb = seeded(692);
        for (let k = 0; k < 30; k++) {
          const x = -52 + rb() * 92;
          const y = yAt(x) - E.rb + 1 + rb() * (E.rb * 2 - 2);
          stroke(c, [[x, y], [x + 3 + rb() * 6, y + (rb() - 0.5) * 0.8]], 'rgba(50,32,18,0.5)', 0.4);
        }
      });
      shape(c, ell(44.8, yAt(44.8), 1.2, E.rb - 0.2, 14), '#c8a678', '#3a2616', 0.4);
    };
    drawBody(ctx, M, {
      front, between: branch, fullMain: true,
      base: '#22a84e', edge: '#0c3a1a', belly: '#cfe08a', bellyW: 0.7, scute: 'rgba(90,120,50,0.25)', net: 'rgba(0,60,20,0.14)', netPitch: 0.36, gloss: 0.3, dark: 0.3, headEnd: 14,
      paint: (c, a, b) => {
        // せなかの 白い 線（ふぞろいな はば、ところどころ 切れる）
        const cut = (i) => gaps.some(([g0, g1]) => i > g0 && i < g1);
        lineStripe(c, M, a, b, 0, 0.12, '#f4f8ee', { i0: E.iNeck - 22, i1: Math.round(N * 0.94), taper: (i) => (cut(i) ? 0 : 0.7 + 0.5 * Math.sin(i * 0.9) ** 2) });
        // いなずまの よこぼう（せなかの 線から わきへ ななめに のびる。とちゅうで 1回 おれる ものも まぜる）
        const polys = [];
        for (const [u, sg, len, lean, w, kink] of bolts) {
          if (u < a - 6 || u > b + 6) continue;
          const k = kink ? 1.6 : 0;
          const L = [[u - w, 0], [u - w + lean * 0.5 + k, sg * len * 0.55], [u - w * 0.5 + lean, sg * len]];
          const R = [[u + w * 0.5 + lean, sg * len], [u + w + lean * 0.5 + k, sg * len * 0.55], [u + w, 0]];
          const pl = [...L, ...R].map(([uu, th]) => M.Sf(uu, th));
          polys.push(pl);
        }
        fillAll(c, polys, '#f4f8ee');
      },
    });
    // あたま: くちびるの うすい きいろ と ピット（くちびるに そった こい くぼみ）
    const sg = M.side(6);
    within(ctx, M.piece(0, 18), () => {
      const lip = [];
      for (let i = 1; i <= 12; i++) lip.push(M.S(i, sg * (PI / 2 + 0.42)));
      for (let i = 12; i >= 1; i--) lip.push(M.S(i, sg * (PI / 2 + 0.95)));
      shape(ctx, lip, 'rgba(232,236,170,0.8)', null);
      for (let i = 1.6; i < 11; i += 1.45) {
        const [x, y] = M.Sf(i, sg * (PI / 2 + 0.55), false);
        oval(ctx, x, y, 0.36, 0.55, 'rgba(10,50,20,0.75)', null);
      }
      // あたまの 上の 小さな 白い てん
      const rq = seeded(693);
      for (let k = 0; k < 6; k++) {
        const [x, y] = M.Sf(3 + rq() * 9, (rq() - 0.5) * 1.2, false);
        disc(ctx, x, y, 0.35 + rq() * 0.3, 'rgba(240,248,230,0.85)');
      }
    });
    // 口の 線（とじた 口）
    within(ctx, M.piece(0, 18), () => stroke(ctx, [0, 2, 4, 6, 8, 10, 12].map((i) => M.S(i, sg * (PI / 2 + 0.42))), 'rgba(8,40,16,0.85)', 0.45));
    // 目（たて長の ひとみ）・はなの あな
    const [ex, ey] = headAt(M, 5.4, PI / 2 - 0.4);
    mEye(ctx, ex, ey, 1.75, { iris: '#c8c070', pupil: 'slit', pr: 0.5, ring: 'rgba(8,40,16,0.9)' });
    const [nx, ny] = headAt(M, 0.9, PI / 2 - 0.45);
    oval(ctx, nx, ny, 0.45, 0.35, '#06240e', null);
  },
};


// ---------- ブラックマンバ（ほそながい からだを じめんに 大きく ゆるい なみで のばし、からだの 前を すこし もちあげる） ----------
// 比率: 2〜3m（4mを こえる ことも）。とても ほそく ながい（はばを 全長の 36ぶんの1。キングコブラ（30ぶんの1）より ほそい）。しっぽも ながく ほそい。
// あたまは ほそながく かどばった ひつぎ形（上は ひらたく、よこは まっすぐ、はなさきは 四角く 切った 形。目の 上に すこし でっぱり）。
// 目は ふつうの 大きさで ひとみは まるく、こうさいは こい。口の 線は ながい。
// 色: もようの ない はいいろ〜オリーブがかった はいいろっぽい ちゃいろ。おなかは うすい クリームがかった はいいろ。うろこは なめらかで すこし つや。
// 口（名前の もとで 見分けポイント）: 口の 中が インクの ような くろ。アプリの きまりで「口が 見分けポイントの ときだけ」口を あけるが、
// おだやかに すこしだけ（した あごを 17度 ほど さげる）。くろは あごの つけね（おく）に だけ 見え、口の 先の ほうは 下の 紙の 色が 見える。
// きば・した・歯の ならびは 描かない。目は おだやか。おどかす すがた（からだを 高く 立てる・前へ のりだす）に しない。
// すがた: からだの ほとんどは じめんに ねて、前の 4ぶんの1 だけ ゆるく もちあげる（あたまは じめんから あたまの 長さの 1ばい ほど）。フードは ひろげない。
// キングコブラとの ちがい: フードが ない、うすい おびが ない、ほそい、もようの ない はいいろっぽい ちゃいろ、くろい 口、前は すこし あげる だけ
const blackMamba = {
  group: 'elapid', level: 2, similar: ['kingCobra'],
  box: [-99, -18, 99, 11],
  draw(ctx) {
    const M = spikeMemo('mamba', () => snakeBody({
      ctrl: [
        [-96, 19, 1], [-87, 19.8, 1.4], [-79, 18.4, 2.2], [-71, 14.4, 3.4], [-63, 9, 5], [-55, 4.2, 6.8], [-47, 1.2, 8.4], [-38, 0, 9.6], [-27, 0, 6],
        [-16, 0, -2], [-5, 0, -9], [7, 0, -10], [19, 0, -3], [30, 0, 6], [42, 0, 10], [54, 0, 6], [65, 0, -3], [76, 0, -9], [87, 0, -9], [97, 0, -5],
      ],
      n: 240,
      // あたまは ひつぎ形: はばが ほぼ 同じ まま ながく つづき（さんかくに ひろがらない）、くびで すこし ほそく なる
      wTab: [[0, 2.9], [0.006, 3.6], [0.016, 3.9], [0.03, 4], [0.046, 3.9], [0.058, 3.3], [0.068, 2.7], [0.09, 2.8], [0.25, 3.3], [0.6, 3.3], [0.78, 2.8], [0.9, 1.8], [0.97, 0.8], [1, 0.3]],
      hTab: [[0, 1.8], [0.008, 2.5], [0.02, 2.8], [0.04, 2.9], [0.056, 2.7], [0.068, 2.4], [0.09, 2.6], [0.25, 3.1], [0.6, 3.1], [0.78, 2.7], [0.9, 1.7], [0.97, 0.8], [1, 0.3]],
      noseCap: 0.45, // はなさきは 四角く 切った 形
      pitch: 0.72,
      yaw: 0.06,
      upright: 0.07,
      // あたまは よこを こちらへ むけて、口と 目を 見せる
      roll: (t) => -0.75 * (1 - Math.min(1, Math.max(0, (t - 0.06) / 0.05))),
    }));
    const N = M.N;
    groundShade(ctx, M, { maxLift: 2 });
    const sg = M.side(6);
    // 口: 口の かど（あごの つけね iH）を 中心に、した あごを すこし さげる
    const iH = 13;
    // 口の 線は あたまの よこの まんなか くらい（した あごに 厚みを もたせる。下すぎると した あごが ほそい 棒に 見えた）
    const lipTh = sg * (PI / 2 + 0.06);
    const mouth = [];
    for (let i = 0; i <= iH; i++) mouth.push(M.S(i, lipTh));
    // した あごの 下の ふち（見えて いる はばの 下がわ）: upper / lower の うち 下に ある ほう
    const lowEdge = M.upper[6][1] > M.lower[6][1] ? M.upper : M.lower;
    const nose = M.nose;
    const noseLow = nose.filter(([, y]) => y > mouth[0][1] - 0.2);
    const jaw = [...mouth, ...lowEdge.slice(0, iH + 3).reverse(), ...(lowEdge === M.lower ? noseLow.slice().reverse() : noseLow)];
    const [hx, hy] = mouth[iH];
    // した あごの 先が 下へ さがる むき（先が つけねより 左なら 画面で 時計の ぎゃく まわり）
    const ang = mouth[0][0] < hx ? -0.32 : 0.32;
    const rotP = ([x, y]) => [hx + (x - hx) * Math.cos(ang) - (y - hy) * Math.sin(ang), hy + (x - hx) * Math.sin(ang) + (y - hy) * Math.cos(ang)];
    const jaw2 = jaw.map(rotP);
    const mouth2 = mouth.map(rotP);
    // 口の 中（上の あごと さげた した あごの あいだ）: おくの あごの つけねは インクの ような くろ、先へ むかって すけて 下の 紙の 色
    const gap = [...mouth, ...mouth2.slice().reverse()];
    const tip = mouth[0];
    shape(ctx, gap, lgrad(ctx, hx, hy, tip[0], tip[1], ['rgba(10,12,20,1)', 'rgba(10,12,20,1)', 'rgba(14,16,26,0.9)', 'rgba(20,22,34,0.4)', 'rgba(20,22,34,0)']), null);
    // あごの つけねの のどの ひふ（した あごを さげた ときに できる すきまを うめる）
    const back = lowEdge[iH + 2];
    shape(ctx, [[hx, hy], back, rotP(back)], '#8a8270', null);
    // さげた した あご（下は うすい クリームがかった はいいろ。うちがわの ふちに くろい 口の 中の ふち）
    shape(ctx, jaw2, lgrad(ctx, hx, hy - 1, hx, hy + 7, ['#7a7262', '#827a68', '#a8a08a']), null);
    // あごの 下の ふちだけ うすい クリーム色（おなかと 同じ 色）
    within(ctx, jaw2, () => stroke(ctx, jaw2.slice(iH + 2, jaw.length - 2).map(([x, y]) => [x, y - 0.5]), 'rgba(214,208,184,0.8)', 1.2));
    // した あごの うちがわ（口の 中の くろい ひふ）: あごの つけねほど 太く 見える
    within(ctx, jaw2, () => {
      const inner = [];
      for (let k = 3; k <= iH; k++) inner.push(mouth2[k]);
      for (let k = iH; k >= 3; k--) {
        const [x, y] = mouth2[k];
        inner.push([x, y + 0.25 + (k - 3) * 0.13]);
      }
      shape(ctx, inner, 'rgba(12,14,22,0.92)', null);
    });
    shape(ctx, jaw2, null, '#262218', 0.5);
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
    // 穴は した あごの 下の ふちより すこし 外まで ひろげる（ふちの 線の 外がわ 半分が のこって、口の 下に 線が 見えた）
    const cx = jaw.reduce((m, p) => m + p[0], 0) / jaw.length;
    const cy = jaw.reduce((m, p) => m + p[1], 0) / jaw.length;
    // （あごの つけねの ちかくは ひろげない: ひろげると のどに すきまが できた）
    const grown = jaw.map(([x, y], i) => {
      if (i <= iH || Math.abs(x - hx) < 3) return [x, y];
      const dx = x - cx;
      const dy = y - cy;
      const l = Math.hypot(dx, dy) || 1;
      return [x + (dx / l) * 1.1, y + (dy / l) * 1.1];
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
    within(ctx, M.piece(0, 16), () => {
      // あたまの 上の 大きな うろこ（コブラの なかまの あたま）と、目の 上の すこしの でっぱり
      for (const [i, w] of [[2, 0.5], [4.5, 0.8], [7, 0.85], [10, 0.8]]) stroke(ctx, [M.Sf(i, -w, false), M.Sf(i + 0.3, 0, false), M.Sf(i, w, false)], 'rgba(30,26,16,0.3)', 0.25);
      for (const run of runs(M, () => 0, 2, 10)) stroke(ctx, run, 'rgba(30,26,16,0.28)', 0.25);
      stroke(ctx, [3, 4.5, 6, 7.5].map((i) => M.Sf(i, sg * (PI / 2 - 0.62), false)), 'rgba(40,34,22,0.45)', 0.6);
      stroke(ctx, [3.2, 4.6, 6.2].map((i) => M.Sf(i, sg * (PI / 2 - 0.72), false)), 'rgba(220,214,196,0.3)', 0.4);
    });
    ctx.restore();
    // 上の あごの 口の ふち（くちびる）
    stroke(ctx, mouth, '#262218', 0.55);
    // 目（まるい ひとみ・こい こうさい。おだやか）・はなの あな
    const [ex, ey] = headAt(M, 5.4, PI / 2 - 0.36);
    mEye(ctx, ex, ey, 1.55, { iris: '#3a3024', pupil: 'round', pr: 0.55, ring: 'rgba(20,16,10,0.9)' });
    const [nx, ny] = headAt(M, 0.8, PI / 2 - 0.42);
    oval(ctx, nx, ny, 0.45, 0.35, '#1a160e', null);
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
  beardedDragon: [[-78, 16], [-30, 6], [-40, 20], [-24, -2]],
  blueTongueSkink: [[-101.5, 8], [-30, -3], [-56, 13], [-82, -4]],
  greenBasilisk: [[-70, -48], [-48, -20], [-56, -14], [-9, 24]],
  thornyDevil: [[-30, -14], [-69.4, -14], [-79.4, -15.6], [-40, -2]],
  gilaMonster: [[-20, -1], [-36, 6], [-84, 2], [56, 14]],
  marineIguana: [[-34, 6], [-93, -5], [30, 14], [-73.6, 26]],
  fourLinedSnake: [[-20, -8], [-82, 2], [44, 4]],
  greenAnaconda: [[0, -10], [60, 14], [-80, 6], [-88, 0]],
  emeraldTreeBoa: [[4, 12], [-4, 2], [-40, 0], [-6, -10]],
  blackMamba: [[-86, -9], [10, 6], [-90, -14], [40, -6]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
