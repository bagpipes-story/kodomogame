// catalog/animal2.js — どうぶつの ずかん画 その1: ネコ・イヌ・クマ・サル・カンガルー・コアラ 10種（v0.21.0）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal4.js を 1つに まとめる。
// きまり: かわいさより「その種類だと 見分けられる」こと（見分けポイント = i18n/zukan/animal.js の marks を 先に 決めて その とおりに 描く）。
// 真横から（左むき）で 立った すがた。からだは ひとつづきの りんかくで 描き、むこうがわの あしは 先に こい 色で 描く。
// オスと メスで ちがう 種類は オス。毛なみは furFlow、まるみは volume、目は mEye（draw.js）

import {
  PI, sym, ell, trace, shape, stroke, disc, oval, within, both,
  vgrad, hgrad, lgrad, rgrad, gloss, limb, seeded, fill3d, bbox, resample,
  sprinkle, volume, fur, snake, furFlow, mEye, blob, chain,
  bones,
} from '../draw.js';

// ---------- 部品（この ファイルだけ） ----------

// あしもとの うすい かげ
// （oval は テストの にせキャンバスで 大きな 円と して はかられるので、点の 列で 描く）
export const ground = (ctx, cx, y, rx) => shape(ctx, ell(cx, y, rx, Math.max(1.6, rx * 0.07), 28), 'rgba(70,58,44,0.14)', null);

// しま・すじ（芯に そって 太さが かわる 帯）
export function band(ctx, spine, widths, color, n = 14) {
  shape(ctx, snake(spine, widths, n).outline, color, null);
}

