// catalog/deep11.js — しんかいの ずかん画（v0.58.0 で 足す 分）: マトウダイ・ヒカリキンメダイ・オオカミウオ。きまりは catalog/deep.js と catalog/sea.js の 先頭。
// - 3種とも 描く 前に 写真で 体の 比を はかった（文だけで 描くと、ずんぐりした べつの 魚に なる ため）。比は 種類ごとの コメントに のこす。写真は なぞらず、アプリにも 入れない
// - 点は「よこむき・口さきが x = 0・からだの じくが y = 0」で 決め、さいごに かたむきと 場所を まとめて かける（比を 写真と くらべやすい）
// - からだと 尾は 1本の りんかくで ぬる。ひれは からだの うしろから 出し、つけねで からだの 色へ ぼかす（べつの 形を のせると シールに 見える）

import {
  PI, ell, trace, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, resample, snake,
} from '../draw.js';
import { edgeY } from './sea.js';

// ---------- 部品 ----------

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// よこむきで 決めた 点を、せぼねの まがり（bend）→ 大きさ k・左右の むき flip → かたむき deg（プラスで 頭が 上）→ 場所 の じゅんに うつす
function pose({ deg = 0, x: ox = 0, y: oy = 0, bend = () => 0, cx = 0, k = 1, flip = false } = {}) {
  const c = Math.cos((deg * PI) / 180);
  const n = Math.sin((deg * PI) / 180);
  const f = flip ? -1 : 1;
  const at = (p) => {
    const [x, y] = [(p[0] - cx) * k, (p[1] + bend(p[0])) * k];
    return [(x * c - y * n) * f + ox, x * n + y * c + oy, ...(p[2] ? [1] : [])];
  };
  const all = (list) => list.map(at);
  all.at = at;
  return all;
}

// せなかの 線と おなかの 線から からだの 座標を 作る。at(x, v) = v が 0（せなか）〜1（おなか）の 点、line(v) = 頭から 尾への 線
function frame(top, bot, put) {
  const T = resample(top, 80);
  const B = resample(bot, 80);
  // うろこ 1まいごとに 線の 上を さがすと おそいので、x を 0.5 ごとに 区切った 表を 先に 作る
  const [x0, x1] = [Math.max(T[0][0], B[0][0]), Math.min(T[79][0], B[79][0])];
  const n = Math.ceil((x1 - x0) * 2);
  const table = [T, B].map((L) => Float64Array.from({ length: n + 2 }, (_, i) => edgeY(L, Math.min(x1, x0 + i / 2))));
  const ys = (x) => {
    const u = clamp(x - x0, 0, x1 - x0) * 2;
    const i = Math.floor(u);
    return table.map((L) => L[i] + (L[i + 1] - L[i]) * (u - i));
  };
  const at = (x, v) => {
    const [a, b] = ys(x);
    return put.at([x, a + (b - a) * v]);
  };
  const line = (v, x0, x1, n = 24) => Array.from({ length: n }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    return at(x, typeof v === 'function' ? v(x) : v);
  });
  // りんかくは 3つに 1つの 点で 足りる（なめらかに つなぐので 形は かわらず、ふちの かげを かさねて 描くのが 速い）
  const thin = (L) => L.filter((_, i) => i % 3 === 0 || i === 79).map(put.at);
  return { at, ys, line, T, B, top: thin(T), bot: thin(B) };
}

// 線の 上の x0〜x1 を n 点に（ひれの つけねを からだの ふちに そわせる）。dy = からだの 中へ しずめる 量
const along = (line, x0, x1, n, dy = 0) => Array.from({ length: n }, (_, i) => {
  const x = x0 + ((x1 - x0) * i) / (n - 1);
  return [x, edgeY(line, x) + dy];
});

// おなじ 色の 線を まとめて 1回で ひく（1本ずつ ひくより 速く、すじの 分かれめに 点も できない）
function strokes(ctx, lines, color, width) {
  ctx.beginPath();
  for (const l of lines) trace(ctx, l, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = lines.length > 24 ? 'butt' : 'round'; // ほそい すじが たくさん ある ひれは、はしの まるみが 見えないので はぶく（まるくするほど おそい）
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// ぼんやりした 光や かげの 線（ふちを ぼかす。だんが 見えない ように こまかく かさねる）
function glow(ctx, line, w, rgb, alpha, n = Math.max(6, Math.ceil(alpha * 24))) {
  for (let k = 1; k <= n; k++) stroke(ctx, line, `rgba(${rgb},${(alpha / n).toFixed(4)})`, (w * k) / n);
}

// 顔の しわ・えらの 線: 両はしが 細く きえる ぼんやりした 線（glow は はしが まるく 切れて、きずに 見えた）。
// list = [線, 太さ] の ならび。おなじ 色の 線は 1だんごとに 1つの パスに まとめて ぬる（1本ずつ ぬると、しわの 多い 顔が 2ばい おそい）
function creases(ctx, list, rgb, alpha, n = 6) {
  const m = 13;
  const polys = list.map(([line, w]) => {
    const L = resample(line, m);
    return [L, L.map((_, i) => {
      const [p, q] = [L[Math.max(0, i - 1)], L[Math.min(m - 1, i + 1)]];
      const k = (w * Math.sin((PI * (i + 0.35)) / (m - 0.3)) ** 0.7) / (2 * n * (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1));
      return [-(q[1] - p[1]) * k, (q[0] - p[0]) * k];
    })];
  });
  ctx.fillStyle = `rgba(${rgb},${(alpha / n).toFixed(4)})`;
  for (let k = 1; k <= n; k++) {
    ctx.beginPath();
    for (const [L, N] of polys) {
      const side = (g) => L.map((p, i) => [p[0] + N[i][0] * k * g, p[1] + N[i][1] * k * g]);
      trace(ctx, [...side(1), ...side(-1).reverse()]);
    }
    ctx.fill();
  }
}
const crease = (ctx, line, w, rgb, alpha, n = 7) => creases(ctx, [[line, w]], rgb, alpha, n);

// こまかい しわの むれ: 2本の みちしるべの 線 A・B の あいだを 少しずつ うつる 線。長さと 場所を ばらつかせ、とちゅうで とぎれさせる（そろえて ならべると 毛や くしの めに 見える）
function folds(key, A, B, n) {
  return once(`folds${key}`, () => {
    const rnd = seeded(key);
    const [P, Q] = [resample(A, 24), resample(B, 24)];
    return Array.from({ length: n }, (_, i) => {
      const u = (i + 0.2 + rnd() * 0.6) / n;
      const len = 0.3 + rnd() * 0.42;
      const t0 = rnd() * (1 - len);
      const f = rnd() * 6;
      return Array.from({ length: 6 }, (_, k) => {
        const at = Math.round((t0 + (len * k) / 5) * 23);
        return mix(P[at], Q[at], u + (0.16 * Math.sin(k * 1.3 + f)) / n);
      });
    });
  });
}

// ふちへ むかって くらく なる まるみ（1だんの こさを 0.037 までに する。1だんが こいと ふちに 平行な 線が 見える）
function softEdge(ctx, pts, wide, dark, rgb = '0,0,0', n = Math.ceil(dark * 27)) {
  within(ctx, pts, () => {
    for (let i = 1; i <= n; i++) shape(ctx, pts, null, `rgba(${rgb},${(dark / n).toFixed(4)})`, (wide * 2 * i) / n);
  });
}

// ふちの 線: 太さが 少しずつ かわる 1本の 線。両はしは 細く きえる（どこも 同じ 太さだと 切りぬいた シールに 見える）
function rim(ctx, line, w, color, ends = 0.25) {
  const L = resample(line, 60);
  const W = L.map((_, i) => w * (0.82 + 0.18 * Math.sin(i * 0.31)) * Math.min(1, ends + Math.min(i, 59 - i) / 9));
  shape(ctx, snake(L, W, 60).outline, color, null);
}

// ぼかした だ円（光・かげ・もよう）
function haze(ctx, x, y, rx, ry, rgb, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${alpha})`, `rgba(${rgb},${alpha * 0.72})`, `rgba(${rgb},${alpha * 0.25})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// やわらかい すじの ひれ。base・tip は 同じ むきに ならべる。つけねには 線を 引かず、からだの 色（root）を ひれの 中へ ぼかす ＝ からだから 生えて 見える。
// すじは 先で 2つに 分かれる（写真の どの 魚も そう）。bow = すじの まがり、seam = 前の ふちに 線を 引かない（とげの ひれと ひと続きに する）、saw = ふちの 小さな でこぼこ、open = つけねの どこから 色を つけるか（むなびれ 用）
function rayFin(ctx, base, tip, { fill, root = null, rootW = 6, n = 14, ray = 'rgba(0,0,0,0.3)', rayW = 0.45, light = null, edge = null, edgeW = 0.55, bow = 0, saw = 0.24, rimW = 0, rimRgb = '0,0,0', rimA = 0.4, open = 0, seam = false, rootN = 5 }) {
  const B = resample(base, n);
  const T = resample(tip, n);
  const out = [];
  for (let i = 0; i < n; i++) {
    // 前と うしろの はしは 角に して、となりの へこみも 小さく する（なめらかに つなぐと、先が つりばりの ように まがって ちぎれた ひれに 見えた）
    const last = i === 0 || i === n - 1;
    out.push(last ? [T[i][0], T[i][1], 1] : T[i]);
    if (i < n - 1) out.push(mix(mix(T[i], T[i + 1], 0.5), mix(B[i], B[i + 1], 0.5), (saw * (last || i === n - 2 ? 0.4 : 1.4)) / Math.max(4, Math.hypot(T[i][0] - B[i][0], T[i][1] - B[i][1]))));
  }
  const pts = [...B, ...out.slice().reverse()];
  shape(ctx, pts, fill, null);
  within(ctx, pts, () => {
    if (rimW) glow(ctx, n > 15 ? resample(tip, 20) : T, rimW * 2, rimRgb, rimA, 4);
    if (root) glow(ctx, n > 15 ? resample(base, 12) : B, rootW * 2, root, 0.95, rootN); // すじの 多い ひれも、ぼかしの 線は あらい 点で 足りる
    const [lights, rays, forks] = [[], [], []];
    for (let i = 0; i < n; i++) {
      const m = mix(B[i], T[i], 0.55);
      const mid = [m[0] - (T[i][1] - B[i][1]) * bow, m[1] + (T[i][0] - B[i][0]) * bow];
      const a = mix(B[i], mid, 0.12 + open);
      if (light && i < n - 1) {
        const m2 = mix(mid, mix(B[i + 1], T[i + 1], 0.55), 0.5);
        lights.push([mix(a, m2, 0.35), m2, mix(T[i], T[i + 1], 0.5)]);
      }
      const f = mix(mid, T[i], 0.3);
      rays.push([a, mid, f]);
      for (const d of [-1, 1]) forks.push([f, mix(T[i], T[clamp(i + d, 0, n - 1)], 0.24)]);
    }
    if (light) strokes(ctx, lights, light, rayW * 1.7);
    strokes(ctx, rays, ray, rayW);
    strokes(ctx, forks, ray, rayW * 0.72);
  });
  if (edge) stroke(ctx, [...(seam ? [] : [mix(B[0], T[0], open)]), ...out, mix(B[n - 1], T[n - 1], open)], edge, edgeW);
  return pts;
}

// 点が 多角形の 中に あるか。うろこは 1まいずつ これで えらぶ（くりぬいて 描くより 速く、はしの うろこも 切れない）
function inside(poly, [x, y]) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[ax, ay], [bx, by]] = [poly[i], poly[j]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) ok = !ok;
  }
  return ok;
}

// うろこの 位置と からだの 座標は なんど 描いても 同じなので、1かいめに 計算して おぼえて おく（たねの 番号・名前ごと）
const placed = new Map();
const once = (key, make) => {
  if (!placed.has(key)) placed.set(key, make());
  return placed.get(key);
};

