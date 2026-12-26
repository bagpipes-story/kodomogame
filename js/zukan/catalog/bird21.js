// catalog/bird21.js — とりの ずかん画 21（v0.52.0 で 足した 世界の 有名な 鳥 5種）。
// ハーピーイーグル・チョウゲンボウ・アフリカオオコノハズク・キンケイ・ホロホロチョウ。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。registry.js が bird.js〜 を 1つに まとめる。
// 作り方は OKを もらった 近い 種類の 組み方を もとに して、比率と すがたを 決めなおした（色だけ かえない）。かげの ちがい:
//   ハーピーイーグル ← ハクトウワシ・オオワシ: ワシで 1つだけ むねを こちらへ むける。2つに わかれた かんむりばね、ふとい あし 2本、えだの 下の 長い しっぽ
//   チョウゲンボウ ← ハヤブサ・チュウヒ: うしろ よこから 見た ホバリング。りょうほうの つばさを あげ、しっぽを いっぱいに ひらく。2まいめは ほそい からだと 長い しっぽ
//   アフリカオオコノハズク ← メンフクロウ・シマフクロウ: 小さな たまご形と ほそく とがった 2本の 羽角。2まいめは はば 半分の 木の えだの ような すがた
//   キンケイ ← キジ・ヤマドリ・シチメンチョウ: くびから はえた えりを 前へ ひろげた 半円。2まいめは えりを たたむ
//   ホロホロチョウ ← シチメンチョウ・ウズラ・ニワトリ: ボールの せなか、ほそい くび、あたまの つの、下むきの しっぽ、長めの あし
// 比率は 文の 資料だけで 決めた（この 5種は 写真とは くらべて いない。写真の ある サイトに つながらなかった ため）。
// じゅん: 地面・えだ → しっぽ → あし → くちばし → からだ → つばさ → あたま → 目。あしと くちばしは からだより 先に 描いて ねもとを 羽の 下に かくす
import {
  PI, ell, shape, stroke, disc, within, lgrad, rgrad, seeded, furFlow, volume, blob, resample, trace, dots, sprinkle,
} from '../draw.js';
import {
  frame, blade, feather, tiles, foldedWing, tailFan, beak, perch, shadowAt, tube, birdEye,
} from './bird.js';

// ---------- 部品（この ファイルだけ。bird17.js で 使った ものを うつした） ----------