// ひげ（つけね (x, y) から のびる ほそい 線）。白い ひげは 白い 背景で 見えなく なるので、うすい はいいろの ふちを 下に しく
export function whiskers(ctx, x, y, list, color = 'rgba(255,255,255,0.85)', w = 0.28) {
  const light = /rgba\(2[3-5]\d,/.test(color);
  for (const [dx, dy, bend = 0] of list) {
    const pts = [[x, y], [x + dx * 0.5, y + dy * 0.5 - bend], [x + dx, y + dy]];
    if (light) stroke(ctx, pts, 'rgba(110,92,76,0.45)', w + 0.3);
    stroke(ctx, pts, color, w);
  }
}

// 毛の からだの ぬり: 光の あたる グラデーション → もよう（pattern）→ 毛なみ（furs）→ まるみ（volume）→ ふち線
// 毛と もようは 形の 中だけ。ふち線は さいごに 1回（つなぎめに 線が 出ない）
export function coat(ctx, outline, { stops, light = [0.3, 0.22], pattern = null, furs = [], vol = {}, edge = null, width = 0.6 }) {
  const [x0, y0, x1, y1] = bbox(outline);
  const w = x1 - x0;
  const h = y1 - y0;
  shape(ctx, outline, rgrad(ctx, x0 + w * light[0], y0 + h * light[1], Math.hypot(w, h) * 0.85, stops), null);
  if (pattern) within(ctx, outline, pattern);
  for (const f of furs) furFlow(ctx, outline, f.n, f.len, f.dir, f.color, f.seed, f.w ?? 0.3, f.spread ?? 0.35);
  volume(ctx, outline, vol);
  if (edge) shape(ctx, outline, null, edge, width);
}

// 毛の ふさで ぎざぎざに した りんかく（たてがみ・ほおの 毛・しっぽの 先）。pts を なめらかに つなぎ、外がわへ とがった ふさを ならべる
// n = ふさの 数、len = ふさの 長さ、side = 外がわの むき（1 = 進む むきの 左、-1 = 右）
export function tufted(pts, n, len, side = 1, seed = 1, closed = true) {
  const P = resample(closed ? [...pts, pts[0]] : pts, n * 2 + 1);
  const rnd = seeded(seed);
  const out = [];
  for (let i = 0; i < P.length - (closed ? 1 : 0); i++) {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(P.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = ((b[1] - a[1]) / l) * side;
    const ny = (-(b[0] - a[0]) / l) * side;
    if (i % 2) {
      const k = len * (0.6 + rnd() * 0.8);
      const lean = (rnd() - 0.3) * 0.6;
      out.push([P[i][0] + nx * k + ((b[0] - a[0]) / l) * k * lean, P[i][1] + ny * k + ((b[1] - a[1]) / l) * k * lean, 1]);
    } else out.push([P[i][0], P[i][1]]);
  }
  return out;
}

// ゆらいだ しま（毛の もよう）。(x, y) から ang の むきへ len、太さ w。とちゅうで うねり、先が ほそく なる。
// soft = まわりに うすい ぼかしを つける（毛に なじむ）
export function stripe(ctx, x, y, len, ang, w, color, seed, soft = 0.35) {
  const r = seeded(seed);
  const sp = [];
  const n = 5;
  const ph = r() * 6;
  const amp = 0.6 + r() * 1.2;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const o = Math.sin(t * 3.2 + ph) * amp;
    sp.push([x + Math.cos(ang) * len * t - Math.sin(ang) * o, y + Math.sin(ang) * len * t + Math.cos(ang) * o]);
  }
  const ws = [w * 0.7, w, w * 0.95, w * 0.8, w * 0.5, w * 0.12];
  if (soft) {
    ctx.save();
    ctx.globalAlpha = soft;
    band(ctx, sp, ws.map((v) => v * 1.9 + 0.6), color);
    ctx.restore();
  }
  band(ctx, sp, ws, color);
}

// 毛の たば 1つ（たてがみ・ほおの 毛・ふさふさの しっぽ）。(x, y) から ang の むきへ len、とちゅうで bend だけ まがる。先が とがる。
// hi = たばの 片がわの 光の 色（null で なし）
export function lock(ctx, x, y, ang, len, w, color, bend = 0.4, hi = null) {
  const sp = [[x, y]];
  let a = ang;
  let px = x;
  let py = y;
  for (const f of [0.36, 0.34, 0.3]) {
    px += Math.cos(a) * len * f;
    py += Math.sin(a) * len * f;
    sp.push([px, py]);
    a += bend / 2;
  }
  band(ctx, sp, [w, w * 0.92, w * 0.6, 0.12], color, 10);
  if (hi) stroke(ctx, sp.slice(0, 3).map(([qx, qy]) => [qx - Math.sin(ang) * w * 0.22, qy + Math.cos(ang) * w * 0.22]), hi, Math.max(0.3, w * 0.18));
}

// ふちの 毛（ふさふさした ふちを、ふちから 外へ はみ出す ほそい 毛で 描く）。E = ふちの 点の 列、
// dir(i, t) = その 場所の 毛の むき、col(t) = 色（t = 0〜1 の 場所）。1つの 色ごとに まとめて 描く
export function fuzz(ctx, E, dir, col, n, len, seed, w = 0.45) {
  const r = seeded(seed);
  const groups = new Map();
  for (let k = 0; k < n; k++) {
    const t = r();
    const f = t * (E.length - 1);
    const i = Math.min(E.length - 2, Math.floor(f));
    const u = f - i;
    const x = E[i][0] + (E[i + 1][0] - E[i][0]) * u;
    const y = E[i][1] + (E[i + 1][1] - E[i][1]) * u;
    const a = dir(i, t) + (r() - 0.5) * 0.5;
    const l = len * (0.5 + r() * 0.8);
    const c = col(t);
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push([x - Math.cos(a) * l * 0.4, y - Math.sin(a) * l * 0.4, x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, a + (r() - 0.5) * 0.6]);
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = w;
  for (const [c, list] of groups) {
    ctx.strokeStyle = c;
    ctx.beginPath();
    for (const [x0, y0, x1, y1, a2] of list) {
      ctx.moveTo(x0, y0);
      ctx.lineTo((x0 + x1) / 2, (y0 + y1) / 2);
      ctx.lineTo(x1 + Math.cos(a2) * 0.6, y1 + Math.sin(a2) * 0.6);
    }
    ctx.stroke();
  }
}

// ---------- あし（blob の 関節の 列）の 部品 ----------

// あしの うらがわ（右）の かげと 前がわの 光。J = 関節の 列 [[x, y, r], …]（ひじ・ひざより 下 だけ わたす。上まで ひくと どうに すじが 出る）
export function legShade(ctx, J, dark = 'rgba(60,40,24,0.18)', lightC = 'rgba(255,240,220,0.16)') {
  stroke(ctx, J.map(([x, y, r]) => [x + r * 0.7, y]), dark, 4.6);
  stroke(ctx, J.map(([x, y, r]) => [x + r * 0.95, y]), dark, 1.8);
  stroke(ctx, J.map(([x, y, r]) => [x - r * 0.45, y]), lightC, 1.4);
}

// 関節の 列の とちゅう（ts = 0〜1 の 場所）に、あしを よこぎる 帯（しま・くつしたの さかい）を 描く
export function legBands(ctx, J, ts, color, w = 2) {
  const L = [0];
  for (let i = 1; i < J.length; i++) L.push(L[i - 1] + Math.hypot(J[i][0] - J[i - 1][0], J[i][1] - J[i - 1][1]));
  for (const t of ts) {
    const d = t * L[L.length - 1];
    let i = 1;
    while (i < J.length - 1 && L[i] < d) i++;
    const u = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
    const x = J[i - 1][0] + (J[i][0] - J[i - 1][0]) * u;
    const y = J[i - 1][1] + (J[i][1] - J[i - 1][1]) * u;
    const r = J[i - 1][2] + (J[i][2] - J[i - 1][2]) * u;
    const a = Math.atan2(J[i][1] - J[i - 1][1], J[i][0] - J[i - 1][0]) + PI / 2;
    band(ctx, [[x - Math.cos(a) * r * 1.3, y - Math.sin(a) * r * 1.3 - 0.4], [x, y], [x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3 + 0.6]], [w * 0.5, w, w * 0.5], color);
  }
}

// むこうがわの あし（blob の all: true で 作った 形の 列）を こい 色で 描く
export function farLegs(ctx, legs, stops, edge, y0 = -10, y1 = 40) {
  for (const lg of legs) {
    shape(ctx, lg, vgrad(ctx, y0, y1, stops), null);
    within(ctx, lg, () => stroke(ctx, lg.map(([x, y]) => [x + 2.4, y]), 'rgba(30,18,10,0.2)', 3.4));
    shape(ctx, lg, null, edge, 0.5);
  }
}

// りんかく（blob の 点の 列）の 上の ふち・下の ふちを x の じゅんに とり出す（ふちの 毛 fuzz に わたす）。
// 下の ふちは yMax より 上の 点だけ（あしの ふちを ひろわない ため）
export function edgeOf(outline0, x0, x1, n, top = true, yMax = Infinity, yMin = -Infinity) {
  // blob の りんかくは まっすぐな ところの 点が すくない（間引いて ある）ので、まず 0.8 ごとに 点を おぎなう
  const outline = [];
  for (let i = 0; i < outline0.length; i++) {
    const a = outline0[i];
    const b = outline0[(i + 1) % outline0.length];
    const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
    for (let k = 0; k < m; k++) outline.push([a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]);
  }
  const out = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    let best = null;
    for (const [px, py] of outline) {
      if (Math.abs(px - x) > 1.2 || py > yMax || py < yMin) continue;
      if (best === null || (top ? py < best : py > best)) best = py;
    }
    // となりの 点から 大きく とぶ 点は すてる（あしの つけねで 反対がわの ふちを ひろうと、毛が たての すじに なる）
    if (best !== null && (!out.length || Math.abs(best - out[out.length - 1][1]) < 5)) out.push([x, best]);
  }
  return out;
}

// ネコ（ちゃトラの オス・真横・左むき・あるく）: あたまは 小さく まるい。あしは 体長に くらべ みじかめ、しっぽは 体長の 6わりほどで ゆるく 上へ。
// オレンジちゃに こい しま（ひたいの M字・ほおの しま・あしの しま・しっぽの わ）、あご・むね・あしさきは うすい クリーム。
// あかるい ところでは ひとみが たてに ほそい。長い ひげ。つめは しまって いる（あるく とき 出さない）
// 比率（はなから おしりまでを 100）: かたの 高さ 52、むねの ふかさ 26、あたまの 長さ 20、しっぽ 60
// あるく すがた: 手前の 前あしは 前へ、手前の うしろあしは うしろへ けりだす（むこうがわは その ぎゃく）
// v0.21.0 作りなおし: 点を 手で ならべた からだは あしが まっすぐな つつに なり かたく 見えたので、blob（draw.js）で 組む。
// むね（ふかい）・どう・こし の だえん、くびと しっぽの chain、あたまの 多角形、関節で まがる あし を とけあわせる。
// まえあしは かた → ひじ → 手くび → まるい 手、うしろあしは もも → ひざ（前）→ かかと（うしろへ とがる・高い 位置）→ 長い 足の こう → 足
const CAT = {
  body: [
    { e: [-27, -10, 13, 16.5, 0.15] }, // むね・かた（ふかい）
    { e: [2, -11, 30, 10.4], k: 9 }, // どう（おなかは 上がる）
    { e: [33, -12, 12.6, 12.6], k: 9 }, // こし・もも
    { e: [4, -20.6, 36, 4], k: 8 }, // せなか
    ...chain([[-28, -17, 10], [-35, -24, 8.6], [-41, -27, 7.6]], 6), // くび
    // あたま（HX・HY だけ ずらした 点。みみは とがる）
    { p: [[-33, -30], [-35.6, -34.6], [-37.4, -40], [-39.4, -46.4], [-42.2, -40], [-45, -36.6], [-48.6, -36.2], [-52, -34.2], [-54.8, -30.6], [-56.6, -27], [-56.4, -25], [-55.2, -23.4], [-55.6, -22], [-53.6, -19.6], [-49, -17.6], [-42, -19], [-36, -23]], k: 4 },
    // 手前の まえあし（前へ）: かた → ひじ → 手くび → 手
    ...chain([[-30, -4, 8], [-33, 7, 5.4], [-37, 16, 3.8], [-40, 24, 3], [-42.4, 27.8, 3.1]], 5),
    { e: [-43.6, 28.4, 4.4, 2.2], k: 2 },
    // 手前の うしろあし（うしろへ けりだす）: もも → ひざ → かかと → 足の こう → 足
    ...chain([[31, -6, 11], [27, 8, 5.8], [34, 14, 4.2], [41, 18.4, 2.9], [45, 27.4, 2.7]], 5),
    { e: [46.4, 28.4, 4.2, 2.2], k: 2 },
    // しっぽ（体長の 6わり。ゆるく 上へ）
    ...chain([[43, -16, 3.6], [51, -18.6, 3.3], [58.6, -25.6, 3.1], [63.2, -36, 2.9], [64.4, -48, 2.6], [62.4, -56.4, 2.2]], 3),
  ],
  // 手前の あしの 関節（ひじ・ひざより 下。かげと しまに 使う）
  front: [[-33, 7, 5.4], [-37, 16, 3.8], [-40, 24, 3], [-42.4, 27.8, 3.1]],
  hind: [[34, 14, 4.2], [41, 18.4, 2.9], [45, 27.4, 2.7]],
  tail: [[47, -17, 3.4], [51, -18.6, 3.3], [58.6, -25.6, 3.1], [63.2, -36, 2.9], [64.4, -48, 2.6], [62.4, -56.4, 2.2]],
  far: [
    ...chain([[-23, 0, 7], [-24, 9, 5], [-25, 21, 3], [-26.4, 27.8, 3]], 3),
    { e: [-26, 28.6, 4, 2.1], k: 2 },
    ...chain([[17, -2, 8], [14, 10, 5], [20, 19, 3], [21, 27.8, 2.7]], 3),
    { e: [21.8, 28.6, 4, 2.1], k: 2 },
  ],
};
const cat = {
  group: 'cat', level: 1, similar: ['tiger', 'leopard', 'fox'],
  box: [-68, -61, 68, 33],
  draw(ctx) {
    const edge = '#5a2c0e';
    const dark = 'rgba(146,62,14,0.8)';
    const cream = '#f9e6c4';
    ground(ctx, 0, 30.6, 54);
    // むこうがわの あし（前あしは からだの 下で 体重を ささえ、うしろあしは 前へ ふみだす）
    farLegs(ctx, blob(CAT.far, { all: true }), ['#a85a20', '#984e1a', '#d8b48a'], edge, -4, 31);
    // むこうがわの みみ
    shape(ctx, [[-33.6, -33], [-35.4, -45, 1], [-41, -35]], '#a85a20', edge, 0.5);
    const HX = 2;
    const HY = 5;
    const body = blob(CAT.body);
    const fdir = (x, y) => {
      if (x > 46 && y < -15) return -1.3; // しっぽ: 先へ
      if (y > 5 && x < -26) return PI / 2 + 0.3; // 前あし
      if (y > 6) return PI / 2 - 0.4; // うしろあし
      if (x < -38) return 0.3 + (y + 30) * 0.03; // あたま: うしろへ
      return 0.1 + (y + 10) * 0.014; // どう: うしろへ ながれ、下は すこし 下むき
    };
    coat(ctx, body, {
      stops: ['#f8c88c', '#e6984c', '#cf7a34', '#b86426'],
      light: [0.26, 0.1],
      pattern: () => {
        // せなかは こく、おなかへ むかって クリーム（毛の 色の グラデーション）
        ctx.fillStyle = lgrad(ctx, 0, -26, 0, 16, ['rgba(160,74,20,0.5)', 'rgba(160,74,20,0)', 'rgba(249,230,196,0)', 'rgba(249,230,196,0.7)', 'rgba(249,230,196,0)']);
        ctx.fillRect(-72, -62, 144, 94);
        // あご・のど・むね・あしさきの クリーム（さかいは ぼかす）
        for (const [k, a] of [[1.25, 0.35], [1, 1]]) {
          const c = [[-60, -29], [-55, -26.6], [-50, -23.4], [-45, -18], [-41.2, -8], [-38, 1], [-33, 6]];
          shape(ctx, [...c.map(([x, y]) => (x < -50 ? [x + HX, y + HY] : [x, y])), [-36, 8], [-44 + (1 - k) * 4, 4], [-48 + (1 - k) * 8, -10 + (1 - k) * 6], [-56 + (1 - k) * 6, -20 + (1 - k) * 4], [-61, -25]], `rgba(249,230,196,${a})`, null);
        }
        shape(ctx, ell(-43.4, 28.6, 5, 2.8, 14), cream, null);
        shape(ctx, ell(46.4, 28.6, 5, 2.8, 14), cream, null);
        // せなかの まんなかの こい 帯
        band(ctx, [[-31, -30.6], [-18, -26], [2, -23.4], [24, -24.2], [42, -21.6]], [2.4, 3.6, 4, 3.8, 2.6], 'rgba(150,62,14,0.62)');
        // わきの しま（せなかから おなかへ。長さ・むき・太さを 1本ずつ 変える。とちゅうで とぎれる・わかれる しまも）
        const xs = [-26, -19, -12.6, -6, 0.4, 7, 13.4, 19.6, 26, 32, 38];
        xs.forEach((x, i) => {
          const r = seeded(40 + i);
          const top = -24 + Math.abs(x) * -0.02;
          const len = 14 + r() * 8 - (x > 30 ? 4 : 0);
          const ang = PI / 2 - 0.12 - r() * 0.12 + (x > 24 ? -0.35 : 0);
          if (i % 4 === 2) {
            stripe(ctx, x, top, len * 0.5, ang, 2.2, dark, 70 + i);
            stripe(ctx, x + Math.cos(ang) * len * 0.62, top + Math.sin(ang) * len * 0.62, len * 0.35, ang, 1.8, dark, 90 + i);
          } else stripe(ctx, x, top, len, ang, 2.4 + r() * 0.8, dark, 70 + i);
        });
        // かたと ももの しま（すこし まるく まがる）
        stripe(ctx, -33, -16, 9, PI / 2 + 0.2, 1.8, dark, 101);
        stripe(ctx, 43, -14, 13, PI / 2 + 0.08, 2, dark, 102);
        // あしの しま（よこ）と しっぽの わ（関節の 列に そって）
        legBands(ctx, CAT.front, [0.12, 0.36, 0.6], dark, 2);
        legBands(ctx, [[29, 2, 8], ...CAT.hind], [0.18, 0.42, 0.66], dark, 2);
        legBands(ctx, CAT.tail, [0.1, 0.24, 0.38, 0.52, 0.66, 0.8], dark, 2.6);
        shape(ctx, ell(62.6, -56.6, 2.6, 2.6, 12), dark, null);
        legShade(ctx, CAT.front, 'rgba(110,44,8,0.2)');
        legShade(ctx, CAT.hind, 'rgba(110,44,8,0.2)');
        // あたま: ひたいの M字と ほおの しま
        ctx.save();
        ctx.translate(HX, HY);
        band(ctx, [[-50, -40.8], [-51, -37.4], [-50, -34.4]], [1.1, 0.9, 0.3], dark);
        band(ctx, [[-46.6, -41.2], [-47, -37.6], [-46.4, -34.6]], [1.1, 0.9, 0.3], dark);
        band(ctx, [[-43, -40.6], [-42.6, -36.6]], [1, 0.3], dark);
        band(ctx, [[-49, -30.4], [-43.8, -30.4], [-38.4, -28.4]], [1, 1.3, 0.3], dark);
        band(ctx, [[-48.6, -27.4], [-43, -26.4], [-38.6, -23.4]], [0.9, 1.2, 0.3], dark);
        band(ctx, [[-38, -36], [-34, -32], [-30, -29.6]], [1.2, 1.6, 0.4], dark);
        // あたまの まるみの 光
        ctx.fillStyle = rgrad(ctx, -50, -37, 9, ['rgba(255,236,200,0.42)', 'rgba(255,236,200,0)']);
        ctx.fillRect(-62, -50, 24, 26);
        ctx.restore();
        // かたと ももの ふくらみ（あしが からだから 生えて いる ように）
        ctx.fillStyle = rgrad(ctx, -24, -14, 12, ['rgba(255,230,190,0.2)', 'rgba(255,230,190,0)']);
        ctx.fillRect(-36, -26, 24, 24);
        ctx.fillStyle = rgrad(ctx, 34, -14, 12, ['rgba(255,230,190,0.2)', 'rgba(255,230,190,0)']);
        ctx.fillRect(22, -26, 24, 24);
      },
      furs: [
        { n: 750, len: 2.2, dir: fdir, color: 'rgba(255,228,184,0.42)', seed: 11, w: 0.28 },
        { n: 600, len: 2.1, dir: fdir, color: 'rgba(118,48,8,0.32)', seed: 12, w: 0.28 },
      ],
      vol: { dark: 0.12, wide: 3.2, light: 0.08 },
      edge,
    });
    ctx.save();
    ctx.translate(HX, HY);
    // みみの うちがわ（前を むく あなが 前の ふちに 見える）と 毛
    shape(ctx, [[-40.6, -47.4], [-42.8, -45], [-44.4, -41.8], [-42.4, -41.4]], '#e2a68e', null);
    for (const [a, b] of [[[-43.6, -42.6], [-41.2, -46.4]], [[-42.4, -41.8], [-40.6, -44.8]]]) stroke(ctx, [a, b], 'rgba(255,246,230,0.85)', 0.28);
    // はな・くち
    shape(ctx, [[-58.8, -32], [-57.6, -33], [-56.4, -32.2], [-57, -30.8], [-58.4, -30.6]], '#d98a86', 'rgba(90,30,20,0.6)', 0.3);
    stroke(ctx, [[-57.6, -30.6], [-57.4, -29], [-56, -27.8]], 'rgba(90,40,20,0.7)', 0.35);
    // 目（たてに ほそい ひとみ。こはく色〜みどり）
    mEye(ctx, -50.4, -35, 2.2, { iris: '#c8b84a', pupil: 'slit', pr: 0.6, lid: 'rgba(90,40,14,0.8)' });
    within(ctx, ell(-50.4, -35, 2.2, 2.2, 16), () => {
      ctx.fillStyle = rgrad(ctx, -50.4, -34.4, 2.3, ['rgba(130,170,60,0)', 'rgba(130,170,60,0.5)']);
      ctx.fillRect(-53, -38, 5, 6);
    });
    stroke(ctx, [[-53, -34.4], [-55, -33]], 'rgba(90,40,14,0.6)', 0.35); // 目がしら
    // ひげ（長い。ほおと 目の 上）
    whiskers(ctx, -54.6, -29.2, [[-13, -3.4, 0.6], [-14, 0.4, 0.4], [-12.6, 3.6, -0.2], [9.6, -3.6, 0.6], [10.6, 0.2, 0.4]], 'rgba(255,252,240,0.92)', 0.3);
    whiskers(ctx, -51.2, -38, [[-6, -6, 1], [-3, -7, 1]], 'rgba(255,252,240,0.8)', 0.25);
    for (const [x, y] of [[-55.6, -29.8], [-54, -30.2], [-54.8, -28.4], [-53.2, -28.8]]) disc(ctx, x, y, 0.3, 'rgba(120,60,30,0.6)');
    ctx.restore();
  },
};

// ライオン（オス・真横・左むき・あるく）: たてがみが あたまの まわりから むね・かたまで おおう（かおの まわりは きんいろ、外と 下は こげちゃ）。
// もようの ない きいろっぽい ちゃいろの からだ。しっぽの 先に くろい ふさ。まるい みみ。こはく色の 目（まるい ひとみ）。
// v0.21.1 作りなおし: 前の 絵は あしが 短く ずんぐりで 4本を そろえて つっ立ち、かおは まるい 玉に 小さな はな、たてがみは 花びらの ように
// ひろがって、こっけいに 見えた。直した こと:
// - 比率を 実物に: かたの 高さは からだの 長さの 6わり（あしは 長い）。むねは ふかく、おなかは 上がる
// - あるく すがた: ほねの 長さを 決めて 角度で あしを 組む（bones）。手前の まえあしは 前へ ふみ出し、手前の うしろあしは うしろへ けり、
//   むこうの 2本は からだの 下に あつまる。あたまは かたより すこし 低く 前へ
// - かお: 大きな ネコ科の ふかく 四角い 口先（はなから あごまで）、まっすぐな はなすじ、小さな 目
// - たてがみ: 花びらの ふさを やめ、かおの 前から うしろ・下へ ながれる 毛の かたまりに（ふちは ほそい 毛で ぼかす）
const LION = (() => {
  const G = 44;
  // v0.21.2: 強そうに。ネコ科の 大きな けものは まえあしが とても 太く、足が 大きい（えものを おさえる）。
  // かた・うで（ひじまで）は 太く、手くびで すこし しまり、足は はばひろく まるい
  const nearF = bones([-42, -12, 14], [[20, 16, 10.6], [23, -18, 7], [10, -4, 6.4]], G);
  const farF = bones([-37, -12, 13], [[20, 26, 10], [23, 12, 6.4], [10, 6, 6]], G);
  const nearH = bones([38, -16, 15.5], [[24, -10, 10.6], [26, 46, 6], [15, 20, 5.4]], G);
  const farH = bones([33, -16, 14.5], [[24, -36, 10], [26, 30, 5.6], [15, -18, 5]], G);
  // 足（ゆびは 前へ。大きく まるい）
  const paw = (J, len = 10, r = 5.4) => {
    const [x, y, rr] = J[J.length - 1];
    return { c: [x, y, rr, x - len, G - r, r], k: 2 };
  };
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [-27, -11, 23, 22] }, // むね（ふかく あつい）
      { e: [-30, -23, 15, 8], k: 8 }, // かたの もりあがり
      { e: [6, -13, 30, 15], k: 10 }, // どう
      { e: [36, -12, 17, 18], k: 10 }, // こし・しり
      { e: [4, -26, 40, 6], k: 8 }, // せなか
      ...chain([[-30, -22, 17], [-50, -26, 15]], 8), // くび（太い）
      ...chain(nearF, 5), paw(nearF),
      ...chain(nearH, 5), paw(nearH, 9.4, 5),
    ],
    far: [...chain(farF, 3), paw(farF), ...chain(farH, 3), paw(farH, 9.4, 5)],
  };
})();
const lion = {
  group: 'cat', level: 1, similar: ['tiger', 'leopard', 'cheetah'],
  box: [-96, -60, 80, 47],
  draw(ctx) {
    const edge = '#4a3018';
    const body = blob(LION.body);
    const far = blob(LION.far, { all: true });
    ground(ctx, 4, 44.6, 64);
    // しっぽ（ゆるく たれて 先が すこし 上がる。先に こげちゃの ふさ）
    const tail = snake([[48, -23], [57, -13], [61, 3], [62, 17], [65, 27], [70, 31]], [7, 5.4, 4.2, 3.6, 3.2, 3], 30);
    shape(ctx, tail.outline, lgrad(ctx, 50, -22, 68, 30, ['#d2ab6a', '#c49c5c', '#a8804a']), edge, 0.5);
    const tuft = [[68, 28.6], [72.4, 28], [76, 30.6], [77, 34], [73.6, 35.6], [69.6, 34.6], [67.6, 31.6]];
    shape(ctx, tuft, '#3a2414', null);
    fuzz(ctx, [...tuft, tuft[0]], () => 0.5, () => '#3a2414', 46, 3.4, 3301, 0.5);
    // むこうがわの あし
    farLegs(ctx, far, ['#8e6c3e', '#a5804c', '#b08a56'], edge, -10, 44);
    // からだ
    coat(ctx, body, {
      stops: ['#eed6a2', '#d6b070', '#ac844c'],
      light: [0.4, 0.18],
      pattern: () => {
        // おなか・あしの うちがわは あかるい
        ctx.fillStyle = vgrad(ctx, -10, 12, ['rgba(244,228,190,0)', 'rgba(244,228,190,0.5)', 'rgba(244,228,190,0)']);
        ctx.fillRect(-100, -10, 200, 22);
        legShade(ctx, LION.nearF.slice(1), 'rgba(60,40,24,0.16)');
        legShade(ctx, LION.nearH.slice(1), 'rgba(60,40,24,0.16)');
        // かた・うで・ももの 肉の もりあがり（光の あたる ふくらみと その 下の かげ）
        for (const [cx, cy, rr, a] of [[-36, -6, 11, 0.24], [-44, 12, 8, 0.2], [34, -10, 13, 0.22], [41, 8, 8, 0.18]]) {
          ctx.fillStyle = rgrad(ctx, cx, cy, rr, [`rgba(255,240,206,${a})`, 'rgba(255,240,206,0)']);
          ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
        }
        stroke(ctx, [[-36, 4], [-32, 10], [-33, 18]], 'rgba(90,60,28,0.12)', 3.4);
        stroke(ctx, [[45, -2], [48, 8], [46, 16]], 'rgba(90,60,28,0.12)', 3.4);

      },
      furs: [
        { n: 520, len: 1.9, dir: (x, y) => (y > 4 ? PI / 2 : 0.14), color: 'rgba(120,84,40,0.26)', seed: 3302 },
        { n: 300, len: 1.8, dir: (x, y) => (y > 4 ? PI / 2 : 0.14), color: 'rgba(255,244,214,0.3)', seed: 3303 },
      ],
      vol: { dark: 0.14, wide: 4, light: 0.06 },
      edge,
    });
    // 足の ゆびの すじ
    for (const J of [LION.nearF, LION.nearH]) {
      const [x] = J[J.length - 1];
      for (const dx of [-7.6, -5, -2.4]) stroke(ctx, [[x + dx, 40], [x + dx - 0.6, 43]], 'rgba(74,48,24,0.6)', 0.45);
    }
    // たてがみ（かおの 前から うしろ・下へ ながれる 毛の かたまり。むねの 下が いちばん 長い）
    // v0.21.2: 大きく あつく、かたを こえて うしろへ、むねの 下まで たれる（オスの たてがみは からだを 大きく 見せる）
    const mane = [[-62, -50], [-52, -57], [-39, -57], [-27, -51], [-17, -40], [-11, -26], [-10, -10], [-13, 5], [-19, 17], [-27, 26], [-37, 30], [-47, 27], [-55, 19], [-62, 8], [-68, -2], [-71, -10], [-66, -15], [-63, -26], [-64, -40]];
    const flow = (x, y) => Math.atan2(y + 34, x + 88);
    shape(ctx, mane, rgrad(ctx, -66, -26, 56, ['#d0a458', '#a8763c', '#764822', '#3e2410']), null);
    within(ctx, mane, () => {
      // 毛の かたまり（やわらかい こい たばと あかるい たばを かさねる）
      const r = seeded(3311);
      for (let k = 0; k < 70; k++) {
        const x = -70 + r() * 60;
        const y = -56 + r() * 84;
        const a = flow(x, y) + (r() - 0.5) * 0.5;
        lock(ctx, x, y, a, 8 + r() * 5, 1.8 + r() * 1.4, k % 3 ? 'rgba(66,38,16,0.3)' : 'rgba(236,200,130,0.3)', (r() - 0.5) * 0.9);
      }
    });
    furFlow(ctx, mane, 440, 4, flow, 'rgba(48,26,10,0.38)', 3304, 0.45, 0.8);
    furFlow(ctx, mane, 320, 3.8, flow, 'rgba(244,212,146,0.36)', 3305, 0.4, 0.8);
    volume(ctx, mane, { dark: 0.22, wide: 5, light: 0.04 });
    const ring = resample([...mane, mane[0]], 90);
    fuzz(ctx, ring, (i) => flow(ring[i][0], ring[i][1]), (t) => (t > 0.12 && t < 0.72 ? '#4a2c14' : '#8a5e30'), 260, 4, 3306, 0.5);
    // 手前の まえあし（たてがみより 手前。太い うでと 大きな 足を 見せる）。たてがみの すその 下から 出る:
    // うでは すその ぎざぎざの 線より 下だけ 描き、すその 毛を うでの 上に たらす（つけねの まるい こぶを 見せない）
    {
      const J = LION.nearF;
      const arm = blob([...chain(J.slice(0), 5), { c: [J[3][0], J[3][1], J[3][2], J[3][0] - 10, 44 - 5.4, 5.4], k: 2 }]);
      const y0 = J[1][1] + 4;
      const hem = [];
      for (let i = 0; i <= 16; i++) {
        const x = -60 + i * 2.4;
        hem.push([x, y0 + Math.sin(i * 1.9) * 1.6 + (x + 40) * 0.12]);
      }
      const below = [...hem, [-21.6, 46], [-60, 46]];
      within(ctx, below, () => {
        shape(ctx, arm, lgrad(ctx, -50, 0, -30, 44, ['#d8b476', '#c49c5e', '#a6804c']), null);
        within(ctx, arm, () => {
          furFlow(ctx, arm, 120, 1.8, PI / 2, 'rgba(120,84,40,0.28)', 3312, 0.3);
          furFlow(ctx, arm, 70, 1.8, PI / 2, 'rgba(255,244,214,0.3)', 3313, 0.3);
          legShade(ctx, J.slice(1), 'rgba(60,40,24,0.2)');
          ctx.fillStyle = vgrad(ctx, y0 - 2, y0 + 8, ['rgba(60,34,14,0.5)', 'rgba(60,34,14,0)']);
          ctx.fillRect(-60, y0 - 2, 40, 10);
        });
        volume(ctx, arm, { dark: 0.12, wide: 3, light: 0.04 });
        shape(ctx, arm, null, edge, 0.6);
      });
      const [px] = J[J.length - 1];
      for (const dx of [-9.6, -6.6, -3.6]) stroke(ctx, [[px + dx, 39.4], [px + dx - 0.6, 43.6]], 'rgba(74,48,24,0.6)', 0.5);
      // すその 毛（うでの 上に たれる こい 毛と あかるい 毛）
      fuzz(ctx, hem, () => PI / 2 + 0.2, (t) => (t * 7) % 1 < 0.3 ? '#a8763c' : '#4e2e14', 120, 5, 3314, 0.55);
    }
    // あたまは 1.22ばいに（ライオンの あたまは 大きい）。くびの つけね (-50, -28) を 中心に 大きく する
    ctx.save();
    ctx.translate(-50, -28);
    ctx.scale(1.32, 1.32);
    ctx.translate(50, 28);
    // あたま（ふかく 四角い 口先・まっすぐな はなすじ）。うしろは たてがみに うまるので ふちの 線は 前だけ
    const head = [[-82, -22], [-80.6, -26.6], [-74, -31], [-68, -35.6], [-62, -38.4], [-55, -39.6], [-49, -36], [-47, -26], [-50, -16], [-56, -11.6], [-64, -11], [-73, -11.4], [-78.6, -13.4], [-80, -17], [-81.4, -19.6]];
    shape(ctx, head, rgrad(ctx, -70, -32, 30, ['#f0d8a6', '#d8b274', '#b48a50']), null);
    within(ctx, head, () => {
      // 口の まわりと あごは 白っぽい、目の 下も あかるい
      shape(ctx, ell(-76.4, -18.4, 6.6, 4.8, 16, -0.1), 'rgba(252,244,226,0.8)', null);
      shape(ctx, ell(-73, -12.6, 6.4, 2.6, 14), 'rgba(252,244,226,0.85)', null);
      shape(ctx, ell(-68.4, -26.6, 3.6, 2, 12, 0.3), 'rgba(250,236,204,0.5)', null);
      // はなすじの 光と ほおの かげ
      stroke(ctx, [[-79, -27], [-73, -31], [-66, -35.6]], 'rgba(255,246,222,0.4)', 1.4);
      stroke(ctx, [[-60, -30], [-56, -22], [-58, -14]], 'rgba(110,72,32,0.09)', 5);
      furFlow(ctx, head, 150, 1.4, (x, y) => Math.atan2(y + 26, x + 86), 'rgba(120,84,40,0.25)', 3307, 0.26);
    });
    stroke(ctx, [head[9], head[10], head[11], head[12], head[13], head[14], head[0], head[1], head[2], head[3], head[4], head[5]], edge, 0.6);
    // たてがみの 毛が あたまの うしろ・ほおに かぶさる（つなぎめを 毛で ぼかす）
    const over = [[-57, -42], [-46, -40], [-45, -12], [-59, -9], [-56.6, -18], [-54.6, -29], [-57.6, -36]];
    furFlow(ctx, over, 170, 3.6, flow, 'rgba(72,42,18,0.5)', 3308, 0.42, 0.8);
    furFlow(ctx, over, 130, 3.4, flow, 'rgba(226,186,116,0.45)', 3309, 0.36, 0.8);
    // みみ（まるい。うしろは こい）
    const ear = ell(-54, -40.8, 4.2, 4.6, 16, -0.2);
    shape(ctx, ear, '#c49a5c', null);
    shape(ctx, ell(-54.6, -40.2, 2.5, 3, 12, -0.2), '#7a5230', null);
    stroke(ctx, [[-57.6, -38.6], [-57, -43.6], [-53.6, -45.4], [-50.4, -43], [-50, -39.4]], edge, 0.55);
    furFlow(ctx, [[-59, -39.6], [-49, -39.6], [-49, -35], [-59, -35]], 40, 4, flow, 'rgba(120,80,36,0.6)', 3310, 0.4, 0.4);
    // はな（くろっぽい）、口、目、ひげ
    shape(ctx, [[-82.4, -22.6], [-81, -26.6], [-77.4, -25.8], [-79.4, -21.4]], '#3a2420', 'rgba(30,16,12,0.8)', 0.4);
    stroke(ctx, [[-81.4, -25.4], [-79, -25]], 'rgba(255,220,210,0.4)', 0.5, false);
    stroke(ctx, [[-80.6, -21.6], [-80.6, -19.6]], 'rgba(50,28,14,0.8)', 0.5, false);
    // 口: まっすぐ（わらって 見えない ように 口の はしを 上げない）
    stroke(ctx, [[-81.4, -19.4], [-76, -18.6], [-70, -18.2], [-66.4, -18]], 'rgba(50,28,14,0.85)', 0.65);
    // 目: まゆの もりあがり（目の 上に かぶさる かげ）で 細く するどく。目がしらの くろい すじ
    shape(ctx, [[-71.6, -32.6], [-67.6, -34.6], [-63.4, -33.4], [-63.6, -31.6], [-67.6, -32.4], [-70.6, -31.2]], 'rgba(150,104,52,0.75)', null);
    mEye(ctx, -67.2, -30.4, 1.9, { iris: '#d49a2a', pupil: 'round', pr: 0.42, lid: null });
    shape(ctx, [[-70.2, -31.4], [-67.4, -32.8], [-64.4, -31.8], [-64.6, -30.2], [-67.2, -31.2], [-69.6, -30.2]], '#b48a50', null);
    stroke(ctx, [[-70.4, -30.6], [-67.4, -32], [-64.4, -31.2]], 'rgba(40,22,10,0.95)', 0.75);
    stroke(ctx, [[-69.6, -29.2], [-67.2, -28.6], [-65, -29.4]], 'rgba(40,22,10,0.6)', 0.4);
    stroke(ctx, [[-70.2, -29.6], [-72.6, -27], [-73.6, -24]], 'rgba(60,34,16,0.6)', 0.6);
    // はなすじの しわ（はなの 上の かげ）
    stroke(ctx, [[-76, -30.4], [-72, -32.4]], 'rgba(110,72,32,0.35)', 0.6);
    for (const [x, y] of [[-78, -20.6], [-76, -21], [-74, -21], [-77, -19], [-75, -19.2], [-73, -19.4]]) disc(ctx, x, y, 0.3, 'rgba(60,34,16,0.7)');
    whiskers(ctx, -76, -20, [[-11, -2.4, 0.6], [-11.6, 0.4, 0.2], [-10.6, 3, -0.4], [-8, 5, -0.6]]);
    ctx.restore();
  },
};

