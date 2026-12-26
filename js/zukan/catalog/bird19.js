// catalog/bird19.js — とりの ずかん画 19（v0.48.0 で 足した 世界の 人気の 鳥 5種）。
// オカメインコ・オウム（キバタン）・カカポ・ブンチョウ・カナリア。オウムと ブンチョウは 2まいめの 絵も ある。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。registry.js が bird.js〜 を 1つに まとめる。
// 作り方は OKを もらった 近い 種類を もとに して、体の 比率と すがたを 決めなおした（色だけ かえない）:
//   オカメインコ ← セキセイインコ（bird10.js）、オウム ← オカメインコ・ルリコンゴウインコ（bird10.js）、
//   カカポ ← キーウィ（bird6.js。地面を あるく）・フクロウの かおの 羽、ブンチョウ ← ウソ・カワラヒワ（bird16.js）、
//   カナリアは もとを 使わず、資料の 長さの わりあいから りんかくを 1本で 描いた（カワラヒワを もとに した 絵は インコに 見えた）
// かげ（りんかく）だけでも 見分けられる ように した ところ:
//   オカメインコ＝ほそい かんむり羽が ぴんと 立ち ながい しっぽ、オウム＝あたまの 上に 羽の おうぎと 大きな かぎの くちばし、
//   カカポ＝地面を あるく とても ふかく おもい からだに 大きな まるい あたまと たれた しっぽ、ブンチョウ＝かおと 同じ ふかさの 大きな くちばし、
//   カナリア＝小さな まるい あたまを 上げて 口を あけ、のどだけ ふくらむ・ほそい からだ・先の くぼんだ しっぽ
// 5種とも 写真を 見られなかった（写真の ある サイトが ひらけない・こみあって いる）ので、形と 色は 文字の 資料（大きさ・しっぽの わりあい・色）だけで 決めた。
// じゅん: えだ・地面 → むこうの あし → てまえの あし → しっぽ → くちばし → からだ（りんかく・色分け・羽の すじ）→ つばさ → 目。
// あしと くちばしは からだより 先に 描いて、つけねを 羽の 下に かくす（あとから のせると はりついた 棒に 見える）
// きまり: 描くのは ctx の 道具だけ（ctx.rotate・rect・quadraticCurveTo・arcTo は 使わない）。

import {
  PI, ell, trace, shape, stroke, disc, within, lgrad, rgrad, seeded, resample, furFlow, volume, blob, chain, snake,
} from '../draw.js';
import {
  frame, blade, feather, scales, tiles, patch, tube, foldedWing, beak, perchFoot, shadowAt, birdEye,
} from './bird.js';

// ---------- 部品 ----------

// しせい（bird16.js と 同じ）: スズメと 同じ 向きで 決めた 点を、くびの つけねを 中心に「あたまは th、からだは tb」だけ 回して 置きなおす。
// あいだ（x0〜x1）は 角度を なめらかに つなぐので、りんかくは 1本の まま。キャンバスの 回転は 使わず 点を 計算する
function pose(th, tb, { px = -15, py = -7, x0 = -22, x1 = -6, dx = 0, dy = 0 } = {}) {
  const at = (x) => th + (tb - th) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
  const P = (p) => {
    const a = at(p[0]);
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const x = p[0] - px;
    const y = p[1] - py;
    const q = [px + x * c - y * sn + dx, py + x * sn + y * c + dy];
    if (p.length > 2) q.push(p[2]);
    return q;
  };
  // 多角形は 辺を こまかく 分けてから 置きなおす（まがる ところで 辺が まっすぐに ならない ように）
  const poly = (pts) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
      for (let k = 0; k < n; k++) out.push(P([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]));
    }
    return out;
  };
  const parts = (list) => list.map((q) => {
    if (q.e) {
      const [cx, cy, rx, ry, rot = 0] = q.e;
      const c = P([cx, cy]);
      return { ...q, e: [r2(c[0]), r2(c[1]), rx, ry, r2(rot + at(cx))] };
    }
    const [xa, ya, ra, xb, yb, rb] = q.c;
    const a = P([xa, ya]);
    const b = P([xb, yb]);
    return { ...q, c: [r2(a[0]), r2(a[1]), ra, r2(b[0]), r2(b[1]), rb] };
  });
  return { at, P, poly, parts };
}
const r2 = (v) => Math.round(v * 100) / 100;

// しせい Q に 合わせて 点を 置きなおしてから 描く 部品（bird16.js と 同じ。名前は もとの 部品と 同じ）
const RAW = { shape, stroke, within, disc, furFlow, feather, patch, softWing, ragged, beak, birdEye };
function posed(Q) {
  const done = new WeakSet();
  const pl = (pts) => (done.has(pts) ? pts : Q.poly(pts));
  const mid = (pts) => pts.reduce((sum, p) => sum + p[0], 0) / pts.length;
  const turnDir = (dir, a) => (typeof dir === 'function' ? (x, y) => dir(x, y) + a : dir + a);
  return {
    body: (pts) => { done.add(pts); return pts; },
    shape: (ctx, pts, ...rest) => RAW.shape(ctx, pl(pts), ...rest),
    within: (ctx, pts, fn) => RAW.within(ctx, pl(pts), fn),
    stroke: (ctx, pts, ...rest) => RAW.stroke(ctx, pts.map(Q.P), ...rest),
    disc: (ctx, x, y, ...rest) => RAW.disc(ctx, ...Q.P([x, y]), ...rest),
    patch: (ctx, body, pts, ...rest) => RAW.patch(ctx, body, Q.poly(pts), ...rest),
    furFlow: (ctx, pts, count, len, dir, ...rest) => RAW.furFlow(ctx, Q.poly(pts), count, len, turnDir(dir, Q.at(mid(pts))), ...rest),
    ragged: (ctx, line, n, dir, ...rest) => RAW.ragged(ctx, line.map(Q.P), n, typeof dir === 'function' ? (k) => dir(k) + Q.at(mid(line)) : dir + Q.at(mid(line)), ...rest),
    feather: (ctx, a, b, ...rest) => RAW.feather(ctx, Q.P(a), Q.P(b), ...rest),
    softWing: (ctx, body, sp, tp, ...rest) => RAW.softWing(ctx, body, Q.P(sp), Q.P(tp), ...rest),
    beak: (ctx, upper, lower, fu, fl, edge, o = {}) => RAW.beak(ctx, upper.map(Q.P), lower && lower.map(Q.P), fu, fl, edge, {
      ...o,
      nostril: o.nostril && [...Q.P(o.nostril), o.nostril[2], o.nostril[3]],
      shine: o.shine && o.shine.map(Q.P),
      gape: o.gape && o.gape.map(Q.P),
    }),
    birdEye: (ctx, x, y, ...rest) => RAW.birdEye(ctx, ...Q.P([x, y]), ...rest),
  };
}

// かんむり羽 1まい: spine = ねもと → 先（まがった 芯）、widths = 太さ。先は ほそく とがる
function plume(ctx, spine, widths, fill, edge, { shaft = null, ew = 0.35 } = {}) {
  const S = snake(spine, widths, 16);
  shape(ctx, S.outline, fill, edge, ew);
  if (shaft) stroke(ctx, S.c.slice(1, 14), shaft, 0.35);
}

// インコ・オウムの 足（bird10.js と 同じ）: 前へ 2本・うしろへ 2本。(x, y) = あしくび（えだの 上の ふちの すぐ 上）
function zygoFoot(ctx, x, y, size, fill, edge, { claw = 'rgba(30,26,24,0.9)', w = size * 0.26, drop = 0.42 } = {}) {
  const s = size;
  const toe = (dx, dy) => {
    const tx = x + s * dx;
    const ty = y + s * drop * dy;
    stroke(ctx, [[tx, ty - s * 0.02], [tx + (dx < 0 ? -1 : 1) * s * 0.07, ty + s * 0.16], [tx + (dx < 0 ? 1 : -1) * s * 0.03, ty + s * 0.3]], claw, w * 0.5);
    tube(ctx, [[x, y], [x + s * dx * 0.55, y - s * 0.03], [tx, ty]], w, fill, edge);
  };
  toe(0.95, 0.8);
  toe(0.6, 1);
  toe(-0.66, 1);
  toe(-1.05, 0.8);
}

// 先だけ 線の ある 羽 1まい。ねもとは 線を ひかないので、まわりの 羽から 生えて いる ように なじむ
// （羽の まわりを ぜんぶ 線で かこむと、はりつけた ゆびや うろこに 見えた）
function tipFeather(ctx, a, b, w, fill, line, { tip = 0.6, ew = 0.35, base = 0.9, from = 2 } = {}) {
  const B = blade(a, b, w, { tip, base });
  shape(ctx, B.pts, fill, null);
  if (line) stroke(ctx, [...B.up.slice(from), B.f.at(B.f.L, 0), ...B.dn.slice(0, 5 - from)], line, ew);
  return B;
}

// さかいめに かぶせる 羽の はし。line（点の 列）に そって n たばの とがった 羽の 先が、dir（むき。(k) => 角度 でも よい）へ ふぞろいに 出る。
// くちばし・かんむり羽・しっぽ・あしの つけねに かぶせて、「さしこんだ 部品」に 見えない ように する。
// 1つの 形で ぬり、線は 先の ぎざぎざ だけ（1まいずつ 丸い 羽を ならべると レースの えりや うろこに 見えた）。
// soft = ねもとを すきとおらせて からだの 色に なじませる
function ragged(ctx, line, n, dir, len, color, edge, seed, { ew = 0.35, vary = 0.8, depth = len * 0.8, soft = false, sharp = 0.24, taper = 0 } = {}) {
  const r = seeded(seed);
  const m = n * 2;
  const pts = resample(line, m + 1);
  const at = typeof dir === 'function' ? dir : () => dir;
  const out = [];
  for (let i = 0; i <= m; i++) {
    const k = i / m;
    const [x, y] = pts[i];
    if (i % 2 === 0) {
      const j = i === 0 || i === m ? 0 : (r() - 0.5) * 0.7; // 羽の たばの はばを ふぞろいに
      const q = pts[Math.max(0, Math.min(m, i + Math.sign(j)))];
      out.push([x + (q[0] - x) * Math.abs(j), y + (q[1] - y) * Math.abs(j), 1]);
    } else {
      const a = at(k) + (r() - 0.5) * 0.4;
      const l = len * (1 - vary / 2 + r() * vary) * (1 - taper * (1 - Math.sin(PI * k))); // taper = 両はしを みじかく
      const [dx, dy] = [Math.cos(a) * l, Math.sin(a) * l];
      const side = (q) => [q[0] + (x - q[0]) * sharp + dx * 0.45, q[1] + (y - q[1]) * sharp + dy * 0.45];
      out.push(side(pts[i - 1]), [x + dx, y + dy, 1], side(pts[i + 1]));
    }
  }
  const root = pts.map(([x, y], i) => [x - Math.cos(at(i / m)) * depth, y - Math.sin(at(i / m)) * depth]).reverse();
  let fill = color;
  if (soft) {
    const [x, y] = pts[n];
    const a = at(0.5);
    const clear = `rgba(${[1, 3, 5].map((q) => parseInt(color.slice(q, q + 2), 16)).join(',')},0)`;
    fill = lgrad(ctx, x - Math.cos(a) * depth, y - Math.sin(a) * depth, x, y, [clear, color]);
  }
  shape(ctx, [...out, ...root], fill, null);
  if (edge) stroke(ctx, out, edge, ew);
}

// くちばしの ねもとに かかる かおの 羽: 長さの ちがう やわらかい 羽の たばを、くちばしの ほうへ なだらかに はり出させる。
// line = 前の ふち（上 → 下。先は 角の 点）、depth = かおの 中へ なじませる ふかさ。かおの りんかくの 線を ひいた あとに のせるので、
// 線が とぎれて くちばしが 羽の 中から 出て 見える（こまかい ぎざぎざや 同じ 大きさの 羽を ずらりと ならべると、ファスナーや レースに 見えた）
function billTuft(ctx, line, depth, fill, edge, ew = 0.3) {
  const [a, b] = [line[0], line[line.length - 1]];
  shape(ctx, [[a[0], a[1], 1], ...line.slice(1, -1), [b[0], b[1], 1], [(a[0] + b[0]) / 2 + depth, (a[1] + b[1]) / 2]], fill, null);
  stroke(ctx, line, edge, ew);
}

