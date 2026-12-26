// catalog/herp11.js — はちゅうるい・りょうせいるいの ずかん画（v0.51.0 で 足した ぶんの 2つめ。トカゲ 1種・ヘビ 4種）。
// 絵の きまりは herp.js の はじめを 読む。ヘビの つつの 部品と トカゲの 足の 部品は herp8.js から うつした。
//
// なにを もとに したか（どの 種類も、写真とは くらべられなかった。図鑑・動物園・大学の 解説の 文と 下調べの 数字だけで 形と 色を きめた。
// 写真と くらべられる ときが きたら、とくに アルマジロトカゲの しっぽの とげと、タマゴヘビの のびた かわを 見なおす）
// - アルマジロトカゲ: モロクトカゲ（herp6.js）の ぬりかたを もとに、よろいの うろこを 列ごとに かさねる 部品を 新しく 作った。
//   ほんものの まるく なる 姿は タイヤや かざりの わに 見えやすいので、あたまを よこ顔に して、ひらいた 口に しっぽを はさむ ところを 見せ、
//   まえあしと うしろあしを 1本ずつ 外へ、はんたいがわの 2本を わの 内がわへ 出した（4本とも 見える）。どうは しっぽの つけねの 2倍くらいの 太さで、しっぽは 先へ 細く する
// - ボールパイソン: ビルマニシキヘビ（herp3.js）の つつと まだらの 作りかた。長さ ÷ 太さ は 18くらい（ふとめ）。
//   大きい わの 上に 小さい わを のせた 2だんの とぐろ（1つの 山に すると、影絵で カメの こうらに 見えた）。左へ ほそい くびと 小さな あたま、
//   右へ 先の ほそい しっぽが とぐろに そって 出る（先まで ふといと、きれた はしか べつの ヘビに 見えた）。
//   2まいめは 帯が ちがう むきに かさなる 玉から、あたまと しっぽの 先が のぞく
// - コーンスネーク: ジムグリ（herp8.js）の つや。長さ ÷ 太さ は 30くらい（ほっそり）。いちまつの おなかを 見せる ために、
//   まえの 4分の1を 丸太の 先から ななめ上へ のばした（くびを まっすぐ 立てると コブラに 見えた）。からだは 丸太の 上か じめんに かならず のり、
//   まん中が 1か所だけ 手前へ たれる。丸太は からだより すこし ふといだけに して、影絵でも まがりが 見える ように する
// - トビヘビ: 飛んで いる ときの S の 形。からだを ひらたく ひろげるので、ふだんの 長さ ÷ 太さ（30くらい）より ふとく 21くらいに なる。ふとさは くびから 少しずつ かわる（きゅうに ふとく すると、ふくれた からだに 見えた）。
//   くびと しっぽは ひろがらないので ほそい まま。まるい つつの かげは つけず、こちらを むく ふちの 内がわに うすい きみどりの おなかを 帯で 見せる。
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