// トラ（オス・真横・左むき・あるく）: オレンジに くろい たての しま（せなかから おなかへ。2本に わかれる・とぎれる しまも あり、形は 1とうずつ ちがう）。
// あたま・あし・しっぽ（わ。先は くろ）にも しま。目の 上・ほお・あご・おなか・あしの うちがわは 白。みみの うら（外がわ）は くろく 白い まる。
// 大きく ふとい まえあし、ほおの まわりに 毛の ふさ。ライオンより からだが 長く ひくい
// v0.21.1 作りなおし（開発者の 指摘「こっけい」「ピンと 止まって いて ぎこちない」）:
// - 比率: かたの 高さ 76 は からだの 長さ（はな〜おしり 152）の 5わり。あしは 長く、まえあしは 太い。大きな 足
// - あるく すがた: ほねの 長さを 決めて 角度で あしを 組む（bones）。手前の まえあしは 前へ、手前の うしろあしは うしろへ けり、むこうの 2本は からだの 下。
//   あたまは かたより 低く 前へ のばす。せなかは かたと こしが すこし 高い ゆるい 波。しっぽは 下がって 先が 上へ まがる
// - かお: 大きな ネコ科の ふかく 四角い 口先（はなから あごまで）、まっすぐな はなすじ、ほおの 白い 毛の ふさ、小さな こはく色の 目
// - しま: からだの まるみに そって まがる（せなかから おなかへ、ももでは ななめ、あしでは よこ）。おなかから 上がる しまも まぜる

