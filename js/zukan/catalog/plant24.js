// catalog/plant24.js — しょくぶつの ずかん画: 木（コーヒーノキ・ヤナギ）と 水辺の ふしぎな しょくぶつ（マングローブ・オオオニバス・マリモ）。v0.47.0 で 足した 5種。部品は plant.js、作り方は plant20.js・plant21.js と 同じ。
// にた ものと 色だけで なく りんかくでも 分かれる ように する:
//   コーヒーノキ ＝ よこに のびる えだの ふしごとに みが びっしり。手前に われた み・生の たね・やいた まめ（キンモクセイ・ヒイラギは えだだけ、サクランボは ながい えで さがる み）
//   ヤナギ ＝ 木 ぜんたい。ふとい みきから のびあがった えだの 先が、べつべつの カーテンに なって たれる（フジは 花の ふさ、バオバブは てっぺんだけの えだ）
//   マングローブ ＝ 木 ぜんたい。ほそい みきの 下に、弓なりの ねが あいだを あけて ひろがる
//   オオオニバス ＝ 水に ねた まるい はの まわりに かべの ような ふち。花は 水面に ひくく（ハスは 水から 立つ えの 上に はと 花）
//   マリモ ＝ 大きさの ちがう けば立った たまの あつまり（キンシャチは 1つの たまに うねと とげ、キャベツは はが かさなる）
// 写真は 見くらべられなかった（写真の ある サイトに ことわられた）。5種とも 文の 資料（植物誌・大学や 公園の 図鑑・マリモの 論文）と 一般知識だけで 描いた。

import { PI, shape, stroke, disc, within, rgrad, lgrad, seeded, ell, resample, trace, snake, blob, bbox } from '../draw.js';
import { TAU, place, stalk, soilShadow } from './plant.js';

// ---------- 5種で 使う 部品 ----------

// たくさんの みじかい 線を 1つの パスで 描く（1本ずつ stroke すると おそい）。fine = はしと かどを まるく しない（はやい）
function lines(ctx, segs, color, w, fine = false) {
  if (!segs.length) return;
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = fine ? 'butt' : 'round';
  ctx.lineJoin = fine ? 'bevel' : 'round';
  ctx.stroke();
}

// なめらかな 線を なんぼんも 1つの パスで
function curves(ctx, list, color, w, cap = 'butt') {
  if (!list.length) return;
  ctx.beginPath();
  for (const p of list) trace(ctx, p, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = cap;
  ctx.stroke();
}

// たくさんの 小さな 形を 1つの パスで ぬる。curve = なめらかに つなぐ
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

// ぼんやり した 光・色の だまり。color = '255,255,255'
function glow(ctx, x, y, rx, ry, color, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${color},${a})`, `rgba(${color},${a * 0.62})`, `rgba(${color},${a * 0.2})`, `rgba(${color},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// ふちへ むかう ぼかし（まるみの かげ・下の てりかえし）。中心を 左上へ ずらすと、右下の ふちだけに つく。
// from = ぼかしの はじまる 所（はんけいの わりあい）。ほそい 帯を かさねると スマホの 大きな 画面で しま（段）に 見えるので、
// まるい グラデーション 1まいで 作る
function edgeShade(ctx, x, y, rx, ry, rgb, a, from = 0.6, to = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx * to, [`rgba(${rgb},0)`, `rgba(${rgb},${a * 0.14})`, `rgba(${rgb},${a * 0.45})`, `rgba(${rgb},${a})`], 0, 0, rx * from);
  ctx.fillRect(-rx * 1.4, -rx * 1.4, rx * 2.8, rx * 2.8);
  ctx.restore();
}

const clamp = (t) => Math.max(0, Math.min(1, t));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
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

// えだの ねもとの 切り口（ななめに 切った 白っぽい だ円。まるい はしの ままだと くだや 棒に 見える）
function cutEnd(ctx, S, [face, ring], edge) {
  const [a, b] = [S.up[0], S.down[0]];
  const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const [[ux, uy], [vx, vy]] = [S.c[0], S.c[2]];
  const l = Math.hypot(ux - vx, uy - vy) || 1;
  const [cx, cy] = [ux + ((ux - vx) / l) * r * 0.42, uy + ((uy - vy) / l) * r * 0.42];
  shape(ctx, ell(cx, cy, r * 1.04, r * 0.56, 14, t), face, edge, 0.45);
  shape(ctx, ell(cx, cy, r * 0.62, r * 0.32, 10, t), null, ring, 0.4);
  disc(ctx, cx, cy, r * 0.13, ring);
}

// みきと 大きな えだ: つつを つぎたすと つなぎめに 線が 出るので、ぜんぶを とけあった 1つの 形（blob）に して、光と かげは えだに そった すじで のせる。
// stems = [[点の ならび, 太さの ならび], …]（1本めが みき）。tone = [くらい, ふつう, あかるい]。返す: りんかく
function woodBody(ctx, stems, tone, { edge, edgeW = 0.5, k = 3, foot = null, floor = null, step = 0.9 }) {
  const parts = [];
  const cores = stems.map(([pts, w], m) => {
    const S = snake(pts, w, 13);
    for (let i = 0; i < 12; i++) parts.push({ c: [...S.c[i], S.wAt(i / 12) / 2, ...S.c[i + 1], S.wAt((i + 1) / 12) / 2], k: i ? 0.8 : m ? k : 0 });
    return S;
  });
  if (foot) parts.push(...foot);
  const out = blob(parts, { step, k });
  ctx.save();
  if (floor !== null) {
    // じめんの 高さで まっすぐ 切る（まるい はしが 見えると、ぬいた ように 見える）
    const [x0, y0, x1] = bbox(out);
    ctx.beginPath();
    trace(ctx, [[x0 - 1, y0 - 1, 1], [x1 + 1, y0 - 1, 1], [x1 + 1, floor, 1], [x0 - 1, floor, 1]], true);
    ctx.clip();
  }
  shape(ctx, out, rgb(tone[1]), edge, edgeW);
  within(ctx, out, () => {
    // 右下がわの かげ → 左上がわの 光。えだの つけねでは ほそく とがらせて、みきの 色に とけこませる。
    // 同じ こさの すじは ぜんぶの えだを まとめて 1回で ぬる（えだの 重なりで こく ならず、はやい）
    const edges = cores.map((S, m) => {
      const right = S.up[6][0] + S.up[6][1] * 0.5 > S.down[6][0] + S.down[6][1] * 0.5 ? S.up : S.down;
      const left = right === S.up ? S.down : S.up;
      const root = m || floor === null;
      return { root, tail: !m, at: (i, f) => [left[i][0] + (right[i][0] - left[i][0]) * f, left[i][1] + (right[i][1] - left[i][1]) * f] };
    });
    const strips = (f0, f1) => edges.map(({ root, tail, at }) => {
      const [a, b] = [[], []];
      for (let i = root ? 1 : 0; i < (tail ? 12 : 13); i++) {
        const k = Math.min(1, root ? (i - 1) / 3 : 1, tail ? (11 - i) / 3 : 1), c = (f0 + f1) / 2;
        a.push(at(i, c + (f0 - c) * k));
        b.push(at(i, c + (f1 - c) * k));
      }
      return [...a, ...b.reverse()];
    });
    for (const [f, a] of [[0.54, 0.4], [0.78, 0.5]]) polys(ctx, strips(f, 1.1), `rgba(${tone[0].join(',')},${a})`);
    for (const [f0, f1] of [[0.07, 0.48], [0.13, 0.34]]) polys(ctx, strips(f0, f1), `rgba(${tone[2].join(',')},0.42)`);
  });
  ctx.restore();
  return { out, cores };
}

// ---------- は 1まい ----------
// spine = まんなかの 線（つけね → 先）、w = はば、up・down = 線の 左右の はばの わりあい（かたほうを せまく すると 横を むいた はに なる）。
// teeth・depth・even = ふちの ぎざぎざ（かず・ふかさ・ふぞろい）、corners = [[いち 0〜1, がわ -1/1, 出かた], …] あさい かど、pos = いちばん ひろい 所、fat・slim = つけねがわ・先がわの ほそり、
// tone = [光の がわ, ふつう, かげの がわ]、rib = まんなかの 脈だけ べつの 色に する とき、root = つけねに かさねる 色（[色, どこまで]）、dark = かげの 色、vein = 脈の 色、puff = 脈の あいだの ふくらみの あかるさ、
// ang = よこの 脈が 先へ ながれる ぐあい、wave = ふちの うねり、lite = これより せまい はは 細かい 脈を はぶく、vEnd = 脈の 先が とどく いちばん 先（1 より 小さく すると、かげも 先で かどに なって、大きな はの 先から はみでない）、skip = つけねから 何本めまでの 脈を はぶくか（ほかの はの 下に かくれる ところ）、neck = つけねを ほそい えに する（1 = しない、小さいほど ほそい）、map = さいごに 点を うごかす（ななめに たおした 花の 面に のせる とき）
function blade(ctx, spine, w, { teeth = 0, depth = 0.1, even = 1, corners = [], pos = 0.42, fat = 0.8, slim = 1.1, up = 1, down = 1, tone, dark = '18,44,20', edge, edgeW = 0.45, vein, rib: ribCol = vein, veinW = 0.36, midW = 0.85, veins = 6, puff = 'rgba(240,250,222,0.16)', root = null, ang = 1, wave = 0.02, neck = 1, lite = 13.5, skip = 0, vEnd = 1, net = null, seed = 1, map = null }) {
  const q = seeded(seed * 977 + 13);
  const small = w < lite; // 小さい はは 細かい 脈を はぶく（見えない ものに 時間を かけない）
  const N = small ? 14 : 24;
  const c = resample(spine, N + 1);
  const nor = c.map((_, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const [f1, f2] = [q() * 6, q() * 6];
  const prof = (t, sg) => {
    let h = t < pos ? Math.sin(((t / pos) * PI) / 2) ** fat : Math.sin((((1 - t) / (1 - pos)) * PI) / 2) ** slim;
    for (const [at0, side, k] of corners) if (side === sg) h *= 1 + k * (t < at0 ? clamp(1 - (at0 - t) / 0.16) : clamp(1 - (t - at0) / 0.05) - 0.45 * clamp(1 - Math.abs(t - at0 - 0.11) / 0.1));
    if (neck < 1) h *= neck + (1 - neck) * (0.5 - 0.5 * Math.cos(PI * clamp((t - 0.06) / 0.24)));
    return h * (1 + wave * Math.sin(t * 13 + (sg > 0 ? f1 : f2)));
  };
  // t = つけね→先、v = -1〜1（左右の ふち）
  const at = (t, v) => {
    const x = clamp(t) * N;
    const i = Math.min(N - 1, Math.floor(x));
    const f = x - i;
    const h = -v * (w / 2) * prof(clamp(t), v < 0 ? -1 : 1) * (v < 0 ? up : down);
    const p = [c[i][0] + (c[i + 1][0] - c[i][0]) * f + nor[i][0] * h, c[i][1] + (c[i + 1][1] - c[i][1]) * f + nor[i][1] * h];
    return map ? map(p) : p;
  };
  const side = (sg) => {
    const out = [];
    if (teeth) {
      for (let k = 0; k < teeth; k++) {
        const t0 = 0.08 + ((k + (q() - 0.5) * 0.3 * even) / teeth) * 0.88;
        const d = depth * (1 + (q() - 0.5) * 0.6 * even);
        // 歯は 先の ほうへ かたむき、外がわが まるく ふくらむ
        out.push([...at(t0, sg * (1 - d)), 1], at(t0 + 0.42 / teeth, sg * (1 - d * 0.12)), [...at(t0 + 0.74 / teeth, sg * (1 + d * 0.2)), 1]);
      }
      return out;
    }
    const ts = Array.from({ length: small ? 8 : 12 }, (_, i, n = small ? 9 : 13) => (i + 1) / n);
    for (const [t0, sd] of corners) if (sd === sg) ts.push(t0);
    ts.sort((a, b) => a - b);
    for (const t of ts) out.push(corners.some(([t0, sd]) => sd === sg && t0 === t) ? [...at(t, sg), 1] : at(t, sg));
    return out;
  };
  const out = [[...at(0, 0), 1], at(0.03, -1), ...side(-1), [...at(1, 0), 1], ...side(1).reverse(), at(0.03, 1)];
  // 光は 左上から: 左上を むいた がわを あかるく
  const [l0, r0] = [at(0.45, -1), at(0.45, 1)];
  const lit = l0[0] * 0.55 + l0[1] * 0.83 <= r0[0] * 0.55 + r0[1] * 0.83 ? -1 : 1;
  const [p0, p1] = lit < 0 ? [l0, r0] : [r0, l0];
  shape(ctx, out, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], tone), edge, edgeW);
  const [b0, b1] = [at(0, 0), at(1, 0)];
  const along2 = (stops, from, to) => lgrad(ctx, b0[0] + (b1[0] - b0[0]) * from, b0[1] + (b1[1] - b0[1]) * from, b0[0] + (b1[0] - b0[0]) * to, b0[1] + (b1[1] - b0[1]) * to, stops);
  // 中の かげと 脈は ふちの 手前で とめる（切りぬかずに 描くので はやい）
  const rim = teeth ? 1 - depth * 0.9 : 0.95;
  const half = [];
  for (let i = 0; i <= 10; i++) half.push(i === 10 && vEnd < 1 ? [...at(1, 0), 1] : at(i / 10, 0));
  for (let i = 10; i >= 0; i--) half.push(at(i / 10, -lit * rim));
  shape(ctx, half, `rgba(${dark},0.17)`);
  if (root) shape(ctx, out, along2([root[0], root[0].replace(/[\d.]+\)$/, '0)')], 0, root[1]));
  const vs = [], puffs = [], fine = [];
  const T = (i) => 0.06 + (i / (veins + 0.5)) * 0.8;
  const V = (t, sg) => [at(t, 0), at(t + 0.05 * ang, sg * 0.3), at(Math.min(vEnd, t + 0.11 * ang), sg * 0.64), at(Math.min(vEnd, t + 0.19 * ang), sg * (rim - 0.03))];
  for (let i = skip; i <= veins; i++) {
    for (const sg of [-1, 1]) {
      const t = T(i) + (q() - 0.5) * 0.03 + (sg > 0 ? 0.02 : 0);
      vs.push(V(t, sg));
      const d = 0.8 / veins; // となりの 脈までの あいだ
      puffs.push([at(t + d * 0.45, sg * 0.1), at(t + 0.06 * ang + d * 0.25, sg * 0.42), at(t + 0.16 * ang + d * 0.2, sg * 0.84), at(t + 0.14 * ang + d * 0.62, sg * 0.8), at(t + 0.06 * ang + d * 0.7, sg * 0.4)]);
      // 脈と 脈を つなぐ 細い あみめ
      if (net && w > 16) for (const k of [0.38, 0.7]) { const m = t + 0.18 * ang * k ** 1.3; fine.push([at(m, sg * k), at(m + d * 0.4, sg * (k + 0.06)), at(m + d * 0.94, sg * (k - 0.01 + q() * 0.06))]); }
    }
  }
  if (!small) polys(ctx, puffs, puff);
  const k = Math.min(1, w / 24);
  if (!small) lines(ctx, vs.slice(0, Math.round(veins * 0.75 - skip) * 2).map((l) => l.slice(0, 3).map(([x, y]) => [x + 0.45 * k, y + 0.55 * k])), `rgba(${dark},0.2)`, 1.1 * k, true);
  if (fine.length) lines(ctx, fine, net, veinW * 0.6, true);
  if (small) lines(ctx, vs, vein, veinW, true);
  else curves(ctx, vs, vein, veinW);
  // まんなかの 脈は つけねで ふとく、先へ なめらかに ほそく なる（かげも 同じ 形。まるい はしの 線で 引くと、とちゅうで 切れて 見える）
  const rib = (k0, k1, wide, dx = 0, dy = 0) => {
    const side = (sg) => Array.from({ length: 12 }, (_, i) => {
      const t = k0 + ((k1 - k0) * i) / 11;
      const m = Math.round(t * N * 0.98);
      // はの つけねは はばが ないので、脈も かげも そこでは とがらせる（はばを のこすと、白い 紙の 上に 四角い かげが はみだす）
      const h = sg * Math.min(midW * wide * (0.72 * (1 - t) ** 0.9 + 0.1), (w / 2) * prof(t, sg) * 0.5);
      const ease = clamp(t / 0.12);
      const pt = [c[m][0] + nor[m][0] * h, c[m][1] + nor[m][1] * h];
      const r = map ? map(pt) : pt;
      return [r[0] + dx * ease * (1 - t * 0.7), r[1] + dy * ease * (1 - t * 0.7)];
    });
    return [...side(1), ...side(-1).reverse()];
  };
  polys(ctx, [rib(0, 1, 1.35, 0.4, 0.5)], `rgba(${dark},0.3)`);
  polys(ctx, [rib(0, 1, 1)], ribCol);
  return { out, at };
}