// からだの りんかくの 線。skip(x, y) の ところ（くちばし・かんむり羽・しっぽの つけね）は ひかない。
// ひと筆で ぜんぶ かこむと、くちばしや しっぽが 白い からに さしこまれた ように 見えた
function rim(ctx, body, color, w, skip) {
  const runs = [];
  let run = null;
  const n = body.length;
  const add = (p) => {
    if (skip(p[0], p[1])) { run = null; return; }
    if (!run) { run = []; runs.push(run); }
    run.push(p);
  };
  for (let i = 0; i <= n; i++) {
    const p = body[i % n];
    const q = body[(i + 1) % n];
    const m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])));
    for (let j = 0; j < (i === n ? 1 : m); j++) add([p[0] + ((q[0] - p[0]) * j) / m, p[1] + ((q[1] - p[1]) * j) / m]);
  }
  ctx.beginPath();
  for (const pts of runs) if (pts.length > 1) trace(ctx, pts, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// こし: せなかの 線を とめずに しっぽの 上の ふちまで つなぐ。back = せなか → しっぽの ふちの 点、inner = からだの 内がわの 点（つばさと しっぽの つけねの 羽に かくれる）。
// せなかの 線を しっぽの 手前で とめると、こしの ふちが 白い 紙に とけ、からだの まるい かどが しっぽの 上に 出っぱって 見えた
function rump(ctx, back, inner, fill, edge, w) {
  shape(ctx, [[...back[0], 1], ...back.slice(1, -1), [...back[back.length - 1], 1], ...inner], fill, null);
  stroke(ctx, back, edge, w);
}

// あし: ももの 羽の 中 → うしろへ 出る かかと → ふしょ を ひとつづきの りんかくに する（1本ずつ 重ねると パイプの つぎめに 見えた）。
// ももの 羽は からだの blob に ふくらみ（thigh）と して 入れ、この あしは からだより 先に 描く。w = ふしょの 太さ
function bareLeg(ctx, top, heel, foot, w, col, edge, { rings = 5, joint = 1.14, ew = 0.35 } = {}) {
  const L = blob(chain([[...top, w * 0.5], [...heel, w * 0.5 * joint], [...foot, w * 0.46]]), { k: w * 0.3, step: 0.4 });
  shape(ctx, L, col, edge, ew);
  const f = frame(heel, foot);
  within(ctx, L, () => {
    ctx.beginPath();
    for (let i = 1; i <= rings; i++) {
      const u = (f.L * i) / (rings + 0.6);
      trace(ctx, [f.at(u, -w * 0.5), f.at(u + w * 0.12, 0), f.at(u, w * 0.5)], false);
    }
    ctx.strokeStyle = 'rgba(50,44,44,0.38)';
    ctx.lineWidth = 0.32;
    ctx.stroke();
  });
}
// むこうの あしの もも（からだの blob とは べつに、からだより 先に 描く）
const farThigh = (ctx, c, fill, edge, ew) => shape(ctx, blob([{ c }], { step: 0.6 }), fill, edge, ew);

// 小鳥の たたんだ つばさ（おおい羽を なじませた もの）。かざきり羽は foldedWing、おおい羽は みじかく はばひろく かさねて 先だけ うすい 線。
// 前の はしは つばさの 色へ なめらかに うつし、からだの 羽と つながって 見える ように する（うろこの 丸い いたで はじめると はりつけた 手に 見えた）
function softWing(ctx, body, s, t, d, c, { clear, seed = 1, great = 8, median = 7, ...o } = {}) {
  const W = foldedWing(ctx, s, t, d, c, { ...o, nGreat: 0, nMedian: 0, lesser: false, seed });
  const { A, f } = W;
  const r = seeded(seed);
  within(ctx, body, () => {
    const front = [A(-0.02, -0.2), A(0.0, -0.62), A(0.08, -0.98), A(0.3, -1.02), A(0.34, -0.5), A(0.28, 0.08), A(0.06, 0.08)];
    shape(ctx, front, lgrad(ctx, ...A(0.0, -0.45), ...A(0.2, -0.45), [clear, c.great]), null);
    const row = (n, u0, u1, w, color) => {
      // ねもとは すきとおらせる（四角い ねもとが ならぶと 板の はしに 見えた）
      const fill = lgrad(ctx, ...A(u0 - 0.04, -0.45), ...A(u0 + 0.08, -0.45), [clear, color]);
      for (let i = n - 1; i >= 0; i--) {
        const k = i / (n - 1);
        const v = -0.93 + 0.97 * k;
        tipFeather(ctx, A(u0 - 0.04 * k, v * 0.96), A(u1 - 0.05 * k + (r() - 0.5) * 0.04, v + 0.06), d * w, fill, c.covertLine, { tip: 0.8, ew: 0.4, from: 3 });
      }
    };
    row(great, 0.18, 0.4, 0.24, c.great);
    row(median, 0.1, 0.255, 0.24, c.median);
    furFlow(ctx, [A(0.0, -0.1), A(0.02, -0.8), A(0.16, -0.96), A(0.17, 0.02)], 46, d * 0.13, f.ang + 0.15, c.lesserLine, seed + 3, 0.28, 0.5);
  });
  // つばさの 下の ふち: 前は 羽に かくれるので、かどから すこし うしろで はじめる
  stroke(ctx, [A(0.1, 0.09), A(0.26, 0.12), A(0.44, 0.1), A(0.6, 0.06)], c.edge, 0.4);
  return W;
}

// 羽の 色の うつりかわり: 形 pts を、p0（すきとおる）→ p1（color）へ なめらかに こく なる 色で ぬる。
// （patch の ぼかしは ひろく すると 3だんの 帯が 見えるので、おなかの ような ひろい うつりかわりは こちら）
function fade(ctx, body, pts, p0, p1, clear, color) {
  within(ctx, body, () => shape(ctx, pts, lgrad(ctx, ...p0, ...p1, [clear, color]), null));
}

// ほそい とまり木
const TWIG = '#a08a68';
const TWIG_E = 'rgba(84,64,40,0.8)';
function twig(ctx, pts, w) {
  tube(ctx, pts, w, TWIG, TWIG_E, 0.35);
  stroke(ctx, pts.map(([x, y]) => [x, y - w * 0.25]), 'rgba(255,244,220,0.35)', w * 0.25);
}

// ---------- オカメインコ（野生の はいいろの オス。ほそい えだに とまる。真横・左むき） ----------
// もと: セキセイインコ（bird10.js）の とまり方。資料の 数字: 全長 30〜33cm で その 半分 ちかくが しっぽ。あたまは からだの 4ぶんの 1 で まるく 小さい。
// からだは ほそく、セキセイインコより すこし ねかせる（60度 くらい）。くちばしは とても 小さく、ほおの 羽に うもれる。
// かんむり羽: おでこ〜あたまの 上から 6本の ほそい 羽。あたまの 高さと 同じ くらい ながく、先は ばらばらに はなれて すこし うしろへ まがる
// （先を そろえたり 太く したり すると、オウムの おうぎや とさかに 見える。かげで 本数が 見える すきまを あける）。
// 色: からだは はいいろ、かおは レモンいろ、ほおに まるい オレンジ、たたんだ つばさの 前の ふちに そって はばの ひろい 白い 帯。
// （しっぽの うらの きいろい よこじまは メスの しるしなので 描かない）
const COCKATIEL_BODY = [
  { e: [-16, -29, 9, 8.7] },
  { c: [-15, -24, 7.8, -8, -11, 10] },
  { e: [-4, -5, 11.2, 19, -0.46] },
  { c: [-5, -14, 9.6, 11, 13, 5.4] },
  { c: [0, 4, 8.4, 14, 19, 3.8] },
  { c: [0, 11, 5.6, -1, 18.4, 2.6], k: 3 }, // てまえの ももの 羽
];
const cockatiel = {
  group: 'cockatoo', level: 2, similar: ['budgerigar', 'cockatoo'],
  box: [-36, -57, 46, 67],
  draw(ctx) {
    const edge = '#4a4e56';
    const yellow = '#f8e03e';
    const legF = '#8c8a8c';
    const legE = '#3e3c40';
    const body = blob(COCKATIEL_BODY, { k: 4.8, step: 0.7 });
    const bodyFill = lgrad(ctx, -14, -12, 12, 10, ['#b2b7be', '#9da3ab', '#838992']);
    twig(ctx, [[-34, 27.6], [-14, 26], [8, 25.4], [34, 23]], 2.4);
    bareLeg(ctx, [6.4, 16], [7.4, 19], [4.6, 24], 1.8, '#747276', legE, { rings: 4 });
    zygoFoot(ctx, 4.6, 24.2, 4.6, '#747276', legE);
    farThigh(ctx, [5.4, 11, 5, 6.2, 17.6, 2.3], '#858b94', edge, 0.4);
    bareLeg(ctx, [-1.2, 17], [0.2, 20], [-4, 24.6], 2, legF, legE, { rings: 4 });
    zygoFoot(ctx, -4, 24.8, 5, legF, legE);
    // しっぽ（ながく とがる。まんなかの 2まいが いちばん ながい）
    feather(ctx, [8, 10], [27, 46], 4.4, '#7e838c', 'rgba(40,42,48,0.65)', { tip: 0.2, base: 0.8 });
    feather(ctx, [9, 10], [35, 55], 4.4, '#6c717a', 'rgba(36,38,44,0.7)', { tip: 0.15, base: 0.8, shaft: 'rgba(30,32,38,0.5)' });
    feather(ctx, [10, 10], [42, 65], 4.2, '#5c616a', 'rgba(30,32,38,0.75)', { tip: 0.12, base: 0.8, shaft: 'rgba(24,26,32,0.5)' });
    // かんむり羽（むこうの ものから）。ねもとは おでこ（くちばしの すぐ 上〜あたまの 上の 前半分）に あつめ、うしろへ ゆるく まげる
    // （あたまの 上 ぜんたいから ならべて 立てたり、先を 大きく ひらいたり すると、パイナップルの 葉に 見えた。3ぶんの 2 までは かさねて 1つの たばに する）
    const crest = [
      [[-16.2, -33], [-15.2, -38.3], [-12.8, -42.6], [-8.4, -45.8]],
      [[-17.1, -33.3], [-16.5, -40], [-14, -45.8], [-8.8, -50.3]],
      [[-18, -33.5], [-17.8, -41.3], [-15.2, -48.3], [-9.5, -53.9]],
      [[-19.1, -33.3], [-19.3, -41.3], [-17.1, -48.8], [-12.1, -55.1]],
      [[-20.4, -32.8], [-20.9, -40], [-19.3, -46.8], [-15.4, -52.6]],
      [[-21.7, -32], [-22.4, -37.8], [-21.5, -43], [-18.7, -47.6]],
    ];
    for (const sp of crest) {
      const tip = sp[3];
      plume(ctx, sp, [2.6, 2.7, 1.8, 0.35], lgrad(ctx, -18, -36, tip[0], tip[1], ['#fae648', '#f2d640', '#c4b266']), 'rgba(134,112,28,0.65)', { shaft: 'rgba(150,124,30,0.4)', ew: 0.3 });
    }
    // くちばし（とても 小さい かぎ形。はいいろ）
    beak(ctx, [[-22, -32.4], [-26.1, -32.6], [-29, -30.1], [-29.2, -27.1], [-28, -24.6, 1], [-26.3, -26.9], [-22, -27.6]],
      [[-22, -27.6], [-26.1, -27.1], [-26.8, -25.3], [-24.9, -23.7], [-22, -24.6]], '#7a7c84', '#66686e', '#33343a', { ew: 0.3, shine: [[-24, -31.8], [-27.2, -30.1]] });
    // からだ（はいいろ。おなかは すこし うすい）
    shape(ctx, body, bodyFill, null);
    within(ctx, body, () => {
      furFlow(ctx, [[-20, -18], [-6, -18], [4, 6], [2, 18], [-8, 12], [-16, -4]], 80, 2.4, 1.1, 'rgba(84,90,100,0.3)', 1901, 0.26);
    });
    // かお（きいろ）: おでこ〜目の うしろ〜のど。うしろの ふちは 羽の すじで はいいろへ なじませる
    patch(ctx, body, [[-28, -40], [-15, -40], [-9.6, -35], [-7.6, -28], [-9.4, -21.4], [-14, -17.8], [-20, -17], [-28, -20]], yellow, 1.3);
    within(ctx, body, () => {
      furFlow(ctx, [[-13, -36], [-8, -31], [-7, -24], [-12, -17], [-19, -15], [-18, -19], [-12, -22], [-11, -30]], 60, 2.4, 1.0, 'rgba(248,226,80,0.7)', 1902, 0.4);
      furFlow(ctx, [[-25, -36], [-12, -36], [-10, -24], [-18, -19], [-25, -24]], 34, 1.6, 0.9, 'rgba(180,150,20,0.35)', 1903, 0.24);
    });
    volume(ctx, body, { dark: 0.1, wide: 3, light: 0.1 });
    // りんかく: かんむり羽の ねもとでは ひかず、おでこの みじかい 羽を かぶせる
    rim(ctx, body, edge, 0.45, (x, y) => y < -33.4 && x < -11.6);
    ragged(ctx, [[-23.6, -32.6], [-21, -35.8], [-17, -37], [-12.4, -36]], 9, (k) => -1.75 + k * 0.8, 3, '#f8e03e', 'rgba(150,120,20,0.35)', 1906, { ew: 0.25, vary: 1.2, sharp: 0.18 });
    ragged(ctx, [[-3.4, 17.6], [-0.8, 19.4], [1.4, 17.8]], 4, 1.6, 2, '#969ca4', 'rgba(70,76,86,0.7)', 1907, { ew: 0.35, soft: true, depth: 4 });
    // つばさ（こい めの はいいろ）
    const W = foldedWing(ctx, [-9.4, -15], [18, 28], 12.4, {
      prim: '#565b64', primFringe: 'rgba(150,156,166,0.5)',
      sec: '#646a73', secFringe: 'rgba(160,166,176,0.5)',
      tert: '#757b85', tertFringe: 'rgba(176,182,190,0.6)',
      great: '#7e848e', greatFringe: 'rgba(180,186,194,0.5)',
      median: '#868c96', medianFringe: 'rgba(184,190,198,0.45)',
      lesser: '#8c929b', lesserLine: 'rgba(60,64,72,0.3)',
      edge: 'rgba(40,44,52,0.55)',
    }, { nPrim: 4, nSec: 4, primProj: 0.26, seed: 1904 });
    // 白い 帯: つばさの かどから 前の ふちに そって 下へ のびる 白い 羽。かどの 小さな 羽 → 大おおい羽 → 次列かざきりの 外がわ の 3だんを
    // 1まいずつ かさねる（1つの 面で ぬると、からだに うめた まゆや カプセルに 見えた）
    const whiteE = 'rgba(96,106,122,0.6)';
    for (const [u0, u1, v] of [[0.3, 0.62, -0.36], [0.32, 0.7, -0.22], [0.34, 0.78, -0.08], [0.34, 0.84, 0.06]]) {
      feather(ctx, W.A(u0, v), W.A(u1, v + 0.02), 3.1, '#f8fafc', whiteE, { tip: 0.6, base: 0.95 });
    }
    for (const [u0, u1, v] of [[0.1, 0.38, -0.52], [0.08, 0.44, -0.36], [0.06, 0.48, -0.2], [0.06, 0.5, -0.04], [0.08, 0.5, 0.12]]) {
      feather(ctx, W.A(u0, v), W.A(u1, v + 0.02), 3.3, '#fdfefe', whiteE, { tip: 0.8, base: 0.95 });
    }
    tiles(ctx, [W.A(0.03, -0.06), W.A(0.05, -0.34), W.A(0.1, -0.52), W.A(0.2, -0.54), W.A(0.23, -0.2), W.A(0.19, 0.14), W.A(0.07, 0.1)], 3.2, W.f.ang + 0.05, '#ffffff', 'rgba(110,120,136,0.38)', 1905, { w: 0.32, long: 1.1 });
    // 白い 帯の 上の はしと 前の ふちに、かた・むねの はいいろの 羽を かぶせる（白い 羽の 丸い はしが 見えると、上から はりつけた いたに 見えた）
    ragged(ctx, [W.A(0.17, -0.72), W.A(0.06, -0.62), W.A(-0.01, -0.36), W.A(0.0, -0.06), W.A(0.1, 0.16)], 11, (k) => W.f.ang + 0.35 - k * 0.75, 2.6, '#a0a6ae', 'rgba(84,90,100,0.4)', 1910, { ew: 0.26, vary: 1, depth: 1.6, soft: true, sharp: 0.3 });
    // ほおの まるい オレンジ。まわりは うすい きいろへ ぼかし、ふちは みじかい オレンジの 羽で ぎざぎざに
    // （きれいな 円に 白い わを つけると ボタンや たまごの 黄身に 見えた）
    const [ox, oy] = [-12.6, -25.6];
    shape(ctx, ell(ox, oy, 5.6, 5.4, 18), rgrad(ctx, ox, oy, 5.6, ['rgba(255,244,176,0.9)', 'rgba(255,244,176,0.75)', 'rgba(255,244,176,0)']), null);
    const hair = (n, m0, m1, color, w, seed) => {
      const r = seeded(seed);
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k / n) * PI * 2 + (r() - 0.5) * 0.2;
        const m = m1 * (0.86 + r() * 0.24);
        const e = a + (Math.cos(a) > 0 ? 0.1 : -0.06);
        ctx.moveTo(ox + Math.cos(a) * m0, oy + Math.sin(a) * m0);
        ctx.lineTo(ox + Math.cos(e) * m, oy + Math.sin(e) * m);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.stroke();
    };
    // ふちは 2だんの うすい 羽で きいろへ とけこませる（こい 羽だけだと とげの ある シールに 見えた）
    shape(ctx, ell(ox, oy, 4.7, 4.5, 18), rgrad(ctx, ox, oy, 4.7, ['#ea6a1e', '#ea6a1e', '#ea6a1e', 'rgba(238,122,36,0.75)', 'rgba(244,160,50,0)']), null);
    hair(44, 3, 4.5, 'rgba(238,120,36,0.4)', 0.5, 1908);
    furFlow(ctx, ell(ox, oy, 3.8, 3.6, 14), 26, 1.6, 0.35, 'rgba(190,74,12,0.45)', 1909, 0.28);
    birdEye(ctx, -19, -30.6, 1.55, { iris: '#1c1410', ring: { color: '#9a968a', w: 0.45 } });
  },
};