// からだの まるみに そう しま 1本。top → bot を つなぎ、bow だけ よこへ ふくらむ。f0〜f1 = その うちの 描く はんい、fork = 下で 2本に わかれる
export function ribStripe(ctx, top, bot, { bow = 0, w = 2, color, seed = 1, f0 = 0, f1 = 1, fork = false }) {
  const r = seeded(seed);
  const dx = bot[0] - top[0];
  const dy = bot[1] - top[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const at = (t, extra = 0) => {
    const o = bow * Math.sin(PI * t) + extra;
    return [top[0] + dx * t + nx * o, top[1] + dy * t + ny * o];
  };
  const n = 6;
  const sp = [];
  for (let k = 0; k <= n; k++) sp.push(at(f0 + ((f1 - f0) * k) / n, (r() - 0.5) * 0.9));
  // せなかから はじまる しまは 上が 太く、とちゅうの しまは 両はしが ほそい
  const ws = f0 <= 0.02 ? [0.9, 1, 0.95, 0.85, 0.65, 0.4, 0.08] : [0.1, 0.6, 1, 1, 0.8, 0.45, 0.08];
  band(ctx, sp, ws.map((v) => v * w), color, 16);
  if (fork) {
    const m = at(f0 + (f1 - f0) * 0.55);
    for (const s of [-1, 1]) band(ctx, [m, [m[0] + dx * 0.16 + nx * s * 2.2, m[1] + dy * 0.16 + ny * s * 2.2], [m[0] + dx * 0.32 + nx * s * 3, m[1] + dy * 0.32 + ny * s * 3]], [w * 0.7, w * 0.6, 0.1], color, 8);
  }
}

const TIGER = (() => {
  const G = 46;
  // v0.21.2: 強そうに。まえあしは とても 太く（ネコ科で いちばん 太い うで）、足は 大きい。うしろあしも ももを 太く
  const nearF = bones([-36, -6, 15], [[18, 14, 11.6], [22, -22, 7.8], [11, -6, 7]], G);
  const farF = bones([-31, -6, 14], [[18, 24, 11], [22, 8, 7.2], [11, 16, 6.4]], G);
  const nearH = bones([39, -10, 16.6], [[22, -8, 11.4], [25, 48, 6.4], [16, 28, 5.6]], G);
  const farH = bones([34, -10, 15.6], [[22, -38, 10.6], [25, 40, 6], [16, -15, 5.2]], G);
  // 大きく まるい 足（ゆびは 前へ）
  const paw = (J, len = 11, r = 5.6) => {
    const [x, y, rr] = J[J.length - 1];
    return { c: [x, y, rr, x - len, G - r, r], k: 2 };
  };
  // あたまは 大きい（くびの つけね HP を 中心に HS ばい。かおの 部品も draw で 同じだけ 大きく する）
  // v0.21.2: あたまを 大きく（1.14 → 1.26）、かたの 高さまで 上げる（HD）。あたまを 低く 下げると こそこそ して 弱く 見えた
  const HS = 1.26;
  const HP = [-58, -8];
  const HD = [-2, -8];
  const hp = ([x, y]) => [HP[0] + (x - HP[0]) * HS + HD[0], HP[1] + (y - HP[1]) * HS + HD[1]];
  const tail = [[52, -15, 4.4], [61, -8, 4], [67, 5, 3.7], [70, 19, 3.5], [74, 31, 3.4], [81, 36.4, 3.3], [88, 33.4, 3.1], [91, 27.4, 2.8]];
  return {
    G, nearF, farF, nearH, farH, tail, HS, HP, HD, hp,
    body: [
      { e: [-28, -8, 21, 20.5] }, // むね（ふかく あつい）
      { e: [6, -9, 32, 15.4], k: 11 }, // どう（長く あつい）
      { e: [38, -8, 17, 17.6], k: 11 }, // こし・しり
      { e: [-26, -22, 15, 7.6], k: 9 }, // かたの もりあがり（大きい）
      { e: [35, -20.4, 13, 6], k: 9 }, // こしの もりあがり
      ...chain([[-34, -13, 16.4], [-48, -14, 15], [-60, -15, 14]], 8), // くび（太く、かたの 高さへ）
      // あたま（ふかく 四角い 口先・まっすぐな はなすじ・ほおの 毛の ふさ）
      { p: [[-58, -22], [-66, -24.6], [-71.6, -24.6], [-76.4, -22.8], [-79.8, -20], [-82.6, -16.6], [-86, -14], [-89.6, -12.2], [-91.8, -10.4], [-92.6, -6.6], [-92, -3.2], [-91.2, -1], [-89.6, 2.6], [-86, 4.6], [-80, 5.6], [-73, 6.2], [-66, 8], [-61, 6.4], [-56, 2], [-54, -10]].map(hp), k: 4 },
      { p: [[-68.4, -22.6], [-68.2, -27.6], [-66.4, -30.6], [-64.6, -31.4], [-62.8, -30.4], [-61.2, -27.4], [-61, -22.6]].map(hp), k: 2 }, // 手前の みみ（まるみの ある さんかく）
      ...chain(nearF, 6), paw(nearF),
      ...chain(nearH, 6), paw(nearH, 8.6, 3.8),
      ...chain(tail, 3),
    ],
    far: [...chain(farF, 3), paw(farF, 8.6, 3.9), ...chain(farH, 3), paw(farH, 8.2, 3.6)],
  };
})();
const tiger = {
  group: 'cat', level: 1, similar: ['lion', 'leopard', 'cat'],
  box: [-107, -45, 95, 51],
  draw(ctx) {
    const edge = '#4a2408';
    const black = 'rgba(26,16,10,0.93)';
    const white = '#f8f2e6';
    const G = TIGER.G;
    const body = blob(TIGER.body);
    const far = blob(TIGER.far, { all: true });
    ground(ctx, 4, G + 0.6, 70);
    // あたまの 部品を 描く ときの 大きさ（TIGER.HS）
    const headScale = () => {
      ctx.translate(TIGER.HP[0] + TIGER.HD[0], TIGER.HP[1] + TIGER.HD[1]);
      ctx.scale(TIGER.HS, TIGER.HS);
      ctx.translate(-TIGER.HP[0], -TIGER.HP[1]);
    };
    // むこうがわの みみ
    ctx.save();
    headScale();
    shape(ctx, [[-62.6, -23], [-62.4, -27.6], [-60, -30.6], [-57.4, -28], [-57, -23.4]], '#b8621a', edge, 0.45);
    shape(ctx, [[-61.6, -24], [-61.4, -27.4], [-60, -29.2], [-58.4, -27.4], [-58.2, -24.2]], '#3a2214', null);
    ctx.restore();
    // むこうがわの あし（こい オレンジ。しまも ある）
    farLegs(ctx, far, ['#a85410', '#b8621a', '#c88a52'], edge, -6, G);
    for (const [lg, J] of [[far[0], TIGER.farF], [far[1], TIGER.farH]]) if (lg) within(ctx, lg, () => legBands(ctx, J.slice(1), [0.2, 0.45, 0.7], 'rgba(20,12,8,0.75)', 1.8));
    // せなか・おなかの 線（しまを まるみに そわせる ため）
    const topE = edgeOf(body, -40, 54, 47, true);
    const botE = edgeOf(body, -40, 54, 47, false, 12, -6);
    const yAt = (E, x) => {
      let best = E[0];
      for (const p of E) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p;
      return best[1];
    };
    const fdir = (x, y) => {
      if (x > 53) return PI / 2 - 0.3;
      if (y > 8) return PI / 2;
      if (x < -56) return 0.5;
      return 0.1 + (y + 6) * 0.012;
    };
    coat(ctx, body, {
      stops: ['#f8b862', '#ec9634', '#d87c22', '#b86014'],
      light: [0.3, 0.1],
      pattern: () => {
        // せなかは こく、わきは あかるい
        // （あたまを 上げたので 上から はじめる。はしが あると あたまに さかいめの 線が 出る）
        ctx.fillStyle = vgrad(ctx, -34, 6, ['rgba(168,72,8,0.42)', 'rgba(168,72,8,0)', 'rgba(255,206,130,0.16)', 'rgba(255,206,130,0)']);
        ctx.fillRect(-110, -60, 220, 66);
        // 白: おなか（まえあしと うしろあしの あいだ）。ふちを ぼかして 2だん
        const belly = botE.filter(([x]) => x > -22 && x < 27);
        for (const [h, a] of [[9, 0.4], [6, 0.9]]) shape(ctx, [...belly.map(([x, y]) => [x, y + 2]), ...belly.slice().reverse().map(([x, y], i, arr) => [x, y - h * Math.sin((PI * (i + 0.5)) / arr.length) ** 0.5])], `rgba(248,242,230,${a})`, null);
        // 白: のど・むねの 前
        shape(ctx, [[-74, 6], [-64, 9], [-54, 6], [-46, 12], [-42, 22], [-44, 8], [-50, 0], [-60, 1], [-70, 2]], 'rgba(248,242,230,0.8)', null);
        // どうの しま: せなかから おなかへ。まるみに そって まがり、長さ・太さ・形を 1本ずつ 変える
        const r = seeded(4401);
        let x = -30;
        let i = 0;
        while (x < 30) {
          const yt = yAt(topE, x) - 1;
          const yb = yAt(botE, x) - 3;
          const lean = -3 + r() * 2.4; // 下ほど あたまがわへ（かたでは 前へ ながれる）
          const kind = i % 5;
          const o = { color: black, seed: 4410 + i, w: 2 + r() * 1.3, bow: 1.6 + r() * 1.6 };
          if (kind === 0) ribStripe(ctx, [x, yt], [x + lean, yb], { ...o, f1: 0.86 });
          else if (kind === 1) ribStripe(ctx, [x, yt], [x + lean, yb], { ...o, f1: 0.62, fork: true });
          else if (kind === 2) {
            ribStripe(ctx, [x, yt], [x + lean, yb], { ...o, f1: 0.4 });
            ribStripe(ctx, [x + 1.6, yt], [x + lean + 1.6, yb], { ...o, f0: 0.5, f1: 0.95, w: o.w * 0.8, seed: 4450 + i });
          } else if (kind === 3) ribStripe(ctx, [x, yt], [x + lean, yb], { ...o, f1: 0.74, w: o.w * 1.15 });
          else {
            ribStripe(ctx, [x, yt], [x + lean, yb], { ...o, f1: 0.5, w: o.w * 0.8 });
            ribStripe(ctx, [x - 2.4, yt], [x + lean - 2.4, yb], { ...o, f0: 0.55, f1: 1, w: o.w * 0.9, seed: 4470 + i }); // おなかから 上がる しま
          }
          x += 4.6 + r() * 2.6;
          i++;
        }
        // かた: しまは すくなく ほそい（うでへ むかって 前下へ）
        ribStripe(ctx, [-36, -24], [-44, -4], { color: black, seed: 4491, w: 1.6, bow: 1.4, f1: 0.7 });
        ribStripe(ctx, [-42, -20], [-50, -2], { color: black, seed: 4492, w: 1.4, bow: 1.2, f0: 0.1, f1: 0.6 });
        // こし・もも: ななめに（しりから ひざの うしろへ まわりこむ）
        for (const [k, a, b] of [[0, [33, -25], [31, 4]], [1, [39, -24.6], [40, 6]], [2, [45, -22.6], [49, 8]], [3, [50, -18.6], [55, 6]]]) {
          ribStripe(ctx, a, b, { color: black, seed: 4500 + k, w: 2.2 - (k > 3 ? 0.5 : 0), bow: k > 3 ? 1 : -2.2, f1: k % 2 ? 0.8 : 0.94, fork: k === 1 });
        }
        // あしの しま（よこ）と しっぽの わ（先は くろ）
        const half = (J, t, side, w, len = 1.1) => {
          const [a, b] = [J[0], J[1]];
          const x = a[0] + (b[0] - a[0]) * t;
          const y = a[1] + (b[1] - a[1]) * t;
          const rr = a[2] + (b[2] - a[2]) * t;
          band(ctx, [[x + side * rr * 1.2, y - 1.2], [x + side * rr * 0.4, y], [x + side * rr * (0.4 - len), y + 1.4]], [w, w * 0.9, 0.1], black, 8);
        };
        const FA = TIGER.nearF.slice(1, 3); // ひじ → 手くび
        half(FA, 0.12, 1, 1.9, 1);
        half(FA, 0.42, 1, 1.7, 1.5);
        half(FA, 0.74, 1, 1.5, 0.9);
        half(FA, 0.58, -1, 1.2, 0.6);
        const SH = TIGER.nearH.slice(1, 3); // ひざ → かかと
        half(SH, 0.2, 1, 2, 1.5);
        half(SH, 0.5, 1, 1.8, 1.1);
        half(SH, 0.8, 1, 1.7, 1.5);
        half(SH, 0.36, -1, 1.4, 0.7);
        const MT = TIGER.nearH.slice(2, 4); // かかと → 足
        half(MT, 0.3, 1, 1.5, 1.4);
        half(MT, 0.62, 1, 1.4, 0.9);
        legBands(ctx, TIGER.tail, [0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.85], black, 2.6);
        shape(ctx, ell(90.4, 28.8, 4.4, 5.4, 12), black, null);
        // あしの まるみ（うらがわの かげ）と、かた・ももの ふくらみ
        legShade(ctx, TIGER.nearF.slice(1), 'rgba(90,36,6,0.14)');
        legShade(ctx, TIGER.nearH.slice(1), 'rgba(90,36,6,0.14)');
        for (const [cx, cy, rr] of [[-30, -12, 15], [39, -10, 15]]) {
          ctx.fillStyle = rgrad(ctx, cx, cy, rr, ['rgba(255,220,160,0.2)', 'rgba(255,220,160,0)']);
          ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
        }
        // ---- かお ----
        ctx.save();
        headScale();
        // 白: 上くちびるの ふくらみ・あご・ほお・目の 上。目の 下は あかるい
        shape(ctx, ell(-86, -3.8, 6.4, 5, 16, -0.2), white, null);
        shape(ctx, [[-91, -1.6], [-85, 0.6], [-79, 1], [-75, 3], [-74, 7], [-82, 6.6], [-87.6, 5.2], [-90, 2.4]], white, null);
        shape(ctx, [[-76, -6], [-70, -8], [-64, -5], [-60, 2], [-60, 8], [-67, 9.6], [-74, 7], [-76.6, 1]], 'rgba(248,242,230,0.92)', null);
        shape(ctx, ell(-76.6, -19.8, 3, 1.5, 12, -0.6), white, null);
        shape(ctx, ell(-79, -11.6, 3.4, 1.7, 12, 0.5), 'rgba(255,236,204,0.7)', null);
        // はなすじの 光
        stroke(ctx, [[-80, -19], [-84, -15.6], [-90, -12.4]], 'rgba(255,226,170,0.5)', 1.8);
        // ひたいの しま（みじかい）
        for (const [k, a, b] of [[0, [-69.6, -25], [-70.6, -20]], [1, [-73.6, -24.4], [-74, -21.6]], [2, [-66, -21], [-68.4, -16.6]], [3, [-62.4, -20], [-63.6, -14.6]]]) ribStripe(ctx, a, b, { color: black, seed: 4520 + k, w: 1.3, bow: 0.5 });
        // ほおの しま（目の うしろから 下うしろへ まがる 3本）と、くびの しま
        band(ctx, [[-73.6, -15.4], [-69, -13.6], [-65, -10], [-63, -6]], [0.4, 1.5, 1.3, 0.2], black);
        band(ctx, [[-73, -10], [-69, -8], [-66, -4], [-65, 1]], [0.4, 1.4, 1.2, 0.2], black);
        band(ctx, [[-72, -4.6], [-69.4, -1], [-68.4, 4]], [0.3, 1.2, 0.2], black);
        ctx.restore();
        ribStripe(ctx, [-55, -20.6], [-58, 2], { color: black, seed: 4531, w: 2, bow: -2, f1: 0.8 });
        ribStripe(ctx, [-48, -21.6], [-50, 3], { color: black, seed: 4532, w: 2, bow: -2, f1: 0.6, fork: true });
        ribStripe(ctx, [-42, -22.6], [-46, 4], { color: black, seed: 4533, w: 1.8, bow: -1.6, f0: 0.08, f1: 0.5 });
      },
      furs: [
        { n: 760, len: 2.2, dir: fdir, color: 'rgba(255,234,196,0.34)', seed: 4402 },
        { n: 520, len: 2.2, dir: fdir, color: 'rgba(110,44,6,0.26)', seed: 4403 },
      ],
      vol: { dark: 0.13, wide: 4, light: 0.07 },
      edge,
    });
    ctx.save();
    headScale();
    // ほおの 白い 毛の ふさ（ふちから うしろ下へ ながれる みじかい 毛）
    fuzz(ctx, [[-70, 7], [-66, 8], [-62, 7], [-58.6, 4.4], [-56.6, 1]], () => 0.7, () => 'rgba(244,238,226,0.95)', 28, 2, 4404, 0.45);
    // 手前の みみ（うらは くろく、まんなかに 白い まる）
    // （みみの うらは くろく、ふちは オレンジの 毛。くろい ところを ふちより 小さく して 目に 見えない ように）
    shape(ctx, [[-67, -23.4], [-66.8, -27.4], [-65.6, -29.4], [-64.4, -29.8], [-63.2, -29], [-62.2, -27], [-62.2, -23.6]], '#1e140e', null);
    shape(ctx, ell(-64.6, -26.6, 0.7, 1.3, 10), white, null);
    stroke(ctx, [[-68.4, -23.4], [-68.2, -27.6], [-66.4, -30.6], [-64.6, -31.4], [-62.8, -30.4], [-61.2, -27.4], [-61, -23.4]], 'rgba(74,36,8,0.85)', 0.45);
    // はな（ピンク）・口（口の はしは すこし 下がる）
    shape(ctx, [[-92.6, -10], [-90.4, -12], [-87.4, -11], [-88.2, -7.6], [-91.6, -6.6]], '#d88c80', 'rgba(50,24,14,0.85)', 0.45);
    stroke(ctx, [[-91.2, -6.4], [-91, -3.6]], 'rgba(40,20,10,0.85)', 0.5, false);
    stroke(ctx, [[-91.6, -1.8], [-87, -0.4], [-81, -0.6], [-77.6, 0.6], [-76, 2.6]], 'rgba(40,20,10,0.88)', 0.6);
    for (const [x, y] of [[-88, -5.4], [-85.6, -5.8], [-83.2, -5.6], [-87, -3.4], [-84.6, -3.6], [-82.2, -3.4]]) disc(ctx, x, y, 0.34, 'rgba(50,30,20,0.75)');
    // 目（小さな こはく色。くろい ふち、目がしらから 下へ くろい すじ）
    // まゆの もりあがり（目の 上に かぶさる）で 目を 細く するどく
    shape(ctx, [[-81, -18], [-77.4, -20], [-73.4, -18.8], [-73.6, -17], [-77.4, -17.8], [-80.4, -16.6]], '#e08a2e', null);
    mEye(ctx, -77.4, -15.8, 1.9, { iris: '#d8a030', pupil: 'round', pr: 0.42, lid: null });
    shape(ctx, [[-80, -16.6], [-77.4, -18.2], [-74.4, -17.2], [-74.6, -15.6], [-77.4, -16.6], [-79.6, -15.6]], '#ec9634', null);
    stroke(ctx, [[-80.2, -16], [-77.4, -17.4], [-74.4, -16.6]], 'rgba(24,14,8,0.95)', 0.75);
    stroke(ctx, [[-79.6, -14.6], [-77.4, -14], [-75.2, -14.8]], 'rgba(24,14,8,0.6)', 0.4);
    stroke(ctx, [[-79.2, -15], [-81.2, -13], [-82, -11]], 'rgba(30,16,8,0.75)', 0.55);
    // ひげ
    whiskers(ctx, -85, -4.2, [[-9, -2.6, 0.5], [-10, 0.2, 0.3], [-9, 3, -0.3], [-7, 5, -0.5]], 'rgba(255,252,240,0.92)', 0.3);
    ctx.restore();
    // 足の ゆびの すじ
    for (const J of [TIGER.nearF, TIGER.nearH]) {
      const [x] = J[J.length - 1];
      for (const dx of [-8.6, -5.8, -3]) stroke(ctx, [[x + dx, G - 4], [x + dx - 0.6, G - 0.8]], 'rgba(74,36,8,0.6)', 0.45);
    }
  },
};

// イヌ（しばいぬの オス・真横・左むき・立つ）: 赤しば（こい きつね色）。うらじろ（ほお・くちの まわり・のど・むね・おなか・あしの うちがわ・しっぽの うらが 白）。
// たった さんかくの みみ（すこし 前へ かたむく）、せなかに のる くるりと まいた しっぽ（まきお）、目の 上の 白い 点、くろい はな。
// がっしりした からだ。せの 高さと からだの 長さは 10：11
// 比率（せの 高さを 100）: からだの 長さ 110、むねの ふかさ 45、あたまの 長さ 40（はなすじ 16）
// v0.21.0 作りなおし: からだと あしを blob（draw.js）で 組む。がっしり みじかめ: あしを 太く、くびも 太く、むねを ふかく
const DOG = {
  body: [
    { e: [-42, -12, 15, 21, 0.06] }, // むね・かた（ふかい）
    { e: [-6, -12, 31, 14.6], k: 10 }, // どう
    { e: [27, -12, 12.6, 15], k: 10 }, // こし・もも
    { e: [-8, -27, 38, 4], k: 8 }, // せなか
    ...chain([[-40, -28, 12.6], [-46, -38, 10.6], [-49, -43, 9.6]], 6), // くび（太い）
    // あたま（HX・HY だけ ずらした 点。みみは とがる）
    { p: [[-44, -43], [-48.6, -50], [-51.6, -57.6], [-53.2, -66.4], [-57, -57.6], [-59.6, -52.4], [-62.6, -51], [-66.4, -46.6], [-71.4, -42.6], [-76.4, -40.4], [-76.6, -37.6], [-75.4, -35.6], [-72.6, -33.4], [-67.4, -31.2], [-61, -29], [-56, -26], [-46, -30]], k: 4 },
    // 手前の まえあし（まっすぐ 立つ。太い）
    ...chain([[-44, -6, 11], [-45, 8, 7.8], [-45.6, 24, 5.8], [-46, 36, 4.8], [-46.4, 41.4, 5]], 5),
    { e: [-47.4, 42.4, 6.6, 2.8], k: 3 },
    // 手前の うしろあし: もも → ひざ（前）→ かかと（うしろ・高い 位置）→ 足の こう → 足
    ...chain([[26, -6, 13], [17, 12, 8.4], [25, 25, 5.6], [28.6, 30, 4.4], [27.4, 41.4, 4.4]], 5),
    { e: [26.2, 42.4, 6.2, 2.8], k: 3 },
  ],
  front: [[-45, 8, 7.8], [-45.6, 24, 5.8], [-46, 36, 4.8], [-46.4, 41.4, 5]],
  hind: [[25, 25, 5.6], [28.6, 30, 4.4], [27.4, 41.4, 4.4]],
  far: [
    ...chain([[-31, -2, 8], [-31, 10, 6.4], [-31.4, 24, 5], [-31.8, 36, 4.4], [-32.2, 41.4, 4.6]], 3),
    { e: [-33, 42.4, 6, 2.6], k: 2 },
    ...chain([[14, -2, 10], [8, 12, 7], [15, 25, 5], [17.6, 30, 4], [16.8, 41.4, 4]], 3),
    { e: [15.6, 42.4, 5.8, 2.6], k: 2 },
  ],
};
const dog = {
  group: 'dog', level: 1, similar: ['wolf', 'fox', 'raccoonDog'],
  box: [-82, -68, 44, 47],
  draw(ctx) {
    const edge = '#5a2c0c';
    const white = '#f8f0e2';
    ground(ctx, -8, 45.2, 50);
    // むこうがわの あし
    farLegs(ctx, blob(DOG.far, { all: true }), ['#a85a20', '#9a5020', '#d8c6aa'], edge, -4, 46);
    // むこうがわの みみ
    shape(ctx, [[-45, -50], [-46.4, -65, 1], [-54.4, -53]], '#9a5020', edge, 0.5);
    // あたまは HX・HY だけ ずらして 描く（顔の 部品も 同じ だけ ずらす）
    const HX = 4;
    const HY = 6;
    const body = blob(DOG.body);
    const fdir = (x, y) => {
      if (y > 4 && x < -36) return PI / 2;
      if (y > 4) return PI / 2 - (x > 10 ? 0.25 : 0);
      if (x < -50) return 0.4 + (y + 50) * 0.02;
      return 0.18 + (y + 10) * 0.01;
    };
    coat(ctx, body, {
      stops: ['#f0aa62', '#dc8a40', '#c87430', '#ae5e22'],
      light: [0.24, 0.1],
      pattern: () => {
        // せなかは くろい 毛先が まじって こい（ごま）
        ctx.fillStyle = lgrad(ctx, 0, -36, 0, 0, ['rgba(120,50,12,0.5)', 'rgba(120,50,12,0)']);
        ctx.fillRect(-90, -80, 140, 130);
        // うらじろ（ぼかした さかいで 2だん）
        const urajiro = [
          [[-77, -36], [-72, -35], [-67, -36], [-62, -38.6], [-57, -37], [-54, -30], [-53, -20], [-51, -10], [-46, 2], [-38, 8.6], [-28, 10], [-12, 8], [0, 5.4], [10, 6], [14, 14], [8, 11], [-10, 12.6], [-38, 13], [-44, 10], [-50, 0], [-54, -12], [-56, -24], [-62, -28], [-72, -31], [-77, -34]],
        ];
        for (const [k, a] of [[1.12, 0.35], [1, 0.95]]) for (const u of urajiro) {
          const [ux, uy] = [u.reduce((s, p) => s + p[0], 0) / u.length, u.reduce((s, p) => s + p[1], 0) / u.length];
          shape(ctx, u.map(([x, y]) => [ux + (x - ux) * k, uy + (y - uy) * k]), `rgba(248,240,226,${a})`, null);
        }
        // あしの うしろがわ（うちがわ）と あしさきの 白
        stroke(ctx, DOG.front.map(([x, y, r]) => [x + r * 0.5, y]), 'rgba(248,240,226,0.85)', 4.6);
        stroke(ctx, [[17, 14], [22, 22], ...DOG.hind.slice(1)].map(([x, y]) => [x - 2, y]), 'rgba(248,240,226,0.7)', 3.4);
        shape(ctx, ell(-47.4, 42.2, 7, 3.4, 14), 'rgba(248,240,226,0.9)', null);
        shape(ctx, ell(26.2, 42.2, 6.6, 3.4, 14), 'rgba(248,240,226,0.9)', null);
        legShade(ctx, DOG.front, 'rgba(90,40,10,0.16)');
        legShade(ctx, DOG.hind, 'rgba(90,40,10,0.16)');
        // 目の 上の 白い 点（まろまゆ）
        shape(ctx, ell(-62.6, -47.4, 2, 1.2, 12, -0.3), 'rgba(250,240,224,0.9)', null);
        // あたまの まるみの 光、かたと ももの ふくらみ
        ctx.fillStyle = rgrad(ctx, -60, -48, 12, ['rgba(255,226,180,0.38)', 'rgba(255,226,180,0)']);
        ctx.fillRect(-76, -64, 32, 32);
        ctx.fillStyle = rgrad(ctx, -40, -18, 14, ['rgba(255,220,170,0.22)', 'rgba(255,220,170,0)']);
        ctx.fillRect(-56, -34, 32, 32);
        ctx.fillStyle = rgrad(ctx, 24, -12, 14, ['rgba(255,220,170,0.22)', 'rgba(255,220,170,0)']);
        ctx.fillRect(8, -28, 32, 32);
        ctx.fillStyle = rgrad(ctx, 14, 6, 10, ['rgba(80,30,6,0.18)', 'rgba(80,30,6,0)']);
        ctx.fillRect(2, -6, 24, 24);
        // あしさきの ゆびの すじ
        for (const x of [-50.6, -47.4, -44.2]) stroke(ctx, [[x, 42.4], [x + 0.4, 45]], 'rgba(120,90,60,0.5)', 0.4);
        for (const x of [23, 26.2, 29.2]) stroke(ctx, [[x, 42.4], [x + 0.4, 45]], 'rgba(120,90,60,0.5)', 0.4);
      },
      furs: [
        { n: 700, len: 2.4, dir: fdir, color: 'rgba(255,232,196,0.38)', seed: 41 },
        { n: 520, len: 2.4, dir: fdir, color: 'rgba(90,34,6,0.3)', seed: 42 },
      ],
      vol: { dark: 0.12, wide: 3.6, light: 0.08 },
      edge,
    });
    ctx.save();
    ctx.translate(HX, HY);
    // みみの うちがわ（前の ふちに 白い 毛）
    shape(ctx, [[-57, -69.6], [-59.6, -64], [-62, -59.6], [-58.6, -59.6]], '#e8b896', null);
    for (const [a, b] of [[[-60.6, -60.6], [-57.6, -66.6]], [[-59, -60], [-56.8, -64.6]]]) stroke(ctx, [a, b], 'rgba(255,248,236,0.9)', 0.35);
    ctx.restore();
    // しっぽ（せなかに のる まきお。うらは 白）。つけねは からだに しずめる
    const T = snake([[30, -25], [33.6, -33], [32, -41], [25.4, -45.6], [18, -44.6], [14, -39], [16, -33.4], [21, -32.6]], [8.4, 9, 9, 8.6, 8, 7, 5.6, 3.4], 40);
    shape(ctx, T.outline, rgrad(ctx, 24, -45, 16, ['#f0aa62', '#d07c34', '#b05e20']), null);
    within(ctx, T.outline, () => {
      // 内がわ（ひょうめんの うら）の 白
      shape(ctx, [...T.down.slice(6), ...T.c.slice(6).reverse().map(([x, y], i) => [x, y])], 'rgba(248,240,226,0.9)', null);
      furFlow(ctx, T.outline, 260, 3, (x, y) => Math.atan2(y + 38, x - 23) + PI / 2 + 0.6, 'rgba(90,34,6,0.3)', 43, 0.3);
      furFlow(ctx, T.outline, 200, 3, (x, y) => Math.atan2(y + 38, x - 23) + PI / 2 + 0.6, 'rgba(255,236,206,0.4)', 44, 0.3);
    });
    volume(ctx, T.outline, { dark: 0.12, wide: 2.4 });
    stroke(ctx, [...T.up.slice(6), T.outline[T.up.length + 1], ...T.down.slice(10).reverse()], edge, 0.55);
    // はな・くち・目・ひげ（あたまと いっしょに ずらす）
    ctx.save();
    ctx.translate(HX, HY);
    shape(ctx, [[-81, -46.8], [-79.4, -49], [-76.8, -48.6], [-76.6, -45.4], [-79, -44.2]], '#1c1410', null);
    disc(ctx, -78.8, -47.8, 0.6, 'rgba(255,255,255,0.4)');
    stroke(ctx, [[-79.2, -44], [-78.6, -41.8], [-76, -39.8], [-71, -39.4]], 'rgba(30,16,8,0.85)', 0.55);
    // 目（こい ちゃいろ・三角に ちかい 形。目の ふちは くろ）
    mEye(ctx, -67, -50.4, 1.9, { iris: '#3a200e', pupil: 'round', pr: 0.55, lid: 'rgba(30,14,6,0.9)' });
    stroke(ctx, [[-69, -49.6], [-71.4, -48.4]], 'rgba(30,14,6,0.85)', 0.5);
    // ひげ
    whiskers(ctx, -75, -42.6, [[-9, -2, 0.3], [-9.6, 1, 0.2]], 'rgba(40,20,10,0.6)', 0.25);
    ctx.restore();
  },
};

// アカギツネ（真横・左むき・小走り）: 赤みの つよい オレンジちゃ。ほお・のど・むねは 白。みみの うらと あしの 先は くろ（くつした）。
// 太く 長い しっぽ（先が 白）、ほそく 長い 口先、たて長の ひとみ（こはく色）。しばいぬより あしが ほそく 長く、しっぽが ふさふさで 太い
// v0.21.1 作りなおし（開発者の 指摘「ピンと 止まって いて ぎこちない」）:
// - 小走り（トロット）: ほねの 長さを 決めて 角度で あしを 組む（bones）。手前の まえあしと むこうの うしろあしが 前へ、
//   むこうの まえあしと 手前の うしろあしが うしろへ。ほそく 長い あし（かたの 高さは からだの 長さの 5.5わり）
// - あたまは すこし 下げて 前へ（あたまの 形と かおの 部品は くびの 先を 中心に まわして 描く）
// - ふさふさの しっぽは からだの うしろへ ほぼ 水平に ながれる
const FOX = (() => {
  const G = 38;
  const nearF = bones([-25, -2, 7], [[13, 10, 4.2], [20, -30, 2.7], [10, -30, 2.3]], G);
  const farF = bones([-21, -2, 6.4], [[13, 30, 4.2], [20, 18, 2.8], [10, 40, 2.4]], G);
  const nearH = bones([25, -5, 9.6], [[14, 20, 5], [18, 40, 2.9], [15, 13, 2.3]], G);
  const farH = bones([21, -5, 9], [[14, -35, 5], [18, 10, 3], [15, -30, 2.4]], G);
  const paw = (J, len = 5, r = 2.1) => {
    const [x, y, rr] = J[J.length - 1];
    return { c: [x, y, rr, x - len, G - r, r], k: 1.5 };
  };
  // あたまの 向き: もとの 形（まっすぐ 前を 見る）を P0 を 中心に TH だけ まわし、MV だけ うごかす
  const P0 = [-42, -24];
  const TH = -0.16;
  const MV = [-3, 3];
  const ht = ([x, y]) => {
    const dx = x - P0[0];
    const dy = y - P0[1];
    return [P0[0] + MV[0] + dx * Math.cos(TH) - dy * Math.sin(TH), P0[1] + MV[1] + dx * Math.sin(TH) + dy * Math.cos(TH)];
  };
  return {
    G, nearF, farF, nearH, farH, P0, TH, MV, ht,
    body: [
      { e: [-24, -7, 12, 14] }, // むね（ふかい）
      { e: [2, -9, 26, 9.6], k: 9 }, // どう（おなかは 上がる）
      { e: [25, -9, 11.4, 11.6], k: 9 }, // こし
      { e: [2, -18, 28, 3], k: 7 }, // せなか
      ...chain([[-26, -14, 9], [-36, -19, 7.6], [-43, -21, 6.8]], 5), // くび（前へ）
      // あたま（大きく とがった みみ・ほそく 長い 口先）
      { p: [[-40, -28], [-43.4, -34.4], [-45.4, -41.4], [-46.6, -49], [-50.6, -40.4], [-53.4, -35.2], [-55.6, -33.6], [-58, -30], [-62.4, -25.6], [-66.4, -22.6], [-66.2, -20.8], [-64.4, -19.6], [-60, -18.4], [-55, -16.8], [-50.4, -14.6], [-44, -18]].map(ht), k: 4 },
      ...chain(nearF, 4), paw(nearF),
      ...chain(nearH, 4), paw(nearH, 4.8, 2),
    ],
    far: [...chain(farF, 3), paw(farF, 4.8, 2), ...chain(farH, 3), paw(farH, 4.6, 1.9)],
  };
})();
const fox = {
  group: 'dog', level: 2, similar: ['dog', 'wolf', 'raccoonDog'],
  box: [-76, -47, 100, 41],
  draw(ctx) {
    const edge = '#4a2008';
    const black = '#241812';
    const G = FOX.G;
    const body = blob(FOX.body);
    const far = blob(FOX.far, { all: true });
    ground(ctx, 2, G + 0.5, 52);
    // かおの 部品は 点を 1つずつ あたまの 向きへ まわす（テストの にせキャンバスは rotate を 知らない ため）
    const ht = FOX.ht;
    const F = (pts) => pts.map((p) => (p[2] ? [...ht(p), 1] : ht(p)));
    // むこうがわの あし（ほそく 長い。先は くろ）と みみ（うらは くろ）
    farLegs(ctx, far, ['#a04a18', '#7a3a16', '#1c1410', '#1c1410'], edge, -4, G);
    shape(ctx, F([[-40.6, -33], [-41, -47.6, 1], [-48.4, -36.4]]), '#2a1a12', edge, 0.5);
    // しっぽ（からだの うしろへ ほぼ 水平に ながれる。つけねは おしりの 下に かくれる）。ふさふさの ふちは はみ出す 毛で 作る
    const T = snake([[30, -12], [44, -14.6], [58, -13.6], [72, -10.6], [85, -7], [95, -4.6]], [7, 12, 15.6, 16.6, 14, 6.4], 36);
    shape(ctx, T.outline, lgrad(ctx, 30, -14, 96, -8, ['#b85a20', '#cc6a2a', '#b86026', '#9a5a3c']), null);
    within(ctx, T.outline, () => {
      // しっぽの 下がわは はいいろっぽく、先は 白
      shape(ctx, [...T.down, ...T.c.slice().reverse()], 'rgba(170,150,130,0.35)', null);
      ctx.fillStyle = rgrad(ctx, 96, -4.6, 15, ['#f8f2ea', '#f8f2ea', 'rgba(248,242,234,0)']);
      ctx.fillRect(78, -24, 24, 38);
      // まんなかの くろっぽい 毛先
      stroke(ctx, T.c.slice(4, 26).map(([x, y]) => [x, y - 2]), 'rgba(60,24,8,0.2)', 4.4);
      furFlow(ctx, T.outline, 420, 4, 0.1, 'rgba(255,214,170,0.4)', 52, 0.3);
      furFlow(ctx, T.outline, 360, 4, 0.1, 'rgba(80,30,8,0.32)', 53, 0.3);
    });
    volume(ctx, T.outline, { dark: 0.14, wide: 3 });
    const alongAt = (i) => {
      const p = T.c[Math.max(0, i - 1)];
      const q = T.c[Math.min(T.c.length - 1, i + 1)];
      return Math.atan2(q[1] - p[1], q[0] - p[0]);
    };
    const n = T.c.length;
    const ucol = (t) => (t > 0.84 ? 'rgba(248,242,234,0.9)' : t > 0.74 ? 'rgba(220,190,160,0.85)' : t < 0.12 ? 'rgba(150,64,24,0)' : 'rgba(176,84,32,0.85)');
    const dcol = (t) => (t > 0.84 ? 'rgba(248,242,234,0.9)' : t > 0.74 ? 'rgba(200,180,160,0.8)' : t < 0.12 ? 'rgba(150,130,110,0)' : 'rgba(150,120,100,0.7)');
    fuzz(ctx, T.up.slice(3), (i) => alongAt(i + 3) - 0.6, ucol, 520, 4.4, 56, 0.5);
    fuzz(ctx, T.down.slice(3), (i) => alongAt(i + 3) + 0.6, dcol, 420, 4.2, 57, 0.5);
    fuzz(ctx, T.up.slice(3), (i) => alongAt(i + 3) - 0.5, (t) => (t > 0.84 || t < 0.12 ? 'rgba(0,0,0,0)' : 'rgba(90,34,10,0.45)'), 200, 3.6, 58, 0.4);
    fuzz(ctx, [T.up[n - 3], T.outline[n + 1], T.down[n - 3]], () => 0.1, () => 'rgba(250,246,240,0.95)', 60, 4, 59, 0.5);
    const fdir = (x, y) => {
      if (y > 4) return PI / 2;
      if (x < -44) return 0.3;
      return 0.15 + (y + 6) * 0.012;
    };
    coat(ctx, body, {
      stops: ['#ec9a58', '#d8722e', '#c25e22', '#a24c1a'],
      light: [0.24, 0.1],
      pattern: () => {
        // せなかは こい
        ctx.fillStyle = vgrad(ctx, -24, 2, ['rgba(130,50,12,0.42)', 'rgba(130,50,12,0)']);
        ctx.fillRect(-90, -24, 200, 26);
        // 白: くちびる・ほお・のど・むね（ぼかして 2だん）。おなかは うすい はいいろ
        const wh = [ht([-66.4, -20.8]), ht([-60, -19.6]), ht([-55, -20]), ht([-50, -22]), ht([-45, -19]), [-40, -12], [-33, -8], [-28, -1], [-27, 7], [-31, 10], [-36, 5], [-39, -3], [-45, -9], ht([-52, -11]), ht([-56, -14]), ht([-62, -16.4]), ht([-66, -18.6])];
        for (const [k, a] of [[1.1, 0.35], [1, 0.95]]) shape(ctx, wh.map(([x, y]) => [-44 + (x + 44) * k, -8 + (y + 8) * k]), `rgba(250,246,238,${a})`, null);
        shape(ctx, ell(2, 1.6, 20, 3, 18), 'rgba(232,224,210,0.7)', null);
        // あしの くつした（まえあしは 手くびの 上から、うしろあしは かかとから 下が くろ）
        const sock = (J, f) => {
          const a = [J[1][0] + (J[2][0] - J[1][0]) * f, J[1][1] + (J[2][1] - J[1][1]) * f];
          const b = [J[1][0] + (J[2][0] - J[1][0]) * (f + 0.16), J[1][1] + (J[2][1] - J[1][1]) * (f + 0.16)];
          const end = [J[3][0] - 5, G - 2];
          stroke(ctx, [a, J[2], J[3], end], 'rgba(36,24,18,0.45)', 9, false);
          stroke(ctx, [b, J[2], J[3], end], black, 9, false);
        };
        sock(FOX.nearF, 0.5);
        sock(FOX.nearH, 0.7);
        legShade(ctx, FOX.nearF.slice(1, 3), 'rgba(80,30,8,0.16)');
        legShade(ctx, FOX.nearH.slice(1, 3), 'rgba(80,30,8,0.16)');
        // かたと ももの まるみ
        for (const [cx, cy, rr] of [[-24, -10, 11], [26, -9, 11]]) {
          ctx.fillStyle = rgrad(ctx, cx, cy, rr, ['rgba(255,214,170,0.22)', 'rgba(255,214,170,0)']);
          ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
        }
        // かお（あたまの 向きに あわせて まわす）: はなさきの よこの くろっぽい すじ、あたまの まるみ
        stroke(ctx, F([[-64, -21.4], [-60, -21.2], [-56, -22.6]]), 'rgba(70,30,14,0.5)', 1.4);
        const [hx, hy] = ht([-50, -32]);
        ctx.fillStyle = rgrad(ctx, hx, hy, 9, ['rgba(255,220,180,0.35)', 'rgba(255,220,180,0)']);
        ctx.fillRect(hx - 9, hy - 9, 18, 18);
      },
      furs: [
        { n: 620, len: 2.4, dir: fdir, color: 'rgba(255,224,186,0.38)', seed: 54 },
        { n: 480, len: 2.4, dir: fdir, color: 'rgba(80,30,8,0.3)', seed: 55 },
      ],
      vol: { dark: 0.12, wide: 3.2, light: 0.08 },
      edge,
    });
    // みみ（手前。うらがわは くろ、前の ふちに 白い 毛）
    shape(ctx, F([[-43.6, -36], [-45.4, -41.4], [-46.6, -48.6], [-49.6, -41.4], [-51.6, -36.6], [-47, -35]]), black, null);
    for (const seg of [[[-50.6, -37], [-47.6, -44]], [[-49.4, -36.4], [-47, -42]]]) stroke(ctx, F(seg), 'rgba(250,244,236,0.8)', 0.35);
    // はな・くち
    shape(ctx, F([[-66.8, -22.8], [-65.6, -24.2], [-63.6, -23.8], [-63.6, -21.6], [-65.6, -21]]), '#1a1210', null);
    stroke(ctx, F([[-65.4, -21], [-64.6, -19.8], [-61.6, -19], [-58, -19.2]]), 'rgba(30,14,8,0.85)', 0.45);
    // 目（こはく色・たて長の ひとみ。目じりは つりあがる）
    const [ex, ey] = ht([-54.4, -29.4]);
    mEye(ctx, ex, ey, 1.7, { iris: '#d8a030', pupil: 'slit', pr: 0.55, lid: 'rgba(30,14,6,0.9)' });
    stroke(ctx, F([[-56.2, -28.8], [-59.4, -27.2]]), 'rgba(30,14,6,0.8)', 0.45);
    stroke(ctx, F([[-52.8, -30.2], [-51, -31.4]]), 'rgba(30,14,6,0.8)', 0.4);
    const [wx, wy] = ht([-62.6, -20.6]);
    whiskers(ctx, wx, wy, [[-7, -0.4, 0.3], [-7.4, 2, 0.2], [-6.4, 3.8, -0.1]], 'rgba(30,14,8,0.6)', 0.25);
  },
};

// ヒグマ（真横・左むき・のっしのっしと あるく）: かたの コブが いちばん 高く、あたまは 低く 前へ、こしは まるく 下がる。
// ふとい あしで 足の うらを じめんに つけて あるく（かかとまで つく）。まえあしの 長い つめ。
// 長く ばらつく ちゃいろの 毛（ふちは 毛で ぼさぼさ、からだの 下に 長い 毛が たれる）、まるく 小さな みみ、まっすぐな はなすじ
// v0.21.1 作りなおし（開発者の 指摘「ピンと 止まって いて ぎこちない」）:
// - あるく すがた: ほねの 長さを 決めて 角度で あしを 組む（bones）。手前の まえあしは 前へ ふみ出し、手前の うしろあしは うしろへ のこり、むこうの 2本は からだの 下。
// - あしを 長く（かたの 高さは からだの 長さの 5.5わり）。前は あしが 短く、はこに あしを つけた ように 見えた
// - あたまは コブより ずっと 低く、くびを 前へ のばして 下げる（あたまの 形と かおの 部品は くびの 先を 中心に 大きく して まわす）
const BEAR = (() => {
  const G = 40;
  const nearF = bones([-30, -4, 13.6], [[16, 22, 10.6], [22, -20, 8]], G);
  const farF = bones([-24, -4, 12.6], [[16, 10, 10], [22, 10, 7.6]], G);
  const nearH = bones([38, -2, 15.6], [[17, 25, 10.6], [22, 20, 6.6]], G);
  const farH = bones([32, -2, 14.6], [[17, -30, 10], [22, -5, 6.2]], G);
  // 足の うら（かかとから つま先まで じめんに つく）
  const foot = (J, len, r = 3.6) => {
    const [x, y, rr] = J[J.length - 1];
    return { c: [x, y, rr, x - len, G - r, r], k: 3 };
  };
  // あたまの 向き: もとの 形を P0 を 中心に HS ばいに して TH だけ まわし、MV だけ うごかす
  const P0 = [-44, -12];
  const HS = 1.12;
  const TH = -0.14;
  const MV = [-12, 8];
  const ht = ([x, y]) => {
    const dx = (x - P0[0]) * HS;
    const dy = (y - P0[1]) * HS;
    return [P0[0] + MV[0] + dx * Math.cos(TH) - dy * Math.sin(TH), P0[1] + MV[1] + dx * Math.sin(TH) + dy * Math.cos(TH)];
  };
  return {
    G, nearF, farF, nearH, farH, ht, HS,
    body: [
      { e: [-26, -8, 19, 22] }, // むね・かた
      { e: [-18, -27, 14, 8, 0.15], k: 9 }, // かたの コブ（いちばん 高い）
      { e: [8, -7, 32, 17], k: 12 }, // どう
      { e: [36, -5, 17, 18, -0.2], k: 12 }, // こし（まるく 下がる）
      { e: [12, -21, 28, 4, 0.06], k: 9 }, // せなか（コブより ひくい）
      ...chain([[-36, -12, 13.6], [-48, -6, 12.4], [-56, -3, 11.6]], 7), // くび（前へ のばして 下げる）
      // あたま（まるく 小さな みみ、まっすぐな はなすじ）
      { p: [[-43, -21], [-46, -23.4], [-47.4, -27.4], [-50.6, -28.8], [-53.6, -26.4], [-54.4, -22.6], [-57.4, -21.4], [-62, -17.6], [-67, -12.4], [-71.6, -8.6], [-71.4, -5.8], [-69.6, -3.6], [-66, -1.6], [-60, 0.4], [-54, 2], [-49, 4.6], [-40, -4], [-40, -16]].map(ht), k: 4 },
      ...chain(nearF, 7), foot(nearF, 11),
      ...chain(nearH, 7), foot(nearH, 13, 3.4),
      { e: [54, -8, 3, 2.8], k: 3 }, // みじかい しっぽ
    ],
    far: [...chain(farF, 3), foot(farF, 10.4, 3.4), ...chain(farH, 3), foot(farH, 12, 3.2)],
  };
})();
const bear = {
  group: 'bear', level: 1, similar: ['blackBear', 'polarBear', 'panda'],
  box: [-90, -39, 68, 46],
  draw(ctx) {
    const edge = '#2e1a0c';
    const G = BEAR.G;
    const ht = BEAR.ht;
    const F = (pts) => pts.map((p) => (p[2] ? [...ht(p), 1] : ht(p)));
    const body = blob(BEAR.body);
    ground(ctx, -10, G + 0.6, 66);
    // むこうがわの あし（こい ちゃいろ）と みみ
    farLegs(ctx, blob(BEAR.far, { all: true }), ['#4e3220', '#3e2618', '#2e1c10'], edge, -4, G);
    shape(ctx, F([[-44.6, -21], [-44.4, -26], [-41.4, -28], [-38.6, -25.4], [-39, -21.4]]), '#4a2e1a', edge, 0.45);
    const fdir = (x, y) => {
      if (y > 12) return PI / 2 + (x > 10 ? -0.15 : 0.05);
      if (x < -52) return 0.5 + (y + 10) * 0.02;
      if (x < -16) return 0.75 + (y + 20) * 0.02; // かたの コブから 前下へ
      return 0.25 + (y + 10) * 0.02;
    };
    coat(ctx, body, {
      stops: ['#b48458', '#8e6038', '#74482a', '#5a361e'],
      light: [0.34, 0.06],
      pattern: () => {
        // コブと せなかの 毛先は 金色っぽく あかるい、あしは こい
        ctx.fillStyle = rgrad(ctx, -16, -32, 30, ['rgba(220,180,120,0.45)', 'rgba(220,180,120,0)']);
        ctx.fillRect(-46, -62, 60, 60);
        ctx.fillStyle = vgrad(ctx, 8, G, ['rgba(40,22,10,0)', 'rgba(40,22,10,0.5)']);
        ctx.fillRect(-100, 8, 200, G - 8);
        // かおは あかるい ちゃいろ、はなさきは うすい
        const [fx, fy] = ht([-62, -12]);
        ctx.fillStyle = rgrad(ctx, fx, fy, 13, ['rgba(200,160,110,0.5)', 'rgba(200,160,110,0)']);
        ctx.fillRect(fx - 13, fy - 13, 26, 26);
        shape(ctx, F([[-71.4, -8.6], [-66, -10.6], [-62, -8], [-61, -2], [-66, -1.4], [-71, -4]]), 'rgba(170,130,90,0.6)', null);
        // かたの きんにくと ももの ふくらみ
        for (const [cx, cy, rr] of [[-30, -10, 16], [40, -6, 16]]) {
          ctx.fillStyle = rgrad(ctx, cx, cy, rr, ['rgba(255,220,170,0.16)', 'rgba(255,220,170,0)']);
          ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
        }
        legShade(ctx, BEAR.nearF.slice(1), 'rgba(30,16,6,0.16)', 'rgba(220,180,130,0.12)');
        legShade(ctx, BEAR.nearH.slice(1), 'rgba(30,16,6,0.16)', 'rgba(220,180,130,0.12)');
      },
      furs: [
        { n: 950, len: 3.4, dir: fdir, color: 'rgba(230,196,140,0.32)', seed: 61, w: 0.35 },
        { n: 800, len: 3.4, dir: fdir, color: 'rgba(40,20,8,0.34)', seed: 62, w: 0.35 },
      ],
      vol: { dark: 0.14, wide: 4, light: 0.06 },
      edge,
    });
    // ふちの 長い 毛（せなか・コブ・おなか）。おなかの 毛は 長く たれて ゆれる
    const back = edgeOf(body, -40, 52, 46, true);
    fuzz(ctx, back, () => PI + 0.45, () => 'rgba(120,84,50,0.7)', 170, 2.8, 63, 0.4);
    fuzz(ctx, back, () => PI + 0.45, () => 'rgba(210,170,110,0.55)', 90, 2.4, 64, 0.35);
    const belly = edgeOf(body, -16, 24, 20, false, 16, 0);
    fuzz(ctx, belly, (i) => PI / 2 + 0.35 + Math.sin(i * 0.9) * 0.25, () => 'rgba(70,44,24,0.8)', 190, 4.6, 65, 0.5);
    fuzz(ctx, belly, (i) => PI / 2 + 0.3 + Math.sin(i * 0.9) * 0.25, () => 'rgba(150,110,70,0.6)', 60, 3.6, 66, 0.4);
    // まえあしの 長い つめ（つま先から 前へ）と、うしろあしの つめ
    const claws = (J, len, n, l, col) => {
      const [x] = J[J.length - 1];
      for (let k = 0; k < n; k++) {
        const cx = x - len - 2 + k * 1.7;
        const cy = G - 4.4 + k * 1;
        shape(ctx, [[cx + 1.4, cy - 1.2], [cx - l * 0.6, cy], [cx - l, cy + 1.6, 1], [cx - l * 0.5, cy + 1.3], [cx + 1.4, cy + 0.8]], col, 'rgba(60,40,20,0.8)', 0.3);
      }
    };
    claws(BEAR.nearF, 11, 4, 6.2, '#d8ccb4');
    claws(BEAR.nearH, 13, 3, 3, '#c8bca4');
    // みみの うちがわ
    shape(ctx, F([[-48.6, -24.6], [-49.6, -27], [-51.8, -27], [-52.6, -24.6]]), '#3a2414', null);
    // はな・くち
    shape(ctx, F([[-72, -8.8], [-70.6, -10.8], [-67.6, -10.6], [-67.4, -7.2], [-70, -6]]), '#140c08', null);
    const [nx, ny] = ht([-70.2, -9.6]);
    disc(ctx, nx, ny, 0.7, 'rgba(255,255,255,0.35)');
    stroke(ctx, F([[-70.2, -5.8], [-69.4, -3.6], [-66, -2.4], [-61, -2.6]]), 'rgba(20,10,4,0.85)', 0.55);
    // 目（小さく こい ちゃいろ）
    const [ex, ey] = ht([-58.4, -16.4]);
    mEye(ctx, ex, ey, 1.5, { iris: '#2a160a', pupil: 'round', pr: 0.6, lid: 'rgba(20,10,4,0.85)' });
  },
};

// ジャイアントパンダ（真横・左むき・ゆっくり あるく）: 目の まわりの くろい もよう（ななめの たて長の だえん）、くろい みみ、
// くろい あし（まえあしから かたへの 帯が せなかで つながる）。ほかは 白。大きく まるい あたま（かたい たけを かむ あごの きんにく）、みじかい 白い しっぽ。
// 白い 毛の かげは 青みの ある はいいろで 立体に
// v0.21.1 作りなおし（開発者の 指摘「ピンと 止まって いて ぎこちない」）:
// - ゆっくり あるく すがた: ほねの 長さを 決めて 角度で あしを 組む（bones）。手前の まえあしは 前へ、手前の うしろあしは うしろへ、むこうの 2本は からだの 下。
//   足の うら ぜんたいを じめんに つける
// - はこに ならない ように せなかを まるく（かたの うしろが いちばん 高い）、おしりは 低く、あたまは 低く 前へ
// - あしを 長く（かたの 高さは からだの 長さの 5.5わり）
const PANDA = (() => {
  const G = 38;
  const nearF = bones([-24, 2, 13], [[13, 18, 10], [17, -18, 8]], G);
  const farF = bones([-18, 2, 12], [[13, 8, 9.6], [17, 12, 7.6]], G);
  const nearH = bones([32, 4, 14.6], [[13, 22, 10.6], [18, 20, 7]], G);
  const farH = bones([26, 4, 13.6], [[13, -28, 10], [18, -8, 6.6]], G);
  const foot = (J, len, r = 3.4) => {
    const [x, y, rr] = J[J.length - 1];
    return { c: [x, y, rr, x - len, G - r, r], k: 3 };
  };
  // あたまは もとの 位置から HD だけ 下げて 前へ（かおの 部品も 同じだけ うごかす）
  const HD = [-4, 12];
  const hd = ([x, y]) => [x + HD[0], y + HD[1]];
  return {
    G, nearF, farF, nearH, farH, HD, foot,
    body: [
      { e: [-20, -8, 19, 21] }, // むね・かた（まるい）
      { e: [6, -10, 26, 22.6, -0.05], k: 16 }, // どう（まるく ふとい。せなかの まんなかが いちばん 高い）
      { e: [30, -3, 17, 18, -0.3], k: 16 }, // こし（まるく 低い）
      ...chain([[-30, -9, 14], [-42, -4, 13.4]], 8), // くび（ふとい。前へ 下げる）
      { e: [...hd([-47, -17]), 15.6, 14, -0.1], k: 6 }, // あたま（大きく まるい）
      { p: [[-52, -26], [-58, -24], [-63, -17], [-66.4, -11], [-66, -8.2], [-63.8, -5.8], [-58, -3], [-50, -6]].map(hd), k: 6 }, // はなさき（みじかい）
      { e: [...hd([-41.4, -30.4]), 4.8, 4.4], k: 2 }, // 手前の みみ
      ...chain(nearF, 7), foot(nearF, 9.6),
      ...chain(nearH, 7), foot(nearH, 11),
      { e: [47.6, -8, 4, 3.6, 0.3], k: 4 }, // みじかい 白い しっぽ
    ],
    far: [...chain(farF, 3), foot(farF, 9, 3.2), ...chain(farH, 3), foot(farH, 10.4, 3.2)],
  };
})();
const panda = {
  group: 'bear', level: 1, similar: ['redPanda', 'bear', 'blackBear'],
  box: [-75, -35, 56, 41],
  draw(ctx) {
    const edge = '#3a3a40';
    const black = '#1e1c1c';
    const G = PANDA.G;
    const [HX, HY] = PANDA.HD;
    const body = blob(PANDA.body);
    ground(ctx, -6, G + 0.6, 56);
    // むこうがわの あし（くろ）と みみ
    farLegs(ctx, blob(PANDA.far, { all: true }), ['#2a2828', '#141212', '#141212'], '#0e0c0c', -4, G);
    shape(ctx, ell(-50.6 + HX, -31 + HY, 4.6, 4.4, 14), '#141212', '#0e0c0c', 0.45);
    const fdir = (x, y) => {
      if (y > 14) return PI / 2;
      if (x < -42) return 0.5 + (y + 6) * 0.03;
      return 0.2 + (y + 8) * 0.014;
    };
    // くろい ところ（からだの 形の 中だけ）: かたの 帯は まえあしから せなかを こえて むこうへ つづく。うしろあしは ももから
    const fat = (J, d) => J.map(([x, y, r]) => [x, y, r + d]);
    const shoulder = blob([{ e: [-13, -14, 9.6, 21, 0.3] }, ...chain(fat(PANDA.nearF, 1.6), 7), PANDA.foot(fat(PANDA.nearF, 1.6), 9.6, 4.6)], { step: 1.4, tol: 0.2 });
    const hip = blob([{ e: [33, 8, 15.6, 13, -0.3] }, ...chain(fat(PANDA.nearH, 1.6), 6), PANDA.foot(fat(PANDA.nearH, 1.6), 11, 4.6)], { step: 1.4, tol: 0.2 });
    coat(ctx, body, {
      stops: ['#ffffff', '#f2f0ea', '#dcdad4', '#c4c6cc'],
      light: [0.32, 0.1],
      pattern: () => {
        // 白い 毛の かげ（青みの ある はいいろ）: おなか・あごの 下
        ctx.fillStyle = vgrad(ctx, -8, 14, ['rgba(150,160,180,0)', 'rgba(150,160,180,0.45)']);
        ctx.fillRect(-100, -8, 200, 60);
        ctx.fillStyle = rgrad(ctx, -50 + HX, 0 + HY, 12, ['rgba(140,150,170,0.4)', 'rgba(140,150,170,0)']);
        ctx.fillRect(-62 + HX, -12 + HY, 24, 24);
        // かたの 帯と まえあし、うしろあし（くろ）
        for (const m of [shoulder, hip]) {
          shape(ctx, m, black, null);
          furFlow(ctx, m, 200, 2.6, (x, y) => (y > 8 ? PI / 2 : 0.9), 'rgba(120,120,124,0.2)', 71 + Math.round(m[0][0]), 0.3);
        }
        // くろい ところの まるみ（かたと ももの 光）
        for (const [cx, cy, rr, a] of [[-22, -14, 12, 0.35], [36, 2, 12, 0.3]]) {
          ctx.fillStyle = rgrad(ctx, cx, cy, rr, [`rgba(140,140,150,${a})`, 'rgba(140,140,150,0)']);
          ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
        }
        // あたまの まるみ（ほおの きんにくの ふくらみ）と、あたまと くびの さかいの かげ
        ctx.fillStyle = rgrad(ctx, -50 + HX, -22 + HY, 14, ['rgba(255,255,255,0.6)', 'rgba(255,255,255,0)']);
        ctx.fillRect(-64 + HX, -36 + HY, 28, 28);
        ctx.fillStyle = rgrad(ctx, -38, -2, 11, ['rgba(130,136,150,0.28)', 'rgba(130,136,150,0)']);
        ctx.fillRect(-49, -13, 22, 22);
        // あしの うらがわの かげ（くろい あしの 上は 光の すじ）
        legShade(ctx, PANDA.nearF.slice(1), 'rgba(0,0,0,0.28)', 'rgba(150,150,160,0.2)');
        legShade(ctx, PANDA.nearH.slice(1), 'rgba(0,0,0,0.28)', 'rgba(150,150,160,0.2)');
        // かお: 目の まわりの くろい もよう（ななめの たて長の だえん）、みみ（手前）、はなさきは すこし はいいろ
        shape(ctx, ell(-53 + HX, -15.6 + HY, 3.6, 6, 18, 0.62), black, null);
        shape(ctx, ell(-41.4 + HX, -30.4 + HY, 6, 5.4, 16), black, null);
        shape(ctx, [[-66.4, -11], [-62, -13.4], [-58.6, -10], [-58.6, -4], [-63.8, -5.8]].map(([x, y]) => [x + HX, y + HY]), 'rgba(200,200,206,0.6)', null);
      },
      furs: [
        { n: 650, len: 2.6, dir: fdir, color: 'rgba(150,156,170,0.32)', seed: 72, w: 0.32 },
        { n: 400, len: 2.4, dir: fdir, color: 'rgba(255,255,255,0.5)', seed: 73, w: 0.3 },
      ],
      vol: { dark: 0.12, wide: 4, light: 0.06 },
      edge,
    });
    // ふちの 毛（白い ところは すこし ぼさぼさ）
    fuzz(ctx, edgeOf(body, -2, 44, 23, true), () => PI + 0.35, () => 'rgba(236,236,232,0.8)', 60, 2, 74, 0.35);
    // 足の つめ（くろい 足の 先に 小さく）
    for (const [J, len] of [[PANDA.nearF, 9.6], [PANDA.nearH, 11]]) {
      const [x] = J[J.length - 1];
      for (let k = 0; k < 3; k++) {
        const cx = x - len - 2.4 + k * 1.6;
        const cy = G - 3.6 + k * 0.9;
        shape(ctx, [[cx + 1, cy - 0.8], [cx - 1.8, cy + 0.6, 1], [cx + 1, cy + 0.8]], '#8a8680', null);
      }
    }
    // はな・くち・目（あたまと いっしょに 下げる）
    ctx.save();
    ctx.translate(HX, HY);
    shape(ctx, [[-66.8, -11.2], [-65.4, -13], [-62.8, -12.6], [-62.8, -9.8], [-65.2, -9]], black, null);
    disc(ctx, -65.2, -12, 0.5, 'rgba(255,255,255,0.35)');
    stroke(ctx, [[-65, -8.8], [-64.4, -6.6], [-61.6, -5], [-58, -5.4]], 'rgba(30,28,28,0.85)', 0.5);
    mEye(ctx, -54.6, -17.6, 1.2, { iris: '#2a1c14', pupil: 'round', pr: 0.6, ring: 'rgba(0,0,0,0.9)' });
    disc(ctx, -55, -18, 0.32, 'rgba(255,255,255,0.85)');
    ctx.restore();
  },
};

// ニホンザル（オス・真横・左むき・4本あしで あるく）: かおと おしりが あかい（毛が ない。オスは とくに あかい）。みじかい しっぽ（すこし 上むき）。
// ちゃいろっぽい はいいろの 毛（かたと ほおの 毛は 長い）。手のひらと 足の うらを じめんに つき、ゆびが 見える（ゆびで ものを つかめる）。オスは がっしり
// v0.21.0 作りなおし（blob）: 4本あしで あるく サルは うでと あしが ほぼ 同じ 長さで、せなかが ほぼ 水平。
// うでは まっすぐ 下へ のび（ひじは うしろ）、手のひらを ぺたりと じめんに つける。うしろあしは ひざを まげて 前へ 出し、
// かかとから 足の うら ぜんたいを つける（イヌの ように かかとが 高く ない）。むねは ふかく、こしは まるい
// 比率（かおの 先から おしりまでを 100）: かたの 高さ 60、うで 50、あたまの 長さ 24、しっぽ 12
// v0.21.0 仕上げ: どうを みじかく（かたから こしまで 約 30）、かたが こしより 高い（うでが あしより すこし 長い）。
// せなかは まるく、こしは 低め。しっぽは みじかく 立つ
const MONKEY = {
  body: [
    { e: [-22, -14, 13.6, 14.6] }, // むね・かた（高く がっしり）
    { e: [-6, -9.6, 14, 10.4, 0.12], k: 9 }, // どう（みじかい）
    { e: [8, -6, 11.6, 11.4], k: 9 }, // こし（低め・まるい）
    { e: [-8, -20.4, 17, 5, 0.22], k: 9 }, // せなか（まるく、こしへ 下がる）
    ...chain([[-27, -20, 9.6], [-35, -21, 8.4]], 6), // くび（みじかい）
    // あたま（まるい あたま・まゆの 出っぱり・つき出た 口先）
    { p: [[-33, -30], [-37, -33.6], [-42, -34.2], [-46, -32], [-48.6, -28.6], [-50.4, -26.2], [-49.8, -24.2], [-51.6, -22.6], [-53.6, -20.4], [-55.2, -17.4], [-55.2, -15.2], [-54.2, -14.2], [-53.8, -12.6], [-51.4, -10.4], [-46.4, -9.4], [-41, -9], [-35, -13]], k: 4 },
    // 手前の うで（あしより すこし 長い）: かた → ひじ（うしろ）→ 手くび → 手のひら（ゆびは 前へ）
    ...chain([[-25, -6, 7.8], [-24.6, 8, 5.2], [-27.4, 21, 3.9], [-29.6, 28.4, 3.3]], 4),
    { p: [[-26.6, 27], [-31.6, 27], [-37.6, 29.4], [-40.6, 31.6], [-39.6, 32.6], [-26.6, 32.6]], k: 3 },
    // 手前の うしろあし: もも → ひざ（前へ まげる）→ すね → かかと → 足の うら ぜんたい（じめんに つく）
    ...chain([[8, -1, 10.4], [0, 11, 6.6], [5, 22, 4.8], [8, 28.6, 3.9]], 5),
    { p: [[11, 27], [4, 27.6], [-3, 30], [-6, 31.8], [-5, 32.6], [12, 32.6]], k: 3 },
    // みじかく 立つ しっぽ
    ...chain([[17, -10, 3.4], [20.6, -15, 3], [21.6, -20.6, 2.4]], 3),
  ],
  front: [[-24.6, 8, 5.2], [-27.4, 21, 3.9], [-29.6, 28.4, 3.3]],
  hind: [[0, 11, 6.6], [5, 22, 4.8], [8, 28.6, 3.9]],
  // むこうがわの うでは 前へ、あしは うしろへ（あるく すがた。手前の あしの あいだに すきまが 見える）
  far: [
    ...chain([[-28, -4, 6.6], [-31.6, 9, 4.6], [-36, 21, 3.6], [-39, 28.4, 3.1]], 3),
    { p: [[-36.6, 27], [-41, 27], [-47, 29.4], [-50, 31.6], [-49, 32.6], [-36.6, 32.6]], k: 2 },
    ...chain([[10, -1, 8.4], [7, 10, 5.6], [12, 22, 4.2], [15, 28.6, 3.4]], 3),
    { p: [[18, 27], [11.4, 27.6], [5, 30], [2, 31.8], [3, 32.6], [19, 32.6]], k: 2 },
  ],
};
const monkey = {
  group: 'monkey', level: 1, similar: ['chimp', 'gorilla', 'lemur'],
  box: [-58, -36, 26, 34],
  draw(ctx) {
    const edge = '#3e3024';
    const skin = '#4e3a32';
    ground(ctx, -16, 32.6, 38);
    // むこうがわの うでと あし（こい 色。手と 足の うらは はだの 色）
    const far = blob(MONKEY.far, { all: true });
    farLegs(ctx, far, ['#6a5a48', '#5a4a3a', '#4a3a2e'], edge, -4, 33);
    for (const lg of far) within(ctx, lg, () => shape(ctx, ell(-16, 31.4, 36, 3, 20), 'rgba(58,40,34,0.9)', null));
    // からだ（あたま・どう・手前の うで・あし・しっぽ）
    const body = blob(MONKEY.body);
    const fdir = (x, y) => {
      if (y > 2) return PI / 2 + (x < -18 ? 0.12 : -0.1);
      if (x < -39) return 1;
      return 0.3 + (y + 10) * 0.02;
    };
    coat(ctx, body, {
      stops: ['#c6b49a', '#a29078', '#8a7862', '#6e5e4c'],
      light: [0.3, 0.08],
      pattern: () => {
        // せなかと かたは あかるい 毛先、手足の 先は こい
        ctx.fillStyle = rgrad(ctx, -18, -22, 22, ['rgba(220,206,180,0.4)', 'rgba(220,206,180,0)']);
        ctx.fillRect(-46, -46, 56, 50);
        ctx.fillStyle = vgrad(ctx, 14, 33, ['rgba(60,46,36,0)', 'rgba(60,46,36,0.5)']);
        ctx.fillRect(-70, 14, 120, 20);
        // 手のひらと 足の うらの はだ（こい ちゃいろ）と ゆび
        shape(ctx, [[-26.6, 28], [-31.6, 28.4], [-37.6, 30], [-41, 31.6], [-40.6, 33.4], [-26.6, 33.4]], skin, null);
        for (const x of [-39.6, -37.2, -34.8, -32.4]) stroke(ctx, [[x + 1.2, 30.4], [x, 32.8]], 'rgba(20,12,8,0.6)', 0.35);
        shape(ctx, [[11, 28.4], [4, 28.8], [-3, 30.6], [-6.4, 32], [-6, 33.4], [12, 33.4]], skin, null);
        for (const x of [-5, -2.6, -0.2]) stroke(ctx, [[x + 1.4, 30.8], [x, 32.8]], 'rgba(20,12,8,0.6)', 0.35);
        // あかい おしり（はだが 出て いる）
        shape(ctx, ell(18.6, -3, 2.4, 5.4, 14, 0.15), '#d8645a', null);
        ctx.fillStyle = rgrad(ctx, 17.8, -4, 5, ['rgba(255,170,150,0.5)', 'rgba(255,170,150,0)']);
        ctx.fillRect(12, -10, 10, 14);
        // かお（あかい はだ。まゆの 下・はな・口の まわり）
        const face = [[-50.4, -26.4], [-49.8, -24.2], [-51.6, -22.6], [-53.6, -20.4], [-55.2, -17.4], [-55.2, -15.2], [-54.2, -14.2], [-53.8, -12.6], [-51.4, -10.4], [-47.0, -11.6], [-45.0, -16.0], [-44.6, -22.0], [-46.0, -27.0]];
        shape(ctx, face, rgrad(ctx, -51, -19, 9, ['#ec8274', '#d65a4e', '#b8443a']), null);
        // かおの まわりの 長い 毛（ほお・あご）
        furFlow(ctx, [[-47.0, -29.0], [-41.0, -31.0], [-37.0, -25.0], [-37.0, -9.0], [-43.0, -7.0], [-47.0, -11.0], [-45.0, -19.0]], 120, 3.4, (x, y) => (y > -14 ? 2 : -2.4), 'rgba(210,196,172,0.45)', 81, 0.35);
        // かたの 長い 毛の もりあがり、ももの まるみ
        ctx.fillStyle = rgrad(ctx, -21, -18, 12, ['rgba(230,218,196,0.3)', 'rgba(230,218,196,0)']);
        ctx.fillRect(-35, -32, 28, 28);
        ctx.fillStyle = rgrad(ctx, 7, -7, 10, ['rgba(230,218,196,0.24)', 'rgba(230,218,196,0)']);
        ctx.fillRect(-4, -18, 22, 22);
        legShade(ctx, MONKEY.front, 'rgba(40,30,20,0.2)', 'rgba(230,218,196,0.16)');
        legShade(ctx, MONKEY.hind, 'rgba(40,30,20,0.2)', 'rgba(230,218,196,0.16)');
      },
      furs: [
        { n: 650, len: 2.8, dir: fdir, color: 'rgba(230,218,196,0.36)', seed: 82, w: 0.32 },
        { n: 520, len: 2.8, dir: fdir, color: 'rgba(60,46,34,0.3)', seed: 83, w: 0.32 },
      ],
      vol: { dark: 0.12, wide: 3.4, light: 0.06 },
      edge,
    });
    // かたと せなかの ふちの 長い 毛
    fuzz(ctx, edgeOf(body, -30, 16, 23, true), () => PI + 0.35, () => 'rgba(170,154,130,0.75)', 70, 2.6, 84, 0.38);
    // かおの ふちを くっきり（はだと 毛の さかい）、目、はなの あな、口
    stroke(ctx, [[-50.4, -26.2], [-49.8, -24.2], [-51.6, -22.6], [-53.6, -20.4], [-55.2, -17.4], [-55.2, -15.2], [-54.2, -14.2], [-53.8, -12.6], [-51.4, -10.4]], 'rgba(90,30,24,0.9)', 0.55);
    stroke(ctx, [[-50.6, -26.4], [-47.0, -26.8], [-44.6, -25.6]], 'rgba(70,40,30,0.9)', 1.2); // まゆの 出っぱり
    mEye(ctx, -48.4, -23.6, 1.25, { iris: '#7a4a24', pupil: 'round', pr: 0.5, ring: 'rgba(60,20,14,0.9)' });
    stroke(ctx, [[-49.6, -22.0], [-48.0, -21.2], [-46.6, -21.8]], 'rgba(120,40,30,0.6)', 0.35);
    oval(ctx, -54.2, -18.4, 0.7, 0.4, 'rgba(60,16,12,0.85)', null, 0, 0.6);
    stroke(ctx, [[-54.6, -14.6], [-52.0, -14.2]], 'rgba(70,20,16,0.8)', 0.4);
    // みみ（よこに 小さく。毛の 中）
    shape(ctx, [[-39.0, -25.6], [-40.6, -27.6], [-42.4, -26.4], [-42.0, -23.4], [-40.0, -22.6]], '#c48272', 'rgba(80,40,30,0.7)', 0.35);
  },
};

// アカカンガルー（オス・真横・左むき・うしろあしと しっぽで からだを おこして 立つ）: あかちゃいろ（メスは はいいろっぽい）。
// シカの ような 長めの かお（はなさきは まるく 太く、黒い はな）、大きな たて長の みみ（先は まるく、うちがわは うすい 色）、大きな くろい 目。
// ほおに 白と くろの すじ。上半身は ほぼ まっすぐ、むねは うすく、こしから ももへ 大きく ふくらむ（ももが いちばん 太い）。
// 長い 足（かかとから つま先）を じめんに べったり つけ、しっぽは つけねが ももと 同じ くらい 太く じめんに ついて 先へ ほそい
// （あしと しっぽで 3本あしの ように 立つ）。まえあしは みじかいが オスは 太く 力強い（ひじを まげて むねの 前）。ふくろは 描かない（オス）
// v0.21.0 作りなおし（blob）
const KANGAROO = {
  body: [
    { e: [-17, -36, 8.4, 13.6, -0.18] }, // むね（うすい）
    { e: [-7, -14, 10.6, 17, -0.3], k: 12 }, // どう
    { e: [7, 6, 15.6, 18, -0.3], k: 14 }, // こし（大きく ふくらむ）
    { e: [-3, 17, 15.6, 11.6, -0.62], k: 8 }, // もも（いちばん 太い。前へ ふくらむ）
    ...chain([[-19, -48, 6.6], [-23, -55, 5.8]], 5), // くび
    { e: [-27, -62, 8.8, 7, 0.12], k: 5 }, // あたま
    ...chain([[-31, -60, 6.2], [-37, -57.6, 5.2], [-42.4, -56, 4.2]], 4), // シカの ような 長めの かお（はなさきは まるく 太い）
    // 手前の まえあし（みじかく 太い。ひじを まげて むねの 前）: かた → ひじ → 手くび → 手
    ...chain([[-19, -40, 5.8], [-25, -30, 5], [-32, -33, 3.8], [-36.4, -35, 3.1]], 4),
    // 手前の うしろあし: もも → ひざ（前）→ すね（うしろへ）→ かかと → 長い 足（じめんに べったり）
    ...chain([[-6, 20, 9.4], [-15, 27.6, 6.6], [3, 36.6, 4.6]], 5),
    ...chain([[3, 36.6, 4.6], [-12, 38, 3.2], [-29, 38.8, 1.8]], 4),
    // しっぽ（つけねは ももと 同じ くらい 太く、じめんに ついて 先へ ほそい）
    ...chain([[13, 15, 11], [24, 27, 8.6], [38, 34.2, 6.2], [55, 37.4, 3.8], [74, 38.8, 1.6]], 7),
  ],
  front: [[-25, -30, 5], [-32, -33, 3.8], [-36.4, -35, 3.1]],
  hind: [[-15, 27.6, 6.6], [3, 36.6, 4.6]],
  far: [
    ...chain([[-14, -40, 4.4], [-19, -29, 3.8], [-26, -31, 3], [-30, -33, 2.5]], 2),
    ...chain([[3, 37, 3.6], [-6, 37.8, 2.8], [-21, 38.6, 1.7]], 2),
  ],
};
const kangaroo = {
  group: 'kangaroo', level: 1, similar: ['rabbit', 'koala', 'tasmanianDevil'],
  box: [-50, -89, 78, 42],
  draw(ctx) {
    const edge = '#4a1e10';
    ground(ctx, 18, 40.4, 58);
    // むこうがわの 足と まえあし（こい 色）
    farLegs(ctx, blob(KANGAROO.far, { all: true }), ['#8a3c24', '#7a3420', '#4a2216'], edge, -40, 41);
    // むこうがわの みみ（たて長・先は まるい）
    const farEar = [[-22.6, -66], [-21.6, -76], [-19.6, -84], [-16.6, -85.6], [-15, -81], [-16.2, -72], [-18.4, -66]];
    shape(ctx, farEar, '#8a3c24', edge, 0.5);
    // からだ
    const body = blob(KANGAROO.body);
    const fdir = (x, y) => {
      if (x > 16 && y > 18) return 0.3; // しっぽ: 先へ
      if (y > 34 && x < 6) return PI; // 足: 前へ
      if (y > 20) return PI / 2 + 0.7; // すね
      if (x < -20 && y > -42 && y < -26) return PI * 0.85; // まえあし
      if (x < -24 && y < -50) return 0.2; // かお
      return PI / 2 - 0.2 + (x + 20) * 0.004; // からだ: 下へ
    };
    coat(ctx, body, {
      stops: ['#dc8a60', '#c0603c', '#a64c2e', '#863c24'],
      light: [0.28, 0.08],
      pattern: () => {
        // のど・むね・おなかは うすい クリーム（ぼかして 2だん）
        const cream = [[-40, -52.6], [-33, -52], [-26, -51], [-23, -46], [-24, -40], [-21, -30], [-17, -18], [-13, -6], [-10, 4], [-8, 10], [-14, 8], [-18, -2], [-23, -14], [-27, -26], [-29, -38], [-34, -48]];
        for (const [k, a] of [[1.1, 0.3], [1, 0.85]]) shape(ctx, cream.map(([x, y]) => [-24 + (x + 24) * k, -20 + (y + 20) * k]), `rgba(240,224,204,${a})`, null);
        // かおの 上は こく、はなさきは まるく くろっぽい
        ctx.fillStyle = rgrad(ctx, -27, -68, 9, ['rgba(110,40,20,0.35)', 'rgba(110,40,20,0)']);
        ctx.fillRect(-38, -78, 22, 20);
        ctx.fillStyle = rgrad(ctx, -45, -56, 5.4, ['rgba(50,24,16,0.7)', 'rgba(50,24,16,0)']);
        ctx.fillRect(-52, -63, 14, 14);
        // ほおの 白と くろの すじ（くちの はしから ほおへ）
        band(ctx, [[-41, -53.6], [-35.4, -55.4], [-29, -57]], [1.4, 1.9, 0.6], 'rgba(250,246,238,0.95)');
        band(ctx, [[-40.4, -56], [-35, -58], [-29.6, -59.6]], [1, 1.4, 0.4], 'rgba(40,20,14,0.85)');
        // ももと こしの 大きな ふくらみ（光）と、ももの うしろの かげ
        ctx.fillStyle = rgrad(ctx, -2, 6, 16, ['rgba(255,214,180,0.32)', 'rgba(255,214,180,0)']);
        ctx.fillRect(-18, -10, 32, 32);
        ctx.fillStyle = rgrad(ctx, 12, 24, 12, ['rgba(70,24,10,0.22)', 'rgba(70,24,10,0)']);
        ctx.fillRect(0, 12, 24, 24);
        // ももの きんにくの まるみ（前の ふくらみに 光）
        ctx.fillStyle = rgrad(ctx, -11, 16, 9, ['rgba(255,220,190,0.28)', 'rgba(255,220,190,0)']);
        ctx.fillRect(-22, 6, 22, 22);
        // 足と しっぽの 先は こい
        shape(ctx, ell(-8, 39, 22, 3, 18), 'rgba(70,30,18,0.45)', null);
        ctx.fillStyle = rgrad(ctx, 74, 39, 14, ['rgba(70,30,18,0.5)', 'rgba(70,30,18,0)']);
        ctx.fillRect(58, 28, 22, 14);
        // まえあしの きんにく（オスは 太い）と 手の 先
        ctx.fillStyle = rgrad(ctx, -23, -34, 5, ['rgba(255,214,180,0.3)', 'rgba(255,214,180,0)']);
        ctx.fillRect(-29, -40, 12, 12);
        ctx.fillStyle = rgrad(ctx, -37, -35, 4, ['rgba(60,24,14,0.7)', 'rgba(60,24,14,0)']);
        ctx.fillRect(-42, -40, 10, 10);
        legShade(ctx, KANGAROO.hind, 'rgba(60,20,10,0.2)', 'rgba(0,0,0,0)');
      },
      furs: [
        { n: 700, len: 2.4, dir: fdir, color: 'rgba(255,220,190,0.36)', seed: 91 },
        { n: 520, len: 2.4, dir: fdir, color: 'rgba(80,28,12,0.3)', seed: 92 },
      ],
      vol: { dark: 0.12, wide: 3.4, light: 0.08 },
      edge,
    });
    // 手前の みみ（大きく たて長、先は まるい。うちがわは うすい 色の 毛）
    const ear = [[-26.4, -64], [-27, -73], [-26, -82], [-23.6, -88], [-20.6, -87.6], [-19.4, -80], [-20, -71], [-21.6, -64]];
    shape(ctx, ear, lgrad(ctx, -27, -64, -21, -88, ['#b65636', '#c8683e', '#a24a2e']), null);
    shape(ctx, [[-25.2, -66], [-25.4, -74], [-24.2, -82], [-22.8, -85.4], [-21.6, -80], [-21.8, -72], [-22.6, -66]], '#ecd0bc', null);
    furFlow(ctx, [[-25.2, -66], [-25.4, -74], [-24.2, -82], [-22.8, -85.4], [-21.6, -80], [-21.8, -72], [-22.6, -66]], 50, 2.4, -PI / 2 - 0.1, 'rgba(255,250,244,0.7)', 93, 0.28);
    stroke(ctx, ear.slice(0, 7), edge, 0.5);
    // まえあしの つめ、足の つめ
    for (const [x, y] of [[-38.4, -36.4], [-38.8, -34.6], [-38.2, -33]]) shape(ctx, [[x + 1, y - 0.6], [x - 1.6, y + 0.4, 1], [x + 1, y + 0.6]], '#2a1810', null);
    shape(ctx, [[-28, 38.2], [-31.6, 39.8, 1], [-28, 40.4]], '#2a1810', null);
    // はな（黒く まるい）・くち
    shape(ctx, [[-46.6, -56.6], [-45.6, -59], [-42.8, -59.4], [-41.8, -56.8], [-43.4, -54.6], [-45.8, -54.4]], '#1a100c', null);
    disc(ctx, -44.8, -58, 0.6, 'rgba(255,255,255,0.4)');
    stroke(ctx, [[-44.4, -54.4], [-43.4, -52.6], [-39.6, -52]], 'rgba(30,14,8,0.8)', 0.45);
    // 目（大きく くろい。まつげ）
    mEye(ctx, -29.4, -64, 2.2, { iris: '#1e100a', pupil: 'round', pr: 0.6, lid: 'rgba(30,14,8,0.9)' });
    stroke(ctx, [[-31.6, -63], [-34, -62]], 'rgba(30,14,8,0.8)', 0.45);
    whiskers(ctx, -42, -55, [[-6, -1.6, 0.2], [-6.4, 0.6, 0.1]], 'rgba(30,14,8,0.5)', 0.22);
  },
};

// コアラ（オス・ユーカリの えだに よこむきで つかまる すがた。かおは 左）: はいいろの ふわふわの 毛、大きな くろい はな（たて長）、
// ふさふさの まるい みみ（白い ふち毛）、小さな 目（たてに ほそい ひとみ）、えだを つかむ するどい つめ（まえあしは ゆび 2本と 3本に わかれる）。
// オスの むねの まんなかに においを だす ところ（ちゃいろの すじ）。しっぽは ほとんど 見えない
// 描く じゅん: えだ → からだ（あたま・手前の うで・あし ふくむ 1つの りんかく。えだの 手前）→ みみ → かお
// 比率（すわった 高さを 100）: あたまの はば 30、みみの さしわたし 24、うで・あしは ふとく みじかい
// v0.21.0 作りなおし（blob）: えだに だきつく まるい せなか、大きな まるい あたま（からだの 4わり）、ふとい うでと あしが えだを はさむ。
// みみは ふわふわの 毛の ふさ（まるい ポンポンに 見えない ように、ふちから 外へ のびる 長い 毛の たば）
const KOALA = {
  body: [
    { e: [-4, 10, 25, 34, 0.12] }, // どう（まるい せなか）
    { e: [-2, 36, 22, 15, -0.2], k: 12 }, // おしり（えだに こしかける）
    { e: [-17, -47, 25, 22, -0.08], k: 10 }, // あたま（大きく まるい。はばは どうの 6わり くらい）
    { e: [-1, -24, 13, 11], k: 9 }, // くびは みじかい（あたまの うしろで すこし くびれる）
    { e: [-33, -37, 9, 10.6], k: 10 }, // ほお（まるく ひらたい かお。口先は 出ない）
    // 手前の うで（えだを だく）: かた → ひじ → 手（えだの 左の ふちを つかむ）
    ...chain([[-14, -20, 10], [-26, -18, 7.4], [-36, -18, 6], [-44, -18.6, 5.6]], 6),
    // 手前の あし（えだを はさむ）: もも → ひざ → 足
    ...chain([[-6, 34, 13], [-22, 36, 9], [-34, 37.6, 7], [-44, 39.4, 6.4]], 6),
  ],
};
const koala = {
  group: 'koala', level: 1, similar: ['tasmanianDevil', 'kangaroo', 'panda'],
  box: [-60, -100, 26, 74],
  draw(ctx) {
    const edge = '#3a3a3e';
    // ユーカリの えだ（ななめに 立つ）と 葉
    const branch = [[-58, 72], [-52, -10], [-46, -84], [-40, -96, 1], [-33, -92], [-34, -40], [-37, 20], [-40, 72]];
    shape(ctx, branch, lgrad(ctx, -58, 0, -34, 0, ['#8a7a68', '#b8a890', '#9a8a74', '#6e604e']), '#4a3e30', 0.55);
    within(ctx, branch, () => {
      // つるっとした はだに うすい まだらと たての すじ
      sprinkle(ctx, branch, 60, 1.6, 'rgba(230,220,200,0.35)', 101);
      for (const x of [-52, -46, -41]) stroke(ctx, [[x - 6, 70], [x + 2, 0], [x + 8, -80]], 'rgba(70,56,40,0.25)', 0.5);
    });
    const leaf = (x, y, a, l) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      const P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      const pts = [P(0, 0), P(l * 0.3, -l * 0.12), P(l * 0.7, -l * 0.1), P(l, 0, 1), P(l * 0.7, l * 0.08), P(l * 0.3, l * 0.12)];
      shape(ctx, pts, lgrad(ctx, ...P(0, -l * 0.1), ...P(0, l * 0.1), ['#9ab49a', '#6e8e70']), '#3e5a42', 0.4);
      stroke(ctx, [P(0, 0), P(l * 0.95, 0)], 'rgba(220,236,210,0.5)', 0.35);
    };
    for (const [x, y, a, l] of [[-38, -90, -2.7, 20], [-38, -90, -2.2, 18], [-36, -90, -0.5, 18], [-43, -72, -2.9, 18], [-44, -62, 2.8, 16]]) leaf(x, y, a, l);
    // からだ（あたま・手前の うで・あし）
    const body = blob(KOALA.body);
    const fdir = (x, y) => {
      if (y > 30 && x < -14) return PI;
      if (y > -26 && y < -10 && x < -20) return PI + 0.1;
      return PI / 2 + 0.3 + (x - 0) * 0.004;
    };
    coat(ctx, body, {
      stops: ['#d4d4d6', '#a8a8ac', '#8e8e94', '#76767c'],
      light: [0.34, 0.1],
      pattern: () => {
        // あご・むね（白）。オスの むねの まんなかに ちゃいろの すじ
        const wh = [[-38, -34], [-32, -28], [-26, -18], [-24, -4], [-22, 10], [-20, 22], [-14, 20], [-14, 4], [-16, -12], [-20, -26], [-28, -32]];
        for (const [k, a] of [[1.12, 0.3], [0.9, 0.75]]) shape(ctx, wh.map(([x, y]) => [-22 + (x + 22) * k, -6 + (y + 6) * k]), `rgba(240,238,234,${a})`, null);
        band(ctx, [[-22.6, -8], [-21.6, 0], [-20.6, 8]], [1.6, 2.6, 1.2], 'rgba(150,104,60,0.85)');
        // せなかの こい 毛、おしりの 白い まだら
        ctx.fillStyle = rgrad(ctx, 22, 6, 30, ['rgba(80,80,86,0.3)', 'rgba(80,80,86,0)']);
        ctx.fillRect(-8, -26, 60, 80);
        shape(ctx, ell(10, 40, 8, 6, 14, -0.3), 'rgba(236,234,230,0.55)', null);
        // うでと あしの ふくらみ（上は 光、下は かげ）
        ctx.fillStyle = rgrad(ctx, -24, -22, 9, ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']);
        ctx.fillRect(-36, -32, 24, 20);
        ctx.fillStyle = rgrad(ctx, -18, 30, 12, ['rgba(255,255,255,0.25)', 'rgba(255,255,255,0)']);
        ctx.fillRect(-32, 18, 30, 24);
        stroke(ctx, [[-14, -12.6], [-28, -12.4], [-42, -14]], 'rgba(60,60,66,0.25)', 2.6);
        stroke(ctx, [[-10, 46], [-24, 44.6], [-40, 45]], 'rgba(60,60,66,0.25)', 2.6);
        // 手と 足の はだ（くろっぽい）
        shape(ctx, ell(-45, -18.6, 5, 5.4, 14), '#4a4a50', null);
        shape(ctx, ell(-45, 39.4, 5.4, 6, 14), '#4a4a50', null);
      },
      furs: [
        { n: 800, len: 2.6, dir: fdir, color: 'rgba(250,250,252,0.42)', seed: 102, w: 0.32 },
        { n: 600, len: 2.6, dir: fdir, color: 'rgba(60,60,66,0.3)', seed: 103, w: 0.32 },
      ],
      vol: { dark: 0.12, wide: 4, light: 0.06 },
      edge,
    });
    // ふわふわの ふち（せなかと おしり）
    const rnd = seeded(107);
    void rnd;
    fuzz(ctx, body.filter(([x, y]) => x > 6 && y > -30), () => 0.2, () => 'rgba(190,190,196,0.85)', 120, 2.6, 104, 0.4);
    // するどい つめ（手は 2本と 3本に わかれて えだを はさむ）
    for (const [x, y, a] of [[-49.4, -21.6, 2.7], [-49.8, -19, 2.9], [-49.4, -16.4, 3.1], [-47, -13.6, 2.2], [-45.6, -13.4, 2]]) {
      shape(ctx, [[x, y - 0.7], [x + Math.cos(a) * 4, y + Math.sin(a) * 4, 1], [x, y + 0.7]], '#1e1e22', null);
    }
    for (const [x, y, a] of [[-49.8, 36.4, 2.7], [-50.2, 39.2, 3], [-49.8, 42, 3.2]]) shape(ctx, [[x, y - 0.7], [x + Math.cos(a) * 4, y + Math.sin(a) * 4, 1], [x, y + 0.7]], '#1e1e22', null);
    // みみ（あたまの 上 うしろ。まるい 形は そのままで、ふちから 長い 白い 毛が ふさの ように 外へ ひろがり、ふちの 線を くずす。
    // うちがわは 白い 毛で こんもり）
    const EX = -1;
    const EY = -62;
    const ear = ell(EX, EY, 10.4, 9.6, 30, 0.25);
    // ① 外がわの ふわふわの 白い 毛（やわらかい 白の かさ → 長い ほそい 毛を 何だんも）。あたまに つく 左下には 出さない
    shape(ctx, ell(EX + 1, EY - 1, 16.6, 15.4, 30, 0.25), rgrad(ctx, EX + 1, EY - 1, 16.6, ['rgba(250,250,250,0.9)', 'rgba(246,246,246,0.85)', 'rgba(240,240,242,0)']), null);
    const halo = ell(EX, EY, 12.6, 11.6, 60, 0.25).filter(([x, y]) => !(x < EX - 4 && y > EY + 2));
    const haloA = (i) => {
      const p = halo[Math.min(i, halo.length - 1)];
      return Math.atan2(p[1] - EY, p[0] - EX);
    };
    fuzz(ctx, halo, (i) => haloA(i), () => 'rgba(236,236,240,0.85)', 360, 8.4, 111, 0.5);
    fuzz(ctx, halo, (i) => haloA(i) + 0.3, () => 'rgba(255,255,255,0.95)', 360, 7, 112, 0.45);
    fuzz(ctx, halo, (i) => haloA(i) - 0.25, () => 'rgba(176,176,184,0.5)', 120, 6, 113, 0.35);
    // ② 耳の 地（はいいろ）
    shape(ctx, ear, rgrad(ctx, EX - 3, EY - 3, 14, ['#bcbcc2', '#9a9aa2', '#86868e']), null);
    within(ctx, ear, () => {
      // うちがわの 白い 毛で こんもり（まんなかから ふちへ ながれる）
      shape(ctx, ell(EX - 1, EY, 8.6, 7.8, 20, 0.25), 'rgba(236,234,232,0.85)', null);
      furFlow(ctx, ear, 320, 3.6, (x, y) => Math.atan2(y - EY, x - EX), 'rgba(255,255,255,0.7)', 105, 0.32);
      furFlow(ctx, ear, 120, 2.8, (x, y) => Math.atan2(y - EY, x - EX), 'rgba(120,120,128,0.3)', 108, 0.3);
    });
    // ③ ふちを まだらに くずす ほそい 毛（白と はいいろ）
    const rim = ear.filter(([x, y]) => !(x < EX - 3 && y > EY - 1));
    const rimA = (i) => {
      const p = rim[Math.min(i, rim.length - 1)];
      return Math.atan2(p[1] - EY, p[0] - EX);
    };
    fuzz(ctx, rim, (i) => rimA(i), () => 'rgba(252,252,252,0.92)', 480, 5.2, 109, 0.42);
    fuzz(ctx, rim, (i) => rimA(i) + 0.25, () => 'rgba(160,160,168,0.55)', 160, 3.6, 110, 0.36);
    // 大きな くろい はな（たて長の スプーン形。上は はばひろく、下は まるい。つやの 光）
    const nose = [[-36.6, -53], [-41.4, -52.4], [-45, -49], [-46.6, -43], [-46, -36.6], [-43, -32.4], [-38.6, -32.6], [-35.6, -36.6], [-35, -44], [-35.4, -50]];
    shape(ctx, nose, lgrad(ctx, -47, -53, -35, -33, ['#3c3c42', '#151517', '#060607']), '#040404', 0.45);
    stroke(ctx, [[-42.4, -50], [-44.2, -46], [-44.6, -41]], 'rgba(255,255,255,0.5)', 1.3);
    stroke(ctx, [[-41.4, -50.6], [-39.4, -51.2]], 'rgba(255,255,255,0.35)', 0.8);
    oval(ctx, -43.6, -34.4, 1.3, 0.7, 'rgba(70,70,74,0.95)', null, 0, 0.4);
    stroke(ctx, [[-40.6, -30.4], [-37, -29], [-32.6, -29.8]], 'rgba(30,30,34,0.7)', 0.45); // くち
    // 目（小さく、はなの よこ・上。たてに ほそい ひとみ）
    mEye(ctx, -28.4, -50.6, 1.5, { iris: '#7a5a34', pupil: 'slit', pr: 0.55, lid: 'rgba(30,30,34,0.85)' });
  },
};

export const SPECIES = {
  cat,
  lion,
  tiger,
  dog,
  fox,
  bear,
  panda,
  monkey,
  kangaroo,
  koala,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  cat: [[-48.4, -30], [-61, -24.4], [-39.6, -41.6], [6, -12]],
  lion: [[-32, -36], [10, -14], [73, 32], [-54.8, -46.6]],
  tiger: [[8, -8], [-68.2, -38.8], [-83.4, -30.8], [-44, 26]],
  dog: [[-54.6, -60], [24, -44], [-48, -4], [-75, -41]],
  fox: [[93, -5], [-52, -39], [-63.6, -16.6], [-56.6, -24.6]],
  bear: [[-18, -33], [10, -8], [-66, -19], [-46, 37]],
  panda: [[-57, -3.6], [8, -10], [-46, -9], [48, -8]],
  monkey: [[-52, -19], [21.6, -20], [-8, -12], [-35, 31]],
  kangaroo: [[-14, 38], [54, 37], [-4, -8], [-30, -32]],
  koala: [[-41, -42], [-1, -62], [-49, -18], [-21.6, 0]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