// ---------- コーヒーノキ（アラビカ） ----------
// えだだけだと かげが キンモクセイ・ヒイラギと 同じに なるので、手前に われた み 1つ・生の たね 1つ・やいた まめ 2つを、えだから はなして 大きく 置く。
// みは えだに ぴったり あつまり、サクランボの ような ながい えは ない（えは ごく みじかく、えだと みの うしろに かくれる）。
// はは 1つの ふしに 2まい 向かいあう（1まいは おく、1まいは 手前へ たれる）。ふちは ぎざぎざで なく 波うつ
const COFFEE_TONE = {
  red: { skin: ['#f2604a', '#d42a2c', '#b01826', '#7e0f1c'], line: '#560a16', lite: '255,176,150' },
  deep: { skin: ['#e04a3e', '#bd1f2a', '#971422', '#680c1a'], line: '#480812', lite: '255,160,140' },
  gold: { skin: ['#fbc65e', '#ee9434', '#d06a24', '#96421a'], line: '#743214', lite: '255,226,160' },
  green: { skin: ['#cfe08a', '#9dc05c', '#729c42', '#4b7430'], line: '#38582a', lite: '236,248,190' },
};
// み 1つ。ang = 先（花の あと）の むき。先の 小さな まるい あとを 見せる（サクランボや ナンテンに ない しるし）
function coffeeBerry(ctx, x, y, r, ang, kind, seed) {
  const q = seeded(seed * 71 + 9);
  const T = COFFEE_TONE[kind];
  const body = place(ell(0, 0, r * 1.08, r * 0.96, 16), x, y, ang);
  shape(ctx, body, rgrad(ctx, x - r * 0.36, y - r * 0.4, r * 1.6, T.skin, x + r * 0.05, y + r * 0.08), T.line, 0.4);
  within(ctx, body, () => edgeShade(ctx, x - r * 0.12, y - r * 0.16, r, r * 0.92, T.lite, 0.42, 0.9, 1.2));
  // 先の あと: 小さな ちゃいろの くぼみ。はんぶん くらいの みにだけ 見せ、つやの 窓に かかる むきの ものは むこうがわに かくす
  // （ぜんぶに こい わを つけると 目玉に、つやと かさなると よごれに 見えた）
  const f = 0.55 + q() * 0.3;
  const [u, v] = [Math.cos(ang) * f, Math.sin(ang) * f];
  if (q() < 0.62 && Math.hypot(u + 0.42, v + 0.48) > 0.62) {
    const flat = Math.sqrt(1 - f * f), d = r * (0.13 + q() * 0.04);
    shape(ctx, ell(x + u * r, y + v * r, d * flat, d, 9, ang), 'rgba(96,44,22,0.62)', 'rgba(240,190,140,0.4)', 0.22);
  }
  // つや: まるみに そって まがった 窓
  const dim = kind === 'deep' ? 0.55 : 1; // おくの みは 光が よわい
  const w = 0.09 + q() * 0.13, a0 = -2.85 + q() * 0.45, a1 = a0 + 0.62 + q() * 0.6;
  const o = [], n = [];
  for (let i = 0; i <= 6; i++) { const a = a0 + ((a1 - a0) * i) / 6, k = w * Math.sin((PI * (i + 0.5)) / 7); o.push([x + Math.cos(a) * r * (0.66 + k), y + Math.sin(a) * r * (0.64 + k)]); n.push([x + Math.cos(a) * r * (0.66 - k), y + Math.sin(a) * r * (0.64 - k)]); }
  shape(ctx, [...o, ...n.reverse()], `rgba(255,248,240,${((0.52 + q() * 0.34) * dim).toFixed(2)})`);
}
const COFFEE_LEAF = { pos: 0.44, fat: 0.86, slim: 1.35, veins: 7, wave: 0.115, edge: '#1f4524', vein: 'rgba(190,220,150,0.5)', veinW: 0.36, midW: 0.9, dark: '12,40,20', puff: 'rgba(226,246,206,0.15)', ang: 1.15 };
const coffeeGreen = [['#5c9a4a', '#2f7038', '#1c512c'], ['#78b058', '#418443', '#286235'], ['#4a8543', '#286233', '#194728']];
// まめ（raw = やく まえの うすい みどりの たね）: ひらたい 面を こちらへ。まんなかの すじは ゆるい S の 字で、中に うすい かわが のこる（まっすぐで ふかい みぞは パンに 見える）
function coffeeBean(ctx, x, y, L, W, ang, seed, raw = false) {
  const q = seeded(seed * 53 + 3);
  const P = (p) => place(p, x, y, ang);
  const out = P([[-L, 0.02 * W], [-L * 0.9, -W * 0.5], [-L * 0.55, -W * 0.9], [-L * 0.05, -W * 1.02], [L * 0.5, -W * 0.9], [L * 0.88, -W * 0.52], [L, W * 0.02], [L * 0.9, W * 0.52], [L * 0.52, W * 0.92], [0, W * 1.03], [-L * 0.52, W * 0.93], [-L * 0.88, W * 0.55]].map(([a, b]) => [a * (1 + (q() - 0.5) * 0.03), b * (1 + (q() - 0.5) * 0.04)]));
  shape(ctx, out, rgrad(ctx, x - L * 0.3, y - W * 0.55, L * 1.7, raw ? ['#f3f0cc', '#d9d8a4', '#b7b87c', '#8c8f56'] : ['#a5683c', '#7c4826', '#56301a', '#351b0f']), raw ? '#5f6236' : '#241009', 0.55);
  within(ctx, out, () => {
    const spots = Array.from({ length: 70 }, () => ell(x + (q() - 0.5) * L * 2, y + (q() - 0.5) * L * 1.8, 0.2 + q() * 0.4, 0.16 + q() * 0.22, 6, ang));
    polys(ctx, spots.slice(0, 40), raw ? 'rgba(96,100,50,0.16)' : 'rgba(40,18,8,0.28)');
    polys(ctx, spots.slice(40), 'rgba(214,150,96,0.2)');
    edgeShade(ctx, x - L * 0.1, y - L * 0.1, L, L * 0.86, raw ? '70,76,34' : '24,8,2', raw ? 0.34 : 0.5, 0.5, 1.12);
  });
  // すじ
  const mid = (t) => [t * L, W * 0.13 * Math.sin(t * 3.1)];
  const groove = (k, d) => { const u = [], v = []; for (let i = 0; i <= 14; i++) { const t = -0.96 + (1.92 * i) / 14; const h = k * W * (0.35 + 0.65 * Math.cos(t * 1.45)); const [a, b] = mid(t); u.push([a, b - h + d]); v.push([a, b + h + d]); } return P([...u, ...v.reverse()]); };
  shape(ctx, groove(0.2, -W * 0.06), raw ? 'rgba(96,100,54,0.35)' : 'rgba(40,18,8,0.35)');
  shape(ctx, groove(0.115, 0), raw ? '#6c6e3c' : '#2a1209');
  shape(ctx, groove(0.038, W * 0.035), raw ? '#d8d2a0' : '#a97c50');
  // 面の つや: すじの 上がわの ふくらみに ほそく
  const [gx, gy] = P([[-L * 0.25, -W * 0.56]])[0];
  glow(ctx, gx, gy, L * 0.42, W * 0.24, '255,222,184', 0.5);
  const [hx, hy] = P([[L * 0.1, W * 0.52]])[0];
  glow(ctx, hx, hy, L * 0.42, W * 0.2, '226,160,110', 0.28);
}
// われた み: 赤い かわと うすい しるの 中に、うす緑がかった たねが 2つ、ひらたい 面を むかいあわせて 入って いる
function coffeeOpen(ctx, x, y, r, ang) {
  const P = (p) => place(p, x, y, ang, r);
  const back = P([[-0.95, -0.1], [-0.76, -0.68], [-0.26, -0.98], [0.3, -0.98], [0.82, -0.66], [1.06, -0.06], [1.02, 0.5], [0.62, 0.98], [0.04, 1.16], [-0.52, 1.02], [-0.88, 0.56]]);
  // みじかい え（えだから とった あと）
  stalk(ctx, P([[0.02, -0.7], [0.0, -1.1], [-0.08, -1.4]]), [r * 0.26, r * 0.2, r * 0.26], ['#a9bb62', '#6e8a3c'], '#4a5e2c', 0.4, 10);
  shape(ctx, back, rgrad(ctx, x - r * 0.3, y - r * 0.2, r * 1.6, COFFEE_TONE.red.skin), COFFEE_TONE.red.line, 0.5);
  const face = P([[-0.9, -0.02], [-0.7, -0.62], [-0.24, -0.88], [0.26, -0.88], [0.72, -0.6], [0.9, 0], [0.76, 0.56], [0.36, 0.88], [-0.1, 0.94], [-0.56, 0.78], [-0.84, 0.42]]);
  shape(ctx, face, lgrad(ctx, x - r, y - r, x + r, y + r, ['#fbe3cf', '#f4c9ae', '#e6a48c']), '#a81c28', 0.7);
  for (const sg of [-1, 1]) {
    const seed = P([[0.045, -0.7], [0.4, -0.62], [0.67, -0.22], [0.69, 0.2], [0.44, 0.62], [0.045, 0.76], [0.02, 0.4], [0.06, 0], [0.02, -0.4]].map(([a, b]) => [a * sg, b + (sg > 0 ? 0.03 : 0)]));
    const [cx, cy] = P([[0.3 * sg - 0.1, -0.24]])[0];
    shape(ctx, seed, rgrad(ctx, cx, cy, r * 1.05, ['#fdfbe6', '#edeabf', '#cfcd94', '#a5a468']), '#7f7c48', 0.45);
    glow(ctx, cx - r * 0.02, cy - r * 0.06, r * 0.2, r * 0.32, '255,255,250', 0.7);
  }
}
// ふしの みを かためて かく。かさなる ところに かげを おとす（下の みの 上に だけ。白い 紙には かげを つけない）
function coffeeBunch(ctx, list, seed) {
  list.forEach(([x, y, r, a, t = 'red'], i) => {
    for (let j = 0; j < i; j++) {
      const [u, v, s] = list[j];
      if (Math.hypot(u - x, v - y) < s + r) within(ctx, ell(u, v, s * 0.94, s * 0.94, 14), () => { for (const k of [1.06, 1.15, 1.26]) shape(ctx, ell(x + 0.5, y + 1, r * k, r * k, 14), 'rgba(50,4,10,0.17)'); });
    }
    coffeeBerry(ctx, x, y, r, a, t, seed * 20 + i);
  });
}
const coffeeTree = {
  group: 'madder', level: 2, similar: ['sweetCherry', 'osmanthus', 'holly'],
  box: [-88, -68, 88, 62],
  draw(ctx) {
    const lf = (spine, w, tone, seed, o = {}) => {
      // え: みじかい。えだの 中から 先に 描いて つけねを かくす
      const [[ax, ay], [bx, by]] = spine;
      stalk(ctx, [o.from, [(o.from[0] + ax) / 2, (o.from[1] + ay) / 2 + 0.6], [ax + (bx - ax) * 0.12, ay + (by - ay) * 0.12]], [2.2, 1.7, 1.6], ['#9dbb62', '#5f8a3e'], '#2f5426', 0.4, 10);
      const { at } = blade(ctx, spine, w, { ...COFFEE_LEAF, tone: coffeeGreen[tone], seed, ...o });
      // つや: 光の がわに、脈の あいだで とぎれる しろい ひかり（1本の おびに すると リボンに 見える）
      const sg = o.sheen ?? -1;
      const s = [];
      for (let i = 0; i < 5; i++) { const t = 0.17 + i * 0.115, k = 0.72 - Math.abs(i - 1.6) * 0.09; s.push([at(t, sg * 0.2), at(t + 0.05, sg * 0.42), at(t + 0.1, sg * k), at(t + 0.155, sg * k), at(t + 0.115, sg * 0.42), at(t + 0.075, sg * 0.2)]); }
      polys(ctx, s, 'rgba(240,252,236,0.17)', null, 0, true);
      polys(ctx, s.slice(0, 3).map((p) => p.map(([x, y], i) => [x + (p[(i + 3) % 6][0] - x) * 0.22, y + (p[(i + 3) % 6][1] - y) * 0.22])), 'rgba(250,255,248,0.2)', null, 0, true);
    };
    // おくの は（ふしごとに 1まいめ）
    lf([[-57, -24], [-59, -37], [-53, -53], [-38, -67]], 25, 0, 1, { from: [-58, -14], up: 0.92 });
    lf([[-18, -28], [-14, -42], [-1, -57], [21, -66]], 27, 1, 2, { from: [-20, -18], down: 0.88 });
    lf([[25, -26], [32, -38], [46, -47], [67, -51]], 25, 0, 3, { from: [19, -17], up: 0.95 });
    lf([[55, -13], [63, -21], [74, -25], [87, -22]], 16, 1, 4, { from: [50, -8] });
    const S = stalk(ctx, [[-86, -8], [-58, -14], [-20, -18], [19, -17], [50, -8], [61, -1]], [5.8, 5.2, 4.4, 3.8, 3, 1.7], ['#b39a72', '#6f5a3c'], '#40301f', 0.5, 48);
    cutEnd(ctx, S, ['#e2cfa6', '#a88a5c'], '#40301f');
    lf([[52, 0], [59, 9], [66, 20], [68, 34]], 17, 2, 8, { from: [50, -8], sheen: 1 });
    // えだの うしろ・うえの み
    coffeeBunch(ctx, [[-75, -19, 5.6, -2.5, 'deep'], [-67.5, -26, 6, -1.9], [-55.6, -25.2, 6.4, -1.2, 'deep'], [-47.4, -17.6, 5.8, -0.4]], 1);
    coffeeBunch(ctx, [[-33, -22.4, 6.2, -2.6], [-25.6, -30, 5.8, -1.9, 'deep'], [-14, -31, 6.4, -1.3], [-6, -24, 5.8, -0.5, 'deep']], 2);
    coffeeBunch(ctx, [[11.4, -24.4, 5.8, -2.4, 'deep'], [20, -29.6, 6.2, -1.7], [31, -24, 5.8, -0.6, 'green']], 3);
    // 手前へ たれる は
    lf([[-62, -4], [-71, 6], [-76, 21], [-74, 40]], 23, 1, 5, { from: [-58, -14], up: 0.92, sheen: 1 });
    lf([[-22, -8], [-19, 2], [-9, 13], [8, 20]], 20, 0, 6, { from: [-20, -18], down: 0.95 });
    lf([[20, -8], [23, 2], [32, 14], [48, 23]], 20, 1, 7, { from: [19, -17] });
    coffeeBunch(ctx, [[-76, -8.6, 6.2, 2.9, 'green'], [-48.4, -6.6, 6, 0.3], [-66.6, -0.4, 6.6, 2.1], [-55.4, 0.6, 5.8, 1.2, 'deep'], [-65, -12.6, 6.8, 2.4], [-54.6, -10.4, 6.6, 0.9]], 4);
    coffeeBunch(ctx, [[-32.6, -11, 6.4, 2.9, 'deep'], [-6.4, -12.6, 6.2, 0.2], [-25, -3.4, 5.8, 2.1], [-14.6, -3.6, 6.4, 1.2, 'green'], [-19.4, -16.4, 7, 1.5], [-9.6, -21, 5.4, -0.2, 'gold']], 5);
    coffeeBunch(ctx, [[10.4, -12.4, 6.4, 2.8], [33, -12.4, 6, 0.1, 'deep'], [16.6, -4, 5.8, 2, 'deep'], [27.4, -3.6, 6.4, 1.1], [18.6, -17.4, 6, -2.4, 'green'], [25, -14, 6.8, 1.2]], 6);
    coffeeBunch(ctx, [[43, -13, 4.4, -2.6, 'green'], [51.4, -14.6, 4.8, -1.3], [42.6, -4.4, 4.8, 2.6], [56, -6.4, 4.4, 0.3, 'green'], [49.2, -6.6, 5.2, 1.4, 'deep']], 7);
    // 手前の われた みと まめ（えだから はなす。みより 大きいので、べつに 大きく した ものだと わかる）。
    // かげは 1つずつ（つなげると、ゲームの かげで 1まいの おさらに のった 形に なる）
    for (const [a, b] of [[-46, -18], [-10, 14], [26, 50], [60, 85]]) soilShadow(ctx, a, b, 59.4, 1.4);
    coffeeOpen(ctx, -33, 43, 15, -0.16);
    coffeeBean(ctx, 1, 48.8, 12.6, 9.2, -0.4, 1, true); // みから 出した ばかりの たね。みの 中の たねと 茶色い まめが 同じ ものだと つながる（ないと チョコや くりの おかしに 見えた）
    coffeeBean(ctx, 37, 47.6, 13.8, 10.2, 0.42, 2);
    coffeeBean(ctx, 71, 49.8, 13.4, 9.2, -0.14, 3);
  },
};

