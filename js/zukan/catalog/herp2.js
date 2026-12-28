// catalog/herp2.js — はちゅうるい・りょうせいるいの ずかん画 その1（v0.26.0）: トカゲ・ヤモリ 8種。
// なかま（GROUPS）と タブ（ORDERS）は herp.js。registry.js が herp.js〜herp5.js を 1つに まとめる。
// きまり: かわいさより「その種類だと 見分けられる」こと（見分けポイント = i18n/zukan/herp.js の marks の とおりに 描く）。
// 組み方は OKを もらって いる 近い 種類から（別冊05 §3.2）:
//   からだ＝たんすいの アカハライモリ・オオサンショウウオ（fresh4.js。4本あしで はう からだと しっぽを blob の ひとつづきの りんかくで）、
//   うろこ・つめ＝どうぶつの イリエワニ（animal4.js）と きょうりゅう（dino.js の claw・pebbles・groundShadow）。
// トカゲの あしは からだの よこへ 出て（はう すがた）、ひじ・ひざを まげて 下へ おりる。ゆびは 5本で、じめんの 上に ひろげる
// （真横から だと ゆびが かさなって 見えないので、じめんを すこし 上から 見た ように 扇形に ひろげて 描く。カエルの ゆびと 同じ 描き方）。

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, snake, limb,
} from '../draw.js';
import { groundShadow, claw, pebbles } from './dino.js';

// ---------- 部品（この ファイルだけ） ----------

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

