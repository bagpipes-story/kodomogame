// catalog/fresh16.js — たんすいの ずかん画（v0.54.0 で 足す 20種の うち 5種: ブラックゴースト・ムベンガ・ブラインドケーブカラシン・キノボリウオ・ドクターフィッシュ）
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は うみの sea.js（fin・eye）と、この ファイルの はじめの 部品。
// きまりは sea.js の 先頭と 同じ（りんかくは 種類ごとに せなかと おなかの 点を 手で 決める・ひれは つけねを ふとく からだに かさねる・目は 自然に）。
// 5種とも まず かげ（シルエット）で 分かれる ように した:
//   ブラックゴースト＝まっすぐな うすい ナイフの 形と、下に たれて なみうつ しりびれ（デンキウナギは まがった ふとい つつ）／
//   ムベンガ＝ななめ 上へ すすむ 角ばった 頭と、口さきの 前へ つきでる とがった は・高い せびれ・ふかく われた おびれ／
//   ブラインドケーブカラシン＝すこし へこんだ ひたいと もりあがった うなじ・まんなかの せびれと 小さな あぶらびれ。下に ひくい 石（2まいめは 川の すがた）／
//   キノボリウオ＝前を もちあげて、ひらいた えらぶたを つっぱって あるく（2まいめは およぐ すがた）／
//   ドクターフィッシュ＝左上から のびる ひらいた 手（5本ゆび）と、あつまる 3びき（2まいめは 1ぴきの よこ顔）
// たしかめ方: 5種とも 文の 資料だけ（写真の サイトは この ときも 開けなかった）。数字は 種類ごとの コメントに 書いた。写真と まだ くらべて いない

import { PI, ell, shape, stroke, disc, oval, within, lgrad, rgrad, seeded, resample, snake, bbox } from '../draw.js';
import { fin, eye } from './sea.js';

// ---------- 部品（この ファイルだけ） ----------

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];

// 折れ線の 上で x に あたる y
function lineY(line, x) {
  for (let i = 0; i < line.length - 1; i++) if (x >= line[i][0] && x <= line[i + 1][0]) return lerp(line[i][1], line[i + 1][1], (x - line[i][0]) / (line[i + 1][0] - line[i][0] || 1));
  return x < line[0][0] ? line[0][1] : line[line.length - 1][1];
}

// 色の ならび [[v, '#rrggbb'], …] から、v（0〜1）の 色を 作る（だんだんの しまに 見えない ように、こまかく 分けて ぬる ため）
function ramp(stops) {
  const list = stops.map(([v, h]) => [v, [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))]);
  return (v) => {
    let i = 0;
    while (i < list.length - 2 && v > list[i + 1][0]) i++;
    const t = Math.max(0, Math.min(1, (v - list[i][0]) / (list[i + 1][0] - list[i][0])));
    return `rgb(${[0, 1, 2].map((k) => Math.round(lerp(list[i][1][k], list[i + 1][1][k], t))).join(',')})`;
  };
}