// ---------- ヤナギ（シダレヤナギ） ----------
// 木の 形が 名物なので 木 ぜんたい。むずかしいのは「すきま」: たれた えだが つながると、みどりの かたまり・モップ・クラゲに 見える。
// だから えだの 先ごとに カーテンを 1まいずつ 作り、はば・長さ・たれはじめの 高さを ばらばらに して、あいだに 白い すきまを のこす。
// すきまからは みきと 大きな えだが 見える。すその 先は 1本ずつ 長さが ちがい、みんな 宙で おわる（じめんに つくと ねっこに 見える）。
// えだが 左右 おなじ 高さ・同じ ひらきで、まんなかが からっぽだと「ひらいた かさ・ふんすい」に 見えた → 左の えだは ひくく 長く、てっぺんは すこし 右。
// えだの とちゅうからも 小えだを たらし、みきの 前にも カーテンを 重ねて、奥ゆきの ある 木に する。
// かぜは 左から: どの えだも 先ほど すこし 右へ ながれる。
const WILLOW = [[44, 74, 30], [70, 106, 40], [104, 142, 52], [142, 176, 70], [182, 206, 98], [212, 226, 132]];

// たれた えだ 1本の 芯。(x, y) = 大きな えだの 先、ox = 外へ はみだす はば（まず 外へ 弓なりに 出てから たれる）、hump = もりあがり、len = 長さ、wind = かぜ
function willowStrand(x, y, ox, hump, len, wind, wob, n = 15) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = Math.min(1, t / 0.24);
    const px = x + ox * Math.sin((a * PI) / 2);
    const rise = hump * Math.sin(PI * Math.min(1, t / 0.3));
    const fall = len * Math.max(0, t - 0.06) ** 1.12;
    out.push([px + wind * t ** 2.2 + wob * Math.sin(t * 5.2 + x) * t, y - rise + fall]);
  }
  return out;
}
// ほそい は 1まい（つけね → 先。たれて すこし まがる）
const slim = (x, y, a, l, w, bend) => {
  const at = (t, v) => { const f = a + bend * t; return [x + Math.cos(a + bend * t * 0.5) * l * t - Math.sin(f) * v * w, y + Math.sin(a + bend * t * 0.5) * l * t + Math.cos(f) * v * w]; };
  // おくの 小さい はは 点を へらす（見た目は 同じで はやい）
  return l < 7.6 ? [at(0, 0), at(0.35, -0.5), at(1, 0), at(0.35, 0.5)] : [at(0, 0), at(0.2, -0.42), at(0.45, -0.5), at(0.75, -0.3), at(1, 0), at(0.75, 0.3), at(0.45, 0.5), at(0.2, 0.42)];
};
// えだに ならぶ は（左右 たがいちがい、先は 下むき）。lift = あかるさ。返す: g[色] に ためる（色ごとに まとめて ぬる）
function willowLeaves(q, c, g, { gap, L, W, lift, from = 0.1, spread = 0.5 }) {
  let next = 0, side = 1, d = 0;
  const n = c.length - 1;
  for (let i = 1; i <= n; i++) {
    const [p, r] = [c[i - 1], c[i]];
    const l = Math.hypot(r[0] - p[0], r[1] - p[1]);
    const a = Math.atan2(r[1] - p[1], r[0] - p[0]) < 0 ? 0.35 + (r[0] < p[0] ? PI - 0.7 : 0) : Math.atan2(r[1] - p[1], r[0] - p[0]); // のぼる ところでも はは 上を むかない
    while (next < d + l) {
      const f = (next - d) / l;
      const t = (i - 1 + f) / n;
      if (t > from) {
        // 先は かならず 下へ たれる: えだが 横を むく ところでも 葉は 下むきに
        const dir = a * 0.6 + (PI / 2) * 0.4 - side * (spread * (0.6 + q() * 0.7));
        const k = clamp(lift + (q() - 0.5) * 0.42 + (side < 0 ? -0.08 : 0.08));
        g[Math.min(g.length - 1, Math.floor(k * g.length))].push(slim(p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f, dir, L * (0.72 + q() * 0.5) * (t > 0.9 ? 0.8 : 1), W * (0.8 + q() * 0.4), side * 0.24));
      }
      side = -side;
      next += gap * (0.75 + q() * 0.5);
    }
    d += l;
  }
}
// カーテン 1まい: x・y = 大きな えだの 先、w = はばの はんぶん、out = 外へ 出る むき、len = 長さ、n = えだの 数
function willowCurtain(ctx, q, { x, y, w, out, len, n, hump = 7, lift = 0.5, wind = 8, L = 6, W = 1.15, gap = 2.6, rag = 0.42 }) {
  const g = Array.from({ length: 6 }, () => []);
  const twig = [];
  for (let i = 0; i < n; i++) {
    const v = n === 1 ? 0 : -1 + (2 * i) / (n - 1);
    // すその ふぞろい: まんなかほど 長く、1本ずつ ちがう
    const l = len * (1 - 0.16 * v * v) * (1 - rag * q());
    const c = willowStrand(x + v * 1.6, y + Math.abs(v) * 1.2, out + v * w, hump * (0.8 + q() * 0.4) * (1 - 0.3 * Math.abs(v)), l, wind * (0.8 + q() * 0.5), 0.8 + q());
    twig.push(c);
    willowLeaves(q, c, g, { gap, L, W, lift: lift - 0.12 * v });
  }
  curves(ctx, twig, '#8a8a3e', 0.42);
  const cols = steps(WILLOW, 6);
  g.forEach((list, i) => polys(ctx, list, cols[i]));
}
const weepingWillow = {
  group: 'willow', level: 2, similar: ['wisteria', 'baobab'],
  box: [-84, -70, 84, 62],
  draw(ctx) {
    const q = seeded(24);
    const G = 60;
    const bark = [[72, 60, 48], [122, 106, 86], [172, 156, 132]];
    soilShadow(ctx, -20, 22, G, 2);
    // おくの カーテン（くらく、こまかい）
    for (const [x, y, out, w, len, n] of [[-38, -32, -7, 6, 60, 5], [-14, -48, -5, 7, 62, 5], [13, -54, 2, 6, 62, 4], [-1, -53, 0, 9, 44, 5], [32, -48, 5, 7, 82, 5]]) willowCurtain(ctx, q, { x, y, w, out, len, n, lift: 0.16, L: 5, W: 1.05, gap: 3.3 });
    // みきと、のびあがって 弓なりに ひらく 大きな えだ（高さは そろえない）
    const { out, cores } = woodBody(ctx, [
      [[[0.6, G], [1.4, 44], [1.6, 30], [1, 18]], [13.4, 10.8, 10, 8]],
      [[[1, 34], [-6, 17], [-23, -3], [-51, -25]], [8, 6.2, 4.4, 1.2]],
      [[[2.4, 26], [10, 3], [22, -20], [44, -41]], [7.4, 5.8, 4, 1.2]],
      [[[0, 22], [-4, -4], [-12, -28], [-29, -46]], [6.4, 5, 3.4, 1]],
      [[[2, 24], [4.4, -4], [6, -32], [17, -57]], [6.6, 5.4, 3.6, 1]],
    ], bark, { edge: '#453829', floor: G + 0.6, foot: [{ p: [[-1.6, G - 24], [-5, G - 9], [-9.6, G + 2], [11.6, G + 2], [7, G - 9], [4.4, G - 24]], k: 4 }] });
    // かわの たての ふかい すじ: みきから えだへ ながれる 線の 上に、両はしの とがった 細い 形を とびとびに ならべる
    // （線を 引いて 切ると、同じ 高さで 切れた いたや テープに 見えた）。となりどうしの 線は 近づいたり はなれたり して、ほそ長い ひしがたの あみに なる
    const furrow = [[], [], []];
    const across = (S, i, f) => { const [a, b] = S.up[i][0] < S.down[i][0] ? [S.up[i], S.down[i]] : [S.down[i], S.up[i]]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    [1, 3, 4, 2].forEach((m, slot) => {
      for (let lane = 0; lane < 4; lane++) {
        const f = 0.14 + lane * 0.24, way = [];
        for (let i = 0; i <= 7; i++) way.push(across(cores[0], i, 0.5 + ((slot + f) / 4 - 0.5) * (i ? 1 + 0.12 / i : 1.45))); // ねもとは ひろがる
        for (let i = 3; i <= 11; i++) way.push(across(cores[m], i, f));
        const c = resample(way, 61);
        for (let i = Math.floor(q() * 2); i < 56;) {
          const l = 5 + Math.floor(q() * 9), wide = (0.34 + q() * 0.42) * (1 - i / 90), L = [], R = [];
          for (let k = 0; k <= l && i + k <= 60; k++) {
            const [px, py] = c[i + k], h = wide * Math.max(0, Math.sin((PI * k) / l)) ** 0.8, sway = 0.5 * (1 - i / 80) * Math.sin((i + k) * 0.36 + lane * PI);
            L.push([px + sway - h, py]); R.push([px + sway + h, py]);
          }
          if (L.length > 3) { furrow[wide > 0.5 ? 0 : 1].push([...L, ...R.reverse()]); furrow[2].push([...L.map(([a, b], k) => [a - 0.6 * Math.sin((PI * k) / (L.length - 1)), b]), ...L.slice().reverse()]); }
          i += l - 1 + Math.floor(q() * 4);
        }
      }
    });
    within(ctx, out, () => {
      polys(ctx, furrow[2], 'rgba(214,200,176,0.4)');
      polys(ctx, furrow[1], 'rgba(48,36,26,0.5)');
      polys(ctx, furrow[0], 'rgba(48,36,26,0.68)');
    });
    // てまえの カーテン: そとから まんなかへ。はば・長さ・高さを そろえない
    const front = [
      [-51, -26, -17, 8, 78, 7, 0.52], [44, -41, 20, 8, 92, 7, 0.4],
      [-31, -44, -13, 7, 80, 6, 0.56], [24, -54, 14, 7.5, 74, 7, 0.46],
      [-9, -56, -9, 7, 56, 7, 0.62], [12, -62, 7, 7, 52, 7, 0.56],
      [-14, -26, -5, 5, 62, 5, 0.6], [14, -12, 7, 4.4, 52, 4, 0.42], [2, -58, -1, 4, 74, 4, 0.56], // まんなかと、えだの とちゅうからも（ないと まんなかが からっぽの かさに 見える）
    ];
    for (const [x, y, out2, w, len, n, lift] of front) willowCurtain(ctx, q, { x, y, w, out: out2, len, n, lift });
    // てっぺん: みじかい えだが もりあがって かさなり、まるい かたちを つくる
    for (const [x, y, out2, w, len, n] of [[-41, -36, -9, 9, 28, 6], [37, -48.6, 10, 9, 28, 6], [-23, -50, -8, 9, 26, 6], [22, -59, 8, 9, 26, 6], [0, -60, -4, 10, 32, 7], [10, -64, 1, 7, 26, 5]]) willowCurtain(ctx, q, { x, y, w, out: out2, len, n, lift: 0.7, hump: 5, wind: 3, gap: 2.3 });
    // いちばん 手前の 長い えだ: はを 大きく はなして、1まいずつ の 形を 見せる
    const lead = [[-50, -24, -24, 76], [-50, -24, -11, 62], [-30, -44, -16, 78], [-28, -44, -5, 58], [-13, -26, -8, 56], [22, -54, 9, 74], [25, -52, 19, 60], [43, -39, 15, 82], [43, -39, 29, 70]];
    const twig = [];
    const g = Array.from({ length: 6 }, () => []);
    for (const [x, y, ox, len] of lead) {
      const c = willowStrand(x, y, ox, 7, len, 9 + q() * 3, 1);
      twig.push(c);
      willowLeaves(q, c, g, { gap: 3.1, L: 9.4, W: 1.75, lift: 0.7, from: 0.16, spread: 0.62 });
    }
    curves(ctx, twig, '#9a8a3c', 0.6);
    const cols = steps(WILLOW, 6);
    g.forEach((list, i) => polys(ctx, list, cols[i], 'rgba(44,74,30,0.75)', 0.26));
  },
};

// ---------- マングローブ（ヤエヤマヒルギ） ----------
// 名物は ねの 形なので 木 ぜんたい（しおが ひいて ねが 見える とき）。ねは 高さの 4わりほど、木の はばと 同じ くらい ひろがる。
// ねと ねの あいだの 白い すきまが いのち: うまると かたまりに、ぜんぶ 同じ 弓に すると クモや タコの あしに 見える。
// → みきを 太く、ねの 出る ところより 上に 長く 見せ（からだの すぐ 下から 足が 出ると タコに なる）、出る 高さ・ひらき・太さを 1本ずつ かえ、とちゅうで 2つに 分かれる ねを まぜ、みきと、はの かたまりに 分かれた 木の 上を しっかり 見せる。
const MANG_BARK = [[70, 54, 42], [132, 110, 86], [186, 164, 134]];
const MANG_FAR = [[62, 50, 40], [100, 84, 66], [132, 114, 92]];
const MANG_G = 51;
// は 1まい（だ円。長さは はばの 2ばい、先は みじかく とがる）。dark = ひとまわり 大きい 形（ふちどり。線を ひくより ずっと はやい）
const mangLeaf = (x, y, a, l, w, bend = 0) => {
  const at = (t, v) => { const f = a + bend * t; return [x + Math.cos(a + bend * t * 0.5) * l * t - Math.sin(f) * v * w, y + Math.sin(a + bend * t * 0.5) * l * t + Math.cos(f) * v * w]; };
  const ring = (e, m) => [at(-m, 0), at(0.1, -0.24 - e), at(0.27, -0.42 - e), at(0.5, -0.5 - e), at(0.73, -0.41 - e), at(0.9, -0.2 - e), at(1.05 + m, 0), at(0.9, 0.2 + e), at(0.73, 0.41 + e), at(0.5, 0.5 + e), at(0.27, 0.42 + e), at(0.1, 0.24 + e)];
  return { pts: ring(0, 0), rim: ring(0.2 / w, 0.2 / l), lite: [at(0.2, -0.1), at(0.34, -0.36), at(0.6, -0.36), at(0.8, -0.18), at(0.58, -0.12)], shade: [at(0.06, 0.03), at(0.96, 0.02), at(0.76, 0.36), at(0.5, 0.46), at(0.26, 0.36)], rib: [at(0.08, 0), at(0.5, 0), at(0.88, 0)] };
};
const MANG_DEEP = ['#1b3f29', '#214a2c'];
const MANG_TONE = [['#2b5f34', '#326a38'], ['#47873f', '#529345'], ['#74ab4c', '#86ba58']]; // かげ・ふつう・ひなた（はっきり 3だん）
// えだ先 1つ: はは みじかい 小えだに 2まいずつ 向かいあって つき、つけねが すこしずつ ずれる。
// ぜんぶを 1点から ひらくと「てのひらの 形の 1まいの は（カエデ・ヤツデ）」に 見えた → つけねを はなし、だ円が 1まいずつ すきまを あけて 見える ように する。
// dir = 小えだの むき、kind = 0 よこから（上へ 3〜4まい・下へ たれる 1〜2まい）/ 1 うえから（まわりに 5〜6まい）、lum = あかるさ
function mangTuft(ctx, q, x, y, dir, size, kind, lum, foot = 2.8) {
  const [ux, uy] = [Math.cos(dir), Math.sin(dir)];
  const plan = [];
  if (kind) {
    const n = 5 + (q() < 0.4 ? 1 : 0), turn = q() * TAU;
    for (let i = 0; i < n; i++) plan.push([turn + ((i + (q() - 0.5) * 0.36) / n) * TAU, (i % 2 ? 0.9 : -0.9) + q() * 0.6, 1]);
  } else {
    const s = q() < 0.5 ? -1 : 1;
    plan.push([dir - s * (1.85 + q() * 0.5), -2.4, 0.8], [dir + s * (1.25 + q() * 0.3), -1.5, 1], [dir - s * (0.82 + q() * 0.26), 0.2, 1.04], [dir + s * (0.4 + q() * 0.2), 1.5, 1], [dir - s * (0.12 + q() * 0.16), 2.3, 0.84]);
    if (q() < 0.4) plan.splice(1, 1);
  }
  shape(ctx, [[x - ux * foot, y - uy * foot, 1], [x - uy * 0.4, y + ux * 0.4], [x + ux * 2.6, y + uy * 2.6, 1], [x + uy * 0.4, y - ux * 0.4]], '#5c5a30'); // 両はしを とがらせる（まるい はしが はの 上に 見えると、はった 棒に なる）
  const g = [[], [], []];
  for (const [a, s, k] of plan) {
    // よこ・下を むく はは ななめに 見えて ほそく なる
    const flat = kind ? 0.76 + 0.24 * Math.abs(Math.cos(a)) : 1;
    const L = size * k * flat * (0.78 + q() * 0.46);
    const w = size * (0.46 + q() * 0.08) * (k < 0.9 ? 0.82 : 1) * (kind ? 1.12 - 0.12 * Math.abs(Math.sin(a)) : 1);
    const [bx, by] = [x + ux * s + Math.cos(a) * 1.1, y + uy * s + Math.sin(a) * 1.1];
    const t = lum - 0.3 * Math.sin(a) + (q() - 0.5) * 0.5;
    g[t < 0.34 ? 0 : t < 0.78 ? 1 : 2].push(mangLeaf(bx, by, a, L, w, (q() - 0.5) * 0.5 + 0.16 * Math.cos(a)));
  }
  const c = q() < 0.5 ? 0 : 1;
  g.forEach((l, i) => {
    if (!l.length) return;
    polys(ctx, l.map((d) => d.rim), '#1c3d26');
    polys(ctx, l.map((d) => d.pts), MANG_TONE[i][c]);
    polys(ctx, l.map((d) => d.shade), 'rgba(16,52,30,0.2)');
    polys(ctx, l.map((d) => d.lite), 'rgba(226,246,206,0.24)');
  });
  lines(ctx, g.flat().map((d) => d.rib), 'rgba(206,226,150,0.42)', 0.26, true);
}
// はの かたまり 1つ: えだ先を ちらし、おくに くらい はを まばらに
function mangMass(ctx, q, x, y, rx, ry, n, size, far = false) {
  const buds = Array.from({ length: n }, (_, i) => { const a = i * 2.4 + q() * 0.7, r = Math.sqrt((i + 0.4) / n); return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; }).sort((a, b) => a[1] - b[1]);
  const deep = [[], []];
  for (const [bx, by] of buds) for (let k = 0; k < 5; k++) { const a = q() * TAU; deep[k % 2].push(mangLeaf(bx + Math.cos(a) * 1.4, by + 1 + Math.sin(a) * 1.4, a, size * (0.8 + q() * 0.3), size * 0.46).pts); }
  deep.forEach((l, i) => polys(ctx, l, MANG_DEEP[i]));
  if (far) return;
  buds.forEach(([bx, by], i) => {
    const dir = -PI / 2 + ((bx - x) / rx) * 0.8 + (q() - 0.5) * 0.5;
    mangTuft(ctx, q, bx, by, dir, size, i % 3 === 1 ? 1 : 0, 0.5 - 0.1 * ((bx - x) / rx) - 0.26 * ((by - y) / ry));
  });
}
// えだから さがる め（たねが 木の 上で のびた もの）: ちゃいろの 小さな み → ながい みどりの ぼう。下の ほうが すこし 太く、先は とがる
// [tx, ty] = えが 出る えだ先（そこに あとから はの たばを かぶせて、えの 上の はしを かくす。はしが 見えると、木の 下に うく かざりに 見える）
function mangSpear(ctx, tx, ty, x, y, L, w, lean = 0) {
  const P = (p) => place(p, x, y, lean);
  const [bx, by] = P([[0, 0]])[0];
  snakeFill(ctx, [[tx, ty], [tx + (bx - tx) * 0.3, ty + (by - ty) * 0.5], [bx, by]], [0.4, 0.8, 0.95], '#5c5a30');
  const rod = P([[-w * 0.2, w * 0.9], [-w * 0.3, L * 0.3], [-w * 0.46, L * 0.68], [-w * 0.36, L * 0.86], [0, L, 1], [w * 0.36, L * 0.86], [w * 0.46, L * 0.68], [w * 0.3, L * 0.3], [w * 0.2, w * 0.9]]);
  shape(ctx, rod, lgrad(ctx, x - w * 0.5, 0, x + w * 0.5, 0, ['#c4dc7c', '#8db84c', '#567f34']), '#38582a', 0.34);
  shape(ctx, P([[-w * 0.22, -w * 0.5], [-w * 0.5, w * 0.5], [-w * 0.4, w * 1.1], [w * 0.4, w * 1.1], [w * 0.5, w * 0.5], [w * 0.22, -w * 0.5]]), '#8a6238', '#4c341e', 0.3);
}
// 細い えを 1色で（先へ すこし 太く なる）
const snakeFill = (ctx, pts, w, color) => shape(ctx, snake(pts, w, 8).outline, color);
// 水の 線（うすく ほそく、両はしは とがって 消える）
function waterLine(ctx, a, b, y, h, color, seed = 1) {
  const n = 16, up = [], dn = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = a + (b - a) * t, py = y + Math.sin(x * 0.17 + seed * 2) * h * 0.8, w = h * Math.sin(PI * t) ** 0.5; up.push([x, py - w]); dn.push([x, py + w]); }
  shape(ctx, [...up, ...dn.reverse()], color);
}
const mangrove = {
  group: 'stiltMangrove', level: 2, similar: ['baobab', 'weepingWillow'],
  box: [-81, -69, 81, 60],
  draw(ctx) {
    const q = seeded(41);
    const G = MANG_G;
    // ね 1本: (x0, y0) = みきから 出る ところ、x1 = さきの 場所、g = じめんの 高さ、low = 出て すぐ どれだけ 下へ むかうか（0 = 水平。水平に そろえると 水道の くだに 見える）、
    // sag = 弓の ふくらみ。すこしずつ ゆがませる（きれいな 円弧に すると 針金の 細工に 見える）
    const root = (x0, y0, x1, g, low = 0.3, sag = 1.7) => {
      const [j, k] = [(q() - 0.5) * 0.05, (q() - 0.5) * 0.05];
      return (t) => { const e = Math.sin(t * PI); return [x0 + (x1 - x0) * (1 - (1 - t) ** sag + j * e + k * Math.sin(t * 9) * e), y0 + (g - y0) * (low * t + (1 - low) * t ** 2.5 + k * e * 0.5)]; };
    };
    const path = (f) => [0, 0.16, 0.32, 0.5, 0.68, 0.85, 1].map(f);
    // おくの はの かたまりと ね（くらい）
    for (const [x, y, rx, ry, n] of [[-20, -31, 14, 6, 6], [27, -33, 14, 5, 6], [-1, -46, 15, 7, 7], [-41, -41, 9, 5, 4], [43, -43, 9, 5, 4]]) mangMass(ctx, q, x, y, rx, ry, n, 6.6, true);
    for (const [x0, y0, x1, w, low] of [[0, 6, -44, 2.6, 0.3], [1, 14, -21, 2.2, 0.36], [2, 13, 19, 2.2, 0.42], [3, 8, 39, 2.5, 0.22]]) tube(ctx, path(root(x0, y0, x1, G + 3.2, low)), [w * 1.5, w * 1.1, w, w * 0.86, w * 0.8], MANG_FAR, { n: 26, lv: 3, edge: '#3a2c20', edgeW: 0.4 });
    // 水と どろ: ほそい 線だけ
    waterLine(ctx, -79, -40, G + 7.2, 0.7, 'rgba(112,178,214,0.6)', 1);
    waterLine(ctx, 26, 79, G + 7.6, 0.7, 'rgba(112,178,214,0.6)', 2);
    waterLine(ctx, -30, 16, G + 8.6, 0.6, 'rgba(112,178,214,0.42)', 3);
    // みき・えだ・手前の ねを 1つの 形で。みきは 下へ いくほど 細く、ねに ささえられて 立つ
    const [far, near, right, inner] = [root(1, -3, -61, G + 2.7, 0.2, 1.62), root(1, 9, -32, G + 2.9, 0.36, 1.5), root(2.2, 3, 53, G + 2.7, 0.3, 1.5), root(3, 11, 30, G + 2.9, 0.26, 1.9)];
    const arms = [
      [[[3, 22], [2, 8], [1.4, -8], [1, -26]], [4.4, 7.6, 8, 5.6]],
      [[[1.4, -14], [-6, -22], [-20, -28], [-40, -34]], [5, 3.8, 2.8, 1.2]],
      [[[1.2, -18], [10, -26], [24, -30], [45, -35]], [4.6, 3.6, 2.6, 1.2]],
      [[[1, -22], [-3, -32], [-12, -42], [-18, -50]], [4.2, 3, 2.2, 1]],
      [[[1, -22], [5, -34], [12, -44], [20, -52]], [4, 3, 2.2, 1]],
      // 手前の ね（左から）
      [path(far), [5.4, 4.2, 3.6, 3, 2.6]],
      [path(near), [4.8, 3.6, 3, 2.6, 2.3]],
      [path(root(2, 17, -11, G + 3.4, 0.5)), [4, 3, 2.7, 2.3, 2.1]],
      [path(root(3, 18, 9, G + 3.4, 0.62, 1.3)), [3.8, 2.9, 2.6, 2.3, 2.1]],
      [path(inner), [4.8, 3.6, 3, 2.6, 2.3]],
      [path(right), [5.2, 4.2, 3.6, 3, 2.6]],
      // とちゅうで 分かれる ねは、もとの ねの 線の 上から 出る
      [path(root(...far(0.42), -74, G + 3.2, 0.14)), [3, 2.4, 2.1, 1.8, 1.7]],
      [path(root(...far(0.6), -52, G + 3.4, 0.7, 1.3)), [2.8, 2.2, 2, 1.8, 1.6]],
      [path(root(...right(0.34), 68, G + 3.2, 0.1)), [3, 2.4, 2.1, 1.8, 1.7]],
      [path(root(...inner(0.5), 23, G + 3.4, 0.76, 1.2)), [2.6, 2, 1.8, 1.7, 1.6]],
    ];
    const { out, cores } = woodBody(ctx, arms, MANG_BARK, { edge: '#3a2c20', edgeW: 0.45, k: 3, step: 0.8 });
    // かわの つぶ（皮目）
    const dots = [];
    cores.forEach((S) => { for (let i = 0; i < 9; i++) { const j = Math.floor(q() * 12), f = 0.2 + q() * 0.6; dots.push(ell(S.up[j][0] + (S.down[j][0] - S.up[j][0]) * f, S.up[j][1] + (S.down[j][1] - S.up[j][1]) * f, 0.3 + q() * 0.3, 0.22, 6, q() * 3)); } });
    within(ctx, out, () => polys(ctx, dots, 'rgba(222,204,176,0.6)'));
    // ねもとの どろ: ひとつづきの うすい 帯を ねの 先に かぶせ、ねの まわりだけ ふぞろいに もりあげる
    // （1本ずつ まるい どろを 置くと、きゅうばんや いすの あしに 見えた）
    const feet = [-74, -61, -52, -44, -32, -21, -11, 9, 19, 23, 30, 39, 53, 68].map((x) => [x + (q() - 0.5) * 2, 0.7 + q() * 1.5, 1.8 + q() * 2.6]);
    const [mudUp, mudDn] = [[], []];
    for (let i = 0; i <= 90; i++) {
      const x = -79 + i * (158 / 90), end = Math.min(1, (79 - Math.abs(x)) / 7) ** 0.6;
      let h = 0.5 + 0.35 * Math.sin(x * 0.21) + 0.25 * Math.sin(x * 0.53 + 1);
      for (const [fx, a, w] of feet) h += a * Math.exp(-(((x - fx) / w) ** 2));
      mudUp.push([x, G + 3.4 - h * end * 1.1]);
      mudDn.push([x, G + 3.4 + (1.5 + 0.4 * Math.sin(x * 0.16 + 2) + 0.25 * Math.sin(x * 0.43)) * end]);
    }
    shape(ctx, [...mudUp, ...mudDn.reverse()], lgrad(ctx, 0, G + 0.6, 0, G + 5.2, ['#b7a084', '#a48d72', '#8c755b']));
    polys(ctx, Array.from({ length: 26 }, () => ell(-70 + q() * 140, G + 3.6 + q() * 0.7, 1 + q() * 1.6, 0.2, 7)), 'rgba(98,78,56,0.28)');
    // さがる め: [えだ先 x, y, みの x, y, 長さ, かたむき]。えだ先から 出し、あとで 同じ ところに はの たばを かぶせる
    const hang = [[-60, -30, -59, -21, 15, 0.07], [-45, -30, -43.4, -20, 17, -0.05], [-28, -32, -29.4, -22, 14, 0.04], [18, -33, 19.4, -21.6, 13, -0.06], [35, -32, 34, -22.6, 16, 0.08], [48, -30, 49.6, -20, 17, -0.03], [63, -31, 63.6, -23.4, 13, -0.08]];
    for (const [tx, ty, x, y, l, a] of hang) mangSpear(ctx, tx, ty, x, y, l, 2.1, a);
    // はの かたまり: 大きさと 高さを かえ、あいだに そらと えだの 見える すきまを のこす
    for (const [x, y, rx, ry, n] of [[-1, -58, 14, 4.6, 7], [-28, -48, 15, 6.4, 8], [25, -54, 15, 6, 8], [-53, -34, 15, 6.4, 8], [54, -39, 14, 6.4, 8], [-22, -37, 10, 4, 4], [30, -41, 11, 4, 4], [4, -42, 12, 5, 6]]) mangMass(ctx, q, x, y, rx, ry, n, 7.8);
    hang.forEach(([tx, ty], i) => mangTuft(ctx, q, tx, ty, -PI / 2 + tx * 0.006, 7.8, i % 3 === 1 ? 1 : 0, 0.36, 1));
    // 木の 外がわの はは すこし 大きく、1まいずつ はなす（りんかくに だ円が 見える ように）
    for (const [x, y, a, sz, k] of [[-68, -35, -2.9, 9.6, 0], [-64, -43, -2.2, 9.4, 0], [68, -36, -0.2, 9.8, 0], [64, -44, -0.8, 9.4, 0], [-42, -54, -2.3, 8.8, 0], [41, -55, -0.8, 8.8, 0], [-14, -58, -1.9, 8.2, 0], [12, -58, -1.2, 8.2, 0]]) mangTuft(ctx, q, x, y, a, sz, k, 0.62);
  },
};

