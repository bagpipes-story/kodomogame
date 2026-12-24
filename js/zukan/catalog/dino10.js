// catalog/dino10.js — きょうりゅうの ずかん画（v0.44.0）: つのりゅう 2種・よろいりゅう 3種。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が ぜんぶの ファイルを 1つに まとめる。
// 組み方は トリケラトプス（dino4.js）・アンキロサウルス（dino5.js）と 同じ: からだは blob の ひとつづきの りんかく、あしは ikLeg、
// むこうがわの あしは 先に こい 色。よろいの 3種は「なにが いちばん 目立つか」を 1つずつ 決めて、かげだけで 分かれる ように した
// （ガストニア＝よこに ならぶ 三角の とげ、ボレアロペルタ＝かたの 大きな とげ 1つい、スケリドサウルス＝ほそい からだと 小さな よろいの 列）。
// 骨格の 図や 写真は 見る ことが できず、比率と つのの むきは 文の 資料（論文の 要旨・博物館と 百科事典の 説明）だけで 確かめた。
// 色は 化石から わからない ので、おちついた 色の 中から ほかの 種類と かさならない 色を えらんだ（ボレアロペルタの あかちゃ色だけは 研究に もとづく）

import {
  PI, ell, shape, stroke, trace, within, vgrad, lgrad, rgrad, seeded, volume, blob, chain, bbox, resample, snake,
} from '../draw.js';
import { G, groundShadow, baseFill, bulge, ikLeg, pebbles, dinoEye, mv } from './dino.js';

// ====================== 部品（この ファイルだけ） ======================

// 足の うらを たいらに する（blob の けずる 部品）と、まるい 足
const FLAT = { p: [[-140, G], [140, G], [140, 80], [-140, 80]], cut: true, k: 0.6 };
const padFoot = (J, rx, ry, dx = -0.8) => ({ e: [J[3][0] + dx, G - ry, rx, ry], k: 2.4 });

// 表（[x, 値] の ならび）から x の ところの 値（あいだは まっすぐ つなぐ）
function look(tab, x) {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    const [x1, v1] = tab[i];
    if (x > x1) continue;
    const [x0, v0] = tab[i - 1];
    return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0);
  }
  return tab[tab.length - 1][1];
}

// からだの りんかくの 上の ふち（dino5.js の topAt を うつした）。いたや とげを せなかの ふちに のせる ため
function topAt(pts, x) {
  let y = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    if ((x0 - x) * (x1 - x) > 0 || x0 === x1) continue;
    const yy = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    if (yy < y) y = yy;
  }
  return y === Infinity ? 0 : y;
}

// 足の 前の まるい つめ（dino5.js の nails を うつした）
function nails(ctx, J, n, w, fill, dx = -0.8) {
  const x0 = J[3][0] + dx - (n * w) / 2 - w * 0.9;
  for (let k = 0; k < n; k++) {
    const x = x0 + k * w * 0.95;
    shape(ctx, [[x, G], [x + w * 0.08, G - w * 0.62], [x + w * 0.5, G - w * 0.86], [x + w * 0.9, G - w * 0.62], [x + w, G]], fill, 'rgba(26,22,14,0.7)', 0.4);
  }
}

// こまかい うろこ。1つぶずつ ぬらず 1つの パスに まとめるので、数百つぶでも 重く ならない。上に 光、下に かげの 2かいだけ ぬる
function fineScales(ctx, pts, seed, n, r, light, dark) {
  const [x0, y0, x1, y1] = bbox(pts);
  within(ctx, pts, () => {
    for (const [col, d] of [[dark, 0.3], [light, -0.2]]) {
      const rnd = seeded(seed);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = x0 + rnd() * (x1 - x0) + d * r;
        const y = y0 + rnd() * (y1 - y0) + d * r;
        const rr = r * (0.55 + rnd() * 0.8);
        ctx.moveTo(x + rr, y);
        ctx.arc(x, y, rr, 0, PI * 2);
      }
      ctx.fillStyle = col;
      ctx.fill();
    }
  });
}

// つのの ぬり。つけねの 色が すきとおる（rgba(…,0)）ときは、つけねの すぐ 先で もう すきとおらなく する
// （ゆっくり ぼかすと、からだの りんかくの 線が つのの むこうに すけて 見えた）
// p = つけね、q = 先、w = つけねの 太さ、next = つけねの つぎの 点（まがった つのは ここから むきを 出す）
function hornFill(ctx, p, q, tones, w = 0, next = q, soft = 0.17) {
  if (!tones[0].endsWith(',0)')) return lgrad(ctx, ...p, ...q, tones);
  const l = Math.hypot(next[0] - p[0], next[1] - p[1]) || 1;
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  // つけねの すこし うしろを 中心に、きょりで 色を かえる（まっすぐな ぼかしだと、まがって もどる つのの ねもとに たての すじが 出た）
  const [cx, cy] = [p[0] - ((next[0] - p[0]) / l) * w, p[1] - ((next[1] - p[1]) / l) * w];
  const r1 = L + w;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r1);
  const r0 = Math.min(0.6, (w * 1.14) / r1);
  g.addColorStop(0, tones[0]);
  g.addColorStop(r0, tones[0]);
  g.addColorStop(r0 + (1 - r0) * soft, tones[1]);
  g.addColorStop(0.88, tones[2]);
  g.addColorStop(1, tones[2]);
  return g;
}

// 点が 形の 中に あるか（つのが からだの ふちから 出る ところを さがす ため）
function insideOf(pts, [x, y]) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[j];
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) hit = !hit;
  }
  return hit;
}

// とげの つけね（はだに うまって いる ところ）。line = つけねの まるい ふち。まわりに かげと もりあがった はだの 輪を おく。
// まえは つけねを すきとおらせて からだへ とかして いたが、いたや 線が すけて「からだに おいた とげ」に 見えたので、すきとおらせず まるく とじて ねもとから はえさせる。
// root = { tone: つけねの 色, rim: まわりの はだの 色, shade: かげの rgb, line: つけねの 線の 色, deep: まるみの 深さ（はばの 倍）, w: 輪の 太さ }
// inside = からだの りんかく（わたすと、かげと 輪が 白い ところへ はみ出さない）、
// round = つけねを 半分の だえんに して、よこの ふちへ かどを 出さずに つなぐ。輪も よこの ふちまで すこし まわす（切り口の ような かどが 2つ あると、からだに おいた きばに 見えた）
function rootRing(ctx, line, root) {
  if (root.inside) { within(ctx, root.inside, () => rootRing(ctx, line, { ...root, inside: null })); return; }
  const w = root.w ?? 1;
  for (const [k, a] of [[5, 0.1], [3.4, 0.16]]) stroke(ctx, line, `rgba(${root.shade},${a})`, w * k);
  stroke(ctx, line.slice(1, -1), root.rim, w * 1.9);
}
// つけねの まるい ふちの 点（p → q。u = とげの むき）
const rootArc = (p, q, [ux, uy], deep, round = false) => {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) * deep;
  if (round) return [0, 1, 2, 3, 4, 5, 6].map((i) => { const k = (1 - Math.cos((i / 6) * PI)) / 2; const h = Math.sin((i / 6) * PI) * d; return [p[0] + (q[0] - p[0]) * k - ux * h, p[1] + (q[1] - p[1]) * k - uy * h]; });
  return [0, 0.14, 0.32, 0.5, 0.68, 0.86, 1].map((k) => { const h = Math.sin(PI * k) ** 0.7 * d; return [p[0] + (q[0] - p[0]) * k - ux * h, p[1] + (q[1] - p[1]) * k - uy * h]; });
};
// 点が まがった とげ（芯 spine・太さ ws）の 上か すぐ そばか。とげの 下に かくれる いたを 先に ぬく ため（半分だけ のぞく いたは、とげを うすい シールに 見せた）
function underSpike(spine, ws, x, y, pad) {
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const f = t * (spine.length - 1);
    const k = Math.min(spine.length - 2, Math.floor(f));
    const g = t * (ws.length - 1);
    const h = Math.min(ws.length - 2, Math.floor(g));
    const r = (ws[h] + (ws[h + 1] - ws[h]) * (g - h)) / 2 + pad;
    if (Math.hypot(x - spine[k][0] - (spine[k + 1][0] - spine[k][0]) * (f - k), y - spine[k][1] - (spine[k + 1][1] - spine[k][1]) * (f - k)) < r) return true;
  }
  return false;
}

// まがった つの・とげ。spine = つけね → 先の 芯、ws = 太さ。つけねは からだの 色から はじめ、つけねの 線は 引かない（ささった ように 見せない）。
// tones = [つけね, まんなか, 先]。rings = つけねの まわりの こまかい みぞの 数、bare = つけねで ふちの 線を 出さない 点の 数、cap = つけねも まるく とじる（まえがみの とげ）、
// from = からだの りんかく。わたすと ふちの 線を からだから 出た ところで はじめる（線の ない ぬりだけが 白い ところへ はみ出すと、えのぐが こぼれた ように 見えた）、soft = つけねの ぼかしの 長さ（from の ときは 絵の 長さ、ない ときは わりあい）
function horn(ctx, spine, ws, tones, edge, { rings = 0, n = 20, ew = 0.5, light = 0.4, bare = 2, cap = false, from = null, soft = 0.17, root = null } = {}) {
  const c = resample(spine, n);
  const L = [];
  const R = [];
  for (let i = 0; i < n - 1; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / l;
    const ny = -(b[0] - a[0]) / l;
    const f = (i / (n - 1)) * (ws.length - 1);
    const k = Math.min(ws.length - 2, Math.floor(f));
    const w = (ws[k] + (ws[k + 1] - ws[k]) * (f - k)) / 2;
    L.push([c[i][0] + nx * w, c[i][1] + ny * w]);
    R.push([c[i][0] - nx * w, c[i][1] - ny * w]);
  }
  const pts = [...L, [...c[n - 1], 1], ...R.slice().reverse()];
  if (cap) {
    const l = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) || 1;
    const [ux, uy] = [(c[1][0] - c[0][0]) / l, (c[1][1] - c[0][1]) / l];
    for (const a of [0.55, 0, -0.55]) pts.push([c[0][0] - (ux * Math.cos(a * 1.6) + uy * Math.sin(a * 1.6)) * ws[0] * 0.46, c[0][1] - (uy * Math.cos(a * 1.6) - ux * Math.sin(a * 1.6)) * ws[0] * 0.46]);
  }
  let base = null;
  if (root) {
    const l = Math.hypot(c[2][0] - c[0][0], c[2][1] - c[0][1]) || 1;
    base = rootArc(R[0], L[0], [(c[2][0] - c[0][0]) / l, (c[2][1] - c[0][1]) / l], root.deep, root.round);
    pts.push(...base.slice(1, -1));
    rootRing(ctx, root.round ? [R[2], R[1], ...base, L[1], L[2]] : base, root);
  }
  const first = (side) => (from ? Math.max(1, side.findIndex((p) => !insideOf(from, p)) - 1) : 0);
  // out = 先に からだから 出る がわの 点。ふちの 線は 両がわとも ここから、色は ここで ちょうど こく なる（ずれると、線の ない かどが 帯の ように 見えた）
  const out = Math.min(first(L), first(R));
  let fill = null;
  if (from) {
    // つけねの むきに まっすぐ ぼかす（まるく ぼかすと、つけねの 左右の かどだけ 色が のこった）
    const l = Math.hypot(c[2][0] - c[0][0], c[2][1] - c[0][1]);
    const [ux, uy] = [(c[2][0] - c[0][0]) / l, (c[2][1] - c[0][1]) / l];
    const along = (p) => (p[0] - c[0][0]) * ux + (p[1] - c[0][1]) * uy;
    const far = along(c[n - 1]);
    const d = along(c[out]);
    fill = ctx.createLinearGradient(...c[0], c[0][0] + ux * far, c[0][1] + uy * far);
    for (const [q, k] of [[Math.max(0, d - soft), 0], [d, 1], [far * 0.9, 2]]) fill.addColorStop(q / far, tones[k]);
  }
  if (root) fill = lgrad(ctx, ...base[3], ...c[n - 1], [root.tone, tones[1], tones[2], tones[2]]);
  shape(ctx, pts, fill ?? hornFill(ctx, c[0], c[n - 1], tones, ws[0], c[2], soft), null);
  // 光は 上がわ: 左右の ふちの どちらが 上かを 見て、上に 光・下に かげ
  const up = L[n >> 1][1] + L[n >> 1][0] * 0.3 < R[n >> 1][1] + R[n >> 1][0] * 0.3 ? L : R;
  const lo = up === L ? R : L;
  // からだの 中に ある あいだは かげ・光・みぞも 出さない（すきとおる つけねの 上に のこって、帯を まいた ように 見えた）
  within(ctx, pts, () => {
    stroke(ctx, lo.slice(root ? 0 : Math.max(5, out + 1)), 'rgba(40,26,14,0.26)', ws[0] * 0.5);
    stroke(ctx, up.map(([x, y], i) => [x * 0.68 + c[i][0] * 0.32, y * 0.68 + c[i][1] * 0.32]).slice(Math.max(bare + 1, 3, out)), `rgba(255,252,238,${light})`, ws[0] * 0.16);
    for (let k = 1; k <= rings; k++) {
      const i = Math.round((k / rings) * n * 0.42) + out;
      const m = [(L[i][0] + R[i][0]) / 2 + (c[i + 1][0] - c[i][0]) * 0.5, (L[i][1] + R[i][1]) / 2 + (c[i + 1][1] - c[i][1]) * 0.5];
      stroke(ctx, [L[i], m, R[i]], 'rgba(60,42,24,0.28)', 0.35);
    }
  });
  if (root) {
    stroke(ctx, base, root.line, ew * 0.8);
    stroke(ctx, [...L, [...c[n - 1], 1], ...R.slice().reverse()], edge, ew);
  } else if (cap) shape(ctx, pts, null, edge, ew);
  else if (from) stroke(ctx, pts.slice(out, pts.length - out), edge, ew);
  else stroke(ctx, pts.slice(bare, -bare), edge, ew);
  return pts;
}

// よろいの いた（まるみの ある 三角の ような いた。まんなかに すじの やま）。1つずつ 形を すこし かえる（同じ まるを ならべると ボタンや ビーズに 見える）。
// 上の はんぶんを あかるく、下の はんぶんを くらく して、すじの 高さを 出す。rnd = seeded の 乱数
function scute(ctx, x, y, rx, ry, rot, tone, rnd) {
  const n = 9;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + (rnd() - 0.5) * 0.3;
    const k = 0.88 + rnd() * 0.24;
    const px = Math.cos(a) * rx * k;
    const py = Math.sin(a) * ry * k;
    pts.push([x + px * c - py * s, y + px * s + py * c]);
  }
  const P = (u, v) => [x + rx * u * c - ry * v * s, y + rx * u * s + ry * v * c];
  const peak = 0.12 + rnd() * 0.3; // やまの いちばん 高い ところは すこし うしろ
  shape(ctx, pts.map(([a, b]) => [a + rx * 0.1, b + ry * 0.24]), 'rgba(20,14,6,0.3)', null);
  shape(ctx, pts, tone.base, null);
  shape(ctx, [P(-0.86, 0.06), P(peak, 0.02), P(0.88, 0.04), P(0.6, 0.7), P(0, 0.9), P(-0.6, 0.66)], tone.low, null);
  shape(ctx, [P(-0.8, -0.04), P(-0.45, -0.62), P(peak, -0.72), P(peak + 0.1, -0.02)], tone.high, null);
  shape(ctx, pts, null, tone.edge, Math.min(0.35, ry * 0.24));
}

// つのの さやの くちばし（よろいりゅう 用）: かおの 先 3 くらいだけを つのの 茶色に して、うしろの ふちは ぼかす
// （はなさき ぜんぶを こい 色で ぬると、犬や クマの 黒い はなに 見えた）。x0 = はなさきの x、y = くちばしの まんなかの 高さ
function hornBeak(ctx, outline, x0, y, w, tone) {
  const f = (a) => `rgba(${tone},${a})`;
  within(ctx, outline, () => {
    ctx.fillStyle = lgrad(ctx, x0, y, x0 + w * 1.5, y - w * 0.5, [f(0.92), f(0.8), f(0.3), f(0)]);
    ctx.fillRect(x0 - 1, y - 8, w * 1.8 + 1, 16);
    stroke(ctx, [[x0 + w * 0.7, y - w * 0.95], [x0 + w * 0.3, y - w * 0.3], [x0 + w * 0.22, y + w * 0.3]], 'rgba(255,244,220,0.34)', 0.5);
  });
}

// 4本あしの からだを ぬる（dino5.js の paintQuad を もとに、かた・ももの まるみと こまかい うろこを 足した）。
// Q = { body, far, nearF, nearH }。o.muscle = [[x, y, r], …] まえ・うしろに かげを つけて ふくらませる ところ
function paintQuad(ctx, Q, o, inside = null) {
  for (const lg of blob(Q.far, { all: true })) {
    shape(ctx, lg, vgrad(ctx, 0, G, o.far), o.edge, 0.5);
    within(ctx, lg, () => stroke(ctx, lg.map(([x, y]) => [x + 2, y]), 'rgba(20,14,8,0.2)', 3));
  }
  for (const [J, n, w] of [[Q.farF, 3, o.nailW * 0.9], [Q.farH, 3, o.nailW]]) nails(ctx, J, n, w, o.farNail);
  if (o.behind) o.behind();
  const body = blob(Q.body);
  baseFill(ctx, body, o.skin);
  const rgb = o.shade ?? '30,22,12';
  within(ctx, body, () => {
    const [y0, y1, bel] = o.belly;
    ctx.fillStyle = vgrad(ctx, y0, y1, [`rgba(${bel},0)`, `rgba(${bel},0.5)`, `rgba(${bel},0)`]);
    ctx.fillRect(-140, y0, 280, y1 - y0);
    if (o.under) o.under(body);
    // かた・ももの うしろの かげ → 上の 光（まるく ふくらんで 見える）
    for (const [x, y, r] of o.muscle) {
      ctx.fillStyle = rgrad(ctx, x + r * 0.5, y + r * 0.35, r * 1.25, [`rgba(${rgb},0.26)`, `rgba(${rgb},0.16)`, `rgba(${rgb},0)`]);
      ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
      bulge(ctx, x - r * 0.18, y - r * 0.3, r, o.glow ?? 'rgba(255,250,232,0.24)');
    }
    const [dx, dy, dr] = o.dark;
    ctx.fillStyle = rgrad(ctx, dx, dy, dr, [`rgba(${rgb},0.28)`, `rgba(${rgb},0)`]);
    ctx.fillRect(dx - dr, dy - dr, dr * 2, dr * 2);
    for (const J of [Q.nearF, Q.nearH]) {
      for (const [x, y, r] of [J[2], J[3]]) {
        stroke(ctx, [[x - r * 0.8, y - 1.8], [x, y - 0.8], [x + r * 0.8, y - 2]], `rgba(${rgb},0.34)`, 0.5);
        stroke(ctx, [[x - r * 0.6, y + 0.6], [x + 0.2, y + 1.4], [x + r * 0.6, y + 0.4]], `rgba(${rgb},0.3)`, 0.4);
      }
    }
    if (inside) inside(body);
  });
  fineScales(ctx, body, o.seed + 1, o.fine ?? 900, 0.42, 'rgba(255,248,228,0.13)', `rgba(${rgb},0.16)`);
  pebbles(ctx, body, o.seed, { dens: o.dens ?? 40, r: o.pr ?? 0.75, dark: `rgba(${rgb},0.26)` });
  volume(ctx, body, { dark: 0.17, wide: 4, light: 0.08 });
  shape(ctx, body, null, o.edge, 0.6);
  nails(ctx, Q.nearF, 3, o.nailW * 0.95, o.nail);
  nails(ctx, Q.nearH, 3, o.nailW * 1.06, o.nail);
  return body;
}

// せなかの ふぞろいな まだら（よこに ながい だえん。上の ふちに そって おく）
function backBlotches(ctx, body, seed, n, x0, x1, spread, color, size = 1) {
  const r = seeded(seed);
  const done = [];
  for (let k = 0; k < n; k++) {
    const x = x0 + r() * (x1 - x0);
    const y = topAt(body, x) + 1 + r() * spread;
    const [rx, ry, a] = [(2 + r() * 3.6) * size, (1 + r() * 1.5) * size, (r() - 0.5) * 0.6];
    // 3つ かさなると 黒い しみに 見えた ので、かさなりは 2つまで
    if (done.filter(([u, v, p, q]) => Math.abs(u - x) < (p + rx) * 0.8 && Math.abs(v - y) < (q + ry) * 0.8).length > 1) continue;
    done.push([x, y, rx, ry]);
    shape(ctx, ell(x, y, rx, ry, 10, a), color, null);
  }
}