// あたまの 部品の 位置: i = 芯の 何番め、a = よこの 角度（PI/2 が 真よこ。小さいと 上、大きいと 下）
const headAt = (M, u, a) => M.Sf(u, M.side(Math.round(u)) * a, false);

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
// on = からだの りんかく（つけねの かげは この 中にだけ おとす）。
// つけねは からだの うろこに なじませる（ほそく うすい 線と やわらかい かげだけ）
function armorLeg(ctx, J, toes, seed, edge, dark = 0, on = null) {
  const [hx, hy, hr] = J[J.length - 1];
  const [ax, ay, ar] = J[0];
  const [wx, wy] = J[J.length - 2];
  const { body, tips } = spikeMemo(`leg${seed}`, () => {
    const o = bodyLine(chain(J, 2), { k: 2.2, step: 0.45 });
    const r = spiky(o, (x, y) => Math.hypot(x - wx, y - wy) > 4.4 && Math.hypot(x - hx, y - hy) > hr + 2 && Math.hypot(x - ax, y - ay) > ar * 1.35, { gap: 3.4, h: 1.5, tilt: [0.5, 0.1], base: 0.42, seed });
    return { body: r.pts, tips: r.tips };
  });
  const al = Math.hypot(J[1][0] - ax, J[1][1] - ay);
  const free = (p) => ((p[0] - ax) * (J[1][0] - ax) + (p[1] - ay) * (J[1][1] - ay)) / al > ar * 0.1;
  const i0 = body.findIndex((p, i) => free(p) && !free(body[(i + body.length - 1) % body.length]));
  const turn = body.map((_, i) => body[(Math.max(0, i0) + i) % body.length]);
  const cut = turn.findIndex((p) => !free(p));
  // つけねの まわりの からだに おちる やわらかい かげ
  if (on) within(ctx, on, () => { for (const w of [5, 2.6]) stroke(ctx, [...turn.slice(cut), turn[0]], 'rgba(70,42,12,0.18)', w, false); });
  shape(ctx, body, goldTone(0.46 - dark), null);
  within(ctx, body, () => {
    const rnd = seeded(seed + 3);
    for (let k = 0; k < J.length - 1; k++) {
      const [x0, y0, r0] = J[k];
      const [x1, y1, r1] = J[k + 1];
      const l = Math.hypot(x1 - x0, y1 - y0);
      const [tx, ty] = [(x1 - x0) / l, (y1 - y0) / l];
      const st = k > 1 ? 1.9 : 2.8;
      const scales = [];
      const tones = new Map(); // 色の ちかい うろこは まとめて ぬる（1まいずつ ぬると、あし 4本で おそかった）
      for (let u = k ? 0 : -r0 * 1.5, row = 0; u < l; u += st, row++) {
        const r = r0 + ((r1 - r0) * Math.max(0, u)) / l;
        for (let v = row % 2 ? -1.25 : -1; v <= 1.3; v += 0.5) {
          const x = x0 + tx * u - ty * v * r;
          const y = y0 + ty * u + tx * v * r;
          const lit = 0.54 - dark - (-ty * v * 0.45 + tx * v * 0.89) * 0.22 + (rnd() - 0.5) * 0.12;
          const q = st * 1.35;
          const p = [[x - ty * r * 0.26, y + tx * r * 0.26], [x - ty * r * 0.2 + tx * q * 0.7, y + tx * r * 0.2 + ty * q * 0.7], [x + tx * q, y + ty * q, 1], [x + ty * r * 0.2 + tx * q * 0.7, y - tx * r * 0.2 + ty * q * 0.7], [x + ty * r * 0.26, y - tx * r * 0.26]];
          const tone = goldTone(Math.round(lit * 16) / 16);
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
  stroke(ctx, turn.slice(0, cut < 0 ? turn.length : cut).map(([x, y]) => [x, y, 1]), edge, 0.55, false);
  if (cut > 0) stroke(ctx, [...turn.slice(cut - 1), turn[0]].map(([x, y]) => [x, y, 1]), 'rgba(74,47,18,0.4)', 0.4, false);
}

// まるく なる ところの あたま（よこ顔）。はなさきは 上、ひたいは わの 外（左）、のどは わの 内がわ（右）を むく。
// まえは 真上から 見た あたまを しっぽの 上に のせて いたので、口が 見えず、しっぽの 上に あたまが のって いるだけに 見えた。
// よこ顔なら、ひらいた 口・うわあご・下あごの あいだに しっぽが はさまる ところが ひと目で わかる（からだを ひねって かみつく ので むりの ない 向き）
const ringHeadAt = (() => {
  const o = [-53, 9];
  const dl = Math.hypot(0.1, 1);
  const d = [0.1 / dl, -1 / dl]; // はなさきの むき
  const U = [d[1], -d[0]]; // ひたいの むき（左）
  // a = はなさきの ほうへ、b = ひたいの ほうへ
  return (a, b, c) => {
    const p = [o[0] + d[0] * a + U[0] * b, o[1] + d[1] * a + U[1] * b];
    return c ? [...p, 1] : p;
  };
})();
// 下あごと 口の 中（しっぽより 先に 描く）。口の かど（10, -4.6）で うわあごに つながる
function ringJaw(ctx, edge) {
  const P = ringHeadAt;
  shape(ctx, [P(8, -4), P(20, -1.6), P(30, -2), P(26, -13), P(14, -11)], '#4e2a1c', null);
  const jaw = [P(-6, -4), P(5, -3.4), P(10, -4.8), P(15, -8.4), P(20, -11.4), P(24.6, -13.4), P(26.8, -15), P(26.8, -16.9), P(24, -18.2), P(18, -17.8), P(11, -16.4), P(4, -15), P(-3, -14), P(-9, -14.4)];
  shape(ctx, jaw, goldTone(0.62), null);
  within(ctx, jaw, () => {
    const rnd = seeded(558);
    // のどは うすい 黄色に 黒っぽい まだら
    shape(ctx, [P(-10, -11.4), P(-2, -10.4), P(6, -11.4), P(14, -14), P(22, -16.6), P(28, -17), P(24, -21), P(-10, -20)], '#e2cd98', null);
    for (let k = 0; k < 9; k++) disc(ctx, ...P(k * 2.7 + rnd(), -11.6 - k * 0.72 - rnd() * 1.6), 0.5 + rnd() * 0.45, 'rgba(66,48,28,0.5)');
    for (let k = 0; k < 5; k++) {
      const x = 11.4 + k * 3;
      const y = -5.8 - k * 1.86;
      shape(ctx, [P(x, y + 0.6), P(x + 3, y - 1.3), P(x + 2.4, y - 4.2), P(x - 0.6, y - 2.6)], goldTone(0.72 + (rnd() - 0.5) * 0.1), 'rgba(66,42,14,0.62)', 0.35);
    }
  });
  stroke(ctx, jaw.slice(2), edge, 0.6);
}
// あたま（うわあごから くびまで）。しっぽの 上に 描いて、うわくちびるで しっぽを おさえる
function ringHead(ctx, edge) {
  const P = ringHeadAt;
  const line = [P(-1, 9), P(5, 10.4), P(11, 10.6), P(15, 10), P(18.6, 9), P(23.6, 5.8), P(28.6, 3), P(31.8, 1), P(32.6, -0.8), P(31.4, -2.4), P(27, -2.8), P(21, -2.8), P(15, -3.4), P(10, -4.8)];
  const head = [...line, P(4, -6), P(-1, -6.4), P(-3, 1)];
  shape(ctx, head, goldTone(0.5), null);
  within(ctx, head, () => {
    const rnd = seeded(556);
    const seam = 'rgba(66,42,14,0.62)';
    // ほおの うろこ（うしろへ とがる）
    for (const [a, b] of [[13.4, 2.8], [9, 4], [4.6, 5], [14, -0.6], [9.6, 0.2], [5, 0.8], [11, -3.4], [1, 5.4], [1, 0.8], [1, -3]]) {
      shape(ctx, [P(a + 2.6, b + 2), P(a - 1, b + 2.2), P(a - 3.4, b - 0.2, 1), P(a - 1, b - 2.2), P(a + 2.4, b - 2)], goldTone(0.56 + b * 0.012 + (rnd() - 0.5) * 0.12), seam, 0.35);
    }
    // くちびるの うろこの 列
    for (let k = 0; k < 6; k++) {
      const a = 13.4 + k * 3.1;
      shape(ctx, [P(a, 0.2 - k * 0.08), P(a + 3.1, 0.1 - k * 0.08), P(a + 3.1, -3), P(a, -3.6 + k * 0.12)], goldTone(0.72 + (rnd() - 0.5) * 0.08), seam, 0.35);
    }
    // あたまの 上の 板
    const plates = [
      [[1, 11], [7, 11.4], [8.6, 7.8], [5.6, 6.2], [0, 6.6]], [[7, 11.4], [14.6, 11.4], [14.8, 7.4], [8.6, 7.8]],
      [[14.6, 11.4], [20, 9.4], [19.4, 6.6], [14.8, 7.4]], [[20, 9.4], [25.4, 5.4], [23.6, 3], [19.4, 6.6]], [[25.4, 5.4], [33.4, 1], [31, 0.2], [23.6, 3]],
      [[19.4, 6.6], [23.6, 3], [22.6, 0.6], [20, 1]],
    ];
    for (const p of plates) shape(ctx, p.map(([a, b]) => P(a, b, 1)), goldTone(0.72 + (rnd() - 0.5) * 0.1), seam, 0.4);
  });
  volume(ctx, head, { dark: 0.12, wide: 2, light: 0.04 });
  // うわくちびるが しっぽに おとす かげと、くちびるの 線
  stroke(ctx, line, edge, 0.65);
  stroke(ctx, [P(31.6, -2.6), P(27, -3), P(21, -3), P(15, -3.6), P(10, -4.9), P(8, -4.4)], '#3a1e0c', 1);
  // みみの あな（トカゲの しるし。目の うしろの ほそい くぼみ）
  oval(ctx, ...P(4.4, -1.6), 1.9, 0.85, '#3e2812', goldTone(0.36), 0.4, 0.2);
  // あたまの うしろの とげ（うしろむきに たおれて、くびの さいしょの 列に かさなる）
  for (const [a, b, l, w] of [[0.4, -4.4, 3, 1.7], [-0.4, -1.2, 3.8, 2], [0.4, 2.2, 4.2, 2.1], [-0.2, 5.4, 4, 2], [1.4, 8.4, 3.4, 1.6]]) {
    shape(ctx, [P(a + 3, b), P(a + 1.4, b + w), P(a - l * 0.4, b + w * 0.6), P(a - l, b + (b > 4 ? 1.4 : 0), 1), P(a - l * 0.4, b - w * 0.7), P(a + 1.4, b - w)], goldTone(0.6 + b * 0.01), edge, 0.45);
  }
  // 目: 板の ひさしの 下の、おだやかな こげちゃの 目
  const [ex, ey] = P(17, 4.2);
  const ang = Math.atan2(-1, 0.1);
  oval(ctx, ex, ey, 2.9, 2.1, goldTone(0.3), 'rgba(50,30,10,0.75)', 0.4, ang);
  within(ctx, ell(ex, ey, 2.5, 1.75, 16, ang), () => mEye(ctx, ex, ey, 2.1, { iris: '#6a4220', pupil: 'round', pr: 0.6, ring: 'rgba(24,12,4,0.95)' }));
  stroke(ctx, [P(20.4, 4.8), P(18.6, 6.8), P(15.4, 6.9), P(13.6, 5.2)], '#5a3a18', 0.7);
  oval(ctx, ...P(29.6, 0.9), 0.55, 0.42, '#2e1a08', null);
}
// ---------- アルマジロトカゲ ----------
// まるく なる ところ: 芯は あたまの うしろ（左）→ せなか（手前・下）→ こし（右）→ しっぽ（おく・上）を とおり、左で 口の 中へ 入って、
// 先は 口の よこから わの 内がわへ すこし 出る（まえは 先が あたまの むこうの 外へ 出て、べつの こえだに 見えた）。
// まんなかを あけて おく（うまると ボールに 見える）
const RING = (() => {
  const path = [
    [-53, 6], [-49.6, 14.4], [-40.6, 22.6], [-26, 29], [-9, 32.4], [8, 32.5], [24, 28.5], [36, 20], [43, 8], [43, -6], [36, -18.5], [23, -28],
    [6, -33.4], [-11, -35], [-26, -33.6], [-36.4, -29], [-42, -21], [-43.6, -12], [-42.4, -4], [-37.4, 2.4], [-30, 6],
  ];
  const wTab = [[0, 17], [0.04, 19.4], [0.1, 25.6], [0.17, 30.6], [0.28, 31], [0.36, 26], [0.43, 19], [0.5, 16], [0.62, 13.6], [0.76, 11], [0.86, 8.8], [0.94, 6], [1, 2.2]];
  return { path, wTab };
})();
const armadilloLizard = {
  group: 'girdledLizard', level: 2, similar: ['thornyDevil', 'beardedDragon'],
  box: [-67, -49, 66, 54],
  draw(ctx) {
    const edge = '#4a2f12';
    const A = spikeMemo('ringTube', () => armorTube(RING.path, RING.wTab, 140));
    const { rows, rings, end, inMouth } = spikeMemo('ringRows', () => {
      const plan = armorPlan(A, 551, 0.43, { len: [6.4, 1], k: 8, first: 7, sp: 1.9, out: 2.2, ring: [8.4, 4.4], pins: [5, 4], h: [4, 1.6] });
      // しっぽの うち 口に 入る ところ（下あごの 上に もう いちど 描く）
      const s0 = A.total * 0.84;
      const up = [];
      const dn = [];
      for (let q = s0; q <= A.total; q += 2) {
        up.push(A.at(q, -PI / 2));
        dn.unshift(A.at(q, PI / 2));
      }
      return { ...plan, end: [...up, ...dn], inMouth: plan.rings.filter(([q]) => q > s0 - 6) };
    });
    // からだの 下から 外へ 出る まえあしと うしろあし（かげの 形で「あしの ある 生きもの」と わかる ように、りんかくの 外へ 出す）。
    // はんたいがわの 2本は わの 内がわへ おりたたむ。ふとい 二のうで・ももから 見せて、からだに つながって いる ことを はっきり させる
    armorLeg(ctx, [[-19, 25, 8], [-7, 9.4, 5], [-13, -2, 3.3], [-15.6, -6, 2.8]], [[178, 4.6], [204, 6.4], [228, 7.4], [252, 6.8], [278, 5]], 571, edge, 0.08);
    armorLeg(ctx, [[38, 8, 9], [21, -3.4, 5.6], [12.6, 4.6, 3.6], [8, 6, 3]], [[118, 4.6], [142, 7], [164, 8.2], [186, 7.4], [212, 5]], 572, edge, 0.08);
    armorLeg(ctx, [[-24, 27, 8], [-34.6, 39.6, 5.8], [-45.6, 40, 3.6], [-50, 40, 3.1]], [[134, 5.4], [156, 7.4], [178, 8.2], [200, 7.8], [226, 5.6]], 554, edge);
    armorLeg(ctx, [[36, 14, 9], [51.4, 24, 6.6], [54.8, 35, 3.8], [56.6, 40, 3.3]], [[12, 5.6], [38, 7.8], [62, 9], [86, 8.2], [114, 5.6]], 555, edge);
    ringJaw(ctx, edge); // からだより 先に 描き、のどの うしろを くびの 下に かくす
    sideSpines(ctx, A, rows, 552);
    shape(ctx, A.outline, goldTone(0.3), edge, 0.6);
    tailWhorls(ctx, A, rings.filter((q) => !inMouth.includes(q)), 557, edge);
    armorRows(ctx, A, rows, 553);
    shape(ctx, end, goldTone(0.3), null);
    tailWhorls(ctx, A, inMouth, 559, edge);
    ringHead(ctx, edge);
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
const BALL = (() => {
  // あたま（左の じめん）→ くび → 上の わ（小さい）→ 左で くびの 下を くぐって 下の わ（大きい）→ うしろを まわって 右へ 出る ふとい しっぽ。
  // 前は 上の わが 内がわへ もぐって いたので、まんなかに 目の ような すきまが でき、りんかくも カメの こうらに 見えた。
  // なわを つむ ときの ように 外がわへ おりて いく まきに すると、どの りんかくも べつの からだの 下で おわり、2だんの 形が 影絵に 出る
  const out = [[-87, 1, 32], [-80.4, 1.2, 31], [-73.6, 1, 31.6], [-67, 0.6, 34], [-59, 0.6, 37], [-49, 1.6, 38], [-39.6, 7, 34], [-32, 16, 24], [-26.4, 25, 10]];
  // [角度(度)。180 = 左、270 = おく、360 = 右、450 = 手前, 半径, 高さ]
  for (const [deg, r, y] of [
    [215, 18, 29], [248, 16.2, 27.4], [278, 15.2, 25], [308, 14.6, 23], [340, 14.6, 22], [375, 14.8, 21.4], [410, 15, 20.8], [445, 15.2, 20.4], [480, 16, 19.4], [512, 18, 16.4],
    [545, 21.4, 11.4], [580, 24.4, 6], [615, 26.4, 2], [650, 27.6, 0], [685, 28, 0], [720, 28, 0], [755, 28, 0], [790, 28, 0], [825, 28, 0], [860, 28.6, 0], [890, 30, 0], [920, 31, 0], [950, 32, 0], [980, 33, 0],
  ]) out.push([Math.cos((deg * PI) / 180) * r, y, Math.sin((deg * PI) / 180) * r]);
  const fold = [[-34, -15], [-24, -24], [-15, -26], [-8, -26.6], [-1, -27], [6, -28.6], [12, -31.8], [17, -37], [20, -43]];
  return { fold, ctrl: [...out, [16, 0, -34.6], [30, 0, -31], [42, 0, -23], [49.6, 0, -11], [53, 0, 3], [55, 0, 17], [61, 0, 28], [70, 0, 33]] };
})();
// もよう（ふつうの とき・まるく なった とき 共通）。わきに 大きな きんいろの まだら、せなかに ながい だえん
function ballPattern(M, seed, u0, skip = () => false) {
  const N = M.N;
  const st = M.total / (N - 1);
  const rnd = seeded(seed);
  const list = []; // [u, th, du, dth, rot, 点の 数]
  for (const sg of [1, -1]) {
    let k = 0;
    for (let u = u0 + (sg < 0 ? 5 : 0); u < N * 0.95; k++) {
      const w = Math.min(1, M.W[Math.round(u)] / 12);
      const len = (5.4 + rnd() * 4.6) * (0.45 + 0.55 * w); // 絵の 長さでの はば（半分）
      const du = len / st;
      const c = u + du;
      list.push([c, sg * (1.36 + (rnd() - 0.5) * 0.2), du, 0.5 + rnd() * 0.24, (rnd() - 0.5) * 0.5, rnd() < 0.4 ? 1 + (rnd() < 0.35 ? 1 : 0) : 0]);
      // ところどころ 上へ のびる こぶ（まだらの 形を そろえない）
      if (rnd() < 0.35) list.push([c + (rnd() - 0.5) * du, sg * 0.86, du * 0.5, 0.3, 0, 0]);
      u = c + du + (3.4 + rnd() * 4.4) * (0.4 + 0.6 * w) / st;
    }
  }
  for (let u = u0 + 6; u < N * 0.94;) {
    const du = (4 + rnd() * 7) / st;
    list.push([u + du, (rnd() - 0.5) * 0.24, du, 0.13 + rnd() * 0.1, (rnd() - 0.5) * 0.06, 0]);
    u += du * 2 + (5 + rnd() * 8) / st;
  }
  return (c, a, b) => {
    const rim = [];
    const gold = [];
    const dots = [];
    list.forEach(([u, th, du, dth, rot, n], j) => {
      if (skip(u, th)) return;
      if (u < a - du - 3 || u > b + du + 3) return;
      const r = 0.7 / st;
      spot(rim, M, u, th, du + r * 0.4, dth + 0.05, '', seed * 10 + j, { jit: 0.26, k: 18, rot });
      spot(gold, M, u, th * 0.985, Math.max(0.4, du - r), Math.max(0.05, dth - 0.07), '', seed * 10 + j, { jit: 0.26, k: 18, rot });
      if (n) spot(dots, M, u + du * (n > 1 ? 0.3 : -0.15), th - Math.sign(th) * 0.12, du * 0.17, 0.12, '', seed * 20 + j * 3, { jit: 0.25, k: 10 });
    });
    fillAll(c, rim, '#dcbc82');
    fillAll(c, gold, '#b98a4e');
    fillAll(c, dots, '#2b1f18');
  };
}
// あたま（ふつうの とき・まるく なった とき 共通）: 上は こい ちゃいろ、はなから 目の 上を とおって くびへ のびる うすい きいろの すじ、
// その 下に 目を とおる こい すじ、うわくちびるは うすい 色。口は まっすぐ とじる
function ballHead(ctx, M, k = 1) {
  const sg = M.side(Math.round(5 * k));
  const q = (v) => Math.round(v * k);
  const band = (i0, i1, f0, f1, color) => {
    const top = [];
    const bot = [];
    for (let i = i0; i <= i1; i++) {
      const f = (i - i0) / (i1 - i0);
      top.push(M.S(i, sg * f0(f)));
      bot.push(M.S(i, sg * f1(f)));
    }
    shape(ctx, [...top, ...bot.reverse()], color, null);
  };
  within(ctx, M.piece(0, q(23)), () => {
    band(0, q(12), () => PI / 2 + 0.34, () => PI / 2 + 1, '#e6d6ae');
    band(0, q(21), () => PI / 2 - 0.36, (f) => PI / 2 + 0.34 - 0.1 * f, '#1c120c');
    // うすい きいろの すじ（カードでも 見える ふとさ。くびの ところで 先が ほそく なる）
    band(0, q(22.5), (f) => PI / 2 - 0.8 + 0.1 * f, (f) => PI / 2 - 0.4 - 0.18 * f * f, '#e2c67c');
    for (let j = 0; j < 4; j++) {
      const [x, y] = M.Sf((1.4 + j * 1.3) * k, sg * (PI / 2 + 0.52), false);
      oval(ctx, x, y, 0.3, 0.42, 'rgba(70,48,28,0.6)', null);
    }
  });
  within(ctx, M.piece(0, q(20)), () => stroke(ctx, [0, 2, 4, 6, 8, 10, 12].map((i) => M.S(q(i), sg * (PI / 2 + 0.36))), 'rgba(24,14,8,0.85)', 0.5));
  const [ex, ey] = headAt(M, 4.6 * k, PI / 2 - 0.22);
  mEye(ctx, ex, ey, 1.5, { iris: '#5e4024', pupil: 'slit', pr: 0.6, ring: 'rgba(10,6,4,0.95)' });
  const [nx, ny] = headAt(M, 0.6 * k, PI / 2 - 0.5);
  oval(ctx, nx, ny, 0.5, 0.36, '#0e0804', null);
}
const ballPython = {
  group: 'python', level: 2, similar: ['burmesePython', 'greenAnaconda'],
  box: [-90, -53, 76, 30],
  draw(ctx) {
    const M = spikeMemo('ball', () => snakeBody({
      ctrl: BALL.ctrl,
      n: 320,
      wTab: [[0, 3.6], [0.006, 5.4], [0.016, 8.2], [0.027, 10.2], [0.037, 9.6], [0.046, 6.2], [0.056, 4], [0.075, 3.8], [0.11, 4.9], [0.15, 7.8], [0.2, 11.6], [0.25, 13.4], [0.83, 13.4], [0.88, 11.6], [0.93, 7.8], [0.97, 3.8], [1, 0.7]],
      hTab: [[0, 2.5], [0.006, 3.7], [0.016, 5.2], [0.027, 6.3], [0.037, 6], [0.056, 3.6], [0.075, 3.5], [0.11, 4.5], [0.15, 7], [0.2, 10], [0.25, 11.4], [0.83, 11.4], [0.88, 10], [0.93, 7], [0.97, 3.6], [1, 0.7]],
      noseCap: 1,
      pitch: 0.62,
      yaw: 0,
      upright: 0.07,
      roll: (t) => -0.28 * (1 - Math.min(1, Math.max(0, (t - 0.05) / 0.05))),
    }));
    groundShade(ctx, M, { grow: 0.98 });
    const skin = { base: '#2b1f18', edge: '#120b07', belly: '#e8dcc0', bellyW: 0.6, net: 'rgba(255,235,200,0.06)', netPitch: 0.48, gloss: 0.12, dark: 0.32, headEnd: 14, paint: ballPattern(M, 519, 24, (u, th) => (u > 62 && u < 130 && th > 0.3) || (u > 78 && u < 92)) };
    // おくから じゅんに: うしろを まわる しっぽ → 上の わから おりる ところ → 下の わの 手前 → 上の わの おく
    drawBody(ctx, M, { ...skin, parts: [[230, 319], [120, 172], [166, 236], [58, 93]] });
    // 上の わの 手前: きつい おりかえしの 内がわで りんかくが はだの とちゅうで きれない ように、
    // 1本の なめらかな 線（FOLD。くびの 下から はじまり、右上の りんかくで おわる）で 切りぬいて おくの からだに かさねる
    const fold = [...BALL.fold, [40, -50, 1], [40, 24, 1], [-40, 24, 1], [-40, -14, 1]];
    for (const w of [5, 3]) stroke(ctx, BALL.fold.slice(0, -2), 'rgba(8,4,2,0.25)', w);
    within(ctx, fold, () => drawBody(ctx, M, { ...skin, edge: 'rgba(0,0,0,0)', parts: [[79, 97], [111, 128], [92, 117]] }));
    stroke(ctx, M.upper.slice(80, 128), skin.edge, 0.6);
    stroke(ctx, BALL.fold, skin.edge, 0.6);
    drawBody(ctx, M, { ...skin, parts: [[0, 68]] });
    ballHead(ctx, M);
  },
};
// まるく なった ところ: 玉の りんかく（BALL_OUT）の 中に、けいとの 玉の ように むきの ちがう からだの 帯を 4本 かさねる。
// 前は 1本の つつを 玉の 形に まいて 切り分けたので、切った はしが かどの ある 皮の きれはしに 見え、線も はだの とちゅうで きれた。
// 帯は どれも 玉の 外まで のびる ゆるい 弓なりなので、中の りんかくは かならず 外の りんかくか、上に かさなる 帯に とどいて おわる。
// 玉の りんかくは 帯の さかいめで すこし くびれる（まんまるだと ボールや まめに 見える）
const BALL_OUT = [
  [-30.4, -10.4, 1], [-31.4, -18], [-29.6, -27.6], [-24, -36.8], [-17, -42.4], [-11, -44.6, 1], [-3.6, -48.8], [5, -50.4], [13.4, -48.8], [18.8, -45, 1], [26.4, -39], [31.4, -30], [33.2, -19.6], [32.6, -10.6, 1],
  [34.4, -4.4], [32.6, 3.6], [25.6, 11.2], [15, 15.8], [2, 17.2], [-12, 15.8], [-24, 10.4], [-31.2, 2.6], [-32.8, -4.4],
];
// 帯の 芯 [右, 下]。はしは 玉の 外
const BALL_BANDS = [
  ['inner', [[-34, -6], [-20, -7], [-6, -12], [4, -22], [8, -36]], 541, 0.3],
  ['right', [[-6, -44.8], [2, -42.4], [12, -37], [21, -24], [23, -6], [19.6, 10]], 545, 0.5],
  ['left', [[-18, 13], [-21.6, 4], [-23, -10], [-18, -26], [-6, -38], [8, -44], [16, -45.6]], 548, -0.5],
  ['strap', [[-3, -51.4], [3, -43.6], [10.4, -31], [13.4, -14], [11, 2], [7, 11]], 543, 0.55],
  ['low', [[-37, -0.6], [-27.6, 0.8], [-15, 6], [0, 8.4], [16, 6], [28.6, 0.8], [38, -0.6]], 552, 0.45],
];
const ballRolled = {
  box: [-34, -53, 36.5, 18],
  draw(ctx) {
    const bands = spikeMemo('ballBands', () => BALL_BANDS.map(([k, path, seed, r]) => [k, snakeBody({
      ctrl: path.map(([x, y]) => [x, 0, y]), n: 90, wTab: [[0, 11.4], [1, 11.4]], hTab: [[0, 10], [1, 10]], pitch: PI / 2 - 0.02, yaw: 0, roll: () => r, noseCap: 0.1, tipCap: 0.1,
    }), seed]));
    // あたまと くび（帯の あいだから のぞく）。大きさの 比は ふつうの ときの 絵と 同じ
    const Hd = spikeMemo('ballAltHead', () => snakeBody({
      ctrl: [[-19, 0, -9.4], [-13.4, 0, -11.6], [-7.6, 0, -14.2], [-2, 0, -17.4], [3, 0, -21.2], [7, 0, -24.8]],
      n: 60,
      wTab: [[0, 2.7], [0.07, 4.2], [0.2, 6], [0.36, 7], [0.5, 6.4], [0.64, 4.6], [0.8, 3.8], [1, 4.2]],
      hTab: [[0, 2], [0.07, 2.9], [0.2, 3.9], [0.36, 4.5], [0.5, 4.3], [0.64, 3.6], [0.8, 3.4], [1, 3.8]],
      noseCap: 1,
      pitch: 1.05,
      yaw: 0,
      roll: () => -0.4,
    }));
    const Tl = spikeMemo('ballAltTail', () => snakeBody({
      ctrl: [[37.6, 0, -0.6], [33.4, 0, 2.6], [28.6, 0, 5], [20, 0, 7], [12.6, 0, 6], [7, 0, 3.4]],
      n: 60, noseCap: 0.1, wTab: [[0, 5.8], [0.3, 5.2], [0.6, 4.2], [0.85, 2.3], [1, 0.8]], hTab: [[0, 5.4], [0.3, 4.8], [0.6, 3.8], [0.85, 2.1], [1, 0.8]], pitch: PI / 2 - 0.02, yaw: 0, roll: () => 0.4,
    }));
    const skin = { base: '#2b1f18', edge: '#120b07', net: 'rgba(255,235,200,0.06)', netPitch: 0.36, gloss: 0.12, dark: 0.34 };
    shape(ctx, ell(2.6, 13.6, 28, 4, 30), 'rgba(70,58,44,0.13)');
    shape(ctx, BALL_OUT, '#160e09', null);
    const S = bands.find(([k]) => k === 'strap')[1];
    within(ctx, BALL_OUT, () => {
      for (const [, M, seed] of bands) {
        // 上の 帯が 下の からだに おとす かげ
        for (const w of [6, 3]) for (const side of [M.upper, M.lower]) stroke(ctx, side.filter((_, i) => i % 6 === 0), 'rgba(8,4,2,0.24)', w);
        drawBody(ctx, M, { ...skin, paint: ballPattern(M, seed, 4) });
      }
      // しっぽの 先: 右の むこうから まわって きて、手前の 帯の 上に のる（まるい 玉が ヘビの からだだと、ひと目で わかる ように）
      const tl = Tl.piece(0, Tl.N - 1);
      for (const w of [5, 2.6]) stroke(ctx, tl.map(([x, y]) => [x + 0.5, y + 1.2]), 'rgba(8,4,2,0.3)', w);
      drawBody(ctx, Tl, { ...skin, paint: (c) => { for (const [col, g] of [['#dcbc82', 0.09], ['#b98a4e', 0]]) for (const [u, th, du] of [[10, -0.5, 5.6], [27, 0.4, 6], [42, -0.1, 4]]) spot(c, Tl, u, th, du + g * 9, 0.36 + g, col, 5470 + u, { jit: 0.2, k: 14 }); } });
      // あたま: あごは 下の 帯に のり、くびは strap の 下へ もぐる（strap の 左の りんかくより 左だけに 描く）
      const left = S.upper[45][0] < S.lower[45][0] ? S.upper : S.lower;
      within(ctx, [...left, [-36, 22, 1], [-36, -56, 1]], () => {
        const h = Hd.piece(0, Hd.N - 1);
        for (const w of [5, 2.6]) stroke(ctx, h.map(([x, y]) => [x + 0.6, y + 1]), 'rgba(8,4,2,0.3)', w);
        drawBody(ctx, Hd, { ...skin, headEnd: 34 });
        ballHead(ctx, Hd, 2.3);
        stroke(ctx, left.slice(0, 58), 'rgba(8,4,2,0.4)', 2.4, false);
      });
      stroke(ctx, left.slice(0, 60), skin.edge, 0.6, false);
    });
    volume(ctx, BALL_OUT, { dark: 0.2, wide: 5, light: 0.03 });
    stroke(ctx, [...BALL_OUT, BALL_OUT[0]], '#120b07', 0.7);
  },
};

// ---------- コーンスネーク ----------
// あたま: うえに やりの さきの もよう、目から 口の はしへ あかい すじ（どちらも 黒い ふちどり）
function cornHead(ctx, M) {
  const sg = M.side(6);
  within(ctx, M.piece(0, 28), () => {
    const band = (i0, i1, f0, f1, color) => {
      const top = [];
      const bot = [];
      for (let k = 0; k <= 12; k++) {
        const u = i0 + ((i1 - i0) * k) / 12;
        top.push(M.Sf(u, sg * f0(k / 12), false));
        bot.push(M.Sf(u, sg * f1(k / 12), false));
      }
      shape(ctx, [...top, ...bot.reverse()], color, null);
    };
    band(0, 11, () => PI / 2 + 0.02, () => PI / 2 + 1.1, '#f0dcc0');
    // 目から 口の はしを とおって くびへ のびる 赤い すじ（カードでも 見える ふとさ。くびの とちゅうで ほそく きえる）
    const mid = (f) => PI / 2 - 0.45 + 0.38 * f;
    const w = (f) => (f < 0.55 ? 0.24 : 0.24 - 0.2 * ((f - 0.55) / 0.45));
    band(5, 23.4, (f) => mid(f) - w(f) - 0.13, (f) => mid(f) + w(f) + 0.13, '#1c0c08');
    band(5, 22.6, (f) => mid(f) - w(f), (f) => mid(f) + w(f), '#b3331f');
    // あたまの 上の やりの さき: 先は 目と 目の あいだ、うしろへ ひろがり、くびで ほそく なって さいしょの もように つながる
    const half = (u) => (u < 12 ? 0.05 + ((u - 4) / 8) * 0.6 : u < 16 ? 0.65 - ((u - 12) / 4) * 0.4 : 0.25);
    const spear = (g) => {
      const us = [5.6, 7.6, 10, 12, 13.6, 16, 18.4, 21];
      return [[...M.Sf(4 - g * 2.4, 0, false), 1], ...us.map((u) => M.Sf(u, half(u) + g, false)), ...us.slice().reverse().map((u) => M.Sf(u, -half(u) - g, false))];
    };
    shape(ctx, spear(0.15), '#1c0c08', null);
    shape(ctx, spear(-0.02), '#b3331f', null);
  });
  within(ctx, M.piece(0, 24), () => stroke(ctx, [0, 2, 4, 6, 8, 10, 11.6].map((i) => M.Sf(i, sg * (PI / 2 + 0.12))), 'rgba(50,16,8,0.85)', 0.45));
  const [ex, ey] = headAt(M, 5.6, PI / 2 - 0.52);
  mEye(ctx, ex, ey, 1.4, { iris: '#d0582c', pupil: 'round', pr: 0.55, ring: 'rgba(30,10,6,0.9)' });
  const [nx, ny] = headAt(M, 1, PI / 2 - 0.36);
  oval(ctx, nx, ny, 0.36, 0.3, '#2a0e06', null);
}
const CORN = {
  // 画面の 上の 場所 [x, y]（ほぼ 真上から 見る 立体の つつを つかい、かたむき（roll）で せなか・おなかの 見える 角度を きめる）
  // からだは 丸太の 左の はしから ななめに のばした まえの 4分の1 → 丸太の 上 → 手前の じめんへ たれる まがり → また 丸太の 上 → 右の はしから たれる しっぽ。
  // （まえは くびを まっすぐ 立てて あたまを よこに まげたので コブラに、丸太より 高く あがった 輪は 宙に ういて 見えた。
  // ヘビが えだの 先から つぎの 足場へ のびる ときの ななめの 形に し、からだの どこも 丸太の 上か じめんに のる 高さに した）
  path: [
    [-83, -25.4], [-76.6, -28.4], [-69.8, -30], [-62.6, -29], [-56, -25.4], [-50, -20], [-44, -14.2], [-37.6, -9], [-30, -5.8], [-22, -5],
    [-14, -4.8], [-7, -1.4], [-1.8, 6.4], [3, 15.4], [10.4, 21.4], [19.6, 20.6], [26, 13.4], [30, 4], [35.4, -4], [43.6, -7.2], [52, -5.6], [58.6, -0.4], [62.4, 7], [64.8, 14.8], [69, 21.4], [76, 24.8], [84, 25],
  ],
  // 丸太: よこの はんい、上の ふち、太さ（からだより すこし ふといだけの ひくい 丸太。ふといと、影絵で くびの 長い カメや きょうりゅうに 見えた）
  log: { x0: -40, x1: 73, top: -2, bar: 8.6 },
};
const cornSnake = {
  group: 'colubrid', level: 2, similar: ['japaneseRatSnake', 'coralSnake'],
  box: [-87, -38, 88, 30],
  draw(ctx) {
    const ramp = (x, x0, x1) => Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    const M = spikeMemo('corn', () => snakeBody({
      ctrl: CORN.path.map(([x, y]) => [x, 0, y]),
      n: 230,
      wTab: [[0, 2.1], [0.008, 3], [0.024, 4.3], [0.04, 5], [0.056, 4.7], [0.072, 3.5], [0.09, 3.2], [0.16, 3.6], [0.3, 3.8], [0.76, 3.8], [0.84, 3.1], [0.92, 1.7], [0.97, 0.8], [1, 0.2]],
      hTab: [[0, 1.5], [0.008, 2.2], [0.024, 3.1], [0.04, 3.5], [0.056, 3.4], [0.072, 3], [0.09, 3], [0.16, 3.4], [0.3, 3.6], [0.76, 3.6], [0.84, 3], [0.92, 1.6], [0.97, 0.8], [1, 0.2]],
      noseCap: 1,
      pitch: PI / 2 - 0.02,
      yaw: 0,
      roll: (t) => -0.5 - 0.05 * (1 - ramp(t, 0.05, 0.1)) - 1.2 * ramp(t, 0.075, 0.13) * (1 - ramp(t, 0.24, 0.32)),
    }));

    // 丸太（からだの うしろ）
    const L = CORN.log;
    const y0 = L.top;
    const y1 = L.top + L.bar;
    // 丸太と、手前に たれた からだと しっぽは じめんに ついて いる（うすい かげが ないと、丸太も ヘビも 宙に ういて 見えた）
    shape(ctx, ell((L.x0 + L.x1) / 2 + 1.6, y1 - 0.4, (L.x1 - L.x0) / 2 + 1, 2.4, 30), 'rgba(70,58,44,0.13)', null);
    shape(ctx, ell(15, 24.2, 13, 2.1, 24), 'rgba(70,58,44,0.13)', null);
    shape(ctx, ell(77, 26.4, 9, 1.3, 20), 'rgba(70,58,44,0.13)', null);
    const p = [[L.x0 + 2, y0 + 0.4], [L.x0 + 14, y0], [0, y0 + 0.5], [26, y0 - 0.2], [L.x1 - 3, y0 + 0.4], [L.x1, y0 + 3], [L.x1 + 0.4, y1 - 3], [L.x1 - 3, y1], [26, y1 + 0.5], [4, y1 - 0.2], [-12, y1 + 0.4], [L.x0 + 2, y1 - 0.2]];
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
      for (const w of [10, 8, 5]) stroke(ctx, CORN.path.slice(6, 24).map(([x, y]) => [x + 1.6, y + 2.6]), 'rgba(30,18,8,0.2)', w);
    });
    // 左の はしの 切り口（うすい 木の 色と、2本の わ）
    const ex = L.x0 + 2;
    const ey = (y0 + y1) / 2;
    oval(ctx, ex, ey, 2.4, L.bar / 2 - 0.1, '#d2b48a', '#3a2616', 0.5);
    for (const f of [0.66, 0.32]) oval(ctx, ex - 0.1, ey + 0.1, 2.4 * f, (L.bar / 2) * f, 'rgba(0,0,0,0)', 'rgba(120,84,48,0.6)', 0.35);
    drawBody(ctx, M, {
      base: '#d98a4a', edge: '#4a200c', belly: '#f2e8d4', bellyW: 1.15, net: 'rgba(90,40,10,0.18)', netPitch: 0.36, gloss: 0.18, dark: 0.28, headEnd: 13,
      paint: (c, a, b) => {
        lineStripe(c, M, a, b, PI, 1.75, 'rgba(150,120,90,0.28)', { i0: 14 });
        const blk = [];
        const red = [];
        const rnd = seeded(521);
        for (let u = 23, k = 0; u < M.N - 6; k++) {
          const w = M.W[Math.round(u)] / 3.5;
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
        for (let u = 13, k = 0; u < 74; k++) {
          const du = 1.6 + rb() * 0.4;
          for (const [j, off] of [[0, 0.84], [1, 0.28], [0, -0.28], [1, -0.84]]) {
            const r1 = rb();
            if ((k + j) % 2 && r1 > 0.08 && u > a - 3 && u < b + 3) spot(bl, M, u + (r1 - 0.5) * 0.4, PI + off, du, 0.4, '', 5400 + k * 4 + j, { jit: 0.06, k: 4, rot: PI / 4 });
          }
          u += du * 1.5;
        }
        fillAll(c, bl.map((p) => p.map(([x, y]) => [x, y, 1])), 'rgba(24,18,16,0.92)'); // 角を のこす（まるい 点だと ほねや ファスナーに 見えた）
      },
    });
    cornHead(ctx, M);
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
const flyingSnake = {
  group: 'colubrid', level: 2, similar: ['fourLinedSnake', 'blackMamba'],
  box: [-74, -57, 88, 49],
  draw(ctx) {
    const pitch = 1.02;
    const M = spikeMemo('fly', () => snakeBody({
      ctrl: FLY.path.map(([x, y]) => [x, 0, y / Math.sin(pitch)]),
      n: 260,
      wTab: [[0, 2.1], [0.007, 3.2], [0.018, 4.5], [0.03, 5.6], [0.042, 5.2], [0.054, 4], [0.074, 3.7], [0.1, 4.6], [0.14, 6.1], [0.19, 7.1], [0.25, 7.5], [0.6, 7.5], [0.68, 6.9], [0.74, 5.6], [0.79, 4], [0.84, 2.9], [0.89, 2.1], [0.95, 1.2], [1, 0.25]],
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
    const bark = hgrad(ctx, 40, 85, ['#86694a', '#86694a', '#8f7252', 'rgba(143,114,82,0)']);
    const rind = hgrad(ctx, 40, 85, ['#3a2818', '#3a2818', '#3a2818', 'rgba(58,40,24,0)']);
    const leaf = (x, y, deg, l) => {
      const c = Math.cos((deg * PI) / 180);
      const q = Math.sin((deg * PI) / 180);
      const at = (u, v) => [x + c * u * l - q * v * l, y + q * u * l + c * v * l];
      shape(ctx, [[...at(0, 0), 1], at(0.2, -0.17), at(0.5, -0.24), at(0.8, -0.13), [...at(1.06, 0.03), 1], at(0.78, 0.15), at(0.48, 0.23), at(0.2, 0.15)], vgrad(ctx, y - l * 0.3, y + l * 0.5, ['#90a86a', '#6d8a4c', '#55713c']), '#36491f', 0.45);
      stroke(ctx, [at(-0.12, 0), at(0.5, -0.01), at(0.96, 0.02)], 'rgba(40,58,24,0.75)', 0.45);
    };
    const boughs = [
      snake([[72, -46.4], [65, -41], [57.6, -38.6], [51.6, -35.4]], [4.2, 3, 2, 0.9], 14).outline,
      snake([[64, -48], [57, -52.4], [50.6, -54.4]], [3, 2, 0.8], 10).outline,
      snake([[88.6, -49], [84, -48], [78, -46.9], [71, -46.4], [60, -47.6], [50, -45.4], [42, -46]], [11.4, 10.6, 9, 7, 4.6, 2.6, 0.9], 26).outline,
    ];
    for (const [x, y, deg, l] of [[53.4, -45.6, 118, 9.4], [57.4, -38.4, 78, 8.4]]) leaf(x, y, deg, l);
    for (const o of boughs) shape(ctx, o, bark, rind, 0.5);
    for (const o of boughs.slice(0, 2)) shape(ctx, o, bark, null); // わかれめの 線を けして ひとつづきの 木に する
    within(ctx, boughs[2], () => {
      shape(ctx, [[94, -45], [82, -43], [71, -43.4], [60, -45.6], [50, -44.4], [42, -45.6], [42, -38], [94, -38]], hgrad(ctx, 40, 85, ['rgba(48,30,16,0.28)', 'rgba(48,30,16,0.28)', 'rgba(48,30,16,0.2)', 'rgba(48,30,16,0)']), null);
      for (const [x, y, l] of [[62, -48.4, 12], [70, -48.6, 12], [66, -46.4, 9], [74, -46, 9]]) stroke(ctx, [[x, y], [x + l * 0.5, y - l * 0.02], [x + l, y - l * 0.16]], 'rgba(48,30,16,0.45)', 0.4);
    });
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
            const cols = w > 6.4 ? 6 : w > 4.4 ? 4 : w > 2.6 ? 3 : 2; // かたがわの 数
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
        // こちらを むく ふち（左下むき）に、うすい きみどりの おなかが 帯に なって のぞく（リボンの ように ひらたい からだ。まるい つつの かげは つけない）。
        // 帯は ふちが こちらを むくほど ひろく、むきが かわる ところで すうっと きえる
        // （まえは からだの 外へ ずらした 形で、ずれた りんかくや かげに 見えた。りんかくの 中に おさめ、おなかの うろこの 線を 入れる）
        const inner = [];
        const outer = [];
        const seams = [];
        for (let i = 26; i < 214; i++) {
          const p = M.upper[i];
          const q = M.lower[i];
          const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
          const f = ((p[1] - q[1]) * 0.88 - (p[0] - q[0]) * 0.47) / l; // ＋ = upper が こちらむき
          const [e, o] = f > 0 ? [p, q] : [q, p];
          const k = Math.min(1, Math.max(0, (Math.abs(f) - 0.12) / 0.5)) * Math.min(1, (i - 26) / 24, (214 - i) / 24);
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
          const s = Math.min(1, w / 9) * (0.62 + 0.24 * ends + rnd() * 0.34);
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
    // あたま: くろい 地に ほそい きいろの よこすじ 5本、きみどりの くちびる
    const sg = M.side(5);
    within(ctx, M.piece(0, 22), () => {
      for (const [u, du] of [[2, 0.45], [3.5, 0.5], [8.6, 0.7], [10.8, 0.6], [13.4, 0.7]]) {
        const p = [];
        for (let j = 0; j <= 8; j++) p.push(M.Sf(u + 0.25 * Math.cos((j / 4 - 1) * 1.4), -1.1 + (j / 8) * 2.2, false));
        for (let j = 8; j >= 0; j--) p.push(M.Sf(u + du + 0.25 * Math.cos((j / 4 - 1) * 1.4), -1.1 + (j / 8) * 2.2, false));
        shape(ctx, p, '#e2d654', null);
      }
      const lip = [];
      for (let i = 0; i <= 10; i++) lip.push(M.S(i, sg * (PI / 2 + 0.14)));
      for (let i = 10; i >= 0; i--) lip.push(M.S(i, sg * (PI / 2 + 1)));
      shape(ctx, lip, '#c8d068', null);
    });
    within(ctx, M.piece(0, 20), () => stroke(ctx, [0, 2, 4, 6, 8, 10].map((i) => M.S(i, sg * (PI / 2 + 0.44))), 'rgba(20,22,8,0.85)', 0.4));
    const [ex, ey] = headAt(M, 5.4, PI / 2 - 0.5);
    mEye(ctx, ex, ey, 1.6, { iris: '#b08a34', pupil: 'round', pr: 0.6, ring: 'rgba(8,8,4,0.95)' });
    const [nx, ny] = headAt(M, 0.9, PI / 2 - 0.4);
    oval(ctx, nx, ny, 0.36, 0.3, '#050503', null);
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
    const bottom = [[-13, 8.35], [-19.4, 7.5], [-24.4, 7.6], [-28, 8.6], [-31.6, 10.6], [-35.6, 12.6], [-40.4, 14], [-45.6, 14.6], [-50.6, 14.3], [-55, 13.2], [-57.4, 12.3], [-58.1, 11.4]];
    // 口の ふち（上あごの 先 ← 口の かど ← 下あごの 先）。たまごの いちばん ふとい ところを しっかり つつみ、ちょうど 半分が 外に 出る
    const lip = [[-57.4, 10.9], [-56, 10], [-52.4, 9], [-49, 7], [-47, 3.8], [-46.4, 0], [-47.4, -4], [-50.2, -7.6], [-54.4, -9.6], [-59, -9.8, 1]];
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
      // あたま（うろこの つまった かたい ところ）: はなさきから 目の うしろまで
      const skull = [[-61, -9.6], [-59.6, -13], [-55, -16], [-50, -17.4], [-45, -17.4], [-40.6, -15], [-41.6, -11.6], [-46.4, -9], [-51.6, -8.6], [-56, -9.4]];
      for (const g of [0.9, 0.45, 0]) shape(ctx, skull.map(([x, y]) => [x + (x > -48 ? g : 0), y + (y > -12 ? g : 0)]), 'rgba(146,130,110,0.6)', null);
      // 下あご（ここも うろこの つまった かたい ところ）。のびた かわと 色を わけて、あごが とちゅうで ちぎれて 見えない ように する
      const chin = [[-60, 9.4], [-56, 9.6], [-52, 8.6], [-48.6, 6.8], [-45.6, 7.4], [-44.4, 10.4], [-46, 13], [-50.6, 16], [-60, 15]];
      for (const g of [0.9, 0.45, 0]) shape(ctx, chin.map(([x, y]) => [x + (x > -50 ? g : 0), y - (y < 10 ? g * 0.6 : 0)]), 'rgba(146,130,110,0.38)', null);
      for (const [x, y] of [[-54.6, 9.8], [-51.8, 9.2], [-49.4, 7.8]]) stroke(ctx, [[x, y], [x + 0.9, y + 2]], 'rgba(74,58,44,0.55)', 0.35);
      // せなかの こげちゃの もようは、のびた かわの 上でも うすく つづく（フードを ひろげた コブラと ちがう、ひとつづきの からだに 見せる）
      for (const [p, al] of [
        [[[-39.6, -15], [-36.2, -13], [-33.4, -9.4], [-35.2, -7.6], [-38.4, -9], [-40.4, -11.8]], 0.3],
        [[[-31.4, -7], [-28.8, -4], [-26.4, -1.6], [-27.6, 0.8], [-30.2, -0.6], [-32, -3.6]], 0.42],
      ]) shape(ctx, p, `rgba(74,53,36,${al})`, null);
      // 目の うしろの こい すじ
      stroke(ctx, [[-50.8, -12.4], [-46.4, -12.2], [-42.6, -11]], 'rgba(74,58,44,0.6)', 1.1);
      // まるみ（上から 光、下は かげ）
      ctx.fillStyle = vgrad(ctx, -17, 14, ['rgba(255,250,236,0.22)', 'rgba(255,250,236,0.05)', 'rgba(30,20,10,0)', 'rgba(30,20,10,0.32)']);
      ctx.fillRect(-64, -18, 52, 33);
      // 口の ふちの うすい くちびる（たまごと はだの さかいを はっきり させる）
      stroke(ctx, lip.map(([x, y]) => [x + 0.7, y]), '#e6d6c0', 1.7);
    });
    stroke(ctx, lip, '#4a3426', 0.7);
    stroke(ctx, [[-59, -9.8], ...top], edge, 0.55); // くびの ところで からだの りんかくに ぴったり かさねる（とちゅうで 止めると つぎめに 見えた）
    stroke(ctx, [...bottom, lip[0]], edge, 0.55);
    // 目（おだやか。たての ひとみ）と はなの あな
    mEye(ctx, -52.4, -12.6, 1.7, { iris: '#a08a5e', pupil: 'slit', pr: 0.5, ring: 'rgba(36,26,16,0.95)' });
    oval(ctx, -57.4, -11.9, 0.42, 0.32, '#2a1e14', null);
    // くびの うしろの「く」: 先は あたまの ほう、2本の うでは うしろへ ひらく。
    // からだの もようと 同じ こげちゃに し、すぐ うしろから もようを ならべる（黒い 線に 白い ふちを つけて ひとつだけ おくと、きりきずや 口に 見えた）
    const vee = (u0, len, wide, thick, color) => {
      const arm = (f, sd, g) => M.Sf(u0 + f * len + g, sd * wide * f, false);
      const V = [];
      for (let j = 6; j >= 0; j--) V.push(arm(j / 6, 1, 0));
      for (let j = 1; j <= 6; j++) V.push(arm(j / 6, -1, 0));
      for (let j = 6; j >= 1; j--) V.push(arm(j / 6, -1, thick * (1 - 0.45 * (j / 6))));
      V.push([...arm(0, 1, thick), 1]);
      for (let j = 1; j <= 6; j++) V.push(arm(j / 6, 1, thick * (1 - 0.45 * (j / 6))));
      shape(ctx, V, color, null);
    };
    within(ctx, M.piece(6, 60), () => {
      vee(14.2, 10.4, 1.24, 7.2, 'rgba(203,185,156,0.55)');
      vee(15, 9.8, 1.16, 6, '#4a3524');
    });
  },
};

export const SPECIES = { armadilloLizard, ballPython, cornSnake, flyingSnake, eggEatingSnake };

// 見分けポイントの ばしょ（js/i18n/zukan/herp.js の marks と 同じ じゅんばん。null = 2まいめの 絵だけで 見える）
export const MARK_POINTS = {
  armadilloLizard: [[-43.4, -6], [3.5, 32], [4, -33.4], [40, 12]],
  ballPython: [[5.4, 11.2], [-55, 18.6], [-74.6, 11.8], null],
  cornSnake: [[10, 19.8], [-73.4, -32.2], [-52.4, -18.8], [-66, -27.6]],
  flyingSnake: [[-5.4, 18], [26, 42], [-45, -14], [4.6, -7]],
  eggEatingSnake: [[-47, 0], [-37, 5], [30, 33.4], [-6.4, 6.4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵
armadilloLizard.alt = { ...lizardWalking, marks: [[1, -26.7, -8], [2, 33, 0], [3, 4, 5]] };
ballPython.alt = { ...ballRolled, marks: [[0, 19.4, -21.3], [2, -3.4, -14], [3, 7.4, -33]] };
