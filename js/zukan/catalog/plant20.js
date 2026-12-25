// catalog/plant20.js — しょくぶつの ずかん画: 木（ヤシノキ・モミノキ・ヤツデ）と みずべや やまの くさ（ゼンマイ・ガマ）。v0.46.0 で 足した 5種。部品は plant.js、作り方は plant16.js・plant17.js と 同じ。
// にた ものと 色だけで なく りんかくでも 分かれる ように する:
//   ヤシノキ ＝ 木 ぜんたい。ほそく まがった みきと、てっぺんの はねの ような は（バオバブは ふとい みきと えだ、バナナは はばの ひろい は）
//   モミノキ ＝ 木 ぜんたい。だんだんに よこへ ひろがる えだの さんかく（スギ・クロマツは えだ 1本）
//   ヤツデ ＝ 7〜9つに わかれた 大きな はの うえに、えだわかれした まるい 花の たま（イロハモミジは えだに 小さい はと プロペラの たね）
//   ゼンマイ ＝ 大きな うずまきの め（ツクシは ふでの さきの あたま、フキノトウは まるい つぼみ）
//   ガマ ＝ まっすぐな つつの ほと、その うえの ほそい じく（エノコログサは たれる ブラシ、ススキは かたほうへ なびく ふさ）
// 写真は 見くらべられなかった（写真の ある サイトに ことわられた）。5種とも 文の 資料（はの 長さと 数、ほや 実の たて・よこの 比、みきの 太さ）と 一般知識だけで 描いた。

import { PI, shape, stroke, within, rgrad, lgrad, seeded, ell, resample, trace, snake } from '../draw.js';
import { TAU, place, soilShadow } from './plant.js';

// ---------- 5種で 使う 部品 ----------

// たくさんの みじかい 線を 1つの パスで 描く（1本ずつ stroke すると おそい）
function lines(ctx, segs, color, w, cap = 'butt') {
  if (!segs.length) return;
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = cap;
  ctx.lineJoin = cap === 'butt' ? 'bevel' : 'round';
  ctx.stroke();
}

// たくさんの 小さな 形を 1つの パスで ぬる。curve = なめらかに つなぐ（小さい 形は まっすぐな 辺でも 見た目が 同じで はやい）
function polys(ctx, list, fill, edge = null, w = 0.3, curve = false) {
  if (!list.length) return;
  ctx.beginPath();
  for (const p of list) {
    if (curve) { trace(ctx, p, true); continue; }
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

// ぼんやり した 光・色の だまり
function glow(ctx, x, y, rx, ry, color, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${color},${a})`, `rgba(${color},${a * 0.62})`, `rgba(${color},${a * 0.2})`, `rgba(${color},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

const clamp = (t) => Math.max(0, Math.min(1, t));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
// 色の ならび（くらい → あかるい）の とちゅうの 色
function ramp(stops, t) {
  const x = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mix(stops[i], stops[i + 1], x - i);
}
// ramp を n だんに 分けた 色の 表（まとめて ぬる ため。色ごとに 1つの パスに する）
const steps = (stops, n) => Array.from({ length: n }, (_, i) => rgb(ramp(stops, i / (n - 1))));

// まるい くき。どんなに まがっても 光が いつも 左上から あたる ように、うすい 色を 左上へ ずらしながら 重ねる
// （よこ向きの グラデーション 1まいだと、うずまきの うらがわで 光の むきが ぎゃくに なる）。tone = [くらい, ふつう, あかるい]
function tube(ctx, pts, widths, tone, { n = 36, edge = null, edgeW = 0.5, lv = 5, shift = 0.2, foot = false } = {}) {
  const S = snake(pts, widths, n);
  // foot = じめんに 立つ くき: つけねの まるい はしを つけず、たいらに おわらせる
  shape(ctx, foot ? S.outline.slice(1) : S.outline, rgb(tone[0]), edge, edgeW);
  for (let j = 1; j <= lv; j++) {
    const t = j / lv;
    const k = 1 - t * 0.78;
    const a = [];
    const b = [];
    for (let i = 0; i < n; i++) {
      const [cx, cy] = S.c[i];
      const w = S.wAt(i / (n - 1));
      const dx = cx - w * shift * t * 0.8;
      const dy = cy - w * shift * t;
      a.push([dx + (S.up[i][0] - cx) * k, dy + (S.up[i][1] - cy) * k]);
      b.push([dx + (S.down[i][0] - cx) * k, dy + (S.down[i][1] - cy) * k]);
    }
    shape(ctx, [...a, ...b.reverse()], rgb(ramp(tone, t)));
  }
  return S;
}

// ---------- おくゆきの ある 葉の ならび（ヤシ・モミ・ゼンマイの なつの は） ----------
// x = 右、y = 上、z = 手前。上から 少し 見おろすと 手前の ものほど 下に うつる（see > 0）、下から 見あげると 上に うつる（see < 0）。
// 平らな 紙に 左右 そっくりの はを ならべると、おもちゃの ヤシや 人が 手を ふる 形に 見えるので、はの むきを 立体で きめてから うつす
const flat = (see) => {
  const [c, s] = [Math.cos(see), Math.sin(see)];
  return ([x, y, z]) => [x, -y * c + z * s];
};
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// じくの 線: at = つけね、phi = 出る むき（0 = 右、PI/2 = 手前）、e0 = はじめの あがりぐあい、drop = 先までに たれる ぶん、L = 長さ。
// 点ごとに [場所 p, すすむ むき t, よこ s, おもての むき n] を 返す
function arch(at, phi, e0, drop, L, { n = 24, turn = 0, pow = 1.4 } = {}) {
  const out = [];
  let p = at;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const e = e0 - drop * u ** pow;
    const f = phi + turn * u * u;
    const t = [Math.cos(f) * Math.cos(e), Math.sin(e), Math.sin(f) * Math.cos(e)];
    const s = [-Math.sin(f), 0, Math.cos(f)];
    out.push({ u, p, t, s, n: [-Math.cos(f) * Math.sin(e), Math.cos(e), -Math.sin(f) * Math.sin(e)] });
    p = add(p, t, L / n);
  }
  return out;
}
const pick = (A, u) => { const x = clamp(u) * (A.length - 1); const i = Math.min(A.length - 2, Math.floor(x)); const f = x - i; const [a, b] = [A[i], A[i + 1]]; const m = (k) => a[k].map((v, j) => v + (b[k][j] - v) * f); return { u, p: m('p'), t: unit(m('t')), s: unit(m('s')), n: unit(m('n')) }; };
const SUN = unit([-0.5, 0.8, 0.45]);
const lit = (n) => n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2];

// ---------- ヤシノキ（ココヤシ） ----------
// 木 ぜんたい（ほそい みきと はねの ような はが 名物なので、モミノキ・バオバブと おなじ 例外）。
// みきの 長さは 太さの 20ばい。S の 字に まがり、ねもとだけ ふくらむ。はの おちた あとの わが 上まで つづく。
// は 1まい = まんなかの じくと、両がわに 1まいずつ はなれて たれる 細い 小さな は。小さな はを 下へ たらすと、ヤシの はに 見える
// （じくから まっすぐ 出すと 鳥の はねや シダに 見える）。はの むき・長さ・たれかたは 1まいずつ ちがう
// 2まいめ（みを きった ところ）で 使う みの りんかく。上が えの つけね。w・h = はんぶんの はば・高さ。
// 3つの ゆるい かどが あるので、まんまるに しない（まんまるだと ボールに 見える）
const nutLine = (w, h) => [[0, -1], [0.36, -0.95], [0.72, -0.7], [0.95, -0.28], [1, 0.12], [0.88, 0.5], [0.6, 0.82], [0.26, 0.98], [-0.04, 1.02], [-0.36, 0.95], [-0.7, 0.72], [-0.94, 0.36], [-1, -0.06], [-0.9, -0.44], [-0.66, -0.76], [-0.34, -0.95]].map(([a, b]) => [a * w, b * h]);

// えの つけねの へたと、おれた えの はし。へたは はばの ひろい まるい かわが 3まい かさなって みに ぴったり つく。
// 小さな うろこを 5まい ならべて すじを 入れると、どんぐりの ぼうしや カキの へたに 見える
function nutCap(ctx, P, k, seed) {
  const q = seeded(seed);
  const lobe = (x, w, h, y0, c) => {
    const e = P([[x - w * 0.5, y0], [x - w * 0.98, y0 + h * 0.34], [x - w * 0.9, y0 + h * 0.74], [x - w * 0.42, y0 + h * (0.98 + q() * 0.05)], [x + w * 0.2, y0 + h * 1.02], [x + w * 0.84, y0 + h * (0.76 + q() * 0.06)], [x + w * 0.98, y0 + h * 0.36], [x + w * 0.5, y0], [x, y0 - h * 0.12]].map(([a, b2]) => [a * k, b2 * k]));
    const [p0, p1] = P([[x * k, y0 * k], [x * k, (y0 + h) * k]]);
    shape(ctx, e, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], c), '#6b5a30', 0.45);
    // ふちは うすく かわいて いる
    within(ctx, e, () => { shape(ctx, e, null, 'rgba(236,216,160,0.55)', 1.5 * k); shape(ctx, e, null, '#6b5a30', 0.45); });
  };
  // えだの かけら: ふとく、すこし まがって、先は ささくれて おれて いる
  shape(ctx, P([[-2.8, 0.4], [-2.3, -3.4], [-1.5, -7], [-0.8, -9.6, 1], [0.2, -8.7, 1], [1.2, -10.2, 1], [2.6, -8.9, 1], [2.5, -5.6], [2.6, -2.6], [3.2, 0.6], [0.2, 1.6]].map(([a, b2]) => [a * k, b2 * k])), lgrad(ctx, ...P([[-2.6 * k, -4 * k]])[0], ...P([[3 * k, -4 * k]])[0], ['#c9b672', '#a0924e', '#6e6232']), '#54482a', 0.45);
  lines(ctx, [-0.9, 0.3, 1.4].map((v) => P([[v * 1.2 * k, -0.6 * k], [v * k, -4.4 * k], [(v + 0.6) * k, -8 * k]])), 'rgba(74,60,28,0.45)', 0.35);
  // うしろの 2まいを 先に、手前の 1まいを さいごに 重ねて、えの つけねを つつむ。下の ふちは みの まるみに そって さがる
  lobe(-5.4, 6.4, 9, -2.6, ['#80854a', '#a39c5c', '#c4ae76']);
  lobe(5.9, 6.2, 8.4, -2.4, ['#70753e', '#8e874c', '#ab965c']);
  lobe(0.1, 6.6, 9.4, -2.8, ['#8b8f50', '#aea562', '#ccb67e']);
}

// きって いない み: つるりと した みどりの かわ。ゆるい かどの ところで 光が かわる
function nutWhole(ctx, x, y, w, h, ang) {
  const P = (pts) => place(pts, x, y, ang);
  const out = P(nutLine(w, h));
  shape(ctx, out, rgrad(ctx, x - w * 0.42, y - h * 0.36, h * 1.55, ['#d2e08c', '#a3c35c', '#74a040', '#4c7a30', '#34592a']), '#2c4a20', 0.7);
  within(ctx, out, () => {
    glow(ctx, x + w * 0.5, y + h * 0.1, w * 0.5, h * 0.95, '34,68,28', 0.34);
    // かど: あかるい 帯と その 右の かげ。はばを かえて 6まい かさねて ぼかす（1まいの 帯だと スイカの しまや ふうせんの つぎめに 見える）
    const ridge = (v, d, wd) => P([[0.02 * w, -0.98 * h], [(v * 0.7 + d) * w, -0.6 * h], [(v * 1.1 + d) * w, 0], [(v * 0.8 + d) * w, 0.6 * h], [v * 0.3 * w, h], [(v * 0.8 + d + wd) * w, 0.6 * h], [(v * 1.1 + d + wd) * w, 0], [(v * 0.7 + d + wd) * w, -0.6 * h]]);
    for (const [v, a] of [[-0.34, 0.055], [0.4, 0.034]]) {
      for (let k = 0; k < 6; k++) {
        shape(ctx, ridge(v, 0.02 - k * 0.028, 0.04 + k * 0.056), `rgba(236,246,180,${a})`);
        shape(ctx, ridge(v, 0.26 - k * 0.03, 0.04 + k * 0.06), `rgba(38,74,28,${a * 0.7})`);
      }
    }
    glow(ctx, x - w * 0.44, y - h * 0.36, w * 0.4, h * 0.46, '250,252,214', 0.3);
    // 下の てりかえし: 右下の りんかくに そった ほそい 帯（まるい 光を おくと、よごれの ように 見える）
    for (let k = 0; k < 6; k++) stroke(ctx, P(Array.from({ length: 9 }, (_, i) => { const a = 0.3 + k * 0.05 + (i / 8) * (0.95 - k * 0.1); return [Math.cos(a) * w * 0.92, Math.sin(a) * h * 0.935]; })), 'rgba(200,224,140,0.09)', 4.4 - k * 0.7);
    // かわの きずと 点（つるつるの プラスチックに 見せない）
    const q = seeded(5);
    lines(ctx, Array.from({ length: 26 }, () => { const v = -0.9 + q() * 1.8; const t = -0.8 + q() * 1.5; return P([[v * w * Math.sqrt(1 - t * t * 0.9), t * h], [v * w * Math.sqrt(Math.max(0.05, 1 - (t + 0.1) ** 2 * 0.9)), (t + 0.05 + q() * 0.1) * h]]); }), 'rgba(120,96,40,0.34)', 0.4);
    // こすれて 茶いろく なった ところ（まばらに。つるつる だけだと メロンや マンゴーに 見える）
    const scar = [];
    for (const [u, v, n, sp] of [[-0.5, 0.42, 60, 0.2], [0.36, -0.28, 46, 0.17], [0.14, 0.66, 50, 0.18], [0.64, 0.26, 30, 0.12], [-0.24, -0.4, 26, 0.13]]) {
      const [[gx, gy]] = P([[u * w, v * h]]);
      glow(ctx, gx, gy, sp * w * 0.8, sp * h * 1.3, '150,122,58', 0.4);
      for (let i = 0; i < n; i++) { const a = q() * TAU; const d = q() * sp; const [c, e] = [u + Math.cos(a) * d * 0.7, v + Math.sin(a) * d * 1.5]; scar.push(P([[c * w, e * h], [(c + 0.008) * w, (e + 0.012 + q() * 0.035) * h]])); }
    }
    lines(ctx, scar, 'rgba(136,104,50,0.6)', 0.3);
    glow(ctx, x + w * 0.1, y - h * 0.82, w * 0.66, h * 0.16, '40,52,18', 0.42); // へたの かげ
  });
  nutCap(ctx, (pts) => P(pts.map(([a, b]) => [a, b - h * 0.95])), w / 26, 9);
}