// ---------- オウム（キバタン。えだに とまる。真横・左むき）と 2まいめ（かんむり羽を とじた ところ） ----------
// もと: オカメインコの かんむり羽と ルリコンゴウインコ（bird10.js）の 大きな くちばし。資料の 数字: 44〜55cm、おもく むねが ひろい。
// あたまは 全長の 4ぶんの 1、くちばしは あたまの 半分の 長さで ふかく 強い かぎ形、しっぽは みじかく（4ぶんの 1）はばが ひろい。
// かんむり羽: あたまの てっぺんから 7まいの 羽が おうぎに ひらき、先は 前へ まがる（うしろの ものほど よわく）。高さは あたまと 同じ くらい。
// おでこと うなじは 白い まま。
// 色: 白い 紙の 上の 白い 鳥なので、あおみの ある はいいろの ふちと 羽の れつで 形を 出す（ふちが うすいと かげの ない 紙に とける）
const COCKATOO_BODY = [
  { e: [-17, -33, 14, 13.4] },
  { c: [-14, -26, 12, -8, -8, 16.6] },
  { e: [-3.6, -1, 19, 25, -0.42] },
  { c: [-3, -12, 15, 13, 16, 9.6] },
  { c: [2, 6, 12, 17, 24, 7] },
  { c: [-2, 14, 9.6, -4, 24, 4.2], k: 5 }, // てまえの ももの 羽（おなかから ふくらむ）
];
function drawCockatoo(ctx, open) {
  const edge = '#74808f';
  const line = 'rgba(112,126,146,0.55)';
  const legF = '#55585e';
  const legE = '#1e2024';
  const body = blob(COCKATOO_BODY, { k: 5.4, step: 0.8 });
  const white = lgrad(ctx, -24, -30, 18, 22, ['#ffffff', '#fbfcfd', '#e2e9f0']);
  twig(ctx, [[-42, 42], [-14, 40], [14, 39], [44, 35.6]], 4);
  bareLeg(ctx, [7, 23], [9, 28.6], [4.6, 36.4], 3.8, '#43464c', legE, { rings: 5 });
  zygoFoot(ctx, 4.6, 36.6, 7.4, '#43464c', legE);
  farThigh(ctx, [6, 16, 8, 7.4, 23.4, 3.8], '#dde4ec', edge, 0.55);
  bareLeg(ctx, [-4.4, 24], [-1.8, 29.4], [-8.4, 37.2], 4.2, legF, legE, { rings: 5 });
  zygoFoot(ctx, -8.6, 37.4, 8, legF, legE);
  // しっぽ（みじかく はばが ひろい）
  for (let i = 5; i >= 0; i--) {
    const an = 0.98 + 0.21 * (i / 5 - 0.5) * 2;
    const l = 42 * [0.96, 1, 1, 1, 1, 0.95][i];
    feather(ctx, [14, 18], [14 + Math.cos(an) * l, 18 + Math.sin(an) * l], 8.4, '#f4f7fa', 'rgba(104,118,138,0.9)', { tip: 0.6, base: 0.7, shaft: 'rgba(140,152,170,0.5)', ew: 0.5 });
  }
  // ひらいた かんむり羽（ねもとは あたまの 中）
  if (open) {
    // [ねもと x, 上へ のびる むき（度。0 = まっすぐ 上、−は 前）, 長さ, 先の まがり]。ねもとは あたまの てっぺんの せまい ところに あつめ、
    // そこから 上と うしろへ 手の ひらの ように ひらく。おでこと うなじは 白い まま のこす
    // （おでこから うなじまで ずらりと 生やすと、たてがみ・ヒマワリ・かつらに 見えた）。3ぶんの 2 までは となりと かさなり、先だけ はなれて 前へ まがる。
    // うしろの 羽ほど まがりを よわく する（みんな 同じに まげると、かげの うしろが まるい かたまりに なり まとめ髪に 見えた）
    const fan = [[-7.6, 58, 23, -2], [-9, 46, 29.4, 2], [-10.6, 34, 34, 6], [-12.4, 22, 36, 12], [-14.4, 9, 34.8, 18], [-16.4, -4, 30.6, 24], [-18.4, -16, 24, 27]];
    for (const [i, [x, deg, len, bend]] of fan.entries()) {
      const y = -40 + Math.abs(x + 17) * 0.3;
      const at = (t, d) => { const a = ((deg + d) * PI) / 180; return [x + Math.sin(a) * len * t, y - Math.cos(a) * len * t]; };
      const sp = [at(-0.1, 0), at(0.34, 5), at(0.7, 3), at(0.92, -bend * 0.35), at(1.03, -bend)];
      // ねもとは 白から はじまり きいろへ かわる（あたまの 羽が そのまま のびて いる ように 見せる）
      plume(ctx, sp, [3.4, 6, 6.6, 4, 0.2], lgrad(ctx, ...sp[0], ...sp[4], ['#ffffff', '#ffffff', '#fdf3b4', '#fbe54c', '#fae032', '#f8da2a', '#f6d320', '#f3cb18']),
        // いちばん 前と うしろの 羽だけは、ねもとの 線を あたまの りんかくの はいいろから はじめる（消すと 白い 紙に とけて すきまに 見えた）
        lgrad(ctx, ...sp[0], ...sp[4], [...(i % 6 ? ['rgba(150,114,14,0)', 'rgba(150,114,14,0.12)'] : ['rgba(116,128,143,0.8)', 'rgba(132,122,86,0.7)']), 'rgba(150,114,14,0.6)', 'rgba(150,114,14,0.7)', 'rgba(150,114,14,0.7)']), { shaft: lgrad(ctx, ...sp[0], ...sp[4], ['rgba(170,126,10,0)', 'rgba(170,126,10,0.12)', 'rgba(170,126,10,0.35)', 'rgba(170,126,10,0.35)']), ew: 0.36 });
    }
  }
  // くちばし（ふかい かぎ形。くろ）。長さは あたまの 3ぶんの 1 くらいに とどめ、先は 下（すこし うしろ）へ むける。下の くちばしは ほおの 羽に ほとんど うもれる
  // （前へ 大きく つき出すと コンゴウインコや オオハシに 見えた）
  beak(ctx,
    [[-25, -41.2], [-30.6, -41.2], [-35.2, -39], [-38.2, -34.6], [-38.4, -29.4], [-36, -24.2, 1], [-34.8, -28.2], [-32.4, -30.6], [-25, -31.4]],
    [[-25, -31.4], [-32.4, -30.8], [-34.3, -28.9], [-33.9, -26.2], [-31.4, -24.4], [-25, -24.2]],
    lgrad(ctx, -27, -41, -37, -29, ['#5c5e64', '#303136', '#17171b']), '#26272c', '#0c0c0e', { shine: [[-30.4, -39.8], [-34.4, -37.4], [-36.8, -33]] });
  // からだ（白。下と うしろへ あおみの かげ）
  shape(ctx, body, white, null);
  within(ctx, body, () => {
    // ほおの ごく うすい きいろ
    shape(ctx, ell(-10, -29, 5, 4.2, 16), rgrad(ctx, -10, -29, 5, ['rgba(250,236,150,0.55)', 'rgba(250,236,150,0)']), null);
    // むね・おなかの 羽の れつ: ふぞろいな 弧だけ。前の ふち（光の あたる ほう）へ 消える 色で ひく（みじかい すじを まぜると ひっかききずに 見えた）
    const arc = lgrad(ctx, -23, -2, 2, 6, ['rgba(150,164,184,0)', 'rgba(150,164,184,0.32)', 'rgba(140,154,176,0.5)']);
    tiles(ctx, [[-24, -16], [-12, -17], [-4, -8], [2, 8], [6, 26], [-10, 28], [-18, 12], [-26, -2]], 6.4, 1.15, 'rgba(255,255,255,0.4)', arc, 1911, { w: 0.42, long: 1.25, jitter: 0.55 });
    furFlow(ctx, [[-30, -40], [-16, -46], [-4, -40], [0, -24], [-10, -18], [-24, -21], [-30, -28]], 60, 2.6, (x, y) => 0.5 + (y + 40) * 0.03, 'rgba(140,154,174,0.4)', 1912, 0.3);
  });
  volume(ctx, body, { dark: 0.09, wide: 4, light: 0.02 });
  // くちばしの ねもとでは からだの ふちの かげを けす（かげの 内がわで 羽の たばが 四角く 切れて 見えた）
  within(ctx, body, () => disc(ctx, -32, -31, 10, rgrad(ctx, -32, -31, 10, ['#ffffff', '#ffffff', 'rgba(255,255,255,0)'])));
  // りんかく: かんむり羽・しっぽの つけねでは ひかない。かわりに 白い みじかい 羽を かぶせる。
  // かおと くちばしの さかい・あごの 下は ひく（ひかないと、くちばしが かおから 切りはなされて 見えた）
  const cut = (x, y) => (open && y < -38 && x > -21 && x < -4) || (x > 9 && y > 13.8);
  rim(ctx, body, edge, 0.6, cut);
  const soft = 'rgba(112,126,146,0.75)';
  rump(ctx, [[22.6, 13.4], [23.4, 16], [24.7, 19.6], [27, 23.6], [30.4, 27.7], [34.3, 31.8]], [[27, 27], [22.6, 25], [21.4, 17]],
    lgrad(ctx, 22.4, 13, 31, 28, ['rgba(203,209,214,0)', '#d3d9e0', '#e3e8ee', '#f4f7fa']), edge, 0.55);
  // しっぽの つけねに かぶさる 羽（下と 上）
  ragged(ctx, [[8.6, 26.4], [13, 28.6], [18, 27], [23, 22.6]], 5, 0.98, 8, '#e3e9f0', soft, 1916, { ew: 0.45, soft: true, depth: 9, sharp: 0.1 });
  // くちばしの ねもとに かぶさる ほおの 羽（下ほど 長く、下の くちばしを 半分 かくす）
  billTuft(ctx, [[-30.6, -37.2], [-31.5, -34.8], [-32.1, -32.8], [-33.1, -30.6, 1], [-32, -30.3], [-32, -28.6], [-32.2, -26.7, 1], [-31, -26.6], [-30.3, -25.4], [-29.6, -24.1, 1], [-28.3, -24.2], [-27.2, -23.3]], 4.6, '#ffffff', 'rgba(120,134,154,0.85)', 0.45);
  if (open) {
    // あたまの 上の 白い 羽: かんむり羽の むきに そって のびる ほそい 羽を、長さも 間も ふぞろいに。先へ すきとおらせ、線は つけない
    // （同じ 長さの ぎざぎざを ならべたり 線を つけたり すると、あたまに のせた かんむりの ふちに 見えた）。[ねもと x, むき（度）, 長さ, 太さ]
    for (const [x, deg, len, w] of [[-19.6, -20, 7, 3], [-17.6, -9, 13, 3.4], [-15.4, 3, 8, 3.8], [-13.4, 13, 15.4, 3.4], [-11.4, 27, 9, 3.8], [-9.2, 37, 13.4, 3.2], [-7.4, 50, 7.4, 3.2]]) {
      const y = -42.6 + Math.abs(x + 16) * 0.32;
      const a = (deg * PI) / 180;
      const at = (l, v) => [x + Math.sin(a) * l + Math.cos(a) * v, y - Math.cos(a) * l + Math.sin(a) * v];
      const sp = [at(-3, 0), at(len * 0.45, 0.3), at(len, -0.4)];
      plume(ctx, sp, [w, w, w * 0.6, 0.2], lgrad(ctx, ...sp[0], ...sp[2], ['#ffffff', '#ffffff', 'rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']), null);
    }
  } else {
    // とじた かんむり羽: あたまの まるみに ぴったり そって かさなり、うなじの うしろで 1つの とがった 先に まとまって すこし 上へ そる。
    // 上の（みじかい）羽の 先は その 手前で 1まいずつ 段に なって 出る。ねもとの 半分は あたまの 白い 羽の 色の まま
    // （はばの ひろい 羽を そろえて うしろへ ながすと、ポニーテールや バナナに 見えた）
    const fold = [
      [[-16, -41], [-9, -41.4], [-3, -38.2], [4.4, -36.4], [12.6, -40.6]],
      [[-18, -42.6], [-11.4, -43.6], [-5, -41], [2.4, -38.6], [9.4, -41.6]],
      [[-20, -44], [-13.4, -45.4], [-7, -43.4], [-0.6, -41], [5.4, -43.2]],
      [[-22, -45], [-15.6, -46.8], [-9.4, -45.4], [-4, -43.4], [1, -45.2]],
    ];
    // いちばん 上の 羽の ねもとの 線は あたまの りんかくと 同じ はいいろから はじめる（うすく 消えると、上から のせた つけ毛に 見えた）
    for (const [i, sp] of fold.entries()) plume(ctx, sp, [0.6, 2.6, 3.4, 2.5, 0.2], lgrad(ctx, ...sp[0], ...sp[4], ['rgba(255,255,255,0)', '#fffbe6', '#fbe766', '#f8da2a', '#f0c614']), lgrad(ctx, ...sp[0], ...sp[4], [i === 3 ? 'rgba(116,128,143,0.9)' : 'rgba(150,120,20,0)', i === 3 ? 'rgba(134,126,92,0.85)' : 'rgba(150,130,60,0.3)', 'rgba(140,104,10,0.65)', 'rgba(140,104,10,0.85)']), { shaft: 'rgba(170,126,10,0.25)', ew: 0.4 });
    ragged(ctx, [[-20.6, -45.4], [-19, -42.6], [-16.4, -39.4]], 5, (k) => -0.05 + k * 0.4, 6.5, '#ffffff', null, 1918, { ew: 0.28, vary: 1.1, depth: 2, sharp: 0.16 });
  }
  // ももの 羽の さき（ふしょの つけねに かぶさる）
  ragged(ctx, [[-8, 24.6], [-6, 27.4], [-2.4, 28], [0.2, 25.4]], 5, (k) => 1.8 - k * 0.4, 2.8, '#eef2f6', soft, 1920, { soft: true, depth: 5 });
  // つばさ（白い 羽を 1まいずつ。先は しっぽの なかほど）
  const W = foldedWing(ctx, [-11, -15], [21, 37], 20, {
    prim: '#eef2f6', primFringe: null, sec: '#f2f5f8', tert: '#f8fafb', great: '#f8fafc', median: '#fcfdfe',
    edge: line,
  }, { nPrim: 5, nSec: 4, nGreat: 0, nMedian: 0, lesser: false, primProj: 0.26, seed: 1914 });
  const cov = [W.A(-0.03, -0.36), W.A(0.03, -0.86), W.A(0.2, -0.96), W.A(0.42, -0.84), W.A(0.44, -0.4), W.A(0.32, 0.04), W.A(0.05, 0.04)];
  // （からだの ふちから はみ出した 羽は 切る。出ると つばさが 浮いた 板に 見える）
  within(ctx, body, () => tiles(ctx, cov, 5.6, W.f.ang + 0.1, (x, y, i) => (i % 3 ? '#ffffff' : '#f1f5f8'), 'rgba(126,140,160,0.6)', 1915, { w: 0.42, long: 1.15, jitter: 0.4 }));
  rim(ctx, body, edge, 0.6, (x, y) => cut(x, y) || x < 0);
  stroke(ctx, [W.A(0.0, -0.16), W.A(0.06, 0.05), W.A(0.24, 0.1), W.A(0.46, 0.08), W.A(0.7, 0.05)], 'rgba(100,114,134,0.7)', 0.5);
  // 目（くろっぽい。まわりに 羽の ない 白っぽい はだの ほそい わ）
  birdEye(ctx, -21.4, -36, 2.1, { iris: '#1a120e', ring: { color: '#e4e6ea', w: 0.9, edge: 'rgba(110,120,136,0.8)' } });
}
const cockatoo = {
  group: 'cockatoo', level: 2, similar: ['cockatiel', 'snowyOwl', 'macaw'],
  box: [-45, -77, 47, 60],
  draw(ctx) { drawCockatoo(ctx, true); },
};
const cockatooFolded = {
  box: [-45, -56, 47, 60],
  draw(ctx) { drawCockatoo(ctx, false); },
};

