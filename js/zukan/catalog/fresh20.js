// catalog/fresh20.js — たんすいの ずかん画（v0.54.2 で 写真と くらべて 描きなおした クロベンケイガニ）
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は draw.js。

import { bbox, ell, gloss, lgrad, PI, resample, rgrad, seeded, shape, stroke, sym, within } from '../draw.js';

const TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

// まっすぐな 線を まとめて 1回で ひく（毛は 数百本 あるので、1本ずつ stroke すると おそい）
function lines(ctx, segs, color, w) {
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// 点を まとめて 1回で ぬる
function specks(ctx, list, color, rough = false) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y, r] of list) {
    // 小さい 点は 四角・六角・八角で たりる（円弧を 千こ ならべると おそい）
    if (r < 0.34) {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.lineTo(x, y - r);
      ctx.closePath();
    } else if (rough || r < 0.52) {
      const h = r * 0.5;
      const v = r * 0.87;
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + h, y + v);
      ctx.lineTo(x - h, y + v);
      ctx.lineTo(x - r, y);
      ctx.lineTo(x - h, y - v);
      ctx.lineTo(x + h, y - v);
      ctx.closePath();
    } else {
      const h = r * 0.41;
      ctx.moveTo(x + r, y - h);
      ctx.lineTo(x + r, y + h);
      ctx.lineTo(x + h, y + r);
      ctx.lineTo(x - h, y + r);
      ctx.lineTo(x - r, y + h);
      ctx.lineTo(x - r, y - h);
      ctx.lineTo(x - h, y - r);
      ctx.lineTo(x + h, y - r);
      ctx.closePath();
    }
  }
  ctx.fill();
}

// うすい 線を 太さを かえて かさねる（ふちの ない やわらかい かげ・ひかり）
function soft(ctx, pts, rgb, a, wide, steps = 5, closed = false) {
  for (let i = 1; i <= steps; i++) {
    const w = (wide * i) / steps;
    if (closed) shape(ctx, pts, null, `rgba(${rgb},${a / steps})`, w);
    else stroke(ctx, pts, `rgba(${rgb},${a / steps})`, w);
  }
}