// ---------- オオオニバス ----------
// ハスと まちがえない ための いちばんの しるしは、はの ふちが ぐるりと かべの ように 立つ こと。
// ななめ上から 見て、むこうの ふちは うちがわ（みどり）、手前の ふちは そとがわ（あかむらさき）が 見える。高さは はの はばの 6〜7%。
// はは 水に ねて いて、えも きれこみも 見えない（スイレンの きれこみ・ハスの 立つ えを 描かない）。花は 白だけ、水の すぐ 上に。
const PAD_TILT = 0.4; // まるい はの たての つぶれ（見おろす 角度）
const PAD_TOP = [[64, 118, 50], [92, 150, 62], [124, 178, 78], [160, 204, 104]];
// は 1まい。(x, y) = 水の 面での まんなか、R = はんけい、h = ふちの 高さ、turn = まわり（すじと ふちの あさい くぼみの 場所）
function lilyPad(ctx, x, y, R, h, turn, seed) {
  const q = seeded(seed * 131 + 7);
  const ph = [q() * 6, q() * 6, q() * 6];
  // ふちは 立って すこし 外へ ひらく。高さは こまかく さざなみの ように ゆれる（まっすぐだと なべや ケーキの 型に、大きく ゆらすと へこんだ おけに 見える。本物は ほとんど まんまる）
  const wob = (a) => 1 + 0.003 * Math.sin(a * 3 + ph[0]) + 0.0025 * Math.sin(a * 7 + ph[1]);
  const notch = (a) => { const d = Math.min(...[turn, turn + PI].map((c) => Math.abs(((a - c + PI * 5) % TAU) - PI))); return Math.exp(-((d / 0.075) ** 2)); }; // むかいあう 2つの 小さな くぼみ
  const H = (a) => h * (1 + 0.02 * Math.sin(a * 5 + ph[2]) + 0.02 * Math.sin(a * 11 + ph[0]) + 0.03 * Math.sin(a * 23 + ph[1])) * (1 - 0.26 * notch(a));
  const base = (a, k = 1) => [x + Math.cos(a) * R * k * wob(a), y + Math.sin(a) * R * k * wob(a) * PAD_TILT];
  const top = (a, k = 1) => { const [u, v] = base(a, 1.055); return [u + (x - u) * (1 - k), v - H(a) * k]; };
  const N = R > 40 ? 72 : 44;
  const arc = (f, a0, a1, n = N) => Array.from({ length: n + 1 }, (_, i) => f(a0 + ((a1 - a0) * i) / n));
  // 水に うつる かげ: 手前の ふちの 下に ほそく
  shape(ctx, [...arc((a) => { const [u, v] = base(a, 1.0); return [u, v]; }, 0, PI, 30), ...arc((a) => { const [u, v] = base(a, 1 + 0.02 * Math.sin(a)); return [u, v + 1.8 * Math.sin(a)]; }, PI, 0, 30)], 'rgba(60,96,96,0.34)');
  // むこうの ふちの うちがわ（みどり。光が あたる）
  const wallIn = [...arc((a) => top(a), PI, TAU), ...arc((a) => base(a), TAU, PI)];
  shape(ctx, wallIn, lgrad(ctx, x - R, y, x + R, y, ['#7fa84e', '#a9cc72', '#b9d884', '#94ba60', '#6f9846']), null); // ねもとに 線を 引くと、はの まるみで なく おぼんや なべの かどに 見える
  // うちがわの たての すじ（下の すじの つづき）
  const nIn = Math.round(R * 0.9);
  const inner = Array.from({ length: nIn }, (_, i) => { const a = PI + ((i + 0.5 + (q() - 0.5) * 0.6) / nIn) * PI; return [base(a), top(a, 0.86)]; });
  lines(ctx, inner, 'rgba(70,108,48,0.35)', 0.4, true);
  // はの 面
  const face = arc((a) => base(a), 0, TAU).slice(0, -1);
  shape(ctx, face, lgrad(ctx, x - R * 0.7, y - R * PAD_TILT, x + R * 0.6, y + R * PAD_TILT, ['#a6cc6c', '#86b855', '#6aa048', '#548a3e']), null);
  // すじ: まんなかから 出て 2回ずつ 分かれ、あいだを 小さな よこの すじが つなぐ。へやは すこし ふくらむ（しきいしの ように そろえない）
  const n0 = R > 40 ? 13 : 10; // 小さい はは すじも へやも すくない
  const [main, fork, twig, cross, puff] = [[], [], [], [], []];
  const pt = (a, r) => { const [u, v] = base(a, r); return [u, v]; };
  for (let i = 0; i < n0; i++) {
    const a = turn + ((i + (q() - 0.5) * 0.3) / n0) * TAU, da = TAU / n0;
    main.push([pt(a, 0.03), pt(a + 0.02, 0.2), pt(a, 0.4)]);
    for (const s of [-1, 1]) {
      const b = a + s * da * 0.25;
      fork.push([pt(a, 0.4), pt(a + s * da * 0.16, 0.54), pt(b, 0.72)]);
      for (const m of [-1, 1]) twig.push([pt(b, 0.72), pt(b + m * da * 0.09, 0.85), pt(b + m * da * 0.125, 0.985)]);
    }
  }
  // ふくらんだ へや: 輪ごとに かずを ふやし、上がわに 光・下がわに かげ
  for (const [r0, r1, k] of [[0.12, 0.27, 1], [0.27, 0.42, 1], [0.44, 0.57, 2], [0.57, 0.7, 2], [0.72, 0.81, 4], [0.81, 0.89, 4], [0.89, 0.965, 4]].slice(0, R > 40 ? 7 : 5)) {
    const m = n0 * k;
    for (let i = 0; i < m; i++) {
      const a0 = turn + (i / m) * TAU + (k > 1 ? TAU / m / 2 : 0), d = TAU / m, r = r0 + (q() - 0.5) * 0.02;
      if (q() < 0.8) puff.push([pt(a0 + d * 0.16, r + 0.012), pt(a0 + d * 0.5, r + 0.004), pt(a0 + d * 0.84, r + 0.012), pt(a0 + d * 0.8, r1 - 0.03), pt(a0 + d * 0.5, r1 - 0.016), pt(a0 + d * 0.2, r1 - 0.03)]);
      cross.push([pt(a0 + d * 0.02, r1 + (q() - 0.5) * 0.02), pt(a0 + d * 0.5, r1 + 0.012), pt(a0 + d * 0.98, r1 + (q() - 0.5) * 0.02)]);
    }
  }
  // すじと へやは はの 中に おさまるので、切りぬかずに 描く（はやい）
  {
    polys(ctx, puff.filter((_, i) => i % 2), 'rgba(214,238,160,0.2)');
    polys(ctx, puff.filter((_, i) => i % 2 === 0), 'rgba(214,238,160,0.11)');
    lines(ctx, cross, 'rgba(50,92,42,0.22)', 0.4, true);
    const dark = 'rgba(50,92,42,0.42)';
    curves(ctx, main, dark, 1); curves(ctx, fork, dark, 0.75); lines(ctx, twig, dark, 0.45, true);
    const lite = 'rgba(206,232,150,0.62)';
    const up = (l) => l.map((c) => c.map(([u, v]) => [u - 0.2, v - 0.42]));
    curves(ctx, up(main), lite, 0.6); curves(ctx, up(fork), lite, 0.45); lines(ctx, up(twig), lite, 0.3, true);
    glow(ctx, x, y, R * 0.12, R * 0.12 * PAD_TILT, '196,190,110', 0.7);
  }
  within(ctx, face, () => {
    // むこうの かべの ねもとの かげと、手前の かべの うらの くらがり
    for (const w of R > 40 ? [5, 3.2, 1.6] : [4]) lines(ctx, [arc((a) => base(a, 0.995), PI * 0.98, PI * 2.02, 40)], 'rgba(40,74,30,0.13)', w * (R / 60), true);
    for (const w of R > 40 ? [7, 4.4, 2.2] : [5]) lines(ctx, [arc((a) => base(a, 0.99), 0, PI, 40)], 'rgba(36,70,30,0.15)', w * (R / 60), true);
    glow(ctx, x - R * 0.3, y - R * 0.1, R * 0.46, R * 0.2, '240,250,200', 0.26);
  });
  // 手前の ふちの そとがわ（あかむらさき。下ほど こく、上の へりは みどり）。左右の はしで むこうの かべと つながる
  const [a0, a1] = [-0.03, PI + 0.03];
  const wall = [...arc((a) => top(a), a0, a1), ...arc((a) => base(a), a1, a0)];
  shape(ctx, wall, lgrad(ctx, x - R, y, x + R, y, ['#a8505c', '#c46a6c', '#b85a62', '#98434f', '#74303e']), '#5a2430', 0.45);
  within(ctx, wall, () => {
    // 上の へりの みどりの おび → 赤むらさきへ
    const band = (k0, k1, c) => shape(ctx, [...arc((a) => { const [u, v] = base(a); const [s, t] = top(a); return [u + (s - u) * k0, v + (t - v) * k0]; }, a0, a1, 48), ...arc((a) => { const [u, v] = base(a); const [s, t] = top(a); return [u + (s - u) * k1, v + (t - v) * k1]; }, a1, a0, 48)], c);
    band(0.66, 1.1, 'rgba(150,180,92,0.4)'); band(0.8, 1.1, 'rgba(150,184,92,0.6)');
    band(-0.1, 0.3, 'rgba(70,20,40,0.24)'); band(-0.1, 0.16, 'rgba(70,20,40,0.24)');
    // たての すじと 小さな とげ
    const nOut = Math.round(R * 1.1);
    const rib = Array.from({ length: nOut }, (_, i) => { const a = a0 + ((i + 0.5 + (q() - 0.5) * 0.7) / nOut) * (a1 - a0); return [base(a), top(a, 0.62 + q() * 0.3)]; });
    lines(ctx, rib, 'rgba(240,186,170,0.42)', 0.42, true);
    lines(ctx, rib.map((l) => l.map(([u, v]) => [u + 0.45, v])), 'rgba(80,24,40,0.3)', 0.42, true);
  });
  // へりの あつみ: うすい みどりの ほそい 線を ひとまわり
  const lip = [...arc((a) => top(a), 0, TAU)].slice(0, -1);
  shape(ctx, lip, null, '#3f5e2c', 0.95);
  shape(ctx, lip, null, '#c4dc8c', 0.5);
}
// 花: 白い 花びらが なん重にも。横の 少し 上から 見る。そとの 花びらは 水の ほうへ ひらき、うちがわは 立つ
function lilyBloom(ctx, x, y, r, seed) {
  const q = seeded(seed * 61 + 11);
  // (phi = まわり、el = 立ちぐあい 0 = 水平、len) → 画面。点は 花びらの 中の (t, v)
  const pet = (phi, el, len, w, curl, tone, base = 0.12, line = '#98a285') => {
    const f = (t, v) => {
      const e = el + curl * t * t; // 先が うちへ まるまる
      const d = base + len * t * Math.cos(e * 0.6 + el * 0.4), z = len * t * Math.sin(e * 0.6 + el * 0.4);
      const wd = w * v * Math.sin(PI * Math.min(1, 0.16 + t * 0.86)) ** 0.8 * (t > 0.96 ? 0.3 : 1);
      const px = Math.cos(phi) * d - Math.sin(phi) * wd, pz = Math.sin(phi) * d + Math.cos(phi) * wd;
      return [x + px * r, y + pz * r * 0.42 - z * r * 0.92 + Math.abs(v) * -0.02 * r];
    };
    const ts = [0, 0.18, 0.4, 0.62, 0.82, 0.94];
    const out = [...ts.map((t) => f(t, -1)), [...f(1.02, 0), 1], ...ts.slice().reverse().map((t) => f(t, 1))];
    const [bx, by] = f(0, 0), [tx, ty] = f(1, 0);
    shape(ctx, out, lgrad(ctx, bx, by, tx, ty, tone), line, 0.32);
    lines(ctx, [-0.4, 0.4].map((v) => [f(0.12, v), f(0.45, v), f(0.8, v * 0.8)]), 'rgba(140,150,116,0.34)', 0.3, true);
  };
  const white = [['#b9c199', '#eceed8', '#fdfdf6', '#ffffff'], ['#a9b38c', '#dfe3c8', '#f6f7ea', '#fdfdf8'], ['#c6c59c', '#efeeda', '#fdfdf6', '#ffffff']];
  // がく: とげの ある 赤むらさき（下に ちらりと）
  for (const a of [0.5, PI - 0.45, PI + 0.5, -0.5]) pet(a, 0.02, 0.98, 0.26, 0.05, ['#8a5a50', '#7e4a4c', '#8c6a58']);
  const rings = [[11, 0.24, 1.0, 0.225, 0.1], [11, 0.54, 0.98, 0.22, 0.12], [9, 0.84, 0.92, 0.21, 0.18], [7, 1.12, 0.82, 0.18, 0.26]];
  const all = [];
  rings.forEach(([n, el, len, w, curl], k) => { const s = q() * 2; for (let i = 0; i < n; i++) { const phi = s + ((i + (q() - 0.5) * 0.4) / n) * TAU; all.push([phi, el + (q() - 0.5) * 0.14, len * (0.92 + q() * 0.14), w * (0.9 + q() * 0.2), curl, white[(i + k) % 3], 0.12, k < 2 ? '#7f8b6c' : '#98a285', k]); } });
  // むこうがわは そと → うち、手前は うち → そと の じゅんに かさねる
  const key = (p) => (Math.sin(p[0]) < 0 ? p[8] - 10 : 10 - p[8]) + Math.sin(p[0]) * 0.4;
  const back = all.filter((p) => Math.sin(p[0]) < 0).sort((a, b) => key(a) - key(b));
  const front = all.filter((p) => Math.sin(p[0]) >= 0).sort((a, b) => key(a) - key(b));
  back.forEach((p) => pet(...p.slice(0, 8)));
  // しん: うすい きいろの おしべ（うちがわは うすい もも色）。小さく、花びらの あいだから 見えるだけ
  glow(ctx, x, y - r * 0.42, r * 0.3, r * 0.22, '232,190,130', 0.85);
  for (let i = 0; i < 9; i++) pet((i / 9) * TAU, 1.2, 0.56, 0.06, 0.4, ['#e8c890', '#f4dfae', '#e6b8a6']);
  front.forEach((p) => pet(...p.slice(0, 8)));
}
// つぼみ: とげだらけの がくに つつまれ、さきから 白い 花びらが のぞく。水から すこし 出る（はだけだと おぼんや なべに 見えるので、花の さく 草だと わかる しるし）
function lilyBud(ctx, x, y, h, seed) {
  const q = seeded(seed * 37 + 5);
  const P = (p) => place(p, x, y, 0.16, h);
  shape(ctx, ell(x + 1, y + 0.4, h * 0.62, h * 0.13, 20), 'rgba(60,96,96,0.26)');
  const tip = P([[-0.2, -0.86], [-0.12, -1.16], [0, -1.34, 1], [0.12, -1.16], [0.2, -0.86], [0, -0.7]]);
  shape(ctx, tip, lgrad(ctx, x - h * 0.2, 0, x + h * 0.3, 0, ['#ffffff', '#f1f2e2', '#d3d8ba']), '#8a9474', 0.35);
  curves(ctx, [P([[0.02, -1.26], [0.05, -1.05], [0.04, -0.85]])], '#a3ab8c', 0.3);
  const side = P([[0.04, 0.02], [0.32, -0.12], [0.4, -0.44], [0.3, -0.8], [0.1, -1.1, 1], [0.0, -0.6]]);
  shape(ctx, side, lgrad(ctx, x, 0, x + h * 0.42, 0, ['#93505a', '#6a2e3e']), '#4a1c28', 0.4);
  const front = P([[0.12, 0.05], [-0.26, 0], [-0.42, -0.28], [-0.36, -0.64], [-0.14, -1.06, 1], [0.12, -0.74], [0.22, -0.34]]);
  shape(ctx, front, lgrad(ctx, x - h * 0.4, 0, x + h * 0.24, 0, ['#c98a78', '#a9585e', '#86404c']), '#4a1c28', 0.45);
  curves(ctx, [P([[-0.02, 0], [-0.1, -0.5], [-0.14, -0.94]]), P([[-0.22, -0.04], [-0.3, -0.44], [-0.2, -0.84]])], 'rgba(244,206,180,0.4)', 0.4);
  const thorn = [];
  const spike = (u, v, a, l) => { const [[bx, by]] = P([[u, v]]); thorn.push([[bx - Math.sin(a) * 0.36, by + Math.cos(a) * 0.36], [bx + Math.cos(a) * l, by + Math.sin(a) * l], [bx + Math.sin(a) * 0.36, by - Math.cos(a) * 0.36]]); };
  for (const [u, v, a] of [[-0.4, -0.2, PI], [-0.42, -0.42, PI + 0.2], [-0.35, -0.66, PI + 0.5], [0.38, -0.22, 0], [0.4, -0.5, -0.2], [0.32, -0.76, -0.5]]) spike(u, v, a + (q() - 0.5) * 0.3, 1.5 + q() * 0.8);
  for (let i = 0; i < 9; i++) spike(-0.28 + q() * 0.42, -0.1 - q() * 0.6, PI + 0.4 + q() * 1.8, 0.9 + q() * 0.6);
  polys(ctx, thorn, '#f0d9ae', '#6a3a30', 0.22);
}
const giantWaterLily = {
  group: 'wonderWaterLily', level: 2, similar: ['lotus', 'waterHyacinth'],
  box: [-88, -48, 88, 52],
  draw(ctx) {
    const W = (a, b, y, h, al, s) => waterLine(ctx, a, b, y, h, `rgba(112,178,214,${al})`, s);
    // 小さい はを うしろの 左右に 1まいずつ おくと、かげが ネズミの 耳の ように 見えた → 手前の 右と 左に、大きさを かえて 置く。
    // 花は 大きい はの 横で まわりを 白く あけ、かげでも とがった 花びらが 見える ように する
    W(-86, -58, -40, 0.6, 0.5, 1); W(40, 72, -39, 0.6, 0.45, 2); W(42, 89, 0.4, 0.8, 0.75, 6);
    lilyPad(ctx, -21, -9, 60, 8.4, 1.05, 1);
    W(-88, -66, 19, 0.7, 0.6, 3); W(-38, -22, 33, 0.6, 0.5, 4); W(-30, 8, 42.4, 0.8, 0.6, 5);
    lilyPad(ctx, 51, 32, 27, 4.4, 2.5, 2);
    lilyPad(ctx, -60, 38, 18, 3.2, 0.6, 3);
    // 花の 下の 水の かげ（はと 同じ 色。ないと 花が 宙に うく）
    shape(ctx, ell(67, 0.8, 18.6, 3.4, 24), 'rgba(60,96,96,0.2)');
    shape(ctx, ell(66.6, 0.2, 14.6, 2.5, 20), 'rgba(60,96,96,0.26)');
    lilyBloom(ctx, 66.4, -3, 19.6, 1);
    lilyBud(ctx, -12, 41, 13, 1);
  },
};