// とじた りんかくを なめらかに 点 n こに ならべなおす
function loop(pts, n) {
  return resample([...pts, pts[0]], n + 1).slice(0, n);
}
// とじた 形の まわる むき（画面で 時計まわりなら 1）
function winding(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const q = pts[(i + 1) % pts.length];
    a += pts[i][0] * q[1] - q[0] * pts[i][1];
  }
  return a > 0 ? 1 : -1;
}
// ゆるい でこぼこの ふち（羽の かたまり）。keep(x, y) が true の ところは ずらさない
function hairy(pts, n, amp, seed, keep = null) {
  const p = loop(pts, n);
  const r = seeded(seed);
  const s = winding(p);
  const ph = r() * 6;
  return p.map((q, i) => {
    if (keep && keep(q[0], q[1])) return q;
    const a = p[(i - 1 + n) % n];
    const b = p[(i + 1) % n];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const k = amp * (0.65 * Math.sin(i * 0.7 + ph) + 0.35 * Math.sin(i * 1.9 + ph * 2) + (r() - 0.5) * 0.5);
    return [q[0] + (s * dy / l) * k, q[1] - (s * dx / l) * k];
  });
}
// りんかくの うち test(x, y) が true の ところだけ 線を ひく（白い あたまは うすい はいいろ、こい からだは こい 線、の ように 分ける）
function edgeRuns(ctx, pts, test, col, w) {
  const n = pts.length;
  const ok = pts.map(([x, y]) => test(x, y));
  const s = ok.indexOf(false);
  if (s < 0) { shape(ctx, pts, null, col, w); return; }
  let run = [];
  for (let k = 1; k <= n; k++) {
    const i = (s + k) % n;
    if (ok[i]) run.push(pts[i]);
    if ((!ok[i] || k === n) && run.length) {
      if (run.length > 1) stroke(ctx, run, col, w);
      run = [];
    }
  }
}
// 点と 部品を (cx, cy) の まわりに a ラジアン まわす 道具（bird15.js の spin と 同じ）
function spin(cx, cy, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const p = (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  const P = (pts) => pts.map(([x, y, k]) => (k ? [...p(x, y), k] : p(x, y)));
  return { p, P, a };
}
// 同じ 色と 太さの 線・小さな 形を 1つの パスに まとめて 1回で ひく・ぬる（うろこの すじの ような 小さな 線が たくさん あると、1本ずつ では 重い）
function strokes(ctx, lines, color, w) {
  ctx.beginPath();
  for (const l of lines) trace(ctx, l, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function fills(ctx, forms, color) {
  ctx.beginPath();
  for (const f of forms) trace(ctx, f, true);
  ctx.fillStyle = color;
  ctx.fill();
}
// 芯の 点の 列に そって ねもと w0 → 先 w1 へ ほそく なる 形（ゆび・つめ）。w1 = 0 で 先が とがる
function taper(pts, w0, w1) {
  const n = pts.length;
  const L = [];
  const R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const h = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
    L.push([pts[i][0] - (dy / l) * h, pts[i][1] + (dx / l) * h]);
    R.push([pts[i][0] + (dy / l) * h, pts[i][1] - (dx / l) * h]);
  }
  if (w1 === 0) return [...L.slice(0, n - 1), [pts[n - 1][0], pts[n - 1][1], 1], ...R.slice(0, n - 1).reverse()];
  const a = pts[n - 2];
  const b = pts[n - 1];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const cap = [b[0] + ((b[0] - a[0]) / l) * w1 * 0.5, b[1] + ((b[1] - a[1]) / l) * w1 * 0.5];
  return [...L, cap, ...R.reverse()];
}
function bez(a, c, b, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}
// ふとい ゆびの 足。(ax, ay) = あしくび。toes = [[先 x, 先 y], ...]、w = ゆびの 太さ。つめは ゆびの 先の 下から 出す。
// hook = つめが 下へ まがる 長さ（えだを つかむ ワシは 長く、地面に 立つ 鳥は みじかく 前へ）
function thickFoot(ctx, ax, ay, toes, w, fill, edge, { claw = '#141010', hook = 3, reach = 1.9, line = 'rgba(60,40,10,0.45)' } = {}) {
  for (const [tx, ty] of toes) {
    const dx = tx - ax;
    const dy = ty - ay;
    const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l;
    const uy = dy / l;
    const c = [tx + ux * reach, ty + uy * reach + 0.3];
    const e = [tx + ux * reach * (hook > 2 ? 0.5 : 1.7), ty + hook];
    shape(ctx, taper(bez([tx - ux * 0.8, ty - uy * 0.8], c, e, 8), w * 0.6, 0), claw, 'rgba(0,0,0,0.6)', 0.2);
    const mid = [(ax + tx) / 2 - uy * 0.5, (ay + ty) / 2 + Math.abs(ux) * 0.5];
    const core = bez([ax, ay], mid, [tx, ty], 7);
    shape(ctx, taper(core, w, w * 0.66), fill, edge, 0.35);
    // うろこの すじ（ゆびを よこぎる みじかい 線）
    strokes(ctx, [2, 3, 4, 5].map((i) => {
      const p = core[i];
      const hw = w * (1 - i * 0.05) * 0.4;
      return [[p[0] - uy * hw, p[1] + ux * hw], [p[0] + ux * 0.25, p[1] + uy * 0.25], [p[0] + uy * hw, p[1] - ux * hw]];
    }), line, 0.28);
  }
}
// もも（羽の ズボン）: 上は おなかの 羽の 下に かくれ、下は ふしょの 上に ふさふさと たれる。
// 上の はしが 見えない ように、かならず からだより 先に 描く
function thigh(ctx, x0, y0, w0, x1, y1, w1, stops, seed, hair = 'rgba(170,128,88,0.45)', edge = 'rgba(16,10,8,0.6)') {
  const f = frame([x0, y0], [x1, y1]);
  const pts = hairy([f.at(0, -w0 / 2), f.at(f.L * 0.4, -w0 * 0.52), f.at(f.L * 0.8, -(w0 + w1) * 0.27), f.at(f.L, -w1 / 2), f.at(f.L + 1.6, 0), f.at(f.L, w1 / 2), f.at(f.L * 0.8, (w0 + w1) * 0.25), f.at(f.L * 0.4, w0 * 0.5), f.at(0, w0 / 2)], 60, 0.5, seed);
  shape(ctx, pts, lgrad(ctx, x0, y0, x1, y1, stops), edge, 0.4);
  within(ctx, pts, () => {
    furFlow(ctx, pts, 40, 3.4, f.ang, hair, seed + 1, 0.32);
    furFlow(ctx, pts, 26, 3, f.ang, 'rgba(10,6,4,0.45)', seed + 2, 0.3);
  });
}

// 太い あし（すね → かかと → ふしょ）を 1つの りんかくで 描く。joints = [[x, y, 半径], …]。
// すねと ふしょを べつべつの 棒で つなぐと、かかとが まるい 玉の ついた ロボットの あしに 見えた ため
function oneLeg(ctx, joints, fill, edge, { rings = 7, line = 'rgba(60,36,16,0.4)' } = {}) {
  const pts = blob(joints.slice(0, -1).map((p, i) => ({ c: [...p, ...joints[i + 1]] })), { k: 1.6, step: 0.5 });
  shape(ctx, pts, fill, edge, 0.4);
  within(ctx, pts, () => {
    // うろこの すじは ふしょ（さいごの ほね）だけ。ふしぞろいに ならない よう すこし まげる
    const [a, b] = joints.slice(-2);
    const f = frame(a, b);
    const list = [];
    for (let k = 0; k <= rings; k++) {
      const u = (f.L * (k + 0.5 + Math.sin(k * 2.3) * 0.16)) / (rings + 0.5);
      list.push([f.at(u, -a[2]), f.at(u + 0.8, 0), f.at(u, a[2])]);
    }
    strokes(ctx, list, line, 0.3);
    stroke(ctx, joints.map(([x, y, r]) => [x - r * 0.35, y]), 'rgba(255,255,255,0.22)', b[2] * 0.6);
  });
  return pts;
}
// たたんだ つばさを なめらかな 1つの 形（mask）の 中に 描く。羽の 先を そのまま 外へ 出すと、せなかの 線が
// 階段の ように なって つばさが からだから ういて 見えた ため。line = ふちの 線を ひく ところ（せなか〜先〜おなかがわ）
function wingIn(ctx, mask, base, line, edge, fn) {
  shape(ctx, mask, base, null);
  within(ctx, mask, fn);
  stroke(ctx, line, edge, 0.55);
}


// ---------- ハーピーイーグル（オウギワシ。おとな。ふとい よこえだに とまる。ななめ 前から） ----------
// もと: ハクトウワシ（bird17.js）の 足と 羽。ワシ・タカの なかでは これだけ むねを こちらへ むけ、かおだけ 左へ まわす。
// 文の 資料: 全長 87〜107cm、しっぽは 37〜42cm（全長の 4わり）で 灰色の 帯が 3本。つばさは みじかく、しっぽの とちゅうで おわる。
// かんむりばねは 2つの たばに わかれ、立てると あたまの 高さの 半分 くらい。
// 色: あたまは うすい はいいろ、むねは 黒い 太い 帯、おなかは 白、ももは 白に ほそい 黒い すじ。きいろは あしだけ（くちばしは 黒っぽい）
const slate = ['#4a5058', '#343a42', '#22262d'];
// えだを 前から つかむ 足: ふしょ・足くび・3本の ゆびを 1つの りんかくに とけあわせる（ゆびを 1本ずつ のせると、ゆびの つけねが
// 四角く とじて ゴムの 手ぶくろに 見えた）。ゆびは えだの 上から 手前へ たれ、つめは えだの 下まで とどく 大きな かぎ。
// shin = ふしょの 上の はし [x, y, 半径]、k = 大きさ
function grip(ctx, x, y, k, fill, edge, shin, line = 'rgba(96,58,6,0.55)') {
  const toes = [[-6.4, 4, -1], [6.2, 4.2, 1], [-0.3, 6, -0.25]].map(([dx, dy, lean]) => ({
    lean,
    J: [[x + dx * 0.16 * k, y - 1.6 * k, 2.7 * k], [x + dx * 0.62 * k, y + 0.2 * k + dy * 0.12 * k, 2.35 * k], [x + dx * 0.9 * k, y + dy * 0.56 * k, 1.95 * k], [x + dx * k, y + dy * k, 1.95 * k]],
  }));
  for (const { lean, J } of toes) {
    const [tx, ty] = J[3];
    shape(ctx, taper(bez([tx - lean * 0.6 * k, ty - 0.6 * k], [tx + lean * 2.6 * k, ty + 3.4 * k], [tx - lean * 0.5 * k, ty + 8 * k], 9), 3.2 * k, 0), '#16171b', 'rgba(0,0,0,0.7)', 0.25);
    stroke(ctx, [[tx + (lean * 0.5 - 0.5) * k, ty + 2 * k], [tx + (lean * 1.1 - 0.5) * k, ty + 4 * k]], 'rgba(190,200,215,0.5)', 0.45 * k);
  }
  const mid = [(shin[0] + x) / 2, (shin[1] + y) / 2, shin[2] * 0.8];
  const foot = blob([{ c: [...shin, ...mid] }, { c: [...mid, x, y - 1.6 * k, 3.3 * k] }, ...toes.flatMap(({ J }) => [0, 1, 2].map((i) => ({ c: [...J[i], ...J[i + 1]] })))], { k: 1.1 * k, step: 0.5 * Math.min(1, k + 0.2) });
  shape(ctx, foot, fill, null);
  const plates = [];
  const soft = [];
  // ふしょの 前の いたの ような うろこ: 1まいずつ 下の ふちが まるく、すこし ずれて かさなる
  const f = frame(shin, [x, y - 1 * k]);
  const n = Math.max(1, Math.round(f.L / (2.7 * k)));
  for (let i = 0; i < n; i++) {
    const u = (f.L * (i + 0.7 + Math.sin(i * 2.3) * 0.16)) / n;
    const m = Math.sin(i * 1.9) * 0.5 * k;
    plates.push([f.at(u - 0.7 * k, 2.5 * k), f.at(u + 0.5 * k, 1.6 * k + m), f.at(u + 0.9 * k, m), f.at(u + 0.5 * k, -1.6 * k + m), f.at(u - 0.7 * k, -2.5 * k)]);
    soft.push([f.at(u + 1.2 * k, 1.4 * k + m), f.at(u + 1.6 * k, m), f.at(u + 1.2 * k, -1.2 * k + m)]);
  }
  for (const { J } of toes) for (const [i, t] of [[0, 0.75], [1, 0.4], [1, 0.95], [2, 0.6], [2, 1]]) {
    const g = frame(J[i], J[i + 1]);
    const w = J[i + 1][2] * 0.82;
    plates.push([g.at(g.L * t - 0.5 * k, w), g.at(g.L * t + 0.35 * k, w * 0.5), g.at(g.L * t + 0.35 * k, -w * 0.5), g.at(g.L * t - 0.5 * k, -w)]);
  }
  within(ctx, foot, () => {
    // ゆびの 下がわと りょうわきを すこし こく（まるみ）
    for (const w of [2.2, 1.1]) shape(ctx, foot, null, line.replace(/[\d.]+\)$/, '0.17)'), w * k);
    strokes(ctx, soft, 'rgba(255,255,255,0.35)', 0.5 * k);
    strokes(ctx, plates, line, 0.36);
  });
  // ふちの 線は 外がわだけ
  edgeRuns(ctx, foot, (px, py) => py > shin[1], edge, 0.42);
}
const harpyEagle = {
  group: 'hawk', level: 2, similar: ['goshawk', 'baldEagle', 'goldenEagle'],
  box: [-42, -65, 43, 74],
  draw(ctx) {
    const legF = '#f0bf2a';
    const legE = '#7d5a0a';
    const ink = '#12151a';
    // しっぽ（えだの うしろを とおって 下へ たれる）。まるい 先、黒に 灰色の 帯 3本。羽ごとに 帯の いちを すこし ずらす
    const tr = seeded(2101);
    for (const [i, a, l] of [[0, 0.22, 0.94], [6, -0.14, 0.94], [1, 0.16, 0.97], [5, -0.08, 0.97], [2, 0.1, 0.99], [4, -0.02, 0.99], [3, 0.04, 1]]) {
      const L = 57 * l;
      const j = () => (tr() - 0.5) * 0.016;
      const bands = [[0.42, 0.52], [0.62, 0.72], [0.82, 0.915]].map(([p, q]) => { const d = j(); return [p + d, q + d, i % 2 ? '#a9b0b8' : '#b6bcc3']; });
      const base = [0.6 + (i - 3) * -0.5, 16];
      feather(ctx, base, [base[0] + Math.sin(-a + 0.09) * L, base[1] + Math.cos(-a + 0.09) * L], 7.2, i % 2 ? '#23272d' : '#2a2f36', 'rgba(8,10,14,0.85)', { tip: 0.85, base: 0.8, bands, shaft: 'rgba(10,12,16,0.5)', ew: 0.42 });
    }
    // よこえだ（まるい 丸太に 見えない ように 先を ほそく、すこし まげる）
    perch(ctx, -40, 44, 41, 41.6, 3.8, 3, 2102, { stops: ['#b09a7c', '#8c7352', '#64503a'] });
    // つばさ: からだの 両わきに たたむ。からだより 先に 描き、うちがわを むねの 羽の 下へ かくす。てまえ（右）を ひろく、むこう（左）を ほそく
    const wing = (outer, inner, dirs, tip, s, seed) => {
      for (const [ax, ay, bx, by, w] of tip) feather(ctx, [ax, ay], [bx, by], w, '#1f2329', ink, { tip: 0.4, base: 1, ew: 0.42 });
      wingIn(ctx, [...outer, ...inner], lgrad(ctx, 0, -28, 0, 32, slate), outer, ink, () => {
        for (const [ax, ay, bx, by, w] of dirs) feather(ctx, [ax, ay], [bx, by], w, '#2b3037', 'rgba(8,10,14,0.8)', { tip: 0.75, base: 1, fringe: 'rgba(150,160,172,0.55)', fringeW: 0.4, ew: 0.35 });
        tiles(ctx, [[s * 13, -31], [s * 28, -30], [s * 28, 2], [s * 20, 6], [s * 15, 2]], 6.2, PI / 2 - s * 0.1, (x, y, i) => (i % 3 ? '#3a4048' : '#444b54'), 'rgba(150,160,172,0.5)', seed, { w: 0.4, long: 1.25, jitter: 0.35 });
      });
    };
    wing([[-10, -29], [-17.6, -26], [-22.4, -17], [-23.6, -4], [-21.6, 9], [-17.6, 21], [-14, 27, 1]], [[-10, 16], [-8, -10]],
      [[-20, 0, -14.4, 26, 6], [-21, -4, -18.4, 19, 5.4], [-21, -8, -21, 11, 5]], [], -1, 2103);
    wing([[6, -27.4], [16, -27.2], [24.2, -20], [27.6, -7], [27.4, 6], [24.6, 16], [21, 25], [18.4, 29.6, 1]], [[12, 24], [8, 14], [6, -10]],
      [[17, 2, 17.8, 29.6, 6.4], [20, -2, 20, 25, 6.2], [22.6, -4, 21.6, 22, 6], [24, -8, 24.6, 14, 5.6]], [], 1, 2104);
    // あし: 白い ももの 羽 → はだかの とても 太い ふしょ → ゆび。2本を はなして おなかの 下に ぜんぶ 見せる
    for (const [x, x1, k, seed] of [[9.4, 12, 1, 2105], [-10, -12, 1.06, 2106]]) {
      const yb = x < 0 ? 41 : 40.2;
      const s = Math.sign(x);
      grip(ctx, x1, yb, k, lgrad(ctx, x1 - 6.4, 34, x1 + 6.4, 37, ['#d79d1c', '#f7cb3a', '#ffe07a', '#f2c030', '#c98f16']), legE, [x + s * 1, 24, 3.9 * k]);
      // もも: よこへ まるく ふくらみ、すその 羽は ふぞろいな 長さで ふしょの 上 半分まで たれる（文の 資料どおり。まっすぐ 切ると 半ズボンに、
      // ふしょを ぜんぶ 出すと きいろい くだに 見えた）
      const out = (u, y) => [x + s * u, y];
      const th = hairy([out(-7.6, 4), out(-7.4, 13), out(-6.2, 20.6), out(-4, 26), out(-2.4, 26.4), out(-0.4, 31.4), out(1.6, 29), out(3.4, 30.6), out(5.6, 25.6), out(8.8, 18.8), out(9.6, 11), out(8, 4)], 90, 0.4, seed);
      shape(ctx, th, lgrad(ctx, x - 9, 0, x + 9, 6, ['#ffffff', '#f3f4f6', '#ccd2da']), 'rgba(70,78,90,0.8)', 0.42);
      // ほそい 黒い よこじま（羽 1まいずつの みじかい すじ。まっすぐ とおすと しまの くつしたに 見える）
      const r = seeded(seed + 9);
      const l = [];
      for (let y = 8; y < 29; y += 2.7) for (let u = -9; u < 9; u += 3.1) { const q = x + u + r() * 1.2; const v = y + r() * 1 + Math.abs(u) * -0.12; l.push([[q, v], [q + 1.1, v + 0.5], [q + 2.2, v - 0.1]]); }
      within(ctx, th, () => { strokes(ctx, l, 'rgba(34,38,46,0.78)', 0.55); furFlow(ctx, th, 40, 3, 1.55, 'rgba(120,130,146,0.4)', seed + 3, 0.28); });
    }
    // くちばし（あたまより 先に。黒っぽい はいいろ。ふかい かぎ）
    const upper = [[-11, -42.4], [-16, -42.4], [-20.4, -40.4], [-23.4, -36.4], [-24, -31.6], [-23, -28.4, 1], [-21.4, -32], [-18.4, -33.6], [-11, -33.4]];
    beak(ctx, upper, [[-10, -34], [-17.6, -33.8], [-21.2, -32.4], [-20.6, -31.2, 1], [-17.4, -31], [-10, -30.4]], lgrad(ctx, -14, -42, -23, -30, ['#6a727b', '#4a5159', '#2c3137', '#14171b']), '#2f353c', '#0c0e11', { shine: [[-17.4, -40.8], [-20.6, -38.8], [-22.8, -35]], nostril: [-18.4, -38.4, 0.55, 1] });
    // からだ（むねと おなか）: 1つの りんかく。むねは 左へ すこし まわる
    const body = hairy(blob([
      { c: [-4, -30, 10, -2, -12, 17] }, { e: [-1.4, -9, 18.6, 17] }, { e: [-0.6, 8, 15.4, 12.6] }, { c: [-0.4, 12, 9.4, 0.4, 21, 4.6] },
    ], { k: 6, step: 0.9 }), 130, 0.4, 2110);
    for (const w of [4, 2]) stroke(ctx, body.filter(([x, y]) => x > 2 && y > -24 && y < 18).sort((p, q) => p[1] - q[1]), 'rgba(0,0,0,0.16)', w);
    shape(ctx, body, lgrad(ctx, -14, -10, 14, 18, ['#ffffff', '#fbfcfd', '#e2e6ec', '#cdd4dd']), null);
    within(ctx, body, () => {
      furFlow(ctx, [[-18, -4], [16, -4], [14, 24], [-14, 24]], 120, 3.2, (x) => 1.55 - x * 0.02, 'rgba(120,132,150,0.42)', 2111, 0.3);
      // むねの 黒い 帯: かたから かたまで からだの ふちに そって つづき、下の ふちは 羽の 先
      shape(ctx, [[-26, -34], [24, -34], [24, -7], [8, -5], [-3, -4], [-14, -6], [-26, -9]], '#23272e', null);
      tiles(ctx, [[-26, -29], [24, -29], [24, -4], [15, -4.6], [6, -1.6], [-3, -0.6], [-12, -2.6], [-19, -6], [-26, -6]], 5.2, (x, y) => PI / 2 - x * 0.03 + Math.sin(x * 1.7 + y) * 0.16, (x, y, i) => ['#292e35', '#23272e', '#2f353d'][(i * 5) % 3], 'rgba(120,130,144,0.3)', 2112, { w: 0.3, long: 1.8, jitter: 0.75 });
    });
    volume(ctx, body, { dark: 0.1, wide: 4, light: 0.05 });
    edgeRuns(ctx, body, (x, y) => y < -3 && y > -26, ink, 0.4);
    // おなかの すその 羽を ももの つけねへ かぶせる（よこの さかいの 線を 見せない）
    const hr = seeded(2113);
    const hem = [];
    for (let i = 0; i < 60; i++) { const x = -15 + hr() * 28; const y = 14 + hr() * 7 - Math.abs(x) * 0.42; hem.push([[x, y], [x + 0.2, y + 3], [x - 0.3 + hr() * 0.8, y + 4 + hr() * 3.4]]); }
    strokes(ctx, hem, 'rgba(246,248,251,0.6)', 0.9);
    strokes(ctx, hem.filter((_, i) => i % 3 === 0).map((l) => l.map(([x, y]) => [x + 0.6, y])), 'rgba(120,132,150,0.5)', 0.3);
    // かんむりばね: あたまの てっぺんの 長い 羽が まんなかで 2つに わかれる。羽は ひろく、長さの 7わりを かさねて 先だけ はなす
    // （1か所から ほそい 羽を 扇に ひらくと、ひらいた 両手に 見えた）。長さは 先へ いくほど ばらばら。
    // 2つの たばだけを てっぺんに のせると リボンや 葉っぱに 見えたので、あたまを 描いた あとに みじかい 羽を ひたいから 順に かさね、だんだん のびる ように する
    const tuft = (bx, by, a, s, list) => {
      for (const [o, l, w] of list) {
        const p = a + o * 0.085;
        const q = [bx - Math.sin(a) * o * 1.25, by + Math.cos(a) * o * 1.25];
        const b = [q[0] + Math.cos(p) * l, q[1] + Math.sin(p) * l];
        feather(ctx, q, b, w, lgrad(ctx, q[0], q[1], b[0], b[1], ['#8b949e', '#6a737d', '#414850', '#262b31']), 'rgba(14,17,22,0.85)', { tip: 0.42, base: 1, bend: s * -1.4, shaft: 'rgba(8,10,14,0.4)', ew: 0.34 });
      }
    };
    tuft(-5.4, -42, -1.98, -1, [[2.6, 12, 4.6], [-2.6, 15, 4.6], [1.9, 16, 4.8], [-1.8, 19.4, 4.8], [1, 20.4, 5], [-0.9, 23, 5], [0, 24.6, 5]]);
    tuft(3, -41.6, -1.08, 1, [[-2.8, 15.4, 4.6], [2.9, 12.4, 4.6], [-2, 19.4, 4.8], [2, 16.6, 4.8], [-1.1, 23, 5], [1.1, 21, 5], [0, 25.4, 5]]);
    // あたま: はいいろの まるい かお。ほおの うしろに えりの ような 羽（ruff）
    const head = hairy(blob([{ e: [-4, -38.6, 12.8, 10.8, 0.06] }, { e: [-11.4, -38.4, 5.4, 6] }, { c: [-2.4, -33, 10.8, -2, -30.4, 12.2] }], { k: 4, step: 0.7 }), 120, 0.36, 2116);
    shape(ctx, head, lgrad(ctx, -14, -48, 8, -22, ['#dfe3e7', '#c3c9d0', '#9aa3ad']), null);
    within(ctx, head, () => {
      // 顔の わの うしろ（ruff）: 長い 羽を かおの まわりに 放射に ねかせる。うろこの 大きさを そろえると さかなに 見えた
      tiles(ctx, [[1, -50], [14, -46], [16, -18], [-16, -16], [-16, -29], [-5, -29.4], [3, -36]], 4.5, (x, y) => Math.atan2(y + 40, x + 9), (x, y, i) => ['#a3acb6', '#b4bbc3', '#98a2ad'][(i * 5) % 3], 'rgba(82,92,104,0.45)', 2117, { w: 0.32, long: 1.9, jitter: 0.7 });
      // かおの まるい うすい 面
      ctx.fillStyle = rgrad(ctx, -8.4, -39.4, 12.6, ['rgba(238,241,244,1)', 'rgba(233,237,240,0.95)', 'rgba(226,231,235,0.7)', 'rgba(220,225,230,0)']);
      ctx.fillRect(-22, -53, 30, 28);
      furFlow(ctx, [[-16, -46], [0, -47], [2, -34], [-6, -27], [-15, -30]], 80, 2.4, (x, y) => Math.atan2(y + 38, x + 15), 'rgba(96,106,120,0.5)', 2118, 0.28);
    });
    softEdge(ctx, head, '30,36,44', 0.14, 2.6, 4);
    edgeRuns(ctx, head, (x, y) => y < -23 && !(x < -14.4 && y > -43) && !(y < -43 && x > -11 && x < 9), '#474f59', 0.45);
    // くびの すそ: はいいろの 長い 羽が 黒い むねの 上へ ふぞろいに かぶさり、下の ものほど こく なる
    // （あごの 下を まるく とじると、黒い からだに のせた 白い ボールに 見えた）
    const nr = seeded(2121);
    const cape = Array.from({ length: 72 }, (_, i) => {
      const u = nr() * 2 - 1;
      const d = 1 - i / 71; // 1 = いちばん 下（さきに 描く。むねの 黒に ちかい）→ 0 = かおの すぐ 下
      return { u, d, x: -1.8 + u * (10.6 + d * 3.4), y: -28.4 + d * 8 - u * u * (3 + d * 2.4), l: 3.4 + nr() * 2.8 };
    });
    for (const { u, d, x, y, l } of cape) {
      const a = PI / 2 - u * 0.55 + (nr() - 0.5) * 0.3;
      const g = 184 - d ** 1.2 * 128 + (nr() - 0.5) * 16;
      feather(ctx, [x - Math.cos(a) * 2.6, y - Math.sin(a) * 2.6], [x + Math.cos(a) * l, y + Math.sin(a) * l], 2.7, `rgb(${Math.round(g * 0.95)},${Math.round(g)},${Math.round(g * 1.05)})`, null, { tip: 0.3, base: 0.8, shaft: 'rgba(40,46,54,0.28)' });
    }
    // かんむりばねの つけね: ひたいの みじかい うすい 羽 → てっぺんの こい 羽 → かんむりばね と、4れつで だんだん 長く こく なる
    const cr = seeded(2119);
    for (const [y0, l0, tone, n] of [[-47.8, 9.6, 96, 13], [-46, 8, 120, 12], [-44.6, 6, 150, 11], [-43.4, 4.4, 182, 9]]) {
      for (let i = 0; i < n; i++) {
        const u = ((i * 5) % n) / (n - 1) * 2 - 1;
        const x = -1.9 + u * (y0 < -46.5 ? 8.4 : 7.8) + (cr() - 0.5) * 0.8;
        const a = -PI / 2 + (x + 1.2) * 0.075 + (cr() - 0.5) * 0.16;
        const y = y0 + u * u * 3 + (cr() - 0.5) * 0.7;
        const mid = 1 - 0.42 * Math.exp(-((x + 1.2) ** 2) / 5); // まんなかの わかれめは みじかい
        const l = l0 * mid * (0.85 + cr() * 0.3);
        const g = (k) => `${Math.round(k * 0.95)},${Math.round(k)},${Math.round(k * 1.05)}`;
        const b = [x + Math.cos(a) * l, y + Math.sin(a) * l];
        feather(ctx, [x, y], b, 3.1, lgrad(ctx, x, y, ...b, [`rgba(${g(tone + 40)},0)`, `rgba(${g(tone + 14)},0.95)`, `rgb(${g(tone - 26)})`]), null, { tip: 0.4, base: 1, shaft: `rgba(${g(tone * 0.45)},0.5)` });
      }
    }
    // ろうまく（くちばしの つけねの こい はいいろ）を 顔へ つなぎ、みじかい 細い 毛を かぶせる
    const cere = blob([{ c: [-16.6, -40.4, 2, -16.4, -36, 2.4] }], { k: 1, step: 0.4 });
    shape(ctx, cere, lgrad(ctx, -13.8, 0, -18.4, 0, ['rgba(92,100,110,0)', 'rgba(92,100,110,0.9)', '#59616a']), null);
    const lore = Array.from({ length: 24 }, (_, i) => { const y = -43 + (i * 9.4) / 23; const x = -13.4 - cr() * 0.8; const l = 1.8 + cr() * 1.6; return [[x + 1, y - 0.2], [x - l * 0.5, y + 0.1], [x - l, y + 0.5 + cr() * 0.5]]; });
    strokes(ctx, lore, 'rgba(206,212,218,0.9)', 0.42);
    strokes(ctx, lore.filter((_, i) => i % 4 === 1).map((q) => q.map(([x, y]) => [x + 0.3, y + 0.3])), 'rgba(70,78,88,0.6)', 0.24);
    // 口の 線: 目の 前の はしの 下で ほそく きえる（長く ひくと への字の 口に 見えた）
    shape(ctx, taper(bez([-18.6, -33.7], [-15, -33.7], [-11.8, -32.9], 8), 0.6, 0), '#14171b', null);
    // 目: くらい はいいろがかった ちゃいろ。まゆの ひさしで するどく
    birdEye(ctx, -9.6, -39.4, 2.1, { iris: '#5a4a3c', pupil: 0.55 });
    shape(ctx, [[-15.6, -42, 1], [-12, -43.2], [-8, -42.6], [-4.6, -40.4, 1], [-8, -41.2], [-12, -41.4]], '#8d97a2', 'rgba(40,46,54,0.6)', 0.3);
  },
};

// ---------- アフリカオオコノハズク（いつもの すがた と、からだを ほそく した すがた） ----------
// もと: メンフクロウ（bird17.js）・シマフクロウ（bird15.js）。小さな たまご形の からだに、ほそながい みみの ような 羽を 2本 まっすぐ 立てる。
// 文の 資料: 全長 22〜25cm。あたまは からだと ほぼ 同じ はば。白い かおの 両がわに ふとい 黒い 三日月、目は だいだい色。からだは 白っぽい はいいろ。
// 2まいめは 同じ えだの 上で、高さ 1.5ばい・はば 半分。目を ほそめ、かおの 黒い わくは 2本の たての 線に なる（まっすぐ 立て、かおは 前）。
// 2つの すがたは 同じ 部品（owlBody・owlFace）に ちがう 数を わたして 描く（色と もようが 同じ 1わの 鳥だと わかる ように）
const OWLG = ['#c9ccd0', '#b4b8be', '#979ca4'];
// 黒い ほそい すじ（先の ほそい たての すじ＋ところどころ 短い よこの すじ）
function owlStreaks(ctx, clip, list, seed, k = 1) {
  const r = seeded(seed);
  const v = [];
  const h = [];
  for (const [x, y] of list) {
    const l = (1.8 + r() * r() * 4) * k;
    const x1 = x + (r() - 0.5) * 0.8;
    v.push([[x, y - l, 1], [x + 0.34 * k, y - l * 0.1], [x1, y + l, 1], [x - 0.34 * k, y - l * 0.1]]);
    for (let i = 0; i < 2; i++) if (r() < 0.6) { const q = y - l * 0.5 + i * l * 0.7; h.push([[x - 1.8 - r(), q + 0.5], [x, q], [x + 1.6 + r(), q + 0.6]]); }
  }
  within(ctx, clip, () => { strokes(ctx, h, 'rgba(70,74,82,0.34)', 0.32); fills(ctx, v, '#1d1e22'); });
}
function owlLeg(ctx, x, y0, y, k, seed) {
  grip(ctx, x, y, 0.52 * k, '#a39a94', '#4c4540', [x, y - 5, 2 * k], 'rgba(62,56,56,0.5)');
  const q = hairy([[x - 3.6 * k, y0], [x - 3.2 * k, y - 4], [x - 2 * k, y - 0.2], [x + 2 * k, y - 0.2], [x + 3.2 * k, y - 4], [x + 3.6 * k, y0]], 40, 0.25, seed);
  shape(ctx, q, lgrad(ctx, 0, y0, 0, y, ['#d9dbde', '#f0f0f0']), 'rgba(84,88,96,0.75)', 0.36);
  within(ctx, q, () => furFlow(ctx, q, 22, 2.2, PI / 2, 'rgba(96,100,110,0.5)', seed + 1, 0.28));
}
// つばさ（からだの よこに たたむ）。outer = 外がわの ふち、inner = うちがわ（むねの 羽に かくれる）
function owlWing(ctx, outer, inner, s, prim, spots, seed) {
  const mask = [...outer, ...inner];
  const [, y0] = outer[0];
  const y1 = Math.max(...outer.map((p) => p[1]));
  wingIn(ctx, mask, lgrad(ctx, 0, y0, 0, y1, OWLG), outer, 'rgba(60,64,72,0.9)', () => {
    for (const [ax, ay, bx, by, w] of prim) feather(ctx, [ax, ay], [bx, by], w, '#a9aeb5', 'rgba(58,62,70,0.8)', { tip: 0.6, base: 1, ew: 0.32, fringe: 'rgba(238,240,242,0.55)', bands: [[0.46, 0.52, 'rgba(70,74,84,0.55)'], [0.62, 0.68, 'rgba(70,74,84,0.55)'], [0.78, 0.84, 'rgba(70,74,84,0.55)']] });
    tiles(ctx, [[outer[0][0] - s * 10, y0 - 4], [outer[0][0] + s * 16, y0 - 4], [outer[0][0] + s * 16, y0 + (y1 - y0) * 0.55], [outer[0][0] - s * 10, y0 + (y1 - y0) * 0.55]], 4.8, PI / 2 - s * 0.08, (x, y, i) => ['#bfc3c9', '#aeb3ba', '#c9cdd1'][(i * 5) % 3], 'rgba(92,96,106,0.4)', seed, { w: 0.32, long: 1.5, jitter: 0.5 });
    // かたの 白い 羽の 先。大きさと むきを ふぞろいに し、上の はいいろの 羽が ねもとを おおう
    // （同じ 大きさの 白い 点を たてに ならべると ボタンや ファスナーに 見えた）
    [...spots].reverse().forEach(([x, y, k, a, dark]) => {
      const u = [Math.cos(a), Math.sin(a)];
      const tip = feather(ctx, [x - u[0] * 3 * k, y - u[1] * 3 * k], [x + u[0] * 3 * k, y + u[1] * 3 * k], 3.3 * k, '#fcfcfb', 'rgba(70,74,84,0.55)', { tip: 0.55, base: 1, ew: 0.26 });
      if (dark) stroke(ctx, [tip.f.at(5.3 * k, 1.1 * k), tip.f.at(6 * k, 0), tip.f.at(5.3 * k, -1.1 * k)], '#2a2c32', 0.42);
      feather(ctx, [x - u[0] * 6 * k, y - u[1] * 6 * k], [x - u[0] * 1.1 * k, y - u[1] * 1.1 * k], 4 * k, '#b4b8be', 'rgba(84,88,98,0.5)', { tip: 0.8, base: 1, ew: 0.28 });
    });
  });
}
// みみの ような 羽（羽角）。ほそく 先が とがり、先の 3ぶんの 1 が 黒い。(x, y) = つけね、(tx, ty) = 先、s = 外がわの むき
// 羽は 1まいずつ 外へ すこし そり、先が ばらばらに わかれる。長い 羽は まゆの 上から 立ち、外の 羽ほど みじかい。
// （ほそい たばを まっすぐ のせると、さした つのや ウサギの 耳に、ひろい 三角に まとめると ネコの 耳に 見えた）
function earTuft(ctx, x, y, tx, ty, w, s) {
  for (const [d, k, lw] of [[4.2, 0.3, 0.7], [3.2, 0.48, 0.72], [-1.5, 0.52, 0.7], [2.3, 0.66, 0.74], [-0.8, 0.76, 0.74], [1.3, 0.84, 0.76], [0, 1, 0.8]]) {
    const q = s * d * w * 0.24;
    const a = [x + q * 0.8, y + 5 + Math.max(0, d) * 0.4];
    const b = [x + (tx - x) * k + q * 1.5, y + (ty - y) * k];
    feather(ctx, a, b, w * lw, lgrad(ctx, x, y, tx, ty, ['#c6c9ce', '#bbbfc4', '#a4a8af', '#6d727a', '#1f2024', '#111215', '#101114']), 'rgba(40,42,48,0.75)', { tip: 0.12, base: 1, bend: s * w * -0.16, ew: 0.3, shaft: 'rgba(16,16,20,0.4)' });
  }
}
// りんかくの 内がわを n だんで なだらかに くらく する（だんの さかいが 見えない ように）
function softEdge(ctx, pts, rgb, alpha, wide, n = 10) {
  within(ctx, pts, () => { for (let i = 1; i <= n; i++) shape(ctx, pts, null, `rgba(${rgb},${alpha / (n * 0.64)})`, (wide * 2 * i) / n); });
}
const whiteFacedOwl = {
  group: 'owl', level: 2, similar: ['barnOwl', 'owl', 'snowyOwl'],
  box: [-36, -56, 36, 56],
  draw(ctx) {
    // しっぽ（みじかい。つばさの 先より すこし 下まで）
    tailFan(ctx, [4, 24], 1.52, 30, 6, 4, '#b3b8be', 'rgba(58,62,70,0.85)', { fan: 0.1, tip: 0.85, bands: [[0.6, 0.66, 'rgba(66,70,80,0.6)'], [0.76, 0.82, 'rgba(66,70,80,0.6)'], [0.9, 0.95, 'rgba(66,70,80,0.6)']] });
    perch(ctx, -35, 43.6, 35, 42.2, 2.3, 1.8, 2171);
    owlLeg(ctx, 7.4, 28, 40.6, 1, 2172);
    owlLeg(ctx, -7.6, 28, 41, 1.05, 2174);
    owlWing(ctx, [[-12, -16], [-19.8, -11], [-22.8, 2], [-22.2, 16], [-18.2, 28], [-13.6, 35.6, 1]], [[-10, 28], [-8, 6]], -1, [[-16, 8, -14.6, 35, 5], [-19, 6, -17.6, 28, 5]], [[-17.8, -5, 0.62, 1.9], [-19.8, 0.6, 0.8, 1.8, 1], [-18.6, 6.6, 0.6, 1.72], [-20.2, 12, 0.7, 1.62]], 2176);
    owlWing(ctx, [[8, -18], [18.4, -13], [23.6, 0], [24.4, 14], [21.4, 27], [15.8, 37.4], [12.6, 41, 1]], [[9.4, 34], [7, 20], [6, 4]], 1, [[12, 8, 12.6, 41, 5.4], [15, 6, 15.6, 37, 5.4], [18, 4, 19, 31, 5.4], [21, 2, 22, 25, 5]], [[17, -7.8, 0.72, 1.2], [19.4, -3, 0.9, 1.3, 1], [18.4, 3, 0.64, 1.45], [20.4, 7.2, 0.8, 1.5, 1], [19, 13, 0.64, 1.65]], 2177);
    owlStreaks(ctx, [[8, -18], [18.4, -13], [23.6, 0], [24.4, 14], [21.4, 27], [12.6, 41], [9.4, 34], [6, 4]], [[17, 2], [20, 8], [17.4, 13], [20.6, 17], [17, 22], [16.4, -2.6], [10.4, 7], [19, 26], [13.4, 27]], 2178, 0.9);
    const body = hairy(blob([{ c: [-1.2, -12, 18.4, -1.6, 8, 18.2] }, { e: [-1.4, 14, 16.8, 20] }], { k: 5, step: 0.8 }), 150, 0.35, 2179);
    const side = body.filter(([x, y]) => x > 4 && y > -6 && y < 28).sort((p, q) => p[1] - q[1]);
    for (let i = 1; i <= 5; i++) stroke(ctx, side, 'rgba(40,44,54,0.06)', i * 0.9);
    shape(ctx, body, lgrad(ctx, -12, -8, 12, 32, ['#e6e8ea', '#d9dce0', '#c6cad0', '#b2b8c0']), null);
    within(ctx, body, () => furFlow(ctx, body, 150, 2.8, (x) => PI / 2 - x * 0.012, 'rgba(110,116,128,0.42)', 2180, 0.28));
    owlStreaks(ctx, body, [[-13, 2], [-9.6, 8], [-5.4, 3.4], [-1.4, 9.6], [3, 4], [7.4, 8.6], [11, 2.6], [-14.6, 11], [-11.4, 17], [-6.8, 14.4], [-2.6, 19], [1.8, 15], [6, 18.6], [10.6, 14], [-14, 23], [-8.4, 24.6], [-4, 28], [0.6, 24], [4.6, 27.4], [9, 23.6], [12.8, 20], [-1.2, 1.6], [13.4, 9]], 2181);
    softEdge(ctx, body, '66,66,68', 0.2, 5);
    // わきの 羽を つばさの ふちへ、おなかの すその 羽を ももへ かぶせる（はしが 1本の 線だと よだれかけに 見えた）
    owlHem(ctx, [[-17.4, 13], [-15.6, 22], [-10.6, 30], [-4, 33.6], [2, 33.4], [8, 30], [13, 22.6], [15.4, 14]], [-1.2, 6], 2184);
    owlFace(ctx, {
      seed: 2182, hx: -1, hy: -20, rx: 21, ry: 17, eye: [7.5, -20.4, 4.8, 4.8], face: [16.4, 13.4], frame: 4.6, turn: -1, tufts: [[-7.6, -33, -15.6, -54.6, 3.7], [6, -33.4, 13.6, -52.6, 3.7]], bill: [-17.6, -9.4],
    });
  },
};
// からだの ふちの 羽: line に そって 外がわへ すこし はみ出す みじかい 羽の 先。c = からだの まんなか
function owlHem(ctx, line, c, seed) {
  const r = seeded(seed);
  const tips = [[], []];
  resample(line, 44).forEach(([x, y], i) => {
    const down = Math.atan2(y - c[1], (x - c[0]) * 0.55);
    const a = down * 0.45 + (PI / 2) * 0.55 + (r() - 0.5) * 0.3;
    const l = 2.2 + r() * 2.2;
    const f = frame([x - Math.cos(a) * 2.6, y - Math.sin(a) * 2.6], [x + Math.cos(a) * l, y + Math.sin(a) * l]);
    tips[i % 2].push([[...f.at(0, 0), 1], f.at(f.L * 0.5, -0.8), [...f.at(f.L, 0), 1], f.at(f.L * 0.5, 0.8)]);
  });
  fills(ctx, tips[0], '#bcc0c7');
  fills(ctx, tips[1], '#c8ccd2');
  strokes(ctx, tips.flat().filter((_, i) => i % 2).map((q) => [q[1], q[2]]), 'rgba(96,102,114,0.5)', 0.26);
}
// あたま（りょうほうの すがたで 同じ）。o.eye = [左右への はば, y, 半径 x, 半径 y]、o.face = 白い かおの 半径、o.frame = 黒い 三日月の ふとさ、
// o.turn = かおを すこし 左へ むける ぶん（左右を まったく 同じに すると お面や 着ぐるみに 見える）
function owlFace(ctx, o) {
  const { hx, hy, rx, ry, seed, turn } = o;
  const mx = hx + turn;
  const [ex, ey, erx, ery] = o.eye;
  const [fx, fy] = o.face;
  for (const [i, [x, y, tx, ty, w]] of o.tufts.entries()) earTuft(ctx, x, y, tx, ty, w, i ? 1 : -1);
  const head = hairy(ell(hx, hy, rx, ry, 40).map(([x, y]) => [x, y > hy ? y : y - Math.max(0, 1 - Math.abs(x - hx) / rx) * 0.6]), 120, 0.3, seed);
  shape(ctx, head, lgrad(ctx, hx - 10, hy - ry, hx + 12, hy + ry, OWLG), null);
  // 線は 羽角の つけねと あごの 下では ひかない（ぐるりと かこむと からだに のせた おめんに 見えた）
  const nearTuft = (x, y) => y < hy && o.tufts.some(([tx]) => Math.abs(x - tx) < rx * 0.3);
  edgeRuns(ctx, head, (x, y) => y < hy + ry * 0.62 && !nearTuft(x, y), 'rgba(60,64,72,0.85)', 0.42);
  // 羽角の つけねは ひたいの 羽の 中へ とかす
  within(ctx, head, () => {
    furFlow(ctx, head, 110, 2.6, (x, y) => Math.atan2(y - hy - 6, (x - hx) * 0.8), 'rgba(80,84,94,0.5)', seed + 1, 0.28);
    const r = seeded(seed + 2);
    // ひたいの 黒い すじ: まゆの あいだから てっぺんへ 立ちあがる
    const l = [];
    for (let i = 0; i < 15; i++) { const u = r() * 2 - 1; const x = hx + u * rx * 0.5; const y = hy - ry * (0.72 + r() * 0.22); l.push([[x, y + 2.4, 1], [x + 0.4, y], [x + u * 0.8, y - 2.2, 1], [x - 0.4, y]]); }
    fills(ctx, l, 'rgba(26,27,32,0.8)');
    // 黒い わく: 白い かおの 両がわの ふとい 三日月。上は まゆの 外、下は あごの よこで ほそく きえる
    const oy = hy + ry * 0.06;
    for (const s of [-1, 1]) {
      const arc = (R, T, a0, a1, n) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [hx + s * Math.cos(a) * R, oy + Math.sin(a) * T]; });
      const out = arc(fx + o.frame * (s < 0 ? 0.74 : 1.04), fy + 1.4, -0.98, 1.16, 14);
      const inn = arc(fx - 0.4, fy, 1.24, -1.04, 14);
      const cres = hairy([[...out[0], 1], ...out.slice(1, -1), [...out[13], 1], ...inn], 60, 0.22, seed + 4 + s);
      shape(ctx, cres, '#141417', null);
      const e = seeded(seed + 7 + s);
      strokes(ctx, out.flatMap(([x, y]) => [0, 1].map(() => { const q = e() * 2 - 1; return [[x - s * 0.8, y + q], [x + s * (0.7 + e()), y + q + 0.9]]; })), 'rgba(20,20,23,0.75)', 0.45);
    }
    // 白い かお: 左右 2つの まるい 面が まんなかで つながり、上は まゆの 形に ひたいへ 切れこむ（ハートに しない: あごは まるい）
    const w = [[turn * 0.8, -fy * 0.62], [fx * 0.3, -fy * 0.86], [fx * 0.62, -fy * 0.94], [fx * 0.92, -fy * 0.56], [fx * 1.02, 0], [fx * 0.94, fy * 0.5], [fx * 0.62, fy * 0.9], [fx * 0.28, fy * 1.02], [turn * 0.8, fy * 1.04]];
    const face = [...w.map(([x, y]) => [hx + x, oy + y]), ...w.slice(1, -1).reverse().map(([x, y]) => [hx - x, oy + y])];
    shape(ctx, face, '#ffffff', null);
    within(ctx, face, () => {
      for (const s of [-1, 1]) {
        furFlow(ctx, face, Math.round(fx * 3.6), fx * 0.16, (x, y) => Math.atan2(y - ey, x - hx - s * ex), 'rgba(150,154,164,0.42)', seed + 10 + s, 0.26);
        // 目の まわりの うすい くぼみ
        ctx.fillStyle = rgrad(ctx, hx + s * ex, ey, erx * 1.7, ['rgba(120,124,136,0.4)', 'rgba(140,144,156,0.22)', 'rgba(160,164,174,0)']);
        ctx.fillRect(hx + s * ex - erx * 2, ey - erx * 2, erx * 4, erx * 4);
      }
    });
  });
  // 白い まゆは 羽角の 内がわへ つづく
  const wr = seeded(seed + 30);
  const brow = [];
  for (const [i, [tx, ty]] of o.tufts.entries()) {
    const s = i ? 1 : -1;
    for (let k = 0; k < 16; k++) { const u = wr(); const x0 = hx + s * fx * (0.3 + u * 0.42); const y0 = hy - fy * (0.6 + wr() * 0.2); brow.push([[x0, y0], [(x0 + tx) / 2 + s * 0.4, (y0 + ty) / 2], [tx - s * (1 + wr() * 1.4), ty + 1 - wr() * 4]]); }
  }
  strokes(ctx, brow, 'rgba(250,250,251,0.5)', 0.5);
  // ひたいの はいいろと 黒の すじを 羽角の 下 3ぶんの 1 まで つづける（つけねが 線で 切れると つのを さした ように 見えた）
  const root = o.tufts.flatMap(([tx, ty, ux, uy, w], i) => Array.from({ length: 15 }, (_, j) => {
    const u = wr() * 2 - 1;
    const k = 0.1 + wr() * 0.26;
    const x = tx + u * w * 0.52 + (i ? 0.3 : -0.3) * w * 0.4;
    return [[x - u * 0.6, ty + 4 - wr() * 2, j % 3], [x, ty + (uy - ty) * k * 0.4], [x + (ux - tx) * k - u * 0.5, ty + (uy - ty) * k]];
  }));
  strokes(ctx, root.filter((q) => q[0][2] !== 0).map((q) => [[q[0][0], q[0][1]], q[1], q[2]]), 'rgba(198,202,208,0.9)', 0.6);
  strokes(ctx, root.filter((q) => q[0][2] === 0).map((q) => [[q[0][0], q[0][1]], q[1], q[2]]), 'rgba(36,38,44,0.7)', 0.42);
  // あごの 白い 羽を むねへ ほぐす
  strokes(ctx, Array.from({ length: 46 }, () => { const u = wr() * 2 - 1; const x = hx + u * fx * 0.8; const y = hy + fy * (1.02 - u * u * 0.34) + wr() * 1.4; return [[x, y - 2], [x + u * 0.6, y + 1], [x + u * 1.2, y + 2 + wr() * 1.8]]; }), 'rgba(250,250,251,0.85)', 0.6);
  // 目
  for (const s of [-1, 1]) {
    const x = hx + s * ex + turn * 0.5;
    if (ery > 2) {
      disc(ctx, x, ey, erx + 0.45, '#1b1716');
      disc(ctx, x, ey, erx, rgrad(ctx, x - 1, ey + 1.4, erx * 1.2, ['#ffa63a', '#f5821a', '#d9600c']));
      disc(ctx, x - 0.55, ey - 0.1, erx * 0.5, '#070606');
      disc(ctx, x - erx * 0.42, ey - erx * 0.4, erx * 0.17, 'rgba(255,255,255,0.9)');
      // 上まぶた: 白い 羽が 目の 上を すこし おおう（まんまるの ままだと おどろいた 人形に 見える）
      shape(ctx, [[x - erx - 1.4, ey - erx * 0.5], [x - erx * 0.4, ey - erx * 1.08], [x + erx * 0.5, ey - erx * 1.06], [x + erx + 1.4, ey - erx * 0.4], [x + erx * 0.8, ey - erx * 1.5], [x - erx * 0.8, ey - erx * 1.5]], '#f6f6f7', null);
      stroke(ctx, [[x - erx - 0.6, ey - erx * 0.42], [x - erx * 0.4, ey - erx * 0.98], [x + erx * 0.5, ey - erx * 0.96], [x + erx + 0.6, ey - erx * 0.34]], '#1b1716', 0.8);
    } else {
      // ほそめた 目: 上下の まぶたの 白い 羽が おおい、だいだい色は ほそい すきまだけ。外の はしを すこし 下げて おだやかに
      // （とがった アーモンドの 形で 内がわへ かたむけると、おこった 人の 目に 見えた）
      const at = (u, v) => [x + s * u * erx, ey + 1.25 * u * u + 0.42 * u + v];
      const line = (v, u0, u1) => [-1, -0.5, 0, 0.5, 1].map((u) => at(u0 + ((u + 1) / 2) * (u1 - u0), v));
      shape(ctx, [...line(-2.6, -0.8, 0.8), at(1.24, -0.6), at(1.1, 1), ...line(1.8, -0.7, 0.7).reverse(), at(-1.1, 1), at(-1.2, -0.8)], 'rgba(226,228,232,0.9)', null);
      const slit = [...line(-ery * 0.5, -0.92, 0.92), at(1.02, 0), ...line(ery * 0.5, -0.92, 0.92).reverse(), at(-1.02, 0)];
      shape(ctx, slit, '#ee7d1c', null);
      within(ctx, slit, () => disc(ctx, x - 0.2, ey, erx * 0.34, '#0b0908'));
      stroke(ctx, line(-ery * 0.55, -1.04, 1.08), 'rgba(58,52,52,0.85)', 0.34);
      strokes(ctx, [line(-1.7, -0.8, 0.94), line(1.5, -0.6, 0.7)], 'rgba(120,124,136,0.55)', 0.24);
    }
  }
  // くちばし: うすい あおみの はいいろ。ねもとと 両わきは 白い ひげの ような 羽に うもれる
  const [b0, b1] = o.bill;
  const bl = b1 - b0;
  const bw = bl * 0.2;
  shape(ctx, [[mx - bw, b0], [mx + bw, b0], [mx + bw * 1.1, b0 + bl * 0.45], [mx + bw * 0.4, b1 - 1], [mx - 0.2, b1, 1], [mx - bw * 0.6, b1 - 1.2], [mx - bw * 1.1, b0 + bl * 0.45]], lgrad(ctx, mx, b0, mx, b1, ['#cdd4da', '#a7b0ba', '#6f7883']), '#4a515b', 0.36);
  // ひげの ような 白い 羽: くちばしの つけねから 両わきと 下へ、ほそく そろって ひらく
  const br = seeded(seed + 20);
  const wisk = [];
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) {
    const a = 0.42 + i * 0.09 + br() * 0.05;
    const y = b0 - 0.8 + i * 0.05 * bl;
    const l = bl * (0.42 + br() * 0.16);
    wisk.push([[mx + s * bw * 1.05, y], [mx + s * (bw * 1.1 + Math.sin(a) * l * 0.55), y + Math.cos(a) * l * 0.45], [mx + s * (bw * 1.1 + Math.sin(a) * l), y + Math.cos(a) * l]]);
  }
  // くちばしの 上の はしは ひたいの 白い 羽の 下
  fills(ctx, [[[mx - bw * 0.95, b0 - 0.4], [mx, b0 - 1.8], [mx + bw * 0.95, b0 - 0.4], [mx + bw * 1.2, b0 + bl * 0.26], [mx + bw * 0.5, b0 + bl * 0.12], [mx, b0 + bl * 0.2], [mx - bw * 0.5, b0 + bl * 0.12], [mx - bw * 1.2, b0 + bl * 0.26]]], '#ffffff');
  strokes(ctx, wisk, 'rgba(255,255,255,0.95)', 0.42);
  strokes(ctx, wisk.filter((_, i) => i % 3 === 1).map((q) => q.slice(1)), 'rgba(170,175,186,0.7)', 0.2);
}
// まっすぐな 筒に すると、つぶれた 絵や トーテムポール・ウサギに 見えた。フクロウの からだに 見せる ため、
// かたを いちばん ひろく して 足もとへ ほそめ、てまえ（右）の つばさを むねの 上へ かぶせて はっきり 見せ、かおは 目と 白い 面が 読める 大きさを のこす
const whiteFacedOwlThin = {
  box: [-30, -95, 30, 56],
  draw(ctx) {
    tailFan(ctx, [4, 22], 1.5, 32, 5, 3, '#b3b8be', 'rgba(58,62,70,0.85)', { fan: 0.05, tip: 0.85, bands: [[0.6, 0.66, 'rgba(66,70,80,0.6)'], [0.76, 0.82, 'rgba(66,70,80,0.6)'], [0.9, 0.95, 'rgba(66,70,80,0.6)']] });
    perch(ctx, -29.6, 43.4, 29.6, 42.4, 2.3, 1.8, 2171);
    owlLeg(ctx, 5, 26, 40.6, 0.88, 2192);
    owlLeg(ctx, -5.6, 26, 41, 0.92, 2194);
    owlWing(ctx, [[-7, -47], [-14.6, -41], [-17.2, -26], [-15.8, -6], [-11.8, 14], [-7.6, 28, 1]], [[-4, 18], [-3, -20]], -1, [[-9, 0, -8.4, 27, 4], [-12, -4, -11, 17, 4]], [], 2196);
    const body = hairy(blob([{ c: [-1, -45, 12.6, -1.4, -28, 14.2] }, { c: [-1.4, -28, 14.2, -1, 4, 11] }, { c: [-1, 4, 10.6, -0.6, 25, 6.6] }], { k: 4, step: 0.8 }), 150, 0.25, 2199);
    shape(ctx, body, lgrad(ctx, -10, -20, 10, 12, ['#e6e8ea', '#d9dce0', '#c6cad0', '#b2b8c0']), null);
    within(ctx, body, () => furFlow(ctx, body, 130, 3.4, PI / 2, 'rgba(110,116,128,0.42)', 2200, 0.28));
    // すじは 長く のびて、かれえだの 木の はだの ように 見える
    owlStreaks(ctx, body, [[-7.6, -36], [-3, -33], [2.4, -37], [-10, -28], [-5.4, -23], [0, -26], [4, -20], [-9.4, -15], [-3, -12], [1.6, -13], [-7.6, -3], [-3.6, 1], [0.8, -3], [-7, 9], [-2, 11], [2.4, 9], [-4, 20], [0.6, 22], [4, 18]], 2201, 1.35);
    softEdge(ctx, body, '66,66,68', 0.2, 3.4);
    owlHem(ctx, [[-10, 12], [-8, 21], [-4.6, 28.6], [-0.6, 31.2], [3.4, 29], [6.4, 22]], [-0.8, -10], 2204);
    // てまえの つばさ: むねの 羽より あとに 描き、前の ふちを ななめに 見せる（かたから しっぽの つけねまで）
    const outer = [[5, -49], [15, -42.6], [18.8, -28], [18, -8], [14.4, 12], [10.4, 29], [7.6, 37, 1]];
    const lead = [[7.4, 30], [7, 16], [6.4, 0], [6, -16], [5.6, -30], [3.4, -40]];
    for (const w of [2.8, 1.6]) stroke(ctx, lead.map(([x, y]) => [x - 0.6, y]), 'rgba(40,44,54,0.12)', w);
    owlWing(ctx, outer, lead, 1, [[8.4, 2, 7.8, 36.6, 4.4], [10.4, -2, 10, 30, 4.4], [12.6, -6, 12.8, 21, 4.4], [14.6, -10, 15, 12, 4.2]], [[9.6, -33.6, 0.78, 1.2], [12.6, -28.6, 1, 1.3, 1], [11.4, -21.6, 0.7, 1.45], [13.9, -16.6, 0.95, 1.45, 1], [12.4, -9.4, 0.8, 1.6], [13.8, -3.4, 0.62, 1.6, 1]], 2197);
    owlStreaks(ctx, [...outer, ...lead], [[8.4, -26], [9.6, -13], [9, -3], [11.4, 4], [8.6, 9], [12, 13], [9.8, 21]], 2198, 1);
    // 前の ふち: 羽の 先が ふぞろいに むねへ かさなる
    const er = seeded(2203);
    const hem = resample(lead, 70).map(([x, y]) => { const l = 1.4 + er() * 2.4; const q = x + (er() - 0.6) * 1.9; return [[q + 0.35, y - l], [q, y], [q + 0.1, y + l]]; });
    strokes(ctx, hem.filter((_, i) => i % 3), 'rgba(196,200,206,0.95)', 0.7);
    strokes(ctx, hem.filter((_, i) => i % 3 === 0), 'rgba(84,88,98,0.7)', 0.32);
    owlFace(ctx, {
      seed: 2202, hx: -0.8, hy: -55, rx: 14, ry: 16.4, eye: [5.5, -56.4, 3.7, 1.95], face: [11, 13], frame: 3.4, turn: -0.8, tufts: [[-6, -67, -12.6, -91.6, 3.1], [4.8, -67.4, 11, -89.8, 3.1]], bill: [-52.6, -44.6],
    });
  },
};