// むき 1: まっすぐ かたむける（ang ラジアン。＋で 左の あたまが 上がる）・大きさ s・ずらし。ctx は まわさない きまりなので 点を 自分で まわす
function tilt(ang = 0, s = 1, ox = 0, oy = 0) {
  const c = Math.cos(ang) * s;
  const n = Math.sin(ang) * s;
  return Object.assign((x, y) => [ox + x * c - y * n, oy + x * n + y * c], { s, ang });
}
// むき 2: せぼねの 線に そって まげる（a = 線の はじまりの x、b = おわりの x。線の 外は まっすぐ のばす）
function bent(spine, a, b, n = 70) {
  const c = resample(spine, n);
  const dir = (j) => {
    const p = c[Math.max(0, j - 2)];
    const q = c[Math.min(n - 1, j + 2)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  const step = (b - a) / (n - 1);
  return Object.assign((x, y) => {
    const f = (x - a) / step;
    const i = Math.max(0, Math.min(n - 2, Math.floor(f)));
    const k = f - i;
    const t = mix(dir(i), dir(i + 1), Math.max(0, Math.min(1, k)));
    const p = mix(c[i], c[i + 1], k);
    return [p[0] - t[1] * y, p[1] + t[0] * y];
  }, { s: 1 });
}

// さかなの 骨組み。T.top・T.bot = 口先 → おの つけね（どちらも x の 小さい ほうから）、T.jaw = 口の 切れこみ（ある ときだけ。下あご → 口の かど → 上あご）。
// at(x, v) = からだの 上の 場所（v: 0 せなか 〜 1 おなか）。もようも うろこも この 場所で 決めるので、からだの まるみに そう
function rig(T, pt) {
  const topY = (x) => lineY(T.top, x);
  const botY = (x) => lineY(T.bot, x);
  const P = (list) => list.map((p) => (p.length > 2 ? [...pt(p[0], p[1]), p[2]] : pt(p[0], p[1])));
  const at = (x, v) => pt(x, lerp(topY(x), botY(x), v));
  const x0 = Math.min(T.top[0][0], T.bot[0][0]);
  const x1 = T.top[T.top.length - 1][0];
  const V = (list) => list.map(([x, v]) => at(x, v));
  // rim = おの つけねを あけた りんかくの 線（つけねに たての 線が あると、おびれを さしこんだ ように 見える）
  const apart = (p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.05;
  // cut(d) = おの つけねから d より 手前の 点までで とめた りんかくの 線
  const till = (line, d) => line.filter(([x]) => x < x1 - d);
  const cut = (d) => P([...till(T.bot, d).reverse(), ...(T.jaw ?? []), ...till(T.top, d)].filter(apart));
  const rim = P([...T.bot.slice().reverse(), ...(T.jaw ?? []), ...T.top].filter(apart));
  return { T, pt, P, V, at, topY, botY, x0, x1, s: pt.s, till, cut, rim, body: rim.map((p, i) => (i && i < rim.length - 1 ? p : [p[0], p[1], 1])) }; // つけねの 上下は 角に（まるく つなぐと りんかくの 外へ ふくらむ）
}
// おの つけねの はだを おびれの 上へ のばして、すこしずつ きえさせる（からだと 同じ 色の だんだんを こまかく 重ねるので、つけねに たての さかいが 出ない）
function skinTail(ctx, R, tail, stops, len = 13, n = 14) {
  const x1 = R.x1;
  const [t, b] = [R.topY(x1), R.botY(x1)];
  const color = ramp(stops);
  const p = R.pt(x1, t - 1.4);
  const q = R.pt(x1, b + 1.4);
  const half = Math.max(...tail.filter(([x]) => x < x1 + len + 3).map(([, y]) => Math.abs(y))) + 2;
  within(ctx, R.P([[x1 - 0.7, t, 1], ...tail.filter(([x]) => x > x1 - 0.1), [x1 - 0.7, b, 1]]), () => {
    ctx.save();
    ctx.fillStyle = lgrad(ctx, p[0], p[1], q[0], q[1], [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => color(k / 8)));
    for (let k = 1; k <= n; k++) {
      const x = x1 + len * (k / n);
      ctx.globalAlpha = lerp(0.42, 0.05, k / n); // 外がわほど うすく（こい まま 止めると すじに 見える）
      ctx.beginPath();
      R.P([[x1 - 0.7, -half], [x, -half], [x, half], [x1 - 0.7, half]]).forEach(([a, c], i) => (i ? ctx.lineTo(a, c) : ctx.moveTo(a, c)));
      ctx.fill();
    }
    ctx.restore();
  });
}
// 点の ならび a → b を、trace と 同じ なめらかな 曲がりで こまかく たどる（z・c = その 前と 次の 点）
const glide = (z, a, b, c) => [0, 0.2, 0.4, 0.6, 0.8].map((t) => [0, 1].map((i) => {
  const [m, n] = [(b[i] - z[i]) / 2, (c[i] - a[i]) / 2];
  const [t2, t3] = [t * t, t * t * t];
  return a[i] * (2 * t3 - 3 * t2 + 1) + m * (t3 - 2 * t2 + t) + b[i] * (3 * t2 - 2 * t3) + n * (t3 - t2);
}));
// りんかくの 線: おの つけねでは だんだん ほそく して、おびれ（tail）の ふちへ ながしこむ。
// まるい はしで 止めると、おびれに 棒を さしこんだ ように 見える
function rimLine(ctx, R, color, w, tail) {
  stroke(ctx, R.cut(5), color, w);
  for (const [line, t] of [[R.T.top, tail], [R.T.bot, tail.slice().reverse()]]) {
    const from = R.till(line, 5).pop();
    const root = line[line.length - 1];
    const out = [...glide(t[0], t[1], t[2], t[3]), ...glide(t[1], t[2], t[3], t[4])].filter(([x]) => x > R.x1 + 0.6 && x < R.x1 + 8);
    shape(ctx, snake(R.P([from, ...line.filter(([x]) => x > from[0] && x < R.x1 - 0.5), [root[0] - 0.8, root[1]], ...out]), [w, w * 0.95, w * 0.75, w * 0.5, 0.2], 22).outline, color);
  }
}

// はだ: せなか → おなかの 色を、からだの 形に そった こまかい 帯で ぬる
function paintSkin(ctx, R, stops, n = 26) {
  const color = ramp(stops);
  const xs = [];
  for (let i = 0; i <= 20; i++) xs.push(lerp(R.x0 - 2, R.x1 + 2, i / 20));
  const row = (v) => xs.map((x) => R.pt(x, lerp(R.topY(x) - 1.4, R.botY(x) + 1.4, v)));
  const low = row(1.05).reverse();
  for (let k = 0; k < n; k++) {
    ctx.beginPath();
    [...row(k ? k / n : -0.05), ...low].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = color((k + 0.5) / n);
    ctx.fill();
  }
}

// まるみ: ふちへ むかって すこしずつ くらく（さかいの 線が 見えない ように こまかく 重ねる）
function rimShade(ctx, R, rgb = '0,0,0', a = 0.035, w = 12) {
  [1, 0.78, 0.6, 0.44, 0.3, 0.18].forEach((k, i) => stroke(ctx, R.cut(w * k * 0.5 + 3 - i * 0.6), `rgba(${rgb},${a})`, w * k * R.s)); // おの つけねの 手前で 1つずつ 止める（そろえると たての さかいに なる）
}

// うろこ: からだに そって ならび、おへ むかって 小さく なる。rows = 上下に 何れつ、from〜to = x の はんい、ok(x, v) = 描く 場所
function scaleRows(ctx, R, { rows = 12, from, to, color, light = null, width = 0.4, wide = 1.05, ok = null, tint = null, seed = 1, fadeIn = 0, fadeOut = 0 }) {
  // fadeIn・fadeOut = はじめと おわりの この 長さで うろこを だんだん こく・うすく（きゅうに はじまると 切りばりの 線に 見える）
  const xs = [from];
  while (xs[xs.length - 1] < to) {
    const x = xs[xs.length - 1];
    xs.push(x + Math.max(0.9, ((R.botY(x) - R.topY(x)) / rows) * wide));
  }
  const list = [];
  for (let r = 0; r <= rows; r++) {
    for (let i = 0; i < xs.length - 1; i++) {
      const x = r % 2 ? (xs[i] + xs[i + 1]) / 2 : xs[i];
      const v = r / rows;
      if (ok && !ok(x, v)) continue;
      const h = (R.botY(x) - R.topY(x)) / rows;
      const p = R.at(x, v);
      const q = R.at(x + 1, v);
      const k = Math.min(1, fadeIn ? (x - from + 1) / fadeIn : 1, fadeOut ? (to - x) / fadeOut : 1);
      const lv = Math.round(k * 5);
      if (lv > 0) list.push([p[0], p[1], h * R.s, Math.atan2(q[1] - p[1], q[0] - p[0]), lv]);
    }
  }
  if (tint) {
    // 1まいごとに 光りかたを かえる（ぜんぶ 同じ 明るさだと あみを かぶせた ように 見える）
    const rnd = seeded(seed);
    for (const col of tint) {
      ctx.beginPath();
      for (const [x, y, h, a, lv] of list) {
        if (rnd() > 0.32 || lv < 5) continue;
        const c = Math.cos(a) * h;
        const s = Math.sin(a) * h;
        ctx.moveTo(x + c * 0.1 + s * 0.95, y + s * 0.1 - c * 0.95);
        ctx.lineTo(x + c * 1.05, y + s * 1.05);
        ctx.lineTo(x + c * 0.1 - s * 0.95, y + s * 0.1 + c * 0.95);
        ctx.lineTo(x - c * 0.5, y - s * 0.5);
        ctx.closePath();
      }
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
  const pass = (style, w, k, da, dx) => [1, 2, 3, 4, 5].forEach((lv) => {
    const part = list.filter((l) => l[4] === lv);
    if (!part.length) return;
    ctx.save();
    ctx.globalAlpha = lv / 5;
    ctx.beginPath();
    for (const [x, y, h, a] of part) {
      const r = h * 1.02 * k;
      const cx = x + Math.cos(a) * h * dx;
      const cy = y + Math.sin(a) * h * dx;
      ctx.moveTo(cx + r * Math.cos(a - da), cy + r * Math.sin(a - da));
      ctx.arc(cx, cy, r, a - da, a + da);
    }
    ctx.strokeStyle = style;
    ctx.lineWidth = w * R.s;
    ctx.stroke();
    ctx.restore();
  });
  if (light) pass(light, width * 1.6, 0.86, 0.8, -0.06);
  pass(color, width, 1, 1.15, 0);
}

// ひれ（点は まっすぐな からだの 座標で 書き、むきは R に まかせる）
function rigFin(ctx, R, f, tone, edge) {
  fin(ctx, R.P(f.pts), f.tone ?? tone, f.edge === undefined ? edge : f.edge, { ...f, base: f.base ? R.P(f.base) : null, tip: f.tip ? R.P(f.tip) : null });
}

// からだの 手前に はえる むなびれ（よこから 見た おうぎ）。root = つけねの 上と 下、tips = ひれの 先を 上から 下へ。
// つけねには 線を ひかず、色も はだへ とけこませる（ぐるりと 線で かこむと、からだに のせた 葉っぱに 見える）。すじは ふちまで のばし、ふちは すじの あいだで すこしだけ へこませる
function fanFin(ctx, R, root, tips, tone, edge, ray, n = 11, dip = 0.015) { // dip = すじの あいだの へこみ（0 なら ふちも かども まるい）
  const [b, t] = [resample(root, n), resample(tips, n)];
  const rim = !dip ? t.slice(1, -1) : t.flatMap((p, i) => (i ? [mix(mix(t[i - 1], p, 0.5), mix(b[i - 1], b[i], 0.5), dip), p] : [p]));
  const [upper, lower] = [mix(root[0], t[0], 0.6), mix(root[root.length - 1], t[n - 1], 0.6)];
  const skin = R.P([...root, lower, ...rim.slice().reverse(), upper]);
  const [p, q] = [R.pt(...mix(root[0], root[root.length - 1], 0.5)), R.pt(...t[n >> 1])];
  // つけねの ところ（はじめの 3わり）で だんだん こく する
  shape(ctx, skin, lgrad(ctx, ...p, ...q, [`rgba(${tone[0]},0)`, `rgba(${tone[0]},0.72)`, ...[0, 1, 2, 3].map((k) => `rgba(${[0, 1, 2].map((c) => Math.round(lerp(tone[0][c], tone[1][c], k / 3)))},0.95)`), `rgba(${tone[1]},0.95)`, `rgba(${tone[2]},0.95)`]));
  within(ctx, skin, () => {
    lines(ctx, b.map((a, i) => R.P([mix(a, t[i], 0.12), mix(a, t[i], 0.58)])), ray, 0.46 * R.s);
    lines(ctx, b.flatMap((a, i) => [-1, 1].map((d) => R.P([mix(a, t[i], 0.58), mix(t[i], t[Math.max(0, Math.min(n - 1, i + d))], 0.27)]))), ray, 0.32 * R.s);
  });
  const line = R.P([mix(root[0], t[0], 0.16), upper, ...rim, lower, mix(root[root.length - 1], t[n - 1], 0.16)]);
  shape(ctx, snake(line, [0.05, 0.6 * R.s, ...Array(8).fill(0.62 * R.s), 0.6 * R.s, 0.05], 70).outline, edge);
}

// 線分を たくさん 1つの パスで 引く（1本ずつ stroke すると おそい）
function lines(ctx, list, color, width) {
  ctx.beginPath();
  for (const l of list) l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}
// 小さな 点を たくさん 1つの パスで
function discs(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}
// やわらかい 光や かげの すじ（両はしが ほそく、ふちが ぼける）
function soft(ctx, line, w, rgb, alpha, steps = 6) {
  for (let k = 1; k <= steps; k++) {
    const f = (k / steps) * w;
    shape(ctx, snake(line, [0.2, f * 0.8, f, f * 0.8, 0.2], 18).outline, `rgba(${rgb},${(alpha * 1.7) / steps})`);
  }
}
// ふちの ぼけた だ円の 光・かげ
function haze(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.72})`, `rgba(${rgb},${a * 0.26})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}
// 両はしが 細く きえる 線（まるい はしが のこると はりつけた 糸に 見える）
const taper = (ctx, pts, w, color, a = 0.05, b = 0.05) => shape(ctx, snake(pts, [a, w * 0.7, w, w, w * 0.7, b], 30).outline, color);

// ---------- ブラックゴースト（アプテロノートゥス・アルビフロンス） ----------
// 資料の 数字（文だけ）: いちばん ふかい ところは 全長の 16〜18%、あたまは 長さの 5.5〜6ぶんの1、しりびれは のどの 下から おの ほそい ところまで ひとつづき（すじ 170〜192本）。
// せびれも はらびれも ない。おびれは とても 小さい。白い わは しりびれの おわりと、おびれの つけねの 2つ。
// この 絵: 長さ 184・ふかさ 28.8（15.7%）。デンキウナギ（まがった つつ）と かげで 分かれる ように、まっすぐ・水平に。
// あたまは 先へ むかって ほそく する（まるく ふくらませて ひたいを 広く 白く すると、シャチや クジラの 子どもに 見える）。白い もようは せなかの 線に そう ほそい 帯
// まっくろに ぬりつぶすと 1まいの 板に 見えるので、わきに つめたい はいいろの 光を ぼかして 入れる
const GHOST_T = {
  top: [[-88, 2.4], [-87.6, -0.9], [-85, -4], [-79.4, -7], [-71, -9.7], [-61, -12], [-49, -13.6], [-35, -13.9], [-14, -12.4], [10, -9.6], [32, -6.7], [48, -4.4], [60, -2.7], [72, -1.9], [84, -1.6]],
  bot: [[-88, 2.4], [-86.2, 4.8], [-80.6, 7.4], [-72.4, 10.8], [-62, 13.6], [-50, 14.9], [-35, 14.4], [-13, 12], [11, 8.8], [33, 5.6], [48, 3.3], [60, 1.9], [72, 1.3], [84, 1.3]],
};
// しりびれ（なみうつ リボン）。t = 0（のど）〜 1（おの ほそい ところ）
const GHOST_FIN = { x0: -66, x1: 58, waves: 6.6 };
function ghostFin(t) {
  const x = lerp(GHOST_FIN.x0, GHOST_FIN.x1, t);
  const ph = t * PI * 2 * GHOST_FIN.waves + 0.6 + Math.sin(t * 5) * 0.5; // 間かくは すこし ふぞろい（同じ なみを ならべると ギザギザの かざりに 見える）
  const h = 14 * Math.min(1, t / 0.13) ** 0.85 * Math.min(1, (1 - t) / 0.3) ** 0.75 * (1 - t * 0.16);
  const y = lineY(GHOST_T.bot, x);
  return { root: [x, y - 1.6], edge: [x + 3.4 - Math.cos(ph) * 0.7, y + h * (0.84 + Math.sin(ph) * 0.24)], fold: Math.sin(ph), h }; // 下の ふちは まるい なみに（とがらせると コウモリの つばさに 見える）
}
const blackGhost = {
  group: 'electricEel', level: 2, similar: ['electricEel', 'elephantnose'],
  box: [-90, -17, 99, 31],
  draw(ctx) {
    const R = rig(GHOST_T, tilt());
    const edge = '#08090b';
    const r = seeded(5401);
    // しりびれ（からだの うしろから 出す。からだより すこし あかるい すみいろで、なみの 山と 谷が 見える ように）
    const N = 120;
    const F = [];
    for (let i = 0; i <= N; i++) F.push(ghostFin(i / N));
    const finPts = [...F.map((f) => f.root), ...F.map((f) => f.edge).reverse()];
    shape(ctx, finPts, '#363b43', '#14161a', 0.6);
    within(ctx, finPts, () => {
      for (let i = 0; i < N; i++) {
        const [a, b] = [F[i], F[i + 1]];
        const v = a.fold;
        ctx.beginPath();
        [a.root, b.root, b.edge, a.edge].forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = v > 0 ? `rgba(168,182,200,${(v * 0.34).toFixed(3)})` : `rgba(0,0,0,${(-v * 0.5).toFixed(3)})`;
        ctx.fill();
      }
      lines(ctx, F.map((f) => [f.root, f.edge]), 'rgba(6,8,10,0.5)', 0.3); // こまかい すじ
      for (const [w, a] of [[9, 0.12], [6, 0.16], [3.4, 0.2]]) stroke(ctx, F.map((f) => f.root), `rgba(6,7,9,${a})`, w); // つけねは からだの かげ
      stroke(ctx, F.map((f) => f.edge), 'rgba(196,208,222,0.4)', 0.9);
    });
    // おびれ（とても 小さい へらの 形）
    // つけねは おの ほそさの まま はじめて、すこしずつ ひろげ、先は ほそく とじる 葉の 形（先を まるく 太く すると、筆の 柄や ナイフの にぎりに 見える）
    const tail = [[79, -1.7], [83, -1.7], [86.4, -2.2], [89.6, -2.7], [92.8, -2.5], [95.9, -1.7], [97.6, -0.2], [96.2, 1.4], [93.2, 2.2], [90, 2.5], [86.8, 2], [83, 1.4], [79, 1.3]];
    shape(ctx, tail, '#363c45', edge, 0.45);
    lines(ctx, [-2, -1, 0, 1, 2].map((k) => [[84, k * 0.45 - 0.1], [90, k * 0.95 - 0.1], [96.2 - Math.abs(k) * 1.1, k * 0.75 - 0.1]]), 'rgba(10,12,14,0.55)', 0.35);
    // からだ
    within(ctx, R.body, () => {
      paintSkin(ctx, R, [[0, '#3d424b'], [0.14, '#282c32'], [0.34, '#17191d'], [0.6, '#0e0f12'], [0.82, '#15171a'], [1, '#262a30']]);
      // わきの つめたい 光（ビロードの ように ぼんやり）
      soft(ctx, R.V([[-60, 0.3], [-36, 0.26], [-8, 0.28], [22, 0.32], [50, 0.38]]), 6.4, '150,168,194', 0.2, 8);
      soft(ctx, R.V([[-56, 0.22], [-34, 0.19], [-10, 0.2], [14, 0.24]]), 2.2, '196,212,232', 0.2, 5);
      soft(ctx, R.V([[-52, 0.84], [-24, 0.85], [10, 0.85], [40, 0.82]]), 3, '130,146,168', 0.16, 6);
      // きんにくの うすい すじ（く の 字。うすく しないと ほねに 見える）
      const seg = [];
      for (let x = -46; x < 52; x += 3.4) seg.push(R.V([[x + 1.8, 0.12], [x - 0.6, 0.42], [x + 1.6, 0.68], [x + 4.4, 0.94]]));
      lines(ctx, seg, 'rgba(150,164,184,0.09)', 0.5);
      // こまかい うろこの つぶ
      const g = [];
      for (let i = 0; i < 420; i++) g.push([...R.at(-54 + r() * 120, 0.06 + r() * 0.88), 0.22 + r() * 0.2]);
      discs(ctx, g, 'rgba(170,184,204,0.13)');
      // あたまの まるみ
      haze(ctx, -70, 2.6, 12, 6.4, '150,166,188', 0.34);
      soft(ctx, [[-83, 6], [-74, 9], [-64, 11.6]], 2.4, '150,168,194', 0.26, 5); // あごの 下がわの うすい てり
      // えらの あな（みじかい たての すきま）
      soft(ctx, [[-59.6, -1], [-58, 3.6], [-59.4, 9]], 2.6, '0,0,0', 0.7, 4);
      taper(ctx, [[-60.6, -0.8], [-59.2, 3.8], [-60.6, 9]], 0.5, 'rgba(170,184,204,0.5)');
      // 白い わ 2つ（おの まるみに そって 少し まがる。ふちは すこし ふぞろい）
      const band = (x, w, j) => shape(ctx, [[x, -5], [x + 0.9, -1.6], [x + 0.5, 1.4], [x + 0.1, 5], [x + w - 0.3, 5], [x + w + 0.9 + j, 1.2], [x + w + 1, -1.4], [x + w, -5]], lgrad(ctx, 0, -3, 0, 2.6, ['#e9edf0', '#ffffff', '#ffffff', '#cfd6dc']));
      band(59, 6, 0.3);
      band(75.6, 5.2, -0.3);
    });
    rimShadeGhost(ctx, R);
    rimLine(ctx, R, edge, 0.7, tail);
    // はなさきから ひたいへ つづく 白い もよう。せなかの 線に そって だんだん ほそく（帯の はしを 切ると テープに 見える）。
    // りんかくの 黒い 線の 内がわに 置く（ふちに ぴったり 白を 置くと、白い カードの 上で ひたいが 切れて いる ように 見える）
    const blaze = [[-87, 2.4], [-86.6, -0.6], [-84.4, -3.2], [-79, -6.1], [-70.7, -8.8], [-60.8, -11], [-49, -12.6], [-35, -12.9], [-22, -12.3], [-35, -11.6], [-48, -10.7], [-59, -8.4], [-67.4, -5.2], [-74.4, -1.8], [-79, 0.8], [-82, 3.1]];
    shape(ctx, blaze, lgrad(ctx, -87, 0, -24, -12, ['#ffffff', '#fbfcfd', '#f3f5f7', 'rgba(226,231,236,0.8)', 'rgba(210,218,226,0)']));
    within(ctx, blaze, () => soft(ctx, [[-87.4, 2], [-86.4, -1.2], [-84, -3.8], [-78.6, -6.6], [-70.7, -9.2], [-60.9, -11.3]], 2, '96,116,140', 0.45, 5)); // ふちの うすい かげで まるく 見せる
    // 口（先の 下。目の 下まで とどく）
    taper(ctx, [[-87.3, 3.5], [-83.6, 4.4], [-79.4, 5.4], [-76, 5.8]], 0.75, '#000000');
    taper(ctx, [[-86, 4.6], [-82.6, 5.6], [-78.6, 6.6]], 0.55, 'rgba(180,194,214,0.6)');
    disc(ctx, -83.6, 0.6, 0.4, 'rgba(70,84,102,0.75)');
    // 目（とても 小さい。白い もようの すぐ 下）
    disc(ctx, -74.6, 0.6, 1.8, '#59626e', 'rgba(170,184,204,0.75)', 0.35);
    disc(ctx, -74.6, 0.6, 1.1, '#050506');
    disc(ctx, -75, 0.1, 0.38, 'rgba(255,255,255,0.85)');
    // むなびれ（小さく まるい）
    fin(ctx, [[-57.4, 3.6], [-52, 2.4], [-46.4, 3.6], [-42.6, 6.4], [-43, 9], [-47, 10.2], [-52.6, 9.6], [-57, 7.8]], ['#5a616b', '#3c424a', '#1e2126'], '#0c0d0f', { base: [[-57.2, 4], [-56.8, 7.6]], tip: [[-46.4, 3.8], [-42.6, 7.4], [-47.4, 10]], n: 11, ray: 'rgba(8,10,12,0.5)', shade: false });
  },
};
// くろい からだは ふちを くらく しても 見えないので、ぎゃくに せなかの ふちへ うすい 光を のせる
function rimShadeGhost(ctx, R) {
  within(ctx, R.body, () => {
    soft(ctx, R.V([[-44, 0.04], [-20, 0.045], [10, 0.05], [40, 0.07], [58, 0.1]]), 1.5, '190,204,224', 0.34, 4);
  });
}

// ---------- ムベンガ（ゴライアスタイガーフィッシュ） ----------
// 資料の 数字（文だけ）: 口先から おの つけねまでは ふかさの 4〜4.3ばい、いちばん ふかいのは せびれの すぐ 前。あたまは 長さの 1/4 で、うしろは からだと 同じ くらい ふかい。
//   うろこは よこに 53〜58まい。せびれは はらびれの ま上、あぶらびれは くろっぽい。おびれは したがわ だけ あかい。くろい しまは ほとんど ない。
// この 絵: からだ 156・ふかさ 38（4.1ばい）・あたま 40（0.26）。12度 ななめ 上へ、すこし S字に まげる。
// 作る じゅん: まず かげ（とがった 頭・前に たつ は・高い せびれ・ふかい ふたまた）だけで 分かる ように 点を 決めて、色と 光は あとから のせた
const MBENGA_T = {
  top: [[-85.8, -0.6], [-84.8, -2.5], [-81.2, -4.9], [-76, -7.4], [-69, -9.7], [-61, -12], [-54, -14.5], [-47, -17], [-39, -18.6], [-28, -19.4], [-14, -19.6], [-4, -18.8], [10, -16.4], [24, -13.3], [40, -9.6], [54, -6.7], [63, -5.6], [70, -5.8]],
  bot: [[-86, 7.2], [-85.2, 8.9], [-82, 11.1], [-77, 13.1], [-70, 15.1], [-61, 16.7], [-47, 17.6], [-34, 18.2], [-20, 18.5], [-6, 17.9], [10, 15.9], [26, 12.6], [40, 9.2], [54, 6.5], [63, 5.5], [70, 5.7]],
  jaw: [[-85, 6.3], [-79.6, 6.9], [-73, 8.4], [-67.4, 10], [-64, 10.6], [-66, 8.2], [-70.6, 4.4], [-77, 1.3], [-82.4, 0.2], [-85, 0.2]],
};
// せぼね: あたまは 上むき、せなかの まんなかは しずんで、おの 手前で もどる（まっすぐだと 標本に 見える）
const MBENGA_AT = bent([[-84.6, -17], [-64, -13.2], [-44, -8.8], [-22, -4], [0, 1.2], [22, 6.4], [40, 10.2], [55, 12.6], [69.4, 13.9]], -86, 70);
const MBENGA_SKIN = [[0, '#3f463a'], [0.08, '#535d50'], [0.17, '#737f78'], [0.26, '#9ca8a7'], [0.35, '#cfd6d6'], [0.42, '#eaeeee'], [0.53, '#d5dddf'], [0.66, '#e1e6e7'], [0.82, '#f6f6f2'], [0.93, '#e9ecec'], [1, '#c5cfd2']];
// えらぶたの うしろの ふち
const MBENGA_GILL = [[-52, -14.9], [-47.8, -10], [-45.6, -2.6], [-46.2, 5], [-50.2, 12], [-58, 17]];
// は: [ねもと x, y, 先 x, y, ねもとの はばの 半分, そり]。上の は は 下あごの 外へ、下の は は 上あごの 外へ、両手の ゆびの ように かわりばんこに かさなる。
// 前ほど 大きく、長さも かたむきも ふぞろい。いちばん 前の 下の は だけは 鼻さきの 前に たつ（かげに した とき、ここで は と 口が 分かる）
const MBENGA_UP = [[-81.4, -0.4, -83.6, 11.9, 1.32, -0.7], [-75.3, 1.2, -75.2, 11.8, 1.36, -0.55], [-71.2, 3.4, -71.3, 11.6, 1.02, -0.4], [-68.1, 5.6, -67.7, 12.9, 0.9, -0.3], [-65.9, 7.6, -65.8, 12, 0.6, -0.2], [-64.4, 9.2, -63.9, 12.7, 0.5, -0.1]];
const MBENGA_LOW = [[-84.1, 7.9, -88.9, -1.9, 1.4, -1], [-78.2, 7.9, -79, -2.2, 1.3, -0.5], [-73.2, 9.2, -73.2, 1.2, 1.12, -0.4], [-69.7, 10.2, -69.2, 3.4, 0.86, -0.3], [-66.9, 10.8, -67.1, 6.5, 0.62, -0.15]];
// は 1本の 形。円すいを すこし 前へ そらせる（まっすぐな 三角を ならべると くしに 見える）
const mbengaFang = ([x, y, tx, ty, w, bow]) => {
  const m = (k, side) => [lerp(x, tx, k) + bow * Math.sin(k * PI) + side * w * (1 - k ** 1.5), lerp(y, ty, k)];
  return [[...m(0, -1), 1], m(0.3, -1), m(0.66, -1), [tx, ty, 1], m(0.66, 1), m(0.3, 1), [...m(0, 1), 1]];
};
function mbengaTeeth(ctx, R) {
  // は の かげは あごの 上だけに おとす（すきまにも おとすと、かげの 絵で すきまが うまって は が きえる）
  within(ctx, R.body, () => {
    for (const q of [...MBENGA_LOW, ...MBENGA_UP]) {
      shape(ctx, R.P(mbengaFang(q).map(([x, y, c]) => [x + 0.6, y + 0.3, c])), 'rgba(22,28,30,0.34)');
      oval(ctx, ...R.pt(q[0], q[1] + (q[3] > q[1] ? 0.3 : -0.3)), q[4] * 1.45, q[4] * 0.95, 'rgba(48,46,46,0.32)'); // は の たつ くぼみ
    }
  });
  for (const q of [...MBENGA_LOW, ...MBENGA_UP]) {
    const [x, y, tx, ty, w, bow] = q;
    const p = mbengaFang(q);
    // ねもとは はぐきの かげへ とけ（ここを くっきり きると さしこんだ くぎに 見える）、ぞうげ色 → 白
    shape(ctx, R.P(p), lgrad(ctx, ...R.pt(x, y), ...R.pt(tx, ty), ['rgba(166,162,150,0.35)', '#d0c9b4', '#e6dfca', '#f3efe2', '#fbfaf4', '#ffffff', '#ffffff', '#eef3f5']));
    const m = (k, s) => [lerp(x, tx, k) + bow * Math.sin(k * PI) + s * w * (1 - k ** 1.5), lerp(y, ty, k)];
    shape(ctx, R.P([[...m(0.08, 0.25), 1], m(0.4, 0.3), [tx, ty, 1], m(0.4, 0.95), [...m(0.08, 0.95), 1]]), 'rgba(104,112,112,0.36)'); // うしろがわの かげで まるく
    stroke(ctx, R.P([m(0.06, -1), ...p.slice(1, -1), m(0.06, 1)]), '#4a5354', 0.27); // ねもとの 線は ひかない（四角く とじると はりつけた 板に 見える）
  }
}
// ひれ: うすい まくに こまかい すじ。つけねは こく、先は すける。lead = 前の ふち（つけね → 先）、tips = うしろの ふち（先 → つけね）。
// うしろの ふちは すじの あいだで すこし へこみ、すじの 長さも ふぞろい（定規で きった ふちは おりがみに 見える）
function mbengaFin(ctx, R, lead, tips, base, n, tone, edge, ray, seed) {
  const [b, t0] = [resample(base, n), resample(tips, n)];
  const rnd = seeded(seed);
  const t = t0.map((p, i) => (i && i < n - 1 ? mix(p, b[i], rnd() * 0.008) : p));
  const rim = t.flatMap((p, i) => (i ? [mix(mix(t[i - 1], p, 0.5), mix(b[i - 1], b[i], 0.5), 0.006), i < n - 1 ? p : [...p, 1]] : [[...p, 1]]));
  const skin = R.P([...lead, ...rim, [...base[base.length - 1], 1]]);
  shape(ctx, skin, lgrad(ctx, ...R.pt(...b[n >> 1]), ...R.pt(...t[n >> 1]), tone));
  within(ctx, skin, () => {
    const rays = b.map((a, i) => [mix(a, t[i], 0.02), mix(a, t[i], 0.5)]);
    const twigs = b.flatMap((a, i) => [-1, 1].map((d) => [mix(a, t[i], 0.5), mix(t[i], t[Math.max(0, Math.min(n - 1, i + d))], 0.28)]));
    lines(ctx, [...rays, ...twigs].map((l) => R.P(l.map(([x, y]) => [x + 0.5, y + 0.1]))), 'rgba(255,255,255,0.22)', 0.4);
    lines(ctx, rays.map(R.P), ray, 0.46);
    lines(ctx, twigs.map(R.P), ray, 0.3);
    taper(ctx, R.P([...lead, tips[0]].map(([x, y]) => [x + 0.6, y + 0.2])), 1.1, ray, 0.6, 0.1); // 前の すじだけ ふとい
    for (const w of [5, 2.6]) stroke(ctx, R.P(base), 'rgba(16,24,26,0.16)', w);
  });
  shape(ctx, skin, null, edge, 0.42);
}
// うろこ: 1まいずつ 明るさの ちがう ぎんの 板。前の うろこの かげに なる ねもとが くらく、まんなかは ぎん、光の あたる ところだけ うしろの ふちが ひかる。
// 白い 弧を ぜんぶの うろこに 引くと、あみや やねの かわらに 見える。列は 上下に ちぢめず、おへ 行くほど ふちから 出て いく
function mbengaScales(ctx, R, from, till, alpha = 1) {
  const rnd = seeded(5417);
  const size = (x) => 3.2 * ((R.botY(x) - R.topY(x)) / 38) ** 0.55 * (x < -38 ? 0.76 + 0.24 * Math.max(0, (x + 54) / 16) : 1); // くびの ところは 小さく
  const xs = [-56];
  while (xs[xs.length - 1] < 80) xs.push(xs[xs.length - 1] + size(xs[xs.length - 1]) * 1.02);
  const bands = 8;
  const [root, rim, lit, tones, side] = [Array.from({ length: bands }, () => []), Array.from({ length: bands }, () => []), [[], []], [[], [], [], []], []];
  for (let i = 0; i < xs.length - 1; i++) {
    if (xs[i + 1] < from || xs[i] >= till) continue;
    for (let r = -9; r <= 9; r++) {
      const x = r % 2 ? (xs[i] + xs[i + 1]) / 2 : xs[i];
      if (x < from || x >= till) continue;
      const h = size(x);
      const y = lerp(R.topY(x), R.botY(x), 0.53) + r * h;
      const v = (y - R.topY(x)) / (R.botY(x) - R.topY(x));
      if (v < -0.04 || v > 1.04) continue;
      // おびれの つけねでは まんなかほど 先まで のびる ふぞろいな ふちで おわる（たてに そろえて 切ると、おびれが べつの 部品に 見える）
      const k = rnd();
      if (x > 68 && x > 73.6 - Math.abs(v - 0.5) * 5 + k * 1.6) continue;
      const [px, py] = R.pt(x, y);
      const [qx, qy] = R.pt(x + 1, y);
      const [c, n] = [(qx - px) * h, (qy - py) * h];
      const s = [px, py, c, n];
      const b = Math.max(0, Math.min(bands - 1, Math.floor(v * bands)));
      root[b].push(s);
      rim[b].push(s);
      tones[k < 0.2 ? 0 : k < 0.42 ? 1 : k < 0.64 ? (v < 0.72 ? 2 : 4) : k > 0.95 && v > 0.12 && v < 0.75 ? 3 : 4]?.push(s);
      // ふちの 光: 上からの 光が あたる わきの 上ほど おおく、せなかと おなかの ふちでは きえる
      if (v > 0.1 && v < 0.86 && rnd() < 0.86 - Math.abs(v - 0.38)) lit[v < 0.24 ? 0 : 1].push(s);
      if (r === 1 && x > -46 && x < 66) side.push([[px + c * 0.1, py + n * 0.1], [px + c * 0.66, py + n * 0.66]]);
    }
  }
  // 点 (u, w) = うろこの 中の 場所（u: うしろへ、w: よこへ。1 = 大きさ 1つぶん）。何千回も よぶので はいれつを 作らない
  const fill = (list, pts, style) => {
    if (!list.length) return;
    ctx.beginPath();
    for (const [x, y, c, n] of list) {
      pts.forEach(([u, w], i) => (i ? ctx.lineTo(x + c * u - n * w, y + n * u + c * w) : ctx.moveTo(x + c * u - n * w, y + n * u + c * w)));
      ctx.closePath();
    }
    ctx.fillStyle = style;
    ctx.fill();
  };
  const plate = [[0.02, -0.96], [0.72, -0.62], [1, 0], [0.72, 0.62], [0.02, 0.96], [0.08, 0]];
  // うしろの ふちの みかづき（細い 線を 何百本も ひくより、1つの 形で ぬる ほうが 速く、はしも 自然に 細く なる）
  const moon = (list, k, da, w, style) => {
    const [eu, ew, f] = [k * Math.cos(da), k * Math.sin(da), k * 1.334 * Math.tan(da / 2)];
    const [cu, cw] = [eu + f * Math.sin(da), ew - f * Math.cos(da)];
    const iu = cu - w * 1.33;
    ctx.beginPath();
    for (const [x, y, c, n] of list) {
      const [ax, ay, bx, by] = [x + c * eu + n * ew, y + n * eu - c * ew, x + c * eu - n * ew, y + n * eu + c * ew]; // 上の はし・下の はし
      ctx.moveTo(ax, ay);
      ctx.bezierCurveTo(x + c * cu + n * cw, y + n * cu - c * cw, x + c * cu - n * cw, y + n * cu + c * cw, bx, by);
      ctx.bezierCurveTo(x + c * iu - n * cw, y + n * iu + c * cw, x + c * iu + n * cw, y + n * iu - c * cw, ax, ay);
    }
    ctx.fillStyle = style;
    ctx.fill();
  };
  const gray = (b, a) => `rgba(${[18, 26, 36, 50, 66, 82, 94, 100][b]},${[27, 38, 48, 64, 80, 96, 106, 110][b]},${[25, 38, 52, 72, 88, 102, 110, 114][b]},${a * alpha})`;
  ['rgba(255,255,255,0.34)', 'rgba(255,255,255,0.16)', 'rgba(46,62,70,0.17)', 'rgba(255,255,255,0.62)'].forEach((c, i) => fill(tones[i], plate, c.replace(/[\d.]+\)$/, (a) => `${parseFloat(a) * alpha})`)));
  root.forEach((list, b) => fill(list, [[0.06, -0.62], [0.44, -0.36], [0.56, 0], [0.44, 0.36], [0.06, 0.62], [0.2, 0]], gray(b, [0.32, 0.38, 0.36, 0.3, 0.24, 0.18, 0.12, 0.07][b])));
  if (alpha === 1) moon(lit[0], 0.9, 0.8, 0.18, 'rgba(206,216,206,0.44)');
  if (alpha === 1) moon(lit[1], 0.9, 0.8, 0.22, 'rgba(255,255,255,0.84)');
  rim.forEach((list, b) => moon(list, 1.02, 1.15, 0.15, gray(b, [0.42, 0.6, 0.62, 0.6, 0.52, 0.42, 0.3, 0.17][b])));
  lines(ctx, side, `rgba(40,52,58,${0.5 * alpha})`, 0.42); // 側線（うろこ 1まいに 1本の みじかい みぞ）
}
const goliathTigerfish = {
  group: 'characin', level: 3, similar: ['piranha', 'alligatorGar'],
  box: [-91, -45, 107, 51],
  draw(ctx) {
    const R = rig(MBENGA_T, MBENGA_AT);
    const { P, V, pt } = R;
    const edge = '#333d3d';
    const ray = 'rgba(30,38,40,0.42)';
    // おびれ: 長く とがった ふたまた。うしろの ふちは すこし ふぞろい
    const upper = [[62, -5, 1], [70, -5.8], [75, -9], [82, -16.4], [90, -23.6], [99, -29.4], [104, -31.4, 1]];
    const trail = [[101.6, -27.2], [98.9, -22.6], [97, -18.9], [93.8, -14.8], [91.3, -10.2], [88.5, -7], [86.4, -3], [84.4, 0, 1], [86.2, 3.4], [88.6, 7.6], [90.7, 10.6], [93.6, 15.8], [95.8, 18.9], [98.3, 23.9], [101.1, 28.3], [103.6, 33.4, 1]];
    const lower = [[98.4, 31], [89.6, 24.8], [82, 17], [75, 9.2], [70, 5.7], [62, 5, 1]];
    const lobes = [...upper, ...trail, ...lower];
    shape(ctx, P(lobes), lgrad(ctx, ...pt(70, 0), ...pt(99, 0), ['#5b6766', '#7e8a8b', '#98a3a4', '#aab4b4']));
    within(ctx, P(lobes), () => {
      // 下の 葉だけ あかい。つけねの はいいろから すこしずつ こく する（まっすぐな さかいで ぬりわけると 切って はりつけた ひれに 見える）
      const red = P([[64, -2, 1], [85, -2, 1], ...trail.slice(8), ...lower.slice(0, 4), [64, 5.4, 1]]);
      shape(ctx, red, lgrad(ctx, ...pt(77.4, -0.4), ...pt(84.6, 23), ['rgba(214,122,82,0)', 'rgba(216,116,74,0.36)', 'rgba(222,104,60,0.7)', 'rgba(222,88,46,0.84)', 'rgba(206,70,36,0.86)']));
      const bow = ([a, b, c, d]) => [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1].map((k) => [0, 1].map((i) => (1 - k) ** 3 * a[i] + 3 * k * (1 - k) ** 2 * b[i] + 3 * k * k * (1 - k) * c[i] + k ** 3 * d[i])); // すじは なめらかに 曲がる
      const ways = Array.from({ length: 19 }, (_, k) => { const t = (k + 0.5) / 19; return bow(P([mix([71, 0.6], [71, 6.2], t), mix([81.6, 2.4], [78.6, 13], t), mix([86.6, 5], [97.4, 30], t), mix([97, 22], [103, 32.6], t)])); });
      lines(ctx, ways.filter((_, k) => k % 3 === 1), 'rgba(255,196,150,0.24)', 1.1); // すじごとに 赤の こさが ちがう
      lines(ctx, ways.filter((_, k) => k % 4 === 2), 'rgba(140,36,16,0.17)', 1.3);
      lines(ctx, ways, 'rgba(98,34,18,0.42)', 0.34);
      const up = Array.from({ length: 19 }, (_, k) => { const t = (k + 0.5) / 19; return bow(P([mix([71, -0.4], [71, -6], t), mix([82, -2.4], [78.8, -12.6], t), mix([87.4, -5], [98, -28.6], t), mix([97.6, -20.8], [103.4, -30.8], t)])); });
      lines(ctx, up.map((l) => l.map(([x, y]) => [x + 0.3, y + 0.5])), 'rgba(255,255,255,0.24)', 0.4);
      lines(ctx, up, ray, 0.36);
      for (const w of [7, 4, 2]) stroke(ctx, P([upper[6], ...trail]), 'rgba(28,26,26,0.1)', w); // うしろの ふちは うすく くらい
      for (const w of [4, 2]) stroke(ctx, P(upper), 'rgba(18,26,28,0.2)', w); // 前の ふちの かたい すじ
      stroke(ctx, P(lower), 'rgba(110,30,12,0.2)', 3);
    });
    stroke(ctx, P(lobes), edge, 0.46);
    // せびれ・あぶらびれ・しりびれ・はらびれ
    mbengaFin(ctx, R, [[-10.4, -17, 1], [-7.6, -25], [-3.4, -35], [0.8, -43]], [[3.4, -46.6], [5, -40.6], [7.6, -34], [10.8, -28], [14.2, -23.4], [14.8, -20.6]], [[-9.6, -17.4], [11.4, -14.4]], 13, ['#59655f', '#7b8886', '#a3adad', '#bac3c2'], edge, '#5f6d6c', 31);
    const fat = P([[43.4, -7.4, 1], [46.4, -11], [50, -14.2], [53.6, -15.8], [55.6, -14.8], [55, -11.8], [54.2, -8.6], [54.4, -5]]); // あぶらびれは すじの ない やわらかい ひだ
    shape(ctx, fat, lgrad(ctx, ...pt(48, -7), ...pt(54, -16), ['#59635f', '#39423f', '#252c2b']), '#222928', 0.42);
    within(ctx, fat, () => soft(ctx, P([[46, -9.4], [50, -12.8], [53.4, -14.4]]), 1.8, '190,200,196', 0.3, 3));
    mbengaFin(ctx, R, [[30, 9.6, 1], [33.4, 16], [38, 22.4]], [[43.4, 26.6], [43.2, 21.6], [45, 16.4], [48.4, 12], [53.2, 8]], [[31, 10.4], [51, 5.6]], 13, ['#8f8f8a', '#b3a9a2', '#c9bab1', '#c6c0ba'], edge, '#82787a', 11);
    mbengaFin(ctx, R, [[-9.4, 16, 1], [-5.8, 22.4], [-0.6, 28.6]], [[6.2, 32.6], [7.2, 27.4], [6.6, 21.8], [5, 17.6]], [[-8.6, 16.8], [4, 15.4]], 10, ['#a3adae', '#bdc6c7', '#d3d9d9', '#d5dbdb'], edge, '#829091', 5);
    // 口の おく: のどほど くらい はだの 色。前の はしは あけて おく（は の あいだが すけて、かげでも は の ならびが 見える）
    const hole = P([[-76, 0.8, 1], [-74, 1.8], [-70, 4], [-65.6, 7.8], [-63.6, 10.8, 1], [-67.4, 10.4], [-73.4, 8.8], [-76, 8, 1], [-74.8, 4.4]]);
    shape(ctx, hole, lgrad(ctx, ...pt(-76, 4), ...pt(-65.4, 9), ['rgba(140,116,108,0)', 'rgba(120,96,90,0.82)', '#5f4b46', '#3d2f2d', '#271d1d']));
    // むこうがわの は（小さく、うすぐらく）
    lines(ctx, [[-73.6, 3, -73.8, 6.2], [-70, 5, -70, 7.8], [-71.4, 8.6, -71.4, 5.8], [-67.7, 7, -67.6, 8.9]].map(([a, b, c, d]) => P([[a, b], [c, d]])), 'rgba(196,184,164,0.55)', 0.8);
    within(ctx, R.body, () => {
      mbengaSkin(ctx, R, -57, 70);
      mbengaScales(ctx, R, -56, 69);
      soft(ctx, V([[-56, 0.4], [-20, 0.35], [8, 0.36], [40, 0.42]]), 5.8, '255,255,255', 0.34, 6); // わきの 上の 長い てり
      soft(ctx, V([[-52, 0.12], [-14, 0.1], [16, 0.12], [40, 0.15]]), 3.2, '204,206,176', 0.2, 4); // せなかの ぬれた てり（オリーブ色）
      haze(ctx, ...R.at(-22, 0.68), 34, 5.4, '160,184,204', 0.24); // 水の 色の うつりこみ
      haze(ctx, ...R.at(22, 0.16), 34, 3.6, '132,122,72', 0.24);
      // れつに そった とても うすい すじ（この なかまの しるし。こいと べつの 種類に なる）
      lines(ctx, [0.15, 0.24, 0.325].map((v) => V([[-42, v], [-20, v], [4, v], [28, v + 0.02], [52, v + 0.05]])), 'rgba(26,36,38,0.13)', 0.9);
    });
    mbengaHead(ctx, R);
    within(ctx, R.body, () => {
      rimShade(ctx, R, '14,22,24', 0.03, 10);
      soft(ctx, V([[-40, 0.99], [-14, 0.985], [16, 0.985], [44, 0.98]]), 3.6, '96,124,144', 0.22, 4); // おなかの 下からの つめたい 光
    });
    // おの つけね: はだと うろこが おびれの 上へ すこしずつ つづき、その 下から すじが 出る
    skinTail(ctx, R, lobes, MBENGA_SKIN, 5, 9);
    within(ctx, P(lobes), () => mbengaScales(ctx, R, 69, 76, 0.8));
    rimLine(ctx, R, lgrad(ctx, ...pt(-10, -19), ...pt(-10, 19), ['#2b3533', '#37413f', '#5a6566', '#6b7677']), 0.5, lobes);
    stroke(ctx, P([...MBENGA_T.bot.slice(0, 5).reverse(), ...MBENGA_T.jaw, ...MBENGA_T.top.slice(0, 4)]), lgrad(ctx, ...pt(-84, 6), ...pt(-72, 6), ['#39423f', 'rgba(57,66,63,0.9)', 'rgba(57,66,63,0)']), 0.42); // 口の まわりだけ くっきり
    mbengaTeeth(ctx, R);
    // むなびれ: からだに おちる かげと、つけねの はだ（まわりを ぐるりと 線で かこむと 葉っぱを はった ように 見える）
    within(ctx, R.body, () => soft(ctx, P([[-44, 14.6], [-34, 17.6], [-24, 21.6]]), 5, '20,30,34', 0.3, 5));
    fanFin(ctx, R, [[-46.4, 10.2], [-45.4, 15.4]], [[-19.4, 24.6], [-25.4, 25.7], [-32, 24.5], [-38, 22], [-42.4, 18.6]], [[146, 157, 158], [186, 195, 196], [210, 216, 216]], edge, '#75827f', 12, 0.006);
    // つけねは からだの ぎんいろに とけこませる（まっすぐ 切れた はしが 見えると、うろこの 上に はりつけた ように 見える）
    within(ctx, R.body, () => {
      haze(ctx, ...pt(-46.6, 12.6), 4.2, 4.6, '204,211,211', 1);
      haze(ctx, ...pt(-47, 12.4), 3, 3.6, '204,211,211', 0.9);
    });
  },
};
// はだ: せなか → おなかの 色の 帯。となりと すこし 重ねるだけに する（下まで ぬり重ねると おそい）
function mbengaSkin(ctx, R, x0, x1, n = 25) {
  const color = ramp(MBENGA_SKIN);
  const xs = Array.from({ length: 15 }, (_, i) => lerp(x0, x1, i / 14));
  const row = (v) => xs.map((x) => R.at(x, v));
  shape(ctx, R.body, '#cfd6d8'); // 下ぬり（帯の つぎめが すけない ように）
  for (let k = 0; k < n; k++) {
    ctx.beginPath();
    [...row(k ? k / n : -0.1), ...row(k < n - 1 ? (k + 1.6) / n : 1.1).reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.fillStyle = color((k + 0.5) / n);
    ctx.fill();
  }
}
// あたま: うろこの ない かたい 骨。板の さかいは とじた 線で かこまず、もりあがりと くぼみ（光と かげ）で 見せる
// （線で かこむと はりつけた ガラス板に、なめらかな 1まいに すると サメや かぶとに 見える）
function mbengaHead(ctx, R) {
  const { P, pt } = R;
  const rnd = seeded(77);
  const head = P([...MBENGA_T.top.filter(([x]) => x < -52.5), ...MBENGA_GILL, ...MBENGA_T.bot.filter(([x]) => x < -59).reverse(), ...MBENGA_T.jaw]);
  const H = (x, y, rx, ry, rgb, a) => haze(ctx, ...pt(x, y), rx, ry, rgb, a);
  const groove = (q, a = 0.4, w = 2.2) => { // くぼみ: うしろに ぼけた かげ、まえに 細い 光
    soft(ctx, P(q), w, '30,40,44', a, 4);
    taper(ctx, P(q.map(([x, y]) => [x - 0.95, y - 0.35])), 0.7, 'rgba(255,255,255,0.5)');
  };
  within(ctx, R.body, () => {
    soft(ctx, P(MBENGA_GILL.map(([x, y]) => [x + 1.8, y + 0.2])), 5, '14,24,28', 0.44, 5); // えらぶたの うしろに おちる かげ
    taper(ctx, P(MBENGA_GILL.slice(1).map(([x, y]) => [x + 0.7, y + 0.1])), 1.7, 'rgba(108,116,112,0.85)', 0.2, 0.3); // えらぶたの ふちの うすい まく
    within(ctx, head, () => {
      shape(ctx, head, lgrad(ctx, ...pt(-66, -13), ...pt(-66, 16.6), ['#40473b', '#545d51', '#76817b', '#a3adab', '#c6cdcc', '#d3d9d8', '#dfe3e1', '#eceeea', '#c9d0d0']));
      // ほお（目の 下と うしろの 大きな 骨）と えらぶた
      H(-61.6, 2.4, 5.2, 8, '255,255,252', 0.8);
      H(-52.4, -1.4, 5.8, 8.4, '255,255,252', 0.74);
      H(-50.4, -6.6, 5, 3.4, '196,186,140', 0.34); // ところどころ 金色に ひかる
      H(-62.6, -2.6, 3.4, 3, '204,194,150', 0.34);
      H(-49.6, 6.4, 3.6, 4.2, '120,140,150', 0.3);
      H(-57.4, 11.4, 6, 2.6, '120,136,142', 0.26);
      H(-67, 13, 9, 2, '255,255,255', 0.5);
      // ほおと えらぶたの 骨の すじ（長さも かたむきも ふぞろい）
      const fan = (cx, cy, a0, a1, n, r0, r1, sy) => Array.from({ length: n }, (_, i) => {
        const a = lerp(a0, a1, (i + rnd() * 0.7) / n);
        const [s, e] = [r0 + rnd() * 1.6, lerp(r0, r1, 0.45 + rnd() * 0.55)];
        return P([s, (s + e) / 2, e].map((d, j) => [cx + Math.cos(a) * d, cy + Math.sin(a) * d * sy + (j === 1 ? 0.2 : 0)]));
      });
      lines(ctx, fan(-57, -8.6, -0.1, 1.62, 17, 2.6, 13, 1.2), 'rgba(62,76,80,0.16)', 0.3);
      lines(ctx, fan(-56.8, -8.3, 0, 1.5, 9, 3, 12, 1.2), 'rgba(255,255,255,0.22)', 0.36);
      lines(ctx, fan(-68.6, -1.4, 0.12, 1.25, 10, 5, 11.6, 1), 'rgba(62,76,80,0.13)', 0.3);
      // 骨の さかい: まええらぶたの L字・えらぶたの 下の つぎめ・ひたいの かど・下あごの 骨
      groove([[-58.4, -9.6], [-57.2, -4], [-56.9, 2], [-57.8, 7.4], [-61, 11.2], [-66, 12.9]], 0.44, 2.4);
      groove([[-56.4, 8.6], [-52.6, 9.4], [-49, 8.2]], 0.28, 1.5);
      taper(ctx, P([[-62.6, -5.6], [-61, -1], [-61.2, 4.2], [-63, 8.4]]), 0.7, 'rgba(50,64,68,0.2)');
      soft(ctx, P([[-84, -2.6], [-76, -5.6], [-66.6, -8], [-57, -10.6], [-48, -14]]), 3.2, '196,204,186', 0.3, 5);
      groove([[-82, 10], [-76, 12.1], [-69, 13.3], [-63.6, 13.6]], 0.24, 1.4);
      // 骨の 上の 小さな あな
      discs(ctx, [[-59.6, -6.4], [-59, -1.6], [-59.2, 3.4], [-60.8, 8.2], [-65, 11.7], [-70, 12.4], [-75.4, 11.6], [-66.4, -6.6], [-75.6, -4.8], [-81.6, -2.7]].map(([x, y]) => [...pt(x, y), 0.27]), 'rgba(34,44,46,0.42)');
      // 上あご・下あごの かたい ふち（くちびるは ない。は が たつ 骨の おび。は の 白が うく ように すこし くらい）
      shape(ctx, P([[-85.6, 0.6], [-82.4, 0.2], [-77, 1.2], [-70.6, 4.3], [-66, 8.1], [-63.6, 10.8], [-62.6, 9], [-65.8, 4.7], [-70.4, 1.4], [-77, -1.4], [-82.4, -2.2], [-85.8, -1.6]]), lgrad(ctx, ...pt(-76, -2), ...pt(-73.6, 4), ['rgba(112,124,122,0.5)', '#9aa5a4', '#818d8d', '#6d7877']));
      taper(ctx, P([[-84.8, -1.7], [-77, -1.5], [-70.4, 1.3], [-65.8, 4.6], [-62.8, 8.8]]), 0.5, 'rgba(36,48,50,0.6)');
      shape(ctx, P([[-86, 6.3], [-79.6, 6.9], [-73, 8.4], [-67.4, 10], [-63.4, 10.8], [-66.4, 12.4], [-74, 11.6], [-80, 10.2], [-86, 9]]), lgrad(ctx, ...pt(-76, 7), ...pt(-77, 11.8), ['#717d7d', '#96a1a1', '#a4aeae', 'rgba(196,203,202,0)']));
    });
    taper(ctx, P(MBENGA_GILL), 0.6, 'rgba(34,44,46,0.8)', 0.1, 0.1);
    taper(ctx, P(MBENGA_GILL.slice(1).map(([x, y]) => [x - 0.8, y])), 0.6, 'rgba(255,255,255,0.6)');
  });
  shape(ctx, P([[-80.4, -3.3], [-79.6, -3.9], [-79, -3.5], [-79.6, -2.9]]), '#222a29'); // はなの あな（ふたつ ならぶ）
  shape(ctx, P([[-78.3, -3.8], [-77.4, -4.5], [-76.6, -4], [-77.3, -3.3]]), '#222a29');
  taper(ctx, P([[-78.6, -3], [-77.2, -2.8], [-76.3, -3.5]]), 0.34, 'rgba(226,232,222,0.6)');
  // 目: 骨の くぼみに はまる。まんまるの 白い わに すると はりつけた ボタンに 見える ので、すこし ひらたく、上は まぶたの かげで くらい
  const [ex, ey] = [-71.2, -3.4];
  H(ex, ey, 5.8, 5.2, '18,28,30', 0.46);
  taper(ctx, P(ell(ex, ey, 4.2, 3.9, 14).slice(1, 7)), 0.45, 'rgba(238,242,234,0.6)');
  const [cx, cy] = pt(ex, ey);
  disc(ctx, cx, cy, 3.4, rgrad(ctx, cx, cy, 3.5, ['#fff2b8', '#e9dfae', '#d3cda8', '#b9b795', '#7f8068']), 'rgba(20,26,26,0.85)', 0.32);
  lines(ctx, Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * PI * 2; const e = 2.7 + rnd() * 0.5; return [[cx + Math.cos(a) * 2, cy + Math.sin(a) * 2], [cx + Math.cos(a) * e, cy + Math.sin(a) * e]]; }), 'rgba(98,92,60,0.32)', 0.2);
  within(ctx, ell(cx, cy, 3.4, 3.4, 16), () => soft(ctx, P([[ex - 3.6, ey - 1.6], [ex, ey - 3.1], [ex + 3.6, ey - 1.6]]), 2.6, '34,36,26', 0.5, 4));
  oval(ctx, cx - 0.1, cy, 2.05, 1.95, '#0b0c0c');
  disc(ctx, cx - 0.8, cy - 0.9, 0.56, 'rgba(255,255,255,0.92)');
}

// ---------- ブラインドケーブカラシン（アスティアナクス・メキシカーヌス）: 川の すがた（2まいめ） ----------
// 資料の 数字（文だけ）: 長さは ふかさの 3ばい くらい、あたまは 長さの 1/4。せびれは まんなか、小さい あぶらびれ、長く ひくい しりびれ、ふたまたの おびれ。
//   川の すがたには 大きな 目と、おの つけねの くろい しるしが ある（どうくつの すがたは 下の blindFish）。
// この 絵: からだ 109・ふかさ 39.8（36%）、あたま 0.26
const CAVE_T = {
  // 川の すがたは からだを すこし 高く する（資料: ふかさは からだの 長さの 35〜40%。ほそ長いと ハヤや マスに 見える）
  top: [[-62, 1.6], [-61.6, -1.8], [-59, -5.4], [-54, -9.2], [-46, -13.6], [-36, -17.6], [-24, -20.2], [-12, -20.6], [2, -18.6], [16, -14.8], [28, -10.4], [36, -7.4], [42, -6], [47, -5.8]],
  bot: [[-62, 1.6], [-60.4, 5.2], [-56, 9.2], [-48, 13.6], [-38, 17], [-26, 19], [-12, 19.2], [0, 17.4], [12, 13.8], [24, 9.8], [34, 7], [42, 5.6], [47, 5.6]],
};
const CAVE_LOOK = {
  edge: '#3c4132', ray: 'rgba(110,56,24,0.4)', fin: ['rgba(252,232,186,0.92)', 'rgba(240,178,112,0.88)', 'rgba(206,112,66,0.88)'],
  skin: [[0, '#5e6a40'], [0.13, '#7f8a5c'], [0.3, '#b4bba0'], [0.5, '#dde1db'], [0.75, '#f4f6f4'], [1, '#e9ebe6']],
  scale: 'rgba(60,74,60,0.34)', pore: 'rgba(60,70,56,0.6)', line: 'rgba(30,34,24,0.8)', shade: '30,40,30', cheek: ['255,255,255', 0.4],
};
// からだの よこに 1れつに ならぶ 小さな あな（みずの うごきを かんじる ところ）。うろこ 1まいに 1つ、うろこの 列の 中に 置く。
// 列は まえで 高く、おなかの 上で ゆるく さがる（川の すがたでは めだたない ように うすく 小さく）
function cavePores(ctx, R, C) {
  const r = seeded(5422);
  const [k, v0] = [R.s, 6 / 11]; // うろこの 6れつめ（scaleRows の rows: 11 に あわせる）
  const spots = [];
  for (let x = -30.4; x < 43;) {
    const h = (R.botY(x) - R.topY(x)) / 11;
    const t = (x + 30.4) / 73;
    spots.push([x + h * 0.4, v0 - 0.12 * (1 - t) ** 4 + 0.05 * Math.sin(t * PI) + (r() - 0.5) * 0.012, r() && (r() - 0.5) * 0.7]); // r() を 1回 すてる（つぎの 点の ゆらぎの じゅんばんを そろえる ため）
    x += Math.max(0.9, h * 1.05);
  }
  const line = spots.map(([x, v]) => R.at(x, v));
  spots.forEach(([, , a], i) => {
    const [x, y] = line[i];
    const w = 0.5 * k;
    shape(ctx, ell(x, y, w, w * 0.68, 9, a), C.pore);
  });
}
function drawRiver(ctx, Q) {
  const C = CAVE_LOOK;
  const T = CAVE_T;
  const R = rig(T, Q);
  const { P, V, pt } = R;
  const o = { ray: C.ray, branch: true, shade: false, width: 0.5 };
  const up = -2; // からだが 高い ぶん、ひれも そとへ ずらす
  // うしろの ひれ
  const tail = [[41, -5.7, 1], [47, -5.8], [53, -10.4], [59, -16], [64.6, -19.4, 1], [62, -11], [56.4, -0.6, 1], [62, 10.4], [64, 18.6, 1], [58.4, 15.2], [52.6, 9.8], [47, 5.8], [41, 5.5, 1]];
  rigFin(ctx, R, { ...o, pts: tail, base: [[46, -5], [47, 0], [46, 5]], tip: [[64, -18.8], [56.4, -0.6], [63.6, 18]], n: 17 }, C.fin, C.edge);
  rigFin(ctx, R, { ...o, pts: [[-10, -17 + up, 1], [-6, -24.6 + up], [-1.6, -31.6 + up], [1.4, -33.4 + up, 1], [5, -26.6 + up], [7.4, -20 + up], [8.6, -13]], base: [[-9, -17.4 + up], [7, -15 + up]], tip: [[0.6, -33 + up], [5, -26.6 + up], [7.4, -19.6 + up]], n: 9 }, C.fin, C.edge);
  shape(ctx, P([[26.6, -9.6, 1], [29.6, -11.2], [33, -11.9], [36, -11.9], [38.3, -11.2], [38, -10.4], [36, -9.2], [35, -6.6, 1]]), lgrad(ctx, ...pt(30, -9), ...pt(38, -11.4), ['#a3a06c', '#cdb884', '#dcc08c']), C.edge, 0.42); // あぶらびれは すじの ない 小さな 肉の ひだ。ねもとを 広く、うしろへ ひくく ねかせる（立てて 先を まるく すると、せなかに はえた 親ゆびに 見える）
  rigFin(ctx, R, { ...o, pts: [[4, 13.4, 1], [7.6, 20.4 - up], [11.4, 25.6 - up, 1], [15.4, 20.8 - up], [21.4, 16.4 - up * 0.7], [28, 13.2 - up * 0.3], [35.4, 10.6], [37.4, 5]], base: [[5, 13.6], [36, 6]], tip: [[11, 25.4 - up], [15.4, 20.8 - up], [21.4, 16.4 - up * 0.7], [28, 13.2 - up * 0.3], [36, 10]], n: 17 }, C.fin, C.edge);
  rigFin(ctx, R, { ...o, pts: [[-17, 15.8 - up, 1], [-13.6, 21.6 - up], [-8.6, 26.4 - up], [-6, 25.4 - up], [-5.6, 20 - up], [-6.6, 15]], base: [[-16, 16 - up], [-7, 15.6 - up]], tip: [[-9, 26.2 - up], [-5.8, 22 - up]], n: 7 }, C.fin, C.edge);
  within(ctx, R.body, () => {
    paintSkin(ctx, R, C.skin, 24);
    soft(ctx, V([[-30, 0.42], [-4, 0.43], [22, 0.46], [48, 0.5]]), 5, '58,72,66', 0.42, 7); // わきの うすく こい 帯
    scaleRows(ctx, R, { rows: 11, from: -35, to: 47, color: C.scale, light: 'rgba(255,255,255,0.6)', width: 0.38, tint: ['rgba(255,255,255,0.24)'], seed: 5421, fadeOut: 9, ok: (x, v) => v > 0.02 && v < 0.98 });
    soft(ctx, V([[-32, 0.28], [-10, 0.25], [14, 0.28], [38, 0.34]]), 4.4, '255,255,255', 0.5, 7); // しんじゅの ような てり
    soft(ctx, V([[-30, 0.72], [-8, 0.74], [14, 0.72]]), 4, '255,255,255', 0.34, 6);
    // あたま: うろこの ない つるんとした はだ
    const gill = [[-35.6, -14], [-31.8, -6], [-31.4, 2], [-34, 9], [-39, 14.6]];
    within(ctx, P([...T.top.filter(([x]) => x < -36), ...gill, ...T.bot.filter(([x]) => x < -39 && x > -62).reverse()]), () => {
      paintSkin(ctx, R, C.skin, 20);
      const H = (x, y, rx, ry, rgb, a) => haze(ctx, ...pt(x, y), rx * Q.s, ry * Q.s, rgb, a);
      H(-52, -4, 9, 5.4, '255,255,255', 0.24); // ひたいから ほおへ つづく なめらかな てり
      H(-38, 1, 7.6, 9.4, ...C.cheek);
      H(-39.6, -3, 3.4, 4.4, '255,255,255', 0.34);
      taper(ctx, P([[-43.6, -8], [-41.4, -1], [-43, 6.4], [-47, 9.6]]), 0.55, C.line.replace('0.8', '0.32'));
    });
    soft(ctx, P(gill.map(([x, y]) => [x + 1.4, y])), 2.4 * Q.s, C.shade, 0.32, 4);
    taper(ctx, P(gill), 0.75 * Math.max(Q.s, 0.7), C.line);
    cavePores(ctx, R, C);
    rimShade(ctx, R, C.shade, 0.028, 9);
  });
  skinTail(ctx, R, tail, C.skin, 9, 12);
  // おの つけねの くろい しるし。わきの うすく こい 帯が だんだん こくなって ひし形に ふくらみ、おびれの まんなかの すじへ 細く のびて 切れこみの 手前で おわる。
  // まわりを こまかい 段で ぼかす（はっきりした ひし形だけを おくと シールに 見える）
  const dark = (a) => lgrad(ctx, ...pt(2, -2.6), ...pt(44, 0), [0, 0.25, 0.6, 1, 1].map((k) => `rgba(24,28,22,${a * k})`));
  for (let k = 1; k <= 8; k++) shape(ctx, snake(P([[0, -2.9], [16, -2.3], [30, -1.1], [45, 0]]), [k * 0.55, k * 0.6, k * 0.66, k * 0.7], 20).outline, dark(0.1));
  const spot = [[33, -1], [37.4, -2.3], [42.6, -3.1], [47.4, -2.4], [51, -1.2], [54.6, -0.3], [51, 0.8], [47.4, 2], [42.6, 2.7], [37.4, 1.5]];
  for (let k = 0; k < 9; k++) {
    const f = 1 - k * 0.085;
    shape(ctx, P(spot.map(([x, y]) => [44.6 + (x - 44.6) * (x < 44.6 ? 1.06 - k * 0.1 : f), y * (1.3 - k * 0.11)])), 'rgba(22,24,20,0.15)');
  }
  // かたの たて長の くろっぽい しるし
  haze(ctx, ...pt(-25.4, -3.4), 3.2, 5.4, '30,38,32', 0.72);
  rimLine(ctx, R, C.edge, 0.75 * Math.max(Q.s, 0.7), tail);
  // 口（小さく、かどは ほんの すこしだけ 上がる）と はなの あな
  taper(ctx, P([[-61.9, 2.8], [-59.8, 3.9], [-57.4, 4.6], [-55, 4.7]]), 0.8 * Math.max(Q.s, 0.6), C.line, 0.5);
  soft(ctx, P([[-60.4, 5.6], [-58, 6.7], [-55.4, 6.8]]), 1.6, C.shade, 0.18, 3);
  oval(ctx, ...pt(-57.6, -2.6), 0.7, 0.45, C.line); // はなの あな
  eye(ctx, ...pt(-50, -3), 5, { iris: '#b9ad7e', pupilR: 0.6, ring: 'rgba(24,28,20,0.8)' });
  fanFin(ctx, R, [[-33.8, 9.4], [-32.6, 14.2]], [[-21.6, 9.8], [-15.6, 13], [-12.8, 17], [-14.4, 20.4], [-19.4, 21.8], [-25.4, 21]], [[204, 146, 88], [234, 172, 108], [204, 122, 76]], C.edge, 'rgba(110,56,24,0.42)', 9, 0);
}
// ---------- ブラインドケーブカラシン: どうくつの すがた（1まいめ） ----------
// 資料の 数字（文だけ）: からだの 長さ（おびれを のぞく）は ふかさの 2.9〜3.1ばい、あたまは 0.27。せびれは せなかの まんなか（すじ 10本 くらい）、
//   しりびれは つけねが 長い（すじ 18〜23本）、うろこは よこ 1れつに 35〜40まい。目は なく、はだが つづく。
// この 絵: 長さ 100・ふかさ 34.4（2.9ばい）、あたま 0.26、せびれの はじまり 0.50。x = -50 が 口先、50 が おの つけね。
// 前の 絵は 石の はしらと 天井が 目だち、かげも 額ぶちに なった。いまは さかなだけで 分かる ように、石は 下に うすく 1つだけ 置く
const BLIND_T = {
  // 口先は まるく みじかく（とがらせると イルカや おめんに 見える）。ひたいは ほんの すこし へこみ（目の ふくらみが ない ため）、うなじから もりあがる。ここが かげで 見分ける ところ
  top: [[-50, -2.1], [-49.5, -4.3], [-47.8, -6.5], [-44.8, -8.3], [-40.6, -9.8], [-36, -11.5], [-30.4, -14], [-24, -16.3], [-15.6, -18], [-7.6, -18], [1, -17.2], [11, -15], [21, -12.1], [30, -9.4], [37.6, -7.3], [44, -6.1], [50, -6]],
  bot: [[-49.9, 0.3], [-49, 2.7], [-46.4, 5.7], [-41.6, 9.1], [-35, 12.3], [-26, 15], [-16, 16.3], [-6, 16.3], [4, 15.1], [13, 12.7], [22, 10], [31, 7.6], [38.6, 6.1], [44.6, 5.6], [50, 5.8]],
  jaw: [[-49.3, -0.9, 1]],
};
const BLIND_GILL = [[-29.4, -11], [-26, -6.8], [-24.4, -1.2], [-24.7, 4.6], [-27.2, 9.6], [-32, 13]];
const BLIND_TAIL = [[44, -5.9, 1], [50, -6], [54.2, -7.5], [59.6, -10.6], [65.4, -14.1], [70.8, -16.8], [73.8, -17.5], [74.4, -16], [72.4, -11.2], [68.4, -5.4], [64.4, -1.4], [63.6, -0.1], [64.3, 1.2], [68, 5.6], [71.8, 11.4], [73.6, 16], [73, 17.5], [70, 16.7], [64.6, 14], [59, 10.4], [54, 7.3], [50, 5.8], [44, 5.6, 1]];
const BLIND_EDGE = '#b67a88';
// ひれ: まくは とうめいなので 白く うすく ぬり、まえの ふちだけ こく、うしろの ふちは うすい 線に する（ぜんぶ 同じ こい線で かこむと 紙を 切った ように 見える）。
// tip は つけねと 同じ じゅん。すじの 間かくは すこし ふぞろいで、さきは 2つに 分かれる
function blindFin(ctx, R, { pts, base, tip, n, lead, rose = 0.42, small = false, tone = 'rgba(243,241,246,0.72)', ink = 1, edge = 0.58 }) {
  const k = R.s;
  shape(ctx, R.P(pts), tone, `rgba(168,122,136,${edge})`, 0.36 * Math.max(k, 0.62));
  const m = n >> 1;
  const wob = (i) => (i && i < n - 1 ? 0.16 * Math.sin(i * 2.7 + n) : 0);
  const even = [resample(base, n), resample(tip, n)];
  const [B, T] = even.map((l) => l.map((p, i) => mix(p, l[Math.min(n - 1, i + 1)], wob(i))));
  within(ctx, R.P(pts), () => {
    const [r0, r1] = R.P([mix(B[0], B[n - 1], 0.5), T[m]]);
    // つけねは 血の いろが すけて、さきは とうめいに なる（1まいの だんだんで ぬる。帯を 重ねると つけねに しまが 出る）
    ctx.fillStyle = lgrad(ctx, r0[0], r0[1], r1[0], r1[1], [`rgba(226,132,146,${rose})`, `rgba(234,166,176,${rose * 0.5})`, `rgba(244,214,220,${rose * 0.18})`, 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.45)']);
    const [bx, by, cx, cy] = bbox(R.P(pts));
    ctx.fillRect(bx - 1, by - 1, cx - bx + 2, cy - by + 2);
    const stem = [];
    const twig = [];
    for (let i = 0; i < n; i++) {
      const [b, t] = [B[i], T[i]];
      const f = mix(b, t, 0.52 + 0.09 * Math.sin(i * 2.4));
      stem.push(R.P([b, f]));
      const j = T[Math.min(n - 1, i + 1)];
      const h = T[Math.max(0, i - 1)];
      twig.push(R.P([f, mix(t, h, 0.21)]), R.P([f, mix(t, j, 0.23)]));
    }
    lines(ctx, [...stem, ...twig], `rgba(152,116,130,${0.36 * ink})`, small ? 0.2 : 0.25); // ねもとと さきは 1つの パスで（べつに 引くと、分かれ目が 重なって 点の ならびに 見える）
    lines(ctx, stem, `rgba(152,116,130,${0.24 * ink})`, 0.32 * Math.max(k, 0.6));
  });
  if (lead) taper(ctx, R.P(lead), 0.52 * Math.max(k, 0.6), 'rgba(178,120,134,0.72)', 0.5, 0.12);
}
// りんかく: あごから せなかまで 1本の 線で、おなかは すこし ふとく、光の あたる せなかは ほそい（ぐるりと 同じ 太さだと シールに 見える）。
// おの つけねでは おびれの ふちへ ながしこむ
function blindRim(ctx, R, small) {
  const T = BLIND_TAIL;
  const on = (t) => [...glide(t[0], t[1], t[2], t[3]), ...glide(t[1], t[2], t[3], t[4])].filter(([x]) => x > R.x1 + 0.6 && x < R.x1 + 8);
  const b = resample([...on(T.slice().reverse()).reverse(), ...R.T.bot.slice(0, -1).reverse()], 40);
  const t = resample([...R.T.top.slice(0, -1), ...on(T)], 40);
  const w = small ? 0.62 : 1;
  shape(ctx, snake(R.P([...b, ...R.T.jaw, ...t]), [0.1, 0.42, 0.6, 0.64, 0.54, 0.46, 0.4, 0.34, 0.34, 0.36, 0.34, 0.08].map((v) => v * w), 90).outline, BLIND_EDGE);
}
// うろこ: 1まいごとに 光りかたを すこしずつ かえ、うなじ・おなか・おの つけねで はだへ きえさせる（どこも 同じ こさだと かわらや くさりに 見える）
const BLIND_ROWS = 14;
const blindStep = (R, x) => Math.max(0.95, ((R.botY(x) - R.topY(x)) / BLIND_ROWS) * 1.16);
function blindScales(ctx, R, small) {
  const rnd = seeded(5426);
  const xs = [-31];
  while (xs[xs.length - 1] < 48.6) xs.push(xs[xs.length - 1] + blindStep(R, xs[xs.length - 1]) * (small ? 1.7 : 1));
  const rows = small ? 8 : BLIND_ROWS;
  const byLv = [[], [], [], [], [], []];
  const glow = [[], []];
  for (let r = 1; r < rows; r++) {
    for (let i = 0; i < xs.length - 1; i++) {
      const x = r % 2 ? (xs[i] + xs[i + 1]) / 2 : xs[i];
      const v = r / rows;
      const h = (R.botY(x) - R.topY(x)) / rows;
      const d = x - gillX(lerp(R.topY(x), R.botY(x), v)) - 0.7;
      if (d < 0) continue;
      const k = Math.min(1, 0.2 + d / 10, (49.4 - x) / 17) * Math.min(1, 0.34 + v * 3, 0.24 + (1 - v) * 2.3);
      const lv = Math.max(0, Math.min(5, Math.round(k * 5)));
      const p = R.at(x, v);
      const q = R.at(x + 1, v);
      const flip = q[0] < p[0]; // 右むきの さかなでは えんの むきが さかさに なる
      const s = [p[0], p[1], h * R.s, Math.atan2(q[1] - p[1], q[0] - p[0]), flip];
      byLv[lv].push(s);
      // 光: なみの ように つづく 明るさに、1まいごとの ゆらぎを 足す
      const g = Math.sin(x * 0.21 - v * 7) * 0.5 + (rnd() - 0.5) * 1.3 + (1 - Math.abs(v - 0.34) * 2.4) * 0.5;
      const cool = rnd() > 0.82;
      if (lv > 3 && (cool || g > 0.3)) glow[cool ? 1 : 0].push(s); // みずいろの てりは ばらばらに（かたまると しみに 見える）
    }
  }
  const arc = (x, y, r, a, da) => { ctx.moveTo(x + r * Math.cos(a - da), y + r * Math.sin(a - da)); ctx.arc(x, y, r, a - da, a + da); };
  if (!small) ['rgba(255,255,255,0.46)', 'rgba(210,218,234,0.26)'].forEach((col, i) => {
    ctx.beginPath();
    for (const [x, y, h, a] of glow[i]) { arc(x, y, h * 0.98, a, 1.05); ctx.lineTo(x - Math.cos(a) * h * 0.2, y - Math.sin(a) * h * 0.2); ctx.closePath(); }
    ctx.fillStyle = col;
    ctx.fill();
  });
  const pass = (rgb, al, w, k, da, dx, low = 1) => byLv.forEach((list, lv) => { // low = この こさより うすい うろこには 引かない
    if (lv < low || !list.length) return;
    ctx.beginPath();
    for (const [x, y, h, a] of list) arc(x + Math.cos(a) * h * dx, y + Math.sin(a) * h * dx, h * 1.04 * k, a, da);
    ctx.strokeStyle = `rgba(${rgb},${(al * lv) / 5})`;
    ctx.lineWidth = w * R.s;
    ctx.stroke();
  });
  if (!small) {
    pass('178,122,142', 0.13, 0.7, 1, 1, 0.16, 4); // つぎの うろこに おちる うすい かげ
    pass('255,255,255', 0.62, 0.42, 0.86, 0.8, -0.04, 3);
  }
  pass('168,116,136', small ? 0.3 : 0.42, small ? 0.5 : 0.24, 1, 1.12, 0);
}
function blindFish(ctx, Q, small = false) {
  const R = rig(BLIND_T, Q);
  const { P, V, pt } = R;
  const k = R.s;
  blindFin(ctx, R, { small, n: small ? 11 : 19, rose: 0.34, pts: BLIND_TAIL, base: [[49, -5], [50.6, 0], [49, 5]], tip: [[74, -17], [69.6, -7], [63.6, -0.1], [69, 7], [73.2, 17]] });
  // せびれ: つけねが 広く、かどの まるい ひくめの 形（高く とがらせると 帆に 見える）。小さい 1ぴきは すこし たおす
  blindFin(ctx, R, small ? { small, n: 8, lead: [[-1, -17], [4.6, -23], [10.6, -27.4]],
    pts: [[-1.6, -15.6, 1], [1.4, -20.4], [6.4, -25], [10.6, -27.8], [12.8, -27.8], [15.4, -24.4], [17.8, -20.4], [18.4, -17.6], [16.4, -12, 1]], base: [[-0.6, -16.4], [14.6, -13.6]], tip: [[11.4, -28], [15.4, -24.4], [18.4, -18]] }
    : { n: 11, lead: [[-1, -17], [2.2, -23.8], [5.4, -29.4], [7.4, -31.8]],
      pts: [[-1.6, -15.8, 1], [0.6, -20.8], [3.4, -26.4], [6.2, -30.8], [8.2, -32.6], [10.4, -32.3], [13.2, -28.8], [16, -24.8], [17.8, -21.4], [18.2, -18.8], [17.4, -16], [15.6, -12, 1]], base: [[-0.6, -16.6], [15, -13.6]], tip: [[7.8, -32.6], [13.2, -28.8], [18.3, -18.8]] });
  // あぶらびれ: すじの ない 小さな 肉の ひだ
  shape(ctx, P([[33, -6.4, 1], [35.4, -8.8], [38.2, -9.9], [41, -10.2], [42.4, -9.7], [42, -8.8], [40.4, -7.9], [39, -5, 1]]), lgrad(ctx, ...pt(36.6, -7), ...pt(41, -10.2), ['#f1ccd0', 'rgba(247,226,228,0.92)', 'rgba(250,240,242,0.85)']), 'rgba(176,122,136,0.7)', 0.36 * Math.max(k, 0.62));
  // しりびれ: つけねが 長く、前が 高く、ふちは ゆるく へこむ
  blindFin(ctx, R, { small, n: small ? 12 : 22, lead: [[11, 13.2], [13.8, 19], [17, 23.8]],
    pts: [[10.4, 11.6, 1], [12.8, 17.4], [15.6, 22.2], [17.8, 24.6], [19.8, 24.4], [22, 21.2], [25.8, 17.4], [31, 14.6], [36.8, 12.6], [41.2, 11], [42.6, 9.8], [41.6, 7.6], [39.6, 4.8, 1]], base: [[11.4, 12.8], [38.8, 5.6]], tip: [[18, 24.8], [22, 21.2], [28.6, 15.6], [42.4, 10.4]] });
  // はらびれ: むこうがわの 1まいを うすく のぞかせる
  if (!small) blindFin(ctx, R, { n: 6, rose: 0.24, ink: 0.6, edge: 0.34, pts: [[-1, 14.4, 1], [3, 18.4], [7, 21.2], [9.8, 22.4], [10.6, 21.4], [9.8, 18.4], [8, 15], [5.6, 12.4, 1]], base: [[-0.4, 15], [4.4, 14]], tip: [[9.4, 22.4], [10.6, 21], [8.8, 16.4]] });
  blindFin(ctx, R, { small, n: small ? 5 : 8, lead: [[-5.6, 16], [-2.6, 20.4], [1.6, 24]],
    pts: [[-6, 14.8, 1], [-3.6, 19.2], [-0.4, 22.8], [2.2, 24.6], [3.6, 24.2], [4.6, 21.4], [4.8, 18], [4, 13.8, 1]], base: [[-5.4, 15.8], [2.8, 14.9]], tip: [[2, 24.6], [4.2, 22.8], [4.9, 18]] });
  within(ctx, R.body, () => {
    paintSkin(ctx, R, BLIND_SKIN, small ? 9 : 24);
    const H = (x, y, rx, ry, rgb, a) => haze(ctx, ...pt(x, y), rx * k, ry * k, rgb, a);
    // 血の いろが すける ところ: せぼねに そった すじ・ひれの つけね（ほおには おかない。まるい 赤みは てれた ほおに 見える）
    soft(ctx, V([[-22, 0.4], [-8, 0.42], [14, 0.45], [34, 0.48], [51, 0.5]]), 5.6 * k, '224,120,138', 0.26, small ? 3 : 6);
    H(7, -15.6, 11, 4, '222,116,132', 0.36);
    H(25, 10, 16, 3.8, '222,116,132', 0.34);
    H(-1.6, 15.4, 6, 3.4, '222,116,132', 0.34);
    H(-12, 7.6, 15, 8, '196,176,190', 0.32); // おなかの ふくろが うすく すける
    H(-10, 11.4, 14, 4.4, '255,255,255', 0.42);
    blindScales(ctx, R, small);
    if (!small) {
      soft(ctx, V([[-24, 0.24], [-6, 0.21], [12, 0.23], [34, 0.3]]), 3.4, '255,255,255', 0.4, 6); // わきばらの 上の てり
      soft(ctx, V([[-24, 0.9], [-8, 0.93], [8, 0.92], [22, 0.9]]), 4.6, '176,128,142', 0.2, 6); // おなかの 下の かげ
    }
    blindHead(ctx, R, small);
    blindPores(ctx, R, small);
    if (small) for (const w of [7, 4]) stroke(ctx, R.cut(5), 'rgba(170,80,100,0.045)', w * k);
    else for (const [w, d] of [[11, 6.4], [8.6, 5.8], [6.4, 5.2], [4.6, 4.6], [3, 4], [1.6, 3.6]]) stroke(ctx, R.cut(d), 'rgba(170,88,108,0.03)', w);
  });
  skinTail(ctx, R, BLIND_TAIL, BLIND_SKIN, 10, small ? 4 : 11);
  haze(ctx, ...pt(49.6, 0), 8 * k, 5 * k, '222,120,136', 0.3); // おの つけねの 赤み（からだの 中だけに ぬると たての さかいが 出る）
  blindRim(ctx, R, small);
  // 口: すこし 上むきの みじかい 線。かどは たいらに 止める（ななめに 長く 下げると、おこった 顔に 見える）
  taper(ctx, P([[-49.6, -0.9], [-48.2, -0.3], [-46.6, 0.2], [-45, 0.3]]), 0.5 * Math.max(k, 0.7), small ? 'rgba(150,76,92,0.5)' : 'rgba(150,76,92,0.78)', 0.36, 0.12);
  // むなびれ: ガラスの ように うすく、うしろの うろこが すける
  blindFin(ctx, R, { small, n: small ? 5 : 10, rose: 0.2, ink: 0.62, edge: 0.42, tone: 'rgba(255,252,254,0.3)', lead: [[-25.4, 8.4], [-18.4, 10.4], [-10.6, 14.4]],
    pts: [[-25.8, 7.8], [-20.6, 8.8], [-14.6, 11.4], [-9.8, 14.6], [-8.2, 16.6], [-9.2, 18], [-13, 18.2], [-18.6, 16.6], [-23, 13.8], [-25.8, 11.2]], base: [[-26, 7.8], [-25.8, 11.4]], tip: [[-9.4, 14.8], [-8.4, 17], [-12.4, 18.2], [-18, 16.8]] });
}
const gillX = (y) => { // えらぶたの ふちの x（うろこは ここから うしろだけ）
  for (let i = 0; i < BLIND_GILL.length - 1; i++) {
    const [a, b] = [BLIND_GILL[i], BLIND_GILL[i + 1]];
    if (y >= a[1] && y <= b[1]) return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1]));
  }
  return y < 0 ? BLIND_GILL[0][0] - (BLIND_GILL[0][1] - y) * 0.6 : BLIND_GILL[5][0];
};
const BLIND_SKIN = [[0, '#e8c5c8'], [0.1, '#efd3d5'], [0.24, '#f6e5e5'], [0.42, '#fbefee'], [0.6, '#fdf7f6'], [0.8, '#fbf3f2'], [0.92, '#f5e5e6'], [1, '#ecd2d5']];
// あたま: からだと 同じ はだを つづけ、ほねは うすい 線で すかす（べつの 色で ぬると おめんを かぶせた ように 見える）
function blindHead(ctx, R, small) {
  const { P, pt } = R;
  const k = R.s;
  const H = (x, y, rx, ry, rgb, a) => haze(ctx, ...pt(x, y), rx * k, ry * k, rgb, a);
  const lid = [[-33.4, -10.2], ...BLIND_GILL, [-35, 8], [-35.4, 0]];
  within(ctx, P(lid), () => {
    // えらの 赤みは、うすい えらぶたの 下に たて長に ぼんやり すかす。すじ（えらの ひだ）は ふちに そって まげる（まるい 点に すると ほおべにに 見える）
    H(-25.4, 0.6, 5.6, 13.4, '214,92,112', small ? 0.4 : 0.44);
    if (!small) for (const d of [0, 1.5, 3, 4.4]) taper(ctx, P([[-27.6 - d, -5.6 + d * 0.8], [-26 - d, -1], [-26.2 - d, 3.6], [-28.4 - d * 0.8, 7.6 - d * 0.5]]), 0.8, `rgba(196,72,94,${0.2 - d * 0.026})`);
  });
  // えらぶたの うしろの ほそい かげ（下へ いくほど はっきり。うなじでは はだへ きえる）
  soft(ctx, P(BLIND_GILL.slice(1).map(([x, y]) => [x + 0.9, y])), 1.7 * k, '150,74,94', 0.22, 4);
  taper(ctx, P(BLIND_GILL), 0.46 * Math.max(k, 0.62), small ? 'rgba(168,94,108,0.5)' : 'rgba(168,94,108,0.66)', 0.04, 0.12);
  if (small) { H(-41.4, -3.4, 6.6, 4.4, '194,126,140', 0.34); return; } // 目の あった ところの くぼみ
  taper(ctx, P(BLIND_GILL.slice(0, 5).map(([x, y]) => [x - 0.7, y])), 0.5, 'rgba(255,255,255,0.6)');
  H(-39, 0.4, 13, 8.6, '253,246,245', 0.62); // ほおの まるみ（はだの 帯の すじも ここで きえる）
  const bone = 'rgba(178,104,118,0.3)';
  taper(ctx, P([[-35.4, -5.6], [-34.2, -0.8], [-34.6, 4], [-37, 7.8], [-41, 8.9]]), 0.42, bone); // まえの えらぶたの ほね
  taper(ctx, P([[-34, 6], [-30.4, 6.8], [-26.4, 6]]), 0.36, bone);
  taper(ctx, P([[-47, -0.9], [-45.2, 0.8], [-44.2, 2.8], [-44, 4.4]]), 0.36, bone); // 上あごの ほね
  taper(ctx, P([[-47.4, 3], [-44, 6], [-40, 8]]), 0.4, bone); // 下あごの ほね
  // 目の あった ところ: はだに おおわれた あさい くぼみ。光は 左上から なので、左上の ふちが かげり、右下が ひかる。ぼかした かげだけで 見せる（線や 三日月に すると、とじた 目や まゆに 見える）
  H(-41.7, -3.5, 6.8, 4.8, '194,126,140', 0.42);
  H(-39.8, -1.8, 5, 3.3, '255,250,250', 0.95);
  H(-44.4, -7, 5, 1.6, '255,255,255', 0.5); // ひたいの てり
  H(-46.6, 1.8, 3, 2.4, '255,255,255', 0.3);
  // はなの あな（みじかい すじを 2つ。まるく すると 小さな 目に 見える）
  taper(ctx, P([[-48, -4.5], [-47.4, -5], [-46.7, -5]]), 0.36, 'rgba(150,74,90,0.55)');
  taper(ctx, P([[-46.3, -5.6], [-45.7, -5.9], [-45.1, -5.7]]), 0.3, 'rgba(150,74,90,0.4)');
  // みずの うごきを かんじる あな: 目の あった ところの 下・下あご・まえの えらぶた・ひたい。小さく、こさも 間かくも ふぞろいに（そろえると びょうや ぬい目に 見える）
  const r = seeded(5428);
  const line = (pts, n) => resample(pts, n).map(([x, y]) => [x + (r() - 0.5) * 1, y + (r() - 0.5) * 0.7, 0.12 + r() * 0.1]);
  const pores = [...line([[-47, -2.6], [-45.2, -0.4], [-41.6, 1.6], [-38, 1.2], [-36.2, -1.6]], 9), ...line([[-46.8, 4.4], [-43.4, 7.3], [-39.6, 9]], 5), ...line([[-35.6, 6], [-33.4, 2.6], [-33.2, -2.6]], 5), ...line([[-44.6, -6.9], [-40.4, -8.4], [-36, -9.9]], 3)];
  discs(ctx, pores.map(([x, y, q]) => [...pt(x + 0.06, y + 0.12), q * 1.7]), 'rgba(255,255,255,0.55)');
  [0.6, 0.42].forEach((a, m) => discs(ctx, pores.filter((_, i) => (i % 3 === 1) === !!m).map(([x, y, q]) => [...pt(x, y), q]), `rgba(166,84,104,${a})`));
}
// からだの よこの 1れつの てん（うろこ 1まいに 1つ。えらの うしろで すこし さがり、まんなかから まっすぐ おへ）。
// うろこの 列と 同じ 間かくで、うろこに うまった みじかい くだの ように 描く。こい まるを まっすぐ ならべると ぬい目に 見える
function blindPores(ctx, R, small) {
  const r = seeded(5429);
  const list = [];
  for (let x = -22.6; x < 48;) {
    const t = (x + 22.6) / 70.6;
    const h = (R.botY(x) - R.topY(x)) / BLIND_ROWS;
    const v = 0.5 - 0.11 * (1 - t) ** 3 + 0.018 * Math.sin(t * PI);
    list.push([x + h * 0.4, v + (r() - 0.5) * 0.014, (small ? 0.62 : 0.25 + h * 0.07 + r() * 0.05) * (1 - t * 0.12)]);
    x += blindStep(R, x) * (small ? 1.8 : 1);
  }
  const at = list.map(([x, v, q]) => [...R.at(x, v), q * R.s]);
  taper(ctx, at, 1.3 * R.s, 'rgba(214,132,150,0.24)', 0.3, 0.1);
  if (small) { discs(ctx, at, 'rgba(172,94,112,0.62)'); return; }
  discs(ctx, at.map(([x, y, q]) => [x + 0.06, y + 0.26, q * 1.35]), 'rgba(255,255,255,0.6)');
  lines(ctx, list.map(([x, v, q]) => [R.at(x - q * 2, v), R.at(x, v)]), 'rgba(178,104,124,0.42)', 0.34); // あなへ つづく くだ
  discs(ctx, at, 'rgba(168,92,112,0.78)');
}
// どうくつの 石: みずに けずられた 白っぽい 石灰岩。上の 面は あかるく、手前の 面は すこし くらい。りんかくは でこぼこに（なめらかな 小山に すると パンに 見える）。
// さかなの 下に うすく 置く（たかく すると かげで さかなと くっつく）
const BLIND_STONES = [
  [[17.4, 38], [18.4, 35.8], [22, 34.7], [26, 35.2], [28.6, 37], [27.6, 38.2]],
  [[27, 38.3], [28, 36.9], [31, 36.5], [33.6, 37.4], [33.4, 38.4]],
  [[-53, 37.6], [-52.4, 34.6], [-49.4, 32], [-45.6, 31, 1], [-41, 29.6], [-34, 29.2], [-29.6, 29.8, 1], [-25, 29], [-15, 29.6], [-10.4, 31], [-7.6, 32.2, 1], [-1, 32.2], [6, 33.4], [10.4, 34.2, 1], [15, 35], [18.4, 37], [17, 38.4], [-6, 38.8], [-34, 38.7], [-51, 38.4]],
  [[-58, 38], [-57.2, 36.2], [-54.4, 35.3], [-51.4, 36.2], [-50.4, 38], [-52, 38.6], [-56.8, 38.6]],
];
function blindStones(ctx) {
  const r = seeded(5427);
  for (const [x, rx] of [[-18, 38], [24, 11]]) haze(ctx, x, 38.6, rx, 1.5, '120,106,92', 0.42); // 石の 下の かげ
  for (const q of BLIND_STONES) {
    const [x0, y0, x1, y1] = bbox(q);
    const [w, h] = [x1 - x0, y1 - y0];
    shape(ctx, q, lgrad(ctx, 0, y0, w * 0.04, y1, ['#f7f3ed', '#efe9e0', '#ddd5c9', '#cbc1b4']), '#b5a99a', 0.36);
    within(ctx, q, () => {
      if (w > 40) {
        // 手前の 面: 上の 面との さかいは でこぼこの おれ線
        const lip = [[-54, 35], [-48, 33.6], [-43, 34.2], [-37, 32.4], [-30, 33.2], [-24, 32], [-17, 33.2], [-11, 34.6], [-3, 34.4], [4, 35.8], [12, 36.2], [20, 37.4]];
        for (const d of [0, 0.5, 1.1, 1.8]) shape(ctx, [...lip.map(([x, y]) => [x, y + d, 1]), [20, 40, 1], [-54, 40, 1]], 'rgba(150,136,120,0.13)');
        lines(ctx, [lip.slice(0, 7), lip.slice(7)], 'rgba(255,253,248,0.7)', 0.4);
        for (const c of [[[-43, 34.2], [-42, 36.4], [-43.4, 38.6]], [[-24, 32], [-23, 34.6], [-24.4, 36.4]], [[-11, 34.6], [-10.4, 36.6], [-8.6, 38.6]], [[-34, 29.4], [-32.6, 31], [-30, 33.2]]]) taper(ctx, c, 0.42, 'rgba(130,114,96,0.42)');
        haze(ctx, -36, 31.4, 13, 2, '255,255,252', 0.7);
      } else haze(ctx, x0 + w * 0.36, y0 + h * 0.3, w * 0.32, h * 0.32, '255,254,250', 0.9);
      const g = [];
      for (let i = 0; i < w * 0.7; i++) g.push([x0 + r() * w, y0 + r() * h, 0.1 + r() * 0.18]);
      discs(ctx, g, 'rgba(128,112,94,0.34)');
    });
  }
}
// うしろの 1ぴき: むこうへ 向きを かえて いるので、うしろ半分が ちぢみ、からだも すこし まがる（大きな さかなを 小さく うつした だけに しない）
function farther(x0, y0, ang, s) {
  const T = tilt(ang, s, x0, y0);
  const B = bent([[-50, 2.4], [-24, -0.6], [0, -1], [24, 2.4], [50, 9.6]], -50, 50);
  return Object.assign((x, y) => {
    const [a, b] = B(x, y);
    return T(-(a < -10 ? a : -10 + (a + 10) * (0.94 - (a + 10) * 0.0011)), b);
  }, { s });
}
const BLIND_AT = tilt(-0.13, 1, -4, 0); // 大きな 1ぴきの むき（口先を すこし 下げて 石に そって およぐ）。しるしの 場所も これで 出す
const blindCavefish = {
  group: 'characin', level: 3, similar: ['neonTetra', 'glassCatfish'],
  box: [-61, -42, 73, 41],
  draw(ctx) {
    blindStones(ctx);
    blindFish(ctx, farther(-36, -31, -0.1, 0.36), true);
    blindFish(ctx, BLIND_AT);
  },
};
const riverCavefish = {
  box: [-64, -37, 66, 30],
  draw(ctx) { drawRiver(ctx, tilt(0.03, 1, 0, 0)); },
};