// ---------- ペンタケラトプス（真横・左むき・あるく すがた） ----------
// もと: トリケラトプス（同じ ケラトプス科）。資料の 数字（全長 6m を 172 として 描く。1m ≒ 28）: あたまは えりかざり まで 2.2m（L の 0.37）と
// とても 大きく、えりかざり だけで かおの 2ばい（1.48m ＝ 42）。えりかざりは 目の うしろから 立ちあがる たての ような いたで、まわりに 三角の ほね、
// 上の まんなかに 深い くぼみ（その 両がわの 2まいは 前へ まがって えりかざりに かぶさる）。ほねの 2つの 大きな あなは 生きて いる ときは ひふで おおわれて いた ので、あなでは なく あかちゃ色の もようの 面に した。
// 目の 上の つのは とても 長く、上へ のびて 前へ まがる。はなの つのは みじかい。ほおの ほねは 長く とがり、外・下へ つき出る。
// トリケラトプスと ならべて まちがえない ように、えりかざりを からだの どこよりも 高くし、こい チョコレート色の からだに うすい 色の えりかざりを のせた
const PENTA_BEAK_U = mv([[-84.6, 5.2], [-86.6, 8.4], [-88, 11.4], [-88.7, 13.6], [-88.3, 15.1, 1], [-86.6, 14.3], [-82.4, 13.9], [-80, 12], [-81, 7.2]], -3.4, 2.6);
const PENTA_BEAK_HOOK = mv([[-84.9, 5], [-86.9, 8.3], [-88.3, 11.4], [-89.1, 13.8], [-89.7, 15.8], [-89.4, 17.4, 1], [-88.2, 16], [-86.6, 14.7], [-83, 14.1], [-80, 13.8], [-79.8, 11.6], [-81, 8.6], [-82.8, 6.2]], -3.4, 2.6);
const PENTA_BEAK_L = mv([[-86.6, 14.4], [-84, 16.4], [-80.4, 17.2], [-77, 16.8], [-77.6, 14.2]], -3.4, 2.6);
const PENTA = (() => {
  const nearF = ikLeg([-32, 7, 7.8], [15.4, 12.4, 4.4], [5.8, 4.5, 4.3], -36, 3, 1);
  const farF = ikLeg([-28, 6, 7], [15.4, 12.4, 4.4], [5.2, 4.1, 3.9], -19, -13, 1);
  const nearH = ikLeg([17, -4, 10.6], [23, 18.5, 5.2], [7.2, 5.6, 5.2], 12, -4, -1);
  const farH = ikLeg([21, -5, 9.6], [23, 18.5, 5.2], [6.6, 5.2, 4.8], 35, 14, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-3, -1, 31, 17.6, -0.07] }, // どう
      { e: [18, -8, 15.6, 13.8], k: 9 }, // こし（いちばん 高い）
      { e: [-30, 4, 13.6, 14], k: 8 }, // かた・むね
      { e: [-4, 8, 23, 10.4], k: 7 }, // おなか
      ...chain([[-40, 5, 10.6], [-54, 5, 9]], 5), // くび（えりかざりの 下に かくれる）
      { e: [-66, 6.4, 12, 8.4, 0.34], k: 5 }, // ずがいこつ
      { e: [-63, 12.6, 7, 6], k: 3 }, // ほお
      { e: [-79.6, 12.4, 9.8, 6, 0.26], k: 4 }, // はなさき（長め）
      { p: PENTA_BEAK_U.map(([x, y]) => [x, y]), k: 1.6 },
      { p: PENTA_BEAK_L, k: 1 },
      { c: [28, -8, 10.6, 44, -5, 7.2], k: 8 }, // しっぽ（みじかめ）
      ...chain([[44, -5, 7.2], [57, -0.8, 4.4], [68, 3.4, 2.3], [79, 6.8, 0.5]], 0.8),
      ...chain(nearF, 4), padFoot(nearF, 6.2, 3.4),
      ...chain(nearH, 4), padFoot(nearH, 7.1, 3.4),
      { e: [nearH[1][0] + 3, nearH[1][1] - 2, 8.8, 12.6, -0.3], k: 6 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5.7, 3.3), ...chain(farH, 3), padFoot(farH, 6.6, 3.3), FLAT],
  };
})();
// えりかざりの 中の 場所 (s, t) → 絵の 場所。s = つけねから 上への 長さ、t = よこ（＋が 手前・うしろがわ、− が むこうがわ）。
// かたむきを かえても ふちの 三角や もようが いっしょに ついて くる ように、ぜんぶ この (s, t) で 決めた
const pentaF = (s, t) => [-58.6 + s * 0.53 + t * 0.848, -1 - s * 0.848 + t * 0.53];
const pentaPts = (l) => l.map((p) => (p.length > 2 ? [...pentaF(p[0], p[1]), 1] : pentaF(p[0], p[1])));
// ふち: 手前の つけね → 手前の よこ → 上の かど → まんなかの くぼみ → むこうの かど → むこうの つけね
// （まんなかの 線を むこうがわへ よせて、手前の はんぶんを ひろく 見せる。左右 同じ はばに すると チョウの はねに 見えた。
// つけねを ほそく すると、くびに さした ピザや うちわに 見えた ので、つけねから 上まで ほとんど 同じ はばの たてに して、下は ほおの うしろまで とどかせた）
const PENTA_RIM = resample(pentaPts([[-9, 14], [-1.6, 18.4], [9, 20.2], [19, 21], [29, 21.4], [38, 21.4], [44.6, 20], [49, 15.8], [51, 10.4], [50.8, 4.6], [47.4, 0.4], [43.6, -2.4], [46.4, -5.6], [48.4, -9], [46, -12.4], [39, -13], [30, -12.2], [19, -11], [8, -9.8], [0, -8.4]]), 72);
const PENTA_BASE = pentaPts([[-5, -5], [-11, 5]]);
// ふちの 三角の ほね: [ふちの 点の 番号, 高さ, はばの 半分]。上の かどが いちばん 大きく、下へ いくほど 小さい
const PENTA_TRI = [[6, 2.8, 2.5], [11, 3.6, 2.8], [16, 3.8, 3], [21.4, 4.6, 3.3], [27, 6.4, 3.9], [33.4, 5, 3.4], [47, 4.4, 2.6], [51.6, 4, 2.6], [57, 3.2, 2.4], [62, 2.6, 2.1]];
const PENTA_SKIN = ['#3e2b20', '#5a4030', '#7a5a44', '#b89a7a'];
const pentaceratops = {
  group: 'cerato', level: 2, similar: ['triceratops', 'kosmoceratops', 'styracosaurus'],
  box: [-94, -53, 80, 42],
  draw(ctx) {
    const edge = '#241810';
    groundShadow(ctx, -48, 46);
    // むこうがわの 目の 上の つの
    const far = [[-72, 0], [-77.4, -9.6], [-83.6, -16.4], [-93.4, -20.4]];
    horn(ctx, far, [5.4, 4.4, 2.8, 0.6], ['#4a382a', '#8c7a62', '#b0a088'], edge, { light: 0.2 });
    const body0 = paintQuad(ctx, PENTA, {
      edge, far: ['#38281e', '#302219', '#281c14'], skin: PENTA_SKIN,
      belly: [4, 24, '206,176,142'], muscle: [[17, 0, 15], [-29, 6, 12]], dark: [-6, 17, 22], shade: '22,12,6', glow: 'rgba(222,170,124,0.24)',
      seed: 10101, dens: 46, pr: 0.8, nail: '#3c2e22', farNail: '#2a2018', nailW: 2.8,
    }, (body) => {
      // せなかから おなかへ うすれる こい しま。もようの ない トリケラトプスと、からだだけでも 分かれる（はば・長さ・かたむきは ふぞろい）
      // 三角の すじを きれいに ならべると つららや のこぎりに 見えた ので、うねらせて ところどころ 切り、あいだに まだらを まぜる
      const sr = seeded(10103);
      for (let x = -28; x < 74; x += look([[-28, 9.4], [40, 8], [74, 4.6]], x) * (0.7 + sr() * 0.6)) {
        const w = look([[-28, 1.9], [30, 1.9], [74, 0.7]], x) * (0.7 + sr() * 0.6);
        const len = look([[-28, 17], [16, 20], [44, 9.6], [74, 2.8]], x) * (0.6 + sr() * 0.6);
        const wave = (sr() - 0.3) * 2.6;
        const y = topAt(body, x);
        const cut = 0.4 + sr() * 0.3;
        // f = 上から 下への わりあい。まんなかの 線と はば
        const seg = (f0, f1) => {
          const L = [];
          const R = [];
          for (let i = 0; i <= 4; i++) {
            const f = f0 + ((f1 - f0) * i) / 4;
            const cx = x + f * 3.4 + Math.sin(f * 4 + x) * wave;
            const hw = w * (1 - f * 0.45) * (i === 0 && f0 > 0 ? 0.35 : i === 4 ? 0.35 : 1) * (0.8 + sr() * 0.4);
            L.push([cx - hw, y - 1.6 + f * len]);
            R.unshift([cx + hw, y - 1.6 + f * len]);
          }
          return [...L, ...R];
        };
        for (const p of [seg(0, cut), seg(cut + 0.14, 1.06)]) {
          shape(ctx, p, 'rgba(16,8,3,0.26)', null);
          stroke(ctx, [...p, p[0]], 'rgba(16,8,3,0.1)', 1.6);
        }
      }
      backBlotches(ctx, body, 10107, 12, -34, 70, 8, 'rgba(18,9,4,0.2)', 0.8);
      // えりかざりが くびに おとす かげ
      for (const w of [2, 5, 8]) stroke(ctx, PENTA_RIM.slice(0, 26).map(([x, y]) => [x + 0.6, y + 1]), 'rgba(14,8,4,0.13)', w);
      bulge(ctx, -62, 11, 6, 'rgba(255,240,220,0.2)');
    });
    // えりかざり（ふちの 三角 → いた）
    const rim = PENTA_RIM;
    const at = (i) => {
      const k = Math.min(rim.length - 2, Math.floor(i));
      return [rim[k][0] + (rim[k + 1][0] - rim[k][0]) * (i - k), rim[k][1] + (rim[k + 1][1] - rim[k][1]) * (i - k)];
    };
    const fr = [...rim, ...PENTA_BASE];
    // つけねの 下地: いたの ぬりは つけねで すきとおる ので、からだから はみ出す ところに 先に からだと 同じ 色を おく（ないと つのとの あいだに 白い すきまが 見えた）
    const [, sy0, , sy1] = bbox(body0);
    // （いたの まえの ふちより 前へは 出さない）
    within(ctx, [...rim, pentaF(-2.4, -6.2), ...PENTA_BASE], () => shape(ctx, pentaPts([[-3, -9], [6, -11], [15, -12], [16, 4], [13, 18], [3, 18], [-6, 14], [0, 4]]), vgrad(ctx, sy0, sy1, PENTA_SKIN), null));
    const [bx, by] = pentaF(-4, 2);
    const [tx, ty] = pentaF(50, 2);
    shape(ctx, fr, lgrad(ctx, bx, by, tx, ty, ['rgba(106,76,56,0)', '#a88a66', '#d2ba92', '#dac6a0', '#d4be96']), null);
    within(ctx, fr, () => {
      // ひふの はった 2つの 面（うすい あかちゃ色。ほねの 大きな あなの ところ）。左右の 面と まんなかの うすい はしらを 分ける（まるい まだらを ちらすと ピザの 具に 見えた）
      const r = seeded(10105);
      for (const [pts, a, n] of [
        [[[9, 4], [13, 11], [22, 15], [32, 16.2], [40, 14.4], [43.4, 9.4], [42, 4], [36, 1.8], [26, 1.2], [15, 1.4]], 1, 15],
        [[[15, -6.8], [23, -8.8], [32, -10.2], [40, -10.6], [42, -8.4], [36, -5.8], [26, -4.8], [17, -5]], 0.9, 6],
      ]) {
        const P = pentaPts(pts);
        const cx = P.reduce((q, v) => q + v[0], 0) / P.length;
        const cy = P.reduce((q, v) => q + v[1], 0) / P.length;
        const grow = (k) => P.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
        for (const [k, al] of [[1.24, 0.08], [1.18, 0.1], [1.12, 0.13], [1.05, 0.15], [0.98, 0.17], [0.89, 0.15], [0.76, 0.13]]) shape(ctx, grow(k), `rgba(156,84,46,${al * a})`, null); // ひふの 色に ちかい あかちゃ色を なんまいも かさね、ふちを ぼかす（まっかで ふちが はっきり して いると きずぐちに 見えた）
        within(ctx, grow(1.02), () => {
          stroke(ctx, [...grow(0.98), grow(0.98)[0]], 'rgba(96,48,22,0.08)', 4);
          // つけねから ふちへ ひろがる ほそい すじ（ひふの 下の 血の みち）
          for (let k = 0; k < n; k++) {
            const u = (k + 0.3 + r() * 0.5) / n;
            const t = a === 1 ? u * 17 : -4.6 - u * 6.4;
            stroke(ctx, [pentaF(6, t * 0.6), pentaF(20 + r() * 4, t * (0.86 + r() * 0.1)), pentaF(34 + r() * 12, t + (r() - 0.5) * 2)], `rgba(98,52,26,${0.08 + r() * 0.1})`, 0.5 + r() * 0.8);
          }
        });
      }
      for (const t of [-0.1, 0.16, 0.4, 0.64, 0.86]) stroke(ctx, [pentaF(0, t * 14), pentaF(20, t * 19), pentaF(43, t * 20)], 'rgba(84,54,30,0.12)', 0.7);
      stroke(ctx, pentaPts([[6, -2.4], [24, -2], [43, -2]]), 'rgba(255,246,222,0.42)', 2.2); // まんなかの たかまり
      stroke(ctx, rim, 'rgba(92,62,36,0.34)', 2.4);
      const [gx, gy] = pentaF(34, -3);
      bulge(ctx, gx, gy, 17, 'rgba(255,250,232,0.22)');
      const [sx, sy] = pentaF(2, 10);
      ctx.fillStyle = rgrad(ctx, sx, sy, 17, ['rgba(40,24,12,0.36)', 'rgba(40,24,12,0)']);
      ctx.fillRect(sx - 17, sy - 17, 34, 34);
    });
    fineScales(ctx, fr, 10106, 420, 0.32, 'rgba(255,250,232,0.14)', 'rgba(70,42,20,0.16)');
    stroke(ctx, [...rim, pentaF(-2.4, -6.2)], edge, 0.55);
    // ふちの 三角の ほね: つけねは いたの 色から はじめて、ふちの 線は そとがわの 2辺だけ（つなぎめを 出さない）。先は すこし 上へ そる
    for (const [i, h, w] of PENTA_TRI) {
      const a = at(i - w * 0.62);
      const b = at(i + w * 0.62);
      const m = at(i);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (b[1] - a[1]) / l;
      const ny = (a[0] - b[0]) / l;
      const out = (p, d, u) => [p[0] - nx * d + ((b[0] - a[0]) / l) * u, p[1] - ny * d + ((b[1] - a[1]) / l) * u];
      const tri = [out(a, -1.8, 0.4), out(a, -0.1, 0), out(m, h * 0.5, -l * 0.2), [...out(m, h, l * 0.1), 1], out(m, h * 0.42, l * 0.27), out(b, -0.1, 0), out(b, -1.8, -0.4)];
      shape(ctx, tri, lgrad(ctx, ...out(m, -1.8, 0), ...out(m, h, 0), ['rgba(196,168,126,0)', '#cdb080', '#f6ead0']), null);
      stroke(ctx, [out(m, -0.6, 0), out(m, h * 0.7, l * 0.04)], 'rgba(255,248,226,0.3)', 0.7);
      stroke(ctx, tri.slice(1, 6), edge, 0.5);
    }
    // まんなかの くぼみの 両がわから 前へ まがって かぶさる 2まいの ほね（この 種類だけの しるし。トリケラトプスには くぼみも この ほねも ない）
    for (const [a, b, tip] of [[[49.8, 9.4], [45.6, -0.4], [38.8, 2.6]], [[44.6, -4.4], [47, -10.4], [39.4, -6.2]]]) {
      within(ctx, fr, () => shape(ctx, pentaPts([a, b, [tip[0] - 1.6, tip[1] + 0.8, 1]]), 'rgba(60,28,10,0.3)', null));
      blade(ctx, ...pentaPts([a, b, tip]), ['rgba(212,186,146,0)', '#e6d2a6', '#f8eed6'], edge, { bow: 0.08, dip: 0.04, ew: 0.45 });
    }
    // ほおの とがった ほね（目の うしろの 下から 外・下へ）。口の はしから 長く たらすと セイウチの きばに 見えた ので、つけねの とても 太い 三角に した。
    // なまえの「5ほんの つの」の 1つ なので、目の 上の つのと 同じ くらい あかるく 大きく 見せる
    horn(ctx, [[-61.6, 8.4], [-58.6, 14], [-54.2, 19.4], [-48, 24]], [10, 7.8, 4.2, 0.5], ['rgba(140,108,82,0)', '#b89c78', '#e6d8b8'], edge);
    // 手前の つの と はなの つの
    horn(ctx, [[-68.2, 2.4], [-70.4, -9], [-75.6, -20], [-87, -29.6]], [7, 5.8, 3.8, 0.7], ['#6a4e3a', '#c0ac8a', '#e4d8be'], edge, { rings: 4 });
    horn(ctx, [[-82.6, 9.6], [-84.4, 5.6], [-86.4, 2.4]], [5.8, 3.8, 0.8], ['#6a4e3a', '#b8a482', '#d8caa8'], edge);
    // くちばし・口・はなの あな・目
    shape(ctx, PENTA_BEAK_HOOK, lgrad(ctx, -92.8, 19, -83, 11, ['#241c14', '#463828', '#665240']), edge, 0.45);
    within(ctx, PENTA_BEAK_HOOK, () => stroke(ctx, [[-89, 9.4], [-90.8, 12.6], [-91.8, 15.6], [-92.3, 18]], 'rgba(255,248,232,0.3)', 0.7));
    stroke(ctx, [[-83.4, 16.6], [-78, 17], [-73, 16.4], [-68, 15.4]], 'rgba(20,12,6,0.85)', 0.55);
    shape(ctx, ell(-81.6, 11, 1.2, 0.8, 10, 0.4), 'rgba(16,10,4,0.9)', null);
    dinoEye(ctx, -71, 5.4, 1.25, { iris: '#a87832', brow: 'rgba(20,12,6,0.4)' });
  },
};

// ---------- コスモケラトプス（からだは 真横・左むき、あたまは こちらを ふりむく。2まいめは 顔の 正面） ----------
// 資料の 数字（全長 4.5m を 165 として 描く。1m ≒ 36）: あたまは えりかざり まで L の 0.35 くらい。えりかざりは みじかく よこに ひろい（はば ≒ 長さの 2ばい）。
// つのと とげは ぜんぶで 15: はな 1（ひくく 長い いた。上が 平ら）・目の 上 2（よこへ 出て、先が スイギュウの ように 下へ さがる）・ほお 2・
// えりかざりの ふち 10（なかの 8本は 前へ おれて まえがみの ように かぶさり、はしの 2本は 長く よこを むく）。8と 2の 分けかたは 文の 資料から。
// まえの 絵は とげを 1本ずつ こい 線で かこんだ ので バナナや 歯の 列に 見え、えりかざりは だいだいの はこに 見えた。そこで あたまを
// 立体の あみ（x = 前、y = 上、z = どうぶつの 左）で 作り、面の むきで あかるさを 決めて うつす。線は 形の はしだけに 出る ので、
// とげの つけねは えりかざりに とけ、えりかざりは ずがいこつと くびに つづく。1まいめと 2まいめは 同じ あみなので 数も 形も ずれない。
// 手本は バイソンと スイギュウ: おもい はだの しわ、半分 とじた おだやかな 目、つやの ない すりへった つの
const KM_EDGE = '#262a26';
const KM_SKIN = ['#3c514d', '#587069', '#86988c', '#c3c5ae'];
const KM_C = {
  skin: [92, 118, 111], roof: [70, 92, 87], pale: [172, 178, 156], rust: [146, 88, 60], rustDark: [96, 56, 42], rim: [170, 120, 84],
  horn: [186, 166, 130], tip: [222, 208, 176], root: [140, 126, 100], beak: [74, 66, 54], beakLight: [122, 116, 96],
};
const mix3 = (a, b, t) => { const k = t < 0 ? 0 : t > 1 ? 1 : t; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const ramp = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const flipZ = ([x, y, z]) => [x, y, -z];
// ならんだ 点の 列（それぞれ 数の 組）を なめらかに つないだ ときの t（0〜列の 長さ−1）の 値
function curveAt(list, t) {
  const i = Math.max(0, Math.min(list.length - 2, Math.floor(t)));
  const f = t - i;
  const [a, b, c, d] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(list.length - 1, i + 2)]];
  return b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * f + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * f * f + (3 * v - a[j] - 3 * c[j] + d[j]) * f * f * f));
}
// むき: turn = 手前へ むける 角度（0 = 真横、90 = 正面）、pitch = はなさきを 下げる 角度。返す 点は [画面の x, 画面の y, 手前への 近さ]
function kmView(turn, pitch, ox, oy, k) {
  const [c, s] = [Math.cos((turn * PI) / 180), Math.sin((turn * PI) / 180)];
  const [cp, sp] = [Math.cos((pitch * PI) / 180), Math.sin((pitch * PI) / 180)];
  return ([x, y, z]) => {
    const fx = x * cp + y * sp;
    return [ox + k * (z * s - fx * c), oy - k * (y * cp - x * sp), k * (z * c + fx * s)];
  };
}

