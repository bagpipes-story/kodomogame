// catalog/dino9.js — きょうりゅうの ずかん画（v0.44.0。りゅうきゃくるい 3・とさかの ある ちょうきゃくるい 2）
// なかま（GROUPS）・タブ（ORDERS）・描く 部品は dino.js。4本あしの 組み方は dino5.js・dino6.js の りゅうきゃくるい（柱の ような あし）と
// dino7.js の コリトサウルス（ひづめの 手足）を もとに した。同じ 組み方でも、体の 比率・しせい・色は 種類ごとに 決める（かげだけで 見分けられる ように）。
// ほねの 図は ネットの せいげんで 見られなかった ので、比率は 論文の 要約・百科の 文章と、dino5.js〜dino7.js の OKを もらった 絵から 決めた
// （文章だけで たしかめた ことは 種類ごとの 説明に 書く）

import {
  PI, ell, shape, stroke, within, vgrad, lgrad, rgrad, seeded, volume, blob, chain, resample,
} from '../draw.js';
import { G, groundShadow, baseFill, bulge, ikLeg, pebbles, dinoEye, mv, rot } from './dino.js';

// ====================== 部品（この ファイルだけ。もとの ファイルの 部品を うつした もの は その 名前を 書く） ======================

// 4本あしの 足の うらを たいらに（blob の けずる 部品）と、まるい 足。dino5.js の FLAT・padFoot
const FLAT = { p: [[-140, G], [140, G], [140, 80], [-140, 80]], cut: true, k: 0.6 };
const padFoot = (J, rx, ry, dx = -0.6) => ({ e: [J[J.length - 1][0] + dx, G - ry, rx, ry], k: 2.4 });

// 関節の 列 [[x, y, 半径], …] を なめらかな 曲線で こまかく する。dino6.js の smoothJoints
// （関節が あらいと、くびや しっぽの りんかくが だんだんに 波うつ）
function smoothJoints(J, per = 3) {
  const out = [];
  const P = (i) => J[Math.max(0, Math.min(J.length - 1, i))];
  for (let i = 0; i < J.length - 1; i++) {
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      const cr = (j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([cr(0), cr(1), Math.max(0.3, cr(2))]);
    }
  }
  out.push(J[J.length - 1]);
  return out;
}

// blob の りんかくの 長い まっすぐな 辺を こまかく 分ける（なめらかに つなぐ ときの ふくらみを ふせぐ）。dino7.js の evenOut
const evenMemo = new WeakMap();
function evenOut(pts, maxLen = 3) {
  if (evenMemo.has(pts)) return evenMemo.get(pts);
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    out.push(a);
    const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / maxLen);
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / (n + 1), a[1] + ((b[1] - a[1]) * k) / (n + 1)]);
  }
  evenMemo.set(pts, out);
  return out;
}

// くび・しっぽの 芯（関節の 列）から、芯に 直角に f × 半径 だけ はなれた 線。f が ＋なら おなかがわ（下）、−なら せなかがわ（上）
const along = (N, f) => N.map(([x, y, r], i) => {
  const [ax, ay] = N[Math.max(0, i - 1)];
  const [bx, by] = N[Math.min(N.length - 1, i + 1)];
  const l = Math.hypot(bx - ax, by - ay) || 1;
  let nx = -(by - ay) / l;
  let ny = (bx - ax) / l;
  if (ny < 0) { nx = -nx; ny = -ny; }
  const k = typeof f === 'function' ? f(i / (N.length - 1)) : f;
  return [x + nx * r * k, y + ny * r * k];
});

// 芯に そった 色の おび（下がわの うすい 色・上がわの 光）。何まいか かさねて ふちを ぼかす。
// くびと しっぽは たての グラデーション だけだと 高い ところが ぜんぶ せなかの 色に なり、まるみが 出ない ため。両はしは すぼめて きえる
// out = 芯の はじめ（からだがわ）で 外の ふちを さらに 外へ 出す わりあい（くびが からだより 細いと、ふちが からだの 中に のこって 硬い くさびに 見えた）
function softStrip(ctx, N, f0, f1, rgb, alpha, layers = 9, out = 0) {
  const F1 = (t) => f1 * (1 + out * (1 - t) * (1 - t));
  const end = (t) => { const u = Math.min(1, Math.min(t, 1 - t) * 3); return u * u * (3 - 2 * u); };
  for (let i = 0; i < layers; i++) {
    const a = f1 + (f0 - f1) * ((i + 1) / layers);
    const lo = along(N, F1);
    const hi = along(N, (t) => F1(t) + (a - F1(t)) * end(t));
    shape(ctx, [...lo, ...hi.reverse()], `rgba(${rgb},${alpha / layers})`, null);
  }
}

// ふちの ぼけた だえん（おなかの うすい 色・しっぽの すかし）。うすい だえんを 小さく しながら かさねる（少ない まい数だと 木の 年輪の ような すじが 出た）
function softOval(ctx, [x, y, rx, ry, ro], rgb, alpha, n = 16) {
  for (let i = 0; i < n; i++) {
    const k = 1 - (i / n) * 0.75;
    shape(ctx, ell(x, y + ry * (1 - k) * 0.25, rx * k, ry * k, 24, ro), `rgba(${rgb},${(alpha / n) * 1.6})`, null);
  }
}

// むこうがわの あしを こい 色で ぬり、うしろがわに かげ。dino5.js の farFill
function farFill(ctx, shapes, stops, edge, y0 = -10) {
  for (const s of shapes) {
    shape(ctx, s, vgrad(ctx, y0, G, stops), edge, 0.5);
    within(ctx, s, () => stroke(ctx, s.map(([x, y]) => [x + 2, y]), 'rgba(20,16,10,0.2)', 3));
  }
}

// 足の 前の まるい つめ。dino5.js の nails
function nails(ctx, J, n, w, fill = '#4a4434', dx = -0.6) {
  const [x] = J[J.length - 1];
  const x0 = x + dx - (n * w) / 2 - w * 0.9;
  for (let k = 0; k < n; k++) {
    const nx = x0 + k * w * 0.95;
    shape(ctx, [[nx, G], [nx + w * 0.08, G - w * 0.62], [nx + w * 0.5, G - w * 0.86], [nx + w * 0.9, G - w * 0.62], [nx + w, G]], fill, 'rgba(26,22,14,0.7)', 0.4);
  }
}
// りゅうきゃくるいの 足の つめ: まえあしは おやゆびの つめ 1つ（前がわ）、うしろあしは 3つ。dino5.js の sauroNails
function sauroNails(ctx, Q, s = 1, near = '#4a4434', far = '#3e3a2c') {
  for (const [J, f] of [[Q.farF, far], [Q.nearF, near]]) {
    const [x] = J[3];
    shape(ctx, [[x - 3.8 * s, G - 0.8 * s], [x - 4.8 * s, G - 2 * s], [x - 4.2 * s, G - 3.1 * s], [x - 2.8 * s, G - 2.6 * s], [x - 2.6 * s, G - 1 * s]], f, 'rgba(26,22,14,0.7)', 0.35);
  }
  nails(ctx, Q.nearH, 3, 1.7 * s, near);
  nails(ctx, Q.farH, 2, 1.6 * s, far);
}

// あしの まるみ: 芯の すこし 前に 光、うしろの ふちに かげ、関節に まがった しわ
function legForm(ctx, J, { light = '255,250,234', dark = '34,26,16', a = 1 } = {}) {
  const L = J.slice(1);
  const g = (rgb, k) => vgrad(ctx, L[0][1] - L[0][2] * 0.2, L[2][1], [`rgba(${rgb},0)`, `rgba(${rgb},${k})`, `rgba(${rgb},${k})`]); // 上の はしは からだへ きえる
  stroke(ctx, L.map(([x, y, r]) => [x + r * 0.72, y]), g(dark, 0.16 * a), L[0][2] * 0.7);
  stroke(ctx, L.map(([x, y, r]) => [x - r * 0.35, y]), g(light, 0.13 * a), L[0][2] * 0.7);
  for (const [x, y, r] of [J[2], J[3]]) {
    stroke(ctx, [[x - r * 0.8, y - 1.7], [x, y - 0.8], [x + r * 0.8, y - 1.9]], `rgba(${dark},${0.32 * a})`, 0.45);
    stroke(ctx, [[x - r * 0.6, y + 0.6], [x + 0.2, y + 1.3], [x + r * 0.6, y + 0.4]], `rgba(${dark},${0.24 * a})`, 0.4);
  }
}

// きんにくの まるみ（かた・もも）: 右下に やわらかい かげ、左上に 光
function muscle(ctx, x, y, r, { light = '255,252,236', dark = '30,24,14', a = 1 } = {}) {
  bulge(ctx, x + r * 0.42, y + r * 0.42, r, `rgba(${dark},${0.17 * a})`);
  bulge(ctx, x - r * 0.18, y - r * 0.22, r, `rgba(${light},${0.24 * a})`);
}

// 太い しまの 1本（せなかの ふち [x, y] から ang の むきへ len）。左右の ふちを ゆらして ふぞろいに し、先は すきとおって きえる
function band(ctx, rnd, [x, y], ang, len, w0, w1, rgb, alpha) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  const L = [];
  const R = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const w = (w0 + (w1 - w0) * t) / 2;
    L.push(P(-4 + (len + 4) * t, w * (0.86 + rnd() * 0.3)));
    R.push(P(-4 + (len + 4) * t, -w * (0.86 + rnd() * 0.3)));
  }
  const e = P(len + w1 * 0.5, (rnd() - 0.5) * w1 * 0.5);
  const p0 = P(0, 0);
  const p1 = P(len + w1 * 0.5, 0);
  shape(ctx, [...L, e, ...R.reverse()], lgrad(ctx, p0[0], p0[1], p1[0], p1[1], [`rgba(${rgb},${alpha})`, `rgba(${rgb},${alpha})`, `rgba(${rgb},${alpha * 0.85})`, `rgba(${rgb},0)`]), null);
}

// 小さな まだら（area の 中に ふぞろいな だえん）
function specks(ctx, seed, n, [x0, x1], yAt, spread, color, [rx, ry]) {
  const r = seeded(seed);
  for (let k = 0; k < n; k++) {
    const x = x0 + ((k + r() * 1.6 - 0.3) / n) * (x1 - x0); // （よこの 場所は ほぼ 等分に。ぜんぶ でたらめ だと 1か所に かたまって しみに 見えた）
    const y = yAt(x) + ((k * 0.618 + r() * 0.3) % 1) * spread;
    const s = 0.55 + r() * 0.9;
    shape(ctx, ell(x, y, rx * s, ry * s * (0.8 + r() * 0.5), 9, (r() - 0.5) * 0.8), color, null);
  }
}