// たてに きった みの 切り口。外から: うすい みどりの かわ → あつい せんいの かわ（えの がわが いちばん あつい）→ うすくて かたい こげちゃの から → まっ白な み → からっぽの へや。
// わを 同じ 中心で まんまるに かさねると 目玉や まとに 見えるので、からは たまごがたで 下へ よせ、へやの 中は 左上が かげ・右下が あかるい くぼみに する
function nutCut(ctx, x, y, w, h, ang) {
  const q = seeded(31);
  const P = (pts) => place(pts, x, y, ang);
  // はんぶんの みの 外がわ（みどりの かわ）が 右と 下に すこし 見える
  const back = P(nutLine(w, h).map(([a, b]) => [a * 0.99 + 5.2, b * 0.985 + 2.4]));
  shape(ctx, back, lgrad(ctx, x + w * 0.4, y - h * 0.4, x + w + 5, y + h * 0.4, ['#7ca046', '#547f34', '#38602a']), '#2c4a20', 0.7);
  nutCap(ctx, (pts) => P(pts.map(([a, b]) => [a + 2, b - h * 0.95])), w / 26, 3);
  const face = P(nutLine(w, h));
  shape(ctx, face, '#7a9e48', '#33502a', 0.6);
  const husk = P(nutLine(w * 0.965, h * 0.97));
  shape(ctx, husk, rgrad(ctx, x - w * 0.3, y - h * 0.4, h * 1.6, ['#ecd9ae', '#dcc08c', '#c69f68', '#a87d4c']));
  // からの りんかく: 上が すこし とがった たまごがた
  const [sw, sh, sy] = [w * 0.665, h * 0.6, h * 0.13];
  const egg = (k, wob = 0) => ell(0, 0, 1, 1, 28).map(([a, b], i) => { const j = 1 + Math.sin(i * 2.3) * wob; return [a * sw * k * j * (1 + 0.07 * b), sy + (b < 0 ? b * 1.07 : b * 0.97) * sh * (1 - (1 - k) * (sw / sh)) * j]; });
  within(ctx, husk, () => {
    // せんい: えの つけねから からの まわりを とおって 下へ。1本ずつ 長さと 色が ちがう
    const edgeAt = (a, f) => { // a = まわりの 角（-PI/2 = 上）、f = 0 が から、1 が 外の かわ
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const o = [c * w * 0.97, s * h * 0.97];
      const n = [c * sw * 1.02, sy + s * sh * 1.03];
      return [n[0] + (o[0] - n[0]) * f, n[1] + (o[1] - n[1]) * f];
    };
    const sets = [[], [], []];
    for (let i = 0; i < 330; i++) {
      const sg = i % 2 ? 1 : -1;
      const f = q();
      const a0 = q() ** 1.25 * 2.9;
      const len = 0.2 + q() * 0.6;
      const seg = [];
      // 上では みんな えの つけね（外の かわの まんなか）に あつまり、そこから からの わきへ ひろがって おりる
      for (let k = 0; k <= 4; k++) { const d = a0 + (len * k) / 4; const g = f + (0.96 - f) * Math.exp(-((d / 0.42) ** 1.5)) + Math.sin(k * 1.7 + i) * 0.018; seg.push(edgeAt(-PI / 2 + sg * d * (0.35 + 0.65 * clamp(d / 0.5)), g)); }
      sets[i % 3].push(P(seg));
    }
    // えの つけねから からの てっぺんへ まっすぐ おりる せんい（ここを あけると 三角の あなに 見える）
    for (let i = 0; i < 90; i++) {
      const v = -1 + 2 * q();
      const [t0, t1] = [q() * 0.6, 0.35 + q() * 0.65];
      const at = (t) => [v * sw * 0.86 * t ** 1.25 + Math.sin(t * 5 + i) * 0.25, -h * 0.96 + (sy - sh * (1.03 - 0.34 * v * v) + h * 0.96) * t];
      sets[i % 3].push(P([at(t0), at(t0 + (Math.min(1, t0 + t1) - t0) * 0.5), at(Math.min(1, t0 + t1))]));
    }
    lines(ctx, sets[0], 'rgba(122,82,42,0.5)', 0.45);
    lines(ctx, sets[1], 'rgba(255,242,208,0.65)', 0.5);
    lines(ctx, sets[2], 'rgba(150,104,56,0.5)', 0.35);
    // みぞの ような すきま（まばらに）
    lines(ctx, sets[0].filter((_, i) => i % 9 === 0), 'rgba(92,58,28,0.55)', 0.75);
    for (const k of [1.5, 1]) shape(ctx, P(egg(1.02)), null, 'rgba(96,60,30,0.2)', 4 * k); // からの ふちの かげ
  });
  // から（うすくて かたい こげちゃ）と、外がわの けば（からに そって ねかせる。外へ まっすぐ 立てると まつげの ある 目に 見える）
  const fuzz = [];
  for (let i = 0; i < 90; i++) { const a = q() * TAU; const l = 0.4 + q() * 1.5; const t = a + (a > PI / 2 && a < PI * 1.5 ? -1 : 1) * (0.1 + q() * 0.14); const E = (b, d) => [Math.cos(b) * (sw + d), sy + Math.sin(b) * (sh + d) * (Math.sin(b) < 0 ? 1.07 : 0.97)]; fuzz.push(P([E(a, -0.6), E(t, l)])); }
  lines(ctx, fuzz, 'rgba(104,64,32,0.75)', 0.4);
  shape(ctx, P(egg(1.01, 0.006)), lgrad(ctx, x - sw, y - sh, x + sw, y + sh, ['#7e5230', '#5a3620', '#3c2212']), '#2e190c', 0.4);
  shape(ctx, P(egg(0.925)), '#fffefa', '#b99a78', 0.4); // み（まっ白）
  within(ctx, P(egg(0.925)), () => { for (const k of [2.2, 1.1]) shape(ctx, P(egg(0.925)), null, 'rgba(206,186,156,0.22)', k); });
  // からっぽの へや: 灰いろで ぬると かがみや まどに 見え、白く ぬりつぶすと たまごに 見える。
  // うちがわも 白い みの かべ なので 色は クリームの まま、左上の ふちに かげを つけて くぼませ、下には とうめいな しるを はっきり ためる
  const room = P(egg(0.72, 0.008));
  const [rx, ry] = P([[0, sy]])[0];
  shape(ctx, room, lgrad(ctx, rx - sw * 0.5, ry - sh * 0.6, rx + sw * 0.5, ry + sh * 0.5, ['#d9cfb6', '#e9e1cd', '#f4efe2', '#fbf8f0', '#fffefa']), '#a8977a', 0.5);
  within(ctx, room, () => {
    // ふちの すぐ 内がわの かげ: 左上へ ずらした 同じ 形の 外を、だんだん うすく かさねる
    const ring = ell(rx, ry, sw * 1.6, sh * 1.6, 24);
    for (let k = 0; k < 11; k++) {
      const d = 0.7 + k * 0.66;
      ctx.beginPath();
      trace(ctx, ring, true);
      trace(ctx, room.map(([a, b]) => [a + d, b + d * 1.1]), true);
      ctx.fillStyle = `rgba(122,98,62,${0.1 - k * 0.008})`;
      ctx.fill('evenodd');
    }
    // しる: 水めんは たいらな だ円（おくの ふちと 手前の ふちが 見える）。その 下は 水ごしに 白い みが 見える
    const yw = ry + sh * 0.2;
    const [hw, hh] = [sw * 0.74, sh * 0.105];
    shape(ctx, [[rx - hw, yw, 1], [rx - hw * 0.5, yw + hh * 0.86], [rx, yw + hh], [rx + hw * 0.5, yw + hh * 0.86], [rx + hw, yw, 1], [rx + hw, yw + sh, 1], [rx - hw, yw + sh, 1]], lgrad(ctx, rx, yw, rx, yw + sh * 0.56, ['rgba(150,190,200,0.72)', 'rgba(176,208,214,0.6)', 'rgba(210,228,230,0.5)']));
    shape(ctx, ell(rx, yw, hw, hh, 24), lgrad(ctx, rx - hw, yw, rx + hw, yw, ['#b4cfd4', '#d3e5e8', '#eef7f8']), 'rgba(98,140,152,0.8)', 0.4);
    stroke(ctx, [[rx - hw * 0.3, yw + hh * 0.3], [rx + hw * 0.1, yw + hh * 0.42], [rx + hw * 0.5, yw + hh * 0.2]], 'rgba(255,255,255,0.95)', 0.6);
    stroke(ctx, [[rx - hw * 0.62, yw + hh + 2.6], [rx - hw * 0.4, yw + sh * 0.36], [rx - hw * 0.1, yw + sh * 0.46]], 'rgba(255,255,255,0.6)', 0.8);
  });
  // きった ふちの 光
  shape(ctx, P([[-0.9, 0.44, 1], [-0.99, 0.1], [-0.965, -0.24], [-0.82, -0.56], [-0.5, -0.86, 1], [-0.8, -0.55], [-0.94, -0.23], [-0.965, 0.1]].map(([a, b, c]) => [a * w, b * h, c])), 'rgba(222,238,160,0.85)');
}

const PALM = [[26, 58, 30], [44, 88, 38], [74, 122, 50], [112, 156, 68], [156, 190, 96], [196, 214, 134]];
const PALM_OLD = [[92, 70, 40], [128, 100, 56], [160, 132, 78], [186, 160, 102], [206, 184, 128], [220, 202, 152]];
function palmLeaf(ctx, see, A, { half = 30, len = 12, hang = 0.7, w = 1.35, tone = PALM, seed = 1, rib = '#b9b45c' }) {
  const q = seeded(seed * 131 + 7);
  const f = flat(see);
  const N = 6;
  const groups = Array.from({ length: N }, () => []);
  for (const sg of [-1, 1]) {
    for (let k = 0; k < half; k++) {
      const u = 0.09 + ((k + (q() - 0.5) * 0.5) / half) * 0.91;
      const a = pick(A, u);
      const l = len * Math.min(1, 0.42 + (u - 0.09) * 2.6) * (1 - 0.62 * clamp((u - 0.5) / 0.5) ** 1.5) * (0.88 + q() * 0.24);
      const b = 1.22 - 0.75 * u + (q() - 0.5) * 0.22;
      const d = unit(add(add(add([0, 0, 0], a.t, Math.cos(b)), a.s, sg * Math.sin(b)), a.n, 0.22));
      const h = hang * (0.75 + q() * 0.5);
      // 3だんに 分けて だんだん 下へ まげる（1かい だけ まげると、折った 紙に 見える）
      const m = add(a.p, unit(add(d, [0, -1, 0], h * 0.2)), l * 0.34);
      const r = add(m, unit(add(d, [0, -1, 0], h * 0.85)), l * 0.33);
      const e = add(r, unit(add(d, [0, -1, 0], h * 1.8)), l * 0.33);
      const [p0, p1, p3, p2] = [f(a.p), f(m), f(r), f(e)];
      const dl = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]) || 1;
      const [nx, ny] = [-(p2[1] - p0[1]) / dl, (p2[0] - p0[0]) / dl];
      const hw = (w / 2) * (0.85 + q() * 0.3);
      // はの おもてが 太陽を むくほど あかるい。じくの うらへ まわった がわは くらい
      const face = unit(add(a.n, a.s, -sg * 0.75));
      const shine = 0.4 + 0.42 * lit(face) + 0.1 * a.p[2] / 50 + (q() - 0.5) * 0.24;
      groups[Math.max(0, Math.min(N - 1, Math.floor(shine * N)))].push([[p0[0] + nx * hw * 0.5, p0[1] + ny * hw * 0.5], [p1[0] + nx * hw, p1[1] + ny * hw], [p3[0] + nx * hw * 0.72, p3[1] + ny * hw * 0.72], p2, [p3[0] - nx * hw * 0.72, p3[1] - ny * hw * 0.72], [p1[0] - nx * hw, p1[1] - ny * hw], [p0[0] - nx * hw * 0.5, p0[1] - ny * hw * 0.5]]);
    }
  }
  const cols = steps(tone, N);
  groups.forEach((g, i) => polys(ctx, g, cols[i], 'rgba(18,46,24,0.45)', 0.14));
  const c = A.map((a) => f(a.p));
  const S = snake(c.filter((_, i) => i % 3 === 0), [2.1, 1.2, 0.9, 0.7, 0.35], 24);
  shape(ctx, S.outline, rib, 'rgba(52,66,22,0.7)', 0.22);
}

// ヤシの み 1つ（とおくから 見た 小さな 実）: 3つの ゆるい かどが ある たまご形。みどり
function palmNut(ctx, x, y, r, ang, seed) {
  const q = seeded(seed * 71 + 3);
  const pts = place([[-1.16, 0], [-0.86, -0.62], [-0.2, -0.95], [0.5, -0.86], [1.02, -0.36], [1.14, 0.06], [0.98, 0.46], [0.42, 0.9], [-0.26, 0.92], [-0.88, 0.56]].map(([a, b]) => [a * (0.97 + q() * 0.06), b * (0.95 + q() * 0.1)]), x, y, ang, r);
  const yel = q() * 0.55;
  const T = (c) => rgb(mix(c, [206, 188, 84], yel * 0.5));
  shape(ctx, pts, rgrad(ctx, x - r * 0.4, y - r * 0.45, r * 1.7, [T([198, 218, 122]), T([128, 168, 66]), T([74, 116, 42]), T([48, 82, 34])]), '#2c4a20', 0.45);
  // かどの すじ（うすい 光と かげ）
  stroke(ctx, place([[-1, 0.08], [-0.2, 0.2], [0.6, 0.14], [1.08, 0.04]], x, y, ang, r), 'rgba(34,64,24,0.28)', r * 0.13);
  stroke(ctx, place([[-0.9, -0.12], [-0.2, -0.04], [0.6, -0.06]], x, y, ang, r), 'rgba(238,248,190,0.3)', r * 0.14);
  // え の つけねの ちゃいろい へた
  shape(ctx, place([[-1.22, 0], [-1.06, -0.4], [-0.74, -0.38], [-0.62, 0], [-0.74, 0.38], [-1.06, 0.4]], x, y, ang, r), '#8a8048', '#4a4422', 0.25);
}