// うろこ: からだの 線に そって area の 中に ならべる（よぶ がわで からだの 形に くりぬいて おく）。すきまなく つづく こまかい あみで、こさは ひくく（02）。
// すきまを あけて 1まいずつ 光らせると、うろこが かぎの 形に うきあがり、なめらかな からだ（05）に 見えなかった
function scaleRows(ctx, area, at, { x0, x1, rows, size, rgb, a = 0.3, light = null, lightA = 0.2, width = 0.35, seed = 1, drop = 0.04, v0 = 0, v1 = 1 }) {
  const bins = once(seed, () => {
    const rnd = seeded(seed);
    const list = [[], []];
    for (let j = 0; j < rows; j++) {
      const v = v0 + ((v1 - v0) * (j + 0.5)) / rows;
      for (let x = x0 + (j % 2 ? size / 2 : 0); x < x1; x += size) {
        if (rnd() < drop) continue;
        const p = at(x + (rnd() - 0.5) * size * 0.12, v);
        if (!inside(area, p)) continue;
        const q = at(x + 1, v);
        const o = at(x, v);
        list[Math.floor(rnd() * 2)].push([p[0], p[1], Math.atan2(q[1] - o[1], q[0] - o[0])]);
      }
    }
    return list;
  });
  // 1まいの ふち ＝ まんなかの ふとい 三日月。線で ひくより 形で ぬる ほうが 速く（1000まい）、はしが 細く きえる
  const pass = (list, r, half, back, style, w) => {
    ctx.fillStyle = style;
    for (let i = 0; i < list.length; i += 150) {
      ctx.beginPath();
      for (const [x, y, d] of list.slice(i, i + 150)) {
        const [cx, cy] = [x - Math.cos(d) * back, y - Math.sin(d) * back];
        [[-1, r], [-0.45, r], [0, r], [0.45, r], [1, r], [0.4, r - w], [-0.4, r - w]].forEach(([k, q], j) => ctx[j ? 'lineTo' : 'moveTo'](cx + q * Math.cos(d + half * k), cy + q * Math.sin(d + half * k)));
      }
      ctx.fill();
    }
  };
  if (light) pass(bins[0], size * 0.46, 0.9, size * 0.2, `rgba(${light},${lightA})`, width * 1.6);
  bins.forEach((b, i) => pass(b, size * 0.62, 1.2, 0, `rgba(${rgb},${(a * (0.7 + i * 0.3)).toFixed(3)})`, width * 1.4));
}

// なみの もよう: おびを ぜんぶ 1つの 形として ぬる。1本ずつ ぬると、分かれめで 色が 2ばい こく なり、はりつけた テープに 見えた。list = [芯, 太さ] の ならび
function waves(ctx, list, { rgb, a, seed = 1, wave = 0.3, soft = 1.6, steps = 6 }) {
  const cores = once(`waves${seed}`, () => list.map(([core, widths], j) => {
    const n = Math.max(8, Math.ceil(core.reduce((t, p, i) => t + (i ? Math.hypot(p[0] - core[i - 1][0], p[1] - core[i - 1][1]) : 0), 0) / 2.3));
    const L = resample(core, n);
    const W = resample(widths.map((w, i) => [i, w]), n).map((p) => p[1]);
    const rnd = seeded(seed + j);
    const f = Array.from({ length: 4 }, () => rnd() * PI * 2);
    return L.map((p, i) => {
      const [q, r] = [L[Math.max(0, i - 1)], L[Math.min(n - 1, i + 1)]];
      const d = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
      const end = Math.sqrt(clamp(1 - (1 - Math.min(1, ((Math.min(i, n - 1 - i) + 0.1) * 2.3) / (W[i] * 0.6))) ** 2));
      const w = (g) => (W[i] / 2) * end * (1 + wave * (Math.sin(i * 0.92 + f[g]) * 0.6 + Math.sin(i * 2.12 + f[g + 2]) * 0.4));
      return [p, [-(r[1] - q[1]) / d, (r[0] - q[0]) / d], w(0), w(1), end];
    });
  }));
  const one = 1 - (1 - a) ** (1 / steps);
  for (let k = 0; k < steps; k++) {
    const g = soft * (k / (steps - 1) - 0.5);
    ctx.beginPath();
    for (const C of cores) trace(ctx, [...C.map(([p, m, u, , e]) => [p[0] + m[0] * Math.max(0.03, u + g * e), p[1] + m[1] * Math.max(0.03, u + g * e)]), ...C.map(([p, m, , v, e]) => [p[0] - m[0] * Math.max(0.03, v + g * e), p[1] - m[1] * Math.max(0.03, v + g * e)]).reverse()], true);
    ctx.fillStyle = `rgba(${rgb},${one.toFixed(4)})`;
    ctx.fill();
  }
}

// はだの こまかい つぶ（もようでは なく、色の ざらつき）。頭から 尾へ ならべる
function specks(ctx, F, { n, x0, x1, r, rgb, a, seed, v0 = 0.02, v1 = 0.98 }) {
  dab(ctx, once(`specks${seed}`, () => {
    const rnd = seeded(seed);
    return Array.from({ length: n }, (_, i) => {
      const p = F.at(x0 + ((i + rnd()) / n) * (x1 - x0), v0 + rnd() * (v1 - v0));
      const [q, t] = [r * (0.6 + rnd()), rnd() * PI];
      return [...p, Math.cos(t) * q, Math.sin(t) * q];
    });
  }), `rgba(${rgb},${a})`, r * 1.8);
}

// 小さな つぶの あつまり。1つぶは 1〜2ピクセルなので、むきの ばらばらな ごく みじかい 線で 打つ（まるや 多角形は 点が 多く、数千こ ならべると おそい）。
// 150こずつ 分けて ひく（ぜんぶ 1つの パスに すると、かえって おそい）
function dab(ctx, list, color, width) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'butt';
  for (let i = 0, k = 0; i < list.length; i += 150, k++) {
    ctx.lineWidth = width * (0.8 + 0.2 * (k % 3));
    ctx.beginPath();
    for (const [x, y, u, v] of list.slice(i, i + 150)) {
      ctx.moveTo(x - u, y - v);
      ctx.lineTo(x + u, y + v);
    }
    ctx.stroke();
  }
}