// ---------- カマラサウルス（真横・左むき・あるく すがた） ----------
// もと: アルゼンチノサウルス（dino6.js）の 柱の あし・たいらな せなか。資料の 数字（1m ≒ 10.5 として 描く）: 全長 15〜18m。
// りゅうきゃくるいと しては くびも しっぽも みじかい（文章で 確認）。どうは たるの ように ふかく、せなかは ほぼ 水平（こしの 上の こぶは ない）。
// まえあしは うしろあしより ほんの すこし みじかい だけ（上うで 1.2m・前うで 0.85m ／ もも 1.5m・すね 1m。比率は 文章からの 推定）。
// あたま（いちばんの しるし）: みじかく 高い 四角い 箱の 形。ひたいは 急に 落ち、はなさきは みじかく きれた ように まるい。下あごが ふかい。
// 目の 前の 高い ところに 大きな はなの あな（はなすじは あなの ところで アーチの ように もりあがる）。目は 頭の うしろよりの 高さの まんなか。
// （はじめは 頭の うしろに 段が あり、白い 平らな かおに 目と はなが よこに ならんで、サルや カメの かおに 見えた。ひたいと くびの せなかを
// 　なめらかに つなぎ、こい 茶色の ぼうしの ような もようを くびから 目の 上まで つづけ、はなさきを 前へ 出した。
// 　それでも まるい 顔の 線だと カメや おもちゃ・子どもの りゅうきゃくるいに 見えたので、はなの アーチ → はなさきの 段 → まっすぐな 口先 と、ほねの 形の 角を つけ、頭を すこし 小さく した）。
// 本物は 全長の 5% くらいだが、小さな カードでも 四角さが 分かる ように 2ばい くらい 大きく した。
// くびとの あいだに はっきり 角を つける（あごの うしろが くびから 下へ 出る）。くびは 太く みじかく 38°くらいで、ゆるい Sの 字に 上げる
// （ブラキオサウルスより ねかせ、アパトサウルスより 立てる）。色: ぞうげ色に、はばの ひろい こい こげ茶の おびを 少しだけ
const camHead = (pts) => mv(rot(pts.map(([x, y]) => [x * 0.98, y * 0.98]), 0, 0, -9), -65.4, -27);
const CAM_HEAD = camHead(resample([
  [5, -1.4], [3, -3.4], [0.6, -5.4], [-2, -7], [-4.8, -7.7], [-7.4, -8.1], [-9.6, -9.1], [-11.8, -9.2], [-13.7, -7.8], [-14.9, -5.4], [-15.7, -3.2], [-17, -1.7],
  [-18.2, 0], [-18.7, 2], [-18.5, 4], [-17.4, 5.7], [-15.4, 6.5], [-12.4, 6.5], [-9, 7], [-5.4, 8.2], [-2, 9.1], [0.6, 8.2], [2.2, 5.2], [4, 2], [5, -1.2],
], 76));
const CAMARA = (() => {
  const nearF = ikLeg([-26, 11, 6], [12.2, 8.8, 4.8], [4.9, 4.4, 4.3], -28.6, 1, 1);
  const farF = ikLeg([-19, 10.6, 5.6], [13, 9.4, 4.8], [4.2, 3.6, 3.6], -13.4, -7, 1);
  const nearH = ikLeg([15, 6, 7.4], [16.6, 10.8, 3.2], [5.3, 4.3, 4.3], 10, -4, -1);
  const farH = ikLeg([19, 5.6, 6.8], [16.6, 10.8, 3.2], [4.8, 3.9, 3.9], 27.6, 8, -1);
  const neck = smoothJoints([[-28, 0.4, 10], [-37.6, -7, 7.7], [-46.4, -13.4, 6.5], [-54.4, -20.4, 5.6], [-62.4, -25.8, 4.6]], 4);
  const tail = smoothJoints([[24, 2.6, 8.8], [38, 3.6, 6.8], [52, 6, 5], [66, 9.4, 3.3], [79, 13.4, 1.9], [90, 16.6, 0.8]], 3);
  return {
    nearF, farF, nearH, farH, neck, tail,
    body: [
      { e: [-20, 5, 12.6, 11.8] }, // むね
      { e: [-2, 5.2, 22, 11.8], k: 9 }, // どう（せなかは 水平）
      { e: [13, 5.8, 12, 10], k: 9 }, // こし（かたと 同じ 高さ）
      { e: [-7, 11.4, 17, 10.6], k: 6 }, // おなか（たる）
      { e: [-25.6, 6, 10, 11.6, -0.2], k: 5 }, // くびの つけね
      ...chain(neck, 1.2),
      { p: CAM_HEAD, k: 1 }, // （とけあう はばを 小さく して、あたまと くびの 角を のこす）
      { c: [12, 4, 10.4, 24, 2.6, 8.8], k: 9 },
      ...chain(tail, 0.6),
      ...chain(nearF, 2.6), padFoot(nearF, 4.8, 2.9),
      ...chain(nearH, 2.6), padFoot(nearH, 5.4, 3.1),
      { e: [nearH[1][0] + 1.4, nearH[1][1] - 7, 7.4, 10.4, -0.12], k: 5 }, // もも
      { e: [nearF[1][0] + 0.4, nearF[1][1] - 4, 5.4, 8.2, 0.05], k: 3 }, // 上うで
      FLAT,
    ],
    far: [...chain(farF, 1.8), padFoot(farF, 4.4, 2.7), ...chain(farH, 1.8), padFoot(farH, 5, 2.9), FLAT],
  };
})();
const camarasaurus = {
  group: 'camara', level: 2, similar: ['brachiosaurus', 'apatosaurus', 'argentinosaurus'],
  box: [-82, -36, 92, 42],
  draw(ctx) {
    const edge = '#3a2c1c';
    const C = CAMARA;
    const ink = '66,42,26';
    groundShadow(ctx, -40, 34);
    farFill(ctx, blob(C.far, { all: true }), ['#86725a', '#786450', '#665442'], edge);
    const body = evenOut(blob(C.body));
    baseFill(ctx, body, ['#cbb88f', '#d8c8a2', '#e6dabb', '#f1e9d2', '#e2d5b6', '#cdbb96']);
    within(ctx, body, () => {
      // くびと しっぽの 下がわの うすい 色と、上がわの 光
      softStrip(ctx, C.neck, -0.1, 1.15, '250,244,226', 0.7);
      softStrip(ctx, C.tail, 0, 1.2, '250,244,226', 0.6);
      // せなかに そった こげ茶（くびから しっぽまで 1つづき）と、そこから わきへ おりる はばの ひろい おび。
      // （はなれた 四角い おびを ならべると、キリンや オカピの もように 見えた。せなかの 色と つなぎ、先を ぼかす）
      softStrip(ctx, C.neck, -0.25, -1.5, ink, 0.86, 12, 0.4);
      softStrip(ctx, C.tail, -0.15, -1.5, ink, 0.8, 12, 0.6);
      shape(ctx, [[-44, -30], [-37, -8], [-28, -1], [-10, 2], [10, 2], [26, 2.4], [36, 3], [40, -12], [0, -20]], vgrad(ctx, -9, 3, [`rgba(${ink},0.74)`, `rgba(${ink},0.44)`, `rgba(${ink},0)`]), null);
      const r = seeded(9101);
      const D = PI / 2;
      for (const [x, y, ang, len, w0, w1, a] of [
        [-35, -11.4, D - 0.45, 13, 12, 6, 0.72],
        [-17, -6.4, D + 0.1, 16, 14, 7, 0.74], [1, -6.2, D, 12, 11, 6, 0.7], [18.4, -5.8, D - 0.06, 16, 15, 8, 0.74],
        [37.6, -4.6, D - 0.12, 10, 12, 6, 0.7], [55, 1.2, D - 0.18, 7, 10, 5.6, 0.68], [70, 7.2, D - 0.2, 4.6, 8, 5, 0.66],
      ]) band(ctx, r, [x, y], ang, len, w0, w1, ink, a);
      // しっぽの 先は こい 色で おわる
      stroke(ctx, [[84, 14.6], [93, 17.6]], `rgba(${ink},0.75)`, 5);
      // おびの あいだの 小さな まだら
      specks(ctx, 9102, 26, [-52, 70], (x) => (x < -26 ? -14 + (-x - 26) * -0.55 : x < 24 ? 3 : 1 + (x - 24) * 0.22), 9, `rgba(${ink},0.24)`, [1.3, 0.8]);
      // まるみ: かた・どう・ももの 光と かげ、おなかの 下がわの かげ
      muscle(ctx, -24, 8, 11, { dark: '78,54,30', a: 1.7 });
      muscle(ctx, 13, 10, 12, { dark: '78,54,30', a: 1.7 });
      bulge(ctx, -5, 0, 14, 'rgba(255,250,232,0.16)');
      ctx.fillStyle = rgrad(ctx, -6, 24, 17, ['rgba(70,50,28,0.3)', 'rgba(70,50,28,0)']);
      ctx.fillRect(-24, 6, 36, 20);
      legForm(ctx, C.nearF);
      legForm(ctx, C.nearH);
      // かたの まえと もものまえの ひだ・くびの しわ（かたちに そった 線）
      stroke(ctx, [[-32, 14], [-29.4, 18], [-28.4, 22]], 'rgba(70,48,26,0.28)', 0.5);
      stroke(ctx, [[7.4, 8], [5.4, 14], [5.6, 20]], 'rgba(70,48,26,0.3)', 0.6);
      for (const [i, w] of [[4, 0.7], [7, 0.6], [10, 0.55]]) {
        const [x, y, q] = C.neck[i];
        stroke(ctx, [[x - q * 0.5, y + q * 0.8], [x + q * 0.1, y + q * 0.45], [x + q * 0.4, y - q * w * 0.1]], 'rgba(70,48,26,0.2)', 0.35);
      }
      // あたま: ひたいは すこし こく、はなさきと あごは うすい。ほおの まるみ、あごの うしろの かげ（くびとの 角）
      const h = (x, y) => camHead([[x, y]])[0];
      // ひたいから くびの せなかへ つづく こい 茶色（下の ふちは 目の 上を 通る。白い かおが べつに 見えない ように）
      const cap = [...camHead([[1, -11], [-9, -12], [-8.8, -8.4], [-6.6, -6.4], [-4.2, -5], [-1.2, -4], [1.8, -2.4], [4.2, -0.4]]), [-57.8, -21.6], [-54.8, -17.6], [-52, -15.2], [-49.6, -15], [-46.8, -15.6], [-42.6, -14.6], [-38, -11.6], [-37, -18], [-46, -26], [-52, -32]];
      shape(ctx, cap, lgrad(ctx, ...h(-12, -7), ...h(0, -3), [`rgba(${ink},0.1)`, `rgba(${ink},0.5)`, `rgba(${ink},0.78)`]), null);
      bulge(ctx, ...h(-3, 3.4), 5, 'rgba(255,250,232,0.4)');
      bulge(ctx, ...h(3.8, 4), 5, 'rgba(70,48,26,0.26)');
      bulge(ctx, ...h(-14.6, 2.6), 3.4, 'rgba(120,86,54,0.26)'); // はなさきは すこし こい
      specks(ctx, 9104, 9, [-78, -66], () => -28, 7, `rgba(${ink},0.16)`, [0.8, 0.5]);
    });
    pebbles(ctx, body, 9103, { dens: 80, r: 0.5, dark: 'rgba(60,40,20,0.2)' });
    volume(ctx, body, { dark: 0.14, wide: 3.4, light: 0.06 });
    shape(ctx, body, null, edge, 0.55);
    // 大きな はなの あな（目の 前の 高い ところ）・口（とじる。くちびるの 線）・目。
    // あなは ななめの ほそながい みぞ に し、下は はだの 色へ きえる（はじめは まるくて 黒く、もう 1つの 大きな 目に 見えた）
    bulge(ctx, ...camHead([[-11.6, -4.6]])[0], 3.6, 'rgba(150,112,76,0.42)');
    const nose = camHead([[-9.3, -7.3], [-10.7, -7.2], [-12.3, -5.8], [-13.6, -3.8], [-14.1, -2.2], [-13.4, -1.7], [-12, -2.7], [-10.4, -4.3], [-9.2, -5.9]]);
    shape(ctx, nose, lgrad(ctx, ...camHead([[-9.6, -7.2]])[0], ...camHead([[-13.8, -1.8]])[0], ['rgba(74,50,34,0.96)', 'rgba(92,66,46,0.92)', 'rgba(140,106,76,0.5)']), null);
    stroke(ctx, camHead([[-9.2, -7.5], [-10.8, -7.5], [-12.6, -6], [-14, -3.8], [-14.6, -2]]), 'rgba(60,42,28,0.55)', 0.4);
    stroke(ctx, camHead([[-13.2, -1.2], [-11.6, -2.2], [-9.8, -4], [-8.7, -5.8]]), 'rgba(255,250,232,0.3)', 0.6);
    // 口は 目の 下まで（くちびるで とじる。すみは 上げも 下げも しない）
    stroke(ctx, camHead([[-18.5, 2.7], [-16, 3.1], [-12.6, 3.2], [-9, 3.7], [-6, 4.4], [-4.2, 4.7]]), 'rgba(46,30,18,0.8)', 0.5);
    const [ex, ey] = camHead([[-4.2, -2.4]])[0];
    // まぶたの 上の ほねの かげと 下の しわ（目を はっきり「目」に する。はなの あなより 先に 目に 入る ように）
    bulge(ctx, ex, ey, 2.8, 'rgba(255,248,226,0.6)');
    for (const w of [2.2, 1.4, 0.7]) stroke(ctx, camHead([[-6.4, -4.1], [-4.4, -4.5], [-2.2, -3.9]]), 'rgba(50,32,18,0.14)', w);
    stroke(ctx, camHead([[-5.8, -0.9], [-4.4, -0.5], [-2.8, -0.9]]), 'rgba(70,48,26,0.26)', 0.35);
    dinoEye(ctx, ex, ey, 1.02, { iris: '#8a6428', brow: 'rgba(50,32,18,0.15)' });
    sauroNails(ctx, C, 1.1, '#5a4a34', '#443828');
  },
};