// ---------- キノボリウオ（アナバス） ----------
// 資料の 数字（文だけ）: 長さ（おびれを のぞく）は ふかさの 3ばい、あたまは 長さの 1/3。せびれの とげ 16〜20本・しりびれの とげ 9〜11本。
//   えらぶたの ふちに ほそい とげが のこぎりの ように ならぶ。くろい 点は えらぶたの うしろの ふち（小さい）と おの つけね（大きい）。おびれは ゆるく まるい。
//   りくでは えらぶたと むなびれを ひろげて つっぱり、おで おして すすむ。
// この 絵: からだ 118・ふかさ 39.4（3.0ばい）、とげ 17本。1まいめは 前を 15度 もちあげ、えらぶたを りんかくの 外へ 出す（出さないと かげが ふつうの さかなに なる）
const ANABAS_T = {
  top: [[-66, 0.6], [-65, -3], [-60, -7.6], [-52, -12], [-42, -15.8], [-30, -18.6], [-16, -20], [0, -19.8], [16, -18], [30, -14.8], [40, -11.6], [47, -9.8], [53, -9.4]],
  bot: [[-66, 0.6], [-64, 5.4], [-58, 9.8], [-49, 14], [-38, 17], [-24, 19], [-8, 19.4], [8, 18], [22, 15.4], [34, 12.2], [44, 9.8], [53, 9.2]],
};
const ANABAS_SKIN = [[0, '#4a4e2c'], [0.12, '#5f6438'], [0.3, '#83834b'], [0.5, '#a9a066'], [0.7, '#cabd86'], [0.88, '#e4d9ae'], [1, '#d9cb9c']];
const ANABAS_TAIL = [[46, -9.4, 1], [53, -9.2], [59.6, -12.4], [66, -15], [72.4, -14.4], [76, -9.4], [77.4, -1], [76.4, 7.6], [72.6, 13], [66, 14.4], [59.6, 12], [53, 9], [46, 9.2, 1]];
// とげの ある 長い ひれ: 前の とげは みじかく、まくは とげの あいだで へこむ。うしろの やわらかい ところは すこし 高く まるい
function anabasFin(line, xs, h, lean, dir, softTip) {
  const y = (x) => lineY(line, x);
  const tips = xs.map((x, i) => [x + lean, y(x) + dir * h(i / (xs.length - 1))]);
  const top = [];
  tips.forEach((t, i) => {
    top.push([...t, 1]);
    const n = tips[i + 1];
    if (n) top.push([lerp(t[0], n[0], 0.45), lerp(t[1], n[1], 0.45) - dir * 2]);
  });
  return { pts: [[xs[0] - 1.4, y(xs[0]) - dir * 1.6, 1], ...top, ...softTip, [softTip[softTip.length - 1][0] - 2, y(softTip[softTip.length - 1][0]) - dir * 2, 1]], spikes: xs.map((x, i) => [[x, y(x) - dir], tips[i]]) };
}
// えらぶたの ふちの とげの ならび: みじかく、だいたい 同じ 間かくで、どれも うしろを むく（ang(t) = むき。0 で まうしろ）。
// むきが ばらばらだと、こんがらかった 線の らくがきに 見える
function thorns(ctx, P, line, n, len, ang, edge) {
  const r = seeded(5434);
  const c = resample(line, n * 2 + 1);
  for (let i = 1; i < c.length - 1; i += 2) {
    const t = i / (c.length - 1);
    const k = len(t) * (0.88 + r() * 0.24);
    const a = ang(t);
    const [p, q] = [mix(c[i - 1], c[i + 1], 0.12), mix(c[i - 1], c[i + 1], 0.88)];
    shape(ctx, P([[...p, 1], [c[i][0] + Math.cos(a) * k, c[i][1] + Math.sin(a) * k, 1], [...q, 1]]), '#efe6bd', edge, 0.36);
  }
}
function drawAnabas(ctx, Q, walk) {
  const tail = walk ? ANABAS_TAIL.map(([x, y, c]) => (x > 54 ? [x, y * 0.9, c] : [x, y, c])) : ANABAS_TAIL; // あるく ときは おびれを すこし すぼめて どろを おす
  const R = rig(ANABAS_T, Q);
  const { P, V, pt } = R;
  const edge = '#2b2a17';
  const ray = 'rgba(48,40,18,0.45)';
  const tone = ['#b3a269', '#8c7b4a', '#57502f'];
  const xs = [];
  for (let i = 0; i < 17; i++) xs.push(-25 + i * 2.95 + (i % 3) * 0.12);
  const dorsal = anabasFin(ANABAS_T.top, xs, (t) => (t < 0.25 ? 5.6 + t * 14 : 9.1 - (t - 0.25) * 1.4), 3.4, -1, [[30, -26.4], [36, -26.8], [42, -25], [47, -20.6], [49, -15.4], [48.4, -11]]);
  const ax = [];
  for (let i = 0; i < 10; i++) ax.push(3 + i * 2.7);
  const anal = anabasFin(ANABAS_T.bot, ax, (t) => (3.6 + Math.min(1, t * 2.4) * 2.6) * (walk ? 0.34 : 1), 3, 1, walk ? [[34, 14.6], [39.4, 14.4], [44.6, 13.2], [48, 11.6], [47.6, 9.4]] : [[34, 22.4], [39.4, 22.8], [44.6, 20.6], [47.8, 16.4], [47.6, 11]]); // あるく ときは たたむ（どろに つけると かげが ひとかたまりに なる）
  const drawSpiny = (f, base, softB, softT) => {
    const pts = P(f.pts);
    fin(ctx, pts, tone, edge, { width: 0.5 });
    within(ctx, pts, () => {
      for (const [w, a] of [[8, 0.1], [5, 0.12], [2.6, 0.14]]) stroke(ctx, P(base), `rgba(26,20,6,${a})`, w);
      for (const [a, b] of f.spikes) {
        stroke(ctx, P([a, b]), 'rgba(34,28,12,0.62)', 0.95, false);
        stroke(ctx, P([a, b]), 'rgba(255,246,214,0.5)', 0.35, false);
      }
      const [b, t] = [resample(softB, 9), resample(softT, 9)];
      lines(ctx, b.map((q, i) => P([q, t[i]])), ray, 0.4);
    });
  };
  // おびれ
  rigFin(ctx, R, { pts: tail, base: [[50, -8.6], [51, 0], [50, 8.6]], tip: [[67, -14], [76, -8.6], [77.4, 0], [76, 8], [67, 13.4]], n: 15, branch: true, ray, shade: false }, tone, edge);
  drawSpiny(dorsal, xs.map((x) => [x, R.topY(x)]).concat([[34, R.topY(34)], [47, R.topY(47)]]), [[25, R.topY(25)], [46, R.topY(46)]], [[29, -26], [36, -26.8], [43, -24.4], [48.8, -16]]);
  drawSpiny(anal, ax.map((x) => [x, R.botY(x)]).concat([[34, R.botY(34)], [46, R.botY(46)]]), [[30, R.botY(30)], [45, R.botY(45)]], walk ? [[33.6, 14.6], [39.4, 14.4], [45, 13], [47.8, 11.4]] : [[33.6, 22.2], [39.4, 22.8], [45, 20], [47.6, 14.4]]);
  // はらびれ（むなびれの 下。とげ 1本と やわらかい すじ。あるく ときは うしろへ ねかせて、おなかと どろの あいだに しまう）
  rigFin(ctx, R, walk
    ? { pts: [[-3, 17.4, 1], [2, 20.4], [7.4, 22], [13.6, 21.4, 1], [12, 18.8], [9, 16]], base: [[-2, 17.6], [8, 16.6]], tip: [[13.2, 21.2], [12, 18.8]], n: 7, spines: 1, branch: true, ray, shade: false }
    : { pts: [[-23, 17.4, 1], [-19, 23.4], [-13, 29], [-7, 31.4, 1], [-7, 25.6], [-9.6, 18]], base: [[-22, 17.6], [-10.6, 18]], tip: [[-7.6, 31], [-7, 25]], n: 7, spines: 1, branch: true, ray, shade: false }, tone, edge);
  const gill = [[-33, -17], [-27.4, -10.6], [-25, -3], [-25.6, 5], [-29.6, 12.4], [-36, 17]];
  within(ctx, R.body, () => {
    paintSkin(ctx, R, ANABAS_SKIN, 18);
    scaleRows(ctx, R, { rows: 11, from: -47, to: 55, fadeIn: 14, fadeOut: 9, color: 'rgba(44,38,14,0.42)', light: 'rgba(255,248,206,0.32)', width: 0.42, tint: ['rgba(255,246,200,0.12)', 'rgba(50,54,22,0.12)'], seed: 5431, ok: (x, v) => v > 0.02 && v < 0.98 });
    // うろこ 1まいずつの うすい くすみ（よこじまや たての おびに しない＝ブルーギル・オヤニラミに 見える）
    const r = seeded(5432);
    for (let i = 0; i < 14; i++) {
      const x = -22 + r() * 72;
      haze(ctx, ...R.at(x, 0.12 + r() * 0.5), 2.4 + r() * 3, 1.6 + r() * 1.6, '48,46,20', 0.12 + r() * 0.1);
    }
    soft(ctx, V([[-24, 0.24], [-4, 0.21], [18, 0.23], [44, 0.3]]), 4, '250,246,206', 0.3, 7);
    taper(ctx, V([[-24, 0.36], [-6, 0.34], [12, 0.37], [25, 0.42]]), 0.6, 'rgba(40,34,12,0.4)'); // 側線は とちゅうで きれて、下から また はじまる
    taper(ctx, V([[23, 0.54], [38, 0.53], [52, 0.5]]), 0.6, 'rgba(40,34,12,0.4)');
    anabasHead(ctx, R, gill, walk);
    rimShade(ctx, R, '20,18,4', 0.036, 11);
  });
  skinTail(ctx, R, tail, ANABAS_SKIN, 9);
  // おの つけねの くろい まるい もよう。まんなかほど こく、ふちは うろこ 1まいぶん ぼかす。形も すこし いびつに
  // （くっきりした 丸や、まわりの 白っぽい わは、うしろの 目・あな・ボタンに 見える）
  for (let k = 0; k < 9; k++) shape(ctx, P(ell(0, 0, 1, 1, 12).map(([x, y], i) => [47 + x * (6.8 - k * 0.42) * (0.96 + Math.sin(i * 2.3) * 0.05), 0.2 + y * (7.2 - k * 0.44) * (0.96 + Math.cos(i * 1.9) * 0.05)])), 'rgba(26,24,14,0.27)');
  scaleRows(ctx, R, { rows: 11, from: 40, to: 54, color: 'rgba(12,10,4,0.3)', light: 'rgba(196,186,130,0.2)', width: 0.4, ok: (x, v) => v > 0.2 && v < 0.8 });
  rimLine(ctx, R, edge, 0.75, tail);
  // 口（すこし うわむき。目の 前まで）
  taper(ctx, P([[-65.8, 1.4], [-62.4, 2.5], [-59, 2.9], [-55.8, 2.7]]), 1, 'rgba(24,20,8,0.85)', 0.5);
  taper(ctx, P([[-64.8, 3.2], [-61.6, 4.6], [-57.6, 5.2]]), 0.7, 'rgba(255,246,206,0.45)');
  haze(ctx, ...pt(-49.4, -4.6), 6.6, 6, '30,26,8', 0.32);
  eye(ctx, ...pt(-49.6, -5), 4.3, { iris: '#b5702a', pupilR: 0.58, ring: 'rgba(20,14,4,0.85)' });
  if (walk) {
    anabasFlap(ctx, R, edge);
    // むなびれは おうぎに ひろげて どろに あてる（ほそい 棒に すると あしに 見える）
    fanFin(ctx, R, [[-19.6, 7], [-18.6, 13]], [[-9.4, 4.8], [-2, 6.4], [3.8, 10.4], [6.6, 15.4], [5.6, 20], [1.4, 22.4], [-4.6, 22.6], [-10.6, 20.2]], ANABAS_PEC, edge, 'rgba(70,42,14,0.5)');
  } else fanFin(ctx, R, [[-22.2, 3], [-21.8, 9]], [[-10.6, -1], [-4, 0], [1, 3.4], [3.2, 8.2], [1.8, 12.8], [-3, 15.6], [-9.4, 16], [-14.6, 14.6]], ANABAS_PEC, edge, 'rgba(70,42,14,0.5)');
}
const ANABAS_PEC = [[200, 124, 62], [198, 156, 94], [146, 112, 64]]; // むなびれ（つけねは こい オレンジいろ。ぜんたいを オレンジに すると 貝がらを はった ように 見える）
function anabasHead(ctx, R, gill, walk) {
  const { P, pt } = R;
  // ほおと えらぶたの 骨の 板。はだは からだと ひとつづきの まま、うろこを ほおから すこしずつ こく する（べつに ぬると 切りとった 線が 出る）
  haze(ctx, ...pt(-42, 2), 10, 9, '236,222,160', 0.3);
  haze(ctx, ...pt(-58, -2), 7, 5, '236,222,160', 0.2);
  soft(ctx, P([[-60, -4], [-54, -11], [-44, -15]]), 2.4, '240,232,180', 0.22, 4);
  // 前の えらの 骨（ふちに こまかい ぎざぎざ）
  const pre = [[-40, -9], [-37.4, -2], [-38.4, 6], [-43.4, 11.6], [-50, 12]].map(([x, y]) => (walk ? [x - 3.4, y - 0.4] : [x, y]));
  taper(ctx, P(pre), 0.9, 'rgba(40,34,12,0.6)');
  taper(ctx, P(pre.map(([x, y]) => [x - 0.9, y - 0.2])), 0.7, 'rgba(255,246,200,0.4)');
  lines(ctx, [P([[-54.6, 5], [-51.6, 7.6]]), P([[-56.6, 6.4], [-53.8, 9]])], 'rgba(40,34,12,0.35)', 0.5);
  oval(ctx, ...pt(-59, -3.6), 0.8, 0.55, 'rgba(24,20,8,0.75)');
  if (walk) {
    // ひらいた えらぶたの うしろの すきま: くらい かげだけ（赤く すると けがに 見える）
    soft(ctx, P([[-32, -13], [-24, -7.6], [-20, 1], [-18.6, 9], [-19, 18]]), 7, '22,18,6', 0.85, 8);
  } else {
    soft(ctx, P(gill.map(([x, y]) => [x + 1.8, y])), 3.4, '26,22,8', 0.42, 5);
    // とげは えらぶたの 骨 2まいぶんの かたまりで（あいだを すこし あける）
    thorns(ctx, P, [[-28.2, -11.4], [-25.6, -5.4], [-25, -0.6]], 5, () => 3.3, (t) => -0.1 + t * 0.14, 'rgba(36,30,10,0.85)');
    thorns(ctx, P, [[-25.1, 1.6], [-26, 6.4], [-29.4, 12.2], [-33.4, 15.4]], 7, (t) => 3.6 - t * 0.7, (t) => 0.08 + t * 0.32, 'rgba(36,30,10,0.85)');
    stroke(ctx, P(gill), 'rgba(36,30,10,0.8)', 0.8);
    stroke(ctx, P(gill.map(([x, y]) => [x - 1, y])), 'rgba(255,246,206,0.45)', 0.6);
    haze(ctx, ...pt(-28.6, -7), 3.6, 3.4, '24,22,12', 0.85);
  }
}
// ひらいて つっぱった 手前の えらぶた: 目の うしろの ちょうつがいで ひらく、べつの かたい 骨の 板。のどから おなかへの 線は その おくを ひとつづきに 通り、
// 板の 下の かどだけが おなかの 線から 出て（からだの ふかさの 15% くらい）どろを つかむ。
// あごの 線を 板の 先まで のばすと、あたまが 三角に はれた 魚に 見える。
// 下の ふちは まっすぐ ぎみに、うしろの 下に かどを つくる（ぐるりと まるい だ円に すると、ほおに はった 耳や ひだに 見える）
const ANABAS_OPEN = [[-37, -12.8], [-31.4, -11], [-26.8, -5.8], [-23.8, 1], [-21.4, 8], [-19.4, 14.6], [-17.8, 20.6], [-18.8, 24], [-22.4, 24.7], [-28.8, 21.9], [-34.6, 17.6], [-39.4, 12.4]];
function anabasFlap(ctx, R, edge) {
  const { P, pt } = R;
  const free = ANABAS_OPEN;
  const skin = ramp(ANABAS_SKIN.slice(0, 6));
  // からだの 色を そのまま 下へ つづける（1 より 下は すこしずつ かげ）
  const tone = lgrad(ctx, ...pt(-33, -18), ...pt(-33, 26), Array.from({ length: 12 }, (_, i) => { const v = (i / 11) * 1.22; return v < 1 ? skin(v * 0.86) : ['#cfc18f', '#bfb07c', '#a99b67'][Math.min(2, Math.floor((v - 1) * 14))]; }));
  // とげは うしろの ふちに、うしろへ ねかせて ならべる（下の ふちに つけると、鳥の つめや あしに 見える）
  thorns(ctx, P, free.slice(1, 4), 5, () => 3.8, (t) => -0.12 + t * 0.12, edge);
  thorns(ctx, P, [[-23.2, 3], ...free.slice(4, 7), [-19.2, 22.8]], 8, (t) => 4.2 - t * 0.6, (t) => 0.04 + t * 0.4, edge);
  // 前の ふちは ずらしながら うすく 重ねて、ほおとの さかいを けす（ほおは からだと ひとつづきの はだ）
  ctx.save();
  for (let j = 0; j < 7; j++) {
    ctx.globalAlpha = j === 6 ? 1 : 0.3;
    shape(ctx, P([...free, [-44.4 + j * 0.8, 6], [-44 + j * 0.8, -4]]), tone);
  }
  ctx.restore();
  within(ctx, P([...free, [-41, 5], [-40.4, -5]]), () => {
    haze(ctx, ...pt(-31, 4), 6, 10, '255,248,212', 0.16); // かたい 板の てり
    // からだと 同じ うろこを のせる（ほねの すじを 扇の ように ひろげると、貝に 見える）
    const sc = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
      const [x, y] = [-39.6 + j * 3.5 + (i % 2) * 1.75, -8.6 + i * 3.6];
      if (x < -27.4 + i * 0.85) sc.push(P([-1.2, -0.7, -0.2, 0.3, 0.8, 1.2].map((a) => [x + Math.cos(a) * 2, y + Math.sin(a) * 2])));
    }
    lines(ctx, sc, 'rgba(66,56,24,0.36)', 0.45);
    taper(ctx, P([[-39.6, 3.4], [-32, 4.4], [-23.4, 2.2]]), 0.6, 'rgba(56,46,18,0.6)'); // 上と 下の 骨の つぎめ
    // ふちの うすい かたい 骨（とげの ねもと）
    taper(ctx, P(free.slice(1, 9).map(([x, y]) => [x - 2.4, y - 0.4])), 0.8, 'rgba(66,56,24,0.5)', 0.05, 0.05);
    taper(ctx, P(free.slice(1, 9).map(([x, y]) => [x - 1.3, y - 0.2])), 0.9, 'rgba(255,248,210,0.5)', 0.05, 0.05);
    for (const w of [7, 5, 3.4, 2]) stroke(ctx, P(free.slice(1)), 'rgba(40,32,8,0.07)', w);
    haze(ctx, ...pt(-28, -6), 2.8, 2.8, '24,22,12', 0.8); // えらぶたの うしろの ふちの 小さな くろい 点
  });
  // ちょうつがい: 目の うしろの あさい みぞ。上の 半分は かげだけに して、線は 下の ふちへ むかって すこしずつ こく する
  // （上まで こい 線で かこむと、板が ほおと べつの ものに 見える）
  const hinge = [[-39.4, -7.6], [-40.6, -2], [-40.8, 5], [-39.6, 11]];
  soft(ctx, P(hinge.map(([x, y]) => [x + 1.3, y])), 3, '44,36,10', 0.16, 8);
  taper(ctx, P([[-40.8, 3], [-40.6, 8], [-39.4, 12.4]]), 0.6, 'rgba(40,34,12,0.4)', 0.02, 0.6);
  shape(ctx, snake(P(free), [0.05, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85, 0.6, 0.05], 60).outline, edge);
}
// ひとつづきの ひくい どろの つつみ。前が 高く、おの ほうへ ひくい。おなかの すぐ 下まで もりあげて、からだが どろに のって 見える ように
// （あいだを 広く あけると さかなが うかんで 見え、ぴったり くっつけると ゲームの かげで からだと ひとかたまりに なる）
const MUD_TOP = [[-72, 15.6], [-62, 13.8], [-50, 13], [-40, 13], [-28, 14], [-16, 16], [-7, 18.2], [3, 20.6], [14, 21.6], [27, 21.6], [38, 22], [46, 23.4], [54, 25], [62, 26], [74, 26.2], [86, 26.8], [98, 28.2]];
const MUD_LOW = [[90, 30.6], [72, 31.2], [50, 29.8], [30, 26.8], [8, 25.8], [-18, 21.6], [-44, 18.6], [-62, 17.2]];
function mudPatch(ctx) {
  const pts = [...MUD_TOP, ...MUD_LOW];
  shape(ctx, pts, lgrad(ctx, 0, 15, 0, 31, ['#cdbd9f', '#bfae8e', '#cdbfa4', '#e2d8c4']));
  within(ctx, pts, () => {
    const r = seeded(5433);
    for (let i = 0; i < 22; i++) {
      const x = lerp(-66, 94, r());
      shape(ctx, ell(x, lineY(MUD_TOP, x) + 0.8 + r() * 3.4, 2 + r() * 5, 0.4 + r() * 0.7, 8), i % 3 ? 'rgba(90,70,44,0.15)' : 'rgba(255,255,255,0.34)');
    }
    haze(ctx, 18, 22.8, 32, 2.6, '60,44,24', 0.5); // おなかの かげ
    // くぼみに のこった 水の てり
    shape(ctx, [[62, 27.4], [70, 28.2], [78, 27.9], [85, 27.8], [78, 29.4], [68, 29.6]], 'rgba(214,228,234,0.75)');
  });
  taper(ctx, MUD_TOP, 0.55, 'rgba(110,88,60,0.75)');
  // うねった とおった あと（おびれの うしろへ。だんだん うすく）
  taper(ctx, [[74, 27], [79, 26.7], [83, 28], [88, 27.4], [93, 28.8]], 1.5, 'rgba(92,70,42,0.5)');
}
// ささった ところの まわりに もりあがった どろ（手前に 描く。とげと ひれの 先が どろに しずむ）
function mudDent(ctx, list) {
  for (const [x, y, w] of list) {
    haze(ctx, x, y - 0.2, w * 1.15, 1.5, '60,44,24', 0.6);
    shape(ctx, [[x - w, y + 0.9], [x - w * 0.6, y - 0.1], [x - w * 0.15, y + 0.5], [x + w * 0.3, y - 0.2], [x + w * 0.75, y + 0.2], [x + w, y + 1], [x + w * 0.5, y + 1.5], [x - w * 0.5, y + 1.5]], '#cdbd9f', 'rgba(120,98,70,0.45)', 0.3);
  }
}
function blades(ctx, list) {
  for (const [x, y, dx, h, w] of list) {
    shape(ctx, snake([[x, y], [x + dx * 0.24, y - h * 0.5], [x + dx, y - h]], [w, w * 0.8, 0.1], 14).outline, lgrad(ctx, x, y, x + dx, y - h, ['#6f8f45', '#8fb35c', '#b9d486']), 'rgba(70,98,40,0.75)', 0.35);
  }
}
// あるく すがたの せぼね: 前を 15度 ほど もちあげ、おは 下へ まげて どろを おす
// あたまから せなかまでは ひとつづきの ゆるい 線（首で おれると、つぎはぎの さかなに 見える）
const WALK = bent([[-66, -20.4], [-36, -12.4], [-6, -4.8], [22, 1.6], [39, 5.6], [51, 11]], -66, 53);
const climbingPerch = {
  group: 'labyrinth', level: 2, similar: ['snakehead', 'archerfish'],
  box: [-73, -36, 99, 32],
  draw(ctx) {
    mudPatch(ctx);
    drawAnabas(ctx, WALK, true);
    mudDent(ctx, [[-35.4, 13.6, 5], [-9.6, 17.2, 5.4], [59, 26.6, 6]]);
    blades(ctx, [[88, 27.6, 5, 16, 1.7], [90.6, 27.8, -3, 11, 1.5], [84.6, 27.4, -4.6, 7.6, 1.2], [-66, 15.2, -4, 9, 1.3], [-63.6, 15, 2, 6.4, 1.1]]);
  },
};
const swimAnabas = {
  box: [-68, -33, 80, 33],
  draw(ctx) { drawAnabas(ctx, tilt(0), false); },
};