// ヤモリの ゆび（かべに はりつく ゆび）: ゆびの 先の はんぶんが 葉っぱ（へら）の 形に ひろがり、うらに よこの ひだ（ラメラ）が ならぶ。先に 小さな つめ。
// base = 手くび・足くび、fan = [[角度(度), 長さ], …]、w = ゆびの つけねの 太さ、padW = へらの いちばん ひろい はば。
// v0.26.0 見なおし: まえは まるい きゅうばんを ほそい えの 先に つけて いて、カエル（アマガエル）の ゆびに 見えたので、ヤモリらしい へら形に した
function geckoFoot(ctx, base, fan, w, fill, edge, padFill, padW) {
  const [bx, by] = base;
  for (const [deg, len] of fan) {
    const a = (deg * PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    // ゆびは すこし じめんへ まがる（よこ むきの ゆびほど）
    const sag = Math.abs(ux) * len * 0.06;
    const P = (t) => [bx + ux * len * t, by + uy * len * t + sag * Math.sin(t * PI * 0.8)];
    const tip = P(1);
    // ゆびの つけね（ほそい ところ）
    tube(ctx, [[bx, by], P(0.3), P(0.5)], w, fill, edge, 0.3);
    // へら（つけね がわは ほそく、先へ ひろがって 先は まるい）: 左右の ふちを はばの 列から 作り、先は 半円で とじる
    const nx = -uy;
    const ny = ux;
    const half = (t) => (w * 0.45 + (padW * 0.5 - w * 0.45) * Math.sin(Math.min(1, (t - 0.4) / 0.48) * PI * 0.5));
    const L = [];
    const R = [];
    for (let i = 0; i <= 6; i++) {
      const t = 0.4 + (0.6 * i) / 6;
      const [cx, cy] = P(t);
      const h = half(t);
      L.push([cx + nx * h, cy + ny * h]);
      R.unshift([cx - nx * h, cy - ny * h]);
    }
    const r = half(1);
    const cap = [];
    for (let i = 1; i < 6; i++) {
      const b = a + PI / 2 - (PI * i) / 6;
      cap.push([tip[0] + Math.cos(b) * r, tip[1] + Math.sin(b) * r]);
    }
    shape(ctx, [...L, ...cap, ...R], padFill, edge, 0.32);
    // うらの ひだ（先を むいた くの字。4本）
    for (const t of [0.6, 0.7, 0.8, 0.9]) {
      const [cx, cy] = P(t);
      const h = half(t) * 0.72;
      stroke(ctx, [[cx - nx * h - ux * 0.35, cy - ny * h - uy * 0.35], [cx + ux * 0.25, cy + uy * 0.25], [cx + nx * h - ux * 0.35, cy + ny * h - uy * 0.35]], 'rgba(50,38,26,0.4)', 0.22, false);
    }
    // 先の 小さな つめ
    disc(ctx, tip[0] + ux * r * 0.9, tip[1] + uy * r * 0.9, 0.28, 'rgba(40,30,20,0.75)');
  }
}

// 太い ゆび（オオトカゲ・イグアナ の 大きな あし）。ゆびは 先へ すこし ほそく なる つつで、先に まがった 大きな つめが 1つ。
// list = [[角度(度), 長さ], …] を おく じゅんに 描く（むこうの ゆび → 手前の ゆび の じゅんに ならべる）
function bigToes(ctx, base, list, w, fill, edge, nail, clawLen) {
  const [bx, by] = base;
  for (const [deg, len] of list) {
    const a = (deg * PI) / 180;
    const tip = [bx + Math.cos(a) * len, by + Math.sin(a) * len];
    limb(ctx, base, tip, w, w * 0.72, fill, edge, 0.4);
    // ふしの しわ
    const m = [bx + Math.cos(a) * len * 0.55, by + Math.sin(a) * len * 0.55];
    stroke(ctx, [[m[0] - Math.sin(a) * w * 0.3, m[1] + Math.cos(a) * w * 0.3], [m[0] + Math.sin(a) * w * 0.3, m[1] - Math.cos(a) * w * 0.3]], 'rgba(30,22,14,0.35)', 0.3, false);
    const left = Math.cos(a) < 0;
    claw(ctx, [tip[0] - Math.cos(a) * w * 0.2, tip[1] - Math.sin(a) * w * 0.2], a + (left ? -0.3 : 0.3), clawLen, w * 0.62, nail, 'rgba(16,12,8,0.8)', left ? -0.42 : 0.42);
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

// りんかくの 点の 間かくを ならす。blob の 点は まっすぐな ところで 間が ながく なるので、とても みじかい 辺の となりに ながい 辺が くると、
// なめらかな 線（trace）が その かどで 外へ はみ出して、りんかくに 小さな きず（ぎざ）が 出る（コモドオオトカゲの かかとの うしろ）。
// box = [x0, y0, x1, y1] の 中の 辺の うち、となりの 辺より ratio ばい いじょう ながい ものを、みじかい ほうの 2ばいまでの 長さに 等分する
// （足す 点は 辺の 上なので 形は かわらない）。box の 外は さわらない（ほかの ところの なめらかな 線を かえない ため）
function evenJoins(o, box, ratio = 2.5) {
  const n = o.length;
  const len = (i) => {
    const a = o[(i + n) % n];
    const b = o[(i + 1) % n];
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  const inBox = ([x, y]) => x >= box[0] && y >= box[1] && x <= box[2] && y <= box[3];
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = o[i];
    const q = o[(i + 1) % n];
    out.push(p);
    if (!inBox(p) || !inBox(q)) continue;
    const L = len(i);
    const short = Math.min(len(i - 1), len(i + 1));
    if (L <= ratio * short) continue;
    const m = Math.ceil(L / (2 * short));
    for (let j = 1; j < m; j++) out.push([p[0] + ((q[0] - p[0]) * j) / m, p[1] + ((q[1] - p[1]) * j) / m]);
  }
  return out;
}

// むこうがわの あし（blob の all: true の 形）を こい 色で ぬる
function farFill(ctx, parts, fill, edge, k = 2.2, step = 0.5) {
  for (const s of blob(parts, { k, step, all: true })) shape(ctx, s, fill, edge, 0.45);
}

// ---------- ニホンヤモリ（真横・左むき・じめんに ひくく はりつく） ----------
// 資料の 数字: 全長 10〜14cm、あたまから おしりまで 6cm、しっぽも 同じ くらい。あたまは 大きく ひらたい さんかく（あたまから おしりまでの 4ぶんの1）、
// 目は とても 大きく（あたまの ながさの 4ぶんの1）まぶたが ない（とうめいな まくで おおわれ、なめて そうじする）。ひとみは たてに ほそい。
// からだは うすく ひらたく、あしは よこへ ひろがる。ゆびは 5本で、先の はんぶんが まるく ひろがり、うらに ひだ（かべに はりつく）。
// はいいろっぽい ちゃいろに こい まだら（せなかに ふぞろいな よこの まだら・しっぽに こい おび）、はだは こまかい つぶつぶで ところどころ 小さな いぼ
const GECKO = (() => {
  const G = 13;
  // あたまと むねを すこし もちあげ（あたりを 見る すがた）、こしから しっぽは じめんに ちかい。
  // ひじ・ひざを よこへ 大きく まげて からだを ひくく する（トカゲモドキより ずっと ひくい）
  const nearF = [[-56, 0.6, 3.2], [-50, 7.2, 2.4], [-55.6, 10.8, 1.7]];
  const nearH = [[-4, 4, 3.8], [-14.4, 8, 2.8], [-6.4, 11.4, 1.9]];
  const farF = [[-50, -1, 2.8], [-43, 5, 2.1], [-46, 9, 1.5]];
  const farH = [[2, 4.6, 3.6], [-2.6, 6.4, 2.4], [4.4, 9.6, 1.7]];
  // しっぽ（からだと 同じ くらいの 長さ。つけねが 太く、先へ なめらかに ほそく なる）
  const tail = [[-8, 2.4], [10, 4.8], [34, 7], [60, 8], [80, 7.6], [90, 7]];
  const tailW = [11, 9, 6.6, 4.4, 2.6, 1.2, 0.3];
  return {
    G, nearF, nearH, farF, farH, tail,
    body: [
      { e: [-78.6, -4.6, 12.8, 5.8, -0.1] }, // あたま（ひらたい。すこし 上を むく）
      { e: [-87.6, -2.6, 5.4, 4.2, 0.02], k: 4 }, // はなさき（まるい）
      { e: [-76, -0.6, 9, 3.6, -0.16], k: 4 }, // あご
      { c: [-68.6, -2.2, 5.2, -60, -1, 6], k: 4 }, // くび
      { e: [-33, 0.8, 30, 6.8, 0.05] }, // どう（うすく ひらたい。でも ぼうに 見えない ふかさに）
      ...tailParts(tail, tailW, { k0: 4 }),
      ...chain(nearF, 2.4),
      ...chain(nearH, 2.6),
    ],
    trunk: ell(-33, 0.8, 30, 6.8, 24, 0.05),
    far: [...chain(farF, 2), ...chain(farH, 2)],
    // せなかの 芯（まだらを ならべる）
    back: [[-92, -4], [-80, -10.4], [-66, -7.8], [-40, -5.4], [-10, -3], [10, 0.6], [40, 4.6], [70, 7], [90, 7.4]],
  };
})();
const japaneseGecko = {
  group: 'gecko', level: 1, similar: ['leopardGecko', 'giantDayGecko'],
  box: [-94, -14, 92, 18],
  draw(ctx) {
    const edge = '#3a3026';
    const skin = '#8e8474';
    const farC = '#6c6456';
    const g = GECKO;
    groundShadow(ctx, -68, 36, g.G + 2.4);
    // むこうがわの ゆびと あし（こい 色）
    geckoFoot(ctx, [g.farF[2][0], g.farF[2][1]], [[112, 4.8], [140, 5.8], [166, 6], [192, 5.2], [216, 4]], 0.8, farC, edge, '#787060', 2);
    geckoFoot(ctx, [g.farH[2][0], g.farH[2][1]], [[22, 5], [48, 6.2], [74, 6.8], [100, 6.2], [128, 4.6]], 0.8, farC, edge, '#787060', 2.1);
    farFill(ctx, g.far, farC, edge);
    // てまえの ゆび（からだの 下に つけねが かくれる）。先の はんぶんが へらの ように ひろがる
    const padC = '#b0a692';
    geckoFoot(ctx, [g.nearF[2][0], g.nearF[2][1]], [[96, 5.8], [124, 7], [152, 7.4], [180, 7], [208, 5.4]], 0.95, skin, edge, padC, 2.5);
    geckoFoot(ctx, [g.nearH[2][0], g.nearH[2][1]], [[16, 6], [42, 7.6], [68, 8.4], [96, 7.8], [126, 6]], 1, skin, edge, padC, 2.6);
    // からだ
    const body = bodyLine(g.body, { k: 4, step: 0.6 });
    shape(ctx, body, vgrad(ctx, -12, 14, ['#9a9080', skin, '#a29886', '#c6bca8']), null);
    within(ctx, body, () => {
      // おなかの うすい 色（どうの 下の ふち）
      within(ctx, g.trunk, () => {
        ctx.fillStyle = vgrad(ctx, 2, 7, ['rgba(226,218,198,0)', 'rgba(226,218,198,0.7)']);
        ctx.fillRect(-64, 2, 62, 6);
      });
      // こい まだら: せなかに ふぞろいな よこむきの まだら（ところどころ つながって ゆがんだ おびに なる）
      blotches(ctx, body, 46, [1.8, 4.4], [1, 2.6], 'rgba(62,50,38,0.6)', 1101, (x, y) => y < along(g.back, x) + 6 && x > -74 && x < 6);
      blotches(ctx, body, 40, [0.7, 1.8], [0.5, 1.3], 'rgba(62,50,38,0.5)', 1102, (x, y) => y < along(g.back, x) + 8 && x > -90 && x < 10);
      // しっぽの こい おび（はばも 間も ふぞろい。ところどころ 切れる）
      tailBands(ctx, g.tail, 0.08, 0.94, [4.6, 10], [2.4, 5.6], 3.6, 'rgba(58,46,34,0.6)', 1103, { broken: 0.35 });
      // 目から くびへの こい すじ（ヤモリに よく ある）
      stroke(ctx, [[-74, -3.4], [-68, -2.6], [-62, -1.4]], 'rgba(62,50,38,0.45)', 1.6);
    });
    // はだの こまかい つぶつぶと 小さな いぼ（せなか）
    pebbles(ctx, body, 1104, { dens: 120, r: 0.42, light: 'rgba(255,248,230,0.2)', dark: 'rgba(40,30,20,0.2)' });
    within(ctx, body, () => {
      const rnd = seeded(1105);
      for (let i = 0; i < 40; i++) {
        const x = -62 + rnd() * 116;
        const y = along(g.back, x) + 1.2 + rnd() * 5;
        disc(ctx, x + 0.2, y + 0.25, 0.6, 'rgba(40,30,20,0.25)');
        disc(ctx, x - 0.1, y - 0.1, 0.42, 'rgba(200,190,170,0.55)');
      }
    });
    volume(ctx, body, { dark: 0.16, wide: 2.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // 口（とじて おだやか）・はなの あな・耳の あな
    within(ctx, body, () => stroke(ctx, [[-92.6, -1.6], [-88, -0.2], [-82, 0.4], [-76, 0.6], [-70.6, 0.4]], 'rgba(40,30,20,0.7)', 0.5));
    disc(ctx, -90.8, -4.8, 0.55, '#2a2018');
    shape(ctx, ell(-68.2, -3, 1.1, 1.4, 10), '#3a2e22', null);
    // 大きな 目（まぶたは なく、ふちの ない まるい 目。とうめいな まくの 光）
    const ex = -79.4;
    const ey = -6.2;
    mEye(ctx, ex, ey, 3.6, { iris: '#a49470', pupil: 'slit', pr: 0.5, ring: 'rgba(50,40,30,0.8)' });
    within(ctx, ell(ex, ey, 3.6, 3.6, 18), () => {
      // こうさいの こまかい あみめ
      const rnd = seeded(1106);
      for (let i = 0; i < 14; i++) {
        const a = rnd() * PI * 2;
        const r = 1.4 + rnd() * 1.8;
        stroke(ctx, [[ex + Math.cos(a) * r, ey + Math.sin(a) * r], [ex + Math.cos(a + 0.4) * (r + 0.4), ey + Math.sin(a + 0.4) * (r + 0.4)]], 'rgba(60,46,30,0.45)', 0.25, false);
      }
    });
  },
};


// ---------- ヒョウモントカゲモドキ（おとな。真横・左むき・あしを のばして からだを もちあげる） ----------
// 資料の 数字: 全長 20〜28cm。あたまから おしりまで 12〜14cm、しっぽは それより みじかく 9〜11cm。あたまは 大きく はばが ひろい（あたまから おしりまでの 3ぶんの1 ちかく）。
// しっぽは えいようを ためて ふとく、つけねの すこし うしろが いちばん 太い ニンジンの 形（わの ような ふしが ならぶ）。
// ヤモリと ちがい まぶたが ある（目を とじられる）。ゆびは ほそく、先に 小さな つめ（きゅうばんは ない）。あしが ながく、からだを じめんから もちあげて あるく。
// おとなは きいろい からだに くろい てんてんが たくさん（ヒョウの よう）、おなかは 白っぽい。せなかは 小さな いぼで ざらざら
const LEO = (() => {
  const G = 23;
  const nearF = [[-50, 2.4, 3.8], [-44.2, 12, 2.7], [-49.4, 20.2, 2]];
  const nearH = [[2, 4, 4.8], [-9, 12.2, 3.3], [-2.4, 20.6, 2.2]];
  const farF = [[-44, 0.6, 3.2], [-37.6, 9.8, 2.4], [-41, 17.8, 1.8]];
  const farH = [[8, 2.4, 4.2], [-0.8, 10.6, 2.8], [5.4, 18.2, 2]];
  // しっぽ（えいようを ためた 太い しっぽ: つけねから どうと 同じ 太さで、まんなかが すこし ふくらみ、先は みじかく すぼまる）。
  // 長さは あたまから おしりまでの 6〜7わり。じめんの すぐ 上に ひくく のびる
  // （v0.26.0 見なおし: まえは 先へ ながく ほそく なり、ふつうの トカゲの しっぽに 見えたので、太く みじかく した。
  //   ふくらませすぎて どうの 1.5ばいの ふうせんに 見えたので、いちばん 太い ところを どうと 同じ くらいに もどし、
  //   下の ふちは おなかの 線の まま まっすぐ つづけて（下へ ふくらまない）、先は まるく とじる）
  const tail = [[2, 0.8], [14, 2.8], [27, 5.8], [40, 9.4], [51, 12.8], [60, 15.8]];
  const tailW = [15.6, 16.4, 17, 17.4, 17.2, 16.6, 15.2, 12.8, 9.4, 5];
  return {
    G, nearF, nearH, farF, farH, tail, tailW,
    body: [
      { e: [-75.6, -6.6, 15.4, 8.8, -0.08] }, // あたま（大きく ふかい）
      { e: [-87.4, -4.2, 5.8, 5.2, 0.06], k: 4 }, // はなさき（みじかく まるい）
      { e: [-71, -0.6, 12, 6.2, -0.04], k: 5 }, // あご・ほお（はばが ひろい）
      { c: [-62, -3.4, 7.4, -52, -2, 8], k: 5 }, // くび（みじかく 太い）
      { e: [-24, -0.6, 30, 8.4, 0.04] }, // どう
      // しっぽの 芯は こしの 中（どうの うしろの はし）から はじめ、すこし ほそい つけねで どうに うめこむ
      // （v0.26.0 見なおし: しっぽの はじめの まるい はしが どうの せなかの 線より 上に 出て、こしの 上に 小さな くぼみと だんが できて いた）。
      // しっぽの ふしの すじ（draw の 中）は もとの tail の まま
      ...tailParts([[-5.2, 0.2], ...tail], [13.4, ...tailW], { n: 29, k0: 3, k1: 0.6 }),
      ...chain(nearF, 2.6),
      ...chain(nearH, 2.8),
    ],
    trunk: ell(-24, -0.6, 30, 8.4, 24, 0.04),
    far: [...chain(farF, 2.2), ...chain(farH, 2.2)],
    back: [[-94, -5], [-80, -15], [-64, -11.6], [-40, -9], [-10, -8.6], [6, -6], [30, -2.6], [50, 2], [72, 15]],
  };
})();
const leopardGecko = {
  group: 'eyelidGecko', level: 3, similar: ['japaneseGecko', 'crestedGecko'],
  box: [-94, -18, 66, 28],
  draw(ctx) {
    const edge = '#4a3418';
    const yel = '#eec24a';
    const farC = '#c49a36';
    const L = LEO;
    groundShadow(ctx, -66, 62, L.G + 0.6);
    // むこうがわの ゆびと あし（こい 色。ほそい ゆびに つめ）
    const toeOpt = { nail: 1.4, nailFill: '#5a4a38' };
    foot(ctx, [L.farF[2][0], L.farF[2][1]], [[110, 4.4], [138, 5.4], [164, 5.8], [190, 5], [214, 3.6]], 0.9, farC, edge, toeOpt);
    foot(ctx, [L.farH[2][0], L.farH[2][1]], [[24, 4.6], [50, 6], [76, 6.6], [102, 6], [130, 4.4]], 0.95, farC, edge, toeOpt);
    const farShapes = blob(L.far, { k: 2.2, step: 0.5, all: true });
    for (const f of farShapes) {
      shape(ctx, f, farC, edge, 0.45);
      blotches(ctx, f, 6, [0.6, 1.2], [0.5, 1], 'rgba(30,22,14,0.7)', 1201);
    }
    // てまえの ゆび（ほそく ながい。先に 小さな つめ）
    foot(ctx, [L.nearF[2][0], L.nearF[2][1]], [[100, 4.8], [128, 6], [154, 6.4], [182, 5.8], [208, 4.2]], 1, yel, edge, toeOpt);
    foot(ctx, [L.nearH[2][0], L.nearH[2][1]], [[18, 5], [44, 6.6], [70, 7.4], [98, 6.8], [126, 5]], 1.05, yel, edge, toeOpt);
    // からだ
    const body = bodyLine(L.body, { k: 4, step: 0.6 });
    shape(ctx, body, vgrad(ctx, -16, 20, ['#e2ae36', yel, '#f2cc5c', '#f6e2a6']), null);
    within(ctx, body, () => {
      // おなかの 白っぽい 色（どうと のどの 下の ふち）
      within(ctx, L.trunk, () => {
        ctx.fillStyle = vgrad(ctx, 2, 8, ['rgba(250,244,226,0)', 'rgba(250,244,226,0.9)']);
        ctx.fillRect(-56, 2, 66, 8);
      });
      // しっぽは つけねから 先へ すこし うすい きいろ（おとなの しっぽは 白っぽく なる）
      ctx.fillStyle = lgrad(ctx, 8, 0, 72, 0, ['rgba(250,236,190,0)', 'rgba(250,236,190,0.5)']);
      ctx.fillRect(8, -10, 70, 34);
      // くろい てんてん（ヒョウの よう。大きさ・形・間を そろえない。あたま・せなか・しっぽ・あし ぜんぶ）
      spots(ctx, body, 150, [0.7, 1.7], 'rgba(26,18,10,0.92)', 1202, (x, y) => y < along(L.back, x) + 14);
      spots(ctx, body, 90, [0.4, 0.8], 'rgba(26,18,10,0.85)', 1203);
      // しっぽの わの ような ふし（うすい すじ）
      const c = resample(L.tail, 26);
      const tw = snake(L.tail, L.tailW, 26).wAt;
      const rr = seeded(1207);
      for (let i = 2; i < 24; i += rr() < 0.3 ? 2 : 1) {
        const [x, y] = c[i];
        const dx = c[i + 1][0] - c[i - 1][0];
        const dy = c[i + 1][1] - c[i - 1][1];
        const l = Math.hypot(dx, dy);
        const h = tw(i / 25) / 2 + 1;
        stroke(ctx, [[x + (dy / l) * h, y - (dx / l) * h], [x + 0.5, y], [x - (dy / l) * h, y + (dx / l) * h]], 'rgba(120,80,30,0.22)', 0.35);
      }
    });
    // せなかの いぼ（白っぽい 小さな つぶ）と はだの つぶつぶ
    pebbles(ctx, body, 1204, { dens: 110, r: 0.5, light: 'rgba(255,250,230,0.22)', dark: 'rgba(90,60,20,0.16)' });
    within(ctx, body, () => {
      const rnd = seeded(1205);
      for (let i = 0; i < 50; i++) {
        const x = -64 + rnd() * 124;
        const y = along(L.back, x) + 1.4 + rnd() * 8;
        disc(ctx, x + 0.2, y + 0.25, 0.7, 'rgba(90,60,20,0.22)');
        disc(ctx, x - 0.1, y - 0.1, 0.45, 'rgba(255,246,214,0.45)');
      }
    });
    volume(ctx, body, { dark: 0.14, wide: 2.6, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // 口（とじて おだやか）・はなの あな・耳の あな（目の うしろの 大きめの あな）
    within(ctx, body, () => stroke(ctx, [[-93, -2], [-88, 0.4], [-80, 1.4], [-72, 1.6], [-66, 1.8]], 'rgba(70,40,16,0.75)', 0.55));
    disc(ctx, -91, -6.4, 0.6, '#3a2410');
    shape(ctx, ell(-63.4, -3.6, 0.9, 1.3, 10, 0.2), 'rgba(70,46,20,0.8)', null);
    // 目（まぶたが ある: 目の まわりに あつい まぶたの ふち。上の まぶたが すこし かぶさる）
    const ex = -78;
    const ey = -8.4;
    shape(ctx, ell(ex, ey, 5, 4.4, 20, -0.08), '#f4d886', 'rgba(90,60,20,0.75)', 0.5);
    within(ctx, ell(ex, ey, 5, 4.4, 20, -0.08), () => {
      // まぶたの ふちの 小さな うろこ
      const rnd = seeded(1206);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * PI * 2;
        disc(ctx, ex + Math.cos(a) * 4.4, ey + Math.sin(a) * 3.8, 0.55 + rnd() * 0.2, 'rgba(255,250,226,0.75)');
      }
    });
    mEye(ctx, ex, ey + 0.3, 3.2, { iris: '#a2a298', pupil: 'slit', pr: 0.42, ring: 'rgba(40,36,30,0.85)' });
    // 上の まぶた（目の 上を すこし おおう。まぶたが ある ことが わかる）
    shape(ctx, [[ex - 4, ey - 0.4], [ex - 2.4, ey - 2.6], [ex, ey - 3.3], [ex + 2.6, ey - 2.6], [ex + 4, ey - 0.6], [ex + 2.6, ey - 4.2], [ex, ey - 4.9], [ex - 2.6, ey - 4.2]], '#f0cc6a', 'rgba(90,60,20,0.7)', 0.4);
    stroke(ctx, [[ex - 3.6, ey + 1.6], [ex - 1.6, ey + 3.4], [ex + 1.8, ey + 3.4], [ex + 3.6, ey + 1.6]], 'rgba(90,60,20,0.55)', 0.4);
  },
};


// ---------- ニホントカゲ（こども。真横・左むき・じめんを はう） ----------
// 資料の 数字: 全長 15〜24cm（こどもは 6〜8cm）。しっぽは あたまから おしりまでの 1.5ばい くらい。あたまは 小さく くびと ほぼ 同じ はば、
// からだは つつ形で、あしは みじかい（ひきずる ように あるく）。うろこは なめらかで つやつや ひかる。
// こどもは くろい からだに きいろっぽい たての すじが 5本（せなかの まんなか 1本・せなかの はし 2本・わき 2本）。横から だと 3本 見える。
// しっぽは あおく 光る（メタリックな あお）。すじは しっぽの つけねで あおに とけて きえる。おなかは うすい はいいろ
const SKINK = (() => {
  // v0.26.0 見なおし: ぼうの ように 見えない よう、からだを すこし ふかく、あしを すこし 大きく した
  const G = 14.8;
  const nearF = [[-68, 4, 3.2], [-62, 9.4, 2.4], [-66.6, 12.8, 1.8]];
  const nearH = [[-26, 4.6, 3.8], [-33.4, 9.6, 2.8], [-27, 12.8, 2]];
  const farF = [[-63, 2.4, 2.6], [-57, 7.6, 2], [-60, 11.2, 1.5]];
  const farH = [[-21, 2.4, 3.2], [-26.6, 7.8, 2.4], [-21, 11.2, 1.7]];
  // くびから しっぽの 先までを 1本の 芯で（つなぎめに こぶが 出ない）。おしりは x = -22 くらい。
  // しっぽは あたまから おしりまでの 1.6ばい。つけねは どうと 同じ 太さで、ゆっくり ほそく なる。じめんに そって ゆるく まがる
  const spine = [[-76, 0.6], [-60, 0.4], [-42, 0.6], [-26, 1.4], [-8, 3], [14, 5.2], [38, 7], [60, 7.6], [78, 6.6], [92, 4.2]];
  const widths = [12.4, 13.6, 14.4, 14.6, 14.2, 13.2, 11.8, 10.4, 9, 7.6, 6.2, 5, 3.8, 2.4, 0.3];
  return {
    G, nearF, nearH, farF, farH, spine, widths,
    body: [
      { e: [-81.4, 0, 10.6, 6.4, 0.04] }, // あたま（小さく、くびと ほぼ 同じ はば）
      { e: [-88.6, 1.2, 4.8, 4.2, 0.1], k: 3 }, // はなさき
      ...tailParts(spine, widths, { n: 26, k0: 5, k1: 0.3 }),
      ...chain(nearF, 2),
      ...chain(nearH, 2.2),
    ],
    far: [...chain(farF, 1.8), ...chain(farH, 1.8)],
  };
})();
const japaneseSkink = {
  group: 'skink', level: 1, similar: ['japaneseGrassLizard', 'kishinoueSkink'],
  box: [-95, -8, 93, 18],
  draw(ctx) {
    const edge = '#0e0c0e';
    const black = '#1c1a1e';
    const S = SKINK;
    groundShadow(ctx, -82, 40, S.G + 0.6);
    // むこうがわの ゆびと あし
    const toeOpt = { nail: 0.9, nailFill: '#2a2620' };
    foot(ctx, [S.farF[2][0], S.farF[2][1]], [[120, 3.2], [146, 3.9], [170, 4.1], [194, 3.6], [216, 2.8]], 0.8, '#121012', edge, toeOpt);
    foot(ctx, [S.farH[2][0], S.farH[2][1]], [[30, 3.4], [56, 4.3], [80, 4.8], [106, 4.3], [132, 3.2]], 0.85, '#121012', edge, toeOpt);
    farFill(ctx, S.far, '#121012', edge, 1.8);
    // てまえの ゆび（みじかい あし）
    foot(ctx, [S.nearF[2][0], S.nearF[2][1]], [[110, 3.7], [136, 4.4], [162, 4.6], [188, 4.1], [212, 3.2]], 0.95, '#2a2628', edge, toeOpt);
    foot(ctx, [S.nearH[2][0], S.nearH[2][1]], [[24, 3.9], [50, 4.8], [76, 5.5], [102, 5], [130, 3.7]], 1, '#2a2628', edge, toeOpt);
    // からだ: くろ → しっぽの つけねから あおに かわる
    const body = bodyLine(S.body, { k: 4, step: 0.5 });
    shape(ctx, body, black, null);
    const T = snake(S.spine, S.widths, 48);
    within(ctx, body, () => {
      // あおい しっぽ（つけねで くろから あおへ。上は あかるい あお、下は こい あお）
      ctx.fillStyle = lgrad(ctx, -24, 0, 2, 0, ['rgba(36,96,214,0)', 'rgba(36,96,214,1)']);
      ctx.fillRect(-24, -12, 122, 34);
      ctx.fillStyle = lgrad(ctx, 0, 0, 92, 0, ['rgba(60,140,245,0)', 'rgba(60,140,245,0.8)']);
      ctx.fillRect(0, -12, 98, 34);
      stroke(ctx, T.up.slice(16).map(([x, y]) => [x, y + 1.6]), 'rgba(130,206,255,0.5)', 2);
      stroke(ctx, T.down.slice(16).map(([x, y]) => [x, y - 1.3]), 'rgba(14,36,110,0.5)', 2);
      // おなか（うすい はいいろ）。あしには ぬらない（あしは くろ）
      within(ctx, [...T.outline, [-74, 7], [-84, 6], [-96, 4], [-96, -2]], () => shape(ctx, [[-92, 4.4], [-84, 5], [-74, 5.2], [-60, 5.4], [-44, 5.6], [-30, 6], [-20, 7.4], [-14, 12], [-96, 12]], vgrad(ctx, 4.6, 8, ['#4a4a54', '#8a8a96']), null));
      // きいろい たての すじ（せなかの まんなか・せなかの はし・わき）。あたまの 先から はじまり、しっぽの つけねで あおに とけて きえる
      const fade = lgrad(ctx, -30, 0, -4, 0, ['rgba(238,222,150,1)', 'rgba(238,222,150,0)']);
      const ribbon = (pts, ws) => shape(ctx, snake(pts, ws, 40).outline, fade, null);
      // すじは はば 2.3〜2.6（小さな 絵でも 見える ように）。くろい あいだも すじと 同じ くらい のこす
      ribbon([[-90, -1.6], [-84, -5.4], [-74, -6], [-60, -6.4], [-42, -6.6], [-26, -5.8], [-10, -3.2]], [0.5, 2.2, 2.5, 2.5, 2.5, 2.2, 1.2]); // せなかの まんなか（上の ふち）
      ribbon([[-92, 0.2], [-86, -2.2], [-80, -2.8], [-72, -2.2], [-60, -2.2], [-42, -2.2], [-26, -1.4], [-8, 0.8]], [0.6, 1.9, 2.4, 2.4, 2.4, 2.4, 2, 1.2]); // せなかの はし（目の 上を とおる）
      ribbon([[-91, 3], [-85, 3.4], [-78, 3.5], [-70, 3.3], [-56, 3.4], [-42, 3.6], [-30, 4.3]], [0.6, 1.9, 2.3, 2.4, 2.4, 2, 1]); // わき（うわくちびるから うしろあしへ）
      // なめらかな まるい うろこ（ずらして ならぶ。うすく）
      ctx.beginPath();
      for (let x = -76; x < 70; x += 2.4) {
        const yc = along(S.spine, x);
        for (let r = -2; r <= 2; r++) {
          const y = yc + r * 2.3;
          const xx = x + (r & 1) * 1.2;
          ctx.moveTo(xx, y - 1.1);
          ctx.bezierCurveTo(xx + 0.9, y - 0.6, xx + 0.9, y + 0.6, xx, y + 1.1);
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 0.3;
      ctx.stroke();
      // つや（つるつるの うろこ）: あたま・せなか・しっぽの 上に ほそながい 光
      // （ひろい 光は うすく、ほそい 光を はっきり: くろい あいだが はいいろに ならない ように）
      stroke(ctx, [[-86, -3], [-78, -4.2], [-64, -4.4], [-46, -4.4], [-28, -3.6]], 'rgba(255,255,255,0.16)', 1);
      stroke(ctx, [[-84, -3.6], [-66, -4.2], [-48, -4.2]], 'rgba(255,255,255,0.6)', 0.5);
      stroke(ctx, T.up.slice(18, 42).map(([x, y]) => [x, y + 1.2]), 'rgba(255,255,255,0.6)', 0.7);
      ctx.fillStyle = rgrad(ctx, 18, 3, 20, ['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']);
      ctx.fillRect(-2, -18, 40, 40);
    });
    volume(ctx, body, { dark: 0.22, wide: 2.2, light: 0.06 });
    shape(ctx, body, null, edge, 0.5);
    // 口・はなの あな・耳の あな・目（まぶたの ある 小さな 目）
    within(ctx, body, () => stroke(ctx, [[-92.8, 2.6], [-88, 4.4], [-82, 4.9], [-77, 4.6]], 'rgba(0,0,0,0.85)', 0.5));
    disc(ctx, -91.2, 0.4, 0.45, '#000');
    shape(ctx, ell(-73.4, 1.4, 0.8, 1.1, 10), '#050405', null);
    mEye(ctx, -82.6, -0.4, 1.7, { iris: '#5a3a1e', pupil: 'round', pr: 0.55, ring: 'rgba(0,0,0,0.9)' });
  },
};


// ---------- ニホンカナヘビ（真横・左むき・まえあしを のばして あたまを あげる） ----------
// 資料の 数字: 全長 16〜27cm で、その 3ぶんの2 いじょうが しっぽ（しっぽは あたまから おしりまでの 2〜2.5ばい）。
// からだは とても ほそく、あたまは ほそながく 先が とがる。あしは ほそく、うしろあしの 4ばんめの ゆびが とても ながい。
// うろこは ざらざらで つやが ない（せなかの うろこに すじ＝キールが ある）。ニホントカゲの つるつると ちがう。
// せなかは ちゃいろ、わきに こげちゃの おび（はなさきから 目を とおって しっぽまで）、その 下に ほそい クリーム色の すじ、おなかは うすい きいろ
const KANA = (() => {
  const G = 14.4;
  const nearF = [[-64, 1.6, 2.2], [-58.6, 7.4, 1.6], [-63, 12.2, 1.2]];
  const nearH = [[-35, 3.4, 2.8], [-43.4, 8, 1.9], [-36.6, 12.6, 1.3]];
  const farF = [[-59.6, 0.4, 1.9], [-53.4, 5.8, 1.4], [-56.4, 10.4, 1.1]];
  const farH = [[-30.4, 2, 2.4], [-36.4, 6.6, 1.7], [-30.6, 10.8, 1.2]];
  // くびから しっぽの 先まで 1本の 芯。おしりは x = -34。しっぽは じめんに おりて ながく のびる（先は すこし 上がる）
  const spine = [[-74, -2], [-62, -0.6], [-48, 0.4], [-34, 2], [-18, 5], [0, 8.6], [22, 10.8], [46, 11.6], [70, 11.6], [86, 10.8], [94, 9]];
  // （v0.26.0 見なおし: ぼうに 見えない よう、どうを すこし ふかく）
  const widths = [7.8, 9, 9.6, 9.2, 8, 6.6, 5.6, 4.9, 4.3, 3.8, 3.3, 2.8, 2.4, 2, 1.6, 1.2, 0.8, 0.3];
  return {
    G, nearF, nearH, farF, farH, spine, widths,
    body: [
      { e: [-81, -3.4, 9.4, 4.1, -0.16] }, // あたま（ほそながい）
      { p: [[-94.6, -0.6], [-88, -4.6], [-82, -6.4], [-80, -1], [-86, 1.2], [-92, 0.6]], k: 3 }, // とがった はなさき
      { e: [-79, -0.8, 7.6, 2.6, -0.14], k: 3 }, // あご
      ...tailParts(spine, widths, { n: 28, k0: 4, k1: 0.3 }),
      ...chain(nearF, 1.8),
      ...chain(nearH, 2),
    ],
    far: [...chain(farF, 1.6), ...chain(farH, 1.6)],
  };
})();
const japaneseGrassLizard = {
  group: 'lacertid', level: 2, similar: ['japaneseSkink', 'kishinoueSkink'],
  box: [-95, -11, 95, 17],
  draw(ctx) {
    const edge = '#3a2814';
    const brown = '#9a7448';
    const farC = '#6e5232';
    const K = KANA;
    groundShadow(ctx, -78, 60, K.G + 0.6);
    // むこうがわの ゆびと あし（ほそく ながい ゆび）
    const toeOpt = { nail: 0.9, nailFill: '#3a2a18' };
    foot(ctx, [K.farF[2][0], K.farF[2][1]], [[118, 3], [144, 3.8], [168, 4.2], [192, 3.8], [214, 2.6]], 0.6, farC, edge, toeOpt);
    foot(ctx, [K.farH[2][0], K.farH[2][1]], [[26, 3.4], [50, 4.6], [74, 6.6], [100, 5.4], [128, 3.2]], 0.62, farC, edge, toeOpt);
    farFill(ctx, K.far, farC, edge, 1.6);
    // てまえの ゆび（うしろあしの 4ばんめの ゆびが とても ながい）
    foot(ctx, [K.nearF[2][0], K.nearF[2][1]], [[108, 3.4], [134, 4.2], [160, 4.6], [186, 4.2], [210, 3]], 0.7, brown, edge, toeOpt);
    foot(ctx, [K.nearH[2][0], K.nearH[2][1]], [[18, 3.8], [42, 5.2], [66, 7.6], [94, 6.2], [124, 3.8]], 0.72, brown, edge, toeOpt);
    const body = bodyLine(K.body, { k: 3, step: 0.45 });
    shape(ctx, body, vgrad(ctx, -9, 14, ['#a6804e', brown, '#8a6a42', '#e4d6a6']), null);
    const T = snake(K.spine, K.widths, 60);
    within(ctx, body, () => {
      // おなか（うすい きいろ）: クリームの すじの 下。あしには ぬらない（あしは ちゃいろ）
      const torso = [...T.outline, [-70, 6], [-80, 3], [-96, 2], [-96, -4]];
      within(ctx, torso, () => shape(ctx, [[-94, 0.4], [-86, 1.6], [-76, 1.8], [-64, 3], [-50, 3.6], [-38, 4.6], [-28, 7], [-20, 9.6], [-10, 12], [-10, 20], [-98, 20]], vgrad(ctx, 2, 6, ['#e8dcae', '#d8c898']), null));
      // わきの こげちゃの おび（はなさき → 目 → くび → わき → しっぽ。しっぽでは だんだん ほそく うすく）
      const band = snake([[-94.4, -1.2], [-86, -2.8], [-78, -3.2], [-70, -1.6], [-60, -0.4], [-48, 0.6], [-34, 1.8], [-18, 4.8], [0, 8.4], [22, 10.6], [50, 11.4], [80, 11.2]], [0.6, 2, 2.4, 3, 3.4, 3.6, 3.6, 3.2, 2.6, 2, 1.4, 0.6], 50);
      shape(ctx, band.outline, lgrad(ctx, -40, 0, 80, 0, ['#4a3220', '#4a3220', 'rgba(74,50,32,0.85)', 'rgba(74,50,32,0)']), null);
      // その 下の ほそい クリーム色の すじ（うわくちびる → うしろあしの つけね）
      const line = snake([[-93, 0.4], [-86, 0.4], [-78, 0], [-70, 1.2], [-60, 2], [-48, 2.6], [-38, 3.6]], [0.4, 1, 1.2, 1.2, 1.2, 1.1, 0.4], 30);
      shape(ctx, line.outline, '#f2ead0', null);
      // せなかの ちゃいろの こい 小さな てん（ふぞろい）
      blotches(ctx, body, 24, [0.5, 1.2], [0.4, 0.8], 'rgba(70,48,26,0.45)', 1401, (x, y) => y < along(K.spine, x) - 2 && x > -74 && x < 20);
      // つやの ない ざらざらの うろこ（すじ＝キールの ある うろこが ならぶ）。光の すじは 描かない
      const rk = seeded(1403);
      ctx.beginPath();
      for (let i = 0; i < 320; i++) {
        const x = -76 + rk() * 150;
        const h = x < -30 ? 4 : Math.max(0.8, 4 - (x + 30) * 0.03);
        const y = along(K.spine, x) + (rk() * 2 - 1) * h;
        const l = 0.4 + rk() * 0.5;
        ctx.moveTo(x - l, y);
        ctx.lineTo(x + l, y + (rk() - 0.5) * 0.3);
      }
      ctx.strokeStyle = 'rgba(50,34,18,0.22)';
      ctx.lineWidth = 0.35;
      ctx.stroke();
    });
    // ざらざらの はだ（小さな つぶ。光は よわく）
    pebbles(ctx, body, 1402, { dens: 90, r: 0.32, light: 'rgba(240,220,180,0.14)', dark: 'rgba(40,26,12,0.16)' });
    volume(ctx, body, { dark: 0.12, wide: 2, light: 0.04 });
    shape(ctx, body, null, edge, 0.45);
    // 口・はなの あな・耳の あな・目（まぶたの ある 目。こげちゃの おびの 中）
    // （うしろの はしは 上げない: 上げると 小さく わらって 見える）
    within(ctx, body, () => stroke(ctx, [[-94, 0.2], [-88, 0.8], [-82, 0.9], [-76, 0.9]], 'rgba(40,26,12,0.75)', 0.45));
    disc(ctx, -91.6, -2.2, 0.4, '#2a1a0c');
    shape(ctx, ell(-72.2, -1.2, 0.8, 1.1, 10), '#2a1a0c', null);
    mEye(ctx, -82.2, -3.6, 1.7, { iris: '#a0702c', pupil: 'round', pr: 0.5, ring: 'rgba(30,20,10,0.9)' });
    stroke(ctx, [[-84.4, -4.6], [-82.2, -5.7], [-80, -4.6]], 'rgba(200,170,120,0.6)', 0.35);
  },
};


// ---------- グリーンイグアナ（真横・左むき・4本あしで 立ち、あたまを すこし あげる） ----------
// 資料の 数字: 全長 1〜1.8m で、しっぽが その 3ぶんの2（あたまから おしりまでの 2ばい）。あたまは 大きく 四角っぽく、ほおが ふくらむ。
// くびから せなか・しっぽへ ほそながい とげの たてがみ（くびの うしろが いちばん 高く、しっぽへ だんだん ひくい）。
// のどの 下に 大きく たれさがる ひふ（のどぶくろ。前の ふちに 小さな とげ）。みみ（こまく）の 下に まるくて 大きな うろこ（白っぽい）。
// からだは みどりで、しっぽに くろい しま（先へ いくほど はっきり）。あしは がっしりして、ゆびは ながく するどい つめ
const IGUANA = (() => {
  const G = 27;
  // あしは つけねが 太く 力づよく、まえうで・すねは ほそく なる（ひじは うしろへ、ひざは 前へ まがる）。
  // v0.26.0 見なおし: まえは あしが 同じ 太さの ぼうで、からだとの あいだに 水かきの ような ひふが できて いたので、ほそく して つなぎめを 小さく した
  const nearF = [[-58, 5, 4.4], [-50.5, 15.5, 2.6], [-56.6, 23.6, 1.8]];
  const nearH = [[-30, 6, 5.6], [-40, 18.5, 3], [-31.6, 25, 2]];
  const farF = [[-52, 3.4, 3.8], [-45, 13.4, 2.3], [-48.6, 21, 1.6]];
  const farH = [[-24, 4, 5], [-34, 16, 2.7], [-25.6, 22.4, 1.8]];
  // しっぽ（おしり x = -26 から。じめんへ おりて ゆるく まがり、先は すこし 上がる）
  const tail = [[-26, 2], [-10, 7], [8, 12.6], [30, 17.4], [52, 20.4], [72, 21.4], [88, 20], [97, 16.6]];
  const tailW = [12, 10.6, 9, 7.8, 6.6, 5.4, 4.4, 3.4, 2.4, 1.4, 0.4];
  return {
    G, nearF, nearH, farF, farH, tail, tailW,
    body: [
      { e: [-81, -9.6, 11, 6.4, -0.14] }, // あたま（大きく 四角っぽい）
      { e: [-89.4, -6.8, 5, 4.6, -0.1], k: 4 }, // はなさき（まるい）
      { e: [-76, -4.6, 8.4, 5.8, 0.1], k: 5 }, // ほお（ふくらむ）
      { c: [-71, -6, 7.6, -60, -2, 9], k: 5 }, // くび（太い）
      { e: [-46, 0.6, 22, 9, 0.04] }, // どう
      // のどぶくろ（あごの 下から むねまで たれさがる うすい ひふ）
      { p: [[-87, -3.6], [-84.6, 1.4], [-80.6, 6.4], [-75.6, 10], [-70.4, 10.8], [-65.6, 8.4], [-62, 4], [-66, -0.6], [-74, -1.6], [-82, -2.6]], k: 2.4 },
      ...tailParts(tail, tailW, { n: 22, k0: 6, k1: 0.4 }),
      ...chain(nearF, 2),
      { e: [-49.4, 15.8, 1.9, 1.6, 0.4], k: 0.8 }, // ひじの でっぱり（うしろへ）
      ...chain(nearH, 2.2),
    ],
    far: [...chain(farF, 1.8), ...chain(farH, 2)],
    // せなかの 線（たてがみの とげを ならべる）
    back: [[-80, -15.6], [-70, -13.2], [-62, -10.6], [-50, -8.6], [-36, -8], [-26, -6.2], [-10, -0.8], [8, 5.2], [30, 11.4], [52, 15], [72, 16.6], [88, 16.4]],
  };
})();
const greenIguana = {
  group: 'iguana', level: 1, similar: ['frilledLizard', 'komodoDragon'],
  box: [-96, -22, 98, 34],
  draw(ctx) {
    const edge = '#1e3414';
    const green = '#5ea83c';
    const farC = '#3e7428';
    const I = IGUANA;
    groundShadow(ctx, -72, 80, I.G + 0.6);
    const toeOpt = { nail: 2, nailFill: '#2e2a1e', bend: 0.1 };
    // むこうがわの ゆびと あし（こい 色）
    foot(ctx, [I.farF[2][0], I.farF[2][1]], [[112, 4.6], [138, 5.6], [162, 6], [186, 5.4], [210, 4]], 1.3, farC, edge, toeOpt);
    foot(ctx, [I.farH[2][0], I.farH[2][1]], [[24, 5.4], [48, 7], [72, 8.6], [98, 7.2], [126, 4.4]], 1.35, farC, edge, toeOpt);
    farFill(ctx, I.far, farC, edge, 2.8, 0.6);
    // てまえの ゆび（ながく、先に するどい つめ）
    foot(ctx, [I.nearF[2][0], I.nearF[2][1]], [[104, 5.2], [130, 6.4], [156, 7], [182, 6.4], [206, 4.6]], 1.5, green, edge, toeOpt);
    foot(ctx, [I.nearH[2][0], I.nearH[2][1]], [[16, 6], [40, 8], [64, 10], [92, 8.4], [122, 5]], 1.55, green, edge, toeOpt);
    // たてがみの とげ（からだより 先に 描き、つけねを からだの 中に しずめる）。とげと とげの あいだを すこし あけて、くしに 見えない ように
    const T = snake(I.tail, I.tailW, 50);
    // とげを たてる 線: くび・せなかは I.back、こしから うしろは しっぽの ほんとうの 上の ふち（I.back は しっぽでは 2〜4 上に ういて いて、
    // そこに たてると とげの まるい つけねが しっぽの 上に のり、くいの ならびに 見えた）。x = -30〜-18 で なめらかに うつす
    const crestY = (x) => {
      const b = along(I.back, x);
      if (x < -30) return b;
      return b + (along(T.up, x) - 0.5 - b) * Math.min(1, (x + 30) / 12);
    };
    const rnd = seeded(1501);
    const spikes = [];
    for (let x = -75; x < 86; ) {
      const t = (x + 75) / 161;
      // くびの うしろ（x = -64 ちかく）が いちばん 高く、しっぽへ ひくく。高さは 1本ずつ ふぞろい。
      // しっぽの うしろ 3ぶんの1（x > 55 くらい）には ない（ほんものも しっぽの 先は なめらか）
      const env = (x < -64 ? 3 + (x + 75) * 0.56 : 9.4 * (1 - t) ** 1.35 + 0.5) + 1.6 * Math.min(1, Math.max(0, (x + 30) / 12));
      const fade = x > 16 ? Math.max(0, (60 - x) / 44) ** 0.8 : 1;
      const h = env * fade * (0.72 + rnd() * 0.42);
      if (h > (x > 16 ? 1.05 : 0.8)) spikes.push([x, crestY(x), h]);
      x += 2.4 + t * 1.2 + rnd() * 0.8;
    }
    for (const [x, y, h] of spikes) {
      const lean = 0.3 * h;
      if (x > -20) {
        // こしから しっぽ: つけねの ひろい とがった 三角（つけねの かどを まるめない）
        const hw = Math.max(0.36 * h, 0.6);
        shape(ctx, [[x - hw, y + 3, 1], [x - hw * 0.5 + lean * 0.35, y - h * 0.4], [x + lean, y - h, 1], [x + hw * 0.55 + lean * 0.4, y - h * 0.35], [x + hw * 1.1, y + 3, 1]], lgrad(ctx, x, y, x, y - h, ['#5e9e40', '#c4dc7a']), edge, 0.3);
        continue;
      }
      const w = Math.min(1, 0.55 + h * 0.06);
      shape(ctx, [[x - w, y + 2.6], [x - w * 0.5, y - h * 0.45], [x + lean, y - h, 1], [x + w * 0.7, y - h * 0.4], [x + w * 1.1, y + 2.6]], lgrad(ctx, x, y, x, y - h, ['#5e9e40', '#c4dc7a']), edge, 0.3);
    }
    // からだ
    const body = bodyLine(I.body, { k: 4, step: 0.6 });
    shape(ctx, body, vgrad(ctx, -18, 26, ['#4e9230', green, '#74b450', '#bcd890']), null);
    within(ctx, body, () => {
      // おなかの うすい みどり
      within(ctx, ell(-46, 0.6, 22, 9, 24, 0.04), () => {
        // （下の はしで 0 に もどす: あしの つけねに だえんの ふちの 線が 出ない ように）
        ctx.fillStyle = vgrad(ctx, 3, 9.6, ['rgba(200,226,150,0)', 'rgba(200,226,150,0.66)', 'rgba(200,226,150,0)']);
        ctx.fillRect(-70, 3, 50, 8);
      });
      // のどぶくろ（すこし きいろっぽい みどり。ふちに そって こい すじ）
      const dew = [[-87, -3.6], [-84.6, 1.4], [-80.6, 6.4], [-75.6, 10], [-70.4, 10.8], [-65.6, 8.4], [-62, 4], [-66, -0.6], [-74, -1.6], [-82, -2.6]];
      shape(ctx, dew, 'rgba(176,206,108,0.75)', null);
      stroke(ctx, [[-84, -1], [-80, 4.6], [-74.6, 8.4], [-69.6, 8.8]], 'rgba(40,70,24,0.3)', 0.6);
      // からだの こい みどりの ななめの おび（うすく。ふぞろい）
      const rb = seeded(1504);
      for (const [x, w] of [[-63, 2.6], [-53, 4], [-42.6, 3], [-33, 3.6]]) {
        const j = () => (rb() - 0.5) * 1.6;
        shape(ctx, [[x + j(), -10], [x + w + j(), -10], [x + w - 1.6 + j(), -2], [x + w - 3 + j(), 6], [x - 3.2 + j(), 6], [x - 1.4 + j(), -2]], 'rgba(40,90,30,0.2)', null);
      }
      // しっぽの くろい しま（先へ いくほど こく、はばは ふぞろい）
      tailBands(ctx, I.tail, 0.18, 0.98, [4.6, 8], [3.6, 6.4], 4.6, 'rgba(26,30,18,0.82)', 1502, { broken: 0.12 });
      // くびの まるい うろこの つぶ（いぼ）
      for (const [x, y, r] of [[-66, -8.6, 1.3], [-62.6, -7.4, 1.1], [-68.4, -5.6, 1], [-64, -4.6, 0.9], [-60, -5.4, 1]]) {
        disc(ctx, x + 0.2, y + 0.3, r, 'rgba(30,60,20,0.4)');
        disc(ctx, x - 0.1, y - 0.1, r * 0.8, '#8cc464');
      }
    });
    pebbles(ctx, body, 1503, { dens: 110, r: 0.5, light: 'rgba(230,250,200,0.22)', dark: 'rgba(20,50,10,0.2)' });
    volume(ctx, body, { dark: 0.16, wide: 3, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // のどぶくろの 前の ふちの 小さな とげ（つけねは のどぶくろの 中に しずめ、外の 2辺だけ ふちを 描く）
    const dewEdge = [[-87.4, -3.6], [-85, 1.4], [-81, 6.6], [-75.8, 10.4]];
    const rd = seeded(1505);
    for (let i = 0; i < dewEdge.length - 1; i++) {
      const [ax, ay] = dewEdge[i];
      const [bx, by] = dewEdge[i + 1];
      const l = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / l;
      const uy = (by - ay) / l;
      const nx = -uy;
      const ny = ux;
      for (const f of [0.22, 0.7]) {
        const x = ax + (bx - ax) * f;
        const y = ay + (by - ay) * f;
        const h = 1.8 + rd() * 0.7;
        const p0 = [x - ux * 0.9 - nx * 1.2, y - uy * 0.9 - ny * 1.2];
        const tip = [x + nx * h + ux * 0.7, y + ny * h + uy * 0.7];
        const p1 = [x + ux * 0.9 - nx * 1.2, y + uy * 0.9 - ny * 1.2];
        shape(ctx, [p0, [...tip, 1], p1], '#94b85e', null);
        stroke(ctx, [[x - ux * 0.9, y - uy * 0.9], tip, [x + ux * 0.9, y + uy * 0.9]], edge, 0.35, false);
      }
    }
    // 口（とじて おだやか）・はなの あな
    within(ctx, body, () => stroke(ctx, [[-93.6, -4.6], [-90, -3.2], [-85, -2.6], [-79, -2.8], [-75.6, -3.6]], 'rgba(20,40,12,0.75)', 0.6));
    shape(ctx, ell(-91, -8.6, 1, 0.8, 10), '#1e3414', null);
    // こまく（目の うしろ）と、その 下の まるくて 大きな うろこ（白っぽい）
    shape(ctx, ell(-72.6, -11.4, 2, 2.6, 14, 0.2), '#6a8a4a', 'rgba(20,40,12,0.6)', 0.4);
    const sx = -73.4;
    const sy = -5.4;
    disc(ctx, sx + 0.3, sy + 0.4, 3.4, 'rgba(20,40,12,0.35)');
    disc(ctx, sx, sy, 3.3, rgrad(ctx, sx - 1, sy - 1.2, 4, ['#f2f4e4', '#cdd8b4', '#a6b88c']), 'rgba(30,50,20,0.7)', 0.45);
    // 目（まぶたの ある まるい 目。きんいろ）
    mEye(ctx, -82.6, -11.6, 2, { iris: '#d0a030', pupil: 'round', pr: 0.42, ring: 'rgba(20,30,10,0.9)' });
    stroke(ctx, [[-85.6, -12.6], [-82.6, -14.4], [-79.6, -12.6]], 'rgba(20,40,12,0.55)', 0.5);
    stroke(ctx, [[-85, -10], [-82.6, -9], [-80.2, -10]], 'rgba(20,40,12,0.35)', 0.4);
  },
};


// ---------- エボシカメレオン（オス。真横・左むき・よこに のびた えだを あるく） ----------
// 資料の 数字: オス 45〜65cm（しっぽが はんぶん）。オスの あたまの かぶと（カスク）は とても 高く、目の 上から あたまの 高さの 2ばい ちかく もりあがる。
// からだは よこから おしつぶした ように うすく 高い。せなかは まるく 弓なりで、ふちに 小さな とげの ならび。
// しっぽは まいて うずまきに する（えだに まきつける）。あしは ほそながく、ゆびは 2本と 3本の たばに なって ミトンの ように えだを はさむ。
// 目は もりあがった とう（つつ）の 先に 小さな ひとみ（左右 べつべつに うごく）。口は 下がり気味に とじる。
// 色は みどりに きいろ・オレンジ・水色の たての しまと ちゃいろの てん（オスは 色が こい）
const CHAM = (() => {
  // えだ（上の ふち y = 17）
  const nearF = [[-25, -1, 4], [-21, 8.6, 2.8], [-32, 15.2, 2.2]];
  const nearH = [[13, -1, 4.6], [8.6, 8.6, 3.2], [21, 15.2, 2.4]];
  const farF = [[-20, -3, 3.4], [-12, 6.6, 2.4], [-17, 14.6, 1.9]];
  const farH = [[18, -3, 4], [8, 6, 2.8], [9, 14.6, 2.1]];
  // しっぽ: おしりから うしろ下へ おりて えだの 前を とおり、えだの 下で うずまきに まく（はらがわへ まく）
  const tail = [[18, -8], [28, -4], [36, 3], [42, 13], [44.6, 24], [45, 32]];
  for (let k = 1; k <= 15; k++) {
    const th = (k / 15) * PI * 2.3;
    const r = 9 - (th / (PI * 2.3)) * 6.4;
    tail.push([36 + Math.cos(th) * r, 36 + Math.sin(th) * r - (k === 1 ? 0.6 : 0)]);
  }
  const tailW = [11, 9.4, 8, 7, 6.2, 5.6, 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.4, 0.8];
  const casque = [[-61, -19], [-57.6, -27], [-52, -38.6], [-45.6, -48.6], [-39.6, -55.6], [-34.4, -58.6], [-30.6, -56], [-28.6, -46], [-27, -36], [-27.4, -27], [-36, -21], [-48, -18]];
  return {
    nearF, nearH, farF, farH, tail, tailW, casque,
    body: [
      { p: casque, k: 3 }, // かぶと（カスク）
      { e: [-47, -16.4, 13, 9.4, 0.14] }, // あたま
      { e: [-57.6, -16.4, 5.8, 5, 0.3], k: 3 }, // はなさき
      { e: [-45, -9.4, 12, 5, 0.12], k: 4 }, // あご・のど
      { e: [-4, -11.4, 27, 15.4, 0.05] }, // どう（うすく 高い）
      { e: [-12, -21, 18, 8.4, 0.1], k: 8 }, // かたの まるい せなか
      ...tailParts(tail, tailW, { n: 40, k0: 6, k1: 0.3 }),
      ...chain(nearF, 3),
      ...chain(nearH, 3.2),
    ],
    far: [...chain(farF, 2.4), ...chain(farH, 2.6)],
    // せなかの 線（とげを ならべる）
    back: [[-30, -27], [-22, -29.2], [-12, -30.4], [-2, -29.6], [8, -26.6], [16, -21.6], [22, -15.6], [28, -9]],
  };
})();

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

const veiledChameleon = {
  group: 'chameleon', level: 1, similar: ['greenIguana', 'pantherChameleon'],
  box: [-78, -60, 76, 48],
  draw(ctx) {
    const edge = '#1a3412';
    const green = '#4ea846';
    const farC = '#2e7030';
    const C = CHAM;
    const top = 17;
    const bar = 6;
    // むこうがわの あし（えだの むこうを つかむ。こい 色）
    farFill(ctx, C.far, farC, edge, 2.4, 0.6);
    for (const J of [C.farF, C.farH]) {
      const [x, y] = J[2];
      shape(ctx, [[x - 2, y - 0.6], [x - 2.8, top + 0.8], [x + 2.6, top + 0.8], [x + 2, y]], farC, edge, 0.4);
      // ゆびの たばの さかいと 小さな つめ（ただの こぶに 見えない ように）
      stroke(ctx, [[x - 0.1, y + 0.4], [x + 0.1, top - 0.2]], 'rgba(10,30,8,0.6)', 0.4);
      for (const dx of [-1.7, 1.6]) disc(ctx, x + dx, top - 0.5, 0.42, '#2a2418');
    }
    // えだ（みじかく 切った よこの えだ。木の かわの すじ）
    const branch = [[-76, top + 0.4], [-60, top - 0.2], [-30, top + 0.2], [0, top], [30, top + 0.4], [60, top - 0.2], [74, top + 0.2], [75.4, top + bar * 0.5], [74, top + bar - 0.2], [40, top + bar], [0, top + bar + 0.4], [-40, top + bar], [-76, top + bar - 0.2], [-77.4, top + bar * 0.5]];
    shape(ctx, branch, vgrad(ctx, top, top + bar, ['#a07a52', '#7a5636', '#523822']), '#3a2616', 0.5);
    within(ctx, branch, () => {
      const rb = seeded(1601);
      for (let i = 0; i < 26; i++) {
        const x = -76 + rb() * 150;
        const y = top + 1 + rb() * (bar - 2);
        stroke(ctx, [[x, y], [x + 3 + rb() * 6, y + (rb() - 0.5) * 0.8]], 'rgba(50,32,18,0.5)', 0.4);
      }
    });
    shape(ctx, ell(74.6, top + bar / 2, 1.1, bar / 2 - 0.2, 14), '#c8a678', '#3a2616', 0.4);
    // からだ（かぶと・どう・しっぽ・手前の あし）
    const body = bodyLine(C.body, { k: 4, step: 0.6 });
    // のど・おなかの とげの ならび（オスの 白っぽい とげ）。からだより 先に 描き、つけねを りんかくの 中に しずめて 先だけ 外へ 出す
    // （りんかくが そのまま やわらかい ぎざぎざに なる）。口の かどより うしろから はじめ、間・長さを ふぞろいに、ところどころ ぬかす。
    // v0.26.0 見なおし: まえは 白い 同じ 三角を 口の すぐ 下から 同じ 間で からだの 中に ならべて いて、口の 下の 歯や ファスナーに 見えたので
    {
      // たての 線 x と りんかくの 交わる 点のうち、y が guess に いちばん ちかい もの
      const edgeY = (x, guess) => {
        let best = guess;
        let bd = 1e9;
        for (let i = 0; i < body.length; i++) {
          const [ax, ay] = body[i];
          const [bx, by] = body[(i + 1) % body.length];
          if ((ax - x) * (bx - x) > 0 || ax === bx) continue;
          const y = ay + ((by - ay) * (x - ax)) / (bx - ax);
          if (Math.abs(y - guess) < bd) { bd = Math.abs(y - guess); best = y; }
        }
        return best;
      };
      const rv = seeded(1606);
      for (let x = -40; x < 8; x += 1.8 + rv() * 1.6) {
        const guess = 3.4 + Math.abs(x + 6) * -0.04;
        const len = 0.8 + rv() * 0.8;
        const hw = 0.5 + rv() * 0.35;
        const lean = (rv() - 0.3) * 0.6;
        // まえあしの つけねの あたりと、ところどころは ぬかす。のどの 下（まえあしより 前）にも おかない
        // （v0.26.0 見なおし: のどの 下は りんかくが むねへ もちあがる ところで 1本しか のこらず、あごの 下に はなれた とげが 1本 ぶらさがって 見えた）。
        // 乱数を つかう じゅんばんは まえと 同じに して、おなかの とげの ならびは かえない
        if ((x > -31 && x < -20) || rv() < 0.14 || x < -20) continue;
        const y = edgeY(x, guess);
        // （うしろあしの つけねでは おなかの ふちが あしの 中に きえるので、はなれた ふち＝あしの ふちには おかない）
        if (Math.abs(y - guess) > 2.5) continue;
        // りんかくの むき（すこし ずらした 2点から）→ 外むきの 法線
        const y0 = edgeY(x - 0.8, y);
        const y1 = edgeY(x + 0.8, y);
        const tx = 1.6;
        const ty = y1 - y0;
        const l = Math.hypot(tx, ty);
        const nx = -ty / l;
        const ny = tx / l;
        const ux = tx / l;
        const uy = ty / l;
        const p0 = [x - ux * hw - nx * 1.5, y - uy * hw - ny * 1.5];
        const p1 = [x + ux * hw - nx * 1.5, y + uy * hw - ny * 1.5];
        const tip = [x + nx * len + ux * lean, y + ny * len + uy * lean, 1];
        shape(ctx, [p0, tip, p1], 'rgba(226,236,196,0.85)', 'rgba(26,52,18,0.8)', 0.3);
      }
    }
    // せなかの とげ（からだより 先に。つけねを しずめる）
    const rs = seeded(1602);
    for (let x = -28; x < 26; x += 2.4 + rs() * 0.8) {
      const y = along(C.back, x);
      const h = (x < 0 ? 2.6 : 2.6 - x * 0.07) * (0.7 + rs() * 0.5);
      shape(ctx, [[x - 1, y + 1.6], [x + 0.3, y - h, 1], [x + 1.2, y + 1.6]], '#5cb050', edge, 0.35);
    }
    shape(ctx, body, vgrad(ctx, -58, 40, ['#5ab84e', green, '#3e9440', '#4aa046']), null);
    within(ctx, body, () => {
      // たての しま（きいろ・オレンジ と 水色）。ふちは なみうち、はばは ふぞろいで、せなかと おなかの 近くで うすく なる
      const rb = seeded(1603);
      const band = (x0, w, rgb, y0 = -32, y1 = 6, a = 0.85) => {
        const left = [];
        const right = [];
        for (let k = 0; k <= 6; k++) {
          const y = y0 + ((y1 - y0) * k) / 6;
          const bow = Math.sin((k / 6) * PI) * 1.2;
          left.push([x0 - bow + (rb() - 0.5) * 1.8, y]);
          right.unshift([x0 + w * (0.7 + rb() * 0.5) + bow + (rb() - 0.5) * 1.8, y]);
        }
        shape(ctx, left.concat(right), vgrad(ctx, y0, y1, [`rgba(${rgb},${a * 0.25})`, `rgba(${rgb},${a})`, `rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.35})`]), null);
      };
      // （はばは 2.5〜7 と ふぞろいに。きいろの 1本は わきの まんなかで 切れ、水色の 1本は まだらに なる: 旗の ように そろって 見えない ように）
      band(-26.6, 6.4, '240,200,60');
      band(-17.2, 2.6, '110,196,196', -30, 4, 0.5);
      band(-10, 5.4, '242,186,52', -32, -12.6);
      band(-8.6, 4.2, '242,186,52', -10.4, 6);
      for (const [x, y, rx, ry, r] of [[1.6, -23, 2, 3.6, 0.2], [2.8, -12.4, 1.5, 2.4, -0.3], [1.2, -3.4, 1.9, 2.2, 0.4]]) {
        shape(ctx, ell(x, y, rx, ry, 10, r).map(([px, py], i) => [px + (i % 3 - 1) * 0.3, py]), 'rgba(110,196,196,0.5)', null);
      }
      band(6.6, 6.6, '236,170,50', -28, 5);
      band(17.8, 2.6, '110,196,196', -22, 2, 0.45);
      band(23.6, 3.6, '236,190,60', -14, 6, 0.7);
      // あたまと かぶとの きいろっぽい すじ（口の 下から のど）
      stroke(ctx, [[-60, -12.6], [-52, -10.4], [-44, -9.4], [-36, -8.6]], 'rgba(230,220,120,0.7)', 2);
      // ちゃいろの てん（しまの ふちに ふぞろいに）
      spots(ctx, body, 40, [0.5, 1.2], 'rgba(110,70,30,0.5)', 1604, (x, y) => x > -30 && x < 30 && y < 4);
      // しっぽの うすい しま
      tailBands(ctx, C.tail, 0.22, 0.8, [4, 6], [2.4, 3.6], 3, 'rgba(220,200,70,0.45)', 1605, { broken: 0 });
    });
    pebbles(ctx, body, 1607, { dens: 120, r: 0.5, light: 'rgba(230,255,210,0.24)', dark: 'rgba(10,40,10,0.2)' });
    volume(ctx, body, { dark: 0.16, wide: 3, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // かぶとの ふちの すじ（かぶとの うしろの ふちに そって こい 線）
    within(ctx, body, () => stroke(ctx, [[-56, -26], [-50, -38], [-43, -48.4], [-36, -55]], 'rgba(220,230,120,0.55)', 1.2));
    // 口（とじる。目の 下を とおって うしろへ すこし 下がる）
    within(ctx, body, () => stroke(ctx, [[-63, -15.4], [-58, -12.6], [-50, -11.4], [-42, -11.6]], 'rgba(16,36,12,0.75)', 0.6));
    disc(ctx, -60.6, -19.2, 0.5, '#15300f');
    // とうの ような 目（まるく もりあがり、うろこの わが かさなる。先に 小さな ひとみ）
    const ex = -48;
    const ey = -20.4;
    disc(ctx, ex + 0.6, ey + 0.8, 6.6, 'rgba(10,30,8,0.35)');
    disc(ctx, ex, ey, 6.4, rgrad(ctx, ex - 2.4, ey - 2.6, 8, ['#8cd070', '#4ea846', '#2e7a30']), edge, 0.5);
    for (const r of [5, 3.6, 2.3]) stroke(ctx, ell(ex - (6.4 - r) * 0.3, ey, r, r, 20).concat([ell(ex - (6.4 - r) * 0.3, ey, r, r, 20)[0]]), 'rgba(16,50,12,0.35)', 0.4);
    disc(ctx, ex - 2, ey, 1.5, '#d8b040', 'rgba(10,20,6,0.8)', 0.3);
    disc(ctx, ex - 2, ey, 0.85, '#080806');
    disc(ctx, ex - 2.4, ey - 0.5, 0.3, 'rgba(255,255,255,0.85)');
    // ミトンの あし（てまえ）
    mitten(ctx, [C.nearF[2][0], C.nearF[2][1]], top, bar, '#58b04e', farC, edge, 1);
    mitten(ctx, [C.nearH[2][0], C.nearH[2][1]], top, bar, '#58b04e', farC, edge, -1);
  },
};


// ---------- エリマキトカゲ（真横・左むき・うしろあし 2本で 立って はしる） ----------
// 資料の 数字: 全長 60〜90cm で、はんぶん いじょうが しっぽ（あたまから おしりまでの 2ばい ちかく）。
// おどろくと くびの まわりの えりまき（ひふの まく。ほねの ような すじが かさの ほねの ように ならぶ）を かさの ように ひろげ、
// からだを たてて うしろあし 2本で はしる。うしろあしは ながく、まえあしは だらりと さげる。しっぽは ほそく ながく、うしろに もちあげる。
// えりまきの 直径は あたまから おしりまでと 同じ くらい。色は まんなかが あか〜オレンジ、外へ きいろ、ふちに こい ちゃいろ〜くろと 白い てん。
// からだは はいいろっぽい ちゃいろに こい まだら。口は とじて 描く（ほんとうは 口を あけて おどかす ことが 多い が、おだやかな 絵に する）
const FRILL = (() => {
  const G = 40;
  const nearH = [[-6, 10, 5.4], [-18, 21, 3.4], [-11, 33.4, 2.4], [-17.6, 38.4, 1.6]];
  const farH = [[-4, 11.5, 4.2], [8.6, 19.6, 3.2], [19.6, 26.6, 2.2], [26.6, 32.6, 1.5]];
  const nearF = [[-31, -9, 3.2], [-28, 2, 2.2], [-36, 7, 1.6]];
  const farF = [[-26, -11, 2.8], [-21.6, 0, 2], [-29, 4.6, 1.5]];
  // しっぽ（ほそく ながく、うしろへ のびて ゆるく 上へ もちあげる）
  const tail = [[-4, 12], [10, 17], [30, 18.4], [52, 14], [72, 5], [88, -7], [99, -21]];
  const tailW = [8.4, 6.6, 5.2, 4.2, 3.4, 2.8, 2.2, 1.7, 1.2, 0.7, 0.25];
  return {
    G, nearH, farH, nearF, farF, tail, tailW,
    body: [
      { e: [-18, -0.4, 19.6, 8.8, 0.66] }, // どう（ななめに 立てる）
      { c: [-34, -14, 5.6, -44, -22, 5], k: 4 }, // くび（えりまきの うしろ）
      ...tailParts(tail, tailW, { n: 30, k0: 5, k1: 0.3 }),
      ...chain(nearH, 3.4),
      ...chain(nearF, 2.2),
    ],
    // あたま（トカゲの あたま: 上は ひらたく、はなさきは ながく とがり、ほおは ふくらまない。目の 上に ほねの でっぱり）
    // v0.26.0 見なおし: まえは みじかく まるい まめ形で 犬・ぶたの 顔に 見えたので、ほそながく とがらせた
    head: [
      { e: [-49.6, -28.6, 7.6, 5.2, -0.06] }, // あたまの うしろ
      { c: [-51, -28.4, 5.2, -63, -27, 2.4], k: 2.4 }, // はなづら（上は まっすぐ、先へ ほそく）
      { e: [-64, -27, 2.4, 2.2, 0], k: 1 }, // はなさき
      { e: [-53, -25.4, 9.6, 2.6, -0.04], k: 2 }, // した あご（まっすぐ）
      { e: [-52.8, -32.4, 3.4, 1.1, -0.08], k: 1.4 }, // 目の 上の ほねの でっぱり
    ],
    far: [...chain(farH, 3), ...chain(farF, 2)],
  };
})();
const frilledLizard = {
  group: 'agama', level: 2, similar: ['greenIguana'],
  box: [-68, -58, 102, 42],
  draw(ctx) {
    const edge = '#33261a';
    const skin = '#8c7860';
    const farC = '#62523e';
    const F = FRILL;
    groundShadow(ctx, -36, 30, F.G);
    // むこうがわの あし（うしろへ けりだす あし・まえあし）
    foot(ctx, [F.farH[3][0], F.farH[3][1]], [[38, 4.6], [52, 6], [64, 6.6], [76, 6], [90, 4.2]], 0.95, farC, edge, { nail: 1.2, nailFill: '#2a2018' });
    foot(ctx, [F.farF[2][0], F.farF[2][1]], [[96, 2.4], [114, 3], [132, 3.2], [150, 3], [168, 2.4]], 0.6, farC, edge, { nail: 0.7 });
    farFill(ctx, F.far, farC, edge, 2.6, 0.5);
    // てまえの あしの ゆび（ふみこんだ 足は ゆびを じめんに 前へ ひろげる）
    foot(ctx, [F.nearH[3][0], F.nearH[3][1]], [[156, 5.4], [166, 7.4], [175, 9], [184, 8], [193, 5.4]], 1.1, skin, edge, { nail: 1.4, nailFill: '#2a2018', bend: 0.04 });
    foot(ctx, [F.nearF[2][0], F.nearF[2][1]], [[92, 2.6], [110, 3.2], [128, 3.6], [146, 3.2], [164, 2.6]], 0.7, skin, edge, { nail: 0.8 });
    // からだ
    const body = bodyLine(F.body, { k: 4, step: 0.55 });
    shape(ctx, body, lgrad(ctx, -40, -20, 10, 30, ['#9c8a70', skin, '#76644e']), null);
    within(ctx, body, () => {
      blotches(ctx, body, 40, [1.2, 3], [0.8, 1.8], 'rgba(60,44,30,0.5)', 1701);
      tailBands(ctx, F.tail, 0.1, 0.95, [5, 9], [2.4, 4.4], 3, 'rgba(60,44,30,0.45)', 1702, { broken: 0.4 });
      // おなかがわ（むね〜はら）の すこし あかるい 色
      stroke(ctx, [[-36, -4], [-26, 6], [-14, 13], [-4, 17]], lgrad(ctx, -36, -4, -4, 17, ['rgba(220,200,170,0)', 'rgba(220,200,170,0.45)', 'rgba(220,200,170,0.4)', 'rgba(220,200,170,0)']), 3.4);
    });
    pebbles(ctx, body, 1703, { dens: 110, r: 0.45, light: 'rgba(250,236,210,0.2)', dark: 'rgba(40,28,16,0.2)' });
    volume(ctx, body, { dark: 0.16, wide: 2.6, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // えりまき（くびの まわりに かさの ように ひろがる。ななめ前から 見て たて長の だえん）。手前の はんぶんは くびと かたを おおう
    const cx = -45;
    const cy = -25;
    const rx = 16.4;
    const ry = 29.4;
    const rot = 0.5;
    const cs = Math.cos(rot);
    const sn = Math.sin(rot);
    const P = (a, f = 1) => {
      // ふちは かさの ほね（すじ）の 先で すこし とがり、あいだで へこむ
      const x = Math.cos(a) * rx * f;
      const y = Math.sin(a) * ry * f;
      return [cx + x * cs - y * sn, cy + x * sn + y * cs];
    };
    const ribs = 18;
    const outline = [];
    for (let i = 0; i < ribs; i++) {
      const a0 = (i / ribs) * PI * 2;
      const a1 = ((i + 0.5) / ribs) * PI * 2;
      outline.push([...P(a0, 1.04), 1], P(a1, 0.93));
    }
    shape(ctx, outline, rgrad(ctx, cx, cy, 26, ['#c8361c', '#de5a22', '#ee9a30', '#f4c850', '#e8b040']), edge, 0.55);
    within(ctx, outline, () => {
      // かさの ほねの あいだの ひだ（こい・うすいが こうごに。ひだの 影）
      for (let i = 0; i < ribs; i++) {
        const a0 = (i / ribs) * PI * 2;
        const a1 = ((i + 0.5) / ribs) * PI * 2;
        const a2 = ((i + 1) / ribs) * PI * 2;
        shape(ctx, [[cx, cy], P(a0, 1.1), P(a1, 1.05)], 'rgba(120,40,10,0.16)', null);
        shape(ctx, [[cx, cy], P(a1, 1.05), P(a2, 1.1)], 'rgba(255,240,200,0.1)', null);
      }
      // ふちの こい ちゃいろ〜くろの まだらと 白い てん（ふぞろい）
      const rr = seeded(1704);
      for (let i = 0; i < 16; i++) {
        const a = rr() * PI * 2;
        const f = 0.78 + rr() * 0.18;
        const [x, y] = P(a, f);
        shape(ctx, ell(x, y, 1.6 + rr() * 2.2, 1.2 + rr() * 1.4, 9, a), 'rgba(40,20,10,0.75)', null);
      }
      stroke(ctx, Array.from({ length: 37 }, (_, i) => P((i / 36) * PI * 2, 0.98)), 'rgba(50,26,12,0.55)', 1.8);
      for (let i = 0; i < 22; i++) {
        const a = rr() * PI * 2;
        const [x, y] = P(a, 0.62 + rr() * 0.3);
        disc(ctx, x, y, 0.4 + rr() * 0.5, 'rgba(255,246,220,0.75)');
      }
      // かさの ほね（まんなかから ふちの とがりへ）
      ctx.beginPath();
      for (let i = 0; i < ribs; i++) {
        const [x, y] = P((i / ribs) * PI * 2, 1.02);
        ctx.moveTo(cx + (x - cx) * 0.2, cy + (y - cy) * 0.2);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(110,40,14,0.5)';
      ctx.lineWidth = 0.55;
      ctx.stroke();
      // まんなか（くびの つけね）の かげ
      ctx.fillStyle = rgrad(ctx, cx + 1, cy, 9, ['rgba(60,20,8,0.45)', 'rgba(60,20,8,0)']);
      ctx.fillRect(cx - 10, cy - 10, 20, 20);
    });
    // あたま（えりまきの まんなかから 前へ 出る）。うしろの ふちは えりまきに とけこむので 線を 描かない
    const head = bodyLine(F.head, { k: 3, step: 0.45 });
    shape(ctx, head, lgrad(ctx, -62, -34, -44, -22, ['#a89478', skin, '#7a6650']), null);
    within(ctx, head, () => {
      blotches(ctx, head, 8, [0.8, 1.6], [0.6, 1.1], 'rgba(60,44,30,0.45)', 1705);
      ctx.fillStyle = rgrad(ctx, -43, -26, 8, ['rgba(60,30,14,0.4)', 'rgba(60,30,14,0)']);
      ctx.fillRect(-52, -36, 18, 18);
    });
    pebbles(ctx, head, 1706, { dens: 120, r: 0.4 });
    within(ctx, [[-70, -40], [-46, -40], [-46, -16], [-70, -16]], () => shape(ctx, head, null, edge, 0.5));
    // 口（とじて おだやか）・はな・目
    within(ctx, head, () => stroke(ctx, [[-65.4, -26.4], [-60, -25.9], [-53, -25.6], [-46, -25.4]], 'rgba(36,24,14,0.75)', 0.55));
    disc(ctx, -63.2, -28.4, 0.42, '#2a1c10');
    // 目の 上の ほねの でっぱり（光と かげ）
    stroke(ctx, [[-56.2, -32.2], [-52.8, -33.6], [-49.6, -32.4]], 'rgba(220,200,170,0.5)', 0.6);
    mEye(ctx, -52.8, -30.2, 1.8, { iris: '#b07a30', pupil: 'round', pr: 0.5, ring: 'rgba(30,20,10,0.9)' });
    stroke(ctx, [[-55.4, -31.4], [-52.8, -32.6], [-50.2, -31.4]], 'rgba(40,28,16,0.6)', 0.6);
  },
};


// ---------- コモドオオトカゲ（真横・左むき・4本あしで のし のしと あるく） ----------
// 資料の 数字: 全長 2〜3m、70kg を こえる ことも。しっぽは あたまから おしりまでと 同じ くらいで、つけねが とても 太く 力づよい。
// からだは ひくく、あしの あいだに つるした ように もつ（せなかの 線は くびから しっぽの つけねまで ほぼ まっすぐ。おなかは じめんの すこし 上）。
// あしは 太く がに股: うでは かたから よこ・下へ 出て、ひじが うしろ・外へ はりだし、そこから まえうでが 下へ おりる（うしろあしも ひざが 前・外へ）。
// あたまは ほそながく 上が ひらたい（はなさきは まるい）。目の 上に ほねの でっぱり。くびは ながく、あたまの つけねと 同じ くらい 太い（ひふに しわ）。
// さきが 2つに わかれた ながい きいろい したを 口から 出し入れする（口は とじた まま）。色は もようの ない はいいろっぽい ちゃいろ（おとな）。
// v0.26.0 見なおし: まえは せなかが まるく もりあがり おなかが たれて カワウソ・アザラシの ように 見えたので、ひくく まっすぐな オオトカゲの 形に 組みなおした
const KOMODO = (() => {
  const G = 36;
  // あるく すがた（たいかくの あしが いっしょに 前へ）: てまえの まえあしと むこうの うしろあしが 前、むこうの まえあしと てまえの うしろあしが うしろ。
  // [かた・こし, ひじ・ひざ, 手くび・足くび]（[x, y, 太さの 半径]）。上うでは かたから うしろ・下へ 出て、ひじが うしろへ とがり、まえうでは 前・下へ おりる。
  // うしろあしは ももが 前・下へ 出て、ひざが 前へ とがり、すねは うしろ・下へ おりる。
  // （v0.26.0 見なおし: あしが はばと 長さの かわらない ななめの はしらに 見え、4本の 足が からだの 前はんぶんに ならんで いたので、
  //   あしを ほそく、ひじ・ひざを おなかより 下に おろして まがりが 見える ように し、まえあしと うしろあしの 足を 前後に ひらいた）
  const nearF = [[-52, 14, 6.2], [-38, 27.4, 4], [-51, 33.4, 3.2]];
  const farF = [[-44, 12, 5.8], [-31, 25.5, 4], [-36, 33.2, 3.1]];
  // （てまえの うしろあしの すねは ひざから うしろ・下へ はっきり おろす。v0.26.0 見なおし: すねが じめんと ほぼ 平行で、
  //   かかとと いっしょに よこに ねた かたまりに なり、すわりこんだ ももに 見えたので）
  const nearH = [[4, 14, 8], [-7, 25, 4.8], [2, 33.2, 3.3]];
  const farH = [[8, 12, 7], [-4, 25.5, 4.4], [-12, 33.2, 3.2]];
  // 手のひら・足のうら（じめんに ひらたく つく。手くびから 前へ）
  const sole = (J, len, ry) => ({ e: [J[2][0] - len * 0.45, G - ry, len * 0.62, ry, 0], k: 2 });
  // くび → どう → しっぽを 1本の 芯で つなぐ（部品の つなぎめで せなかに こぶが 出ない）。せなかと おなかは ほぼ まっすぐ、
  // しっぽは こしの 太さの まま つづき、先へ なめらかに ほそく なって じめんへ おりる。太さは 芯に そって 等間かく（直径）
  const spine = [[-74, 5.6], [-60, 7.4], [-48, 9.2], [-26, 9.4], [-4, 9.6], [16, 11.2], [36, 15.4], [56, 21.4], [74, 27.4], [89, 31.6], [101, 33.4]];
  const spineW = [13.4, 18.8, 23.2, 23.8, 23.8, 23.4, 22.6, 20.6, 18.4, 15.8, 13.2, 10.6, 7.6, 4.2, 0.6];
  return {
    G, nearF, farF, nearH, farH, spine, spineW,
    body: [
      { e: [-79, 5.4, 8.6, 6.2, 0.04] }, // あたまの うしろ（上は ひらたい）
      { c: [-79, 5.4, 6.2, -96, 7.3, 4], k: 3 }, // ながい はなづら（上は まっすぐ）
      { e: [-96.8, 7.5, 3.6, 3.5, 0], k: 1 }, // はなさき（まるい）
      { e: [-82, 0.7, 3.6, 1.2, 0.06], k: 1.4 }, // 目の 上の ほねの でっぱり
      { e: [-82, 9.6, 11, 3.4, 0.03], k: 3 }, // した あご
      ...tailParts(spine, spineW, { n: 32, k0: 3, k1: 0.4 }), // くび（あたまの つけねと 同じ くらい 太い）・どう・しっぽ
      { e: [-63, 13.4, 8, 3.6, 0.2], k: 4 }, // のどの たるんだ ひふ（すこしだけ）
      ...chain(nearF, 1.9), sole(nearF, 8.6, 2),
      ...chain(nearH, 2), sole(nearH, 9.6, 2.1),
    ],
    far: [...chain(farF, 1.9), sole(farF, 7.8, 1.9), ...chain(farH, 2), sole(farH, 8.4, 1.9)],
    // ゆびの つけね（足のうらの 前の はし）
    toeAt: (J, len) => [J[2][0] - len * 0.95, G - 1.6],
  };
})();
const komodoDragon = {
  group: 'monitor', level: 2, similar: ['greenIguana'],
  box: [-105, -6, 102, 38],
  draw(ctx) {
    const edge = '#2e261c';
    const skin = '#7c705e';
    const farC = '#5a5042';
    const K = KOMODO;
    const nail = '#2a221a';
    groundShadow(ctx, -66, 64, K.G + 0.4);
    // ゆび 5本（太い ゆびに 大きな まがった つめ。じめんの 上に 前へ ひろがる）。いちばん みじかい 5本めを さきに 描いて ほかの うしろに
    const toes = (L) => [[138, L * 0.56], [196, L * 0.8], [182, L], [167, L * 0.95], [152, L * 0.8]];
    // むこうがわの ゆびと あし（こい 色）
    bigToes(ctx, K.toeAt(K.farF, 7.8), toes(6), 1.9, farC, edge, nail, 2.6);
    bigToes(ctx, K.toeAt(K.farH, 8.4), toes(6.6), 2, farC, edge, nail, 2.8);
    farFill(ctx, K.far, farC, edge, 2.4, 0.5);
    // てまえの ゆび
    bigToes(ctx, K.toeAt(K.nearF, 8.6), toes(7), 2.2, skin, edge, nail, 3);
    bigToes(ctx, K.toeAt(K.nearH, 9.6), toes(7.6), 2.3, skin, edge, nail, 3.2);
    // した（口から 出す。ながく、先が 2つに わかれた きいろい した。すこし 下へ たれる）。つけねは 口の 中に しずめる
    // （小さな 絵でも 見える ように、した も 先の ふたまたも すこし 太く）
    const tongue = snake([[-94, 8.8], [-99, 9.8], [-103, 11.6]], [2.5, 2.2, 1.8], 20);
    for (const tip of [[-107.2, 10], [-106.4, 15]]) {
      stroke(ctx, [[-102.4, 11.6], tip], '#8a6a1a', 2.1);
    }
    shape(ctx, tongue.outline, '#f0c83a', '#8a6a1a', 0.45);
    for (const tip of [[-107.2, 10], [-106.4, 15]]) {
      stroke(ctx, [[-102.8, 11.6], tip], '#f0c83a', 1.4);
    }
    // からだ
    // （てまえの うしろあしの すねの うしろの ふちと かかとの つなぎめだけ 点の 間かくを ならす）
    const body = evenJoins(bodyLine(K.body, { k: 5, step: 0.6 }), [0, 26, 10, 36]);
    shape(ctx, body, vgrad(ctx, -4, 32, ['#8a7e6a', skin, '#6e6252', '#7a6e5c']), null);
    within(ctx, body, () => {
      // もようは ない。光と かげだけ（せなかは すこし あかるく、おなかと あしの うちがわは かげ）
      ctx.fillStyle = vgrad(ctx, -4, 8, ['rgba(255,246,226,0.16)', 'rgba(255,246,226,0)']);
      ctx.fillRect(-112, -8, 224, 16);
      // おなかの かげ（はしが 切れて 見えない ように、よこに のばした まるい ぼかし）
      ctx.save();
      ctx.translate(-24, 22);
      ctx.scale(1, 0.24);
      ctx.fillStyle = rgrad(ctx, 0, 0, 40, ['rgba(40,32,22,0.24)', 'rgba(40,32,22,0.16)', 'rgba(40,32,22,0)']);
      ctx.fillRect(-40, -40, 80, 80);
      ctx.restore();
      // くびの しわ（たての まがった すじ）
      for (const [x, y0, y1] of [[-70, 0.6, 12.4], [-66, 0, 14.4], [-62, -0.8, 15.8], [-58, -1.4, 16.4]]) {
        stroke(ctx, [[x, y0], [x - 1.2, (y0 + y1) / 2], [x + 0.2, y1]], 'rgba(40,32,22,0.22)', 0.5);
      }
      // ひじ・ひざの しわ（まがった ところ）
      for (const J of [K.nearF, K.nearH]) {
        const [x, y] = J[1];
        stroke(ctx, [[x - 2.6, y - 2.6], [x - 0.4, y - 1.2], [x + 1.4, y + 1]], 'rgba(40,32,22,0.35)', 0.55);
        stroke(ctx, [[x - 3.2, y + 0.4], [x - 1.2, y + 1.8], [x + 0.2, y + 3.4]], 'rgba(40,32,22,0.28)', 0.5);
      }
      // かた・ももの ふくらみの 光
      for (const [x, y, r] of [[-50, 12, 8], [5, 11, 9]]) {
        ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(255,246,226,0.12)', 'rgba(255,246,226,0)']);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
    // つぶの ような うろこ（はだ ぜんたい）
    pebbles(ctx, body, 1801, { dens: 140, r: 0.55, light: 'rgba(240,230,210,0.2)', dark: 'rgba(36,28,18,0.22)' });
    volume(ctx, body, { dark: 0.18, wide: 3.2, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // 口（とじて おだやか。ながく まっすぐ、目の うしろまで）・はなの あな・耳の あな・目（小さく、まぶたの ある 目）
    within(ctx, body, () => stroke(ctx, [[-98.8, 8.6], [-94, 9.4], [-86, 9.9], [-78, 10.2], [-73, 10.3]], 'rgba(30,24,16,0.8)', 0.6));
    shape(ctx, ell(-96.4, 5.6, 0.9, 0.6, 10, 0.2), '#2a2218', null);
    shape(ctx, ell(-70.6, 5.6, 1, 1.4, 10, 0.2), '#3a3024', null);
    // 目の 上の ほねの でっぱりの かげ（目に すこし かぶさる）
    stroke(ctx, [[-86.4, 1.2], [-83, -0.2], [-79, 0.6]], 'rgba(236,226,204,0.35)', 0.8);
    stroke(ctx, [[-86, 2.6], [-83, 1.6], [-79.8, 2.4]], 'rgba(40,32,22,0.55)', 0.9);
    mEye(ctx, -83, 4, 1.5, { iris: '#8a6a3a', pupil: 'round', pr: 0.55, ring: 'rgba(30,24,16,0.9)' });
  },
};

export const SPECIES = {
  japaneseGecko,
  leopardGecko,
  japaneseSkink,
  japaneseGrassLizard,
  greenIguana,
  veiledChameleon,
  frilledLizard,
  komodoDragon,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  japaneseGecko: [[-63.6, 14.2], [-79.4, -6.2], [-34, -3]],
  leopardGecko: [[-24, -4], [34, 7], [-78, -8.4], [-55, 22.6]],
  japaneseSkink: [[-50, -3], [-44, 4], [40, 7]],
  japaneseGrassLizard: [[50, 11.6], [-20, 1.6], [-50, 0.6], [-90, -1.4]],
  greenIguana: [[-60, -16], [-74, 6], [-73.4, -5.4], [46, 18.6]],
  veiledChameleon: [[-38, -50], [36, 36], [-33, 21], [-6, -14]],
  frilledLizard: [[-42, -48], [-14, 28], [70, 6]],
  komodoDragon: [[-38, 20], [-104, 11.4], [-22, 4], [48, 17]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