// ---------- キンケイ（オス。えりの 羽を 前へ ひろげて メスに 見せる ところ。左むき） ----------
// もと: キジ・ヤマドリ（bird6.js）。たたんだ すがたの かげは キジと 同じに なるので、えりを ひろげた すがたを 1まいめに する。
// 文の 資料: 全長 100cm くらいで 半分 いじょうが しっぽ。えりは 先の 四角い だいだい色の 羽で、黒っぽい 帯が 弧に ならぶ。
// ひろげた えりは かおの 下まで かくす ことも あるが、絵では くちばしと かおを 上に 出す（かくすと くちばしの ない 鳥に 見えた）。せなかの 上は みどり、こしは きんいろ、むねと おなかは まっか、
// しっぽは ちゃいろに こまかい 黒い 点の もよう（しまでは ない）。目は うすい きいろ、くちばしと あしは くすんだ きいろ
const SCARLET = ['#ea3f2a', '#d92a1c', '#b01a14'];
const CAPE = '#f08a1c';
const CAPE_BAR = '#152036';
const GP_BODY = [
  { e: [0, 3, 22, 13.4, 0.04] },
  { c: [-13, 3, 11.4, 2, 5, 13] },
  { c: [12, 1, 11, 26, -3, 4] },
];
// しっぽ: spine = 上の ふちの 芯。ちゃいろの 地に、うすい 羽の じくと、すじに そった みじかい 黒い 点を のせる
// （黒い 地に ちゃいろの 点を ならべると、小さい 絵で ヒョウがらの 黒い 葉っぱに 見えた）
function gpTail(ctx, spine, seed) {
  const n = 80;
  const mid = resample(spine, n);
  const at = (t, v) => {
    const i = Math.min(n - 1, Math.max(0, Math.round(t * (n - 1))));
    const a = mid[Math.max(0, i - 1)];
    const b = mid[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [mid[i][0] - ((b[1] - a[1]) / l) * v, mid[i][1] + ((b[0] - a[0]) / l) * v];
  };
  // つけねから 先まで ずっと ほそく なり、ほそい 先で おわる
  // つけねは こしと 同じ ふとさから はじめる（ほそい つけねを 羽の 下へ さすと、べつの ヘビがらの 部品を つないだ ように 見えた）
  const wide = (t) => (t < 0.3 ? 4.3 + 1.2 * (1 - t / 0.3) ** 1.5 : 4.3 * (1 - ((t - 0.3) / 0.7) ** 1.25 * 0.93));
  // もよう: じくから ななめ 先へ ながれる 羽の すじに そって、みじかい 黒い 点を ふぞろいに ちらす
  // （弧を 1だんずつ ずらして つなぐと うろこに なり、しっぽが ヘビや トカゲに 見えた）
  const net = (list, L, half, off) => {
    const r = seeded(seed + 9 + Math.round(off * 3));
    for (let t = 0.03; t < L; t += 0.0125) {
      const w = half(t);
      for (const q of [-1, 1]) {
        for (let u = 0.7 + r() * 0.7; u < w - 0.3; u += 1.15 + r() * 0.5) {
          if (r() < 0.16) continue;
          const k = 0.3 + r() * 0.35;
          const e = t + u * 0.0062 + (r() - 0.5) * 0.003;
          list.push([at(e - 0.0025, off + q * (u - k)), at(e, off + q * u), at(e + 0.0035, off + q * (u + k))]);
        }
      }
    }
  };
  const lines = (list, col, w) => {
    ctx.beginPath();
    for (const [a, b, c] of list) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); }
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  // 下に かさなる みじかい 羽 2まい（先だけ すこし はなれる）
  for (const [L, off, col] of [[0.5, 6.4, '#94602f'], [0.68, 5, '#a06a36'], [0.9, 2.6, '#ac743c']]) {
    const half = (t) => 2.6 * (1 - (t / L) ** 3 * 0.9);
    const o = (t) => off * (t / L) ** 0.7;
    const up = [];
    const dn = [];
    for (let i = 0; i <= 20; i++) { const t = (i / 20) * L; up.push(at(t, o(t) - half(t))); dn.push(at(t, o(t) + half(t))); }
    shape(ctx, [...up, [...at(L + 0.02, off), 1], ...dn.reverse()], col, 'rgba(60,34,14,0.8)', 0.36);
    const l = [];
    const r = seeded(seed + 30 + off);
    for (let t = 0.1; t < L * 0.96; t += 0.014) { const v = o(t) + half(t) * (0.1 + r() * 0.7); l.push([at(t, v - 0.5), at(t + 0.012, v), at(t, v + 0.5)]); }
    lines(l, 'rgba(48,26,10,0.7)', 0.4);
  }
  const up = [];
  const dn = [];
  for (let i = 0; i <= 34; i++) { const t = i / 34; up.push(at(t, -wide(t))); dn.push(at(t, wide(t))); }
  const main = [...up, ...dn.reverse()];
  shape(ctx, main, lgrad(ctx, 40, -14, 44, 0, ['#cc9152', '#b87c42', '#96602e']), null);
  const list = [];
  net(list, 0.985, wide, 0);
  within(ctx, main, () => {
    // 羽の すじ（じくから ななめ 先へ）と、ふちの ほつれ
    const barb = [];
    for (let t = 0.04; t < 0.97; t += 0.011) for (const q of [-1, 1]) { const w = wide(t); barb.push([at(t, q * 0.4), at(t + w * 0.0035, q * w * 0.5), at(t + w * 0.0085, q * w * 1.02)]); }
    lines(barb, 'rgba(236,188,126,0.5)', 0.26);
    lines(list, 'rgba(44,24,10,0.88)', 0.62);
  });
  // つけねの 羽: 金と 赤ちゃの とがった 羽が 黒い 点の 上へ ながく かぶさり、色も もようも だんだん しっぽに かわる
  const jr = seeded(seed + 50);
  const cov = [[], [], []];
  within(ctx, main, () => {
    for (let i = 0; i < 30; i++) {
      const v = (jr() * 2 - 1) * 5;
      const t = 0.02 + jr() * 0.1;
      const l = 0.07 + jr() * 0.08;
      cov[i % 3].push([[...at(t, v), 1], at(t + l * 0.4, v * 0.96 - 0.9), [...at(t + l, v * 0.86), 1], at(t + l * 0.4, v * 0.96 + 0.9)]);
    }
    cov.forEach((l, i) => fills(ctx, l, ['rgba(196,120,44,0.95)', 'rgba(226,150,42,0.9)', 'rgba(178,98,38,0.9)'][i]));
  });
  // 羽の じく: うすい 色の 1本の 線。羽の かさなりだと わかる めじるし
  const quill = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 0.98].map((t) => at(t, 0));
  stroke(ctx, quill, 'rgba(70,38,14,0.75)', 1);
  stroke(ctx, quill, '#e6bd84', 0.5);
  shape(ctx, main, null, 'rgba(70,38,14,0.9)', 0.42);
  // しっぽの つけねの よこの ほそながい まっかな 羽
  for (const [t, v, l] of [[0.0, 4.6, 0.25], [0.02, 2.6, 0.2], [0.0, -4, 0.18]]) {
    feather(ctx, at(t, v * 0.5), at(t + l, v * 1.5), 2.8, '#d8301e', 'rgba(110,14,8,0.8)', { tip: 0.2, base: 1, ew: 0.32, shaft: 'rgba(255,170,130,0.5)' });
  }
}
// あし: おなかから つづく まっかな 羽の ももと すねが かかとの すぐ 上まで おおい、はだかなのは ふしょと ゆびだけ
// （すねまで きいろい はだかに すると、人の あしや ロボットの あしに 見えた）
function gpLeg(ctx, hip, heel, foot, toes, k, seed) {
  const f = k ? '#d2ac54' : '#ae8a42';
  const edge = '#6a4c18';
  thickFoot(ctx, foot[0], foot[1], toes, 1.7, f, edge, { hook: 1, reach: 1.3, claw: '#3a2c1c' });
  oneLeg(ctx, [[heel[0] - 0.6, heel[1] - 3, 1.4], [...heel, 1.55], [...foot, 1.2]], f, edge, { rings: 7, line: 'rgba(96,66,20,0.5)' });
  const [hx, hy, w] = hip;
  const [x, y] = heel;
  const q = hairy([[hx - w / 2, hy], [hx - w * 0.46, hy + 6], [(hx + x) / 2 - w * 0.3 + 0.6, (hy + y) / 2 + 3], [x - 2.6, y - 3], [x - 1.7, y - 0.4], [x + 1.5, y - 1], [x + 2.4, y - 3.6], [(hx + x) / 2 + w * 0.36, (hy + y) / 2 + 1.4], [hx + w * 0.54, hy + 4], [hx + w / 2, hy]], 50, 0.3, seed);
  shape(ctx, q, lgrad(ctx, hx, hy + 4, x, y, k ? ['#d42a1c', '#c8321e', '#b4502c'] : ['#b01e14', '#a82a1a', '#944024']), 'rgba(96,14,8,0.7)', 0.4);
  within(ctx, q, () => {
    const a = Math.atan2(y - hy, x - hx);
    furFlow(ctx, q, 36, 3, a, 'rgba(255,150,110,0.4)', seed + 1, 0.36);
    furFlow(ctx, q, 30, 3, a, 'rgba(90,10,6,0.4)', seed + 2, 0.34);
  });
}
// からだ（りょうほうの すがたで 同じ）: まっかな むね・おなか、みどりの せなかの 上、きんいろの こし、ちゃいろの つばさ
function gpBody(ctx, parts, seed) {
  const body = hairy(blob(parts, { k: 5, step: 0.8 }), 150, 0.35, seed);
  shape(ctx, body, lgrad(ctx, -14, -10, 4, 18, SCARLET), null);
  within(ctx, body, () => {
    tiles(ctx, [[-30, -4], [-6, 3], [20, 5], [30, 2], [30, 20], [-26, 20]], 5.8, (x, y) => 0.5 + (y - 4) * 0.03, (x, y, i) => ['#e23624', '#d42a1c', '#ea4a30'][(i * 5) % 3], 'rgba(255,150,110,0.35)', seed + 1, { w: 0.32, long: 1.6, jitter: 0.5 });
    // こし: きんいろの 毛の ような 羽
    shape(ctx, [[2, -16], [18, -14], [40, -8], [40, 1], [26, 1.4], [14, -1], [4, -5]], lgrad(ctx, 4, -10, 34, 0, ['#f0b820', '#f7cc34', '#e8a81c']), null);
    furFlow(ctx, [[2, -16], [18, -14], [40, -8], [40, 1], [26, 1.4], [14, -1], [4, -5]], 130, 4.4, 0.2, 'rgba(178,104,10,0.6)', seed + 2, 0.4);
    // せなかの 上: みどりに ひかる うろこ（ふちは 黒）
    tiles(ctx, [[-14, -20], [2, -20], [7, -8], [5, -3], [-6, -1], [-14, -4]], 4.4, 0.45, (x, y, i) => (i % 2 ? '#1f7a4c' : '#2c8c58'), '#0d2a1c', seed + 3, { w: 0.8, long: 1.1, jitter: 0.3 });
  });
  volume(ctx, body, { dark: 0.1, wide: 3.4, light: 0.06 });
  edgeRuns(ctx, body, (x, y) => y > -3.6 && !(x > 24) && !(y > 11 && x > -13 && x < 15), 'rgba(96,14,8,0.85)', 0.42);
  // つばさ: くり色と ちゃいろ。かたの うしろに こい あおの ところ。せなかと わきの 羽を ふちに かぶせる
  const up = [[-8, -4.4], [2, -6], [12, -4.6], [22, -0.6], [28.4, 4, 1]];
  const low = [[20, 6.6], [8, 7.4], [-3, 5.4], [-9, 1.6]];
  wingIn(ctx, [...up, ...low], '#8a4a24', [[12, -4.6], [22, -0.6], [28.4, 4, 1], ...low.slice(0, 2)], 'rgba(48,20,8,0.75)', () => {
    for (let i = 0; i < 5; i++) feather(ctx, [-2, 5 - i * 1.6], [28 - i * 2.2, 4.6 - i * 1.1], 3.6, i % 2 ? '#6e4426' : '#7e5230', 'rgba(36,18,8,0.8)', { tip: 0.6, base: 1, fringe: 'rgba(214,166,112,0.6)', fringeW: 0.35, bands: [[0.5, 0.56, 'rgba(206,160,106,0.5)'], [0.68, 0.74, 'rgba(206,160,106,0.5)'], [0.86, 0.91, 'rgba(206,160,106,0.5)']] });
    for (let i = 0; i < 4; i++) feather(ctx, [-2, -4 + i * 1.6], [15 - i * 1.4, -2.6 + i * 1.7], 4, i % 2 ? '#1f3668' : '#27457e', 'rgba(8,16,40,0.8)', { tip: 0.8, base: 1, shaft: 'rgba(150,180,236,0.45)' });
    tiles(ctx, [[-12, -8], [2, -8], [4, 0], [0, 8], [-10, 6]], 4, 0.25, (x, y, i) => (i % 2 ? '#a4552a' : '#8f4722'), 'rgba(230,170,120,0.45)', seed + 4, { w: 0.32, long: 1.3, jitter: 0.4, edge: 'rgba(60,24,8,0.5)' });
  });
  // せなかの 羽を つばさの 上の ふちへ、わきの 赤い 羽を 下の ふちへ かぶせる（ふちが 線で まるごと 見えると はりつけた 板に 見えた）
  within(ctx, body, () => {
    furFlow(ctx, [[4, -8], [14, -6.4], [24, -2], [30, 1], [26, 1.6], [14, -2.4], [4, -4.6]], 60, 4.6, 0.36, '#f0b926', seed + 6, 0.9, 0.3);
    furFlow(ctx, [[4, -8], [14, -6.4], [24, -2], [30, 1], [26, 1.6], [14, -2.4], [4, -4.6]], 22, 4.6, 0.36, 'rgba(160,92,10,0.7)', seed + 7, 0.34, 0.3);
    tiles(ctx, [[-14, 1], [-8, 4.4], [-2, 7], [8, 8.8], [18, 8.2], [18, 10.6], [6, 12], [-14, 9]], 4.2, 0.3, (x, y, i) => ['#e23624', '#d42a1c', '#ea4a30'][(i * 5) % 3], 'rgba(255,150,110,0.35)', seed + 5, { w: 0.32, long: 1.6, jitter: 0.5 });
  });
  // こしの きんいろの 羽: 先の とがった ふぞろいな たばが しっぽの つけねへ かぶさる（まるく とじると バナナや とうもろこしに 見えた）
  const gr = seeded(seed + 8);
  const golds = [[], [], []];
  for (let i = 0; i < 27; i++) {
    const v = gr();
    const x = 11 + gr() * 9;
    const y = -9.4 + v * 8.6 + (x - 11) * 0.12;
    const l = 8 + gr() * 8 + (1 - Math.abs(v - 0.5) * 2) * 2;
    const b = [x + l, y + l * (0.1 + v * 0.06) + 0.8];
    const m = [x + l * 0.4, y + 0.2];
    golds[i % 3].push([[x, y, 1], [m[0], m[1] - 1.1], [b[0] - l * 0.2, b[1] - 1], [...b, 1], [b[0] - l * 0.26, b[1] + 0.3], [m[0], m[1] + 1.2]]);
  }
  golds.forEach((list, i) => { fills(ctx, list, ['#e6a51c', '#f3c22c', '#fbd648'][i]); strokes(ctx, list.map((q) => [q[0], [q[1][0], q[1][1] + 1.1], q[3]]), 'rgba(160,92,10,0.55)', 0.26); });
  return body;
}
// きんいろの かんむり: ひたいから 後ろへ ながれる 絹糸の たば。pts = 形、dir = 毛の むき
function gpCrest(ctx, pts, dir, seed) {
  shape(ctx, pts, lgrad(ctx, pts[0][0], pts[0][1], pts[4][0], pts[4][1], ['#ffdc4a', '#fcc92e', '#f2ae1e', '#e07a1c']), 'rgba(150,90,8,0.85)', 0.4);
  furFlow(ctx, pts, 90, 5, dir, 'rgba(176,104,8,0.75)', seed, 0.34, 0.16);
  furFlow(ctx, pts, 40, 5, dir, 'rgba(255,244,176,0.85)', seed + 1, 0.4, 0.16);
}
const gpEye = (ctx, x, y) => birdEye(ctx, x, y, 1.55, { iris: '#fbe98a', pupil: 0.34, rim: 'rgba(60,36,8,0.95)' });
// ひろげた えり: くびの よこ C から 前へ ひろがる 半円。黒っぽい 帯は まんなかから 同じ わりあいの ところに 引くので、
// どの 羽でも つながって 1本の 弧に なる（羽ごとに 長さの ちがう 帯を かくと、うしろで だんだんに ずれて 見えた）
function gpFan(ctx, body, C) {
  // うしろは かんむりばねの 下（くびの うしろ）から、前は くちばしの すぐ 下まで。うしろを せなかの 高さで とめると、
  // 上の ふちが まっすぐ 切れた 丸い 板に あたまを のせた ように 見えた
  const N = 32;
  const a0 = -1.16;
  const da = 4.6 / N; // 前の はしは くちばしの 下で とめる（かおと くちばしまで かくすと、くちばしの ない 鳥や しまの 大きな くちばしに 見えた）
  const r = seeded(2215);
  const P = (a, q) => [C[0] + Math.cos(a) * q, C[1] + Math.sin(a) * q];
  const rays = Array.from({ length: N }, (_, i) => {
    const a = a0 + (i + 0.5) * da;
    const t = Math.max(0, Math.min(1, (a + 0.5) / 2));
    // はしの 羽は みじかく（まっすぐ 切った 扇に しない）。前の 下が いちばん 長い
    const end = [0.6, 0.74, 0.85, 0.93, 0.98][N - 1 - i] ?? [0.8, 0.9, 0.96][i] ?? 1;
    return { a, R: (11.6 + 14.4 * t * t * (3 - 2 * t) + (r() - 0.5) * 1.1) * end };
  });
  const rim = (k) => rays.flatMap(({ a, R }) => [P(a - da * 0.42, R - 0.7 + k), P(a, R + k), P(a + da * 0.42, R - 0.7 + k)]);
  // えりが からだへ おとす かげ
  within(ctx, body, () => { for (const k of [0.8, 1.7, 2.6]) shape(ctx, [C, ...rim(k)], 'rgba(60,8,4,0.12)', null); });
  shape(ctx, [[C[0], C[1], 1], ...rim(0)], rgrad(ctx, C[0], C[1], 24, ['#eda23c', '#f6b030', '#f59c22', '#f28c1a', '#ea7a14']), null);
  // 羽 1まいおきに すこし こく（かさなり）
  fills(ctx, rays.filter((_, i) => i % 2).map(({ a, R }) => [P(a, 4), P(a - da * 0.48, R * 0.6), P(a - da * 0.5, R - 0.8), P(a, R), P(a + da * 0.5, R - 0.8), P(a + da * 0.48, R * 0.6)]), 'rgba(206,84,8,0.2)');
  const bars = [];
  for (const { a, R } of rays) for (const [p, q] of [[0.4, 0.435], [0.55, 0.605], [0.715, 0.785], [0.885, 0.955]]) {
    if (R < 14 && p < 0.7) continue; // うしろの みじかい 羽は 帯を 2本に へらす（つめこむと 黒い しみに 見えた）
    const j = (r() - 0.5) * 0.012;
    const [u, v] = [(p + j) * R, (q + j) * R];
    const h = da * 0.52;
    bars.push([[...P(a - h, u - 0.2), 1], P(a, u + 0.2), [...P(a + h, u - 0.2), 1], [...P(a + h, v - 0.3), 1], P(a, v + 0.25), [...P(a - h, v - 0.3), 1]]);
  }
  fills(ctx, bars, CAPE_BAR);
  strokes(ctx, rays.slice(1).map(({ a, R }) => [P(a - da / 2, R * 0.36), P(a - da / 2 + 0.01, R * 0.7), P(a - da / 2, R - 0.6)]), 'rgba(140,60,6,0.55)', 0.28);
  // ふち: せなかがわの みじかい 羽は 線を ひかず、かたの 羽へ とかす
  stroke(ctx, rim(0).slice(30), 'rgba(120,54,6,0.8)', 0.4);
}
const goldenPheasant = {
  group: 'pheasant', level: 3, similar: ['pheasant', 'peacock', 'copperPheasant'],
  box: [-40, -36, 128, 38],
  draw(ctx) {
    shadowAt(ctx, -1, 35.6, 20, 1.2);
    gpTail(ctx, [[20, -0.6], [40, -7.6], [62, -10], [84, -5.4], [106, 4], [127, 16.6]], 2211);
    gpLeg(ctx, [8, 7, 13], [13.6, 23.4], [10.4, 33.4], [[13.4, 34.2], [4.4, 34.6], [2.6, 33.8]], 0, 2230);
    gpLeg(ctx, [-6, 7, 14], [-0.4, 24], [-5, 34.4], [[-1.6, 35.4], [-10.4, 35.8], [-12.8, 35]], 1, 2233);
    const body = gpBody(ctx, GP_BODY, 2213);
    // くちばし: えりの 上の ふちから 前へ 出す（からだの むきと「かお」が すぐ わかる）
    beak(ctx, [[-25, -28], [-29.2, -27.8], [-31.8, -26.2], [-32.8, -24, 1], [-30.4, -24.4], [-25, -24]], [[-25, -24.2], [-30.4, -24.4], [-29.6, -23.2], [-25, -22.4]], '#d9b45a', '#c39c46', '#6a4c18', { nostril: [-29, -26.3, 0.6, 0.4] });
    // くびと まるい あたま。えりより 先に 描き、くびは えりの 羽が おおう（あとから のせると かおが シールに 見えた）
    const neck = hairy(blob([{ c: [-10, -8, 8, -15, -15.6, 7.8] }, { e: [-21, -25, 6.6, 6] }], { k: 4, step: 0.5 }), 90, 0.2, 2212);
    shape(ctx, neck, lgrad(ctx, -28, -26, -8, -10, ['#df9152', '#d8843e', '#eb9c36', '#f0a030']), null);
    edgeRuns(ctx, neck, (x, y) => x < -20, 'rgba(100,46,16,0.75)', 0.4);
    const C = [-14.4, -16.4];
    gpFan(ctx, body, C);
    // えりの つけね: かおの うす茶から だいだいへ、ほそい 毛を 放射に ながして さかいを けす
    const near = blob([{ e: [-14, -15, 9.4, 8] }, { e: [-16.8, -20, 5, 5] }], { k: 4, step: 0.6 });
    const out = (x, y) => Math.atan2(y + 27, x + 18);
    furFlow(ctx, near, 130, 3.6, out, 'rgba(228,136,50,0.85)', 2216, 0.5, 0.3);
    furFlow(ctx, near, 80, 3.4, out, 'rgba(250,184,70,0.8)', 2220, 0.42, 0.3);
    furFlow(ctx, near, 60, 3, out, 'rgba(140,62,16,0.5)', 2217, 0.26, 0.3);
    gpEye(ctx, -22.8, -26);
    gpCrest(ctx, [[-28.2, -26.6], [-27.8, -30.6], [-24, -33.8], [-17, -34.4], [-9.4, -31], [-2.4, -22.4, 1], [-8.4, -23.6], [-14, -25.4], [-19.2, -28.6], [-24.4, -29.2]], (x) => 0.1 + (x + 20) * 0.035, 2218);
  },
};