// ---------- ニジェールサウルス（真横・左むき・したの 草木を たべる すがた） ----------
// もと: アマルガサウルス・ディプロドクス（dino5.js）の まえあしの みじかい 組み方。資料の 数字（1m ≒ 19 として 描く）: 全長 9m。ももの ほね 1m。
// まえあしは うしろあしの 3ぶんの2（文章で 確認）→ こしが いちばん 高く、せなかは かたへ 下がる。くびは りゅうきゃくるいと しては みじかい。
// あたまは 地面の ちかくへ さげる（ふだんの むきは 議論が あるが、したの 葉を たべる ときの すがた なら どの 説でも あてはまる）。
// くち（いちばんの しるし）: はなさきが 頭の うしろより ひろく、前の ふちが まっすぐ。真横からだと その はばが 見えないので、あたまの 先だけ すこし
// こちらへ むけて、そうじきの 口の ように ひろがる 形を 1まいめの かげにも 出した。はは 口の 前の ふちに ならぶ（ほそい 先だけ 見せる）。
// 頭は「ひたい・ほお・下あご・口の すみ」を つけて、くびより はっきり 太く する（つつの 先を 切った だけの 形だと、そうじきの 先そのものに 見えて 生きものに 見えなかった）。
// 色: くろっぽい あおねずみ色（スレート）。クリーム色は かおと おなか だけ（クリーム色の からだの 種類が ほかに 多い ため）
const NIGER_O = [-66, 17.4];
const nigHead = (pts) => {
  const c = Math.cos((62 * PI) / 180);
  const s = Math.sin((62 * PI) / 180);
  // (u, v): u = はなさきの むき（左ななめ下）、v = ＋が ひたいがわ（前・上）、−が のどがわ
  return pts.map((p) => {
    const q = [NIGER_O[0] - c * p[0] - s * p[1], NIGER_O[1] + s * p[0] - c * p[1]];
    if (p.length > 2) q.push(p[2]);
    return q;
  });
};
const NIG_HEAD = nigHead(resample([
  [-3.4, 3.4], [-1.4, 5], [0.8, 6], [3, 6.2], [5, 5.4], [7, 4.2], [9.2, 3.7], [11.2, 4], [12.8, 5], [14.2, 6.4], [15.4, 7], [16.4, 6.6], [16.9, 5],
  [17.1, 2], [17.2, -1.4], [17, -4], [16.4, -5.5], [15.2, -5.9], [13.4, -5.4], [11, -4.9], [8.4, -5], [5.8, -5.9], [3.6, -7], [1.6, -7.2], [0, -6], [-1.6, -4.4], [-3.4, -3.4], [-3.4, 3.4],
], 90));
const NIGER = (() => {
  const nearF = ikLeg([-19.8, 15.2, 5.4], [10, 8.2, 3.6], [4, 3.5, 3.6], -24.6, 4, 1);
  const farF = ikLeg([-15, 15, 5], [10.8, 8.4, 3.6], [3.7, 3.1, 3.2], -9.6, -8, 1);
  const nearH = ikLeg([18, 5.6, 7.4], [16.4, 11, 3.2], [4.8, 3.9, 4], 11, -4, -1);
  const farH = ikLeg([22, 5.2, 6.8], [16.4, 11, 3.2], [4.7, 3.8, 3.7], 30, 9, -1);
  const neck = smoothJoints([[-19, 8.6, 6.8], [-31, 6.8, 5.3], [-43, 6.4, 4.5], [-55, 9, 3.9], [-65, 15.4, 3.6]], 3);
  const tail = smoothJoints([[28, 3.6, 8.4], [41, 5.8, 6.4], [54, 8.8, 4.7], [68, 12.4, 2.9], [82, 15.8, 1.6], [96, 18.2, 0.7]], 3);
  return {
    nearF, farF, nearH, farH, neck, tail,
    body: [
      { e: [-14.8, 10.2, 11, 11.1] }, // むね（ひくい）
      { e: [3, 6.6, 20, 10.4, -0.22], k: 7 }, // どう（こしへ 上がる）
      { e: [16, 5, 12, 10], k: 10 }, // こし（いちばん 高い）
      { e: [-1, 12.2, 15.4, 7.8], k: 6 }, // おなか
      ...chain(neck, 1.6).map((s, i) => (i < 3 ? { ...s, k: 7 } : s)), // （くびは 細く して、かたの 前に くぼみ・むねの 下に 角を のこす。はじめは 太くて、かげが アリクイに 見えた）
      { p: NIG_HEAD, k: 1.6 },
      { c: [18, 4, 9.8, 28, 3.6, 8.4], k: 7 },
      ...chain(tail, 0.6),
      ...chain(nearF, 2.6), padFoot(nearF, 4.5, 2.8),
      ...chain(nearH, 2.6), padFoot(nearH, 5.2, 3.1),
      { e: [nearH[1][0] + 1.6, nearH[1][1] - 7, 7.2, 10.4, -0.14], k: 5 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 1.8), padFoot(farF, 4.1, 2.6), ...chain(farH, 1.8), padFoot(farH, 4.8, 2.9), FLAT],
  };
})();
const nigersaurus = {
  group: 'rebbachi', level: 2, similar: ['amargasaurus', 'diplodocus', 'apatosaurus'],
  box: [-84, -9, 98, 42],
  draw(ctx) {
    const edge = '#1c2126';
    const N = NIGER;
    const slate = '46,55,63';
    const cream = '236,226,202';
    groundShadow(ctx, -34, 37);
    farFill(ctx, blob(N.far, { all: true }), ['#333b42', '#2b3238', '#242a2f'], edge);
    const body = evenOut(blob(N.body));
    baseFill(ctx, body, ['#384149', '#46515a', '#5c676e', '#7c8486', '#6e777b', '#586168']);
    within(ctx, body, () => {
      // くび・しっぽ: 上は こい スレート、下は うすい クリーム
      softStrip(ctx, N.neck, 0.3, -1.3, slate, 0.8, 16, 1.6);
      softStrip(ctx, N.neck.slice(1), -0.35, 1.3, cream, 1, 26, 1.1);
      softStrip(ctx, N.tail, 0.1, 1.2, cream, 0.5);
      // おなかの クリーム色（どうの 下の ふちに そう。わきへ ぼかす）
      softOval(ctx, [-3, 23.6, 24, 11, -0.12], cream, 0.9);
      // せなかの ふちに ふぞろいな こい まだら と、わきの うすい 点
      specks(ctx, 9201, 30, [-30, 76], (x) => (x < 14 ? 2 - x * 0.24 : -4 + (x - 14) * 0.24), 7, 'rgba(18,24,30,0.3)', [2.6, 1.3]);
      specks(ctx, 9202, 26, [-36, 60], (x) => (x < 14 ? 9 - x * 0.2 : 4 + (x - 14) * 0.2), 9, 'rgba(214,214,204,0.16)', [1, 0.7]);
      // まるみ
      muscle(ctx, -20, 14, 9.6, { dark: '14,18,22', a: 1.3 });
      muscle(ctx, 17, 9, 12, { dark: '14,18,22', a: 1.3 });
      bulge(ctx, -1, 2, 13, 'rgba(230,240,246,0.14)');
      // （おなかの クリーム色が あしに かからない ように、あしは スレートを かさねる）
      for (const J of [N.nearF, N.nearH]) {
        for (let i = 0; i <= 12; i++) {
          const t = (i / 12) * 2.99;
          const [p, q] = [J[Math.floor(t)], J[Math.floor(t) + 1]];
          const u = t % 1;
          bulge(ctx, p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 8, `rgba(${slate},0.3)`);
        }
      }
      legForm(ctx, N.nearF, { dark: '16,20,24', light: '236,240,240' });
      legForm(ctx, N.nearH, { dark: '16,20,24', light: '236,240,240' });
      stroke(ctx, [[10, 10], [8, 15], [8.4, 21]], 'rgba(16,20,24,0.32)', 0.6);
      stroke(ctx, [[-28, 15], [-26, 19], [-25.4, 23]], 'rgba(16,20,24,0.25)', 0.5);
      // あたま: ひたいは スレート、はなさきと ほおは クリーム
      const h = (u, v) => nigHead([[u, v]])[0];
      const [a, b] = [h(-5, 0), h(15, 0)];
      shape(ctx, nigHead([[-5, 9], [18, 9], [18, -8], [-5, -8]]), lgrad(ctx, ...a, ...b, [`rgba(${cream},0)`, `rgba(${cream},0.16)`, `rgba(${cream},0.5)`, `rgba(${cream},0.74)`]), null);
      specks(ctx, 9205, 20, [-78, -62], (x) => 10 - (x + 62) * 0.6, 10, `rgba(${slate},0.26)`, [0.8, 0.55]); // ひたいから はなさきへ、からだと 同じ 色の まだら（頭だけ 白いと、べつの 物を つけた ように 見えた）
      // ほお: あごの つけねの まるみ と、目の 前の くぼみ（頭の ほねの 形。つつの ような 頭だと、そうじきの 先だけに 見えた）
      bulge(ctx, ...h(3.6, -3.6), 4.2, 'rgba(236,236,224,0.34)');
      bulge(ctx, ...h(7.6, -0.6), 3.4, `rgba(${slate},0.3)`);
      bulge(ctx, ...h(13.2, 2.4), 3.6, 'rgba(255,252,240,0.5)');
      stroke(ctx, nigHead([[4.4, 3.6], [7.4, 2.5], [10.4, 2.4], [12.8, 3.4]]), 'rgba(255,252,240,0.3)', 0.8); // はなすじ
      // 下あご（上くちびるの かげで こい。口の すみから ほおへ つづく）
      shape(ctx, nigHead([[15.2, 8], [15.5, 4], [15.6, 0], [15.4, -3], [14.6, -4.4], [12.6, -4.2], [10, -3.5], [7.6, -3.5], [6.4, -9], [19, -9], [19, 8]]), `rgba(${slate},0.34)`, null);
    });
    pebbles(ctx, body, 9206, { dens: 80, r: 0.48, light: 'rgba(230,236,240,0.16)', dark: 'rgba(14,18,22,0.22)' });
    volume(ctx, body, { dark: 0.15, wide: 3.4, light: 0.06 });
    shape(ctx, body, null, edge, 0.55);
    // 口の 線（まっすぐ よこに ひろい）と はの 先
    const rt = seeded(9204);
    for (let i = 0; i < 12; i++) {
      const v = 5.4 - i * 0.78 + (rt() - 0.5) * 0.16;
      stroke(ctx, nigHead([[15.3, v], [15.85 + rt() * 0.25, v]]), 'rgba(246,238,216,0.9)', 0.36);
    }
    stroke(ctx, nigHead([[14.4, 6.5], [15.1, 5.2], [15.35, 1], [15.3, -2.6], [14.6, -4.2], [12.6, -4.1], [10, -3.5], [8.2, -3.4]]), 'rgba(34,32,32,0.85)', 0.45);
    // はなの あな（ひたいがわ）・目（高い ところ）
    shape(ctx, nigHead(ell(8.4, 1.5, 1.1, 0.5, 12, 0.1)), 'rgba(28,28,30,0.8)', null);
    const [ex, ey] = nigHead([[2.4, 2]])[0];
    dinoEye(ctx, ex, ey, 0.98, { iris: '#9a702c', brow: 'rgba(20,24,28,0.25)' });
    sauroNails(ctx, N, 1.05, '#3a4044', '#23282c');
  },
};

