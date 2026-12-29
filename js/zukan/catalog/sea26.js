// catalog/sea26.js — うみの ずかん画（v0.57.0 で 足す 21種の うち、さかなやさんで あう 4種: シロギス・アマダイ・イトヨリダイ・コノシロ）。きまりは catalog/sea.js の 先頭。
// - 4種とも 写真で 比を はかってから りんかくを 決めた（数は それぞれの 種の 上に 書く。TL = 口先から 尾びれの 先まで）。色だけ かえた 同じ 形に しない
// - よこむきで 決めた 点を pose で まげて かたむける。色の 帯・うろこ・もようも いっしょに まがるので、からだの まるみに そう
// - ひれの つけねには 線を 引かず、からだの 色を うすく のばす（ふちを ぐるりと かこむと はりつけた 紙に 見える）

import {
  PI, shape, stroke, disc, oval, within, lgrad, rgrad, seeded, resample, snake,
} from '../draw.js';
import { edgeY } from './sea.js';

// ---------- 部品 ----------

// よこむきの 点を、背骨の まがり（bend）→ かたむき deg（プラスで 頭が 左上）→ 場所 の じゅんに うつす
function pose({ deg = 0, x: ox = 0, y: oy = 0, bend = () => 0 } = {}) {
  const c = Math.cos((deg * PI) / 180);
  const n = Math.sin((deg * PI) / 180);
  const at = ([px, py, k]) => {
    const y = py + bend(px);
    const q = [px * c - y * n + ox, px * n + y * c + oy];
    if (k) q.push(k);
    return q;
  };
  const all = (list) => list.map(at);
  all.at = at;
  return all;
}

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// [場所 0〜1, 色] の ならびの t の ところの 色（色の かわる 場所を 種類ごとに 決めたいので、間かくは 同じに しない）
function tint(stops, t) {
  let i = 0;
  while (i < stops.length - 2 && stops[i + 1][0] < t) i++;
  const [[a, ca], [b, cb]] = [stops[i], stops[i + 1]];
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(',')})`;
}

// からだの 座標: せなかの 線（top）と おなかの 線（bot）の あいだを v = 0〜1 で あらわす
function frame(top, bot, put) {
  const at = (x, v) => {
    const a = edgeY(top, x);
    return put.at([x, a + (edgeY(bot, x) - a) * v]);
  };
  const line = (v, x0, x1, n = 14) => Array.from({ length: n }, (_, i) => at(x0 + ((x1 - x0) * i) / (n - 1), v));
  const x0 = top[0][0] - 4;
  const x1 = top[top.length - 1][0] + 2;
  // ふちの 2 だけ 外の 線（ぬりは りんかくで 切りぬくので、外まで ぬって すきまを なくす）
  const out = (l, d) => Array.from({ length: 14 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / 13;
    return put.at([x, edgeY(l, x) + d]);
  });
  return { at, line, x0, x1, over: out(top, -2), under: out(bot, 2) };
}

// からだの ぬり: 「そこから 下 ぜんぶ」を 上から じゅんに ぬり かさねる（すきまの 線が 出ない。36だんで、だんの さかいは 見えない）
function skin(ctx, outline, F, stops, steps = 36) {
  const S = stops.map(([t, h]) => [t, rgb(h)]);
  within(ctx, outline, () => {
    const floor = F.under.slice().reverse();
    for (let i = 0; i < steps; i++) shape(ctx, [...(i ? F.line(i / steps, F.x0, F.x1, 14) : F.over), ...floor], tint(S, (i + 0.5) / steps), null);
  });
}

// ふちを ぼかした 光や かげの 線
function glow(ctx, line, w, color, alpha, n = Math.min(12, Math.max(5, Math.ceil(w * 1.6)))) {
  for (let k = 1; k <= n; k++) stroke(ctx, line, `rgba(${color},${alpha / n})`, (w * k) / n);
}

// 両はしが ほそく きえる 線（口・えらぶた。同じ 太さの 線は はりがねに 見える）
const taper = (ctx, line, w, color) => shape(ctx, snake(line, [0.05, w, w, w * 0.9, 0.05], 20).outline, color, null);

// まるみ: せなかと おなかの ふちの 内がわを だんだん くらく
function rim(ctx, clip, line, w, a, color) {
  within(ctx, clip, () => glow(ctx, line, w * 2, color, a, 7));
}

// 線の 上の x0〜x1 を n 点に。dy = からだの 中へ しずめる 量（つけねの すきまを 作らない）
const along = (line, x0, x1, n, dy) => Array.from({ length: n }, (_, i) => {
  const x = x0 + ((x1 - x0) * i) / (n - 1);
  return [x, edgeY(line, x) + dy];
});

// ひれの 先: つけねの 点から dir（-1 上・1 下）へ hs だけ のばし、うしろへ back × 高さ ねかせる
function rise(base, hs, dir, back) {
  const [b0, b1] = Array.isArray(back) ? back : [back, back]; // [前, うしろ] で わたすと、うしろの すじほど ねて ひれの 先が とがる
  const H = resample(hs.map((h, i) => [i, h]), base.length * 3);
  return base.map(([x, y], i) => {
    const h = Math.max(0.2, edgeY(H, (i / (base.length - 1)) * (hs.length - 1)));
    return [x + (b0 + (b1 - b0) * (i / (base.length - 1)) ** 2) * h, y + dir * h];
  });
}

// ひれ: B = つけね、T = 先（どちらも よこむきの 点）。s0・s1 = 前と うしろの ふちの とちゅうの 点。
// tone = つけね→先の 色、ink = すじと ふちの 色（r,g,b）、curve = すじの そり、spines = 前から 何本が かたい とげか。
// ふちの 線は つけねを のこして 引く。返り値 = 形（あとから ふちの 色や もようを 入れる）
function veil(ctx, put, B, T, { s0 = [], s1 = [], tone, ink, n = 14, spines = 0, curve = 0, line = 0.45, edge = 0.85, ray = 0.42, notch = 0, from = 0, paint = null }) {
  const b = resample(B, n);
  const t = resample(T, n);
  // とげの あいだの まくは あさく へこむ（先を そろえた なみなみに しない）
  const rimLine = notch ? t.flatMap((p, i) => {
    if (i >= spines - 1) return [p];
    const q = t[i + 1];
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const r = [(b[i][0] + b[i + 1][0]) / 2, (b[i][1] + b[i + 1][1]) / 2];
    return [[p[0], p[1], 1], [m[0] + (r[0] - m[0]) * notch, m[1] + (r[1] - m[1]) * notch]];
  }) : T;
  const free = put([B[0], ...s0, ...rimLine, ...s1, B[B.length - 1]]);
  const outline = [...free, ...put(B.slice(1, -1).reverse())];
  // 色の かわる むき: つけねの 線に まっすぐ
  const m0 = B[B.length >> 1];
  const m1 = T[T.length >> 1];
  const [ax, ay] = [B[B.length - 1][0] - B[0][0], B[B.length - 1][1] - B[0][1]];
  const al = Math.hypot(ax, ay) || 1;
  const h = ((m1[0] - m0[0]) * -ay + (m1[1] - m0[1]) * ax) / al;
  shape(ctx, outline, lgrad(ctx, ...put.at(m0), ...put.at([m0[0] - (ay / al) * h, m0[1] + (ax / al) * h]), tone), null);
  within(ctx, outline, () => {
    paint?.(b, t, outline);
    // やわらかい すじは 先で ふたまたに わかれる。ぜんぶを 1回の 線で 引く（1本ずつ 引くと わかれめが 点に 見えた）
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const [p, q] = [b[i], t[i]];
      const d = [q[0] - p[0], q[1] - p[1]];
      const w = [p[0] + d[0] * 0.6 - d[1] * curve, p[1] + d[1] * 0.6 + d[0] * curve];
      if (i < spines) {
        stroke(ctx, put([p, w, q]), `rgba(${ink},0.55)`, 0.85);
        stroke(ctx, put([p, w, q]), 'rgba(255,255,255,0.6)', 0.4);
        ctx.beginPath();
        continue;
      }
      const k = from ? from * (0.7 + 0.3 * ((i * 7) % 5)) : 0; // 尾びれの すじは つけねで そろえず、ばらばらに 出す（そろうと はりつけた さかいめに なる）
      ctx.moveTo(...put.at([p[0] + (w[0] - p[0]) * k, p[1] + (w[1] - p[1]) * k]));
      ctx.lineTo(...put.at(w));
      for (const g of [t[Math.max(0, i - 1)], t[Math.min(n - 1, i + 1)]]) {
        ctx.moveTo(...put.at(w));
        ctx.lineTo(...put.at([q[0] + (g[0] - q[0]) * 0.14, q[1] + (g[1] - q[1]) * 0.14]));
      }
    }
    ctx.strokeStyle = `rgba(${ink},${ray})`;
    ctx.lineWidth = 0.34;
    ctx.stroke();
  });
  stroke(ctx, free, `rgba(${ink},${edge})`, line);
  return outline;
}

// ひれの つけねに からだの 色を のばして、からだから 生えて いる ように つなぐ（からだを ぬった あとで 呼ぶ）
const root = (ctx, put, form, B, w, color, a = 0.8) => within(ctx, form, () => glow(ctx, put(B), w, color, a, 6));

// うろこの 場所: からだの 線に そって ならべる。上と 下の ふちに 近いほど つめて まるみを 出す。fn(まんなか, むき, x, v)
function eachScale(F, x0, x1, size, rows, fn) {
  for (let j = 0; j < rows; j++) {
    const u = (j + 0.5) / rows;
    const v = u * 0.6 + (0.5 - 0.5 * Math.cos(PI * u)) * 0.4;
    for (let x = x0 + (j % 2 ? size / 2 : 0); x < x1; x += size) {
      const p = F.at(x, v);
      const q = F.at(x + 1, v);
      fn(p, Math.atan2(q[1] - p[1], q[0] - p[0]), x, v);
    }
  }
}

// うろこの ふちの 線（色は しずかに。れんがの かべに しない）
function bodyScales(ctx, clip, F, x0, x1, size, rows, color, light, width = 0.34) {
  const spots = []; // 場所は 1かいだけ 計算して、なんども 引く
  eachScale(F, x0, x1, size, rows, ([x, y], d, sx) => spots.push([x, y, Math.cos(d), Math.sin(d), d, sx]));
  const part = (r, a, dx, style, w, from, to) => {
    ctx.beginPath();
    for (const [x, y, c, n, d, sx] of spots) {
      if (sx < from || sx >= to) continue;
      const px = x + c * dx;
      const py = y + n * dx;
      ctx.moveTo(px + r * Math.cos(d - a), py + r * Math.sin(d - a));
      ctx.arc(px, py, r, d - a, d + a);
    }
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  // だんだん こく なる ところだけ グラデーションで 引く（グラデーションの 線は おそいので、ひつような ところだけ）
  const pass = (r, a, dx, c, w) => {
    if (typeof c === 'string') return part(r, a, dx, c, w, -Infinity, Infinity);
    part(r, a, dx, c.grad, w, -Infinity, c.until);
    part(r, a, dx, c.flat, w, c.until, Infinity);
  };
  within(ctx, clip, () => {
    if (light) pass(size * 0.48, 0.8, -size * 0.2, light, width * 1.6);
    pass(size * 0.56, 1.1, 0, color, width);
  });
}

// えらぶたの ふち: うしろへ おちる やわらかい かげ・内がわの 光・こい 線
function gill(ctx, put, clip, line, ink, a = 0.5) {
  const sh = (dx) => put(line.map(([x, y]) => [x + dx, y]));
  within(ctx, clip, () => {
    for (let k = 1; k <= 6; k++) taper(ctx, sh(0.2 + k * 0.32), k * 0.8, `rgba(${ink},${a * 0.13})`);
    taper(ctx, sh(-0.8), 0.8, 'rgba(255,255,255,0.5)');
    taper(ctx, sh(0), 0.75, `rgba(${ink},${a * 1.3})`);
  });
}

// えらぶたの いた: 前の 骨（preop の 線）から うしろの ふちへ だんだん 明るく。前と うしろの はしは 線の 下に かくれる
// （ぼかした 光を 1すじ のせると、ペンキの よごれに 見えた）
const plate = (ctx, put, clip, pts, c0, c1) => within(ctx, clip, () => {
  const xs = pts.map((q) => q[0]);
  const [cx, cy] = [0, 1].map((i) => pts.reduce((t, q) => t + q[i], 0) / pts.length);
  const tone = lgrad(ctx, ...put.at([Math.min(...xs), 0]), ...put.at([Math.max(...xs), 0]), [c0, c1]);
  // 大きさを すこしずつ かえて かさね、下の はしを ぼかす（c0・c1 は 1まい分の うすい 色）
  for (let k = 0; k < 7; k++) shape(ctx, put(pts.map(([x, y]) => [cx + (x - cx) * (1.05 - k * 0.022), cy + (y - cy) * (1.12 - k * 0.07)])), tone, null);
});

// 首すじから うしろへ だんだん こく なる 色（うろこの 線用。頭の うしろで きゅうに うろこが 始まると かぶとに 見える）
const fadeIn = (ctx, put, x0, x1, color, a) => ({
  grad: lgrad(ctx, ...put.at([x0, 0]), ...put.at([x1, 0]), [`rgba(${color},0)`, `rgba(${color},${a})`]), flat: `rgba(${color},${a})`, until: x1 + 3,
});

// 目: ひとみは 大きく くろく、まわりは くすんだ きんぞくの 色の ほそい わ（まっ白い わは まんがの 目に なる）
function fishEye(ctx, clip, x, y, r, { iris, ink, pr = 0.6, socket = 0.3 }) {
  within(ctx, clip, () => disc(ctx, x, y, r * 1.45, rgrad(ctx, x, y, r * 1.45, [`rgba(${ink},${socket})`, `rgba(${ink},0)`], x, y, r * 0.95)));
  disc(ctx, x, y, r, rgrad(ctx, x - r * 0.2, y + r * 0.5, r * 1.6, iris), `rgba(${ink},0.85)`, 0.42);
  disc(ctx, x, y, r * pr + 0.35, 'rgba(20,14,10,0.35)');
  disc(ctx, x, y, r * pr, '#0b0a0c');
  oval(ctx, x + r * 0.12, y + r * 0.26, r * 0.3, r * 0.18, 'rgba(120,130,160,0.28)');
  disc(ctx, x - r * 0.2, y - r * 0.24, r * 0.14, 'rgba(255,255,255,0.92)');
}

// 頭の 先（face = 下 → 上 の 点）と せなか・おなかの 線を つないだ、尾で とじない ふちの 線。xEnd = 尾びれの ふちへ つながる ところ
const upTo = (line, x) => [...line.filter((q) => q[0] < x - 0.5), [x, edgeY(line, x)]];
const rimOf = (put, top, face, bot, xEnd) => put([...upTo(top, xEnd).reverse(), ...face.slice().reverse(), ...upTo(bot, xEnd)]);

// ---------- シロギス ----------

// とても ほそい、すきとおる ような すなちの さかな。頭を ややさげて およぐ（すなの 中の えさを さがす すがた）。
// すなは 描かない: うすい 1すじに すると からだの 下に うく ぼうに 見えた。さかな だけの ほうが 形も よく わかる。
// 写真で はかった 比（07・04・08。TL = 1）: からだの 高さ 0.16・あたま 0.235・目の まんなか 0.10（あたまの 0.44）・目の 大きさ あたまの 1/5・
// 尾の つけねの 高さ 0.06・尾びれの はば 0.16。口先は からだの まんなかの 線より 下（おなかは ほとんど 平ら、せなかが 口先へ 長く おりる）。
// 第1せびれ 0.33〜0.49・第2せびれ 0.52〜0.84・しりびれ 0.52〜0.82（第2せびれと むかいあう）。
// 絵: TL 170・高さ 27.1（0.16）・あたま 40（0.235）・目 -67.4
const KI_TOP = [[-85, 3], [-82, 1.1], [-77, -1.8], [-70, -5.4], [-62, -8.8], [-53, -11.6], [-42, -13.4], [-28, -13.8], [-12, -13.2], [6, -11.6], [24, -9.4], [40, -7.2], [52, -5.7], [62, -5], [69, -5.2]];
const KI_BOT = [[-85, 5], [-81, 6.3], [-76, 7.6], [-68, 9.4], [-58, 11.2], [-46, 12.7], [-30, 13.3], [-12, 13], [6, 11.8], [24, 9.7], [40, 7.3], [52, 5.7], [62, 5], [69, 5.2]];
const KI_FACE = [[-85.7, 4.2]];
const sillago = {
  group: 'perch', level: 2, similar: ['sardine', 'halfbeak', 'horsemackerel'],
  box: [-86, -27, 85, 24],
  draw(ctx) {
    const put = pose({ deg: -4, y: 1, bend: (x) => (x > 0 ? -((x / 85) ** 2) * 6 : 0) });
    const F = frame(KI_TOP, KI_BOT, put);
    const body = put([...KI_FACE, ...KI_TOP, [72, 0], ...KI_BOT.slice().reverse()]);
    const ink = '96,78,58';
    // すきとおる ひれ: うすい すなの 色に、すじだけ はっきり
    const glass = ['rgba(222,206,178,0.95)', 'rgba(236,226,208,0.72)', 'rgba(240,233,220,0.6)'];
    const d2 = along(KI_TOP, 4, 58, 20, 0.9);
    const d2f = veil(ctx, put, d2, rise(d2, [3.4, 7.8, 7.6, 7, 6.4, 5.8, 5.2, 4.4, 2.4], -1, 0.62), { tone: glass, ink, n: 22, ray: 0.45, edge: 0.7 });
    const d1 = along(KI_TOP, -29, -2, 12, 0.9);
    const d1f = veil(ctx, put, d1, rise(d1, [11, 15.4, 14.4, 12, 9, 6, 3.4, 1], -1, 0.66), { tone: glass, ink, n: 11, spines: 11, notch: 0.1, edge: 0.75 });
    const an = along(KI_BOT, 8, 56, 18, -0.9);
    const anf = veil(ctx, put, an, rise(an, [2.4, 5.8, 5.8, 5.4, 5, 4.6, 3.8, 2], 1, 0.6), { tone: ['rgba(246,238,226,0.95)', 'rgba(244,238,228,0.75)', 'rgba(242,238,232,0.6)'], ink, n: 21, ray: 0.36, edge: 0.65 });
    const pv = [[-39, 12], [-33, 12.4]];
    const pvf = veil(ctx, put, pv, [[-20, 19.4], [-21, 17.6], [-24, 15]], { s0: [[-32, 16]], tone: glass, ink, n: 6, spines: 1, ray: 0.3, edge: 0.7 });
    skin(ctx, body, F, [
      [0, '#9c8461'], [0.1, '#b39a74'], [0.22, '#c8b08c'], [0.33, '#d8c1a6'], [0.4, '#dcc4bf'], [0.47, '#cfc0dc'], [0.54, '#c4d0e8'],
      [0.61, '#dcd6e6'], [0.69, '#efd9d8'], [0.8, '#f9ece7'], [0.92, '#fffaf6'], [1, '#eee2d8'],
    ]);
    within(ctx, body, () => {
      // にじいろの てり: 見る むきで 色が かわるので、頭から 尾へ 色を うつして いく。ぎんの 上の うすい てりに とどめる
      // （写真 04・07 は あおむらさきの てりが ぎんに とけて いる。こいと 色の おびを まいた さかなに 見える）
      const g = (list) => lgrad(ctx, ...put.at([-46, 0]), ...put.at([66, 0]), list);
      const lineA = F.line(0.47, -44, 64);
      const lineB = F.line(0.64, -40, 62);
      const A = ['rgba(186,120,232,0)', 'rgba(150,120,240,A)', 'rgba(104,160,248,A)', 'rgba(120,205,222,A)', 'rgba(176,150,240,A)', 'rgba(244,150,190,A)', 'rgba(250,176,150,0)'];
      const B = ['rgba(250,160,190,0)', 'rgba(252,150,176,A)', 'rgba(250,170,196,A)', 'rgba(196,170,244,A)', 'rgba(250,164,170,A)', 'rgba(252,190,150,0)'];
      for (const [w, a] of [[7.4, 0.07], [5.4, 0.07], [3.4, 0.07], [1.8, 0.05]]) {
        stroke(ctx, lineA, g(A.map((c) => c.replace('A', a))), w);
        stroke(ctx, lineB, g(B.map((c) => c.replace('A', a))), w);
      }
      glow(ctx, F.line(0.56, -42, 60), 2.2, '255,255,255', 0.55);
      glow(ctx, F.line(0.86, -50, 56), 3.6, '255,255,255', 0.5);
      glow(ctx, F.line(0.16, -40, 60), 2, '255,244,220', 0.2);
    });
    const trunk = put([[-56, -16], [-44.6, -8], [-43, -4], [-42.6, 2], [-45, 9], [-49, 14, 1], [70, 16], [74, 0], [70, -16]]);
    within(ctx, trunk, () => bodyScales(ctx, body, F, -56, 66, 2.1, 13, fadeIn(ctx, put, -56, -40, '110,84,70', 0.25), fadeIn(ctx, put, -56, -40, '255,255,255', 0.28), 0.28));
    // 側線: 肩から まんなかへ ゆるく おりる（写真 08）
    stroke(ctx, [...F.line(0.3, -43, -30, 3), ...F.line(0.38, -16, 64, 10)], 'rgba(120,92,70,0.32)', 0.4);
    // あたま: うろこの ない はだ。口先は うすい ピンク、ほおは ぎんいろに 光る
    const head = put([...KI_FACE, ...upTo(KI_TOP, -47), [-43.4, -6], [-42.6, 2], [-45, 9], ...upTo(KI_BOT, -48).reverse()]);
    within(ctx, body, () => within(ctx, head, () => {
      shape(ctx, head, lgrad(ctx, ...put.at([-86, 0]), ...put.at([-56, 0]), ['rgba(206,138,128,0.75)', 'rgba(224,170,160,0.45)', 'rgba(232,200,190,0)']), null);
      glow(ctx, put([[-82, 4], [-70, 3.4], [-61, 3]]), 10, '238,206,198', 0.7); // にじいろの 帯を はなさきまで のばさない（目を とおる すじに 見える）
      glow(ctx, put([[-84, 1], [-72, -5], [-58, -10.6], [-46, -12.8]]), 5, '122,92,66', 0.5); // あたまの 上は こい
      glow(ctx, put([[-60, 1], [-57, 4.6], [-60, 8]]), 4.6, '236,246,250', 0.85);
    }));
    rim(ctx, body, rimOf(put, KI_TOP, KI_FACE, KI_BOT, 64), 3, 0.34, '84,62,44');
    gill(ctx, put, body, [[-49.4, 11.8], [-45, 8.6], [-42.8, 2], [-43.8, -5.6], [-47.4, -9.6]], ink, 0.5);
    plate(ctx, put, body, [[-56.6, -4.6], [-52, -7.4], [-46.6, -8.6], [-43.8, -5.6], [-42.8, 2], [-45, 8.6], [-51, 10], [-55.8, 6], [-55.2, 1]], 'rgba(196,222,232,0.02)', 'rgba(236,244,246,0.13)');
    glow(ctx, put([[-50.6, -5.6], [-48.4, -6.6]]), 3, '140,196,208', 0.6); // えらぶたの 上の あおい 光（写真 04・08）
    taper(ctx, put([[-56.8, -4.6], [-55.2, 1], [-55.8, 6], [-59.6, 9.6]]), 0.5, `rgba(${ink},0.5)`);
    stroke(ctx, rimOf(put, KI_TOP, KI_FACE, KI_BOT, 60), 'rgba(92,72,52,0.9)', 0.55);
    // 尾びれは からだの 上に、つけねを すきとおらせて かさねる（はだから そのまま 尾びれに かわる）
    const tail = veil(ctx, put, [[57, -5.3], [59, 0], [57, 5.3]], [[84.6, -13.6], [83, -7], [81.4, 0], [82.6, 7], [84, 13.4]], {
      s0: [[65, -5.2], [71, -7.6], [78, -10.9]], s1: [[77.4, 10.8], [71, 7.6], [65, 5.2]], ink, n: 19, line: 0.45, edge: 0.75, from: 0.5,
      tone: ['rgba(222,206,178,0)', 'rgba(224,208,180,0.45)', 'rgb(230,217,193)', 'rgba(236,226,206,0.92)', 'rgba(238,230,216,0.9)'],
    });
    within(ctx, tail, () => glow(ctx, put([[80, 13.4], [83, 6], [81.6, 0]]), 5, '70,58,48', 0.4)); // 下の 先の くろずみ（写真 07）
    for (const [f, b] of [[d1f, d1], [d2f, d2]]) root(ctx, put, f, b, 5, '176,152,116');
    root(ctx, put, anf, an, 4.4, '244,232,222');
    root(ctx, put, pvf, pv, 4, '240,227,217');
    // 口: 口先の 下に 小さく、目まで とどかない
    taper(ctx, put([[-85.4, 4.6], [-83, 5], [-80.8, 5.4], [-78.8, 5.6]]), 0.62, 'rgba(84,48,40,0.85)');
    disc(ctx, ...put.at([-75.6, -1.4]), 0.42, 'rgba(70,48,40,0.7)');
    fishEye(ctx, body, ...put.at([-67.4, -1.8]), 3.6, { iris: ['#efe3b8', '#c0a870', '#6e5a3a'], ink: '64,48,36', pr: 0.7 });
    // むなびれ（すきとおり、からだが すける）
    const pc = [[-42.4, 1], [-42.8, 5]];
    const pcf = veil(ctx, put, pc, [[-22, 4.4], [-22.6, 7], [-28, 9.4]], { s0: [[-32, 0.8]], s1: [[-36, 8]], tone: ['rgba(236,220,196,0.75)', 'rgba(246,238,226,0.45)', 'rgba(250,246,238,0.4)'], ink, n: 9, line: 0.38, edge: 0.6, ray: 0.3 });
    root(ctx, put, pcf, pc, 4, '240,222,214', 0.7);
  },
};

// ---------- アマダイ ----------

// しかくい あたまの さかな。うみの そこの あなの 上に 浮く ときの、ほとんど まっすぐな すがた。口は とじる（写真の つき出た 口は つり上げられた とき）。
// 写真で はかった 比（10・08・03。TL = 1）: からだの 高さ 0.226・あたま 0.22〜0.24・目の まんなか 0.065・目の 大きさ（ぎんの わ まで）あたまの 0.32（10・08・03 は 0.32〜0.35、09 は 0.25）・
// 目の 上の はしは せなかの 線に ほとんど つく・口は 0.65・尾の つけねの 高さ 0.092・尾びれの はば 0.22。せびれ 0.26〜0.76（ひくく おなじ 高さ）・しりびれ 0.50〜0.755。
// きいろい まだら 0.36〜0.48（たての 2〜3れつ、とぎれとぎれ。03・04・05 では ふちが ピンクに とけて いる）。
// 目の うしろの ぎんの 三角は 目の はばの 0.45〜0.55（10。目に つく がわが ひろい）。
// 絵: TL 164・高さ 37.6（0.229）・あたま 39（0.24）・目 -70.4（0.07）・目の 大きさ 12.6（0.32）・三角 6.4（目の 0.5）
const AM_TOP = [[-82.8, 3], [-81.8, -3.2], [-79.4, -9.2], [-75.2, -13.8], [-69.4, -16.8], [-60, -18.2], [-48, -18.7], [-32, -18.8], [-14, -18.1], [4, -16.2], [22, -13.3], [38, -10.2], [48, -8.4], [54, -7.8], [62, -7.9]];
const AM_BOT = [[-81.2, 9.6], [-77.6, 12], [-70, 14.6], [-60, 16.6], [-48, 18], [-34, 18.8], [-20, 18.6], [-6, 17.4], [8, 15.2], [24, 12], [38, 9.2], [48, 7.7], [54, 7.3], [62, 7.5]];
const AM_FACE = [[-82.4, 8], [-82.2, 6.8], [-83, 5.2]]; // 下くちびる・口の きれめ・上くちびる
// きいろい まだら [x, v, よこの 半分, たての 半分, こさ]。れつを そろえず、とぎれた 雲の ように ちらす（そろえると ペンキの たれた あとに 見えた）
const AM_GOLD = [
  [-14, 0.24, 11, 9, 0.16], // ぜんたいの うすい きいろみ（1まいずつの まだらを つなぐ）
  [-22.4, 0.1, 2.4, 2.8, 0.42], [-21, 0.21, 2.8, 3, 0.56], [-23.2, 0.33, 1.7, 2, 0.3],
  [-13.8, 0.06, 2.4, 2.4, 0.4], [-12.6, 0.19, 2.2, 2.4, 0.38], [-14.6, 0.32, 3.3, 3.4, 0.66], [-11.8, 0.45, 2.3, 2.6, 0.5], [-14.6, 0.56, 1.7, 2, 0.26],
  [-5, 0.13, 2.6, 2.8, 0.46], [-3.8, 0.27, 1.8, 2.2, 0.36],
];
const tilefish = {
  group: 'perch', level: 2, similar: ['goldenThread', 'gurnard', 'kobudai'],
  box: [-84, -28, 84, 28],
  draw(ctx) {
    const put = pose({ deg: 2, bend: (x) => (x > 6 ? ((x - 6) / 76) ** 2 * -4 : 0) });
    const F = frame(AM_TOP, AM_BOT, put);
    const body = put([...AM_FACE, ...AM_TOP, [66, 0], ...AM_BOT.slice().reverse()]);
    const ink = '118,40,42';
    const blue = '56,70,104';
    // せびれ: 長く ひくく、うしろの すじほど ねて 先が とがる
    const d = along(AM_TOP, -39, 43, 24, 1.1);
    const df = veil(ctx, put, d, rise(d, [5, 8.8, 9.8, 10, 10, 10, 10.2, 10.4, 9.8], -1, [0.5, 1]), {
      tone: ['rgba(214,104,98,0.95)', 'rgba(238,162,150,0.85)', 'rgba(248,206,194,0.78)'], ink, n: 25, spines: 7, notch: 0.07, ray: 0.5,
    });
    const an = along(AM_BOT, 0, 42, 18, -1);
    const anf = veil(ctx, put, an, rise(an, [4, 8.6, 9.2, 9, 8.8, 8.6, 8], 1, [0.6, 1]), {
      tone: ['rgba(240,232,232,0.95)', 'rgba(200,206,214,0.88)', 'rgba(146,160,180,0.85)'], ink: blue, // 青は はいいろに よせる（写真 03・04 の くすんだ あおはいいろ）
      n: 17, spines: 2, ray: 0.42, edge: 0.75,
    });
    const pv = [[-45, 16.6], [-38, 17.2]];
    const pvf = veil(ctx, put, pv, [[-23, 27.6], [-23.4, 25], [-27.4, 20.6]], { s0: [[-36, 23.4]], tone: ['rgba(252,232,226,0.95)', 'rgba(250,222,214,0.88)', 'rgba(244,206,198,0.85)'], ink, n: 7, spines: 1, ray: 0.36, edge: 0.75 });
    skin(ctx, body, F, [[0, '#ba5663'], [0.1, '#c96a74'], [0.22, '#d88284'], [0.34, '#e49e9a'], [0.48, '#edb2aa'], [0.62, '#f4cfc9'], [0.75, '#f9e8e5'], [0.88, '#fdf9f8'], [1, '#efe4e2']]);
    within(ctx, body, () => {
      glow(ctx, F.line(0.38, -40, 58), 7, '255,214,196', 0.3);
      glow(ctx, F.line(0.5, -40, 56), 5, '246,242,250', 0.4); // わきの ぎんの てり（写真 08・10）
      glow(ctx, F.line(0.7, -40, 56), 6, '255,255,255', 0.5);
      glow(ctx, F.line(0.12, -36, 56), 3, '255,190,176', 0.16);
    });
    const trunk = put([[-60, -20], [-46, -13], [-42.4, -8], [-41.6, -1], [-43, 9], [-49, 19, 1], [64, 22], [68, 0], [64, -22]]);
    within(ctx, trunk, () => {
      const r = seeded(26021);
      within(ctx, body, () => {
        // うろこの ぎんの ひかり: 1まいずつ つよさを かえる（同じ つよさだと あみに 見える）。3だんに まとめて 1回で ぬる
        const spark = [[], [], []];
        eachScale(F, -60, 60, 2.85, 14, ([px, py], dir, x, v) => {
          const k = r() * Math.sin(PI * Math.min(1, v + 0.12));
          if (k > 0.25) spark[k > 0.72 ? 2 : k > 0.48 ? 1 : 0].push([px, py, dir]);
        });
        spark.forEach((list, i) => {
          ctx.beginPath();
          for (const [px, py, dir] of list) {
            ctx.moveTo(px, py);
            ctx.ellipse(px - 0.3, py, 0.68, 1.05, dir, 0, PI * 2);
          }
          ctx.fillStyle = `rgba(255,250,252,${[0.13, 0.22, 0.34][i]})`;
          ctx.fill();
        });
        // きいろい まだら: ふちの ない ぼかしを ちらし、その 中の うろこを すこしだけ こく（ふちは ピンクに とける）
        for (const [cx, v, w, h, a] of AM_GOLD) {
          const [px, py] = F.at(cx, v);
          const col = v < 0.16 ? '214,142,44' : '242,186,52'; // 赤の こい せなかでは くすんだ きいろに 見える
          oval(ctx, px, py, w * 1.25, h * 1.2, rgrad(ctx, px, py, h * 1.2, [`rgba(${col},${a * 1.2})`, `rgba(${col},${a})`, `rgba(${col},${a * 0.45})`, `rgba(${col},0)`]), null, 0, 0.12);
        }
        eachScale(F, -60, 0, 2.85, 14, ([px, py], dir, x, v) => {
          if (x < -27) return;
          let near = 0;
          for (const [cx, cv, w, h, a] of AM_GOLD.slice(1)) {
            const d = ((x - cx) / w) ** 2 + (((v - cv) * 36) / h) ** 2;
            near = Math.max(near, a * (1 - d * 0.8));
          }
          const k = near * (0.35 + r() * 0.65);
          if (k > 0.08) oval(ctx, px, py, 1.35, 1.45, `rgba(242,186,40,${(k * 0.62).toFixed(2)})`, null, 0, dir);
        });
      });
      bodyScales(ctx, body, F, -60, 62, 2.85, 14, fadeIn(ctx, put, -60, -42, '132,54,62', 0.3), fadeIn(ctx, put, -60, -38, '255,246,246', 0.42), 0.3);
    });
    stroke(ctx, [...F.line(0.14, -43, -20, 4), ...F.line(0.2, 0, 58, 8)], 'rgba(120,34,40,0.4)', 0.45); // 側線は せなかに ちかい
    // あたま: うろこの すくない なめらかな はだ。目の 前と ほおは 赤み、のどは まっ白
    const head = put([...AM_FACE, ...upTo(AM_TOP, -46), [-42.6, -11], [-41, -1], [-42.6, 9], ...upTo(AM_BOT, -49).reverse()]);
    within(ctx, body, () => within(ctx, head, () => {
      glow(ctx, put([[-79.6, -5], [-78.6, 0], [-78, 5]]), 7, '238,150,136', 0.6);
      glow(ctx, put([[-72, 3], [-64, 2.4], [-57, 4]]), 13, '232,136,120', 0.55);
      glow(ctx, put([[-77, 11], [-68, 12.6], [-56, 14.4]]), 5.4, '255,255,255', 0.85);
      glow(ctx, put([[-75, -1.4], [-71, 0.6]]), 5.4, '248,206,86', 0.6); // 目の 下の きいろみ（写真 09・10）
    }));
    rim(ctx, body, rimOf(put, AM_TOP, AM_FACE, AM_BOT, 58), 3.6, 0.3, '116,34,50');
    gill(ctx, put, body, [[-50.6, 17.2], [-44.6, 12], [-41.2, 2], [-41.4, -6], [-44.6, -12]], ink, 0.55);
    plate(ctx, put, body, [[-54.8, -8], [-50, -11.4], [-44.6, -12], [-41.6, -6], [-41.2, 2], [-44.6, 11], [-52, 11], [-54, 8.4], [-52.6, 0]], 'rgba(206,92,70,0.04)', 'rgba(255,222,176,0.14)'); // うすい きん（写真 03・09）
    taper(ctx, put([[-54.8, -8], [-52.6, 0], [-54, 8.4], [-61, 13.4]]), 0.55, `rgba(${ink},0.5)`);
    stroke(ctx, rimOf(put, AM_TOP, AM_FACE, AM_BOT, 50), 'rgba(96,22,30,0.92)', 0.62);
    // 尾びれ: うしろの ふちは ほとんど まっすぐ、かどは とがる。上は 赤み・まんなかに きいろい すじ 5本・下は あおむらさき
    const tb = [[47, -8.6], [49, 0], [47, 7.9]];
    const tt = [[80.6, -18], [79.4, -11], [78.8, -4], [79, 4], [80.4, 11], [82.6, 18]];
    veil(ctx, put, tb, tt, {
      s0: [[56, -7.9], [63, -9.4], [72, -13.8]], s1: [[73, 13.8], [63, 9], [56, 7.4]], ink: '84,48,70', n: 21, ray: 0.45, line: 0.5, from: 0.5,
      tone: ['rgba(226,140,128,0)', 'rgba(228,146,134,0.45)', 'rgb(226,156,148)', 'rgba(222,170,170,0.95)', 'rgba(206,164,178,0.95)'],
      paint: (b, t) => {
        const at = (i, k) => put.at([b[i][0] + (t[i][0] - b[i][0]) * k, b[i][1] + (t[i][1] - b[i][1]) * k]);
        // 下の 3分の1の あおむらさきと 上の ふちの 赤み: つけねと さかいめは ぼかす
        const wash = (i0, i1, c, a) => shape(ctx, [at(i0, 0.1), at(i0, 0.6), at(i0, 1.06), at(i1, 1.06), at(i1, 0.6), at(i1, 0.1)], lgrad(ctx, ...at(10, 0.22), ...at(10, 0.8), [`rgba(${c},0)`, `rgba(${c},${a})`, `rgba(${c},${a})`]), null);
        for (let i = 0; i < 9; i++) wash(12 + (i >> 1), 20, '62,80,170', 0.09);
        for (let i = 0; i < 6; i++) wash(0, 5 - i, '204,70,76', 0.09);
        for (const [i, k0, w, c] of [[3, 0.42, 1.5, 0.3], [6, 0.3, 1.9, -0.2], [9, 0.34, 2.1, 0.25], [12, 0.28, 1.9, -0.25], [15, 0.4, 1.5, 0.2]]) {
          const [p, q, e] = [at(i, k0), at(i, 0.66), at(i, 1.03)];
          const l = [p, [q[0], q[1] + c * 1.6], e];
          shape(ctx, snake(l, [0.2, w * 1.4, w * 1.7], 14).outline, 'rgba(250,214,60,0.4)', null);
          shape(ctx, snake(l, [0.1, w * 0.85, w * 1.1], 14).outline, '#f4c81e', null);
        }
      },
    });
    root(ctx, put, df, d, 5, '200,96,100');
    root(ctx, put, anf, an, 3.4, '243,228,226');
    root(ctx, put, pvf, pv, 4, '243,226,223');
    // 口: ひくい ところに 小さく。くちびるは すこし あつく 白っぽい。すじは ほぼ まっすぐ
    within(ctx, body, () => glow(ctx, put([[-82, 5.6], [-79, 6], [-76, 7.2]]), 6, '255,230,222', 0.75));
    taper(ctx, put([[-82.3, 6.8], [-79.6, 7.3], [-77, 7.7], [-74.6, 7.8]]), 0.7, 'rgba(92,26,30,0.85)');
    taper(ctx, put([[-79.4, 3.6], [-75.4, 4.4], [-72.6, 6.6]]), 0.4, `rgba(${ink},0.45)`);
    disc(ctx, ...put.at([-79.4, -4]), 0.5, 'rgba(90,24,28,0.75)');
    // 目の うしろの 下の ぎんの 三角: 目に つく がわが ひろく、下へ ほそく きえる（ふちの 線を 引くと きばや なみだに 見えた）
    const tri = [[-68.4, -3], [-64.6, -4.6], [-62.4, -8.4], [-61.4, -6], [-60.4, -3.2], [-60.4, -0.6], [-61.6, 0.9], [-63.4, 0.2], [-66, -1.2]];
    const mid = [-62.8, -2.6];
    for (let k = 0; k < 9; k++) {
      const z = 1.3 - k * 0.075;
      shape(ctx, put(tri.map(([x, y]) => [mid[0] + (x - mid[0]) * z, mid[1] + (y - mid[1]) * z])), `rgba(${k < 5 ? '240,220,222' : '250,246,247'},${0.1 + k * 0.045})`, null);
    }
    within(ctx, put(tri), () => glow(ctx, put([[-64.4, 0.4], [-61.8, -0.2], [-60.8, -2.6], [-61.2, -5]]), 2.6, '178,166,186', 0.42)); // しんじゅの ような かげ
    const [ex, ey] = put.at([-69.8, -8.6]);
    fishEye(ctx, body, ex, ey, 6.3, { iris: ['#f1efe9', '#cfcdcd', '#7c7a84'], ink: '84,34,44', pr: 0.58 });
    // ぎんの わは 上と 下が くろずむ（写真 08・10。いちように 明るい わは まんがの 目に なる）
    for (const [a0, a1, w, c] of [[-2.5, -0.7, 2, '58,58,70'], [0.9, 2.3, 1.7, '70,66,72'], [-0.5, 0.7, 0.7, '150,140,120']]) {
      const arc = Array.from({ length: 6 }, (_, i) => {
        const t = a0 + ((a1 - a0) * i) / 5;
        return [ex + Math.cos(t) * 4.7, ey + Math.sin(t) * 4.7];
      });
      glow(ctx, arc, w, c, 0.5, 6);
    }
    // むなびれ: ながく 先が とがり、うすい ピンクに すける
    const pc = [[-40.6, 1.6], [-41.4, 7.4]];
    const pcf = veil(ctx, put, pc, [[-10.6, 8.8], [-13.4, 11], [-22, 13], [-31, 12]], { s0: [[-32, 1.4], [-20, 4.4]], s1: [], tone: ['rgba(240,166,152,0.8)', 'rgba(250,204,194,0.55)', 'rgba(253,226,218,0.5)'], ink, n: 13, ray: 0.36, edge: 0.7, line: 0.42 });
    root(ctx, put, pcf, pc, 5, '240,160,144', 0.7);
  },
};

// ---------- イトヨリダイ ----------

// 口先の とがった、すらりと した ピンクの さかな。頭を すこし 上げて のぼり、尾の 糸を 白い ところへ ながす。
// 写真で はかった 比（04・01・08・14。TL = 1、糸は 入れない）: からだの 高さ 0.233・あたま 0.22・目の まんなか 0.082（あたまの 0.37）・目の 大きさ（赤い わ まで）0.058・
// 口先は からだの まんなかの 線より 0.03 下（あたまの 上は まるく おり、おなかは ひらたい）・尾の つけねの 高さ 0.068・尾びれの はば 0.17〜0.2。
// せびれ 0.25〜0.735（高さ 0.08）・しりびれ 0.53〜0.71・はらびれの 長さ 0.22・糸の 長さ 0.17（04）〜0.33（08）。きいろい 線 6本。
// 絵: TL 150・高さ 35.8（0.239）・あたま 34（0.227）・目 -69.6（0.083）・糸 37（0.25）
const IT_TOP = [[-82, 4.8], [-79.2, 0.2], [-75, -4.3], [-69.7, -8.5], [-64.6, -11.6], [-55, -15.2], [-44, -17.5], [-30, -18.2], [-13, -17.4], [6.5, -14.9], [24, -11.2], [38, -7.8], [46, -6.4], [52, -6.2]];
const IT_BOT = [[-81.4, 7], [-78, 10.2], [-71, 13.2], [-61, 15.4], [-47, 17], [-32, 17.6], [-18, 17.2], [-4, 15.8], [11, 12.6], [26, 8.2], [38, 5], [46, 4], [52, 4.2]];
const IT_FACE = [[-82, 6.6], [-81.6, 5.9]];
// きいろい 線 [v, 太さ, はじまりの x]。間かくと 太さは すこしずつ ちがう（同じ 線を 定規で ならべると 紙テープに なる）
const IT_LINES = [[0.125, 0.9, -40], [0.255, 1.2, -44.6], [0.39, 1.5, -45], [0.51, 1.7, -44], [0.625, 1.6, -43], [0.735, 1.25, -42]];
const goldenThread = {
  group: 'perch', level: 3, similar: ['seabream', 'tilefish'],
  box: [-84, -32, 107, 32],
  draw(ctx) {
    const put = pose({ deg: 6, y: 1, bend: (x) => (x > 0 ? ((x / 70) ** 2) * -5 : 0) });
    const F = frame(IT_TOP, IT_BOT, put);
    const body = put([...IT_FACE, ...IT_TOP, [56, -1], ...IT_BOT.slice().reverse()]);
    const ink = '140,56,84';
    // せびれ: うすい ピンクの まくに、上の ふちと つけねの きいろ。とげの 先が すこし 出る
    const d = along(IT_TOP, -45, 28, 22, 1.1);
    const dt = rise(d, [8.6, 12.4, 12.8, 12.8, 12.6, 12.2, 11.8, 11.4, 10.6], -1, [0.42, 0.95]);
    const df = veil(ctx, put, d, dt, {
      tone: ['rgba(242,176,190,0.95)', 'rgba(248,208,216,0.82)', 'rgba(250,220,226,0.8)'], ink, n: 19, spines: 10, notch: 0.09, ray: 0.45, edge: 0.75,
      paint: (b, t) => {
        const at = (k) => put(b.map((p, i) => [p[0] + (t[i][0] - p[0]) * k, p[1] + (t[i][1] - p[1]) * k]));
        stroke(ctx, at(0.27), 'rgba(250,214,60,0.9)', 1.5);
        stroke(ctx, at(0.93), 'rgba(250,214,60,0.5)', 5);
        stroke(ctx, at(0.96), '#f8cf1e', 3.4);
      },
    });
    const an = along(IT_BOT, -2, 25, 14, -1);
    const anf = veil(ctx, put, an, rise(an, [5.4, 9.2, 9, 8.6, 8.4, 8, 7.2], 1, 0.6), {
      tone: ['rgba(250,232,236,0.95)', 'rgba(226,226,242,0.82)', 'rgba(214,218,240,0.8)'], ink: '110,84,130', n: 12, spines: 3, ray: 0.4, edge: 0.7,
      paint: (b, t) => {
        const at = (k) => put(b.map((p, i) => [p[0] + (t[i][0] - p[0]) * k, p[1] + (t[i][1] - p[1]) * k]));
        stroke(ctx, at(0.5), 'rgba(248,212,62,0.95)', 1.2);
        stroke(ctx, at(0.95), 'rgba(248,212,62,0.7)', 1.4);
      },
    });
    // はらびれ: ながく とがる
    const pv = [[-46, 15.8], [-39.4, 16.4]];
    const pvf = veil(ctx, put, pv, [[-14, 31.6], [-19.6, 26.4], [-26.6, 20.8]], { s0: [[-37, 23], [-26, 28.2]], tone: ['rgba(254,244,242,0.95)', 'rgba(253,232,228,0.8)', 'rgba(252,222,214,0.8)'], ink, n: 7, spines: 1, ray: 0.4, edge: 0.75,
      paint: (b, t) => glow(ctx, put([b[1], [(b[1][0] + t[1][0]) / 2, (b[1][1] + t[1][1]) / 2], t[1]]), 2.6, '248,206,60', 0.8), // まんなかの きいろ（写真 01・14）
    });
    skin(ctx, body, F, [[0, '#cb7683'], [0.1, '#d58791'], [0.24, '#e19ba7'], [0.4, '#ebb3bb'], [0.56, '#f3cbce'], [0.7, '#fbe4e4'], [0.84, '#fffbf9'], [1, '#f4e6dc']]);
    within(ctx, body, () => {
      // せなか寄りの うしろに むらさきの てり（写真 01・08・14）
      for (const [v, a] of [[0.19, 0.3], [0.33, 0.3], [0.45, 0.2]]) {
        const col = (k) => `rgba(122,84,176,${(a * k) / 5})`;
        for (let k = 1; k <= 5; k++) stroke(ctx, F.line(v, -30, 50), lgrad(ctx, ...put.at([-30, 0]), ...put.at([50, 0]), [col(0), col(0.8), col(1), col(0.5)]), k * 0.75);
      }
      glow(ctx, F.line(0.8, -46, 44), 6, '255,255,255', 0.5);
    });
    const trunk = put([[-64, -20], [-50.6, -12.6], [-47.6, -8], [-46.6, 0], [-48, 9], [-54, 18, 1], [54, 20], [56, 0], [54, -22]]);
    within(ctx, trunk, () => {
      bodyScales(ctx, body, F, -64, 52, 2.4, 15, fadeIn(ctx, put, -64, -46, '140,60,92', 0.26), fadeIn(ctx, put, -64, -42, '255,255,255', 0.27), 0.28);
      within(ctx, body, () => {
        for (const [v, w, x0] of IT_LINES) {
          const l = F.line(v, x0, 54, 16);
          const ws = [0.5, 1, 1.05, 1, 0.95, 0.85, 0.7, 0.55].map((k) => k * w);
          shape(ctx, snake(l, ws.map((k) => k * 1.7), 40).outline, 'rgba(252,226,110,0.4)', null);
          shape(ctx, snake(l, ws, 40).outline, 'rgba(243,201,28,0.94)', null);
        }
        glow(ctx, F.line(0.985, -52, 48), 2.4, '250,220,90', 0.7); // おなかの ふちも うすく きいろい
      });
    });
    // あたま
    const head = put([...IT_FACE, ...upTo(IT_TOP, -50), [-47.6, -10], [-46.4, 0], [-47.6, 8], ...upTo(IT_BOT, -53).reverse()]);
    within(ctx, body, () => within(ctx, head, () => {
      glow(ctx, put([[-74, 4], [-66, 5], [-58, 5]]), 10, '242,176,176', 0.5);
      glow(ctx, put([[-79, 8.8], [-68, 12], [-56, 14.6]]), 4.6, '255,255,255', 0.75);
      stroke(ctx, put([[-80.6, 3.8], [-77.8, 1.8], [-74.4, -1]]), 'rgba(250,216,70,0.55)', 2.2); // 上くちびるから 目へ みじかい きいろい 線（写真 05・06）
      stroke(ctx, put([[-80.6, 3.8], [-77.8, 1.8], [-74.4, -1]]), '#f2c51e', 1.1);
    }));
    rim(ctx, body, rimOf(put, IT_TOP, IT_FACE, IT_BOT, 48), 3.2, 0.28, '126,44,66');
    gill(ctx, put, body, [[-54, 15.6], [-49.4, 10], [-46.8, 2], [-47.2, -6], [-50, -11.4]], ink, 0.5);
    plate(ctx, put, body, [[-59, -6.6], [-55, -9.8], [-50, -11.4], [-47.4, -6], [-46.8, 2], [-49.4, 10], [-56, 10.4], [-58.4, 6.6], [-57.4, 0]], 'rgba(222,120,140,0.03)', 'rgba(255,238,222,0.15)');
    taper(ctx, put([[-59, -6.6], [-57.4, 0], [-58.4, 6.6], [-64, 11]]), 0.5, `rgba(${ink},0.5)`);
    // えらぶたの 上の うしろの 赤い しみ: 側線の はじまりに そって よこ長、ふちは くずれ、うろこが すける（写真 01・12・14。たての だ円は ボタンに 見えた）
    const red = [[-46.6, -11.3], [-45.4, -12.2], [-43.8, -12], [-42.2, -11.3], [-40.8, -10.5], [-41.9, -9.9], [-43.6, -9.8], [-45.4, -10.1]];
    for (const [z, a] of [[1.3, 0.14], [1.16, 0.2], [1, 0.5], [0.78, 0.6]]) shape(ctx, put(red.map(([x, y]) => [-43.8 + (x + 43.8) * z, -10.9 + (y + 10.9) * z])), `rgba(190,42,50,${a})`, null);
    within(ctx, put(red), () => bodyScales(ctx, body, F, -64, -38, 2.4, 15, 'rgba(110,20,36,0.28)', 'rgba(255,220,220,0.28)', 0.28));
    stroke(ctx, rimOf(put, IT_TOP, IT_FACE, IT_BOT, 39), 'rgba(122,36,66,0.9)', 0.58);
    // 尾びれ: 赤い ふたまた。上の ふちの きいろが そのまま 長い 糸に なる
    const tail = veil(ctx, put, [[37, -7.9], [39, -1], [37, 5.2]], [[70, -18.6, 1], [63.6, -9], [57.6, -1], [62, 7], [67.6, 16, 1]], {
      s0: [[45, -6.5], [53, -7.6], [61, -12]], s1: [[59, 9.4], [52, 5.2], [45, 4.1]], ink: '160,44,66', n: 21, ray: 0.45, line: 0.5, from: 0.5,
      tone: ['rgba(236,110,116,0)', 'rgba(236,110,114,0.4)', 'rgb(238,114,113)', 'rgba(244,136,128,0.95)', 'rgba(248,168,156,0.95)'],
    });
    // 上の ふちの きいろと 糸は 1本の 形: からだの はしから 太り、ひれの 先で ほそって そのまま 糸に なる
    // （べつべつに 描くと つなぎめが 出て、ひもを むすんだ ように 見えた）
    const gold = put([[42, -6.3], [50, -6.3], [57, -8.4], [63.4, -12.7], [69, -17.2], [75, -21.6], [82, -25], [89.6, -26.4], [97, -25.6], [104, -22.4]]);
    within(ctx, tail, () => glow(ctx, gold.slice(1, 5), 5.4, '248,206,60', 0.6)); // うすい きいろは ひれの 中だけに にじむ
    const thread = snake(gold, [0.05, 0.9, 2, 2.5, 2.1, 1.35, 1, 0.9, 0.8, 0.7, 0.6, 0.4], 64);
    shape(ctx, thread.outline, '#f0c21c', null);
    stroke(ctx, thread.up.slice(8), 'rgba(168,104,20,0.7)', 0.26);
    stroke(ctx, thread.down.slice(33), 'rgba(168,110,14,0.6)', 0.22); // 下の ふちは ひれの 外だけ
    root(ctx, put, df, d, 4, '222,130,150');
    root(ctx, put, anf, an, 4, '252,236,234');
    root(ctx, put, pvf, pv, 4, '244,228,226');
    // 口: 小さく、ほとんど まっすぐ
    taper(ctx, put([[-81.6, 6], [-79, 6.7], [-76.4, 7.3], [-74.2, 7.5]]), 0.6, 'rgba(112,30,50,0.85)');
    disc(ctx, ...put.at([-76.6, -1]), 0.42, 'rgba(110,30,50,0.75)');
    fishEye(ctx, body, ...put.at([-69.4, -2.8]), 4.3, { iris: ['#f6b27a', '#e06a3e', '#a83a30'], ink: '110,30,44', pr: 0.6 });
    // むなびれ: うすく すけて、下の きいろい 線が 見える
    const pc = [[-46, 2.4], [-46.8, 7.6]];
    const pcf = veil(ctx, put, pc, [[-20.4, 8], [-23, 10.6], [-30, 12.8], [-38, 12]], { s0: [[-38, 1.8], [-28, 4]], tone: ['rgba(246,176,178,0.7)', 'rgba(252,214,212,0.45)', 'rgba(253,228,226,0.45)'], ink, n: 12, ray: 0.32, edge: 0.65, line: 0.4 });
    root(ctx, put, pcf, pc, 4.4, '244,170,172', 0.7);
  },
};

// ---------- コノシロ ----------

// ひらたく 高い からだの ぎんいろの さかな。下を むきぎみに およぐ（どろの 上の 小さな えさを こしとる）。
// 写真で はかった 比（01・13・11。TL = 1、尾は 上下の 先の まんなかまで）: からだの 高さ 0.24（せびれの すぐ 前で いちばん 高い）・あたま 0.19〜0.2・
// 目の まんなか 0.046・目の 大きさ 0.04・目の 高さは 上から 0.4・肩の てん 0.214（はば 0.025・高さ 0.05、たてに 長い）・尾の つけねの 高さ 0.073・尾びれの はば 0.226。
// せびれ 0.36〜0.50（高さ 0.09、前の ふちは 大きく ねる）・はらびれ 0.42・しりびれ 0.60〜0.76（とても ひくい）。点の れつは せなか寄りに 8本。
// せびれの さいごの 糸は どの 写真でも はっきり 見えない。文の 資料（図鑑）の とおり 0.15 の 長さで、せなかの 上 0.025 ほどに ひくく 描く。
// 点は とても 小さい（はば 0.005〜0.007）。おなかの ふちは この 大きさでは なめらかに 見える。
// 絵: TL 160・高さ 38.4（0.24）・あたま 31（0.194）・目 -72.4（0.047）・肩の てん -45.6（0.215）
const KN_TOP = [[-80, 0.6], [-78.8, -2.6], [-76, -6.2], [-72.7, -9.2], [-69, -11.4], [-64, -13.4], [-55.3, -16.1], [-46, -17.9], [-37, -18.9], [-28, -19.1], [-21, -18.7], [-11, -17], [1, -14.8], [16, -11.9], [30, -9.1], [42, -7], [50, -6.2], [56, -6.4]];
const KN_BOT = [[-79.4, 4.2], [-77, 6.2], [-73, 8.4], [-67.8, 10.6], [-60.6, 13.2], [-53.5, 15.3], [-44.5, 17.3], [-35.6, 18.6], [-26.6, 19.2], [-17.6, 19.2], [-8, 18.6], [3, 17], [16, 14.2], [29, 10.4], [40, 7], [48, 5.4], [56, 5.4]];
const KN_FACE = [[-79.2, 3.6], [-80.2, 2.8]]; // 上あごの 先が すこし かぶさる
const gizzardShad = {
  group: 'herring', level: 2, similar: ['sardine', 'mackerel', 'horsemackerel'],
  box: [-82, -34, 83, 29],
  draw(ctx) {
    const put = pose({ deg: -5, bend: (x) => (x > 10 ? ((x - 10) / 72) ** 2 * 4 : 0) });
    const F = frame(KN_TOP, KN_BOT, put);
    const body = put([...KN_FACE, ...KN_TOP, [60, -0.4], ...KN_BOT.slice().reverse()]);
    const ink = '58,72,74';
    const pale = ['rgba(212,220,214,0.95)', 'rgba(222,227,216,0.85)', 'rgba(206,210,190,0.85)'];
    // せびれ: 1つ。前の すじが いちばん 長く、うしろの ふちは へこむ。いちばん うしろの すじだけ 糸に なって のびる
    const d = along(KN_TOP, -22.4, 0.4, 12, 1.1);
    const df = veil(ctx, put, d, [[-6, -33.8], [-5, -30.6], [-3.8, -26], [-2, -21.6], [0.9, -18.2], [5.4, -16.8]], {
      s0: [[-17.4, -23.6], [-11.4, -29.6]], tone: ['rgba(150,164,158,0.95)', 'rgba(190,200,190,0.88)', 'rgba(214,218,202,0.85)'], ink, n: 13, spines: 1, ray: 0.5, edge: 0.8,
    });
    // 糸は さいごの すじ そのもの: ひれの うしろの かどを とおって、せなかの すぐ 上を うしろへ ねる
    const last = snake(put([[-0.2, -13.2], [2.4, -15.3], [5.4, -16.4], [10, -16.2], [16, -14.9], [22, -13.1], [28, -11.7]]), [0.5, 0.9, 1.1, 0.95, 0.85, 0.7, 0.35], 40);
    shape(ctx, last.outline, '#98a497', null);
    stroke(ctx, last.up.slice(9), `rgba(${ink},0.8)`, 0.32);
    stroke(ctx, last.down.slice(6), `rgba(${ink},0.8)`, 0.32);
    const pv = [[-13.4, 17.6], [-7.6, 17]];
    const pvf = veil(ctx, put, pv, [[-6.4, 27.4], [-4, 25.4], [-3, 21]], { s0: [[-11, 23.4]], tone: pale, ink, n: 7, ray: 0.42, edge: 0.75 });
    const an = along(KN_BOT, 15, 42, 16, -1);
    const anf = veil(ctx, put, an, rise(an, [3.4, 5.8, 5, 4.2, 3.8, 3.4, 3, 2.4], 1, 0.6), { tone: pale, ink, n: 20, ray: 0.42, edge: 0.75 });
    skin(ctx, body, F, [[0, '#2f4a50'], [0.08, '#3e5c60'], [0.17, '#5f7d7e'], [0.27, '#92a8a6'], [0.38, '#bfccca'], [0.5, '#dfe6e6'], [0.64, '#f1f4f4'], [0.85, '#fdfdfc'], [1, '#e2e4e0']]);
    within(ctx, body, () => {
      glow(ctx, F.line(0.3, -44, 52), 4, '214,206,150', 0.35); // せなかと わきの さかいの うすい きん
      glow(ctx, F.line(0.52, -44, 44), 6, '216,206,238', 0.5); // わきの むらさきがかった てり
      glow(ctx, F.line(0.7, -48, 40), 5, '255,255,255', 0.6);
    });
    const trunk = put([[-66, -20], [-52.8, -13], [-49.4, -9], [-48, -2], [-49, 6], [-54, 17, 1], [56, 20], [60, 0], [56, -20]]);
    within(ctx, trunk, () => {
      bodyScales(ctx, body, F, -64.6, 56, 2.9, 15, fadeIn(ctx, put, -66, -46, '60,82,90', 0.27), fadeIn(ctx, put, -66, -44, '255,255,255', 0.4), 0.3);
      // くろい 点の れつ: うろこ 1まいに 1つ。せなか寄りの 8れつだけで、下の れつと 尾の ほうへ うすく 小さく なる
      const r = seeded(26041);
      within(ctx, body, () => {
        eachScale(F, -64.6, 54, 2.9, 15, ([px, py], dir, x, v) => {
          if (v > 0.53 || v < 0.05 || (x < -40 && v > 0.2 && v < 0.52)) return;
          const a = Math.min(1, (0.62 - v) * 3.4) * Math.min(1, (64 - x) / 60) * Math.min(1, Math.max(0, (x + 62) / 14)) * (0.75 + r() * 0.3);
          oval(ctx, px + (r() - 0.5) * 0.4, py + (r() - 0.5) * 0.25, 0.58 + r() * 0.14, 0.5 + r() * 0.1, `rgba(24,38,52,${a.toFixed(2)})`, null, 0, dir);
        });
      });
    });
    // あたま: うろこの ない ぎんいろ。上は こい あおみどり、ほおに うすい きん（写真 01・11）
    const head = put([...KN_FACE, ...upTo(KN_TOP, -53), [-49.6, -11], [-47.8, -2], [-49, 6], ...upTo(KN_BOT, -54).reverse()]);
    within(ctx, body, () => within(ctx, head, () => {
      glow(ctx, put([[-72, 5], [-64, 7], [-58, 8]]), 8, '240,222,224', 0.6);
      glow(ctx, put([[-79.6, 0], [-78, 3.4]]), 4, '206,184,176', 0.6);
    }));
    rim(ctx, body, rimOf(put, KN_TOP, KN_FACE, KN_BOT, 52), 3.2, 0.32, '20,40,48');
    plate(ctx, put, body, [[-60.6, -8], [-57, -10.6], [-52.4, -12], [-49, -7.4], [-48.2, 0], [-50.4, 8.6], [-55, 11], [-60.4, 6], [-59, -1]], 'rgba(150,162,140,0.06)', 'rgba(248,240,206,0.17)');
    // えらぶたの ほうしゃ状の あさい すじ
    for (const [x0, y0, x1, y1] of [[-56, -6, -51.4, -2.6], [-56.4, -4, -50.8, 1.6], [-56.8, -2, -51.6, 5.8]]) taper(ctx, put([[x0, y0], [(x0 + x1) / 2 + 0.4, (y0 + y1) / 2], [x1, y1]]), 0.34, `rgba(${ink},0.3)`);
    gill(ctx, put, body, [[-55, 14.6], [-50.4, 8.6], [-48.2, 0], [-49, -7.4], [-52.4, -12]], ink, 0.6);
    taper(ctx, put([[-60.6, -8], [-59, -1], [-60.4, 6], [-66, 10]]), 0.5, `rgba(${ink},0.5)`);
    stroke(ctx, rimOf(put, KN_TOP, KN_FACE, KN_BOT, 44), 'rgba(34,48,54,0.9)', 0.58);
    // おなかの ふちの とがった うろこは とても 小さい（写真 01・13 では なめらか）。はらびれの 前後に かすかな ぎざぎざだけ のこす
    const saw = along(KN_BOT, -36, 14, 24, 0).flatMap(([x, y], i) => [[x, y, 1], [x + 1.6, y + 0.3 * Math.sin((PI * (i + 0.5)) / 24), 1]]);
    stroke(ctx, put(saw), 'rgba(34,48,54,0.7)', 0.3, false);
    // 肩の くろい てん: たてに 長い だ円で、ふちが すこし くずれる
    const spot = [[0, -4.7], [1.7, -3.6], [2.4, -0.8], [2.1, 1.9], [0.9, 4.3], [-0.9, 4.5], [-2.1, 2.2], [-2.3, -1], [-1.6, -3.6]].map(([x, y]) => [x - 45.2, y - 5.2]);
    for (const [k, a] of [[1.36, 0.07], [1.29, 0.08], [1.22, 0.1], [1.15, 0.13], [1.08, 0.18], [1.01, 0.26], [0.94, 0.4], [0.86, 0.5], [0.76, 0.4]]) shape(ctx, put(spot.map(([x, y]) => [-45.2 + (x + 45.2) * k, -5.2 + (y + 5.2) * k])), `rgba(20,24,34,${a})`, null);
    // 尾びれ: ふかい ふたまた。きいろで、うしろの ふちと つけねは くすむ
    veil(ctx, put, [[41, -7.2], [43, -0.6], [41, 6.8]], [[79.4, -19.8, 1], [70.4, -9], [60, -0.8], [70.8, 7.6], [81.6, 17.6, 1]], {
      s0: [[50, -6.4], [57, -8.4], [67, -13.8]], s1: [[69, 12.8], [58, 7.4], [50, 5.4]], ink: '94,84,30', n: 23, ray: 0.45, line: 0.5, from: 0.5,
      tone: ['rgba(196,196,160,0)', 'rgba(198,196,154,0.4)', 'rgb(204,196,134)', 'rgba(212,194,96,0.95)', 'rgba(206,188,96,0.95)'],
      paint: (b, t) => {
        glow(ctx, put(t), 5, '74,76,58', 0.55); // うしろの ふちの くすみ（写真 01・11）
        glow(ctx, put([[51, -6.4], [58, -8.4], [67, -13.8], [78, -19.2]]), 3, '96,92,52', 0.4);
      },
    });
    root(ctx, put, df, d, 4, '74,98,100');
    root(ctx, put, anf, an, 3, '236,240,238');
    root(ctx, put, pvf, pv, 3.4, '228,232,231');
    // 口: まるい はなさきの 下に 小さく
    taper(ctx, put([[-79.6, 3.3], [-77.8, 3.9], [-76, 4.5], [-74.2, 4.8]]), 0.6, 'rgba(40,46,50,0.85)');
    disc(ctx, ...put.at([-77.2, -2.2]), 0.42, 'rgba(30,40,46,0.75)');
    fishEye(ctx, body, ...put.at([-71.8, -2.2]), 3.6, { iris: ['#f3ecc4', '#d3c68e', '#8c8258'], ink: '44,54,56', pr: 0.56 });
    // むなびれ: ひくい ところに つき、おなかに そって ねる
    const pc = [[-51.6, 9.4], [-51.8, 12.8]];
    const pcf = veil(ctx, put, pc, [[-33.6, 14.4], [-36, 16], [-43, 16.2]], { s0: [[-43, 9.8]], tone: ['rgba(214,218,204,0.85)', 'rgba(228,230,216,0.7)', 'rgba(224,222,196,0.7)'], ink, n: 9, ray: 0.38, edge: 0.75, line: 0.42 });
    root(ctx, put, pcf, pc, 3.4, '226,230,226', 0.7);
  },
};

export const SPECIES = { sillago, tilefish, goldenThread, gizzardShad };
// 3つめの 数は 番号の がわ（1 = 右・-1 = 左）。番号の 線が 目や かおを よこぎらない ように 決めた
export const MARK_POINTS = {
  sillago: [[16, 3.6], [-80, 12.6], [-6, -7], [32, -12.6]],
  tilefish: [[-78.6, -10], [-62.2, -4.4, 1], [-13.4, -10, 1], [73, 7.6]],
  goldenThread: [[86, -22.4], [22, -1.6, 1], [1, -25.6], [59, 5.6]],
  gizzardShad: [[-45.4, -4.6], [6, -4.6], [70, -12.6], [17, -16.2]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