// 目: こうさいに うちから そとへの 色、上は まぶたの かげで くらい。光は 小さく 1つ（白い わで かこむと まんがの 目に なる）
function fishEye(ctx, x, y, r, { iris, pr = 0.6, socket = '0,0,0', socketA = 0.3, ring = 'rgba(0,0,0,0.65)', ringW = 0.1, look = 0 }) {
  for (let i = 1; i <= 6; i++) disc(ctx, x, y, r * (1 + i * 0.058), `rgba(${socket},${(socketA / 6).toFixed(4)})`);
  disc(ctx, x, y, r, rgrad(ctx, x, y + r * 0.15, r, iris, x, y + r * 0.15, r * pr * 0.8), ring, r * ringW);
  within(ctx, ell(x, y, r, r, 18), () => {
    ctx.fillStyle = vgrad(ctx, y - r, y + r, ['rgba(0,0,0,0.42)', 'rgba(0,0,0,0.05)', 'rgba(255,255,255,0.14)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    disc(ctx, x + look * r, y, r * pr, rgrad(ctx, x, y + r * 0.3, r * pr * 1.3, ['#1d2026', '#07080a', '#050506']));
  });
  disc(ctx, x - r * 0.26, y - r * 0.3, r * 0.14, 'rgba(255,255,255,0.88)');
}

// ---------- ヒカリキンメダイ ----------
// はかった 写真: 05（およぐ すがた。いちばん 上の 魚で りんかくと ひれの 場所を はかった）・02（顔・ひかる ところの 形と 大きさ）・01（ひょうほん。うろこと ひれの すじ）・03 と 06（ひれの ふちの 線・わきの ひかる うろこ）。
// はなさき〜おの つけねを 1 として、からだの 高さ 0.37（05）〜0.45（01）→ 0.375、頭 0.31、目の さしわたし 0.08（01 の 大きい 魚）〜0.14（05 の 小さい 魚）→ 0.11、
// ひかる ところは 目の 下から うしろへ ななめに 上がり、長さが 目の 1.15ばい・太さは その 0.27、目とは ほそい くろい すきまで はなれる（02）。まえの せびれ 0.36〜0.47・高さ 0.08、うしろの せびれ 0.51〜0.87・高さ 0.15、しりびれ 0.70〜0.93、
// おの つけね 0.11、おびれの 長さ 0.28・上と 下の 先の あいだ 0.46。はなさきは まるくて みじかい（とがらせると、ただの くろい 魚に なる）
const FF_TOP = [[0.2, -4.4], [0.9, -8.2], [3, -12], [6.8, -15.2], [12, -17.8], [19, -20], [28, -21.8], [40, -22.7], [52, -22.4], [64, -21], [76, -18.6], [88, -15.4], [99, -11.8], [108, -8.8], [115, -7.2], [121, -7]];
const FF_BOT = [[0.8, 9], [2.2, 10.4], [5, 12.4], [10, 15], [18, 18], [28, 20.4], [39, 22], [50, 22.3], [62, 21.4], [74, 19.8], [85, 17.8], [95, 14.6], [104, 10.8], [112, 8], [117, 7], [121, 7.2]];
const FF_TAIL = [[126, -9.4], [133, -14.2], [141, -20.4], [149.4, -27.4], [152.2, -28], [151.4, -24], [146, -15.4], [140, -7], [135.6, 0, 1], [140.6, 6.8], [147, 14.6], [153.4, 23], [155.4, 27.4], [152.6, 27.6], [143.4, 21], [134, 14.8], [126.4, 9.8]];
// 口さき（上から 下へ）: 上くちびる・口の きれこみ・下あごの 先。下あごは 上あごより ほんの すこし 前へ 出る（01・02）。ここが つるんと まるいと、口が 顔に かいた 線に 見えた
const FF_LIPS = [[0, -1], [0, 2.4], [0.4, 4.4], [1.5, 5.5, 1], [0.4, 6], [-0.1, 7.1], [0.2, 8.2]];
// めの したの まめ: 前の はしは 目の ま下、うしろの はしは 目の うしろまで 上がる（02）。目を ふちどる くぼみの 中に しずめる。
// 目に くっつけて ふとく すると 歯に、はしを ほそく そらせると わらった 口に 見えたので、まっすぐで うしろの はしも ふとく（02）、目と おなじ くろい くぼみに 入れる
const FF_BEAN = [[10.2, 4.6], [11.0, 3.4], [13.5, 2.6], [16.3, 1.6], [18.9, -0.0], [20.8, -1.1], [22.4, -0.8], [23.2, 0.5], [22.6, 2.1], [20.4, 3.5], [17.6, 4.7], [14.8, 5.7], [12.6, 6.5], [10.8, 6.1]];
// ひれ: つけねと 先（まくの すじは rayFin が つなぐ）
const FF_FINS = {
  d1: [[43, 57], [[48.6, -27.6], [52.6, -31.4], [54.8, -32], [56.8, -29.4], [58.6, -24.4]]],
  d2: [[60, 104], [[70, -31.4], [75.6, -36.6], [78.6, -37.2], [83.6, -33.4], [91, -27], [99, -20], [105, -15], [108.4, -11.8]]],
  anal: [[83, 113], [[90.6, 27], [95, 30.8], [97.8, 31], [100.6, 26.8], [105, 20.6], [110, 14.8], [115, 10.4], [117.6, 8.8]]],
};
const FF_PELVIC = [[[42, 21.2], [50, 21.4]], [[51, 32.6], [55, 35.8], [58.4, 36], [60.8, 32.4], [61.2, 27.6], [59.4, 23.8]]];

// ひれの ふちの ほそい あおじろい 線（05・03）: ふちの すぐ うちがわに、おなじ 太さの 1本の 線だけ。そとがわに ひれの くろを ほそく のこす。
// ふちに かさねて ぼかすと、白い 紙の 上では 光る わくや ぎざぎざの すきまに 見えた
function paleEdge(ctx, area, line, w, a = 1, inset = 0.5) {
  const L = resample(line, 30);
  const N = L.map((_, i) => {
    const [p, q] = [L[Math.max(0, i - 1)], L[Math.min(29, i + 1)]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d];
  });
  const g = (inside(area, [L[15][0] + N[15][0] * 1.4, L[15][1] + N[15][1] * 1.4]) ? 1 : -1) * (inset + w / 2);
  const core = L.map((p, i) => [p[0] + N[i][0] * g, p[1] + N[i][1] * g]);
  const W = (k) => core.map((_, i) => w * k * Math.min(1, 0.25 + Math.min(i, 29 - i) / 6));
  within(ctx, area, () => {
    shape(ctx, snake(core, W(1.9), 30).outline, `rgba(70,118,176,${0.4 * a})`, null);
    shape(ctx, snake(core, W(1), 30).outline, `rgba(178,214,246,${a})`, null);
  });
}

const flashlightFish = {
  group: 'alfonsino', level: 2, similar: ['lanternfish', 'alfonsino', 'fangtooth'],
  box: [-79, -40, 78, 38],
  draw(ctx) {
    const put = pose({ deg: 3, cx: 78 });
    const F = once('FF', () => frame(FF_TOP, FF_BOT, put));
    const tail = put(FF_TAIL);
    const lips = put(FF_LIPS);
    const body = [...F.top, ...tail, ...F.bot.slice().reverse(), ...lips.slice().reverse()];
    const edge = 'rgba(12,10,14,0.95)';
    const web = { ray: 'rgba(6,6,10,0.6)', rayW: 0.45, light: 'rgba(132,140,160,0.26)', edge, edgeW: 0.45, root: '46,41,48', rootW: 4, rootN: 4 }; // くろい ひれは 色の だんが 見えないので、ぼかしの 回数は 少なくて よい
    const black = (a, b) => lgrad(ctx, ...put.at(a), ...put.at(b), ['#3a353d', '#2b2830', '#201f27']);

    // むこうがわの はらびれ
    rayFin(ctx, put([[47, 20], [54, 20.6]]), put([[59, 32], [63.4, 33.6], [66, 31.4], [66, 27]]), { ...web, n: 6, saw: 0.1, fill: '#1c1b21' });
    // せびれ 2つと しりびれ: まえの せびれは 小さい
    const area = {};
    const fin = (key, line, [[a, b], tip], n, dy, saw) => { area[key] = rayFin(ctx, put(along(line, a, b, 14, dy)), put(tip), { ...web, n, saw, fill: black([(a + b) / 2, line === FF_TOP ? -20 : 18], tip[2]) }); };
    fin('d1', FF_TOP, FF_FINS.d1, 7, 2, 0.12); // ふちの でこぼこは ごく 小さく（ふかく きざむと ちぎれた ひれに 見え、あおじろい 線も とぎれる）
    fin('d2', FF_TOP, FF_FINS.d2, 15, 2, 0.07);
    fin('anal', FF_BOT, FF_FINS.anal, 12, -2, 0.07);

    // からだ: くろに ちかい こげ茶。のっぺりした くろい 形に ならない ように、せなかの 少し 下に つめたい 光、おなかに 弱い てりかえし
    shape(ctx, body, lgrad(ctx, ...put.at([60, -23]), ...put.at([60, 23]), ['#25222a', '#38343e', '#514a54', '#4a424a', '#3b3339', '#322b30', '#3a3338', '#2a2529']), null);
    within(ctx, body, () => {
      // 頭は あおみどりの つや（05）
      ctx.fillStyle = lgrad(ctx, ...put.at([20, 0]), ...put.at([44, -3]), ['rgba(16,24,29,0.86)', 'rgba(20,32,38,0.6)', 'rgba(24,36,42,0)']);
      ctx.fillRect(-90, -60, 90, 120);
      haze(ctx, ...put.at([26, -15]), 20, 6, '96,150,158', 0.42);
      haze(ctx, ...put.at([70, -11]), 40, 7, '176,176,204', 0.26);
      // おびれは 先へ むかって くろく
      ctx.fillStyle = lgrad(ctx, ...put.at([110, 0]), ...put.at([152, 0]), ['rgba(30,28,34,0)', 'rgba(32,30,37,0.8)', 'rgba(34,33,41,0.9)']);
      ctx.fillRect(20, -60, 80, 120);
    });
    const trunk = put([[30, -30], [35, -19], [39.6, -9], [39, 0], [34, 9], [27, 18], [24, 30], [122, 30], [122, -30]]);
    within(ctx, body, () => {
      scaleRows(ctx, trunk, F.at, { x0: 30, x1: 119, rows: 20, size: 2.55, rgb: '8,6,10', a: 0.5, light: '150,148,172', lightA: 0.13, width: 0.3, seed: 1201, v0: 0.02, v1: 0.98 });
      // うすい 側線（わきの 金いろの てりは 06 だけの フラッシュの はねかえりなので かかない）
      stroke(ctx, F.line((x) => 0.24 + 0.0028 * (x - 36), 37, 122, 40), 'rgba(170,170,190,0.36)', 0.45);
      // おびれの すじ
      const rays = [];
      for (let i = 0; i < 18; i++) {
        const t = i / 17;
        const u = t < 0.5 ? t * 2 : (1 - t) * 2; // 0 = ふち、1 = きれこみ
        const s = t < 0.5 ? -1 : 1;
        rays.push(put([[118 + 4 * Math.abs(Math.sin(i * 2.1)), -5.6 + 11.2 * t], [131, s * (12.4 - 11 * u)], [152 - 15 * u ** 0.8, s * (27.4 - 26 * u ** 0.9)]]));
      }
      strokes(ctx, rays, 'rgba(6,6,10,0.55)', 0.5);
      strokes(ctx, rays.map((l) => l.map(([x, y]) => [x + 0.5, y + 0.5])), 'rgba(140,146,166,0.22)', 0.45);
    });
    softEdge(ctx, body, 8, 0.4, '4,3,8', 7);
    flashFace(ctx, put, body);

    // ふち: くろい 線の うちがわに、せなかだけ つめたい 光を ほそく
    within(ctx, body, () => crease(ctx, put(FF_TOP.slice(3, 15).map(([x, y]) => [x, y + 1.5])), 1.3, '150,176,200', 0.45, 4));
    for (const L of [F.top, F.bot]) rim(ctx, L, 0.7, edge, 0.5);
    stroke(ctx, [F.top[F.top.length - 1], ...tail, F.bot[F.bot.length - 1]], edge, 0.5);
    stroke(ctx, [F.top[2], F.top[1], F.top[0], ...lips, F.bot[0], F.bot[1], F.bot[2]], edge, 0.7);

    // むなびれ: 先の とがった くろい ひれ。うしろの ななめ 上へ のびる（05 の 手前の 魚）
    glow(ctx, put([[40, 6], [50, 4], [60, 0]]), 5, '0,0,0', 0.3, 6);
    rayFin(ctx, put([[35.6, 1.4], [37.4, 4.6], [36.8, 8.4]]), put([[57, -8.6], [60.6, -8.4], [60.2, -4], [56.4, 2.4], [51, 7.6], [45, 10.8]]), { ...web, root: null, n: 13, saw: 0.16, fill: lgrad(ctx, ...put.at([36, 5]), ...put.at([59, -5]), ['#3c373f', '#2c2931', '#1f1d24']), light: 'rgba(150,160,184,0.34)', open: 0.05 });
    // 手前の はらびれ
    area.pelvic = rayFin(ctx, put(FF_PELVIC[0]), put(FF_PELVIC[1]), { ...web, root: '50,43,48', n: 8, saw: 0.1, fill: black([46, 21], [58, 36]) });

    // ひれの ふちの ほそい あおじろい 線
    const tip = (k, from = 0, to = 99) => FF_FINS[k][1].slice(from, to);
    paleEdge(ctx, area.d1, put([[45, -23.6], ...tip('d1', 0, 3)]), 0.5, 0.85, 0.35);
    paleEdge(ctx, area.d2, put([[61.4, -22.6], ...tip('d2', 0, 3)]), 0.5, 0.8, 0.35);
    paleEdge(ctx, area.d2, put(tip('d2', 2)), 0.62, 1, 0.35);
    paleEdge(ctx, area.anal, put(tip('anal', 2)), 0.62, 1, 0.35);
    paleEdge(ctx, area.pelvic, put([[43.4, 23.4], ...FF_PELVIC[1].slice(0, 3)]), 0.6, 1, 0.35);
    paleEdge(ctx, body, put([[121, -7], ...FF_TAIL.slice(0, 5)]), 0.75);
    paleEdge(ctx, body, put([...FF_TAIL.slice(12), [121, 7.2]]), 0.75);
    paleEdge(ctx, body, put(FF_TAIL.slice(5, 9)), 0.5, 0.75);
    paleEdge(ctx, body, put(FF_TAIL.slice(8, 12)), 0.5, 0.75);
  },
};

// ヒカリキンメダイの 顔: 大きな 目、その 下から うしろへ のびる くぼみに しずんだ クリーム色の まめ、ななめの 口
function flashFace(ctx, put, body) {
  const P = put;
  const groove = '2,3,6';
  const shine = '146,182,188';
  within(ctx, body, () => {
    // えらぶた: ひろい 板。あおみどりの つやと ほそい みぞ
    haze(ctx, ...P.at([33, -2]), 6, 12, '92,136,144', 0.4);
    // 目の まわりの ふくらみ
    haze(ctx, ...P.at([11, -13.4]), 10, 3.4, '150,196,200', 0.4);
    // 下あごと 上あごを 少し 明るくして、口の 場所を 見せる（まめを 口と まちがえない ように）
    haze(ctx, ...P.at([7, 9]), 11, 5.4, '128,162,166', 0.66);
    haze(ctx, ...P.at([17.6, 12.4]), 8, 3.6, '120,154,160', 0.55);
  });
  // みぞと 口の ひだ（からだの ずっと 内がわなので くりぬかない。くりぬいて ぬると おそい）
  creases(ctx, [
    [P([[34.6, -18.4], [39.4, -10], [39.6, -1], [35.4, 8.2], [28.6, 15.4], [20.6, 16.6]]), 3.2],
    [P([[27, -14], [29.8, -6], [29.8, 2], [26.4, 10], [19, 15.6]]), 2.4],
  ], groove, 0.75, 6);
  creases(ctx, [
    [P([[33.4, -16], [37.8, -9], [38, -1], [34, 7.6], [27, 14.6]]), 1],
    [P([[26, -12.6], [28.6, -5.6], [28.6, 2], [25.2, 9.4]]), 0.9],
  ], shine, 0.45, 5);
  // 上あごの ほね: うしろほど ひろい へら（02）
  creases(ctx, [[P([[1.2, 3.6], [5, 6.8], [9.6, 9.4], [14.4, 11], [18.6, 11.6]]), 1.3], [P([[2, 8.6], [6, 11.6], [12, 14.4], [17, 16]]), 1]], '178,206,208', 0.8, 5);
  creases(ctx, [[P([[17.4, 14.6], [19.6, 13.4], [20, 11.4]]), 1.3]], '0,0,2', 0.7, 5);
  shape(ctx, snake(P([[1.2, 5.5], [4.4, 8.2], [8.6, 10.9], [13.4, 13.2], [17.6, 14.6]]), [0.6, 1.25, 1.3, 1.1, 0.4], 24).outline, 'rgba(0,0,0,0.95)', null);
  for (const [x, y, r] of [[3.6, -9.2, 0.6], [4.8, -10.8, 0.4]]) disc(ctx, ...P.at([x, y]), r, 'rgba(0,0,0,0.85)');
  // ひかる ところの くぼみ: 目の まわりと ひとつづきの くろい くぼみ（02）。ふちは やわらかく はだへ とける
  const hollow = P([[5.4, 0], [6.6, 5], [8.6, 7.8], [12.4, 8.1], [17.6, 6.4], [22.8, 3.8], [25.4, -0.4], [24.4, -3.4], [20.8, -4.2], [18, -7], [12, -6]]);
  for (let i = 7; i >= 1; i--) shape(ctx, hollow, i > 1 ? null : 'rgba(3,6,9,0.85)', 'rgba(3,6,9,0.17)', i * 0.7);
  // まめ: クリームがかった 白。上がわは くぼみの かげに 入る
  const bean = P(FF_BEAN);
  shape(ctx, bean, lgrad(ctx, ...P.at([15.2, 1.4]), ...P.at([17.4, 5.8]), ['#ad9c7c', '#d9cbab', '#eee4cc', '#e6d8b8', '#bfa97e']), null);
  within(ctx, bean, () => {
    for (let i = 1; i <= 7; i++) shape(ctx, bean, null, 'rgba(120,92,52,0.06)', i * 0.36);
  });
  const [ex, ey] = P.at([11.6, -5]);
  fishEye(ctx, ex, ey, 6.5, { iris: ['#6d5b4c', '#463b37', '#2e2a2e', '#1d1b20'], pr: 0.78, socket: '0,0,2', socketA: 0.6, ring: 'rgba(132,114,100,0.5)', ringW: 0.06 });
}

// 形の まわりの ぼんやりした 光（ひかる ところ 用）
function softHalo(ctx, pts, rgb, a, wide, n = 10) {
  for (let i = n; i >= 1; i--) shape(ctx, pts, null, `rgba(${rgb},${((a / n) * 1.6).toFixed(4)})`, (wide * 2 * i) / n);
}

// 2まいめ: くらい ところで ひかる すがた。1ぴきぶん（put で 大きさ・むきを 決める）。からだは うみより すこし くらい だけ、光るのは 目の 下の まめだけ
function nightFish(ctx, put, k, far) {
  const F = frame(FF_TOP, FF_BOT, put);
  const tail = put(FF_TAIL);
  const outline = [...F.top, ...tail, ...F.bot.slice().reverse(), ...put(FF_LIPS).reverse()];
  const body = outline;
  const dark = far ? '#0f2440' : '#0a1626';
  const line = far ? 'rgba(96,150,196,0.4)' : 'rgba(126,180,220,0.62)';
  const web = { ray: 'rgba(3,8,18,0.5)', rayW: 0.45 * k, edge: line, edgeW: 0.4 * k, fill: dark, saw: 0.1 };
  for (const [L, [[a, b], tip], n, dy] of [[FF_TOP, FF_FINS.d1, 6, 2], [FF_TOP, FF_FINS.d2, 12, 2], [FF_BOT, FF_FINS.anal, 10, -2]]) rayFin(ctx, put(along(L, a, b, 12, dy)), put(tip), { ...web, n });
  shape(ctx, body, lgrad(ctx, ...put.at([60, -23]), ...put.at([60, 23]), far ? ['#1c3a5e', '#132b4a', '#0f2440'] : ['#1a3452', '#0f2036', '#0a1626', '#0b1829']), null);
  const bean = put(FF_BEAN);
  within(ctx, body, () => {
    softEdge(ctx, body, 7 * k, 0.4, '2,6,16', far ? 6 : 9); // 小さい 魚は ふちの かげも ほそいので、かさねる 回数は 少なくて よい
    crease(ctx, put([[34.6, -18.4], [39.4, -10], [39.6, -1], [35.4, 8.4], [27.6, 17]]), 2 * k, '0,3,10', 0.6, 6);
    // まめの 光が ほおを うすく てらす
    haze(ctx, ...put.at([16, 5]), 25 * k, 19 * k, '70,226,206', 0.55);
    stroke(ctx, F.line((x) => 0.24 + 0.0028 * (x - 36), 40, 120, 30), 'rgba(130,180,214,0.28)', 0.5 * k);
    crease(ctx, put([[1, 5.4], [4.4, 8.2], [8.6, 10.9], [13.4, 13.2], [17.6, 14.6]]), 2.2 * k, '0,4,12', 1, 4);
  });
  stroke(ctx, [...outline, outline[0]], line, 0.4 * k);
  rayFin(ctx, put(FF_PELVIC[0]), put(FF_PELVIC[1]), { ...web, n: 7 });
  rayFin(ctx, put([[35.6, 1.4], [37.4, 4.6], [36.8, 8.4]]), put([[57, -8.6], [60.6, -8.4], [60.2, -4], [56.4, 2.4], [51, 7.6], [45, 10.8]]), { ...web, n: 9 });
  // 目: 光らない。くらい まるに、まめの 光が 下から すこし うつる
  const [ex, ey] = put.at([11.6, -5]);
  disc(ctx, ex, ey, 6.5 * k, '#050a14', 'rgba(108,176,190,0.55)', 0.7 * k);
  within(ctx, ell(ex, ey, 6.5 * k, 6.5 * k, 18), () => haze(ctx, ex, ey + 6 * k, 6 * k, 4 * k, '80,210,200', 0.5));
  disc(ctx, ex - 1.7 * k, ey - 2 * k, 0.8 * k, 'rgba(206,232,244,0.75)');
  // まめの 光: まわりの 水へ ぼんやり ひろがる
  const [bx, by] = put.at([16.6, 3]);
  haze(ctx, bx, by, 27 * k, 24 * k, '66,236,214', 0.4);
  softHalo(ctx, bean, '90,246,222', 0.7, 2.6 * k);
  shape(ctx, bean, lgrad(ctx, ...put.at([15.6, 1.6]), ...put.at([17.6, 6]), ['#f2fffb', '#c9fff2', '#8df6e2']), null);
}

// ---------- マトウダイ ----------
// はかった 写真: 09（真横・りんかくと まとの 場所）・04 と 12（せびれを 立てた すがた・はらびれ）・10（いとの のびかた）・05 と 14（なみの もよう）・03（顔）。
// はなさき〜おの つけねを 1 として、からだの 高さ 0.61（09）、頭 0.31、目の まんなか 0.18・さしわたし 0.07、まとの まんなか 0.46・さしわたし 0.10（ふちの 白い わまで 0.13）、
// おの つけね 0.09、おびれの 長さ 0.32・高さ 0.36、はらびれ 0.32、せびれの とげ 9本（いちばん 長い ものは 0.7。立てた まま うしろへ ながれる 向きに して、絵を たてに のばしすぎない）。
// はなさきから せなかまで ほぼ まっすぐな さか、口さきから のどへも まっすぐ さがる さか ＝ 横むきの 三角の 顔。ここを まるく すると チョウチョウウオに 見える
const JD_TOP = [[0.4, -8.4], [2.6, -11], [6, -14], [11, -18], [17, -22.6], [22, -26.2], [27, -29.6], [33, -32.8], [39, -34.8], [46, -35.4], [54, -34.6], [62, -32.4], [70, -28.8], [78, -23.8], [86, -17.6], [93, -11.4], [98.5, -6.8], [103, -4.4], [107, -4], [110.5, -4.8]];
const JD_BOT = [[0.2, -6], [2, -1.8], [5.2, 4], [9.6, 11.2], [13, 16.8], [15.4, 19.6], [18.4, 20.6], [23, 23.6], [30, 27.6], [38, 30.6], [46, 32], [54, 31.8], [63, 30], [72, 27], [80, 23], [88, 17.4], [94.5, 11.8], [99.5, 8.4], [104, 7.6], [107.5, 8.2], [110.5, 9.2]];
// ちゃいろの なみ: [からだの 座標（x, せなか 0〜おなか 1）, 太さ]。まとを よけて まがり、とちゅうで きれたり 分かれたり する（まっすぐ そろえると しまうまに 見える）
const JD_WAVES = [
  [[[31, 0.1], [37, 0.06], [44, 0.1], [51, 0.06], [58, 0.1], [63, 0.07]], [2, 4, 3.4, 4.4, 3.6, 1.6]],
  [[[68, 0.1], [75, 0.15], [83, 0.12], [91, 0.2], [97, 0.16]], [1.8, 3.8, 3, 3.6, 1.6]],
  [[[29, 0.27], [34, 0.19], [41, 0.21], [48, 0.17], [55, 0.2], [62, 0.18], [69, 0.25], [76, 0.24]], [1.8, 3.6, 4.4, 3.4, 4.2, 3.2, 4, 1.6]],
  [[[81, 0.27], [88, 0.33], [95, 0.32], [102, 0.4]], [1.8, 3.8, 3.2, 1.8]],
  [[[32, 0.4], [36, 0.33], [43, 0.31], [51, 0.28], [59, 0.31], [65, 0.38], [73, 0.36], [80, 0.41], [88, 0.46], [95, 0.45]], [1.6, 3.4, 4, 3, 4.2, 4.4, 3.2, 4, 3.4, 1.6]],
  [[[35, 0.51], [39, 0.5], [42.6, 0.57], [47, 0.63], [53, 0.64], [59, 0.6], [63, 0.52], [70, 0.48], [77, 0.52], [84, 0.57], [92, 0.58], [101, 0.66]], [1.8, 3.4, 3.8, 3, 4, 4.2, 3.2, 4, 3.4, 4, 3.2, 1.6]],
  [[[34, 0.63], [39, 0.68], [45, 0.75], [52, 0.75], [58, 0.72]], [1.8, 4, 3.4, 4, 1.8]],
  [[[63, 0.68], [69, 0.62], [76, 0.66], [83, 0.71], [90, 0.74]], [2, 4, 3.4, 3.8, 1.8]],
  [[[33, 0.78], [39, 0.83], [46, 0.88], [53, 0.86], [60, 0.83], [66, 0.77], [73, 0.79], [80, 0.86]], [1.6, 3.4, 3.8, 3, 3.8, 3.4, 3.6, 1.6]],
  [[[40, 0.95], [47, 0.97], [55, 0.96], [63, 0.93]], [1.6, 2.8, 3, 1.4]],
  [[[70, 0.92], [76, 0.95], [82, 0.98]], [1.6, 2.8, 1.4]],
  [[[43, 0.12], [45.4, 0.2]], [2.4, 2.2]], [[[66, 0.4], [66.6, 0.5]], [2.6, 2.4]], [[[60, 0.72], [64, 0.68]], [2.4, 2.4]], [[[86, 0.34], [84, 0.42]], [2.4, 2.2]], [[[38, 0.7], [36, 0.78]], [2.4, 2.2]],
];
// せびれの とげ: [つけねの x, 長さ, はじめの むき（度。0 = ま上、＋ = うしろ）, さきまでに たおれる 角度]
const JD_SPINES = [[37, 40, -24, 50], [40.6, 66, -4, 84], [44.6, 76, 9, 80], [49, 77, 20, 70], [53.6, 72, 30, 60], [58, 63, 39, 50], [62.2, 50, 46, 42], [66, 35, 52, 32], [69.6, 21, 56, 24]];

// とげ 1本: うしろに ほそながい まくが つき、まくの 先は いとの ように のびる。つけねから 先へ すこしずつ うしろへ たおれる
function crestSpine(ctx, base, len, a0, turn, k, { blade, thread, edge, spot }) {
  const n = 34;
  const [c, w] = [[], []];
  let [x, y] = base;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = ((a0 + turn * t ** 0.85) * PI) / 180;
    c.push([x, y]);
    // まくの はば: つけねは となりの とげまで、長さの 4わりで いとに なる
    w.push(t < 0.44 ? k * (0.92 + 0.5 * Math.sin((t / 0.44) * PI)) * (1 - (t / 0.44) ** 2.6) + 1.5 : 1.5 - 0.9 * ((t - 0.44) / 0.56));
    x += (Math.sin(a) * len) / (n - 1);
    y -= (Math.cos(a) * len) / (n - 1);
  }
  const back = c.map((p, i) => {
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(n - 1, i + 1)]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - ((b[1] - a[1]) / d) * w[i], p[1] + ((b[0] - a[0]) / d) * w[i]];
  });
  const pts = [...c, ...back.slice().reverse()];
  shape(ctx, pts, lgrad(ctx, ...c[0], ...c[Math.round(n * 0.5)], [blade[0], blade[1], blade[1], thread]), edge, 0.5);
  within(ctx, pts, () => {
    // まくの こい まだら（14）と、とげに そった 明るい すじ
    for (const [t, r] of [[0.1, 0.5], [0.2, 0.42], [0.3, 0.34]]) {
      const i = Math.round(t * n);
      haze(ctx, ...mix(c[i], back[i], 0.6), k * r * 1.5, k * r, spot, 0.5);
    }
    strokes(ctx, [0.45, 0.72].map((f) => c.slice(0, 13).map((p, i) => mix(p, back[i], f))), 'rgba(52,38,16,0.34)', 0.35);
  });
  stroke(ctx, c.slice(0, 20).map((p, i) => mix(p, back[i], 0.2)), 'rgba(238,224,184,0.75)', 0.7);
}