// ---------- タンバティタニス（真横・左むき・あるく すがた。しっぽの つけねだけ なかの ほねを すかして 見せる） ----------
// もと: マメンチサウルス・ブラキオサウルス（dino5.js）の 組み方。見つかって いるのは しっぽの ほね 22こ・その 下の ほね（血道弓）17こ・頭や ろっこつの 一部。
// 生きて いた ときの からだつき・くびの 長さ・あしの 比率・色は 近い なかまからの そうぞう（見出しにも「そうぞう」と 書く）。
// 1m ≒ 12 として 描く（全長 15m）: くびは 全長の 3ぶんの1 で ひくく 前へ 出し、先だけ ゆるく 上げる（マメンチサウルスは まっすぐで もっと 長い）。
// どうは ほっそり（アルゼンチノサウルスの ような たれた おなかに しない）、あしは 長め。しっぽは つけねが 高く ふかい（血道弓が とても 長い ことからの 推定）。
// しっぽの ほね（この 種類の しるし。論文の 要約で 確認）: 上の でっぱりは うしろへ かたむいて 立ち上がり、弓の ように 前へ まがり、ひろく まるい 先は
// ほねの うしろの はしより うしろに ある（論文は 開けず、要約の 文章で たしかめた）。
// 下の でっぱり（血道弓）は りゅうきゃくるいで いちばん 長い なかまで、先は ぼうの ような 形。
// ほねは からだの 外からは 見えない ので、X線写真の ように すかして 描く。つけねの ほねは 大きく（前への まがりが 小さい カードでも 見える ように）、
// しっぽの 先まで だんだん 小さく つづける。22この うち 先の 小さい ほねの 形は 分かりやすく かんたんに した
const TAMBA = (() => {
  const nearF = ikLeg([-22, 6, 5.8], [13.6, 11.2, 5.2], [4.2, 3.5, 3.6], -19.2, -3, 1);
  const farF = ikLeg([-19, 5.6, 5.2], [13.6, 11.2, 5.2], [3.8, 3.3, 3.4], -34.2, 8, 1);
  const nearH = ikLeg([15, 4.4, 7.2], [17.2, 12, 3.6], [4.9, 3.9, 4], 21.6, 9, -1);
  const farH = ikLeg([14, 4, 6.6], [17.2, 12, 3.6], [4.5, 3.6, 3.6], 1.4, -5, -1);
  const neck = smoothJoints([[-22, -2, 10], [-36, -5.4, 7], [-49, -8.8, 5.4], [-62, -13.4, 4.4], [-74, -20.4, 3.6], [-82.6, -27, 2.8]], 3);
  const tail = smoothJoints([[17, -0.6, 11], [33, 0.2, 11], [46, 2.2, 9.4], [59, 5.4, 6.8], [71, 9, 4.2], [82, 12.4, 2.2], [92, 15, 0.8]], 3);
  return {
    nearF, farF, nearH, farH, neck, tail,
    body: [
      { e: [-18, 0.4, 13, 11] }, // むね
      { e: [-1, 0, 22, 11], k: 9 }, // どう（ほっそり）
      { e: [13, -0.4, 11.6, 10.6], k: 8 }, // こし
      { e: [-6, 5.4, 15, 8.4, 0.03], k: 6 }, // おなか
      ...chain(neck, 1.6),
      // あたま（小さい。はなさきは みじかく まるい）
      { e: [-87.6, -29.4, 4.5, 2.7, 0.24], k: 2 },
      { e: [-90.8, -28, 2, 2.1], k: 1.6 },
      { e: [-87, -26.6, 3.9, 1.8, 0.08], k: 0.7 },
      ...chain(tail, 0.6),
      ...chain(nearF, 2.2), padFoot(nearF, 4.5, 2.8),
      ...chain(nearH, 2.2), padFoot(nearH, 5.2, 3),
      { e: [nearH[1][0] + 1.8, nearH[1][1] - 7.4, 6.8, 10.6, -0.2], k: 5 }, // もも
      { e: [nearF[1][0] - 0.6, nearF[1][1] - 4.6, 5.4, 8, -0.1], k: 4 }, // 上うで
      FLAT,
    ],
    far: [...chain(farF, 1.6), padFoot(farF, 4.1, 2.6), ...chain(farH, 1.6), padFoot(farH, 4.8, 2.8), FLAT],
  };
})();

// しっぽの ほね 1こ（真横・左が 前）。(x, y) = ほねの たま（椎体）の まんなか、c = 椎体の 高さ、sp・ch = 上の でっぱりと 下の でっぱりの 長さ（c の 何ばい）、
// ang = しっぽの かたむき。1まいめの すかしと 2まいめの 大きな 絵で 同じ 形を つかう（2まいを 見くらべられる ように）。fine = こまかい かげも 描く、fat = まわりを 太らせる はば
function tailBone(ctx, [x, y], c, sp, ch, ang, { fill, shade, edge, ew, fine = false, seed = 1, fat = 0 }) {
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const P = (list) => list.map((p) => {
    const q = [x + (p[0] * ca - p[1] * sa) * c, y + (p[0] * sa + p[1] * ca) * c];
    if (p.length > 2) q.push(p[2]);
    return q;
  });
  // 下の でっぱり（ほねの うしろの 下の はしから 下へ。先は ぼうの ように まるい）
  const cy = (t) => 0.44 + ch * t;
  const chev = P([[0.26, cy(0)], [0.34, cy(0.14)], [0.44, cy(0.3)], [0.5, cy(0.55)], [0.52, cy(0.82)], [0.5, cy(0.96)], [0.62, cy(1.03)], [0.8, cy(1)], [0.86, cy(0.9)], [0.84, cy(0.6)], [0.78, cy(0.3)], [0.74, cy(0.12)], [0.7, cy(0)]]);
  // 上の でっぱり: つけねから うしろへ かたむき、弓の ように まがって 先が 前を むく。先の まるい こぶの まんなかは 椎体の うしろの はし（0.5）より うしろ
  // （はじめは こぶが 椎体の まえ半分の 上に あって、つえの ように 見え、論文の 説明とも ちがって いた）
  const h = 0.4 + sp;
  const spine = P([
    [-0.12, -0.3], [0.1, -0.64], [0.46, -0.4 - sp * 0.26], [0.68, -0.4 - sp * 0.46], [0.66, -0.4 - sp * 0.66], [0.46, -h + 0.12], [0.36, -h - 0.04], [0.42, -h - 0.2], [0.64, -h - 0.28],
    [0.88, -h - 0.16], [1.01, -0.4 - sp * 0.8], [1.04, -0.4 - sp * 0.54], [0.92, -0.4 - sp * 0.28], [0.7, -0.62], [0.46, -0.3],
  ]);
  const cent = P([[-0.4, -0.46], [-0.2, -0.42], [0.1, -0.41], [0.36, -0.48], [0.47, -0.3], [0.5, 0], [0.46, 0.32], [0.36, 0.5], [0.08, 0.41], [-0.2, 0.42], [-0.38, 0.48], [-0.45, 0.26], [-0.46, 0], [-0.44, -0.3]]);
  // 前の ほねと かみあう みじかい でっぱり
  const zyg = P([[0.1, -0.44], [-0.1, -0.66], [-0.36, -0.76], [-0.58, -0.78], [-0.66, -0.68], [-0.54, -0.6], [-0.34, -0.52], [-0.2, -0.36]]);
  for (const s of [chev, zyg, spine, cent]) {
    if (fat) { // 小さい カードでも 見える ように すこし 太く（ふちの 線は 太らせた 外がわ）
      shape(ctx, s, null, edge, fat + ew * 2);
      shape(ctx, s, fill, fill, fat);
    } else shape(ctx, s, fill, edge, ew);
    if (!fine) continue;
    within(ctx, s, () => {
      for (const w of [0.3, 0.2, 0.1]) stroke(ctx, s.map(([a, b]) => [a + c * 0.05, b + c * 0.03]), `rgba(${shade},0.14)`, c * w);
      stroke(ctx, s.map(([a, b]) => [a - c * 0.02, b - c * 0.02]), 'rgba(255,253,244,0.25)', c * 0.05);
    });
    shape(ctx, s, null, edge, ew);
  }
  if (!fine) return;
  // こまかい かげ: 椎体の よこの くぼみと すじ、でっぱりの つけねの みぞ、まるい こぶの 光、細い ひび
  const r = seeded(seed);
  within(ctx, cent, () => {
    const [q] = P([[0.06, 0.1]]);
    ctx.fillStyle = rgrad(ctx, q[0], q[1], c * 0.34, [`rgba(${shade},0.34)`, `rgba(${shade},0)`]);
    ctx.fillRect(q[0] - c, q[1] - c, c * 2, c * 2);
    for (const v of [-0.34, 0.36]) stroke(ctx, P([[v, -0.44], [v * 0.92, 0], [v, 0.44]]), `rgba(${shade},0.35)`, c * 0.024);
    for (let k = 0; k < 7; k++) { const u = -0.3 + r() * 0.6; const v = -0.3 + r() * 0.6; stroke(ctx, P([[u, v], [u + 0.1 + r() * 0.1, v + (r() - 0.5) * 0.08]]), `rgba(${shade},0.3)`, c * 0.016); }
  });
  shape(ctx, P(ell(0.06, -0.24, 0.17, 0.1, 14, -0.1)), 'rgba(240,226,192,0.8)', `rgba(${shade},0.4)`, c * 0.02); // よこの でっぱりの つけね
  within(ctx, spine, () => {
    stroke(ctx, P([[0.36, -0.62], [0.68, -0.4 - sp * 0.28], [0.86, -0.4 - sp * 0.5], [0.82, -0.4 - sp * 0.74]]), `rgba(${shade},0.34)`, c * 0.06);
    const [q] = P([[0.6, -h - 0.08]]);
    ctx.fillStyle = rgrad(ctx, q[0], q[1], c * 0.26, ['rgba(255,253,242,0.75)', 'rgba(255,253,242,0)']);
    ctx.fillRect(q[0] - c, q[1] - c, c * 2, c * 2);
  });
  within(ctx, chev, () => {
    stroke(ctx, P([[0.5, cy(0.16)], [0.6, cy(0.4)], [0.64, cy(0.9)]]), 'rgba(255,253,242,0.4)', c * 0.05);
    stroke(ctx, P([[0.36, cy(0.06)], [0.5, cy(0.2 + r() * 0.05)], [0.64, cy(0.06)]]), `rgba(${shade},0.4)`, c * 0.024);
  });
}

// しっぽの ほねの 列（つけねから 先まで）。[まんなか x, y, 高さ c, 上の でっぱり, 下の でっぱり, かたむき]
// まえの 5こは 大きく、先へ いくほど 小さく・でっぱりも ひくく なって しっぽの 先まで つづく。
// （はじめは つけねの 6こ だけを 切りぬいた まどに 描いて、きずや ろっこつに 見えた。しっぽの 先まで つづくと「しっぽの なかの ほね」と 分かる）
const TAMBA_TAIL = (() => {
  const N = TAMBA.tail;
  const out = [];
  let x = 24.6;
  while (x < 87) {
    let i = 0;
    while (i < N.length - 2 && N[i + 1][0] < x) i++;
    const u = (x - N[i][0]) / (N[i + 1][0] - N[i][0]);
    const [y, r] = [1, 2].map((j) => N[i][j] + (N[i + 1][j] - N[i][j]) * u);
    const k = out.length;
    const c = r * (k < 6 ? 0.48 : 0.48 + (k - 6) * 0.012);
    const t = Math.max(0, (k - 4) / 9); // 0 = まえの ほね … 1 = 先の ほね
    out.push([x, y - r * 0.02, c, Math.max(0.3, 1.04 - t * 0.6 + (k % 3) * 0.03), Math.max(0.5, 1.46 - t * 0.7 - (k % 2) * 0.04), Math.atan2(N[i + 1][1] - N[i][1], N[i + 1][0] - N[i][0])]);
    x += c * 1.13 + 0.25;
  }
  return out;
})();

const tambatitanis = {
  group: 'titano', level: 3, similar: ['camarasaurus', 'mamenchisaurus', 'brachiosaurus'],
  box: [-94, -34, 94, 42],
  draw(ctx) {
    const edge = '#241a12';
    const T = TAMBA;
    const umber = '52,38,26';
    const cream = '236,214,164';
    groundShadow(ctx, -40, 34);
    farFill(ctx, blob(T.far, { all: true }), ['#4a3826', '#403020', '#36291c'], edge);
    const body = evenOut(blob(T.body));
    baseFill(ctx, body, ['#443422', '#54412d', '#6d5740', '#9c835e', '#8b7353', '#6f5a42', '#5d4b37']);
    within(ctx, body, () => {
      softStrip(ctx, T.neck, 0.1, -1.3, umber, 0.55);
      softStrip(ctx, T.neck, 0, 1.3, cream, 0.85);
      softStrip(ctx, T.tail.slice(5, 19), 0.1, 1.2, cream, 0.4);
      softOval(ctx, [-6, 17, 24, 12, 0], cream, 0.8);
      for (const J of [T.nearF, T.nearH]) {
        for (let i = 0; i <= 12; i++) {
          const t = (i / 12) * 2.99;
          const [p, q] = [J[Math.floor(t)], J[Math.floor(t) + 1]];
          const u = t % 1;
          bulge(ctx, p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 8, `rgba(${umber},0.2)`);
        }
      }
      // わきの 小さな うすい 点（大きさ ふぞろい）と せなかの こい まだら
      specks(ctx, 9301, 44, [-60, 18], (x) => (x < -26 ? -14 + (x + 60) * 0.24 : -7), 9, 'rgba(240,222,178,0.34)', [0.95, 0.75]);
      specks(ctx, 9302, 20, [-46, 16], (x) => (x < -26 ? -13 + (x + 46) * 0.2 : -10), 6, 'rgba(24,16,8,0.26)', [2.4, 1.1]);
      muscle(ctx, -21, 4, 11, { dark: '24,16,8', light: '255,240,210', a: 1.2 });
      muscle(ctx, 13, 7, 12, { dark: '24,16,8', light: '255,240,210', a: 1.2 });
      bulge(ctx, -3, -4, 13, 'rgba(255,238,206,0.14)');
      legForm(ctx, T.nearF, { dark: '24,16,8' });
      legForm(ctx, T.nearH, { dark: '24,16,8' });
      stroke(ctx, [[6.6, 4], [4, 9], [3.4, 14]], 'rgba(24,16,8,0.32)', 0.6);
      bulge(ctx, -88, -27.6, 3.4, `rgba(${cream},0.5)`);
      for (const [x, y, q] of [[-90, -25.6, 1.8], [-87.6, -25, 2.2], [-85, -25.2, 2]]) bulge(ctx, x, y, q, `rgba(${cream},0.5)`); // うすい 下あご
      // しっぽ ぜんたいを すこし こい 色に（白い ほねが 目だつ ように。ほねの まわりだけを 暗く すると、あなが あいた ように 見えた）
      for (let i = 0; i < T.tail.length; i++) { const [x, y, q] = T.tail[i]; bulge(ctx, x + 6, y, q * 1.5, 'rgba(38,26,16,0.2)'); }
    });
    pebbles(ctx, body, 9303, { dens: 80, r: 0.48, light: 'rgba(255,240,210,0.16)', dark: 'rgba(24,16,8,0.22)' });
    volume(ctx, body, { dark: 0.15, wide: 3.4, light: 0.05 });
    // しっぽの ほね（ふちの かげより あとに 描いて、先の まるい こぶを くもらせない）。うしろから 描く。
    // X線写真の ように、ほねの まわりを ほんのり 明るく し、こしの ほうは うすく きえる（こしの ほねへ つづいて いく ように）
    within(ctx, body, () => {
      for (const [x, y, c] of TAMBA_TAIL) bulge(ctx, x, y, c * 2, 'rgba(226,206,168,0.12)');
      TAMBA_TAIL.map((b, i) => [...b, ['#a59475', '#d3c6a6', '#ece1c4'][i] ?? '#f6edd6']).reverse()
        .forEach(([x, y, c, sp, ch, ang, fill]) => tailBone(ctx, [x, y], c, sp, ch, ang, { fill, shade: '96,72,44', edge: 'rgba(60,42,26,0.85)', ew: 0.05 * c, fat: 0.13 * c }));
    });
    shape(ctx, body, null, edge, 0.55);
    // 口（とじる）・はなの あな・目
    stroke(ctx, [[-92.6, -27.2], [-90.6, -26.9], [-88, -26.7], [-86, -26.7]], 'rgba(30,20,12,0.8)', 0.42);
    shape(ctx, ell(-90, -30.2, 0.75, 0.5, 10, 0.3), 'rgba(24,16,10,0.85)', null);
    dinoEye(ctx, -86.6, -29.8, 0.7, { iris: '#a07a30', brow: 'rgba(24,16,8,0.25)' });
    sauroNails(ctx, T, 1.05, '#3e3022', '#291f15');
  },
};