// ---------- マリモ ----------
// かげは ただの まるに なるので、大きさの ちがう 5つの あつまり（1 : 0.65 : 0.4 : 0.3 : 0.2 くらい）と、ぐるりの けば立ちで 見分ける。
// 1つだけ・まんまる・なめらかだと テニスボールや マメに 見える。すこし つぶれた ふぞろいの たまに し、
// みじかい 糸を ひょうめんの まるみに そって 外むきに 立てる（まんなかは こちらを むくので 点に、ふちほど 長く 見える）。
const MOSS = [[29, 64, 35], [42, 84, 40], [60, 108, 48], [84, 134, 58], [116, 162, 74], [152, 190, 98]];
function marimoBall(ctx, x, y, rx, ry, seed, hidden = null) { // hidden = 切り口の 下に かくれる ところ（描く 糸を へらす）
  const q = seeded(seed * 173 + 29);
  const [f1, f2, f3] = [q() * 6, q() * 6, q() * 6];
  const wob = (a) => 1 + 0.018 * Math.sin(a * 2 + f1) + 0.014 * Math.sin(a * 3 + f2) + 0.007 * Math.sin(a * 7 + f3);
  const cols = steps(MOSS, 6);
  // ふちの けば: 2〜3本ずつ よりそう みじかい 糸
  const per = PI * (rx + ry);
  const fuzz = [[], [], []];
  const nf = Math.round(per * 1.9);
  for (let i = 0; i < nf; i++) {
    const a = (i / nf) * TAU + q() * 0.02;
    const k = wob(a), c = Math.cos(a), s = Math.sin(a);
    const l = (0.8 + 0.0125 * (rx + ry)) * (0.4 + q() * 0.85) * (0.84 + 0.2 * Math.sin(a * 13 + f2) + 0.12 * Math.sin(a * 31 + f1));
    const lean = (q() - 0.5) * 1.7;
    const [px, py] = [x + c * rx * k * 0.985, y + s * ry * k * 0.985];
    fuzz[s < -0.2 && c < 0.6 ? 2 : s > 0.35 ? 0 : 1].push([[px, py], [px + (c - s * lean * 0.7) * l, py + (s + c * lean * 0.7) * l]]);
  }
  fuzz.forEach((l, i) => lines(ctx, l, cols[[1, 2, 3][i]], 0.32, true));
  const out = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * TAU, k = wob(a); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });
  shape(ctx, out, rgrad(ctx, x - rx * 0.36, y - ry * 0.42, rx * 1.55, ['#64903f', '#4d7c38', '#3a6833', '#2b562e', '#1f4526']));
  // ひょうめんの 糸。あかるさ ＝ 面の むき ＋ 糸の たばごとの むら。下の 色と 同じだと 見えず「つるつるの たま」に なるので、
  // 1本ずつ 下より くらい・すこし あかるい・あかるい の 3だんに ふり、かげの がわにも のこす。ふちほど 長く こみ合い、そのまま けばに つづく
  const g = Array.from({ length: 6 }, () => []);
  const n = Math.round(rx * ry * 1.35 + 260);
  for (let i = 0; i < n; i++) {
    const r = ((i + 0.5) / n) ** 0.43, a = i * 2.39996 + q() * 0.5;
    const [u, v] = [Math.cos(a) * r, Math.sin(a) * r];
    if (hidden && hidden(u, v)) continue;
    const z = Math.sqrt(Math.max(0, 1 - r * r));
    const lum = -0.46 * u - 0.62 * v + 0.636 * z;
    const tuft = 0.5 * Math.sin(u * 9 + f1 + 2 * Math.sin(v * 5 + f2)) * Math.sin(v * 10 + f3 + u * 3);
    const k = clamp(0.25 + 0.36 * lum + 0.1 * tuft + [-0.2, 0.04, 0.24][i % 3] + (q() - 0.5) * 0.12);
    const l = (1.1 + rx * 0.026) * (0.65 + q() * 0.7) * (0.4 + 0.6 * r);
    const d = a + (q() - 0.5) * (0.9 + 1.9 * z);
    const [px, py] = [x + u * rx * wob(a % TAU) * 0.985, y + v * ry * wob(a % TAU) * 0.985];
    g[Math.min(5, Math.floor(k * 6))].push([[px, py], [px + Math.cos(d) * l, py + Math.sin(d) * l]]);
  }
  g.forEach((l, i) => lines(ctx, l, cols[i], 0.38, true));
  within(ctx, out, () => {
    // 右下の かげと、うすい てりかえし。ところどころの くぼみ
    edgeShade(ctx, x - rx * 0.14, y - ry * 0.18, rx, ry, '16,46,26', 0.4, 0.62, 1.2);
    glow(ctx, x - rx * 0.34, y - ry * 0.42, rx * 0.56, ry * 0.46, '186,212,116', 0.13);
    for (let i = 0; i < 4; i++) { const a = q() * TAU, r = 0.25 + q() * 0.5; glow(ctx, x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r, rx * (0.24 + q() * 0.14), ry * (0.16 + q() * 0.12), '20,50,26', 0.16); }
  });
  return out;
}
// 水の そこの 小石（大きさ・色・かたむきを かえて、すきまを あけて おく）
// balls = 上に のる たま [x, 下の はし y, はば]: 石の 上にだけ せっした かげを おとす（白い 紙には かげを つけない）
function pebbles(ctx, list, seed, balls = []) {
  const q = seeded(seed);
  for (const [x, y, r] of list) {
    const c = [['#d9d2c4', '#aea594', '#7f7768'], ['#c9cccb', '#9aa09f', '#6c7271'], ['#dccdb4', '#b39f82', '#83705a']][Math.floor(q() * 3)];
    const k = 0.5 + q() * 0.14, t = (q() - 0.5) * 0.3;
    const pts = ell(0, 0, r, r * k, 10).map(([a, b]) => [a * (0.94 + q() * 0.12), b * (0.92 + q() * 0.16)]);
    const stone = place(pts, x, y, t);
    shape(ctx, stone, rgrad(ctx, x - r * 0.3, y - r * 0.3, r * 1.5, c), '#6a6358', 0.35);
    for (const [bx, by, bw] of balls) if (Math.abs(bx - x) < bw + r) within(ctx, stone, () => { for (const k of [1, 0.7]) shape(ctx, ell(bx, by, bw * k, 3.4 * k, 20), 'rgba(24,34,26,0.34)'); });
  }
}
// うすい 波の 線（水の 中だと わかる しるし。上に はなして おく）
const lakeWater = (ctx, list) => list.forEach(([a, b, y, h, al], i) => waterLine(ctx, a, b, y, h, `rgba(112,178,214,${al})`, i + 1));
// 糸に ついて いた 小さな あわ（みどりの うえきや ポンポンで なく、水の 中だと わかる しるし）
function airBubbles(ctx, list) {
  for (const [x, y, r] of list) {
    shape(ctx, ell(x, y, r, r, 12), 'rgba(200,226,240,0.5)', '#8fb4c8', 0.35);
    shape(ctx, ell(x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.24, 8), '#ffffff');
  }
}
const marimo = {
  group: 'greenAlga', level: 2, similar: ['barrelCactus', 'cabbage'],
  box: [-88, -56, 88, 58],
  draw(ctx) {
    lakeWater(ctx, [[-64, 20, -51, 0.8, 0.7], [34, 80, -46, 0.7, 0.55], [44, 70, -39.6, 0.5, 0.4]]);
    // たまは みんな 石に のせる（下の はしが 石の 上の はしより 下。すきまが あくと 宙に うく）
    const balls = [[-27, 48.6, 20], [18, 49.6, 14], [66, 49.4, 10], [-73, 49.6, 7], [42.6, 50, 5]];
    pebbles(ctx, [[-84, 48.4, 3.6], [-66, 48.6, 5], [-52, 47, 5.2], [-38, 48, 5], [-25, 48.4, 5.6], [-10, 47, 5], [5, 48, 5.6], [20, 48.6, 5], [33, 47.6, 4.6], [50, 48.4, 5], [63, 48.6, 5.2], [76, 48.4, 5], [84, 48.6, 3.2]], 12, balls);
    const big = marimoBall(ctx, -27, 8.4, 40.6, 39.8, 1);
    within(ctx, big, () => { glow(ctx, 18, 26, 27 * 1.5, 24.6 * 1.5, '10,34,18', 0.9); glow(ctx, 18, 26, 27 * 1.3, 24.6 * 1.3, '10,34,18', 0.6); }); // となりの たまの かげ
    marimoBall(ctx, 18, 24.6, 27, 24.6, 2);
    marimoBall(ctx, 66, 32.6, 17.6, 16.4, 3);
    marimoBall(ctx, -73, 38.4, 11.6, 10.6, 4);
    marimoBall(ctx, 42.6, 42.6, 7.6, 7, 5);
    // 水の 上へ のぼる あわと、けばに くっついた 銀色の つぶ（うえきの かりこみに ない しるし）
    airBubbles(ctx, [[27, -14, 1.5], [31, -22, 1.1], [28.6, -30, 1.7], [66, -4, 1.2], [68.6, -13, 1.6]]);
    airBubbles(ctx, [[-52, -12, 0.9], [-40, -20, 1.1], [-26, -8, 0.8], [-55, 6, 0.8], [-34, 6, 1], [-10, -16, 0.8], [6, 12, 0.9], [16, 8, 0.7], [24, 20, 0.8], [60, 24, 0.8], [68, 30, 0.7]]);
    // 手前の 小石で たまの 下を すこし かくす（水の そこに のって いる）
    pebbles(ctx, [[-76, 52, 4.2], [-57, 53, 3.2], [-41, 51.4, 4.8], [-29, 53.4, 3.4], [-16, 51.6, 4.2], [-2, 53.2, 3], [10, 52, 4.4], [25, 52.4, 3.8], [36, 53.6, 2.8], [47, 52.6, 3.4], [61, 52.2, 4.2], [73, 53, 3]], 5, balls);
  },
};

