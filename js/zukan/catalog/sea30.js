// catalog/sea30.js — うみの ずかん画（v0.57.0 で 足した 21種の うち 3種: アカガイ・ホッキガイ・バイガイ）。
// きまりは catalog/sea.js の 先頭。
// - 3種とも 写真で からの 比（たかさ・ちょうつがい・まきの 大きくなりかた）を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに ある。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（むきも しせいも 自分で 決めた）
// - 貝がらは 「まきながら 大きく なる」立体として 計算し、ななめから 見た 形に うつす。すじ・わ・まだらも 立体の 上で 決めるので、ふちへ 行くほど 自然に 細くなる
//   （平らな 形に すじを ならべると、せんべいの ように うすく 見えて、貝の あつみが つたわらない）
// - すじ・かわの かけら・まだらは 数が 多いので、同じ 色を 1回で まとめて ぬる（1本ずつ ぬると 描く 時間が 4ばいに なった）

import {
  PI, ell, shape, stroke, within, vgrad, hgrad, lgrad, rgrad, seeded, resample, disc, bbox, snake,
} from '../draw.js';

// ---------- 部品（いくつかの 種類で 使う） ----------
const RAD = PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mixNum = (a, b, t) => a + (b - a) * t;
// 2つの 色 [r, g, b] の あいだ
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, al = 1) => `rgba(${c.map((v) => Math.round(clamp(v, 0, 255))).join(',')},${al})`;

// 色の ものさし: stops = [[0, 色], …, [1, 色]] の t の ところの 色
function ramp(stops, t) {
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [a, b] = [stops[i], stops[i + 1]];
  return mix3(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0])));
}

const norm3 = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((q) => q / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// 見る むき: まんなか c を 原点に うつし、よこ（yaw）・たて（pitch）・かたむき（roll）の 順に まわす。9つの 数に まとめて おく（点が 多いので）
function camera(c, yaw, pitch, roll) {
  const spinAxis = (deg, i, j) => (v) => {
    const [cs, sn] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
    const q = v.slice();
    q[i] = v[i] * cs - v[j] * sn;
    q[j] = v[i] * sn + v[j] * cs;
    return q;
  };
  const [X, Y, Z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => spinAxis(roll, 0, 1)(spinAxis(pitch, 2, 1)(spinAxis(yaw, 2, 0)(v))));
  return ([x, y, z]) => {
    const [a, b, d] = [x - c[0], y - c[1], z - c[2]];
    return [a * X[0] + b * Y[0] + d * Z[0], a * X[1] + b * Y[1] + d * Z[1], a * X[2] + b * Y[2] + d * Z[2]];
  };
}
const LIGHT = norm3([-0.5, -0.62, 0.62]); // 光は 左上の 手前から（ほかの 絵と 同じ）

const poly = (ctx, pts) => {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
};

// 曲面 at(u, v) を こまかい 四角に 分ける。むこうを むいた 四角は すてて、おくから 手前の 順に する。edge = りんかくの ちかく
function mesh(at, us, vs, tint, side = 1) {
  const grid = us.map((u) => vs.map((v) => at(u, v)));
  const faces = [];
  for (let i = 0; i < us.length - 1; i++) {
    for (let j = 0; j < vs.length - 1; j++) {
      const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
      const n = norm3(cross([c[0] - a[0], c[1] - a[1], c[2] - a[2]], [d[0] - b[0], d[1] - b[1], d[2] - b[2]]).map((q) => q * side));
      if (n[2] < -0.04) continue;
      faces.push({ z: a[2] + b[2] + c[2] + d[2], edge: n[2] < 0.42 || i === 0 || j === 0 || i === us.length - 2, p: [a, b, c, d], c: tint(n, (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2) });
    }
  }
  return faces.sort((a, b) => a.z - b.z);
}
// 四角を ぬる。ぴったり ならべると さかいに 白い すきまが 見えるので、まんなかから すこし ひろげて 重ねる（線で うめると 時間が 倍に なった）
function paint(ctx, faces, grow = 0.4) {
  for (const { p, c } of faces) {
    const [mx, my] = [(p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4];
    ctx.beginPath();
    p.forEach(([x, y], i) => {
      const [dx, dy] = [x - mx, y - my];
      const k = 1 + grow / (Math.abs(dx) + Math.abs(dy) + 0.2);
      ctx[i ? 'lineTo' : 'moveTo'](mx + dx * k, my + dy * k);
    });
    ctx.fillStyle = c;
    ctx.fill();
  }
}
// 形を いくつか 1回で ぬる
function fillAll(ctx, list, color, edge = null, width = 1) {
  ctx.beginPath();
  for (const l of list) {
    poly(ctx, l);
    ctx.closePath();
  }
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}
// 曲面 at(u, v) の 外むきの むき（光の あたりかたを きめる）
function normalOf(at, u, v, side = 1, e = 0.02) {
  const g = clamp(v, e, 1 - e);
  const [a, b, c, d] = [at(u >= 0 ? Math.max(0, u - e) : u - e, g), at(u + e, g), at(u, g - e), at(u, g + e)];
  return norm3(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]).map((q) => q * side));
}
// 点の あつまりの いちばん 外の りんかく（凸包）
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = (list) => {
    const out = [];
    for (const c of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(c);
    }
    return out.slice(0, -1);
  };
  return [...side(p), ...side(p.reverse())];
}
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// 二枚貝の から: ふちの 形 rim（てっぺん = 原点）を、てっぺんへ むかって まきながら 小さく していく。swell = 小さく なる はやさ（大きいほど 平たい）
function valve(rim, swell, n = 400) {
  const line = resample(rim, n + 1);
  const rimAt = (f) => {
    const k = clamp(f) * n;
    const i = Math.min(n - 1, Math.floor(k));
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * (k - i), line[i][1] + (line[i + 1][1] - line[i][1]) * (k - i)];
  };
  const size = (q) => Math.exp(-(swell[0] * q + swell[1] * q * q));
  // q = まきの 角度（0 = ふち、大きいほど てっぺん）、f = ふちに そった 位置（0 = 前の ちょうつがいの はし、1 = うしろの はし）
  return (q, f, k = 1) => {
    const [x, y] = rimAt(f);
    const s = size(q) * k;
    return [x * s, y * s * Math.cos(q), y * s * Math.sin(q)];
  };
}

// ---------- アカガイ ----------
// 写真（01・05・06・07・08・11・14）を 見て、01と 08で はかった 比（からの 長さ = 1）:
//   たかさ 0.76〜0.80（てっぺんの もりあがり 0.09 を ふくむ）、まっすぐな ちょうつがい 0.62、てっぺんは 前から 0.39、
//   2まい あわせた あつみ 0.6 くらい、すじ 42本 → 絵も 0.80・0.62・0.39・0.63・42本
// 正面から 見ると ただの おうぎ形で ホタテに 見えるので、ななめから 見て むこうの からと ふくらみを 見せる
const ARK_RIM = [[-46, 4], [-55, 18], [-59, 36], [-57, 54], [-50, 71], [-40, 84], [-27, 93], [-7, 103], [19, 107], [45, 103], [67, 95], [85, 79], [91, 57], [84, 40], [73, 25], [47, 4]];
const ARK_Y = 4; // ちょうつがいの 線の 高さ
const ARK_N = 42; // すじの 数
const arkS = valve(ARK_RIM, [0.6, 0.04]);
// 外から 見る 絵の ふち: ちょうつがいの 左右の はしを まるく 下げる（01・05・07 では てっぺんから 前後へ なだらかに 下がる。
// まっすぐな はしを そのまま 見せると、耳の ような かどが 出て ホタテに 見えた）。いちばん 低い ところも てっぺんの ま下に ちかい
const ARK_OUT = [[-34, 9], [-44, 15], [-52, 25], [-56.5, 38], [-56, 53], [-50, 69], [-40, 82], [-27, 92], [-10, 99], [10, 102], [31, 100], [52, 93], [70, 81], [81, 66], [85, 51], [80, 37], [69, 25], [54, 15], [40, 9]];
const arkO = valve(ARK_OUT, [0.6, 0.04]);
const arkD = valve(ARK_RIM, [0.36, 0.08]); // あけた 絵の 下の から: ふかい うつわの ように ふくらむ（06）
// ふちの ギザギザ（すじの 先が まるく でっぱる。とがらせると のこぎりに 見えた）
const arkTooth = (q, f) => 1 + 0.022 * Math.exp(-q * 9) * (Math.abs(Math.sin(f * ARK_N * PI)) ** 0.6 - 0.6);
const SHELL = [[0, [104, 84, 74]], [0.3, [176, 156, 138]], [0.55, [226, 210, 190]], [0.8, [249, 242, 230]], [1, [255, 253, 248]]];

// すじ 1本ずつの 帯（q に そって はばの かわる 細長い 形）。fL・fR = 左右の ふちの f
const strip = (at, fL, fR, qs) => [...qs.map((q) => at(q, clamp(fL(q)))), ...qs.map((q) => at(q, clamp(fR(q)))).reverse()];

