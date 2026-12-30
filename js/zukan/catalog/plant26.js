// catalog/plant26.js — しょくぶつの ずかん画の 描きなおし（v0.59.0）: サクラ（ソメイヨシノ）。
// まえの 絵（plant4.js）は、花を ハンコの ように ならべ、えが X の 形に 交わり、えだに つかない つぼみも あった。
// ここでは 花 1つを 小さな 立体（おわんの ように ひらいた 5まいの 花びら）として 計算し、花の むき f を かえて
// 正面・ななめ・よこ・うしろを 同じ 形から 作る。むきが ちがっても 花びらの つきかた・えの つきかたが くずれない。
import { PI, trace, stroke, lgrad, rgrad, ribbon, resample, seeded, within, shape } from '../draw.js';

const TAU = PI * 2;

// 花 1つの ものさし。c = 花の まんなか、f = 花の むいて いる 方向 [よこ, たて]（0,0 が 正面。back なら うしろむき）
function frame(cx, cy, R, fx, fy, back = false) {
  const fz = Math.sqrt(Math.max(0.0001, 1 - fx * fx - fy * fy)) * (back ? -1 : 1);
  // 正面の 花を f の むきへ いちばん 近い 道で たおす
  const q = 1 / (1 + fz);
  const m = [
    [1 - fx * fx * q, -fx * fy * q, fx],
    [-fx * fy * q, 1 - fy * fy * q, fy],
    [-fx, -fy, fz],
  ];
  const at = (x, y, z) => [cx + R * (m[0][0] * x + m[0][1] * y + m[0][2] * z), cy + R * (m[1][0] * x + m[1][1] * y + m[1][2] * z)];
  const depth = (x, y, z) => m[2][0] * x + m[2][1] * y + m[2][2] * z;
  return { at, depth, m, R, fx, fy, fz };
}

// 花びら 1まいの 形（r = つけねから さきへ 0〜1、w = よこ）。写真: 長さ：はば = 1：0.78、いちばん ひろいのは 先から 3分の1、先の まんなかが 小さく われる
const PETAL = [[0.05, 0.035], [0.15, 0.12], [0.32, 0.262], [0.52, 0.37], [0.7, 0.395], [0.85, 0.34], [0.95, 0.21], [0.995, 0.085]];

// 花びらの 点を 立体に おく。さきへ 向かって 立ちあがり（cup）、はしは 少し まくれる
function petalAt(F, th, cup, r, w, bend = 0) {
  const c = Math.cos(th);
  const s = Math.sin(th);
  const a = cup * (1 - 0.35 * r); // つけねで 立ち、さきで ひらく
  const rho = r * Math.cos(a);
  const z = r * Math.sin(a) + 0.42 * w * w + bend * r * r * r;
  return [rho * c - w * s, rho * s + w * c, z];
}

// 色: 白に 近い うすい ピンク。age（0〜1）が 大きい ほど まんなかが こい
const mixc = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const WHITE = [255, 251, 251];
const PALE = [253, 236, 241];
const BLUSH = [246, 200, 214];
const DEEP = [226, 112, 146];

// 花びらの りんかくと 面の むきを 先に ぜんぶ 計算する（かさなりの かげを つける ため）
function petalForm(F, p) {
  const { th, cup, len, wide, notch, bend, lean, seed } = p;
  const rnd = seeded(seed);
  const pt = (r, w) => F.at(...petalAt(F, th, cup, r * len, (w + lean * r * r) * wide, bend));
  const half = (sd) => PETAL.map(([r, w], i) => pt(r + (i > 3 ? (rnd() - 0.5) * 0.025 : 0), sd * w * (1 + (rnd() - 0.5) * 0.07)));
  const right = half(1);
  const left = half(-1);
  const cleft = pt(1 - notch, 0.004);
  const out = [...right, [...cleft, 1], ...left.reverse()];
  // 花びらの 面の むき: 手前に うちがわが 見えるか、外がわが 見えるか
  const e = 0.02;
  const A = petalAt(F, th, cup, 0.6, 0, bend);
  const Br = petalAt(F, th, cup, 0.6 + e, 0, bend);
  const Bw = petalAt(F, th, cup, 0.6, e, bend);
  const u = [0, 1, 2].map((i) => Br[i] - A[i]);
  const v = [0, 1, 2].map((i) => Bw[i] - A[i]);
  const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...nn);
  const g = F.m.map((row) => (row[0] * nn[0] + row[1] * nn[1] + row[2] * nn[2]) / l);
  const inner = g[2] > 0;
  const sg = inner ? 1 : -1;
  const lit = Math.max(0, (g[0] * -0.42 + g[1] * -0.62 + g[2] * 0.66) * sg); // 光は 左上の 手前から
  const veins = [];
  for (const w of [-0.3, -0.2, -0.11, 0, 0.11, 0.2, 0.3]) {
    const end = 0.86 - Math.abs(w) * 0.7 + (rnd() - 0.5) * 0.08;
    veins.push([pt(0.1, w * 0.12), pt(0.34, w * 0.62), pt(0.6, w * 0.98), pt(end, w * 1.12)]);
  }
  return { out, inner, lit, veins, base: pt(0.04, 0), tip: pt(1, 0), sides: [pt(0.6, -0.42), pt(0.6, 0.42)], age: p.age, d: F.depth(Math.cos(th), Math.sin(th), 0.25) };
}