export const SPECIES = { coffeeTree, weepingWillow, mangrove, giantWaterLily, marimo };

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。null = 2まいめの 絵だけで 見える しるし）。
// よこから 引く 線が ほかの ところを かくさない ように、それぞれの 外がわの はしに 置く
export const MARK_POINTS = {
  coffeeTree: [[-78, -19], [86, -22.4], [83, 49]],
  weepingWillow: [[-64, 30], [11, -66], [81, 30]],
  mangrove: [[-73, 38], [78, -37], [50.4, -5]],
  giantWaterLily: [[-80, 0], [-76, 37.5], [86.6, -10.4], null],
  marimo: [[-69, 4], [84, 34], [33.6, 4.6], null],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ） ----------
// マングローブの めを 近くで 見た ところ: 木 ぜんたいの 絵では、はと めが 小さな 点に なる ため。
// 左 ＝ えだ先の はと、さがる め。まんなか ＝ おくに 立つ 木（1まいめと 同じ 絵を 小さく。ないと さがった 野菜 ── インゲンや オクラに 見えた）。右 ＝ おちて どろに たち、はじめの はを ひらいた め（同じ 形の ぼう だと わかる ように 太さと 色を そろえる）。
const MANG_BIG = { pos: 0.52, fat: 0.7, slim: 0.86, veins: 9, wave: 0.02, edge: '#1c4226', vein: 'rgba(214,230,160,0.27)', veinW: 0.3, midW: 0.95, rib: '#b9d47c', dark: '12,38,20', puff: 'rgba(226,246,206,0.07)' };
const MANG_BIG_TONE = [['#5f9c4a', '#327038', '#1d4f2b'], ['#82b657', '#478a42', '#2b6535'], ['#47813f', '#265d31', '#174226']];
function mangBigLeaf(ctx, spine, w, tone, seed, o = {}) {
  // え: はより 先に 描き、先を ほそくして はの つけねの 中で おわらせる（上に のせると、はに 棒を はった ように 見える）
  if (o.from) {
    const [[ax, ay], [cx, cy]] = spine;
    stalk(ctx, [o.from, [(o.from[0] + ax) / 2, (o.from[1] + ay) / 2 + 0.4], [ax, ay], [ax + (cx - ax) * 0.28, ay + (cy - ay) * 0.28]], [2.3, 2, 1.7, 0.9], ['#b4c86c', '#7c9646'], '#46602c', 0.4, 14);
  }
  const [a, b] = [spine[spine.length - 2], spine[spine.length - 1]];
  const f = Math.atan2(b[1] - a[1], b[0] - a[0]);
  // 先の かたい とげ（はより 先に 描いて つけねを かくす）
  shape(ctx, place([[-2, -0.7], [1.9, 0, 1], [-2, 0.7]], b[0], b[1], f), '#7c7a3a', '#3c4a22', 0.25);
  const { at } = blade(ctx, spine, w, { ...MANG_BIG, tone: MANG_BIG_TONE[tone], seed, ...o });
  // つや: あつい かわの ような は。光の がわに ひろく 1つ、ふちを ぼかして
  const sg = o.sheen ?? -1;
  for (const [k0, k1, t0, t1, al] of [[0.2, 0.8, 0.16, 0.74, 0.1], [0.28, 0.72, 0.2, 0.66, 0.12], [0.36, 0.62, 0.26, 0.56, 0.16]]) {
    const u = [], v = [];
    for (let i = 0; i <= 8; i++) { const t = t0 + ((t1 - t0) * i) / 8, m = (k0 + k1) / 2, h = ((k1 - k0) / 2) * Math.sin((PI * (i + 0.3)) / 8.6); u.push(at(t, sg * (m - h))); v.push(at(t, sg * (m + h))); }
    shape(ctx, [...u, ...v.reverse()], `rgba(240,252,232,${al})`);
  }
}
// ぼうの ような め。(x, y) = 上の はし（みに つく ところ）、L = 長さ、w = 太さ、bow = まがり、end = 先を かくす（どろの 中）
function mangRod(ctx, x, y, L, w, lean, bow, seed) {
  const q = seeded(seed * 41 + 3);
  const at = (t, v) => { const h = (w / 2) * (t < 0.7 ? 0.62 + 0.38 * Math.sin((t / 0.7) * (PI / 2)) ** 1.5 : Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2.4)); return [bow * Math.sin(PI * t) + v * h, L * t]; };
  const side = (v, n = 18) => Array.from({ length: n + 1 }, (_, i) => at(i / n, v));
  const P = (p) => place(p, x, y, lean);
  const out = P([...side(-1).slice(0, -1), [...at(1, 0), 1], ...side(1).reverse().slice(1)]);
  shape(ctx, out, '#8fbb50', '#35562a', 0.5);
  within(ctx, out, () => {
    // つつの まるみ: 左の あかるい すじと 右の かげ、右の ふちの てりかえし
    const strip = (a, b, c) => shape(ctx, P([...side(a), ...side(b).reverse()]), c);
    for (const [a, b, al] of [[0.05, 1.2, 0.2], [0.28, 1.2, 0.2], [0.5, 1.2, 0.22]]) strip(a, b, `rgba(48,86,34,${al})`);
    strip(0.86, 1.2, 'rgba(190,220,130,0.3)');
    for (const [a, b, al] of [[-0.9, 0.0, 0.2], [-0.76, -0.16, 0.24], [-0.64, -0.34, 0.34]]) strip(a, b, `rgba(232,246,180,${al})`);
    // つけねと 先は すこし ちゃいろ・こい みどり
    const [[gx, gy], [tx, ty]] = P([at(0.02, 0), at(0.98, 0)]);
    glow(ctx, gx, gy, w * 0.9, w * 1.1, '120,84,44', 0.5);
    glow(ctx, tx, ty, w, w * 1.6, '84,78,34', 0.5);
  });
  // いぼ（皮目）: たてに ながい 小さな 点を まばらに
  const warts = Array.from({ length: Math.round(L * 0.75) }, () => ell(...P([at(0.05 + q() * 0.86, (q() - 0.5) * 1.7)])[0], 0.2 + q() * 0.16, 0.3 + q() * 0.4, 6, lean));
  polys(ctx, warts, 'rgba(116,96,44,0.62)');
}
// みの へや: さかさの 洋なしの 形。上に かたい がくが 4つ そりかえる
function mangFruit(ctx, x, y, h, lean) {
  const P = (p) => place(p, x, y, lean, h);
  for (const [a, l] of [[-0.5, 0.62], [PI + 0.5, 0.62]]) shape(ctx, P(place([[0, -0.13], [l * 0.5, -0.12], [l, 0, 1], [l * 0.5, 0.12], [0, 0.13]], 0, 0.05, a)), '#a8975a', '#5a4a26', 0.4);
  const body = P([[-0.14, 0], [-0.36, 0.2], [-0.42, 0.42], [-0.33, 0.72], [-0.24, 0.96], [0, 1.02], [0.24, 0.96], [0.33, 0.72], [0.42, 0.42], [0.36, 0.2], [0.14, 0]]);
  shape(ctx, body, rgrad(ctx, x - h * 0.16, y + h * 0.3, h * 0.95, ['#c09a62', '#94683a', '#6a4424', '#472b16']), '#3a2412', 0.5);
  const q = seeded(Math.round(x * 3 + 500));
  polys(ctx, Array.from({ length: 16 }, () => ell(...P([[(q() - 0.5) * 0.56, 0.16 + q() * 0.7]])[0], 0.2 + q() * 0.2, 0.2, 6)), 'rgba(226,196,146,0.55)');
  for (const [a, l] of [[0.42, 0.5], [PI - 0.42, 0.5]]) shape(ctx, P(place([[0, -0.15], [l * 0.5, -0.15], [l, 0, 1], [l * 0.5, 0.13], [0, 0.15]], 0, 0.04, a)), lgrad(ctx, x - h * 0.4, y, x + h * 0.4, y + h * 0.2, ['#cfc07c', '#9c8a4e']), '#5a4a26', 0.4);
}
mangrove.alt = {
  box: [-86, -66, 86, 62],
  draw(ctx) {
    // おくの 木（どろの 線も いっしょに）
    ctx.save();
    ctx.translate(17, 27);
    ctx.scale(0.4, 0.4);
    mangrove.draw(ctx);
    ctx.restore();
    const wood = [[84, 66, 46], [138, 114, 82], [184, 160, 122]];
    const hang = (nx, ny, x, y, L, lean, bow, seed) => {
      stalk(ctx, [[nx, ny], [(nx + x) / 2 + 1, (ny + y) / 2 - 1], [x, y + 0.8]], [2, 1.7, 2.4], ['#a5b060', '#6c7c3c'], '#46522a', 0.4, 12);
      const [fx, fy] = place([[0, 9]], x, y, lean)[0];
      mangRod(ctx, fx, fy, L, 5, lean, bow, seed);
      mangFruit(ctx, x, y, 11, lean);
    };
    // おくの はと、さがる め 3つ（みは えだの 中から 出る えの 先に）
    mangBigLeaf(ctx, [[-34, -44], [-41, -50], [-51, -57], [-64, -62]], 16, 2, 1, { up: 0.9, from: [-27, -40] });
    mangBigLeaf(ctx, [[-21.6, -44.4], [-17, -51], [-11, -57.6], [2, -64]], 16, 0, 2, { down: 0.9, from: [-26, -40] });
    hang(-68, -41, -76, -29, 64, 0.03, 1.2, 1);
    hang(-46, -39, -52, -26, 76, 0.02, -1.2, 2);
    hang(-29, -38, -29, -25, 66, -0.03, 1.2, 3);
    const S = tube(ctx, [[-85, -44], [-66, -42.6], [-46, -41], [-25, -39]], [5.6, 5, 4.6, 5], wood, { n: 24, edge: '#3e2f20', edgeW: 0.5 });
    cutEnd(ctx, S, ['#e2cda4', '#a88a5c'], '#3e2f20');
    // はの おちた あとの わ（えだ先に つまって ならぶ）
    curves(ctx, [5, 9, 12, 15, 18, 20].map((i) => [S.up[i], [S.c[i][0] + 1.1, S.c[i][1]], S.down[i]]), 'rgba(52,38,24,0.7)', 0.5);
    curves(ctx, [5, 9, 12, 15, 18, 20].map((i) => [S.up[i], [S.c[i][0] + 1.1, S.c[i][1]], S.down[i]].map(([x, y]) => [x + 0.7, y])), 'rgba(224,204,166,0.5)', 0.4);
    // 手前の は: えだ先に むかいあって ひらく
    mangBigLeaf(ctx, [[-20, -37.4], [-8, -40], [6, -42], [21, -38]], 18, 1, 4, { from: [-27, -39.4] });
    mangBigLeaf(ctx, [[-20, -34.6], [-10, -31.4], [2, -25], [11, -14]], 15, 0, 5, { from: [-28, -38.8] });
    shape(ctx, place([[-0.6, 0], [0.4, -2], [5, -2.3], [10, -1.2], [15, 0, 1], [10, 1.2], [5, 2.3], [0.4, 2]], -29.4, -39.4, -0.42), lgrad(ctx, -24, -44, -18, -40, ['#cfe08a', '#8aae50']), '#4a6a2e', 0.4); // 先の とがった め。はの えの つけねを ぜんぶ かくす
    // 右: どろに たった め。先は どろの 中、上から はじめの はが 2まい
    const X = 63;
    waterLine(ctx, X - 36, X + 22, 57.6, 0.8, 'rgba(112,178,214,0.6)', 2);
    mangRod(ctx, X, -12, 67, 5.2, 0.03, -1.2, 7);
    shape(ctx, [[X - 26, 53.4], [X - 16, 51.6], [X - 7, 49.6], [X - 1, 48.8], [X + 6, 50], [X + 13, 51.4], [X + 21, 53.2], [X + 11, 55.6], [X - 2, 56.2], [X - 14, 55.4]], lgrad(ctx, X, 48, X, 57, ['#b9a285', '#8f7759']), '#6a543c', 0.4);
    polys(ctx, [[-14, 53.4], [-8, 52], [10, 53.6], [4, 54.4], [17, 53]].map(([a, b]) => ell(X + a, b, 1.6, 0.5, 8)), 'rgba(94,74,52,0.5)');
    stalk(ctx, [[X, -9], [X + 0.6, -18], [X + 0.4, -29]], [3.4, 2.6, 2.4], ['#a9c465', '#6f8f3e'], '#46602c', 0.45, 14);
    shape(ctx, [[X - 2.6, -11.4], [X - 2.4, -13.6], [X, -14.4], [X + 2.4, -13.4], [X + 2.8, -11.2], [X, -10]], lgrad(ctx, X - 3, 0, X + 3, 0, ['#b48a54', '#7a5430']), '#46301c', 0.4); // みから ぬけた あとの わ
    mangBigLeaf(ctx, [[X - 0.4, -28], [X - 7, -33], [X - 15, -36], [X - 25, -33]], 12.4, 1, 8, { sheen: 1 });
    mangBigLeaf(ctx, [[X + 1, -28], [X + 7, -35], [X + 14, -40], [X + 22, -43]], 12.6, 0, 9);
    shape(ctx, place([[0, -1.1], [6, -1.3], [12, 0, 1], [6, 1.3], [0, 1.1]], X + 0.4, -28, -1.5), lgrad(ctx, X - 1.4, 0, X + 1.6, 0, ['#d4e492', '#8fb356']), '#4a6a2e', 0.4);
  },
  marks: [[1, 84.6, -42.8], [2, -77.4, 14]],
};