// 中心が こくて ふちで きえる だ円の ひかり・かげ
function haze(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.55})`, `rgba(${rgb},0)`]);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// 写真から はかった 比率（こうらの はば CW = 74）
//   こうらの 上の 面の 見える おくゆき 0.45・目と 目の あいだの 前の ふち 0.54・目 0.09×0.13
//   はさみ 1つ（てのひら ＋ ゆび）0.88、てのひらの 高さ 0.38、手くびの ふし 0.40×0.42
//   あし: 長節 0.64（まんなかの 2つい）・0.49（うしろ）、はば 0.19／腕節 0.18／前節 0.38、はば 0.17／つめ 0.28、はば 0.08
//   毛は 長い もので 0.12

const EDGE = '#1a110b';

// あしの ふし 1つの 形（芯は まがっても よい）。up・dn = 芯から 外がわ・内がわの ふちまでの 長さを、つけねから 先へ 等しい 間で ならべた もの。
// 外と 内を べつに 決めるのは、平たい 板の あし（上の ふちは ほぼ まっすぐ・下の ふちが ふくらむ）に する ため。同じ はばの 管に すると 竹や ソーセージに 見える
function blade(spine, up, dn, sg) {
  const n = 13;
  const c = resample(spine, n);
  const wAt = (W, t) => {
    const x = Math.min(0.9999, Math.max(0, t)) * (W.length - 1);
    const i = Math.floor(x);
    const f = x - i;
    return mix(W[i], W[i + 1], f * f * (3 - 2 * f));
  };
  const at = (t, k) => {
    const x = Math.min(0.9999, Math.max(0, t)) * (n - 1);
    const i = Math.floor(x);
    const f = x - i;
    const p = c[Math.max(0, i - 1)];
    const q = c[Math.min(n - 1, i + 2)];
    const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [mix(c[i][0], c[i + 1][0], f) - ((q[1] - p[1]) / m) * k * sg, mix(c[i][1], c[i + 1][1], f) + ((q[0] - p[0]) / m) * k * sg];
  };
  // side(t, k): k = 1 で 外がわ（上）の ふち、-1 で 内がわ（下）の ふち
  const side = (t, k) => at(t, k >= 0 ? wAt(up, t) * k : wAt(dn, t) * k);
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push(side(i / 10, 1));
  for (let i = 10; i >= 0; i--) pts.push(side(i / 10, -1));
  return { side, pts, l: Math.hypot(c[n - 1][0] - c[0][0], c[n - 1][1] - c[0][1]) };
}

// 毛を まとめて ぬる。[ねもと, むき, しなる むき, 長さ, ねもとの 太さ]。線では なく ほそい 三角に するのは、先へ いくほど ほそい 毛に 見せる ため（同じ 太さの 線は はりがねや トゲに 見える）
function hairs(ctx, list, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [p, d, t, n, w] of list) {
    const mx = p[0] + d[0] * n * 0.55;
    const my = p[1] + d[1] * n * 0.55;
    const ox = -d[1] * w * 0.5;
    const oy = d[0] * w * 0.5;
    ctx.moveTo(p[0] + ox, p[1] + oy);
    ctx.lineTo(mx + ox * 0.7, my + oy * 0.7);
    ctx.lineTo(p[0] + d[0] * n + t[0] * n * 0.14, p[1] + d[1] * n + t[1] * n * 0.14);
    ctx.lineTo(mx - ox * 0.7, my - oy * 0.7);
    ctx.lineTo(p[0] - ox, p[1] - oy);
    ctx.closePath();
  }
  ctx.fill();
}

// あるく あし 1本。J = [つけね, ひざ, 腕節の 先, 前節の 先, つめの 先]、w = 長節の はば
function walkLeg(ctx, J, w, tone, rnd) {
  const [a, b, c, d, e] = J;
  const sg = e[0] < 0 ? 1 : -1;
  const k = (l) => l.map((v) => v * w);
  // まんなかを 外へ h だけ ふくらませた 芯
  const bow = (p, q, h) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [p, [(p[0] + q[0]) / 2 - ((q[1] - p[1]) / l) * h * sg, (p[1] + q[1]) / 2 + ((q[0] - p[0]) / l) * h * sg], q];
  };
  // 4つの ふし。どれも つけねと 先を ほそく して、かんせつごとに くびれさせる（ふしの 数が 数えられる）
  const dac = blade(bow(d, e, 1.5), k([0.16, 0.2, 0.17, 0.11, 0.01]), k([0.16, 0.19, 0.15, 0.08, 0.01]), sg);
  const pro = blade(bow(c, d, 0.9), k([0.31, 0.4, 0.44, 0.43, 0.38, 0.31, 0.21]), k([0.27, 0.38, 0.44, 0.43, 0.36, 0.27, 0.18]), sg);
  const car = blade(bow(b, c, 0.6), k([0.24, 0.33, 0.4, 0.43, 0.34]), k([0.2, 0.25, 0.32, 0.38, 0.3]), sg);
  const mer = blade([a, b], k([0.32, 0.41, 0.48, 0.51, 0.5, 0.44, 0.26]), k([0.28, 0.41, 0.52, 0.56, 0.51, 0.38, 0.22]), sg);
  // 毛: 前節と つめの 両がわの ふちに 列に なって はえる（写真の 標本）。みじかい 毛の あいだに ときどき 長い 毛。長節は ほとんど はだか
  const out = [[], []];
  const row = (P, t0, t1, gap, len) => {
    for (const s of [1, -1]) {
      for (let t = t0 + rnd() * 0.05; t < t1; t += (gap * (0.55 + rnd() * 0.9)) / P.l) {
        const p = P.side(t, 0.92 * s);
        const q = P.side(Math.min(1, t + 0.06), 0.92 * s);
        const o = P.side(Math.max(0, t - 0.06), 0.92 * s);
        const m = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
        const tx = (q[0] - o[0]) / m;
        const ty = (q[1] - o[1]) / m;
        const big = rnd() < 0.26;
        const lean = (big ? 0.35 : 0.6) + rnd() * 0.45;
        const dx = -ty * s * sg + tx * lean;
        const dy = tx * s * sg + ty * lean;
        const h = Math.hypot(dx, dy);
        const n = len * (big ? 0.62 + rnd() * 0.72 : 0.2 + rnd() * 0.3);
        out[big ? 0 : 1].push([p, [dx / h, dy / h], [tx, ty], n, big ? 0.7 : 0.5]);
      }
    }
  };
  row(dac, 0.04, 0.8, 1.5, 4.4);
  row(pro, 0.05, 0.97, 1.6, 9.4);
  row(car, 0.3, 0.92, 1.9, 5.4);
  hairs(ctx, out[1], 'rgba(38,25,16,0.9)');
  hairs(ctx, out[0], 'rgba(26,17,11,0.95)');
  // つめ（指節）: 平たくて とがる。先の つのの ところだけ きいろい
  shape(ctx, dac.pts, lgrad(ctx, d[0], d[1], e[0], e[1], [tone[1], tone[2], tone[2], tone[2], '#d9a24c']), EDGE, 0.5);
  stroke(ctx, [dac.side(0.1, 0.3), dac.side(0.45, 0.34), dac.side(0.78, 0.3)], 'rgba(226,190,140,0.3)', 0.8);
  const paint = (P, stops) => {
    const p = P.side(0.45, 1);
    const q = P.side(0.45, -1);
    shape(ctx, P.pts, lgrad(ctx, p[0], p[1], q[0], q[1], stops), EDGE, 0.6);
  };
  const dim = tone[3];
  for (const P of [pro, car, mer]) {
    // まっすぐな 長節は、板の 稜と くぼみを ぬりの グラデーションだけで 出す（線を かさねるより はやい）
    paint(P, P === mer ? [tone[0], tone[0], dim, tone[1], tone[0], tone[1], dim, tone[2], tone[2]] : [tone[0], tone[1], tone[1], tone[2]]);
    within(ctx, P.pts, () => {
      if (P !== mer) {
        // 平たい 板: 外の ふちの すぐ 内がわに あさい くぼみ、まんなかに ひくい すじ（稜）、下は やわらかい かげ
        soft(ctx, [P.side(0, 0.86), P.side(0.3, 0.92), P.side(0.6, 0.92), P.side(1, 0.8)], '240,210,162', 0.36, w * 0.1, 1);
        soft(ctx, [P.side(0, 0.5), P.side(0.5, 0.52), P.side(1, 0.5)], '14,8,4', 0.34, w * 0.22, 2);
        soft(ctx, [P.side(0, 0), P.side(0.45, -0.02), P.side(1, 0.02)], '232,200,152', 0.24, w * 0.3, 2);
        soft(ctx, [P.side(0, -1), P.side(0.3, -1), P.side(0.6, -1), P.side(1, -1)], '8,4,2', 0.46, w * 0.42, 2);
        // つけねは 手前の ふしの かげに 入る
        soft(ctx, [P.side(0, 1.2), P.side(0, -1.2)], '10,5,3', 0.6, w * 0.34, 3);
      }
      const s = [];
      const g = [];
      for (let i = 0; i < P.l * 0.9; i++) {
        const q = P.side(rnd(), rnd() * 2 - 1);
        const r = 0.18 + rnd() * 0.3;
        s.push([q[0], q[1], r]);
        if (i % 3 === 0) g.push([q[0] - 0.3, q[1] - 0.3, r * 0.7]);
      }
      specks(ctx, s, 'rgba(18,10,5,0.42)');
      specks(ctx, g, 'rgba(240,214,170,0.42)');
      // くすんだ まだら（1色の 管に 見せない）
      const q = P.side(0.2 + rnd() * 0.6, rnd() * 1.4 - 0.7);
      haze(ctx, q[0], q[1], 2.4 + rnd() * 3, 1.6 + rnd() * 1.6, '20,11,6', 0.3);
    });
    // ふしの 先の かたい ふち: くすんだ ちゃいろ（赤く すると ひざが 光って 見える）
    if (P !== pro) stroke(ctx, [P.side(0.955, 0.9), P.side(0.985, 0.6), P.side(0.985, -0.6), P.side(0.955, -0.9)], 'rgba(134,102,72,0.6)', 0.5);
  }
  return mer.pts;
}

// 点が 形の 中に あるか（はこの すみの 見えない つぶまで 描かない ため）
function inside(pts, x, y) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j];
    const [bx, by] = pts[i];
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) hit = !hit;
  }
  return hit;
}

// 白っぽい つぶ（はさみの 見分けどころ）。ずらした ますめに ならべて すこし ゆらす。つぶ 1つずつに 下の かげと 上の ひかりを つけて、もようでは なく もり上がりに 見せる
function granules(ctx, pts, gap, seed, size, col = 'rgba(232,212,190,0.8)') {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  const dark = [];
  const pale = [];
  const glint = [];
  let row = 0;
  for (let y = y0; y < y1; y += gap * 0.87, row++) {
    for (let x = x0 + (row % 2 ? gap / 2 : 0); x < x1; x += gap) {
      const px = x + (rnd() - 0.5) * gap * 0.46;
      const py = y + (rnd() - 0.5) * gap * 0.46;
      const r = size(px, py) * (0.72 + rnd() * 0.5);
      if (r < 0.2 || !inside(pts, px, py)) continue;
      if (r > 0.36) dark.push([px + r * 0.35, py + r * 0.55, r * 1.12]); // ごく 小さい つぶの かげは 見えないので はぶく
      pale.push([px, py, r]);
      if (r > 0.5 && rnd() < 0.5) glint.push([px - r * 0.2, py - r * 0.25, r * 0.36]);
    }
  }
  specks(ctx, dark, 'rgba(52,26,24,0.4)', true);
  specks(ctx, pale, col);
  specks(ctx, glint, 'rgba(255,250,240,0.7)');
}

// はさみ 1つ。M = はさみの 中の ものさし（u = 手くび→ゆびさき、v = 下がわ）から 画面へ。open = うごく ゆびを ひらく 量、fold = 手くびの ふしが かぶさる 線（画面の 点）
function bigClaw(ctx, M, open, fold, seed) {
  const m = (list) => list.map(M);
  // うごく ゆび（上がわ）: てのひらの 上の すみから 出て、太い つけねから まるく まがって とがる
  const sn = Math.sin(-open);
  const cs = Math.cos(-open);
  const O = ([u, v, k]) => {
    const x = u - 31;
    const y = v + 8;
    const q = [31 + x * cs - y * sn, -8 + x * sn + y * cs];
    return M(k ? [...q, 1] : q);
  };
  // 歯は 玉を のせずに、かみあわせの ふちを ふぞろいに 波うたせて 出す（玉だと 真珠に 見える）
  const dact = [[28.6, -14.2], [33, -16], [38.6, -15.8], [45, -13.2], [51.4, -8.4], [57, -2], [60.8, 3.8], [61.2, 6.6, 1], [57.8, 5.8], [54.6, 4.2], [52.4, 4], [50, 2.3], [47.6, 2.7], [44.4, 1], [41.6, 1.9], [38.6, 0.6], [36, 1], [30, 1.4]].map(O);
  // つけねは てのひらと おなじ あかむらさきの ちゃいろから はじめる（きゅうに クリームいろに かわると、ゆびを さしこんだ ように 見える）
  const cream = lgrad(ctx, ...O([31, -7]), ...O([59, 2]), ['#8d6a64', '#a5857a', '#c9ad92', '#e6d5ae', '#f1e4bf', '#e0bf82']);
  // てのひらと うごかない ゆび（ひとつの ふし）: ぶあつく ふくらみ、下の ふちは ゆびさきまで なめらかに つづく
  const palm = [[-1.6, 1], [-0.6, -7], [4, -12], [11, -15.4], [19, -16.6], [26, -16.4], [31, -15.4], [33.2, -12], [33, -7], [31.8, -2.4], [32.8, 2.2], [36, 4], [38.6, 3.4], [41.6, 5], [44.6, 5], [47.4, 6.8], [50, 7], [53, 8.3], [57.4, 8.8, 1], [54.8, 12], [48.6, 14.8], [40, 16.8], [29, 18.2], [18, 17.8], [8, 14.2], [1, 8]].map(M);
  shape(ctx, dact, cream, EDGE, 0.6);
  within(ctx, dact, () => {
    soft(ctx, [[31, -0.6], [40.6, 0], [47, 1.2], [52.6, 3.6], [59, 6.6]].map(O), '88,52,26', 0.5, 6, 3);
    soft(ctx, [[34, -11], [40, -10], [46.5, -6.6], [53, -1.6]].map(O), '255,252,236', 0.7, 3.4, 3);
    const p = O([32, -8]);
    granules(ctx, dact, 2.4, seed + 5, (x, y) => Math.max(0, 0.68 - Math.hypot(x - p[0], y - p[1]) * 0.026));
    // 関節の うすい 皮: てのひらの ふちの むこうに 白っぽく のぞき、その 先に くらい すきま
    soft(ctx, [[33.4, -14], [35.6, -9], [34.6, -3], [33.6, 1]].map(M), '58,30,30', 0.7, 3.4, 3);
    shape(ctx, [[32.4, -12.6], [34.9, -9.6], [34.5, -5], [33, -1.4], [31, -5]].map(M), 'rgba(204,188,172,0.85)');
  });
  shape(ctx, dact, null, EDGE, 0.6);
  // 下の ふちにも つぶが 出て、りんかくが すこし でこぼこする（つるつるの ふちに すると おもちゃに 見える）
  const hem = resample([[-1.2, 3], [2, 9.4], [8, 14.2], [18, 17.8], [29, 18.2], [38, 17.1]].map(M), 21);
  specks(ctx, hem.map(([x, y], i) => [x, y, 0.95 - i * 0.016]), EDGE);
  const a = M([12, -17]);
  const b = M([20, 18]);
  shape(ctx, palm, lgrad(ctx, a[0], a[1], b[0], b[1], ['#6f4a4c', '#87615e', '#9f7d74', '#b49a84', '#9c8068']), EDGE, 0.7);
  within(ctx, palm, () => {
    // ゆびに 近づくほど クリームいろ
    const p = M([26, 8]);
    const q = M([46, 9]);
    ctx.fillStyle = lgrad(ctx, p[0], p[1], q[0], q[1], ['rgba(240,226,186,0)', 'rgba(241,227,188,0.75)', 'rgba(245,233,198,1)']);
    const [x0, y0, x1, y1] = bbox(palm);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    // ふくらみ: 上に ひかり、下の ふちと 手くびがわに かげ
    const h = M([17, -3]);
    haze(ctx, h[0], h[1], 15, 10, '255,238,226', 0.5);
    soft(ctx, [[-2, 0], [1, 8], [8, 14.6], [18, 18.2], [29, 19.4], [37, 20.6]].map(M), '62,34,24', 0.55, 12, 4);
    // ゆびの 下の ふちは クリームいろの まま、うすい ちゃいろの かげ
    soft(ctx, [[36, 18.4], [48, 15.6], [56, 10]].map(M), '176,124,66', 0.6, 6, 4);
    // うごく ゆびの つけねの 関節: 赤むらさきの ふち
    soft(ctx, [[30.4, -14.6], [32, -11], [31.8, -7], [30.6, -2.4], [31.4, 1.6]].map(M), '96,48,62', 0.55, 3.6, 3);
    const f = M([36, 4]);
    const w = M([0, 0]);
    granules(ctx, palm, 2.2, seed, (x, y) => {
      const d = Math.hypot(x - f[0], y - f[1]);
      const e = Math.hypot(x - w[0], y - w[1]);
      const u = (x - w[0]) * ((f[0] - w[0]) / 36) + (y - w[1]) * ((f[1] - w[1]) / 36);
      return Math.min(0.62, 0.2 + d * 0.028, 0.3 + e * 0.03, (47 - u) * 0.045);
    });
    // うごかない ゆびの 上の つや
    soft(ctx, [[39, 9.4], [45, 10.6], [51, 10.6]].map(M), '255,252,236', 0.6, 2.8, 3);
    // 手くびとの かんせつ: くらい おりめと、下に のぞく あかむらさきの やわらかい 皮（手くびの 板を 上に おいただけに 見せない）
    soft(ctx, fold, '34,12,18', 0.85, 8, 4);
    stroke(ctx, fold.map(([x, y]) => [x, y + 1.7]), 'rgba(176,112,120,0.6)', 0.9);
  });
  shape(ctx, palm, null, EDGE, 0.7);
  specks(ctx, hem.map(([x, y], i) => [x, y - 0.35, 0.6 - i * 0.014]), 'rgba(214,190,166,0.95)');
  // 関節の 白い こぶ（ちょうつがい）。形の ちがう 2つを くっつけて おく（まるい 点 1つだと びょうに 見える）
  shape(ctx, [[30.6, -1.6], [32.6, -2.6], [34.4, -1.4], [34.2, 0.6], [31.8, 1]].map(M), '#cdb294', 'rgba(74,42,30,0.55)', 0.35);
  shape(ctx, [[31.4, 1.2], [34, 0.4], [36.4, 1.6], [36.2, 3.6], [33.4, 4.4], [31.4, 3.2]].map(M), '#e2cfaa', 'rgba(74,42,30,0.55)', 0.35);
  // うえの ふちの あかむらさきの へり
  lines(ctx, [m([[12, -15], [20, -16], [27, -15.6], [30, -14.6]])], 'rgba(206,160,156,0.55)', 0.8);
}

// 手くびの ふし（腕節）: 玉でも よろいの 板でも なく、かどの まるい あつみの ある ふし。inner = からだがわの ふち、under = てのひらがわの ふち
function wrist(ctx, pts, seed, inner, under) {
  const [x0, y0, x1, y1] = bbox(pts);
  const s = x0 < 0 ? -1 : 1;
  // ふちの つぶが りんかくから すこし 出る
  const rim = [...resample(inner, 9), ...resample(under, 13)];
  const rnd = seeded(seed + 9);
  const knob = rim.map(([x, y]) => [x + (rnd() - 0.5) * 0.8, y + (rnd() - 0.5) * 0.8, 0.35 + rnd() * 0.4]);
  specks(ctx, knob, EDGE);
  shape(ctx, pts, lgrad(ctx, x0 + (x1 - x0) * 0.35, y0, x0 + (x1 - x0) * 0.6, y1, ['#80595a', '#9d7b75', '#906b67', '#6d4a4a']), EDGE, 0.7);
  within(ctx, pts, () => {
    haze(ctx, mix(x0, x1, 0.46), mix(y0, y1, 0.36), 13, 9, '255,240,232', 0.46);
    soft(ctx, pts, '58,24,34', 0.45, 6, 4, true);
    // からだがわの ふちは ひくい 土手に なって、むこうへ まわりこむ（まっすぐな 帯で 切ると よろいに 見える）
    soft(ctx, inner.map(([x, y]) => [x - s * 0.4, y]), '46,16,26', 0.6, 7, 3);
    soft(ctx, inner.map(([x, y]) => [x + s * 4.4, y + 0.6]), '236,204,200', 0.3, 2, 2);
    soft(ctx, under, '92,40,56', 0.6, 4.6, 3);
    // 上の 面の つぶは てのひらより ひくくて こまかい
    granules(ctx, pts, 2.15, seed, (x, y) => Math.min(0.46, 0.24 + Math.hypot(x - under[2][0], y - under[2][1]) * 0.018), 'rgba(226,204,186,0.62)');
  });
  shape(ctx, pts, null, '#2c1719', 0.55);
  specks(ctx, knob.map(([x, y, r]) => [x + s * 0.3, y - 0.35, r * 0.55]), 'rgba(204,164,160,0.9)');
}

// ---------- こうら ----------
// こうらの 上の 面の 見える おくゆきは はばの 0.5（写真の 前からの 見え方）。これより 深いと 上から 見た 形に なって、前に かまえた はさみと 合わない
const low = (y) => (y < -12 ? -12 + (y + 12) * 0.84 : y);
const unlow = (y) => (y < -12 ? -12 + (y + 12) / 0.84 : y);
// こうらの 上の 面の ものさし。u = -1〜1（左→右）、v = 0（うしろ）〜1（前の ふち）。ななめ前から 見た まるみ（まんなかが 上へ もり上がる）を ふくむ
const top3 = (u, v) => [u * (34.5 + v * 2), low(-39.4 + v * 37.4 + u * u * (4.5 - 9 * v))];
const SHELL = sym([[0, -36.4], [10, -36.2], [20, -35.5], [28, -34.2], [32.8, -31.6], [35, -27.4], [35.9, -21.6], [37, -16], [39, -11.4], [40.6, -4.6, 1], [37.2, -6], [34, -9.2], [28.6, -10.6], [24.6, -7.8], [22, -3.6], [19.8, -0.6], [15, 0.9], [9, 1.3], [4, 1.2], [0, 0.4]]);
const EYES = [[-1, -30.2, -12.4], [1, 30.8, -13]];
// 顔の かべ。下の ふちは 1本の 弧に しない（おわんや 大きな 口に 見える）。ほほは ななめに 引っこみ、まんなかの 口の ふたが いちばん 下に なる
const FACE = [[0, -8], [20, -9], [34.6, -12], [37.4, -5], [36.2, 0], [32.4, 4.8], [26.6, 8], [20.8, 10.6], [15.4, 14], [11.2, 17], [6, 18.4], [1, 17.6], [-5.6, 18.2], [-11.4, 16.6], [-15.2, 13.4], [-21, 10.8], [-27, 7.6], [-32.8, 4.4], [-36.2, 0], [-37.4, -5], [-34.6, -12], [-20, -9]];

// こうらの みぞ [線, ふかさ]（右はんぶん。左は 鏡うつし）。区画は まるい こぶでは なく、あさい みぞで 区切った 平たい 板（写真）
const GROOVES = [
  // まんなかの みぞ → うしろへ 二またに わかれる
  [[[0, 0.93], [0.004, 0.8], [0, 0.68]], 1],
  [[[0, 0.7], [0.05, 0.58], [0.13, 0.47], [0.22, 0.4]], 0.7],
  // H の たての みぞと よこの みぞ
  [[[0.3, 0.8], [0.34, 0.68], [0.31, 0.54], [0.23, 0.41], [0.25, 0.28], [0.33, 0.17]], 1],
  [[[0, 0.27], [0.12, 0.28], [0.24, 0.3]], 0.6],
  // わきへ のびる みぞ
  [[[0.33, 0.62], [0.47, 0.59], [0.6, 0.63], [0.74, 0.74]], 0.8],
  [[[0.26, 0.36], [0.42, 0.38], [0.58, 0.46], [0.76, 0.5]], 0.6],
  // えらの ところの ななめの すじ（ベンケイガニの なかまの しるし）
  [[[0.7, 0.4], [0.82, 0.44], [0.96, 0.54]], 0.45],
  [[[0.68, 0.29], [0.81, 0.33], [0.96, 0.42]], 0.45],
  [[[0.66, 0.19], [0.8, 0.22], [0.94, 0.3]], 0.4],
];

// こうらの でこぼこ。高さを 式で きめて、左上からの ひかりの あたり方を ますめごとに 計算して おく（1回だけ）。
// ひかりと かげの しみを 手で かさねると、腹筋や じゅずの ように ふくらんで 見えた ため
let relief = null;
function shellRelief() {
  if (relief) return relief;
  const X0 = -41;
  const DX = 0.95;
  const NX = 88;
  const Y0 = -37;
  const DY = 0.48;
  const NY = 80;
  const segs = [];
  for (const s of [-1, 1]) {
    for (const [l, d] of GROOVES) {
      const p = resample(l, 9).map(([u, v]) => top3(u * s, v));
      for (let i = 1; i < p.length; i++) {
        const f = Math.min(1, Math.min(i, p.length - i) / 2.5); // はしは あさく きえる
        segs.push([p[i - 1], p[i], d * f]);
      }
    }
  }
  // なめらかな でたらめ（ますめの 点の 値を つなぐ）
  const rnd = seeded(4711);
  const lat = Array.from({ length: 1024 }, () => rnd());
  const noise = (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const f = x - i;
    const g = y - j;
    const q = (a, b) => lat[((a & 31) + (b & 31) * 32) & 1023];
    const e = f * f * (3 - 2 * f);
    const h = g * g * (3 - 2 * g);
    return mix(mix(q(i, j), q(i + 1, j), e), mix(q(i, j + 1), q(i + 1, j + 1), e), h);
  };
  const step = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const H = [];
  const C = [];
  for (let j = 0; j <= NY; j++) {
    for (let i = 0; i <= NX; i++) {
      const x = X0 + i * DX;
      const y = Y0 + j * DY;
      let u = x / 36;
      let v = 0.5;
      for (let r = 0; r < 2; r++) {
        v = (unlow(y) + 39.4 - 4.5 * u * u) / (37.4 - 9 * u * u);
        u = x / (34.5 + 2 * Math.min(1, Math.max(0, v)));
      }
      let h = 0;
      // みぞ: ほそい たに ＋ まわりの ごく ゆるい さがり
      let thin = 0;
      let wide = 0;
      for (const [p, q, d] of segs) {
        const ex = q[0] - p[0];
        const ey = q[1] - p[1];
        const t = Math.min(1, Math.max(0, ((x - p[0]) * ex + (y - p[1]) * ey) / (ex * ex + ey * ey)));
        const r2 = (x - p[0] - ex * t) ** 2 + (y - p[1] - ey * t) ** 2;
        if (r2 > 40) continue;
        thin = Math.max(thin, d * Math.exp(-r2 / 1.5));
        wide = Math.max(wide, d * Math.exp(-r2 / 9));
      }
      h -= thin * 1.15 + wide * 1.4;
      // 前の ふちの うしろの 4つの こぶ（まんなかの 2つが 広い）。うしろは 平らな 面に つづき、前だけ だんに なって おちる（まるく もり上げると じゅずに 見える）
      const au = Math.abs(u);
      const bump = Math.max(0, 1 - ((au - 0.15) / 0.135) ** 2, 1 - ((au - 0.405) / 0.105) ** 2);
      const crest = 0.75 + 0.045 * Math.sqrt(bump) - 0.025 * step(0.27, 0.32, au);
      const lobe = 1 - step(0.5, 0.58, au);
      const drop = step(crest - 0.02, crest + 0.055, v);
      h += lobe * (0.45 * bump * Math.exp(-(((v - crest + 0.06) / 0.07) ** 2)) - (0.8 + 0.75 * bump) * drop);
      // 前の ふちは ひさしの ように すこし そり上がる
      h += 0.5 * step(0.93, 1, v) * lobe;
      // ぬれた 皮の ごく こまかい しわ
      h += (noise(x * 0.2 + 7, y * 0.3 + 3) - 0.5) * 0.6 + (noise(x * 0.42, y * 0.6 + 11) - 0.5) * 0.4;
      H.push(h);
      // 色の むら（くすんだ オリーブ ↔ こげちゃ）
      // こぶの かたは 光を うけ、だんの すぐ 下は ちゃいろく しずむ
      const step4 = lobe * bump * (0.2 * Math.exp(-(((v - crest + 0.065) / 0.05) ** 2)) - 0.1 * Math.exp(-(((v - crest - 0.05) / 0.035) ** 2)));
      C.push((noise(x * 0.13 + 3, y * 0.2 + 9) - 0.5) * 0.2 - thin * 0.1 + step4);
    }
  }
  const ramp = [[30, 19, 12], [58, 43, 29], [92, 72, 48], [122, 100, 70], [160, 137, 101], [214, 198, 164]];
  const rows = [];
  const N = NX + 1;
  for (let j = 0; j < NY; j++) {
    const stops = [];
    for (let i = 0; i < NX; i++) {
      const at = i + j * N;
      const gx = (H[at + 1] - H[at]) / DX;
      const gy = (H[at + N] - H[at]) / DY;
      const x = (X0 + i * DX) / 37;
      const y = (Y0 + j * DY + 37) / 38;
      // 大きな まるみ: まんなかの うしろよりが 明るく、わきと うしろの ふちは しずむ
      const body = 0.49 + 0.16 * Math.exp(-(((x + 0.18) / 0.55) ** 2) - ((y - 0.42) / 0.34) ** 2) - 0.16 * Math.abs(x) ** 3 - 0.2 * Math.max(0, 0.16 - y) / 0.16;
      const t = Math.min(1, Math.max(0, body + C[at] + gx * 0.22 + gy * 0.27)) * 4.999;
      const k = Math.floor(t);
      stops.push(ramp[k].map((c, q) => Math.round(mix(c, ramp[k + 1][q], t - k))));
    }
    // となりと なめらかに つながる 点は はぶく（グラデーションの 点を へらして はやく する）
    const keep = [];
    let last = 0;
    for (let i = 0; i < NX; i++) {
      const mid = i > 0 && i < NX - 1 && i - last < 4 && Math.abs(stops[i][0] - mix(stops[last][0], stops[i + 1][0], (i - last) / (i + 1 - last))) < 4.5;
      if (mid) continue;
      keep.push([i / (NX - 1), `rgb(${stops[i]})`]);
      last = i;
    }
    rows.push([Y0 + j * DY, keep]);
  }
  relief = { rows, x0: X0, x1: X0 + (NX - 1) * DX, dy: DY };
  return relief;
}

function drawShell(ctx) {
  shape(ctx, SHELL, '#5c482f', EDGE, 0.8);
  within(ctx, SHELL, () => {
    const R = shellRelief();
    for (const [y, stops] of R.rows) {
      const g = ctx.createLinearGradient(R.x0, 0, R.x1, 0);
      for (const [t, col] of stops) g.addColorStop(t, col);
      ctx.fillStyle = g;
      ctx.fillRect(R.x0, y, R.x1 - R.x0, R.dy + 0.12);
    }
    // みぞの 底の ほそい かげ（はしを ほそく した 形。同じ 太さの 線だと くだに 見える）
    const cut = [];
    for (const s of [-1, 1]) {
      for (const [l, d] of GROOVES) {
        const c = resample(l, 11).map(([u, v]) => top3(u * s, v));
        const rib = (k) => c.map(([x, y], i) => {
          const p = c[Math.max(0, i - 1)];
          const q = c[Math.min(10, i + 1)];
          const m = (k * 0.42 * d * Math.sin((PI * (i + 0.3)) / 10.6)) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1);
          return [x - (q[1] - p[1]) * m, y + (q[0] - p[0]) * m];
        });
        cut.push([...rib(1), ...rib(-1).reverse()]);
      }
    }
    ctx.fillStyle = 'rgba(24,14,8,0.34)';
    ctx.beginPath();
    for (const c of cut) {
      ctx.moveTo(c[0][0], c[0][1]);
      for (let i = 1; i < c.length; i++) ctx.lineTo(c[i][0], c[i][1]);
      ctx.closePath();
    }
    ctx.fill();
    // ふちの まるみ
    soft(ctx, [[-40, -6], [-37, -16], [-35.6, -26], [-30, -33.6], [-20, -36], [0, -36.8], [20, -36], [30, -33.6], [35.6, -26], [37, -16], [40, -6]], '14,8,4', 0.5, 7, 4);
    // ざらざらの はだ（1つずつ ぬると おそいので、まとめて ぬる）
    const tr = seeded(91);
    const grit = [[], []];
    for (let k = 0; k < 240; k++) {
      const [x, y] = top3(tr() * 2 - 1, tr());
      grit[k % 2].push([x, y, 0.15 + tr() * 0.18]);
    }
    specks(ctx, grit[0], 'rgba(20,11,6,0.4)');
    specks(ctx, grit[1], 'rgba(240,216,176,0.36)');
  });
  // ぬれた 大きな つや 1つ（こぶごとに 光らせると じゅずに 見える）
  gloss(ctx, SHELL, -12, -25, 20, 0.16);
  shape(ctx, SHELL, null, EDGE, 0.8);
  // 目の 外がわの とがりの うすい へり
  for (const s of [-1, 1]) lines(ctx, [[[36.2 * s, -15.4], [38 * s, -11.2], [39.5 * s, -6.6]]], 'rgba(204,160,122,0.5)', 0.7);
  lines(ctx, [[[-19.6, -1.6], [-15, -0.1], [-9, 0.4], [-4, 0.3], [0, -0.4], [4, 0.3], [9, 0.4], [15, -0.1], [19.6, -1.6]]], 'rgba(206,168,122,0.45)', 0.6);
}

const kurobenkeiCrab = {
  group: 'crab', level: 2, similar: ['mittenCrab', 'redClawCrab', 'crayfish'],
  box: [-117, -73, 112, 63],
  draw(ctx) {
    const rnd = seeded(20542);
    const near = ['#94724e', '#6b4d33', '#33211a', '#523a28'];
    const far = ['#7c5d40', '#5a402b', '#2b1c15', '#452f21'];
    // あるく あし 4つい（うしろ → 前）。ひざを 高く 上げ、先は 地面へ おりる。まんなかの 2ついが いちばん 長い（写真の 標本）。左右の すがたは わざと ちがえる
    const legs = [
      [[[-26, -28], [-49, -53], [-60, -58], [-80, -59], [-93, -51]], 12.5, far],
      [[[27, -28], [50, -55], [61.4, -58.6], [80, -52], [91, -40]], 12.5, far],
      [[[-29, -20], [-68, -40.5], [-81.6, -40], [-104, -23], [-110.6, -1]], 15.5, far],
      [[[29, -20], [73, -40], [85.4, -36], [102.6, -14], [105, 9]], 15.5, far],
      [[[-30, -12], [-73, -14], [-85.6, -7], [-102, 18], [-102.6, 43]], 15.5, near],
      [[[30, -12], [72.4, -13], [84.4, -5.4], [97.6, 20.4], [95, 45]], 15.5, near],
      [[[-30, -2], [-73, 12], [-81, 21.6], [-86, 43], [-79, 59]], 12.5, near],
      [[[30, -2], [72.4, 11], [79, 20.8], [80.4, 42], [70.6, 57]], 12.5, near],
    ];
    const meri = legs.map(([J, w, tone]) => walkLeg(ctx, J, w, tone, rnd));
    // からだの 下に 入る つけねの かげ
    for (const p of meri) {
      within(ctx, p, () => {
        const s = p[0][0] < 0 ? -1 : 1;
        ctx.fillStyle = lgrad(ctx, 32 * s, 0, 50 * s, 0, ['rgba(8,4,2,0.75)', 'rgba(8,4,2,0.28)', 'rgba(8,4,2,0)']);
        ctx.fillRect(s < 0 ? -52 : 20, -50, 32, 70);
      });
    }
    // はさみの うで（長節）: からだと 手くびの ふしの あいだに くらく のぞく
    for (const s of [-1, 1]) {
      const arm = [[26 * s, -8], [40 * s, -11], [53 * s, -10], [55 * s, 6], [44 * s, 14], [28 * s, 12]];
      shape(ctx, arm, lgrad(ctx, 0, -10, 0, 12, ['#4c332a', '#33201b', '#1c100d']), EDGE, 0.6);
    }
    // 顔（こうらの 下の 前の かべ）
    shape(ctx, FACE, lgrad(ctx, 0, -8, 0, 22, ['#1c110d', '#33211b', '#49322a', '#2b1a15']), EDGE, 0.6);
    within(ctx, FACE, () => {
      // 目の くぼみの 下の ふち: こうらに そって よこへ つづく ひくい 土手。ぬれた 光を とびとびに おく（きれいな 線で ひくと 口に 見える）
      for (const s of [-1, 1]) {
        soft(ctx, [[37 * s, -2], [30 * s, 2.6], [21 * s, 5.4], [11 * s, 7.4], [3 * s, 8]], '132,94,76', 0.42, 2.8, 3);
        soft(ctx, [[36 * s, 2.6], [29 * s, 6.4], [21 * s, 9], [12 * s, 11], [4 * s, 12]], '6,3,2', 0.6, 5, 3);
      }
      const wet = [];
      for (let k = 0; k < 34; k++) {
        const x = (rnd() * 2 - 1) * 35;
        const y = 5.4 - (x / 35) ** 2 * 7 + (rnd() - 0.5) * 5;
        const n = 0.1 + rnd() ** 2 * 0.9;
        wet.push([[x, y], [x + n, y - (x / 35) * n * 0.5]]);
      }
      lines(ctx, wet, 'rgba(222,208,198,0.4)', 0.42);
      // 口の ふた（顎脚）2まい: あいだに ひし形の すきま
      for (const s of [-1, 1]) {
        const lid = [[1 * s, 8.4, 1], [6 * s, 7.4], [10 * s, 9.4], [10.4 * s, 14.4], [8 * s, 20.4], [1.4 * s, 22, 1], [2.4 * s, 18.6], [4 * s, 14.4, 1], [2.6 * s, 11]];
        shape(ctx, lid, lgrad(ctx, 0, 6, 0, 22, ['#4a342b', '#443027', '#2a1914']), 'rgba(12,6,4,0.7)', 0.4);
        soft(ctx, [[8.4 * s, 10], [9 * s, 14], [7.4 * s, 19]], '200,164,130', 0.1, 2.4, 2);
        // 口の ふたの うちがわの ななめの 毛の すじ（ベンケイガニの なかまの しるし）
        const comb = [];
        for (let k = 0; k < 9; k++) comb.push([[(4.2 + k * 0.62) * s, 13.6 - k * 0.55], [(3.2 + k * 0.62) * s, 15 - k * 0.5]]);
        lines(ctx, comb, 'rgba(206,176,136,0.26)', 0.4);
      }
      // ほほは おくへ 引っこんで くらく なる
      for (const s of [-1, 1]) haze(ctx, 30 * s, 5, 11, 6, '6,3,2', 0.5);
      // こうらの 前の ふちが おとす かげ
      soft(ctx, [[-24, -6], [-20, -1], [-12, 1.4], [-6, 2], [0, 1.6], [6, 2], [12, 1.4], [20, -1], [24, -6]], '0,0,0', 0.7, 9, 4);
    });
    // 目の くぼみ: こうらの 前の ふちの 下の くらい みぞ
    for (const s of [-1, 1]) soft(ctx, [[23 * s, -3], [33 * s, -7]], '6,3,2', 0.9, 9, 3);
    drawShell(ctx);
    // 目: 丸い ひとみは ない。くすんだ オリーブきいろの かどまるの 玉が、みじかい えの 先に のる（ひとみを かくと ネコや ヘビの 目に 見える）
    for (const [s, tx, ty] of EYES) {
      const E = (list) => list.map(([a, b, k]) => {
        // a = 目 → えの つけね（内がわの 下）の むき、b = それに 直角（外がわの 下が ＋）
        const q = [tx + s * (-0.74 * a + 0.67 * b), ty + 0.67 * a + 0.74 * b];
        return k ? [...q, 1] : q;
      });
      const ball = ell(tx, ty, 3.5, 5.1, 20, 0.5 * s);
      // こうらの くぼみの おく
      soft(ctx, E([[8, -2.6], [2, -4], [-3, -3]]), '10,6,4', 0.6, 2.6, 2);
      shape(ctx, ball, rgrad(ctx, tx - 1, ty - 2, 7, ['#c2b793', '#a09266', '#75673f', '#3b2e1c']), EDGE, 0.55);
      within(ctx, ball, () => haze(ctx, tx + 0.9 * s, ty + 1, 2.6, 3.6, '34,23,12', 0.5));
      haze(ctx, tx - 1, ty - 2.4, 1.3, 1.5, '255,255,246', 0.7);
      // え: 目の 玉の 下と 内がわを つつみ、こうらの 前の ふちの わきから 出る（つつまないと、玉を こうらに はりつけた ように 見える）
      const cup = E([[10.6, -1.2], [6.4, -2.6], [2, -4.1], [2.4, -1.8], [2.9, 0.4], [2.3, 2.5], [0.8, 4.2], [5, 3.7], [10.4, 1.6]]);
      const [p, q] = E([[2, 0], [9.4, 0]]);
      // つけねへ いくほど くらく して、こうらの 下へ 入りこませる（りんかくも つけねは とじない）
      shape(ctx, cup, lgrad(ctx, p[0], p[1], q[0], q[1], ['#765a54', '#553d3c', '#33221f', '#1c110d']), null);
      stroke(ctx, E([[6.4, -2.6], [2, -4.1], [2.4, -1.8], [2.9, 0.4], [2.3, 2.5], [0.8, 4.2], [5, 3.7]]), EDGE, 0.5);
      stroke(ctx, E([[3.3, -2.8], [3.7, -1], [3.9, 0.6], [3.3, 2.6]]), 'rgba(196,158,132,0.5)', 0.6);
    }
    // はさみ: 左右 おなじ 大きさ（この カニの しるし）。かたむきと ひらきだけ すこし ちがえる
    const place = (ox, oy, ang, k, s) => {
      const c = Math.cos(ang) * k;
      const n = Math.sin(ang) * k;
      return (p) => {
        const x = ox + (p[0] * c - p[1] * n) * s;
        const y = oy + p[0] * n + p[1] * c;
        return p.length > 2 ? [x, y, p[2]] : [x, y];
      };
    };
    // 手くびの ふしの ふち（右はんぶんの むき。s で うらがえす）
    const at = (s, dy, list) => list.map((p) => [p[0] * s, p[1] + dy, ...p.slice(2)]);
    for (const [s, dy, ang, open, seed] of [[-1, 0, 0.3, 0.22, 301], [1, -1.4, 0.26, 0.17, 402]]) {
      const inner = at(s, dy, [[45, -13], [41.6, -8.6], [40.4, -2], [39.2, 5]]);
      const under = at(s, dy, [[69.4, 7], [62, 12.8], [53, 15.6], [47.4, 11.4], [39.6, 6]]);
      bigClaw(ctx, place(67 * s, 20 + dy, ang, 1.03, -s), open, under, seed);
      wrist(ctx, at(s, dy, [[69.8, 6], [68.6, -1], [62.6, -9.4], [53, -14.4], [45.6, -14, 0], [41.8, -9], [40.4, -2], [38.6, 6.2, 1], [44, 8.6], [48, 12], [53, 15.8], [61, 13.2]]), seed + 210, inner, under);
    }
  },
};

export const SPECIES = { kurobenkeiCrab };
// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。3つめの 値 ＝ 番号を 出す がわ: -1 左・1 右）
export const MARK_POINTS = {
  kurobenkeiCrab: [[-56, 36, -1], [34, -25, 1], [-92, -32, -1]],
};
for (const [id, sp] of Object.entries(SPECIES)) sp.marks = MARK_POINTS[id];