// ---------- キンケイ 2まいめ（いつもの すがた。えりを たたんで あるく オス） ----------
// たたんだ えり: 耳の うしろから くびの うしろを つたい、せなかへ ねかせる。すじは くびを まく 弧で、羽ごとに すこしずつ ずらす
// （まっすぐ そろえ、うしろを かどで おわらせると、しまの 頭巾を かぶったように 見えた）
function gpFolded(ctx) {
  const top = resample([[-24.4, -37], [-17.4, -29.4], [-12, -20], [-5, -12.6], [4, -9.2], [12, -7.6]], 41);
  const bot = resample([[-27.4, -28.4], [-26.6, -21.6], [-23, -13.6], [-17, -6], [-10.6, 0], [-5, 3.4]], 41);
  const pt = (u, v) => {
    const q = Math.min(39.99, Math.max(0, u * 40));
    const i = Math.floor(q);
    const on = (l, c) => l[i][c] + (l[i + 1][c] - l[i][c]) * (q - i);
    return [0, 1].map((c) => on(top, c) + (on(bot, c) - on(top, c)) * v);
  };
  const r = seeded(2227);
  const S = [[0, 0.8], [0.13, 0.9], [0.27, 0.97], [0.42, 1], [0.57, 0.97], [0.72, 0.91], [0.86, 0.84]];
  // 下の 羽から 上の 羽へ かさねる
  const wid = 0.155;
  const vane = ([v, e]) => {
    const L = [];
    const R = [];
    for (let i = 0; i <= 9; i++) { const u = (i / 9) * (e - 0.03); L.push(pt(u, v)); R.push(pt(u, Math.min(1, v + wid))); }
    return [...L, pt(e, v + wid * 0.5), ...R.reverse()];
  };
  const g = lgrad(ctx, -26, -34, 2, -6, ['#f2a838', '#f6a428', '#f29420', '#ec8216']);
  for (let i = S.length - 1; i >= 0; i--) {
    const [v, e] = S[i];
    const q = vane(S[i]);
    shape(ctx, q, g, 'rgba(140,60,6,0.6)', 0.3);
    if (i % 2) shape(ctx, q, 'rgba(206,84,8,0.16)', null);
    const bars = [];
    const off = (r() - 0.5) * 0.022;
    for (let k = 0; k < 9; k++) {
      const u = 0.12 + k * 0.1 + off + (r() - 0.5) * 0.012 + 0.05 * (1 - (2 * v - 0.86) ** 2);
      if (u > e - 0.02) break;
      const h = 0.03 + k * 0.0012;
      // さいごの 帯は 羽の 先の 手前。すこしずつ ふとく
      const line = (uu, b) => [pt(uu - b, v + 0.004), pt(uu, v + wid * 0.5), pt(uu - b, Math.min(1, v + wid - 0.004))];
      const p = line(u, 0.012);
      const s = line(u + h, 0.014).reverse();
      bars.push([[...p[0], 1], p[1], [...p[2], 1], [...s[0], 1], s[1], [...s[2], 1]]);
    }
    within(ctx, q, () => fills(ctx, bars, CAPE_BAR));
  }
  // くびの つけねは うす茶の 羽に とかす
  strokes(ctx, Array.from({ length: 40 }, () => { const v = r(); const u = r() * 0.12; return [pt(u, v), pt(u + 0.09, v), pt(u + 0.15, v)]; }), 'rgba(232,146,54,0.85)', 0.55);
}
const goldenPheasantWalk = {
  box: [-41, -45, 128, 40],
  draw(ctx) {
    shadowAt(ctx, 0, 37.4, 22, 1.2);
    gpTail(ctx, [[20, -2], [40, -5.6], [62, -5], [84, 0.6], [106, 9], [127, 19.4]], 2221);
    gpLeg(ctx, [6, 7, 13], [14.4, 23.6], [14.6, 34.6], [[17.8, 35.6], [8.6, 36], [6.6, 35.2]], 0, 2236);
    gpLeg(ctx, [-5, 7, 14], [-2.4, 24.4], [-9.4, 35.8], [[-5.8, 36.8], [-15, 37.4], [-17.4, 36.6]], 1, 2239);
    beak(ctx, [[-31, -36.2], [-34.4, -35.8], [-36.8, -34.2], [-37.6, -32.4, 1], [-35.4, -32.7], [-31, -32.4]], [[-31, -32.6], [-35.4, -32.7], [-34.6, -31.7], [-31, -31]], '#d9b45a', '#c39c46', '#6a4c18', { nostril: [-34, -34.4, 0.6, 0.4] });
    const front = gpBody(ctx, [...GP_BODY, { c: [-14, 0, 11, -21, -14, 8.4] }], 2223);
    const neck = hairy(blob([{ c: [-20, -12, 8.4, -24.6, -26, 5.8] }, { e: [-26.6, -33, 6.6, 6] }], { k: 3, step: 0.5 }), 90, 0.2, 2224);
    shape(ctx, neck, lgrad(ctx, -30, -34, -18, -14, ['#df9152', '#cd7a3e', '#d0562c']), null);
    within(ctx, neck, () => furFlow(ctx, neck, 70, 2.4, 1.2, 'rgba(120,56,16,0.45)', 2225, 0.28));
    edgeRuns(ctx, neck, (x, y) => x < -20 && y < -14, 'rgba(100,46,16,0.8)', 0.42);
    // むねの 赤を のどの 下へ かぶせる（くびとの さかいを 羽で とかす）
    within(ctx, front, () => tiles(ctx, [[-31, -19], [-24, -21], [-14, -10], [-14, 2], [-30, 0]], 4.4, 1.1, (x, y, i) => ['#e23624', '#d42a1c', '#ea4a30'][(i * 5) % 3], 'rgba(255,150,110,0.35)', 2226, { w: 0.32, long: 1.5, jitter: 0.5 }));
    gpFolded(ctx);
    // かおは 赤みの うす茶。えりは 目の うしろから はじまる
    const face = [[-32.4, -31], [-32.6, -35.6], [-29, -38.6], [-23.6, -37.6], [-22.4, -33], [-24, -28.6], [-27, -25.4], [-29.4, -27.6]];
    shape(ctx, face, lgrad(ctx, -32, -37, -23, -28, ['#e59a5e', '#d08044', '#d98a3c']), null);
    furFlow(ctx, face, 44, 2.2, 0.9, 'rgba(120,56,16,0.5)', 2229, 0.26);
    gpEye(ctx, -28.2, -34.6);
    gpCrest(ctx, [[-34, -35.4], [-33.4, -39.4], [-29.4, -42.6], [-22.6, -42.8], [-15.4, -38], [-10.4, -29, 1], [-15.6, -31.6], [-20.4, -33.8], [-24.8, -37.4], [-30, -38.2]], (x) => 0.1 + (x + 30) * 0.05, 2228);
  },
};