// ---------- ドクターフィッシュ（ガラ・ルファ） ----------
// 資料の 数字（文だけ）: つつ形で ふかさは 長さの 1/5。口は あたまの したがわで、したくちびるは まるい きゅうばん。ひげ 2つい（みじかい）。
//   せびれは まんなかに 1つ（やわらかい すじ 8本ほど。まんなかの すじの つけねに くろい 点）、おびれは ふたまた（うえの 先が くろっぽい ことが 多い）。
//   ちゃいろ〜はいいろの まだら、おなかは うすい。えらぶたの うえの かどに くろっぽい 点。
// この 絵: 長さ 108・ふかさ 20.8（2まいめの よこ顔。1まいめの 3びきは 下の nibbler）。
// ゆびと さかなが そろって はじめて「ドクターフィッシュ」と 分かるので、1まいめは つつく ところ。あし・きず・きゅうきゅうの しるしは 描かない
const GARRA_T = {
  top: [[-54, 1.6], [-53.8, -1.6], [-51.6, -4.8], [-47, -7.4], [-40, -9.4], [-31, -10.6], [-20, -11.2], [-8, -10.9], [6, -9.4], [18, -7.4], [28, -5.8], [36, -5.2]],
  bot: [[-54, 1.6], [-52.8, 4.4], [-49, 6.4], [-42, 8], [-32, 9.2], [-18, 9.6], [-4, 9.2], [10, 7.8], [22, 6], [30, 5], [36, 4.8]],
};
function drawGarra(ctx, Q, seed = 1) { // 2まいめの 1ぴきだけの よこ顔（1まいめの 3びきは nibbler）
  const R = rig(GARRA_T, Q);
  const { P, V, pt, s } = R;
  const edge = '#3a2d1a';
  const ray = 'rgba(84,62,30,0.42)';
  const tone = ['rgba(240,226,184,0.94)', 'rgba(212,190,136,0.9)', 'rgba(160,132,84,0.9)'];
  const o = { ray, branch: true, shade: false, width: 0.5 };
  const lw = Math.max(s, 0.7);
  const r = seeded(5440 + seed);
  const tail = [[31, -5.3, 1], [36, -5.3], [41, -8.4], [47, -12.4], [53, -14.4, 1], [50.4, -8], [47, -0.4, 1], [50, 7.4], [52.4, 13.4, 1], [46.4, 11.6], [41, 8], [36, 5], [31, 4.8, 1]];
  rigFin(ctx, R, { ...o, pts: tail, base: [[35, -4.8], [36, 0], [35, 4.4]], tip: [[52.6, -14], [47, -0.4], [52, 13]], n: 15 }, tone, edge);
  within(ctx, P(tail), () => haze(ctx, ...pt(51, -12), 4 * s, 4 * s, '40,30,16', 0.55));
  const dorsal = [[-16, -10.2, 1], [-12.4, -16], [-8, -22], [-5, -25.4, 1], [-1.6, -21], [2.6, -16], [5.4, -12.4], [4.6, -8.4]];
  rigFin(ctx, R, { ...o, pts: dorsal, base: [[-15, -10.6], [3.6, -9.2]], tip: [[-5.6, -25], [-1.6, -21], [5, -12.6]], n: 9 }, tone, edge);
  within(ctx, P(dorsal), () => [[-9.4, -13, 0.7], [-6.4, -13.5, 1], [-3.5, -13, 0.9], [-0.8, -12.4, 0.6]].forEach(([x, y, q]) => oval(ctx, ...pt(x, y), q * s, q * 1.5 * s, 'rgba(40,28,14,0.5)', null, 0, 0.35 + Q.ang)));
  rigFin(ctx, R, { ...o, pts: [[13, 6.4, 1], [16.4, 11.6], [20.4, 15.4, 1], [22.6, 12], [23.6, 5]], base: [[13.8, 6.8], [22.6, 5.4]], tip: [[20, 15], [23, 11]], n: 7 }, tone, edge);
  rigFin(ctx, R, { ...o, pts: [[-10, 8, 1], [-6.4, 12.6], [-1.6, 16], [1.4, 15.4], [1.4, 12], [-0.6, 8]], base: [[-9, 8.6], [-1.6, 8.4]], tip: [[-1.8, 15.8], [1.4, 12.6]], n: 7 }, tone, edge);
  const gill = [[-33.6, -8.8], [-30.4, -3.4], [-30.4, 2.4], [-33.6, 8]];
  const skin = [[0, '#5d4c2c'], [0.12, '#76623a'], [0.32, '#99834f'], [0.54, '#bda873'], [0.72, '#dfd0a4'], [0.88, '#f3ebd0'], [1, '#e8dcba']];
  within(ctx, R.body, () => {
    paintSkin(ctx, R, skin, 20);
    // まだら（ふぞろいな くも形。大きさ・こさを かえる。せなかほど こい）
    for (let i = 0; i < 30; i++) {
      const x = -30 + r() * 57; // おの つけねの 手前まで（つけねに かかると、からだの はしで まっすぐ 切れた 線が 出る）
      const v = 0.04 + r() * r() * 0.66;
      const [a, b] = R.at(x, v);
      const w = (2 + r() * 3.4) * s;
      shape(ctx, ell(a, b, w, w * (0.42 + r() * 0.3), 9, Q.ang + (r() - 0.5) * 0.6).map(([p, q]) => [p + (r() - 0.5) * w * 0.5, q + (r() - 0.5) * w * 0.35]), `rgba(62,44,18,${0.17 + r() * 0.14})`);
    }
    scaleRows(ctx, R, { rows: 8, from: -32, to: 37, color: 'rgba(66,48,20,0.36)', light: 'rgba(255,248,216,0.36)', width: 0.36, tint: ['rgba(255,246,206,0.14)'], seed: 5441, fadeOut: 9, ok: (x, v) => v > 0.02 && v < 0.96 });
    soft(ctx, V([[-30, 0.24], [-10, 0.2], [12, 0.23], [34, 0.3]]), 2.4, '255,248,214', 0.36, 5);
    taper(ctx, V([[-30, 0.5], [-6, 0.55], [16, 0.55], [36, 0.5]]), 0.5, 'rgba(66,48,20,0.45)');
    // あたま: うろこの ない はだ。小さな 点が ちらばる
    within(ctx, P([...GARRA_T.top.filter(([x]) => x < -34), ...gill, ...GARRA_T.bot.filter(([x]) => x < -34 && x > -54).reverse()]), () => {
      paintSkin(ctx, R, skin, 16);
      haze(ctx, ...pt(-37, 1), 6 * s, 6.4 * s, '255,244,206', 0.4);
      haze(ctx, ...pt(-50.4, -1), 4 * s, 4 * s, '255,244,206', 0.36);
      const g = [];
      for (let i = 0; i < 40; i++) g.push([...R.at(-52 + r() * 19, 0.06 + r() * 0.6), 0.25 + r() * 0.35]);
      discs(ctx, g, 'rgba(62,44,18,0.4)');
      taper(ctx, P([[-38.6, -4.6], [-37, 0], [-38.6, 5]]), 0.5, 'rgba(62,44,18,0.4)');
    });
    soft(ctx, P(gill.map(([x, y]) => [x + 1.2, y])), 2 * s, '40,28,10', 0.4, 4);
    taper(ctx, P(gill), 0.8 * lw, 'rgba(50,36,14,0.85)');
    haze(ctx, ...pt(-29.6, -4.4), 2.6 * s, 2.4 * s, '26,34,44', 0.9); // えらぶたの うえの かどの 点
    rimShade(ctx, R, '30,20,4', 0.032, 7);
  });
  skinTail(ctx, R, tail, skin, 8, 11);
  haze(ctx, ...pt(34.4, -0.2), 7.4 * s, 4.4 * s, '40,32,22', 0.42); // おの つけねの ぼんやりした 点（おびれの はだを のばした あとに。先に 描くと まんなかで 切れる）
  rimLine(ctx, R, edge, 0.7 * lw, tail);
  // 口: あたまの したがわ。くちびる（きゅうばん）は 色も 線も あごの つづきに して、ほんの すこしだけ 出す（うすい 色で 大きく たらすと、したや こぶに 見える）
  // 上がわは はなさきの まるみが かぶさり、くちびるは その かげから 出る。うしろは のどの はだへ とけこませる（ぐるりと 線で かこむと 2つめの 口に 見える）
  // よこ顔: あごの りんかくは、口の きゅうばんの 下を 通って おなかの 線へ ひとつづき（とちゅうで 切れると、あたまの 下に はさんだ いたに 見える）
  const chin = [[-52.6, 4.6], [-51, 6.8], [-48.4, 8.3], [-45.4, 8.9], [-41.8, 9], [-37.6, 9.1], [-33, 9.3], [-28, 9.5]];
  shape(ctx, P([...chin.slice(0, 6), [-34, 8.6], [-30, 7.4], [-36, 6.6], [-42, 5.8], [-48, 4.6]]), lgrad(ctx, ...pt(-51, 6), ...pt(-30, 8), ['#d2bf92', '#e2d4ac', '#ebe0be', '#eee4c6', 'rgba(238,228,198,0)']));
  // きゅうばん: りんかくの 中に おさまる 小さな まるい クッション
  const pad = [[-50.2, 5.8], [-47.6, 5.9], [-45, 6.4], [-43.8, 7.3], [-45, 8.1], [-47, 8.1], [-49, 7.3]];
  soft(ctx, P([[-45.4, 8.5], [-43.2, 7.7], [-42.8, 6.5]]), 1.5, '70,46,20', 0.4, 4);
  shape(ctx, P(pad), lgrad(ctx, ...pt(-46, 5.6), ...pt(-46, 8.4), ['#b99c6c', '#d8c494', '#e9dcb6']), 'rgba(96,70,34,0.5)', 0.3); // 色は はだの まま（赤みを つけると、人の わらった 口に 見える）
  shape(ctx, snake(P(chin), [0.6, 0.72, 0.72, 0.72, 0.72, 0.72, 0.5], 30).outline, edge);
  // よこ顔では 口の すじを みじかく（あたまの 半分まで のばすと、わらった ナマズの 口に 見える）
  const slit = [[-51.8, 4.6], [-49.4, 5.6], [-46.8, 6.3], [-44.2, 6.4]];
  soft(ctx, P(slit.map(([x, y], i) => [x + 0.2, y - [0.6, 0.6, 0.6, 0.4][i]])), 1.7 * s, '60,38,14', 0.5, 4); // はなさきの かげ
  taper(ctx, P(slit), 0.85 * lw, 'rgba(50,30,14,0.85)');
  // ひげ 2つい（はなさきの かどと、口の かど）。やわらかく 下うしろへ たれる 細い ひげ。ねもとは はだと 同じ 色で とけこませる
  // （ふとく、前へ まがり、ねもとに 線が あると、つめや 虫の あごに 見える）
  const barbel = (q, w) => {
    const [a, b] = [pt(...q[0]), pt(...q[2])];
    const melt = (rgb, k) => lgrad(ctx, a[0], a[1], b[0], b[1], [`rgba(${rgb},0)`, `rgba(${rgb},${k})`, `rgba(${rgb},${k})`, `rgba(${rgb},${k})`]);
    shape(ctx, snake(P(q), [w + 0.42, w + 0.4, w * 0.7 + 0.36, 0.3], 16).outline, melt('74,52,24', 0.8));
    shape(ctx, snake(P(q), [w, w, w * 0.7, 0.1], 16).outline, melt('201,172,118', 1));
  };
  // ほんものの ように みじかく（目の はばと 同じ くらい）。長く のばすと ドジョウや ナマズに 見える
  barbel([[-51.8, 2.8], [-53.2, 4.2], [-54.2, 5.8], [-54.6, 7.6]], 0.62);
  barbel([[-44.4, 6.4], [-43.2, 8.1], [-41.8, 9.8], [-40, 11.1]], 0.62);
  oval(ctx, ...pt(-50.2, -2.4), 0.7, 0.45, 'rgba(40,28,10,0.8)');
  haze(ctx, ...pt(-44, -4), 3.8 * s, 3.4 * s, '40,28,10', 0.35);
  eye(ctx, ...pt(-44, -4.2), 2.5 * s, { iris: '#a8874a', pupilR: 0.6, ring: 'rgba(30,20,6,0.85)' });
  // むなびれ（ひくい ところから 横へ ひろげる）
  fanFin(ctx, R, [[-32, 5.2], [-31, 9]], [[-19.6, 7.4], [-14.6, 10.4], [-13, 13.2], [-15.6, 15.4], [-20.4, 15.8], [-25, 14.6]], [[214, 190, 134], [218, 194, 138], [172, 144, 94]], edge, 'rgba(84,62,30,0.45)', 10, 0);
}