const coconutPalm = {
  group: 'palm', level: 1, similar: ['bananaPlant', 'baobab'],
  box: [-50, -78, 69, 80],
  draw(ctx) {
    const q = seeded(20);
    const see = -0.2; // 下から すこし 見あげる
    const top = [12, 30, 0];
    // [出る むき（度。0 = 右、90 = 手前、180 = 左、270 = むこう）, はじめの あがり, たれ, 長さ, 小さな はの たれ, 古い は]
    const list = [
      [300, 1.3, 1.1, 50, 0.45], [236, 1.2, 1.25, 55, 0.5], [330, 0.95, 1.2, 57, 0.6], [207, 0.95, 1.35, 60, 0.7], [268, 0.75, 1.4, 50, 0.6],
      [190, 0.34, 1.0, 55, 0.95], [349, 0.42, 1.55, 58, 0.95], [212, 0.02, 1.15, 48, 0.9, 1], [330, 0.12, 0.9, 48, 0.85],
      [16, 1.02, 1.35, 62, 0.7], [163, 0.78, 1.9, 58, 0.9], [70, 1.42, 1.0, 47, 0.5], [24, 0.04, 0.92, 51, 1], [156, -0.02, 1.35, 53, 1], [118, 1.12, 1.15, 48, 0.7], [42, 0.66, 1.75, 47, 0.9],
    ];
    const leaves = list.map(([deg, e0, drop, L, hang, old], i) => ({ A: arch([top[0] + Math.cos((deg / 180) * PI) * 3, top[1] - (deg > 180 ? 0 : 1) + e0 * 3 - 2, Math.sin((deg / 180) * PI) * 3], (deg / 180) * PI, e0, drop, L, { turn: (q() - 0.5) * 0.5 }), hang, old, i, far: deg > 180 }));
    const paint = (l) => palmLeaf(ctx, see, l.A, { seed: l.i + 1, hang: l.hang, len: 14 + q() * 2.4, tone: l.old ? PALM_OLD : PALM, rib: l.old ? '#a08648' : '#b9b45c' });
    soilShadow(ctx, -48, -4, 76.4, 2.4);
    leaves.filter((l) => l.far).forEach(paint);
    // みき
    const S = tube(ctx, [[-28, 77], [-25, 64], [-14, 42], [1, 16], [10, -8], [12, -31]], [10.8, 7, 6, 5.7, 5.5, 5.5], [[92, 82, 70], [150, 138, 120], [206, 196, 178]], { n: 60, edge: '#4a4034', edgeW: 0.55, foot: true });
    const [rings, hi, crack] = [[], [], []];
    for (let i = 3; i < 58; i += 1.5 + q() * 0.7) {
      const k = Math.floor(i);
      const [a, b] = [S.up[k], S.down[k]];
      const [tx, ty] = [S.c[k + 1][0] - S.c[k - 1][0], S.c[k + 1][1] - S.c[k - 1][1]];
      const tl = Math.hypot(tx, ty);
      const bow = 0.8 + q() * 0.5;
      const m = [S.c[k][0] + (tx / tl) * bow + (q() - 0.5) * 0.4, S.c[k][1] + (ty / tl) * bow];
      rings.push([a, m, b].map((p) => p));
      hi.push([a, m, b].map(([x, y]) => [x + 0.1, y + 0.75]));
    }
    for (let i = 0; i < 16; i++) { const k = 2 + Math.floor(q() ** 1.6 * 30); const v = q(); const g = (j) => [S.up[j][0] + (S.down[j][0] - S.up[j][0]) * v, S.up[j][1] + (S.down[j][1] - S.up[j][1]) * v]; crack.push([g(k), g(k + 2)]); }
    for (const [l, c, w] of [[hi, 'rgba(240,234,218,0.5)', 0.45], [rings, 'rgba(66,54,42,0.72)', 0.5]]) {
      ctx.beginPath();
      for (const s of l) trace(ctx, s, false);
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    lines(ctx, crack, 'rgba(66,54,42,0.5)', 0.3);
    // み: はの つけねに 2つの ふさで さがる。ふさの えを 先に 描き、つけねは みきの かげに かくす
    const stems = [[[10, -28], [3, -26], [-2, -19]], [[14, -28], [21, -26], [26, -20]], [[11, -28], [8, -22], [6, -16]], [[14, -28], [17, -21], [18, -16]]];
    stems.forEach((s) => stroke(ctx, s, '#8f8a48', 1.5));
    const nuts = [[3.4, -21, 4.2, 1.9], [20, -21.6, 4.2, 1.2], [-2.8, -16, 4.7, 2.2], [26.4, -16.6, 4.6, 0.9], [8.6, -17, 4.3, 1.7], [3, -10.8, 5, 1.8], [20.6, -11.8, 4.9, 1.3]];
    nuts.forEach(([x, y, r, a], i) => palmNut(ctx, x, y, r, a, i + 1));
    leaves.filter((l) => !l.far).forEach(paint);
    // はの つけねの かたまり（ちゃいろの せんい）: さいごに かさねて、はの じくの はしを 中に かくす（かくさないと まるい ぼうの はしが 見える）
    const husk = [[8.6, -22], [7.4, -27], [8, -31.4], [10, -30], [11.4, -33], [13, -30.4], [15, -32.4], [16.4, -30], [17, -27], [15.6, -22], [12, -20.4]];
    shape(ctx, husk, lgrad(ctx, 6, -30, 18, -27, ['#b0a266', '#8a7f48', '#575030']), 'rgba(60,54,30,0.8)', 0.35);
    within(ctx, husk, () => lines(ctx, Array.from({ length: 16 }, () => { const x = 7 + q() * 10; const y = -34 + q() * 8; return [[x, y], [x + (12 - x) * 0.3 + (q() - 0.5), y + 5]]; }), 'rgba(60,46,24,0.55)', 0.3));
  },
};

// ---------- モミノキ（モミ） ----------
// 木 ぜんたい（えだが だんに なった さんかくの 形が 名物。ヤシノキ・バオバブと おなじ 例外）。
// さんかくを つみかさねると おもちゃの クリスマスツリーに 見える → えだを 1本ずつ、みきから 出る むき（まわり ぐるり）・長さ・たれかたを かえて 出し、
// えだから 両がわへ 出る 小えだで 平たい はの 面を 作る。えだの うえは 光で あかるく、おくと みきの ちかくは くらい。だんと だんの あいだは すきまを のこす
const FIR = [[14, 34, 26], [24, 54, 36], [38, 78, 48], [58, 104, 60], [88, 134, 78], [126, 164, 100], [168, 194, 128]];
function firBranch(at, phi, e0, lift, L, q, dark, f, out, thin = 0, low = false) {
  const A = arch(at, phi, e0, -lift, L, { n: 10, pow: 2, turn: (q() - 0.5) * 0.5 });
  const N = Math.max(5, Math.round(L / (Math.sin(phi) < -0.4 ? 3.8 : 2.5))); // むこうがわの えだは ほとんど かくれるので まばらで よい
  // 小えだ 1本: ぎざぎざの ふちの ほそながい 葉の ふさ（1つずつ 長さと むきが ちがう）
  // thin = かくれる ところ（みきの うしろ・したの だんの えだの つけね ちかく）では ふさの ぎざぎざを はぶき、はの すじも 入れない（おもさを へらす。上の だんまで まびくと 白い 点が すけて 見えるので、まびくのは したの だんだけ）
  const back = Math.sin(phi) < -0.2;
  let skip = 0;
  const tuft = (p, d, l, w, shine, hidden = false) => {
    const e = add(p, d, l);
    const [a, b] = [f(p), f([e[0], e[1] - l * 0.12, e[2]])];
    const dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // 見る むきで みじかく 見える 小えだも、はの あつみの ぶんは のこる
    const [ux, uy] = [(b[0] - a[0]) / dl, (b[1] - a[1]) / dl];
    const len = Math.max(dl, l * 0.4);
    const pts = [];
    const K = Math.max(2, Math.round(len / 1.5));
    const pt = (t, v) => [a[0] + ux * len * t - uy * v, a[1] + uy * len * t + ux * v];
    const wid = (t) => (w / 2) * (0.75 + 0.5 * Math.sin(Math.min(1, t * 1.3) * PI * 0.8)) * (1 - 0.6 * t * t);
    for (let k = 0; k < K; k++) pts.push(pt((k + 0.05) / K, -wid(k / K) * 0.36), pt((k + 1.25) / K, -wid((k + 0.7) / K) * (0.95 + q() * 0.5)));
    pts.push(pt(1.12 + q() * 0.1, 0));
    for (let k = K - 1; k >= 0; k--) pts.push(pt((k + 1.25) / K, wid((k + 0.7) / K) * (0.95 + q() * 0.5)), pt((k + 0.05) / K, wid(k / K) * 0.36));
    // はの すじ（とおくでも はりの ような はに 見える ように、ふさの 中に ほそい 線を 入れる）
    const hair = [];
    if (dark > 0.05) for (let k = q() < 0.5 ? 0 : 1; k < K; k += 2) { const v = (q() < 0.5 ? 1 : -1) * wid((k + 0.5) / K); hair.push([pt(k / K, v * 0.1), pt((k + 0.9) / K, v * (0.7 + q() * 0.4))]); }
    if (hidden && low && ++skip % 5 < 3) return; // したの こんだ ところは 上の だんの はで かくれるので、5つに 3つ はぶく
    out.push(hidden ? [back ? pts.filter((_, i) => i <= K * 2 ? i % 2 || i === K * 2 : i % 2) : pts, shine, []] : [pts, shine, hair]);
  };
  const side = Math.cos(phi) * -0.07; // 左がわの えだは すこし あかるい
  for (let k = 0; k < N; k++) {
    const u = 0.12 + (k / N) * 0.88;
    const a = pick(A, u);
    for (const sg of [-1, 1]) {
      const l = (2.6 + L * 0.3 * Math.sin(Math.min(1, (1 - u) * 1.5 + 0.12) * PI * 0.5) * (u < 0.3 ? 0.6 : 1)) * (0.75 + q() * 0.5);
      const b = 0.95 + (q() - 0.5) * 0.4;
      const d = unit(add(add(a.t, a.s, sg * Math.tan(Math.min(1.2, b))), [0, 1, 0], -0.12 + q() * 0.2));
      tuft(a.p, d, l, 2.8, dark + 0.5 * u * u + side + (q() - 0.5) * 0.26, u < thin);
    }
    tuft(a.p, unit(add(a.t, [0, 1, 0], 0.22 + q() * 0.3)), 2.6 + q() * 1.6, 2.3, dark + 0.14 + 0.5 * u + side + (q() - 0.5) * 0.2, u < thin * 0.8);
  }
  tuft(A[10].p, A[10].t, 3.2 + q(), 2, dark + 0.62 + side);
  return A;
}

// うえの えだに 立つ 小さな み（木 ぜんたいの 絵。よく 見える ように じっさいの 2ばい くらいに 大きく した）。
// よこの しまを 入れると イモムシや ろうそくに 見えるので、ななめの こまかい うろこに する
function firConeFar(ctx, x, y, h, w, lean) {
  const P = (pts) => place(pts, x, y, lean);
  const out = P([[-w * 0.3, 0], [-w * 0.5, -h * 0.28], [-w * 0.47, -h * 0.68], [-w * 0.24, -h * 0.95], [w * 0.04, -h], [w * 0.3, -h * 0.93], [w * 0.48, -h * 0.66], [w * 0.5, -h * 0.28], [w * 0.3, 0]]);
  shape(ctx, out, lgrad(ctx, x - w * 0.5, 0, x + w * 0.5, 0, ['#d2d09c', '#aaa269', '#6f653b']), 'rgba(70,58,32,0.9)', 0.32);
  const s = [];
  for (let r = 0; r < 9; r++) for (let k = -1; k <= 1; k++) { const X = (k + (r % 2) * 0.5 - 0.25) * w * 0.3; if (Math.abs(X) > w * 0.36) continue; const Y = -h * (0.08 + r * 0.1); s.push(P([[X - w * 0.13, Y - w * 0.1], [X, Y + w * 0.08], [X + w * 0.13, Y - w * 0.1]])); }
  lines(ctx, s, 'rgba(84,66,34,0.65)', 0.3);
}

// 2まいめ: ひらたい は 1まい。b = つけね、a = むき、l = 長さ。先は まるく、まんなかが すこし へこむ（とがらせると スギに なる）
const flatNeedle = (b, a, l, w, bend) => {
  const at = (t, v) => { const f = a + bend * t; const x = b[0] + Math.cos(a + bend * t * 0.5) * l * t; const y = b[1] + Math.sin(a + bend * t * 0.5) * l * t; return [x - Math.sin(f) * v * w, y + Math.cos(f) * v * w]; };
  return { pts: [at(0, -0.22), at(0.12, -0.5), at(0.55, -0.54), at(0.94, -0.44), at(1, -0.22), at(0.965, 0), at(1, 0.22), at(0.94, 0.44), at(0.55, 0.54), at(0.12, 0.5), at(0, 0.22)], at };
};

// 小えだ: は は 左右 2れつに 分かれて ならぶ（くしの 歯の よう）。ななめ上から 見るので、むこうがわの れつは みじかく 見える。
// 1まいずつ むき・長さ・まがりを かえる。ところどころ うらがえった は を まぜ、うらの 2本の 白っぽい すじを 見せる
const FIR_TOP = [[24, 66, 42], [36, 86, 52], [52, 108, 62], [78, 134, 76]];
function firTwig(q, pts, w, L, { gap = 2.1, from = 0.05 } = {}) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const n = Math.round(total / gap);
  const c = resample(pts, n + 1);
  const T = { far: [], near: [], c, pts, w };
  for (let i = Math.round(from * n); i <= n; i++) {
    const [p0, p1] = [c[Math.max(0, i - 1)], c[Math.min(n, i + 1)]];
    const ta = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    const u = i / n;
    const up = Math.cos(ta) < 0 ? 1 : -1; // 上がわ（むこう）が 進む むきの どちらか
    for (const sg of [up, -up]) {
      const far = sg === up;
      const l = L * (far ? 0.74 : 1) * (u > 0.86 ? 1 - (u - 0.86) * 2.6 : 1) * (0.86 + q() * 0.24);
      const a = ta + sg * (1.2 - 0.62 * u ** 5 + (q() - 0.5) * 0.24);
      const b = [c[i][0] - Math.sin(ta) * sg * w * 0.24, c[i][1] + Math.cos(ta) * sg * w * 0.24];
      T[far ? 'far' : 'near'].push({ ...flatNeedle(b, a, l, 1.75 + q() * 0.3, -sg * (0.12 + q() * 0.22)), k: far ? 0.5 * q() : 0.35 + q() * 0.65, under: q() < 0.085 });
    }
  }
  return T;
}
function firNeedles(ctx, list) {
  const cols = steps(FIR_TOP, 5);
  const g = Array.from({ length: 5 }, () => []);
  // となりの はの 上に かさなる ふちを 出す ため、5まいおきに 分けて ぬる
  for (let m = 0; m < 3; m++) {
    for (const l of g) l.length = 0;
    const [mid, pale, band] = [[], [], []];
    list.forEach((d, i) => {
      if (i % 3 !== m) return;
      if (d.under) { pale.push(d.pts); band.push([-0.26, 0.26].map((v) => [0.1, 0.5, 0.92].map((t) => d.at(t, v)))); } else { g[Math.min(4, Math.floor(d.k * 5))].push(d.pts); mid.push([0.06, 0.4, 0.7, 0.94].map((t) => d.at(t, 0.02))); }
    });
    g.forEach((l, i) => polys(ctx, l, cols[i], 'rgba(12,40,24,0.75)', 0.28));
    polys(ctx, pale, '#86ac74', 'rgba(24,60,34,0.75)', 0.28);
    lines(ctx, band.flat(), '#e4eedd', 0.5);
    lines(ctx, mid, 'rgba(12,44,26,0.5)', 0.3); // おもての まんなかの みぞ
    lines(ctx, mid.map((s) => s.map(([x, y]) => [x - 0.36, y - 0.3])), 'rgba(186,222,164,0.42)', 0.32);
  }
}