// ====================== とさかの ある ちょうきゃくるい ======================

// ひづめの ある 手足の 部品。dino7.js の hoofHand・hoofToes・hoofToeNails・hoofNails
const hoofHand = (J, r) => ({ c: [J[3][0], J[3][1], J[3][2], J[3][0] - r * 1.1, G - r * 0.85, r * 0.85], k: 1.4 });
function hoofToes(J, len) {
  const [x, y, r] = J[J.length - 1];
  const toe = (L, back, w) => chain([[x + back, y, r], [x + back - L * 0.42, G - w * 1.1, w * 1.05], [x + back - L, G - w * 0.9, w * 0.86]], 0.9);
  return [
    { c: [x, y, r, x - r * 0.4, G - r * 0.95, r * 0.95], k: 1.5 },
    ...toe(len, 0, r * 0.66),
    ...toe(len * 0.78, r * 0.5, r * 0.6),
  ];
}
function hoofToeNails(ctx, J, len, fill) {
  const [x, , r] = J[J.length - 1];
  const w3 = r * 0.66;
  const w4 = r * 0.6;
  const x4 = x + r * 0.5;
  const L4 = len * 0.78;
  stroke(ctx, [[x4 - L4 * 0.15, G - w4 * 2.2], [x4 - L4 * 0.55, G - w4 * 1.95], [x4 - L4 + w4 * 0.5, G - w4 * 1.5]], 'rgba(30,22,12,0.4)', 0.45);
  for (const [tx, w] of [[x4 - L4, w4], [x - len, w3]]) {
    const cy = G - w * 0.9;
    const R = w * 0.98;
    const arc = [];
    for (let i = 0; i <= 8; i++) {
      const a = -PI * 0.42 - (i / 8) * PI * 0.92;
      arc.push([tx + Math.cos(a) * R, Math.min(G, cy + Math.sin(a) * R)]);
    }
    shape(ctx, [...arc, [tx + R * 0.35, G, 1], [tx + R * 0.15, cy - R * 0.2]], fill, 'rgba(30,24,14,0.7)', 0.4);
  }
}
function hoofNails(ctx, J, n, w, fill) {
  const x0 = J[3][0] - 1 - (n * w) / 2 - 2;
  for (let k = 0; k < n; k++) {
    const x = x0 + k * w * 0.95;
    shape(ctx, [[x, G], [x + 0.2, G - w * 0.6], [x + w * 0.5, G - w * 0.8], [x + w * 0.9, G - w * 0.6], [x + w, G]], fill, 'rgba(30,24,14,0.7)', 0.4);
  }
}

// 4本あしの ちょうきゃくるいを ぬる: むこうの あし → からだ → うすい おなか → 種類ごとの もよう（inside）→ まるみ → うろこ → ふち
function paintHadro(ctx, Q, o, inside) {
  for (const lg of blob(Q.far, { all: true })) {
    shape(ctx, lg, vgrad(ctx, 0, G, o.far), o.edge, 0.5);
    within(ctx, lg, () => stroke(ctx, lg.map(([x, y]) => [x + 1.6, y]), 'rgba(16,10,10,0.2)', 2.6));
  }
  hoofToeNails(ctx, Q.farH, 7.2, o.nailFar);
  hoofNails(ctx, Q.farF, 2, 1.9, o.nailFar);
  const body = evenOut(blob(Q.body));
  baseFill(ctx, body, o.skin);
  within(ctx, body, () => {
    softStrip(ctx, Q.tail.slice(6), 0.1, 1.2, o.belly, 0.4, 14);
    softStrip(ctx, Q.neck, 0.1, 1.25, o.belly, 0.55);
    softOval(ctx, [o.bellyAt[0], o.bellyAt[1], 28, 11.5, -0.04], o.belly, 0.75);
    // ももと かたは おなかの うすい 色より 手前に ある
    for (const [x, y, r] of o.fronts) bulge(ctx, x, y, r, `rgba(${o.mid},0.5)`);
    inside(body);
    muscle(ctx, ...o.shoulder, { dark: o.ink, light: o.shine, a: 0.95 * o.vol });
    muscle(ctx, ...o.thigh, { dark: o.ink, light: o.shine, a: o.vol });
    ctx.fillStyle = rgrad(ctx, o.bellyAt[0] + 4, 20, 19, [`rgba(${o.ink},0.2)`, `rgba(${o.ink},0)`]); // おなかの 下の かげ
    ctx.fillRect(o.bellyAt[0] - 16, 1, 40, 38);
    legForm(ctx, Q.nearF, { dark: o.ink });
    legForm(ctx, Q.nearH, { dark: o.ink });
  });
  pebbles(ctx, body, o.seed, { dens: 84, r: 0.44, dark: `rgba(${o.ink},0.22)` });
  volume(ctx, body, { dark: 0.15, wide: 3.6, light: 0.07 });
  shape(ctx, body, null, o.edge, 0.55);
  hoofNails(ctx, Q.nearF, 2, 2.1, o.nail);
  hoofToeNails(ctx, Q.nearH, 7.6, o.nail);
}

