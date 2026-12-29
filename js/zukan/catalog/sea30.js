// catalog/sea30.js — うみの ずかん画（v0.57.0 で 足した 21種の うち 3種: アカガイ・ホッキガイ・バイガイ）。
// きまりは catalog/sea.js の 先頭。
// - 3種とも 写真で からの 比（たかさ・ちょうつがい・まきの 大きくなりかた）を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに ある。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（むきも しせいも 自分で 決めた）
// - 貝がらは 「まきながら 大きく なる」立体として 計算し、ななめから 見た 形に うつす。すじ・わ・まだらも 立体の 上で 決めるので、ふちへ 行くほど 自然に 細くなる
//   （平らな 形に すじを ならべると、せんべいの ように うすく 見えて、貝の あつみが つたわらない）
// - すじ・かわの かけら・まだらは 数が 多いので、同じ 色を 1回で まとめて ぬる（1本ずつ ぬると 描く 時間が 4ばいに なった）

import {
  PI, ell, shape, stroke, oval, within, vgrad, lgrad, rgrad, seeded, resample, disc, bbox, snake,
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
// 四角を ぬる（同じ 色の 細い 線も 引く: ひかないと 四角の さかいに 白い すきまが 見える）
function paint(ctx, faces) {
  ctx.lineWidth = 0.5;
  for (const { p, c } of faces) {
    ctx.beginPath();
    poly(ctx, p);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.strokeStyle = c;
    ctx.stroke();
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
//   2まい あわせた あつみ 0.6 くらい、すじ 42本 → 絵も 0.81・0.62・0.39・0.63・42本
// 正面から 見ると ただの おうぎ形で ホタテに 見えるので、ななめから 見て むこうの からと ふくらみを 見せる
const ARK_RIM = [[-46, 4], [-55, 18], [-59, 36], [-57, 54], [-50, 71], [-40, 84], [-27, 93], [-7, 103], [19, 107], [45, 103], [67, 95], [85, 79], [91, 57], [84, 40], [73, 25], [47, 4]];
const ARK_Y = 4; // ちょうつがいの 線の 高さ
const ARK_N = 42; // すじの 数
const arkS = valve(ARK_RIM, [0.6, 0.04]);
// ふちの ギザギザ（すじの 先が でっぱる）
const arkTooth = (q, f) => 1 + 0.014 * Math.exp(-q * 9) * Math.cos((f * ARK_N - 0.5) * PI * 2);
const SHELL = [[0, [104, 84, 74]], [0.3, [176, 156, 138]], [0.55, [226, 210, 190]], [0.8, [249, 242, 230]], [1, [255, 253, 248]]];

// すじ 1本ずつの 帯（q に そって はばの かわる 細長い 形）。fL・fR = 左右の ふちの f
const strip = (at, fL, fR, qs) => [...qs.map((q) => at(q, clamp(fL(q)))), ...qs.map((q) => at(q, clamp(fR(q)))).reverse()];

// アカガイの から 1まいの 外がわ。sg = 1 てまえの から・-1 むこうの から
// すじは 1本を 1つの グラデーションで ぬる（こまかい 面に 分けて ぬると おそく、だんも 見えた）
function arkValve(ctx, cam, sg, seed, { hair = 1, side = sg, deep = 3.1 } = {}) {
  const rnd = seeded(seed);
  const at = (q, f, k = 1) => {
    const p = arkS(q, f, k * arkTooth(q, f));
    p[2] *= sg;
    return cam(p);
  };
  const nrm = (q, f) => normalOf((a, b) => { const p = arkS(a, b); p[2] *= sg; return cam(p); }, q, f, side);
  const tone = (n) => clamp(0.46 + 0.6 * dot(n, LIGHT));
  const seen = (q, f) => nrm(q, clamp(f, 0.01, 0.99))[2] > 0.02;
  const gap = (q) => (0.2 + 0.05 * Math.exp(-q * 3)) / ARK_N; // みぞの はばの はんぶん。ふちへ むかって ひろがる（01・14）
  // かわが のこる こさ（うしろ＝f の 大きい がわと 下の ふちに おおい。05・11）
  const hind = (f) => clamp((f - 0.56) / 0.26) * clamp((1.04 - f) / 0.1) + 0.35 * clamp((0.2 - f) / 0.16);

  // 1. 地（みぞの 色）。りんかくは ふちの 線と、ふくらみの いちばん 外（凸包）。その 上に ふちから てっぺんへ 輪を 重ねる
  const rings = deep < 1 ? steps(0, 1.3, 9) : [...steps(0, 1, 9), ...steps(1.2, 3.2, 14)];
  const rim = steps(0, 1, ARK_N * 4).map((f) => at(0, f));
  const loops = rings.map((q) => steps(0.05, 0.95, 40).map((f) => at(q, f)));
  const body = [rim, hull(loops.slice(5).map((l) => l.slice(7, 34)).flat()), hull(loops.slice(5).flat())]; // 耳の ような かどは ふちの 線に まかせる
  fillAll(ctx, body, null, '#574333', 1.5);
  for (const l of body) fillAll(ctx, [l], '#cbb091');
  loops.forEach((l, i) => {
    if (i) fillAll(ctx, [[...l, ...loops[i - 1].slice().reverse()]], css(mix3([172, 142, 114], [226, 200, 172], Math.sin(Math.min(1.5, rings[i]) * 1.05))));
  });

  // 2. みぞの 中の けの ような かわ: ふちの ほうは こく つまり、上は すりへって 茶いろい 線で のこる
  const dark = [];
  const worn = [];
  for (let i = 0; i <= ARK_N; i++) {
    const f = i / ARK_N;
    const reach = 0.34 + 0.34 * hind(f) + 0.1 * Math.sin(i * 1.7) + rnd() * 0.16;
    if (seen(0.1, f)) {
      const qs = steps(0, reach, 9);
      const fat = new Map(qs.map((q, j) => [q, gap(q) * (j < 7 ? 0.94 + rnd() * 0.16 : [0.8, 0.55, 0.15][j - 7])]));
      dark.push(strip(at, (q) => f - fat.get(q), (q) => f + fat.get(q), qs));
    }
    const up = deep < 1 ? [] : steps(reach * 0.8, 1.5 + rnd() * 0.7, 20).filter((q) => seen(q, f));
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
  const stops = [0, 0.05, 0.1, 0.16, 0.24, 0.36, 0.55, 0.8, 1.1, 1.5, 1.9, 2.4, 3];
  for (let i = 0; i < ARK_N; i++) {
    const f = (i + 0.5) / ARK_N;
    const half = (q) => 0.5 / ARK_N - gap(q);
    const qs = steps(0, deep, 24).filter((q) => seen(q, f));
    if (qs.length < 2) continue;
    const [a, b] = [at(qs[0], f), at(qs[qs.length - 1], f)];
    const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
    const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    const wob = (rnd() - 0.5) * 0.06;
    const skinAt = hind(f) * 1.5 + 0.36 + (rnd() - 0.5) * 0.5;
    for (const q of stops) {
      if (q > qs[qs.length - 1]) break;
      const n = nrm(q, f);
      const c = at(q, f);
      const peach = 0.5 * Math.exp(-(((q - 1.1) / 0.55) ** 2)) + 0.05; // まんなかの うすい もも色（01・07・14）
      let col = mix3(ramp(SHELL, tone(n) + wob + 0.07 + 0.05 * Math.sin(q * 23 + 1)), [236, 168, 116], peach * 0.42);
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

  // 4. ふちの けば（すじの むきに ねて、ふちから すこし はみだす）
  for (const [color, width, count] of [['rgba(56,34,21,0.85)', 0.42, 620], ['rgba(140,98,64,0.75)', 0.36, 240]]) {
    ctx.beginPath();
    for (let k = 0; k < count * hair; k++) {
      const f = 0.02 + rnd() * 0.96;
      const q = rnd() * rnd() * (0.12 + 0.3 * hind(f));
      if (rnd() > 0.25 + hind(f) * 0.9 || !seen(q, f)) continue;
      const [a, b] = [at(q + 0.05, f), at(q, f + (rnd() - 0.5) * 0.006)];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      if (q < 0.04) ctx.lineTo(...at(0, f + (rnd() - 0.5) * 0.008, 1.006 + rnd() * 0.012).slice(0, 2));
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

const arkShell = {
  group: 'bivalve', level: 2, similar: ['shell', 'manilaclam', 'hardclam'],
  box: [-72, -64, 77, 65],
  draw(ctx) {
    const [yaw, pitch, roll] = [-22, 12, -4];
    const cam = camera([14, 45, 0], yaw, pitch, roll);
    arkValve(ctx, cam, -1, 5, { hair: 0.3 });
    // ちょうつがいの ひらたい ところ（黒い じん帯）: 2まいの てっぺんの あいだの すきま
    fillAll(ctx, [1, -1].map((sg) => [[-46, ARK_Y, 0], [-20, 0, sg * 5], [20, 0, sg * 5], [47, ARK_Y, 0]].map(cam)), '#3a281e');
    arkValve(ctx, cam, 1, 3);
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
    const rings = steps(0, 2.6, 30).map((q) => steps(0, 1, 36).map((f) => place(arkS(q, f, 0.96))));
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
    for (let i = 1; i < 90; i++) {
      const f = i / 90 + (rnd() - 0.5) * 0.008;
      const q = 0.1 + rnd() * 0.4;
      const [c, d] = [place(arkS(q, f, 0.95)), place(arkS(q + 0.2 + rnd() * 0.5, f, 0.95))];
      ctx.moveTo(c[0], c[1]);
      ctx.lineTo(d[0], d[1]);
    }
    ctx.strokeStyle = 'rgba(180,122,88,0.17)';
    ctx.lineWidth = 0.35;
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
    const P = (t, a) => {
      const [c, d] = [soft(spine, t), soft(spine, t + 0.01)];
      const e = soft(spine, t - 0.01);
      const [dx, dy] = [d[0] - e[0], d[1] - e[1]];
      const l = Math.hypot(dx, dy) || 1;
      const cap = Math.sqrt(1 - (2 * t - 1) ** 6); // はしの まるみ
      const w = c[2] * cap * Math.cos(a);
      return L(c[0] + (dy / l) * w, c[1] - (dx / l) * w, base + c[3] * cap * Math.sin(a));
    };
    const faces = mesh(P, steps(0, 1, rows), steps(0, PI, cols), (n) => css(ramp(pal, clamp(0.42 + 0.6 * dot(n, LIGHT)))), 1);
    fillAll(ctx, faces.map((q) => q.p), null, css(pal[0][1], 0.9), 1.1);
    paint(ctx, faces);
    return P;
  };
  const GILL = [[0, [120, 44, 28]], [0.5, [172, 74, 46]], [1, [206, 112, 78]]];
  const FOOT = [[0, [150, 40, 14]], [0.3, [208, 74, 30]], [0.58, [238, 110, 50]], [0.82, [250, 150, 88]], [1, [255, 192, 140]]];
  ctx.save();
  ctx.beginPath();
  poly(ctx, skirt(0.86, 0));
  ctx.clip();
  // えら（ひくい ひだ。あしの 左右に ひろがり、細かい すじが ならぶ）
  for (const sp of [[[-20, 22, 9, 2], [-28, 42, 13, 4], [-25, 62, 15, 4], [-6, 79, 14, 3], [18, 86, 10, 2]], [[44, 22, 9, 2], [58, 44, 13, 4], [60, 63, 15, 4], [42, 79, 14, 3], [16, 88, 9, 2]]]) {
    const P = lump(sp, -5, GILL, 12, 7);
    ctx.beginPath();
    for (let i = 1; i < 60; i++) {
      const t = i / 60;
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
  // 外とう膜の ふち: えらと 貝柱の 上に かぶさる だいだい色の ひだ（貝柱を まるごと 見せると、玉が 2つ ならんで 目に 見えた）
  const brim = (k, h) => fs.map((f) => L(...wav(f, k + (k < 0.86 ? 0.02 * Math.sin(f * 41 + 2) + 0.012 * Math.sin(f * 113) : 0), 0.011), h));
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    fillAll(ctx, [[...brim(0.885, 1), ...brim(0.755 + t * 0.09, -2 + t * 3).reverse()]], css(mix3([196, 84, 40], [238, 138, 82], Math.sin(t * 2.4))), i ? null : 'rgba(120,42,16,0.55)', 0.8);
  }
  const fold = [[], []];
  for (let i = 0; i < 130; i++) {
    const f = 0.02 + (i + rnd() * 0.7) / 135;
    const k = 0.775 + rnd() * 0.04;
    fold[i % 2].push([L(...wav(f, 0.88, 0.011), 1), L(...wav(f + (rnd() - 0.5) * 0.006, k, 0), -2)]);
  }
  for (const [list, c, w] of [[fold[0], 'rgba(140,48,20,0.45)', 0.7], [fold[1], 'rgba(255,196,150,0.55)', 0.6]]) {
    ctx.beginPath();
    for (const [a, b] of list) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // 内ぞうの ふくらみ（ちょうつがいの がわ）と、そこから 前の ふちへ のびる 厚い くさび形の あし。先は まるい（とがらせると とりの くちばしに 見えた）
  lump([[16, 8, 18, 6], [17, 22, 27, 13], [17, 40, 26, 15], [15, 54, 16, 10]], -5, [[0, [136, 50, 24]], [0.5, [206, 98, 54]], [1, [244, 166, 116]]], 12, 14);
  const P = lump([[20, 22, 14, 12], [17, 33, 23, 20], [11, 47, 24, 23], [2, 62, 19, 20], [-8, 75, 13, 13], [-17, 83, 8, 7]], -4, FOOT, 22, 20);
  // あしの うすい しわ（先へ むかう すじ）と、ぬれた 光
  for (const [a, t0, t1, al] of [[0.8, 0.45, 0.85, 0.2], [1.15, 0.55, 0.93, 0.24], [1.5, 0.62, 0.95, 0.2], [2.1, 0.7, 0.93, 0.14]]) stroke(ctx, steps(t0, t1, 12).map((t) => P(t, a + 0.05 * Math.sin(t * 14 + a * 5))), `rgba(168,52,18,${al})`, 0.7);
  const shine = (t0, t1, a, w) => [...steps(t0, t1, 10).map((t) => P(t, a - w * Math.sin(((t - t0) / (t1 - t0)) * PI))), ...steps(t0, t1, 10).map((t) => P(t, a + w * Math.sin(((t - t0) / (t1 - t0)) * PI))).reverse()];
  fillAll(ctx, [shine(0.24, 0.52, 1.95, 0.08), shine(0.57, 0.68, 1.98, 0.06), shine(0.76, 0.82, 1.85, 0.07)], 'rgba(255,244,232,0.62)');
}

const arkShellOpen = {
  box: [-76, -108, 91, 64],
  draw(ctx) {
    const [yaw, pitch, open] = [-16, 40, 108];
    const cam = camera([16, -20, 40], yaw, pitch, 0);
    const [cs, sn] = [Math.cos(open * RAD), Math.sin(open * RAD)];
    const low = ([x, y, z]) => cam([x, z, y - ARK_Y]);
    const up = ([x, y, z]) => cam([x, -(y - ARK_Y) * sn - z * cs, (y - ARK_Y) * cs - z * sn]);
    arkValve(ctx, low, 1, 5, { hair: 0.6, side: -1, deep: 0.8 });
    arkInside(ctx, up, 3, true);
    arkInside(ctx, low, 4, false);
    arkBody(ctx, (x, y, h) => low([x, y, -h]));
  },
};

// ---------- ホッキガイ（ウバガイ） ----------
// 写真（01・03・07・09・12・13）を 見て、03で はかった 比（からの 長さ = 1）:
//   たかさ 0.80〜0.83、てっぺんは まんなか（0.50）、左右の はしは たかさの 0.58 の ところ、こげちゃの かわは てっぺんから 0.6 より 外 → 絵も 0.80・0.50・0.58・0.6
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
  if (side < 0) { // むこうの からは ふちの 近くしか 見えないので、地の 色から 茶いろに しておく（白い きれはしが のこらない ように）
    const [c, d] = [at(qOf(0.74), 0.08), at(qOf(0.92), 0.08)];
    ctx.fillStyle = lgrad(ctx, c[0], c[1], d[0], d[1], ['rgba(92,72,56,0)', 'rgba(92,72,56,1)']);
    ctx.fillRect(-150, -150, 300, 300);
  }
  // すきま なく おおう ところ（ふちの がわ）
  const cover = [...fs.map((f) => at(0, f)), ...fs.map((f) => at(qOf(clamp(start(f) + 0.1 + 0.02 * Math.sin(f * 43) + 0.012 * Math.sin(f * 131) + rnd() * 0.012, 0, 1)), f)).reverse()];
  const [a, b] = [at(qOf(0.62), 0.45), at(0, 0.45)];
  fillAll(ctx, [cover], lgrad(ctx, a[0], a[1], b[0], b[1], ['#6b513b', '#4c382b', '#3f2f28', '#54402f', '#8a6c44']));
  for (let i = 0; i < (side < 0 ? 80 : 400); i++) {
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
      const line = steps(f0, Math.min(1, f0 + 0.5 + rnd() * 0.6), 26).map((f) => (seen(qOf(s), f) ? at(qOf(s), f) : null));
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

// あし（したの ような 厚い にく）。すきまの おくから 出て、先を すなへ のばす。先は 灰むらさき〜くろ、つけねは 白っぽい
function surfFoot(ctx) {
  const rnd = seeded(31);
  const spine = [[-36, 34, 14], [-50, 41, 14], [-62, 48, 13], [-73, 55, 11], [-84, 60.4, 8.4], [-95, 63, 6], [-105, 64, 4]];
  const c = resample(spine.map(([x, y]) => [x, y]), 40);
  const w = resample(spine.map(([, , r], i) => [i * 20, r]), 40).map((p) => p[1]);
  const at = (i, v) => { // v = -1（上の ふち）〜 1（下の ふち）
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(39, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [c[i][0] + ((b[1] - a[1]) / l) * w[i] * -v * -1, c[i][1] - ((b[0] - a[0]) / l) * w[i] * v];
  };
  const idx = steps(0, 39, 39);
  const row = (v) => idx.map((i) => at(i, v));
  const pts = resample([[-40, 26], [-52, 28.4], [-64, 34], [-74, 42], [-83, 48], [-93, 53], [-103, 56], [-109.6, 61], [-107.4, 67], [-99, 69], [-86, 68.6], [-74, 65.6], [-61, 59.6], [-49, 53.4], [-36, 47], [-24, 40], [-28, 28]], 60);
  const [a, b] = [c[8], c[39]];
  fillAll(ctx, [pts], lgrad(ctx, a[0], a[1], b[0], b[1], ['#efe2d8', '#ddccc8', '#bba9b2', '#93808f', '#6b5a6e', '#514257', '#46394c']), '#4c3d4e', 0.8);
  within(ctx, pts, () => {
    for (let i = 0; i < 20; i++) stroke(ctx, row(1 - i * 0.035), 'rgba(40,24,44,0.045)', 9 - i * 0.4);
    for (let i = 0; i < 16; i++) stroke(ctx, row(-0.52 + i * 0.008).slice(6, 36), 'rgba(255,250,252,0.035)', 8 - i * 0.45);
    // よこの こまかい しわ
    for (let i = 9; i < 38; i += 1 + Math.round(rnd() * 2)) {
      const v0 = -0.9 + rnd() * 0.5;
      stroke(ctx, steps(v0, v0 + 0.6 + rnd() * 0.8, 6).map((v) => { const p = at(i, clamp(v, -1, 1)); return [p[0] - 2.4 * (1 - v * v), p[1]]; }), `rgba(48,30,52,${0.05 + rnd() * 0.1})`, 0.5);
    }
    for (let i = 0; i < 6; i++) stroke(ctx, row(-0.6).slice(13 + i, 27 - i), 'rgba(255,255,255,0.1)', 3.4 - i * 0.45); // ぬれた ひかり
  });
}

const surfClam = {
  group: 'bivalve', level: 2, similar: ['arkShell', 'mussel', 'manilaclam'],
  box: [-116, -67, 68, 75],
  draw(ctx) {
    const [yaw, pitch, roll, open] = [29, 8, 12, 11];
    const cam = camera([4, 49, 0], yaw, pitch, roll);
    const [cs, sn] = [Math.cos(open * RAD), Math.sin(open * RAD)];
    const near = ([x, y, z]) => cam([x, y * cs - z * sn, y * sn + z * cs]);
    // すな（ひくく うすく。からの 下と あしの 先だけ）
    const sand = [[-114, 67], [-98, 62.4], [-78, 60.6], [-50, 58], [-10, 56.6], [30, 57.4], [54, 61], [66, 66], [48, 70.4], [10, 72.4], [-40, 72], [-86, 70.6], [-102, 68.4]];
    shape(ctx, sand, vgrad(ctx, 60, 74, ['#e9dcc0', '#dccaa6', '#cbb68e']));
    within(ctx, sand, () => {
      const rnd = seeded(12);
      const grain = Array.from({ length: 150 }, () => ell(-108 + rnd() * 172, 61 + rnd() * 12, 0.3 + rnd() * 0.35, 0.3, 5));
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
// 写真（03・06・09・13・14）を 見て、13で はかった 比（からの 高さ = 1）:
//   はば 0.58、いちばん 下の まき 0.66、まきは 1まわりで 1.87ばい、まだらは 1まわりに 11こ くらい、点は 4〜5れつ → 絵も 0.60・0.66・1.87ばい・11こ・5れつと 4れつ
// 生きて はって いる ところ: からは てっぺんを うしろ上へ むけて せおい、からの 前の みぞから 水を すう くだを 上げる（くだと 目の 位置で カタツムリと 見分ける）
const IV_W = 1.87; // 1まわりで 大きくなる わりあい
// まきの 切り口（[軸からの きょり, てっぺんからの 高さ]。からの 高さ 100）
// 上の まき: 上の ぬいめ → 下の ぬいめ（ちょうど IV_W ばい。だから すきまなく つながる）
const IV_UP = [[22, 46], [27, 48], [32.6, 53.6], [37.2, 61.4], [40.2, 70.6], [41.6, 79], [41.1, 86]];
// さいごの まき（まん中 n = -0.5 での すがた）: ぬいめ → いちばん ふくらむ ところ → そこの とがり
const IV_LAST = [[16.1, 33.6], [19.4, 35.4], [24, 41], [27.4, 49], [29.4, 58], [29.4, 67], [27.4, 76], [23, 84.6], [16.6, 92], [9.6, 97.4], [4, 100]];
const cut = (list, v) => {
  const n = list.length - 1;
  const k = clamp(v) * n;
  const i = Math.min(n - 1, Math.floor(k));
  const g = k - i;
  const [p0, p1, p2, p3] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(n, i + 2)]];
  return [0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * g + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * g * g + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * g * g * g));
};
// n = まき数（0 = 口、-1 = その 1まわり 前 …）、v = 切り口に そった 位置（0 = 上の ぬいめ）
function ivoryAt(n, v) {
  const s = IV_W ** n;
  if (n < -1) return cut(IV_UP, v).map((c) => c * s);
  const low = clamp(v / 0.55);
  const m = (s / IV_W ** -0.5) * (1 - low) + (1 + 0.16 * (n + 0.5)) * low; // 口の がわの そこは 1つの とがりに あつまる
  return cut(IV_LAST, v).map((c, j) => c * (j ? mixNum(m, 1, low * v) : m));
}

// やわらかい からだ（あし・あたま・しょっかく・水を すう くだ）。クリームいろに こまかい くろっぽい つぶ
function ivoryBody(ctx) {
  const rnd = seeded(52);
  const speck = (pts, count, al) => {
    const [x0, y0, x1, y1] = bbox(pts);
    within(ctx, pts, () => fillAll(ctx, Array.from({ length: count }, () => ell(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 0.35 + rnd() * 0.5, 0.3 + rnd() * 0.3, 6)), `rgba(92,66,48,${al})`));
  };
  const EDGE = 'rgba(128,96,68,0.95)';
  // 先の ほそい くだ・しょっかく
  const tube = (spine, widths, stops, count) => {
    const { outline, c } = snake(spine, widths, 30);
    const [p, q] = [c[14], c[16]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [nx, ny] = [(-(q[1] - p[1]) / l) * widths[0] * 0.5, ((q[0] - p[0]) / l) * widths[0] * 0.5];
    fillAll(ctx, [resample([...outline, outline[0]], 90)], lgrad(ctx, p[0] + nx, p[1] + ny, p[0] - nx, p[1] - ny, stops), EDGE, 0.7);
    speck(outline, count, 0.5);
    return c;
  };
  const SKIN = ['#fffaf0', '#f3e5cd', '#d8c09c'];
  // むこうの しょっかく
  tube([[-44, 12], [-55, 7], [-65, 3], [-74, 1.6]], [5, 3.8, 2.4, 1.2], SKIN.slice().reverse(), 10);
  // 手前の しょっかくと 目（つけねの そとがわに 小さい 黒い 点。カタツムリの ように 先には つかない）
  tube([[-46, 18], [-57, 13], [-68, 9.4], [-80, 9]], [7, 5, 3, 1.2], SKIN, 14);
  // あし: 前は ひろく まるい へり、うしろへ うすく ひくく のびる（高く すると ナメクジに 見える）
  const foot = [[-81, 26.4], [-77.6, 23], [-69, 21], [-60, 17.6], [-52, 12], [-44, 6], [-28, 4], [0, 10], [16, 16], [30, 21], [45, 24.4], [60, 27], [69, 29.2], [69.6, 30.8], [60, 31.6], [36, 31.8], [6, 32.4], [-26, 32.4], [-54, 32.2], [-73, 31.4], [-80, 29]];
  shape(ctx, foot, vgrad(ctx, 4, 33, ['#b99a74', '#e4d2b4', '#f8eedb', '#efdfc4', '#cfb58d']), EDGE, 0.8);
  speck(foot, 420, 0.42);
  within(ctx, foot, () => {
    // からの かげ と、じめんに つく うすい へり
    for (let i = 0; i < 16; i++) stroke(ctx, [[-50, 4], [-20, 13 - i * 0.2], [12, 14 - i * 0.2], [40, 12]], 'rgba(92,60,36,0.045)', 18 - i);
    stroke(ctx, [[-79, 27], [-60, 28.4], [-20, 29], [26, 28.8], [56, 28.4], [68, 29.6]], 'rgba(150,116,82,0.5)', 0.7);
    stroke(ctx, [[-78, 26], [-60, 27.3], [-20, 27.9], [26, 27.7], [54, 27.2]], 'rgba(255,252,244,0.7)', 0.8);
    // 前の へりの ひだ
    for (const [x, y, d] of [[-72, 21, 4], [-65, 20, 5], [-57, 18, 7]]) stroke(ctx, [[x, y], [x - 1.4, y + d * 0.5], [x - 1, y + d]], 'rgba(150,116,82,0.3)', 0.7);
    // しょっかくの つけねを あしに とけこませる
    ctx.fillStyle = rgrad(ctx, -50, 17, 9, ['rgba(250,240,222,0.9)', 'rgba(250,240,222,0)']);
    ctx.fillRect(-60, 6, 20, 22);
  });
  disc(ctx, -55, 13.4, 1.9, '#1c1512');
  disc(ctx, -55.6, 12.8, 0.55, 'rgba(255,255,255,0.9)');
  // 水を すう くだ（からの 前の みぞから 上へ のびる）
  const c = tube([[-26, 2], [-40, -3], [-52, -9], [-61, -17], [-68, -27], [-76, -34]], [15, 13.4, 11.4, 9.8, 9, 9.6], ['#fdf6e8', '#e8d6b8', '#bfa27a'], 150);
  const [m, k] = [c[29], c[27]];
  const dir = Math.atan2(m[1] - k[1], m[0] - k[0]);
  oval(ctx, m[0] + Math.cos(dir) * 1.6, m[1] + Math.sin(dir) * 1.6, 1.7, 3.6, '#6b4c38', EDGE, 0.7, dir);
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
    const GROUND = [[0, [122, 88, 64]], [0.35, [202, 170, 134]], [0.62, [243, 227, 202]], [0.85, [255, 248, 234]], [1, [255, 254, 250]]];
    const SPOT = [[0, [64, 34, 22]], [0.35, [108, 60, 34]], [0.62, [148, 84, 44]], [0.85, [170, 102, 56]], [1, [186, 120, 72]]];
    ivoryBody(ctx);
    // もようの 1つ（かどの まるい ふぞろいな 形）。n・v の 上で 決めて からの 面へ うつすので、ふちへ 行くほど 細くなる
    const halo = [];
    const soft = [];
    const marks = [];
    const blot = (n, v, hn, hv, lean = 0, rough = 0.1) => {
      const nm = normalOf(at, n, v, -1);
      if (nm[2] < 0.05) return;
      const [w1, w2] = [rnd() * 7, rnd() * 7];
      const put = (k) => steps(0, PI * 2, 15).slice(0, 15).map((a) => {
        const [c, d] = [Math.cos(a), Math.sin(a)];
        const q = (k * (1 + rough * (Math.sin(a * 2 + w1) + 0.7 * Math.sin(a * 3 + w2)))) / (Math.abs(c) ** 2.8 + Math.abs(d) ** 2.8) ** (1 / 2.8);
        return at(n + c * q * hn + d * lean * k, clamp(v + d * q * hv, 0.005, 1));
      });
      halo.push(put(1.34));
      soft.push(put(1.14));
      marks.push([put(1), css(mix3(ramp(SPOT, tone(nm)), [126, 66, 38], rnd() * 0.22), 0.92)]);
    };
    for (let w = -6; w <= 0; w++) {
      const big = w === 0;
      const us = steps(w - 1, w - 0.001, big ? 28 : 20);
      const vs = steps(0, 1, big ? 16 : 6);
      const faces = mesh(at, us, vs, (n) => css(ramp(GROUND, tone(n))), -1);
      const out = hull(faces.flatMap((q) => q.p));
      fillAll(ctx, faces.filter((q) => q.edge).map((q) => q.p), null, '#5a4030', 1.3); // りんかくの 線（はしの ますの まわりだけ。あとで 上から ぬる）
      paint(ctx, faces);
      halo.length = 0;
      marks.length = 0;
      soft.length = 0;
      const each = (count, fn) => { for (let i = 0; i < count; i++) fn(w - 1 + (i + 0.5 + (rnd() - 0.5) * 0.3) / count); };
      if (big) {
        // 09・13: ぬいめの すぐ 下に 大きい まだら → 小さい 点が 4〜5れつ → まんなかに つながりがちな まだら → 点 → そこの まだら
        each(11, (n) => blot(n, 0.125 + rnd() * 0.02, 0.034 + rnd() * 0.01, 0.082 + rnd() * 0.02, -0.016, 0.1));
        [0.238, 0.282, 0.328, 0.374, 0.42].forEach((v, j) => each(31, (n) => blot(n + (j % 2) * 0.016, v + (rnd() - 0.5) * 0.012, 0.009 + rnd() * 0.0036, 0.0135 + rnd() * 0.006)));
        each(10, (n) => {
          const v = 0.525 + rnd() * 0.03;
          blot(n, v, 0.036 + rnd() * 0.014, 0.05 + rnd() * 0.018, 0.016, 0.16);
          if (rnd() < 0.6) blot(n + 0.045, v + (rnd() - 0.4) * 0.03, 0.02, 0.022 + rnd() * 0.012, 0, 0.14); // となりと つながる
        });
        [0.622, 0.664, 0.708, 0.75].forEach((v, j) => each(28, (n) => { if (rnd() < 0.86) blot(n + (j % 2) * 0.018, v + (rnd() - 0.5) * 0.014, 0.0095 + rnd() * 0.005, 0.0145 + rnd() * 0.006); }));
        each(10, (n) => blot(n, 0.825 + rnd() * 0.03, 0.036 + rnd() * 0.014, 0.04 + rnd() * 0.018, -0.01, 0.16));
      } else if (w > -5) {
        each(11, (n) => blot(n, 0.25, 0.028 + rnd() * 0.01, 0.16 + rnd() * 0.05, -0.01));
        if (w > -3) [0.55, 0.7, 0.84].forEach((v, j) => each(26, (n) => blot(n + (j % 2) * 0.019, v, 0.0095 + rnd() * 0.004, 0.045 + rnd() * 0.015)));
      }
      ctx.save();
      ctx.beginPath();
      poly(ctx, out);
      ctx.clip();
      fillAll(ctx, halo, 'rgba(255,250,238,0.5)');
      fillAll(ctx, soft, 'rgba(206,146,84,0.55)');
      for (const [pts, c] of marks) shape(ctx, pts, c);
      ctx.restore();
      // ぬいめ: ほそい みぞの かげと、その すぐ 下の 白い ふち
      const seen = steps(w - 1, w, 60).map((n) => normalOf(at, n, 0.03, -1)[2] > 0.02);
      const seam = (v) => { // 見えて いる ところだけ（いちばん 長い つづき）
        let best = [];
        let run = [];
        steps(w - 1, w, 60).forEach((n, i) => {
          run = seen[i] ? [...run, at(n, v)] : [];
          if (run.length > best.length) best = run;
        });
        return best;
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
    ctx.strokeStyle = 'rgba(120,84,56,0.22)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
    // つやの 光
    const shine = (n0, n1, v0, v1, h) => { const ks = steps(0, 1, 12); const p = (k, d) => at(n0 + (n1 - n0) * k + d * h * Math.sin(k * PI), v0 + (v1 - v0) * k); return [...ks.map((k) => p(k, -1)), ...ks.map((k) => p(k, 1)).reverse()]; };
    for (let i = 1; i <= 8; i++) fillAll(ctx, [shine(-0.56, -0.555, 0.2, 0.62, 0.004 * i)], 'rgba(255,255,255,0.075)');
  },
};

export const SPECIES = { arkShell, surfClam, ivoryShell };
export const MARK_POINTS = {
  // [2] しろい 地が 広く 見える ところ、[3] 下の ふち
  arkShell: [[-14, 8, -1], [65, 24, 1], [6, -28, 1], [-9, 60, -1]],
  surfClam: [[26, 14, 1], [18, -52, 1], [38, -22, 1], [-86, 61, -1]],
  ivoryShell: [[5, -3, 1], [25, -20, 1], [-7, -41, -1], [69, -53.6, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// あけた ところ: 外がわの すじ・かわは ほとんど 見えないので、ふちの ギザギザだけ
arkShell.alt = { ...arkShellOpen, marks: [[3, 88, -50, 1]] };