// オオオニバスの はの うらがわ: 赤い うらを こちらへ 立てて 大きく 描くと、すじが かさの ほねに 見えて「ひらいた かさ」に 見えた（クモの す・車りんにも）。
// → 1まいめと 同じ みどりの はと 白い 花を 上に 大きく 置き、その 手前に、ひっくりかえって 水に ねて いる はを 同じ ななめ上から 描く。
// 同じ かたち・同じ 赤い かべ・同じ みどりの へりが 2つ ならぶので、「あの はの うら」だと ひと目で わかる。
// すじは つけねほど 高く 立った かべ（本物も 板の ように 立つ）。えは やわらかく ながいので、まっすぐ 立てず（なべの ふたの つまみに 見える）、ねかせて 水の 中へ 入れる
const UNDER_TILT = 0.47;
function lilyUnder(ctx, X, Y, R, h, seed) {
  const q = seeded(seed);
  const wob = (a) => 1 + 0.008 * Math.sin(a * 3 + 1) + 0.006 * Math.sin(a * 7 + 2);
  const P = (a, r, z = 0) => [X + Math.cos(a) * R * r * wob(a), Y + Math.sin(a) * R * r * wob(a) * UNDER_TILT - z];
  const arc = (f, a0, a1, n = 60) => Array.from({ length: n + 1 }, (_, i) => f(a0 + ((a1 - a0) * i) / n));
  const foot = (a) => { const [u, v] = P(a, 1.035); return [u, v + h * (1 + 0.05 * Math.sin(a * 13) + 0.05 * Math.sin(a * 29 + 1))]; };
  // 水の かげ・手前の ふち（ふせた おぼんの かべ。下の へりが みどり）
  shape(ctx, [...arc((a) => foot(a), -0.05, PI + 0.05), ...arc((a) => { const [u, v] = foot(a); return [u + 1, v + 2.4 * Math.max(0, Math.sin(a))]; }, PI + 0.05, -0.05)], 'rgba(60,96,96,0.34)');
  const A0 = -0.12, A1 = PI + 0.12;
  const wall = [...arc((a) => P(a, 0.98), A0, A1), ...arc(foot, A1, A0)];
  shape(ctx, wall, lgrad(ctx, X - R, 0, X + R, 0, ['#a8505c', '#c8706f', '#b85a62', '#98434f', '#74303e']), '#5a2430', 0.45);
  within(ctx, wall, () => {
    const rib = Array.from({ length: 96 }, (_, i) => { const a = A0 + ((i + 0.5 + (q() - 0.5) * 0.7) / 96) * (A1 - A0); return [P(a, 1), foot(a)]; });
    lines(ctx, rib.map((l) => l.map(([u, v]) => [u + 0.5, v])), 'rgba(80,24,40,0.3)', 0.5, true);
    lines(ctx, rib, 'rgba(244,196,178,0.5)', 0.45, true);
  });
  lines(ctx, [arc(foot, A0, A1)], '#3f5e2c', 1.7);
  lines(ctx, [arc(foot, A0, A1)], '#a3c76a', 1.1);
  const face = arc((a) => P(a, 1), 0, TAU, 80).slice(0, -1);
  shape(ctx, face, rgrad(ctx, X - R * 0.3, Y - R * 0.2, R * 1.4, ['#b04c64', '#983c56', '#7c2c4a', '#5c1e3a']), '#4a1a2a', 0.5);

  // すじの 道: まんなかから 出て 2回ずつ 分かれる
  const n0 = 13, da = TAU / n0;
  const ribs = [[], [], []];
  const spokes = []; // よこの すじを わたす ための むきの 表
  for (let i = 0; i < n0; i++) {
    const a = 0.12 + (i + (q() - 0.5) * 0.34) * da, f = 0.34 + q() * 0.1;
    ribs[0].push([[a, 0.02], [a + 0.01, f * 0.5], [a, f]]);
    for (const s of [-1, 1]) {
      const b = a + s * da * (0.23 + q() * 0.05), g = 0.62 + q() * 0.09;
      ribs[1].push([[a, f], [a + s * da * 0.15, f + (g - f) * 0.5], [b, g]]);
      for (const m of [-1, 1]) ribs[2].push([[b, g], [b + m * da * 0.08, g + (0.99 - g) * 0.45], [b + m * da * (0.115 + q() * 0.02), 0.995]]);
      spokes.push({ a, b, f, g, s });
    }
  }
  const angles = (r) => { const o = []; for (const k of spokes) { if (r < k.f) { if (k.s < 0) o.push(k.a); } else if (r < k.g) o.push(k.a + (k.b - k.a) * ((r - k.f) / (k.g - k.f)) ** 0.8); else for (const m of [-1, 1]) o.push(k.b + m * da * 0.118 * ((r - k.g) / (0.99 - k.g)) ** 0.8); } return o.sort((x, y) => x - y); };
  const high = (r) => 0.7 + 3.1 * (1 - r) ** 1.1; // すじの 高さ: つけねほど 高い
  const nets = [], cells = [];
  for (const r of [0.14, 0.24, 0.35, 0.46, 0.56, 0.66, 0.75, 0.83, 0.91]) {
    const A = angles(r);
    A.forEach((a, i) => {
      const b = i + 1 < A.length ? A[i + 1] : A[0] + TAU;
      if (b - a < 0.05 || q() < 0.07) return;
      const [r0, r1] = [r + (q() - 0.5) * 0.05, r + (q() - 0.5) * 0.05];
      nets.push([[a, r0], [(a + b) / 2, (r0 + r1) / 2 - 0.012], [b, r1]]);
      const m = (t, k) => P(a + (b - a) * t, r0 + (r1 - r0) * t + k);
      if (q() < 0.55) cells.push([m(0.16, 0.025), m(0.5, 0.017), m(0.84, 0.025), m(0.8, 0.066), m(0.5, 0.074), m(0.2, 0.066)]);
    });
  }
  const at = (l, k) => l.map(([a, r]) => P(a, r, high(r) * k));
  { // はの 中に おさまるので、切りぬかずに 描く（はやい）
    polys(ctx, cells, 'rgba(226,132,140,0.3)');
    // 小さな すじも ひくい かべ: ねもとの かげ → 上の へり（かさねる かずを へらす。はやい）
    lines(ctx, nets.map((l) => at(l, 0).map(([x, y]) => [x + 0.2, y + 0.2])), '#6a2742', 1.3, true);
    lines(ctx, nets.map((l) => at(l, 0.34)), '#d29c8a', 0.72, true);
    // 太い すじの おとす かげ
    [2, 1, 0].forEach((i) => curves(ctx, ribs[i].map((l) => at(i === 2 ? [l[0], l[1], [l[2][0], 0.96]] : l, 0).map(([x, y]) => [x + 1.5 - i * 0.4, y + 1.1 - i * 0.25])), 'rgba(44,8,28,0.36)', [3.8, 2.6, 1.4][i]));
  }
  const thorn = [];
  const spike = (x, y, a, l, w) => thorn.push([[x - Math.sin(a) * w, y + Math.cos(a) * w], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.sin(a) * w, y - Math.cos(a) * w]]);
  const nSeg = [9, 6, 5];
  const tops = ribs.map((g, i) => { const [w0, w1] = [[3.2, 2.2], [2.3, 1.5], [1.5, 0.8]][i]; return g.map((l) => snake(at(l, 1), [w0, (w0 + w1) / 2, w1], nSeg[i])); });
  // かべの 面: 上の へりを 下へ ずらしながら 重ねる（くらい → 中くらい → 上の へり）。
  // 太さごとに しあげると 分かれ目に 段が ついて 板を ならべた ように 見えるので、面ごとに ぜんぶの すじを まとめて ぬる
  const wallAt = (i, k) => tops[i].map((S) => S.outline.map(([x, y]) => [x, y + high(Math.min(1, Math.hypot(x - X, (y - Y) / UNDER_TILT) / R)) * k]));
  for (const i of [2, 1, 0]) polys(ctx, wallAt(i, 1), '#632838', i < 2 ? '#4e1a2a' : null, 0.5);
  for (const i of [1, 0]) polys(ctx, wallAt(i, 0.5), '#995a55');
  shape(ctx, ell(X, Y - 2.4, 6.6, 3.7, 18), '#cfbd80'); // すじの 集まる もりあがり
  for (const i of [2, 1, 0]) polys(ctx, tops[i].map((S) => S.outline), ['#cfbd80', '#cdb27d', '#cb9b7c'][i]);
  tops.slice(0, 2).forEach((g, i) => curves(ctx, g.map((S) => S.c.map(([x, y]) => [x - 0.16, y - 0.16 * (3 - i)])), 'rgba(252,248,212,0.6)', [0.9, 0.55][i]));
  // とげ: すじの 上に 立つ。はの 外へ すこし ねる。大きさと むきは ばらばら
  tops.forEach((g, i) => g.forEach((S) => { for (let k = 0; k < [2, 1, 1][i] + (q() < [0.6, 0.6, 0][i] ? 1 : 0); k++) { const [x, y] = S.c[Math.min(nSeg[i] - 1, (i ? 1 : 3) + Math.floor(q() * (nSeg[i] - (i ? 1 : 3))))]; spike(x, y, -PI / 2 + ((x - X) / R) * 0.7 + (q() - 0.5) * 1.1, (3.8 - i * 0.5) * (0.7 + q() * 0.6), 0.62 - i * 0.06); } }));
  for (let i = 0; i < 40; i++) { const a = (i + q()) * (TAU / 40), [x, y] = P(a, 0.985, 0.4); spike(x, y, Math.atan2(y - Y - R * 0.5, x - X) + (q() - 0.5) * 0.6, 2 + q() * q() * 3.4, 0.56); }
  thorn.sort((a, b) => a[0][1] - b[0][1]);
  polys(ctx, thorn, '#f3deb4', '#6a3a30', 0.26);

  // え: まんなかから 出て、はの 上に ねて、手前の 右の ふちを こえて 水へ 入る。とげだらけ
  const st = [[X - 0.6, Y - 1], [X + 0.4, Y - 5.4], [X + R * 0.09, Y - 9.4], [X + R * 0.2, Y - 8], [X + R * 0.36, Y + 0.6], [X + R * 0.53, Y + R * 0.24], [X + R * 0.64, Y + R * 0.47], [X + R * 0.69, Y + R * 0.6]];
  const sh = snake(st, [7.6, 6.2, 5.7, 5.5, 5.4, 5.2, 5.1, 5], 30);
  within(ctx, face, () => shape(ctx, sh.outline.map(([x, y]) => [x - 1.6, y + 4.4]), 'rgba(40,6,26,0.36)'));
  const barbs = [];
  const barb = (x, y, a, l, w = 0.62) => barbs.push([[x - Math.sin(a) * w, y + Math.cos(a) * w], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.sin(a) * w, y - Math.cos(a) * w]]);
  for (let i = 0; i < 26; i++) {
    const j = 3 + Math.floor(q() * 24), e = i % 2 ? sh.up[j] : sh.down[j], c = sh.c[j];
    const a = Math.atan2(e[1] - c[1], e[0] - c[0]) + (q() - 0.5) * 0.7;
    barb(e[0] - Math.cos(a), e[1] - Math.sin(a), a, 2.8 + q() * 1.8);
  }
  polys(ctx, barbs, '#f3deb4', '#6a3a30', 0.28);
  tube(ctx, st, [7.6, 6.2, 5.7, 5.5, 5.4, 5.2, 5.1, 5], [[92, 58, 44], [142, 132, 66], [196, 200, 118]], { n: 30, edge: '#4a3020', edgeW: 0.45, foot: true });
  // つけねは すじの 色から えの みどりへ うつる。手前の すじの もりあがりを 上に かさねて、はから はえて いる ように する
  within(ctx, sh.outline, () => { ctx.fillStyle = rgrad(ctx, X, Y, 9, ['rgba(207,189,128,0.95)', 'rgba(207,189,128,0.6)', 'rgba(207,189,128,0)']); ctx.fillRect(X - 9, Y - 9, 18, 18); });
  shape(ctx, [[X - 6, Y - 2], [X - 3.4, Y - 1.9], [X - 0.4, Y - 0.9], [X + 2.8, Y - 1.7], [X + 6, Y - 2], [X + 4.6, Y + 0.6], [X, Y + 1.7], [X - 4.6, Y + 0.6]], '#cfbd80');
  curves(ctx, [[[X - 4.4, Y - 1.8], [X - 0.4, Y - 0.6], [X + 3.6, Y - 1.6]]], 'rgba(96,60,40,0.55)', 0.4);
  barbs.length = 0;
  for (let k = 0; k < 15; k++) { const j = 4 + Math.floor(q() * 22), f = 0.25 + q() * 0.5; barb(sh.up[j][0] + (sh.down[j][0] - sh.up[j][0]) * f, sh.up[j][1] + (sh.down[j][1] - sh.up[j][1]) * f, -PI / 2 + (q() - 0.3) * 1.6, 1.8 + q() * 1.2, 0.5); }
  polys(ctx, barbs, '#f8e8c6', '#6a3a30', 0.26);
}
giantWaterLily.alt = {
  box: [-86, -62, 86, 68],
  draw(ctx) {
    const W = (a, b, y, h, al, s) => waterLine(ctx, a, b, y, h, `rgba(112,178,214,${al})`, s);
    W(-86, -72, -50, 0.6, 0.5, 1); W(26, 50, -52, 0.6, 0.45, 2); W(34, 86, -8.4, 0.8, 0.75, 6);
    lilyPad(ctx, -30, -28, 52, 8, 1.05, 1); // 1まいめと 同じ おもて
    shape(ctx, ell(59, -8, 21, 3.8, 24), 'rgba(60,96,96,0.24)');
    lilyBloom(ctx, 58.4, -12, 22, 1);
    W(-86, -62, 26, 0.7, 0.6, 3); W(-84, -56, 58, 0.7, 0.55, 5);
    lilyUnder(ctx, 14, 26, 64, 6.4, 87);
    const end = [14 + 64 * 0.69, 26 + 64 * 0.6];
    shape(ctx, ell(end[0] + 0.6, end[1] + 2, 5.4, 2.1, 18), '#a9cfe0'); W(end[0] - 9, end[0] + 14, end[1] + 1.6, 0.9, 0.9, 4); // えは ここで 水に 入る
  },
  marks: [[3, 78, 24]],
};