// みを 近くで 見た ところ: まっすぐ 立つ つつ。うろこ（はばの ひろい おうぎ形）が らせんに びっしり ならび、あいだから ほそい したの ような 先が のぞく。
// きみどりの うろこを 横の だんに そろえて ならべ、とげの ような 先を つけると、トウモロコシ・サボテン・パイナップルに 見えた（名前なしで 見て もらった とき）。
// だから 色は じゅくしかけの はい茶（わかい みだけ みどりを のこす）、ならびは 1まいずつ 137.5度 まわる ほんものと 同じ らせん、
// 先は とげで なく うろこに ねた 小さな 三角に する。形も 下が ふくらみ 上へ すこし ほそい。
// 上の うろこから 下の うろこへ かさねる（下の うろこが 上の うろこの つけねを かくす。上へ むかって ひらく 実物と 同じ じゅん）
function firCone(ctx, x, y, h, w, lean, seed, green = 0) {
  const q = seeded(seed);
  const P = (p) => place(p, x, y, lean);
  // t = 0 が 下、1 が てっぺん
  const R = (t) => (w / 2) * (1.04 - 0.26 * t) * (t < 0.16 ? 0.55 + 0.45 * Math.sin((t / 0.16) * PI * 0.5) : t > 0.74 ? Math.sqrt(Math.max(0, 1 - ((t - 0.74) / 0.26) ** 2)) : 1);
  const body = [];
  for (let i = 0; i <= 14; i++) body.push([-R(i / 14), -h * (i / 14)]);
  for (let i = 14; i >= 0; i--) body.push([R(i / 14), -h * (i / 14)]);
  const tone = [[74, 56, 38], [118, 92, 62], [150, 122, 84], [180, 152, 110], [208, 184, 142]].map((c, i) => mix(c, [[62, 74, 40], [96, 116, 64], [124, 146, 84], [152, 172, 106], [182, 198, 136]][i], green));
  shape(ctx, P(body.map(([a, b]) => [a * 0.95, b * 0.97])), rgb(tone[0]), '#46321f', 0.4);
  const cw0 = w * 0.235; // うろこの はばの はんぶん
  const n = Math.round((h / 2.05) * ((PI * w) / (cw0 * 2)) * 0.86);
  const A = 2.39996;
  const g = [];
  for (let i = n; i >= 0; i--) {
    const t = clamp((i + 0.4 + (q() - 0.5) * 0.7) / (n + 1));
    const th = ((i * A + seed + PI) % TAU) - PI + (q() - 0.5) * 0.16;
    if (Math.abs(th) > 1.62) continue;
    const dome = clamp((t - 0.74) / 0.26);
    const [sn, cs] = [Math.sin(th), Math.cos(th)];
    const cx = R(t) * sn;
    const cw = cw0 * Math.max(0.3, cs) * (1 - 0.45 * dome) * (0.9 + q() * 0.2);
    const sh = 3.7 * (1 - 0.3 * dome) * (0.88 + q() * 0.24);
    const y0 = -h * t * 0.985 + (1 - Math.max(0, cs)) * (0.9 + dome * 1.4) + dome * 0.6;
    const low = Math.min(y0 + sh * 0.7, 0.8); // いちばん 下の うろこは つけねより 下へ 出さない
    const o = sn * 0.75; // はしの うろこは 外へ すこし ひらく
    const lx = q() * 0.5 - 0.25;
    const fan = P([[cx - cw * 0.45, low], [cx - cw * 0.92, y0 - sh * 0.2], [cx - cw * 0.94 + o * 0.6, y0 - sh * 0.58], [cx - cw * 0.4 + o, y0 - sh * 0.94], [cx + cw * 0.35 + o + lx, y0 - sh], [cx + cw * 0.93 + o * 0.6, y0 - sh * 0.62], [cx + cw * 0.92, y0 - sh * 0.2], [cx + cw * 0.45, low]]);
    const k = clamp(0.62 - 0.46 * Math.sin(th + 0.5) + (q() - 0.5) * 0.4);
    g.push({ fan, c: Math.min(3, Math.floor(k * 4)), rim: P([[cx - cw * 0.72 + o * 0.7, y0 - sh * 0.66], [cx - cw * 0.3 + o, y0 - sh * 0.84], [cx + cw * 0.3 + o, y0 - sh * 0.86]]),
      dusk: P([[cx - cw * 0.55, y0 + sh * 0.05], [cx, y0 - sh * 0.1], [cx + cw * 0.55, y0 + sh * 0.05]]),
      // ほそい 先: うろこの うらから 出て、上の うろこに ねる 小さな 三角。りんかくでは 少しだけ 外へ 出る
      tip: P([[cx - 0.55 * Math.max(0.5, cs) + o * 0.8, y0 - sh * 0.86], [cx + o * 1.5 + lx, y0 - sh * (1.3 + q() * 0.22)], [cx + 0.55 * Math.max(0.5, cs) + o * 0.8, y0 - sh * 0.88]]) });
  }
  // 1まいずつ 重ねると おそいので、となりと かさならない 小さな くみ（つづく 5まいは 72度 ずつ はなれる）ごとに まとめて ぬる
  const [edge, tip, tipEdge] = [`rgba(${mix([62, 42, 24], [52, 62, 28], green).map(Math.round).join(',')},0.85)`, rgb(mix([214, 188, 134], [196, 196, 128], green)), 'rgba(84,60,32,0.8)'];
  for (let i = 0; i < g.length; i += 3) {
    const part = g.slice(i, i + 3);
    polys(ctx, part.map((d) => d.tip), tip, tipEdge, 0.2);
    for (let c = 0; c < 4; c++) polys(ctx, part.filter((d) => d.c === c).map((d) => d.fan), rgb(tone[c + 1]), edge, 0.32, true);
    lines(ctx, part.map((d) => d.rim), 'rgba(255,244,214,0.45)', 0.42);
    lines(ctx, part.map((d) => d.dusk), 'rgba(60,40,22,0.22)', 0.9);
  }
  within(ctx, P(body), () => {
    glow(ctx, x + w * 0.42, y - h * 0.45, w * 0.36, h * 0.62, '48,32,16', 0.42);
    glow(ctx, x - w * 0.2, y - h * 0.6, w * 0.24, h * 0.4, '255,248,224', 0.24);
    glow(ctx, x, y, w * 0.7, 6, '36,28,12', 0.6);
  });
}

const firTree = {
  group: 'pine', level: 2, similar: ['cedar', 'blackPine'],
  box: [-52, -85, 52, 80],
  draw(ctx) {
    const q = seeded(41);
    const f0 = flat(0.13); // ほんの すこし 見おろす: えだの うえの 面が 見え、だんに なる
    const G = 77;
    const f = (p) => { const [x, y] = f0(p); return [x, y + G]; };
    const H = 157;
    soilShadow(ctx, -20, 20, G + 0.4, 2.2);
    tube(ctx, [[-0.4, G + 0.6], [0.2, G - 14], [0, 20], [0.3, -30], [0, -72]], [7.2, 5.6, 4.6, 2.8, 0.9], [[74, 70, 64], [124, 119, 110], [176, 170, 158]], { n: 40, edge: '#403c36', edgeW: 0.5, foot: true });
    const S = Array.from({ length: 16 }, () => { const y = G - 1 - q() * 26; const x = -2.6 + q() * 5; return [[x, y], [x + (q() - 0.5) * 0.4, y - 1.5 - q() * 3]]; });
    lines(ctx, S, 'rgba(52,46,40,0.55)', 0.35);
    // かれおちた したえだの あと（みきが つるりと した ぼうだと、かざりの 木の 台に 見える）
    for (const [y, sg, l] of [[53, 1, 6], [58.5, -1, 4.6], [47.5, -1, 6.5]]) tube(ctx, [[0, y + 0.6], [sg * l * 0.6, y - 0.2], [sg * l, y - 1.4]], [1.3, 0.9, 0.4], [[74, 70, 64], [124, 119, 110], [160, 154, 142]], { n: 10, lv: 2, edge: '#403c36', edgeW: 0.3 });
    const dq = seeded(9);
    const T = 10; // だんの 数（多いと すきまが なくなり、かざりつけ用に かりこんだ クリスマスツリーに 見える）
    const tops = []; // みを つける ところ（うえの だんの、よこへ 出た えだの とちゅう）
    const cols = steps(FIR, 9);
    const put = (list) => {
      const g = Array.from({ length: 9 }, () => [[], []]);
      for (const [p, s, hair] of list) { const c = g[Math.max(0, Math.min(8, Math.floor(s * 9)))]; c[0].push(p); c[1].push(...hair); }
      g.forEach(([l, h], i) => { polys(ctx, l, cols[i]); lines(ctx, h, i % 2 ? cols[Math.min(8, i + 2)] : cols[Math.max(0, i - 2)], 0.26); });
    };
    for (let t = 0; t < T; t++) {
      const u = t / (T - 1);
      const h = 36 + (H - 52) * (1 - (1 - u) ** 1.12) + (q() - 0.5) * 2.4;
      const R = 43 * (1 - u) ** 0.9 + 6;
      const n = Math.round(8 - 2 * u);
      const a0 = q() * TAU;
      const list = Array.from({ length: n }, (_, i) => ({ phi: a0 + ((i + (q() - 0.5) * 0.6) / n) * TAU, r: R * (0.72 + q() * 0.4), dh: (q() - 0.5) * 4 }));
      const back = [];
      const front = [];
      for (const { phi, r, dh } of list.sort((p, s) => Math.sin(p.phi) - Math.sin(s.phi))) {
        const z = Math.sin(phi);
        const e0 = -0.16 + 0.75 * u * u + (q() - 0.5) * 0.18;
        const A = firBranch([0, h + dh, 0], phi, e0, 0.42 + q() * 0.2, r, q, z < -0.2 ? 0.02 : 0.2 + 0.06 * z, f, z < -0.2 ? back : front, z < -0.2 ? (t < 7 ? 0.6 : 0.3) : t < 7 ? 0.5 : 0, t < 5);
        if (t > 5 && t < T - 1 && Math.abs(z) < 0.85) tops.push(f(pick(A, 0.62 + q() * 0.2).p));
      }
      put(back);
      // まびいた ところの うしろに、くらい おくの はを 1つの ぎざぎざの 形で しく（みきの ちかくは 光が とどかず くらい）
      if (t < 8) {
        const deep = [];
        for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; const k = (i % 2 ? 0.8 : 1) * (0.86 + dq() * 0.28); deep.push([Math.cos(a) * R * (t < 5 ? 0.46 : 0.34) * k, G - h * Math.cos(0.2) + 2 + Math.sin(a) * 6.6 * k]); }
        polys(ctx, [deep], cols[t % 2 ? 1 : 2]);
      }
      put(front);
    }
    // てっぺんの ほそい め（1本だけ まっすぐ）
    const tip = [];
    for (const [phi, r] of [[2.7, 6.5], [0.2, 6], [1.3, 5]]) firBranch([0, H - 13, 0], phi, 0.75, 0.2, r, q, 0.25, f, tip);
    firBranch([0, H - 13, 0], 0.4, 1.5, 0.06, 15, q, 0.3, f, tip);
    put(tip);
    // み: うえの ほうの えだに だけ、まっすぐ 立つ。えの ほうを 葉に うずめる
    // 左右の おなじ 高さに 1つずつ 立てると、ろうそくや かざりに 見える → 高さを ずらし、2つ よりそう ところと 1つだけの ところを 作る（tops の 何ばんめか・高さ）
    const cones = [[8, 10.4], [5, 12.6], [7, 10.2], [0, 11.4], [2, 13]].map(([i, h]) => [...tops[i], h]);
    for (const [x, y, h] of cones) {
      firConeFar(ctx, x, y + 0.8, h, h * 0.36, (q() - 0.5) * 0.12);
      const root = [];
      for (const phi of [0.5, PI - 0.5]) firBranch([x, 0, 0], phi + (q() - 0.5) * 0.4, 0.25, 0.2, 2.6, q, 0.32, (p) => [p[0], -p[1] + p[2] * 0.2 + y + 0.4], root);
      put(root);
    }
  },
};

// ---------- ヤツデ ----------
// うちわの ように 大きく、あつくて つやつやの は（7〜9つに わかれる。「8つ」に なる ことは すくない ので 8つには しない）。えの つけねから 1本ずつ 白っぽい すじ。
// 太い 指を ならべた 手や ヤシに 見えない ように、わかれた 1つずつは まんなかが ふくらむ だ円で 先が とがり、あいだは まるく あける（つけねで ほそく くびれる）。
// 花は はの 上に ぬけて 立つ くきが 白く えだわかれして、先に 1つずつ まるい たま。たまは 小さな 花の あつまりで、おしべが まち針の ように 出る
const LOBES = {
  9: [[0, 1], [0.6, 0.97], [-0.6, 0.98], [1.2, 0.9], [-1.2, 0.88], [1.82, 0.76], [-1.82, 0.78], [2.5, 0.56], [-2.5, 0.54]],
  7: [[0, 1], [0.7, 0.96], [-0.7, 0.94], [1.42, 0.84], [-1.42, 0.86], [2.22, 0.62], [-2.22, 0.6]],
};
function fatsiaLeaf(ctx, x, y, R, axis, n, { squash = 1, tilt = 0, sag = 0, seed = 1, dim = 0, narrow = 1 } = {}) {
  const q = seeded(seed * 193 + 5);
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  // はの 面の 点（つけねからの むき a、きょり r）→ 絵の 点。squash = ななめを むいて せまく 見える ぐあい（tilt の むきに つぶす）、sag = 先が たれる
  const map = (px, py) => {
    const c = Math.cos(axis), s = Math.sin(axis);
    const [X, Y] = [(px * c - py * s) * R, (px * s + py * c) * R];
    const u = (X * ct + Y * st) * squash;
    const v = -X * st + Y * ct;
    return [x + u * ct - v * st, y + u * st + v * ct + sag * R * (px * px + py * py)];
  };
  const list = LOBES[n].map(([a, l]) => ({ a: a + (q() - 0.5) * 0.08, l: l * (0.96 + q() * 0.08), bend: (q() - 0.5) * 0.16 - Math.sign(a) * 0.05, w: (0.9 + q() * 0.16) * narrow })).sort((p, r) => p.a - r.a);
  const half = (n === 9 ? 0.142 : 0.165);
  const prof = (t) => (t < 0.66 ? 0.56 + 0.44 * Math.sin(clamp((t - 0.36) / 0.3) * PI * 0.5) : Math.cos(((t - 0.66) / 0.34) * PI * 0.5) ** 1.12);
  // わかれた 1つの 中の 点: t = つけね → 先、v = -1〜1
  const at = (L, t, v) => {
    const r = t * L.l;
    const b = L.a + L.bend * Math.max(0, t - 0.3);
    const h = half * L.w * (0.62 + 0.38 * L.l) * prof(t) * v;
    return map(Math.cos(b) * r - Math.sin(b) * h, Math.sin(b) * r + Math.cos(b) * h);
  };
  const edge = (L, sg) => {
    const out = [at(L, 0.46, sg), at(L, 0.56, sg)];
    for (const [t0, d] of [[0.64, 1], [0.73, 1], [0.815, 0.9], [0.89, 0.7]]) {
      const k = 0.8 + q() * 0.5;
      out.push([...at(L, t0 + 0.035, sg * (1 + 0.1 * d * k)), 1], at(L, t0 + 0.05, sg * (1 - 0.04 * d)));
    }
    return out;
  };
  const out = [];
  list.forEach((L, i) => {
    const N = list[(i + 1) % list.length];
    out.push(...edge(L, -1), [...at(L, 1, 0), 1], ...edge(L, 1).reverse());
    // となりとの あいだ: まるい くぼみ。えの がわ（さいごと さいしょの あいだ）は つけねまで ふかく くぼむ
    if (i < list.length - 1) { const m = (L.a + N.a) / 2; const r = 0.3 + 0.06 * Math.min(L.l, N.l); out.push(map(Math.cos(m) * r, Math.sin(m) * r)); } else out.push(map(Math.cos(L.a + 0.3) * 0.13, Math.sin(L.a + 0.3) * 0.13), [...map(-0.02, 0), 1], map(Math.cos(N.a - 0.3) * 0.13, Math.sin(N.a - 0.3) * 0.13));
  });
  const D = (c) => rgb(mix(c, [16, 48, 32], dim));
  shape(ctx, out, rgrad(ctx, x - R * 0.25, y - R * 0.3, R * 1.35, [D([44, 110, 58]), D([42, 112, 56]), D([32, 94, 48]), D([22, 74, 40])]), '#1c4a2a', 0.32);
  within(ctx, out, () => {
    // まんなかの すじで おれて いる: 光の あたる がわは あかるく、はんたいは くらい
    const [lo, hi, soft] = [[], [], []];
    list.forEach((L, i) => {
      const m = at(L, 0.6, 0);
      const e = at(L, 0.6, 1);
      const sun = (e[0] - m[0]) * -0.55 + (e[1] - m[1]) * -0.83 > 0 ? 1 : -1;
      const band = (v0, v1, t0, t1) => { const a = [], b = []; for (let k = 0; k <= 8; k++) { const t = t0 + ((t1 - t0) * k) / 8; const f = Math.sin((k / 8) * PI) ** 0.6; const vm = (v0 + v1) / 2; a.push(at(L, t, sun * (vm + (v0 - vm) * f))); b.push(at(L, t, sun * (vm + (v1 - vm) * f))); } return [...a, ...b.reverse()]; };
      const full = [];
      for (let k = 0; k <= 8; k++) full.push(at(L, 0.12 + 0.88 * (k / 8), 0));
      for (let k = 8; k >= 0; k--) full.push(at(L, 0.12 + 0.88 * (k / 8), -sun * 1.2));
      lo.push(full);
      // つや: あつい はの 上の はっきり した 光の 帯。わかれた 1つずつの 左上がわだけに つけ、長さを かえる。まんなかほど 白い
      if (i % 2 === 0 || q() < 0.35) {
        const [t0, t1] = [0.34 + q() * 0.14, 0.72 + q() * 0.18];
        for (let k = 0; k < 6; k++) hi.push([band(0.2 + k * 0.045, 0.84 - k * 0.045, t0 + k * 0.028, t1 - k * 0.028), 0.09 + k * 0.022]);
      } else soft.push(band(0.24, 0.72, 0.4, 0.7));
    });
    polys(ctx, lo, 'rgba(6,34,22,0.28)', null, 0, true);
    for (const h of soft) shape(ctx, h, `rgba(190,226,190,${0.13 - dim * 0.1})`);
    // よこの すじ: まんなかの すじから 出て、先の ほうへ なめらかに まがり、ふちの 手前で きえる（まっすぐ おれた 線だと ひびわれに 見える）
    const [vs, thin] = [[], []];
    for (const L of list) for (let k = 0; k < 5; k++) for (const sg of [-1, 1]) {
      const t = 0.3 + k * 0.115 + (sg > 0 ? 0.04 : 0) + (q() - 0.5) * 0.03;
      const c = Array.from({ length: 7 }, (_, m) => { const v = (m / 6) * 0.84; return at(L, Math.min(0.97, t + 0.05 * v + 0.12 * v * v), sg * v); });
      vs.push(c.slice(0, 5));
      thin.push(c.slice(4));
    }
    lines(ctx, vs, 'rgba(178,212,150,0.4)', 0.24);
    lines(ctx, thin, 'rgba(178,212,150,0.2)', 0.18);
    for (const [h, al] of hi) shape(ctx, h, `rgba(236,250,238,${al * (1 - dim * 1.6)})`);
    glow(ctx, x, y, R * 0.2, R * 0.2, '196,224,150', 0.35);
  });
  // まんなかの すじ（つけねが 太く、先は ほそい）
  const ribs = list.map((L) => { const a = [], b = []; for (let k = 0; k <= 6; k++) { const t = (k / 6) * 0.95; const c = at(L, t, 0); const d = at(L, t + 0.02, 0); const l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1; const w = 0.72 * (R / 40) * (1 - 0.8 * t); a.push([c[0] - ((d[1] - c[1]) / l) * w, c[1] + ((d[0] - c[0]) / l) * w]); b.push([c[0] + ((d[1] - c[1]) / l) * w, c[1] - ((d[0] - c[0]) / l) * w]); } return [...a, ...b.reverse()]; });
  polys(ctx, ribs, '#c6dc9a', 'rgba(30,72,36,0.55)', 0.22, true);
  shape(ctx, ell(...map(0, 0), R * 0.05, R * 0.05, 12), '#cfe2a6');
  return out;
}