// ---------- ドクターフィッシュ 1まいめ: ゆびを つつく ところ ----------
// 主役は さかな（手が 大きくて 明るいと 手の 絵に 見える）。いちばん 大きい 1ぴきは 絵の はばの はんぶん いじょう（手くびから ゆび先までと ほぼ 同じ 長さ）に して、手は 左上で 手くびから 先だけ。
// 資料の 数字: からだの 長さ（おの つけねまで）は ふかさの 4.6ばい・よこに ならぶ うろこは 33まい くらい・せびれの すじ 8本・ひげ 2つい・
//   えらぶたの うえの かどと おの つけねに くらい 点。目は あたまの うしろ半分の 高い ところ。はなさきは まるくて、口は その 下に かくれる。
// くちびる（きゅうばん）は べつの 部品で はりつけず、りんかくの 線の 中に 入れる（はりつけると したや こぶに 見える）
const NIB_T = {
  top: [[-50, 0.4], [-49.7, -2], [-48.2, -4.6], [-44.8, -7], [-39.2, -8.9], [-31, -10.4], [-21, -11.4], [-10, -11.6], [3, -10.6], [17, -8.6], [30, -6.7], [41, -5.7], [50, -5.6]],
  bot: [[-50, 0.4], [-49.7, 2.4], [-48.6, 4.1], [-46.9, 5.1], [-46.1, 6.4], [-45, 8.1], [-43.2, 9.2], [-41, 9.4], [-38.6, 8.9], [-35.4, 8.8], [-28, 9.4], [-16, 10], [-4, 9.9], [8, 9], [20, 7.2], [32, 5.7], [42, 5.1], [50, 5.3]],
};
const NIB_MOUTH = [-44.4, 8.6]; // くちびるの まえの ふち（ゆびに ふれる ところ）
const NIB_TAIL = [[45, -5.6, 1], [50, -5.6], [55, -8.1], [61, -11.9], [65.8, -14.3], [67.7, -13], [66.4, -7.2], [63.4, -0.8], [65.6, 6.6], [66.8, 11.8], [65, 13.2], [60.4, 11.3], [55, 8], [50, 5.3], [45, 5.3, 1]];
const NIB_GILL = [[-28.8, -7], [-26.6, -3.8], [-25.8, 0.6], [-27, 5.2], [-30.4, 8.2]];
// ひれ 1まいぶん: front = 前の ふち（つけね → 先）、tips = 先の ふち（前 → うしろ）、rear = うしろの ふち（つけね → 先）、root = つけね（前 → うしろ）
const NIB_FINS = {
  dorsal: { root: [[-11.4, -9.6], [8.6, -7.8]], front: [[-11.6, -11], [-8.6, -15.4], [-4.8, -20.8]], tips: [[-1.4, -25], [1.4, -22], [4.8, -17.6], [9.4, -13.2]], rear: [[8.6, -8], [9.6, -10.6]], n: 9 },
  anal: { root: [[23, 5.2], [32.6, 4.2]], front: [[22.8, 6.2], [26, 11]], tips: [[29.8, 14.8], [32.2, 12.2], [33.6, 8.8]], rear: [[32.6, 4.4], [33.4, 6.6]], n: 7 },
  pelvic: { root: [[-1.4, 8.4], [6.8, 7.6]], front: [[-1.4, 9.2], [2, 13.2]], tips: [[6, 16.6], [8.4, 16], [9.4, 13]], rear: [[6.8, 7.8], [8.6, 10.2]], n: 8 },
  farPelvic: { root: [[2.6, 8], [10.4, 7.2]], front: [[2.4, 8.6], [6.6, 12.4]], tips: [[10.6, 14.8], [12.4, 13.6], [12.6, 11.2]], rear: [[10.4, 7.4], [11.8, 9.4]], n: 6 },
  tail: { root: [[49, -5], [49.4, 0], [49, 4.8]], front: [[47.5, -5.2], [50, -5.6], [55, -8.1], [61, -11.9]], tips: [[65.8, -14.3], [67.4, -13], [66.8, -8.8], [65, -4.2], [63.5, -0.8], [64.8, 4], [66.2, 8.6], [66.6, 11.8], [65, 13.2]], rear: [[47.5, 5], [50, 5.3], [55, 8], [60.4, 11.3]], n: 17 },
  pec: { root: [[-28.2, 5.2], [-28.8, 7.8]], front: [[-27.8, 5], [-21, 5.8]], tips: [[-13.8, 8.6], [-10, 11.8], [-9.2, 14.2], [-11.4, 15.6], [-15.4, 15.6], [-19.4, 14.6]], rear: [[-28.6, 8], [-24.6, 12]], n: 10 },
};
// せなかの まだらは うろこ 1まいごとの こさで つける（上から しみを のせると、うろこの 下に もぐって 見えない）。なみを 重ねた 数で きめうちに する
const cloud = (x, v, k) => Math.sin(x * 0.31 + k) * 0.5 + Math.sin(x * 0.17 + v * 7.3 + k * 2.1) * 0.6 + Math.sin(x * 0.67 - v * 11 + k * 0.7) * 0.36 + Math.sin(x * 2.9 + v * 23 + k) * 0.22;
const nibGillX = (v) => lineY([[-0.1, -32], [0.1, -30.6], [0.26, -27], [0.52, -24.9], [0.76, -26.2], [0.95, -29.6]], v); // えらぶたの ふち（v の 高さで）。うろこは ここから うしろだけ
function garraScales(ctx, R, rows, k, small) {
  // 1まいずつ arc で かくと 700まいで 重い ので、ふちは 角の ある 三日月の 形で まとめて ぬる（線で 引くと 2ばい おそい。この 大きさでは まるみは 見わけられない）
  const S = [];
  let x = -31;
  let n = 0;
  while (x < 50.6) {
    const h = (R.botY(x) - R.topY(x)) / rows;
    for (let r = 0; r <= rows; r++) {
      const v = (r + (n % 2 ? 0.5 : 0)) / rows;
      if (v < 0.03 || v > 0.97 || x < nibGillX(v) || x > 50.8 - Math.abs(v - 0.5) * 7) continue; // おの つけねは くさび形に おわらせる（そろえて 切ると たての さかいが 出る）
      const p = R.at(x, v);
      const q = R.at(x + 1, v);
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      S.push({ p, a: ((q[0] - p[0]) / l) * h * R.s, b: ((q[1] - p[1]) / l) * h * R.s, v, c: cloud(x, v, k) - v * v * 2.4, new: v < 0.3 && x < nibGillX(v) + 5 });
    }
    x += h * 0.52;
    n++;
  }
  // うろこの 上の 場所: f = うしろへ・g = 下へ（どちらも うろこの 高さを 1 と する）
  const dot = (o, f, g) => [o.p[0] + o.a * f - o.b * g, o.p[1] + o.b * f + o.a * g];
  const path = (list, pts) => {
    ctx.beginPath();
    for (const o of list) pts.forEach(([f, g], i) => (i ? ctx.lineTo(...dot(o, f, g)) : ctx.moveTo(...dot(o, f, g))));
  };
  for (const [lo, col] of [[-0.45, 'rgba(66,49,22,0.18)'], [0.12, 'rgba(50,35,14,0.26)'], [0.62, 'rgba(40,27,10,0.3)']]) {
    path(S.filter((o) => o.c > lo), [[-0.45, 0], [0.1, -0.54], [0.56, 0], [0.1, 0.54]]);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (!small) {
    // 1まいずつの てり（左上がわ）。わきの まんなかほど つよい
    path(S.filter((o) => o.v > 0.08 && o.v < 0.72 && o.c < 0.62), [[-0.1, -0.16], [0.14, -0.42], [0.38, -0.12], [0.14, 0.12]]);
    ctx.fillStyle = 'rgba(255,248,214,0.26)';
    ctx.fill();
  }
  // うろこの うしろの ふち（せなかほど こく、おなかは ほとんど 見えない。うなじの はじめの 数まいは うすく して、あたまの はだへ つなぐ）
  const rim = small ? [[0.22, -0.52], [0.6, 0], [0.22, 0.52], [0.44, 0]] : [[0.18, -0.53], [0.48, -0.36], [0.6, 0], [0.48, 0.36], [0.18, 0.53], [0.38, 0.26], [0.46, 0], [0.38, -0.26]];
  for (const [f, a] of [[(o) => o.v < 0.5 && !o.new, 0.56], [(o) => o.new || (o.v >= 0.5 && o.v < 0.72), 0.34], [(o) => o.v >= 0.72, 0.17]]) {
    path(S.filter(f), rim);
    ctx.fillStyle = `rgba(58,46,22,${a})`;
    ctx.fill();
  }
}
// はだの 色の だんだん。paintSkin は 1だんごとに おなかまで ぬり重ねるので、3びき ぶんだと おそい。ここでは 帯を すこしずつ 重ねるだけに する
function nibSkin(ctx, R, stops, n) {
  const color = ramp(stops);
  const rows = Array.from({ length: n + 1 }, (_, k) => Array.from({ length: 19 }, (_, i) => {
    const x = lerp(R.x0 - 1.5, R.x1 + 1.5, i / 18);
    return R.pt(x, lerp(R.topY(x) - 1.4, R.botY(x) + 1.4, k / n));
  }));
  for (let k = 0; k < n; k++) {
    ctx.beginPath();
    [...rows[k], ...rows[Math.min(n, k + 2)].slice().reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = color((k + 0.5) / n);
    ctx.fill();
  }
}
// ひれ: つけねは からだの 色で こく、先へ いくほど すきとおる うすい まく。すじは 先で 2だんに 枝わかれし、ふちは すじの あいだで すこし へこむ
// （ぜんぶ 同じ こさで ぬって 太い 線で かこむと、紙の うちわを はりつけた ように 見える）。すじは 1まいぶんを 1つの パスで 引く（1本ずつ だと 時間が 2ばい かかる）
function nibFin(ctx, R, F, warp, tone, edge, w, fine) {
  const W = (l) => R.P(warp ? l.map(warp) : l);
  const n = F.n;
  const [a, b] = [resample(W(F.root), n), resample(W(F.tips), n)];
  const [front, rear] = [W(F.front), W(F.rear)];
  const rim = b.flatMap((p, i) => (i ? [mix(mix(b[i - 1], p, 0.5), mix(a[i - 1], a[i], 0.5), 0.012 + 0.012 * ((i * 7) % 3)), p] : [p]));
  const line = [...front, ...rim, ...rear.slice().reverse()];
  const m = n >> 1;
  shape(ctx, line.map(([x, y], i) => (i && i < line.length - 1 ? [x, y] : [x, y, 1])), lgrad(ctx, ...mix(a[0], a[n - 1], 0.5), ...b[m], tone));
  const rays = [];
  const thin = [];
  for (let i = 0; i < n; i++) {
    const k = mix(a[i], b[i], 0.46);
    rays.push([a[i], k]);
    const t = mix(k, b[i], 0.93); // 先の ふちから はみださない
    const near = (d) => b[Math.max(0, Math.min(n - 1, i + d))];
    for (const d of [-1, 1]) {
      const e = mix(t, near(d), 0.24);
      if (!fine) thin.push([k, e]);
      else for (const g of [-1, 1]) thin.push([k, mix(k, e, 0.5), mix(e, near(g), 0.1)]);
    }
  }
  const s = Math.max(R.s, 0.7);
  lines(ctx, rays, 'rgba(96,74,36,0.4)', 0.36 * s);
  lines(ctx, thin, 'rgba(96,74,36,0.3)', 0.24 * s);
  // ふち: 前は しっかり、先と うしろは ほとんど 消える ほど 細く
  shape(ctx, snake(line, [0.2, 1.1 * w, 0.95 * w, 0.6 * w, 0.55 * w, 0.55 * w, 0.6 * w, 0.2], 44).outline, edge);
}
// りんかくの 線: 光の あたる せなかと 白い おなかは きえそうに 細く、あごの 下・えらの うしろ・おの つけねだけ こく（同じ 太さで かこむと ぬり絵に 見える）
function nibRim(ctx, R, tail, w, small) {
  for (const [line, t, ws, color] of [
    [R.T.top, tail, [0.75, 0.8, 0.55, 0.5, 0.5, 0.55, 0.7, 0.85, 0.3], small ? '#5b4d2e' : '#463a20'],
    [R.T.bot, tail.slice().reverse(), [0.75, 1, 1, 0.75, 0.5, 0.5, 0.55, 0.7, 0.85, 0.3], small ? '#75653f' : '#66562f'],
  ]) {
    const out = [...glide(t[0], t[1], t[2], t[3]), ...glide(t[1], t[2], t[3], t[4])].filter(([x]) => x > R.x1 + 0.6 && x < R.x1 + 9);
    shape(ctx, snake(R.P([...line, ...out]), ws.map((k) => k * w), small ? 46 : 70).outline, color);
  }
}
// K = 1ぴきずつの ちがい { k まだらの 並び, spots しみの 場所, dorsal せびれを ねかせる ぐあい, tail おびれの ひらき, far おくに いるので うすい }。
// 大きさだけ かえて 同じ さかなを ならべると、はんこを おした ように 見える
function nibbler(ctx, Q, K, small = false) {
  const R = rig(NIB_T, Q);
  const { P, V, pt, s } = R;
  const lw = Math.max(s * 0.8, 0.62);
  const edge = K.far ? '#9c8a60' : small ? '#87744a' : '#75622f';
  const [c0, c1, c2] = K.far ? ['196,178,130', '224,210,166', '238,228,196'] : ['178,156,104', '216,198,146', '236,224,184'];
  const tone = [`rgba(${c0},1)`, `rgba(${c1},0.94)`, `rgba(${c1},0.86)`, `rgba(${c2},0.7)`];
  const dark = ['rgba(160,138,90,1)', 'rgba(188,168,118,0.95)', 'rgba(196,178,130,0.9)', 'rgba(206,190,146,0.8)']; // むこうがわの ひれ
  const fold = K.dorsal ? ([x, y]) => [x + (-10 - y > 0 ? (-10 - y) * K.dorsal * 0.8 : 0), y < -10 ? -10 + (y + 10) * (1 - K.dorsal) : y] : null;
  const spread = K.tail ? ([x, y, c]) => [x, x > 50 ? y * (1 - K.tail * Math.min(1, (x - 50) / 8)) : y, c] : null;
  const tail = spread ? NIB_TAIL.map(spread) : NIB_TAIL;
  const F = NIB_FINS;
  const fw = 0.62 * lw;
  // むこうがわの はらびれ（すこしだけ のぞく。左右で 2まい あるので、1まいだけだと 板に 見える）
  nibFin(ctx, R, F.farPelvic, null, dark, edge, fw, false);
  nibFin(ctx, R, F.tail, spread, tone, edge, fw, !small);
  nibFin(ctx, R, F.dorsal, fold, tone, edge, fw, !small);
  const at = (x, y) => pt(...(fold ? fold([x, y]) : [x, y]));
  [[-6.4, -13.2], [-3.9, -13.3], [-1.4, -13], [1.1, -12.5], [3.6, -11.8]].forEach(([x, y], i) => haze(ctx, ...at(x, y), (1.15 - i * 0.13) * s, 1.5 * s, '34,26,12', 0.62 - i * 0.07)); // せびれの すじの つけねの くらい 点
  if (!small) [[62.4, -9.6, 4.6, 2.2, 0.3], [61.6, 8.2, 4.4, 2.2, 0.26]].forEach(([x, y, a, b, q]) => haze(ctx, ...pt(x, y), a * s, b * s, '70,54,26', q)); // おびれの うすい くもり
  nibFin(ctx, R, F.anal, null, tone, edge, fw, !small);
  nibFin(ctx, R, F.pelvic, null, tone, edge, fw, !small);
  const skin = K.far
    ? [[0, '#6a5e42'], [0.1, '#7f7150'], [0.24, '#9b8c64'], [0.4, '#b9a97c'], [0.54, '#d2c498'], [0.68, '#e9dfc0'], [0.84, '#f6f1e2'], [1, '#e2d8bc']]
    : [[0, '#4c4026'], [0.1, '#635331'], [0.24, '#847247'], [0.4, '#a99564'], [0.54, '#c9b786'], [0.68, '#e6dab4'], [0.84, '#f6efdb'], [0.95, '#ece3cb'], [1, '#d2c4a0']];
  within(ctx, R.body, () => {
    nibSkin(ctx, R, skin, small ? 10 : 22);
    // ふぞろいな ちゃいろの くも形（うろこの 下。となりと 大きさも 高さも そろえない）
    for (const [x, v, w, h, a] of K.spots) haze(ctx, ...R.at(x, v), w * s, h * s, '72,49,19', a);
  });
  garraScales(ctx, R, small ? 6 : 8, K.k, small); // りんかくの 中に おさまる ならべかたなので、きりぬきの 外で（きりぬきの 中だと 2ばい おそい）
  within(ctx, R.body, () => {
    // 左上からの 光: せなかの まるみに そう やわらかい てりと、ぬれた はだの とぎれとぎれの つよい 光
    soft(ctx, V([[-46, 0.24], [-30, 0.2], [-10, 0.19], [10, 0.21], [32, 0.27], [46, 0.32]]), 4.2 * s, '255,248,214', 0.24, small ? 3 : 5);
    if (!small) for (const [x0, x1, v, w, a] of [[-22, -9, 0.17, 1.7, 0.26], [-6, 1, 0.175, 1.2, 0.2], [5, 19, 0.2, 1.5, 0.24], [23, 29, 0.24, 1, 0.18]]) soft(ctx, V([[x0, v + 0.01], [(x0 + x1) / 2, v], [x1, v + 0.02]]), w * s, '255,253,240', a, 3);
    // わきばらの あおみの ある にじ色と、おなかの 下からの つめたい 水の てりかえし
    soft(ctx, V([[-24, 0.62], [0, 0.63], [24, 0.6], [42, 0.55]]), 4 * s, '176,196,186', 0.2, small ? 2 : 3);
    soft(ctx, V([[-34, 0.93], [-10, 0.92], [16, 0.92], [40, 0.9]]), 2.4 * s, '186,206,212', 0.34, small ? 2 : 3);
    if (!small) taper(ctx, V([[-25, 0.4], [-14, 0.48], [4, 0.52], [26, 0.51], [48, 0.5]]), 0.5, 'rgba(66,52,24,0.5)'); // 側線
    // あたま: せなかの こい オリーブ色を うなじから はなさきまで つづける（あたまだけ あかるいと、お面を かぶせた ように 見える）
    soft(ctx, P([[-49, -1.4], [-46, -5.4], [-39, -7.6], [-30, -8.8], [-20, -9.8]]), 5.4 * s, '58,46,20', 0.36, small ? 2 : 5);
    haze(ctx, ...pt(-33.6, -3.4), 7 * s, 4.6 * s, '84,66,32', 0.5);
    haze(ctx, ...pt(-44.6, 0.6), 4.6 * s, 3.4 * s, '96,76,40', 0.3);
    haze(ctx, ...pt(-31.6, 4.4), 4.6 * s, 3.6 * s, '224,176,140', 0.26); // えらの 血の 色が すける
    if (!small) {
      for (const [x, y, a, b, q] of [[-41.4, -6.4, 2.6, 1.5, 0.4], [-35.8, -7.4, 2.4, 1.4, 0.45], [-31.4, 0.2, 2.8, 1.8, 0.3], [-46.6, -2.4, 1.7, 1.4, 0.3], [-29.8, -6.4, 2, 1.6, 0.4]]) haze(ctx, ...pt(x, y), a * s, b * s, '48,36,14', q);
      const r = seeded(5461);
      const g = [];
      for (let i = 0; i < 70; i++) {
        const v = r() * 0.55;
        g.push([...R.at(-48.6 + r() * 20, 0.05 + v), (0.14 + r() * 0.22) * (1.1 - v)]);
      }
      discs(ctx, g, 'rgba(50,38,16,0.36)');
      soft(ctx, P([[-45.6, -4.8], [-41.4, -6.5], [-37, -7.6]]), 1.1 * s, '255,250,226', 0.22, 5); // ぬれた ひたいの 光
      soft(ctx, P([[-35, -1.6], [-33.8, 2], [-35.2, 5.6]]), 1.2, '70,52,24', 0.26, 4); // ほおの 骨の くぼみ
      soft(ctx, P([[-41.4, -0.2], [-38.8, 0.9], [-36, 0.2]]), 1, '70,52,24', 0.24, 4); // 目の 下
    }
    // えらぶたの ふち: うしろの ふちにだけ やわらかい かげ。上は うなじへ、下は のどへ きえる
    soft(ctx, P(NIB_GILL.map(([x, y]) => [x + 0.8, y])), 2.2 * s, '44,32,12', 0.46, small ? 2 : 4);
    taper(ctx, P(NIB_GILL), 0.5 * lw, 'rgba(56,42,18,0.72)');
    haze(ctx, ...pt(-25, -4.4), 3 * s, 2.7 * s, '20,32,46', 0.95); // えらぶたの うえの かどの 青ぐろい 点
    haze(ctx, ...pt(-24.8, -4.2), 1.9 * s, 1.8 * s, '18,28,40', 0.7);
    // 口: まるい はなさきが ひさしの ように かぶさり、その かげから あつい くちびると まるい きゅうばんが 出る
    haze(ctx, ...pt(-42.4, 8.6), 4 * s, 2.2 * s, '214,168,138', 0.8); // きゅうばん（うすい はだ色。赤く すると 人の くちびるに 見える）
    soft(ctx, P([[-47.4, 4.2], [-44.6, 5.2], [-41.6, 5.6], [-38.6, 6.4]]), 1.7 * s, '58,38,16', 0.5, small ? 3 : 5);
    (small ? [1, 0.5] : [1, 0.66, 0.34]).forEach((w) => stroke(ctx, R.cut(1 + w * 3), `rgba(40,28,8,${small ? 0.08 : 0.055})`, 6 * w * s)); // ふちの まるみの かげ
  });
  skinTail(ctx, R, tail, skin, 3, 2); // つけねの さかいは みじかい だんだんを 先に しいて けす
  skinTail(ctx, R, tail, skin, 9, small ? 3 : 6);
  haze(ctx, ...pt(47.4, -0.4), 6.6 * s, 4.4 * s, '52,38,18', K.far ? 0.42 : 0.6); // おの つけねの くらい 点（からだと おびれの さかいを またいで 置き、つぎめを かくす）
  nibRim(ctx, R, tail, 0.95 * lw, small);
  if (small) taper(ctx, P([[-46.6, 5.7], [-44.2, 6.7], [-41.4, 7], [-39.2, 7.8]]), 0.75 * lw, 'rgba(62,40,20,0.85)', 0.3, 0.05);
  else {
    // 上くちびる → 下むきの みかづきの 切れこみ → きゅうばんの てり（くちびるに たての すじを 入れると 歯に 見える）
    shape(ctx, snake(P([[-46.6, 5.9], [-44.8, 6.8], [-42.4, 7], [-39.6, 7.4]]), [0.5, 1.2, 1.2, 0.2], 20).outline, '#c4a279');
    taper(ctx, P([[-46.9, 5.2], [-44.8, 5.9], [-42.2, 6.1], [-39.4, 6.5], [-38.2, 7.3]]), 0.45 * lw, 'rgba(66,42,20,0.7)', 0.3, 0.05);
    taper(ctx, P([[-45.8, 7], [-44.2, 7.5], [-42, 7.7], [-39.6, 8]]), 0.55 * lw, 'rgba(66,38,20,0.8)', 0.1, 0.05);
    soft(ctx, P([[-44, 8.9], [-42.2, 9], [-40.4, 8.8]]), 0.7, '255,238,222', 0.7, 3);
  }
  // ひげ 2つい（目の はばより みじかい。長いと ドジョウや ナマズに 見える）。ねもとは はだの 色で とけこませる（線で とめると つめに 見える）
  const barbel = (q, w) => {
    const [a, b] = [pt(...q[0]), pt(...q[2])];
    const melt = (rgb) => lgrad(ctx, ...a, ...b, [`rgba(${rgb},0)`, `rgba(${rgb},0.9)`, `rgba(${rgb},0.95)`]);
    shape(ctx, snake(P(q), [w + 0.5, w + 0.42, w * 0.7 + 0.34, 0.3], 14).outline, melt('78,58,28'));
    shape(ctx, snake(P(q), [w, w, w * 0.7, 0.1], 14).outline, melt('208,182,128'));
  };
  barbel([[-48, 2.6], [-49.2, 3.8], [-49.5, 5.2], [-49, 6.4]], 0.52 * lw);
  barbel([[-39.8, 6.8], [-38.4, 8.2], [-37.1, 9.7], [-35.4, 10.7]], 0.56 * lw);
  if (!small) {
    oval(ctx, ...pt(-44.8, -2.6), 0.85, 0.5, 'rgba(38,28,12,0.85)', null, 0, Q.ang);
    taper(ctx, P([[-45.7, -3.2], [-44.8, -3.6], [-43.8, -3.2]]), 0.3, 'rgba(255,248,220,0.6)');
  }
  // 目: まわりの くぼみ → にぶい きんいろの 虹彩 → すこし たてながの ひとみ → 上の ほねの かげ
  const [ex, ey] = pt(-38, -3.6);
  const er = 2.15 * s;
  haze(ctx, ex, ey, 4 * s, 3.6 * s, '44,33,13', 0.55);
  disc(ctx, ex, ey, er, '#94794a', 'rgba(34,25,9,0.85)', 0.42);
  oval(ctx, ex, ey + 0.05 * er, er * 0.6, er * 0.66, '#c2a666', null, 0, Q.ang);
  oval(ctx, ex, ey + 0.05 * er, er * 0.52, er * 0.58, '#0b0a08', null, 0, Q.ang);
  taper(ctx, P([[-40, -4.4], [-38.8, -5.4], [-37.2, -5.4], [-36, -4.4]]), 0.9 * s, 'rgba(38,28,11,0.55)');
  disc(ctx, ex - er * 0.24, ey - er * 0.26, er * 0.15, 'rgba(255,255,255,0.9)');
  // むなびれ: からだに おちる かげ → まく → はだの 色の つけね（にくの ついた ねもとから はえる）
  within(ctx, R.body, () => haze(ctx, ...pt(-19, 9), 9 * s, 3 * s, '52,38,14', 0.5));
  nibFin(ctx, R, F.pec, null, tone, edge, fw, !small);
  haze(ctx, ...pt(-27.6, 6.4), 4.4 * s, 3 * s, K.far ? '206,190,144' : '186,164,112', 1);
  soft(ctx, P([[-28.6, 4.6], [-25.6, 4.9], [-22.6, 5.8]]), 0.8 * s, '60,44,18', 0.4, 2);
}
// くちびるの まえの ふちが 点 (x, y) に くる ように 置く。ang = あたまの かたむき、turn(u) = あたま（u=0）から お（u=1）までの せぼねの むき（＋で おが さがる）。
// まっすぐな さかなが ゆびの 先に ならぶと、つりばりに かけた ように 見えるので、からだを しならせて およいで いる ことを 見せる
function nibbleAt(x, y, ang, s, turn) {
  const line = [[-24, 0]];
  const N = 24;
  for (let i = 0; i < N; i++) {
    const t = turn((i + 0.5) / N);
    const [a, b] = line[i];
    line.push([a + (Math.cos(t) * 92) / N, b + (Math.sin(t) * 92) / N]);
  }
  const back = bent(line, -24, 68, 60);
  const q = tilt(ang, s);
  const w = (u, v) => q(...(u < -24 ? [u, v] : back(u, v)));
  const [a, b] = w(...NIB_MOUTH);
  return Object.assign((u, v) => {
    const [c, d] = w(u, v);
    return [c + x - a, d + y - b];
  }, { s, ang });
}

// 手: ゆび先を 右下の 水へ 入れた 右手を、こう（つめの ある がわ）から 見た ところ。4本の ゆびと おやゆびを ぜんぶ 見せる
// （ゆびを 3本だけ 描くと、3本ゆびの 手に 見える）。点は まっすぐな 手の 座標（x = 手くび → ゆび先、y の マイナス = おやゆびがわ）で 書き、NIB_HAND で ななめに 置く。
// 手くびから なかゆびの 先まで 114。いちばん 大きい さかなは 口から おびれの 先まで 110 くらい（ほんものは 10センチ くらい なので、手より 長いと おかしい）
const NIB_HAND = tilt(0.86, 1, -80, -46);
// 1本ずつ [x, y, おやゆびがわの はんぶんの 太さ, こゆびがわの 太さ]。4つめが まんなかの ふし、6つめが 先の ふし。ふしは すこし ふとく、ふしと ふしの あいだは ほそい。
// 長さは なかゆび > くすりゆび > ひとさしゆび > こゆび。先を すこしずつ ひらいて、あいだに さかなの 顔が 入れる ように する
const NIB_FINGERS = [
  [[49, -17.6, 6.8, 6.2], [61, -20.8, 5.8, 5.6], [71, -23.6, 5.1, 5], [79, -25.8, 5.3, 5.2], [86.4, -27.4, 4.6, 4.6], [93.4, -28.6, 4.6, 4.5], [98.4, -29.2, 4.3, 4.2], [102, -29.4, 3.9, 3.8]],
  [[51, -5.6, 6.2, 6.2], [64, -6.2, 5.6, 5.6], [76, -6.4, 5.1, 5.1], [85.4, -6, 5.3, 5.3], [94, -5, 4.7, 4.7], [101.6, -3.6, 4.6, 4.6], [106.8, -2.4, 4.3, 4.3], [110.4, -1.2, 3.9, 3.9]],
  [[50, 6.2, 6, 6], [62, 7.8, 5.4, 5.4], [72.4, 9.4, 4.9, 4.9], [81, 11, 5.1, 5.1], [89, 12.6, 4.5, 4.5], [96, 14.2, 4.4, 4.4], [101, 15.4, 4.1, 4.1], [104.4, 16.2, 3.7, 3.7]],
  [[46, 17, 5.6, 5.8], [55.4, 20.6, 4.8, 5], [63.4, 23.6, 4.3, 4.4], [70, 26, 4.5, 4.5], [75.4, 28.2, 3.9, 4], [80, 30.2, 3.9, 3.9], [83.6, 31.8, 3.6, 3.6], [86, 32.8, 3.2, 3.2]],
];
const NIB_THUMB = [[12, -11, 9.4, 9], [27, -21.6, 8.4, 7.8], [37.6, -28.8, 7.2, 6.8], [44, -33, 6.8, 6.4], [50, -37.6, 5.8, 5.7], [55.4, -41.2, 5.9, 5.6], [60.2, -43.8, 5.4, 5.2], [64, -45.4, 4.6, 4.6]];
// ゆび 1本の 芯を なめらかに たどり、さきは だ円に とじる。at(i, u) = u が -1 で おやゆびがわの ふち、+1 で こゆびがわの ふち
function loft(list, cut = 5) {
  const C = [];
  for (let i = 0; i < list.length - 1; i++) {
    const [z, a, b, c] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(list.length - 1, i + 2)]];
    for (let j = 0; j < cut; j++) {
      const t = j / cut;
      C.push([0, 1, 2, 3].map((k) => 0.5 * (2 * a[k] + (b[k] - z[k]) * t + (2 * z[k] - 5 * a[k] + 4 * b[k] - c[k]) * t * t + (3 * a[k] - z[k] - 3 * b[k] + c[k]) * t * t * t)));
    }
  }
  const e = list[list.length - 1];
  const f = C[C.length - 1];
  const l = Math.hypot(e[0] - f[0], e[1] - f[1]);
  const reach = ((e[2] + e[3]) / 2) * 1.06; // ゆび先は ほんの すこし とがった まるみ
  for (const g of [0, 0.3, 0.6, 0.85, 1.1, 1.32, 1.5]) C.push([e[0] + ((e[0] - f[0]) / l) * reach * Math.sin(g), e[1] + ((e[1] - f[1]) / l) * reach * Math.sin(g), e[2] * Math.cos(g), e[3] * Math.cos(g)]);
  const N = C.map((p, i) => {
    const [a, b] = [C[Math.max(0, i - 1)], C[Math.min(C.length - 1, i + 1)]];
    const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / m, (b[0] - a[0]) / m];
  });
  const at = (i, u) => {
    const r = u < 0 ? C[i][2] : C[i][3];
    return [C[i][0] + N[i][0] * u * r, C[i][1] + N[i][1] * u * r];
  };
  return { n: C.length, cut, at, row: (u, a = 0, b = C.length - 1) => Array.from({ length: b - a + 1 }, (_, i) => at(a + i, u)) };
}
let nibHand = null; // りんかくは いちどだけ 計算する
function nibHandLines() {
  const put = (l) => loft(l.map(([x, y, a, b]) => [...NIB_HAND(x, y), a, b]));
  const [I, M, R, S] = NIB_FINGERS.map(put);
  const T = put(NIB_THUMB);
  const H = (l) => l.map(([x, y]) => NIB_HAND(x, y));
  // ゆびの また（この 番号の 点より 先で 分かれる）。こゆびの または ほかより 手くびに ちかい
  const fork = (A, a, B, b) => mix(A.at(a, 1), B.at(b, -1), 0.5);
  const webs = [fork(I, 6, M, 5), fork(M, 5, R, 6), fork(R, 4, S, 6)];
  const out = [
    ...H([[3, -15.4], [8, -17.4]]), ...T.row(-1, 3), ...T.row(1, 15, T.n - 2).reverse(), ...H([[44.6, -25.6]]), // おやゆびと ひとさしゆびの あいだの やわらかい みずかきの まるみ
    ...I.row(-1, 2), ...I.row(1, 8, I.n - 2).reverse(), webs[0],
    ...M.row(-1, 7), ...M.row(1, 7, M.n - 2).reverse(), webs[1],
    ...R.row(-1, 8), ...R.row(1, 6, R.n - 2).reverse(), webs[2],
    ...S.row(-1, 8), ...S.row(1, 0, S.n - 2).reverse(),
    ...H([[36, 22], [22, 20.4], [10, 17.2], [3, 15.6]]),
  ];
  return { L: [I, M, R, S, T], webs, out };
}
function nibbledHand(ctx) {
  const { L, webs, out } = (nibHand ??= nibHandLines());
  const H = (l) => l.map(([x, y]) => NIB_HAND(x, y));
  // 手の こう: おやゆびがわが あかるく、こゆびがわの ふちへ まるく かげる
  shape(ctx, out, lgrad(ctx, ...NIB_HAND(26, -27), ...NIB_HAND(20, 23), ['#efd0b7', '#f4dcc7', '#f1d5bd', '#e9c7aa', '#d8aa8b']));
  // ゆびの つつの まるみ（光は 左上から。こゆびがわが かげ、いちばん 下の ふちに 水からの てりかえし）。つけねから 手の こうへは とけこませる。
  // 帯は ゆびの はばの 中だけに 引くので きりぬかない（きりぬきの 中で ぬると 2ばい おそい）
  const color = ramp([[0, '#dcb192'], [0.12, '#ebcab0'], [0.34, '#f6e0cd'], [0.52, '#efd1b8'], [0.7, '#e2b99a'], [0.86, '#cf9f81'], [0.94, '#c89577'], [1, '#d4a78c']]);
  for (const F of L) {
    const B = 9;
    const [p, q] = [F.at(4, 0), F.at(13, 0)];
    for (let k = 0; k < B; k++) {
      const c = color((k + 0.5) / B).slice(4, -1);
      ctx.beginPath();
      [...F.row((k / B) * 2 - 1, 4), ...F.row(Math.min(1, ((k + 1.6) / B) * 2 - 1), 4).reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = lgrad(ctx, ...p, ...q, [`rgba(${c},0)`, `rgba(${c},0.6)`, `rgba(${c},1)`]);
      ctx.fill();
    }
  }
  within(ctx, out, () => {
    L.forEach((F, f) => {
      haze(ctx, ...F.at(F.n - 4, 0.2), 5, 4.8, '224,138,114', 0.32); // 血の 色: ゆび先と ふしは ほんのり あかい
      haze(ctx, ...F.at(3 * F.cut, 0), 5, 4.4, '220,142,114', 0.24);
      if (f < 4) haze(ctx, ...F.at(1, -0.2), 6.4, 5.4, '255,247,236', 0.4); // つけねの ふし（にぎると でる こぶ）の まるい 光。あいだに かげは 置かない（ならぶと ぶつぶつに 見える）
    });
    haze(ctx, ...NIB_HAND(37, -19), 10, 8, '190,124,94', 0.24); // おやゆびの つけねの にくと、手の こうの あいだの くぼみ
    stroke(ctx, out, 'rgba(168,104,78,0.16)', 2.4); // ふちの まるみ。りんかくが 長くて 重いので 1かいだけ
  });
  const folds = []; // 5本ぶんを まとめて 1かいで ぬる（1本ずつ だと おそい）
  L.forEach((F, f) => {
    const c = F.cut;
    const [pip, dip] = [3 * c, 5 * c];
    // ふしの しわ: こう がわなので、ふしの 上に みじかい よこじわを 3本（はしから はしまで 引くと わっかを はめた ように 見える）
    const across = (i, a, b, sag) => [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const u = F.at(i, lerp(a, b, t));
      const v = F.at(Math.min(F.n - 1, i + 1), lerp(a, b, t));
      const g = Math.sin(t * PI) * sag;
      return [u[0] + (v[0] - u[0]) * g, u[1] + (v[1] - u[1]) * g];
    });
    const marks = f < 4 ? [[pip - 1, -0.5, 0.5, -0.5, 0.34], [pip, -0.66, 0.62, 0.1, 0.42], [pip + 1, -0.48, 0.52, 0.6, 0.32]] : [];
    for (const [i, a, b, sag, w] of [...marks, [dip, -0.56, 0.5, -0.3, 0.36], [dip + 1, -0.4, 0.42, 0.4, 0.26]]) folds.push(snake(across(i, a, b, sag), [0.05, w, w, 0.05], 9).outline);
    // つめ: こう がわの まんなか（光の ほうへ すこし よせる）。ねもとは まるい あま皮へ とけこみ、先に 白い ほそい ふち
    const [n0, n1] = [dip + 5, F.n - 4];
    const [a, b] = [-0.68, 0.5];
    const nail = [F.at(n0, a * 0.55), ...F.row(a, n0 + 1, n1), F.at(n1 + 1, -0.42), F.at(n1 + 1, 0.2), ...F.row(b, n0 + 1, n1).reverse(), F.at(n0, b * 0.5)];
    shape(ctx, nail, lgrad(ctx, ...F.at(n0, 0), ...F.at(n1 + 1, 0), ['#edc3b1', '#f4cfbf', '#f8dccf']), 'rgba(170,108,86,0.55)', 0.32);
    taper(ctx, [F.at(n1, a * 0.94), F.at(n1 + 1, -0.36), F.at(n1 + 1, 0.16), F.at(n1, b * 0.9)], 0.75, 'rgba(255,250,244,0.9)');
    taper(ctx, F.row(-0.36, n0 + 1, n1 - 1), 0.9, 'rgba(255,250,245,0.55)');
  });
  ctx.beginPath();
  for (const l of folds) l.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fillStyle = 'rgba(160,102,76,0.42)';
  ctx.fill();
  // ゆびの またの かげ
  for (const [x, y] of webs) haze(ctx, x - 1.2, y - 1.4, 3, 3, '150,92,68', 0.4);
  stroke(ctx, out, '#b98d71', 0.5);
  // 手くびの ほうは、まるい ふちで みじかく きえる（線で 切ると つくりものの 手、長く ぼかすと きりの 中の うでに 見える）
  const [cx, cy] = NIB_HAND(70, -4);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = rgrad(ctx, cx, cy, 67, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,1)'], cx, cy, 49);
  ctx.beginPath();
  H([[0, -19], [27, -36], [27, 26], [0, 19]]).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fill();
  ctx.restore();
}
const NIB_MAIN = nibbleAt(...NIB_HAND(98, -34.5), -0.24, 0.94, (u) => -0.17 * Math.sin(u * 4)); // 主役: 右上から きて、はなさきの 下の 口を ひとさしゆびの はだに つける。からだは ゆるい S の 字
const NIB_LOW = NIB_HAND(108.3, 18.4); // くすりゆびの 先（下の 1ぴきの 口が ふれる ところ）
const doctorFish = {
  group: 'worldCarp', level: 2, similar: ['pikeGudgeon', 'stoneMoroko', 'loach'],
  box: [-95, -54, 109, 74],
  draw(ctx) {
    nibbledHand(ctx);
    // 3びきは むき・大きさ・しなり・ひれの ひらき・ゆびまでの 間を かえる（そろえると ゆびに つるした かざりに 見える）
    nibbler(ctx, nibbleAt(...NIB_HAND(121, -5), 0.12, 0.44, (u) => 0.26 * Math.sin(u * 3.6)), { k: 4.2, far: true, dorsal: 0.3, tail: 0.24, spots: [[-14, 0.36, 6, 3.4, 0.36], [4, 0.44, 8, 3.6, 0.4], [16, 0.34, 4, 3, 0.36], [31, 0.46, 6, 3, 0.4]] }, true); // なかゆびへ いま きた ところ（ゆびとの 間が あいて いる）
    nibbler(ctx, nibbleAt(...NIB_LOW, 0.74, 0.47, (u) => -0.62 * u), { k: 2.6, dorsal: 0.12, spots: [[-18, 0.44, 5, 4, 0.5], [-2, 0.36, 5, 3.4, 0.5], [10, 0.5, 8, 4.4, 0.46], [28, 0.42, 5, 3.6, 0.5]] }, true); // くすりゆびを つつく
    nibbler(ctx, NIB_MAIN, { k: 1, spots: [[-19, 0.44, 4.6, 3.4, 0.56], [-12.4, 0.6, 3.4, 2.2, 0.42], [-5, 0.38, 6.4, 3.4, 0.62], [6.6, 0.54, 5, 3.6, 0.6], [12, 0.34, 3.4, 2.4, 0.5], [21, 0.48, 7, 3.2, 0.62], [32, 0.6, 3.6, 2.2, 0.5], [37.6, 0.4, 4.4, 2.8, 0.56]] });
  },
};
// 2まいめ: 1ぴきの よこ顔。うすい 小石の うえ（口が 下を むいて いる ことが 分かる）
const garraSide = {
  box: [-60, -29, 56, 24],
  draw(ctx) {
    const r = seeded(5451);
    // すなの うすい 帯の 上に、小石を 4つの かたまりで 置く（同じ 間かくで 1れつに ならべると じゅずに 見える）
    for (const k of [1, 0.84, 0.66]) shape(ctx, [[-54 * k, 21.6], [-30 * k, 20.4], [-4, 20.7], [24 * k, 20.2], [50 * k, 21.4], [40 * k, 22.8], [4, 23.4], [-38 * k, 23]], 'rgba(214,200,170,0.24)');
    for (const [cx, n, sp, big] of [[-39, 7, 11, 2.6], [-11, 10, 14, 3.4], [15, 4, 6, 3], [37, 3, 5, 2.4]]) {
      const list = [];
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n - 0.5;
        const w = big * (0.42 + r() * 0.6) * (1.1 - Math.abs(u) * 1.1);
        list.push([cx + u * sp * 2 * (0.8 + r() * 0.4), 21.9 - w * 0.3 + r() * 0.7, w]);
      }
      list.sort((a, b) => a[1] + a[2] * 0.5 - b[1] - b[2] * 0.5).forEach(([x, y, w], i) => {
        shape(ctx, ell(x, y, w, w * 0.62, 9, (r() - 0.5) * 0.5).map(([a, b]) => [a + (r() - 0.5) * 0.5, b + (r() - 0.5) * 0.3]), lgrad(ctx, 0, y - w, 0, y + w, [['#f0ece2', '#cfc7b6'], ['#e8eaea', '#c0c6c8'], ['#ebe0cc', '#cbb99c']][(i * 7) % 3]), 'rgba(120,112,98,0.5)', 0.3);
      });
    }
    drawGarra(ctx, tilt(0), 1);
  },
};