const johnDory = {
  group: 'dory', level: 2, similar: ['opah', 'alfonsino', 'snipefish'],
  box: [-73, -81, 76, 62],
  draw(ctx) {
    const put = pose({ deg: 2, cx: 72 });
    const F = once('JD', () => frame(JD_TOP, JD_BOT, put));
    const body = [...F.top, ...put([[111.6, 2]]), ...F.bot.slice().reverse()];
    const edge = 'rgba(70,50,22,0.9)';
    const finRay = 'rgba(40,34,18,0.5)';

    // うしろの ひくい せびれと しりびれ: うすい あおずみ色で すける（04）
    const soft = { ray: 'rgba(48,50,60,0.5)', rayW: 0.42, edge: 'rgba(44,52,74,0.55)', edgeW: 0.4, root: '150,128,86', rootW: 2.4 };
    rayFin(ctx, put(along(JD_TOP, 71, 100, 18, 1.6)), put([[77, -36.4], [83, -37], [89, -34.6], [95, -30], [100.6, -23.6], [104.6, -16.4], [105.4, -10]]), { ...soft, n: 15, fill: lgrad(ctx, ...put.at([86, -18]), ...put.at([94, -34]), ['rgba(134,128,118,0.8)', 'rgba(108,114,128,0.55)', 'rgba(84,96,122,0.5)']) });
    rayFin(ctx, put(along(JD_BOT, 72, 101, 18, -1.6)), put([[79, 36.6], [85, 37.4], [91, 35], [96.6, 30.6], [101.4, 25], [104.8, 18.6], [105.4, 13]]), { ...soft, n: 15, fill: lgrad(ctx, ...put.at([87, 18]), ...put.at([94, 35]), ['rgba(134,128,118,0.8)', 'rgba(108,114,128,0.55)', 'rgba(84,96,122,0.5)']) });
    // おびれ: まるい おうぎ。すじが 太く、あいだの まくは うすい
    rayFin(ctx, put([[108, -4], [109.4, 2], [108, 8.6]]), put([[138.6, -16.6], [142.6, -13], [145.4, -6], [146.4, 2], [145.8, 10.6], [143.2, 18.6], [139.4, 23]]), { n: 13, saw: 1.4, fill: lgrad(ctx, ...put.at([110, 2]), ...put.at([146, 3]), ['rgba(150,124,72,0.95)', 'rgba(140,124,88,0.72)', 'rgba(120,120,112,0.5)', 'rgba(104,112,120,0.44)']), root: '150,122,70', rootW: 4, ray: 'rgba(98,76,38,0.75)', rayW: 0.75, light: 'rgba(240,232,206,0.35)', edge: 'rgba(84,70,44,0.6)', edgeW: 0.4 });
    // むこうがわの はらびれ
    rayFin(ctx, put([[33, 26], [44, 28]]), put([[45, 57], [52, 58.4], [58.6, 55], [62.6, 49], [62, 42]]), { n: 8, saw: 1.2, fill: '#4a4326', root: '84,72,40', rootW: 4, ray: 'rgba(24,20,8,0.5)', edge, edgeW: 0.4 });
    // しりびれの まえの とげ 4本（はらびれの うしろに さがる みじかい まく。09）
    rayFin(ctx, put(along(JD_BOT, 56, 73, 8, -2)), put([[66, 45.6], [70.6, 45.8], [75, 43.4], [78.4, 39.4], [79.8, 34.4]]), { n: 5, saw: 4, fill: lgrad(ctx, ...put.at([62, 28]), ...put.at([74, 45]), ['#8b7643', '#6c5d35', '#565034']), root: '140,120,72', rootW: 4, ray: 'rgba(32,26,12,0.6)', rayW: 0.7, edge, edgeW: 0.45 });
    // せびれの とげ 9本。まえから じゅんに かさねる（うしろの とげの 前の ふちが 見える。04）
    JD_SPINES.forEach(([x, len, a0, turn], i) => {
      const b = put.at([x, edgeY(JD_TOP, x) + 2.6]);
      crestSpine(ctx, b, len, a0, turn, 4.6 - Math.max(0, i - 5) * 0.4, { blade: ['#7a6233', '#96793f'], thread: '#dccb9c', edge: 'rgba(84,64,28,0.85)', spot: '70,50,20' });
    });

    // からだ: せなかは きみどりがかった 茶色、おなかは ぎんいろがかった うすい 茶色
    shape(ctx, body, lgrad(ctx, ...put.at([56, -36]), ...put.at([52, 33]), ['#a48c57', '#b8a06a', '#cdb988', '#dccca4', '#e6dcbf', '#ebe4d0', '#e2d9c0']), null);
    const trunk = put([[24, -40], [27, -28], [31, -20], [35, -13], [36.4, -6], [34, 1], [30, 9], [24, 17], [18, 24], [18, 36], [112, 36], [112, -40]]);
    within(ctx, body, () => {
      within(ctx, trunk, () => {
        waves(ctx, once('JDw', () => JD_WAVES.map(([l, w]) => [resample(l, 30).map(([x, v]) => F.at(x, v)), w])), { rgb: '92,62,24', a: 0.8, seed: 1101, wave: 0.36, soft: 2, steps: 7 });
      });
      // はだの こまかい てり: 金いろと こげちゃの 小さな つぶ（うろこは 見えない ほど 小さい）
      specks(ctx, F, { n: 750, x0: 6, x1: 108, r: 0.18, rgb: '255,240,190', a: 0.5, seed: 1160 });
      specks(ctx, F, { n: 650, x0: 6, x1: 108, r: 0.18, rgb: '74,48,16', a: 0.42, seed: 1161 });
      // おの つけねは おびれの 色へ つなぐ
      ctx.fillStyle = lgrad(ctx, ...put.at([98, 2]), ...put.at([111, 2]), ['rgba(150,122,70,0)', 'rgba(150,122,70,0.25)', 'rgba(150,122,70,0.5)']);
      ctx.fillRect(20, -40, 60, 80);
      // 側線（えらの 上から まるく さがって 尾へ）
      stroke(ctx, F.line((x) => (x < 72 ? 0.12 + 0.4 * ((x - 32) / 40) ** 1.3 : 0.52), 32, 108, 40), 'rgba(74,50,18,0.4)', 0.6);
    });
    softEdge(ctx, body, 10, 0.34, '58,38,12', 9);
    dorySpot(ctx, put);
    doryFace(ctx, put, body, F);

    // ふち
    rim(ctx, F.top, 0.85, edge, 0.5);
    rim(ctx, F.bot, 0.85, edge, 0.5);
    // せなかと おなかの ふちに ならぶ 小さな とげ（12・14）
    const thorn = (L, x, s, h) => {
      const [y, a] = [edgeY(L, x), 0.9];
      shape(ctx, put([[x - 0.9, y - s * 0.3, 1], [x + a + h * 0.4, y + s * h * 0.75, 1], [x + 0.9, y - s * 0.3, 1]]), '#d9c795', 'rgba(70,50,22,0.7)', 0.3);
    };
    for (const [x, h] of [[73, 2], [77.4, 2.4], [81.8, 2.6], [86, 2.5], [90, 2.2], [93.8, 1.8]]) thorn(JD_TOP, x, -1, h);
    for (const [x, h] of [[41, 1.2], [45, 1.4], [49, 1.5], [53, 1.5], [75, 2], [79.4, 2.4], [83.6, 2.6], [87.8, 2.3], [91.8, 1.8]]) thorn(JD_BOT, x, 1, h);

    // 手前の はらびれ: こい オリーブ色の 大きな おうぎ
    rayFin(ctx, put([[23.4, 21.6], [29, 24.4], [36.4, 27.6]]), put([[25.6, 48], [28.6, 56], [34, 60.6], [41, 61.6], [48, 58.8], [53.6, 53.4], [56, 46.6], [53, 39]]), { n: 12, saw: 1.6, fill: lgrad(ctx, ...put.at([29, 24]), ...put.at([43, 60]), ['#d8caa0', '#b09a62', '#806e40', '#655932', '#524a2c']), ray: 'rgba(30,24,8,0.6)', rayW: 0.6, light: 'rgba(204,184,122,0.3)', edge, edgeW: 0.5, open: 0.04 });
  },
};