// 花の たま: まんなかから 小さな えが 放射に 出て、先に 1つずつ 5まいの 花びらの 小さな 花。そとがわは おしべの 先が まち針の ように 出る。
// 1つの まるに 白い 点を ちらすと 綿棒や ピンポン玉に、花を すきまなく つめると 毛糸の ぽんぽんに 見えるので、花と 花の あいだに みどりの えを のぞかせ、球の 上に 花を 1つずつ ならべ、右下は 灰みどりの かげに する
function fatsiaBall(ctx, x, y, R, seed, bud = false) {
  const q = seeded(seed * 57 + 11);
  const n = bud ? 40 : 46;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const z = 1 - (1.25 * (i + 0.5)) / n;
    const a = i * 2.39996 + seed + (q() - 0.5) * 0.3;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    pts.push([Math.cos(a) * r, Math.sin(a) * r, z]);
  }
  pts.sort((a, b) => a[2] - b[2]);
  if (bud) {
    shape(ctx, ell(x, y, R * 0.8, R * 0.8, 16), '#7f9a58', null);
    const g = [[], [], []];
    for (const [a, b, z] of pts) g[Math.max(0, Math.min(2, Math.floor((0.5 - a * 0.3 - b * 0.4 + z * 0.2 + (q() - 0.5) * 0.3) * 3)))].push(ell(x + a * R * 0.88, y + b * R * 0.88, R * 0.17, R * 0.17, 7));
    g.forEach((l, i) => polys(ctx, l, ['#8aa45e', '#b2c684', '#d8e2b0'][i], 'rgba(70,92,44,0.7)', 0.22));
    return;
  }
  const at = ([a, b], k) => [x + a * R * k, y + b * R * k];
  const jit = pts.map((p) => ({ p, k: 0.84 + q() * 0.2 }));
  shape(ctx, ell(x, y, R * 0.5, R * 0.5, 14), rgrad(ctx, x - R * 0.2, y - R * 0.25, R * 0.66, ['#b4c48c', '#93a76c', '#7d925a']));
  lines(ctx, jit.map(({ p, k }) => [at(p, 0.12), at(p, k)]), '#8fa566', 0.62);
  lines(ctx, jit.map(({ p, k }) => [at(p, 0.12), at(p, k)]), '#c3d09c', 0.34);
  // むこうの 花から 手前へ 3だんに 分けて ぬる（1かいで ぬると、線だけが 重なって あみの ように 見える）
  for (const [z0, z1] of [[-1, 0.1], [0.1, 0.55], [0.55, 1.1]]) {
    const g = [[], [], []];
    const [st, tips, eye] = [[], [], []];
    for (const { p, k } of jit) {
      if (p[2] < z0 || p[2] >= z1) continue;
      const [cx, cy] = at(p, k);
      const s = R * (0.215 + 0.055 * p[2]);
      const r0 = q() * TAU;
      const dir = Math.atan2(p[1], p[0]);
      const flat1 = 0.55 + 0.45 * Math.max(0, p[2]); // ふちの 花は よこから 見えるので ひらたい
      const T = (a, l) => { const [u, v] = [Math.cos(a) * l * flat1, Math.sin(a) * l]; return [cx + u * Math.cos(dir) - v * Math.sin(dir), cy + u * Math.sin(dir) + v * Math.cos(dir)]; };
      const f = [];
      for (let i = 0; i < 5; i++) { const a = r0 + (i / 5) * TAU; f.push(T(a - 0.6, s * 0.36), T(a - 0.34, s * 0.88), T(a, s * 1.06), T(a + 0.34, s * 0.88)); }
      g[Math.max(0, Math.min(2, Math.floor((0.58 - p[0] * 0.34 - p[1] * 0.42 + p[2] * 0.12 + (q() - 0.5) * 0.2) * 3)))].push(f);
      if (p[2] > 0.1) eye.push(ell(cx, cy, s * 0.27, s * 0.27, 6));
      const far = p[2] < 0.55;
      for (const d of far ? [-0.22, 0, 0.22] : [0.5, 3.1]) {
        const a = far ? dir + d + (q() - 0.5) * 0.1 : r0 + d;
        const l = R * (far ? 0.2 + q() * 0.06 : 0.17);
        const e = [cx + Math.cos(a) * l, cy + Math.sin(a) * l];
        st.push([[cx, cy], e]);
        tips.push(ell(e[0], e[1], R * 0.036, R * 0.036, 5));
      }
    }
    if (z0 < 0.55) lines(ctx, st, 'rgba(196,204,160,0.95)', 0.26);
    g.forEach((l, i) => polys(ctx, l, ['#e6e6d2', '#fbfaf1', '#ffffff'][i], 'rgba(128,140,92,0.5)', 0.14));
    polys(ctx, eye, '#cdd593');
    if (z0 >= 0.55) lines(ctx, st, 'rgba(196,204,160,0.95)', 0.2);
    polys(ctx, tips, '#ead9a0', 'rgba(140,124,70,0.6)', 0.1);
  }
}

const fatsia = {
  group: 'aralia', level: 2, similar: ['maple', 'figTree'],
  box: [-85, -86, 84, 80],
  draw(ctx) {
    const green = [[84, 116, 60], [134, 166, 88], [184, 206, 136]];
    const pale = [[150, 168, 112], [202, 212, 164], [236, 240, 212]];
    // はの え（ながい。くきの 先に あつまって つく）
    const pet = (pts, w = 3) => tube(ctx, pts, [w * 1.25, w, w * 0.86, w * 0.86], green, { n: 22, edge: '#3f5c2c', edgeW: 0.4 });
    // えは ぜんぶ くきより 先に 描き、つけねを くきの うしろに かくす
    // 左右を 同じ 高さ・同じ まがりに そろえると かざりの もようの ように 見えるので、はの 高さ・むき・えの まがりかたを ぜんぶ かえる
    pet([[2, 20], [-15, 9], [-33, 8], [-51, 7]]);
    pet([[2, 13], [18, -1], [36, -7], [53, -4]]);
    fatsiaLeaf(ctx, -51, 7, 33, 3.3, 7, { squash: 0.8, tilt: 1.2, sag: 0.1, seed: 2, dim: 0.2 });
    fatsiaLeaf(ctx, 53, -4, 29, 0.12, 7, { squash: 0.68, tilt: 1.5, sag: 0.16, seed: 3, dim: 0.16 });
    pet([[1, 29], [15, 27], [34, 38]]);
    pet([[3, 24], [-12, 18], [-26, 29]]);
    // 花の くき: えだの つけねを 先に 描いて、まんなかの くきの 中へ かくす。つぼみの たま（みどり）は ほかの えだに 重ねず、じぶんの えの 先に つける
    const balls = [[5.4, -75, 7.9], [-11.4, -67, 7.1], [21.4, -63.6, 7.3], [-27.4, -48, 7.4], [30, -47, 7], [-44, -52, 6.3], [48, -52, 6.5], [-39.6, -29, 6.4], [43, -33, 6], [12.4, -47.6, 6.2], [-26.6, -67.6, 4.7, 1], [28.4, -29.6, 4.3, 1]];
    const arm = (pts, w) => tube(ctx, pts, [w, w * 0.86, w * 0.8], pale, { n: 16, lv: 3, edge: '#7f9060', edgeW: 0.35 });
    [
      [[17, -11.6], [24, -20], [28, -28]],
      [[-28.4, -21.8], [-36, -34], [-43, -49]], [[33.4, -21.6], [39, -33], [47, -48]],
      [[1.6, 0], [-12, -11], [-26, -19.6], [-38, -28]], [[1.6, -3], [12, -10], [26, -15.4], [42, -30]],
      [[1, -14], [-13, -28], [-26, -45]], [[1, -14], [13, -28], [29, -44]], [[1.6, -40], [-3, -53], [-11, -64]], [[1.8, -36], [11, -51], [21, -61]], [[1.4, -27], [6, -37], [12, -46]],
      [[1.2, -28], [-13, -44], [-25.6, -65]],
    ].forEach((a, i) => arm(a, i === 3 || i === 4 ? 2.6 : i === 0 || i === 10 ? 1.5 : 1.9));
    tube(ctx, [[2, 14], [0.4, -14], [1.6, -43], [5.2, -73]], [4.8, 4, 3, 2.1], pale, { n: 30, lv: 6, edge: '#7f9060', edgeW: 0.4 });
    // くき（ふとい。はの おちた あとの すじ）
    const S = tube(ctx, [[5, 77], [2.6, 54], [1, 30], [2, 9]], [7.4, 6.8, 6.4, 5], [[88, 82, 60], [140, 132, 98], [186, 178, 142]], { n: 30, lv: 9, edge: '#4b442e', edgeW: 0.5, foot: true });
    for (let i = 3; i < 26; i += 4) stroke(ctx, [S.up[i], [S.c[i][0], S.c[i][1] - 1.2], S.down[i]], 'rgba(70,62,40,0.6)', 0.5);
    // くきと 花の くきの さかいめを つつむ 小さな うろこの ような は（まるい くきの はしを かくす）
    [[[-1.4, 13], [-2.2, 8], [-1.6, 2.6, 1], [1, 7], [1.6, 12]], [[5.6, 13], [6.2, 8], [5.4, 1.6, 1], [3, 7], [2.4, 12]], [[-0.8, 15], [-0.2, 10.4], [1.8, 6, 1], [4.2, 10], [4.8, 15], [2, 16]]].forEach((b, i) => shape(ctx, b, lgrad(ctx, -3, 0, 7, 6, [['#c0c896', '#98a470'], ['#aab484', '#7f8c5c'], ['#c8cea0', '#a0aa78']][i]), '#55663a', 0.35));
    balls.forEach(([x, y, r, b], i) => fatsiaBall(ctx, x, y, r, i + 1, !!b));
    // 手前の は
    fatsiaLeaf(ctx, 34, 38, 38, 0.72, 7, { squash: 0.86, tilt: 0.9, sag: 0.05, seed: 5 });
    fatsiaLeaf(ctx, -26, 30, 46, 1.86, 9, { squash: 0.97, tilt: 0.2, seed: 4 });
  },
};

// ---------- ゼンマイ ----------
// はるの め: 1つの 黒っぽい ねもとから ふとい くきが なんぼんも 立ち、先が 平たい うずまきに なる。うずの あいだは 白く あける（あけないと カタツムリや
// ペロペロキャンディに 見える）。うずの うちがわには、これから ひらく 小さな はが おりたたまれて ならぶ。わたげは 茶色から 白の ふさで ところどころに つける
// （ふち ぜんぶを 毛で かこむと 毛虫に 見える）。高く のびた めほど わたげが おちて みどりの くきが 見える
function crozier(root, neck, R, side, turns, { w = 5, bow = 0 } = {}) {
  // くき → くび → うず を 1本の 線に する。うずの はじまりは くきの 上むきの 線に そのまま つながる
  const [bx, by] = root;
  const [nx, ny] = neck;
  const pts = [[bx, by], [bx + (nx - bx) * 0.2 + bow, by + (ny - by) * 0.3], [bx + (nx - bx) * 0.66 + bow * 0.8, by + (ny - by) * 0.68]];
  const C = [nx + R * side, ny];
  const K = Math.round(turns * 12);
  for (let i = 0; i <= K; i++) {
    const a = (i / 12) * TAU;
    const r = R * (1 - 0.8 * (i / K) ** 0.92);
    pts.push([C[0] - Math.cos(a) * r * side, C[1] - Math.sin(a) * r * 1.03]);
  }
  const c = resample(pts, 130);
  // 太さ: くきは ほぼ 同じ、うずに はいると だんだん ほそい
  let k0 = c.findIndex((p) => Math.hypot(p[0] - nx, p[1] - ny) < 2.2);
  if (k0 < 0) k0 = 40;
  const ws = c.map((_, i) => (i < k0 ? w * (1.14 - 0.2 * (i / k0)) : w * (0.94 - 0.56 * ((i - k0) / (129 - k0)) ** 0.8)));
  return { c, ws, k0, side, w };
}