// ---------- カカポ（フクロウオウム。コケの ある 地面を ゆっくり あるく。真横・左むき） ----------
// もと: キーウィ（bird6.js）の 地面を あるく からだと フクロウの かおの 羽。資料の 数字: 58〜64cm、とても おもい。あたまは 大きく まるく（しっぽを のぞいた
// 体の 3ぶんの 1）、くびは みじかく 太い。からだは 25度 くらい かたむけて ひくく はこぶ。しっぽは 全長の 3ぶんの 1 で、たれて 先が すりきれる。
// つばさは みじかく まるく、先は しっぽの つけねまで。くちばしは みじかく ふかい かぎ形で、クリームいろに ねもとと 上が あおはい色。
// あしは みじかく 太い はいいろ。ゆびは 前へ 2本・うしろへ 2本。
// 色: コケの みどりの 羽 1まいずつに くろ・こげちゃの ふぞろいな よこの まだらと きいろの 点。おなかは きいろっぽい みどり。
// 目は 小さく、フクロウより よこに つく（両目を 前に ならべると みどりの フクロウに なる）
// むね: あごの 下から 前へ ひろく ふくらみ、おなかは あしまで ほぼ 水平（あごから おなかまで まっすぐな ななめに すると、きょうりゅうの あるく すがたに 見えた）
// （せなかと おなかを うすく すると、足の 強い ワシや タカに 見えた。いちばん おもい オウムなので、からだの ふかさを 長さの 6わりに する）
const KAKAPO_BODY = [
  { e: [-30, -10.6, 16.4, 16.2] },
  { c: [-24, -6, 17, -7, -0.6, 20.8] },
  { e: [-14, 8.4, 22.4, 20.4] },
  { e: [1, 6, 25.6, 21.8, 0.4] },
  { c: [6, 2.6, 16.6, 27, 16.4, 9] },
  { c: [-6, 16, 10, -3.6, 26.6, 5.6], k: 5 }, // てまえの ももの 羽
];
// 前へ 2本・うしろへ 2本の 太い 足（地面に つける）
function parrotStep(ctx, x, y, s, fill, edge) {
  const toe = (dx, dy, w) => {
    const tx = x + s * dx;
    const ty = y + s * dy;
    const d = dx < 0 ? -1 : 1;
    // つめ: ゆびと 同じ 太さで 始まり、下へ まがりながら 先が とがる（同じ 太さの 線だと、ゆびの 先に はずれかけた くろい 棒が ついて 見えた）
    const cw = w * 0.36;
    shape(ctx, [[tx - d * s * 0.1, ty - cw * 0.9, 1], [tx + d * s * 0.06, ty - cw * 0.95], [tx + d * s * 0.19, ty - cw * 0.1], [tx + d * s * 0.24, ty + s * 0.1, 1], [tx + d * s * 0.12, ty + cw * 0.75], [tx - d * s * 0.1, ty + cw * 0.8, 1]], '#4b4744', 'rgba(34,30,28,0.8)', 0.25);
    // ねもとが 太く 先へ ほそく なり、ふしごとに すこし ふくらむ ゆび（おなじ 太さの 線に すると、パイプを つないだ 足に 見えた）
    const T = snake([[x, y], [x + s * dx * 0.3, y + s * dy * 0.2 - s * 0.05], [x + s * dx * 0.52, y + s * dy * 0.45 - s * 0.08], [x + s * dx * 0.76, y + s * dy * 0.8 - s * 0.03], [tx, ty]], [w * 1.2, w * 1.12, w * 0.86, w * 0.92, w * 0.42], 14);
    shape(ctx, T.outline, fill, edge, 0.4);
    for (const t of [0.45, 0.62, 0.79]) {
      const px = x + s * dx * t;
      const py = y + s * dy * t - s * 0.05;
      stroke(ctx, [[px, py - w * 0.34], [px + d * 0.3, py + w * 0.3]], 'rgba(50,50,54,0.35)', 0.35);
    }
  };
  toe(0.74, 0.04, s * 0.2);
  toe(-0.88, 0.02, s * 0.21);
  toe(0.48, 0.2, s * 0.22);
  toe(-1.08, 0.22, s * 0.24);
  shape(ctx, ell(x + s * 0.02, y - s * 0.06, s * 0.17, s * 0.15, 14), fill, null); // ゆびの つけねの つぎめの 線を けして、ふしょから ひとつづきに 見せる
}
// コケもようの 羽。list = [{ c: まんなか, a: むき, l: 長さ, h: はばの 半分 }]。
// みどりの 羽に、くろい 山がたの 帯（まんなかが 先へ とがり 両はしが ほそく 消える。同じ 太さの なみ線だと くろい ミミズに 見えた）と、
// きみどりの 先を つける。帯の 場所・太さ・かたむきは 1まいずつ かえる（そろえると うろこや しまもように 見えた）。
// 色ごとに 1つの パスに まとめて ぬる（羽 1まいずつ・1れつずつ 何回も ぬると 重い）。そのため もようは 前の 羽に かくれない 先の ほうだけに 描く
function mossPlumes(ctx, r, list, { base = null, tone = null, dark, tip, line = null, bar = 0.8, bar2 = 0.5, at = 0.72 }) {
  const P = list.map(({ c, a, l, h }) => {
    const co = Math.cos(a);
    const si = Math.sin(a);
    const X = (u, v) => c[0] + co * u * l - si * v * h;
    const Y = (u, v) => c[1] + si * u * l + co * v * h;
    return {
      m: (u, v) => ctx.moveTo(X(u, v), Y(u, v)),
      b: (u0, v0, u1, v1, u, v) => ctx.bezierCurveTo(X(u0, v0), Y(u0, v0), X(u1, v1), Y(u1, v1), X(u, v), Y(u, v)),
    };
  });
  const fill = (color, fn) => {
    ctx.beginPath();
    P.forEach(fn);
    ctx.fillStyle = color;
    ctx.fill();
  };
  // base = 下の ものを かくす 羽の 色（つばさの おおい羽）。tone = とびとびの 羽だけ すこし こい みどり、line = 先の 下に おちる かげの 線（どれも なくても よい）
  if (base) fill(base, ({ m, b }) => {
    m(-0.5, -0.9);
    b(0, -1, 0.3, -1, 0.6, -1);
    b(0.92, -1.02, 1, -0.5, 1, 0);
    b(1, 0.5, 0.92, 1.02, 0.6, 1);
    b(0.3, 1, 0, 1, -0.5, 0.9);
  });
  if (tone) fill(tone, ({ m, b }) => {
    if (r() > 0.42) return;
    m(0.2, 0);
    b(0.2, -0.7, 0.35, -1, 0.6, -1);
    b(0.92, -1.02, 1, -0.5, 1, 0);
    b(1, 0.5, 0.92, 1.02, 0.6, 1);
    b(0.35, 1, 0.2, 0.7, 0.2, 0);
  });
  // きみどりの 先（はばは 1まいずつ ちがう）
  fill(tip, ({ m, b }) => {
    const w = 0.92 - r() * 0.14;
    m(0.64, -0.96);
    b(0.93, -0.96, 1, -0.5, 1, 0);
    b(1, 0.5, 0.93, 0.96, 0.64, 0.96);
    b(w - 0.08, 0.7, w, 0.35, w, 0);
    b(w, -0.35, w - 0.08, -0.7, 0.64, -0.96);
  });
  fill(dark, ({ m, b }) => {
    const chevron = (t, w, v0, v1) => {
      const q = (r() - 0.5) * 0.14; // かたむき
      const p = 0.05 + r() * 0.1; // まんなかの とがり
      const o = (r() - 0.5) * 0.5; // とがりの 場所
      m(t - q, v0);
      b(t + p * 0.5, v0 * 0.7, t + p, o - 0.3, t + p, o);
      b(t + p, o + 0.3, t + p * 0.5, v1 * 0.7, t + q, v1);
      b(t + q - w * 0.9, v1 * 0.85, t + p - w, o + 0.4, t + p - w, o);
      b(t + p - w, o - 0.4, t - q - w * 0.9, v0 * 0.85, t - q, v0);
    };
    if (r() < bar) chevron(at + (r() - 0.5) * 0.12, 0.15 + r() * 0.16, -(0.7 + r() * 0.4), 0.7 + r() * 0.4);
    if (r() < bar2) chevron(at - 0.27 + (r() - 0.5) * 0.08, 0.09 + r() * 0.12, -(0.35 + r() * 0.7), 0.3 + r() * 0.7);
  });
  if (!line) return;
  // 羽の 先の 下に おちる かげ（まわりを ぜんぶ かこむと 葉っぱや アーティチョークに 見えた）
  ctx.beginPath();
  for (const { m, b } of P) {
    m(0.7, -0.9);
    b(0.94, -0.8, 1, -0.45, 1, 0);
    b(1, 0.45, 0.94, 0.8, 0.7, 0.9);
  }
  ctx.strokeStyle = line;
  ctx.lineCap = 'butt';
  ctx.lineWidth = 0.28;
  ctx.stroke();
}
// 形 pts の 中へ コケもようの 羽を かわらの ように ならべる。dir = 羽の むき（からだの ながれ）。
// 形では 切りとらず、まんなかが 中に ある 羽だけを まるごと 描く（さかいが 羽の 形に なって となりの 羽と なじむ）。
// からだの 外へ 出さない ための 切りとりは、よぶ がわで 1回だけ する（重い ため）
function mossFeathers(ctx, pts, step, dir, seed, o) {
  const r = seeded(seed);
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const yi = pts[i][1];
      const yj = pts[j][1];
      if ((yi > y) !== (yj > y) && x < ((pts[j][0] - pts[i][0]) * (y - yi)) / (yj - yi) + pts[i][0]) c = !c;
    }
    return c;
  };
  // 列は 羽の むきに 直角に ならべる（たて よこの ますめに ならべると、ながれが からだに そわない）
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const co = Math.cos(dir(mx, my));
  const si = Math.sin(dir(mx, my));
  const R = Math.hypot(x1 - x0, y1 - y0) / 2 + step;
  const list = [];
  let row = 0;
  for (let u = R; u > -R; u -= step * 0.64) {
    const off = (row++ % 2) * step * 0.45;
    for (let v = -R + off; v < R; v += step * 0.9) {
      const uu = u + (r() - 0.5) * step * 0.45;
      const vv = v + (r() - 0.5) * step * 0.35;
      const c = [mx + co * uu - si * vv, my + si * uu + co * vv];
      if (!inside(...c)) continue;
      const k = 0.88 + r() * 0.28;
      const a = dir(...c) + (r() - 0.5) * 0.24;
      list.push({ c, a, l: step * 0.95 * k, h: step * 0.52 * k });
    }
  }
  mossPlumes(ctx, r, list, o);
}
// かざきり羽・しっぽの 帯: ほそく なみうつ 線。とちゅうで 切れる ものも あり、羽ごとに 場所を ずらす（帯が となりの 羽と つながると いちまつの ぬのに 見えた）
// （羽の はばの 中に おさめて 切りとりを 使わない。切りとりは 重い）
function wavyBars(ctx, { f }, w, r, t0, color) {
  ctx.beginPath();
  for (let t = t0 + r() * 0.12; t < 0.86; t += 0.085 + r() * 0.06) {
    // 帯は まんなかが 太く 両はしで 消える（同じ 太さの 線だと くろい ミミズに 見えた）
    const half = r();
    const v0 = half < 0.3 ? -w * 0.05 : -w * 0.44;
    const v1 = half > 0.7 ? w * 0.1 : w * 0.44;
    const u = t * f.L;
    const q = (r() - 0.5) * 1.4;
    const p = 0.3 + r() * 0.9;
    const k = 0.5 + r() * 0.35;
    const vm = (v0 + v1) / 2;
    ctx.moveTo(...f.at(u - q, v0));
    ctx.bezierCurveTo(...f.at(u + p, v0 * 0.6 + vm * 0.4), ...f.at(u + p, v1 * 0.6 + vm * 0.4), ...f.at(u + q, v1));
    ctx.bezierCurveTo(...f.at(u + p - k * 1.5, v1 * 0.7 + vm * 0.3), ...f.at(u + p - k * 1.5, v0 * 0.7 + vm * 0.3), ...f.at(u - q, v0));
  }
  ctx.fillStyle = color;
  ctx.fill();
}
const kakapo = {
  group: 'kakapo', level: 2, similar: ['owl', 'kiwi', 'whiteBelliedPigeon', 'kea'],
  box: [-56, -28, 62, 45],
  draw(ctx) {
    const edge = '#2e3416';
    const legF = '#94989c';
    const legD = '#7c8084';
    const legE = '#3c4044';
    const body = blob(KAKAPO_BODY, { k: 6, step: 1.6 });
    const green = lgrad(ctx, -8, -18, 0, 22, ['#738a39', '#84974a', '#a5a85a']);
    const gy = 39.4;
    shadowAt(ctx, 2, gy + 2.4, 28, 1.5);
    // あし: みどりの ももの 羽が かかとの すぐ 上まで おおい、見えるのは みじかい はいいろの ふしょと 大きな 足だけ
    bareLeg(ctx, [16, 24], [19.4, 30.4], [13.6, gy - 2], 5.4, legD, legE, { rings: 5, joint: 1.1, ew: 0.45 });
    parrotStep(ctx, 13.8, gy - 0.8, 9.8, legD, legE);
    farThigh(ctx, [13, 15, 9.6, 17.4, 25.6, 4.8], '#6e7c36', edge, 0.5);
    ragged(ctx, [[12.8, 26.6], [15, 29.4], [19, 30], [22, 26.6]], 6, 1.45, 1.7, '#6e7c36', 'rgba(40,46,16,0.75)', 1923, { ew: 0.45, depth: 4 });
    bareLeg(ctx, [-4.4, 25], [-1.4, 31.6], [-9, gy - 0.8], 6, legF, legE, { rings: 5, joint: 1.1, ew: 0.45 });
    parrotStep(ctx, -9.2, gy + 0.4, 11, legF, legE);
    // しっぽ（たれて、先が ふぞろいに すりきれる。みどりがかった ちゃいろに こい 帯）
    const tr = seeded(1961);
    [[0.84, 32], [0.74, 38], [0.4, 37], [0.48, 43], [0.65, 42], [0.56, 46]].forEach(([an, l], i) => {
      const B = feather(ctx, [20, 12], [20 + Math.cos(an) * l, 12 + Math.sin(an) * l], 7, i % 2 ? '#80823c' : '#72783a', 'rgba(36,36,14,0.6)', { tip: 0.3 + (i % 3) * 0.12, base: 0.8, shaft: 'rgba(40,40,16,0.5)' });
      wavyBars(ctx, B, 7, tr, 0.3 + (i % 3) * 0.05, 'rgba(48,42,20,0.75)');
      // すりきれた 先: 羽の 先に みじかい 切れこみ
      for (const v of [-1.3, 0.9]) stroke(ctx, [B.f.at(B.f.L * 0.99, v * 0.7), B.f.at(B.f.L * (0.88 + tr() * 0.04), v)], 'rgba(40,40,16,0.7)', 0.45);
    });
    // くちばし（みじかく ふかい かぎ形）。ねもとの 半分いじょうは かおの 羽の 下で、見えるのは 上の くちばしの まるい 前がわと かぎの 先。
    // 下の くちばしは ひげの ような 羽の あいだに すこしだけ のぞく（長く 出すと ワシや コンゴウインコに、下が まるく 見えると べつの こぶに 見えた）
    const up = [[-40, -17], [-45.4, -17.2], [-49.8, -14.6], [-52, -9.4], [-51.6, -4], [-49.4, 0.4, 1], [-48, -3.6], [-45.4, -5.6], [-40, -6.4]];
    beak(ctx, up, [[-40, -6.4], [-45.2, -5.6], [-47.2, -4.2], [-46.8, -2.2], [-44.6, -0.6], [-40, -0.6]],
      lgrad(ctx, -45, -17, -50.6, -3, ['#84929e', '#b8bcb6', '#ece2c6']), '#d8ceb0', '#5c5b50', { nostril: [-47.4, -14, 0.65, 0.5], shine: [[-47.6, -14.8], [-50.2, -11.2]] });
    // からだ
    shape(ctx, body, green, null);
    within(ctx, body, () => {
      // 羽の むき: むねでは 下へ、せなかと おなかでは しっぽへ（からだの まるみに そって ながす）
      const flow = (x, y) => 0.42 + Math.max(0, -10 - x) * 0.022 + Math.max(0, y - 14) * 0.004;
      // おなか → せなか → うなじ の じゅん（うしろの 羽に 前の 羽を かさねる）
      mossFeathers(ctx, [[-44, 0], [-24, 4], [-6, 8], [12, 14], [34, 18], [30, 28], [2, 38], [-20, 32], [-42, 20]], 5.6, flow, 1927, { dark: 'rgba(92,76,36,0.5)', tip: 'rgba(206,204,120,0.5)', bar: 0.75, bar2: 0.3 });
      const back = { dark: 'rgba(38,34,18,0.8)', tip: 'rgba(196,204,96,0.6)', bar: 0.94, bar2: 0.55 };
      // （つばさの 下に かくれる ところは 描かない。見えない 羽の ぶん 重く なる）
      mossFeathers(ctx, [[-20, -31], [-8, -28], [16, -20], [42, 6], [40, 24], [27, 18], [15, 1], [-6, -9], [-14, 5], [-23, 10], [-19, 2], [-15, -8], [-15, -20]], 5.1, flow, 1938, back);
      mossFeathers(ctx, [[-46, -31], [-20, -31], [-15, -20], [-15, -8], [-19, 2], [-23, 10], [-31, 8], [-22, -8], [-24, -20], [-40, -25]], 4.2, (x, y) => 0.1 + Math.max(0, y + 22) * 0.028, 1939, back);
    });
    // かおの まるい 羽（ふるい わらの いろ〜きみどり）。目と くちばしの ねもとの 2つから まわりへ ほそい 毛の ような 羽が ひろがる
    const face = ell(-34.6, -9, 14.2, 14, 26, -0.1);
    const straw = rgrad(ctx, -40, -10, 18, ['#d9cb96', '#cbc07e', '#a9ac5e']);
    patch(ctx, body, face, straw, 0.8);
    const E = [-34.8, -13.4]; // 目
    // かおの 羽: くちばしの ねもとから まるく ひろがる、ほそく みじかい 毛を 5だんの 輪に ならべる。色は 下地と すこしだけ ちがう
    // （ながい 毛を こい 色で 目から とび出させると、ウニや ヒマワリに 見えた）
    const Fc = [-37.4, -9.4];
    const fr = seeded(1941);
    const downy = (color, w, n0, l0) => {
      ctx.beginPath();
      for (let ring = 0; ring < 5; ring++) {
        const m = 3 + ring * 2.7;
        const n = n0 + ring * 5;
        for (let k = 0; k < n; k++) {
          const a = ((k + fr() * 0.9) / n) * PI * 2;
          const q = m + (fr() - 0.5) * 2;
          const l = l0 * (0.7 + fr() * 0.6);
          const e = a + (fr() - 0.5) * 0.16;
          const x = Fc[0] + Math.cos(a) * q;
          const y = Fc[1] + Math.sin(a) * q;
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(e) * l, y + Math.sin(e) * l);
        }
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineCap = 'butt'; // はしを まるく すると 重い
      ctx.stroke();
    };
    within(ctx, body, () => {
      // 目の まわりの すこし こい わ
      shape(ctx, ell(...E, 5.2, 4.8, 20), rgrad(ctx, ...E, 5.2, ['rgba(98,84,42,0.6)', 'rgba(110,96,48,0.35)', 'rgba(120,108,56,0)']), null);
      downy('rgba(112,98,50,0.3)', 0.26, 16, 2.6);
      downy('rgba(244,236,192,0.42)', 0.3, 15, 2.6);
      // かおの ふち: まるい わに そって、みどりの 羽へ うつる こげちゃの みじかい 毛（ひと筆の 線で かこむと おめんに 見える）
      ctx.beginPath();
      for (let k = 0; k < 74; k++) {
        const a = -1.95 + (k / 73) * 3.75 + (fr() - 0.5) * 0.12;
        const m = 0.92 + fr() * 0.11;
        const x = -34.6 + Math.cos(a) * 14 * m;
        const y = -9 + Math.sin(a) * 13.8 * m;
        const l = 1 + fr() * 1.3;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a + 0.25) * l, y + Math.sin(a + 0.25) * l);
      }
      ctx.strokeStyle = 'rgba(74,66,30,0.36)';
      ctx.lineWidth = 0.38;
      ctx.stroke();
    });
    volume(ctx, body, { dark: 0.13, wide: 5, light: 0.08 });
    // りんかく: くちばしの ねもとと しっぽの つけねでは ひかない
    rim(ctx, body, edge, 0.55, (x, y) => (x < -41 && y > -17 && y < -0.4) || (x > 27 && y > 10 && y < 22));
    // くちばしの ねもと: かおの わら色が まるい ふちで かぶさり、その 上に みじかい 毛と、すこし ながい やわらかい ひげを 数本だけ
    // （とがった 羽を ずらりと ならべると、のこぎりの 歯に 見えた）
    const lip = [[-42.6, -18.4], [-44.6, -16.2], [-46.4, -12.6], [-46.8, -8], [-45.4, -3], [-42.4, 0.6]];
    shape(ctx, [...lip, [-38, 0, 1], [-38, -19, 1]], lgrad(ctx, -47, -9, -39, -9, ['#d6c88f', 'rgba(214,200,143,0)']), null);
    const L = resample(lip, 40);
    const wisps = (n, l0, l1, color, w) => {
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const i = 6 + Math.min(32, Math.floor(((k + fr() * 0.8) / n) * 33));
        const a = 3.7 - (i / 39) * 1.4 + (fr() - 0.5) * 0.5;
        const l = (l0 + fr() * fr() * l1) * (0.35 + 0.65 * Math.sin((PI * (i - 5)) / 34)); // 両はしは みじかく して りんかくへ つなぐ
        const x = L[i][0] + 1.4 * fr();
        const y = L[i][1];
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55);
        ctx.lineTo(x + Math.cos(a) * l * 0.95, y + Math.sin(a) * l * 0.9 + l * 0.14);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineCap = 'butt';
      ctx.stroke();
    };
    wisps(70, 1.2, 3, '#d6c88f', 0.32);
    wisps(26, 1.2, 2.6, 'rgba(120,104,54,0.38)', 0.22);
    wisps(26, 1.2, 2.6, 'rgba(248,240,200,0.6)', 0.26);
    wisps(7, 3.4, 2.4, 'rgba(112,98,56,0.55)', 0.24);
    // ももの 羽の さき（かかとの 上で ぎざぎざに おわる）
    ragged(ctx, [[-9.4, 27], [-7, 31], [-2, 32], [2, 28]], 8, (k) => 1.9 - k * 0.6, 1.7, '#939c4c', 'rgba(46,52,22,0.8)', 1922, { ew: 0.5, soft: true, depth: 6 });
    // しっぽの つけねに かぶさる 羽
    ragged(ctx, [[24, 22.6], [29, 21.6], [33, 17.6], [34.6, 12.6]], 6, 0.5, 6, '#74863a', 'rgba(34,38,14,0.6)', 1924, { ew: 0.4, soft: true, depth: 7, sharp: 0.1 });
    // つばさ（みじかく まるい。先は しっぽの つけねまで）: かざきり羽 → 大おおい羽 → 中おおい羽 → かたの 小さな 羽 の じゅんに かさね、
    // かたは せなかと 同じ 羽で おおって、からだから つばさが 生えて いる ように する（かざきり羽だけだと 4まいの 板を はった ように 見えた）
    const f = frame([-16, -3], [27.4, 18.6]);
    const A = (u, v) => f.at(u * f.L, v * 20);
    const wr = seeded(1962);
    for (let i = 0; i < 7; i++) {
      const k = i / 6;
      const B = feather(ctx, A(0.3, 0.02 - 0.5 * k), A(1.0 - 0.07 * k - 0.15 * k * k, 0.0 - 0.6 * k), 4.9, ['#76873a', '#6d7f36', '#7b8a40'][i % 3], 'rgba(34,38,14,0.5)', { tip: 0.45, base: 0.9 });
      wavyBars(ctx, B, 4.9, wr, 0.5 + (i % 3) * 0.05, 'rgba(42,38,18,0.7)');
    }
    const cov = { base: '#758f3b', tone: 'rgba(88,114,40,0.6)', dark: 'rgba(38,34,18,0.8)', tip: 'rgba(188,198,92,0.58)', line: 'rgba(30,36,12,0.45)', bar: 1 };
    // おおい羽の 列: 上（せなかがわ）から 下へ ならべ、列の うしろの ふちは 弧に なる
    const row = (n, u, du, v0, v1, l, h, o) => mossPlumes(ctx, wr, Array.from({ length: n }, (_, i) => {
      const k = i / (n - 1);
      return { c: A(u + du * (4 * k * (1 - k)) + 0.05 * (1 - k) + (wr() - 0.5) * 0.015, v0 + (v1 - v0) * k), a: f.ang + 0.16 - 0.24 * k, l: l * (0.92 + wr() * 0.16), h };
    }), { ...cov, ...o });
    row(7, 0.42, 0.05, -0.78, 0.02, 9, 1.75, { bar2: 0.8, at: 0.74 });
    row(7, 0.28, 0.05, -0.82, 0.03, 7.4, 1.8, { bar2: 0.5, at: 0.72 });
    mossFeathers(ctx, [A(-0.06, -0.34), A(0.0, -0.8), A(0.16, -1.0), A(0.33, -0.94), A(0.37, -0.5), A(0.33, 0.02), A(0.18, 0.12), A(0.02, 0.06)], 4.3, () => f.ang + 0.1, 1951, { ...cov, base: null, bar: 0.9, bar2: 0.5 });
    stroke(ctx, [A(0.3, 0.12), A(0.48, 0.14), A(0.68, 0.11), A(0.94, 0.08)], 'rgba(34,38,14,0.4)', 0.5);
    birdEye(ctx, ...E, 2, { iris: '#2c1c10', ring: { color: 'rgba(90,78,40,0.8)', w: 0.6 } });
  },
};