// ずがいこつの わぎり: x ごとに [y, z] を 上の まんなか → 目の 上の ひさし → 目 → ほお → 口の はし → あご → 下の まんなか
const KM_RINGS = [
  [-10, [[4.6, 0], [4.2, 4.6], [1.6, 8], [-3, 10], [-8, 9.6], [-11.6, 6], [-12.6, 0]]],
  [-5, [[6, 0], [6, 5], [3, 8.8], [-2, 10], [-8, 10.8], [-12.8, 6.8], [-14, 0]]],
  [0, [[6.8, 0], [7.2, 5], [4, 9], [-1.6, 9], [-8, 10], [-13.4, 6.8], [-14.6, 0]]],
  [5, [[6, 0], [6.4, 4.4], [3.4, 8], [-1.6, 7.8], [-7.6, 8.2], [-13.2, 5.8], [-14.4, 0]]],
  [10, [[4.2, 0], [3.8, 3], [0.8, 5.6], [-3.2, 6.4], [-8, 6.6], [-12.6, 4.8], [-13.8, 0]]],
  [15, [[2.8, 0], [2.2, 2.4], [-0.8, 4.6], [-4, 5.4], [-8.2, 5.2], [-12, 3.9], [-13.2, 0]]],
  [20, [[1.6, 0], [1, 2.5], [-1.8, 4.9], [-5, 5.6], [-8.8, 5], [-12, 3.6], [-13, 0]]],
  [24.5, [[-0.6, 0], [-1.2, 2.1], [-3.8, 3.8], [-6.6, 4.2], [-9.4, 3.8], [-11.8, 2.8], [-12.6, 0]]],
  [27.2, [[-3, 0], [-3.6, 1.8], [-5.6, 3.1], [-8.2, 3.5], [-10.4, 3.2], [-12, 2.3], [-12.6, 0]]],
  [29.4, [[-6.8, 0], [-7.2, 1.3], [-8.6, 2.2], [-10.2, 2.5], [-11.6, 2.1], [-12.8, 1.3], [-13.2, 0]]],
  [30, [[-11, 0], [-11, 0], [-11, 0], [-11, 0], [-11, 0], [-11, 0], [-11, 0]]],
];
// ずがいこつの 面の 点: u = 後ろ → 前（0〜10）、q = 上 → 下（0〜6）、side = 左右
const KM_X = KM_RINGS.map((l) => [l[0]]);
const KM_COLS = KM_RINGS[0][1].map((_, j) => KM_RINGS.map((l) => l[1][j]));
let kmRing = [NaN]; // さいごに つかった わぎり（同じ u が つづけて 来る ので、毎回 計算しない）
function kmSkull(u, q, side = 1) {
  if (kmRing[0] !== u) kmRing = [u, curveAt(KM_X, u)[0], KM_COLS.map((c) => curveAt(c, u))];
  const x = kmRing[1];
  const [y, z] = curveAt(kmRing[2], q);
  return [x, y, Math.max(0, z) * side];
}
// ずがいこつの 面が どれだけ こちらを むくか（1 = まっすぐ こちら、マイナス = うらがわ）。むこうがわの 口や はなの あなを 出さない ため
function kmFacing(V, u, q, side) {
  const [o, a, b] = [kmSkull(u, q, side), kmSkull(u + 0.1, q, side), kmSkull(u, q + 0.1, side)].map(V);
  return unit3(cross3(sub3(a, o), sub3(b, o)))[2] * -side;
}
// えりかざりの ふち（左半分。上の まんなか → よこの かど → くびの 下）。上の ふちは くらの ように すこし へこむ
const KM_RIM = [[-23.4, 18.6, 0], [-24.4, 19.6, 6.4], [-24.8, 19.6, 13], [-23.4, 16.8, 19.6], [-20, 11, 23.8], [-16.4, 4, 24.6], [-13.4, -2.6, 21.8], [-10.8, -8, 16.4], [-8.6, -11.6, 10]];
const kmRim = (s) => { const p = curveAt(KM_RIM, Math.abs(s)); return s < 0 ? flipZ(p) : [p[0], p[1], Math.max(0, p[2])]; };
// えりかざりの 面: s = ふちの 場所（−8〜8）、v = つけね（0）→ ふち（1）。まんなかに ひくい みね、その 両がわに 浅い くぼみ（ほねの あなを ひふが おおう ところ。あなは 見せない）
function kmFrill(s, v) {
  const r = kmRim(s);
  const a = Math.abs(s);
  const b = [-3 - a * 0.5, 5.4 - a * 1.5, Math.sign(s) * Math.min(7, a * 1.6)];
  const sag = Math.sin(PI * v) * 1.7;
  const ridge = 1.5 * Math.exp(-((r[2] * v) ** 2) / 9) - 1.5 * Math.exp(-((Math.abs(r[2] * v) - 9) ** 2) / 16 - ((v - 0.62) ** 2) / 0.05);
  const up = ridge * Math.sin(PI * Math.min(1, v * 1.05)) - sag;
  return [b[0] + (r[0] - b[0]) * v + up * 0.6, b[1] + (r[1] - b[1]) * v + up * 0.8, b[2] + (r[2] - b[2]) * v];
}
// まえがみの とげ 8本: [ふちの 場所 s, 長さ, はばの 半分, よこへの ながれ]。長さも むきも ふぞろいに（化石でも 左右で そろって いない）
const KM_TONGUES = [[-3.02, 7.2, 3.1, -2.8], [-2.26, 8.6, 3.4, -2.6], [-1.42, 9.8, 3.6, -1.3], [-0.5, 7.4, 3.5, 1.3], [0.45, 8.2, 3.4, -0.7], [1.38, 9.4, 3.6, 1.5], [2.2, 8.8, 3.4, 2.4], [3, 7.2, 3.1, 2.8]];
// とげの おれかた: ふちから まるく もりあがって 前へ たおれ、えりかざりの 面に そって 下りる。[ふちから 外への ずれ（長さの 倍）, 面から うく 高さ]
const KM_FOLD = [[0.02, -0.4], [0.22, 0.4], [0.3, 1.9], [0.17, 3.1], [-0.1, 3.4], [-0.4, 2.9], [-0.68, 2.3], [-0.88, 1.7], [-1, 1.2]];
const KM_WIDE = [[1.2], [1.18], [1.16], [1.1], [0.98], [0.82], [0.62], [0.39], [0.08]]; // つけねが いちばん ひろく、先へ ほそく（同じ はばの まま 丸く 終わると ゆびや ソーセージに 見えた）
const KM_CORNER = [[-19.6, 10.4, 19.8], [-20.8, 12.6, 25.4], [-20.8, 14.4, 29.6], [-19.2, 13.2, 33.8], [-17.2, 9.8, 37]]; // はしの 1本（長く、よこへ）
const KM_BROW = [[1.8, 3, 4.4], [1.6, 8.4, 7.6], [2, 11.8, 12], [3, 12.8, 17.4], [4.4, 11.2, 22.8], [5.8, 7.4, 27], [7, 2.4, 29.4]]; // 目の 上（よこへ 出て、先が さがる）
const KM_CHEEK = [[-4.6, -7, 8.4], [-5.4, -9.8, 11.8], [-6.2, -13, 15], [-6.6, -16.6, 17.4]];