// いくつかの 形を まとめて 切りぬき、その 上だけに かげを 落とす（白い 地には 落とさない）
function castOn(ctx, unders, overs, widths, color) {
  if (!unders.length || !overs.length) return;
  ctx.save();
  ctx.beginPath();
  for (const u of unders) trace(ctx, u, true);
  ctx.clip();
  ctx.beginPath();
  for (const o of overs) trace(ctx, o, true);
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  for (const w of widths) {
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.restore();
}

function petal(ctx, f) {
  const { out, inner, lit, base, tip, age } = f;
  const rose = inner ? 0 : 0.35; // 外がわは ピンクが こい
  shape(ctx, out, lgrad(ctx, base[0], base[1], tip[0], tip[1], [
    mixc(BLUSH, DEEP, inner ? age * 0.75 : 0.25), mixc(PALE, BLUSH, 0.35 + age * 0.4), mixc(WHITE, PALE, 0.2 + rose), mixc(WHITE, PALE, rose), mixc(WHITE, PALE, 0.15 + rose), mixc(PALE, BLUSH, 0.02 + rose * 0.9),
  ]), null);
  // 面の かげ（むらさきがかった うすい ピンク。白い 花の かげを 灰色に すると よごれて 見える）
  const dim = Math.max(0, 0.86 - lit);
  const [w0, w1] = f.sides;
  const lit0 = w0[0] * -0.5 + w0[1] * -0.8 > w1[0] * -0.5 + w1[1] * -0.8; // w0 が あかるい がわ
  const [s0, s1] = lit0 ? [w0, w1] : [w1, w0];
  if (dim > 0.04 || !inner) shape(ctx, out, lgrad(ctx, s0[0], s0[1], s1[0], s1[1], [`rgba(200,140,172,${dim * 0.12})`, `rgba(196,136,170,${dim * 0.24})`, `rgba(186,124,160,${0.06 + dim * 0.4})`]), null);
  // すじ: つけねから さきへ、扇の ように ひろがる（花びらより うちがわで 終わるので 切りぬかなくて よい）
  ctx.beginPath();
  for (const q of f.veins) {
    ctx.moveTo(q[0][0], q[0][1]);
    ctx.bezierCurveTo(q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1]);
  }
  ctx.strokeStyle = inner ? 'rgba(214,128,160,0.3)' : 'rgba(206,104,142,0.4)';
  ctx.lineWidth = 0.18;
  ctx.lineCap = 'round';
  ctx.stroke();
  shape(ctx, out, null, inner ? 'rgba(200,128,154,0.9)' : 'rgba(190,102,134,0.9)', 0.24);
}

