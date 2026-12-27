// catalog/fresh19.js — たんすいの ずかん画（v0.54.1 で 足した 日本の カエル 3種: トノサマガエル・カジカガエル・ウシガエル）
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は draw.js。
// 開発者の 指示で 外した ヌートリアと けんびきょうの いきものの かわり（2026-12-27）。
// 3種とも ほかの ずかん（どうぶつ・はちゅうるい りょうせいるい）にも いるが、同じ すわり方の 絵を ならべず、水べの くらしが 分かる すがたに した。
// まず かげ（シルエット）で 分かれる ように した（モリアオガエル＝えだに すわる よこ向き）:
//   トノサマガエル＝まっすぐ 上から 見た すがた（せなかの すじと まだらが いちばん よく 見える むき）／
//   カジカガエル＝ながれの 石の 上で、のどを まるく ふくらませて なく オス／
//   ウシガエル＝水めんに あたまを 出して うかび、ながい うしろあしで みずを ける すがた
// 写真の サイトは 開けないので、文の 資料（体長・もよう・あしの 説明）と、OKを もらって いる herp5.js・herp9.js の カエルの 組み方に よった。写真とは くらべて いない。

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, sprinkle, snake,
} from '../draw.js';

// ---------- 部品（herp9.js から うつした もの。あちらでは その ファイルだけの 部品で、よびこむと はちゅうるいの 絵を ぜんぶ 読む ことに なる） ----------

// 芯に そった 帯
const bandOf = (spine, widths, n = 28) => snake(spine, widths, n).outline;
// ふちの ある 太い 線（herp4.js の tube と 同じ）
function tube(ctx, pts, w, fill, edge, ew = 0.35) {
  stroke(ctx, pts, edge, w + ew * 2);
  stroke(ctx, pts, fill, w);
}
// ゆび（herp5.js の digits と 同じ。blunt = さきが ほそく なって まるく おわる）
function digits(ctx, base, tips, { w = 1.2, fill, edge, pad = 0, padFill = fill, bend = 0.12, blunt = false, taper = 0.53, bases = null }) {
  if (blunt) {
    const F = tips.map((t, i) => {
      const b = bases ? bases[i] : base;
      const dx = t[0] - b[0];
      const dy = t[1] - b[1];
      return bandOf([b, [b[0] + dx * 0.5 - dy * bend, b[1] + dy * 0.5 + dx * bend * 0.4], t], [w, w * (0.5 + taper * 0.49), w * taper], 14);
    });
    for (const f of F) shape(ctx, f, edge, edge, 0.6);
    for (const f of F) shape(ctx, f, fill, null);
    return;
  }
  for (const t of tips) {
    const dx = t[0] - base[0];
    const dy = t[1] - base[1];
    const mid = [base[0] + dx * 0.5 - dy * bend, base[1] + dy * 0.5 + dx * bend * 0.4];
    tube(ctx, [base, mid, t], w, fill, edge, 0.3);
  }
  for (const t of tips) {
    if (pad) disc(ctx, t[0], t[1], pad, padFill, edge, 0.35);
    else disc(ctx, t[0], t[1], w * 0.62, fill, edge, 0.3);
  }
}
// きゅうばんの ある 手・足（herp5.js の padFoot と 同じ。せつめいは herp5.js）。きゅうばんは ゆびの 先に つく（玉を じめんに ならべない）
function padFoot(ctx, palm, toes, { w = 1.5, fill, edge, padFill = fill, palmFill = fill, ew = 0.32, sole = 0.45, web = 0, webFill = null, shine = 'rgba(255,255,255,0.35)', crease = 'rgba(0,0,0,0.22)' }) {
  const [px, py, pr] = palm;
  let ax = 0;
  let ay = 0;
  for (const [tx, ty] of toes) {
    const L = Math.hypot(tx - px, ty - py);
    ax += (tx - px) / L;
    ay += (ty - py) / L;
  }
  const aL = Math.hypot(ax, ay);
  ax /= aL;
  ay /= aL;
  let qx = -ay;
  let qy = ax;
  const f0 = toes[0];
  const fl = toes[toes.length - 1];
  if ((fl[0] - f0[0]) * qx + (fl[1] - f0[1]) * qy < 0) {
    qx = -qx;
    qy = -qy;
  }
  const mid = (toes.length - 1) / 2;
  const T = toes.map(([tx, ty, r, bend = 0.1], i) => {
    const b = [px + ax * pr * 0.45 + qx * (i - mid) * sole, py + ay * pr * 0.45 + qy * (i - mid) * sole];
    const dx = tx - b[0];
    const dy = ty - b[1];
    const L = Math.hypot(dx, dy);
    const ux = dx / L;
    const uy = dy / L;
    const s = ux > 0 ? -1 : 1;
    const nx = -uy * s;
    const ny = ux * s;
    const k = [b[0] + dx * 0.52 + nx * bend * L, b[1] + dy * 0.52 + ny * bend * L];
    const len = Math.hypot(k[0] - b[0], k[1] - b[1]) + Math.hypot(tx - k[0], ty - k[1]);
    const N = 14;
    const ws = [];
    for (let j = 0; j < N; j++) {
      const d = (j / (N - 1)) * len;
      const toTip = len - d;
      const base = w * (1 - 0.15 * Math.min(1, d / Math.max(0.1, len - r * 1.7)));
      const t = Math.max(0, Math.min(1, (r * 1.7 - toTip) / (r * 1.1)));
      ws.push(base + (r * 1.5 - base) * t * t * (3 - 2 * t));
    }
    const band = bandOf([b, k, [tx, ty]], ws, 24);
    const kx = (tx - b[0]) / L;
    const ky = (ty - b[1]) / L;
    const cr = [[k[0] - ky * w * 0.42, k[1] + kx * w * 0.42], [k[0] + ky * w * 0.42, k[1] - kx * w * 0.42]];
    return { b, k, band, cr, tx, ty, r, ang: Math.atan2(dy, dx) };
  });
  if (web > 0) {
    const pts = [[px, py]];
    T.forEach((f, i) => {
      pts.push([f.b[0] + (f.k[0] - f.b[0]) * web * 1.6, f.b[1] + (f.k[1] - f.b[1]) * web * 1.6]);
      const n = T[i + 1];
      if (!n) return;
      const a = [f.b[0] + (f.k[0] - f.b[0]) * web, f.b[1] + (f.k[1] - f.b[1]) * web];
      const c = [n.b[0] + (n.k[0] - n.b[0]) * web, n.b[1] + (n.k[1] - n.b[1]) * web];
      pts.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]);
    });
    shape(ctx, pts, webFill ?? fill, edge, 0.3);
  }
  const pad = (f, grow, color) => {
    ctx.beginPath();
    ctx.ellipse(f.tx, f.ty, f.r + grow, f.r * 0.88 + grow, f.ang, 0, PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  for (const f of T) shape(ctx, f.band, edge, edge, ew * 2);
  for (const f of T) pad(f, ew, edge);
  for (const f of T) shape(ctx, f.band, fill, null);
  disc(ctx, px, py, pr, palmFill);
  for (const f of T) pad(f, 0, padFill);
  for (const f of T) stroke(ctx, f.cr, crease, 0.28);
  for (const f of T) disc(ctx, f.tx - f.r * 0.25, f.ty - f.r * 0.32, f.r * 0.34, shine);
}
// ふぞろいな まだらの 形（herp5.js の patch と 同じ）
function patch(cx, cy, rx, ry, rot, rnd, n = 9, amp = 0.3) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + rnd() * 0.3;
    const k = 1 + (rnd() - 0.5) * 2 * amp;
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}
// あしの しま（herp5.js の crossBands と 同じ）
function crossBands(ctx, clip, segs, color, seed) {
  const rnd = seeded(seed);
  within(ctx, clip, () => {
    for (const [a, b, ts, w, ra, rb] of segs) {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const ang = Math.atan2(dy, dx) + PI / 2;
      for (const t of ts) {
        const x = a[0] + dx * t;
        const y = a[1] + dy * t;
        const tw = w * (0.75 + rnd() * 0.5);
        shape(ctx, patch(x, y, (ra + (rb - ra) * t) * (1 + rnd() * 0.15), tw * (0.42 + rnd() * 0.22), ang + (rnd() - 0.5) * 0.35, rnd, 12, 0.12), color, null);
      }
    }
  });
}
// みずかきの ある 足（ヤマアカガエルの 足と 同じ 作り）: ゆびは ながく 先が とがって おわり、みずかきは ゆびの なかほどまで（ゆびの あいだで くぼむ）
function webbedToes(ctx, foot, toes, { reach = 0.62, notch = 0.4, w = 1.1, fill, edge, webFill, webEdge, taper = 0.26 }) {
  const web = [foot];
  toes.forEach((t, i) => {
    web.push([foot[0] + (t[0] - foot[0]) * reach, foot[1] + (t[1] - foot[1]) * reach]);
    const n = toes[i + 1];
    if (n) web.push([foot[0] + ((t[0] + n[0]) / 2 - foot[0]) * notch, foot[1] + ((t[1] + n[1]) / 2 - foot[1]) * notch]);
  });
  shape(ctx, web, webFill, webEdge, 0.35);
  digits(ctx, foot, toes, { w, fill, edge, bend: 0.03, blunt: true, taper });
}
// ふぞろいな まだら（herp4.js の blotches と 同じ）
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