// ---------- ブンチョウ（ほそい えだに とまる。真横・左むき）と 2まいめ（まっしろな ブンチョウ。同じ すがた） ----------
// もと: カワラヒワ・ウソ（bird16.js）の とまり方。資料の 数字: 13〜17cm、ふっくら。あたまは 大きく まるい（しっぽを のぞいた 体の 3ぶんの 1）、くびは 見えない。
// くちばしは とても 太い 円すい: ふかさと 長さが 同じで、ねもとは おでこから あごまで（あたまの ふかさの 6わり。それより ふかく すると ツノメドリや インコに 見えた）。しっぽは くろく みじかめ、つばさの 先は しっぽの つけねまで。
// 色: あたまと のどは くろ、ほおは 大きな 白、目の まわりに あかい わ、せなか・つばさ・むねは もようの ない あおみの はいいろ、おなかは さくらいろ、
// しっぽの 下は 白、くちばしは ばら色がかった あか、あしは ピンク。
// （シジュウカラと ちがう ところ: おなかに くろい せんが なく、くちばしが 大きく あかい。ウソと ちがう ところ: ほおが 白く くちばしが あかい）
const JAVA_BODY = [
  { e: [-25, -16, 14, 13.6] },
  { c: [-22, -11, 12.6, -12, -2, 13.6] },
  { e: [-15, -0.6, 12.6, 12.4] },
  { e: [-6, 3.6, 20, 15.2, 0.26] },
  { c: [-8, -3.6, 12, 21, 9, 4.2] }, // せなか → こし: まるく もりあげず、しっぽの 上の ふちへ まっすぐ つづける
  { c: [2, 11, 9.4, 19, 12, 4] },
  { c: [-1, 14, 6, 3, 21.4, 2.8], k: 3 }, // てまえの ももの 羽
];
const JAVA_POSE = pose(0.06, 0.52);
function drawJava(ctx, white) {
  const edge = white ? '#7e8896' : '#444a54';
  const leg = '#eea6a0';
  const legE = '#8c4c4a';
  const Q = JAVA_POSE;
  const { shape, within, stroke, disc, patch, furFlow, softWing, ragged, beak, birdEye, body: keep } = posed(Q);
  const body = keep(blob(Q.parts(JAVA_BODY), { k: 5, step: 0.8 }));
  const thigh = Q.P([3, 21.4]);
  const fy = thigh[1] + 9.4;
  const X = thigh[0];
  twig(ctx, [[X - 32, fy + 3.2], [X - 10, fy + 1.6], [X + 10, fy + 1.1], [X + 27, fy - 0.4]], 2);
  bareLeg(ctx, [X + 8, thigh[1] - 2], [X + 9.6, thigh[1] + 2.6], [X + 6.6, fy], 1.9, '#d8908c', legE, { rings: 4 });
  perchFoot(ctx, X + 6.6, fy, 5.2, '#d8908c', legE, { back: false });
  farThigh(ctx, [X + 5.6, thigh[1] - 8, 5, X + 8, thigh[1] - 1, 2.4], white ? '#dde4ec' : '#d8a8a8', edge, 0.45);
  bareLeg(ctx, [X, thigh[1] - 1], [X + 1.2, thigh[1] + 3], [X - 2.6, fy + 0.2], 2, leg, legE, { rings: 4 });
  perchFoot(ctx, X - 2.6, fy + 0.2, 5.6, leg, legE);
  // しっぽ（みじかめ。先は すこし まるい）
  const tailC = white ? '#f3f6f9' : '#1c1d21';
  const tailE = white ? 'rgba(104,116,134,0.85)' : 'rgba(6,6,8,0.75)';
  const [bx, by] = Q.P([17, 9.6]);
  for (let i = 3; i >= 0; i--) {
    const an = 0.36 + 0.52 + 0.09 * (i / 3 - 0.5) * 2;
    const l = 31 * [0.94, 1, 1, 0.95][i];
    feather(ctx, [bx, by], [bx + Math.cos(an) * l, by + Math.sin(an) * l], 6.4, tailC, tailE, { tip: 0.55, base: 0.9, fringe: white ? null : 'rgba(110,114,124,0.5)', shaft: white ? 'rgba(140,152,170,0.45)' : null, ew: white ? 0.45 : 0.3 });
  }
  // くちばし（とても 太い 円すい。ねもとは おでこから あごまで）
  const red = lgrad(ctx, ...Q.P([-38, -24]), ...Q.P([-42, -8]), ['#e8566a', '#d93a50', '#c42c44']);
  // 白い ほうは くろい あたまの たすけが なく くちばしだけが 目立つので、すこし みじかく 上の せんを まるくし、
  // 色も ねもとの ばら色から ふちと 先の うすい ピンクへ うつす（まっすぐで 1色だと はりつけた 円すいに 見えた）
  if (white) {
    beak(ctx,
      [[-32, -24], [-37.4, -23.2], [-41.8, -20.8], [-45.2, -17.2], [-46.8, -13.2, 1], [-44, -13.2], [-40, -13.8], [-32, -12.6]],
      [[-32, -12.6], [-40, -13.8], [-44, -13.2], [-46, -13.1, 1], [-43.6, -9.6], [-39.8, -7.4], [-33, -6.4]],
      lgrad(ctx, ...Q.P([-35, -18]), ...Q.P([-47, -14]), ['#d23c52', '#e2566a', '#f2a0a4']), lgrad(ctx, ...Q.P([-35, -10]), ...Q.P([-46, -12]), ['#dc5266', '#ea7c86', '#f4b0b0']), '#a03646', { shine: [[-37, -21.6], [-41.2, -19.4], [-44.4, -16.2]], ew: 0.36 });
  } else beak(ctx,
    [[-32, -23.6], [-38, -22.7], [-42.8, -20.2], [-46.8, -16.9], [-49, -13.5, 1], [-44.6, -13.4], [-40, -13.8], [-32, -12.6]],
    [[-32, -12.6], [-40, -13.8], [-44.6, -13.4], [-48.2, -13.3, 1], [-45.2, -10], [-40.8, -7.8], [-33, -6.8]],
    red, lgrad(ctx, ...Q.P([-40, -13]), ...Q.P([-42, -5]), ['#e2485e', '#ee8088']), '#8c1c30', { shine: [[-37, -21.8], [-42.4, -19.4], [-46.2, -16.4]], ew: 0.4 });
  const [tx, ty] = Q.P([20, 6]);
  const bill = Q.P([-37.6, -15]);
  // りんかくを ひかない ところ: しっぽの つけねと、くろい かおの くちばしの ねもと（みじかい 羽を かぶせる。白い ほうは かおと くちばしの さかいにも はいいろの 線を 出す）
  const skip = (x, y) => (x > tx - 3 && y > ty) || (!white && x < bill[0] + 7 && Math.abs(y - bill[1]) < 8.8);
  const billRoot = (color, line, seed) => {
    // 口の かど（合わせめの おく）だけ 羽が うしろへ ひっこみ、上と 下は なだらかに 前へ 出る。ふちは とても みじかい 羽で やわらかく
    // （大きな ぎざぎざに 線を つけると、紙の えりに さしこんだ 円すいに 見えた）
    const root = [[-35, -24.2], [-37, -20.6], [-37, -17], [-35.6, -13.4], [-36.6, -10], [-34.6, -6.4]];
    if (!white) ragged(ctx, root, 40, (k) => 3.6 - k * 0.9, 0.7, color, null, seed, { ew: 0.2, vary: 1.3, depth: 1.8, sharp: 0.42 });
    // その 上に 長さの ちがう 小さな 羽の たば（さかいが 1本の きれいな 弧だと、円すいを はりつけた ように 見えた）
    const front = white
      ? [[-38.4, -20.4], [-39.1, -18.4], [-39.6, -16.2, 1], [-39.2, -15.9], [-39.3, -14], [-39.3, -11.8, 1], [-38.7, -11.6], [-38, -9.8], [-36.6, -8]]
      : [[-36.9, -20.4], [-38, -19], [-39.2, -16.8, 1], [-37.9, -17], [-38, -15.4], [-38.9, -13, 1], [-37.6, -13.4], [-37.4, -11.4], [-37.6, -9.2, 1], [-36.2, -9.6], [-35.4, -8]];
    billTuft(ctx, front.map(Q.P), 3, color, line, 0.4);
  };
  const back = [[9.4, 16.6], [10.9, 20.2], [12.7, 23.8], [15.4, 28.3], [18.6, 32.7], [21, 35.9]]; // せなか → しっぽの 上の ふち
  if (white) {
    const w0 = lgrad(ctx, ...Q.P([-26, -20]), ...Q.P([10, 22]), ['#ffffff', '#fbfcfd', '#e4eaf0']);
    shape(ctx, body, w0, null);
    within(ctx, body, () => {
      // おなかの うすい 青はい色の かげ
      shape(ctx, [[-30, 8], [-10, 9], [14, 10], [24, 14], [8, 30], [-30, 24]], lgrad(ctx, ...Q.P([-6, 8]), ...Q.P([-10, 19]), ['rgba(206,218,232,0)', 'rgba(200,213,229,0.6)']), null);
      furFlow(ctx, [[-38, -20], [-28, -29], [-12, -24], [-8, -8], [-20, 0], [-36, -4]], 34, 2, 0.5, 'rgba(140,154,174,0.32)', 1961, 0.24);
      // むねの うすい 羽の れつ（みじかい すじを ちらすと ぬいめや ひっかききずに 見えた）
      scales(ctx, Q.poly([[-32, -1], [-20, 1], [-8, 5], [4, 12], [0, 17], [-14, 15], [-30, 10]]), 5.6, 1.35, lgrad(ctx, ...Q.P([-28, 6]), ...Q.P([-10, 8]), ['rgba(150,164,184,0.12)', 'rgba(150,164,184,0.4)']), 1962, { w: 0.36, jitter: 0.6 });
    });
    volume(ctx, body, { dark: 0.08, wide: 3.4, light: 0.02 });
    // くちばしの ねもとでは からだの ふちの かげを けす（かげの 内がわに 白い 帯が のこり、くちばしが べつの 部品に 見えた）
    within(ctx, body, () => disc(ctx, -36, -15, 11, rgrad(ctx, ...Q.P([-36, -15]), 11, ['#ffffff', '#ffffff', 'rgba(255,255,255,0)'])));
    rim(ctx, body, edge, 0.6, skip);
    billRoot('#ffffff', 'rgba(126,136,150,0.7)', 1977);
    ragged(ctx, [[14, 16.4], [18, 14.8], [21, 11.4], [22, 7.4]], 5, 0.36, 5, '#e6ebf1', 'rgba(112,126,146,0.7)', 1968, { soft: true, depth: 6, sharp: 0.1 });
    rump(ctx, back, [[12.5, 31], [9.5, 27], [7, 18]], lgrad(ctx, 9, 18, 18, 31, ['#cdd3da', '#dde3ea', '#f3f6f9']), edge, 0.5);
    ragged(ctx, [[0.4, 21.4], [3, 23.4], [5.6, 21.8]], 4, 0.95, 1.9, '#e6ecf3', 'rgba(112,126,146,0.8)', 1969, { soft: true, depth: 4 });
  } else {
    // 下地 = あおみの はいいろ
    shape(ctx, body, lgrad(ctx, ...Q.P([-18, -6]), ...Q.P([12, 18]), ['#a3adba', '#97a1af', '#8a94a3']), null);
    // おなか（さくらいろ）: 下の ふちは からだの りんかくに まかせ、上の さかいは むねの はいいろから なめらかに うつる。うしろは しっぽの 下の 白へ
    // （はっきりした 線で 分けると はらまきに 見える）
    const belly = [[-44, -6], [-10, -2], [18, 5], [28, 16], [10, 34], [-14, 34], [-44, 24]];
    fade(ctx, body, Q.poly(belly), [-9, 11.6], [-13, 19.8], 'rgba(228,164,166,0)', '#e4a4a6');
    fade(ctx, body, Q.poly([[-2, 10], [15, 8], [28, 13], [26, 28], [-2, 28]]), Q.P([9, 13.6]), Q.P([13.6, 17]), 'rgba(248,244,242,0)', '#f8f4f2');
    within(ctx, body, () => {
      furFlow(ctx, [[-26, 6], [-8, 5], [10, 9], [8, 14], [-10, 12], [-24, 14]], 60, 2.6, 0.9, 'rgba(236,180,180,0.35)', 1963, 0.4);
      furFlow(ctx, [[-30, -2], [-14, 0], [0, 6], [-10, 10], [-26, 8]], 50, 2.2, 0.9, 'rgba(90,100,116,0.26)', 1964, 0.26);
    });
    // あたまと のど（くろ）。うしろの ふちは 長さの ちがう くろい 羽の 先を はいいろの 上に 出す（線で くぎると かぶった ヘルメットに 見えた）
    const cap = '#17181c';
    patch(ctx, body, [[-46, -34], [-24, -33], [-15, -29], [-11, -21], [-10.6, -14], [-12.6, -8], [-18, -4], [-25, -2.2], [-31, -2.4], [-46, -3]], cap, 0);
    within(ctx, body, () => {
      const back = [[-15, -29], [-11.4, -21], [-11, -14], [-13, -8], [-18.4, -4.6], [-25, -2.8], [-32, -2.8], [-38, -4]];
      const turn = (k) => 0.35 + k * 1.1;
      ragged(ctx, back, 26, turn, 1.9, cap, null, 1965, { vary: 1.2, sharp: 0.3 });
      ragged(ctx, back, 34, turn, 2.6, 'rgba(23,24,28,0.45)', null, 1970, { vary: 1.3, sharp: 0.4 });
      // ほお（大きな 白。くちばしの ほうへ すこし とがり、うしろが ふくらむ。ふちは 白と くろの みじかい 羽で くずす）
      const cheek = [[-31.4, -11.4], [-28, -15], [-22.6, -18], [-16.6, -17.2], [-13.2, -13.2], [-13.6, -8.2], [-17.6, -5.4], [-23.4, -5.6], [-28.6, -8]];
      shape(ctx, cheek, '#fbfbfa', null);
      ragged(ctx, [[-27.6, -14.6], [-22.6, -17.2], [-17, -16.6], [-14, -13], [-14.2, -8.6], [-17.8, -6.2], [-23.2, -6.4], [-28, -8.6]], 22, (k) => -1.2 + k * 3.4, 1, '#fbfbfa', null, 1966, { vary: 1.4, sharp: 0.3 });
      furFlow(ctx, [[-28, -14], [-20, -17], [-15, -14], [-16, -7], [-24, -6.6]], 12, 2, 0.4, 'rgba(150,158,170,0.35)', 1972, 0.26);
      stroke(ctx, [[-33, -23.6], [-26, -26.4], [-19, -24.8]], 'rgba(130,144,180,0.16)', 2.4);
      stroke(ctx, [[-31, -24.6], [-26, -26.4], [-21, -25.6]], 'rgba(150,164,196,0.18)', 1);
      // こし（しっぽと 同じ くろ）
      shape(ctx, [[14, -8], [15, 0], [15.6, 6], [19, 12], [30, 14], [30, -8]], cap, null);
      ragged(ctx, [[14.4, 8], [14.6, 3], [13.4, -5]], 7, 3.4, 3, cap, null, 1973, { vary: 1.1 });
    });
    volume(ctx, body, { dark: 0.1, wide: 3.4, light: 0.1 });
    rim(ctx, body, edge, 0.5, skip);
    billRoot(cap, cap, 1977);
    rump(ctx, back, [[14, 31], [8, 28], [6, 18]], cap, lgrad(ctx, ...back[1], ...back[4], [edge, '#2a2d33', '#141518']), 0.45);
    ragged(ctx, [[12, 17], [16.4, 16], [19.4, 12.4]], 4, 0.4, 4.6, '#f4efee', 'rgba(120,116,124,0.6)', 1976, { soft: true, sharp: 0.1 }); // しっぽの 下の 白い 羽
    ragged(ctx, [[0.4, 21.4], [3, 23.4], [5.6, 21.8]], 4, 0.95, 1.9, '#dea2a4', 'rgba(80,66,74,0.8)', 1969, { soft: true, depth: 4 });
  }
  // つばさ（もようの ない なめらかな はいいろ。先は しっぽの つけねまで）
  softWing(ctx, body, [-13, 1.4], [27.4, 13.8], 16, white ? {
    prim: '#dfe6ee', primFringe: '#ffffff', sec: '#e6ecf2', secFringe: '#ffffff', tert: '#edf1f5', tertFringe: '#ffffff', great: '#f2f5f8', median: '#f8fafb',
    covertLine: 'rgba(112,126,146,0.5)', lesserLine: 'rgba(140,154,174,0.3)', edge: 'rgba(100,114,134,0.7)',
  } : {
    prim: '#4c525d', primFringe: 'rgba(150,158,172,0.45)',
    sec: '#7a8492', secFringe: 'rgba(170,180,194,0.4)',
    tert: '#8590a0', tertFringe: 'rgba(176,186,200,0.4)',
    great: '#8c96a6', median: '#949eac',
    covertLine: 'rgba(56,66,82,0.25)', lesserLine: 'rgba(60,70,86,0.18)', edge: 'rgba(48,56,70,0.5)',
  }, { clear: white ? 'rgba(249,251,252,0)' : 'rgba(140,150,166,0)', nPrim: 4, nSec: 4, primProj: 0.22, seed: 1967 });
  // 目と あかい わ
  // （白い ほうは わを すこし ほそく うすい 赤に。こい わだと 目を 見ひらいた かおに 見えた）
  birdEye(ctx, -29.6, -20, 2, { iris: white ? '#2c1612' : '#3c1a14', ring: white ? { color: '#e46472', w: 0.9, edge: 'rgba(170,70,84,0.6)' } : { color: '#e0384a', w: 1.15, edge: 'rgba(120,20,34,0.8)' } });
}
const javaSparrow = {
  group: 'waxbill', level: 2, similar: ['tit', 'sparrow', 'bullfinch'],
  box: [-54, -33, 28, 52],
  draw(ctx) { drawJava(ctx, false); },
};
const javaSparrowWhite = { box: javaSparrow.box, draw(ctx) { drawJava(ctx, true); } };