export const SPECIES = { blackGhost, goliathTigerfish, blindCavefish, climbingPerch, doctorFish };
// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。3つめの 値 ＝ 番号を 出す がわ: -1 左・1 右）。
// 番号から 印まで よこ線が ひかれるので、線が 目・口・ほそい ひれの 上を とおらない 高さと がわを えらぶ
export const MARK_POINTS = {
  blackGhost: [[-43, 28, -1], [63, 1.6, 1], [4, -10.6, 1], [-76, -5.6, -1]],
  goliathTigerfish: [[...MBENGA_AT(-80.8, 9.6), -1], [...MBENGA_AT(-37, -16.4), -1], [...MBENGA_AT(91.6, 17.6), 1], [...MBENGA_AT(52, -12.4), 1]],
  blindCavefish: [[...BLIND_AT(-39.4, 5), -1], [...BLIND_AT(-10, -14.6), -1], [...BLIND_AT(67.4, -9), 1], [...BLIND_AT(27, 0.4), 1]], // かおの しるしは ほおの 下に（目の あった ところや はなさきに 点を うつと、目に 見えて しまう）。ひれの しるしは おびれに（せびれだと 番号の 線が うしろの 1ぴきか おびれを よこぎる）
  climbingPerch: [[...WALK(-20.6, 3.4), -1], [...WALK(-19, -26), -1], null, [...WALK(43.8, -6.6), 1]], // からだの 色（3つめ）は 2まいめに 出す（1まいめは 番号の 線が どこからも ほかの しるしに かさなる）
  doctorFish: [[NIB_LOW[0] - 0.2, NIB_LOW[1] + 2, -1], null, [...NIB_MAIN(12, -1), 1], null], // 口と ひげは 小さくて 番号の 線が ゆびに かさなるので 2まいめに 出す
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（marks ＝ [見分けポイントの 番号（0から）, x, y, がわ]）。その 絵でも ほんとうに 見える しるし だけを のせる
blindCavefish.alt = { ...riverCavefish, marks: [] }; // 川の すがたは くらべる ための 絵（4つの しるしは どれも どうくつの すがたの もの）
climbingPerch.alt = { ...swimAnabas, marks: [[0, -24.4, 9.4, -1], [1, 4, -29.4, 1], [2, -27, -17.2, -1]] };
doctorFish.alt = { ...garraSide, marks: [[1, -46.4, 9, -1], [2, 12, -0.6, 1], [3, -54.6, 7.6, -1]] };