// ---------- ランベオサウルス（真横・左むき・4本あしで あるく） ----------
// もと: コリトサウルス（dino7.js）の 4本あしの 組み方。Lambeosaurus lambei。1m ≒ 20 として 描く（全長 9m ＝ 180）。
// からだは コリトサウルスに とても 近い（文章で 確認）ので、とさかと 色だけで なく しせいも かえる: あたまを ひくく 前へ のばし、せなかの もりあがりは ひくめ、
// 手前の うしろあしは けり出した ところ（コリトサウルスは 頭を 上げ、せなかが 高く、手前の うしろあしが 前）。
// とさかは 2つの 部分（文章で 確認）: (1) 前の「おのの は」＝ 中が からの いた。はなさきの 上から 立ちあがり、上は 目より 前で、前へ かたむく。
// (2) うしろの「おのの え」＝ ほそい ほねの ぼう。いたの うしろの ねもとから 頭の うしろへ ななめ上に つきだす（角度は 絵の 都合で 34°くらい）。
// いたと ぼうの あいだの 白い すきまが いちばんの しるし なので、小さい カードでも ふさがらない ように ひろく あける
// くちばしは カモの ように 平たく のびて、先が すこし 上へ そる（はじめは 短くて、トカゲの かおに 見えた）。
// いたは かどを まるく し、はなさきから 目の 上まで ひろい ねもとで 立ち上がる（はじめは 四角くて、ぼうしや おのを のせた ように 見えた）。
// いたの ねもとは はなの 上から 目の うしろまで とり、上へ あまり ひろげない（ねもとが 細いと、ぼうと あわせて ヘラジカの つの・ミトンに 見えた）。ぼうは ねもとを 太く、先へ ほそく（同じ 太さだと さした 棒に 見えた）
const lamHead = (pts) => mv(rot(pts.map(([x, y]) => [x * 1.12, y * 1.12]), 0, 0, -5), -58.6, -6);
const LAM_HEAD = lamHead(resample([
  [1.4, -3.4], [0.8, -4.6], [2.2, -6], [5.6, -7.7], [9.6, -10], [13.2, -12.5], [14.4, -14], [13.4, -14.8], [9.4, -13], [4.8, -11.2], [1, -10.4], [-1, -11.3],
  [-2.2, -13.6], [-3.1, -16.6], [-4.6, -19.2], [-7.6, -21], [-11.8, -22], [-16.4, -22.2], [-20.2, -21], [-22, -18.4], [-21.9, -15], [-20.6, -11.2], [-19.1, -7.8], [-18, -5.4], [-18.3, -4],
  [-19.6, -3.2], [-21.4, -2.9], [-23, -2.4], [-23.9, -1.2], [-23.8, 0.6], [-22.6, 1.8], [-20.4, 2], [-17.4, 1.6], [-13.6, 2.3], [-9, 3.7], [-4.6, 5.4], [-1, 6], [1.2, 4], [1.4, -3.4],
], 150));
const LAMBEO = (() => {
  const nearF = ikLeg([-32, 7, 5.4], [11, 11, 5.4], [3.7, 2.9, 2.8], -41, 8, 1);
  const farF = ikLeg([-28, 6, 5], [11, 11, 5.4], [3.7, 3, 2.7], -24, -12, 1);
  const nearH = ikLeg([13, -5, 10], [20.4, 18.6, 8.6], [6.4, 3.9, 3.5], 25, -15, -1);
  const farH = ikLeg([10, -6, 9], [20.4, 18.6, 7.8], [5.6, 3.7, 3.1], -2, -16, -1);
  const neck = smoothJoints([[-34, 1, 9.8], [-42, -1.6, 7.6], [-50, -4.4, 5.8], [-57, -7.4, 4.8]], 3);
  const tail = smoothJoints([[15, -8.4, 12.2], [28, -8.4, 11.8], [41, -8, 10.8], [58, -6.2, 8.6], [76, -3.4, 5.2], [88, -1.2, 2.4], [95, 0.4, 0.8]], 4);
  return {
    nearF, farF, nearH, farH, neck, tail,
    body: [
      { e: [12, -8.2, 15, 12] }, // こし
      { e: [-9, -1.6, 27, 13.2, -0.12], k: 9 }, // どう
      { e: [-28, 4, 11.6, 11], k: 7 }, // かた・むね
      { e: [-8, 6, 20, 8.4], k: 6 }, // おなか
      ...chain(neck, 2),
      { p: LAM_HEAD, k: 3 },
      ...chain(tail, 0.3),
      ...chain(nearF, 3), hoofHand(nearF, 3),
      ...chain(nearH, 4), ...hoofToes(nearH, 7.6),
      { e: [nearH[1][0] + 2.6, nearH[1][1] - 6, 9, 13, -0.1], k: 6 }, // もも
      { c: [18, 0, 9, 31, -3, 8], k: 9 }, // しっぽの つけねから ももへ つづく きんにく（しっぽの 下の 角を まるく）
      { e: [nearH[1][0] + 4.6, nearH[1][1] + 5, 4.6, 7.6, -0.55], k: 4 }, // ふくらはぎ
    ],
    far: [...chain(farF, 2.4), hoofHand(farF, 2.7), ...chain(farH, 3), ...hoofToes(farH, 7.2)],
  };
})();
const lambeosaurus = {
  group: 'hadro', level: 3, similar: ['parasaurolophus', 'corythosaurus', 'tsintaosaurus'],
  box: [-87, -30, 96, 42],
  draw(ctx) {
    const edge = '#2a1c22';
    const ink = '40,22,30';
    const L = LAMBEO;
    groundShadow(ctx, -48, 32);
    paintHadro(ctx, L, {
      edge, ink, far: ['#4a343e', '#3e2b34', '#33232b'], skin: ['#523a46', '#664b56', '#80636b', '#a88d8a', '#8f7476', '#71585e'],
      belly: '232,216,198', mid: '118,90,98', bellyAt: [-12, 14], fronts: [[-31, 9, 11], [15, 4, 13], [18, 16, 9]], shoulder: [-30, 5, 11], thigh: [13, -2, 14], shine: '255,232,222', vol: 1.15,
      seed: 9402, nail: '#54434a', nailFar: '#2c1f26',
    }, () => {
      // くびから しっぽへ ふぞろいな こい しま（せなかの ふちから わきへ。コリトサウルスより 少なく・先が ぼける）
      const r = seeded(9401);
      for (const [x, y, len, w0, w1, a] of [[-49, -11, 6, 3, 2, 0.4], [-39, -10, 8, 4, 2.4, 0.42], [-26, -11, 13, 5, 2.6, 0.44], [-13, -15.4, 9, 3.4, 2, 0.4], [-1, -18.6, 15, 5.4, 2.6, 0.44], [14, -21, 10, 4, 2.4, 0.4],
        [28, -20.4, 13, 5, 2.8, 0.4], [42, -17.8, 8, 3.6, 2.2, 0.36], [55, -14, 9, 4, 2.4, 0.34], [68, -10, 5, 3, 2, 0.3]]) band(ctx, r, [x, y], PI / 2 - 0.16, len, w0, w1, ink, a);
      bulge(ctx, -6, -8, 13, 'rgba(255,240,236,0.14)');
      const h = (x, y) => lamHead([[x, y]])[0];
      // とさか: いたも ぼうも、上は からしいろ・ねもとは からだと 同じ 赤むらさき（色が 急に かわると、べつの 物を のせた ように 見える）
      const blade = [[1, -7.6], [0, -12], [-1, -17], [-3.4, -20.6], [-8, -23], [-16, -24.4], [-24, -23], [-25, -17], [-22.4, -10], [-19.6, -5.4], [-12, -3], [-4, -4.4]];
      shape(ctx, lamHead(blade), lgrad(ctx, ...h(-15, -22), ...h(-9, -4.4), ['#b98f46', '#ae8344', '#a07446', 'rgba(140,96,74,0.86)', 'rgba(120,82,78,0.46)', 'rgba(112,78,80,0)']), null);
      shape(ctx, lamHead([[-1, -8], [1, -4.4], [5, -6], [12, -9.8], [16.4, -13.4], [13.4, -17], [5, -13.4], [-1, -12]]), lgrad(ctx, ...h(14, -14), ...h(-1.4, -7.4), ['#8a6442', '#825a46', 'rgba(122,82,74,0.7)', 'rgba(112,78,80,0)']), null);
      // かおの 色が すじに なって いたへ のぼる（中の はなの くだの まがりに そう 線。はしの 丸い 色の めんだけ だと、ミトンや おのを のせた ように 見えた）
      const rc = seeded(9403);
      for (const [pts, w, a] of [
        [[[-15.4, -5], [-17.6, -9], [-19, -13], [-18.6, -16.6]], 2, 0.26], [[[-10.4, -5], [-13, -9.4], [-15, -14.4], [-13.6, -19]], 3.6, 0.32], [[[-5.4, -6.4], [-7.4, -10], [-9, -14], [-8.2, -17.6]], 2.6, 0.3],
      ]) for (const k of [1, 0.7, 0.4]) stroke(ctx, lamHead(pts.map(([x, y]) => [x + (rc() - 0.5) * 0.7, y])), lgrad(ctx, ...h(...pts[0]), ...h(...pts[3]), ['rgba(84,44,52,0)', `rgba(84,44,50,${a})`, `rgba(84,44,48,${a * 0.7})`, 'rgba(84,44,40,0)']), w * k);
      // いたの まるみ: 前の ふちの 光、うしろの ふちの かげ
      stroke(ctx, lamHead([[-18.6, -9], [-20.2, -13], [-20.9, -16.6], [-20, -19.4], [-16.8, -20.8]]), lgrad(ctx, ...h(-16, -8), ...h(-13, -19), ['rgba(255,240,196,0)', 'rgba(255,240,196,0.34)', 'rgba(255,240,196,0)']), 1.1);
      for (const w of [4, 2.6, 1.4]) stroke(ctx, lamHead([[-1.4, -11.4], [-3, -15.4], [-5, -19], [-9, -21]]), 'rgba(84,46,24,0.09)', w);
      stroke(ctx, lamHead([[4, -9.6], [8.2, -11.4], [12.4, -13.7]]), 'rgba(255,236,196,0.22)', 0.5);
      // かお: ほおの まるみ と あごの うすい 色
      bulge(ctx, ...h(-5, 1), 4.6, 'rgba(255,240,230,0.24)');
      stroke(ctx, lamHead([[-15, 2.4], [-9, 3.6], [-3, 5.4]]), 'rgba(232,216,198,0.45)', 1.8);
      hadroBill(ctx, lamHead, ['#4a4038', '#7a6c5c']);
    });
    hadroFace(ctx, lamHead, [-6.4, -2.1]);
  },
};

// ---------- チンタオサウルス（真横・左むき・4本あしで あるく） ----------
// もと: コリトサウルス（dino7.js）の 4本あしの 組み方。1m ≒ 19 として 描く（全長 8〜10m）。
// とさかは 2013年の ふく元（文章で 確認）: 中が からの 大きな 1まいの とさかで、上へ（すこし うしろへ）立ち、高さは ずがいこつの うしろの 高さより 高い。
// ほとんどが はなさきの ほね（前上がく骨）なので、前の ふちは はなさきから 1本の 線で 立ちあがる。とさかの 本体の 化石は 見つかって いないので、りんかくは 研究の 推定。
// → しゃもじの ように 上の ほうが いちばん ひろい。高さは はばの 1.6ばい・あたまの 高さの 1.7ばい くらい（コリトサウルスの 半円と まちがえない ように）。
// ねもとは くちばしの すぐ うしろから 目の 上まで ひろく とる（はじめは 細い くきの 上に まるい 先が のって、ロリポップや ラケットに 見えた。つぎに 左右の ふちが まっすぐな 形に して、
// ゆび・した・高い ぼうしに 見え、コリトサウルスとも まちがえられた → うしろの ふちだけ くびれさせて 上を うしろへ ひろげ、からだの しまを とさかまで つづけた）。
// しせい: くびを 高く 上げる（ランベオサウルスは ひくく 前へ）。しっぽも すこし 上へ。色: あたたかい はいいろに はっきりした こい しま、とさかは れんがいろ
const tsiHead = (pts) => mv(rot(pts.map(([x, y]) => [x * 1.14, y * 1.14]), 0, 0, -8), -52, -19.4);
// かおの 下がわ（どちらの とさかでも 同じ）。くちばしは カモの ように 平たく のびる
const TSI_JAW = [[-18.2, -3.4], [-20, -2.9], [-21.8, -2.5], [-23.2, -1.5], [-23.6, 0.2], [-22.6, 1.7], [-20.4, 2], [-17.4, 1.6], [-13.6, 2.4], [-9, 3.8], [-4.6, 5.4], [-0.6, 6], [1.4, 4], [1.4, -3.4]];
const TSI_HEAD = tsiHead(resample([
  [1.4, -3.4], [0.4, -4.2], [-0.8, -5.4], [-1.4, -7.2], [-1, -9.4], [0.4, -12], [2.4, -14.8], [4.4, -17.8], [5.4, -21], [4.4, -24.2], [1.4, -26.6], [-2.8, -27.4], [-7.2, -26], [-10.6, -22.8],
  [-12.6, -18.6], [-13.8, -14.4], [-15, -10.6], [-16.2, -7.2], [-17.4, -4.6], ...TSI_JAW,
], 140));
const TSINTAO = (() => {
  const nearF = ikLeg([-30.4, 8, 5.2], [12.6, 11.6, 5.4], [3.7, 2.8, 2.7], -28.4, -5, 1);
  const farF = ikLeg([-32, 9, 4.8], [13, 12, 5.6], [3.4, 2.6, 2.5], -47, 12, 1);
  const nearH = ikLeg([12, -6, 10], [20, 18, 7.4], [6.4, 4.3, 3.4], -1, -17, -1);
  const farH = ikLeg([15, -7, 9], [20, 18, 7.4], [5.8, 3.9, 3.1], 24, 10, -1);
  const neck = smoothJoints([[-30, 0, 10.8], [-38.4, -4, 8.6], [-45, -9.4, 7], [-50, -16.6, 6]], 4);
  const tail = smoothJoints([[15, -9.2, 12.4], [28, -9.4, 12], [41, -9.2, 11], [58, -9, 8.8], [76, -9.2, 5.4], [87, -10, 2.7], [94, -10.6, 0.8]], 4);
  return {
    nearF, farF, nearH, farH, neck, tail,
    body: [
      { e: [12, -9, 14.6, 12] }, // こし
      { e: [-9, -2.4, 26, 13, -0.1], k: 9 }, // どう
      { e: [-28, 2.4, 11.6, 11.4], k: 7 }, // かた・むね
      { e: [-13, 5.4, 18, 10, -0.16], k: 7 }, // おなか
      ...chain(neck, 2),
      { p: TSI_HEAD, k: 4 },
      ...chain(tail, 0.3),
      ...chain(nearF, 3), hoofHand(nearF, 3),
      ...chain(nearH, 4), ...hoofToes(nearH, 7.6),
      { e: [nearH[1][0] + 3, nearH[1][1] - 3.6, 8.4, 12, -0.3], k: 6 }, // もも
      { e: [nearH[1][0] + 1.6, nearH[1][1] + 4.6, 4.8, 8, -0.1], k: 4 }, // ふくらはぎ
    ],
    far: [...chain(farF, 2.4), hoofHand(farF, 2.7), ...chain(farH, 3), ...hoofToes(farH, 7.2)],
  };
})();

// くちばし（カモの ような 小さめ。ちょうきゃくるい 2種 共通。H = 頭の 点を うつす 関数）
function hadroBill(ctx, H, [c0, c1]) {
  shape(ctx, H([[-18, -5], [-26, -5], [-26, 3.6], [-17.8, 3.6], [-17.8, 1], [-18.8, -1], [-18.4, -2.8]]), lgrad(ctx, ...H([[-23.4, -1]])[0], ...H([[-17.8, 0]])[0], [c0, c1]), null);
  stroke(ctx, H([[-18.4, -3.2], [-18.8, -0.8], [-17.8, 1.6]]), 'rgba(20,14,12,0.4)', 0.45);
  stroke(ctx, H([[-22.8, -1.4], [-21.4, -2.1], [-19.4, -2.4]]), 'rgba(255,250,236,0.3)', 0.6);
}
// 口の 線（とじる。口の すみは 上げない）・はなの あな・目
function hadroFace(ctx, H, eye) {
  stroke(ctx, H([[-23.4, 0.1], [-21.4, 0.5], [-18.4, 0.1], [-15, 0.8], [-11.6, 1.7], [-8.6, 2]]), 'rgba(24,16,14,0.8)', 0.5);
  shape(ctx, H(ell(-16, -2.3, 1.4, 0.6, 12, 0)), 'rgba(24,16,14,0.78)', null);
  const [ex, ey] = H([eye])[0];
  dinoEye(ctx, ex, ey, 1.05, { iris: '#92692a', brow: 'rgba(30,20,16,0.28)' });
}