// わたの かたまり（ゼンマイの わたげ・ガマの わたげ で 使う）。lumps = [x, y, 大きさ] の 小さな もやもや。
// 毛を 1本ずつ 線で 描く だけだと、わらや かんなくずに 見える（かたい 棒の 山に なる）。
// さきに ふちの でこぼこな うすい もやを 何まいも かさねて やわらかい かたまりを 作り、毛は その 上に ほそく 少しだけ のせる。
// 色は 下じき（右下へ ずらす。かげ）→ まんなか → 左上の 光。tone = その 3つの 色 'r,g,b'
function woolMass(ctx, q, lumps, tone, a = 0.4) {
  const puff = (x, y, r) => {
    const p = [];
    const r0 = q() * TAU;
    for (let i = 0; i < 13; i++) { const t = r0 + (i / 13) * TAU; const k = r * (0.82 + q() * 0.32); p.push([x + Math.cos(t) * k, y + Math.sin(t) * k]); }
    return p;
  };
  const coat = (list, dx, dy, k, c, al) => {
    ctx.fillStyle = `rgba(${c},${al})`;
    for (const [x, y, r] of list) for (const m of [1.02, 0.72]) {
      const p = puff(x + dx * r, y + dy * r, r * k * m);
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < 13; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.fill();
    }
  };
  coat(lumps, 0.08, 0.14, 0.92, tone[0], a * 0.32);
  coat(lumps, 0, 0, 0.86, tone[1], a * 0.8);
  coat(lumps.filter((_, i) => i % 3), -0.16, -0.2, 0.72, tone[2], a * 0.56);
}

