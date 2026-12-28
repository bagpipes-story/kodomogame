// catalog/herp11.js — はちゅうるい・りょうせいるいの ずかん画（v0.51.0 で 足した ぶんの 2つめ。トカゲ 1種・ヘビ 4種）。
// 絵の きまりは herp.js の はじめを 読む。ヘビの つつの 部品と トカゲの 足の 部品は herp8.js から うつした。
//
// なにを もとに したか（どの 種類も、写真とは くらべられなかった。図鑑・動物園・大学の 解説の 文と 下調べの 数字だけで 形と 色を きめた。
// 写真と くらべられる ときが きたら、とくに アルマジロトカゲの しっぽの とげと、タマゴヘビの のびた かわを 見なおす）
// - アルマジロトカゲ: モロクトカゲ（herp6.js）の ぬりかたを もとに、よろいの うろこを 列ごとに かさねる 部品を 新しく 作った。
//   まるく なる ところ（1まいめ）は 影絵から 作りなおした: よこ顔の あたまを わの 左上に おき、うわあごと 下あごで しっぽを はさむ。
//   せなかは わの 外、うすい 黄色の おなかは 内がわ。わの 中は あけて おき、こちらがわの あし 2本は からだに おしつけて たたむ。
//   うろこは 小さめの 四角を わの 列に ならべ、うねの 両がわの あかるさを かえる（大きな 葉の ような うろこだと センザンコウに、1色の 板だと タイヤに 見えた）
// - ボールパイソン: ビルマニシキヘビ（herp3.js）の つつ。長さ ÷ 太さ は 15くらい（ふとめ）、くびは からだの 4ぶんの1、あたまは 小さい 洋なし形。
//   じめんに ひくく ねた 平たい とぐろ。左へ ほそい くびと 小さな あたま、右の 外がわに みじかい しっぽの 先
//   （わを 上に つむと、こぶの ある むすびめや ぬれた タオルに 見えた）。
//   2まいめは 玉の はばの 5分の1くらいの からだが むきを かえて かさなる 玉。帯の あいだに あたま、手前の 帯の 下から みじかい しっぽが 出る
// - コーンスネーク: ジムグリ（herp8.js）の つや。長さ ÷ 太さ は 30くらい（ほっそり）。いちまつの おなかを 見せる ために、
//   まえの 4分の1を 丸太の 先から ななめ上へ のばした（くびを まっすぐ 立てると コブラに 見えた）。からだは 丸太の 上か じめんに かならず のり、
//   まん中が 1か所だけ 手前の じめんへ おりる（丸太と からだの かげは ひとつづき）。丸太は からだより すこし ふといだけに して、影絵でも まがりが 見える ように する
// - トビヘビ: 飛んで いる ときの S の 形。からだを ひらたく ひろげるので、ふだんの 長さ ÷ 太さ（30くらい）より ふとく 21くらいに なる。ふとさは くびから 少しずつ かわる（きゅうに ふとく すると、ふくれた からだに 見えた）。
//   くびと しっぽは ひろがらないので ほそい まま。まるい つつの かげは つけず、よこへ のびる ところの こちらがわの ふちにだけ うすい きみどりの おなかを 帯で 見せる。
//   とびだした えだには 葉を 数まい つける（はだかの えだは シカの つのに 見え、木から とんだ ことが わからなかった）
// - タマゴヘビ: シロマダラ（herp8.js）の うろこ。長さ ÷ 太さ は 30くらい。たまごは あたまの はばの 3倍くらいで、半分だけ 口の 外に ある（外の ほうは すこし とがる。まるいと ボールに 見えた）。
//   かわは かくれた 半分の まるみに そって はり、すぐ うしろで ほそい くびに なる
// 4種の ヘビは 影絵だけで 見わけられる ように、とぐろ・丸太に のる・大きな S・たまごを くわえた ひとつの まがり、と 姿を ぜんぶ かえた。
import {
  PI, ell, shape, stroke, trace, disc, oval, within, vgrad, hgrad, rgrad, seeded,
  volume, mEye, blob, chain, resample, snake,
} from '../draw.js';
import { groundShadow, claw } from './dino.js';
// ---------- トカゲの 部品（herp8.js から うつした もの。あちらでは その ファイルだけの 部品なので ここに 同じ ものを おく） ----------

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