// ---------- カナリア（きいろの オス。ほそい えだで さえずる。真横・左むき） ----------
// 資料の 数字: 13〜14cm の ほそみの アトリ。くちばしの 先から しっぽの 先まで 108 で 描く（1cm ＝ 約 8）。
//   しっぽ（羽の 下の つけねから）38%、くちばしを 入れた あたまは しっぽを のぞいた からだの 4ぶんの 1 あまり、くちばしは あたま（くちばしを のぞく）の 40% あまり。
//   からだの じくは 47度、くちばしは 上へ 25〜30度。つばさの 先は しっぽの つけねに かぶさる
// 前の 絵は あたまが くびれずに からだへ つづき、おでこが くちばしの 上に はり出して きいろい インコに 見えた。
//   → おでこから くちばしの 上の ふちまで だんを つけずに つなぎ、うなじに くぼみを 1つ 入れて、あたまを 小さな まるに 見せる
// さえずり: 口を あけ、あごの すぐ 下の 羽を ふくらませる。ふくらみと むねの あいだに あさい くぼみを のこして、かげでも のどと わかる ように する
// 光: 左上から やわらかく。むねと ほおが いちばん 明るく、つばさの 下と おなかの 下は あたたかい かげ
//   （きいろに 黒や はいいろの かげを のせると 緑に にごって、メジロや マヒワに 見える。だいだいに よせすぎると べつの アトリに 見える）
const CANARY_HEAD = [-22, -30];
const CANARY_UP = 0.47; // あたまの じく（くちばしの むき）を 上へ むける 角度 = 27度
// あたまの ものさし: u = くちばしの むき、v = あたまの てっぺんの むき
const canaryHead = (u, v) => {
  const c = Math.cos(CANARY_UP);
  const s = Math.sin(CANARY_UP);
  return [CANARY_HEAD[0] - c * u + s * v, CANARY_HEAD[1] - s * u - c * v];
};
// からだの りんかく。あたま・くび・むね・もも・しっぽの つけねの 羽を 1本の 線で つづける
// （ももや しっぽの つけねを べつの 形で かさねると、つなぎめに だんと 色の さかいが 見えた）
const CANARY_LINE = [
  canaryHead(6.4, 0.9), canaryHead(6.2, 2.4), canaryHead(5, 3.9), canaryHead(2.6, 5.5), canaryHead(-0.5, 6.2), canaryHead(-3.6, 5.5), canaryHead(-5.7, 3.4),
  [-14.9, -27.6], [-13.9, -24.9], [-11.9, -22.2], [-8.8, -19.7], [-4.6, -16.4], [0.2, -11.8], [5, -6], [9.6, 0.2], [14, 6.8], [18.2, 12.6],
  [21.4, 17], [23.3, 20.2], [23.4, 23.2], [21.4, 25.8], [18.8, 25.8], [16, 24.6], [12, 22.4], [8, 20.8], [4.6, 19.9], [1.8, 20.2], [-0.8, 21.2], [-3, 21],
  [-5.4, 19.2], [-8, 16.8], [-11, 14.4], [-15, 11.3], [-19.6, 7.1], [-24.2, 2], [-27.2, -4],
  [-28.7, -9.6], [-29, -13.4], [-30.1, -16.6], [-31.4, -19.8], [-31.7, -23.2], [-30.6, -26.3],
  canaryHead(5.6, -4), canaryHead(4.6, -2.7), canaryHead(4.5, -1.2), canaryHead(5.8, 0),
];
// 点を こまかく する。ぬりと 切りぬきは 90点（切りぬきは 点が 多いほど 重い）、りんかくの 線だけ 240点（あらいと あたまが 角ばる）
const canaryOutline = (n) => resample([CANARY_LINE[CANARY_LINE.length - 1], ...CANARY_LINE, CANARY_LINE[0]], n).slice(1, -1);
const CANARY_BODY = canaryOutline(90);
const CANARY_RIM = canaryOutline(240);
// 羽の むき: のどは 下へ ひろがり、うしろへ いくほど からだの じくに そろう
const canaryFlow = (x, y) => {
  const k = Math.min(1, Math.max(0, (y + 26) / 26));
  const front = 1.95 - (x + 30) * 0.045;
  return front + (0.86 - (x + 20) * 0.003 - front) * k;
};

// 点が 多角形の 中に あるか。羽を 範囲の ふちで 切らずに まるごと 描く ため（切ると さかいめが まっすぐに 見え、切りぬきは 重い）
const inPoly = (pts, [x, y]) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
// 羽の 場所は いつも 同じ なので、はじめの 1回だけ 計算して おぼえる（数百本ぶんの「中に あるか」を 描く たびに 調べると 重い）
const canaryMemo = new Map();
const memo = (key, make) => {
  if (!canaryMemo.has(key)) canaryMemo.set(key, make());
  return canaryMemo.get(key);
};