// くびの はっきりした こい しま
const TSI_NECK_BARS = [[-43.8, -21.6, 0.3, 9, 3.4, 2.2], [-37.4, -15.8, 0.5, 11, 4.2, 2.4], [-30.6, -11.8, 0.4, 13, 5, 2.8]];
const tsintaosaurus = {
  group: 'hadro', level: 3, similar: ['lambeosaurus', 'corythosaurus', 'kamuysaurus'],
  box: [-79, -51, 95, 42],
  draw: (ctx) => drawTsintao(ctx, TSINTAO, tsiPaddle),
};
// 1まいめ（いまの とさか）と 2まいめ（むかしの ぼう）は 同じ からだで、とさかだけ ちがう
function drawTsintao(ctx, T, crest) {
  const ink = '44,36,32';
  groundShadow(ctx, -56, 34);
  paintHadro(ctx, T, {
    edge: '#2a2420', ink, far: ['#5c544c', '#4e4740', '#403a34'], skin: ['#8f867a', '#968c80', '#a89e90', '#c8bda9', '#aba090', '#8d8376'],
    belly: '240,232,214', mid: '160,150,136', bellyAt: [-11, 13], fronts: [[-31, 8, 11], [11, 3, 13], [2, 15, 8]], shoulder: [-30, 4, 11.5], thigh: [10, -2, 14.5], vol: 1.7,
    seed: 9502, nail: '#5a5148', nailFar: '#342e29',
  }, () => {
    const r = seeded(9501);
    const D = PI / 2;
    for (const [x, y, dt, len, w0, w1] of TSI_NECK_BARS) band(ctx, r, [x, y], D + dt, len, w0, w1, ink, 0.72);
    for (const [x, y, len, w0, w1] of [[-24, -12, 15, 5.6, 3], [-12.4, -16, 9, 3.6, 2.2], [0, -18.8, 17, 6, 3], [12, -20.8, 10, 4, 2.4], [23.6, -20.8, 15, 5.6, 3],
      [36, -19, 9, 4, 2.4], [47.6, -16.8, 11, 5, 3], [59.4, -15, 7, 3.6, 2.4], [70, -13.4, 6, 4, 2.6], [81, -11.6, 4, 3, 2]]) band(ctx, r, [x, y], D - 0.1, len, w0, w1, ink, 0.7);
    band(ctx, r, [92.4, -13.4], D - 0.1, 6, 9, 10, ink, 0.6);
    crest(ctx, (x, y) => tsiHead([[x, y]])[0]);
    tsiCheek(ctx);
    hadroBill(ctx, tsiHead, ['#403a34', '#6c6456']);
  });
  hadroFace(ctx, tsiHead, [-6.4, -2]);
}
// いまの とさか: くすんだ れんがいろ。はなの 上まで つづけて かおの 色へ ぼかし（急に かわると 赤い ぼうしに 見える）、ふちは うすい 色。
// うしろの ふちに、中の ほね（むかし「ぼう」と おもわれた はなの ほね）の うすい すじ
function tsiPaddle(ctx, h) {
  shape(ctx, tsiHead([[1, -4.4], [2, -9], [4, -13], [6.4, -18], [6.6, -24], [3, -28.4], [-3, -29.4], [-9, -27.6], [-13, -21.6], [-15.4, -14], [-17.6, -8], [-19.6, -4], [-15, -2.2], [-8, -3]]),
    lgrad(ctx, ...h(-3, -26), ...h(-6, -5), ['#8c5042', '#955444', '#93594a', 'rgba(142,92,78,0.9)', 'rgba(142,104,88,0.5)', 'rgba(150,120,104,0)']), null);
  // 中の ほね（むかし「ぼう」と おもわれた はなの ほね）: 目の 上から うしろの ふちに そって のぼる まるい もりあがり
  const rod = [[-4.6, -5.4], [-4, -9], [-2.4, -13], [-0.4, -17], [1, -20.6]];
  for (const w of [1.6, 1, 0.5]) stroke(ctx, tsiHead(rod.map(([x, y]) => [x - 1.7, y])), lgrad(ctx, ...h(-4.6, -5), ...h(1, -21), ['rgba(48,28,24,0)', 'rgba(48,28,24,0.2)', 'rgba(48,28,24,0)']), w);
  for (const [w, a] of [[2.8, 0.12], [1.6, 0.14], [0.8, 0.16]]) stroke(ctx, tsiHead(rod), lgrad(ctx, ...h(-4.6, -5), ...h(1, -21), ['rgba(238,206,176,0)', `rgba(238,206,176,${a})`, `rgba(238,206,176,${a})`, 'rgba(238,206,176,0)']), w);
  // うしろの ふちから おりる こい しま（からだの しまの つづき。1つの 色の 面だと、赤い ぼうし・した・ゆびに 見えた。上へ のびる すじだと ブラシに 見えた）
  const rm = seeded(9503);
  for (const [x, y, ang, len, w0, w1] of [[2.6, -28, 2.05, 9, 5, 2.6], [6.4, -20.6, 2.6, 11, 4.2, 2.2], [2.4, -13.4, 2.75, 7.4, 3, 1.8]]) {
    const [px, py] = h(x, y);
    band(ctx, rm, [px, py], ang, len, w0, w1, '58,38,34', 0.6);
  }
  // 前の ふちの 光と、かおから のぼる 小さな まだら
  stroke(ctx, tsiHead([[-15, -7.6], [-13.8, -11.6], [-12.6, -15.8], [-11.2, -20], [-8.6, -23.6], [-5, -25.6]]), lgrad(ctx, ...h(-14.6, -7.6), ...h(-6, -25), ['rgba(246,220,192,0)', 'rgba(246,220,192,0.42)', 'rgba(246,220,192,0.1)']), 1.1);
  for (let k = 0; k < 13; k++) {
    const v = (k + rm()) / 13;
    shape(ctx, tsiHead(ell(-13.4 + ((k * 0.618 + rm() * 0.2) % 1) * 8 + (1 - v) * 3, -16 + v * 11, 0.5 + rm() * 0.7, 0.45 + rm() * 0.4, 10, rm() * 1.4)), `rgba(62,36,30,${0.12 + v * 0.1})`, null);
  }
  bulge(ctx, ...h(-5.6, -18.4), 6, 'rgba(255,226,200,0.16)');
}
// ほおの まるみ と あごの うすい 色
function tsiCheek(ctx) {
  bulge(ctx, ...tsiHead([[-5, 1.2]])[0], 4.6, 'rgba(255,248,236,0.28)');
  stroke(ctx, tsiHead([[-15, 2.6], [-9, 4], [-4, 5.8]]), 'rgba(240,232,214,0.5)', 1.8);
}