function paintCrozier(ctx, Z, seed, { wool = [], red = 0.3 } = {}) {
  const q = seeded(seed * 311 + 17);
  const { c, ws, k0, side } = Z;
  const nor = (i) => { const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(129, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }; // すすむ むきの 左がわ
  // うずの うちがわに おりたたまれた 小さな は。まるい つぶを 同じ 間で ならべると タコの きゅうばんに 見えるので、
  // ほそながい はを うずの 先の ほうへ ねかせて かさね、長さ・むき・間を 1つずつ かえ、まんなかの おりめも 入れる。じくより 先に 描いて つけねを かくす
  const [buds, folds] = [[[], [], []], []];
  const leaflet = (k, l, lean, k0w) => {
    const [nx, ny] = nor(k);
    const [ix, iy] = [-side * nx, -side * ny];
    const f = [-ny, nx]; // すすむ むき
    const d = [ix * Math.cos(lean) + f[0] * Math.sin(lean), iy * Math.cos(lean) + f[1] * Math.sin(lean)];
    const e = [-d[1], d[0]];
    const o = [c[k][0] + ix * ws[k] * 0.3, c[k][1] + iy * ws[k] * 0.3];
    const P = (u, v) => [o[0] + d[0] * l * u + e[0] * k0w * v, o[1] + d[1] * l * u + e[1] * k0w * v];
    buds[Math.floor(q() * 3)].push([P(0, -0.4), P(0.45, -0.55), P(0.82, -0.34), P(1, 0.05), P(0.8, 0.4), P(0.45, 0.5), P(0, 0.4)]);
    folds.push([P(0.3, 0), P(0.92, 0.04)]);
  };
  for (let i = k0 + 3; i < 121; i += 1.7 + q() * 2.2) {
    const k = Math.floor(i);
    leaflet(k, ws[k] * (0.92 + q() * 0.42), 0.5 + q() * 0.5, ws[k] * (0.44 + q() * 0.16));
  }
  buds.forEach((l, i) => polys(ctx, l, ['#7c9c42', '#94b254', '#b2ca72'][i], 'rgba(62,88,34,0.9)', 0.26));
  lines(ctx, folds, 'rgba(58,84,30,0.55)', 0.22);
  const T = (a, b) => mix(a, b, red);
  const tone = [T([82, 112, 44], [112, 62, 40]), T([138, 172, 78], [172, 116, 76]), T([206, 224, 146], [222, 184, 138])];
  const S = tube(ctx, c, ws, tone, { n: 104, lv: 3, edge: rgb(T([56, 80, 32], [84, 46, 30])), edgeW: 0.5, foot: true });
  // くきの うえの ほうと うずは みどり、ねもとに 近い ほうは 赤ちゃいろ（みずみずしい）
  const low = [...S.up.slice(0, 32), ...S.down.slice(0, 32).reverse()];
  shape(ctx, low, lgrad(ctx, c[0][0], c[0][1], c[39][0], c[39][1], ['rgba(128,64,40,0.5)', 'rgba(140,76,48,0.26)', 'rgba(140,76,48,0)']));
  // くきの たての みぞ
  stroke(ctx, S.c.slice(2, Math.round((k0 + 30) * 0.8)).filter((_, i) => i % 4 === 0).map(([x, y]) => [x + 0.5, y + 0.2]), 'rgba(70,84,34,0.35)', 0.45);
  // わたげ: うずの 外がわの かたと くびに かぶさり、くきに そって 下へ たれる。1か所ずつ やわらかい かたまりに して（woolMass）、
  // 毛は みんな だいたい 下むきに ながす（むきを ばらばらに すると × の 字が できて、わらに 見える）。はしほど うすく 小さく する
  const WOOL = ['150,100,58', '224,196,156', '253,246,230'];
  const patch = (i0, span, sd, r, { out = 0.3, drop = 0, n = 20 } = {}) => {
    const lumps = [];
    for (let k = 0; k < n; k++) {
      const v = ((k + 0.5 + (q() - 0.5) * 0.9) / n) * 2 - 1; // -1 = くきの 下の ほう、1 = 上の ほう
      const i = Math.max(2, Math.min(127, Math.round(i0 + v * span)));
      const [nx, ny] = nor(i);
      const o = sd * side * ws[i] * (out + (q() - 0.5) * 0.7);
      lumps.push([c[i][0] + nx * o, c[i][1] + ny * o + (v < 0 ? drop * v * v : 0), r * (1.1 - 0.72 * Math.abs(v) ** 2.4) * (0.76 + q() * 0.26), i]);
    }
    woolMass(ctx, q, lumps, WOOL, 0.5);
    const g = [[], [], []];
    const hair = (x, y, d, l, k) => { const s = [[x, y]]; const bend = (q() - 0.5) * 0.5; for (let m = 0; m < 4; m++) { x += (Math.cos(d) * l) / 4; y += (Math.sin(d) * l) / 4; s.push([x, y]); d += bend * 0.5 + Math.cos(d) * 0.2; } g[k].push(s); };
    lumps.forEach(([x, y, R, i], m) => {
      const [tx, ty] = [c[i - 1][0] - c[i + 1][0], c[i - 1][1] - c[i + 1][1]]; // くきの ねもとの ほう
      const tl = Math.hypot(tx, ty) || 1;
      const flow = Math.atan2(ty / tl + 0.55, tx / tl);
      for (let h = 0; h < 14; h++) {
        const a = q() * TAU;
        const e = Math.sqrt(q()) * 1.06;
        const [px, py] = [Math.cos(a) * e, Math.sin(a) * e];
        hair(x + px * R, y + py * R - R * 0.3, flow + (q() - 0.5) * 0.7, R * (0.8 + q() * 0.9), px * 0.5 + py * 0.7 + (q() - 0.5) * 0.7 > 0.12 ? 0 : 1 + (q() < 0.6 ? 1 : 0));
      }
      // りんかくから はみだす 毛は 少しだけ
      if (m % 3 === 0) { const [nx, ny] = nor(i); hair(x + nx * sd * side * R * 0.6, y + ny * sd * side * R * 0.6, Math.atan2(ny * sd * side + 0.5, nx * sd * side) + (q() - 0.5) * 0.5, R * (0.7 + q() * 0.5), 0); }
    });
    lines(ctx, g[0], 'rgba(156,110,74,0.6)', 0.12);
    lines(ctx, g[1], 'rgba(202,168,128,0.7)', 0.13);
    lines(ctx, g[2], 'rgba(255,251,240,0.85)', 0.15);
  };
  const W = Z.w;
  for (const [at, span, sd, r, o] of wool) patch(k0 + at, span, sd, W * r, o);
}

// ねもと: ふるい えの のこりと 黒い ねが からまった、ひくい もりあがり。めは ここから あつまって 出る。はると なつの 絵で 同じ ものを 使う。
// ふちを なめらかな だ円に したり、下を まっすぐ そろえたり すると かごや うえきばちに 見える → まんなかが 高い でこぼこの 山に して、
// おれた ふるい えは くきの うしろ・あいだ・手前に ばらばらの 高さと かたむきで 出し、ねの はしは 長さを かえて よこへ うすく 消す
function fernRoot(ctx, G, front) {
  const q = seeded(front ? 78 : 77);
  // おれた ふるい え 1本: 先は ささくれて おれて いる。[つけねの x, 高さ, 太さ, かたむき]
  const stub = ([x, h, w, lean], y) => {
    const t = [x + lean, y - h];
    const m = [x + lean * 0.36, y - h * 0.5];
    shape(ctx, [[x - w * 0.62, y], [m[0] - w * 0.5, m[1]], [t[0] - w * 0.42, t[1] + w * (0.1 + q() * 0.3), 1], [t[0] - w * 0.12, t[1] - w * q() * 0.3, 1], [t[0] + w * 0.1, t[1] + w * 0.24, 1], [t[0] + w * 0.4, t[1] - w * (q() * 0.36 - 0.1), 1], [m[0] + w * 0.46, m[1]], [x + w * 0.62, y], [x, y + 1]], lgrad(ctx, m[0] - w * 0.5, 0, m[0] + w * 0.55, 0, [['#7c5e42', '#4c3727', '#2b1e15'], ['#6a4c34', '#402d20', '#261a12'], ['#8c7050', '#5a4330', '#33251a']][Math.floor(q() * 3)]), 'rgba(24,15,9,0.8)', 0.28);
  };
  if (!front) {
    soilShadow(ctx, -33, 34, G + 5, 2.8);
    [[-7.4, 11, 2.6, -2.4], [2.6, 13.4, 3, 0.8], [9.4, 8.6, 2.4, 2.6], [-2.8, 9.6, 2.2, -0.4], [-13, 8.4, 2.4, -3.6], [6, 10, 2, 1.6], [15.4, 6.6, 2.4, 3.4]].forEach((a) => stub(a, G + 1));
    shape(ctx, [[-19, G + 4], [-15.6, G + 0.4], [-12, G - 0.2], [-9, G - 2.6], [-5, G - 2.4], [-1.6, G - 5], [3, G - 4.6], [6, G - 2.4], [10.4, G - 2.6], [13, G], [17, G + 0.8], [20, G + 4], [0, G + 6]], '#33241a');
    return;
  }
  const hump = [[-22, G + 5.4], [-17.6, G + 2.8], [-14.4, G + 2.6], [-10.6, G + 0.2], [-7, G + 0.5], [-3.6, G - 1.8], [0.4, G - 1.2], [3.4, G - 2.2], [7.4, G - 0.2], [10.6, G + 0.2], [13.6, G + 2.2], [17.6, G + 2.8], [22.6, G + 5.2], [15, G + 6], [10, G + 7.4], [4, G + 6.6], [-2, G + 8.2], [-8, G + 6.8], [-13, G + 7.2]];
  shape(ctx, hump, lgrad(ctx, -8, G - 3, 6, G + 8, ['#5e4633', '#3e2c1f', '#281b13']));
  [[-11.6, 5.4, 2.8, -2.6], [13, 6.4, 2.6, 2.4], [-2.8, 4, 2.6, -0.8], [7.6, 3.6, 2.8, 0.5], [-17.4, 3, 2.2, -2.2], [4.4, 5.6, 2, 0.8], [-6.6, 2.6, 2.4, 0.4]].forEach((a) => stub(a, G + 3.2 + Math.abs(a[0]) * 0.07));
  // ねは もつれて 下と よこへ。よこへ 出る ものほど ねて、うすく なって おわる
  const g = [[], [], [], []];
  for (let i = 0; i < 210; i++) {
    const v = (q() + q() + q()) / 1.5 - 1;
    const x = v * 20;
    let p = [x, G + 0.6 + Math.abs(v) * 3.4 + q() * 4];
    let d = PI / 2 - v * 1.1 + (q() - 0.5) * 1.3;
    const l = (1.6 + q() ** 2 * 5.4) * (1 + Math.abs(v) * 0.5);
    const s = [p];
    for (let k = 0; k < 4; k++) { p = [p[0] + (Math.cos(d) * l) / 4, Math.min(G + 9 - (p[0] / 30) ** 2 * 2.5, p[1] + (Math.sin(d) * l) / 4)]; s.push(p); d += (q() - 0.5) * 0.7; }
    const far = Math.abs(p[0]) > 19 || p[1] > G + 7.6;
    g[far ? 3 : i % 3].push(s);
  }
  lines(ctx, g[0], '#20150d', 0.42);
  lines(ctx, g[1], 'rgba(132,100,70,0.85)', 0.3);
  lines(ctx, g[2], '#523a28', 0.4);
  lines(ctx, g[3], 'rgba(62,44,30,0.6)', 0.3);
}

const royalFern = {
  group: 'osmunda', level: 2, similar: ['horsetail', 'butterburBud'],
  box: [-60, -57, 57, 57],
  draw(ctx) {
    const G = 46;
    fernRoot(ctx, G, false);
    const list = [
      [crozier([-6, G], [-26, 19], 7.6, -1, 1.5, { w: 4.2, bow: -3 }), 5, { red: 0.6, wool: [[-3, 13, -1, 0.62], [13, 13, 1, 0.5]] }],
      [crozier([11, G], [27, 30], 6.4, 1, 1.4, { w: 3.9, bow: 3 }), 6, { red: 0.62, wool: [[-5, 11, -1, 0.66], [12, 14, 1, 0.5]] }],
      [crozier([5, G], [27, -2], 12.4, 1, 1.95, { w: 5, bow: 3 }), 2, { red: 0.24, wool: [[-8, 12, -1, 0.56, { drop: 1.5 }], [10, 13, 1, 0.52, { out: 0.4 }], [36, 8, 1, 0.34, { out: 0.45, n: 13 }]] }],
      [crozier([-8, G], [-29, -19], 13, -1, 1.95, { w: 5, bow: -2 }), 3, { red: 0.4, wool: [[-34, 7, 1, 0.42, { n: 13 }], [-10, 14, -1, 0.62, { drop: 2 }], [10, 13, 1, 0.56, { out: 0.42 }], [34, 9, 1, 0.38, { out: 0.45, n: 13 }]] }],
      [crozier([0, G], [-11, -38], 14.6, 1, 2.05, { w: 5.4, bow: -4 }), 1, { red: 0.1, wool: [[-22, 8, 1, 0.42, { n: 13, drop: 1.5 }], [2, 13, -1, 0.5, { out: 0.2 }], [30, 7, 1, 0.3, { out: 0.45, n: 10 }]] }],
    ];
    for (const [Z, sd, o] of list) paintCrozier(ctx, Z, sd, o);
    fernRoot(ctx, G, true);
  },
};

// ---------- ガマ ----------
// ほは まっすぐで 太さの かわらない つつ（たて : よこ ＝ 6 : 1 くらい）。つやを つけると ソーセージに 見えるので、光は ぼんやり・こまかい 点の ビロードの はだに する。
// ほの すぐ 上（すきまなし）に、花が おちた あとの ほそい じくが つきでる。すきまを あけると ヒメガマに なる。はは おびの ように ながく、ほと 同じ 高さまで 立つ
function cattailLeaf(ctx, pts, w, seed, { dim = 0 } = {}) {
  const q = seeded(seed * 97 + 3);
  const S = snake(pts, [w * 0.92, w, w, w * 0.98, w * 0.9, w * 0.66, 0.3], 40);
  const [a, b] = [S.c[0], S.c[39]];
  const D = (c, k = 0) => rgb(mix(mix(c, [58, 88, 62], dim), [190, 170, 104], k));
  shape(ctx, S.outline.slice(1), lgrad(ctx, a[0], a[1], b[0], b[1], [D([150, 176, 110]), D([112, 156, 100]), D([92, 144, 100]), D([104, 152, 102]), D([140, 164, 100], 0.32)]), '#3c5e3e', 0.42);
  const side = (f0, f1) => { const o = []; const r = []; for (let i = 0; i < 40; i += 3) { const m = (f) => [S.up[i][0] + (S.down[i][0] - S.up[i][0]) * f, S.up[i][1] + (S.down[i][1] - S.up[i][1]) * f]; o.push(m(f0)); r.push(m(f1)); } return [...o, ...r.reverse()]; };
  shape(ctx, side(0.55, 1), `rgba(28,64,48,${0.2 + dim * 0.1})`);
  shape(ctx, side(0.08, 0.36), 'rgba(222,240,204,0.26)');
  const vs = [0.18, 0.34, 0.5, 0.66, 0.82].map((f) => { const l = []; for (let i = 0; i < (f === 0.5 ? 36 : f === 0.18 || f === 0.82 ? 27 : 32); i += 2) l.push([S.up[i][0] + (S.down[i][0] - S.up[i][0]) * f, S.up[i][1] + (S.down[i][1] - S.up[i][1]) * f]); return l; });
  lines(ctx, vs, 'rgba(36,76,52,0.36)', 0.28);
  lines(ctx, [vs[1].map(([x, y]) => [x + 0.35, y])], 'rgba(232,244,214,0.4)', 0.3);
}

// ほ 1本: 下の まんなか (x, y) から ang の むき（0 = まっすぐ 上）へ。h = 長さ、w = 太さ、tipL = 上の じくの 長さ。cut = 上の どこから ほぐれて いるか（1 = ほぐれて いない）
function cattailSpike(ctx, x, y, h, w, ang, tipL, seed, cut = 1) {
  const q = seeded(seed * 41 + 9);
  const P = (pts) => place(pts, x, y, ang);
  const r = w / 2;
  // 上の じく（先に 描いて、つけねを ほの 中へ かくす）
  tube(ctx, P([[0, -h * cut + 3], [0.2, -h - tipL * 0.3], [-0.3, -h - tipL * 0.7], [0.4, -h - tipL]]), [1.9, 1.7, 1.3, 0.6], [[128, 104, 58], [186, 160, 100], [226, 206, 150]], { n: 16, lv: 3, edge: '#6e5a30', edgeW: 0.35 });
  const nub = [];
  for (let i = 0; i < 26; i++) { const t = q(); const sg = q() < 0.5 ? -1 : 1; nub.push(P([[sg * 0.3, -h - tipL * t * 0.9], [sg * (1.1 - t * 0.5), -h - tipL * t * 0.9 - 0.6 - q() * 0.5]])); }
  lines(ctx, nub, 'rgba(140,112,62,0.8)', 0.3);
  const top = -h * cut;
  const out = P([[-r * 0.3, 0.2], [-r * 0.82, -r * 0.3], [-r, -r], [-r, -h * 0.3], [-r, top * 0.7], [-r, top + r], [-r * 0.8, top + r * 0.28], [-r * 0.3, top], [r * 0.3, top], [r * 0.8, top + r * 0.28], [r, top + r], [r, top * 0.7], [r, -h * 0.3], [r, -r], [r * 0.82, -r * 0.3], [r * 0.3, 0.2]]);
  const [L, R] = P([[-r, -h * 0.5], [r, -h * 0.5]]);
  shape(ctx, out, lgrad(ctx, L[0], L[1], R[0], R[1], ['#5a3820', '#7c5230', '#855a36', '#744a2a', '#5a3820', '#40260f']), '#38220f', 0.4);
  // ビロードの はだ: こまかい 点を びっしり。ふちにも みじかい 毛を 出す（つるつるの りんかくだと ソーセージに 見える）
  const g = [[], [], []];
  const n = Math.round(h * cut * 26);
  for (let i = 0; i < n; i++) {
    const v = Math.sin((q() - 0.5) * PI) * 0.97;
    const yy = -q() * h * cut * 0.985 - 0.2;
    const e = Math.min(1, Math.min(-yy, yy + h * cut) / r + 0.35);
    g[i % 3].push(P([[v * r * e, yy], [v * r * e + 0.02, yy - 0.34]]));
  }
  lines(ctx, g[0], 'rgba(48,28,12,0.5)', 0.3);
  lines(ctx, g[1], 'rgba(176,128,84,0.42)', 0.28);
  lines(ctx, g[2], 'rgba(120,78,44,0.5)', 0.3);
  const fuzz = [];
  for (let i = 0; i < h * cut * 5; i++) { const sg = i % 2 ? 1 : -1; const yy = -r * 0.6 - q() * (h * cut - r * 1.2); fuzz.push(P([[sg * (r - 0.1), yy], [sg * (r + 0.28 + q() * 0.22), yy - 0.2]])); }
  lines(ctx, fuzz, 'rgba(84,52,26,0.8)', 0.26);
  return P;
}

// みずぎわ: うすい 水いろの さざなみ（土の かげの かわり）
function waterLine(ctx, G) {
  const w = (x0, x1, y, a) => { const p = []; const n = Math.max(4, Math.round((x1 - x0) / 6)); for (let i = 0; i <= n; i++) p.push([x0 + ((x1 - x0) * i) / n, y + Math.sin(i * 1.9 + x0) * 0.5]); stroke(ctx, p, `rgba(118,176,204,${a})`, 0.9); };
  // 手前の 水を かさねて、くきと はの つけねを 水の 中へ かくす（まっすぐ 切れた はしを 見せない）
  shape(ctx, [[-27, G - 0.2, 1], [-14, G - 0.9], [-4, G - 0.3], [6, G - 1], [16, G - 0.4], [28, G - 0.4, 1], [18, G + 3.2], [0, G + 4], [-18, G + 3]], '#d9eaf3');
  w(-46, -14, G + 0.2, 0.75); w(13, 44, G - 0.4, 0.75); w(-30, 22, G + 3.2, 0.7); w(-10, 38, G + 5.8, 0.5); w(-38, -20, G + 4.8, 0.45);
}

// burst = true で、高い ほうの ほの 上はんぶんが ほぐれた 絵（2まいめ）。くき・は・もう 1本の ほは まったく 同じ
function cattailPlant(ctx, burst) {
  const G = 74;
  const green = [[70, 100, 54], [122, 158, 82], [182, 206, 132]];
  shape(ctx, ell(0, G, 32, 3, 24), 'rgba(140,192,216,0.24)');
  // うしろの は
  cattailLeaf(ctx, [[-2, G], [-5, 40], [-9, 0], [-12, -36], [-17, -60]], 4.6, 1, { dim: 0.3 });
  cattailLeaf(ctx, [[4, G], [10, 38], [20, 4], [27.6, -20], [30, -31]], 4.7, 2, { dim: 0.3 });
  cattailLeaf(ctx, [[0, G], [0, 34], [-1.6, -10], [-1.4, -50], [1, -73]], 4.4, 3, { dim: 0.42 });
  // くき（みどり。ほと 同じ 線の 上に まっすぐ）
  const stem = (pts, w) => tube(ctx, pts, [w * 1.1, w, w * 0.9, w * 0.82], green, { n: 26, lv: 4, edge: '#3e5a30', edgeW: 0.4, foot: true });
  stem([[2, G], [4.6, 40], [8.4, 4], [10.4, -19]], 3.3);
  stem([[-5, G], [-9, 48], [-16.6, 20], [-20.4, 6]], 3.1);
  cattailSpike(ctx, -20, 7.4, 38, 7.8, -0.17, 17, 2);
  if (burst) cattailBurst(ctx); else cattailSpike(ctx, 10.2, -17, 42, 8.5, 0.07, 21, 1);
  // 手前の は
  cattailLeaf(ctx, [[-7, G], [-15, 46], [-29, 12], [-43, -13], [-51, -20], [-57.6, -15], [-60.6, 2]], 4.6, 4);
  cattailLeaf(ctx, [[7, G], [16, 44], [33, 5], [47, -27], [53.6, -41]], 4.9, 5);
  cattailLeaf(ctx, [[8.6, G], [22, 53], [39, 35], [54, 25.6], [66, 23.4], [75, 26]], 4.3, 6);
  cattailLeaf(ctx, [[3.4, G], [5, 48], [13, 18], [20, -2], [23, -13]], 4.4, 7);
  cattailLeaf(ctx, [[-3, G], [-3, 46], [-6.4, 22], [-7.4, 0], [-11.6, -16]], 4.7, 8);
  waterLine(ctx, G);
}

// ほぐれた ほ: つつの まんなかが たてに さけて、わたげが 左右 両がわへ ふくらむ。上と 下は ちゃいろの ビロードの まま。
// 上はんぶんを ぜんぶ わたに すると くも・ひつじ・わたあめに、右がわだけに 出すと「よこに くっついた 小さな とり」「中みの はみでた ソーセージ」に 見えた（名前なしで 見て もらった とき）。
// なかから さけたと わかる ように、わたは じくの 両がわに 出し、上下の ちゃいろの 皮を ながい ささくれに して わたの 上へ のばす。はがれた 皮は とちゅうで きれずに 上と 下を つなぐ。
// わたは「じくから 外へ むかう ほそい 毛の ふさ」を 下から 上へ 重ねて 作る（まるい かたまりを ならべると クリームや ポップコーンに 見える）
function cattailBurst(ctx) {
  const q = seeded(58);
  const [bx, by, ang] = [10.2, -17, 0.07];
  const P = (pts) => place(pts, bx, by, ang);
  cattailSpike(ctx, bx, by, 42, 8.5, ang, 21, 1);
  const [V0, V1] = [-35.5, -10]; // わたの 出る はんい（ほの 中の 高さ）
  // わたの はば（左・右）。右は 風で 大きく ふくらんで 下へ たれ、左は 小さく 上の ほう
  const wide = (v, sg) => { const t = clamp((v - V0) / (V1 - V0)); return 3.6 + (sg > 0 ? 10.4 * Math.sin(PI * (0.04 + 0.82 * t ** 1.25)) ** 0.8 : 6 * Math.sin(PI * (0.1 + 0.84 * t ** 0.8)) ** 0.8); };
  // 下じき: やわらかい もや
  const lumps = [];
  for (let i = 0; i < 120; i++) { const v = V0 + 1.5 + q() * (V1 - V0 - 2); const sg = i % 2 ? 1 : -1; const u = sg * wide(v, sg) * Math.sqrt(q()) * 0.74; lumps.push([...P([[u, v + Math.abs(u) * 0.12]])[0], 2 + q() * 1.5]); }
  shape(ctx, P([[-4.4, -31], [-2, -33], [3, -34], [4.6, -31], [4.6, -14], [2, -11], [-3, -10.6], [-4.6, -14]]), '#eadfc8'); // さけめから 下の ちゃいろを すけさせない
  woolMass(ctx, q, lumps, ['170,142,104', '236,223,199', '255,252,243'], 0.5);
  const [mx, my] = P([[0, -22]])[0];
  glow(ctx, mx + 7, my + 5, 7, 11, '150,120,80', 0.3);
  // 毛の ふさ: 1つ = 1この たねの わたげ。つけねは じくの がわ、先は 外と 下へ 広がる。外の ものから 先に 描く
  const [dark, mid, pale, dots] = [[], [], [], []];
  const tufts = [];
  for (let i = 0; i < 190; i++) { const sg = i % 5 < 3 ? 1 : -1; const v = V0 + q() * (V1 - V0); tufts.push([sg, v, q() ** 0.7]); }
  for (const [sg, v, k] of tufts.sort((m, n) => n[2] - m[2])) {
    const u = sg * wide(v, sg) * k * 0.72;
    const [x, y] = P([[u, v + k * 1.4]])[0];
    const t = (v - V0) / (V1 - V0);
    const d = (sg > 0 ? 0 : PI) + sg * (-0.75 + t * 1.75 + (q() - 0.5) * 0.7); // 上の ものは 上むき、下の ものは 下むき
    const l = 2.6 + q() * 2.4;
    const shade = (sg > 0 ? 0.2 : 0) + t * 0.34 + (q() - 0.5) * 0.6;
    const g = shade > 0.5 ? dark : shade > 0.16 ? mid : pale;
    for (let h = 0; h < 9; h++) {
      const e = d + ((h - 4) / 4) * 0.62 + (q() - 0.5) * 0.2;
      const c = (q() - 0.5) * 0.9 + sg * 0.25;
      const m = l * (0.75 + q() * 0.4);
      g.push([[x, y], [x + Math.cos(e) * m * 0.5, y + Math.sin(e) * m * 0.5], [x + Math.cos(e + c * 0.4) * m, y + Math.sin(e + c * 0.4) * m]]);
    }
    if (q() < 0.12) dots.push([[x, y], [x + Math.cos(d) * 0.7, y + Math.sin(d) * 0.7]]);
  }
  lines(ctx, dark, 'rgba(178,150,110,0.6)', 0.16);
  lines(ctx, mid, 'rgba(216,197,163,0.75)', 0.16);
  lines(ctx, pale, 'rgba(255,254,247,0.9)', 0.19);
  lines(ctx, dots, 'rgba(112,76,44,0.75)', 0.36, 'round');
  // さけた 皮: ほんものの ほと 同じ ビロード。上から たれる ささくれ・下から のびる ささくれ・わたに のった きれはし
  // きれはしを わたの 上に ばらばらに のせると 目に なって、フクロウの 顔に 見えた。皮を まんなかで 1本に つなぐと、わたが 左右の はねに なって ガに 見えた。
  // だから 上と 下の 皮は まんなかで きれて、ななめの さけめから 手前にも わたが 出る。左右の ふくらみも そろえない
  const hide = ['#5a3820', '#7c5230', '#855a36', '#744a2a', '#5a3820', '#40260f']; // cattailSpike と 同じ 色（つぎめを 見せない）
  const [hl, hr] = P([[-4.25, -21], [4.25, -21]]);
  const skins = [
    [[-4.24, -38.6, 1], [4.24, -38.6, 1], [4.3, -36], [5, -32.8, 1], [3.6, -34.2], [2.6, -30.4, 1], [1.4, -33], [0.2, -28.8, 1], [-0.9, -30.6], [-2, -23.6, 1], [-3, -27], [-4.6, -24.8, 1], [-4.3, -33]],
    [[4.24, -5.6, 1], [-4.24, -5.6, 1], [-4.3, -9], [-4.9, -12.6, 1], [-3.4, -11.4], [-2.4, -14.6, 1], [-1, -12.4], [0.5, -17, 1], [1.7, -14.6], [3.3, -21.2, 1], [3.9, -16], [5, -17.4, 1], [4.3, -10]],
  ].map(P);
  for (const e of skins) shape(ctx, e, lgrad(ctx, hl[0], hl[1], hr[0], hr[1], hide));
  const nap = [[], []];
  for (let i = 0; i < 560; i++) { const [p] = P([[-7.6 + q() * 15, -6 - q() * 34]]); nap[i % 2].push([p, [p[0], p[1] - 0.4]]); }
  ctx.save();
  ctx.beginPath();
  for (const e of skins) trace(ctx, e, true);
  ctx.clip();
  lines(ctx, nap[0], 'rgba(48,28,12,0.55)', 0.3);
  lines(ctx, nap[1], 'rgba(176,128,84,0.45)', 0.28);
  ctx.restore();
  // 皮の われめから 外へ 出て くる 毛
  const over = [];
  for (let i = 0; i < 90; i++) { const sg = i % 2 ? 1 : -1; const [p] = P([[sg * q() * 4.6, V0 + 5 + q() * (V1 - V0 - 7)]]); const a = (sg > 0 ? 0 : PI) + (q() - 0.5) * 1.8; over.push([p, [p[0] + Math.cos(a) * 1.8, p[1] + Math.sin(a) * 1.8], [p[0] + Math.cos(a + 0.4) * 3.2, p[1] + Math.sin(a + 0.4) * 3.2]]); }
  lines(ctx, over, 'rgba(252,247,234,0.9)', 0.17);
  // かぜに のって はなれて いく わた: ちぎれた わたの すじの まま、右上へ ながれる。かさの ように ひらいた たねを 1つずつ 描くと タンポポの わたげに、
  // まるい かたまりに たねの 点を つけると 虫に 見えたので、よこに ながい やわらかい すじに する
  const [fly, soft] = [[], []];
  for (const [x, y, l, a] of [[24.5, -42, 10, -0.5], [38, -52, 7.5, -0.25], [34, -62, 6.5, -0.35], [52, -60, 8, -0.3]]) {
    const at = (t, v) => { const c = Math.sin(t * 3 + x) * 0.8 + v; return [x + Math.cos(a) * l * t - Math.sin(a) * c, y + Math.sin(a) * l * t + Math.cos(a) * c]; };
    const few = [];
    for (let i = 0; i < 11; i++) { const t = i / 10; few.push([...at(t, (q() - 0.5) * 1.2), 0.4 + 0.8 * Math.sin(PI * (0.12 + 0.76 * t)) * (l / 9)]); }
    woolMass(ctx, q, few, ['176,148,108', '226,209,178', '250,244,230'], 0.34);
    for (let i = 0; i < 46; i++) {
      const t = q() * 0.9;
      const v = (q() - 0.5) * 2.6 * Math.sin(PI * (0.15 + 0.7 * t));
      const m = 0.2 + q() * 0.4;
      const k = (q() - 0.5) * 3.4;
      (i % 3 ? fly : soft).push([at(t, v), at(t + m * 0.5, v + k * 0.35), at(t + m, v + k)]);
    }
  }
  lines(ctx, fly, 'rgba(182,156,116,0.8)', 0.18);
  lines(ctx, soft, 'rgba(255,252,240,0.9)', 0.18);
}

const cattail = {
  group: 'cattail', level: 2, similar: ['foxtail', 'pampasGrass', 'horsetail'],
  box: [-64, -83, 78, 83],
  draw(ctx) { cattailPlant(ctx, false); },
};

export const SPECIES = { coconutPalm, firTree, fatsia, royalFern, cattail };
// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。null = 2まいめの 絵だけで 見える しるし）。
// よこから 引く 線が 絵を かくさない ように、それぞれの ところの 外がわの はしに 置く
export const MARK_POINTS = {
  coconutPalm: [[-16, 40], [-39, -46], [22.6, -7.6], null],
  firTree: [[21.8, -26.6], [-49, 46.6], [-15.8, -42], null],
  fatsia: [[-62, 38], [-48.6, -51], [27, -17], [67, 38]],
  royalFern: [[16.5, -38], [-28.6, -5], [-18.6, 47], null],
  cattail: [[-29, -25.5], [12.6, -76], [51, -36], null],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
// ヤシの みを たてに きった ところ。となりに きって いない みどりの みを ならべる（お店で 見る ちゃいろい 玉が、この 中に ある ことが わかる）。
// からの 3つの あなは こちらへ むけない（かおに 見える）
coconutPalm.alt = {
  box: [-66, -47, 66, 44],
  draw(ctx) {
    soilShadow(ctx, -62, 2, 40.5, 3);
    soilShadow(ctx, 10, 64, 38.5, 3);
    nutWhole(ctx, 37, 1, 26, 36, 0.2);
    nutCut(ctx, -31, 2, 30, 39, -0.1);
  },
  marks: [[3, -46.2, 9]],
};

// モミの えだ: ひらたい はが くしの ように 左右 2れつに ならび、みは えだの 上がわに まっすぐ 立つ（ドイツトウヒの ように ぶらさげない）
firTree.alt = {
  box: [-79, -42, 77, 56],
  draw(ctx) {
    const q = seeded(12);
    const main = [[74, 17], [48, 15], [16, 15.5], [-20, 12], [-50, 6], [-66, 1]];
    const twigs = [
      firTwig(q, [[49, 15], [38, 28], [21, 37], [0, 42]], 2.4, 14, { from: 0.2 }),
      firTwig(q, main, 3.6, 16.5, { from: 0.03 }),
    ];
    const bark = [[122, 92, 54], [172, 140, 92], [214, 188, 138]];
    for (const [i, T] of twigs.entries()) {
      firNeedles(ctx, T.far);
      tube(ctx, T.pts, i ? [5, 4.4, 3.8, 3.2, 2.6, 1.6] : [2.6, 2.4, 2, 1.4], bark, { n: 40, edge: '#5e4424', edgeW: 0.45 });
      if (i) {
        shape(ctx, ell(74.6, 17, 1.2, 2.3, 12, 0.05), '#ecd8ac', '#7a5a30', 0.35); // きった えだの はし
        // みは えだの 上がわに みじかい えで 立つ。えだの うしろに さしこんだ ように 見えない よう、えだより あとに 描き、
        // つけねは 小さな うろこで すぼめ、手前に はを 何まいか かさねる。大きさ・間・かたむきは 3つとも かえる
        for (const [x, y, h, w, a, sd, gr] of [[-32, 8.4, 37, 14.4, -0.12, 3, 0.35], [5, 12.4, 53, 17.4, 0.05, 7, 0], [44, 12.6, 27, 11.6, 0.13, 5, 0.9]]) {
          tube(ctx, [[x - a * 6, y + 2.6], [x, y - 1.6]], [w * 0.36, w * 0.4], bark, { n: 6, lv: 2, edge: '#5e4424', edgeW: 0.3 });
          firCone(ctx, x, y + 0.6, h, w, a, sd, gr);
          const foot = [];
          for (const [v, l] of [[-1.05, 10], [-0.72, 9], [-0.4, 6.4], [0.2, 5.6], [0.62, 8], [0.95, 10.5], [1.2, 9]]) foot.push({ ...flatNeedle([x + v * w * 0.4, y + 3 + v * 0.3], -PI / 2 + v * 0.85 + (q() - 0.5) * 0.3, l * (0.85 + q() * 0.3), 1.7 + q() * 0.3, v * 0.25), k: 0.3 + q() * 0.6, under: false });
          firNeedles(ctx, foot);
        }
      }
      firNeedles(ctx, T.near);
    }
  },
  marks: [[2, -41, -19], [3, -58, 14]],
};

// おなじ かぶの 高い ほうの ほだけが ほぐれた ところ（かわる ところ だけが ちがう ように、くき・は・大きさは 1まいめと 同じ）
cattail.alt = {
  box: cattail.box,
  draw(ctx) { cattailPlant(ctx, true); },
  marks: [[0, -29, -25.5], [3, 23.6, -34]],
};

// なつの すがた: おなじ ねもとから、羽の ような 大きな はが じょうごの ように ひろがる。
// は 1まい = 長い え ＋ 左右に きちんと そろった わき じくが 7つい ＋ それぞれに 小さな はが 2れつ（2かい わかれる）。先へ いくほど 小さく なる 三角の りんかく。
// わき じくが ふぞろいだったり 小さな はが とがって まばらだったり すると、ただの 木の えだ（サンショウや ニセアカシア）に 見える（名前なしで 見て もらうと シダと 読まれなかった）。
// だから「つい・同じ 間・だんだん 小さく」を くずさず、ゆらぎは むきと 長さに 少しだけ つける。
// 小さな はは 先の まるい ほそながい だ円（長さ : はば = 3 : 1）。ふちを 三角の ぎざぎざに すると べつの シダに なる
const FROND = [[44, 98, 42], [64, 124, 52], [90, 148, 62], [120, 172, 78], [154, 198, 100]];
// spine = えと じくの 線、from = はの 部分が はじまる ところ（0〜1）、W = いちばん 長い わき じく、sq = [左, 右] の はば（ななめを むいた はは かたほうを せまく する）
function osmundaFrond(ctx, spine, { from = 0.4, W = 28, sq = [1, 1], seed = 1, dim = 0, K = 7 } = {}) {
  const q = seeded(seed * 211 + 9);
  const c = resample(spine, 121);
  let total = 0;
  for (let i = 1; i < 121; i++) total += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
  const at = (u) => c[Math.max(0, Math.min(120, Math.round(u * 120)))];
  const dirAt = (u) => { const [a, b] = [at(u - 0.02), at(u + 0.02)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const N = 5;
  const [g, shade, mids, ribs] = [Array.from({ length: N }, () => []), [], [], []];
  // 小さな は 1まい: つけねは まっすぐ 切れた 形、りょうがわは ほぼ 平行、先は まるい。下がわ はんぶんを すこし くらく する
  const small = (x, y, d, l, w, light) => {
    const P = (pts) => place(pts, x, y, d);
    const b = (q() - 0.5) * 0.1 * l; // まがり
    g[Math.max(0, Math.min(N - 1, Math.floor((light + (q() - 0.5) * 0.28) * N)))].push(P([[0, -w * 0.12], [l * 0.07, -w * 0.4], [l * 0.36, -w * 0.52 + b * 0.5], [l * 0.7, -w * 0.45 + b], [l * 0.92, -w * 0.22 + b], [l, b], [l * 0.92, w * 0.22 + b], [l * 0.7, w * 0.45 + b], [l * 0.36, w * 0.52 + b * 0.5], [l * 0.07, w * 0.42], [0, w * 0.14]]));
    const lo = Math.cos(d) > 0 ? 1 : -1;
    shade.push(P([[0, 0], [l * 0.36, b * 0.5], [l, b], [l * 0.7, lo * w * 0.45 + b], [l * 0.36, lo * w * 0.52 + b * 0.5], [l * 0.07, lo * w * 0.4]]));
    mids.push(P([[l * 0.04, 0], [l * 0.4, b * 0.5], [l * 0.9, b]]));
  };
  // わき じく 1本: 先へ むかって すこし 前（はの 先の ほう）へ そる
  const pinna = (x, y, d, len, l0, bend, light) => {
    const n = Math.max(3, Math.round(len / (l0 * 0.47)));
    const pts = [[x, y]];
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      const st = (len / n) * (1.12 - 0.24 * u);
      d += bend / n;
      x += Math.cos(d) * st;
      y += Math.sin(d) * st;
      pts.push([x, y]);
      if (k === n) break;
      for (const sg of [-1, 1]) {
        const l = l0 * (u < 0.2 ? 0.86 : 1) * (1 - 0.46 * u ** 2.2) * (0.92 + q() * 0.16);
        small(x, y, d + sg * (1.16 - 0.26 * u + (q() - 0.5) * 0.12), l, l * 0.36, light + 0.12 * u - (Math.sin(d + sg * 1.1) > 0 ? 0.08 : 0));
      }
    }
    small(x, y, d, l0 * 0.8, l0 * 0.27, light + 0.16);
    ribs.push(pts);
  };
  // わき じくの 間は 先へ いくほど つまる
  const gaps = Array.from({ length: K }, (_, k) => 1 - 0.56 * (k / K));
  const sum = gaps.reduce((a, b) => a + b, 0) + 0.62;
  const unitGap = ((1 - from) * total) / sum;
  let acc = 0;
  for (let k = 0; k < K; k++) {
    const u = from + ((1 - from) * acc) / sum;
    acc += gaps[k];
    const t = k / K;
    const l0 = unitGap * gaps[k] * 0.58;
    const len = W * (1 - 0.8 * t ** 1.25) * (k === 0 ? 0.96 : 1);
    [-1, 1].forEach((sg, j) => {
      const [x, y] = at(u + (q() - 0.5) * 0.008);
      pinna(x, y, dirAt(u) + sg * (1.24 - 0.42 * t + (q() - 0.5) * 0.08) * (0.8 + 0.2 * sq[j]), len * sq[j] * (0.95 + q() * 0.1), l0 * (0.75 + 0.25 * sq[j]), -sg * 0.2, 0.56 - dim + 0.16 * t);
    });
  }
  const e = from + ((1 - from) * acc) / sum;
  pinna(...at(e), dirAt(e), (1 - e) * total, unitGap * 0.26, 0, 0.74 - dim);
  lines(ctx, ribs, '#6f8c40', 0.6);
  const cols = steps(FROND, N);
  g.forEach((l, i) => polys(ctx, l, cols[i], 'rgba(28,70,32,0.75)', 0.24));
  polys(ctx, shade, 'rgba(24,72,30,0.2)');
  lines(ctx, mids, 'rgba(216,236,164,0.62)', 0.26);
  lines(ctx, ribs, '#a9c468', 0.4);
  tube(ctx, c.filter((_, i) => i % 12 === 0), [3.2, 2.7, 2.2, 1.7, 1.2, 0.5], dim > 0.1 ? [[92, 104, 50], [138, 152, 78], [176, 188, 108]] : [[104, 118, 54], [160, 176, 92], [208, 218, 144]], { n: 40, lv: 3, edge: '#55682e', edgeW: 0.35 });
}

royalFern.alt = {
  box: [-106, -78, 108, 57],
  draw(ctx) {
    const G = 46;
    fernRoot(ctx, G, false);
    // 4まいの はは 高さと むきを はっきり かえ、あいだを 白く あける（かさねると 1つの しげみに 見えて、羽の 形が 分からない）
    osmundaFrond(ctx, [[5, G], [18, 13], [37, -21], [66, -56]], { from: 0.42, W: 26, sq: [0.74, 0.86], seed: 4, dim: 0.12 });
    osmundaFrond(ctx, [[-3, G], [-7, 8], [-17, -32], [-33, -75]], { from: 0.39, W: 29, sq: [0.96, 0.84], seed: 5 });
    osmundaFrond(ctx, [[-9, G], [-34, 22], [-66, 9], [-103, 15]], { from: 0.41, W: 27, sq: [0.86, 0.92], seed: 1, dim: 0.04 });
    osmundaFrond(ctx, [[10, G], [36, 27], [68, 20], [105, 34]], { from: 0.42, W: 26, sq: [0.88, 0.88], seed: 2 });
    fernRoot(ctx, G, true);
  },
  marks: [[2, 19.4, 47.4], [3, -37.6, -19.2]],
};