// ほそい 羽の すじ: 形 pts の 中から 生え、からだの 外へ 出ない ものだけを 1つの パスで ひく。
// 小さな からだの 羽は 1まいずつの 形が ほとんど 見えない。まるい 弧を ならべると 魚の うろこに 見えたので、かさなる みじかい すじで やわらかさを 出す
function barbs(ctx, pts, count, len, dir, color, seed, width) {
  const list = memo(`b${seed}`, () => {
    const r = seeded(seed);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
    const [bw, bh] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
    const out = [];
    for (let i = 0; i < count; i++) {
      const p = [x0 + r() * bw, y0 + r() * bh];
      const a = dir(...p) + (r() - 0.5) * 0.4;
      const l = len * (0.5 + r());
      const b = a + (r() - 0.5) * 0.6;
      const m = [p[0] + Math.cos(a) * l * 0.5, p[1] + Math.sin(a) * l * 0.5];
      const q = [m[0] + Math.cos(b) * l * 0.5, m[1] + Math.sin(b) * l * 0.5];
      if (inPoly(pts, p) && inPoly(CANARY_BODY, p) && inPoly(CANARY_BODY, q)) out.push([p, m, q]);
    }
    return out;
  });
  ctx.beginPath();
  for (const [p, m, q] of list) {
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(m[0], m[1]);
    ctx.lineTo(q[0], q[1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// ふわふわの 羽の たば: 先が 3つに 分かれ、ねもとは すきとおって 下の 羽に とけこむ。うしろの たばから 前の たばへ かさねる。
// 大きさ・間・むきを 1つずつ かえ、ところどころ ぬく（れつに そろえると よこじまや かわらに 見えた）
function tufts(ctx, pts, step, dir, w, len, color, edge, seed, { gap = 0.2, ew = 0.17 } = {}) {
  const list = memo(`t${seed}`, () => {
    const r = seeded(seed);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const out = [];
    for (let y = Math.min(...ys); y < Math.max(...ys) + step; y += step * 0.86) {
      for (let x = Math.min(...xs) + r() * step; x < Math.max(...xs) + step; x += step * (0.75 + r() * 0.5)) {
        const o = [x + (r() - 0.5) * step * 0.5, y + (r() - 0.5) * step * 0.9];
        const z = 0.7 + r() * 0.6;
        const a = dir(...o) + (r() - 0.5) * 0.4;
        const lens = [r(), r(), r()];
        if (r() < gap || !inPoly(pts, o)) continue;
        const P = frame(o, [o[0] + Math.cos(a), o[1] + Math.sin(a)]).at;
        const h = w * z * 0.5;
        const tip = [[...P(-0.5 * len, -h), 1]];
        for (let e = 0; e < 3; e++) {
          const v = (e - 1) * 0.66 * h;
          const l = len * z * (e === 1 ? 1 : 0.66) * (0.78 + lens[e] * 0.44);
          tip.push(P(l * 0.42, v - h * 0.27), [...P(l, v + (lens[e] - 0.5) * h * 0.4), 1], P(l * 0.42, v + h * 0.27));
          if (e < 2) tip.push([...P(l * 0.12, v + h * 0.33), 1]);
        }
        tip.push([...P(-0.5 * len, h), 1]);
        const all = [...tip, P(-len * 1.4, h * 0.6), P(-len * 1.4, -h * 0.6)];
        if (all.every((p) => inPoly(CANARY_BODY, p))) out.push({ tip: tip.slice(1, -1), all, g0: P(-len * 1.3, 0), g1: P(len * 0.35, 0), s: o[0] * 0.68 + o[1] * 0.73 });
      }
    }
    return out.sort((a, b) => b.s - a.s);
  });
  const clear = `rgba(${[1, 3, 5].map((q) => parseInt(color.slice(q, q + 2), 16)).join(',')},0)`;
  for (const t of list) shape(ctx, t.all, lgrad(ctx, ...t.g0, ...t.g1, [clear, color]), null);
  if (!edge) return;
  ctx.beginPath();
  for (const t of list) trace(ctx, t.tip, false);
  ctx.strokeStyle = edge;
  ctx.lineWidth = ew;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// つばさ・しっぽの 大きな 羽 1まい: 面 → ふちの 線 → すこし 内がわに うすい 色の ふちどり。
// 共通の feather は ふちどりの たびに 切りぬき（clip）を 使うので、数十まい かさねると 重い。ここは 細めの 同じ 形の 線で すませる。
// ふちどりは 外がわ（dn ＝ 光の あたらない 下の ふち）と 先だけで、ねもとへ 消える（同じ 太さで ぐるりと かこむと 切り紙に 見えた）
function quillFeather(ctx, a, b, w, fill, line, pale, { tip = 0.45, base = 0.9, bend = 0, fw = 0.32, ew = 0.26, shaft = null, up = 3, soft = true } = {}) {
  const B = blade(a, b, w, { tip, base, bend });
  shape(ctx, B.pts, fill, null);
  const f = B.f;
  const clear = (c) => c.replace(/[\d.]+\)$/, '0)');
  const fade2 = (c) => (soft ? lgrad(ctx, ...f.at(f.L * 0.1, 0), ...f.at(f.L * 0.8, 0), [clear(c), c]) : c); // soft でない 羽は ねもとが かくれるので 1色で よい（軽い）
  stroke(ctx, [...B.up.slice(1), f.at(f.L, 0), ...B.dn], fade2(line), ew);
  const I = blade(a, f.at(f.L - fw * 0.9, 0), w - fw * 1.6, { tip, base, bend });
  stroke(ctx, [...I.up.slice(up), I.f.at(I.f.L, 0), ...I.dn.slice(0, 4)], fade2(pale), fw);
  if (shaft) stroke(ctx, [f.at(f.L * 0.3, bend * 0.8), f.at(f.L * 0.62, bend * 0.92), f.at(f.L * 0.93, bend * 0.2)], shaft, 0.22);
}

// アトリの あし: ももの 羽の 中 → うしろへ 出る かかと → 前へ ななめに おりる ふしょ を 1本の くだで。よこの すじは ふしょだけ
// （ももから まっすぐ おろすと、さしこんだ 棒に 見えた）
function finchLeg(ctx, spine, w, col, edge) {
  const S = snake(spine, [w, w, w * 1.22, w, w * 0.94], 26);
  shape(ctx, S.outline, col, edge, 0.28);
  for (let i = 14; i < 25; i += 2) stroke(ctx, [S.up[i], S.down[i]], 'rgba(96,52,42,0.32)', 0.22);
}

// えだに まきつく アトリの 足: 前へ 3本・うしろへ 1本。(x, y) = あしくび（えだの 上の ふち）、R = えだの 太さの 半分。
// ゆびは えだの 上で もりあがってから てまえの 面へ まわりこみ、つめは ゆびの 先から つづいて えだに くいこむ
// （ゆびと つめを べつべつに たらすと、えだの 下に くろい 棒が うかんで 見えた）
function gripFoot(ctx, x, y, s, R, col, edge) {
  const toe = (d, l, drop) => {
    const [tx, ty] = [x + d * l * s, y + R * drop];
    const S = snake([[x, y - 0.5], [x + d * l * s * 0.42, y - 0.75], [x + d * l * s * 0.82, y - 0.1], [tx, ty]], [s * 0.21, s * 0.18, s * 0.19, s * 0.15], 14);
    // つめ: ねもとは ゆびの 中、先は えだの 下へ まわる
    const q = s * 0.07;
    shape(ctx, [[tx - d * q, ty - q], [tx + d * q * 1.5, ty + q * 0.6], [tx + d * q * 1.9, ty + q * 3], [tx + d * q * 0.6, ty + q * 5.2, 1], [tx + d * q * 0.3, ty + q * 2.8], [tx - d * q, ty + q * 0.8]], '#8d6656', 'rgba(74,46,36,0.75)', 0.16);
    shape(ctx, S.outline, col, edge, 0.26);
    for (const i of [5, 8, 11]) stroke(ctx, [S.up[i], S.c[i]], 'rgba(96,52,42,0.4)', 0.2);
  };
  // ゆびの 下の かげ（えだに ふれて いる ところ）
  shape(ctx, [[x + s * 0.8, y + 0.1], [x, y + R * 0.7], [x - s * 1.2, y + R * 0.9], [x - s * 1.35, y + 0.2], [x, y - 0.1]], 'rgba(60,40,20,0.3)', null);
  toe(1, 0.78, 0.9);
  toe(-1, 0.58, 1.3);
  toe(-1, 1.26, 0.6);
  toe(-1, 0.93, 1.1);
}

const canary = {
  group: 'finch', level: 2, similar: ['greenfinch', 'whiteEye', 'narcissusFlycatcher', 'weaverBird'],
  box: [-36, -38, 42, 46],
  draw(ctx) {
    const H = canaryHead;
    const edge = '#a67a14';
    const leg = '#e9b3a0';
    const legFar = '#cf9a88';
    const legE = '#93604c';
    const body = CANARY_BODY;
    // えだは しっぽの むこうを とおす（しっぽの 手前で 切れると、からだが ういて 見えた）。太さは ふぞろい、ふしと すじで 木の かわに
    const TW = [[-34, 37.6], [-22, 35.8], [-10, 35.1], [4, 33.5], [17, 32.4], [29, 30.2], [39.6, 29.4]];
    const S = snake(TW, [2.3, 2.7, 2.3, 2.5, 2.2, 2.4, 1.7], 40);
    shape(ctx, S.outline, lgrad(ctx, 0, 32.4, 0.3, 35.2, ['#bda683', '#9c8462', '#7d6648']), 'rgba(84,64,40,0.8)', 0.32);
    const bark = (i, j, v, col, w) => stroke(ctx, [i, (i + j) >> 1, j].map((q, n) => { const t = v + (n === 1 ? 0.12 : 0); return [S.down[q][0] * (0.5 + t) + S.up[q][0] * (0.5 - t), S.down[q][1] * (0.5 + t) + S.up[q][1] * (0.5 - t)]; }), col, w);
    for (const [i, j, v] of [[2, 8, 0.15], [6, 11, -0.12], [9, 14, 0.26], [17, 22, 0.1], [20, 27, 0.28], [23, 27, -0.08], [33, 38, 0.18]]) bark(i, j, v, 'rgba(74,54,32,0.42)', 0.2);
    for (const [i, j] of [[1, 5], [7, 12], [21, 26], [34, 38]]) bark(i, j, -0.34, 'rgba(255,244,220,0.5)', 0.3);
    stroke(ctx, [S.up[7], [S.c[7][0] + 0.5, S.c[7][1]], S.down[7]], 'rgba(74,54,32,0.5)', 0.28);

    // むこうの あし → てまえの あし
    finchLeg(ctx, [[5, 16.5], [7.6, 21.8], [8.3, 23.6], [7.3, 25.4], [2.4, 32.2]], 1.25, legFar, legE);
    gripFoot(ctx, 2.3, 32.6, 5, 1.2, legFar, legE);
    ragged(ctx, [[3.4, 18.4], [6, 20.9], [7.6, 21.2], [9.8, 19.4]], 4, 1.2, 1.7, '#f0c948', 'rgba(158,108,6,0.5)', 2930, { soft: true, depth: 4.6, ew: 0.2, taper: 0.5, sharp: 0.32 });
    finchLeg(ctx, [[-4.2, 17], [-1.6, 22.4], [-0.9, 24.3], [-2, 26.2], [-8.4, 33.2]], 1.4, leg, legE);
    gripFoot(ctx, -8.6, 33.7, 5.5, 1.2, leg, legE);

    // しっぽ: ほそく 平行。外の 羽ほど すこし ながく、先に あさい くぼみ。中央の 羽が いちばん 上
    const T = frame([12, 13], [40, 43]);
    const tailE = 'rgba(146,98,8,0.8)';
    const tailF = 'rgba(255,250,206,0.95)';
    const tail = lgrad(ctx, ...T.at(12, 0), ...T.at(41, 0), ['#e2a61a', '#ecb422', '#f7cf42']);
    for (const [v0, v1, l] of [[2, 2.75, 41.2], [-2, -2.75, 41.4], [1.4, 1.95, 40.6], [-1.4, -1.95, 40.8], [0.6, 1.05, 39], [-0.5, -1, 39.2]]) {
      quillFeather(ctx, T.at(8, v0), T.at(l, v1), 2.7, tail, tailE, tailF, { soft: false, tip: 0.5, fw: 0.3, shaft: 'rgba(140,92,8,0.45)' });
    }

    // くちばし（みじかく ふかい 円すい。うすい つの色に ほんのり ピンク）。口の かど G を 中心に、上は 9度 上へ・下は 14度 下へ ひらく
    // （細く ながい 三角を 大きく ひらくと ピンセットや ムクドリの くちばしに 見えた）
    const turn = (a) => ([u, v, z]) => {
      const p = H(4.3 + u * Math.cos(a) - v * Math.sin(a), -1.1 + u * Math.sin(a) + v * Math.cos(a));
      return z ? [...p, 1] : p;
    };
    const up = turn(0.16);
    const lo = turn(-0.25);
    const G = H(4.3, -1.1);
    shape(ctx, [up([-0.6, 0.6, 1]), up([1.6, 0.5]), up([3.3, 0.4, 1]), lo([2.6, 0.4]), lo([3.4, -0.4, 1]), lo([-0.6, -0.4, 1])], lgrad(ctx, ...G, ...H(8.6, -1.2), ['#74342f', '#a85a50', '#d59384']), null);
    shape(ctx, [lo([0.8, 0, 1]), lo([2, 0.75]), lo([3.4, 0.62]), lo([4.3, 0.1, 1])], '#e0a096', 'rgba(130,60,54,0.5)', 0.16);
    beak(ctx, [[-1.4, 4.1, 1], [1.4, 3.72], [3.7, 2.78], [5.8, 1.35], [7.2, -0.25, 1], [4.6, 0], [2, 0.35], [0, 0, 1]].map(up),
      [[0, 0, 1], [2, 0.12], [4.4, -0.05], [6.4, 0, 1], [4.6, -1.45], [2.2, -2.45], [-1, -2.9, 1]].map(lo),
      lgrad(ctx, ...up([3.4, 3.2]), ...up([3, -0.2]), ['#e2b8a2', '#f8e0d0', '#e0ab96']), lgrad(ctx, ...lo([3, 0]), ...lo([2.6, -2.6]), ['#f2d0bd', '#d39c87']), '#a5725e', { ew: 0.26, nostril: [...up([3.3, 2.05]), 0.32, 0.2] });

    // からだの 地の 色: おなかがわ（レモンいろ）→ せなか（こがね色）
    shape(ctx, body, lgrad(ctx, -24, 3, 4, -15, ['#ffec70', '#ffe347', '#ffd52c', '#f4b81c']), null);
    within(ctx, body, () => {
      // おなかの 下〜しっぽの 下（白っぽい レモンいろ）
      shape(ctx, [[-22, 4], [-10, 2], [6, 10], [26, 22], [26, 32], [-10, 26]], lgrad(ctx, -6, 6, -10, 15, ['rgba(255,247,190,0)', 'rgba(255,247,190,0.75)']), null);
      // まるみ: 左上の 光から とおい ほど あたたかい かげ（つばさの 下・おなかの 下）
      ctx.fillStyle = rgrad(ctx, -25, -10, 50, ['rgba(255,255,200,0.5)', 'rgba(255,246,150,0.12)', 'rgba(220,150,0,0.12)', 'rgba(214,140,0,0.2)']);
      ctx.fillRect(-36, -40, 64, 70);
      // あたまの 上〜うなじ（こがね色）
      shape(ctx, [H(8, 1.4), H(5, 7), H(-2, 9), H(-8, 6), H(-9, -2), H(-4.4, 0.6), H(-1, 2.8), H(3, 2.8)], lgrad(ctx, ...H(0.6, 1.4), ...H(-0.6, 6), ['rgba(240,172,14,0)', 'rgba(238,168,12,0.7)']), null);
      // ふくらんだ のど: 左上が 明るく、下の ふちに かげ
      ctx.fillStyle = rgrad(ctx, -28.4, -24, 9.4, ['rgba(255,255,206,0.8)', 'rgba(255,246,150,0.3)', 'rgba(224,152,0,0.22)', 'rgba(224,152,0,0)']);
      ctx.fillRect(-38, -34, 20, 20);
      // おなかの 下の ふち（むこうへ まわりこむ ところ）
      for (const w of [5, 3, 1.4]) stroke(ctx, [[-28, -4], [-24.2, 2], [-19.6, 7.1], [-15, 11.3], [-10, 15.4]], 'rgba(214,146,4,0.13)', w);
      // ももの まるみ
      for (const w of [3.4, 2.2, 1]) stroke(ctx, [[2.8, 20.4], [4.2, 17.4], [5, 14.4]], 'rgba(206,140,0,0.05)', w);
    });
    // からだの 羽: おなか・わき → むね → のど → うなじ・せなか → あたま（前の 羽が うしろの 羽に かぶさる。上の ものほど 小さい）
    const belly = [[-29, -10], [-18, -12], [-11, -1], [0, 10.6], [14, 20], [24, 25], [23, 28], [8, 21], [-3, 22], [-14, 12], [-25, 1]];
    tufts(ctx, belly, 3.6, canaryFlow, 3.4, 2, '#fff098', 'rgba(204,146,0,0.17)', 2901, { gap: 0.36 });
    barbs(ctx, belly, 360, 2.2, canaryFlow, 'rgba(206,146,8,0.32)', 2911, 0.17);
    barbs(ctx, belly, 270, 2.2, canaryFlow, 'rgba(255,254,224,0.7)', 2912, 0.2);
    const throat = [[-33, -27], [-27.4, -28.4], [-21, -25], [-17, -19], [-20, -13], [-29.4, -11], [-33, -18]];
    tufts(ctx, throat, 2.6, canaryFlow, 2.4, 2, '#fff0a0', 'rgba(190,124,0,0.22)', 2902, { gap: 0.3 });
    barbs(ctx, throat, 190, 1.9, canaryFlow, 'rgba(196,128,0,0.42)', 2913, 0.17);
    barbs(ctx, throat, 130, 1.9, canaryFlow, 'rgba(255,253,218,0.85)', 2914, 0.2);
    const mantle = [[-18, -25], [-13, -26], [-6, -19], [3, -9], [11, 2], [20, 14], [15, 13], [4, 0], [-6, -8], [-16, -15]];
    const back = (x) => 0.78 + (x + 10) * 0.004;
    tufts(ctx, mantle, 3.1, back, 2.7, 2.5, '#fbcc3c', 'rgba(180,114,0,0.17)', 2903, { gap: 0.2 });
    barbs(ctx, mantle, 230, 1.9, back, 'rgba(176,112,0,0.36)', 2915, 0.17);
    barbs(ctx, mantle, 150, 1.9, back, 'rgba(255,240,150,0.6)', 2916, 0.18);
    // あたま: ごく みじかい すじ だけ（顔の 羽は とても 小さく、大きな 羽を 描くと うろこに 見える）。くちばしから うしろへ ながれる
    const away = (x, y) => Math.atan2(y - G[1], x - G[0]) + 0.1;
    const skull = [H(6, 2.4), H(4, 5), H(0, 6.4), H(-5.6, 4.4), H(-7.4, 0), H(-6, -5), H(1, -6), H(4.4, -3.4), H(3.8, -1), H(4.6, 0.6)];
    barbs(ctx, skull, 170, 1.15, away, 'rgba(180,110,0,0.32)', 2904, 0.15);
    barbs(ctx, skull, 130, 1.15, away, 'rgba(255,248,186,0.6)', 2905, 0.16);
    within(ctx, body, () => {
      // ほおの 羽の うしろの ふち と、目の 前の くぼみ（目が 顔の 中に おさまって 見える）
      ctx.fillStyle = rgrad(ctx, ...H(0.6, -0.8), 6.6, ['rgba(206,128,0,0)', 'rgba(206,128,0,0)', 'rgba(206,128,0,0.22)', 'rgba(206,128,0,0)']);
      ctx.fillRect(-31, -38, 17, 16);
      shape(ctx, [H(6.2, 1.6), H(3.4, 2), H(1.2, 2.4), H(0, 0.6), H(1.8, -0.6), H(4.2, -0.4)], rgrad(ctx, ...H(2.8, 0.7), 2.9, ['rgba(150,92,10,0.38)', 'rgba(170,104,6,0.24)', 'rgba(180,110,0,0)']), null);
    });

    // りんかく: 日の あたる 前がわ（のど・むね・おなか）は ほそく うすく、せなかは すこし こく。ももと しっぽの つけねは 羽の 先に まかせて ひかない
    // （ぜんぶ 同じ こい 線で かこむと 切り紙に、前の ふちを ぎざぎざに すると やぶれた 紙に 見えた）
    const front = (x, y) => x < -8 && y > (x + 22) * 0.9 - 28;
    const none = (x, y) => (x < -26.3 && y > -36.6 && y < -29) || x > 20.4 || (x > -8.6 && y > 13 + x * 0.32);
    rim(ctx, CANARY_RIM, edge, 0.34, (x, y) => none(x, y) || front(x, y));
    rim(ctx, CANARY_RIM, 'rgba(188,142,30,0.9)', 0.26, (x, y) => none(x, y) || !front(x, y));
    const tuftLine = (line, n, dir, len, col, seed, o = {}) => ragged(ctx, line, n, dir, len, col, 'rgba(172,124,18,0.7)', seed, { soft: true, depth: 3, ew: 0.2, sharp: 0.3, vary: 1, ...o });
    // さえずりで さかだった のどの 羽: 先だけが りんかくから すこし うく。ふちに そって 長く ねかせる（よこへ 立てると ブラシの 毛に 見えた）
    tuftLine([[-29.5, -28.4], [-30.8, -25.6], [-31.5, -22.6], [-31.2, -19.6], [-30.1, -16.4], [-29.1, -13.4]], 9, (k) => 2 - k * 0.46, 1.9, '#fff0a0', 2931, { sharp: 0.36, taper: 0.5, ew: 0.18 });
    tuftLine([[-26.8, -3.2], [-24.4, 1.6], [-20.6, 6], [-16.4, 10]], 5, (k) => 1.12 - k * 0.22, 1.5, '#ffeb8c', 2932, { sharp: 0.4, taper: 0.7, ew: 0.18 });
    // もも: おなかの 羽が ばらばらに かかとの 上へ かぶさる
    tuftLine([[-9.8, 15], [-7.6, 17.2], [-5.2, 19.4], [-3, 21], [-0.8, 21.1], [1.6, 20.2]], 8, (k) => 1.2 - k * 0.1, 1.9, '#ffe57a', 2933, { depth: 3.6, taper: 0.5 });
    const thigh = [[-10, 13], [2, 11], [4, 19], [-0.6, 21.4], [-4, 20.6]];
    barbs(ctx, thigh, 70, 2.2, () => 1.2, 'rgba(206,146,8,0.36)', 2937, 0.17);
    barbs(ctx, thigh, 50, 2.2, () => 1.2, 'rgba(255,254,224,0.75)', 2938, 0.2);
    // しっぽの つけねの 羽（下がわは 長い 下しっぽおおい羽。だんを つけずに しっぽへ うつる）
    tuftLine([[1.6, 20.2], [4.6, 19.8], [8, 20.6], [12, 22.2], [16, 24.4]], 6, 0.72, 1.5, '#ffeb92', 2934, { taper: 0.5 });
    ragged(ctx, [[23.6, 20], [24.4, 23], [22.6, 25.6], [19.4, 26.6], [16, 24.6]], 5, (k) => 0.86 - k * 0.1, 4.6, '#f0bd30', 'rgba(158,106,6,0.5)', 2935, { soft: true, depth: 6, ew: 0.22, sharp: 0.12, vary: 0.7 });
    ragged(ctx, [[20.6, 27], [18, 26], [15, 24]], 3, 0.8, 4.4, '#fdea96', 'rgba(172,124,18,0.5)', 2936, { soft: true, depth: 5, ew: 0.2, sharp: 0.12, vary: 0.7 });
    stroke(ctx, [[18.2, 12.6], [21.5, 17], T.at(13, -3.55), T.at(17, -3.62)], edge, 0.32);

    drawCanaryWing(ctx, body);

    // くちばしの ねもとに かぶさる ごく みじかい 羽
    ragged(ctx, [H(5.7, 3), H(6, 1.9), H(5.7, 0.6), H(4.6, -0.5)], 6, (k) => 3.35 - k * 0.1, 0.9, '#f7ca36', null, 2908, { soft: true, depth: 2, sharp: 0.36, vary: 1.2 });
    ragged(ctx, [H(4.2, -2), H(4.9, -3), H(5.6, -4)], 4, 2.7, 0.8, '#ffe778', null, 2909, { soft: true, depth: 2, sharp: 0.4 });
    // 口の かどは 目の 下へ すこし つづく
    stroke(ctx, [H(4.7, -0.9), H(4, -1), H(3.3, -0.85)], 'rgba(158,92,46,0.5)', 0.26);
    // 目: まぶたの ふちを ほんの すこし 明るく（はっきりした わに すると メジロに 見える）
    const E = H(1.7, 0.9);
    disc(ctx, E[0], E[1], 1.5, 'rgba(150,92,10,0.35)');
    stroke(ctx, [[E[0] - 1.35, E[1] + 0.4], [E[0] - 0.5, E[1] + 1.36], [E[0] + 0.7, E[1] + 1.26], [E[0] + 1.4, E[1] + 0.3]], 'rgba(255,246,196,0.8)', 0.26);
    birdEye(ctx, ...E, 1.2, { iris: '#1c120c' });
  },
};

// カナリアの たたんだ つばさ。からだと おなじ 光で、下がわ（外がわ）ほど うすい レモンいろ。
// ほんものの かさなり じゅん（外の 羽が 下、からだに 近い 羽が 上）: 初列 → 次列 → 三列 → 大おおい羽 → 中おおい羽 → 小おおい羽 → かたばね
function drawCanaryWing(ctx, body) {
  const f = frame([-17.5, -11], [22.5, 23.4]);
  const A = f.at; // u = 先への きょり、v = マイナスが せなかがわ
  const r = seeded(2920);
  const line = 'rgba(146,94,4,0.75)';
  const pale = 'rgba(255,249,196,0.82)';
  // つばさの 下の かげ（おなかに おちる。羽の ふちから はなれるほど うすい）
  within(ctx, body, () => {
    for (const [d, a] of [[5, 0.09], [3.8, 0.12], [2.6, 0.14], [1.4, 0.18]]) shape(ctx, [A(4, 0), A(24, -2), A(50, -4), A(54, -0.4), A(46, d * 0.5), A(34, 1.4 + d * 0.8), A(22, 2.4 + d), A(12, 2.2 + d * 0.9), A(6, 1)], `rgba(228,142,0,${a})`, null);
  });
  const one = (u0, v0, u1, v1, w, fill, o = {}) => quillFeather(ctx, A(u0, v0), A(u1, v1), w, fill, line, o.pale ?? pale, o);
  // 初列かざきり: 1つの たばに かさなり、先が だんだんに 1点へ あつまる（ひろげると すじの ならんだ 板に 見えた）
  const prim = lgrad(ctx, ...A(26, 0), ...A(53, -1), ['#dfa014', '#e8ae1e', '#f2c034']);
  for (const [u, v, v0] of [[52.6, -0.7, 1.6], [50.8, -1.35, 0.7], [48.4, -2, -0.2], [45.8, -2.65, -1.1], [43, -3.3, -2]]) one(27, v0 - 0.35, u, v, 2.5, prim, { soft: false, tip: 0.28, fw: 0.28, shaft: 'rgba(140,88,4,0.3)' });
  // 次列かざきり（ふちだけが ほそい すじに ならぶ）
  const sec = lgrad(ctx, ...A(16, 0), ...A(38, 0), ['#e2a618', '#eeb728', '#f8ce46']);
  for (let i = 0; i < 5; i++) one(13, 1.9 - i * 1.13, 38.4 - i * 1.1 + (r() - 0.5) * 0.7, 0.5 - i * 1.05, 2.7, sec, { tip: 0.5, fw: 0.28 });
  // 三列かざきり（上がわの 大きな 3まい。まんなかが すこし こく、ふちは うすい）
  const tert = lgrad(ctx, ...A(14, -5), ...A(36, -6), ['#e6a818', '#eab022', '#f5c83c']);
  for (const [v0, u, v, w] of [[-3.9, 36.4, -5, 4.2], [-5.8, 31.6, -6.7, 4.5], [-7.8, 26.4, -8.5, 4.5]]) one(11, v0, u, v, w, tert, { tip: 0.62, fw: 0.34, ew: 0.3, up: 2, bend: -0.3, shaft: 'rgba(146,92,4,0.5)' });
  // おおい羽の れつ。れつの 先の 下に かげを おとして だんを 見せる。大きさと 長さを 1まいずつ かえる（そろえると 屋根の かわらに 見えた）
  const row = (n, u0, u1, v0, v1, slant, w, stops, arc) => {
    const fill = lgrad(ctx, ...A(u0, -4), ...A(u1, -4), stops);
    const list = [];
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1); // 0 = 下（外がわ）
      list.push([u0 + slant * k, u1 + slant * k + Math.sin(k * PI) * arc + (r() - 0.5) * 1.5, v0 + (v1 - v0) * k + (r() - 0.5) * 0.5, w * (0.86 + r() * 0.34)]);
    }
    for (const q of [2.2, 1.1]) stroke(ctx, list.map(([, u, v]) => A(u + 0.4, v)), 'rgba(166,98,0,0.15)', q);
    for (const [i, [a, b, v, h]] of list.entries()) one(a, v * 0.92, b, v, h, fill, { tip: 0.78, fw: 0.26, ew: 0.22, base: 0.6, up: 4, soft: n === 7 || i === 0, pale: 'rgba(255,249,192,0.75)' });
  };
  row(8, 6, 17, 2.1, -9.6, 2.4, 2.6, ['rgba(224,160,20,0)', '#eab020', '#f8cd44'], 0.8);
  row(7, 2.6, 10.8, 1.6, -9.6, 2, 2.7, ['rgba(238,176,30,0)', '#f2bc2a', '#fad04a'], 0.7);
  // 小おおい羽: 前は むねの 羽の 色へ なじませる
  const bend = [A(-1.6, -1), A(0.6, 1.8), A(5, 1.6), A(7.6, -3), A(8.6, -8), A(7, -12), A(1, -10), A(-2.4, -5)];
  const along = () => f.ang + 0.08;
  shape(ctx, [A(-1.6, -1), A(0.6, 1.6), A(4.6, 1.4), A(6.6, -3), A(7.4, -8), A(1, -9), A(-2.4, -5)], lgrad(ctx, ...A(-1.6, -4), ...A(3.4, -4.4), ['rgba(250,204,60,0)', '#f8c83a']), null);
  tufts(ctx, bend, 2.6, along, 2.7, 1.8, '#fcd650', 'rgba(170,106,0,0.28)', 2921, { gap: 0.06 });
  barbs(ctx, bend, 60, 1.5, along, 'rgba(255,248,190,0.7)', 2923, 0.18);
  // むね・わきの 羽を つばさの かどと 前の 下の ふちに かぶせる（つばさが からだに うもれて 生えて いる ように）
  ragged(ctx, [A(-1, -6), A(-0.2, -1.8), A(3, 1.6), A(8.6, 2.9), A(15, 3), A(20, 2.8)], 13, (k) => f.ang + 0.35 - k * 0.6, 2.6, '#ffe05a', 'rgba(190,124,0,0.34)', 2922, { ew: 0.2, soft: true, depth: 3.6, sharp: 0.2, vary: 1.1, taper: 0.4 });
  // かたばね: せなかから つばさの 上の ふちに かぶさる 大きめの 羽の たば
  const scap = [A(-2, -11), A(3, -7.6), A(10, -7.8), A(18, -9.4), A(26, -10.8), A(24, -13.4), A(10, -15), A(0, -15)];
  tufts(ctx, scap, 3.3, along, 4, 3, '#f6c232', 'rgba(164,102,0,0.32)', 2924, { gap: 0.1, ew: 0.18 });
  barbs(ctx, scap, 130, 2.2, along, 'rgba(255,240,160,0.75)', 2925, 0.2);
}

export const SPECIES = {
  cockatiel,
  cockatoo,
  kakapo,
  javaSparrow,
  canary,
};

// 見分けポイントの 印の 場所（marks の じゅんに 1つずつ、描いた ところの 上）
export const MARK_POINTS = {
  cockatiel: [[-12.6, -25.6], [-14.4, -46.4], [-10.4, -8], [3, 1.4]],
  cockatoo: [[-17, -62], [-12, 4], [-35.6, -34.6], [-4.6, 32.4]],
  kakapo: [[0, -6, 1], [-33, -6], [-49.4, -11], [-4.8, 34.6]],
  javaSparrow: [[-42, -14.6], [-20, -14, 1], [-28.7, -23.5, 1], [0, 0]],
  canary: [[-13, 0], [-29, -34.5], [-28.2, -20.5], [36.8, 39.2]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
cockatoo.alt = { ...cockatooFolded, marks: [[1, -12, 4], [2, -35.6, -34.6], [3, -4.6, 32.4]] };
javaSparrow.alt = { ...javaSparrowWhite, marks: [[0, -42, -14.6], [2, -28.7, -23.5, 1]] };