// ---------- ホロホロチョウ（いそいで あるく すがた。左むき） ----------
// もと: シチメンチョウの あるく すがた（bird17.js）の くびと あし。からだは せなかの まんなかが いちばん 高い ボールに し、しっぽは 下へ さげる。
// 文の 資料: 全長 53〜58cm。あたまは とても 小さい（からだの 7ぶんの 1）。あしは 立った 高さの 3ぶんの 1 で じょうぶ。
// 色: こい はいいろに 白い 水玉。かおと くびの 上は はだかで あお、あたまの 上に 黄みの ちゃいろの かたい つの、あごの ひだの 先は 赤
// さいごの 2つが くびの つけね: からだから 羽の 円すいが 立ちあがり、はだかの あおい くびへ ほそく なる
// （からだを まるく とじて その 中へ くびを さすと、クッションに つきさした 棒の あたまに 見えた）
const GUINEA_BODY = [
  { e: [5, -7, 29, 22.6, 0.1] },
  { c: [-15.4, -3, 15.6, 2, 2, 17] },
  { c: [18, -2, 17, 34, 10, 6.4] },
  { c: [16, 6, 11.6, 33, 15.4, 4.6] },
  { c: [-14, -16, 10.6, -20, -23.6, 6.6] },
  { c: [-20, -23.6, 6.4, -25.4, -32, 3.9] },
];
function guineaLeg(ctx, joints, toes, fill, edge) {
  const [ax, ay] = joints[joints.length - 1];
  thickFoot(ctx, ax, ay, toes, 2.3, fill, edge, { hook: 1.2, reach: 1.7, claw: '#23201e', line: 'rgba(16,18,22,0.4)' });
  oneLeg(ctx, joints, fill, edge, { rings: 8, line: 'rgba(16,18,22,0.45)' });
}
// もも: からだと 同じ はいいろの 羽。水玉も つづける
function guineaThigh(ctx, pts, seed, dark) {
  const q = hairy(pts, 60, 0.35, seed);
  shape(ctx, q, dark ? '#30343c' : lgrad(ctx, -8, 8, 6, 28, ['#4c515c', '#343841']), 'rgba(14,16,20,0.8)', 0.4);
  within(ctx, q, () => furFlow(ctx, q, 40, 3, 1.4, 'rgba(150,158,172,0.3)', seed + 1, 0.3));
}
const guineafowl = {
  group: 'guineafowl', level: 2, similar: ['wildTurkey', 'chicken', 'quail'],
  box: [-46, -58, 48, 56],
  draw(ctx) {
    const ink = '#15171c';
    shadowAt(ctx, -1, 53.6, 26, 1.5);
    // むこうの あし: 前へ 1歩 ふみだす ところ。ゆびは 前へ のばして ひらく（下へ たらすと、力の ない あしに 見えた）
    guineaLeg(ctx, [[-4, 14, 4], [-9.4, 28, 2.1], [-19.4, 43.6, 1.5]], [[-14.6, 46.8], [-28.4, 43.6], [-28.6, 46.6], [-25.4, 48.6]], '#3d4047', ink);
    guineaThigh(ctx, [[-10, 8], [-13, 18], [-12, 25], [-9.4, 28.6], [-5.6, 26], [0, 18], [2, 8]], 2131, true);
    // しっぽ: みじかい。せなかの まるい 線が そのまま つづいて 下へ たれる（先の まるい 羽を すこし まげて かさねる）
    for (const [ax, ay, bx, by] of [[25, 9, 35.4, 22.8], [28, 7, 38.8, 24], [29, 6, 41.6, 23], [30, 4, 44, 20.2], [31, 1, 45.4, 16.6]]) {
      const B = feather(ctx, [ax, ay], [bx, by], 7, lgrad(ctx, ax, ay, bx, by, ['#2b2e36', '#3c414b']), ink, { tip: 0.9, base: 1, ew: 0.4, bend: -1.5 });
      dots(ctx, [0.62, 0.8, 0.93].map((t, i) => B.f.at(B.f.L * t, (i % 2 ? 1.4 : -1.5) - 0.6)), 0.8, '#eef1f4');
    }
    // てまえの あし（体重を のせて うしろへ けりだす）
    guineaLeg(ctx, [[5, 12, 4.4], [12, 31, 2.3], [6, 50.4, 1.7]], [[11, 52], [-1.8, 53], [-3.4, 51.6]], '#50545d', ink);
    // くびと あたま（からだより 先に。ねもとは くびの 羽の 下へ）
    const neck = blob([{ c: [-21, -23, 4.4, -26, -32.6, 3.4] }, { c: [-26, -32.6, 3.4, -30.4, -42, 3] }, { e: [-33.4, -46, 5.6, 4.6, 0.12] }], { k: 2.6, step: 0.5 });
    // つの（casque）: ほねの でっぱり。うしろへ すこし ねる
    // 高さは あたまの 6わり くらい。ねもとは あたまの てっぺん ぜんぶに ひろがり、前の ふちは へこみ、先は まるく うしろへ ねる
    // （高く とがった 円すいに すると かみの ぼうしに、同じ ふとさで 立てると かぶった ぼうしに 見えた）。
    // くちばしの つけねから ひくい すじで はじまり、うしろへ そって 高くなる 三角の ひれの 形
    const casque = [[-38.8, -47.2], [-36.6, -49.4], [-34, -50.8], [-31.8, -52.8], [-30, -55.4], [-28.2, -57.4], [-26.4, -57.6], [-25.8, -56.2], [-26.5, -53.8], [-27, -51], [-26.9, -48.4], [-28.2, -45.4], [-33, -45]];
    shape(ctx, casque, lgrad(ctx, -36, -54, -27, -50, ['#cdae7a', '#b89562', '#8f6e46']), '#5a4020', 0.4);
    within(ctx, casque, () => {
      strokes(ctx, [[[-35, -49.2], [-32.4, -51], [-30, -54]], [[-32.4, -48.8], [-30.4, -51.2], [-28.4, -55]], [[-29.6, -48.6], [-28.6, -51.4], [-27.2, -55]]], 'rgba(74,48,18,0.4)', 0.4);
      dots(ctx, [[-33.8, -50.2], [-31.8, -52.8], [-30.4, -50.4], [-29.8, -55.4], [-28.4, -50.8], [-35.6, -48.6]], 0.34, 'rgba(74,48,18,0.4)');
    });
    // くちばし: みじかく ふとい。ねもとは 赤み
    beak(ctx, [[-36, -48.6], [-39.6, -47.8], [-42.4, -45.6], [-43.4, -43, 1], [-41, -43.6], [-36, -43.8]], [[-36, -44], [-41, -43.6], [-41.4, -42.6], [-39, -41.8], [-36, -42]], lgrad(ctx, -36, -46, -43, -44, ['#c8553c', '#cf8a58', '#d9b88a']), '#b98a62', '#4a2c18', { nostril: [-39.2, -46, 0.7, 0.4], ew: 0.32 });
    shape(ctx, neck, lgrad(ctx, -34, -46, -20, -26, ['#a9d3ea', '#74b2dc', '#4a86c0']), null);
    within(ctx, neck, () => {
      // ほおは 白っぽい 水色、目の まわりから くびの うしろは こい あお
      ctx.fillStyle = rgrad(ctx, -34.6, -43.6, 4.6, ['rgba(236,246,250,0.95)', 'rgba(220,238,247,0.6)', 'rgba(200,228,242,0)']);
      ctx.fillRect(-42, -52, 16, 16);
      shape(ctx, [[-31, -52], [-26, -48], [-25.6, -40], [-22, -30], [-25, -30], [-29, -41], [-30.4, -47]], 'rgba(44,92,152,0.4)', null);
      strokes(ctx, [[[-32, -39.6], [-29.6, -38.8], [-27, -39.4]], [[-31, -36.6], [-28.6, -35.8], [-25.6, -36.4]], [[-29.8, -33.6], [-27.2, -32.8], [-24, -33.4]]], 'rgba(30,70,124,0.4)', 0.4);
    });
    volume(ctx, neck, { dark: 0.1, wide: 1.6, light: 0.1 });
    // つのの ねもとでは はだの 線を ひかず、つのの 色を ひたいへ ぼかす（線で 分けると かぶった ぼうしに 見えた）
    edgeRuns(ctx, neck, (x, y) => !(y < -46.4 && x > -38 && x < -27.6), '#244a74', 0.42);
    within(ctx, neck, () => {
      ctx.fillStyle = lgrad(ctx, -32.6, -51.4, -33.4, -47.8, ['rgba(160,124,76,0.95)', 'rgba(170,140,96,0.55)', 'rgba(170,150,120,0)']);
      ctx.fillRect(-39, -53, 12, 6);
    });
    // あごの ひだ: あおい はだ、先だけ 赤
    const wattle = [[-38.2, -43.6], [-38.8, -41.4], [-38.6, -38.4], [-37, -36.4], [-35.4, -37.4], [-34.6, -40], [-33.2, -42.4], [-34.6, -43.8]];
    shape(ctx, wattle, lgrad(ctx, -36, -43, -36.8, -37, ['#9ccbe6', '#7fb4da', '#a98bb0', '#d0483c', '#c8362c']), 'rgba(70,50,90,0.75)', 0.32);
    // くびの うしろの くろい 毛の ような 羽
    const nr = seeded(2133);
    strokes(ctx, Array.from({ length: 34 }, () => { const t = nr(); const x = -28.6 + t * 5.6 - nr() * 1.6; const y = -44 + t * 17; const l = 1.6 + nr() * 1.8; return [[x, y], [x + l * 0.55, y + l * 0.55], [x + l * 0.75 + nr() * 0.4, y + l * 1.1]]; }), 'rgba(24,26,34,0.85)', 0.28);
    birdEye(ctx, -33, -46.8, 1.35, { iris: '#4a2c18', pupil: 0.6 });
    // からだ
    const body = hairy(blob(GUINEA_BODY, { k: 6, step: 0.9 }), 170, 0.4, 2134, (x, y) => y < -14 && x > -10);
    guineaThigh(ctx, [[-2, 6], [-2.6, 16], [1.6, 24], [8.6, 29.4], [12.4, 30], [14, 25], [15.4, 16], [14, 6]], 2135, false);
    dots(ctx, [[1.6, 21.6], [6.4, 20.6], [10.8, 22], [6.6, 25], [10.8, 26.4]], 1.05, '#eef1f4');
    shape(ctx, body, lgrad(ctx, -14, -30, 14, 20, ['#646a77', '#4a4f5a', '#363a43', '#2a2d34']), null);
    within(ctx, body, () => {
      // 羽 1まいずつの 先に 白い まるが 1つ。列は せなかの まるみに そって 前から うしろへ ながれる（たて よこに そろえると さいころに 見える）
      // つばさの 下の ふち: 水玉が つながって 白い すじに 見える 風切羽。ねもとは からだの 羽の 色に とかす（線で かこむと はりつけた 板に 見えた）
      // 点は 前では まるく、うしろの ふちへ いくほど 長く なる（同じ 長さの 線を ならべると くしを のせた ように 見えた）
      const wr = seeded(2139);
      const run = [[], [], []];
      for (const [a, c, b] of [[[1, 6.6], [18, 13.4], [35, 14.6]], [[2, 3], [18, 9.4], [33.6, 10.8]], [[5, 0], [18, 5.4], [31.6, 6.6]]]) {
        const edge = bez(a, c, b, 24);
        stroke(ctx, edge.slice(9), 'rgba(12,14,18,0.55)', 0.4);
        for (let u = 0.26; u < 0.98; u += 0.074 + 0.012 * wr()) {
          const q = u * 23;
          const i = Math.min(22, Math.floor(q));
          const x = edge[i][0] + (edge[i + 1][0] - edge[i][0]) * (q - i);
          const y = edge[i][1] + (edge[i + 1][1] - edge[i][1]) * (q - i) - 1.9 + (wr() - 0.5) * 0.4;
          const l = 0.02 + Math.max(0, u - 0.4) * 4.2 * (0.8 + wr() * 0.4);
          const t = 0.95 + (wr() - 0.5) * 0.4;
          run[u < 0.45 ? 0 : u < 0.7 ? 1 : 2].push([[x - Math.cos(t) * l * 0.5, y - Math.sin(t) * l * 0.5], [x + Math.cos(t) * l * 0.5, y + Math.sin(t) * l * 0.5]]);
        }
      }
      run.forEach((list, i) => strokes(ctx, list, 'rgba(240,243,246,0.95)', [2.1, 1.5, 1.05][i]));
      const dr = seeded(2136);
      const lobes = [];
      const spots = [];
      for (let row = 0; row < 9; row++) {
        const t = (row + 0.5) / 9;
        for (let i = 0; i < 17; i++) {
          const x = -27 + (i + (row % 2) * 0.5) * 4.7 + (dr() - 0.5) * 0.9;
          const top = -29.6 + ((x - 3) ** 2) * 0.0155 + Math.max(0, x - 22) * 0.35;
          const bot = 19.6 - ((x + 1) ** 2) * 0.0085;
          const y = top + (bot - top) * t + (dr() - 0.5) * 0.9;
          if (bot - top < 10 || (x > 25 && y > -3) || (x < -9 && y < -17.4 - (x + 9) * 0.55)) continue;
          // うしろは はばが せまいので、近すぎる 点は とばす（かさなると よごれに 見えた）。つばさの 白い すじの ところも あける
          if (spots.some(([px, py]) => Math.hypot(px - x, py - y) < 4) || (x > 5 && x < 36 && y > -4.4 + x * 0.24 && y < 9 + x * 0.2)) continue;
          const a = 0.3 + (x + 5) * 0.012 + (t - 0.5) * 0.3;
          const c = Math.cos(a);
          const sn = Math.sin(a);
          lobes.push([[x - c * 1.6 + sn * 2.6, y - sn * 1.6 - c * 2.6], [x + c * 1.6 + sn * 2, y + sn * 1.6 - c * 2], [x + c * 2.6, y + sn * 2.6], [x + c * 1.6 - sn * 2, y + sn * 1.6 + c * 2], [x - c * 1.6 - sn * 2.6, y - sn * 1.6 + c * 2.6]]);
          spots.push([x, y, 1.05 + t * 0.5 + (dr() - 0.5) * 0.16]);
        }
      }
      strokes(ctx, lobes, 'rgba(14,16,20,0.42)', 0.42);
      // 水玉の あいだの こまかい うすい てん（本物は とても こまかい もよう。とおくからは はいいろに 見える）
      sprinkle(ctx, body, 340, 0.24, 'rgba(206,212,222,0.4)', 2137);
      dots(ctx, spots, 1.2, '#f4f6f8');
    });
    // くびの つけねの えりまき: 水玉は なく、こい はいいろに とても ほそい よこの すじ
    within(ctx, body, () => {
      furFlow(ctx, [[-32, -38], [-18, -36], [-8, -22], [-14, -12], [-30, -14]], 90, 3, 1, 'rgba(18,20,26,0.55)', 2138, 0.5);
      const br = seeded(2140);
      strokes(ctx, Array.from({ length: 44 }, () => { const t = br(); const x = -26.4 + t * 11 + (br() - 0.5) * 8 * (0.4 + t); const y = -31 + t * 14 + (br() - 0.5) * 2; return [[x - 1.2, y + 0.4], [x, y + 0.7], [x + 1.2, y]]; }), 'rgba(170,178,192,0.3)', 0.26);
    });
    volume(ctx, body, { dark: 0.13, wide: 5, light: 0.08 });
    // くびの はだとの さかいは 線を ひかず、先の とがった こい 羽を ふぞろいに かぶせる
    edgeRuns(ctx, body, (x, y) => !(y > 14 && x > -4 && x < 14) && !(x > 24 && y > 2) && !(y < -29 && x < -18), ink, 0.5);
    const fr = seeded(2141);
    fills(ctx, Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      const x = -30 + t * 8.4;
      const y = -33.6 + Math.abs(t - 0.45) * 5 + fr() * 1.6;
      const l = 2.2 + fr() * 2.6;
      return [[x - 0.7, y + 1.8], [x - 0.6 - l * 0.2 + (t - 0.5) * 0.8, y - l * 0.75, 1], [x + 0.8, y + 1.6], [x + 0.2, y + 3.4]];
    }), '#474c57');
    furFlow(ctx, [[-31, -35.6], [-21.6, -34.6], [-14, -24], [-27, -24]], 60, 2.6, 1, 'rgba(24,27,33,0.6)', 2142, 0.42);
    // しっぽの つけねへ からだの 水玉の 羽を かぶせる（からだの はしを 1本の 線で とじると ふたを した ように 見えた）
    // ねもとは からだの 色に とかし、まるい 先だけに 線を ひく
    for (const [x, y, a, l, w] of [[24, 13, 0.5, 10, 5], [31.4, 11, 0.86, 9.6, 5.4], [33.6, 6.4, 0.98, 10, 5.4], [33.4, 0.6, 1.08, 10, 5.4], [28, 11.4, 0.66, 9.6, 5.4], [29.6, 5.4, 0.86, 10.4, 5.6], [30, -2, 1.04, 9.6, 5.4], [25.6, 6.6, 0.7, 9.6, 5.4]]) {
      const B = blade([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], w, { tip: 0.8, base: 1 });
      shape(ctx, B.pts, lgrad(ctx, ...B.f.at(l * 0.2, 0), ...B.f.at(l, 0), ['rgba(46,50,58,0)', '#3a3e48', '#474c57']), null);
      stroke(ctx, [B.f.at(l * 0.62, w * 0.5), ...B.dn.slice(0, 2).reverse(), B.f.at(l, 0), ...B.up.slice(3), B.f.at(l * 0.62, -w * 0.5)].slice(0, 7), 'rgba(12,14,18,0.6)', 0.38);
      dots(ctx, [B.f.at(l * 0.74, 0.2)], 1.3, '#f0f3f6');
    }
  },
};

