// catalog/bird19.js — とりの ずかん画 19（v0.48.0 で 足した 世界の 人気の 鳥 5種）。
// オカメインコ・オウム（キバタン）・カカポ・ブンチョウ・カナリア。オウムと ブンチョウは 2まいめの 絵も ある。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。registry.js が bird.js〜 を 1つに まとめる。
// 作り方は OKを もらった 近い 種類を もとに して、体の 比率と すがたを 決めなおした（色だけ かえない）:
//   オカメインコ ← セキセイインコ（bird10.js）、オウム ← オカメインコ・ルリコンゴウインコ（bird10.js）、
//   カカポ ← キーウィ（bird6.js。地面を あるく）・フクロウの かおの 羽、ブンチョウ ← ウソ・カワラヒワ（bird16.js）、
//   カナリア ← カワラヒワ（とまり方）・コマドリ（あたまを 上げて さえずる）
// かげ（りんかく）だけでも 見分けられる ように した ところ:
//   オカメインコ＝ほそい かんむり羽が ぴんと 立ち ながい しっぽ、オウム＝あたまの 上に 羽の おうぎと 大きな かぎの くちばし、
//   カカポ＝地面を あるく とても ふかく おもい からだに 大きな まるい あたまと たれた しっぽ、ブンチョウ＝かおと 同じ ふかさの 大きな くちばし、
//   カナリア＝口を すこし あけ、あごの すぐ 下から むねまで ゆるく ふくらむ・先の くぼんだ しっぽ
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
  box: [-36, -61, 46, 67],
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
      [[-16, -33], [-15, -39.4], [-12.4, -44.6], [-7.6, -48.4]],
      [[-17, -33.4], [-16.4, -41.4], [-13.6, -48.4], [-8, -53.8]],
      [[-18, -33.6], [-17.8, -43], [-15, -51.4], [-8.8, -58.2]],
      [[-19.2, -33.4], [-19.4, -43], [-17, -52], [-11.6, -59.6]],
      [[-20.6, -32.8], [-21.2, -41.4], [-19.4, -49.6], [-15.2, -56.6]],
      [[-22, -31.8], [-22.8, -38.8], [-21.8, -45], [-18.8, -50.6]],
    ];
    for (const sp of crest) {
      const tip = sp[3];
      plume(ctx, sp, [2.8, 3, 2.1, 0.4], lgrad(ctx, -18, -36, tip[0], tip[1], ['#fae648', '#f2d640', '#c4b266']), 'rgba(134,112,28,0.65)', { shaft: 'rgba(150,124,30,0.4)', ew: 0.3 });
    }
    // くちばし（とても 小さい かぎ形。はいいろ）
    beak(ctx, [[-22, -32.4], [-25.4, -32.2], [-27.8, -30], [-28, -27.4], [-27, -25.2, 1], [-25.6, -27.2], [-22, -27.6]],
      [[-22, -27.6], [-25.4, -27.4], [-26, -25.8], [-24.4, -24.4], [-22, -24.6]], '#7a7c84', '#66686e', '#33343a', { ew: 0.3, shine: [[-23.6, -31.4], [-26.4, -30]] });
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
    for (const [x, deg, len, bend] of fan) {
      const y = -40 + Math.abs(x + 17) * 0.3;
      const at = (t, d) => { const a = ((deg + d) * PI) / 180; return [x + Math.sin(a) * len * t, y - Math.cos(a) * len * t]; };
      const sp = [at(-0.1, 0), at(0.34, 5), at(0.7, 3), at(0.92, -bend * 0.35), at(1.03, -bend)];
      // ねもとは 白から はじまり きいろへ かわる（あたまの 羽が そのまま のびて いる ように 見せる）
      plume(ctx, sp, [3.4, 6, 6.6, 4, 0.2], lgrad(ctx, ...sp[0], ...sp[4], ['#fffdf0', '#fdf0a0', '#fbe23a', '#f8da2a', '#f3cb18']), 'rgba(150,114,14,0.7)', { shaft: 'rgba(170,126,10,0.35)', ew: 0.36 });
    }
  }
  // くちばし（ふかい かぎ形。くろ）。長さは あたまの 3ぶんの 1 くらいに とどめ、先は 下（すこし うしろ）へ むける。下の くちばしは ほおの 羽に ほとんど うもれる
  // （前へ 大きく つき出すと コンゴウインコや オオハシに 見えた）
  beak(ctx,
    [[-25, -41.2], [-30.6, -41.2], [-35.2, -39], [-38.2, -34.6], [-38.4, -29.4], [-36, -24.2, 1], [-34.8, -28.2], [-32.4, -30.6], [-25, -31.4]],
    [[-25, -31.4], [-32.2, -30.8], [-33.8, -28.8], [-33, -26.4], [-30.6, -25], [-25, -25]],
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
  // りんかく: くちばし・かんむり羽・しっぽの つけねでは ひかない。かわりに 白い みじかい 羽を かぶせる
  const cut = (x, y) => (x < -26.6 && y > -42.4 && y < -24.4) || (open && y < -38 && x > -21 && x < -4) || (x > 9 && y > 18);
  rim(ctx, body, edge, 0.6, cut);
  const soft = 'rgba(112,126,146,0.75)';
  // しっぽの つけねに かぶさる 羽（下と 上）
  ragged(ctx, [[8.6, 26.4], [13, 28.6], [18, 27], [23, 22.6]], 5, 0.98, 8, '#e3e9f0', soft, 1916, { ew: 0.45, soft: true, depth: 9, sharp: 0.1 });
  // くちばしの ねもとに かぶさる 羽
  // （大きな ぎざぎざに 線を つけると 歯に 見えたので、とても みじかい 羽を たくさん、線は うすく。まんなか〜下は ほおの 羽が 前へ ふくらむ）
  ragged(ctx, [[-26, -43], [-28.8, -40.4], [-29.6, -36], [-30.6, -31.4], [-30.8, -27.6], [-28.4, -23.4]], 34, (k) => 3.7 - k * 1.1, 0.5, '#ffffff', null, 1917, { vary: 1.2, depth: 3.4, sharp: 0.42 });
  if (open) {
    // おでこ〜あたまの 上の 白い 羽: かんむり羽の むきに そって ながく のび、線は うすく。きいろの 羽の あいだへ とけこませる
    // （同じ 長さの ぎざぎざに こい 線を つけると、かぶった かつらの ふちに 見えた）
    ragged(ctx, [[-21, -45], [-17, -45.6], [-11, -44], [-5.4, -39.6]], 8, (k) => -1.9 + k * 1.3, 5.6, '#ffffff', null, 1918, { vary: 1.3, sharp: 0.14 });
    ragged(ctx, [[-19, -42.4], [-14, -42.6], [-8, -39.4]], 5, (k) => -1.7 + k * 1.1, 4, '#ffffff', 'rgba(150,160,170,0.25)', 1919, { ew: 0.26, vary: 1.2, sharp: 0.18 });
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
    for (const sp of fold) plume(ctx, sp, [0.6, 2.6, 3.4, 2.5, 0.2], lgrad(ctx, ...sp[0], ...sp[4], ['rgba(255,255,255,0)', '#fffbe6', '#fbe766', '#f8da2a', '#f0c614']), lgrad(ctx, ...sp[0], ...sp[4], ['rgba(150,120,20,0)', 'rgba(150,130,60,0.3)', 'rgba(140,104,10,0.65)', 'rgba(140,104,10,0.85)']), { shaft: 'rgba(170,126,10,0.25)', ew: 0.4 });
    ragged(ctx, [[-20.6, -45.4], [-19, -42.6], [-16.4, -39.4]], 5, (k) => -0.05 + k * 0.4, 6.5, '#ffffff', 'rgba(140,152,168,0.25)', 1918, { ew: 0.28, vary: 1.1, depth: 2, sharp: 0.16 });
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
    stroke(ctx, [[tx - d * s * 0.04, ty - s * 0.04], [tx + d * s * 0.16, ty], [tx + d * s * 0.26, ty + s * 0.12]], 'rgba(50,46,44,0.95)', w * 0.42);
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
// コケもようの 羽。羽ごとに みどりの こさを かえ、先の ふちは うすい 線、中に こい ちゃいろの よこの まだら（1〜2本）と きいろの 点。
// 色ごとに 1つの パスに まとめて ぬる（羽 1まいずつ 何回も ぬると 重い）。
// （ふちの 線が こいと 葉っぱや アーティチョークに、まだらを そろえると しまもように 見えた）
function mossFeathers(ctx, pts, step, dir, seed, { tone = [], line = 'rgba(40,46,16,0.32)', dark = 'rgba(38,32,18,0.78)', fleck = 'rgba(220,212,104,0.8)' } = {}) {
  const r = seeded(seed);
  const at = typeof dir === 'function' ? dir : () => dir;
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  // 形の 外の 羽は はじめから 作らない（切りとって 見えなく なる 羽を 描く 時間が いちばん 重かった）
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const list = [];
  let row = 0;
  for (let y = y0; y < y1 + step; y += step * 0.72) {
    const off = (row++ % 2) * step * 0.48;
    for (let x = x0 - step + off; x < x1 + step; x += step * 0.98) {
      const c = [x + (r() - 0.5) * step * 0.45, y + (r() - 0.5) * step * 0.45];
      const a = at(...c) + (r() - 0.5) * 0.3;
      if (inside(...c)) list.push({ u: (u, v) => [c[0] + Math.cos(a) * u - Math.sin(a) * v, c[1] + Math.sin(a) * u + Math.cos(a) * v], t: Math.floor(r() * (tone.length + 1)) });
    }
  }
  const h = step * 0.52;
  const l = step * 0.72;
  // 羽の 先の まるみ（ベジェ 1本。羽の 数が 多いので 点を へらす）
  const arc = ({ u }) => ctx.bezierCurveTo(...u(l * 1.12, -h), ...u(l * 1.12, h), ...u(l * 0.25, h));
  // まんなかが 形の 中に ある 羽だけを まるごと 描く。形では 切りとらない（さかいが 羽の 形に なって なじみ、切りとりを 重ねると 重い）
  tone.forEach((color, i) => {
    ctx.beginPath();
    for (const q of list) {
      if (q.t !== i) continue;
      ctx.moveTo(...q.u(-l * 0.6, h * 0.8));
      ctx.lineTo(...q.u(-l * 0.6, -h * 0.8));
      ctx.lineTo(...q.u(l * 0.25, -h));
      arc(q);
    }
    ctx.fillStyle = color;
    ctx.fill();
  });
  ctx.lineCap = 'butt'; // 細い 線の はしは まるく しない（見た目は 同じで、まるくすると 重い）
  ctx.beginPath();
  for (const q of list) {
    if (r() < 0.45) continue; // ふちは とびとびに（ぜんぶ ひくと うろこに 見え、重くも なる）
    ctx.moveTo(...q.u(l * 0.25, -h));
    arc(q);
  }
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.4;
  ctx.stroke();
  // まだら: 羽を よこぎる ふぞろいな なみ線（太いのと 細いの）。羽の 中に おさめる（しみを だ円で ぬると たねや 葉に 見えた）
  ctx.strokeStyle = dark;
  ctx.lineCap = 'round';
  for (const [w, p] of [[step * 0.2, 0.62], [step * 0.1, 0.8]]) {
    ctx.beginPath();
    for (const { u } of list) {
      if (r() > p) continue;
      const m = l * (0.05 + r() * 0.6);
      const v0 = -h * (0.2 + r() * 0.6);
      const v1 = h * (0.1 + r() * 0.7);
      const z = () => (r() - 0.5) * step * 0.12;
      ctx.moveTo(...u(m + z(), v0));
      ctx.bezierCurveTo(...u(m + z() * 3, v0 + (v1 - v0) * 0.35), ...u(m + z() * 3, v0 + (v1 - v0) * 0.7), ...u(m + z(), v1));
    }
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.beginPath();
  for (const { u } of list) {
    if (r() > 0.62) continue;
    const v = (r() - 0.5) * h * 0.7;
    const m = l * (0.62 + r() * 0.2);
    const w = step * (0.07 + r() * 0.05);
    ctx.moveTo(...u(m - w * 1.6, v));
    ctx.bezierCurveTo(...u(m, v - w * 1.6), ...u(m + w * 2, v - w * 0.6), ...u(m + w * 1.2, v + w * 0.4));
    ctx.lineTo(...u(m - w * 0.6, v + w * 0.9));
  }
  ctx.fillStyle = fleck;
  ctx.fill();
}
// かざきり羽・しっぽの 帯: ほそく なみうつ 線。とちゅうで 切れる ものも あり、羽ごとに 場所を ずらす（帯が となりの 羽と つながると いちまつの ぬのに 見えた）
// （羽の はばの 中に おさめて 切りとりを 使わない。切りとりは 重い）
function wavyBars(ctx, { f }, w, r, t0, color) {
  ctx.beginPath();
  for (let t = t0 + r() * 0.12; t < 0.83; t += 0.09 + r() * 0.07) {
    const half = r();
    const v0 = half < 0.3 ? -w * 0.05 : -w * 0.38;
    const v1 = half > 0.7 ? w * 0.1 : w * 0.38;
    const j = () => (t + (r() - 0.5) * 0.035) * f.L;
    trace(ctx, [f.at(j(), v0), f.at(j(), (v0 * 2 + v1) / 3), f.at(j(), (v0 + v1 * 2) / 3), f.at(j(), v1)], false);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.95;
  ctx.lineCap = 'round';
  ctx.stroke();
}
const kakapo = {
  group: 'kakapo', level: 2, similar: ['owl', 'kiwi', 'whiteBelliedPigeon'],
  box: [-56, -28, 62, 45],
  draw(ctx) {
    const edge = '#2e3416';
    const legF = '#94989c';
    const legD = '#7c8084';
    const legE = '#3c4044';
    const body = blob(KAKAPO_BODY, { k: 6, step: 1.6 });
    const green = lgrad(ctx, -10, -18, 6, 26, ['#76903a', '#7c9440', '#a2a854']);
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
      const flow = (x, y) => 0.45 + Math.max(0, y - 6) * 0.025;
      // むね・おなか: きいろっぽい みどりに やわらかい ちゃいろの まだら
      mossFeathers(ctx, [[-38, 0], [-24, 5], [-6, 8], [12, 14], [34, 20], [28, 28], [2, 36], [-20, 28], [-38, 16]], 6.8, flow, 1927, { tone: ['rgba(150,158,76,0.6)', 'rgba(176,178,92,0.45)'], line: 'rgba(80,84,30,0.38)', dark: 'rgba(92,72,32,0.55)', fleck: 'rgba(232,226,140,0.6)' });
      // せなか・あたま（つばさの 下に かくれる ところは 描かない。見えない 羽の ぶん 重く なる）
      mossFeathers(ctx, [[-40, -29], [-22, -29], [-10, -22], [14, -16], [36, 4], [36, 22], [27, 16], [15, 1], [-6, -9], [-12, 9], [-22, 7], [-28, 6], [-27, -8]], 6.4, flow, 1938, { tone: ['#829c44', '#61792e'] });
    });
    // かおの まるい 羽（ふるい わらの いろ〜きみどり）。目と くちばしの ねもとの 2つから まわりへ ほそい 毛の ような 羽が ひろがる
    const face = ell(-34.6, -9, 14.2, 14, 26, -0.1);
    const straw = rgrad(ctx, -40, -10, 18, ['#dccd98', '#cabe78', '#a2a656']);
    patch(ctx, body, face, straw, 0.8);
    const E = [-34.8, -13.4]; // 目
    within(ctx, body, () => {
      const r = seeded(1941);
      // 1つの 色の 毛を まとめて ひく。sets = [中心, 本数, はじまり, 長さ（最小・ばらつき）, むき（はじまり・はば）] の 列
      const rays = (color, w, sets) => {
        ctx.beginPath();
        for (const [c, n, m0, l0, l1, a0, a1] of sets) {
          for (let k = 0; k < n; k++) {
            const a = a0 + ((k + r() * 0.8) / n) * a1;
            const m = m0 + r() * 3.4;
            const l = m + l0 + r() * l1;
            const e = a + (r() - 0.5) * 0.2;
            ctx.moveTo(c[0] + Math.cos(a) * m, c[1] + Math.sin(a) * m);
            ctx.lineTo(c[0] + Math.cos(e) * l, c[1] + Math.sin(e) * l);
          }
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.stroke();
      };
      // 目の まわりの すこし こい わ
      shape(ctx, ell(...E, 5.4, 5, 20), rgrad(ctx, ...E, 5.4, ['rgba(92,78,38,0.7)', 'rgba(104,90,44,0.45)', 'rgba(120,108,56,0)']), null);
      const root = [-42.6, -6]; // くちばしの ねもと
      rays('rgba(92,78,38,0.5)', 0.3, [[E, 48, 2.8, 2, 4.6, 0, PI * 2], [root, 26, 3, 3, 8, 0.1, 1.5]]);
      rays('rgba(250,242,200,0.6)', 0.32, [[E, 36, 3.4, 2, 4.6, 0, PI * 2], [root, 20, 3, 3, 8, 0.1, 1.5]]);
      // かおの ふち: こい みじかい 羽を とぎれとぎれに（ひと筆の 線で かこむと おめんに 見える）
      for (const [n, color, w] of [[26, 'rgba(52,48,22,0.5)', 1], [20, 'rgba(90,78,36,0.5)', 0.7]]) {
        ctx.beginPath();
        for (let k = 0; k < n; k++) {
          if (r() < 0.22) continue;
          const a = -1.9 + (k / (n - 1)) * 3.7 + (r() - 0.5) * 0.2;
          const m = r() * 2.4 - 0.6;
          const x = -34.6 + Math.cos(a) * (13.6 + m);
          const y = -9 + Math.sin(a) * (13.4 + m);
          const l = 0.8 + r() * 1.8;
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.stroke();
      }
    });
    volume(ctx, body, { dark: 0.13, wide: 5, light: 0.08 });
    // りんかく: くちばしの ねもとと しっぽの つけねでは ひかない
    rim(ctx, body, edge, 0.55, (x, y) => (x < -41 && y > -19.4 && y < 2.4) || (x > 27 && y > 10 && y < 22));
    // くちばしに かぶさる わら色の 毛の ような 羽（上の くちばしの ねもと → 下の くちばし → あご）
    ragged(ctx, [[-41.2, -19.6], [-44, -15.6], [-45, -10], [-44.4, -4], [-41.6, 1]], 17, (k) => 3.8 - k * 1.3, 4.4, '#cfc182', 'rgba(110,96,48,0.4)', 1943, { ew: 0.28, vary: 1, depth: 2, sharp: 0.34, taper: 0.75 });
    ragged(ctx, [[-39, -18.6], [-41, -12], [-41, -5], [-38.4, 0.6]], 14, (k) => 3.6 - k * 1.1, 4.4, '#d6c98e', 'rgba(120,106,56,0.3)', 1944, { ew: 0.26, vary: 1.1, depth: 1.6, sharp: 0.34, taper: 0.4 });
    // 毛の すじを くちばしの 上の 羽にも つづける（ここだけ 平らだと はりつけた 紙に 見えた）
    const muzzle = [[-39, -18], [-43, -15], [-45.6, -9], [-44, -3], [-39, -0.4]];
    furFlow(ctx, muzzle, 46, 3.4, (x, y) => PI - (y + 9) * 0.06, 'rgba(92,78,38,0.42)', 1945, 0.28);
    furFlow(ctx, muzzle, 46, 3.4, (x, y) => PI - (y + 9) * 0.06, 'rgba(250,242,200,0.55)', 1946, 0.3);
    // ももの 羽の さき（かかとの 上で ぎざぎざに おわる）
    ragged(ctx, [[-9.4, 27], [-7, 31], [-2, 32], [2, 28]], 8, (k) => 1.9 - k * 0.6, 1.7, '#939c4c', 'rgba(46,52,22,0.8)', 1922, { ew: 0.5, soft: true, depth: 6 });
    // しっぽの つけねに かぶさる 羽
    ragged(ctx, [[24, 22.6], [29, 21.6], [33, 17.6], [34.6, 12.6]], 6, 0.5, 6, '#74863a', 'rgba(34,38,14,0.6)', 1924, { ew: 0.4, soft: true, depth: 7, sharp: 0.1 });
    // つばさ（みじかく まるい。先は しっぽの つけねまで）: からだと 同じ コケもよう。かざきり羽に くろっぽい 帯
    const f = frame([-16, -3], [27.4, 18.6]);
    const A = (u, v) => f.at(u * f.L, v * 20);
    const wr = seeded(1962);
    for (let i = 0; i < 6; i++) {
      const k = i / 5;
      const B = feather(ctx, A(0.3, 0.02 - 0.5 * k), A(1.0 - 0.09 * k, 0.02 - 0.56 * k), 5.4, i % 2 ? '#7a8a3a' : '#6c7e34', 'rgba(34,38,14,0.5)', { tip: 0.8, base: 0.9 });
      wavyBars(ctx, B, 5.4, wr, 0.42 + (i % 2) * 0.06, 'rgba(42,38,18,0.75)');
    }
    mossFeathers(ctx, [A(-0.04, -0.3), A(0.04, -0.76), A(0.3, -0.92), A(0.56, -0.8), A(0.62, -0.4), A(0.52, 0.0), A(0.28, 0.14), A(0.06, 0.1)], 6.6, f.ang + 0.1, 1951, { tone: ['#6f8c36', '#8aa44c', '#668430'] });
    stroke(ctx, [A(0.14, 0.12), A(0.36, 0.16), A(0.62, 0.11), A(0.94, 0.1)], 'rgba(34,38,14,0.35)', 0.5);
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
  // りんかくを ひかない ところ: しっぽの つけねと くちばしの ねもと（みじかい 羽を かぶせる）
  const skip = (x, y) => (x > tx - 3 && y > ty) || (x < bill[0] + 7 && Math.abs(y - bill[1]) < 8.8);
  const billRoot = (color, line, seed) => {
    // 口の かど（合わせめの おく）だけ 羽が うしろへ ひっこみ、上と 下は なだらかに 前へ 出る。ふちは とても みじかい 羽で やわらかく
    // （大きな ぎざぎざに 線を つけると、紙の えりに さしこんだ 円すいに 見えた）
    const root = [[-35, -24.2], [-37, -20.6], [-37, -17], [-35.6, -13.4], [-36.6, -10], [-34.6, -6.4]];
    ragged(ctx, root, 40, (k) => 3.6 - k * 0.9, 0.7, color, line, seed, { ew: 0.2, vary: 1.3, depth: 1.8, sharp: 0.42 });
  };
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
    billRoot('#ffffff', null, 1977);
    ragged(ctx, [[14, 16.4], [18, 14.8], [21, 11.4], [22, 7.4]], 5, 0.36, 5, '#e6ebf1', 'rgba(112,126,146,0.7)', 1968, { soft: true, depth: 6, sharp: 0.1 });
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
    billRoot(cap, null, 1977);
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
// もと: カワラヒワ（bird16.js）の アトリの からだと、コマドリ（bird16.js）の さえずる すがた。資料の 数字: 12.5〜15cm の ほそみの アトリ。あたまは 小さく まるい
// （からだの 4ぶんの 1）。くちばしは みじかい 円すいで あたまの 3ぶんの 1、カワラヒワより ほそい。しっぽは 全長の 5ぶんの 2、ほそく 先の まんなかが くぼむ。
// すがた: からだを 55度 くらいに 立て、あたまを すこし 上げ、口を すこしだけ あけ、のどを まるく ふくらませる。
// のどの ふくらみは りんかくに 出す（かげで さえずりと わかる ように、あごの 下と むねの あいだに あさい くぼみを のこす）。
// 色: あたまから しっぽまで きいろ。1色で ぬると おもちゃや ヒヨコに 見えるので、せなかと あたまは こがね色、おなかは うすい きいろ、羽の ふちは 白っぽい きいろ
// じくの むきは 55度（下へ (0.57, 0.82)）。あたま・うなじの くぼみ・むね・こしの 4つが かげで 分かれる ように、あたまは 小さく まるく、むねは あたまより ふかく する
// （あたまと からだを 同じ 太さに すると バナナや とうもろこしに 見えた）
// のどの ふくらみは あごの すぐ 下から はじまり、むねの まんなかまで 1本の ゆるい 弧で つづける。うなじも くびれさせない
// （あごの 下と うなじの 両方が くびれると ボウリングの ピンに、のどだけ まるいと たべものが つまった こぶに 見えた）
const CANARY_BODY = [
  { e: [-13, -27, 10, 9.6] },
  { c: [-10.6, -21, 9, -5.4, -8, 11.8] },
  { c: [-15.6, -20.4, 7.6, -15.8, -13, 10.4] },
  { c: [-15.8, -13, 10.4, -8.6, -3, 12.6] },
  { e: [-6, -3.6, 17, 13, 0.96] },
  { c: [-3, -3, 11.6, 11.6, 17.6, 3.6] },
  { c: [2, 9, 8, 10, 19, 4] },
  { c: [-1, 8, 6.4, -1.4, 17, 2.6], k: 3 }, // てまえの ももの 羽
];
const canary = {
  group: 'finch', level: 2, similar: ['greenfinch', 'whiteEye', 'narcissusFlycatcher'],
  box: [-30, -38, 36, 52],
  draw(ctx) {
    const edge = '#8a6a10';
    const leg = '#e4ac9a';
    const legE = '#8c5a48';
    const line = 'rgba(150,108,6,0.6)';
    const body = blob(CANARY_BODY, { k: 4.4, step: 0.7 });
    const fill = lgrad(ctx, -2, -16, -10, 14, ['#fbc926', '#fddc42', '#fff0a0']);
    twig(ctx, [[-28, 31], [-12, 28.4], [4, 27.2], [24, 23.6]], 1.7);
    bareLeg(ctx, [4.6, 17], [6, 20.6], [2.8, 26], 1.5, '#cc9484', legE, { rings: 5 });
    perchFoot(ctx, 2.8, 26, 4.6, '#cc9484', legE, { back: false });
    farThigh(ctx, [3, 11, 4.4, 4.4, 18, 1.9], '#eccf62', edge, 0.4);
    bareLeg(ctx, [-1.6, 17], [-0.2, 21], [-4.4, 26.6], 1.6, leg, legE, { rings: 5 });
    perchFoot(ctx, -4.4, 26.6, 5, leg, legE);
    // しっぽ（ほそい。外の 羽を すこし ながく して、先に あさい V字の くぼみ。ひらきすぎると はさみや ツバメの 尾に 見えた）
    [[0.03, 0.93], [-0.03, 0.94], [0.06, 1], [-0.06, 1.02]].forEach(([d, k]) => {
      const an = 1.0 + d;
      const l = 38 * k;
      feather(ctx, [10.6, 16], [10.6 + Math.cos(an) * l, 16 + Math.sin(an) * l], 5, '#eeb91a', 'rgba(130,96,8,0.75)', { tip: 0.35, base: 0.9, fringe: 'rgba(255,248,190,0.95)' });
    });
    // くちばし（みじかい 円すい。うすい つの色）。上へ 20度 くらい むけ、下だけ ひらく。ねもとは ひくめに つけて、上に まるい おでこを のこす
    // 上と 下は 顔の 羽の すぐ 外の 口の かど（R）で つながり、あいだに 口の 中が 見える（つなぎめを 羽に かくすと 2つに われた くちばしに 見えた）
    const R = [-23, -24];
    const U = frame(R, [R[0] - Math.cos(0.38) * 10, R[1] - Math.sin(0.38) * 10]);
    const D = frame(R, [R[0] - Math.cos(0.05) * 10, R[1] - Math.sin(0.05) * 10]);
    const c = (p) => [...p, 1];
    // 口の 中: おくは くらい ちゃいろがかった ピンク、手前へ うすく（まっ赤に ぬると きずに 見える）。下に 小さな した
    shape(ctx, [c(U.at(-1, 0.6)), c(U.at(6.4, 0.5)), D.at(5.4, 0.9), c(D.at(5.8, -0.5)), c(D.at(-1, -0.6))], lgrad(ctx, ...R, R[0] - 6, R[1] - 0.6, ['#7a3e34', '#a86054', '#cc9080']), null);
    shape(ctx, [c(D.at(0.6, 0)), D.at(3, 0.75), D.at(5, 0.5), c(D.at(5.4, -0.2))], '#d99a90', 'rgba(130,70,60,0.5)', 0.2);
    beak(ctx, [c(U.at(-5, 5)), U.at(0, 4.7), U.at(4.4, 3.2), c(U.at(9, -0.1)), U.at(5, 0.1), U.at(2, 0), c(U.at(0, 0)), c([R[0] + 5, R[1]])],
      [c([R[0] + 5, R[1]]), c(D.at(0, 0)), D.at(2.4, -0.1), D.at(5, 0), c(D.at(8, 0.2)), D.at(4.8, -2), D.at(0.6, -3.2), c(D.at(-5, -3.6))],
      lgrad(ctx, ...U.at(3, 5), ...U.at(3, 0), ['#dcb692', '#f2d8bc']), '#e8c6a8', '#8a6248', { nostril: [...U.at(2, 3), 0.45, 0.3] });
    shape(ctx, body, fill, null);
    // あたまの 上〜せなか（こがね色）
    fade(ctx, body, [[-26, -38], [0, -38], [14, -6], [22, 22], [10, 24], [-2, -4], [-10, -18], [-22, -30]], [-5, -10], [4, -16], 'rgba(243,178,22,0)', 'rgba(243,178,22,0.9)');
    within(ctx, body, () => {
      furFlow(ctx, [[-22, -32], [-10, -38], [-2, -28], [-4, -18], [-14, -22]], 60, 1.8, 0.9, 'rgba(190,120,0,0.32)', 1971, 0.26);
      furFlow(ctx, [[-16, -4], [-6, 0], [4, 12], [6, 20], [-4, 16], [-14, 6]], 70, 2.4, 1.15, 'rgba(210,150,10,0.32)', 1974, 0.26);
      // ふくらんだ のどの 羽（ひろがって さかだつ）
      const puff = [[-25, -17], [-17, -20], [-8, -14], [-10, -4], [-18, -2], [-26, -9]];
      const out = (x, y) => Math.atan2(y + 20, x + 12) * 0.6 + 0.75;
      furFlow(ctx, puff, 50, 2.8, out, 'rgba(206,140,0,0.4)', 1972, 0.3);
      furFlow(ctx, puff, 36, 2.6, out, 'rgba(255,252,210,0.75)', 1973, 0.36);
    });
    volume(ctx, body, { dark: 0.1, wide: 3, light: 0.1 });
    // りんかく: くちばしの ねもとと しっぽの つけねでは ひかない
    rim(ctx, body, edge, 0.5, (x, y) => (x < -19.6 && y > -29.6 && y < -20) || (y > 19 && x > 8.6) || (x > 14.6 && y > 13));
    // ふくらんだ のど: りんかくは まるく なめらかな まま、中に 羽の たばの はしを うすい 弧で かさねる（ふちを ぎざぎざに すると ひげや やぶれた 羽に 見えた）
    within(ctx, body, () => {
      for (const [x, y, w] of [[-21.4, -16.4, 5], [-17.4, -13.6, 6], [-21.6, -11.6, 6], [-16.6, -8.6, 6], [-20.4, -6.6, 5]]) {
        stroke(ctx, [[x - w * 0.5, y - 0.6], [x - w * 0.2, y + 1], [x + w * 0.2, y + 0.9], [x + w * 0.5, y - 0.9]], 'rgba(196,134,4,0.45)', 0.34);
      }
    });
    // くちばしの ねもとに かぶさる みじかい 羽
    ragged(ctx, [[-20.4, -30], [-22, -27], [-22.4, -23.8], [-21.2, -20]], 14, (k) => 3.7 - k * 0.9, 0.9, '#f3c22c', 'rgba(150,110,10,0.14)', 1977, { ew: 0.22, vary: 1.2, sharp: 0.4, soft: true, depth: 2.6 });
    ragged(ctx, [[-3.6, 17], [-1.4, 19.2], [1, 17.6]], 4, 1.6, 1.7, '#fdea90', line, 1978, { soft: true, depth: 4 });
    // しっぽの つけねに かぶさる 羽
    ragged(ctx, [[8, 21], [11.6, 22.4], [14.4, 20.4], [15.4, 16]], 5, 1.0, 4.6, '#f9d044', 'rgba(150,110,10,0.6)', 1979, { soft: true, sharp: 0.1 });
    softWing(ctx, body, [-10, -7.4], [19.6, 28.6], 14.4, {
      prim: '#e6ac14', primFringe: 'rgba(255,248,196,0.95)',
      sec: '#ecb41a', secFringe: 'rgba(255,248,196,0.95)',
      tert: '#f0ba20', tertFringe: 'rgba(255,250,204,0.95)',
      great: '#f2be24', median: '#f5c42c', covertLine: 'rgba(255,250,206,0.5)',
      lesserLine: 'rgba(170,112,0,0.4)', edge: 'rgba(130,92,4,0.6)',
    }, { clear: 'rgba(242,190,36,0)', nPrim: 4, nSec: 4, primProj: 0.26, seed: 1975 });
    birdEye(ctx, -15.2, -28, 1.75, { iris: '#1e140c', rim: 'rgba(10,8,6,0.85)' });
  },
};

export const SPECIES = {
  cockatiel,
  cockatoo,
  kakapo,
  javaSparrow,
  canary,
};

// 見分けポイントの 印の 場所（marks の じゅんに 1つずつ、描いた ところの 上）
export const MARK_POINTS = {
  cockatiel: [[-12.6, -25.6], [-13.8, -49], [-10.4, -8], [3, 1.4]],
  cockatoo: [[-17, -62], [-12, 4], [-35.6, -34.6], [-4.6, 32.4]],
  kakapo: [[0, -6], [-33, -6], [-49.4, -11], [-4.8, 34.6]],
  javaSparrow: [[-42, -14.6], [-20, -14], [-29, -22], [0, 0]],
  canary: [[-4, 4], [-25, -27], [-18, -11], [30, 46]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
cockatoo.alt = { ...cockatooFolded, marks: [[1, -12, 4], [2, -35.6, -34.6], [3, -4.6, 32.4]] };
javaSparrow.alt = { ...javaSparrowWhite, marks: [[0, -42, -14.6], [2, -29, -22]] };