// blob の りんかく。blob は 輪の はじめと おわりの 点を かならず のこすので、その 2点が とても ちかいと なめらかな 線が そこで
// 小さく ねじれて、りんかくに 小さな こぶが 出る（ニホントカゲの あたまの 上 など）。ちかすぎる おわりの 点を ぬいて おく
function bodyLine(parts, opt) {
  const o = blob(parts, opt);
  const n = o.length;
  if (n > 8 && Math.hypot(o[n - 1][0] - o[0][0], o[n - 1][1] - o[0][1]) < 1.2) return o.slice(0, n - 1);
  return o;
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

// おなじ 形は 1回だけ 作って おぼえて おく
const spikeStore = new Map();
function spikeMemo(key, make) {
  if (!spikeStore.has(key)) spikeStore.set(key, make());
  return spikeStore.get(key);
}

// ---------- ヘビの 部品（herp8.js から うつした もの。もとは herp3.js。あちらでは ファイルの 中だけの 部品なので、そのまま ここに うつした） ----------
// 立体の つつ（snakeBody）: あたまから しっぽまで だえんの 輪切りを ならべ、ななめ上から 見た 形に うつす。drawBody で ぬり、
// parts の 区間は べつの 紙に 描いて 上に かさねる（からだが 自分の 前を とおる ところ）。もようは つつの 表面の 場所で 決める。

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

// 同じ 色の りんかくを 1回で 引く（うろこを 1まいずつ ふちどると、1まいの 絵で 何百回にも なって おそかった）
function edgeAll(ctx, polys, color, width) {
  if (!polys.length) return;
  ctx.beginPath();
  for (const p of polys) trace(ctx, p, true);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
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

// からだを ぬる。parts なしなら からだ ぜんたいを 1つの りんかくで ぬる。parts = 区間 [a, b] の ならび なら、その 区間だけを
// おくから じゅんに かさねて ぬる（とぐろで からだが かさなる ところ）。区間の はしは、かさならない ところか 上の 区間の 下に 置く。
// paint(c, a, b) = 区間 a〜b の もよう（c に 描く。りんかくの 中だけに 出る。どの 区間でも 同じ 場所に 同じ もようが 出る ように、
// もようの 形は 区間に よらず 決めて おく）。belly = おなかの 色（見える ところだけ）。
// net = せなかの うろこの あみめ、keel = うろこの すじ（つやの ない うろこ）、gloss = せなかの つや（つるつるの うろこ）。
// over(c, a, b) = うろこの あみめの あとに 描く もよう（herp6.js で 足した。エメラルドツリーボアの 白い もようの 上に あみめが のると、
// 白が はいいろの ガーゼの ように 見えたので、白い もようは あみめの 上に 描く。まるみの かげは その 上に かかる）
function drawBody(ctx, M, {
  parts = null, base, edge, edgeW = 0.6, belly = null, bellyW = 0.95, scute = 'rgba(80,70,50,0.45)',
  paint = null, net = 'rgba(30,24,14,0.3)', netW = 0.3, netPitch = 0.34, keel = null, gloss = 0.2, dark = 0.3, headEnd = 0, over = null,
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
        c.strokeStyle = net;
        c.lineWidth = netW;
        c.lineJoin = 'bevel';
        c.lineCap = 'butt';
        c.beginPath();
        // らせんは つつを ぐるぐる まわり つづける（見えない がわは seen で とばす）ので、1周ぶんの 本数で 足りる
        const nl = Math.round(TAU / netPitch);
        const pitch = TAU / nl;
        const i0 = Math.max(a, headEnd);
        for (const sgn of [1, -1]) {
          for (let k = 0; k < nl; k++) {
            // 1本の 長い 道すじに まとめると ぬる 手間が ふくらむ（ボールパイソンの 時間の 半分が ここだった）ので、少しずつ 引く
            if (k % 6 === 0) {
              c.stroke();
              c.beginPath();
            }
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
    // ふち（切った はしには 線を ひかない）
    const up = M.upper.slice(a, b + 1);
    const lo = M.lower.slice(a, b + 1);
    stroke(c, a === 0 ? [...M.nose.slice().reverse(), ...up] : up, edge, edgeW);
    stroke(c, a === 0 ? [M.nose[M.nose.length - 1], ...lo] : lo, edge, edgeW);
    if (b === N - 1) stroke(c, [M.upper[N - 1], ...M.tip, M.lower[N - 1]], edge, edgeW);
  };
  if (!parts) {
    renderPiece(ctx, 0, N - 1);
    return;
  }
  for (const [a, b] of parts) {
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
    const w = (M.W[i] * grow + 0.5) * Math.sqrt(Math.max(0, 1 - (M.lift[i] / maxLift) ** 2)); // うきはじめる ところで すぼめる（切り口が かどに 見えた）
    L.push(M.proj([M.C[i][0] + dx + (g[0] / gl) * w, 0, M.C[i][2] + dz + (g[2] / gl) * w]));
    R.push(M.proj([M.C[i][0] + dx - (g[0] / gl) * w, 0, M.C[i][2] + dz - (g[2] / gl) * w]));
  }
  flush();
  fillAll(ctx, polys, `rgba(70,58,44,${alpha})`);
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

// あたまの 形を 1点ずつ 決めて 描く ときの 場所（はなさき [x, y] から うしろへ u、下へ v。deg = かたむき、k = 大きさ）。
// つつの 輪切りだけで あたまを 作ると、目が 下の りんかくに くっつき、下あごの ない「くちばし」や「ぼうし」に 見えた ため、
// コーンスネーク・トビヘビと 玉の ボールパイソンの あたまは、口の 線と 下あごの ある よこ顔を 手で 決めた
const headFrame = (x, y, deg, k = 1) => {
  const c = Math.cos((deg * PI) / 180) * k;
  const q = Math.sin((deg * PI) / 180) * k;
  return (pts) => pts.map(([u, v, ...r]) => [x + u * c - v * q, y + u * q + v * c, ...r]);
};

// ========== ここから 種類ごとの 絵 ==========

// 色を まぜる（0 = こい かげ、1 = あかるい）。うろこ 1まいごとに 光の あたりかたで 色を きめる
function goldTone(t) {
  const st = [[80, 54, 26], [136, 98, 48], [188, 146, 76], [222, 190, 124], [243, 225, 176]];
  const x = Math.max(0, Math.min(0.999, t)) * (st.length - 1);
  const i = Math.floor(x);
  const c = [0, 1, 2].map((q) => Math.round(st[i][q] + (st[i + 1][q] - st[i][q]) * (x - i)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// よろいの からだ（くび → しっぽの 先）: 芯の 点と 太さから、はだの 場所 at(s, ph) を 作る。
// s = 芯に そった 長さ、ph = まわりの 角度（-PI/2〜PI/2 が 見えて いる 半分。＋ は 芯の すすむ むきの 右がわ）
function armorTube(path, wTab, n = 120) {
  const c = resample(path, n);
  let total = 0;
  for (let i = 1; i < n; i++) total += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
  const wf = curve(wTab);
  const frame = (s) => {
    const x = Math.max(0, Math.min(n - 1.001, (s / total) * (n - 1)));
    const i = Math.floor(x);
    const f = x - i;
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 2)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { p: [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w: Math.max(0.3, wf(s / total) / 2) };
  };
  const at = (s, ph) => {
    const { p, t, w } = frame(s);
    const v = Math.sin(ph) * w;
    return [p[0] - t[1] * v, p[1] + t[0] * v];
  };
  const up = [];
  const dn = [];
  for (let i = 0; i < n; i++) {
    const s = (total * i) / (n - 1);
    up.push(at(s, -PI / 2));
    dn.push(at(s, PI / 2));
  }
  const end = frame(total);
  const outline = [...up, [end.p[0] + end.t[0] * 1.5, end.p[1] + end.t[1] * 1.5, 1], ...dn.slice().reverse()];
  return { total, frame, at, outline };
}

// よろいの うろこの 列: よこに ならぶ 四角い うろこが、あたまから しっぽへ かさなる。うしろの ふちは みじかく とがる。
// rows = [[s, 長さ, 見える まい数, とげの 長さ], …]。しっぽの ほうから さきに 描く（前の うろこの とげが つぎの 列に かぶさる）。
// 1まいごとに 大きさ・色を すこしずつ かえる（おなじ 四角を 格子に ならべると かごや あみに 見える）。
// まんなかの うね（キール）は うろこの 中で はじまり、ふちの 手前で ほそく きえる。3まいに 1まいと かげの がわには つけない
// （ぜんぶに ふちまで とどく 線を つけると、ならべた マッチぼうや わらに 見えた）
function armorRows(ctx, A, rows, seed, edge = 'rgba(58,36,12,0.75)') {
  const rnd = seeded(seed);
  for (let r = rows.length - 1; r >= 0; r--) {
    const [s, len, k, sp] = rows[r];
    const { t, w } = A.frame(s);
    const span = PI * 0.94;
    const off = ((r % 2 ? 0.25 : -0.25) + (rnd() - 0.5) * 0.12) * (span / k);
    const row = [];
    const keels = [];
    const tones = new Map(); // 1列の 中で 色の ちかい うろこは まとめて ぬる（はやく する ため）
    for (let j = 0; j < k; j++) {
      const a0 = -span / 2 + (span * j) / k + off;
      const a1 = a0 + span / k;
      const m = (a0 + a1) / 2;
      const d = (a1 - a0) * 0.06;
      const e = len * (1.02 + rnd() * 0.12);
      const pt = sp * (0.9 + rnd() * 0.5);
      // うろこの まるみ: まわりの 角度の むきと 光（左上）から あかるさを きめる
      const nx = -t[1] * Math.sin(m);
      const ny = t[0] * Math.sin(m);
      const lit = 0.52 - (nx * 0.45 + ny * 0.89) * 0.3 + (rnd() - 0.5) * 0.16 - 0.1 * Math.abs(Math.sin(m));
      const P = [
        A.at(s, a0 + d * 2), A.at(s - len * 0.06, m), A.at(s, a1 - d * 2),
        A.at(s + e * 0.92, a1 - d * 0.6), A.at(s + e * 1.01, m + (a1 - a0) * 0.17), [...A.at(s + e + pt, m + (rnd() - 0.5) * 0.08), 1], A.at(s + e * 1.01, m - (a1 - a0) * 0.17), A.at(s + e * 0.92, a0 + d * 0.6),
      ];
      const tone = goldTone(Math.round(lit * 16) / 16);
      if (!tones.has(tone)) tones.set(tone, []);
      tones.get(tone).push(P);
      row.push(P);
      const has = rnd();
      const kl = 0.42 + rnd() * 0.3;
      if (has < 0.34 || lit < 0.36) continue;
      const kh = (a1 - a0) * (0.08 + rnd() * 0.05);
      const s0 = s + e * (0.2 + rnd() * 0.1);
      const s1 = s + e * (0.22 + kl);
      keels.push([A.at(s0, m - kh * 0.4), A.at((s0 + s1) / 2, m - kh), [...A.at(s1, m), 1], A.at((s0 + s1) / 2, m + kh), A.at(s0, m + kh * 0.4)]);
    }
    for (const [tone, list] of tones) fillAll(ctx, list, tone);
    edgeAll(ctx, row, edge, 0.35);
    fillAll(ctx, keels, 'rgba(255,240,196,0.36)');
  }
}

// しっぽの とげの わ: 1だんごとに、うしろむきの とがった とげが ぐるりと ならび、つぎの だんに かぶさる。
// 見えて いる 面にも とげを 立てる（りんかくにだけ とげを 出すと、のこぎりの 刃に 見え、しっぽの 上は せなかと 同じ 板に なった）。
// rings = [[s, だんの 長さ, 見える 本数, 外へ 出る 高さ], …]
function tailWhorls(ctx, A, rings, seed, edge = '#4a2f12') {
  const rnd = seeded(seed);
  const spineAt = (s, m, o) => {
    const { p, t, w } = A.frame(Math.min(A.total, s));
    const v = Math.sin(m) * (w + o);
    const over = Math.max(0, s - A.total);
    return [p[0] - t[1] * v + t[0] * over, p[1] + t[0] * v + t[1] * over];
  };
  for (let r = rings.length - 1; r >= 0; r--) {
    const [s, len, k, o] = rings[r];
    const { t } = A.frame(s);
    // だんと だんの あいだの くらい みぞ
    const g = [[], []];
    for (let j = -3; j <= 3; j++) {
      const bow = Math.cos(j * 0.46) * 0.8;
      g[0].push(A.at(s + len * 0.82 + bow, (j / 3) * PI * 0.49));
      g[1].unshift(A.at(s + len * 1.22 + bow, (j / 3) * PI * 0.49));
    }
    shape(ctx, [...g[0], ...g[1]], 'rgba(84,54,22,0.5)', null);
    // 外がわの とげから さきに 描き、まんなかの とげを 上に
    const ms = [];
    for (let j = 0; j < k; j++) ms.push(((j + 0.5 + (r % 2 ? 0.18 : -0.18)) / k - 0.5) * PI * 1.04 + (rnd() - 0.5) * 0.08);
    ms.sort((x, y) => Math.abs(y) - Math.abs(x));
    const h = (PI / k) * 0.56;
    for (const m0 of ms) {
      const m = Math.max(-1.5, Math.min(1.5, m0));
      const ny = t[0] * Math.sin(m);
      const nx = -t[1] * Math.sin(m);
      const lit = 0.55 - (nx * 0.45 + ny * 0.89) * 0.26 + (rnd() - 0.5) * 0.12;
      const L = len * (1.16 + rnd() * 0.22);
      const lo = Math.max(-1.57, m - h);
      const hi = Math.min(1.57, m + h);
      const tip = [...spineAt(s + L, m, o * Math.abs(Math.sin(m)) * (0.8 + rnd() * 0.4)), 1];
      const B0 = A.at(s, lo);
      const B1 = A.at(s, hi);
      const C0 = A.at(s + len * 0.5, lo);
      const C1 = A.at(s + len * 0.5, hi);
      const Mb = A.at(s + len * 0.1, m);
      // つぎの だんに おちる かげ
      if (Math.abs(m) < 0.4) shape(ctx, [C0, [tip[0] + 0.5, tip[1] + 1.1, 1], C1], 'rgba(50,30,8,0.4)', null);
      shape(ctx, [B0, A.at(s - len * 0.08, m), B1, C1, tip, C0], goldTone(lit), edge, 0.48);
      if (Math.abs(m) > 1.05) continue;
      // うねを さかいに、光の あたる 面と かげの 面（とがった 先から はみださない ように、まっすぐの 線で かこむ）
      const upFirst = C0[1] - C1[1] + (C0[0] - C1[0]) * 0.5 < 0;
      const flat = (list) => list.map(([x, y]) => [x, y, 1]);
      const inn = (c) => [Mb[0] + (c[0] - Mb[0]) * 0.86, Mb[1] + (c[1] - Mb[1]) * 0.86];
      const tp = [Mb[0] + (tip[0] - Mb[0]) * 0.93, Mb[1] + (tip[1] - Mb[1]) * 0.93];
      shape(ctx, flat([Mb, tp, inn(upFirst ? C0 : C1), inn(upFirst ? B0 : B1)]), goldTone(lit + 0.17), null);
      shape(ctx, flat([Mb, tp, inn(upFirst ? C1 : C0)]), goldTone(lit - 0.13), null);
    }
  }
}

// からだの うろこの 列（rows）と しっぽの とげの わ（rings）の わりふり。tail = しっぽの はじまり（ぜんたいの 長さの わりあい）
function armorPlan(A, seed, tail, { len, k, first, sp, out, ring, pins, h }) {
  const r = seeded(seed);
  const rows = [];
  const rings = [];
  let s = 1.5;
  while (s < A.total * tail) {
    const l = len[0] + r() * len[1];
    rows.push([s, l, s < A.total * 0.07 ? first : k, sp, out]);
    s += l;
  }
  while (s < A.total - 2) {
    const q = (s - A.total * tail) / (A.total * (1 - tail));
    const l = ring[0] + (ring[1] - ring[0]) * q;
    rings.push([s, l, q < 0.6 ? pins[0] : pins[1], h[0] + (h[1] - h[0]) * q]);
    s += l;
  }
  return { rows, rings };
}

// りんかくから 出る みじかい とげ（列ごとに 両がわ。うしろへ たおれる）。からだより 先に 描いて つけねを からだの 下に かくす
function sideSpines(ctx, A, rows, seed, { sides = [1, -1], lenF = 1, edge = '#4a2f12' } = {}) {
  const rnd = seeded(seed);
  for (const [s, len, , sp, out = sp] of rows) {
    const { t, w } = A.frame(s + len * 0.8);
    for (const sd of sides) {
      const o = out * lenF * (0.8 + rnd() * 0.4);
      if (o < 0.3) continue;
      const nx = -t[1] * sd;
      const ny = t[0] * sd;
      const [bx, by] = A.at(s + len * 0.8, (sd * PI) / 2);
      const b = Math.min(len * 0.42, 1.2 + o * 0.35);
      const tip = [bx + nx * o + t[0] * o * 1.25, by + ny * o + t[1] * o * 1.25, 1];
      const P = [[bx - t[0] * b - nx * w * 0.2, by - t[1] * b - ny * w * 0.2], tip, [bx + t[0] * b - nx * w * 0.2, by + t[1] * b - ny * w * 0.2]];
      shape(ctx, P, goldTone(0.62 - ny * 0.2), edge, 0.45);
    }
  }
}

// 小さな うろこの 道すじを まっすぐな 線で まとめて 作る（あしの うろこは とても 小さいので、曲線に しなくても 見た目は 同じで はやい）
function straight(ctx, polys) {
  ctx.beginPath();
  for (const p of polys) {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
  }
}

// あし: J = つけね・ひじ（ひざ）・手くび（足くび）・手のひら（足の ひら）の 関節 [x, y, 半径]。ぜんぶ 1つの りんかくで つなぎ、
// ゆびは ひらたい 足の ひらから 前へ 出す（すねの まるい はしを 足の 上に のせると、切りかぶで 立って いる ように 見えた）。
// on = からだの りんかく（こちらがわの あし）。かた・ももの 上の はしは からだの うろこを そのまま 見せ、あしの うろこは 1まいずつ からだの 上から
// はじめる（あしの 丸い はしを ぬって ふちどると、だえんの 板を はった ように 見えた）。色も つけねほど わきばらに ちかづけ、
// こい りんかくは からだの 外へ 出た ところ（むね・ももの うしろ）で とぎれずに つなぐ。からだの 中では うすい しわの 線だけ
function armorLeg(ctx, J, toes, seed, edge, dark = 0, on = null) {
  const [hx, hy, hr] = J[J.length - 1];
  const [ax, ay, ar] = J[0];
  const [wx, wy] = J[J.length - 2];
  // からだの 中か 外か（こちらがわの あしの とげと こい りんかくは、からだの 外へ 出た ところだけ）
  const inOn = on ? ([x, y]) => {
    let hit = false;
    for (let i = 0, j = on.length - 1; i < on.length; j = i++) {
      const [xi, yi] = on[i];
      const [xj, yj] = on[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  } : null;
  const { body, tips } = spikeMemo(`leg${seed}`, () => {
    const o = bodyLine(chain(J, 2), { k: 2.2, step: 0.45 });
    const r = spiky(o, (x, y) => Math.hypot(x - wx, y - wy) > 4.4 && Math.hypot(x - hx, y - hy) > hr + 2 && Math.hypot(x - ax, y - ay) > ar * 1.35 && !(on && inOn([x, y])), { gap: 3.4, h: 1.5, tilt: [0.5, 0.1], base: 0.42, seed });
    return { body: r.pts, tips: r.tips };
  });
  const al = Math.hypot(J[1][0] - ax, J[1][1] - ay);
  const free = (p) => ((p[0] - ax) * (J[1][0] - ax) + (p[1] - ay) * (J[1][1] - ay)) / al > ar * 0.1;
  const i0 = body.findIndex((p, i) => free(p) && !free(body[(i + body.length - 1) % body.length]));
  const turn = body.map((_, i) => body[(Math.max(0, i0) + i) % body.length]);
  const cut = turn.findIndex((p) => !free(p));
  const [bx, by] = [(J[1][0] - ax) / al, (J[1][1] - ay) / al];
  const along = ([x, y]) => (x - ax) * bx + (y - ay) * by; // つけねから ひじ（ひざ）への 道のり
  if (!on) shape(ctx, body, goldTone(0.46 - dark), null);
  else {
    // 下ぬりは からだの 外へ 出る ところから（つけねは からだの うろこが 見える まま）
    const u0 = ar * 0.7;
    const far = ([a, b]) => [ax + bx * a - by * b, ay + by * a + bx * b, 1];
    within(ctx, body, () => {
      shape(ctx, [far([u0, -ar * 1.2]), far([al + ar, -ar * 1.2]), far([al + ar, ar * 1.2]), far([u0, ar * 1.2])], goldTone(0.42 - dark), null);
      shape(ctx, body.filter((p) => !inOn(p)), goldTone(0.42 - dark), null);
    });
  }
  within(ctx, body, () => {
    const rnd = seeded(seed + 3);
    for (let k = 0; k < J.length - 1; k++) {
      const [x0, y0, r0] = J[k];
      const [x1, y1, r1] = J[k + 1];
      const l = Math.hypot(x1 - x0, y1 - y0);
      const [tx, ty] = [(x1 - x0) / l, (y1 - y0) / l];
      const st = k > 1 ? 1.9 : 2.8;
      const scales = [];
      const roots = [];
      const tones = new Map(); // 色の ちかい うろこは まとめて ぬる（1まいずつ ぬると、あし 4本で おそかった）
      for (let u = k ? 0 : on ? -r0 * 0.35 : -r0 * 1.5, row = 0; u < l; u += st, row++) {
        const r = r0 + ((r1 - r0) * Math.max(0, u)) / l;
        for (let v = row % 2 ? -1.25 : -1; v <= 1.3; v += 0.5) {
          const x = x0 + tx * u - ty * v * r;
          const y = y0 + ty * u + tx * v * r;
          const lit = 0.54 - dark - (-ty * v * 0.45 + tx * v * 0.89) * 0.22 + (rnd() - 0.5) * 0.12 - (on && !k ? 0.15 * (1 - Math.max(0, u) / l) : 0);
          const q = st * 1.35;
          const root = on && !k && row < 2; // からだの うろこの 上から はじまる 列は、前の ふちも まるくして ぐるりと ふちどる
          const p = [...(root ? [[x + ty * r * 0.12 - tx * q * 0.34, y - tx * r * 0.12 - ty * q * 0.34], [x - ty * r * 0.12 - tx * q * 0.34, y + tx * r * 0.12 - ty * q * 0.34]] : []), [x - ty * r * 0.26, y + tx * r * 0.26], [x - ty * r * 0.2 + tx * q * 0.7, y + tx * r * 0.2 + ty * q * 0.7], [x + tx * q, y + ty * q, 1], [x + ty * r * 0.2 + tx * q * 0.7, y - tx * r * 0.2 + ty * q * 0.7], [x + ty * r * 0.26, y - tx * r * 0.26]];
          const tone = goldTone(Math.round(lit * 16) / 16);
          if (root) {
            roots.push([p, tone]);
            continue;
          }
          if (!tones.has(tone)) tones.set(tone, []);
          tones.get(tone).push(p);
          scales.push(p);
        }
      }
      for (const [tone, list] of tones) {
        straight(ctx, list);
        ctx.fillStyle = tone;
        ctx.fill();
      }
      // ふちは うしろの とがった がわだけ 引く（前の ふちは つぎの うろこの 下。1まいずつ ぐるりと 引くと、あしだけで 6ミリ秒 かかった）
      ctx.beginPath();
      for (const p of scales) {
        ctx.moveTo(p[1][0], p[1][1]);
        ctx.lineTo(p[2][0], p[2][1]);
        ctx.lineTo(p[3][0], p[3][1]);
      }
      ctx.strokeStyle = 'rgba(58,36,12,0.6)';
      ctx.lineWidth = 0.34;
      ctx.lineJoin = 'bevel';
      ctx.lineCap = 'butt';
      ctx.stroke();
      // つけねの 列は うしろの 列から 1まいずつ（前の 列が 上に かさなる）
      for (const [p, tone] of roots.reverse()) shape(ctx, p, tone, '#7a5628', 0.34);
    }
    paleTips(ctx, tips, goldTone(0.9), 0.5);
    // うしろ（かげの がわ）を すこし くらく
    stroke(ctx, turn.slice(0, Math.max(3, cut)).map(([x, y]) => [x + 0.6, y + 0.2]), 'rgba(60,36,10,0.16)', 2.4, false);
  });
  // ゆびは 足の ひらの 中から はじめる（足の ひらと ひとつづきに 見える。つめの 手前だけ ほそい 線）
  foot(ctx, [hx + (wx - hx) * 0.15, hy + (wy - hy) * 0.15], toes, 1.6, goldTone(0.58 - dark), edge, { nail: 1.6, nailFill: '#3a2612', bend: 0.08 });
  disc(ctx, hx + (wx - hx) * 0.3, hy + (wy - hy) * 0.3, hr * 0.8, goldTone(0.56 - dark));
  // からだより 先に 描く あしは つけねが からだの 下に かくれるので、ぐるりと 線を 引く
  if (!on) {
    stroke(ctx, [...turn, turn[0]].map(([x, y]) => [x, y, 1]), edge, 0.55, false);
    return;
  }
  let run = [];
  let out = null;
  const flush = () => {
    if (run.length > 1) stroke(ctx, run, out ? edge : 'rgba(74,47,18,0.55)', out ? 0.55 : 0.4, false);
    run = run.slice(-1);
  };
  for (const p of [...turn, turn[0]]) {
    const o = !inOn(p);
    if (o !== out) flush();
    out = o;
    if (!o && along(p) < ar * 0.25) run = []; // かた・ももの 上の はしには 線を ひかない
    else run.push(p);
  }
  flush();
}

// ---------- アルマジロトカゲ: まるく なる ところ ----------
// さきに 影絵だけで「しっぽを くわえた トカゲの わ」と わかる まで りんかくを きめ、その あとに うろこと 光を 足した。
// 芯は くび（左上）→ せなか（手前・下）→ こし（右）→ しっぽ（おく・上）を とおり、あたまの 正面から 口へ 入る。
// せなかは いつも わの 外がわ、おなかは 内がわ。わの 中には なにも おかない（まえは あしを 中へ 出して、ちぎれた あしに 見えた）
const RING_DIR = (-29 * PI) / 180; // はなさきの むき（右上）。よこ顔が まっすぐに 近いほど、小さい 絵でも かおと わかる
const RING_NECK = [-46, -11.4];
// あたまの 場所: x = はなさきの ほうへ、y = のどの ほうへ
const ringP = (x, y, k) => {
  const c = Math.cos(RING_DIR);
  const s = Math.sin(RING_DIR);
  const p = [RING_NECK[0] + x * c - y * s, RING_NECK[1] + x * s + y * c];
  return k ? [...p, 1] : p;
};
const flat = (list) => list.map(([x, y]) => ringP(x, y));
const RING = {
  // さいごの 7点は あたまから みた 場所: 口の 正面から 入り、口の よこから 先が 少しだけ 下へ 出る
  path: [
    [-44.4, -11.4], [-47.8, -5], [-49, 3.4], [-46.6, 13], [-39.4, 21.8], [-27.6, 28], [-12, 31], [5, 31], [21.6, 27.6], [35, 20], [44, 8.8], [47.2, -4], [44.4, -16.4], [36.4, -26],
    [25, -32.4], [12, -35.6], [1, -34.4], ringP(43, 4), ringP(35, 5.2), ringP(27, 5), ringP(20.6, 6.6), ringP(16.8, 10.4), ringP(15, 15), ringP(14.4, 20.4),
  ],
  // どうは こしで きゅうに 細く なり、しっぽは どうの はんぶんより 細い ところから 先へ 少しずつ 細く する（同じ 太さだと 1本の つつに 見えた）
  wTab: [[0, 17], [0.05, 21], [0.1, 26.6], [0.17, 33.6], [0.25, 37], [0.33, 35], [0.39, 27], [0.44, 18.6], [0.5, 14], [0.6, 11.4], [0.72, 9.2], [0.82, 7.6], [0.9, 6.2], [0.95, 4.8], [1, 2]],
};

// 光は 左上の 手前から。t = 芯の むき、ph = まわりの 角度、p = 場所。右下の ほうほど かげに なる（どこも 同じ あかるさだと、板を まげた わに 見えた）
const ringLit = (t, ph, [x, y]) => {
  const s = Math.sin(ph);
  return 0.32 + 0.44 * (t[1] * s * 0.36 - t[0] * s * 0.62 + Math.cos(ph) * 0.7) - x * 0.0011 - y * 0.0017;
};

// 太さの かわる つつ。at(s, ph, h) = 長さ s・まわりの 角度 ph・はだからの 高さ h の 点。
// 芯を すこし ならして から 使う（点の 間かくが ふぞろいだと、わの 内がわの ふちが なみうった）
function ringTube(path, wTab, n) {
  let c = resample(path, n);
  for (let k = 0; k < 4; k++) c = c.map((p, i) => (i && i < n - 1 ? [(c[i - 1][0] + p[0] * 2 + c[i + 1][0]) / 4, (c[i - 1][1] + p[1] * 2 + c[i + 1][1]) / 4] : p));
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  const total = len[n - 1];
  const wf = curve(wTab);
  const frame = (s) => {
    let i = 0;
    while (i < n - 2 && len[i + 1] < s) i++;
    const f = (s - len[i]) / (len[i + 1] - len[i]);
    const a = c[Math.max(0, i - 2)];
    const b = c[Math.min(n - 1, i + 3)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { p: [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w: Math.max(0.3, wf(Math.max(0, Math.min(1, s / total))) / 2) };
  };
  const at = (s, ph, h = 0) => {
    const { p, t, w } = frame(s);
    const v = Math.sin(ph) * (w + h);
    return [p[0] - t[1] * v, p[1] + t[0] * v];
  };
  const side = (ph, s0 = 0, s1 = total) => {
    const out = [];
    const m = Math.max(3, Math.ceil((s1 - s0) / 3));
    for (let i = 0; i <= m; i++) out.push(at(s0 + ((s1 - s0) * i) / m, ph));
    return out;
  };
  return { total, frame, at, side, outline: [...side(-PI / 2), ...side(PI / 2).reverse()] };
}

// うろこ 1まい（lo〜hi の 角度）。四角い 板の まん中に つよい うね（キール）が とおり、うしろの はしで みじかい とげに なって うしろの 列に かぶさる。
// うねの 両がわを べつの あかるさに する（1まいを 1色で ぬると、タイルや センザンコウの うろこに 見えた）。
// nar = とげの つけねの はば（せなかは せまく して 四角い 板 ＋ 小さな とげ、しっぽは ひろく して 板ぜんたいを とげに する）。
// soft = わきばらから おなかへ うつる 小さな うろこ（とげが なく、うすい 色）
function keelScale(A, s, len, lo, hi, { sp, rise, bow, dark, nar, soft = 0, rnd }) {
  const { t } = A.frame(s + len * 0.5);
  const S = (u, ph) => s + u + bow * Math.cos(ph);
  const m = (lo + hi) / 2 + (rnd() - 0.5) * 0.04;
  const g = (hi - lo) * 0.012;
  const e = len * (0.95 + rnd() * 0.1);
  const pt = sp * (0.75 + rnd() * 0.5) * (1 - soft);
  const up = rise * (1 - soft);
  const rc = 1 - nar * 0.34;
  const f0 = A.at(S(0, lo), lo + g);
  const f1 = A.at(S(-len * 0.05, m), m, 0.2);
  const f2 = A.at(S(0, hi), hi - g);
  const r0 = A.at(S(e * rc, lo), lo + g, 0.15);
  const r2 = A.at(S(e * rc, hi), hi - g, 0.15);
  const q0 = A.at(S(e * 1.02, lo), m - (m - lo) * nar, up * 0.35);
  const q2 = A.at(S(e * 1.02, hi), m + (hi - m) * nar, up * 0.35);
  const tip = A.at(Math.min(A.total + 1, S(e + pt, m)), m, up);
  const tone = (rnd() - 0.5) * 0.12 - (rnd() < 0.14 ? 0.08 : 0) - dark + soft * 0.1;
  const k = 1 - soft * 0.6;
  const lit = (v) => ringLit(t, v, f1) + tone;
  const base = A.at(S(e * (0.4 + rnd() * 0.2), m), m, 0.3);
  return {
    c: [(f1[0] + tip[0]) / 2, (f1[1] + tip[1]) / 2], soft,
    poly: [f0, f1, f2, r2, q2, tip, q0, r0],
    faces: [[lit(m - 0.5 * k), [f0, f1, tip, q0, r0]], [lit(m + 0.5 * k), [f1, f2, r2, q2, tip]]],
    base: [f0, f1, f2, A.at(S(e * (0.26 + rnd() * 0.12), hi), hi - g), base, A.at(S(e * (0.26 + rnd() * 0.12), lo), lo + g)],
    keel: soft > 0.6 ? null : [A.at(S(e * 0.3, m), m, 0.4), A.at(S(e + pt * 0.4, m), m, up * 0.7)],
    // かわいて すりへった 先は 白っぽい（あしの 小さな うろこには つけない。見えない うえに おそい）
    worn: soft || rise < 0.5 ? null : [tip, [(tip[0] * 2 + q0[0]) / 3, (tip[1] * 2 + q0[1]) / 3], [(tip[0] * 3 + f1[0]) / 4, (tip[1] * 3 + f1[1]) / 4], [(tip[0] * 2 + q2[0]) / 3, (tip[1] * 2 + q2[1]) / 3]],
    hue: rnd(),
  };
}
// りんかくの 上の うろこ: ほかと 同じ 計算だと よこから 見て 針の ように 細く なるので、つけねの ひろい 三角の とげに する。
// sd = りんかくの がわ（1 = わの 外がわ、-1 = 内がわ）、out = 外へ 出る 高さ、back = うしろへ たおれる 長さ
function rimScale(A, s, len, [sd, ph0, out, back], { bow, dark, rnd }) {
  const { t } = A.frame(s + len * 0.5);
  const S = (u, ph) => s + u + bow * Math.cos(ph);
  const e = len * (0.96 + rnd() * 0.08);
  const o = out * (0.75 + rnd() * 0.5);
  const b0 = A.at(S(0, ph0), sd * ph0);
  const b1 = A.at(S(e * 0.12, 1.5), sd * 1.5, 0.3);
  const b2 = A.at(S(e * 0.62, 1.5), sd * 1.5, o * 0.42 + 0.3);
  const tip = A.at(Math.min(A.total + 1, S(e + back * (0.8 + rnd() * 0.4), 1.5)), sd * 1.5, o);
  const b3 = A.at(S(e * 0.98, ph0), sd * ph0);
  const mid = A.at(S(e * 0.2, 1.2), sd * 1.22, 0.2);
  const tone = (rnd() - 0.5) * 0.1 - dark;
  return {
    c: b0, soft: 0, rim: 1, poly: [b0, b1, b2, tip, b3],
    // 下の ふちは じめんからの てりかえしで すこし あかるい
    faces: [[ringLit(t, sd * 1.4, b0) + tone + 0.12, [b1, b2, tip, mid]], [ringLit(t, sd * 0.8, b0) + tone, [b0, mid, tip, b3]]],
    keel: [mid, [(mid[0] + tip[0] * 3) / 4, (mid[1] + tip[1] * 3) / 4]],
    hue: rnd(),
  };
}
// ならんだ うろこを 色ごとに まとめて おく（1まいずつ ぬると おそい）
// drop = かげの おちる むき（しっぽの ほう ＋ すこし 下）
function packScales(cells, drop) {
  const row = { cells, drop, plates: cells.filter((q) => !q.rim), rims: cells.filter((q) => q.rim), keels: cells.map((q) => q.keel).filter(Boolean), tones: new Map() };
  for (const q of cells) {
    for (const [tone, p] of q.faces) {
      const v = Math.round(Math.max(0.04, Math.min(0.98, tone)) * 12) / 12;
      if (!row.tones.has(v)) row.tones.set(v, []);
      row.tones.get(v).push(p);
    }
  }
  const pick = (f) => cells.filter(f).map((q) => q.poly);
  // 1色の 黄土色だと 木ぼりや しんちゅうに 見えたので、あかちゃ・はいちゃの うろこを まぜる
  row.tints = [['rgba(150,72,24,0.16)', pick((q) => q.hue < 0.24)], ['rgba(96,92,78,0.2)', pick((q) => q.hue > 0.78)], ['rgba(246,230,172,0.42)', pick((q) => q.soft)]].filter(([, l]) => l.length);
  row.base = row.plates.map((q) => q.base);
  row.worn = row.plates.map((q) => q.worn).filter(Boolean);
  return row;
}
function drawRow(ctx, row, edge, w, [dx, dy] = row.drop) {
  // すぐ うしろの 列に おとす かげ（うろこの あいだの こい ちゃいろ）
  const paint = (list, color) => {
    straight(ctx, list);
    ctx.fillStyle = color;
    ctx.fill();
  };
  paint(row.plates.map((q) => q.poly.map(([x, y]) => [x + dx, y + dy])), 'rgba(52,30,8,0.42)');
  for (const [q, list] of row.tones) paint(list, goldTone(q));
  for (const [color, list] of row.tints) paint(list, color);
  // うろこの つけねは こい ちゃいろ（ほんものは わらいろの うろこの あいだが くらい）
  paint(row.base, 'rgba(84,46,12,0.3)');
  if (row.worn.length) paint(row.worn, 'rgba(255,244,212,0.5)');
  // ふちは 前の はし（前の 列の 下に かくれる）を のぞいて 引く。角は まるめない（まるい 角は ぜんたいで 数ミリ秒 おそい）
  straight(ctx, row.rims.map((q) => q.poly));
  for (const { poly: p } of row.plates) {
    ctx.moveTo(p[2][0], p[2][1]);
    for (let i = 3; i < 9; i++) ctx.lineTo(p[i % 8][0], p[i % 8][1]);
  }
  ctx.strokeStyle = edge;
  ctx.lineWidth = w;
  ctx.lineJoin = 'bevel';
  ctx.lineCap = 'butt';
  ctx.stroke();
  ctx.beginPath();
  for (const [a, b] of row.keels) {
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.strokeStyle = 'rgba(255,241,200,0.32)';
  ctx.lineWidth = 0.42;
  ctx.stroke();
}

// 角度 a → b を k まいに 分ける（すこし ふぞろいに）
function cuts(a, b, k, rnd, j = 0.2) {
  const out = [a];
  for (let i = 1; i < k; i++) out.push(a + ((b - a) * (i + (rnd() - 0.5) * j)) / k);
  out.push(b);
  return out;
}

const RING_BELLY = -0.94; // おなかと わきばらの さかい（まわりの 角度）
const RING_TAIL = 0.43; // しっぽの はじまり
const ringPlan = () => spikeMemo('ringPlan', () => {
  const A = ringTube(RING.path, RING.wTab, 170);
  const rnd = seeded(5512);
  const fall = (u, k) => {
    const { t } = A.frame(u);
    return [t[0] * k + 0.25, t[1] * k + 0.5];
  };
  const body = [];
  const tail = [];
  let s = -1;
  while (s < A.total * RING_TAIL) {
    const q = s / (A.total * RING_TAIL);
    // うろこは くびで 小さく、どうの まん中で いちばん 大きい
    const len = 4.9 + Math.sin(q * PI) * 1.2 + rnd() * 0.5;
    const o = { sp: 1.5, rise: 1.2, bow: 1.4, dark: 0, nar: 0.4, rnd };
    const cells = [rimScale(A, s, len, [1, 0.98, q < 0.2 ? 1.5 : 2.1, 1.7], o)];
    const c = cuts(-0.52, 1.02, q < 0.12 ? 4 : 5, rnd);
    for (let j = 0; j < c.length - 1; j++) cells.push(keelScale(A, s, len, c[j], c[j + 1], o));
    // わきばら: おなかへ むかって だんだん 小さく・ひらたく・うすい 色に なる（せなかの 列を ぷつんと 切ると、よろいを 着せた 人形に 見えた）
    [[-0.74, -0.52, 0.45], [-0.94, -0.74, 0.85]].forEach(([lo, hi, soft]) => cells.push(keelScale(A, s, len, lo + (rnd() - 0.5) * 0.03, hi, { ...o, soft })));
    body.push(packScales(cells, fall(s + len, 0.8)));
    s += len;
  }
  // しっぽ: とげの わ。1だんごとに 長い とげが うしろむきに ならび、つぎの だんに かぶさる
  const s0 = s;
  while (s < A.total - 13) {
    const q = (s - s0) / (A.total - s0);
    const len = 7.4 - 4 * q;
    const h = 4 - 2.9 * q;
    const o = { sp: 3.5 - 1.9 * q, rise: 1.8 - q, bow: 1.2 - q * 0.8, dark: 0, nar: 0.84, rnd };
    // 口に はさまれた ところは とげが ねる（立てた ままだと、くちびるを つきぬけて 見えた）
    const cells = s > A.total - 23 ? [] : [rimScale(A, s, len, [-1, 0.94, h * 0.85, 2.6 - 1.4 * q], o), rimScale(A, s, len, [1, 0.94, h, 2.8 - 1.4 * q], o)];
    const c = cuts(-0.96, 0.96, q < 0.6 ? 3 : 2, rnd);
    for (let j = 0; j < c.length - 1; j++) cells.push(keelScale(A, s, len, c[j], c[j + 1], o));
    tail.push(packScales(cells, fall(s + len, 1.5 - q)));
    s += len;
  }
  // 先は とげの ない まるい とがり（さいごまで とげを つけると、ほつれた ふさに 見えた）
  const end = [];
  for (let k = 0; k < 5; k++) {
    const u = s + 1 + k * 2.3;
    end.push([A.at(u, -1.45), A.at(u + 1.3, -0.6), A.at(u + 0.3, 0), A.at(u + 1.3, 0.6), A.at(u, 1.45)].map(([x, y]) => [x, y, 1]));
  }
  return { A, body, tail, tip: [...A.side(-1.45, s - 1.5), A.at(A.total + 0.8, 0), ...A.side(1.45, s - 1.5).reverse()], end };
});

// 口の 中（しっぽより 先に 描く）
function ringMouth(ctx) {
  shape(ctx, flat([[9, 2], [18, 0], [31, 0], [29, 4], [28, 9.6], [18, 8.8], [10, 5]]), '#5a2c1e', null);
}
// 下あご。しっぽの 先に 1回、しっぽの 上に 前の はんぶんだけ もう1回 描く（しっぽが 上あごと 下あごの あいだに はさまって 見える ように）
const RING_JAW = flat([[9, 3.4], [14, 5.8], [20, 7.7], [25, 8.4], [28.6, 8.3], [31.4, 9.2], [31.8, 11.4], [27.6, 14.2], [18, 16], [8, 15.6], [-2, 12.4], [0, 4]]);
function ringJaw(ctx, edge) {
  shape(ctx, RING_JAW, '#dcc58a', null);
  within(ctx, RING_JAW, () => {
    const rnd = seeded(881);
    // のどは うすい 黄色に くろっぽい まだら（この しゅるいの しるし）
    for (let k = 0; k < 15; k++) oval(ctx, ...ringP(1 + k * 1.9 + rnd(), 12.4 + Math.sin(k * 0.24) * 1.2 + rnd() * 2.6), 0.6 + rnd() * 0.8, 0.4 + rnd() * 0.4, 'rgba(62,42,22,0.4)', null, 0, RING_DIR);
    // 下くちびるの うろこの 列
    const top = [[8, 3], [12.4, 5.2], [16.8, 6.8], [21.2, 7.9], [25.6, 8.2], [32.4, 8.4]];
    for (let k = 0; k < 5; k++) {
      const [x0, y0] = top[k];
      const [x1, y1] = top[k + 1];
      straight(ctx, [flat([[x0, y0 - 1], [x1, y1 - 1], [x1 - 0.4, y1 + 3.1], [x0 - 0.6, y0 + 3.5]])]);
      ctx.fillStyle = goldTone(0.72 + (rnd() - 0.5) * 0.1);
      ctx.fill();
      ctx.strokeStyle = 'rgba(66,42,14,0.6)';
      ctx.lineWidth = 0.35;
      ctx.stroke();
    }
    for (const w of [4.4, 2.2]) stroke(ctx, flat([[-2, 12.8], [8, 16], [18, 16.4], [27.6, 14.6], [32, 11.6]]), 'rgba(80,50,16,0.2)', w);
  });
  stroke(ctx, RING_JAW, edge, 0.55);
}
// あたま（うわあごから くびまで）。しっぽの あとに 描いて、うわくちびるで しっぽを おさえる。
// ひらたい くさび形で、ほおの うしろが くびより 大きく はり出す（上から 見て 三角の あたま）。
// すこし 上から 見えるので、あたまの 上の 板は まん中の 線の 両がわに 1れつずつ 見せる（1れつだけだと、たかい あたまに 見えた）。
// ほおは うねの ある うろこ、うしろの ふちは うしろむきの とげの 列
const RING_HEAD_LINE = [[0.6, -11], [3.4, -12.6], [8, -12.9], [13, -12.4], [16.8, -11.6], [20.6, -10.4], [25.4, -8.4], [30.2, -6], [33.6, -3.7], [34.9, -1.4], [33.9, 0.5], [31, 1.2], [26, 1.3], [21, 1.6], [16, 2.2], [11.6, 3.4], [9.8, 6.4], [6.6, 10.4], [2.4, 11.8], [-0.6, 10]];
const RING_HEAD = RING_HEAD_LINE.map(([x, y], i, l) => ringP(x, y, i === 0 || i === l.length - 1));
function ringHead(ctx, edge, on) {
  const P = ringP;
  const seam = 'rgba(66,42,14,0.62)';
  shape(ctx, RING_HEAD, goldTone(0.42), null);
  within(ctx, RING_HEAD, () => {
    const rnd = seeded(883);
    const plate = (list, tone, w = 0.36) => {
      straight(ctx, [flat(list)]);
      ctx.fillStyle = goldTone(tone + (rnd() - 0.5) * 0.09);
      ctx.fill();
      ctx.strokeStyle = seam;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    // ほおの うろこ（よこに 3れつ。うねは うしろへ）
    for (const [x0, x1, ys] of [[-5, 1.2, [-6.8, -4, -0.8, 2.6, 5.8, 9, 13.4]], [1.2, 6.6, [-7, -3.4, 0, 3.2, 6.6, 9.8, 14]], [6.6, 12.2, [-7.2, -4.4, -1.8, 0.6, 3.2, 6, 9]]]) {
      for (let k = 0; k < ys.length - 1; k++) {
        const a = ys[k];
        const b = ys[k + 1];
        const m = (a + b) / 2 + (rnd() - 0.5) * 0.6;
        const tone = 0.58 - m * 0.018 + (rnd() - 0.5) * 0.1;
        plate([[x1, a], [x1 + 0.3, b], [x0 + 0.6, b], [x0 - 0.6, m], [x0 + 0.6, a]], tone);
        straight(ctx, [flat([[x1 - 0.4, m], [x0 - 0.2, m], [x0 + 0.8, a + 0.4], [x1 - 0.6, a + 0.5]])]);
        ctx.fillStyle = goldTone(tone + 0.13);
        ctx.fill();
      }
    }
    // みみの あな（口の かどの うしろの たての くぼみ。うしろの ふちだけ 光る）
    oval(ctx, ...P(3.9, 2.8), 1.25, 2.7, 'rgba(60,34,10,0.45)', null, 0, RING_DIR - 0.12);
    oval(ctx, ...P(4.1, 2.8), 0.62, 2.1, '#2c1908', null, 0, RING_DIR - 0.12);
    // 目の まえの 板と はなの 板
    plate([[20.4, -6.6], [25.4, -5.4], [25.6, -1.6], [20.4, -1.4]], 0.6);
    plate([[25.4, -5.4], [30, -3.8], [30.2, -1.6], [25.6, -1.6]], 0.63);
    plate([[30, -3.8], [36, -2.2], [36, -0.8], [30.2, -1.6]], 0.68);
    // 目の 下の 板
    plate([[12.2, -4], [14, -2.4], [20.4, -2.2], [20.4, -1], [12.2, -0.6]], 0.56);
    // 上くちびるの うろこの 列（ふちは すこし くらい）
    const lip = [11, 14.6, 18.4, 22.2, 26, 29.8, 36];
    for (let k = 0; k < 6; k++) plate([[lip[k], -0.9 - k * 0.12], [lip[k + 1], -1 - k * 0.12], [lip[k + 1], 3], [lip[k], 4.4]], 0.7);
    // あたまの 上の 板: b = 目の 上の かど、m = まん中の 線。こちらがわ と むこうがわで 1まいずつ くみに なる
    const top = [[-3, -6.9, -10], [3, -7.2, -10.4], [8.6, -7.6, -10.6], [14.2, -7.8, -10.2], [19.8, -7, -9.1], [25, -5.5, -7.3], [30, -3.9, -5.2], [36, -2.4, -3]];
    for (let k = 0; k < 7; k++) {
      const [x0, b0, m0] = top[k];
      const [x1, b1, m1] = top[k + 1];
      const j = (k % 2 ? 0.7 : -0.5);
      plate([[x0, b0], [x1, b1], [x1 + j, m1], [x0 - j, m0]], 0.8 - k * 0.012);
      plate([[x0 - j, m0], [x1 + j, m1], [x1 + 1, m1 - 5], [x0 + 1, m0 - 5]], 0.9 - k * 0.012);
    }
    // 目の 上の ひさしが おとす かげ
    stroke(ctx, flat([[11.8, -6.4], [17, -6.9], [21.4, -5.8]]), 'rgba(58,34,10,0.4)', 1.3);
    // ざらざらした 板の きず
    for (let k = 0; k < 16; k++) {
      const x = rnd() * 28;
      const y = -11.4 + x * 0.16 + rnd() * 3.6;
      stroke(ctx, flat([[x, y], [x + 0.9 + rnd(), y + 0.3]]), 'rgba(92,60,22,0.4)', 0.26);
    }
    // まるみ: のどの ほうへ くらく
    const [ax, ay] = P(12, -12);
    const [bx, by] = P(12, 12);
    const g = ctx.createLinearGradient(ax, ay, bx, by);
    g.addColorStop(0, 'rgba(255,244,210,0.12)');
    g.addColorStop(0.4, 'rgba(255,244,210,0)');
    g.addColorStop(1, 'rgba(60,36,10,0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(-70, -50, 70, 60);
  });
  stroke(ctx, RING_HEAD.slice(0, 16), edge, 0.65);
  stroke(ctx, RING_HEAD.slice(15), 'rgba(74,47,18,0.6)', 0.5);
  // あたまの うしろの とげ: ほおの さいごの 列が そのまま とげに なって、くびに かぶさる
  // （まっすぐ 切れた あたまを くびに のせると、お面を かぶった ように 見えた）
  const nape = [];
  const lit = [];
  const rn = seeded(887);
  for (const [y, l, w] of [[10.8, 4, 1.9], [7.4, 5, 2.2], [3.4, 5.6, 2.3], [-0.6, 5.8, 2.3], [-4.4, 5.8, 2.2], [-7.8, 5.4, 2.1], [-10.6, 4.8, 1.5]]) {
    const x = -2.4 + rn() * 1.2;
    const dy = y * 0.07;
    nape.push([P(x + 2.4, y - w * 0.7), P(x, y - w), P(x - l * 0.45, y - w * 0.62 + dy * 0.5), P(x - l, y + dy), P(x - l * 0.45, y + w * 0.72 + dy * 0.5), P(x, y + w), P(x + 2.4, y + w * 0.7)]);
    lit.push([P(x + 2, y - w * 0.5), P(x, y - w * 0.84), P(x - l * 0.45, y - w * 0.5 + dy * 0.5), P(x - l * 0.94, y + dy), P(x + 1.6, y + w * 0.1)]);
  }
  // あたまが くびに おとす かげ
  within(ctx, on, () => {
    for (const d of [1.2, 2.6]) {
      straight(ctx, nape.map((q) => q.map(([x, y]) => [x + 0.2, y + d])));
      ctx.fillStyle = 'rgba(52,30,8,0.28)';
      ctx.fill();
    }
  });
  nape.forEach((q, k) => {
    straight(ctx, [q]);
    ctx.fillStyle = goldTone(0.34 + k * 0.045);
    ctx.fill();
    straight(ctx, [lit[k]]);
    ctx.fillStyle = goldTone(0.52 + k * 0.05);
    ctx.fill();
    straight(ctx, [q]);
    ctx.strokeStyle = 'rgba(62,38,12,0.8)';
    ctx.lineWidth = 0.42;
    ctx.stroke();
  });
  // 口の 線は りんかくより こく（しっぽを くわえた 口が 小さい 絵でも 見える ように）
  stroke(ctx, flat([[33.9, 0.7], [31, 1.4], [26, 1.5], [21, 1.8], [16, 2.4], [11.6, 3.6], [9.9, 5]]), '#3a1e0c', 0.95);
  // 目: まぶたの ふちに かこまれた おだやかな 茶いろの 目（大きく まるいと 人形の 目に 見える）
  const [ex, ey] = P(16.8, -4);
  oval(ctx, ex, ey, 2.7, 1.95, goldTone(0.66), 'rgba(50,30,10,0.8)', 0.42, RING_DIR);
  within(ctx, ell(ex, ey, 2.1, 1.4, 18, RING_DIR), () => mEye(ctx, ex, ey, 1.95, { iris: '#6b3f1a', pupil: 'round', pr: 0.55, ring: 'rgba(24,12,4,0.95)' }));
  stroke(ctx, flat([[14, -4], [15.1, -5.3], [16.8, -5.8], [18.6, -5.4], [19.6, -4.2]]), 'rgba(48,28,10,0.9)', 0.75);
  stroke(ctx, flat([[14.6, -2.4], [16.8, -1.8], [19, -2.5]]), 'rgba(62,38,16,0.5)', 0.35);
  oval(ctx, ...P(31.8, -2.5), 0.72, 0.48, '#2e1a08', null, 0, RING_DIR + 0.5);
}

// こちらがわの あし 2本: かた・こしから 出て、からだに おしつけて おりたたむ。足さきだけが りんかくの 外へ 出る。
// まえあしは むねの よこに たたんで 前を むき、うしろあしは しっぽの つけねに そわせて うしろを むく
// （2本を かがみの ように そろえると、すわった 置物に 見えた）。
// J = つけね・ふくらみ・ひじ（ひざ）・ふくらみ・手くび（足くび）・手のひら [x, y, 半径]、toes = ゆびの [角度, 長さ]、root = からだの うろこを かぶせる はんい
const RING_LEGS = [
  { J: [[-37, 13, 5], [-31, 20.4, 5.6], [-24.6, 28.6, 3.9], [-31, 33.6, 3.9], [-39.6, 37, 2.5], [-43.8, 39.4, 2.6]], toes: [[116, 3.2], [135, 4.6], [150, 5.3], [164, 4.9], [188, 3.6]] },
  { J: [[42, 11, 5.4], [33.6, 17.8, 6.6], [25, 25.6, 4.7], [33, 31, 4.6], [42.4, 30, 3], [47, 27.4, 2.9]], toes: [[24, 3.4], [2, 4.8], [-13, 6], [-27, 6.8], [-54, 4]] },
];
// ゆび 1本: つけねを 手のひらの 中から はじめ、よこの 線だけを 引く（まるい 手の ふちに 棒を さした ように 見えたため）。
// ほんものの ゆびは みじかく ふとい（長く ひろげると 鳥の 足に 見えた）
function ringToe(ctx, hx, hy, hr, deg, len, edge) {
  const a = (deg * PI) / 180;
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  const sag = (ux < 0 ? -1 : 1) * len * 0.12;
  const at = (u, v) => {
    const b = Math.sin((u / len) * PI) * -sag + v;
    return [hx + ux * (hr * 0.4 + u) - uy * b, hy + uy * (hr * 0.4 + u) + ux * b];
  };
  const L = len + hr * 0.6;
  claw(ctx, at(L - 0.6, 0), a + (ux < 0 ? -0.25 : 0.25), 1.7, 1.1, '#33200f', 'rgba(20,14,8,0.7)', ux < 0 ? -0.4 : 0.4);
  const up = [at(hr * 0.5, -1.25), at(L * 0.6, -1.12), at(L * 0.86, -0.95), at(L, 0)];
  const dn = [at(L * 0.86, 0.95), at(L * 0.6, 1.12), at(hr * 0.5, 1.25)];
  shape(ctx, [at(0, -1), ...up, ...dn, at(0, 1)], goldTone(0.6), null);
  stroke(ctx, [at(hr * 0.5, 0.6), at(L * 0.6, 0.6), at(L * 0.9, 0.4)], 'rgba(90,54,16,0.26)', 0.9);
  stroke(ctx, [...up, ...dn], edge, 0.42);
  for (const u of [0.5, 0.68, 0.86]) stroke(ctx, [at(L * u, -0.85), at(L * u + 0.25, 0), at(L * u, 0.85)], 'rgba(62,38,12,0.5)', 0.3);
}
function ringLeg(ctx, { J, toes }, n, edge, body, tail, on) {
  const [ax, ay, ar] = J[0];
  const [hx, hy, hr] = J[5];
  const T = spikeMemo(`ringLeg${n}`, () => {
    const rnd = seeded(700 + n);
    const o = bodyLine(chain(J, 2), { k: 2.2, step: 0.45 });
    const { pts } = spiky(o, (x, y) => Math.hypot(x - hx, y - hy) > hr + 2.4 && Math.hypot(x - ax, y - ay) > ar * 1.7, { gap: 6, h: 1.3, tilt: [n ? 0.5 : -0.5, 0.3], base: 0.8, seed: 90 + n });
    const al = Math.hypot(J[1][0] - ax, J[1][1] - ay);
    const along = (p) => ((p[0] - ax) * (J[1][0] - ax) + (p[1] - ay) * (J[1][1] - ay)) / al;
    // つけねの がわの ふちには 線を 引かない（からだの うろこから そのまま 生えて 見える ように）
    const free = (p) => along(p) > ar * 0.3;
    const i0 = pts.findIndex((p, i) => free(p) && !free(pts[(i + pts.length - 1) % pts.length]));
    const turn = pts.map((_, i) => pts[(Math.max(0, i0) + i) % pts.length]);
    const cut = turn.findIndex((p) => !free(p));
    // ひじで まげた 1本の つつに うろこを ならべる（うでと すねを べつべつの つつに すると、そでを 2まい かさねた ように 見えた）
    let L = 0;
    const at = J.map(([x, y], i) => (i ? (L += Math.hypot(x - J[i - 1][0], y - J[i - 1][1])) : 0));
    const A = ringTube(J.map(([x, y]) => [x, y]), J.map(([, , r], i) => [at[i] / L, r * 2.1]), 44);
    const rows = [];
    // うろこは つけねで からだと 同じくらい 大きく、足さきへ 小さく（小さな うろこを そろえて ならべると、あみものの そでに 見えた）
    for (let s = -ar * 0.9; s < A.total - 0.4;) {
      const q = Math.max(0, s) / A.total;
      const st = (4.8 - 2.5 * q) * (n ? 1.12 : 1);
      const c = cuts(-1.46, 1.46, q > 0.7 ? 3 : 4, rnd);
      rows.push(packScales(c.slice(1).map((hi, j) => keelScale(A, s, st, c[j], hi, { sp: 1.1, rise: 0.4, bow: 0.8, dark: -0.05, nar: 0.5, rnd })), [0.1, 0.4]));
      s += st;
    }
    // かげを おとす ふち: からだの 中に ある ところだけ
    const inside = (x, y) => {
      let c = false;
      for (let i = 0, j = on.length - 1; i < on.length; j = i++) if (on[i][1] > y !== on[j][1] > y && x < ((on[j][0] - on[i][0]) * (y - on[i][1])) / (on[j][1] - on[i][1]) + on[i][0]) c = !c;
      return c;
    };
    const cast = [];
    let run = null;
    for (const [x, y] of turn.slice(0, cut)) {
      if (inside(x + 2, y + 6.5) && inside(x, y - 3) && inside(x - 3.4, y) && inside(x + 4, y)) {
        if (!run) cast.push((run = []));
        run.push([x + 0.6, y + 1.1]);
      } else run = null;
    }
    // りんかくの 線は 手くびまで（手の 先に ぐるりと 引くと、ゆびとの さかいが てぶくろに 見えた）
    const [px, py] = [hx - J[4][0], hy - J[4][1]];
    const hand = turn.slice(0, cut).map(([x, y]) => (x - hx) * px + (y - hy) * py > 0);
    const line = [turn.slice(0, hand.indexOf(true)), turn.slice(hand.lastIndexOf(true) + 1, cut)];
    // つけねの 上に かぶせる からだの うろこ: かた・こしの はしは からだの うろこの 下から はじまる
    const over = [...body, ...tail].map((r) => r.cells.filter((c) => !c.rim && Math.hypot(c.c[0] - ax, c.c[1] - ay) < ar * 1.9 && along(c.c) < ar * 0.05)).filter((l) => l.length).map((l) => packScales(l, [0.3, 0.8]));
    // ひじ・ひざの かど: まげた つつの 外がわは うろこが たてに のびて 切り口に 見えるので、まるい 小さな うろこを かぶせる
    const [kx, ky, kr] = J[2];
    const mid = Math.atan2(ky - (J[1][1] + J[3][1]) / 2, kx - (J[1][0] + J[3][0]) / 2);
    const cap = [-1.15, 1.15, -0.4, 0.4].map((d) => {
      const a = mid + d;
      const [c, z] = [Math.cos(a), Math.sin(a)];
      const at2 = (u, v) => [kx + (c * u - z * v) * kr * 0.94, ky + (z * u + c * v) * kr * 0.94];
      const h = 0.4 + rnd() * 0.05;
      return { tone: 0.44 - c * 0.05 - z * 0.1 + (rnd() - 0.5) * 0.1, poly: [at2(0.12, -h * 0.6), at2(0.5, -h), at2(0.86, -h * 0.72), at2(1.06, 0), at2(0.86, h * 0.72), at2(0.5, h), at2(0.12, h * 0.6)], half: [at2(0.12, -h * 0.6), at2(0.5, -h), at2(0.86, -h * 0.72), at2(1.06, 0), at2(0.14, 0)] };
    });
    return { pts, cap, cast: cast.filter((q) => q.length > 2), line, rows, over };
  });
  // からだに おちる やわらかい かげと、つけねの くぼみ（からだの 外へは 出ない 点だけを つなぐ。切りぬきより ずっと はやい）
  for (const w of [7, 4.4, 2]) for (const q of T.cast) stroke(ctx, q, 'rgba(48,27,6,0.2)', w, false);
  // ゆびは 手の こうの うろこの 下から 出す（まるい 手に ゆびを のせると、はりつけた ように 見えた）
  for (const [deg, len] of toes) ringToe(ctx, hx, hy, hr, deg, len, edge);
  shape(ctx, T.pts, goldTone(0.45), null);
  for (let i = T.rows.length - 1; i >= 0; i--) drawRow(ctx, T.rows[i], 'rgba(62,38,12,0.6)', 0.3);
  for (const { tone, poly, half } of T.cap) {
    straight(ctx, [poly]);
    ctx.fillStyle = goldTone(tone - 0.05);
    ctx.fill();
    ctx.strokeStyle = 'rgba(62,38,12,0.6)';
    ctx.lineWidth = 0.3;
    ctx.stroke();
    straight(ctx, [half]);
    ctx.fillStyle = goldTone(tone + 0.05);
    ctx.fill();
  }
  for (const q of T.line) stroke(ctx, q, edge, 0.42, false);
  for (let i = T.over.length - 1; i >= 0; i--) drawRow(ctx, T.over[i], 'rgba(62,38,12,0.7)', 0.34);
}

const armadilloLizard = {
  group: 'girdledLizard', level: 2, similar: ['thornyDevil', 'beardedDragon', 'shingleback'],
  box: [-63, -43, 59, 53],
  draw(ctx) {
    const edge = '#4a2f12';
    const line = 'rgba(62,38,12,0.72)';
    const { A, body, tail, tip, end } = ringPlan();
    // おもさが からだの 下の ふちに かかる ように、まん中だけ こい かげ（ひろく かさねると、影絵で じめんまで からだに 見えた）
    groundShadow(ctx, -42, 42, 48.6);
    groundShadow(ctx, -28, 14, 47.4);
    ringMouth(ctx);
    ringJaw(ctx, edge);
    shape(ctx, A.outline, goldTone(0.3), edge, 0.6);
    // おなか（わの 内がわ）: うすい 黄色で、たいらな 四角い うろこ。まがりの 内がわなので つまって、しわが よる
    const s1 = A.total * (RING_TAIL + 0.02);
    within(ctx, A.outline, () => {
      shape(ctx, [...A.side(-PI / 2, 0, s1), ...A.side(RING_BELLY + 0.1, 0, s1 - 5).reverse()], '#e6d296', null);
      const rnd = seeded(77);
      for (let s = 2; s < s1; s += 3.4 + rnd()) stroke(ctx, [A.at(s, -1.57), A.at(s + 0.5 + rnd() * 0.4, -1.2), A.at(s + 1, -0.9)], 'rgba(110,80,36,0.5)', 0.36);
      stroke(ctx, A.side(-1.16, 0, s1), 'rgba(110,80,36,0.4)', 0.36);
      // よろいが おとす かげと、わの 内がわの ふちへ むかう まるみ
      for (const w of [4, 2]) stroke(ctx, A.side(RING_BELLY, 0, s1), 'rgba(96,62,20,0.14)', w);
      for (const w of [4, 2.4, 1.2]) stroke(ctx, A.side(-1.57, 0, s1), 'rgba(96,62,20,0.15)', w);
    });
    shape(ctx, tip, goldTone(0.6), edge, 0.45);
    for (const q of end) stroke(ctx, q, 'rgba(62,38,12,0.55)', 0.34);
    for (let i = tail.length - 1; i >= 0; i--) drawRow(ctx, tail[i], line, 0.4);
    for (let i = body.length - 1; i >= 0; i--) drawRow(ctx, body[i], line, 0.34);
    RING_LEGS.forEach((L, n) => ringLeg(ctx, L, n, edge, body, tail, A.outline));
    // うわあごが しっぽに おとす かげ → 下くちびるの 前の はんぶん → あたま
    for (const w of [4.4, 2.4]) stroke(ctx, flat([[12, 4.6], [16, 3.6], [22, 2.6], [28, 2.2]]), 'rgba(44,22,6,0.26)', w);
    within(ctx, [ringP(20.5, 0), ringP(40, 0), ringP(40, 20), ringP(23, 20)].map(([x, y]) => [x, y, 1]), () => ringJaw(ctx, edge));
    ringHead(ctx, edge, A.outline);
  },
};

// 2まいめ: あるく ところ（左むき・すこし 上から）。あたま＋どうと しっぽが ほぼ おなじ 長さで、どうは ひらたく、しっぽは とげの わの まま まっすぐ のびる
const WALK = {
  path: [[-68, -5], [-58, -5.2], [-44, -5.6], [-28, -5.4], [-14, -4.4], [-2, -2.4], [12, 0], [30, 2.6], [50, 4], [70, 3.4], [88, 0.4]],
  wTab: [[0, 13], [0.04, 13.4], [0.08, 15], [0.14, 17.6], [0.22, 19.4], [0.3, 19], [0.38, 16.4], [0.45, 13.4], [0.55, 11.4], [0.7, 8.8], [0.85, 5.8], [0.95, 3.4], [1, 1.8]],
};
// よこから 見た あたま: ひくい くさび形で、うしろは くびと 同じ ふとさ。うしろの ふちには 線を 引かず、せなかと のどの 線に つづける
// （まるごと りんかくで かこむと、かぶとや お面を かぶった ように 見えた）。くびとの さかいは、ふぞろいに かさなる うしろむきの とげの 列が かくす
function walkHead(ctx, edge) {
  const line = [[-60, -12.2], [-66, -12.2], [-71, -12.8], [-76, -12.6], [-80, -11.4], [-85, -8.4], [-90, -5.4], [-92.2, -3.6], [-92.4, -1.8], [-90.6, -0.6], [-84, 0.6], [-77, 1.9], [-70, 2.3], [-64, 1.9], [-60, 1.6]];
  const head = [...line, [-61, -5]];
  shape(ctx, head, goldTone(0.5), null);
  within(ctx, head, () => {
    const rnd = seeded(562);
    const seam = 'rgba(66,42,14,0.62)';
    // あごの 下は うすい 黄色に 黒っぽい まだら
    shape(ctx, [[-94, -1.6], [-84, -1], [-76, 0.2], [-69, 0.6], [-60, 0.2], [-60, 6], [-92, 6]], '#e2cd98', null);
    for (let k = 0; k < 10; k++) disc(ctx, -87 + k * 2.6 + rnd(), 0.4 + k * 0.14 + rnd() * 1.1, 0.45 + rnd() * 0.4, 'rgba(66,48,28,0.5)');
    // ほおの うろこ（くびの うろこへ つづく。うしろへ とがる）
    for (const [x, y] of [[-73.6, -5.8], [-69.6, -6.6], [-65.6, -7.2], [-74, -2.8], [-70, -3.4], [-66, -3.8], [-71, -0.4], [-67, -0.6], [-63, -5.4], [-63, -1.8]]) {
      shape(ctx, [[x - 2.2, y - 1.6], [x + 1, y - 1.8], [x + 3, y + 0.2, 1], [x + 1, y + 1.8], [x - 2, y + 1.7]], goldTone(0.5 - y * 0.008 + (rnd() - 0.5) * 0.12), seam, 0.35);
    }
    // くちびるの うろこの 列
    for (let k = 0; k < 6; k++) {
      const x = -91 + k * 3;
      const y = -4 + k * 0.24;
      shape(ctx, [[x, y], [x + 3, y - (k > 2 ? 0.4 : 0)], [x + 3, y + 2.7], [x, y + 2.5]], goldTone(0.7 + (rnd() - 0.5) * 0.08), seam, 0.35);
    }
    // あたまの 上の 板
    const plates = [
      [[-62, -13], [-67, -13], [-68.6, -10], [-66, -8.4], [-61, -9]], [[-67, -13], [-74, -14], [-74.4, -9.8], [-68.6, -10]],
      [[-74, -14], [-80.6, -12], [-79.4, -9.4], [-74.4, -9.8]], [[-80.6, -12], [-86, -8.6], [-84.4, -6.4], [-79.4, -9.4]], [[-86, -8.6], [-93, -4.6], [-91, -3.8], [-84.4, -6.4]],
      [[-79.4, -9.4], [-84.4, -6.4], [-83.4, -4.6], [-80.4, -5]],
    ];
    for (const p of plates) shape(ctx, p.map((q) => [...q, 1]), goldTone(0.7 + (rnd() - 0.5) * 0.1), seam, 0.4);
    // まるみ（下がわの かげ）
    ctx.fillStyle = vgrad(ctx, -13, 3, ['rgba(255,240,200,0.12)', 'rgba(255,240,200,0)', 'rgba(60,36,10,0.05)', 'rgba(60,36,10,0.24)']);
    ctx.fillRect(-94, -15, 36, 20);
  });
  stroke(ctx, line, edge, 0.6);
  // あたまの うしろの とげ（うしろむきに たおれて、くびの さいしょの 列に かさなる）。上の ほうが 長い
  for (const [x, y, l, dy, w] of [[-61.6, 0.4, 3.6, 0.7, 1.4], [-62.8, -2.4, 4.8, 0.5, 1.6], [-61.8, -5.2, 5.4, 0, 1.7], [-63.4, -7.8, 6, -0.4, 1.8], [-62.6, -10.4, 6.2, -1, 1.7], [-65, -12.2, 5, -2, 1.3]]) {
    shape(ctx, [[x - 2.6, y + 0.4], [x + l * 0.9, y + dy + 1.2, 1], [x - 1, y + w + 0.6]], 'rgba(60,36,10,0.35)', null);
    shape(ctx, [[x - 3, y], [x - 1.4, y - w], [x + l * 0.4, y - w * 0.55 + dy * 0.3], [x + l, y + dy, 1], [x + l * 0.4, y + w * 0.7 + dy * 0.3], [x - 1.4, y + w]], goldTone(0.66 - y * 0.008), edge, 0.42);
    shape(ctx, [[x - 1.6, y - w * 0.5], [x + l * 0.4, y - w * 0.3 + dy * 0.3], [x + l * 0.86, y + dy * 0.86, 1], [x - 1, y + w * 0.1]], goldTone(0.88), null);
  }
  // 口（とじた まっすぐの 線）
  stroke(ctx, [[-92, -1.7], [-86, -1.3], [-80, -0.5], [-75.4, 0.4], [-73, 0.4]], '#4a2f12', 0.6);
  // 目: 板の ひさしの 下
  oval(ctx, -77.6, -7, 2.4, 1.75, goldTone(0.3), 'rgba(50,30,10,0.75)', 0.35);
  within(ctx, ell(-77.6, -6.9, 2, 1.4), () => mEye(ctx, -77.6, -6.9, 1.7, { iris: '#6a4220', pupil: 'round', pr: 0.6, ring: 'rgba(24,12,4,0.95)' }));
  stroke(ctx, [[-80.6, -7.4], [-78.6, -9.1], [-75.8, -9.1], [-74.2, -7.6]], '#5a3a18', 0.6);
  oval(ctx, -89.8, -4.7, 0.55, 0.42, '#2e1a08', null);
}
const lizardWalking = {
  box: [-91, -20, 93, 20],
  draw(ctx) {
    const edge = '#4a2f12';
    const A = spikeMemo('walkTube', () => armorTube(WALK.path, WALK.wTab));
    const { rows, rings } = spikeMemo('walkRows', () => armorPlan(A, 561, 0.43, { len: [4.6, 0.8], k: 6, first: 5, sp: 1.6, out: 1.7, ring: [7, 3.8], pins: [4, 3], h: [3.4, 1.8] }));
    groundShadow(ctx, -70, 26, 14.6);
    // むこうがわの あし（こい 色）。こちらがわと たがいちがいに、まえあしは 前へ のばし、うしろあしは うしろへ のこす
    // （まえは 2本とも おなかの まん中に あつまり、イヌの ように まっすぐ 立って 見えた）
    armorLeg(ctx, [[-55, -1, 4.4], [-63, 4.4, 3.2], [-68.6, 8, 2], [-72, 9.6, 1.7]], [[204, 3.8], [186, 5.4], [168, 6], [150, 5.2], [126, 3.6]], 563, edge, 0.16);
    armorLeg(ctx, [[14, 2, 5.4], [25.4, 5.6, 3.7], [20.4, 9.2, 2.2], [16.6, 10.4, 1.9]], [[204, 4], [186, 6], [168, 6.8], [150, 6], [126, 4]], 564, edge, 0.16);
    sideSpines(ctx, A, rows, 565);
    shape(ctx, A.outline, goldTone(0.3), edge, 0.6);
    tailWhorls(ctx, A, rings, 569, edge);
    armorRows(ctx, A, rows, 566);
    // こちらがわの あし: かた・こしから ふとく 出て、ひじは うしろ・ひざは 前へ まがり、ひらたい 足で 立つ。
    // ひじと ひざは よこへ はり出し、おなかは じめんの すぐ 上（トカゲの はう 歩きかた）
    armorLeg(ctx, [[-50, 0, 5], [-41.6, 6, 3.7], [-48.6, 10.4, 2.2], [-53, 12.6, 1.9]], [[200, 4.2], [184, 6], [168, 6.8], [150, 6.2], [124, 4.4]], 567, edge, 0, A.outline);
    armorLeg(ctx, [[8, 1.4, 6.2], [-4.6, 4.4, 4.5], [2.4, 10, 2.5], [-1.6, 12.8, 2.1]], [[200, 5], [184, 7.4], [168, 8.6], [150, 7.8], [124, 5]], 568, edge, 0, A.outline);
    // あたまは みじかく あつめ（鼻の 長い ワニに 見えた ため、よこを ちぢめて 高さを すこし ます）
    ctx.save();
    ctx.translate(-60, -5);
    ctx.scale(0.84, 1.08);
    ctx.translate(60, 5);
    walkHead(ctx, edge);
    ctx.restore();
  },
};

// ---------- ボールパイソン ----------
// ふつうの とき: じめんに ひくく ゆったり まいて ねて いる ところ。1本の からだを あたまから しっぽまで 指で たどれる 道に する:
// あたま（左の じめん）→ ほそい くび → 左の わを のりこえて まんなかの わ → 右で おりかえして 手前の わ → 左を まわって おくの わ →
// 右の 外がわに しっぽの 先。前は 上の わを 高く つんだので、こぶの ある かたまりから ひもが 2本 出た 形（ぬれた タオル）に 見えた。
// わの あいだに つぎの わが はまりこむ「うずまき」に すると、とぐろは ひらたく、かさなりかたも うそが ない
const BALL = {
  // 芯の 点 [右, はらの 高さ, 手前]。からだの ふとさ 1つぶん（22）が 1。長さは いちばん ふとい ところの はばの 15ばい。
  // まんなかの わは ひくく ねかせて 手前の わに くっつける（すきまが あくと、くろい さけめや 口に 見えた）
  ctrl: [
    [-4, 0.07, 1.82], [-3.64, 0, 1.72], [-3.26, 0, 1.68], [-2.9, 0, 1.66], [-2.5, 0.02, 1.58], [-2.1, 0.2, 1.4], [-1.72, 0.52, 1.1], [-1.4, 0.78, 0.72],
    [-1.08, 0.79, 0.34], [-0.72, 0.6, 0.08], [-0.3, 0.35, -0.06], [0.2, 0.24, -0.09], [0.68, 0.2, -0.02], [1.04, 0.14, 0.17], [1.13, 0.05, 0.5],
    [0.88, 0, 0.82], [0.4, 0, 0.97], [-0.3, 0, 0.98], [-0.95, 0, 0.88], [-1.48, 0, 0.62], [-1.74, 0, 0.16], [-1.7, 0, -0.38], [-1.26, 0, -0.83], [-0.55, 0, -1.07], [0.15, 0, -1.12], [0.84, 0, -1.02],
    [1.42, 0, -0.76], [1.81, 0, -0.34], [1.95, 0, 0.1], [1.89, 0, 0.54], [1.68, 0, 0.94], [1.4, 0, 1.24], [1.12, 0, 1.42],
  ].map((p) => p.map((v) => v * 22)),
  // [どこ（0 = はなさき、1 = しっぽの 先）, よこの 半分, たての 半分]。くびは からだの 4ぶんの1まで ほそく、しっぽは みじかく ほそく なる。
  // あたまの ところは べつに 描く あたまの 下に かくれる ほそさ
  size: [
    [0, 2, 1.9], [0.03, 2.3, 2.2], [0.052, 2.6, 2.5], [0.066, 3.1, 3], [0.08, 3.2, 3.1], [0.105, 3.9, 3.7], [0.14, 5.7, 5.1], [0.185, 8.1, 7.1], [0.24, 10.5, 9.1], [0.31, 11.8, 9.9],
    [0.83, 11.7, 9.9], [0.88, 10, 8.6], [0.92, 7.6, 6.8], [0.955, 4.9, 4.5], [0.98, 2.7, 2.6], [1, 0.9, 0.9],
  ],
  // おくから じゅんに かさねる 区間: おくの わ → まんなかの わ → 手前の わ → くび
  parts: [[186, 327], [60, 154], [140, 198], [4, 71]],
  // 下の ふちの 線を 引く はんい（ないものは 区間 ぜんぶ）: 右の おりかえしの 内がわは、しわが すうっと きえる ように みじかく する
  // （線が 交わって とげの ように はねた）
  rim: [null, [60, 112], [142, 198], null],
  crease: [[11.4, -7.1], [13.6, -7.3], [15.6, -7.1], [17.4, -6.4], [18.8, -5.2]],
  // それぞれの 区間が かげを おとす 相手（下に ある べつの わ だけ。つづきの からだには おとさない）
  over: [[], [0], [1], [0, 2]],
};
// わきの まだらの 形（ひな形）。[よこ -1〜1, おなか 0 → せなか 1]。下が すぼまって 上が まるい「うちゅうじんの かお」、ふたこぶ、
// ひくくて ひろい もの など。同じ だえんを ならべると キリンや かめの こうらに 見えるので、形を いくつも 用意して じゅんに かえる
const BALL_LOBES = [
  [[-0.42, 0], [-0.62, 0.3], [-0.98, 0.58], [-0.86, 0.88], [-0.4, 1], [0.12, 0.97], [0.66, 0.92], [0.98, 0.62], [0.72, 0.32], [0.5, 0], [0, -0.06]],
  [[-0.72, 0], [-0.94, 0.3], [-0.92, 0.6], [-0.62, 0.8], [-0.2, 0.84], [0.24, 0.94], [0.68, 0.98], [0.98, 0.72], [0.9, 0.36], [0.66, 0], [0, -0.05]],
  [[-0.86, 0.04], [-1, 0.32], [-0.78, 0.66], [-0.26, 0.86], [0.24, 0.9], [0.76, 0.74], [1, 0.42], [0.88, 0.08], [0, -0.05]],
  [[-0.5, 0], [-0.9, 0.24], [-0.96, 0.6], [-0.6, 0.94], [0, 1.02], [0.6, 0.86], [0.94, 0.5], [0.84, 0.2], [0.46, 0], [0, -0.06]],
  [[-0.62, 0], [-0.8, 0.34], [-1, 0.7], [-0.7, 0.98], [-0.24, 0.92], [0.12, 0.7], [0.6, 0.62], [0.98, 0.4], [0.8, 0.06], [0.1, -0.05]],
];
// わきの まだら [がわ（1 = 右わき、-1 = 左わき）, 芯の どこ, はばの 半分, 上の はしの 角度（0 = せなか）, ひな形, こい てんの 数]。
// 見える ところを たしかめて 1つずつ 置く（乱数で ならべると、まがりの 内がわや かさなりの きわに とがった きれはしが 出た）。
// てんは 多くても 2つ、ない ものを 多く する
const BALL_SPOTS = [
  [1, 35, 2.8, 0.55, 3, 0], [1, 46, 4, 0.36, 0, 1], [1, 57, 2.8, 0.7, 2, 0], [1, 67, 5.4, 0.36, 1, 0], [1, 78, 4.6, 0.7, 2, 0],
  [-1, 40, 3, 0.5, 3, 0], [-1, 52, 4.4, 0.4, 4, 0], [-1, 64, 3.6, 0.6, 3, 0], [-1, 77, 5.4, 0.4, 1, 0],
  [1, 90.5, 5, 0.36, 3, 0], [1, 103.5, 6.4, 0.26, 0, 1], 
  [-1, 88, 5, 0.4, 3, 0], [-1, 103, 4, 0.36, 3, 0], [-1, 117, 5.6, 0.34, 1, 0],
  [-1, 131.5, 6.6, 0.42, 3, 1], [-1, 145, 5.4, 0.5, 1, 0], [-1, 157, 6.4, 0.32, 0, 2], [-1, 166.4, 2.6, 1.1, 2, 0], [-1, 176, 6.2, 0.46, 4, 0], [-1, 197, 6, 0.4, 3, 1],
  [-1, 209, 4.6, 0.46, 1, 0], [-1, 223, 5.4, 0.3, 3, 0], [-1, 239, 6, 0.26, 4, 0], [-1, 256, 4.6, 0.36, 0, 0], [-1, 273, 6.2, 0.3, 1, 0], [-1, 288.5, 5, 0.3, 0, 1], [-1, 301, 3.4, 0.36, 3, 0], [-1, 311, 2.4, 0.4, 3, 0], [-1, 319, 1.5, 0.5, 2, 0],
  [1, 234, 3.6, 0.32, 3, 0], [1, 243, 3.4, 0.36, 3, 0], [1, 258, 5, 0.28, 1, 0], [1, 279.5, 3.8, 0.34, 4, 0], [1, 296, 2.8, 0.4, 3, 0],
];
// せなかの まんなかの ほそながい うすい もよう [芯の どこ, 長さの 半分]（とぎれとぎれ）
const BALL_DASHES = [[50, 3.4], [61.5, 3], [73, 5], [97, 6.4], [111, 3.6], [126, 4], [151, 5.6], [165, 4], [181, 5], [215, 5], [230, 3.4], [245, 5.6], [260, 3], [279, 4.6], [294, 3], [305, 2.4], [315, 1.8]];
// もよう ぜんぶ。芯の どこに あるかで 決めるので、どの 区間を 描いても 同じ 場所に 同じ もようが 出る
function ballCoat(M) {
  const st = M.total / (M.N - 1);
  const rnd = seeded(735);
  const list = { rim: [], gold: [], eyes: [] };
  // 表面の 点の 列を つくる
  const add = (key, u, th, pts, du, dth, sg) => {
    list[key].push({ u, du, top: sg * Math.max(0, th - dth), pts: pts.map(([x, y]) => [u + x * du, sg * (th - y * dth)]) });
  };
  // 点の あいだにも 点を 足して、ふちを すこし ゆらす（なめらかすぎると はりつけた シールに 見えた）
  const rough = (L, amp) => L.flatMap(([x, y], i) => {
    const [x1, y1] = L[(i + 1) % L.length];
    const j = () => (rnd() - 0.5) * amp;
    return [[x + j(), y + j()], [((x + x1) / 2) * 1.05 + j(), ((y + y1) / 2) * 1.05 + j()]];
  });
  const low = 2.1; // おなかの きわ
  BALL_SPOTS.forEach(([sg, u, half, head, form, n], j) => {
    const du = half / st;
    const flip = j % 2 ? -1 : 1;
    const dth = (low - head) / 2;
    const mid = head + dth;
    const L = rough(BALL_LOBES[form].map(([x, y]) => [x * flip + (rnd() - 0.5) * 0.14, (y - 0.5) * 2 + (rnd() - 0.5) * 0.12]), 0.05);
    add('rim', u, mid, L, du, dth, sg);
    // 中の 色を すこし ずらして、うすい ふちの はばを ふぞろいに する
    add('gold', u + ((rnd() - 0.5) * 0.3) / st, mid + (rnd() - 0.5) * 0.03, L, du - 0.55 / st, dth - 0.055, sg);
    for (let q = 0; q < n; q++) add('eyes', u + (n > 1 ? (q ? 0.42 : -0.36) : 0.1 * flip) * du, mid - dth * (q ? 0.42 : 0.2), rough([[1, 0], [0.6, 0.8], [-0.3, 1], [-1, 0.3], [-0.7, -0.7], [0.3, -1]], 0.2), (du * 0.13 + 0.3) * (q ? 0.7 : 1), q ? 0.08 : 0.12, sg);
  });
  for (const [u, half] of BALL_DASHES) {
    const du = half / st;
    const L = rough([[-1, 0], [-0.7, 0.7], [-0.1, 0.8 + rnd() * 0.4], [0.6, 0.8], [1, 0.1], [0.7, -0.7], [0, -0.7 - rnd() * 0.5], [-0.7, -0.8]], 0.14);
    const dth = 0.08 + rnd() * 0.07;
    const th = (rnd() - 0.5) * 0.12;
    add('rim', u, th, L, du, dth, 1);
    add('gold', u, th, L, du - 0.45 / st, Math.max(0.03, dth - 0.035), 1);
  }
  return list;
}
// 点 (x, y) が 形の 中に あるか
function insideOf(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[j];
    if ((y0 > y) !== (y1 > y) && x < ((x1 - x0) * (y - y0)) / (y1 - y0) + x0) inside = !inside;
  }
  return inside;
}
// からだの 区間 a〜b を ぬる 手じゅん（面と 線の ならび）。計算は 重いので はじめの 1回だけで、あとは ならびを ぬるだけに する
// later = あとから 上に のる からだの 形
function ballPlan(M, coat, a, b, later) {
  const N = M.N;
  const a1 = Math.max(0, a - 3);
  const b1 = Math.min(N - 1, b + 3);
  const ops = [];
  const near = (list) => list.filter((q) => q.u + q.du > a - 5 && q.u - q.du < b + 5);
  const polys = (list) => near(list)
    .filter((q) => q.pts.some(([u, th]) => M.seen(Math.max(0, Math.min(N - 1, Math.round(u))), th, 0.02)))
    .map((q) => q.pts.map(([u, th]) => {
      // うらがわへ まわりこむ 点は、その まだらの せなかがわの はしから つづけて かぞえて 近い ふちへ よせる
      // （点ごとに 近い ふちを えらぶと、うらの まだらが 表の 反対の ふちまで 帯に なって のびた）
      const v = Math.max(0, Math.min(N - 1, u));
      const i = Math.round(v);
      let d0 = (((q.top - M.th1[i]) % TAU) + TAU) % TAU;
      if (d0 > PI * 1.5) d0 -= TAU;
      return M.Sf(v, M.th1[i] + Math.max(0.01, Math.min(PI - 0.01, d0 + th - q.top)), false);
    }));
  // まわりの 角度 f0〜f1 の 帯（見えて いる ところだけ）。何本か まとめて 1回で ぬる
  const bandOf = (f0, f1) => {
    const top = [];
    const bot = [];
    for (let i = a1; i <= b1; i += i + 2 > b1 && i < b1 ? 1 : 2) {
      const [t0, t1] = M.visSpan(i, f0(i), f1(i), 0);
      top.push(M.S(i, t0));
      bot.push(M.S(i, t1));
    }
    return [...top, ...bot.reverse()];
  };
  const band = (list, color) => ops.push({ polys: list.map(([f0, f1]) => bandOf(f0, f1)), color });
  ops.push({ polys: polys(coat.rim), color: '#dcc08a', smooth: true });
  // まだらの 中の 色は せなかがわを こく、おなかへ むかって すこしずつ うすく する（1色だと 板を はめこんだ ように 見えた）
  ops.push({
    polys: polys(coat.gold), color: '#c18d49', smooth: true,
    inner: [
      ...[1.16, 0.86].map((w) => ({ polys: [bandOf(() => -w, () => w)], color: 'rgba(122,76,30,0.2)' })),
      ...[1.54, 1.74, 1.94].map((w) => ({ polys: [bandOf(() => w, () => TAU - w)], color: 'rgba(240,222,180,0.21)' })),
    ],
  });
  ops.push({ polys: polys(coat.eyes), color: '#2b1d14', smooth: true });
  // おなかの きわの うすい 色
  // うろこ: ななめに 組んだ こまかい あみめ。線は くろい ところでは 見えないので、きんいろの ところだけに 引く（ぬる 手間も へる）。
  // くろい ところは 下の きらめきが 同じ あみめに そろうので、うろこの ならびは もようを こえて つづいて 見える。
  // からだが ほそい ところでは うろこも 小さく なるので、まきつく はやさは ふとさに あわせる
  const golds = near(coat.rim);
  const inGold = (u, th) => golds.some((q) => {
    if (Math.abs(u - q.u) > q.du * 1.15) return false;
    const t = ((((th - q.top + PI) % TAU) + TAU) % TAU) - PI + q.top;
    return insideOf(q.pts, u, t);
  });
  const covers = later.map((o) => [o, Math.min(...o.map((v) => v[0])), Math.max(...o.map((v) => v[0]))]);
  const shown = ([x, y]) => !covers.some(([o, x0, x1]) => x > x0 && x < x1 && insideOf(o, x, y));
  const rows = 40;
  const pitch = TAU / rows;
  const { wind, gl, sun } = M;
  const net = [];
  for (const sgn of [1, -1]) {
    for (let k = 0; k < rows; k++) {
      let run = [];
      const flush = () => {
        if (run.length > 1 && run.some(shown)) net.push(run);
        run = [];
      };
      for (let i = Math.max(a1, 20); i <= b1; i++) {
        const th = k * pitch + sgn * wind[i];
        if (M.seen(i, th, 0.05) && (M.W[i] > 5 || k % 2 === 0) && inGold(i, th)) run.push(M.S(i, th));
        else flush();
      }
      flush();
    }
  }
  ops.push({ lines: net, color: 'rgba(22,12,6,0.26)', width: 0.2 });
  // まるみの かげ（光から はなれる ほど くらい）と、ひろくて よわい つや
  for (const d of [0.64, 0.84, 1.05, 1.28, 1.54, 1.84]) band([[(i) => sun[i] + d, (i) => sun[i] + PI], [(i) => sun[i] - PI, (i) => sun[i] - d]], 'rgba(14,7,3,0.13)');
  for (const [d, al] of [[0.6, 0.04], [0.44, 0.045], [0.28, 0.05], [0.13, 0.05]]) band([[(i) => gl[i] - d, (i) => gl[i] + d]], `rgba(255,240,216,${al})`);
  // おなかの きわの うすい 色（かげの あとに ぬる。先に ぬると はいいろに しずんで 見えなかった）と、はばの ひろい おなかの うろこの さかいめ
  band([[() => PI - 1.3, () => PI + 1.3]], 'rgba(222,204,164,0.3)');
  band([[() => PI - 1.18, () => PI + 1.18]], 'rgba(226,210,176,0.72)');
  const belly = [];
  for (let i = Math.max(a, 30); i < b; i += 2) {
    const [t0, t1] = M.visSpan(i, PI - 1.18, PI + 1.18, 0);
    if (t1 - t0 > 0.06 && shown(M.S(i, (t0 + t1) / 2))) belly.push([M.S(i, t0), M.S(i, t1)]);
  }
  ops.push({ lines: belly, color: 'rgba(70,46,24,0.5)', width: 0.18 });
  // うろこ 1まいずつの 小さな きらめき（あみめの ひしがたの まんなかに そろえる）。つやの まんなかほど 大きく 光る
  const half = pitch / 2;
  const glint = [];
  let i = a;
  for (let j = Math.ceil(wind[Math.max(a, 22)] / half); j * half < wind[b]; j++) {
    const s = j * half;
    while (i < b && wind[i + 1] < s) i++;
    const du = half / (wind[i + 1 > N - 1 ? i : i + 1] - wind[i] || 1);
    const u = i + (s - wind[i]) / (wind[Math.min(N - 1, i + 1)] - wind[i] || 1);
    const mid = Math.round(gl[i] / half);
    for (let k = -6; k <= 6; k++) {
      const row = mid + k;
      if ((row + j) % 2 === 0) continue;
      const th = row * half;
      const far = Math.abs(th - gl[i]) / 0.46;
      if (far > 1 || !M.seen(i, th, 0.2) || !shown(M.Sf(u, th, false))) continue;
      const q = 0.7 - far * 0.42;
      glint.push([M.Sf(u - du * q, th, false), M.Sf(u, th - half * q, false), M.Sf(u + du * q, th, false), M.Sf(u, th + half * q, false)]);
    }
  }
  // 1つの 道すじに まとめると ぬる 手間が ふくらむので、少しずつ 分けて ぬる
  for (let i = 0; i < glint.length; i += 40) ops.push({ polys: glint.slice(i, i + 40), color: 'rgba(255,242,220,0.15)' });
  const out = M.piece(a, b);
  const xs = out.map((v) => v[0]);
  const ys = out.map((v) => v[1]);
  // かげを おとす ふち: 切った はしの 近くは 同じ からだが つづくので つけない
  const p = a < 9 ? a : a + 9;
  const q = b === N - 1 ? b : b - 9;
  return {
    a, b, out, wide: M.piece(a1, b1), ops,
    box: [Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2],
    cast: [M.upper, M.lower].map((s) => s.slice(p, q + 1).filter((_, i) => i % 3 === 0)),
  };
}
// 面を 1回で ぬる。こまかく ならぶ 点は 曲線で つながず 直線で ぬる（見た目は 同じで、時間が へる）
function ballFill(c, o) {
  if (o.smooth) fillAll(c, o.polys, o.color);
  else {
    c.beginPath();
    for (const p of o.polys) {
      c.moveTo(p[0][0], p[0][1]);
      for (let j = 1; j < p.length; j++) c.lineTo(p[j][0], p[j][1]);
      c.closePath();
    }
    c.fillStyle = o.color;
    c.fill();
  }
}
// 手じゅんの とおりに 1まい ぬる。cutOut = べつの 紙に 描いて いる とき（切った はしを 2つぶん 長く 描いてから ちょうどの 形に
// 切りぬく。はしの ぼかしが 2回 かかると、つなぎめに 線が 見えた ため）
function ballPiece(c, M, plan, cutOut) {
  const { a, b, out, ops } = plan;
  const skin = cutOut ? plan.wide : out;
  c.save();
  ballFill(c, { polys: [skin], color: '#30221a' });
  c.clip();
  for (const o of ops) {
    if (o.lines) {
      c.strokeStyle = o.color;
      c.lineWidth = o.width;
      c.lineCap = 'butt';
      // 長い 道すじに まとめると ぬる 手間が ふくらむので、少しずつ 引く
      for (let i = 0; i < o.lines.length; i += 8) {
        c.beginPath();
        for (const l of o.lines.slice(i, i + 8)) {
          c.moveTo(l[0][0], l[0][1]);
          for (let j = 1; j < l.length; j++) c.lineTo(l[j][0], l[j][1]);
        }
        c.stroke();
      }
    } else {
      ballFill(c, o);
      if (o.inner && o.polys.length) {
        c.save();
        c.clip(); // いま ぬった まだらの 中だけ
        for (const q of o.inner) ballFill(c, q);
        c.restore();
      }
    }
  }
  c.restore();
  if (cutOut) {
    c.globalCompositeOperation = 'destination-in';
    ballFill(c, { polys: [out], color: '#000' });
    c.globalCompositeOperation = 'source-over';
  }
  // りんかく: 光の あたる 上の ふちは ほそく、かげの ふちは すこし ふとく
  const edge = '#150c07';
  const [r0, r1] = plan.rim ?? [a, b];
  stroke(c, M.upper.slice(a, b + 1), edge, 0.42);
  stroke(c, M.lower.slice(r0, r1 + 1), edge, 0.42);
  // 手前の わの はじまり（右の おりかえし）には、しわを だんだん うすく のばす
  if (a === 140) [[1.6, 0.16, 4], [1, 0.22, 4], [0.5, 0.5, 4], [0.36, 0.5, 5]].forEach(([w, al, n]) => stroke(c, BALL.crease.slice(0, n), `rgba(16,8,4,${al})`, w));
  if (b === M.N - 1) stroke(c, [M.upper[b], ...M.tip, M.lower[b]], edge, 0.42);
}
// ふつうの ときの あたま。つつの はしを まるめただけでは はなさきと あごの 形が 出ないので、りんかくを べつに きめて、くびの ふちへ そのまま つなぐ:
// みじかく まるい はなさき、うしろへ ひろがる あご（洋なしの 形）、すぐに ほそい くび。あごは じめんに のる
const BALL_AT = headFrame(-90.6, 19.9, -11, 1.03);
function ballFace(ctx, M) {
  const q = BALL_AT;
  const seq = (a, b) => Array.from({ length: Math.floor(Math.abs(b - a) / 2) + 1 }, (_, i) => a + i * 2 * Math.sign(b - a));
  const top = [...q([[0, 0.1], [0.25, -1.7], [1.4, -3.1], [3.6, -4.1], [6.8, -5.2], [10, -6.4], [13, -6.9], [15.8, -6.2], [18.4, -4.4], [21, -2.6]]), ...seq(23, 33).map((i) => M.upper[i])];
  const low = [...seq(33, 21).map((i) => M.lower[i]), ...q([[19, 5], [16.2, 5.9], [13, 6], [9.6, 5.2], [6, 4.2], [2.6, 3.3], [0.6, 2]])];
  // くびの 上の 点: f = 0 が 上の ふち、1 が 下の ふち
  const neck = (list) => list.map(([i, f]) => [M.upper[i][0] + (M.lower[i][0] - M.upper[i][0]) * f, M.upper[i][1] + (M.lower[i][1] - M.upper[i][1]) * f]);
  // くびの つつとの つなぎめは、色を すこしずつ すかして 見えなくする
  const [[gx, gy], [hx, hy]] = neck([[24, 0.4], [31, 0.4]]);
  const g = ctx.createLinearGradient(gx, gy, hx, hy);
  g.addColorStop(0, '#30221a');
  g.addColorStop(1, 'rgba(48,34,26,0)');
  shape(ctx, [...top, ...low], g, null);
  within(ctx, [...top, ...seq(35, 47).map((i) => M.upper[i]), ...seq(47, 35).map((i) => M.lower[i]), ...low], () => {
    // うわくちびる〜あごの うすい 色
    shape(ctx, [...q([[-1, 0.7], [2, 1], [5, 1.6], [9, 2.3], [13, 3.2], [17, 4]]), ...neck([[24, 0.86], [30, 0.93], [35, 1.02]]), ...q([[30, 12], [-1, 9]])], '#e4d8bc', null);
    shape(ctx, q([[-1, 0.4], [2, 0.7], [5, 1.3], [9, 2], [13, 3], [14.4, 3.5], [12.6, 4], [9.6, 3.6], [6, 2.8], [3, 2.1], [-1, 1.4]]), '#d6bd90', null);
    // 目を とおる こい おび（目の うしろで ひろがって くびへ）
    shape(ctx, [...q([[0.6, -1], [4, -1.8], [8, -2.4], [13, -2.2], [18, -0.6]]), ...neck([[26, 0.6], [32, 0.66], [37, 0.72], [32, 0.84], [26, 0.86]]), ...q([[17, 3.7], [13, 2.9], [9, 1.8], [5, 1], [1.6, 0.4]])], '#190f0a', null);
    // うろこ: くびから つづく 小さな うろこが、はなさきへ いくほど 大きな 板に なる
    const bits = [];
    for (let k = 0; k < 16; k++) {
      for (let n = 0; n < 11; n++) {
        const a = 6.6 + k * 1.02;
        const b = -6.4 + n * 0.86 + (k % 2) * 0.43 + a * 0.02;
        if (Math.hypot(a - 5.7, b + 1) > 2 && b < 0.24 * a - 0.4) bits.push(q([[a - 0.4, b], [a, b - 0.3], [a + 0.4, b], [a, b + 0.3]]));
      }
    }
    ballFill(ctx, { polys: bits, color: 'rgba(255,240,216,0.075)' });
    // うすい きいろの すじ: はなの あな → 目の 上 → くび。はんたいがわの すじも 上の ふちの ちかくに 細く 見える
    shape(ctx, [...q([[0.7, -1.5], [3, -2.9], [6.4, -3.8], [10, -4.2], [14, -3.6], [18, -2]]), ...neck([[26, 0.34], [32, 0.36], [40, 0.42], [32, 0.52], [26, 0.54]]), ...q([[18, -0.4], [13, -1.9], [9.4, -2.5], [6, -2.2], [3, -1.5], [0.9, -0.7]])], '#e6ca7a', null);
    shape(ctx, q([[2, -3.3], [6, -4.75], [10, -5.8], [13, -6.2], [16, -5.5], [13, -5.8], [10, -5.3], [6, -4.35], [2.6, -3.1]]), 'rgba(214,184,112,0.7)', null);
    // 口の 線と、うわくちびるに ならぶ ねつを かんじる 小さな あな
    stroke(ctx, q([[0.3, 1.6], [3, 2.1], [6, 2.8], [9.6, 3.6], [12.6, 4], [14.4, 3.5]]), 'rgba(40,22,12,0.85)', 0.42);
    for (const [a, b] of [[1.6, 1.15], [2.8, 1.4], [4.1, 1.65]]) oval(ctx, ...q([[a, b]])[0], 0.22, 0.28, 'rgba(60,38,20,0.8)', null);
    // まるみ: あたまの 上の うすい つやと、あごの 下の かげ
    for (const k of [1, 0.7, 0.4]) shape(ctx, q([[5, -4.6], [9, -5 - 0.7 * k], [13, -5 - 0.6 * k], [16, -4.2], [13, -4.9 + 0.5 * k], [9, -5 + 0.6 * k]]), 'rgba(255,240,216,0.05)', null);
    const jaw = low;
    for (const w of [2.4, 1.2]) stroke(ctx, jaw, 'rgba(60,40,24,0.18)', w);
  });
  stroke(ctx, [...low, ...top], '#150c07', 0.42);
  const [[ex, ey], [nx, ny]] = q([[5.7, -1], [1.15, -0.8]]);
  mEye(ctx, ex, ey, 1.4, { iris: '#59391f', pupil: 'slit', pr: 0.55, ring: 'rgba(10,6,4,0.95)' });
  oval(ctx, nx, ny, 0.42, 0.32, '#0e0804', null);
}
// ひかり（左上の 手前から さす やわらかい 光）。画面の 上だけで きめると、まがった ところで 光の むきが かわって
// ビニールの ホースに 見えたので、立体の むきから 明るい 線を もとめる
const BALL_SUN = unit([-0.42, 0.84, 0.34]);
function ballBody() {
  const M = snakeBody({
    ctrl: BALL.ctrl, n: 328, pitch: 0.61, yaw: 0, noseCap: 0.9, upright: 0.07,
    wTab: BALL.size.map(([t, w]) => [t, w]), hTab: BALL.size.map(([t, , h]) => [t, h]),
  });
  const angle = (L) => M.T.map((_, i) => Math.atan2(dot(M.B[i], L), dot(M.Nn[i], L)));
  M.sun = angle(BALL_SUN);
  M.gl = angle(unit(BALL_SUN.map((v, q) => v + M.D[q])));
  // うろこの 列が まきつく 角度（芯に そって たす）
  M.wind = [0];
  for (let i = 1; i < M.N; i++) M.wind.push(M.wind[i - 1] + (M.total / (M.N - 1)) / Math.max(M.W[i], 4) / 1.05);
  const coat = ballCoat(M);
  M.plans = BALL.parts.map(([a, b], k) => ({ rim: BALL.rim[k], ...ballPlan(M, coat, a, b, BALL.parts.slice(k + 1).map(([p, q]) => M.piece(p, q).filter((_, i) => i % 4 === 0))) }));
  return M;
}
const ballPython = {
  group: 'python', level: 2, similar: ['burmesePython'],
  box: [-93, -34, 52, 25],
  draw(ctx) {
    const M = spikeMemo('ball', ballBody);
    // じめんの かげ: からだの すぐ 下は こく、外へ いくほど うすく（1色の かげだと ういて 見えた）
    // 外がわは クイズの 影絵に うつらない うすさに する（こいと、しっぽの 先が かげに うまって 影絵から きえた）
    for (const [grow, alpha] of [[1.04, 0.045], [0.92, 0.05], [0.8, 0.045], [0.6, 0.13]]) groundShade(ctx, M, { dx: 1.6, dz: 0.3, alpha, grow });
    // わの あいだは くらい（白い じめんが のぞくと あなの あいた 輪に 見える）
    shape(ctx, ell(-4, -3, 26, 9, 24), '#140c08', null);
    M.plans.forEach((plan, k) => {
      // 上の からだが 下の からだに おとす かげ。うすい 線を 何本も かさねて ぼかす
      for (const j of BALL.over[k]) {
        within(ctx, M.plans[j].out, () => {
          for (const [w, cut] of [[8.4, 3], [5.6, 2], [3.4, 1], [1.6, 0]]) for (const side of plan.cast) stroke(ctx, side.slice(cut), 'rgba(8,4,2,0.2)', w, false);
        });
      }
      if (k < 2) ballPiece(ctx, M, plan, false); // 切った はしが 上の からだに かくれるので、べつの 紙は いらない
      else layer(ctx, plan.box, (c) => ballPiece(c, M, plan, c !== ctx));
    });
    ballFace(ctx, M);
  },
};
// まるく なった ところ: 玉の はばの 5分の1くらいの ふとさの からだを、むきを かえながら 6本 かさねる（1本の ヘビが まるまった 形）。
// 前は 3分の1も ある ふとい 帯が 玉を まっすぐ よこぎり、外の りんかくも 帯の さかいで V字に くびれて いたので、パンや ふくろ、ツチノコに 見えた。
// 下の 列から じゅんに 描き、上に のる からだの ふちにだけ かげを つける。どの 帯も、上の 帯の 下へ もぐるか、玉の むこうがわへ まわって おわる。
// 玉の りんかく（BALL_OUT）は、からだが ふちへ 出る ところを 1つぶんずつ ふくらませ、さかいめは あさく やわらかく へこませる
// （とがった くびれは ふくろに、まったく でこぼこの ない 線は 毛糸の 玉に 見えた）
const BALL_OUT = [
  [-32.4, -20], [-31, -27], [-28.4, -34], [-23, -40.8], [-15.4, -45], [-8, -48.4], [0.6, -49.8], [9.6, -48.2], [18, -46], [25.6, -40.4], [30.4, -32.6], [32.6, -25.4],
  [34, -18], [32.8, -10], [30.4, -3], [25, 4], [17.6, 9], [8, 12.8], [-3, 13.4], [-14, 11.2], [-23.4, 5.6], [-29, -2.4], [-31.4, -10.6],
];
// 帯の 芯 [右, 下]（おく → 手前）。はしは 玉の 外か、ほかの 帯の 下
const BALL_BANDS = {
  back: [[[-24.6, -3], [-25.4, -17], [-20, -31], [-9, -40], [3, -42], [15, -39.4], [23, -31], [25.8, -19], [24.6, -5]], 541, 0.35],
  inner: [[[9, -28], [7, -22], [5, -14], [6, -4]], 545, 0.3],
  rise: [[[-17, -1], [-19.4, -12], [-17, -24], [-10, -35], [-1, -44.4], [3.4, -51.6]], 548, 0.4],
  over: [[[19, -1], [19.6, -14], [14.6, -25], [4, -31], [-9, -34.4], [-22, -39], [-34, -44]], 543, -0.35],
  low: [[[-34, -9], [-25, 0], [-12, 5.6], [3, 7], [17, 4], [27, -3.6], [34, -13]], 552, 0.4],
  front: [[[-34.8, -22], [-26, -12.6], [-13, -5.4], [2, -2.8], [16, -5.4], [27, -13], [35.6, -23]], 561, 0.4],
};
// 玉の からだの もよう: わきの 大きな まるい まだらを、見えて いる 面の まんなかに たがいちがいに ならべる
// （ふつうの ときの もようを そのまま 使うと、せまい 帯では ふちで 切れて、ほそい すじばかりに 見えた）。大きさ・間・ずれは ふぞろい
function wrapPattern(M, seed) {
  const rnd = seeded(seed);
  const st = M.total / (M.N - 1);
  const list = [];
  for (let u = 2 / st, k = 0; u < M.N; k++) {
    const du = (3.6 + rnd() * 3.6) / st;
    const c = u + du;
    const mid = M.th1[Math.max(0, Math.min(M.N - 1, Math.round(c)))] + PI / 2;
    const sd = k % 2 ? 1 : -1;
    const th = mid + sd * (0.3 + rnd() * 0.3);
    list.push([c, th, du, 0.6 + rnd() * 0.3, (rnd() - 0.5) * 0.7, rnd() < 0.3]);
    // ところどころ ふちへ のびる こぶを つける（どれも まるいと、目玉が ならんで いる ように 見えた）
    if (rnd() < 0.55) list.push([c + (rnd() - 0.5) * du * 1.2, th + sd * 0.55, du * 0.62, 0.5, 0, false]);
    u = c + du + (2.4 + rnd() * 2.8) / st;
  }
  return (c) => {
    const rim = [];
    const gold = [];
    const dots = [];
    list.forEach(([u, th, du, dth, rot, eye], j) => {
      spot(rim, M, u, th, du, dth, '', seed * 10 + j, { jit: 0.24, k: 18, rot });
      spot(gold, M, u, th, Math.max(0.4, du - 0.75 / st), dth - 0.12, '', seed * 10 + j, { jit: 0.24, k: 18, rot });
      if (eye) spot(dots, M, u - du * 0.4, th - 0.14, du * 0.17, 0.14, '', seed * 20 + j * 3, { jit: 0.25, k: 10 });
    });
    fillAll(c, rim, '#dcbc82');
    fillAll(c, gold, '#b98a4e');
    fillAll(c, dots, '#2b1f18');
  };
}
// 帯の 中に かくした あたま: ずんぐりした 洋なし形の よこ顔。目は 高さの まんなか、口の 線と うすい 下あごを 見せる
// （まえは つつの 上に 目を おいたので、目が あたまの 下の ふちに くっつき、さけめから のぞいて いる ように 見えた）
function ballTuckedHead(ctx) {
  const at = headFrame(-14.6, -13.2, -9, 1.26);
  const line = [[21, -3.1], [17, -3.1], [14, -3.7], [11, -4.5], [8, -4.6], [4.6, -4], [1.9, -3], [0.4, -1.8], [0, -0.3], [0.6, 1.6], [2.3, 2.6], [5, 3.3], [8, 3.8], [11, 3.8], [14, 3.4], [17, 3], [21, 3]];
  const head = at(line);
  const mouth = [[0.3, 0.9], [3, 1.3], [6, 1.6], [9, 1.8], [11.4, 1.8], [12.8, 1.5]];
  // あたまが 下の からだに おとす かげ
  for (const w of [4.4, 2.2]) stroke(ctx, head.map(([x, y]) => [x + 0.5, y + 0.9]), 'rgba(8,4,2,0.3)', w);
  shape(ctx, head, '#4a3424', null); // からだより すこし あかるく（同じ 色だと、カードで あたまが 帯に まぎれた）
  within(ctx, head, () => {
    // 下あごの クリーム色は、のどで くびの ちゃいろに すうっと とける（とちゅうで まるく 切ると、舌の ような べつの 板に 見えた）
    const [[jx, jy], [kx, ky]] = at([[9.6, 2.6], [16.4, 2.2]]);
    const jaw = ctx.createLinearGradient(jx, jy, kx, ky);
    jaw.addColorStop(0, '#cdbd98');
    jaw.addColorStop(1, 'rgba(205,189,152,0)');
    shape(ctx, at([...mouth, [15, 1.4], [18, 1.6], [18, 5], [-1, 5]]), jaw, null);
    shape(ctx, at([[0, -0.3], [2.6, 0.2], [5, 0.7], [8, 0.8], [11, 1], ...mouth.slice().reverse()]), '#cbb380', null);
    for (const u of [1.8, 3.4, 5, 6.6, 8.2]) stroke(ctx, at([[u, 0.2 + u * 0.06], [u + 0.1, 1.5 + u * 0.05]]), 'rgba(70,48,28,0.5)', 0.25);
    // 目を とおる こい すじと、はなから 目の 上を とおる うすい きいろの すじ
    shape(ctx, at([[0.4, -1.1], [3, -1.5], [8, -1.5], [14, -0.9], [21, 0], [21, 1.6], [14, 1.2], [10, 0.8], [5, 0.6], [2.4, 0]]), '#170e09', null);
    shape(ctx, at([[0.7, -1.7], [2.8, -2.6], [5.4, -2.9], [9, -2.8], [13, -2], [17, -1.4], [21, -1.2], [21, 0.1], [17, -0.1], [13, -0.7], [9, -1.5], [5.4, -1.9], [2.8, -1.7]]), '#e2c67c', null);
    stroke(ctx, at([[2.2, -2.9], [5, -3.6], [8, -4], [11, -3.9]]), 'rgba(255,240,214,0.16)', 1);
    stroke(ctx, at([[1, 2.4], [5, 3.4], [9, 4], [14, 3.6]]), 'rgba(70,44,20,0.28)', 1);
    stroke(ctx, at(mouth), '#20120a', 0.5);
  });
  stroke(ctx, head, '#120b07', 0.6);
  const [[ex, ey], [nx, ny]] = at([[4.7, -0.8], [1.1, -0.9]]);
  mEye(ctx, ex, ey, 1.45, { iris: '#7a5630', pupil: 'slit', pr: 0.6, ring: 'rgba(8,4,2,0.95)' });
  oval(ctx, nx, ny, 0.42, 0.34, '#0a0503', null);
}
const ballRolled = {
  box: [-34, -51, 35.5, 15.5],
  draw(ctx) {
    const B = spikeMemo('ballBands', () => Object.fromEntries(Object.entries(BALL_BANDS).map(([k, [path, seed, r]]) => [k, { seed, M: snakeBody({
      ctrl: path.map(([x, y]) => [x, 0, y]), n: 60, wTab: [[0, 6.9], [1, 6.9]], hTab: [[0, 6.4], [1, 6.4]], pitch: PI / 2 - 0.02, yaw: 0, roll: () => r, noseCap: 0.1, tipCap: 0.1,
    }) }])));
    // しっぽ: 手前の 帯の 下から 出て、すぐに ほそく なる みじかい しっぽ
    const Tl = spikeMemo('ballAltTail', () => snakeBody({
      ctrl: [[25, -9], [21, -1.6], [13.6, 4.2], [4, 7.4], [-5.6, 8]].map(([x, y]) => [x, 0, y]),
      n: 60, noseCap: 0.1, wTab: [[0, 5.4], [0.3, 4.8], [0.6, 3.4], [0.85, 1.7], [1, 0.6]], hTab: [[0, 5], [0.3, 4.4], [0.6, 3.1], [0.85, 1.6], [1, 0.6]], pitch: PI / 2 - 0.02, yaw: 0, roll: () => 0.3,
    }));
    const skin = { base: '#2b1f18', edge: '#120b07', net: 'rgba(255,235,200,0.08)', netPitch: 0.62, gloss: 0.12, dark: 0.36 };
    // 上に のる からだが おとす かげ: うすい 線を 何本も かさねて ふちを ぼかす（2本だと、まだらの 上に かげの かどが 見えた）
    const drop = (M) => { for (const side of [M.upper, M.lower]) { const p = side.filter((_, i) => i % 6 === 0); for (const w of [7, 5.2, 3.4, 1.8]) stroke(ctx, p, 'rgba(6,3,1,0.19)', w, false); } };
    const band = (k) => {
      if (k !== 'back') drop(B[k].M);
      // おくの くらい 帯（inner）は うろこの あみめが 見えないので 引かない（あみめが 時間の いちばん かかる ところ）
      drawBody(ctx, B[k].M, { ...skin, ...(k === 'inner' ? { net: null } : { paint: wrapPattern(B[k].M, B[k].seed) }) });
    };
    shape(ctx, ell(2.4, 10.4, 27, 4, 30), 'rgba(70,58,44,0.13)');
    shape(ctx, BALL_OUT, '#160e09', null);
    within(ctx, BALL_OUT, () => {
      for (const k of ['back', 'inner', 'rise', 'over', 'low']) band(k);
      drop(Tl);
      drawBody(ctx, Tl, { ...skin, netPitch: 0.8, paint: (c) => { for (const [col, g] of [['#dcbc82', 0.09], ['#b98a4e', 0]]) for (const [u, th, du] of [[15, 0.1, 5.4], [30, -0.1, 5.4], [44, 0, 4]]) spot(c, Tl, u, th, du + g * 9, 0.4 + g, col, 5470 + u, { jit: 0.2, k: 14 }); } });
      band('front');
      // あたま: あごは 手前の 帯に のり、くびは over の 下へ もぐる（over の 内がわの ふちより 左だけに 描く）
      const { M } = B.over;
      const left = M.upper[9][0] < M.lower[9][0] ? M.upper : M.lower;
      within(ctx, [...left.slice(0, 36), [-36, -36, 1], [-36, 14, 1]], () => ballTuckedHead(ctx));
      stroke(ctx, left.slice(0, 36).filter(([, y]) => y < -11.4), skin.edge, 0.6, false);
    });
    volume(ctx, BALL_OUT, { dark: 0.2, wide: 5, light: 0.03 });
    shape(ctx, BALL_OUT, null, '#120b07', 0.7);
  },
};

// ---------- コーンスネーク ----------
// あたま: ひくく 長い たまご形の よこ顔（すこし 上から）。目は 高さの まんなかより 少し 上、はなさきから 3分の1。
// 口の 線は 目の うしろまで のび、上に うすい くちびる、下に クリーム色の 下あご（あたまの 高さの 4分の1くらい）。
// やりの さきの もようは あたまの 上に そって ねかせる（よこから 立てて 見せると、赤い ぼうしに 見えた）。
// あたまの うしろは すきとおらせて くびの つつに つなぐ（切り口の 線を 出さない）
function cornHead(ctx) {
  const at = headFrame(-85, -25.6, -9, 1.06);
  const head = at([
    [0, 0], [0.2, -1.2], [1.2, -2.2], [3.2, -3], [5.8, -3.6], [9, -4], [12, -3.8], [14.6, -3.2], [17, -2.5], [20, -1.4],
    [20, 1.4], [17, 2.2], [14.6, 2.7], [12, 3.2], [9, 3.3], [6, 2.9], [3, 2.3], [1.1, 1.7], [0.2, 0.9],
  ]);
  const [bx] = at([[19, 0]])[0];
  const [fx] = at([[13.6, 0]])[0];
  const skin = ctx.createLinearGradient(fx, 0, bx, 0);
  skin.addColorStop(0, '#d98a4a');
  skin.addColorStop(1, 'rgba(217,138,74,0)');
  shape(ctx, head, skin, null);
  within(ctx, head, () => {
    const mouth = [[0.2, 0.8], [3, 1.25], [6, 1.5], [9, 1.75], [11.4, 1.7], [12.8, 1.5]]; // おわりは あまり 上げない（上げると わらった 口に 見えた）
    // 下あごと のど（くびの うすい おなかへ つづく）
    const pale = ctx.createLinearGradient(fx, 0, bx, 0);
    pale.addColorStop(0, '#f4e8d4');
    pale.addColorStop(1, 'rgba(244,232,212,0)');
    shape(ctx, at([...mouth, [16, 1.5], [21, 1.7], [21, 5], [-1, 5]]), pale, null);
    // 目の 下の うすい うわくちびる
    shape(ctx, at([[0, -0.3], [2.4, 0], [4.4, 0.3], [7, 0.5], [10, 0.5], [12.4, 0.8], ...mouth.slice().reverse()]), '#f0cfa4', null);
    for (const [u, v] of [[2, -0.1], [3.6, 0.1], [5.2, 0.4], [6.8, 0.5], [8.4, 0.6]]) stroke(ctx, at([[u, v], [u + 0.1, v + 1.1]]), 'rgba(110,60,24,0.4)', 0.2);
    for (const u of [2.6, 4.6, 6.6, 8.6]) stroke(ctx, at([[u, 1.6], [u + 0.3, 2.7]]), 'rgba(120,90,60,0.35)', 0.2);
    // まるみ（上に 光、あごの 下に かげ）。もようは この 上に 描いて 色を にごらせない
    stroke(ctx, at([[2, -2.2], [6, -3.1], [9, -3.4], [12, -3.2]]), 'rgba(255,236,206,0.35)', 1);
    stroke(ctx, at([[1, 2.1], [6, 3.1], [9, 3.5], [12, 3.4], [15, 2.9]]), 'rgba(90,50,20,0.2)', 1);
    // やりの さき: 先は 目と 目の あいだ、うしろへ ひろがり、くびで ほそく なって さいしょの もように つながる
    const spear = [[4.2, -2.7, 1], [6.6, -2.4], [9, -1.8], [11.4, -1.3], [13, -1.3], [15, -1.6], [17, -1.5], [18.4, -1.7], [18.2, -2.3], [15, -2.8], [12.4, -3.3], [9.4, -3.5], [6.6, -3.2]];
    shape(ctx, at(spear), '#b3331f', '#1c0c08', 0.34);
    // 目から 口の はしを とおって くびへ のびる 赤い すじ
    shape(ctx, at([[5.6, -1.1], [8, -0.9], [11, -0.4], [14, 0.3], [17, 0.8], [19.4, 1.1, 1], [17, 1.7], [14, 1.7], [11, 1.2], [8, 0.6], [5.6, 0.1]]), '#b3331f', '#1c0c08', 0.3);
    // 赤い もようの 上にも うろこの さかいめと つやを かさねる（べたぬりだと、うろこの ある からだより あたまだけ まんがに 見えた）
    const plates = [[[6.4, -3.7], [7.4, -2.2]], [[9.6, -4], [9.2, -1.6]], [[12.6, -3.8], [12, -1.2]], [[7.4, -1.2], [7.8, 0.8]], [[9.6, -0.9], [10, 1.2]], [[11.8, -0.5], [12, 1.5]]];
    for (const p of plates) stroke(ctx, at(p), 'rgba(60,14,6,0.4)', 0.2);
    for (let u = 13.4; u < 19; u += 0.95) for (const d of [1, -1]) stroke(ctx, at([[u - d * 1.3, -3.4], [u + d * 1.3, 2]]), 'rgba(60,14,6,0.14)', 0.2);
    for (const w of [0.8, 0.45]) stroke(ctx, at([[6.4, -2.75], [8.6, -2.95], [11, -2.8], [14, -2.35], [16.4, -2.1]]), 'rgba(255,200,160,0.16)', w);
    stroke(ctx, at([[7.4, -0.6], [10, -0.25], [13, 0.4], [16, 1]]), 'rgba(255,214,180,0.2)', 0.5);
    stroke(ctx, at(mouth), '#4a1c0c', 0.45);
  });
  stroke(ctx, at([[17, -2.7], [14.6, -3.2], [12, -3.8], [9, -4], [5.8, -3.6], [3.2, -3], [1.2, -2.2], [0.2, -1.2], [0, 0], [0.2, 0.9], [1.1, 1.7], [3, 2.3], [6, 2.9], [9, 3.3], [12, 3.2], [14.6, 2.7], [16.4, 2.4]]), '#4a200c', 0.6);
  const [[ex, ey], [nx, ny]] = at([[5.2, -0.75], [1, -0.9]]);
  mEye(ctx, ex, ey, 1.4, { iris: '#d0582c', pupil: 'round', pr: 0.55, ring: 'rgba(30,10,6,0.9)' });
  oval(ctx, nx, ny, 0.36, 0.3, '#2a0e06', null);
}
const CORN = {
  // 画面の 上の 場所 [x, y]（ほぼ 真上から 見る 立体の つつを つかい、かたむき（roll）で せなか・おなかの 見える 角度を きめる）
  // からだは 丸太の 左の はしから ななめに のばした まえの 4分の1 → 丸太の 上 → 手前の じめんへ おりて ねる まがり → また 丸太の 上 → 右で じめんへ おりる しっぽ。
  // （まえは くびを まっすぐ 立てて あたまを よこに まげたので コブラに、丸太より 高く あがった 輪は 宙に ういて 見えた。
  // 手前の まがりも、下へ 長く たれると 丸太から ぶらさがって 見えたので、じめんに そって よこに ながく ねかせる）。はじめの 点は あたまの うしろ（くび）
  path: [
    [-72.4, -27.6], [-67.2, -28.3], [-62, -27.3], [-56.2, -23.9], [-50.6, -19.4], [-44.6, -14.2], [-37.6, -9], [-30, -5.8], [-22, -5],
    [-14, -4.8], [-7.6, -1.8], [-3, 4.6], [1.6, 11.8], [8.6, 16.2], [17, 16.8], [24.8, 12.8], [30, 4.2], [35.4, -3.8], [43.6, -7], [52, -5.8], [58.8, -1], [63, 6], [66, 12.8], [70.8, 17.2], [77, 19], [84.6, 18.6],
  ],
  // 丸太: よこの はんい、上の ふち、太さ（からだより すこし ふといだけの ひくい 丸太。ふといと、影絵で くびの 長い カメや きょうりゅうに 見えた）
  log: { x0: -40, x1: 73, top: -2, bar: 8.6 },
};
const cornSnake = {
  group: 'colubrid', level: 2, similar: ['japaneseRatSnake', 'coralSnake', 'hognoseSnake'],
  box: [-88, -34, 87, 24],
  draw(ctx) {
    const ramp = (x, x0, x1) => Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    const M = spikeMemo('corn', () => snakeBody({
      ctrl: CORN.path.map(([x, y]) => [x, 0, y]),
      n: 230,
      // くびは あたまよりも どうよりも ほそく、うしろへ すこしずつ ふとく（くびが 急に ふとく なると コブラに 見えた）
      wTab: [[0, 2.8], [0.08, 2.9], [0.16, 3.2], [0.26, 3.7], [0.36, 3.9], [0.75, 3.9], [0.83, 3.1], [0.915, 1.7], [0.97, 0.8], [1, 0.2]],
      hTab: [[0, 2.8], [0.08, 2.9], [0.16, 3.1], [0.26, 3.5], [0.36, 3.7], [0.75, 3.7], [0.83, 3], [0.915, 1.6], [0.97, 0.8], [1, 0.2]],
      noseCap: 0.2,
      pitch: PI / 2 - 0.02,
      yaw: 0,
      roll: (t) => -0.5 - (0.8 + 0.4 * ramp(t, 0, 0.07)) * (1 - ramp(t, 0.18, 0.27)),
    }));

    // 丸太（からだの うしろ）
    const L = CORN.log;
    const y0 = L.top;
    const y1 = L.top + L.bar;
    const p = [[L.x0 + 2, y0 + 0.4], [L.x0 + 14, y0], [0, y0 + 0.5], [26, y0 - 0.2], [L.x1 - 3, y0 + 0.4], [L.x1, y0 + 3], [L.x1 + 0.4, y1 - 3], [L.x1 - 3, y1], [26, y1 + 0.5], [4, y1 - 0.2], [-12, y1 + 0.4], [L.x0 + 2, y1 - 0.2]];
    // かげは、丸太と 手前に ねた からだと しっぽを まとめて 1まい（べつべつに おくと、どこが じめんか わからず、からだが 宙に ういて 見えた）
    const laid = [];
    for (let i = 1, from = -1; i < M.N; i++) {
      const on = M.C[i][2] > y1 - 5 && i < M.N - 1;
      if (on && from < 0) from = i;
      if (!on && from >= 0) {
        laid.push([...M.upper.slice(from, i), ...M.lower.slice(from, i).reverse()].map(([x, y]) => [x + 1.6, y + 2]));
        from = -1;
      }
    }
    fillAll(ctx, [p.map(([x, y]) => [x + 2, y + 2]), ...laid], 'rgba(70,58,44,0.14)');
    shape(ctx, p, vgrad(ctx, y0, y1, ['#c2a884', '#a98c68', '#86694a', '#54402a']), '#3a2616', 0.5);
    within(ctx, p, () => {
      const r = seeded(523);
      for (let k = 0; k < 34; k++) {
        const x = L.x0 + 4 + r() * 104;
        const y = y0 + 1.2 + r() * (L.bar - 2);
        const len = 4 + r() * 11;
        stroke(ctx, [[x, y], [x + len * 0.5, y + (r() - 0.5) * 0.9], [x + len, y + (r() - 0.5) * 0.7]], r() < 0.6 ? 'rgba(48,30,16,0.5)' : 'rgba(214,190,150,0.35)', 0.3 + r() * 0.35);
      }
      // からだが 丸太に おとす かげ（丸太の 外まで のばして、はしを 見せない）
      for (const w of [10, 8, 5]) stroke(ctx, CORN.path.slice(5, 23).map(([x, y]) => [x + 1.6, y + 2.6]), 'rgba(30,18,8,0.2)', w);
    });
    // 左の はしの 切り口（うすい 木の 色と、2本の わ）
    const ex = L.x0 + 2;
    const ey = (y0 + y1) / 2;
    oval(ctx, ex, ey, 2.4, L.bar / 2 - 0.1, '#d2b48a', '#3a2616', 0.5);
    for (const f of [0.66, 0.32]) oval(ctx, ex - 0.1, ey + 0.1, 2.4 * f, (L.bar / 2) * f, 'rgba(0,0,0,0)', 'rgba(120,84,48,0.6)', 0.35);
    drawBody(ctx, M, {
      base: '#d98a4a', edge: '#4a200c', belly: '#f2e8d4', bellyW: 1.15, net: 'rgba(90,40,10,0.18)', netPitch: 0.36, gloss: 0.18, dark: 0.28,
      paint: (c, a, b) => {
        lineStripe(c, M, a, b, PI, 1.75, 'rgba(150,120,90,0.28)');
        const blk = [];
        const red = [];
        const rnd = seeded(521);
        for (let u = 7, k = 0; u < M.N - 6; k++) {
          const w = Math.min(1.1, M.W[Math.round(u)] / 3.5);
          const du = (2.3 + rnd() * 1.1) * (0.35 + 0.65 * w);
          const c0 = u + du;
          const th = (rnd() - 0.5) * 0.16;
          const dth = 0.82 + rnd() * 0.16;
          const rot = (rnd() - 0.5) * 0.24;
          const gap = (1.7 + rnd() * 1.1) * (0.35 + 0.65 * w);
          const sd = 5300 + k;
          // せなかの まんなかが かくれて いても、わきに かかる ところは 見える（もちあげた くびで もようが とぎれない ように）
          if (c0 > a - 5 && c0 < b + 5 && [0, 0.6, -0.6].some((q) => M.seen(Math.min(M.N - 1, Math.round(c0)), th + q, 0.12))) {
            spot(blk, M, c0, th, du + 0.3, dth + 0.1, '', sd, { jit: 0.2, k: 16, rot });
            spot(red, M, c0, th, Math.max(0.3, du - 0.32), dth - 0.1, '', sd, { jit: 0.2, k: 16, rot });
          }
          // わきの 小さな もよう（せなかの もようの あいだ。大きさ・高さ ふぞろい）
          for (const sg of [1, -1]) {
            const r1 = rnd();
            const r2 = rnd();
            const cu = c0 + du + gap * 0.5 + (r1 - 0.5) * 0.8;
            const tv = M.seen(Math.max(0, Math.min(M.N - 1, Math.round(cu))), sg * (1.36 + r2 * 0.2), 0.12);
            if (r2 > 0.12 && tv && cu > a - 3 && cu < b + 3) {
              const s1 = (1.05 + r1 * 0.5) * (0.4 + 0.6 * w);
              spot(blk, M, cu, sg * (1.36 + r2 * 0.2), s1 + 0.3, 0.33, '', sd + 100 * sg, { jit: 0.25, k: 10 });
              spot(red, M, cu, sg * (1.36 + r2 * 0.2), s1 * 0.68, 0.2, '', sd + 100 * sg, { jit: 0.25, k: 10 });
            }
          }
          u = c0 + du + gap;
        }
        fillAll(c, blk, '#1c0c08');
        fillAll(c, red, '#b3331f');
      },
      over: (c, a, b) => {
        const bl = [];
        const rb = seeded(525);
        for (let u = 5, k = 0; u < 62; k++) {
          const du = 1.5 + rb() * 1.1; // 長さを そろえない（そろえると ファスナーや フィルムに 見えた）
          for (const [j, off] of [[0, 0.84], [1, 0.28], [0, -0.28], [1, -0.84]]) {
            const r1 = rb();
            if ((k + j) % 2 && r1 > 0.08 && u > a - 3 && u < b + 3) spot(bl, M, u + (r1 - 0.5) * 0.4, PI + off, du, 0.4, '', 5400 + k * 4 + j, { jit: 0.06, k: 4, rot: PI / 4 });
          }
          u += du * 1.5;
        }
        fillAll(c, bl.map((p) => p.map(([x, y]) => [x, y, 1])), 'rgba(24,18,16,0.92)'); // 角を のこす（まるい 点だと ほねや ファスナーに 見えた）
      },
    });
    cornHead(ctx);
  },
};

// ---------- トビヘビ（パラダイストビヘビ） ----------
const FLY = {
  // 画面で 見た 芯の 場所（あたま → うしろの まがり → 手前の まがり → しっぽ）
  path: [
    [-70, 23], [-63, 21.4], [-56, 18.4], [-49.4, 12.4], [-46, 2], [-45.6, -11], [-42.6, -24], [-34, -35], [-20, -40.4], [-6, -37], [3.4, -26.4],
    [5.4, -12], [2.4, 3], [1.4, 18], [7, 32], [19.6, 39.6], [34, 38], [44, 28], [47.4, 14], [48.6, 0], [53, -11.6], [60.6, -18], [69, -19], [77, -15.4],
  ],
};
// あたま: ひらたく 長い よこ顔（すこし 上から）。くろい 地に ほそい きいろの よこすじ 5本、きみどりの くちびると 下あご。
// つつの 上に 目と 口を おくと、口の 線が 下の りんかくに かさなって 下あごが なくなり、目も 低く なったので、形を 1点ずつ 決める
function flyHead(ctx) {
  const at = headFrame(-72.6, 22.4, -15);
  const top = [[0, 0], [0.2, -1.2], [1.4, -2.3], [3.8, -3.2], [6.6, -3.9], [9.2, -4.2], [11.8, -4.1], [14.2, -3.75], [16.3, -3.8, 1]]; // うしろの はしは くびの つつの ふちに ぴったり あわせる
  const under = [[18.3, 1.9, 1], [16.4, 2.4], [14.2, 3.1], [11.6, 3.8], [8.6, 4.2], [5.4, 3.8], [2.6, 3], [0.9, 2.2], [0.1, 1.1]];
  const head = at([...top, ...under]);
  const mouth = [[0, 0.9], [2.4, 1.5], [5, 2], [8, 2.3], [10.6, 2.1], [12.6, 1.4]];
  const [[fx, fy], [bx, by]] = at([[9, 3], [18, 1.6]]);
  const pale = ctx.createLinearGradient(fx, fy, bx, by); // のどの きみどりは くびの 点々へ すうっと つづく
  pale.addColorStop(0, '#d3da86');
  pale.addColorStop(1, 'rgba(180,196,90,0)');
  shape(ctx, head, '#15170f', null);
  within(ctx, head, () => {
    shape(ctx, at([...mouth, [15, 1.6], [19, 0.6], [21, 5], [-1, 5]]), pale, null);
    shape(ctx, at([[-0.2, 0.1], [2.4, 0.6], [5, 1], [8, 1.2], [10.6, 1.1], ...mouth.slice().reverse()]), '#c2cc62', null);
    for (const u of [2, 3.8, 5.6, 7.4, 9.2]) stroke(ctx, at([[u, 0.5 + u * 0.08], [u + 0.1, 1.5 + u * 0.09]]), 'rgba(40,48,14,0.55)', 0.22);
    for (const u of [3, 5.4, 7.8, 10.2]) stroke(ctx, at([[u, 1.8 + u * 0.05], [u + 0.4, 4.4]]), 'rgba(70,80,30,0.4)', 0.22);
    // よこすじは 上から ほおへ まるみに そって まがり、先で ほそく なる
    for (const [u, w, v] of [[1.9, 0.5, -0.8], [3.4, 0.55, -1.5], [8.8, 0.75, 0.2], [11.4, 0.8, 0.5], [14.2, 0.7, 0.3]]) {
      shape(ctx, at([[u - 0.5, -5.6, 1], [u - 0.1, -3.4], [u + 0.3, -1.8], [u + 0.35, v - 0.3], [u + 0.55, v], [u + 0.3 + w, v - 0.4], [u + w + 0.35, -1.8], [u + w, -3.4], [u + w - 0.3, -5.6, 1]]), '#dccf52', null);
    }
    stroke(ctx, at([[2.4, -2.1], [6, -3.2], [9.6, -3.4], [13, -3.1]]), 'rgba(236,244,206,0.16)', 0.6);
    stroke(ctx, at([[1, 2.4], [5, 3.8], [9, 4.2], [13, 3.6]]), 'rgba(50,60,20,0.3)', 0.9);
    stroke(ctx, at(mouth), '#14160a', 0.42);
  });
  stroke(ctx, at([...top.slice().reverse(), ...under.slice(1).reverse()]), '#0a0b06', 0.55);
  const [[ex, ey], [nx, ny]] = at([[6.2, -0.9], [0.9, -0.5]]);
  mEye(ctx, ex, ey, 1.6, { iris: '#b08a34', pupil: 'round', pr: 0.6, ring: 'rgba(8,8,4,0.95)' });
  oval(ctx, nx, ny, 0.34, 0.28, '#6d7436', null);
}
const flyingSnake = {
  group: 'colubrid', level: 2, similar: ['fourLinedSnake', 'blackMamba'],
  box: [-74, -57, 88, 49],
  draw(ctx) {
    const pitch = 1.02;
    const M = spikeMemo('fly', () => snakeBody({
      ctrl: FLY.path.map(([x, y]) => [x, 0, y / Math.sin(pitch)]),
      n: 260,
      wTab: [[0, 0.6], [0.018, 2.2], [0.036, 3.1], [0.054, 3.4], [0.074, 3.5], [0.11, 3.9], [0.17, 4.9], [0.23, 5.8], [0.3, 6.4], [0.36, 6.5], [0.6, 6.5], [0.68, 6], [0.74, 5], [0.79, 3.7], [0.84, 2.9], [0.89, 2.1], [0.95, 1.2], [1, 0.25]],
      hTab: [[0, 1.4], [0.007, 2], [0.018, 2.6], [0.03, 2.9], [0.042, 2.9], [0.054, 2.7], [0.07, 2.7], [0.11, 2.4], [0.2, 2.2], [0.7, 2.2], [0.77, 2.2], [0.82, 2.2], [0.86, 2], [0.93, 1.4], [1, 0.25]],
      noseCap: 1,
      pitch,
      yaw: 0,
      roll: (t) => -0.5 * (1 - Math.min(1, Math.max(0, (t - 0.05) / 0.05))),
    }));
    const N = M.N;
    // とびだした あとの えだ（右から 出て、小えだに わかれながら 先へ ほそく なる。しっぽとは はっきり はなす）。
    // 葉の ない えだは シカの つのや 小鳥の あしに、みじかい 棒は えんぴつに 見えた。「木から とんだ」と すぐ わかる ように、
    // 小えだの 先にだけ 葉を 数まい つける（ヘビより 目だたない ように、小さく くすんだ みどり）
    const rind = '#3a2818';
    const leaf = (x, y, deg, l) => {
      const c = Math.cos((deg * PI) / 180);
      const q = Math.sin((deg * PI) / 180);
      const at = (u, v) => [x + c * u * l - q * v * l, y + q * u * l + c * v * l];
      shape(ctx, [[...at(0, 0), 1], at(0.2, -0.17), at(0.5, -0.24), at(0.8, -0.13), [...at(1.06, 0.03), 1], at(0.78, 0.15), at(0.48, 0.23), at(0.2, 0.15)], vgrad(ctx, y - l * 0.3, y + l * 0.5, ['#90a86a', '#6d8a4c', '#55713c']), '#36491f', 0.45);
      stroke(ctx, [at(-0.12, 0), at(0.5, -0.01), at(0.96, 0.02)], 'rgba(40,58,24,0.75)', 0.45);
    };
    // えだと 小えだは ふちを ぜんぶ 引いてから、中を まとめて ぬる（わかれめに 線や ぬりのこしが 出ない、ひとつづきの 木に なる）。
    // 右の はしは ぽきっと おれた 切り口（うすく きえる はしは、とちゅうで 描くのを やめた ように 見えた）
    const boughs = [
      snake([[73, -46.4], [66, -40.8], [58.4, -38.4], [51.6, -35.4]], [5, 3.4, 2.2, 0.9], 14).outline,
      snake([[66, -47.6], [58, -52.4], [50.6, -54.4]], [3.8, 2.2, 0.8], 10).outline,
      snake([[86, -49.6], [80, -47.8], [71, -46.4], [60, -47.6], [50, -45.4], [42, -46]], [7.8, 7.4, 6.4, 4.6, 2.6, 0.9], 26).outline,
    ];
    for (const [x, y, deg, l] of [[53.4, -45.6, 118, 9.4], [57.4, -38.4, 78, 8.4]]) leaf(x, y, deg, l);
    const stub = [[85.2, -53, 1], [87.2, -52.2, 1], [86.4, -51, 1], [88, -49.6, 1], [86.6, -48.6, 1], [87.4, -47, 1], [85.6, -45.6, 1], [85, -49, 1]]; // おれた 切り口
    edgeAll(ctx, [...boughs, stub], rind, 1);
    fillAll(ctx, boughs, vgrad(ctx, -55, -36, ['#a08360', '#8a6c4c', '#6f543a']));
    within(ctx, boughs[2], () => {
      stroke(ctx, [[85, -46.4], [72, -43.9], [61, -45.4], [50, -44.2]], 'rgba(48,30,16,0.3)', 2);
      for (const [x, y, l] of [[61, -48.4, 11], [70, -48.6, 13], [66, -46.6, 9], [75, -46.6, 9]]) stroke(ctx, [[x, y], [x + l * 0.5, y - l * 0.02], [x + l, y - l * 0.14]], 'rgba(48,30,16,0.45)', 0.4);
    });
    shape(ctx, stub, '#d2b48a', null);
    for (const [x, y, deg, l] of [[43, -46, 176, 11], [47, -45.4, 214, 9], [51.4, -54.2, 172, 9.6], [52, -35.6, 150, 10]]) leaf(x, y, deg, l);
    drawBody(ctx, M, {
      base: '#15170f', edge: '#0a0b06', belly: '#c6cf7a', bellyW: 0.62, net: null, gloss: 0, dark: 0.06, headEnd: 12,
      paint: (c, a, b) => {
        // うろこ 1まいずつの まんなかの きみどりの 点: 芯に そって ずらして ならべる。わきへ いくほど 大きく（わきは みどりっぽく 見える）
        const rnd = seeded(532);
        const dir = M.T.map((t) => {
          const l = Math.hypot(t[0], t[2] * Math.sin(pitch)) || 1;
          return [t[0] / l, (t[2] * Math.sin(pitch)) / l];
        });
        for (const [lo, hi, color] of [[0, 0.62, '#9db53a'], [0.62, 9, '#b4cc48']]) {
          c.beginPath();
          for (let i = 12, row = 0; i < N - 2; i += 1.32, row++) {
            const w = M.W[Math.round(i)];
            const cols = w > 5.6 ? 6 : w > 4 ? 4 : w > 2.6 ? 3 : 2; // かたがわの 数
            for (let j = -cols; j <= cols; j++) {
              const f = (j + (row % 2 ? 0.5 : 0)) / cols; // はばの 中の 場所（-1〜1）
              if (Math.abs(f) > 0.97) continue;
              const side = Math.abs(f);
              const r = (0.27 + 0.26 * side) * Math.min(1, 0.45 + w / 14) * (0.85 + rnd() * 0.3);
              if (side < lo || side >= hi) continue;
              // からだの むきに 長い ひしがた（まるい 点を ならべると、ビーズの かざりに 見えた）
              const [x, y] = M.Sf(i, Math.asin(f), false);
              const v = dir[Math.round(i)];
              const ax = v[0] * r * 1.6;
              const ay = v[1] * r * 1.6;
              const bx = -v[1] * r * 0.95;
              const by = v[0] * r * 0.95;
              c.moveTo(x + ax, y + ay);
              c.lineTo(x + bx, y + by);
              c.lineTo(x - ax, y - ay);
              c.lineTo(x - bx, y - by);
              c.closePath();
            }
          }
          c.fillStyle = color;
          c.fill();
        }
        // よこへ のびる ところ（上の まがりと 下の まがり）だけ、こちらへ かたむいた ふちに うすい きみどりの おなかが 帯に なって のぞく
        // （リボンの ように ひらたい からだ。まるい つつの かげは つけない）。たてに のびる ところでは すうっと きえる。
        // （まえは たての ところにも 帯を つづけたので、とちゅうで 帯が はんたいの ふちへ うつり、からだが ねじれて 見えた）
        const inner = [];
        const outer = [];
        const seams = [];
        for (let i = 26; i < 214; i++) {
          const p = M.upper[i];
          const q = M.lower[i];
          const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
          const f = (p[1] - q[1]) / l; // ＋ = upper が こちらむき
          const [e, o] = f > 0 ? [p, q] : [q, p];
          const k = Math.min(1, Math.max(0, (Math.abs(f) - 0.3) / 0.6)) * Math.min(1, Math.max(0, i - 40) / 30, (214 - i) / 24);
          const g = 0.2 * k * k * (3 - 2 * k);
          outer.push([e, f > 0]);
          inner.push([e[0] + (o[0] - e[0]) * g, e[1] + (o[1] - e[1]) * g]);
          if (i % 2 && g > 0.05) seams.push([e, inner[inner.length - 1]]);
        }
        let from = 0;
        for (let i = 1; i <= outer.length; i++) {
          if (i < outer.length && outer[i][1] === outer[from][1]) continue;
          const rim = outer.slice(from, i).map(([e]) => e);
          const fold = inner.slice(from, i);
          if (rim.length > 6) {
            stroke(c, fold, 'rgba(4,6,2,0.5)', 1.6, false);
            shape(c, [...rim, ...fold.slice().reverse()].map(([x, y]) => [x, y, 1]), '#bcc873', null);
            stroke(c, fold, 'rgba(20,24,8,0.85)', 0.35, false);
          }
          from = i;
        }
        edgeAll(c, seams, 'rgba(70,80,30,0.55)', 0.3);
        // せなかの まんなかに ならぶ あかい 花の ような もよう: うろこ 2〜5まいぶんの あかい 点の あつまり。
        // 花びらは うろこの ならびに そって おき、大きさ・間・色（赤〜オレンジ）・まい数を かえ、ところどころ となりと くっつける
        // （おなじ 花を おなじ 間で ならべると、ししゅうや シールに 見えた）
        const petals = [];
        const warm = [];
        const dark = [];
        for (let i = 24; i < N * 0.77;) {
          const w = M.W[Math.round(i)];
          const ends = Math.min(1, (i - 14) / 40, (N * 0.84 - i) / 34);
          const s = Math.min(1, w / 8) * (0.62 + 0.24 * ends + rnd() * 0.34);
          const u0 = i + (rnd() - 0.5) * 0.8;
          const th = (rnd() - 0.5) * 0.2;
          const [x, y] = M.Sf(u0, th, false);
          const t = M.T[Math.round(i)];
          const a0 = Math.atan2(t[2] * Math.sin(pitch), t[0]);
          dark.push(ell(x, y, 3.6 * s, 3 * s, 12, a0));
          const few = rnd();
          const spots = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter((_, q) => !(few < 0.16 && q === 0) && !(few > 0.88 && q >= 2));
          if (few > 0.35 && few < 0.44) spots.push([2, rnd() < 0.5 ? 1 : -1]);
          for (const [du, dv] of spots) {
            // うろこの ひしがたの ならび: まえと うしろ・左と 右
            const [px, py] = M.Sf(u0 + du * 1.9 * s + (rnd() - 0.5) * 0.3, th + dv * 0.2 * s + (rnd() - 0.5) * 0.03, false);
            const rr = (1.08 + rnd() * 0.4) * s;
            (rnd() < 0.26 ? warm : petals).push([[px - Math.cos(a0) * rr * 1.16, py - Math.sin(a0) * rr * 1.16], [px - Math.sin(a0) * rr * 0.9, py + Math.cos(a0) * rr * 0.9], [px + Math.cos(a0) * rr * 1.16, py + Math.sin(a0) * rr * 1.16], [px + Math.sin(a0) * rr * 0.9, py - Math.cos(a0) * rr * 0.9]]);
          }
          const close = rnd() < 0.2;
          i += (close ? 4.8 : 6.4 + rnd() * 3.6) * (0.55 + 0.45 * s);
        }
        fillAll(c, dark, '#15170f');
        fillAll(c, petals, '#cc3c22');
        fillAll(c, warm, '#e0692c');
      },
    });
    flyHead(ctx);
  },
};

// ---------- タマゴヘビ（アフリカタマゴヘビ） ----------
// 点の 列（左 → 右 または 右 → 左）の x での 高さ
function edgeAt(pts, x) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    if ((x >= ax && x <= bx) || (x <= ax && x >= bx)) return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
  }
  return Math.abs(x - pts[0][0]) < Math.abs(x - pts[pts.length - 1][0]) ? pts[0][1] : pts[pts.length - 1][1];
}
const EGG = {
  // たまご（まんなか・よこと たての 半径。半分が 口の 外）。外に 出る ほうは すこし ながく とがる（tip）。まるいと ボールや でんきゅうに 見えた
  e: { x: -49, y: 0.4, a: 15, b: 11.6, tip: 17.6 },
  path: [
    [-30, 2.4], [-22, 3.4], [-13.4, 4.8], [-5, 7.4], [4, 9.4], [13.4, 6.6], [23, -1], [34.6, -6.2], [46, -4], [53.4, 4.6], [54.6, 16], [48.6, 26.6], [37, 32.6],
    [23.4, 33.8], [10, 31.4], [-3, 30.4], [-16, 33], [-28, 37], [-38.6, 38],
  ],
};
const eggEatingSnake = {
  group: 'colubrid', level: 2, similar: ['japaneseOddToothSnake', 'hibakari'],
  box: [-69, -18, 60, 42],
  draw(ctx) {
    const M = spikeMemo('egg', () => snakeBody({
      ctrl: EGG.path.map(([x, y]) => [x, 0, y]),
      n: 200,
      wTab: [[0, 4], [0.04, 3.6], [0.08, 3.4], [0.14, 3.4], [0.24, 3.7], [0.4, 3.8], [0.72, 3.8], [0.82, 3], [0.91, 1.7], [0.97, 0.8], [1, 0.2]],
      hTab: [[0, 3.8], [0.04, 3.5], [0.08, 3.1], [0.14, 3.1], [0.24, 3.5], [0.4, 3.6], [0.72, 3.6], [0.82, 2.9], [0.91, 1.6], [0.97, 0.8], [1, 0.2]],
      pitch: PI / 2 - 0.02,
      yaw: 0,
      roll: () => -0.35,
    }));
    const N = M.N;
    const E = EGG.e;
    const base = '#a8927a';
    const edge = '#35281c';
    // じめんの うすい かげ（からだの 下だけ。たまごとは つなげない）
    const off = (i) => Math.min(1, Math.max(0, (i - 34) / 26)); // くびの ほうは かげを だんだん 出す（切り口を 見せない）
    const drop = (side) => side.map(([x, y], i) => [x + 1.6 * off(i), y + 2 * off(i)]).slice(34);
    fillAll(ctx, [[...drop(M.upper), ...drop(M.lower).reverse()]], 'rgba(70,58,44,0.12)');
    drawBody(ctx, M, {
      base, edge, edgeW: 0.55, belly: '#e6dcc8', bellyW: 0.9, net: 'rgba(50,40,30,0.2)', netPitch: 0.4, keel: 'rgba(40,32,24,0.3)', gloss: 0.05, dark: 0.3,
      paint: (c, a, b) => {
        const rnd = seeded(541);
        const dk = [];
        const gap = [];
        for (let u = 29.5, k = 0; u < N - 5; k++) {
          const w = M.W[Math.round(u)] / 3.8;
          const du = (1.7 + rnd() * 1.5) * (0.4 + 0.6 * w);
          const c0 = u + du;
          spot(dk, M, c0, (rnd() - 0.5) * 0.3, du * 1.15, 0.66 + rnd() * 0.3, '', 5410 + k, { jit: 0.24, k: 4, rot: PI / 4 + (rnd() - 0.5) * 0.5 });
          // もようの あいだの うすい すきま
          spot(gap, M, c0 + du + 0.7, 0, 0.6 * w, 0.4, '', 5450 + k, { jit: 0.2, k: 8 });
          // わきの ほそい たての おび
          for (const sg of [1, -1]) if (rnd() > 0.1) spot(dk, M, c0 + (rnd() - 0.5) * 1.6, sg * (1.36 + rnd() * 0.12), 0.55 + rnd() * 0.4, 0.34, '', 5490 + k * 2 + sg, { jit: 0.25, k: 10, rot: sg * 0.2 });
          u = c0 + du + (0.7 + rnd() * 1.5) * (0.4 + 0.6 * w);
        }
        fillAll(c, gap, '#cbb99c');
        fillAll(c, dk, '#4a3524');
      },
    });
    // たまご（しろっぽい クリーム色。よこむきに ねかせる）
    const egg = ell(E.x, E.y, E.a, E.b, 36).map(([x, y]) => (x < E.x ? [E.x + ((x - E.x) * E.tip) / E.a, E.y + (y - E.y) * (1 + (x - E.x) * 0.003)] : [x, y]));
    shape(ctx, egg, rgrad(ctx, E.x - 6, E.y - 5, 23, ['#fdf8ec', '#f3e9d5', '#d5c6a8']), '#8d7d64', 0.5);
    within(ctx, egg, () => oval(ctx, E.x - 9.4, E.y - 4.8, 3.2, 1.4, 'rgba(255,255,255,0.8)', null, 0, -0.5));
    // あご: 小さな あたまが たまごの 上に のり、下あごと くびの かわが たまごを つつむ
    // （前は 口から くびまで まっすぐ ほそく なる じょうごで、おたまや コブラに 見えた。かわは かくれた たまごの 半分に そって まるく はり、
    // たまごの おわり（x = -34）の すぐ うしろで きゅうに ほそい くびに なる）
    const top = [
      [-59.4, -10.4], [-58.6, -12.6], [-54.8, -14.8], [-50, -16.2], [-45.4, -16], [-41.2, -14.4], [-37.4, -11.8], [-34, -8.4], [-31, -4.8], [-28.4, -2.6], [-24.4, -1.2], [-18.6, 0.2], [-13, 1.35],
    ];
    const bottom = [[-13, 8.35], [-19.4, 7.5], [-24.4, 7.6], [-28, 8.5], [-31.6, 10.3], [-35.6, 12.1], [-40.4, 13.4], [-45.6, 13.9], [-50, 13.5], [-53.4, 12.7], [-55.4, 11.9], [-56, 11.2]]; // 下あごは 上あごより ほそく みじかく（おなじ 太さだと スパナや スプーンに 見えた）
    // 口の ふち（上あごの 先 ← 口の かど ← 下あごの 先）。たまごの いちばん ふとい ところを しっかり つつみ、ちょうど 半分が 外に 出る
    const lip = [[-55.4, 10.7], [-54, 10.1], [-51.6, 9.2], [-48.9, 7.1], [-47, 3.8], [-46.4, 0], [-47.4, -4], [-50.2, -7.6], [-54.4, -9.6], [-59, -9.8, 1]];
    const jaw = [...top, ...bottom, ...lip];
    // くちびるが たまごに おとす かげ
    within(ctx, egg, () => shape(ctx, jaw.map(([x, y]) => [x - 1.3, y + 0.5]), 'rgba(90,70,46,0.28)', null));
    // かわ: のびて うすく なった うすい 色。くびへ むけて ふつうの はだの 色に なり、からだの はじまりに ぼかして つなぐ
    shape(ctx, jaw, hgrad(ctx, -60, -13, ['#cfbea2', '#d2c1a6', '#c6b395', '#a8927a', 'rgba(168,146,122,0)']), null);
    within(ctx, jaw, () => {
      // のびた かわの うろこ: たまごの 上では うろこが はなれて ならび、くびへ いくほど つまる
      const yT = (x) => edgeAt(top, x);
      const yB = (x) => edgeAt(bottom, x);
      // 列は くびから 扇形に ひろがり、すきまは たまごの まんなかの 上で いちばん ひろい。大きさ・こさは ふぞろい（そろえると あみや かごに 見えた）。
      // くびの ほうは だんだん うすく して、からだの うろこに つなぐ
      const sc = [[], [], []];
      const fade = [[], [], []];
      const rnd = seeded(546);
      const rows = 9;
      for (let x = -57, col = 0; x < -15; col++) {
        const wide = Math.max(0, Math.min(1, (x < -44 ? 1 : 1 - (x + 44) / 15))); // 1 = たまごの 上、0 = くび
        const y0 = yT(x);
        const y1 = yB(x);
        for (let j = 0; j < rows; j++) {
          const v = Math.min(0.985, Math.max(0.015, (j + (col % 2 ? 0.5 : 0) + (rnd() - 0.5) * 0.22 * wide) / rows));
          const px = x + Math.sin(v * PI) * 2.4 * wide + (rnd() - 0.5) * 0.5;
          const y = y0 + (y1 - y0) * v;
          const h = ((y1 - y0) / rows) * (0.42 - 0.17 * wide) * (0.75 + rnd() * 0.45);
          const w = (0.95 + 0.15 * wide) * (0.75 + rnd() * 0.45);
          // うろこの むきも 列の ひろがりに そわせる
          const sl = (v - 0.5) * 2 * (px > -44 ? Math.max(-1, (yT(px + 1) - yT(px - 1)) / -2) : 0);
          const d = [[px - w, y + w * sl], [px, y - h], [px + w, y - w * sl], [px, y + h]];
          const g = Math.floor(rnd() * 3);
          if (px < -32) sc[g].push(d);
          else if (px < -16) fade[px < -27 ? 0 : px < -22 ? 1 : 2].push(d);
        }
        x += 1.5 + 0.45 * wide;
      }
      sc.forEach((p, k) => fillAll(ctx, p, `rgba(118,94,66,${0.55 + k * 0.17})`));
      fade.forEach((p, k) => fillAll(ctx, p, `rgba(98,78,56,${0.5 - k * 0.17})`));
      // あたま（うろこの つまった かたい ところ）: はなさきから 目の うしろまで。
      // 下あごは のびた かわが うすく かぶさるだけなので、先の ほうだけ すこし こく する。
      // せなかの こげちゃの もようも、のびた かわの 上で うすく つづく。どれも ふちを ぼかす（まるい ふちが のこると、はった 紙に 見えた）
      for (const [x, y, rad, rgb, al] of [[-53, -13.6, 14, '140,124,104', 0.92], [-55, 13.4, 9.5, '140,124,104', 0.42], [-36.6, -12.4, 5.4, '74,53,36', 0.42], [-28.6, -3.4, 5.2, '74,53,36', 0.5]]) {
        shape(ctx, ell(x, y, rad, rad, 24).map(([a, b]) => [Math.max(-66, a), Math.max(-17.5, Math.min(16, b))]), rgrad(ctx, x, y, rad, [al, al * 0.88, al * 0.45, 0].map((q) => `rgba(${rgb},${q})`)), null);
      }
      // 目の うしろの こい すじ
      stroke(ctx, [[-50.8, -12.4], [-46.4, -12.2], [-42.6, -11]], 'rgba(74,58,44,0.6)', 1.1);
      // まるみ（上から 光、下は かげ）
      ctx.fillStyle = vgrad(ctx, -17, 14, ['rgba(255,250,236,0.22)', 'rgba(255,250,236,0.05)', 'rgba(30,20,10,0)', 'rgba(30,20,10,0.32)']);
      ctx.fillRect(-64, -18, 52, 33);
      // 口の ふちの うすい くちびる（たまごと はだの さかいを はっきり させる）
      // はばは 口の 先で ひろく、いちばん ひっぱられる 口の かどで ほそい（どこも おなじ はばだと ゴムの わに 見えた）
      const soft = [1, 1.1, 1, 0.75, 0.5, 0.45, 0.55, 0.9, 1.35, 1.3];
      const rolled = lip.map(([x, y], k) => {
        const l = Math.hypot(x - E.x + 4, y - E.y);
        return [x + ((x - E.x + 4) / l) * soft[k], y + ((y - E.y) / l) * soft[k]];
      });
      shape(ctx, [...lip, ...rolled.reverse()], '#e2d1b9', null);
    });
    stroke(ctx, lip, '#4a3426', 0.7);
    stroke(ctx, [[-59, -9.8], ...top], edge, 0.55); // くびの ところで からだの りんかくに ぴったり かさねる（とちゅうで 止めると つぎめに 見えた）
    stroke(ctx, [...bottom, lip[0]], edge, 0.55);
    // 目（おだやか。たての ひとみ）と はなの あな
    mEye(ctx, -52.4, -12.6, 1.7, { iris: '#a08a5e', pupil: 'slit', pr: 0.5, ring: 'rgba(36,26,16,0.95)' });
    oval(ctx, -57.4, -11.9, 0.42, 0.32, '#2a1e14', null);
    // くびの うしろの「く」: 先は あたまの ほう、同じ 長さの 2本の うでは 後ろへ ひらいて からだの まるみに そう。
    // 色は からだの もようと 同じ こげちゃ。ふちは うろこ 1まいぶんずつ ぎざぎざに する
    // （大きく まっすぐな ふちだと、あとから はった 矢じるしの マークに、白い ふちを つけると 口や きずに 見えた）
    const VEE = { u: 17.4, len: 6.6, wide: 0.84, thick: 3.4 };
    const mid = M.th1[20] + PI / 2; // 見えて いる 半分の まんなか
    const vee = (grow, color) => {
      const arm = (f, sd, g, st) => M.Sf(VEE.u + f * VEE.len + g + st, mid * 0.95 + sd * (VEE.wide * f + grow * 0.12 * f), false);
      const V = [];
      const n = 7;
      const step = (j) => (j % 2 ? 0.3 : -0.3);
      for (let j = n; j >= 0; j--) V.push([...arm(j / n, 1, -grow, step(j)), 1]);
      for (let j = 1; j <= n; j++) V.push([...arm(j / n, -1, -grow, step(j)), 1]);
      for (let j = n; j >= 0; j--) V.push([...arm(j / n, -1, VEE.thick * (1 - 0.3 * (j / n)) + grow, step(j)), 1]);
      for (let j = 1; j <= n; j++) V.push([...arm(j / n, 1, VEE.thick * (1 - 0.3 * (j / n)) + grow, step(j)), 1]);
      shape(ctx, V, color, null);
    };
    within(ctx, M.piece(6, 60), () => {
      vee(0.5, 'rgba(74,53,36,0.35)');
      vee(0, '#4a3524');
    });
  },
};

export const SPECIES = { armadilloLizard, ballPython, cornSnake, flyingSnake, eggEatingSnake };

// 見分けポイントの ばしょ（js/i18n/zukan/herp.js の marks と 同じ じゅんばん。null = 2まいめの 絵だけで 見える）
export const MARK_POINTS = {
  armadilloLizard: [[-26, -11], [2, 34], [30, -28.6], [-46, 11]],
  ballPython: [[11.7, 6.9], [-62.8, 18.2], [-76.2, 14.4], null],
  cornSnake: [[12.4, 16.4], [-74.4, -30.0], [-53.4, -18.6], [-71.7, -27.2]],
  flyingSnake: [[1.6, 27], [26, 42], [-43, -14], [2.9, -1.6]],
  eggEatingSnake: [[-47, 0], [-37, 5], [30, 33.4], [-8.4, 6.2]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵
armadilloLizard.alt = { ...lizardWalking, marks: [[1, -20, -9, 1], [2, 33, 0], [3, 4, 5]] };
ballPython.alt = { ...ballRolled, marks: [[0, -17.4, -4.6], [2, -2.5, -17.7], [3, 11.6, -30]] };