// アカガイの から 1まいの 外がわ。sg = 1 てまえの から・-1 むこうの から
// from = どこから 上だけを 描くか（むこうの からは てっぺんの まわりしか 見えないので、ほかを はぶく。すじは 前から うしろまで ぜんぶ 描く。
// 01・11 では すじが てっぺんを すっぽり つつむ。とちゅうで やめると、左の かたに すじの ない ところが たてに 切れて 見えた）、S = からの 形
// すじは 1本を 1つの グラデーションで ぬる（こまかい 面に 分けて ぬると おそく、だんも 見えた）
function arkValve(ctx, cam, sg, seed, { hair = 1, side = sg, deep = 3.1, from = 0, S = arkS } = {}) {
  const rnd = seeded(seed);
  const at = (q, f, k = 1) => {
    const p = S(q, f, k * arkTooth(q, f));
    p[2] *= sg;
    return cam(p);
  };
  const nrm = (q, f) => normalOf((a, b) => { const p = S(a, b); p[2] *= sg; return cam(p); }, q, f, side);
  const tone = (n) => clamp(0.46 + 0.6 * dot(n, LIGHT));
  const seen = (q, f) => nrm(q, clamp(f, 0.01, 0.99))[2] > 0.02;
  const gap = (q) => (0.2 + 0.05 * Math.exp(-q * 3)) / ARK_N; // みぞの はばの はんぶん。ふちへ むかって ひろがる（01・14）
  // かわが のこる こさ（うしろ＝f の 大きい がわと 下の ふちに おおい。05・11）
  const hind = (f) => clamp((f - 0.56) / 0.26) * clamp((1.04 - f) / 0.1) + 0.35 * clamp((0.2 - f) / 0.16);

  // 1. 地（みぞの 色）。りんかくは ふちの 線と、ふくらみの いちばん 外（凸包）。その 上に ふちから てっぺんへ 輪を 重ねる
  const rings = deep < 1 ? steps(0, 1.3, 9) : [...steps(0, 1, 9), ...steps(1.2, 3.2, 14)];
  const rim = steps(0, 1, ARK_N * 4).map((f) => at(0, f));
  const loops = rings.map((q) => steps(0.05, 0.95, 40).map((f) => at(q, f)));
  const body = [rim, hull(loops.slice(5).map((l) => l.slice(7, 34)).flat()), hull(loops.slice(deep < 1 ? 1 : 5).flat())]; // 耳の ような かどは ふちの 線に まかせる
  fillAll(ctx, body, null, '#574333', 1.5);
  for (const l of body) fillAll(ctx, [l], '#cbb091');
  loops.forEach((l, i) => {
    if (i) fillAll(ctx, [[...l, ...loops[i - 1].slice().reverse()]], css(mix3([172, 142, 114], [226, 200, 172], Math.sin(Math.min(1.5, rings[i]) * 1.05))));
  });

  if (!from && deep > 1) {
    // てっぺんから うしろの ちょうつがいへ 下がる 肩: まるみの むこうへ すじが まわりこむ ところ。
    // りんかくに そって すじを つづける（ぬっただけだと、三角の つぎはぎに 見えた。01 では 肩まで すじが ある）
    const line = (t, w) => { // t = 0（りんかくの がわ）〜 1（すじの がわ）。てっぺんで ほそく、下で ひろい
      const [ex, ey] = [mixNum(23.4, 17.6, t), mixNum(-33.6, -35.6, t)];
      return [[9.6, -43.9], [mixNum(9.6, ex, 0.5) - 0.28 * w, mixNum(-43.9, ey, 0.5) + 0.4 * w], [ex - 0.55 * w, ey + 0.8 * w], [ex + 0.55 * w, ey - 0.8 * w], [mixNum(9.6, ex, 0.5) + 0.28 * w, mixNum(-43.9, ey, 0.5) - 0.4 * w]];
    };
    fillAll(ctx, [0.27, 0.6, 0.93].map((t) => line(t, 0.24)), '#f3e6d5');
    fillAll(ctx, [0.12, 0.44, 0.77].map((t) => line(t, 0.09)), 'rgba(116,70,36,0.86)');
  }

  // 2. みぞの 中の けの ような かわ: ふちの ほうは こく つまり、上は すりへって 茶いろい 線で のこる
  const dark = [];
  const worn = [];
  for (let i = 0; i <= ARK_N; i++) {
    const f = i / ARK_N;
    const reach = deep < 1 ? deep : 0.34 + 0.34 * hind(f) + 0.1 * Math.sin(i * 1.7) + rnd() * 0.16;
    if (from && f < 0.4) continue; // むこうの からの 前半分は てまえの からに かくれる
    if (!from && seen(0.1, f)) {
      const qs = steps(0, reach, 9).filter((q) => deep > 1 || seen(q, f));
      if (qs.length < 3) continue;
      const fat = new Map(qs.map((q, j) => [q, gap(q) * (j < 7 || deep < 1 ? 0.94 + rnd() * 0.16 : [0.95, 0.8, 0.4][j - 7])]));
      dark.push(strip(at, (q) => f - fat.get(q), (q) => f + fat.get(q), qs));
    }
    const up = deep < 1 ? [] : steps(Math.max(from, reach * 0.8), 1.5 + rnd() * 0.7, from ? 8 : 16).filter((q) => seen(q, f));
    if (up.length > 3) {
      const end = up[up.length - 1];
      const fat = new Map(up.map((q) => [q, gap(q) * (rnd() < 0.16 ? 0.12 : 0.3 + rnd() * 0.5) * Math.exp(-(q - reach) * 0.55) * (end - q < 0.12 ? 0.3 : 1)]));
      worn.push(strip(at, (q) => f - fat.get(q), (q) => f + fat.get(q), up));
    }
  }
  fillAll(ctx, worn, 'rgba(116,70,36,0.86)');
  fillAll(ctx, dark, '#45291a');

  // 3. すじ（ひらたい うねの 上。左に 光・右に かげの 細い 帯）
  const shade = [];
  const shine = [];
  const stops = [0, 0.05, 0.1, 0.16, 0.24, 0.36, 0.55, 0.8, 1.1, 1.5, 2, 2.6];
  for (let i = 0; i < ARK_N; i++) {
    const f = (i + 0.5) / ARK_N;
    const half = (q) => 0.5 / ARK_N - gap(q);
    const qs = steps(from, deep, from ? 16 : deep < 1 ? 10 : 21).filter((q) => seen(q, f));
    if (qs.length < 2) continue;
    const [a, b] = [at(qs[0], f), at(qs[qs.length - 1], f)];
    const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
    const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    const wob = (rnd() - 0.5) * 0.06;
    const skinAt = hind(f) * 1.5 + 0.36 + (rnd() - 0.5) * 0.5;
    for (const q of from ? [0.4, 0.8, 1.2, 1.7, 2.3, 2.9] : stops) { // むこうの からは 細くしか 見えないので あらく
      if (q > qs[qs.length - 1]) break;
      if (q < from) continue;
      const n = nrm(q, f);
      const c = at(q, f);
      const peach = 0.5 * Math.exp(-(((q - 1.1) / 0.55) ** 2)) + 0.05; // まんなかの うすい もも色（01・07・14）
      let col = mix3(ramp(SHELL, tone(n) + wob + 0.07 + 0.05 * Math.sin(q * 23 + 1)), [236, 168, 116], peach * 0.52);
      col = mix3(col, [84, 53, 33], 0.94 * clamp(skinAt - q * 5.2)); // ふちの かわは すじの 上も おおう
      g.addColorStop(clamp(((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / l2), css(col));
    }
    fillAll(ctx, [strip(at, (q) => f - half(q), (q) => f + half(q), qs)], g);
    const inner = qs.filter((_, j) => j % 2 === 0 || j === qs.length - 1);
    shade.push(strip(at, (q) => f + half(q) * 0.3, (q) => f + half(q), inner));
    shine.push(strip(at, (q) => f - half(q) * 0.75, (q) => f - half(q) * 0.15, inner));
  }
  fillAll(ctx, shade, 'rgba(110,82,58,0.26)');
  fillAll(ctx, shine, 'rgba(255,255,255,0.32)');

  // 4. ふちの けば: みじかい けを すきまなく ならべて フェルトの ような おびに する（04・05・11）。みぞの 中と、かわが すじを おおう うしろの はしだけ
  //    （ながい けを 1本ずつ ちらすと、ひっかききずに 見えた）
  const near = steps(0, 1, 40).map((f) => seen(0.12, f)); // けは 数が 多いので、見える ところは さきに しらべておく
  for (const [color, width, count] of [['rgba(48,28,17,0.8)', 0.5, 1100], ['rgba(128,86,54,0.7)', 0.34, 600]]) {
    ctx.beginPath();
    for (let k = 0; k < count * hair; k++) {
      const h0 = rnd();
      const thick = hind(h0);
      const q = rnd() * rnd() * (0.07 + 0.32 * thick);
      const over = thick * 0.32 - q > 0.04 + 0.05 * rnd(); // すじの 上まで かわが のこる ところ
      const f = over ? h0 : (Math.round(h0 * ARK_N) + (rnd() - 0.5) * 0.5) / ARK_N;
      if (f < 0.01 || f > 0.99 || !near[Math.round(f * 40)]) continue;
      const [a, b] = [at(q + 0.035, f), at(q, f + (rnd() - 0.5) * 0.005, q < 0.03 ? 1.004 + rnd() * 0.012 : 1)];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

const arkShell = {
  group: 'bivalve', level: 2, similar: ['shell', 'manilaclam', 'hardclam'],
  box: [-69, -64, 76, 60],
  draw(ctx) {
    const [yaw, pitch, roll] = [-14, 14, 0];
    const cam = camera([12, 44, 4], yaw, pitch, roll);
    arkValve(ctx, cam, -1, 5, { hair: 0, from: 0.4, S: arkO });
    // ちょうつがいの ひらたい ところ（黒い じん帯）: 2まいの てっぺんの あいだの すきま
    fillAll(ctx, [1, -1].map((sg) => [[-24, ARK_Y, 0], [-12, 0, sg * 5], [14, 0, sg * 5], [28, ARK_Y, 0]].map(cam)), '#3a281e');
    arkValve(ctx, cam, 1, 3, { S: arkO });
  },
};

// ---------- アカガイの 2まいめ（あけた ところ） ----------

// からの うちがわ 1まい: ふちの しろい あつみ（すじの 先の ギザギザ）と、おくの うすい もも色の くぼみ
const ARK_C = [16, 54];
const inset = ([x, y], k) => [ARK_C[0] + (x - ARK_C[0]) * k, ARK_C[1] + (y - ARK_C[1]) * k];
const arkRimAt = (f) => arkS(0, f);
function arkInside(ctx, place, seed, full) {
  const rnd = seeded(seed);
  const flat = ([x, y], z = 0) => place([x, y, z]);
  const rim = steps(0, 1, ARK_N * 6).map((f) => place(arkS(0, f, (1 + arkTooth(0, f)) / 2 + 0.004)));
  const ring = steps(0, 1, 60).map((f) => inset(arkRimAt(f), 0.89));
  const inner = [...ring, ...steps(0, 1, 8).slice(1, 8).map((t) => { // ちょうつがいの いた（うちがわへ すこし ふくらむ）
    const [a, b] = [ring[60], ring[0]];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 1.6 * Math.sin(t * PI)];
  })].map((p) => flat(p));
  fillAll(ctx, [rim], '#fbf6ec', '#7d6a58', 0.8);
  ctx.save();
  ctx.beginPath();
  poly(ctx, inner);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#ecd6c2';
  ctx.fill();
  if (full) {
    // くぼみ: ふちから てっぺんへ 輪を 重ねて 色を かえ、左上（光の かげ）を くらく・右下を あかるく
    const rings = steps(0, 2.6, 30).map((q) => steps(0, 1, 28).map((f) => place(arkS(q, f, 0.96))));
    rings.forEach((l, i) => {
      if (!i) return;
      const c = ramp([[0, [250, 242, 230]], [0.12, [248, 233, 217]], [0.4, [244, 218, 196]], [1, [235, 198, 170]]], i / 30);
      fillAll(ctx, [[...l, ...rings[i - 1].slice().reverse()]], css(c), css(c), 0.4);
    });
    const [a, b] = [place([-52, 84, 0]), place([84, 40, 0])];
    ctx.fillStyle = lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(112,74,52,0.34)', 'rgba(126,86,62,0.17)', 'rgba(140,96,70,0.02)', 'rgba(255,252,246,0.24)', 'rgba(255,252,246,0.5)']);
    ctx.fillRect(-200, -200, 400, 400);
    // おくの ほそい すじ（08）
    ctx.beginPath();
    for (let i = 1; i < 50; i++) { // どれも ちょうつがいの ちかくから しろい ふちまで（ながさを ばらばらに すると、きずに 見えた）
      steps(0.12, 1.5, 7).forEach((q, j) => { const p = place(arkS(q, i / 50, 0.96)); ctx[j ? 'lineTo' : 'moveTo'](p[0], p[1]); });
    }
    ctx.strokeStyle = 'rgba(186,130,96,0.2)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
  }
  // ふちから おちる かげ
  for (let i = 1; i <= 10; i++) fillAll(ctx, [inner], null, 'rgba(120,84,62,0.048)', i * 1.05);
  ctx.restore();
  // ふちの きざみ
  ctx.beginPath();
  for (let i = 1; i < ARK_N; i++) {
    const p = arkRimAt(i / ARK_N);
    const [a, b] = [flat(inset(p, 0.985)), flat(inset(p, 0.945 - rnd() * 0.02))];
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  // ちょうつがいに 1れつに ならぶ こまかい は（06・08）
  for (let i = 0; i <= 46; i++) {
    const x = -42 + i * 1.86;
    const [a, b] = [flat([x, 5.2]), flat([x + (x - 0) * 0.012, 7.4 + (x / 46) ** 2 * 1.4])];
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.strokeStyle = 'rgba(150,126,104,0.6)';
  ctx.lineWidth = 0.55;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// アカガイの み（下の からの 中）。L(x, y, h) = ふちの 高さから h だけ 上の 点
// みの 写真は ないので、はまぐり・さかなやさんの アカガイの つくりの とおりに: 外とう膜の ひだ → えら → 貝柱 2つ → まんなかに 厚い くさび形の あし
function arkBody(ctx, L) {
  const rnd = seeded(77);
  const wav = (f, k, amp) => inset(arkRimAt(f), k + amp * (Math.sin(f * 61) * 0.6 + Math.sin(f * 97 + 1) * 0.4));
  const fs = steps(0.015, 0.985, 110);
  // 外とう膜（からの うちがわに しく まく）。ふちが もりあがり、なかへ くぼむ
  const skirt = (k, h) => fs.map((f) => L(...wav(f, k, 0.011), h));
  fillAll(ctx, [skirt(0.885, 1)], '#c95f2c', 'rgba(112,44,18,0.8)', 0.7);
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    fillAll(ctx, [skirt(0.875 - t * 0.2, 1.4 - t * 7)], css(t < 0.3 ? mix3([232, 128, 72], [214, 100, 52], t / 0.3) : mix3([214, 100, 52], [176, 70, 40], (t - 0.3) / 0.7)));
  }
  // もりあがった かたまり: 芯 spine（[x, y, はばの はんぶん, 高さ]）に そう まるい 山。両はしは まるく とじる
  const soft = (spine, t) => { // なめらかな つなぎ（Catmull-Rom）
    const n = spine.length - 1;
    const k = clamp(t) * n;
    const i = Math.min(n - 1, Math.floor(k));
    const g = k - i;
    const [p0, p1, p2, p3] = [spine[Math.max(0, i - 1)], spine[i], spine[i + 1], spine[Math.min(n, i + 2)]];
    return p1.map((v, j) => 0.5 * (2 * v + (p2[j] - p0[j]) * g + (2 * p0[j] - 5 * v + 4 * p2[j] - p3[j]) * g * g + (3 * v - p0[j] - 3 * p2[j] + p3[j]) * g * g * g));
  };
  const lump = (spine, base, pal, rows = 26, cols = 18) => {
    const frames = new Map(); // 同じ t の 芯は 1回だけ 計算する（まわりの 点の 数だけ くりかえすと おそい）
    const frame = (t) => {
      if (!frames.has(t)) {
        const [c, d, e] = [soft(spine, t), soft(spine, t + 0.01), soft(spine, t - 0.01)];
        const [dx, dy] = [d[0] - e[0], d[1] - e[1]];
        frames.set(t, [c, dx, dy, Math.hypot(dx, dy) || 1, Math.sqrt(1 - (2 * t - 1) ** 6)]); // さいごは はしの まるみ
      }
      return frames.get(t);
    };
    const P = (t, a) => {
      const [c, dx, dy, l, cap] = frame(t);
      const w = c[2] * cap * Math.cos(a);
      return L(c[0] + (dy / l) * w, c[1] - (dx / l) * w, base + c[3] * cap * Math.sin(a));
    };
    const faces = mesh(P, steps(0, 1, rows), steps(0, PI, cols), (n) => css(ramp(pal, clamp(0.42 + 0.6 * dot(n, LIGHT)))), 1);
    fillAll(ctx, [hull(faces.flatMap((q) => q.p))], null, css(pal[0][1], 0.9), 1.1);
    paint(ctx, faces);
    return P;
  };
  const GILL = [[0, [120, 44, 28]], [0.5, [172, 74, 46]], [1, [206, 112, 78]]];
  // あしの 赤は すこし くすませる（まっかに すると、ひかって いる ように 見えて 生きものの みに 見えない）
  const FOOT = [[0, [112, 32, 20]], [0.3, [160, 52, 32]], [0.58, [192, 74, 46]], [0.82, [210, 100, 64]], [1, [226, 136, 98]]];
  ctx.save();
  ctx.beginPath();
  poly(ctx, skirt(0.86, 0));
  ctx.clip();
  // えら（ひくい ひだ。あしの 左右に ひろがり、細かい すじが ならぶ）
  fillAll(ctx, [ell(26, 62, 32, 22, 30).map(([x, y]) => L(x, y, -5))], '#8f3c28'); // あしの 下の かげ（えらの さかいに すきまを 見せない）
  for (const sp of [[[4, 16, 8, 2], [-22, 34, 13, 4], [-25, 62, 15, 4], [-6, 79, 14, 3], [30, 88, 10, 2]], [[22, 24, 9, 2], [47, 40, 18, 4], [60, 63, 15, 4], [42, 79, 14, 3], [6, 90, 9, 2]]]) {
    const P = lump(sp, -5, GILL, 12, 7);
    ctx.beginPath();
    for (let i = 1; i < 52; i++) {
      const t = i / 52;
      steps(0.35, 2.8, 5).forEach((a, j) => ctx[j ? 'lineTo' : 'moveTo'](...P(t, a).slice(0, 2)));
    }
    ctx.strokeStyle = 'rgba(92,28,18,0.32)';
    ctx.lineWidth = 0.35;
    ctx.stroke();
  }
  ctx.restore();
  // 貝柱（まえは 小さく、うしろは 大きい）。あしや 膜と 同じ だいだいがかった クリームいろで、ひくい 台（高く 丸く すると コルクの せんに 見えた）
  for (const [x, y, rx, ry] of [[-39, 31, 8, 11], [63, 39, 10, 13]]) {
    const o = steps(0, PI * 2, 40).map((q) => { const r = 1 + 0.05 * Math.sin(q * 3 + x) + 0.025 * Math.sin(q * 7); return [x + Math.cos(q) * rx * r, y + Math.sin(q) * ry * r]; });
    for (let i = 0; i <= 8; i++) fillAll(ctx, [o.map(([a, c]) => L(a, c, -5 + i * 0.5))], css(mix3([164, 78, 44], [228, 142, 94], i / 8)), i ? null : 'rgba(132,50,24,0.5)', 0.8);
    const [cx, cy] = L(x - 3, y - 4, -1);
    const face = o.map(([a, c]) => L(a, c, -1));
    fillAll(ctx, [face], rgrad(ctx, cx, cy, ry * 1.2, ['#f3b488', '#e79a68', '#cd7443']));
  }
  // ちょうつがいの がわから 前の ふちへ のびる 厚い くさび形の あし。
  // つけねは はば広く、先は まるく みじかい（ほそ長く とがらせると、にんじんや したに 見えた）。つけねは ちょうつがいの いたの 下から 出る（そこで 切りとる）
  ctx.save();
  ctx.beginPath();
  poly(ctx, [L(-52, 9.6, 0), L(82, 9.6, 0), L(86, 104, 0), L(-52, 104, 0)]);
  ctx.clip();
  const P = lump([[27, 2, 19, 8], [25, 17, 25, 16], [19, 34, 30, 21], [10, 50, 28, 20], [-3, 64, 21, 15], [-14, 77, 13, 8]], -4, FOOT, 28, 26);
  // あしの したの へりに そう あさい みぞと、うすい よこじわ
  for (let i = 0; i < 5; i++) stroke(ctx, steps(0.3, 0.9, 16).map((t) => P(t, 2.55 - 0.16 * Math.sin(t * 5))), 'rgba(120,26,10,0.07)', 3 - i * 0.5);
  for (let i = 0; i < 9; i++) {
    const t0 = 0.26 + i * 0.075 + rnd() * 0.02;
    stroke(ctx, steps(0.45 + rnd() * 0.3, 1.9 + rnd() * 0.6, 9).map((a) => P(t0 + 0.05 * Math.sin(a), a)), `rgba(130,30,12,${0.07 + rnd() * 0.07})`, 0.8);
  }
  // ぬれた 光は ひろく うすく 1つだけ
  for (let i = 1; i <= 9; i++) fillAll(ctx, [[...steps(0.42, 0.74, 12).map((t) => P(t, 1.86 - 0.032 * i * Math.sin(((t - 0.42) / 0.32) * PI))), ...steps(0.42, 0.74, 12).map((t) => P(t, 1.86 + 0.032 * i * Math.sin(((t - 0.42) / 0.32) * PI))).reverse()]], 'rgba(255,236,216,0.055)');
  ctx.restore();
  // 外とう膜の ふち: えらと 貝柱の 上に かぶさる だいだい色の ひだ。あしの 先（f 0.38 の あたり）では ひろく なって 先を つつむ（貝柱を まるごと 見せると、玉が 2つ ならんで 目に 見えた）
  const tuck = (f) => 0.075 * Math.exp(-(((f - 0.39) / 0.11) ** 2));
  const brim = (k, h, lift = 0) => fs.map((f) => L(...wav(f, k + (k < 0.86 ? 0.02 * Math.sin(f * 41 + 2) + 0.012 * Math.sin(f * 113) - tuck(f) * (0.885 - k) / 0.13 : 0), 0.011), h + lift * 70 * tuck(f)));
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    fillAll(ctx, [[...brim(0.885, 1), ...brim(0.755 + t * 0.09, 0 + t * 2, 1).reverse()]], css(mix3([196, 84, 40], [238, 138, 82], Math.sin(t * 2.4))), i ? null : 'rgba(120,42,16,0.55)', 0.8);
  }
  const fold = [[], []];
  for (let i = 0; i < 130; i++) {
    const f = 0.02 + (i + rnd() * 0.7) / 135;
    const k = 0.775 + rnd() * 0.04;
    fold[i % 2].push([L(...wav(f, 0.88, 0.011), 1), L(...wav(f + (rnd() - 0.5) * 0.006, k - tuck(f) * 0.75, 0), 0.5 + 60 * tuck(f))]);
  }
  for (const [list, c, w] of [[fold[0], 'rgba(140,48,20,0.45)', 0.7], [fold[1], 'rgba(255,196,150,0.55)', 0.6]]) {
    ctx.beginPath();
    for (const [a, b] of list) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

const arkShellOpen = {
  box: [-86, -87, 85, 71],
  draw(ctx) {
    const [yaw, pitch, open] = [-20, 35, 84];
    const cam = camera([16, -20, 40], yaw, pitch, 0);
    const [cs, sn] = [Math.cos(open * RAD), Math.sin(open * RAD)];
    const low = ([x, y, z]) => cam([x, z, y - ARK_Y]);
    const up = ([x, y, z]) => cam([x, -(y - ARK_Y) * sn - z * cs, (y - ARK_Y) * cs - z * sn]);
    arkValve(ctx, low, 1, 5, { hair: 0.45, side: -1, deep: 0.99, S: arkD });
    arkInside(ctx, up, 3, true);
    arkInside(ctx, low, 4, false);
    arkBody(ctx, (x, y, h) => low([x, y, -h]));
  },
};

// ---------- ホッキガイ（ウバガイ） ----------
// 写真（01・03・07・09・12・13）を 見て、03で はかった 比（からの 長さ = 1）:
//   たかさ 0.80〜0.83、てっぺんは まんなか（0.50）、左右の はしは たかさの 0.58 の ところ、こげちゃの かわは てっぺんから 0.6 より 外 → 絵も 0.80・0.50・0.58・0.6（すこし ななめから 見るので、うつした はばは 0.93ばい）
// ハマグリ（よこ向き・もよう あり）と 見分けられる ように、からを ななめに 立てて、白い てっぺん・こげちゃの かわ・むらさきの あしを 大きく 見せる
const SURF_RIM = [[-6, 3], [-20, 9.1], [-39, 19], [-61, 34.4], [-72, 49.8], [-73, 62.4], [-67, 73.3], [-46, 89.6], [-16, 101.4], [8, 105], [26, 105], [45, 100.5], [61, 92.3], [72, 77.8], [73, 61.5], [66, 45.2], [51, 26.2], [33, 10.9], [14, 3]];
const surfS = valve(SURF_RIM, [0.7, 0.03]);

// からの 1まいの 外がわ。side = 1 てまえ・-1 むこう
function surfValve(ctx, place, seed, side) {
  const rnd = seeded(seed);
  const at = (q, f, k = 1) => place(surfS(q, f, k));
  // こちらを むいて いる ところだけに 線や かけらを 描く（うらがわの 線が すけると、てっぺんが らくがきに なる）。さきに あらい ますめで しらべておく
  const face = steps(0, 3, 18).map((q) => steps(0, 1, 30).map((f) => normalOf(at, q, f, side)[2] > 0.03));
  const seen = (q, f) => (side < 0 || f < 0.9 || q > 1) && face[Math.min(18, Math.round(q * 6))][Math.round(f * 30)];
  const qOf = (s) => (-0.7 + Math.sqrt(0.49 - 0.12 * Math.log(s))) / 0.06; // 大きさ s（ふち = 1）の 輪の q
  const lip = steps(0, 1, 90).map((f) => at(0, f));
  const all = steps(0, 2.8, 18).map((q) => steps(0, 1, 40).map((f) => at(q, f)));
  const body = [lip, hull(all.slice(1).flat())];
  fillAll(ctx, body, null, '#33261d', 1.5);
  const out = hull([...lip, ...all.flat()]);
  const [x0, y0] = at(1.05, 0.36);
  fillAll(ctx, body.slice(0, 1), '#f4f1ea');
  fillAll(ctx, body.slice(1), rgrad(ctx, x0, y0, 105, ['#ffffff', '#fbfaf6', '#eeebe3', '#d6d0c6', '#b4aca2']));
  ctx.save();
  ctx.beginPath();
  poly(ctx, out);
  ctx.closePath();
  ctx.clip();
  // 輪に そった 細長い かけら: s = 輪の 大きさ、f0〜f1、h = はば（s で）
  const flake = (s, f0, f1, h, rough = 0.35) => {
    const n = Math.max(3, Math.round((f1 - f0) * 60));
    const fs = steps(f0, f1, n);
    const w = fs.map((_, j) => (j === 0 || j === n ? 0.08 : 1 - rough * rnd()));
    return [...fs.map((f, j) => at(qOf(clamp(s + h * w[j], 0.02, 1)), f)), ...fs.map((f, j) => at(qOf(clamp(s - h * w[j], 0.02, 1)), f)).reverse()];
  };
  // こげちゃの かわ: ふちへ ちかいほど おおい。前後の ななめの ふちでは てっぺんの ちかくまで のこる（01・03・12）
  const start = (f) => 0.63 - 0.16 * clamp((0.2 - f) / 0.2) - 0.06 * clamp((f - 0.7) / 0.16) + 0.03 * Math.sin(f * 17) - (side < 0 ? 0.2 : 0) * clamp((0.1 - f) / 0.07);
  const skin = [[], [], []];
  const fs = steps(0, 1, 110).filter((f) => side < 0 || (f > 0.09 && f < 0.79)); // てまえの からの せなかの ふちは むこうへ まわりこむので ぬらない（白い ところに ぼうが のって 見えた）
  // すきま なく おおう ところ（ふちの がわ）
  const cover = [...fs.map((f) => at(0, f)), ...fs.map((f) => at(qOf(clamp(start(f) + 0.1 + 0.02 * Math.sin(f * 43) + 0.012 * Math.sin(f * 131) + rnd() * 0.012, 0, 1)), f)).reverse()];
  const [a, b] = [at(qOf(0.62), 0.45), at(0, 0.45)];
  fillAll(ctx, [cover], lgrad(ctx, a[0], a[1], b[0], b[1], ['#6b513b', '#4c382b', '#3f2f28', '#54402f', '#8a6c44']));
  for (let i = 0; i < (side < 0 ? 80 : 330); i++) {
    const f0 = side < 0 ? rnd() * 0.96 : 0.1 + rnd() * 0.8;
    const f1 = Math.min(1, f0 + 0.02 + rnd() * rnd() * 0.22);
    const s0 = start((f0 + f1) / 2);
    const s = s0 + 0.13 - rnd() * rnd() * 0.3;
    if (s < 0.2 || ![f0, (f0 + f1) / 2, f1].every((f) => seen(qOf(Math.min(1, s)), f))) continue;
    skin[i % 3].push(flake(s, f0, f1, 0.0012 + rnd() * rnd() * (s > s0 ? 0.011 : 0.005)));
  }
  ['#4a382c', '#6e5138', '#8c6a46'].forEach((c, i) => fillAll(ctx, skin[i], c));
  // かわが うすく むけて 白い からが のぞく ところ（輪に そって）
  const bare = [];
  for (let i = 0; i < 46; i++) {
    const f0 = 0.1 + rnd() * 0.85;
    const f1 = Math.min(1, f0 + 0.02 + rnd() * rnd() * 0.16);
    const s0 = start((f0 + f1) / 2);
    if (seen(0.3, f0) && seen(0.3, f1)) bare.push(flake(s0 + 0.08 + rnd() * rnd() * 0.24, f0, f1, 0.001 + rnd() * 0.003));
  }
  fillAll(ctx, bare, 'rgba(232,226,214,0.85)');
  // わの すじ（そだった あと）: かわの 上は くらく、白い ところは うすい 灰いろ
  for (const [n, sa, sb, c, w] of [[52, 0.62, 0.995, 'rgba(24,16,12,0.34)', 0.5], [30, 0.62, 0.99, 'rgba(206,176,132,0.3)', 0.45], [40, 0.14, 0.66, 'rgba(120,112,108,0.3)', 0.4], [20, 0.16, 0.66, 'rgba(255,255,255,0.7)', 0.5]]) {
    ctx.beginPath();
    for (let i = 0; i < n; i += side < 0 ? 2 : 1) { // むこうの からは ほとんど かくれるので 半分
      const s = sa + ((i + rnd() * 0.8) / n) * (sb - sa);
      const f0 = rnd() < 0.5 ? 0.08 : 0.08 + rnd() * 0.36;
      const line = steps(f0, Math.min(1, f0 + 0.5 + rnd() * 0.6), 19).map((f) => (seen(qOf(s), f) ? at(qOf(s), f) : null));
      line.forEach((p, j) => { // となりも 見えて いる 点だけ つなぐ（1つだけの きれはしは、まるみの むこうに ごみの ような 線を のこす）
        if (p && line[j + 1] && line[j + 2]) {
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(line[j + 1][0], line[j + 1][1]);
        }
      });
    }
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  // てっぺん: すれて 青じろい（03・12）
  const [ux, uy] = at(2.1, 0.5);
  ctx.fillStyle = rgrad(ctx, ux, uy, 26, ['rgba(176,192,210,0.6)', 'rgba(188,202,218,0.32)', 'rgba(200,212,226,0)']);
  ctx.fillRect(ux - 30, uy - 30, 60, 60);
  // まるみ
  ctx.fillStyle = rgrad(ctx, x0, y0, 108, ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.06)', 'rgba(40,26,18,0)', 'rgba(40,26,18,0.12)', 'rgba(30,18,12,0.42)']);
  ctx.fillRect(-150, -150, 300, 300);
  ctx.restore();
}

// あし（ひらたい おのの はの ような 厚い にく）。すきまの おくから はば広く 出て、先は まるく とがり すなへ むかう。
// 太さの かわらない 円い ぼうに すると ソーセージや ゆびに 見えたので、つけねの はばを 長さと 同じ くらいに して、たいらな よこの 面と うすい へりを 見せる。
// 見える 長さは からの 長さの 4分の1 くらい。先は 灰むらさき、つけねは 白っぽい
function surfFoot(ctx) {
  const top = resample([[-44, 13], [-57, 16], [-69, 22.6], [-78.6, 32.6], [-85, 43.6], [-88.8, 53.6], [-89.2, 61.4]], 34);
  const low = resample([[-20, 44], [-36, 50.4], [-50, 55], [-62, 59.8], [-73, 64.4], [-82, 66.6], [-88.2, 64.8]], 34);
  const at = (i, v) => [mixNum(top[i][0], low[i][0], v), mixNum(top[i][1], low[i][1], v)]; // v = 0（上の へり）〜 1（下の へり）
  const row = (v, i0 = 0, i1 = 33) => steps(i0, i1, i1 - i0).map((i) => at(i, typeof v === 'number' ? v : v(i / 33)));
  const pts = [...top, ...low.slice().reverse()];
  fillAll(ctx, [pts], lgrad(ctx, -46, 32, -88, 64, ['#f5ebdf', '#f1e3d8', '#e4d3cd', '#c4b1b8', '#998596', '#735f75', '#5b4a60']), '#4c3d4e', 0.8);
  within(ctx, pts, () => {
    // 下の へりへ むかう かげと、からの すきまの かげ
    for (let i = 0; i < 18; i++) stroke(ctx, row(1.04 - i * 0.012), 'rgba(44,28,46,0.04)', 11 - i * 0.55);
    for (let i = 0; i < 12; i++) stroke(ctx, [[-60, 14], [-50, 30], [-36, 44], [-22, 52]], 'rgba(60,36,28,0.05)', 22 - i * 1.5);
    // 上の うすい へり（あつみ）: ほそい あかるい おびと、その 下の うすい かげ
    for (let i = 0; i < 6; i++) stroke(ctx, row((t) => 0.12 + 0.05 * t, 3, 32), 'rgba(52,32,54,0.045)', 3.4 - i * 0.5);
    for (let i = 0; i < 6; i++) stroke(ctx, row((t) => 0.045 + 0.03 * t, 2, 32), 'rgba(255,248,250,0.09)', 2.4 - i * 0.35);
    // 先へ むかう ゆるい すじ（きん肉）
    const rnd = seeded(31);
    for (let i = 0; i < 9; i++) {
      const [v, w, i0] = [0.24 + i * 0.08, rnd() * 6, 4 + Math.round(rnd() * 12)];
      stroke(ctx, row((t) => v + 0.02 * Math.sin(t * 7 + w), i0, Math.min(31, i0 + 9 + Math.round(rnd() * 12))), i % 3 ? `rgba(66,42,70,${0.05 + rnd() * 0.06})` : 'rgba(255,250,250,0.14)', 0.7 + rnd() * 0.6);
    }
    // ぬれた 光は ひろく うすく
    for (let i = 0; i < 8; i++) stroke(ctx, row(0.3, 8 + i, 24 - i), 'rgba(255,255,255,0.04)', 8 - i * 0.8);
  });
}

const surfClam = {
  group: 'bivalve', level: 2, similar: ['arkShell', 'mussel', 'manilaclam'],
  box: [-95, -67, 68, 75],
  draw(ctx) {
    const [yaw, pitch, roll, open] = [22, 8, 12, 12];
    const cam = camera([4, 49, 0], yaw, pitch, roll);
    const [cs, sn] = [Math.cos(open * RAD), Math.sin(open * RAD)];
    const near = ([x, y, z]) => cam([x, y * cs - z * sn, y * sn + z * cs]);
    // すな（ひくく うすく。からの 下と あしの 先だけ）
    const sand = [[-93, 67], [-86, 63.4], [-74, 61], [-50, 58], [-10, 56.6], [30, 57.4], [54, 61], [66, 66], [48, 70.4], [10, 72.4], [-40, 72], [-74, 70.8], [-87, 69]];
    shape(ctx, sand, vgrad(ctx, 60, 74, ['#e9dcc0', '#dccaa6', '#cbb68e']));
    within(ctx, sand, () => {
      const rnd = seeded(12);
      const grain = Array.from({ length: 150 }, () => ell(-90 + rnd() * 154, 61 + rnd() * 12, 0.3 + rnd() * 0.35, 0.3, 5));
      fillAll(ctx, grain.slice(0, 90), 'rgba(132,104,66,0.5)');
      fillAll(ctx, grain.slice(90), 'rgba(255,252,240,0.8)');
      ctx.fillStyle = rgrad(ctx, 0, 0, 62, ['rgba(80,58,34,0.5)', 'rgba(80,58,34,0.25)', 'rgba(80,58,34,0)']);
      ctx.save();
      ctx.translate(2, 66);
      ctx.scale(1, 0.12);
      ctx.fillRect(-70, -70, 140, 140);
      ctx.restore();
    });
    const far = ([x, y, z]) => cam([x, y * cs - z * sn, -y * sn - z * cs]);
    surfValve(ctx, far, 8, -1);
    // むこうの からの うちがわ（すきまから 見える）: しろい ふち → 外とう膜の ふち → くらい おく
    const C = [2, 60];
    const loop = (k, z) => steps(0, 1, 80).map((f) => { const [x, y] = surfS(0, f); return far([C[0] + (x - C[0]) * k, C[1] + (y - C[1]) * k, z]); });
    fillAll(ctx, [loop(1, 0)], '#e9dfcd', '#33261d', 0.8);
    for (let i = 0; i <= 14; i++) fillAll(ctx, [loop(0.965 - i * 0.012, i * 0.5)], css(i < 8 ? mix3([226, 206, 176], [196, 166, 136], i / 8) : mix3([150, 116, 96], [58, 42, 38], (i - 8) / 6)));
    surfFoot(ctx);
    surfValve(ctx, near, 9, 1);
  },
};

// ---------- バイガイ ----------
// 写真（01・03・09・13・14）を 見て、09・13・14で はかった 比（からの 高さ = 1）:
//   はば 0.58、てっぺんから さいごの ぬいめまで（とがった ところの 高さ）左右の まんなかで 0.31〜0.36・高い がわで 0.37〜0.45、まきは 1まわりで 1.87ばい、
//   まだらは 1まわりに 11こ くらい、まるい 点の さしわたしは はばの 0.035〜0.055 → 絵も 0.60・0.36（高い がわ 0.41）・1.87ばい・11こ・0.03〜0.055
// 生きて はって いる ところ: からは てっぺんを うしろ上へ むけて せおい、からの 前の みぞから 水を すう くだを 上げる（くだと 目の 位置で カタツムリと 見分ける）
const IV_W = 1.87; // 1まわりで 大きくなる わりあい
// まきの 切り口（[軸からの きょり, てっぺんからの 高さ]。からの 高さ 100）
// 上の まき: 上の ぬいめ → 下の ぬいめ（ちょうど IV_W ばい。だから すきまなく つながる）。ぬいめの すぐ 下で 肩が はりだすので、まきの さかいが みぞに 見える（03・09）
const IV_UP = [[22, 58], [30, 59.8], [36.8, 66.6], [41.2, 76.6], [43.2, 87.6], [43, 98.6], [41.1, 108.5]];
// さいごの まき（まん中 n = -0.5 での すがた）: ぬいめ → いちばん ふくらむ ところ → そこの とがり
const IV_LAST = [[16.1, 42.4], [21, 43.4], [25.6, 47.8], [28.6, 54.8], [29.8, 62.6], [29.4, 70.4], [27.2, 78.2], [22.8, 85.6], [16.8, 92], [10.4, 97], [5, 100]];
const cut = (list, v) => {
  const n = list.length - 1;
  const k = clamp(v) * n;
  const i = Math.min(n - 1, Math.floor(k));
  const g = k - i;
  const [p0, p1, p2, p3] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(n, i + 2)]];
  return [0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * g + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * g * g + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * g * g * g));
};
const cutLength = (list) => list.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - list[i][0], p[1] - list[i][1]), 0);
const [IV_LEN_UP, IV_LEN_LAST] = [cutLength(IV_UP), cutLength(IV_LAST)];
// n = まき数（0 = 口、-1 = その 1まわり 前 …）、v = 切り口に そった 位置（0 = 上の ぬいめ）
function ivoryAt(n, v) {
  const s = IV_W ** n;
  if (n < -1) return cut(IV_UP, v).map((c) => c * s);
  const low = clamp(v / 0.55);
  const m = (s / IV_W ** -0.5) * (1 - low) + (1 + 0.16 * (n + 0.5)) * low; // 口の がわの そこは 1つの とがりに あつまる
  return cut(IV_LAST, v).map((c, j) => c * (j ? mixNum(m, 1, low * v) : m));
}

// やわらかい からだ（あし・あたま・しょっかく・水を すう くだ）。クリームいろに こまかい くろっぽい つぶ。
// 生きた 写真は ないので、エゾバイの なかまの つくりの とおりに: うすく ひろい あしが あたまより 前へ 出て、小さい 目は しょっかくの つけね
// （あたまを あしと 1つの くさび形に すると、きょうりゅうや カタツムリの かおに 見えた）
const IV_EDGE = 'rgba(128,96,68,0.95)';
const IV_SKIN = ['#fff9ee', '#f1e3cb', '#d3bb97'];
function ivorySpeck(ctx, pts, seed, count, al, box = bbox(pts)) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = box;
  within(ctx, pts, () => fillAll(ctx, Array.from({ length: count }, () => { const r = 0.2 + rnd() * rnd() * 0.75; return ell(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), r * 1.25, r, r > 0.4 ? 14 : 7); }), `rgba(84,60,46,${al})`));
}
// 先の ほそい くだ・しょっかく
function ivoryTube(ctx, spine, widths, stops, count, seed) {
  const { up, down, c } = snake(spine, widths, 30);
  const [e, e1, wide] = [c[29], c[27], widths[widths.length - 1] / 2];
  const dir = Math.atan2(e[1] - e1[1], e[0] - e1[0]);
  // 先は 半円で とじる（2点で とじると、切りおとした ように かどが 出た）
  const outline = [...up, ...steps(-PI / 2, PI / 2, 8).slice(1, 8).map((a) => [e[0] + Math.cos(dir + a) * wide, e[1] + Math.sin(dir + a) * wide]), ...down.reverse()];
  const [p, q] = [c[14], c[16]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [nx, ny] = [(-(q[1] - p[1]) / l) * widths[0] * 0.5, ((q[0] - p[0]) / l) * widths[0] * 0.5];
  fillAll(ctx, [resample([...outline, outline[0]], 90)], lgrad(ctx, p[0] + nx, p[1] + ny, p[0] - nx, p[1] - ny, stops));
  ivorySpeck(ctx, outline, seed, count, 0.5);
  stroke(ctx, outline, IV_EDGE, 0.6); // つけねは とじない（とじると、あたまとの さかいに わの すじが のこる）
  return c;
}
function ivoryBody(ctx) {
  // むこうの しょっかく
  ivoryTube(ctx, [[-50, 15], [-58, 9.6], [-66, 6], [-76, 4.6]], [4, 3, 2, 0.9], IV_SKIN.slice().reverse(), 14, 3);
  // あし: 前は ひろく まるい へり、うしろへ うすく ひくく のびる（高く すると ナメクジに 見える）
  const foot = [[-81, 29.6], [-79.4, 26.6], [-74, 25], [-66, 24], [-57, 21.6], [-46, 14], [-36, 10], [-10, 9], [10, 13], [27, 19.4], [41, 24], [55, 27.4], [67.6, 30], [68.6, 31.4], [56, 31.9], [40, 32.2], [22, 32], [2, 32.5], [-20, 32.2], [-42, 32.6], [-62, 32.2], [-76, 32.2], [-80.4, 31.4]];
  shape(ctx, foot, vgrad(ctx, 6, 33, ['#a98a66', '#d6c0a0', '#f3e6d0', '#f0e1c8', '#cdb48e']), IV_EDGE, 0.7);
  ivorySpeck(ctx, foot, 52, 360, 0.42, [-80, 10, 68, 32]);
  within(ctx, foot, () => {
    // からの かげ と、じめんに つく うすい へり（まっすぐな 線を ひくと 口に 見えたので、うすい ひだだけに する）
    for (let i = 0; i < 10; i++) stroke(ctx, [[-44, 7], [-20, 13 - i * 0.32], [12, 14.4 - i * 0.32], [36, 14]], 'rgba(92,60,36,0.078)', 18 - i * 1.6);
    for (let i = 0; i < 8; i++) stroke(ctx, [[-82, 32], [-40, 33], [20, 33], [70, 32]], 'rgba(120,86,56,0.06)', 7 - i * 0.7);
    const rnd = seeded(8);
    for (let i = 0; i < 30; i++) { const x = -77 + i * 4.8 + rnd() * 2; stroke(ctx, [[x, 27.4 + rnd() * 1.6], [x + 0.7, 29.6], [x + 0.3, 32]], `rgba(140,106,74,${0.1 + rnd() * 0.16})`, 0.5); }
  });
  // あたま: あしの 上に のる 小さな まるい ふくらみ。うしろは あしに とけこむ
  const head = [[-32, 10], [-42, 10.4], [-50, 11.6], [-57, 14], [-61, 17.4], [-61.4, 21], [-58, 23.8], [-51, 25], [-42, 25], [-32, 24]];
  shape(ctx, head, lgrad(ctx, -60, 0, -34, 0, ['rgba(247,236,217,1)', 'rgba(243,230,208,1)', 'rgba(228,210,182,0.7)', 'rgba(214,194,164,0)']));
  within(ctx, head, () => {
    for (let i = 0; i < 9; i++) stroke(ctx, [[-63, 20], [-58, 24.6], [-48, 26], [-38, 26]], 'rgba(112,78,50,0.045)', 6.4 - i * 0.6);
  });
  // あたまの ふちの 線は、うしろへ だんだん うすく きえる（とちゅうで ぷつんと 切ると、かきかけに 見えた）
  stroke(ctx, [[-40, 10], [-45, 10.6], [-51, 11.8], [-57, 14], [-61, 17.4], [-61.4, 21], [-58, 23.8], [-52, 24.9], [-45, 25.1], [-38, 24.6], [-30, 23.4]], hgrad(ctx, -54, -31, [IV_EDGE, 'rgba(128,96,68,0.6)', 'rgba(128,96,68,0)']), 0.6);
  ivorySpeck(ctx, head, 21, 80, 0.45);
  // 手前の しょっかくと 目（つけねの そとがわの 小さい ふくらみに くろい 点。カタツムリの ように 先には つかない）
  ivoryTube(ctx, [[-53, 16.6], [-61, 13.2], [-69, 11.4], [-79.4, 11.6]], [5.4, 3.9, 2.4, 0.9], IV_SKIN, 22, 14);
  within(ctx, head, () => {
    ctx.fillStyle = rgrad(ctx, -51.5, 17, 7, ['rgba(243,230,208,1)', 'rgba(243,230,208,0.95)', 'rgba(243,230,208,0)']); // つけねを あたまに とけこませる
    ctx.fillRect(-59, 9, 15, 15);
  });
  disc(ctx, -57, 17.4, 1.1, '#2a1e18');
}

// からの 前の はし: みぞ（水を すう くだの 出口）。くだは みぞの おくから 出て 上へ のびる（09・13）
function ivorySpout(ctx) {
  // くらい おく → くだ → てまえの ふち の 順に 重ねると、くだが からの 中から 出て 見える
  fillAll(ctx, [[[-33.6, -8], [-38.6, -6], [-40, -2], [-39.6, 3], [-37.6, 7.4], [-33.6, 8]]], '#5d4030');
  // くだは みじかめに して、上へ むかって 1つの むきに まがる（長くして 先を 前へ たおすと、くびと あたまに 見えた）。先へ ゆるく 細くなる
  const c = ivoryTube(ctx, [[-33, 0.8], [-41, 0.9], [-49, -1.6], [-55.4, -7], [-59.4, -14.4], [-60.8, -22.4], [-59.8, -29.4]], [7.4, 7.8, 7.4, 6.8, 6, 5, 3.6], IV_SKIN, 90, 6);
  const horn = [[-22, -13], [-32, -13.6], [-37, -11], [-40, -7.4], [-40.4, -5.6], [-38.2, -4.6], [-36.3, -1.8], [-36, 2], [-37.2, 5], [-39.4, 7], [-39, 8.4], [-34, 10.4], [-26, 12.6], [-20, 12], [-18, -4]];
  shape(ctx, horn, lgrad(ctx, -40, 0, -23, 2, ['rgba(252,243,229,1)', 'rgba(249,236,218,1)', 'rgba(246,230,210,1)', 'rgba(244,226,204,0.55)', 'rgba(242,222,198,0)']));
  // からの もようを ふちまで つづける
  for (const [k, al] of [[1.18, 0.16], [1.1, 0.22], [1.02, 0.3], [0.94, 0.36], [0.86, 0.4]]) {
    fillAll(ctx, [[-34.6, -9.4, 1.5, 1.2], [-37.6, -7.4, 1, 0.8], [-31.4, -6, 1.3, 1.1], [-33, -2.4, 1.2, 1], [-30.4, 0.4, 1.4, 1.2], [-33.4, 2.8, 1.1, 1], [-31.2, 6.4, 2.6, 1.5], [-36, 7.6, 1.5, 0.8]].map(([x, y, rx, ry]) => ell(x, y, rx * k, ry * k, 14, -0.5)), `rgba(164,92,46,${al})`);
  }
  stroke(ctx, horn.slice(2, 12), '#5a4030', 0.6);
  stroke(ctx, horn.slice(3, 10).map(([x, y]) => [x + 1.1, y]), 'rgba(255,253,246,0.95)', 1);
  // くだは うすい まくを まるめた もの: あわせめの ほそい すきまが 先へ むかって すこし ひらく。先は やわらかく とじる
  // （まるい 切り口を 見せると、ホースや ゾウの はなに 見えた）
  const side = (i, d) => { const [a, b] = [c[i - 1], c[Math.min(29, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [c[i][0] + ((b[1] - a[1]) / l) * d, c[i][1] - ((b[0] - a[0]) / l) * d]; };
  const fold = steps(13, 28, 15);
  for (let i = 0; i < 6; i++) { // すきまの まわりの やわらかい かげ
    const w = 0.16 + i * 0.2;
    fillAll(ctx, [[...fold.map((k) => side(k, -0.5 - w * Math.sin(((k - 13) / 15) * 2.7))), ...fold.map((k) => side(k, -0.5 + w * Math.sin(((k - 13) / 15) * 2.7))).reverse()]], 'rgba(120,84,58,0.13)');
  }
}


const ivoryShell = {
  group: 'snail', level: 3, similar: ['turban', 'cowrie', 'tritonTrumpet'],
  box: [-83, -63, 75, 35],
  draw(ctx) {
    const [tilt, pitch, size] = [28, 10, 1.25];
    const rnd = seeded(41);
    const cam = camera([0, 0, 0], 0, pitch, 0);
    const [ct, st] = [Math.cos(tilt * RAD), Math.sin(tilt * RAD)];
    const END = -20 * RAD; // 口の ふちの むき（0 = ま下）
    const apex = [74, -58];
    const at = (n, v) => {
      const [r, z] = ivoryAt(n, v);
      const a = END + n * PI * 2;
      const [c, d] = [r * Math.cos(a) * size, r * Math.sin(a) * size];
      const p = cam([-ct * z * size + st * c, st * z * size + ct * c, d]);
      return [apex[0] + p[0], apex[1] + p[1], p[2]];
    };
    const tone = (n) => clamp(0.46 + 0.6 * dot(n, LIGHT));
    const GROUND = [[0, [176, 142, 116]], [0.35, [224, 198, 170]], [0.62, [246, 232, 214]], [0.85, [255, 249, 238]], [1, [255, 254, 251]]];
    ivoryBody(ctx);
    // もようの 1つ: まんなか c と まわりの 点。ふちだけを ほそく ぼかす（09・13 の まだらは ふちが くっきりして、ほんの すこし にじむ）。
    // はば band の 中で SOFT_N だん 重ねる。大きさの わりあいで ひろげると、大きい まだらほど だんが ひらいて、りんかくが なんぼんも 見えた
    const SOFT_N = 5;
    const reachOf = (i) => { const t = (i + 0.7) / SOFT_N; return 0.93 * t * t * (3 - 2 * t); }; // i だん 重ねた あとの こさ
    const SOFT = Array.from({ length: SOFT_N }, (_, i) => (i ? (reachOf(i) - reachOf(i - 1)) / (1 - reachOf(i - 1)) : reachOf(0)));
    let layers = [];
    const away = (n) => Math.sin(END + n * PI * 2) < -0.3; // あきらかに うらがわ（計算を はぶく）
    // a・b = まきに そった 半分の 長さ・切り口に そった 半分の 長さ（からの 高さ = 100 の ものさし）
    const span = (n, v, a, b) => [a / (2 * PI * Math.max(3, ivoryAt(n, v)[0])), b / (n < -1 ? IV_LEN_UP * IV_W ** n : IV_LEN_LAST)];
    // 小さい 点は まんなかの 3だんだけ（数が 多いので。にじみも 点に あわせて ほそく なる）
    const put = (c, pts, few = false) => {
      const r = pts.reduce((q, p) => q + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / pts.length;
      const band = Math.min(0.45, r * 0.24) / r;
      layers.forEach((l, i) => { if (few && (i === 0 || i === SOFT_N - 1)) return; const k = 1 + band * (1 - (2 * i) / (SOFT_N - 1)); l.push(pts.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k])); });
    };
    // まるい 点: 面の 上の まる（たて・よこの 2本の うでだけ 計算する。数が 多いので）
    const dot3 = (n, v, a, b) => {
      if (away(n)) return;
      const [hn, hv] = span(n, v, a, b);
      const c = at(n, v);
      const [p, q] = [at(n + hn, v), at(n, Math.min(1, v + hv))];
      const [u, w] = [[p[0] - c[0], p[1] - c[1], p[2] - c[2]], [q[0] - c[0], q[1] - c[1], q[2] - c[2]]];
      if (cross(u, w)[2] > -0.05) return;
      const [k1, k2] = [rnd() * 0.12, rnd() * 6];
      put(c, steps(0, PI * 2, 13).slice(1).map((t) => { const e = 1 + k1 * Math.sin(t * 2 + k2); return [c[0] + (u[0] * Math.cos(t) + w[0] * Math.sin(t)) * e, c[1] + (u[1] * Math.cos(t) + w[1] * Math.sin(t)) * e]; }), true);
    };
    // まだら: ふちが なみうち、すこし まがった ふぞろいな 形（かくばった 形に そろえると、キリンの あみめに 見えた）
    const blot = (n, v, a, b, { lean = 0, bend = 0, rough = 0.16 } = {}) => {
      if (away(n) || normalOf(at, n, v, -1)[2] < 0.02) return;
      const [hn, hv] = span(n, v, a * 1.16, b * 1.16);
      const [w1, w2, w3] = [rnd() * 7, rnd() * 7, rnd() * 7];
      put(at(n, v), steps(0, PI * 2, 26).slice(1).map((t) => {
        const [c, d] = [Math.cos(t), Math.sin(t)];
        const e = 1 + rough * (Math.sin(t * 2 + w1) + 0.45 * Math.sin(t * 3 + w2) + 0.4 * Math.sin(t * 4 + w3) + 0.12 * Math.sin(t * 7 + w1));
        return at(n + e * hn * (c + d * lean + d * d * bend), clamp(v + d * e * hv, 0.004, 1));
      }));
    };
    for (let w = -6; w <= 0; w++) {
      const big = w === 0;
      const us = steps(w - 0.956, w - 0.432, big ? 16 : w > -3 ? 10 : 7); // こちらを むいた 半分だけ（うらまで 計算すると、ぬいめの はしに とげの ような きれはしが 出た）
      const vs = steps(0, 1, big ? 24 : w > -3 ? 13 : 6);
      const faces = mesh(at, us, vs, (n) => css(ramp(GROUND, tone(n))), -1);
      const out = hull(faces.flatMap((q) => q.p));
      fillAll(ctx, faces.filter((q) => q.edge).map((q) => q.p), null, '#5a4030', 1.3); // りんかくの 線（はしの ますの まわりだけ。あとで 上から ぬる）
      paint(ctx, faces);
      layers = SOFT.map(() => []);
      const s = IV_W ** Math.min(0, w + 1); // 上の まきは もようも 小さい
      const each = (count, fn, off = 0) => { for (let i = 0; i < count; i++) fn(w - 1 + (i + 0.5 + off + (rnd() - 0.5) * 0.4) / count); };
      if (big) {
        // 03・09・13: ぬいめの すぐ 下に 大きい まだら（あいだに 白い ほのおの 形が のこる）→ まるい 点が 4〜5れつ → まんなかに となりと つながった まだら → 点 → そこの まだら
        each(11, (n) => blot(n, 0.115 + rnd() * 0.025, 2.9 + rnd() * 1.1, 5.4 + rnd() * 2.2, { lean: -0.6 - rnd() * 0.4, bend: 0.6 }));
        [0.235, 0.29, 0.343, 0.396, 0.446].forEach((v, j) => each(40, (n) => { if (rnd() < 0.93) dot3(n, v + (rnd() - 0.5) * 0.02, 1.0 + rnd() * 0.75, 1.0 + rnd() * 0.65); }, (j % 2) * 0.5));
        each(11, (n) => {
          const v = 0.55 + (rnd() - 0.5) * 0.05;
          blot(n, v, 4.4 + rnd() * 2.6, 3 + rnd() * 2.2, { lean: 0.35, rough: 0.2 });
          if (rnd() < 0.6) blot(n + 0.045, v + (rnd() - 0.4) * 0.06, 4.4, 1.5 + rnd() * 1.3, { rough: 0.24 }); // となりと つながる
          if (rnd() < 0.5) blot(n + 0.012, v + 0.08, 1.6 + rnd(), 3.4 + rnd() * 2, { lean: 0.4, rough: 0.24 }); // 下へ ながれる
        });
        [0.645, 0.695, 0.745].forEach((v, j) => each(34, (n) => { if (rnd() < 0.82) dot3(n, v + (rnd() - 0.5) * 0.02, 0.9 + rnd() * 0.7, 1.0 + rnd() * 0.8); }, (j % 2) * 0.5));
        each(9, (n) => blot(n, 0.83 + rnd() * 0.04, 4 + rnd() * 2, 3.4 + rnd() * 2, { lean: 0.5, rough: 0.22 }));
      } else if (w > -5) {
        each(10, (n) => blot(n, 0.24, (2.1 + rnd() * 0.8) * s, (3 + rnd() * 0.9) * s, { lean: -0.3, bend: 0.4 }));
        if (w > -4) [0.5, 0.63, 0.76, 0.89].forEach((v, j) => each(w > -2 ? 30 : 22, (n) => dot3(n, v + (rnd() - 0.5) * 0.03, (0.72 + rnd() * 0.4) * s, (0.72 + rnd() * 0.36) * s), (j % 2) * 0.5));
      }
      ctx.save();
      ctx.beginPath();
      poly(ctx, out);
      ctx.clip();
      layers.forEach((l, i) => { ctx.globalAlpha = SOFT[i]; fillAll(ctx, l, '#a45c2e'); });
      ctx.globalAlpha = 1;
      // まるみの かげ: 軸に 直角な むきに 左上が あかるく 右下が くらい（もようの 上から まとめて かけると、点ごとに 色を かえなくて すむ）
      const mz = ivoryAt(w - 0.5, 0.5)[1] * size;
      const wide = (big ? 31 : 43 * IV_W ** (w - 0.5)) * size;
      const [cx, cy] = [apex[0] - ct * mz, apex[1] + st * mz];
      const [x0, y0, x1, y1] = bbox(out);
      ctx.fillStyle = lgrad(ctx, cx - st * wide, cy - ct * wide, cx + st * wide, cy + ct * wide, ['rgba(255,226,190,0.16)', 'rgba(255,240,220,0.08)', 'rgba(84,42,22,0)', 'rgba(84,42,22,0.1)', 'rgba(74,36,20,0.28)', 'rgba(56,28,16,0.54)', 'rgba(84,48,30,0.5)']);
      ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
      ctx.restore();
      // ぬいめ: ほそい みぞの かげと、その すぐ 下の 白い ふち
      const seen = steps(w - 1, w, 44).map((n) => normalOf(at, n, 0.03, -1)[2] > 0.02);
      const seam = (v) => { // 見えて いる ところだけ（いちばん 長い つづき）
        let best = [];
        let run = [];
        steps(w - 1, w, 44).forEach((n, i) => {
          run = seen[i] ? [...run, at(n, v)] : [];
          if (run.length > best.length) best = run;
        });
        // ふちを まわりこんだ 先（かぎの ように まがる ところ）は 切る
        const low = best.map(([x, y]) => st * x + ct * y);
        const [i0, i1] = [low.indexOf(Math.min(...low)), low.indexOf(Math.max(...low))];
        return best.slice(Math.min(i0, i1), Math.max(i0, i1) + 1);
      };
      const [line, rim] = [seam(0.004), seam(big ? 0.022 : 0.06)];
      if (line.length > 2) {
        stroke(ctx, rim, 'rgba(255,252,244,0.75)', big ? 1.6 : 0.7);
        stroke(ctx, line, 'rgba(84,54,36,0.75)', big ? 0.9 : 0.6);
      }
    }
    // そだった あとの ほそい 線（切り口の むき。09・14）
    ctx.beginPath();
    for (let i = 0; i < 26; i++) {
      const n = -0.93 + (i + rnd() * 0.8) * 0.019;
      const v0 = rnd() * 0.5;
      steps(v0, v0 + 0.2 + rnd() * 0.3, 10).forEach((v, j) => ctx[j ? 'lineTo' : 'moveTo'](...at(n, v).slice(0, 2)));
    }
    ctx.strokeStyle = 'rgba(120,84,56,0.18)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
    // 口の ふち: あしに のる ところに うすい へりが 見える（04・06・09）
    const vs = steps(0.42, 1, 22);
    const brim = [...vs.map((v) => at(-0.03 * Math.min(1, (v - 0.42) / 0.2) ** 0.7, v)), ...vs.map((v) => at(0, v)).reverse()];
    fillAll(ctx, [brim], lgrad(ctx, -30, 0, 30, 0, ['#fbf1e0', '#efdcc4', '#c9ab8c']), '#6b4a36', 0.45);
    ivorySpout(ctx);
    // つやの 光
    const shine = (n0, n1, v0, v1, h) => { const ks = steps(0, 1, 14); const p = (k, d) => at(n0 + (n1 - n0) * k + d * h * Math.sin(k * PI), v0 + (v1 - v0) * k); return [...ks.map((k) => p(k, -1)), ...ks.map((k) => p(k, 1)).reverse()]; };
    // ながさも だんごとに かえる（そろえると、はしが しろい くさびの ように とがって まだらの 上に 見えた）
    for (let i = 1; i <= 12; i++) fillAll(ctx, [shine(-0.57, -0.565, 0.29 - 0.0145 * i, 0.48 + 0.0145 * i, 0.0039 * i)], 'rgba(255,255,255,0.058)');
  },
};

export const SPECIES = { arkShell, surfClam, ivoryShell };
export const MARK_POINTS = {
  // [2] しろい 地が 広く 見える ところ、[3] 下の ふち
  arkShell: [[-28, 4, -1], [66, 14, 1], [12, -26, 1], [-10, 55, -1]],
  surfClam: [[26, 14, 1], [18, -52, 1], [38, -22, 1], [-79, 50, -1]],
  ivoryShell: [[5, -3, 1], [25, -20, 1], [-7, -41, -1], [69, -53.6, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// あけた ところ: 外がわの すじ・かわは ほとんど 見えないので、ふちの ギザギザだけ
arkShell.alt = { ...arkShellOpen, marks: [[3, 81.5, -34, 1]] };