// 立体の あみを 画面へ うつす。あかるさは 左上から。返すのは 奥から 手前へ ならべた「ぬる 四角」と「はしの 線」
function kosmoMesh(turn, pitch, ox, oy, k) {
  const V = kmView(turn, pitch, ox, oy, k);
  const L = unit3([-0.5, -0.74, 0.62]);
  const items = [];
  const lit = (c, l) => {
    // かげは 青み、光は きいろみ（灰色で くらく すると プラスチックに 見えた）
    const f = l < 0 ? 0 : l;
    return [c[0] * f * (0.94 + f * 0.06), c[1] * f, c[2] * f * (1.06 - f * 0.06)].map((v) => Math.min(255, v) | 0);
  };
  // grid[i][j] = 立体の 点。loop = j が ひとまわり する（つの・ずがいこつ）、sheet = うすい いた（うらも ぬる。cull なら おもてだけ）、
  // line(i, j, どの辺) = あみの はしに 線を 出すか、fold(i) = 見えなく なる さかいに 線を 出すか。
  // 四角を 1つずつ 1色で ぬると 角ばった 積み木に 見え、数も ふえて おそかった。j の むきに つながる 6つ までを 1本の 帯に して、色の うつりかわりで ぬる
  const mesh = (grid, color, { loop = false, sheet = false, cull = false, line = () => true, fold = () => true, lw = 0.46, bias = 0, lift = 1.8, ink = KM_EDGE, amb = 0.62, dif = 0.56 } = {}) => {
    const [n, m] = [grid.length - 1, grid[0].length - (loop ? 0 : 1)];
    const S = grid.map((row) => row.map(V));
    const J = (j) => (loop ? (j + m) % m : j);
    const nor = [];
    for (let i = 0; i < n; i++) {
      nor.push([]);
      for (let j = 0; j < m; j++) nor[i].push(unit3(cross3(sub3(S[i + 1][J(j + 1)], S[i][j]), sub3(S[i][J(j + 1)], S[i + 1][j]))));
    }
    const sign = cull && nor[n >> 1][m >> 1][2] < 0 ? -1 : 1;
    const face = nor.map((row) => row.map((v) => v[2] * sign > 0));
    const N = nor.map((row) => row.map((v) => (sheet && v[2] < 0 ? v.map((h) => -h) : v)));
    const seen = (i, j) => (sheet && !cull) || face[i][j];
    // 帯の まんなかの 高さで、j の さかいの 色（となりの 面と むきを ならす）
    const tone = (i, j) => {
      let v = [0, 0, 0];
      for (const [di, dj, g] of [[0, 0, 2], [0, -1, 2], [1, 0, 1], [1, -1, 1], [-1, 0, 1], [-1, -1, 1]]) {
        const o = N[i + di]?.[loop ? J(j + dj) : j + dj];
        if (o && (sheet || o[2] > -0.3)) v = v.map((h, q) => h + o[q] * g);
      }
      v = unit3(v);
      const l = amb + dif * Math.max(-0.45, v[0] * L[0] + v[1] * L[1] + v[2] * L[2]) - 0.16 * (1 - Math.max(0, v[2])) ** 2;
      const [c, mul = 1, melt = 1] = color((i + 0.5) / n, j / m);
      return melt < 1 ? [...lit(c, l * mul), melt.toFixed(2)] : lit(c, l * mul); // melt = すきとおり具合（つのの つけねを 顔の はだへ とかす）
    };
    const band = (i, a, b, C) => {
      const P = (h, j) => S[h][J(j)];
      const mid = (j) => [(P(i, j)[0] + P(i + 1, j)[0]) / 2, (P(i, j)[1] + P(i + 1, j)[1]) / 2];
      const [p, q] = [mid(a), mid(b)];
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const d = Math.hypot(dx, dy) || 1e-6;
      const stops = [];
      let last = -1e-3;
      for (let j = a; j <= b; j++) {
        const o = mid(j);
        const t = ((o[0] - p[0]) * dx + (o[1] - p[1]) * dy) / d / d;
        if (t < last && b - a > 1) { const h = (a + b) >> 1; band(i, a, h, C.slice(0, h - a + 1)); band(i, h, b, C.slice(h - a)); return; }
        last = t;
        stops.push([Math.max(0, Math.min(1, t)), `${C[j - a].length > 3 ? 'rgba' : 'rgb'}(${C[j - a]})`]);
      }
      const flat = [0, 1, 2].every((h) => { const v = C.map((c) => c[h]); return Math.max(...v) - Math.min(...v) < 10; }); // ほとんど 同じ 色なら 1色で ぬる
      let z = 0;
      const [up, lo] = [[], []];
      for (let j = a; j <= b; j++) {
        const [u, v] = [P(i, j), P(i + 1, j)];
        z += (u[2] + v[2]) / 2 / (b - a + 1);
        const h = Math.hypot(u[0] - v[0], u[1] - v[1]) || 1;
        const e = j === a ? -0.16 : j === b ? 0.16 : 0; // すこし ひろげて、となりとの すきまに 白い 筋を 出さない
        const [gx, gy] = [((u[0] - v[0]) / h) * 0.2, ((u[1] - v[1]) / h) * 0.2];
        up.push([u[0] + gx + (dx / d) * e, u[1] + gy + (dy / d) * e]);
        lo.unshift([v[0] - gx + (dx / d) * e, v[1] - gy + (dy / d) * e]);
      }
      items.push({ z: z + bias, q: [...up, ...lo], ends: [p[0], p[1], q[0], q[1]], stops: flat ? [stops[stops.length >> 1]] : stops, solid: flat || d < 0.25 });
    };
    const lines = new Map();
    const link = (z, p, r, w) => {
      const c = lines.get(p);
      if (c && c.q.length < 6) { c.q.push(r); c.z = Math.max(c.z, z); lines.delete(p); lines.set(r, c); return; }
      const o = { z, q: [p, r], stops: ink, w };
      items.push(o);
      lines.set(r, o);
    };
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        if (!seen(i, j)) continue;
        let e = j;
        while (e < m && e - j < 6 && seen(i, e)) e++;
        band(i, j, e, Array.from({ length: e - j + 1 }, (_, h) => tone(i, j + h)));
        j = e - 1;
      }
      for (let j = 0; j < m; j++) {
        if (!seen(i, j)) continue;
        const [a, b, c, d] = [S[i][j], S[i + 1][j], S[i + 1][J(j + 1)], S[i][J(j + 1)]];
        const z = (a[2] + b[2] + c[2] + d[2]) / 4 + bias;
        const w = typeof lw === 'number' ? lw : lw(i / n);
        for (const [f, p, r, k0] of [[face[i][J(j - 1)], a, b, 0], [face[i][J(j + 1)], d, c, 1], [face[i - 1]?.[j], a, d, 2], [face[i + 1]?.[j], b, c, 3]]) {
          if (f === undefined ? line(i / n, k0) : f !== face[i][j] && (!sheet || face[i][j]) && fold(i / n)) link(z + (sheet && f !== undefined ? 3 : loop || cull ? lift : 0.7), p, r, w);
        }
      }
    }
  };
  const grid = (n, m, f) => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => f(i / n, j / m)));
  const noise = (x, y) => Math.sin(x * 1.31 + Math.sin(y * 0.93) * 1.7) * Math.sin(y * 1.17 + Math.sin(x * 0.71) * 1.9);

  // えりかざり: つけねは はだの 色、ふちへ むかって さびた 茶色に。まえがみの 下は かげ
  mesh(grid(48, 12, (a, v) => kmFrill(-8 + a * 16, v)), (a, v) => {
    const s = -8 + a * 16;
    const p = kmFrill(s, v);
    const low = ramp(Math.abs(s), 5.2, 7.8);
    const wob = noise(p[2] * 0.4, v * 3);
    const t = ramp(v + wob * 0.07, 0.16, 0.62) * (1 - low * 0.95);
    let c = mix3(mix3(KM_C.skin, KM_C.roof, 0.4), KM_C.rust, t);
    c = mix3(c, KM_C.rustDark, t * Math.max(0, noise(p[2] * 0.4 + 4, v * 4)) * 0.6);
    c = mix3(c, KM_C.rim, ramp(v, 0.8, 1) * (1 - low) * 0.55);
    let sh = 1;
    for (const [ts, len] of KM_TONGUES) {
      const near = Math.max(0, 1 - Math.abs(s - ts) / 0.62);
      sh = Math.min(sh, 1 - 0.5 * ramp(v, 1.02 - (len / 24) * (0.8 + near * 0.5), 1.02 - (len / 24) * 0.55));
    }
    sh = Math.max(sh, ramp(Math.abs(s), 2.5, 3.7));
    return [c, sh * (1 - 0.3 * (1 - ramp(v, 0.1, 0.4)) * (1 - low))];
  }, { line: (i, w) => w === 1 && i > 0.01 && i < 0.99 && (i < 0.212 || i > 0.755), sheet: true, lw: (i) => 0.5 * ramp(Math.min(i, 1 - i), -0.03, 0.06), bias: -3 });

  // まえがみの とげ
  KM_TONGUES.forEach(([s0, len, hw, lean], n) => {
    const mid = kmRim(s0);
    const T = unit3(sub3(kmRim(s0 + 0.06), kmRim(s0 - 0.06))); // ふちに そう むき
    const O = unit3(sub3(mid, kmFrill(s0, 0.72))); // そとむき
    let N = unit3(cross3(O, T)); // 面から うく むき
    if (N[0] < 0) N = N.map((v) => -v);
    const step = Math.hypot(...sub3(kmRim(s0 + 0.06), kmRim(s0 - 0.06))) / 0.12; // ふちの 場所 1つぶんの 長さ
    const at = (t, a) => {
      const w = curveAt(KM_WIDE, t * 8)[0] * hw;
      const [o, h] = curveAt(KM_FOLD, t * 8);
      const crown = ((1 - a * a) * 1.5 - 0.7) * (1 - t ** 5); // まんなかが すこし 高い 平たい いた
      const side = a * w + lean * t * t;
      const out = o * len;
      const root = kmRim(s0 + side / step); // つけねは ふちの まがりに そわせる（まっすぐ 出すと、かどで はねの ように はみ出した）
      return [0, 1, 2].map((j) => root[j] + O[j] * out + N[j] * (h + crown));
    };
    const wear = 0.5 + 0.5 * Math.sin(n * 2.3 + 1);
    mesh(grid(16, 6, (t, b) => at(t, b * 2 - 1)), (t, b) => {
      const a = b * 2 - 1;
      let c = mix3(mix3(KM_C.rust, KM_C.rim, ramp(t, 0.05, 0.45)), KM_C.horn, 0.62 * ramp(t + noise(a * 2 + n * 1.7, t * 3 + n) * 0.16, 0.36, 1));
      c = mix3(c, KM_C.tip, ramp(t, 0.8, 1) * (0.15 + wear * 0.35));
      const groove = 1 - 0.1 * Math.max(0, Math.sin(a * 9 + n * 2 + t * 2)) ;
      const gap = 1 - 0.34 * ramp(Math.abs(a), 0.72, 1) * (1 - ramp(t, 0.5, 0.8)); // となりとの みぞ
      return [c, groove * gap];
    }, { sheet: true, cull: turn > 65, fold: (t) => t < 0.5, line: (t, w) => w < 2 && t > (n === (w ? 7 : 0) ? 0.34 : 0.52), lw: (t) => (t > 0.4 ? 0.3 : 0.42), ink: '#3a2a20', bias: 1 });
  });

  // つの: 芯に そった つつ。flat = [はば, あつさ] の 列、dir = はばの むき
  const tube = (spine, flat, dir, color, opt = {}) => {
    const [n, m] = [opt.n ?? 20, 16];
    const P = (t) => curveAt(spine, t * (spine.length - 1));
    const g = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const T = unit3(sub3(P(Math.min(1, t + 0.02)), P(Math.max(0, t - 0.02))));
      const B = unit3(cross3(T, dir));
      const A = unit3(cross3(B, T));
      const [wa, wb] = curveAt(flat, t * (flat.length - 1));
      const c = P(t);
      g.push(Array.from({ length: m }, (_, j) => {
        const an = (j / m) * PI * 2;
        const [ca, sb] = [Math.cos(an) * wa / 2, Math.sin(an) * wb / 2];
        return [0, 1, 2].map((h) => c[h] + A[h] * ca + B[h] * sb);
      }));
    }
    return [g, color, { loop: true, line: () => false, amb: 0.72, dif: 0.46, ...opt }];
  };
  // 左右を うつすと 面の 表うらが 入れかわる ので、輪を さかさに まわす
  const put = (sg, [g, color, opt], rev = false) => {
    const h = g.map((row) => { const r = sg < 0 ? row.map(flipZ) : row; return (sg < 0) !== rev ? r.slice().reverse() : r; });
    mesh(h, color, opt);
  };
  const hornTone = (rootLen, rings, seed, melt, bright = 0) => (t, b) => {
    const wob = noise(b * 6 + seed, t * 9) * 0.05;
    let c = mix3(KM_C.skin, KM_C.root, ramp(t, 0.09, rootLen + wob));
    c = mix3(c, KM_C.horn, ramp(t + wob, rootLen * 0.8, 0.46 - bright));
    c = mix3(c, KM_C.tip, ramp(t, 0.55, 0.95) * 0.75);
    const ring = rings && t > rootLen * 0.7 && t < 0.6 ? 0.16 * Math.max(0, Math.sin(t * rings * 6.28 + noise(b * 3, seed) * 1.2)) * (1 - t * 1.4) : 0;
    return [c, 1 - ring - 0.09 * Math.max(0, Math.sin(b * 25 + seed + t * 3)), ramp(t, ...melt)];
  };
  const side = [];
  for (const sg of [1, -1]) {
    side.push([sg, tube(KM_CORNER, [[8.8, 3.8], [7.6, 3.4], [5.7, 2.8], [3.6, 2], [0.4, 0.3]], [-0.5, 0.8, 0], (t, b) => {
      const c = mix3(mix3(KM_C.rust, KM_C.rim, ramp(t, 0, 0.3)), KM_C.horn, 0.8 * ramp(t + noise(b * 6 + sg, t * 6) * 0.06, 0.3, 0.85));
      return [mix3(c, KM_C.tip, ramp(t, 0.75, 1) * 0.4), 1 - 0.1 * Math.max(0, Math.sin(b * 25 + t * 4)), turn > 65 ? ramp(t, 0.02, 0.2) : 1]; // ななめからは つけねの うしろが 白い 紙なので すかさない
    }, { bias: 0, fold: (t) => t > 0.1, lw: (t) => 0.46 * ramp(t, -0.06, 0.2) })]);
    side.push([sg, tube(KM_BROW, [[9, 8.2], [7.4, 6.8], [6.2, 5.7], [5.2, 4.8], [3.9, 3.7], [2.2, 2], [0.4, 0.4]], [1, 0, 0], hornTone(0.26, 15, sg + 2, [0.02, 0.16]), { n: 26, bias: 2, fold: (t) => t > 0.08, lw: (t) => 0.46 * ramp(t, 0.06, 0.3) })]);
    side.push([sg, tube(KM_CHEEK, [[8.6, 6.6], [6.4, 4.8], [3.8, 3], [0.5, 0.4]], [1, 0, 0], hornTone(0.46, 0, sg + 5, [0.06, 0.4], 0.06), { n: 18, bias: 3, fold: (t) => t > 0.24, lw: (t) => 0.44 * ramp(t, 0.22, 0.56) })]);
  }
  for (const [sg, t] of side) put(sg, t);

  // ずがいこつ
  const skullTone = (u9, q, [x, y, z]) => {
    let c = mix3(KM_C.roof, KM_C.skin, ramp(q, 0.4, 2));
    c = mix3(c, KM_C.pale, ramp(q + noise(x * 0.3, q) * 0.2, 3, 5) * 0.85);
    c = mix3(c, KM_C.rust, 0.5 * ramp(-u9, -2.6, -0.6) * (1 - ramp(q, 3.6, 5)) * (0.7 + noise(x * 0.36 + z * 0.3, y * 0.4) * 0.5)); // えりかざりの 色が 目の うしろまで にじむ
    c = mix3(c, KM_C.rustDark, 0.26 * Math.max(0, noise(x * 0.34 + 2 + z * 0.2, y * 0.36 + 1 + z * 0.3)));
    // くちばし: うしろの ふちは 口の 上で ななめに さがる
    const bk = ramp(x + y * 0.24 + noise(y * 0.7, 1) * 0.5, 22, 24);
    c = mix3(c, mix3(KM_C.beakLight, KM_C.beak, ramp(x - y * 0.2, 25, 32)), bk);
    return c;
  };
  const MOUTH = [[1.6, 4.2], [3, 4.12], [4.4, 3.95], [5.6, 3.75], [6.8, 3.6], [7.8, 3.7], [8.5, 4], [9.2, 4.4]]; // 口の 線（u, q）
  const mouthAt = (u) => look(MOUTH, u);
  const half = (b) => (b < 0.5 ? [b * 12, -1] : [12 - b * 12, 1]);
  const skull = grid(44, 40, (a, b) => { const [q, sg] = half(b); return kmSkull(a * 10, q, sg); }).map((r) => r.slice(0, -1));
  mesh(skull, (a, b) => {
    const [u, [q]] = [a * 10, half(b)];
    const p = kmSkull(u, q, 1);
    const eye = 1 - 0.34 * Math.exp(-((p[0] - 5) ** 2) / 9 - ((p[1] - 0.8) ** 2) / 6); // 目の くぼみ
    const lip = u > 1.6 ? 1 - 0.3 * Math.exp(-((q - mouthAt(u) - 0.22) ** 2) / 0.05) : 1;
    return [skullTone(u, q, p), eye * lip];
  }, { loop: true, line: () => false, fold: (i) => i > 0.2, lw: (i) => 0.55 * ramp(i, 0.2, 0.36), bias: 1.4, lift: 5, amb: 0.72, dif: 0.48 });
  // はなの つの: はなすじに 長く ついた ひくい いた。上は つぶれて 平ら
  const NOSE = [[0, 5.4, 20.4, 5], [1.7, 7.8, 20.6, 3.7], [3.4, 10, 20.7, 2.9], [5.2, 11.8, 20.6, 2.5], [7, 12.6, 20.2, 2.3], [8, 13.3, 19.6, 1.7], [8.5, 14.6, 18.4, 0.7], [8.6, 16.2, 17, 0.1]];
  const roofY = (x) => look([[5, 5.8], [10, 4], [15, 2.6], [20, 1.2], [24, -1.2]], x);
  const nose = [];
  for (let i = 0; i <= 20; i++) {
    const [h, x0, x1, w] = curveAt(NOSE, (i / 20) * 7);
    nose.push(Array.from({ length: 16 }, (_, j) => {
      const an = (j / 16) * PI * 2;
      const x = (x0 + x1) / 2 + (Math.cos(an) * (x1 - x0)) / 2;
      return [x, roofY(x) * (1 - i / 30) + roofY(17) * (i / 30) + h - 1.6, Math.sign(Math.sin(an)) * Math.abs(Math.sin(an)) ** 0.75 * w / 2];
    }));
  }
  put(1, [nose, (t, b) => [mix3(mix3(mix3(KM_C.skin, KM_C.root, ramp(t, 0.16, 0.42)), KM_C.horn, ramp(t, 0.34, 0.66)), KM_C.tip, ramp(t, 0.7, 1) * 0.6), 1 - 0.13 * Math.max(0, Math.sin(b * 31 + t * 2)), ramp(t, 0.06, 0.34)], { loop: true, line: () => false, bias: 6.4, fold: (t) => t > 0.16, lw: (t) => 0.44 * ramp(t, 0.08, 0.3), amb: 0.84, dif: 0.3 }]);

  // 口の 線
  for (const sg of [1, -1]) {
    let prev = null;
    for (let u = 2.5; u <= 9.2; u += 0.25) {
      const p = V(kmSkull(u, mouthAt(u), sg));
      if (prev && kmFacing(V, u, mouthAt(u), sg) > 0.12) items.push({ z: p[2] + 2.4, q: [prev, p], stops: '#1c1c18', w: 0.55 * k * ramp(u, 2.3, 4) + 0.1 });
      prev = p;
    }
  }
  // はだの つぶ（平たい うろこ）: 面の 上に おき、奥ゆきも 面と いっしょに ならべる ので、つのや とげの 下に かくれる
  const r = seeded(10203);
  const bump = (f, a, b, size, bias) => {
    const [o, pa, pb] = [f(a, b), f(a + 0.06, b), f(a, b + 0.06)];
    const [ea, eb] = [unit3(sub3(pa, o)), unit3(sub3(pb, o))];
    const N = cross3(sub3(V(pa), V(o)), sub3(V(pb), V(o)));
    if (Math.abs(unit3(N)[2]) < 0.35 || (bias > 0.8 && V([0, 0, Math.sign(o[2])])[2] - V([0, 0, 0])[2] < 0.1 * k)) return;
    const a0 = r() * 6;
    const hex = (g, dx, dy) => Array.from({ length: 6 }, (_, j) => { const [c, s] = [Math.cos(a0 + j * 1.047) * size * g, Math.sin(a0 + j * 1.047) * size * g]; const p = V([0, 1, 2].map((h) => o[h] + ea[h] * c + eb[h] * s)); return [p[0] + dx, p[1] + dy]; });
    const z = V(o)[2] + bias;
    items.push({ z, q: hex(1, 0.12 * k, 0.16 * k), stops: 'rgba(24,24,20,0.18)' }, { z: z + 0.01, q: hex(0.8, -0.04, -0.06), stops: 'rgba(236,226,200,0.12)' });
  };
  for (let i = 0; i < 56; i++) bump(kmFrill, (r() - 0.5) * 12, 0.25 + r() * 0.7, 0.24 + r() ** 3 * 0.4, 0.2);
  for (const sg of [1, -1]) for (let i = 0; i < 56; i++) bump((u, q) => kmSkull(u, q, sg), 1 + r() * 5.4, 0.5 + r() * 4.6, 0.22 + r() ** 3 * 0.42, 1.9);
  items.sort((a, b) => a.z - b.z);
  return { V, items };
}
const KM_CACHE = new Map(); // 立体の 計算は 重い ので、むきごとに 1回だけ（blob と 同じ やりかた）
function kosmoHead(ctx, turn, pitch, ox, oy, k) {
  const key = [turn, pitch, ox, oy, k].join();
  if (!KM_CACHE.has(key)) KM_CACHE.set(key, kosmoMesh(turn, pitch, ox, oy, k));
  const { V, items } = KM_CACHE.get(key);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const { q, stops, ends, solid, w } of items) {
    let paint = stops;
    if (ends) {
      if (solid) paint = stops[0][1];
      else {
        paint = ctx.createLinearGradient(...ends);
        for (const [t, c] of stops) paint.addColorStop(t, c);
      }
    }
    ctx.beginPath();
    ctx.moveTo(q[0][0], q[0][1]);
    for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
    if (w) {
      ctx.strokeStyle = paint;
      ctx.lineWidth = w;
      ctx.stroke();
    } else {
      ctx.fillStyle = paint;
      ctx.fill();
    }
  }
  // 面の 上の 点（目・はなの あな・しわを 顔の まるみに そって おく）: 面の 上の u, v を 画面の むきに ゆがめる
  const patch = (o, eu, ev) => ([a, b, c]) => {
    const p = V([0, 1, 2].map((h) => o[h] + eu[h] * a + ev[h] * b));
    return c ? [p[0], p[1], 1] : [p[0], p[1]];
  };
  for (const sg of turn > 65 ? [-1, 1] : [1]) {
    // はなの あな（大きく 前に ある）
    if (kmFacing(V, 6.05, 2.5, sg) > 0.3) {
      const n = patch(kmSkull(6.05, 2.5, sg), [0.92, -0.2, -0.2 * sg], [0.1, 0.94, -0.3 * sg]);
      shape(ctx, [[-2, -0.6], [-1.2, 0.9], [0.6, 1.3], [2, 0.6], [1.8, -0.5], [0.2, -0.9]].map(n), 'rgba(24,26,22,0.82)', null);
      stroke(ctx, [[-2.2, -0.2], [-1.2, 1.3], [0.6, 1.8], [2.2, 1]].map(n), 'rgba(200,208,186,0.18)', 0.5 * k);
    }
    // 目: おもい 上まぶたが 半分 かぶさる。まぶたの しわを 上下に 重ねる（まるい 目を おくと おもちゃに 見えた）
    const e = patch([4.8, 0.7, 8.3 * sg], [0.88, 0.1, -0.46 * sg], [0, 0.97, -0.2 * sg]);
    const L = (pts, col, w) => stroke(ctx, pts.map(e), col, w * k);
    shape(ctx, [[-2.7, -0.3], [-1.4, 1], [0.4, 1.2], [2.6, -0.3], [1, -1.3], [-1.2, -1.2]].map(e), '#1d1a14', null);
    const ball = [[-1.7, -0.2], [-0.9, 0.8], [0.6, 0.9], [1.7, -0.1], [0.8, -1], [-0.8, -1]].map(e);
    shape(ctx, ball, '#7a5226', null);
    within(ctx, ball, () => {
      shape(ctx, ell(0, -0.05, 0.72, 0.95, 12).map(e), '#0d0a06', null);
      shape(ctx, [[-2, 1.4], [2, 1.4], [2, 0.35], [0, 0.6], [-2, 0.3]].map(e), 'rgba(10,8,4,0.6)', null);
    });
    shape(ctx, ell(-0.35 * (turn > 65 ? sg : -1), 0.12, 0.24, 0.24, 8).map(e), 'rgba(255,252,240,0.85)', null);
    shape(ctx, [[-3.1, -0.1], [-1.6, 2], [0.4, 2.3], [2.9, 0.1], [1.6, 0.42], [0.2, 0.52], [-1.5, 0.4]].map(e), '#40534d', null);
    L([[-3, -0.2], [-1.5, 0.4], [0.2, 0.52], [1.6, 0.42], [2.9, -0.1]], '#171a16', 0.42);
    L([[-2.7, 1], [-1.4, 2.3], [0.5, 2.6], [2.6, 1.1]], 'rgba(24,30,26,0.6)', 0.34);
    L([[-2.4, 0.7], [-1.3, 1.5], [0.4, 1.7], [2.2, 0.8]], 'rgba(214,222,200,0.22)', 0.4);
    L([[-2.6, -1], [-1.1, -2], [0.9, -2], [2.5, -1]], 'rgba(24,30,26,0.5)', 0.34);
    L([[-2.2, -2.2], [-0.7, -3], [1.3, -2.9]], 'rgba(24,30,26,0.32)', 0.32);
    L([[-3.4, 0.2], [-4.8, 0.5], [-6, 0.1]], 'rgba(24,30,26,0.4)', 0.34);
    L([[-3.4, -0.8], [-4.6, -1], [-5.6, -1.9]], 'rgba(24,30,26,0.34)', 0.32);
  }
  return V;
}
const KOSMO = (() => {
  // 手前の まえあしは 前へ、うしろあしは 後ろへ（むこうの 2本は その あいだ）。4本を そろえて 立たせると テーブルに 見えた
  const nearF = ikLeg([-29, 4, 9.8], [14.4, 14, 5], [6.5, 4.5, 4.1], -36, -4, 1);
  const farF = ikLeg([-25, 5, 8], [14.4, 14, 5], [5.8, 4.1, 3.8], -15.4, 12, 1);
  const nearH = ikLeg([19, -6, 12], [21, 19, 6.6], [7.6, 4.8, 4.6], 25.6, -13, -1);
  const farH = ikLeg([15, -4, 10], [21, 19, 6.4], [6.8, 4.5, 4.3], 5, -20, -1);
  // ゆびは 1本ずつ ひろげる（まえあしは 小さく まるく、うしろあしは 大きく 前へ 長い）
  const hand = (J, s) => { const [x, y, r] = J[3]; return [{ e: [x - 0.4, G - 2.9, 5 * s, 3], k: 2 }, { c: [x - 1, y, r * 0.8, x - 5 * s, G - 1.7, 1.7], k: 1.2 }, { c: [x + 1, y, r * 0.7, x + 3.6 * s, G - 1.6, 1.6], k: 1.2 }]; };
  const foot = (J, s) => { const [x, y, r] = J[3]; return [{ e: [x - 0.6, G - 3, 6.2 * s, 3.1], k: 2.2 }, { c: [x - 1, y, r * 0.8, x - 6.6 * s, G - 1.9, 1.9], k: 1.4 }]; };
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-4, 0.6, 30, 16, -0.08] }, // どう（ろっこつの たる）
      { e: [17, -7.4, 16, 13.6], k: 13 }, // こし（いちばん 高い）
      { e: [-28, 1.4, 13.4, 14.6, 0.2], k: 8 }, // かた・むね
      { e: [-4, 8, 19, 10.4], k: 7 }, // おなか
      { c: [-29, -3, 12.4, -46, 0, 12.4], k: 6 }, // くび: 重い あたまを ささえる ふとい 肉が えりかざりの 下を とおって かたへ つづく
      ...chain([[-46, 2, 11], [-54, 4, 9]], 6),
      ...chain([[-52, 10.6, 5.2], [-44, 11.8, 6.6], [-35.4, 13.4, 9.6]], 9), // のどの たるみ（あごの 下から むねへ ななめに さがる。水平な 線に すると、あたまが いたの 上に のって 見えた）
      { c: [-39, 17, 6.4, -37.6, 27, 4.9], k: 6 }, // のどから まえあしへ まるく つなぐ（かどに すると、線が そこで おれて 段に 見えた）
      { c: [25, -7, 12.4, 42, -2.2, 8.6], k: 9 }, // しっぽ（ねもとは 肉で ふとく、先は まるく たれる）
      ...chain([[42, -2.2, 8.6], [54, 2.4, 5.8], [64, 6.8, 3.4], [72.6, 10.4, 1.7], [79.6, 13.4, 0.4]], 1.2),
      ...chain(nearF, 8), ...hand(nearF, 1),
      ...chain(nearH, 4), ...foot(nearH, 1),
      { e: [nearH[1][0] + 5.6, nearH[1][1] - 6, 9.4, 14.6, -0.3], k: 6 }, // もも
      { c: [nearH[1][0] + 4, nearH[1][1] + 6, 5.4, nearH[2][0], nearH[2][1] - 4, 4.2], k: 3 }, // ふくらはぎ
      FLAT,
    ],
    far: [...chain(farF, 3), ...hand(farF, 0.94), ...chain(farH, 3), ...foot(farH, 0.94), FLAT],
  };
})();
// ふちの ぼけた 光・かげ（よこに 長い だえん）。l = [x, y, よこ, たて, こさ]
function kosmoSoft(ctx, l, rgb) {
  for (const [x, y, rx, ry, a] of l) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.7})`, `rgba(${rgb},${a * 0.24})`, `rgba(${rgb},0)`]);
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
}
// うろこの モザイク: 小さな 角ばった うろこを せなかの まがりに そった 列に しきつめる。せなかは 大きく、おなか・あし・しっぽの 先へ 小さく なる。
// まるい つぶを ばらばらに おくと 水てきや 小石を はりつけた ように 見えた。線は 1本の パスに まとめて 1回で ひく。場所の 計算は からだごとに 1回だけ
const KOSMO_MOSAIC = new Map();
function kosmoMosaic(ctx, body, seed, [x0, x1, y1], a = 1) {
  if (!KOSMO_MOSAIC.has(seed)) {
    const r = seeded(seed);
    const top = [];
    for (let x = x0 - 4; x <= x1 + 4; x += 3) top.push([x, topAt(body, x)]);
    const out = { small: [[], [], []], big: [] }; // small = こい・ふつう・うすい の 3だん
    const at = (x, d) => d + look(top, x) * Math.exp(-d / 22);
    for (let d = 1, n = 0; d < y1; d += 1.2, n++) {
      for (let x = x0, k = 0; x < x1; k++) {
        const s = Math.max(0.42, (1 - (look(top, x) / 22) * Math.exp(-d / 22)) * 0.53);
        const [px, py] = [x + (r() - 0.5) * 0.6, at(x, d) + (r() - 0.5) * 0.5];
        x += k || n % 2 ? s * 2.4 : s * 1.2; // 1列おきに 半分 ずらす
        if (r() < 0.3 + 0.44 * Math.sin(x * 0.31 + d * 0.2) * Math.sin(d * 0.44 - x * 0.1) || !insideOf(body, [px, py])) continue;
        // おなかと あしでは まばらに うすく（同じ 大きさの U字を からだ じゅうに 同じ こさで おすと、スタンプに 見えた）
        const low = ramp(py, 3, 17);
        if (r() < low * 0.62) continue;
        const j = () => 1 + (r() - 0.5) * 0.24;
        const z = s * (0.76 + r() ** 2 * 0.9);
        const a0 = (r() - 0.5) * 0.9;
        // うろこの 下がわの ふちだけ: 大きさも 長さも かたむきも 1まいずつ かえる
        const reach = 0.72 + r() * 0.5;
        const arc = Array.from({ length: 4 }, (_, h) => { const g = a0 + PI * (0.5 + (h / 3 - 0.5) * reach); return [px + Math.cos(g) * z * 1.05 * j(), py + (Math.sin(g) * 0.92 - 0.24) * z * j()]; });
        out.small[Math.min(2, Math.floor(r() * 2 + low * 1.7))].push(arc);
      }
    }
    // 大きな うろこは ゆるい 3本の 列に。せなかの 近くほど 大きい
    for (const [d, step, s0] of [[4.4, 6.6, 1.3], [8.6, 5.8, 1.1], [13.4, 7.6, 0.95], [18, 9, 0.8]]) {
      for (let x = x0 + 6 + r() * 5; x < x1 - 8; x += step * (0.7 + r() * 0.7)) {
        const [px, py] = [x, at(x, d + (r() - 0.5) * 3.6)];
        if (py > 5) continue; // うすい おなかに おくと くろい しみに 見えた
        const s = s0 * (0.75 + r() * 0.45) * look([[x0, 1], [x1 - 30, 1], [x1, 0.45]], x);
        const a0 = r() * 6;
        out.big.push(Array.from({ length: 7 }, (_, j) => [px + Math.cos(a0 + j * 0.898) * s * (1 + r() * 0.24), py + Math.sin(a0 + j * 0.898) * s * 0.8]));
      }
    }
    KOSMO_MOSAIC.set(seed, out);
  }
  const { small, big } = KOSMO_MOSAIC.get(seed);
  const lines = (list, dx, dy, color, w, close) => {
    ctx.beginPath();
    for (const l of list) {
      ctx.moveTo(l[0][0] + dx, l[0][1] + dy);
      for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0] + dx, l[i][1] + dy);
      if (close) ctx.closePath();
    }
    if (w) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); } else { ctx.fillStyle = color; ctx.fill(); }
  };
  small.forEach((l, i) => lines(l, 0, 0, `rgba(16,28,25,${[0.25, 0.17, 0.1][i] * a})`, [0.28, 0.24, 0.2][i]));
  lines(big, 0.14, 0.24, `rgba(16,26,23,${0.22 * a})`, 0, true);
  lines(big, 0, 0, `rgba(134,152,140,${0.4 * a})`, 0, true);
}
// せなかの まだら: でこぼこの 形を 2まい かさねて ふちを ぼかす。せなかから わきへ たれる みだれた おびに ならべ、おなかへ うすく きえる
// （同じ だえんを ちらすと、スタンプを おした ように 見えた）。bands = [x, うしろへの ながれ, 長さ, 太さ]
function kosmoBands(ctx, body, seed, bands) {
  const r = seeded(seed);
  const layers = [[], [], []]; // こさ 3だんに 分けて まとめて ぬる（1つずつ ぬると おそく、かさなった ところが 黒い しみに なった）
  for (const [x0, slant, len, w] of bands) {
    const y0 = topAt(body, x0);
    for (let d = 0; d < len; d += w * 1.15) {
      const f = d / len;
      if (r() < 0.16) continue; // ところどころ とぎれる
      const [x, y] = [x0 + slant * f + (r() - 0.5) * w, y0 + 1 + d];
      const [p, q] = [r() * 6.3, r() * 6.3];
      const z = w * (1.1 - f * 0.55) * (0.7 + r() * 0.5);
      const ring = Array.from({ length: 11 }, (_, i) => { const t = (i / 11) * PI * 2; const g = 0.84 + 0.24 * Math.sin(t * 2 + p) + 0.14 * Math.sin(t * 3 + q); return [Math.cos(t) * g * z, Math.sin(t) * g * z * 0.8]; });
      layers[Math.min(2, Math.floor(f * 3))].push([x, y, ring]);
    }
  }
  layers.forEach((list, i) => {
    for (const k of [1.25, 0.75]) {
      ctx.beginPath();
      for (const [x, y, ring] of list) trace(ctx, ring.map(([u, v]) => [x + u * k, y + v * k]));
      ctx.fillStyle = `rgba(18,32,30,${0.17 - i * 0.045})`;
      ctx.fill();
    }
  });
}
// りんかくの 線: 光の 当たる 左上は 細く 色つき、かげの 下がわは 太く こい（どこも 同じ 太さだと シールに 見えた）
function kosmoInk(ctx, pts, light = '#46564e') {
  shape(ctx, pts, null, light, 0.4);
  const n = pts.length;
  let turn = 0; // りんかくが どちら まわりか（まわりかたで 外むきが ぎゃくに なる）
  for (let i = 0, j = n - 1; i < n; j = i++) turn += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  const dark = pts.map((_, i) => {
    const [p, q] = [pts[(i + n - 1) % n], pts[(i + 1) % n]];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    return Math.sign(turn) * (dy * -0.5 + -dx * -0.86) / (Math.hypot(dx, dy) || 1) < 0.25;
  });
  const start = Math.max(0, dark.indexOf(false)); // 明るい ところから 数える（こい ところの とちゅうで 線を 切らない）
  for (let i = 1; i <= n; i++) {
    if (!dark[(start + i) % n]) continue;
    let e = i;
    while (e < n && dark[(start + e + 1) % n]) e++;
    // 両はしは だんだん 細く うすく（いちどに 太さを かえると、むねと まえあしの かどに 線の 段が できた）
    for (const [cut, w, color] of [[-1, 0.42, 'rgba(38,46,42,0.6)'], [0, 0.46, KM_EDGE], [1, 0.53, KM_EDGE], [2, 0.6, KM_EDGE], [3, 0.66, KM_EDGE]]) {
      const seg = [];
      for (let j = i + cut; j <= e - cut; j++) seg.push(pts[(start + j + n) % n]);
      if (seg.length > 1) stroke(ctx, seg, color, w);
    }
    i = e;
  }
}
// しわ: くらい みぞの すぐ 下に うすい 光を そえ、両はしを 細く きえさせる（同じ 太さの 線だけだと ひっかききずに 見えた）
const crease = (ctx, pts, a = 0.34, w = 0.6) => {
  stroke(ctx, pts.map(([x, y]) => [x - 1.1, y + 0.3]), `rgba(20,30,26,${a * 0.24})`, w * 4);
  stroke(ctx, pts.map(([x, y]) => [x + 0.7, y + 0.4]), `rgba(222,226,204,${a * 0.3})`, w * 1.4);
  stroke(ctx, pts, `rgba(20,30,26,${a * 0.5})`, w * 0.9);
  if (pts.length > 3) stroke(ctx, pts.slice(1, -1), `rgba(20,30,26,${a * 0.7})`, w * 0.6);
};
// ひづめ: [まんなかの x, はば]。前の ゆびほど こちらを むき、うしろは 細く 見える
function kosmoHoofs(ctx, list, y, fill) {
  for (const [x, w, up = 0.86] of list) {
    shape(ctx, [[x - w * 0.52, y], [x - w * 0.42, y - w * 0.6], [x - w * 0.04, y - w * up], [x + w * 0.38, y - w * 0.6], [x + w * 0.5, y]], fill, 'rgba(26,22,14,0.62)', 0.32);
    stroke(ctx, [[x - w * 0.24, y - w * 0.56], [x - w * 0.02, y - w * 0.66]], 'rgba(236,228,204,0.26)', 0.3);
  }
}
// 足の すぐ 下の こい かげ（うすい だえん 1つだけだと 紙の 上に ういて 見えた）
const kosmoContact = (ctx, list) => kosmoSoft(ctx, list.map(([x, y, r]) => [x, y, r, r * 0.17, 0.5]), '52,44,34');
const KOSMO_HEAD = [49, 17, -61.6, 0.6, 1.1]; // あたまの むき（手前へ・下へ）・場所・大きさ
const kosmoceratops = {
  group: 'cerato', level: 3, similar: ['triceratops', 'pentaceratops', 'styracosaurus'],
  box: [-94, -32, 80, 42],
  draw(ctx) {
    const { nearF, nearH, farF, farH, body: parts, far } = KOSMO;
    const [xf, xh, gf, gh] = [nearF, nearH, farF, farH].map((J) => J[3][0]);
    groundShadow(ctx, -48, 40);
    kosmoContact(ctx, [[xf, G + 0.3, 9], [xh, G + 0.3, 10], [gf, G, 7.6], [gh, G, 8.6]]);
    // むこうの あし: 手前と 同じ 色を くらく あおく。前の ふちに 光、下に じめんの 照りかえし（まっ黒だと 切りぬいた 紙に 見えた）
    for (const lg of blob(far, { all: true })) {
      shape(ctx, lg, vgrad(ctx, 8, G, ['#2a3a36', '#384b46', '#475a53']), null);
      within(ctx, lg, () => {
        stroke(ctx, lg.map(([x, y]) => [x + 2.4, y + 0.4]), 'rgba(16,24,24,0.24)', 3.4);
        for (const J of [farF, farH]) {
          kosmoSoft(ctx, [[J[1][0] - 2, J[1][1] + 2, 5, 7, 0.2], [J[3][0] - 1.6, J[3][1] - 3, 3, 5, 0.16]], '176,192,176');
          for (const [dy, a] of [[-4.6, 0.3], [-1.4, 0.24]]) stroke(ctx, [[J[3][0] - 2.6, J[3][1] + dy - 0.6], [J[3][0], J[3][1] + dy], [J[3][0] + 2.8, J[3][1] + dy - 1]], `rgba(14,22,20,${a})`, 0.4);
        }
      });
      shape(ctx, lg, null, KM_EDGE, 0.45);
    }
    kosmoHoofs(ctx, [[gf - 4.2, 2.5], [gf - 1.6, 2.5], [gf + 0.8, 2]], G, '#37392f');
    kosmoHoofs(ctx, [[gh - 6, 2.8], [gh - 3, 2.9], [gh, 2.6], [gh + 2.4, 1.8]], G, '#37392f');

    const body = blob(parts);
    baseFill(ctx, body, KM_SKIN);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, 4, 25, ['rgba(208,204,178,0)', 'rgba(208,204,178,0.46)', 'rgba(208,204,178,0)']);
      ctx.fillRect(-60, 4, 150, 21);
      kosmoBands(ctx, body, 10206, [[-24, 3, 14, 2.6], [-15.4, 1.6, 20, 3.4], [-7.4, 3, 11, 2.4], [1, 2, 21, 3.3], [9.6, 4, 15, 2.6], [18, 3.4, 20, 3.2], [27.4, 5, 13, 2.8], [36, 4, 13, 2.5], [44, 3.4, 9, 2.2], [52, 3, 8, 1.8], [59.4, 2, 5, 1.4]]);
      // かたの ほね・ろっこつ・もも を ひろい かたまりで。光は 左上から
      const [E, K, A] = [nearF[1], nearH[1], nearH[2]];
      kosmoSoft(ctx, [
        [-17.6, 3, 5, 15, 0.34], [E[0] + 5, E[1] + 1, 5, 7, 0.34], // かたと ひじの うしろ
        [K[0] - 8.6, K[1] - 3, 5, 12, 0.36], // ももの まえ
        [-4, 17, 20, 5, 0.3], [32, 6, 10, 7, 0.34], [56, 9.4, 16, 5, 0.26], // どうの 下・しりと しっぽの 下
        [K[0] + 12, K[1] + 3, 5, 10, 0.34], [A[0] + 4, A[1] - 6, 3, 8, 0.3], [nearF[2][0] + 3.6, nearF[2][1] - 3, 3, 9, 0.28], // あしの うしろがわ
      ], '16,28,26');
      kosmoSoft(ctx, [
        [-27, -5, 8, 11, 0.24], [E[0] - 3, E[1] - 3, 5, 7, 0.24], // かた・二のうで
        [-6, -7, 15, 8, 0.2], [18, -12, 13, 7, 0.24], [K[0] + 3, K[1] - 9, 8, 11, 0.24], [44, -5, 14, 4, 0.18], // わき・こし・もも・しっぽ
        [K[0] - 1, K[1] + 1, 4.6, 5, 0.26], [nearF[2][0] - 1.6, nearF[2][1] - 5, 2.6, 7, 0.24], [A[0] - 1.6, A[1] - 5, 2.8, 8, 0.24],
      ], '226,232,208');
      kosmoSoft(ctx, [[-4, 19.4, 17, 2.4, 0.3]], '222,206,172'); // じめんの 照りかえし
      kosmoMosaic(ctx, body, 10207, [-46, 76, 40]);
      // ひだは 関節の まわりだけ。長さも むきも そろえない
      for (const [p, a] of [
        [[[-20, 2], [-18.6, 7], [-19, 12], [-21.6, 16.6]], 0.42], [[[-17, 6], [-16, 10], [-16.8, 14]], 0.22], // わき
        [[[K[0] + 1, K[1] - 14], [K[0] - 4.6, K[1] - 8], [K[0] - 6.4, K[1] - 2], [K[0] - 6, K[1] + 3]], 0.42], [[[K[0] - 8, K[1] - 5], [K[0] - 9.4, K[1] - 1], [K[0] - 9, K[1] + 3]], 0.2], // ももの まえ
        [[[33.4, 5.4], [35.8, 2], [36.4, -2.4]], 0.24], // しっぽの つけね
        [[[-34, -13], [-31, -7], [-31.4, -1], [-33.6, 4]], 0.26], // くびの つけね
        [[[-46, 15.4], [-41.6, 16.8], [-37, 16.6]], 0.16], // のど
        [[[E[0] - 4, E[1] + 4.4], [E[0] - 0.4, E[1] + 5.6], [E[0] + 3, E[1] + 4.4]], 0.24], // ひじの うち
        [[[xf - 3.4, G - 9.6], [xf - 0.6, G - 8.6], [xf + 2.4, G - 9.4]], 0.34], [[[xf - 2.4, G - 12.2], [xf, G - 11.6], [xf + 1.6, G - 12]], 0.2],
        [[[xh - 3, G - 10.6], [xh, G - 9.2], [xh + 3.4, G - 9.8]], 0.34], [[[xh - 1.6, G - 13.6], [xh + 1, G - 12.4], [xh + 4, G - 13]], 0.24], [[[xh - 4, G - 7.4], [xh - 1.6, G - 6.6]], 0.2],
      ]) crease(ctx, p, a);
      // ゆびの あいだ
      for (const [x, d] of [[xf - 2.9, 3.8], [xf - 0.1, 4.2], [xh - 4.4, 4], [xh - 1.4, 4.6], [xh + 1.5, 4]]) stroke(ctx, [[x + 0.7, G - d - 1.6], [x + 0.1, G - d + 0.6], [x, G - 1.4]], 'rgba(18,28,24,0.34)', 0.42);
      kosmoSoft(ctx, [[-41, 1, 26, 26, 0.56]], '12,20,18'); // あたまと えりかざりが くびと かたに おとす かげ
    });
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.08 });
    kosmoInk(ctx, body);
    kosmoHoofs(ctx, [[xf - 4.6, 2.7], [xf - 1.6, 2.8], [xf + 1.1, 2.3]], G, '#56513f');
    kosmoHoofs(ctx, [[xh - 6.2, 3], [xh - 2.9, 3.2], [xh + 0.2, 2.8], [xh + 2.8, 2]], G, '#56513f');
    kosmoHead(ctx, ...KOSMO_HEAD);
  },
};

// ====================== よろいりゅう 3種の 部品 ======================

// ひらたい 三角の とげ（ガストニアの よこの とげ）。a・b = つけねの 前と うしろ、tip = 先。前の ふちは ふくらみ、うしろの ふちは へこんで、うしろへ そる。
// つけねは からだの 色へ とけこませ、ふちの 線は 先の 2辺だけ。まんなかの 山で 明るい 面と 暗い 面に 分ける（平たい いたの あつみ）
function blade(ctx, a, b, tip, tones, edge, { bow = 0.1, dip = 0.08, ew = 0.45, root = null } = {}) {
  const mid = (p, q, t, off) => {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    return [p[0] + dx * t + dy * off, p[1] + dy * t - dx * off];
  };
  // a → 先 の 外がわが どちらかは b の ある がわで 決まる
  const side = (tip[0] - a[0]) * (b[1] - a[1]) - (tip[1] - a[1]) * (b[0] - a[0]) > 0 ? 1 : -1;
  const f1 = mid(a, tip, 0.35, bow * side);
  const f2 = mid(a, tip, 0.7, bow * 0.8 * side);
  const r1 = mid(b, tip, 0.55, dip * side);
  const base = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const sink = [base[0] - (tip[0] - base[0]) * 0.14, base[1] - (tip[1] - base[1]) * 0.14];
  const pts = [sink, a, f1, f2, [...tip, 1], r1, b];
  let line = null;
  if (root) {
    const l = Math.hypot(tip[0] - base[0], tip[1] - base[1]) || 1;
    line = rootArc(b, a, [(tip[0] - base[0]) / l, (tip[1] - base[1]) / l], root.deep);
    pts.splice(0, pts.length, [...a, 1], f1, f2, [...tip, 1], r1, [...b, 1], ...line.slice(1, -1));
    rootRing(ctx, line, root);
    shape(ctx, pts, lgrad(ctx, ...line[3], ...tip, [root.tone, tones[1], tones[2], tones[2]]), null);
  } else shape(ctx, pts, hornFill(ctx, sink, tip, tones, 0.1), null);
  const ridge = [mid(sink, tip, 0.3, bow * 0.3 * side), mid(sink, tip, 0.65, bow * 0.3 * side), tip];
  within(ctx, pts, () => {
    // 上を むく 面に 光、下を むく 面に かげ
    const upFront = (tip[0] - a[0]) * side > 0;
    const front = [a, f1, f2, tip, ridge[1], ridge[0]];
    const back = [b, r1, tip, ridge[1], ridge[0]];
    shape(ctx, upFront ? back : front, 'rgba(90,60,24,0.24)', null);
    shape(ctx, upFront ? front : back, 'rgba(255,253,240,0.24)', null);
    stroke(ctx, ridge, 'rgba(255,253,240,0.5)', 0.5);
  });
  if (root) stroke(ctx, line, root.line, ew * 0.8);
  stroke(ctx, [a, f1, f2, [...tip, 1], r1, b], edge, ew);
}

// 上から 見た よろいりゅうの からだ（2まいめの 絵）。芯の 線と はばの 表 [[t, はば], …] から りんかくを 作る。
// at(t, v) = からだの 上の 場所（t = はなさき 0 → しっぽの 先 1、v = 画面の 上がわ -1 → 下がわ 1）
function topBody(spine, wide, n = 72) {
  const ws = Array.from({ length: 48 }, (_, i) => look(wide, i / 47));
  const S = snake(spine, ws, n);
  const at = (t, v) => {
    const f = Math.max(0, Math.min(n - 1.001, t * (n - 1)));
    const i = Math.floor(f);
    const g = f - i;
    const u = [S.up[i][0] + (S.up[i + 1][0] - S.up[i][0]) * g, S.up[i][1] + (S.up[i + 1][1] - S.up[i][1]) * g];
    const d = [S.down[i][0] + (S.down[i + 1][0] - S.down[i][0]) * g, S.down[i][1] + (S.down[i + 1][1] - S.down[i][1]) * g];
    const k = (v + 1) / 2;
    return [u[0] + (d[0] - u[0]) * k, u[1] + (d[1] - u[1]) * k];
  };
  return { outline: S.outline, at };
}
// 上から 見た 足（からだの 下から すこし だけ のぞく。前むきの まるい 足の うらと、前の ふちの つめ 4つ）。p = あしの つけね、q = 足の まんなか。
// 足を 大きく よこへ 出すと カメの ひれに 見えた ので、からだの ふちから 半分 くらい だけ 出す
function topFoot(ctx, p, q, r, fill, edge, nail) {
  for (let k = 0; k < 4; k++) {
    const v = (k - 1.5) / 1.5;
    shape(ctx, ell(q[0] - r * (1.3 - v * v * 0.34), q[1] + v * r * 0.6, r * 0.34, r * 0.24, 10), nail, edge, 0.35);
  }
  const foot = blob([{ c: [...p, r * 0.9, q[0] + r * 0.4, q[1], r * 0.8] }, { e: [q[0], q[1], r * 1.2, r * 0.92], k: 2 }]);
  shape(ctx, foot, lgrad(ctx, p[0], p[1], q[0], q[1], fill), edge, 0.55);
  for (const v of [-0.34, 0.02, 0.36]) stroke(ctx, [[q[0] - r * 0.98, q[1] + v * r], [q[0] - r * 0.6, q[1] + v * r * 0.9]], 'rgba(30,18,6,0.35)', 0.4);
}

// ---------- ガストニア（真横・左むき・あるく すがた。2まいめは 真上から） ----------
// 資料の 数字（組み立てた 骨格 4.59m を 172 として 描く。1m ≒ 37）: こしの 高さ 1.12m（L の 0.24）で とても ひくく、はばが ひろい。
// よこに 平たい 三角の とげが かたから しっぽの 先まで 1れつ ならび、うしろへ そる（数は むねに 5つい くらい・かたが いちばん 大きい。文の 資料の めやす）。
// こしの 上には 小さな いぼを 輪に ならべた もようの たての ような よろい。くびに 2本の 半分の わ。しっぽの 先に こぶは ない。
// せなかに 立つ 高い とげは 昔の 復元図に あったが、今は うたがわれて いる ので 描かない。
// よこの とげは 手前へ つき出して いて 真横だと 点に なる ので、ほんの すこし 上から 見た むきに して、手前の とげは 下・うしろへ、むこうの とげは
// 上・うしろへ 出した（しっぽの 両がわが のこぎりの ように なり、かげだけで アンキロサウルスと 分かれる）
const GASTO = (() => {
  const nearF = ikLeg([-26, 19, 6.6], [9.6, 7, 2.9], [4.8, 4.2, 4], -33.5, 4, 1);
  const farF = ikLeg([-22, 18, 6], [9.6, 7, 2.9], [4.4, 3.8, 3.7], -20.5, -6, 1);
  const nearH = ikLeg([20, 16, 7.8], [11.4, 9, 3.2], [5.8, 4.8, 4.6], 17, -3, -1);
  const farH = ikLeg([24, 15, 7.2], [11.4, 9, 3.2], [5.2, 4.4, 4.2], 33, 8, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-4, 13.4, 31, 12.6, -0.03] }, // どう（ひくく ひろい）
      { e: [18, 11.6, 16, 12], k: 9 }, // こし
      { e: [-26, 15, 11, 10.6], k: 7 }, // かた
      ...chain([[-34, 14.6, 8.4], [-44, 17, 6.4]], 4), // くび（みじかい）
      { e: [-49.6, 16.8, 6.8, 6.9, 0.1], k: 2.4 }, // あたま（みじかく 高さが あり、上が まるく もりあがる。ひくく ほそながいと トカゲに 見えた）
      { e: [-55, 20.4, 4.5, 4.5, 0.24], k: 2 },
      { p: [[-55.6, 16.6], [-58.6, 18.6], [-60.2, 21.8], [-60.4, 25.4, 1], [-58.2, 24.6], [-55, 24.8]], k: 0.9 }, // 下へ まがる くちばしの 先
      { c: [28, 11, 9.6, 46, 10, 6.4], k: 8 },
      ...chain([[46, 10, 6.4], [62, 10.4, 4.4], [78, 10, 2.8], [94, 8, 1.4], [110, 5, 0.4]], 1),
      ...chain(nearF, 3.4), padFoot(nearF, 5.4, 3.1),
      ...chain(nearH, 3.8), padFoot(nearH, 6.2, 3.3),
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5, 3), ...chain(farH, 3), padFoot(farH, 5.8, 3.2), FLAT],
  };
})();
const GASTO_TONE = {
  edge: '#33260e', skin: ['#907026', '#bf9942', '#d9bb68', '#f2e5ba'], far: ['#7e6222', '#6a521c', '#564216'],
  near: ['rgba(214,184,100,0)', '#dcc88e', '#fbf6e4'], back: ['#a8904e', '#c8b67e', '#e0d4a8'],
  scute: { base: '#dcc68c', low: 'rgba(120,88,34,0.34)', high: 'rgba(255,250,226,0.5)', edge: 'rgba(84,60,20,0.55)' },
};
// 手前の よこの とげ [つけねの まんなか x, y, はば, 先の x の ずれ, y の ずれ]（かたの 大きな 2本は べつに 描く）。
// 前の 3本は まえあしと うしろあしの あいだの 白い ところへ 先を 出す（ぜんぶ あしに かさなると、かげで きえた）
// [..., 前の ふちの ふくらみ, うしろの へこみ]。長さ・むき・はばを 1まいずつ かえる（同じ 形を ならべると、スタンプや はっぱに 見えた）
const GASTO_SIDE = [[-20.6, 19.6, 13.4, 16.4, 14.2, 0.09, 0.09], [-8, 19.4, 11.8, 12.2, 15, 0.13, 0.05], [3.4, 18.4, 12.4, 13, 11.2, 0.08, 0.1], [15.8, 16, 12.2, 16.6, 12, 0.12, 0.07]];
const GASTO_ROOT = { tone: '#c4a358', rim: '#cba653', shade: '60,40,10', line: 'rgba(66,46,14,0.75)', deep: 0.2 };
// しっぽの とげ [x, からだの 半分の 高さ, はば, ずれ x, ずれ y]。手前と むこうで 半分 ずらし、長さ・むき・間を ふぞろいに する（そろえると 魚の ほねに 見えた）
const GASTO_TAIL = [[30.6, 9.6, 10.8, 12.4, 9.8], [42.6, 7.8, 9, 12.6, 7], [52, 6.4, 9.2, 9.4, 7.8], [63.6, 4.9, 7.2, 10, 5.4], [71.4, 3.9, 6.8, 7, 5.9], [80.6, 2.8, 5.6, 7.4, 3.8], [87, 2.1, 4.8, 5, 3.9], [94.4, 1.3, 3.8, 5, 2.3]];
// むこうの はじめの 3つは こしの 高さを こえない（こえると、こしの よろいの 印の 線が 先を よこぎる）
const GASTO_TAIL_FAR = [[27.4, 9.8, 10.2, 12.4, 5.2], [38.4, 8.6, 9.2, 10.4, 5.3], [48.6, 7, 8.8, 11.8, 5.7], [57, 5.8, 8, 8.4, 6.8], [68.4, 4.4, 7, 8.6, 4.6], [76.4, 3.3, 5.8, 6, 4.8], [84.4, 2.4, 5, 6, 3.2], [91.4, 1.6, 4, 4.2, 2.8]];
// しっぽの 芯の 高さ（x → y）
const GASTO_AXIS = [[28, 11], [46, 10], [62, 10.4], [78, 10], [94, 8], [110, 5]];
// いぼの 輪（まんなかに 1つ、まわりに 小さな いぼ）。こしの よろいの もよう
function rosette(ctx, x, y, r, squash, tone, rnd) {
  const n = 7 + Math.floor(rnd() * 2);
  const a0 = rnd() * PI;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * PI * 2;
    const rr = r * (0.26 + rnd() * 0.12);
    const [sx, sy, ry] = [x + Math.cos(a) * r, y + Math.sin(a) * r * squash, rr * (0.55 + squash * 0.45)];
    // まわりの 小さな いぼは かずが 多い ので、まるみだけの かるい 描き方に する
    shape(ctx, ell(sx + rr * 0.12, sy + ry * 0.24, rr, ry, 7), 'rgba(70,46,12,0.5)', null);
    shape(ctx, ell(sx, sy, rr * 0.94, ry * 0.9, 7), tone.base, null);
    shape(ctx, ell(sx - rr * 0.2, sy - ry * 0.3, rr * 0.5, ry * 0.42, 6), tone.high, null);
  }
  scute(ctx, x, y, r * 0.62, r * 0.62 * (0.4 + squash * 0.6), 0, tone, rnd);
}
const gastonia = {
  group: 'nodo', level: 3, similar: ['borealopelta', 'ankylosaurus', 'kentrosaurus'],
  box: [-61, -15, 112, 42],
  draw(ctx) {
    const T = GASTO_TONE;
    const outline = blob(GASTO.body);
    groundShadow(ctx, -42, 44);
    paintQuad(ctx, GASTO, {
      edge: T.edge, far: T.far, skin: T.skin, belly: [18, 32, '246,234,196'], muscle: [[20, 18, 10], [-26, 20, 8]], dark: [-4, 27, 20], shade: '58,38,10',
      seed: 10301, dens: 44, pr: 0.65, nail: '#5a4a28', farNail: '#40351c', nailW: 2.5, fine: 650,
      behind: () => {
        // むこうがわの とげ: かたの 1本と、しっぽの 上の ふちから 出る 列（つけねは からだに かくれる）
        blade(ctx, [-34.6, 9], [-22.6, 7], [-12.4, -11.8], T.back, T.edge, { bow: 0.09, dip: 0.07 });
        for (const [x, half, w, dx, dy] of GASTO_TAIL_FAR) {
          const y = look(GASTO_AXIS, x) - half * 0.55;
          blade(ctx, [x - w / 2, y], [x + w / 2, y], [x + dx, y - dy], T.back, T.edge);
        }
      },
    }, (body) => {
      const r = seeded(10303);
      backBlotches(ctx, body, 10304, 14, -30, 96, 7, 'rgba(96,66,20,0.24)');
      // こしの よろい（たてのような 1まい）: うすい 色の 面と いぼの 輪。上の ふちほど つぶれて 見える
      const shield = [[2, -4], [38, -4], [38.6, 6], [34.6, 11.6], [27, 14.8], [18, 15.8], [9, 14.6], [3.4, 11], [1.4, 4]];
      shape(ctx, shield, 'rgba(246,230,176,0.42)', null);
      within(ctx, shield, () => {
        for (let row = 0; row < 4; row++) {
          for (let i = 0; i < 7; i++) {
            const x = 3 + i * 5.7 + (row % 2) * 2.8 + (r() - 0.5) * 1.1;
            const y = topAt(body, x) + [1.1, 4.2, 8.3, 12.8][row] + (r() - 0.5) * 0.5;
            rosette(ctx, x, y, 2.4, [0.42, 0.68, 0.86, 0.92][row], T.scute, r);
          }
        }
      });
      // ふちに かげと 線を つけて、1まいの たてが こしに のって いる ように 見せる（ばらばらの いぼだけだと アンキロサウルスの せなかに 見えた）
      for (const [w, a] of [[3.4, 0.12], [1.8, 0.2]]) stroke(ctx, shield.slice(2).map(([x, y]) => [x + 0.4, y + 1]), `rgba(70,44,10,${a})`, w);
      stroke(ctx, shield.slice(2), 'rgba(74,48,12,0.72)', 0.7);
      // せなかの ひくい だえんの いた（ふぞろい）
      for (let x = -28; x < 1; x += 5.6 + r() * 1.6) {
        for (let k = 0; k < 3; k++) scute(ctx, x + (k % 2) * 2.4 + r(), topAt(body, x) + 1.7 + k * 3.7 + r() * 0.7, (1.9 - k * 0.24) * (0.85 + r() * 0.3), 1 - k * 0.06, 0, T.scute, r);
      }
      // しっぽの 上の いた
      for (let x = 43; x < 100; x += 5.4) scute(ctx, x, look(GASTO_AXIS, x) - look([[43, 3.4], [100, 0.5]], x), look([[43, 1.7], [100, 0.7]], x), look([[43, 1], [100, 0.45]], x), 0, T.scute, r);
    });
    // くびの 半分の わ（2本）: 大きめの いたを 上から 下へ
    const r = seeded(10305);
    for (const [cx, dx] of [[-41.6, 1.2], [-35.6, 1.4]]) {
      const top = topAt(outline, cx);
      for (let k = 0; k < 3; k++) scute(ctx, cx + k * dx, top + 1.7 + k * 4, 2.3 - k * 0.1, 1.7 - k * 0.12, 0.25, T.scute, r);
    }
    // 手前の よこの とげ（うしろから 前へ かさねる）。下に うすい かげ
    const put = (x, y, w, dx, dy, bow = 0.1, dip = 0.08) => {
      within(ctx, outline, () => shape(ctx, [[x - w * 0.4, y + 2], [x + dx * 0.6, y + dy * 0.5 + 2.4], [x + dx + 0.4, y + dy + 2.6], [x + w * 0.6, y + 2.4]], 'rgba(60,40,10,0.24)', null));
      blade(ctx, [x - w / 2, y + 0.6], [x + w / 2, y - 0.4], [x + dx, y + dy], T.near, T.edge, { bow, dip, root: { ...GASTO_ROOT, w: w * 0.06, inside: outline } });
    };
    for (const [x, half, w, dx, dy] of GASTO_TAIL.slice().reverse()) put(x, look(GASTO_AXIS, x) + half * 0.45, w, dx, dy * 0.92);
    for (const q of GASTO_SIDE.slice().reverse()) put(...q);
    // かたの 大きな とげ（2本。外・うしろ・すこし 上へ）。高く 立てると ケントロサウルスに 見え、昔より みじかく うしろへ ねかせる 復元が ふえて いる（文の 資料）ので、ひくめに ねかせた。
    // 大きく まげて ねかせると つばさに 見えた ので、まっすぐな とげに して、むこうの 1本との あいだに すきまを あけた
    // まるくて 長い つのに すると ゾウの きばや ウシの つのに 見えた ので、よこの とげと 同じ 平たい 三角の、いちばん 大きい ものに した
    for (const [a, b, tip] of [[[-23.6, 13.6], [-12.4, 17], [6.8, 3.4]], [[-37, 11.4], [-25, 16.4], [-4.4, -7.4]]]) {
      within(ctx, outline, () => shape(ctx, [[b[0] - 3, b[1] - 1, 1], [tip[0] - 2, tip[1] + 2, 1], [tip[0] + 1, tip[1] + 4, 1], [b[0] + 3.4, b[1], 1]], 'rgba(60,40,10,0.22)', null));
      blade(ctx, a, b, tip, T.near, T.edge, { bow: 0.08, dip: 0.07, ew: 0.5, root: { ...GASTO_ROOT, inside: outline } });
    }
    // くちばし・口・はな・目・ほおの かど
    hornBeak(ctx, outline, -60.2, 21.8, 2.9, '84,62,28');
    stroke(ctx, [[-58.8, 23.6], [-55.4, 23.8], [-50.4, 22]], 'rgba(40,28,8,0.8)', 0.45);
    shape(ctx, ell(-57, 19, 0.8, 0.55, 10, 0.4), 'rgba(30,20,6,0.85)', null);
    dinoEye(ctx, -52, 16.4, 0.95, { iris: '#8a5a24', brow: 'rgba(50,34,10,0.5)' });
    const hr = seeded(10306);
    for (const [x, y, s] of [[-55, 15, 1], [-52, 12.4, 1.2], [-48.8, 17.2, 1.1]]) scute(ctx, x, y, s * 1.2, s * 0.8, 0.1, T.scute, hr);
    // あたまの うしろの かど（上と 下）
    horn(ctx, [[-47.6, 13.4], [-44.4, 11.8], [-41, 8.4]], [4.4, 3.1, 0.4], T.near, T.edge, { n: 10, ew: 0.35, root: { ...GASTO_ROOT, w: 0.36, inside: outline } });
    horn(ctx, [[-48.4, 20.4], [-45, 23.6], [-41, 25.4]], [4.6, 3.2, 0.4], T.near, T.edge, { n: 10, ew: 0.35, root: { ...GASTO_ROOT, w: 0.36, inside: outline } });
  },
};

// ---------- ボレアロペルタ（真横・左むき・あるく すがた。2まいめは 真上から） ----------
// 資料の 数字（全長 5.5m を 172 として 描く。1m ≒ 31）: 化石は あたまから こしまでで、しっぽと うしろあしは なかまから おぎなった（比率は めやす）。
// こしの 高さは L の 0.24 くらい。せなかは ひくい アーチで こしが いちばん 高く、あたまと かたは ひくい。よこに ならぶ 三角の とげは なく、
// かたの とげ 1つい だけが とても 大きい（ほねで 50cm、つのの さやを 入れて もう すこし 長い。うしろへ そって、よこ・うしろへ ほぼ 水平に 出る）。
// いたは くびに 3本、かたに 1本、どうに 6本の おびに ならび、あいだは こまかい うろこ。こしの 上は すきまなく ならぶ。
// 色（あかちゃ色の せなか・うすい おなか・うすい 色の かたの とげ）は 2017年の 研究から。
// とげは 真横だと 先が こちらを むく ので、すこし 上から 見た むきに して、同じ 高さの つけねから むこうの 1本は 上・うしろへ、手前の 1本は 下・うしろへ、
// 同じ まがりで 左右 1つい に 見せた（むこうを まっすぐ 上へ 立てると、くびから はえた 1本づのに 見えた）。手前の 先は まえあしと うしろあしの あいだの 白い ところに 出して、かげでも 2本 わかる
const BOREA = (() => {
  // 手前の まえあしは 前へ 出す: まっすぐ 下だと かたの とげが あしの 上に かさなって、ゾウの きばや 小さな つばさに 見えた
  const nearF = ikLeg([-31, 16, 7], [11.4, 7.8, 3], [4.6, 4, 3.9], -39.5, 6, 1);
  const farF = ikLeg([-24, 15, 6.4], [11.4, 7.8, 3], [4.4, 3.9, 3.7], -23, -8, 1);
  const nearH = ikLeg([19, 8, 9], [15.4, 12.4, 3.6], [6, 4.8, 4.6], 14, -6, -1);
  const farH = ikLeg([22, 7, 8.2], [15.4, 12.4, 3.6], [5.5, 4.4, 4.2], 31, 11, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-4, 10.4, 31, 14.6, -0.05] }, // どう（おもい たる形。せなかは ひくく たいら。こしを 高く もりあげると センザンコウに 見えた）
      { e: [17, 7.6, 16, 12.6], k: 9 }, // こし（すこしだけ 高い）
      { e: [-27, 13, 11.6, 11.6], k: 8 }, // かた
      { e: [-6, 15, 24, 10], k: 7 }, // おなか
      ...chain([[-35, 13.6, 9.4], [-46, 16, 7.4]], 5), // くび（ひくく ふとい）
      { e: [-54, 17.6, 7.6, 6, 0.14], k: 3 }, // あたま（ガストニアより ほそながい。小さく とがらせると アリクイに 見えた ので、うしろの はばと 高さを つけた）
      { e: [-61.6, 20.6, 4.9, 3.8, 0.2], k: 2.6 },
      { p: [[-62.4, 17.4], [-65.6, 19], [-67.4, 21.6], [-67.7, 25, 1], [-65.4, 24.4], [-61.6, 24.5]], k: 0.9 }, // 下へ まがる くちばしの 先
      { c: [27, 6, 10.4, 44, 6, 7.4], k: 9 }, // しっぽ（まっすぐ、先へ ほそく）
      ...chain([[44, 6, 7.4], [62, 6.6, 5], [80, 6.6, 3], [96, 6, 1.4], [108, 5.4, 0.4]], 1),
      ...chain(nearF, 3.6), padFoot(nearF, 5.6, 3.2),
      ...chain(nearH, 4), padFoot(nearH, 6.4, 3.4),
      { e: [nearH[1][0] + 2, nearH[1][1] - 6, 8, 10, -0.2], k: 6 }, // もも
      FLAT,
    ],
    far: [...chain(farF, 3), padFoot(farF, 5.2, 3), ...chain(farH, 3), padFoot(farH, 6, 3.2), FLAT],
  };
})();
const BOREA_TONE = {
  edge: '#34160c', skin: ['#682c1a', '#96482a', '#bd7650', '#f4e6c6'], far: ['#5c2c1c', '#4e2518', '#3e1e14'],
  spike: ['rgba(190,132,90,0)', '#d2a878', '#f6ead0'],
  scute: { base: '#bd7c56', low: 'rgba(74,28,12,0.36)', high: 'rgba(255,226,190,0.4)', edge: 'rgba(66,24,10,0.55)' },
};
// 手前の かたの とげの 芯と 太さ
const BOREA_SPIKE = [[[-25, 9.6], [-19, 16.4], [-11.2, 23.6], [0.4, 31]], [13, 9.4, 5.6, 0.3]];
const BOREA_ROOT = { tone: '#b57a52', rim: '#b8704c', shade: '46,16,6', line: 'rgba(58,24,12,0.85)', deep: 0.26 };
// いたの おび: [せなかの ふちの x, 下の はしが うしろへ ずれる 量, 下の はしの y, いたの 数]。はじめの 3本が くび、つぎが かた、あとの 6本が どう
const BOREA_BANDS = [[-47, 1.6, 20, 3], [-41.6, 2, 21, 4], [-36, 2.4, 21, 4], [-29.6, 3, 20, 4], [-21.6, 3.2, 22.6, 5], [-13.8, 3, 23, 5], [-6, 2.4, 19, 4], [1.8, 2, 22.6, 5], [9.4, 1.6, 20, 5], [16.6, 1.2, 14.6, 4]];
const borealopelta = {
  group: 'nodo', level: 3, similar: ['gastonia', 'ankylosaurus', 'scelidosaurus'],
  box: [-69, -14, 109, 42],
  draw(ctx) {
    const T = BOREA_TONE;
    const outline = blob(BOREA.body);
    groundShadow(ctx, -44, 44);
    paintQuad(ctx, BOREA, {
      edge: T.edge, far: T.far, skin: T.skin, belly: [13, 38, '250,232,198'], muscle: [[18, 15, 11], [-27, 18, 9]], dark: [-4, 27, 9], shade: '50,18,6', glow: 'rgba(255,214,170,0.24)',
      seed: 10401, dens: 26, pr: 0.6, nail: '#5a3626', farNail: '#38201a', nailW: 2.6, fine: 1500,
      behind: () => {
        horn(ctx, [[-30.4, 8], [-25.6, 0.8], [-18.4, -6.4], [-8.4, -13]], [14, 11.2, 6.2, 0.3], ['#8a5a3c', '#c49e74', '#e6d6b4'], T.edge, { rings: 3, light: 0.3 });
        // いたの 山が せなかの ふちから すこし 出る（すべすべの せなかだと センザンコウや アリクイに 見えた）
        const r = seeded(10406);
        for (const x of [...BOREA_BANDS.map((b) => b[0] + 1.2), 22.6, 27.4, 32.6, 38, 44, 50.4, 57, 64, 71, 78, 85]) {
          const w = look([[-47, 2.1], [-20, 2.9], [16, 2.9], [40, 2.2], [85, 1]], x) * (0.9 + r() * 0.2);
          const [y, h] = [topAt(outline, x), w * (0.52 + r() * 0.16)];
          // ひくく、うしろへ かたむけた 山に する（まるい こぶを ならべると アルマジロや センザンコウの うろこに 見えた）
          shape(ctx, [[x - w * 1.4, y + 1.6], [x - w * 0.5, y - h * 0.4], [x + w * 0.7, y - h * 0.9], [x + w * 1.1, y - h * 0.3], [x + w * 1.3, y + 1.6]], '#a8664a', T.edge, 0.4);
        }
      },
    }, (body) => {
      const r = seeded(10403);
      // うすい 色の おなか（赤い せなかとの さを はっきり させる。はい色 1色の アンキロサウルスと 色でも 分かれる）
      ctx.fillStyle = vgrad(ctx, 16, 36, ['rgba(250,236,206,0)', 'rgba(250,236,206,0.6)', 'rgba(250,236,206,0.34)', 'rgba(250,236,206,0)']);
      ctx.fillRect(-76, 16, 116, 20);
      for (const [x, lean, yb, n] of BOREA_BANDS) {
        const top = topAt(body, x);
        // おびの 下地（すこし こい すじ）。からだの まるみに そって まがる
        const at = (v) => [x + lean * v * v + Math.sin(v * PI) * -1.4, top + (yb - top) * (1 - Math.cos(v * PI * 0.5) * (1 - v * 0.36))];
        const line = [-0.02, 0.2, 0.4, 0.6, 0.8, 1].map(at);
        stroke(ctx, line.map(([a, b]) => [a + 3.7, b]), 'rgba(70,26,10,0.12)', 1.1);
        for (let k = 0; k < n; k++) {
          const v = (k + 0.36) / n;
          const [a, b] = at(v);
          const s = (x < -34 ? 0.84 : 1) * (1 - v * 0.34) * (0.9 + r() * 0.2);
          if (underSpike(...BOREA_SPIKE, a, b, 3.9)) continue;
          scute(ctx, a, b, 3.1 * s, 2.3 * s * (0.62 + v * 0.38), 0.05 + (r() - 0.5) * 0.24, T.scute, r);
        }
      }
      // こしの 上: すきまなく ならぶ 小さな いた（おびに ならない）
      for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
        const x = 23 + i * 3.4 + (row % 2) * 1.7 + (r() - 0.5);
        scute(ctx, x, topAt(body, x) + 1.4 + row * 2.9 + (r() - 0.5) * 0.6, 1.6 * (0.8 + r() * 0.4), 1.1 + row * 0.08, 0, T.scute, r);
      }
      // しっぽの よこの ひくい いた（2れつ。先へ 小さく）
      for (let x = 45, k = 0; x < 102; x += 5.6 - k * 0.16, k++) {
        const top = topAt(body, x);
        const s = look([[45, 1.9], [102, 0.5]], x);
        scute(ctx, x, top + s * 1.1, s, s * 0.6, 0.02, T.scute, r);
        if (x < 90) scute(ctx, x + 2.4, top + s * 3.2, s * 0.86, s * 0.6, 0.02, T.scute, r);
      }
      // かたの とげの つけねの もりあがりと、とげが からだに おとす かげ
      bulge(ctx, -29, 6, 8, 'rgba(255,220,180,0.2)');
      for (const w of [2.4, 5]) stroke(ctx, [[-25, 17.6], [-16, 25], [-6, 31]], 'rgba(46,16,6,0.2)', w);
    });
    // 手前の かたの とげ: むこうの 1本と 上下 さかさまの 同じ まがり（からだの 色より ずっと うすい つの色）
    // （ほそ長く 大きく まげると ゾウの きばや つばさに 見えた ので、みじかく まっすぐに して、つけねの とても 太い 円すいに した。資料の ほねの 長さは 50cm で、絵は かげでも わかる ように すこし 長い）
    horn(ctx, ...BOREA_SPIKE, T.spike, T.edge, { rings: 4, ew: 0.55, root: { ...BOREA_ROOT, deep: 0.42, round: true } });
    // つけねの まわりは 小さな いたで かこむ。とげの あとに 描いて ふちへ すこし かぶせる（とげの 下に おくと、とげが 上に のった だけの きばに 見えた）
    const cr = seeded(10407);
    const [[bx, by]] = BOREA_SPIKE[0];
    // [ふちの 場所, 大きさ, 外への ずれ]。大きさと すきまは ふぞろいに（同じ つぶを すきまなく ならべると、ビーズの 首かざりに 見えた）
    for (const [t, z, o] of [[-0.62, 1, 1.4], [-0.02, 1.5, 0.9], [0.62, 1.95, 0.7], [1.13, 1.2, 0.3], [1.62, 2, 0.8], [2.2, 1.6, 0.5], [2.68, 1.25, 0.9], [3.12, 1.5, 0.6]]) {
      const [p, q] = [Math.cos(t) * (6.5 + o), -Math.sin(t) * (5.5 + o)]; // はばの むき・とげの むき
      scute(ctx, bx + p * 0.75 + q * 0.66, by - p * 0.66 + q * 0.75, z * 1.2, z * 0.86, Math.atan2(0.66 * Math.sin(t) - 0.75 * Math.cos(t) * 0.86, -0.75 * Math.sin(t) - 0.66 * Math.cos(t) * 0.86), T.scute, cr);
    }
    // くびの よこの 小さな とげ（かたの とげの ずっと 小さい なかま）
    for (const [x, y, k] of [[-47.4, 19.4, 0.8], [-41.4, 19.8, 1]]) blade(ctx, [x - 2.8 * k, y - 1], [x + 2.8 * k, y - 0.6], [x + 5.4 * k, y + 5 * k], T.spike, T.edge, { ew: 0.4, root: { ...BOREA_ROOT, w: 0.4 } });
    // くちばし・口・はな・目・あたまの うろこ
    hornBeak(ctx, outline, -67.8, 22.6, 2.8, '88,56,34');
    stroke(ctx, [[-66.2, 23.6], [-61.6, 24], [-55, 22.6], [-51, 21]], 'rgba(36,12,4,0.8)', 0.45);
    shape(ctx, ell(-64, 19.4, 0.8, 0.5, 10, 0.3), 'rgba(28,10,4,0.85)', null);
    dinoEye(ctx, -56, 16.6, 0.9, { iris: '#a8742a', brow: 'rgba(48,18,8,0.5)' });
    const r = seeded(10405);
    for (const [x, y, s] of [[-60.4, 16.8, 0.8], [-58, 14.4, 0.95], [-54.6, 13, 1.1], [-51, 13, 1.2], [-51.8, 17, 0.95]]) scute(ctx, x, y, s * 1.2, s * 0.8, 0.1, T.scute, r);
  },
};

// ---------- スケリドサウルス（真横・左むき・4本あしで あるく） ----------
// 資料の 数字（全長 4m を 178 として 描く。1m ≒ 44）: あたまは 20cm（L の 0.05）と とても 小さい。くび 0.12・どう 0.33・しっぽは はんぶん。
// こしの 高さは L の 0.27 で、かたより 高い。あしは アンキロサウルスより ずっと ほそく、からだの まっすぐ 下に つく（よこへ ひらくと ワニに 見える）。
// よろいは すじの 山の ある 小さな だえんの いた: くびから しっぽまで 何れつも はなれて ならび、あいだに こまかい つぶ。くびと せなかの まんなかには
// 列が ない（2020年の 研究の 要旨）。しっぽは 上・下・よこの 4れつ。大きな とげ・立った いた・しっぽの こぶは ない
const SCELI = (() => {
  const nearF = ikLeg([-24, 8.4, 5], [14.6, 13, 4.4], [2.9, 2.3, 2.3], -30.6, 5, 1);
  const farF = ikLeg([-20.6, 8, 4.6], [14.6, 13, 4.4], [2.7, 2.2, 2.1], -11.4, -14, 1);
  const nearH = ikLeg([15, -3, 7.6], [20.4, 19.6, 6], [4.5, 2.8, 2.8], 8.6, -9, -1);
  const farH = ikLeg([18.6, -3.4, 7], [20.4, 19.6, 6], [3.9, 2.6, 2.6], 31, 14, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-6, 4.2, 25.4, 8.8, -0.13] }, // どう（ほそい。こしへ むかって すこし 上がる。ふかくすると アンキロサウルスに 見えた）
      { e: [14, 0, 14.6, 8.2, -0.04], k: 9 }, // こし（いちばん 高いが、ひくい アーチに する。高く もりあげて くびを 下へ ながすと くびながの りゅうに 見えた）
      { e: [-24, 7, 8, 7.6], k: 6 }, // かた
      { e: [0, 6, 14, 6.4], k: 8 }, // おなかの うしろ（ももの 前の かどを なだらかに する）
      ...chain([[-29, 7, 6.6], [-37, 8.4, 5.1], [-44, 9.8, 4.2]], 4), // くび（ほとんど 水平に 前へ）
      { e: [-50.4, 11.4, 5.8, 4.2, 0.16], k: 1.8 }, // あたま（からだの わりに 小さいが、三角で 高さが ある）
      { e: [-56, 13.6, 3.6, 2.5, 0.3], k: 1.8 },
      { p: [[-57, 11.4], [-59.2, 13], [-60, 14.8, 0], [-59.8, 16.6, 1], [-58.2, 16.1], [-55, 16.1]], k: 0.8 }, // くちばしの 先
      { c: [22, -0.8, 7.2, 31, -1, 4.8], k: 7 }, // しっぽ（とても 長く ほそい）
      ...chain([[28, -1.2, 5.9], [38, -0.8, 5], [54, 0.4, 3.7], [72, 1.6, 2.5], [90, 2, 1.6], [106, 1.4, 0.9], [120, 0, 0.3]], 1),
      ...chain(nearF, 2.6), padFoot(nearF, 3.9, 2.2),
      ...chain(nearH, 5), padFoot(nearH, 4.6, 2.5),
      { e: [nearH[1][0] + 3.6, nearH[1][1] - 6.4, 7.4, 11, -0.36], k: 9 }, // もも（ひざで すこし 前へ ふくらむ。すねから 下は ほそい）
      FLAT,
    ],
    far: [...chain(farF, 2.4), padFoot(farF, 3.6, 2.1), ...chain(farH, 3), padFoot(farH, 4.4, 2.4), FLAT],
  };
})();
const SCELI_TONE = { base: '#d6c595', low: 'rgba(84,70,34,0.42)', high: 'rgba(255,250,224,0.55)', edge: 'rgba(24,30,14,0.6)' };
// からだの 下の ふち（x → y。よろいの 列の 場所を 決める ため。あしは 入れない）
const SCELI_LOW = [[-47, 14.4], [-38, 13.6], [-29, 14], [-20, 14.2], [-6, 13.4], [10, 10.6], [22, 7.8], [36, 4.6], [54, 4.1], [72, 4.1], [90, 3.6], [106, 2.3], [120, 0.3]];
const scelidosaurus = {
  group: 'scelido', level: 3, similar: ['ankylosaurus', 'borealopelta', 'gastonia'],
  box: [-61, -13, 121, 42],
  draw(ctx) {
    const edge = '#141e12';
    const outline = blob(SCELI.body);
    const T = SCELI_TONE;
    groundShadow(ctx, -38, 38);
    paintQuad(ctx, SCELI, {
      edge, far: ['#24361f', '#1e2d1a', '#182416'], skin: ['#28401f', '#3a5a2e', '#567844', '#b8c290'], belly: [5, 19, '206,210,160'],
      muscle: [[10, 5, 10], [-24, 10, 6.4]], dark: [-6, 13, 12], shade: '8,18,6', glow: 'rgba(206,232,170,0.18)',
      seed: 10501, dens: 40, pr: 0.5, nail: '#3a3c28', farNail: '#20281a', nailW: 1.9, fine: 1100,
      behind: () => {
        // せなかの ふちから 出る いた（むこうがわの 列の 先）。つけねは からだに かくれる
        const r = seeded(10502);
        for (let x = -35.6; x < 112; x += look([[-42, 5.2], [10, 7.2], [112, 4.4]], x) * (0.88 + r() * 0.24)) {
          // すじの ある ひくい いたを よこから 見た 山。とがった 三角を ならべると イグアナや ステゴサウルスの せなかに 見えた ので、高さを ひかえて 先を まるめた
          const h = look([[-42, 1.2], [0, 1.9], [30, 1.8], [112, 0.6]], x) * (0.84 + r() * 0.32);
          const y = topAt(outline, x);
          shape(ctx, [[x - h * 1.7, y + 1.2], [x - h * 0.9, y - h * 0.5], [x + h * 0.4, y - h], [x + h * 1.1, y - h * 0.5], [x + h * 1.5, y + 1.2]], '#c4b483', edge, 0.4);
        }
      },
    }, (body) => {
      const r = seeded(10503);
      backBlotches(ctx, body, 10504, 18, -36, 90, 8, 'rgba(10,24,8,0.3)');
      // 何れつも ならぶ いた: v = からだの 上の ふち 0 → 下の ふち 1
      const row = (v, x0, x1, gap, size, jitter = 0.5) => {
        for (let x = x0; x < x1; x += gap(x) * (0.9 + r() * 0.2)) {
          const top = topAt(body, x);
          const y = top + (look(SCELI_LOW, x) - top) * v;
          const s = size(x) * (0.84 + r() * 0.32);
          const slope = Math.atan2(look(SCELI_LOW, x + 3) - look(SCELI_LOW, x - 3) + topAt(body, x + 3) - topAt(body, x - 3), 12);
          scute(ctx, x, y + (r() - 0.5) * jitter, s * 1.36, s * 0.86, slope + (r() - 0.5) * 0.14, T, r);
        }
      };
      const g = (a, b, c) => (x) => look([[-45, a], [6, b], [112, c]], x);
      row(0.17, -38.4, 34, g(5.6, 7.8, 6.6), g(1.7, 2.6, 2.1));
      row(0.43, -40, 32, g(5.8, 8, 6.6), g(1.7, 2.5, 2));
      row(0.69, -38, 10, g(6, 8, 6.6), g(1.5, 2.2, 1.8));
      // しっぽ: 上・よこ・下の 列
      row(0.24, 36.6, 106, g(5, 6.2, 3.6), (x) => look([[36, 1.95], [106, 0.6]], x), 0.1);
      row(0.72, 39.4, 100, g(5, 6.4, 3.8), (x) => look([[36, 1.8], [106, 0.5]], x), 0.1);
      // あいだの こまかい つぶ
      ctx.fillStyle = 'rgba(214,204,152,0.5)';
      ctx.beginPath();
      for (let i = 0; i < 170; i++) {
        const x = -44 + r() * 120;
        const top = topAt(body, x);
        const y = top + (look(SCELI_LOW, x) - top) * (0.08 + r() * 0.72);
        const q = 0.22 + r() * 0.22;
        ctx.moveTo(x + q, y);
        ctx.arc(x, y, q, 0, PI * 2);
      }
      ctx.fill();
    });
    // あたま: 小さな くちばし・口・目・うしろの 小さな つの と 3つの いた
    hornBeak(ctx, outline, -60, 14.6, 1.9, '58,56,34');
    stroke(ctx, [[-58.8, 15.6], [-55, 15.7], [-49.6, 14]], 'rgba(10,16,6,0.85)', 0.45);
    shape(ctx, ell(-57.5, 12.6, 0.6, 0.4, 8, 0.3), 'rgba(8,12,4,0.9)', null);
    dinoEye(ctx, -52, 10.4, 0.92, { iris: '#b8902e', brow: 'rgba(10,20,8,0.5)' });
    // うしろの かどの つの 1つい と、その 下の 3つの いた（ここが あると くびながの りゅうには 見えない）
    // つけねは あたまの 中に うめて まるく とじ、先だけを くびの 上へ 出す（まえは つけねが 開いた 紙の つつに 見えた）
    const r = seeded(10506);
    for (const [x, y] of [[-44.4, 11.6], [-46.4, 13.2]]) scute(ctx, x, y, 1.5, 1.1, 0.3, T, r);
    blade(ctx, [-49, 8.8], [-46.8, 11], [-40.2, 2.2], [T.base, '#dccda0', '#f4ecd0'], edge, { bow: 0.07, dip: 0.07, ew: 0.42, root: { tone: '#8f9a62', rim: '#5f7d48', shade: '8,18,6', line: 'rgba(16,26,12,0.8)', deep: 0.24, w: 0.45 } });
  },
};

export const SPECIES = {
  pentaceratops,
  kosmoceratops,
  gastonia,
  borealopelta,
  scelidosaurus,
};

// 見分けポイントの 印の 場所（i18n/zukan/dino.js の marks と 同じ 数・同じ じゅん。絵の はこの 中。null ＝ 2まいめの 絵だけに 印を おく）。
// 詳細ページでは 左右の はしの 番号から ここまで 横に 線が のびる ので、線が 目や ほかの とくちょうの 上を なるべく 通らない ところを えらんだ
// （コスモケラトプスの ほおは、1まいめだと 線が くちばしと 口を よこぎる ので 2まいめだけ）
export const MARK_POINTS = {
  pentaceratops: [[-25.5, -33.5, 1], [-74, -16], [-52.2, 21.8], [-51, -40.2]],
  kosmoceratops: [[-61.4, -26.4], [-83, -12], [-73.6, -1.2], null],
  gastonia: [[35.6, 18.4], [-20.6, -1.6], [21, -1.2, 1], [110.2, 4.9]],
  borealopelta: [[-21, -6.6], [24, 16], [-39.6, 10], [107, 5.4]],
  scelidosaurus: [[17.4, -10.8, 1], [118.6, 0.2], [-56, 10.6]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
// 顔の 正面: 1まいめと 同じ 立体の あたまを、ほぼ まっすぐ 前から 見る（すこしだけ よこ。ぴったり 左右 おなじに すると 仮面に 見えた）。
// 15の つのと とげを ぜんぶ かぞえられる。からだは あるいて いて こちらを 向いた ところで、ななめ 右うしろへ のびる。
// かたまでで 切って 下を ぼかすと ふうせんの ように 見えた ので、あしと じめんまで 描く。大きさは 1まいめの からだを 55度 手前へ まわした めやす。
// まえあしは 左が 前へ ふみだし、右が すこし うしろ。同じ 柱を 2本 ならべると つくえに 見えた ので、かたむきも 大きさも かえ、あいだに まるい むねを 下げる
const KOSMO_TURN = (() => {
  const L = [[-9.4, 9, 10], [-14.4, 20.6, 7], [-11.6, 31, 4.6], [-12.4, 35.2, 4.4]];
  const R = [[12, 10, 9.6], [18, 19.6, 6.3], [14.4, 29, 4.2], [14.6, 33, 4]];
  const nearH = ikLeg([44, -3, 11.6], [18.4, 16.4, 5.6], [7.2, 4.7, 4.4], 44, -12, -1, 35.4);
  const farH = ikLeg([31, 1, 9], [18, 15.4, 5.4], [5.8, 4.3, 4], 29.4, -10, -1, 33.6);
  const ground = (y) => ({ p: [[-60, y], [110, y], [110, 70], [-60, 70]], cut: true, k: 0.4 });
  return {
    L, R, nearH, farH,
    far: [...chain(farH, 3), { e: [28.6, 31, 5.4, 2.8], k: 2 }, ground(33.6)],
    body: [
      { e: [2, 4, 18.6, 18] }, // むね
      { e: [2, 12, 10.6, 15.4], k: 6 }, // まえあしの あいだに さがる むね
      { e: [18, 0, 22, 17.4, -0.04], k: 8 }, // どう（ななめ うしろへ のびるので みじかく 見える）
      { e: [39, -4.4, 14.4, 14.8], k: 8 }, // こし
      { c: [46, -4.4, 10.6, 58, 0.4, 7.2], k: 7 },
      ...chain([[56, -0.6, 7.8], [65, 4, 5.2], [73, 8.6, 2.7], [79, 12, 1.2], [83.4, 14.4, 0.4]], 1), // しっぽ
      ...chain(L, 3.4), { e: [-12.6, 35.6, 6.2, 3.1], k: 2 }, { c: [-10.4, 34, 3, -7.4, 36.6, 1.9], k: 1.2 },
      ...chain(R, 3.4), { e: [14.8, 33.8, 5.8, 2.9], k: 2 },
      ...chain(nearH, 3.6), { e: [43, 32.6, 6.4, 3], k: 2.2 }, { e: [nearH[1][0] + 4, nearH[1][1] - 5, 8.4, 12.6, -0.2], k: 5 }, // もも
      { p: [[-60, 38.4], [3, 38.4], [3, 36.4], [28, 36.4], [28, 35.4], [110, 35.4], [110, 70], [-60, 70]], cut: true, k: 0.4 },
    ],
  };
})();
kosmoceratops.alt = {
  box: [-38, -31, 82, 40],
  draw(ctx) {
    const { L, R, nearH, farH, far, body: parts } = KOSMO_TURN;
    shape(ctx, ell(16, 36.4, 43, 3, 28), 'rgba(70,58,44,0.14)', null);
    kosmoContact(ctx, [[-12, 38.5, 10], [14.8, 36.6, 9], [43.4, 35.6, 10], [28.6, 33.8, 8]]);
    for (const lg of blob(far, { all: true })) {
      shape(ctx, lg, vgrad(ctx, 4, 34, ['#26352f', '#33443f', '#445650']), null);
      within(ctx, lg, () => {
        stroke(ctx, lg.map(([x, y]) => [x + 2, y]), 'rgba(16,24,24,0.24)', 3);
        kosmoSoft(ctx, [[farH[2][0] - 1.4, farH[2][1] - 1, 3, 7, 0.18]], '176,192,176');
      });
      shape(ctx, lg, null, KM_EDGE, 0.42);
    }
    kosmoHoofs(ctx, [[24.4, 2.4], [27.2, 2.6], [30, 2.5], [32.4, 1.8]], 33.6, '#37392f');
    const body = blob(parts, { step: 0.9 });
    baseFill(ctx, body, KM_SKIN);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, 4, 26, ['rgba(208,204,178,0)', 'rgba(208,204,178,0.42)', 'rgba(208,204,178,0)']);
      ctx.fillRect(-20, 4, 110, 22);
      kosmoBands(ctx, body, 10214, [[23, 3, 14, 2.4], [30.4, 2.6, 19, 3.1], [38, 3.4, 13, 2.6], [45.4, 3.4, 16, 2.7], [53, 3, 10, 2.3], [60, 2.4, 8, 1.8], [67, 1.6, 5, 1.3]]);
      const [K, A] = [nearH[1], nearH[2]];
      kosmoSoft(ctx, [
        [2, 24, 8, 8, 0.4], // まえあしの あいだ・むねの 下
        [L[1][0] + 5.4, L[1][1] + 3, 3.6, 10, 0.3], [R[1][0] + 5, R[1][1] - 3, 4, 12, 0.4], [R[0][0] - 6, R[1][1] + 1, 3.4, 9, 0.26], // うでの かげ
        [29, 14, 8, 9, 0.44], [52, 8, 10, 7, 0.32], [64, 10, 12, 4, 0.26], [A[0] + 4, A[1] - 6, 3, 8, 0.26], // おなか・しり・しっぽの 下・すね
      ], '16,28,26');
      kosmoSoft(ctx, [
        [L[1][0] - 1.4, L[1][1] - 4, 5.4, 9, 0.26], [L[2][0] - 1, L[2][1] - 2, 3, 6, 0.22], [R[1][0] - 1.6, R[1][1] - 4, 4.6, 7, 0.22], [R[2][0] - 1, R[2][1] - 2, 2.6, 5, 0.2],
        [27, -8, 12, 7, 0.2], [39, -11, 11, 6, 0.2], [K[0] + 3, K[1] - 9, 7, 10, 0.24], [A[0] - 1.4, A[1] - 4, 2.6, 7, 0.22], [58, -3, 11, 3.6, 0.16],
      ], '226,232,208');
      kosmoMosaic(ctx, body, 10211, [-21, 80, 40]);
      for (const [p, a] of [
        [[[K[0] + 1, K[1] - 13], [K[0] - 4, K[1] - 8], [K[0] - 5.6, K[1] - 2], [K[0] - 5, K[1] + 3]], 0.4], // ももの まえ
        [[[52.6, 5.6], [54.8, 2.4], [55, -1.6]], 0.24], // しっぽの つけね
        [[[-3.4, 20], [-0.6, 24], [2.4, 25.4], [6, 23.6]], 0.26], [[[-4.4, 14.4], [-5.4, 18.6], [-7.6, 22]], 0.26], [[[9, 14], [9.4, 18.4], [11.4, 22.6]], 0.26], // むね・わき
        [[[L[1][0] - 3.6, 24], [L[1][0], 25.4], [L[1][0] + 3.6, 23.8]], 0.24], [[[R[1][0] - 3.4, 23], [R[1][0], 24], [R[1][0] + 2.6, 22.8]], 0.22], // ひじ
        [[[-15, 31.4], [-12, 32.6], [-8.4, 31.4]], 0.32], [[[-14, 28.8], [-11.6, 29.6]], 0.2],
        [[[11.6, 29.6], [14.4, 30.8], [17.6, 29.6]], 0.3], [[[13, 27.2], [16, 27.4]], 0.2],
        [[[A[0] - 2, A[1] + 1], [A[0] + 1, A[1] + 2.2], [A[0] + 4, A[1] + 1.6]], 0.3],
      ]) crease(ctx, p, a);
      for (const [x, y] of [[-14.6, 38.4], [-11, 38.4], [13, 36.4], [16.4, 36.4], [41, 35.4], [44.2, 35.4]]) stroke(ctx, [[x + 0.2, y - 5.6], [x, y - 3.4], [x, y - 1.4]], 'rgba(18,28,24,0.32)', 0.42); // ゆびの あいだ
      kosmoSoft(ctx, [[4, 1, 35, 31, 0.62]], '12,20,18'); // あたまと えりかざりが からだに おとす かげ
    });
    volume(ctx, body, { dark: 0.12, wide: 3, light: 0.06 });
    kosmoInk(ctx, body);
    kosmoHoofs(ctx, [[-16.4, 2.8], [-12.7, 3.4], [-8.9, 3], [-6.4, 1.7]], 38.4, '#56513f');
    kosmoHoofs(ctx, [[11.2, 2.6], [14.7, 3.2], [18.2, 2.7]], 36.4, '#56513f');
    kosmoHoofs(ctx, [[39, 2.8], [42.6, 3.2], [45.8, 2.8], [48.3, 1.8]], 35.4, '#56513f');
    kosmoHead(ctx, 82, 19, 0, 0, 1);
  },
  marks: [[0, -4.6, -25], [1, -26.4, -9], [3, -12.6, 9]],
};

// 上から 見た からだの ぬり（まんなかが あかるく、よこの ふちへ まるく くらく なる）
function paintTop(ctx, B, T, shade, seed) {
  const [, y0, , y1] = bbox(B.outline);
  shape(ctx, B.outline, vgrad(ctx, y0, y1, [T.skin[1], T.skin[2], T.skin[1], T.skin[0]]), null);
  within(ctx, B.outline, () => {
    for (const [t, r] of [[0.24, 15], [0.38, 21], [0.52, 20]]) bulge(ctx, ...B.at(t, -0.3), r, 'rgba(255,246,220,0.16)');
    stroke(ctx, Array.from({ length: 20 }, (_, i) => B.at(i / 19, 0.96)), `rgba(${shade},0.2)`, 7);
    const r = seeded(seed);
    for (let k = 0; k < 34; k++) {
      const [x, y] = B.at(0.1 + r() * 0.82, (r() - 0.5) * 1.5);
      shape(ctx, ell(x, y, 1.6 + r() * 3.4, 0.9 + r() * 1.6, 10, r()), `rgba(${shade},0.17)`, null);
    }
  });
  fineScales(ctx, B.outline, seed + 1, 1300, 0.42, 'rgba(255,248,228,0.14)', `rgba(${shade},0.16)`);
  volume(ctx, B.outline, { dark: 0.2, wide: 5, light: 0.06 });
  shape(ctx, B.outline, null, T.edge, 0.6);
}
// 上から 見た かお: くちばし・はなの あな・よこを むいた 目
function topFace(ctx, B, T, beak) {
  const [x0, y0] = B.at(0, 0);
  within(ctx, B.outline, () => {
    // くちばしの さやは 先だけ。よこからの 絵（hornBeak）と 同じに、うしろの ふちを ぼかす
    ctx.fillStyle = lgrad(ctx, x0 - 2, y0, x0 + 4.4, y0, [`rgba(${beak},0.95)`, `rgba(${beak},0.85)`, `rgba(${beak},0)`]);
    ctx.fillRect(x0 - 5, y0 - 8, 9.4, 16);
    for (const s of [-1, 1]) shape(ctx, ell(...B.at(0.03, s * 0.42), 0.7, 0.45, 9), 'rgba(24,14,4,0.8)', null);
  });
  for (const s of [-1, 1]) {
    const [x, y] = B.at(0.062, s * 0.86);
    shape(ctx, ell(x, y, 1.3, 0.8, 12), T.edge, null);
    shape(ctx, ell(x, y + s * 0.12, 0.85, 0.45, 12), '#a8742a', null);
    shape(ctx, ell(x, y + s * 0.14, 0.42, 0.36, 10), '#120c06', null);
  }
}

// 真上から 見た ガストニア: よこへ つき出す とげの ほんとうの 長さと、こしの よろいが 1まいの たてに なって いる ところを 見せる。
// からだと しっぽを すこし くねらせ、足を まえ・うしろへ ずらして、あるいて いる とちゅうに した（まっすぐだと 木の は や 魚の ほねに 見える）。
// はなさきから しっぽへ なだらかに ほそく すると ワニや トカゲに 見えた ので、みじかく はばの ある あたま・たるの ような どう・こしの すぐ うしろで
// きゅうに ほそく なる しっぽ の 3つを はっきり 分け、とげは どうの 大きな 三角と しっぽの 小さな 三角に 分けた
gastonia.alt = {
  box: [-72, -36, 108, 34],
  draw(ctx) {
    const T = GASTO_TONE;
    const B = topBody([[-68, 3], [-54, 1], [-30, -1], [0, 0], [28, 2], [52, 1], [78, -4], [106, -6]],
      [[0, 6.4], [0.025, 10], [0.06, 13.6], [0.09, 14.2], [0.115, 13.6], [0.15, 20], [0.2, 34], [0.27, 44], [0.38, 48], [0.5, 47], [0.565, 38], [0.61, 24], [0.65, 17.4], [0.74, 12.4], [0.84, 7.8], [0.93, 3.8], [1, 0.6]]);
    const feet = ['#6e5418', '#8a6c28', '#a8883e'];
    for (const [p, q, r] of [[[-34, -9], [-47.4, -16.4], 5], [[-32, 12], [-39.4, 21.6], 5], [[36, -12], [45.4, -18.6], 5.4], [[32, 12], [35, 25], 5.4]]) topFoot(ctx, p, q, r, feet, T.edge, '#5a4a28');
    paintTop(ctx, B, T, '84,56,14', 10310);
    const r = seeded(10312);
    // よこの とげ: [t, つけねの はば, 長さ, うしろへ たおす 角度]。左右で すこし ちがえる
    const list = [[0.33, 13, 17, 40], [0.405, 12.6, 16, 43], [0.478, 12, 15, 46], [0.55, 11, 13.4, 50], [0.63, 9.4, 11, 44], [0.69, 8.6, 9.8, 44], [0.745, 7.8, 8.6, 45], [0.797, 6.8, 7.2, 46], [0.845, 5.8, 5.8, 47], [0.888, 4.8, 4.6, 48], [0.925, 3.8, 3.4, 49]];
    const big = [[0.262, 14, 22, 19], [0.196, 14.6, 25, 17]]; // かたの 2本: [t, はば, 長さ, うしろへの ずれ]
    const roots = [-1, 1].flatMap((s) => [...list.map(([t, w]) => [...B.at(t, s * 0.86), w, s]), ...big.map(([t, w]) => [...B.at(t, s * 0.56), w, s])]);
    // とげの つけねに かかる いたは おかない（半分 かくれた いたが のぞくと、とげが シールに 見えた）
    const plate = (x, y, rx, ry, a) => {
      if (roots.some(([u, v, w, s]) => Math.abs(x - u) < w / 2 + rx * 0.7 && s * (y - v) > -(w * 0.2 + ry + 1))) return;
      scute(ctx, x, y, rx, ry, a, T.scute, r);
    };
    within(ctx, B.outline, () => {
      // こしの よろい（いぼの 輪が すきまなく ならぶ 1まい）
      const shield = [[0.43, 0], [0.445, -0.5], [0.48, -0.74], [0.54, -0.8], [0.595, -0.74], [0.62, -0.4], [0.625, 0], [0.62, 0.4], [0.595, 0.74], [0.54, 0.8], [0.48, 0.74], [0.445, 0.5]].map(([t, v]) => B.at(t, v));
      shape(ctx, shield, 'rgba(246,230,176,0.42)', null);
      within(ctx, shield, () => {
        for (let row = -3; row <= 3; row++) for (let i = 0; i < 6; i++) {
          rosette(ctx, 6 + i * 6.3 + (row & 1) * 3.1 + (r() - 0.5), 1 + row * 5.4 + (r() - 0.5), 2.6, 1, T.scute, r);
        }
      });
      shape(ctx, shield, null, 'rgba(84,56,16,0.45)', 0.6);
      // せなかの いたの 列・くびの 2本の わ・しっぽの 上の いた
      for (let i = 0; i < 6; i++) for (let k = -3; k <= 3; k++) {
        const s = (2.3 - Math.abs(k) * 0.22) * (0.82 + r() * 0.36);
        plate(...B.at(0.2 + i * 0.04 + (k & 1) * 0.016 + (r() - 0.5) * 0.008, k * 0.25 + (r() - 0.5) * 0.05), s * 1.1, s * 0.8, 0);
      }
      for (const t of [0.112, 0.148]) for (let k = 0; k < 4; k++) plate(...B.at(t + Math.abs(k - 1.5) * 0.006, (k - 1.5) * 0.46), 2.2, t * 14, 0.1 * (k - 1.5));
      for (let t = 0.65; t < 0.95; t += 0.036) for (const v of [-0.4, 0.4]) scute(ctx, ...B.at(t, v), look([[0.65, 2], [0.95, 0.7]], t), look([[0.65, 1.4], [0.95, 0.45]], t), 0, T.scute, r);
    });
    for (const s of [-1, 1]) {
      for (const [t0, w, len, deg] of list.slice().reverse()) {
        const t = t0 + (s > 0 ? 0.008 : 0);
        const [x, y] = B.at(t, s * 0.86);
        const a = ((deg + (r() - 0.5) * 7) * PI) / 180;
        blade(ctx, [x - w / 2, y], [x + w / 2, y], [x + Math.sin(a) * len + 1, y + s * Math.cos(a) * len], T.near, T.edge, { bow: 0.07 + r() * 0.07, dip: 0.05 + r() * 0.06, root: { ...GASTO_ROOT, w: w * 0.06, inside: B.outline } });
      }
      // かたの 大きな 2本（よこからの 絵と 同じ 平たい 三角）
      for (const [t, w, len, dx] of big) {
        const [x, y] = B.at(t, s * 0.56);
        blade(ctx, [x - w / 2, y], [x + w / 2, y], [x + dx, y + s * len], T.near, T.edge, { bow: 0.14, dip: 0.12, ew: 0.5, root: { ...GASTO_ROOT, inside: B.outline } });
      }
      // あたまの うしろの かど
      const [hx, hy] = B.at(0.082, s * 0.74);
      blade(ctx, [hx - 2.6, hy], [hx + 2.6, hy], [hx + 4.6, hy + s * 5], T.near, T.edge, { ew: 0.4, root: { ...GASTO_ROOT, w: 0.4, inside: B.outline } });
    }
    topFace(ctx, B, T, '84,62,28');
  },
  marks: [[0, 47.8, 14.4], [1, -30, -24], [3, 104.6, -6]],
};

// 真上からの かたの とげの 芯と 太さ（s = −1 上がわ、1 下がわ）
const boreaTopSpike = (B, s) => {
  const [x, y] = B.at(0.225, s * 0.5);
  return [[[x, y], [x + 5.4, y + s * 7.6], [x + 12.6, y + s * 15], [x + 22, y + s * 21.4]], [15.6, 12, 6.6, 0.3]];
};
// 真上から 見た ボレアロペルタ: かたの とげが 左右に 1本ずつ、よこ・うしろへ 出る ところと、よこの おびに ならぶ いたを 見せる
borealopelta.alt = {
  box: [-73, -31, 106, 33],
  draw(ctx) {
    const T = BOREA_TONE;
    const B = topBody([[-70, -3], [-56, -1], [-34, 1], [0, 0], [30, -1], [56, 1], [80, 5], [104, 6]],
      [[0, 5], [0.03, 8.4], [0.065, 12.4], [0.092, 13.4], [0.115, 13.4], [0.15, 19], [0.21, 31], [0.3, 40], [0.42, 42], [0.52, 39], [0.58, 30], [0.64, 20], [0.72, 14.4], [0.82, 9], [0.92, 4.4], [1, 0.6]]);
    const feet = ['#4a2014', '#6e3824', '#8a4c32'];
    for (const [p, q, r] of [[[-34, -8], [-43, -17], 5], [[-36, 8], [-50, 14.4], 5], [[32, -10], [34, -21], 5.4], [[34, 8], [44.6, 16], 5.4]]) topFoot(ctx, p, q, r, feet, T.edge, '#4a2c20');
    paintTop(ctx, B, T, '60,20,6', 10410);
    const r = seeded(10412);
    within(ctx, B.outline, () => {
      // いたの おび: くび 3・かた 1・どう 6。まんなかの 線には おかず、左右に 分ける。どうの 3本めと 6本めは よこまで とどかない（資料）
      const spikes = [-1, 1].map((s) => boreaTopSpike(B, s));
      const bands = [[0.112, 2, 1.5], [0.137, 2, 1.7], [0.163, 2, 1.9], [0.205, 3, 2.1], [0.25, 3, 2.4], [0.292, 3, 2.5], [0.334, 2, 2.4], [0.376, 3, 2.5], [0.418, 3, 2.4], [0.458, 2, 2.2]];
      for (const [t, n, s0] of bands) {
        const line = (d) => Array.from({ length: 9 }, (_, i) => B.at(t + d + Math.abs(i / 4 - 1) * 0.012, (i / 4 - 1) * 0.98));
        stroke(ctx, line(0.02), 'rgba(60,20,6,0.16)', 1.2);
        for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
          const v = s * (0.15 + k * (t < 0.18 ? 0.42 : 0.29));
          const z = s0 * (0.88 + r() * 0.24) * (1 - k * 0.06);
          const at = B.at(t + Math.abs(v) * 0.012 + (r() - 0.5) * 0.004, v);
          if (spikes.some((q) => underSpike(...q, ...at, z * 0.9 + 1.4))) continue; // とげの つけねに かかる いたは おかない
          scute(ctx, ...at, z, z * 1.12, s * 0.14 * k, T.scute, r);
        }
      }
      // こしの 上は すきまなく
      for (let i = 0; i < 7; i++) for (let k = -4; k <= 4; k++) {
        const z = 1.7 * (0.8 + r() * 0.4);
        scute(ctx, ...B.at(0.487 + i * 0.0185 + (k & 1) * 0.009, k * 0.2 + (r() - 0.5) * 0.04), z, z * 0.92, r() - 0.5, T.scute, r);
      }
      for (let t = 0.63; t < 0.96; t += 0.03) for (const v of [-0.42, 0.42]) scute(ctx, ...B.at(t, v), look([[0.63, 2], [0.96, 0.5]], t), look([[0.63, 1.5], [0.96, 0.4]], t), 0, T.scute, r);
    });
    for (const s of [-1, 1]) {
      // よこの ふちの 小さな いた（とても ひくい。ガストニアの 大きな 三角と まちがえない 大きさに する）と、くびの よこの 小さな とげ
      for (const [t, w, len] of [[0.118, 5.6, 5], [0.152, 6, 6], [0.296, 7.6, 1.6], [0.342, 8, 1.8], [0.39, 7.8, 1.5], [0.436, 8, 1.8], [0.482, 7.4, 1.6], [0.53, 7, 1.7], [0.578, 6.6, 1.6], [0.626, 6, 1.5], [0.674, 5.4, 1.3], [0.722, 5, 1.2], [0.77, 4.4, 1], [0.816, 3.8, 0.8]]) {
        const [x, y] = B.at(t + (r() - 0.5) * 0.008, s * 0.93);
        const small = t > 0.2;
        blade(ctx, [x - w / 2, y], [x + w / 2, y + s * 0.2], [x + w * 0.62, y + s * (len + 0.8)], small ? ['rgba(170,100,66,0)', '#b87a54', '#dcb48a'] : T.spike, T.edge, small ? { bow: 0.16, ew: 0.4 } : { bow: 0.16, ew: 0.4, root: { ...BOREA_ROOT, w: 0.45, inside: B.outline } });
      }
      // かたの とげ: よこ・うしろへ。つけねの 太い 円すい（ほそ長い 三日月に すると、せなかに おいた ウシの つのに 見えた）
      const [spine, ws] = boreaTopSpike(B, s);
      const [x, y] = spine[0];
      // つけねの まるい ふちに そって 小さな いたを ならべる（まんなかの 線は こえない）
      for (const [d, z] of [[-5.6, 1.4], [-2.6, 1.6], [0.6, 1.6]]) {
        const o = 4.1 * Math.sqrt(1 - (d / 8) ** 2) + 2.5;
        scute(ctx, x - o * 0.58 + d * 0.81, y - s * (o * 0.81 + d * 0.58), z * 1.2, z, 0, T.scute, r);
      }
      horn(ctx, spine, ws, T.spike, T.edge, { rings: 4, ew: 0.55, root: { ...BOREA_ROOT, inside: B.outline } });
    }
    topFace(ctx, B, T, '78,46,26');
  },
  marks: [[0, -16.8, -25], [3, 102.6, 6]],
};