// おしべ: 22本。長さと むきを ばらばらに。めしべは まんなかに 1本
function stamens(ctx, F, seed, age) {
  const rnd = seeded(seed + 5);
  const c = F.at(0, 0, 0.03);
  const cr = F.R * 0.24 * Math.min(1, Math.max(0.3, F.fz)); // よこ向きの とき 花の 外へ にじまない ように
  ctx.fillStyle = rgrad(ctx, c[0], c[1], cr, [`rgba(206,58,98,${0.45 + age * 0.45})`, `rgba(222,96,130,${0.2 + age * 0.35})`, 'rgba(236,150,176,0)']);
  ctx.fillRect(c[0] - cr, c[1] - cr, cr * 2, cr * 2);
  const list = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU * 2.0 + rnd() * 0.5;
    const ring = i % 3;
    const r = [0.38, 0.29, 0.17][ring] * (0.85 + rnd() * 0.3);
    const z = [0.26, 0.34, 0.42][ring] * (0.85 + rnd() * 0.3);
    const p0 = F.at(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.03);
    const p1 = F.at(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, z * 0.75);
    const p2 = F.at(Math.cos(a) * r, Math.sin(a) * r, z);
    list.push([p0, p1, p2]);
  }
  const path = (color, w) => {
    ctx.beginPath();
    for (const [p0, p1, p2] of list) {
      ctx.moveTo(p0[0], p0[1]);
      ctx.bezierCurveTo(p1[0], p1[1], p1[0], p1[1], p2[0], p2[1]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  path(age > 0.5 ? 'rgba(196,72,108,0.85)' : 'rgba(206,120,146,0.8)', 0.5);
  path(age > 0.5 ? '#f3b3c4' : '#fff4f2', 0.24);
  // めしべ
  stroke(ctx, [F.at(0, 0, 0.02), F.at(0.01, 0, 0.46)], '#9fae4e', 0.6);
  const dotsAt = (dx, dy, r, color) => {
    ctx.beginPath();
    for (const [, , p] of list) {
      ctx.moveTo(p[0] + dx + r, p[1] + dy);
      ctx.arc(p[0] + dx, p[1] + dy, r, 0, TAU);
    }
    ctx.fillStyle = color;
    ctx.fill();
  };
  dotsAt(0.1, 0.16, 0.62, 'rgba(140,72,20,0.6)');
  dotsAt(0, 0, 0.56, '#f0b22a');
  dotsAt(-0.13, -0.16, 0.25, '#ffe88a');
}

// がく: 赤みどりの 細い つつと、とがった 5まいの がくへん。つけね（えの つく ところ）を 返す
const TUBE = 0.44;
function sepals(ctx, F, roll, only, lift = 0.3) {
  for (let i = 0; i < 5; i++) {
    const th = roll + ((i + 0.5) * TAU) / 5;
    const P = (r, w, z) => F.at(r * Math.cos(th) - w * Math.sin(th), r * Math.sin(th) + w * Math.cos(th), z);
    if (only && !only(F.depth(Math.cos(th), Math.sin(th), 0))) continue;
    const pts = [P(0.05, -0.09, -0.06), P(0.22, -0.11, lift * 0.2 - 0.04), P(0.44, 0, lift * 0.44 - 0.05), P(0.22, 0.11, lift * 0.2 - 0.05), P(0.05, 0.09, -0.06)];
    pts[2] = [...pts[2], 1];
    const a = P(0, 0, -0.05);
    const b = P(0.5, 0, lift * 0.5);
    shape(ctx, pts, lgrad(ctx, a[0], a[1], b[0], b[1], ['#8e2f3a', '#b04a48', '#9a8a44']), '#6d2a30', 0.3);
    stroke(ctx, [P(0.1, 0, lift * 0.08 - 0.05), P(0.42, 0, lift * 0.42 - 0.05)], 'rgba(240,170,140,0.6)', 0.3);
  }
}
// つつの まるみ: よこぎる むきに あかるい → くらい
function tubeTone(ctx, a, b, R) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let n = [(-(b[1] - a[1]) / l) * R * 0.11, ((b[0] - a[0]) / l) * R * 0.11];
  if (n[0] + n[1] * 1.5 > 0) n = [-n[0], -n[1]];
  const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return lgrad(ctx, x + n[0], y + n[1], x - n[0], y - n[1], ['#b8504e', '#cc6660', '#a83a44', '#74242e']);
}
function tube(ctx, F) {
  const a = F.at(0, 0, 0);
  const b = F.at(0, 0, -TUBE);
  const m = F.at(0, 0, -TUBE * 0.6);
  // うしろを むく ほど つつは みじかく 見える（計算どおり。まるい あたまは 残す）
  const pts = ribbon([a, m, b], [F.R * 0.24, F.R * 0.2, F.R * 0.21, F.R * 0.17, F.R * 0.09], { n: 12 });
  shape(ctx, pts, tubeTone(ctx, a, b, F.R), '#61202a', 0.3);
}

// えの みちすじ: えだの 芽から 出て、花の うしろへ なめらかに つながる（つなぎめで 折れない）
// よこへ 出る えほど 花の おもさで 弓なりに たわむ（まっすぐだと 車りんの 骨に 見える）。sway = よこへの くせ
function stalkPath(root, end, dir, sway = 0) {
  const d = Math.hypot(end[0] - root[0], end[1] - root[1]);
  const c = [end[0] + dir[0] * d * 0.45 - (end[1] - root[1]) * sway, end[1] + dir[1] * d * 0.45 + (end[0] - root[0]) * sway - Math.abs(end[0] - root[0]) * 0.22];
  const mid = (t) => {
    const u = 1 - t;
    return [u * u * root[0] + 2 * u * t * c[0] + t * t * end[0], u * u * root[1] + 2 * u * t * c[1] + t * t * end[1]];
  };
  return [root, mid(0.25), mid(0.5), mid(0.75), end];
}
function stalk(ctx, path, seed) {
  const rnd = seeded(seed);
  const a = path[0];
  const b = path[path.length - 1];
  const pts = ribbon(path, [2.2, 1.6, 1.5, 1.6, 2.1], { n: 16 });
  // ほそい 毛（ソメイヨシノの えには やわらかい 毛が ある）
  const c = resample(path, 24);
  ctx.beginPath();
  for (let i = 1; i < 23; i++) {
    const dx = c[i + 1][0] - c[i - 1][0];
    const dy = c[i + 1][1] - c[i - 1][1];
    const l = Math.hypot(dx, dy) || 1;
    for (const sd of [-1, 1]) {
      const n = 0.95 + rnd() * 0.6;
      ctx.moveTo(c[i][0], c[i][1]);
      ctx.lineTo(c[i][0] - (dy / l) * n * sd + (dx / l) * 0.5, c[i][1] + (dx / l) * n * sd + (dy / l) * 0.5);
    }
  }
  ctx.strokeStyle = 'rgba(120,136,70,0.7)';
  ctx.lineWidth = 0.16;
  ctx.stroke();
  shape(ctx, pts, lgrad(ctx, a[0], a[1], b[0], b[1], ['#7f9a3c', '#92a848', '#a08a48', '#a8504a']), 'rgba(70,72,30,0.9)', 0.3);
  const hi = c.slice(1, -1).map(([x, y]) => [x - 0.28, y - 0.28]);
  stroke(ctx, hi, 'rgba(226,236,160,0.65)', 0.4);
}

// 花 1つ ぶんの じゅんび。o: c まんなか、R、f むき、back、roll、age、open（ひらきぐあい: 小さい ほど すぼむ）
function bloom(o) {
  const F = frame(o.c[0], o.c[1], o.R, o.f[0], o.f[1], o.back);
  const rnd = seeded(o.seed);
  const petals = [];
  for (let i = 0; i < 5; i++) {
    petals.push({
      th: o.roll + (i * TAU) / 5 + (rnd() - 0.5) * 0.14, cup: (o.cup ?? 0.42) + (rnd() - 0.5) * 0.18, len: 0.95 + rnd() * 0.09, wide: 0.95 + rnd() * 0.12,
      notch: 0.1 + rnd() * 0.05, bend: (rnd() - 0.65) * 0.22, lean: (rnd() - 0.5) * 0.12, seed: o.seed * 7 + i * 31, age: o.age ?? 0.3,
    });
  }
  const end = F.at(0, 0, -TUBE);
  const n = Math.hypot(F.fx, F.fy) || 1;
  const k = Math.min(1, n * 1.3);
  return { F, petals, end, dir: [(-F.fx / n) * k, (-F.fy / n) * k], o };
}
// belows = 先に 描いた 花（かさなった ところに かげを 落とす）
function drawBloom(ctx, b, belows) {
  const { F, petals, o } = b;
  const forms = petals.map((p) => petalForm(F, p));
  // かさなる 花びらだけを しらべる（ぜんぶ 切りぬくと 重い）
  const near = belows.filter((q) => Math.hypot(q.o.c[0] - o.c[0], q.o.c[1] - o.c[1]) < (q.o.R + o.R) * 1.02);
  const reach = (f, q) => Math.hypot(f.tip[0] - q.c[0], f.tip[1] - q.c[1]) < q.R * 1.12;
  const under = near.flatMap((q) => q.forms.filter((f) => reach(f, o)).map((f) => f.out));
  const over = forms.filter((f) => near.some((q) => reach(f, q.o))).map((f) => f.out);
  castOn(ctx, under, over, [5.2, 3.2, 1.4], 'rgba(176,96,136,0.13)');
  const paint = (list) => {
    const done = [];
    for (const f of list) {
      const next = done.filter((g) => [1, 4].includes((forms.indexOf(f) - forms.indexOf(g) + 5) % 5));
      if (F.fz > 0.5) castOn(ctx, next.map((g) => g.out), [f.out], [2.8, 1.3], 'rgba(190,104,142,0.16)');
      petal(ctx, f);
      done.push(f);
    }
  };
  const byDepth = forms.slice().sort((p, q) => p.d - q.d);
  if (F.fz > 0.5) {
    // 正面〜ななめ: つつは 花の うしろ。花びら → おしべ。花びらは 1まいずつ となりに 重なる
    if (F.fz < 0.85) tube(ctx, F);
    paint([0, 2, 4, 1, 3].map((i) => forms[(i + (o.first ?? 0)) % 5]));
    stamens(ctx, F, o.seed, o.age ?? 0.3);
  } else if (F.fz >= 0) {
    // よこ向き: むこうの 花びら → おしべ → 手前の 花びら（手前は 外がわが 見える）
    // がくへんは 花びらの 外がわに つくので、むこうの ものは 花びらより 先に 描く
    sepals(ctx, F, o.roll, (d) => d <= 0.1, 0.5);
    paint(byDepth.filter((f) => f.d < 0.1));
    stamens(ctx, F, o.seed, o.age ?? 0.3);
    paint(byDepth.filter((f) => f.d >= 0.1));
    tube(ctx, F);
    sepals(ctx, F, o.roll, (d) => d > 0.1, 0.5);
  } else {
    // うしろ向き: がくの 星と つつが 花びらの 上に 見える
    paint(byDepth);
    sepals(ctx, F, o.roll);
    tube(ctx, F);
  }
  belows.push({ o, forms });
}

// つぼみ: うすい ピンクの たまご形（写真 04・08。小さい うちだけ こい）。花びらが まきつき、がくへんが つけねを だく
function budAt(ctx, [x, y], ang, L, young = false) {
  const co = Math.cos(ang);
  const si = Math.sin(ang);
  const P = (u, v) => [x + (co * u - si * v) * L, y + (si * u + co * v) * L];
  const body = [P(0, -0.1), P(0.14, -0.23), P(0.4, -0.3), P(0.7, -0.24), P(0.92, -0.09), P(1, 0.01), P(0.92, 0.1), P(0.7, 0.24), P(0.4, 0.3), P(0.14, 0.23), P(0, 0.1)];
  const g = P(0.42, 0);
  shape(ctx, body, rgrad(ctx, g[0] - L * 0.12, g[1] - L * 0.14, L * 0.62, young ? ['#f7b9cb', '#eb8fae', '#d9688f', '#c4517c'] : ['#fdeaef', '#f8cbd8', '#efa3bc', '#e27fa3']), null);
  within(ctx, body, () => {
    const fold = [P(0.02, 0.16), P(0.36, 0.1), P(0.72, -0.02), P(0.98, 0.02), P(1.1, 0.4), P(0.1, 0.5)];
    const a = P(0.5, -0.05);
    const b = P(0.55, 0.32);
    shape(ctx, fold, lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(255,222,232,0.75)', 'rgba(232,120,156,0.2)', 'rgba(206,92,136,0.25)']), 'rgba(196,92,130,0.65)', 0.32);
    stroke(ctx, [P(0.1, -0.1), P(0.45, -0.17), P(0.8, -0.1), P(0.98, 0)], 'rgba(196,92,130,0.4)', 0.28);
    stroke(ctx, [P(0.2, -0.16), P(0.45, -0.21), P(0.7, -0.17)], 'rgba(255,255,255,0.6)', 0.7);
  });
  shape(ctx, body, null, '#bd6488', 0.32);
  // がくの つつと がくへん
  const tb = [P(-0.52, -0.05), P(-0.4, -0.11), P(-0.18, -0.125), P(0.02, -0.15), P(0.04, 0.15), P(-0.18, 0.125), P(-0.4, 0.11), P(-0.52, 0.05)];
  const t0 = P(-0.2, -0.13);
  const t1 = P(-0.2, 0.13);
  for (const [v, l] of [[-0.17, 0.4], [0.17, 0.42], [0, 0.46]]) {
    const w = v === 0 ? 0.1 : 0.075;
    const s = [P(-0.02, v * 0.7 - w), P(0.16, v * 1.35 - w), [...P(l, v * 1.5), 1], P(0.16, v * 1.35 + w), P(-0.02, v * 0.7 + w)];
    const q0 = P(0, v);
    const q1 = P(l, v);
    shape(ctx, s, lgrad(ctx, q0[0], q0[1], q1[0], q1[1], ['#9c3a42', '#a85a48', '#94863e']), '#65262e', 0.3);
  }
  shape(ctx, tb, lgrad(ctx, t0[0], t0[1], t1[0], t1[1], ['#c8605a', '#a83c44', '#74262e']), '#61202a', 0.3);
  return P(-0.5, 0);
}

// ---------- えだ ----------

// サクラの かわ: 灰いろがかった こい ちゃいろで つやが あり、よこむきの みじかい すじ（皮目）が えだを まく。
// えだを ぜんぶ いっしょに 描く: 先に ふちの 線、つぎに 太い えだ、さいごに わかれた 小えだ。小えだの つけねは
// すけた 色から はじめるので、太い えだの 皮が そのまま つづいて 見える（線で 区切ると はりつけた 棒に なる）
function wood(ctx, limbs) {
  const made = limbs.map(({ spine, thick, seed }) => {
    const n = Math.max(12, Math.round(spine.length * 4.5));
    const c = resample(spine, n);
    const w = (i) => {
      const x = (i / (n - 1)) * (thick.length - 1);
      const k = Math.min(thick.length - 2, Math.floor(x));
      return (thick[k] + (thick[k + 1] - thick[k]) * (x - k)) / 2;
    };
    // ＋がわ ＝ 光の あたる がわ。えだ ぜんたいの むきで 1回だけ 決める（とちゅうで 入れかわると よじれる）
    const sg = (c[n - 1][1] - c[0][1]) * 0.5 - (c[n - 1][0] - c[0][0]) * 0.8 > 0 ? 1 : -1;
    // v = ＋1（あかるい はし）〜 −1、along = えだに そった ずれ
    const P = (i, v, along = 0) => {
      const a = c[Math.max(0, i - 1)];
      const b = c[Math.min(n - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const tx = (b[0] - a[0]) / l;
      const ty = (b[1] - a[1]) / l;
      return [c[i][0] - ty * sg * w(i) * v + tx * along, c[i][1] + tx * sg * w(i) * v + ty * along];
    };
    // 木の はだの ゆるい でこぼこ（細かく ゆらすと 切り紙の ぎざぎざに なる）
    const rough = (i, d) => 1 + 0.04 * Math.sin(i * 0.75 + seed + d) + 0.03 * Math.sin(i * 1.54 + seed * 2 + d);
    const out = [...c.map((_, i) => P(i, rough(i, 0))), ...c.map((_, i) => P(i, -rough(i, 2))).reverse()];
    return { n, c, w, P, out };
  });
  for (const m of made) shape(ctx, m.out, null, '#2a1c1b', 1);
  limbs.forEach(({ fuse, seed, marks }, q) => {
    const { n, c, w, P, out } = made[q];
    const tint = (col, a) => {
      if (!fuse) return `rgba(${col},${a})`;
      const d = Math.hypot(c[n - 1][0] - c[0][0], c[n - 1][1] - c[0][1]);
      const e = [c[0][0] + ((c[n - 1][0] - c[0][0]) / d) * fuse, c[0][1] + ((c[n - 1][1] - c[0][1]) / d) * fuse];
      return lgrad(ctx, c[0][0], c[0][1], e[0], e[1], [`rgba(${col},0)`, `rgba(${col},0)`, `rgba(${col},${a})`]);
    };
    shape(ctx, out, tint('56,44,43', 1), null);
    const rnd = seeded(seed);
    within(ctx, out, () => {
      // まるみ: 下から 上へ すこしずつ あかるい 帯を 9だん
      for (let k = 0; k < 9; k++) {
        const t = k / 8;
        const hi = c.map((_, i) => P(i, 1 - Math.max(0, t - 0.5) * 0.5)).reverse();
        ctx.fillStyle = tint([60 + 84 * t, 48 + 70 * t, 46 + 66 * t].map(Math.round).join(','), 0.42);
        ctx.beginPath();
        c.forEach((_, i) => ctx.lineTo(...P(i, -1 + t * 1.5)));
        for (const p of hi) ctx.lineTo(p[0], p[1]);
        ctx.fill();
      }
      // こまかい ざらつき（えだを よこぎる うすい すじ）
      ctx.beginPath();
      for (let k = 0; k < n * 3; k++) {
        const i = (fuse ? 3 : 1) + Math.floor(rnd() * (n - 4));
        const v = rnd() * 1.9 - 0.95;
        ctx.moveTo(...P(i, v));
        ctx.lineTo(...P(i, v + 0.12 + rnd() * 0.16));
      }
      ctx.strokeStyle = 'rgba(24,14,14,0.35)';
      ctx.lineWidth = 0.3;
      ctx.stroke();
      // 皮目: 両はしの まるい みじかい すじ。長さを ばらばらに し、ところどころ 2つ 3つ ならんで 1れつに なる（写真 03）
      const arcs = [];
      for (let k = 0; k < marks; k++) {
        const i = Math.round((fuse ? 0.3 : 0.03) * n + ((k + 0.2 + rnd() * 0.6) / marks) * (fuse ? 0.62 : 0.88) * n);
        let v = -0.85 + rnd() * 0.75;
        for (let g = rnd() < 0.42 ? 2 : 1; g > 0; g--) {
          const span = 0.3 + rnd() * 0.5;
          const e = Math.min(0.9, v + span);
          if (e - v > 0.2) arcs.push([0, 0.5, 1].map((s) => {
            const x = v + (e - v) * s;
            return P(i, x, 0.28 * w(i) * Math.sqrt(1 - x * x));
          }));
          v = e + 0.22;
        }
      }
      const lay = (set, color, lw, dx, dy) => {
        ctx.beginPath();
        for (const [a, b, d] of set) {
          ctx.moveTo(a[0] + dx, a[1] + dy);
          ctx.bezierCurveTo(b[0] + dx, b[1] + dy, b[0] + dx, b[1] + dy, d[0] + dx, d[1] + dy);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.stroke();
      };
      // 2つの 太さに 分ける（みんな 同じ 太さだと 木ぎれを はった ように 見える）
      const [fine, bold] = [arcs.filter((_, i) => i % 3), arcs.filter((_, i) => i % 3 === 0)];
      lay(fine, 'rgba(22,13,13,0.5)', 1, 0.14, 0.18);
      lay(bold, 'rgba(22,13,13,0.5)', 1.45, 0.14, 0.18);
      lay(fine, '#8f7a6a', 0.55, 0, 0);
      lay(bold, '#a08a78', 0.9, 0, 0);
      lay(arcs, 'rgba(206,186,166,0.5)', 0.22, -0.1, -0.12);
    });
  });
  return made;
}

// 花の 芽: えと えだを つなぐ ところ。ちゃいろの うろこ（芽の かわ）と 小さな みどりの 葉が えの たばを だく
function socket(ctx, [x, y], ang, front) {
  const co = Math.cos(ang);
  const si = Math.sin(ang);
  const P = (u, v) => [x + co * u - si * v, y + si * u + co * v];
  const list = front
    ? [[-1.9, 4.4, '#9c6a48', '#5e3b2e'], [1.9, 4, '#8a5a40', '#4e3026'], [0.1, 5.4, '#a8b45c', '#77873a']]
    : [[-2.6, 6.4, '#9aa852', '#6c7c34'], [2.6, 6, '#8d9a48', '#5f6e2c'], [0, 6.8, '#8a5c42', '#4e3026']];
  for (const [v, l, a, b] of list) {
    const pts = [P(-2.6, v * 0.7 - 1), P(0.8, v * 1.1 - 1.25), [...P(l, v * 1.3), 1], P(0.8, v * 1.1 + 1.25), P(-2.6, v * 0.7 + 1)];
    const p0 = P(0, v - 1.6);
    const p1 = P(0, v + 1.6);
    shape(ctx, pts, lgrad(ctx, p0[0], p0[1], p1[0], p1[1], [a, a, b]), 'rgba(52,34,28,0.9)', 0.28);
  }
}

// ---------- サクラ（ソメイヨシノ） ----------

// 写真（6まい）で はかった 比: 花の さしわたし = 1 とすると、えの 長さ 0.65〜0.75、えの 太さ 0.045、つぼみの 長さ 0.37・はば 0.2、がくの つつ 0.2。
// 1つの 芽から 3〜5この 花（と つぼみ）が ふさに なって 出る。ふさは すきまの ある まるい 玉で、まんなかに えの たばが 見え、
// ふさと ふさの あいだには えだと つぼみが 見える（花を ならべて うめると えだに つかない ふたに なる）
const BOUGH = [[106, 45], [84, 39], [60, 32], [38, 27], [16, 17], [-6, 11], [-26, 1], [-42, -12], [-52, -22], [-61, -36]];
const FORKS = [
  { spine: [[29, 23], [32, 10], [41, -5], [43, -21], [52, -39]], thick: [15, 6.8, 5.2, 4.5, 3.4], seed: 9, fuse: 5, marks: 9 },
  { spine: [[-8, 10.6], [-10.6, 0], [-6, -9], [-8, -18]], thick: [9.4, 5, 3.6, 2.8], seed: 5, fuse: 5, marks: 5 },
];

const CLUSTERS = [
  // えだの 先: 左上に ひろがる ふさ
  { root: [-61, -36], ang: -2.1, buds: [[[-50, 2], 1.2, 14.5]], blooms: [
    { c: [-101, -44], R: 23, f: [-0.86, -0.12], cup: 0.6, roll: 0.9, seed: 5, age: 0.3, z: 0 },
    { c: [-54, -85], R: 22, f: [0.12, -0.78], cup: 0.55, roll: 0.3, seed: 29, age: 0.2, z: 0 },
    { c: [-80, -72], R: 24, f: [-0.24, -0.56], roll: 0.4, seed: 3, age: 0.2, z: 1 },
    { c: [-35, -61], R: 25.5, f: [0.24, -0.24], roll: 0.1, seed: 17, age: 0.6, z: 3 },
    { c: [-86, -7], R: 25, f: [-0.3, 0.36], roll: 1.2, seed: 8, age: 0.35, z: 4 },
  ] },
  // 小えだの 先: 右上の ふさ
  { root: [52, -39], ang: -1.2, buds: [[[19, -26], 2.6, 14]], blooms: [
    { c: [27, -74], R: 23.5, f: [-0.5, -0.5], back: true, roll: 0.5, seed: 6, age: 0.2, z: 0 },
    { c: [69, -80], R: 24, f: [0.2, -0.46], roll: 1.0, seed: 31, age: 0.3, z: 2 },
    { c: [87, -47], R: 26, f: [0.28, -0.02], roll: 0.15, seed: 41, age: 0.8, z: 5 },
    { c: [86, -1], R: 23, f: [0.68, 0.58], cup: 0.6, roll: 0.5, seed: 37, age: 0.3, z: 3 },
  ] },
  // えだの 下に さがる ふさ
  { root: [-20, 7], ang: 1.75, buds: [[[-56, 27], 2.5, 14]], blooms: [
    { c: [-46, 49], R: 24, f: [-0.36, 0.66], roll: 0.2, seed: 13, age: 0.4, z: 3 },
    { c: [-11, 57], R: 25.5, f: [0.06, 0.32], roll: 0.15, seed: 47, age: 0.6, z: 5 },
    { c: [18, 46], R: 23, f: [0.46, 0.72], cup: 0.62, roll: 0.45, seed: 53, age: 0.3, z: 4 },
  ] },
  { root: [62, 35], ang: 1.5, buds: [[[78, 70], 1.25, 14]], blooms: [
    { c: [54, 76], R: 24, f: [-0.12, 0.5], roll: 0.6, seed: 43, age: 0.3, z: 4 },
    { c: [102, 68], R: 23, f: [0.78, 0.34], cup: 0.5, roll: 0.25, sway: -0.14, seed: 20, age: 0.3, z: 4 },
  ] },
  // まだ 若い つぼみの ふさ（花の ふさの あいだの すきま）
  { root: [-8, -18], ang: -1.6, buds: [[[-15, -31], -2, 10.5, true], [[-5, -35], -1.45, 11.5, true], [[3, -28], -0.85, 10, true]], blooms: [] },
];

export const cherry = {
  group: 'rose', level: 1, similar: ['ume', 'peachTree'],
  box: [-122, -106, 119, 101],
  draw(ctx) {
    const [main] = wood(ctx, [{ spine: BOUGH, thick: [12, 11.4, 10.8, 10, 9, 8, 6.6, 5.4, 4.4, 3.2], seed: 4, fuse: 0, marks: 30 }, ...FORKS]);
    // わかれめの 皮の しわ（小えだの まわりで 皮が よれる）
    for (const { spine: [[x, y]] } of FORKS) {
      for (const [dx, dy, l] of [[-4.6, -2.2, 3.4], [4.2, -0.6, 3], [-3.4, -0.4, 2.4]]) stroke(ctx, [[x + dx - l * 0.5, y + dy + 0.9], [x + dx, y + dy], [x + dx + l * 0.5, y + dy + 0.4]], 'rgba(24,14,14,0.5)', 0.35);
    }
    // えだの つけねは ななめの 切り口（小さく、色も おさえる）
    const cut = (k) => Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * TAU;
      const [p, q] = [main.P(0, 1), main.P(0, -1)];
      const [ux, uy] = [(p[0] - q[0]) / 2, (p[1] - q[1]) / 2];
      return [(p[0] + q[0]) / 2 + (ux * Math.cos(a) - uy * Math.sin(a) * 0.34) * k, (p[1] + q[1]) / 2 + (uy * Math.cos(a) + ux * Math.sin(a) * 0.34) * k];
    });
    shape(ctx, cut(1.06), lgrad(ctx, 102, 40, 108, 50, ['#d9bd98', '#b08a64']), '#2a1c1b', 0.5);
    for (const k of [0.68, 0.36]) shape(ctx, cut(k), null, 'rgba(120,76,50,0.5)', 0.35);
    // えと つぼみを ぜんぶ 先に、花は おくから 手前へ（えが よその 花の 上を よこぎらない）
    const all = [];
    for (const k of CLUSTERS) {
      socket(ctx, k.root, k.ang, false);
      for (const [i, o] of k.blooms.entries()) {
        const b = bloom(o);
        b.k = k;
        b.path = stalkPath(k.root, b.end, b.dir, o.sway ?? (i % 2 ? 0.16 : -0.12));
        stalk(ctx, b.path, 100 + i);
        all.push(b);
      }
      for (const [p, a, L, young] of k.buds) {
        const e = [p[0] - Math.cos(a) * L * 0.5, p[1] - Math.sin(a) * L * 0.5];
        stalk(ctx, stalkPath(k.root, e, [-Math.cos(a), -Math.sin(a)]), 60);
        budAt(ctx, p, a, L, young);
      }
      socket(ctx, k.root, k.ang, true);
    }
    const belows = [];
    for (const b of all.sort((p, q) => p.o.z - q.o.z)) {
      drawBloom(ctx, b, belows);
      // うしろ向きの 花は、えが 花の 手前を とおる
      if (b.F.fz < 0) {
        stalk(ctx, b.path, 101);
        socket(ctx, b.k.root, b.k.ang, true);
      }
    }
  },
};

export const SPECIES = { cherry };
export const MARK_POINTS = {
  cherry: [[-100.6, -22, -1], [-20.6, 11, -1], [87.6, 40.4, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