// まと: くろい まるを、ほそい 白い わで かこむ。まんまるの シールに ならない ように、すこし たてながで ふちは やわらかい
function dorySpot(ctx, put) {
  const [x, y] = put.at([51, -3]);
  const ring = (r, k) => ell(x, y, r, r * k, 28, 0.1).map(([a, b], i) => [a + Math.sin(i * 0.9) * 0.1, b + Math.cos(i * 0.67) * 0.12]);
  for (let i = 1; i <= 8; i++) shape(ctx, ring(7.4 + i * 0.22, 1.08), 'rgba(122,92,40,0.07)', null);
  shape(ctx, ring(7, 1.08), '#f4eed8', 'rgba(120,92,44,0.5)', 0.4);
  shape(ctx, ring(5.8, 1.09), rgrad(ctx, x - 1.4, y - 1.8, 8, ['#4a4038', '#2c2621', '#1c1815']), 'rgba(30,22,12,0.7)', 0.5);
}

// マトウダイの 顔: 口さきから のどへ まっすぐ さがる 大きな 口、三角の ほお、目の うしろから あごへ さがる 長い ほねの うね
function doryFace(ctx, put, body, F) {
  const P = put;
  const dark = '70,48,18';
  within(ctx, body, () => {
    haze(ctx, ...P.at([19, 2]), 9, 12, '168,128,56', 0.55); // ほおの こい 金ちゃ色（04）
    haze(ctx, ...P.at([9, -8]), 9, 8, '246,238,214', 0.4);
    // 顔の もよう: 目から ほおへ さがる ぼんやりした すじ（05）
    waves(ctx, once('JDf', () => [
      [[[25.6, -13], [23.4, -8], [23.6, -2], [20.4, 3], [18.8, 8.6]], [1.4, 3, 2.4, 3, 1.2]],
      [[[19.4, -12.6], [18.6, -7], [16.4, -2.6], [16.8, 3]], [1.4, 2.8, 2.6, 1.1]],
      [[[16.4, -21.4], [13, -17], [9.4, -14.4], [6.4, -12.4]], [1.2, 2.6, 2.2, 1]],
      [[[14.6, -13], [11.6, -9.4], [13.6, -5.6]], [1.2, 2.4, 1]],
      [[[25.6, -26.4], [30, -23.6], [31.6, -17.6], [30.4, -12]], [1.4, 3, 2.6, 1.2]],
      [[[31.4, -7], [31.6, -1], [27.6, 5.4], [24.6, 11]], [1.4, 3, 2.8, 1.2]],
      [[[20.6, 15.4], [25, 18.6], [30.4, 20.4]], [1.2, 2.8, 1.2]],
    ].map(([l, w]) => [P(resample(l, 16)), w])), { rgb: '98,68,26', a: 0.56, seed: 1140, wave: 0.34, soft: 1.7, steps: 5 });
    // 前えらぶたの 長い うね（目の うしろから あごの つけねへ、弓なり）と、えらぶた（小さな 三角。うしろの かどが とがる）
    creases(ctx, [
      [P([[27.8, -21], [29.6, -12], [28.4, -2], [24.4, 8], [18.6, 15.6]]), 2.6],
      [P([[29.6, -21], [34, -14], [36, -6], [33.4, 0.6], [28.6, 9.6], [22, 18]]), 3],
    ], dark, 0.61, 6);
    creases(ctx, [
      [P([[26, -20], [27.4, -11], [26, -2], [22, 7], [17, 13.6]]), 1.8],
      [P([[31, -13], [33.4, -7]]), 1.1],
    ], '252,246,224', 0.7, 4);
    crease(ctx, P([[24.4, -14], [25, -8], [23.4, -1], [19.4, 7], [15.4, 12]]), 1.5, dark, 0.42, 5);
    // 上あごの ほね（うしろほど ひろい へら）。まわりと 同じ 色に して、ふちの かげだけで 見せる（明るい 板に すると、はめこんだ とびらに 見えた）
    const maxilla = P([[2.6, -9], [6, -7.6], [10.4, -2], [14.4, 5], [16.6, 10.4], [15.8, 14.6], [13, 12.8], [9.4, 6.6], [5.2, -1]]);
    shape(ctx, maxilla, lgrad(ctx, ...P.at([4, -7]), ...P.at([15, 13]), ['rgba(222,206,164,0.9)', 'rgba(224,208,168,0.75)', 'rgba(206,186,138,0.8)']), null);
    crease(ctx, P([[4.2, -10], [9.6, -4.6], [14.2, 2.8], [17.6, 9.8], [16.8, 15.4]]), 2, dark, 0.6, 5);
    crease(ctx, P([[6, -6], [10, -0.6], [13.6, 5.8]]), 1.3, '255,250,232', 0.55, 5);
    creases(ctx, [[P([[6.4, -5.6], [7.6, -4.4], [8.8, -3.8]]), 1.6], [P([[10.2, 1.2], [11.8, 1.9], [13.4, 1.6]]), 1.6], [P([[12.4, 7.4], [14, 8.1], [15.8, 7.8]]), 1.6]], '104,72,28', 0.46, 3);
    // のびちぢみする 口の ひだ（目の 前から 口さきへ）と、下あごの かど
    creases(ctx, [[P([[13.6, -13], [9, -11.4], [4.6, -10]]), 1.5], [P([[15, -9.6], [11.4, -7.4], [10, -4.6]]), 1.1], [P([[13, 16.6], [15.8, 15.8], [19, 18.6]]), 1.6]], dark, 0.45, 6);
    // 下あご: 口の 線の 前に、ほそく 見える
    haze(ctx, ...P.at([6.4, 5]), 4, 10, '250,242,218', 0.4);
  });
  // とじた 口の 線: 口さきから 下あごの かどへ ななめ
  shape(ctx, snake(P([[0.6, -7.6], [3.4, -4.2], [7.4, 1.8], [11.4, 8.8], [14.8, 14]]), [0.8, 1.3, 1.2, 1, 0.25], 24).outline, 'rgba(52,32,10,0.94)', null);
  // はなの あな
  for (const [x, y, r] of [[14.2, -16.4, 0.7], [15.6, -17.8, 0.5]]) disc(ctx, ...P.at([x, y]), r, 'rgba(60,40,14,0.75)');
  // 目の うしろの 上の 小さな とげ（09）
  shape(ctx, P([[25.4, -28.2], [27.6, -33.2, 1], [28.8, -30.4]]), '#cbb682', 'rgba(70,50,22,0.8)', 0.4);
  const [ex, ey] = P.at([20.6, -18.4]);
  within(ctx, body, () => fishEye(ctx, ex, ey, 4.5, { iris: ['#ead58e', '#cfae58', '#94742e', '#54401a'], pr: 0.6, socket: dark, socketA: 0.4, ring: 'rgba(58,40,14,0.85)', ringW: 0.09 }));
  // むなびれ: とても 小さい まるい ひれ。えらぶたの すぐ うしろの、にくの ついた 小さな つけねから 生える（09）
  const root = P([[29, 4.6], [31.4, 3.9], [33.2, 5.4], [33.6, 7.6], [32.6, 9.9], [30.4, 10.8], [28.6, 9.6]]);
  within(ctx, body, () => haze(ctx, ...P.at([32, 8.4]), 5, 5, dark, 0.34));
  shape(ctx, root, lgrad(ctx, ...P.at([28.8, 6.6]), ...P.at([33.6, 7.6]), ['rgba(201,177,122,0)', 'rgba(201,177,122,0.6)', '#c9b17a', '#c9b17a']), null);
  crease(ctx, P([[29.4, 11], [32, 11], [34, 9.6]]), 1.1, dark, 0.4, 4);
  rayFin(ctx, P([[32, 4.8], [33, 7.5], [31.6, 10.2]]), P([[38.6, 1.6], [41, 4.4], [41.6, 8], [39.6, 11.6], [36, 13.4]]), { n: 8, saw: 0.5, fill: lgrad(ctx, ...P.at([32.6, 7]), ...P.at([41, 7]), ['#c9b17a', '#d8c594', 'rgba(202,182,130,0.9)']), ray: 'rgba(80,56,20,0.6)', rayW: 0.4, edge: 'rgba(80,56,20,0.75)', edgeW: 0.4, open: 0.12 });
}