// ---------- カエルの 石（カジカガエル・イシカワガエルが のる。上の 面は あかるく、よこの 面は くらく、ぬれた つや） ----------
// top = 上の 面の ふち（左→右）、bottom = 石の 下の ふち（右→左）。moss = こけの まだらの 数（0 なら なし）
// round = まるい 川の 石（上の 面と よこの 面の かどを 作らず、まるみに そって 光と かげを ぼかす）
function frogStone(ctx, top, bottom, seed, { tone = ['#b4b0a6', '#9a968c', '#77736a', '#5c5850'], moss = 0, wet = true, cracks = [], round = false } = {}) {
  const pts = [...top, ...bottom];
  const [x0, y0, x1, y1] = bbox(pts);
  shape(ctx, pts, vgrad(ctx, y0, y1, tone), 'rgba(50,46,40,0.75)', 0.5);
  within(ctx, pts, () => {
    if (round) {
      // まるい 石の かげ（右下へ こく）と 上の まるみの 光（左上）
      shape(ctx, pts, rgrad(ctx, x0 + (x1 - x0) * 0.38, y0 + 2, (x1 - x0) * 0.62, ['rgba(255,255,250,0.22)', 'rgba(255,255,250,0)'], x0 + (x1 - x0) * 0.38, y0 + 2), null);
      shape(ctx, pts, lgrad(ctx, x0, y0, x1 * 0.4 + x0 * 0.6, y1, ['rgba(30,28,24,0)', 'rgba(30,28,24,0)', 'rgba(30,28,24,0.22)']), null);
      stroke(ctx, top.map(([x, y]) => [x, y + 0.9]), 'rgba(255,255,250,0.3)', 1.2);
    } else {
      // 上の 面と よこの 面の さかい（上の ふちから すこし 下に、かどの 光）
      stroke(ctx, top.map(([x, y]) => [x, y + 3.2]), 'rgba(40,36,30,0.18)', 2.4);
      stroke(ctx, top.map(([x, y]) => [x, y + 0.9]), 'rgba(255,255,250,0.35)', 1.2);
    }
    // 石の はだ（こまかい つぶと うすい まだら）
    blotches(ctx, pts, 10, [2, 6], [1, 2.6], 'rgba(60,56,48,0.14)', seed);
    sprinkle(ctx, pts, Math.round((x1 - x0) * 0.8), 0.45, 'rgba(240,238,228,0.35)', seed + 1);
    sprinkle(ctx, pts, Math.round((x1 - x0) * 0.6), 0.4, 'rgba(40,36,30,0.3)', seed + 2);
    // われめ（よこの 面の こい すじと、そのとなりの 光。石の 面が かどで おれて 見える ように。まるい おもちに しない）
    for (const c of cracks) {
      stroke(ctx, c, 'rgba(30,28,24,0.45)', 0.8);
      stroke(ctx, c.map(([x, y]) => [x + 1, y]), 'rgba(255,255,250,0.16)', 1.2);
    }
    if (moss > 0) {
      // こけ（上の 面と よこの 面の 上の ほうに、ふちの ぼやけた みどりの まだら）
      const r = seeded(seed + 3);
      for (let i = 0; i < moss; i++) {
        const k = Math.floor(r() * (top.length - 1));
        const t = r();
        const x = top[k][0] + (top[k + 1][0] - top[k][0]) * t;
        const y = top[k][1] + (top[k + 1][1] - top[k][1]) * t + 1 + r() * 5;
        const rx = 3 + r() * 5;
        shape(ctx, patch(x, y, rx, rx * (0.35 + r() * 0.25), (r() - 0.5) * 0.4, r, 11, 0.25), r() < 0.5 ? 'rgba(96,134,52,0.75)' : 'rgba(120,150,60,0.7)', null);
        sprinkle(ctx, ell(x, y, rx, rx * 0.4, 12), 10, 0.45, 'rgba(170,200,90,0.6)', seed + 10 + i);
      }
    }
    if (wet) {
      // ぬれた つや（上の 面に よこに ながい うすい 光）
      shape(ctx, [[x0, y0], [x1, y0], [x1, y0 + 8], [x0, y0 + 8]], lgrad(ctx, x0, y0, x0, y0 + 8, ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0)']), null);
    }
  });
}

// ふちの ぼけた 光・かげ
function haze(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  disc(ctx, 0, 0, rx, rgrad(ctx, 0, 0, rx, [1, 0.72, 0.26, 0].map((v) => `rgba(${rgb},${(a * v).toFixed(3)})`)));
  ctx.restore();
}

// ---------- トノサマガエル（まっすぐ 上から・あたまは 左上） ----------
// 資料: 5.5〜9cm。せなかの まんなかに あかるい すじ（背中線）、せなかの くろい まだらは となりと つながる。せなかの 左右に もりあがった すじ（背側線）。
// はなさきは とがりぎみ。うしろあしは ながく、ゆびの あいだに ひろい みずかき。オスは きみどり〜きんちゃいろ、メスは 白っぽい（絵は オス）。
// どうぶつの ずかんの よこ向きの 絵では せなかの すじと つながった まだらが 見えにくいので、上から 見た むきに した。
// からだの 座標: よこ x（右が ＋）・はなさきから うしろへ y（体の 長さ 100）。TONO で 36度 かたむけて うつす
const TONO = (() => {
  const [c, s] = [Math.cos((-36 * PI) / 180), Math.sin((-36 * PI) / 180)];
  return (p) => {
    const [x, y] = [p[0], p[1] - 56];
    return p.length > 2 ? [x * c - y * s, x * s + y * c, ...p.slice(2)] : [x * c - y * s, x * s + y * c];
  };
})();
const tonoAll = (l) => l.map(TONO);
// からだの 右はんぶん: とがった はな → 目の 出っぱり → くびれの ない くび → わき → こしの かど → おしり
const TONO_HALF = [[0, 0], [4.6, 1.4], [8.6, 6], [11.6, 12], [14.6, 17], [16.2, 21], [16, 25.4], [16.8, 31], [19, 38], [20.6, 47], [20.6, 56], [18.8, 65], [16.4, 74], [14.4, 83], [11, 92], [5.6, 98], [0, 99.4]];
const mirror = (half) => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
const blackSpottedFrog = {
  group: 'frog', level: 1, similar: ['bullfrog', 'treeFrog', 'tadpole'],
  box: [-57, -62, 83, 77],
  draw(ctx) {
    const edge = '#2a3414';
    const rnd = seeded(5411);
    const dark = '#23290f';
    const skin = ['#a9bd58', '#8ea844', '#6f8a34'];
    // 足もとの かげ（からだの すぐ 右下）
    haze(ctx, 6, 8, 62, 50, '70,58,44', 0.12);
    // あし 1ぽん（ももは こしから 前・そとへ、すねは うしろへ もどり、足は また 前・そとへ。Zの 字に たたむ）。s = 右 1・左 -1。左右の ひらきを すこし 変える
    const hind = (s, open) => {
      const [hip, knee, heel, ball] = [[9 * s, 88], [(35 + open) * s, 62 - open * 0.4], [(17 + open * 0.6) * s, 103], [(40 + open) * s, 103 - open * 0.5]];
      const toes = [[52, 86], [62, 88], [67, 95], [63, 104], [52, 110]].map(([x, y]) => [(x + open) * s, y - open * 0.5]);
      const foot = TONO(ball);
      webbedToes(ctx, foot, tonoAll(toes), { reach: 0.86, notch: 0.62, w: 2.5, taper: 0.4, fill: '#8a9c46', edge, webFill: '#b9b878', webEdge: 'rgba(50,56,22,0.7)' });
      const paint = (spine, w, bars, seed) => {
        const p = bandOf(tonoAll(spine), w, 30);
        const [a, b] = [TONO(spine[0]), TONO(spine[spine.length - 1])];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        let [nx, ny] = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
        if (nx + ny > 0) [nx, ny] = [-nx, -ny];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const W = Math.max(...w) / 2;
        shape(ctx, p, lgrad(ctx, m[0] + nx * W, m[1] + ny * W, m[0] - nx * W, m[1] - ny * W, skin), null);
        crossBands(ctx, p, [[a, b, bars, 5.4, W * 1.25, W * 1.05]], dark, seed);
        within(ctx, p, () => stroke(ctx, [[a[0] + nx * W * 0.5, a[1] + ny * W * 0.5], [m[0] + nx * W * 0.62, m[1] + ny * W * 0.62], [b[0] + nx * W * 0.4, b[1] + ny * W * 0.4]], 'rgba(255,255,225,0.24)', 1.8));
        volume(ctx, p, { dark: 0.16, wide: 2.6, light: 0.06 });
        shape(ctx, p, null, edge, 0.7);
      };
      paint([heel, [(28 + open * 0.8) * s, 105.4], ball], [6.4, 6, 5], [0.42, 0.84], 5412 + s);
      paint([[knee[0] - 1.4 * s, knee[1] + 3], [(29 + open) * s, 84], heel], [10, 11.6, 6.6], [0.24, 0.5, 0.76], 5415 + s);
      paint([hip, [(24 + open * 0.4) * s, 74], knee], [15, 16.4, 10.4], [0.36, 0.62, 0.88], 5418 + s);
    };
    hind(-1, 0);
    hind(1, 5);
    // まえあし（かたから ひじを うしろ・そとへ、手くびから 前へ。ゆび 4本・みずかきは ない）
    for (const s of [-1, 1]) {
      const k = s > 0 ? 3 : 0;
      const [sh, el, wr] = [[13 * s, 35], [(30 + k) * s, 43 + k * 0.6], [(31 + k) * s, 25 - k * 0.6]];
      digits(ctx, TONO([wr[0], wr[1] + 1]), tonoAll([[(23 + k) * s, 14], [(29 + k) * s, 9.6], [(37 + k) * s, 12], [(41 + k) * s, 19.4]].map(([x, y]) => [x, y - k * 0.6])), { w: 3, fill: '#93a54c', edge, bend: 0.05, blunt: true, taper: 0.42 });
      const p = bandOf(tonoAll([sh, [mid(sh[0], el[0]), 41.4], el, [(33.4 + k) * s, 35], wr]), [9.4, 8.6, 8, 7.2, 5.4], 34);
      shape(ctx, p, '#90a648', null);
      crossBands(ctx, p, [[TONO(sh), TONO(el), [0.62], 4, 5.4, 5.4], [TONO(el), TONO(wr), [0.42], 3.6, 5, 5]], dark, 5421 + s);
      volume(ctx, p, { dark: 0.16, wide: 2.2, light: 0.06 });
      shape(ctx, p, null, edge, 0.7);
    }
    // からだ
    const body = tonoAll(mirror(TONO_HALF));
    const [a, b] = [TONO([-20, 50]), TONO([22, 50])];
    shape(ctx, body, lgrad(ctx, ...a, ...b, ['#a3b956', '#a7bf52', '#95b046', '#728c36']), null);
    within(ctx, body, () => {
      // わきは 白っぽく
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) stroke(ctx, tonoAll([[17.6 * s, 34], [21.4 * s, 46], [21.4 * s, 58], [18 * s, 72]]), 'rgba(238,236,196,0.11)', 7 - i);
      // くろい まだら: 左右 そろえず、となりと つながる（1つずつ はなれた まるい てんに すると ヒョウの もようや べつの カエルに 見える）。すじの 上には のせない
      const spots = [[7, 30, 4.4, 4, 0.3], [8, 40, 4.8, 5, 0], [6.6, 51, 4, 5.4, 0.2], [8.2, 61, 5, 4.4, 0.4], [6.4, 72, 3.8, 5, 0], [6, 82.6, 3.6, 4, 0.2],
        [-7.4, 28, 4, 4.4, 0], [-6.6, 38, 4, 4.8, 0.2], [-8.4, 48.4, 5, 5, 0], [-6.8, 59.4, 4.2, 5.4, 0.2], [-8, 70, 4.4, 4.4, 0], [-6, 80, 3.6, 5, 0.1],
        [18.4, 42, 2.6, 4.4, 0], [18.4, 55, 2.4, 4, 0], [16, 68, 2.4, 3.6, 0.2], [-18.6, 45, 2.6, 4, 0], [-18, 59, 2.6, 4.4, 0], [-15.6, 72, 2.2, 3, 0]];
      const links = [[7.6, 35, 2.4, 4], [7.2, 46, 2.4, 4], [-7.4, 43.4, 2.6, 4], [-7.4, 54, 2.4, 4], [-7.4, 65, 2.2, 4], [7.2, 67, 2.2, 4]];
      const map = (l) => l.map(TONO);
      for (const [x, y, rx, ry, rr] of spots) shape(ctx, map(patch(x, y, rx, ry, rr, rnd, 11, 0.24)), dark, null);
      for (const [x, y, rx, ry] of links) shape(ctx, map(patch(x, y, rx, ry, 0, rnd, 9, 0.2)), dark, null);
      // もりあがった すじ（せなかの 左右）: かげ → うすい きんちゃいろ → 光
      for (const s of [-1, 1]) {
        const f = [[14, 27], [15, 38], [15.4, 50], [14.2, 64], [11.8, 78], [9, 90]].map(([x, y]) => [x * s, y]);
        stroke(ctx, map(f.map(([x, y]) => [x + 1, y])), 'rgba(30,36,10,0.45)', 2.6);
        stroke(ctx, map(f), '#c0b05c', 2.4);
        stroke(ctx, map(f.map(([x, y]) => [x - 0.4, y])), 'rgba(255,250,210,0.6)', 0.7);
      }
      // まんなかの あかるい すじ（はなさきから おしりまで）
      shape(ctx, bandOf(tonoAll([[0, 1], [0.3, 25], [-0.3, 50], [0.3, 76], [0, 98]]), [1.6, 3.6, 4.2, 3.6, 2], 30), '#eef0a2', 'rgba(60,72,20,0.5)', 0.35);
      // あたま: はなの あな・目の あいだの 小さな まだら・こまく
      for (const s of [-1, 1]) {
        shape(ctx, tonoAll(patch(7.2 * s, 9.6, 1.6, 2.6, 0.4 * s, rnd, 9, 0.2)), dark, null);
        disc(ctx, ...TONO([3.2 * s, 4.4]), 0.75, '#1c2210');
        const [tx, ty] = TONO([14 * s, 26]);
        disc(ctx, tx, ty, 2.5, '#8a7a40', 'rgba(40,40,16,0.7)', 0.5);
      }
      sprinkle(ctx, body, 90, 0.4, 'rgba(40,50,16,0.28)', 5431);
      haze(ctx, ...TONO([-6, 44]), 13, 22, '255,255,225', 0.16);
    });
    volume(ctx, body, { dark: 0.17, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.8);
    // 目（上から 見ると 左右に もりあがる。こうさいは きんいろ、ひとみは よこ長）
    for (const s of [-1, 1]) {
      const [x, y] = TONO([11.4 * s, 17]);
      const lid = tonoAll(ell(11 * s, 17.2, 4.9, 6, 20, 0.2 * s));
      shape(ctx, lid, rgrad(ctx, x - 1.6, y - 2, 7, ['#b9c866', '#8ea244', '#66782e']), edge, 0.6);
      const [ox, oy] = TONO([13 * s, 16.6]);
      const eye = tonoAll(ell(13 * s, 16.6, 3, 4.3, 18));
      shape(ctx, eye, rgrad(ctx, ox, oy, 5, ['#e8c45a', '#c8962e']), '#1a1a0a', 0.7);
      shape(ctx, tonoAll(ell(13.4 * s, 16.6, 1.5, 3, 16)), '#0c0a06', null);
      disc(ctx, ox - 1.1, oy - 1.3, 0.85, 'rgba(255,255,255,0.9)');
    }
  },
};
function mid(a, b) { return (a + b) / 2; }

// ---------- カジカガエル（オス。よこから・左むき・ながれの 石の 上で なく） ----------
// 資料: オス 4cm・メス 6〜8cm。からだは ひらたく、石に にた はいいろっぽい ちゃいろに こげちゃの まだら。ゆびさきに まるい きゅうばん。
// なつの はじめ、オスは 川の 石の 上で のどの ふくろ（なきぶくろ 1つ）を まるく ふくらませ、「フィー フィー」と すんだ 声で なく。
// からだの 組み方は OKを もらって いる herp9.js の カジカガエルから（あちらは 石に ひくく ふせる すがた）。こちらは まえあしを つっぱり、あたまを 上げて なく
const LIFT = (x) => Math.max(0, -x - 4) * 0.34;
const up = (pts) => pts.map(([x, y, ...r]) => [x, y - LIFT(x), ...r]);
const KAJIKA = {
  body: [
    { e: [1, 3.4, 27, 9, 0.24] },
    { e: [22, 8, 10, 7], k: 6 },
    { e: [-27, 3 - LIFT(-27), 14, 8, 0.28], k: 9 },
    { p: up([[-35, -3.4], [-42, -2.6], [-46.6, -0.4], [-48.4, 3], [-47, 6.6], [-42, 9], [-33, 10.6]]), k: 5 },
    { e: [-30, -5.4 - LIFT(-30), 5.6, 5], k: 3 },
    ...chain([[-18, 2, 4.4], [-10.6, 7.6, 3.1], [-16.6, 13.4, 2.2], [-19.4, 15.4, 1.9]], 2.2),
  ],
  // うしろあしは「もも・すね・足の こう」を べつべつの 形に（1つに まとめると パンや 丸太に 見える）。ひざは 前の 上、かかとは うしろに 出る
  thigh: chain([[24, 5.4, 6.6], [13, 4, 5.4], [3.4, 3.2, 3.6]], 3),
  shin: chain([[3, 4, 3.3], [15, 9.6, 3.7], [29, 13, 2.1]], 2.5),
  tarsus: chain([[29.6, 13.4, 1.9], [18, 15, 1.7], [7, 15.8, 1.6]], 2),
  far: chain([[-13, 4, 3.8], [-6, 10.6, 3], [-11.6, 14.8, 2.4], [-14, 15.4, 2]], 2.5),
};
const kajikaFrog = {
  group: 'frog', level: 2, similar: ['treeFrog', 'newt', 'giantSalamander'],
  box: [-62, -25, 52, 37],
  draw(ctx) {
    const edge = '#3a2e20';
    const base = '#857556';
    const blot = 'rgba(58,44,28,0.62)';
    const rnd = seeded(5441);
    // ながれの 中の まるい 石（右の 水の 中に 小さな 石）と 水
    frogStone(ctx, [[33, 31], [36, 27.6], [41, 26.2], [46, 27], [49.6, 30.6]], [[50, 33, 1], [42, 34.4], [33.4, 33.4, 1]], 5449, { tone: ['#a8a8a2', '#8a8a84', '#6a6a64'], round: true, wet: false });
    const stTop = [[-43.4, 31, 1], [-42.4, 26], [-39.4, 20.8], [-34.6, 17.6], [-26, 16.4], [-12, 15.8], [2, 16], [12, 16.2], [22, 15.4], [30, 16], [35, 18.4], [38.4, 22.6], [40.6, 27.6, 1]];
    const stBot = [[41.4, 31], [36, 34.4, 1], [14, 35.8], [-12, 35.4], [-30, 35.8, 1], [-41, 34]];
    frogStone(ctx, stTop, stBot, 5442, { tone: ['#b6b6b0', '#9c9c96', '#7a7a74', '#5e5e58'], round: true, cracks: [[[-24, 24], [-21.6, 27.4], [-23, 30.6]], [[14, 22.6], [17.4, 25], [16.4, 28.6]]] });
    shape(ctx, [[-62, 30.4], [-40, 31], [-10, 30.4], [20, 31], [52, 30.4], [52, 37], [-62, 37]], lgrad(ctx, 0, 30, 0, 37, ['rgba(150,196,220,0.62)', 'rgba(110,160,190,0.55)']), null);
    stroke(ctx, [[-62, 30.4], [-40, 31], [-10, 30.4], [20, 31], [52, 30.4]], 'rgba(240,250,255,0.85)', 0.8);
    stroke(ctx, [[-48, 31.4], [-43, 30.2], [-36, 31]], 'rgba(255,255,255,0.75)', 0.9);
    stroke(ctx, [[34, 31.4], [40, 30.2], [48, 30.6], [51, 31.6]], 'rgba(255,255,255,0.7)', 0.8);
    for (const [x0, x1, y] of [[-58, -42, 32.8], [-30, -8, 34], [16, 30, 33.4], [-46, -32, 35.6], [4, 20, 35.8]]) stroke(ctx, [[x0, y], [(x0 + x1) / 2, y - 0.4], [x1, y]], 'rgba(235,248,255,0.6)', 0.6);
    within(ctx, [...stTop, ...stBot], () => { haze(ctx, 0, 17, 36, 3.4, '40,36,30', 0.4); haze(ctx, -36, 21, 12, 3.4, '40,36,30', 0.3); });
    // むこうの まえあしと 手
    padFoot(ctx, [-14.4, 15.4, 1.3], [[-17.4, 13.4, 0.85, 0.1], [-20.2, 14.4, 1, 0.1], [-20.8, 16.4, 1.05, 0.08], [-17.8, 17.4, 0.9, 0.06]], { w: 1.15, fill: '#5e5038', edge, padFill: '#6a5a40', shine: 'rgba(255,240,210,0.2)' });
    for (const f of blob(KAJIKA.far, { all: true })) shape(ctx, f, vgrad(ctx, 4, 16, ['#6e5e44', '#5a4c36']), edge, 0.45);
    // なきぶくろ: のどの 下で まるく ふくらむ。うすい かわごしに 光が とおる。からだより 先に 描き、あごの 線が その 上に くる
    // （ほそい つけねで ぶら下げると、ふくろを 首に かけた ように 見える。あごの 先から むねまで、のど ぜんたいを ふくらませる）
    const sac = blob([{ e: [-32.6, 4.4, 11.6, 9, 0.2] }, { p: [[-41, -6], [-32, -3], [-20, 1], [-16, 8], [-22, 12], [-32, 9]], k: 8 }]);
    shape(ctx, sac, rgrad(ctx, -37, 1.4, 23, ['#fbf4e4', '#efe4cc', '#d8c8a8', '#ab9670', '#8a7656']), edge, 0.55);
    within(ctx, sac, () => {
      haze(ctx, -32, 14, 14, 6, '90,68,42', 0.4);
      haze(ctx, -20, 6, 9, 9, '90,68,42', 0.45);
      sprinkle(ctx, sac, 46, 0.32, 'rgba(90,70,44,0.4)', 5443);
      for (const [x, k] of [[-38, -1], [-32, 0], [-26, 1]]) stroke(ctx, [[x + 1.6, -5], [x + k * 1.4, 3], [x + 0.6 + k, 13]], 'rgba(120,96,64,0.22)', 0.5);
      haze(ctx, -37.6, 2, 5, 5, '255,255,255', 0.75);
    });
    // からだ
    const body = blob(KAJIKA.body);
    shape(ctx, body, lgrad(ctx, -30, -20, 6, 18, ['#a89876', '#92825f', base, '#62553e']), null);
    within(ctx, body, () => {
      for (const [x, y, rx, ry, r] of [[-13, -4, 4.4, 2.4, 0.4], [-2, -2.6, 3, 2.6, -0.3], [8, -2, 5.2, 2.2, 0.2], [19, 0.6, 3.6, 2.8, 0.5], [27, 4.4, 2.6, 2, 0.9], [-6, 4, 2.6, 1.6, 0.2], [12, 4.2, 3, 1.8, -0.2], [-23, -4, 2.6, 2.2, 0.4], [-39, 0.4, 2, 1.4, 0.3]]) shape(ctx, patch(x, y - LIFT(x), rx, ry, r, rnd, 10, 0.34), blot, null);
      blotches(ctx, body, 8, [2, 4], [1, 2], 'rgba(190,184,164,0.2)', 5444);
      const arm = bandOf([[-18, 2.4], [-10.6, 7.6], [-16.6, 13.4], [-19.4, 15.4]], [8, 6.2, 4.4, 3.8], 24);
      shape(ctx, arm, '#827254', null);
      crossBands(ctx, arm, [[[-17, 3], [-10.8, 7.8], [0.5], 2, 3.4, 3], [[-10.8, 8.4], [-18.4, 14.8], [0.5], 1.5, 2.4, 2.2]], 'rgba(58,44,28,0.6)', 5445);
      stroke(ctx, up([[-48, 4.4], [-42, 7], [-35, 8.4], [-27, 9], [-20, 9.2]]), 'rgba(236,226,202,0.45)', 1.4);
      stroke(ctx, up([[-48.4, 5], [-42, 7.6], [-35, 9], [-27, 9.6], [-20, 9.8]]), 'rgba(40,30,18,0.8)', 0.6);
      stroke(ctx, up([[-45.6, -1], [-40, -3], [-35, -4.6]]), 'rgba(255,245,220,0.35)', 1.1);
    });
    sprinkle(ctx, body, 90, 0.36, 'rgba(240,230,200,0.32)', 5446);
    sprinkle(ctx, body, 70, 0.36, 'rgba(40,30,18,0.28)', 5447);
    volume(ctx, body, { dark: 0.16, wide: 2.6, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // こまくと 上の ひだ・目・はなの あな
    disc(ctx, -19.4, 1.4 - LIFT(-19.4), 2.1, 'rgba(126,108,78,0.9)', 'rgba(60,46,30,0.35)', 0.35);
    stroke(ctx, up([[-25.4, -2.6], [-21, -2.4], [-17, -0.6], [-14, 3]]), 'rgba(50,38,24,0.55)', 0.9);
    mEye(ctx, -30, -5.6 - LIFT(-30), 3.9, { iris: '#b48c44', pupil: 'bar', pr: 0.52, ring: 'rgba(30,22,12,0.9)' });
    stroke(ctx, [[-34.6, -7.2], [-32.4, -9.9], [-28, -10], [-25.4, -7.4]].map(([x, y]) => [x, y - LIFT(-30)]), 'rgba(40,30,18,0.7)', 0.55);
    disc(ctx, -45.8, 0.4 - LIFT(-45.8), 0.55, '#20180e');
    // 手前の 手（うでの 先に つづく ように、からだの あとで）
    padFoot(ctx, [-20.2, 15.8, 1.7], [[-24, 13.8, 1, 0.1], [-27.4, 15, 1.2, 0.1], [-28.4, 17.2, 1.3, 0.08], [-24.4, 18.6, 1.05, 0.06]], { w: 1.35, fill: '#857556', edge, padFill: '#a09070' });
    // うしろあし: 足 → すね → もも の 順に かさねる（たたんだ あしの じゅんばんが 見える）
    haze(ctx, 14, 13, 18, 4, '40,30,18', 0.4);
    padFoot(ctx, [6, 15.8, 1.7], [[0.4, 13.6, 0.95, 0.08], [-3.4, 14.2, 1.05, 0.08], [-5.8, 15.8, 1.1, 0.06], [-6, 18, 1.1, 0.05], [-1, 19.4, 1, 0.05]], { w: 1.3, sole: 0.7, fill: '#8a7a5a', edge, padFill: '#a09070', web: 0.95, webFill: 'rgba(170,152,118,0.85)' });
    const limb = (parts, tone, segs, seed, open = null) => {
      const q = blob(parts);
      const [x0, y0, x1, y1] = bbox(q);
      shape(ctx, q, lgrad(ctx, x1, y0, x0, y1, tone), null);
      crossBands(ctx, q, segs, 'rgba(58,44,28,0.66)', seed);
      volume(ctx, q, { dark: 0.16, wide: 1.8, light: 0.08 });
      // open: つけね（この x より うしろの 上がわ）には ふちの 線を 引かない（ぐるりと かこむと はりつけた 部品に 見える）
      const hide = (pt) => open && pt[0] > open[0] && pt[1] < open[1];
      const st = q.findIndex((pt, i) => !hide(pt) && hide(q[(i + q.length - 1) % q.length]));
      if (st < 0) shape(ctx, q, null, edge, 0.55);
      else { const ln = []; for (let i = 0; i < q.length && !hide(q[(st + i) % q.length]); i++) ln.push(q[(st + i) % q.length]); stroke(ctx, ln, edge, 0.55, false); }
      return q;
    };
    limb(KAJIKA.tarsus, ['#8a7a5a', '#7c6c4e', '#66583e'], [[[28, 13.6], [8, 15.6], [0.4, 0.75], 1.6, 2.4, 2]], 5452);
    limb(KAJIKA.shin, ['#7a6a4c', '#85755a', '#8c7c5c'], [[[4, 4.6], [28, 12.8], [0.36, 0.6, 0.82], 2.2, 4.6, 3]], 5451);
    const thigh = limb(KAJIKA.thigh, ['#988868', base, '#8c7c5c'], [[[24, 5.4], [4, 3.4], [0.2, 0.46, 0.72], 2.6, 7, 4.6]], 5450, [14, 6]);
    within(ctx, thigh, () => stroke(ctx, [[22, 0.4], [12, 0], [3, 1.2]], 'rgba(255,245,220,0.3)', 1.1));
  },
};

// ---------- ウシガエル（オス。よこから・左むき・水めんに うかぶ） ----------
// 資料: 11〜18cm（日本に いる カエルで いちばん 大きい）。オスの こまくは 目より ずっと 大きい。あたまと うわくちびるは みどり、せなかは オリーブいろの ちゃいろ。
// せなかの 左右の もりあがった すじ（背側線）は ない。のどは きいろっぽい。うしろあしは ながく、ひろい みずかき。いけや ぬまで、目と はなだけ 出して うかぶ。
// 色・こまく・ひだの 描き方は OKを もらって いる herp5.js の ウシガエルから。水は うすい 面を ぬらず（かげで 1つの 板に なる）、水めんの 線と わ だけ
const BULL = {
  body: [
    { e: [-6, 9, 38, 18, 0.42] }, // どう（しりが さがる）
    { e: [22, 25, 14, 11.4, 0.6], k: 8 }, // こし
    { e: [-38, -7, 21, 13, 0.16], k: 10 }, // あたま
    { p: [[-46, -17], [-59, -13], [-65.4, -8], [-64, -2], [-55, 2.6], [-42, 4]], k: 6 },
    { e: [-41, -18.4, 6.8, 6], k: 3 },
  ],
  armNear: chain([[-22, 14, 6.6], [-10, 28, 5], [-20, 41, 3.6], [-24, 44.4, 3]], 4),
  armFar: chain([[-32, 12, 5.6], [-39, 25, 4.2], [-52, 32, 3], [-55, 33, 2.6]], 3),
  legNear: [...chain([[24, 25, 11], [23, 41, 9.4], [28, 53, 6.4]], 5), ...chain([[28, 53, 6], [45, 48, 5.6], [62, 47, 4]], 3), ...chain([[62, 47, 3.8], [72, 53, 3.2], [79, 57.6, 2.8]], 2.5)],
  legFar: [...chain([[28, 20, 9], [44, 22, 7.6], [56, 17, 5.4]], 5), ...chain([[56, 17, 5.2], [70, 22, 4.6], [84, 28, 3.4]], 3), ...chain([[84, 28, 3.2], [92, 31, 2.6], [97, 33, 2.4]], 2.5)],
};
const bullfrog = {
  group: 'frog', level: 1, similar: ['blackSpottedFrog', 'treeFrog', 'tadpole'],
  box: [-88, -27, 121, 77],
  draw(ctx) {
    const edge = '#2c3016';
    const rnd = seeded(5461);
    const stripe = 'rgba(50,48,20,0.74)';
    // あし 1ぽん（ももと すねに しま）と 足。root = [x, y, はんけい]: つけねは からだの 色に とけこませ、ふちの 線も 引かない（ぐるりと 線で かこむと、はりつけた 部品に 見える）
    const joined = (p, tone, root) => {
      const [x, y, r] = root;
      const far = (q) => Math.hypot(q[0] - x, q[1] - y) > r;
      // つけねの まんなかは すきとおり（からだの はだが 見える）、先へ むかって あしの 色に なる
      shape(ctx, p, rgrad(ctx, x, y, r * 6, [0, 0.55, 0.96, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1].map((a) => `rgba(${tone},${a})`)), null);
      const n = p.length;
      const start = p.findIndex((q, i) => far(q) && !far(p[(i + n - 1) % n]));
      const open = [];
      for (let i = 0; i < n; i++) { const q = p[(start + i) % n]; if (!far(q)) break; open.push(q); }
      return start < 0 ? [...p, p[0]] : open;
    };
    const soft = (line, k) => { for (let i = 1; i <= 6; i++) stroke(ctx, line, `rgba(20,20,4,${k})`, i * 1.1, false); };
    const leg = (parts, segs, tone, foot, toes, web, far, seed, root = null) => {
      webbedToes(ctx, foot, toes, { reach: 0.92, notch: 0.72, w: far ? 2.2 : 2.6, taper: 0.4, fill: tone[1], edge, webFill: web, webEdge: 'rgba(50,54,22,0.7)' });
      const p = blob(parts);
      const [x0, y0, x1, y1] = bbox(p);
      const fill = lgrad(ctx, x0, y0, x0 + (x1 - x0) * 0.2, y1, tone);
      const line = root ? joined(p, '122,124,66', root) : [...p, p[0]];
      if (!root) shape(ctx, p, fill, null);
      crossBands(ctx, p, segs, far ? 'rgba(48,46,20,0.6)' : stripe, seed);
      within(ctx, p, () => soft(line, 0.045));
      stroke(ctx, line, edge, 0.65, false);
    };
    leg(BULL.legFar, [[[30, 20], [55, 18], [0.36, 0.72], 4.4, 9.6, 7], [[57, 17], [84, 28], [0.24, 0.52, 0.8], 3.2, 6.4, 5]], ['#74743c', '#62622f', '#4e4e26'], [97, 33], [[109, 24], [116, 28.6], [119.6, 35], [117, 41.6], [108, 44]], '#8a8a52', true, 5462);
    const arm = (parts, tone, base, tips, spine, root = null) => {
      digits(ctx, base, tips, { w: 2.5, fill: tone[1], edge, bend: 0.06, blunt: true, taper: 0.42 });
      const p = blob(parts);
      const fill = lgrad(ctx, ...spine[0], ...spine[1], tone);
      const line = root ? joined(p, '120,136,64', root) : [...p, p[0]];
      if (!root) shape(ctx, p, fill, null);
      within(ctx, p, () => soft(line, 0.045));
      stroke(ctx, line, edge, 0.6, false);
    };
    arm(BULL.armFar, ['#6e7a38', '#5e6830', '#525a2a'], [-55, 33], [[-62.6, 28.6], [-66, 33], [-64.6, 38.4], [-58.4, 41]], [[-30, 12], [-52, 32]]);

    const body = blob(BULL.body);
    shape(ctx, body, lgrad(ctx, -22, -20, 0, 42, ['#a0965a', '#8a824a', '#767040', '#5e5a34']), null);
    within(ctx, body, () => {
      shape(ctx, [[-70, -30], [-2, -30], [-5, -16], [-11, -7], [-17, 1], [-25, 8], [-70, 8]], lgrad(ctx, -60, 0, -8, 4, ['rgba(128,180,60,1)', 'rgba(118,172,56,1)', 'rgba(112,160,56,0.8)', 'rgba(112,160,56,0)']), null);
      for (let i = 0; i < 26; i++) {
        const x = -12 + rnd() * 46;
        const y = -10 + rnd() * 40;
        if (y > 8 + (x + 14) * 0.62) continue;
        shape(ctx, patch(x, y, 1.6 + rnd() * 3, 1.2 + rnd() * 1.8, rnd() * PI, rnd, 10, 0.2), 'rgba(64,60,30,0.42)', null);
      }
      // のど（きいろっぽい）・むね・おなか
      shape(ctx, [[-70, -3], [-56, 1.6], [-42, 3.6], [-31, 7], [-18, 19], [-2, 28], [14, 36], [34, 42], [34, 56], [-70, 56]], 'rgba(240,232,196,0.96)', null);
      shape(ctx, [[-66, -2], [-55, 2.8], [-42, 5], [-32, 8], [-26, 14], [-42, 13], [-58, 6]], 'rgba(238,218,104,0.72)', null);
      blotches(ctx, [[-28, 14], [-10, 24], [12, 35], [10, 40], [-14, 32]], 9, [1.4, 3], [1, 2], 'rgba(120,112,70,0.3)', 5463);
      stroke(ctx, [[-31, 8.4], [-18, 20.4], [-2, 29.4], [14, 37]], 'rgba(150,140,96,0.34)', 3);
      stroke(ctx, [[-65, -5], [-56, -0.8], [-44, 1.4], [-32, 1.8], [-24, 1.4]], 'rgba(36,40,16,0.85)', 0.75);
      stroke(ctx, [[-60, -12], [-53, -16.4], [-47, -19]], 'rgba(255,255,220,0.35)', 1.5);
      haze(ctx, -23, 11, 17, 14, '126,142,68', 1); // うでの つけねの はだ（みどりがかった オリーブ）
      haze(ctx, 21, 24, 26, 22, '122,124,66', 0.8); // ももの つけね
      sprinkle(ctx, body, 90, 0.42, 'rgba(60,56,28,0.3)', 5464);
      haze(ctx, 0, -5, 16, 6, '255,255,225', 0.2);
    });
    volume(ctx, body, { dark: 0.16, wide: 4, light: 0.1 });
    shape(ctx, body, null, edge, 0.75);
    leg(BULL.legNear, [[[24, 26], [27, 52], [0.5, 0.74, 0.96], 4.4, 11, 8], [[30, 52], [62, 47], [0.2, 0.46, 0.72], 3.6, 7, 5.4]], ['#8e9050', '#7a7c42', '#5e6034'], [79, 57.6], [[91, 48], [99, 53], [102.6, 61], [98, 69], [87, 72.6]], '#a4a266', false, 5465, [22, 23, 15]);
    arm(BULL.armNear, ['#8c9a48', '#7c8a42', '#646e34'], [-24, 44.4], [[-34, 44], [-34.4, 50], [-29, 55], [-22, 54.6]], [[-24, 14], [-18, 42]], [-23, 12, 10]);

    // こまく・ひだ・目・はな
    disc(ctx, -25.6, -7.4, 6.8, rgrad(ctx, -27.6, -9.8, 8, ['#9a9a56', '#868648', '#6c6c38']), 'rgba(40,40,18,0.6)', 0.6);
    disc(ctx, -26, -7.8, 1.3, 'rgba(70,66,34,0.55)');
    const fold = [[-36, -18.4], [-30, -16.2], [-23, -14.4], [-18.2, -10.2], [-17.2, -4.2], [-19, 0.8]];
    stroke(ctx, fold.map(([x, y]) => [x + 0.7, y + 1]), 'rgba(40,40,18,0.35)', 2);
    stroke(ctx, fold, 'rgba(132,150,70,0.9)', 1.8);
    stroke(ctx, fold.map(([x, y]) => [x - 0.2, y - 0.5]), 'rgba(255,255,220,0.3)', 0.6);
    mEye(ctx, -41, -18.6, 4.5, { iris: '#d0a844', pupil: 'bar', pr: 0.55, ring: 'rgba(30,24,10,0.9)' });
    stroke(ctx, [[-46.6, -20], [-43.4, -24], [-38.4, -24], [-35.4, -20.8]], 'rgba(36,40,16,0.8)', 0.7);
    disc(ctx, -61, -10.6, 0.8, '#22260e');

    // 水めん: からだの 手前を とおる 線と、あたまの まわりの わ（上の 面の 色は ぬらない）
    const wave = (pts, w, c) => shape(ctx, bandOf(pts, [0.1, w, w, 0.1], 30), c, null);
    wave([[-88, 0.6], [-66, -1.2], [-40, 0.6], [-14, -1.2], [8, 0.2], [30, -0.8], [52, 0.6]], 1.7, 'rgba(104,166,194,0.95)');
    wave([[-80, 4.4], [-68, 3.2], [-58, 4.8]], 1, 'rgba(104,166,194,0.7)');
    wave([[14, 4], [28, 3], [44, 4.4]], 1, 'rgba(104,166,194,0.7)');
    wave([[-62, -0.2], [-40, 1.4], [-16, -0.2]], 0.7, 'rgba(255,255,255,0.75)');
  },
};

export const SPECIES = { blackSpottedFrog, kajikaFrog, bullfrog };

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。3つめ ＝ 番号を 出す がわ: -1 左・1 右）
export const MARK_POINTS = {
  blackSpottedFrog: [[...TONO([0, 36]), -1], [...TONO([8, 40]), 1], [...TONO([-15, 56]), -1], [...TONO([60, 92]), 1]],
  kajikaFrog: [[-43, 6, -1], [8, -4, 1], [-31.6, 17, -1]],
  bullfrog: [[-25.6, -7.4, 1], [-58, -8, -1], [22, 14, 1], [99, 60, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