// ---------- チョウゲンボウ（オス。かぜに むかって そらの おなじ ところに とまる。左むき） ----------
// もと: ハヤブサ（bird10.js）・とぶ チュウヒ（bird14.js）。チュウヒは まよこから ヨシの 上を とぶので、こちらは うしろ よこの すこし 上から 見て、
// せなか・ひろげた しっぽ・りょうほうの つばさの 上がわを ぜんぶ 見せる。まわりには なにも 描かない。
// 文の 資料: 全長 33〜39cm・つばさを ひろげると 約 70cm。しっぽは 全長の 半分 ちかい。つばさは ほそながく とがる。あたまは 小さく まるい。
// 色（オス）: あたまと しっぽは あおみの はいいろ、しっぽの 先に 黒い 帯 1本と 白い ふち、せなかと つばさの 内がわは 赤ちゃに 黒い 点、外がわは 黒っぽい
const RUST = ['#c9713a', '#b9602c', '#d07c45'];
const KINK = '#2a1a12';
// 赤ちゃの 羽の 黒い 点（やじりの 形）。x, y = 先の いち、a = 羽の むき、k = 大きさ
const arrowMark = (x, y, a, k) => {
  const c = Math.cos(a);
  const sn = Math.sin(a);
  const P = (u, v, q) => [x + (c * u - sn * v) * k, y + (sn * u + c * v) * k, q];
  return [P(1.25, 0, 1), P(0.1, 0.85), P(-0.7, 0.42), P(-1.9, 0, 1), P(-0.7, -0.42), P(0.1, -0.85)];
};
// ひろげた つばさ（上がわ）。S = かた、W = つばさの かど（手くび）、tips = 初列の 先が ならぶ 線（つばさの 先 → 内がわ）、R = からだ がわの うしろの はし。
// 羽は 外の ものから 描き、内がわの 羽を 上に かさねる。
// 前の ふち（front）は かた → 手くびの ゆるい まがり → いちばん 外の 羽の 先まで 1本の 線に し、羽は ぜんぶ その うしろに 切りとる
// （前の ふちを 赤ちゃの 棒で のせ、黒い 羽を その 前へ 出すと、手くびで おれて べつの つばさを さした ように 見えた）
const mixC = (p, q, t) => `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * Math.max(0, Math.min(1, t)))).join(',')})`;
function openWing(ctx, S, W, tips, R, seed) {
  const r = seeded(seed);
  const J = tips[tips.length - 1];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const add = (p, u, k) => [p[0] + u[0] * k, p[1] + u[1] * k];
  const line = resample(tips, 10);
  const tip = line[0];
  const back = unit(W, J);
  const side = Math.sign((tip[0] - W[0]) * back[1] - (tip[1] - W[1]) * back[0]);
  const front = resample([S, add(mix(S, W, 0.55), back, -1.2), add(W, back, -0.4), add(mix(W, tip, 0.5), back, -0.9), tip], 41);
  const out = unit(front[37], tip);
  // 切りとる 形は 前の ふちだけ ぴったり、うしろは 羽の 先より 4 だけ 外
  const mask = [...front.map((q) => [q[0], q[1], 1]), [...add(tip, out, 0.6), 1], ...line.slice(1).map((q) => [...add(q, unit(W, q), 4), 1]), [...add(add(R, unit(S, R), 5), unit(J, R), 5), 1], [...add(S, unit(W, S), 6), 1]];
  within(ctx, mask, () => {
    // 初列かざきり: つけねは 手（手くび → 先の 4ぶんの 1）に そって ならぶ。外の 羽ほど 前の ふちと 同じ むき
    const hand = (i) => mix(mix(W, tip, 0.27 * (1 - i / 9)), J, 0.05 + i * 0.008);
    for (let i = 0; i < 10; i++) {
      const f = feather(ctx, hand(i), line[i], 6.6 + i * 0.16, i % 2 ? '#3d3029' : '#463830', '#1c130e', { tip: 0.34 + i * 0.035, base: 1, bend: side * (1.6 - i * 0.14), shaft: 'rgba(16,10,6,0.55)', ew: 0.4 });
      if (i > 3) strokes(ctx, [0.42, 0.55, 0.68].map((t) => [f.f.at(f.f.L * t, 0), f.f.at(f.f.L * (t + 0.02), side * 2.2)]), 'rgba(200,140,96,0.5)', 0.8);
    }
    // 次列かざきり: 手くびから からだまで。内がわほど 赤ちゃ
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const a = mix(mix(W, S, 0.02 + t * 0.92), mix(J, R, t), 0.2);
      const b = add(mix(J, R, t), unit(a, mix(J, R, t)), (r() - 0.3) * 1.4);
      feather(ctx, a, b, 6.2, i > 6 ? '#a95a2c' : i % 2 ? '#4c372b' : '#574033', '#20140e', { tip: 0.8, base: 1, fringe: 'rgba(214,160,120,0.6)', fringeW: 0.35, ew: 0.36, bands: [[0.55, 0.64, i > 6 ? 'rgba(42,26,18,0.7)' : 'rgba(176,104,62,0.7)'], [0.76, 0.85, i > 6 ? 'rgba(42,26,18,0.7)' : 'rgba(176,104,62,0.7)']] });
    }
    // 初列おおい羽（黒っぽい）: 手に そって、長さの 4わりまで
    for (let i = 0; i < 8; i++) {
      const a = mix(mix(W, tip, 0.2 * (1 - i / 7)), J, 0.06);
      feather(ctx, a, mix(a, line[Math.min(9, i + 1)], 0.42 - i * 0.012), 5, i % 2 ? '#3a2b23' : '#45352c', '#1a110c', { tip: 0.7, base: 1, ew: 0.3 });
    }
    // 内がわの おおい羽: 赤ちゃの 3れつ。先に 黒い やじりの 点
    const marks = [];
    for (const [d0, d1, n, w] of [[0.1, 0.62, 9, 5.2], [0.04, 0.42, 9, 5], [0, 0.26, 8, 5]]) {
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const bot = mix(J, R, t);
        const top = mix(W, S, t * 0.98);
        const a = mix(top, bot, d0);
        const b0 = mix(top, bot, d1 + (r() - 0.5) * 0.05);
        const b = i ? b0 : add(b0, unit(W, line[4]), 2);
        feather(ctx, a, b, w, i === 0 ? '#6e4430' : i === 1 ? '#9a5731' : RUST[(i * 5 + n) % 3], 'rgba(92,44,18,0.6)', { tip: 0.85, base: 1, ew: 0.3 });
        if (t > 0.08 && r() < 0.62) marks.push(arrowMark(...mix(a, b, 0.7 + r() * 0.12), Math.atan2(b[1] - a[1], b[0] - a[0]), 0.7 + r() * 0.4));
      }
    }
    fills(ctx, marks, KINK);
    // 小さな つばさ（小翼羽）: 手くびから ふちに そって ねる みじかい 黒い 羽 3まい
    for (const [k, l, d] of [[0, 7, 4.4], [1, 9, 3], [2, 11, 1.6]]) {
      const a = add(front[19 + k], back, d);
      feather(ctx, a, add(add(a, unit(W, tip), l), back, -d * 0.35), 2.8, k % 2 ? '#3f2f27' : '#352720', '#170f0a', { tip: 0.4, base: 1, ew: 0.28 });
    }
    // 前の ふちの 小さな おおい羽 2れつ: ふちに そって かさなり、手くびを こえる あいだに 赤ちゃから こげちゃへ かわる
    for (const [d, w, from] of [[3.4, 4.4, 27], [0.9, 4.2, 30]]) {
      for (let k = from; k >= 0; k -= 1.35) {
        const i = Math.round(k);
        const q = add(front[i], back, d + (r() - 0.5) * 0.7);
        const u = unit(front[i], front[i + 1]);
        const t = (i - 17) / 9 + (r() - 0.5) * 0.12;
        const g = 0.62 + r() * 0.16;
        feather(ctx, add(q, u, -1.6), add(add(q, u, 3.8), back, 3.6 * g), w * 1.08 * (1 - Math.max(0, i - 20) * 0.035), mixC([[197, 108, 54], [185, 96, 44], [207, 122, 68]][(i * 7) % 3], [62, 46, 38], t), t > 0.5 ? 'rgba(24,14,10,0.6)' : 'rgba(100,48,20,0.5)', { tip: 0.85, base: 1, ew: 0.26 });
      }
    }
  });
  stroke(ctx, front, lgrad(ctx, ...S, ...tip, ['rgba(120,60,28,0.2)', 'rgba(104,52,24,0.9)', '#2a1a12', '#1a110c']), 0.5);
}
// あたま（1まいめと 2まいめで 同じ）。(x, y) = あたまの まんなか、a = かたむき。くちばしは からだより 先に よぶ
function kestrelBill(ctx, H) {
  beak(ctx, H.P([[-4.4, -2.2], [-7, -2], [-9.4, -0.6], [-10.4, 1.8], [-10, 3.8, 1], [-8.8, 2], [-7, 1.5], [-4.4, 1.6]]), H.P([[-4.4, 1.4], [-7, 1.5], [-8.6, 2.2], [-7, 3.2], [-4.4, 3.2]]), lgrad(ctx, ...H.p(-5, 0), ...H.p(-10.4, 1), ['#f2cd4a', '#e6c662', '#7f8c9a', '#39424c']), '#8a95a0', '#2a2f36', { nostril: [...H.p(-6.4, -0.4), 0.5, 0.42], ew: 0.3 });
}
// くびの うしろの はいいろを 赤ちゃの せなかへ とかす: とても ほそい 羽の すじを、はばの ある 帯の 中に ばらばらに ちらす
// （そろった みじかい 線を 1れつに ならべると、たれた ペンキや ぬいめに 見えた）
function napeFringe(ctx, pts, seed, dir = 1.2) {
  const r = seeded(seed);
  const l = [[], [], []];
  resample(pts, 130).forEach(([x, y], i) => {
    const q = r();
    const a = dir + (r() - 0.5) * 0.6;
    const c = Math.cos(a);
    const n = Math.sin(a);
    const o = -2.4 + q * 2.6;
    const k = 1.4 + r() * 2;
    l[i % 3].push([[x + c * o, y + n * o], [x + c * (o + k * 0.5) + 0.1, y + n * (o + k * 0.5)], [x + c * (o + k), y + n * (o + k)]]);
  });
  strokes(ctx, l[0], '#8294aa', 0.5);
  strokes(ctx, l[1], '#8c9caf', 0.36);
  strokes(ctx, l[2], 'rgba(104,120,142,0.8)', 0.24);
}
function kestrelFace(ctx, H, head) {
  within(ctx, head, () => {
    // クリーム色は あごと のど、ひげの もようの 前の ほそい ところだけ。ひげの うしろの ほおは うすい あおみの はいいろで、あたまの 色へ とかす
    // （ほおまで クリーム色の 面に すると よだれかけに 見えた）。ひげは ハヤブサより ほそく うすい くさび形 1つ
    // せなかがわから 見る 1まいめ（H.chin）は あごの ところだけに し、くびの はいいろへ 先ぼそりに きえる（つばさの つけねで 四角く 切れて 見えた）
    shape(ctx, H.P(H.chin ? [[-9.4, 1.4], [-5, 1.5], [-3.5, 3], [-3.4, 5.4], [-3.1, 7.4], [-3.6, 9.6, 1], [-9.4, 9]] : [[-9.4, 1.4], [-5, 1.5], [-3.4, 3], [-3, 6], [-1.4, 8.4], [1.4, 13], [-9.4, 13]]), '#f2e2c6', null);
    furFlow(ctx, H.P([[-6, -8], [5, -8], [9, 0], [5, 4], [-3, 2]]), 60, 2, (x, y) => H.a + 0.5 + (y - H.p(0, 0)[1]) * 0.05, 'rgba(70,84,102,0.5)', 2151, 0.26);
    const ear = H.P([[-1.8, 1.2], [1.6, 0.4], [4.4, 2.2], [4.6, 5.4], [2, 7.6], [-0.8, 7.6], [-2.4, 5]]);
    shape(ctx, ear, '#a3b0be', null);
    const r = seeded(2152);
    const soft = [[], []];
    for (let i = 0; i < 110; i++) {
      const a = r() * PI * 2;
      const k = 0.7 + r() * 0.42;
      const u = 1.2 + Math.cos(a) * 3.5 * k;
      const v = 4 + Math.sin(a) * 3.8 * k;
      soft[k > 0.9 ? 1 : 0].push(H.P([[u - 0.9, v - 0.5], [u + 0.2, v], [u + 1.1, v + 0.7]]));
    }
    strokes(ctx, soft[0], '#b0bbc7', 0.26);
    strokes(ctx, soft[1], '#97a6b8', 0.34);
    shape(ctx, H.P([[-4.7, 0.4], [-1.7, 0.6], [-1.5, 2.6], [-2.1, 4.4], [-2.7, 5.8, 1], [-3, 5], [-3.5, 6.2, 1], [-3.8, 4.8], [-4.4, 5, 1], [-4.5, 2.6]]), '#59636f', null);
  });
  birdEye(ctx, ...H.p(-2.6, -0.8), 1.55 * (H.k ?? 1), { iris: '#24160e', pupil: 0.6, ring: { color: '#f0c93c', w: 0.6, edge: 'rgba(110,80,10,0.8)' } });
}
const kestrel = {
  group: 'falcon', level: 2, similar: ['peregrine', 'kite', 'goshawk'],
  box: [-68, -62, 64, 48],
  draw(ctx) {
    // あたまは からだの わりに 小さく（k = 0.88。大きいと ハヤブサや ワシの 子に 見えた）
    const h0 = spin(-21, -28.6, -0.2);
    const k = 0.88;
    // くびは せなかの じくの まっすぐ 先に おく（あたまだけ まっすぐ 立てると、ねじれた くびに べつの あたまを のせた ように 見えた）
    const at = (x, y) => [x * k - 21, y * k - 28.6];
    const H = { a: -0.2, k, chin: true, p: (x, y) => h0.p(...at(x, y)), P: (pts) => h0.P(pts.map(([x, y, q]) => (q ? [...at(x, y), q] : at(x, y)))) };
    // しっぽ: いっぱいに ひらいて 下へ むける。外の 羽から 描いて まんなかを 上に。
    // まんなかの 羽は せなかの じくの まっすぐ 先に おく（おれまがると、べつの 紙の 扇を つけた ように 見えた）
    const n = 11;
    for (let k = 0; k < n; k++) {
      const j = k % 2 ? n - 1 - (k >> 1) : k >> 1;
      const t = (j / (n - 1)) * 2 - 1;
      const a = 0.95 + t * 0.62;
      const l = 43 - t * t * 4.6;
      const b0 = [7.4 - Math.sin(0.95) * t * 6.2, 5 + Math.cos(0.95) * t * 6.2]; // つけねは こしの はばの まま（1点に あつめると、さした 扇に 見えた）
      feather(ctx, b0, [b0[0] + Math.cos(a) * l, b0[1] + Math.sin(a) * l], 10.4, j % 2 ? '#8b9cb0' : '#97a7ba', 'rgba(48,60,76,0.85)', { tip: 0.86, base: 0.7, bands: [[0.79 + (j % 3) * 0.006, 0.945, '#1b1d22'], [0.945, 1.1, '#f6f6f4']], shaft: 'rgba(48,60,76,0.3)', ew: 0.3 });
    }
    // 足は 描かない: せなかがわから 見ると おなかの 羽に かくれる（ゆびだけ 出すと、こしの よこに はずれて ついて 見えた。足は 2まいめで 見せる）
    // つばさ: むこう（右）→ てまえ（左）。どちらも つけねを かたの 羽の 下へ ふかく 入れる
    openWing(ctx, [-3, -12], [23, -33], [[60, -58], [57, -40], [47, -22], [34, -11]], [9, 5], 2152);
    // からだと あたま（ひとつづき）
    const body = hairy(blob([
      { e: [-21, -28.4, 5.6, 5.4] }, { c: [-19.4, -25, 5.4, -11, -13, 8.4] }, { c: [-11, -13, 8.8, 0, -1, 9.8] }, { c: [0, -1, 9.8, 12, 11, 7.4] },
    ], { k: 3.4, step: 0.6 }), 150, 0.25, 2153);
    // おなかがわ（左下）: クリーム色に 黒い すじ
    shape(ctx, body, lgrad(ctx, -20, -14, 6, 14, ['#f6ead2', '#efdcba', '#dfc396']), null);
    within(ctx, body, () => {
      const r = seeded(2154);
      const l = [];
      for (let i = 0; i < 26; i++) { const t = r(); const x = -20 + t * 24 + r() * 5; const y = -14 + t * 26; l.push([[x, y], [x + 1.4, y + 1.6]]); }
      strokes(ctx, l, 'rgba(52,34,24,0.85)', 0.75);
    });
    edgeRuns(ctx, body, () => true, 'rgba(70,40,22,0.75)', 0.42);
    openWing(ctx, [-11, -8], [-39, -25.4], [[-66.4, -53.6], [-64, -35.6], [-54.6, -17], [-41, -3.4]], [-4, 9.4], 2155);
    // せなか: 赤ちゃの 羽が りょうほうの かたを こえて つばさの つけねへ かぶさる（ここを 線で 切ると つばさが はなれて 見える）
    // からだの うえがわは さきに 赤ちゃで ぬる（せなかの 羽の すきまから おなかの クリーム色が のぞくと、あなに 見えた）
    within(ctx, body, () => shape(ctx, [[-10, -27, 1], [22, -27, 1], [22, 22, 1], [-14, 22, 1], [-14, -4, 1]], '#b9602c', null));
    within(ctx, body, () => shape(ctx, [[22, -8, 1], [22, 22, 1], [-8, 22, 1]], '#93a3b6', null));
    const mantle = [[-14, -20], [-8, -19], [-1, -15], [6, -10], [10, -3], [13, 5], [13, 10], [9, 13], [4, 11], [-3, 9], [-10, 4], [-16, -1], [-20.6, -8.6], [-19.6, -14]];
    shape(ctx, mantle, lgrad(ctx, -12, -16, 10, 10, ['#cf7a42', '#bf662f', '#a9551f']), null);
    tiles(ctx, mantle, 5.3, (x, y) => 0.8 + (x - y - 3) * -0.016, (x, y, i) => RUST[(i * 7) % 3], 'rgba(240,190,146,0.45)', 2156, { w: 0.38, long: 1.45, jitter: 0.4 });
    const br = seeded(2157);
    const spots = [];
    for (let row = 0; row < 7; row++) for (let i = 0; i < 5; i++) {
      const u = row * 4.2 + (i % 2) * 1.6 + br() * 1.2;
      const v = (i - 2) * 4.6 * (1 - row * 0.07) + br() * 1.2;
      const x = -11 + u * 0.72 - v * 0.7;
      const y = -14 + u * 0.7 + v * 0.7;
      if (br() < 0.9 && row + Math.abs(i - 2) < 8) spots.push(arrowMark(x, y, 0.8, 0.85 + br() * 0.45));
    }
    within(ctx, mantle, () => fills(ctx, spots, KINK));
    // こし: あおみの はいいろの 羽が 赤ちゃから しっぽへ つながる
    for (const [ax, ay, a, l] of [[3, 9.6, 1.56, 12], [13, 1, 0.34, 12], [4.6, 9.6, 1.4, 16], [13, 2.6, 0.5, 16], [6.4, 8.6, 1.2, 19], [12.2, 4.4, 0.7, 19], [9.4, 6.6, 0.95, 21.6]]) feather(ctx, [ax, ay], [ax + Math.cos(a) * l, ay + Math.sin(a) * l], 5, lgrad(ctx, ax, ay, ax + Math.cos(a) * l, ay + Math.sin(a) * l, ['#a08a80', '#93a3b6', '#9baabc']), 'rgba(60,74,92,0.4)', { tip: 0.7, base: 1, ew: 0.26 });
    tiles(ctx, [[-2, 5], [8, -6], [16, 1], [16, 7], [12, 12], [4, 14], [-1, 10]], 4.6, 0.86, (x, y, i) => RUST[i % 3], 'rgba(240,190,146,0.45)', 2158, { w: 0.35, long: 1.4, jitter: 0.4, edge: 'rgba(92,44,18,0.45)' });
    fills(ctx, [[5, 3.4], [9.4, 0.6], [8.2, 6.4], [12.4, 3.4], [6.4, 9], [11.4, 8]].map(([x, y], i) => arrowMark(x, y, 0.8, 0.75 + (i % 3) * 0.12)), KINK);
    // あたま（あおみの はいいろ）。くびの うしろは 赤ちゃの せなかへ 羽の 先で うつる
    // くちばしは てまえの つばさより あと、あたまより 先（つばさの うしろに かくれると、くちばしの ない 鳥に 見える）
    kestrelBill(ctx, H);
    const head = hairy(blob([{ e: [-21, -28.6, 6.3, 6] }, { c: [-19, -25.6, 5.8, -14.2, -18, 7] }], { k: 3, step: 0.5 }), 90, 0.22, 2159);
    shape(ctx, head, lgrad(ctx, -24, -34, -12, -13, ['#a9b7c7', '#8c9caf', '#8294aa']), null);
    kestrelFace(ctx, H, head);
    edgeRuns(ctx, head, (x, y) => y < -21 && !(x > -13), 'rgba(48,58,72,0.85)', 0.42);
    napeFringe(ctx, [[-18, -11.6], [-14.4, -10.4], [-10.8, -11], [-8.4, -13.4], [-7.8, -17.4], [-9.6, -21]], 2160, 0.95);
  },
};