// ---------- オオカミウオ ----------
// はかった 写真: 12（真横・からだの 比）・01（真横・おとなの せびれと まだら）・10（まがって ねそべる すがた・とじた 口）・11（おとなの 頭と まだら）・07 と 14（顔・しわ・目）・13（あいた 口と 前歯）。
// 全長を 1 として、からだの 高さ 0.21、頭 0.185（12）〜0.21（11）→ 0.20、頭の 高さ 0.20、目は はなさきから 0.06・さしわたし 0.027、口の 長さ 0.08、むなびれは 長さ 0.14・高さ 0.12（01・12。よこに ながい まるい おうぎ）、のどと おなかの 高さの ちがい 0.025（12。1本の なめらかな 線）、
// せびれの 高さ 0.045（えらの 上から おの つけねまで）、しりびれは 0.48 から、おびれ 0.07 で まるい。はらびれは ない。
// おでこは 口から ほぼ まっすぐ 立ちあがる。頭を 小さく、尾を 糸の ように すると ウナギや ヌタウナギに 見える
const WF_TOP = [[-0.9, 6.2], [-0.4, 2.4], [1.4, -2.6], [4.4, -7.6], [8.6, -12], [14, -15.6], [21, -18.4], [29.6, -20.2], [39, -20.8], [51, -20], [66, -19], [84, -17.2], [104, -15], [124, -12.4], [143, -9.6], [159, -7], [171, -5.4], [180, -5.2]];
// 下くちびるは 上くちびると おなじか すこし 前へ 出る、あつい まるい まき（07・10・11）。ななめに そぐと 人の よわい あごに 見えた
const WF_BOT = [[-1.7, 9.4], [-2.7, 11.6], [-2.6, 14.2], [-0.7, 16.8], [3.6, 18.9], [8.4, 20.2], [15, 21], [22, 21.2], [30, 20.8], [38, 20.5], [48, 20.5], [58, 20.3], [69, 19.4], [82, 17.8], [97, 15.6], [112, 13.2], [128, 10.8], [144, 8.4], [159, 6.2], [171, 4.8], [180, 4.8]];
const WF_TAIL = [[186, -7], [191.6, -7.6], [195, -4.6], [196, 0], [195, 4.6], [191.6, 7.6], [186, 6.8]];