// マリモを きった ところ: まんまるの 半分を こちらへ むけると、わと 糸で「キウイの わぎり」、まんなかの あなで「目玉・口」に 見えた。
// → たまは まるごと 残し、手前の 上だけを 角ばって 切りとる（ちきゅうの 中みの 図と 同じ）。平らな 3つの 面が かどで 出あうので、くだものにも 口にも ならず、
// そとの けばだった まるみと 中の 糸が 1つの 絵で つながる。糸は どの 面でも まんなかから 外へ、まんなかの へやは からっぽ。
// それでも 大きく ひらいた 黒い へやは「かいぶつの 口・鳥の 巣」に、中が 茶色で 外が きみどりだと「キウイ」に 見えた
// → 1まいめと 同じ ならび（大きい たまの 手前に つぎの たま）に して マリモの なかまだと 先に わかる ように し、
// 切り口は そとと 同じ こい みどりの 長い 糸、1年ごとの うすい わ（論文: 1つ 5ミリほど）、へやは 小さく ふぞろいに した
function marimoCut(ctx, x, y, R, seed) {
  const q = seeded(seed * 97 + 13);
  const [cp, sp] = [Math.cos(0.5), Math.sin(0.5)]; // 見おろす 角度
  // 面の 上の 点: たまの まんなかから (横, 上, 手前)
  const S = (X, Y, Z) => [x + R * X, y - R * (Y * cp - Z * sp)];
  const [tA, tB] = [0.66, 2.26]; // 左の 面・右の 面の むき。右の 面は よこより うしろまで まわし、りんかくも かけさせる（まるの 中だけの あなだと 巣や 口に 見えた）
  const wob = (t) => 1 + 0.012 * Math.sin(t * 5 + 1) + 0.008 * Math.sin(t * 11);
  // 3つの 面: t = 0〜1（どの 糸か）、r = まんなかからの きょり
  const faces = [
    { at: (t, r) => { const f = t * PI / 2, k = r * wob(t * 2); return S(-Math.sin(tA) * Math.cos(f) * k, Math.sin(f) * k, Math.cos(tA) * Math.cos(f) * k); }, lum: -0.1, n: 360 },
    { at: (t, r) => { const f = t * PI / 2, k = r * wob(t * 2 + 3); return S(Math.sin(tB) * Math.cos(f) * k, Math.sin(f) * k, Math.cos(tB) * Math.cos(f) * k); }, lum: 0.06, n: 470 },
    { at: (t, r) => { const f = -tA + t * (tA + tB), k = r * wob(t * 2 + 5); return S(Math.sin(f) * k, 0, Math.cos(f) * k); }, lum: 0.26, n: 490 },
  ];
  // そとの まるみ: 切りとった ところ（右の 面と 下の 面の むこう）には 描かない。りんかくも 段に かける
  const touch = Math.asin(cp * Math.cos(Math.atan(-Math.tan(tB) * sp))) / (PI / 2); // 右の 面の ふちが りんかくに ふれる ところ
  const gone = [...Array.from({ length: 13 }, (_, k) => faces[1].at((touch * k) / 12, 1)), S(1.1, 1.3, 0), S(1.5, 1.3, 0), S(1.5, 0, 0), ...Array.from({ length: 7 }, (_, k) => faces[2].at((tA + PI / 2) / (tA + tB) + ((1 - (tA + PI / 2) / (tA + tB)) * k) / 6, 1))];
  ctx.save();
  ctx.beginPath();
  trace(ctx, ell(x, y, R * 1.15, R * 1.15, 24), true);
  ctx.moveTo(...gone[0]);
  gone.slice(1).forEach((p) => ctx.lineTo(...p));
  ctx.closePath();
  ctx.clip('evenodd');
  // 切り口と、手前の たまに かくれる ところの 糸は 描かない
  marimoBall(ctx, x, y, R, R, seed, (u, v) => ((u - 0.22) / 0.46) ** 2 + ((v + 0.16) / 0.52) ** 2 < 1 || ((u - 1.09) / 0.48) ** 2 + ((v - 0.55) / 0.43) ** 2 < 1);
  ctx.restore();
  const den = (t, i) => [0.36, 0.28, 0.32][i] * (1 + 0.17 * Math.sin(t * 7 + i * 2) + 0.08 * Math.sin(t * 19 + i));
  const arc = (F, r, a = 0, b = 1, n = 16) => Array.from({ length: n + 1 }, (_, k) => { const t = a + ((b - a) * k) / n; return F.at(t, typeof r === 'function' ? r(t) : r); });
  // 切り口の 色は そとの けばと 同じ こい みどり（中だけ きみどりや 茶色に すると キウイに 見えた）
  const tone = [[74, 96, 50], [78, 104, 52], [80, 112, 54], [78, 116, 54], [62, 100, 46]]; // 中 → そと
  faces.forEach((F, i) => {
    const o = F.at(0, 0);
    const poly = [[...o, 1], ...arc(F, 1).map((p, k) => (k % 16 ? p : [...p, 1]))];
    const lit = (c) => rgb(c.map((v) => v * (1 + F.lum)));
    shape(ctx, poly, rgrad(ctx, o[0], o[1], R, [0, 0, 1, 2, 3, 4].map((k) => lit(tone[k].map((v) => v * 0.78)))), null);
    // 糸: 中の へやから そとへ まっすぐ ならぶ 長い 糸の たば。1本ずつ はじまり・長さ・うねりが ちがう
    const g = Array.from({ length: 15 }, () => []);
    for (let k = 0; k < F.n; k++) {
      const t = 0.006 + 0.988 * ((k * 0.618034) % 1), d = den(t, i);
      const r0 = d + (1 - d) * q() ** 0.9 * 0.86, r1 = Math.min(1.0, r0 + 0.14 + q() * 0.24), w = (q() - 0.5) * 0.04;
      const T = (v) => Math.max(0.002, Math.min(0.998, v));
      g[Math.max(0, Math.min(4, Math.floor((r0 - 0.3) / 0.7 * 5))) * 3 + Math.floor(q() * 3)].push([F.at(t, r0), F.at(T(t + w * 0.7), r0 + (r1 - r0) * 0.5), F.at(T(t + w * 0.5), r1)]);
    }
    g.forEach((l, k) => lines(ctx, l, lit(tone[Math.floor(k / 3)].map((v) => v * [0.64, 1.08, 1.34][k % 3])), [0.43, 0.43, 0.36][k % 3], true));
    // 1年ごとに できる わ（木の 年輪の ような うすい しま。くだものの 切り口には ない しるし）
    for (const [m, e] of [[0.52, 0.016], [0.69, 0.02], [0.85, 0.014]]) { const f = (d) => (t) => m + d + 0.014 * Math.sin(t * 8 + i + m * 9) + 0.007 * Math.sin(t * 27); polys(ctx, [[...arc(F, f(-e)), ...arc(F, f(e), 1, 0)]], 'rgba(16,40,20,0.3)'); }
    // そとの ふちの けば（切り口の そとへ はみだす。そとの けばに そのまま つづく）
    const hair = [[], [], []];
    for (let k = 0; k < 140; k++) { const t = q(); hair[k % 3].push([F.at(t, 0.95), F.at(Math.max(0, Math.min(1, t + (q() - 0.5) * 0.04)), 1.0 + q() * 0.04)]); }
    hair.forEach((l, k) => lines(ctx, l, ['#2b562e', '#4d7c38', '#86ab52'][k], 0.36, true));
  });
  // 面と 面の かど: 糸が まじりあって すこし くらい
  [0, 1].forEach((k) => lines(ctx, [[faces[0].at(1, 0.3), faces[0].at(1, 0.98)], [faces[k].at(0, 0.3), faces[k].at(0, 0.98)]], 'rgba(18,44,22,0.35)', 0.8, true));
  // へやへ むかって だんだん くらく（くっきり した 黒い まるに 明るい ふちが つくと 目玉に 見える）
  const [hx, hy] = S(0.04, 0.02, 0.06);
  within(ctx, [...arc(faces[0], 0.94), ...arc(faces[1], 0.94, 1, 0), ...arc(faces[2], 0.94, 1, 0)], () => glow(ctx, hx, hy, R * 0.66, R * 0.56, '20,34,14', 0.6));
  // からっぽの へや: 小さく ふぞろい。まっくろに すると 口や 目に 見えるので、おくの かべの 糸が 見える くらいの 明るさに する
  const cave = [...arc(faces[0], (t) => den(t, 0)), ...arc(faces[1], (t) => den(t, 1), 1, 0), ...arc(faces[2], (t) => den(t, 2), 1, 0)];
  const [cx, cy] = S(0.02, 0.05, 0);
  shape(ctx, cave, lgrad(ctx, cx - R * 0.16, cy - R * 0.3, cx + R * 0.14, cy + R * 0.22, ['#16240f', '#1e3016', '#30481f', '#4c6a30']));
  within(ctx, cave, () => {
    const back = [[], []];
    for (let k = 0; k < 80; k++) { const a = -0.4 + q() * 3.6, d = R * (0.17 + q() * 0.18), l = R * 0.06; back[k % 2].push([[cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.75], [cx + Math.cos(a) * (d + l), cy + Math.sin(a) * (d + l) * 0.75]]); }
    lines(ctx, back[0], 'rgba(132,160,84,0.5)', 0.3, true); lines(ctx, back[1], 'rgba(16,34,16,0.5)', 0.3, true);
  });
  // へやの ふちから 糸の はしが 中へ 出る
  const drip = [[], []];
  faces.forEach((F, i) => { for (let k = 0; k < 70; k++) { const t = q(), d = den(t, i); drip[k % 2].push([F.at(t, d + 0.02 + q() * 0.07), F.at(clamp(t + (q() - 0.5) * 0.05), d + 0.01 - q() * 0.05)]); } });
  lines(ctx, drip[1], '#263f20', 0.32, true); lines(ctx, drip[0], '#5f7c3e', 0.32, true);
}
marimo.alt = {
  box: [-84, -56, 84, 58],
  draw(ctx) {
    // 1まいめと 同じ 水の そこ（波の 線・あわ・小石）。これが ないと 切った くだものに 見える
    lakeWater(ctx, [[-70, 4, -52.6, 0.8, 0.7], [30, 78, -47, 0.7, 0.55], [40, 66, -40.6, 0.5, 0.4]]);
    const balls = [[-30, 48.6, 20], [18, 49.6, 14], [64, 49.4, 10], [-75, 49.6, 6], [42.6, 50, 5]];
    pebbles(ctx, [[-80, 48.6, 4], [-66, 48.6, 5], [-52, 47, 5.2], [-38, 48, 5], [-25, 48.4, 5.6], [-10, 47, 5], [5, 48, 5.6], [20, 48.6, 5], [33, 47.6, 4.6], [50, 48.4, 5], [63, 48.6, 5.2], [76, 48.4, 5]], 12, balls);
    marimoCut(ctx, -30, 4, 44, 11);
    marimoBall(ctx, 18, 28.4, 23.6, 21.4, 2);
    marimoBall(ctx, 64, 32.6, 17.6, 16.4, 3);
    marimoBall(ctx, -76, 41, 8.6, 8, 4);
    marimoBall(ctx, 42.6, 43, 7, 6.6, 5);
    airBubbles(ctx, [[31, -12, 1.5], [35, -20, 1.1], [32.4, -28, 1.7], [64, -4, 1.2], [66.4, -13, 1.6]]);
    pebbles(ctx, [[-57, 53, 3.2], [-41, 52, 4.8], [-29, 53.4, 3.4], [-16, 52, 4.2], [-2, 53.2, 3], [10, 52, 4.4], [25, 52.4, 3.8], [36, 53.6, 2.8], [47, 52.6, 3.4], [61, 52.2, 4.2], [73, 53, 3]], 5, balls);
  },
  marks: [[2, 80.6, 30], [3, 15.6, 0.6]],
};