// ---------- チョウゲンボウ 2まいめ（はしの コンクリートの ふちに とまって やすむ オス） ----------
// ハヤブサ（bird10.js）との ちがい: からだが ほそく あたまが 小さい、しっぽが ながく つばさの 先より ずっと 下へ 出る、ひげの もようが うすい
const kestrelPerched = {
  box: [-40, -50, 40, 68],
  draw(ctx) {
    const H0 = spin(-15, -39.6, -0.05);
    const H = { a: -0.05, p: (x, y) => H0.p(x - 15, y - 39.6), P: (pts) => H0.P(pts.map(([x, y, q]) => (q ? [x - 15, y - 39.6, q] : [x - 15, y - 39.6]))) };
    // コンクリートの ふち（うすい 板。先を しっぽの 手前で おわらせる）
    const slab = [[-39, 33.4, 1], [-12, 33], [9.4, 32.6, 1], [10, 34, 1], [9.6, 40, 1], [-12, 40.6], [-39, 41, 1]];
    shape(ctx, slab, lgrad(ctx, 0, 33, 0, 41, ['#dfe0df', '#c9cbca', '#aeb1b1']), 'rgba(110,114,116,0.8)', 0.4);
    strokes(ctx, [[[-36, 35], [-20, 34.8], [-4, 34.6], [8, 34.4]], [[-30, 38.4], [-24, 38.6]], [[-14, 37.6], [-6, 37.8]]], 'rgba(120,124,126,0.4)', 0.4);
    // しっぽ: とじて まっすぐ 下へ
    tailFan(ctx, [13, 13], 1.16, 56, 7.4, 5, '#8fa0b4', 'rgba(48,60,76,0.9)', { fan: 0.045, tip: 0.85, lens: [0.95, 0.985, 1, 0.985, 0.95], bands: [[0.8, 0.94, '#16181c'], [0.94, 1.1, '#f6f6f4']], shaft: 'rgba(48,60,76,0.4)' });
    // むこうの あし → てまえの あし（からだより 先）
    const legY = '#f0be2c';
    const legE = '#80600c';
    shape(ctx, blob([{ c: [1, 18, 2, 0, 31, 1.7] }], { k: 1, step: 0.5 }), '#d9a81e', legE, 0.36);
    thickFoot(ctx, 0, 31.4, [[4.4, 32.6], [-5, 32.8], [-7.4, 32]], 2.2, '#d9a81e', legE, { hook: 2.6, reach: 1.2 });
    shape(ctx, blob([{ c: [-7, 18, 2.2, -8.6, 31.4, 1.9] }], { k: 1, step: 0.5 }), legY, legE, 0.36);
    thickFoot(ctx, -8.6, 32, [[-4, 33.4], [-13.4, 34.2], [-16.4, 33.6], [-17.4, 32.4]], 2.4, legY, legE, { hook: 2.8, reach: 1.3 });
    for (const [x0, y0, w0, x1, y1, w1, sd] of [[3.4, 9, 11, 1, 25.4, 3.9, 2161], [-4.6, 9, 13, -7.8, 27, 4.1, 2162]]) thigh(ctx, x0, y0, w0, x1, y1, w1, ['#e2c698', '#e4ca9e', '#f1e2c4'], sd, 'rgba(150,110,70,0.35)', 'rgba(110,80,50,0.7)');
    kestrelBill(ctx, H);
    const body = hairy(blob([
      { e: [-15, -39.6, 7.6, 7.2] }, { c: [-13.6, -35, 6.6, -9, -21, 11.6] }, { e: [-2, -5, 21, 13.2, 1.08] }, { c: [2, 4, 9.6, 12, 18, 5] }, { c: [-4.6, 0, 12, -4, 10, 8.6] },
    ], { k: 4, step: 0.7 }), 160, 0.25, 2163, (x, y) => x > -3 && y > -30);
    shape(ctx, body, lgrad(ctx, -22, -20, 4, 14, ['#f8ecd4', '#f0dcb8', '#e2c698']), null);
    // おなかの すその 羽を ももへ かぶせる。おなかの ふくらみは ももの 前の ふちへ そのまま つづく（段が あると はいた 半ズボンに 見えた）
    const hr = seeded(2170);
    strokes(ctx, Array.from({ length: 44 }, () => { const x = -13 + hr() * 19; const y = 11 + (x + 13) * 0.1 + hr() * 5; return [[x, y], [x + 0.9, y + 2.4], [x + 1.2 + hr(), y + 4.4 + hr() * 2.6]]; }), 'rgba(240,222,188,0.85)', 0.9);
    // むねと わきの 黒い すじ → 下ほど しずくの 点（よこじまには しない: それは ハヤブサ）
    const r = seeded(2164);
    const drops = [];
    for (let row = 0; row < 11; row++) for (let i = 0; i < 6; i++) {
      const y = -24 + row * 3.7 + r() * 1.4;
      const x = -22 + row * 0.7 + i * 3.6 + (row % 2) * 1.8 + r() * 1.3;
      const l = 1.7 - row * 0.05 + r() * 0.5;
      drops.push([[x, y - l, 1], [x + 0.62, y + l * 0.4], [x + 0.2, y + l], [x - 0.5, y + l * 0.5]]);
    }
    within(ctx, body, () => { fills(ctx, drops, 'rgba(56,34,22,0.88)'); });
    volume(ctx, body, { dark: 0.08, wide: 2.4, light: 0.04 });
    strokes(ctx, Array.from({ length: 60 }, () => { const x = -13 + hr() * 17; const y = 10.4 + (x + 13) * 0.08 + hr() * 6; return [[x, y], [x + 0.4, y + 1.8], [x + 0.6 + hr() * 0.6, y + 2.8 + hr() * 1.4]]; }), 'rgba(241,224,190,0.55)', 0.7);
    within(ctx, body, () => fills(ctx, [[-11.6, 12.4], [-8, 14.6], [-4.2, 11.8], [-0.6, 14.4], [3.4, 12.4], [6, 15.6], [-10, 17.4], [-2.6, 17.8]].map(([x, y]) => [[x, y - 1.2, 1], [x + 0.46, y + 0.4], [x + 0.1, y + 0.9], [x - 0.4, y + 0.4]]), 'rgba(56,34,22,0.6)'));
    // つばさ: 赤ちゃの せなかと おおい羽、黒っぽい 長い 初列。先は しっぽの 3ぶんの 2 まで
    for (const [ax, ay, bx, by, w] of [[13, 8, 26.6, 47, 4.8], [11, 9, 23.6, 43.4, 4.8], [9, 9, 20.4, 38.4, 4.8]]) feather(ctx, [ax, ay], [bx, by], w, '#3a2d26', '#180f0a', { tip: 0.28, base: 1, fringe: 'rgba(196,150,116,0.45)', fringeW: 0.3, ew: 0.4 });
    const back = [[-7.6, -34.4], [-1.2, -29], [5.4, -19.6], [10.8, -8.6], [14.8, 4], [18.2, 17], [21.4, 30], [24.4, 40, 1]];
    const low = [[20.6, 36], [15, 28], [8, 18.6], [0, 8], [-7, -3], [-10, -13]];
    wingIn(ctx, [[-11, -21], [-10, -29], ...back, ...low], lgrad(ctx, -4, -8, 12, 34, ['#b9602c', '#a9562a', '#6a4130', '#3a2d26', '#352822']), [...back, ...low], 'rgba(62,30,14,0.9)', () => {
      foldedWing(ctx, [-10, -20], [23.4, 41], 21, {
        prim: '#3a2d26', primFringe: 'rgba(196,150,116,0.5)', sec: '#4a352a', secFringe: 'rgba(206,150,110,0.6)',
        tert: '#a8582a', tertFringe: 'rgba(236,184,140,0.55)', great: '#b05e2e', greatFringe: 'rgba(240,188,144,0.55)',
        median: '#bd6831', medianFringe: 'rgba(240,188,144,0.5)', lesser: '#c67238', lesserLine: 'rgba(92,44,18,0.4)', edge: 'rgba(74,34,14,0.6)',
      }, { nPrim: 4, nSec: 4, nGreat: 6, nMedian: 5, primProj: 0.4, seed: 2165 });
      // かたの 羽を せなかの ふちへ かぶせる
      tiles(ctx, [[-10, -34], [2, -28], [12, -4], [15, 8], [10, 8], [2, -10], [-6, -20], [-11, -22]], 5, 1.05, (x, y, i) => RUST[(i * 7) % 3], 'rgba(240,190,146,0.45)', 2166, { w: 0.35, long: 1.4, jitter: 0.4, edge: 'rgba(92,44,18,0.4)' });
      const q = seeded(2167);
      const m = [];
      for (let row = 0; row < 10; row++) for (let i = 0; i < 4; i++) {
        const u = row * 4.5 + (i % 2) * 2.2 + q() * 1.2;
        const v = 2 + i * 4.3 + q() * 1.2;
        const x = -5 + u * 0.44 - v * 0.8;
        const y = -29 + u * 0.92 + v * 0.42;
        if ((row < 8 || i < 2) && q() < 0.85) m.push(arrowMark(x + 4, y, 1.12, 0.8 + q() * 0.45));
      }
      fills(ctx, m, KINK);
    });
    const head = hairy(blob([{ e: [-15, -39.6, 7.6, 7.2] }, { c: [-13.4, -36, 6.8, -10, -28, 8.4] }], { k: 3, step: 0.5 }), 90, 0.2, 2168);
    within(ctx, body, () => {
      shape(ctx, head, lgrad(ctx, -18, -46, -8, -26, ['#a9b7c7', '#8c9caf', '#8294aa']), null);
      napeFringe(ctx, [[-12, -19.8], [-9, -20.4], [-6.4, -21.8], [-4, -24], [-1.8, -27.4]], 2169);
      // のどから むねは クリーム色へ もどす
      shape(ctx, [[-24, -36], [-17.8, -33.6], [-14.6, -28], [-13.4, -20], [-13, -10, 1], [-18, -14], [-28, -12]], lgrad(ctx, -18, -34, -16, -11, ['#f6ead2', '#f5e8cf', 'rgba(245,232,207,0)']), null);
      strokes(ctx, [[[-17, -26], [-16.8, -24]], [[-20, -25], [-19.8, -23]], [[-15.4, -22.6], [-15.2, -20.6]], [[-18.4, -21.6], [-18.2, -19.4]]], 'rgba(56,34,22,0.8)', 0.7);
    });
    kestrelFace(ctx, H, head);
    edgeRuns(ctx, body, (x, y) => !(x > -5 && y > -30) && y < 13, 'rgba(84,58,36,0.8)', 0.42);
  },
};