// 芯の 曲がりに そわせる: よこむきで 決めた 点 [頭からの 長さ, 芯からの ずれ] を、まがった からだに うつす（長さと 太さは かわらない）
function bender(core, len) {
  const n = 160;
  const L = resample(core, n);
  const at = (p) => {
    const u = clamp((p[0] / len) * (n - 1), 0, n - 1.001);
    const i = Math.floor(u);
    const c = mix(L[i], L[i + 1], u - i);
    const [a, b] = [L[Math.max(0, i - 5)], L[Math.min(n - 1, i + 6)]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [tx, ty] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    const over = p[0] - clamp(p[0], 0, len);
    return [c[0] + tx * over - ty * p[1], c[1] + ty * over + tx * p[1], ...(p[2] ? [1] : [])];
  };
  const all = (list) => list.map(at);
  all.at = at;
  return all;
}

// うすい まだら: まわりは ぼんやり、中は 小さな つぶの あつまり（07・10・11）。はっきりした 丸に すると ヒョウがらに 見える。
// list = [まんなか, よこの 半径, たての 半径]。おなじ こさの ものは まとめて ぬる（1つずつ ぬると おそい）
function paleBlotches(ctx, list, seed, a = 1, size = 1) {
  // 1つの まだらは ふぞろいな かたまり 5つを とかした 形（まんまるに ぼかすと、光る 玉に 見えた）
  const [lobes, grains] = once(`blotch${seed}`, () => {
    const rnd = seeded(seed);
    const near = () => rnd() - 0.5;
    return [
      list.flatMap(([[x, y], rx, ry]) => Array.from({ length: 5 }, () => {
        const [px, py, d] = [x + near() * rx * 1.5, y + near() * ry * 1.5, near() * 2.4];
        return [[[px - rx * 0.36, py - d], [px, py], [px + rx * 0.36, py + d]], [0.3, 0.5, 0.26].map((w) => w * ry * (0.8 + rnd() * 0.5))];
      })),
      list.flatMap(([[x, y], rx, ry]) => Array.from({ length: 70 }, () => {
        const [q, t] = [Math.sqrt(rnd()) * 1.12, rnd() * PI * 2];
        const [r, d] = [size * (0.24 + rnd() * 0.36) * (1.25 - q * 0.7), rnd() * PI];
        return [x + Math.cos(t) * rx * q, y + Math.sin(t) * ry * q, Math.cos(d) * r, Math.sin(d) * r];
      })),
    ];
  });
  if (a > 0.6) for (const [[x, y], rx, ry] of list) haze(ctx, x, y, rx * 1.2, ry * 1.2, '206,166,120', 0.3 * a); // うすい まだらは つぶと かたまりだけで 足りる
  waves(ctx, lobes, { rgb: '214,176,130', a: 0.5 * a, seed: seed + 50, wave: 0.4, soft: 1.8 * size, steps: 4 });
  dab(ctx, grains, `rgba(236,204,156,${0.5 * a})`, size * 0.6);
}

// たるんだ 皮の しわ: こい みぞと、その 下の 明るい ふち。list = [線, 太さ] の ならび（おなじ こさは まとめて ぬる）
function wrinkles(ctx, list, a = 0.5, n = 5) {
  const wide = list.filter(([, w]) => w > 1.15); // ほそい しわは 明るい ふちが 見えないので かかない
  if (wide.length) creases(ctx, wide.map(([l, w]) => [l.map(([x, y]) => [x + w * 0.35, y + w * 0.55]), w * 0.8]), '214,170,138', a * 0.62, 3);
  creases(ctx, list, '22,10,7', a, n);
}

const wolffish = {
  group: 'wolffish', level: 2, similar: ['blobfish', 'giantSlickhead', 'hagfish'],
  box: [-95, -28, 95, 30],
  draw(ctx) {
    // 頭を すこし もちあげて ねそべり、からだは ゆるい S字。尾は 上へ まがる
    const put = once('WFp', () => bender([[-94, -7], [-74, -8.6], [-52, -5.6], [-26, 1.2], [4, 5], [34, 3.6], [62, -3.4], [94, -14]], 196));
    const F = once('WF', () => frame(WF_TOP, WF_BOT, put));
    const tail = put(WF_TAIL);
    const lips = put([[-1.3, 9], [0.4, 8.4, 1], [-0.9, 7.5]]);
    const body = [...F.top, ...tail, ...F.bot.slice().reverse(), ...lips];
    const edge = 'rgba(28,14,10,0.92)';

    // せびれ（えらの 上から おの つけねまで 1まい）と しりびれ。先は なみうち、うしろの はしは まるく おちる
    const ribbonFin = (L, x0, x1, h, dir, n, rise) => {
      const base = along(L, x0, x1, 40, -dir * 2.4);
      const tip = base.map(([x, y], i) => {
        const t = i / 39;
        const k = Math.min(1, 0.12 + t / rise) ** 0.7 * Math.min(1, (1 - t) / 0.035 + 0.1) ** 0.6;
        return [x + (dir < 0 ? 6 : 3.6) * k, y + dir * (2.4 + h * k * (0.95 + 0.03 * Math.sin(i * 1.2 + 1) + 0.05 * Math.sin(i * 0.46)))];
      });
      return rayFin(ctx, put(base), put(tip), { n, saw: 0.22, fill: lgrad(ctx, ...put.at([x0, dir * 16]), ...put.at([x1, dir * 12]), ['#4e3a2f', '#463329', '#3a2a24', '#30231f']), root: '66,47,37', rootW: 3.4, rootN: 4, ray: 'rgba(20,9,7,0.5)', rayW: 0.42, light: 'rgba(206,164,136,0.2)', edge, edgeW: 0.5, rimW: 1.6, rimRgb: '20,10,9', rimA: 0.42 });
    };
    ribbonFin(WF_TOP, 37, 176, 9.4, -1, 62, 0.13);
    ribbonFin(WF_BOT, 92, 175, 6.6, 1, 40, 0.12);

    // むこうがわの むなびれ: のどの 下から 先だけ 見える（12・13）
    rayFin(ctx, put([[37, 17], [48, 18]]), put([[43.6, 28.4], [50, 30.4], [55, 28.6], [57, 23.6], [56, 18.6]]), { n: 9, saw: 0.5, fill: '#33241e', root: '40,28,23', rootW: 3, rootN: 4, ray: 'rgba(12,5,4,0.55)', rayW: 0.45, edge, edgeW: 0.45 });
    // からだ
    shape(ctx, body, bodyTone(ctx, F), null);
    within(ctx, body, () => {
      // せなかは くらく、おなかは すこし うすい（芯が まがって いるので、線に そって ぼかす）
      glow(ctx, F.line(0.02, 2, 184, 18), 22, '30,20,15', 0.5, 7);
      glow(ctx, F.line(0.93, 40, 120, 9), 13, '176,130,110', 0.42, 5);
      glow(ctx, F.line(0.34, 30, 178, 14), 7, '206,166,138', 0.16, 3); // わきの てり
      const blots = [[45, 0.24, 6.2, 5], [62, 0.2, 5, 5.6], [79, 0.25, 6.4, 5], [97, 0.22, 5, 4.4], [113, 0.27, 5.6, 4], [130, 0.26, 4.4, 3.2], [146, 0.32, 4.2, 2.6], [54, 0.52, 4, 3.6], [72, 0.55, 4.6, 3.4], [90, 0.54, 4, 3], [107, 0.6, 3.4, 2.4], [124, 0.6, 3.2, 2]];
      const spots = blots.map(([x, v, rx, ry]) => [F.at(x, v), rx, ry]);
      paleBlotches(ctx, spots.slice(0, 7), 1310, 0.95);
      paleBlotches(ctx, spots.slice(7), 1320, 0.55);
      // はだの こまかい つぶ（うろこは 小さく、かわの ように 見える）
      specks(ctx, F, { n: 1150, x0: 2, x1: 184, r: 0.24, rgb: '26,15,10', a: 0.5, seed: 1301 });
      specks(ctx, F, { n: 750, x0: 2, x1: 184, r: 0.22, rgb: '230,196,154', a: 0.5, seed: 1302 });
      // からだの よこじわ（たるんだ 皮。ふぞろいに）
      wrinkles(ctx, [[52, 0.1, 0.4], [58, 0.5, 0.86], [69, 0.12, 0.34], [76, 0.6, 0.9], [87, 0.1, 0.42], [101, 0.12, 0.36], [118, 0.14, 0.4], [136, 0.2, 0.5], [153, 0.2, 0.6]].map(([x, a, b]) => [0, 0.33, 0.66, 1].map((t) => F.at(x + 2.6 * Math.sin(t * 2.6), a + (b - a) * t))).map((l) => [l, 1.1]), 0.26, 3);
      // おびれの すじ
      strokes(ctx, Array.from({ length: 11 }, (_, i) => { const t = i / 10 - 0.5; return put([[178 + 2 * Math.abs(t), t * 8], [187, t * 13], [195.4 - 14 * t * t, t * 15.4]]); }), 'rgba(18,8,7,0.55)', 0.5);
      glow(ctx, tail, 5, '24,12,11', 0.5, 4);
    });
    softEdge(ctx, body, 9, 0.42, '20,8,5', 8);
    wolfFace(ctx, put, body);

    // ふち
    rim(ctx, F.top, 0.9, edge, 0.5);
    rim(ctx, F.bot, 0.9, edge, 0.5);
    stroke(ctx, [F.top[F.top.length - 1], ...tail, F.bot[F.bot.length - 1]], edge, 0.6);
    stroke(ctx, [F.bot[2], F.bot[1], F.bot[0], ...lips, F.top[0], F.top[1]], edge, 0.6);

    // むなびれ: よこに ながい まるい おうぎ。つけねは 太い にくで からだに つながる
    within(ctx, body, () => glow(ctx, put([[46, 18.6], [56, 18], [66, 12.6]]), 7, '14,5,3', 0.34, 4));
    rayFin(ctx, put([[38.8, 0], [41.4, 4.4], [40.8, 9.6], [38.2, 13.2]]), put([[57, -3], [63.4, -0.8], [67.4, 3.4], [68.8, 8.6], [67.4, 13.8], [63.4, 17.8], [57, 20], [49.6, 20.4], [44, 18.8]]), { n: 19, saw: 0.5, fill: lgrad(ctx, ...put.at([39, 6]), ...put.at([68, 9]), ['rgba(100,75,60,0.3)', '#664c3d', '#543d31', '#402e27', '#2f221e']), ray: 'rgba(20,10,7,0.5)', rayW: 0.45, light: 'rgba(214,174,144,0.28)', edge: 'rgba(28,14,10,0.8)', edgeW: 0.5, open: 0.16, bow: 0.02 });
    glow(ctx, put([[38.6, 0.8], [40.8, 4.8], [40.2, 9.4], [38, 12.4]]), 4.2, '96,71,57', 0.7, 5);
  },
};

const bodyTone = (ctx, F) => lgrad(ctx, ...F.at(60, 0), ...F.at(60, 1), ['#47352a', '#574133', '#654c3c', '#735847', '#856757', '#957768']);

// オオカミウオの 顔（とじた 口）: ふくらんだ ほお・あつい くちびる・小さな 目・たるんだ しわ
function wolfFace(ctx, put, body) {
  const P = put;
  const dark = '20,9,6';
  within(ctx, body, () => {
    haze(ctx, ...P.at([22, 6]), 13, 12, '180,140,116', 0.42); // ふくらんだ ほお
    haze(ctx, ...P.at([17, -12]), 12, 5, '172,138,114', 0.34); // おでこ
    // えらぶたの うしろの 大きな ひだと、くちびるの 上と 下の みぞ
    creases(ctx, [
      [P([[34, -14], [38.6, -6], [39.8, 3], [38, 12], [32, 18.6], [24, 21]]), 4.4],
      [P([[-0.4, 3.2], [4.4, 2.8], [10.6, 3.8], [17, 6.4], [22.6, 10.4], [23.4, 14]]), 1.6],
      [P([[-0.6, 15], [6, 15.8], [12.4, 17], [18.6, 17]]), 1.4],
    ], dark, 0.62, 7);
    crease(ctx, P([[32, -13], [36.4, -5.6], [37.4, 3], [35.6, 11], [30, 17]]), 1.7, '206,160,132', 0.5, 4);
    // しわ: 大きな たるみ（目の 下から 口の かどを まわる・ほお・のど）と、こまかい しわの むれ（11: おでこと あたまの 上は 前から うしろへ、目の うしろは 目から ほおへ ひろがる）。
    // 大きな ひだだけだと、頭が ゴムの ように つるんと 見えた
    wrinkles(ctx, [[P([[6, -1.6], [13, 0.6], [20.6, 5], [25, 11.6], [24, 18.4]]), 2.6], [P([[16.4, -5.4], [23, -5.6], [29.4, -1], [31.6, 5.6]]), 2], [P([[27, 8.4], [28.6, 13], [26.6, 18.6]]), 2]], 0.44, 5);
    creases(ctx, [
      ...folds(1351, [[7, -10.4], [13, -14], [21, -16.8], [31, -18.4]], [[14, -11.6], [20, -13.2], [26, -13.6], [32, -12.6]], 9).map((l) => [P(l), 0.8]),
      ...folds(1352, [[16, -9.4], [21, -10.8], [27, -9.4], [32.6, -4.6]], [[14.6, -3.4], [18, -0.2], [21.6, 3], [24, 7]], 9).map((l) => [P(l), 0.62]),
      ...folds(1353, [[31, -2], [34.6, 3], [34.6, 9], [31, 15]], [[24.4, 5], [27.6, 9], [27.6, 14], [24, 19]], 6).map((l) => [P(l), 0.56]),
      ...folds(1354, [[3, -5], [2.4, -1.4], [3, 2]], [[7.6, -3], [6.4, -0.6], [6.4, 2]], 3).map((l) => [P(l), 0.5]),
      ...[[3, 4.4, 2.6, 7.4], [6.6, 4.6, 6.6, 7.6], [10.4, 5.6, 10, 8.4], [14, 7, 13.6, 9.6], [17.4, 8.8, 16.8, 11], [2, 10.4, 2.4, 14], [5.6, 10.6, 5.8, 14], [9.6, 11.4, 9.6, 14.8], [13.4, 12.6, 13.2, 15.6]].map(([a, b, c, d]) => [P([[a, b], [(a + c) / 2 + 0.3, (b + d) / 2], [c, d]]), 0.5]), // くちびるの よこぎる みじかい しわ
    ], dark, 0.5, 2);
    // あつい くちびる: はだの ひだの つづき。べつの 色で ぬると、人の くちびるに 見えた
    const upper = P([[-0.4, 7.6], [0.2, 4.2], [4, 4], [10, 5], [16, 7.4], [21, 10.6], [21.6, 12.8], [18, 12.2], [12, 10], [5.6, 8.6]]);
    const lower = P([[-2, 9.6], [-0.2, 9], [5.6, 9.4], [12, 10.9], [18, 12.8], [21, 13.4], [18.6, 15.6], [12, 15.6], [5.6, 14.6], [0.4, 14.2], [-2.2, 12.6]]);
    for (const l of [upper, lower]) {
      shape(ctx, l, 'rgba(150,118,98,0.4)', null);
      softEdge(ctx, l, 1.6, 0.26, dark, 4);
    }
    // 口を とじた 線: ひくい ところを ゆるく なみうって 目の うしろの 下まで（人の 口の ように「へ」の字に しない）
    shape(ctx, snake(P([[-0.4, 8.6], [4.6, 8.8], [9.4, 9.5], [14, 11], [18.4, 11.8], [21.6, 11.6]]), [0.6, 1, 0.9, 1, 0.8, 0.25], 28).outline, 'rgba(14,7,4,0.95)', null);
  });
  // はなの あな（みじかい くだ）
  disc(ctx, ...P.at([5.2, -4.6]), 0.55, 'rgba(14,6,4,0.85)');
  const [ex, ey] = P.at([12, -7]);
  haze(ctx, ex, ey, 5.6, 4.8, dark, 0.5);
  fishEye(ctx, ex, ey, 2.9, { iris: ['#a98f68', '#7d6444', '#54402c', '#35271d'], pr: 0.64, socket: dark, socketA: 0.4, ring: 'rgba(16,7,4,0.9)', ringW: 0.12 });
  crease(ctx, P([[8.6, -8.4], [10.4, -10.4], [13.2, -10.6], [15.8, -8.4]]), 1, dark, 0.6, 4);
}

export const SPECIES = { johnDory, flashlightFish, wolffish };

// 見分けポイントの 番号の 場所（js/i18n/zukan/deep.js の marks と 同じ じゅん）
export const MARK_POINTS = {
  johnDory: [[-21, -4, 1], [9, -74, 1], [6, 8, 1], [-66, -1, -1]],
  flashlightFish: [[-63.6, 0.3, -1], [0, 6, 1], [64.4, -16.3, 1], [-27, -26.6, 1]],
  wolffish: [[-76, -23, -1], [18, 10, 1], [31, -13.6, 1], [-16, -4, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

flashlightFish.alt = {
  box: [-92, -62, 92, 62],
  draw(ctx) {
    // くらい うみ: ふちの ぼけた まるい ところだけ（カードは 白の まま）
    ctx.save();
    ctx.scale(1, 62 / 92);
    disc(ctx, 0, 0, 92, rgrad(ctx, 0, 0, 92, ['#1d4d7c', '#1c4b79', '#1b4876', '#1a4572', '#18416d', '#173e69', '#153b64', '#15385f', '#14365c', '#14355b', '#14355b', 'rgba(20,53,91,0.93)', 'rgba(24,57,96,0.6)', 'rgba(34,68,108,0.18)', 'rgba(40,74,114,0)']));
    ctx.restore();
    // 3びきは はなして おく（尾の 先が ふれると、くろい かげで 1ぴきの 形に つながって 見える）。頭の まわりには かならず くらい うみを のこす
    nightFish(ctx, pose({ deg: -8, k: 0.29, flip: true, cx: 78, x: 41, y: -31.5, bend: (x) => 0.0016 * (x - 70) ** 2 }), 0.29, true);
    nightFish(ctx, pose({ deg: 9, k: 0.38, cx: 78, x: 33, y: 32, bend: (x) => -0.0012 * (x - 80) ** 2 }), 0.38, true);
    nightFish(ctx, pose({ deg: -3, k: 0.66, cx: 78, x: -21, y: -2, bend: (x) => 0.0006 * (x - 70) ** 2 }), 0.66, false);
  },
  marks: [[0, -62.4, 3.6, -1], [3, -24.5, -22, 1]],
};

// 2まいめ: 横から 見た 頭。口を あけて、前の みじかい 歯と、おくの くだく 歯を 見せる（13・11）。頭の 長さ（えらの ふちまで）を 100 として、頭の 高さ 94（11 で 92・13 で 81）、目は 前から 0.2・さしわたし 0.1、
// 口の 深さ 0.42、口の あき 0.22、前歯の 長さ 0.045（13）で、歯ぐきから 生え、くちびるの うしろに ある。
// あごの あいだは、むこうがわの ほおと 歯ぐきを くらい 赤茶の 面で かく。ここを 白へ ぼかすと、頭に あなや きりが あいた ように 見えた。前の はしだけ 紙が 見える
const WH_TOP = [[-69.4, -4.6], [-71.6, -9.6], [-70.8, -17], [-67.8, -25.2], [-62, -33], [-53, -39.6], [-42, -44.4], [-28, -47.6], [-12, -49.6], [8, -50.6], [30, -50.8], [52, -50.2], [74, -49.4, 1]];
const WH_LIP = [[-69.4, -4.6], [-66.4, -1.6], [-60.6, 0.4], [-53, 2], [-45, 4.2], [-37, 7.2], [-30, 10.8], [-25, 15.4]];
const WH_JAW = [[-25, 15.4], [-31, 18], [-38, 19.8], [-46, 20.8], [-54, 21], [-61, 20.8], [-66.8, 22.4]];
const WH_BOT = [[-66.8, 22.4], [-70.6, 26.2], [-71, 31.8], [-67.6, 37.2], [-60, 41.6], [-49, 44.8], [-36, 47], [-20, 48.4], [-4, 48.6], [12, 48], [26, 47.8], [40, 49.2], [56, 51.2], [74, 52, 1]];

// 歯 1本: [つけねの x, y, 長さ, 太さ, むき（度。0 = ま下、プラスで うしろへ）, まるい?]。前の 歯は みじかく 太い 円すいで、先は まるい。おくの 歯は ひくい こぶで つやを つけない（光らせると 人の おくばに 見えた）
function tooth(ctx, [x, y, len, w, deg, round], up, far) {
  const a = (deg * PI) / 180;
  const s = up ? -1 : 1;
  const [ux, uy] = [Math.sin(a), Math.cos(a) * s];
  const at = (u, v) => [x + ux * u + uy * v * s, y + uy * u - ux * v * s];
  const pts = round
    ? [at(-1.4, -w * 0.5), at(len * 0.5, -w * 0.54), at(len * 0.92, -w * 0.3), at(len, w * 0.08), at(len * 0.84, w * 0.42), at(len * 0.3, w * 0.56), at(-1.4, w * 0.5)]
    : [at(-1.4, -w * 0.54), at(len * 0.36, -w * 0.47), at(len * 0.74, -w * 0.28), at(len * 0.97, -w * 0.06), at(len, w * 0.12), at(len * 0.8, w * 0.32), at(len * 0.36, w * 0.49), at(-1.4, w * 0.54)];
  const tone = round ? ['#5d4630', '#87704e', '#9a8562'] : far ? ['#8a7050', '#ab9674', '#b9a784'] : ['#a98a5e', '#d6c49e', '#e8dcc0'];
  shape(ctx, pts, lgrad(ctx, ...at(0, 0), ...at(len, 0), tone), 'rgba(58,34,24,0.7)', 0.45);
}

wolffish.alt = {
  box: [-75, -60, 71, 54],
  draw(ctx) {
    const edge = 'rgba(28,14,10,0.92)';
    const dark = '20,9,6';
    const put = pose({});
    const F = once('WH', () => frame([[-71.6, -9.6], ...WH_TOP.slice(2)], [[-71, 31.8], ...WH_BOT.slice(3)], put));
    const body = [...WH_TOP.map((p, i) => (i ? p : [...p, 1])), ...WH_BOT.slice().reverse(), ...WH_JAW.slice(0, -1).reverse(), ...WH_LIP.slice(1, -1).reverse()];

    // 口の 中: むこうがわの ほおの うちがわ。前の ふちは くっきりした まるい 線で おわる
    const wall = [[-22, 10], [-22, 20], [-34, 23], [-55, 24], [-54.4, 19.4], [-50.4, 15], [-48.6, 11.4], [-50, 7.4], [-55, 3], [-57, -2], [-40, 0]];
    shape(ctx, wall, lgrad(ctx, -56, 11, -26, 15, ['#6b3a34', '#54292a', '#3c1c1c', '#241010']), 'rgba(40,18,14,0.85)', 0.6);
    // 上と 下の 歯ぐき（うすい 赤茶の にく。11）。くちびるの うらから 前の はしまで つづき、歯は ここから 生える
    const gumU = [[-64.6, -3], [-64.8, -0.9], [-62.6, 1], [-58, 2.5], [-51, 4], [-43.6, 6.4], [-36, 9.6], [-29.4, 13], [-25, 15.8], [-24, 10], [-40, 0]];
    const gumL = [[-65.6, 24.6], [-64.8, 21.4], [-61.4, 19.3], [-55, 18.8], [-47, 18.7], [-39, 17.8], [-32, 16.4], [-26, 15], [-24, 20], [-44, 26]];
    const flesh = (y0, y1) => lgrad(ctx, -66, y0, -28, y1, ['#956657', '#835547', '#633c34', '#3f211d']);
    // むこうがわの 前歯は 1本ずつ
    tooth(ctx, [-61.4, 1, 3.4, 2.6, 4], false, true);
    tooth(ctx, [-60, 20, 3.2, 2.6, -4], true, true);
    // おくの 歯: くちびるの かげに ひくい こぶが 2つずつ
    for (const t of [[-44.6, 5.4, 2.8, 5.4, 16, 1], [-38.6, 7.8, 2.6, 5, 24, 1]]) tooth(ctx, t, false);
    for (const t of [[-46.4, 19, 2.6, 5.4, -2, 1], [-40.2, 18.2, 2.4, 5, -8, 1]]) tooth(ctx, t, true);
    // 手前の 前歯: みじかく ふぞろい
    for (const t of [[-64.4, -0.4, 4.2, 3.4, -8], [-58, 1.6, 4.6, 3.4, 5], [-53.4, 2.8, 3.2, 3, 11]]) tooth(ctx, t, false);
    for (const t of [[-63, 20.8, 4, 3.3, -9], [-56.6, 19.6, 4.3, 3.4, 3], [-52, 19.6, 2.8, 3, 8]]) tooth(ctx, t, true);
    shape(ctx, gumU, flesh(0, 14), 'rgba(52,24,18,0.55)', 0.5);
    shape(ctx, gumL, flesh(20, 16), 'rgba(52,24,18,0.55)', 0.5);

    // せびれの はじまり
    rayFin(ctx, along(WH_TOP, 16, 74, 18, 4), [[23, -54.4], [29, -57.4], [37, -59], [48, -59.8], [62, -59.8], [76, -59]], { n: 18, saw: 0.3, fill: vgrad(ctx, -60, -47, ['#33241f', '#46332a']), ray: 'rgba(20,9,7,0.5)', rayW: 0.7, light: 'rgba(206,164,136,0.2)', edge, edgeW: 0.7 });
    shape(ctx, body, vgrad(ctx, -51, 52, ['#47352a', '#574133', '#694f3f', '#77594a', '#866757', '#937463']), null);
    within(ctx, body, () => {
      glow(ctx, WH_TOP.slice(3), 40, '30,20,15', 0.5, 8);
      haze(ctx, 4, 14, 34, 28, '188,146,122', 0.46); // ふくらんだ ほお
      haze(ctx, -34, -34, 24, 10, '176,140,116', 0.34);
      haze(ctx, 44, -28, 13, 9, '206,166,120', 0.4);
      specks(ctx, F, { n: 1200, x0: -70, x1: 72, r: 0.34, rgb: '26,15,10', a: 0.46, seed: 1331 });
      freckles(ctx, F);
    });
    // えらぶたの ひだ
    crease(ctx, [[22, -34], [33, -17], [36, 3], [32, 23], [22, 36], [8, 43]], 9, dark, 0.62, 9);
    crease(ctx, [[18, -31], [28, -15], [30.6, 3], [27, 21], [17, 34]], 4, '206,166,138', 0.45, 5);
    // しわ: 目の 下から 口の かどを まわる 大きな たるみ
    wrinkles(ctx, [[[[-54, -13], [-38, -7.4], [-22, 1], [-13.6, 13], [-16.6, 25], [-25, 32]], 5.4], [[[-19.6, 9], [-17, 15], [-19, 21]], 3]], 0.5, 6);
    // こまかい しわの むれ（11）: おでこから あたまの 上、目の うしろから ほお、ほおから 口の かど、下あご
    creases(ctx, [
      ...folds(1361, [[-60, -29], [-44, -38], [-22, -43], [6, -44]], [[-44, -34.4], [-28, -35], [-10, -34], [8, -30]], 9),
      ...folds(1362, [[-40, -30], [-24, -31.6], [-6, -26], [6, -12]], [[-42, -18], [-31, -9.6], [-20, 0], [-11, 12]], 11),
      ...folds(1363, [[10, -24], [20, -8], [22, 8], [16, 26]], [[-6, -4], [0, 8], [-1, 22], [-10, 36]], 10),
      ...folds(1364, [[-56, 33], [-42, 36], [-28, 36], [-16, 31]], [[-50, 41], [-36, 43.4], [-22, 43.6], [-6, 39]], 6),
      ...folds(1365, [[-69, -20], [-64, -16], [-57, -14]], [[-68, -9.6], [-60, -8.6], [-52, -7.6]], 4),
    ].map((l) => [l, 1.5]), dark, 0.42, 3);
    within(ctx, body, () => {
      // くちびる: はだの つづきの あつい まき（13・11）。みじかい しわが よこぎる
      glow(ctx, WH_LIP.map(([x, y]) => [x, y - 4]), 7, '186,146,122', 0.44, 5);
      glow(ctx, WH_JAW.map(([x, y]) => [x + 0.4, y + 4.4]), 7, '190,150,126', 0.44, 5);
      creases(ctx, [[[[-70.4, -10.6], [-61, -7.8], [-49, -5], [-37, -0.6], [-26, 5.6], [-18.6, 14.4], [-19.6, 22.4]], 3], [[[-68, 34], [-56, 30.8], [-43, 29.8], [-31, 26.6], [-23.4, 21.4]], 2.8]], dark, 0.52, 6);
      creases(ctx, [[-63.6, -7, -63, -1.4], [-57.4, -5.6, -56.4, 0.4], [-51, -4.2, -49.4, 1.8], [-44.6, -2.2, -42.6, 4], [-38, 0.4, -35.6, 6.6], [-31.4, 3.8, -28.6, 9.8], [-62.4, 23, -63.4, 30.6], [-55.6, 23, -55.8, 30], [-48.6, 23, -48.2, 29.4], [-41.6, 22, -40.4, 28.4], [-34.8, 20.4, -33, 26.4]].map(([a, b, c, d]) => [[[a, b], [(a + c) / 2 + 0.6, (b + d) / 2], [c, d]], 1.2]), dark, 0.38, 3);
    });
    softEdge(ctx, body, 13, 0.4, '20,8,5', 10);
    rim(ctx, WH_TOP.slice(1), 1.1, edge, 0.5);
    rim(ctx, WH_BOT.slice(1), 1.1, edge, 0.5);
    rim(ctx, [WH_TOP[1], ...WH_LIP], 1, edge, 0.4);
    rim(ctx, [...WH_JAW, WH_BOT[1], WH_BOT[2]], 1, edge, 0.4);
    // はなの あなと 目
    haze(ctx, -65, -18.6, 2.6, 2.2, dark, 0.5);
    disc(ctx, -65.2, -18.8, 1.1, 'rgba(12,5,3,0.9)');
    haze(ctx, -49.6, -24, 11, 9.6, dark, 0.46);
    fishEye(ctx, -50, -24, 5.4, { iris: ['#a98f68', '#7d6444', '#54402c', '#35271d'], pr: 0.64, socket: dark, socketA: 0.4, ring: 'rgba(16,7,4,0.9)', ringW: 0.11 });
    crease(ctx, [[-57, -27.4], [-53.4, -31.4], [-47.6, -31.8], [-42, -27.6]], 1.9, dark, 0.55, 6);
    // からだの うしろは、まるく ふぞろいな ふちで すこしずつ うすく（まっすぐ 消すと、切りぬいた 写真に 見えた）
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const fade = (x, y, r0, r1, a, box) => {
      ctx.fillStyle = rgrad(ctx, x, y, r1, [0, 0.06, 0.24, 0.5, 0.76, 0.94, 1].map((q) => `rgba(0,0,0,${q * a})`), x, y, r0);
      ctx.fillRect(...box);
    };
    for (const [x, y, r] of [[63, -30, 20], [70, 8, 13], [54, 42, 22], [57, -56, 15]]) {
      ctx.fillStyle = rgrad(ctx, x, y, r, [0.6, 0.5, 0.3, 0.1, 0].map((q) => `rgba(0,0,0,${q})`));
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    fade(-44, 0, 82, 114, 1, [6, -80, 90, 160]);
    ctx.restore();
  },
  marks: [[0, -14, -36, 1]],
};

// うすい そばかす: こまかい 点と、2つ 3つ つながった みじかい 点で、あらい あみの ように なる（07）。長く つなげると、ひっかいた きずに 見えた
function freckles(ctx, F) {
  const [dots, lines] = once('freckles', () => {
    const rnd = seeded(1371);
    const at = () => F.at(-69 + rnd() * 140, 0.02 + rnd() * 0.94);
    return [
      Array.from({ length: 900 }, () => {
        const [q, t] = [0.2 + rnd() * 0.34, rnd() * PI];
        return [...at(), Math.cos(t) * q, Math.sin(t) * q];
      }),
      Array.from({ length: 480 }, () => {
        const [x, y] = at();
        const [d, q, e] = [rnd() * PI, 0.5 + rnd() * 0.6, (rnd() - 0.5) * 1.6];
        const [u, v] = [Math.cos(d) * q, Math.sin(d) * q];
        return [[x - u, y - v], [x, y], [x + u - v * e, y + v + u * e]];
      }),
    ];
  });
  dab(ctx, dots, 'rgba(230,196,154,0.44)', 0.62);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(226,190,148,0.36)';
  for (let i = 0; i < lines.length; i += 160) {
    ctx.lineWidth = 0.46 + i * 0.0005;
    ctx.beginPath();
    for (const l of lines.slice(i, i + 160)) l.forEach((p, j) => ctx[j ? 'lineTo' : 'moveTo'](...p));
    ctx.stroke();
  }
}