export const SPECIES = {
  camarasaurus,
  nigersaurus,
  tambatitanis,
  lambeosaurus,
  tsintaosaurus,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  camarasaurus: [[-79.6, -20.4], [-77.4, -29.6], [-43, -9], [-28.4, 29]],
  nigersaurus: [[-74.4, 31.2], [-66.4, 13.2], [-42, 6.4], [17, -2.6]],
  tambatitanis: [[53.6, -2.4], [52.6, 9.6], [25, -10.4], [-58, -12]], // （1・2は うしろの ほうの ほねに 置く。前の ほねだと 引き出し線が ほかの ほねを かくす）
  lambeosaurus: [[-79.8, -20.6], [-46.9, -22.1, 1], [-80.8, -4.2]], // （ぼうの 線は 右へ。左へ 引くと いたと すきまの 上を 通る）
  tsintaosaurus: [[-62.3, -43.4], [-67.8, -33.6], [-75.4, -17.4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------

// 2まいめ: ななめ まえから みた すがた（草木を たべる とき の、すこし 上から）。くちの はばは 横からでは 見えない ので、これが いちばん わかる 絵。
// 口は よこに ひろく まっすぐ、はなすじは ほそい。目は 頭の 上の ほうの 両がわ（口の 高さに ない ので、シュモクザメに 見えない）。
// （はじめは かおと くびだけを 描いて、アヒル・ガチョウに 見えた。うしろに どう・4本の あし・しっぽを ななめに 描いて、りゅうきゃくるいと 分かる ように した。
// 　まっすぐ 正面から だと 丸い 背中と 2本の 柱で ゴリラに 見えるので、からだは 右の おくへ ななめに）
// はは 前の ふち だけに ほそい 先を 見せる。口は とじ、すみを 上げない（わらった 口に しない）
// あたまは 正面では なく、こちらへ 45°くらい むけた ところ。からだと 同じ むき・同じ 1つの りんかくに して、くびから 頭へ 色も つづける
// （はじめは 真正面の かおを くびの 前に かさねて、べつの 頭を はりつけた ように 見え、アヒルの くちばし・カバ・つりがねにも 見えた）
const NIG_FACE_AT = [-12, 13.4, 0.92]; // かおの 点を からだの 絵の 中へ うつす ずらし と 大きさ
const nigTo = (pts) => pts.map(([x, y]) => [NIG_FACE_AT[0] + x * NIG_FACE_AT[2], NIG_FACE_AT[1] + y * NIG_FACE_AT[2]]);
// 左の ふち（むこうがわ: ひたい → むこうの まぶた → はなすじ → 口の むこうの かど）→ 口の 前の ふち → 右（てまえ: 口の すみ → あご → ほお）
const NIG_FACE = resample([
  [2, -19], [-2.4, -18.6], [-6, -16.8], [-8, -14.4], [-8.9, -12.4], [-9.9, -10.8], [-9.8, -8.8], [-8.7, -6.8], [-8.2, -3], [-8.5, 1.4], [-9.6, 5.6], [-12, 9.2], [-14.8, 12], [-16.6, 14.6], [-16.9, 17], [-15.6, 18.6],
  [-11.6, 20], [-6, 21.4], [0, 22.6], [5.4, 23.4], [9, 23.2], [11, 21.6], [11.4, 19], [10.4, 15.6], [9.4, 12], [9.4, 8], [10.8, 4], [12.4, 0], [13.2, -4.4], [12.8, -9], [10.8, -13.4], [7, -17.2], [2, -19],
], 110).slice(0, -1);
const NIG_FRONT = (() => {
  const G2 = G - 4; // うしろあしは おくに あるので、足もとが すこし 高い
  const nearF = [[41, -1, 8.6], [41.4, 12, 6.2], [40.4, 25, 4.9], [40, G - 3.4, 4.9]];
  const farF = [[29, 2, 7], [27.4, 13, 5.8], [26.4, 25, 4.8], [25.4, G - 4.4, 4.8]];
  const nearH = [[72, -8, 11], [73.6, 8, 7.8], [74.6, 21, 5], [74, G2 - 3.4, 5]];
  const farH = [[60, -4, 9], [60, 10, 7], [59.6, 21, 4.9], [58.6, G2 - 4, 4.9]];
  const neck = smoothJoints([[-8.6, 2, 6], [-6.4, -7, 6.2], [0, -14.6, 6.6], [10.6, -18.4, 7.6], [23.6, -16.4, 9.6], [37, -10.6, 13]], 4);
  const tail = smoothJoints([[74, -18, 10.4], [87, -17, 7.8], [100, -12, 5], [113, -4.6, 2.8], [126, 2.6, 0.8]], 3);
  const cut = [{ p: [[-40, G], [51, G], [51, 90], [-40, 90]], cut: true, k: 0.6 }, { p: [[51, G2], [140, G2], [140, 90], [51, 90]], cut: true, k: 0.6 }];
  const foot = (J, g, rx, ry) => ({ e: [J[3][0] - 0.8, g - ry, rx, ry], k: 2.4 });
  return {
    nearF, farF, nearH, farH, neck, tail, G2,
    body: [
      { e: [40, -8, 14.6, 15.4] }, // むね（てまえ）
      { e: [56, -13, 20, 14.2, -0.16], k: 12 }, // どう
      { e: [70, -16.4, 13.6, 13.8], k: 12 }, // こし（いちばん 高い）
      { e: [54, -4.4, 17, 9, -0.14], k: 6 }, // おなか
      ...chain(neck, 1.6), { p: nigTo(NIG_FACE), k: 5 }, ...chain(tail, 0.6),
      ...chain(nearF, 3), foot(nearF, G, 5.9, 3.3), ...chain(nearH, 3), foot(nearH, G2, 5.9, 3.3),
      ...cut,
    ],
    far: [...chain(farF, 2), foot(farF, G - 1, 5.6, 3), ...chain(farH, 2), foot(farH, G2 - 0.6, 5.4, 3), ...cut],
  };
})();
nigersaurus.alt = {
  box: [-29, -33, 128, 42],
  draw(ctx) {
    const slate = '46,55,63';
    const cream = '236,226,202';
    const N = NIG_FRONT;
    shape(ctx, ell(53, G - 1.4, 37, 4, 32), 'rgba(60,56,50,0.16)', null);
    farFill(ctx, blob(N.far, { all: true }), ['#333b42', '#2b3238', '#242a2f'], '#1c2126');
    nails(ctx, [[0, 0], [N.farF[3][0], 0]], 3, 2, '#23282c');
    const body = evenOut(blob(N.body));
    baseFill(ctx, body, ['#3a444c', '#4a555e', '#5e6970', '#717b80', '#666f75', '#515b62']);
    within(ctx, body, () => {
      softOval(ctx, [54, 4.6, 20, 9, -0.16], cream, 0.6);
      softStrip(ctx, N.neck, 0.2, 1.25, cream, 0.6);
      softStrip(ctx, N.tail.slice(3), 0.1, 1.2, cream, 0.4);
      specks(ctx, 9211, 28, [6, 110], (x) => (x < 74 ? -24 - (x - 18) * 0.06 : -27 + (x - 74) * 0.6), 9, 'rgba(18,24,30,0.28)', [2.3, 1.3]);
      muscle(ctx, 38, -5, 13, { dark: '14,18,22', a: 1 });
      muscle(ctx, 71, -8, 14, { dark: '14,18,22', a: 1 });
      bulge(ctx, 56, -18, 13, 'rgba(230,240,246,0.14)');
      legForm(ctx, N.nearF, { dark: '16,20,24', light: '236,240,240' });
      legForm(ctx, N.nearH, { dark: '16,20,24', light: '236,240,240' });
      stroke(ctx, [[62, -4], [60, 2], [61, 9]], 'rgba(16,20,24,0.32)', 0.7);
      stroke(ctx, [[29, -2], [31.6, 4], [32.4, 9]], 'rgba(16,20,24,0.3)', 0.7);
      for (const i of [6, 9, 12]) { // くびの しわ
        const [p, q, m] = [along(N.neck, -0.7)[i], along(N.neck, 0.7)[i], along(N.neck, 0)[i - 1]];
        stroke(ctx, [p, m, q], 'rgba(18,24,30,0.22)', 0.5);
      }
      nigFace(ctx, slate, cream);
    });
    pebbles(ctx, body, 9206, { dens: 80, r: 0.48, light: 'rgba(230,236,240,0.16)', dark: 'rgba(14,18,22,0.22)' });
    volume(ctx, body, { dark: 0.15, wide: 3.4, light: 0.06 });
    shape(ctx, body, null, '#1c2126', 0.55);
    nails(ctx, [[0, 0], [N.nearF[3][0], 0]], 3, 2.4, '#3a4044');
    for (let k = 0; k < 3; k++) shape(ctx, ell(N.nearH[3][0] - 5.4 + k * 2.2, N.G2 - 1, 1.04, 1, 10), '#3a4044', 'rgba(26,22,14,0.7)', 0.35); // （うしろあしは 地面の 高さが ちがうので nails は つかえない）
    nigFaceLines(ctx, slate);
  },
  marks: [[0, -17, 31]],
};
// ななめ まえから みた かお。ぬり（からだの りんかくの 中で つかう）
function nigFace(ctx, slate, cream) {
  const P = (x, y) => nigTo([[x, y]])[0];
  const k = NIG_FACE_AT[2];
  const glow = (x, y, r, c) => bulge(ctx, ...P(x, y), r * k, c);
  // ひたいは からだと 同じ スレート、口へ むかって クリーム色（1まいめと 同じ）
  shape(ctx, nigTo([[-22, -8], [20, -8], [20, 28], [-22, 28]]), lgrad(ctx, ...P(1, -8), ...P(-3, 20), [`rgba(${cream},0)`, `rgba(${cream},0.36)`, `rgba(${cream},0.72)`, `rgba(${cream},0.86)`]), null);
  // はなすじ（光）と、てまえの ほお・むこうがわの かげ
  for (const [x, y, r, a] of [[-1.6, -13, 7, 0.16], [-2.4, -6, 5, 0.18], [-2.8, 0, 5, 0.2], [-3.4, 6, 5.6, 0.2], [-4.6, 12, 6, 0.2]]) glow(x, y, r, `rgba(255,252,240,${a})`);
  for (const [x, y, r, a] of [[6.4, -3, 4.6, 0.36], [5.6, 3, 4.6, 0.36], [5.4, 9, 4.6, 0.3], [-8.4, 1, 4, 0.3]]) glow(x, y, r, `rgba(${slate},${a})`);
  glow(10.6, -1.6, 4, 'rgba(255,252,240,0.26)');
  glow(-12, 14, 4, 'rgba(255,252,240,0.3)');
  specks(ctx, 9212, 30, [NIG_FACE_AT[0] - 9, NIG_FACE_AT[0] + 11], () => NIG_FACE_AT[1] - 17, 25, `rgba(${slate},0.26)`, [0.9, 0.55]);
  // 下あご（上くちびるの かげで こい。口の すみから あごへ つづく）
  shape(ctx, nigTo([[-20, 15.2], [-16.4, 15.6], [-11.6, 17.2], [-6, 18.7], [0, 19.8], [5.2, 20.4], [7.8, 19.6], [8.6, 17.2], [8.2, 13.6], [8.8, 10], [16, 8], [18, 28], [-20, 28]]), `rgba(${slate},0.32)`, null);
}
// 口の 線・はの 先・はなの あな・目（ふちの 線の あとに 描く）
function nigFaceLines(ctx, slate) {
  const r = seeded(9214);
  const lip = resample([[-16.5, 15.4], [-15.4, 15.7], [-11.6, 17.1], [-6, 18.6], [0, 19.7], [5.2, 20.3], [7.8, 19.5], [8.7, 17.2], [8.4, 13.8], [9, 10.8]], 60);
  for (let i = 3; i < 41; i++) { // はは 前の ふち だけに ならぶ。長さは すこしずつ ちがう
    const [x, y] = lip[i];
    stroke(ctx, nigTo([[x, y + 0.1], [x + 0.05, y + 1 + r() * 0.4]]), 'rgba(248,240,220,0.95)', 0.42);
  }
  stroke(ctx, nigTo(lip), 'rgba(36,32,30,0.85)', 0.5);
  // はなの あな（はなすじの 両がわ。むこうの あなは ほそく 見える）
  for (const [x, y, w, a] of [[1.2, 0.4, 0.95, 0.36], [-5.6, -0.6, 0.6, -0.2]]) {
    shape(ctx, nigTo(ell(x, y, w, 1.8, 14, a)), 'rgba(34,30,30,0.74)', null);
    stroke(ctx, nigTo([[x + w + 0.5, y - 1.4], [x + w + 0.6, y + 0.4], [x + w, y + 2]]), 'rgba(255,252,240,0.3)', 0.45);
  }
  // てまえの 目（頭の よこの 高い ところ）。むこうの 目は りんかくの ふくらみと まぶただけ
  const [ex, ey] = nigTo([[6.6, -8.6]])[0];
  bulge(ctx, ex, ey, 4, `rgba(${slate},0.4)`);
  for (const w of [2.2, 1.4, 0.7]) stroke(ctx, nigTo([[3.6, -10.4], [6.4, -11.6], [9.6, -10.2]]), 'rgba(226,232,228,0.12)', w);
  dinoEye(ctx, ex, ey, 1.5, { iris: '#9a702c', brow: 'rgba(20,24,28,0.4)' });
  stroke(ctx, nigTo([[4.6, -6.4], [6.8, -5.8], [8.8, -6.6]]), `rgba(${slate},0.5)`, 0.45);
  shape(ctx, nigTo(ell(-9.1, -9.9, 0.55, 1.2, 14, 0.1)), '#2a2622', null);
  shape(ctx, nigTo(ell(-9.2, -9.9, 0.32, 0.8, 12, 0.1)), '#8a6428', null);
  stroke(ctx, nigTo([[-7.6, -12], [-8.2, -10.4], [-8, -8.2]]), `rgba(${slate},0.5)`, 0.6);
}

// 2まいめ: しっぽの ほね。1まいめと 同じ からだの うしろ半分を うすい 色の かげに し、その 中に 同じ ほねを 大きく こまかく 描く。
// （はじめは ほねだけを ならべて、ろっこつ・くし・つえに 見え、からだの どこか 分からなかった。こし・うしろあし・しっぽの 先まで 見せて「しっぽ」と 分かる ように）
const TAMBA_REAR = (() => { // どうの うしろ・こし・うしろあし・しっぽ だけの りんかく（あしと しっぽは 1まいめと 同じ 点）
  const { nearH, farH, tail } = TAMBA;
  return {
    body: [
      { c: [0.4, 0.6, 11.6, 13, -0.4, 11] }, { e: [13, -0.4, 11.6, 10.6], k: 8 },
      ...chain(tail, 0.6), ...chain(nearH, 2.2), padFoot(nearH, 5.2, 3), { e: [nearH[1][0] + 1.8, nearH[1][1] - 7.4, 6.8, 10.6, -0.2], k: 5 }, FLAT,
    ],
    far: [...chain(farH, 1.6), padFoot(farH, 4.8, 2.8), FLAT],
  };
})();
tambatitanis.alt = {
  box: [-6, -16, 95, 42],
  draw(ctx) {
    const T = TAMBA;
    const skin = (rgb, a) => lgrad(ctx, -7, 0, 6, 0, [`rgba(${rgb},0)`, `rgba(${rgb},${a * 0.6})`, `rgba(${rgb},${a})`]); // あたまの ほうは うすく きえる
    shape(ctx, blob(TAMBA_REAR.far), skin('150,130,104', 1), skin('96,78,56', 0.8), 0.3);
    const body = evenOut(blob(TAMBA_REAR.body));
    shape(ctx, body, skin('196,176,146', 1), null);
    within(ctx, body, () => {
      softStrip(ctx, T.tail.slice(5), 0.2, 1.2, '232,218,190', 0.6);
      muscle(ctx, 13, 7, 12, { dark: '80,58,34', light: '255,246,226', a: 1.3 });
      legForm(ctx, T.nearH, { dark: '80,58,34' });
      specks(ctx, 9311, 9, [2, 26], () => -8, 12, 'rgba(110,88,60,0.13)', [1.3, 0.8]);
      for (const w of [3.4, 2.2, 1]) stroke(ctx, [...body, body[0]], skin('70,50,28', 0.09), w);
    });
    stroke(ctx, [...body, body[0]], skin('84,64,42', 0.95), 0.36);
    nails(ctx, T.nearH, 3, 1.8, '#8a7656');
    // ほね（先の ほうから 描く。いちばん 前の ほねほど 手前に くる）
    within(ctx, body, () => {
      TAMBA_TAIL.slice().reverse().forEach(([x, y, c, sp, ch, ang], i) => {
        tailBone(ctx, [x, y], c, sp, ch, ang, {
          fill: lgrad(ctx, x, y - c * 1.6, x, y + c * 2, ['#fbf3dc', '#f3e8ca', '#eadbb6', '#efe2c0', '#dfcda2']), shade: '104,78,46', edge: '#4e3a22', ew: 0.045 * c + 0.05, fine: c > 1.6, seed: 9310 + i,
        });
      });
    });
  },
  marks: [[0, 29.6, -6.2, -1], [1, 29.2, 7.4, -1]], // （いちばん 前の ほね。左から 引くと 何も ない こしの 上を 通る）
};

// 2まいめ: むかしの ほんの すがた（はなの ほねの 1ぽんの ぼうだけが 立つ「ユニコーン」）。いまの 絵と ちがうのは とさか だけ なので、
// からだは 1まいめと 同じ。（はじめは 頭と くびだけを 描いて、キリン・鳥・ユニコーンに 見えた。きょうりゅうと 分かる ように ぜんしんに した）
// ぼうは 目の 間から まっすぐ 上（すこし 前）へ のび、ねもとは ひろく、先は ほんの すこしだけ ひろい。色は かおから 少しずつ かわる（先だけ 赤いと マッチに 見えた）
const TSI_OLD = {
  ...TSINTAO,
  body: TSINTAO.body.map((p) => (p.p === TSI_HEAD ? { ...p, p: tsiHead(resample([
    [1.4, -3.4], [-0.6, -4.2], [-2.4, -4.9], [-4, -6.2], [-5, -8.6], [-5.8, -12], [-6.6, -16], [-7.2, -19.4], [-7.2, -21.6], [-8, -23], [-9.4, -23.4], [-10.8, -22.6], [-11.2, -20.8], [-10.8, -17.6], [-10.2, -13.6], [-10, -10], [-10.8, -7.4], [-12.6, -5.6], [-15.4, -4.2],
    ...TSI_JAW,
  ], 140)) } : p)),
};
tsintaosaurus.alt = {
  box: [-79, -51, 95, 42],
  draw: (ctx) => drawTsintao(ctx, TSI_OLD, (c, h) => {
    shape(c, tsiHead([[-1, -4], [-3.6, -9], [-5, -16], [-5.6, -25], [-12.6, -25], [-12.4, -16], [-11.6, -9], [-15, -4]]), lgrad(c, ...h(-9.2, -23), ...h(-8, -4.6), ['#8a5a48', '#875c4a', 'rgba(134,96,80,0.85)', 'rgba(140,114,98,0)']), null);
    stroke(c, tsiHead([[-9, -8.4], [-9.4, -13], [-9.8, -20.6]]), 'rgba(255,232,208,0.26)', 0.9);
    stroke(c, tsiHead([[-6, -9], [-6.8, -13], [-7.8, -20.6]]), 'rgba(60,34,26,0.24)', 0.9);
  }),
  marks: [[2, -75.4, -17.4]],
};