export const SPECIES = {
  harpyEagle,
  kestrel,
  whiteFacedOwl,
  goldenPheasant,
  guineafowl,
};

// 番号の いち。じゅんは js/i18n/zukan/bird.js の marks と 同じ
export const MARK_POINTS = {
  guineafowl: [[-6, 5, -1], [-29, -54, 1], [-27.6, -38, 1], [22, -20, 1]],
  whiteFacedOwl: [[-13, -14, -1], [6.8, -20.4, 1], [11.2, -46.4, 1], [-7, 14, -1]],
  goldenPheasant: [[-28, -7, -1], [-12, -30.4, 1], [2, 11.6, 1], [80, -6.4, 1]],
  kestrel: [[-18, -33, -1], [2, -4, 1], [22, 27, 1], [17.6, 41, -1]],
  harpyEagle: [[10, -56, 1], [1, -36, 1], [3, -13, 1], [12, 31, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
kestrel.alt = { ...kestrelPerched, marks: [[0, -10, -36, 1], [1, 5, -8, 1], [3, 33, 54.6, 1]] };
whiteFacedOwl.alt = { ...whiteFacedOwlThin, marks: [[0, -12.4, -53, -1], [2, 9, -83.4, 1], [3, -3, -12, -1]] };
goldenPheasant.alt = { ...goldenPheasantWalk, marks: [[1, -21, -39, 1], [2, -23, 2, -1], [3, 80, -0.6, 1]] };
